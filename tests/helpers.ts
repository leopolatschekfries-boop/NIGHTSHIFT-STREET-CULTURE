import { createNewSave } from '../src/systems/SaveFactory';
import { createVehicle } from '../src/vehicles/VehicleFactory';
import type { SaveData } from '../src/types';

export const NOW = new Date(2026, 11, 1, 22, 0, 0).getTime();

export function freshSave(overrides: (s: SaveData) => void = () => {}): SaveData {
  const s = createNewSave(NOW, 12345);
  overrides(s);
  return s;
}

export function giveCar(s: SaveData, modelId: string, condition = 100) {
  const v = createVehicle(modelId, { condition, acquiredAt: NOW });
  s.garage.vehicles.push(v);
  return v;
}
