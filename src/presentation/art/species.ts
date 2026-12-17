import type { Species } from '../../domain/species.ts';
import { at, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';
import { carve, drawCurls, drawLegs, print, type Grown } from './creature.ts';

/** What makes a species recognizable. Everything else, like eyes and moods, is shared. */
interface SpeciesArt {
  color(stage: Grown): string;
  /** The first stage, without a face. `covered` is true when a hat hides the top. */
  seed(ctx: Ctx, covered: boolean): void;
  /** Tails, wings and anything else behind the body. */
  behind(ctx: Ctx, stage: Grown, color: string): void;
  /** Legs, fins and markings on top of the body. */
  body(ctx: Ctx, stage: Grown, color: string): void;
  ears(ctx: Ctx, stage: Grown, color: string): void;
  /** Markings on the head, under the eyes. */
  face(ctx: Ctx, stage: Grown): void;
  nose(ctx: Ctx, stage: Grown, mouth: (y: number, size?: number) => void): void;
}

const FULL_MANE = [-2.75, -2.25, -1.57, -0.9, -0.4];
const SMALL_MANE = [-2.1, -1.57, -1.04];
const isLegend = (stage: Grown) => stage === 'legend';
const isOlder = (stage: Grown) => stage === 'adult' || stage === 'legend';

const flank = (ctx: Ctx, stage: Grown) => {
  if (stage !== 'baby') for (const side of [-1, 1]) carve(ctx, spiral(side * 32, 41, 9, side, 1));
};

const flame: Path = (c) => {
  c.moveTo(-14, 8);
  c.quadraticCurveTo(16, 14, 24, -18);
  c.quadraticCurveTo(4, -14, -14, -8);
  c.closePath();
};

const muzzle: Path = (c) => {
  c.moveTo(-27, -4);
  c.quadraticCurveTo(0, -22, 27, -4);
  c.quadraticCurveTo(24, 13, 0, 13);
  c.quadraticCurveTo(-24, 13, -27, -4);
};

const fangs = (ctx: Ctx) => {
  for (const side of [-1, 1]) shape(ctx, poly([[side * 15, 5], [side * 8, 6.5], [side * 12, 13]]), { fill: C.white, width: 2.5 });
};

const dog: SpeciesArt = {
  color: () => C.stone,
  seed(ctx, covered) {
    print(ctx, (c) => {
      c.moveTo(-50, 50); c.bezierCurveTo(-64, 12, -38, -26, 2, -26); c.bezierCurveTo(46, -26, 64, 18, 50, 52); c.quadraticCurveTo(0, 64, -50, 50); c.closePath();
    }, C.stone, 6);
    carve(ctx, spiral(29, 1, 12, 1, 2));
    carve(ctx, poly([[-38, 6], [-29, -5], [-25, 2]], false));
    if (!covered) print(ctx, (c) => { c.moveTo(-6, -26); c.quadraticCurveTo(-30, -48, -36, -33); c.quadraticCurveTo(-24, -21, -6, -26); }, C.leaf, 4);
  },
  behind(ctx, stage, color) {
    if (isLegend(stage)) {
      for (const [x, y, scale, turn] of [[46, 22, 1, 0.5], [54, 2, 1.1, 0.2], [42, 40, 0.8, 0.9]] as const) at(ctx, x, y, scale, () => print(ctx, flame, C.red, 4.5), turn);
    } else if (stage === 'adult') {
      print(ctx, ellipse(54, 24, 15), C.gold);
      carve(ctx, spiral(54, 24, 9, -1, 2, 1.2), 3);
    } else {
      print(ctx, (c) => { c.moveTo(30, 40); c.bezierCurveTo(62, 40, 60, 8, 44, 12); c.bezierCurveTo(48, 24, 38, 26, 30, 24); c.closePath(); }, color);
    }
  },
  body(ctx, stage) { flank(ctx, stage); drawLegs(ctx, C.pale); },
  ears(ctx, stage, color) {
    for (const side of [-1, 1]) {
      print(ctx, (c) => {
        c.moveTo(side * 30, -44); c.bezierCurveTo(side * 58, -58, side * 66, -28, side * 54, -8); c.bezierCurveTo(side * 46, -12, side * 40, -20, side * 40, -30); c.closePath();
      }, isLegend(stage) ? C.red : color, 5.5);
    }
    if (isOlder(stage)) drawCurls(ctx, isLegend(stage) ? FULL_MANE : SMALL_MANE);
  },
  face(ctx, stage) {
    shape(ctx, muzzle, { fill: C.pale, stroke: null });
    if (stage === 'teen') carve(ctx, spiral(0, -40, 8, 1, 1.2, 1.2));
  },
  nose(ctx, stage, mouth) {
    shape(ctx, (c) => { c.moveTo(-11, -13); c.quadraticCurveTo(0, -18, 11, -13); c.quadraticCurveTo(10, -3, 0, -2); c.quadraticCurveTo(-10, -3, -11, -13); }, { fill: C.ink, stroke: null });
    mouth(6);
    if (isOlder(stage)) fangs(ctx);
  },
};

const cat: SpeciesArt = {
  color: () => C.white,
  seed(ctx) {
    print(ctx, ellipse(0, 18, 46), C.red, 6);
    for (const [r, turn] of [[40, -0.5], [31, 0.9], [22, 2.4]] as const) carve(ctx, (c) => c.arc(0, 18, r, turn - 2.2, turn - 0.9), 3.5);
    carve(ctx, (c) => { c.moveTo(36, 46); c.bezierCurveTo(56, 64, 66, 42, 58, 56); }, 5);
  },
  behind(ctx, stage, color) {
    const tail: Path = (c) => { c.moveTo(34, 48); c.bezierCurveTo(70, 48, 58, 6, 66, -8); c.bezierCurveTo(52, -20, 42, 0, 46, 16); c.bezierCurveTo(48, 28, 40, 32, 30, 32); c.closePath(); };
    print(ctx, tail, isLegend(stage) ? C.gold : color);
    if (stage !== 'baby') shape(ctx, (c) => { c.moveTo(48, 4); c.quadraticCurveTo(54, -12, 64, -8); c.quadraticCurveTo(59, 2, 59, 10); c.closePath(); }, { fill: C.copper, width: 4 });
  },
  body(ctx, stage) {
    if (stage !== 'baby') shape(ctx, (c) => { c.moveTo(-40, 34); c.quadraticCurveTo(-22, 28, -24, 52); c.lineTo(-41, 53); c.closePath(); }, { fill: C.copper, width: 3.5 });
    drawLegs(ctx, C.white);
    if (!isLegend(stage)) return;
    // The fortune cat: one paw waves luck in, the other holds a coin.
    print(ctx, (c) => { c.moveTo(-32, 26); c.bezierCurveTo(-62, 22, -66, -6, -60, -14); c.bezierCurveTo(-48, -22, -42, -8, -44, 2); c.quadraticCurveTo(-40, 10, -26, 12); c.closePath(); }, C.white);
    print(ctx, ellipse(22, 46, 14, 12), C.gold, 4.5);
    shape(ctx, (c) => c.rect(18, 42, 8, 8), { fill: C.paper, width: 3 });
  },
  ears(ctx, stage, color) {
    for (const side of [-1, 1]) {
      print(ctx, poly([[side * 12, -46], [side * 42, -74], [side * 46, -26]]), side > 0 && stage !== 'baby' ? C.copper : color, 5.5);
      shape(ctx, poly([[side * 26, -48], [side * 38, -60], [side * 39, -40]]), { fill: C.red, stroke: null });
    }
    if (stage === 'adult') drawCurls(ctx, [-1.57]);
    if (isLegend(stage)) drawCurls(ctx, SMALL_MANE);
  },
  face(ctx, stage) {
    if (stage !== 'baby') for (const x of [-9, 0, 9]) carve(ctx, poly([[x, -46], [x, -37]], false), 4);
    for (const side of [-1, 1]) for (const y of [-3, 4]) carve(ctx, poly([[side * 32, y], [side * 56, y + (y < 0 ? -5 : 3)]], false), 3);
  },
  nose(ctx, _stage, mouth) {
    shape(ctx, poly([[-6, -7], [6, -7], [0, 0]]), { fill: C.red, width: 3.5 });
    mouth(7, 0.7);
  },
};

const buffalo: SpeciesArt = {
  color: (stage) => (isLegend(stage) ? C.gold : C.dusk),
  seed(ctx, covered) {
    if (!covered) {
      for (const side of [-1, 1]) print(ctx, (c) => { c.moveTo(0, -18); c.quadraticCurveTo(side * 8, -50, side * 36, -54); c.quadraticCurveTo(side * 26, -24, 0, -18); c.closePath(); }, C.leaf);
    }
    print(ctx, (c) => { c.moveTo(0, -24); c.bezierCurveTo(34, -18, 48, 14, 42, 38); c.bezierCurveTo(36, 62, -36, 62, -42, 38); c.bezierCurveTo(-48, 14, -34, -18, 0, -24); c.closePath(); }, C.gold, 6);
    for (const side of [-1, 1]) carve(ctx, (c) => { c.moveTo(side * 10, -14); c.quadraticCurveTo(side * 36, 4, side * 34, 34); });
  },
  behind(ctx) {
    carve(ctx, (c) => { c.moveTo(38, 30); c.quadraticCurveTo(64, 24, 58, 46); }, 7);
    print(ctx, (c) => { c.moveTo(54, 42); c.quadraticCurveTo(48, 62, 60, 64); c.quadraticCurveTo(70, 58, 63, 42); c.closePath(); }, C.ink, 3);
  },
  body(ctx, stage, color) { flank(ctx, stage); drawLegs(ctx, color, true); },
  ears(ctx, stage, color) {
    const reach = { baby: 0.55, teen: 0.8, adult: 1, legend: 1.12 }[stage];
    for (const side of [-1, 1]) {
      print(ctx, (c) => { c.moveTo(side * 38, -24); c.quadraticCurveTo(side * 66, -30, side * 66, -12); c.quadraticCurveTo(side * 52, -4, side * 40, -12); c.closePath(); }, color);
      print(ctx, (c) => {
        c.moveTo(side * 16, -46); c.bezierCurveTo(side * 46 * reach, -42, side * 70 * reach, -50, side * 60 * reach, -46 - 38 * reach);
        c.bezierCurveTo(side * 88 * reach, -50, side * 64 * reach, -24, side * 32, -32); c.closePath();
      }, isLegend(stage) ? C.red : C.pale);
    }
    if (isLegend(stage)) drawCurls(ctx, [-1.95, -1.57, -1.19], C.paperDeep);
  },
  face(ctx, stage) {
    if (stage !== 'baby') carve(ctx, spiral(0, -38, isLegend(stage) ? 10 : 7, 1, 1.2, 1.3), 4);
    print(ctx, ellipse(0, 2, 30, 14), C.pale);
  },
  nose(ctx, stage, mouth) {
    for (const side of [-1, 1]) shape(ctx, ellipse(side * 12, -3, 4.5, 3.5), { fill: C.ink, stroke: null });
    if (isOlder(stage)) shape(ctx, (c) => c.arc(0, 2, 8, 0, Math.PI), { stroke: C.red, width: 4.5 });
    else mouth(8, 0.6);
  },
};

const scales = (ctx: Ctx) => {
  for (const [y, xs] of [[32, [-24, -8, 8, 24]], [42, [-32, -16, 0, 16, 32]], [52, [-24, -8, 8, 24]]] as const) {
    for (const x of xs) carve(ctx, (c) => c.arc(x, y - 4, 8, 0.1 * Math.PI, 0.9 * Math.PI), 3);
  }
};

const carp: SpeciesArt = {
  color: (stage) => (isLegend(stage) ? C.leaf : C.red),
  seed(ctx) {
    print(ctx, (c) => { c.moveTo(4, -50); c.bezierCurveTo(14, -24, 46, -2, 44, 26); c.bezierCurveTo(42, 64, -42, 64, -44, 26); c.bezierCurveTo(-45, 0, -8, -20, 4, -50); c.closePath(); }, C.dusk, 6);
    shape(ctx, (c) => { c.moveTo(-32, 26); c.quadraticCurveTo(-30, 8, -18, -4); }, { stroke: C.white, width: 6 });
  },
  behind(ctx, stage) {
    const fill = isOlder(stage) ? C.gold : C.paperDeep;
    print(ctx, (c) => { c.moveTo(30, 46); c.quadraticCurveTo(54, 40, 72, 14); c.quadraticCurveTo(70, 34, 78, 46); c.quadraticCurveTo(66, 50, 66, 64); c.quadraticCurveTo(48, 58, 30, 54); c.closePath(); }, fill);
    carve(ctx, poly([[46, 47], [64, 32]], false), 3);
    carve(ctx, poly([[47, 51], [64, 49]], false), 3);
  },
  body(ctx, stage) {
    shape(ctx, (c) => { c.moveTo(-18, 20); c.lineTo(18, 20); c.lineTo(22, 55); c.lineTo(-22, 55); c.closePath(); }, { fill: C.paperDeep, stroke: null });
    if (stage !== 'baby') scales(ctx);
    for (const side of [-1, 1]) print(ctx, (c) => { c.moveTo(side * 30, 24); c.quadraticCurveTo(side * 58, 26, side * 60, 48); c.quadraticCurveTo(side * 44, 52, side * 32, 42); c.closePath(); }, isOlder(stage) ? C.gold : C.paperDeep);
  },
  ears(ctx, stage, color) {
    if (isLegend(stage)) {
      // The carp that jumped the dragon gate
      for (const side of [-1, 1]) print(ctx, (c) => {
        c.moveTo(side * 16, -44); c.quadraticCurveTo(side * 22, -66, side * 40, -84); c.quadraticCurveTo(side * 40, -70, side * 54, -70); c.quadraticCurveTo(side * 40, -60, side * 34, -40); c.closePath();
      }, C.paperDeep);
      drawCurls(ctx, FULL_MANE, C.red);
      return;
    }
    print(ctx, (c) => { c.moveTo(-20, -44); c.quadraticCurveTo(-18, -74, 10, -78); c.quadraticCurveTo(8, -66, 22, -62); c.quadraticCurveTo(16, -54, 24, -44); c.closePath(); }, isOlder(stage) ? C.gold : color);
    for (const side of [-1, 1]) print(ctx, (c) => { c.moveTo(side * 36, -36); c.quadraticCurveTo(side * 62, -42, side * 66, -18); c.quadraticCurveTo(side * 54, -14, side * 58, 0); c.quadraticCurveTo(side * 46, 0, side * 38, -8); c.closePath(); }, isOlder(stage) ? C.gold : C.paperDeep);
  },
  face(ctx, stage) {
    shape(ctx, muzzle, { fill: isLegend(stage) ? C.pale : C.paperDeep, stroke: null });
    if (stage === 'teen') carve(ctx, spiral(0, -40, 8, 1, 1.2, 1.2));
    if (isOlder(stage)) for (const side of [-1, 1]) carve(ctx, (c) => { c.moveTo(side * 26, 0); c.quadraticCurveTo(side * 50, 0, side * 58, isLegend(stage) ? -14 : 12); }, 4);
  },
  nose(ctx, stage, mouth) {
    for (const side of [-1, 1]) shape(ctx, ellipse(side * 5, -7, 2.4), { fill: C.ink, stroke: null });
    mouth(5, 0.8);
    if (isLegend(stage)) fangs(ctx);
  },
};

const rooster: SpeciesArt = {
  color: (stage) => (stage === 'baby' ? C.gold : isLegend(stage) ? C.red : C.copper),
  seed(ctx) {
    print(ctx, (c) => { c.moveTo(0, -46); c.bezierCurveTo(26, -46, 44, -6, 44, 20); c.bezierCurveTo(44, 46, 24, 60, 0, 60); c.bezierCurveTo(-24, 60, -44, 46, -44, 20); c.bezierCurveTo(-44, -6, -26, -46, 0, -46); c.closePath(); }, C.white, 6);
    for (const [x, y, r] of [[-22, -8, 5], [18, -22, 6], [32, 12, 4], [-30, 44, 5]] as const) shape(ctx, ellipse(x, y, r), { fill: C.copper, stroke: null });
  },
  behind(ctx, stage) {
    if (stage === 'baby') return;
    const plumes = isLegend(stage)
      ? [[0.95, C.leaf, 1.25], [0.6, C.gold, 1.4], [0.25, C.red, 1.45], [-0.08, C.gold, 1.3]] as const
      : [[0.8, C.leaf, 0.95], [0.4, C.dusk, 1.05], [0.05, C.leaf, 0.95]] as const;
    for (const [turn, fill, scale] of plumes) {
      at(ctx, 30, 44, scale, () => {
        print(ctx, (c) => { c.moveTo(-4, 4); c.bezierCurveTo(-8, -28, 10, -52, 24, -50); c.bezierCurveTo(36, -44, 26, -34, 20, -36); c.bezierCurveTo(16, -26, 12, -10, 8, 6); c.closePath(); }, fill, 4.5);
        if (isLegend(stage)) shape(ctx, ellipse(23, -42, 4), { fill: C.paper, width: 3 });
      }, turn);
    }
  },
  body(ctx, stage) {
    shape(ctx, (c) => { c.moveTo(-18, 14); c.lineTo(18, 14); c.quadraticCurveTo(26, 40, 18, 55); c.lineTo(-18, 55); c.quadraticCurveTo(-26, 40, -18, 14); c.closePath(); }, { fill: stage === 'baby' ? C.paperDeep : C.gold, stroke: null });
    for (const side of [-1, 1]) {
      print(ctx, (c) => { c.moveTo(side * 30, 14); c.bezierCurveTo(side * 60, 20, side * 58, 44, side * 48, 52); c.quadraticCurveTo(side * 44, 44, side * 38, 46); c.quadraticCurveTo(side * 36, 38, side * 28, 38); c.closePath(); }, isLegend(stage) ? C.gold : stage === 'baby' ? C.gold : C.leaf);
      carve(ctx, poly([[side * 8, 56], [side * 8, 62], [side * 2, 64], [side * 8, 62], [side * 14, 64]], false), 4.5);
    }
  },
  ears(ctx, stage) {
    const size = { baby: 0.5, teen: 0.8, adult: 1, legend: 1.05 }[stage];
    if (isLegend(stage)) {
      for (const turn of [-0.5, 0, 0.5]) at(ctx, turn * 24, -50, 1, () => {
        print(ctx, (c) => { c.moveTo(-5, 6); c.quadraticCurveTo(-9, -20, 0, -34); c.quadraticCurveTo(9, -20, 5, 6); c.closePath(); }, C.gold, 4.5);
        print(ctx, ellipse(0, -34, 7), C.leaf, 4);
      }, turn);
      return;
    }
    at(ctx, 0, -44, size, () => print(ctx, (c) => {
      c.moveTo(-24, 6); c.bezierCurveTo(-36, -18, -16, -26, -12, -12); c.bezierCurveTo(-14, -36, 12, -36, 8, -12); c.bezierCurveTo(16, -28, 36, -16, 24, 6); c.closePath();
    }, C.red, 5.5));
  },
  face(ctx, stage) {
    if (isLegend(stage)) for (const side of [-1, 1]) carve(ctx, spiral(side * 36, -2, 7, side, 1, 1.2), 3);
  },
  nose(ctx, stage, mouth) {
    if (stage !== 'baby') for (const side of [-1, 1]) print(ctx, ellipse(side * 6, 14, 6, 9), C.red, 4);
    print(ctx, (c) => { c.moveTo(-14, -8); c.quadraticCurveTo(0, -18, 14, -8); c.quadraticCurveTo(8, 4, 0, 10); c.quadraticCurveTo(-8, 4, -14, -8); c.closePath(); }, stage === 'baby' ? C.red : C.paperDeep, 4.5);
    void mouth; // a beak does the work of a mouth
    carve(ctx, (c) => { c.moveTo(-11, -4); c.quadraticCurveTo(0, 2, 11, -4); }, 3);
  },
};

export const SPECIES_ART: Record<Species, SpeciesArt> = { dog, cat, buffalo, carp, rooster };
