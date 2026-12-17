import { createCanvas } from '@napi-rs/canvas';
import type { PetState } from '../../domain/pet.ts';
import type { StageId } from '../../domain/stage.ts';
import type { Outfit } from '../../domain/wardrobe.ts';
import { at, box, COLORS as C, ellipse, grain, poly, shape, type Ctx } from './brush.ts';
import { drawCollarAndPaws, drawCreature, drawPaw } from './creature.ts';
import { drawBowl, drawHome, type HomeLevels } from './home.ts';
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
  home: HomeLevels;
  outfit: Readonly<Outfit>;
}

/** A scene with the pet, its gate and three meters. It holds no text, so it needs no fonts and fits every language. */
export function renderPetCard(card: CardData): Buffer {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = card.night ? C.dusk : C.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  shape(ctx, ellipse(214, 172, 140), { fill: card.night ? C.paper : C.paperDeep, stroke: null }); // the sun or the moon
  drawHome(ctx, card.home, card.night);
  drawBowl(ctx, card.home.bowl, card.state !== 'hungry' && card.state !== 'ranAway');
  if (card.state === 'ranAway') drawAbsence(ctx);
  else drawPet(ctx, card, card.state);
  grain(ctx, 0, 0, WIDTH, HEIGHT);
  drawMeters(ctx, card); // after the grain, so it stays easy to read
  return canvas.toBuffer('image/png');
}

function drawPet(ctx: Ctx, card: CardData, state: Exclude<PetState, 'ranAway'>): void {
  at(ctx, 211, 214, 1.74, () => drawCreature(ctx, card.stage, state, card.outfit));
  if (state === 'sulking') drawIcon(ctx, 'suddenRain', 436, 46, 66);
  if (state === 'asleep') {
    for (const [x, y, s] of [[424, 232, 10], [446, 200, 14]] as const) {
      shape(ctx, poly([[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]], false), { width: 5.5 });
    }
  }
}

function drawAbsence(ctx: Ctx): void {
  at(ctx, 200, 262, 1.35, () => drawCollarAndPaws(ctx));
  for (const [x, y] of [[300, 326], [344, 340], [486, 340], [530, 326]] as const) drawPaw(ctx, x, y, 1.05);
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
