import { credits } from '../../core/format';
import { formatDuration } from '../../core/time';
import { DISTRICTS, getDistrict } from '../../data/districts';
import { RACE_EVENTS } from '../../data/races';
import { activeVehicle } from '../../systems/GarageSystem';
import { attendMeet, meetCooldownLeft, meetRewardPreview, styleScore } from '../../systems/MeetSystem';
import { displayName } from '../../vehicles/VehicleFactory';
import { ICONS } from '../icons';
import { esc } from '../dom';
import type { Screen, UIContext } from '../App';
import type { DistrictId } from '../../types';

const state = { selected: 'industrial' as DistrictId };

/** Stylised night map – roads, river and the four districts with their points of interest. */
function mapSvg(ctx: UIContext): string {
  const s = ctx.save;
  const zones = DISTRICTS.map((d) => {
    const unlocked = s.districts.includes(d.id);
    const sel = d.id === state.selected;
    const { x, y, w, h } = d.map;
    const events = RACE_EVENTS.filter((e) => e.district === d.id).length;
    const pois = [
      { dx: 0.22, dy: 0.42, c: '#ff8a42', label: 'Händler' },
      { dx: 0.55, dy: 0.3, c: '#37a5ff', label: 'Tuning' },
      { dx: 0.75, dy: 0.62, c: '#49e4e8', label: 'Meet' },
      { dx: 0.35, dy: 0.72, c: '#f5f6f7', label: 'Rennen' },
    ];
    return `<g class="district-shape ${unlocked ? '' : 'locked'} ${sel ? 'selected' : ''}" data-action="district" data-id="${d.id}">
      <rect class="zone" x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${sel ? 'rgba(55,165,255,0.10)' : 'rgba(255,255,255,0.03)'}" stroke="${sel ? d.accent : 'rgba(255,255,255,0.12)'}" stroke-width="${sel ? 0.5 : 0.3}"/>
      ${blocks(x, y, w, h, d.id)}
      ${unlocked ? pois.map((p) => `<g class="poi"><circle cx="${x + w * p.dx}" cy="${y + h * p.dy}" r="${sel ? 2.1 : 1.6}" fill="${p.c}"/><circle cx="${x + w * p.dx}" cy="${y + h * p.dy}" r="${sel ? 4 : 3}" fill="${p.c}" opacity="0.18"/></g>`).join('') : ''}
      <text x="${x + 3}" y="${y + 6}" font-size="3.6" font-weight="800" letter-spacing="0.3" fill="${unlocked ? '#f5f6f7' : '#7d858f'}">${d.name.toUpperCase()}</text>
      <text x="${x + 3}" y="${y + 10.5}" font-size="2.6" fill="#7d858f">${unlocked ? `${events} Events` : `Level ${d.unlockLevel}`}</text>
      ${unlocked ? '' : `<g color="#7d858f" opacity="0.8">${ICONS.lock.replace('<svg ', `<svg x="${x + w / 2 - 4}" y="${y + h / 2 - 3}" width="8" height="8" `)}</g>`}
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 100 98" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M4 0H0V4" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="0.3"/></pattern></defs>
    <rect width="100" height="98" fill="#07090c"/><rect width="100" height="98" fill="url(#grid)"/>
    <path d="M-2 47 C20 44 30 50 50 47 S80 44 102 47" stroke="#0b2a3a" stroke-width="3.2" fill="none"/>
    <path d="M50 -2 V100 M-2 96 H102 M2 2 L98 96" stroke="rgba(255,255,255,0.08)" stroke-width="0.8" fill="none"/>
    ${zones}
  </svg>`;
}

function blocks(x: number, y: number, w: number, h: number, id: DistrictId): string {
  // deterministic little city blocks per district
  let out = '';
  let seed = id.length * 97;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const color = id === 'mountain' ? 'rgba(73,228,232,0.06)' : id === 'luxury' ? 'rgba(245,246,247,0.06)' : 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 16; i++) {
    const bw = 3 + rnd() * 6;
    const bh = 3 + rnd() * 5;
    const bx = x + 2 + rnd() * (w - bw - 4);
    const by = y + 13 + rnd() * (h - bh - 15);
    out += id === 'mountain'
      ? `<circle cx="${bx}" cy="${by}" r="${bw / 3}" fill="${color}"/>`
      : `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${color}"/>`;
  }
  return out;
}

export const CityScreen: Screen = {
  id: 'city',
  title: 'City',
  music: 'menu',
  ambient: () => ({ district: state.selected, mode: 'city' }),

  render(ctx) {
    const s = ctx.save;
    const d = getDistrict(state.selected);
    const unlocked = s.districts.includes(d.id);
    const now = ctx.store.now();
    const v = activeVehicle(s);
    const score = v ? styleScore(v) : 0;
    const cooldown = meetCooldownLeft(s, d.meet.id, now);
    const preview = meetRewardPreview(d.meet.id, score);
    const events = RACE_EVENTS.filter((e) => e.district === d.id);
    return `
      <div class="h-display">Die Stadt</div>
      <p class="small muted" style="margin:4px 0 12px">Tippe auf einen Distrikt. Neue Gebiete öffnen sich mit deinem Ruf.</p>
      <div class="map-wrap">${mapSvg(ctx)}</div>
      <div class="card" style="margin-top:12px;border-color:${unlocked ? 'var(--line)' : 'rgba(255,255,255,0.05)'}">
        <div class="row between">
          <div><div class="tiny upper" style="color:${d.accent}">${esc(d.tagline)}</div><div style="font-weight:900;font-size:20px">${esc(d.name)}</div></div>
          ${unlocked ? '<span class="tag good">Offen</span>' : `<span class="tag locked">Ab Level ${d.unlockLevel}</span>`}
        </div>
        <p class="small muted">${esc(d.description)}</p>
      </div>
      ${unlocked ? `
      <div class="h-section">Orte</div>
      <div class="list">
        <button class="list-item" style="width:100%;text-align:left;color:inherit" data-action="nav" data-tab="market" data-param='${JSON.stringify({ district: d.id })}'>
          <span style="color:var(--orange)">${ICONS.market}</span><div class="grow"><div class="title">${esc(d.dealer.name)}</div><div class="tiny dim">Gebrauchtwagenhändler</div></div>${ICONS.right}</button>
        <button class="list-item" style="width:100%;text-align:left;color:inherit" data-action="nav" data-tab="garage" data-param='${JSON.stringify({ tab: 'tuning' })}'>
          <span style="color:var(--blue)">${ICONS.wrench}</span><div class="grow"><div class="title">${esc(d.tuningShop)}</div><div class="tiny dim">Tuning-Shop – Teile dieses Distrikts</div></div>${ICONS.right}</button>
        <button class="list-item" style="width:100%;text-align:left;color:inherit" data-action="nav" data-tab="race" data-param='${JSON.stringify({ district: d.id })}'>
          <span>${ICONS.race}</span><div class="grow"><div class="title">${events.length} Rennen & Events</div><div class="tiny dim">${[...new Set(events.map((e) => e.mode))].join(' · ').toUpperCase()}</div></div>${ICONS.right}</button>
      </div>
      <div class="h-section">Car Meet</div>
      <div class="card">
        <div class="row between"><div><div style="font-weight:900">${esc(d.meet.name)}</div><div class="small muted">${esc(d.meet.description)}</div></div><span style="color:var(--cyan)">${ICONS.star}</span></div>
        <div class="kv" style="margin-top:12px">
          <div><small>Dein Style</small><strong class="${score >= d.meet.minStyle ? 'good' : 'bad'}">${score}</strong></div>
          <div><small>Mindestens</small><strong>${d.meet.minStyle}</strong></div>
          <div><small>Belohnung</small><strong class="small">+${preview.rep} REP<br>+${credits(preview.credits)}</strong></div>
        </div>
        <p class="tiny dim">Mit: ${v ? esc(displayName(v)) : '—'}. Style steigt mit Seltenheit, Zustand, Leistung und optischem Tuning.</p>
        ${cooldown > 0
    ? `<button class="btn block" disabled>Nächstes Treffen in <span data-countdown="${now + cooldown}">${formatDuration(cooldown)}</span></button>`
    : `<button class="btn block primary" data-action="meet" ${score < d.meet.minStyle ? 'disabled' : ''}>Am Treffen teilnehmen</button>`}
      </div>` : `<div class="notice" style="margin-top:12px">Erreiche Level ${d.unlockLevel}, um ${esc(d.name)} freizuschalten. Rep bekommst du durch Rennen, Car Meets und Challenges.</div>`}
    `;
  },

  action(action, data, ctx) {
    if (action === 'district') {
      state.selected = data.id as DistrictId;
      ctx.audio.ui('click');
      ctx.rerender();
    } else if (action === 'meet') {
      const d = getDistrict(state.selected);
      ctx.act('meet:attend', (s, now) => attendMeet(s, d.meet.id, now), {
        sound: 'reward', success: (r) => `Car Meet: Style ${r.score} · +${r.rep} REP · +${credits(r.credits)}`,
      });
    }
  },
};
