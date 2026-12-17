import type { ChatInputCommandInteraction } from 'discord.js';
import type { GetLeaderboard } from '../../application/use-cases/get-leaderboard.ts';
import type { Command } from '../contracts.ts';
import { privateMessages, whisper } from '../replies.ts';
import type { Views } from '../views.ts';
import { command } from './builder.ts';

export class LeaderboardCommand implements Command {
  readonly definition = command(
    { en: 'leaderboard', vi: 'toppet' },
    { en: 'Top 10 caretakers or pets', vi: 'Top 10 người chăm hoặc pet' },
  ).toJSON();

  constructor(private readonly getLeaderboard: GetLeaderboard, private readonly views: Views) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    const board = await this.getLeaderboard.execute(interaction.guildId);
    if (board.kind === 'notSetUp') return whisper(interaction, privateMessages(interaction).missing.notSetUp);
    await interaction.reply(this.views.leaderboard(board));
  }
}
