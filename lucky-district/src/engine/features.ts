/**
 * Bonus features as pure, serialisable state machines. The UI renders these
 * states; the save game stores them so an interrupted bonus resumes exactly
 * where it was left. Hidden prizes are shuffled once when the bonus starts –
 * the tile the player taps reveals what is really underneath it.
 */
import { randInt, shuffle, type Rng } from './rng';
import { spin } from './evaluate';
import type { MachineMath, SpinOutcome } from './types';

export type FeatureState =
  | { kind: 'freeSpins'; lineBet: number; total: number; remaining: number; multiplier: number; won: number }
  | {
      kind: 'royal';
      lineBet: number;
      phase: 'pick' | 'spins';
      cards: number[];
      picked: number | null;
      total: number;
      remaining: number;
      multiplier: number;
      won: number;
    }
  | {
      kind: 'galaxy';
      lineBet: number;
      total: number;
      remaining: number;
      collected: number;
      spinWon: number;
      won: number;
    }
  | {
      kind: 'treasure';
      lineBet: number;
      phase: 'dig' | 'chest' | 'done';
      board: number[];
      revealed: number[];
      picksLeft: number;
      chests: number[];
      chestPicked: number | null;
      won: number;
    }
  | {
      kind: 'neonGrid';
      lineBet: number;
      /** Prize in line bets, or -1 for a short-circuit tile. */
      tiles: number[];
      revealed: number[];
      ended: boolean;
      won: number;
    };

export function startFeature(m: MachineMath, scatterCount: number, lineBet: number, rng: Rng): FeatureState {
  const f = m.scatter.feature;
  switch (f.kind) {
    case 'freeSpins': {
      const n = f.spinsByCount[scatterCount];
      return { kind: 'freeSpins', lineBet, total: n, remaining: n, multiplier: f.multiplier, won: 0 };
    }
    case 'royal': {
      const n = f.spinsByCount[scatterCount];
      return {
        kind: 'royal',
        lineBet,
        phase: 'pick',
        cards: shuffle(rng, f.multipliers),
        picked: null,
        total: n,
        remaining: n,
        multiplier: 1,
        won: 0,
      };
    }
    case 'galaxy': {
      const n = f.spinsByCount[scatterCount];
      return { kind: 'galaxy', lineBet, total: n, remaining: n, collected: 0, spinWon: 0, won: 0 };
    }
    case 'treasure':
      return {
        kind: 'treasure',
        lineBet,
        phase: 'dig',
        board: shuffle(rng, f.pool),
        revealed: [],
        picksLeft: f.picksByCount[scatterCount],
        chests: shuffle(rng, f.chests),
        chestPicked: null,
        won: 0,
      };
  }
}

export function startNeonGrid(m: MachineMath, lineBet: number, rng: Rng): FeatureState {
  const rb = m.randomBonus!;
  const tiles = shuffle(rng, [...rb.prizes, ...Array<number>(rb.endTiles).fill(-1)]);
  return { kind: 'neonGrid', lineBet, tiles, revealed: [], ended: false, won: 0 };
}

export function isFeatureDone(s: FeatureState): boolean {
  switch (s.kind) {
    case 'freeSpins':
    case 'galaxy':
      return s.remaining === 0;
    case 'royal':
      return s.phase === 'spins' && s.remaining === 0;
    case 'treasure':
      return s.phase === 'done';
    case 'neonGrid':
      return s.ended;
  }
}

