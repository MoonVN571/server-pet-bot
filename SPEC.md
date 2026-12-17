# Server Pet Bot: specification (v3)

A Discord bot that brings virtual pets to a server. Chatting feeds them, silence makes them hungry, then sulky, until they run away. Pets never die.

## Modes

An admin picks the mode in the settings panel.

| | Shared (default) | Personal |
| --- | --- | --- |
| Pets | One for the whole server | One per member, per server |
| Who adopts and renames | Manage Server | Each member, their own pet |
| Who can care | Everyone | Everyone, for any pet. Cooldowns belong to the caretaker |
| Chat feeds | The server pet | The author's own pet |
| Decay | Full speed | Half speed |
| Coaxing back | 1-5 distinct members, default 3 | One member |
| Leaderboard | Caretakers by XP | Pets by XP |
| Channel name | `<pet>-<mood>` | `pet-village` / `xóm-pet` |

Switching modes deletes nothing. Pets of the idle mode freeze and continue when the server switches back. In shared servers with 50 or more members, the settings panel suggests personal mode.

## Stats

Fullness and happiness go from 0 to 100 and start at 80. XP only grows.

| | Awake | Asleep (00:00-06:00, Asia/Ho_Chi_Minh) |
| --- | --- | --- |
| Fullness | -4 per hour | No change |
| Happiness | -3 per hour | -1.5 per hour |

Stats are computed from elapsed time, so downtime is handled correctly.

Stages: Pebble 0, Stone Pup 100, Stone Dog 500, Young Guardian 2,000, Village Guardian 10,000 XP. In code and data they keep the ids `egg`, `baby`, `teen`, `adult` and `legend`.

| Action | Fullness | Happiness | XP | Coins for the caretaker | Cooldown per member |
| --- | --- | --- | --- | --- | --- |
| Chat | +1 | 0 | +1 | 1 | 60 seconds |
| Feed | +15 | 0 | +5 | 5 | 1 hour |
| Pet | 0 | +10 | +3 | 3 | 30 minutes |

## Moods, highest priority first

1. **Ran away** when fullness reaches 0. Stats freeze and care has no effect until enough members coax it back. It returns with 40 fullness and 40 happiness.
2. **Hungry** below 25 fullness.
3. **Sulking** below 25 happiness. It refuses food until happiness is back to 25; a refusal uses no cooldown. A pet that is both hungry and sulking shows as hungry but still refuses food.
4. **Asleep** at night. Care still works.
5. **Happy**.

## Moments

Every 2 to 4 hours, between 08:00 and 22:00 Vietnam time and only if someone chatted since the last one, something happens in the pet channel: 60% chatter, 40% an event. Admins can turn moments off, or start an event from the settings panel at most every 30 minutes.

An event lasts 5 minutes.

- **Shared:** 1-3 distinct helpers, never more than the coaxing number. Success rewards the pet and gives each helper 5 XP and 15 coins. Failure costs 10 happiness.
- **Personal:** everyone who helps earns the reward for their own pet and 15 coins. Nothing is lost otherwise.

## Coins

Coins belong to a member in one server. They come from care, events and daily rewards, and are spent on the gate and the wardrobe. They have no real value and cannot be traded.

**Daily check-in:** 30 coins, plus 5 for each day in a row, up to 60. **Daily quests:** three per member, different every day, 20-30 coins each and 30 more for finishing all three. They reset at midnight in Vietnam. Quests that cannot be done in a server, such as visiting in shared mode, never appear.

## The gate

The pet guards a village gate with five parts. Each has levels 0 to 3, and every level changes the picture.

| Part | Level 0 to 3 | Per level |
| --- | --- | --- |
| Roof | Thatch, tiles, ornaments, two tiers | Happiness drops 5% slower |
| Pillars | Bamboo, plaster, red, gold spirals | Fullness drops 5% slower |
| Yard | Earth, bricks, plants, lotus pond | +1 happiness per petting |
| Lanterns | None, one, two, star lanterns | +5 coins per event helped |
| Bowl | Clay, red, green, gold | +2 fullness per meal |

Levels cost 100, 300 and 800 coins for a personal pet, and three times that for a shared one, where everyone pays together. Payments are kept until a level is complete and never exceed what is missing. The server is told when a level is finished.

## Wardrobe

| Item | Slot | Price |
| --- | --- | --- |
| Conical hat | Head | 150 |
| Lotus crown | Head | 300 |
| Sunglasses | Eyes | 250 |
| Checkered scarf | Neck | 150 |
| Bow tie | Neck | 200 |
| Brocade vest | Body | 500 |

One item per slot. Items belong to the pet, can be tried on before buying, and are put on when bought. In shared mode anyone may buy and dress. A won event has a 15% chance to leave an item the pet does not own yet. A pebble shows only hats and glasses until it grows.

## Interface

Everything after the first command happens with buttons, menus and forms (Components V2).

| English | Vietnamese | Opens | Permission |
| --- | --- | --- | --- |
| `/pet [member]` | `/pet [nguoi]` | Pet panel, public | Everyone |
| `/setup` | `/caidat` | Settings panel, private | Manage Server |
| `/leaderboard` | `/toppet` | Top 10, public | Everyone |

- **Pet panel:** picture, stats, Feed, Pet or Coax back, and buttons for the gate, wardrobe, quests, ranking and renaming.
- **Gate, wardrobe, quests and ranking** open privately, so members can browse without changing the shared message.
- **Adopting and renaming** use a form. In shared mode both need Manage Server.
- **Settings panel:** channel, mode, coaxers, language, moments, start an event, adopt the shared pet. Every choice applies at once.

## Languages

English and Vietnamese. Command names follow each member's Discord language. Public messages use the server language chosen in the settings panel; it starts as the language of the admin who runs the first setup. Private panels and replies use the member's own language, with English as the fallback.

## Visual identity

The mascot is a village stone dog, inspired by the guardians at Vietnamese village gates. It is carved further at every stage. The technique is a folk woodblock print: thick ink lines, flat colors that sit slightly off the lines, speckled paper, and the carved spiral as the signature. The avatar, 32 custom emojis and the `/pet` picture come from the same canvas code. Pictures contain no text, so they need no fonts and fit every language. Emojis use a simplified head, thicker lines and a paper rim that keeps them visible on the dark theme. They are uploaded to the bot's own application on startup; standard emojis are the fallback.

## Technical constraints

- TypeScript, Node.js 22.13+, discord.js v14, MongoDB with the official driver, `@napi-rs/canvas`
- Intents: Guilds and GuildMessages. Message content is never read
- Permissions: View Channel, Send Messages, Embed Links, Attach Files, Manage Channels
- Channel renames at least 10 minutes apart
- One process: changes are serialized per server in memory
- v1 data is migrated on startup

## Out of scope

Trading coins or items between members, real money, gambling, pet battles, several pets per member, global pets shared across servers.
