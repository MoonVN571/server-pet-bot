import { addMonths, dayOf, monthOf, monthsBetween, HOUR, MINUTE } from './calendar.ts';
import type { ItemId } from './wardrobe.ts';

/** Folk toys for guessing each other's mind. */
export const TOYS = ['shuttlecock', 'spinningTop', 'rattanBall'] as const;
export type Toy = (typeof TOYS)[number];
export const isToy = (value: string | undefined): value is Toy => TOYS.includes(value as Toy);

/** Gifts for days in a row on which both cared. */
export const MILESTONES = [
  { days: 7, coins: 100 },
  { days: 30, coins: 300, item: 'hearts' },
  { days: 100, coins: 800, item: 'wings' },
  { days: 365, coins: 2000, item: 'royalCrown' },
] as const satisfies readonly { days: number; coins: number; item?: ItemId }[];
export type Milestone = (typeof MILESTONES)[number];

/** Points from which each level of closeness starts. */
export const CLOSENESS_LEVELS = [0, 30, 100, 250, 500, 1000] as const;
const CLOSENESS = { day: 3, together: 1, played: 3, guessed: 8 } as const;

const MONTH_GIFT = 100;
const YEAR_GIFT = 1000;
export const GAME_WINDOW = 30 * MINUTE;
export const GAME_COOLDOWN = 2 * HOUR;

export interface BondSnapshot {
  /** When the pet was born; anniversaries count from here. */
  since: number;
  /** The last day each person cared. */
  caredOn: Record<string, number>;
  streak: number;
  /** The last day both cared, or null before the first. */
  streakDay: number | null;
  best: number;
  /** The month in which the free pass was used. */
  passMonth: number | null;
  closeness: number;
  /** Days of the milestones already given. */
  milestones: number[];
  /** Months together already celebrated. */
  celebrated: number;
  game: { picks: Record<string, Toy>; startedAt: number } | null;
  playedAt: number | null;
}

export interface Anniversary {
  months: number;
  coins: number;
}

/** What one person's care changed. */
export interface BondNews {
  /** The streak, when this care made today count for both. */
  streak: number | null;
  passUsed: boolean;
  milestone: Milestone | null;
  anniversary: Anniversary | null;
  /** The new level of closeness, when it went up. */
  level: number | null;
}

export type GameResult =
  | { kind: 'gone' | 'picked' | 'notYours' }
  | { kind: 'waiting'; picks: Readonly<Record<string, Toy>> }
  | { kind: 'finished'; picks: Readonly<Record<string, Toy>>; guessed: boolean; level: number | null };

export const levelOf = (points: number) => CLOSENESS_LEVELS.findLastIndex((from) => points >= from);

/** What ties two people together besides their pet: days in a row, closeness, anniversaries and games. */
export class Bond {
  constructor(private readonly data: BondSnapshot, private readonly members: readonly [string, string]) {}

  static fresh(since: number): BondSnapshot {
    return { since, caredOn: {}, streak: 0, streakDay: null, best: 0, passMonth: null, closeness: 0, milestones: [], celebrated: 0, game: null, playedAt: null };
  }

  get since() { return this.data.since; }
  get best() { return this.data.best; }
  get closeness() { return this.data.closeness; }
  get level() { return levelOf(this.data.closeness); }
  /** Points the next level starts at, or null at the top. */
  get nextLevelAt(): number | null { return CLOSENESS_LEVELS[this.level + 1] ?? null; }

  /** The streak as it stands now: zero once a missed day can no longer be saved. */
  streakAt(now: number): number {
    const { streakDay, streak } = this.data;
    if (streakDay === null) return 0;
    const gap = dayOf(now) - streakDay;
    return gap <= 1 || (gap === 2 && this.passFreeAt(now)) ? streak : 0;
  }

  /** One missed day a month is forgiven. */
  passFreeAt(now: number): boolean {
    return this.data.passMonth !== monthOf(now);
  }

  caredTodayBy(userId: string, now: number): boolean {
    return this.data.caredOn[userId] === dayOf(now);
  }

