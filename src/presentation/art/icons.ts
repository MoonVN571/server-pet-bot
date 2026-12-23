import { createCanvas } from '@napi-rs/canvas';
import { SOUVENIR_IDS, type SouvenirId } from '../../domain/places.ts';
import { SPECIES, type Species } from '../../domain/species.ts';
import { ITEM_IDS, type ItemId } from '../../domain/wardrobe.ts';
import { at, box, COLORS as C, ellipse, grain, heart, poly, shape, spiral, withRim, type Ctx, type Path } from './brush.ts';
import { drawCollarAndPaws, drawCreature, type Mood } from './creature.ts';
import { ITEM_ART } from './items.ts';
import { SOUVENIR_ART } from './souvenirs.ts';

const SIZE = 128;
/** Emojis are shown at about 22 px, so lines are thicker than on the big drawings and nothing is carved. */
const LINE = 8;
type Draw = (ctx: Ctx) => void;

const solid = (ctx: Ctx, path: Path, fill: string, width = LINE) => shape(ctx, path, { fill, width });
const ink = (ctx: Ctx, path: Path, width = 7) => shape(ctx, path, { width });

const facePath: Path = (c) => {
  c.moveTo(-42, -14);
  c.bezierCurveTo(-40, -44, 40, -44, 42, -14);
  c.bezierCurveTo(52, 22, 34, 46, 0, 46);
  c.bezierCurveTo(-34, 46, -52, 22, -42, -14);
  c.closePath();
};

/** A simplified head: the full creature would turn to mush at emoji size. */
const head = (mood: Mood = 'normal'): Draw => (ctx) => at(ctx, 0, 4, 0.98, () => {
  for (const side of [-1, 1]) {
    solid(ctx, (c) => {
      c.moveTo(side * 34, -30);
      c.bezierCurveTo(side * 60, -34, side * 62, 6, side * 49, 22);
      c.closePath();
    }, C.stone);
  }
  solid(ctx, facePath, mood === 'hungry' ? C.stonePale : C.stone);
  shape(ctx, ellipse(0, 26, 25, 15), { fill: C.pale, stroke: null });
  for (const side of [-1, 1]) {
    const x = side * 20;
    if (mood === 'asleep') {
      ink(ctx, (c) => { c.moveTo(x - 10, 0); c.quadraticCurveTo(x, 10, x + 10, 0); });
      continue;
    }
    shape(ctx, ellipse(x, 0, 13, 14), { fill: C.white });
    shape(ctx, ellipse(x - side * 2, mood === 'hungry' ? 5 : 1, 7, 8), { fill: C.ink, stroke: null });
    if (mood === 'sulking') ink(ctx, poly([[side * 35, -22], [side * 8, -10]], false), 9);
  }
  shape(ctx, ellipse(0, 17, 10, 6.5), { fill: C.ink, stroke: null });
  if (mood === 'hungry') return shape(ctx, ellipse(0, 34, 8), { fill: C.red });
  const bend = mood === 'sulking' ? -1 : 1;
  ink(ctx, (c) => { c.moveTo(-13, 33 - bend * 3); c.quadraticCurveTo(0, 33 + bend * 8, 13, 33 - bend * 3); }, 6);
});

const medal = (metal: string, ribbon: string): Draw => (ctx) => {
  for (const side of [-1, 1]) solid(ctx, poly([[side * 34, -54], [side * 8, -54], [side * -12, -8], [side * 14, -4]]), ribbon);
  solid(ctx, ellipse(0, 20, 34), metal);
  ink(ctx, spiral(0, 20, 18, 1, 0, 1.3), 6);
};

