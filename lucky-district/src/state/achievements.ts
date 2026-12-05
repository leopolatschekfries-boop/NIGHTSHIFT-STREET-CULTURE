import type { MachineId } from '../engine/types';

export interface AchievementCtx {
  totalSpins: number;
  biggestWinX: number; // biggest single result as multiple of bet
  bonuses: Record<MachineId, number>;
  machinesPlayed: number;
  level: number;
  fiveOfKind: number;
  symbolsFound: number;
  symbolsTotal: number;
  breaksTaken: number;
  wins: number;
  playTimeMin: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  xp: number;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
  check: (c: AchievementCtx) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-spin', name: 'Erster Dreh', description: 'Starte deinen ersten Spin.', xp: 20, tier: 'bronze', check: (c) => c.totalSpins >= 1 },
  { id: 'first-win', name: 'Glückstreffer', description: 'Erziele deinen ersten Gewinn.', xp: 20, tier: 'bronze', check: (c) => c.wins >= 1 },
  { id: 'spins-100', name: 'Warmgespielt', description: '100 Spins gespielt.', xp: 50, tier: 'bronze', check: (c) => c.totalSpins >= 100 },
  { id: 'spins-1000', name: 'Walzen-Kenner', description: '1.000 Spins gespielt.', xp: 150, tier: 'silver', check: (c) => c.totalSpins >= 1000 },
  { id: 'spins-10000', name: 'District-Veteran', description: '10.000 Spins gespielt.', xp: 500, tier: 'gold', check: (c) => c.totalSpins >= 10000 },
  { id: 'big-win', name: 'Big Win', description: 'Ein Ergebnis von mindestens 10× Einsatz.', xp: 60, tier: 'bronze', check: (c) => c.biggestWinX >= 10 },
  { id: 'mega-win', name: 'Mega Win', description: 'Ein Ergebnis von mindestens 25× Einsatz.', xp: 120, tier: 'silver', check: (c) => c.biggestWinX >= 25 },
  { id: 'epic-win', name: 'Epic Win', description: 'Ein Ergebnis von mindestens 50× Einsatz.', xp: 250, tier: 'gold', check: (c) => c.biggestWinX >= 50 },
  { id: 'legend-win', name: 'Legendär', description: 'Ein Ergebnis von mindestens 100× Einsatz.', xp: 500, tier: 'diamond', check: (c) => c.biggestWinX >= 100 },
  { id: 'five-kind', name: 'Volle Linie', description: 'Fünf gleiche Symbole auf einer Gewinnlinie.', xp: 80, tier: 'silver', check: (c) => c.fiveOfKind >= 1 },
  { id: 'bonus-golden', name: 'Goldrausch', description: 'Spiele die Goldenen Freispiele.', xp: 60, tier: 'bronze', check: (c) => c.bonuses.golden >= 1 },
  { id: 'bonus-neon', name: 'Systemzugriff', description: 'Spiele das Neon Grid.', xp: 60, tier: 'bronze', check: (c) => c.bonuses.neon >= 1 },
  { id: 'bonus-treasure', name: 'Schatzjäger', description: 'Spiele die Schatzsuche.', xp: 60, tier: 'bronze', check: (c) => c.bonuses.treasure >= 1 },
  { id: 'bonus-royal', name: 'Audienz beim König', description: 'Spiele den Royal-Bonus.', xp: 60, tier: 'bronze', check: (c) => c.bonuses.royal >= 1 },
  { id: 'bonus-space', name: 'Abheben!', description: 'Spiele den Galaxy-Bonus.', xp: 60, tier: 'bronze', check: (c) => c.bonuses.space >= 1 },
  {
    id: 'bonus-all',
    name: 'Bonus-Sammler',
    description: 'Spiele jedes der fünf Bonusspiele.',
    xp: 250,
    tier: 'gold',
    check: (c) => Object.values(c.bonuses).every((n) => n >= 1),
  },
  { id: 'explorer', name: 'Entdecker', description: 'Spiele an allen fünf Automaten.', xp: 150, tier: 'silver', check: (c) => c.machinesPlayed >= 5 },
  { id: 'level-5', name: 'Aufsteiger', description: 'Erreiche Level 5.', xp: 0, tier: 'bronze', check: (c) => c.level >= 5 },
  { id: 'level-10', name: 'Etabliert', description: 'Erreiche Level 10.', xp: 0, tier: 'silver', check: (c) => c.level >= 10 },
  { id: 'level-25', name: 'Prominenz', description: 'Erreiche Level 25.', xp: 0, tier: 'gold', check: (c) => c.level >= 25 },
  { id: 'level-50', name: 'Halbzeit-Held', description: 'Erreiche Level 50.', xp: 0, tier: 'gold', check: (c) => c.level >= 50 },
  { id: 'level-100', name: 'Hall of Fame', description: 'Erreiche Level 100.', xp: 0, tier: 'diamond', check: (c) => c.level >= 100 },
  { id: 'collector-half', name: 'Sammlerherz', description: 'Entdecke die Hälfte aller Symbole.', xp: 100, tier: 'silver', check: (c) => c.symbolsFound >= c.symbolsTotal / 2 },
  { id: 'collector-all', name: 'Komplettist', description: 'Entdecke alle Symbole.', xp: 400, tier: 'diamond', check: (c) => c.symbolsFound >= c.symbolsTotal },
  { id: 'mindful', name: 'Achtsam', description: 'Nutze die Pausenfunktion.', xp: 40, tier: 'bronze', check: (c) => c.breaksTaken >= 1 },
];
