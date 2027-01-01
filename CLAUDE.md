# CLAUDE.md — samsmasm.github.io (unisam.nz)

## What this is

The GitHub Pages repo for **unisam.nz** — a teacher-built site for IB students. Static HTML/CSS/JS deployed directly from this repo. No bundler at the root level. Individual subdirectory projects may have their own build steps (Astro for `ibbm-src` → `ibbm/` and `ibecon-src` → `ibecon/`).

## Always: update the project tracker

**Whenever you make or change anything in this repo**, update that project's entry in `tracker/projects.md` in the same commit (the "Tracker" Action rebuilds the page data on push, so `git pull` before the next push). New project: add an entry. See `tracker/CLAUDE.md` for the format, and its "Sam's manual overrides" list, which wins: never re-add or re-status a project listed there. This is how Sam keeps track of what is underway at unisam.nz/tracker.

---

## Repo layout

```
/                         ← root, deploys as unisam.nz
  index.html              ← homepage with tab nav and news feed
  AESTHETIC.md            ← visual language reference — READ BEFORE BUILDING ANYTHING
  ibbm-src/               ← Astro source for IBBM site (npm run build → ibbm/)
  ibecon-src/             ← Astro source for IBecon site (npm run build → ibecon/)
  ibbm/                   ← built output, do not edit directly
  ibecon/                 ← built output, do not edit directly
  econnews/               ← weekly economics news feed
  businews/               ← weekly IB BM case studies (see CLAUDE.md inside)
  ibnews/                 ← IB News Finder (Cloudflare Worker + frontend)
  ratibro/                ← IB Finance revision app (Firebase auth + Firestore)
  moa/                    ← MOA: Modern Origin Archive (retro Windows 9x aesthetic)
  moa26/                  ← MOA26: pilot redesign of the FMW 1990-2015 inquiry as history + design thinking (5 sprints, checkpoints A/B/C). Static; read its CLAUDE.md. Leave moa/ untouched until Sam decides to migrate
  fmwskills/              ← FMW skills-sequencing planning docs + collaborative Kanban tool (Firebase, see CLAUDE.md inside)
  longcut/                ← Quiet-route A* pathfinder (Leaflet + OSM, single HTML)
  turtle/                 ← Turtle Artist: kids' turtle-graphics tool (single HTML, see CLAUDE.md inside)
  graphs/                 ← ShiftWork v2 economics graph maker (live; optional numbered axes with grid). Read graphs/CLAUDE.md + PLAN.md first; run graphs/test/run.sh before committing
  graphsold/              ← ShiftWork v1.9, frozen, noindex (kept for anyone who wants the old version)
  feedback/               ← Shared feedback inbox: Worker unisam-feedback at /feedback/api/* + key-gated inbox page (see CLAUDE.md inside)
  tracker/                ← Sam's project wall, public and static: projects.md → projects.json (Action "Tracker").
                             Read its CLAUDE.md; update projects.md with every project change (see above).
  pulse/                  ← Live classroom response tool (Firebase Realtime DB)
  checkin/                ← Checkin: class question sets and marking (Google sign-in + Firestore in coldwar-d8109, see SETUP.md inside)
                             NOTE: deliberately does NOT follow AESTHETIC.md. It is styled after ratibro/
                             (Fraunces + Nunito, amber on navy, sidebar shell, dark mode) because it is a
                             standalone concept meant to be migrated to a school GitHub. Keep it self-contained:
                             no site logo, no unisam.nz references, relative paths only.
  aiorus/                 ← "AI or us?" Grade 9 History card sort + live class screen (anonymous Firestore in
                             coldwar-d8109; its rules live at the end of checkin/firestore.rules; see SETUP.md).
                             Run `python3 stamp.py` inside it before committing (4h cache).
  aiorus2/                ← first version of aiorus (machines-vs-humans task sort), kept as-is
  lineup/                 ← Lineup: aiorus generalised to any topic. Teachers sign in, make decks with an AI prompt
                             (copy prompt → chatbot → paste reply), share decks, run sessions. Firestore lineupDecks +
                             lineupRooms in coldwar-d8109; rules at the end of checkin/firestore.rules (Sam re-pastes
                             them into the console). See CLAUDE.md + SETUP.md inside. Run `python3 stamp.py` before committing.
  dilemma/                ← The Long Game: repeated prisoner's dilemma tournament (Grade 9+). Strategies are JSON read by a
                             fixed interpreter (builder or copy-paste AI prompt), round robin, replay, CSV. Firestore dilemmaRooms in
                             coldwar-d8109; rules at the end of checkin/firestore.rules. Class mode (host.html projector page with top 8 knockout, play.html My strategies + share codes) needs no sign-in. Read its CLAUDE.md; run test/run.sh + stamp.py.
  hunt/                   ← Hunt: photo scavenger hunt. Teacher uploads photos (shrunk on the phone) with hidden words and clues,
                             teams play at /hunt/#room, live leaderboard on teach.html. Firestore huntRooms in coldwar-d8109;
                             rules at the end of checkin/firestore.rules. Read its CLAUDE.md; run stamp.py before committing.
  bmgrind/                ← bmgrind (was ibgrind): IB BM exam practice (class code + name). Public: index.html, app.html, css/, js/ only.
                             The case bank, tools, specs and Worker are PRIVATE (excluded + blocked by hooks); bank is served
                             by the Cloudflare Worker ibgrind-api at /bmgrind/api/*. Read bmgrind/CLAUDE.md first (local only).
  ibgrind/                ← redirect stubs only, to /bmgrind/
  covers/                 ← Book Cover Printer (was Covers, Door Cover): find and print book covers, page sizes, multi-cover
                             sheet with auto arrange and drag to rearrange. Single HTML, linked from /tools (see CLAUDE.md inside).
                             Standalone for mirroring on Sam's school site: no unisam.nz branding, logo or links.
  ai/                     ← "How I Use AI": landing, full statement, Click-on-me bobblehead (see CLAUDE.md inside;
                             NEVER commit ai/me.jpg, ai/id.jpg or the bobble-* mockups)
  find/                   ← Find: clickable flowchart ("Teaching or something else? Subject or general?...") that ends at the
                             right tool. New public tools go in find/tools.js AND find/tree.js (see CLAUDE.md inside)
  qreview/                ← IB continual revision / flashcard tool
  thenandnow/             ← Then and Now: FMW reading list by unit (own page, not a portal). reading.json is GENERATED from the vault; read its CLAUDE.md
  reading/                ← Shared display for the Reading tab of /econ and /bm and for /thenandnow (articles by syllabus topic). The lists `econ/reading.json` and `bm/reading.json` are GENERATED by Actions in the private vault repo (never hand-edit them). Read its CLAUDE.md
  reports/                ← automated student report tools (see CLAUDE.md inside)
  cultivar/               ← genetics/cultivar tool (see CLAUDE.md inside)
  mymaths/                ← mymaths integration (see CLAUDE.md inside)
  [many other small tools]
```

