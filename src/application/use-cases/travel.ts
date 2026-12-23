import { TRIPS, type Homecoming, type TripHours, type TripRefusal } from '../../domain/journey.ts';
import type { PlaceId } from '../../domain/places.ts';
import type { Stage } from '../../domain/stage.ts';
import { CoupleHousehold, type Actor, type Households, type Unavailable } from '../households.ts';
import type { PhotoRepository, Random, UserRepository } from '../ports.ts';

export type DepartResult =
  | Unavailable
  | { kind: 'refused'; home: CoupleHousehold; reason: TripRefusal | 'noCoins' }
  /** `call` is the partner, unless that person turned reminders off. */
  | { kind: 'left'; home: CoupleHousehold; call: string | null };
export type PackResult = Unavailable | { kind: 'packed' | 'already' | 'noTrip'; home: CoupleHousehold };
export type WelcomeResult =
  | Unavailable
  | { kind: 'noTrip'; home: CoupleHousehold }
  | { kind: 'away'; home: CoupleHousehold; returnsAt: number }
  | { kind: 'home'; home: CoupleHousehold; news: Homecoming; evolvedTo: Stage | null };

/** Trips of a couple's pet: sending it off, packing together, and opening what it brought home. */
export class Travel {
  constructor(
    private readonly households: Households, private readonly photos: PhotoRepository,
    private readonly users: UserRepository, private readonly random: Random,
  ) {}

  depart(coupleId: string, actor: Actor, place: PlaceId, hours: TripHours, now: number): Promise<DepartResult> {
    return this.open<DepartResult>(coupleId, actor, now, async (home) => {
      const { couple, pet } = home;
      const reason = couple.journey.refusalFor(pet, place, hours, couple.bond.level, now)
        ?? (couple.coins < TRIPS[hours].price ? 'noCoins' as const : null);
      if (reason) return { kind: 'refused', home, reason };
      home.spend(TRIPS[hours].price);
      couple.journey.depart(actor.userId, pet, place, hours, now);
      home.note('depart', now, 0, place);
      await home.save();
      const partner = couple.partnerOf(actor.userId);
      return { kind: 'left', home, call: (await this.users.find(partner)).acceptsReminders ? partner : null };
    });
  }

  pack(coupleId: string, actor: Actor, now: number): Promise<PackResult> {
    return this.open<PackResult>(coupleId, actor, now, async (home) => {
      const kind = home.couple.journey.pack(actor.userId, now);
      if (kind === 'packed') {
        home.note('packed', now, 0, home.couple.journey.trip!.place);
        await home.save();
      }
      return { kind, home };
    });
  }

  welcome(coupleId: string, actor: Actor, now: number): Promise<WelcomeResult> {
    return this.open<WelcomeResult>(coupleId, actor, now, async (home) => {
      const { couple, pet } = home;
      const { returnsAt } = couple.journey;
      if (returnsAt === null) return { kind: 'noTrip', home };
      const news = couple.journey.welcome(now, this.random);
      if (!news) return { kind: 'away', home, returnsAt };

      const { trip, gifts, coins, reward, effect } = news;
      home.earn(coins);
      if (reward) pet.receive(reward);
      const evolvedTo = pet.apply(effect);
      home.note('welcome', now, effect.xp, trip.place);
      if (evolvedTo) home.note('evolved', now, 0, evolvedTo.id);
      // The photo goes first and always has the same key: a crash can neither lose it nor store it twice.
      await this.photos.save({
        coupleId: couple.id, number: trip.number, place: trip.place, hours: trip.hours, takenAt: trip.startedAt, name: pet.name,
        species: trip.species, stage: trip.stage, outfit: trip.outfit, gifts: gifts.map(({ souvenir }) => souvenir),
      });
      await home.save();
      return { kind: 'home', home, news, evolvedTo };
    });
  }

  private open<T>(coupleId: string, actor: Actor, now: number, task: (home: CoupleHousehold) => Promise<T>): Promise<T | Unavailable> {
    return this.households.open<T | Unavailable>({ coupleId }, actor, now, async (home) =>
      home instanceof CoupleHousehold ? task(home) : { kind: 'notYours' });
  }
}
