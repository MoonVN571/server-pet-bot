import type { HomePart } from '../../domain/home.ts';
import type { Species } from '../../domain/species.ts';
import { at, box, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';

/** Level 0 to 3 of every part. */
export type HomeLevels = Record<HomePart, number>;

export const GROUND = 304;
const LEFT = 80;
const RIGHT = 348;
const MIDDLE = (LEFT + RIGHT) / 2;
const print = (ctx: Ctx, path: Path, fill: string, width = 5) => shape(ctx, path, { fill, width, shift: 2.4 });

/** Each animal lives where it would: the cat rules a room, the dog has a yard, the buffalo a byre, the rooster a coop, the carp a pond. */
export function drawHome(ctx: Ctx, species: Species, levels: HomeLevels, night: boolean): void {
  HABITATS[species](ctx, levels, night);
}

const HABITATS: Record<Species, (ctx: Ctx, levels: HomeLevels, night: boolean) => void> = {
  cat: drawRoom,
  dog: (ctx, levels, night) => {
    drawSky(ctx, night);
    drawFence(ctx, levels.pillars);
    drawKennel(ctx);
    drawRoof(ctx, levels.roof);
    drawLanterns(ctx, levels.lanterns, night);
    drawGrass(ctx, levels.yard, night);
  },
  buffalo: (ctx, levels, night) => {
    drawSky(ctx, night);
    drawRiceField(ctx, night);
    drawPillars(ctx, levels.pillars);
    drawRoof(ctx, levels.roof);
    drawLanterns(ctx, levels.lanterns, night);
    drawStraw(ctx, levels.yard, night);
  },
  rooster: (ctx, levels, night) => {
    drawSky(ctx, night);
    drawLattice(ctx, levels.pillars);
    drawCoop(ctx);
    drawRoof(ctx, levels.roof);
    drawLanterns(ctx, levels.lanterns, night);
    drawDirt(ctx, levels.yard, night);
  },
  carp: (ctx, levels, night) => {
    drawSky(ctx, night);
    drawFarWater(ctx, night);
    drawPillars(ctx, levels.pillars);
    drawRoof(ctx, levels.roof);
    drawLanterns(ctx, levels.lanterns, night);
    drawPond(ctx, levels.yard, night);
  },
};

function drawSky(ctx: Ctx, night: boolean): void {
  ctx.fillStyle = night ? C.dusk : C.paper;
  ctx.fillRect(0, 0, 800, 360);
  shape(ctx, ellipse(214, 172, 140), { fill: night ? C.paper : C.paperDeep, stroke: null }); // the sun or the moon
}

// The cat: a corner of a room

function drawRoom(ctx: Ctx, levels: HomeLevels, night: boolean): void {
  ctx.fillStyle = night ? C.dusk : C.paper;
  ctx.fillRect(0, 0, 800, 360);
  for (let x = 20; x < 800; x += 36) shape(ctx, poly([[x, 0], [x, 236]], false), { stroke: night ? 'rgba(42,27,24,.16)' : 'rgba(185,112,63,.22)', width: 3 });
  print(ctx, box(-10, 236, 820, GROUND - 236, 0), C.copper, 6);
  for (let x = 30; x < 800; x += 90) shape(ctx, box(x, 250, 62, 40, 4), { stroke: 'rgba(42,27,24,.45)', width: 3 });
  drawWindow(ctx, levels.roof, night);
  drawCatTree(ctx, levels.pillars);
  drawLamps(ctx, levels.lanterns, night);
  drawFloor(ctx, levels.yard, night);
}

function drawWindow(ctx: Ctx, level: number, night: boolean): void {
  const [x, y, w, h] = [334, 44, 128, 156];
  const pane: Path = level >= 3
    ? (c) => { c.moveTo(x, y + h); c.lineTo(x, y + 60); c.arc(x + w / 2, y + 60, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
    : box(x, y, w, h, 3);
  shape(ctx, pane, { fill: night ? C.ink : C.stonePale, width: 12 });
  shape(ctx, pane, { stroke: C.copper, width: 6 });
  shape(ctx, ellipse(x + 84, y + 52, 17), { fill: night ? C.paper : C.white, stroke: null });
  if (night) shape(ctx, ellipse(x + 76, y + 46, 15), { fill: C.ink, stroke: null });
  else shape(ctx, (c) => { c.moveTo(x + 14, y + 112); c.bezierCurveTo(x + 14, y + 94, x + 40, y + 92, x + 46, y + 102); c.bezierCurveTo(x + 58, y + 92, x + 78, y + 100, x + 74, y + 112); c.closePath(); }, { fill: C.white, width: 3 });
  shape(ctx, poly([[x + w / 2, y + (level >= 3 ? 0 : 4)], [x + w / 2, y + h]], false), { width: 6 });
  shape(ctx, poly([[x, y + 92], [x + w, y + 92]], false), { width: 6 });
  print(ctx, box(x - 12, y + h - 4, w + 24, 14, 3), C.paperDeep, 5);
  if (level >= 1) {
    for (const side of [-1, 1]) {
      const edge = side < 0 ? x - 18 : x + w + 18;
      print(ctx, (c) => {
        c.moveTo(edge, y - 10); c.lineTo(edge - side * 34, y - 10);
        c.quadraticCurveTo(edge - side * (level >= 2 ? 16 : 30), y + 80, edge - side * 30, y + h + 4);
        c.lineTo(edge, y + h + 4); c.closePath();
      }, C.red, 5.5);
      if (level >= 2) print(ctx, ellipse(edge - side * 22, y + 92, 8, 6), C.gold, 4);
    }
    shape(ctx, poly([[x - 30, y - 12], [x + w + 30, y - 12]], false), { width: 7 });
  }
  if (level >= 2) print(ctx, (c) => { c.moveTo(x - 24, y - 14); c.lineTo(x + w + 24, y - 14); c.lineTo(x + w + 24, y + 6); for (let i = 6; i >= 0; i--) c.quadraticCurveTo(x - 24 + (i + 0.5) * ((w + 48) / 7), y + 20, x - 24 + i * ((w + 48) / 7), y + 6); c.closePath(); }, C.gold, 5);
  if (level >= 3) drawPlant(ctx, x + w / 2, y + h - 22, true);
}

function drawCatTree(ctx: Ctx, level: number): void {
  const x = 56;
  const top = [212, 150, 112, 70][level]!;
  print(ctx, box(x - 11, top, 22, GROUND - top, 3), C.paperDeep, 5);
  for (let y = top + 14; y < GROUND - 8; y += 14) shape(ctx, poly([[x - 11, y], [x + 11, y + 6]], false), { width: 2.6 });
  print(ctx, box(x - 42, GROUND - 14, 84, 16, 5), C.copper, 5);
  if (level >= 1) print(ctx, box(x - 40, top - 4, 80, 14, 5), C.copper, 5);
  if (level >= 2) {
    print(ctx, box(x - 38, 196, 76, 56, 8), C.copper, 5);
    shape(ctx, ellipse(x, 228, 15, 17), { fill: C.ink, width: 4 });
  }
  if (level >= 3) {
    print(ctx, (c) => { c.moveTo(x - 40, top - 4); c.quadraticCurveTo(x, top - 34, x + 40, top - 4); c.closePath(); }, C.red, 5);
    shape(ctx, poly([[x + 30, top + 10], [x + 30, top + 54]], false), { width: 3 });
    print(ctx, ellipse(x + 30, top + 62, 9), C.red, 4);
  }
}

function drawLamps(ctx: Ctx, level: number, night: boolean): void {
  if (level === 0) return;
  if (level >= 2) {
    shape(ctx, (c) => { c.moveTo(-10, 14); for (let i = 0; i < 6; i++) c.quadraticCurveTo(i * 80 + 30, 40, i * 80 + 70, 14); }, { width: 3 });
    for (let i = 0; i < 12; i++) {
      const bx = i * 40 + 12;
      const by = 14 + Math.sin(((bx + 10) % 80) / 80 * Math.PI) * 13 + 6;
      if (night) shape(ctx, ellipse(bx, by, 12), { fill: 'rgba(242,226,192,.5)', stroke: null });
      shape(ctx, ellipse(bx, by, 5, 6.5), { fill: i % 2 ? C.gold : C.red, width: 3 });
    }
  }
  const lx = 214;
  if (level !== 2) {
    if (night) shape(ctx, ellipse(lx, 64, 46), { fill: 'rgba(242,226,192,.45)', stroke: null });
    shape(ctx, poly([[lx, 0], [lx, 38]], false), { width: 3.5 });
    print(ctx, (c) => { c.moveTo(lx - 30, 66); c.quadraticCurveTo(lx - 26, 36, lx, 36); c.quadraticCurveTo(lx + 26, 36, lx + 30, 66); c.closePath(); }, C.red, 5);
    shape(ctx, ellipse(lx, 68, 9, 5), { fill: C.gold, width: 3 });
  }
}

function drawFloor(ctx: Ctx, level: number, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, GROUND, 820, 80), { fill: night ? C.copper : C.paperDeep, width: 6 });
  for (const y of [324, 344]) shape(ctx, poly([[0, y], [800, y]], false), { width: 2.6 });
  for (let i = 0; i < 12; i++) shape(ctx, poly([[i * 76 + (i % 2) * 30, GROUND], [i * 76 + (i % 2) * 30 - 6, 360]], false), { width: 2.2 });
  if (level >= 1) {
    shape(ctx, ellipse(214, 330, 170, 24), { fill: level >= 2 ? C.red : C.leaf, width: 5 });
    if (level >= 2) shape(ctx, ellipse(214, 330, 152, 17), { stroke: C.gold, width: 4 });
  }
  if (level >= 3) {
    // The throne of the household's ruler
    print(ctx, ellipse(214, 316, 120, 20), C.red, 6);
    shape(ctx, ellipse(214, 312, 102, 12), { stroke: C.gold, width: 4 });
    for (const side of [-1, 1]) { shape(ctx, poly([[214 + side * 118, 318], [214 + side * 124, 336]], false), { stroke: C.gold, width: 5 }); print(ctx, ellipse(214 + side * 124, 338, 5), C.gold, 3); }
    for (const x of [602, 742]) drawPlant(ctx, x, GROUND + 18, true);
  }
}

// The dog: a kennel in a yard

function drawKennel(ctx: Ctx): void {
  print(ctx, box(LEFT - 8, 92, RIGHT - LEFT + 16, GROUND - 92, 2), C.copper, 6);
  for (let y = 118; y < GROUND; y += 26) shape(ctx, poly([[LEFT - 8, y], [RIGHT + 8, y]], false), { width: 2.6 });
  shape(ctx, (c) => { c.moveTo(MIDDLE - 84, GROUND); c.lineTo(MIDDLE - 84, 190); c.arc(MIDDLE, 190, 84, Math.PI, 0); c.lineTo(MIDDLE + 84, GROUND); c.closePath(); }, { fill: C.ink, width: 6 });
}

function drawFence(ctx: Ctx, level: number): void {
  if (level >= 3) {
    print(ctx, box(-10, 196, 820, GROUND - 196, 0), C.red, 6);
    for (let y = 222; y < GROUND; y += 26) {
      shape(ctx, poly([[0, y], [800, y]], false), { width: 2.6 });
      for (let x = ((y / 26) % 2) * 30; x < 800; x += 60) shape(ctx, poly([[x, y - 26], [x, y]], false), { width: 2.6 });
    }
    print(ctx, box(-10, 186, 820, 14, 2), C.leaf, 5);
    return;
  }
  const top = [244, 216, 206][level]!;
  const fill = [C.paperDeep, C.copper, C.white][level]!;
  if (level >= 1) print(ctx, box(-10, top + 26, 820, 12, 2), fill, 4.5);
  for (let x = 6; x < 800; x += level === 0 ? 22 : 34) {
    print(ctx, level === 0 ? box(x, top, 13, GROUND - top, 4) : poly([[x, GROUND], [x, top + 10], [x + 11, top], [x + 22, top + 10], [x + 22, GROUND]]), fill, 4);
  }
}

function drawGrass(ctx: Ctx, level: number, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, GROUND, 820, 80), { fill: night ? C.dusk : C.leaf, width: 6 });
  for (let x = 14; x < 800; x += 46) shape(ctx, (c) => { c.moveTo(x, 352); c.lineTo(x + 5, 338); c.lineTo(x + 10, 352); }, { width: 2.6 });
  if (level >= 1) for (const x of [96, 330, 520]) shape(ctx, ellipse(x, 336, 30, 9), { fill: C.stonePale, width: 4 });
  if (level >= 2) for (const x of level >= 3 ? [34, 602, 742] : [602, 742]) drawPlant(ctx, x, GROUND + 18, level >= 3);
  if (level >= 3) {
    at(ctx, 680, 336, 1, () => {
      for (const side of [-1, 1]) for (const dy of [-6, 6]) print(ctx, ellipse(side * 18, dy, 8), C.white, 3.5);
      print(ctx, box(-18, -6, 36, 12, 4), C.white, 3.5);
    }, -0.2);
  }
}

