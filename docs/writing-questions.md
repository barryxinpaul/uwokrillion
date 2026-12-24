# Writing questions

Each walk is one file in `questions/`: `walk-01.yaml` is the first day, `walk-02.yaml` the second, with no gaps. `warmup.yaml` is the practice warm-up. A walk has four questions.

The 14 walks here now are **placeholders**. Claude wrote them from public pages so the game could be played. Edit them, or replace them.

## One question

```yaml
placeholder: true          # delete this line once the questions are yours
questions:
  - ask: Name a Western residence.
    hint: Short names are fine.        # optional
    source: https://residence.uwo.ca/buildings/all
    checked: 2026-12-24                # the day you checked the source
    ignore: [hall, residence]          # optional: words people can leave out
    answers:
      everyone:
        - Saugeen-Maitland Hall | Saugeen
      common:
        - Medway-Sydenham Hall | Medway | Sydenham | Med-Syd
        - Delaware Hall | Del
      some:
        - Elgin Hall
      hardly:
        - Alumni House
```

The first name on a line is what players see. After each `|` is another way to say it.

You don't need to add versions with different capitals, accents, punctuation, "&" for "and", or "the" in front. Small typos in longer words are caught too, and the player is asked "Did you mean…?" before it counts. Do add nicknames and short forms, like `UCC`. Common shortenings like "sci", "eng", "grad" and "ldn" are understood.

For questions about people, add `last_names: true`. Then "Munro" works for Alice Munro. If two people share a last name, or it's a very common one like Smith, the player is asked for more.

## Guessing how rare an answer is

Put each answer under the level that fits. Out of 100 students, how many would say it?

| Level | We take it to mean | Steps |
|---|---|---|
| `everyone` | 40 in 100 | 10 |
| `common` | 20 | 30 |
| `some` | 8 | 50 |
| `few` | 3 | 75 |
| `hardly` | 1 | 100 |

Players see this table under every result, and the game says these are guesses. You don't need to use every level.

## What makes a good question

- The answer list is closed. "Name a residence" has a list. "Name a good study spot" doesn't.
- Everyone has something to say, and there's something hard to find. Five answers is the minimum; ten to thirty is comfortable.
- One page settles arguments. That page is your `source`, and players get a link to it afterwards. If it takes two pages, make `source` a list.
- An ordinary student can name three answers without looking anything up.
- List every right answer you can, and the short ways people say it. A right answer that gets refused is what annoys people most. "Nursing" was missing from the faculties and schools list, and it was the first thing a playtester ran into. Players get four tries to soften it.
- If every answer is a number, like bus routes, the game turns words away without using a try.

## Check your work

```
npm install       # once
npm run check
npm run dev       # play it at http://localhost:3104
```

`npm run check` lists what to fix, by file and question: missing sources, two answers sharing a nickname, a misspelled level, a gap in the walk numbers. A build won't go through until it passes. Lines starting with `note` are worth a look but don't stop anything.

To play a later day, run `TEST_NOW=2026-12-30T17:00:00Z npm run dev`. That only works in development.

After a walk has been played, don't change the wording of its questions or the first name of an answer. Saved counts are filed under those words.

When the walks run out, the game starts again from walk 1 and tells players it's a rerun.

## This repo is public

Anyone can read `questions/`, including tomorrow's. For a real launch, either make the repo private or keep the real questions out of it:

1. Put your files in `questions/private/`, which git ignores. It needs its own `walk-01.yaml` onward and a `warmup.yaml`.
2. Run `QUESTIONS_DIR=questions/private npm run -s questions:pack`. It checks them and prints one long line.
3. In Vercel, save that line as the environment variable `QUESTIONS_GZ`, then redeploy.

Vercel allows 64 KB of variables in total. The 14 placeholder walks take about 25 KB, so there's room for roughly five weeks. After that, a private repo is simpler. Keep a backup of `questions/private/`, since git won't have one.
