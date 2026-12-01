import type { Rarity, VehicleClass } from '../types';

/** Central economy & progression constants. Tweak balancing here – never in UI code. */
export const BALANCE = {
  startCredits: 5000,
  startCondition: 71,
  startMileage: 148_000,

  /** fraction of market value a dealer pays when the player sells */
  sellRate: 0.88,
  /** fraction of invested performance / visual credits retained in the car's value */
  upgradeValueRetention: 0.45,
  visualValueRetention: 0.25,

  /** repair cost per condition point, as fraction of the model's base price */
  repairCostPerPoint: 0.0058,
  /** minimum cost per repaired point (cheap cars still need parts) */
  repairMinPerPoint: 12,
  /** inspection fee = base + fraction of listing price */
  inspectionBase: 120,
  inspectionRate: 0.01,

  /** value multipliers */
  conditionValueFloor: 0.35,
  mileageValueMaxLoss: 0.25,
  mileageForMaxLoss: 400_000,
  rarityPremium: { common: 1, uncommon: 1.04, rare: 1.1, epic: 1.18, legendary: 1.3 } as Record<Rarity, number>,
  /** daily market trend amplitude per class (±) */
  trendAmplitude: 0.08,

  market: {
    listingsPerDealer: 5,
    minListingHours: 2,
    maxListingHours: 7,
    refreshCost: 250,
    maxRefreshesPerDay: 3,
    dealOdds: { bargain: 0.16, fair: 0.56, overpriced: 0.28 },
    dealRange: { bargain: [0.72, 0.87], fair: [0.95, 1.07], overpriced: [1.1, 1.3] } as Record<string, [number, number]>,
    projectChance: 0.16,
    tunedChance: 0.18,
  },

  race: {
    positionCredits: [1, 0.55, 0.32, 0.18, 0.1, 0.06, 0.04, 0.03],
    positionRep: [1, 0.6, 0.4, 0.25, 0.15, 0.1, 0.08, 0.06],
    medalFactor: { gold: 1, silver: 0.6, bronze: 0.35, none: 0.1 },
    firstWinBonus: 0.5,
    /** each repeat of the same event on the same day reduces rewards by this much */
    repeatPenalty: 0.1,
    repeatFloor: 0.5,
    wear: { drag: 0.6, sprint: 1.2, circuit: 1.8, touge: 1.5, drift: 2.4, timeattack: 1.2 } as Record<string, number>,
    wallHitWear: 0.25,
  },

  meets: {
    cooldownMinutes: 30,
  },

  progression: {
    maxLevel: 40,
    baseRep: 120,
    exponent: 1.28,
  },

  classCostMultiplierVisual: { D: 1, C: 1.2, B: 1.5, A: 1.9, S: 2.5, X: 3 } as Record<VehicleClass, number>,
} as const;
