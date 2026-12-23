# Server Pet Bot: specification (v5.0)

Two people raise one virtual pet together. A server can raise one of its own next to them. Pets never die: a neglected one runs away until it is coaxed back.

Later steps are listed in [docs/STATUS.md](docs/STATUS.md).

## Couples

- One person invites another and says what they are to each other: lovers, close friends or siblings. This only changes the wording.
- Only the invited person can accept or decline; only the inviter can cancel. An invitation lasts 24 hours. One can be on the way per person.
- A person is in at most one couple. Bots cannot be invited. After a decline, the same inviter waits 7 days. Anyone can turn invitations off.
- The couple follows its people into every server that has the bot.

**Choosing:** both pick a species on the same panel. If they differ they change their minds, or both leave it to fate. Then one suggests a name and the other accepts it.

**Equal rights:** both may feed, pet, build, dress and rename. Cooldowns are per person, XP and coins are shared. Items from 300 coins need the other one to agree. Others can look but not touch.

**Together:** when one cares within 10 minutes of the other, XP and coins are 50% higher.

**Activity:** only the two of them see who cared today, totals of the last 7 days and the diary. It notes what people do with the pet, for 30 days. Chats appear as one count per day, without times or channels. A reminder pings the partner, at most every 3 hours, unless they turned it off.

**Bond:** what ties the two of them together besides the pet. All of it is computed when someone uses the pet; nothing runs on a timer.

- *Streak:* a day counts once both fed or stroked the pet on it, by the calendar in Vietnam. Each day in a row adds 1. One missed day a month is forgiven; a second one, or two in a row, starts over at 1. The best streak is kept.
- *Gifts:* at 7 days in a row 100 coins; at 30 days 300 coins and floating hearts; at 100 days 800 coins and wings; at 365 days 2000 coins and a royal crown. Each is given once per couple; an item they already own only brings the coins.
- *Closeness:* 3 points for every day that counts, 1 for caring within 10 minutes of each other, 3 for a game, 8 for a game where they guessed alike. Levels start at 0, 30, 100, 250, 500 and 1000 points: just met, getting close, close, bonded, in tune, soulmates. It only goes up.
- *Anniversaries:* calendar months from the day the pet was born; a pet born on the 31st celebrates on the last day of shorter months. Each brings 100 coins to the fund, each full year 1000, given the next time one of them cares. After a long absence all missed ones are paid together.
- *Read my mind:* either of them starts a game from the pet or the couple page; it is posted for both and pings the partner once. Opening it again while it runs shows it without a ping. Each secretly picks one of three folk toys (shuttlecock, spinning top, rattan ball), guessing what the other picks. Same toy: 40 coins, 20 XP and 15 happiness. Different: 15 coins, 8 XP and 8 happiness. A game lasts 30 minutes, then the pet needs 2 hours of rest. A pet that sulks or ran away does not play.
- The couple page shows the streak, who is still missing today, whether the pass is free, the next gift, closeness and the next anniversary. The pet panel shows the streak and level in one line.

**Changing species:** one of them picks another species on the couple page; the other agrees or refuses. On agreement the fund pays 300 coins and the pet becomes the new animal, keeping its name, XP, stage, home and wardrobe; the home changes with the species. Either may drop the request. Leaving drops it too.

**Memory garden:** a private page listing the pets of couples a person was in that have ended, newest first, at most 12: name, stage, the partner and the dates, with a picture of them asleep among flowers. Couples that ended while still choosing left no pet and do not appear.

**Couple ranking:** the 10 couples raising a pet with the most closeness, ties broken by the best streak. It shows the species and stage, level, points and best streak, but no names of pets or people: it spans all servers, so it must not carry anyone's text to strangers. Whoever is in a couple also sees their own place. It is linked from the server leaderboard and the couple page.

**Leaving:** one person is enough. The other one is told in a direct message. The pet sleeps for 7 days; if both vote for it, they go on as before. After that, both are free to start again.

## Species

Dog, cat, buffalo, carp and rooster. They differ only in looks and in the names of their stages, for example carp: Water Drop, Little Carp, Pond Carp, Golden-finned Carp, Carp turned Dragon.

## Stats

Fullness and happiness go from 0 to 100 and start at 80. XP only grows.

| | Awake | Asleep (00:00-06:00, Asia/Ho_Chi_Minh) |
| --- | --- | --- |
| Fullness, per hour | -4, couples -2 | No change |
| Happiness, per hour | -3, couples -1.5 | Half of that |

| Action | Fullness | Happiness | XP | Coins | Cooldown per person |
| --- | --- | --- | --- | --- | --- |
| Chat, anywhere the bot is | +1 | 0 | +1 | 1 | 60 seconds |
| Feed | +15 | 0 | +5 | 5 | 1 hour |
| Pet | 0 | +10 | +3 | 3 | 30 minutes |

Stages start at 0, 100, 500, 2,000 and 10,000 XP.

**Moods, highest priority first:** ran away (fullness 0: stats freeze, both people or the configured number of members must coax it back, it returns at 40/40), hungry (fullness below 25), sulking (happiness below 25: refuses food until petted), asleep, happy.

