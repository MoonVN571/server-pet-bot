import type { Couple } from '../../domain/couple.ts';
import { Pet } from '../../domain/pet.ts';
import type { Species } from '../../domain/species.ts';
import type { Couples } from '../couples.ts';
import type { ActivityRepository, PetRepository, Random } from '../ports.ts';

export type ChooseResult =
  | { kind: 'gone' | 'notYours' | 'invalidName' | 'notYet' }
  | { kind: 'choosing'; couple: Couple }
  | { kind: 'born'; couple: Couple; pet: Pet };

/** Two people agree on a species, then on a name. */
export class ChoosePet {
  constructor(
    private readonly couples: Couples,
    private readonly pets: PetRepository,
    private readonly activities: ActivityRepository,
    private readonly random: Random,
  ) {}

  pick(coupleId: string, userId: string, species: Species): Promise<ChooseResult> {
    return this.step(coupleId, userId, async (couple) => {
      couple.pick(userId, species);
      return { kind: 'choosing', couple };
    });
  }

  leaveToFate(coupleId: string, userId: string): Promise<ChooseResult> {
    return this.step(coupleId, userId, async (couple) => {
      couple.leaveToFate(userId, this.random());
      return { kind: 'choosing', couple };
    });
  }

  proposeName(coupleId: string, userId: string, rawName: string): Promise<ChooseResult> {
    return this.step(coupleId, userId, async (couple) => {
      const name = Pet.parseName(rawName);
      if (!name) return { kind: 'invalidName' };
      if (!couple.agreedSpecies) return { kind: 'notYet' };
      couple.proposeName(userId, name);
      return { kind: 'choosing', couple };
    });
  }

  acceptName(coupleId: string, userId: string, now: number): Promise<ChooseResult> {
    return this.step(coupleId, userId, async (couple) => {
      const agreed = couple.acceptName(userId, now);
      if (!agreed) return { kind: 'notYet' };
      // Stored before the couple moves on, so a couple that is raising a pet always has one.
      const pet = Pet.adopt({ id: couple.id, kind: 'couple', ...agreed }, now);
      await this.pets.save(pet);
      await this.activities.add({ coupleId, userId, type: 'born', at: now, count: 1, xp: 0 });
      return { kind: 'born', couple, pet };
    });
  }

  private async step(coupleId: string, userId: string, task: (couple: Couple) => Promise<ChooseResult>): Promise<ChooseResult> {
    const result = await this.couples.change<ChooseResult>(coupleId, async (couple) => {
      if (couple.phase !== 'choosing') return { kind: 'gone' };
      return couple.has(userId) ? task(couple) : { kind: 'notYours' };
    });
    return result ?? { kind: 'gone' };
  }
}