/** Each icon is drawn around (0, 0) inside a 128 px square. */
const ICONS = {
  normal: (ctx) => {
    head()(ctx);
    solid(ctx, (c) => { c.moveTo(-9, 39); c.lineTo(9, 39); c.lineTo(9, 48); c.quadraticCurveTo(0, 62, -9, 48); c.closePath(); }, C.red, 6);
  },
  hungry: head('hungry'),
  sulking: head('sulking'),
  asleep: (ctx) => {
    at(ctx, -5, 7, 0.9, () => head('asleep')(ctx));
    ink(ctx, poly([[28, -54], [50, -54], [28, -30], [50, -30]], false), 8);
  },
  ranAway: drawCollarAndPaws,

  bowl: (ctx) => {
    solid(ctx, (c) => { c.ellipse(0, -2, 42, 34, 0, Math.PI, 0); c.closePath(); }, C.white);
    for (const [x, y] of [[-14, -16], [12, -20], [2, -10]] as const) shape(ctx, ellipse(x, y, 3.5), { fill: C.ink, stroke: null });
    solid(ctx, (c) => {
      c.moveTo(-54, -2); c.lineTo(54, -2);
      c.quadraticCurveTo(48, 46, 18, 48); c.lineTo(-18, 48);
      c.quadraticCurveTo(-48, 46, -54, -2); c.closePath();
    }, C.red);
    ink(ctx, spiral(0, 22, 12, 1, 0, 1.2), 5.5);
  },
  hand: (ctx) => at(ctx, 2, 6, 1, () => {
    for (const [x, y, h] of [[-28, -30, 50], [-10, -44, 60], [8, -46, 62], [26, -36, 54]] as const) solid(ctx, box(x, y, 18, h, 9), C.paperDeep, 7);
    solid(ctx, (c) => { c.moveTo(-28, 6); c.lineTo(-43, -8); c.quadraticCurveTo(-57, -6, -52, 8); c.lineTo(-26, 42); c.closePath(); }, C.paperDeep, 7);
    solid(ctx, box(-28, 0, 72, 52, 22), C.paperDeep, 7);
    shape(ctx, box(-24, -8, 64, 30, 5), { fill: C.paperDeep, stroke: null });
    ink(ctx, spiral(8, 24, 13, 1, 0, 1.3), 5.5);
  }, 0.12),
  heart: (ctx) => solid(ctx, heart(0, 6, 40), C.red),
  xp: (ctx) => {
    solid(ctx, box(-11, -56, 22, 20, 8), C.red);
    solid(ctx, ellipse(0, 6, 46), C.gold);
    ink(ctx, poly([[-44, -4], [44, -4]], false));
    shape(ctx, ellipse(0, 22, 8), { fill: C.ink, stroke: null });
    ink(ctx, poly([[0, 24], [0, 50]], false));
  },

  gate: (ctx) => {
    for (const x of [-36, 18]) solid(ctx, box(x, -10, 18, 58, 2), C.pale);
    solid(ctx, (c) => { c.moveTo(-58, -8); c.quadraticCurveTo(-38, -18, -32, -46); c.lineTo(32, -46); c.quadraticCurveTo(38, -18, 58, -8); c.closePath(); }, C.red);
    ink(ctx, poly([[-54, 50], [54, 50]], false), 9);
  },
  wardrobe: (ctx) => {
    solid(ctx, poly([[-22, -46], [22, -46], [54, -24], [42, 2], [30, -4], [30, 48], [-30, 48], [-30, -4], [-42, 2], [-54, -24]]), C.red);
    ink(ctx, (c) => { c.moveTo(-18, -44); c.quadraticCurveTo(0, -24, 18, -44); }, 6);
    ink(ctx, spiral(0, 14, 14, 1, 0, 1.3), 6);
  },
  quests: (ctx) => {
    solid(ctx, box(-36, -46, 72, 92, 4), C.paperDeep);
    for (const y of [-48, 46]) solid(ctx, box(-48, y - 8, 96, 18, 8), C.red);
    for (const y of [-18, 2, 22]) ink(ctx, poly([[-20, y], [20, y]], false), 6);
  },
  rename: (ctx) => at(ctx, 0, 0, 1, () => {
    solid(ctx, box(-11, -58, 22, 62, 6), C.gold);
    solid(ctx, box(-13, 2, 26, 14, 2), C.red);
    solid(ctx, (c) => { c.moveTo(-13, 16); c.quadraticCurveTo(-14, 36, 0, 58); c.quadraticCurveTo(14, 36, 13, 16); c.closePath(); }, C.ink);
  }, 0.7),

  brokenVase: (ctx) => {
    solid(ctx, poly([[-38, -6], [-20, 8], [-6, -8], [8, 8], [22, -6], [40, 4], [40, 30], [22, 52], [-22, 52], [-40, 30]]), C.leaf);
    ink(ctx, spiral(0, 30, 12, 1, 0, 1.2), 5.5);
    at(ctx, -10, -36, 1, () => solid(ctx, poly([[-24, -14], [24, -14], [17, 2], [6, 13], [-4, 2], [-16, 11]]), C.leaf), -0.35);
    solid(ctx, poly([[34, -44], [54, -34], [38, -20]]), C.leaf);
  },
  lostCoin: (ctx) => {
    solid(ctx, ellipse(0, 0, 52), C.gold);
    ink(ctx, ellipse(0, 0, 37), 5);
    solid(ctx, box(-14, -14, 28, 28, 2), C.paper);
  },
  angryCat: (ctx) => {
    solid(ctx, poly([[-48, -52], [-16, -34], [16, -34], [48, -52], [52, 10], [32, 44], [-32, 44], [-52, 10]]), C.copper);
    for (const x of [-12, 0, 12]) ink(ctx, poly([[x, -32], [x, -20]], false), 6);
    for (const side of [-1, 1]) {
      solid(ctx, poly([[side * 38, -14], [side * 10, 0], [side * 16, 13], [side * 36, 10]]), C.white, 6);
      shape(ctx, ellipse(side * 23, 4, 4, 6), { fill: C.ink, stroke: null });
    }
    ink(ctx, poly([[-17, 34], [-8, 24], [0, 33], [8, 24], [17, 34]], false), 6);
    shape(ctx, poly([[-7, 13], [7, 13], [0, 21]]), { fill: C.red, width: 4 });
  },
  suddenRain: (ctx) => {
    for (const [x, y] of [[-30, 26], [2, 34], [34, 26]] as const) ink(ctx, poly([[x, y], [x - 9, y + 22]], false), 9);
    solid(ctx, (c) => {
      c.moveTo(-36, 14);
      c.arc(-34, -8, 22, Math.PI / 2, Math.PI * 1.4);
      c.arc(-4, -24, 28, Math.PI * 1.1, Math.PI * 1.85);
      c.arc(34, -8, 22, Math.PI * 1.45, Math.PI / 2);
      c.closePath();
    }, C.stonePale);
    ink(ctx, spiral(-4, -18, 15, 1, 0.5, 1.3), 6);
  },
  foodTruck: (ctx) => {
    for (const x of [-38, 38]) ink(ctx, poly([[x, -26], [x, 10]], false), 7);
    solid(ctx, poly([[-56, -24], [-40, -52], [40, -52], [56, -24]]), C.red);
    solid(ctx, box(-50, 2, 100, 34, 4), C.gold);
    solid(ctx, (c) => { c.ellipse(0, 2, 20, 15, 0, Math.PI, 0); c.closePath(); }, C.white, 6);
    ink(ctx, spiral(0, 20, 9, 1, 0, 1.2), 5);
    for (const x of [-28, 28]) { solid(ctx, ellipse(x, 42, 14), C.pale, 7); shape(ctx, ellipse(x, 42, 4), { fill: C.ink, stroke: null }); }
  },

  streak: (ctx) => {
    solid(ctx, (c) => { c.moveTo(0, 54); c.bezierCurveTo(-44, 52, -50, 10, -24, -18); c.quadraticCurveTo(-20, 0, -8, 4); c.bezierCurveTo(-14, -24, 2, -44, 6, -60);
      c.bezierCurveTo(24, -36, 48, -14, 42, 20); c.bezierCurveTo(38, 44, 22, 54, 0, 54); c.closePath(); }, C.red);
    solid(ctx, (c) => { c.moveTo(2, 48); c.bezierCurveTo(-20, 46, -22, 20, -6, 6); c.quadraticCurveTo(0, 18, 8, 16); c.bezierCurveTo(6, 2, 12, -6, 14, -14);
      c.bezierCurveTo(26, 4, 28, 20, 24, 32); c.bezierCurveTo(20, 44, 12, 48, 2, 48); c.closePath(); }, C.gold, 5.5);
  },
  gift: (ctx) => {
    solid(ctx, box(-42, -6, 84, 56, 4), C.red);
    solid(ctx, box(-50, -24, 100, 22, 4), C.red);
    solid(ctx, box(-9, -24, 18, 74, 2), C.gold, 5.5);
    for (const side of [-1, 1]) solid(ctx, (c) => { c.moveTo(0, -24); c.bezierCurveTo(side * 12, -56, side * 44, -52, side * 30, -34); c.quadraticCurveTo(side * 18, -26, 0, -24); c.closePath(); }, C.gold, 5.5);
  },
  shuttlecock: (ctx) => {
    for (const [angle, fill] of [[-0.5, C.leaf], [0.5, C.red], [0, C.white]] as const) {
      at(ctx, 0, 14, 1, () => solid(ctx, (c) => { c.moveTo(-6, 0); c.bezierCurveTo(-26, -40, -16, -66, 0, -70); c.bezierCurveTo(16, -66, 26, -40, 6, 0); c.closePath(); }, fill, 5.5), angle);
    }
    solid(ctx, box(-24, 14, 48, 14, 6), C.gold);
    solid(ctx, box(-20, 28, 40, 14, 6), C.gold);
    ink(ctx, poly([[-10, 21], [10, 21]], false), 4);
  },
  spinningTop: (ctx) => {
    solid(ctx, box(-7, -58, 14, 26, 5), C.copper);
    solid(ctx, (c) => { c.moveTo(-46, -30); c.quadraticCurveTo(0, -48, 46, -30); c.bezierCurveTo(44, 4, 14, 28, 0, 56); c.bezierCurveTo(-14, 28, -44, 4, -46, -30); c.closePath(); }, C.copper);
    for (const [y, w] of [[-24, 40], [-6, 34]] as const) shape(ctx, (c) => { c.moveTo(-w, y); c.quadraticCurveTo(0, y - 12, w, y); }, { stroke: C.red, width: 7 });
    ink(ctx, spiral(0, 10, 9, 1, 0, 1.2), 5);
  },
  rattanBall: (ctx) => {
    solid(ctx, ellipse(0, 4, 50), C.gold);
    const holes = [[0, 4, 11], ...Array.from({ length: 6 }, (_, i) => [29 * Math.cos(i * 1.047), 4 + 29 * Math.sin(i * 1.047), 8.5])] as const;
    for (const [x, y, r] of holes) shape(ctx, poly(Array.from({ length: 5 }, (_, k) => [x + r * Math.cos(k * 1.257 - 1.57), y + r * Math.sin(k * 1.257 - 1.57)] as const)), { fill: C.paperDeep, width: 4.5 });
  },

  deer: (ctx) => {
    for (const side of [-1, 1]) {
      ink(ctx, (c) => { c.moveTo(side * 14, -24); c.quadraticCurveTo(side * 26, -50, side * 22, -64); c.moveTo(side * 21, -44); c.lineTo(side * 40, -54); c.moveTo(side * 24, -56); c.lineTo(side * 8, -64); }, 8);
      shape(ctx, (c) => { c.moveTo(side * 14, -24); c.quadraticCurveTo(side * 26, -50, side * 22, -64); c.moveTo(side * 21, -44); c.lineTo(side * 40, -54); c.moveTo(side * 24, -56); c.lineTo(side * 8, -64); }, { stroke: C.copper, width: 3.5 });
      solid(ctx, ellipse(side * 34, -16, 13), C.copper, 6);
    }
    solid(ctx, (c) => { c.moveTo(-26, -24); c.bezierCurveTo(-34, 10, -18, 48, 0, 54); c.bezierCurveTo(18, 48, 34, 10, 26, -24); c.quadraticCurveTo(0, -36, -26, -24); c.closePath(); }, C.copper);
    for (const [x, y] of [[-12, 0], [14, 10], [-2, 22]] as const) shape(ctx, ellipse(x, y, 4), { fill: C.paperDeep, stroke: null });
    for (const side of [-1, 1]) shape(ctx, ellipse(side * 13, -8, 4.5), { fill: C.ink, stroke: null });
    shape(ctx, ellipse(0, 42, 7), { fill: C.ink, stroke: null });
  },
  gourd: (ctx) => {
    solid(ctx, (c) => { c.moveTo(0, -40); c.bezierCurveTo(-26, -40, -24, -8, -12, -2); c.bezierCurveTo(-48, 6, -46, 58, 0, 58); c.bezierCurveTo(46, 58, 48, 6, 12, -2); c.bezierCurveTo(24, -8, 26, -40, 0, -40); c.closePath(); }, C.gold);
    solid(ctx, box(-6, -56, 12, 18, 4), C.copper, 6);
    solid(ctx, (c) => { c.moveTo(6, -50); c.bezierCurveTo(24, -66, 46, -56, 40, -44); c.bezierCurveTo(28, -40, 16, -42, 6, -50); c.closePath(); }, C.leaf, 6);
    shape(ctx, (c) => { c.moveTo(-22, 22); c.quadraticCurveTo(-22, 40, -8, 46); }, { stroke: C.paper, width: 5 });
  },
  crab: (ctx) => {
    for (const side of [-1, 1]) {
      for (const y of [8, 20, 32]) ink(ctx, (c) => { c.moveTo(side * 30, y); c.quadraticCurveTo(side * 50, y - 4, side * 56, y + 10); }, 7);
      solid(ctx, (c) => { c.moveTo(side * 22, -16); c.quadraticCurveTo(side * 36, -34, side * 34, -44); c.bezierCurveTo(side * 56, -50, side * 62, -30, side * 48, -22); c.lineTo(side * 40, -32); c.quadraticCurveTo(side * 36, -18, side * 26, -8); c.closePath(); }, C.red, 6);
    }
    solid(ctx, (c) => { c.moveTo(-40, 8); c.bezierCurveTo(-40, -26, 40, -26, 40, 8); c.bezierCurveTo(40, 36, -40, 36, -40, 8); c.closePath(); }, C.red);
    for (const side of [-1, 1]) { ink(ctx, poly([[side * 10, -18], [side * 12, -30]], false), 5); solid(ctx, ellipse(side * 12, -32, 5), C.white, 4); }
    shape(ctx, (c) => { c.moveTo(-18, 4); c.quadraticCurveTo(0, 14, 18, 4); }, { stroke: C.gold, width: 4.5 });
  },
  shrimp: (ctx) => {
    ink(ctx, (c) => { c.moveTo(-24, -34); c.quadraticCurveTo(-10, -62, 30, -58); c.moveTo(-18, -38); c.quadraticCurveTo(10, -50, 44, -40); }, 4.5);
    solid(ctx, (c) => {
      c.moveTo(-38, -24); c.bezierCurveTo(-22, -46, 30, -40, 40, -8); c.bezierCurveTo(48, 20, 30, 44, 6, 44); c.lineTo(-6, 58); c.lineTo(-18, 40);
      c.bezierCurveTo(4, 36, 22, 22, 18, 2); c.bezierCurveTo(14, -16, -14, -18, -38, -24); c.closePath();
    }, C.copper);
    for (const [a, b] of [[[6, -30], [10, -14]], [[24, -22], [18, -2]], [[34, 4], [18, 12]], [[30, 26], [14, 24]]] as const) ink(ctx, poly([a, b], false), 4);
    solid(ctx, ellipse(-22, -28, 5), C.ink, 3);
  },
  lionDance: (ctx) => {
    solid(ctx, (c) => { c.moveTo(-52, -6); c.bezierCurveTo(-54, -54, 54, -54, 52, -6); c.bezierCurveTo(52, 30, 30, 46, 0, 46); c.bezierCurveTo(-30, 46, -52, 30, -52, -6); c.closePath(); }, C.red);
    solid(ctx, (c) => { c.moveTo(-10, -44); c.lineTo(0, -64); c.lineTo(10, -44); c.closePath(); }, C.gold, 6);
    solid(ctx, (c) => { c.moveTo(-44, -18); c.quadraticCurveTo(0, -42, 44, -18); c.quadraticCurveTo(0, -28, -44, -18); c.closePath(); }, C.gold, 5);
    for (const side of [-1, 1]) { solid(ctx, ellipse(side * 20, -4, 12), C.white, 5); shape(ctx, ellipse(side * 20, -3, 5.5), { fill: C.ink, stroke: null }); }
    solid(ctx, ellipse(0, 16, 11), C.gold, 5);
    solid(ctx, (c) => { c.moveTo(-30, 30); c.quadraticCurveTo(0, 22, 30, 30); c.quadraticCurveTo(22, 58, 0, 60); c.quadraticCurveTo(-22, 58, -30, 30); c.closePath(); }, C.white, 6);
    shape(ctx, (c) => { c.moveTo(-14, 36); c.quadraticCurveTo(0, 44, 14, 36); }, { stroke: C.red, width: 5 });
  },

  trip: (ctx) => { // a cloth bundle on a stick
    ink(ctx, poly([[-50, 50], [44, -44]], false), 14);
    shape(ctx, poly([[-50, 50], [44, -44]], false), { stroke: C.copper, width: 6 });
    solid(ctx, (c) => { c.moveTo(18, -20); c.bezierCurveTo(-24, -20, -22, 34, 14, 40); c.bezierCurveTo(50, 40, 62, -4, 18, -20); c.closePath(); }, C.red);
    for (const [x, y] of [[4, 6], [24, 2], [14, 22], [34, 18]] as const) shape(ctx, ellipse(x, y, 4.5), { fill: C.paper, stroke: null });
    for (const side of [-1, 1]) solid(ctx, (c) => { c.moveTo(18, -20); c.quadraticCurveTo(18 + side * 12, -48, 18 + side * 28, -34); c.quadraticCurveTo(18 + side * 24, -18, 18, -20); c.closePath(); }, C.red, 6);
  },
  album: (ctx) => {
    at(ctx, -8, -4, 1, () => solid(ctx, box(-36, -42, 72, 84, 5), C.leaf), -0.16);
    at(ctx, 6, 2, 1, () => {
      solid(ctx, box(-36, -44, 72, 88, 4), C.white);
      solid(ctx, box(-26, -34, 52, 48, 2), C.gold, 5);
      shape(ctx, ellipse(10, -20, 8), { fill: C.red, stroke: null });
      shape(ctx, (c) => { c.moveTo(-24, 12); c.lineTo(-24, 0); c.lineTo(-8, -14); c.lineTo(6, 4); c.lineTo(14, -4); c.lineTo(24, 6); c.lineTo(24, 12); c.closePath(); }, { fill: C.leaf, width: 3.5 });
      shape(ctx, heart(0, 29, 7), { fill: C.red, stroke: null });
    }, 0.08);
  },
  first: medal(C.gold, C.red),
  second: medal(C.stonePale, C.leaf),
  third: medal(C.copper, C.paperDeep),
} satisfies Record<string, Draw>;

