# BM revision, `/bmrevision`

Temporary self-guided revision site for Sam's **IB2 Business Management** class, for the two lessons he is away for: Wednesday 25 and Monday 30 November 2026 (exam prep before 2 December). Built 2026-11-22. Remove or unlink after 2 December unless Sam says otherwise.

Sam's project note: `~/notes/Projects/BM revision/BM revision.md`. The vault folder also holds a copy of `index.html`: **edit the copy here, then copy it back to the vault** so the two stay the same (and commit and push both).

## Shape

One self-contained `index.html` (HTML, CSS, JS). No server, no login. Views are `<section class="view" id="v-NAME">`, switched by `go(name)`; the hash is kept in the URL.

- **Tab bar** (`#tabs`): Home · 1. RAG · 2. Topic cards · 3. Toolkit grid · 4. KOTO ▾ (case, decision tree 1, 2, critical path 1, 2 (HL), tools and recommendation) · 5. Targets · 6. Practice (a plain link, `a.tablink`, to `practice.html`) · Business bank. Numbers match the home path; keep them in step if steps move. The KOTO dropdown (generic `.dd` code, so more menus can be added) opens on click and closes on pick, outside click or Escape. `markTabs()` underlines the current tab; a dropdown button is "on" for any view in its `data-group`.
- **Home** is a numbered path diagram, not tiles (Sam: students already have a heavy cognitive load). Wednesday: 1 RAG (start here), 2 Topic cards, 3 Toolkit grid (Sam: it is an exercise, not a helper; it goes before KOTO as recall practice). Monday: IA note, 4 KOTO practice (sub-steps a to e, critical paths HL only, lettering switches with `.sl-only`/`.hl-only`), back to 2 (topic cards), 5 Targets. Helpers in dashed boxes with dotted links beside the step that uses them (Business bank, KOTO case). `renderPath()` shows done ticks (RAG done, number of cards, toolkit rows started for the student's level).
- **RAG**: every content line of the IB guide (`SYL`), collapsible by unit and subtopic, R/A/G buttons in real colours (selected one outlined, others fade). "IBBM notes" links per subtopic (`IBBM_LINKS`, and the 7 Ps via `IBBM_P_LINKS`; 2.6, 2.7, 5.7, 5.9 have no IBBM page). Mind map link (`MINDMAP_LINKS`, a Google Drive folder only SSIS accounts can open). Live "Your priorities" list under it (`renderPrio()`: reds, then ambers).
- **Targets** (view id is still `wrap`, saved answers under `S.ans.wrap`): the same priorities list at the top (`#targetPrio`), then Now amber or green, Still red, My goal for 2 December.
- Topic cards, KOTO case, decision trees (SVG with a key), critical paths (HL), tools and recommendation (planning boxes: relevant info, relevant theory; then ranking and PEEL), business bank, toolkit grid.
- SL/HL chosen on first visit (modal), toggle in the masthead; `body.sl .hlonly` hides HL content. Students who open a later section before the RAG get a nudge with "Continue anyway".
- `BACKUP_LINK`: the Google Doc version of the pack, shown in "Good to know".

## Practice tab (`index.html#practice`; was `practice.html` until 2026-12-03)

**Moved into `index.html` on 2026-12-03** as the view `#v-practice` (tab "6. Practice", home path step 6 links to `#practice`). `practice.html` is now only a redirect to `index.html#practice`. How it was merged: the practice CSS is scoped under `#v-practice` (its colour variables are set on `#v-practice`, its body, header and heading rules were dropped so the page's own apply); its markup sits inside the view (the duplicate save bar and its own SL/HL modal removed; `#home` and `#runner` renamed `#pr-home` and `#pr-runner`); its script is a separate `<script>` at the end of the body wrapped in its own function scope, so its `S`, `$`, `esc`, `save` do not clash with the page's. Level comes from the page's SL/HL switch: the page's `setLevel()` calls `window.practiceSync()`. Practice answers still use their own localStorage key `bmrev-practice-v1`, so nothing students saved was lost. The vault build (`build/template.html`) still makes a standalone page: it needs reworking to output this view, CSS and script instead, or rebuilds will undo the merge.

### Original notes (practice.html, added 2026-12-01)

A separate page for the end of semester exam (75 minutes, one case with a profit and loss account and a statement of financial position): 72 short exam-style questions on Units 2, 3 (final accounts and formula-sheet ratios only) and 5 plus the toolkit, in five types: Define (18), Calculate (17), Read it (10 sets), Draw it (11), Explain and distinguish (16). 19 inline SVG diagrams; the Lumen Lamps statements are HTML tables. Linked from the tab bar ("6. Practice") and the home path (step 6, "Wednesday 2 December"); back via "Back to revision". An "Also on unisam.nz" box at the top points to IBBM, RatIBro, Definition Drill and QReview.

Same engine as `econrevision/practice.html`: tiles per type plus Mixed set and Retry pile, topic chips (HR, Finance, Operations, Toolkit), one question per screen, "Check my numbers" for Calculate (1% tolerance), Got it / Partly / Missed, copy buttons. SL/HL is shared with `index.html`: it reads and writes `level` in `bmrev-v1` (stored there as "SL"/"HL", here as "sl"/"hl"). Its own state is in `bmrev-practice-v1`.

`practice.html` is **generated**: don't hand-edit content in it.

**Out of step with the vault (2026-12-03):** 12 items were added straight into `practice.html` (ITEMS and SVGS) by a script, because the session could not reach the vault: D16 profit-related pay, D17 induction training, D18 360-degree feedback (HL), C16 marketing expense, C17 retained profit, G9 Riverside Bikes (build a P&L from raw data), G10 Harbour Paints (jumbled list: sort, current and acid test ratios, gearing part HL), W11 Glow Candles (construct a P&L on paper), E13 internal vs external finance, E14 offshoring vs reshoring, E15 autocratic vs paternalistic, E16 low capacity utilization (HL). They fill gaps against the end of semester exam without using its terms, cases or figures. Copy them into `Practice question bank.md` and `Diagram specs.md` before the next rebuild, or the rebuild will drop them.

**Practice paper (2026-12-03, also hand-edited, also missing from the vault's `build/template.html`):** a "Practice paper" tile (first, full width) builds a fresh 28-mark paper each time, ignoring the topic chips: 4 definitions (2 HR, 1 operations, 1 finance or toolkit), W11 (construct a P&L) plus C16 or C17, two formula-sheet ratios (SL from C1 to C6, HL from C7 to C13), one HR or operations explain question, then a KOTO task (SL: decision tree 2, HL: critical path 1). KOTO tasks are a new item type `koto` defined in the `KOTO` object in the script (not in ITEMS): a link opens `index.html#dt2` or `#cpa1` in a new tab, then answers and a mark-feature checklist. The paper shows all its questions on one scrolling page (each in a `.pq` block headed Question 1, 2...); every other type is still one question at a time. `renderQ()` was split into `cardHead()` + `cardBody()` (one item's HTML, all handlers keyed by `data-*` item ids, no fixed element ids) so both modes share them; reveals keep the scroll position. Code: `buildPaper()`, `paperMarks()`, `cardHead()`, `cardBody()`, `renderQ()`, `.big.paper` and `.pq` CSS. Port these into the template before the next rebuild. Source is in the vault, `~/notes/Projects/BM revision/`: `Practice question bank.md`, `Diagram specs.md`, and `build/` (`parse.py` bank to JSON with the Calculate key numbers, `svgs.py` diagrams using `plotlib.py`, `dgcss.css`, `template.html`). Run `python3 build/build.py` there (writes `../practice.html`), then copy it here. Define answers are taken word for word from `definitions/data/business.json`. Scope rules: break-even is define, read and explain only (no calculations); HL critical path is complete and analyse only, never draw from scratch.

## Saving and copying

Answers live only in the student's browser: localStorage key `bmrev-v1`, wrapped in try/catch. Every section has labelled copy buttons that copy an HTML table (pastes into Google Docs) with a plain-text fallback. Copy buttons not yet tested in Google Docs by Sam.

## Look

The sophisticated look (AESTHETIC.md Option B): navy masthead, amber rule, Fraunces and Atkinson Hyperlegible, geocorn logo, BM blue `#1a3a7a` accent. HL labels are plain uppercase text, never chips. Colours are CSS variables at the top of the style block.

## Answers (invented KOTO figures)

- Decision tree 1: net gain Option 1 $190,000, Option 2 $170,000, Option 3 $0
- Decision tree 2: net gain cooking classes $45,000, café kiosk $48,000
- Critical path 1: A B F H, 15 weeks; float C 1, D 6
- Critical path 2: A D E G, 11 weeks; float B 2, C 3, F 2

## Testing

No test suite. Check in headless Chrome with Playwright from the npx cache (`/home/sam/.npm/_npx/*/node_modules/playwright`, `executablePath: '/usr/bin/google-chrome'`), loading the file with `file://` (a local server was blocked). The logo 404s on file://, that is expected. Check every view at 390px wide for sideways scroll (`document.documentElement.scrollWidth`); data tables scroll inside themselves on phones.

## Rules

Short, plain wording (students work alone). No em dashes. Content follows the IB guide; Sam's wording stays as he wrote it.
