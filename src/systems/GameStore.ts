import { bus } from '../core/EventBus';
import { getDistrict } from '../data/districts';
import { evaluateAchievements } from './AchievementSystem';
import { ensureChallenges } from './ChallengeSystem';
import { syncDistricts } from './ProgressionSystem';
import type { SaveSystem } from './SaveSystem';
import type { SaveData } from '../types';

/**
 * Single source of truth for the running game.
 * Every change goes through `mutate`: the mutation runs on a deep copy, so a thrown GameError
 * leaves the real state untouched (atomic actions). Afterwards achievements, districts and
 * challenges are re-evaluated and the state is persisted.
 */
export class GameStore {
  private lastSaveOk = true;

  constructor(public save: SaveData, private saver: SaveSystem | null) {}

  /** Game time never runs backwards: a rolled-back device clock cannot re-trigger timers. */
  now(): number {
    return Math.max(Date.now(), this.save.lastSeen);
  }

  mutate<T>(reason: string, fn: (draft: SaveData, now: number) => T, opts: { immediate?: boolean } = {}): T {
    const draft = structuredClone(this.save);
    const now = this.now();
    const result = fn(draft, now);

    const levelBefore = this.save.player.level;
    syncDistricts(draft);
    ensureChallenges(draft, now);
    const unlocked = evaluateAchievements(draft, now);
    draft.lastSeen = now;
    const newDistricts = draft.districts.filter((d) => !this.save.districts.includes(d));
    this.save = draft;

    if (draft.player.level > levelBefore) bus.emit('level:up', { level: draft.player.level });
    for (const d of newDistricts) bus.emit('toast', { text: `Neuer Distrikt freigeschaltet: ${getDistrict(d).name}`, kind: 'reward' });
    for (const id of unlocked) bus.emit('achievement:unlocked', { id });
    bus.emit('state:changed', { reason });

    if (opts.immediate) void this.flush();
    else this.persistLater();
    return result;
  }

  /** Replace the whole state (import / reset). Always persisted immediately. */
  async replace(save: SaveData): Promise<void> {
    this.save = save;
    bus.emit('state:changed', { reason: 'replace' });
    await this.flush();
  }

  private persistLater(): void {
    if (!this.saver) return;
    this.saver.schedule(this.save, (ok, err) => this.report(ok, err));
  }

  /** Persist now. Resolves true only if the data actually reached storage. */
  async flush(): Promise<boolean> {
    if (!this.saver) return false;
    try {
      await this.saver.saveNow(this.save);
      this.report(true);
      return true;
    } catch (err) {
      this.report(false, err);
      return false;
    }
  }

  private report(ok: boolean, err?: unknown): void {
    if (ok !== this.lastSaveOk || !ok) {
      bus.emit('save:status', { ok, message: ok ? undefined : `Speichern fehlgeschlagen: ${err instanceof Error ? err.message : 'unbekannter Fehler'}` });
    }
    this.lastSaveOk = ok;
  }

  get saveHealthy(): boolean {
    return this.lastSaveOk;
  }
}
