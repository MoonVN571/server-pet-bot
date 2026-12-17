import { DAY, dayOf } from './calendar.ts';
import { Cooldowns, type CooldownRecord } from './cooldowns.ts';

export const QUESTS = {
  feed: { goal: 2, reward: 20 },
  stroke: { goal: 3, reward: 20 },
  chat: { goal: 10, reward: 20 },
  contribute: { goal: 30, reward: 20 },
  event: { goal: 1, reward: 30 },
} as const satisfies Record<string, { goal: number; reward: number }>;

/** Things a person does that quests can count. */
export type Deed = keyof typeof QUESTS;
const QUESTS_PER_DAY = 3;
export const ALL_QUESTS_BONUS = 30;

const CHECK_IN_REWARD = 30;
const STREAK_BONUS = 5;
const MAX_STREAK_BONUS_DAYS = 6;
/** How long someone must wait before inviting a person who declined them. */
const DECLINE_PAUSE = 7 * DAY;

export interface Quest {
  id: Deed;
  goal: number;
  progress: number;
  reward: number;
  done: boolean;
  claimed: boolean;
}

export interface Preferences {
  acceptsInvites: boolean;
  acceptsReminders: boolean;
}

export interface UserSnapshot extends Preferences {
  id: string;
  cooldowns: CooldownRecord;
  streak: number;
  lastCheckInDay: number;
  day: number;
  counts: Partial<Record<Deed, number>>;
  claimed: (Deed | 'bonus')[];
  /** Whom this person declined, and when. */
  declined: Record<string, number>;
}

/** A person, the same in every server: preferences, daily quests and cooldowns for the couple pet. */
export class User {
  readonly cooldowns: Cooldowns;

  private constructor(private readonly data: UserSnapshot) {
    this.cooldowns = new Cooldowns(data.cooldowns);
  }

  static create(id: string): User {
    return new User({
      id, cooldowns: {}, streak: 0, lastCheckInDay: 0, day: 0, counts: {}, claimed: [], declined: {},
      acceptsInvites: true, acceptsReminders: true,
    });
  }

  static restore(snapshot: UserSnapshot): User {
    return new User(structuredClone(snapshot));
  }

  get id() { return this.data.id; }
  get acceptsInvites() { return this.data.acceptsInvites; }
  get acceptsReminders() { return this.data.acceptsReminders; }

  toSnapshot(): UserSnapshot {
    return structuredClone(this.data);
  }

  prefer(changes: Partial<Preferences>): void {
    Object.assign(this.data, changes);
  }

  decline(inviterId: string, now: number): void {
    this.data.declined[inviterId] = now;
  }

  /** When this person may be invited by `inviterId` again, or null when they may now. */
  invitableAt(inviterId: string, now: number): number | null {
    const at = this.data.declined[inviterId];
    return at !== undefined && at + DECLINE_PAUSE > now ? at + DECLINE_PAUSE : null;
  }

  record(deed: Deed, now: number, amount = 1): void {
    this.startDay(now);
    this.data.counts[deed] = (this.data.counts[deed] ?? 0) + amount;
  }

  /** Three quests a day, chosen by date and person, so they stay the same until midnight. */
  questsOf(now: number): Quest[] {
    this.startDay(now);
    return (Object.keys(QUESTS) as Deed[])
      .sort((a, b) => hash(`${this.data.day}:${this.id}:${a}`) - hash(`${this.data.day}:${this.id}:${b}`))
      .slice(0, QUESTS_PER_DAY)
      .map((id) => {
        const { goal, reward } = QUESTS[id];
        const progress = Math.min(goal, this.data.counts[id] ?? 0);
        return { id, goal, reward, progress, done: progress >= goal, claimed: this.data.claimed.includes(id) };
      });
  }

  /** Marks every finished quest as collected and returns the coins they are worth. */
  claimQuests(now: number): number {
    let coins = 0;
    for (const quest of this.questsOf(now)) {
      if (!quest.done || quest.claimed) continue;
      this.data.claimed.push(quest.id);
      coins += quest.reward;
    }
    if (!this.data.claimed.includes('bonus') && this.questsOf(now).every((quest) => quest.claimed)) {
      this.data.claimed.push('bonus');
      coins += ALL_QUESTS_BONUS;
    }
    return coins;
  }

  hasCheckedIn(now: number): boolean {
    return this.data.lastCheckInDay === dayOf(now);
  }

  /** Days in a row, or 0 once a day was missed. */
  streakAt(now: number): number {
    return dayOf(now) - this.data.lastCheckInDay <= 1 ? this.data.streak : 0;
  }

  /** Returns the coins it is worth: 0 when already done today. */
  checkIn(now: number): number {
    if (this.hasCheckedIn(now)) return 0;
    this.data.streak = this.streakAt(now) + 1;
    this.data.lastCheckInDay = dayOf(now);
    return CHECK_IN_REWARD + STREAK_BONUS * Math.min(this.data.streak - 1, MAX_STREAK_BONUS_DAYS);
  }

  private startDay(now: number): void {
    const day = dayOf(now);
    if (this.data.day !== day) Object.assign(this.data, { day, counts: {}, claimed: [] });
  }
}

/** FNV-1a: small, stable and good enough to shuffle quests. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (const char of text) value = Math.imul(value ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return value;
}
