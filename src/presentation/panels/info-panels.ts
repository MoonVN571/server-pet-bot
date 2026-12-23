import { ButtonStyle, userMention } from 'discord.js';
import type { Household } from '../../application/households.ts';
import type { Member } from '../../domain/member.ts';
import type { Messages } from '../i18n/index.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

export function leaderboardPanel(kit: PanelKit, t: Messages, members: readonly Member[]): View {
  const medals = [kit.icon('first'), kit.icon('second'), kit.icon('third')];
  const lines = members.map(({ userId, xp }, i) => `${medals[i] ?? `**${i + 1}.**`} ${userMention(userId)} · ${xp} XP`);
  const container = kit.container(ACCENT.gold, `## ${t.leaderboard.caretakers}`, lines.join('\n') || t.leaderboard.empty)
    .addActionRowComponents(kit.buttons(kit.button('open:couples:server', t.buttons.couples, 'heart')));
  return { components: [container], files: [] };
}

const SLASH: Record<keyof Messages['help']['commands'], string | null> = {
  pet: '/pet', invite: '/couple invite', couple: '/couple status', garden: '/couple garden', dice: null, trip: '/trip', album: '/album', feed: null, stroke: null, daily: '/daily',
  serverpet: '/server-pet', top: '/leaderboard', profile: '/profile', setup: '/setup',
};

export function helpPanel(kit: PanelKit, t: Messages, prefix: string, botId: string, readsMessages: boolean): View {
  const lines = (Object.keys(SLASH) as (keyof typeof SLASH)[]).map((name) =>
    `${SLASH[name] ? `\`${SLASH[name]}\` · ` : ''}\`${prefix}${name}\` · ${t.help.commands[name]}`);
  return {
    components: [kit.container(ACCENT.leaf, `## ${t.help.title}`, t.help.intro)
      .addTextDisplayComponents(kit.text(lines.join('\n')))
      .addSeparatorComponents(kit.line())
      .addTextDisplayComponents(kit.text([t.help.prefix(prefix, userMention(botId)), readsMessages ? '' : `-# ${t.setup.noContent}`].filter(Boolean).join('\n')))
      .addActionRowComponents(kit.buttons(
        kit.button('open:couple:server', t.buttons.couple, 'heart', ButtonStyle.Primary),
        kit.button('prefix:change', t.setup.changePrefix, 'rename'),
      ))],
    files: [],
  };
}

/** Only ever sent to the bot's developers. */
export function devPanel(kit: PanelKit, t: Messages, home: Household, prefix: string, note?: string): View {
  const id = encodeRef(home.ref);
  const { pet } = home;
  return {
    components: [kit.container(
      ACCENT.stone, `## ${t.dev.title}`, t.dev.target(petName(pet)),
      `${kit.coins(home.coins)} · ${pet.xp} XP · ${Math.round(pet.fullness)}/${Math.round(pet.happiness)}`, note && `\n${note}`,
    )
      .addActionRowComponents(kit.buttons(
        ...[100, 1_000, 10_000].map((amount) => kit.button(`dev:coins:${id}:${amount}`, `+${amount}`, 'lostCoin', ButtonStyle.Success)),
      ))
      .addActionRowComponents(kit.buttons(
        ...[100, 500, 2_000, 10_000].map((amount) => kit.button(`dev:xp:${id}:${amount}`, `+${amount} XP`, 'xp', ButtonStyle.Primary)),
      ))
      .addActionRowComponents(kit.buttons(
        kit.button(`dev:items:${id}`, t.dev.items, 'wardrobe'),
        kit.button(`dev:gate:${id}`, t.dev.gate, 'gate'),
        kit.button(`dev:fill:${id}`, t.dev.fill, 'bowl'),
        kit.button(`dev:starve:${id}`, t.dev.starve, 'ranAway'),
        kit.button(`dev:cooldowns:${id}`, t.dev.cooldowns, null),
      ))
      .addActionRowComponents(kit.buttons(
        kit.button(`dev:event:${id}`, t.dev.event, 'foodTruck'),
        ...(id === 'server' ? [] : [
          kit.button(`dev:streak:${id}:6`, '+6', 'streak'),
          kit.button(`dev:closeness:${id}:100`, '+100', 'heart'),
          kit.button(`dev:trip:${id}`, t.dev.tripHome, 'trip'),
          kit.button(`dev:souvenirs:${id}`, t.dev.souvenirs, 'album'),
        ]),
      ))
      .addTextDisplayComponents(kit.text(`-# ${t.dev.usage(prefix).replace('\n', '\n-# ')}`))],
    files: [],
  };
}
