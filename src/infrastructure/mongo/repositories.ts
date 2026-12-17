import type { Collection } from 'mongodb';
import type { GuildRepository, MemberRepository, PetRepository } from '../../application/ports.ts';
import { Guild, type GuildSnapshot } from '../../domain/guild.ts';
import { Member, type MemberSnapshot } from '../../domain/member.ts';
import { Pet, type PetSnapshot } from '../../domain/pet.ts';
import { fromDocument, toDocument, type GuildDocument, type MemberDocument, type PetDocument } from './documents.ts';

const toPet = (doc: PetDocument) => Pet.restore(fromDocument<PetSnapshot>(doc));
const toGuild = (doc: GuildDocument) => Guild.restore(fromDocument<GuildSnapshot>(doc));
const toMember = (doc: MemberDocument) => Member.restore(fromDocument<MemberSnapshot>(doc));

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

export class MongoMemberRepository implements MemberRepository {
  constructor(private readonly collection: Collection<MemberDocument>) {}

  async find(guildId: string, userId: string): Promise<Member> {
    const doc = await this.collection.findOne({ _id: `${guildId}:${userId}` });
    return doc ? toMember(doc) : Member.create(guildId, userId);
  }

  async save(member: Member): Promise<void> {
    const { _id, ...fields } = toDocument(member.toSnapshot());
    await this.collection.replaceOne({ _id }, fields, { upsert: true });
  }

  async top(guildId: string, limit: number): Promise<Member[]> {
    return (await this.collection.find({ guildId, xp: { $gt: 0 } }).sort({ xp: -1 }).limit(limit).toArray()).map(toMember);
  }
}
