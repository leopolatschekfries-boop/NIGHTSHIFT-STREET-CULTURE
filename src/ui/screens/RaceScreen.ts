import { credits, raceTime } from '../../core/format';
import { DISTRICTS, getDistrict } from '../../data/districts';
import { RACE_EVENTS, RACE_MODE_INFO, getEvent } from '../../data/races';
import { BALANCE } from '../../data/balance';
import { getModel } from '../../data/vehicles';
import { getTrack } from '../../racing/Track';
import { entryBlocker, repeatFactor } from '../../racing/RaceRewards';
import { activeVehicle, setActive } from '../../systems/GarageSystem';
import { computeStats } from '../../vehicles/VehicleStats';
import { displayName } from '../../vehicles/VehicleFactory';
import { renderOwnedSide } from '../../vehicles/CarRenderer';
import { classTag, piTag, conditionTag } from '../components';
import { ICONS, MODE_ICONS } from '../icons';
import { esc } from '../dom';
import type { Screen, UIContext } from '../App';
import type { DistrictId, RaceEvent } from '../../types';

const state = { district: 'industrial' as DistrictId };
const DIFF_DE = { beginner: 'Anfänger', normal: 'Normal', advanced: 'Fortgeschritten', expert: 'Experte' };

function eventMeta(e: RaceEvent): string {
  if (e.mode === 'drag') return `${e.dragDistance === 805 ? '1/2' : '1/4'} Meile`;
  const t = getTrack(e.trackId);
  const km = (t.length / 1000).toFixed(1);
  if (e.mode === 'circuit' || (e.laps && e.laps > 1)) return `${e.laps} Runden · ${km} km`;
  return `${km} km`;
}

function eventRow(e: RaceEvent, ctx: UIContext): string {
  const s = ctx.save;
  const unlocked = s.districts.includes(e.district) && s.player.level >= e.requiredLevel;
  const best = s.races.best[e.id];
  const wins = s.races.wins[e.id] ?? 0;
  const medal = best?.medal;
  return `<button class="event ${unlocked ? '' : 'locked'}" data-action="event" data-id="${e.id}">
    <div class="mode-icon">${MODE_ICONS[e.mode]}</div>
    <div style="min-width:0">
      <div style="font-weight:900">${esc(e.name)}</div>
      <div class="row wrap" style="gap:6px;margin-top:4px"><span class="tag mode">${RACE_MODE_INFO[e.mode].short}</span><span class="tag">${DIFF_DE[e.difficulty]}</span>${e.maxPI ? `<span class="tag">PI ≤ ${e.maxPI}</span>` : ''}</div>
      <div class="tiny dim" style="margin-top:4px">${eventMeta(e)}${best ? ` · Best ${e.mode === 'drift' ? `${(best.driftScore ?? 0).toLocaleString('de-DE')} Pkt` : raceTime(best.time)}` : ''}${wins ? ` · ${wins}× gewonnen` : ''} ${medal ? `<span class="medal ${medal}"></span>` : ''}</div>
    </div>
    <div class="reward">${unlocked ? credits(e.rewardCredits) : `<span class="tag locked">Lvl ${e.requiredLevel}</span>`}</div>
  </button>`;
}

