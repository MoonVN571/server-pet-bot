import { createCanvas } from '@napi-rs/canvas';
import { at, box, COLORS as C, ellipse, heart, poly, shape, star, type Ctx } from './brush.ts';
import { drawBindle, drawCreature, drawFace, drawSparkles, drawZzz, type Mood } from './creature.ts';

const SIZE = 128;
type Draw = (ctx: Ctx) => void;

const creature = (stage: Parameters<typeof drawCreature>[1], scale: number, dy = 0): Draw =>
  (ctx) => at(ctx, 0, dy, scale, () => drawCreature(ctx, stage, 'normal'));

/** A close-up of the face, so moods stay readable at 22 px. */
const face = (mood: Mood, color: string, extra?: Draw): Draw => (ctx) => {
  shape(ctx, ellipse(0, 0, 54, 51), { fill: color, width: 6 });
  shape(ctx, ellipse(-28, -28, 9, 13, 0.8), { fill: 'rgba(255,255,255,.55)', stroke: null });
  at(ctx, 0, -8, 1.3, () => drawFace(ctx, mood));
  extra?.(ctx);
};

const medal = (metal: string, shine: string, ribbon: string): Draw => (ctx) => {
  shape(ctx, poly([[-34, -56], [-8, -56], [14, -8], [-12, -2]]), { fill: ribbon });
  shape(ctx, poly([[34, -56], [8, -56], [-14, -8], [12, -2]]), { fill: ribbon });
  shape(ctx, ellipse(0, 22, 34), { fill: metal, width: 6 });
  shape(ctx, star(0, 23, 19, 9), { fill: shine, width: 4 });
};

/** Each icon is drawn around (0, 0) inside a 128 px square. */
const ICONS = {
  egg: creature('egg', 1.12, 2),
  baby: creature('baby', 1.1, 2),
  teen: creature('teen', 1.02, 8),
  adult: creature('adult', 0.96, 6),
  legend: creature('legend', 0.84, 5),

  normal: face('normal', C.jade),
  hungry: face('hungry', C.gold),
  sulking: face('sulking', C.coral),
  asleep: face('asleep', C.sky, (ctx) => drawZzz(ctx, 32, -36)),
  ranAway: drawBindle,

  bowl: (ctx) => {
    for (const x of [-18, 2, 22]) {
      shape(ctx, (c) => { c.moveTo(x, -32); c.quadraticCurveTo(x - 9, -41, x, -48); c.quadraticCurveTo(x + 8, -54, x, -60); }, { stroke: C.grey, width: 6 });
    }
    shape(ctx, (c) => { c.ellipse(0, 0, 43, 25, 0, Math.PI, 0); c.closePath(); }, { fill: C.cream, width: 6 });
    shape(ctx, ellipse(-12, -10, 4), { fill: C.jade, stroke: null });
    shape(ctx, ellipse(14, -9, 4), { fill: C.coral, stroke: null });
    shape(ctx, (c) => { c.moveTo(-54, 0); c.lineTo(54, 0); c.quadraticCurveTo(50, 44, 18, 50); c.lineTo(-18, 50); c.quadraticCurveTo(-50, 44, -54, 0); c.closePath(); }, { fill: C.coral, width: 6 });
    shape(ctx, (c) => { c.moveTo(-36, 16); c.quadraticCurveTo(-32, 32, -20, 38); }, { stroke: C.blush, width: 6 });
  },
  hand: (ctx) => {
    at(ctx, 0, 4, 1, () => {
      for (const [x, y, h] of [[-28, -28, 50], [-10, -42, 60], [8, -45, 62], [26, -36, 54]] as const) shape(ctx, box(x, y, 17, h, 9), { fill: C.sand });
      shape(ctx, (c) => { c.moveTo(-28, 4); c.lineTo(-43, -8); c.quadraticCurveTo(-57, -6, -52, 8); c.lineTo(-28, 40); c.closePath(); }, { fill: C.sand });
      shape(ctx, box(-28, -2, 71, 54, 24), { fill: C.sand });
      shape(ctx, box(-25, -12, 65, 34, 5), { fill: C.sand, stroke: null });
      shape(ctx, heart(7, 23, 12), { fill: C.coral, width: 4 });
    }, 0.12);
  },
  heart: (ctx) => {
    shape(ctx, heart(0, 6, 46), { fill: C.coral, width: 6 });
    shape(ctx, ellipse(-25, -17, 7, 11, 0.7), { fill: C.white, stroke: null });
  },
  xp: (ctx) => {
    shape(ctx, star(0, 4, 56, 28), { fill: C.gold, width: 6 });
    shape(ctx, ellipse(-12, -8, 5, 10, 0.5), { fill: C.goldLight, stroke: null });
  },

  brokenVase: (ctx) => {
    shape(ctx, poly([[-34, -8], [-18, 4], [-6, -10], [8, 6], [20, -8], [36, 0], [38, 28], [22, 50], [-22, 50], [-38, 28]]), { fill: C.skyDark, width: 6 });
    shape(ctx, (c) => { c.moveTo(-30, 26); c.quadraticCurveTo(0, 40, 30, 26); }, { stroke: C.cream, width: 7 });
    at(ctx, -8, -38, 1, () => shape(ctx, poly([[-22, -12], [22, -12], [16, 2], [6, 12], [-4, 2], [-15, 10]]), { fill: C.skyDark, width: 6 }), -0.35);
    shape(ctx, poly([[36, -44], [52, -34], [38, -22]]), { fill: C.skyDark });
  },
  lostCoin: (ctx) => {
    shape(ctx, ellipse(0, 4, 48), { fill: C.gold, width: 6 });
    shape(ctx, ellipse(0, 4, 34), { fill: C.goldLight, stroke: C.goldDark, width: 5 });
    shape(ctx, box(-11, -7, 22, 22, 3), { fill: C.goldDark, width: 5 });
    drawSparkles(ctx, [[44, -42, 17]]);
  },
  angryCat: (ctx) => {
    shape(ctx, poly([[-48, -50], [-14, -32], [14, -32], [48, -50], [50, 10], [32, 42], [-32, 42], [-50, 10]]), { fill: C.grey, width: 6 });
    for (const side of [-1, 1]) {
      shape(ctx, poly([[side * 40, -36], [side * 26, -26], [side * 40, -18]]), { fill: C.blush, stroke: null });
      shape(ctx, poly([[side * 36, -10], [side * 12, 2], [side * 16, 12], [side * 34, 10]]), { fill: C.gold, width: 5 });
      shape(ctx, ellipse(side * 22, 5, 3, 5), { fill: C.ink, stroke: null });
      shape(ctx, poly([[side * 34, 22], [side * 56, 18]], false), { width: 4 });
      shape(ctx, poly([[side * 33, 29], [side * 54, 34]], false), { width: 4 });
    }
    shape(ctx, poly([[-16, 34], [-8, 24], [0, 32], [8, 24], [16, 34]], false), { width: 5 });
    shape(ctx, poly([[-6, 13], [6, 13], [0, 20]]), { fill: C.coral, width: 3 });
  },
  suddenRain: (ctx) => {
    for (const [x, y] of [[-30, 32], [0, 42], [30, 32]] as const) {
      shape(ctx, (c) => { c.moveTo(x + 4, y - 14); c.quadraticCurveTo(x - 14, y + 12, x, y + 14); c.quadraticCurveTo(x + 14, y + 12, x + 4, y - 14); c.closePath(); }, { fill: C.sky });
    }
    const cloud: Draw = (c) => { c.moveTo(-34, 16); c.arc(-34, -6, 22, Math.PI / 2, Math.PI * 1.4); c.arc(-4, -24, 28, Math.PI * 1.1, Math.PI * 1.85); c.arc(34, -6, 22, Math.PI * 1.45, Math.PI / 2); c.closePath(); };
    shape(ctx, cloud, { fill: C.greyLight, width: 6 });
  },
  foodTruck: (ctx) => {
    shape(ctx, box(-56, -30, 78, 62, 8), { fill: C.coral, width: 6 });
    shape(ctx, (c) => { c.moveTo(22, -14); c.lineTo(40, -14); c.quadraticCurveTo(54, 0, 56, 12); c.lineTo(56, 32); c.lineTo(22, 32); c.closePath(); }, { fill: C.gold, width: 6 });
    shape(ctx, poly([[31, -4], [39, -4], [46, 9], [31, 9]]), { fill: C.sky, width: 4 });
    shape(ctx, box(-44, -8, 54, 24, 3), { fill: C.cream });
    for (let i = 0; i < 4; i++) shape(ctx, box(-48 + i * 15.5, -22, 15.5, 17, 4), { fill: i % 2 ? C.cream : C.jade, width: 4 });
    for (const x of [-32, 32]) {
      shape(ctx, ellipse(x, 36, 14), { fill: C.ink });
      shape(ctx, ellipse(x, 36, 5), { fill: C.greyLight, stroke: null });
    }
  },

  first: medal(C.gold, C.goldLight, C.coral),
  second: medal(C.greyLight, C.white, C.skyDark),
  third: medal('#dd9560', '#f7cfa8', C.jadeDark),
} satisfies Record<string, Draw>;

