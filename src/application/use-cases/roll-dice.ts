import { dayOf } from '../../domain/calendar.ts';
import { ROLLS_PER_DAY, settle, throwDice, type Bet, type Face } from '../../domain/dice.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';
import type { Random } from '../ports.ts';

export type DiceResult =
  | Unavailable
  | { kind: 'noCoins' | 'enough'; home: Household; left: number }
  | { kind: 'rolled'; home: Household; left: number; face: Face; bet: Bet; roll: Face[]; change: number };

/** Bầu cua with the pet's coins. In a couple that is the shared fund, so each roll is written in the activity. */
export class RollDice {
  constructor(private readonly households: Households, private readonly random: Random) {}

  rollsLeft(home: Household, now: number): number {
    return Math.max(0, ROLLS_PER_DAY - home.cooldowns.today('dice', dayOf(now)));
  }

  roll(ref: HomeRef, actor: Actor, face: Face, bet: Bet, now: number): Promise<DiceResult> {
    return this.households.open<DiceResult>(ref, actor, now, async (home) => {
      const left = this.rollsLeft(home, now);
      if (left === 0) return { kind: 'enough', home, left };
      if (home.coins < bet) return { kind: 'noCoins', home, left };
      const roll = throwDice([this.random(), this.random(), this.random()]);
      const change = settle(face, bet, roll);
      if (change > 0) home.earn(change);
      else home.spend(-change);
      home.cooldowns.today('dice', dayOf(now), true);
      home.note('dice', now, 0, String(change));
      await home.save();
      return { kind: 'rolled', home, left: left - 1, face, bet, roll, change };
    });
  }
}
