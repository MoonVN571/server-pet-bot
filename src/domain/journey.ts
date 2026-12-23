import { dayOf, HOUR } from './calendar.ts';
import { PLACE_IDS, PLACES, souvenirsOf, SOUVENIR_IDS, isRare, type PlaceId, type SouvenirId } from './places.ts';
import type { Effect, Pet } from './pet.ts';
import type { Species } from './species.ts';
import type { StageId } from './stage.ts';
import type { ItemId, Outfit } from './wardrobe.ts';

/** Trips by their length in hours. `rare` is the chance for each gift. */
export const TRIPS = {
  1: { price: 10, gifts: 1, rare: 0.03, effect: { fullness: 0, happiness: 10, xp: 10 } },
  4: { price: 20, gifts: 1, rare: 0.08, effect: { fullness: 0, happiness: 15, xp: 20 } },
  8: { price: 40, gifts: 2, rare: 0.08, effect: { fullness: 0, happiness: 20, xp: 30 } },
} as const satisfies Record<number, { price: number; gifts: number; rare: number; effect: Effect }>;
export type TripHours = keyof typeof TRIPS;
export const TRIP_HOURS = [1, 4, 8] as const satisfies readonly TripHours[];
export const isTripHours = (value: number): value is TripHours => TRIP_HOURS.includes(value as TripHours);

const LONGEST: TripHours = 8;
export const TRIPS_PER_DAY = 2;
export const LONG_TRIPS_PER_DAY = 1;
/** Enough for the longest trip, so a pet never runs away on the road. */
export const FULLNESS_TO_LEAVE = 40;
const BOTH_PACKED = 1.5;
/** At one place, a rare gift comes after this many without one at the latest. */
export const RARE_AT_LATEST = 15;
const DUPLICATE_COINS = { common: 10, rare: 100 } as const;

/** A trip under way, with the pet as it looked when it left: that is what the photo shows. */
export interface Trip {
  number: number;
  place: PlaceId;
  hours: TripHours;
  startedAt: number;
  /** Who helped to pack. The first one sent the pet off. */
  packedBy: string[];
  species: Species;
  stage: StageId;
  outfit: Outfit;
}

export interface JourneySnapshot {
  trip: Trip | null;
  /** The day the counts below belong to. */
  day: number;
  trips: number;
  longTrips: number;
  /** All trips so far. */
  total: number;
  souvenirs: SouvenirId[];
  /** Gifts since the last rare one, per place. */
  dry: Partial<Record<PlaceId, number>>;
}

export type TripRefusal =
  | 'locked' | 'away' | 'waiting' | 'ranAway' | 'asleep' | 'sulking' | 'busy' | 'tooYoung' | 'tooHungry' | 'tripsUsed' | 'longUsed';

export interface TripGift {
  souvenir: SouvenirId;
  /** What it was exchanged for when they already had one, otherwise 0. */
  coins: number;
}

export interface Homecoming {
  trip: Trip;
  gifts: TripGift[];
  coins: number;
  effect: Effect;
  /** The item for a set that this trip completed. */
  reward: ItemId | null;
}

/** Trips of a couple's pet and the souvenirs it brought home. */
export class Journey {
  constructor(private readonly data: JourneySnapshot) {}

  static fresh(): JourneySnapshot {
    return { trip: null, day: 0, trips: 0, longTrips: 0, total: 0, souvenirs: [], dry: {} };
  }

  get trip(): Readonly<Trip> | null { return this.data.trip; }
  get total() { return this.data.total; }

  /** When the pet is back, or null when it is not on a trip. */
  get returnsAt(): number | null {
    const { trip } = this.data;
    return trip && trip.startedAt + trip.hours * HOUR;
  }

  isAway(now: number): boolean {
    return this.returnsAt !== null && now < this.returnsAt;
  }

  /** Back home, with gifts nobody has opened yet. */
  isWaiting(now: number): boolean {
    return this.returnsAt !== null && now >= this.returnsAt;
  }

  has(souvenir: SouvenirId): boolean {
    return this.data.souvenirs.includes(souvenir);
  }

  isComplete(place: PlaceId): boolean {
    return souvenirsOf(place).every((souvenir) => this.has(souvenir));
  }

  /** The items for all complete sets. */
  get rewards(): ItemId[] {
    return PLACE_IDS.filter((place) => this.isComplete(place)).map((place) => PLACES[place].reward);
  }

