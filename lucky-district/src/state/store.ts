import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { MachineId, SpinOutcome } from '../engine/types';
import { cryptoRng, type Rng } from '../engine/rng';
import { spin as engineSpin } from '../engine/evaluate';
import {
  digTreasure,
  featureSpin,
  isFeatureDone,
  openChest,
  pickRoyalCard,
  revealNeonTile,
  startFeature,
  startNeonGrid,
  type FeatureState,
} from '../engine/features';
import { MACHINE_MATH } from '../machines/math';
import { MACHINE_ORDER } from '../machines/themes';
import { SYMBOL_SVG } from '../art/symbols';
import { ACHIEVEMENTS, type AchievementCtx } from './achievements';
import { applyEvent, challengesFor, dayKey, weekKey, type ChallengeEvent, type ChallengeProgress } from './challenges';
import { AVATARS, BACKGROUNDS, levelInfo, SKINS, START_CREDITS, TITLES, XP_PER_BONUS, XP_PER_SPIN, isMachineUnlocked } from './progression';

export interface MachineStats { spins: number; wagered: number; won: number; wins: number; bonuses: number; biggestWin: number }
const emptyMachineStats = (): MachineStats => ({ spins: 0, wagered: 0, won: 0, wins: 0, bonuses: 0, biggestWin: 0 });

export interface Settings {
  music: boolean;
  sfx: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  reminderMin: number; // 0 = off
  reducedMotion: boolean;
}

export interface PendingFeature {
  machine: MachineId;
  feature: FeatureState;
  /** Total bet of the triggering spin (for win tiers). */
  bet: number;
}

export interface Toast { id: number; kind: 'level' | 'achievement' | 'challenge' | 'unlock' | 'info'; title: string; text?: string }

export interface SaveData {
  version: 1;
  createdAt: number;
  credits: number;
  xp: number;
  profile: { name: string; avatar: string; title: string; background: string; skins: Record<MachineId, string> };
  stats: {
    spins: number;
    wagered: number;
    won: number;
    wins: number;
    losses: number;
    biggestWin: number;
    biggestWinX: number;
    biggestWinMachine: MachineId | null;
    bonuses: number;
    fiveOfKind: number;
    playTimeMs: number;
    resets: number;
    breaksTaken: number;
    history: number[]; // credits after each round (last 200)
    perMachine: Record<MachineId, MachineStats>;
  };
  discovered: Record<string, number>; // best count achieved with the symbol
  achievements: Record<string, number>;
  challenges: { day: string; week: string; daily: Record<string, ChallengeProgress>; weekly: Record<string, ChallengeProgress> };
  settings: Settings;
  pending: PendingFeature | null;
  lineBet: Record<MachineId, number>;
  onboarded: boolean;
  seenHints: MachineId[];
}

const perMachine = <T,>(f: () => T) => Object.fromEntries(MACHINE_ORDER.map((m) => [m, f()])) as Record<MachineId, T>;

export function freshSave(): SaveData {
  return {
    version: 1,
    createdAt: Date.now(),
    credits: START_CREDITS,
    xp: 0,
    profile: {
      name: 'Gast',
      avatar: 'ace',
      title: 'newcomer',
      background: 'midnight',
      skins: Object.fromEntries(MACHINE_ORDER.map((m) => [m, `${m}-default`])) as Record<MachineId, string>,
    },
    stats: {
      spins: 0, wagered: 0, won: 0, wins: 0, losses: 0, biggestWin: 0, biggestWinX: 0, biggestWinMachine: null,
      bonuses: 0, fiveOfKind: 0, playTimeMs: 0, resets: 0, breaksTaken: 0, history: [START_CREDITS],
      perMachine: perMachine(emptyMachineStats),
    },
    discovered: {},
    achievements: {},
    challenges: { day: '', week: '', daily: {}, weekly: {} },
    settings: { music: true, sfx: true, masterVolume: 0.8, musicVolume: 0.45, sfxVolume: 0.8, reminderMin: 30, reducedMotion: false },
    pending: null,
    lineBet: perMachine(() => 1),
    onboarded: false,
    seenHints: [],
  };
}

export interface SpinResult {
  outcome: SpinOutcome;
  bet: number;
  /** Credits added to the balance by this spin (0 while a feature is pending). */
  credited: number;
}

