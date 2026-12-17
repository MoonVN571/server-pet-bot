import { userMention } from 'discord.js';
import type { Leaderboard } from '../../application/use-cases/get-leaderboard.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

export function leaderboardPanel(kit: PanelKit, t: Messages, board: Exclude<Leaderboard, { kind: 'notSetUp' }>): View {
  const medals = [kit.icon('first'), kit.icon('second'), kit.icon('third')];
  const rows = board.kind === 'caretakers'
    ? board.members.map(({ userId, xp }) => `${userMention(userId)} · ${xp} XP`)
    : board.pets.map((pet) => `${kit.icon(pet.stage.id)} **${petName(pet)}** (${userMention(pet.ownerId!)}) · ${pet.xp} XP`);
  const title = board.kind === 'caretakers' ? t.leaderboard.caretakers : t.leaderboard.pets;
  const lines = rows.map((row, i) => `${medals[i] ?? `**${i + 1}.**`} ${row}`);
  return { components: [kit.container(ACCENT.gold, `## ${title}`, lines.join('\n') || t.leaderboard.empty)], files: [] };
}
