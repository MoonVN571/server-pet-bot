import type { Purse } from '../../domain/purse.ts';
import type { User } from '../../domain/user.ts';
import type { Couples } from '../couples.ts';
import type { Actor } from '../households.ts';
import { coupleKey, guildKey, userKeys, type KeyedMutex } from '../keyed-mutex.ts';
import type { ActivityRepository, CoupleRepository, MemberRepository, UserRepository } from '../ports.ts';

export interface Daily {
  user: User;
  /** Where the coins go: the couple's fund, or the member's own purse for the server pet. */
  purse: Purse;
  kind: 'couple' | 'server';
  /** 0 when there was nothing to collect. */
  earned: number;
}

export class EarnDaily {
  constructor(
    private readonly users: UserRepository,
    private readonly members: MemberRepository,
    private readonly couples: CoupleRepository,
    private readonly finder: Couples,
    private readonly activities: ActivityRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  view(actor: Actor, now: number): Promise<Daily> {
    return this.collect(actor, now, () => 0);
  }

  checkIn(actor: Actor, now: number): Promise<Daily> {
    return this.collect(actor, now, (user) => user.checkIn(now));
  }

  claimQuests(actor: Actor, now: number): Promise<Daily> {
    return this.collect(actor, now, (user) => user.claimQuests(now));
  }

  private async collect({ userId, guildId }: Actor, now: number, earn: (user: User) => number): Promise<Daily> {
    const couple = await this.finder.of(userId, now);
    const raising = couple?.phase === 'raising' ? couple.id : null;
    return this.mutex.run([...userKeys(userId), raising ? coupleKey(raising) : guildKey(guildId)], async () => {
      const user = await this.users.find(userId);
      const fund = raising ? await this.couples.find(raising) : null;
      const member = await this.members.find(guildId, userId);
      const purse: Purse = fund ?? member;
      const earned = earn(user);
      if (earned > 0) {
        purse.earn(earned);
        // The person is saved first: a crash can lose a reward, but never pay it twice.
        await this.users.save(user);
        if (fund) {
          await this.couples.save(fund);
          await this.activities.add({ coupleId: fund.id, userId, type: 'daily', at: now, count: 1, xp: 0 });
        } else {
          await this.members.save(member);
        }
      }
      return { user, purse, kind: fund ? 'couple' : 'server', earned };
    });
  }
}