## News

There is no pet channel and no background job. When someone uses a pet and 2-4 hours have passed, something new may appear **in that channel**: 60% chatter, 40% an event. A sleeping or missing pet only chatters. Admins can turn news off per server.

An event lasts 5 minutes and needs 1-3 different helpers, never more than can coax the pet back. Winning brings its reward, 15 coins per helper and a 15% chance of an item. A missed event costs 10 happiness.

## Coins, home and wardrobe

Couples have one shared fund. For the server pet, each member has a purse per server. Coins have no real value and cannot be traded.

| Part | Level 0 to 3 | Per level |
| --- | --- | --- |
| Roof | Thatch, tiles, ornaments, two tiers | Happiness drops 5% slower |
| Pillars | Bamboo, plaster, red, gold spirals | Fullness drops 5% slower |
| Yard | Earth, bricks, plants, lotus pond | +1 happiness per petting |
| Lanterns | None, one, two, star lanterns | +5 coins per event |
| Bowl | Clay, red, green, gold | +2 fullness per meal |

Levels cost 100, 300 and 800 coins, three times that for a server pet.

Thirty items of seven kinds. A pet wears one of each kind:

| Kind | Items and prices |
| --- | --- |
| Head | Party hat 120, conical hat 150, beanie 160, scooter helmet 180, festive turban 220, lotus crown 300, royal crown 900 |
| Eyes | Pirate eye patch 120, round glasses 150, sunglasses 250, heart glasses 280 |
| Neck | Checkered scarf 150, bow tie 200, flower garland 220, pearl necklace 350 |
| Body | Raincoat 260, overalls 280, red star shirt 290, brocade vest 500 |
| Back | School backpack 250, paper kite 280, cape 400, wings 700 |
| Held | Palm leaf fan 90, balloon 100, milk tea 120, star lantern 260 |
| Effects | Floating hearts 400, falling blossoms 450, fireflies 600; they move in the pet panel |

In its first form a pet has no neck or body, so those two kinds show once it grows.

**Daily:** checking in brings 30 coins, plus 5 per day in a row up to 60. Three quests a day bring 20-30 each, and 30 more for all three. Coins go to the couple's fund, or to the purse of people without a couple.

## Tết

The season runs from the Kitchen Gods' day, 7 days before the lunar new year, to the 7th day of the year, by the calendar in Vietnam. The dates of Tết are listed in `domain/season.ts` up to 2032.

- Before the new year the pet panel counts the days down; from the first day it wishes a happy new year. The pet picture gets a branch of mai blossoms.
- On the 1st, 2nd and 3rd day each person can open one red envelope a day per pet. It holds 20 coins (40%), 50 (30%), 100 (20%), 200 (8%) or 888 (2%), paid into the pet's coins (the fund in a couple, the member's coins for the server pet).
- Three Tết items are sold only in the season: áo dài 400 (clothes), red envelope 150 and bánh chưng 200 (in the paw). Bought ones stay forever. Events never drop them.
- The lion dance is an event of the season only: 3 helpers, +10 fullness, +30 happiness, +30 XP. In the season it is half of all events.

## Bầu cua

Played with the pet's coins from a private page (the **Bầu cua** button on the pet panel, or `.baucua`). Bets are 10, 50 or 100. Three dice with deer, gourd, rooster, fish, crab and shrimp are rolled: each die showing the chosen picture wins the bet, none loses it. Each person has 20 rolls a day per pet. In a couple the coins are the shared fund, so every roll is written in the activity, and one person can lose at most 200 coins of it a day, after counting what they won that day.

## Trips and the album

Only a couple's pet travels. A trip is computed when someone uses the pet, so nothing runs on a timer and nobody is pinged when it ends.

**Leaving:** either person picks a place and a length on a private page and the fund pays. The pet has to be past its first form (100 XP), awake, not sulking, at least 40 full, without an event going on, and home with no gifts left to open. The longest trip costs at most 16 fullness, so a pet never runs away on the road. The bot posts the departure in the channel and pings the partner once, unless that person turned reminders off.

**Packing:** the other one can pack something any time before the pet is back.

| Length | Price | Souvenirs | Rare, each | If both packed | XP | Happiness |
| --- | --- | --- | --- | --- | --- | --- |
| 1 hour | 10 | 1 | 3% | 4.5% | 10 | +10 |
| 4 hours | 20 | 1 | 8% | 12% | 20 | +15 |
| 8 hours | 40 | 2 | 8% | 12% | 30 | +20 |

Two trips a day, one of them of 8 hours, counted by the day of departure in Vietnam. At one place, the 15th souvenir in a row without a rare one is rare for sure. A duplicate becomes 10 coins, a rare one 100.

**While it is away** the pet can still be fed and stroked, so the streak goes on; the texts call it a lunch box and a message. News and events wait. The panel shows the place, with the pet as it looked when it left.

**Coming home:** whoever presses the button first opens the bag for both. Gifts wait as long as it takes. Leaving the couple calls a trip off and pays it back; a pet that is already back keeps its gifts.

