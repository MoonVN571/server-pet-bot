import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commands } from '../src/bot.ts';
import { advance, channelNameFor, coax, newStats, nextStage, parseName, stageOf, stateOf, type Stats } from '../src/game.ts';

const vn = (time: string, day = 17) => Date.parse(`2026-12-${day}T${time}:00+07:00`);
const at = (time: string, fields: Partial<Stats> = {}): Stats => ({ ...newStats(vn(time)), ...fields });
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test('decays while awake', () => {
  const s = advance(at('10:00'), vn('15:00'));
  near(s.fullness, 60);
  near(s.happiness, 65);
});

test('splits decay at both sleep boundaries', () => {
  // 2 h awake, 6 h asleep, 1 h awake
  const s = advance(at('22:00'), vn('07:00', 18));
  near(s.fullness, 80 - 3 * 4);
  near(s.happiness, 80 - 3 * 3 - 6 * 1.5);
});

test('many small steps equal one big step', () => {
  let s = at('21:00');
  for (let t = vn('21:00'); t < vn('09:00', 18); t += 60_000) s = advance(s, t + 60_000);
  const once = advance(at('21:00'), vn('09:00', 18));
  near(s.fullness, once.fullness);
  near(s.happiness, once.happiness);
});

test('runs away at zero fullness and freezes from that moment', () => {
  const s = advance(at('10:00', { fullness: 8 }), vn('10:00', 20));
  assert.equal(s.ranAway, true);
  assert.equal(s.fullness, 0);
  near(s.happiness, 80 - 2 * 3);
  near(advance(s, vn('10:00', 25)).happiness, s.happiness);
});

test('a clock going backwards changes nothing', () => {
  assert.deepEqual(advance(at('10:00'), vn('09:00')), at('10:00'));
});

test('state priority', () => {
  const noon = vn('12:00');
  const night = vn('03:00');
  assert.equal(stateOf(at('12:00', { ranAway: true, fullness: 0, happiness: 0 }), noon), 'ranAway');
  assert.equal(stateOf(at('12:00', { fullness: 24.9, happiness: 10 }), noon), 'hungry');
  assert.equal(stateOf(at('03:00', { happiness: 24.9 }), night), 'sulking');
  assert.equal(stateOf(at('03:00'), night), 'asleep');
  assert.equal(stateOf(at('12:00', { fullness: 25, happiness: 25 }), noon), 'normal');
  assert.equal(stateOf(at('12:00'), vn('06:00')), 'normal');
  assert.equal(stateOf(at('12:00'), vn('00:00')), 'asleep');
});

test('coaxing needs distinct members', () => {
  let s = at('12:00', { ranAway: true, fullness: 0 });
  s = coax(coax(s, 'a', 2), 'a', 2);
  assert.equal(s.ranAway, true);
  s = coax(s, 'b', 2);
  assert.deepEqual([s.ranAway, s.fullness, s.happiness, s.coaxers], [false, 40, 40, []]);
});

test('stages', () => {
  assert.deepEqual([0, 99, 100, 500, 2000, 10000].map((xp) => stageOf(xp).name),
    ['Trứng', 'Trứng', 'Bé', 'Choai', 'Trưởng thành', 'Huyền thoại']);
  assert.equal(nextStage(10000), undefined);
});

test('names and channel names', () => {
  assert.equal(parseName('  Bé   Mochi '), 'Bé Mochi');
  assert.equal(parseName('   '), null);
  assert.equal(parseName('x'.repeat(21)), null);
  assert.equal(channelNameFor('Mochi', 'hungry'), 'mochi-đói-quá');
  assert.equal(channelNameFor('@everyone Bé!', 'asleep'), 'everyone-bé-đang-ngủ');
  assert.equal(channelNameFor('😀', 'normal'), 'pet-đang-chơi');
});

test('commands serialize', () => {
  assert.deepEqual(commands.map((c) => c.name), ['nhanpet', 'pet', 'toppet', 'doiten']);
});
