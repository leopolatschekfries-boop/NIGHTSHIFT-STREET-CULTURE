import type { BodyShape, BodyStyle, VehicleModel } from '../types';

/**
 * Vehicle database. All makes and models are fictional; they are inspired by real-world
 * *segments* only. Every model gets its own silhouette parameters so the procedural renderer
 * draws a clearly distinguishable car.
 */

const STYLE_DEFAULTS: Record<BodyStyle, Omit<BodyShape, 'defaultPaint'>> = {
  hatch:    { style: 'hatch',    length: 3.9, width: 1.68, height: 0.42, cabinStart: 0.30, cabinEnd: 0.92, roofFlat: 0.75, rake: 0.55, tail: 0.95, hoodHeight: 0.56, wheelSize: 0.30, frontAxle: 0.16, rearAxle: 0.82 },
  coupe:    { style: 'coupe',    length: 4.45, width: 1.73, height: 0.36, cabinStart: 0.38, cabinEnd: 0.80, roofFlat: 0.45, rake: 0.65, tail: 0.45, hoodHeight: 0.52, wheelSize: 0.30, frontAxle: 0.17, rearAxle: 0.79 },
  sedan:    { style: 'sedan',    length: 4.6, width: 1.76, height: 0.40, cabinStart: 0.33, cabinEnd: 0.78, roofFlat: 0.6, rake: 0.6, tail: 0.55, hoodHeight: 0.54, wheelSize: 0.29, frontAxle: 0.17, rearAxle: 0.78 },
  wagon:    { style: 'wagon',    length: 4.8, width: 1.78, height: 0.42, cabinStart: 0.32, cabinEnd: 0.95, roofFlat: 0.9, rake: 0.55, tail: 0.9, hoodHeight: 0.54, wheelSize: 0.29, frontAxle: 0.16, rearAxle: 0.80 },
  muscle:   { style: 'muscle',   length: 4.85, width: 1.88, height: 0.36, cabinStart: 0.45, cabinEnd: 0.80, roofFlat: 0.55, rake: 0.6, tail: 0.5, hoodHeight: 0.62, wheelSize: 0.31, frontAxle: 0.17, rearAxle: 0.79 },
  roadster: { style: 'roadster', length: 4.0, width: 1.68, height: 0.30, cabinStart: 0.45, cabinEnd: 0.68, roofFlat: 0.2, rake: 0.7, tail: 0.4, hoodHeight: 0.60, wheelSize: 0.31, frontAxle: 0.18, rearAxle: 0.79 },
  sports:   { style: 'sports',   length: 4.35, width: 1.80, height: 0.33, cabinStart: 0.36, cabinEnd: 0.78, roofFlat: 0.35, rake: 0.75, tail: 0.3, hoodHeight: 0.46, wheelSize: 0.33, frontAxle: 0.17, rearAxle: 0.80 },
  supercar: { style: 'supercar', length: 4.55, width: 1.98, height: 0.29, cabinStart: 0.28, cabinEnd: 0.76, roofFlat: 0.3, rake: 0.8, tail: 0.25, hoodHeight: 0.40, wheelSize: 0.36, frontAxle: 0.17, rearAxle: 0.79 },
  rally:    { style: 'rally',    length: 4.4, width: 1.74, height: 0.40, cabinStart: 0.34, cabinEnd: 0.80, roofFlat: 0.65, rake: 0.6, tail: 0.6, hoodHeight: 0.55, wheelSize: 0.30, frontAxle: 0.17, rearAxle: 0.79 },
  kei:      { style: 'kei',      length: 3.3, width: 1.40, height: 0.34, cabinStart: 0.36, cabinEnd: 0.80, roofFlat: 0.2, rake: 0.6, tail: 0.45, hoodHeight: 0.62, wheelSize: 0.30, frontAxle: 0.17, rearAxle: 0.81 },
};

function body(style: BodyStyle, defaultPaint: string, overrides: Partial<BodyShape> = {}): BodyShape {
  return { ...STYLE_DEFAULTS[style], defaultPaint, ...overrides };
}

