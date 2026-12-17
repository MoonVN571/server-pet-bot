import { MongoClient, MongoServerError, type Collection } from 'mongodb';
import type { Action, Stats } from './game.ts';

export interface Pet {
  /** Guild id: one pet per server. */
  _id: string;
  name: string;
  channelId: string;
  coaxersNeeded: number;
  stats: Stats;
  /** Last channel name the bot asked for, and when. */
  channelName: string | null;
  renamedAt: number;
}

export interface Caretaker {
  _id: string;
  guildId: string;
  userId: string;
  xp: number;
  cooldowns: Partial<Record<Action, number>>;
}

export interface Claim {
  guildId: string;
  userId: string;
  action: Action;
  xp: number;
  cooldown: number;
  now: number;
}

export interface Store {
  getPet(guildId: string): Promise<Pet | null>;
  listPets(): Promise<Pet[]>;
  /** Returns false when the server already has a pet. */
  createPet(pet: Pet): Promise<boolean>;
  updatePet(guildId: string, fields: Partial<Omit<Pet, '_id'>>): Promise<void>;
  /** Atomically starts a cooldown and credits XP. Returns null on success, or when it will be ready. */
  claim(claim: Claim): Promise<number | null>;
  topCaretakers(guildId: string, limit: number): Promise<Caretaker[]>;
}

const DUPLICATE_KEY = 11000;
const isDuplicateKey = (error: unknown) => error instanceof MongoServerError && error.code === DUPLICATE_KEY;

export class MongoStore implements Store {
  private constructor(
    private readonly client: MongoClient,
    private readonly pets: Collection<Pet>,
    private readonly caretakers: Collection<Caretaker>,
  ) {}

  static async connect(uri: string, dbName: string): Promise<MongoStore> {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
    try {
      await client.connect();
      const db = client.db(dbName);
      const caretakers = db.collection<Caretaker>('caretakers');
      await caretakers.createIndex({ guildId: 1, xp: -1 });
      return new MongoStore(client, db.collection<Pet>('pets'), caretakers);
    } catch (error) {
      await client.close();
      throw error;
    }
  }

  close(): Promise<void> {
    return this.client.close();
  }

  getPet(guildId: string): Promise<Pet | null> {
    return this.pets.findOne({ _id: guildId });
  }

  listPets(): Promise<Pet[]> {
    return this.pets.find().toArray();
  }

  async createPet(pet: Pet): Promise<boolean> {
    try {
      await this.pets.insertOne(pet);
      return true;
    } catch (error) {
      if (isDuplicateKey(error)) return false;
      throw error;
    }
  }

  async updatePet(guildId: string, fields: Partial<Omit<Pet, '_id'>>): Promise<void> {
    await this.pets.updateOne({ _id: guildId }, { $set: fields });
  }

  async claim({ guildId, userId, action, xp, cooldown, now }: Claim): Promise<number | null> {
    const _id = `${guildId}:${userId}`;
    const field = `cooldowns.${action}`;
    try {
      // While the cooldown runs, the filter misses and the upsert collides with the existing _id.
      await this.caretakers.updateOne(
        { _id, $or: [{ [field]: { $exists: false } }, { [field]: { $lte: now - cooldown } }] },
        { $set: { [field]: now }, $inc: { xp }, $setOnInsert: { guildId, userId } },
        { upsert: true },
      );
      return null;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      const existing = await this.caretakers.findOne({ _id });
      return (existing?.cooldowns[action] ?? now) + cooldown;
    }
  }

  topCaretakers(guildId: string, limit: number): Promise<Caretaker[]> {
    return this.caretakers.find({ guildId }).sort({ xp: -1 }).limit(limit).toArray();
  }
}
