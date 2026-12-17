import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newStats, type Stats } from '../src/game.ts';
import { petView, topView } from '../src/views.ts';
import type { Pet } from '../src/store.ts';

const NOON = Date.parse('2026-12-17T12:00:00+07:00');
const pet = (stats: Partial<Stats>): Pet => ({
  _id: 'g', name: '*Mochi*', channelId: 'c', coaxersNeeded: 3, stats: { ...newStats(NOON), ...stats }, channelName: null, renamedAt: 0,
});
const buttons = (p: Pet) => petView(p, NOON).components[0]!.toJSON().components.map((b) => 'custom_id' in b && b.custom_id);

test('every state renders a valid embed', () => {
  for (const stats of [{}, { fullness: 0.2 }, { happiness: 0 }, { ranAway: true, fullness: 0 }, { xp: 10_000 }]) {
    assert.ok(petView(pet(stats), NOON, 'note').embeds[0]!.toJSON().title?.includes('\\*Mochi\\*'));
  }
});

test('buttons follow the state', () => {
  assert.deepEqual(buttons(pet({})), ['pet:feed', 'pet:stroke']);
  assert.deepEqual(buttons(pet({ ranAway: true })), ['pet:coax']);
});

test('an empty leaderboard is valid', () => {
  assert.ok(topView(pet({}), []).embeds[0]!.toJSON().description);
});
