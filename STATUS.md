# Status, 24 December 2026

The game is built and playable on the `build` branch. The questions are placeholders and nothing is deployed.

## Checked

- `npm test`: 38 tests pass. Scoring, matching, day changes (23 and 25 hour days, then every hour for two years), streaks, share text, the validator, and the store
- `npm run test:sql`: `supabase/schema.sql` ran against a local Postgres 16. Public keys were refused everything
- `npm run build` is clean, and `npm audit` found nothing
- Played start to finish in Chrome at 390 × 760, 390 × 400 (the space left above a phone keyboard) and 1440 × 810: normal, perfect and zero scores, a typo, a refused guess, no sideways scrolling, no page errors
- Started a walk 30 seconds before midnight on a clock-change day and finished after it. It counted for the day it began
- On the production build: future walks, other sites' requests and junk are refused, the 41st guess in a minute is refused, and play continues when the database is unreachable
- No answers are in the files sent to the browser
- Typing the same word at every question: the best of 1,240 words tried averages 27 steps of 400

## Not done

- **No fresh player has tried it cold.** The session that built this couldn't start another agent. Hand someone the game with no explanation and note where they stop
- Not tried on a real phone. The iPhone keyboard handling is written but untested
- The Supabase connection hasn't been tried against a real Supabase project
- Placeholder answers were collected from their source pages by an automated reader, not checked line by line by a person. Expect gaps

## Next

1. Barry writes questions: [docs/writing-questions.md](docs/writing-questions.md)
2. Someone plays it cold
3. [docs/launch.md](docs/launch.md)

## Decisions for Barry

- The name. "Up the Hill" is a suggestion
- Where the real questions live. This repo is public, so anything in `questions/` can be read early
- Four questions and no clock. Krillion has seven and 25 seconds each. No clock is calmer and makes looking things up easier
- Today's steps use your guesses, with real counts shown beside them. Past walks use both
- The accent is a purple close to Western's. It's used without any mark or logo, but it's your call
