import { MongoClient } from 'mongodb';
import type { CoupleSnapshot } from '../../domain/couple.ts';
import type { GuildSnapshot } from '../../domain/guild.ts';
import type { MemberSnapshot } from '../../domain/member.ts';
import type { PetSnapshot } from '../../domain/pet.ts';
import type { UserSnapshot } from '../../domain/user.ts';
import type { Document } from './documents.ts';
import {
  MongoActivityRepository, MongoCoupleRepository, MongoGuildRepository, MongoInviteRepository, MongoMemberRepository,
  MongoPetRepository, MongoPhotoRepository, MongoUserRepository, type ActivityDocument, type InviteDocument, type PhotoDocument,
} from './repositories.ts';

/** v4 starts over next to the test data of earlier versions, which is neither read nor deleted. */
const COLLECTION_PREFIX = 'v4_';

/** Connects and prepares the indexes. */
export async function openDatabase(uri: string, name: string) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    await client.connect();
    const db = client.db(name);
    const couples = db.collection<Document<CoupleSnapshot>>(`${COLLECTION_PREFIX}couples`);
    const members = db.collection<Document<MemberSnapshot>>(`${COLLECTION_PREFIX}members`);
    const invites = db.collection<InviteDocument>(`${COLLECTION_PREFIX}invites`);
    const activities = db.collection<ActivityDocument>(`${COLLECTION_PREFIX}activities`);
    const photos = db.collection<PhotoDocument>(`${COLLECTION_PREFIX}photos`);
    // One open couple per person, even if two invitations are accepted at the same moment.
    await couples.createIndex({ members: 1 }, { unique: true, partialFilterExpression: { open: true } });
    await members.createIndex({ guildId: 1, xp: -1 });
    await couples.createIndex({ phase: 1, 'bond.closeness': -1, 'bond.best': -1 });
    await photos.createIndex({ coupleId: 1, number: -1 });
    await activities.createIndex({ coupleId: 1, at: -1 });
    for (const collection of [invites, activities]) await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    return {
      pets: new MongoPetRepository(db.collection<Document<PetSnapshot>>(`${COLLECTION_PREFIX}pets`)),
      users: new MongoUserRepository(db.collection<Document<UserSnapshot>>(`${COLLECTION_PREFIX}users`)),
      guilds: new MongoGuildRepository(db.collection<Document<GuildSnapshot>>(`${COLLECTION_PREFIX}guilds`)),
      members: new MongoMemberRepository(members),
      couples: new MongoCoupleRepository(couples),
      invites: new MongoInviteRepository(invites),
      photos: new MongoPhotoRepository(photos),
      activities: new MongoActivityRepository(activities),
      close: () => client.close(),
    };
  } catch (error) {
    await client.close();
    throw error;
  }
}
