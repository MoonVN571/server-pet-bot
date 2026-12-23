import { createCanvas, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';

export type Ctx = SKRSContext2D;
export type Path = (ctx: Ctx) => void;

/** Folk woodblock palette: one dark key block over a few flat colors on paper. */
export const COLORS = {
  paper: '#f2e2c0', paperDeep: '#e9c987', white: '#fffaf0',
  ink: '#2a1b18', red: '#c63d2c', gold: '#e3a32c', leaf: '#4c7a5a',
  stone: '#9aa39b', stonePale: '#c3c8bd', pale: '#dcdccb', dusk: '#87938f', copper: '#b9703f', indigo: '#5d7ba0',
} as const;

const FULL = Math.PI * 2;

export interface Style {
  fill?: string;
  stroke?: string | null;
  width?: number;
  /** How far the color plate sits from the ink lines, like a print that was not aligned. */
  shift?: number;
  /** Keeps a shape flat when volume is on, for eyes and other small shiny parts. */
  flat?: boolean;
}

let rounded = 0;

/** Draws with light from the upper left, so every colored shape looks round instead of flat. */
export function withVolume(draw: () => void): void {
  rounded++;
  try { draw(); } finally { rounded--; }
}

/**
 * Shades the inside of a shape without knowing its size: a frame around the shape casts its shadow inwards,
 * dark on the lower right and light on the upper left. Shadows ignore the transform, so they are scaled by hand.
 */
function shade(ctx: Ctx, path: Path): void {
  const m = ctx.getTransform();
  const k = Math.hypot(m.a, m.b);
  ctx.save();
  ctx.beginPath();
  path(ctx);
  ctx.clip();
  for (const [color, dx, dy, blur] of [['rgba(42,27,24,.32)', -5, -7, 12], ['rgba(255,250,235,.5)', 3.5, 4.5, 7]] as const) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur * k;
    ctx.shadowOffsetX = dx * k;
    ctx.shadowOffsetY = dy * k;
    ctx.beginPath();
    ctx.rect(-4000, -4000, 8000, 8000);
    path(ctx);
    ctx.fillStyle = '#000';
    ctx.fill('evenodd');
  }
  ctx.restore();
}

export function shape(ctx: Ctx, path: Path, { fill, stroke = COLORS.ink, width = 5, shift = 0, flat = false }: Style): void {
  if (fill) {
    ctx.save();
    ctx.translate(shift, shift * 0.8);
    ctx.beginPath();
    path(ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    if (rounded > 0 && !flat) shade(ctx, path);
    ctx.restore();
  }
  if (stroke) {
    ctx.beginPath();
    path(ctx);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export const ellipse = (x: number, y: number, rx: number, ry = rx): Path => (ctx) => {
  ctx.moveTo(x + rx, y);
  ctx.ellipse(x, y, rx, ry, 0, 0, FULL);
};

export const poly = (points: readonly (readonly [number, number])[], closed = true): Path => (ctx) => {
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (closed) ctx.closePath();
};

export const box = (x: number, y: number, w: number, h: number, r: number): Path => (ctx) => ctx.roundRect(x, y, w, h, r);

/** The carved spiral, the signature of the style. `direction` is 1 for clockwise, -1 for counterclockwise. */
export const spiral = (x: number, y: number, radius: number, direction = 1, start = 0, turns = 1.5): Path => (ctx) => {
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const angle = start + direction * k * turns * FULL;
    const r = radius * (1 - k * 0.92);
    const [px, py] = [x + r * Math.cos(angle), y + r * Math.sin(angle)];
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
};

export const heart = (x: number, y: number, s: number): Path => (ctx) => {
  ctx.moveTo(x, y + s);
  ctx.bezierCurveTo(x - s * 1.9, y - s * 0.15, x - s * 1.05, y - s * 1.5, x, y - s * 0.5);
  ctx.bezierCurveTo(x + s * 1.05, y - s * 1.5, x + s * 1.9, y - s * 0.15, x, y + s);
  ctx.closePath();
};

/** Runs a drawing with its own origin, scale and rotation. */
export function at(ctx: Ctx, x: number, y: number, scale: number, draw: () => void, rotation = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

/** Speckled paper. Seeded, so the same picture always comes out identical. */
export function grain(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const { a, d } = ctx.getTransform();
  const key = [w, h, a, d].join();
  let sheet = grainSheets.get(key);
  if (!sheet) {
    sheet = createCanvas(Math.ceil(w * a), Math.ceil(h * d));
    const speck = sheet.getContext('2d');
    speck.scale(a, d);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (w * h) / 60; i++) {
      speck.fillStyle = random() < 0.65 ? 'rgba(242,226,192,.45)' : 'rgba(42,27,24,.10)';
      const size = 0.6 + random() * 1.6;
      speck.fillRect(random() * w, random() * h, size, size);
    }
    grainSheets.set(key, sheet);
  }
  ctx.drawImage(sheet, x, y, sheet.width / a, sheet.height / d);
}

/** The specks are the same every time, and there are only a handful of picture sizes. */
const grainSheets = new Map<string, Canvas>();

/** Draws with a paper rim around the silhouette, so ink lines stay visible on Discord's dark theme. */
export function withRim(ctx: Ctx, size: number, rim: number, draw: (ctx: Ctx) => void): void {
  const art = createCanvas(size, size);
  draw(art.getContext('2d'));
  const silhouette = createCanvas(size, size);
  const mask = silhouette.getContext('2d');
  mask.drawImage(art, 0, 0);
  mask.globalCompositeOperation = 'source-in';
  mask.fillStyle = COLORS.paper;
  mask.fillRect(0, 0, size, size);
  for (let i = 0; i < 32; i++) ctx.drawImage(silhouette, rim * Math.cos((i * FULL) / 32), rim * Math.sin((i * FULL) / 32));
  ctx.drawImage(art, 0, 0);
}
