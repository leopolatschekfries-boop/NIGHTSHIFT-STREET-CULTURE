import { ACHIEVEMENTS } from '../data/achievements';
import { addCredits } from './EconomySystem';
import type { SaveData } from '../types';

/** Unlocks every achievement whose target is reached. Rewards can cascade, so loop until stable. */
export function evaluateAchievements(s: SaveData, now: number): string[] {
  const unlocked: string[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements[a.id]) continue;
      if (a.progress(s) >= a.target) {
        s.achievements[a.id] = now;
        addCredits(s, a.reward, 'achievement', now);
        unlocked.push(a.id);
        changed = true;
      }
    }
  }
  return unlocked;
}

export function achievementProgress(s: SaveData, id: string): number {
  const a = ACHIEVEMENTS.find((x) => x.id === id)!;
  return Math.min(1, a.progress(s) / a.target);
}
