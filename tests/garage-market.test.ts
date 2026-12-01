import { describe, expect, it } from 'vitest';
import { GameError } from '../src/core/errors';
import { capacity, repairQuote, repairVehicle, sellVehicle, upgradeGarage } from '../src/systems/GarageSystem';
import { buyListing, inspect, negotiate, paidRefresh, refreshMarket } from '../src/systems/MarketSystem';
import { marketValue } from '../src/vehicles/VehicleValue';
import { freshSave, giveCar, NOW } from './helpers';

describe('Garage', () => {
  it('starts with 2 slots and one car', () => {
    const s = freshSave();
    expect(capacity(s)).toBe(2);
    expect(s.garage.vehicles).toHaveLength(1);
    expect(s.garage.activeUid).toBe(s.garage.vehicles[0].uid);
  });

  it('upgrades require level and credits', () => {
    const s = freshSave();
    expect(() => upgradeGarage(s)).toThrow(/Level 3/);
    s.player.level = 3;
    expect(() => upgradeGarage(s)).toThrow(/Credits/);
    s.player.credits = 20000;
    upgradeGarage(s);
    expect(s.garage.level).toBe(2);
    expect(capacity(s)).toBe(4);
    expect(s.player.credits).toBe(2000);
  });

  it('cannot sell the last vehicle', () => {
    const s = freshSave();
    expect(() => sellVehicle(s, s.garage.vehicles[0].uid, NOW)).toThrow(GameError);
  });

  it('sells a vehicle for its dealer price and switches active car', () => {
    const s = freshSave();
    const extra = giveCar(s, 'brennwerk_328', 90);
    s.garage.activeUid = extra.uid;
    const before = s.player.credits;
    const { price } = sellVehicle(s, extra.uid, NOW);
    expect(price).toBeGreaterThan(0);
    expect(s.player.credits).toBe(before + price);
    expect(s.garage.vehicles).toHaveLength(1);
    expect(s.garage.activeUid).toBe(s.garage.vehicles[0].uid);
    expect(s.stats.carsSold).toBe(1);
  });

  it('repairs cost credits and restore condition', () => {
    const s = freshSave();
    const v = s.garage.vehicles[0];
    const quote = repairQuote(v, 'full');
    repairVehicle(s, v.uid, 'full');
    expect(s.garage.vehicles[0].condition).toBe(100);
    expect(s.player.credits).toBe(5000 - quote.cost);
    expect(() => repairVehicle(s, v.uid, 'full')).toThrow(GameError);
  });

  it('restoring a project car counts as restoration', () => {
    const s = freshSave((x) => { x.player.credits = 100000; });
    const v = giveCar(s, 'brennwerk_318', 30);
    v.hiddenDamage = 500;
    repairVehicle(s, v.uid, 'full');
    expect(s.stats.restoredProjects).toBe(1);
    expect(s.garage.vehicles.find((x) => x.uid === v.uid)!.hiddenDamage).toBe(0);
  });
});