/** Plays one free spin of a spin-based feature. */
export function featureSpin(m: MachineMath, s: FeatureState, rng: Rng): { state: FeatureState; outcome: SpinOutcome; win: number } {
  if (s.kind !== 'freeSpins' && s.kind !== 'royal' && s.kind !== 'galaxy') throw new Error('not a spin feature');
  if (s.remaining <= 0 || (s.kind === 'royal' && s.phase !== 'spins')) throw new Error('no spins left');
  const outcome = spin(m, rng, s.lineBet, { inFeature: true });
  if (s.kind === 'galaxy') {
    const f = m.scatter.feature;
    if (f.kind !== 'galaxy') throw new Error('bad feature');
    const planets = outcome.grid.flat().filter((x) => x === f.collectSymbol).length;
    const collected = s.collected + planets;
    const remaining = s.remaining - 1;
    let won = s.won + outcome.baseWin;
    let spinWon = s.spinWon + outcome.baseWin;
    if (remaining === 0) won += galaxyCollectionAward(m, collected) * s.lineBet;
    return { state: { ...s, collected, remaining, won, spinWon }, outcome, win: outcome.baseWin };
  }
  const win = outcome.baseWin * s.multiplier;
  return { state: { ...s, remaining: s.remaining - 1, won: s.won + win }, outcome, win };
}

/** Planet collection payout in line bets (value per planet + reached milestones). */
export function galaxyCollectionAward(m: MachineMath, collected: number): number {
  const f = m.scatter.feature;
  if (f.kind !== 'galaxy') return 0;
  return collected * f.collectValue + f.milestones.filter((ms) => collected >= ms.at).reduce((a, ms) => a + ms.award, 0);
}

export function pickRoyalCard(s: FeatureState, index: number): FeatureState {
  if (s.kind !== 'royal' || s.phase !== 'pick') throw new Error('invalid pick');
  return { ...s, phase: 'spins', picked: index, multiplier: s.cards[index] };
}

export function digTreasure(s: FeatureState, index: number): FeatureState {
  if (s.kind !== 'treasure' || s.phase !== 'dig' || s.revealed.includes(index) || s.picksLeft <= 0) throw new Error('invalid dig');
  const picksLeft = s.picksLeft - 1;
  return { ...s, revealed: [...s.revealed, index], picksLeft, phase: picksLeft === 0 ? 'chest' : 'dig' };
}

export function treasureSum(s: Extract<FeatureState, { kind: 'treasure' }>): number {
  return s.revealed.reduce((a, i) => a + s.board[i], 0);
}

export function openChest(s: FeatureState, index: number): FeatureState {
  if (s.kind !== 'treasure' || s.phase !== 'chest') throw new Error('invalid chest');
  return { ...s, phase: 'done', chestPicked: index, won: treasureSum(s) * s.chests[index] * s.lineBet };
}

export function revealNeonTile(s: FeatureState, index: number): FeatureState {
  if (s.kind !== 'neonGrid' || s.ended || s.revealed.includes(index)) throw new Error('invalid tile');
  const revealed = [...s.revealed, index];
  const v = s.tiles[index];
  const prizesLeft = s.tiles.some((t, i) => t >= 0 && !revealed.includes(i));
  const ended = v < 0 || !prizesLeft;
  const won = revealed.reduce((a, i) => a + Math.max(0, s.tiles[i]), 0) * s.lineBet;
  return { ...s, revealed, ended, won };
}

/** Plays a feature to the end with random choices (used by simulations/tests). */
export function autoPlayFeature(m: MachineMath, s: FeatureState, rng: Rng): FeatureState {
  let st = s;
  let guard = 0;
  while (!isFeatureDone(st)) {
    if (++guard > 1000) throw new Error('feature did not finish');
    switch (st.kind) {
      case 'freeSpins':
      case 'galaxy':
        st = featureSpin(m, st, rng).state;
        break;
      case 'royal':
        st = st.phase === 'pick' ? pickRoyalCard(st, randInt(rng, st.cards.length)) : featureSpin(m, st, rng).state;
        break;
      case 'treasure': {
        if (st.phase === 'dig') {
          const free = st.board.map((_, i) => i).filter((i) => !(st as { revealed: number[] }).revealed.includes(i));
          st = digTreasure(st, free[randInt(rng, free.length)]);
        } else st = openChest(st, randInt(rng, st.chests.length));
        break;
      }
      case 'neonGrid': {
        const free = st.tiles.map((_, i) => i).filter((i) => !(st as { revealed: number[] }).revealed.includes(i));
        st = revealNeonTile(st, free[randInt(rng, free.length)]);
        break;
      }
    }
  }
  return st;
}
