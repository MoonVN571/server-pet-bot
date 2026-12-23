import { luckyMoneyDayAt, tetDayAt } from '../../domain/season.ts';
import { ButtonStyle, userMention } from 'discord.js';
import { CoupleHousehold, type Household, type HomeRef } from '../../application/households.ts';
import type { Couple } from '../../domain/couple.ts';
import type { Pet, PetState } from '../../domain/pet.ts';
import { stageAfter } from '../../domain/stage.ts';
import type { Reaction } from '../art/pet-card.ts';
import type { Messages } from '../i18n/index.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, petName, relative, type PanelKit, type View } from './kit.ts';

const STATE_ACCENT: Record<PetState, number> = {
  normal: ACCENT.leaf, hungry: ACCENT.gold, sulking: ACCENT.red, asleep: ACCENT.stone, ranAway: ACCENT.stone,
};

/** What the panel shows. Built from a household, or from less when nobody in particular is looking. */
export interface PetOnShow {
  pet: Pet;
  ref: HomeRef;
  coaxersNeeded: number;
  couple?: Couple;
}

export const onShow = (home: Household): PetOnShow =>
  ({ pet: home.pet, ref: home.ref, coaxersNeeded: home.coaxersNeeded, ...(home instanceof CoupleHousehold ? { couple: home.couple } : {}) });

/** Floors so numbers agree with the mood thresholds, but never shows 0 before the pet runs away. */
const points = (value: number) => (value > 0 ? Math.max(1, Math.floor(value)) : 0);

/** The main panel, public. The pet must already be up to date. */
export function petPanel(kit: PanelKit, t: Messages, { pet, ref, coaxersNeeded, couple }: PetOnShow, now: number, note?: string, reaction?: Reaction): View {
  const { state, stage } = pet;
  const stages = t.stages[pet.species];
  const next = stageAfter(pet.xp);
  const mood = t.states[state];
  const id = encodeRef(ref);
  const journey = couple?.journey;
  const away = journey?.isAway(now) ? journey.trip : null;
  const { file, gallery } = kit.animation(pet, now, `${pet.name}: ${mood.label}`, reaction, away);

  const keepers = couple
    ? `${kit.icon('heart')} ${couple.members.map(userMention).join(' & ')} · ${t.relations[couple.relation]}`
    : `${kit.icon('gate')} ${t.card.server}`;
  const tetDay = tetDayAt(now);
  const facts = [
    `${kit.icon(state)} **${mood.label}** · ${stages[stage.id]}`,
    `${kit.icon('bowl')} ${t.card.fullness} ${points(pet.fullness)}/100 · ${kit.icon('heart')} ${t.card.happiness} ${points(pet.happiness)}/100`,
    `${kit.icon('xp')} ${next ? t.card.xpToNext(pet.xp, next.xp - pet.xp, stages[next.id]) : t.card.xpMax(pet.xp)}`,
    couple ? `${kit.icon('streak')} ${t.bond.short(couple.bond.streakAt(now), t.bond.levels[couple.bond.level]!)}` : '',
    away ? `${kit.icon('trip')} ${t.trip.away(t.places[away.place], relative(journey!.returnsAt!))}` : '',
    journey?.isWaiting(now) ? `${kit.icon('trip')} ${t.trip.openIt}` : '',
    tetDay === null ? '' : tetDay < 0 ? `${kit.icon('redEnvelope')} ${t.tet.soon(-tetDay)}` : `${kit.icon('redEnvelope')} ${t.tet.greeting}`,
    pet.ranAway ? `${kit.icon('heart')} ${t.card.coaxers(pet.coaxers.length, coaxersNeeded)}` : '',
  ];
  const care = pet.ranAway
    ? [kit.button(`coax:${id}`, t.buttons.coax, 'heart', ButtonStyle.Primary)]
    : [
        kit.button(`care:feed:${id}`, t.buttons.feed, 'bowl', ButtonStyle.Success),
        kit.button(`care:stroke:${id}`, t.buttons.stroke, 'hand', ButtonStyle.Primary),
        ...(couple ? [kit.button(`play:open:${id}`, t.buttons.play, 'rattanBall', ButtonStyle.Primary)] : []),
        kit.button(`open:dice:${id}`, t.buttons.dice, 'crab'),
        ...(luckyMoneyDayAt(now) ? [kit.button(`tet:envelope:${id}`, t.buttons.luckyMoney, 'redEnvelope', ButtonStyle.Danger)] : []),
      ];
  const fifth = couple
    ? kit.button(`open:activity:${id}`, t.buttons.activity, 'asleep')
    : kit.button(`open:top:${id}`, t.buttons.top, 'first');

  const container = kit.container(STATE_ACCENT[state], `## ${kit.icon(pet.species)} ${petName(pet)}`, keepers, away ? t.trip.awayLine : mood.line, note && `\n${note}`)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(facts.filter(Boolean).join('\n')))
    .addActionRowComponents(kit.buttons(...care))
    .addSeparatorComponents(kit.line())
    .addActionRowComponents(kit.buttons(
      kit.button(`open:home:${id}`, t.buttons.home, 'gate'),
      kit.button(`open:wardrobe:${id}`, t.buttons.wardrobe, 'wardrobe'),
      kit.button(`open:quests:${id}`, t.buttons.quests, 'quests'),
      fifth,
      kit.button(`rename:${id}`, t.buttons.rename, 'rename'),
    ));
  if (journey) {
    container.addActionRowComponents(kit.buttons(
      journey.isWaiting(now)
        ? kit.button(`trip:open:${id}`, t.trip.welcome, 'heart', ButtonStyle.Success)
        : kit.button(`open:trip:${id}`, t.buttons.trip, 'trip', ButtonStyle.Primary),
      kit.button(`open:album:${id}`, t.buttons.album, 'album'),
    ));
  }
  return { components: [container], files: [file] };
}

export const evolutionText = (kit: PanelKit, t: Messages, pet: Pet) =>
  `${kit.icon(pet.species)} ${t.care.evolved(petName(pet), t.stages[pet.species][pet.stage.id])}`;
