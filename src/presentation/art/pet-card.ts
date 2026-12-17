import { createCanvas } from '@napi-rs/canvas';
import type { PetState } from '../../domain/pet.ts';
import type { StageId } from '../../domain/stage.ts';
import { at, box, COLORS as C, ellipse, poly, shape, type Ctx } from './brush.ts';
import { drawBindle, drawCreature, drawSparkles, drawZzz } from './creature.ts';
import { drawIcon, type IconId } from './icons.ts';

const WIDTH = 800;
const HEIGHT = 360;

export interface CardData {
  stage: StageId;
  state: PetState;
  night: boolean;
  fullness: number;
  happiness: number;
  /** Progress to the next stage, 0-1. */
  progress: number;
}

/** A scene with the pet and its three meters. It holds no text, so it needs no fonts and fits every language. */
export function renderPetCard(card: CardData): Buffer {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  drawRoom(ctx, card.night);
  if (card.state === 'ranAway') drawEmptyHome(ctx);
  else drawPetAtHome(ctx, card.stage, card.state);
  drawMeters(ctx, card);
  return canvas.toBuffer('image/png');
}

function drawRoom(ctx: Ctx, night: boolean): void {
  ctx.fillStyle = night ? C.night : '#ffe3bd';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = night ? '#34427a' : '#ffd9a8';
  for (let x = 0; x < WIDTH; x += 80) ctx.fillRect(x, 0, 40, 270);
  shape(ctx, (c) => c.rect(-10, 270, WIDTH + 20, 120), { fill: night ? '#5b4a6e' : C.wood, width: 6 });

  shape(ctx, box(44, 42, 118, 118, 12), { fill: night ? C.nightDark : C.sky, width: 7 });
  if (night) {
    shape(ctx, ellipse(120, 82, 19), { fill: C.goldLight, stroke: null });
    shape(ctx, ellipse(112, 76, 17), { fill: C.nightDark, stroke: null });
    drawSparkles(ctx, [[76, 74, 8], [86, 130, 6]]);
  } else {
    shape(ctx, ellipse(126, 80, 17), { fill: C.gold, stroke: null });
    shape(ctx, ellipse(82, 128, 22, 10), { fill: C.white, stroke: null });
    shape(ctx, ellipse(96, 120, 16, 12), { fill: C.white, stroke: null });
  }
  shape(ctx, poly([[103, 42], [103, 160]], false), { width: 5 });
  shape(ctx, poly([[44, 101], [162, 101]], false), { width: 5 });

  shape(ctx, ellipse(250, 306, 150, 30), { fill: night ? '#8a5570' : C.coral, width: 6 });
  shape(ctx, ellipse(250, 306, 118, 20), { stroke: night ? '#b98298' : C.cream, width: 5 });
}

function drawPetAtHome(ctx: Ctx, stage: StageId, state: Exclude<PetState, 'ranAway'>): void {
  at(ctx, 250, 206, 1.85, () => drawCreature(ctx, stage, state));
  if (state === 'asleep') at(ctx, 350, 108, 1.5, () => drawZzz(ctx, 0, 0));
  if (state === 'normal') drawSparkles(ctx, [[404, 96, 16], [432, 140, 10]]);
  if (state === 'hungry') at(ctx, 384, 296, 1, () => drawEmptyBowl(ctx));
  if (state === 'sulking') drawIcon(ctx, 'suddenRain', 382, 96, 92);
}

function drawEmptyHome(ctx: Ctx): void {
  at(ctx, 250, 222, 1.35, () => drawBindle(ctx));
  for (const [x, y] of [[352, 300], [384, 314], [416, 300], [448, 314]] as const) {
    shape(ctx, ellipse(x, y, 9, 6, -0.2), { fill: C.jadeDark, width: 4 });
  }
}

function drawEmptyBowl(ctx: Ctx): void {
  shape(ctx, ellipse(0, 0, 36, 10), { fill: C.cream });
  shape(ctx, (c) => { c.moveTo(-36, 0); c.quadraticCurveTo(-30, 28, 0, 28); c.quadraticCurveTo(30, 28, 36, 0); c.quadraticCurveTo(0, 18, -36, 0); c.closePath(); }, { fill: C.skyDark });
}

function drawMeters(ctx: Ctx, card: CardData): void {
  shape(ctx, box(480, 42, 282, 206, 26), { fill: C.cream, width: 7 });
  const meters: [IconId, number, string][] = [
    ['bowl', card.fullness / 100, C.gold],
    ['heart', card.happiness / 100, C.coral],
    ['xp', card.progress, C.jade],
  ];
  meters.forEach(([icon, ratio, color], i) => {
    const y = 88 + i * 57;
    drawIcon(ctx, icon, 524, y, 46);
    const track = box(560, y - 14, 176, 28, 14);
    shape(ctx, track, { fill: C.sand, stroke: null });
    ctx.save();
    ctx.beginPath();
    track(ctx);
    ctx.clip();
    const width = 176 * Math.min(1, Math.max(0, ratio));
    shape(ctx, (c) => c.rect(560, y - 14, width, 28), { fill: color, stroke: null });
    shape(ctx, (c) => c.rect(560, y - 9, width, 6), { fill: 'rgba(255,255,255,.4)', stroke: null });
    ctx.restore();
    shape(ctx, track, { width: 5 });
  });
}
