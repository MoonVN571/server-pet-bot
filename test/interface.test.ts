import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessageFlags } from 'discord.js';
import { SPECIES } from '../src/domain/species.ts';
import { STAGES } from '../src/domain/stage.ts';
import { ITEM_IDS, ITEMS, itemsFor, SLOTS } from '../src/domain/wardrobe.ts';
import { ICON_IDS, renderIcon } from '../src/presentation/art/icons.ts';
import { renderPetCard, renderPetGif } from '../src/presentation/art/pet-card.ts';
import { SLASH_COMMANDS } from '../src/presentation/commands/slash.ts';
import { commandWords } from '../src/presentation/message-router.ts';
import { memoryStore, inspect, play, raise, textOf, type Click, type Sent } from './support.ts';

/** Presses everything reachable from the commands, like a very curious person. */
for (const locale of ['en-US', 'vi']) {
  test(`every button, menu and form answers (${locale})`, async () => {
    const game = play(memoryStore(), { locale, random: () => 0 });
    const id = await raise(game, 'dev', 'b');
    await game.submit('dev', 'setup:adopt', { name: 'Bi', species: 'carp' });
    await game.click('dev', `dev:coins:${id}:10000`);
    await game.click('b', `wardrobe:buy:${id}:brocadeVest`);

    const seen = new Set<string>();
    const menus: Record<string, Click> = {
      'home:pick': { values: ['bowl'] }, 'wardrobe:pick': { values: ['lotusCrown'] }, 'wardrobe:slot': { values: ['aura'] }, 'trip:place': { values: ['hoiAn'] }, 'album:look': { values: ['1'] }, 'setup:coaxers': { values: ['2'] }, 'invite:pick': { pick: { id: 'x' } },
    };
    const explore = async (userId: string, sent: Sent[]): Promise<void> => {
      for (const { payload, how } of sent) {
        if (how === 'modal') {
          const form = payload.toJSON();
          assert.ok(form.title.length <= 45 && form.components.length > 0, form.custom_id);
          if (!seen.has(form.custom_id)) {
            seen.add(form.custom_id);
            await game.submit(userId, form.custom_id, { name: 'Bun', species: 'cat', prefix: '!' });
          }
          continue;
        }
        if (!payload.components) continue;
        for (const button of inspect(payload).enabled) {
          const key = button.replace(/\d{6,}/g, '#');
          if (seen.has(key) || key.startsWith('couple:goodbye') || key.startsWith('dev:starve')) continue;
          seen.add(key);
          const answer = await game.click(userId, button, menus[button.split(':').slice(0, 2).join(':')]);
          assert.ok(answer.length > 0, `${button} did not answer`);
          await explore(userId, answer);
        }
      }
    };
    for (const path of ['pet', 'server-pet', 'couple status', 'daily', 'leaderboard', 'profile', 'setup', 'help']) await explore('dev', await game.slash('dev', path));
    await explore('dev', await game.write('dev', '!dev'));
    await explore('lonely', await game.slash('lonely', 'pet'));
    await explore('lonely', await game.slash('lonely', 'couple invite', { member: 'friend' }));
    for (const prefix of ['care', 'open', 'home', 'wardrobe', 'quests', 'rename', 'couple', 'profile', 'setup', 'prefix', 'dev', 'event', 'invite', 'trip', 'album']) {
      assert.ok([...seen].some((key) => key.startsWith(`${prefix}:`)), `${prefix} was never reached`);
    }
  });
}

