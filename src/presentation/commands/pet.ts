import type { ChatInputCommandInteraction } from 'discord.js';
import type { PetFinder } from '../../application/pet-finder.ts';
import type { Command } from '../contracts.ts';
import { notFoundText, privateMessages, whisper } from '../replies.ts';
import type { Views } from '../views.ts';
import { command, localize } from './builder.ts';

export class PetCommand implements Command {
  readonly definition = command({ en: 'pet', vi: 'pet' }, { en: 'See a pet and take care of it', vi: 'Xem pet và chăm nó' })
    .addUserOption((o) =>
      localize(o, { en: 'member', vi: 'nguoi' }, { en: 'Visit the pet of another member (personal mode)', vi: 'Ghé thăm pet của người khác (chế độ nuôi riêng)' }))
    .toJSON();

  constructor(private readonly finder: PetFinder, private readonly views: Views) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    const now = Date.now();
    const userId = interaction.options.getUser('member')?.id ?? interaction.user.id;
    const result = await this.finder.find(interaction.guildId, { kind: 'mine', userId }, now);
    if (result.kind !== 'found') {
      return whisper(interaction, notFoundText(privateMessages(interaction), result, userId !== interaction.user.id));
    }
    await interaction.reply(this.views.petCard(result.guild, result.pet, now));
  }
}
