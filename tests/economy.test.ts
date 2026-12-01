import { describe, expect, it } from 'vitest';
import { addCredits, spendCredits } from '../src/systems/EconomySystem';
import { GameError } from '../src/core/errors';
import { freshSave, NOW } from './helpers';
import { BALANCE } from '../src/data/balance';

describe('EconomySystem', () => {
  it('starts with 5.000 credits', () => {
    expect(freshSave().player.credits).toBe(BALANCE.startCredits);
  });

  it('adds and spends credits and tracks totals', () => {
    const s = freshSave();
    addCredits(s, 1000, 'race', NOW);
    spendCredits(s, 2500);
    expect(s.player.credits).toBe(3500);
    expect(s.stats.totalEarned).toBe(1000);
    expect(s.stats.totalSpent).toBe(2500);
  });

  it('never lets credits go negative', () => {
    const s = freshSave();
    expect(() => spendCredits(s, 5001)).toThrow(GameError);
    expect(s.player.credits).toBe(5000);
  });

  it('rejects negative or invalid amounts', () => {
    const s = freshSave();
    expect(() => spendCredits(s, -100)).toThrow(GameError);
    expect(() => addCredits(s, -100, 'race', NOW)).toThrow(GameError);
    expect(() => addCredits(s, Number.NaN, 'race', NOW)).toThrow(GameError);
    expect(s.player.credits).toBe(5000);
  });
});