describe('Market', () => {
  it('generates listings per unlocked dealer deterministically', () => {
    const a = freshSave();
    const b = freshSave();
    refreshMarket(a, NOW);
    refreshMarket(b, NOW);
    expect(a.market.listings.length).toBe(5);
    expect(a.market.listings.map((l) => l.vehicle.modelId)).toEqual(b.market.listings.map((l) => l.vehicle.modelId));
    expect(a.market.listings.map((l) => l.price)).toEqual(b.market.listings.map((l) => l.price));
  });

  it('refreshing again without expiry does not reroll', () => {
    const s = freshSave();
    refreshMarket(s, NOW);
    const ids = s.market.listings.map((l) => l.id);
    refreshMarket(s, NOW + 1000);
    expect(s.market.listings.map((l) => l.id)).toEqual(ids);
  });

  it('prices follow value: bargains below, overpriced above market value', () => {
    const s = freshSave((x) => { x.player.level = 40; x.districts = ['industrial', 'downtown', 'mountain', 'luxury']; });
    for (let i = 0; i < 30; i++) {
      s.market.listings = [];
      refreshMarket(s, NOW + i * 1e7);
      for (const l of s.market.listings) {
        if (l.deal === 'bargain') expect(l.price).toBeLessThan(l.marketValue);
        if (l.deal === 'overpriced') expect(l.price).toBeGreaterThan(l.marketValue);
        expect(l.marketValue).toBe(marketValue(l.vehicle, NOW + i * 1e7));
      }
    }
  });

  it('buys a car once – it cannot be bought twice', () => {
    const s = freshSave((x) => { x.player.credits = 1_000_000; });
    refreshMarket(s, NOW);
    const l = s.market.listings[0];
    buyListing(s, l.id, NOW);
    expect(s.garage.vehicles).toHaveLength(2);
    expect(s.player.credits).toBe(1_000_000 - l.price);
    expect(() => buyListing(s, l.id, NOW)).toThrow(/nicht mehr verfügbar/);
    expect(s.stats.carsBought).toBe(1);
  });

  it('enforces garage capacity', () => {
    const s = freshSave((x) => { x.player.credits = 1_000_000; });
    refreshMarket(s, NOW);
    buyListing(s, s.market.listings[0].id, NOW);
    const credits = s.player.credits;
    expect(() => buyListing(s, s.market.listings[0].id, NOW)).toThrow(/Stellplatz/);
    expect(s.player.credits).toBe(credits);
  });

  it('cannot buy without enough credits', () => {
    const s = freshSave((x) => { x.player.credits = 10; });
    refreshMarket(s, NOW);
    expect(() => buyListing(s, s.market.listings[0].id, NOW)).toThrow(/Credits/);
    expect(s.garage.vehicles).toHaveLength(1);
  });

  it('expired listings cannot be bought', () => {
    const s = freshSave((x) => { x.player.credits = 1_000_000; });
    refreshMarket(s, NOW);
    const l = s.market.listings[0];
    expect(() => buyListing(s, l.id, l.expiresAt + 1)).toThrow(GameError);
  });

  it('allows exactly one deterministic negotiation per listing', () => {
    const s = freshSave();
    refreshMarket(s, NOW);
    const l = s.market.listings[0];
    const price = l.price;
    const r = negotiate(s, l.id, 0.1, NOW);
    if (r.accepted) expect(r.price).toBeLessThan(price);
    else expect(r.price).toBe(price);
    expect(() => negotiate(s, l.id, 0.05, NOW)).toThrow(GameError);

    const s2 = freshSave();
    refreshMarket(s2, NOW);
    expect(negotiate(s2, s2.market.listings[0].id, 0.1, NOW).accepted).toBe(r.accepted);
  });

  it('inspection reveals hidden damage for a fee', () => {
    const s = freshSave();
    refreshMarket(s, NOW);
    const l = s.market.listings[0];
    const credits = s.player.credits;
    const { fee } = inspect(s, l.id, NOW);
    expect(s.player.credits).toBe(credits - fee);
    expect(s.market.listings[0].vehicle.hiddenDamageKnown).toBe(true);
  });

  it('paid refresh is limited per day', () => {
    const s = freshSave((x) => { x.player.credits = 100000; });
    refreshMarket(s, NOW);
    paidRefresh(s, NOW);
    paidRefresh(s, NOW);
    paidRefresh(s, NOW);
    expect(() => paidRefresh(s, NOW)).toThrow(GameError);
    expect(s.player.credits).toBe(100000 - 750);
  });

  it('flipping without bargains is not an infinite money exploit', () => {
    const s = freshSave((x) => { x.player.credits = 500_000_000; x.player.level = 40; x.garage.level = 5; x.districts = ['industrial', 'downtown', 'mountain', 'luxury']; });
    for (let i = 0; i < 40; i++) {
      s.market.listings = [];
      refreshMarket(s, NOW + i * 1e7);
      for (const l of s.market.listings.filter((x) => x.deal !== 'bargain')) {
        const before = s.player.credits;
        const { vehicle } = buyListing(s, l.id, NOW + i * 1e7);
        sellVehicle(s, vehicle.uid, NOW + i * 1e7);
        expect(s.player.credits).toBeLessThan(before);
      }
    }
  });
});
