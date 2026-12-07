# Griz, `/griz`

Jeopardy-style quiz board for running competitive class quizzes from your own content. **In active use.** Linked from the homepage Tools dropdown and from `/tools` ("Generate competitive class quizzes from your own content").

## Files

One self-contained `index.html` (inline CSS and JS, about 600 lines). Only dependency is PapaParse from cdnjs. No backend, no storage: a game lives only in the open tab, and reloading wipes it.

## How a game runs

1. **Setup view.** Paste CSV, pick game mode, number of teams (1 to 6, names editable) and point decay rate, then **Build Grid**. **Load Example** fills a sample CSV.
2. **Board.** One column per category, tiles sorted by points. Column colours are spread evenly round the hue wheel.
3. **Question modal.** The live reward starts at the tile's points and drops by the decay rate every second (floor 0). Teacher reveals the answer and marks Correct or Wrong.
4. Turn passes to the team after the one who **picked** the tile, whoever ended up answering. Game ends when every tile is used; the winner modal shows the top score.

Teacher overrides on the scoreboard: click a team card to make it the active team; its **+** button opens a small dialog to add any number of points (negative works too). **Setup** in the masthead returns to setup without losing the game (**Resume game** appears); building a new grid over a game in progress needs a second click.

## CSV format

```
category,points,question,answer
Space,100,"What planet do we live on?","Earth"
```

Parsed with `header: true`, so column names must match exactly. Only `category`, `points`, `question` and `answer` are used. Extra columns such as the old `type` and `media_url` are tolerated but **ignored** (no image/media support yet). Headers are trimmed and lower-cased, bad rows (no category, no question, non-numeric points) are skipped with a count shown, and code-fence lines (a chatbot's ```csv wrapper) are stripped before parsing.

Questions come from any AI chatbot: the setup view has a "What should the quiz cover?" box and a **Copy prompt** button that wraps the brief in `PROMPT_TEMPLATE` (in the script). It replaced Sam's custom GPT, "Griz CSV generator", which is being shut down. The prompt asks for a four-column CSV in one code block, every question and answer double-quoted, five questions per category at 100 to 500, short single-term answers, text-only questions, and a self-check before replying. If you change the CSV format, change `PROMPT_TEMPLATE` with it.

## Game modes

- **Standard (no negatives):** Reveal Answer, then Correct (+live points) or Wrong (0).
- **Pass/Steal:** before revealing, the active team can **Pass** (no penalty) or answer **Wrong** (loses the live points); either moves to the next team. When every team has had a go, the tile closes. After a reveal, Wrong also loses the live points.

## Times Tables Tool

The modal builds a board with one column per chosen table (1 to 12). Each column gets N random multipliers (N from the Rows slider), worth 100, 200, and so on. These questions are flagged `isMath`: instead of reveal buttons the modal shows a typed-answer box. Enter checks the answer as a number (so 07 matches 7), once per question, then awards or fails automatically.

## Style

Option B "sophisticated" from `AESTHETIC.md` (navy masthead with amber rule, paper page, Fraunces headings, Atkinson Hyperlegible body, `/geocornsmall.png` logo). Each category column gets its own muted hue (header, tile tint and numerals are all derived from `--h`). It follows the system light/dark setting and the masthead **Dark/Light** button overrides it for the visit, because it is projected in classrooms and some rooms want dark. Team names, categories and questions are inserted with `textContent` only, never `innerHTML`.

## Keyboard (question modal)

`R` reveal, `C` correct, `W` wrong, `P` pass (Pass/Steal), `Esc` back to the board without using the tile. The times-table box takes Enter.

Static, no build step; deploys on push to `main`.
