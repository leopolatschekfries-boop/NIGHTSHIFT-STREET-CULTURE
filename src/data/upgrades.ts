import type { SpoilerStyle, UpgradeGroup, UpgradePart, UpgradePartId, VehicleClass, VisualConfig, WheelStyle } from '../types';

/**
 * Performance parts. Costs are *base* costs; the final price is multiplied by the
 * vehicle-class factor in `CLASS_COST_MULTIPLIER` (parts for a supercar cost more).
 * `power`, `torque`, `weight` are fractional; rating mods are points on a 0..100 scale.
 */
export const UPGRADE_PARTS: UpgradePart[] = [
  /* ------------------------------ ENGINE ------------------------------ */
  {
    id: 'ecu', group: 'engine', name: 'ECU Tuning', description: 'Neues Kennfeld für Zündung und Einspritzung.',
    levels: [
      { name: 'Stage 1 Map', cost: 600, level: 1, district: 'industrial', mods: { power: 0.05, torque: 0.04 } },
      { name: 'Stage 2 Map', cost: 1500, level: 5, district: 'downtown', mods: { power: 0.08, torque: 0.07, reliability: -2 } },
      { name: 'Custom Dyno Tune', cost: 3400, level: 10, district: 'downtown', mods: { power: 0.11, torque: 0.10, reliability: -3 } },
    ],
  },
  {
    id: 'intake', group: 'engine', name: 'Intake', description: 'Mehr Luft, mehr Leistung.',
    levels: [
      { name: 'Cold Air Intake', cost: 450, level: 1, district: 'industrial', mods: { power: 0.03 } },
      { name: 'Individual Throttle Bodies', cost: 2000, level: 7, district: 'downtown', mods: { power: 0.06, torque: 0.02 } },
    ],
  },
  {
    id: 'exhaust', group: 'engine', name: 'Exhaust', description: 'Freier Abgasfluss und ein Sound, der Köpfe dreht.',
    levels: [
      { name: 'Cat-Back System', cost: 700, level: 1, district: 'industrial', mods: { power: 0.03, comfort: -3 } },
      { name: 'Headers + Downpipe', cost: 1700, level: 4, district: 'industrial', mods: { power: 0.05, torque: 0.03, comfort: -6 } },
      { name: 'Titanium Race Exhaust', cost: 3800, level: 9, district: 'downtown', mods: { power: 0.07, torque: 0.04, weight: -0.008, comfort: -12 } },
    ],
  },
  {
    id: 'camshaft', group: 'engine', name: 'Camshaft', description: 'Schärfere Nocken für mehr Drehzahl.',
    requires: ['ecu'],
    levels: [
      { name: 'Fast Road Cams', cost: 1300, level: 3, district: 'industrial', mods: { power: 0.05, torque: 0.02 } },
      { name: 'Race Cams', cost: 3000, level: 9, district: 'downtown', mods: { power: 0.09, torque: -0.01, reliability: -3, comfort: -6 } },
    ],
  },
  {
    id: 'cooling', group: 'engine', name: 'Cooling Upgrade', description: 'Hält den Motor auch unter Last kühl. Erhöht die Zuverlässigkeit.',
    levels: [
      { name: 'Aluminium Radiator', cost: 800, level: 2, district: 'industrial', mods: { reliability: 6 } },
      { name: 'Race Cooling Pack', cost: 2100, level: 8, district: 'downtown', mods: { reliability: 12, weight: -0.003 } },
    ],
  },
  {
    id: 'turbo', group: 'engine', name: 'Turbocharger', description: 'Zwangsbeatmung. Massiver Leistungsschub, belastet aber den Motor.',
    requires: ['ecu'],
    levels: [
      { name: 'Bolt-On Turbo Kit', cost: 4800, level: 4, district: 'industrial', mods: { power: 0.18, torque: 0.22, reliability: -7, weight: 0.01 } },
      { name: 'Big Single Turbo', cost: 9800, level: 11, district: 'downtown', mods: { power: 0.32, torque: 0.34, reliability: -12, weight: 0.012 } },
      { name: 'Twin-Scroll Race Turbo', cost: 19500, level: 17, district: 'mountain', mods: { power: 0.46, torque: 0.45, reliability: -18, weight: 0.015 } },
    ],
  },
  {
    id: 'intercooler', group: 'engine', name: 'Intercooler', description: 'Kühlt die Ladeluft – mehr Leistung, weniger Hitzestress.',
    requires: ['turbo'],
    levels: [
      { name: 'Front-Mount Intercooler', cost: 1600, level: 5, district: 'industrial', mods: { power: 0.03, reliability: 5 } },
      { name: 'Race Intercooler', cost: 3600, level: 12, district: 'downtown', mods: { power: 0.05, reliability: 8 } },
    ],
  },
  {
    id: 'engine', group: 'engine', name: 'Engine Upgrade', description: 'Geschmiedete Innereien und mehr Hubraum.',
    levels: [
      { name: 'Forged Internals', cost: 6200, level: 8, district: 'downtown', mods: { power: 0.06, reliability: 12 } },
      { name: 'Stroker Build', cost: 15500, level: 14, district: 'mountain', mods: { power: 0.12, torque: 0.15, reliability: 4 } },
    ],
  },

  /* ------------------------------ CHASSIS ------------------------------ */
  {
    id: 'suspension', group: 'chassis', name: 'Suspension', description: 'Vom straffen Sportfahrwerk bis zum Rennfahrwerk.',
    levels: [
      { name: 'Sport Suspension', cost: 900, level: 1, district: 'industrial', mods: { handling: 6, comfort: -5 } },
      { name: 'Coilovers', cost: 2200, level: 4, district: 'industrial', mods: { handling: 10, traction: 2, comfort: -10 } },
      { name: 'Adjustable Suspension', cost: 4200, level: 9, district: 'downtown', mods: { handling: 14, traction: 4, comfort: -12 } },
      { name: 'Racing Suspension', cost: 8200, level: 15, district: 'mountain', mods: { handling: 19, traction: 6, comfort: -22 } },
    ],
  },
  {
    id: 'antiRoll', group: 'chassis', name: 'Anti-Roll Bars', description: 'Weniger Seitenneigung, präzisere Kurvenfahrt.',
    levels: [
      { name: 'Sport Anti-Roll Bars', cost: 650, level: 2, district: 'industrial', mods: { handling: 4 } },
      { name: 'Adjustable Race Bars', cost: 1700, level: 10, district: 'downtown', mods: { handling: 7, traction: 1 } },
    ],
  },

  /* ----------------------------- DRIVETRAIN ---------------------------- */
  {
    id: 'clutch', group: 'drivetrain', name: 'Clutch', description: 'Schnellere, standfestere Kraftübertragung.',
    levels: [
      { name: 'Sport Clutch', cost: 700, level: 2, district: 'industrial', mods: { shift: -0.12, traction: 1 } },
      { name: 'Twin-Plate Clutch', cost: 1900, level: 9, district: 'downtown', mods: { shift: -0.2, traction: 2, comfort: -4 } },
    ],
  },
  {
    id: 'transmission', group: 'drivetrain', name: 'Transmission', description: 'Schnellere Gangwechsel.',
    levels: [
      { name: 'Short-Shift Kit', cost: 600, level: 2, district: 'industrial', mods: { shift: -0.1 } },
      { name: 'Sequential Gearbox', cost: 8800, level: 13, district: 'mountain', mods: { shift: -0.4, comfort: -8 } },
    ],
  },
  {
    id: 'differential', group: 'drivetrain', name: 'Differential', description: 'Sperrdifferenzial für mehr Traktion am Kurvenausgang.',
    levels: [
      { name: '1-Way LSD', cost: 1400, level: 3, district: 'industrial', mods: { traction: 6, handling: 2 } },
      { name: '2-Way Race LSD', cost: 3100, level: 10, district: 'downtown', mods: { traction: 10, handling: 4 } },
    ],
  },
  {
    id: 'gearRatios', group: 'drivetrain', name: 'Gear Ratios', description: 'Kürzere Übersetzung für mehr Durchzug.',
    levels: [
      { name: 'Close-Ratio Gear Set', cost: 1800, level: 6, district: 'downtown', mods: { torque: 0.05, shift: -0.05 } },
      { name: 'Custom Race Ratios', cost: 4400, level: 14, district: 'mountain', mods: { torque: 0.08, shift: -0.08 } },
    ],
  },
  {
    id: 'drivetrainUpgrade', group: 'drivetrain', name: 'Drivetrain Upgrade', description: 'Verstärkte Antriebswellen und Lager.',
    levels: [
      { name: 'Reinforced Driveline', cost: 1500, level: 5, district: 'industrial', mods: { reliability: 5, traction: 3 } },
      { name: 'Racing Driveline', cost: 4600, level: 13, district: 'mountain', mods: { reliability: 6, traction: 6, weight: -0.006 } },
    ],
  },

  /* --------------------------- TIRES & BRAKES -------------------------- */
  {
    id: 'tires', group: 'tires', name: 'Tires', description: 'Der einzige Kontakt zur Straße.',
    levels: [
      { name: 'Street Tires', cost: 500, level: 1, district: 'industrial', mods: { grip: 0.04, traction: 4 } },
      { name: 'Sport Tires', cost: 1300, level: 3, district: 'industrial', mods: { grip: 0.08, traction: 8, handling: 2 } },
      { name: 'Semi Slicks', cost: 2900, level: 8, district: 'downtown', mods: { grip: 0.14, traction: 13, handling: 4, comfort: -10 } },
      { name: 'Racing Tires', cost: 5600, level: 14, district: 'mountain', mods: { grip: 0.2, traction: 18, handling: 6, comfort: -22 } },
    ],
  },
  {
    id: 'brakes', group: 'tires', name: 'Brakes', description: 'Später bremsen heißt schneller sein.',
    levels: [
      { name: 'Brake Upgrade', cost: 900, level: 2, district: 'industrial', mods: { braking: 12 } },
      { name: 'Big Brake Kit', cost: 2600, level: 8, district: 'downtown', mods: { braking: 20, weight: 0.004 } },
      { name: 'Racing Brakes', cost: 6200, level: 15, district: 'mountain', mods: { braking: 28, weight: -0.004 } },
    ],
  },

  /* ------------------------------ WEIGHT ------------------------------- */
  {
    id: 'lightweight', group: 'weight', name: 'Lightweight Parts', description: 'Leichtere Felgen, Batterie und Anbauteile.',
    levels: [
      { name: 'Lightweight Parts', cost: 1100, level: 3, district: 'industrial', mods: { weight: -0.03 } },
      { name: 'Lightweight Pro', cost: 2800, level: 9, district: 'downtown', mods: { weight: -0.05 } },
    ],
  },
  {
    id: 'interior', group: 'weight', name: 'Interior Removal', description: 'Rücksitze, Teppich, Dämmung – alles muss raus.',
    levels: [
      { name: 'Stripped Interior', cost: 600, level: 4, district: 'industrial', mods: { weight: -0.05, comfort: -30 } },
    ],
  },
  {
    id: 'carbon', group: 'weight', name: 'Carbon Components', description: 'Motorhaube, Kofferraum und Dach aus Kohlefaser.',
    levels: [
      { name: 'Carbon Hood & Trunk', cost: 3200, level: 10, district: 'downtown', mods: { weight: -0.035 } },
      { name: 'Full Carbon Body', cost: 9500, level: 18, district: 'luxury', mods: { weight: -0.07 } },
    ],
  },
];

