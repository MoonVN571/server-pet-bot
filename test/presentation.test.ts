import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessageFlags } from 'discord.js';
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
import { RenamePet } from '../src/application/use-cases/rename-pet.ts';
import { StartMoment } from '../src/application/use-cases/start-moment.ts';
import { LANGUAGES } from '../src/domain/guild.ts';
import { HOME_PARTS } from '../src/domain/home.ts';
import { Member } from '../src/domain/member.ts';
import { PET_EVENT_IDS } from '../src/domain/pet-event.ts';
import { ITEM_IDS } from '../src/domain/wardrobe.ts';
import { guildFromV1 } from '../src/infrastructure/mongo/migrate-v1.ts';
import { ICON_IDS, renderIcon } from '../src/presentation/art/icons.ts';
import { nameChannel } from '../src/presentation/channel-name.ts';
import { LeaderboardCommand } from '../src/presentation/commands/leaderboard.ts';
import { PetCommand } from '../src/presentation/commands/pet.ts';
import { SetupCommand } from '../src/presentation/commands/setup.ts';
import { CareHandler } from '../src/presentation/components/care.ts';
import { CoaxHandler } from '../src/presentation/components/coax.ts';
import { EventHandler } from '../src/presentation/components/event.ts';
import { HomeHandler } from '../src/presentation/components/home.ts';
import { NameHandler } from '../src/presentation/components/name.ts';
import { OpenHandler } from '../src/presentation/components/open.ts';
import { QuestsHandler } from '../src/presentation/components/quests.ts';
import { SettingsHandler } from '../src/presentation/components/settings.ts';
import { WardrobeHandler } from '../src/presentation/components/wardrobe.ts';
import type { ComponentHandler } from '../src/presentation/contracts.ts';
import { EmojiBook } from '../src/presentation/emoji-book.ts';
import { languageOf, messagesIn } from '../src/presentation/i18n/index.ts';
import { MomentPoster } from '../src/presentation/moment-poster.ts';
import { eventPanel, eventReward } from '../src/presentation/panels/event-panel.ts';
import { homePanel } from '../src/presentation/panels/home-panel.ts';
import { PanelKit, type View } from '../src/presentation/panels/kit.ts';
import { leaderboardPanel } from '../src/presentation/panels/leaderboard-panel.ts';
import { petPanel } from '../src/presentation/panels/pet-panel.ts';
import { questsPanel } from '../src/presentation/panels/quests-panel.ts';
import { settingsPanel } from '../src/presentation/panels/settings-panel.ts';
import { wardrobePanel } from '../src/presentation/panels/wardrobe-panel.ts';
import type { PetChannel } from '../src/presentation/pet-channel.ts';
import { guildWith, memoryRepositories, NOON, petWith } from './support.ts';

const kit = new PanelKit(new EmojiBook());

interface Node { type: number; content?: string; custom_id?: string; components?: Node[]; disabled?: boolean }
const flatten = (nodes: Node[]): Node[] => nodes.flatMap((node) => [node, ...flatten(node.components ?? [])]);

