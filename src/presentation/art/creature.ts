import type { PetState } from '../../domain/pet.ts';
import type { Species } from '../../domain/species.ts';
import type { StageId } from '../../domain/stage.ts';
import type { Outfit } from '../../domain/wardrobe.ts';
import { at, box, COLORS as C, ellipse, poly, shape, spiral, withVolume, type Ctx, type Path } from './brush.ts';
import { drawWorn } from './items.ts';
import { SPECIES_ART } from './species.ts';

export type Mood = Exclude<PetState, 'ranAway'>;
export type Grown = Exclude<StageId, 'egg'>;

const SHIFT = 2.4;
export const print = (ctx: Ctx, path: Path, fill: string, width = 5) => shape(ctx, path, { fill, width, shift: SHIFT });
export const carve = (ctx: Ctx, path: Path, width = 3.5) => shape(ctx, path, { width });

const SCALE: Record<Grown, number> = { baby: 0.8, teen: 0.92, adult: 1, legend: 1 };

/**
 * Draws a pet around (0, 0), about 120 units tall. All species share one body plan, with the head around
 * (0, -20) and the neck at y = 20, so every item fits every animal.
 */
export function drawCreature(ctx: Ctx, species: Species, stage: StageId, mood: Mood, outfit: Readonly<Outfit> = {}, blink = false): void {
  withVolume(() => {
    if (stage === 'egg') return drawSeed(ctx, species, mood, outfit, blink);
    const scale = SCALE[stage];
    at(ctx, 0, (1 - scale) * 60, scale, () => drawAnimal(ctx, species, stage, mood, outfit, blink));
  });
}

/** The first stage is a small thing with a face: a pebble, a ball of yarn, a drop of water... */
function drawSeed(ctx: Ctx, species: Species, mood: Mood, outfit: Readonly<Outfit>, blink: boolean): void {
  at(ctx, 0, 12, 0.8, () => drawWorn(ctx, outfit, 'back'));
  SPECIES_ART[species].seed(ctx, Boolean(outfit.head));
  drawEyes(ctx, 24, 0.8, mood, blink);
  drawMouth(ctx, 39, 0.6, mood);
  // It has no neck or body yet, so those items wait until it grows.
  at(ctx, 0, 41.6, 0.8, () => drawWorn(ctx, outfit, 'eyes'));
  at(ctx, 0, 12, 0.8, () => {
    drawWorn(ctx, outfit, 'head');
    drawWorn(ctx, outfit, 'held');
  });
}

function drawAnimal(ctx: Ctx, species: Species, stage: Grown, mood: Mood, outfit: Readonly<Outfit>, blink: boolean): void {
  const art = SPECIES_ART[species];
  const color = art.color(stage);
  art.behind(ctx, stage, color);
  drawWorn(ctx, outfit, 'back');
  print(ctx, bodyPath, color, 6);
  art.body(ctx, stage, color);
  drawWorn(ctx, outfit, 'body');
  art.ears(ctx, stage, color);
  print(ctx, headPath, color, 6);
  art.face(ctx, stage);
  drawEyes(ctx, -22, 1, mood, blink);
  art.nose(ctx, stage, (y, size = 1) => drawMouth(ctx, y, size, mood));
  if (mood === 'hungry') shape(ctx, (c) => { c.moveTo(17, 6); c.quadraticCurveTo(11, 17, 17, 19); c.quadraticCurveTo(23, 17, 17, 6); }, { fill: C.white, width: 3 });
  if (outfit.neck) drawWorn(ctx, outfit, 'neck');
  else if (stage !== 'baby' && !outfit.body) drawCollar(ctx); // clothes have their own front
  drawWorn(ctx, outfit, 'eyes');
  drawWorn(ctx, outfit, 'head');
  drawWorn(ctx, outfit, 'held');
}

const headPath: Path = (c) => {
  c.moveTo(-42, -26);
  c.bezierCurveTo(-40, -58, 40, -58, 42, -26);
  c.bezierCurveTo(52, 0, 36, 16, 0, 16);
  c.bezierCurveTo(-36, 16, -52, 0, -42, -26);
  c.closePath();
};

const bodyPath: Path = (c) => {
  c.moveTo(-30, 2);
  c.bezierCurveTo(-44, 30, -46, 48, -42, 56);
  c.lineTo(42, 56);
  c.bezierCurveTo(46, 48, 44, 30, 30, 2);
  c.closePath();
};

