/**
 * Optional daily & weekly challenges. They are picked deterministically from
 * the calendar date, reward XP only, have no streaks and simply expire –
 * missing one has no consequence at all.
 */
import type { MachineId } from '../engine/types';
import { seededRng, shuffle } from '../engine/rng';

export type ChallengeMetric = 'spins' | 'spinsOn' | 'wins' | 'bonus' | 'winX' | 'machines' | 'fiveKind' | 'lines4';

export interface ChallengeDef {
  id: string;
  text: string;
  metric: ChallengeMetric;
  machine?: MachineId;
  target: number;
  xp: number;
}

export interface ChallengeEvent {
  machine: MachineId;
  win: number;
  bet: number;
  bonus: boolean;
  fiveKind: boolean;
  fourPlus: boolean;
}

const DAILY_POOL: ChallengeDef[] = [
  { id: 'd-spins-30', text: 'Spiele 30 Spins', metric: 'spins', target: 30, xp: 80 },
  { id: 'd-wins-10', text: 'Erziele 10 Gewinne', metric: 'wins', target: 10, xp: 80 },
  { id: 'd-golden-20', text: '20 Spins an Golden Classic', metric: 'spinsOn', machine: 'golden', target: 20, xp: 70 },
  { id: 'd-neon-20', text: '20 Spins an Neon City', metric: 'spinsOn', machine: 'neon', target: 20, xp: 70 },
  { id: 'd-treasure-20', text: '20 Spins an Treasure Island', metric: 'spinsOn', machine: 'treasure', target: 20, xp: 70 },
  { id: 'd-royal-20', text: '20 Spins an Royal Palace', metric: 'spinsOn', machine: 'royal', target: 20, xp: 70 },
  { id: 'd-space-20', text: '20 Spins an Space Odyssey', metric: 'spinsOn', machine: 'space', target: 20, xp: 70 },
  { id: 'd-winx-5', text: 'Ein Gewinn von mind. 5× Einsatz', metric: 'winX', target: 5, xp: 90 },
  { id: 'd-lines4', text: 'Treffe 3 Gewinnlinien mit 4+ Symbolen', metric: 'lines4', target: 3, xp: 90 },
  { id: 'd-machines-2', text: 'Spiele an 2 verschiedenen Automaten', metric: 'machines', target: 2, xp: 60 },
];
const WEEKLY_POOL: ChallengeDef[] = [
  { id: 'w-spins-300', text: 'Spiele 300 Spins', metric: 'spins', target: 300, xp: 400 },
  { id: 'w-bonus-3', text: 'Löse 3 Bonusspiele aus', metric: 'bonus', target: 3, xp: 450 },
  { id: 'w-wins-100', text: 'Erziele 100 Gewinne', metric: 'wins', target: 100, xp: 400 },
  { id: 'w-winx-20', text: 'Ein Gewinn von mind. 20× Einsatz', metric: 'winX', target: 20, xp: 500 },
  { id: 'w-five', text: 'Fünf gleiche Symbole auf einer Linie', metric: 'fiveKind', target: 1, xp: 500 },
  { id: 'w-machines-4', text: 'Spiele an 4 verschiedenen Automaten', metric: 'machines', target: 4, xp: 350 },
];

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const wk = Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${wk}`;
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Only challenges for unlocked machines are offered. */
export function challengesFor(key: string, weekly: boolean, unlocked: MachineId[]): ChallengeDef[] {
  const pool = (weekly ? WEEKLY_POOL : DAILY_POOL).filter((c) => !c.machine || unlocked.includes(c.machine));
  return shuffle(seededRng(hash(key)), pool).slice(0, 3);
}

export interface ChallengeProgress { value: number; machines: MachineId[]; claimed: boolean }

export function applyEvent(def: ChallengeDef, p: ChallengeProgress, e: ChallengeEvent): ChallengeProgress {
  const next = { ...p, machines: p.machines.includes(e.machine) ? p.machines : [...p.machines, e.machine] };
  switch (def.metric) {
    case 'spins': next.value = p.value + 1; break;
    case 'spinsOn': if (e.machine === def.machine) next.value = p.value + 1; break;
    case 'wins': if (e.win > 0) next.value = p.value + 1; break;
    case 'bonus': if (e.bonus) next.value = p.value + 1; break;
    case 'winX': if (e.bet > 0 && e.win / e.bet >= def.target) next.value = def.target; break;
    case 'machines': next.value = next.machines.length; break;
    case 'fiveKind': if (e.fiveKind) next.value = p.value + 1; break;
    case 'lines4': if (e.fourPlus) next.value = p.value + 1; break;
  }
  next.value = Math.min(next.value, def.target);
  return next;
}
