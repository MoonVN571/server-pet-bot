import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANGUAGES } from '../src/domain/guild.ts';
import { PET_EVENT_IDS } from '../src/domain/pet-event.ts';
import type { Pet } from '../src/domain/pet.ts';
import { guildFromV1 } from '../src/infrastructure/mongo/migrate-v1.ts';
import { ICON_IDS, renderIcon } from '../src/presentation/art/icons.ts';
import { nameChannel } from '../src/presentation/channel-name.ts';
import { AdoptCommand } from '../src/presentation/commands/adopt.ts';
import { EventCommand } from '../src/presentation/commands/event.ts';
import { LeaderboardCommand } from '../src/presentation/commands/leaderboard.ts';
import { PetCommand } from '../src/presentation/commands/pet.ts';
import { RenameCommand } from '../src/presentation/commands/rename.ts';
import { SetupCommand } from '../src/presentation/commands/setup.ts';
import { EmojiBook } from '../src/presentation/emoji-book.ts';
import { languageOf, messagesIn } from '../src/presentation/i18n/index.ts';
import { Views } from '../src/presentation/views.ts';
import { guildWith, NOON, petWith } from './support.ts';

const views = new Views(new EmojiBook());
const buttonIds = (pet: Pet, guild = guildWith()) =>
  views.petCard(guild, pet, NOON).components[0]!.toJSON().components.map((b) => 'custom_id' in b && b.custom_id);

test('cards are valid in every state and language', () => {
  for (const language of LANGUAGES) {
    const guild = guildWith({ language });
    for (const stats of [{}, { fullness: 0.2 }, { happiness: 0 }, { ranAway: true, fullness: 0 }, { xp: 10_000 }]) {
      const { embeds, files } = views.petCard(guild, petWith(stats), NOON, 'note');
      assert.ok(embeds[0]!.toJSON().title?.includes('\\*Mochi\\*'));
      assert.deepEqual((files[0]!.attachment as Buffer).subarray(1, 4).toString(), 'PNG');
    }
  }
});

test('buttons say which pet they belong to', () => {
  assert.deepEqual(buttonIds(petWith()), ['care:feed:shared', 'care:stroke:shared']);
  assert.deepEqual(buttonIds(petWith({ ranAway: true }, 'a')), ['coax:a']);
});

test('event, settings and leaderboard views are valid', () => {
  for (const language of LANGUAGES) {
    const guild = guildWith({ language });
    for (const id of PET_EVENT_IDS) {
      const helpers = Array.from({ length: 500 }, () => '1'.repeat(19));
      const event = { id, startedAt: NOON, goal: null, helpers, messageId: null };
      assert.equal(views.event(guild, event, petWith()).components.length, 1);
      assert.equal(views.event(guild, event, null, 'over').components.length, 0);
      assert.match(views.reward(event), /^\+/);
    }
    assert.ok(views.settings(guild, []).embeds[0]!.toJSON());
    assert.ok(views.leaderboard({ kind: 'caretakers', guild, scores: [] }).embeds[0]!.toJSON().description);
    assert.ok(views.leaderboard({ kind: 'pets', guild, pets: [petWith({}, 'a')] }).embeds[0]!.toJSON().description);
  }
});

test('commands are valid and localized', () => {
  const none = null as never;
  const commands = [new SetupCommand(none, none, none), new AdoptCommand(none, none), new PetCommand(none, none),
    new LeaderboardCommand(none, none), new RenameCommand(none), new EventCommand(none, none)];
  assert.deepEqual(commands.map((c) => c.definition.name), ['setup', 'adopt', 'pet', 'leaderboard', 'rename', 'event']);
  for (const { definition } of commands) {
    assert.ok(definition.name_localizations?.vi && definition.description_localizations?.vi, definition.name);
    for (const option of definition.options ?? []) assert.ok(option.name_localizations?.vi && option.description_localizations?.vi, option.name);
  }
});

test('language selection', () => {
  assert.deepEqual(['vi', 'en-US', 'fr'].map(languageOf), ['vi', 'en', 'en']);
  // Texts mention the command names that members of that language actually see.
  assert.match(messagesIn('en').missing.notSetUp, /\/setup/);
  assert.match(messagesIn('vi').missing.notSetUp, /\/caidat/);
});

test('channel names', () => {
  assert.equal(nameChannel(guildWith({ language: 'vi' }), { name: '@everyone Bé!', state: 'asleep' }), 'everyone-bé-đang-ngủ');
  assert.equal(nameChannel(guildWith(), { name: '😀', state: 'normal' }), 'pet-playing');
});

test('icons fit the limits for Discord emojis', () => {
  for (const id of ICON_IDS) assert.ok(renderIcon(id).length < 256 * 1024, id);
});

test('v1 settings are kept', () => {
  const guild = guildFromV1({ _id: 'g', name: 'Mochi', channelId: 'c', coaxersNeeded: 4, channelName: 'x', renamedAt: 5, stats: petWith().toSnapshot().stats });
  assert.deepEqual([guild._id, guild.channelId, guild.coaxersNeeded, guild.mode, guild.language], ['g', 'c', 4, 'shared', 'vi']);
});
