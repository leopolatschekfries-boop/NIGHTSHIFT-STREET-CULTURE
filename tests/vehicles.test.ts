import { describe, expect, it } from 'vitest';
import { VEHICLES, getModel } from '../src/data/vehicles';
import { computeStatsFor, conditionLabel, stockStats } from '../src/vehicles/VehicleStats';
import { createVehicle } from '../src/vehicles/VehicleFactory';
import { marketValue, repairCost, sellPrice } from '../src/vehicles/VehicleValue';
import { NOW } from './helpers';

describe('Vehicle database', () => {
  it('has at least 25 unique vehicles with complete data', () => {
    expect(VEHICLES.length).toBeGreaterThanOrEqual(25);
    expect(new Set(VEHICLES.map((v) => v.id)).size).toBe(VEHICLES.length);
    for (const v of VEHICLES) {
      expect(v.hp).toBeGreaterThan(0);
      expect(v.weight).toBeGreaterThan(500);
      expect(v.basePrice).toBeGreaterThan(0);
      expect(['D', 'C', 'B', 'A', 'S', 'X']).toContain(v.class);
    }
  });

  it('covers every class', () => {
    for (const cls of ['D', 'C', 'B', 'A', 'S', 'X']) expect(VEHICLES.some((v) => v.class === cls)).toBe(true);
  });

  it('cars drive differently: muscle car vs lightweight roadster', () => {
    const muscle = stockStats(getModel('ironside_stallion'));
    const roadster = stockStats(getModel('kazeno_mr5'));
    expect(muscle.torque).toBeGreaterThan(roadster.torque * 2);
    expect(roadster.handling).toBeGreaterThan(muscle.handling + 15);
  });
});

describe('Vehicle condition', () => {
  it('maps condition to labels', () => {
    expect(conditionLabel(95)).toBe('Excellent');
    expect(conditionLabel(80)).toBe('Good');
    expect(conditionLabel(60)).toBe('Used');
    expect(conditionLabel(40)).toBe('Poor');
    expect(conditionLabel(20)).toBe('Project Car');
  });

  it('a 45% car performs clearly worse than a restored one', () => {
    const m = getModel('brennwerk_328');
    const worn = computeStatsFor(m, { condition: 45, upgrades: {} });
    const fresh = computeStatsFor(m, { condition: 100, upgrades: {} });
    expect(worn.hp).toBeLessThan(fresh.hp * 0.85);
    expect(worn.zeroToHundred).toBeGreaterThan(fresh.zeroToHundred + 0.5);
    expect(worn.reliability).toBeLessThan(fresh.reliability);
    expect(worn.pi).toBeLessThan(fresh.pi - 40);
  });

  it('condition lowers market value', () => {
    const a = createVehicle('brennwerk_328', { condition: 100, mileage: 100000 });
    const b = createVehicle('brennwerk_328', { condition: 45, mileage: 100000 });
    expect(marketValue(b, NOW)).toBeLessThan(marketValue(a, NOW) * 0.75);
  });

  it('mileage lowers market value', () => {
    const a = createVehicle('brennwerk_328', { condition: 80, mileage: 50000 });
    const b = createVehicle('brennwerk_328', { condition: 80, mileage: 350000 });
    expect(marketValue(b, NOW)).toBeLessThan(marketValue(a, NOW));
  });

  it('sell price is below market value (dealer margin)', () => {
    const v = createVehicle('brennwerk_328', { condition: 80 });
    expect(sellPrice(v, NOW)).toBeLessThan(marketValue(v, NOW));
  });

  it('repair cost includes hidden damage only on full repair', () => {
    const v = createVehicle('brennwerk_328', { condition: 40, hiddenDamage: 1000 });
    expect(repairCost(v, 100)).toBeGreaterThan(repairCost(v, 60) + 1000);
  });
});
