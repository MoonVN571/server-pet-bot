import type { PlaceId } from '../../domain/places.ts';
import { at, box, COLORS as C, ellipse, poly, shape, spiral, type Ctx, type Path } from './brush.ts';

const print = (ctx: Ctx, path: Path, fill: string, width = 5) => shape(ctx, path, { fill, width, shift: 2.4 });
const flat = (ctx: Ctx, path: Path, fill: string) => shape(ctx, path, { fill, stroke: null });
const line = (ctx: Ctx, points: readonly (readonly [number, number])[], width = 3, stroke: string = C.ink) => shape(ctx, poly(points, false), { width, stroke });
const W = 800;
const H = 360;

/** A scene of 800 x 360. The pet stands left of the middle with its feet at y 318. */
export function drawPlace(ctx: Ctx, place: PlaceId, night: boolean): void {
  SCENES[place](ctx);
  if (!night) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  flat(ctx, (c) => c.rect(0, 0, W, H), '#8b93ad');
  ctx.restore();
  if (place === 'hoiAn') hangLanterns(ctx); // drawn again, because they light up the night
}

function sky(ctx: Ctx, color: string, sun?: readonly [x: number, y: number, r: number, color: string]): void {
  flat(ctx, (c) => c.rect(0, 0, W, H), color);
  if (sun) flat(ctx, ellipse(sun[0], sun[1], sun[2]), sun[3]);
}

function ground(ctx: Ctx, y: number, color: string): void {
  shape(ctx, (c) => c.rect(-10, y, W + 20, H), { fill: color, width: 6 });
}

/** Carved ripples between two heights. */
function water(ctx: Ctx, top: number, color: string = C.stonePale): void {
  ground(ctx, top, color);
  for (let i = 0; i < 46; i++) {
    const [x, y] = [(i * 173) % W, top + 14 + ((i * 47) % (H - top - 18))];
    const w = 9 + ((y - top) / (H - top)) * 14;
    shape(ctx, (c) => { c.moveTo(x - w, y); c.quadraticCurveTo(x, y - w * 0.4, x + w, y); }, { stroke: C.white, width: 3 });
  }
}

function cloud(ctx: Ctx, x: number, y: number, s: number): void {
  at(ctx, x, y, s, () => {
    shape(ctx, (c) => { c.moveTo(-60, 14); c.bezierCurveTo(-76, -6, -48, -20, -36, -8); c.bezierCurveTo(-28, -34, 12, -34, 18, -12); c.bezierCurveTo(36, -24, 64, -10, 58, 14); c.closePath(); }, { fill: C.white, width: 4.5 });
    shape(ctx, spiral(-8, -4, 11), { width: 3 });
  });
}

function sampan(ctx: Ctx, x: number, y: number, s: number, color: string = C.copper): void {
  at(ctx, x, y, s, () => {
    print(ctx, (c) => { c.moveTo(-175, -26); c.quadraticCurveTo(-110, 6, 0, 6); c.quadraticCurveTo(110, 6, 175, -26); c.quadraticCurveTo(130, 42, 60, 44); c.lineTo(-60, 44); c.quadraticCurveTo(-130, 42, -175, -26); c.closePath(); }, color, 6);
    shape(ctx, (c) => { c.moveTo(-150, 0); c.quadraticCurveTo(0, 34, 150, 0); }, { width: 3.5 });
  });
}

function lotus(ctx: Ctx, x: number, y: number, s: number): void {
  at(ctx, x, y, s, () => {
    for (const turn of [-0.95, 0.95, -0.5, 0.5, 0]) at(ctx, 0, 0, 1, () => {
      shape(ctx, (c) => { c.moveTo(0, 6); c.quadraticCurveTo(-18, -16, 0, -44); c.quadraticCurveTo(18, -16, 0, 6); c.closePath(); }, { fill: C.white, width: 4.5 });
      flat(ctx, (c) => { c.moveTo(0, -42); c.quadraticCurveTo(-10, -28, 0, -20); c.quadraticCurveTo(10, -28, 0, -42); }, C.red);
    }, turn);
  });
}

function pad(ctx: Ctx, x: number, y: number, r: number): void {
  shape(ctx, (c) => { c.moveTo(x, y); c.ellipse(x, y, r, r * 0.36, 0, 0.3, Math.PI * 2 - 0.1); c.closePath(); }, { fill: C.leaf, width: 4 });
}

