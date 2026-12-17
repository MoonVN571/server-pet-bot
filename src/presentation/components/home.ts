import type { GetOverview } from '../../application/use-cases/get-overview.ts';
import type { ImproveHome } from '../../application/use-cases/improve-home.ts';
import { isHomePart } from '../../domain/home.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { homePanel } from '../panels/home-panel.ts';
import type { PanelKit } from '../panels/kit.ts';
import type { PetChannel } from '../pet-channel.ts';
import { notFoundText, privateMessages, redraw, whisper } from '../replies.ts';

export class HomeHandler implements ComponentHandler {
  readonly prefix = 'home';

  constructor(
    private readonly overview: GetOverview,
    private readonly improve: ImproveHome,
    private readonly kit: PanelKit,
    private readonly channel: PetChannel,
  ) {}

  async execute(interaction: ComponentInteraction, [action, given, amount]: string[]): Promise<void> {
    const part = interaction.isStringSelectMenu() ? interaction.values[0] : given;
    if (!isHomePart(part)) return;
    await interaction.deferUpdate();
    const { guildId, user } = interaction;
    const t = privateMessages(interaction);
    const now = Date.now();

    if (action !== 'give') {
      const found = await this.overview.execute(guildId, user.id, now);
      return found.kind === 'found' ? redraw(interaction, homePanel(this.kit, t, found, now, part)) : whisper(interaction, notFoundText(t, found));
    }

    const result = await this.improve.execute(guildId, user.id, part, Number(amount) || 0, now);
    if (result.kind !== 'found') return whisper(interaction, notFoundText(t, result));
    const note = 'paid' in result ? t.home.paid(this.kit.coins(result.paid), t.home.parts[part].name) : t.home[result.outcome];
    await redraw(interaction, homePanel(this.kit, t, result, now, part, note));
    if (result.outcome === 'leveledUp') {
      const { guild, pet } = result;
      const shared = messagesIn(guild.language).home;
      await this.channel.send(guild, `${this.kit.icon('gate')} ${shared.leveledUp(String(user), shared.parts[part].name, pet.home[part].level)}`);
    }
  }
}