test('prefix commands, mentions and changing the prefix', async () => {
  const game = play();
  assert.match(textOf(await game.write('a', '.help')), /\.pet/);
  assert.match(textOf(await game.write('a', '<@999>')), /\.pet/);
  assert.deepEqual(await game.write('a', '.hello'), []);
  assert.deepEqual(await game.write('a', '... what'), []);
  assert.match(textOf(await game.write('a', '<@999> prefix !')), /Manage Server/);
  assert.match(textOf(await game.write('admin', '<@999> prefix a/b')), /does not work/);
  await game.write('admin', '<@999> prefix !');
  assert.deepEqual(await game.write('a', '.help'), []);
  assert.match(textOf(await game.write('a', '!help')), /!pet/);
  const [asked] = await game.write('a', '!invite <@123>');
  assert.match(textOf([asked!]), /<@123>/);
  assert.match(textOf(await game.write('a', '!daily')), /Daily quests/);
  assert.equal((await game.write('a', '!daily'))[0]!.payload.flags, MessageFlags.IsComponentsV2);
});

test('only messages meant for the bot are read as commands', () => {
  const words = (text: string, prefix = '.') => commandWords(text, prefix, '999');
  assert.deepEqual(words('.pet  now'), ['pet', 'now']);
  assert.deepEqual(words('<@!999> Pet'), ['Pet']);
  assert.deepEqual(words('<@999>'), []);
  assert.deepEqual([words('. pet'), words('hi <@999> pet'), words('<@111> pet'), words('pet')], [null, null, null, null]);
  assert.deepEqual(words('PET!feed', 'pet!'), ['feed']);
});

test('slash commands have English names and two languages of descriptions', () => {
  const check = (entry: any) => {
    assert.match(entry.name, /^[a-z-]+$/);
    assert.equal(entry.name_localizations, undefined);
    assert.ok(entry.description_localizations?.vi, entry.name);
    entry.options?.forEach(check);
  };
  SLASH_COMMANDS.forEach(check);
});

test('every item changes the picture, and every kind fits in a menu', () => {
  const home = { roof: 0, pillars: 0, yard: 0, lanterns: 0, bowl: 0 };
  const draw = (outfit: object) => renderPetCard({ species: 'cat', stage: 'teen', state: 'normal', night: false, fullness: 50, happiness: 50, progress: 0.5, home, outfit }).toString('base64');
  const pictures = new Set([draw({}), ...ITEM_IDS.map((item) => draw({ [ITEMS[item].slot]: item }))]);
  assert.equal(pictures.size, ITEM_IDS.length + 1);
  for (const slot of SLOTS) assert.ok(itemsFor(slot).length >= 1 && itemsFor(slot).length <= 25, slot);
});

test('the pet is animated in every state, and the files stay small', () => {
  const home = { roof: 3, pillars: 3, yard: 3, lanterns: 3, bowl: 3 };
  const card = { species: 'carp', stage: 'legend', night: true, fullness: 50, happiness: 50, progress: 0.5, home, outfit: {} } as const;
  for (const state of ['normal', 'hungry', 'sulking', 'asleep', 'ranAway'] as const) {
    const gif = renderPetGif({ ...card, state });
    assert.equal(gif.subarray(0, 6).toString(), 'GIF89a');
    assert.ok(gif.length < 400 * 1024, `${state}: ${gif.length} bytes`);
  }
  assert.notDeepEqual(renderPetGif({ ...card, state: 'normal' }, 'feed'), renderPetGif({ ...card, state: 'normal' }, 'stroke'));
});

test('every species can be drawn in every stage, dressed and undressed', () => {
  const home = { roof: 3, pillars: 3, yard: 3, lanterns: 3, bowl: 3 };
  const pictures = new Set<string>();
  for (const species of SPECIES) {
    for (const { id: stage } of STAGES) {
      for (const outfit of [{}, { head: ITEM_IDS[0]!, eyes: 'sunglasses', neck: 'bowTie', body: 'brocadeVest' } as const]) {
        pictures.add(renderPetCard({ species, stage, state: 'normal', night: false, fullness: 50, happiness: 50, progress: 0.5, home, outfit }).toString('base64'));
      }
    }
  }
  assert.equal(pictures.size, SPECIES.length * STAGES.length * 2);
  for (const id of ICON_IDS) assert.ok(renderIcon(id).length < 256 * 1024, id);
});
