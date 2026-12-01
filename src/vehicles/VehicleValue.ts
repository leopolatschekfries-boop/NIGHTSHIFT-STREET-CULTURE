import { BALANCE } from '../data/balance';
import { getModel } from '../data/vehicles';
import { getPart, CLASS_COST_MULTIPLIER } from '../data/upgrades';
import { hashString } from '../core/rng';
import { dayKey } from '../core/time';
import { clamp } from '../core/format';
import type { OwnedVehicle, UpgradePartId, VehicleClass } from '../types';

/** Daily market trend per vehicle class, deterministic from the local date. Range ±trendAmplitude. */
export function marketTrend(cls: VehicleClass, now: number): number {
  const h = hashString(`${dayKey(now)}:${cls}:trend`);
  const unit = (h % 10000) / 10000; // 0..1
  return 1 + (unit * 2 - 1) * BALANCE.trendAmplitude;
}

export function conditionValueFactor(condition: number): number {
  const c = clamp(condition, 0, 100) / 100;
  return BALANCE.conditionValueFloor + (1 - BALANCE.conditionValueFloor) * Math.pow(c, 1.2);
}

export function mileageValueFactor(km: number): number {
  return 1 - clamp(km / BALANCE.mileageForMaxLoss, 0, 1) * BALANCE.mileageValueMaxLoss;
}

/** Book value of the installed performance parts (list price), used for listings of pre-tuned cars. */
export function upgradesListValue(modelId: string, upgrades: Partial<Record<UpgradePartId, number>>): number {
  const model = getModel(modelId);
  let total = 0;
  for (const [id, lvl] of Object.entries(upgrades) as [UpgradePartId, number][]) {
    const part = getPart(id);
    for (let i = 0; i < Math.min(lvl, part.levels.length); i++) total += part.levels[i].cost;
  }
  return total * CLASS_COST_MULTIPLIER[model.class];
}

/**
 * Fair market value of a vehicle:
 *   base × rarity premium × condition × mileage × daily trend + retained upgrade value.
 * Hidden damage is only priced in once it is known.
 */
export function marketValue(v: OwnedVehicle, now: number): number {
  const model = getModel(v.modelId);
  const core = model.basePrice
    * BALANCE.rarityPremium[model.rarity]
    * conditionValueFactor(v.condition)
    * mileageValueFactor(v.mileage)
    * marketTrend(model.class, now);
  const upgrades = v.invested * BALANCE.upgradeValueRetention + v.investedVisual * BALANCE.visualValueRetention;
  const knownDamage = v.hiddenDamageKnown ? v.hiddenDamage * 0.8 : 0;
  return Math.max(200, Math.round(core + upgrades - knownDamage));
}

export function sellPrice(v: OwnedVehicle, now: number): number {
  return Math.round(marketValue(v, now) * BALANCE.sellRate);
}

export function repairCostPerPoint(modelId: string): number {
  const model = getModel(modelId);
  return Math.max(BALANCE.repairMinPerPoint, model.basePrice * BALANCE.repairCostPerPoint);
}

/** Cost to repair up to `targetCondition` (default 100) including any known hidden damage. */
export function repairCost(v: OwnedVehicle, targetCondition = 100): number {
  const points = Math.max(0, targetCondition - v.condition);
  const hidden = v.hiddenDamage > 0 && targetCondition >= 100 ? v.hiddenDamage : 0;
  return Math.round(points * repairCostPerPoint(v.modelId) + hidden);
}
