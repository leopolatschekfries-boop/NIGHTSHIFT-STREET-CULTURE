import { credits, num, raceTime } from '../../core/format';
import { ACHIEVEMENTS } from '../../data/achievements';
import { VEHICLES } from '../../data/vehicles';
import { getEvent } from '../../data/races';
import { garageLevel } from '../../data/garages';
import { levelProgress } from '../../systems/ProgressionSystem';
import { exportSave, importSave, SaveError } from '../../systems/SaveValidation';
import { createNewSave } from '../../systems/SaveFactory';
import { marketValue } from '../../vehicles/VehicleValue';
import { renderSideView } from '../../vehicles/CarRenderer';
import { defaultVisual } from '../../vehicles/VehicleFactory';
import { classTag, levelRing } from '../components';
import { ICONS } from '../icons';
import { downloadText, esc, pickFile } from '../dom';
import type { Screen, UIContext } from '../App';
import type { Settings } from '../../types';

type Tab = 'overview' | 'achievements' | 'collection' | 'settings';
const state = { tab: 'overview' as Tab };

function overview(ctx: UIContext): string {
  const s = ctx.save;
  const now = ctx.store.now();
  const lp = levelProgress(s.player.rep);
  const fleet = s.garage.vehicles.reduce((sum, v) => sum + marketValue(v, now), 0);
  const winRate = s.stats.racesRun ? Math.round((s.stats.racesWon / s.stats.racesRun) * 100) : 0;
  const bests = Object.entries(s.races.best).slice(0, 12).map(([id, b]) => {
    const e = getEvent(id);
    return `<div class="result-line"><span>${esc(e.name)} ${b.medal ? `<span class="medal ${b.medal}"></span>` : ''}</span><b class="num">${e.mode === 'drift' ? `${(b.driftScore ?? 0).toLocaleString('de-DE')} Pkt` : raceTime(b.time)}</b></div>`;
  }).join('');
  return `
    <div class="card">
      <div class="row">${levelRing(lp.fraction, lp.level, 64)}
        <div class="grow" style="flex:1;min-width:0">
          <div class="row between"><div style="font-weight:900;font-size:20px">${esc(s.player.name)}</div><button class="btn sm ghost" data-action="rename">Ändern</button></div>
          <div class="small muted">Level ${lp.level} · ${num(s.player.rep)} REP gesamt</div>
          <div class="progress" style="margin-top:8px"><i style="width:${(lp.fraction * 100).toFixed(1)}%"></i></div>
        </div>
      </div>
    </div>
    <div class="h-section">Statistik</div>
    <div class="kv">
      <div><small>Gesamtvermögen</small><strong>${credits(s.player.credits + fleet)}</strong></div>
      <div><small>Credits</small><strong>${credits(s.player.credits)}</strong></div>
      <div><small>Fuhrpark-Wert</small><strong>${credits(fleet)}</strong></div>
      <div><small>Siege</small><strong>${s.stats.racesWon}</strong></div>
      <div><small>Rennen</small><strong>${s.stats.racesRun}</strong></div>
      <div><small>Siegquote</small><strong>${winRate}%</strong></div>
      <div><small>Podien</small><strong>${s.stats.podiums}</strong></div>
      <div><small>Goldmedaillen</small><strong>${s.stats.goldMedals}</strong></div>
      <div><small>Drift-Rekord</small><strong>${num(s.stats.driftBest)}</strong></div>
      <div><small>Gekauft</small><strong>${s.stats.carsBought}</strong></div>
      <div><small>Verkauft</small><strong>${s.stats.carsSold}</strong></div>
      <div><small>Upgrades</small><strong>${s.stats.upgradesInstalled}</strong></div>
      <div><small>Stärkster Build</small><strong>${s.stats.maxHpBuilt} PS</strong></div>
      <div><small>Car Meets</small><strong>${s.stats.meetsAttended}</strong></div>
      <div><small>Renn-km</small><strong>${num(s.stats.distanceKm, 1)}</strong></div>
      <div><small>Garage</small><strong class="small">${esc(garageLevel(s.garage.level).name)}</strong></div>
    </div>
    <div class="h-section">Bestzeiten</div>
    <div class="card">${bests || '<div class="empty small">Noch keine Rennen gefahren.</div>'}</div>`;
}

function achievements(ctx: UIContext): string {
  const s = ctx.save;
  const done = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length;
  return `<div class="row between" style="margin-bottom:10px"><span class="muted small">${done} / ${ACHIEVEMENTS.length} freigeschaltet</span>
    <div class="progress" style="width:40%"><i style="width:${(done / ACHIEVEMENTS.length) * 100}%"></i></div></div>
    <div class="grid">${ACHIEVEMENTS.map((a) => {
    const unlocked = !!s.achievements[a.id];
    const prog = Math.min(1, a.progress(s) / a.target);
    return `<div class="ach ${unlocked ? 'done' : ''}"><div class="ico">${ICONS[a.icon]}</div>
      <div><div class="row between"><span class="name">${esc(a.name)}</span><span class="tiny orange">+${credits(a.reward)}</span></div>
      <div class="small muted">${esc(a.description)}</div>
      ${unlocked ? `<div class="tiny good">Freigeschaltet am ${new Date(s.achievements[a.id]).toLocaleDateString('de-DE')}</div>` : `<div class="progress" style="margin-top:6px"><i style="width:${prog * 100}%"></i></div>`}</div></div>`;
  }).join('')}</div>`;
}

