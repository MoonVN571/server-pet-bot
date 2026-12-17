import { PermissionFlagsBits, type ChatInputCommandInteraction } from 'discord.js';
import type { Command } from '../contracts.ts';
import type { SettingsHandler } from '../components/settings.ts';
import { showPrivately } from '../replies.ts';
import { command } from './builder.ts';

export class SetupCommand implements Command {
  readonly definition = command({ en: 'setup', vi: 'caidat' }, { en: 'Open the settings panel', vi: 'Mở bảng cài đặt' })
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .toJSON();

  constructor(private readonly settings: SettingsHandler) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    await showPrivately(interaction, await this.settings.panelFor(interaction));
  }
}
