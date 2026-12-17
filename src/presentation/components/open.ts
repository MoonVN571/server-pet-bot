import type { GetLeaderboard } from '../../application/use-cases/get-leaderboard.ts';
import type { GetOverview } from '../../application/use-cases/get-overview.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { adoptPanel } from '../panels/adopt-panel.ts';
import { homePanel } from '../panels/home-panel.ts';
import type { PanelKit } from '../panels/kit.ts';
import { leaderboardPanel } from '../panels/leaderboard-panel.ts';
import { questsPanel } from '../panels/quests-panel.ts';
import { wardrobePanel } from '../panels/wardrobe-panel.ts';
import { notFoundText, privateMessages, showPrivately, whisper } from '../replies.ts';

const PANELS = { home: homePanel, wardrobe: wardrobePanel, quests: questsPanel } as const;

/** Opens a private panel, so members can browse without changing the shared message. */
export class OpenHandler implements ComponentHandler {
  readonly prefix = 'open';

  constructor(private readonly overview: GetOverview, private readonly getLeaderboard: GetLeaderboard, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [page]: string[]): Promise<void> {
    const t = privateMessages(interaction);
    if (page === 'top') {
      const board = await this.getLeaderboard.execute(interaction.guildId);
      return board.kind === 'notSetUp'
        ? whisper(interaction, t.missing.notSetUp)
        : showPrivately(interaction, leaderboardPanel(this.kit, t, board));
    }
    if (page !== 'home' && page !== 'wardrobe' && page !== 'quests') return;

    const now = Date.now();
    const result = await this.overview.execute(interaction.guildId, interaction.user.id, now);
    if (result.kind === 'found') return showPrivately(interaction, PANELS[page](this.kit, t, result, now));
    if (result.kind === 'noPet' && result.guild.mode === 'personal') return showPrivately(interaction, adoptPanel(this.kit, t));
    await whisper(interaction, notFoundText(t, result));
  }
}
