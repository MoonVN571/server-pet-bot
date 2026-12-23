import type { DressPet } from '../../application/use-cases/dress-pet.ts';
import type { EarnDaily } from '../../application/use-cases/earn-daily.ts';
import type { ImproveHome } from '../../application/use-cases/improve-home.ts';
import { Household, type Households } from '../../application/households.ts';
import { isHomePart } from '../../domain/home.ts';
import { isItem, isSlot, ITEMS } from '../../domain/wardrobe.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { isPage } from '../pages.ts';
import { homePanel } from '../panels/home-panel.ts';
import type { PanelKit } from '../panels/kit.ts';
import { questsPanel } from '../panels/quests-panel.ts';
import { wardrobePanel } from '../panels/wardrobe-panel.ts';
import { redraw } from '../redraw.ts';
import { decodeRef } from '../refs.ts';

/** Opens a private page, so people can browse without changing the shared message. */
export class OpenHandler implements ComponentHandler {
  readonly prefix = 'open';

  async execute(_interaction: ComponentInteraction, [page, ref]: string[], context: Context): Promise<void> {
    if (isPage(page)) await context.open(page, decodeRef(ref));
  }
}

export class HomeHandler implements ComponentHandler {
  readonly prefix = 'home';

  constructor(private readonly households: Households, private readonly improve: ImproveHome, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, value, given, amount]: string[], context: Context): Promise<void> {
    const part = interaction.isStringSelectMenu() ? interaction.values[0] : given;
    if (!isHomePart(part)) return;
    await interaction.deferUpdate();
    const { t, actor } = context;
    const ref = decodeRef(value);
    const now = Date.now();
    if (action !== 'give') {
      const home = await this.households.load(ref, actor, now);
      return home instanceof Household ? redraw(interaction, homePanel(this.kit, t, home, now, part)) : context.whisper(t.unavailable[home.kind]);
    }

    const result = await this.improve.execute(ref, actor, part, Number(amount) || 0, now);
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);
    const note = 'paid' in result ? t.home.paid(this.kit.coins(result.paid), t.home.parts[part].name) : t.home[result.kind];
    await redraw(interaction, homePanel(this.kit, t, result.home, now, part, note));
    if (result.kind === 'leveledUp') {
      const all = await context.publicMessages();
      await context.say(`${this.kit.icon('gate')} ${all.home.leveledUp(String(context.user), all.home.parts[part].name, result.home.pet.home[part].level)}`);
    }
  }
}

export class WardrobeHandler implements ComponentHandler {
  readonly prefix = 'wardrobe';

  constructor(private readonly households: Households, private readonly dress: DressPet, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, value, given]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const { t, actor } = context;
    const ref = decodeRef(value);
    const now = Date.now();
    const item = interaction.isStringSelectMenu() ? interaction.values[0] : given;

    if (action === 'agree' || action === 'refuse') {
      return this.answer(interaction, await this.dress.answerWish(ref, actor, action === 'agree', now), context, now);
    }
    if (action === 'slot' && isSlot(item)) {
      const home = await this.households.load(ref, actor, now);
      return home instanceof Household ? redraw(interaction, wardrobePanel(this.kit, t, home, now, { slot: item })) : context.whisper(t.unavailable[home.kind]);
    }
    if (!isItem(item)) return;
    if (action === 'buy') return this.answer(interaction, await this.dress.buy(ref, actor, item, now), context, now, item);
    if (action === 'wear') return this.answer(interaction, await this.dress.toggle(ref, actor, item, now), context, now, item);
    const home = await this.households.load(ref, actor, now);
    if (!(home instanceof Household)) return context.whisper(t.unavailable[home.kind]);
    await redraw(interaction, wardrobePanel(this.kit, t, home, now, { selected: item }));
  }

  private async answer(
    interaction: ComponentInteraction, result: Awaited<ReturnType<DressPet['buy']>>, context: Context, now: number, item?: Parameters<DressPet['buy']>[2],
  ): Promise<void> {
    const { t } = context;
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);
    const { kind, home } = result;
    // After taking an item off, the preview must not put it back on.
    const selected = item && (kind !== 'done' || home.pet.isWearing(item)) ? item : undefined;
    const notes = { done: undefined, asked: undefined, notOwned: undefined, noCoins: t.home.noCoins, noWish: t.wardrobe.noWish, outOfSeason: t.wardrobe.outOfSeason, fromTrips: t.wardrobe.fromTrips };
    await redraw(interaction, wardrobePanel(this.kit, t, home, now, { slot: item && ITEMS[item].slot, selected, note: notes[kind] }));
  }
}

export class QuestsHandler implements ComponentHandler {
  readonly prefix = 'quests';

  constructor(private readonly daily: EarnDaily, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const { t, actor } = context;
    const now = Date.now();
    const result = await (action === 'checkin' ? this.daily.checkIn(actor, now) : this.daily.claimQuests(actor, now));
    const note = result.earned > 0 ? t.quests.earned(`+${this.kit.coins(result.earned)}`) : t.quests.nothing;
    await redraw(interaction, questsPanel(this.kit, t, result, now, note));
  }
}
