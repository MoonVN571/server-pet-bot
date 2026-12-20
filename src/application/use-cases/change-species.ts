import { SPECIES_CHANGE_PRICE } from '../../domain/couple.ts';
import type { Species } from '../../domain/species.ts';
import { CoupleHousehold, type Actor, type Households, type Unavailable } from '../households.ts';

export type SpeciesResult =
  | Unavailable
  | { kind: 'same' | 'asked' | 'refused' | 'noWish' | 'ownWish' | 'tooPoor' | 'changed'; home: CoupleHousehold };

/** One of them asks for another species, the other agrees and the fund pays. The pet keeps everything else. */
export class ChangeSpecies {
  constructor(private readonly households: Households) {}

  ask(coupleId: string, actor: Actor, species: Species, now: number): Promise<SpeciesResult> {
    return this.run(coupleId, actor, now, async (home) => {
      if (home.pet.species === species) return 'same';
      home.couple.askForSpecies(actor.userId, species);
      return 'asked';
    });
  }

  answer(coupleId: string, actor: Actor, agree: boolean, now: number): Promise<SpeciesResult> {
    return this.run(coupleId, actor, now, async (home) => {
      const { couple, pet } = home;
      const wish = couple.speciesWish;
      if (!wish) return 'noWish';
      if (!agree) { couple.clearSpeciesWish(); return 'refused'; }
      if (wish.by === actor.userId) return 'ownWish';
      if (!couple.spend(SPECIES_CHANGE_PRICE)) return 'tooPoor';
      couple.clearSpeciesWish();
      pet.changeSpecies(wish.species);
      home.note('species', now, 0, wish.species);
      return 'changed';
    });
  }

  private run(coupleId: string, actor: Actor, now: number, task: (home: CoupleHousehold) => Promise<Exclude<SpeciesResult, Unavailable>['kind']>) {
    return this.households.open<SpeciesResult>({ coupleId }, actor, now, async (home) => {
      if (!(home instanceof CoupleHousehold)) return { kind: 'notYours' };
      const kind = await task(home);
      if (kind !== 'same' && kind !== 'noWish' && kind !== 'ownWish' && kind !== 'tooPoor') await home.save();
      return { kind, home };
    });
  }
}
