import { createCanvas, type Canvas } from '@napi-rs/canvas';
import type { PetState } from '../../domain/pet.ts';
import { PLACE_IDS, souvenirsOf, type PlaceId, type SouvenirId } from '../../domain/places.ts';
import { SPECIES, type Species } from '../../domain/species.ts';
import { STAGES, type StageId } from '../../domain/stage.ts';
import { ITEM_IDS, ITEMS, type Outfit } from '../../domain/wardrobe.ts';
import { at, box, COLORS as C, ellipse, grain, poly, shape, type Ctx } from './brush.ts';
import { drawCollarAndPaws, drawCreature, drawPaw } from './creature.ts';
import { encodeGif } from './gif.ts';
import { drawBowl, drawHome, type HomeLevels } from './home.ts';
import { drawAura } from './items.ts';
import { drawPlace } from './places.ts';
import { drawIcon, type IconId } from './icons.ts';

const WIDTH = 800;
const HEIGHT = 360;

export interface CardData {
  species: Species;
  stage: StageId;
  state: PetState;
  night: boolean;
  /** The new year season: a branch of mai blossoms. */
  tet?: boolean;
  fullness: number;
  happiness: number;
  /** Progress to the next stage, 0-1. */
  progress: number;
  home: HomeLevels;
  outfit: Readonly<Outfit>;
  /** Where the pet is on a trip, instead of at home. */
  place?: PlaceId;
}

/** What someone just did, shown as a small scene. */
export type Reaction = 'feed' | 'stroke';

const FRAMES = 8;
const FRAME_DELAY = 180;
/** Where the pet stands. */
const FEET = [211, 318] as const;
/** Animated cards are drawn smaller: Discord shows them at about this size, and every pixel counts eight times. */
const GIF_SCALE = 0.8;

/** A scene with the pet, its gate and three meters. It holds no text, so it needs no fonts and fits every language. */
export function renderPetCard(card: CardData): Buffer {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  drawScenery(ctx, card);
  drawActor(ctx, card, 0, (blink) => drawPet(ctx, card, blink));
  grain(ctx, 0, 0, WIDTH, HEIGHT);
  drawMeters(ctx, card); // after the grain, so it stays easy to read
  return canvas.toBuffer('image/png');
}

/** The same scene, alive: the pet breathes, blinks and reacts. Only what moves is drawn more than once. */
export function renderPetGif(card: CardData, reaction?: Reaction): Buffer {
  const [width, height] = [WIDTH * GIF_SCALE, HEIGHT * GIF_SCALE];
  const layer = (draw: (ctx: Ctx) => void) => {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.scale(GIF_SCALE, GIF_SCALE);
    draw(ctx);
    return canvas;
  };
  const behind = layer((ctx) => drawScenery(ctx, card));
  const front = layer((ctx) => { grain(ctx, 0, 0, WIDTH, HEIGHT); drawMeters(ctx, card); });
  // The pet has only two faces, so it is drawn twice and moved around, not drawn again for every moment.
  const faces = new Map<boolean, Canvas>();
  const faceOf = (blink: boolean) => {
    const face = faces.get(blink) ?? layer((ctx) => { ctx.translate(...FEET); drawPet(ctx, card, blink); });
    faces.set(blink, face);
    return face;
  };
  // One canvas for all moments: the background covers what was there before.
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const frames = Array.from({ length: FRAMES }, (_, tick) => {
    ctx.resetTransform();
    ctx.drawImage(behind, 0, 0);
    ctx.scale(GIF_SCALE, GIF_SCALE);
    drawActor(ctx, card, tick, (blink) => ctx.drawImage(faceOf(blink), -FEET[0], -FEET[1], WIDTH, HEIGHT), reaction);
    ctx.resetTransform();
    ctx.drawImage(front, 0, 0);
    return { data: ctx.getImageData(0, 0, width, height).data, delay: FRAME_DELAY };
  });
  return encodeGif(width, height, frames);
}

function drawScenery(ctx: Ctx, card: CardData): void {
  if (card.place) return drawPlace(ctx, card.place, card.night);
  drawHome(ctx, card.species, card.home, card.night);
  if (card.tet) drawMaiBranch(ctx);
  drawBowl(ctx, card.home.bowl, card.state !== 'hungry' && card.state !== 'ranAway', card.species);
}