function collection(ctx: UIContext): string {
  const s = ctx.save;
  const owned = new Set(s.garage.vehicles.map((v) => v.modelId));
  return `<p class="small muted" style="margin-top:0">${owned.size} / ${VEHICLES.length} Modelle in deinem Besitz</p>
    <div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${VEHICLES.map((m) => {
    const has = owned.has(m.id);
    const visual = has ? s.garage.vehicles.find((v) => v.modelId === m.id)!.visual : { ...defaultVisual(m), paint: '#1a1e24', wheelColor: '#2a2e35' };
    return `<div class="card tight" style="${has ? '' : 'opacity:0.55'}">
      ${renderSideView({ body: m.body, visual }, { shadow: false })}
      <div class="row between" style="margin-top:4px"><span class="small" style="font-weight:800">${has ? `${esc(m.make)} ${esc(m.model)}` : '???'}</span>${classTag(m.class)}</div>
      <div class="tiny dim">${has ? m.segment : `${m.segment} · Lvl ${m.unlockLevel}`}</div></div>`;
  }).join('')}</div>`;
}

function settings(ctx: UIContext): string {
  const st = ctx.save.settings;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone;
  const range = (key: keyof Settings, value: number) => `<div class="range-wrap"><input type="range" min="0" max="1" step="0.05" value="${value}" data-change="${key}"></div>`;
  const toggle = (key: keyof Settings, value: boolean) => `<label class="toggle"><input type="checkbox" ${value ? 'checked' : ''} data-change="${key}"><span></span></label>`;
  return `
    <div class="card">
      <div class="h-section" style="margin-top:0">Audio</div>
      <div class="setting"><span>Musik</span>${range('musicVolume', st.musicVolume)}</div>
      <div class="setting"><span>Effekte</span>${range('sfxVolume', st.sfxVolume)}</div>
      <div class="setting"><span>Stummschalten</span>${toggle('muted', st.muted)}</div>
    </div>
    <div class="card">
      <div class="h-section" style="margin-top:0">Spiel</div>
      <div class="setting"><span>Vibration</span>${toggle('haptics', st.haptics)}</div>
      <div class="setting"><span>Einheiten</span><div class="segmented" style="width:50%"><button class="${st.units === 'kmh' ? 'active' : ''}" data-action="set" data-key="units" data-value="kmh">km/h</button><button class="${st.units === 'mph' ? 'active' : ''}" data-action="set" data-key="units" data-value="mph">mph</button></div></div>
      <div class="setting"><span>Grafik</span><div class="segmented" style="width:50%"><button class="${st.quality === 'high' ? 'active' : ''}" data-action="set" data-key="quality" data-value="high">Hoch</button><button class="${st.quality === 'low' ? 'active' : ''}" data-action="set" data-key="quality" data-value="low">Akku</button></div></div>
      <div class="setting"><span>Steuerung</span><div class="segmented" style="width:50%"><button class="${st.controlLayout === 'right' ? 'active' : ''}" data-action="set" data-key="controlLayout" data-value="right">Gas rechts</button><button class="${st.controlLayout === 'left' ? 'active' : ''}" data-action="set" data-key="controlLayout" data-value="left">Gas links</button></div></div>
      <div class="setting"><span>FPS anzeigen</span>${toggle('showFps', st.showFps)}</div>
    </div>
    <div class="card">
      <div class="h-section" style="margin-top:0">Spielstand</div>
      <p class="small muted" style="margin-top:0">Dein Fortschritt wird automatisch lokal auf diesem Gerät gespeichert (${ctx.saver.backend.kind === 'indexeddb' ? 'IndexedDB' : 'localStorage-Fallback'}). Exportiere regelmäßig ein Backup.</p>
      <div class="grid-2">
        <button class="btn" data-action="export">${ICONS.download} Export</button>
        <button class="btn" data-action="import">${ICONS.upload} Import</button>
      </div>
      <button class="btn danger block" style="margin-top:10px" data-action="reset">Spielstand zurücksetzen</button>
    </div>
    <div class="card">
      <div class="h-section" style="margin-top:0">App</div>
      ${standalone ? '<p class="small good" style="margin:0">Als App installiert. Offline spielbar.</p>'
    : `<p class="small muted" style="margin:0">Zum Home-Bildschirm hinzufügen: <b>iPhone</b> – Safari → Teilen → „Zum Home-Bildschirm“. <b>Android</b> – Chrome-Menü → „App installieren“. Danach funktioniert das Spiel auch offline.</p>`}
      <p class="tiny dim" style="margin-bottom:0">NIGHTSHIFT – STREET CULTURE v${__APP_VERSION__} · Alle Fahrzeuge, Marken und Grafiken sind fiktiv und prozedural erzeugt.</p>
    </div>`;
}

