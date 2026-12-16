# The Long Game, `/dilemma`

Repeated prisoner's dilemma for Grade 9 and up, scored in **years in jail (fewest wins)**. Students design a strategy (guided builder, or describe it to any AI and paste the JSON back), test it, and send it to their class room or a public competition. Teachers run round-robin tournaments and get a leaderboard, head-to-head matrix, graphs, a round-by-round replay and CSV export. The Compete page lets anyone run a public competition: everyone, against the top 20 of the official standings, or against a seeded random sample, optionally with their own strategy added.

The name is Claude's; Sam may rename it. The original spec is in Sam's vault: `~/notes/AIdeas/Prisoner's dilemma site CLAUDE.md`. Read it before adding features, especially the V2 list.

## Decisions Sam made (2026-11-05)

- **Years in jail, fewer is better**, everywhere (Sam asked for "got less time in jail"). Payoffs are the classic points as 5 minus points: 2/2, 4/4, 0/5. `scoreLead` is their years minus mine.
- Test matches are against **Tit for Tat, Always Cooperate, Always Defect and Random**, each side's years named, a verdict in jail words, cards in a 2 by 2 grid.
- The flow is **build, test, send**, shown as a step bar; sending is how you enter (Sam could not find "save").
- **Any teacher can make a room public**; public rooms are the competitions. Entries appear straight away; the owner removes bad ones.
- **Top 20 comes from official standings** the owner publishes after a full run. Runs on the Compete page use those standings' settings.
- **"When they defect" offers only Defect back and Cooperate anyway.** "Copy them" was removed because after a defection it is the same as defecting back. ("When they cooperate" keeps "Repeat my last move", which is different.)
- **Random slips run 0 to 100%**: a slip hands the move to a coin flip, so 100% is a fully random player and about half of slip rounds actually change the move. A round is logged as `slipped` only when the coin changed it.
- **Spot a pattern** twist (not the same as the **Pattern** twist, which plays a fixed sequence): a Them/You grid over the last 3 rounds, oldest on the left, each box cycling C, D, blank (not looked at), then cooperate or defect with a %. Up to 4 patterns, one rule each, one `recent` condition each. Default is Sam's example: they cooperated last round and you defected two rounds ago, so defect.

## Class mode (2026-12-16, for a trial lesson with up to 40 students)

Decisions Sam made, by voice:

- **Round robin then World Cup knockout.** Everyone plays everyone (100 rounds, no self play), the top 8 are seeded 1 v 8, 4 v 5, 2 v 7, 3 v 6, then two semi-finals, a third place game and a final. No ranking of 5th to 8th.
- **Level games**: ten more rounds, and if still level ten more (totals are cumulative, strategies are still told the game is 100 rounds long), then the higher seed goes through, and only if seeds were equal a seeded coin flip. Round robin ties on total years: head to head among those tied, then a seeded coin flip (`seedField`).
- **Animation**: C and D tiles filling in, a running years counter, about 20 seconds a game at 1x (200 ms a round), 2x and 4x, and Skip. The teacher clicks through each game. Teacher's projector only; students do not see the bracket.
- **No logins at all.** Students and the teacher page are anonymous Firebase accounts. `host.html` has a client side password (0987) that is only a screen lock; the rules let any signed in user read or delete a class room's entries. That is deliberate for a classroom ("not high security"). The teacher can delete any entry on the host page.
- **One entry per student**, with strategy name and designer (the name field). Entry doc is named by the student's uid, so sending again replaces it, until the host closes the room. Running the round robin closes the room, so entries are frozen.
- **Test mode** (2026-12-16): a button on `host.html` makes 24 random strategies (`randomAnswers`) and plays the full tournament, knockout included, badged as a test. In the browser only: no room, nothing sent or saved.
- **My strategies** (`play.html`): strategies saved in the browser (`js/mine.js`, `localStorage['longgame.mine']`), tick two to play them head to head, play them all, a six letter share code per strategy (`dilemmaCodes`), type a friend's code to add theirs, then send one entry to the room.

Data: `dilemmaClass/{CODE}/entries/{uid}` and `dilemmaCodes/{CODE6}`, rules at the end of `checkin/firestore.rules` (marker `dilemmaClass`). The old Google sign in `teacher.html` and `dilemmaRooms` still work and are untouched.

## All strategies, autosave and Random (2026-12-16)

- **Autosave** (Sam: "after build, save it automatically, even before testing"): `build.js` saves two seconds after the last change and at once on Next, to My strategies and, through `js/library.js`, as a copy in Firestore `dilemmaLibrary/{uid}_{key}`. Opening the page without touching anything saves nothing. A draft keeps one copy until it is tested; the first change after a test is a new version. The Save button is gone. `backfill()` on the Build and My strategies pages sends anything saved on the device earlier or that failed to send. The Build page tells students that everything saves and the site's teacher can see it.
- **All strategies** on the Teacher page: every copy in the library, plus the owner's rooms, public competitions, class rooms and share codes, merged so one student's identical strategy shows once. Tick any or all and run them. Runs here are not saved (saved runs belong to a room).
- **Who can read it**: the first Google account to press "Use this account" owns it (`dilemmaAdmin/library`), enforced by the rules. To change it, delete that document in the console. Other teachers' private rooms are not listed, but strategies sent to them were built here, so a copy is in the library.
- **Password 0987 on the Teacher page too**, before Google sign-in. Shared `js/lock.js`; unlocking either page unlocks both for that tab.
- **Random** button in the builder: `randomAnswers()` fills in every answer and a name, up to three twists, always valid. Rolling again replaces the last roll; Undo brings back what the student had.