  /** Trips left today: of any length, and of the longest. */
  leftToday(now: number): { trips: number; long: number } {
    const today = this.data.day === dayOf(now);
    const trips = TRIPS_PER_DAY - (today ? this.data.trips : 0);
    return { trips, long: Math.min(trips, LONG_TRIPS_PER_DAY - (today ? this.data.longTrips : 0)) };
  }

  /** Why the pet cannot leave now, or null when it can. The pet must be up to date. */
  refusalFor(pet: Pet, place: PlaceId, hours: TripHours, closenessLevel: number, now: number): TripRefusal | null {
    if (this.isAway(now)) return 'away';
    if (this.isWaiting(now)) return 'waiting';
    if (closenessLevel < PLACES[place].level) return 'locked';
    if (pet.stage.id === 'egg') return 'tooYoung';
    if (pet.ranAway) return 'ranAway';
    if (pet.fullness < FULLNESS_TO_LEAVE) return 'tooHungry';
    if (pet.state === 'sulking' || pet.state === 'asleep') return pet.state;
    if (pet.event) return 'busy';
    const left = this.leftToday(now);
    if (left.trips <= 0) return 'tripsUsed';
    return hours === LONGEST && left.long <= 0 ? 'longUsed' : null;
  }

  depart(userId: string, pet: Pet, place: PlaceId, hours: TripHours, now: number): void {
    const { data } = this;
    if (data.day !== dayOf(now)) Object.assign(data, { day: dayOf(now), trips: 0, longTrips: 0 });
    data.trips++;
    if (hours === LONGEST) data.longTrips++;
    data.total++;
    data.trip = {
      number: data.total, place, hours, startedAt: now, packedBy: [userId],
      species: pet.species, stage: pet.stage.id, outfit: { ...pet.outfit },
    };
  }

  /** The other one adds something to the bag, any time before the pet is back. */
  pack(userId: string, now: number): 'packed' | 'already' | 'noTrip' {
    const { trip } = this.data;
    if (!trip || !this.isAway(now)) return 'noTrip';
    if (trip.packedBy.includes(userId)) return 'already';
    trip.packedBy.push(userId);
    return 'packed';
  }

  /** Opens the bag once the pet is back. Two numbers from `random` decide each gift. */
  welcome(now: number, random: () => number): Homecoming | null {
    const { trip } = this.data;
    if (!trip || !this.isWaiting(now)) return null;
    const wasComplete = this.isComplete(trip.place);
    const { gifts: count, rare, effect } = TRIPS[trip.hours];
    const chance = rare * (trip.packedBy.length > 1 ? BOTH_PACKED : 1);
    const gifts = Array.from({ length: count }, () => this.receive(trip.place, chance, random));
    this.data.trip = null;
    return {
      trip, gifts, effect: { ...effect },
      coins: gifts.reduce((sum, gift) => sum + gift.coins, 0),
      reward: !wasComplete && this.isComplete(trip.place) ? PLACES[trip.place].reward : null,
    };
  }

  private receive(place: PlaceId, chance: number, random: () => number): TripGift {
    const { common, rare } = PLACES[place];
    const dry = this.data.dry[place] ?? 0;
    const lucky = random() < chance || dry + 1 >= RARE_AT_LATEST;
    const souvenir = lucky ? rare : common[Math.floor(random() * common.length)]!;
    this.data.dry[place] = lucky ? 0 : dry + 1;
    if (this.has(souvenir)) return { souvenir, coins: DUPLICATE_COINS[isRare(souvenir) ? 'rare' : 'common'] };
    this.data.souvenirs.push(souvenir);
    return { souvenir, coins: 0 };
  }

  /** Ends a trip that is still under way and returns what it cost. A pet that is already back keeps its gifts. */
  cancel(now: number): number {
    const { trip } = this.data;
    if (!trip || !this.isAway(now)) return 0;
    this.data.trip = null;
    return TRIPS[trip.hours].price;
  }

  /** Developer tools. */
  finishNow(now: number): void {
    if (this.data.trip) this.data.trip.startedAt = Math.min(this.data.trip.startedAt, now - this.data.trip.hours * HOUR);
  }

  collectAll(): void {
    this.data.souvenirs = [...SOUVENIR_IDS];
  }

  resetDay(): void {
    Object.assign(this.data, { trips: 0, longTrips: 0 });
  }
}
