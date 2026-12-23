# Decision log

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-17 | Two modes per server, shared by default | Small servers need one common goal; in big ones a single pet is overfed and nobody feels responsible |
| 2026-12-17 | Suggest personal mode at 50 members, never switch automatically | Switching changes the game for everyone, so a person decides |
| 2026-12-17 | Idle pets freeze instead of being deleted | Makes trying the other mode safe |
| 2026-12-17 | Personal pets decay at half speed | One person sleeps and works; a server does not |
| 2026-12-17 | Personal pets are per server, not global | Keeps the data and the mental model simple |
| 2026-12-17 | Moments need recent chat and daylight | The bot should join conversations, not spam quiet servers |
| 2026-12-17 | Clean Architecture with four layers, no framework or DI container | The project is also for learning; wiring by hand shows how it works |
| 2026-12-17 | Public text in the server language, private text in the member's | A shared message can only have one language |
| 2026-12-17 | Application emojis | They work in every server without using its emoji slots |
| 2026-12-17 | Stone guardian in folk print style instead of the first green mascot | The owner found the first one too familiar; village guardians fit a pet the whole neighborhood shares |
| 2026-12-17 | v3: one currency, one gate, one wardrobe, daily quests | Coins need something to spend on and a reason to return; a single currency is easy to balance |
| 2026-12-17 | The server builds the shared gate together | Keeps the bot about raising a pet as a community |
| 2026-12-17 | Three commands, everything else in panels | Buttons are easier to find than command options |
| 2026-12-17 | Private panels for browsing, public ones for results | Members should not change what others are looking at |
| 2026-12-17 | Cooldowns move from a conditional upsert into `Member` | Coins, quests and cooldowns change together, and the per-server lock already protects them |
| 2026-12-17 | Pictures without text | No fonts to install and nothing to translate |
| 2026-12-17 | v4: couples at the center, across servers | The owner asked for pets two people raise together; a relationship does not stop at one server |
| 2026-12-17 | Personal mode removed, server pet kept | Two ways to raise a pet are enough to explain |
| 2026-12-17 | Leaving needs one person, returning needs both | Nobody should be kept in a couple; nobody should be pulled back into one |
| 2026-12-17 | The diary hides times and channels of chats | Following the pet together is fun, watching each other is not |
| 2026-12-17 | No pet channel, no renames, no scheduler | The owner wants news where the pet is used; computing time on demand makes the rest unnecessary |
| 2026-12-17 | Message Content Intent is optional | The bot asks Discord first, so a missing setting costs prefix commands and not the whole bot |
| 2026-12-17 | Developer tools only touch pets the developer raises | Enough for testing, and no way to meddle with the pets of others |
| 2026-12-17 | New collections instead of a migration | Only test data existed |
| 2026-12-20 | Build 4.1 before the first live check | The owner agreed when asked; the risk is written in STATUS |
| 2026-12-20 | Days count by the calendar in Vietnam, one missed day forgiven per month | Matches the sleep hours; one bad day should not undo a month |
| 2026-12-20 | Anniversary gifts come at the next care, even late | No scheduler, and nobody loses a gift for being away on the day |
| 2026-12-20 | The game hides picks until both chose | Otherwise the second person just copies |
| 2026-12-20 | Build 4.2 right after 4.1 | The owner asked for it |
| 2026-12-20 | The couple ranking shows pet names, not people | It is global, and people in it may not share a server with the reader |
| 2026-12-20 | A new species costs 300 coins and needs both | Same rule as expensive items; the pet keeps everything it earned |
| 2026-12-21 | 4.3: Tết and bầu cua, chosen by the owner | Tết 2027 is on 6 February, so the season is close |
| 2026-12-21 | Tết dates are a list, not a lunar calendar | Six dates are simpler and easy to check; the list ends in 2032 |
| 2026-12-21 | Bầu cua: 20 rolls per person a day, every roll in the activity | The fund is shared, so the partner must be able to see it, and it cannot vanish in one sitting |
| 2026-12-21 | One home per species instead of the village gate | The owner wanted it more real: a cat lives in a room, the others in a byre, coop, yard or pond |
| 2026-12-21 | Shade fills from the inside instead of drawing new art | Gives depth to every pet and item at once and keeps the folk print look |
| 2026-12-22 | Review of 4.4, then only fixes | Four versions had been added without a live check |
| 2026-12-22 | 200 coins a day is the most one person can lose of a shared fund | Purchases from 300 coins need consent, so a gamble must not get around that |
| 2026-12-22 | The global ranking shows no names | Pet names are free text, and a word list would always miss some |
| 2026-12-22 | Pictures as lazy streams | Panels stay simple functions, and nothing is drawn for a message that is never sent |
| 2026-12-23 | 5.0 trips and album, built on branch `v5` in small commits | The owner approved the spec and wants few conflicts with `main` |
| 2026-12-23 | A trip lives in the couple's document, next to the fund | Paying, gifts and coins are one write, so a crash cannot split them |
| 2026-12-23 | Photos are stored as data under couple and trip number | Small, and saving one twice changes nothing |
| 2026-12-23 | Drop rates halved after a simulation | The first numbers finished all sets in two weeks |
