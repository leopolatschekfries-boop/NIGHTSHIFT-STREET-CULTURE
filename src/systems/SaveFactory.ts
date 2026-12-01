import { BALANCE } from '../data/balance';
import { STARTER_MODEL_ID } from '../data/vehicles';
import { createVehicle } from '../vehicles/VehicleFactory';
import { marketValue } from '../vehicles/VehicleValue';
import type { PlayerStats, SaveData, Settings } from '../types';

export const SAVE_VERSION = 1;

export function defaultStats(): PlayerStats {
  return {
    racesRun: 0, racesWon: 0, dragWins: 0, driftBest: 0, carsBought: 0, carsSold: 0, profitableSales: 0,
    totalEarned: 0, totalSpent: 0, upgradesInstalled: 0, turbosInstalled: 0, visualsApplied: 0, repairsDone: 0,
    meetsAttended: 0, bargainsBought: 0, negotiationsWon: 0, challengesClaimed: 0, podiums: 0, goldMedals: 0,
    maxHpBuilt: 0, distanceKm: 0, perfectLaunches: 0, restoredProjects: 0,
  };
}

export function defaultSettings(): Settings {
  return {
    musicVolume: 0.5, sfxVolume: 0.8, muted: false, haptics: true, units: 'kmh', quality: 'high',
    controlLayout: 'right', showFps: false,
  };
}

/** A brand-new career: 5.000 CR, one worn starter compact, small garage, Industrial District. */
export function createNewSave(now: number, seed = Math.floor(Math.random() * 2 ** 31)): SaveData {
  const starter = createVehicle(STARTER_MODEL_ID, {
    condition: BALANCE.startCondition, mileage: BALANCE.startMileage, acquiredAt: now,
  });
  starter.purchasePrice = marketValue(starter, now);
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    player: { name: 'Driver', credits: BALANCE.startCredits, rep: 0, level: 1 },
    garage: { level: 1, vehicles: [starter], activeUid: starter.uid },
    districts: ['industrial'],
    market: { listings: [], rngState: seed >>> 0, lastRefresh: 0, refreshesToday: { key: '', count: 0 } },
    races: { best: {}, wins: {}, recent: [], seed: (seed ^ 0x5bd1e995) >>> 0, daily: { key: '', counts: {} } },
    achievements: {},
    challenges: [],
    meets: {},
    stats: defaultStats(),
    settings: defaultSettings(),
    lastSeen: now,
    seenIntro: false,
  };
}
