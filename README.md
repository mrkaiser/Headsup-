# Heads Up

A party guessing game for the web. One phone, one guesser, one timer.

The guesser holds the phone flat against their forehead so the screen faces the
group. A noun appears, the group shouts hints, and the guesser guesses. **Tilt
the phone down** to bank a correct answer and pull the next card; **tilt it up**
to pass. The clock keeps running either way until the round ends.

**2,266 cards across 17 decks**, seeded into the database at build time.

---

## Quick start

```bash
npm install
npm run seed     # builds db/words.db from data/decks/*.ts
npm run dev      # Vite on :5173, API on :8080
```

Open http://localhost:5173. On a desktop browser there is no tilt sensor, so
the game falls back to tap controls — **tap the right half** of the screen for
"got it", **the left half** to pass.

### Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the client (`dist/client`) and server (`dist/server`) |
| `npm start` | Runs the built server on `$PORT` (default 8080) |
| `npm test` | Unit tests + the deck data integrity gate |
| `npm run test:e2e` | Playwright: plays a full round through the tap controls |
| `npm run typecheck` | Typechecks client and server projects |
| `npm run seed` | Rebuilds `db/words.db` from the TypeScript deck sources |

---

## Deploying to fly.io

The word database is baked into the image and is read-only at runtime, so there
is **no volume, no Postgres and no secrets to configure**. Machines are fully
disposable and the app can scale to zero between parties.

```bash
fly launch --no-deploy   # first time only; keeps the committed fly.toml
fly deploy
fly open
```

Edit the `app` name in `fly.toml` (or let `fly launch` rewrite it). The health
check targets `/api/healthz`.

> **Tilt controls need HTTPS.** iOS will not even offer the motion-permission
> prompt over plain HTTP, which is why tilt works on your deployed Fly URL but
> not on `http://<your-laptop-ip>:5173`. Fly terminates TLS for you, so nothing
> extra is required.

---

## How it works

```
Browser (React SPA)  ──GET /api/decks────────►  Fastify  ──►  words.db (SQLite, read-only)
                     ──GET /api/decks/:slug──►
   localStorage: settings, recent cards, best scores, team totals
```

The client downloads a whole deck **once** and then runs the round entirely
offline — shuffling, no-repeat filtering and scoring all happen in the browser.
A dropped connection mid-round cannot interrupt play, and the server stays
trivially cacheable.

### Controls

Tilt is the primary control and tap is always live alongside it, so a player
whose sensor drops out mid-round is never stranded.

`src/game/tilt.ts` converts a `deviceorientation` reading into a single **pitch**
value — the angle of the screen away from vertical:

| Pitch | Meaning |
| --- | --- |
| ~0° | Held upright at the forehead, screen facing the group |
| +90° | Screen facing the floor — the "got it" flip |
| −90° | Screen facing the sky — the "pass" flip |

It is derived from the component of gravity along the screen normal
(`-cos(beta) · cos(gamma)`). Measuring against the screen normal rather than a
single raw axis means the reading is identical in portrait and in either
landscape direction, so no `screen.orientation.angle` juggling is needed.

A hysteresis state machine turns that into gestures: a flip past ±55° fires
once, then **disarms** until the phone comes back inside a ±25° neutral band.
That is what makes one physical flip bank exactly one card instead of five.

### Timing

The clock runs on `requestAnimationFrame` + `performance.now()` deltas rather
than `setInterval`, so it does not drift and survives frame throttling. Per the
rules, a correct guess or a pass never pauses it — only reaching zero ends the
round.

---

## Project layout

```
data/decks/       17 deck files; typed word lists (the seed source of truth)
data/normalize.ts shared duplicate-detection key, used by seed + tests
scripts/seed.ts   data/decks/*.ts  ->  db/words.db
server/           Fastify: deck API + static SPA hosting
src/game/         pure game logic (tilt, shuffle, reducer) + React hooks
src/screens/      Home, DeckSelect, Settings, Ready, Countdown, Play, Results
tests/            unit tests + deck integrity gate
tests/e2e/        Playwright round playthrough
```

### Adding or editing cards

Edit the relevant file in `data/decks/` and re-run `npm run seed`. Entries use
compact constructors from `data/w.ts` — `c1`/`c2`/`c3` for common nouns and
`p1`/`p2`/`p3` for proper nouns, where the digit is the difficulty
(1 = everyone knows it, 3 = niche):

```ts
c1('Elephant')       // easy common noun
p2('The Godfather')  // medium proper noun
```

The seed script **refuses to build** on an empty entry, stray whitespace, a bad
difficulty, or a duplicate — including duplicates *across* decks, compared with
accents and punctuation stripped. `npm test` runs the same checks and tells you
which entry is at fault.

---

## Notes and limitations

- **Tilt is not covered by an automated end-to-end test.** `deviceorientation`
  cannot be synthesised in a headless browser, so `tests/tilt.test.ts` covers
  the angle maths and the hysteresis machine directly, and the Playwright test
  drives the round through the tap controls. Confirm the physical flip on a real
  phone after deploying.
- **Landscape is requested, not enforced.** `screen.orientation.lock()` works on
  Chrome for Android but is unavailable in iOS Safari, so portrait players get a
  small non-blocking banner suggesting they rotate. The game stays fully
  playable if they ignore it.
- Scores, settings and team totals are per-device `localStorage`. There are no
  accounts and nothing is sent to the server.
