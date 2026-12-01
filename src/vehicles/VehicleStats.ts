import { SPOILER_STYLES, VISUAL_EFFECTS, getPart } from '../data/upgrades';
import { getModel } from '../data/vehicles';
import { clamp } from '../core/format';
import type {
  ConditionLabel, Drivetrain, OwnedVehicle, StatModifiers, UpgradePartId, VehicleModel, VehicleStats, VisualConfig,
} from '../types';

/* ------------------------------------------------------------------ */
/*  Physics constants shared by stats, drag racing and race physics    */
/* ------------------------------------------------------------------ */
export const G = 9.81;
export const AIR_DENSITY = 1.225;
export const ROLLING_RESISTANCE = 0.015;
export const DRIVELINE_EFFICIENCY = 0.85;
export const HP_TO_W = 745.7;
/** effective torque multiplication in first gear (gear * final / wheel radius) */
const LOW_GEAR_FORCE_FACTOR = 38;

export const DRIVE_SHARE: Record<Drivetrain, number> = { FWD: 0.58, RWD: 0.68, AWD: 0.95 };

/* ------------------------------------------------------------------ */

export function conditionLabel(condition: number): ConditionLabel {
  if (condition >= 90) return 'Excellent';
  if (condition >= 72) return 'Good';
  if (condition >= 50) return 'Used';
  if (condition >= 30) return 'Poor';
  return 'Project Car';
}

/** Performance multiplier caused by wear. 100% → 1.0, 45% → ~0.79, 0% → 0.55 */
export function conditionPerformance(condition: number): number {
  return 0.55 + 0.45 * Math.pow(clamp(condition, 0, 100) / 100, 0.8);
}

/** Cars with high tuning potential gain more from the same part. */
export function potentialMultiplier(model: VehicleModel): number {
  return 0.5 + (model.tuningPotential / 100) * 0.7;
}

/** Sum of the modifiers of all installed upgrade levels (each level's mods are absolute for that part). */
export function collectMods(upgrades: Partial<Record<UpgradePartId, number>>): Required<StatModifiers> {
  const total: Required<StatModifiers> = {
    power: 0, torque: 0, weight: 0, handling: 0, braking: 0, traction: 0, reliability: 0, shift: 0, grip: 0, comfort: 0,
  };
  for (const [id, lvl] of Object.entries(upgrades) as [UpgradePartId, number][]) {
    if (!lvl || lvl <= 0) continue;
    const part = getPart(id);
    const mods = part.levels[Math.min(lvl, part.levels.length) - 1].mods;
    for (const key of Object.keys(total) as (keyof StatModifiers)[]) {
      total[key] += mods[key] ?? 0;
    }
  }
  return total;
}

function baseShiftTime(gearbox: string): number {
  const g = gearbox.toLowerCase();
  if (g.includes('dual') || g.includes('pdk')) return 0.12;
  if (g.includes('smg') || g.includes('isr')) return 0.2;
  if (g.includes('automatic')) return 0.3;
  if (g.includes('sequential')) return 0.15;
  return 0.42;
}

/** Engine/traction limited tractive force at speed v (m/s). */
export function tractiveForce(v: number, hp: number, torque: number, mass: number, grip: number, drivetrain: Drivetrain): number {
  const power = hp * HP_TO_W * DRIVELINE_EFFICIENCY;
  const lowGear = torque * LOW_GEAR_FORCE_FACTOR * DRIVELINE_EFFICIENCY;
  const engine = Math.min(lowGear, power / Math.max(v, 0.5));
  const tractionLimit = grip * mass * G * DRIVE_SHARE[drivetrain];
  return Math.min(engine, tractionLimit);
}

export function resistiveForce(v: number, mass: number, dragArea: number): number {
  return 0.5 * AIR_DENSITY * dragArea * v * v + ROLLING_RESISTANCE * mass * G;
}

/** Top speed (m/s) where power equals resistance. */
export function solveTopSpeed(hp: number, mass: number, dragArea: number): number {
  const power = hp * HP_TO_W * DRIVELINE_EFFICIENCY;
  let lo = 1;
  let hi = 200;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (resistiveForce(mid, mass, dragArea) * mid > power) hi = mid;
    else lo = mid;
  }
  return lo;
}

/** Gear shift speeds (m/s) for a gearbox with n gears and the given top speed. */
export function shiftSpeeds(topSpeed: number, gears: number): number[] {
  const speeds: number[] = [];
  for (let i = 1; i < gears; i++) speeds.push(topSpeed * 1.06 * Math.pow(i / gears, 0.85));
  return speeds;
}

