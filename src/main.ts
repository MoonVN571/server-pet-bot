// Starts the bot: settings, database, Discord, shutdown. The parts are wired together in app.ts.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { Client, GatewayIntentBits } from 'discord.js';
import { createApp } from './app.ts';
import { openDatabase } from './infrastructure/mongo/database.ts';
import { discoverAbilities } from './presentation/abilities.ts';
import { Bot } from './presentation/bot.ts';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// Local development only; Railway injects real environment variables.
if (existsSync('.env')) process.loadEnvFile('.env');
const { DISCORD_TOKEN: token, MONGODB_URI: uri, MONGODB_DB: databaseName, DEV_IDS = '' } = process.env;
if (!token || !uri) {
  const missing = [!token && 'DISCORD_TOKEN', !uri && 'MONGODB_URI'].filter(Boolean).join(', ');
  fail(`Missing environment variables: ${missing}`);
}

const abilities = await discoverAbilities(token, DEV_IDS.split(/[\s,]+/).filter(Boolean)).catch((error: Error) =>
  fail(`Could not log in to Discord: ${error.message}`),
);
if (!abilities.readsMessages) console.warn('Message Content Intent is off: prefix commands only work after a mention');

// Only the error name is logged, so the connection string can never leak.
const store = await openDatabase(uri, databaseName || 'server_pet_bot').catch((error: Error) =>
  fail(`Could not connect to MongoDB (${error.name}). Check MONGODB_URI and network access.`),
);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, ...(abilities.readsMessages ? [GatewayIntentBits.MessageContent] : []),
  ],
  allowedMentions: { parse: [] },
});
const bot = new Bot(client, createApp(store, { client, abilities, random: Math.random, newId: randomUUID }));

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

await bot.start(token).catch(async (error: Error) => {
  await store.close();
  fail(`Could not log in to Discord: ${error.message}`);
});
