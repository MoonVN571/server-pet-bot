import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound } from '../pet-finder.ts';
import type { MemberRepository } from '../ports.ts';
import type { GetOverview, Overview } from './get-overview.ts';

/** `coins` is 0 when there was nothing to collect. */
export type DailyResult = NotFound | (Overview & { coins: number });

export class EarnDaily {
  constructor(
    private readonly overview: GetOverview,
    private readonly members: MemberRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  checkIn(guildId: string, userId: string, now: number): Promise<DailyResult> {
    return this.collect(guildId, userId, now, ({ member }) => member.checkIn(now) ?? 0);
  }

  claimQuests(guildId: string, userId: string, now: number): Promise<DailyResult> {
    return this.collect(guildId, userId, now, ({ member, guild }) => member.claimQuests(now, guild));
  }

  private collect(guildId: string, userId: string, now: number, earn: (o: Overview) => number): Promise<DailyResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.overview.execute(guildId, userId, now);
      if (found.kind !== 'found') return found;
      const coins = earn(found);
      if (coins > 0) await this.members.save(found.member);
      return { ...found, coins };
    });
  }
}
