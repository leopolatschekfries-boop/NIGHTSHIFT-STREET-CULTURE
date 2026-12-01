import { assertGame } from '../core/errors';
import { credits as fmt } from '../core/format';
import { track } from './ChallengeSystem';
import type { SaveData } from '../types';

export type IncomeSource = 'race' | 'sale' | 'meet' | 'challenge' | 'achievement' | 'refund';

/** Adds credits. Only "earned" income (races, meets) counts towards earning challenges. */
export function addCredits(s: SaveData, amount: number, source: IncomeSource, now: number): void {
  const value = Math.round(amount);
  assertGame(Number.isFinite(value) && value >= 0, 'Ungültiger Betrag.');
  s.player.credits += value;
  s.stats.totalEarned += value;
  if (source === 'race' || source === 'meet') track(s, 'creditsEarned', value, now);
}

/** Removes credits atomically; throws (and changes nothing) if the player cannot afford it. */
export function spendCredits(s: SaveData, amount: number): void {
  const value = Math.round(amount);
  assertGame(Number.isFinite(value) && value >= 0, 'Ungültiger Betrag.');
  assertGame(s.player.credits >= value, `Nicht genug Credits. Benötigt: ${fmt(value)}`);
  s.player.credits -= value;
  s.stats.totalSpent += value;
}

export function canAfford(s: SaveData, amount: number): boolean {
  return s.player.credits >= Math.round(amount);
}
