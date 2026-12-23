import { Bond, type BondSnapshot } from './bond.ts';
import { DAY, HOUR, MINUTE } from './calendar.ts';
import type { Invite, Relation } from './invite.ts';
import { Journey, type JourneySnapshot } from './journey.ts';
import type { Pause } from './pet.ts';
import type { Purse } from './purse.ts';
import { SPECIES, type Species } from './species.ts';
import type { ItemId } from './wardrobe.ts';

/** choosing a pet -> raising it -> leaving, with a week to change their minds -> ended */
export type Phase = 'choosing' | 'raising' | 'leaving' | 'ended';

const TOGETHER_WINDOW = 10 * MINUTE;
const CHANGE_OF_MIND = 7 * DAY;
const REMINDER_INTERVAL = 3 * HOUR;
/** Paid from the fund when the other one agrees to a new species. */
export const SPECIES_CHANGE_PRICE = 300;

export interface CoupleSnapshot {
  id: string;
  members: [string, string];
  relation: Relation;
  phase: Phase;
  /** False once ended. The database allows each person in only one open couple. */
  open: boolean;
  picks: Record<string, Species>;
  fateVotes: string[];
  nameIdea: { by: string; name: string } | null;
  coins: number;
  /** An expensive item one of them asked for. */
  wish: { by: string; item: ItemId } | null;
  /** A new species one of them asked for. */
  speciesWish: { by: string; species: Species } | null;
  lastCare: { by: string; at: number } | null;
  remindedAt: Record<string, number>;
  pauses: Pause[];
  leavingSince: number | null;
  returnVotes: string[];
  createdAt: number;
  bond: BondSnapshot;
  journey: JourneySnapshot;
}

/** Two people with equal rights who raise one pet and share one fund. */
export class Couple implements Purse {
  private constructor(private readonly data: CoupleSnapshot) {}

  static from(invite: Invite, id: string, now: number): Couple {
    return new Couple({
      id, members: [invite.from, invite.to], relation: invite.relation, phase: 'choosing', open: true,
      picks: {}, fateVotes: [], nameIdea: null, coins: 0, wish: null, speciesWish: null, lastCare: null, remindedAt: {},
      pauses: [], leavingSince: null, returnVotes: [], createdAt: now, bond: Bond.fresh(now), journey: Journey.fresh(),
    });
  }

  static restore(snapshot: CoupleSnapshot): Couple {
    // Older couples have no bond (before 4.1) or journey (before 5.0) yet.
    return new Couple(structuredClone({
      ...snapshot, bond: snapshot.bond ?? Bond.fresh(snapshot.createdAt), journey: snapshot.journey ?? Journey.fresh(), speciesWish: snapshot.speciesWish ?? null,
    }));
  }

  get id() { return this.data.id; }
  get members(): readonly [string, string] { return this.data.members; }
  get relation() { return this.data.relation; }
  get phase() { return this.data.phase; }
  get coins() { return this.data.coins; }
  get picks(): Readonly<Record<string, Species>> { return this.data.picks; }
  get fateVotes(): readonly string[] { return this.data.fateVotes; }
  get nameIdea() { return this.data.nameIdea; }
  get wish() { return this.data.wish; }
  get speciesWish() { return this.data.speciesWish; }
  /** When a couple that ended with a pet stopped raising it, or null. */
  get endedAt(): number | null { return this.data.open ? null : this.endsAt; }
  get pauses(): readonly Pause[] { return this.data.pauses; }
  get returnVotes(): readonly string[] { return this.data.returnVotes; }
  get createdAt() { return this.data.createdAt; }
  get bond(): Bond { return new Bond(this.data.bond, this.data.members); }
  get journey(): Journey { return new Journey(this.data.journey); }
  /** When a couple that is leaving can no longer come back. */
  get endsAt(): number | null { return this.data.leavingSince === null ? null : this.data.leavingSince + CHANGE_OF_MIND; }