// The buffalo: a byre before the rice fields

function drawRiceField(ctx: Ctx, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, 238, 820, GROUND - 238), { fill: night ? C.dusk : C.leaf, width: 5 });
  for (let y = 252; y < GROUND; y += 16) for (let x = (y % 32) / 2; x < 800; x += 26) shape(ctx, (c) => { c.moveTo(x, y + 8); c.lineTo(x - 4, y); c.moveTo(x, y + 8); c.lineTo(x + 4, y); }, { stroke: night ? C.ink : C.paperDeep, width: 2.4 });
}

function drawStraw(ctx: Ctx, level: number, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, GROUND, 820, 80), { fill: night ? C.copper : C.paperDeep, width: 6 });
  if (level >= 1) for (let x = 10; x < 800; x += 34) shape(ctx, poly([[x, 322 + (x % 3) * 9], [x + 18, 318 + (x % 4) * 8]], false), { stroke: C.gold, width: 4 });
  if (level >= 2) {
    print(ctx, (c) => { c.moveTo(-6, GROUND + 4); c.bezierCurveTo(0, 214, 96, 214, 104, GROUND + 4); c.closePath(); }, C.gold, 6);
    for (const x of [22, 50, 78]) shape(ctx, poly([[x, 250], [x + 6, 296]], false), { width: 2.6 });
  }
  if (level >= 3) {
    print(ctx, poly([[560, 316], [690, 316], [676, 344], [574, 344]]), C.copper, 5);
    shape(ctx, ellipse(625, 318, 62, 6), { fill: C.stonePale, width: 3.5 });
    drawPlant(ctx, 742, GROUND + 18, true);
  }
}

