import type { ItemId, Outfit } from '../../domain/wardrobe.ts';
import { box, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';

const print = (ctx: Ctx, path: Path, fill: string, width = 5) => shape(ctx, path, { fill, width, shift: 2 });

/** Items are drawn in the coordinates of the full-size dog in creature.ts. */
export const ITEM_ART: Record<ItemId, (ctx: Ctx) => void> = {
  conicalHat: (ctx) => {
    const hat: Path = (c) => {
      c.moveTo(-56, -36);
      c.quadraticCurveTo(-14, -62, 0, -90);
      c.quadraticCurveTo(14, -62, 56, -36);
      c.quadraticCurveTo(0, -24, -56, -36);
      c.closePath();
    };
    print(ctx, hat, C.paperDeep, 6);
    for (const [y, w] of [[-47, 33], [-60, 19], [-73, 10]] as const) {
      shape(ctx, (c) => { c.moveTo(-w, y); c.quadraticCurveTo(0, y + 8, w, y); }, { width: 3 });
    }
  },
  lotusCrown: (ctx) => {
    for (const [x, turn] of [[-26, -0.75], [26, 0.75], [-14, -0.38], [14, 0.38], [0, 0]] as const) {
      ctx.save();
      ctx.translate(x, -44);
      ctx.rotate(turn);
      const petal: Path = (c) => { c.moveTo(0, 6); c.quadraticCurveTo(-19, -14, 0, -40); c.quadraticCurveTo(19, -14, 0, 6); c.closePath(); };
      print(ctx, petal, C.white);
      shape(ctx, (c) => { c.moveTo(0, -37); c.quadraticCurveTo(-9, -24, 0, -19); c.quadraticCurveTo(9, -24, 0, -37); }, { fill: C.red, stroke: null });
      ctx.restore();
    }
  },
  sunglasses: (ctx) => {
    for (const side of [-1, 1]) {
      shape(ctx, poly([[side * 34, -27], [side * 50, -32]], false), { width: 5 });
      shape(ctx, box(side * 21 - 17, -35, 34, 26, 9), { fill: C.ink, width: 5 });
      shape(ctx, poly([[side * 21 - 9, -18], [side * 21 - 1, -28]], false), { stroke: C.paper, width: 4 });
    }
    shape(ctx, poly([[-6, -27], [6, -27]], false), { width: 6 });
  },
  checkScarf: (ctx) => {
    const band: Path = (c) => {
      c.moveTo(-38, 11); c.quadraticCurveTo(0, 28, 38, 11); c.lineTo(37, 26); c.quadraticCurveTo(0, 43, -37, 26); c.closePath();
    };
    const end: Path = poly([[12, 30], [30, 26], [36, 56], [17, 58]]);
    for (const path of [end, band]) {
      shape(ctx, path, { fill: C.white, stroke: null });
      ctx.save();
      ctx.beginPath();
      path(ctx);
      ctx.clip();
      for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) shape(ctx, (c) => c.rect(-40 + i * 7, 8 + j * 7, 7, 7), { fill: C.ink, stroke: null });
      ctx.restore();
      shape(ctx, path, {});
    }
  },
  bowTie: (ctx) => {
    for (const side of [-1, 1]) print(ctx, (c) => { c.moveTo(0, 25); c.lineTo(side * 26, 12); c.quadraticCurveTo(side * 31, 25, side * 26, 39); c.closePath(); }, C.red);
    print(ctx, ellipse(0, 25, 7.5), C.gold, 4.5);
  },
  brocadeVest: (ctx) => {
    print(ctx, (c) => {
      c.moveTo(-31, 4); c.bezierCurveTo(-42, 26, -44, 40, -43, 49); c.lineTo(43, 49); c.bezierCurveTo(44, 40, 42, 26, 31, 4); c.closePath();
    }, C.red, 6);
    shape(ctx, poly([[-40, 44], [40, 44]], false), { stroke: C.gold, width: 4.5 });
    shape(ctx, poly([[0, 10], [0, 48]], false), { stroke: C.gold, width: 4.5 });
    for (const side of [-1, 1]) shape(ctx, spiral(side * 22, 30, 9, side, 1), { stroke: C.gold, width: 3.5 });
  },
};

export function drawWorn(ctx: Ctx, outfit: Readonly<Outfit>, slot: keyof Outfit): void {
  const item = outfit[slot];
  if (item) ITEM_ART[item](ctx);
}
