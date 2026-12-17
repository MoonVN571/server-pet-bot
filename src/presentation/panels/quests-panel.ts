import { ButtonStyle } from 'discord.js';
import type { Overview } from '../../application/use-cases/get-overview.ts';
import { nextMidnight } from '../../domain/calendar.ts';
import { ALL_QUESTS_BONUS } from '../../domain/member.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, relative, type PanelKit, type View } from './kit.ts';

export function questsPanel(kit: PanelKit, t: Messages, { guild, member }: Overview, now: number, note?: string): View {
  const quests = member.questsOf(now, guild);
  const lines = quests.map((quest) => {
    const text = `${t.quests.names[quest.id]} · ${quest.progress}/${quest.goal} · ${kit.coins(quest.reward)}`;
    return quest.claimed ? `✓ ~~${text}~~` : quest.done ? `**${text}**` : text;
  });
  const container = kit.container(ACCENT.gold, `## ${kit.icon('quests')} ${t.quests.title}`, kit.coins(member.coins), note && `\n${note}`)
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text([...lines, `-# ${t.quests.bonus(kit.coins(ALL_QUESTS_BONUS))}`].join('\n')))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`${t.quests.streak(member.streakAt(now))}\n-# ${t.quests.resets(relative(nextMidnight(now)))}`))
    .addActionRowComponents(kit.buttons(
      kit.button('quests:checkin', t.buttons.checkIn, 'xp', ButtonStyle.Success, member.hasCheckedIn(now)),
      kit.button('quests:claim', t.buttons.claim, 'lostCoin', ButtonStyle.Primary, !quests.some((quest) => quest.done && !quest.claimed)),
    ));
  return { components: [container], files: [] };
}
