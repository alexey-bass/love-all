# Love All

**Open it: https://alexey-bass.github.io/love-all/**

One page that turns a list of players into a doubles schedule you can show on a tablet or print on A4. Made for badminton, usable for padel, tennis and table tennis.

Type or paste the names, enter the court numbers and the number of rounds, press **Losuj** (Shuffle). Every press draws a new schedule.

## What you get

- A table grouped by rounds: court, team A, team B, an empty score cell for handwriting, and a bench column when someone sits out.
- A printout titled `Love All - Harmonogram gier dla 13 graczy` that ends with the link to the app, the version and the time of the draw.
- Optional player ratings (`Ola #2`): the schedule then puts players of a similar level on one court. Ratings are not shown in the table or on the printout.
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
| Rating | Optional, after the name: `#` and a number with up to two decimals, `Ola K #2`, `Kuba #7.5`, `Ania #1,75`. `#` followed by a letter is reserved for later tags. Any scale works and either end can be the strong one, e.g. from `#1` (the best) to `#10` (the weakest). A player without a rating gets the median of the entered ones. When all entered ratings are the same number (`#1` on two friends, nobody else rated), it marks a group: those players share a court more often, mostly as opponents. The line under the form shows how many players are rated, e.g. `z rankingiem: 12/16`. |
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

## Usage statistics

The published page loads a Google tag (`GTM-MSFGM7RJ`, Google Analytics) and reports button presses and the numbers of a draw. It never sends a name: every value is a count, a yes/no flag, a language code or a fixed word. The tag loads only over https, so a local copy and the tests send nothing. Events go through `App.track` in `app.js`.

| Event | Parameters |
|-------|------------|
| `schedule_generate` | `players`, `courts`, `rounds`, `games_per_round`, `bench`, `has_ratings`, `rated_players`, `rating_mode` (`none`, `levels`, `group`), `swap_names`, `trim_last_name`, `lang` |
| `generate_error` | `error` (`errPlayers`, `errTooManyPlayers`, `errCourts`, `errTooManyCourts`, `errRounds`) |
| `schedule_print` | `players`, `rounds`; also fires for the browser's own print command |
| `schedule_reset` | `had_schedule` |
| `help_open` | `opened_from` (`header`, `hint`) |
| `language_change` | `lang` |

To see a parameter in Google Analytics reports, register it under Admin, Custom definitions.

## Mixing check

```bash
npm run mixing                                     # 4, 8, 12, 16, 20 players; 8, 10, 12 rounds; 100 draws each; about 8 minutes on 8 cores
npm run mixing -- --runs 20                        # quicker
npm run mixing -- --players 13 --courts 3 --rounds 10
```

Draws schedules with and without ratings and prints, per row: how often one pair partners and faces each other (next to the fewest possible), partners kept two rounds in a row, the same four meeting again, how many of the other players a player meets, the rating gap on a court and the difference between the two pairs' rating sums. Exits with code 1 when a gate in `scripts/mixing.js` fails; `--no-gates` prints the report only.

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
scripts/mixing.js  mixing simulation, see Mixing check
hooks/pre-commit   stamps the version, bumps the ?v= params
```

## Algorithm

The generator in `app.js` (`App.Gen`) is a copy of `App.Shuffle` from [Badmixton Flow](https://github.com/alexey-bass/badmixton-flow) at commit `75b0f6c`; only `_computeSeed` differs. Two additions sit in a separate block after the copy: the rating criteria, and a criterion that keeps a pair from partnering in two rounds in a row (the copied objective counts how often a pair partners, not when). It starts from a seeded random schedule and improves it by swapping players within a round, comparing schedules on an ordered list of criteria: fair 2v1 and 1v1 slots first, then partner repeats, the same four players meeting again, opponent repeats, games per player, consecutive benches. The reasoning is in that repo's `ALGO.md`.

### Ratings

When at least one player has a rating, two criteria join the list:

- level: the sum over games of (highest rating on the court - lowest) squared plus, for a 2v2 game, (rating sum of one pair - rating sum of the other) squared. One number, so close levels on a court and two even pairs trade against each other;
- balance: the sum over 2v2 games of the difference between the two pairs' rating sums, a tie-break.

Why both: in 17,022 BWF doubles matches (2007-2026, individual Elo per player) the difference between the pairs' ratings explains the score (correlation with the points margin per game 0.62), the stronger and the weaker partner weigh the same, and a mixed pair against an even pair of the same sum wins 50%. Those players differ far less than club players do, so the data say nothing about a much weaker player on a court; close levels stay in for that.

They rank below partner repeats, the same four players meeting again and equal games per player, and above opponent repeats. The price is that the same people face each other more often; a pair of opponents meets at most 4 times (`App.Gen.OPP_CAP`) where the schedule allows it.

Measured on 6 draws of 10 rounds with ratings 1 to 5:

| Players, courts | Mean gap on a court | Games with a gap of 3+ | Team sum difference | Same opponent, max |
|---|---|---|---|---|
| 16, 4 | 2.36 -> 1.69 | 43% -> 16% | 1.80 -> 0.60 | 3 -> 4 |
| 13, 3 | 2.63 -> 2.02 | 52% -> 23% | 2.12 -> 0.85 | 3 -> 4 |
| 21, 4 | 2.32 -> 1.08 | 41% -> 2% | 1.83 -> 0.25 | 2 -> 4 |

No partner repeats in any of them.

`App.generate(input, salt)` returns the same schedule for the same input and salt. The page passes a fresh salt on every press.
