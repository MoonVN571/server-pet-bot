import { dayOf } from '../../domain/calendar.ts';
import { envelope, luckyMoneyDayAt } from '../../domain/season.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';
import type { Random } from '../ports.ts';

export type LuckyMoneyResult = Unavailable | { kind: 'notNow' | 'alreadyToday'; home: Household } | { kind: 'opened'; home: Household; coins: number };

/** On the first three days of the new year, each person opens one red envelope a day for the pet. */
export class CelebrateTet {
  constructor(private readonly households: Households, private readonly random: Random) {}

  openEnvelope(ref: HomeRef, actor: Actor, now: number): Promise<LuckyMoneyResult> {
    return this.households.open<LuckyMoneyResult>(ref, actor, now, async (home) => {
      if (!luckyMoneyDayAt(now)) return { kind: 'notNow', home };
      const last = home.cooldowns.lastAt('luckyMoney');
      if (last !== null && dayOf(last) === dayOf(now)) return { kind: 'alreadyToday', home };
      const coins = envelope(this.random());
      home.earn(coins);
      home.cooldowns.start('luckyMoney', now);
      home.note('luckyMoney', now, 0, String(coins));
      await home.save();
      return { kind: 'opened', home, coins };
    });
  }
}
