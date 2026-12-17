import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Couple } from '../src/domain/couple.ts';
import { isExpired } from '../src/domain/invite.ts';
import { Pet } from '../src/domain/pet.ts';
import { parsePrefix } from '../src/domain/prefix.ts';
import { stageAfter, stageAt } from '../src/domain/stage.ts';
import { User } from '../src/domain/user.ts';
import { DAY, HOUR, MIN, NOON, petWith, vn } from './support.ts';

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
const invite = { from: 'a', to: 'b', relation: 'lovers', createdAt: NOON } as const;

test('decays by day and slows down at night, across both boundaries', () => {
  const pet = petWith({}, {}, vn('22:00'));
  pet.advanceTo(vn('07:00', 18)); // 2 h awake, 6 h asleep, 1 h awake
  near(pet.fullness, 80 - 3 * 4);
  near(pet.happiness, 80 - 3 * 3 - 6 * 1.5);
});

test('couple pets decay at half speed', () => {
  const pet = petWith({}, { kind: 'couple' });
  pet.advanceTo(NOON + 5 * HOUR);
  near(pet.fullness, 80 - 5 * 2);
});

test('many small steps equal one big step', () => {
  const [steps, once] = [petWith(), petWith()];
  for (let t = NOON; t <= NOON + 15 * HOUR; t += MIN) steps.advanceTo(t);
  once.advanceTo(NOON + 15 * HOUR);
  near(steps.fullness, once.fullness);
  near(steps.happiness, once.happiness);
});

test('runs away at zero fullness and freezes; time also stands still during pauses', () => {
  const pet = petWith({ fullness: 8 });
  pet.advanceTo(NOON + 72 * HOUR);
  assert.deepEqual([pet.ranAway, pet.fullness], [true, 0]);
  near(pet.happiness, 80 - 2 * 3);
  const paused = petWith();
  paused.advanceTo(NOON + 10 * HOUR, [{ from: NOON + HOUR, to: NOON + 9 * HOUR }]);
  near(paused.fullness, 80 - 2 * 4);
});

test('state priority', () => {
  assert.equal(petWith({ ranAway: true, fullness: 0, happiness: 0 }).state, 'ranAway');
  assert.equal(petWith({ fullness: 24.9, happiness: 10 }).state, 'hungry');
  assert.equal(petWith({ happiness: 24.9 }, {}, vn('03:00')).state, 'sulking');
  assert.equal(petWith({}, {}, vn('00:00')).state, 'asleep');
  assert.equal(petWith({ fullness: 25, happiness: 25 }).state, 'normal');
});

test('stages, names and prefixes', () => {
  assert.deepEqual([0, 99, 100, 500, 2000, 10000].map((xp) => stageAt(xp).id), ['egg', 'egg', 'baby', 'teen', 'adult', 'legend']);
  assert.equal(stageAfter(10000), undefined);
  assert.deepEqual(['  Bé   Mochi ', '   ', 'x'.repeat(21)].map(Pet.parseName), ['Bé Mochi', null, null]);
  assert.deepEqual(['.', ' ! ', 'pet.', '', 'a b', '/', '@x', '<@1>', '`', 'toolong'].map(parsePrefix), ['.', '!', 'pet.', null, null, null, null, null, null, null]);
});

test('a missed event costs happiness once; a won one pays', () => {
  const missed = petWith();
  missed.startEvent('brokenVase', 2, NOON);
  missed.advanceTo(NOON + 4 * MIN);
  assert.ok(missed.event);
  missed.advanceTo(NOON + 5 * MIN);
  assert.equal(missed.event, null);
  near(missed.happiness, 80 - 3 / 12 - 10);
  const won = petWith();
  assert.equal(won.startEvent('angryCat', 2, NOON).goal, 2); // a couple is enough for an event that wants three
  assert.deepEqual(['a', 'a', 'b'].map((id) => won.helpEvent(id).kind), ['joined', 'alreadyJoined', 'completed']);
  assert.deepEqual([won.xp, won.event], [25, null]);
});

