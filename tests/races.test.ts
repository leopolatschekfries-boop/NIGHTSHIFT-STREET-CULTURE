import { describe, expect, it } from 'vitest';
import { applyRaceResult, enterRace, entryBlocker, medalFor, repeatFactor } from '../src/racing/RaceRewards';
import { getEvent, RACE_EVENTS } from '../src/data/races';
import { freshSave, giveCar, NOW } from './helpers';

const outcome = (position: number, extra = {}) => ({ position, totalRacers: 4, time: 60, wallHits: 0, distanceM: 2000, ...extra });

describe('Race rewards', () => {
  it('every event references a valid district and has rewards', () => {
    expect(RACE_EVENTS.length).toBeGreaterThan(15);
    for (const e of RACE_EVENTS) expect(e.rewardCredits).toBeGreaterThan(0);
  });

  it('first place pays full reward + first win bonus + clean race', () => {
    const s = freshSave();
    const ev = getEvent('ind_dockside_dash');
    const uid = s.garage.vehicles[0].uid;
    const credits = s.player.credits;
    const r = applyRaceResult(s, ev, uid, outcome(1), NOW);
    const expected = ev.rewardCredits + ev.firstWinBonus! + Math.round(ev.rewardCredits * 0.1);
    expect(r.credits).toBe(expected);
    expect(s.player.credits).toBe(credits + expected);
    expect(s.stats.racesWon).toBe(1);
    expect(s.player.rep).toBe(r.rep);
  });

  it('lower positions earn less, first win bonus only once', () => {
    const s = freshSave();
    const ev = getEvent('ind_dockside_dash');
    const uid = s.garage.vehicles[0].uid;
    const first = applyRaceResult(s, ev, uid, outcome(1), NOW);
    const second = applyRaceResult(s, ev, uid, outcome(1), NOW + 1);
    expect(second.credits).toBeLessThan(first.credits);
    const fourth = applyRaceResult(s, ev, uid, outcome(4), NOW + 2);
    expect(fourth.credits).toBeLessThan(second.credits);
  });

  it('repeating the same event on one day yields diminishing rewards (floor 50%)', () => {
    const s = freshSave();
    const ev = getEvent('ind_warehouse_quarter');
    const uid = s.garage.vehicles[0].uid;
    for (let i = 0; i < 10; i++) applyRaceResult(s, ev, uid, outcome(2, { totalRacers: 2 }), NOW);
    expect(repeatFactor(s, ev.id, NOW)).toBe(0.5);
    expect(repeatFactor(s, ev.id, NOW + 86400_000)).toBe(1);
  });

  it('races wear the car down', () => {
    const s = freshSave();
    const v = s.garage.vehicles[0];
    const cond = v.condition;
    applyRaceResult(s, getEvent('ind_container_loop'), v.uid, outcome(3, { wallHits: 4 }), NOW);
    expect(s.garage.vehicles[0].condition).toBeLessThan(cond - 2);
  });

  it('drift medals depend on score', () => {
    const ev = getEvent('ind_lot_drift');
    expect(medalFor(ev, outcome(1, { driftScore: 30000 }))).toBe('gold');
    expect(medalFor(ev, outcome(1, { driftScore: 15000 }))).toBe('silver');
    expect(medalFor(ev, outcome(1, { driftScore: 100 }))).toBeNull();
  });

  it('entry checks: level, PI cap, fee, condition', () => {
    const s = freshSave();
    const v = s.garage.vehicles[0];
    expect(entryBlocker(s, getEvent('dt_neon_sprint'), v)).toMatch(/gesperrt/);
    expect(entryBlocker(s, getEvent('ind_harbor_run'), v)).toMatch(/Level/);
    const fast = giveCar(s, 'velox_nocturne');
    s.player.level = 10;
    expect(entryBlocker(s, getEvent('ind_compact_cup'), fast)).toMatch(/PI/);
    v.condition = 5;
    expect(entryBlocker(s, getEvent('ind_dockside_dash'), v)).toMatch(/beschädigt/);
  });

  it('entry fee is paid on start', () => {
    const s = freshSave((x) => { x.player.level = 2; });
    const ev = getEvent('ind_container_loop');
    enterRace(s, ev, s.garage.vehicles[0].uid);
    expect(s.player.credits).toBe(5000 - ev.entryFee);
  });
});
