import type { PetState } from '../../domain/pet.ts';
import type { StageId } from '../../domain/stage.ts';
import { COLORS as C, ellipse, poly, shape, star, type Ctx } from './brush.ts';

export type Mood = Exclude<PetState, 'ranAway'>;

/** The mascot: a jade dumpling whose sprout grows with every stage. Drawn around (0, 0), about 110 units tall. */
export function drawCreature(ctx: Ctx, stage: StageId, mood: Mood): void {
  if (stage === 'egg') return drawEgg(ctx, mood);
  if (stage === 'legend') drawWings(ctx);
  if (stage === 'adult' || stage === 'legend') drawTail(ctx, stage === 'legend' ? C.gold : C.jade);
  drawHeadgear(ctx, stage, 'behind');
  drawBody(ctx);
  if (stage === 'adult' || stage === 'legend') drawScarf(ctx, stage === 'legend' ? C.gold : C.coral);
  drawFace(ctx, mood);
  drawHeadgear(ctx, stage, 'front');
}

const bodyPath = (ctx: Ctx) => {
  ctx.moveTo(0, -36);
  ctx.bezierCurveTo(30, -36, 50, -8, 49, 18);
  ctx.bezierCurveTo(48, 42, 26, 47, 0, 47);
  ctx.bezierCurveTo(-26, 47, -48, 42, -49, 18);
  ctx.bezierCurveTo(-50, -8, -30, -36, 0, -36);
  ctx.closePath();
};

function drawBody(ctx: Ctx): void {
  for (const side of [-1, 1]) shape(ctx, ellipse(side * 20, 46, 12, 8), { fill: C.jadeDark });
  shape(ctx, bodyPath, { fill: C.jade, stroke: null });
  ctx.save();
  ctx.beginPath();
  bodyPath(ctx);
  ctx.clip();
  shape(ctx, ellipse(0, 44, 34, 22), { fill: C.jadeLight, stroke: null });
  shape(ctx, ellipse(-28, -16, 8, 13, 0.6), { fill: C.jadeLight, stroke: null });
  ctx.restore();
  shape(ctx, bodyPath, {});
}

export function drawFace(ctx: Ctx, mood: Mood): void {
  const line = { width: 4.5 };
  for (const side of [-1, 1]) {
    const puffed = mood === 'sulking' ? 1.35 : 1;
    shape(ctx, ellipse(side * 32, 17, 7.5 * puffed, 5.5 * puffed), { fill: C.blush, stroke: null });
  }
  if (mood === 'asleep') {
    for (const side of [-1, 1]) shape(ctx, (c) => c.arc(side * 18, 4, 7, 0.15 * Math.PI, 0.85 * Math.PI), line);
    shape(ctx, ellipse(0, 19, 3.5, 4.5), { fill: C.ink, stroke: null });
    return;
  }
  const [eyeW, eyeH] = mood === 'hungry' ? [9.5, 11] : [7, 9];
  for (const side of [-1, 1]) {
    shape(ctx, ellipse(side * 18, 5, eyeW, eyeH), { fill: C.ink, stroke: null });
    const look = mood === 'sulking' ? 3 : -2.2;
    shape(ctx, ellipse(side * 18 + look, 1, 3), { fill: C.white, stroke: null });
    if (mood === 'hungry') shape(ctx, ellipse(side * 18 + 3, 10, 2), { fill: C.white, stroke: null });
    if (mood === 'sulking') shape(ctx, poly([[side * 28, -11], [side * 10, -4]], false), { width: 5.5 });
  }
  if (mood === 'normal') {
    shape(ctx, (c) => { c.arc(0, 14, 8, 0, Math.PI); c.closePath(); }, { fill: C.coralDark, width: 4 });
  } else if (mood === 'hungry') {
    shape(ctx, poly([[-10, 22], [-5, 18], [0, 22], [5, 18], [10, 22]], false), line);
    shape(ctx, (c) => { c.moveTo(9, 24); c.quadraticCurveTo(3, 34, 9, 35); c.quadraticCurveTo(15, 34, 9, 24); }, { fill: C.sky, width: 3 });
  } else {
    shape(ctx, (c) => c.arc(0, 27, 8, 1.15 * Math.PI, 1.85 * Math.PI), line);
  }
}

function drawEgg(ctx: Ctx, mood: Mood): void {
  const egg = (c: Ctx) => {
    c.moveTo(0, -52);
    c.bezierCurveTo(26, -52, 43, -12, 43, 12);
    c.bezierCurveTo(43, 36, 24, 49, 0, 49);
    c.bezierCurveTo(-24, 49, -43, 36, -43, 12);
    c.bezierCurveTo(-43, -12, -26, -52, 0, -52);
    c.closePath();
  };
  shape(ctx, egg, { fill: C.cream, stroke: null });
  ctx.save();
  ctx.beginPath();
  egg(ctx);
  ctx.clip();
  for (const [x, y, r] of [[-26, -18, 9], [20, -32, 7], [34, 4, 8], [-34, 34, 10], [28, 38, 9], [2, 46, 7]] as const) {
    shape(ctx, ellipse(x, y, r), { fill: C.jade, stroke: null });
  }
  ctx.restore();
  shape(ctx, egg, {});
  shape(ctx, poly([[-8, -50], [-3, -40], [4, -44], [8, -33]], false), { width: 4 });
  drawFace(ctx, mood);
}