/** A close-up of a young animal, clipped below the chin. */
const speciesIcon = (species: Species): Draw => (ctx) => at(ctx, 0, 26, 1, () => {
  ctx.beginPath();
  ctx.rect(-70, -100, 140, 90);
  ctx.rect(-49, -11, 98, 29); // narrower below the ears, so no tail peeks in
  ctx.clip();
  drawCreature(ctx, species, 'teen', 'normal');
});

/** Moves and scales each item from its place on the pet to the middle of an icon. */
const ITEM_FRAME: Record<ItemId, readonly [x: number, y: number, scale: number]> = {
  partyHat: [0, -70, 1.75], conicalHat: [0, -58, 1.05], beanie: [0, -61, 1.2], helmet: [0, -54, 1.15], turban: [0, -60, 1.15],
  lotusCrown: [0, -58, 1.15], royalCrown: [0, -65, 1.2],
  eyePatch: [1, -24, 1.2], roundGlasses: [0, -22, 1.15], sunglasses: [0, -22, 1.15], heartGlasses: [0, -22, 1.15],
  checkScarf: [0, 34, 1.35], bowTie: [0, 25, 1.75], flowerGarland: [0, 24, 1.25], pearlNecklace: [0, 28, 1.35],
  raincoat: [0, 29, 1.05], overalls: [0, 28, 1.25], starShirt: [0, 27, 1.25], brocadeVest: [0, 27, 1.2],
  backpack: [48, 12, 1.5], kite: [-72, -30, 1.02], cape: [0, 28, 0.78], wings: [0, 0, 0.64],
  palmFan: [-68, 16, 1.4], balloon: [-72, -20, 0.92], milkTea: [-56, 18, 1.5], starLantern: [-70, 10, 1.45],
  aoDai: [0, 34, 0.98], redEnvelope: [-66, 14, 1.6], banhChung: [-68, 24, 1.55],
  lotusLeaf: [0, -56, 0.98], divingMask: [6, -28, 1.0], woolSweater: [0, 27, 1.2], courtRobe: [0, 32, 0.92],
  fruitBasket: [52, 2, 1.35], bambooBasket: [52, -2, 1.1], silkLantern: [-70, 4, 1.15], seaBubbles: [0, 4, 1.35],
  hearts: [0, 8, 1.25], blossoms: [2, 8, 1.35], fireflies: [0, 4, 1.4],
};

