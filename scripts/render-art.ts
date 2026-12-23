// Regenerates everything in assets/ from the drawing code. Run with `npm run art`.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { PLACE_IDS, PLACES, souvenirsOf, SOUVENIR_IDS } from '../src/domain/places.ts';
import { SPECIES } from '../src/domain/species.ts';
import { ITEMS } from '../src/domain/wardrobe.ts';
import { ICON_IDS, renderAvatar, renderIcon } from '../src/presentation/art/icons.ts';
import { renderGrowthChart, renderLineup, renderPetCard, renderAlbum, renderCollection, renderGarden, renderPetGif, renderPhoto, type PhotoData, renderWardrobeChart, type CardData } from '../src/presentation/art/pet-card.ts';

rmSync('assets', { recursive: true, force: true });
mkdirSync('assets/emojis', { recursive: true });
for (const id of ICON_IDS) writeFileSync(`assets/emojis/${id}.png`, renderIcon(id));
writeFileSync('assets/avatar.png', renderAvatar());
writeFileSync('assets/species-preview.png', renderGrowthChart());
writeFileSync('assets/lineup-preview.png', renderLineup());

// Contact sheets to review the whole set at once.
const cell = 150;
const sheet = createCanvas(cell * 8, cell * Math.ceil(ICON_IDS.length / 8) + 60);
const ctx = sheet.getContext('2d');
ctx.fillStyle = '#313338';
ctx.fillRect(0, 0, sheet.width, sheet.height);
for (const [i, id] of ICON_IDS.entries()) {
  const image = await loadImage(renderIcon(id));
  ctx.drawImage(image, (i % 8) * cell + 11, Math.floor(i / 8) * cell + 11);
  ctx.drawImage(await loadImage(renderIcon(id, 24)), 14 + i * 36, sheet.height - 44);
}
writeFileSync('assets/emojis-preview.png', sheet.toBuffer('image/png'));

const levels = (level: number) => ({ roof: level, pillars: level, yard: level, lanterns: level, bowl: level });
const cards: CardData[] = [
  { species: 'dog', stage: 'egg', state: 'normal', night: false, fullness: 80, happiness: 80, progress: 0.1, home: levels(0), outfit: {} },
  { species: 'cat', stage: 'baby', state: 'hungry', night: false, fullness: 18, happiness: 60, progress: 0.4, home: levels(1), outfit: { head: 'conicalHat' } },
  { species: 'buffalo', stage: 'teen', state: 'sulking', night: false, fullness: 70, happiness: 15, progress: 0.7, home: { ...levels(1), lanterns: 0 }, outfit: { neck: 'checkScarf' } },
  { species: 'carp', stage: 'adult', state: 'asleep', night: true, fullness: 64, happiness: 72, progress: 0.3, home: levels(2), outfit: { neck: 'bowTie' } },
  { species: 'rooster', stage: 'legend', state: 'normal', night: false, fullness: 95, happiness: 100, progress: 1, home: levels(3), outfit: { body: 'brocadeVest', eyes: 'sunglasses', head: 'lotusCrown' } },
  { species: 'rooster', stage: 'egg', state: 'normal', night: false, fullness: 60, happiness: 90, progress: 0.8, home: { ...levels(2), yard: 3 }, outfit: { eyes: 'sunglasses', head: 'conicalHat' } },
  { species: 'carp', stage: 'legend', state: 'normal', night: true, fullness: 88, happiness: 90, progress: 1, home: levels(3), outfit: {} },
  { species: 'dog', stage: 'teen', state: 'ranAway', night: false, fullness: 0, happiness: 35, progress: 0.5, home: levels(2), outfit: {} },
];
const board = createCanvas(1600, 1440);
const boardCtx = board.getContext('2d');
for (const [i, card] of cards.entries()) boardCtx.drawImage(await loadImage(renderPetCard(card)), (i % 2) * 800, Math.floor(i / 2) * 360);
writeFileSync('assets/cards-preview.png', board.toBuffer('image/png'));

writeFileSync('assets/wardrobe-preview.png', renderWardrobeChart());
const resting = (['dog', 'cat', 'carp', 'buffalo', 'rooster', 'cat', 'dog'] as const).map((species, i) => ({
  species, stage: (['legend', 'adult', 'teen', 'adult', 'baby', 'egg', 'teen'] as const)[i]!, outfit: i === 1 ? { head: 'lotusCrown' } as const : {},
}));
writeFileSync('assets/garden-preview.png', renderGarden(resting));

// Animated samples
writeFileSync('assets/pet-calm.gif', renderPetGif(cards[0]!));
writeFileSync('assets/pet-asleep.gif', renderPetGif(cards[3]!));
writeFileSync('assets/pet-stroke.gif', renderPetGif({ ...cards[1]!, state: 'normal', fullness: 70 }, 'stroke'));
writeFileSync('assets/pet-feed.gif', renderPetGif({ ...cards[6]!, night: false }, 'feed'));
writeFileSync('assets/pet-dressed.gif', renderPetGif({
  ...cards[4]!, species: 'cat', stage: 'adult', outfit: { head: 'royalCrown', eyes: 'heartGlasses', neck: 'pearlNecklace', back: 'wings', held: 'milkTea', aura: 'blossoms' },
}));
writeFileSync('assets/pet-tet.png', renderPetCard({
  ...cards[4]!, species: 'dog', stage: 'adult', tet: true, outfit: { body: 'aoDai', held: 'redEnvelope' },
}));

// Trips
const visits: PhotoData[] = PLACE_IDS.map((place, i) => ({
  place, species: SPECIES[i % SPECIES.length]!, stage: (['adult', 'teen', 'legend', 'baby'] as const)[i % 4]!, outfit: { [ITEMS[PLACES[place].reward].slot]: PLACES[place].reward },
  gifts: souvenirsOf(place).slice(2),
}));
writeFileSync('assets/trip-photo.png', renderPhoto(visits[1]!));
writeFileSync('assets/album-preview.png', renderAlbum(visits.slice(0, 6)));
writeFileSync('assets/collection-preview.png', renderCollection(SOUVENIR_IDS.filter((_, i) => i < 6 || i % 3 === 0)));
writeFileSync('assets/pet-away.gif', renderPetGif({ ...cards[4]!, species: 'cat', stage: 'adult', state: 'normal', night: false, place: 'dongThap', outfit: { head: 'lotusLeaf' } }));
