export type CooldownRecord = Record<string, number>;

/** Remembers when each action was last done. Users have one for their couple pet, members one for the server pet. */
export class Cooldowns {
  constructor(private readonly last: CooldownRecord) {}

  /** When an action is ready again, or null when it is ready now. */
  readyAt(action: string, cooldown: number, now: number): number | null {
    const at = this.last[action];
    return at !== undefined && at + cooldown > now ? at + cooldown : null;
  }

  start(action: string, now: number): void {
    this.last[action] = now;
  }

  clear(): void {
    for (const action of Object.keys(this.last)) delete this.last[action];
  }
}
