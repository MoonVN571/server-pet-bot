import type { ModalSubmitInteraction } from 'discord.js';
import type { BondNews } from '../../domain/bond.ts';
import type { ItemId } from '../../domain/wardrobe.ts';
import { Household, type Households } from '../../application/households.ts';
import type { CareForPet } from '../../application/use-cases/care-for-pet.ts';
import type { CoaxPet } from '../../application/use-cases/coax-pet.ts';
import type { RenamePet } from '../../application/use-cases/rename-pet.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction, ModalHandler } from '../contracts.ts';
import { nameForm } from '../forms.ts';
import type { News } from '../news.ts';
import { petName, relative, type PanelKit } from '../panels/kit.ts';
import { evolutionText, onShow, petPanel } from '../panels/pet-panel.ts';
import { redraw } from '../redraw.ts';
import { decodeRef, encodeRef } from '../refs.ts';

export class CareHandler implements ComponentHandler {
  readonly prefix = 'care';

  constructor(private readonly care: CareForPet, private readonly news: News, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, ref]: string[], context: Context): Promise<void> {
    if (action !== 'feed' && action !== 'stroke') return;
    await interaction.deferUpdate();
    const { t } = context;
    const now = Date.now();
    const result = await this.care.execute(decodeRef(ref), context.actor, action, now);
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);

    const all = await context.publicMessages();
    const note = result.kind === 'done' ? careNote(this.kit, all, context, action, result) : undefined;
    // Redrawn even when refused, so an old panel catches up with the pet.
    await redraw(interaction, petPanel(this.kit, all, onShow(result.home), now, note, result.kind === 'done' ? action : undefined));
    if (result.kind === 'refused') await context.whisper(t.care[result.reason]);
    if (result.kind === 'cooldown') await context.whisper(t.care.cooldown(relative(result.readyAt)));
    if (result.kind === 'done' && result.evolvedTo) await context.say(evolutionText(this.kit, all, result.home.pet));
    await this.news.tell(context, decodeRef(ref));
  }
}

/** Shared with the text commands that do the same. */
export function careNote(
  kit: PanelKit, t: Context['t'], { user }: Context, action: 'feed' | 'stroke',
  { home, coins, together, bond }: { home: Household; coins: number; together: boolean; bond: BondNews | null },
): string {
  const lines = [(home.isAway(Date.now()) ? t.trip : t.care)[action === 'feed' ? 'fed' : 'stroked'](String(user), `+${kit.coins(coins)}`), together ? t.care.together : ''];
  if (bond) lines.push(...bondLines(kit, t, bond));
  return lines.filter(Boolean).join('\n');
}

function bondLines(kit: PanelKit, t: Context['t'], { streak, passUsed, milestone, anniversary, level }: BondNews): string[] {
  const gift = (coins: number, item?: ItemId) => [`+${kit.coins(coins)}`, item ? `${kit.icon(item)} ${t.wardrobe.items[item]}` : ''].filter(Boolean).join(' · ');
  return [
    passUsed ? `${kit.icon('streak')} ${t.bond.passUsed}` : '',
    streak !== null ? `${kit.icon('streak')} ${t.bond.streakUp(streak)}` : '',
    milestone ? `${kit.icon('gift')} ${t.bond.milestone(milestone.days, gift(milestone.coins, 'item' in milestone ? milestone.item : undefined))}` : '',
    anniversary ? `${kit.icon('gift')} ${t.bond.anniversary(anniversary.months, gift(anniversary.coins))}` : '',
    level !== null ? `${kit.icon('heart')} ${t.bond.levelUp(t.bond.levels[level]!)}` : '',
  ];
}

export class CoaxHandler implements ComponentHandler {
  readonly prefix = 'coax';

  constructor(private readonly coax: CoaxPet, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [ref]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const now = Date.now();
    const result = await this.coax.execute(decodeRef(ref), context.actor, now);
    if (!('home' in result)) return context.whisper(context.t.unavailable[result.kind]);

    const { kind, home } = result;
    const all = await context.publicMessages();
    const asked = kind === 'returned' || kind === 'waiting';
    await redraw(interaction, petPanel(this.kit, all, onShow(home), now, asked ? all.coax[kind](String(context.user), petName(home.pet)) : undefined));
    if (!asked) await context.whisper(context.t.coax[kind]);
  }
}

export class RenameHandler implements ComponentHandler, ModalHandler {
  readonly prefix = 'rename';

  constructor(private readonly households: Households, private readonly rename: RenamePet, private readonly kit: PanelKit) {}

  /** Checks first, so nobody types a name that will be refused. */
  async execute(interaction: ComponentInteraction, [value]: string[], context: Context): Promise<void> {
    const { t, actor } = context;
    const ref = decodeRef(value);
    if (ref === 'server' && !actor.canManage) return context.whisper(t.name.forbidden);
    const home = await this.households.load(ref, actor, Date.now());
    if (!(home instanceof Household)) return context.whisper(t.unavailable[home.kind]);
    await interaction.showModal(nameForm(`rename:${encodeRef(ref)}`, t.buttons.rename, t, home.pet.name));
  }

  async submit(interaction: ModalSubmitInteraction<'cached'>, [ref]: string[], context: Context): Promise<void> {
    const { t } = context;
    await interaction.deferUpdate();
    const now = Date.now();
    const result = await this.rename.execute(decodeRef(ref), context.actor, interaction.fields.getTextInputValue('name'), now);
    if (result.kind === 'invalidName' || result.kind === 'forbidden') return context.whisper(result.kind === 'forbidden' ? t.name.forbidden : t.name.invalid);
    if (result.kind !== 'renamed') return context.whisper(t.unavailable[result.kind]);
    const all = await context.publicMessages();
    const note = all.name.renamed(petName({ name: result.oldName }), petName(result.home.pet));
    await redraw(interaction, petPanel(this.kit, all, onShow(result.home), now, note));
  }
}