### Other projects with their own CLAUDE.md

Read the folder's own CLAUDE.md before working in any of these.

**Teaching tools (IB / classroom)**
- `exhibita/`: Exhibit A, real-world examples for IB Econ Paper 1 (b) with progress ticking. Every figure sourced and fact-checked; launched 2026-12-21 (indexed, linked from the homepage Economics menu and panel and /find). Read its CLAUDE.md.
- `exhibitb/`: all 17 Exhibit A cases in the Handout look, for Sam to compare. Uses Exhibit A's data and diagrams, own localStorage key. Noindex, unlinked. Read its CLAUDE.md.
- `econia/`: step-by-step IB Economics IA commentary guide with stage progress tracking
- `ibeconinequality/`: tax and redistribution simulation (Lorenz curve, Gini)
- `slopstudy/`: Slop Study (CaseGen), slot-machine IB BM case study + exam question generator
- `argmap/`: Argument Mapper, freeform canvas for essay argument maps
- `dowser/`: live collaborative sticky-note board (predecessor to Pulse)
- `spectra/`: live opinion poll, students place themselves on an agree/disagree spectrum
- `wb/`: minimal whiteboard, drawing layer + grid layer, no backend
- `pdfwrite/`: upload a PDF and annotate it freehand
- `newbiz/`: random-word business case generator with 3D drum spinner (chrome-free by design)
- `hasitpopped/`: Has it popped? AI bubble dashboard: 8 traffic-light signals + 24 AI stocks. `fetch.py` (Yahoo + FRED) writes `data.json` daily via a GitHub Action; `manual.json` is hand-updated each earnings season. Run `test/run.sh` before committing. Not linked from any index yet.

