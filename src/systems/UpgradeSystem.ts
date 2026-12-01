import { BALANCE } from '../data/balance';
import { CLASS_COST_MULTIPLIER, SPOILER_STYLES, VISUAL_COSTS, WHEEL_STYLES, getPart } from '../data/upgrades';
import { getModel } from '../data/vehicles';
import { getDistrict } from '../data/districts';
import { assertGame } from '../core/errors';
import { spendCredits } from './EconomySystem';
import { getVehicle, updateMaxHp } from './GarageSystem';
import { track } from './ChallengeSystem';
import type { OwnedVehicle, SaveData, UpgradePartId, VisualConfig } from '../types';

export function partPrice(v: OwnedVehicle, partId: UpgradePartId, level: number): number {
  const model = getModel(v.modelId);
  const part = getPart(partId);
  const def = part.levels[level - 1];
  return Math.round((def.cost * CLASS_COST_MULTIPLIER[model.class]) / 10) * 10;
}

export function installedLevel(v: OwnedVehicle, partId: UpgradePartId): number {
  return v.upgrades[partId] ?? 0;
}

/** Returns null if the next level of `partId` can be installed, otherwise a human-readable reason. */
export function installBlocker(s: SaveData, v: OwnedVehicle, partId: UpgradePartId): string | null {
  const part = getPart(partId);
  const current = installedLevel(v, partId);
  if (current >= part.levels.length) return 'Maximale Stufe installiert.';
  const next = part.levels[current];
  if (s.player.level < next.level) return `Benötigt Level ${next.level}.`;
  if (!s.districts.includes(next.district)) return `Erhältlich in ${getDistrict(next.district).name}.`;
  for (const req of part.requires ?? []) {
    if (installedLevel(v, req) < 1) return `Benötigt zuerst: ${getPart(req).name}.`;
  }
  return null;
}

export function installNext(s: SaveData, uid: string, partId: UpgradePartId, now: number): { level: number; price: number } {
  const v = getVehicle(s, uid);
  const blocker = installBlocker(s, v, partId);
  assertGame(!blocker, blocker ?? '');
  const level = installedLevel(v, partId) + 1;
  const price = partPrice(v, partId, level);
  spendCredits(s, price);
  v.upgrades[partId] = level;
  v.invested += price;
  s.stats.upgradesInstalled++;
  if (partId === 'turbo' && level === 1) s.stats.turbosInstalled++;
  const hp = updateMaxHp(s, v);
  track(s, 'upgrade', 1, now);
  track(s, 'hpBuilt', hp, now);
  return { level, price };
}

/** Removes a part completely (no refund). Useful to fit under event PI limits. Dependent parts are removed too. */
export function uninstallPart(s: SaveData, uid: string, partId: UpgradePartId): void {
  const v = getVehicle(s, uid);
  const current = installedLevel(v, partId);
  assertGame(current > 0, 'Teil ist nicht verbaut.');
  const removeIds: UpgradePartId[] = [partId];
  for (const [id] of Object.entries(v.upgrades) as [UpgradePartId, number][]) {
    if (getPart(id).requires?.includes(partId)) removeIds.push(id);
  }
  for (const id of removeIds) {
    const lvl = installedLevel(v, id);
    let value = 0;
    for (let l = 1; l <= lvl; l++) value += partPrice(v, id, l);
    v.invested = Math.max(0, v.invested - value);
    delete v.upgrades[id];
  }
}

/* ------------------------------ VISUALS ------------------------------ */

function visualMultiplier(v: OwnedVehicle): number {
  return BALANCE.classCostMultiplierVisual[getModel(v.modelId).class];
}

export function visualPrice<K extends keyof VisualConfig>(v: OwnedVehicle, key: K, value: VisualConfig[K]): number {
  let base = 0;
  switch (key) {
    case 'paint': base = VISUAL_COSTS.paint; break;
    case 'paintFinish': base = VISUAL_COSTS.paintFinish[value as VisualConfig['paintFinish']]; break;
    case 'wheelStyle': base = WHEEL_STYLES.find((w) => w.id === value)?.cost ?? 0; break;
    case 'wheelColor': base = VISUAL_COSTS.wheelColor; break;
    case 'rideHeight': base = Math.abs((value as number) - v.visual.rideHeight) * VISUAL_COSTS.rideHeightStep; break;
    case 'frontLip': base = value ? VISUAL_COSTS.frontLip : 0; break;
    case 'sideSkirts': base = value ? VISUAL_COSTS.sideSkirts : 0; break;
    case 'spoiler': base = SPOILER_STYLES.find((sp) => sp.id === value)?.cost ?? 0; break;
    case 'diffuser': base = value ? VISUAL_COSTS.diffuser : 0; break;
    case 'exhaustTips': base = VISUAL_COSTS.exhaustTips[value as VisualConfig['exhaustTips']]; break;
    case 'tint': base = Math.abs((value as number) - v.visual.tint) * VISUAL_COSTS.tintStep; break;
  }
  return Math.round((base * visualMultiplier(v)) / 10) * 10;
}

const VALIDATORS: { [K in keyof VisualConfig]: (x: unknown) => boolean } = {
  paint: (x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x),
  paintFinish: (x) => x === 'gloss' || x === 'matte' || x === 'metallic',
  wheelStyle: (x) => WHEEL_STYLES.some((w) => w.id === x),
  wheelColor: (x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x),
  rideHeight: (x) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 3,
  frontLip: (x) => typeof x === 'boolean',
  sideSkirts: (x) => typeof x === 'boolean',
  spoiler: (x) => SPOILER_STYLES.some((sp) => sp.id === x),
  diffuser: (x) => typeof x === 'boolean',
  exhaustTips: (x) => x === 'stock' || x === 'dual' || x === 'quad' || x === 'center',
  tint: (x) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 3,
};

export function applyVisual<K extends keyof VisualConfig>(s: SaveData, uid: string, key: K, value: VisualConfig[K], now: number): { price: number } {
  const v = getVehicle(s, uid);
  assertGame(VALIDATORS[key](value), 'Ungültige Option.');
  assertGame(v.visual[key] !== value, 'Bereits ausgewählt.');
  const price = visualPrice(v, key, value);
  spendCredits(s, price);
  v.visual[key] = value;
  v.investedVisual += price;
  if (price > 0) {
    s.stats.visualsApplied++;
    track(s, 'visual', 1, now);
  }
  return { price };
}
