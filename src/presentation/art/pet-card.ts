import { createCanvas } from '@napi-rs/canvas';
import type { PetState } from '../../domain/pet.ts';
import type { StageId } from '../../domain/stage.ts';
import { at, box, COLORS as C, ellipse, grain, poly, shape, type Ctx } from './brush.ts';
import { drawCollarAndPaws, drawCreature, drawPaw } from './creature.ts';
import { drawIcon, type IconId } from './icons.ts';

const WIDTH = 800;
const HEIGHT = 360;
const GROUND = 304;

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
  drawVillageGate(ctx, card.night);
  if (card.state === 'ranAway') drawEmptyGate(ctx);
  else drawPetAtGate(ctx, card.stage, card.state);
  grain(ctx, 0, 0, WIDTH, HEIGHT);
  drawMeters(ctx, card); // after the grain, so it stays easy to read
  return canvas.toBuffer('image/png');
}

function drawVillageGate(ctx: Ctx, night: boolean): void {
  ctx.fillStyle = night ? C.dusk : C.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  shape(ctx, ellipse(214, 172, 146), { fill: night ? C.paper : C.paperDeep, stroke: null }); // the sun or the moon
  for (const x of [56, 324]) shape(ctx, box(x, 92, 48, 220, 3), { fill: C.pale, shift: 2.4 });
  shape(ctx, (c) => {
    c.moveTo(20, 96);
    c.quadraticCurveTo(60, 78, 88, 42);
    c.lineTo(340, 42);
    c.quadraticCurveTo(368, 78, 408, 96);
    c.closePath();
  }, { fill: C.red, width: 6, shift: 2.4 });
  for (const x of [140, 189, 239, 288]) shape(ctx, poly([[x, 52], [x + (x - 214) * 0.22, 88]], false), { width: 3.5 });
  shape(ctx, (c) => c.rect(-10, GROUND, WIDTH + 20, 80), { fill: night ? C.copper : C.gold, width: 6 });
}

function drawPetAtGate(ctx: Ctx, stage: StageId, state: Exclude<PetState, 'ranAway'>): void {
  at(ctx, 208, 212, 1.8, () => drawCreature(ctx, stage, state));
  if (state === 'hungry') at(ctx, 372, 300, 1, () => drawEmptyBowl(ctx));
  if (state === 'sulking') drawIcon(ctx, 'suddenRain', 424, 66, 74);
  if (state === 'asleep') {
    for (const [x, y, s] of [[404, 168, 11], [432, 132, 16]] as const) {
      shape(ctx, poly([[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]], false), { width: 6 });
    }
  }
}

function drawEmptyGate(ctx: Ctx): void {
  at(ctx, 200, 262, 1.35, () => drawCollarAndPaws(ctx));
  for (const [x, y] of [[318, 326], [366, 338], [414, 324], [462, 338]] as const) drawPaw(ctx, x, y, 1.05);
}

function drawEmptyBowl(ctx: Ctx): void {
  shape(ctx, ellipse(0, 0, 36, 10), { fill: C.paper });
  shape(ctx, (c) => {
    c.moveTo(-36, 0);
    c.quadraticCurveTo(-30, 30, 0, 30);
    c.quadraticCurveTo(30, 30, 36, 0);
    c.quadraticCurveTo(0, 18, -36, 0);
    c.closePath();
  }, { fill: C.red });
}

function drawMeters(ctx: Ctx, card: CardData): void {
  shape(ctx, box(478, 34, 290, 232, 8), { fill: C.paper, width: 7 });
  shape(ctx, box(489, 45, 268, 210, 4), { width: 2.2 });
  const meters: [IconId, number, string][] = [
    ['bowl', card.fullness / 100, C.gold],
    ['heart', card.happiness / 100, C.red],
    ['xp', card.progress, C.leaf],
  ];
  meters.forEach(([icon, ratio, color], i) => {
    const [x, y, w, h] = [562, 72 + i * 64, 176, 30];
    drawIcon(ctx, icon, 528, y + h / 2, 50);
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
