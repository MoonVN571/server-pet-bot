import type { Activity } from '../domain/activity.ts';
import type { Couple } from '../domain/couple.ts';
import type { Guild } from '../domain/guild.ts';
import type { Invite } from '../domain/invite.ts';
import type { Member } from '../domain/member.ts';
import type { Pet } from '../domain/pet.ts';
import type { Photo } from '../domain/photo.ts';
import type { User } from '../domain/user.ts';

// Interfaces owned by the application and implemented by outer layers (dependency inversion).
// Each one stays small, so a use case depends only on what it needs (interface segregation).

export interface PetRepository {
  find(petId: string): Promise<Pet | null>;
  save(pet: Pet): Promise<void>;
}

export interface GuildRepository {
  /** A server that was never stored comes back with default settings. */
  find(guildId: string): Promise<Guild>;
  save(guild: Guild): Promise<void>;
}

export interface MemberRepository {
  /** A member that was never stored comes back fresh. */
  find(guildId: string, userId: string): Promise<Member>;
  save(member: Member): Promise<void>;
  /** Members with the most care XP. */
  top(guildId: string, limit: number): Promise<Member[]>;
}

export interface UserRepository {
  /** A person that was never stored comes back fresh. */
  find(userId: string): Promise<User>;
  save(user: User): Promise<void>;
}

export interface CoupleRepository {
  find(coupleId: string): Promise<Couple | null>;
  /** The couple a person is in, unless it ended. */
  findOpen(userId: string): Promise<Couple | null>;
  /** Returns false when one of them is already in an open couple. */
  create(couple: Couple): Promise<boolean>;
  save(couple: Couple): Promise<void>;
  /** Couples this person was in that have ended, newest first. */
  ended(userId: string, limit: number): Promise<Couple[]>;
  /** Couples raising a pet, the closest first; ties go to the longer best streak. */
  top(limit: number): Promise<Couple[]>;
  /** How many couples raising a pet are closer than this. */
  countCloserThan(closeness: number): Promise<number>;
}

export interface InviteRepository {
  /** Each person has at most one invitation on the way. */
  findFrom(userId: string): Promise<Invite | null>;
  save(invite: Invite): Promise<void>;
  delete(userId: string): Promise<void>;
}

export interface ActivityRepository {
  add(activity: Activity): Promise<void>;
  /** Adds to the one entry that sums up a person's chats of the day. */
  addChat(coupleId: string, userId: string, startOfDay: number, xp: number): Promise<void>;
  /** Newest first. */
  recent(coupleId: string, limit: number): Promise<Activity[]>;
  since(coupleId: string, from: number): Promise<Activity[]>;
}

export interface PhotoRepository {
  /** Saving the same photo again changes nothing. */
  save(photo: Photo): Promise<void>;
  find(coupleId: string, number: number): Promise<Photo | null>;
  /** Newest first. */
  list(coupleId: string, skip: number, limit: number): Promise<Photo[]>;
  count(coupleId: string): Promise<number>;
}

/** Returns a number in [0, 1), like Math.random. */
export type Random = () => number;
export type NewId = () => string;
