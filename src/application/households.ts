import type { ActivityType } from '../domain/activity.ts';
import { startOfDay } from '../domain/calendar.ts';
import type { Cooldowns } from '../domain/cooldowns.ts';
import type { BondNews } from '../domain/bond.ts';
import type { Couple } from '../domain/couple.ts';
import type { Guild } from '../domain/guild.ts';
import type { Member } from '../domain/member.ts';
import type { Effect, Pet } from '../domain/pet.ts';
import type { User } from '../domain/user.ts';
import { coupleKey, guildKey, userKeys, type KeyedMutex } from './keyed-mutex.ts';
import type {
  ActivityRepository, CoupleRepository, GuildRepository, MemberRepository, PetRepository, UserRepository,
} from './ports.ts';

/** Which pet a request is about: the one of this server, or the one of a couple. */
export type HomeRef = 'server' | { coupleId: string };

/** Who is asking, and where. */
export interface Actor {
  guildId: string;
  userId: string;
  canManage: boolean;
}

export type Unavailable = { kind: 'noServerPet' | 'noCouple' | 'notYours' | 'choosing' | 'hibernating' };

/**
 * A home that raises a pet, seen by one person. The two kinds differ in who pays, whose cooldown counts and
 * what is written down; use cases work with this class and never ask which kind it is.
 */
export abstract class Household {
  constructor(readonly pet: Pet, readonly user: User) {}

  abstract readonly ref: HomeRef;
  abstract readonly coins: number;
  abstract readonly cooldowns: Cooldowns;
  /** Whether the coins also belong to someone else, who did not agree to a gamble. */
  abstract readonly sharesCoins: boolean;
  /** How many different people have to coax the pet back. */
  abstract readonly coaxersNeeded: number;

  /** On a trip. It can still be cared for, but nothing happens at home. */
  abstract isAway(now: number): boolean;
  abstract earn(coins: number): void;
  abstract spend(coins: number): boolean;
  /** Extra share for caring at the same time as the other one, for example 0.5. */
  abstract togetherBonus(now: number): number;
  abstract gainXp(effect: Effect): void;
  /** Streaks, gifts and anniversaries after feeding or stroking, with their rewards already given. Null for a server. */
  abstract bondAfterCare(now: number, together: boolean): BondNews | null;
  abstract note(type: ActivityType, now: number, xp?: number, detail?: string): void;
  /** Pays everyone who helped in an event. */
  abstract rewardHelpers(userIds: readonly string[], coins: number, xp: number): Promise<void>;
  abstract save(): Promise<void>;
}

export class ServerHousehold extends Household {
  readonly ref = 'server';

  constructor(
    pet: Pet, user: User, readonly guild: Guild, readonly member: Member,
    private readonly store: { pets: PetRepository; users: UserRepository; members: MemberRepository },
  ) {
    super(pet, user);
  }

  get coins() { return this.member.coins; }
  get cooldowns() { return this.member.cooldowns; }
  get sharesCoins() { return false; }
  get coaxersNeeded() { return this.guild.coaxersNeeded; }

  isAway() { return false; }
  earn(coins: number) { this.member.earn(coins); }
  spend(coins: number) { return this.member.spend(coins); }
  togetherBonus() { return 0; }
  bondAfterCare() { return null; }
  gainXp(effect: Effect) { this.member.gainXp(effect.xp); }
  note() {} // a server keeps no diary

  async rewardHelpers(userIds: readonly string[], coins: number, xp: number) {
    for (const userId of userIds) {
      const member = userId === this.member.userId ? this.member : await this.store.members.find(this.guild.id, userId);
      member.earn(coins);
      member.gainXp(xp);
      await this.store.members.save(member);
    }
  }

  async save() {
    await this.store.users.save(this.user);
    await this.store.members.save(this.member);
    await this.store.pets.save(this.pet);
  }
}

const TOGETHER_BONUS = 0.5;

export class CoupleHousehold extends Household {
  private readonly diary: (() => Promise<void>)[] = [];

  constructor(
    pet: Pet, user: User, readonly couple: Couple,
    private readonly store: { pets: PetRepository; users: UserRepository; couples: CoupleRepository; activities: ActivityRepository },
  ) {
    super(pet, user);
  }

