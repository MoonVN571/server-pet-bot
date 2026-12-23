import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Journey, RARE_AT_LATEST, type JourneySnapshot, type TripHours } from '../src/domain/journey.ts';
import { PLACE_IDS, PLACES, SOUVENIR_IDS, souvenirsOf, type PlaceId } from '../src/domain/places.ts';
import { ITEM_IDS, comesFromTrips } from '../src/domain/wardrobe.ts';
import { DAY, HOUR, NOON, petWith, vn } from './support.ts';

const pet = (stats = {}, at = NOON) => petWith({ xp: 500, ...stats }, { kind: 'couple' }, at);
const never = () => 0.99; // no luck, and the last common souvenir

test('every place has four souvenirs of its own and a reward that is not for sale', () => {
  assert.equal(new Set(SOUVENIR_IDS).size, PLACE_IDS.length * 4);
  const rewards = PLACE_IDS.map((place) => PLACES[place].reward);
  assert.deepEqual([...rewards].sort(), ITEM_IDS.filter(comesFromTrips).sort());
});

test('a pet only leaves when it is ready', () => {
  const journey = new Journey(Journey.fresh());
  const why = (it = pet(), place: PlaceId = 'hoiAn', hours: TripHours = 4, level = 0, now = NOON) => journey.refusalFor(it, place, hours, level, now);
  assert.equal(why(), null);
  assert.equal(why(pet({ xp: 99 })), 'tooYoung');
  assert.equal(why(pet({ fullness: 39 })), 'tooHungry');
  assert.equal(why(pet({ happiness: 24 })), 'sulking');
  assert.equal(why(pet({ ranAway: true, fullness: 0 })), 'ranAway');
  assert.equal(why(pet({}, vn('02:00'))), 'asleep');
  assert.equal(why(pet(), 'saPa', 4, 1), 'locked');
  assert.equal(why(pet(), 'saPa', 4, 2), null);
  const busy = pet();
  busy.startEvent('foodTruck', 2, NOON);
  assert.equal(why(busy), 'busy');
});

test('the longest trip never lets a pet run away', () => {
  const traveller = pet({ fullness: 40 }, vn('06:00'));
  traveller.advanceTo(vn('14:00'));
  assert.equal(traveller.ranAway, false);
  assert.ok(traveller.fullness >= 24);
});

test('two trips a day, one of them long, counted by the day of departure in Vietnam', () => {
  const journey = new Journey(Journey.fresh());
  const go = (hours: TripHours, now: number) => {
    const refusal = journey.refusalFor(pet({}, now), 'hoiAn', hours, 0, now);
    if (!refusal) journey.depart('a', pet({}, now), 'hoiAn', hours, now);
    return refusal;
  };
  const day = vn('08:00');
  assert.equal(go(8, day), null);
  assert.equal(go(1, day + HOUR), 'away');
  assert.equal(go(1, day + 8 * HOUR), 'waiting');
  assert.ok(journey.welcome(day + 8 * HOUR, never));
  assert.equal(go(8, day + 9 * HOUR), 'longUsed');
  assert.equal(go(4, day + 9 * HOUR), null);
  journey.welcome(day + 13 * HOUR, never);
  assert.equal(go(1, day + 14 * HOUR), 'tripsUsed');
  assert.equal(go(8, day + DAY), null);
});

test('the photo shows the pet as it left, and gifts are opened once', () => {
  const journey = new Journey(Journey.fresh());
  const traveller = pet();
  traveller.receive('beanie');
  traveller.toggleItem('beanie');
  journey.depart('a', traveller, 'hoiAn', 8, NOON);
  traveller.toggleItem('beanie');
  traveller.changeSpecies('carp');
  assert.equal(journey.welcome(NOON + 8 * HOUR - 1, never), null);
  const back = journey.welcome(NOON + 8 * HOUR, never)!;
  assert.deepEqual([back.trip.species, back.trip.outfit], ['dog', { head: 'beanie' }]);
  assert.deepEqual(back.gifts, [{ souvenir: 'potteryCup', coins: 0 }, { souvenir: 'potteryCup', coins: 10 }]);
  assert.equal(back.coins, 10);
  assert.equal(journey.welcome(NOON + 9 * HOUR, never), null);
});

test('packing together makes rare gifts likelier, and the rare one never takes more than fifteen', () => {
  const journey = new Journey(Journey.fresh());
  const almost = () => 0.1; // lucky at 12%, not at 8%
  const trip = (packers: string[], random: () => number) => {
    journey.resetDay();
    journey.depart(packers[0]!, pet(), 'hoiAn', 4, NOON);
    for (const packer of packers.slice(1)) assert.equal(journey.pack(packer, NOON), 'packed');
    return journey.welcome(NOON + 4 * HOUR, random)!.gifts[0]!.souvenir;
  };
  assert.equal(trip(['a'], almost), 'paperLantern');
  assert.equal(trip(['a', 'b'], almost), 'waterLantern');
  const row = Array.from({ length: RARE_AT_LATEST }, () => trip(['a'], never));
  assert.equal(row.indexOf('waterLantern'), RARE_AT_LATEST - 1);
  journey.depart('a', pet(), 'hoiAn', 4, NOON);
  assert.equal(journey.pack('a', NOON), 'already');
  assert.equal(journey.pack('b', NOON + 4 * HOUR), 'noTrip');
});

test('a complete set brings its item once', () => {
  const data: JourneySnapshot = { ...Journey.fresh(), souvenirs: souvenirsOf('hue').slice(0, 3) };
  const journey = new Journey(data);
  const trip = () => { journey.resetDay(); journey.depart('a', pet(), 'hue', 1, NOON); return journey.welcome(NOON + HOUR, () => 0)!; };
  assert.deepEqual(journey.rewards, []);
  assert.equal(trip().reward, 'courtRobe');
  assert.deepEqual(journey.rewards, ['courtRobe']);
  const again = trip();
  assert.deepEqual([again.reward, again.coins], [null, 100]);
});

test('a trip that is called off is paid back, a finished one is kept', () => {
  const journey = new Journey(Journey.fresh());
  journey.depart('a', pet(), 'hoiAn', 8, NOON);
  assert.equal(journey.cancel(NOON + HOUR), 40);
  assert.equal(journey.trip, null);
  journey.depart('a', pet(), 'hoiAn', 1, NOON);
  assert.equal(journey.cancel(NOON + HOUR), 0);
  assert.ok(journey.isWaiting(NOON + HOUR));
});

test('collecting everything takes weeks, not days', () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const daysOf = (lengths: TripHours[]) => {
    const journey = new Journey(Journey.fresh());
    for (let day = 0; ; day++) {
      for (const hours of lengths) {
        const place = PLACE_IDS.find((id) => !journey.isComplete(id));
        if (!place) return day;
        journey.resetDay();
        journey.depart('a', pet(), place, hours, NOON);
        journey.pack('b', NOON);
        journey.welcome(NOON + hours * HOUR, random);
      }
    }
  };
  const average = (lengths: TripHours[]) => Array.from({ length: 200 }, () => daysOf(lengths)).reduce((a, b) => a + b) / 200;
  const [diligent, relaxed] = [average([8, 4]), average([8])];
  assert.ok(diligent > 21 && diligent < 35, String(diligent));
  assert.ok(relaxed > 34 && relaxed < 50, String(relaxed));
});
