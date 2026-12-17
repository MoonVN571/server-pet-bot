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
import { DressPet } from './application/use-cases/dress-pet.ts';
import { EarnDaily } from './application/use-cases/earn-daily.ts';
import { GetOverview } from './application/use-cases/get-overview.ts';
import { ImproveHome } from './application/use-cases/improve-home.ts';
import { openDatabase } from './infrastructure/mongo/database.ts';
import { Bot } from './presentation/bot.ts';
import { nameChannel } from './presentation/channel-name.ts';
import { ChatListener } from './presentation/chat-listener.ts';
import { LeaderboardCommand } from './presentation/commands/leaderboard.ts';
import { PetCommand } from './presentation/commands/pet.ts';
import { SetupCommand } from './presentation/commands/setup.ts';
import { CareHandler } from './presentation/components/care.ts';
import { CoaxHandler } from './presentation/components/coax.ts';
import { EventHandler } from './presentation/components/event.ts';
import { HomeHandler } from './presentation/components/home.ts';
import { NameHandler } from './presentation/components/name.ts';
import { OpenHandler } from './presentation/components/open.ts';
import { QuestsHandler } from './presentation/components/quests.ts';
import { SettingsHandler } from './presentation/components/settings.ts';
import { WardrobeHandler } from './presentation/components/wardrobe.ts';
import { EmojiBook } from './presentation/emoji-book.ts';
import { MomentPoster } from './presentation/moment-poster.ts';
import { PanelKit } from './presentation/panels/kit.ts';
import { PetChannel } from './presentation/pet-channel.ts';
import { Scheduler } from './presentation/scheduler.ts';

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
const { guilds, pets, members } = database;

// Application
const mutex = new KeyedMutex();
const finder = new PetFinder(guilds, pets);
const overview = new GetOverview(finder, members);
const leaderboard = new GetLeaderboard(guilds, pets, members);
const care = new CareForPet(finder, pets, members, mutex);
const play = new PlayEvent(guilds, finder, pets, members, mutex, Math.random);
const startMoment = new StartMoment(guilds, pets, mutex, Math.random);

// Presentation
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  allowedMentions: { parse: [] },
});
const emojis = new EmojiBook();
const kit = new PanelKit(emojis);
const channel = new PetChannel(client);
const chat = new ChatListener(care, kit, channel);
const poster = new MomentPoster(channel, kit, play, Math.random);
const settings = new SettingsHandler(guilds, finder, new ConfigureGuild(guilds, mutex), startMoment, poster, kit);
const name = new NameHandler(finder, new AdoptPet(guilds, pets, mutex), new RenamePet(finder, pets, mutex), kit);
const bot = new Bot(
  client,
  [new PetCommand(finder, kit), new SetupCommand(settings), new LeaderboardCommand(leaderboard, kit)],
  [
    new CareHandler(care, kit, channel),
    new CoaxHandler(new CoaxPet(finder, pets, mutex), kit),
    new EventHandler(play, kit, channel),
    new OpenHandler(overview, leaderboard, kit),
    new HomeHandler(overview, new ImproveHome(overview, pets, members, mutex), kit, channel),
    new WardrobeHandler(overview, new DressPet(overview, pets, members, mutex), kit),
    new QuestsHandler(new EarnDaily(overview, members, mutex), kit),
    settings,
    name,
  ],
  [name],
  emojis,
  chat,
  new Scheduler(guilds, chat, channel, kit, poster, play, startMoment, new RenameChannel(guilds, finder, mutex, nameChannel)),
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
