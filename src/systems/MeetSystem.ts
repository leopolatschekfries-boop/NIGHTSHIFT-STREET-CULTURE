import { BALANCE } from '../data/balance';
import { DISTRICTS } from '../data/districts';
import { getModel } from '../data/vehicles';
import { assertGame } from '../core/errors';
import { clamp } from '../core/format';
import { computeStats } from '../vehicles/VehicleStats';
import { addCredits } from './EconomySystem';
import { addRep, type RepGain } from './ProgressionSystem';
import { activeVehicle } from './GarageSystem';
import { track } from './ChallengeSystem';
import type { OwnedVehicle, Rarity, SaveData } from '../types';

const RARITY_STYLE: Record<Rarity, number> = { common: 4, uncommon: 10, rare: 20, epic: 30, legendary: 42 };

/** How much attention a build gets at a car meet (0..100). */
export function styleScore(v: OwnedVehicle): number {
  const model = getModel(v.modelId);
  const vis = v.visual;
  let score = RARITY_STYLE[model.rarity];
  if (vis.wheelStyle !== 'stock') score += 7;
  if (vis.paint.toLowerCase() !== model.body.defaultPaint.toLowerCase()) score += 5;
  if (vis.paintFinish !== 'gloss') score += 3;
  score += vis.rideHeight * 3;
  if (vis.frontLip) score += 3;
  if (vis.sideSkirts) score += 3;
  if (vis.spoiler !== 'none') score += 3;
  if (vis.diffuser) score += 3;
  if (vis.exhaustTips !== 'stock') score += 2;
  score += vis.tint;
  score += (v.condition / 100) * 14;
  score += Math.min(16, computeStats(v).hp / 50);
  score += Math.min(6, Object.keys(v.upgrades).length);
  return Math.round(clamp(score, 0, 100));
}

export function meetCooldownLeft(s: SaveData, meetId: string, now: number): number {
  const last = s.meets[meetId] ?? 0;
  return Math.max(0, last + BALANCE.meets.cooldownMinutes * 60_000 - now);
}

export function findMeet(meetId: string) {
  const d = DISTRICTS.find((x) => x.meet.id === meetId);
  assertGame(d, 'Unbekanntes Treffen.');
  return d;
}

export function meetRewardPreview(meetId: string, score: number): { rep: number; credits: number } {
  const { meet } = findMeet(meetId);
  return {
    rep: Math.round(meet.baseRep * (0.6 + score / 100)),
    credits: Math.round((meet.baseCredits * (0.3 + score / 100)) / 10) * 10,
  };
}

export function attendMeet(s: SaveData, meetId: string, now: number): { rep: number; credits: number; score: number; gain: RepGain } {
  const district = findMeet(meetId);
  assertGame(s.districts.includes(district.id), 'Dieser Distrikt ist noch gesperrt.');
  const v = activeVehicle(s);
  assertGame(v, 'Du brauchst ein Fahrzeug.');
  assertGame(meetCooldownLeft(s, meetId, now) === 0, 'Das Treffen ist gerade vorbei. Komm später wieder.');
  const score = styleScore(v);
  assertGame(score >= district.meet.minStyle, `Dein Build braucht mindestens ${district.meet.minStyle} Style-Punkte.`);
  const { rep, credits } = meetRewardPreview(meetId, score);
  s.meets[meetId] = now;
  s.stats.meetsAttended++;
  track(s, 'meet', 1, now);
  addCredits(s, credits, 'meet', now);
  const gain = addRep(s, rep);
  return { rep, credits, score, gain };
}
