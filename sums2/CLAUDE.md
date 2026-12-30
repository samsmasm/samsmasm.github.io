# Three sheets (sums2)

A trial of a new front for /sums, live at unisam.nz/sums2. The name is not decided: Sam will choose it with the children. /sums stays as it is.

**The idea.** Three sheets a day: one the child knows, one to work on, one they choose. Any can be swapped, or found in the drawers (all 40 activities). Children never see a year number; grown-ups do. No points, streaks, badges or colour bursts. Plain and quiet: grey table, white paper, black ink, one yellow.

## Where things are

- `src/` is what to edit. Then run `node sums2/build.js`, which writes everything else in this folder, `index.html` included. Never edit the built files.
- The activities, handwriting reader and sheet are copied out of `../sums/index.html` by the build. **After any change to /sums, run the build again** or this page keeps the old version. It stops with a message if /sums has changed shape.
- `src/levels.js`: no page code. `PATH` is every activity's steps, easiest first, each with the school year it belongs to. Also the memory, the choice of three, and the sums for the report.
- `src/shell.js`: every screen but the sheet. `src/shell.css`: its look. Watch for class names the engine already uses (`.row`, `.tick`, `.card`).
- Tests: `bash sums2/test/run.sh` (under a minute).

A new activity in /sums needs a row in `PATH` and a place in `DRAWERS`.

**How it works** (2026-12-30): `/sums` has short animations (`openHow`, see "Show me" in `sums/CLAUDE.md`). Here "See how it works" is also in the bar under a sheet whose step she has not finished before (`isNew`), and under Start where she chooses a sheet.

## How levels work

- A skill starts at the child's year and is replayed from the log each time (`follow`), so the rules can change without touching saved data.
- Up: 90% right first time over the last two sheets (or one of 12). Down: under 60%. Choosing a harder sheet and getting 90% keeps them there; finding it hard changes nothing. Choosing an easier one twice and still finding it hard moves them down.
- A grown-up can set a level or "Practise this more" in the report.
- Twelve activities have no Year row in /sums; their years in `PATH` are Claude's reading of `sums/CURRICULUM.md`, for Sam to check.

## What is saved, and where

- Everything starts `sums2-` (the page refuses to write any other name). `sums2-p-<id>` is a child's log, today's three and levels; `sums2-code` the grown-ups' code.
- Finished sheets with their handwriting: IndexedDB `sums2`.
- Names and scores in /sums are **read only**: they are copied in when the page opens. A child removed here stays removed (`sums2-gone`) and is still in /sums.
- Everyone keeps nothing. All of it lives on one device; following a child between devices needs sign-in, which is not built.
- The code starts as 0987 (`FIRST_CODE`). It keeps children out and is not security.
