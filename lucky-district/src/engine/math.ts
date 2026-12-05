/**
 * Exact theoretical return-to-player (RTP) computation.
 *
 * Every reel stops independently and uniformly on its strip, and every payline
 * uses exactly one cell per reel. Therefore the five cells of a payline are
 * independent and the expected line pay can be computed exactly by
 * enumerating every symbol combination with its probability. Scatter counts
 * are combined across reels by convolution. Bonus features are designed so
 * that their expected value has a closed form (see each case below).
 *
 * The displayed numbers in the game info screens come straight from here,
 * and tests check them against large Monte-Carlo simulations of the very
 * same spin code the game uses.
 */
import { evaluateLine, windowAt, ROWS } from './evaluate';
import { linesFor } from './paylines';
import type { MachineMath } from './types';

export interface SymbolStat {
  symbol: string;
  count: number;
  /** Probability per spin that a given payline shows this win (averaged over lines). */
  probPerLine: number;
  /** Share of total bet returned by this combination. */
  rtp: number;
}

export interface MachineReport {
  lineRtp: number;
  scatterRtp: number;
  baseSpinRtp: number;
  featureRtp: number;
  randomBonusRtp: number;
  totalRtp: number;
  /** Probability that one base spin triggers the scatter feature. */
  featureProbability: number;
  randomBonusProbability: number;
  scatterDistribution: number[]; // P(total scatters = k)
  symbolStats: SymbolStat[];
  /** Expected feature value, multiples of total bet, given it triggered. */
  featureAverage: number;
}

type Dist = number[];

function convolve(a: Dist, b: Dist): Dist {
  const out = new Array(a.length + b.length - 1).fill(0);
  a.forEach((pa, i) => b.forEach((pb, j) => (out[i + j] += pa * pb)));
  return out;
}

/** Per reel: per-row symbol probabilities after expansion, plus count distributions. */
function reelStats(m: MachineMath, reel: number, countSymbols: string[]) {
  const strip = m.reels[reel];
  const n = strip.length;
  const rows: Map<string, number>[] = Array.from({ length: ROWS }, () => new Map());
  const counts: Record<string, Dist> = {};
  for (const s of countSymbols) counts[s] = new Array(ROWS + 1).fill(0);
  const expands = m.wild.expandsOnReels.includes(reel);
  for (let stop = 0; stop < n; stop++) {
    let win = windowAt(strip, stop);
    if (expands && win.includes(m.wild.id)) win = win.map(() => m.wild.id);
    win.forEach((s, row) => rows[row].set(s, (rows[row].get(s) ?? 0) + 1 / n));
    for (const s of countSymbols) counts[s][win.filter((x) => x === s).length] += 1 / n;
  }
  return { rows, counts };
}

