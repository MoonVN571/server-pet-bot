import { HOUR, isAsleepAt, MINUTE, nextSleepBoundary } from './calendar.ts';
import { newHome, nextLevelCost, PERKS, type Home, type HomePart } from './home.ts';
import { stageAt, type Stage } from './stage.ts';
import { ITEMS, type ItemId, type Outfit, type Wardrobe } from './wardrobe.ts';

export interface Effect {
  fullness: number;
  happiness: number;
  xp: number;
}

export const CARE_ACTIONS = {
  chat: { effect: { fullness: 1, happiness: 0, xp: 1 }, cooldown: MINUTE, coins: 1 },
  feed: { effect: { fullness: 15, happiness: 0, xp: 5 }, cooldown: HOUR, coins: 5 },
  stroke: { effect: { fullness: 0, happiness: 10, xp: 3 }, cooldown: 30 * MINUTE, coins: 3 },
} as const satisfies Record<string, { effect: Effect; cooldown: number; coins: number }>;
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
  home: Home;
  wardrobe: Wardrobe;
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
      home: newHome(),
      wardrobe: { owned: [], worn: {} },
    });
  }

  /** Pets stored before v3 have no home or wardrobe yet. */
  static restore(snapshot: Omit<PetSnapshot, 'home' | 'wardrobe'> & Partial<PetSnapshot>): Pet {
    return new Pet(structuredClone({ ...snapshot, home: snapshot.home ?? newHome(), wardrobe: snapshot.wardrobe ?? { owned: [], worn: {} } }));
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
  get home(): Readonly<Home> { return this.data.home; }
  get outfit(): Readonly<Outfit> { return this.data.wardrobe.worn; }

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

  /** What an action does, including what the home adds. */
  effectOf(action: CareAction): Effect {
    const effect: Effect = { ...CARE_ACTIONS[action].effect };
    if (action === 'feed') effect.fullness += this.home.bowl.level * PERKS.bowl.feedFullness;
    if (action === 'stroke') effect.happiness += this.home.yard.level * PERKS.yard.strokeHappiness;
    return effect;
  }

  /** Coins still needed for the next level of a part, or null at the highest level. */
  missingFor(part: HomePart): number | null {
    const { level, paid } = this.data.home[part];
    const cost = nextLevelCost(level, this.ownerId === null);
    return cost === null ? null : cost - paid;
  }

  /** Pays towards a part, never more than `missingFor`. Returns true when it levels up. */
  improveHome(part: HomePart, coins: number): boolean {
    const missing = this.missingFor(part);
    if (missing === null || coins > missing) throw new RangeError(`Cannot pay ${coins} for ${part}`);
    const progress = this.data.home[part];
    if (coins < missing) {
      progress.paid += coins;
      return false;
    }
    this.data.home[part] = { level: progress.level + 1, paid: 0 };
    return true;
  }

  owns(item: ItemId): boolean {
    return this.data.wardrobe.owned.includes(item);
  }

  isWearing(item: ItemId): boolean {
    return this.outfit[ITEMS[item].slot] === item;
  }

  receive(item: ItemId): void {
    if (!this.owns(item)) this.data.wardrobe.owned.push(item);
  }

  /** Puts an owned item on, or takes it off. One item fits in each slot. */
  toggleItem(item: ItemId): void {
    if (!this.owns(item)) throw new Error(`The pet does not own ${item}`);
    const { worn } = this.data.wardrobe;
    if (this.isWearing(item)) delete worn[ITEMS[item].slot];
    else worn[ITEMS[item].slot] = item;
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
    const fullnessPace = pace * (1 + this.home.pillars.level * PERKS.pillars.fullnessDecay);
    const happinessPace = pace * (1 + this.home.roof.level * PERKS.roof.happinessDecay);
    while (stats.updatedAt < now && !stats.ranAway) {
      const asleep = isAsleepAt(stats.updatedAt);
      const fullnessRate = asleep ? 0 : (fullnessPace * FULLNESS_PER_HOUR) / HOUR;
      const happinessRate = (happinessPace * HAPPINESS_PER_HOUR * (asleep ? 0.5 : 1)) / HOUR;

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
