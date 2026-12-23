# Server Pet Bot

<img src="assets/avatar.png" width="128" align="right" alt="Bot avatar: a stone guardian dog with a golden mane">

Raise a pet with someone you like. Invite a person, choose an animal together, and take care of it in every Discord server you share with the bot.

![Five species, from their first form to legend](assets/species-preview.png)

- Two people, one pet, equal rights: shared coins, own cooldowns, and a diary only the two of you see
- Trips to eight places in Vietnam, with an album and 32 souvenirs to collect
- Tết with red envelopes, áo dài and a lion dance, and bầu cua with the pet's coins
- A memory garden for pets of the past, a ranking of the closest couples, and a new species if you both want one
- Days in a row caring together, gifts at 7, 30, 100 and 365 days, anniversaries and a guessing game for two
- Five animals that grow into legends, such as a carp that becomes a dragon
- A home to improve and 41 items to wear
- A pet for the whole server, if you want one
- Buttons for almost everything, slash commands and a prefix of your choice, in English and Vietnamese

![A cat in Hội An, with a pottery cup and a water lantern](assets/trip-photo.png)

![A cat in a crown, with wings and milk tea](assets/pet-dressed.gif)

![Feeding a carp that became a dragon](assets/pet-feed.gif)

## Run it

1. Create an app in the [Discord Developer Portal](https://discord.com/developers/applications) and copy the token from **Bot**. Use `assets/avatar.png` as its picture.
2. For prefix commands such as `.pet`, turn on **Message Content Intent** on the same page. Without it, slash commands and mentions still work.
3. Under **OAuth2 > URL Generator**, pick the scopes `bot` and `applications.commands`, and the permissions **View Channels**, **Send Messages**, **Read Message History**, **Embed Links** and **Attach Files**. Open the URL to invite the bot.
4. Start it with Node.js 22.13+ and a MongoDB server:

```sh
npm install
cp .env.example .env   # then fill it in
npm start
```

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | Yes | Bot token |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB` | No | Database name, defaults to `server_pet_bot` |
| `DEV_IDS` | No | More user ids that may use the developer tools, separated by commas |

Never commit `.env`. On Railway, set these under **Variables** and keep a single replica.

## Documents

| For | Read |
| --- | --- |
| What is done and what is next | [docs/STATUS.md](docs/STATUS.md) |
| The rules of the game | [docs/SPEC.md](docs/SPEC.md) |
| How the code is built | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Học kiến trúc qua dự án này | [docs/LEARNING.vi.md](docs/LEARNING.vi.md) |
| Why things are the way they are | [aidlc-docs](aidlc-docs/aidlc-state.md) |

## Development

```sh
npm run dev
npm run typecheck
npm test
npm run art        # redraw assets/
```

Set `TEST_MONGODB_URI` to also play the test games against MongoDB. They create and drop their own `pet_test_*` databases; use a test server, not production.
