import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { MongoClient } from 'mongodb';
import { KeyedMutex } from '../src/application/keyed-mutex.ts';
import { PetFinder } from '../src/application/pet-finder.ts';
import { AdoptPet } from '../src/application/use-cases/adopt-pet.ts';
import { CareForPet } from '../src/application/use-cases/care-for-pet.ts';
import { CoaxPet } from '../src/application/use-cases/coax-pet.ts';
import { ConfigureGuild } from '../src/application/use-cases/configure-guild.ts';
import { DressPet } from '../src/application/use-cases/dress-pet.ts';
import { EarnDaily } from '../src/application/use-cases/earn-daily.ts';
import { GetLeaderboard } from '../src/application/use-cases/get-leaderboard.ts';
import { GetOverview } from '../src/application/use-cases/get-overview.ts';
import { ImproveHome } from '../src/application/use-cases/improve-home.ts';
import { PlayEvent } from '../src/application/use-cases/play-event.ts';
import { RenameChannel } from '../src/application/use-cases/rename-channel.ts';
import { RenamePet } from '../src/application/use-cases/rename-pet.ts';
import { StartMoment } from '../src/application/use-cases/start-moment.ts';
import type { PetStats } from '../src/domain/pet.ts';
import { openDatabase } from '../src/infrastructure/mongo/database.ts';
import { nameChannel } from '../src/presentation/channel-name.ts';
import { HOUR, memoryRepositories, MIN, NOON, petWith, type Repositories } from './support.ts';

const admin = { userId: 'admin', canManage: true };
const user = (userId: string) => ({ userId, canManage: false });
const SHARED = { kind: 'shared' } as const;
const mine = (userId: string) => ({ kind: 'mine', userId }) as const;

async function world(repositories: Repositories) {
  const { guilds, pets, members } = repositories;
  const mutex = new KeyedMutex();
  const finder = new PetFinder(guilds, pets);
  const overview = new GetOverview(finder, members);
  const w = {
    ...repositories, finder,
    configure: new ConfigureGuild(guilds, mutex),
    adopt: new AdoptPet(guilds, pets, mutex),
    rename: new RenamePet(finder, pets, mutex),
    care: new CareForPet(finder, pets, members, mutex),
    coax: new CoaxPet(finder, pets, mutex),
    top: new GetLeaderboard(guilds, pets, members),
    moments: new StartMoment(guilds, pets, mutex, () => 0), // always an event, always the first one (2 helpers)
    play: new PlayEvent(guilds, finder, pets, members, mutex, () => 0.99), // never drops
    lucky: new PlayEvent(guilds, finder, pets, members, mutex, () => 0),
    improve: new ImproveHome(overview, pets, members, mutex),
    dress: new DressPet(overview, pets, members, mutex),
    daily: new EarnDaily(overview, members, mutex),
    channel: new RenameChannel(guilds, finder, mutex, nameChannel),
    async give(userId: string, coins: number) {
      const member = await members.find('g', userId);
      member.earn(coins);
      await members.save(member);
    },
    /** Overwrites the stats of a stored pet. */
    async tweak(id: string, stats: Partial<PetStats>) {
      const snapshot = (await pets.find(id))!.toSnapshot();
      await pets.save(petWithSnapshot(snapshot, stats));
    },
  };
  await w.configure.execute('g', { channelId: 'c', coaxersNeeded: 2 }, 'en', NOON);
  await w.adopt.execute('g', admin, 'Mochi', NOON);
  return w;
}
const petWithSnapshot = (s: ReturnType<ReturnType<typeof petWith>['toSnapshot']>, stats: Partial<PetStats>) =>
  petWith({ ...s.stats, ...stats }, s.ownerId);
type World = Awaited<ReturnType<typeof world>>;