/** Serializes a view, which makes discord.js validate it, and checks the limits it does not know about. */
function inspect(view: View) {
  const nodes = flatten(view.components.map((c) => c.toJSON() as unknown as Node));
  assert.ok(nodes.length <= 40, `${nodes.length} components`);
  const text = nodes.map((n) => n.content ?? '').join('\n');
  assert.ok(text.length <= 4000, `${text.length} characters`);
  const ids = nodes.flatMap((n) => n.custom_id ?? []);
  assert.equal(new Set(ids).size, ids.length, `duplicate ids in ${ids}`);
  assert.doesNotMatch(text, /undefined|NaN|\[object/);
  return { ids, text, nodes };
}

test('every panel is valid in every language and state', () => {
  for (const language of LANGUAGES) {
    const t = messagesIn(language);
    const guild = guildWith({ language });
    for (const stats of [{}, { fullness: 0.2 }, { happiness: 0 }, { ranAway: true, fullness: 0 }, { xp: 10_000 }]) {
      const view = petPanel(kit, guild, petWith(stats), NOON, 'note');
      assert.match(inspect(view).text, /\\\*Mochi\\\*/);
      assert.equal((view.files[0]!.attachment as Buffer).subarray(1, 4).toString(), 'PNG');
    }
    const rich = Member.create('g', 'a');
    rich.earn(9_999);
    const maxed = petWith({}, 'a');
    for (const part of HOME_PARTS) for (const cost of [100, 300, 800]) maxed.improveHome(part, cost);
    for (const pet of [petWith(), maxed]) {
      for (const member of [rich, Member.create('g', 'a')]) {
        const overview = { kind: 'found', guild, pet, member } as const;
        for (const part of HOME_PARTS) inspect(homePanel(kit, t, overview, NOON, part, 'note'));
        for (const item of [undefined, ...ITEM_IDS]) inspect(wardrobePanel(kit, t, overview, NOON, item));
        inspect(questsPanel(kit, t, overview, NOON));
      }
    }
    for (const g of [null, guild, guildWith({ language, mode: 'personal' })]) {
      inspect(settingsPanel(kit, t, g, { memberCount: 100, needsPet: true }, 'note'));
    }
    inspect(leaderboardPanel(kit, t, { kind: 'caretakers', guild, members: [] }));
    inspect(leaderboardPanel(kit, t, { kind: 'pets', guild, pets: [petWith({}, 'a')] }));
    for (const id of PET_EVENT_IDS) {
      const event = { id, startedAt: NOON, starName: 'Mochi', goal: null, helpers: Array.from({ length: 500 }, () => '1'.repeat(19)), messageId: null };
      assert.deepEqual(inspect(eventPanel(kit, guild, event)).ids, [`event:${NOON}`]);
      assert.deepEqual(inspect(eventPanel(kit, guild, event, 'over')).ids, []);
      assert.match(eventReward(kit, event), /^\+/);
    }
  }
});

/** Everything wired as in main.ts, with fake Discord objects that record what would be sent. */
async function app() {
  const { guilds, pets, members } = memoryRepositories();
  const mutex = new KeyedMutex();
  const finder = new PetFinder(guilds, pets);
  const overview = new GetOverview(finder, members);
  const posted: (string | View)[] = [];
  const channel = { send: async (_: unknown, message: string | View) => { posted.push(message); return 'id'; } } as unknown as PetChannel;
  const play = new PlayEvent(guilds, finder, pets, members, mutex, () => 0.99);
  const startMoment = new StartMoment(guilds, pets, mutex, () => 0);
  const poster = new MomentPoster(channel, kit, play, () => 0);
  const name = new NameHandler(finder, new AdoptPet(guilds, pets, mutex), new RenamePet(finder, pets, mutex), kit);
  const configure = new ConfigureGuild(guilds, mutex);
  const settings = new SettingsHandler(guilds, finder, configure, startMoment, poster, kit);
  const leaderboard = new GetLeaderboard(guilds, pets, members);
  const handlers: ComponentHandler[] = [
    new CareHandler(new CareForPet(finder, pets, members, mutex), kit, channel), new CoaxHandler(new CoaxPet(finder, pets, mutex), kit),
    new EventHandler(play, kit, channel), new OpenHandler(overview, leaderboard, kit),
    new HomeHandler(overview, new ImproveHome(overview, pets, members, mutex), kit, channel),
    new WardrobeHandler(overview, new DressPet(overview, pets, members, mutex), kit),
    new QuestsHandler(new EarnDaily(overview, members, mutex), kit), settings, name,
  ];
  const commands = [new PetCommand(finder, kit), new SetupCommand(settings), new LeaderboardCommand(leaderboard, kit)];
  await configure.execute('g', { channelId: 'c', coaxersNeeded: 1 }, 'en', Date.now());

  function interaction(userId: string, extra: object = {}) {
    const sent: { how: string; payload: any }[] = [];
    const record = (how: string) => async (payload: any) => { sent.push({ how, payload }); fake.replied ||= how === 'reply'; };
    const fake: any = {
      guildId: 'g', locale: 'vi', user: { id: userId, toString: () => `<@${userId}>` }, deferred: false, replied: false,
      guild: { id: 'g', memberCount: 80 }, memberPermissions: { has: () => userId === 'admin' }, options: { getUser: () => null },
      message: { flags: { has: () => true } }, isStringSelectMenu: () => false, isAnySelectMenu: () => false,
      deferUpdate: async () => { fake.deferred = true; },
      reply: record('reply'), editReply: record('edit'), followUp: record('followUp'), update: record('update'), showModal: record('modal'), ...extra,
    };
    return { fake, sent };
  }
  async function click(userId: string, id: string, values?: string[]) {
    const [prefix, ...args] = id.split(':');
    const { fake, sent } = interaction(userId, values ? { values, isStringSelectMenu: () => true, isAnySelectMenu: () => true } : {});
    await handlers.find((h) => h.prefix === prefix)!.execute(fake, args);
    return sent;
  }
  async function submit(userId: string, purpose: string, value: string) {
    const { fake, sent } = interaction(userId, { fields: { getTextInputValue: () => value } });
    await name.submit(fake, [purpose]);
    return sent;
  }
  return { click, submit, posted, commands, interaction, handlers, pets, members, guilds };
}

test('every button and menu on every panel has a handler that answers', async () => {
  const { click, submit, commands, interaction, members, handlers } = await app();
  assert.equal((await click('admin', 'name:adopt'))[0]?.how, 'modal');
  assert.equal((await submit('admin', 'adopt', 'Mochi'))[0]?.how, 'reply');
  const purse = await members.find('g', 'admin');
  purse.earn(50_000);
  await members.save(purse);

  const seen = new Set<string>();
  const visit = async (view: View) => {
    for (const { ids } of [inspect(view)]) for (const id of ids) {
      if (seen.has(id) || id === 'setup:channel') continue; // the channel check needs a real server
      seen.add(id);
      assert.ok(handlers.some((h) => h.prefix === id.split(':')[0]), id);
      const options: string[] = ({ 'home:pick': ['bowl'], 'wardrobe:pick': ['bowTie'], 'setup:coaxers': ['2'] } as Record<string, string[]>)[id] ?? [];
      const sent = await click('admin', id, options.length ? options : undefined);
      assert.ok(sent.length > 0, `${id} did not answer`);
      for (const { how, payload } of sent) if (payload.components && how !== 'modal' && seen.size < 60) await visit(payload);
    }
  };
  for (const command of commands) {
    const { fake, sent } = interaction('admin');
    await command.execute(fake);
    await visit(sent[0]!.payload);
  }
  for (const prefix of ['care', 'open', 'home', 'wardrobe', 'quests', 'setup', 'name']) {
    assert.ok([...seen].some((id) => id.startsWith(prefix)), `${prefix} was never reached`);
  }
});

test('management buttons refuse ordinary members', async () => {
  const { click, guilds } = await app();
  for (const id of ['setup:mode:personal', 'setup:event', 'name:adopt']) {
    const sent = await click('someone', id);
    assert.deepEqual(sent.map((s) => s.payload.flags), [MessageFlags.Ephemeral], id);
  }
  assert.equal((await guilds.find('g'))?.mode, 'shared');
});

test('rename goes through the form and keeps the pet', async () => {
  const { click, submit, pets } = await app();
  await submit('admin', 'adopt', 'Mochi');
  const [modal] = await click('admin', 'name:rename');
  assert.equal(modal!.payload.toJSON().components[0].component.value, 'Mochi');
  await submit('admin', 'rename', 'Bi');
  assert.equal((await pets.find('g'))?.name, 'Bi');
  assert.equal((await submit('admin', 'rename', '   '))[0]!.payload.flags, MessageFlags.Ephemeral);
});

test('an event can be started and won from the panels', async () => {
  const { click, submit, posted } = await app();
  await submit('admin', 'adopt', 'Mochi');
  await click('admin', 'setup:event');
  const { ids } = inspect(posted[0] as View);
  const [edit] = await click('a', ids[0]!);
  assert.deepEqual(inspect(edit!.payload).ids, []);
});

test('cards from before v3 lose their embed when redrawn', async () => {
  const { submit, handlers, interaction } = await app();
  await submit('admin', 'adopt', 'Mochi');
  const { fake, sent } = interaction('a', { message: { flags: { has: () => false } } });
  await handlers[0]!.execute(fake, ['feed', 'shared']);
  assert.deepEqual([sent[0]!.payload.embeds, sent[0]!.payload.content], [[], null]);
});

test('commands are few, valid and localized', async () => {
  const { commands } = await app();
  assert.deepEqual(commands.map((c) => c.definition.name), ['pet', 'setup', 'leaderboard']);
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
