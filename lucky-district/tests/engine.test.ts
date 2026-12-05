import { describe, expect, it } from 'vitest';
import { evaluateLine, evaluateGrid, expand, spin } from '../src/engine/evaluate';
import { analyzeMachine } from '../src/engine/math';
import { randInt, seededRng } from '../src/engine/rng';
import { autoPlayFeature, digTreasure, openChest, revealNeonTile, startFeature, startNeonGrid } from '../src/engine/features';
import { GOLDEN, MACHINE_MATH, NEON, ROYAL, TREASURE } from '../src/machines/math';

describe('rng', () => {
  it('is uniform (chi-square)', () => {
    const rng = seededRng(42);
    const n = 7, N = 140000;
    const bins = new Array(n).fill(0);
    for (let i = 0; i < N; i++) bins[randInt(rng, n)]++;
    const exp = N / n;
    const chi = bins.reduce((a, b) => a + (b - exp) ** 2 / exp, 0);
    expect(chi).toBeLessThan(22.46); // p = 0.001, df = 6
  });
  it('is deterministic for a seed', () => {
    const a = seededRng(7), b = seededRng(7);
    for (let i = 0; i < 10; i++) expect(a.u32()).toBe(b.u32());
  });
});

describe('line evaluation', () => {
  it('pays left-to-right consecutive symbols', () => {
    expect(evaluateLine(GOLDEN, ['seven', 'seven', 'seven', 'cherry', 'seven'])).toMatchObject({ symbol: 'seven', count: 3, pay: 25 });
    expect(evaluateLine(GOLDEN, ['cherry', 'seven', 'seven', 'seven', 'seven'])).toBeNull();
  });
  it('wild substitutes and best interpretation wins', () => {
    expect(evaluateLine(GOLDEN, ['bar', 'diamond', 'bar', 'lemon', 'lemon'])).toMatchObject({ symbol: 'bar', count: 3 });
    // 3 wilds (50) beat 4 lemons via wild (15)
    expect(evaluateLine(GOLDEN, ['diamond', 'diamond', 'diamond', 'lemon', 'bell'])).toMatchObject({ symbol: 'diamond', count: 3, pay: 50 });
    // wild then symbol run extends
    expect(evaluateLine(GOLDEN, ['diamond', 'seven', 'seven', 'seven', 'seven'])).toMatchObject({ symbol: 'seven', count: 5, pay: 600 });
  });
  it('scatter never forms a line and is not substituted', () => {
    expect(evaluateLine(GOLDEN, ['star', 'star', 'star', 'star', 'star'])).toBeNull();
    expect(evaluateLine(GOLDEN, ['diamond', 'star', 'star', 'cherry', 'cherry'])).toBeNull();
  });
  it('royal crown wild doubles substituted wins', () => {
    expect(evaluateLine(ROYAL, ['king', 'crown', 'king', 'gold', 'gold'])).toMatchObject({ symbol: 'king', count: 3, multiplier: 2, pay: 40 });
    expect(evaluateLine(ROYAL, ['king', 'king', 'king', 'gold', 'gold'])).toMatchObject({ multiplier: 1, pay: 20 });
  });
  it('neon wild expands on reels 2-4 only', () => {
    const landed = [
      ['nwild', 'heart', 'laser'],
      ['heart', 'nwild', 'laser'],
      ['heart', 'laser', 'mask'],
      ['mask', 'mask', 'nwild'],
      ['nwild', 'n7', 'n7'],
    ];
    const { grid, expandedReels } = expand(NEON, landed);
    expect(expandedReels).toEqual([1, 3]);
    expect(grid[1]).toEqual(['nwild', 'nwild', 'nwild']);
    expect(grid[0]).toEqual(landed[0]);
    expect(grid[4]).toEqual(landed[4]);
  });
  it('computes grid wins in credits incl. scatter', () => {
    const grid = [
      ['seven', 'star', 'lemon'],
      ['seven', 'cherry', 'star'],
      ['seven', 'bell', 'lemon'],
      ['bar', 'star', 'bell'],
      ['bar', 'bell', 'cherry'],
    ];
    const r = evaluateGrid(GOLDEN, grid, 5);
    const top = r.lineWins.find((w) => w.line === 1)!;
    expect(top.amount).toBe(25 * 5);
    expect(r.scatter).toMatchObject({ count: 3, amount: 2 * 50 });
  });
});

