export type CooldownRecord = Record<string, number>;

/** Remembers when each action was last done. Users have one for their couple pet, members one for the server pet. */
export class Cooldowns {
  constructor(private readonly last: CooldownRecord) {}

  /** When an action is ready again, or null when it is ready now. */
  readyAt(action: string, cooldown: number, now: number): number | null {
    const at = this.last[action];
    return at !== undefined && at + cooldown > now ? at + cooldown : null;
  }

  /** When an action was last done, or null. */
  lastAt(action: string): number | null {
    return this.last[action] ?? null;
  }

  /** A number that starts at 0 every day, after adding `amount`. Kept beside the times, under the action's name. */
  today(action: string, day: number, amount = 0): number {
    const [dayKey, countKey] = [`${action}:day`, `${action}:count`];
    if (this.last[dayKey] !== day) { this.last[dayKey] = day; this.last[countKey] = 0; }
    this.last[countKey]! += amount;
    return this.last[countKey]!;
  }

  start(action: string, now: number): void {
    this.last[action] = now;
  }

  clear(): void {
    for (const action of Object.keys(this.last)) delete this.last[action];
  }
}