function drawMaiBranch(ctx: Ctx): void {
  shape(ctx, (c) => { c.moveTo(-10, 26); c.bezierCurveTo(60, 20, 110, 52, 170, 44); c.moveTo(70, 30); c.quadraticCurveTo(96, 70, 120, 86); c.moveTo(120, 48); c.quadraticCurveTo(140, 20, 168, 12); }, { stroke: C.ink, width: 9 });
  shape(ctx, (c) => { c.moveTo(-10, 26); c.bezierCurveTo(60, 20, 110, 52, 170, 44); c.moveTo(70, 30); c.quadraticCurveTo(96, 70, 120, 86); c.moveTo(120, 48); c.quadraticCurveTo(140, 20, 168, 12); }, { stroke: C.copper, width: 4 });
  for (const [x, y, s] of [[22, 22, 1.2], [58, 30, 1], [96, 44, 1.3], [138, 44, 1], [172, 42, 1.1], [92, 62, 0.9], [122, 86, 1.1], [150, 22, 1], [170, 10, 0.8], [40, 12, 0.7]] as const) {
    at(ctx, x, y, s, () => {
      for (let p = 0; p < 5; p++) shape(ctx, ellipse(8 * Math.cos(p * 1.257 - 1.57), 8 * Math.sin(p * 1.257 - 1.57), 6.5), { fill: C.gold, width: 2.8 });
      shape(ctx, ellipse(0, 0, 3.8), { fill: C.red, stroke: null });
    });
  }
}

/** The pet at rest, standing on the origin. */
function drawPet(ctx: Ctx, card: CardData, blink: boolean): void {
  const mood = card.state === 'ranAway' ? 'normal' : card.state;
  at(ctx, 0, -104, 1.74, () => drawCreature(ctx, card.species, card.stage, mood, card.outfit, blink));
}

/** Everything that can move, at a moment from 0 to 7. Moment 0 is the still picture. */
function drawActor(ctx: Ctx, card: CardData, tick: number, pet: (blink: boolean) => void, reaction?: Reaction): void {
  const { state } = card;
  const wave = Math.sin((tick / FRAMES) * Math.PI * 2);
  if (state === 'ranAway') return drawAbsence(ctx, tick);

  const hop = reaction ? Math.abs(Math.sin((tick / FRAMES) * Math.PI * 4)) * 9 : 0;
  const shiver = state === 'hungry' && !reaction ? (tick % 2) * 2.5 : 0;
  const breath = wave * (state === 'asleep' ? 0.028 : 0.016);
  // A soft shadow on the ground, smaller while the pet hops.
  shape(ctx, ellipse(214, 320, 92 - hop * 2, 13 - hop * 0.4), { fill: 'rgba(42,27,24,.22)', stroke: null });
  ctx.save();
  // Breathing grows upwards from the ground.
  ctx.translate(FEET[0] + shiver, FEET[1] - hop);
  ctx.scale(1 - breath / 2, 1 + breath);
  pet(reaction ? tick % 4 !== 3 : tick === 5);
  ctx.restore();
  at(ctx, 211, 214, 1.5, () => drawAura(ctx, card.outfit, tick, FRAMES));

  if (reaction) return drawReaction(ctx, reaction, tick);
  if (state === 'sulking') drawIcon(ctx, 'suddenRain', 436 + wave * 5, 46, 66);
  if (state === 'asleep') {
    for (const [x, y, s] of [[424, 232, 10], [446, 200, 14]] as const) {
      at(ctx, x + wave * 4, y - ((tick + 4) % FRAMES - 4) * 2.2, 1, () =>
        shape(ctx, poly([[-s, -s], [s, -s], [-s, s], [s, s]], false), { width: 5.5 }));
    }
  }
}

/** Hearts rise while a hand strokes the head or a bowl is served. */
function drawReaction(ctx: Ctx, reaction: Reaction, tick: number): void {
  const swing = Math.sin((tick / FRAMES) * Math.PI * 2);
  if (reaction === 'stroke') drawIcon(ctx, 'hand', 214 + swing * 46, 108 - Math.abs(swing) * 6, 84);
  else drawIcon(ctx, 'bowl', 304, 282 - Math.abs(swing) * 10, 84);
  for (const [x, offset, size] of [[112, 0, 30], [318, 3, 36], [146, 5, 24]] as const) {
    const age = (tick + offset) % FRAMES;
    if (age < 6) drawIcon(ctx, 'heart', x + Math.sin(age) * 6, 206 - age * 17, size);
  }
}

function drawAbsence(ctx: Ctx, tick: number): void {
  at(ctx, 200, 262, 1.35, () => drawCollarAndPaws(ctx));
  const steps = [[300, 326], [344, 340], [486, 340], [530, 326]] as const;
  // The still picture shows the whole trail, the animation walks it.
  steps.slice(0, tick === 0 ? steps.length : Math.min(tick, steps.length)).forEach(([x, y]) => drawPaw(ctx, x, y, 1.05));
}

