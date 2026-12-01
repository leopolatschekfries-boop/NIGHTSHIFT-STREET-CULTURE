import { GARAGE_LEVELS, garageLevel } from '../data/garages';
import { getModel } from '../data/vehicles';
import { assertGame } from '../core/errors';
import { repairCost, sellPrice } from '../vehicles/VehicleValue';
import { computeStats } from '../vehicles/VehicleStats';
import { addCredits, spendCredits } from './EconomySystem';
import { track } from './ChallengeSystem';
import type { OwnedVehicle, SaveData } from '../types';

export function capacity(s: SaveData): number {
  return garageLevel(s.garage.level).slots;
}

export function freeSlots(s: SaveData): number {
  return capacity(s) - s.garage.vehicles.length;
}

export function getVehicle(s: SaveData, uid: string): OwnedVehicle {
  const v = s.garage.vehicles.find((x) => x.uid === uid);
  assertGame(v, 'Fahrzeug nicht gefunden.');
  return v;
}

export function activeVehicle(s: SaveData): OwnedVehicle | null {
  return s.garage.vehicles.find((v) => v.uid === s.garage.activeUid) ?? s.garage.vehicles[0] ?? null;
}

export function setActive(s: SaveData, uid: string): void {
  getVehicle(s, uid);
  s.garage.activeUid = uid;
}

export function nextGarageLevel(s: SaveData) {
  return GARAGE_LEVELS.find((g) => g.level === s.garage.level + 1) ?? null;
}

export function upgradeGarage(s: SaveData): void {
  const next = nextGarageLevel(s);
  assertGame(next, 'Deine Garage ist bereits auf der höchsten Stufe.');
  assertGame(s.player.level >= next.requiredLevel, `Benötigt Level ${next.requiredLevel}.`);
  spendCredits(s, next.cost);
  s.garage.level = next.level;
}

/** Adds a vehicle to the garage, enforcing the slot limit. */
export function addToGarage(s: SaveData, v: OwnedVehicle): void {
  assertGame(freeSlots(s) > 0, 'Kein freier Stellplatz. Verkaufe ein Fahrzeug oder erweitere die Garage.');
  assertGame(!s.garage.vehicles.some((x) => x.uid === v.uid), 'Dieses Fahrzeug besitzt du bereits.');
  s.garage.vehicles.push(v);
  if (!s.garage.activeUid) s.garage.activeUid = v.uid;
  updateMaxHp(s, v);
}

export function updateMaxHp(s: SaveData, v: OwnedVehicle): number {
  const hp = Math.round(computeStats({ ...v, condition: 100 }).hp);
  s.stats.maxHpBuilt = Math.max(s.stats.maxHpBuilt, hp);
  return hp;
}

export function totalCost(v: OwnedVehicle): number {
  return v.purchasePrice + v.invested + v.investedVisual + v.repairSpent;
}

export function sellVehicle(s: SaveData, uid: string, now: number): { price: number; profit: number } {
  const v = getVehicle(s, uid);
  assertGame(s.garage.vehicles.length > 1, 'Du kannst dein letztes Fahrzeug nicht verkaufen.');
  const price = sellPrice(v, now);
  const profit = price - totalCost(v);
  s.garage.vehicles = s.garage.vehicles.filter((x) => x.uid !== uid);
  if (s.garage.activeUid === uid) s.garage.activeUid = s.garage.vehicles[0].uid;
  addCredits(s, price, 'sale', now);
  s.stats.carsSold++;
  if (profit > 0) {
    s.stats.profitableSales++;
    track(s, 'profitSale', 1, now);
  }
  return { price, profit };
}

export type RepairMode = 'quick' | 'full';
export const QUICK_REPAIR_POINTS = 20;
export const QUICK_REPAIR_CAP = 95;

export function repairQuote(v: OwnedVehicle, mode: RepairMode): { cost: number; target: number } {
  if (mode === 'full') return { cost: repairCost(v, 100), target: 100 };
  const target = Math.min(QUICK_REPAIR_CAP, v.condition + QUICK_REPAIR_POINTS);
  return { cost: target > v.condition ? repairCost(v, target) : 0, target };
}

export function repairVehicle(s: SaveData, uid: string, mode: RepairMode): { cost: number } {
  const v = getVehicle(s, uid);
  const { cost, target } = repairQuote(v, mode);
  assertGame(target > v.condition || (mode === 'full' && v.hiddenDamage > 0), 'Hier gibt es nichts zu reparieren.');
  spendCredits(s, cost);
  const wasProject = v.condition < 45;
  v.condition = target;
  v.repairSpent += cost;
  if (mode === 'full') {
    v.hiddenDamage = 0;
    v.hiddenDamageKnown = false;
    if (wasProject) s.stats.restoredProjects++;
  }
  s.stats.repairsDone++;
  return { cost };
}

export function renameVehicle(s: SaveData, uid: string, name: string): void {
  const v = getVehicle(s, uid);
  const clean = name.trim().slice(0, 24);
  v.nickname = clean.length ? clean : undefined;
}

export function garageValueClass(v: OwnedVehicle): string {
  return getModel(v.modelId).class;
}