export const ProfileScreen: Screen = {
  id: 'profile',
  title: 'Profil',
  music: 'menu',

  onEnter(params) {
    if (params?.tab) state.tab = params.tab as Tab;
  },

  render(ctx) {
    const tabs: [Tab, string][] = [['overview', 'Profil'], ['achievements', 'Erfolge'], ['collection', 'Sammlung'], ['settings', 'Einstellungen']];
    return `<div class="segmented" style="margin-bottom:14px">${tabs.map(([id, label]) => `<button class="${state.tab === id ? 'active' : ''}" data-action="tab" data-id="${id}">${label}</button>`).join('')}</div>
      ${state.tab === 'overview' ? overview(ctx) : state.tab === 'achievements' ? achievements(ctx) : state.tab === 'collection' ? collection(ctx) : settings(ctx)}`;
  },

  change(name, value, _data, ctx) {
    const key = name as keyof Settings;
    const parsed = value === 'true' ? true : value === 'false' ? false : Number(value);
    ctx.store.mutate('settings', (s) => { (s.settings as unknown as Record<string, unknown>)[key] = parsed; });
    ctx.audio.applySettings(ctx.save.settings);
  },

  action(action, data, ctx) {
    switch (action) {
      case 'tab':
        state.tab = data.id as Tab;
        ctx.audio.ui('click');
        ctx.rerender();
        break;
      case 'set':
        ctx.act('settings', (s) => { (s.settings as unknown as Record<string, unknown>)[data.key!] = data.value; }, { sound: 'click' });
        if (data.key === 'quality') ctx.game?.setQuality(data.value as 'high' | 'low');
        break;
      case 'rename':
        ctx.modal(`<h2>Fahrername</h2><input class="input" id="pname" maxlength="20" value="${esc(ctx.save.player.name)}">
          <div class="actions"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="ok">Speichern</button></div>`, (root, close) => {
          const input = root.querySelector<HTMLInputElement>('#pname')!;
          input.focus();
          root.querySelector('#ok')!.addEventListener('click', () => {
            const name = input.value.trim().slice(0, 20);
            if (name) ctx.act('profile:name', (s) => { s.player.name = name; }, { sound: 'click' });
            close();
          });
        });
        break;
      case 'export': {
        void ctx.store.flush().then(() => {
          const date = new Date().toISOString().slice(0, 10);
          downloadText(`nightshift-save-${date}.json`, exportSave(ctx.save));
          ctx.toast('Spielstand exportiert.', 'success');
        });
        break;
      }
      case 'import':
        void pickFile('application/json,.json').then(async (file) => {
          if (!file) return;
          try {
            const save = importSave(await file.text());
            const ok = await ctx.confirm('Spielstand importieren?', `Gefunden: <b>${esc(save.player.name)}</b>, Level ${save.player.level}, ${credits(save.player.credits)}, ${save.garage.vehicles.length} Fahrzeuge.<br>Dein aktueller Fortschritt wird <b>überschrieben</b>.`, 'Importieren', true);
            if (!ok) return;
            await ctx.store.replace(save);
            if (ctx.store.saveHealthy) ctx.toast('Spielstand importiert und gespeichert.', 'success');
            ctx.navigate('home');
          } catch (e) {
            ctx.toast(e instanceof SaveError ? e.message : 'Import fehlgeschlagen.', 'error');
          }
        });
        break;
      case 'reset':
        ctx.modal(`<h2>Alles zurücksetzen?</h2><p class="muted">Alle Fahrzeuge, Credits, Erfolge und Einstellungen werden <b>unwiderruflich gelöscht</b>. Tipp: Exportiere vorher ein Backup.</p>
          <p class="small">Tippe <b>RESET</b> zur Bestätigung:</p><input class="input" id="confirm-reset" autocomplete="off">
          <div class="actions"><button class="btn ghost" data-close>Abbrechen</button><button class="btn danger" id="do-reset" disabled>Löschen</button></div>`, (root, close) => {
          const input = root.querySelector<HTMLInputElement>('#confirm-reset')!;
          const btn = root.querySelector<HTMLButtonElement>('#do-reset')!;
          input.addEventListener('input', () => { btn.disabled = input.value.trim().toUpperCase() !== 'RESET'; });
          btn.addEventListener('click', async () => {
            close();
            await ctx.saver.reset();
            await ctx.store.replace(createNewSave(Date.now()));
            ctx.toast('Neues Spiel gestartet.', 'success');
            ctx.navigate('home');
          });
        });
        break;
    }
  },
};