function drawMeters(ctx: Ctx, card: CardData): void {
  shape(ctx, box(486, 30, 284, 224, 8), { fill: C.paper, width: 7 });
  shape(ctx, box(497, 41, 262, 202, 4), { width: 2.2 });
  const meters: [IconId, number, string][] = [
    ['bowl', card.fullness / 100, C.gold],
    ['heart', card.happiness / 100, C.red],
    ['xp', card.progress, C.leaf],
  ];
  meters.forEach(([icon, ratio, color], i) => {
    const [x, y, w, h] = [568, 65 + i * 62, 172, 30];
    drawIcon(ctx, icon, 535, y + h / 2, 48);
    shape(ctx, box(x, y, w, h, 5), { fill: C.pale, stroke: null });
    ctx.save();
    ctx.beginPath();
    box(x, y, w, h, 5)(ctx);
    ctx.clip();
    shape(ctx, (c) => c.rect(x, y, w * Math.min(1, Math.max(0, ratio)), h), { fill: color, stroke: null });
    ctx.restore();
    for (const mark of [0.25, 0.5, 0.75]) shape(ctx, poly([[x + w * mark, y + h - 9], [x + w * mark, y + h]], false), { width: 3 });
    shape(ctx, box(x, y, w, h, 5), {});
  });
}

/** All species side by side, for choosing one. */
export function renderLineup(): Buffer {
  const canvas = createCanvas(WIDTH, 220);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, WIDTH, 220);
  shape(ctx, (c) => c.rect(-10, 176, WIDTH + 20, 60), { fill: C.gold, width: 6 });
  SPECIES.forEach((species, i) => at(ctx, 78 + i * 154, 114, 1.1, () => drawCreature(ctx, species, 'adult', 'normal')));
  grain(ctx, 0, 0, WIDTH, 220);
  return canvas.toBuffer('image/png');
}

export interface RestingPet {
  species: Species;
  stage: StageId;
  outfit: Readonly<Outfit>;
}

/** Pets that rest in the memory garden, asleep among flowers, six to a row. */
export function renderGarden(pets: readonly RestingPet[]): Buffer {
  const [columns, cell, row] = [6, WIDTH / 6, 200];
  const rows = Math.ceil(pets.length / columns);
  const canvas = createCanvas(WIDTH, rows * row);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  for (let r = 0; r < rows; r++) {
    shape(ctx, (c) => c.rect(-10, r * row + 160, WIDTH + 20, 50), { fill: C.leaf, width: 6 });
    for (let x = 30; x < WIDTH; x += 92) at(ctx, x + (r % 2) * 46, r * row + 170, 0.8, () => {
      for (let p = 0; p < 5; p++) shape(ctx, ellipse(7 * Math.cos(p * 1.257), 7 * Math.sin(p * 1.257), 5.5), { fill: C.gold, width: 2.6 });
      shape(ctx, ellipse(0, 0, 3.5), { fill: C.red, stroke: null });
    });
  }
  pets.forEach((pet, i) => {
    const count = Math.min(columns, pets.length - Math.floor(i / columns) * columns);
    const x = (WIDTH - count * cell) / 2 + ((i % columns) + 0.5) * cell;
    at(ctx, x, Math.floor(i / columns) * row + 110, 0.82, () => drawCreature(ctx, pet.species, pet.stage, 'asleep', pet.outfit));
  });
  grain(ctx, 0, 0, WIDTH, canvas.height);
  return canvas.toBuffer('image/png');
}

/** What a photo of a trip shows. */
export interface PhotoData {
  place: PlaceId;
  species: Species;
  stage: StageId;
  outfit: Readonly<Outfit>;
  gifts: readonly SouvenirId[];
}

/** The pet at a place, without the frame: 800 x 360. */
function drawVisit(ctx: Ctx, { place, species, stage, outfit }: PhotoData): void {
  drawPlace(ctx, place, false);
  shape(ctx, ellipse(214, 320, 92, 13), { fill: 'rgba(42,27,24,.22)', stroke: null });
  at(ctx, 211, 214, 1.74, () => drawCreature(ctx, species, stage, 'normal', outfit));
  at(ctx, 211, 214, 1.5, () => drawAura(ctx, outfit, 0, FRAMES));
}

function clipped(ctx: Ctx, x: number, y: number, w: number, h: number, scale: number, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  box(x, y, w, h, 4)(ctx);
  ctx.clip();
  at(ctx, x, y, scale, draw);
  ctx.restore();
  shape(ctx, box(x, y, w, h, 4), { width: 5 });
}