function suite(label: string, skip: boolean, withRepositories: (run: (r: Repositories) => Promise<void>) => Promise<void>) {
  const scenario = (name: string, run: (w: World) => Promise<void>) =>
    test(`${label}: ${name}`, { skip }, () => withRepositories(async (r) => run(await world(r))));

  scenario('setup and adoption rules', async (w) => {
    assert.equal(await w.configure.execute('new', {}, 'en', NOON), null);
    assert.equal((await w.adopt.execute('new', admin, 'Bi', NOON)).kind, 'notSetUp');
    assert.equal((await w.adopt.execute('g', user('a'), 'Bi', NOON)).kind, 'forbidden');
    assert.equal((await w.adopt.execute('g', admin, 'Bi', NOON)).kind, 'alreadyAdopted');
    assert.equal((await w.adopt.execute('g', admin, ' ', NOON)).kind, 'invalidName');
    assert.equal((await w.rename.execute('g', user('a'), 'Bi', NOON)).kind, 'forbidden');
    assert.equal((await w.rename.execute('g', admin, 'Bi', NOON)).kind, 'renamed');
  });

  scenario('cooldowns are per member and per action', async (w) => {
    const care = (who: string, action: 'feed' | 'stroke', at: number) => w.care.execute('g', who, SHARED, action, at);
    assert.equal((await care('a', 'feed', NOON)).kind, 'done');
    const again = await care('a', 'feed', NOON + MIN);
    assert.equal(again.kind === 'cooldown' && again.readyAt, NOON + HOUR);
    assert.equal((await care('a', 'stroke', NOON + MIN)).kind, 'done');
    assert.equal((await care('b', 'feed', NOON + MIN)).kind, 'done');
    assert.equal((await care('a', 'feed', NOON + HOUR)).kind, 'done');
    const board = await w.top.execute('g');
    assert.deepEqual(board.kind === 'caretakers' && board.members.map(({ userId, xp }) => ({ userId, xp })), [{ userId: 'a', xp: 13 }, { userId: 'b', xp: 5 }]);
  });

  scenario('a sulking pet refuses food without using the cooldown', async (w) => {
    await w.tweak('g', { happiness: 20 });
    const refused = await w.care.execute('g', 'a', SHARED, 'feed', NOON);
    assert.equal(refused.kind === 'refused' && refused.reason, 'sulking');
    assert.equal((await w.care.execute('g', 'a', SHARED, 'stroke', NOON)).kind, 'done');
    assert.equal((await w.care.execute('g', 'a', SHARED, 'feed', NOON)).kind, 'done');
  });

  scenario('runs away, then comes back', async (w) => {
    const later = NOON + 72 * HOUR;
    assert.equal((await w.care.execute('g', 'a', mine('a'), 'chat', later)).kind, 'refused');
    assert.equal((await w.coax.execute('g', 'a', SHARED, later)).kind, 'waiting');
    assert.equal((await w.coax.execute('g', 'a', SHARED, later)).kind, 'alreadyAsked');
    assert.equal((await w.coax.execute('g', 'b', SHARED, later)).kind, 'returned');
  });

  scenario('simultaneous clicks lose nothing and cannot bypass a cooldown', async (w) => {
    const same = await Promise.all(Array.from({ length: 10 }, () => w.care.execute('g', 'a', SHARED, 'feed', NOON)));
    assert.equal(same.filter((r) => r.kind === 'done').length, 1);
    await Promise.all(Array.from({ length: 20 }, (_, i) => w.care.execute('g', `u${i}`, mine(`u${i}`), 'chat', NOON)));
    assert.equal((await w.pets.find('g'))?.xp, 25);
  });

  scenario('switching modes keeps both worlds and freezes the idle one', async (w) => {
    await w.configure.execute('g', { mode: 'personal' }, 'en', NOON);
    assert.equal((await w.care.execute('g', 'a', SHARED, 'feed', NOON)).kind, 'wrongMode');
    assert.equal((await w.finder.find('g', mine('a'), NOON)).kind, 'noPet');
    assert.equal((await w.adopt.execute('g', user('a'), 'Bi', NOON)).kind, 'adopted');
    assert.equal((await w.care.execute('g', 'b', { kind: 'owned', ownerId: 'a' }, 'feed', NOON)).kind, 'done');
    const board = await w.top.execute('g');
    assert.deepEqual(board.kind === 'pets' && board.pets.map((p) => [p.ownerId, p.xp]), [['a', 5]]);

    const back = NOON + 72 * HOUR;
    await w.configure.execute('g', { mode: 'shared' }, 'en', back);
    const shared = await w.finder.find('g', mine('a'), back);
    assert.deepEqual(shared.kind === 'found' && [shared.pet.name, shared.pet.fullness], ['Mochi', 80]);

    await w.configure.execute('g', { mode: 'personal' }, 'en', back + HOUR);
    const own = await w.finder.find('g', mine('a'), back + HOUR);
    assert.equal(own.kind === 'found' && own.pet.ranAway, true); // it lived through 72 active hours
  });

  scenario('a shared event is won by enough helpers, once', async (w) => {
    const started = await w.moments.eventNow('g', NOON);
    assert.ok(started.kind === 'event');
    assert.equal((await w.moments.eventNow('g', NOON)).kind, 'busy');
    const join = (who: string) => w.play.join('g', who, started.event.startedAt, NOON + MIN);
    assert.equal((await join('a')).kind, 'joined');
    assert.equal((await join('a')).kind, 'alreadyJoined');
    assert.equal((await join('b')).kind, 'completed');
    assert.equal((await join('c')).kind, 'closed');
    assert.equal((await w.pets.find('g'))?.xp, 15);
    const board = await w.top.execute('g');
    assert.deepEqual(board.kind === 'caretakers' && board.members.map((m) => [m.xp, m.coins]), [[5, 15], [5, 15]]);
    assert.equal((await w.moments.eventNow('g', NOON + 2 * MIN)).kind, 'tooSoon');
  });

  scenario('a missed event costs happiness once', async (w) => {
    const started = await w.moments.eventNow('g', NOON);
    assert.ok(started.kind === 'event');
    await w.play.attachMessage('g', started.event.startedAt, 'message');
    assert.equal(await w.play.endIfOver('g', NOON + 4 * MIN), null);
    assert.equal((await w.play.endIfOver('g', NOON + 5 * MIN))?.event.messageId, 'message');
    assert.equal(await w.play.endIfOver('g', NOON + 6 * MIN), null);
    assert.ok(Math.abs((await w.pets.find('g'))!.happiness - (80 - 3 / 12 - 10)) < 1e-6);
  });

  scenario('in a personal event everyone helps their own pet', async (w) => {
    await w.configure.execute('g', { mode: 'personal' }, 'en', NOON);
    assert.equal((await w.moments.eventNow('g', NOON)).kind, 'noPet');
    for (const id of ['a', 'b']) await w.adopt.execute('g', user(id), `Pet ${id}`, NOON);
    const started = await w.moments.eventNow('g', NOON);
    assert.ok(started.kind === 'event');
    const join = (who: string) => w.play.join('g', who, started.event.startedAt, NOON);
    assert.deepEqual([(await join('a')).kind, (await join('b')).kind, (await join('c')).kind], ['joined', 'joined', 'noPet']);
    assert.deepEqual([(await w.pets.find('g:a'))?.xp, (await w.pets.find('g:b'))?.xp], [15, 15]);
  });

  scenario('scheduled moments run once, then wait', async (w) => {
    const at = NOON + 10 * MIN;
    assert.equal(await w.moments.ifDue('g', NOON, NOON), null);
    assert.equal((await w.moments.ifDue('g', at, at))?.kind, 'event');
    await w.play.endIfOver('g', at + 5 * MIN);
    assert.equal(await w.moments.ifDue('g', at + HOUR, at + HOUR), null);
    assert.equal((await w.moments.ifDue('g', at + 2 * HOUR, at + 2 * HOUR))?.kind, 'event');
  });

  scenario('the channel name follows mood, mode and language', async (w) => {
    assert.equal(await w.channel.begin('g', NOON), 'mochi-playing');
    await w.channel.confirm('g', 'mochi-playing');
    assert.equal(await w.channel.begin('g', NOON + HOUR), null);
    await w.configure.execute('g', { language: 'vi' }, 'en', NOON);
    assert.equal(await w.channel.begin('g', NOON + HOUR), 'mochi-đang-chơi');
    await w.configure.execute('g', { mode: 'personal' }, 'en', NOON);
    assert.equal(await w.channel.begin('g', NOON + 2 * HOUR), 'xóm-pet');
  });

  scenario('care earns coins, and visiting counts', async (w) => {
    await w.configure.execute('g', { mode: 'personal' }, 'en', NOON);
    await w.adopt.execute('g', user('a'), 'Bi', NOON);
    await w.care.execute('g', 'b', { kind: 'owned', ownerId: 'a' }, 'feed', NOON);
    const visitor = await w.members.find('g', 'b');
    assert.deepEqual([visitor.coins, visitor.xp, visitor.toSnapshot().counts], [5, 0, { feed: 1, visit: 1 }]);
  });

  scenario('members build the gate together', async (w) => {
    assert.equal((await w.improve.execute('g', 'a', 'roof', 50, NOON) as { outcome: string }).outcome, 'noCoins');
    await w.give('a', 200);
    await w.give('b', 500);
    const first = await w.improve.execute('g', 'a', 'roof', 999, NOON);
    assert.deepEqual('paid' in first && [first.outcome, first.paid, first.member.coins], ['paid', 200, 0]);
    const second = await w.improve.execute('g', 'b', 'roof', 999, NOON);
    assert.deepEqual('paid' in second && [second.outcome, second.paid, second.member.coins], ['leveledUp', 100, 400]);
    assert.equal((await w.pets.find('g'))?.home.roof.level, 1);
    for (const offer of [-50, 0, Number.NaN]) {
      const result = await w.improve.execute('g', 'b', 'yard', offer || 0, NOON);
      assert.equal('outcome' in result && result.outcome, 'noCoins');
    }
    assert.equal((await w.members.find('g', 'b')).coins, 400);
  });

  scenario('items are bought once and worn by the pet', async (w) => {
    await w.give('a', 310);
    const buy = async () => { const r = await w.dress.buy('g', 'a', 'conicalHat', NOON); return r.kind === 'found' && [r.outcome, r.member.coins]; };
    assert.deepEqual([await buy(), await buy()], [['done', 160], ['done', 160]]);
    const broke = await w.dress.buy('g', 'a', 'brocadeVest', NOON);
    assert.equal('outcome' in broke && broke.outcome, 'noCoins');
    const missing = await w.dress.toggle('g', 'a', 'brocadeVest', NOON);
    assert.equal('outcome' in missing && missing.outcome, 'notOwned');
    assert.deepEqual((await w.pets.find('g'))?.outfit, { head: 'conicalHat' });
    await w.dress.toggle('g', 'a', 'conicalHat', NOON);
    assert.deepEqual((await w.pets.find('g'))?.outfit, {});
  });

  scenario('daily rewards are stored and paid once', async (w) => {
    const coins = async (run: 'checkIn' | 'claimQuests') => { const r = await w.daily[run]('g', 'a', NOON); return r.kind === 'found' && r.coins; };
    assert.deepEqual([await coins('checkIn'), await coins('checkIn'), await coins('claimQuests')], [30, 0, 0]);
    assert.equal((await w.members.find('g', 'a')).coins, 30);
  });

  scenario('a lucky event leaves an item behind', async (w) => {
    const started = await w.moments.eventNow('g', NOON);
    assert.ok(started.kind === 'event');
    assert.equal(started.event.starName, 'Mochi');
    await w.lucky.join('g', 'a', started.event.startedAt, NOON);
    const done = await w.lucky.join('g', 'b', started.event.startedAt, NOON);
    assert.equal(done.kind === 'completed' && done.drop, 'conicalHat');
    assert.equal((await w.pets.find('g'))?.owns('conicalHat'), true);
  });
}

