import { describe, expect, it } from 'vitest';
import { installBlocker, installNext, partPrice, uninstallPart, applyVisual, visualPrice } from '../src/systems/UpgradeSystem';
import { computeStats } from '../src/vehicles/VehicleStats';
import { marketValue } from '../src/vehicles/VehicleValue';
import { getPart } from '../src/data/upgrades';
import { freshSave, giveCar, NOW } from './helpers';

const rich = () => freshSave((s) => { s.player.credits = 1_000_000; s.player.level = 40; s.districts = ['industrial', 'downtown', 'mountain', 'luxury']; });

describe('Upgrade system', () => {
  it('charges the class-scaled part price', () => {
    const s = rich();
    const v = s.garage.vehicles[0];
    const price = partPrice(v, 'ecu', 1);
    expect(price).toBe(getPart('ecu').levels[0].cost); // class D multiplier 1
    installNext(s, v.uid, 'ecu', NOW);
    expect(s.player.credits).toBe(1_000_000 - price);
    expect(s.garage.vehicles[0].upgrades.ecu).toBe(1);
    expect(s.garage.vehicles[0].invested).toBe(price);
  });

  it('expensive cars pay more for the same part', () => {
    const s = rich();
    const d = s.garage.vehicles[0];
    const sCar = giveCar(s, 'marchetti_furia');
    expect(partPrice(sCar, 'ecu', 1)).toBeGreaterThan(partPrice(d, 'ecu', 1) * 5);
  });

  it('turbo increases power and acceleration, reduces reliability', () => {
    const s = rich();
    const uid = s.garage.vehicles[0].uid;
    const before = computeStats(s.garage.vehicles[0]);
    installNext(s, uid, 'ecu', NOW);
    installNext(s, uid, 'turbo', NOW);
    const after = computeStats(s.garage.vehicles[0]);
    expect(after.hp).toBeGreaterThan(before.hp * 1.15);
    expect(after.zeroToHundred).toBeLessThan(before.zeroToHundred);
    expect(after.reliability).toBeLessThan(before.reliability);
    expect(s.stats.turbosInstalled).toBe(1);
  });

  it('suspension improves handling, tires improve grip, weight parts reduce weight', () => {
    const s = rich();
    const uid = s.garage.vehicles[0].uid;
    const base = computeStats(s.garage.vehicles[0]);
    installNext(s, uid, 'suspension', NOW);
    installNext(s, uid, 'tires', NOW);
    installNext(s, uid, 'lightweight', NOW);
    const after = computeStats(s.garage.vehicles[0]);
    expect(after.handling).toBeGreaterThan(base.handling);
    expect(after.grip).toBeGreaterThan(base.grip);
    expect(after.weight).toBeLessThan(base.weight);
  });

  it('enforces requirements, level and district gates', () => {
    const s = freshSave((x) => { x.player.credits = 100000; });
    const v = s.garage.vehicles[0];
    expect(installBlocker(s, v, 'turbo')).toMatch(/Level|ECU/);
    expect(installBlocker(s, v, 'camshaft')).not.toBeNull();
    s.player.level = 30;
    expect(installBlocker(s, v, 'turbo')).toMatch(/ECU/);
    expect(installBlocker(s, v, 'carbon')).toMatch(/Downtown/);
    expect(() => installNext(s, v.uid, 'turbo', NOW)).toThrow();
    expect(s.player.credits).toBe(100000);
  });

  it('fails without enough credits and leaves the car unchanged', () => {
    const s = freshSave((x) => { x.player.credits = 100; });
    expect(() => installNext(s, s.garage.vehicles[0].uid, 'ecu', NOW)).toThrow(/Credits/);
    expect(s.garage.vehicles[0].upgrades.ecu).toBeUndefined();
  });

  it('cannot exceed max level', () => {
    const s = rich();
    const uid = s.garage.vehicles[0].uid;
    installNext(s, uid, 'interior', NOW);
    expect(() => installNext(s, uid, 'interior', NOW)).toThrow(/Maximale/);
  });

  it('uninstalling removes dependent parts without refund', () => {
    const s = rich();
    const uid = s.garage.vehicles[0].uid;
    installNext(s, uid, 'ecu', NOW);
    installNext(s, uid, 'turbo', NOW);
    const credits = s.player.credits;
    uninstallPart(s, uid, 'ecu');
    expect(s.garage.vehicles[0].upgrades).toEqual({});
    expect(s.garage.vehicles[0].invested).toBe(0);
    expect(s.player.credits).toBe(credits);
  });

  it('upgrades raise market value but by less than their cost', () => {
    const s = rich();
    const uid = s.garage.vehicles[0].uid;
    const before = marketValue(s.garage.vehicles[0], NOW);
    const credits = s.player.credits;
    installNext(s, uid, 'suspension', NOW);
    installNext(s, uid, 'exhaust', NOW);
    const spent = credits - s.player.credits;
    const gain = marketValue(s.garage.vehicles[0], NOW) - before;
    expect(gain).toBeGreaterThan(0);
    expect(gain).toBeLessThan(spent);
  });

  it('visual parts change the visual config and cost credits', () => {
    const s = rich();
    const v = s.garage.vehicles[0];
    const price = visualPrice(v, 'wheelStyle', 'deepdish');
    applyVisual(s, v.uid, 'wheelStyle', 'deepdish', NOW);
    applyVisual(s, v.uid, 'paint', '#37a5ff', NOW);
    applyVisual(s, v.uid, 'rideHeight', 2, NOW);
    const after = s.garage.vehicles[0];
    expect(after.visual.wheelStyle).toBe('deepdish');
    expect(after.visual.paint).toBe('#37a5ff');
    expect(after.visual.rideHeight).toBe(2);
    expect(s.stats.visualsApplied).toBe(3);
    expect(s.player.credits).toBeLessThan(1_000_000 - price);
    expect(() => applyVisual(s, v.uid, 'paint', 'red' as never, NOW)).toThrow();
    expect(() => applyVisual(s, v.uid, 'rideHeight', 9, NOW)).toThrow();
  });
});
