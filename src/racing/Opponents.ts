import { VEHICLES, getModel } from '../data/vehicles';
import { PAINT_COLORS } from '../data/upgrades';
import { Rng } from '../core/rng';
import { computeStatsFor } from '../vehicles/VehicleStats';
import { defaultVisual } from '../vehicles/VehicleFactory';
import type { UpgradePartId, VehicleStats, VisualConfig, WheelStyle } from '../types';

export const DRIVER_NAMES = [
  'Kaito "Ghost" Mori', 'Rina Vasquez', 'Dante Okafor', 'Yuna Park', 'Marek "Brick" Nowak', 'Selin Aydın',
  'Theo Laurent', 'Mika Hayashi', 'Jules "Smoke" Bennett', 'Nadia Petrov', 'Rio Santos', 'Hana Kessler',
  'Viktor Sato', 'Zoe Mbeki', 'Lukas Brandt', 'Akira "Shift" Nakamura', 'Lena Frost', 'Omar Haddad',
];

const PACKAGES: Partial<Record<UpgradePartId, number>>[] = [
  {},
  { intake: 1, exhaust: 1, tires: 1 },
  { ecu: 1, intake: 1, exhaust: 1, suspension: 1, tires: 2, brakes: 1 },
  { ecu: 2, intake: 1, exhaust: 2, turbo: 1, suspension: 2, tires: 2, brakes: 1, lightweight: 1 },
  { ecu: 3, intake: 2, exhaust: 3, turbo: 2, intercooler: 1, suspension: 3, tires: 3, brakes: 2, lightweight: 2, differential: 1 },
  { ecu: 3, intake: 2, exhaust: 3, camshaft: 2, turbo: 3, intercooler: 2, engine: 2, suspension: 4, tires: 4, brakes: 3, lightweight: 2, interior: 1, carbon: 2, differential: 2, transmission: 2 },
];

interface Candidate { modelId: string; pkg: number; pi: number }
let catalog: Candidate[] | null = null;

function buildCatalog(): Candidate[] {
  const out: Candidate[] = [];
  for (const m of VEHICLES) {
    if (m.class === 'X' && m.id !== 'velox_nocturne') continue; // collector cars do not race
    PACKAGES.forEach((pkg, i) => {
      out.push({ modelId: m.id, pkg: i, pi: computeStatsFor(m, { condition: 100, upgrades: pkg }).pi });
    });
  }
  return out;
}

export interface OpponentDef {
  name: string;
  modelId: string;
  upgrades: Partial<Record<UpgradePartId, number>>;
  visual: VisualConfig;
  stats: VehicleStats;
}

/** Picks `count` opponents whose builds land close to `targetPI`, deterministic for a given seed. */
export function pickOpponents(targetPI: number, count: number, seed: number): OpponentDef[] {
  catalog ??= buildCatalog();
  const rng = new Rng(seed);
  const fitting = catalog
    .filter((c) => c.pi <= targetPI + 15 && c.pi >= targetPI - 90)
    .sort((a, b) => Math.abs(a.pi - targetPI) - Math.abs(b.pi - targetPI));
  const pool = fitting.length >= count ? fitting.slice(0, Math.max(count * 4, 12)) : [...catalog].sort((a, b) => Math.abs(a.pi - targetPI) - Math.abs(b.pi - targetPI)).slice(0, 20);
  const names = [...DRIVER_NAMES];
  const result: OpponentDef[] = [];
  const usedModels = new Set<string>();
  for (let i = 0; i < count; i++) {
    const choices = pool.filter((c) => !usedModels.has(c.modelId));
    const pick = rng.pick(choices.length ? choices : pool);
    usedModels.add(pick.modelId);
    const model = getModel(pick.modelId);
    const nameIdx = rng.int(0, names.length - 1);
    const name = names.splice(nameIdx, 1)[0] ?? `Racer ${i + 1}`;
    const wheels: WheelStyle[] = ['fivespoke', 'mesh', 'sixspoke', 'deepdish', 'split', 'turbine'];
    const visual: VisualConfig = {
      ...defaultVisual(model),
      paint: rng.chance(0.6) ? rng.pick(PAINT_COLORS).hex : model.body.defaultPaint,
      wheelStyle: pick.pkg > 0 ? rng.pick(wheels) : 'stock',
      rideHeight: Math.min(3, pick.pkg > 1 ? rng.int(1, 3) : 0),
      spoiler: pick.pkg >= 3 && rng.chance(0.5) ? 'gtwing' : defaultVisual(model).spoiler,
    };
    result.push({ name, modelId: pick.modelId, upgrades: PACKAGES[pick.pkg], visual, stats: computeStatsFor(model, { condition: 100, upgrades: PACKAGES[pick.pkg], visual }) });
  }
  return result;
}