interface Actions {
  spin(machine: MachineId, lineBet: number): SpinResult | null;
  featureSpin(): { outcome: SpinOutcome; win: number } | null;
  pickRoyal(i: number): void;
  dig(i: number): void;
  openChest(i: number): void;
  revealTile(i: number): void;
  finishFeature(): number;
  setLineBet(m: MachineId, lb: number): void;
  claimChallenge(weekly: boolean, id: string): void;
  refreshChallenges(): void;
  trainingReset(): void;
  fullReset(): void;
  equip(kind: 'avatar' | 'title' | 'background', id: string): void;
  equipSkin(m: MachineId, id: string): void;
  setName(name: string): void;
  updateSettings(s: Partial<Settings>): void;
  addPlayTime(ms: number): void;
  takeBreak(): void;
  completeOnboarding(): void;
  seeHint(m: MachineId): void;
  dismissToast(id: number): void;
}

export type GameState = SaveData & Actions & { toasts: Toast[] };

let rng: Rng = cryptoRng();
/** Test hook: swap in a seeded generator. */
export function setRng(r: Rng) { rng = r; }

let toastId = 1;

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Applies XP, checks achievements/level ups and collects toasts. */
      const progress = (draft: SaveData, toasts: Toast[], xpGain: number) => {
        const before = levelInfo(draft.xp).level;
        draft.xp += xpGain;
        // achievements may cascade (their XP can level up which unlocks level achievements)
        for (let pass = 0; pass < 3; pass++) {
          const ctx = achievementCtx(draft);
          let gained = 0;
          for (const a of ACHIEVEMENTS) {
            if (!draft.achievements[a.id] && a.check(ctx)) {
              draft.achievements[a.id] = Date.now();
              gained += a.xp;
              toasts.push({ id: toastId++, kind: 'achievement', title: a.name, text: a.description + (a.xp ? ` · +${a.xp} XP` : '') });
            }
          }
          if (!gained) break;
          draft.xp += gained;
        }
        const after = levelInfo(draft.xp).level;
        for (let l = before + 1; l <= after; l++) {
          const rewards = [
            ...MACHINE_ORDER.filter((m) => isMachineUnlocked(m, l) && !isMachineUnlocked(m, l - 1)).map((m) => `Automat: ${nameOf(m)}`),
            ...AVATARS.filter((a) => a.level === l).map((a) => `Avatar: ${a.name}`),
            ...TITLES.filter((t) => t.level === l).map((t) => `Titel: ${t.name}`),
            ...BACKGROUNDS.filter((b) => b.level === l).map((b) => `Hintergrund: ${b.name}`),
            ...SKINS.filter((s) => s.level === l && s.name !== 'Original').map((s) => `Skin: ${nameOf(s.machine)} ${s.name}`),
          ];
          toasts.push({ id: toastId++, kind: 'level', title: `Level ${l} erreicht!`, text: rewards.join(' · ') || undefined });
        }
      };

      const challengeEvent = (draft: SaveData, toasts: Toast[], e: ChallengeEvent) => {
        ensureChallenges(draft);
        for (const weekly of [false, true]) {
          const defs = challengesFor(weekly ? draft.challenges.week : draft.challenges.day, weekly, unlockedMachines(draft));
          const book = weekly ? draft.challenges.weekly : draft.challenges.daily;
          for (const d of defs) {
            const p = book[d.id] ?? { value: 0, machines: [], claimed: false };
            const n = applyEvent(d, p, e);
            if (n.value >= d.target && p.value < d.target) toasts.push({ id: toastId++, kind: 'challenge', title: 'Herausforderung geschafft', text: `${d.text} – Belohnung abholbar` });
            book[d.id] = n;
          }
        }
      };

      const mutate = (fn: (d: SaveData, toasts: Toast[]) => void) => {
        const s = get();
        const draft = structuredClone(pickSave(s));
        const toasts: Toast[] = [];
        fn(draft, toasts);
        set({ ...draft, toasts: [...s.toasts, ...toasts].slice(-6) });
      };

      return {
        ...freshSave(),
        toasts: [],

        spin(machine, lineBet) {
          const s = get();
          const m = MACHINE_MATH[machine];
          const bet = lineBet * m.lines;
          if (s.pending || s.credits < bet || !m.lineBets.includes(lineBet)) return null;
          if (!isMachineUnlocked(machine, levelInfo(s.xp).level)) return null;
          const outcome = engineSpin(m, rng, lineBet);
          let credited = 0;
          mutate((d, toasts) => {
            d.credits -= bet;
            const st = d.stats, pm = st.perMachine[machine];
            st.spins++; pm.spins++;
            st.wagered += bet; pm.wagered += bet;
            const feature = outcome.featureCount ? startFeature(m, outcome.featureCount, lineBet, rng) : outcome.randomBonus ? startNeonGrid(m, lineBet, rng) : null;
            if (feature) {
              // The base win of the triggering spin is paid immediately; the feature is paid when it ends.
              d.pending = { machine, feature, bet };
            }
            credited = outcome.baseWin;
            d.credits += credited;
            st.won += credited; pm.won += credited;
            if (outcome.baseWin > 0) { st.wins++; pm.wins++; } else if (!feature) st.losses++;
            recordBiggest(d, machine, outcome.baseWin, bet);
            st.history = [...st.history, d.credits].slice(-200);
            for (const w of outcome.lineWins) {
              if (w.count === 5) st.fiveOfKind++;
              for (const [r, row] of w.cells) {
                const sym = outcome.grid[r][row];
                d.discovered[sym] = Math.max(d.discovered[sym] ?? 0, sym === w.symbol ? w.count : 3);
              }
            }
            if (outcome.scatter && outcome.scatter.count >= 3) {
              const id = m.scatter.id;
              d.discovered[id] = Math.max(d.discovered[id] ?? 0, outcome.scatter.count);
            }
            challengeEvent(d, toasts, {
              machine,
              win: outcome.baseWin,
              bet,
              bonus: !!feature,
              fiveKind: outcome.lineWins.some((w) => w.count === 5),
              fourPlus: outcome.lineWins.some((w) => w.count >= 4),
            });
            progress(d, toasts, XP_PER_SPIN);
          });
          return { outcome, bet, credited };
        },

        featureSpin() {
          const p = get().pending;
          if (!p) return null;
          const m = MACHINE_MATH[p.machine];
          const f = p.feature;
          if (!(f.kind === 'freeSpins' || f.kind === 'galaxy' || (f.kind === 'royal' && f.phase === 'spins')) || isFeatureDone(f)) return null;
          const res = featureSpin(m, f, rng);
          mutate((d) => {
            d.pending = { ...p, feature: res.state };
            for (const w of res.outcome.lineWins) {
              if (w.count === 5) d.stats.fiveOfKind++;
              for (const [r, row] of w.cells) {
                const sym = res.outcome.grid[r][row];
                d.discovered[sym] = Math.max(d.discovered[sym] ?? 0, sym === w.symbol ? w.count : 3);
              }
            }
          });
          return { outcome: res.outcome, win: res.win };
        },

        pickRoyal(i) { const p = get().pending; if (p) mutate((d) => { d.pending = { ...p, feature: pickRoyalCard(p.feature, i) }; }); },
        dig(i) { const p = get().pending; if (p) mutate((d) => { d.pending = { ...p, feature: digTreasure(p.feature, i) }; }); },
        openChest(i) { const p = get().pending; if (p) mutate((d) => { d.pending = { ...p, feature: openChest(p.feature, i) }; }); },
        revealTile(i) { const p = get().pending; if (p) mutate((d) => { d.pending = { ...p, feature: revealNeonTile(p.feature, i) }; }); },

        finishFeature() {
          const p = get().pending;
          if (!p || !isFeatureDone(p.feature)) return 0;
          const won = p.feature.won;
          mutate((d, toasts) => {
            d.pending = null;
            d.credits += won;
            const st = d.stats, pm = st.perMachine[p.machine];
            st.won += won; pm.won += won;
            st.bonuses++; pm.bonuses++;
            if (won > 0) st.wins++;
            recordBiggest(d, p.machine, won, p.bet);
            st.history = [...st.history, d.credits].slice(-200);
            challengeEvent(d, toasts, { machine: p.machine, win: won, bet: p.bet, bonus: false, fiveKind: false, fourPlus: false });
            progress(d, toasts, XP_PER_BONUS);
          });
          return won;
        },

        setLineBet(m, lb) { if (MACHINE_MATH[m].lineBets.includes(lb)) set({ lineBet: { ...get().lineBet, [m]: lb } }); },

        refreshChallenges() { mutate((d) => ensureChallenges(d)); },

        claimChallenge(weekly, id) {
          mutate((d, toasts) => {
            ensureChallenges(d);
            const book = weekly ? d.challenges.weekly : d.challenges.daily;
            const def = challengesFor(weekly ? d.challenges.week : d.challenges.day, weekly, unlockedMachines(d)).find((c) => c.id === id);
            const p = book[id];
            if (!def || !p || p.claimed || p.value < def.target) return;
            book[id] = { ...p, claimed: true };
            progress(d, toasts, def.xp);
          });
        },

        trainingReset() {
          mutate((d) => {
            d.credits = START_CREDITS;
            d.stats.resets++;
            d.stats.history = [...d.stats.history, START_CREDITS].slice(-200);
          });
        },

        fullReset() {
          set({ ...freshSave(), onboarded: true, toasts: [] });
        },

        equip(kind, id) {
          const lvl = levelInfo(get().xp).level;
          const list = kind === 'avatar' ? AVATARS : kind === 'title' ? TITLES : BACKGROUNDS;
          const item = list.find((x) => x.id === id);
          if (!item || item.level > lvl) return;
          set({ profile: { ...get().profile, [kind]: id } });
        },
        equipSkin(m, id) {
          const skin = SKINS.find((s) => s.id === id && s.machine === m);
          if (!skin || skin.level > levelInfo(get().xp).level) return;
          set({ profile: { ...get().profile, skins: { ...get().profile.skins, [m]: id } } });
        },
        setName(name) { set({ profile: { ...get().profile, name: name.trim().slice(0, 16) || 'Gast' } }); },
        updateSettings(s) { set({ settings: { ...get().settings, ...s } }); },
        addPlayTime(ms) { const st = get().stats; set({ stats: { ...st, playTimeMs: st.playTimeMs + ms } }); },
        takeBreak() { mutate((d, t) => { d.stats.breaksTaken++; progress(d, t, 0); }); },
        completeOnboarding() { set({ onboarded: true }); },
        seeHint(m) { if (!get().seenHints.includes(m)) set({ seenHints: [...get().seenHints, m] }); },
        dismissToast(id) { set({ toasts: get().toasts.filter((t) => t.id !== id) }); },
      };
    },
    {
      name: 'lucky-district-save',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickSave(s),
      merge: (persisted, current) => {
        // Defensive merge: keeps new fields when an older save is loaded.
        const base = freshSave();
        const p = (persisted ?? {}) as Partial<SaveData>;
        return {
          ...current,
          ...base,
          ...p,
          profile: { ...base.profile, ...p.profile, skins: { ...base.profile.skins, ...p.profile?.skins } },
          stats: { ...base.stats, ...p.stats, perMachine: { ...base.stats.perMachine, ...p.stats?.perMachine } },
          settings: { ...base.settings, ...p.settings },
          lineBet: { ...base.lineBet, ...p.lineBet },
          challenges: { ...base.challenges, ...p.challenges },
        };
      },
    },
  ),
);

