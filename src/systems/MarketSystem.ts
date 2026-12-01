import { BALANCE } from '../data/balance';
import { VEHICLES, getModel } from '../data/vehicles';
import { PAINT_COLORS } from '../data/upgrades';
import { DESCRIPTIONS, SELLER_NAMES } from '../data/market';
import { Rng, hashString } from '../core/rng';
import { dayKey } from '../core/time';
import { assertGame } from '../core/errors';
import { createVehicle } from '../vehicles/VehicleFactory';
import { marketValue, upgradesListValue } from '../vehicles/VehicleValue';
import { conditionLabel } from '../vehicles/VehicleStats';
import { spendCredits } from './EconomySystem';
import { addToGarage, freeSlots } from './GarageSystem';
import type { DealKind, DistrictId, MarketListing, OwnedVehicle, Rarity, SaveData, UpgradePartId } from '../types';

const RARITY_WEIGHT: Record<Rarity, number> = { common: 10, uncommon: 6, rare: 3, epic: 1.3, legendary: 0.5 };
const TUNED_PACKAGES: Partial<Record<UpgradePartId, number>>[] = [
  { intake: 1, exhaust: 1 },
  { ecu: 1, exhaust: 1, suspension: 1 },
  { suspension: 2, tires: 2, brakes: 1 },
  { ecu: 1, turbo: 1, intake: 1 },
  { exhaust: 2, ecu: 2, tires: 1, lightweight: 1 },
];

function rollCondition(rng: Rng, project: boolean): number {
  if (project) return rng.int(16, 42);
  const r = rng.next();
  if (r < 0.32) return rng.int(42, 61);
  if (r < 0.72) return rng.int(60, 80);
  if (r < 0.93) return rng.int(80, 92);
  return rng.int(92, 99);
}

function descriptionFor(rng: Rng, v: OwnedVehicle, tuned: boolean): string {
  const label = conditionLabel(v.condition);
  const key = label === 'Excellent' ? 'excellent' : label === 'Good' ? 'good' : label === 'Used' ? 'used' : label === 'Poor' ? 'poor' : 'project';
  const base = rng.pick(DESCRIPTIONS[key]);
  return tuned ? `${base} ${rng.pick(DESCRIPTIONS.tuned)}` : base;
}

/** Vehicle pool for a dealer: models of that district the player's level qualifies for. */
export function dealerPool(district: DistrictId, playerLevel: number) {
  const pool = VEHICLES.filter((m) => m.district === district && m.unlockLevel <= playerLevel);
  if (pool.length) return pool;
  // Always offer something: the lowest-level models of that district.
  const minLevel = Math.min(...VEHICLES.filter((m) => m.district === district).map((m) => m.unlockLevel));
  return VEHICLES.filter((m) => m.district === district && m.unlockLevel === minLevel);
}

export function generateListing(rng: Rng, s: SaveData, district: DistrictId, now: number, avoidModels: string[]): MarketListing {
  const pool = dealerPool(district, s.player.level);
  const candidates = pool.filter((m) => !avoidModels.includes(m.id));
  const model = rng.weighted(candidates.length ? candidates : pool, (m) => RARITY_WEIGHT[m.rarity]);

  const project = rng.chance(BALANCE.market.projectChance);
  const condition = rollCondition(rng, project);
  const age = Math.max(0, 2026 - model.year);
  const kmPerYear = rng.range(5000, 15000) * (1.3 - (condition / 100) * 0.6);
  const mileage = Math.min(450_000, Math.round((age * kmPerYear + rng.range(500, 9000)) / 100) * 100);

  const tuned = condition > 40 && rng.chance(BALANCE.market.tunedChance);
  const upgrades = tuned ? { ...rng.pick(TUNED_PACKAGES) } : {};
  const visual = rng.chance(0.35) ? { paint: rng.pick(PAINT_COLORS).hex } : {};
  const hiddenDamage = (condition < 45 && rng.chance(0.7)) || rng.chance(0.08)
    ? Math.round(model.basePrice * rng.range(0.03, 0.15) / 10) * 10
    : 0;

  const vehicle = createVehicle(model.id, { condition, mileage, upgrades, visual, hiddenDamage, acquiredAt: now, id: `mk_${rng.int(0, 1e9).toString(36)}_${now.toString(36)}` });
  // Pre-installed parts carry part of their value.
  if (tuned) vehicle.invested = Math.round(upgradesListValue(model.id, upgrades) * 0.8);
  if (visual.paint) vehicle.investedVisual = 600;

  const value = marketValue(vehicle, now);
  const odds = BALANCE.market.dealOdds;
  const deal = rng.weighted<DealKind>(['bargain', 'fair', 'overpriced'], (k) => odds[k]);
  const [lo, hi] = BALANCE.market.dealRange[deal];
  const price = Math.max(300, Math.round((value * rng.range(lo, hi)) / 50) * 50);
  const hours = rng.range(BALANCE.market.minListingHours, BALANCE.market.maxListingHours);

  return {
    id: `l_${vehicle.uid}`,
    district,
    vehicle,
    price,
    marketValue: value,
    deal,
    seller: rng.pick(SELLER_NAMES),
    sellerMood: rng.range(0.75, 1.25),
    description: descriptionFor(rng, vehicle, tuned),
    listedAt: now,
    expiresAt: now + hours * 3600_000,
    negotiated: 'none',
    inspected: false,
  };
}

