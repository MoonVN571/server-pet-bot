import type { HomePart } from '../../domain/home.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';

export type ImproveResult =
  | Unavailable
  | { kind: 'maxLevel' | 'noCoins'; home: Household }
  | { kind: 'paid' | 'leveledUp'; home: Household; paid: number };

export class ImproveHome {
  constructor(private readonly households: Households) {}

  /** Pays up to `offer` coins, limited by the purse and by what the next level still needs. */
  execute(ref: HomeRef, actor: Actor, part: HomePart, offer: number, now: number): Promise<ImproveResult> {
    return this.households.open<ImproveResult>(ref, actor, now, async (home) => {
      const missing = home.pet.missingFor(part);
      if (missing === null) return { kind: 'maxLevel', home };
      const paid = Math.min(offer, missing, home.coins);
      if (!(paid > 0) || !home.spend(paid)) return { kind: 'noCoins', home };

      home.user.record('contribute', now, paid);
      const leveledUp = home.pet.improveHome(part, paid);
      if (leveledUp) home.note('gate', now, 0, part);
      await home.save();
      return { kind: leveledUp ? 'leveledUp' : 'paid', home, paid };
    });
  }
}
