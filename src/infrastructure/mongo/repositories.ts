import { MongoServerError, type Collection } from 'mongodb';
import type { CareClaim, CaretakerRepository, CaretakerScore, GuildRepository, PetRepository } from '../../application/ports.ts';
import { Guild, type GuildSnapshot } from '../../domain/guild.ts';
import { Pet, type PetSnapshot } from '../../domain/pet.ts';
import { fromDocument, toDocument, type CaretakerDocument, type GuildDocument, type PetDocument } from './documents.ts';

const DUPLICATE_KEY = 11000;
const isDuplicateKey = (error: unknown) => error instanceof MongoServerError && error.code === DUPLICATE_KEY;

const toPet = (doc: PetDocument) => Pet.restore(fromDocument<PetSnapshot>(doc));
const toGuild = (doc: GuildDocument) => Guild.restore(fromDocument<GuildSnapshot>(doc));

export class MongoPetRepository implements PetRepository {
  constructor(private readonly collection: Collection<PetDocument>) {}

  async find(petId: string): Promise<Pet | null> {
    const doc = await this.collection.findOne({ _id: petId });
    return doc && toPet(doc);
  }

  async save(pet: Pet): Promise<void> {
    const { _id, ...fields } = toDocument(pet.toSnapshot());
    await this.collection.replaceOne({ _id }, fields, { upsert: true });
  }

  async topOwned(guildId: string, limit: number): Promise<Pet[]> {
    const docs = await this.collection.find({ guildId, ownerId: { $ne: null } }).sort({ 'stats.xp': -1 }).limit(limit).toArray();
    return docs.map(toPet);
  }

  async sampleOwned(guildId: string, count: number): Promise<Pet[]> {
    const docs = await this.collection
      .aggregate<PetDocument>([{ $match: { guildId, ownerId: { $ne: null } } }, { $sample: { size: count } }])
      .toArray();
    return docs.map(toPet);
  }
}

export class MongoGuildRepository implements GuildRepository {
  constructor(private readonly collection: Collection<GuildDocument>) {}

  async find(guildId: string): Promise<Guild | null> {
    const doc = await this.collection.findOne({ _id: guildId });
    return doc && toGuild(doc);
  }

  async list(): Promise<Guild[]> {
    return (await this.collection.find().toArray()).map(toGuild);
  }

  async save(guild: Guild): Promise<void> {
    const { _id, ...fields } = toDocument(guild.toSnapshot());
    await this.collection.replaceOne({ _id }, fields, { upsert: true });
  }
}

export class MongoCaretakerRepository implements CaretakerRepository {
  constructor(private readonly collection: Collection<CaretakerDocument>) {}

  async claim({ guildId, userId, action, cooldown, xp, now }: CareClaim): Promise<number | null> {
    const _id = `${guildId}:${userId}`;
    const field = `cooldowns.${action}`;
    try {
      // While the cooldown runs, the filter misses and the upsert collides with the existing _id.
      await this.collection.updateOne(
        { _id, $or: [{ [field]: { $exists: false } }, { [field]: { $lte: now - cooldown } }] },
        { $set: { [field]: now }, $inc: { xp }, $setOnInsert: { guildId, userId } },
        { upsert: true },
      );
      return null;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      const existing = await this.collection.findOne({ _id });
      return (existing?.cooldowns?.[action] ?? now) + cooldown;
    }
  }

  async credit(guildId: string, userIds: readonly string[], xp: number): Promise<void> {
    if (userIds.length === 0) return;
    await this.collection.bulkWrite(userIds.map((userId) => ({
      updateOne: {
        filter: { _id: `${guildId}:${userId}` },
        update: { $inc: { xp }, $setOnInsert: { guildId, userId } },
        upsert: true,
      },
    })));
  }

  async top(guildId: string, limit: number): Promise<CaretakerScore[]> {
    const docs = await this.collection.find({ guildId, xp: { $gt: 0 } }).sort({ xp: -1 }).limit(limit).toArray();
    return docs.map(({ userId, xp }) => ({ userId, xp }));
  }
}
