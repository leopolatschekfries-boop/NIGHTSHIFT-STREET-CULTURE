/**
 * Challenge templates. Progress is driven by `ChallengeEvent`s emitted by the systems.
 * `mode: 'max'` keeps the highest value seen, `mode: 'sum'` accumulates.
 */
export type ChallengeMetric =
  | 'raceRun' | 'raceWin' | 'dragWin' | 'podium' | 'creditsEarned' | 'driftScore' | 'meet'
  | 'upgrade' | 'hpBuilt' | 'profitSale' | 'timeAttackGold' | 'visual';

export interface ChallengeTemplate {
  id: string;
  period: 'daily' | 'weekly';
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  mode: 'sum' | 'max';
  rewardCredits: number;
  rewardRep: number;
}

export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  // Daily
  { id: 'd_win_drag', period: 'daily', title: 'Straight Line', description: 'Gewinne ein Drag Race.', metric: 'dragWin', target: 1, mode: 'sum', rewardCredits: 700, rewardRep: 60 },
  { id: 'd_run_3', period: 'daily', title: 'Night Owl', description: 'Fahre drei Rennen.', metric: 'raceRun', target: 3, mode: 'sum', rewardCredits: 800, rewardRep: 70 },
  { id: 'd_earn_1000', period: 'daily', title: 'Pocket Money', description: 'Verdiene 1.000 Credits.', metric: 'creditsEarned', target: 1000, mode: 'sum', rewardCredits: 500, rewardRep: 50 },
  { id: 'd_drift_12k', period: 'daily', title: 'Smoke Show', description: 'Erreiche 12.000 Punkte in einer Drift Challenge.', metric: 'driftScore', target: 12000, mode: 'max', rewardCredits: 900, rewardRep: 80 },
  { id: 'd_win_2', period: 'daily', title: 'Double Up', description: 'Gewinne zwei Rennen.', metric: 'raceWin', target: 2, mode: 'sum', rewardCredits: 1000, rewardRep: 90 },
  { id: 'd_podium_2', period: 'daily', title: 'On The Box', description: 'Erreiche zwei Podiumsplätze.', metric: 'podium', target: 2, mode: 'sum', rewardCredits: 800, rewardRep: 70 },
  { id: 'd_meet', period: 'daily', title: 'Show & Shine', description: 'Besuche ein Car Meet.', metric: 'meet', target: 1, mode: 'sum', rewardCredits: 600, rewardRep: 60 },
  { id: 'd_upgrade_2', period: 'daily', title: 'Garage Night', description: 'Installiere zwei Performance-Upgrades.', metric: 'upgrade', target: 2, mode: 'sum', rewardCredits: 700, rewardRep: 60 },
  { id: 'd_visual_2', period: 'daily', title: 'Fresh Look', description: 'Wende zwei optische Upgrades an.', metric: 'visual', target: 2, mode: 'sum', rewardCredits: 500, rewardRep: 50 },
  // Weekly
  { id: 'w_win_5', period: 'weekly', title: 'Winning Week', description: 'Gewinne fünf Rennen.', metric: 'raceWin', target: 5, mode: 'sum', rewardCredits: 4500, rewardRep: 400 },
  { id: 'w_hp_300', period: 'weekly', title: 'Horsepower Hero', description: 'Baue ein Fahrzeug mit mindestens 300 PS.', metric: 'hpBuilt', target: 300, mode: 'max', rewardCredits: 5000, rewardRep: 420 },
  { id: 'w_profit', period: 'weekly', title: 'Car Flipper', description: 'Verkaufe ein Fahrzeug mit Gewinn.', metric: 'profitSale', target: 1, mode: 'sum', rewardCredits: 4000, rewardRep: 380 },
  { id: 'w_ta_gold', period: 'weekly', title: 'Against The Clock', description: 'Fahre in einer Time Attack eine Goldzeit.', metric: 'timeAttackGold', target: 1, mode: 'sum', rewardCredits: 5000, rewardRep: 450 },
  { id: 'w_run_15', period: 'weekly', title: 'Marathon', description: 'Fahre 15 Rennen.', metric: 'raceRun', target: 15, mode: 'sum', rewardCredits: 5500, rewardRep: 480 },
  { id: 'w_earn_25k', period: 'weekly', title: 'Big Earner', description: 'Verdiene 25.000 Credits.', metric: 'creditsEarned', target: 25000, mode: 'sum', rewardCredits: 6000, rewardRep: 500 },
  { id: 'w_meets_5', period: 'weekly', title: 'Scene Kid', description: 'Besuche fünf Car Meets.', metric: 'meet', target: 5, mode: 'sum', rewardCredits: 3500, rewardRep: 350 },
];

export const DAILY_COUNT = 3;
export const WEEKLY_COUNT = 3;
/** challenge rewards scale with player level so they stay relevant */
export const CHALLENGE_LEVEL_SCALING = 0.12;