  nextMilestone(now: number): Milestone | null {
    const streak = this.streakAt(now);
    return MILESTONES.find(({ days }) => days > streak) ?? null;
  }

  monthsAt(now: number): number {
    return monthsBetween(this.data.since, now);
  }

  nextAnniversary(now: number): number {
    return addMonths(this.data.since, this.monthsAt(now) + 1);
  }

  /** Feeding or stroking by one of them. `together` is true when the other one cared just before. */
  cared(userId: string, now: number, together: boolean): BondNews {
    const level = this.level;
    const day = dayOf(now);
    const news: BondNews = { streak: null, passUsed: false, milestone: null, anniversary: this.celebrate(now), level: null };
    this.data.caredOn[userId] = day;
    if (together) this.data.closeness += CLOSENESS.together;

    const bothToday = this.members.every((id) => this.data.caredOn[id] === day);
    if (bothToday && this.data.streakDay !== day) {
      const gap = this.data.streakDay === null ? Infinity : day - this.data.streakDay;
      if (gap === 2 && this.passFreeAt(now)) {
        this.data.passMonth = monthOf(now);
        news.passUsed = true;
      }
      this.data.streak = gap === 1 || news.passUsed ? this.data.streak + 1 : 1;
      this.data.streakDay = day;
      this.data.best = Math.max(this.data.best, this.data.streak);
      this.data.closeness += CLOSENESS.day;
      news.streak = this.data.streak;
      news.milestone = MILESTONES.find(({ days }) => days === this.data.streak && !this.data.milestones.includes(days)) ?? null;
      if (news.milestone) this.data.milestones.push(news.milestone.days);
    }
    news.level = this.level > level ? this.level : null;
    return news;
  }

  /** Every anniversary since the last one celebrated, together; a late visit loses none of the gifts. */
  private celebrate(now: number): Anniversary | null {
    const months = this.monthsAt(now);
    if (months <= this.data.celebrated) return null;
    let coins = 0;
    for (let month = this.data.celebrated + 1; month <= months; month++) coins += month % 12 === 0 ? YEAR_GIFT : MONTH_GIFT;
    this.data.celebrated = months;
    return { months, coins };
  }

  /** When they may play again, or null when they may now. */
  canPlayAt(now: number): number | null {
    const { playedAt } = this.data;
    return playedAt !== null && playedAt + GAME_COOLDOWN > now ? playedAt + GAME_COOLDOWN : null;
  }

  /** The game under way, or null. */
  gameAt(now: number): BondSnapshot['game'] {
    const { game } = this.data;
    return game && game.startedAt + GAME_WINDOW > now ? game : null;
  }

  /** Starts a game unless one is under way. */
  startGame(now: number): void {
    if (!this.gameAt(now)) this.data.game = { picks: {}, startedAt: now };
  }

  pick(userId: string, toy: Toy, now: number): GameResult {
    if (!this.members.includes(userId)) return { kind: 'notYours' };
    const game = this.gameAt(now);
    if (!game) return { kind: 'gone' };
    if (game.picks[userId]) return { kind: 'picked' };
    game.picks[userId] = toy;
    if (this.members.some((id) => !game.picks[id])) return { kind: 'waiting', picks: game.picks };

    const level = this.level;
    const [a, b] = this.members.map((id) => game.picks[id]);
    const guessed = a === b;
    this.data.closeness += guessed ? CLOSENESS.guessed : CLOSENESS.played;
    this.data.game = null;
    this.data.playedAt = now;
    return { kind: 'finished', picks: game.picks, guessed, level: this.level > level ? this.level : null };
  }

  /** Developer tools. */
  boost(kind: 'streak' | 'closeness', amount: number, now: number): void {
    if (kind === 'closeness') return void (this.data.closeness = Math.max(0, this.data.closeness + amount));
    this.data.streak = Math.max(0, this.streakAt(now) + amount);
    this.data.streakDay = dayOf(now) - 1; // today still counts when both care
    this.data.best = Math.max(this.data.best, this.data.streak);
  }

  resetGame(): void {
    this.data.game = null;
    this.data.playedAt = null;
  }
}
