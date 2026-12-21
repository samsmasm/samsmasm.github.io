# dods/: Henry Dods's journal, 1884 to 1885 (unisam.nz/dods)

Public site for Henry Deans Dods's diary of a scouting trip to New Zealand, December 1884 to May 1885. Sam's great-great-grandfather. The full brief is `~/Downloads/Henry Dods diary/website handover/BRIEF.md` on Sam's MacBook; read it first. The folder name `dods` is still to be confirmed by Sam.

**Look:** `STYLEBOOK.md` ("Survey office"). This folder deliberately does NOT follow the site-wide AESTHETIC.md. One font (Source Serif 4, self-hosted), cool paper, brown-black ink, survey red only for route, links and dates. No cards, shadows, rounded corners, pills, gradients or emoji.

## How to work with Sam

1. Never address him by name. Do not ask him questions or steer: make sensible calls and say what was assumed.
2. No em dashes, anywhere (site text, notes, replies). British/NZ spelling.
3. Numbered items are real numbered lists.
4. Do not change Sam's wording unless the meaning needs it.

## Rules for the content

1. Never change Dods's words. Never overwrite `Dods full diary with people.docx` (the master, in `~/Downloads/Henry Dods diary/`); read from it.
2. Everything is generated from `data/`. `data/diary.json`, `intro.json` and `people.json` come from the docx via `tools/parse_diary.py`. Do not hand-edit them; rerun the script. Same for `route.geojson` (`tools/build_legs.py`) and `excerpts.json` (`tools/excerpts_src.py` then `tools/build_excerpts.py`).
3. Use pandoc 3.x (the cloud container has 3.1.3). **Pandoc 2.9 on Sam's Mac mishandles the tracked changes inside links** (it drops "&", "Mr Michie", "[K?]" and more). The parser output was checked word for word against the docx (pandoc 3) and `website handover/data/transcription.md`: 12,350 words, no differences. The PDF word check (12,314 vs 12,310) differs only in how joined paragraphs are tokenised.
4. People entries must always carry the review note: researched in 2026 by Claude, not reviewed. People text is taken from the docx, not an older people.json, because Sam has edited it there (for example his own notes under Henry Dods).
5. Dods's own drawn line (block 31) is shown as a short CSS rule, not a dash character.
6. No photos of real people are added by Claude. `data/people_images.json` is `{}`; Sam can fill it (`{ "<id>": {"src": "people/x.jpg", "alt": "...", "credit": "..."} }`).
7. Nothing here is linked from any index yet. `index.html` carries noindex until Sam approves.

## Pushing (important)

`git push` does not work from Sam's Mac folder through the desktop bridge (403, blocked). Method that works:

1. `add_repo` (owner samsmasm, repo samsmasm.github.io, access push), clone to `/home/claude/samsmasm.github.io`, `register_repo_root`.
2. Copy the changes into the clone, commit (never `git add -A` at the repo root; add `dods/` paths only), push with `git -c push.negotiate=true push`.
3. In the Mac copy: `git fetch` then `git reset -q --keep origin/main` so the two match.

The scan images (about 13 MB, 79 files) cannot be uploaded from the Mac to the cloud (staging times out). They are committed in Sam's Mac copy and he pushes them himself with `git pull --rebase --autostash` then `git push` (remote is SSH: `git@github.com:samsmasm/samsmasm.github.io.git`). Give him single-line commands with no quotes; pasted curly quotes break zsh.

Repo-wide (root CLAUDE.md): after any change, update this project's entry in `tracker/projects.md` (committed, in this repo) in the same commit. Not yet done for dods. Claude cannot push `.github/workflows`.

## What is here (status 18 December 2026)

