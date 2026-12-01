import { describe, expect, it } from 'vitest';
import { addRep, levelForRep, levelProgress, repToNext, totalRepForLevel } from '../src/systems/ProgressionSystem';
import { claimChallenge, ensureChallenges, track } from '../src/systems/ChallengeSystem';
import { evaluateAchievements } from '../src/systems/AchievementSystem';
import { attendMeet, styleScore } from '../src/systems/MeetSystem';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { BALANCE } from '../src/data/balance';
import { freshSave, NOW } from './helpers';

describe('Progression', () => {
  it('level curve is increasing', () => {
    for (let l = 1; l < BALANCE.progression.maxLevel - 1; l++) expect(repToNext(l + 1)).toBeGreaterThan(repToNext(l));
  });

  it('levels up and unlocks districts', () => {
    const s = freshSave();
    const gain = addRep(s, totalRepForLevel(5));
    expect(s.player.level).toBe(5);
    expect(gain.levelsGained).toEqual([2, 3, 4, 5]);
    expect(gain.newDistricts).toEqual(['downtown']);
    expect(s.districts).toContain('downtown');
  });

  it('progress fraction stays within bounds', () => {
    const p = levelProgress(totalRepForLevel(3) + 10);
    expect(p.level).toBe(3);
    expect(p.into).toBe(10);
    expect(p.fraction).toBeGreaterThan(0);
    expect(p.fraction).toBeLessThan(1);
    expect(levelForRep(1e12)).toBe(BALANCE.progression.maxLevel);
  });
});

describe('Challenges', () => {
  it('creates 3 daily + 3 weekly challenges, stable across reloads', () => {
    const a = freshSave();
    const b = freshSave();
    ensureChallenges(a, NOW);
    ensureChallenges(b, NOW);
    expect(a.challenges.filter((c) => c.period === 'daily')).toHaveLength(3);
    expect(a.challenges.filter((c) => c.period === 'weekly')).toHaveLength(3);
    expect(a.challenges.map((c) => c.id)).toEqual(b.challenges.map((c) => c.id));
  });

  it('rewards can only be claimed once', () => {
    const s = freshSave();
    ensureChallenges(s, NOW);
    const c = s.challenges[0];
    expect(() => claimChallenge(s, c.id, NOW)).toThrow(/nicht abgeschlossen/);
    c.progress = c.target;
    const credits = s.player.credits;
    const r = claimChallenge(s, c.id, NOW);
    expect(s.player.credits).toBe(credits + r.credits);
    expect(() => claimChallenge(s, c.id, NOW)).toThrow(/bereits/);
  });

  it('daily challenges roll over the next day', () => {
    const s = freshSave();
    ensureChallenges(s, NOW);
    const daily = s.challenges.filter((c) => c.period === 'daily').map((c) => c.id);
    ensureChallenges(s, NOW + 86400_000);
    const next = s.challenges.filter((c) => c.period === 'daily').map((c) => c.id);
    expect(next).not.toEqual(daily);
  });

  it('tracking caps at target', () => {
    const s = freshSave();
    ensureChallenges(s, NOW);
    for (let i = 0; i < 50; i++) track(s, 'raceRun', 1, NOW);
    for (const c of s.challenges) expect(c.progress).toBeLessThanOrEqual(c.target);
  });
});

describe('Achievements', () => {
  it('has at least 30 achievements with unique ids', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('unlocks once and pays the reward once', () => {
    const s = freshSave();
    s.stats.carsBought = 1;
    const credits = s.player.credits;
    expect(evaluateAchievements(s, NOW)).toContain('first_ride');
    expect(s.player.credits).toBeGreaterThan(credits);
    const after = s.player.credits;
    expect(evaluateAchievements(s, NOW)).not.toContain('first_ride');
    expect(s.player.credits).toBe(after);
  });
});

describe('Car meets', () => {
  it('gives rep + credits and respects the cooldown', () => {
    const s = freshSave();
    const r = attendMeet(s, 'meet_fuel', NOW);
    expect(r.rep).toBeGreaterThan(0);
    expect(r.credits).toBeGreaterThan(0);
    expect(s.player.rep).toBe(r.rep);
    expect(() => attendMeet(s, 'meet_fuel', NOW + 60_000)).toThrow();
    expect(() => attendMeet(s, 'meet_fuel', NOW + 31 * 60_000)).not.toThrow();
  });

  it('locked districts cannot be visited', () => {
    const s = freshSave();
    expect(() => attendMeet(s, 'meet_deck', NOW)).toThrow(/gesperrt/);
  });

  it('style score rewards visual upgrades', () => {
    const s = freshSave();
    const v = s.garage.vehicles[0];
    const before = styleScore(v);
    v.visual.wheelStyle = 'deepdish';
    v.visual.rideHeight = 2;
    expect(styleScore(v)).toBeGreaterThan(before);
  });
});
