import { isTet } from '../../domain/season.ts';
import { comesFromTrips, isSold, ITEMS, NEEDS_CONSENT_FROM, type ItemId } from '../../domain/wardrobe.ts';
import { CoupleHousehold, type Actor, type Household, type Households, type HomeRef, type Unavailable } from '../households.ts';

export type DressResult = Unavailable | { kind: 'done' | 'asked' | 'noCoins' | 'notOwned' | 'noWish' | 'outOfSeason' | 'fromTrips'; home: Household };

/** Items belong to the pet, so on a server a purchase is a gift to everyone. */
export class DressPet {
  constructor(private readonly households: Households) {}

  /** Buys an item and puts it on. In a couple, expensive items wait for the other person. */
  buy(ref: HomeRef, actor: Actor, item: ItemId, now: number): Promise<DressResult> {
    return this.households.open<DressResult>(ref, actor, now, async (home) => {
      if (home.pet.owns(item)) return { kind: 'done', home };
      if (!isSold(item, isTet(now))) return { kind: comesFromTrips(item) ? 'fromTrips' : 'outOfSeason', home };
      const { price } = ITEMS[item];
      if (home.coins < price) return { kind: 'noCoins', home };
      if (home instanceof CoupleHousehold && price >= NEEDS_CONSENT_FROM) {
        home.couple.askFor(actor.userId, item);
        await home.save();
        return { kind: 'asked', home };
      }
      return this.purchase(home, item, now);
    });
  }

  /** The partner agrees or refuses. The person who asked may only take the wish back. */
  answerWish(ref: HomeRef, actor: Actor, agree: boolean, now: number): Promise<DressResult> {
    return this.households.open<DressResult>(ref, actor, now, async (home) => {
      const wish = home instanceof CoupleHousehold ? home.couple.wish : null;
      if (!(home instanceof CoupleHousehold) || !wish || (agree && wish.by === actor.userId)) return { kind: 'noWish', home };
      if (agree && !home.pet.owns(wish.item) && home.coins < ITEMS[wish.item].price) return { kind: 'noCoins', home };
      home.couple.clearWish();
      if (agree && !home.pet.owns(wish.item)) return this.purchase(home, wish.item, now);
      await home.save();
      return { kind: 'done', home };
    });
  }

  toggle(ref: HomeRef, actor: Actor, item: ItemId, now: number): Promise<DressResult> {
    return this.households.open<DressResult>(ref, actor, now, async (home) => {
      if (!home.pet.owns(item)) return { kind: 'notOwned', home };
      home.pet.toggleItem(item);
      await home.save();
      return { kind: 'done', home };
    });
  }

  private async purchase(home: Household, item: ItemId, now: number): Promise<DressResult> {
    if (!home.spend(ITEMS[item].price)) return { kind: 'noCoins', home };
    home.pet.receive(item);
    home.pet.toggleItem(item);
    home.note('item', now, 0, item);
    await home.save();
    return { kind: 'done', home };
  }
}
