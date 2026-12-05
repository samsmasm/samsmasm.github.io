# dods/: Henry Dods's journal, 1884 to 1885 (unisam.nz/dods)

Public site for Henry Deans Dods's diary of a scouting trip to New Zealand, December 1884 to May 1885. The full brief is `~/Downloads/Henry Dods diary/website handover/BRIEF.md` on Sam's MacBook; read it first. Folder name `dods` is still to be confirmed by Sam.

**Look:** `STYLEBOOK.md` ("Survey office"). This folder deliberately does NOT follow the site-wide AESTHETIC.md. One font (Source Serif 4, self-hosted), cool paper, brown-black ink, survey red only for route, links and dates.

## Rules

1. Never change Dods's words. Never overwrite `Dods full diary with people.docx` (the master); read from it.
2. Everything is generated from `data/`; `data/diary.json`, `intro.json` and `people.json` are generated from the docx by `tools/parse_diary.py`. Do not hand-edit them; rerun the script.
3. Use pandoc 3.x (the cloud container has 3.1.3). **Pandoc 2.9 on Sam's Mac mishandles the tracked changes inside links** (it drops "&", "Mr Michie", "[K?]" and more). The parser output was checked word for word against both the docx (pandoc 3) and `website handover/data/transcription.md`: 12,350 words, no differences.
4. People entries: always carry the review note (researched in 2026 by Claude, not reviewed). People text is taken from the docx, not the older people.json, because Sam has edited it there (e.g. his own notes under Henry Dods).
5. No em dashes anywhere in site text. Dods's own drawn line (block 31) is shown as a short CSS rule, not a dash character.
6. Pushed 5 December 2026; nothing here is linked from any index.
7. **Pushing:** git push does not work from Sam's Mac folder through the desktop bridge (blocked). Link the repo to the session with add_repo (push access), clone, register_repo_root, copy the changes in and push from the cloud clone. Then `git fetch` and `git reset --keep origin/main` in the Mac copy so the two match.

## What is here (status 5 December 2026)

| Path | What | State |
|---|---|---|
| `STYLEBOOK.md` | Survey office style book | Draft for Sam's approval |
| `css/survey.css` | Tokens and base type | Draft |
| `fonts/` | Source Serif 4 variable, Latin subset with all OpenType features (small caps, old-style figures). OFL | Done |
| `glyphs/` | Map label glyphs in Source Serif 4 (Regular, Medium, Italic, Small Caps), made by `tools/make_glyphs.mjs` | Done |
| `vendor/maplibre/` | MapLibre GL JS 5.24.1 | Done |
| `ledger.html` | Then and now (moved from samples/ on 5 December 2026; the stage 1 samples were removed). Butter card complete, Wellington price list 1885 side only | Stage 5 to do |
| `scans/p042.webp`, `p043.webp` | Pages 42 and 43 cut from chunk13.pdf page 2 | Sample only |
| `data/diary.json` | 247 blocks, 79 entries (ISO dates), 57 footnotes, 78 pages with page-to-scan index (pages 38 on), 63 People mention anchors | Stage 2, done |
| `data/intro.json`, `data/people.json` | Sam's intro; 39 People entries as html from the docx | Stage 2, done |
| `data/places.json` | 119 places with coordinates, diary spellings, precision, visited flag, 1885 notes (Sonnet subagent, checked loosely) | Stage 2, needs a spot check |
| `data/rail_waypoints.json` | 1885 station waypoints for 11 rail legs | Stage 2, interim |
| `index.html` | Home page map (stage 3): whole journey, journey list, place panels with excerpts, leg panels, zoom-in opens nearest place, feedback form. noindex until Sam approves | Stage 3, first version |
| `data/rail_traces.json` | Rail legs traced on OSM railways (incl. closed lines) via Overpass in the built-in browser; Hornby to Lincoln bridged straight; England still waypoints | Done |
| `book.html` | The journal (stage 4): page turn (StPageFlip, vendored) on wide screens with notes in the outer margins and the originals under the book; one continuous scroll under 1000px; person drawer; jump list; #p42 and #M_anchor links. Leaves follow the original book: even pages on the left | Stage 4, first version |
| `people.html` | People in the diary, from data/people.json, with an optional picture per person from `data/people_images.json` (`{ "<id>": {"src": "people/x.jpg", "alt": "...", "credit": "..."} }`, empty: Claude may not add photos of real people; Sam can) | Stage 4 |
| `print.html`, `Henry-Dods-journal-1884-1885.pdf` | Print version and the PDF made from it with headless Chrome (A4, 60 pages, notes under each page, People at the end). Remake the PDF after any change to the data | Stage 4 |
| `scans/`, `data/scans.json` | One image per diary page (81), cut from the 25 PDFs by a script on Sam's Mac (rotate, crop at gutter, contrast). Pages 5 to 37 mapped by order and checked on eight pages | Stage 4 |
| `book.html` | The journal (stage 4): page turn (StPageFlip, vendored) on wide screens with notes in the outer margins and the originals under the book; one continuous scroll under 1000px; person drawer; jump list; #p42 and #M_anchor links. Leaves follow the original book: even pages on the left | Stage 4, first version |
| `people.html` | People in the diary, from data/people.json, with an optional picture per person from `data/people_images.json` (`{ "<id>": {"src": "people/x.jpg", "alt": "...", "credit": "..."} }`, empty: Claude may not add photos of real people; Sam can) | Stage 4 |
| `print.html`, `Henry-Dods-journal-1884-1885.pdf` | Print version and the PDF made from it with headless Chrome (A4, 60 pages, notes under each page, People at the end). Remake the PDF after any change to the data | Stage 4 |
| `scans/`, `data/scans.json` | One image per diary page (81), cut from the 25 PDFs by a script on Sam's Mac (rotate, crop at gutter, contrast). Pages 5 to 37 mapped by order and checked on eight pages | Stage 4 |
| `data/route.geojson` | 40 legs: mode, confidence (described/reconstructed), vessel, pages, note, geometry. Longitudes run on past 180 for the homeward voyage so the loop draws unbroken | Stage 2, done except rail refinement |
| `data/excerpts.json` | 91 excerpts for 33 stops, up to about 100 words, built from `tools/excerpts_src.py` by `tools/build_excerpts.py` (each checked against diary.json) | Stage 2, for Sam to review |
| `data/figures.json`, `figures.csv` | 84 then-and-now figures, quotes verified against diary.json | Stage 2/5, 1885 side only |
| `tools/` | `parse_diary.py`, `build_legs.py`, `make_glyphs.mjs` | |