function drawHeadgear(ctx: Ctx, stage: StageId, layer: 'behind' | 'front'): void {
  if (stage === 'baby') {
    if (layer === 'behind') return;
    const shell: [number, number][] = [[-31, -23], [-20, -17], [-11, -25], [0, -17], [11, -25], [20, -17], [31, -23]];
    shape(ctx, (c) => {
      poly(shell, false)(c);
      c.bezierCurveTo(27, -60, -27, -60, -31, -23);
      c.closePath();
    }, { fill: C.cream });
    shape(ctx, ellipse(-10, -38, 5), { fill: C.jade, stroke: null });
    shape(ctx, ellipse(11, -33, 4), { fill: C.jade, stroke: null });
    return;
  }
  if (layer === 'front') return;
  if (stage === 'teen') {
    shape(ctx, poly([[0, -34], [0, -48]], false), { width: 5 });
    drawLeaf(ctx, 0, -46, -1);
    drawLeaf(ctx, 0, -46, 1);
  } else if (stage === 'adult') {
    drawLeaf(ctx, 0, -38, -1);
    drawLeaf(ctx, 0, -38, 1);
    for (let i = 0; i < 5; i++) {
      const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      shape(ctx, ellipse(10 * Math.cos(angle), -49 + 10 * Math.sin(angle), 7.5), { fill: C.coral, width: 4 });
    }
    shape(ctx, ellipse(0, -49, 6), { fill: C.gold, width: 3.5 });
  } else if (stage === 'legend') {
    shape(ctx, poly([[-25, -28], [-31, -55], [-13, -43], [0, -63], [13, -43], [31, -55], [25, -28]]), { fill: C.gold });
    shape(ctx, ellipse(0, -42, 5), { fill: C.coral, width: 3.5 });
  }
}

function drawLeaf(ctx: Ctx, x: number, y: number, side: -1 | 1): void {
  shape(ctx, (c) => {
    c.moveTo(x, y);
    c.quadraticCurveTo(x + side * 8, y - 18, x + side * 28, y - 12);
    c.quadraticCurveTo(x + side * 22, y + 6, x, y);
    c.closePath();
  }, { fill: C.jadeDark, width: 4.5 });
}

function drawScarf(ctx: Ctx, color: string): void {
  shape(ctx, poly([[22, 34], [38, 52], [26, 55], [14, 38]]), { fill: color, width: 4 });
  shape(ctx, (c) => {
    c.moveTo(-46, 28);
    c.quadraticCurveTo(0, 44, 46, 28);
    c.lineTo(43, 37);
    c.quadraticCurveTo(0, 53, -43, 37);
    c.closePath();
  }, { fill: color, width: 4 });
}

function drawTail(ctx: Ctx, color: string): void {
  shape(ctx, (c) => {
    c.moveTo(38, 36);
    c.bezierCurveTo(66, 40, 70, 12, 56, 6);
    c.bezierCurveTo(60, 20, 50, 24, 42, 20);
    c.closePath();
  }, { fill: color });
}

function drawWings(ctx: Ctx): void {
  for (const side of [-1, 1]) {
    shape(ctx, (c) => {
      c.moveTo(side * 36, 8);
      c.quadraticCurveTo(side * 46, -34, side * 72, -34);
      c.quadraticCurveTo(side * 66, -22, side * 70, -14);
      c.quadraticCurveTo(side * 60, -8, side * 62, 2);
      c.quadraticCurveTo(side * 50, 4, side * 42, 18);
      c.closePath();
    }, { fill: C.goldLight });
  }
}

export function drawZzz(ctx: Ctx, x: number, y: number, color: string = C.lilac): void {
  for (const [dx, dy, s] of [[0, 0, 7], [15, -15, 10]] as const) {
    const z = poly([[x + dx - s, y + dy - s], [x + dx + s, y + dy - s], [x + dx - s, y + dy + s], [x + dx + s, y + dy + s]], false);
    shape(ctx, z, { stroke: C.ink, width: 9 });
    shape(ctx, z, { stroke: color, width: 4.5 });
  }
}

/** The stick and bundle the pet leaves with. */
export function drawBindle(ctx: Ctx): void {
  shape(ctx, poly([[-40, 48], [34, -40]], false), { stroke: C.ink, width: 13 });
  shape(ctx, poly([[-40, 48], [34, -40]], false), { stroke: C.wood, width: 6 });
  shape(ctx, ellipse(24, -10, 29, 27), { fill: C.coral });
  shape(ctx, poly([[24, -32], [6, -50], [20, -54], [30, -38], [46, -50], [50, -38]]), { fill: C.coral });
  for (const [x, y] of [[12, -16], [32, -20], [20, 3], [39, -2]] as const) shape(ctx, ellipse(x, y, 4), { fill: C.cream, stroke: null });
}

export function drawSparkles(ctx: Ctx, spots: readonly (readonly [number, number, number])[]): void {
  for (const [x, y, r] of spots) shape(ctx, star(x, y, r, r * 0.35, 4), { fill: C.goldLight, width: 3 });
}

