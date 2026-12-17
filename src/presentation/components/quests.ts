import type { EarnDaily } from '../../application/use-cases/earn-daily.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import type { PanelKit } from '../panels/kit.ts';
import { questsPanel } from '../panels/quests-panel.ts';
import { notFoundText, privateMessages, redraw, whisper } from '../replies.ts';

export class QuestsHandler implements ComponentHandler {
  readonly prefix = 'quests';

  constructor(private readonly daily: EarnDaily, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action]: string[]): Promise<void> {
    await interaction.deferUpdate();
    const { guildId, user } = interaction;
    const t = privateMessages(interaction);
    const now = Date.now();
    const result = await (action === 'checkin' ? this.daily.checkIn(guildId, user.id, now) : this.daily.claimQuests(guildId, user.id, now));
    if (result.kind !== 'found') return whisper(interaction, notFoundText(t, result));
    const note = result.coins > 0 ? t.quests.earned(`+${this.kit.coins(result.coins)}`) : t.quests.nothing;
    await redraw(interaction, questsPanel(this.kit, t, result, now, note));
  }
}
