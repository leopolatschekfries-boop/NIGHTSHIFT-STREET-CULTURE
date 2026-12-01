import type { DistrictId } from '../types';

export interface DistrictDef {
  id: DistrictId;
  name: string;
  tagline: string;
  description: string;
  unlockLevel: number;
  accent: string;
  dealer: { name: string; description: string };
  tuningShop: string;
  meet: { id: string; name: string; description: string; minStyle: number; baseRep: number; baseCredits: number };
  /** position on the city map (0..100 viewBox units) */
  map: { x: number; y: number; w: number; h: number };
}

export const DISTRICTS: DistrictDef[] = [
  {
    id: 'industrial', name: 'Industrial District', tagline: 'Wo alles beginnt',
    description: 'Lagerhallen, Containerhäfen und Natriumlicht. Hier wird geschraubt, nicht geredet.',
    unlockLevel: 1, accent: '#ff8a42',
    dealer: { name: "Rusty's Used Cars", description: 'Günstige Gebrauchte mit Geschichte. Augen auf beim Autokauf.' },
    tuningShop: 'Bolt & Wrench Garage',
    meet: { id: 'meet_fuel', name: 'Night Fuel Station', description: 'Tankstellen-Treff nach Mitternacht. Jeder darf kommen.', minStyle: 0, baseRep: 35, baseCredits: 150 },
    map: { x: 4, y: 52, w: 44, h: 42 },
  },
  {
    id: 'downtown', name: 'Downtown', tagline: 'Neon & Beton',
    description: 'Hochhäuser, Parkdecks und breite Avenues. Größere Rennen, größere Egos.',
    unlockLevel: 5, accent: '#37a5ff',
    dealer: { name: 'Metro Motors', description: 'Gepflegte Sportwagen mit Papieren. Meistens.' },
    tuningShop: 'Neon Performance',
    meet: { id: 'meet_deck', name: 'Rooftop Parking Deck', description: 'Das Dach des Parkhauses an der 5th Avenue. Nur mit Stil.', minStyle: 25, baseRep: 90, baseCredits: 450 },
    map: { x: 52, y: 48, w: 44, h: 46 },
  },
  {
    id: 'mountain', name: 'Mountain Roads', tagline: 'Kurve um Kurve',
    description: 'Serpentinen, Leitplanken und Nebel. Hier zählt Fahrzeugbeherrschung, nicht PS.',
    unlockLevel: 10, accent: '#49e4e8',
    dealer: { name: 'Pass Garage', description: 'Spezialist für leichte Hecktriebler und Allradler.' },
    tuningShop: 'Touge Works',
    meet: { id: 'meet_pass', name: 'Summit Lookout', description: 'Parkplatz am Gipfel. Die Stadt liegt dir zu Füßen.', minStyle: 45, baseRep: 180, baseCredits: 1000 },
    map: { x: 4, y: 4, w: 44, h: 42 },
  },
  {
    id: 'luxury', name: 'Luxury Quarter', tagline: 'Old money, new speed',
    description: 'Marina, Villen und Boulevards. Die exklusivsten Autos und gefährlichsten Gegner.',
    unlockLevel: 18, accent: '#f5f6f7',
    dealer: { name: 'Prestige Collection', description: 'Supercars und Sammlerstücke. Preis auf Anfrage.' },
    tuningShop: 'Atelier Velocità',
    meet: { id: 'meet_marina', name: 'Marina Concours', description: 'Concours an der Marina. Nur die Elite wird beachtet.', minStyle: 70, baseRep: 380, baseCredits: 2600 },
    map: { x: 52, y: 4, w: 44, h: 40 },
  },
];

export function getDistrict(id: DistrictId): DistrictDef {
  return DISTRICTS.find((d) => d.id === id)!;
}