## Open threads

- Sam still needs to paste `checkin/firestore.rules` into the Firebase console (newest marker `dilemmaLibrary`, then `dilemmaClass` and `dilemmaPublic`), then open Teacher > All strategies and press "Use this account". Until then rooms, sending and competitions fail. Real Firebase flows are untested live.
- Not yet in `/find` (tools.js + tree.js) or any index. Ask Sam first.
- Offered, not done: clearer readback wording for grudge memory ("start a grudge: 2 more rounds of punishment"); "Repeat my last move" on "When they defect"; a 1% slider step for small slips; looking back more than 3 rounds in Spot a pattern.

## Rules that matter

- **Strategies are data, never code.** `js/engine.js` interprets JSON. Never `eval`, never `Function`, never anything an AI wrote.
- **The schema is the heart.** `SCHEMA.md` documents it. A change touches the engine, `validate.js`, `readback.js`, `prompt.js` and `SCHEMA.md` together. Bump `PROMPT_VERSION` when the prompt changes (1.3 as of the `recent` check). Purely additive checks stay at `schemaVersion` 1; anything that changes an old strategy's meaning needs 2.
- **Deterministic.** All randomness goes through the seeded generator. Match seed is `seed|idA|idB`; each side has its own generator. Build entries with `toEntries()` (sorted by id) on every page, or runs stop matching each other and the standings. "You" on the Compete page has id `~you`, which sorts last.
- **The readback is made from the JSON**, never from builder answers, so it always says what the strategy really does.
- **No em dashes** anywhere, including comments and UI copy.
- Run `test/run.sh` before committing: Node tests for engine and builder, then headless Chrome over every page with `js/firebase.js` swapped for `test/fake-firebase.js` by request interception (sends are read back from `window.__sent`). `test/run.sh /some/folder` also saves screenshots. Teacher sign-in itself is not covered.
- Run `python3 stamp.py` before committing (4h cache on unisam.nz).

## Files

| File | What |
|---|---|
| `index.html` | How it works, matrix in years (drawn from `PAYOFFS`) |
| `build.html` + `js/build.js` | Step bar, builder, AI route, review (readback, 4 test matches, replay), send to class or public |
| `compete.html` + `js/compete.js` | Public competitions, official standings, run everyone / top 20 / sample, your strategy optional |
| `teacher.html` + `js/teacher.js` | Google sign-in, rooms, open/closed, public/private, strategies, run, saved runs, publish standings |
| `js/engine.js` | Payoffs, seeded RNG, checks (plus `recent`, `RECENT_MAX` 3), actions, `chooseMove`, `playMatch` |
| `js/tournament.js` | `FORMATS` (only round robin), `toEntries`, `runTournament`, `playPair`, plus the knockout: `seedField`, `QUARTERS`, `playKnockoutGame` |
| `host.html` + `js/host.js` + `host.css` | Class mode teacher/projector page: password, room, entries, round robin, top 8 bracket, tile animation |
| `play.html` + `js/play.js` + `js/mine.js` | My strategies: saved on the device, head to head, share codes, send one entry |
| `js/library.js`, `js/lock.js` | Copies of everything built for All strategies; the shared teacher password |
| `js/validate.js` | `LIMITS`, `validate` (student-friendly messages), `parsePasted`, `fromStored` |
| `js/readback.js` | Plain English from JSON |
| `js/builder.js` | `QUESTIONS` as data, `compile(answers)`, `builderAnswersFor`, `newSpot` |
| `js/prompt.js` | The copy-paste AI prompt and the "take it further" prompt |
| `js/replay.js` | Round-by-round replay, shared |
| `js/results.js` | Leaderboard, head to head (hidden over 40 entries), graphs, replay picker, CSV; `opts.mine` picks out "you" |
| `js/opponents.js` | The four test opponents |
| `js/firebase.js` | The only file that knows the Firebase project. See `SETUP.md` |

## How the builder maps to rules

`compile()` emits rules in the spec's precedence: start-up and special rounds, then switching / scoreboard / reading them / spotted patterns, then testing follow-up / forgiveness / grudge, then normal responses, then fallback. Slips are applied by the engine last. Memory slots used: `grudge` (punishment rounds left; forever = 1 never counted down) and `tested` (2 = just tested, 1 = check their reaction now, -1 = exploiting). Too many twists can exceed the 8-rule cap; the builder shows a meter and blocks testing until a twist is turned off.

A strategy opens back in the builder only if its `builder` answers still compile to exactly its rules. Anything an AI changed is shown read-only with the readback.

The last strategy tested on a device is kept in `localStorage['longgame.lastTested']`, which the Compete page offers as "the one I last tested".

## Look

AESTHETIC.md Option B. Moves: cooperate `--coop` green, defect `--defect` red, always with a C/D letter. Two-series charts use `--series-a` / `--series-b`, validated with the dataviz palette checker. The many-strategy line chart greys everyone but one highlighted strategy rather than inventing 30 colours.
