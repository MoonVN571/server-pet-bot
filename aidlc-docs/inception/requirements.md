# Inception

## Intent

Turn the single shared pet of v1 into a game that fits servers of any size, and give members a reason to visit the pet channel every day.

## User stories

| As | I want | Accepted when |
| --- | --- | --- |
| an admin | to choose who raises the pets | the settings panel switches modes and both sets of pets survive |
| an admin of a big server | to know that another mode may fit better | the settings panel suggests personal mode from 50 members |
| a member | a pet of my own | in personal mode adopting works without special permissions |
| a member | to help my friends | `/pet member` shows their pet with working care buttons |
| a member | surprises | events and chatter appear in active servers during the day |
| a member | to play in my language | commands and private replies follow my Discord language |
| a member | to play without learning commands | everything after `/pet` is a button, menu or form |
| a member | something to work towards | coins improve a gate that everyone can see |
| a member | a reason to come back tomorrow | check-in streaks and daily quests |
| an owner of a v1 pet | to keep it | it is still there after the upgrade |

## Quality requirements

- Simultaneous clicks never lose progress or bypass a cooldown.
- A restart loses no pet, cooldown or running event.
- A deleted channel, missing permission or failed upload never stops the bot.
- Tokens and connection strings never reach the logs.

## Units of work

1. Domain: pet, guild with modes and pauses, events
2. Application: use cases and ports
3. Infrastructure: MongoDB repositories and the v1 migration
4. Presentation: languages, commands, buttons, scheduler
5. Art: emojis, avatar, pet card
