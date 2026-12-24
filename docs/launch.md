# Launching

Nothing here has been done yet. No Vercel project, Supabase project or key exists for this game.

The game runs without a database: scores come from the question writer's guesses, and streaks live in each player's browser. Connect Supabase when you want real counts and rate limits that hold.

## Put it on Vercel

1. Import the repo and deploy. No settings are needed. Players don't see a placeholder warning on a deployed site, so do step 2 before you share it. The build log says how many walks are still placeholders.
2. Add your questions. See "This repo is public" in [writing-questions.md](writing-questions.md).
3. Set `firstDay` in `lib/config.ts` to launch day. That day becomes walk no. 1.

## Turn on real counts

1. Make a Supabase project.
2. Open the SQL editor, paste all of `supabase/schema.sql`, and run it.
3. In Vercel, add three environment variables for Production, then redeploy:
   - `SUPABASE_URL`: the project address
   - `SUPABASE_SECRET_KEY`: the **secret** key. Never give it a name starting with `NEXT_PUBLIC_`
   - `HASH_SECRET`: a long random value, from `openssl rand -hex 32`. Keep it the same, or players get counted twice
4. Once a week or so, run `select hill_tidy();` in the SQL editor. It clears old rate limit rows, and removes who-answered rows after 30 days. The counts stay.

Clear anything you typed while testing before launch: `truncate hill_answers, hill_counts, hill_misses, hill_hits;`

## How rarity works

| | Steps come from | What the player is told |
|---|---|---|
| Today's walk | The writer's guess, all day | "We guess 3 in 100 people would say it." With 30 or more answers, also "So far, 4 of 212 players did." |
| A past walk | The guess mixed with real answers, once 30 people have answered | "About 5 in 100 say this, going by 212 players and our own guess." |

The guess weighs the same as 40 players, so with a few hundred answers the players decide.

Today stays on the guess for two reasons: friends who give the same answer get the same steps, and nobody can change today's scores by flooding the count.

Only answers to today's walk are counted, one per player per question.

## See which right answers you missed

```sql
select prompt_id, guess, n from hill_misses order by n desc limit 50;
```

These are guesses the game refused, with no record of who typed them. People can type anything, so read them before you paste them anywhere.

## Limits against abuse

- 40 guesses a minute per player and 1,500 a minute per address. The address limit is loose because a whole residence can share one. Change them in `lib/limits.ts`.
- After 400 new players from one address in an hour, more can still play but aren't counted.
- Answers over 60 characters, and guesses sent from other websites, are refused.
- Future walks can't be requested.
- If Supabase is down or slow, the game carries on without counts.

Without Supabase, each Vercel instance keeps its own limits, so they're only a speed bump.

What this doesn't stop: someone who clears their cookies and plays again, reads today's rare answers from the page's own requests, or edits their score in the browser. That's fine for a game between friends. A public leaderboard would need the server to keep score.
