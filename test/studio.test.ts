import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessagePayload } from 'discord.js';
import { PLACE_IDS, souvenirsOf, type PlaceId } from '../src/domain/places.ts';
import { draw } from '../src/presentation/art/jobs.ts';
import { Studio } from '../src/presentation/art/studio.ts';
import { InFlight } from '../src/presentation/in-flight.ts';
import { play, raise } from './support.ts';

const garden = { kind: 'garden', pets: [{ species: 'cat', stage: 'teen', outfit: {} }] } as const;

test('the background thread draws the same picture as drawing it directly, once', async () => {
  const studio = new Studio();
  const job = { kind: garden.kind, pets: [...garden.pets] };
  const [first, second] = await Promise.all([studio.render(job), studio.render(structuredClone(job))]);
  assert.equal(first, second);
  assert.ok(first.equals(draw(job)));
});

test('a failed picture is reported, not remembered, and the next one still works', async () => {
  const studio = new Studio();
  await assert.rejects(studio.render({ kind: 'garden', pets: [{ species: 'dragon', stage: 'teen', outfit: {} }] } as never), /Could not draw/);
  assert.ok((await studio.render({ kind: 'lineup' })).length > 0);
});

test('photos, albums and the collection can be drawn for every place and size', () => {
  const photo = (place: PlaceId) => ({ place, species: 'carp', stage: 'teen', outfit: { back: 'wings' }, gifts: souvenirsOf(place) }) as const;
  const sizes = new Set<string>();
  for (const place of PLACE_IDS) sizes.add(draw({ kind: 'photo', photo: { ...photo(place), gifts: [...photo(place).gifts] } }).toString('base64'));
  for (let n = 1; n <= 6; n++) sizes.add(draw({ kind: 'album', photos: PLACE_IDS.slice(0, n).map((place) => ({ ...photo(place), gifts: [] })) }).toString('base64'));
  sizes.add(draw({ kind: 'collection', owned: [] }).toString('base64'));
  assert.equal(sizes.size, PLACE_IDS.length + 6 + 1);
});

test('the bot can do other work while a picture is drawn', async () => {
  const studio = new Studio();
  await studio.render({ kind: 'lineup' }); // the thread is up
  let longest = 0;
  let last = performance.now();
  const timer = setInterval(() => { longest = Math.max(longest, performance.now() - last); last = performance.now(); }, 5);
  const pets = Array.from({ length: 12 }, () => ({ species: 'buffalo', stage: 'legend', outfit: {} }) as const);
  const started = performance.now();
  await studio.render({ kind: 'garden', pets });
  const took = performance.now() - started;
  clearInterval(timer);
  assert.ok(longest < Math.max(took * 0.8, 60), `blocked ${longest} ms of ${took}`);
});

test('discord.js reads the pictures of a panel', async () => {
  const game = play();
  const id = await raise(game);
  for (const [sent, magic] of [[await game.slash('a', 'pet'), 'GIF89a'], [await game.click('a', `open:wardrobe:${id}`), '\x89PNG']] as const) {
    const [file] = sent.flatMap(({ payload }) => payload.files ?? []);
    const { data } = (await MessagePayload.resolveFile(file)) as { data: Buffer };
    assert.equal(data.subarray(0, magic.length).toString('latin1'), magic);
  }
});

test('stopping waits for started work, but not forever', async () => {
  const work = new InFlight();
  let saved = false;
  work.track(new Promise<void>((resolve) => setTimeout(() => { saved = true; resolve(); }, 20)));
  work.track(Promise.reject(new Error('already reported')));
  await work.settle(1000);
  assert.ok(saved);
  work.track(new Promise(() => {}));
  await work.settle(10);
});