test('the home improves in levels, and items fit one per slot', () => {
  const pet = petWith({}, { kind: 'couple' });
  assert.deepEqual([pet.missingFor('pillars'), petWith().missingFor('pillars')], [100, 300]);
  assert.deepEqual([pet.improveHome('pillars', 40), pet.missingFor('pillars'), pet.improveHome('pillars', 60)], [false, 60, true]);
  assert.throws(() => pet.improveHome('roof', 101), RangeError);
  for (const item of ['bowTie', 'checkScarf', 'conicalHat'] as const) { pet.receive(item); pet.toggleItem(item); }
  assert.deepEqual(pet.outfit, { neck: 'checkScarf', head: 'conicalHat' });
});

test('two people have to agree on a species and a name', () => {
  const couple = Couple.from(invite, 'c', NOON);
  couple.pick('a', 'cat');
  couple.pick('b', 'carp');
  assert.equal(couple.agreedSpecies, null);
  couple.leaveToFate('a', 0);
  couple.leaveToFate('a', 0);
  assert.equal(couple.agreedSpecies, null);
  couple.leaveToFate('b', 0.99);
  assert.equal(couple.agreedSpecies, 'rooster');
  couple.proposeName('a', 'Mochi');
  assert.equal(couple.acceptName('a'), null);
  assert.deepEqual(couple.acceptName('b'), { name: 'Mochi', species: 'rooster' });
  assert.equal(couple.phase, 'raising');
});

test('leaving gives a week to change their minds', () => {
  const couple = Couple.from(invite, 'c', NOON);
  couple.pick('a', 'cat');
  couple.pick('b', 'cat');
  couple.proposeName('a', 'Mochi');
  couple.acceptName('b');
  couple.leave(NOON);
  assert.deepEqual([couple.phase, couple.isOver(NOON + 7 * DAY - 1), couple.isOver(NOON + 7 * DAY)], ['leaving', false, true]);
  assert.equal(couple.voteToReturn('a', NOON + DAY), false);
  assert.equal(couple.voteToReturn('a', NOON + DAY), false);
  assert.equal(couple.voteToReturn('b', NOON + DAY), true);
  assert.deepEqual([couple.phase, couple.pauses], ['raising', [{ from: NOON, to: NOON + DAY }]]);
});

test('caring within ten minutes of each other counts as together', () => {
  const couple = Couple.from(invite, 'c', NOON);
  assert.deepEqual([couple.caredBy('a', NOON), couple.caredBy('a', NOON + MIN), couple.caredBy('b', NOON + 11 * MIN), couple.caredBy('a', NOON + 22 * MIN)], [false, false, true, false]);
});

test('check-in, quests and declined invitations follow the calendar', () => {
  const user = User.create('a');
  assert.deepEqual([user.checkIn(NOON), user.checkIn(vn('23:59')), user.checkIn(vn('00:00', 18))], [30, 0, 35]);
  assert.equal(user.streakAt(NOON + 5 * DAY), 0);
  const ids = user.questsOf(NOON).map((q) => q.id);
  assert.equal(new Set(ids).size, 3);
  for (const id of ids) user.record(id, NOON, 50);
  const worth = user.questsOf(NOON).reduce((sum, q) => sum + q.reward, 30);
  assert.deepEqual([user.claimQuests(NOON), user.claimQuests(NOON)], [worth, 0]);
  assert.ok(user.questsOf(vn('00:00', 18)).every((q) => q.progress === 0));
  user.decline('x', NOON);
  assert.deepEqual([user.invitableAt('x', NOON + DAY), user.invitableAt('x', NOON + 7 * DAY), user.invitableAt('y', NOON)], [NOON + 7 * DAY, null, null]);
  assert.deepEqual([isExpired(invite, NOON + DAY - 1), isExpired(invite, NOON + DAY)], [false, true]);
});
