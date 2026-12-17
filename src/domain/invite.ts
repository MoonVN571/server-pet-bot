import { DAY } from './calendar.ts';

export const RELATIONS = ['lovers', 'friends', 'siblings'] as const;
/** Only changes how the bot talks about two people. */
export type Relation = (typeof RELATIONS)[number];
export const isRelation = (value: string | undefined): value is Relation => RELATIONS.includes(value as Relation);

const LIFETIME = DAY;

export interface Invite {
  from: string;
  to: string;
  relation: Relation;
  createdAt: number;
}

export const expiryOf = (invite: Invite) => invite.createdAt + LIFETIME;
export const isExpired = (invite: Invite, now: number) => now >= expiryOf(invite);