export function analyzeMachine(m: MachineMath): MachineReport {
  const collect = m.scatter.feature.kind === 'galaxy' ? m.scatter.feature.collectSymbol : null;
  const countSymbols = [m.scatter.id, ...(collect ? [collect] : [])];
  const stats = m.reels.map((_, r) => reelStats(m, r, countSymbols));

  // --- Line wins: enumerate every combination once, weight per line. ---
  const ids = m.symbols.map((s) => s.id);
  const N = ids.length;
  const total = N ** 5;
  const payIdx = new Float64Array(total);
  const keyIdx = new Int32Array(total).fill(-1);
  const keys: { symbol: string; count: number }[] = [];
  const keyLookup = new Map<string, number>();
  const cells: string[] = new Array(5);
  for (let i = 0; i < total; i++) {
    let x = i;
    for (let r = 4; r >= 0; r--) {
      cells[r] = ids[x % N];
      x = Math.floor(x / N);
    }
    const res = evaluateLine(m, cells);
    if (res) {
      payIdx[i] = res.pay;
      const k = `${res.symbol}:${res.count}`;
      if (!keyLookup.has(k)) {
        keyLookup.set(k, keys.length);
        keys.push({ symbol: res.symbol, count: res.count });
      }
      keyIdx[i] = keyLookup.get(k)!;
    }
  }

  const lines = linesFor(m.lines);
  const keyProb = new Float64Array(keys.length);
  const keyPay = new Float64Array(keys.length);
  let lineEvSum = 0; // in line bets, summed over all lines
  for (const rows of lines) {
    const probs = rows.map((row, r) => ids.map((id) => stats[r].rows[row].get(id) ?? 0));
    for (let i = 0; i < total; i++) {
      if (keyIdx[i] < 0) continue;
      let x = i;
      let p = 1;
      for (let r = 4; r >= 0; r--) {
        p *= probs[r][x % N];
        if (p === 0) break;
        x = Math.floor(x / N);
      }
      if (p === 0) continue;
      lineEvSum += p * payIdx[i];
      keyProb[keyIdx[i]] += p;
      keyPay[keyIdx[i]] += p * payIdx[i];
    }
  }
  const lineRtp = lineEvSum / m.lines;

  // --- Scatter ---
  const scatterDistribution = stats.map((s) => s.counts[m.scatter.id]).reduce(convolve);
  const scatterDef = m.symbols.find((s) => s.id === m.scatter.id)!;
  const scatterRtp = scatterDistribution.reduce(
    (a, p, k) => a + p * (scatterDef.pays[k as 2 | 3 | 4 | 5] ?? 0),
    0,
  );
  const baseSpinRtp = lineRtp + scatterRtp;

  // --- Feature ---
  const f = m.scatter.feature;
  let featureRtp = 0;
  let featureProbability = 0;
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  scatterDistribution.forEach((p, k) => {
    if (k < m.scatter.minCount || p === 0) return;
    featureProbability += p;
    switch (f.kind) {
      case 'freeSpins':
        featureRtp += p * f.spinsByCount[k] * f.multiplier * baseSpinRtp;
        break;
      case 'royal':
        featureRtp += p * f.spinsByCount[k] * mean(f.multipliers) * baseSpinRtp;
        break;
      case 'treasure':
        featureRtp += (p * f.picksByCount[k] * mean(f.pool) * mean(f.chests)) / m.lines;
        break;
      case 'galaxy': {
        const spins = f.spinsByCount[k];
        const perSpin = stats.map((s) => s.counts[f.collectSymbol]).reduce(convolve);
        let dist: Dist = [1];
        for (let i = 0; i < spins; i++) dist = convolve(dist, perSpin);
        const collectEv = dist.reduce((a, pc, c) => {
          const ms = f.milestones.filter((mm) => c >= mm.at).reduce((x, mm) => x + mm.award, 0);
          return a + pc * (c * f.collectValue + ms);
        }, 0);
        featureRtp += p * (spins * baseSpinRtp + collectEv / m.lines);
        break;
      }
    }
  });

  let randomBonusRtp = 0;
  let randomBonusProbability = 0;
  if (m.randomBonus) {
    const rb = m.randomBonus;
    randomBonusProbability = rb.num / rb.den;
    randomBonusRtp = (randomBonusProbability * (rb.prizes.reduce((a, b) => a + b, 0) / (rb.endTiles + 1))) / m.lines;
  }

  const symbolStats: SymbolStat[] = keys
    .map((k, i) => ({
      symbol: k.symbol,
      count: k.count,
      probPerLine: keyProb[i] / lines.length,
      rtp: keyPay[i] / m.lines,
    }))
    .sort((a, b) => a.symbol.localeCompare(b.symbol) || a.count - b.count);

  return {
    lineRtp,
    scatterRtp,
    baseSpinRtp,
    featureRtp,
    randomBonusRtp,
    totalRtp: baseSpinRtp + featureRtp + randomBonusRtp,
    featureProbability,
    randomBonusProbability,
    scatterDistribution,
    symbolStats,
    featureAverage: featureProbability > 0 ? featureRtp / featureProbability : 0,
  };
}

const cache = new Map<string, MachineReport>();
export function getReport(m: MachineMath): MachineReport {
  let r = cache.get(m.id);
  if (!r) {
    r = analyzeMachine(m);
    cache.set(m.id, r);
  }
  return r;
}