**Personal tools** (`sayso`, `moderntranslation`, `tote` are meant for the future private page; keep them off the public index)
- `sayso/`: marking transcription app (Cloudflare Worker, live)
- `moderntranslation/`: password-gated classic-text modernizer (Cloudflare Worker)
- `tote/`: private notes, Google sign-in + passphrase end-to-end encryption, Worker unisam-tote + KV, notes expire after 96h. /typeit saves into it via `tote/client.js`. Read its CLAUDE.md.
- `mortgage/`: mortgage payoff calculator built from Sam's tracking spreadsheet
- `fnl/`: Friday Night Live open mic scheduler
- `cluitar/`: classical guitar practice path
- `wc26/`: World Cup 2026 office sweepstake leaderboard, scored from ESPN's API
- `tree/`: family tree viewer (sheet, chart, places, map, records). Data is exported from ~/tools/family-tree; read ~/tools/family-tree/CLAUDE.md first. Living and private people must never appear in public data.
- `notes/`: idea network viewer (map, articles, timeline, sources, search). Ships with sample data only; real notes load in the browser from the private `samsmasm/notes` repo and must never be committed here. Built from source in that repo, so read notes/CLAUDE.md first. Noindex, not linked from any index.

**Public tools**
- `mapping/`: Mapping tools suite (hub page plus one folder per tool, see mapping/CLAUDE.md).
- `printamap/`: Print a Map, printable A4 / A3 / two-A3 street maps from OpenFreeMap vector tiles for Sam's mother: every road named (numbered boxes plus a street index where names don't fit), road hierarchy, colour or black and white, pins, walking route, walkable-road marking, landmarks, grid, inset, label editing, real-size view, all state in the URL. Unlinked. Read its CLAUDE.md.
- `fromthetrack/`: From the track (was `railmap/`, which now only forwards), two countries on one page. New Zealand road trips: a live car, sights and stops along a route, spoken aloud, offline (`nz/`, `build_nz.py`, `sw.js`; Auckland to Wellington five ways so far, with history told along the road). Vietnam rail map: rail in black over grey roads (MapLibre, OpenFreeMap), road types hidden, grey or highlighted, a live GPS train, and things to see from the window by side. Noindex, unlinked. Read its CLAUDE.md.
- `walks/`: City walks, walking maps of historical events (MapLibre, OpenFreeMap, Commons photos). Shared `walk.js` + `walk.css`; `walks/hue/` (Battle of Huế 1968, on foot), `walks/southsaigon/` (old District 7 and Nhà Bè, by motorbike) and `walks/devonport/` (Devonport, Auckland, on foot); text in each `build.py`, every fact cited after its paragraph. `walks/auckland/` is a map of 113 Auckland events (crime, Māori history, Devonport) with filters and a walk maker (`build.py`, `map.js`, `route.js`; sensitive events wait in `confirm-later.md`). `walks/hcmc/` and `walks/huecity/` are city maps too (shared `city.js`, `cities.py`; most Ho Chi Minh City places are marked not checked yet). Front page `walks/index.html` is a list of cities, built by `build_front.py`. Handout look. To add a place, follow "Add a new place" in its CLAUDE.md (scripts in `walks/tools/`). Prototype, noindex, unlinked. Read its CLAUDE.md.
- `mapping/gpsfixer/`: GPS Fixer, repair GPS dropouts in a GPX file by redrawing the route (Leaflet + CARTO tiles + optional OSRM road-following, all in-browser). Linked from /tools (Document utilities) and /find. Read its CLAUDE.md first.

**Kids' games**
- `typurr/`: Typurr typing game for ages 4 to 8, starring Ty the cat (branched from `catjump`)
- `catjump/`: Cat Jump runner game
- `sums/`: Sums, handwritten maths practice for Sam's daughters (5, who can't read yet, and nearly 8), organised by NZ curriculum year: names → age 4–11 (only a suggested starting year) → activity tiles, each year activity with Years 1–4 (add and take away, times and divide, clocks, money, number patterns, doubles and halves, story sums, graphs, shapes, rulers), plus ten frames, number bonds, place value, arrays, area, fractions, a drag-and-drop times grid, tap-to-answer True or false, More or less and Angles (Year 4), Change units (Year 4 time), and the original make-your-own Sums. A step-by-step build plan by NZ year lives in its CLAUDE.md ("make the next step"). Answers written by finger are read on the device by a small CNN (no API), including backwards digits. Working area, finish panel with next steps, deletable records. `/sums/review` lists what Sam still has to check, each with a link that opens the activity set up; a flag on every page reports problems to the feedback inbox (app `sums`). Plain black-and-white sheet, block colours only where they help; not AESTHETIC.md. Read its CLAUDE.md (and `CURRICULUM.md`); run `sums/test/run.sh` twice before committing. Sam's project note: `~/notes/Projects/Sums/Sums.md`.
- `sums2/`: a trial front for Sums (three sheets a day, levels that follow each child, folder of handwriting, parent report behind a code). Built from `sums/` by `node sums2/build.js`: run it after any change to `sums/index.html`, `model.js`, `digits.js` or `report.js`. Read its CLAUDE.md; test with `sums2/test/run.sh`.