| Place | Opens at closeness | Souvenirs, the rare one last | Reward for the set |
| --- | --- | --- | --- |
| Đồng Tháp | 0 | Lotus seeds, lotus pod, little sampan, golden lotus | Lotus leaf hat |
| Hội An | 0 | Paper lantern, tò he figure, pottery cup, five-color water lantern | Hội An lantern |
| Đà Lạt | 30 | Pine cone, strawberry jam, artichoke, blue hydrangea | Wool sweater |
| Cái Răng floating market | 30 | Pineapple, sample pole, wooden boat, silver oar | Fruit basket |
| Sa Pa | 100 | Brocade cloth, bamboo flute, chestnuts, wild orchid | Bamboo back basket |
| Huế | 100 | Sesame candy, poem hat, paper fan, jade seal | Nhật Bình robe |
| Hạ Long | 250 | Sea snail shell, pebbles, white pearl, black pearl | Diving mask |
| Phú Quốc | 250 | White sand, pepper, rose myrtle, message in a bottle | Sea bubbles |

Rewards are never sold or dropped by events. A test keeps the pace: about 4 weeks for all sets with two trips every day, about 6 with one long trip a day.

**Album:** every trip leaves a photo, stored as data and drawn again when needed: place, species, stage and outfit at departure, the name, the date and the gifts. Six to a page, for the two people only; one of them can show a single photo in the channel. After the couple has ended, both still find it in the memory garden.

## Commands

Names are always English; descriptions follow the language of each person. Almost everything else is a button, menu or form.

| Slash | After the prefix | Opens |
| --- | --- | --- |
| `/pet [member]` | `pet` | The pet of the couple; invites someone when there is none |
| `/couple invite` | `invite @someone` | An invitation |
| `/couple status` | `couple` | Bond, fund, activity, playing, changing species, leaving (private) |
| `/couple garden` | `garden` | The memory garden (private) |
| `/trip` | `trip`, `phieuluu` | Plan a trip, or see the one under way (private) |
| `/album` | `album` | Photos and souvenirs (private) |
| `/server-pet` | `serverpet` | The pet of the server |
| `/daily` | `daily` | Check-in and quests (private) |
| none | `dice`, `baucua` | Bầu cua (private) |
| `/leaderboard` | `top` | Top caretakers of the server pet, and a button to the couple ranking (private) |
| `/profile` | `profile` | Invitations and reminders on or off (private) |
| `/setup` | `setup` | Prefix, language, news, server pet (private, Manage Server) |
| `/help` | `help` | All commands |
| | `feed`, `stroke` | Cares for the own pet; add `server` for the server pet |
| | `prefix !` | Changes the prefix (Manage Server) |
| | `dev ...` | Developer tools |

**Prefix:** `.` by default, per server, 1-5 characters without spaces or Discord syntax. Mentioning the bot works in place of the prefix, and a bare mention shows the help. Unknown words are ignored. Prefix commands need the Message Content Intent; without it the bot still runs, and slash commands and mentions still work. Messages cannot be private, so private pages are offered behind an Open button.

**Developer tools** only work for the owner or team of the Discord app and for ids in `DEV_IDS`, and only on pets they raise themselves: `dev coins 1000`, `dev xp 500`, `dev item bowTie`, `dev item all`, `dev gate`, `dev fill`, `dev starve`, `dev cooldowns` (also lets a couple play again), `dev streak 6` and `dev closeness 100`, `dev trip` (the pet is back at once), `dev souvenirs` (couples only), `dev event`, each optionally followed by `server`. `dev` alone opens a panel.

## Languages

English and Vietnamese. Public messages use the language chosen in `/setup`, or that of the person asking until one is chosen. Private ones follow the person's own Discord language.

## Look

Folk woodblock print: thick ink lines, flat colors slightly off the lines, speckled paper, carved spirals. All pictures and emojis are drawn in code and hold no text.

The pet panel shows a looping GIF: the pet breathes and blinks, shivers when hungry, sulks under a raincloud, snores, or leaves a trail when it ran away. Feeding and petting play their own scene. The home and wardrobe pages show still pictures.

Every pet lives where its animal would, and the five upgrades show differently in each home:

| Species | Home | Roof | Pillars | Yard |
| --- | --- | --- | --- | --- |
| Cat | A corner of a room, with a throne cushion at the top level | Window, curtains, arch | Scratching post to cat tree | Floor, rug, cushion and plants |
| Dog | A kennel in a yard | Kennel roof | Bamboo fence to brick wall | Grass, stones, flowers, a bone |
| Buffalo | A byre before the rice fields | Thatch to tiles | Bamboo to carved posts | Earth, straw, haystack, trough |
| Rooster | A coop of woven bamboo | Thatch to tiles | Lattice fence | Earth, grain, a nest with eggs |
| Carp | A water pavilion on a lotus pond | Thatch to tiles | Bamboo to carved posts | Water, lily pads, lotus, stone edge |

Lanterns hang from the roof, or as a lamp and string lights in the cat's room. The carp's bowl floats on a lotus pad. Pets and what they wear are shaded with light from the upper left and cast a soft shadow.
