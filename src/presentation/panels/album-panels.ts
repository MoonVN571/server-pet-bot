import { ButtonStyle, time, TimestampStyles } from 'discord.js';
import type { AlbumPage } from '../../application/use-cases/browse-album.ts';
import type { Couple } from '../../domain/couple.ts';
import type { Photo } from '../../domain/photo.ts';
import { PLACE_IDS, PLACES, souvenirsOf, SOUVENIR_IDS } from '../../domain/places.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

const day = (at: number) => time(Math.floor(at / 1000), TimestampStyles.ShortDate);
const pictureOf = ({ place, species, stage, outfit, gifts }: Photo) => ({ place, species, stage, outfit: { ...outfit }, gifts: [...gifts] });

/** Private: six photos a page. */
export function albumPanel(kit: PanelKit, t: Messages, { couple, photos, page, pages, total }: AlbumPage): View {
  const head = `## ${kit.icon('album')} ${t.album.title}`;
  const collection = kit.button(`album:set:${couple.id}`, t.album.collection, 'gift');
  if (!photos.length) {
    return { components: [kit.container(ACCENT.leaf, head, t.album.empty).addActionRowComponents(kit.buttons(collection))], files: [] };
  }
  const { file, gallery } = kit.image({ kind: 'album', photos: photos.map(pictureOf) }, t.album.title);
  const container = kit.container(ACCENT.leaf, head, `-# ${t.album.count(total, page + 1, pages)}`)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(photos.map((photo, i) => `${i + 1}. ${t.album.entry(t.places[photo.place], day(photo.takenAt), petName(photo))}`).join('\n')))
    .addActionRowComponents(kit.menu(`album:look:${couple.id}:${page}`, t.album.look, photos.map((photo, i) => ({
      value: String(photo.number), label: `${i + 1}. ${t.places[photo.place]}`, icon: souvenirsOf(photo.place)[0]!,
    }))))
    .addActionRowComponents(kit.buttons(
      kit.button(`album:page:${couple.id}:${page - 1}`, t.album.newer, null, ButtonStyle.Secondary, page === 0),
      kit.button(`album:page:${couple.id}:${page + 1}`, t.album.older, null, ButtonStyle.Secondary, page >= pages - 1),
      collection,
    ));
  return { components: [container], files: [file] };
}

/** One photo. `shared` is the public version, without buttons that only its owners may press. */
export function photoPanel(kit: PanelKit, t: Messages, photo: Photo, { page = 0, shared }: { page?: number; shared?: string } = {}): View {
  const { file, gallery } = kit.image({ kind: 'photo', photo: pictureOf(photo) }, t.places[photo.place]);
  const container = kit.container(ACCENT.gold, `## ${t.places[photo.place]}`, shared)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text([
      t.album.entry(t.places[photo.place], day(photo.takenAt), petName(photo)),
      photo.gifts.map((gift) => `${kit.icon(gift)} ${t.souvenirs[gift]}`).join(' · '),
    ].join('\n')));
  if (!shared) {
    container.addActionRowComponents(kit.buttons(
      kit.button(`album:page:${photo.coupleId}:${page}`, t.album.back, 'album'),
      kit.button(`album:share:${photo.coupleId}:${photo.number}`, t.album.share, 'heart', ButtonStyle.Primary),
    ));
  }
  return { components: [container], files: [file] };
}

export function collectionPanel(kit: PanelKit, t: Messages, couple: Couple): View {
  const { journey } = couple;
  const owned = SOUVENIR_IDS.filter((souvenir) => journey.has(souvenir));
  const { file, gallery } = kit.image({ kind: 'collection', owned }, t.album.collection);
  const lines = PLACE_IDS.map((place) => {
    const { reward } = PLACES[place];
    const names = souvenirsOf(place).map((souvenir) => (journey.has(souvenir) ? t.souvenirs[souvenir] : '?')).join(', ');
    return `**${t.places[place]}** · ${names}\n-# ${kit.icon(reward)} ${journey.isComplete(place) ? t.album.earned(t.wardrobe.items[reward]) : t.album.reward(t.wardrobe.items[reward])}`;
  });
  const container = kit.container(ACCENT.copper, `## ${kit.icon('gift')} ${t.album.collection}`, t.album.owned(owned.length, SOUVENIR_IDS.length))
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(lines.join('\n')))
    .addActionRowComponents(kit.buttons(kit.button(`album:page:${couple.id}:0`, t.album.back, 'album')));
  return { components: [container], files: [file] };
}
