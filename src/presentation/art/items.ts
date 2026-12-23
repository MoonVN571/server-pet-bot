import type { ItemId, Outfit } from '../../domain/wardrobe.ts';
import { at, box, COLORS as C, ellipse, heart, poly, shape, spiral, type Ctx, type Path } from './brush.ts';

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

  // Head
  partyHat: (ctx) => {
    print(ctx, poly([[-25, -44], [0, -92], [25, -44]]), C.red, 5.5);
    for (const [a, b] of [[[-18, -56], [12, -66]], [[-10, -72], [7, -77]]] as const) shape(ctx, poly([a, b], false), { stroke: C.gold, width: 5 });
    print(ctx, ellipse(0, -93, 8), C.gold, 4.5);
  },
  beanie: (ctx) => {
    print(ctx, (c) => { c.moveTo(-40, -38); c.bezierCurveTo(-40, -84, 40, -84, 40, -38); c.closePath(); }, C.leaf, 6);
    for (const x of [-18, 0, 18]) shape(ctx, (c) => { c.moveTo(x, -48); c.quadraticCurveTo(x * 1.02, -62, x * 0.6, -70); }, { width: 3 });
    print(ctx, box(-45, -48, 90, 16, 7), C.paperDeep, 5.5);
    print(ctx, ellipse(0, -78, 11), C.paperDeep);
  },
  helmet: (ctx) => {
    print(ctx, (c) => { c.moveTo(-48, -34); c.bezierCurveTo(-52, -88, 52, -88, 48, -34); c.closePath(); }, C.gold, 6);
    print(ctx, (c) => { c.moveTo(-50, -36); c.quadraticCurveTo(0, -50, 50, -36); c.quadraticCurveTo(0, -24, -50, -36); c.closePath(); }, C.ink, 4);
    shape(ctx, (c) => { c.moveTo(-9, -73); c.lineTo(-11, -44); c.moveTo(9, -73); c.lineTo(11, -44); }, { width: 4 });
  },
  turban: (ctx) => {
    for (const [y, w, fill] of [[-42, 47, C.red], [-54, 44, C.red], [-65, 36, C.red]] as const) {
      print(ctx, (c) => { c.moveTo(-w, y); c.quadraticCurveTo(0, y - 20, w, y); c.quadraticCurveTo(w + 4, y + 8, w - 4, y + 11); c.quadraticCurveTo(0, y - 8, -w + 4, y + 11); c.quadraticCurveTo(-w - 4, y + 8, -w, y); c.closePath(); }, fill, 5);
    }
    print(ctx, ellipse(0, -61, 7), C.gold, 4);
  },
  royalCrown: (ctx) => {
    print(ctx, poly([[-34, -40], [-42, -78], [-19, -60], [0, -90], [19, -60], [42, -78], [34, -40]]), C.gold, 6);
    print(ctx, box(-37, -48, 74, 14, 4), C.gold, 5);
    for (const [x, y, fill] of [[-42, -80, C.red], [0, -92, C.red], [42, -80, C.red], [-18, -41, C.leaf], [0, -41, C.red], [18, -41, C.leaf]] as const) shape(ctx, ellipse(x, y, 5), { fill, width: 3.5 });
  },

  // Eyes
  eyePatch: (ctx) => {
    shape(ctx, (c) => { c.moveTo(-44, -34); c.quadraticCurveTo(0, -46, 46, -6); }, { width: 5 });
    shape(ctx, (c) => { c.moveTo(4, -33); c.lineTo(37, -31); c.quadraticCurveTo(39, -6, 21, -4); c.quadraticCurveTo(4, -8, 4, -33); c.closePath(); }, { fill: C.ink, width: 5 });
    shape(ctx, (c) => { c.moveTo(14, -26); c.lineTo(27, -13); c.moveTo(27, -26); c.lineTo(14, -13); }, { stroke: C.paper, width: 3.5 });
  },
  roundGlasses: (ctx) => {
    for (const side of [-1, 1]) {
      shape(ctx, ellipse(side * 20, -21, 17), { width: 7.5 });
      shape(ctx, ellipse(side * 20, -21, 17), { stroke: C.gold, width: 3 });
      shape(ctx, poly([[side * 38, -24], [side * 50, -29]], false), { width: 5 });
    }
    shape(ctx, (c) => { c.moveTo(-4, -23); c.quadraticCurveTo(0, -27, 4, -23); }, { width: 5 });
  },
  heartGlasses: (ctx) => {
    for (const side of [-1, 1]) {
      shape(ctx, poly([[side * 36, -26], [side * 50, -31]], false), { width: 5 });
      print(ctx, heart(side * 21, -21, 15), C.red, 5);
      shape(ctx, poly([[side * 21 - 9, -25], [side * 21 - 5, -29]], false), { stroke: C.paper, width: 4 });
    }
    shape(ctx, poly([[-5, -24], [5, -24]], false), { width: 5.5 });
  },

  // Neck
  flowerGarland: (ctx) => {
    [-34, -20, -6, 8, 22, 35].forEach((x, i) => {
      const y = 31 - (x * x) / 80;
      for (let p = 0; p < 5; p++) shape(ctx, ellipse(x + 6 * Math.cos(p * 1.257), y + 6 * Math.sin(p * 1.257), 5), { fill: i % 2 ? C.white : C.red, width: 2.8 });
      shape(ctx, ellipse(x, y, 4), { fill: C.gold, stroke: null });
    });
  },
  pearlNecklace: (ctx) => {
    for (const x of [-36, -26, -15, 15, 26, 36]) print(ctx, ellipse(x, 27 - (x * x) / 90, 6), C.white, 3.8);
    print(ctx, poly([[0, 20], [11, 32], [0, 46], [-11, 32]]), C.leaf, 4.5);
    shape(ctx, poly([[-4, 31], [0, 26]], false), { stroke: C.white, width: 3 });
  },

  // Body
  raincoat: (ctx) => {
    print(ctx, (c) => { c.moveTo(-33, 4); c.bezierCurveTo(-52, 26, -56, 44, -54, 52); c.quadraticCurveTo(0, 60, 54, 52); c.bezierCurveTo(56, 44, 52, 26, 33, 4); c.closePath(); }, C.gold, 6);
    shape(ctx, poly([[0, 12], [0, 54]], false), { width: 4 });
    for (const y of [28, 42]) shape(ctx, ellipse(8, y, 3.5), { fill: C.ink, stroke: null });
    for (const side of [-1, 1]) shape(ctx, (c) => { c.moveTo(side * 22, 40); c.lineTo(side * 36, 38); }, { width: 4 });
  },
  overalls: (ctx) => {
    for (const side of [-1, 1]) shape(ctx, poly([[side * 28, 8], [side * 15, 30]], false), { width: 13 });
    for (const side of [-1, 1]) shape(ctx, poly([[side * 28, 8], [side * 15, 30]], false), { stroke: C.leaf, width: 6 });
    print(ctx, (c) => { c.moveTo(-20, 25); c.lineTo(20, 25); c.lineTo(22, 37); c.quadraticCurveTo(40, 37, 43, 49); c.lineTo(-43, 49); c.quadraticCurveTo(-40, 37, -22, 37); c.closePath(); }, C.leaf, 5.5);
    shape(ctx, box(-10, 34, 20, 11, 3), { width: 3.5 });
    for (const side of [-1, 1]) shape(ctx, ellipse(side * 15, 29, 4), { fill: C.gold, width: 3 });
  },
  starShirt: (ctx) => {
    print(ctx, (c) => { c.moveTo(-31, 4); c.bezierCurveTo(-42, 26, -44, 40, -43, 49); c.lineTo(43, 49); c.bezierCurveTo(44, 40, 42, 26, 31, 4); c.closePath(); }, C.red, 6);
    print(ctx, star(0, 33, 15), C.gold, 3.5);
  },

  aoDai: (ctx) => {
    print(ctx, (c) => {
      c.moveTo(-28, 2); c.bezierCurveTo(-40, 20, -44, 32, -42, 42); c.lineTo(-24, 42); c.lineTo(-20, 70); c.lineTo(20, 70); c.lineTo(24, 42); c.lineTo(42, 42);
      c.bezierCurveTo(44, 32, 40, 20, 28, 2); c.closePath();
    }, C.red, 6);
    print(ctx, box(-20, -2, 40, 11, 4), C.gold, 4.5);
    shape(ctx, (c) => { c.moveTo(-14, 9); c.quadraticCurveTo(10, 14, 22, 30); }, { stroke: C.gold, width: 4.5 });
    for (const [x, y] of [[-26, 28], [26, 32], [0, 56]] as const) shape(ctx, spiral(x, y, 6, 1, 1), { stroke: C.gold, width: 3.2 });
  },

  // Back, drawn behind the body
  backpack: (ctx) => {
    print(ctx, box(22, -14, 46, 62, 14), C.leaf, 6);
    print(ctx, box(34, 16, 38, 26, 8), C.paperDeep, 5);
    shape(ctx, poly([[53, 16], [53, 26]], false), { width: 4.5 });
    shape(ctx, (c) => c.arc(48, -16, 9, Math.PI, 0), { width: 5.5 });
  },
  kite: (ctx) => {
    shape(ctx, (c) => { c.moveTo(-36, 30); c.quadraticCurveTo(-64, 6, -72, -32); }, { width: 3 });
    print(ctx, poly([[-72, -84], [-44, -54], [-72, -20], [-100, -54]]), C.red, 5.5);
    shape(ctx, (c) => { c.moveTo(-72, -84); c.lineTo(-72, -20); c.moveTo(-100, -54); c.lineTo(-44, -54); }, { width: 3 });
    print(ctx, ellipse(-72, -54, 8), C.gold, 4);
    shape(ctx, (c) => { c.moveTo(-72, -20); c.bezierCurveTo(-90, -6, -66, 6, -84, 22); }, { stroke: C.gold, width: 5 });
  },
  cape: (ctx) => {
    print(ctx, (c) => {
      c.moveTo(-30, -4); c.bezierCurveTo(-62, 14, -72, 44, -74, 58); c.quadraticCurveTo(-58, 50, -46, 60); c.lineTo(46, 60); c.quadraticCurveTo(58, 50, 74, 58);
      c.bezierCurveTo(72, 44, 62, 14, 30, -4); c.closePath();
    }, C.red, 6);
    for (const side of [-1, 1]) shape(ctx, (c) => { c.moveTo(side * 46, 14); c.quadraticCurveTo(side * 58, 32, side * 60, 48); }, { stroke: C.gold, width: 4 });
  },
  wings: (ctx) => {
    for (const side of [-1, 1]) {
      print(ctx, (c) => {
        c.moveTo(side * 26, 26); c.bezierCurveTo(side * 40, -14, side * 66, -34, side * 92, -32); c.quadraticCurveTo(side * 94, -14, side * 82, -8);
        c.quadraticCurveTo(side * 88, 6, side * 72, 10); c.quadraticCurveTo(side * 74, 24, side * 56, 24); c.quadraticCurveTo(side * 44, 34, side * 26, 34); c.closePath();
      }, C.white, 5.5);
      for (const [x, y] of [[80, -8], [70, 9]] as const) shape(ctx, (c) => { c.moveTo(side * x, y); c.quadraticCurveTo(side * (x - 14), y - 2, side * (x - 24), y - 10); }, { width: 3.2 });
    }
  },

  // Held, in front on the left
  palmFan: (ctx) => {
    shape(ctx, poly([[-48, 52], [-58, 22]], false), { width: 10 });
    shape(ctx, poly([[-48, 52], [-58, 22]], false), { stroke: C.copper, width: 4 });
    print(ctx, (c) => { c.moveTo(-57, 30); c.bezierCurveTo(-92, 28, -96, -10, -70, -18); c.bezierCurveTo(-46, -22, -34, 8, -57, 30); c.closePath(); }, C.paperDeep, 5.5);
    for (const [x, y] of [[-84, 2], [-70, -10], [-53, -4]] as const) shape(ctx, poly([[-58, 24], [x, y]], false), { width: 3 });
  },
  balloon: (ctx) => {
    shape(ctx, (c) => { c.moveTo(-46, 44); c.bezierCurveTo(-58, 24, -60, 0, -70, -22); }, { width: 3.2 });
    print(ctx, (c) => { c.moveTo(-70, -22); c.bezierCurveTo(-104, -34, -104, -80, -72, -80); c.bezierCurveTo(-40, -80, -40, -34, -70, -22); c.closePath(); }, C.red, 5.5);
    print(ctx, poly([[-76, -15], [-64, -15], [-70, -24]]), C.red, 4);
    shape(ctx, (c) => { c.moveTo(-88, -50); c.quadraticCurveTo(-88, -66, -78, -69); }, { stroke: C.white, width: 4.5 });
  },
  milkTea: (ctx) => {
    shape(ctx, poly([[-54, 8], [-48, -16], [-38, -18]], false), { width: 9 });
    shape(ctx, poly([[-54, 8], [-48, -16], [-38, -18]], false), { stroke: C.red, width: 4 });
    print(ctx, poly([[-76, 10], [-36, 10], [-41, 54], [-71, 54]]), C.copper, 5.5);
    print(ctx, box(-80, 3, 48, 11, 5), C.white, 4.5);
    for (const [x, y] of [[-65, 47], [-56, 49], [-47, 47], [-61, 39], [-51, 40]] as const) shape(ctx, ellipse(x, y, 3.8), { fill: C.ink, stroke: null });
  },
  starLantern: (ctx) => {
    shape(ctx, poly([[-42, 46], [-70, -22]], false), { width: 9 });
    shape(ctx, poly([[-42, 46], [-70, -22]], false), { stroke: C.copper, width: 4 });
    shape(ctx, ellipse(-72, 4, 30), { fill: 'rgba(227,163,44,.3)', stroke: null });
    print(ctx, star(-72, 4, 25), C.red, 5);
    shape(ctx, ellipse(-72, 5, 8), { fill: C.gold, width: 3.5 });
    for (const x of [-78, -66]) shape(ctx, poly([[x, 28], [x, 40]], false), { stroke: C.gold, width: 4 });
  },

  redEnvelope: (ctx) => {
    shape(ctx, poly([[-46, 46], [-58, 30]], false), { width: 9 });
    at(ctx, -66, 14, 1, () => {
      print(ctx, box(-17, -26, 34, 50, 4), C.red, 5.5);
      shape(ctx, (c) => { c.moveTo(-17, -12); c.lineTo(0, 0); c.lineTo(17, -12); }, { stroke: C.gold, width: 3.5 });
      print(ctx, ellipse(0, 4, 8), C.gold, 3.5);
      shape(ctx, box(-12, 12, 24, 6, 2), { fill: C.gold, stroke: null });
    }, -0.25);
  },
  banhChung: (ctx) => {
    shape(ctx, poly([[-46, 50], [-56, 38]], false), { width: 9 });
    at(ctx, -68, 24, 1, () => {
      print(ctx, box(-24, -22, 48, 44, 4), C.leaf, 6);
      for (const x of [-9, 9]) shape(ctx, poly([[x, -22], [x, 22]], false), { stroke: C.paperDeep, width: 5 });
      for (const y of [-8, 8]) shape(ctx, poly([[-24, y], [24, y]], false), { stroke: C.paperDeep, width: 5 });
      shape(ctx, (c) => { c.moveTo(-9, -22); c.quadraticCurveTo(-4, -34, 4, -30); }, { stroke: C.paperDeep, width: 4 });
    }, 0.12);
  },

  // Trip rewards
  lotusLeaf: (ctx) => {
    print(ctx, (c) => {
      c.moveTo(-60, -34); c.bezierCurveTo(-50, -62, -26, -76, 0, -76); c.bezierCurveTo(26, -76, 50, -62, 60, -34);
      c.quadraticCurveTo(46, -42, 36, -32); c.quadraticCurveTo(24, -42, 12, -34); c.quadraticCurveTo(0, -42, -12, -34); c.quadraticCurveTo(-24, -42, -36, -32); c.quadraticCurveTo(-46, -42, -60, -34); c.closePath();
    }, C.leaf, 6);
    for (const x of [-40, -20, 0, 20, 40]) shape(ctx, (c) => { c.moveTo(0, -72); c.quadraticCurveTo(x * 0.7, -62, x, -44); }, { stroke: C.paperDeep, width: 3 });
    shape(ctx, (c) => { c.moveTo(0, -76); c.quadraticCurveTo(2, -88, 12, -92); }, { width: 9 });
    shape(ctx, (c) => { c.moveTo(0, -76); c.quadraticCurveTo(2, -88, 12, -92); }, { stroke: C.leaf, width: 4 });
  },
  divingMask: (ctx) => {
    for (const side of [-1, 1]) shape(ctx, poly([[side * 38, -24], [side * 52, -28]], false), { width: 8 });
    shape(ctx, (c) => { c.moveTo(34, -4); c.quadraticCurveTo(62, 2, 60, -30); c.lineTo(58, -66); }, { width: 12 });
    shape(ctx, (c) => { c.moveTo(34, -4); c.quadraticCurveTo(62, 2, 60, -30); c.lineTo(58, -66); }, { stroke: C.gold, width: 6 });
    print(ctx, (c) => { c.moveTo(-34, -42); c.lineTo(34, -42); c.quadraticCurveTo(46, -26, 36, -6); c.quadraticCurveTo(18, -2, 8, -12); c.quadraticCurveTo(0, -18, -8, -12); c.quadraticCurveTo(-18, -2, -36, -6); c.quadraticCurveTo(-46, -26, -34, -42); c.closePath(); }, C.gold, 5.5);
    shape(ctx, (c) => { c.moveTo(-30, -36); c.lineTo(30, -36); c.quadraticCurveTo(37, -24, 31, -12); c.quadraticCurveTo(18, -9, 10, -18); c.quadraticCurveTo(0, -25, -10, -18); c.quadraticCurveTo(-18, -9, -31, -12); c.quadraticCurveTo(-37, -24, -30, -36); c.closePath(); }, { fill: C.stonePale, width: 4 });
    for (const x of [-24, 12]) shape(ctx, poly([[x, -20], [x + 8, -31]], false), { stroke: C.white, width: 5 });
  },
  woolSweater: (ctx) => {
    const knit: Path = (c) => { c.moveTo(-31, 4); c.bezierCurveTo(-42, 26, -44, 40, -43, 49); c.lineTo(43, 49); c.bezierCurveTo(44, 40, 42, 26, 31, 4); c.closePath(); };
    print(ctx, knit, C.leaf, 6);
    shape(ctx, poly([[-38, 32], [-28, 23], [-18, 32], [-8, 23], [2, 32], [12, 23], [22, 32], [32, 23], [38, 30]], false), { stroke: C.paper, width: 5 });
    shape(ctx, poly([[-41, 41], [41, 41]], false), { stroke: C.red, width: 5 });
    print(ctx, box(-26, -2, 52, 13, 6), C.paperDeep, 5);
    for (const x of [-14, -2, 10]) shape(ctx, poly([[x, 1], [x, 8]], false), { width: 2.6 });
  },
  courtRobe: (ctx) => {
    print(ctx, (c) => { c.moveTo(-30, 2); c.bezierCurveTo(-50, 20, -58, 34, -58, 44); c.lineTo(-38, 48); c.lineTo(-40, 66); c.lineTo(40, 66); c.lineTo(38, 48); c.lineTo(58, 44); c.bezierCurveTo(58, 34, 50, 20, 30, 2); c.closePath(); }, C.gold, 6);
    print(ctx, box(-15, 0, 30, 40, 2), C.red, 5);
    for (const y of [10, 21, 32]) shape(ctx, ellipse(0, y, 3.6), { fill: C.paperDeep, stroke: null });
    for (const side of [-1, 1]) shape(ctx, spiral(side * 28, 30, 8, side, side < 0 ? Math.PI : 0), { stroke: C.red, width: 3.6 });
    for (const [y, color] of [[53, C.leaf], [60, C.red]] as const) shape(ctx, poly([[-38, y], [38, y]], false), { stroke: color, width: 5 });
  },
  fruitBasket: (ctx) => {
    for (const [x, y, r, fill] of [[40, -14, 13, C.gold], [62, -16, 13, C.red], [52, -28, 12, C.leaf], [74, -6, 10, C.gold]] as const) print(ctx, ellipse(x, y, r), fill, 4.5);
    print(ctx, poly([[24, -6], [84, -6], [76, 42], [32, 42]]), C.copper, 6);
    for (const y of [6, 18, 30]) shape(ctx, poly([[28, y], [81, y]], false), { width: 3 });
    for (const x of [40, 54, 68]) shape(ctx, poly([[x, -4], [x, 40]], false), { width: 3 });
  },
  bambooBasket: (ctx) => {
    for (const [x, turn] of [[40, -0.3], [54, 0.05], [68, 0.4]] as const) at(ctx, x, -34, 1, () => print(ctx, (c) => { c.moveTo(0, 8); c.quadraticCurveTo(-13, -10, 0, -30); c.quadraticCurveTo(13, -10, 0, 8); c.closePath(); }, C.leaf, 4.5), turn);
    print(ctx, poly([[22, -34], [86, -34], [74, 46], [34, 46]]), C.paperDeep, 6);
    for (let i = 0; i < 5; i++) {
      shape(ctx, poly([[26 + i * 12, -32], [38 + i * 8, 44]], false), { width: 2.8 });
      shape(ctx, poly([[25 + i * 1.8, -20 + i * 14], [83 - i * 1.8, -20 + i * 14]], false), { width: 2.8 });
    }
    print(ctx, box(18, -40, 72, 11, 5), C.copper, 5);
  },
  silkLantern: (ctx) => {
    shape(ctx, (c) => { c.moveTo(-42, 46); c.lineTo(-54, -44); c.lineTo(-70, -48); }, { width: 9 });
    shape(ctx, (c) => { c.moveTo(-42, 46); c.lineTo(-54, -44); c.lineTo(-70, -48); }, { stroke: C.copper, width: 4 });
    shape(ctx, ellipse(-74, -6, 38), { fill: 'rgba(227,163,44,.3)', stroke: null });
    shape(ctx, poly([[-74, -48], [-74, -30]], false), { width: 3.5 });
    print(ctx, ellipse(-74, -6, 25, 22), C.red, 5.5);
    for (const w of [9, 18]) shape(ctx, ellipse(-74, -6, w, 22), { stroke: C.gold, width: 3 });
    for (const y of [-29, 15]) print(ctx, box(-85, y, 22, 8, 3), C.gold, 4);
    for (const x of [-80, -74, -68]) shape(ctx, poly([[x, 25], [x, 40]], false), { stroke: C.red, width: 4 });
  },

  // Auras move around the pet; these are their emblems
  hearts: (ctx) => { for (const [x, y, s] of [[-18, 8, 17], [20, -12, 22], [22, 30, 11]] as const) print(ctx, heart(x, y, s), C.red, 5.5); },
  blossoms: (ctx) => { for (const [x, y, s] of [[-16, -10, 1.9], [24, 14, 1.4], [-14, 34, 1]] as const) at(ctx, x, y, s, () => blossom(ctx)); },
  seaBubbles: (ctx) => { for (const [x, y, r] of [[-14, 10, 24], [22, -16, 17], [20, 26, 10]] as const) bubble(ctx, x, y, r); },
  fireflies: (ctx) => { for (const [x, y, s] of [[-20, -14, 1.8], [22, -2, 1.4], [-4, 30, 1.2]] as const) at(ctx, x, y, s, () => firefly(ctx, 1)); },
};

