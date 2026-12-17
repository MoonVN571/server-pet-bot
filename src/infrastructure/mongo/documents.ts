import type { GuildSnapshot } from '../../domain/guild.ts';
import type { MemberSnapshot } from '../../domain/member.ts';
import type { PetSnapshot } from '../../domain/pet.ts';

type Document<T extends { id: string }> = Omit<T, 'id'> & { _id: string };

export type PetDocument = Document<PetSnapshot>;
export type GuildDocument = Document<GuildSnapshot>;

/** Stored in the collection that v2 called `caretakers`; older documents lack the newer fields. */
export type MemberDocument = Document<MemberSnapshot>;

export function toDocument<T extends { id: string }>({ id, ...rest }: T): Document<T> {
  return { _id: id, ...rest };
}

export function fromDocument<T extends { id: string }>({ _id, ...rest }: Document<T>): T {
  return { id: _id, ...rest } as unknown as T;
}
