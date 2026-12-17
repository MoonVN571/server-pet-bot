import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pet } from '../src/domain/pet.ts';
import { stageAfter, stageAt } from '../src/domain/stage.ts';
import { guildWith, HOUR, MIN, NOON, petWith, vn } from './support.ts';

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test('decays by day and slows down at night, across both boundaries', () => {
  const pet = petWith({}, null, vn('22:00'));
  pet.advanceTo(vn('07:00', 18)); // 2 h awake, 6 h asleep, 1 h awake
  near(pet.fullness, 80 - 3 * 4);
  near(pet.happiness, 80 - 3 * 3 - 6 * 1.5);
});

test('personal pets decay at half speed', () => {
  const pet = petWith({}, 'a');
  pet.advanceTo(NOON + 5 * HOUR);
  near(pet.fullness, 80 - 5 * 2);
  near(pet.happiness, 80 - 5 * 1.5);
});

test('many small steps equal one big step', () => {
  const [steps, once] = [petWith(), petWith()];
  for (let t = NOON; t <= NOON + 15 * HOUR; t += MIN) steps.advanceTo(t);
  once.advanceTo(NOON + 15 * HOUR);
  near(steps.fullness, once.fullness);
  near(steps.happiness, once.happiness);
});

test('runs away at zero fullness and freezes', () => {
  const pet = petWith({ fullness: 8 });
  pet.advanceTo(NOON + 72 * HOUR);
  assert.deepEqual([pet.ranAway, pet.fullness], [true, 0]);
  near(pet.happiness, 80 - 2 * 3);
});

test('a clock going backwards changes nothing', () => {
  const pet = petWith();
  pet.advanceTo(NOON - HOUR);
  assert.deepEqual(pet.toSnapshot(), petWith().toSnapshot());
});

test('time stands still during pauses', () => {
  const pet = petWith();
  pet.advanceTo(NOON + 10 * HOUR, [{ from: NOON + HOUR, to: NOON + 9 * HOUR }]);
  near(pet.fullness, 80 - 2 * 4);
  const onHold = petWith();
  onHold.advanceTo(NOON + 90 * HOUR, [{ from: NOON + HOUR, to: null }]);
  near(onHold.fullness, 80 - 4);
});

test('state priority', () => {
  assert.equal(petWith({ ranAway: true, fullness: 0, happiness: 0 }).state, 'ranAway');
  assert.equal(petWith({ fullness: 24.9, happiness: 10 }).state, 'hungry');
  assert.equal(petWith({ happiness: 24.9 }, null, vn('03:00')).state, 'sulking');
  assert.equal(petWith({}, null, vn('00:00')).state, 'asleep');
  assert.equal(petWith({}, null, vn('06:00')).state, 'normal');
  assert.equal(petWith({ fullness: 25, happiness: 25 }).state, 'normal');
});

test('coaxing needs distinct members', () => {
  const pet = petWith({ ranAway: true, fullness: 0 });
  assert.deepEqual(['a', 'a', 'b', 'c'].map((id) => pet.coax(id, 2)), ['waiting', 'alreadyAsked', 'returned', 'notAway']);
  assert.deepEqual([pet.fullness, pet.happiness, pet.coaxers.length], [40, 40, 0]);
});

test('lowering the needed coaxers never locks the pet out', () => {
  const pet = petWith({ ranAway: true, fullness: 0, coaxers: ['a'] });
  assert.equal(pet.coax('a', 1), 'returned');
});

test('stages', () => {
  assert.deepEqual([0, 99, 100, 500, 2000, 10000].map((xp) => stageAt(xp).id), ['egg', 'egg', 'baby', 'teen', 'adult', 'legend']);
  assert.equal(stageAfter(10000), undefined);
  assert.equal(petWith({ xp: 99 }).apply({ fullness: 0, happiness: 0, xp: 1 })?.id, 'baby');
});

test('names', () => {
  assert.equal(Pet.parseName('  Bé   Mochi '), 'Bé Mochi');
  assert.equal(Pet.parseName('   '), null);
  assert.equal(Pet.parseName('x'.repeat(21)), null);
});

test('moments happen by day, after a chat, and when enabled', () => {
  const ready = { nextMomentAt: NOON, lastMomentAt: NOON - HOUR };
  assert.equal(guildWith(ready).isMomentDue(NOON, NOON), true);
  assert.equal(guildWith(ready).isMomentDue(NOON, NOON - 2 * HOUR), false);
  assert.equal(guildWith(ready).isMomentDue(vn('23:00'), vn('23:00')), false);
  assert.equal(guildWith({ ...ready, momentsEnabled: false }).isMomentDue(NOON, NOON), false);
  assert.equal(guildWith().isMomentDue(NOON, NOON), false);
});

test('channel renames are spaced by 10 minutes', () => {
  const guild = guildWith({ channelName: 'old', renamedAt: NOON });
  assert.equal(guild.needsRename('new', NOON + 9 * MIN), false);
  assert.equal(guild.needsRename('new', NOON + 10 * MIN), true);
  assert.equal(guild.needsRename('old', NOON + 10 * MIN), false);
});
