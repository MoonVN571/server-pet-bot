import type { Couple } from '../../domain/couple.ts';
import type { Pet } from '../../domain/pet.ts';
import type { Couples } from '../couples.ts';
import type { CoupleRepository, PetRepository } from '../ports.ts';

const GARDEN_SIZE = 12;
const RANKING_SIZE = 10;

export interface Remembered {
  couple: Couple;
  pet: Pet;
}

export interface Ranking {
  top: Remembered[];
  /** The asker's own couple and its place, when it is raising a pet. */
  own: { couple: Couple; place: number } | null;
}

/** Pets of couples that ended, and the closest couples of all. */
export class RememberCouples {
  constructor(private readonly couples: Couples, private readonly store: { couples: CoupleRepository; pets: PetRepository }) {}

  /** Only pets that were born; a couple that ended while choosing left nothing behind. */
  async garden(userId: string, now: number): Promise<Remembered[]> {
    await this.couples.of(userId, now); // closes a couple whose week ran out
    return this.withPets(await this.store.couples.ended(userId, GARDEN_SIZE));
  }

  async ranking(userId: string, now: number): Promise<Ranking> {
    const [top, mine] = await Promise.all([this.store.couples.top(RANKING_SIZE), this.couples.of(userId, now)]);
    const own = mine?.phase === 'raising' ? { couple: mine, place: (await this.store.couples.countCloserThan(mine.bond.closeness)) + 1 } : null;
    return { top: await this.withPets(top), own };
  }

  private async withPets(couples: Couple[]): Promise<Remembered[]> {
    const found = await Promise.all(couples.map(async (couple) => ({ couple, pet: await this.store.pets.find(couple.id) })));
    return found.filter((entry): entry is Remembered => entry.pet !== null);
  }
}
