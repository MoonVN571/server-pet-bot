import type { Guild } from '../../domain/guild.ts';
import type { Pet } from '../../domain/pet.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound, PetFinder, Target } from '../pet-finder.ts';
import type { PetRepository } from '../ports.ts';

export type CoaxResult = NotFound | { kind: ReturnType<Pet['coax']>; guild: Guild; pet: Pet };

export class CoaxPet {
  constructor(private readonly finder: PetFinder, private readonly pets: PetRepository, private readonly mutex: KeyedMutex) {}

  execute(guildId: string, userId: string, target: Target, now: number): Promise<CoaxResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.finder.find(guildId, target, now);
      if (found.kind !== 'found') return found;
      const { guild, pet } = found;
      const kind = pet.coax(userId, guild.coaxersNeeded);
      if (kind === 'waiting' || kind === 'returned') await this.pets.save(pet);
      return { kind, guild, pet };
    });
  }
}
