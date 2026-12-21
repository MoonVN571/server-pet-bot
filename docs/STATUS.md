# Status

The place to see what exists, what was checked and what comes next. Update it with every change.

Last updated: 2026-12-17, version 4.4.0

## Features

| Feature | State | Tests |
| --- | --- | --- |
| Invite, accept, decline, cancel, expire, opt out | Done | Yes |
| Choose species and name together, or leave it to fate | Done | Yes |
| Care, cooldowns per person, shared XP and fund, 50% together bonus | Done | Yes |
| Activity page, weekly totals, reminders | Done | Yes |
| Leave, 7 days of hibernation, return by both votes | Done | Yes |
| Five species with five stages | Done | Drawn and reviewed by eye |
| Server pet, next to couples | Done | Yes |
| News and events where a pet is used | Done | Yes |
| Streaks with a monthly pass, gifts at 7, 30, 100 and 365 days, closeness, anniversaries, Read my mind | Done | Yes |
| Changing species with both agreeing, memory garden, couple ranking by closeness | Done | Yes |
| Village gate, 30 items of seven kinds, partner consent from 300 coins | Done | Yes |
| Check-in and daily quests | Done | Yes |
| Prefix per server, mentions, slash commands | Done | Yes |
| Settings, profile and help panels | Done | Yes |
| Developer tools | Done | Yes |
| Animated pet panel | Done | Yes, and reviewed by eye |
| English and Vietnamese | Done | Every panel in both |

## Checked

- [x] Type check
- [x] Rules, use cases and panels, with a store in memory and simulated clicks
- [ ] The same games against a real MongoDB (`TEST_MONGODB_URI`)
- [ ] Anything on real Discord: Components V2 layout, forms, emojis upload, direct messages
- [ ] Deployment on Railway
- [ ] A game with two real accounts

## Next

Before 2032: add the next Tết dates to `domain/season.ts`. Nothing else is planned yet. Check the open items above before adding more; the owner chose to build 4.1 and 4.2 first, so they are just as unchecked on Discord.

## Known limits

- Drawing an animated panel takes about 0.1 seconds of one CPU core and blocks other work meanwhile. Move it to a worker thread if the bot gets busy.
- People who turned off GIF autoplay in Discord see the first frame.
- One replica only. During a deploy the old and new process overlap for a moment, and a change made in that moment can be lost.
- A missed event closes its message only when someone clicks it.
- After a decline, the 7 day wait is kept per pair and never cleaned up.
- The leaderboard only covers server pets.

## History

| Version | Change |
| --- | --- |
| 4.4.0 | Homes per species instead of one gate, shaded pets, gate renamed home |
| 4.3.0 | Tết and bầu cua. Tết dates are listed up to 2032 |
| 4.2.0 | A home for each species (room, yard, byre, coop, pond) and shaded pets | Done | Yes |
| Tết season (countdown, mai branch, red envelopes, 3 seasonal items, lion dance) and bầu cua with 20 rolls a day | Done | Yes |
| Changing species, memory garden, couple ranking. New index on couples for the ranking |
| 4.1.0 | Bond: streaks, gifts, closeness, anniversaries, Read my mind. Couples from before keep working with a fresh bond |
| 4.0.2 | 24 more items; new kinds: back, held and effects |
| 4.0.1 | Animated pet panel |
| 4.0 | Couples, species, prefix, developer tools. Removed the pet channel, channel renames and personal mode. New collections |
| 3.0 | Panels, coins, village gate, wardrobe, quests |
| 2.1 | Stone guardian in folk print style |
| 2.0 | Layers, two modes, events, two languages |
| 1.0 | One pet per server |
