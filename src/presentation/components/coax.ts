import type { CoaxPet } from '../../application/use-cases/coax-pet.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { petName, type PanelKit } from '../panels/kit.ts';
import { petPanel } from '../panels/pet-panel.ts';
import { notFoundText, privateMessages, redraw, targetFrom, whisper } from '../replies.ts';

export class CoaxHandler implements ComponentHandler {
  readonly prefix = 'coax';

  constructor(private readonly coax: CoaxPet, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [target]: string[]): Promise<void> {
    await interaction.deferUpdate();
    const now = Date.now();
    const t = privateMessages(interaction);
    const result = await this.coax.execute(interaction.guildId, interaction.user.id, targetFrom(target), now);
    if (result.kind === 'notSetUp' || result.kind === 'noPet' || result.kind === 'wrongMode') {
      return whisper(interaction, notFoundText(t, result, true));
    }

    const { kind, guild, pet } = result;
    const asked = kind === 'returned' || kind === 'waiting';
    const note = asked ? messagesIn(guild.language).coax[kind](String(interaction.user), petName(pet)) : undefined;
    await redraw(interaction, petPanel(this.kit, guild, pet, now, note));
    if (!asked) await whisper(interaction, t.coax[kind]);
  }
}
