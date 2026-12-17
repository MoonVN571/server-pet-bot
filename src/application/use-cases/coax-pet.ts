import type { Pet } from '../../domain/pet.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';

export type CoaxResult = Unavailable | { kind: ReturnType<Pet['coax']>; home: Household };

export class CoaxPet {
  constructor(private readonly households: Households) {}

  execute(ref: HomeRef, actor: Actor, now: number): Promise<CoaxResult> {
    return this.households.open<CoaxResult>(ref, actor, now, async (home) => {
      const kind = home.pet.coax(actor.userId, home.coaxersNeeded);
      if (kind === 'waiting' || kind === 'returned') {
        home.note('coax', now);
        await home.save();
      }
      return { kind, home };
    });
  }
}
