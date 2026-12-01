import { bus } from '../core/EventBus';
import { GameError } from '../core/errors';
import { credits } from '../core/format';
import { ACHIEVEMENTS } from '../data/achievements';
import { levelProgress } from '../systems/ProgressionSystem';
import { refreshMarket } from '../systems/MarketSystem';
import { ICONS } from './icons';
import { el, esc, haptic } from './dom';
import { levelRing } from './components';
import type { GameStore } from '../systems/GameStore';
import type { AudioSystem, UiSound } from '../systems/AudioSystem';
import type { SaveSystem } from '../systems/SaveSystem';
import type { GameController } from '../game/Game';
import type { SaveData, DistrictId } from '../types';
import type { AmbientMode } from '../game/scenes/AmbientScene';

export type TabId = 'home' | 'city' | 'garage' | 'market' | 'race' | 'profile';

export interface Screen {
  id: TabId;
  title: string;
  render(ctx: UIContext): string;
  /** handle a click on an element with data-action */
  action?(action: string, data: DOMStringMap, ctx: UIContext, target: HTMLElement): void;
  /** handle change/input on an element with data-change */
  change?(name: string, value: string, data: DOMStringMap, ctx: UIContext, target: HTMLInputElement): void;
  onEnter?(params: Record<string, unknown> | undefined, ctx: UIContext): void;
  ambient?(ctx: UIContext): { district: DistrictId; mode: AmbientMode };
  music?: 'menu' | 'garage';
}

export interface UIContext {
  store: GameStore;
  audio: AudioSystem;
  saver: SaveSystem;
  game: GameController | null;
  readonly save: SaveData;
  act<T>(reason: string, fn: (s: SaveData, now: number) => T, opts?: { sound?: UiSound; success?: string | ((r: T) => string); immediate?: boolean }): T | undefined;
  navigate(tab: TabId, params?: Record<string, unknown>): void;
  toast(text: string, kind?: 'info' | 'success' | 'error' | 'reward'): void;
  modal(html: string, bind?: (root: HTMLElement, close: () => void) => void): () => void;
  confirm(title: string, body: string, confirmLabel: string, danger?: boolean): Promise<boolean>;
  rerender(): void;
  startRace?(eventId: string): void;
}

const TABS: { id: TabId; label: string; icon: keyof typeof ICONS }[] = [
  { id: 'home', label: 'HOME', icon: 'home' },
  { id: 'city', label: 'CITY', icon: 'map' },
  { id: 'garage', label: 'GARAGE', icon: 'garage' },
  { id: 'market', label: 'MARKET', icon: 'market' },
  { id: 'race', label: 'RACE', icon: 'race' },
  { id: 'profile', label: 'PROFIL', icon: 'profile' },
];

export class App implements UIContext {
  private root: HTMLElement;
  private screenEl!: HTMLElement;
  private topbar!: HTMLElement;
  private nav!: HTMLElement;
  private toastRoot!: HTMLElement;
  private modalRoot!: HTMLElement;
  private current: TabId = 'home';
  private screens = new Map<TabId, Screen>();
  private saveState: 'ok' | 'saving' | 'error' = 'ok';
  private renderQueued = false;
  game: GameController | null = null;
  startRace?: (eventId: string) => void;