  /** The species both picked, or null while they differ. */
  get agreedSpecies(): Species | null {
    const [a, b] = this.data.members.map((id) => this.data.picks[id]);
    return a !== undefined && a === b ? a : null;
  }

  toSnapshot(): CoupleSnapshot {
    return structuredClone(this.data);
  }

  has(userId: string): boolean {
    return this.data.members.includes(userId);
  }

  partnerOf(userId: string): string {
    return this.data.members[0] === userId ? this.data.members[1] : this.data.members[0];
  }

  pick(userId: string, species: Species): void {
    this.data.picks[userId] = species;
    this.data.fateVotes = [];
    this.data.nameIdea = null;
  }

  /** Once both leave it to fate, `random` decides. */
  leaveToFate(userId: string, random: number): void {
    this.vote(this.data.fateVotes, userId);
    if (this.data.fateVotes.length < 2) return;
    const species = SPECIES[Math.floor(random * SPECIES.length)]!;
    for (const id of this.data.members) this.pick(id, species);
  }

  proposeName(userId: string, name: string): void {
    this.data.nameIdea = { by: userId, name };
  }

  /** The other person accepts the name, and they start raising the pet. Returns null when they cannot. */
  acceptName(userId: string, now: number): { name: string; species: Species } | null {
    const { agreedSpecies: species } = this;
    const { nameIdea } = this.data;
    if (this.phase !== 'choosing' || !species || !nameIdea || nameIdea.by === userId) return null;
    this.data.phase = 'raising';
    this.data.bond = Bond.fresh(now);
    return { name: nameIdea.name, species };
  }

  earn(coins: number): void {
    this.data.coins += coins;
  }

  spend(coins: number): boolean {
    if (coins > this.data.coins) return false;
    this.data.coins -= coins;
    return true;
  }

  askFor(userId: string, item: ItemId): void {
    this.data.wish = { by: userId, item };
  }

  clearWish(): void {
    this.data.wish = null;
  }

  askForSpecies(userId: string, species: Species): void {
    this.data.speciesWish = { by: userId, species };
  }

  clearSpeciesWish(): void {
    this.data.speciesWish = null;
  }

  /** Notes who cared, and returns true when the other one did so within the last 10 minutes. */
  caredBy(userId: string, now: number): boolean {
    const { lastCare } = this.data;
    this.data.lastCare = { by: userId, at: now };
    return lastCare !== null && lastCare.by !== userId && now - lastCare.at <= TOGETHER_WINDOW;
  }

  /** When this person may send a reminder again, or null when they may now. */
  canRemindAt(userId: string, now: number): number | null {
    const at = this.data.remindedAt[userId];
    return at !== undefined && at + REMINDER_INTERVAL > now ? at + REMINDER_INTERVAL : null;
  }

  reminded(userId: string, now: number): void {
    this.data.remindedAt[userId] = now;
  }

  /** One person is enough. A pet that was already born sleeps for a week first. */
  leave(now: number): void {
    if (this.phase === 'choosing') return this.end();
    if (this.phase !== 'raising') return;
    this.data.phase = 'leaving';
    this.data.leavingSince = now;
    this.data.returnVotes = [];
    this.data.wish = null;
    this.data.speciesWish = null;
    this.data.coins += this.journey.cancel(now);
    this.data.pauses.push({ from: now, to: null });
  }

  /** Both have to want to continue. Returns true when they do. */
  voteToReturn(userId: string, now: number): boolean {
    if (this.phase !== 'leaving') return false;
    this.vote(this.data.returnVotes, userId);
    if (this.data.returnVotes.length < 2) return false;
    this.data.phase = 'raising';
    this.data.leavingSince = null;
    this.data.returnVotes = [];
    const open = this.data.pauses.at(-1);
    if (open) open.to = now;
    return true;
  }

  isOver(now: number): boolean {
    return this.endsAt !== null && now >= this.endsAt;
  }

  end(): void {
    this.data.phase = 'ended';
    this.data.open = false;
  }

  private vote(votes: string[], userId: string): void {
    if (this.has(userId) && !votes.includes(userId)) votes.push(userId);
  }
}
