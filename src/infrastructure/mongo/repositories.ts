import { MongoServerError, type Collection, type OptionalUnlessRequiredId } from 'mongodb';
import type {
  ActivityRepository, CoupleRepository, GuildRepository, InviteRepository, MemberRepository, PetRepository, PhotoRepository, UserRepository,
} from '../../application/ports.ts';
import type { Activity } from '../../domain/activity.ts';
import { DAY } from '../../domain/calendar.ts';
import { Couple, type CoupleSnapshot } from '../../domain/couple.ts';
import { Guild, type GuildSnapshot } from '../../domain/guild.ts';
import { expiryOf, type Invite } from '../../domain/invite.ts';
import { Member, type MemberSnapshot } from '../../domain/member.ts';
import { Pet, type PetSnapshot } from '../../domain/pet.ts';
import type { Photo } from '../../domain/photo.ts';
import { User, type UserSnapshot } from '../../domain/user.ts';
import { fromDocument, toDocument, type Document } from './documents.ts';

const DUPLICATE_KEY = 11000;

/** Saves whole entities. Safe because every change happens while the entity is locked by KeyedMutex. */
abstract class EntityRepository<S extends { id: string }, E extends { toSnapshot(): S }> {
  constructor(protected readonly collection: Collection<Document<S>>) {}

  protected abstract restore(snapshot: S): E;

  protected toEntity(doc: Document<S>): E {
    return this.restore(fromDocument<S>(doc));
  }

  protected async findById(id: string): Promise<E | null> {
    const doc = await this.collection.findOne({ _id: id } as never);
    return doc && this.toEntity(doc as Document<S>);
  }

  async save(entity: E): Promise<void> {
    const { _id, ...fields } = toDocument(entity.toSnapshot());
    await this.collection.replaceOne({ _id } as never, fields as never, { upsert: true });
  }
}

export class MongoPetRepository extends EntityRepository<PetSnapshot, Pet> implements PetRepository {
  protected restore(snapshot: PetSnapshot) { return Pet.restore(snapshot); }
  find(petId: string) { return this.findById(petId); }
}

export class MongoUserRepository extends EntityRepository<UserSnapshot, User> implements UserRepository {
  protected restore(snapshot: UserSnapshot) { return User.restore(snapshot); }
  async find(userId: string) { return (await this.findById(userId)) ?? User.create(userId); }
}

export class MongoMemberRepository extends EntityRepository<MemberSnapshot, Member> implements MemberRepository {
  protected restore(snapshot: MemberSnapshot) { return Member.restore(snapshot); }
  async find(guildId: string, userId: string) { return (await this.findById(`${guildId}:${userId}`)) ?? Member.create(guildId, userId); }

  async top(guildId: string, limit: number) {
    const docs = await this.collection.find({ guildId, xp: { $gt: 0 } } as never).sort({ xp: -1 }).limit(limit).toArray();
    return docs.map((doc) => this.toEntity(doc as Document<MemberSnapshot>));
  }
}

export class MongoGuildRepository extends EntityRepository<GuildSnapshot, Guild> implements GuildRepository {
  protected restore(snapshot: GuildSnapshot) { return Guild.restore(snapshot); }
  async find(guildId: string) { return (await this.findById(guildId)) ?? Guild.create(guildId); }
}

export class MongoCoupleRepository extends EntityRepository<CoupleSnapshot, Couple> implements CoupleRepository {
  protected restore(snapshot: CoupleSnapshot) { return Couple.restore(snapshot); }
  find(coupleId: string) { return this.findById(coupleId); }

  async findOpen(userId: string) {
    const doc = await this.collection.findOne({ members: userId, open: true } as never);
    return doc && this.toEntity(doc as Document<CoupleSnapshot>);
  }

  async ended(userId: string, limit: number) {
    const docs = await this.collection.find({ members: userId, open: false } as never).sort({ createdAt: -1 }).limit(limit).toArray();
    return docs.map((doc) => this.toEntity(doc as Document<CoupleSnapshot>));
  }

