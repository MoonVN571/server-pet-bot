# Working on this repository

- Read `SPEC.md` first. Change the spec and the code together.
- Dependencies point inwards: `presentation` and `infrastructure` -> `application` -> `domain`. `main.ts` is the only place that creates concrete classes.
- Game rules belong in `domain`. Pass the current time and randomness in; never call `Date.now()` or `Math.random()` there or in `application`.
- Every change to stored data runs inside `KeyedMutex`, keyed by guild id.
- No user-facing text outside `presentation/i18n`. Add it to every language.
- Code, comments, commits and docs are in English (Conventional Commits), except `*.vi.md`.
- Interface is Components V2: panels build messages and never change data, handlers answer clicks. A message uses either embeds or Components V2, never both.
- Coins are always taken before something is given, so a crash can never duplicate value.
- Keep it small: add an abstraction only when a second implementation or a test needs it.
- Before committing, run `npm run typecheck` and `npm test`. Every push to `main` is deployed.
