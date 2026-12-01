export interface GarageLevelDef {
  level: number;
  name: string;
  slots: number;
  cost: number;
  requiredLevel: number;
  description: string;
  /** cosmetic theme keys used by the garage renderer */
  theme: { floor: string; wall: string; light: string; extras: string[] };
}

export const GARAGE_LEVELS: GarageLevelDef[] = [
  { level: 1, name: 'Small Garage', slots: 2, cost: 0, requiredLevel: 1,
    description: 'Ein gemieteter Stellplatz unter einer Bahnbrücke. Einfach, aber deins.',
    theme: { floor: '#1a1d22', wall: '#23272e', light: '#ffd9a8', extras: ['toolboard'] } },
  { level: 2, name: 'Workshop', slots: 4, cost: 18000, requiredLevel: 3,
    description: 'Eigene Werkstatt mit Hebebühne. Platz für Projekte.',
    theme: { floor: '#1c2026', wall: '#262b33', light: '#f2f4ff', extras: ['toolboard', 'lift', 'tires'] } },
  { level: 3, name: 'Performance Garage', slots: 6, cost: 75000, requiredLevel: 8,
    description: 'Epoxidboden, Leistungsprüfstand und Lounge. Die Szene spricht über dich.',
    theme: { floor: '#16191f', wall: '#20252d', light: '#dff3ff', extras: ['toolboard', 'lift', 'tires', 'dyno', 'neon'] } },
  { level: 4, name: 'Underground HQ', slots: 10, cost: 260000, requiredLevel: 15,
    description: 'Ehemaliger Bunker unter der Stadt. Exklusiv, geheim, legendär.',
    theme: { floor: '#111318', wall: '#1a1e25', light: '#cfe9ff', extras: ['toolboard', 'lift', 'tires', 'dyno', 'neon', 'lounge'] } },
  { level: 5, name: 'Automotive Empire', slots: 15, cost: 950000, requiredLevel: 24,
    description: 'Showroom aus Glas und Stahl mit Drehteller-Präsentationsfläche.',
    theme: { floor: '#0d0f13', wall: '#171a20', light: '#ffffff', extras: ['toolboard', 'lift', 'tires', 'dyno', 'neon', 'lounge', 'turntable'] } },
];

export function garageLevel(level: number): GarageLevelDef {
  return GARAGE_LEVELS[Math.max(0, Math.min(GARAGE_LEVELS.length - 1, level - 1))];
}
