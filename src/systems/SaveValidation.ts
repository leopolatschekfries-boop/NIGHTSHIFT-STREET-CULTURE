import { hasModel } from '../data/vehicles';
import { DISTRICTS } from '../data/districts';
import { GARAGE_LEVELS } from '../data/garages';
import { defaultVisual } from '../vehicles/VehicleFactory';
import { getModel } from '../data/vehicles';
import { hashString } from '../core/rng';
import { clamp } from '../core/format';
import { createNewSave, defaultSettings, defaultStats, SAVE_VERSION } from './SaveFactory';
import { levelForRep } from './ProgressionSystem';
import { UPGRADE_PARTS } from '../data/upgrades';
import type { OwnedVehicle, SaveData } from '../types';

export class SaveError extends Error {}

type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/**
 * Migrations keyed by the version they upgrade *from*. Add a new entry whenever SAVE_VERSION increases.
 * Example for a future v2: `1: (raw) => ({ ...raw, version: 2, newField: default })`.
 */
export const MIGRATIONS: Record<number, Migration> = {};

export function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  let data = raw;
  let version = typeof data.version === 'number' ? data.version : NaN;
  if (!Number.isFinite(version)) throw new SaveError('Spielstand hat keine Versionsnummer.');
  if (version > SAVE_VERSION) throw new SaveError('Dieser Spielstand stammt aus einer neueren Spielversion.');
  while (version < SAVE_VERSION) {
    const m = MIGRATIONS[version];
    if (!m) throw new SaveError(`Keine Migration von Version ${version} verfügbar.`);
    data = m(data);
    version = data.version as number;
  }
  return data;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, fallback: number) => (typeof x === 'number' && Number.isFinite(x) ? x : fallback);
const VALID_PARTS = new Set(UPGRADE_PARTS.map((p) => p.id));

function sanitizeVehicle(raw: unknown): OwnedVehicle | null {
  if (!isObj(raw) || typeof raw.uid !== 'string' || typeof raw.modelId !== 'string' || !hasModel(raw.modelId)) return null;
  const model = getModel(raw.modelId);
  const upgrades: OwnedVehicle['upgrades'] = {};
  if (isObj(raw.upgrades)) {
    for (const [k, lvl] of Object.entries(raw.upgrades)) {
      const part = UPGRADE_PARTS.find((p) => p.id === k);
      if (VALID_PARTS.has(k as never) && part && Number.isInteger(lvl) && (lvl as number) > 0) {
        upgrades[part.id] = Math.min(lvl as number, part.levels.length);
      }
    }
  }
  const visual = { ...defaultVisual(model), ...(isObj(raw.visual) ? raw.visual : {}) } as OwnedVehicle['visual'];
  return {
    uid: raw.uid,
    modelId: raw.modelId,
    condition: clamp(num(raw.condition, 100), 0, 100),
    mileage: Math.max(0, num(raw.mileage, 0)),
    upgrades,
    visual,
    hiddenDamage: Math.max(0, num(raw.hiddenDamage, 0)),
    hiddenDamageKnown: raw.hiddenDamageKnown === true,
    purchasePrice: Math.max(0, num(raw.purchasePrice, 0)),
    invested: Math.max(0, num(raw.invested, 0)),
    investedVisual: Math.max(0, num(raw.investedVisual, 0)),
    repairSpent: Math.max(0, num(raw.repairSpent, 0)),
    acquiredAt: num(raw.acquiredAt, Date.now()),
    races: Math.max(0, num(raw.races, 0)),
    wins: Math.max(0, num(raw.wins, 0)),
    nickname: typeof raw.nickname === 'string' ? raw.nickname.slice(0, 24) : undefined,
  };
}

/**
 * Validates and repairs a (migrated) save object. Throws SaveError when the data is unusable,
 * otherwise returns a complete, type-safe SaveData with values clamped into valid ranges.
 */
