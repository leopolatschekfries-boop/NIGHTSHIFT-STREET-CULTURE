import { getModel } from './vehicles';
import { BALANCE } from './balance';
import type { SaveData } from '../types';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  reward: number;
  icon: 'car' | 'trophy' | 'garage' | 'bolt' | 'drift' | 'coin' | 'star' | 'wrench' | 'map' | 'flag';
  /** returns progress in [0, target] */
  progress: (s: SaveData) => number;
  target: number;
}

const owned = (s: SaveData) => s.garage.vehicles.length;
const ownsClass = (s: SaveData, cls: string) => s.garage.vehicles.some((v) => getModel(v.modelId).class === cls) ? 1 : 0;
const hasDistrict = (s: SaveData, d: string) => (s.districts.includes(d as never) ? 1 : 0);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_ride', name: 'FIRST RIDE', description: 'Kaufe dein erstes Fahrzeug.', reward: 500, icon: 'car', target: 1, progress: (s) => s.stats.carsBought },
  { id: 'first_win', name: 'FIRST WIN', description: 'Gewinne dein erstes Rennen.', reward: 500, icon: 'trophy', target: 1, progress: (s) => s.stats.racesWon },
  { id: 'garage_owner', name: 'GARAGE OWNER', description: 'Erreiche Garagenstufe 2.', reward: 1500, icon: 'garage', target: 2, progress: (s) => s.garage.level },
  { id: 'boosted', name: 'BOOSTED', description: 'Installiere deinen ersten Turbo.', reward: 1000, icon: 'bolt', target: 1, progress: (s) => s.stats.turbosInstalled },
  { id: 'drift_king', name: 'DRIFT KING', description: 'Erreiche 40.000 Punkte in einer Drift Challenge.', reward: 6000, icon: 'drift', target: 40000, progress: (s) => s.stats.driftBest },
  { id: 'collector', name: 'COLLECTOR', description: 'Besitze fünf Fahrzeuge gleichzeitig.', reward: 4000, icon: 'car', target: 5, progress: owned },
  { id: 'millionaire', name: 'MILLIONAIRE', description: 'Besitze eine Million Credits.', reward: 25000, icon: 'coin', target: 1_000_000, progress: (s) => s.player.credits },
  { id: 'street_legend', name: 'STREET LEGEND', description: `Erreiche Level ${BALANCE.progression.maxLevel}.`, reward: 100000, icon: 'star', target: BALANCE.progression.maxLevel, progress: (s) => s.player.level },
  { id: 'rookie', name: 'ROOKIE', description: 'Fahre 10 Rennen.', reward: 800, icon: 'flag', target: 10, progress: (s) => s.stats.racesRun },
  { id: 'veteran', name: 'VETERAN', description: 'Fahre 100 Rennen.', reward: 10000, icon: 'flag', target: 100, progress: (s) => s.stats.racesRun },
  { id: 'contender', name: 'CONTENDER', description: 'Gewinne 25 Rennen.', reward: 5000, icon: 'trophy', target: 25, progress: (s) => s.stats.racesWon },
  { id: 'champion', name: 'CHAMPION', description: 'Gewinne 100 Rennen.', reward: 30000, icon: 'trophy', target: 100, progress: (s) => s.stats.racesWon },
  { id: 'drag_racer', name: 'QUARTER MILE', description: 'Gewinne 5 Drag Races.', reward: 2500, icon: 'flag', target: 5, progress: (s) => s.stats.dragWins },
  { id: 'sideways', name: 'SIDEWAYS', description: 'Erreiche 10.000 Drift-Punkte.', reward: 1200, icon: 'drift', target: 10000, progress: (s) => s.stats.driftBest },
  { id: 'perfect_launch', name: 'PERFECT LAUNCH', description: 'Gelinge ein perfekter Start im Drag Race.', reward: 800, icon: 'bolt', target: 1, progress: (s) => s.stats.perfectLaunches },
  { id: 'bargain_hunter', name: 'BARGAIN HUNTER', description: 'Kaufe ein Schnäppchen unter Marktwert.', reward: 1000, icon: 'coin', target: 1, progress: (s) => s.stats.bargainsBought },
  { id: 'flipper', name: 'FLIPPER', description: 'Verkaufe ein Fahrzeug mit Gewinn.', reward: 1500, icon: 'coin', target: 1, progress: (s) => s.stats.profitableSales },
  { id: 'dealer', name: 'DEALER', description: 'Verkaufe 10 Fahrzeuge.', reward: 5000, icon: 'coin', target: 10, progress: (s) => s.stats.carsSold },
  { id: 'silver_tongue', name: 'SILVER TONGUE', description: 'Verhandle 3 Preise erfolgreich herunter.', reward: 2000, icon: 'coin', target: 3, progress: (s) => s.stats.negotiationsWon },
  { id: 'wrench_turner', name: 'WRENCH TURNER', description: 'Installiere 10 Performance-Upgrades.', reward: 1500, icon: 'wrench', target: 10, progress: (s) => s.stats.upgradesInstalled },
  { id: 'builder', name: 'MASTER BUILDER', description: 'Installiere 50 Performance-Upgrades.', reward: 12000, icon: 'wrench', target: 50, progress: (s) => s.stats.upgradesInstalled },
  { id: 'club_300', name: '300 CLUB', description: 'Baue ein Fahrzeug mit mindestens 300 PS.', reward: 2500, icon: 'bolt', target: 300, progress: (s) => s.stats.maxHpBuilt },
  { id: 'club_500', name: '500 CLUB', description: 'Baue ein Fahrzeug mit mindestens 500 PS.', reward: 8000, icon: 'bolt', target: 500, progress: (s) => s.stats.maxHpBuilt },
  { id: 'club_1000', name: 'FOUR DIGITS', description: 'Baue ein Fahrzeug mit mindestens 1.000 PS.', reward: 40000, icon: 'bolt', target: 1000, progress: (s) => s.stats.maxHpBuilt },
  { id: 'style_icon', name: 'STYLE ICON', description: 'Wende 10 optische Upgrades an.', reward: 1500, icon: 'star', target: 10, progress: (s) => s.stats.visualsApplied },
  { id: 'restorer', name: 'RESTORER', description: 'Restauriere ein Projektauto vollständig auf 100 %.', reward: 3000, icon: 'wrench', target: 1, progress: (s) => s.stats.restoredProjects },
  { id: 'downtown', name: 'CITY LIGHTS', description: 'Schalte Downtown frei.', reward: 2000, icon: 'map', target: 1, progress: (s) => hasDistrict(s, 'downtown') },
  { id: 'mountain', name: 'TOUGE SPIRIT', description: 'Schalte die Mountain Roads frei.', reward: 5000, icon: 'map', target: 1, progress: (s) => hasDistrict(s, 'mountain') },
  { id: 'luxury', name: 'HIGH SOCIETY', description: 'Schalte das Luxury Quarter frei.', reward: 15000, icon: 'map', target: 1, progress: (s) => hasDistrict(s, 'luxury') },
  { id: 'underground_hq', name: 'UNDERGROUND HQ', description: 'Erreiche Garagenstufe 4.', reward: 20000, icon: 'garage', target: 4, progress: (s) => s.garage.level },
  { id: 'empire', name: 'AUTOMOTIVE EMPIRE', description: 'Erreiche die höchste Garagenstufe.', reward: 60000, icon: 'garage', target: 5, progress: (s) => s.garage.level },
  { id: 'meet_regular', name: 'MEET REGULAR', description: 'Besuche 10 Car Meets.', reward: 2500, icon: 'star', target: 10, progress: (s) => s.stats.meetsAttended },
  { id: 'gold_rush', name: 'GOLD RUSH', description: 'Hole 5 Goldmedaillen.', reward: 6000, icon: 'trophy', target: 5, progress: (s) => s.stats.goldMedals },
  { id: 'daily_grind', name: 'DAILY GRIND', description: 'Schließe 10 Challenges ab.', reward: 4000, icon: 'flag', target: 10, progress: (s) => s.stats.challengesClaimed },
  { id: 'supercar_owner', name: 'SUPERCAR', description: 'Besitze ein Fahrzeug der Klasse S.', reward: 15000, icon: 'car', target: 1, progress: (s) => ownsClass(s, 'S') },
  { id: 'x_factor', name: 'X FACTOR', description: 'Besitze ein Fahrzeug der Klasse X.', reward: 50000, icon: 'car', target: 1, progress: (s) => ownsClass(s, 'X') },
  { id: 'curator', name: 'CURATOR', description: 'Besitze zehn Fahrzeuge gleichzeitig.', reward: 20000, icon: 'car', target: 10, progress: owned },
  { id: 'road_warrior', name: 'ROAD WARRIOR', description: 'Fahre insgesamt 100 km in Rennen.', reward: 5000, icon: 'flag', target: 100, progress: (s) => s.stats.distanceKm },
];
