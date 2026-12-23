import { MessageFlags, type Client } from 'discord.js';
import { createApp, type Store } from '../src/app.ts';
import type { Activity } from '../src/domain/activity.ts';
import { Couple, type CoupleSnapshot } from '../src/domain/couple.ts';
import { Guild, type GuildSnapshot } from '../src/domain/guild.ts';
import type { Invite } from '../src/domain/invite.ts';
import { Member, type MemberSnapshot } from '../src/domain/member.ts';
import { Pet, type PetSnapshot, type PetStats } from '../src/domain/pet.ts';
import type { Photo } from '../src/domain/photo.ts';
import { User, type UserSnapshot } from '../src/domain/user.ts';
import { InteractionContext } from '../src/presentation/context.ts';
import type { View } from '../src/presentation/panels/kit.ts';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
export const vn = (time: string, day = 17) => Date.parse(`2026-12-${day}T${time}:00+07:00`);
export const NOON = vn('12:00');

export function petWith(stats: Partial<PetStats> = {}, fields: Partial<PetSnapshot> = {}, at = NOON): Pet {
  const fresh = Pet.adopt({ id: 'p', kind: 'server', species: 'dog', name: '*Mochi*' }, at).toSnapshot();
  return Pet.restore({ ...fresh, ...fields, stats: { ...fresh.stats, ...stats } });
}

/** Keeps snapshots in memory: the use cases cannot tell it from MongoDB. */
export function memoryStore(): Store {
  const table = <S extends { id: string }, E extends { id: string; toSnapshot(): S }>(restore: (snapshot: S) => E) => {
    const rows = new Map<string, S>();
    return {
      rows,
      find: async (id: string) => { const row = rows.get(id); return row ? restore(row) : null; },
      save: async (entity: E) => void rows.set(entity.id, entity.toSnapshot()),
    };
  };
  const pets = table<PetSnapshot, Pet>(Pet.restore);
  const guilds = table<GuildSnapshot, Guild>(Guild.restore);
  const members = table<MemberSnapshot, Member>(Member.restore);
  const users = table<UserSnapshot, User>(User.restore);
  const couples = table<CoupleSnapshot, Couple>(Couple.restore);
  const invites = new Map<string, Invite>();
  const diary: Activity[] = [];
  const album = new Map<string, Photo>();
  const photosOf = (coupleId: string) => [...album.values()].filter((p) => p.coupleId === coupleId).sort((a, b) => b.number - a.number);
  const openWith = (userId: string) => [...couples.rows.values()].find((c) => c.open && c.members.includes(userId));
  return {
    pets,
    guilds: { save: guilds.save, find: async (id) => (await guilds.find(id)) ?? Guild.create(id) },
    users: { save: users.save, find: async (id) => (await users.find(id)) ?? User.create(id) },
    members: {
      save: members.save,
      find: async (guildId, userId) => (await members.find(`${guildId}:${userId}`)) ?? Member.create(guildId, userId),
      top: async (guildId, limit) => [...members.rows.values()].filter((m) => m.guildId === guildId && m.xp > 0)
        .sort((a, b) => b.xp - a.xp).slice(0, limit).map(Member.restore),
    },
    couples: {
      find: couples.find,
      save: couples.save,
      ended: async (userId, limit) => [...couples.rows.values()].filter((c) => !c.open && c.members.includes(userId))
        .sort((a, b) => b.createdAt - a.createdAt).slice(0, limit).map(Couple.restore),
      top: async (limit) => [...couples.rows.values()].filter((c) => c.phase === 'raising')
        .sort((a, b) => b.bond.closeness - a.bond.closeness || b.bond.best - a.bond.best).slice(0, limit).map(Couple.restore),
      countCloserThan: async (closeness) => [...couples.rows.values()].filter((c) => c.phase === 'raising' && c.bond.closeness > closeness).length,
      findOpen: async (userId) => { const row = openWith(userId); return row ? Couple.restore(row) : null; },
      create: async (couple) => {
        if (couple.members.some(openWith)) return false;
        await couples.save(couple);
        return true;
      },
    },
    invites: {
      findFrom: async (userId) => structuredClone(invites.get(userId) ?? null),
      save: async (invite) => void invites.set(invite.from, structuredClone(invite)),
      delete: async (userId) => void invites.delete(userId),
    },
    photos: {
      save: async (photo) => void album.set(`${photo.coupleId}:${photo.number}`, structuredClone(photo)),
      find: async (coupleId, number) => structuredClone(album.get(`${coupleId}:${number}`) ?? null),
      list: async (coupleId, skip, limit) => structuredClone(photosOf(coupleId).slice(skip, skip + limit)),
      count: async (coupleId) => photosOf(coupleId).length,
    },
    activities: {
      add: async (activity) => void diary.push(structuredClone(activity)),
      addChat: async (coupleId, userId, at, xp) => {
        const entry = diary.find((a) => a.coupleId === coupleId && a.userId === userId && a.type === 'chat' && a.at === at);
        if (entry) Object.assign(entry, { count: entry.count + 1, xp: entry.xp + xp });
        else diary.push({ coupleId, userId, type: 'chat', at, count: 1, xp });
      },
      recent: async (coupleId, limit) => diary.filter((a) => a.coupleId === coupleId).reverse().sort((a, b) => b.at - a.at).slice(0, limit),
      since: async (coupleId, from) => diary.filter((a) => a.coupleId === coupleId && a.at >= from),
    },
  };
}

