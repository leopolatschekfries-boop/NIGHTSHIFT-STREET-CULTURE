import { describe, expect, it } from 'vitest';
import { RaceManager, autopilot } from '../src/racing/RaceManager';
import { specFrom } from '../src/racing/CarPhysics';
import { pickOpponents } from '../src/racing/Opponents';
import { getTrack } from '../src/racing/Track';
import { RACE_EVENTS, getEvent } from '../src/data/races';
import { getModel } from '../src/data/vehicles';
import { computeStatsFor } from '../src/vehicles/VehicleStats';

function run(eventId: string, modelId: string, skill = 0.85, upgrades = {}) {
  const ev = getEvent(eventId);
  const model = getModel(modelId);
  const spec = specFrom(model, computeStatsFor(model, { condition: 100, upgrades }));
  const opps = ev.mode === 'drag' ? [] : pickOpponents(ev.opponentPI, ev.opponents, 42);
  const m = new RaceManager(ev, getTrack(ev.trackId), { name: 'P', spec }, opps, 7);
  const dt = 1 / 60;
  let guard = 0;
  while (m.phase !== 'finished' && guard++ < 60 * 600) m.step(dt, m.phase === 'racing' ? autopilot(m, skill) : { throttle: 0, brake: 0, steer: 0, handbrake: false });
  return m;
}

describe('Race simulation', () => {
  it('opponents are picked near the target PI and are deterministic', () => {
    const a = pickOpponents(600, 5, 1);
    const b = pickOpponents(600, 5, 1);
    expect(a.map((o) => o.modelId)).toEqual(b.map((o) => o.modelId));
    for (const o of a) expect(o.stats.pi).toBeLessThanOrEqual(630);
    expect(new Set(a.map((o) => o.name)).size).toBe(5);
  });

  it('a full sprint race finishes with valid results', () => {
    const m = run('ind_dockside_dash', 'kaizen_civra_sr');
    expect(m.phase).toBe('finished');
    const o = m.outcome();
    expect(o.position).toBeGreaterThanOrEqual(1);
    expect(o.position).toBeLessThanOrEqual(4);
    expect(o.time).toBeGreaterThan(20);
    expect(o.distanceM).toBeGreaterThan(1000);
  });

  it('a circuit race counts laps', () => {
    const m = run('ind_container_loop', 'brennwerk_328');
    expect(m.lapTimes.length).toBe(3);
    expect(m.bestLap).toBeGreaterThan(0);
  });

  it('faster cars finish faster', () => {
    const slow = run('ind_timeattack', 'nordvik_240');
    const fast = run('ind_timeattack', 'halcyon_exige');
    expect(fast.playerFinishTime).toBeLessThan(slow.playerFinishTime);
  });

  it('AI difficulty matters', () => {
    const ev = getEvent('ind_container_loop');
    const times: Record<string, number> = {};
    for (const diff of ['beginner', 'expert'] as const) {
      const e = { ...ev, difficulty: diff };
      const opps = pickOpponents(450, 1, 3);
      const model = getModel('kaizen_civra_sr');
      const m = new RaceManager(e, getTrack(e.trackId), { name: 'P', spec: specFrom(model, computeStatsFor(model, { condition: 100, upgrades: {} })) }, opps, 1);
      for (let i = 0; i < 60 * 70; i++) m.step(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: false });
      times[diff] = m.ai[0].progress;
    }
    expect(times.expert).toBeGreaterThan(times.beginner * 1.08);
  });

  it('prints time attack calibration', () => {
    const refs: Record<string, string> = { ind_timeattack: 'brennwerk_318', dt_timeattack: 'hayate_silvra_k', mt_lake_ta: 'ronin_lancet_evo', lx_hills_ta: 'kessler_991_gtr' };
    for (const [id, car] of Object.entries(refs)) {
      const m = run(id, car, 0.95);
      console.log('TA', id, car, m.outcome().time.toFixed(1), 'walls', m.wallHits);
    }
  }, 60000);

  it('prints calibration data', () => {
    for (const e of RACE_EVENTS.filter((x) => x.mode !== 'drag')) {
      const m = run(e.id, e.opponentPI > 750 ? 'hayate_raijin_r35' : e.opponentPI > 600 ? 'brennwerk_m32' : 'brennwerk_328', 0.9);
      const o = m.outcome();
      console.log(e.id.padEnd(20), e.mode.padEnd(10), 'time', o.time.toFixed(1), 'best', (o.bestLap ?? 0).toFixed(1), 'pos', o.position, 'walls', o.wallHits, 'drift', o.driftScore ?? '-', 'ai finished', m.ai.map((a) => a.finishTime.toFixed(0)).join(','));
    }
  }, 60000);
});

import { DragRace } from '../src/racing/DragRace';

describe('Drag race', () => {
  const spec = (id: string) => { const m = getModel(id); return specFrom(m, computeStatsFor(m, { condition: 100, upgrades: {} })); };

  function runDrag(launchAt: number, shiftAt: number, diff: 'beginner' | 'expert' = 'beginner', car = 'brennwerk_328') {
    const r = new DragRace(402, spec(car), spec('kaizen_civra_sr'), diff, 5);
    let gas = false;
    let guard = 0;
    while (r.phase !== 'finished' && guard++ < 60 * 120) {
      if (r.phase === 'staging') gas = r.lights < 1.5 ? r.stagingRpm < launchAt : true;
      else gas = true;
      if (r.phase === 'racing' && r.player.rpm >= shiftAt) r.playerShift();
      r.step(1 / 60, gas);
    }
    return r;
  }

  it('a good launch and good shifts beat a weaker car', () => {
    const r = runDrag(0.65, 0.92);
    expect(r.phase).toBe('finished');
    expect(r.outcome().position).toBe(1);
    expect(r.player.finishTime).toBeGreaterThan(8);
    expect(r.player.finishTime).toBeLessThan(25);
  });

  it('perfect shifting is faster than early shifting', () => {
    const perfect = runDrag(0.65, 0.92);
    const early = runDrag(0.65, 0.6);
    expect(perfect.player.finishTime).toBeLessThan(early.player.finishTime);
  });

  it('never shifting hits the limiter and loses time', () => {
    const r = new DragRace(402, spec('brennwerk_328'), spec('kaizen_civra_sr'), 'beginner', 5);
    let guard = 0;
    while (r.phase !== 'finished' && guard++ < 60 * 120) r.step(1 / 60, true);
    expect(r.player.limiterTime).toBeGreaterThan(1);
  });
});
