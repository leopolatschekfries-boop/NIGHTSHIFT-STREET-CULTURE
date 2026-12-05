export type MachineId = 'golden' | 'neon' | 'treasure' | 'royal' | 'space';
export type SymbolKind = 'regular' | 'wild' | 'scatter';

export interface SymbolDef {
  id: string;
  name: string;
  kind: SymbolKind;
  /**
   * Payouts by count. Regular & wild symbols: multiples of the LINE bet,
   * counted left to right on a payline. Scatter: multiples of the TOTAL bet,
   * counted anywhere on the screen.
   */
  pays: Partial<Record<2 | 3 | 4 | 5, number>>;
}

export type FeatureDef =
  | { kind: 'freeSpins'; spinsByCount: Record<number, number>; multiplier: number }
  | { kind: 'royal'; spinsByCount: Record<number, number>; multipliers: number[] }
  | {
      kind: 'galaxy';
      spinsByCount: Record<number, number>;
      /** Symbol that is collected during the bonus. */
      collectSymbol: string;
      /** Value of every collected symbol in line bets. */
      collectValue: number;
      /** Extra award (line bets) when the collection reaches a total. */
      milestones: { at: number; award: number }[];
    }
  | {
      kind: 'treasure';
      picksByCount: Record<number, number>;
      /** Hidden prizes on the map (line bets). 0 = empty spot. */
      pool: number[];
      /** Final chest multipliers (one of them is picked). */
      chests: number[];
    };

export interface RandomBonusDef {
  kind: 'neonGrid';
  /** Exact trigger probability per base spin: num / den. */
  num: number;
  den: number;
  /** Prize tiles (line bets). */
  prizes: number[];
  /** Number of "short circuit" tiles that end the round. */
  endTiles: number;
}

export interface MachineMath {
  id: MachineId;
  lines: number;
  lineBets: number[];
  symbols: SymbolDef[];
  /** Reel strips, top-to-bottom order; the window shows 3 consecutive stops. */
  reels: string[][];
  wild: { id: string; multiplier: number; expandsOnReels: number[] };
  scatter: { id: string; minCount: number; feature: FeatureDef };
  randomBonus?: RandomBonusDef;
}

export type Cell = [reel: number, row: number];

export interface LineWin {
  line: number;
  symbol: string;
  count: number;
  multiplier: number;
  /** Credits won on this line. */
  amount: number;
  cells: Cell[];
}

export interface ScatterWin {
  count: number;
  amount: number;
  cells: Cell[];
}

export interface SpinOutcome {
  stops: number[];
  /** Symbols as they land, [reel][row]. */
  landed: string[][];
  /** Symbols after wild expansion, [reel][row]. */
  grid: string[][];
  expandedReels: number[];
  lineWins: LineWin[];
  scatter: ScatterWin | null;
  /** Credits won on this spin before any feature multiplier. */
  baseWin: number;
  featureCount: number; // scatters that triggered the feature (0 if none)
  randomBonus: boolean;
}
