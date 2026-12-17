import { PermissionFlagsBits, type ChatInputCommandInteraction } from 'discord.js';
import type { AdoptPet } from '../../application/use-cases/adopt-pet.ts';
import type { Command } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { privateMessages, whisper } from '../replies.ts';
import { petName, type Views } from '../views.ts';
import { command, localize } from './builder.ts';

export class AdoptCommand implements Command {
  readonly definition = command({ en: 'adopt', vi: 'nhanpet' }, { en: 'Adopt a pet', vi: 'Nhận nuôi một bé pet' })
    .addStringOption((o) =>
      localize(o, { en: 'name', vi: 'ten' }, { en: 'Pet name, 1-20 characters', vi: 'Tên pet, 1-20 ký tự' }).setMaxLength(20).setRequired(true))
    .toJSON();

  constructor(private readonly adopt: AdoptPet, private readonly views: Views) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    const t = privateMessages(interaction);
    const now = Date.now();
    const member = { userId: interaction.user.id, canManage: interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild) };
    const result = await this.adopt.execute(interaction.guildId, member, interaction.options.getString('name', true), now);
    switch (result.kind) {
      case 'invalidName': return whisper(interaction, t.adopt.invalidName);
      case 'forbidden': return whisper(interaction, t.adopt.forbidden);
      case 'notSetUp': return whisper(interaction, t.missing.notSetUp);
      case 'alreadyAdopted': return whisper(interaction, t.adopt.alreadyAdopted(petName(result.pet)));
      case 'adopted': {
        const note = messagesIn(result.guild.language).adopt.welcome(petName(result.pet));
        await interaction.reply(this.views.petCard(result.guild, result.pet, now, note));
      }
    }
  }
}
