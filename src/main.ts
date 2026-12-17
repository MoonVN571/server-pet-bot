// Composition root: the only place that knows every concrete class and wires them together.
import { existsSync } from 'node:fs';
import { Client, GatewayIntentBits } from 'discord.js';
import { KeyedMutex } from './application/keyed-mutex.ts';
import { PetFinder } from './application/pet-finder.ts';
import { AdoptPet } from './application/use-cases/adopt-pet.ts';
import { CareForPet } from './application/use-cases/care-for-pet.ts';
import { CoaxPet } from './application/use-cases/coax-pet.ts';
import { ConfigureGuild } from './application/use-cases/configure-guild.ts';
import { GetLeaderboard } from './application/use-cases/get-leaderboard.ts';
import { PlayEvent } from './application/use-cases/play-event.ts';
import { RenameChannel } from './application/use-cases/rename-channel.ts';
import { RenamePet } from './application/use-cases/rename-pet.ts';
import { StartMoment } from './application/use-cases/start-moment.ts';
import { openDatabase } from './infrastructure/mongo/database.ts';
import { Bot } from './presentation/bot.ts';
import { CareButton } from './presentation/buttons/care.ts';
import { CoaxButton } from './presentation/buttons/coax.ts';
import { EventButton } from './presentation/buttons/event.ts';
import { nameChannel } from './presentation/channel-name.ts';
import { ChatListener } from './presentation/chat-listener.ts';
import { AdoptCommand } from './presentation/commands/adopt.ts';
import { EventCommand } from './presentation/commands/event.ts';
import { LeaderboardCommand } from './presentation/commands/leaderboard.ts';
import { PetCommand } from './presentation/commands/pet.ts';
import { RenameCommand } from './presentation/commands/rename.ts';
import { SetupCommand } from './presentation/commands/setup.ts';
import { EmojiBook } from './presentation/emoji-book.ts';
import { MomentPoster } from './presentation/moment-poster.ts';
import { PetChannel } from './presentation/pet-channel.ts';
import { Scheduler } from './presentation/scheduler.ts';
import { Views } from './presentation/views.ts';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// Local development only; Railway injects real environment variables.
if (existsSync('.env')) process.loadEnvFile('.env');
const { DISCORD_TOKEN: token, MONGODB_URI: uri, MONGODB_DB: databaseName } = process.env;
if (!token || !uri) {
  const missing = [!token && 'DISCORD_TOKEN', !uri && 'MONGODB_URI'].filter(Boolean).join(', ');
  fail(`Missing environment variables: ${missing}`);
}

// Infrastructure. Only the error name is logged, so the connection string can never leak.
const database = await openDatabase(uri, databaseName || 'server_pet_bot').catch((error: Error) =>
  fail(`Could not connect to MongoDB (${error.name}). Check MONGODB_URI and network access.`),
);
const { guilds, pets, caretakers } = database;

// Application
const mutex = new KeyedMutex();
const finder = new PetFinder(guilds, pets);
const care = new CareForPet(finder, pets, caretakers, mutex);
const play = new PlayEvent(guilds, finder, pets, caretakers, mutex);
const startMoment = new StartMoment(guilds, pets, mutex, Math.random);

// Presentation
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  allowedMentions: { parse: [] },
});
const emojis = new EmojiBook();
const views = new Views(emojis);
const channel = new PetChannel(client);
const chat = new ChatListener(care, views, channel);
const poster = new MomentPoster(channel, views, play, Math.random);
const bot = new Bot(
  client,
  [
    new SetupCommand(new ConfigureGuild(guilds, mutex), guilds, views),
    new AdoptCommand(new AdoptPet(guilds, pets, mutex), views),
    new PetCommand(finder, views),
    new LeaderboardCommand(new GetLeaderboard(guilds, pets, caretakers), views),
    new RenameCommand(new RenamePet(finder, pets, mutex)),
    new EventCommand(startMoment, poster),
  ],
  [
    new CareButton(care, views, channel),
    new CoaxButton(new CoaxPet(finder, pets, mutex), views),
    new EventButton(play, views, channel),
  ],
  emojis,
  chat,
  new Scheduler(guilds, chat, channel, views, poster, play, startMoment, new RenameChannel(guilds, finder, mutex, nameChannel)),
);

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal} received, shutting down`);
  await bot.stop().catch(() => {});
  await database.close().catch(() => {});
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await bot.start(token).catch(async (error: Error) => {
  await database.close();
  fail(`Could not log in to Discord: ${error.message}`);
});