/** A print with a white border. The gifts lie on its lower edge. */
export function renderPhoto(photo: PhotoData): Buffer {
  const [border, strip] = [26, photo.gifts.length ? 92 : 26];
  const scale = (WIDTH - border * 2) / WIDTH;
  const height = Math.round(HEIGHT * scale);
  const canvas = createCanvas(WIDTH, border + height + strip);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  clipped(ctx, border, border, WIDTH - border * 2, height, scale, () => drawVisit(ctx, photo));
  photo.gifts.forEach((gift, i) => drawIcon(ctx, gift, WIDTH / 2 + (i - (photo.gifts.length - 1) / 2) * 92, border + height + strip / 2, 78));
  grain(ctx, 0, 0, WIDTH, canvas.height);
  return canvas.toBuffer('image/png');
}

/** Up to six photos on a page, in the order of the list below the picture. */
export function renderAlbum(photos: readonly PhotoData[]): Buffer {
  const [columns, gap] = [photos.length === 1 ? 1 : photos.length <= 4 ? 2 : 3, 22];
  const cell = (WIDTH - gap * (columns + 1)) / columns;
  const print = { w: cell, h: cell * 0.45 + 26 };
  const rows = Math.ceil(photos.length / columns);
  const canvas = createCanvas(WIDTH, Math.round(rows * (print.h + gap) + gap));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.leaf;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  photos.forEach((photo, i) => {
    const [x, y] = [gap + (i % columns) * (cell + gap), gap + Math.floor(i / columns) * (print.h + gap)];
    at(ctx, x + print.w / 2, y + print.h / 2, 1, () => {
      shape(ctx, box(-print.w / 2, -print.h / 2, print.w, print.h, 3), { fill: C.white, width: 4.5 });
      const inner = print.w - 18;
      clipped(ctx, -inner / 2, -print.h / 2 + 9, inner, inner * 0.45, inner / WIDTH, () => drawVisit(ctx, photo));
    }, ((i % 3) - 1) * 0.012);
  });
  grain(ctx, 0, 0, WIDTH, canvas.height);
  return canvas.toBuffer('image/png');
}

/** All places with their souvenirs. Missing ones are only shadows. */
export function renderCollection(owned: readonly SouvenirId[]): Buffer {
  const [w, h] = [WIDTH / 2, 118];
  const canvas = createCanvas(WIDTH, (h * PLACE_IDS.length) / 2);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  PLACE_IDS.forEach((place, i) => at(ctx, (i % 2) * w, Math.floor(i / 2) * h, 1, () => {
    const complete = souvenirsOf(place).every((souvenir) => owned.includes(souvenir));
    shape(ctx, box(8, 8, w - 16, h - 16, 6), { fill: complete ? C.paperDeep : C.white, width: 4.5 });
    clipped(ctx, 18, 19, 100, 80, 80 / HEIGHT, () => { ctx.translate(-330, 0); drawPlace(ctx, place, false); });
    souvenirsOf(place).forEach((souvenir, k) => {
      const [x, y] = [156 + k * 66, h / 2];
      if (owned.includes(souvenir)) return drawIcon(ctx, souvenir, x, y, 60);
      const shadow = createCanvas(60, 60);
      const s = shadow.getContext('2d');
      drawIcon(s, souvenir, 30, 30, 60);
      s.globalCompositeOperation = 'source-in';
      s.fillStyle = C.pale;
      s.fillRect(0, 0, 60, 60);
      ctx.drawImage(shadow, x - 30, y - 30);
    });
  }));
  grain(ctx, 0, 0, WIDTH, canvas.height);
  return canvas.toBuffer('image/png');
}

/** Every stage of every species, for reviewing the art. */
export function renderGrowthChart(): Buffer {
  const cell = 190;
  const canvas = createCanvas(cell * STAGES.length, cell * SPECIES.length);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  SPECIES.forEach((species, row) => STAGES.forEach(({ id }, column) =>
    at(ctx, (column + 0.5) * cell, (row + 0.55) * cell, 1.08, () => drawCreature(ctx, species, id, 'normal'))));
  grain(ctx, 0, 0, canvas.width, canvas.height);
  return canvas.toBuffer('image/png');
}

/** Every item on an animal, for reviewing the art. */
export function renderWardrobeChart(): Buffer {
  const [columns, cell] = [6, 210];
  const canvas = createCanvas(cell * columns, cell * Math.ceil(ITEM_IDS.length / columns));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ITEM_IDS.forEach((item, i) => {
    const outfit = { [ITEMS[item].slot]: item };
    at(ctx, ((i % columns) + 0.5) * cell, (Math.floor(i / columns) + 0.58) * cell, 1.02, () => {
      drawCreature(ctx, SPECIES[i % SPECIES.length]!, 'teen', 'normal', outfit);
      drawAura(ctx, outfit, 0, FRAMES);
    });
  });
  grain(ctx, 0, 0, canvas.width, canvas.height);
  return canvas.toBuffer('image/png');
}
