// Runs in its own thread, started by studio.ts, so drawing never keeps the bot from answering.
import { parentPort } from 'node:worker_threads';
import { draw, type ArtJob } from './jobs.ts';

parentPort!.on('message', ({ id, job }: { id: number; job: ArtJob }) => {
  try {
    parentPort!.postMessage({ id, data: draw(job) });
  } catch (error) {
    parentPort!.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
});
