import { ButtonStyle, userMention } from 'discord.js';
import type { CoupleHousehold } from '../../application/households.ts';
import { PLAY_REWARDS } from '../../application/use-cases/play-together.ts';
import { GAME_WINDOW, TOYS, type Toy } from '../../domain/bond.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, relative, type PanelKit, type View } from './kit.ts';

export type PlayEnd = { picks: Readonly<Record<string, Toy>>; guessed: boolean; level: number | null };

/** Public, so both see who picked; the picks themselves stay hidden until both are in. */
export function playPanel(kit: PanelKit, t: Messages, home: CoupleHousehold, now: number, end?: PlayEnd): View {
  const { couple, pet } = home;
  const game = couple.bond.gameAt(now);
  const header = [`## ${kit.icon('rattanBall')} ${t.play.title}`, t.play.invite(userMention(couple.members[0]), userMention(couple.members[1]), petName(pet))];
  if (end) {
    const reward = PLAY_REWARDS[end.guessed ? 'guessed' : 'missed'];
    const result = [
      ...couple.members.map((id) => `${kit.icon(end.picks[id]!)} ${t.play.choice(userMention(id), t.play.toys[end.picks[id]!])}`),
      `\n${(end.guessed ? t.play.guessed : t.play.missed)(`+${kit.coins(reward.coins)} · +${reward.effect.xp} XP`)}`,
      end.level !== null ? `${kit.icon('heart')} ${t.bond.levelUp(t.bond.levels[end.level]!)}` : '',
    ];
    return { components: [kit.container(end.guessed ? ACCENT.gold : ACCENT.stone, header[0], result.filter(Boolean).join('\n'))], files: [] };
  }
  const status = couple.members.map((id) => (game?.picks[id] ? t.play.picked : t.play.thinking)(userMention(id)));
  const container = kit.container(ACCENT.gold, ...header, t.play.hint, '', status.join('\n'), game ? `-# ${t.play.ends(relative(game.startedAt + GAME_WINDOW))}` : '')
    .addActionRowComponents(kit.buttons(...TOYS.map((toy) => kit.button(`play:pick:${couple.id}:${toy}`, t.play.toys[toy], toy, ButtonStyle.Primary, !game))));
  return { components: [container], files: [] };
}
