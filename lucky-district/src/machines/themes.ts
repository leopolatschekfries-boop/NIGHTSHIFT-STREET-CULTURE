import type { MachineId } from '../engine/types';

export interface MachineTheme {
  id: MachineId;
  name: string;
  tagline: string;
  description: string;
  unlockLevel: number;
  /** Main accent colours. */
  accent: string;
  accent2: string;
  /** CSS background for the machine screen. */
  background: string;
  /** Reel window background. */
  reelBg: string;
  /** Frame gradient. */
  frame: string;
  titleFont: 'cinzel' | 'orbitron' | 'outfit';
  bonusName: string;
  bonusShort: string;
  /** Musical scale (MIDI note numbers) for the background loop. */
  scale: number[];
  tempo: number;
  /** Synth character for this machine. */
  timbre: 'bell' | 'saw' | 'pluck' | 'organ' | 'pad';
}

export const THEMES: Record<MachineId, MachineTheme> = {
  golden: {
    id: 'golden',
    name: 'Golden Classic',
    tagline: 'Der zeitlose Casino-Klassiker',
    description: 'Kirschen, Glocken und glänzende Siebenen. 3 Sterne starten Freispiele mit dreifachem Gewinn.',
    unlockLevel: 1,
    accent: '#f5c84c',
    accent2: '#d40f1e',
    background:
      'radial-gradient(120% 80% at 50% 0%, #3a2405 0%, #120a02 45%, #050302 100%)',
    reelBg: 'linear-gradient(180deg,#1b1206 0%,#2a1c08 50%,#1b1206 100%)',
    frame: 'linear-gradient(145deg,#fff1b0,#d9a531 25%,#7a4f0b 50%,#f5c84c 75%,#8a5a10)',
    titleFont: 'cinzel',
    bonusName: 'Goldene Freispiele',
    bonusShort: 'Freispiele ×3',
    scale: [60, 62, 64, 67, 69, 72],
    tempo: 92,
    timbre: 'bell',
  },
  neon: {
    id: 'neon',
    name: 'Neon City',
    tagline: 'Cyberpunk nach Mitternacht',
    description: 'Neon-Wilds expandieren über die ganze Walze. Jeder Spin kann zufällig das Neon-Grid-Bonusspiel starten.',
    unlockLevel: 3,
    accent: '#ff2fd6',
    accent2: '#2ef2ff',
    background:
      'radial-gradient(90% 60% at 20% 0%, #3b0a5e 0%, transparent 60%), radial-gradient(90% 60% at 90% 100%, #062f4a 0%, transparent 60%), #05020c',
    reelBg: 'linear-gradient(180deg,#0b0418 0%,#140829 50%,#0b0418 100%)',
    frame: 'linear-gradient(145deg,#ff2fd6,#8a5bff 40%,#2ef2ff 70%,#ff2fd6)',
    titleFont: 'orbitron',
    bonusName: 'Neon Grid',
    bonusShort: 'Zufalls-Bonus',
    scale: [57, 60, 62, 64, 67, 69],
    tempo: 112,
    timbre: 'saw',
  },
  treasure: {
    id: 'treasure',
    name: 'Treasure Island',
    tagline: 'Gold, Karten und Kanonendonner',
    description: '3 Schatztruhen öffnen die Schatzkarte: grabe nach Gold und wähle am Ende eine von drei Truhen.',
    unlockLevel: 5,
    accent: '#2fd1a0',
    accent2: '#f5c84c',
    background:
      'radial-gradient(100% 70% at 50% 0%, #0c4a4f 0%, #052326 50%, #020c0d 100%)',
    reelBg: 'linear-gradient(180deg,#1d140a 0%,#2c1f10 50%,#1d140a 100%)',
    frame: 'linear-gradient(145deg,#c8a165,#6b4423 30%,#3b220e 55%,#a87a3d 80%,#5c3a19)',
    titleFont: 'cinzel',
    bonusName: 'Schatzsuche',
    bonusShort: 'Schatzkarte',
    scale: [62, 64, 65, 67, 69, 72],
    tempo: 100,
    timbre: 'pluck',
  },
  royal: {
    id: 'royal',
    name: 'Royal Palace',
    tagline: 'Luxus in Schwarz, Gold und Rubinrot',
    description: 'Die Krone ist Wild und verdoppelt jeden Gewinn. 3 Royal 7 öffnen den Thronsaal mit Multiplikator-Freispielen.',
    unlockLevel: 8,
    accent: '#d9a531',
    accent2: '#b0001e',
    background:
      'radial-gradient(100% 70% at 50% 0%, #3d0610 0%, #16030a 50%, #060104 100%)',
    reelBg: 'linear-gradient(180deg,#12040a 0%,#1f0710 50%,#12040a 100%)',
    frame: 'linear-gradient(145deg,#fff1b0,#b0001e 20%,#d9a531 45%,#3d0610 70%,#f5c84c)',
    titleFont: 'cinzel',
    bonusName: 'Royal-Bonus',
    bonusShort: 'Multiplikator',
    scale: [57, 59, 60, 64, 65, 69],
    tempo: 84,
    timbre: 'organ',
  },
  space: {
    id: 'space',
    name: 'Space Odyssey',
    tagline: 'Eine Reise ans Ende der Galaxie',
    description: '3 Galaxien starten den Galaxy-Bonus: Freispiele, in denen jeder Planet gesammelt und ausgezahlt wird.',
    unlockLevel: 12,
    accent: '#5ec8ff',
    accent2: '#c78bff',
    background:
      'radial-gradient(70% 50% at 80% 10%, #2a1660 0%, transparent 60%), radial-gradient(60% 40% at 10% 90%, #08345a 0%, transparent 60%), #02030a',
    reelBg: 'linear-gradient(180deg,#030616 0%,#0a1030 50%,#030616 100%)',
    frame: 'linear-gradient(145deg,#c9d6ff,#5ec8ff 30%,#2a1660 55%,#c78bff 80%,#e9eeff)',
    titleFont: 'orbitron',
    bonusName: 'Galaxy-Bonus',
    bonusShort: 'Planeten sammeln',
    scale: [55, 58, 60, 62, 65, 67],
    tempo: 76,
    timbre: 'pad',
  },
};

export const MACHINE_ORDER: MachineId[] = ['golden', 'neon', 'treasure', 'royal', 'space'];