function openEvent(e: RaceEvent, ctx: UIContext): void {
  const s = ctx.save;
  const v = activeVehicle(s);
  const blocker = entryBlocker(s, e, v);
  const now = ctx.store.now();
  const rep = repeatFactor(s, e.id, now);
  const st = v ? computeStats(v) : null;
  const solo = e.mode === 'drift' || e.mode === 'timeattack';
  const rewards = solo
    ? (['gold', 'silver', 'bronze'] as const).map((m) => `<div class="result-line"><span><span class="medal ${m}"></span> ${m.toUpperCase()} ${e.targets ? `(${e.mode === 'drift' ? `${e.targets[m].toLocaleString('de-DE')} Pkt` : raceTime(e.targets[m])})` : ''}</span><b class="orange">${credits(e.rewardCredits * BALANCE.race.medalFactor[m] * rep)}</b></div>`).join('')
    : [1, 2, 3].slice(0, e.opponents + 1).map((p) => `<div class="result-line"><span>Platz ${p}</span><b class="orange">${credits(e.rewardCredits * BALANCE.race.positionCredits[p - 1] * rep)}</b></div>`).join('');
  const eligible = s.garage.vehicles.filter((x) => !entryBlocker({ ...s, player: { ...s.player, credits: Infinity } }, e, x));
  const html = `
    <div class="row between"><div class="row"><div class="mode-icon" style="width:40px;height:40px;color:var(--blue)">${MODE_ICONS[e.mode]}</div><h2>${esc(e.name)}</h2></div><button class="icon-btn" data-close aria-label="Schließen">${ICONS.close}</button></div>
    <p class="small muted">${esc(e.description)}</p>
    <div class="kv">
      <div><small>Modus</small><strong class="small">${RACE_MODE_INFO[e.mode].name}</strong></div>
      <div><small>Strecke</small><strong class="small">${eventMeta(e)}</strong></div>
      <div><small>Gegner</small><strong class="small">${solo ? 'Solo' : `${e.opponents} · ${DIFF_DE[e.difficulty]}`}</strong></div>
      <div><small>Gegner-PI</small><strong>${solo ? '—' : `~${e.opponentPI}`}</strong></div>
      <div><small>Startgeld</small><strong>${credits(e.entryFee)}</strong></div>
      <div><small>Rep (Sieg)</small><strong>+${Math.round(e.rewardRep * rep)}</strong></div>
    </div>
    <p class="tiny dim">${RACE_MODE_INFO[e.mode].description}</p>
    ${v && st ? `<div class="card tight" style="margin-top:10px"><div class="row"><div style="width:110px">${renderOwnedSide(v, { shadow: false })}</div>
      <div><div style="font-weight:800">${esc(displayName(v))}</div><div class="row" style="gap:6px;margin-top:4px">${classTag(getModel(v.modelId).class)}${piTag(st.pi)}${conditionTag(v.condition)}</div></div></div>
      ${eligible.length > 1 ? `<select class="input" style="margin-top:10px" id="car-pick">${eligible.map((x) => `<option value="${x.uid}" ${x.uid === v.uid ? 'selected' : ''}>${esc(displayName(x))} · PI ${computeStats(x).pi}</option>`).join('')}</select>` : ''}
    </div>` : ''}
    <div class="h-section">Belohnungen ${rep < 1 ? `<span class="tiny dim">(Wiederholung ${Math.round(rep * 100)}%)</span>` : ''}</div>
    ${rewards}
    ${e.firstWinBonus && !(s.races.wins[e.id] > 0) ? `<div class="result-line"><span>Bonus erster Sieg</span><b class="orange">+${credits(e.firstWinBonus)}</b></div>` : ''}
    ${blocker ? `<div class="notice" style="margin-top:12px">${esc(blocker)}</div>` : ''}
    <div class="actions"><button class="btn ghost" data-close>Zurück</button><button class="btn primary" id="go" ${blocker ? 'disabled' : ''}>${ICONS.flag} Start${e.entryFee ? ` · ${credits(e.entryFee)}` : ''}</button></div>
    <p class="tiny dim" style="text-align:center;margin-bottom:0">Steuerung: Touch-Tasten oder Tastatur (Pfeile/WASD, Leertaste = Handbremse${e.mode === 'drag' ? ', E/Shift = Schalten' : ''})</p>`;
  ctx.modal(html, (root, close) => {
    root.querySelector<HTMLSelectElement>('#car-pick')?.addEventListener('change', (ev) => {
      ctx.act('garage:active', (sv) => setActive(sv, (ev.target as HTMLSelectElement).value));
      close();
      openEvent(e, ctx);
    });
    root.querySelector('#go')?.addEventListener('click', () => {
      close();
      ctx.startRace?.(e.id);
    });
  });
}

export const RaceScreen: Screen = {
  id: 'race',
  title: 'Race',
  music: 'menu',
  ambient: () => ({ district: state.district, mode: 'city' }),

  onEnter(params, ctx) {
    if (params?.district) state.district = params.district as DistrictId;
    if (params?.event) setTimeout(() => openEvent(getEvent(params.event as string), ctx));
  },

  render(ctx) {
    const s = ctx.save;
    const events = RACE_EVENTS.filter((e) => e.district === state.district);
    const d = getDistrict(state.district);
    const unlocked = s.districts.includes(d.id);
    return `
      <div class="h-display">Rennen</div>
      <p class="small muted" style="margin:4px 0 12px">Gewinne Credits und Ruf. Bessere Platzierungen, bessere Belohnungen.</p>
      <div class="segmented">${DISTRICTS.map((x) => `<button class="${x.id === state.district ? 'active' : ''} ${s.districts.includes(x.id) ? '' : 'locked'}" data-action="district" data-id="${x.id}">${s.districts.includes(x.id) ? '' : '🔒 '}${x.name}</button>`).join('')}</div>
      ${unlocked ? '' : `<div class="notice" style="margin-top:12px">${esc(d.name)} wird mit Level ${d.unlockLevel} freigeschaltet.</div>`}
      <div class="list" style="margin-top:12px">${events.map((e) => eventRow(e, ctx)).join('')}</div>
    `;
  },

  action(action, data, ctx) {
    if (action === 'district') {
      state.district = data.id as DistrictId;
      ctx.audio.ui('click');
      ctx.rerender();
    } else if (action === 'event') {
      ctx.audio.ui('click');
      openEvent(getEvent(data.id!), ctx);
    }
  },
};