// The rooster: a coop of woven bamboo

function drawLattice(ctx: Ctx, level: number): void {
  const top = [250, 220, 200, 186][level]!;
  const fill = level >= 2 ? C.copper : C.paperDeep;
  print(ctx, box(-10, top, 820, 10, 2), fill, 4);
  for (let x = -40; x < 840; x += 24) {
    shape(ctx, poly([[x, top + 6], [x + (GROUND - top) * 0.6, GROUND]], false), { stroke: C.ink, width: 6 });
    shape(ctx, poly([[x, top + 6], [x + (GROUND - top) * 0.6, GROUND]], false), { stroke: fill, width: 3 });
    shape(ctx, poly([[x + (GROUND - top) * 0.6, top + 6], [x, GROUND]], false), { stroke: C.ink, width: 6 });
    shape(ctx, poly([[x + (GROUND - top) * 0.6, top + 6], [x, GROUND]], false), { stroke: fill, width: 3 });
  }
  if (level >= 3) for (const x of [120, 300, 560, 700]) shape(ctx, ellipse(x, top + 4, 7), { fill: C.red, width: 3.5 });
}

function drawCoop(ctx: Ctx): void {
  print(ctx, box(LEFT - 8, 92, RIGHT - LEFT + 16, GROUND - 92, 2), C.paperDeep, 6);
  for (let x = LEFT + 10; x < RIGHT; x += 22) shape(ctx, poly([[x, 96], [x, GROUND]], false), { stroke: 'rgba(42,27,24,.5)', width: 3 });
  for (let y = 120; y < GROUND; y += 30) shape(ctx, poly([[LEFT - 8, y], [RIGHT + 8, y]], false), { stroke: 'rgba(42,27,24,.5)', width: 3 });
  print(ctx, box(MIDDLE - 70, 150, 140, GROUND - 150, 6), C.ink, 5);
  print(ctx, box(LEFT - 30, 186, RIGHT - LEFT + 60, 10, 3), C.copper, 4.5); // the perch
}

