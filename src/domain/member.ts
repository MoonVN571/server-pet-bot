import { dayOf } from './calendar.ts';
import type { Mode } from './guild.ts';
import type { CareAction } from './pet.ts';

export const QUESTS = {
  feed: { goal: 2, reward: 20 },
  stroke: { goal: 3, reward: 20 },
  chat: { goal: 10, reward: 20 },
  contribute: { goal: 30, reward: 20 },
  event: { goal: 1, reward: 30 },
  visit: { goal: 1, reward: 20 },
} as const satisfies Record<string, { goal: number; reward: number }>;

/** Things a member does that quests can count. */
export type Activity = keyof typeof QUESTS;
const QUESTS_PER_DAY = 3;
export const ALL_QUESTS_BONUS = 30;

const CHECK_IN_REWARD = 30;
const STREAK_BONUS = 5;
const MAX_STREAK_BONUS_DAYS = 6;

export interface Quest {
  id: Activity;
  goal: number;
  progress: number;
  reward: number;
  done: boolean;
  claimed: boolean;
}

/** What decides which quests are possible in a server. */
export interface QuestRules {
  mode: Mode;
  momentsEnabled: boolean;
}

export interface MemberSnapshot {
  id: string;
  guildId: string;
  userId: string;
  xp: number;
  coins: number;
  cooldowns: Partial<Record<CareAction, number>>;
  streak: number;
  lastCheckInDay: number;
  day: number;
  counts: Partial<Record<Activity, number>>;
  claimed: (Activity | 'bonus')[];
}

/** A person in one server: their purse, cooldowns and daily quests. */
export class Member {
  private constructor(private data: MemberSnapshot) {}

  static create(guildId: string, userId: string): Member {
    return new Member({
      id: `${guildId}:${userId}`, guildId, userId, xp: 0, coins: 0, cooldowns: {},
      streak: 0, lastCheckInDay: 0, day: 0, counts: {}, claimed: [],
    });
  }

  /** Fields added after a member was first stored get their starting values. */
  static restore(snapshot: Partial<MemberSnapshot> & Pick<MemberSnapshot, 'guildId' | 'userId'>): Member {
    const member = Member.create(snapshot.guildId, snapshot.userId);
    Object.assign(member.data, structuredClone(snapshot));
    return member;
  }

  get id() { return this.data.id; }
  get guildId() { return this.data.guildId; }
  get userId() { return this.data.userId; }
  get xp() { return this.data.xp; }
  get coins() { return this.data.coins; }

  toSnapshot(): MemberSnapshot {
    return structuredClone(this.data);
  }

  /** When an action is ready again, or null when it is ready now. */
  readyAt(action: CareAction, cooldown: number, now: number): number | null {
    const last = this.data.cooldowns[action];
    return last !== undefined && last + cooldown > now ? last + cooldown : null;
  }

  startCooldown(action: CareAction, now: number): void {
    this.data.cooldowns[action] = now;
  }

  gainXp(xp: number): void {
    this.data.xp += xp;
  }

  earn(coins: number): void {
    this.data.coins += coins;
  }

  /** Returns false, and takes nothing, when there are not enough coins. */
  spend(coins: number): boolean {
    if (coins > this.data.coins) return false;
    this.data.coins -= coins;
    return true;
  }

  record(activity: Activity, now: number, amount = 1): void {
    this.startDay(now);
    this.data.counts[activity] = (this.data.counts[activity] ?? 0) + amount;
  }

  /** Three quests a day, chosen by date and member, so they stay the same until midnight. */
  questsOf(now: number, rules: QuestRules): Quest[] {
    this.startDay(now);
    const possible = (Object.keys(QUESTS) as Activity[]).filter((id) =>
      (id !== 'visit' || rules.mode === 'personal') && (id !== 'event' || rules.momentsEnabled));
    return possible
      .sort((a, b) => hash(`${this.data.day}:${this.id}:${a}`) - hash(`${this.data.day}:${this.id}:${b}`))
      .slice(0, QUESTS_PER_DAY)
      .map((id) => {
        const { goal, reward } = QUESTS[id];
        const progress = Math.min(goal, this.data.counts[id] ?? 0);
        return { id, goal, reward, progress, done: progress >= goal, claimed: this.data.claimed.includes(id) };
      });
  }

  /** Collects every finished quest and returns the coins earned. */
  claimQuests(now: number, rules: QuestRules): number {
    let coins = 0;
    for (const quest of this.questsOf(now, rules)) {
      if (!quest.done || quest.claimed) continue;
      this.data.claimed.push(quest.id);
      coins += quest.reward;
    }
    if (!this.data.claimed.includes('bonus') && this.questsOf(now, rules).every((quest) => quest.claimed)) {
      this.data.claimed.push('bonus');
      coins += ALL_QUESTS_BONUS;
    }
    this.earn(coins);
    return coins;
  }

  hasCheckedIn(now: number): boolean {
    return this.data.lastCheckInDay === dayOf(now);
  }

  /** Days in a row, or 0 once a day was missed. */
  streakAt(now: number): number {
    return dayOf(now) - this.data.lastCheckInDay <= 1 ? this.data.streak : 0;
  }

  /** Returns the coins earned, or null when already done today. */
  checkIn(now: number): number | null {
    if (this.hasCheckedIn(now)) return null;
    this.data.streak = this.streakAt(now) + 1;
    this.data.lastCheckInDay = dayOf(now);
    const coins = CHECK_IN_REWARD + STREAK_BONUS * Math.min(this.data.streak - 1, MAX_STREAK_BONUS_DAYS);
    this.earn(coins);
    return coins;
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
