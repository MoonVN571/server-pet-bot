# Server Pet Bot: specification (v2)

A Discord bot that brings virtual pets to a server. Chatting feeds them, silence makes them hungry, then sulky, until they run away. Pets never die.

## Modes

An admin picks the mode with `/setup`.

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

Switching modes deletes nothing. Pets of the idle mode freeze and continue when the server switches back. In shared servers with 50 or more members, `/setup` suggests personal mode.

## Stats

Fullness and happiness go from 0 to 100 and start at 80. XP only grows.

| | Awake | Asleep (00:00-06:00, Asia/Ho_Chi_Minh) |
| --- | --- | --- |
| Fullness | -4 per hour | No change |
| Happiness | -3 per hour | -1.5 per hour |

Stats are computed from elapsed time, so downtime is handled correctly.

Stages: Pebble 0, Stone Pup 100, Stone Dog 500, Young Guardian 2,000, Village Guardian 10,000 XP. In code and data they keep the ids `egg`, `baby`, `teen`, `adult` and `legend`.

| Action | Fullness | Happiness | XP | Cooldown per member |
| --- | --- | --- | --- | --- |
| Chat | +1 | 0 | +1 | 60 seconds |
| Feed | +15 | 0 | +5 | 1 hour |
| Pet | 0 | +10 | +3 | 30 minutes |

## Moods, highest priority first

1. **Ran away** when fullness reaches 0. Stats freeze and care has no effect until enough members coax it back. It returns with 40 fullness and 40 happiness.
2. **Hungry** below 25 fullness.
3. **Sulking** below 25 happiness. It refuses food until happiness is back to 25; a refusal uses no cooldown. A pet that is both hungry and sulking shows as hungry but still refuses food.
4. **Asleep** at night. Care still works.
5. **Happy**.

## Moments

Every 2 to 4 hours, between 08:00 and 22:00 Vietnam time and only if someone chatted since the last one, something happens in the pet channel: 60% chatter, 40% an event. Admins can turn moments off, or start an event with `/event` at most every 30 minutes.

An event lasts 5 minutes.

- **Shared:** 1-3 distinct helpers, never more than the coaxing number. Success rewards the pet and gives each helper 5 XP. Failure costs 10 happiness.
- **Personal:** everyone who helps earns the reward for their own pet. Nothing is lost otherwise.

## Commands

| English | Vietnamese | Purpose | Permission |
| --- | --- | --- | --- |
| `/setup` | `/caidat` | Channel, mode, language, coaxers, events | Manage Server |
| `/adopt name` | `/nhanpet ten` | Adopt a pet | See modes |
| `/pet [member]` | `/pet [nguoi]` | See a pet and its care buttons | Everyone |
| `/leaderboard` | `/toppet` | Top 10 | Everyone |
| `/rename name` | `/doiten ten` | Rename a pet | See modes |
| `/event` | `/sukien` | Start an event now | Manage Server |

## Languages

English and Vietnamese. Command names follow each member's Discord language. Public messages use the server language chosen in `/setup`; it starts as the language of the admin who runs the first setup. Private replies use the member's own language, with English as the fallback.

## Visual identity

The mascot is a village stone dog, inspired by the guardians at Vietnamese village gates. It is carved further at every stage. The technique is a folk woodblock print: thick ink lines, flat colors that sit slightly off the lines, speckled paper, and the carved spiral as the signature. The avatar, 22 custom emojis and the `/pet` picture come from the same canvas code. Pictures contain no text, so they need no fonts and fit every language. Emojis use a simplified head, thicker lines and a paper rim that keeps them visible on the dark theme. They are uploaded to the bot's own application on startup; standard emojis are the fallback.

## Technical constraints

- TypeScript, Node.js 22.13+, discord.js v14, MongoDB with the official driver, `@napi-rs/canvas`
- Intents: Guilds and GuildMessages. Message content is never read
- Permissions: View Channel, Send Messages, Embed Links, Attach Files, Manage Channels
- Channel renames at least 10 minutes apart
- One process: changes are serialized per server in memory
- v1 data is migrated on startup

## Out of scope

Shop, accessories, pet battles, several pets per member, global pets shared across servers.
