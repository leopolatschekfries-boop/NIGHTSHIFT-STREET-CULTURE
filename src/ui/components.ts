import { getModel } from '../data/vehicles';
import { credits, num } from '../core/format';
import { computeStats, conditionLabel, piClass } from '../vehicles/VehicleStats';
import { displayName } from '../vehicles/VehicleFactory';
import { renderOwnedSide } from '../vehicles/CarRenderer';
import { esc } from './dom';
import type { OwnedVehicle, Rarity, VehicleStats } from '../types';

export function classTag(cls: string): string {
  return `<span class="tag class class-${cls}">${cls}</span>`;
}

export function piTag(pi: number): string {
  return `<span class="tag class class-${piClass(pi)}">PI ${pi}</span>`;
}

const RARITY_DE: Record<Rarity, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
export function rarityTag(r: Rarity): string {
  return `<span class="tag rarity-${r}">${RARITY_DE[r]}</span>`;
}

export function conditionTag(cond: number): string {
  const label = conditionLabel(cond);
  const color = cond >= 72 ? 'good' : cond >= 50 ? '' : 'bad';
  return `<span class="tag ${color}">${label} · ${Math.round(cond)}%</span>`;
}

export function levelRing(fraction: number, level: number, size = 26): string {
  const r = size / 2 - 2.5;
  const c = 2 * Math.PI * r;
  return `<svg class="level-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,0.12)" stroke-width="3" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#37a5ff" stroke-width="3" fill="none" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.max(0, Math.min(1, fraction)))}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="10" font-weight="800" fill="#f5f6f7">${level}</text>
  </svg>`;
}

interface StatRow { label: string; value: string; frac: number; next?: number }

export function statRows(stats: VehicleStats, preview?: VehicleStats): string {
  const rows: StatRow[] = [
    { label: 'Leistung', value: `${Math.round(stats.hp)} PS`, frac: Math.min(1, stats.hp / 900), next: preview && Math.min(1, preview.hp / 900) },
    { label: 'Beschl.', value: `${stats.zeroToHundred.toFixed(1)} s`, frac: stats.acceleration / 100, next: preview && preview.acceleration / 100 },
    { label: 'Vmax', value: `${Math.round(stats.topSpeed)}`, frac: Math.min(1, (stats.topSpeed - 120) / 330), next: preview && Math.min(1, (preview.topSpeed - 120) / 330) },
    { label: 'Handling', value: `${Math.round(stats.handling)}`, frac: stats.handling / 100, next: preview && preview.handling / 100 },
    { label: 'Bremsen', value: `${Math.round(stats.braking)}`, frac: stats.braking / 100, next: preview && preview.braking / 100 },
    { label: 'Traktion', value: `${Math.round(stats.traction)}`, frac: stats.traction / 100, next: preview && preview.traction / 100 },
    { label: 'Zuverl.', value: `${Math.round(stats.reliability)}`, frac: stats.reliability / 100, next: preview && preview.reliability / 100 },
  ];
  return `<div class="stats">${rows.map((r) => `
    <div class="stat"><span class="label">${r.label}</span>
      <span class="bar">${r.next !== undefined && r.next > r.frac ? `<b style="width:${(r.next * 100).toFixed(1)}%"></b>` : ''}<i style="width:${(Math.min(r.frac, r.next ?? r.frac) * 100).toFixed(1)}%"></i></span>
      <span class="value">${r.value}</span></div>`).join('')}</div>`;
}

export function specGrid(stats: VehicleStats, units: 'kmh' | 'mph'): string {
  const v = units === 'mph' ? `${Math.round(stats.topSpeed * 0.621)} mph` : `${Math.round(stats.topSpeed)} km/h`;
  return `<div class="kv">
    <div><small>PI</small><strong>${stats.pi}</strong></div>
    <div><small>Leistung</small><strong>${Math.round(stats.hp)} PS</strong></div>
    <div><small>Drehmoment</small><strong>${Math.round(stats.torque)} Nm</strong></div>
    <div><small>Gewicht</small><strong>${num(stats.weight)} kg</strong></div>
    <div><small>0-100</small><strong>${stats.zeroToHundred.toFixed(1)} s</strong></div>
    <div><small>Vmax</small><strong>${v}</strong></div>
  </div>`;
}

export function carItem(v: OwnedVehicle, opts: { active?: boolean; action?: string; extra?: string } = {}): string {
  const model = getModel(v.modelId);
  const stats = computeStats(v);
  return `<button class="car-item ${opts.active ? 'active' : ''}" data-action="${opts.action ?? 'select-car'}" data-id="${v.uid}">
    <div class="thumb">${renderOwnedSide(v, { shadow: false })}</div>
    <div>
      <div class="title">${esc(displayName(v))}</div>
      <div class="dim small">${model.year} · ${model.segment}</div>
      <div class="meta">${classTag(model.class)}${piTag(stats.pi)}${conditionTag(v.condition)}${opts.extra ?? ''}</div>
    </div>
  </button>`;
}

export function creditsLine(n: number): string {
  return `<span class="num">${credits(n)}</span>`;
}

export function effectChips(before: VehicleStats, after: VehicleStats): string {
  const chips: string[] = [];
  const add = (label: string, diff: number, digits = 0, invert = false, unit = '') => {
    if (Math.abs(diff) < (digits ? 0.05 : 0.5)) return;
    const good = invert ? diff < 0 : diff > 0;
    chips.push(`<span class="effect ${good ? '' : 'neg'}">${label} ${diff > 0 ? '+' : ''}${diff.toFixed(digits)}${unit}</span>`);
  };
  add('PS', after.hp - before.hp);
  add('0-100', after.zeroToHundred - before.zeroToHundred, 2, true, 's');
  add('Vmax', after.topSpeed - before.topSpeed);
  add('Handling', after.handling - before.handling);
  add('Bremsen', after.braking - before.braking);
  add('Traktion', after.traction - before.traction);
  add('Gewicht', after.weight - before.weight, 0, true, 'kg');
  add('Zuverl.', after.reliability - before.reliability);
  add('PI', after.pi - before.pi);
  return chips.join('');
}
