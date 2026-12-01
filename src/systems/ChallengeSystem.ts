import { CHALLENGE_LEVEL_SCALING, CHALLENGE_TEMPLATES, DAILY_COUNT, WEEKLY_COUNT, type ChallengeMetric, type ChallengeTemplate } from '../data/challenges';
import { Rng, hashString } from '../core/rng';
import { dayKey, weekKey } from '../core/time';
import { assertGame } from '../core/errors';
import { addCredits } from './EconomySystem';
import { addRep } from './ProgressionSystem';
import type { ChallengeState, SaveData } from '../types';

const TEMPLATE_BY_ID = new Map(CHALLENGE_TEMPLATES.map((t) => [t.id, t]));
export function getTemplate(id: string): ChallengeTemplate {
  return TEMPLATE_BY_ID.get(id)!;
}

function generate(s: SaveData, period: 'daily' | 'weekly', key: string, count: number): ChallengeState[] {
  // Seed depends on the period key and the save's creation time: reloading yields identical challenges.
  const rng = new Rng(hashString(`${key}:${s.createdAt}`));
  const pool = CHALLENGE_TEMPLATES.filter((t) => t.period === period);
  const picked: ChallengeTemplate[] = [];
  while (picked.length < Math.min(count, pool.length)) {
    const t = rng.pick(pool);
    if (!picked.includes(t)) picked.push(t);
  }
  return picked.map((t) => ({
    id: `${t.id}@${key}`, templateId: t.id, period, periodKey: key, progress: 0, target: t.target, claimed: false,
  }));
}

/** Makes sure the current day's and week's challenges exist; drops expired ones. */
export function ensureChallenges(s: SaveData, now: number): void {
  const dk = dayKey(now);
  const wk = weekKey(now);
  const keep = s.challenges.filter((c) => (c.period === 'daily' ? c.periodKey === dk : c.periodKey === wk));
  if (!keep.some((c) => c.period === 'daily')) keep.push(...generate(s, 'daily', dk, DAILY_COUNT));
  if (!keep.some((c) => c.period === 'weekly')) keep.push(...generate(s, 'weekly', wk, WEEKLY_COUNT));
  s.challenges = keep;
}

export function track(s: SaveData, metric: ChallengeMetric, value: number, now: number): void {
  ensureChallenges(s, now);
  for (const c of s.challenges) {
    const t = getTemplate(c.templateId);
    if (!t || t.metric !== metric || c.claimed) continue;
    c.progress = t.mode === 'max' ? Math.max(c.progress, value) : c.progress + value;
    c.progress = Math.min(c.progress, c.target);
  }
}

export function challengeReward(s: SaveData, c: ChallengeState): { credits: number; rep: number } {
  const t = getTemplate(c.templateId);
  const scale = 1 + (s.player.level - 1) * CHALLENGE_LEVEL_SCALING;
  return { credits: Math.round((t.rewardCredits * scale) / 10) * 10, rep: Math.round(t.rewardRep * scale) };
}

export function claimChallenge(s: SaveData, id: string, now: number): { credits: number; rep: number } {
  ensureChallenges(s, now);
  const c = s.challenges.find((x) => x.id === id);
  assertGame(c, 'Diese Challenge ist abgelaufen.');
  assertGame(!c.claimed, 'Belohnung wurde bereits abgeholt.');
  assertGame(c.progress >= c.target, 'Challenge noch nicht abgeschlossen.');
  const reward = challengeReward(s, c);
  c.claimed = true;
  s.stats.challengesClaimed++;
  addCredits(s, reward.credits, 'challenge', now);
  addRep(s, reward.rep);
  return reward;
}
