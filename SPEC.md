# Server Pet Bot: specification (v4.0)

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

## Coins, gate and wardrobe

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

## Commands

Names are always English; descriptions follow the language of each person. Almost everything else is a button, menu or form.

| Slash | After the prefix | Opens |
| --- | --- | --- |
| `/pet [member]` | `pet` | The pet of the couple; invites someone when there is none |
| `/couple invite` | `invite @someone` | An invitation |
| `/couple status` | `couple` | Fund, activity, leaving (private) |
| `/server-pet` | `serverpet` | The pet of the server |
| `/daily` | `daily` | Check-in and quests (private) |
| `/leaderboard` | `top` | Top caretakers of the server pet (private) |
| `/profile` | `profile` | Invitations and reminders on or off (private) |
| `/setup` | `setup` | Prefix, language, news, server pet (private, Manage Server) |
| `/help` | `help` | All commands |
| | `feed`, `stroke` | Cares for the own pet; add `server` for the server pet |
| | `prefix !` | Changes the prefix (Manage Server) |
| | `dev ...` | Developer tools |

**Prefix:** `.` by default, per server, 1-5 characters without spaces or Discord syntax. Mentioning the bot works in place of the prefix, and a bare mention shows the help. Unknown words are ignored. Prefix commands need the Message Content Intent; without it the bot still runs, and slash commands and mentions still work. Messages cannot be private, so private pages are offered behind an Open button.

**Developer tools** only work for the owner or team of the Discord app and for ids in `DEV_IDS`, and only on pets they raise themselves: `dev coins 1000`, `dev xp 500`, `dev item bowTie`, `dev item all`, `dev gate`, `dev fill`, `dev starve`, `dev cooldowns`, `dev event`, each optionally followed by `server`. `dev` alone opens a panel.

## Languages

English and Vietnamese. Public messages use the language chosen in `/setup`, or that of the person asking until one is chosen. Private ones follow the person's own Discord language.

## Look

Folk woodblock print: thick ink lines, flat colors slightly off the lines, speckled paper, carved spirals. All pictures and emojis are drawn in code and hold no text.

The pet panel shows a looping GIF: the pet breathes and blinks, shivers when hungry, sulks under a raincloud, snores, or leaves a trail when it ran away. Feeding and petting play their own scene. The gate and wardrobe pages show still pictures.