const SAVE_KEYS: (keyof SaveData)[] = [
  'version', 'createdAt', 'credits', 'xp', 'profile', 'stats', 'discovered', 'achievements', 'challenges', 'settings', 'pending', 'lineBet', 'onboarded', 'seenHints',
];
function pickSave(s: GameState | SaveData): SaveData {
  return Object.fromEntries(SAVE_KEYS.map((k) => [k, s[k]])) as unknown as SaveData;
}

function nameOf(m: MachineId) {
  return { golden: 'Golden Classic', neon: 'Neon City', treasure: 'Treasure Island', royal: 'Royal Palace', space: 'Space Odyssey' }[m];
}

function recordBiggest(d: SaveData, machine: MachineId, win: number, bet: number) {
  const st = d.stats;
  if (win > st.biggestWin) { st.biggestWin = win; st.biggestWinMachine = machine; }
  st.biggestWinX = Math.max(st.biggestWinX, win / bet);
  const pm = st.perMachine[machine];
  pm.biggestWin = Math.max(pm.biggestWin, win);
}

export function unlockedMachines(d: SaveData): MachineId[] {
  const lvl = levelInfo(d.xp).level;
  return MACHINE_ORDER.filter((m) => isMachineUnlocked(m, lvl));
}

function ensureChallenges(d: SaveData) {
  const day = dayKey(), week = weekKey();
  if (d.challenges.day !== day) d.challenges = { ...d.challenges, day, daily: {} };
  if (d.challenges.week !== week) d.challenges = { ...d.challenges, week, weekly: {} };
}

export const TOTAL_SYMBOLS = Object.keys(SYMBOL_SVG).length;

export function achievementCtx(d: SaveData): AchievementCtx {
  return {
    totalSpins: d.stats.spins,
    biggestWinX: d.stats.biggestWinX,
    bonuses: Object.fromEntries(MACHINE_ORDER.map((m) => [m, d.stats.perMachine[m].bonuses])) as Record<MachineId, number>,
    machinesPlayed: MACHINE_ORDER.filter((m) => d.stats.perMachine[m].spins > 0).length,
    level: levelInfo(d.xp).level,
    fiveOfKind: d.stats.fiveOfKind,
    symbolsFound: Object.keys(d.discovered).length,
    symbolsTotal: TOTAL_SYMBOLS,
    breaksTaken: d.stats.breaksTaken,
    wins: d.stats.wins,
    playTimeMin: d.stats.playTimeMs / 60000,
  };
}
