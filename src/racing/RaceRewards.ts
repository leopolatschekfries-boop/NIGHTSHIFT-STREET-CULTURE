import { BALANCE } from '../data/balance';
import { RACE_EVENTS } from '../data/races';
import { getDistrict } from '../data/districts';
import { assertGame } from '../core/errors';
import { dayKey } from '../core/time';
import { clamp } from '../core/format';
import { computeStats } from '../vehicles/VehicleStats';
import { addCredits, spendCredits } from '../systems/EconomySystem';
import { addRep } from '../systems/ProgressionSystem';
import { getVehicle } from '../systems/GarageSystem';
import { track } from '../systems/ChallengeSystem';
import type { OwnedVehicle, RaceEvent, RaceResult, SaveData } from '../types';

export const MIN_RACE_CONDITION = 15;

/** What the race scene reports back after the finish line. */
export interface RaceOutcome {
  position: number;
  totalRacers: number;
  time: number;
  bestLap?: number;
  driftScore?: number;
  wallHits: number;
  distanceM: number;
  perfectLaunch?: boolean;
}

export function entryBlocker(s: SaveData, event: RaceEvent, v: OwnedVehicle | null): string | null {
  if (!v) return 'Du brauchst ein Fahrzeug.';
  if (!s.districts.includes(event.district)) return `${getDistrict(event.district).name} ist noch gesperrt.`;
  if (s.player.level < event.requiredLevel) return `Benötigt Level ${event.requiredLevel}.`;
  if (event.maxPI && computeStats(v).pi > event.maxPI) return `Dein Fahrzeug überschreitet PI ${event.maxPI}.`;
  if (v.condition < MIN_RACE_CONDITION) return `Fahrzeug zu beschädigt (min. ${MIN_RACE_CONDITION} %). Ab in die Werkstatt!`;
  if (s.player.credits < event.entryFee) return 'Nicht genug Credits für das Startgeld.';
  return null;
}

/** Called when the race starts. The entry fee is paid up-front and is not refunded on quitting. */
export function enterRace(s: SaveData, event: RaceEvent, uid: string): void {
  const v = getVehicle(s, uid);
  const blocker = entryBlocker(s, event, v);
  assertGame(!blocker, blocker ?? '');
  spendCredits(s, event.entryFee);
}

export function medalFor(event: RaceEvent, outcome: RaceOutcome): 'gold' | 'silver' | 'bronze' | null {
  const t = event.targets;
  if (!t) return null;
  if (event.mode === 'drift') {
    const score = outcome.driftScore ?? 0;
    return score >= t.gold ? 'gold' : score >= t.silver ? 'silver' : score >= t.bronze ? 'bronze' : null;
  }
  return outcome.time <= t.gold ? 'gold' : outcome.time <= t.silver ? 'silver' : outcome.time <= t.bronze ? 'bronze' : null;
}

export function repeatFactor(s: SaveData, eventId: string, now: number): number {
  const key = dayKey(now);
  const count = s.races.daily.key === key ? s.races.daily.counts[eventId] ?? 0 : 0;
  return Math.max(BALANCE.race.repeatFloor, 1 - count * BALANCE.race.repeatPenalty);
}

function isSolo(event: RaceEvent): boolean {
  return event.mode === 'drift' || event.mode === 'timeattack';
}

