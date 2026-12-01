import { Rng } from '../core/rng';
import { resistiveForce, shiftSpeeds, tractiveForce } from '../vehicles/VehicleStats';
import type { CarSpec } from './CarPhysics';
import type { RaceOutcome } from './RaceRewards';
import type { AIDifficulty } from '../types';

export type ShiftQuality = 'perfect' | 'good' | 'early' | 'late';

export const LAUNCH_WINDOW = { min: 0.55, max: 0.75 };
export const SHIFT_WINDOW = { perfect: [0.88, 0.97] as const, good: 0.76 };

export class DragCar {
  x = 0;
  v = 0;
  gear = 1;
  rpm = 0.15;
  shiftTimer = 0;
  launched = false;
  finished = false;
  finishTime = 0;
  trapSpeed = 0;
  /** remaining seconds of reduced traction (wheelspin) or bogging */
  launchPenalty = 0;
  launchFactor = 1;
  perfectLaunch = false;
  limiterTime = 0;
  lastShift: { quality: ShiftQuality; at: number } | null = null;
  readonly gearTops: number[];

  constructor(public spec: CarSpec) {
    const shifts = shiftSpeeds(spec.topSpeed, spec.gears);
    this.gearTops = [...shifts, spec.topSpeed * 1.06];
  }

  gearTop(g = this.gear): number {
    return this.gearTops[Math.min(g, this.gearTops.length) - 1];
  }

  /** Torque curve: weak at low rpm, strong in the mid/upper range. */
  static torqueCurve(rpm: number): number {
    return 0.45 + 0.55 * Math.min(1, rpm / 0.7);
  }

  launch(rpmAtGreen: number): void {
    this.launched = true;
    if (rpmAtGreen >= LAUNCH_WINDOW.min && rpmAtGreen <= LAUNCH_WINDOW.max) {
      this.perfectLaunch = true;
      this.launchFactor = 1;
      this.launchPenalty = 0;
    } else if (rpmAtGreen > LAUNCH_WINDOW.max) {
      // wheelspin – worse the higher the revs
      this.launchFactor = 0.62;
      this.launchPenalty = 0.6 + (rpmAtGreen - LAUNCH_WINDOW.max) * 3;
    } else {
      // bog
      this.launchFactor = 0.5;
      this.launchPenalty = 0.5 + (LAUNCH_WINDOW.min - rpmAtGreen) * 2.5;
    }
  }

  shift(time: number): ShiftQuality | null {
    if (!this.launched || this.finished || this.shiftTimer > 0 || this.gear >= this.gearTops.length) return null;
    const r = this.rpm;
    let quality: ShiftQuality;
    let factor: number;
    if (this.limiterTime > 0.25) { quality = 'late'; factor = 1.1; }
    else if (r >= SHIFT_WINDOW.perfect[0] && r <= SHIFT_WINDOW.perfect[1]) { quality = 'perfect'; factor = 0.55; }
    else if (r >= SHIFT_WINDOW.good) { quality = 'good'; factor = 0.9; }
    else { quality = 'early'; factor = 1.25; }
    this.gear++;
    this.shiftTimer = this.spec.shiftTime * factor;
    this.limiterTime = 0;
    this.lastShift = { quality, at: time };
    return quality;
  }

  step(dt: number, throttle: number, distance: number, time: number): void {
    if (this.finished) {
      this.v = Math.max(0, this.v - 6 * dt);
      this.x += this.v * dt;
      return;
    }
    const s = this.spec;
    this.rpm = Math.max(0.12, Math.min(1, this.v / this.gearTop()));
    if (this.v < 2 && throttle > 0) this.rpm = Math.max(this.rpm, 0.45); // clutch slip at launch
    let force = 0;
    if (this.shiftTimer > 0) {
      this.shiftTimer -= dt;
    } else if (throttle > 0 && this.launched) {
      if (this.rpm >= 0.995) {
        this.limiterTime += dt;
      } else {
        force = throttle * tractiveForce(this.v, s.hp, s.torque, s.mass, s.grip, s.drivetrain) * DragCar.torqueCurve(this.rpm);
      }
    }
    if (this.launchPenalty > 0) {
      this.launchPenalty -= dt;
      force *= this.launchFactor;
    }
    const a = (force - resistiveForce(this.v, s.mass, s.dragArea)) / s.mass;
    this.v = Math.max(0, this.v + a * dt);
    this.x += this.v * dt;
    if (this.x >= distance) {
      this.finished = true;
      this.finishTime = time;
      this.trapSpeed = this.v * 3.6;
    }
  }
}

