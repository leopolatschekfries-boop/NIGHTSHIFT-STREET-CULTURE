import { G, resistiveForce, shiftSpeeds, tractiveForce } from '../vehicles/VehicleStats';
import type { Drivetrain, VehicleModel, VehicleStats } from '../types';

/** Everything the physics needs to know about a car, derived from VehicleStats. */
export interface CarSpec {
  mass: number;
  hp: number;
  torque: number;
  grip: number;
  drivetrain: Drivetrain;
  dragArea: number;
  braking: number;
  handling: number;
  shiftTime: number;
  gears: number;
  topSpeed: number; // m/s
  wheelbase: number;
  length: number;
  width: number;
  reliability: number;
  powerToWeight: number;
}

export function specFrom(model: VehicleModel, stats: VehicleStats): CarSpec {
  return {
    mass: stats.weight,
    hp: stats.hp,
    torque: stats.torque,
    grip: stats.grip,
    drivetrain: model.drivetrain,
    dragArea: model.dragArea,
    braking: stats.braking,
    handling: stats.handling,
    shiftTime: stats.shiftTime,
    gears: model.gears,
    topSpeed: stats.topSpeed / 3.6,
    wheelbase: model.body.length * (model.body.rearAxle - model.body.frontAxle),
    length: model.body.length,
    width: model.body.width,
    reliability: stats.reliability,
    powerToWeight: stats.powerToWeight,
  };
}

export interface CarInput {
  throttle: number;
  brake: number;
  steer: number; // -1 left .. 1 right
  handbrake: boolean;
}

export const NO_INPUT: CarInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/** Lateral grip in m/s² – shared by player physics and AI so both obey the same limits. */
export function lateralGrip(spec: CarSpec): number {
  return spec.grip * G * (1.0 + (spec.handling / 100) * 0.35);
}

export function brakeDecel(spec: CarSpec): number {
  return G * (0.85 + (spec.braking / 100) * 0.5) * Math.min(spec.grip, 1.3);
}

/**
 * Arcade "bicycle" car model. Units: metres, seconds, radians. Heading 0 = +x, y grows downwards.
 * Different cars feel different because grip, power, weight, drivetrain and handling all feed in:
 * FWD cars understeer, RWD cars can be steered with the throttle, AWD is stable,
 * heavy cars brake later and turn in slower.
 */
export class CarBody {
  x = 0;
  y = 0;
  heading = 0;
  vx = 0;
  vy = 0;
  yawRate = 0;
  steerAngle = 0;
  gear = 1;
  shiftTimer = 0;
  rpm = 0.2;
  slip = 0;
  drifting = false;
  sliding = false;
  misfire = 0;
  distance = 0;
  private shifts: number[];
  private misfireRoll = 0;

