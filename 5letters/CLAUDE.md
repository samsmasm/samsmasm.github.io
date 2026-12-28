# Word machine, `/5letters`

Five-letter word guessing practice for Sam's daughters, following the usual Wordle rules: six guesses, green, yellow, grey, real words only. Private practice, not a public game: noindex and not linked from any index.

- Single `index.html`, no build step. The word lists are plain strings at the top of the script: `EASY` (354 hand-picked answers), `HARD` (1,738 more common words), `VALID` (every accepted guess) and `PLURAL` (words refused in "Our words").
- Answers are always five letters and never plurals. Plurals are still accepted as guesses.
- Words come from the npm package `wordlist-english` (built from SCOWL), with rude and unsuitable words taken out. It is not Wordle's own list. To drop a bad answer, delete it from `EASY` or `HARD`.
- "New word" resets at any time; answers don't repeat until the list runs out. "Our words" takes a typed list and keeps it hidden.
- State is kept in localStorage under `word-machine-1`, on that device only.
- Own bright toy look, not AESTHETIC.md.
