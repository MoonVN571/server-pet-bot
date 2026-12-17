import { Cooldowns, type CooldownRecord } from './cooldowns.ts';
import type { Purse } from './purse.ts';

export interface MemberSnapshot {
  id: string;
  guildId: string;
  userId: string;
  xp: number;
  coins: number;
  cooldowns: CooldownRecord;
}

/** A person in one server, caring for the server pet. */
export class Member implements Purse {
  readonly cooldowns: Cooldowns;

  private constructor(private readonly data: MemberSnapshot) {
    this.cooldowns = new Cooldowns(data.cooldowns);
  }

  static create(guildId: string, userId: string): Member {
    return new Member({ id: `${guildId}:${userId}`, guildId, userId, xp: 0, coins: 0, cooldowns: {} });
  }

  static restore(snapshot: MemberSnapshot): Member {
    return new Member(structuredClone(snapshot));
  }

  get id() { return this.data.id; }
  get userId() { return this.data.userId; }
  get xp() { return this.data.xp; }
  get coins() { return this.data.coins; }

  toSnapshot(): MemberSnapshot {
    return structuredClone(this.data);
  }

  gainXp(xp: number): void {
    this.data.xp += xp;
  }

  earn(coins: number): void {
    this.data.coins += coins;
  }

  spend(coins: number): boolean {
    if (coins > this.data.coins) return false;
    this.data.coins -= coins;
    return true;
  }
}