describe('features', () => {
  it('treasure hunt pays sum of digs × chest × line bet', () => {
    let s = startFeature(TREASURE, 3, 2, seededRng(1));
    if (s.kind !== 'treasure') throw new Error();
    const board = s.board;
    s = digTreasure(s, 0); s = digTreasure(s, 1); s = digTreasure(s, 2);
    expect(s.kind === 'treasure' && s.phase).toBe('chest');
    s = openChest(s, 0);
    if (s.kind !== 'treasure') throw new Error();
    expect(s.won).toBe((board[0] + board[1] + board[2]) * s.chests[0] * 2);
    expect(() => digTreasure(s, 3)).toThrow();
  });
  it('neon grid ends on short circuit', () => {
    let s = startNeonGrid(NEON, 1, seededRng(3));
    if (s.kind !== 'neonGrid') throw new Error();
    const end = s.tiles.indexOf(-1);
    const prize = s.tiles.findIndex((t) => t > 0);
    s = revealNeonTile(s, prize);
    s = revealNeonTile(s, end);
    expect(s.kind === 'neonGrid' && s.ended).toBe(true);
  });
});

/** Monte-Carlo checks: simulated results must match the displayed exact math. */
describe.each(Object.values(MACHINE_MATH))('machine $id matches its theoretical math', (m) => {
  const report = analyzeMachine(m);
  it('has a sensible RTP between 92% and 98%', () => {
    expect(report.totalRtp).toBeGreaterThan(0.92);
    expect(report.totalRtp).toBeLessThan(0.98);
  });
  it('base game return and trigger frequency match exact values', () => {
    const rng = seededRng(m.id.length * 1000 + 17);
    const N = 400000;
    const totalBet = m.lines;
    let sum = 0, sq = 0, triggers = 0, randoms = 0;
    for (let i = 0; i < N; i++) {
      const o = spin(m, rng, 1);
      const x = o.baseWin / totalBet;
      sum += x; sq += x * x;
      if (o.featureCount) triggers++;
      if (o.randomBonus) randoms++;
    }
    const mean = sum / N;
    const se = Math.sqrt((sq / N - mean * mean) / N);
    expect(Math.abs(mean - report.baseSpinRtp)).toBeLessThan(4.5 * se);
    const p = report.featureProbability;
    if (p > 0) expect(Math.abs(triggers / N - p)).toBeLessThan(4.5 * Math.sqrt((p * (1 - p)) / N));
    const q = report.randomBonusProbability;
    if (q > 0) expect(Math.abs(randoms / N - q)).toBeLessThan(4.5 * Math.sqrt((q * (1 - q)) / N));
  }, 60000);
  it('average feature value matches exact value', () => {
    const rng = seededRng(99 + m.id.length);
    const N = m.id === 'neon' ? 60000 : 12000;
    const totalBet = m.lines;
    let sum = 0, sq = 0;
    for (let i = 0; i < N; i++) {
      let st;
      if (m.randomBonus) st = startNeonGrid(m, 1, rng);
      else {
        // draw the trigger count from the exact conditional distribution
        const d = report.scatterDistribution.map((p, k) => (k >= m.scatter.minCount ? p : 0));
        const tot = d.reduce((a, b) => a + b, 0);
        let u = (rng.u32() / 2 ** 32) * tot, k = m.scatter.minCount;
        for (let j = 0; j < d.length; j++) { if (u < d[j]) { k = j; break; } u -= d[j]; }
        st = startFeature(m, k, 1, rng);
      }
      const x = autoPlayFeature(m, st, rng).won / totalBet;
      sum += x; sq += x * x;
    }
    const mean = sum / N;
    const se = Math.sqrt((sq / N - mean * mean) / N);
    const expected = m.randomBonus ? report.randomBonusRtp / report.randomBonusProbability : report.featureAverage;
    expect(Math.abs(mean - expected)).toBeLessThan(4.5 * se);
  }, 60000);
});
