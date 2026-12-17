import type { SKRSContext2D } from '@napi-rs/canvas';

export type Ctx = SKRSContext2D;

export const COLORS = {
  ink: '#22304f',
  jade: '#58c9a3', jadeDark: '#36a584', jadeLight: '#c9f2dc',
  gold: '#ffc94d', goldDark: '#f0a02c', goldLight: '#fff0b8',
  coral: '#ff7a66', coralDark: '#e2543f', blush: '#ff9d8f',
  cream: '#fff6e5', sand: '#f2dcb8', wood: '#b9784a', woodDark: '#8f5733',
  sky: '#8fd3f4', skyDark: '#4f9fd8', night: '#2d3a6b', nightDark: '#1f2850',
  lilac: '#a99cf0', grey: '#8e99b3', greyLight: '#d5dbe8', white: '#ffffff',
} as const;

export interface Style {
  fill?: string;
  stroke?: string | null;
  width?: number;
}

/** Draws a path with the house style: flat fill and a thick, rounded ink outline. */
export function shape(ctx: Ctx, path: (ctx: Ctx) => void, { fill, stroke = COLORS.ink, width = 5 }: Style): void {
  ctx.beginPath();
  path(ctx);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export const ellipse = (x: number, y: number, rx: number, ry = rx, rotation = 0) => (ctx: Ctx) =>
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);

/** An SVG-like polyline or closed polygon. */
export const poly = (points: readonly (readonly [number, number])[], closed = true) => (ctx: Ctx) => {
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (closed) ctx.closePath();
};

export const box = (x: number, y: number, w: number, h: number, r: number) => (ctx: Ctx) => ctx.roundRect(x, y, w, h, r);

export const star = (x: number, y: number, outer: number, inner = outer * 0.5, tips = 5) =>
  poly(Array.from({ length: tips * 2 }, (_, i) => {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / tips - Math.PI / 2;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)] as const;
  }));

export const heart = (x: number, y: number, s: number) => (ctx: Ctx) => {
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.9, y - s * 1.2, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.9, y - s * 1.2, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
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