export const UPGRADE_GROUPS: { id: UpgradeGroup; name: string }[] = [
  { id: 'engine', name: 'Motor' },
  { id: 'chassis', name: 'Fahrwerk' },
  { id: 'drivetrain', name: 'Antrieb' },
  { id: 'tires', name: 'Reifen & Bremsen' },
  { id: 'weight', name: 'Gewicht' },
];

/** Tuning parts for expensive cars cost more. */
export const CLASS_COST_MULTIPLIER: Record<VehicleClass, number> = {
  D: 1, C: 1.5, B: 2.4, A: 3.8, S: 6.2, X: 9,
};

const PART_BY_ID = new Map(UPGRADE_PARTS.map((p) => [p.id, p]));
export function getPart(id: UpgradePartId): UpgradePart {
  const p = PART_BY_ID.get(id);
  if (!p) throw new Error(`Unknown upgrade part ${id}`);
  return p;
}

/* ------------------------------ VISUALS ------------------------------ */

export const PAINT_COLORS: { name: string; hex: string }[] = [
  { name: 'Midnight Black', hex: '#101317' },
  { name: 'Gunmetal', hex: '#3d434b' },
  { name: 'Silverstone', hex: '#b9bdc4' },
  { name: 'Pearl White', hex: '#f2f2ee' },
  { name: 'Championship White', hex: '#f5f6f7' },
  { name: 'Rosso', hex: '#b8212e' },
  { name: 'Lava Orange', hex: '#ff7a2a' },
  { name: 'Sunburst Yellow', hex: '#e6c62a' },
  { name: 'Lime Rush', hex: '#7ad62a' },
  { name: 'Racing Green', hex: '#1f5b3a' },
  { name: 'Nardo Grey', hex: '#8b939e' },
  { name: 'Bayside Blue', hex: '#2a5fb4' },
  { name: 'Electric Blue', hex: '#37a5ff' },
  { name: 'Neon Cyan', hex: '#49e4e8' },
  { name: 'Midnight Purple', hex: '#3e2a6b' },
  { name: 'Candy Magenta', hex: '#b0246f' },
  { name: 'Bronze', hex: '#8c6a3c' },
  { name: 'Olive Drab', hex: '#5d6b53' },
];