const AI_PROFILE: Record<AIDifficulty, { reaction: [number, number]; launch: [number, number]; shift: [number, number] }> = {
  beginner: { reaction: [0.35, 0.6], launch: [0.35, 0.95], shift: [0.7, 0.9] },
  normal: { reaction: [0.22, 0.38], launch: [0.45, 0.85], shift: [0.8, 0.95] },
  advanced: { reaction: [0.15, 0.26], launch: [0.52, 0.78], shift: [0.86, 0.96] },
  expert: { reaction: [0.1, 0.17], launch: [0.56, 0.74], shift: [0.89, 0.96] },
};

export type DragPhase = 'staging' | 'racing' | 'finished';

/** Complete drag race: countdown lights, player and AI car, results. */
export class DragRace {
  phase: DragPhase = 'staging';
  /** seconds until green */
  lights = 3;
  time = 0;
  player: DragCar;
  opponent: DragCar;
  /** player rpm while staging (revving at the line) */
  stagingRpm = 0.15;
  autoShift = false;
  private rng: Rng;
  private aiReaction: number;
  private aiLaunchRpm: number;
  private aiShiftAt: number;

  constructor(public distance: number, playerSpec: CarSpec, opponentSpec: CarSpec, difficulty: AIDifficulty, seed: number) {
    this.rng = new Rng(seed);
    this.player = new DragCar(playerSpec);
    this.opponent = new DragCar(opponentSpec);
    const p = AI_PROFILE[difficulty];
    this.aiReaction = this.rng.range(...p.reaction);
    this.aiLaunchRpm = this.rng.range(...p.launch);
    this.aiShiftAt = this.rng.range(...p.shift);
  }

  step(dt: number, gas: boolean): void {
    if (this.phase === 'staging') {
      // revving at the line: rpm rises while holding gas, falls otherwise, bounces at the limiter
      const target = gas ? 1 : 0.15;
      this.stagingRpm += (target - this.stagingRpm) * Math.min(1, dt * (gas ? 1.6 : 3));
      if (this.stagingRpm > 0.97) this.stagingRpm = 0.9;
      this.player.rpm = this.stagingRpm;
      this.lights -= dt;
      if (this.lights <= 0) {
        this.phase = 'racing';
        this.time = 0;
        if (gas) this.player.launch(this.stagingRpm);
      }
      return;
    }
    if (this.phase === 'finished') {
      this.time += dt;
      this.player.step(dt, 0, this.distance, this.time);
      this.opponent.step(dt, 0, this.distance, this.time);
      return;
    }
    this.time += dt;
    // late reaction: the player launches on first throttle after green (with idle-ish revs)
    if (!this.player.launched && gas) this.player.launch(0.6 - Math.min(0.3, this.time));
    if (this.autoShift && this.player.rpm >= 0.9) this.player.shift(this.time);
    this.player.step(dt, gas ? 1 : 0, this.distance, this.time);

    if (!this.opponent.launched && this.time >= this.aiReaction) this.opponent.launch(this.aiLaunchRpm);
    if (this.opponent.launched && this.opponent.rpm >= this.aiShiftAt) {
      this.opponent.shift(this.time);
      this.aiShiftAt = Math.min(0.98, Math.max(0.7, this.aiShiftAt + this.rng.range(-0.03, 0.03)));
    }
    this.opponent.step(dt, this.opponent.launched ? 1 : 0, this.distance, this.time);

    if (this.player.finished) {
      // simulate the opponent to the line so the result is final
      let guard = 0;
      while (!this.opponent.finished && guard++ < 60 * 60) {
        this.time += 1 / 120;
        if (this.opponent.rpm >= this.aiShiftAt) this.opponent.shift(this.time);
        this.opponent.step(1 / 120, 1, this.distance, this.time);
      }
      this.time = this.player.finishTime;
      this.phase = 'finished';
    } else if (this.time > 90) {
      this.phase = 'finished';
    }
  }

  playerShift(): ShiftQuality | null {
    return this.player.shift(this.time);
  }

  outcome(): RaceOutcome {
    const won = this.player.finished && (!this.opponent.finished || this.player.finishTime <= this.opponent.finishTime);
    return {
      position: won ? 1 : 2,
      totalRacers: 2,
      time: this.player.finished ? this.player.finishTime : 90,
      wallHits: 0,
      distanceM: this.distance,
      perfectLaunch: this.player.perfectLaunch,
    };
  }
}
