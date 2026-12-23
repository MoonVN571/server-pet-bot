# Working on this repository

Start here:

1. [docs/STATUS.md](docs/STATUS.md): what exists, what was checked, what is next
2. [docs/SPEC.md](docs/SPEC.md): how the game works
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): where things are, and the rules that keep data safe

## Rules

- Change the spec, the status page and the code together. Files in `docs/specs` are history or drafts; only `docs/SPEC.md` holds.
- Game rules belong in `domain`. Pass time and randomness in; `Date.now()` and `Math.random()` are not allowed in `domain` or `application`.
- Change stored data only inside `KeyedMutex`, with keys in the documented order.
- Panels build messages and change nothing. Handlers validate button ids, call one use case and show the result.
- Messages are Components V2. Never mix them with embeds or plain content.
- No user-facing text outside `presentation/i18n`. Add it to every language.
- Nothing about someone's activity beyond what they do with the pet is stored or shown.
- Code, comments, commits and docs are in English (Conventional Commits), except `*.vi.md`.
- Keep it small: add an abstraction only when a second implementation or a test needs it.
- Run `npm run typecheck` and `npm test` before committing. Every push to `main` is deployed.
- Look at the result of `npm run art` after changing a drawing.