const SPECIES_ICONS = Object.fromEntries(SPECIES.map((species) => [species, speciesIcon(species)])) as Record<Species, Draw>;

export type IconId = keyof typeof ICONS | ItemId | Species | SouvenirId;
export const ICON_IDS: IconId[] = [...(Object.keys(ICONS) as (keyof typeof ICONS)[]), ...ITEM_IDS, ...SPECIES, ...SOUVENIR_IDS];

function draw(ctx: Ctx, id: IconId): void {
  if (id in ICONS) return ICONS[id as keyof typeof ICONS](ctx);
  if (id in SPECIES_ICONS) return SPECIES_ICONS[id as Species](ctx);
  if (id in SOUVENIR_ART) return SOUVENIR_ART[id as SouvenirId](ctx);
  const item = id as ItemId;
  const [x, y, scale] = ITEM_FRAME[item];
  at(ctx, -x * scale, -y * scale, scale, () => ITEM_ART[item](ctx));
}

export function drawIcon(ctx: Ctx, id: IconId, x: number, y: number, size: number): void {
  at(ctx, x, y, size / SIZE, () => draw(ctx, id));
}

export function renderIcon(id: IconId, size = SIZE): Buffer {
  const canvas = createCanvas(size, size);
  // Slightly smaller than the canvas, to leave room for the rim.
  withRim(canvas.getContext('2d'), size, size * 0.032, (ctx) => drawIcon(ctx, id, size / 2, size / 2, size * 0.9));
  return canvas.toBuffer('image/png');
}

/** The bot's profile picture. Discord crops it to a circle, so the subject stays inside one. */
export function renderAvatar(size = 1024): Buffer {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  at(ctx, size / 2, size / 2, size / 256, () => {
    shape(ctx, (c) => c.rect(-128, -128, 256, 256), { fill: C.red, stroke: null });
    shape(ctx, ellipse(0, 0, 108), { fill: C.paperDeep, width: 5 });
    at(ctx, -5, 8, 1.22, () => drawCreature(ctx, 'dog', 'legend', 'normal'));
  });
  grain(ctx, 0, 0, size, size);
  return canvas.toBuffer('image/png');
}
