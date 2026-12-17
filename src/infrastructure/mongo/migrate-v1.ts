import type { Db } from 'mongodb';
import type { PetStats } from '../../domain/pet.ts';
import type { GuildDocument, PetDocument } from './documents.ts';

/** In v1 a server had exactly one pet, and its document also held the server's settings. */
export interface PetDocumentV1 {
  _id: string;
  name: string;
  channelId: string;
  coaxersNeeded: number;
  stats: PetStats;
  channelName: string | null;
  renamedAt: number;
}

export function guildFromV1(pet: PetDocumentV1): GuildDocument {
  const { _id, channelId, coaxersNeeded, channelName, renamedAt } = pet;
  return {
    _id, channelId, coaxersNeeded, channelName, renamedAt,
    mode: 'shared', language: 'vi', momentsEnabled: true, // v1 only spoke Vietnamese
    pauses: [], lastMomentAt: 0, nextMomentAt: 0, lastEventAt: 0, event: null,
  };
}

/** Safe to run on every start: converted pets no longer match the filter. */
export async function migrateV1(db: Db): Promise<number> {
  const old = await db.collection<PetDocumentV1>('pets').find({ channelId: { $exists: true } }).toArray();
  for (const pet of old) {
    const { _id, ...guild } = guildFromV1(pet);
    await db.collection<GuildDocument>('guilds').updateOne({ _id }, { $setOnInsert: guild }, { upsert: true });
    await db.collection<PetDocument>('pets').updateOne(
      { _id },
      { $set: { guildId: _id, ownerId: null }, $unset: { channelId: '', coaxersNeeded: '', channelName: '', renamedAt: '' } as never },
    );
  }
  return old.length;
}
