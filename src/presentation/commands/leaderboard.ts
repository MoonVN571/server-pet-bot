import type { ChatInputCommandInteraction } from 'discord.js';
import type { GetLeaderboard } from '../../application/use-cases/get-leaderboard.ts';
import type { Command } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import type { PanelKit } from '../panels/kit.ts';
import { leaderboardPanel } from '../panels/leaderboard-panel.ts';
import { privateMessages, showPublicly, whisper } from '../replies.ts';
import { command } from './builder.ts';

export class LeaderboardCommand implements Command {
  readonly definition = command(
    { en: 'leaderboard', vi: 'toppet' },
    { en: 'Top 10 caretakers or pets', vi: 'Top 10 người chăm hoặc pet' },
  ).toJSON();

  constructor(private readonly getLeaderboard: GetLeaderboard, private readonly kit: PanelKit) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    const board = await this.getLeaderboard.execute(interaction.guildId);
    if (board.kind === 'notSetUp') return whisper(interaction, privateMessages(interaction).missing.notSetUp);
    await showPublicly(interaction, leaderboardPanel(this.kit, messagesIn(board.guild.language), board));
  }
}
