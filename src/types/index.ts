/* ------------------------------------------------------------------ */
/*  Shared types for NIGHTSHIFT – STREET CULTURE                       */
/* ------------------------------------------------------------------ */

export type VehicleClass = 'D' | 'C' | 'B' | 'A' | 'S' | 'X';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type Drivetrain = 'FWD' | 'RWD' | 'AWD';
export type BodyStyle =
  | 'hatch' | 'coupe' | 'sedan' | 'wagon' | 'muscle' | 'roadster' | 'sports' | 'supercar' | 'rally' | 'kei';
export type DistrictId = 'industrial' | 'downtown' | 'mountain' | 'luxury';
export type ConditionLabel = 'Excellent' | 'Good' | 'Used' | 'Poor' | 'Project Car';

/** Parameters for the procedural side/top view renderer. All values are relative (0..1) to the body box. */
export interface BodyShape {
  style: BodyStyle;
  /** overall length in metres, used for top-down sprite and wheelbase */
  length: number;
  width: number;
  /** body height relative units (0.28 low supercar .. 0.45 boxy hatch) */
  height: number;
  /** cabin start / end as fraction of length (from front) */
  cabinStart: number;
  cabinEnd: number;
  /** roof flatness 0 = curved fastback, 1 = boxy */
  roofFlat: number;
  /** windshield rake 0 upright .. 1 steep */
  rake: number;
  /** rear shape: 0 fastback, 0.5 notch, 1 hatch/estate vertical */
  tail: number;
  /** hood line height relative to body height */
  hoodHeight: number;
  /** wheel radius relative to body height */
  wheelSize: number;
  /** wheel positions as fraction of length */
  frontAxle: number;
  rearAxle: number;
  /** cosmetics baked into the model */
  hoodScoop?: boolean;
  popups?: boolean;
  fenderFlares?: boolean;
  sideVent?: boolean;
  roofLight?: boolean;
  stripe?: boolean;
  /** factory spoiler style index (0 none) */
  factorySpoiler?: number;
  defaultPaint: string;
}

export interface VehicleModel {
  id: string;
  make: string;
  model: string;
  year: number;
  segment: string;
  class: VehicleClass;
  rarity: Rarity;
  /** price of a pristine, stock example in Credits */
  basePrice: number;
  engine: string;
  hp: number;
  torque: number;
  weight: number;
  drivetrain: Drivetrain;
  gearbox: string;
  gears: number;
  /** 0..100 base ratings */
  handling: number;
  braking: number;
  traction: number;
  /** aerodynamic drag area factor (Cd*A, m²) */
  dragArea: number;
  /** 0..100 – scales upgrade gains */
  tuningPotential: number;
  /** player level needed before dealers offer it */
  unlockLevel: number;
  /** dealer district where it appears */
  district: DistrictId;
  description: string;
  body: BodyShape;
}

/* ---------------- Upgrades ---------------- */

export type UpgradeGroup = 'engine' | 'chassis' | 'drivetrain' | 'tires' | 'weight';

export type UpgradePartId =
  | 'ecu' | 'intake' | 'exhaust' | 'camshaft' | 'engine' | 'turbo' | 'intercooler' | 'cooling'
  | 'suspension' | 'antiRoll'
  | 'clutch' | 'transmission' | 'differential' | 'gearRatios' | 'drivetrainUpgrade'
  | 'tires' | 'brakes'
  | 'lightweight' | 'interior' | 'carbon';

export interface StatModifiers {
  /** fractional power gain (0.1 = +10%) */
  power?: number;
  torque?: number;
  /** fractional weight change (-0.05 = 5% lighter) */
  weight?: number;
  handling?: number;
  braking?: number;
  traction?: number;
  /** negative reduces reliability (0..100 scale points) */
  reliability?: number;
  /** shift time multiplier delta (-0.2 = 20% faster) */
  shift?: number;
  /** grip coefficient additive */
  grip?: number;
  /** comfort / daily usability (cosmetic stat) */
  comfort?: number;
}

export interface UpgradeLevel {
  name: string;
  /** base cost before class multiplier */
  cost: number;
  mods: StatModifiers;
  /** player level required */
  level: number;
  /** district that must be unlocked for the tuning shop to stock it */
  district: DistrictId;
}

export interface UpgradePart {
  id: UpgradePartId;
  group: UpgradeGroup;
  name: string;
  description: string;
  levels: UpgradeLevel[];
  /** parts that must be installed (level >= 1) first */
  requires?: UpgradePartId[];
}

export type WheelStyle = 'stock' | 'fivespoke' | 'mesh' | 'sixspoke' | 'deepdish' | 'turbine' | 'split';
export type SpoilerStyle = 'none' | 'lip' | 'ducktail' | 'gtwing' | 'swan';

export interface VisualConfig {
  paint: string;
  paintFinish: 'gloss' | 'matte' | 'metallic';
  wheelStyle: WheelStyle;
  wheelColor: string;
  /** 0 stock .. 3 slammed */
  rideHeight: number;
  frontLip: boolean;
  sideSkirts: boolean;
  spoiler: SpoilerStyle;
  diffuser: boolean;
  exhaustTips: 'stock' | 'dual' | 'quad' | 'center';
  /** 0..3 tint levels */
  tint: number;
}

export type VisualPartId = keyof VisualConfig;

