import { ButtonStyle } from 'discord.js';
import type { Household } from '../../application/households.ts';
import type { Allowance } from '../../application/use-cases/roll-dice.ts';
import { BETS, FACES, type Bet, type Face } from '../../domain/dice.ts';
import type { Messages } from '../i18n/index.ts';
import type { IconId } from '../art/icons.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, type PanelKit, type View } from './kit.ts';

export const FACE_ICONS: Record<Face, IconId> = { deer: 'deer', gourd: 'gourd', rooster: 'rooster', fish: 'carp', crab: 'crab', shrimp: 'shrimp' };

export interface Throw {
  user: string;
  face: Face;
  bet: Bet;
  roll: readonly Face[];
  change: number;
}

/** Private: the bet is chosen first, then a picture rolls the dice. */
export function dicePanel(kit: PanelKit, t: Messages, home: Household, left: Allowance, bet: Bet = BETS[0], last?: Throw, note?: string): View {
  const id = encodeRef(home.ref);
  const result = last && [
    t.dice.rolled(last.user, kit.coins(last.bet), t.dice.faces[last.face], last.roll.map((face) => kit.icon(FACE_ICONS[face])).join(' ')),
    last.change > 0 ? `**${t.dice.won(kit.coins(last.change))}**` : t.dice.lost(kit.coins(-last.change)),
  ].join('\n');
  const faceRow = (faces: readonly Face[]) => kit.buttons(...faces.map((face) =>
    kit.button(`dice:roll:${id}:${face}:${bet}`, t.dice.faces[face], FACE_ICONS[face], ButtonStyle.Primary, left.rolls === 0 || home.coins < bet || (left.loss !== null && bet > left.loss))));
  const container = kit.container(ACCENT.red, `## ${kit.icon('crab')} ${t.dice.title}`, t.dice.rules,
    left.loss !== null ? `-# ${t.dice.shared} ${t.dice.lossLeft(kit.coins(left.loss))}` : '', result ? `\n${result}` : '', note ? `\n${note}` : '',
    `\n${t.dice.status(kit.coins(home.coins), left.rolls)}`)
    .addActionRowComponents(kit.buttons(...BETS.map((amount) =>
      kit.button(`dice:bet:${id}:${amount}`, String(amount), 'lostCoin', amount === bet ? ButtonStyle.Success : ButtonStyle.Secondary))))
    .addActionRowComponents(faceRow(FACES.slice(0, 3)))
    .addActionRowComponents(faceRow(FACES.slice(3)));
  return { components: [container], files: [] };
}
