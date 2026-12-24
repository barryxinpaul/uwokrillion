# Status, 24 December 2026

The game is built and playable on the `build` branch. The questions are placeholders and nothing is deployed.

## Checked

- `npm test`: 45 tests pass. Scoring, matching, that the words match where Gus is drawn at every score from 0 to 400, day changes (23 and 25 hour days, then every hour for two years), streaks, share text, the validator, and the store
- `npm run test:sql`: `supabase/schema.sql` ran against a local Postgres 16. Public keys were refused everything
- `npm run build` is clean, and `npm audit` found nothing
- After the playtest fixes, replayed on the production build at 390 × 844, 375 × 667, 390 × 430 and 1440 × 810. The hill stayed the same size and in the same place on every question and result
- Before those fixes, played start to finish in Chrome at 390 × 760, 390 × 400 (the space left above a phone keyboard) and 1440 × 810: normal, perfect and zero scores, a typo, a refused guess, no sideways scrolling, no page errors
- Started a walk 30 seconds before midnight on a clock-change day and finished after it. It counted for the day it began
- On the production build: future walks, other sites' requests and junk are refused, the 41st guess in a minute is refused, and play continues when the database is unreachable
- No answers are in the files sent to the browser
- Typing the same word at every question: the best of 1,315 words tried averages 36 steps of 400

## Not done

- No one new has played it since the last small fixes below
- Not tried on a real phone. The iPhone keyboard handling is written but untested
- The Supabase connection hasn't been tried against a real Supabase project
- Placeholder answers were collected from their source pages by an automated reader, not checked line by line by a person. The building directory and food pages couldn't be read in full, so expect gaps. A few everyday names, such as "Old North", aren't on the source page

## What the cold playtest found

A fresh agent played it on a 390px phone with no explanation.

| Found | Changed |
|---|---|
| "Nursing" was refused and cost tries | Went through all 56 lists and added missing answers and short forms. A test now checks common ones on 16 questions, and caught three more. Four tries instead of three |
| The ending named one place while Gus stood at another | One table in `lib/hill.ts` sets both. A test checks every score |
| "+27 of what?", and points that didn't seem to follow rarity | "+30 of 100", a running total, and the full scale under every result with yours marked. Points are now 10, 30, 50, 75 and 100, each with its own name |
| Questions that needed Wikipedia | Swapped 17: all the ones about alumni, presidents, chancellors, coaches and Vanier Cup years. The new ones cover London, campus buildings, courses and hockey |
| Words used up tries on a numbers question | Turned away for free, and phones show the number pad |
| Three misses gave nothing back | Shows an easy answer and a rare one |
| Skip couldn't be undone, and said "On to the next one" at the end | "Go back and answer" appears after a skip. The line is gone |
| How it works was too long | "Got it" shows without scrolling at 390 × 844 and 375 × 667 |
| Players saw the placeholder banner | Development only. The mark stays in the data |
| The hill moved when the card changed size | The hill and the card each have their own space |

A second cold player said it was ready for ten students. Small fixes after that:

- Short forms such as "sci", "arts and hum", "starbs" and "27a" are accepted. "Spoek" and "the nights" now get "Did you mean…?"
- Repeating a wrong answer doesn't use a try
- The rule is four tries, and the count on screen always matches it
- The results show which guesses were refused, or "Skipped", instead of "No answer"
- Walks under 100 steps end with a nudge to try another

## Next

1. Barry writes questions: [docs/writing-questions.md](docs/writing-questions.md)
2. A few students play it
3. [docs/launch.md](docs/launch.md)

## Decisions for Barry

- The name. "Up the Hill" is a suggestion
- Where the real questions live. This repo is public, so anything in `questions/` can be read early
- Four questions and no clock. Krillion has seven and 25 seconds each. No clock is calmer and makes looking things up easier
- Today's steps use your guesses, with real counts shown beside them. Past walks use both
- The accent is a purple close to Western's. It's used without any mark or logo, but it's your call
- Some questions are now about London, not only Western
