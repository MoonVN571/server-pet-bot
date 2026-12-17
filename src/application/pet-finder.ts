import type { Guild } from '../domain/guild.ts';
import type { Pet } from '../domain/pet.ts';
import type { GuildRepository, PetRepository } from './ports.ts';

/** Which pet a request is about. `mine` means the member's own pet, or the shared one. */
export type Target = { kind: 'mine'; userId: string } | { kind: 'shared' } | { kind: 'owned'; ownerId: string };

export type NotFound = { kind: 'notSetUp' } | { kind: 'wrongMode'; guild: Guild } | { kind: 'noPet'; guild: Guild };
export type Found = { kind: 'found'; guild: Guild; pet: Pet };

/** Resolves a target for the server's current mode and brings the pet up to date. */
export class PetFinder {
  constructor(private readonly guilds: GuildRepository, private readonly pets: PetRepository) {}

  async find(guildId: string, target: Target, now: number): Promise<Found | NotFound> {
    const guild = await this.guilds.find(guildId);
    if (!guild) return { kind: 'notSetUp' };
    const ownerId = this.ownerOf(target, guild);
    if (ownerId === undefined) return { kind: 'wrongMode', guild };
    const pet = await this.pets.find(guild.petIdFor(ownerId));
    if (!pet) return { kind: 'noPet', guild };
    pet.advanceTo(now, guild.pauses);
    return { kind: 'found', guild, pet };
  }

  private ownerOf(target: Target, guild: Guild): string | null | undefined {
    if (target.kind === 'mine') return guild.mode === 'shared' ? null : target.userId;
    if (target.kind === 'shared') return guild.mode === 'shared' ? null : undefined;
    return guild.mode === 'personal' ? target.ownerId : undefined;
  }
}
