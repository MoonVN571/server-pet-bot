import { ITEMS, type ItemId } from '../../domain/wardrobe.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound } from '../pet-finder.ts';
import type { MemberRepository, PetRepository } from '../ports.ts';
import type { GetOverview, Overview } from './get-overview.ts';

export type DressResult = NotFound | (Overview & { outcome: 'done' | 'noCoins' | 'notOwned' });

/** Items belong to the pet, so in shared mode a purchase is a gift to everyone. */
export class DressPet {
  constructor(
    private readonly overview: GetOverview,
    private readonly pets: PetRepository,
    private readonly members: MemberRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  /** Buys an item and puts it on. An item the pet already has costs nothing. */
  buy(guildId: string, userId: string, item: ItemId, now: number): Promise<DressResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.overview.execute(guildId, userId, now);
      if (found.kind !== 'found') return found;
      const { pet, member } = found;
      if (pet.owns(item)) return { ...found, outcome: 'done' };
      if (!member.spend(ITEMS[item].price)) return { ...found, outcome: 'noCoins' };

      pet.receive(item);
      pet.toggleItem(item);
      await this.members.save(member);
      await this.pets.save(pet);
      return { ...found, outcome: 'done' };
    });
  }

  toggle(guildId: string, userId: string, item: ItemId, now: number): Promise<DressResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.overview.execute(guildId, userId, now);
      if (found.kind !== 'found') return found;
      if (!found.pet.owns(item)) return { ...found, outcome: 'notOwned' };
      found.pet.toggleItem(item);
      await this.pets.save(found.pet);
      return { ...found, outcome: 'done' };
    });
  }
}
