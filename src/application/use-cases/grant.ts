import { HOME_PARTS } from '../../domain/home.ts';
import { ITEM_IDS, type ItemId } from '../../domain/wardrobe.ts';
import { CoupleHousehold, type Actor, type Household, type Households, type HomeRef, type Unavailable } from '../households.ts';

export type Gift =
  | { kind: 'coins' | 'xp' | 'streak' | 'closeness'; amount: number }
  | { kind: 'items'; items: readonly ItemId[] }
  | { kind: 'gate' | 'fill' | 'starve' | 'cooldowns' | 'trip' | 'souvenirs' };

export const ALL_ITEMS: Gift = { kind: 'items', items: ITEM_IDS };
const MAX_AMOUNT = 1_000_000;

/** Testing tools for the bot's developers. Callers must check that the person is one. */
export class Grant {
  constructor(private readonly households: Households) {}

  execute(ref: HomeRef, actor: Actor, gift: Gift, now: number): Promise<Unavailable | { kind: 'done'; home: Household }> {
    return this.households.open(ref, actor, now, async (home) => {
      this.give(home, gift, now);
      await home.save();
      return { kind: 'done' as const, home };
    });
  }

  private give(home: Household, gift: Gift, now: number): void {
    const { pet } = home;
    switch (gift.kind) {
      case 'coins': return home.earn(amountOf(gift.amount, home.coins));
      case 'xp': return void pet.apply({ fullness: 0, happiness: 0, xp: amountOf(gift.amount, pet.xp) });
      case 'items': return gift.items.forEach((item) => pet.receive(item));
      case 'gate':
        for (const part of HOME_PARTS) {
          const missing = pet.missingFor(part);
          if (missing !== null) pet.improveHome(part, missing);
        }
        return;
      case 'fill':
        if (pet.ranAway) pet.coax(home.user.id, 1);
        return void pet.apply({ fullness: 100, happiness: 100, xp: 0 });
      case 'starve': return pet.starve();
      case 'cooldowns':
        if (home instanceof CoupleHousehold) {
          home.couple.bond.resetGame();
          home.couple.journey.resetDay();
        }
        return home.cooldowns.clear();
      case 'trip':
        if (home instanceof CoupleHousehold) home.couple.journey.finishNow(now);
        return;
      case 'souvenirs':
        if (home instanceof CoupleHousehold) {
          home.couple.journey.collectAll();
          for (const reward of home.couple.journey.rewards) pet.receive(reward);
        }
        return;
      case 'streak': case 'closeness':
        if (home instanceof CoupleHousehold) home.couple.bond.boost(gift.kind, Math.trunc(gift.amount) || 0, now);
        return;
    }
  }
}

/** Negative amounts take away, but never below zero. */
const amountOf = (amount: number, current: number) => Math.max(-current, Math.min(MAX_AMOUNT, Math.trunc(amount) || 0));