/** Numerically integrate a launch to 100 km/h, including shift interruptions. */
export function simulateZeroToHundred(
  hp: number, torque: number, mass: number, grip: number, drivetrain: Drivetrain,
  dragArea: number, gears: number, shiftTime: number,
): number {
  const target = 100 / 3.6;
  const top = solveTopSpeed(hp, mass, dragArea);
  const shifts = shiftSpeeds(top, gears);
  let v = 0;
  let t = 0;
  let gear = 0;
  let shiftTimer = 0;
  const dt = 0.005;
  while (v < target && t < 60) {
    if (gear < shifts.length && v >= shifts[gear]) {
      gear++;
      shiftTimer = shiftTime;
    }
    const f = shiftTimer > 0 ? 0 : tractiveForce(v, hp, torque, mass, grip, drivetrain);
    shiftTimer -= dt;
    v += ((f - resistiveForce(v, mass, dragArea)) / mass) * dt;
    t += dt;
  }
  return t;
}

export interface StatInput {
  condition: number;
  upgrades: Partial<Record<UpgradePartId, number>>;
  visual?: Partial<VisualConfig>;
}

export function computeStatsFor(model: VehicleModel, input: StatInput): VehicleStats {
  const mods = collectMods(input.upgrades);
  const pm = potentialMultiplier(model);
  const cp = conditionPerformance(input.condition);
  const scaleGain = (g: number) => (g > 0 ? g * pm : g);

  const hp = model.hp * (1 + scaleGain(mods.power)) * cp;
  const torque = model.torque * (1 + scaleGain(mods.torque)) * cp;
  const weight = model.weight * (1 + mods.weight);

  const visual = input.visual ?? {};
  const spoiler = SPOILER_STYLES.find((s) => s.id === visual.spoiler) ?? SPOILER_STYLES[0];
  const ride = visual.rideHeight ?? 0;
  const visualHandling = spoiler.handling + ride * VISUAL_EFFECTS.rideHeightHandling
    + (visual.frontLip ? VISUAL_EFFECTS.frontLipHandling : 0) + (visual.diffuser ? VISUAL_EFFECTS.diffuserHandling : 0);
  const dragArea = model.dragArea + spoiler.dragArea;

  const wearFactor = 0.85 + 0.15 * cp;
  const handling = clamp(model.handling + mods.handling + visualHandling, 1, 100) * wearFactor;
  const braking = clamp(model.braking + mods.braking, 1, 100) * wearFactor;
  const traction = clamp(model.traction + mods.traction, 1, 100);
  const grip = 0.82 + (traction / 100) * 0.42 + mods.grip;

  const age = Math.max(0, 2026 - model.year);
  const baseRel = 94 - Math.min(16, age / 3);
  const reliability = clamp((baseRel + mods.reliability) * (0.45 + 0.55 * (input.condition / 100)), 5, 100);

  const shiftTime = Math.max(0.05, baseShiftTime(model.gearbox) * (1 + mods.shift));
  const topSpeedMs = solveTopSpeed(hp, weight, dragArea);
  const zeroToHundred = simulateZeroToHundred(hp, torque, weight, grip, model.drivetrain, dragArea, model.gears, shiftTime);
  const comfort = clamp(70 + mods.comfort + ride * VISUAL_EFFECTS.rideHeightComfort, 0, 100);

  const acceleration = clamp(((12.5 - zeroToHundred) / (12.5 - 2.0)) * 100, 0, 100);
  const topRating = clamp(((topSpeedMs * 3.6 - 160) / (440 - 160)) * 100, 0, 100);
  const gripRating = clamp(((grip - 0.85) / (1.45 - 0.85)) * 100, 0, 100);
  const composite = acceleration * 0.36 + topRating * 0.16 + handling * 0.24 + braking * 0.1 + gripRating * 0.14;
  const pi = Math.round(clamp(100 + composite * 9, 100, 999));

  return {
    hp, torque, weight, zeroToHundred, topSpeed: topSpeedMs * 3.6, handling, braking, traction, reliability,
    acceleration, pi, grip, shiftTime, powerToWeight: hp / (weight / 1000), comfort,
  };
}

export function computeStats(vehicle: OwnedVehicle): VehicleStats {
  return computeStatsFor(getModel(vehicle.modelId), vehicle);
}

/** Stats of a model in pristine stock condition (used for catalog & AI). */
export function stockStats(model: VehicleModel): VehicleStats {
  return computeStatsFor(model, { condition: 100, upgrades: {} });
}

/** Performance class letter derived from PI (shown next to the model class). */
export function piClass(pi: number): string {
  if (pi >= 900) return 'X';
  if (pi >= 800) return 'S';
  if (pi >= 700) return 'A';
  if (pi >= 600) return 'B';
  if (pi >= 500) return 'C';
  return 'D';
}
