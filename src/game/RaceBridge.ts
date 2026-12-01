import type { CarInput, CarSpec } from '../racing/CarPhysics';
import type { OpponentDef } from '../racing/Opponents';
import type { RaceOutcome } from '../racing/RaceRewards';
import type { RaceEvent } from '../types';

/** Data the HUD shows; produced by the scenes every frame. */
export interface RaceHudData {
  phase: 'countdown' | 'racing' | 'finished';
  countdown: number;
  speedKmh: number;
  gear: number;
  rpm: number;
  position: number;
  total: number;
  lap: number;
  laps: number;
  time: number;
  bestLap: number;
  progress: number;
  drift?: { total: number; current: number; multiplier: number; event: string | null };
  message?: string;
  minimap?: { player: [number, number]; others: [number, number][] };
  drag?: { distance: number; covered: number; oppCovered: number; shiftLight: 'none' | 'good' | 'perfect' | 'limiter'; launchZone: [number, number]; staging: boolean; lights: number };
}

export interface ControlSource {
  read(): CarInput;
  /** returns true once per tap of the shift button (drag) */
  consumeShift(): boolean;
}

export interface HudSink {
  update(data: RaceHudData): void;
  flash(text: string, kind?: 'good' | 'bad' | 'info'): void;
}

export interface AudioSink {
  engine(rpm: number, throttle: number, speed: number): void;
  tires(slip: number): void;
  sfx(name: 'countdown' | 'go' | 'shift' | 'wall' | 'win' | 'lose' | 'perfect' | 'start'): void;
  stopEngine(): void;
}

export interface RaceCar {
  spec: CarSpec;
  /** top-down sprite (circuit races) */
  sprite: HTMLCanvasElement;
  /** rasterised side view (drag races) */
  side: HTMLCanvasElement;
  name: string;
}

export interface RaceSceneData {
  event: RaceEvent;
  player: RaceCar;
  opponents: (RaceCar & { def: OpponentDef })[];
  seed: number;
  quality: 'high' | 'low';
  units: 'kmh' | 'mph';
  controls: ControlSource;
  hud: HudSink;
  audio: AudioSink;
  autoShift?: boolean;
  onFinish: (outcome: RaceOutcome) => void;
}
