import { MessageFlags, PermissionFlagsBits, type ChatInputCommandInteraction } from 'discord.js';
import type { StartMoment } from '../../application/use-cases/start-moment.ts';
import type { Command } from '../contracts.ts';
import type { MomentPoster } from '../moment-poster.ts';
import { privateMessages } from '../replies.ts';
import { relative } from '../views.ts';
import { command } from './builder.ts';

export class EventCommand implements Command {
  readonly definition = command({ en: 'event', vi: 'sukien' }, { en: 'Start a random event now', vi: 'Mở ngay một sự kiện ngẫu nhiên' })
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .toJSON();

  constructor(private readonly startMoment: StartMoment, private readonly poster: MomentPoster) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const t = privateMessages(interaction);
    const result = await this.startMoment.eventNow(interaction.guildId, Date.now());
    switch (result.kind) {
      case 'notSetUp': return void (await interaction.editReply(t.missing.notSetUp));
      case 'noPet': return void (await interaction.editReply(t.event.unavailable));
      case 'busy': return void (await interaction.editReply(t.event.busy));
      case 'tooSoon': return void (await interaction.editReply(t.event.tooSoon(relative(result.readyAt))));
      case 'event':
        await this.poster.post(result, Date.now());
        await interaction.editReply(`${t.event.started} <#${result.guild.channelId}>`);
    }
  }
}
