import type { SouvenirId } from '../../domain/places.ts';
import { at, box, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';

const solid = (ctx: Ctx, path: Path, fill: string, width = 7) => shape(ctx, path, { fill, width });
const ink = (ctx: Ctx, path: Path, width = 5) => shape(ctx, path, { width });
const tint = (ctx: Ctx, path: Path, stroke: string, width = 5) => shape(ctx, path, { stroke, width });
const dot = (ctx: Ctx, x: number, y: number, r: number, fill: string = C.ink) => shape(ctx, ellipse(x, y, r), { fill, stroke: null });

const petals = (ctx: Ctx, fill: string, tip: string, turns = [-0.95, 0.95, -0.5, 0.5, 0]) => {
  for (const turn of turns) at(ctx, 0, 28, 1.55, () => {
    solid(ctx, (c) => { c.moveTo(0, 6); c.quadraticCurveTo(-19, -16, 0, -46); c.quadraticCurveTo(19, -16, 0, 6); c.closePath(); }, fill, 4.6);
    shape(ctx, (c) => { c.moveTo(0, -43); c.quadraticCurveTo(-10, -29, 0, -21); c.quadraticCurveTo(10, -29, 0, -43); }, { fill: tip, stroke: null });
  }, turn);
};

const boat = (ctx: Ctx, fill: string) => {
  solid(ctx, (c) => { c.moveTo(-58, 4); c.quadraticCurveTo(-30, 22, 0, 22); c.quadraticCurveTo(30, 22, 58, 4); c.quadraticCurveTo(42, 46, 18, 48); c.lineTo(-18, 48); c.quadraticCurveTo(-42, 46, -58, 4); c.closePath(); }, fill);
  ink(ctx, (c) => { c.moveTo(-44, 24); c.quadraticCurveTo(0, 40, 44, 24); }, 4);
};

const pearl = (ctx: Ctx, fill: string, shine: string) => {
  // An open scallop: the ribbed upper shell stands behind the pearl.
  solid(ctx, (c) => { c.moveTo(-14, 16); c.lineTo(-50, -18); c.quadraticCurveTo(-54, -36, -38, -36); c.quadraticCurveTo(-34, -54, -18, -50); c.quadraticCurveTo(0, -66, 18, -50); c.quadraticCurveTo(34, -54, 38, -36); c.quadraticCurveTo(54, -36, 50, -18); c.lineTo(14, 16); c.closePath(); }, '#d98a9a');
  for (const [x, y] of [[-34, -26], [-17, -40], [0, -46], [17, -40], [34, -26]] as const) ink(ctx, poly([[x, y], [x * 0.25, 8]], false), 3.6);
  solid(ctx, (c) => { c.moveTo(-54, 14); c.quadraticCurveTo(0, 30, 54, 14); c.quadraticCurveTo(44, 54, 0, 54); c.quadraticCurveTo(-44, 54, -54, 14); c.closePath(); }, C.stonePale);
  for (const x of [-22, 0, 22]) ink(ctx, poly([[x, 32], [x * 0.7, 48]], false), 3.6);
  solid(ctx, ellipse(0, 6, 19), fill, 6);
  tint(ctx, (c) => c.arc(0, 6, 11, Math.PI, Math.PI * 1.5), shine, 5);
};

const jar = (ctx: Ctx, fill: string, lid: string) => {
  solid(ctx, (c) => { c.moveTo(-24, -28); c.bezierCurveTo(-46, -18, -42, 10, -42, 28); c.quadraticCurveTo(-42, 52, -22, 52); c.lineTo(22, 52); c.quadraticCurveTo(42, 52, 42, 28); c.bezierCurveTo(42, 10, 46, -18, 24, -28); c.closePath(); }, C.white);
  shape(ctx, (c) => { c.moveTo(-37, 4); c.lineTo(37, 4); c.lineTo(37, 30); c.quadraticCurveTo(37, 47, 21, 47); c.lineTo(-21, 47); c.quadraticCurveTo(-37, 47, -37, 30); c.closePath(); }, { fill, stroke: null });
  solid(ctx, box(-29, -48, 58, 20, 6), lid);
};

/** Souvenirs in the frame of an emoji: about -58 to 58 both ways. */
export const SOUVENIR_ART: Record<SouvenirId, (ctx: Ctx) => void> = {
  // Đồng Tháp
  lotusSeeds: (ctx) => {
    for (const [x, y, turn] of [[-24, -14, 0.4], [22, -22, -0.3], [-4, 20, 0.1], [34, 22, 0.7]] as const) at(ctx, x, y, 1, () => {
      solid(ctx, ellipse(0, 0, 17, 22), C.paperDeep, 6);
      solid(ctx, (c) => { c.moveTo(-9, -17); c.quadraticCurveTo(0, -30, 9, -17); c.quadraticCurveTo(0, -11, -9, -17); c.closePath(); }, C.leaf, 4.5);
    }, turn);
  },
  lotusPod: (ctx) => {
    ink(ctx, (c) => { c.moveTo(4, 20); c.quadraticCurveTo(10, 42, -4, 58); }, 13);
    tint(ctx, (c) => { c.moveTo(4, 20); c.quadraticCurveTo(10, 42, -4, 56); }, C.leaf, 6);
    solid(ctx, (c) => { c.moveTo(-50, -26); c.quadraticCurveTo(-40, 20, 0, 28); c.quadraticCurveTo(40, 20, 50, -26); c.closePath(); }, C.leaf);
    solid(ctx, ellipse(0, -26, 50, 20), '#7f9f63');
    for (const [x, y] of [[-28, -26], [-10, -34], [-10, -19], [10, -33], [10, -19], [29, -26]] as const) solid(ctx, ellipse(x, y, 6.5, 5), C.paperDeep, 3.5);
  },
  littleSampan: (ctx) => {
    ink(ctx, poly([[18, 14], [44, -52]], false), 9);
    tint(ctx, poly([[18, 14], [44, -52]], false), C.gold, 4);
    solid(ctx, (c) => { c.moveTo(-34, 14); c.quadraticCurveTo(-30, -26, -6, -26); c.quadraticCurveTo(16, -26, 20, 14); c.closePath(); }, C.paperDeep, 6);
    for (const x of [-20, -7, 6]) ink(ctx, (c) => { c.moveTo(x, 12); c.quadraticCurveTo(x, -10, x + 2, -22); }, 3);
    boat(ctx, C.copper);
  },
  goldenLotus: (ctx) => { petals(ctx, C.gold, C.red); ink(ctx, (c) => { c.moveTo(-34, 42); c.quadraticCurveTo(0, 56, 34, 42); }, 6); },

  // Hội An
  paperLantern: (ctx) => {
    ink(ctx, poly([[0, -58], [0, -42]], false), 6);
    solid(ctx, ellipse(0, -4, 44, 34), C.red);
    for (const w of [14, 30]) tint(ctx, ellipse(0, -4, w, 34), C.gold, 4);
    for (const y of [-44, 24]) solid(ctx, box(-17, y, 34, 12, 4), C.gold, 6);
    for (const x of [-9, 0, 9]) tint(ctx, poly([[x, 38], [x, 57]], false), C.red, 5.5);
  },
  clayToy: (ctx) => { // a tò he figure on its stick
    ink(ctx, poly([[0, 20], [0, 60]], false), 10);
    tint(ctx, poly([[0, 20], [0, 58]], false), C.gold, 4.5);
    solid(ctx, (c) => { c.moveTo(-20, 28); c.bezierCurveTo(-34, 6, -26, -10, 0, -10); c.bezierCurveTo(26, -10, 34, 6, 20, 28); c.closePath(); }, C.leaf);
    solid(ctx, ellipse(0, -26, 23), C.paper);
    for (const side of [-1, 1]) { solid(ctx, ellipse(side * 19, -46, 9), C.red, 5); solid(ctx, ellipse(side * 27, 10, 9), C.gold, 5); dot(ctx, side * 9, -27, 3.6); }
    tint(ctx, (c) => { c.moveTo(-6, -17); c.quadraticCurveTo(0, -12, 6, -17); }, C.red, 4);
  },
  potteryCup: (ctx) => {
    ink(ctx, (c) => c.arc(40, 2, 17, -1.4, 1.4), 15);
    tint(ctx, (c) => c.arc(40, 2, 17, -1.4, 1.4), C.copper, 6);
    solid(ctx, (c) => { c.moveTo(-42, -32); c.quadraticCurveTo(-40, 40, -20, 44); c.lineTo(20, 44); c.quadraticCurveTo(40, 40, 42, -32); c.closePath(); }, C.copper);
    solid(ctx, ellipse(0, -32, 42, 12), C.ink, 6);
    tint(ctx, spiral(-8, 8, 14), C.paper, 5);
    tint(ctx, (c) => { c.moveTo(-36, -8); c.quadraticCurveTo(0, 0, 38, -8); }, C.paperDeep, 4);
  },
  waterLantern: (ctx) => {
    dot(ctx, 0, -14, 46, 'rgba(227,163,44,.4)');
    for (const [turn, fill] of [[-1.05, C.red], [1.05, C.leaf], [-0.55, C.gold], [0.55, C.indigo], [0, C.red]] as const) at(ctx, 0, 34, 1.35, () => solid(ctx, (c) => { c.moveTo(0, 6); c.quadraticCurveTo(-18, -12, 0, -38); c.quadraticCurveTo(18, -12, 0, 6); c.closePath(); }, fill, 5), turn);
    solid(ctx, box(-7, -16, 14, 24, 3), C.white, 5);
    solid(ctx, (c) => { c.moveTo(0, -44); c.quadraticCurveTo(-13, -24, 0, -16); c.quadraticCurveTo(13, -24, 0, -44); c.closePath(); }, C.gold, 5);
  },

  // Đà Lạt
  pineCone: (ctx) => {
    solid(ctx, (c) => { c.moveTo(0, -46); c.bezierCurveTo(-50, -30, -44, 34, 0, 54); c.bezierCurveTo(44, 34, 50, -30, 0, -46); c.closePath(); }, C.copper);
    for (const [y, w] of [[-24, 24], [-6, 34], [12, 34], [30, 24]] as const) ink(ctx, (c) => { const n = 3; c.moveTo(-w, y); for (let i = 0; i < n; i++) c.quadraticCurveTo(-w + ((i + 0.5) * 2 * w) / n, y + 17, -w + ((i + 1) * 2 * w) / n, y); }, 4.5);
    for (const side of [-1, 1]) ink(ctx, (c) => { c.moveTo(0, -46); c.quadraticCurveTo(side * 14, -58, side * 30, -56); }, 9);
    for (const side of [-1, 1]) tint(ctx, (c) => { c.moveTo(0, -46); c.quadraticCurveTo(side * 14, -58, side * 29, -56); }, C.leaf, 4);
  },
  strawberryJam: (ctx) => {
    jar(ctx, C.red, C.gold);
    solid(ctx, (c) => { c.moveTo(0, 38); c.bezierCurveTo(-24, 22, -22, 2, 0, 4); c.bezierCurveTo(22, 2, 24, 22, 0, 38); c.closePath(); }, C.white, 4.5);
    for (const [x, y] of [[-7, 14], [7, 14], [0, 24]] as const) dot(ctx, x, y, 2.6, C.red);
  },
  artichoke: (ctx) => {
    ink(ctx, poly([[0, 36], [0, 58]], false), 15);
    tint(ctx, poly([[0, 36], [0, 56]], false), C.leaf, 7);
    for (const [y, turns] of [[14, [-0.9, 0.9, -0.45, 0.45, 0]], [32, [-0.75, 0.75, 0]]] as const) for (const turn of turns) at(ctx, 0, y, 1, () => {
      solid(ctx, (c) => { c.moveTo(0, 12); c.quadraticCurveTo(-26, -12, 0, -52); c.quadraticCurveTo(26, -12, 0, 12); c.closePath(); }, '#7f9f63', 5.5);
      tint(ctx, poly([[0, -44], [0, -34]], false), C.indigo, 5);
    }, turn);
  },
  blueHydrangea: (ctx) => {
    for (const side of [-1, 1]) solid(ctx, (c) => { c.moveTo(0, 34); c.quadraticCurveTo(side * 34, 12, side * 58, 34); c.quadraticCurveTo(side * 30, 60, 0, 34); c.closePath(); }, C.leaf);
    solid(ctx, ellipse(0, -8, 45, 41), C.indigo);
    for (const [x, y] of [[-22, -22], [4, -32], [25, -14], [-2, -6], [-26, 6], [18, 13], [-5, 21]] as const) {
      for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5]] as const) dot(ctx, x + dx, y + dy, 5.4, C.white);
      dot(ctx, x, y, 2.8, C.gold);
    }
  },

  // Cái Răng
  pineapple: (ctx) => {
    for (const turn of [-0.8, 0.8, -0.4, 0.4, 0]) at(ctx, 0, -18, 1, () => solid(ctx, (c) => { c.moveTo(-8, 0); c.quadraticCurveTo(-10, -26, 0, -42); c.quadraticCurveTo(10, -26, 8, 0); c.closePath(); }, C.leaf, 5), turn);
    solid(ctx, ellipse(0, 18, 34, 39), C.gold);
    for (const k of [-1, 0, 1]) { ink(ctx, poly([[-28 + k * 20, -2], [14 + k * 20, 44]].map(([x, y]) => [Math.max(-29, Math.min(29, x!)), y!] as const), false), 3.6); ink(ctx, poly([[28 + k * 20, -2], [-14 + k * 20, 44]].map(([x, y]) => [Math.max(-29, Math.min(29, x!)), y!] as const), false), 3.6); }
  },
  samplePole: (ctx) => {
    ink(ctx, poly([[-34, 58], [-14, -58]], false), 12);
    tint(ctx, poly([[-34, 57], [-14, -57]], false), C.copper, 5);
    for (const [x, y, len, fill, r] of [[-8, -46, 16, C.red, 13], [18, -40, 26, C.gold, 15], [44, -32, 38, C.leaf, 13]] as const) { ink(ctx, poly([[x, y], [x, y + len]], false), 3.6); solid(ctx, ellipse(x, y + len + r, r, r * 1.15), fill, 5.5); }
    ink(ctx, poly([[-15, -50], [54, -30]], false), 6);
  },
  woodenBoat: (ctx) => {
    solid(ctx, poly([[-6, 10], [-2, -28], [36, -28], [40, 12]]), C.paperDeep, 6);
    for (const x of [10, 24]) ink(ctx, poly([[x, -26], [x, 12]], false), 3.2);
    for (const [x, y, fill] of [[-38, 6, C.gold], [-20, 8, C.red], [-30, -10, C.leaf]] as const) solid(ctx, ellipse(x, y, 11), fill, 5);
    boat(ctx, C.copper);
    for (const side of [-1, 1]) dot(ctx, side * 48, 18, 4, C.red);
  },
  silverOar: (ctx) => at(ctx, 0, 0, 1, () => {
    ink(ctx, poly([[0, -52], [0, 20]], false), 15);
    tint(ctx, poly([[0, -52], [0, 20]], false), C.stonePale, 7);
    solid(ctx, box(-13, -60, 26, 11, 5), C.gold, 5.5);
    solid(ctx, (c) => { c.moveTo(-9, 6); c.quadraticCurveTo(-24, 24, -19, 50); c.quadraticCurveTo(0, 66, 19, 50); c.quadraticCurveTo(24, 24, 9, 6); c.closePath(); }, C.stonePale);
    tint(ctx, poly([[-8, 26], [-8, 46]], false), C.white, 5);
    tint(ctx, spiral(4, 36, 9), C.gold, 4);
  }, 0.6),

  // Sa Pa
  brocadeCloth: (ctx) => {
    solid(ctx, box(-46, -40, 92, 74, 3), C.indigo);
    for (const [y, fill] of [[-24, C.red], [18, C.red]] as const) tint(ctx, poly([[-42, y], [42, y]], false), fill, 9);
    for (const x of [-28, 0, 28]) solid(ctx, poly([[x, -15], [x + 12, -3], [x, 9], [x - 12, -3]]), C.gold, 4);
    for (let x = -40; x <= 40; x += 16) { ink(ctx, poly([[x, 36], [x, 54]], false), 8); tint(ctx, poly([[x, 36], [x, 53]], false), C.gold, 4); }
  },
  bambooFlute: (ctx) => at(ctx, 0, 0, 1, () => {
    solid(ctx, box(-60, -11, 120, 22, 8), C.gold);
    for (const x of [-36, 40]) tint(ctx, poly([[x, -9], [x, 9]], false), C.red, 7);
    for (const x of [-18, -4, 10, 24]) dot(ctx, x, 0, 4.4);
    ink(ctx, (c) => { c.moveTo(44, 10); c.quadraticCurveTo(40, 26, 48, 36); }, 4);
    tint(ctx, poly([[42, 34], [46, 54]], false), C.red, 5);
    tint(ctx, poly([[50, 34], [54, 54]], false), C.red, 5);
  }, -0.6),
  chestnuts: (ctx) => {
    for (const [x, y, s, turn] of [[-22, -8, 1, -0.2], [26, -2, 0.92, 0.25], [2, 24, 1.05, 0]] as const) at(ctx, x, y, s, () => {
      solid(ctx, (c) => { c.moveTo(0, -30); c.bezierCurveTo(-34, -18, -34, 18, -20, 24); c.quadraticCurveTo(0, 30, 20, 24); c.bezierCurveTo(34, 18, 34, -18, 0, -30); c.closePath(); }, C.copper, 6.5);
      shape(ctx, (c) => { c.moveTo(-19, 20); c.quadraticCurveTo(0, 8, 19, 20); c.quadraticCurveTo(0, 28, -19, 20); }, { fill: C.paperDeep, width: 3.5 });
      tint(ctx, (c) => { c.moveTo(-16, -4); c.quadraticCurveTo(-13, -14, -5, -18); }, C.paper, 4);
    }, turn);
  },
  wildOrchid: (ctx) => {
    ink(ctx, (c) => { c.moveTo(-8, 58); c.quadraticCurveTo(6, 30, 0, 0); }, 11);
    tint(ctx, (c) => { c.moveTo(-8, 57); c.quadraticCurveTo(6, 30, 0, 0); }, C.leaf, 5);
    solid(ctx, (c) => { c.moveTo(-4, 48); c.quadraticCurveTo(30, 24, 52, 40); c.quadraticCurveTo(30, 58, -4, 48); c.closePath(); }, C.leaf, 5.5);
    for (const turn of [0, 2.09, -2.09]) at(ctx, 0, -14, 1, () => solid(ctx, ellipse(0, -26, 13, 21), C.white, 5.5), turn);
    for (const side of [-1, 1]) solid(ctx, (c) => { c.moveTo(0, -14); c.bezierCurveTo(side * 16, -44, side * 54, -34, side * 44, -10); c.bezierCurveTo(side * 36, 4, side * 14, 0, 0, -14); c.closePath(); }, '#d98a9a', 5.5);
    solid(ctx, (c) => { c.moveTo(-10, -14); c.quadraticCurveTo(0, 22, 10, -14); c.quadraticCurveTo(0, -24, -10, -14); c.closePath(); }, C.red, 5);
    dot(ctx, 0, -13, 4, C.gold);
  },

  // Huế
  sesameCandy: (ctx) => {
    for (const [x, y, turn] of [[-8, -20, -0.2], [6, 18, 0.12]] as const) at(ctx, x, y, 1, () => {
      solid(ctx, poly([[-42, -16], [32, -16], [44, -4], [44, 16], [-30, 16], [-42, 4]]), C.copper, 6.5);
      ink(ctx, poly([[-42, -14], [-30, -3], [44, -3]], false), 3.6);
      for (const [dx, dy] of [[-22, -10], [-6, -9], [10, -10], [24, -8], [-20, 7], [-4, 9], [12, 6], [30, 8]] as const) shape(ctx, ellipse(dx, dy, 4.2, 2.8), { fill: C.white, stroke: null });
    }, turn);
  },
  poemHat: (ctx) => {
    solid(ctx, (c) => { c.moveTo(-58, 26); c.quadraticCurveTo(-18, -8, 0, -50); c.quadraticCurveTo(18, -8, 58, 26); c.quadraticCurveTo(0, 44, -58, 26); c.closePath(); }, C.paperDeep);
    for (const [y, w] of [[8, 32], [-10, 19], [-26, 9]] as const) ink(ctx, (c) => { c.moveTo(-w, y); c.quadraticCurveTo(0, y + 9, w, y); }, 3.4);
    for (const side of [-1, 1]) tint(ctx, (c) => { c.moveTo(side * 30, 32); c.quadraticCurveTo(side * 26, 54, 0, 57); }, C.indigo, 6);
  },
  paperFan: (ctx) => {
    solid(ctx, (c) => { c.moveTo(-8, 40); c.lineTo(-57, -8); c.quadraticCurveTo(0, -72, 57, -8); c.lineTo(8, 40); c.closePath(); }, C.paper);
    for (const k of [-0.7, -0.35, 0, 0.35, 0.7]) ink(ctx, poly([[k * 8, 38], [k * 58, -24 - (1 - k * k) * 14]], false), 3.4);
    shape(ctx, (c) => { c.moveTo(-34, -6); c.quadraticCurveTo(0, -42, 34, -6); }, { stroke: C.red, width: 7 });
    solid(ctx, ellipse(0, 42, 9), C.gold, 5.5);
  },
  jadeSeal: (ctx) => {
    solid(ctx, (c) => { c.moveTo(-22, 0); c.bezierCurveTo(-34, -34, -14, -54, 6, -46); c.quadraticCurveTo(26, -52, 30, -32); c.quadraticCurveTo(20, -26, 24, 0); c.closePath(); }, C.leaf);
    dot(ctx, 14, -34, 4, C.gold);
    tint(ctx, spiral(-4, -16, 11), C.paperDeep, 4.5);
    solid(ctx, box(-42, -2, 84, 38, 4), C.leaf);
    solid(ctx, box(-46, 32, 92, 18, 3), C.red);
    tint(ctx, poly([[-34, 14], [34, 14]], false), C.gold, 5);
  },

  // Hạ Long
  seaSnail: (ctx) => {
    solid(ctx, (c) => { c.moveTo(-52, 34); c.bezierCurveTo(-40, -14, -10, -50, 24, -44); c.bezierCurveTo(60, -36, 62, 20, 30, 36); c.quadraticCurveTo(-10, 50, -52, 34); c.closePath(); }, C.paperDeep);
    ink(ctx, spiral(18, -6, 28, 1, 2.6, 1.7), 5.5);
    for (const [x, y] of [[-34, 26], [-20, 30], [-22, 10]] as const) tint(ctx, poly([[x, y], [x + 8, y - 10]], false), C.copper, 5.5);
  },
  pebble: (ctx) => {
    solid(ctx, ellipse(16, 20, 38, 24), C.stone);
    solid(ctx, ellipse(-22, 12, 32, 25), C.stonePale);
    solid(ctx, ellipse(4, -20, 30, 20), C.dusk);
    tint(ctx, spiral(-22, 12, 12), C.ink, 4.5);
    for (const y of [-26, -15]) tint(ctx, (c) => { c.moveTo(-18, y); c.quadraticCurveTo(4, y + 6, 26, y); }, C.white, 4);
  },
  whitePearl: (ctx) => pearl(ctx, C.white, C.stonePale),
  blackPearl: (ctx) => pearl(ctx, '#3d3a45', C.white),

  // Phú Quốc
  whiteSand: (ctx) => { jar(ctx, C.paper, C.copper); ink(ctx, (c) => { c.moveTo(-36, 6); c.quadraticCurveTo(-12, -4, 8, 6); c.quadraticCurveTo(24, 12, 36, 4); }, 3.5); for (const [x, y] of [[-20, 22], [-4, 34], [14, 22], [24, 36], [-26, 38]] as const) dot(ctx, x, y, 2.6, C.copper); solid(ctx, ellipse(4, 20, 9, 7), C.red, 4); },
  pepper: (ctx) => {
    solid(ctx, (c) => { c.moveTo(8, -34); c.quadraticCurveTo(48, -62, 58, -20); c.quadraticCurveTo(34, 2, 8, -34); c.closePath(); }, C.leaf, 6);
    ink(ctx, poly([[14, -34], [48, -26]], false), 3.5);
    ink(ctx, (c) => { c.moveTo(6, -44); c.quadraticCurveTo(-16, 0, -10, 50); }, 8);
    for (const [x, y, fill] of [[-14, -26, C.red], [10, -20, C.leaf], [-26, -6, C.leaf], [2, -2, C.red], [-28, 16, C.red], [2, 18, C.leaf], [-22, 36, C.leaf], [2, 38, C.red], [-9, 52, C.ink]] as const) solid(ctx, ellipse(x, y, 11), fill, 5);
  },
  roseMyrtle: (ctx) => {
    for (const side of [-1, 1]) solid(ctx, (c) => { c.moveTo(0, -30); c.quadraticCurveTo(side * 30, -62, side * 54, -34); c.quadraticCurveTo(side * 30, -16, 0, -30); c.closePath(); }, C.leaf, 6);
    for (const [x, y] of [[-24, 10], [24, 6], [0, 30]] as const) {
      solid(ctx, ellipse(x, y, 22, 25), '#6d4460', 6.5);
      solid(ctx, poly(Array.from({ length: 10 }, (_, i) => [x + (i % 2 ? 5 : 11) * Math.sin(i * 0.628), y - 21 - (i % 2 ? 5 : 11) * 0.7 * Math.cos(i * 0.628)] as const)), C.leaf, 3.5);
      tint(ctx, (c) => { c.moveTo(x - 12, y + 4); c.quadraticCurveTo(x - 12, y - 6, x - 6, y - 9); }, C.paper, 4);
    }
  },
  messageBottle: (ctx) => at(ctx, 0, 0, 1, () => {
    solid(ctx, (c) => { c.moveTo(-10, -44); c.lineTo(-10, -24); c.quadraticCurveTo(-28, -16, -28, 4); c.lineTo(-28, 44); c.quadraticCurveTo(-28, 54, -18, 54); c.lineTo(18, 54); c.quadraticCurveTo(28, 54, 28, 44); c.lineTo(28, 4); c.quadraticCurveTo(28, -16, 10, -24); c.lineTo(10, -44); c.closePath(); }, C.stonePale);
    solid(ctx, box(-10, -58, 20, 17, 4), C.copper, 5.5);
    solid(ctx, box(-13, -4, 26, 46, 5), C.paper, 5);
    tint(ctx, poly([[-13, 19], [13, 19]], false), C.red, 7);
    tint(ctx, poly([[-21, 8], [-21, 38]], false), C.white, 4.5);
  }, 0.5),
};
