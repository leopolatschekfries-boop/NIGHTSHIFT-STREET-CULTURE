import { Rng } from '../core/rng';
import { CarBody, type CarInput, type CarSpec, specFrom, NO_INPUT, lateralGrip, brakeDecel } from './CarPhysics';
import { AIDriver, DIFFICULTY, type Obstacle } from './RaceAI';
import { locate, pointAt, sampleAt, type Track } from './Track';
import type { OpponentDef } from './Opponents';
import type { RaceOutcome } from './RaceRewards';
import { getModel } from '../data/vehicles';
import type { RaceEvent } from '../types';

export type RacePhase = 'countdown' | 'racing' | 'finished';

/* ------------------------------ DRIFT ------------------------------ */

export class DriftScorer {
  total = 0;
  current = 0;
  combo = 0;
  multiplier = 1;
  private grace = 0;
  lastEvent: { text: string; at: number } | null = null;

  update(dt: number, body: CarBody, time: number): void {
    const speedKmh = body.speed * 3.6;
    if (body.drifting && speedKmh > 30) {
      this.grace = 0.8;
      this.combo += dt;
      this.multiplier = 1 + Math.min(4, Math.floor(this.combo / 1.6));
      const angle = Math.min(60, Math.abs(body.slip) * (180 / Math.PI));
      this.current += angle * speedKmh * dt * 0.2 * this.multiplier;
    } else if (this.current > 0) {
      this.grace -= dt;
      if (this.grace <= 0) this.bank(time);
    }
  }

  bank(time: number): void {
    if (this.current > 0) {
      const pts = Math.round(this.current);
      this.total += pts;
      this.lastEvent = { text: `+${pts.toLocaleString('de-DE')}`, at: time };
    }
    this.current = 0;
    this.combo = 0;
    this.multiplier = 1;
  }

  fail(time: number): void {
    if (this.current > 0) this.lastEvent = { text: 'DRIFT FAILED', at: time };
    this.current = 0;
    this.combo = 0;
    this.multiplier = 1;
  }
}

/* ------------------------------ MANAGER ------------------------------ */

export interface Standing {
  name: string;
  isPlayer: boolean;
  progress: number;
  finished: boolean;
  finishTime: number;
}

export interface PlayerSetup {
  name: string;
  spec: CarSpec;
}

const COUNTDOWN = 3;

/**
 * Pure race simulation. The Phaser scene feeds input and renders the state;
 * tests can run complete races headlessly.
 */
export class RaceManager {
  phase: RacePhase = 'countdown';
  countdown = COUNTDOWN;
  time = 0;
  player: CarBody;
  playerProgress: number;
  playerFinished = false;
  playerFinishTime = 0;
  ai: AIDriver[] = [];
  drift: DriftScorer | null;
  lapTimes: number[] = [];
  lap = 1;
  bestLap = 0;
  wallHits = 0;
  lastWallHit = -10;
  lastImpact = 0;
  finalPosition = 0;
  readonly laps: number;
  readonly solo: boolean;
  readonly timeLimit: number;
  private hint = -1;
  private lastS: number;
  private lapStart = 0;
  private rng: Rng;

  constructor(public event: RaceEvent, public track: Track, setup: PlayerSetup, opponents: OpponentDef[], seed: number) {
    this.rng = new Rng(seed);
    this.solo = event.mode === 'drift' || event.mode === 'timeattack';
    this.laps = track.def.closed ? event.laps ?? 1 : 1;
    this.drift = event.mode === 'drift' ? new DriftScorer() : null;
    const random = () => this.rng.next();
    this.player = new CarBody(setup.spec, random);

    const racers = this.solo ? 0 : opponents.length;
    const startBase = track.def.closed ? -6 : 10 + Math.ceil((racers + 1) / 2) * 9;
    const slot = (i: number) => ({ s: startBase - Math.floor(i / 2) * 9, lat: (i % 2 === 0 ? -1 : 1) * Math.min(3, track.def.width / 4) });

    // player starts at the back of the grid
    const ps = slot(racers);
    const pp = pointAt(track, ps.s, this.solo ? 0 : ps.lat);
    this.player.place(pp.x, pp.y, pp.a);
    this.playerProgress = ps.s;
    this.lastS = locate(track, pp.x, pp.y).s;

    if (!this.solo) {
      opponents.forEach((o, i) => {
        const model = getModel(o.modelId);
        const sl = slot(i);
        this.ai.push(new AIDriver(o.name, specFrom(model, o.stats), DIFFICULTY[event.difficulty], track, sl.s, sl.lat, random));
      });
    }
    const avgSpeed = 9;
    this.timeLimit = (track.length * this.laps) / avgSpeed + 90;
  }

  get finishProgress(): number {
    return this.track.def.closed ? this.track.length * this.laps : this.track.length - 8;
  }

  step(dt: number, input: CarInput): void {
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      for (const a of this.ai) a.step(dt, 0, [], false);
      if (this.countdown <= 0) {
        this.phase = 'racing';
        this.countdown = 0;
      }
      return;
    }
    this.time += dt;
    const playerInput = this.playerFinished ? { ...NO_INPUT, brake: 0.4 } : input;
    this.player.step(dt, playerInput);
    this.handleWalls();
    this.updatePlayerProgress();
    this.drift?.update(dt, this.player, this.time);
    this.stepAI(dt);
    this.handleCarContacts();

