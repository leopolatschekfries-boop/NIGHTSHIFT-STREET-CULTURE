import type { RaceEvent, RaceMode } from '../types';

export const RACE_MODE_INFO: Record<RaceMode, { name: string; short: string; description: string }> = {
  drag: { name: 'Drag Race', short: 'DRAG', description: 'Gerade Strecke. Perfekter Start und Schalten im grünen Bereich entscheiden.' },
  sprint: { name: 'Sprint', short: 'SPRINT', description: 'Von A nach B gegen mehrere Gegner. Wer zuerst ankommt, gewinnt.' },
  circuit: { name: 'Circuit', short: 'CIRCUIT', description: 'Mehrere Runden auf einem Rundkurs. Konstanz gewinnt Rennen.' },
  touge: { name: 'Touge', short: 'TOUGE', description: 'Eins-gegen-eins auf der Bergstraße. Handling schlägt Leistung.' },
  drift: { name: 'Drift Challenge', short: 'DRIFT', description: 'Punkte für Winkel und Tempo. Halte den Drift für Kombo-Multiplikatoren.' },
  timeattack: { name: 'Time Attack', short: 'TIME', description: 'Allein gegen die Uhr. Jage die Streckenrekorde.' },
};

export const RACE_EVENTS: RaceEvent[] = [
  /* ---------------------------- INDUSTRIAL ---------------------------- */
  {
    id: 'ind_dockside_dash', name: 'Dockside Dash', district: 'industrial', mode: 'sprint', trackId: 'docks_sprint',
    difficulty: 'beginner', opponents: 3, rewardCredits: 900, rewardRep: 90, entryFee: 0, requiredLevel: 1,
    opponentPI: 400, firstWinBonus: 600, description: 'Ein schneller Sprint zwischen Containern und Kränen. Perfekt für Neulinge.',
  },
  {
    id: 'ind_warehouse_quarter', name: 'Warehouse Quarter', district: 'industrial', mode: 'drag', trackId: 'drag_industrial',
    difficulty: 'beginner', opponents: 1, dragDistance: 402, rewardCredits: 700, rewardRep: 70, entryFee: 0, requiredLevel: 1,
    opponentPI: 400, firstWinBonus: 400, description: 'Viertelmeile auf der Zufahrt zur Lagerhalle. Start, schalten, gewinnen.',
  },
  {
    id: 'ind_lot_drift', name: 'Lot Drift', district: 'industrial', mode: 'drift', trackId: 'lot_drift',
    difficulty: 'beginner', opponents: 0, laps: 2, rewardCredits: 1100, rewardRep: 110, entryFee: 0, requiredLevel: 2,
    opponentPI: 0, targets: { bronze: 6000, silver: 14000, gold: 26000 },
    description: 'Leerer Industrieparkplatz, zwei Runden. Zeig, was dein Heck kann.',
  },
  {
    id: 'ind_container_loop', name: 'Container Loop', district: 'industrial', mode: 'circuit', trackId: 'warehouse_loop',
    difficulty: 'normal', opponents: 3, laps: 3, rewardCredits: 1500, rewardRep: 140, entryFee: 100, requiredLevel: 2,
    opponentPI: 440, firstWinBonus: 800, description: 'Drei Runden um das Containerlager. Enge Ecken, harte Gegner.',
  },
  {
    id: 'ind_timeattack', name: 'Night Shift Time Attack', district: 'industrial', mode: 'timeattack', trackId: 'warehouse_loop',
    difficulty: 'normal', opponents: 0, laps: 1, rewardCredits: 1000, rewardRep: 110, entryFee: 0, requiredLevel: 3,
    opponentPI: 0, targets: { gold: 58, silver: 64, bronze: 72 },
    description: 'Eine fliegende Runde auf dem Container Loop. Nur du und die Uhr.',
  },
  {
    id: 'ind_compact_cup', name: 'Compact Cup', district: 'industrial', mode: 'circuit', trackId: 'warehouse_loop',
    difficulty: 'normal', opponents: 4, laps: 2, rewardCredits: 1700, rewardRep: 160, entryFee: 150, requiredLevel: 3,
    maxPI: 500, opponentPI: 480, firstWinBonus: 900, description: 'Nur bis PI 500. Hier zählt Fahrkönnen, nicht Geldbeutel.',
  },
  {
    id: 'ind_harbor_run', name: 'Harbor Run', district: 'industrial', mode: 'sprint', trackId: 'docks_sprint',
    difficulty: 'advanced', opponents: 3, rewardCredits: 2400, rewardRep: 220, entryFee: 200, requiredLevel: 4,
    opponentPI: 510, firstWinBonus: 1200, description: 'Die Profis des Hafens. Wer hier gewinnt, wird in Downtown erwartet.',
  },

  /* ----------------------------- DOWNTOWN ----------------------------- */
  {
    id: 'dt_neon_sprint', name: 'Neon Avenue Sprint', district: 'downtown', mode: 'sprint', trackId: 'downtown_sprint',
    difficulty: 'normal', opponents: 3, rewardCredits: 3200, rewardRep: 260, entryFee: 250, requiredLevel: 5,
    opponentPI: 560, firstWinBonus: 1600, description: 'Unter Leuchtreklamen quer durch die Innenstadt.',
  },
  {
    id: 'dt_midnight_half', name: 'Midnight Half-Mile', district: 'downtown', mode: 'drag', trackId: 'drag_downtown',
    difficulty: 'normal', opponents: 1, dragDistance: 805, rewardCredits: 2800, rewardRep: 220, entryFee: 250, requiredLevel: 5,
    opponentPI: 580, firstWinBonus: 1400, description: 'Halbe Meile auf der gesperrten Avenue. Höchstgeschwindigkeit zählt.',
  },
  {
    id: 'dt_deck_drift', name: 'Parking Deck Drift', district: 'downtown', mode: 'drift', trackId: 'deck_drift',
    difficulty: 'normal', opponents: 0, laps: 2, rewardCredits: 3600, rewardRep: 300, entryFee: 200, requiredLevel: 6,
    opponentPI: 0, targets: { bronze: 12000, silver: 24000, gold: 42000 },
    description: 'Betonsäulen, enge Rampen, quietschende Reifen im Parkhaus.',
  },
  {
    id: 'dt_plaza_gp', name: 'Plaza Grand Circuit', district: 'downtown', mode: 'circuit', trackId: 'plaza_circuit',
    difficulty: 'advanced', opponents: 5, laps: 3, rewardCredits: 5200, rewardRep: 400, entryFee: 400, requiredLevel: 7,
    opponentPI: 620, firstWinBonus: 2600, description: 'Der Klassiker der Innenstadt. Sechs Autos, drei Runden, null Platz.',
  },
  {
    id: 'dt_timeattack', name: 'Downtown Time Attack', district: 'downtown', mode: 'timeattack', trackId: 'plaza_circuit',
    difficulty: 'normal', opponents: 0, laps: 1, rewardCredits: 4200, rewardRep: 320, entryFee: 0, requiredLevel: 8,
    opponentPI: 0, targets: { gold: 66, silver: 72, bronze: 80 },
    description: 'Eine Runde Plaza Circuit. Kenne jede Bremsmarke.',
  },
  {
    id: 'dt_expressway', name: 'Expressway Rush', district: 'downtown', mode: 'sprint', trackId: 'expressway_sprint',
    difficulty: 'advanced', opponents: 3, rewardCredits: 7200, rewardRep: 520, entryFee: 600, requiredLevel: 9,
    opponentPI: 660, firstWinBonus: 3600, description: 'Highspeed auf der Stadtautobahn. Vmax ist Pflicht.',
  },

  /* ----------------------------- MOUNTAIN ----------------------------- */
  {
    id: 'mt_kurogane_down', name: 'Kurogane Downhill', district: 'mountain', mode: 'touge', trackId: 'kurogane_pass',
    difficulty: 'advanced', opponents: 1, rewardCredits: 8500, rewardRep: 650, entryFee: 800, requiredLevel: 10,
    opponentPI: 640, firstWinBonus: 4200, description: 'Eins gegen eins den Pass hinab. Leitplanken verzeihen nichts.',
  },
  {
    id: 'mt_ridge_drift', name: 'Ridge Drift Masters', district: 'mountain', mode: 'drift', trackId: 'ridge_drift',
    difficulty: 'advanced', opponents: 0, laps: 1, rewardCredits: 9000, rewardRep: 700, entryFee: 600, requiredLevel: 11,
    opponentPI: 0, targets: { bronze: 18000, silver: 36000, gold: 60000 },
    description: 'Serpentinen mit perfektem Rhythmus für lange Drift-Ketten.',
  },
  {
    id: 'mt_lake_ta', name: 'Lakeside Time Attack', district: 'mountain', mode: 'timeattack', trackId: 'lake_ring',
    difficulty: 'advanced', opponents: 0, laps: 1, rewardCredits: 9500, rewardRep: 720, entryFee: 0, requiredLevel: 12,
    opponentPI: 0, targets: { gold: 70, silver: 77, bronze: 86 },
    description: 'Eine Runde um den Bergsee. Schnelle Wechselkurven, keine Fehler.',
  },
  {
    id: 'mt_lake_ring', name: 'Mountain Ring', district: 'mountain', mode: 'circuit', trackId: 'lake_ring',
    difficulty: 'advanced', opponents: 5, laps: 2, rewardCredits: 12000, rewardRep: 900, entryFee: 1000, requiredLevel: 13,
    opponentPI: 690, firstWinBonus: 6000, description: 'Sechs Fahrer, zwei Runden um den See.',
  },
  {
    id: 'mt_kurogane_up', name: 'Kurogane Uphill', district: 'mountain', mode: 'touge', trackId: 'kurogane_pass',
    difficulty: 'expert', opponents: 1, rewardCredits: 14000, rewardRep: 1000, entryFee: 1400, requiredLevel: 14,
    opponentPI: 720, firstWinBonus: 7000, description: 'Der König des Berges wartet. Er hat noch nie verloren.',
  },

  /* ------------------------------ LUXURY ------------------------------ */
  {
    id: 'lx_runway', name: 'Runway Kings', district: 'luxury', mode: 'drag', trackId: 'drag_runway',
    difficulty: 'expert', opponents: 1, dragDistance: 805, rewardCredits: 30000, rewardRep: 1800, entryFee: 3000, requiredLevel: 18,
    opponentPI: 790, firstWinBonus: 15000, description: 'Privater Flugplatz, halbe Meile, sechsstellige Autos.',
  },
  {
    id: 'lx_boulevard', name: 'Boulevard Royale', district: 'luxury', mode: 'sprint', trackId: 'boulevard_sprint',
    difficulty: 'expert', opponents: 3, rewardCredits: 40000, rewardRep: 2200, entryFee: 4000, requiredLevel: 19,
    opponentPI: 800, firstWinBonus: 20000, description: 'Vorbei an Villen und Palmen. Die Polizei schaut weg – gegen Bezahlung.',
  },
  {
    id: 'lx_marina_gp', name: 'Marina Grand Prix', district: 'luxury', mode: 'circuit', trackId: 'marina_circuit',
    difficulty: 'expert', opponents: 5, laps: 3, rewardCredits: 48000, rewardRep: 2600, entryFee: 5000, requiredLevel: 20,
    opponentPI: 820, firstWinBonus: 24000, description: 'Ein Straßen-Grand-Prix um die Yachten der Marina.',
  },
  {
    id: 'lx_hills_ta', name: 'Hills Time Attack', district: 'luxury', mode: 'timeattack', trackId: 'marina_circuit',
    difficulty: 'expert', opponents: 0, laps: 1, rewardCredits: 36000, rewardRep: 2000, entryFee: 0, requiredLevel: 21,
    opponentPI: 0, targets: { gold: 62, silver: 68, bronze: 76 },
    description: 'Eine Runde Marina Circuit gegen die Uhr.',
  },
  {
    id: 'lx_villa_drift', name: 'Villa Drift Invitational', district: 'luxury', mode: 'drift', trackId: 'villa_drift',
    difficulty: 'expert', opponents: 0, laps: 2, rewardCredits: 38000, rewardRep: 2100, entryFee: 3000, requiredLevel: 22,
    opponentPI: 0, targets: { bronze: 24000, silver: 48000, gold: 80000 },
    description: 'Auf Einladung: Drift-Show im Hof einer Villa.',
  },
  {
    id: 'lx_championship', name: 'NIGHTSHIFT Championship', district: 'luxury', mode: 'circuit', trackId: 'marina_circuit',
    difficulty: 'expert', opponents: 5, laps: 4, rewardCredits: 120000, rewardRep: 6000, entryFee: 15000, requiredLevel: 28,
    opponentPI: 880, firstWinBonus: 100000, description: 'Das Finale. Die besten Fahrer der Stadt. Nur einer besitzt die Straßen.',
  },
];

const BY_ID = new Map(RACE_EVENTS.map((e) => [e.id, e]));
export function getEvent(id: string): RaceEvent {
  const e = BY_ID.get(id);
  if (!e) throw new Error(`Unknown event ${id}`);
  return e;
}
