import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { MongoClient } from 'mongodb';
import { PetService } from '../src/service.ts';
import { MongoStore, type Caretaker, type Claim, type Pet, type Store } from '../src/store.ts';

const MIN = 60_000;
const NOON = Date.parse('2026-12-17T12:00:00+07:00');

class MemoryStore implements Store {
  pets = new Map<string, Pet>();
  caretakers = new Map<string, Caretaker>();
  async getPet(id: string) { return structuredClone(this.pets.get(id) ?? null); }
  async listPets() { return structuredClone([...this.pets.values()]); }
  async createPet(pet: Pet) {
    if (this.pets.has(pet._id)) return false;
    this.pets.set(pet._id, structuredClone(pet));
    return true;
  }
  async updatePet(id: string, fields: Partial<Pet>) { Object.assign(this.pets.get(id) ?? {}, structuredClone(fields)); }
  async claim({ guildId, userId, action, xp, cooldown, now }: Claim) {
    const _id = `${guildId}:${userId}`;
    const c = this.caretakers.get(_id) ?? { _id, guildId, userId, xp: 0, cooldowns: {} };
    const last = c.cooldowns[action];
    if (last !== undefined && last > now - cooldown) return last + cooldown;
    c.cooldowns[action] = now;
    c.xp += xp;
    this.caretakers.set(_id, c);
    return null;
  }
  async topCaretakers(guildId: string, limit: number) {
    return [...this.caretakers.values()].filter((c) => c.guildId === guildId).sort((a, b) => b.xp - a.xp).slice(0, limit);
  }
}

function suite(label: string, skip: boolean, withStore: (run: (store: Store) => Promise<void>) => Promise<void>) {
  const scenario = (name: string, run: (service: PetService, store: Store) => Promise<void>) =>
    test(`${label}: ${name}`, { skip }, () => withStore(async (store) => {
      const service = new PetService(store);
      assert.ok(await service.adopt('g', 'Mochi', 'c', 2, NOON));
      await run(service, store);
    }));

  scenario('one pet per server', async (service) => {
    assert.equal(await service.adopt('g', 'Other', 'c', 3, NOON), null);
    assert.equal((await service.care('other', 'a', 'feed', NOON)).kind, 'noPet');
  });

  scenario('cooldown is per member and per action', async (service) => {
    assert.equal((await service.care('g', 'a', 'feed', NOON)).kind, 'done');
    assert.deepEqual(await service.care('g', 'a', 'feed', NOON + MIN), { kind: 'cooldown', readyAt: NOON + 60 * MIN });
    assert.equal((await service.care('g', 'a', 'stroke', NOON + MIN)).kind, 'done');
    assert.equal((await service.care('g', 'b', 'feed', NOON + MIN)).kind, 'done');
    assert.equal((await service.care('g', 'a', 'feed', NOON + 60 * MIN)).kind, 'done');
    assert.deepEqual((await service.top('g')).map((c) => [c.userId, c.xp]), [['a', 13], ['b', 5]]);
  });

  scenario('a sulking pet refuses food without using the cooldown', async (service, store) => {
    const { stats } = (await store.getPet('g'))!;
    await store.updatePet('g', { stats: { ...stats, happiness: 20, fullness: 20 } });
    assert.deepEqual(await service.care('g', 'a', 'feed', NOON), { kind: 'refused', reason: 'sulking' });
    assert.equal((await service.care('g', 'a', 'stroke', NOON)).kind, 'done');
    assert.equal((await service.care('g', 'a', 'feed', NOON)).kind, 'done');
  });

  scenario('runs away and comes back', async (service) => {
    const later = NOON + 72 * 60 * MIN;
    for (const action of ['chat', 'feed', 'stroke'] as const) {
      assert.deepEqual(await service.care('g', 'a', action, later), { kind: 'refused', reason: 'ranAway' });
    }
    assert.equal((await service.coax('g', 'a', later)).kind, 'waiting');
    assert.equal((await service.coax('g', 'a', later)).kind, 'alreadyAsked');
    assert.equal((await service.coax('g', 'b', later)).kind, 'returned');
    assert.equal((await service.coax('g', 'c', later)).kind, 'notAway');
    const pet = await service.getPet('g', later);
    assert.deepEqual([pet?.stats.fullness, pet?.stats.happiness], [40, 40]);
  });

  scenario('reports evolution once', async (service, store) => {
    const { stats } = (await store.getPet('g'))!;
    await store.updatePet('g', { stats: { ...stats, xp: 99 } });
    const first = await service.care('g', 'a', 'chat', NOON);
    const second = await service.care('g', 'b', 'chat', NOON);
    assert.equal(first.kind === 'done' && first.evolvedTo?.name, 'Bé');
    assert.equal(second.kind === 'done' && second.evolvedTo, null);
  });

  scenario('simultaneous clicks lose nothing and cannot bypass a cooldown', async (service) => {
    const same = await Promise.all(Array.from({ length: 10 }, () => service.care('g', 'a', 'feed', NOON)));
    assert.equal(same.filter((r) => r.kind === 'done').length, 1);
    await Promise.all(Array.from({ length: 20 }, (_, i) => service.care('g', `u${i}`, 'chat', NOON)));
    assert.equal((await service.getPet('g', NOON))?.stats.xp, 25);
  });

  scenario('channel renames wait for a state change and 10 minutes', async (service) => {
    const names = async (now: number) => (await service.dueRenames(now)).map((r) => r.channelName);
    assert.deepEqual(await names(NOON), ['mochi-đang-chơi']);
    await service.renameStarted('g', NOON);
    await service.renameDone('g', 'mochi-đang-chơi');
    assert.deepEqual(await names(NOON + 20 * MIN), []);
    await service.rename('g', 'Bi');
    assert.deepEqual(await names(NOON + 9 * MIN), []);
    assert.deepEqual(await names(NOON + 10 * MIN), ['bi-đang-chơi']);
  });
}

suite('memory', false, (run) => run(new MemoryStore()));

// Uses and drops a random throwaway database, never an existing one.
const uri = process.env.TEST_MONGODB_URI;
async function withDatabase(run: (dbName: string) => Promise<void>) {
  const dbName = `pet_test_${randomUUID().slice(0, 8)}`;
  try {
    await run(dbName);
  } finally {
    const client = new MongoClient(uri!);
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

suite('mongodb', !uri, (run) => withDatabase(async (dbName) => {
  const store = await MongoStore.connect(uri!, dbName);
  try {
    await run(store);
  } finally {
    await store.close();
  }
}));

test('mongodb: data and cooldowns survive a reconnect', { skip: !uri }, () => withDatabase(async (dbName) => {
  const first = await MongoStore.connect(uri!, dbName);
  const before = new PetService(first);
  await before.adopt('g', 'Mochi', 'c', 3, NOON);
  await before.care('g', 'a', 'feed', NOON);
  await first.close();

  const second = await MongoStore.connect(uri!, dbName);
  const after = new PetService(second);
  assert.equal((await after.getPet('g', NOON))?.stats.xp, 5);
  assert.equal((await after.care('g', 'a', 'feed', NOON + MIN)).kind, 'cooldown');
  await second.close();
}));