  constructor(root: HTMLElement, public store: GameStore, public audio: AudioSystem, public saver: SaveSystem, screens: Screen[]) {
    this.root = root;
    for (const s of screens) this.screens.set(s.id, s);
    this.build();
    bus.on('state:changed', () => this.queueRender());
    bus.on('toast', ({ text, kind }) => this.toast(text, kind));
    bus.on('save:status', ({ ok, message }) => {
      this.saveState = ok ? 'ok' : 'error';
      this.renderTopbar();
      if (!ok && message) this.toast(message, 'error');
    });
    bus.on('level:up', ({ level }) => {
      this.audio.ui('levelup');
      this.toast(`LEVEL UP! Du bist jetzt Level ${level}`, 'reward');
    });
    bus.on('achievement:unlocked', ({ id }) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return;
      this.audio.ui('achievement');
      this.toast(`🏆 ${a.name} – +${credits(a.reward)}`, 'reward');
    });
    bus.on('navigate', ({ screen, params }) => this.navigate(screen as TabId, params));
  }

  get save(): SaveData {
    return this.store.save;
  }

  private build(): void {
    this.root.innerHTML = `
      <header class="topbar"></header>
      <main class="screen" id="screen"></main>
      <nav class="bottomnav" aria-label="Hauptnavigation"></nav>
      <div id="modal-root"></div>`;
    this.topbar = this.root.querySelector('.topbar')!;
    this.screenEl = this.root.querySelector('#screen')!;
    this.nav = this.root.querySelector('.bottomnav')!;
    this.modalRoot = this.root.querySelector('#modal-root')!;
    this.toastRoot = document.getElementById('toast-root')!;

    this.nav.innerHTML = TABS.map((t) => `<button class="nav-btn" data-tab="${t.id}" aria-label="${t.label}">${ICONS[t.icon]}<span>${t.label}</span></button>`).join('');
    this.nav.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]');
      if (btn) {
        this.audio.ui('click');
        haptic(8);
        this.navigate(btn.dataset.tab as TabId);
      }
    });

    this.screenEl.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!target || target.hasAttribute('disabled')) return;
      const screen = this.screens.get(this.current);
      if (target.dataset.action === 'nav') {
        this.audio.ui('click');
        this.navigate(target.dataset.tab as TabId, target.dataset.param ? JSON.parse(target.dataset.param) : undefined);
        return;
      }
      screen?.action?.(target.dataset.action!, target.dataset, this, target);
    });
    const onChange = (e: Event) => {
      const target = (e.target as HTMLElement).closest<HTMLInputElement>('[data-change]');
      if (!target) return;
      this.screens.get(this.current)?.change?.(target.dataset.change!, target.type === 'checkbox' ? String(target.checked) : target.value, target.dataset, this, target);
    };
    this.screenEl.addEventListener('change', onChange);
    this.screenEl.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.type === 'range') onChange(e);
    });
  }

  navigate(tab: TabId, params?: Record<string, unknown>): void {
    const screen = this.screens.get(tab);
    if (!screen) return;
    const changed = tab !== this.current;
    this.current = tab;
    screen.onEnter?.(params, this);
    if (tab === 'market') {
      // keep the market fresh whenever it is opened
      this.store.mutate('market:refresh', (s, now) => refreshMarket(s, now));
    }
    this.render(changed);
    if (changed) this.screenEl.scrollTop = 0;
    // persist when leaving a menu
    void this.store.flush();
  }

  private queueRender(): void {
    if (this.renderQueued) return;
    this.renderQueued = true;
    requestAnimationFrame(() => {
      this.renderQueued = false;
      this.render(false);
    });
  }

  rerender(): void {
    this.render(false);
  }

  private render(animate: boolean): void {
    const screen = this.screens.get(this.current)!;
    const scroll = this.screenEl.scrollTop;
    this.screenEl.innerHTML = `<div class="screen-inner ${animate ? 'screen-enter' : ''}">${screen.render(this)}</div>`;
    if (!animate) this.screenEl.scrollTop = scroll;
    this.nav.querySelectorAll<HTMLElement>('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === this.current));
    this.renderTopbar();
    this.updateBadges();
    const amb = screen.ambient?.(this) ?? { district: 'industrial' as DistrictId, mode: 'city' as AmbientMode };
    this.game?.setAmbient(amb.district, amb.mode);
    this.audio.setMusic(screen.music ?? 'menu');
  }

  private renderTopbar(): void {
    const s = this.save;
    const lp = levelProgress(s.player.rep);
    const dot = this.saveState === 'error' ? 'error' : this.saveState === 'saving' ? 'saving' : '';
    this.topbar.innerHTML = `
      <div class="logo">NIGHT<span>SHIFT</span></div>
      <div class="spacer"></div>
      <div class="chip credits num" title="Credits">${Math.round(s.player.credits).toLocaleString('de-DE')} <span class="cr">CR</span></div>
      <div class="chip level-chip" title="Level ${lp.level}">${levelRing(lp.fraction, lp.level)}<span class="small num">${lp.needed ? `${Math.round(lp.fraction * 100)}%` : 'MAX'}</span></div>
      <span class="save-dot ${dot}" title="${this.saveState === 'error' ? 'Speichern fehlgeschlagen' : 'Gespeichert'}"></span>`;
  }

  private updateBadges(): void {
    const claimable = this.save.challenges.filter((c) => !c.claimed && c.progress >= c.target).length;
    const homeBtn = this.nav.querySelector<HTMLElement>('[data-tab="home"]');
    homeBtn?.querySelector('.badge')?.remove();
    if (claimable && homeBtn) homeBtn.insertAdjacentHTML('beforeend', `<span class="badge">${claimable}</span>`);
  }

  act<T>(reason: string, fn: (s: SaveData, now: number) => T, opts: { sound?: UiSound; success?: string | ((r: T) => string); immediate?: boolean } = {}): T | undefined {
    try {
      const result = this.store.mutate(reason, fn, { immediate: opts.immediate ?? true });
      if (opts.sound) this.audio.ui(opts.sound);
      haptic(10);
      if (opts.success) this.toast(typeof opts.success === 'function' ? opts.success(result) : opts.success, 'success');
      return result;
    } catch (err) {
      if (err instanceof GameError) {
        this.audio.ui('error');
        this.toast(err.message, 'error');
        return undefined;
      }
      console.error(err);
      this.toast('Unerwarteter Fehler – Aktion wurde nicht ausgeführt.', 'error');
      return undefined;
    }
  }

  toast(text: string, kind: 'info' | 'success' | 'error' | 'reward' = 'info'): void {
    const t = el(`<div class="toast ${kind}">${esc(text)}</div>`);
    this.toastRoot.appendChild(t);
    while (this.toastRoot.children.length > (window.innerWidth < 500 ? 2 : 3)) this.toastRoot.firstElementChild?.remove();
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 300);
    }, kind === 'error' ? 3200 : 2600);
  }

  modal(html: string, bind?: (root: HTMLElement, close: () => void) => void): () => void {
    const backdrop = el(`<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`);
    const close = () => {
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
      const c = (e.target as HTMLElement).closest('[data-close]');
      if (c) {
        this.audio.ui('click');
        close();
      }
    });
    this.modalRoot.appendChild(backdrop);
    bind?.(backdrop.querySelector('.modal') as HTMLElement, close);
    return close;
  }

  confirm(title: string, body: string, confirmLabel: string, danger = false): Promise<boolean> {
    return new Promise((resolve) => {
      let done = false;
      const close = this.modal(`<h2>${esc(title)}</h2><p class="muted">${body}</p>
        <div class="actions"><button class="btn ghost" data-close>Abbrechen</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(confirmLabel)}</button></div>`,
      (root) => {
        root.querySelector('[data-ok]')!.addEventListener('click', () => {
          done = true;
          resolve(true);
          close();
        });
      });
      const obs = new MutationObserver(() => {
        if (!document.body.contains(this.modalRoot.lastElementChild) || !this.modalRoot.children.length) {
          obs.disconnect();
          if (!done) resolve(false);
        }
      });
      obs.observe(this.modalRoot, { childList: true });
      void close;
    });
  }

  show(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }
}