Rebuild data (in an environment with pandoc 3, searoute, shapely):

```
python3 tools/parse_diary.py "Dods full diary with people.docx" data data/people_source.json "website handover/data/page_images.md"
python3 tools/build_legs.py data/route.geojson data/places.json data/rail_waypoints.json land50.geojson
```

## Checking routes against the real coastline

Natural Earth (used in `build_legs.py`) is too coarse for harbours. Sea, lake and boat legs were checked against the OpenFreeMap water polygons in the built-in browser on the live map page: `map.queryRenderedFeatures` on the `water` layer at densified route points, after `map.jumpTo` and `map.redraw()`. The pane is usually hidden, so timers are throttled: wait with a MessageChannel loop, not setTimeout. Fixed on 5 December 2026: Auckland approach (now the Rangitoto Channel, not over Rangitoto), Great Mercury Island (landing at Huruhi Harbour; Peach Tree Grove behind Peachgrove Bay at the south end, from a comment on the transcription), Mercury Bay, Lake Wakatipu, Lake Tarawera, Wellington, Lyttelton and Otago harbours, Cook Strait (east of Arapawa Island).

## Sam's intro on the site

`js/pages.js introHtml()` leaves out two paragraphs of Sam's intro that belong to the Word file: the note about adding Word comments and the contact line with his phone number and email addresses (the site has the feedback form instead). Everything else is his text unchanged.

## Sam's intro on the site

`js/pages.js introHtml()` leaves out two paragraphs of Sam's intro that belong to the Word file: the note about adding Word comments and the contact line with his phone number and email addresses (the site has the feedback form instead). Everything else is his text unchanged.

## Assumptions made (tell Sam)

1. Font: Source Serif 4. Newsreader and Libre Caslon Text lack true small caps and old-style figures.
2. Hobart entry is undated: given 10 to 16 January 1885. The Oamaru fragment after the missing pages: 12 to 14 February 1885.
3. Outward voyage drawn via the Cape of Good Hope (reconstructed, dashed). The diary ends among the Canaries on 17 May; Canaries to Plymouth is dashed.
4. Kingston back to Dunedin (missing pages 40 and 41) drawn via Lumsden and Gore, dashed.
5. Mercury Bay = the Whitianga timber settlement; "Mercury Island" = Great Mercury Island (Ahuahu).
6. The unisam unicorn appears only small in the footer, not in the masthead.
7. Comparability words: data says good / rough / poor; the site shows Close / Rough / Loose.

## Next steps

1. Stage 1 look: Sam has seen the samples and moved on; the sample folder was removed once the real pages existed. Pages need http (GitHub Pages or `python3 -m http.server`); file:// will not load the data.
2. **Check the basemap in a real browser.** The OpenFreeMap tiles and AWS terrain could not be reached from Claude's sandbox, so the map sample has only been seen with the route and labels, not the land, water and hillshade. Check the colours, that roads and railways are gone, and that the hillshade is faint enough.
3. Stage 2 leftovers: spot-check places.json; scan index for pages 5 to 37 (chunk1 to chunk12). Overpass works from the built-in browser (overpass-api.de or maps.mail.ru), not from the sandbox shell; move results out by printing them and checking a hash in both places.
4. Stage 3 map: first version live at /dods/. Still to do: phone check, label crowding where stops cluster, link the book once it exists.
5. Stage 4 book: StPageFlip, all scans cut and rotated (script from the p42/43 work), PDF of the transcription, People page, feedback form (app `dods`, POST to /feedback/api/report).
6. Stage 5 then and now: modern figures and sources for each of the 84 rows (butter is done as the example: Stats NZ June 2026, $8.29 per 500 g).
7. When committing: add an entry for this project in `tracker/projects.md` (on Sam's Linux machine) and run `tracker/publish.py`.
