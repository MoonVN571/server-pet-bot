import type { HomePart } from '../../domain/home.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound } from '../pet-finder.ts';
import type { MemberRepository, PetRepository } from '../ports.ts';
import type { GetOverview, Overview } from './get-overview.ts';

export type ImproveResult =
  | NotFound
  | (Overview & { outcome: 'maxLevel' | 'noCoins' })
  | (Overview & { outcome: 'paid' | 'leveledUp'; paid: number });

export class ImproveHome {
  constructor(
    private readonly overview: GetOverview,
    private readonly pets: PetRepository,
    private readonly members: MemberRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  /** Pays up to `offer` coins, limited by the purse and by what the next level still needs. */
  execute(guildId: string, userId: string, part: HomePart, offer: number, now: number): Promise<ImproveResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.overview.execute(guildId, userId, now);
      if (found.kind !== 'found') return found;
      const { pet, member } = found;

      const missing = pet.missingFor(part);
      if (missing === null) return { ...found, outcome: 'maxLevel' };
      const paid = Math.min(offer, missing, member.coins);
      if (paid <= 0 || !member.spend(paid)) return { ...found, outcome: 'noCoins' };

      member.record('contribute', now, paid);
      const leveledUp = pet.improveHome(part, paid);
      await this.members.save(member);
      await this.pets.save(pet);
      return { ...found, outcome: leveledUp ? 'leveledUp' : 'paid', paid };
    });
  }
}