    if (!this.playerFinished && this.playerProgress >= this.finishProgress) this.finish();
    if (!this.playerFinished && this.time > this.timeLimit) this.finish(true);
  }

  private stepAI(dt: number): void {
    const pPos = { s: this.playerProgress, lateral: locate(this.track, this.player.x, this.player.y, this.hint).lateral, speed: this.player.speed };
    for (const a of this.ai) {
      const others: Obstacle[] = [pPos];
      for (const b of this.ai) if (b !== a) others.push({ s: b.progress, lateral: b.lateral, speed: b.speed });
      a.step(dt, this.time, others, true);
      if (!a.finished && a.progress >= this.finishProgress) {
        a.finished = true;
        a.finishTime = this.time;
      }
      if (a.finished) a.speed *= 1 - Math.min(1, dt * 0.6);
    }
  }

  private updatePlayerProgress(): void {
    const pos = locate(this.track, this.player.x, this.player.y, this.hint);
    this.hint = pos.index;
    let ds = pos.s - this.lastS;
    if (this.track.def.closed) {
      if (ds > this.track.length / 2) ds -= this.track.length;
      if (ds < -this.track.length / 2) ds += this.track.length;
    }
    this.lastS = pos.s;
    this.playerProgress += ds;
    if (this.track.def.closed && !this.playerFinished) {
      const lapNow = Math.floor(Math.max(0, this.playerProgress) / this.track.length) + 1;
      if (lapNow > this.lap && this.playerProgress > 0) {
        const lt = this.time - this.lapStart;
        this.lapTimes.push(lt);
        if (!this.bestLap || lt < this.bestLap) this.bestLap = lt;
        this.lapStart = this.time;
        this.lap = Math.min(lapNow, this.laps);
      }
    }
  }

  private handleWalls(): void {
    const pos = locate(this.track, this.player.x, this.player.y, this.hint);
    const half = this.track.def.width / 2 - this.player.spec.width * 0.5;
    if (Math.abs(pos.lateral) > half) {
      const smp = sampleAt(this.track, pos.s);
      const side = Math.sign(pos.lateral);
      // inward normal points back towards the centre line
      const nx = Math.sin(smp.a) * side;
      const ny = -Math.cos(smp.a) * side;
      const impact = this.player.hitWall(nx, ny, Math.abs(pos.lateral) - half);
      if (impact > 2 && this.time - this.lastWallHit > 0.6) {
        this.wallHits++;
        this.lastWallHit = this.time;
        this.lastImpact = impact;
        this.drift?.fail(this.time);
      }
    }
    if (!this.track.def.closed && pos.s <= 0.5 && this.player.forwardSpeed < 0) {
      // invisible barrier behind the start of point-to-point tracks
      this.player.vx *= 0.5;
      this.player.vy *= 0.5;
    }
  }

  private handleCarContacts(): void {
    const p = this.player;
    for (const a of this.ai) {
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = (p.spec.length + a.spec.length) * 0.32;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        const impact = p.hitWall(nx, ny, (min - d) * 0.6);
        a.lateral -= (nx * -Math.sin(a.heading) + ny * Math.cos(a.heading)) * (min - d) * 0.4;
        a.bump(impact);
        this.drift?.fail(this.time);
      }
    }
  }

  private finish(timeout = false): void {
    this.playerFinished = true;
    this.playerFinishTime = timeout ? this.timeLimit : this.time;
    if (this.track.def.closed && this.lapTimes.length < this.laps && !timeout) {
      const lt = this.time - this.lapStart;
      this.lapTimes.push(lt);
      if (!this.bestLap || lt < this.bestLap) this.bestLap = lt;
    }
    this.drift?.bank(this.time);
    const ahead = this.ai.filter((a) => a.finished || a.progress > this.playerProgress).length;
    this.finalPosition = timeout ? this.ai.length + 1 : ahead + 1;
    this.phase = 'finished';
  }

  standings(): Standing[] {
    const list: Standing[] = [
      { name: 'Du', isPlayer: true, progress: this.playerProgress, finished: this.playerFinished, finishTime: this.playerFinishTime },
      ...this.ai.map((a) => ({ name: a.name, isPlayer: false, progress: a.progress, finished: a.finished, finishTime: a.finishTime })),
    ];
    return list.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  currentPosition(): number {
    if (this.playerFinished) return this.finalPosition;
    return this.standings().findIndex((s) => s.isPlayer) + 1;
  }

  outcome(): RaceOutcome {
    return {
      position: this.finalPosition || this.currentPosition(),
      totalRacers: this.ai.length + 1,
      time: this.playerFinishTime,
      bestLap: this.bestLap || undefined,
      driftScore: this.drift ? Math.round(this.drift.total) : undefined,
      wallHits: this.wallHits,
      distanceM: this.player.distance,
    };
  }
}

/* ------------------------------ AUTOPILOT ------------------------------ */

/**
 * Simple driver for the player car, used by automated tests (and for balancing time targets).
 * `skill` 0..1 scales how close to the grip limit it corners.
 */
export function autopilot(m: RaceManager, skill = 0.85): CarInput {
  const body = m.player;
  const track = m.track;
  const pos = locate(track, body.x, body.y);
  const ahead = sampleAt(track, pos.s + 6 + body.speed * 0.35);
  const target = pointAt(track, ahead.s, 0);
  const desired = Math.atan2(target.y - body.y, target.x - body.x);
  let err = desired - body.heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, err * 2.6));
  let vMax = body.spec.topSpeed;
  const mu = lateralGrip(body.spec) * skill;
  const decel = brakeDecel(body.spec) * skill;
  for (let d = 0; d < 160; d += 5) {
    const k = Math.abs(sampleAt(track, pos.s + d).k);
    const vc = Math.sqrt(mu / Math.max(k, 1e-4));
    vMax = Math.min(vMax, Math.sqrt(vc * vc + 2 * decel * d));
  }
  const v = body.speed;
  return { throttle: v < vMax ? 1 : 0, brake: v > vMax + 1.5 ? 1 : 0, steer, handbrake: false };
}
