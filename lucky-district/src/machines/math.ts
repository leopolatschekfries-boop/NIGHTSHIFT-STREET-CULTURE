/**
 * Mathematical definitions of all five machines: symbols, pay tables, reel
 * strips, paylines and bonus parameters. The game logic reads ONLY these
 * definitions – there are no hidden settings anywhere else.
 */
import { buildStrip } from '../engine/strips';
import type { MachineId, MachineMath } from '../engine/types';

type Counts = Record<string, number>;
const strips = (perReel: Counts[], seed: number, spread: string[]) =>
  perReel.map((c, i) => buildStrip(c, seed + i * 101, spread));

export const GOLDEN: MachineMath = {
  id: 'golden',
  lines: 10,
  lineBets: [1, 2, 5, 10, 20, 50],
  symbols: [
    { id: 'cherry', name: 'Kirsche', kind: 'regular', pays: { 3: 4, 4: 15, 5: 50 } },
    { id: 'lemon', name: 'Zitrone', kind: 'regular', pays: { 3: 5, 4: 15, 5: 50 } },
    { id: 'bell', name: 'Glocke', kind: 'regular', pays: { 3: 8, 4: 25, 5: 80 } },
    { id: 'bar', name: 'BAR', kind: 'regular', pays: { 3: 12, 4: 50, 5: 200 } },
    { id: 'seven', name: 'Sieben', kind: 'regular', pays: { 3: 25, 4: 120, 5: 600 } },
    { id: 'diamond', name: 'Diamant (Wild)', kind: 'wild', pays: { 3: 50, 4: 250, 5: 1000 } },
    { id: 'star', name: 'Stern (Scatter)', kind: 'scatter', pays: { 3: 2, 4: 10, 5: 50 } },
  ],
  reels: strips(
    [
      { cherry: 9, lemon: 9, bell: 8, bar: 7, seven: 5, star: 1 },
      { cherry: 9, lemon: 9, bell: 8, bar: 7, seven: 5, diamond: 1, star: 2 },
      { cherry: 9, lemon: 9, bell: 8, bar: 7, seven: 5, diamond: 1, star: 2 },
      { cherry: 9, lemon: 9, bell: 8, bar: 7, seven: 5, diamond: 1, star: 2 },
      { cherry: 9, lemon: 9, bell: 8, bar: 7, seven: 5, star: 1 },
    ],
    1001,
    ['star'],
  ),
  wild: { id: 'diamond', multiplier: 1, expandsOnReels: [] },
  scatter: { id: 'star', minCount: 3, feature: { kind: 'freeSpins', spinsByCount: { 3: 8, 4: 12, 5: 20 }, multiplier: 3 } },
};

export const NEON: MachineMath = {
  id: 'neon',
  lines: 20,
  lineBets: [1, 2, 5, 10, 20, 50],
  symbols: [
    { id: 'heart', name: 'Neonherz', kind: 'regular', pays: { 3: 3, 4: 10, 5: 30 } },
    { id: 'laser', name: 'Laser', kind: 'regular', pays: { 3: 4, 4: 12, 5: 40 } },
    { id: 'mask', name: 'Cyber-Maske', kind: 'regular', pays: { 3: 8, 4: 20, 5: 60 } },
    { id: 'ndiamond', name: 'Diamant', kind: 'regular', pays: { 3: 10, 4: 40, 5: 120 } },
    { id: 'n7', name: 'Neon 7', kind: 'regular', pays: { 3: 15, 4: 80, 5: 300 } },
    { id: 'nwild', name: 'Neon-Wild', kind: 'wild', pays: {} },
    { id: 'jackpot', name: 'Jackpot (Scatter)', kind: 'scatter', pays: { 3: 5, 4: 50, 5: 500 } },
  ],
  reels: strips(
    [
      { heart: 9, laser: 9, mask: 8, ndiamond: 7, n7: 5, jackpot: 1 },
      { heart: 9, laser: 9, mask: 8, ndiamond: 7, n7: 5, nwild: 1, jackpot: 1 },
      { heart: 9, laser: 9, mask: 8, ndiamond: 7, n7: 5, nwild: 1, jackpot: 1 },
      { heart: 9, laser: 9, mask: 8, ndiamond: 7, n7: 5, nwild: 1, jackpot: 1 },
      { heart: 9, laser: 9, mask: 8, ndiamond: 7, n7: 5, jackpot: 1 },
    ],
    2002,
    ['jackpot', 'nwild'],
  ),
  wild: { id: 'nwild', multiplier: 1, expandsOnReels: [1, 2, 3] },
  scatter: { id: 'jackpot', minCount: 99, feature: { kind: 'freeSpins', spinsByCount: {}, multiplier: 1 } },
  randomBonus: {
    kind: 'neonGrid',
    num: 1,
    den: 150,
    prizes: [10, 10, 20, 20, 30, 40, 50, 75, 100, 200, 300, 500],
    endTiles: 3,
  },
};