export const WHEEL_COLORS: { name: string; hex: string }[] = [
  { name: 'Silber', hex: '#c9ced6' },
  { name: 'Gunmetal', hex: '#4a5059' },
  { name: 'Schwarz matt', hex: '#1b1e23' },
  { name: 'Bronze', hex: '#a07a3d' },
  { name: 'Gold', hex: '#c9a23a' },
  { name: 'Weiß', hex: '#eef0f2' },
  { name: 'Cyan', hex: '#49e4e8' },
  { name: 'Orange', hex: '#ff8a42' },
];

export const WHEEL_STYLES: { id: WheelStyle; name: string; cost: number }[] = [
  { id: 'stock', name: 'Serie', cost: 0 },
  { id: 'fivespoke', name: 'Five-Spoke Sport', cost: 700 },
  { id: 'sixspoke', name: 'Six-Spoke Forged', cost: 1300 },
  { id: 'mesh', name: 'Mesh Classic', cost: 1500 },
  { id: 'deepdish', name: 'Deep Dish', cost: 1800 },
  { id: 'split', name: 'Split Spoke', cost: 2100 },
  { id: 'turbine', name: 'Turbine Aero', cost: 2600 },
];

export const SPOILER_STYLES: { id: SpoilerStyle; name: string; cost: number; handling: number; dragArea: number }[] = [
  { id: 'none', name: 'Kein Spoiler', cost: 0, handling: 0, dragArea: 0 },
  { id: 'lip', name: 'Lip Spoiler', cost: 450, handling: 1, dragArea: 0 },
  { id: 'ducktail', name: 'Ducktail', cost: 750, handling: 2, dragArea: 0.01 },
  { id: 'gtwing', name: 'GT Wing', cost: 1600, handling: 4, dragArea: 0.04 },
  { id: 'swan', name: 'Swan Neck Wing', cost: 2400, handling: 5, dragArea: 0.035 },
];

/** Prices for the remaining visual options (base, before class multiplier sqrt). */
export const VISUAL_COSTS = {
  paint: 900,
  paintFinish: { gloss: 0, metallic: 600, matte: 450 } as Record<VisualConfig['paintFinish'], number>,
  wheelColor: 250,
  rideHeightStep: 400,
  frontLip: 500,
  sideSkirts: 650,
  diffuser: 800,
  exhaustTips: { stock: 0, dual: 300, quad: 550, center: 650 } as Record<VisualConfig['exhaustTips'], number>,
  tintStep: 200,
};

/** Ride height & aero have small functional effects (handling, comfort). */
export const VISUAL_EFFECTS = {
  rideHeightHandling: 1.5,
  rideHeightComfort: -6,
  frontLipHandling: 0.5,
  diffuserHandling: 1,
};