export const VEHICLES: VehicleModel[] = [
  /* ============================== CLASS D ============================== */
  {
    id: 'kaizen_civra_sr', make: 'Kaizen', model: 'Civra SR', year: 1991, segment: 'Japanese Compact',
    class: 'D', rarity: 'common', basePrice: 3400, engine: '1.6 I4 16V', hp: 108, torque: 138, weight: 930,
    drivetrain: 'FWD', gearbox: '5-speed manual', gears: 5, handling: 52, braking: 40, traction: 42, dragArea: 0.66,
    tuningPotential: 78, unlockLevel: 1, district: 'industrial',
    description: 'Leicht, ehrlich, unkaputtbar. Jede Legende fängt irgendwo an.',
    body: body('hatch', '#b8212e', { length: 3.95, cabinStart: 0.31, rake: 0.5 }),
  },
  {
    id: 'aurel_105_gti', make: 'Aurel', model: '105 GTi', year: 1988, segment: 'European Hot Hatch',
    class: 'D', rarity: 'uncommon', basePrice: 4300, engine: '1.9 I4 8V', hp: 122, torque: 160, weight: 950,
    drivetrain: 'FWD', gearbox: '5-speed manual', gears: 5, handling: 58, braking: 42, traction: 44, dragArea: 0.68,
    tuningPotential: 62, unlockLevel: 1, district: 'industrial',
    description: 'Französischer Kurvenwetzer mit nervösem Heck und viel Charakter.',
    body: body('hatch', '#f5f6f7', { length: 3.7, height: 0.43, cabinStart: 0.33, tail: 1, roofFlat: 0.85 }),
  },
  {
    id: 'hayate_kestrel_ae', make: 'Hayate', model: 'Kestrel AE', year: 1985, segment: 'Japanese Drift Coupe',
    class: 'D', rarity: 'uncommon', basePrice: 5600, engine: '1.6 I4 Twin-Cam', hp: 128, torque: 149, weight: 945,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 60, braking: 40, traction: 40, dragArea: 0.64,
    tuningPotential: 85, unlockLevel: 2, district: 'industrial',
    description: 'Hinterradantrieb, kurzer Radstand, Klappscheinwerfer. Die Bergstraßen-Ikone.',
    body: body('coupe', '#f2f2ee', { length: 4.2, height: 0.38, popups: true, tail: 0.85, roofFlat: 0.7, stripe: true }),
  },
  {
    id: 'brennwerk_318', make: 'Brennwerk', model: '318is Coupe', year: 1993, segment: 'Older German Coupe',
    class: 'D', rarity: 'common', basePrice: 4100, engine: '1.8 I4 16V', hp: 140, torque: 175, weight: 1210,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 55, braking: 48, traction: 46, dragArea: 0.62,
    tuningPotential: 70, unlockLevel: 1, district: 'industrial',
    description: 'Solides deutsches Coupé mit Hinterradantrieb. Perfekte Basis für den Einstieg.',
    body: body('coupe', '#2a4c7a', { length: 4.43, height: 0.38, cabinStart: 0.36, tail: 0.55, roofFlat: 0.55 }),
  },
  {
    id: 'nordvik_240', make: 'Nordvik', model: '240 Estate', year: 1989, segment: 'Swedish Brick',
    class: 'D', rarity: 'common', basePrice: 2800, engine: '2.3 I4', hp: 116, torque: 185, weight: 1320,
    drivetrain: 'RWD', gearbox: '4-speed manual', gears: 4, handling: 38, braking: 38, traction: 44, dragArea: 0.82,
    tuningPotential: 74, unlockLevel: 1, district: 'industrial',
    description: 'Ein Ziegelstein auf Rädern. Langsam, aber sie fahren für immer.',
    body: body('wagon', '#5d6b53', { length: 4.79, height: 0.46, roofFlat: 1, rake: 0.4, tail: 1, hoodHeight: 0.58 }),
  },
  {
    id: 'mameru_cappo', make: 'Mameru', model: 'Cappo', year: 1993, segment: 'Kei Roadster',
    class: 'D', rarity: 'rare', basePrice: 5200, engine: '0.66 I3 Turbo', hp: 64, torque: 85, weight: 700,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 70, braking: 45, traction: 40, dragArea: 0.5,
    tuningPotential: 55, unlockLevel: 3, district: 'industrial',
    description: 'Winzig, mit Mittelmotor und Flügeltüren. Pures Grinsen pro PS.',
    body: body('kei', '#e3b81e', { sideVent: true }),
  },

  /* ============================== CLASS C ============================== */
  {
    id: 'brennwerk_328', make: 'Brennwerk', model: '328 Coupe', year: 1996, segment: 'Older German Coupe',
    class: 'C', rarity: 'common', basePrice: 8500, engine: '2.8 I6 24V', hp: 193, torque: 280, weight: 1320,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 60, braking: 55, traction: 50, dragArea: 0.62,
    tuningPotential: 72, unlockLevel: 3, district: 'industrial',
    description: 'Der seidige Reihensechser macht dieses Coupé zum Liebling der Szene.',
    body: body('coupe', '#3d3f44', { length: 4.43, height: 0.37, cabinStart: 0.37, tail: 0.5 }),
  },
  {
    id: 'kazeno_mr5', make: 'Kazeno', model: 'MR-5', year: 1994, segment: 'Japanese Roadster',
    class: 'C', rarity: 'common', basePrice: 9200, engine: '1.8 I4', hp: 131, torque: 155, weight: 990,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 74, braking: 54, traction: 50, dragArea: 0.6,
    tuningPotential: 80, unlockLevel: 4, district: 'industrial',
    description: 'Leichtbau-Roadster mit perfekter Balance. Weniger ist mehr.',
    body: body('roadster', '#1f5b3a', { popups: true }),
  },
  {
    id: 'kaizen_civra_rs', make: 'Kaizen', model: 'Civra Type-RS', year: 1999, segment: 'Japanese Sport Compact',
    class: 'C', rarity: 'uncommon', basePrice: 14500, engine: '1.8 I4 VTEC-style', hp: 185, torque: 178, weight: 1080,
    drivetrain: 'FWD', gearbox: '5-speed close-ratio', gears: 5, handling: 70, braking: 58, traction: 52, dragArea: 0.62,
    tuningPotential: 82, unlockLevel: 5, district: 'downtown',
    description: 'Hochdrehzahl-Saugmotor bis 9.000/min. Das Sport-Compact schlechthin.',
    body: body('hatch', '#f5f6f7', { length: 4.15, cabinStart: 0.30, rake: 0.62, factorySpoiler: 1, stripe: true }),
  },
  {
    id: 'hayate_silvra_k', make: 'Hayate', model: 'Silvra K', year: 1995, segment: 'Japanese Drift Coupe',
    class: 'C', rarity: 'uncommon', basePrice: 13200, engine: '2.0 I4 Turbo', hp: 220, torque: 275, weight: 1230,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 64, braking: 54, traction: 47, dragArea: 0.62,
    tuningPotential: 90, unlockLevel: 5, district: 'industrial',
    description: 'Turbo, Hinterradantrieb, Sperrdiff-fähig. Geboren zum Driften.',
    body: body('coupe', '#8b939e', { length: 4.5, popups: true, cabinStart: 0.40, roofFlat: 0.4 }),
  },
  {
    id: 'valdorf_190_evo', make: 'Valdorf', model: '190 E Evo', year: 1990, segment: 'German Executive Sedan',
    class: 'C', rarity: 'rare', basePrice: 16800, engine: '2.5 I4 16V', hp: 235, torque: 245, weight: 1340,
    drivetrain: 'RWD', gearbox: '5-speed dogleg', gears: 5, handling: 62, braking: 58, traction: 52, dragArea: 0.64,
    tuningPotential: 64, unlockLevel: 6, district: 'downtown',
    description: 'Homologations-Limousine mit Kastenkotflügeln und riesigem Flügel.',
    body: body('sedan', '#1c2027', { length: 4.45, fenderFlares: true, factorySpoiler: 3 }),
  },
  {
    id: 'ironside_stallion', make: 'Ironside', model: 'Stallion GT', year: 1995, segment: 'American Muscle Car',
    class: 'C', rarity: 'common', basePrice: 11000, engine: '5.0 V8', hp: 218, torque: 390, weight: 1510,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 48, braking: 46, traction: 44, dragArea: 0.72,
    tuningPotential: 86, unlockLevel: 4, district: 'industrial',
    description: 'Günstiger V8-Bumms aus Detroit-Tradition. Geradeaus ein Monster.',
    body: body('muscle', '#c8462b', { length: 4.6, cabinStart: 0.42, roofFlat: 0.5, hoodScoop: true }),
  },

  /* ============================== CLASS B ============================== */
  {
    id: 'ronin_lancet_evo', make: 'Ronin', model: 'Lancet Evo V', year: 1998, segment: 'Rally Sedan',
    class: 'B', rarity: 'rare', basePrice: 34000, engine: '2.0 I4 Turbo', hp: 280, torque: 373, weight: 1360,
    drivetrain: 'AWD', gearbox: '5-speed manual', gears: 5, handling: 72, braking: 66, traction: 80, dragArea: 0.7,
    tuningPotential: 88, unlockLevel: 8, district: 'downtown',
    description: 'Allrad, Turbo, Rallye-Gene. Klebt bei jedem Wetter auf der Straße.',
    body: body('rally', '#b9bdc4', { length: 4.35, factorySpoiler: 3, hoodScoop: true, fenderFlares: true }),
  },
  {
    id: 'orion_vexa_sti', make: 'Orion', model: 'Vexa STi', year: 2004, segment: 'Rally Sedan',
    class: 'B', rarity: 'uncommon', basePrice: 31500, engine: '2.5 Boxer Turbo', hp: 300, torque: 407, weight: 1470,
    drivetrain: 'AWD', gearbox: '6-speed manual', gears: 6, handling: 68, braking: 66, traction: 78, dragArea: 0.7,
    tuningPotential: 84, unlockLevel: 8, district: 'downtown',
    description: 'Boxer-Grollen, goldene Felgen-Tradition, symmetrischer Allrad.',
    body: body('rally', '#1d3f8f', { length: 4.45, factorySpoiler: 3, hoodScoop: true, roofLight: false }),
  },
  {
    id: 'hayate_silvra_s2', make: 'Hayate', model: 'Silvra S2 Spec-R', year: 2002, segment: 'Japanese Drift Coupe',
    class: 'B', rarity: 'uncommon', basePrice: 27500, engine: '2.0 I4 Turbo', hp: 250, torque: 275, weight: 1240,
    drivetrain: 'RWD', gearbox: '6-speed manual', gears: 6, handling: 72, braking: 60, traction: 54, dragArea: 0.6,
    tuningPotential: 92, unlockLevel: 9, district: 'mountain',
    description: 'Die Spitze der Silvra-Linie. Leicht, ausbalanciert, endlos tunebar.',
    body: body('coupe', '#e0d24a', { length: 4.45, cabinStart: 0.40, roofFlat: 0.35, rake: 0.72, factorySpoiler: 1 }),
  },
  {
    id: 'brennwerk_m32', make: 'Brennwerk', model: 'M-Coupe 3.2', year: 2001, segment: 'German Sports Coupe',
    class: 'B', rarity: 'rare', basePrice: 44000, engine: '3.2 I6 24V', hp: 343, torque: 365, weight: 1495,
    drivetrain: 'RWD', gearbox: '6-speed manual', gears: 6, handling: 74, braking: 72, traction: 60, dragArea: 0.63,
    tuningPotential: 70, unlockLevel: 10, district: 'downtown',
    description: 'Hochdrehender Reihensechser, ausgestellte Backen, vier Endrohre. Ein Klassiker.',
    body: body('coupe', '#2a5fb4', { length: 4.49, fenderFlares: true, cabinStart: 0.38 }),
  },
  {
    id: 'ironside_thunderbolt', make: 'Ironside', model: 'Thunderbolt 440', year: 1970, segment: 'Classic Muscle',
    class: 'B', rarity: 'rare', basePrice: 52000, engine: '7.2 V8', hp: 375, torque: 650, weight: 1720,
    drivetrain: 'RWD', gearbox: '4-speed manual', gears: 4, handling: 40, braking: 38, traction: 42, dragArea: 0.82,
    tuningPotential: 90, unlockLevel: 11, district: 'downtown',
    description: 'Big-Block-Legende. Lenkt wie ein Schiff, beschleunigt wie eine Rakete.',
    body: body('muscle', '#14161a', { length: 5.25, cabinStart: 0.47, roofFlat: 0.7, hoodScoop: true, stripe: true }),
  },
  {
    id: 'kessler_964', make: 'Kessler', model: '964 Carrera', year: 1991, segment: 'European Sports Car',
    class: 'B', rarity: 'rare', basePrice: 58000, engine: '3.6 Flat-6', hp: 250, torque: 310, weight: 1380,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 70, braking: 72, traction: 66, dragArea: 0.6,
    tuningPotential: 66, unlockLevel: 12, district: 'luxury',
    description: 'Heckmotor-Ikone. Fordernd am Limit, belohnend für Könner.',
    body: body('sports', '#9e1b22', { length: 4.25, height: 0.36, cabinStart: 0.38, cabinEnd: 0.82, roofFlat: 0.2, rake: 0.6, tail: 0.15, hoodHeight: 0.5, factorySpoiler: 2 }),
  },
  {
    id: 'aurel_r5_rallye', make: 'Aurel', model: 'R5 Turbo Rallye', year: 1982, segment: 'Classic Rally Car',
    class: 'B', rarity: 'epic', basePrice: 48000, engine: '1.4 I4 Turbo (mid)', hp: 210, torque: 250, weight: 970,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 68, braking: 58, traction: 56, dragArea: 0.68,
    tuningPotential: 72, unlockLevel: 13, district: 'mountain',
    description: 'Mittelmotor im Kleinwagen-Kleid. Gruppe-B-Wahnsinn für die Straße.',
    body: body('hatch', '#2b6cd4', { length: 3.66, height: 0.43, fenderFlares: true, sideVent: true, roofLight: true, stripe: true }),
  },

  /* ============================== CLASS A ============================== */
  {
    id: 'hayate_raijin_r34', make: 'Hayate', model: 'Raijin GT-R V-Spec', year: 1999, segment: 'Japanese Super Coupe',
    class: 'A', rarity: 'epic', basePrice: 128000, engine: '2.6 I6 Twin-Turbo', hp: 330, torque: 392, weight: 1560,
    drivetrain: 'AWD', gearbox: '6-speed manual', gears: 6, handling: 76, braking: 74, traction: 84, dragArea: 0.66,
    tuningPotential: 100, unlockLevel: 15, district: 'mountain',
    description: 'Godzilla. Offiziell 330 PS, inoffiziell grenzenloses Potenzial.',
    body: body('coupe', '#3b5ea8', { length: 4.6, height: 0.38, cabinStart: 0.37, roofFlat: 0.6, tail: 0.6, factorySpoiler: 3, fenderFlares: true }),
  },
  {
    id: 'kaizen_supreme_rz', make: 'Kaizen', model: 'Supreme RZ', year: 1997, segment: 'Japanese Grand Tourer',
    class: 'A', rarity: 'rare', basePrice: 98000, engine: '3.0 I6 Twin-Turbo', hp: 326, torque: 441, weight: 1510,
    drivetrain: 'RWD', gearbox: '6-speed manual', gears: 6, handling: 70, braking: 72, traction: 62, dragArea: 0.62,
    tuningPotential: 100, unlockLevel: 14, district: 'downtown',
    description: 'Der Motorblock, der 1.000 PS aushält. Drag-Legende.',
    body: body('sports', '#d96a1d', { length: 4.52, height: 0.36, cabinStart: 0.40, roofFlat: 0.25, factorySpoiler: 4 }),
  },
  {
    id: 'kaizen_nsr', make: 'Kaizen', model: 'NSR Type-S', year: 2002, segment: 'Japanese Mid-Engine',
    class: 'A', rarity: 'epic', basePrice: 142000, engine: '3.2 V6 VTEC-style', hp: 290, torque: 304, weight: 1270,
    drivetrain: 'RWD', gearbox: '6-speed manual', gears: 6, handling: 84, braking: 78, traction: 66, dragArea: 0.58,
    tuningPotential: 72, unlockLevel: 16, district: 'mountain',
    description: 'Aluminium-Monocoque, Mittelmotor, entwickelt mit einem Weltmeister.',
    body: body('supercar', '#c41e2a', { length: 4.43, height: 0.31, cabinStart: 0.30, cabinEnd: 0.76, sideVent: true, popups: true }),
  },
  {
    id: 'ironside_cobrax', make: 'Ironside', model: 'Cobrax V10', year: 2003, segment: 'American Super Roadster',
    class: 'A', rarity: 'rare', basePrice: 112000, engine: '8.3 V10', hp: 500, torque: 712, weight: 1560,
    drivetrain: 'RWD', gearbox: '6-speed manual', gears: 6, handling: 62, braking: 70, traction: 54, dragArea: 0.72,
    tuningPotential: 70, unlockLevel: 15, district: 'downtown',
    description: 'Ein riesiger V10 mit einem Auto drumherum. Respekt ist Pflicht.',
    body: body('roadster', '#1a3fb0', { length: 4.46, height: 0.31, cabinStart: 0.52, cabinEnd: 0.74, hoodHeight: 0.66, stripe: true, sideVent: true, frontAxle: 0.2 }),
  },
  {
    id: 'halcyon_exige', make: 'Halcyon', model: 'Exige Sport 350', year: 2016, segment: 'British Lightweight',
    class: 'A', rarity: 'rare', basePrice: 96000, engine: '3.5 V6 Supercharged', hp: 350, torque: 400, weight: 1125,
    drivetrain: 'RWD', gearbox: '6-speed manual', gears: 6, handling: 88, braking: 80, traction: 68, dragArea: 0.58,
    tuningPotential: 60, unlockLevel: 17, district: 'mountain',
    description: 'Federgewicht mit Kompressor. Auf der Bergstraße kaum zu schlagen.',
    body: body('sports', '#e6e04a', { length: 4.08, height: 0.32, cabinStart: 0.30, cabinEnd: 0.76, tail: 0.3, factorySpoiler: 3, sideVent: true }),
  },
  {
    id: 'valdorf_rs6', make: 'Valdorf', model: 'RS 6 Avant', year: 2016, segment: 'German Super Estate',
    class: 'A', rarity: 'uncommon', basePrice: 152000, engine: '4.0 V8 Twin-Turbo', hp: 560, torque: 700, weight: 1950,
    drivetrain: 'AWD', gearbox: '8-speed automatic', gears: 8, handling: 66, braking: 76, traction: 82, dragArea: 0.78,
    tuningPotential: 80, unlockLevel: 18, district: 'luxury',
    description: 'Familienkombi mit Supersportler-Herz. Der Wolf im Schafspelz.',
    body: body('wagon', '#5a5f66', { length: 4.98, height: 0.40, roofFlat: 0.85, rake: 0.65, tail: 0.8, fenderFlares: true }),
  },
  {
    id: 'brennwerk_m5_v10', make: 'Brennwerk', model: 'M-Five V10', year: 2006, segment: 'German Executive Sedan',
    class: 'A', rarity: 'rare', basePrice: 118000, engine: '5.0 V10', hp: 507, torque: 520, weight: 1830,
    drivetrain: 'RWD', gearbox: '7-speed SMG', gears: 7, handling: 68, braking: 74, traction: 58, dragArea: 0.7,
    tuningPotential: 68, unlockLevel: 16, district: 'luxury',
    description: 'Ein Formel-inspirierter V10 in der Business-Limousine. Wahnsinn im Anzug.',
    body: body('sedan', '#26313f', { length: 4.86, height: 0.39 }),
  },

  /* ============================== CLASS S ============================== */
  {
    id: 'hayate_raijin_r35', make: 'Hayate', model: 'Raijin GT-R Nismo-R', year: 2020, segment: 'Japanese Supercar',
    class: 'S', rarity: 'epic', basePrice: 310000, engine: '3.8 V6 Twin-Turbo', hp: 600, torque: 652, weight: 1720,
    drivetrain: 'AWD', gearbox: '6-speed dual-clutch', gears: 6, handling: 82, braking: 86, traction: 90, dragArea: 0.66,
    tuningPotential: 90, unlockLevel: 22, district: 'luxury',
    description: 'Digitale Brutalität. Launch-Control, Allrad und kein Erbarmen.',
    body: body('coupe', '#e8e9eb', { length: 4.71, height: 0.37, cabinStart: 0.36, roofFlat: 0.4, rake: 0.72, factorySpoiler: 3 }),
  },
  {
    id: 'kessler_991_gtr', make: 'Kessler', model: '991 GT-R', year: 2018, segment: 'European Track Car',
    class: 'S', rarity: 'epic', basePrice: 395000, engine: '4.0 Flat-6', hp: 520, torque: 470, weight: 1430,
    drivetrain: 'RWD', gearbox: '7-speed PDK', gears: 7, handling: 92, braking: 92, traction: 78, dragArea: 0.62,
    tuningPotential: 58, unlockLevel: 24, district: 'luxury',
    description: 'Ein Rennwagen mit Nummernschild. 9.000 Umdrehungen Saugmotor-Poesie.',
    body: body('sports', '#c0c4c9', { length: 4.56, height: 0.34, cabinStart: 0.38, cabinEnd: 0.82, roofFlat: 0.2, tail: 0.15, factorySpoiler: 4, sideVent: true }),
  },
  {
    id: 'halcyon_vanta', make: 'Halcyon', model: 'Vanta V8', year: 2019, segment: 'British Supercar',
    class: 'S', rarity: 'epic', basePrice: 540000, engine: '4.0 V8 Twin-Turbo', hp: 710, torque: 770, weight: 1340,
    drivetrain: 'RWD', gearbox: '7-speed dual-clutch', gears: 7, handling: 90, braking: 92, traction: 76, dragArea: 0.6,
    tuningPotential: 62, unlockLevel: 26, district: 'luxury',
    description: 'Kohlefaser-Wanne, aktive Aerodynamik, Flügeltüren. Pure Wissenschaft.',
    body: body('supercar', '#ff7a2a', { length: 4.54, height: 0.28, cabinStart: 0.30, cabinEnd: 0.75, sideVent: true }),
  },
  {
    id: 'marchetti_furia', make: 'Marchetti', model: 'Furia V12', year: 2015, segment: 'Italian Supercar',
    class: 'S', rarity: 'legendary', basePrice: 680000, engine: '6.5 V12', hp: 740, torque: 690, weight: 1575,
    drivetrain: 'AWD', gearbox: '7-speed ISR', gears: 7, handling: 84, braking: 90, traction: 86, dragArea: 0.66,
    tuningPotential: 60, unlockLevel: 28, district: 'luxury',
    description: 'Keilform, Scherentüren, V12-Schrei. Ein Poster an der Wand – jetzt in deiner Garage.',
    body: body('supercar', '#7ad62a', { length: 4.78, height: 0.27, cabinStart: 0.27, cabinEnd: 0.74, rake: 0.88, sideVent: true }),
  },

  /* ============================== CLASS X ============================== */
  {
    id: 'kaizen_2000gt', make: 'Kaizen', model: '2000GT Shiro', year: 1968, segment: 'Japanese Classic GT',
    class: 'X', rarity: 'legendary', basePrice: 1450000, engine: '2.0 I6 DOHC', hp: 150, torque: 175, weight: 1120,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 62, braking: 46, traction: 50, dragArea: 0.58,
    tuningPotential: 40, unlockLevel: 20, district: 'luxury',
    description: 'Nur eine Handvoll wurden je gebaut. Kein Rennwagen – ein Kunstwerk.',
    body: body('coupe', '#f2f0ea', { length: 4.18, height: 0.32, cabinStart: 0.48, cabinEnd: 0.80, roofFlat: 0.3, tail: 0.3, hoodHeight: 0.58, popups: true }),
  },
  {
    id: 'marchetti_288_evo', make: 'Marchetti', model: '288 Evoluzione', year: 1987, segment: 'Classic Supercar',
    class: 'X', rarity: 'legendary', basePrice: 2200000, engine: '2.9 V8 Twin-Turbo', hp: 650, torque: 645, weight: 1100,
    drivetrain: 'RWD', gearbox: '5-speed manual', gears: 5, handling: 80, braking: 78, traction: 70, dragArea: 0.62,
    tuningPotential: 50, unlockLevel: 32, district: 'luxury',
    description: 'Gruppe-B-Prototyp, nie homologiert. Das heiligste Auto der Szene.',
    body: body('supercar', '#b80f17', { length: 4.48, height: 0.30, cabinStart: 0.30, cabinEnd: 0.76, factorySpoiler: 3, sideVent: true, rake: 0.75 }),
  },
  {
    id: 'velox_nocturne', make: 'Velox', model: 'Nocturne', year: 2023, segment: 'Hypercar',
    class: 'X', rarity: 'legendary', basePrice: 3600000, engine: '5.0 V8 Quad-Turbo Hybrid', hp: 1500, torque: 1600, weight: 1480,
    drivetrain: 'AWD', gearbox: '7-speed dual-clutch', gears: 7, handling: 92, braking: 96, traction: 94, dragArea: 0.62,
    tuningPotential: 40, unlockLevel: 36, district: 'luxury',
    description: 'Das Ende der Nahrungskette. Wer ihn besitzt, besitzt die Nacht.',
    body: body('supercar', '#101317', { length: 4.6, height: 0.27, cabinStart: 0.30, cabinEnd: 0.74, rake: 0.85, sideVent: true, factorySpoiler: 4 }),
  },
];

const BY_ID = new Map(VEHICLES.map((v) => [v.id, v]));

export function getModel(id: string): VehicleModel {
  const m = BY_ID.get(id);
  if (!m) throw new Error(`Unknown vehicle model: ${id}`);
  return m;
}

export function hasModel(id: string): boolean {
  return BY_ID.has(id);
}

export const STARTER_MODEL_ID = 'kaizen_civra_sr';
