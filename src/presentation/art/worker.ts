// Runs in its own thread, started by studio.ts, so drawing never keeps the bot from answering.
import { parentPort } from 'node:worker_threads';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { draw, type ArtJob } from './jobs.ts';

setFlagsFromString('--expose-gc');
const collect = runInNewContext('gc') as () => void;

parentPort!.on('message', ({ id, job }: { id: number; job: ArtJob }) => {
  let answer: object;
  try {
    answer = { id, data: draw(job) };
  } catch (error) {
    answer = { id, error: error instanceof Error ? error.message : String(error) };
  }
  // Canvases live outside the JavaScript heap, so Node does not notice how much they take. Free them now.
  collect();
  setImmediate(() => parentPort!.postMessage(answer));
});
