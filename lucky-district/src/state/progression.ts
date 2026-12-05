import type { MachineId } from '../engine/types';
import { MACHINE_ORDER, THEMES } from '../machines/themes';

export const MAX_LEVEL = 100;
export const START_CREDITS = 10_000;
/** XP does not depend on the bet size, so higher bets are never rewarded. */
export const XP_PER_SPIN = 10;
export const XP_PER_BONUS = 60;

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return 80 + 20 * (level - 1) + level * level;
}

export function levelInfo(totalXp: number) {
  let level = 1;
  let rest = totalXp;
  while (level < MAX_LEVEL && rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  const need = level >= MAX_LEVEL ? 0 : xpToNext(level);
  return { level, xpInLevel: rest, xpForLevel: need, progress: need ? rest / need : 1 };
}

export function isMachineUnlocked(id: MachineId, level: number) {
  return level >= THEMES[id].unlockLevel;
}

/* ---------- Cosmetics ---------- */
export interface Avatar { id: string; name: string; level: number; colors: [string, string]; glyph: string }
export const AVATARS: Avatar[] = [
  { id: 'ace', name: 'Ace', level: 1, colors: ['#f5c84c', '#7a4f0b'], glyph: 'spade' },
  { id: 'ruby', name: 'Ruby', level: 1, colors: ['#ff5a73', '#6e0009'], glyph: 'heart' },
  { id: 'jade', name: 'Jade', level: 1, colors: ['#2fd17a', '#055c2e'], glyph: 'club' },
  { id: 'sapphire', name: 'Sapphire', level: 4, colors: ['#5cc8ff', '#0b4fa8'], glyph: 'diamond' },
  { id: 'neon', name: 'Neon Fox', level: 7, colors: ['#ff2fd6', '#2ef2ff'], glyph: 'fox' },
  { id: 'captain', name: 'Captain', level: 10, colors: ['#c8a165', '#3b220e'], glyph: 'anchor' },
  { id: 'monarch', name: 'Monarch', level: 15, colors: ['#d9a531', '#b0001e'], glyph: 'crown' },
  { id: 'cosmo', name: 'Cosmo', level: 20, colors: ['#c78bff', '#2a1660'], glyph: 'planet' },
  { id: 'lucky', name: 'Lucky Seven', level: 30, colors: ['#ff6b6b', '#f5c84c'], glyph: 'seven' },
  { id: 'phoenix', name: 'Phoenix', level: 45, colors: ['#ffb52e', '#d40f1e'], glyph: 'flame' },
  { id: 'obsidian', name: 'Obsidian', level: 60, colors: ['#9aa8bf', '#0b0d14'], glyph: 'gem' },
  { id: 'legend', name: 'District Legend', level: 80, colors: ['#fff6c7', '#d9a531'], glyph: 'star' },
  { id: 'icon', name: 'Ikone', level: 100, colors: ['#ffffff', '#ff2fd6'], glyph: 'infinity' },
];

export interface Title { id: string; name: string; level: number }
export const TITLES: Title[] = [
  { id: 'newcomer', name: 'Neuankömmling', level: 1 },
  { id: 'regular', name: 'Stammgast', level: 5 },
  { id: 'nightowl', name: 'Nachteule', level: 10 },
  { id: 'highroller', name: 'Glückspilz', level: 18 },
  { id: 'insider', name: 'District-Insider', level: 25 },
  { id: 'connoisseur', name: 'Kenner der Walzen', level: 35 },
  { id: 'virtuoso', name: 'Virtuose', level: 50 },
  { id: 'mogul', name: 'Neon-Mogul', level: 65 },
  { id: 'royalty', name: 'Royale Hoheit', level: 80 },
  { id: 'legend', name: 'Legende von Lucky District', level: 100 },
];

export interface Background { id: string; name: string; level: number; css: string }
export const BACKGROUNDS: Background[] = [
  { id: 'midnight', name: 'Mitternacht', level: 1, css: 'radial-gradient(120% 70% at 50% -10%, #2b1d05 0%, #0a0703 40%, #030203 100%)' },
  { id: 'velvet', name: 'Samt', level: 3, css: 'radial-gradient(120% 70% at 50% -10%, #4a0a1c 0%, #14030a 45%, #050104 100%)' },
  { id: 'boulevard', name: 'Neon Boulevard', level: 9, css: 'radial-gradient(70% 50% at 15% 0%, #4b0f7a 0%, transparent 60%), radial-gradient(70% 50% at 90% 100%, #073a55 0%, transparent 60%), #05020c' },
  { id: 'lagoon', name: 'Lagune', level: 16, css: 'radial-gradient(120% 70% at 50% -10%, #0c4a4f 0%, #041a1c 45%, #020809 100%)' },
  { id: 'nebula', name: 'Nebel', level: 24, css: 'radial-gradient(60% 45% at 80% 10%, #3a1d7a 0%, transparent 60%), radial-gradient(60% 45% at 10% 80%, #0a3d66 0%, transparent 60%), radial-gradient(40% 30% at 50% 50%, #3d0a3a 0%, transparent 70%), #02030a' },
  { id: 'aurum', name: 'Aurum', level: 40, css: 'conic-gradient(from 200deg at 50% -20%, #0a0703, #3a2405, #0a0703, #241604, #0a0703)' },
  { id: 'eclipse', name: 'Eklipse', level: 70, css: 'radial-gradient(40% 25% at 50% 0%, #ffe28a55 0%, transparent 70%), radial-gradient(120% 80% at 50% 0%, #120c1e 0%, #000 70%)' },
];

export interface Skin { id: string; machine: MachineId; name: string; level: number; frame: string }
export const SKINS: Skin[] = MACHINE_ORDER.flatMap((m, i) => [
  { id: `${m}-default`, machine: m, name: 'Original', level: THEMES[m].unlockLevel, frame: THEMES[m].frame },
  {
    id: `${m}-obsidian`,
    machine: m,
    name: 'Obsidian',
    level: THEMES[m].unlockLevel + 6 + i,
    frame: 'linear-gradient(145deg,#6b7280,#111318 30%,#2b2f3a 55%,#0b0c10 75%,#9aa3b5)',
  },
  {
    id: `${m}-platinum`,
    machine: m,
    name: 'Platin',
    level: THEMES[m].unlockLevel + 20 + i * 3,
    frame: 'linear-gradient(145deg,#ffffff,#c9d1de 25%,#6c7a92 50%,#eef2f8 75%,#8f9bb0)',
  },
]);
