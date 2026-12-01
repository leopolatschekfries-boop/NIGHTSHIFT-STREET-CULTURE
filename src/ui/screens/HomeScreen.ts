import { credits, raceTime } from '../../core/format';
import { formatDuration, msUntilNextDay, msUntilNextWeek } from '../../core/time';
import { getModel } from '../../data/vehicles';
import { getEvent, RACE_MODE_INFO } from '../../data/races';
import { activeVehicle } from '../../systems/GarageSystem';
import { challengeReward, claimChallenge, ensureChallenges, getTemplate } from '../../systems/ChallengeSystem';
import { levelProgress } from '../../systems/ProgressionSystem';
import { modelOf } from '../../systems/MarketSystem';
import { computeStats } from '../../vehicles/VehicleStats';
import { displayName } from '../../vehicles/VehicleFactory';
import { renderOwnedSide } from '../../vehicles/CarRenderer';
import { classTag, piTag, conditionTag } from '../components';
import { ICONS, MODE_ICONS } from '../icons';
import { esc } from '../dom';
import type { Screen, UIContext } from '../App';
import type { ChallengeState } from '../../types';

function challengeRow(c: ChallengeState, ctx: UIContext): string {
  const t = getTemplate(c.templateId);
  const r = challengeReward(ctx.save, c);
  const done = c.progress >= c.target;
  const pct = Math.min(100, (c.progress / c.target) * 100);
  const prog = t.metric === 'creditsEarned' || t.metric === 'driftScore' || t.metric === 'hpBuilt'
    ? `${Math.round(c.progress).toLocaleString('de-DE')} / ${c.target.toLocaleString('de-DE')}`
    : `${c.progress} / ${c.target}`;
  return `<div class="list-item ${c.claimed ? 'done' : ''}">
    <div class="grow">
      <div class="row between"><span class="title">${esc(t.title)}</span><span class="tiny dim upper">${c.period === 'daily' ? 'Täglich' : 'Wöchentlich'}</span></div>
      <div class="small muted">${esc(t.description)}</div>
      <div class="row" style="margin-top:8px"><div class="progress ${done ? 'orange' : ''}" style="flex:1"><i style="width:${pct}%"></i></div><span class="tiny num dim">${prog}</span></div>
      <div class="tiny orange" style="margin-top:4px">+${credits(r.credits)} · +${r.rep} REP</div>
    </div>
    ${c.claimed
    ? `<span class="tag good">${ICONS.check}</span>`
    : `<button class="btn sm ${done ? 'orange' : ''}" data-action="claim" data-id="${c.id}" ${done ? '' : 'disabled'}>Abholen</button>`}
  </div>`;
}