export const TREASURE: MachineMath = {
  id: 'treasure',
  lines: 20,
  lineBets: [1, 2, 5, 10, 20, 50],
  symbols: [
    { id: 'anchor', name: 'Anker', kind: 'regular', pays: { 3: 3, 4: 12, 5: 40 } },
    { id: 'compass', name: 'Kompass', kind: 'regular', pays: { 3: 4, 4: 15, 5: 60 } },
    { id: 'coins', name: 'Goldmünzen', kind: 'regular', pays: { 3: 8, 4: 30, 5: 100 } },
    { id: 'ship', name: 'Piratenschiff', kind: 'regular', pays: { 3: 12, 4: 50, 5: 200 } },
    { id: 'tdiamond', name: 'Diamant', kind: 'regular', pays: { 3: 25, 4: 120, 5: 600 } },
    { id: 'skull', name: 'Totenkopf (Wild)', kind: 'wild', pays: { 3: 60, 4: 300, 5: 1500 } },
    { id: 'chest', name: 'Schatztruhe (Scatter)', kind: 'scatter', pays: { 3: 2, 4: 10, 5: 50 } },
  ],
  reels: strips(
    [
      { anchor: 9, compass: 9, coins: 8, ship: 7, tdiamond: 5, chest: 1 },
      { anchor: 9, compass: 9, coins: 8, ship: 7, tdiamond: 5, skull: 1, chest: 2 },
      { anchor: 9, compass: 9, coins: 8, ship: 7, tdiamond: 5, skull: 1, chest: 2 },
      { anchor: 9, compass: 9, coins: 8, ship: 7, tdiamond: 5, skull: 1, chest: 2 },
      { anchor: 9, compass: 9, coins: 8, ship: 7, tdiamond: 5, chest: 1 },
    ],
    3003,
    ['chest'],
  ),
  wild: { id: 'skull', multiplier: 1, expandsOnReels: [] },
  scatter: {
    id: 'chest',
    minCount: 3,
    feature: {
      kind: 'treasure',
      picksByCount: { 3: 3, 4: 4, 5: 5 },
      pool: [0, 0, 0, 10, 10, 20, 20, 40, 60, 100, 150, 300],
      chests: [1, 2, 3],
    },
  },
};

