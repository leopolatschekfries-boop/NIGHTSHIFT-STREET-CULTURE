import { getModel } from '../data/vehicles';
import { uid } from '../core/rng';
import type { OwnedVehicle, UpgradePartId, VehicleModel, VisualConfig } from '../types';

export function defaultVisual(model: VehicleModel): VisualConfig {
  const factorySpoiler = model.body.factorySpoiler ?? 0;
  return {
    paint: model.body.defaultPaint,
    paintFinish: 'gloss',
    wheelStyle: 'stock',
    wheelColor: '#c9ced6',
    rideHeight: 0,
    frontLip: false,
    sideSkirts: false,
    spoiler: (['none', 'lip', 'ducktail', 'gtwing', 'swan'] as const)[factorySpoiler] ?? 'none',
    diffuser: false,
    exhaustTips: 'stock',
    tint: 0,
  };
}

export interface CreateVehicleOptions {
  condition?: number;
  mileage?: number;
  upgrades?: Partial<Record<UpgradePartId, number>>;
  visual?: Partial<VisualConfig>;
  hiddenDamage?: number;
  purchasePrice?: number;
  acquiredAt?: number;
  id?: string;
}

export function createVehicle(modelId: string, opts: CreateVehicleOptions = {}): OwnedVehicle {
  const model = getModel(modelId);
  return {
    uid: opts.id ?? uid('car'),
    modelId,
    condition: opts.condition ?? 100,
    mileage: opts.mileage ?? 0,
    upgrades: { ...(opts.upgrades ?? {}) },
    visual: { ...defaultVisual(model), ...(opts.visual ?? {}) },
    hiddenDamage: opts.hiddenDamage ?? 0,
    hiddenDamageKnown: false,
    purchasePrice: opts.purchasePrice ?? 0,
    invested: 0,
    investedVisual: 0,
    repairSpent: 0,
    acquiredAt: opts.acquiredAt ?? Date.now(),
    races: 0,
    wins: 0,
  };
}

export function displayName(v: OwnedVehicle | VehicleModel): string {
  const model = 'modelId' in v ? getModel(v.modelId) : v;
  if ('nickname' in v && v.nickname) return v.nickname;
  return `${model.make} ${model.model}`;
}