**Evolution simulations**
- `amoeba/`: amoebas with four heritable genes compete for food in a fixed-size dish; sliders for food, water thickness, food rot, mutation; fast forward and history graph. Shared `sim.js`; run `amoeba/test/run.sh` before committing. Open questions for a stronger model in `amoeba/REVIEW.md`.
- `trees/`: forest evolution, 11 genes, climate controls
- `walker/`: bone-and-muscle creatures learn to walk (custom Verlet physics)
- `racecar/`: evolving polygon cars on Planck.js tracks, whole population races at once, background evolution across worker threads. Shared `sim.js`; run `racecar/test/run.sh` before committing. (`racecar2/` is now a redirect here.)

Pattern for these sims (racecar and amoeba, 2026-11): pull the rules into a shared `sim.js` with headless Node tests, measure evolution over many generations before and after any change, and never reason about outcomes from the code alone. Model choice: Opus does the building. Hard "why does evolution do X" questions (balancing costs, coexistence, arms races) go in a `REVIEW.md` with the evidence, to be run on Fable for diagnosis only, then back to Opus to build. Fable costs about 2.5x Opus.

### Smaller projects (each has a brief CLAUDE.md)

**Hub pages**
- `experiments/`: The /experiments hub page: links to evolution sims, visual maths toys, make-and-build tools and kids' games.
- `tools/`: The /tools hub page: quizzes and games, reading the room, thinking and boards, PDFs and more.

