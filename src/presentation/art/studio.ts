import { Worker } from 'node:worker_threads';
import type { ArtJob } from './jobs.ts';

/** About 20 MB at most: a picture is some 200 KB. */
const CACHE_SIZE = 100;

interface Waiting {
  resolve(data: Buffer): void;
  reject(error: Error): void;
}

/**
 * Draws pictures in one background thread and remembers the latest ones. The thread starts with the first
 * picture, and a new one starts if it ever crashes. It keeps the process alive only while it is drawing.
 */
export class Studio {
  private worker: Worker | null = null;
  private lastId = 0;
  private readonly waiting = new Map<number, Waiting>();
  /** Jobs the thread has not been given yet. It gets one at a time, so it can free memory in between. */
  private readonly queue: { id: number; job: ArtJob }[] = [];
  private busy = false;
  private readonly cache = new Map<string, Promise<Buffer>>();

  /** The same picture asked for twice, even at the same moment, is drawn once. */
  render(job: ArtJob): Promise<Buffer> {
    const key = JSON.stringify(job);
    const picture = this.cache.get(key) ?? this.draw(job);
    // Moving it to the end makes the first entry the one that was not used for the longest time.
    this.cache.delete(key);
    this.cache.set(key, picture);
    if (this.cache.size > CACHE_SIZE) this.cache.delete(this.cache.keys().next().value!);
    picture.catch(() => { if (this.cache.get(key) === picture) this.cache.delete(key); });
    return picture;
  }

  private draw(job: ArtJob): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const id = ++this.lastId;
      this.waiting.set(id, { resolve, reject });
      this.queue.push({ id, job });
      this.next();
    });
  }

  private next(): void {
    if (this.busy) return;
    const task = this.queue.shift();
    if (!task) return void this.worker?.unref();
    this.busy = true;
    const worker = (this.worker ??= this.start());
    worker.ref();
    worker.postMessage(task);
  }

  private start(): Worker {
    const worker = new Worker(new URL('./worker.ts', import.meta.url));
    worker.on('message', ({ id, data, error }: { id: number; data?: Uint8Array; error?: string }) => {
      const waiting = this.waiting.get(id);
      this.waiting.delete(id);
      if (data) waiting?.resolve(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
      else waiting?.reject(new Error(`Could not draw: ${error}`));
      this.busy = false;
      this.next();
    });
    const fail = (error: Error) => {
      if (this.worker !== worker) return;
      this.worker = null;
      this.busy = false;
      this.queue.length = 0;
      for (const { reject } of this.waiting.values()) reject(error);
      this.waiting.clear();
    };
    worker.on('error', fail);
    worker.on('exit', (code) => fail(new Error(`The drawing thread stopped with code ${code}`)));
    return worker;
  }
}
