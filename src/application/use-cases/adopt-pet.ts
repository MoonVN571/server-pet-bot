import type { Guild } from '../../domain/guild.ts';
import { Pet } from '../../domain/pet.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { GuildRepository, PetRepository } from '../ports.ts';

/** The shared pet belongs to everyone, so only managers may adopt or rename it. */
export interface Member {
  userId: string;
  canManage: boolean;
}

export type AdoptResult =
  | { kind: 'invalidName' | 'notSetUp' | 'forbidden' }
  | { kind: 'alreadyAdopted' | 'adopted'; guild: Guild; pet: Pet };

export class AdoptPet {
  constructor(
    private readonly guilds: GuildRepository,
    private readonly pets: PetRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  execute(guildId: string, member: Member, rawName: string, now: number): Promise<AdoptResult> {
    return this.mutex.run(guildId, async () => {
      const name = Pet.parseName(rawName);
      if (!name) return { kind: 'invalidName' };
      const guild = await this.guilds.find(guildId);
      if (!guild) return { kind: 'notSetUp' };
      if (guild.mode === 'shared' && !member.canManage) return { kind: 'forbidden' };

      const ownerId = guild.mode === 'shared' ? null : member.userId;
      const id = guild.petIdFor(ownerId);
      const existing = await this.pets.find(id);
      if (existing) return { kind: 'alreadyAdopted', guild, pet: existing };

      const pet = Pet.adopt({ id, guildId, ownerId, name }, now);
      await this.pets.save(pet);
      return { kind: 'adopted', guild, pet };
    });
  }
}