  get ref() { return { coupleId: this.couple.id }; }
  get coins() { return this.couple.coins; }
  get cooldowns() { return this.user.cooldowns; }
  get sharesCoins() { return true; }
  get coaxersNeeded() { return 2; }

  isAway(now: number) { return this.couple.journey.isAway(now); }
  earn(coins: number) { this.couple.earn(coins); }
  spend(coins: number) { return this.couple.spend(coins); }
  togetherBonus(now: number) { return this.couple.caredBy(this.user.id, now) ? TOGETHER_BONUS : 0; }
  gainXp() {} // the pet itself keeps the score

  bondAfterCare(now: number, together: boolean): BondNews {
    const news = this.couple.bond.cared(this.user.id, now, together);
    const { streak, milestone, anniversary } = news;
    if (streak !== null) this.note('streak', now, 0, String(streak));
    if (milestone) {
      this.couple.earn(milestone.coins);
      if ('item' in milestone) this.pet.receive(milestone.item);
      this.note('milestone', now, 0, String(milestone.days));
    }
    if (anniversary) {
      this.couple.earn(anniversary.coins);
      this.note('anniversary', now, 0, String(anniversary.months));
    }
    return news;
  }
  async rewardHelpers(userIds: readonly string[], coins: number) { this.couple.earn(coins * userIds.length); }

  note(type: ActivityType, now: number, xp = 0, detail?: string) {
    const [coupleId, userId] = [this.couple.id, this.user.id];
    this.diary.push(() => type === 'chat'
      ? this.store.activities.addChat(coupleId, userId, startOfDay(now), xp)
      : this.store.activities.add({ coupleId, userId, type, at: now, count: 1, xp, ...(detail ? { detail } : {}) }));
  }

  async save() {
    await this.store.users.save(this.user);
    await this.store.couples.save(this.couple);
    await this.store.pets.save(this.pet);
    for (const write of this.diary.splice(0)) await write();
  }
}

/** Finds homes, brings their pets up to date and keeps two people from changing the same one at once. */
export class Households {
  constructor(
    private readonly store: {
      pets: PetRepository; users: UserRepository; members: MemberRepository; guilds: GuildRepository;
      couples: CoupleRepository; activities: ActivityRepository;
    },
    private readonly mutex: KeyedMutex,
  ) {}

  /** Runs `task` with the home locked. The task decides whether to call `save`. */
  open<T>(ref: HomeRef, actor: Actor, now: number, task: (home: Household) => Promise<T>): Promise<T | Unavailable> {
    const key = ref === 'server' ? guildKey(actor.guildId) : coupleKey(ref.coupleId);
    return this.mutex.run([...userKeys(actor.userId), key], async () => {
      const home = await this.load(ref, actor, now);
      return home instanceof Household ? task(home) : home;
    });
  }

  /** For looking only: not locked, and never to be saved. */
  async load(ref: HomeRef, { guildId, userId }: Pick<Actor, 'guildId' | 'userId'>, now: number): Promise<Household | Unavailable> {
    const user = await this.store.users.find(userId);
    if (ref === 'server') {
      const pet = await this.store.pets.find(guildId);
      if (!pet) return { kind: 'noServerPet' };
      pet.advanceTo(now);
      return new ServerHousehold(pet, user, await this.store.guilds.find(guildId), await this.store.members.find(guildId, userId), this.store);
    }

    const couple = await this.store.couples.find(ref.coupleId);
    if (!couple || couple.phase === 'ended' || couple.isOver(now)) return { kind: 'noCouple' };
    if (!couple.has(userId)) return { kind: 'notYours' };
    if (couple.phase === 'leaving') return { kind: 'hibernating' };
    const pet = await this.store.pets.find(couple.id);
    if (couple.phase === 'choosing' || !pet) return { kind: 'choosing' };
    pet.advanceTo(now, couple.pauses);
    // Souvenirs and items are stored apart; this hands over an item that a crash in between left out.
    for (const reward of couple.journey.rewards) pet.receive(reward);
    return new CoupleHousehold(pet, user, couple, this.store);
  }
}
