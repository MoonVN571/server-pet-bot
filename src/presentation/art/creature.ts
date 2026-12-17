import type { PetState } from '../../domain/pet.ts';
import type { StageId } from '../../domain/stage.ts';
import type { Outfit } from '../../domain/wardrobe.ts';
import { at, box, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';
import { drawWorn } from './items.ts';

export type Mood = Exclude<PetState, 'ranAway'>;

const SHIFT = 2.4;
const print = (ctx: Ctx, path: Path, fill: string, width = 5) => shape(ctx, path, { fill, width, shift: SHIFT });
const carve = (ctx: Ctx, path: Path, width = 3.5) => shape(ctx, path, { width });
const stoneFor = (mood: Mood) => (mood === 'hungry' ? C.stonePale : C.stone);

/**
 * The mascot: a village stone dog that is carved further at every stage, from a pebble to a guardian.
 * Drawn around (0, 0), about 120 units tall.
 */
export function drawCreature(ctx: Ctx, stage: StageId, mood: Mood, outfit: Readonly<Outfit> = {}): void {
  if (stage === 'egg') return drawPebble(ctx, mood, outfit);
  if (stage === 'baby') return at(ctx, 0, 12, 0.8, () => drawDog(ctx, stage, mood, outfit));
  if (stage === 'teen') return at(ctx, 0, 5, 0.92, () => drawDog(ctx, stage, mood, outfit));
  drawDog(ctx, stage, mood, outfit);
}

function drawPebble(ctx: Ctx, mood: Mood, outfit: Readonly<Outfit>): void {
  print(ctx, (c) => {
    c.moveTo(-50, 50);
    c.bezierCurveTo(-64, 12, -38, -26, 2, -26);
    c.bezierCurveTo(46, -26, 64, 18, 50, 52);
    c.quadraticCurveTo(0, 64, -50, 50);
    c.closePath();
  }, stoneFor(mood), 6);
  carve(ctx, spiral(29, 1, 12, 1, 2));
  carve(ctx, poly([[-38, 6], [-29, -5], [-25, 2]], false));
  if (!outfit.head) print(ctx, (c) => { c.moveTo(-6, -26); c.quadraticCurveTo(-30, -48, -36, -33); c.quadraticCurveTo(-24, -21, -6, -26); }, C.leaf, 4);
  drawEyes(ctx, 24, 0.8, mood);
  drawMouth(ctx, 39, 0.6, mood, false);
  // A pebble has no neck or body yet, so those items wait until it grows.
  at(ctx, 0, 41.6, 0.8, () => drawWorn(ctx, outfit, 'eyes'));
  at(ctx, 0, 12, 0.8, () => drawWorn(ctx, outfit, 'head'));
}

function drawDog(ctx: Ctx, stage: Exclude<StageId, 'egg'>, mood: Mood, outfit: Readonly<Outfit>): void {
  const stone = stoneFor(mood);
  const guardian = stage === 'legend';
  const curls = guardian ? [-2.75, -2.25, -1.57, -0.9, -0.4] : stage === 'adult' ? [-2.1, -1.57, -1.04] : [];

  if (guardian) drawFlameTail(ctx);
  else drawTail(ctx, stone, stage === 'adult');
  drawBody(ctx, stone, stage !== 'baby');
  drawWorn(ctx, outfit, 'body');
  drawEars(ctx, guardian ? C.red : stone);
  for (const angle of curls) {
    const [x, y] = [40 * Math.cos(angle), -20 + 38 * Math.sin(angle)];
    print(ctx, ellipse(x, y, 14), C.gold);
    carve(ctx, spiral(x, y, 8, x < 0 ? 1 : -1, 0, 1.2), 3);
  }

  print(ctx, headPath, stone, 6);
  shape(ctx, muzzlePath, { fill: C.pale, stroke: null });
  if (stage === 'teen') carve(ctx, spiral(0, -40, 8, 1, 1.2, 1.2), 3.5);
  drawEyes(ctx, -22, 1, mood);
  shape(ctx, nosePath, { fill: C.ink, stroke: null });
  drawMouth(ctx, 6, 1, mood, stage !== 'baby');
  if (outfit.neck) drawWorn(ctx, outfit, 'neck');
  else if (stage !== 'baby') drawCollar(ctx);
  drawWorn(ctx, outfit, 'eyes');
  drawWorn(ctx, outfit, 'head');
}

const headPath: Path = (c) => {
  c.moveTo(-42, -26);
  c.bezierCurveTo(-40, -58, 40, -58, 42, -26);
  c.bezierCurveTo(52, 0, 36, 16, 0, 16);
  c.bezierCurveTo(-36, 16, -52, 0, -42, -26);
  c.closePath();
};

const muzzlePath: Path = (c) => {
  c.moveTo(-27, -4);
  c.quadraticCurveTo(0, -22, 27, -4);
  c.quadraticCurveTo(24, 13, 0, 13);
  c.quadraticCurveTo(-24, 13, -27, -4);
};

const nosePath: Path = (c) => {
  c.moveTo(-11, -13);
  c.quadraticCurveTo(0, -18, 11, -13);
  c.quadraticCurveTo(10, -3, 0, -2);
  c.quadraticCurveTo(-10, -3, -11, -13);
};

function drawEars(ctx: Ctx, fill: string): void {
  for (const side of [-1, 1]) {
    print(ctx, (c) => {
      c.moveTo(side * 30, -44);
      c.bezierCurveTo(side * 58, -58, side * 66, -28, side * 54, -8);
      c.bezierCurveTo(side * 46, -12, side * 40, -20, side * 40, -30);
      c.closePath();
    }, fill, 5.5);
  }
}

function drawBody(ctx: Ctx, stone: string, carved: boolean): void {
  print(ctx, (c) => {
    c.moveTo(-30, 2);
    c.bezierCurveTo(-44, 30, -46, 48, -42, 56);
    c.lineTo(42, 56);
    c.bezierCurveTo(46, 48, 44, 30, 30, 2);
    c.closePath();
  }, stone, 6);
  for (const side of [-1, 1]) {
    if (carved) carve(ctx, spiral(side * 32, 41, 9, side, 1));
    print(ctx, box(side * 12 - 10, 22, 20, 36, 9), C.pale);
    for (const x of [-3, 4]) carve(ctx, poly([[side * 12 + x, 50], [side * 12 + x, 56]], false), 3);
  }
}

function drawTail(ctx: Ctx, stone: string, curled: boolean): void {
  if (curled) {
    print(ctx, ellipse(54, 24, 15), C.gold);
    carve(ctx, spiral(54, 24, 9, -1, 2, 1.2), 3);
    return;
  }
  print(ctx, (c) => {
    c.moveTo(30, 40);
    c.bezierCurveTo(62, 40, 60, 8, 44, 12);
    c.bezierCurveTo(48, 24, 38, 26, 30, 24);
    c.closePath();
  }, stone);
}

function drawFlameTail(ctx: Ctx): void {
  for (const [x, y, scale, turn] of [[46, 22, 1, 0.5], [54, 2, 1.1, 0.2], [42, 40, 0.8, 0.9]] as const) {
    at(ctx, x, y, scale, () => print(ctx, (c) => {
      c.moveTo(-14, 8);
      c.quadraticCurveTo(16, 14, 24, -18);
      c.quadraticCurveTo(4, -14, -14, -8);
      c.closePath();
    }, C.red, 4.5), turn);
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

function drawEyes(ctx: Ctx, y: number, s: number, mood: Mood): void {
  for (const side of [-1, 1]) {
    const x = side * 20 * s;
    if (mood === 'asleep') {
      carve(ctx, (c) => { c.moveTo(x - 10 * s, y); c.quadraticCurveTo(x, y + 10 * s, x + 10 * s, y); }, 5);
      continue;
    }
    shape(ctx, ellipse(x, y, 12 * s, 13 * s), { fill: C.white, width: 4.5 });
    // Hungry eyes look down at the bowl, sulking ones look away.
    const [lookX, lookY] = mood === 'hungry' ? [side * -1, 5] : mood === 'sulking' ? [-5, 1] : [side * -2, 1];
    shape(ctx, ellipse(x + lookX * s, y + lookY * s, 6 * s, 7.5 * s), { fill: C.ink, stroke: null });
    shape(ctx, ellipse(x + (lookX - 2) * s, y + (lookY - 3) * s, 2.2 * s), { fill: C.white, stroke: null });
    const [outer, inner] = mood === 'sulking' ? [-20, -8] : mood === 'hungry' ? [-12, -21] : [-14, -17];
    carve(ctx, (c) => {
      c.moveTo(x + side * 14 * s, y + outer * s);
      c.quadraticCurveTo(x + side * 2 * s, y - 23 * s, x - side * 11 * s, y + inner * s);
    }, 5.5);
  }
}

function drawMouth(ctx: Ctx, y: number, s: number, mood: Mood, fangs: boolean): void {
  if (mood === 'hungry') return shape(ctx, ellipse(0, y, 7 * s, 5.5 * s), { fill: C.red, width: 4 });
  if (mood === 'sulking') return carve(ctx, (c) => { c.moveTo(-11 * s, y + 4 * s); c.quadraticCurveTo(0, y - 6 * s, 11 * s, y + 4 * s); }, 4.5);
  carve(ctx, (c) => {
    c.moveTo(-20 * s, y - 5 * s);
    c.quadraticCurveTo(-10 * s, y + 5 * s, 0, y - 3 * s);
    c.quadraticCurveTo(10 * s, y + 5 * s, 20 * s, y - 5 * s);
  }, 4.5);
  if (!fangs) return;
  for (const side of [-1, 1]) shape(ctx, poly([[side * 15, y - 1], [side * 8, y + 0.5], [side * 12, y + 7]]), { fill: C.white, width: 2.5 });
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
