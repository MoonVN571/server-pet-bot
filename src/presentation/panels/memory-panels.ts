import { time, TimestampStyles, userMention } from 'discord.js';
import type { Ranking, Remembered } from '../../application/use-cases/remember-couples.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

const day = (at: number) => time(Math.floor(at / 1000), TimestampStyles.ShortDate);

/** Private: the pets of couples this person was in. */
export function gardenPanel(kit: PanelKit, t: Messages, userId: string, garden: readonly Remembered[]): View {
  if (!garden.length) return { components: [kit.container(ACCENT.leaf, `## ${t.garden.title}`, t.garden.empty)], files: [] };
  const { file, gallery } = kit.image({
    kind: 'garden', pets: garden.map(({ pet }) => ({ species: pet.species, stage: pet.stage.id, outfit: { ...pet.outfit } })),
  }, t.garden.title);
  const lines = garden.map(({ couple, pet }) => `${kit.icon(pet.species)} ${t.garden.entry(
    petName(pet), t.stages[pet.species][pet.stage.id], userMention(couple.partnerOf(userId)),
    day(couple.bond.since), day(couple.endedAt ?? couple.createdAt),
  )}`);
  const container = kit.container(ACCENT.leaf, `## ${t.garden.title}`, t.garden.intro)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(lines.join('\n')));
  const albums = garden.filter(({ couple }) => couple.journey.total > 0);
  if (albums.length) {
    container.addActionRowComponents(kit.menu('album:of:any', t.album.of, albums.map(({ couple, pet }) => ({ value: couple.id, label: pet.name, icon: pet.species }))));
  }
  return { components: [container], files: [file] };
}

/** No names at all: the list spans every server, so it must not carry text or people from one server to another. */
export function rankingPanel(kit: PanelKit, t: Messages, { top, own }: Ranking): View {
  const medals = [kit.icon('first'), kit.icon('second'), kit.icon('third')];
  const lines = top.map(({ couple, pet }, i) =>
    `${medals[i] ?? `**${i + 1}.**`} ${kit.icon(pet.species)} ${t.ranking.entry(t.stages[pet.species][pet.stage.id], t.bond.levels[couple.bond.level]!, couple.bond.closeness, couple.bond.best)}`);
  const container = kit.container(ACCENT.red, `## ${kit.icon('heart')} ${t.ranking.title}`, `-# ${t.ranking.intro}`, lines.join('\n') || t.ranking.empty,
    own ? `\n${t.ranking.own(own.place)}` : '')
    .addActionRowComponents(kit.buttons(kit.button('open:top:server', t.buttons.caretakers, 'first')));
  return { components: [container], files: [] };
}
