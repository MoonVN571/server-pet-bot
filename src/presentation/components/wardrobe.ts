import type { DressPet } from '../../application/use-cases/dress-pet.ts';
import type { GetOverview } from '../../application/use-cases/get-overview.ts';
import { isItem } from '../../domain/wardrobe.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import type { PanelKit } from '../panels/kit.ts';
import { wardrobePanel } from '../panels/wardrobe-panel.ts';
import { notFoundText, privateMessages, redraw, whisper } from '../replies.ts';

export class WardrobeHandler implements ComponentHandler {
  readonly prefix = 'wardrobe';

  constructor(private readonly overview: GetOverview, private readonly dress: DressPet, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, given]: string[]): Promise<void> {
    const item = interaction.isStringSelectMenu() ? interaction.values[0] : given;
    if (!isItem(item)) return;
    await interaction.deferUpdate();
    const { guildId, user } = interaction;
    const t = privateMessages(interaction);
    const now = Date.now();

    if (action === 'buy' || action === 'wear') {
      const result = await (action === 'buy' ? this.dress.buy(guildId, user.id, item, now) : this.dress.toggle(guildId, user.id, item, now));
      if (result.kind !== 'found') return whisper(interaction, notFoundText(t, result));
      // After taking an item off, the preview must not put it back on.
      const selected = result.outcome === 'done' && !result.pet.isWearing(item) ? undefined : item;
      return redraw(interaction, wardrobePanel(this.kit, t, result, now, selected, result.outcome === 'noCoins' ? t.home.noCoins : undefined));
    }
    const found = await this.overview.execute(guildId, user.id, now);
    await (found.kind === 'found'
      ? redraw(interaction, wardrobePanel(this.kit, t, found, now, item))
      : whisper(interaction, notFoundText(t, found)));
  }
}
