import type { GameResult, Toy } from '../../domain/bond.ts';
import { CoupleHousehold, type Actor, type Households, type Unavailable } from '../households.ts';

const REWARDS = {
  guessed: { coins: 40, effect: { fullness: 0, happiness: 15, xp: 20 } },
  missed: { coins: 15, effect: { fullness: 0, happiness: 8, xp: 8 } },
} as const;
export const PLAY_REWARDS = REWARDS;

export type StartResult =
  | Unavailable
  | { kind: 'refused'; home: CoupleHousehold }
  | { kind: 'tooSoon'; readyAt: number }
  | { kind: 'started' | 'resumed'; home: CoupleHousehold };

export type PickResult = Unavailable | { kind: 'refused' } | (GameResult & { home: CoupleHousehold });

/** A guessing game for the two people of a couple: each picks the toy they think the other picks. */
export class PlayTogether {
  constructor(private readonly households: Households) {}

  start(coupleId: string, actor: Actor, now: number): Promise<StartResult> {
    return this.households.open<StartResult>({ coupleId }, actor, now, async (home) => {
      if (!(home instanceof CoupleHousehold)) return { kind: 'notYours' };
      if (home.pet.refusalFor('stroke')) return { kind: 'refused', home };
      const { bond } = home.couple;
      if (bond.gameAt(now)) return { kind: 'resumed', home };
      const readyAt = bond.canPlayAt(now);
      if (readyAt !== null) return { kind: 'tooSoon', readyAt };
      bond.startGame(now);
      await home.save();
      return { kind: 'started', home };
    });
  }

  pick(coupleId: string, actor: Actor, toy: Toy, now: number): Promise<PickResult> {
    return this.households.open<PickResult>({ coupleId }, actor, now, async (home) => {
      if (!(home instanceof CoupleHousehold)) return { kind: 'notYours' };
      if (home.pet.refusalFor('stroke')) return { kind: 'refused' };
      const result = home.couple.bond.pick(actor.userId, toy, now);
      if (result.kind === 'finished') {
        const reward = REWARDS[result.guessed ? 'guessed' : 'missed'];
        home.earn(reward.coins);
        home.pet.apply({ ...reward.effect });
        home.note('play', now, reward.effect.xp, result.guessed ? 'guessed' : 'missed');
      }
      if (result.kind === 'waiting' || result.kind === 'finished') await home.save();
      return { ...result, home };
    });
  }
}
