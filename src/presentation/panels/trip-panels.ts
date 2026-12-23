import { ButtonStyle, userMention } from 'discord.js';
import type { CoupleHousehold } from '../../application/households.ts';
import { FULLNESS_TO_LEAVE, TRIP_HOURS, TRIPS, type Homecoming, type TripHours, type TripRefusal } from '../../domain/journey.ts';
import { PLACE_IDS, PLACES, souvenirsOf, type PlaceId } from '../../domain/places.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, relative, type PanelKit, type View } from './kit.ts';

export interface TripPlan {
  place?: PlaceId | undefined;
  hours?: TripHours | undefined;
  note?: string | undefined;
}

/** Private: where to and for how long. The picture shows the pet there already. */
export function planPanel(kit: PanelKit, t: Messages, home: CoupleHousehold, now: number, { place = 'dongThap', hours = 4, note }: TripPlan = {}): View {
  const { couple, pet } = home;
  const { journey, bond } = couple;
  const refusal = journey.refusalFor(pet, place, hours, bond.level, now);
  const { price } = TRIPS[hours];
  const left = journey.leftToday(now);
  const { file, gallery } = kit.image({
    kind: 'photo', photo: { place, species: pet.species, stage: pet.stage.id, outfit: { ...pet.outfit }, gifts: [] },
  }, t.places[place]);
  const found = (id: PlaceId) => t.trip.found(souvenirsOf(id).filter((souvenir) => journey.has(souvenir)).length);

  const container = kit.container(ACCENT.leaf, `## ${kit.icon('trip')} ${t.trip.title}`, t.trip.intro(petName(pet)), note && `\n${note}`)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text([
      `**${t.places[place]}** · ${found(place)}`,
      t.trip.brings(TRIPS[hours].gifts, TRIPS[hours].rare * 100, TRIPS[hours].effect.xp),
      `${kit.coins(couple.coins)} · ${t.trip.left(left.trips, left.long)}`,
      refusal ? `\n${reasonText(t, refusal, place)}` : '',
    ].filter(Boolean).join('\n')))
    .addActionRowComponents(kit.menu(`trip:place:${couple.id}:${hours}`, t.trip.pickPlace, PLACE_IDS.map((id) => ({
      value: id, label: t.places[id], icon: souvenirsOf(id)[0]!, selected: id === place,
      description: bond.level < PLACES[id].level ? t.trip.opensAt(t.bond.levels[PLACES[id].level]!) : found(id),
    }))))
    .addActionRowComponents(kit.buttons(...TRIP_HOURS.map((length) => kit.button(
      `trip:plan:${couple.id}:${place}:${length}`, t.trip.length(length, TRIPS[length].price), null, length === hours ? ButtonStyle.Primary : ButtonStyle.Secondary,
    ))))
    .addActionRowComponents(kit.buttons(
      kit.button(`trip:go:${couple.id}:${place}:${hours}`, t.trip.go, 'trip', ButtonStyle.Success, refusal !== null || couple.coins < price),
      kit.button(`open:album:${couple.id}`, t.buttons.album, 'album'),
    ));
  return { components: [container], files: [file] };
}

export function reasonText(t: Messages, reason: TripRefusal | 'noCoins', place: PlaceId): string {
  if (reason === 'locked') return t.trip.locked(t.bond.levels[PLACES[place].level]!);
  if (reason === 'tooHungry') return t.trip.tooHungry(FULLNESS_TO_LEAVE);
  return t.trip.refused[reason];
}

/** Public: the pet is on its way or already back, for whoever finds this message. */
export function tripPanel(kit: PanelKit, t: Messages, { couple, pet }: CoupleHousehold, now: number): View {
  const { journey } = couple;
  const trip = journey.trip!;
  const away = journey.isAway(now);
  const { file, gallery } = kit.image({
    kind: 'photo', photo: { place: trip.place, species: trip.species, stage: trip.stage, outfit: { ...trip.outfit }, gifts: [] },
  }, t.places[trip.place]);
  const waiting = couple.members.filter((id) => !trip.packedBy.includes(id));
  const container = kit.container(
    ACCENT.leaf, `## ${kit.icon('trip')} ${away ? t.trip.leftFor(petName(pet), t.places[trip.place]) : t.trip.isBack(petName(pet))}`,
    away ? t.trip.backAt(relative(journey.returnsAt!)) : t.trip.openIt,
  )
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(waiting.length ? t.trip.packedBy(trip.packedBy.map(userMention).join(' & ')) : t.trip.packedByBoth))
    .addActionRowComponents(kit.buttons(
      kit.button(`trip:pack:${couple.id}`, t.trip.pack, 'gift', ButtonStyle.Primary, !away || waiting.length === 0),
      kit.button(`trip:open:${couple.id}`, t.trip.welcome, 'heart', ButtonStyle.Success),
    ));
  return { components: [container], files: [file] };
}

/** Public: the photo and what was in the bag. */
export function homecomingPanel(kit: PanelKit, t: Messages, { couple, pet }: CoupleHousehold, { trip, gifts, reward, effect }: Homecoming): View {
  const { file, gallery } = kit.image({
    kind: 'photo',
    photo: { place: trip.place, species: trip.species, stage: trip.stage, outfit: { ...trip.outfit }, gifts: gifts.map(({ souvenir }) => souvenir) },
  }, t.places[trip.place]);
  const container = kit.container(ACCENT.gold, `## ${kit.icon('trip')} ${t.trip.home(petName(pet), t.places[trip.place])}`)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text([
      ...gifts.map(({ souvenir, coins }) =>
        `${kit.icon(souvenir)} **${t.souvenirs[souvenir]}**${souvenir === PLACES[trip.place].rare ? ` · ${t.trip.rare}` : ''} · ${coins ? t.trip.duplicate(kit.coins(coins)) : t.trip.isNew}`),
      `+${effect.xp} XP · +${effect.happiness} ${t.card.happiness}`,
      reward ? `\n${kit.icon(reward)} ${t.trip.setDone(t.places[trip.place], t.wardrobe.items[reward])}` : '',
    ].filter(Boolean).join('\n')))
    .addActionRowComponents(kit.buttons(
      kit.button(`open:album:${couple.id}`, t.buttons.album, 'album', ButtonStyle.Primary),
      kit.button(`open:trip:${couple.id}`, t.trip.again, 'trip'),
    ));
  return { components: [container], files: [file] };
}
