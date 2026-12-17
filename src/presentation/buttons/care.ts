import type { ButtonInteraction } from 'discord.js';
import type { CareForPet } from '../../application/use-cases/care-for-pet.ts';
import type { ButtonHandler } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import type { PetChannel } from '../pet-channel.ts';
import { notFoundText, privateMessages, targetFrom, whisper } from '../replies.ts';
import { relative, type Views } from '../views.ts';

export class CareButton implements ButtonHandler {
  readonly prefix = 'care';

  constructor(private readonly care: CareForPet, private readonly views: Views, private readonly channel: PetChannel) {}

  async execute(interaction: ButtonInteraction<'cached'>, [action, target]: string[]): Promise<void> {
    if (action !== 'feed' && action !== 'stroke') return;
    await interaction.deferUpdate();
    const now = Date.now();
    const t = privateMessages(interaction);
    const result = await this.care.execute(interaction.guildId, interaction.user.id, targetFrom(target), action, now);
    if (result.kind === 'notSetUp' || result.kind === 'noPet' || result.kind === 'wrongMode') {
      return whisper(interaction, notFoundText(t, result));
    }

    const { guild, pet } = result;
    const text = messagesIn(guild.language).care;
    const user = String(interaction.user);
    const note = result.kind === 'done' ? (action === 'feed' ? text.fed(user) : text.stroked(user)) : undefined;
    // Redrawn even when refused, so an old card catches up with the pet.
    await interaction.editReply({ ...this.views.petCard(guild, pet, now, note), attachments: [] });

    if (result.kind === 'refused') await whisper(interaction, t.care[result.reason]);
    if (result.kind === 'cooldown') await whisper(interaction, t.care.cooldown(relative(result.readyAt)));
    if (result.kind === 'done' && result.evolvedTo) await this.channel.send(guild, this.views.evolution(guild, pet));
  }
}
