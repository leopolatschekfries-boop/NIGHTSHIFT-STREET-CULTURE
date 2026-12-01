import { credits, raceTime } from '../core/format';
import { getEvent, RACE_MODE_INFO } from '../data/races';
import { getModel } from '../data/vehicles';
import { specFrom } from '../racing/CarPhysics';
import { pickOpponents } from '../racing/Opponents';
import { applyRaceResult, enterRace, entryBlocker, type RaceOutcome } from '../racing/RaceRewards';
import { activeVehicle } from '../systems/GarageSystem';
import { computeStats } from '../vehicles/VehicleStats';
import { renderSideView, topDownCanvas } from '../vehicles/CarRenderer';
import { PPM } from '../game/textures';
import { Controls } from './hud/Controls';
import { RaceHud } from './hud/RaceHud';
import { el, esc, svgToCanvas } from './dom';
import { ICONS } from './icons';
import type { App } from './App';
import type { RaceCar } from '../game/RaceBridge';
import type { RaceEvent, RaceResult } from '../types';

/** Glue between menus, the save, and the Phaser race scenes. */
export class RaceController {
  private layer: HTMLElement;
  private hud: RaceHud | null = null;
  private controls: Controls | null = null;
  private overlay: HTMLElement | null = null;
  private running = false;

