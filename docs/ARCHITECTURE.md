# Architecture

```text
src/
  domain/          Rules. No Discord, no database, no clock, no randomness
  application/     Use cases, and the interfaces they need (ports.ts)
  infrastructure/  MongoDB behind those interfaces
  presentation/    Discord: commands, panels, handlers, languages, pictures
  app.ts           Wires everything together, for the bot and for the tests
  main.ts          Starts and stops the bot
```

Dependencies only point towards `domain`. `test/architecture.test.ts` enforces it.

## Where things are

| Question | File |
| --- | --- |
| How does a pet get hungry, evolve or run away? | `domain/pet.ts` |
| What can two people do with their couple? | `domain/couple.ts` |
| How pictures are drawn without blocking the bot? | `art/studio.ts` sends an `ArtJob` to the thread in `art/worker.ts`; `PanelKit.image` waits for it only when the message is sent |
| How each species' home looks? | `art/home.ts`, one drawing per species in `HABITATS`; shading in `withVolume` of `art/brush.ts` |
| Trips, souvenirs and the album? | Rules in `domain/journey.ts` and `domain/places.ts`, kept inside the couple; use cases `travel.ts` and `browse-album.ts`; scenes in `art/places.ts`, souvenirs in `art/souvenirs.ts`; buttons in `components/trip.ts` |
| Tết and bầu cua? | Rules in `domain/season.ts` and `domain/dice.ts`, use cases `celebrate-tet.ts` and `roll-dice.ts`, buttons in `components/seasonal.ts` |
| Changing species, the garden and the couple ranking? | `use-cases/change-species.ts`, `use-cases/remember-couples.ts`, panels in `panels/memory-panels.ts` |
| Streaks, closeness, anniversaries, games? | `domain/bond.ts`, kept inside the couple; rewards are given in `CoupleHousehold.bondAfterCare` and `use-cases/play-together.ts` |
| Who is a person across servers? | `domain/user.ts` (couple cooldowns, quests, preferences) |
| Who is a person in one server? | `domain/member.ts` (purse and XP for the server pet) |
| What differs between a couple's pet and a server's? | `application/households.ts` |
| Who may change what at the same time? | `application/keyed-mutex.ts` |
| What can be called by name? | `presentation/commands/index.ts`, slash definitions in `slash.ts` |
| What happens on a click? | `presentation/components/` |
| What does a message look like? | `presentation/panels/` |
| What opens privately? | `presentation/pages.ts` |
| Who is asking, and how do I answer? | `presentation/context.ts` |
| Where are the drawings? | `presentation/art/`, species in `species.ts`, items in `items.ts`, animation in `pet-card.ts` and `gif.ts` |

## Main ideas

**Household.** Use cases such as `CareForPet` work with a `Household` and never ask whether it belongs to a couple or a server. `CoupleHousehold` pays into the shared fund and writes the diary; `ServerHousehold` pays into the member's purse. `Households.open` finds it, checks access, brings the pet up to date and locks it.

**Context.** Commands and handlers answer through a `Context`. `InteractionContext` can whisper; `MessageContext`, for prefix commands, cannot, and offers private pages behind a button. So every command exists once.

**Time is computed.** Stats, missed events and the end of a hibernation are worked out from timestamps when someone looks. There is no scheduler.

**Results are tagged unions.** A use case returns `{ kind: 'cooldown', readyAt }` instead of throwing, and the compiler checks that callers handle each kind.

## Data

MongoDB collections, all starting with `v4_`. Earlier test data is neither read nor deleted.

| Collection | `_id` | Notes |
| --- | --- | --- |
| `v4_pets` | couple id or server id | `kind` tells which |
| `v4_couples` | uuid | Unique index on `members` while `open`: one couple per person |
| `v4_users` | user id | |
| `v4_members` | `server:user` | |
| `v4_guilds` | server id | Only stored once something was changed |
| `v4_invites` | inviter id | Deleted by a TTL index |
| `v4_activities` | automatic | Deleted by a TTL index after 30 days |

## Rules that keep data safe

- Every change runs inside `KeyedMutex`. Keys are always taken in the same order: users (sorted), then a couple or a server.
- Locks live in memory, so only one replica may run.
- Payment is saved before what was paid for. A crash can lose something but never duplicate it.
- Button ids are input from outside: handlers validate every part and use cases check access again.

## Recipes

| To add | Change |
| --- | --- |
| A command | One entry in `commands/index.ts`, and in `slash.ts` if it needs a slash |
| A species | `domain/species.ts`, its drawing in `art/species.ts`, its names in every language |
| An item | `domain/wardrobe.ts`, its drawing in `art/items.ts`, its place in `ITEM_FRAME` of `art/icons.ts`, its name, a fallback in `emoji-book.ts` |
| An event | `domain/pet-event.ts`, its icon and its texts |
| A language | `LANGUAGES` in `domain/guild.ts` and a file in `i18n`; the compiler lists what is missing |
| A stored field | The snapshot type, plus a default when old documents are restored |