/** Applies all race consequences to the save and returns the result shown to the player. */
export function applyRaceResult(s: SaveData, event: RaceEvent, uid: string, outcome: RaceOutcome, now: number): RaceResult {
  const v = getVehicle(s, uid);
  const solo = isSolo(event);
  const medal = solo ? medalFor(event, outcome) : null;
  const position = solo ? (medal === 'gold' ? 1 : medal === 'silver' ? 2 : medal === 'bronze' ? 3 : 4) : clamp(outcome.position, 1, outcome.totalRacers);
  const won = solo ? medal === 'gold' : position === 1;

  const creditFactor = solo
    ? BALANCE.race.medalFactor[medal ?? 'none']
    : BALANCE.race.positionCredits[position - 1] ?? 0.02;
  const repFactor = solo
    ? Math.max(0.2, BALANCE.race.medalFactor[medal ?? 'none'])
    : BALANCE.race.positionRep[position - 1] ?? 0.05;
  const repeat = repeatFactor(s, event.id, now);

  let credits = Math.round(event.rewardCredits * creditFactor * repeat);
  let rep = Math.round(event.rewardRep * repFactor * repeat);
  const bonuses: RaceResult['bonuses'] = [];

  if (won && !(s.races.wins[event.id] > 0) && event.firstWinBonus) {
    bonuses.push({ label: 'Erster Sieg', credits: event.firstWinBonus, rep: Math.round(event.rewardRep * 0.5) });
  }
  if (won && outcome.wallHits === 0 && !solo) {
    bonuses.push({ label: 'Sauberes Rennen', credits: Math.round(event.rewardCredits * 0.1 * repeat), rep: Math.round(event.rewardRep * 0.1) });
  }
  if (outcome.perfectLaunch) {
    bonuses.push({ label: 'Perfekter Start', credits: Math.round(event.rewardCredits * 0.05), rep: Math.round(event.rewardRep * 0.05) });
  }

  // Personal best
  const prev = s.races.best[event.id];
  let personalBest = false;
  if (event.mode === 'drift') {
    const score = outcome.driftScore ?? 0;
    personalBest = score > 0 && (!prev || score > (prev.driftScore ?? 0));
    if (personalBest) s.races.best[event.id] = { time: outcome.time, driftScore: score, medal };
  } else if (outcome.time > 0 && (solo || position === 1 || !prev)) {
    personalBest = !prev || outcome.time < prev.time;
    if (personalBest) s.races.best[event.id] = { time: outcome.time, medal: medal ?? prev?.medal ?? null };
  }
  if (personalBest && prev) bonuses.push({ label: 'Neue Bestleistung', credits: 0, rep: Math.round(event.rewardRep * 0.15) });

  for (const b of bonuses) {
    credits += b.credits;
    rep += b.rep;
  }

  // Wear & mileage
  const wear = Math.round((BALANCE.race.wear[event.mode] + outcome.wallHits * BALANCE.race.wallHitWear) * 10) / 10;
  v.condition = Math.max(0, Math.round((v.condition - wear) * 10) / 10);
  v.mileage += Math.round(outcome.distanceM / 1000);
  v.races++;
  if (won) v.wins++;

  // Stats
  s.stats.racesRun++;
  s.stats.distanceKm = Math.round((s.stats.distanceKm + outcome.distanceM / 1000) * 10) / 10;
  if (won) {
    s.stats.racesWon++;
    s.races.wins[event.id] = (s.races.wins[event.id] ?? 0) + 1;
    if (event.mode === 'drag') s.stats.dragWins++;
  }
  if (!solo && position <= 3) s.stats.podiums++;
  if (medal === 'gold') s.stats.goldMedals++;
  if (event.mode === 'drift') s.stats.driftBest = Math.max(s.stats.driftBest, outcome.driftScore ?? 0);
  if (outcome.perfectLaunch) s.stats.perfectLaunches++;

  // Repeat counter
  const key = dayKey(now);
  if (s.races.daily.key !== key) s.races.daily = { key, counts: {} };
  s.races.daily.counts[event.id] = (s.races.daily.counts[event.id] ?? 0) + 1;

  // Challenges
  track(s, 'raceRun', 1, now);
  if (won) track(s, 'raceWin', 1, now);
  if (won && event.mode === 'drag') track(s, 'dragWin', 1, now);
  if (!solo && position <= 3) track(s, 'podium', 1, now);
  if (event.mode === 'drift') track(s, 'driftScore', outcome.driftScore ?? 0, now);
  if (event.mode === 'timeattack' && medal === 'gold') track(s, 'timeAttackGold', 1, now);

  // Rewards
  const levelBefore = s.player.level;
  addCredits(s, credits, 'race', now);
  const gain = addRep(s, rep);
  const unlocks: string[] = [];
  for (const l of gain.levelsGained) unlocks.push(`Level ${l} erreicht`);
  for (const d of gain.newDistricts) unlocks.push(`Neuer Distrikt: ${getDistrict(d).name}`);
  for (const e of RACE_EVENTS) {
    if (e.requiredLevel > levelBefore && e.requiredLevel <= s.player.level && s.districts.includes(e.district)) {
      unlocks.push(`Neues Event: ${e.name}`);
    }
  }

  const result: RaceResult = {
    eventId: event.id, mode: event.mode, vehicleUid: uid, position, totalRacers: solo ? 1 : outcome.totalRacers,
    time: outcome.time, bestLap: outcome.bestLap, driftScore: outcome.driftScore, medal, credits, rep, bonuses,
    unlocks, wear, personalBest, finishedAt: now,
  };
  s.races.recent.unshift(result);
  s.races.recent = s.races.recent.slice(0, 12);
  return result;
}
