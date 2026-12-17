import type { ButtonInteraction } from 'discord.js';
import type { CoaxPet } from '../../application/use-cases/coax-pet.ts';
import type { ButtonHandler } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { notFoundText, privateMessages, targetFrom, whisper } from '../replies.ts';
import { petName, type Views } from '../views.ts';

export class CoaxButton implements ButtonHandler {
  readonly prefix = 'coax';

  constructor(private readonly coax: CoaxPet, private readonly views: Views) {}

  async execute(interaction: ButtonInteraction<'cached'>, [target]: string[]): Promise<void> {
    await interaction.deferUpdate();
    const now = Date.now();
    const t = privateMessages(interaction);
    const result = await this.coax.execute(interaction.guildId, interaction.user.id, targetFrom(target), now);
    if (result.kind === 'notSetUp' || result.kind === 'noPet' || result.kind === 'wrongMode') {
      return whisper(interaction, notFoundText(t, result));
    }

    const { kind, guild, pet } = result;
    const asked = kind === 'returned' || kind === 'waiting';
    const note = asked ? messagesIn(guild.language).coax[kind](String(interaction.user), petName(pet)) : undefined;
    await interaction.editReply({ ...this.views.petCard(guild, pet, now, note), attachments: [] });
    if (!asked) await whisper(interaction, t.coax[kind]);
  }
}