export const ROYAL: MachineMath = {
  id: 'royal',
  lines: 25,
  lineBets: [1, 2, 5, 10, 20, 40],
  symbols: [
    { id: 'scepter', name: 'Zepter', kind: 'regular', pays: { 3: 3, 4: 10, 5: 40 } },
    { id: 'gold', name: 'Goldbarren', kind: 'regular', pays: { 3: 4, 4: 12, 5: 40 } },
    { id: 'rdiamond', name: 'Diamant', kind: 'regular', pays: { 3: 6, 4: 20, 5: 60 } },
    { id: 'queen', name: 'Königin', kind: 'regular', pays: { 3: 10, 4: 40, 5: 150 } },
    { id: 'king', name: 'König', kind: 'regular', pays: { 3: 20, 4: 100, 5: 500 } },
    { id: 'crown', name: 'Krone (Wild ×2)', kind: 'wild', pays: { 3: 40, 4: 200, 5: 1000 } },
    { id: 'r7', name: 'Royal 7 (Scatter)', kind: 'scatter', pays: { 3: 2, 4: 10, 5: 50 } },
  ],
  reels: strips(
    [
      { scepter: 9, gold: 9, rdiamond: 8, queen: 7, king: 5, r7: 1 },
      { scepter: 9, gold: 9, rdiamond: 8, queen: 7, king: 5, crown: 1, r7: 2 },
      { scepter: 9, gold: 9, rdiamond: 8, queen: 7, king: 5, crown: 1, r7: 2 },
      { scepter: 9, gold: 9, rdiamond: 8, queen: 7, king: 5, crown: 1, r7: 2 },
      { scepter: 9, gold: 9, rdiamond: 8, queen: 7, king: 5, r7: 1 },
    ],
    4004,
    ['r7'],
  ),
  wild: { id: 'crown', multiplier: 2, expandsOnReels: [] },
  scatter: { id: 'r7', minCount: 3, feature: { kind: 'royal', spinsByCount: { 3: 8, 4: 10, 5: 12 }, multipliers: [2, 2, 3, 5] } },
};

export const SPACE: MachineMath = {
  id: 'space',
  lines: 20,
  lineBets: [1, 2, 5, 10, 20, 50],
  symbols: [
    { id: 'comet', name: 'Komet', kind: 'regular', pays: { 3: 4, 4: 12, 5: 40 } },
    { id: 'sstar', name: 'Stern', kind: 'regular', pays: { 3: 5, 4: 18, 5: 60 } },
    { id: 'planet', name: 'Planet', kind: 'regular', pays: { 3: 8, 4: 20, 5: 75 } },
    { id: 'rocket', name: 'Rakete', kind: 'regular', pays: { 3: 12, 4: 40, 5: 150 } },
    { id: 'astronaut', name: 'Astronaut', kind: 'regular', pays: { 3: 20, 4: 100, 5: 500 } },
    { id: 'blackhole', name: 'Schwarzes Loch (Wild)', kind: 'wild', pays: { 3: 40, 4: 200, 5: 800 } },
    { id: 'galaxy', name: 'Galaxie (Scatter)', kind: 'scatter', pays: { 3: 2, 4: 10, 5: 50 } },
  ],
  reels: strips(
    [
      { comet: 9, sstar: 9, planet: 8, rocket: 7, astronaut: 5, galaxy: 1 },
      { comet: 9, sstar: 9, planet: 8, rocket: 7, astronaut: 5, blackhole: 1, galaxy: 2 },
      { comet: 9, sstar: 9, planet: 8, rocket: 7, astronaut: 5, blackhole: 1, galaxy: 2 },
      { comet: 9, sstar: 9, planet: 8, rocket: 7, astronaut: 5, blackhole: 1, galaxy: 2 },
      { comet: 9, sstar: 9, planet: 8, rocket: 7, astronaut: 5, galaxy: 1 },
    ],
    5005,
    ['galaxy'],
  ),
  wild: { id: 'blackhole', multiplier: 1, expandsOnReels: [] },
  scatter: {
    id: 'galaxy',
    minCount: 3,
    feature: {
      kind: 'galaxy',
      spinsByCount: { 3: 8, 4: 10, 5: 12 },
      collectSymbol: 'planet',
      collectValue: 3,
      milestones: [
        { at: 8, award: 30 },
        { at: 15, award: 80 },
        { at: 25, award: 300 },
      ],
    },
  },
};

export const MACHINE_MATH: Record<MachineId, MachineMath> = {
  golden: GOLDEN,
  neon: NEON,
  treasure: TREASURE,
  royal: ROYAL,
  space: SPACE,
};
