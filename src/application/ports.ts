import type { CareAction, Pet, PetState } from '../domain/pet.ts';
import type { Guild } from '../domain/guild.ts';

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

export interface CareClaim {
  guildId: string;
  userId: string;
  action: CareAction;
  cooldown: number;
  /** XP credited to the caretaker. */
  xp: number;
  now: number;
}

export interface CaretakerScore {
  userId: string;
  xp: number;
}

export interface CaretakerRepository {
  /** Atomically starts a cooldown and credits XP. Returns null on success, or when the action is ready again. */
  claim(claim: CareClaim): Promise<number | null>;
  credit(guildId: string, userIds: readonly string[], xp: number): Promise<void>;
  top(guildId: string, limit: number): Promise<CaretakerScore[]>;
}

/** Returns a number in [0, 1), like Math.random. */
export type Random = () => number;

/** Names the pet channel; `pet` is null in personal mode. */
export type ChannelNamer = (guild: Guild, pet: { name: string; state: PetState } | null) => string;
