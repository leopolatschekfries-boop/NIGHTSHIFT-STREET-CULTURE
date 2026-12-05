import { create } from 'zustand';
import type { MachineId } from '../engine/types';

export type Screen =
  | { name: 'lobby' }
  | { name: 'machine'; id: MachineId }
  | { name: 'challenges' }
  | { name: 'collection' }
  | { name: 'stats' }
  | { name: 'settings' };

interface UiState {
  screen: Screen;
  paused: boolean;
  tutorialOpen: boolean;
  sessionStart: number;
  sessionSpins: number;
  sessionNet: number;
  go(s: Screen): void;
  setPaused(p: boolean): void;
  setTutorial(o: boolean): void;
  trackRound(net: number): void;
}

export const useUi = create<UiState>((set, get) => ({
  screen: { name: 'lobby' },
  paused: false,
  tutorialOpen: false,
  sessionStart: Date.now(),
  sessionSpins: 0,
  sessionNet: 0,
  go: (screen) => set({ screen }),
  setPaused: (paused) => set({ paused }),
  setTutorial: (tutorialOpen) => set({ tutorialOpen }),
  trackRound: (net) => set({ sessionSpins: get().sessionSpins + 1, sessionNet: get().sessionNet + net }),
}));
