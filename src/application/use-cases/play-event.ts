import { PERKS } from '../../domain/home.ts';
import type { Pet } from '../../domain/pet.ts';
import { EVENT_DROP_CHANCE, EVENT_HELPER_COINS, EVENT_HELPER_XP, type ActiveEvent } from '../../domain/pet-event.ts';
import type { Stage } from '../../domain/stage.ts';
import { ITEM_IDS, ITEMS, type ItemId } from '../../domain/wardrobe.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';
import type { Random } from '../ports.ts';

export type JoinResult =
  | Unavailable
  | { kind: 'closed' }
  | { kind: 'alreadyJoined' }
  | { kind: 'ranAway' }
  | { kind: 'joined'; home: Household; event: ActiveEvent }
  | { kind: 'completed'; home: Household; event: ActiveEvent; coins: number; drop: ItemId | null; evolvedTo: Stage | null };

/** Enough different helpers in time earn a reward. */
export class PlayEvent {
  constructor(private readonly households: Households, private readonly random: Random) {}

  join(ref: HomeRef, actor: Actor, startedAt: number, now: number): Promise<JoinResult> {
    return this.households.open<JoinResult>(ref, actor, now, async (home) => {
      const { pet } = home;
      if (pet.event?.startedAt !== startedAt) return { kind: 'closed' };
      if (pet.ranAway) return { kind: 'ranAway' };
      const result = pet.helpEvent(actor.userId);
      if (result.kind === 'alreadyJoined') return { kind: 'alreadyJoined' };

      const { event, evolvedTo } = result;
      home.user.record('event', now);
      home.note('event', now);
      if (result.kind === 'joined') {
        await home.save();
        return { kind: 'joined', home, event };
      }
      const drop = this.rollDrop(pet);
      if (drop) pet.receive(drop);
      const coins = EVENT_HELPER_COINS + pet.home.lanterns.level * PERKS.lanterns.eventCoins;
      await home.rewardHelpers(event.helpers, coins, EVENT_HELPER_XP);
      await home.save();
      return { kind: 'completed', home, event, coins, drop, evolvedTo };
    });
  }

  private rollDrop(pet: Pet): ItemId | null {
    const missing = ITEM_IDS.filter((item) => !pet.owns(item) && !('season' in ITEMS[item]));
    if (missing.length === 0 || this.random() >= EVENT_DROP_CHANCE) return null;
    return missing[Math.floor(this.random() * missing.length)]!;
  }
}