suite('memory', false, (run) => run(memoryRepositories()));

// The same scenarios against MongoDB. Uses and drops a random throwaway database, never an existing one.
const uri = process.env.TEST_MONGODB_URI;
async function withDatabase(run: (name: string) => Promise<void>) {
  const name = `pet_test_${randomUUID().slice(0, 8)}`;
  try {
    await run(name);
  } finally {
    const client = new MongoClient(uri!);
    await client.db(name).dropDatabase();
    await client.close();
  }
}

suite('mongodb', !uri, (run) => withDatabase(async (name) => {
  const database = await openDatabase(uri!, name);
  try {
    await run(database);
  } finally {
    await database.close();
  }
}));

test('mongodb: v1 data is migrated and survives restarts', { skip: !uri }, () => withDatabase(async (name) => {
  const client = new MongoClient(uri!);
  await client.db(name).collection<{ _id: string }>('pets').insertOne({
    _id: 'g', name: 'Mochi', channelId: 'c', coaxersNeeded: 2, channelName: null, renamedAt: 0, stats: petWith({ xp: 42 }).toSnapshot().stats,
  } as never);
  await client.close();
  for (let start = 0; start < 2; start++) {
    const database = await openDatabase(uri!, name);
    const found = await new PetFinder(database.guilds, database.pets).find('g', SHARED, NOON);
    assert.deepEqual(found.kind === 'found' && [found.pet.name, found.pet.xp, found.guild.channelId, found.guild.language], ['Mochi', 42, 'c', 'vi']);
    await database.close();
  }
}));