  async top(limit: number) {
    const docs = await this.collection.find({ phase: 'raising' } as never).sort({ 'bond.closeness': -1, 'bond.best': -1 }).limit(limit).toArray();
    return docs.map((doc) => this.toEntity(doc as Document<CoupleSnapshot>));
  }

  countCloserThan(closeness: number) {
    return this.collection.countDocuments({ phase: 'raising', 'bond.closeness': { $gt: closeness } } as never);
  }

  /** Relies on the unique index over the members of open couples. */
  async create(couple: Couple) {
    try {
      await this.collection.insertOne(toDocument(couple.toSnapshot()) as OptionalUnlessRequiredId<Document<CoupleSnapshot>>);
      return true;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === DUPLICATE_KEY) return false;
      throw error;
    }
  }
}

export interface InviteDocument extends Omit<Invite, 'from'> {
  _id: string;
  expiresAt: Date;
}

export class MongoInviteRepository implements InviteRepository {
  constructor(private readonly collection: Collection<InviteDocument>) {}

  async findFrom(userId: string): Promise<Invite | null> {
    const doc = await this.collection.findOne({ _id: userId });
    return doc && { from: doc._id, to: doc.to, relation: doc.relation, createdAt: doc.createdAt };
  }

  async save(invite: Invite): Promise<void> {
    const { from, ...fields } = invite;
    await this.collection.replaceOne({ _id: from }, { ...fields, expiresAt: new Date(expiryOf(invite)) }, { upsert: true });
  }

  async delete(userId: string): Promise<void> {
    await this.collection.deleteOne({ _id: userId });
  }
}

export interface PhotoDocument extends Photo {
  /** Couple and number, so the same photo cannot be stored twice. */
  _id: string;
}

export class MongoPhotoRepository implements PhotoRepository {
  constructor(private readonly collection: Collection<PhotoDocument>) {}

  async save(photo: Photo): Promise<void> {
    await this.collection.replaceOne({ _id: `${photo.coupleId}:${photo.number}` }, photo, { upsert: true });
  }

  find(coupleId: string, number: number): Promise<Photo | null> {
    return this.collection.findOne<Photo>({ _id: `${coupleId}:${number}` }, { projection: { _id: 0 } });
  }

  list(coupleId: string, skip: number, limit: number): Promise<Photo[]> {
    return this.collection.find({ coupleId }).sort({ number: -1 }).skip(skip).limit(limit).project<Photo>({ _id: 0 }).toArray();
  }

  count(coupleId: string): Promise<number> {
    return this.collection.countDocuments({ coupleId });
  }
}

const DIARY_LIFETIME = 30 * DAY;
export interface ActivityDocument extends Activity {
  expiresAt: Date;
}

export class MongoActivityRepository implements ActivityRepository {
  constructor(private readonly collection: Collection<ActivityDocument>) {}

  async add(activity: Activity): Promise<void> {
    await this.collection.insertOne({ ...activity, expiresAt: new Date(activity.at + DIARY_LIFETIME) });
  }

  async addChat(coupleId: string, userId: string, startOfDay: number, xp: number): Promise<void> {
    await this.collection.updateOne(
      { coupleId, userId, type: 'chat', at: startOfDay },
      { $inc: { count: 1, xp }, $setOnInsert: { expiresAt: new Date(startOfDay + DIARY_LIFETIME) } },
      { upsert: true },
    );
  }

  recent(coupleId: string, limit: number): Promise<Activity[]> {
    return this.collection.find({ coupleId }).sort({ at: -1 }).limit(limit).project<Activity>({ _id: 0, expiresAt: 0 }).toArray();
  }

  since(coupleId: string, from: number): Promise<Activity[]> {
    return this.collection.find({ coupleId, at: { $gte: from } }).project<Activity>({ _id: 0, expiresAt: 0 }).toArray();
  }
}
