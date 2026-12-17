# Construction

| Unit | Main design choice | Evidence |
| --- | --- | --- |
| Domain | `Pet` and `Guild` are classes that protect their own rules and expose plain snapshots for storage | `test/domain.test.ts` |
| Application | One class per use case. Results are tagged unions, so the compiler forces callers to handle every outcome | `test/use-cases.test.ts`, in memory |
| Infrastructure | Cooldowns are claimed with one conditional upsert; no transactions, so a standalone server is enough | The same scenarios with `TEST_MONGODB_URI`. **Not run yet** |
| Presentation | `Command` and `ButtonHandler` interfaces; `Bot` only routes | `test/presentation.test.ts` |
| Art | One set of drawing functions for emojis, avatar and cards | `assets/*-preview.png` |

## Known limits

- Per-server locking lives in memory, so only one replica may run. During a deploy the old and new process can overlap for a moment.
- The scheduler visits every server once a minute, one after another. Revisit this at around a thousand servers.
- Recent chat activity is kept in memory. After a restart, moments wait for the next message.