export type IconId = keyof typeof ICONS;
export const ICON_IDS = Object.keys(ICONS) as IconId[];

export function drawIcon(ctx: Ctx, id: IconId, x: number, y: number, size: number): void {
  at(ctx, x, y, size / SIZE, () => ICONS[id](ctx));
}

export function renderIcon(id: IconId, size = SIZE): Buffer {
  const canvas = createCanvas(size, size);
  drawIcon(canvas.getContext('2d'), id, size / 2, size / 2, size);
  return canvas.toBuffer('image/png');
}

/** The bot's profile picture. Discord crops it to a circle, so the subject stays inside one. */
export function renderAvatar(size = 1024): Buffer {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  at(ctx, size / 2, size / 2, size / 256, () => {
    const sky = ctx.createLinearGradient(0, -128, 0, 128);
    sky.addColorStop(0, '#ff8a6b');
    sky.addColorStop(1, '#ffd27a');
    ctx.fillStyle = sky;
    ctx.fillRect(-128, -128, 256, 256);
    shape(ctx, ellipse(0, -8, 84), { fill: 'rgba(255,246,229,.5)', stroke: null });
    // Neighbourhood rooftops: the pet belongs to the whole block.
    for (const [x, y, w, fill] of [[-96, 36, 68, C.coral], [96, 36, 68, C.coral]] as const) {
      shape(ctx, box(x - w / 2 + 6, y, w - 12, 110, 0), { fill: C.cream, width: 5 });
      shape(ctx, poly([[x - w / 2 - 4, y + 4], [x - w / 4, y - 26], [x + w / 4, y - 26], [x + w / 2 + 4, y + 4]]), { fill, width: 5 });
      shape(ctx, box(x - 9, y + 18, 18, 20, 3), { fill: C.gold, width: 4 });
    }
    shape(ctx, (c) => c.rect(-140, 84, 280, 60), { fill: C.gold, width: 5 });
    at(ctx, 0, 14, 1.5, () => drawCreature(ctx, 'teen', 'normal'));
  });
  return canvas.toBuffer('image/png');
}