  constructor(public spec: CarSpec, private random: () => number = Math.random) {
    this.shifts = shiftSpeeds(spec.topSpeed, spec.gears);
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vy);
  }

  get forwardSpeed(): number {
    return this.vx * Math.cos(this.heading) + this.vy * Math.sin(this.heading);
  }

  place(x: number, y: number, heading: number): void {
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.vx = this.vy = this.yawRate = 0;
  }

  step(dt: number, input: CarInput): void {
    const spec = this.spec;
    const fx = Math.cos(this.heading);
    const fy = Math.sin(this.heading);
    const rx = -fy;
    const ry = fx;
    let vF = this.vx * fx + this.vy * fy;
    let vR = this.vx * rx + this.vy * ry;
    const speed = Math.abs(vF);

    /* ----- gearbox (automatic, shift time matters) ----- */
    const gearTop = (g: number) => (g <= this.shifts.length ? this.shifts[g - 1] : spec.topSpeed * 1.06);
    if (this.gear <= this.shifts.length && vF > gearTop(this.gear)) {
      this.gear++;
      this.shiftTimer = spec.shiftTime;
    } else if (this.gear > 1 && vF < gearTop(this.gear - 1) * 0.82) {
      this.gear--;
    }
    this.shiftTimer = Math.max(0, this.shiftTimer - dt);
    const lower = this.gear > 1 ? gearTop(this.gear - 1) * 0.55 : 0;
    this.rpm = Math.max(0.15, Math.min(1, (Math.max(0, vF) - lower) / Math.max(1, gearTop(this.gear) - lower) * 0.75 + 0.25 + (input.throttle > 0 && speed < 1 ? 0.2 : 0)));

    /* ----- reliability: worn / over-tuned engines may misfire ----- */
    this.misfire = Math.max(0, this.misfire - dt);
    this.misfireRoll += dt;
    if (this.misfireRoll >= 1) {
      this.misfireRoll = 0;
      const chance = Math.max(0, (70 - spec.reliability) / 70) * 0.06;
      if (input.throttle > 0.5 && this.random() < chance) this.misfire = 0.6;
    }

    /* ----- longitudinal ----- */
    let drive = 0;
    if (input.throttle > 0 && this.shiftTimer <= 0) {
      drive = input.throttle * tractiveForce(Math.max(0, vF), spec.hp, spec.torque, spec.mass, spec.grip, spec.drivetrain);
      if (this.misfire > 0) drive *= 0.45;
    }
    let aF = drive / spec.mass;
    const resist = resistiveForce(speed, spec.mass, spec.dragArea) / spec.mass;
    aF -= Math.sign(vF) * resist;
    if (input.brake > 0) {
      if (vF > 0.5) aF -= input.brake * brakeDecel(spec);
      else if (vF > -9) aF -= input.brake * 0.3 * tractiveForce(Math.abs(vF), spec.hp, spec.torque, spec.mass, spec.grip, spec.drivetrain) / spec.mass;
    }
    if (input.handbrake && Math.abs(vF) > 0.5) aF -= Math.sign(vF) * G * 0.35;
    const newVF = vF + aF * dt;
    // braking must not reverse the direction within one step
    vF = input.brake > 0 && vF > 0.5 && newVF < 0 ? 0 : newVF;
    if (input.throttle === 0 && input.brake === 0 && Math.abs(vF) < 0.3) vF = 0;

    /* ----- steering & yaw ----- */
    const maxSteer = (0.42 + (spec.handling / 100) * 0.14) / (1 + speed / 16);
    const targetSteer = input.steer * maxSteer;
    const steerRate = 2.0 + spec.handling / 50;
    this.steerAngle += Math.max(-steerRate * dt, Math.min(steerRate * dt, targetSteer - this.steerAngle));

    const latGrip = lateralGrip(spec);
    const powerOversteer = spec.drivetrain === 'RWD' && input.throttle > 0.7 && Math.abs(this.steerAngle) > 0.08
      && speed > 9 && spec.powerToWeight > 85;
    this.sliding = input.handbrake && speed > 6 ? true : powerOversteer || (this.sliding && Math.abs(this.slip) > 0.15 && input.throttle > 0.4);

    let yawTarget = (vF * Math.tan(this.steerAngle)) / spec.wheelbase;
    const yawLimit = (latGrip / Math.max(speed, 3)) * (this.sliding ? 1.9 : 1);
    if (spec.drivetrain === 'FWD' && input.throttle > 0.6) yawTarget *= 0.9; // power understeer
    yawTarget = Math.max(-yawLimit, Math.min(yawLimit, yawTarget));
    if (input.handbrake && speed > 6) yawTarget *= 1.35;
    const response = Math.min(1, dt * (4 + spec.handling / 12));
    this.yawRate += (yawTarget - this.yawRate) * response;

    /* ----- lateral tyre forces ----- */
    let gripFactor = 1;
    if (input.handbrake) gripFactor = 0.38;
    else if (this.sliding) gripFactor = spec.drivetrain === 'RWD' ? 0.55 : 0.75;
    const maxLat = latGrip * gripFactor * dt;
    const dv = Math.max(-maxLat, Math.min(maxLat, -vR));
    vR += dv;
    // sliding costs speed
    this.slip = speed > 2 ? Math.atan2(vR, Math.abs(vF)) : 0;
    vF *= 1 - Math.min(0.5, Math.abs(this.slip) * 0.35) * dt;
    this.drifting = speed > 9 && Math.abs(this.slip) > 0.22;

    this.vx = fx * vF + rx * vR;
    this.vy = fy * vF + ry * vR;
    this.heading += this.yawRate * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.distance += Math.hypot(this.vx, this.vy) * dt;
  }

  /** Bounce off a wall whose inward normal is (nx, ny). */
  hitWall(nx: number, ny: number, penetration: number): number {
    this.x += nx * penetration;
    this.y += ny * penetration;
    const vn = this.vx * nx + this.vy * ny;
    const impact = Math.max(0, -vn);
    if (vn < 0) {
      this.vx -= vn * nx * 1.3;
      this.vy -= vn * ny * 1.3;
    }
    const keep = 1 - Math.min(0.35, impact * 0.025);
    this.vx *= keep;
    this.vy *= keep;
    this.yawRate *= 0.5;
    return impact;
  }
}
