# Status

The place to see what exists, what was checked and what comes next. Update it with every change.

Last updated: 2026-12-23, version 5.0.0 (branch `v5`, not deployed)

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
| Trips to eight places, 32 souvenirs, eight set rewards, album | Done | Yes |
| Changing species with both agreeing, memory garden, couple ranking by closeness | Done | Yes |
| A home for each species (room, yard, byre, coop, pond) with five upgrades | Done | Drawn and reviewed by eye |
| 41 items of seven kinds, three only sold at Tết and eight only from trips, partner consent from 300 coins | Done | Yes |
| Tết: countdown, mai branch, red envelopes, lion dance | Done | Yes |
| Bầu cua: 20 rolls a day, at most 200 coins of a shared fund lost per person and day | Done | Yes |
| Check-in and daily quests | Done | Yes |
| Prefix per server, mentions, slash commands | Done | Yes |
| Settings, profile and help panels | Done | Yes |
| Developer tools | Done | Yes |
| Animated pet panel | Done | Yes, and reviewed by eye |
| English and Vietnamese | Done | Every panel in both |

## Checked

- [x] Type check
- [x] Rules, use cases and panels, with a store in memory and simulated clicks
- [x] The same games against a real MongoDB 7, by CI on every push
- [ ] Anything on real Discord: Components V2 layout, forms, emojis upload, direct messages
- [ ] Deployment on Railway
- [ ] A game with two real accounts

## Next

Before 2032: add the next Tết dates to `domain/season.ts`. Drafts for 5.1 neighbors, 5.2 a pet family and 6.0 a server village are in [docs/specs](specs/README.vi.md) (Vietnamese), waiting for approval. Once one is built, its rules move to [SPEC.md](SPEC.md). Check the open items above before adding more; the owner chose to build 4.1 and 4.2 first, so they are just as unchecked on Discord.

## Known limits

- Pictures are drawn one after another in one background thread, about 0.15 seconds for an animated panel. The bot keeps answering meanwhile, but many new pictures at once have to queue. The latest 100 are remembered.
- One save writes to several collections without a transaction. The order makes sure a crash in between can lose a reward or a purchase, but never pay twice. Transactions need a MongoDB replica set.
- People who turned off GIF autoplay in Discord see the first frame.
- One replica only. During a deploy the old process stops taking work and finishes what it started, up to 5 seconds; a change to the same pet in that moment can still be lost.
- A missed event closes its message only when someone clicks it.
- After a decline, the 7 day wait is kept per pair and never cleaned up.
- The leaderboard only covers server pets.

## History

| Version | Change |
| --- | --- |
| 5.0.0 | Trips, souvenirs and the album. New collection `v4_photos`; older couples start with an empty collection |
| 4.4.2 | The drawing thread frees its memory after every picture |
| 4.4.1 | Fixes: no repeated pings for a game under way, a limit on losing the shared fund, late anniversaries keep every gift, no names in the global ranking. Drawing moved to a background thread. CI with MongoDB. Clean shutdown on Railway |
| 4.4.0 | Homes per species instead of one gate, shaded pets, gate renamed home |
| 4.3.0 | Tết and bầu cua. Tết dates are listed up to 2032 |
| 4.2.0 | Changing species, memory garden, couple ranking. New index on couples for the ranking |
| 4.1.0 | Bond: streaks, gifts, closeness, anniversaries, Read my mind. Couples from before keep working with a fresh bond |
| 4.0.2 | 24 more items; new kinds: back, held and effects |
| 4.0.1 | Animated pet panel |
| 4.0 | Couples, species, prefix, developer tools. Removed the pet channel, channel renames and personal mode. New collections |
| 3.0 | Panels, coins, village gate, wardrobe, quests |
| 2.1 | Stone guardian in folk print style |
| 2.0 | Layers, two modes, events, two languages |
| 1.0 | One pet per server |