function drawDirt(ctx: Ctx, level: number, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, GROUND, 820, 80), { fill: night ? C.copper : C.gold, width: 6 });
  for (let i = 0; i < 40; i++) shape(ctx, ellipse((i * 97) % 800, 316 + ((i * 37) % 40), 2.6, 1.8), { fill: C.ink, stroke: null });
  if (level >= 1) for (const x of [140, 420, 520]) shape(ctx, poly([[x, 330], [x + 20, 326]], false), { stroke: C.paperDeep, width: 4 });
  if (level >= 2) {
    print(ctx, ellipse(48, 316, 46, 16), C.paperDeep, 5);
    for (let i = 0; i < 10; i++) shape(ctx, poly([[14 + i * 7, 308], [20 + i * 7, 322]], false), { width: 2 });
    for (const x of [36, 58]) shape(ctx, ellipse(x, 306, 9, 11), { fill: C.white, width: 3.5 });
  }
  if (level >= 3) for (const x of [602, 742]) drawPlant(ctx, x, GROUND + 18, true);
}

// The carp: a water pavilion on a lotus pond

function drawFarWater(ctx: Ctx, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, 232, 820, GROUND - 232), { fill: night ? C.dusk : C.stonePale, width: 5 });
  for (let i = 0; i < 12; i++) {
    const [x, y] = [(i * 173) % 800, 248 + ((i * 23) % 48)];
    shape(ctx, (c) => { c.moveTo(x - 12, y); c.quadraticCurveTo(x, y - 4, x + 12, y); }, { stroke: night ? C.ink : C.white, width: 2.6 });
  }
  for (const [x, y] of [[30, 262], [470, 250], [430, 282]] as const) shape(ctx, ellipse(x, y, 20, 6), { fill: C.leaf, width: 3.5 });
}

