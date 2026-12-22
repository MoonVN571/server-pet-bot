import { dayOf } from '../../domain/calendar.ts';
import { ROLLS_PER_DAY, SHARED_LOSS_PER_DAY, settle, throwDice, type Bet, type Face } from '../../domain/dice.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';
import type { Random } from '../ports.ts';

/** What someone may still do today. */
export interface Allowance {
  rolls: number;
  /** Coins they may still lose; null when the coins are theirs alone. */
  loss: number | null;
}

export type DiceResult =
  | Unavailable
  | { kind: 'noCoins' | 'enough' | 'lostEnough'; home: Household; left: Allowance }
  | { kind: 'rolled'; home: Household; left: Allowance; face: Face; bet: Bet; roll: Face[]; change: number };

/** Bầu cua with the pet's coins. In a couple that is the shared fund, so each roll is written in the activity. */
export class RollDice {
  constructor(private readonly households: Households, private readonly random: Random) {}

  allowance(home: Household, now: number): Allowance {
    const day = dayOf(now);
    return {
      rolls: Math.max(0, ROLLS_PER_DAY - home.cooldowns.today('dice', day)),
      loss: home.sharesCoins ? Math.max(0, SHARED_LOSS_PER_DAY - home.cooldowns.today('diceLoss', day)) : null,
    };
  }

  roll(ref: HomeRef, actor: Actor, face: Face, bet: Bet, now: number): Promise<DiceResult> {
    return this.households.open<DiceResult>(ref, actor, now, async (home) => {
      const left = this.allowance(home, now);
      if (left.rolls === 0) return { kind: 'enough', home, left };
      if (home.coins < bet) return { kind: 'noCoins', home, left };
      if (left.loss !== null && bet > left.loss) return { kind: 'lostEnough', home, left };
      const roll = throwDice([this.random(), this.random(), this.random()]);
      const change = settle(face, bet, roll);
      if (change > 0) home.earn(change);
      else home.spend(-change);
      home.cooldowns.today('dice', dayOf(now), 1);
      if (home.sharesCoins) home.cooldowns.today('diceLoss', dayOf(now), -change);
      home.note('dice', now, 0, String(change));
      await home.save();
      return { kind: 'rolled', home, left: this.allowance(home, now), face, bet, roll, change };
    });
  }
}