function lantern(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  at(ctx, x, y, s, () => {
    flat(ctx, ellipse(0, 0, 34), 'rgba(227,163,44,.28)');
    print(ctx, ellipse(0, 0, 21, 18), color, 4.5);
    for (const w of [7, 15]) shape(ctx, ellipse(0, 0, w, 18), { width: 2.2 });
    for (const top of [-22, 14]) print(ctx, box(-9, top, 18, 7, 2), C.gold, 3.5);
    line(ctx, [[0, 22], [0, 36]], 4, C.red);
  });
}

function hangLanterns(ctx: Ctx): void {
  const wire = (from: number, y: number, to: number, colors: readonly string[]) => {
    shape(ctx, (c) => { c.moveTo(from, y); c.quadraticCurveTo((from + to) / 2, y + 62, to, y); }, { width: 3 });
    colors.forEach((color, i) => { const k = (i + 0.7) / (colors.length + 0.4); lantern(ctx, from + (to - from) * k, y + 124 * k * (1 - k) + 24, 1, color); });
  };
  wire(-10, 8, 400, [C.red, C.gold, C.leaf, C.red, C.white]);
  wire(400, 8, 810, [C.gold, C.red, C.white, C.leaf, C.red]);
}

const SCENES: Record<PlaceId, (ctx: Ctx) => void> = {
  dongThap: (ctx) => {
    sky(ctx, C.paper, [590, 96, 62, C.gold]);
    cloud(ctx, 400, 60, 0.9);
    cloud(ctx, 715, 128, 0.6);
    for (let x = -20; x < W + 40; x += 58) print(ctx, ellipse(x, 178 + ((x * 7) % 13), 42, 26), C.leaf, 5);
    water(ctx, 186);
    for (const [x, y, r] of [[40, 214, 26], [420, 206, 24], [520, 222, 34], [640, 208, 26], [748, 226, 36], [455, 256, 42], [585, 268, 50], [715, 284, 52], [500, 318, 56], [650, 336, 58], [775, 340, 40], [24, 268, 40]] as const) pad(ctx, x, y, r);
    for (const [x, y, s] of [[430, 200, 0.55], [648, 202, 0.55], [540, 214, 0.75], [760, 218, 0.8], [600, 258, 1.1], [470, 246, 0.9], [728, 272, 1.15], [30, 258, 0.9], [530, 310, 1.2], [668, 326, 1.3]] as const) lotus(ctx, x, y, s);
    sampan(ctx, 214, 308, 1.08);
  },

  hoiAn: (ctx) => {
    sky(ctx, C.paperDeep);
    const house = (x: number, w: number, top: number, wall: string, shutters: string) => {
      print(ctx, box(x, top, w, 320 - top, 0), wall, 6);
      print(ctx, poly([[x - 16, top + 6], [x + 14, top - 40], [x + w - 14, top - 40], [x + w + 16, top + 6]]), C.copper, 6);
      for (let i = 1; i < w / 26; i++) line(ctx, [[x + 14 + i * 26 - 8, top - 38], [x + i * 26, top + 2]], 2.8);
      for (const wx of [x + w * 0.24, x + w * 0.76]) {
        print(ctx, box(wx - 24, top + 24, 48, 54, 2), C.ink, 4.5);
        for (const side of [-1, 1]) { print(ctx, box(wx + (side < 0 ? -36 : 16), top + 22, 20, 58, 2), shutters, 4); for (let y = top + 32; y < top + 76; y += 10) line(ctx, [[wx + (side < 0 ? -33 : 19), y], [wx + (side < 0 ? -19 : 33), y]], 2.2); }
      }
      print(ctx, box(x + 10, top + 98, w - 20, 9, 2), C.copper, 4);
      print(ctx, box(x + w / 2 - 34, 214, 68, 100, 2), C.ink, 5);
      for (const side of [-1, 1]) print(ctx, box(x + w / 2 + (side < 0 ? -56 : 32), 212, 24, 102, 2), shutters, 4);
    };
    house(20, 230, 92, C.gold, C.leaf);
    house(276, 220, 74, C.paper, C.copper);
    house(522, 250, 96, C.gold, C.dusk);
    ground(ctx, 306, C.stonePale);
    for (let i = 0; i < 22; i++) shape(ctx, box((i * 149) % 790, 318 + ((i * 7) % 4) * 11, 30 + (i % 3) * 8, 7, 3), { width: 2.4 });
    hangLanterns(ctx);
  },

  daLat: (ctx) => {
    sky(ctx, C.paper, [610, 104, 54, C.paperDeep]);
    const hill = (y: number, rise: number, fill: string, shiftX: number) => shape(ctx, (c) => { c.moveTo(-20, H); c.lineTo(-20, y); for (let x = -20; x < W + 40; x += 200) c.quadraticCurveTo(x + 100 + shiftX, y - rise, x + 200, y); c.lineTo(W + 20, H); c.closePath(); }, { fill, width: 5.5 });
    const pine = (x: number, y: number, s: number, fill: string = C.leaf) => at(ctx, x, y, s, () => {
      print(ctx, box(-6, -20, 12, 26, 2), C.copper, 4.5);
      for (const [top, w] of [[-62, 40], [-92, 32], [-120, 23]] as const) print(ctx, poly([[-w, top + 48], [0, top], [w, top + 48]]), fill, 5);
    });
    hill(176, 60, C.stonePale, 30);
    for (let x = 20; x < W; x += 74) pine(x, 178 - ((x * 13) % 26), 0.5, C.dusk);
    flat(ctx, box(-20, 172, 560, 20, 10), 'rgba(255,250,240,.75)');
    hill(226, 50, '#8fa98f', -40);
    for (const [x, y, s] of [[60, 222, 0.9], [330, 212, 0.85], [420, 214, 1.05], [510, 224, 0.9], [610, 208, 1.15], [700, 222, 0.95], [770, 214, 1.1]] as const) pine(x, y, s);
    flat(ctx, box(300, 214, 560, 24, 12), 'rgba(255,250,240,.7)');
    ground(ctx, 296, C.leaf);
    const hydrangea = (x: number, y: number, s: number, fill: string) => at(ctx, x, y, s, () => {
      for (const side of [-1, 1]) print(ctx, (c) => { c.moveTo(0, 22); c.quadraticCurveTo(side * 40, 4, side * 48, 26); c.quadraticCurveTo(side * 24, 40, 0, 22); c.closePath(); }, C.leaf, 4);
      print(ctx, ellipse(0, 0, 30, 27), fill, 5);
      for (const [dx, dy] of [[-14, -8], [4, -14], [16, 0], [-4, 4], [-18, 10], [8, 14]] as const) for (const [px, py] of [[-4, 0], [4, 0], [0, -4], [0, 4]] as const) flat(ctx, ellipse(dx + px, dy + py, 3.8), fill === C.white ? C.gold : C.white);
    });
    for (const [x, y, s, fill] of [[34, 322, 0.9, C.indigo], [392, 326, 1, C.red], [470, 338, 1.15, C.indigo], [560, 322, 0.95, C.white], [640, 340, 1.2, C.indigo], [738, 326, 1.1, C.red]] as const) hydrangea(x, y, s, fill);
  },

  caiRang: (ctx) => {
    sky(ctx, C.paper, [470, 92, 56, C.gold]);
    cloud(ctx, 330, 52, 0.8);
    for (let x = 0; x < W + 40; x += 66) {
      line(ctx, [[x, 176], [x + 4, 130]], 6);
      for (const a of [-1, -0.45, 0.45, 1]) shape(ctx, (c) => { c.moveTo(x + 4, 130); c.quadraticCurveTo(x + 4 + a * 22, 112, x + 4 + a * 34, 134); }, { stroke: C.leaf, width: 7 });
    }
    print(ctx, box(-10, 164, W + 20, 26, 0), C.leaf, 5);
    water(ctx, 184);
    const market = (x: number, y: number, s: number, fruit: string, sign: Path, signColor: string) => at(ctx, x, y, s, () => {
      line(ctx, [[-96, 0], [-96, -178]], 9);
      line(ctx, [[-96, 0], [-96, -178]], 4, C.copper);
      line(ctx, [[-96, -172], [-70, -150]], 3);
      at(ctx, -68, -128, 1, () => print(ctx, sign, signColor, 4.5));
      print(ctx, poly([[24, -14], [34, -76], [112, -76], [122, -14]]), C.paperDeep, 5);
      for (const px of [52, 72, 92]) line(ctx, [[px, -74], [px, -16]], 2.6);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) print(ctx, ellipse(-62 + row * 9 + i * 19, -20 - row * 16, 11), fruit, 4);
      sampan(ctx, 0, 0, 1);
    });
    market(640, 238, 0.86, C.gold, (c) => { c.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2); }, C.gold);
    market(420, 214, 0.52, C.red, (c) => { c.ellipse(0, 0, 18, 18, 0, 0, Math.PI * 2); }, C.red);
    for (const [x, r, f] of [[330, 15, C.leaf], [352, 13, C.gold], [342, 12, C.red], [70, 13, C.gold], [90, 15, C.leaf]] as const) print(ctx, ellipse(x, 296 - (r === 12 ? 18 : 0), r), f, 4.5);
    sampan(ctx, 214, 308, 1.08);
  },

  saPa: (ctx) => {
    sky(ctx, C.paper, [560, 74, 44, C.gold]);
    for (const [x, w, top, fill] of [[60, 190, 40, C.stonePale], [300, 220, 24, C.stone], [540, 200, 62, C.stonePale], [740, 190, 30, C.stone]] as const) {
      print(ctx, (c) => { c.moveTo(x - w, 220); c.quadraticCurveTo(x - w * 0.3, top + 40, x, top); c.quadraticCurveTo(x + w * 0.34, top + 50, x + w, 220); c.closePath(); }, fill, 5.5);
      shape(ctx, (c) => { c.moveTo(x - 4, top + 26); c.quadraticCurveTo(x + 22, top + 70, x + 12, top + 110); }, { width: 3.2 });
    }
    cloud(ctx, 170, 132, 0.9);
    cloud(ctx, 440, 118, 1.1);
    cloud(ctx, 690, 140, 0.8);
    [C.leaf, C.gold, C.leaf, C.paperDeep, C.gold, C.leaf].forEach((fill, i) => {
      const y = 168 + i * 24;
      shape(ctx, (c) => { c.moveTo(-20, H); c.lineTo(-20, y + 20); c.bezierCurveTo(140, y + 44 - i * 6, 260, y - 14, 420, y + 14); c.bezierCurveTo(560, y + 38, 660, y - 20, W + 20, y + 4); c.lineTo(W + 20, H); c.closePath(); }, { fill, width: 5.5 });
      for (let x = 12 + (i % 2) * 14; x < W; x += 34) {
        const ry = y + 26 + Math.sin(x / 90 + i) * 7;
        shape(ctx, (c) => { c.moveTo(x, ry + 7); c.lineTo(x - 4, ry); c.moveTo(x, ry + 7); c.lineTo(x + 4, ry); }, { width: 2.2 });
      }
    });
    at(ctx, 640, 232, 0.95, () => {
      for (const x of [-46, 0, 46]) line(ctx, [[x, 10], [x, 46]], 7);
      print(ctx, box(-60, -34, 120, 46, 2), C.copper, 5);
      print(ctx, box(-14, -24, 28, 36, 2), C.ink, 4);
      print(ctx, poly([[-86, -28], [-34, -84], [34, -84], [86, -28]]), C.paperDeep, 6);
      for (const x of [-44, -22, 0, 22, 44]) line(ctx, [[x * 0.7, -80], [x * 1.4, -32]], 2.8);
    });
    ground(ctx, 312, C.leaf);
  },

  hue: (ctx) => {
    sky(ctx, C.paper, [120, 84, 48, C.gold]);
    cloud(ctx, 300, 52, 0.8);
    cloud(ctx, 690, 44, 0.7);
    print(ctx, box(330, 176, 480, 140, 2), C.stone, 6);
    for (let y = 200; y < 300; y += 24) { line(ctx, [[330, y], [810, y]], 2.4); for (let x = 348 + ((y / 24) % 2) * 24; x < 810; x += 48) line(ctx, [[x, y - 24], [x, y]], 2.4); }
    for (const [x, w, h] of [[430, 38, 66], [570, 54, 86], [710, 38, 66]] as const) print(ctx, (c) => { c.moveTo(x - w / 2, 316); c.lineTo(x - w / 2, 316 - h + w / 2); c.arc(x, 316 - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, 316); c.closePath(); }, C.ink, 5);
    const pavilion = (x: number, y: number, w: number, tiles: string) => {
      for (let px = x - w / 2 + 14; px <= x + w / 2 - 10; px += (w - 26) / 5) print(ctx, box(px - 5, y - 40, 10, 42, 2), C.red, 4);
      print(ctx, (c) => { c.moveTo(x - w / 2 - 30, y - 36); c.quadraticCurveTo(x - w / 2 - 4, y - 46, x - w / 2 + 18, y - 78); c.lineTo(x + w / 2 - 18, y - 78); c.quadraticCurveTo(x + w / 2 + 4, y - 46, x + w / 2 + 30, y - 36); c.closePath(); }, tiles, 5.5);
      for (let px = x - w / 2 + 26; px < x + w / 2 - 20; px += 18) line(ctx, [[px, y - 76], [px + (px - x) * 0.1, y - 40]], 2.6);
      print(ctx, box(x - w / 2 + 12, y - 86, w - 24, 10, 3), tiles, 4.5);
      for (const side of [-1, 1]) shape(ctx, spiral(x + side * (w / 2 + 26), y - 46, 9, side, side > 0 ? Math.PI : 0), { width: 4 });
    };
    pavilion(420, 178, 130, C.leaf);
    pavilion(720, 178, 130, C.leaf);
    pavilion(570, 178, 170, C.gold);
    pavilion(570, 98, 100, C.gold);
    ground(ctx, 304, C.paperDeep);
    for (const y of [322, 342]) line(ctx, [[0, y], [W, y]], 2.4);
    for (let i = 0; i < 14; i++) line(ctx, [[i * 64, 304], [i * 64 - 14, H]], 2.4);
    // A flamboyant tree in bloom
    shape(ctx, (c) => { c.moveTo(24, 310); c.quadraticCurveTo(34, 230, 20, 170); c.moveTo(30, 220); c.quadraticCurveTo(60, 190, 84, 172); }, { width: 17 });
    shape(ctx, (c) => { c.moveTo(24, 310); c.quadraticCurveTo(34, 230, 20, 170); c.moveTo(30, 220); c.quadraticCurveTo(60, 190, 84, 172); }, { stroke: C.copper, width: 9 });
    for (const [x, y, r] of [[-6, 158, 40], [44, 138, 44], [92, 158, 34], [24, 178, 32]] as const) print(ctx, ellipse(x, y, r, r * 0.7), C.red, 5.5);
    for (const [x, y] of [[10, 146], [48, 124], [66, 148], [96, 152], [26, 178]] as const) shape(ctx, ellipse(x, y, 5), { fill: C.gold, width: 2.6 });
  },

  haLong: (ctx) => {
    sky(ctx, C.paper, [430, 100, 50, C.gold]);
    cloud(ctx, 560, 50, 0.8);
    const karst = (x: number, base: number, w: number, h: number, fill: string) => {
      print(ctx, (c) => { c.moveTo(x - w, base); c.bezierCurveTo(x - w * 1.02, base - h * 0.5, x - w * 0.7, base - h * 0.96, x - w * 0.18, base - h); c.bezierCurveTo(x + w * 0.3, base - h * 1.04, x + w * 0.5, base - h * 0.72, x + w * 0.72, base - h * 0.6); c.bezierCurveTo(x + w, base - h * 0.46, x + w, base - h * 0.2, x + w * 1.04, base); c.closePath(); }, fill, 5.5);
      for (const k of [-0.5, -0.05, 0.4]) shape(ctx, (c) => { c.moveTo(x + w * k, base - h * 0.62); c.quadraticCurveTo(x + w * k + 9, base - h * 0.4, x + w * k - 3, base - h * 0.16); }, { width: 3.2 });
      for (const [k, t] of [[-0.42, 0.9], [-0.1, 0.99], [0.3, 0.82]] as const) print(ctx, ellipse(x + w * k, base - h * t, w * 0.27, w * 0.15), C.leaf, 4);
    };
    karst(330, 200, 52, 92, C.stonePale);
    karst(60, 200, 80, 140, C.stonePale);
    karst(520, 200, 60, 112, C.stonePale);
    water(ctx, 196);
    karst(748, 236, 86, 186, C.stone);
    karst(604, 228, 48, 120, C.stone);
    at(ctx, 470, 262, 0.92, () => {
      for (const [x, h, w] of [[-52, 116, 44], [6, 142, 54], [60, 104, 40]] as const) {
        line(ctx, [[x, 0], [x, -h - 6]], 6);
        print(ctx, (c) => { c.moveTo(x + 3, -h); c.quadraticCurveTo(x + w, -h + 12, x + w, -34); c.lineTo(x + 3, -18); c.closePath(); }, C.red, 5);
        for (const k of [0.3, 0.55, 0.8]) line(ctx, [[x + 3, -h + (h - 18) * k], [x + w * (0.82 + k * 0.18), -h + 8 + (h - 42) * k]], 2.8);
      }
      print(ctx, (c) => { c.moveTo(-104, -20); c.lineTo(104, -20); c.quadraticCurveTo(96, 22, 70, 24); c.lineTo(-70, 24); c.quadraticCurveTo(-96, 22, -104, -20); c.closePath(); }, C.copper, 6);
      line(ctx, [[-94, -4], [94, -4]], 3);
    });
    // The jetty
    for (const x of [30, 150, 280, 398]) print(ctx, box(x, 300, 17, 70, 2), C.copper, 5);
    print(ctx, box(-12, 300, 440, 26, 3), C.paperDeep, 6);
    for (let x = 26; x < 420; x += 38) line(ctx, [[x, 302], [x, 324]], 3);
  },

  phuQuoc: (ctx) => {
    sky(ctx, C.gold);
    flat(ctx, (c) => c.rect(0, 0, W, 66), C.red);
    flat(ctx, (c) => { c.moveTo(0, 66); for (let x = 0; x < W; x += 80) c.quadraticCurveTo(x + 40, 84, x + 80, 66); c.lineTo(W, 60); c.lineTo(0, 60); c.closePath(); }, C.red);
    shape(ctx, ellipse(500, 196, 82), { fill: C.paper, width: 6 });
    for (const [x, y, w] of [[120, 104, 90], [330, 84, 70], [640, 112, 100]] as const) flat(ctx, box(x - w / 2, y, w, 11, 6), C.paper);
    water(ctx, 198, C.dusk);
    for (const [y, w] of [[212, 116], [228, 88], [244, 56], [258, 28]] as const) flat(ctx, box(500 - w / 2, y, w, 7, 4), C.paper);
    shape(ctx, (c) => { c.moveTo(-20, H + 10); c.lineTo(-20, 268); c.bezierCurveTo(160, 252, 360, 300, 560, 290); c.bezierCurveTo(680, 284, 740, 300, W + 20, 292); c.lineTo(W + 20, H + 10); c.closePath(); }, { fill: C.white, width: 5.5 });
    shape(ctx, (c) => { c.moveTo(-20, H + 10); c.lineTo(-20, 282); c.bezierCurveTo(160, 266, 360, 312, 560, 302); c.bezierCurveTo(680, 296, 740, 312, W + 20, 304); c.lineTo(W + 20, H + 10); c.closePath(); }, { fill: C.paperDeep, width: 4 });
    const palm = (x: number, y: number, s: number, lean: number) => at(ctx, x, y, s, () => {
      const trunk: Path = (c) => { c.moveTo(-9, 0); c.quadraticCurveTo(lean * 0.2 - 8, -110, lean - 6, -196); c.lineTo(lean + 6, -196); c.quadraticCurveTo(lean * 0.3 + 12, -100, 13, 0); c.closePath(); };
      print(ctx, trunk, C.copper, 5.5);
      for (let i = 1; i < 8; i++) { const k = i / 8; line(ctx, [[lean * k * k - 8, -196 * k], [lean * k * k + 10, -196 * k + 5]], 2.6); }
      for (const [dx, dy, bend] of [[-92, 26, -46], [-70, -34, -50], [26, -72, -14], [-34, -70, -18], [78, -30, -52], [94, 34, -44], [-34, 58, -14], [44, 62, -12]] as const) {
        print(ctx, (c) => { c.moveTo(lean, -198); c.quadraticCurveTo(lean + dx * 0.5, -198 + dy * 0.5 + bend, lean + dx, -198 + dy); c.quadraticCurveTo(lean + dx * 0.45, -198 + dy * 0.5 + bend * 0.35, lean, -198); c.closePath(); }, C.leaf, 4.5);
      }
      for (const cx of [-10, 9]) print(ctx, ellipse(lean + cx, -186, 10), C.copper, 4);
    });
    palm(700, 326, 1.05, -54);
    palm(34, 300, 0.9, 40);
    at(ctx, 440, 334, 1, () => {
      shape(ctx, (c) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; const r = i % 2 ? 8 : 20; if (i) c.lineTo(r * Math.sin(a), -r * Math.cos(a)); else c.moveTo(0, -20); } c.closePath(); }, { fill: C.red, width: 4.5 });
    }, 0.3);
    print(ctx, (c) => { c.moveTo(556, 340); c.bezierCurveTo(540, 318, 580, 310, 584, 340); c.closePath(); }, C.white, 4.5);
    for (const x of [561, 569, 577]) line(ctx, [[570, 340], [x, 322]], 2.4);
  },
};
