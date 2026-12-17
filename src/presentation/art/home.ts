import type { HomePart } from '../../domain/home.ts';
import { at, box, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';

/** Level 0 to 3 of every part. */
export type HomeLevels = Record<HomePart, number>;

export const GROUND = 304;
const LEFT = 80;
const RIGHT = 348;
const MIDDLE = (LEFT + RIGHT) / 2;
const print = (ctx: Ctx, path: Path, fill: string, width = 5) => shape(ctx, path, { fill, width, shift: 2.4 });

export function drawHome(ctx: Ctx, levels: HomeLevels, night: boolean): void {
  drawPillars(ctx, levels.pillars);
  drawRoof(ctx, levels.roof);
  drawLanterns(ctx, levels.lanterns, night);
  drawYard(ctx, levels.yard, night);
}

function drawRoof(ctx: Ctx, level: number): void {
  if (level === 0) {
    // Thatch
    print(ctx, poly([[30, 98], [92, 46], [336, 46], [398, 98], [372, 92], [350, 102], [322, 92], [296, 102], [268, 92], [240, 102], [212, 92], [184, 102], [156, 92], [130, 102], [104, 92], [78, 102], [56, 92]]), C.paperDeep, 6);
    for (const x of [112, 152, 196, 240, 282, 322]) shape(ctx, poly([[x, 58], [x + (x - MIDDLE) * 0.16, 80]], false), { width: 3 });
    return;
  }
  const eaves: Path = (c) => {
    const lift = level >= 2 ? 16 : 0;
    c.moveTo(16, 96 - lift);
    c.quadraticCurveTo(64, 92, 92, 42);
    c.lineTo(336, 42);
    c.quadraticCurveTo(364, 92, 412, 96 - lift);
    c.quadraticCurveTo(384, 104, 350, 100);
    c.lineTo(78, 100);
    c.quadraticCurveTo(44, 104, 16, 96 - lift);
    c.closePath();
  };
  if (level >= 3) {
    print(ctx, box(150, 22, 128, 24, 2), C.pale);
    print(ctx, (c) => { c.moveTo(112, 26); c.quadraticCurveTo(146, 24, 158, 5); c.lineTo(270, 5); c.quadraticCurveTo(282, 24, 316, 26); c.closePath(); }, C.red, 5.5);
  }
  print(ctx, eaves, C.red, 6);
  for (const x of [132, 173, 214, 255, 296]) shape(ctx, poly([[x, 54], [x + (x - MIDDLE) * 0.2, 88]], false), { width: 3.5 });
  if (level < 2) return;
  for (const side of [-1, 1]) {
    print(ctx, ellipse(MIDDLE + side * 124, 42, 11), C.gold);
    shape(ctx, spiral(MIDDLE + side * 124, 42, 6, side, 0, 1.2), { width: 2.8 });
  }
}

function drawPillars(ctx: Ctx, level: number): void {
  for (const [x, side] of [[LEFT, 1], [RIGHT, -1]] as const) {
    if (level === 0) {
      // Bamboo
      for (const dx of [-9, 9]) print(ctx, box(x + dx - 7, 88, 14, GROUND - 88, 3), C.paperDeep, 4.5);
      for (const y of [140, 192, 244]) shape(ctx, poly([[x - 17, y], [x + 17, y]], false), { width: 4 });
      continue;
    }
    print(ctx, box(x - 23, 92, 46, GROUND - 92, 2), level === 1 ? C.pale : C.red);
    if (level < 2) continue;
    for (const y of [112, GROUND - 26]) print(ctx, box(x - 28, y - 8, 56, 17, 2), C.gold, 4.5);
    if (level >= 3) for (const y of [152, 196, 240]) shape(ctx, spiral(x, y, 13, side, 0, 1.4), { stroke: C.gold, width: 4.5 });
  }
}

function drawLanterns(ctx: Ctx, level: number, night: boolean): void {
  if (level === 0) return;
  const spots = level === 1 ? [394] : [34, 394];
  for (const x of spots) {
    if (night) shape(ctx, ellipse(x, 140, 38), { fill: 'rgba(242,226,192,.45)', stroke: null });
    shape(ctx, poly([[x, 92], [x, 120]], false), { width: 3.5 });
    if (level >= 3) {
      const star = Array.from({ length: 10 }, (_, i) => {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 ? 11 : 25;
        return [x + r * Math.cos(angle), 143 + r * Math.sin(angle)] as const;
      });
      print(ctx, poly(star), C.gold, 4.5);
      shape(ctx, ellipse(x, 143, 6), { fill: C.red, width: 3 });
    } else {
      print(ctx, ellipse(x, 140, 19, 17), C.red, 4.5);
      shape(ctx, ellipse(x, 140, 8, 17), { width: 3 });
      for (const y of [123, 157]) print(ctx, box(x - 9, y - 4, 18, 8, 2), C.gold, 3.5);
    }
    shape(ctx, poly([[x, 166], [x, 182]], false), { stroke: C.red, width: 5 });
  }
}

function drawYard(ctx: Ctx, level: number, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, GROUND, 820, 80), { fill: night ? C.copper : C.gold, width: 6 });
  if (level >= 1) {
    shape(ctx, poly([[0, 332], [800, 332]], false), { width: 3 });
    for (let i = 0; i < 11; i++) {
      shape(ctx, poly([[i * 80 + 20, GROUND], [i * 80 + 20, 332]], false), { width: 3 });
      shape(ctx, poly([[i * 80 - 20, 332], [i * 80 - 20, 360]], false), { width: 3 });
    }
  }
  if (level >= 2) for (const x of level >= 3 ? [34, 602, 742] : [602, 742]) drawPlant(ctx, x, GROUND + 18, level >= 3);
  if (level >= 3) {
    shape(ctx, ellipse(672, 330, 46, 15), { fill: C.dusk });
    at(ctx, 672, 326, 0.42, () => {
      for (const turn of [-0.8, 0.8, -0.4, 0.4, 0]) {
        ctx.save();
        ctx.rotate(turn);
        shape(ctx, (c) => { c.moveTo(0, 8); c.quadraticCurveTo(-18, -16, 0, -44); c.quadraticCurveTo(18, -16, 0, 8); c.closePath(); }, { fill: C.white, width: 7 });
        ctx.restore();
      }
    });
  }
}

