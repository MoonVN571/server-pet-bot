import { ButtonStyle, userMention } from 'discord.js';
import type { Guild } from '../../domain/guild.ts';
import type { Pet, PetState } from '../../domain/pet.ts';
import { stageAfter } from '../../domain/stage.ts';
import { messagesIn } from '../i18n/index.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

const STATE_ACCENT: Record<PetState, number> = {
  normal: ACCENT.leaf, hungry: ACCENT.gold, sulking: ACCENT.red, asleep: ACCENT.stone, ranAway: ACCENT.stone,
};

/** Floors so numbers agree with the mood thresholds, but never shows 0 before the pet runs away. */
const points = (value: number) => (value > 0 ? Math.max(1, Math.floor(value)) : 0);

/** The main panel, public. `pet` must already be up to date. */
export function petPanel(kit: PanelKit, guild: Guild, pet: Pet, now: number, note?: string): View {
  const t = messagesIn(guild.language);
  const { state, stage } = pet;
  const next = stageAfter(pet.xp);
  const mood = t.states[state];
  const target = pet.ownerId ?? 'shared';
  const { file, gallery } = kit.picture(pet, now, `${pet.name}: ${mood.label}`);

  const facts = [
    `${kit.icon(state)} **${mood.label}** · ${t.stages[stage.id]}${pet.ownerId ? ` · ${t.card.owner}: ${userMention(pet.ownerId)}` : ''}`,
    `${kit.icon('bowl')} ${t.card.fullness} ${points(pet.fullness)}/100 · ${kit.icon('heart')} ${t.card.happiness} ${points(pet.happiness)}/100`,
    `${kit.icon('xp')} ${next ? t.card.xpToNext(pet.xp, next.xp - pet.xp, t.stages[next.id]) : t.card.xpMax(pet.xp)}`,
    pet.ranAway ? `${kit.icon('heart')} ${t.card.coaxers(pet.coaxers.length, guild.coaxersNeeded)}` : '',
  ];
  const care = pet.ranAway
    ? [kit.button(`coax:${target}`, t.buttons.coax, 'heart', ButtonStyle.Primary)]
    : [
        kit.button(`care:feed:${target}`, t.buttons.feed, 'bowl', ButtonStyle.Success),
        kit.button(`care:stroke:${target}`, t.buttons.stroke, 'hand', ButtonStyle.Primary),
      ];

  const container = kit.container(STATE_ACCENT[state], `## ${kit.icon(stage.id)} ${petName(pet)}`, mood.line, note && `\n${note}`)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(facts.filter(Boolean).join('\n')))
    .addActionRowComponents(kit.buttons(...care))
    .addSeparatorComponents(kit.line())
    .addActionRowComponents(kit.buttons(
      kit.button('open:home', t.buttons.home, 'gate'),
      kit.button('open:wardrobe', t.buttons.wardrobe, 'wardrobe'),
      kit.button('open:quests', t.buttons.quests, 'quests'),
      kit.button('open:top', t.buttons.top, 'first'),
      kit.button('name:rename', t.buttons.rename, 'rename'),
    ));
  return { components: [container], files: [file] };
}

export function evolutionText(kit: PanelKit, guild: Guild, pet: Pet): string {
  const t = messagesIn(guild.language);
  const owner = pet.ownerId ? ` ${userMention(pet.ownerId)}` : '';
  return `${kit.icon(pet.stage.id)} ${t.care.evolved(petName(pet), t.stages[pet.stage.id])}${owner}`;
}
