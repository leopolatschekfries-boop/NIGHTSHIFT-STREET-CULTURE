import { BALANCE } from '../data/balance';
import { DISTRICTS } from '../data/districts';
import type { DistrictId, SaveData } from '../types';

const { maxLevel, baseRep, exponent } = BALANCE.progression;

/** Reputation needed to go from `level` to `level + 1`. */
export function repToNext(level: number): number {
  if (level >= maxLevel) return Infinity;
  return Math.round(baseRep * Math.pow(level, exponent));
}

/** Total reputation required to reach `level`. */
export function totalRepForLevel(level: number): number {
  let total = 0;
  for (let l = 1; l < Math.min(level, maxLevel); l++) total += repToNext(l);
  return total;
}

export function levelForRep(totalRep: number): number {
  let level = 1;
  let acc = 0;
  while (level < maxLevel && acc + repToNext(level) <= totalRep) {
    acc += repToNext(level);
    level++;
  }
  return level;
}

export function levelProgress(totalRep: number): { level: number; into: number; needed: number; fraction: number } {
  const level = levelForRep(totalRep);
  if (level >= maxLevel) return { level, into: 0, needed: 0, fraction: 1 };
  const into = totalRep - totalRepForLevel(level);
  const needed = repToNext(level);
  return { level, into, needed, fraction: into / needed };
}

export interface RepGain {
  levelsGained: number[];
  newDistricts: DistrictId[];
}

export function addRep(s: SaveData, amount: number): RepGain {
  const before = s.player.level;
  s.player.rep += Math.max(0, Math.round(amount));
  s.player.level = levelForRep(s.player.rep);
  const levelsGained: number[] = [];
  for (let l = before + 1; l <= s.player.level; l++) levelsGained.push(l);
  return { levelsGained, newDistricts: syncDistricts(s) };
}

/** Unlocks districts the player's level qualifies for. Returns newly unlocked ids. */
export function syncDistricts(s: SaveData): DistrictId[] {
  const unlocked: DistrictId[] = [];
  for (const d of DISTRICTS) {
    if (s.player.level >= d.unlockLevel && !s.districts.includes(d.id)) {
      s.districts.push(d.id);
      unlocked.push(d.id);
    }
  }
  return unlocked;
}
