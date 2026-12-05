import { randInt, type Rng } from './rng';
import { linesFor } from './paylines';
import type { Cell, LineWin, MachineMath, SpinOutcome, SymbolDef } from './types';

export const ROWS = 3;
export const REELS = 5;

export function symbolMap(m: MachineMath): Map<string, SymbolDef> {
  return new Map(m.symbols.map((s) => [s.id, s]));
}

export interface LinePay {
  symbol: string;
  count: number;
  multiplier: number;
  /** Pay in line bets, multiplier already applied. */
  pay: number;
}

/**
 * Evaluates one payline (symbols on reels 1..5, left to right).
 * Wilds substitute for every regular symbol; the highest paying
 * interpretation wins. If a wild takes part in a substituted win the wild
 * multiplier applies once.
 */
export function evaluateLine(m: MachineMath, cells: readonly string[]): LinePay | null {
  const wild = m.wild.id;
  let best: LinePay | null = null;
  for (const s of m.symbols) {
    if (s.kind === 'scatter') continue;
    let count = 0;
    let usedWild = false;
    while (count < cells.length) {
      const c = cells[count];
      if (c === s.id) count++;
      else if (s.kind === 'regular' && c === wild) {
        usedWild = true;
        count++;
      } else break;
    }
    const base = s.pays[count as 2 | 3 | 4 | 5] ?? 0;
    if (base <= 0) continue;
    const multiplier = s.kind === 'regular' && usedWild ? m.wild.multiplier : 1;
    const pay = base * multiplier;
    if (!best || pay > best.pay || (pay === best.pay && count > best.count)) {
      best = { symbol: s.id, count, multiplier, pay };
    }
  }
  return best;
}

export function windowAt(strip: readonly string[], stop: number): string[] {
  const out: string[] = [];
  for (let row = 0; row < ROWS; row++) out.push(strip[(stop + row) % strip.length]);
  return out;
}

/** Applies wild expansion: a wild on an expanding reel fills the whole reel. */
export function expand(m: MachineMath, landed: string[][]): { grid: string[][]; expandedReels: number[] } {
  const expandedReels: number[] = [];
  const grid = landed.map((col, r) => {
    if (m.wild.expandsOnReels.includes(r) && col.includes(m.wild.id)) {
      expandedReels.push(r);
      return col.map(() => m.wild.id);
    }
    return col.slice();
  });
  return { grid, expandedReels };
}

/** Evaluates a complete screen. lineBet is in credits. */
export function evaluateGrid(m: MachineMath, grid: string[][], lineBet: number) {
  const lineWins: LineWin[] = [];
  linesFor(m.lines).forEach((rows, li) => {
    const cells = rows.map((row, reel) => grid[reel][row]);
    const res = evaluateLine(m, cells);
    if (res) {
      lineWins.push({
        line: li,
        symbol: res.symbol,
        count: res.count,
        multiplier: res.multiplier,
        amount: res.pay * lineBet,
        cells: rows.slice(0, res.count).map((row, reel) => [reel, row] as Cell),
      });
    }
  });

  const scatterCells: Cell[] = [];
  grid.forEach((col, reel) => col.forEach((s, row) => s === m.scatter.id && scatterCells.push([reel, row])));
  const scatterDef = m.symbols.find((s) => s.id === m.scatter.id)!;
  const scatterPay = scatterDef.pays[scatterCells.length as 2 | 3 | 4 | 5] ?? 0;
  const totalBet = lineBet * m.lines;
  const scatter =
    scatterCells.length >= m.scatter.minCount || scatterPay > 0
      ? { count: scatterCells.length, amount: scatterPay * totalBet, cells: scatterCells }
      : null;

  const baseWin = lineWins.reduce((a, w) => a + w.amount, 0) + (scatter?.amount ?? 0);
  return { lineWins, scatter, baseWin, scatterCount: scatterCells.length };
}

export interface SpinOptions {
  /** Free spins never retrigger the feature and never trigger the random bonus. */
  inFeature?: boolean;
}

export function spin(m: MachineMath, rng: Rng, lineBet: number, opts: SpinOptions = {}): SpinOutcome {
  const stops = m.reels.map((strip) => randInt(rng, strip.length));
  const landed = stops.map((stop, r) => windowAt(m.reels[r], stop));
  const { grid, expandedReels } = expand(m, landed);
  const ev = evaluateGrid(m, grid, lineBet);
  const triggers = !opts.inFeature && ev.scatterCount >= m.scatter.minCount;
  let randomBonus = false;
  if (m.randomBonus && !opts.inFeature) {
    // Independent draw, fixed probability num/den – never depends on history.
    randomBonus = randInt(rng, m.randomBonus.den) < m.randomBonus.num;
  }
  return {
    stops,
    landed,
    grid,
    expandedReels,
    lineWins: ev.lineWins,
    scatter: ev.scatter,
    baseWin: ev.baseWin,
    featureCount: triggers ? ev.scatterCount : 0,
    randomBonus,
  };
}
