import { ALL_ITEMS, type Gift, type Grant } from '../../application/use-cases/grant.ts';
import type { HomeRef } from '../../application/households.ts';
import { isItem } from '../../domain/wardrobe.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import type { News } from '../news.ts';
import type { Abilities } from '../pages.ts';
import { devPanel } from '../panels/info-panels.ts';
import type { PanelKit } from '../panels/kit.ts';
import { redraw } from '../redraw.ts';
import { decodeRef } from '../refs.ts';

/** Testing tools. Every way in checks that the person is a developer of this bot. */
export class DevHandler implements ComponentHandler {
  readonly prefix = 'dev';

  constructor(private readonly grant: Grant, private readonly news: News, private readonly abilities: Abilities, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [kind, ref, amount]: string[], context: Context): Promise<void> {
    if (!this.abilities.isDeveloper(context.user.id)) return context.whisper(context.t.setup.forbidden);
    if (kind === 'event') {
      await interaction.deferUpdate();
      return this.news.force(context, decodeRef(ref));
    }
    const gift = giftFrom(kind, amount);
    if (!gift) return;
    await interaction.deferUpdate();
    const result = await this.grant.execute(decodeRef(ref), context.actor, gift, Date.now());
    if (result.kind !== 'done') return context.whisper(context.t.unavailable[result.kind]);
    await redraw(interaction, devPanel(this.kit, context.t, result.home, await context.prefix(), context.t.dev.done));
  }

  /** `dev coins 1000`, optionally followed by `server`. Without words it opens the panel. Others get no answer at all. */
  async run(context: Context, words: string[], own: HomeRef): Promise<void> {
    if (!this.abilities.isDeveloper(context.user.id)) return;
    const ref = words.at(-1) === 'server' ? 'server' : own;
    const [kind, value] = words;
    if (!kind || kind === 'server') return context.open('dev', ref);
    if (kind === 'event') return this.news.force(context, ref);
    const gift = giftFrom(kind, value);
    if (!gift) return context.whisper(context.t.dev.usage(await context.prefix()));
    const result = await this.grant.execute(ref, context.actor, gift, Date.now());
    if (result.kind !== 'done') return context.whisper(context.t.unavailable[result.kind]);
    await context.whisper(`${context.t.dev.done} ${this.kit.coins(result.home.coins)} · ${result.home.pet.xp} XP`);
  }
}

function giftFrom(kind: string | undefined, value: string | undefined): Gift | null {
  switch (kind) {
    case 'coins': case 'xp': case 'streak': case 'closeness': {
      const amount = Number(value);
      return Number.isFinite(amount) && amount !== 0 ? { kind, amount } : null;
    }
    case 'item': case 'items':
      if (kind === 'items' || value === 'all') return ALL_ITEMS;
      return isItem(value) ? { kind: 'items', items: [value] } : null;
    case 'gate': case 'fill': case 'starve': case 'cooldowns': case 'trip': case 'souvenirs': return { kind };
    default: return null;
  }
}
