import { existsSync } from 'node:fs';
import { createBot } from './bot.ts';
import { PetService } from './service.ts';
import { MongoStore } from './store.ts';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// Local development only; Railway injects real environment variables.
if (existsSync('.env')) process.loadEnvFile('.env');

const { DISCORD_TOKEN: token, MONGODB_URI: uri, MONGODB_DB: dbName } = process.env;
if (!token || !uri) {
  const missing = [!token && 'DISCORD_TOKEN', !uri && 'MONGODB_URI'].filter(Boolean).join(', ');
  fail(`Missing environment variables: ${missing}`);
}

// Only the error name is logged, so the connection string can never leak.
const store = await MongoStore.connect(uri, dbName || 'server_pet_bot').catch((error: Error) =>
  fail(`Could not connect to MongoDB (${error.name}). Check MONGODB_URI and network access.`),
);
const bot = createBot(new PetService(store));

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal} received, shutting down`);
  await bot.stop().catch(() => {});
  await store.close().catch(() => {});
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await bot.login(token).catch(async (error: Error) => {
  await store.close();
  fail(`Could not log in to Discord: ${error.message}`);
});