export function validateSave(input: unknown): SaveData {
  if (!isObj(input)) throw new SaveError('Spielstand ist kein gültiges Objekt.');
  const raw = migrate(input);
  if (!isObj(raw.player) || !isObj(raw.garage)) throw new SaveError('Spielstand ist unvollständig (Spieler/Garage fehlt).');
  const now = Date.now();
  const base = createNewSave(num(raw.createdAt, now));
  const player = raw.player;
  const garage = raw.garage;

  const vehicles = (Array.isArray(garage.vehicles) ? garage.vehicles : []).map(sanitizeVehicle).filter((v): v is OwnedVehicle => !!v);
  const uniq = new Map(vehicles.map((v) => [v.uid, v]));
  if (uniq.size === 0) throw new SaveError('Spielstand enthält keine gültigen Fahrzeuge.');
  const garageLevel = clamp(Math.round(num(garage.level, 1)), 1, GARAGE_LEVELS.length);
  const list = [...uniq.values()];
  const activeUid = typeof garage.activeUid === 'string' && uniq.has(garage.activeUid) ? garage.activeUid : list[0].uid;

  const rep = Math.max(0, Math.round(num(player.rep, 0)));
  const save: SaveData = {
    ...base,
    version: SAVE_VERSION,
    createdAt: num(raw.createdAt, now),
    updatedAt: num(raw.updatedAt, now),
    player: {
      name: typeof player.name === 'string' && player.name.trim() ? player.name.trim().slice(0, 20) : 'Driver',
      credits: Math.max(0, Math.round(num(player.credits, 0))),
      rep,
      level: levelForRep(rep),
    },
    garage: { level: garageLevel, vehicles: list, activeUid },
    districts: Array.isArray(raw.districts)
      ? (raw.districts.filter((d) => DISTRICTS.some((x) => x.id === d)) as SaveData['districts'])
      : ['industrial'],
    market: isObj(raw.market) && Array.isArray(raw.market.listings)
      ? {
        listings: (raw.market.listings as unknown[]).filter((l) => isObj(l) && sanitizeVehicle((l as Record<string, unknown>).vehicle)) as SaveData['market']['listings'],
        rngState: num(raw.market.rngState, base.market.rngState) >>> 0,
        lastRefresh: num(raw.market.lastRefresh, 0),
        refreshesToday: isObj(raw.market.refreshesToday) ? raw.market.refreshesToday as SaveData['market']['refreshesToday'] : { key: '', count: 0 },
      }
      : base.market,
    races: isObj(raw.races)
      ? {
        best: isObj(raw.races.best) ? raw.races.best as SaveData['races']['best'] : {},
        wins: isObj(raw.races.wins) ? raw.races.wins as SaveData['races']['wins'] : {},
        recent: Array.isArray(raw.races.recent) ? (raw.races.recent as SaveData['races']['recent']).slice(0, 12) : [],
        seed: num(raw.races.seed, base.races.seed) >>> 0,
        daily: isObj(raw.races.daily) ? raw.races.daily as SaveData['races']['daily'] : { key: '', counts: {} },
      }
      : base.races,
    achievements: isObj(raw.achievements) ? raw.achievements as Record<string, number> : {},
    challenges: Array.isArray(raw.challenges) ? raw.challenges as SaveData['challenges'] : [],
    meets: isObj(raw.meets) ? raw.meets as Record<string, number> : {},
    stats: { ...defaultStats(), ...(isObj(raw.stats) ? raw.stats : {}) } as SaveData['stats'],
    settings: { ...defaultSettings(), ...(isObj(raw.settings) ? raw.settings : {}) } as SaveData['settings'],
    lastSeen: num(raw.lastSeen, now),
    seenIntro: raw.seenIntro === true,
  };
  if (!save.districts.includes('industrial')) save.districts.unshift('industrial');
  return save;
}

/* ------------------------------ EXPORT / IMPORT ------------------------------ */

export const EXPORT_FORMAT = 'nightshift-street-culture-save';

export function exportSave(save: SaveData): string {
  const data = JSON.stringify(save);
  return JSON.stringify({ format: EXPORT_FORMAT, version: save.version, exportedAt: new Date().toISOString(), checksum: hashString(data), data: save }, null, 2);
}

export function importSave(text: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SaveError('Die Datei ist kein gültiges JSON.');
  }
  if (!isObj(parsed) || parsed.format !== EXPORT_FORMAT || !isObj(parsed.data)) {
    throw new SaveError('Die Datei ist kein NIGHTSHIFT-Spielstand.');
  }
  if (parsed.checksum !== hashString(JSON.stringify(parsed.data))) {
    throw new SaveError('Prüfsumme stimmt nicht – die Datei ist beschädigt oder wurde verändert.');
  }
  return validateSave(parsed.data);
}
