# How Krillion plays, and what we do differently

Checked 24 December 2026. Krillion's own site says little about its rules, so several points below come from press and third-party guides. Those are marked.

## The rules

| | What we found | Source |
|---|---|---|
| Daily set | Seven open-ended prompts a day, the same for everyone | [krillion.io](https://krillion.io), [MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers) |
| Time | 25 seconds a prompt. A timeout scores nothing | [Beebom](https://beebom.com/puzzle/how-to-play-krillion/) (third party) |
| Guesses | One accepted answer a prompt. A rejected answer can be retried while time is left | [Beebom](https://beebom.com/puzzle/how-to-play-krillion/) (third party) |
| Score | Six fixed tiers worth 10, 15, 30, 60, 85 and 100 points, at 10 m a point, so 7,000 m is the most you can get | [AIIDE List](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers), [SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide) (third party) |
| Theme | Diving into the ocean | [MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers) |
| New puzzle | Midnight Eastern | [Beebom](https://beebom.com/puzzle/when-does-krillion-reset/) (third party) |
| Streak | A streak is at risk if midnight passes before you finish | [Beebom](https://beebom.com/puzzle/when-does-krillion-reset/) (third party) |
| Sharing | Players copy a score and paste it in group chats. We did not see the exact share text, so its format is not verified | [TechRadar](https://techradar.com/phones/krillion-has-taken-the-internet-by-storm-i-spoke-to-gamers-and-publishers-about-what-the-browser-based-trivia-phenomenon-could-mean-for-the-future-of-mobile-gaming-i-play-it-every-day-when-i-wake-up) |
| Other modes | Archive, unlimited, themed packs, a multiplayer mode. $5 removes ads and opens the archive | [MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers) |

## Where its rarity comes from

It isn't a live count of what players typed. Krillion's [FAQ](https://krillion.io/faq) says some prompts are scored from a database of how often a name shows up in writing, and others get a mix of language-model help and a manual pass. The top answer is also picked for being fun, not only for being rare.

That matters for us. A six-million-player game still uses estimates, so estimates are a fair place to start. The thing to get right is saying so.

## What players like

- It rewards knowing odd things. ([TechRadar](https://techradar.com/phones/krillion-has-taken-the-internet-by-storm-i-spoke-to-gamers-and-publishers-about-what-the-browser-based-trivia-phenomenon-could-mean-for-the-future-of-mobile-gaming-i-play-it-every-day-when-i-wake-up))
- No download and no login, and a score to compare with friends. (same)
- It feels like Family Feud backwards. ([Straight Dope forum](https://boards.straightdope.com/t/krillion-another-daily-web-game-to-play/1035441))

## What goes wrong

- **Autocorrect gives away points.** People typed "James" into every prompt and let autocorrect turn it into a rare answer. A streamer played blindfolded with nonsense words and beat 99% of players. The creator said autocorrect was out of hand. ([Dexerto](https://www.dexerto.com/twitch/krillion-creator-considers-scrapping-autocorrect-as-ludwig-gets-best-score-blindfolded-3431914/))
- **The clock causes panic.** ([Straight Dope](https://boards.straightdope.com/t/krillion-another-daily-web-game-to-play/1035441))
- **Right answers get refused.** One player's correct answer to "a fictional duck" wasn't in the list. (same)
- **Prompts are uneven.** Some have a handful of answers and some have nearly endless ones. (same)

This is a small sample: one forum thread and press coverage. We did not read Reddit, X or TikTok directly.

## What Up the Hill does about it

| Problem | Our choice |
|---|---|
| "James" scores | A typo only matches if it is one or two letters off a long word and starts with the same letter. Then the game asks "Did you mean…?" and nothing scores until you say yes. A test feeds it nonsense words on every question |
| Panic | No clock. Three tries a question, and the first miss is free |
| Right answers refused | Refused guesses are counted, without who typed them, so the question writer can add them |
| Uneven prompts | The validator refuses a question with fewer than five answers |
| Unclear rarity | Every score says it is our guess. Once there are enough players it also shows how many said the same thing |
| Losing a streak at midnight | A walk you started before midnight still counts for that day |

## What is ours

The name, art, goose, copy, questions, scoring curve, share text and code were all made for this repo. The idea of scoring rare answers higher is a genre older than either game; [TechRadar](https://techradar.com/phones/krillion-has-taken-the-internet-by-storm-i-spoke-to-gamers-and-publishers-about-what-the-browser-based-trivia-phenomenon-could-mean-for-the-future-of-mobile-gaming-i-play-it-every-day-when-i-wake-up) reports that Krillion's creator names the TV show *Pointless* as the main inspiration.

The hill is real: [University College](https://en.wikipedia.org/wiki/University_College_(University_of_Western_Ontario)) stands on UC Hill facing the Thames River. The drawing is simplified and invented, with no crest or logo.