/* ---------------- Owned vehicles ---------------- */

export interface OwnedVehicle {
  uid: string;
  modelId: string;
  condition: number;
  mileage: number;
  upgrades: Partial<Record<UpgradePartId, number>>;
  visual: VisualConfig;
  /** hidden repair debt revealed on purchase (project cars) */
  hiddenDamage: number;
  hiddenDamageKnown: boolean;
  purchasePrice: number;
  /** credits spent on performance parts */
  invested: number;
  /** credits spent on visual parts */
  investedVisual: number;
  /** credits spent on repairs (for profit calculation on sale) */
  repairSpent: number;
  acquiredAt: number;
  races: number;
  wins: number;
  nickname?: string;
}

/* ---------------- Market ---------------- */

export type DealKind = 'bargain' | 'fair' | 'overpriced';

export interface MarketListing {
  id: string;
  district: DistrictId;
  vehicle: OwnedVehicle;
  price: number;
  /** price the vehicle is "worth" at listing time, used to label deals */
  marketValue: number;
  deal: DealKind;
  seller: string;
  sellerMood: number;
  description: string;
  listedAt: number;
  expiresAt: number;
  negotiated: 'none' | 'accepted' | 'rejected';
  inspected: boolean;
}

/* ---------------- Racing ---------------- */

export type RaceMode = 'drag' | 'sprint' | 'circuit' | 'touge' | 'drift' | 'timeattack';
export type AIDifficulty = 'beginner' | 'normal' | 'advanced' | 'expert';

export interface RaceEvent {
  id: string;
  name: string;
  district: DistrictId;
  mode: RaceMode;
  trackId: string;
  difficulty: AIDifficulty;
  opponents: number;
  laps?: number;
  /** drag distance in metres */
  dragDistance?: number;
  /** rewards for 1st place */
  rewardCredits: number;
  rewardRep: number;
  entryFee: number;
  requiredLevel: number;
  /** maximum performance index allowed (undefined = open) */
  maxPI?: number;
  /** PI the opponents are built around */
  opponentPI: number;
  /** medal targets: drift = points, timeattack = seconds */
  targets?: { gold: number; silver: number; bronze: number };
  description: string;
  /** one-time unlock bonus on first win */
  firstWinBonus?: number;
}

export interface RaceResult {
  eventId: string;
  mode: RaceMode;
  vehicleUid: string;
  position: number;
  totalRacers: number;
  time: number;
  bestLap?: number;
  driftScore?: number;
  medal?: 'gold' | 'silver' | 'bronze' | null;
  credits: number;
  rep: number;
  bonuses: { label: string; credits: number; rep: number }[];
  unlocks: string[];
  wear: number;
  personalBest: boolean;
  finishedAt: number;
  dnf?: boolean;
}

/* ---------------- Progression ---------------- */

export interface ChallengeState {
  id: string;
  templateId: string;
  period: 'daily' | 'weekly';
  periodKey: string;
  progress: number;
  target: number;
  claimed: boolean;
}

export interface PlayerStats {
  racesRun: number;
  racesWon: number;
  dragWins: number;
  driftBest: number;
  carsBought: number;
  carsSold: number;
  profitableSales: number;
  totalEarned: number;
  totalSpent: number;
  upgradesInstalled: number;
  turbosInstalled: number;
  visualsApplied: number;
  repairsDone: number;
  meetsAttended: number;
  bargainsBought: number;
  negotiationsWon: number;
  challengesClaimed: number;
  podiums: number;
  goldMedals: number;
  maxHpBuilt: number;
  distanceKm: number;
  perfectLaunches: number;
  restoredProjects: number;
}

export interface Settings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  haptics: boolean;
  units: 'kmh' | 'mph';
  quality: 'high' | 'low';
  controlLayout: 'right' | 'left';
  showFps: boolean;
}

export interface SaveData {
  version: number;
  createdAt: number;
  updatedAt: number;
  player: {
    name: string;
    credits: number;
    rep: number;
    level: number;
  };
  garage: {
    level: number;
    vehicles: OwnedVehicle[];
    activeUid: string | null;
  };
  districts: DistrictId[];
  market: {
    listings: MarketListing[];
    rngState: number;
    lastRefresh: number;
    refreshesToday: { key: string; count: number };
  };
  races: {
    best: Record<string, { time: number; driftScore?: number; medal?: string | null }>;
    wins: Record<string, number>;
    recent: RaceResult[];
    seed: number;
    /** how often each event was completed on `key` day (diminishing repeat rewards) */
    daily: { key: string; counts: Record<string, number> };
  };
  achievements: Record<string, number>;
  challenges: ChallengeState[];
  meets: Record<string, number>;
  stats: PlayerStats;
  settings: Settings;
  /** last wall-clock timestamp seen; used to detect clock rollbacks */
  lastSeen: number;
  seenIntro: boolean;
}

export interface VehicleStats {
  hp: number;
  torque: number;
  weight: number;
  /** 0-100 km/h seconds */
  zeroToHundred: number;
  topSpeed: number;
  handling: number;
  braking: number;
  traction: number;
  reliability: number;
  acceleration: number;
  /** overall performance index 100..999 */
  pi: number;
  grip: number;
  shiftTime: number;
  powerToWeight: number;
  comfort: number;
}