| Path | What | State |
|---|---|---|
| `STYLEBOOK.md` | Survey office style book | Draft for Sam's approval |
| `css/survey.css` | Tokens, base type, masthead, footer, feedback form | Draft |
| `fonts/` | Source Serif 4 variable, Latin subset with all OpenType features (small caps, old-style figures). OFL | Done |
| `glyphs/` | Map label glyphs in Source Serif 4 (four stacks), made by `tools/make_glyphs.mjs` | Done |
| `vendor/maplibre/`, `vendor/page-flip/` | MapLibre GL JS 5.24.1; StPageFlip 2.0.7 | Done |
| `index.html` | Home page map: whole journey, journey list (Outward, New Zealand, Homeward), place and leg panels with excerpts, zoom-in opens nearest place, key, feedback form | Stage 3, first version |
| `book.html` | The journal: page turn on wide screens, notes in the outer margins, originals (scans) hidden until "Show the originals", person drawer, jump list, `#p42` and `#M_anchor` links; one continuous scroll under 1000px. Leaves follow the original book: even pages on the left | Stage 4, first version |
| `people.html` | People in the diary, from `data/people.json`, optional picture per person | Stage 4 |
| `print.html`, `Henry-Dods-journal-1884-1885.pdf` | Print version and the PDF from it (headless Chrome, A4, 60 pages, notes under each page, People at the end). Remake the PDF after any change to the data | Stage 4 |
| `ledger.html` | Then and now: 9 cards (20 figures, no distances), each money figure also shown in 2026 dollars (RBNZ inflation calculator, general CPI, £1 in 1885 Q1 = $255.08 in 2026 Q3) built by `tools/build_ledger.py` from `data/figures.json` and `data/today.json`; quotes pulled live from diary.json. Do not hand-edit between the cards markers | Stage 5, first pass; today's figures gathered 6 Dec 2026 by Sonnet subagents, not yet checked by a person |
| `data/today.json` | Today's figures with value, unit, as-of date, source URL, method and comparability note (merged from three research runs) | Needs a human check |
| `scans/`, `data/scans.json` | One image per diary page (81), cut from the 25 PDFs by `~/scanwork/render.py` on Sam's Mac. Pages 5 to 37 mapped by order and checked on eight pages. All 81 are on GitHub and live (checked 18 Dec 2026) | Done |
| `data/diary.json` | 247 blocks, 79 entries (ISO dates), footnotes, pages with scan index, People mention anchors | Done |
| `data/intro.json`, `people.json` | Sam's intro; 39 People entries as html from the docx | Done |
| `data/places.json` | 119 places (eight with a `visits` list, "start/end" ISO dates, that the journey list shows as separate visits): coordinates, diary spellings, precision, visited flag, 1885 notes (Sonnet subagent, checked loosely) | Bounds and duplicates checked; coordinates not yet checked against a gazetteer |
| `data/rail_waypoints.json`, `rail_traces.json` | 1885 station waypoints; rail legs traced on OSM railways (incl. closed lines) via Overpass | Done; England still station to station; Hornby to Lincoln bridged straight |
| `data/route.geojson` | 40 legs: mode, confidence (described solid, reconstructed dashed), vessel, pages, note. Longitudes run past 180 for the homeward voyage so the loop draws unbroken | Done |
| `data/excerpts.json` | 91 excerpts for 33 stops, up to about 100 words, each checked against diary.json | For Sam to review |
| `data/figures.json`, `figures.csv` | 84 then-and-now figures, quotes verified against diary.json | 1885 side only |
| `js/` | `excerpt.js` (keeps transcription markup), `feedback.js` (form, POST to /feedback/api/report, app `dods`), `pages.js` (page building, intro, notes) | Done |
| `tools/` | `parse_diary.py`, `build_legs.py`, `build_excerpts.py`, `excerpts_src.py`, `make_glyphs.mjs` | |

Rebuild data (needs pandoc 3, searoute, shapely):

```
python3 tools/parse_diary.py "Dods full diary with people.docx" data data/people_source.json "website handover/data/page_images.md"
python3 tools/build_legs.py data/route.geojson data/places.json data/rail_waypoints.json land50.geojson
python3 tools/build_excerpts.py
```

Data files are fetched with a `?v=` version string (`V` in `index.html`); bump it when data changes or browsers serve stale copies.

## Checking routes against the real coastline

Natural Earth (used in `build_legs.py`) is too coarse for harbours. Sea, lake and boat legs were checked against the OpenFreeMap water polygons in the built-in browser on the live map page: `map.queryRenderedFeatures` on the `water` layer at densified route points, after `map.jumpTo` and `map.redraw()`. The pane is usually hidden, so timers are throttled: wait with a MessageChannel loop, not setTimeout. Fixed on 5 December 2026: Auckland approach (the Rangitoto Channel, not over Rangitoto), Great Mercury Island (landing at Huruhi Harbour; Peach Tree Grove behind Peachgrove Bay at the south end, from a comment in the transcription), Mercury Bay, Lake Wakatipu, Lake Tarawera, Wellington, Lyttelton and Otago harbours, Cook Strait (east of Arapawa Island).