function star(x: number, y: number, r: number): Path {
  return poly(Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const reach = i % 2 ? r * 0.45 : r;
    return [x + reach * Math.cos(angle), y + reach * Math.sin(angle)] as const;
  }));
}

function blossom(ctx: Ctx): void {
  for (let p = 0; p < 5; p++) shape(ctx, ellipse(7.5 * Math.cos(p * 1.257 - 1.57), 7.5 * Math.sin(p * 1.257 - 1.57), 6.2), { fill: C.gold, width: 2.8 });
  shape(ctx, ellipse(0, 0, 3.6), { fill: C.red, stroke: null });
}

function bubble(ctx: Ctx, x: number, y: number, r: number): void {
  shape(ctx, ellipse(x, y, r), { fill: 'rgba(195,200,189,.75)', width: 4 });
  shape(ctx, (c) => c.arc(x, y, r * 0.62, Math.PI, Math.PI * 1.5), { stroke: C.white, width: Math.max(2.5, r * 0.2) });
}

function firefly(ctx: Ctx, light: number): void {
  shape(ctx, ellipse(0, 0, 8 + 5 * light), { fill: `rgba(227,163,44,${0.2 + 0.3 * light})`, stroke: null });
  shape(ctx, ellipse(0, 0, 5.5), { fill: light > 0.5 ? C.white : C.gold, width: 3 });
}