/**
 * Removes expired listings and tops up each unlocked dealer. Uses the RNG state stored in the save,
 * so reloading the page never re-rolls the market.
 */
export function refreshMarket(s: SaveData, now: number): number {
  const before = s.market.listings.length;
  s.market.listings = s.market.listings.filter((l) => l.expiresAt > now && s.districts.includes(l.district));
  const rng = new Rng(s.market.rngState);
  let added = 0;
  for (const d of s.districts) {
    const current = s.market.listings.filter((l) => l.district === d);
    while (current.length < BALANCE.market.listingsPerDealer) {
      const l = generateListing(rng, s, d, now, current.map((c) => c.vehicle.modelId));
      // Stagger initial expiries so the market does not refresh all at once.
      if (current.length === 0 && before === 0) l.expiresAt -= rng.range(0, 1.5) * 3600_000;
      current.push(l);
      s.market.listings.push(l);
      added++;
    }
  }
  s.market.rngState = rng.state;
  s.market.lastRefresh = now;
  return added;
}

export function getListing(s: SaveData, id: string, now: number): MarketListing {
  const l = s.market.listings.find((x) => x.id === id);
  assertGame(l, 'Dieses Angebot ist nicht mehr verfügbar.');
  assertGame(l.expiresAt > now, 'Dieses Angebot ist abgelaufen.');
  return l;
}

export function buyListing(s: SaveData, id: string, now: number): { vehicle: OwnedVehicle; revealedDamage: number } {
  const l = getListing(s, id, now);
  assertGame(freeSlots(s) > 0, 'Kein freier Stellplatz in deiner Garage.');
  spendCredits(s, l.price);
  const vehicle: OwnedVehicle = { ...l.vehicle, uid: l.vehicle.uid.replace(/^mk_/, 'car_'), purchasePrice: l.price, acquiredAt: now, hiddenDamageKnown: l.vehicle.hiddenDamage > 0 };
  s.market.listings = s.market.listings.filter((x) => x.id !== id);
  addToGarage(s, vehicle);
  s.stats.carsBought++;
  if (l.deal === 'bargain') s.stats.bargainsBought++;
  return { vehicle, revealedDamage: vehicle.hiddenDamage };
}

export const NEGOTIATION_STEPS = [0.05, 0.1, 0.15] as const;
const ACCEPT_TABLE: Record<DealKind, number[]> = {
  overpriced: [0.85, 0.6, 0.35],
  fair: [0.6, 0.33, 0.12],
  bargain: [0.25, 0.08, 0.02],
};

export function acceptChance(l: MarketListing, discount: number): number {
  const idx = NEGOTIATION_STEPS.indexOf(discount as (typeof NEGOTIATION_STEPS)[number]);
  assertGame(idx >= 0, 'Ungültiges Angebot.');
  return Math.min(0.95, ACCEPT_TABLE[l.deal][idx] * l.sellerMood);
}

/** One negotiation attempt per listing. The roll is derived from the listing, so reloading cannot retry it. */
export function negotiate(s: SaveData, id: string, discount: number, now: number): { accepted: boolean; price: number } {
  const l = getListing(s, id, now);
  assertGame(l.negotiated === 'none', 'Der Verkäufer verhandelt nicht weiter.');
  const roll = (hashString(`${l.id}:${discount}:${s.createdAt}`) % 10000) / 10000;
  const accepted = roll < acceptChance(l, discount);
  if (accepted) {
    l.price = Math.round((l.price * (1 - discount)) / 50) * 50;
    l.negotiated = 'accepted';
    s.stats.negotiationsWon++;
  } else {
    l.negotiated = 'rejected';
  }
  return { accepted, price: l.price };
}

export function inspectionFee(l: MarketListing): number {
  return Math.round(BALANCE.inspectionBase + l.price * BALANCE.inspectionRate);
}

export function inspect(s: SaveData, id: string, now: number): { hiddenDamage: number; fee: number } {
  const l = getListing(s, id, now);
  assertGame(!l.inspected, 'Bereits inspiziert.');
  const fee = inspectionFee(l);
  spendCredits(s, fee);
  l.inspected = true;
  l.vehicle.hiddenDamageKnown = true;
  return { hiddenDamage: l.vehicle.hiddenDamage, fee };
}

export function refreshesLeft(s: SaveData, now: number): number {
  const key = dayKey(now);
  const used = s.market.refreshesToday.key === key ? s.market.refreshesToday.count : 0;
  return BALANCE.market.maxRefreshesPerDay - used;
}

/** Paid full refresh of all dealers (limited per day). */
export function paidRefresh(s: SaveData, now: number): void {
  assertGame(refreshesLeft(s, now) > 0, 'Heute keine neuen Angebote mehr. Komm morgen wieder.');
  spendCredits(s, BALANCE.market.refreshCost);
  const key = dayKey(now);
  s.market.refreshesToday = { key, count: (s.market.refreshesToday.key === key ? s.market.refreshesToday.count : 0) + 1 };
  s.market.listings = [];
  refreshMarket(s, now);
}

export function dealLabel(deal: DealKind): string {
  return deal === 'bargain' ? 'Schnäppchen' : deal === 'fair' ? 'Fairer Preis' : 'Überteuert';
}

export function modelOf(l: MarketListing) {
  return getModel(l.vehicle.modelId);
}
