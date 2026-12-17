import { HOUR, isAsleepAt, MINUTE, nextSleepBoundary } from './calendar.ts';
import { stageAt, type Stage } from './stage.ts';

export interface Effect {
  fullness: number;
  happiness: number;
  xp: number;
}

export const CARE_ACTIONS = {
  chat: { effect: { fullness: 1, happiness: 0, xp: 1 }, cooldown: MINUTE },
  feed: { effect: { fullness: 15, happiness: 0, xp: 5 }, cooldown: HOUR },
  stroke: { effect: { fullness: 0, happiness: 10, xp: 3 }, cooldown: 30 * MINUTE },
} as const satisfies Record<string, { effect: Effect; cooldown: number }>;
export type CareAction = keyof typeof CARE_ACTIONS;

export type PetState = 'ranAway' | 'hungry' | 'sulking' | 'asleep' | 'normal';
export type Refusal = 'ranAway' | 'sulking';

/** A period during which time stands still for the pet. An open pause has `to: null`. */
export interface Pause {
  from: number;
  to: number | null;
}

export interface PetStats {
  fullness: number;
  happiness: number;
  xp: number;
  ranAway: boolean;
  coaxers: string[];
  updatedAt: number;
}

/** Plain data for storage. */
export interface PetSnapshot {
  id: string;
  guildId: string;
  /** Null for the pet shared by the whole server. */
  ownerId: string | null;
  name: string;
  stats: PetStats;
}

const LOW = 25;
const START = 80;
const AFTER_RETURN = 40;
const MAX_NAME_LENGTH = 20;
const FULLNESS_PER_HOUR = 4;
const HAPPINESS_PER_HOUR = 3;
/** One person cannot keep up with a whole server, so personal pets decay at half speed. */
const PERSONAL_DECAY = 0.5;

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export class Pet {
  private constructor(private data: PetSnapshot) {}

  static adopt(identity: Pick<PetSnapshot, 'id' | 'guildId' | 'ownerId' | 'name'>, now: number): Pet {
    return new Pet({
      ...identity,
      stats: { fullness: START, happiness: START, xp: 0, ranAway: false, coaxers: [], updatedAt: now },
    });
  }

  static restore(snapshot: PetSnapshot): Pet {
    return new Pet(structuredClone(snapshot));
  }

  /** Returns the cleaned name, or null when it is not 1-20 characters long. */
  static parseName(input: string): string | null {
    const name = input.normalize('NFC').replace(/[\s\p{C}]+/gu, ' ').trim();
    const length = [...name].length;
    return length >= 1 && length <= MAX_NAME_LENGTH ? name : null;
  }

  get id() { return this.data.id; }
  get ownerId() { return this.data.ownerId; }
  get name() { return this.data.name; }
  get fullness() { return this.data.stats.fullness; }
  get happiness() { return this.data.stats.happiness; }
  get xp() { return this.data.stats.xp; }
  get ranAway() { return this.data.stats.ranAway; }
  get coaxers(): readonly string[] { return this.data.stats.coaxers; }
  get stage(): Stage { return stageAt(this.xp); }

  get state(): PetState {
    if (this.ranAway) return 'ranAway';
    if (this.fullness < LOW) return 'hungry';
    if (this.happiness < LOW) return 'sulking';
    return isAsleepAt(this.data.stats.updatedAt) ? 'asleep' : 'normal';
  }

  toSnapshot(): PetSnapshot {
    return structuredClone(this.data);
  }

  rename(name: string): void {
    this.data.name = name;
  }

  /** Lets time pass up to `now`, skipping the pauses, which must be in order. */
  advanceTo(now: number, pauses: readonly Pause[] = []): void {
    const { stats } = this.data;
    for (const pause of pauses) {
      const to = pause.to ?? now;
      if (to <= stats.updatedAt) continue;
      this.decayUntil(pause.from);
      stats.updatedAt = to;
    }
    this.decayUntil(now);
  }

  /** Why the pet would reject an action, or null when it would accept. */
  refusalFor(action: CareAction): Refusal | null {
    if (this.ranAway) return 'ranAway';
    return action === 'feed' && this.happiness < LOW ? 'sulking' : null;
  }

  /** Returns the new stage when the pet evolves. */
  apply(effect: Effect): Stage | null {
    const { stats } = this.data;
    const before = this.stage;
    stats.fullness = clamp(stats.fullness + effect.fullness);
    stats.happiness = clamp(stats.happiness + effect.happiness);
    stats.xp += effect.xp;
    return this.stage === before ? null : this.stage;
  }

  /** The pet returns once `needed` distinct members have asked. */
  coax(userId: string, needed: number): 'notAway' | 'alreadyAsked' | 'waiting' | 'returned' {
    const { stats } = this.data;
    if (!stats.ranAway) return 'notAway';
    if (stats.coaxers.length < needed && stats.coaxers.includes(userId)) return 'alreadyAsked';
    if (!stats.coaxers.includes(userId)) stats.coaxers.push(userId);
    if (stats.coaxers.length < needed) return 'waiting';
    Object.assign(stats, { ranAway: false, coaxers: [], fullness: AFTER_RETURN, happiness: AFTER_RETURN });
    return 'returned';
  }

  /** Decays segment by segment, because rates differ between day and night. */
  private decayUntil(now: number): void {
    const { stats } = this.data;
    const pace = this.ownerId === null ? 1 : PERSONAL_DECAY;
    while (stats.updatedAt < now && !stats.ranAway) {
      const asleep = isAsleepAt(stats.updatedAt);
      const fullnessRate = asleep ? 0 : (pace * FULLNESS_PER_HOUR) / HOUR;
      const happinessRate = (pace * HAPPINESS_PER_HOUR * (asleep ? 0.5 : 1)) / HOUR;

      let end = Math.min(now, nextSleepBoundary(stats.updatedAt));
      const starvesAt = fullnessRate > 0 ? stats.updatedAt + stats.fullness / fullnessRate : Infinity;
      if (starvesAt <= end) {
        end = starvesAt;
        stats.ranAway = true;
      }
      const elapsed = end - stats.updatedAt;
      stats.fullness = stats.ranAway ? 0 : clamp(stats.fullness - fullnessRate * elapsed);
      stats.happiness = clamp(stats.happiness - happinessRate * elapsed);
      stats.updatedAt = end;
    }
    stats.updatedAt = Math.max(stats.updatedAt, now);
  }
}