/** Where auras float, around the pet: x, y and a phase, so they do not move in step. */
const AURA_SPOTS = [[-72, -52, 0], [66, -66, 3], [-84, 4, 5], [82, -14, 1], [-58, 46, 6], [74, 40, 4]] as const;

/** `tick` runs from 0 to `ticks` and then starts over. */
export function drawAura(ctx: Ctx, outfit: Readonly<Outfit>, tick: number, ticks: number): void {
  const { aura } = outfit;
  if (!aura) return;
  for (const [x, y, phase] of AURA_SPOTS) {
    const turn = ((tick + phase) % ticks) / ticks;
    const sway = Math.sin(turn * Math.PI * 2);
    if (aura === 'hearts') at(ctx, x + sway * 4, y - turn * 18, 1, () => print(ctx, heart(0, 0, 6 + 4 * Math.sin(turn * Math.PI)), C.red, 3.8));
    else if (aura === 'seaBubbles') bubble(ctx, x + sway * 5, y + 10 - turn * 26, 7 + (phase % 3) * 2);
    else if (aura === 'blossoms') at(ctx, x + sway * 7, y - 12 + turn * 26, 0.95, () => blossom(ctx), turn * 1.257);
    else at(ctx, x + sway * 6, y + Math.cos(turn * Math.PI * 2) * 5, 1, () => firefly(ctx, (sway + 1) / 2));
  }
}

export function drawWorn(ctx: Ctx, outfit: Readonly<Outfit>, slot: keyof Outfit): void {
  const item = outfit[slot];
  if (item) ITEM_ART[item](ctx);
}
