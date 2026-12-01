import { G, resistiveForce, tractiveForce } from '../vehicles/VehicleStats';
import { brakeDecel, lateralGrip, type CarSpec } from './CarPhysics';
import { pointAt, sampleAt, type Track } from './Track';
import type { AIDifficulty } from '../types';

export interface DifficultyProfile {
  /** fraction of the physical cornering limit the AI dares to use */
  corner: number;
  /** fraction of maximum braking used */
  brake: number;
  /** throttle application / straight-line efficiency */
  power: number;
  /** average seconds between mistakes (0 = never) */
  mistakeEvery: number;
  /** how hard it defends / overtakes */
  aggression: number;
  /** lateral precision noise (m) */
  wobble: number;
}

export const DIFFICULTY: Record<AIDifficulty, DifficultyProfile> = {
  beginner: { corner: 0.68, brake: 0.66, power: 0.84, mistakeEvery: 9, aggression: 0.1, wobble: 1.2 },
  normal: { corner: 0.79, brake: 0.78, power: 0.91, mistakeEvery: 18, aggression: 0.35, wobble: 0.7 },
  advanced: { corner: 0.87, brake: 0.86, power: 0.96, mistakeEvery: 35, aggression: 0.6, wobble: 0.35 },
  expert: { corner: 0.94, brake: 0.93, power: 1.0, mistakeEvery: 0, aggression: 0.85, wobble: 0.15 },
};

export interface Obstacle {
  s: number;
  lateral: number;
  speed: number;
}

/**
 * AI driver. Moves along the track in (s, lateral) space with physically limited speed:
 * acceleration from the real engine/traction model, cornering speed from curvature and grip,
 * braking distance from the brake rating – scaled by the difficulty profile.
 */
export class AIDriver {
  /** progress including laps (may start negative behind the start line) */
  progress: number;
  lateral: number;
  speed = 0;
  x = 0;
  y = 0;
  heading = 0;
  finished = false;
  finishTime = 0;
  private laneBias: number;
  private mistakeTimer = 0;
  private nextMistake: number;
  private wobblePhase: number;

  constructor(
    public name: string,
    public spec: CarSpec,
    public diff: DifficultyProfile,
    private track: Track,
    startProgress: number,
    startLateral: number,
    private random: () => number,
  ) {
    this.progress = startProgress;
    this.lateral = startLateral;
    this.laneBias = (random() - 0.5) * 2;
    this.nextMistake = diff.mistakeEvery > 0 ? diff.mistakeEvery * (0.6 + random()) : Infinity;
    this.wobblePhase = random() * 10;
    this.updatePose();
  }

  get s(): number {
    return this.progress;
  }

  private cornerSpeed(k: number): number {
    const mu = lateralGrip(this.spec) * this.diff.corner;
    return Math.sqrt(mu / Math.max(Math.abs(k), 1e-4));
  }

  /** Highest speed that still allows braking for every corner within the look-ahead window. */
  targetSpeed(): number {
    const decel = brakeDecel(this.spec) * this.diff.brake;
    const lookahead = Math.min(220, (this.speed * this.speed) / (2 * decel) + 30);
    let v = this.spec.topSpeed;
    for (let d = 0; d <= lookahead; d += 4) {
      const k = sampleAt(this.track, this.progress + d).k;
      const vc = this.cornerSpeed(k);
      v = Math.min(v, Math.sqrt(vc * vc + 2 * decel * d));
    }
    return v;
  }

  step(dt: number, time: number, others: Obstacle[], raceActive: boolean): void {
    if (!raceActive) {
      this.updatePose();
      return;
    }
    let vTarget = this.targetSpeed();

    // mistakes: a lift or a late brake now and then
    this.nextMistake -= dt;
    if (this.nextMistake <= 0) {
      this.mistakeTimer = 0.6 + this.random() * 0.8;
      this.nextMistake = this.diff.mistakeEvery * (0.6 + this.random());
    }
    if (this.mistakeTimer > 0) {
      this.mistakeTimer -= dt;
      vTarget *= 0.72;
    }

    // traffic: stay behind or move over
    const hw = this.track.def.width / 2 - 1.6;
    let laneTarget = this.racingLine(hw) + this.laneBias;
    for (const o of others) {
      const gap = o.s - this.progress;
      if (gap > 0 && gap < 14 && Math.abs(o.lateral - this.lateral) < 2.4) {
        // try to overtake on the freer side, otherwise follow
        const dir = o.lateral > 0 ? -1 : 1;
        laneTarget = o.lateral + dir * 3.2;
        if (gap < 6 && this.speed > o.speed) vTarget = Math.min(vTarget, o.speed + this.diff.aggression * 1.5);
      }
    }
    laneTarget = Math.max(-hw, Math.min(hw, laneTarget));
    laneTarget += Math.sin(time * 0.9 + this.wobblePhase) * this.diff.wobble;
    const latRate = 2.2 + this.diff.aggression * 2;
    this.lateral += Math.max(-latRate * dt, Math.min(latRate * dt, laneTarget - this.lateral));

    // longitudinal
    const s = this.spec;
    if (this.speed < vTarget) {
      const a = (tractiveForce(this.speed, s.hp, s.torque, s.mass, s.grip, s.drivetrain) * this.diff.power * 0.94
        - resistiveForce(this.speed, s.mass, s.dragArea)) / s.mass;
      this.speed = Math.min(vTarget, this.speed + Math.max(0, a) * dt);
    } else {
      this.speed = Math.max(vTarget, this.speed - brakeDecel(s) * this.diff.brake * dt);
    }
    this.progress += this.speed * dt;
    this.updatePose();
  }

  /** Inside of upcoming corners, outside before entry. */
  private racingLine(hw: number): number {
    const kNear = sampleAt(this.track, this.progress + 6).k;
    const kFar = sampleAt(this.track, this.progress + 30).k;
    const apex = Math.sign(kNear) * Math.min(1, Math.abs(kNear) * 45) * hw * 0.6;
    const entry = -Math.sign(kFar) * Math.min(1, Math.abs(kFar) * 45) * hw * 0.45;
    return Math.abs(kNear) > Math.abs(kFar) * 0.6 ? apex : entry;
  }

  updatePose(): void {
    const p = pointAt(this.track, this.progress, this.lateral);
    this.x = p.x;
    this.y = p.y;
    this.heading = p.a;
  }

  /** Called when the player bumps into this car. */
  bump(strength: number): void {
    this.speed *= 1 - Math.min(0.25, strength * 0.02);
  }
}

/** Approximate gravitational constant re-export for scenes */
export const GRAVITY = G;
