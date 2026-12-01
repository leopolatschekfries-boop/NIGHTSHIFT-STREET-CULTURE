type Handler<T> = (payload: T) => void;

export interface GameEvents {
  'state:changed': { reason: string };
  'save:status': { ok: boolean; message?: string };
  'toast': { text: string; kind?: 'info' | 'success' | 'error' | 'reward' };
  'achievement:unlocked': { id: string };
  'level:up': { level: number };
  'navigate': { screen: string; params?: Record<string, unknown> };
  'race:finished': { resultIndex: number };
}

/** Minimal typed pub/sub used between systems and UI. */
export class EventBus {
  private handlers = new Map<keyof GameEvents, Set<Handler<never>>>();

  on<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): () => void {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler as Handler<never>);
    return () => this.off(event, handler);
  }

  off<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): void {
    this.handlers.get(event)?.delete(handler as Handler<never>);
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    this.handlers.get(event)?.forEach((h) => (h as Handler<GameEvents[K]>)(payload));
  }
}

export const bus = new EventBus();
