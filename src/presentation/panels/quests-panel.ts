import { ButtonStyle } from 'discord.js';
import type { Daily } from '../../application/use-cases/earn-daily.ts';
import { nextMidnight } from '../../domain/calendar.ts';
import { ALL_QUESTS_BONUS } from '../../domain/user.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, relative, type PanelKit, type View } from './kit.ts';

export function questsPanel(kit: PanelKit, t: Messages, { user, purse, kind }: Daily, now: number, note?: string): View {
  const quests = user.questsOf(now);
  const lines = quests.map((quest) => {
    const text = `${t.quests.names[quest.id]} · ${quest.progress}/${quest.goal} · ${kit.coins(quest.reward)}`;
    return quest.claimed ? `✓ ~~${text}~~` : quest.done ? `**${text}**` : text;
  });
  const container = kit.container(ACCENT.gold, `## ${kit.icon('quests')} ${t.quests.title}`, kit.coins(purse.coins), `-# ${t.quests.goesTo[kind]}`, note && `\n${note}`)
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text([...lines, `-# ${t.quests.bonus(kit.coins(ALL_QUESTS_BONUS))}`].join('\n')))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`${t.quests.streak(user.streakAt(now))}\n-# ${t.quests.resets(relative(nextMidnight(now)))}`))
    .addActionRowComponents(kit.buttons(
      kit.button('quests:checkin', t.buttons.checkIn, 'xp', ButtonStyle.Success, user.hasCheckedIn(now)),
      kit.button('quests:claim', t.buttons.claim, 'lostCoin', ButtonStyle.Primary, !quests.some((quest) => quest.done && !quest.claimed)),
    ));
  return { components: [container], files: [] };
}
