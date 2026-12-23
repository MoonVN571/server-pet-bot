import type { Couples } from '../../application/couples.ts';
import { Household, type HomeRef, type Households } from '../../application/households.ts';
import type { CareForPet } from '../../application/use-cases/care-for-pet.ts';
import { careNote } from '../components/pet.ts';
import type { Inviter } from '../components/couple.ts';
import type { DevHandler } from '../components/dev.ts';
import type { PrefixHandler } from '../components/server.ts';
import type { Context } from '../context.ts';
import type { Command, CommandInput } from '../contracts.ts';
import type { News } from '../news.ts';
import type { Abilities, PageId } from '../pages.ts';
import { choosePanel } from '../panels/couple-panels.ts';
import { helpPanel } from '../panels/info-panels.ts';
import { relative, type PanelKit } from '../panels/kit.ts';
import { evolutionText, onShow, petPanel } from '../panels/pet-panel.ts';

export interface CommandTools {
  kit: PanelKit;
  couples: Couples;
  households: Households;
  care: CareForPet;
  news: News;
  inviter: Inviter;
  dev: DevHandler;
  prefix: PrefixHandler;
  abilities: Abilities;
  botId: () => string;
}

/** Every command. Most only open a panel, because buttons do the rest. */
export function createCommands({ kit, couples, households, care, news, inviter, dev, prefix, abilities, botId }: CommandTools): Command[] {
  /** The pet of the couple someone is in, or the server pet. */
  const ownRef = async (userId: string): Promise<HomeRef> => {
    const couple = await couples.of(userId, Date.now());
    return couple ? { coupleId: couple.id } : 'server';
  };

  const showPet = async (context: Context, { member }: CommandInput) => {
    const now = Date.now();
    const owner = member?.id ?? context.user.id;
    const couple = await couples.of(owner, now);
    const own = owner === context.user.id;
    if (!couple) return own ? context.open('couple', 'server') : context.whisper(context.t.unavailable.noCouple);
    const all = await context.publicMessages();
    if (couple.phase === 'choosing') return own ? context.show(choosePanel(kit, all, couple)) : context.whisper(context.t.unavailable.noCouple);
    if (couple.phase === 'leaving') return own ? context.open('couple', 'server') : context.whisper(context.t.unavailable.noCouple);
    const pet = await couples.petOf(couple, now);
    if (!pet) return;
    await context.show(petPanel(kit, all, { pet, couple, ref: { coupleId: couple.id }, coaxersNeeded: 2 }, now));
    if (own) await news.tell(context, { coupleId: couple.id });
  };

  const showServerPet = async (context: Context) => {
    const now = Date.now();
    const home = await households.load('server', context.actor, now);
    if (!(home instanceof Household)) return context.whisper(context.t.unavailable[home.kind]);
    await context.show(petPanel(kit, await context.publicMessages(), onShow(home), now));
    await news.tell(context, 'server');
  };

  const doCare = (action: 'feed' | 'stroke') => async (context: Context, { words }: CommandInput) => {
    const now = Date.now();
    const ref = words[0] === 'server' ? 'server' : await ownRef(context.user.id);
    const result = await care.execute(ref, context.actor, action, now);
    if (!('home' in result)) return context.whisper(context.t.unavailable[result.kind]);
    if (result.kind === 'refused') return context.whisper(context.t.care[result.reason]);
    if (result.kind === 'cooldown') return context.whisper(context.t.care.cooldown(relative(result.readyAt)));
    const all = await context.publicMessages();
    const notes = [careNote(kit, all, context, action, result), result.evolvedTo ? evolutionText(kit, all, result.home.pet) : ''];
    await context.show(petPanel(kit, all, onShow(result.home), now, notes.filter(Boolean).join('\n'), action));
    await news.tell(context, ref);
  };

  const open = (slash: string, names: string[], page: PageId): Command =>
    ({ slash, names, run: (context) => context.open(page, 'server') });

  return [
    { slash: 'pet', names: ['pet'], run: showPet },
    { slash: 'server-pet', names: ['serverpet', 'server-pet'], run: showServerPet },
    {
      slash: 'couple invite',
      names: ['invite'],
      run: async (context, { member, relation }) => member
        ? inviter.begin(context, member, relation)
        : context.whisper(context.t.help.inviteUsage(`${await context.prefix()}invite @name`)),
    },
    open('couple status', ['couple'], 'couple'),
    open('couple garden', ['garden'], 'garden'),
    { slash: null, names: ['feed'], run: doCare('feed') },
    { slash: null, names: ['stroke'], run: doCare('stroke') },
    open('daily', ['daily', 'quests'], 'quests'),
    open('leaderboard', ['top', 'leaderboard'], 'top'),
    open('profile', ['profile'], 'profile'),
    open('setup', ['setup'], 'setup'),
    {
      slash: 'help',
      names: ['help'],
      run: async (context) => context.show(helpPanel(kit, context.t, await context.prefix(), botId(), abilities.readsMessages)),
    },
    { slash: 'trip', names: ['trip', 'phieuluu'], run: async (context) => context.open('trip', await ownRef(context.user.id)) },
    { slash: 'album', names: ['album'], run: async (context) => context.open('album', await ownRef(context.user.id)) },
    { slash: null, names: ['dice', 'baucua'], run: async (context) => context.open('dice', await ownRef(context.user.id)) },
    { slash: null, names: ['prefix'], run: (context, { words }) => prefix.change(context, words[0] ?? '') },
    { slash: null, names: ['dev'], run: async (context, { words }) => dev.run(context, words, await ownRef(context.user.id)) },
  ];
}
