import { Household, type Households } from '../../application/households.ts';
import type { CelebrateTet } from '../../application/use-cases/celebrate-tet.ts';
import type { RollDice } from '../../application/use-cases/roll-dice.ts';
import { isBet, isFace, type Bet } from '../../domain/dice.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { dicePanel } from '../panels/dice-panel.ts';
import type { PanelKit } from '../panels/kit.ts';
import { redraw } from '../redraw.ts';
import { decodeRef } from '../refs.ts';

/** `dice:bet:<ref>:<amount>` changes the bet; `dice:roll:<ref>:<face>:<amount>` rolls. */
export class DiceHandler implements ComponentHandler {
  readonly prefix = 'dice';

  constructor(private readonly households: Households, private readonly dice: RollDice, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, value, first, second]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const { t, actor } = context;
    const ref = decodeRef(value);
    const now = Date.now();
    const bet = Number(action === 'bet' ? first : second);
    if (!isBet(bet)) return;
    if (action === 'bet') {
      const home = await this.households.load(ref, actor, now);
      if (!(home instanceof Household)) return context.whisper(t.unavailable[home.kind]);
      return redraw(interaction, dicePanel(this.kit, t, home, this.dice.allowance(home, now), bet));
    }
    if (action !== 'roll' || !isFace(first)) return;
    const result = await this.dice.roll(ref, actor, first, bet as Bet, now);
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);
    if (result.kind !== 'rolled') return redraw(interaction, dicePanel(this.kit, t, result.home, result.left, bet, undefined, t.dice[result.kind]));
    const { roll, change } = result;
    await redraw(interaction, dicePanel(this.kit, t, result.home, result.left, bet, { user: String(context.user), face: first, bet, roll, change }));
  }
}

/** `tet:envelope:<ref>`: a red envelope for the pet, announced where the pet is. */
export class TetHandler implements ComponentHandler {
  readonly prefix = 'tet';

  constructor(private readonly tet: CelebrateTet, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, value]: string[], context: Context): Promise<void> {
    if (action !== 'envelope') return;
    await interaction.deferUpdate();
    const { t } = context;
    const result = await this.tet.openEnvelope(decodeRef(value), context.actor, Date.now());
    if (result.kind === 'opened') return context.say(`${this.kit.icon('redEnvelope')} ${(await context.publicMessages()).tet.luckyMoney(String(context.user), this.kit.coins(result.coins))}`);
    return context.whisper('home' in result ? t.tet[result.kind] : t.unavailable[result.kind]);
  }
}
