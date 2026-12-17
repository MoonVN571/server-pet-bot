import type { Guild } from '../../domain/guild.ts';
import { Pet } from '../../domain/pet.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound, PetFinder } from '../pet-finder.ts';
import type { PetRepository } from '../ports.ts';
import type { Member } from './adopt-pet.ts';

export type RenameResult =
  | NotFound
  | { kind: 'invalidName' | 'forbidden' }
  | { kind: 'renamed'; guild: Guild; pet: Pet; oldName: string };

export class RenamePet {
  constructor(private readonly finder: PetFinder, private readonly pets: PetRepository, private readonly mutex: KeyedMutex) {}

  execute(guildId: string, member: Member, rawName: string, now: number): Promise<RenameResult> {
    return this.mutex.run(guildId, async () => {
      const name = Pet.parseName(rawName);
      if (!name) return { kind: 'invalidName' };
      const found = await this.finder.find(guildId, { kind: 'mine', userId: member.userId }, now);
      if (found.kind !== 'found') return found;
      const { guild, pet } = found;
      if (guild.mode === 'shared' && !member.canManage) return { kind: 'forbidden' };

      const oldName = pet.name;
      pet.rename(name);
      await this.pets.save(pet);
      return { kind: 'renamed', guild, pet, oldName };
    });
  }
}
