# Love All

**Open it: https://alexey-bass.github.io/love-all/**

One page that turns a list of players into a doubles schedule you can show on a tablet or print on A4. Made for badminton, usable for padel, tennis and table tennis.

Type or paste the names, enter the court numbers and the number of rounds, press **Losuj** (Shuffle). Every press draws a new schedule.

## What you get

- A table grouped by rounds: court, team A, team B, an empty score cell for handwriting, and a bench column when someone sits out.
- A printout titled `Love All - Harmonogram gier dla 13 graczy` that ends with the link to the app, the version and the time of the draw.
- 2v2 by default. Leftover players get a 2v1 or 1v1 game when a court is free (15 players on 4 courts = three 2v2 and one 2v1).
- A line under the form with the round format before you shuffle, e.g. `21 graczy · 4 korty · 4 gry na rundę · na pauzie: 5`.
- An info button (`i`) in the header that explains the fields and the rules.
- A Reset button that clears the players and the schedule and restores the default settings, after a confirmation.
- Polish and English.
- The last input and schedule stay in `localStorage`, so a reload keeps them.

## Input

| Field | Accepts |
|-------|---------|
| Players | One per line, or separated by commas or semicolons. List markers such as `1.`, `2)`, `#3`, `-` are removed. A repeated name becomes `Ola (2)`. 2 to 60 players. |
| Swap first and last name | Off by default. For lists written as Surname Firstname: `Lis Aleks` becomes `Aleks Lis`. |
| Trim last name to one letter | On by default. `Aleks Lis` becomes `Aleks L.`. With both boxes ticked the swap runs first, so `Lis Aleks` becomes `Aleks L.`. |
| Court numbers | The numbers the hall gave you: `1-4`, `3 4 7`, `3,4,7`. Up to 20 courts. A single `4` means one court, number 4. |
| Rounds | 1 to 30. |

## Run

Open `index.html` in a browser. No server, no build step, no dependencies.

Or serve it locally:

```bash
npm start   # http://localhost:8080
```

## Test

```bash
npm test    # node:test, no dependencies
```

## Version and cache busting

The pre-commit hook does two things when a commit includes `index.html`, `app.js` or `styles.css`:

- stamps the version (`vYYMMDD-HHMM`, local time) into `<meta name="version">`. The version shows in the info dialog and under the printed schedule, next to the link to the app.
- raises `N` in `styles.css?v=N` and `app.js?v=N` for whichever of the two files changed.

Enable it once per clone:

```bash
git config core.hooksPath hooks
```

## Files

```
index.html         page
styles.css         screen and A4 print styles
app.js             parsing, generator, rendering, UI
test/app.test.js   tests
hooks/pre-commit   stamps the version, bumps the ?v= params
```

## Algorithm

The generator in `app.js` (`App.Gen`) is a copy of `App.Shuffle` from [Badmixton Flow](https://github.com/alexey-bass/badmixton-flow) at commit `75b0f6c`; only `_computeSeed` differs. It starts from a seeded random schedule and improves it by swapping players within a round, comparing schedules on an ordered list of criteria: fair 2v1 and 1v1 slots first, then partner repeats, the same four players meeting again, opponent repeats, games per player, consecutive benches. The reasoning is in that repo's `ALGO.md`.

`App.generate(input, salt)` returns the same schedule for the same input and salt. The page passes a fresh salt on every press.
