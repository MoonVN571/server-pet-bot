import type { Guild, GuildSettings } from '../../domain/guild.ts';
import { Pet } from '../../domain/pet.ts';
import type { Species } from '../../domain/species.ts';
import type { Actor } from '../households.ts';
import { guildKey, type KeyedMutex } from '../keyed-mutex.ts';
import type { GuildRepository, PetRepository } from '../ports.ts';

export type AdoptResult = { kind: 'invalidName' | 'forbidden' | 'alreadyAdopted' } | { kind: 'adopted'; pet: Pet; guild: Guild };

/** What admins decide for their server. */
export class ConfigureGuild {
  constructor(
    private readonly guilds: GuildRepository,
    private readonly pets: PetRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  execute(guildId: string, changes: Partial<GuildSettings>): Promise<Guild> {
    return this.mutex.run([guildKey(guildId)], async () => {
      const guild = await this.guilds.find(guildId);
      guild.configure(changes);
      await this.guilds.save(guild);
      return guild;
    });
  }

  async adoptServerPet({ guildId, canManage }: Actor, rawName: string, species: Species, now: number): Promise<AdoptResult> {
    const name = Pet.parseName(rawName);
    if (!canManage) return { kind: 'forbidden' };
    if (!name) return { kind: 'invalidName' };
    return this.mutex.run([guildKey(guildId)], async (): Promise<AdoptResult> => {
      if (await this.pets.find(guildId)) return { kind: 'alreadyAdopted' };
      const pet = Pet.adopt({ id: guildId, kind: 'server', species, name }, now);
      await this.pets.save(pet);
      return { kind: 'adopted', pet, guild: await this.guilds.find(guildId) };
    });
  }
}