/** Two front legs, for animals that have them. */
export function drawLegs(ctx: Ctx, fill: string, hooves = false): void {
  for (const side of [-1, 1]) {
    print(ctx, box(side * 12 - 10, 22, 20, 36, 9), fill);
    if (hooves) shape(ctx, box(side * 12 - 10, 47, 20, 11, 4), { fill: C.ink, width: 4 });
    else for (const x of [-3, 4]) carve(ctx, poly([[side * 12 + x, 50], [side * 12 + x, 56]], false), 3);
  }
}

/** Golden curls on the crown, the sign of an animal close to becoming a legend. */
export function drawCurls(ctx: Ctx, angles: readonly number[], fill: string = C.gold): void {
  for (const angle of angles) {
    const [x, y] = [40 * Math.cos(angle), -20 + 38 * Math.sin(angle)];
    print(ctx, ellipse(x, y, 14), fill);
    carve(ctx, spiral(x, y, 8, x < 0 ? 1 : -1, 0, 1.2), 3);
  }
}

function drawCollar(ctx: Ctx): void {
  print(ctx, (c) => {
    c.moveTo(-34, 14);
    c.quadraticCurveTo(0, 30, 34, 14);
    c.lineTo(33, 21);
    c.quadraticCurveTo(0, 37, -33, 21);
    c.closePath();
  }, C.red, 4);
  print(ctx, ellipse(0, 30, 8), C.gold, 4);
  carve(ctx, poly([[0, 31], [0, 36]], false), 3);
}

function drawEyes(ctx: Ctx, y: number, s: number, mood: Mood, blink: boolean): void {
  for (const side of [-1, 1]) {
    const x = side * 20 * s;
    if (mood === 'asleep' || blink) {
      carve(ctx, (c) => { c.moveTo(x - 10 * s, y); c.quadraticCurveTo(x, y + 10 * s, x + 10 * s, y); }, 5);
      continue;
    }
    shape(ctx, ellipse(x, y, 12 * s, 13 * s), { fill: C.white, width: 4.5, flat: true });
    // Hungry eyes look down at the bowl, sulking ones look away.
    const [lookX, lookY] = mood === 'hungry' ? [side * -1, 5] : mood === 'sulking' ? [-5, 1] : [side * -2, 1];
    shape(ctx, ellipse(x + lookX * s, y + lookY * s, 6 * s, 7.5 * s), { fill: C.ink, stroke: null, flat: true });
    shape(ctx, ellipse(x + (lookX - 2) * s, y + (lookY - 3) * s, 2.2 * s), { fill: C.white, stroke: null, flat: true });
    const [outer, inner] = mood === 'sulking' ? [-20, -8] : mood === 'hungry' ? [-12, -21] : [-14, -17];
    carve(ctx, (c) => {
      c.moveTo(x + side * 14 * s, y + outer * s);
      c.quadraticCurveTo(x + side * 2 * s, y - 23 * s, x - side * 11 * s, y + inner * s);
    }, 5.5);
  }
}

function drawMouth(ctx: Ctx, y: number, s: number, mood: Mood): void {
  if (mood === 'hungry') return shape(ctx, ellipse(0, y, 7 * s, 5.5 * s), { fill: C.red, width: 4 });
  if (mood === 'sulking') return carve(ctx, (c) => { c.moveTo(-11 * s, y + 4 * s); c.quadraticCurveTo(0, y - 6 * s, 11 * s, y + 4 * s); }, 4.5);
  carve(ctx, (c) => {
    c.moveTo(-20 * s, y - 5 * s);
    c.quadraticCurveTo(-10 * s, y + 5 * s, 0, y - 3 * s);
    c.quadraticCurveTo(10 * s, y + 5 * s, 20 * s, y - 5 * s);
  }, 4.5);
}

/** What is left when the pet runs away. */
export function drawCollarAndPaws(ctx: Ctx): void {
  print(ctx, (c) => { c.ellipse(-8, -16, 38, 24, -0.2, 0, Math.PI * 2); c.moveTo(20, -20); c.ellipse(-8, -18, 27, 14, -0.2, 0, Math.PI * 2, true); }, C.red, 5.5);
  print(ctx, ellipse(2, 12, 14), C.gold, 5.5);
  carve(ctx, poly([[2, 14], [2, 24]], false), 4.5);
  for (const [x, y] of [[34, 22], [46, 46]] as const) drawPaw(ctx, x, y, 0.85);
}

export function drawPaw(ctx: Ctx, x: number, y: number, scale: number): void {
  at(ctx, x, y, scale, () => {
    shape(ctx, ellipse(0, 4, 8, 6.5), { fill: C.ink, stroke: null });
    for (const [dx, dy] of [[-9, -4], [0, -8], [9, -4]] as const) shape(ctx, ellipse(dx, dy, 3.6), { fill: C.ink, stroke: null });
  }, 0.3);
}
