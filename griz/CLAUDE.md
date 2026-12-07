# Griz, `/griz`

Jeopardy-style quiz board for running competitive class quizzes from your own content. **In active use.** Linked from the homepage Tools dropdown and from `/tools` ("Generate competitive class quizzes from your own content").

## Files

One self-contained `index.html` (inline CSS and JS, about 1,200 lines). Dependencies: PapaParse from cdnjs, and Firebase 10.12 from gstatic for saved decks only (loaded as a module after the game, so the board still works if it fails).

**Storage.** localStorage keys: `griz:game` (the whole game `G` plus the last 25 undo steps, written after every change), `griz:setup` (CSV, brief, mode, decay, team names), `griz:prefs` (text size, sound, theme). While a question is open the game is saved as it was when the question opened, so a reload never half-applies one. No student data is stored anywhere: only team names, scores and questions.

**Saved decks.** Google sign-in (same project and sign-in as Checkin and Lineup: coldwar-d8109), collection `grizDecks` with `ownerUid, title, csv, brief, count, createdAt, updatedAt`, private to the owner. Sign in / Sign out (with first name) sits in the masthead and the account email shows on the Saved decks card. The sign-in is shared with every unisam.nz tool on that Firebase project (Checkin, Lineup, tracker), so someone already signed in there is signed in here without asking. Rules are the `grizDecks` block near the end of `../checkin/firestore.rules`; **Sam must re-paste that whole file into the coldwar-d8109 console** whenever it changes (added 2026-12-07). Until he does, saving gives `permission-denied`.

## How a game runs

1. **Setup view.** Paste CSV (or Open CSV file, or drop a file on the box), pick game mode, number of teams (1 to 6, names editable, each with a fixed shape: circle, square, triangle, diamond, star, cross) and point decay rate, then **Build grid**. A live preview under the box counts categories and questions and flags problems (skipped rows, no answer, uneven columns, repeated points, answers over six words, duplicate questions). **Load example** fills a sample CSV; **Download example** saves it. An **Unfinished game** card at the top resumes or discards the autosaved game.
2. **Board.** One column per category, tiles sorted by points. Column colours are spread evenly round the hue wheel.
3. **Question modal.** The live reward starts at the tile's points and drops by the decay rate every second (floor 0), shown as a number and a draining bar. **Pause** (or Space) stops it; switching tab or window pauses it automatically and it waits for Resume. Teacher reveals the answer and marks Correct or Wrong. On the top two rungs of a column (400 and 500 on a normal board) the revealed answer comes with a short discussion prompt (`DISCUSS` list). **Back to board** puts everything done inside the question back (including Pass/Steal deductions) and leaves the tile unplayed.
4. Turn passes to the team after the one who **picked** the tile, whoever ended up answering. A tile won by a team shows that team's shape; a tile nobody won shows a faint dot. Game ends when every tile is used, or by **End game** (two presses). The results screen shows the winner (ties named), standings with tiles won, and **Missed questions** (wrong, nobody got it, or skipped) with a CSV download in Griz format for a review round.

**Undo.** Every scoring action (correct, wrong, pass, steal, skip, manual points, end game) saves a snapshot. Undo (top-bar button with the action's name, `U` or Ctrl/Cmd+Z, and in the question and results screens) restores it. Undoing an action taken inside a question reopens that question as it was, with the timer paused.

Teacher overrides on the scoreboard: click a team card to make it the active team; its **+** button opens a small dialog to add any number of points (negative works too). **Setup** in the masthead returns to setup without losing the game (**Resume game** appears); building a new grid over a game in progress needs a second click.

## CSV format

```
category,points,question,answer
Space,100,"What planet do we live on?","Earth"
```

Parsed with `header: true`, so column names must match exactly. Only `category`, `points`, `question` and `answer` are used. Extra columns such as the old `type` and `media_url` are tolerated but **ignored** (no image/media support yet). Headers are trimmed and lower-cased, bad rows (no category, no question, non-numeric points) are skipped with a count shown, and code-fence lines (a chatbot's ```csv wrapper) are stripped before parsing.

Questions come from any AI chatbot: the setup view has a "What should the quiz cover?" box and a **Copy prompt** button that wraps the brief in `PROMPT_TEMPLATE` (in the script). It replaced Sam's custom GPT, "Griz CSV generator", which is being shut down. The prompt asks for a four-column CSV in one code block, every question and answer double-quoted, five questions per category at 100 to 500, short single-term answers, text-only questions, and a self-check before replying. If you change the CSV format, change `PROMPT_TEMPLATE` with it.

## Rules

Three independent rules, set on setup and stored on the game (`G.mode`, `G.negative`, `G.countdown`, with rate `G.decay`):

- **Game mode:** Standard (the active team answers, Reveal then Correct or Wrong) or **Pass / Steal** (before the reveal the active team can Pass or answer Wrong; either moves to the next team; when every team has had a go the tile closes).
- **Wrong answers lose points** (`negative`, default off): every Wrong, before or after the reveal, takes the live value off the team. Off means Wrong scores 0.
- **Points count down** (`countdown`, default on) at `decay` points per second (default 1). Off means the tile keeps its full value and the Pause button and bar are hidden.

During a game the **bottom bar** shows the keys that work right now and three rule buttons (Pass / Steal, Minus for wrong, Countdown) that switch each rule for that game. They are undoable, disabled while a question is open, and keep the setup form in step. Games saved before 7 Dec 2026 (no `negative` or `countdown`) are upgraded on resume: negatives on only if they were in Pass / Steal.

## Times Tables Tool

The modal builds a board with one column per chosen table (1 to 12). Each column gets N random multipliers (N from the Rows slider), worth 100, 200, and so on. These questions are flagged `isMath`: instead of reveal buttons the modal shows a typed-answer box. Enter checks the answer as a number (so 07 matches 7), once per question, then awards or fails automatically.

## Style

Option B "sophisticated" from `AESTHETIC.md` (navy masthead with amber rule, paper page, Fraunces headings, Atkinson Hyperlegible body, `/geocornsmall.png` logo). Each category column gets its own muted hue (header, tile tint and numerals are all derived from `--h`). It follows the system light/dark setting and the masthead **Dark/Light** button overrides it for the visit, because it is projected in classrooms and some rooms want dark. Team names, categories and questions are inserted with `textContent` only, never `innerHTML` (the only `innerHTML` is static SVG shapes and the `DISCUSS` and key-hint strings). Masthead also has A- / A+ (text size 70% to 180%, scales questions, answers, tiles and scores) and Sound on/off (two short Web Audio tones for correct and wrong, off by default). Team colours `--t0` to `--t5` are a second cue; the shape carries the meaning.

## Keyboard

Shown in the bottom bar, which changes with what is on screen.

`R` reveal, `C` correct, `W` wrong, `P` pass (Pass/Steal), Space pause, `U` or Ctrl/Cmd+Z undo, `Esc` back to the board without using the tile. The times-table box takes Enter.

## Testing

No test folder. What worked (2026-12-07): Playwright with system Chrome against `python3 -m http.server` at the repo root, PapaParse served locally, and the three gstatic Firebase modules swapped for small localStorage fakes (served with `Access-Control-Allow-Origin: *`). Careful: `text=Load example` also matches "Download example".

Static, no build step; deploys on push to `main`.