export const HomeScreen: Screen = {
  id: 'home',
  title: 'Home',
  music: 'menu',

  ambient: (ctx) => ({ district: ctx.save.districts[ctx.save.districts.length - 1], mode: 'city' }),

  render(ctx) {
    const s = ctx.save;
    const v = activeVehicle(s);
    const lp = levelProgress(s.player.rep);
    const now = ctx.store.now();
    // display-only copy so rendering never mutates the save
    const view = structuredClone(s);
    ensureChallenges(view, now);
    const daily = view.challenges.filter((c) => c.period === 'daily');
    const weekly = view.challenges.filter((c) => c.period === 'weekly');

    const intro = !s.seenIntro ? `
      <div class="card" style="border-color:rgba(55,165,255,0.35);margin-bottom:14px">
        <div class="h-display" style="font-size:20px">Willkommen in der Nachtschicht.</div>
        <p class="muted small">Du startest mit <b>5.000 Credits</b>, einem müden Kompaktwagen und einem Stellplatz im Industrial District.
        Fahr Rennen, kauf Autos günstig, bau sie auf und werde zur Legende der Straße. Dein Fortschritt wird automatisch auf diesem Gerät gespeichert.</p>
        <div class="row wrap" style="margin-top:10px">
          <button class="btn primary" data-action="intro-race">Erstes Rennen</button>
          <button class="btn ghost" data-action="intro-dismiss">Verstanden</button>
        </div>
      </div>` : '';

    const hero = v ? (() => {
      const m = getModel(v.modelId);
      const st = computeStats(v);
      return `<div class="hero">
        <div class="stage idle">
          <div class="stage-label"><div class="tiny dim upper">Aktives Fahrzeug</div><div style="font-weight:900;font-size:17px">${esc(displayName(v))}</div>
          <div class="row" style="margin-top:6px;gap:6px">${classTag(m.class)}${piTag(st.pi)}${conditionTag(v.condition)}</div></div>
          ${renderOwnedSide(v, { headlights: true })}
        </div>
      </div>`;
    })() : '';

    const listings = [...s.market.listings].filter((l) => l.expiresAt > now)
      .sort((a, b) => (a.deal === 'bargain' ? -1 : 0) - (b.deal === 'bargain' ? -1 : 0)).slice(0, 3);
    const offers = listings.length ? listings.map((l) => {
      const m = modelOf(l);
      return `<button class="list-item" data-action="nav" data-tab="market" data-param='${JSON.stringify({ district: l.district })}' style="width:100%;text-align:left;color:inherit">
        <div class="grow"><div class="title">${esc(m.make)} ${esc(m.model)}</div>
        <div class="row" style="gap:6px;margin-top:4px">${classTag(m.class)}<span class="tag ${l.deal}">${l.deal === 'bargain' ? 'Schnäppchen' : l.deal === 'fair' ? 'Fair' : 'Teuer'}</span><span class="tag">${Math.round(l.vehicle.condition)}%</span></div></div>
        <div class="reward">${credits(l.price)}</div></button>`;
    }).join('') : `<div class="empty small">Öffne den Markt, um aktuelle Angebote zu laden.</div>`;

    const recent = s.races.recent.slice(0, 3).map((r) => {
      const e = getEvent(r.eventId);
      const solo = r.mode === 'drift' || r.mode === 'timeattack';
      const place = solo ? (r.medal ? r.medal.toUpperCase() : '—') : `P${r.position}`;
      return `<div class="list-item"><div class="mode-icon" style="width:34px;height:34px;color:var(--blue)">${MODE_ICONS[r.mode]}</div>
        <div class="grow"><div class="title small">${esc(e.name)}</div><div class="tiny dim">${RACE_MODE_INFO[r.mode].name} · ${r.mode === 'drift' ? `${(r.driftScore ?? 0).toLocaleString('de-DE')} Pkt` : raceTime(r.time)}</div></div>
        <div style="text-align:right"><div style="font-weight:900">${place}</div><div class="tiny orange">+${credits(r.credits)}</div></div></div>`;
    }).join('');

    return `
      ${intro}
      ${hero}
      <div class="hero-info">
        <div class="level-block">
          <div class="tiny dim upper">${esc(s.player.name)} · Level ${lp.level}</div>
          <div class="progress" style="margin-top:6px"><i style="width:${(lp.fraction * 100).toFixed(1)}%"></i></div>
          <div class="tiny dim num" style="margin-top:4px">${lp.needed ? `${Math.round(lp.into).toLocaleString('de-DE')} / ${lp.needed.toLocaleString('de-DE')} REP` : 'STREET LEGEND'}</div>
        </div>
        <div style="text-align:right"><div class="tiny dim upper">Credits</div><div class="big-num">${Math.round(s.player.credits).toLocaleString('de-DE')}</div></div>
      </div>
      <div class="quick">
        <button class="btn primary" data-action="nav" data-tab="race">${ICONS.race} Rennen</button>
        <button class="btn" data-action="nav" data-tab="garage">${ICONS.garage} Garage</button>
      </div>

      <div class="h-section">Daily Challenges <span class="tiny dim" data-countdown="${now + msUntilNextDay(now)}">${formatDuration(msUntilNextDay(now))}</span></div>
      <div class="list">${daily.map((c) => challengeRow(c, ctx)).join('')}</div>
      <div class="h-section">Weekly Challenges <span class="tiny dim" data-countdown="${now + msUntilNextWeek(now)}">${formatDuration(msUntilNextWeek(now))}</span></div>
      <div class="list">${weekly.map((c) => challengeRow(c, ctx)).join('')}</div>

      <div class="h-section">Neue Angebote<button class="link" data-action="nav" data-tab="market">Zum Markt</button></div>
      <div class="list">${offers}</div>

      ${recent ? `<div class="h-section">Letzte Rennen</div><div class="list">${recent}</div>` : ''}
    `;
  },

  action(action, data, ctx) {
    if (action === 'claim') {
      ctx.act('challenge:claim', (s, now) => claimChallenge(s, data.id!, now), {
        sound: 'reward', success: (r) => `Belohnung erhalten: +${credits(r.credits)} · +${r.rep} REP`,
      });
    } else if (action === 'intro-dismiss') {
      ctx.act('intro', (s) => { s.seenIntro = true; });
    } else if (action === 'intro-race') {
      ctx.act('intro', (s) => { s.seenIntro = true; });
      ctx.navigate('race', { district: 'industrial' });
    }
  },
};
