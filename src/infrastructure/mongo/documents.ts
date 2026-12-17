import type { CareAction, PetSnapshot } from '../../domain/pet.ts';
import type { GuildSnapshot } from '../../domain/guild.ts';

type Document<T extends { id: string }> = Omit<T, 'id'> & { _id: string };

export type PetDocument = Document<PetSnapshot>;
export type GuildDocument = Document<GuildSnapshot>;

export interface CaretakerDocument {
  _id: string;
  guildId: string;
  userId: string;
  xp: number;
  cooldowns?: Partial<Record<CareAction, number>>;
}

export function toDocument<T extends { id: string }>({ id, ...rest }: T): Document<T> {
  return { _id: id, ...rest };
}

export function fromDocument<T extends { id: string }>({ _id, ...rest }: Document<T>): T {
  return { id: _id, ...rest } as unknown as T;
}