**Teaching tools**
- `ask-v1.0/`: Early student question-submission tool with a teacher login.
- `birds/`: Birds of a Feather (was Class Connections): grouping puzzle, sixteen cards hide four groups, BM, Economics and FMW (Grade 9 history) sets plus kids modes (Picture words, and Sound it out on a 3 by 3 board for new readers). `index.html` is built from `src/template.html` + `data/` via `build.py`; read its CLAUDE.md first. Linked from /tools, /find and the homepage Economics, Business and FMW menus and panels (each to its own set).
- `bm/`: BM portal (unlinked, noindex): task-based tabs, three review questions on the front page (`questions.js` is generated from qreview: `node bm/build_questions.js`). Read `bm/PLAN.md` first.
- `bmrevision/`: temporary self-guided IB2 BM revision site for 25 and 30 Nov 2026 (path diagram home, tab bar with a KOTO menu, RAG with priorities, topic cards, toolkit grid, KOTO decision trees and critical paths, Targets), plus a Practice tab (`#practice`, was `practice.html`, now a redirect): 72 practice questions with SVG diagrams and Lumen Lamps final accounts and a one-button 28-mark practice paper for the end of semester exam (generated from the vault, then hand-edited; see its CLAUDE.md). Single HTML, copy kept in step with the vault (`~/notes/Projects/BM revision/`). Linked from the homepage Business menu and panel ("IB2 S1 Revision"). Read its CLAUDE.md.
- `econrevision/`: temporary self-guided IB1 Econ Semester 1 revision site for 25 and 30 Nov 2026 (path diagram home, checklist, graphs, tricky differences, 10-markers, Targets with priorities), plus `practice.html`, 61 practice questions with SVG diagrams for 2 Dec). Single HTML, copy kept in step with the vault (`~/notes/Projects/econ-revision/`). Linked from the homepage Economics menu and panel ("IB1 S1 Revision"); unlink after the exam. Read its CLAUDE.md.
- `busia/`: Student guide to the IB Business Management Internal Assessment, start to finish, one page per stage.
- `causation/`: Practise explaining how one event caused another: random sentence pairs, with an optional checking mode for typed answers.
- `causation2/`: Levelled version of the causation trainer with AI checking of answers.
- `coldwar/`: Cold War classroom role-play game: nations, team goals, individual missions, live scoreboard.
- `flare/`: Students press a button to signal the teacher (e.g. 'I'm lost'); when enough do, the teacher's screen plays a sound.
- `flippinghard/`: Live coin-flip betting game: teacher runs flips, students join a session and bet their balance.
- `grill/`: Grill (graph drill): IB Econ diagram drills (draw, label, shade, effects, HL calcs) for changes in demand and supply, a fall in labour demand, taxes, subsidies, price controls, minimum wage, the four externalities with their interventions (plus an "All four mixed" row), PED and total revenue, and free trade (imports, exports). Section headings on the home grid drill just that section. Generated markets, progress in localStorage, linked from the homepage Economics menu. Has tests; read its CLAUDE.md.
- `griz/`: **in use.** Jeopardy-style team quiz board from CSV (built-in copy-prompt for any AI chatbot makes the questions), point decay with pause, pass/steal mode, times-table boards, autosave and undo, team shapes on won tiles, missed-questions CSV, saved decks in Firestore `grizDecks` (coldwar-d8109; rules at the end of checkin/firestore.rules, Sam re-pastes). Full notes in its CLAUDE.md.
- `definitions/`: Definition Drill, IB style definitions: landing page picks Business Management (486 terms, `/definitions/business/`) or Economics (793 terms, `/definitions/economics/`). Boards of 2 or 3 terms (student's choice, remembered), drag or tap their pieces from a shared pool (plus 2 spares) into the boxes under each term; pick a whole unit (SL/HL) or subtopics, rounds of 6/12/18/All. Students can mark terms "Review again", every picked term is asked before any repeats, and each term's last result drives number-free progress bars and a Glossary view (all kept in the browser only, by Sam's choice for data protection). A small "Report a definition" link sends to the feedback inbox (app `definitions`). Terms Sam still has to check carry a "subject to review" tag. Both subject pages are generated from `template.html` + `data/*.json` by `build.mjs`; data comes from the vault via `import.mjs`; run `test/run.sh`. Header: logo and title go to the subject choice, the subject line back to that subject. Linked from the homepage Business and Economics menus and panels and /find. Read its CLAUDE.md. Never commit the glossary PDF/Kognity file in that folder.
- `fmwafrica/`: FMW (Grade 9) African Imperialism museum poster companion (Graham, Redfern, Niedringhaus classes): the task in seven steps with small tools (NoodleTools title, source checker, thesis check, OPCVL writer, poster guide), Congo examples, rubric, GoatCounter per view. Own indigo/ochre design, not AESTHETIC.md. Read its CLAUDE.md.
- `asia/`: FMW (Grade 9) Imperialism in Asia documentary guide: six-stop Overview path, Big 6 stages, content, Sarawak exemplar, rubric, starter sources by country (peer activities tab hidden). Book-based content comes from the Claude Project via the Obsidian vault folder `asia/`. Never commit `asia/sources/`. Read its CLAUDE.md.
- `fmwtext/`: FMW (Grade 9) reading homework for 2027-28: 37 textbook readings beside their questions. `index.html` and `img/` are BUILT elsewhere, never hand-edit them; update with `fmwtext/update.py`. `homework-packs/` holds the master workbook, printed book, Word files, teacher notes, fact check log and build scripts; `planning/` holds planners. **Do not rebuild or correct anything until Sam says so.** Uses the Handout look (Option C in AESTHETIC.md), no site logo. Noindex, not linked from any index. Read its CLAUDE.md.
- `hippiesandspies/`: FMW (Grade 9) question-tree for choosing a 1960s research topic: spies, counterculture, civil rights.
- `inflation/`: NZ inflation by household group: headline CPI vs household living-cost price indexes, by demographic, income and housing.
- `marketinghub/`: IB BM Unit 4 Marketing notes: one page per subtopic (4.1 to 4.6, including each of the 7 Ps).
- `printergoesbrrr/`: Classroom simulation of rate setting and lending rounds.
- `quiz/`: The Talkonomics weekly economics quiz: latest edition plus archive.
- `riddles/`: Riddles, 12 probability riddles (guess, watch or play, describe, answer, free play) for Grade 9 up. Shared `riddles.js` + `riddles.css`, one folder per riddle; feedback form (app `riddles`) and GoatCounter on every page. Numbers are truly random or exactly as expected, never hand-picked. Linked from the homepage Maths menu and panel. Read its CLAUDE.md; run `riddles/stamp.py` and `riddles/test/run.sh` before committing.
- `samples/`: IB Econ model answers revealed step by step (hint, prompt, starters, blanks, full text). Shared `engine.js` + `samples.css`, each page is just a data block; Option B look. Samples: poverty (macro, 15 marks), indirect tax (Sam's own 10-marker), price floors and carbon taxes (micro gov intervention, P1 (a) 10 + (b) 15). Sam's answers are synced word for word from his Obsidian vault; unchecked parts carry a "Not checked by Sam" box. Read its CLAUDE.md.
- `stockshock/`: Stock Shock, JIT vs JIC stock control game for IB BM HL 5.6 (moved from `stockcontrol/`, which now only redirects) (cat food cans, cat customers, end-of-game replay). Single built `index.html` from `app.html` + `engine.js` via `build.py`; read its CLAUDE.md first. Linked from the homepage Business menu and BM panel.
- `stocksimulator/`: **in use.** Many random-walk price paths, then pick the 'most interesting' one to show patterns in noise. `index.html` (simple ±1 walk) and `index2.html` (log returns, drift, price mode). Full notes in its CLAUDE.md.
- `supplyanddemand/`: Shift supply and demand curves and see the changes.
- `uniquiz/`: Kahoot-style live quiz: teacher creates a quiz (CSV import), students join with a PIN.
- `wingeometer/`: NZ parliamentary speech analyser: language patterns by party from Hansard (future/past, positive/negative, fear, we/they).

**General tools**
- `dice/`: Dice, full-screen dice roller (1 to 6 dice, palettes, animations, Web Audio rattle). Single HTML; master copy in the vault at `Projects/Dice/`. Linked from /tools and /find.
- `peedeeeffer/`: In-browser PDF split, merge, extract and EPUB tool with a heavy-file mode.
- `pinhole/`: Pinhole camera design calculator: film format, focal length, optimal pinhole diameter, exposure.
- `reveal/`: Upload an image, cover it in tiles, click to reveal it bit by bit (classroom guessing game).
- `scrim/`: Collaborative note/web canvas with pan/zoom, connectors, JPG/TXT export and password-protected rooms.
- `spin/`: Word spinner with saved word lists, temporary sets, dice and a timer.
- `turnright/`: Generates walking routes by always turning one way (left- or right-hand rule) from a start pin for a target distance, on OSM streets.
- `whereami/`: Where am I, one button for your exact coordinates (decimal and DMS, accuracy, altitude, map link, copy-ready formats for other software), plus compass tabs for the sun, shade, moon and faraway places, and a trial Phu My Hung tide table. noindex, unlinked. Read its CLAUDE.md.
- `weather/`: Weather, Sam's daily weather app (was Wet Bulb Range): the last city viewed now (temperature, feels like, humidity, dew point, wet bulb, rain in the next 12 hours, 12-hour strip), a city dropdown holding saved cities, 7 days, then a table and charts comparing eight models day by day; the 152-city table is folded away at the bottom. Any city can be found by name (Open-Meteo geocoding). Wet bulb is just one measure; no wet bulb section, no game, no page header text. No verdicts on model agreement, never example values at the top. Open-Meteo, single HTML, refreshes itself. Read its CLAUDE.md first. Not yet linked from any index.

**Maths toys and practice**
- `algeqs/`: Generates NCEA-style algebra questions at Achieved, Merit or Excellence level.
- `binary-game-v1.1/`: Toggle bits to hit a target number. Includes an 'Age in Binary' page.
- `chaos/`: Chaos game fractal explorer: polygon presets or click to place vertices, colour modes, exclusion rules, speed.
- `cinvert/`: Draw circles and lines, see their inversions and equations.
- `coordgeo-v1.1/`: Generates coordinate geometry problems with a Chart.js plot.
- `discountdash-v1.0/`: Pick the cheaper supermarket basket over six timed rounds.
- `findtreasure/`: Hidden-treasure guessing game inside a shape (triangles, squares, countries), with adjustable win radius and click count.
- `flowers/`: Sunflower-style seed spirals from a rotation fraction, with animated sweeps through decimal places.
- `funcheatmap-v2/`: Heatmap and contour of any formula in a and b, with log scale option.
- `joinedpoints/`: Random points joined to nearest neighbours, with motion, rainbow and polygon fill options.
- `mandelbrot-v2/`: Mandelbrot set explorer with pan, zoom and iteration controls.
- `runymxc/`: Predict where Bob should start so he finishes with Amber; teaches linear equations.
- `treethree/`: Build a sequence of coloured trees under TREE(3)-style rules by drag and drop.

**Kids' games**
- `5letters/`: Word machine, five-letter word guessing practice for Sam's daughters (easier, trickier or own words, never plurals). Single HTML, noindex, unlinked. Read its CLAUDE.md.
- `anipics/`: Type an animal name, get its emoji.
- `cookiejar-v2.0/`: Kids' addition game: answer to collect cookies.
- `flyswat/`: 60-second fly-swatting game.
- `fractions/`: Kids' fraction games with Mr. Pizza: order pizzas, match equivalents, build a fraction; three difficulty levels and player profiles.
- `guesswhoanimals/`: Suggests the best yes/no question to ask at each step of an animal Guess Who game.
- `hex/`: Hex Stacks, hexagon stacking puzzle for Sam's daughters (random growing boards, mystery eggs, a frog to catch). Single HTML, noindex, unlinked. Read its CLAUDE.md.
- `ipmemory/`: Timed card-matching memory game.
- `kittymaze/`: Mobile-friendly cat maze game with difficulty levels and sounds.
- `mousechase-v2/`: Pick a hunter and prey emoji and chase.
- `multiplication-memory-v2.1/`: Memory-match game for chosen times tables.
- `numbertiles/`: Put number (or emoji) tiles in order.
- `snowflake/`: Fold paper three times, cut while folded, unfold to reveal the snowflake; save PNG.
- `sudoku/`: Sudoku with four levels, notes mode, and save/load as a string.
- `unichase/`: Joystick-controlled unicorn chase game with a best-time record.

**Simulations**
- `spiral/`: Factions claim numbers on a square spiral by turn; watch the patterns that emerge.

**Jokes**
- `heresy/`: Joke page in Ancient Greek with a 'reveal the truth' button and heretical quotes.
- `isluxonpm/`: Answers whether Christopher Luxon is still NZ Prime Minister, using the Wikipedia REST summary.

**Personal**
- `mymaths/`: Sam's personal roadmap from NCEA Level 3 to graduate-level mathematics.
- `photos/`: Sam's photo gallery with tags.
- `typeit/`: Photos or PDFs of pages to faithful text (handwriting or print), password-gated, nothing stored.

**Pipelines and workers (no public page)**
- `businews_scripts/`: Python pipeline that generates the BusiNews IB BM case studies.
- `econnews_scripts/`: Python pipeline for the weekly EconNews feed (RSS to Claude to GitHub Pages).
- `quiz_scripts/`: `quiz_generate.py` builds each weekly Talkonomics quiz into `quiz/`.
- `talkonomics/`: Cloudflare Worker and design handoff for Talkonomics. No public page here; the quiz itself is at `quiz/`.

**Old versions and placeholders (do not edit unless asked)**
- `catjumpold/`: Original simple Cat Jump. Superseded by `catjump/`; kept for reference.
- `copythisone/`: Empty placeholder (blank `index.html`, `script.js`, `styles.css`). Nothing to work on here unless Sam asks.
- `econnewsbackup/`: Old snapshot of EconNews (a handful of March 2026 posts). Live version is `econnews/`. Do not edit.
- `fractions-classic/`: Earlier Pizza Fractions with the cat theme. Superseded by `fractions/`.
- `treethree-v2.1/`: Iteration of `treethree/`.
- `treethree-v2.2/`: Latest iteration of `treethree/`.

---

## Design system

**Always read `AESTHETIC.md` before creating or editing any frontend.** Key rules:
- Two main looks, plus Option C "Handout" (`/fmwtext`), only when Sam asks for it. **Option B "Sophisticated" (paper and ink) is preferred; "the sophisticated aesthetic" means this** (Sam is moving the site to it): solid navy masthead `#1e2a4a` with an amber `#f4a629` rule, paper `#f7f6f2` page, Fraunces headings, Atkinson Hyperlegible body. Use it for all new pages and restyles. Option A (pastel watercolour gradient, Georgia) is the original look on older pages; do not start new pages in it.
- Subject colours (both looks): Economics green (`#145c34`), BM blue (`#1a3a7a`), History orange (`#7a2d0a`), Tools purple (`#4a1a7a`), Experiments pink (`#7a1a4a`).
- No Inter, no DM Sans, no Tailwind aesthetics. No drop shadows, no pill buttons or pill tags.
- Logo: always the cartoon unicorn `/geocorn.png` (`/geocornsmall.png` for small sizes). **Never use `/unisamsq.png` or the other photo icons**; swap them out when you touch a page.

---

## GitHub Actions / automation

- `econnews_scripts/` — Python scripts for the EconNews pipeline (RSS → Claude → GitHub Pages)
- `businews_scripts/` — Python scripts for the BusiNews pipeline (see `businews/CLAUDE.md`)
- `.github/workflows/` — workflow definitions: `econnews.yml`, `businews.yml`, `quiz.yml`, `manifest.yml`, `hasitpopped.yml` (runs `hasitpopped/fetch.py` 22:30 UTC Mon-Fri, commits `data.json`)
- **Claude can't push workflow files.** The stored git token has no `workflow` scope, so any push touching `.github/workflows/` is rejected. Leave new workflow files uncommitted and ask Sam to add them via the GitHub web UI (or give the token workflow scope). When Sam pastes one in, warn him that GitHub's editor can indent every line after the first by two spaces, which breaks the YAML (happened with `hasitpopped.yml` on 2026-11-07); after pasting, `name:`, `on:` and `jobs:` must all start at the left edge. Nothing pending.
- `generate-feeds.py` / `generate-manifest.js` — feed generation utilities

---

## Deployment

Every push to `main` deploys via GitHub Pages. The repo root is the site root. Subdirectory `ibbm/` and `ibecon/` are built Astro outputs — never edit those files directly; edit `ibbm-src/` and `ibecon-src/` then rebuild.

### SSL / Error 526 (current status: Oct 2026)

unisam.nz is GitHub Pages behind Cloudflare. GitHub's origin cert for unisam.nz (90-day Let's Encrypt) has twice failed to auto-renew (Jul 2026, 29 Oct 2026). With Cloudflare SSL mode on **Full (strict)**, an expired origin cert gives visitors Error 526.

- **Now:** Cloudflare is on **Full** (not strict) as a stopgap. Visitors still get a valid Cloudflare cert. GitHub is retrying renewal ("Certificate Request Error ... will retry").
- **Next:** when GitHub Pages settings show "Certificate Active", verify the cert GitHub actually serves before flipping back to Full (strict). GitHub's UI goes Active before the new cert is served, and flipping early causes a 526 again:
  `echo | openssl s_client -connect samsmasm.github.io:443 -servername unisam.nz 2>/dev/null | openssl x509 -noout -dates`
- **If renewal stays stuck:** do the CNAME reset (grey-cloud apex+www, remove CNAME, wait ~18 min, re-add, cert takes ~2.5h). Do it at a quiet time, because students see warnings meanwhile.
- Cloudflare dashboard changes (SSL mode, proxy toggles) must be done by Sam; Claude's Cloudflare access is read-only. Full history is in `SSL_CERT_NOTES.md` (local, gitignored).

---

## Homepage index — planned future changes

The homepage nav (`index.html`) currently exposes: This week, Economics (IBEcon, Econia, ShiftWork, Grill, Definition Drill, Exhibit A, IB1 S1 Revision, Birds of a Feather, Econ News), Business (IBBM, Busia, RatIBro, Review Questions, Slop Study, You're the Boss, Stock Shock, Definition Drill, IB2 S1 Revision, Birds of a Feather, BusiNews), FMW (includes Birds of a Feather), Maths (Riddles, Sums), Tools dropdown, Experiments, Old site. **Rule:** the Economics, Business, FMW and Maths dropdowns must list the same sites as the matching subject panels in the right sidebar; change both together. A sweep in August 2026 found ~46 top-level directories with a working `index.html` that are not linked from `index.html`, `/tools`, or `/experiments`. Outstanding decisions:

- **Games and toys.** A large batch of small games sits unlinked (`amoeba`, `walker`, `spiral`, `flyswat`, `ipmemory`, `cookiejar-v2.0`, `findtreasure`, `mousechase-v2`, `flippinghard`, `turnright`, `spin`, `fnl`, `wc26`, `copythisone`, and old duplicates like `catjumpold`, `fractions-classic`, `treethree*`). Sam needs to go through these and check which are still live and worth surfacing before any get added to `/experiments`. Do not bulk-link them.
- **Unlinked teaching resources** also pending review: `quiz` (Talkonomics weekly quiz), `ibeconinequality`, `inflation`, `supplyanddemand`, `stocksimulator`, `printergoesbrrr`, `causation`/`causation2`, `coldwar`, `hippiesandspies`, `heresy`, `mymaths`, `ask-v1.0`, `marketinghub`, `wingeometer`, `typeit`, `reports`, `ibnews`, `fmwskills`, `moa`, `mortgage`.
- **Private resources page.** Sam may add a password-protected page for personal, non-public tools — `sayso`, `moderntranslation`, and `tote` are the intended contents. These should stay off the public index until that page exists.

## What to avoid at the root level

- Never use `git add -A` or `git add .` — too many generated files in `ibbm/`, `ibecon/`, `node_modules` etc.
- Never commit `node_modules/` or `.env` files.
- The `dist/` folders inside `ibbm-src/` and `ibecon-src/` do not exist — Astro builds directly to the output dirs above.