function drawPlant(ctx: Ctx, x: number, y: number, flowering: boolean): void {
  at(ctx, x, y, 1, () => {
    for (const [dx, dy, turn] of [[-11, -28, -0.6], [11, -28, 0.6], [0, -36, 0]] as const) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(turn);
      shape(ctx, (c) => { c.moveTo(0, 20); c.quadraticCurveTo(-13, 2, 0, -18); c.quadraticCurveTo(13, 2, 0, 20); c.closePath(); }, { fill: C.leaf, width: 4 });
      ctx.restore();
    }
    if (flowering) for (const [dx, dy] of [[-15, -44], [14, -46], [0, -56]] as const) shape(ctx, ellipse(dx, dy, 5.5), { fill: C.red, width: 3.5 });
    print(ctx, poly([[-19, -16], [19, -16], [14, 16], [-14, 16]]), C.copper, 4.5);
  });
}

/** The bowl stands right of the gate and shows whether the pet has eaten. */
export function drawBowl(ctx: Ctx, level: number, full: boolean): void {
  at(ctx, 438, 312, level >= 3 ? 1.05 : 0.95, () => {
    const fill = [C.copper, C.red, C.leaf, C.gold][level] ?? C.gold;
    if (full) shape(ctx, (c) => { c.ellipse(0, 1, 29, 18, 0, Math.PI, 0); c.closePath(); }, { fill: C.white, width: 4.5 });
    else shape(ctx, ellipse(0, 0, 34, 9), { fill: C.paper, width: 4.5 });
    if (level >= 3) print(ctx, poly([[-13, 24], [13, 24], [18, 36], [-18, 36]]), C.red, 4.5);
    shape(ctx, (c) => {
      c.moveTo(-35, 0);
      c.quadraticCurveTo(-29, 29, 0, 29);
      c.quadraticCurveTo(29, 29, 35, 0);
      if (full) c.closePath();
      else c.quadraticCurveTo(0, 17, -35, 0);
    }, { fill });
    if (level >= 2) shape(ctx, spiral(0, 18, 7, 1, 0, 1.2), { width: 3 });
  });
}
