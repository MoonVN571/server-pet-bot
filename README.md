# Pét Phường

A Discord bot that gives every server one shared virtual pet. Chatting feeds it and helps it grow; silence makes it hungry, then sulky, until it runs away. It never dies.

The full rules are in [SPEC.md](SPEC.md) (Vietnamese).

## Setup

1. Create an app in the [Discord Developer Portal](https://discord.com/developers/applications) and copy the token from **Bot**. No privileged intents are needed.
2. Under **OAuth2 > URL Generator**, pick the scopes `bot` and `applications.commands`, and the permissions **View Channels**, **Send Messages**, **Embed Links** and **Manage Channels**. Open the URL to invite the bot.
3. Have a MongoDB server ready. Standalone and replica set both work.
4. Run the bot (Node.js 22.13 or newer):

```sh
npm install
cp .env.example .env   # then fill it in
npm start
```

Slash commands are registered on startup.

In Discord, run `/nhanpet` and pick a **dedicated** text channel: the bot renames it to match the pet's mood.

## Environment variables

| Name | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | Yes | Bot token |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB` | No | Database name, defaults to `server_pet_bot` |

Never commit `.env`. On Railway, set these under the service's **Variables**. Keep a single replica: pet changes are serialized inside one process.

## Commands

| Command | Description | Permission |
| --- | --- | --- |
| `/nhanpet ten kenh [songuoidove]` | Adopt the server's pet. If its channel was deleted, moves the existing pet instead | Manage Server |
| `/pet` | Show the pet and its care buttons | Everyone |
| `/toppet` | Top 10 caretakers | Everyone |
| `/doiten ten` | Rename the pet | Manage Server |

## Rules

| Action | Fullness | Happiness | XP | Cooldown per member |
| --- | --- | --- | --- | --- |
| Chat | +1 | 0 | +1 | 60 seconds |
| Feed | +15 | 0 | +5 | 1 hour |
| Pet | 0 | +10 | +3 | 30 minutes |

Fullness drops 4 per hour and happiness 3 per hour. Between 00:00 and 06:00 Vietnam time the pet sleeps: fullness holds and happiness drops at half speed.

## Development

```sh
npm run dev
npm run typecheck
npm test
```

Storage tests are skipped unless `TEST_MONGODB_URI` points to a MongoDB server. They create and drop their own `pet_test_*` databases; use a test server, not production.

Code map: `game.ts` (pure rules), `service.ts` (use cases), `store.ts` (MongoDB), `views.ts` (embeds), `bot.ts` (Discord), `index.ts` (startup).
