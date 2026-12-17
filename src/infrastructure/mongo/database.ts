import { MongoClient } from 'mongodb';
import type { GuildDocument, MemberDocument, PetDocument } from './documents.ts';
import { migrateV1 } from './migrate-v1.ts';
import { MongoGuildRepository, MongoMemberRepository, MongoPetRepository } from './repositories.ts';

/** Connects, upgrades old data and prepares the indexes. */
export async function openDatabase(uri: string, name: string) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    await client.connect();
    const db = client.db(name);
    const migrated = await migrateV1(db);
    if (migrated > 0) console.log(`Migrated ${migrated} pet(s) from v1`);

    const pets = db.collection<PetDocument>('pets');
    const members = db.collection<MemberDocument>('caretakers');
    await pets.createIndex({ guildId: 1, 'stats.xp': -1 });
    await members.createIndex({ guildId: 1, xp: -1 });
    return {
      pets: new MongoPetRepository(pets),
      guilds: new MongoGuildRepository(db.collection<GuildDocument>('guilds')),
      members: new MongoMemberRepository(members),
      close: () => client.close(),
    };
  } catch (error) {
    await client.close();
    throw error;
  }
}