Overpass works from the built-in browser (overpass-api.de or maps.mail.ru), not from the sandbox shell. Move results out by printing them and checking a hash in both places.

The map draws a coastline layer only from zoom 7 up, to hide the seam at 180 degrees.

## Sam's intro on the site

`js/pages.js introHtml()` leaves out two paragraphs that belong to the Word file: the note about adding Word comments, and the contact line with his phone number and email addresses (the site has the feedback form instead). Everything else is his text unchanged.

## Assumptions made (tell Sam)

1. Font: Source Serif 4. Newsreader and Libre Caslon Text lack true small caps and old-style figures.
2. Hobart entry is undated: given 10 to 16 January 1885. The Oamaru fragment after the missing pages: 12 to 14 February 1885.
3. Outward voyage (Plymouth to Hobart) is drawn solid, by Sam's decision, since the ship certainly called at Hobart; the path between is still the usual route round the Cape of Good Hope. The diary ends among the Canaries on 17 May; Canaries to Plymouth is dashed.
4. Kingston back to Dunedin (missing pages 40 and 41) drawn via Lumsden and Gore, dashed.
5. Mercury Bay is the Whitianga timber settlement; "Mercury Island" is Great Mercury Island (Ahuahu).
6. The unisam unicorn appears only small in the footer, not in the masthead.
7. Comparability words: data says good / rough / poor; the site shows Close / Rough / Loose.
8. Pages need http (GitHub Pages or `python3 -m http.server`); file:// will not load the data.

## Next steps

1. Scans: done and live. (Pushes from Sam's Mac need his GitHub no-reply address as `user.email`, `196134439+samsmasm@users.noreply.github.com`, or GitHub rejects them with GH007.)
2. Stage 5, then and now: first pass done for 20 figures (rail times and fares, butter, Wellington prices, mortgages, town populations, journey times, wages, ship speed); distances were removed at Sam's request and money rows also show 2026 dollars. Known weak spots: fares are July 2024 Metlink; mutton uses roasting lamb; hotel is room-only CBRE average; Whitianga from an aggregator; f56 Auckland to Cambridge 56 miles looks short against the road. Not done: rents, land and sheep prices (left out on purpose). Check `data/today.json` sources by hand, then add more cards in `tools/build_ledger.py`.
3. Stage 6, finishing: done 18 Dec 2026: link previews (og tags, `og.jpg`) and favicon on all four pages; axe audit clean at 1280 and 390 wide (landmarks, in-text links underlined, long web addresses wrap, no sideways scroll); book intro text differs on phones; stop labels sorted so towns beat buildings where they share a spot; feedback form test report accepted by the Worker (id mxt0bjh2b9h3cx, app `dods`, Sam to mark done in the inbox); diary text regenerated from the master and identical to `data/diary.json`; places.json passes automated bounds and duplicate checks. Still to do: Sam to look at the map and book on a real phone, approve, then remove noindex and confirm the folder name.
4. Stage 7, later: Papers Past research on unidentified people (People section keeps the review note). Tried 19 Dec 2026 on six names (Callander, Horsburgh, Coates, Shakespear, Jakins, Dymock): no result. From the cloud workspace Papers Past search pages and article pages return a bot-protection challenge, and web search gives URLs with no readable text, so nothing could be verified. Needs Claude in Chrome or the built-in browser on Sam's own computer, or the DigitalNZ API with a key. The 18 targets (13 Not identified, 5 Possible) are listed by `data/people.json` labels. Do not publish candidates without a source read. DigitalNZ trial (19 Dec 2026, Horsburgh, Callander, Mathieson): the API works from the built-in browser pane on Sam's Mac (not from the cloud, host blocked) and returns Papers Past OCR full text with `fields=fulltext`, but search is loose (AND of words, noisy ranking, year filter `and[year]=`) and the trial found nothing relevant. Papers Past article pages return 403 even in the browser pane. Judged not worth the tokens; People page left as is. Sam's key is in `dods/digitalnz_key.txt` on his Mac only (never commit it).
5. Tracker: entry exists in `tracker/projects.md`; update it after each change (the Action rebuilds the page).
6. Remake the PDF whenever data changes.