interface Node { content?: string; custom_id?: string; components?: Node[]; disabled?: boolean }
const flatten = (nodes: Node[]): Node[] => nodes.flatMap((node) => [node, ...flatten(node.components ?? [])]);

/** Serializes a view, which makes discord.js validate it, and checks limits it does not know about. */
export function inspect(view: View) {
  const nodes = flatten(view.components.map((c) => c.toJSON() as unknown as Node));
  const text = nodes.map((n) => n.content ?? '').join('\n');
  const ids = nodes.flatMap((n) => n.custom_id ?? []);
  if (nodes.length > 40) throw new Error(`${nodes.length} components`);
  if (text.length > 4000) throw new Error(`${text.length} characters`);
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate ids in ${ids}`);
  if (ids.some((id) => id.length > 100)) throw new Error(`Long id in ${ids}`);
  if (/undefined|NaN|\[object/.test(text)) throw new Error(`Broken text: ${text}`);
  return { text, ids, enabled: nodes.filter((n) => n.custom_id && !n.disabled).map((n) => n.custom_id!) };
}

export interface Sent { how: 'reply' | 'edit' | 'followUp' | 'modal' | 'dm'; payload: any; hidden: boolean }
export interface Click { values?: string[]; pick?: { id: string; bot?: boolean }; fields?: Record<string, string> }

/** The whole bot around fake Discord objects that record what would be sent. */
export function play(store: Store = memoryStore(), { random = () => 0.99, locale = 'en-US' }: { random?: () => number; locale?: string } = {}) {
  const sent: Sent[] = [];
  const hiddenFlag = (flags: unknown) => [flags].flat().includes(MessageFlags.Ephemeral);
  const record = (how: Sent['how']) => async (payload: any) => void sent.push({ how, payload, hidden: hiddenFlag(payload.flags) });
  const client = { user: { id: '999' }, users: { send: async (id: string, content: string) => void sent.push({ how: 'dm', payload: { id, content }, hidden: true }) } } as unknown as Client;
  let ids = 0;
  const app = createApp(store, {
    client, random, newId: () => `couple-${++ids}`,
    abilities: { readsMessages: true, isDeveloper: (userId) => userId === 'dev' },
  });

  const person = (id: string) => ({ id, bot: false, toString: () => `<@${id}>` });
  const manages = (id: string) => id === 'admin' || id === 'dev';
  function interaction(userId: string, { values, pick, fields }: Click = {}): any {
    const fake: any = {
      user: person(userId), guild: { id: 'g' }, guildId: 'g', locale, deferred: false, replied: false,
      memberPermissions: { has: () => manages(userId) }, values: pick ? [pick.id] : values,
      isStringSelectMenu: () => Boolean(values), isUserSelectMenu: () => Boolean(pick), isAnySelectMenu: () => Boolean(values ?? pick),
      users: { first: () => pick && { ...person(pick.id), ...pick } },
      fields: { getTextInputValue: (id: string) => fields?.[id] ?? '', getStringSelectValues: (id: string) => [fields?.[id] ?? ''] },
      deferUpdate: async () => { fake.deferred = true; },
      reply: async (payload: any) => { fake.replied = true; await record('reply')(payload); },
      editReply: record('edit'), followUp: record('followUp'), showModal: record('modal'),
    };
    return fake;
  }
  /** Runs something and returns only what it sent. */
  async function during(task: () => Promise<unknown>): Promise<Sent[]> {
    const before = sent.length;
    await task();
    return sent.slice(before);
  }
  const contextOf = (fake: any) => new InteractionContext(fake, app.pages, app.settings);

  return {
    app, store, sent,
    click: (userId: string, id: string, options?: Click) => during(async () => {
      const [prefix, ...args] = id.split(':');
      const fake = interaction(userId, options);
      const handler = app.components.find((c) => c.prefix === prefix);
      if (!handler) throw new Error(`No handler for ${id}`);
      await handler.execute(fake, args, contextOf(fake));
    }),
    submit: (userId: string, id: string, fields: Record<string, string>) => during(async () => {
      const [prefix, ...args] = id.split(':');
      const fake = interaction(userId, { fields });
      const handler = app.modals.find((m) => m.prefix === prefix);
      if (!handler) throw new Error(`No form handler for ${id}`);
      await handler.submit(fake, args, contextOf(fake));
    }),
    slash: (userId: string, path: string, input: { member?: string; relation?: any } = {}) => during(async () => {
      const command = app.commands.find((c) => c.slash === path);
      if (!command) throw new Error(`No command ${path}`);
      await command.run(contextOf(interaction(userId)), { member: input.member ? (person(input.member) as any) : undefined, relation: input.relation, words: [] });
    }),
    write: (userId: string, content: string) => during(() => app.router.onMessage({
      content, author: person(userId), guildId: 'g', guild: { id: 'g', preferredLocale: 'en-US' }, client, webhookId: null, system: false,
      inGuild: () => true, member: { permissions: { has: () => manages(userId) } },
      mentions: { users: new Map([...content.matchAll(/<@!?([^>]+)>/g)].map(([, id]) => [id!, person(id!)])) }, reply: record('reply'),
    } as any)),
    chat: (userId: string) => app.chat.onMessage({ inGuild: () => true, author: person(userId), guildId: 'g', webhookId: null, system: false } as any),
  };
}
export type Game = ReturnType<typeof play>;

export const textOf = (sent: Sent[]) => sent.map(({ payload }) => payload.content ?? (payload.components ? inspect(payload).text : '')).join('\n');
export const idsOf = (sent: Sent[]) => sent.flatMap(({ payload, how }) => (payload.components && how !== 'modal' ? inspect(payload).ids : []));

/** Takes two people from the invitation to a pet named Mochi, and returns the couple's id. */
export async function raise(game: Game, a = 'a', b = 'b', species = 'cat'): Promise<string> {
  const accept = idsOf(await game.slash(a, 'couple invite', { member: b, relation: 'friends' })).find((id) => id.startsWith('invite:accept'))!;
  const picks = idsOf(await game.click(b, accept));
  const coupleId = picks.find((id) => id.startsWith('choose:pick'))!.split(':')[2]!;
  for (const id of [a, b]) await game.click(id, `choose:pick:${coupleId}:${species}`);
  await game.submit(a, `choose:name:${coupleId}`, { name: 'Mochi' });
  await game.click(b, `choose:yes:${coupleId}`);
  return coupleId;
}