function drawPond(ctx: Ctx, level: number, night: boolean): void {
  shape(ctx, (c) => c.rect(-10, GROUND - 6, 820, 80), { fill: night ? C.dusk : C.stonePale, width: 6 });
  for (let i = 0; i < 14; i++) {
    const [x, y] = [(i * 131) % 800, 318 + ((i * 29) % 34)];
    shape(ctx, (c) => { c.moveTo(x - 16, y); c.quadraticCurveTo(x, y - 6, x + 16, y); }, { stroke: night ? C.ink : C.white, width: 3 });
  }
  const pads = [[70, 330, 34], [380, 344, 26], [560, 330, 30], [690, 346, 28], [30, 350, 22]].slice(0, [0, 2, 4, 5][level]);
  for (const [x, y, r] of pads) {
    shape(ctx, (c) => { c.moveTo(x!, y!); c.ellipse(x!, y!, r!, r! * 0.36, 0, 0.3, Math.PI * 2 - 0.1); c.closePath(); }, { fill: C.leaf, width: 4 });
  }
  if (level >= 2) for (const [x, y] of [[70, 318], [560, 318]] as const) at(ctx, x, y, 0.5, () => {
    for (const turn of [-0.7, 0.7, 0]) at(ctx, 0, 0, 1, () => shape(ctx, (c) => { c.moveTo(0, 8); c.quadraticCurveTo(-18, -16, 0, -44); c.quadraticCurveTo(18, -16, 0, 8); c.closePath(); }, { fill: C.white, width: 6 }), turn);
  });
  if (level >= 3) for (let x = -10; x < 820; x += 56) print(ctx, ellipse(x, GROUND - 4, 30, 12), C.stone, 4.5);
}

function drawRoof(ctx: Ctx, level: number): void {
  if (level === 0) {
    // Thatch
    print(ctx, poly([[30, 98], [92, 46], [336, 46], [398, 98], [372, 92], [350, 102], [322, 92], [296, 102], [268, 92], [240, 102], [212, 92], [184, 102], [156, 92], [130, 102], [104, 92], [78, 102], [56, 92]]), C.paperDeep, 6);
    for (const x of [112, 152, 196, 240, 282, 322]) shape(ctx, poly([[x, 58], [x + (x - MIDDLE) * 0.16, 80]], false), { width: 3 });
    return;
  }
  const eaves: Path = (c) => {
    const lift = level >= 2 ? 16 : 0;
    c.moveTo(16, 96 - lift);
    c.quadraticCurveTo(64, 92, 92, 42);
    c.lineTo(336, 42);
    c.quadraticCurveTo(364, 92, 412, 96 - lift);
    c.quadraticCurveTo(384, 104, 350, 100);
    c.lineTo(78, 100);
    c.quadraticCurveTo(44, 104, 16, 96 - lift);
    c.closePath();
  };
  if (level >= 3) {
    print(ctx, box(150, 22, 128, 24, 2), C.pale);
    print(ctx, (c) => { c.moveTo(112, 26); c.quadraticCurveTo(146, 24, 158, 5); c.lineTo(270, 5); c.quadraticCurveTo(282, 24, 316, 26); c.closePath(); }, C.red, 5.5);
  }
  print(ctx, eaves, C.red, 6);
  for (const x of [132, 173, 214, 255, 296]) shape(ctx, poly([[x, 54], [x + (x - MIDDLE) * 0.2, 88]], false), { width: 3.5 });
  if (level < 2) return;
  for (const side of [-1, 1]) {
    print(ctx, ellipse(MIDDLE + side * 124, 42, 11), C.gold);
    shape(ctx, spiral(MIDDLE + side * 124, 42, 6, side, 0, 1.2), { width: 2.8 });
  }
}

