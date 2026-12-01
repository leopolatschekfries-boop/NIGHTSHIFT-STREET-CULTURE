/** Thrown by systems for invalid player actions. The message is shown to the player. */
export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameError';
  }
}

export function assertGame(condition: unknown, message: string): asserts condition {
  if (!condition) throw new GameError(message);
}
