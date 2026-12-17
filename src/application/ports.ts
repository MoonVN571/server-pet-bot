import type { Guild } from '../domain/guild.ts';
import type { Member } from '../domain/member.ts';
import type { Pet, PetState } from '../domain/pet.ts';

// Interfaces owned by the application and implemented by outer layers (dependency inversion).
// Each one stays small, so a use case depends only on what it needs (interface segregation).

export interface PetRepository {
  find(petId: string): Promise<Pet | null>;
  save(pet: Pet): Promise<void>;
  /** Personal pets with the most XP. */
  topOwned(guildId: string, limit: number): Promise<Pet[]>;
  /** Random personal pets. */
  sampleOwned(guildId: string, count: number): Promise<Pet[]>;
}

export interface GuildRepository {
  find(guildId: string): Promise<Guild | null>;
  list(): Promise<Guild[]>;
  save(guild: Guild): Promise<void>;
}

export interface MemberRepository {
  /** A member that was never stored comes back fresh. */
  find(guildId: string, userId: string): Promise<Member>;
  save(member: Member): Promise<void>;
  /** Members with the most care XP. */
  top(guildId: string, limit: number): Promise<Member[]>;
}

/** Returns a number in [0, 1), like Math.random. */
export type Random = () => number;

/** Names the pet channel; `pet` is null in personal mode. */
export type ChannelNamer = (guild: Guild, pet: { name: string; state: PetState } | null) => string;