function drawPillars(ctx: Ctx, level: number): void {
  for (const [x, side] of [[LEFT, 1], [RIGHT, -1]] as const) {
    if (level === 0) {
      // Bamboo
      for (const dx of [-9, 9]) print(ctx, box(x + dx - 7, 88, 14, GROUND - 88, 3), C.paperDeep, 4.5);
      for (const y of [140, 192, 244]) shape(ctx, poly([[x - 17, y], [x + 17, y]], false), { width: 4 });
      continue;
    }
    print(ctx, box(x - 23, 92, 46, GROUND - 92, 2), level === 1 ? C.pale : C.red);
    if (level < 2) continue;
    for (const y of [112, GROUND - 26]) print(ctx, box(x - 28, y - 8, 56, 17, 2), C.gold, 4.5);
    if (level >= 3) for (const y of [152, 196, 240]) shape(ctx, spiral(x, y, 13, side, 0, 1.4), { stroke: C.gold, width: 4.5 });
  }
}

function drawLanterns(ctx: Ctx, level: number, night: boolean): void {
  if (level === 0) return;
  const spots = level === 1 ? [394] : [34, 394];
  for (const x of spots) {
    if (night) shape(ctx, ellipse(x, 140, 38), { fill: 'rgba(242,226,192,.45)', stroke: null });
    shape(ctx, poly([[x, 92], [x, 120]], false), { width: 3.5 });
    if (level >= 3) {
      const star = Array.from({ length: 10 }, (_, i) => {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 ? 11 : 25;
        return [x + r * Math.cos(angle), 143 + r * Math.sin(angle)] as const;
      });
      print(ctx, poly(star), C.gold, 4.5);
      shape(ctx, ellipse(x, 143, 6), { fill: C.red, width: 3 });
    } else {
      print(ctx, ellipse(x, 140, 19, 17), C.red, 4.5);
      shape(ctx, ellipse(x, 140, 8, 17), { width: 3 });
      for (const y of [123, 157]) print(ctx, box(x - 9, y - 4, 18, 8, 2), C.gold, 3.5);
    }
    shape(ctx, poly([[x, 166], [x, 182]], false), { stroke: C.red, width: 5 });
  }
}

function drawPlant(ctx: Ctx, x: number, y: number, flowering: boolean): void {
  at(ctx, x, y, 1, () => {
    for (const [dx, dy, turn] of [[-11, -28, -0.6], [11, -28, 0.6], [0, -36, 0]] as const) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(turn);
      shape(ctx, (c) => { c.moveTo(0, 20); c.quadraticCurveTo(-13, 2, 0, -18); c.quadraticCurveTo(13, 2, 0, 20); c.closePath(); }, { fill: C.leaf, width: 4 });
      ctx.restore();
    }
    if (flowering) for (const [dx, dy] of [[-15, -44], [14, -46], [0, -56]] as const) shape(ctx, ellipse(dx, dy, 5.5), { fill: C.red, width: 3.5 });
    print(ctx, poly([[-19, -16], [19, -16], [14, 16], [-14, 16]]), C.copper, 4.5);
  });
}

/** The bowl stands right of the home and shows whether the pet has eaten. The carp's floats on a lotus pad. */
export function drawBowl(ctx: Ctx, level: number, full: boolean, species?: Species): void {
  if (species === 'carp') shape(ctx, ellipse(438, 340, 52, 15), { fill: C.leaf, width: 4.5 });
  at(ctx, 438, 312, level >= 3 ? 1.05 : 0.95, () => {
    const fill = [C.copper, C.red, C.leaf, C.gold][level] ?? C.gold;
    if (full) shape(ctx, (c) => { c.ellipse(0, 1, 29, 18, 0, Math.PI, 0); c.closePath(); }, { fill: C.white, width: 4.5 });
    else shape(ctx, ellipse(0, 0, 34, 9), { fill: C.paper, width: 4.5 });
    if (level >= 3) print(ctx, poly([[-13, 24], [13, 24], [18, 36], [-18, 36]]), C.red, 4.5);
    shape(ctx, (c) => {
      c.moveTo(-35, 0);
      c.quadraticCurveTo(-29, 29, 0, 29);
      c.quadraticCurveTo(29, 29, 35, 0);
      if (full) c.closePath();
      else c.quadraticCurveTo(0, 17, -35, 0);
    }, { fill });
    if (level >= 2) shape(ctx, spiral(0, 18, 7, 1, 0, 1.2), { width: 3 });
  });
}
