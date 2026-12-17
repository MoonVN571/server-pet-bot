import { PermissionFlagsBits, type ChatInputCommandInteraction } from 'discord.js';
import type { RenamePet } from '../../application/use-cases/rename-pet.ts';
import type { Command } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { notFoundText, privateMessages, whisper } from '../replies.ts';
import { petName } from '../views.ts';
import { command, localize } from './builder.ts';

export class RenameCommand implements Command {
  readonly definition = command({ en: 'rename', vi: 'doiten' }, { en: 'Rename your pet', vi: 'Đổi tên pet' })
    .addStringOption((o) =>
      localize(o, { en: 'name', vi: 'ten' }, { en: 'New name, 1-20 characters', vi: 'Tên mới, 1-20 ký tự' }).setMaxLength(20).setRequired(true))
    .toJSON();

  constructor(private readonly rename: RenamePet) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    const t = privateMessages(interaction);
    const member = { userId: interaction.user.id, canManage: interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild) };
    const result = await this.rename.execute(interaction.guildId, member, interaction.options.getString('name', true), Date.now());
    switch (result.kind) {
      case 'invalidName': return whisper(interaction, t.adopt.invalidName);
      case 'forbidden': return whisper(interaction, t.adopt.forbidden);
      case 'notSetUp': case 'noPet': case 'wrongMode': return whisper(interaction, notFoundText(t, result));
      case 'renamed': {
        const { guild, pet, oldName } = result;
        await interaction.reply(messagesIn(guild.language).adopt.renamed(petName({ name: oldName }), petName(pet)));
      }
    }
  }
}