  constructor(private app: App) {
    this.layer = document.getElementById('race-layer')!;
    app.startRace = (id) => void this.start(id);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.running && !this.overlay) this.pause();
    });
  }

  async start(eventId: string): Promise<void> {
    const app = this.app;
    const game = app.game;
    if (!game) {
      app.toast('Die Grafik-Engine lädt noch – bitte einen Moment warten.', 'error');
      return;
    }
    const event = getEvent(eventId);
    this.currentEventId = eventId;
    const v = activeVehicle(app.save);
    const blocker = entryBlocker(app.save, event, v);
    if (blocker || !v) {
      app.toast(blocker ?? 'Kein Fahrzeug.', 'error');
      return;
    }
    // Pay the entry fee and persist before the race begins.
    const paid = app.act('race:enter', (s) => { enterRace(s, event, v.uid); return true; }, { immediate: true });
    if (paid === undefined) return;

    app.audio.unlock();
    const s = app.save;
    const seed = (s.races.seed + s.stats.racesRun * 7919 + Date.now() % 997) >>> 0;
    const model = getModel(v.modelId);
    const stats = computeStats(v);
    const sideWidth = Math.min(900, Math.round(window.innerWidth * Math.min(2, window.devicePixelRatio || 1) * 0.5));
    const opponentsDefs = event.opponents > 0 ? pickOpponents(event.opponentPI, event.opponents, seed) : [];

    let player: RaceCar;
    let opponents: (RaceCar & { def: (typeof opponentsDefs)[number] })[];
    try {
      player = {
        spec: specFrom(model, stats),
        sprite: topDownCanvas(model.body, v.visual, PPM),
        side: event.mode === 'drag' ? await svgToCanvas(renderSideView({ body: model.body, visual: v.visual, upgrades: v.upgrades }, { shadow: false }), sideWidth) : document.createElement('canvas'),
        name: s.player.name,
      };
      opponents = await Promise.all(opponentsDefs.map(async (o) => {
        const m = getModel(o.modelId);
        return {
          def: o, name: o.name, spec: specFrom(m, o.stats), sprite: topDownCanvas(m.body, o.visual, PPM),
          side: event.mode === 'drag' ? await svgToCanvas(renderSideView({ body: m.body, visual: o.visual, upgrades: o.upgrades }, { shadow: false }), sideWidth) : document.createElement('canvas'),
        };
      }));
    } catch (err) {
      console.error(err);
      app.toast('Rennen konnte nicht geladen werden.', 'error');
      return;
    }

    this.mountHud(event);
    app.show(false);
    this.layer.classList.remove('hidden');
    this.running = true;
    app.audio.setMusic('race');
    try {
      await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
    } catch {
      /* not supported (iOS) – the HUD shows a rotate hint instead */
    }

    game.startRace({
      event,
      player,
      opponents,
      seed,
      quality: s.settings.quality,
      units: s.settings.units,
      controls: this.controls!,
      hud: this.hud!,
      audio: app.audio,
      onFinish: (outcome) => this.finish(event, v.uid, outcome),
    });
  }

  private mountHud(event: RaceEvent): void {
    this.layer.innerHTML = '';
    this.hud = new RaceHud(event, this.app.save.settings.units, () => this.pause());
    this.controls = new Controls(event.mode === 'drag' ? 'drag' : 'circuit', this.app.save.settings.controlLayout, this.app.save.settings.haptics);
    this.layer.append(this.hud.root, this.controls.root);
  }

  private pause(): void {
    if (!this.running || this.overlay) return;
    this.app.game?.pauseRace(true);
    this.app.audio.stopEngine();
    const ev = this.currentEvent();
    this.overlay = el(`<div class="modal-backdrop" style="align-items:center"><div class="modal" style="max-width:380px;border-radius:20px">
      <h2>Pause</h2>
      <p class="muted small">${ev ? esc(ev.name) : ''}</p>
      <div class="col" style="gap:10px;margin-top:14px">
        <button class="btn primary block" data-r="resume">Weiterfahren</button>
        <button class="btn block" data-r="restart">Neustart${ev?.entryFee ? ` · ${credits(ev.entryFee)}` : ''}</button>
        <button class="btn danger block" data-r="quit">Aufgeben</button>
      </div>
      <p class="tiny dim" style="margin-bottom:0">Beim Aufgeben gibt es keine Belohnung; das Startgeld ist verloren.</p>
    </div></div>`);
    this.overlay.addEventListener('click', (e) => {
      const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r;
      if (!r) return;
      this.app.audio.ui('click');
      this.overlay?.remove();
      this.overlay = null;
      if (r === 'resume') this.app.game?.pauseRace(false);
      else if (r === 'quit') this.exit();
      else if (r === 'restart' && ev) {
        this.exit(false);
        void this.start(ev.id);
      }
    });
    this.layer.appendChild(this.overlay);
  }

  private currentEventId: string | null = null;
  private currentEvent(): RaceEvent | null {
    return this.currentEventId ? getEvent(this.currentEventId) : null;
  }

  private finish(event: RaceEvent, uid: string, outcome: RaceOutcome): void {
    const result = this.app.act('race:result', (s, now) => applyRaceResult(s, event, uid, outcome, now), { immediate: true });
    this.running = false;
    if (!result) {
      this.exit();
      return;
    }
    if (result.position === 1 || result.medal === 'gold') this.app.audio.ui('reward');
    this.showResults(event, result);
  }

  private showResults(event: RaceEvent, r: RaceResult): void {
    const solo = event.mode === 'drift' || event.mode === 'timeattack';
    const won = solo ? r.medal === 'gold' : r.position === 1;
    const headline = solo
      ? (r.medal ? `${r.medal.toUpperCase()}` : 'KEINE MEDAILLE')
      : `${r.position}<small>/${r.totalRacers}</small>`;
    const canRetry = !entryBlocker(this.app.save, event, activeVehicle(this.app.save));
    const overlay = el(`<div class="modal-backdrop" style="align-items:center"><div class="modal" style="max-width:440px;border-radius:20px">
      <div class="result-hero">
        <div class="tiny upper dim">${esc(event.name)} · ${RACE_MODE_INFO[event.mode].name}</div>
        <div class="place" style="color:${won ? 'var(--cyan)' : 'var(--white)'}">${headline}</div>
        <div class="muted">${won ? 'Stark gefahren!' : solo ? 'Weiter üben – die Medaillen warten.' : 'Nächstes Mal holst du sie dir.'}</div>
      </div>
      ${event.mode === 'drift' ? `<div class="result-line"><span>Drift-Punkte</span><b>${(r.driftScore ?? 0).toLocaleString('de-DE')}</b></div>` : ''}
      <div class="result-line"><span>Zeit</span><b class="num">${raceTime(r.time)}</b></div>
      ${r.bestLap ? `<div class="result-line"><span>Beste Runde</span><b class="num">${raceTime(r.bestLap)}</b></div>` : ''}
      ${r.personalBest ? '<div class="result-line"><span>Neue Bestleistung</span><b class="good">✓</b></div>' : ''}
      ${r.bonuses.map((b) => `<div class="result-line"><span>${esc(b.label)}</span><b class="orange">+${credits(b.credits)}${b.rep ? ` · +${b.rep} REP` : ''}</b></div>`).join('')}
      <div class="result-line"><span>Credits</span><b class="orange">+${credits(r.credits)}</b></div>
      <div class="result-line"><span>Reputation</span><b class="accent">+${r.rep} REP</b></div>
      <div class="result-line"><span>Verschleiß</span><b class="bad">-${r.wear}% Zustand</b></div>
      ${r.unlocks.length ? `<div class="notice info" style="margin-top:10px">${r.unlocks.map(esc).join('<br>')}</div>` : ''}
      <div class="actions">
        <button class="btn" data-r="back">${ICONS.left} Weiter</button>
        <button class="btn primary" data-r="again" ${canRetry ? '' : 'disabled'}>Nochmal${event.entryFee ? ` · ${credits(event.entryFee)}` : ''}</button>
      </div>
    </div></div>`);
    overlay.addEventListener('click', (e) => {
      const action = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r;
      if (!action) return;
      this.app.audio.ui('click');
      overlay.remove();
      if (action === 'again') {
        this.exit(false);
        void this.start(event.id);
      } else {
        this.exit();
        this.app.navigate('race', { district: event.district });
      }
    });
    this.layer.appendChild(overlay);
  }

  private exit(showApp = true): void {
    this.running = false;
    this.app.audio.stopEngine();
    this.app.game?.endRace();
    this.hud?.destroy();
    this.controls?.destroy();
    this.hud = null;
    this.controls = null;
    this.overlay = null;
    this.layer.innerHTML = '';
    try {
      (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
    } catch {
      /* ignore */
    }
    if (showApp) {
      this.layer.classList.add('hidden');
      this.app.show(true);
      this.app.rerender();
    }
  }
}
