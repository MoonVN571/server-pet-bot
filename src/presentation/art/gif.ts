import gifenc from 'gifenc'; // CommonJS, so it only has a default export

const TRANSPARENT = 0;
const MAX_COLORS = 255;

export interface Frame {
  /** RGBA pixels. */
  data: Uint8ClampedArray;
  delay: number;
}

const bucketOf = (data: Uint8ClampedArray, i: number) => ((data[i]! >> 3) << 10) | ((data[i + 1]! >> 3) << 5) | (data[i + 2]! >> 3);

/**
 * Encodes a looping GIF for flat drawings. All frames share one palette, so colors never flicker, and pixels
 * that did not change are left out, which keeps the file small.
 */
export function encodeGif(width: number, height: number, frames: readonly Frame[]): Buffer {
  const { palette, indexOf } = buildPalette(frames);
  const gif = gifenc.GIFEncoder();
  let shown: Uint8Array | null = null;
  for (const { data, delay } of frames) {
    const pixels = new Uint8Array(width * height);
    for (let p = 0, i = 0; p < pixels.length; p++, i += 4) pixels[p] = indexOf[bucketOf(data, i)]!;
    const drawn = shown ? pixels.map((color, p) => (color === shown![p] ? TRANSPARENT : color)) : pixels;
    gif.writeFrame(drawn, width, height, { ...(shown ? {} : { palette, repeat: 0 }), delay, transparent: true, transparentIndex: TRANSPARENT, dispose: 1 });
    shown = pixels;
  }
  gif.finish();
  return Buffer.from(gif.bytes());
}

/** The most common colors, and for each of the 32,768 possible buckets the closest one of them. */
function buildPalette(frames: readonly Frame[]) {
  const counts = new Uint32Array(1 << 15);
  const sums = new Float64Array((1 << 15) * 3);
  for (const { data } of frames) {
    for (let i = 0; i < data.length; i += 4) {
      const bucket = bucketOf(data, i);
      counts[bucket]!++;
      for (let c = 0; c < 3; c++) sums[bucket * 3 + c]! += data[i + c]!;
    }
  }
  const used = [...counts.keys()].filter((bucket) => counts[bucket]! > 0).sort((a, b) => counts[b]! - counts[a]!);
  const colorOf = (bucket: number) => [0, 1, 2].map((c) => Math.round(sums[bucket * 3 + c]! / counts[bucket]!)) as [number, number, number];
  const palette: [number, number, number][] = [[0, 0, 0], ...used.slice(0, MAX_COLORS).map(colorOf)];

  const indexOf = new Uint8Array(1 << 15);
  used.forEach((bucket, rank) => {
    if (rank < MAX_COLORS) return void (indexOf[bucket] = rank + 1);
    const [r, g, b] = colorOf(bucket);
    let best = Infinity;
    for (let p = 1; p < palette.length; p++) {
      const [pr, pg, pb] = palette[p]!;
      const distance = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
      if (distance < best) { best = distance; indexOf[bucket] = p; }
    }
  });
  return { palette, indexOf };
}
