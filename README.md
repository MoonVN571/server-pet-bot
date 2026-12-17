# Server Pet Bot

<img src="assets/avatar.png" width="128" align="right" alt="Bot avatar: a stone guardian dog with a golden mane">

Virtual stone guardians for Discord servers. Raise one pet together, or give every member their own. Chatting feeds them; silence makes them pack their bags.

![Pet cards in every mood](assets/cards-preview.png)

- Shared and personal modes, switchable at any time without losing pets
- Pet and settings panels with buttons, menus and forms: only three commands to know
- Coins, daily quests, a village gate to build together and a wardrobe
- Random events and pets that talk
- English and Vietnamese
- Custom emojis and pet pictures drawn in code

Full rules: [SPEC.md](SPEC.md). How it was planned: [aidlc-docs](aidlc-docs/aidlc-state.md). Học kiến trúc qua dự án này: [docs/LEARNING.vi.md](docs/LEARNING.vi.md).

## Run it

1. Create an app in the [Discord Developer Portal](https://discord.com/developers/applications) and copy the token from **Bot**. No privileged intents are needed. Use `assets/avatar.png` as its picture.
2. Under **OAuth2 > URL Generator**, pick the scopes `bot` and `applications.commands`, and the permissions **View Channels**, **Send Messages**, **Embed Links**, **Attach Files** and **Manage Channels**. Open the URL to invite the bot.
3. Start it with Node.js 22.13+ and a MongoDB server:

```sh
npm install
cp .env.example .env   # then fill it in
npm start
```

4. In Discord, run `/setup`, pick a **dedicated** channel (the bot renames it) and press **Adopt a pet**. Everyone can then use `/pet`.

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | Yes | Bot token |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB` | No | Database name, defaults to `server_pet_bot` |

Never commit `.env`. On Railway, set these under **Variables** and keep a single replica.

## Architecture

```text
src/
  domain/          Game rules. No Discord, no database, no clock
  application/     Use cases, and the interfaces they need (ports.ts)
  infrastructure/  MongoDB implementations of those interfaces
  presentation/    Discord: commands, panels, component handlers, languages, pictures
  main.ts          Wires everything together
```

Dependencies only point towards `domain`. `test/architecture.test.ts` fails when an import breaks that rule.

| To add | Change |
| --- | --- |
| A command | One class in `presentation/commands`, one line in `main.ts` |
| A panel | One function in `presentation/panels`, one handler in `presentation/components`, one line in `main.ts` |
| An item | One row in `domain/wardrobe.ts`, its drawing in `art/items.ts` and its name |
| A language | `LANGUAGES` in `domain/guild.ts`, one file in `presentation/i18n`; the compiler lists what is missing |
| An event | One row in `domain/pet-event.ts`, its texts and its icon |
| Another database | New repositories in `infrastructure`, wired in `main.ts` |

## Development

```sh
npm run dev
npm run typecheck
npm test
npm run art        # redraw assets/
```

Set `TEST_MONGODB_URI` to also run the use case tests against MongoDB. They create and drop their own `pet_test_*` databases; use a test server, not production.
