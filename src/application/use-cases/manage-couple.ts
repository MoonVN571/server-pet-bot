import { summarize, type Activity, type PersonSummary } from '../../domain/activity.ts';
import { DAY, startOfDay } from '../../domain/calendar.ts';
import type { Couple } from '../../domain/couple.ts';
import type { Couples } from '../couples.ts';
import type { ActivityRepository, UserRepository } from '../ports.ts';

const DIARY_LENGTH = 50;

export interface Diary {
  couple: Couple;
  recent: Activity[];
  week: PersonSummary[];
}

export type RemindResult = { kind: 'sent'; partnerId: string } | { kind: 'off' | 'noCouple' } | { kind: 'tooSoon'; readyAt: number };

/** What two people can do with their couple besides caring for the pet. */
export class ManageCouple {
  constructor(
    private readonly couples: Couples,
    private readonly activities: ActivityRepository,
    private readonly users: UserRepository,
  ) {}

  /** Only ever shows the diary of the person who asks. */
  async diaryOf(userId: string, now: number): Promise<Diary | null> {
    const couple = await this.couples.of(userId, now);
    if (!couple || couple.phase === 'choosing') return null;
    const [recent, week] = await Promise.all([
      this.activities.recent(couple.id, DIARY_LENGTH),
      this.activities.since(couple.id, startOfDay(now) - 6 * DAY),
    ]);
    return { couple, recent, week: summarize(couple.members, week, startOfDay(now)) };
  }

  async remind(userId: string, now: number): Promise<RemindResult> {
    const mine = await this.couples.of(userId, now);
    if (mine?.phase !== 'raising') return { kind: 'noCouple' };
    const partnerId = mine.partnerOf(userId);
    if (!(await this.users.find(partnerId)).acceptsReminders) return { kind: 'off' };
    const result = await this.couples.change<RemindResult>(mine.id, async (couple) => {
      const readyAt = couple.canRemindAt(userId, now);
      if (readyAt !== null) return { kind: 'tooSoon', readyAt };
      couple.reminded(userId, now);
      return { kind: 'sent', partnerId };
    });
    if (result?.kind === 'sent') await this.activities.add({ coupleId: mine.id, userId, type: 'remind', at: now, count: 1, xp: 0 });
    return result ?? { kind: 'noCouple' };
  }

  /** Returns the couple as it is now, or null when there was none. */
  async leave(userId: string, now: number): Promise<Couple | null> {
    const mine = await this.couples.of(userId, now);
    return mine && this.couples.change(mine.id, async (couple) => { couple.leave(now); return couple; });
  }

  async voteToReturn(userId: string, now: number): Promise<Couple | null> {
    const mine = await this.couples.of(userId, now);
    return mine && this.couples.change(mine.id, async (couple) => { couple.voteToReturn(userId, now); return couple; });
  }
}
