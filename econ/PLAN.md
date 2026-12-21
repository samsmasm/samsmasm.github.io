# Economics portal, `/econ`: plan

Started 2026-12-10. One portal for IB Economics students, built the same way as `/bm`. Organised by what the student is doing, not by syllabus. An experiment: noindex, not linked from the homepage. Originals are never edited; `/econ` holds generated copies.

## Structure

| Tab | Contents |
|---|---|
| Home | Search, six "What do you need right now?" tiles, three review questions beside "Got ten minutes?" (Grill, Birds of a Feather, Definition Drill, EconNews) |
| Learn | IBEcon notes, Inequality and tax simulation, Central Bank Simulator |
| Remember | IB1 revision (temporary), Definition Drill, Birds of a Feather |
| Practise and write | Grill, ShiftWork, Samples (model answers), IB1 practice questions |
| IA | Goes straight to Econia (no tab page, since it holds one thing). `/econ/#ia` redirects there |
| Reading | Articles and other reading by syllabus topic (one sentence, year, link), filtered by a topic menu. Fed from the Obsidian vault, see below |
| Real world | EconNews, Has it popped? (AI bubble), Talkonomics quiz, Exhibit A, Real Economics (academic articles), Who's Feeling It? (NZ inflation). Was "Explore" until 2026-12-13; `/econ/#explore` still lands here |

## What is in and out

In: ibecon, econia, graphs, grill, definitions (Economics only), birds, samples, exhibita, realecon, econrevision, ibeconinequality, inflation, printergoesbrrr, econnews, quiz, hasitpopped.

Out:

- supplyanddemand: an early prototype, mouse only, no phone layout; ShiftWork and Grill cover it.
- `ibecon/today/`: unlisted class board.
- IB and student PDFs in Econia: the portal links to the originals instead of making a second copy.
- Anything private or personal (see the root CLAUDE.md).

## Decisions

- exhibita and realecon added 2026-12-13 at Sam's request. The copies are rebuilt from the originals, so their content grows with them. Exhibit A launched 2026-12-21 (original indexed and linked from the homepage); realecon is still a draft (unlinked, noindex).

- Review questions: qreview is Business Management only, so the home page asks for definitions from the Definition Drill bank (`definitions/data/economics.json`), with the answer behind a click. Terms still tagged "subject to review" are left out.
- Look: sophisticated (navy bar, paper, Fraunces, Atkinson Hyperlegible), Economics green `#145c34` as accent. Grill (barbecue look), ShiftWork (an app toolbar) and the Central Bank Simulator (dark game screen) keep their own looks and get only the bar.
- Same domain, so copies share saved browser progress and live databases with the originals. Playing or testing in `/econ` is real data.
- Changing content is never copied: EconNews pages are read from `/econnews/` (only the front page and archive are copied), and the quiz and Has it popped? (data updated every weekday) are shown from `/quiz/` and `/hasitpopped/` under the bar through `view.html`.
- Samples keeps its "Not checked by Sam" boxes.
- econrevision is temporary. When it is retired, remove it from `build.py`, `build_search.py` and `index.html`.

## Building

Run after changing an original or any css here:

```
python3 econ/build.py          # rebuilds copies and questions.js, stamps css links
python3 econ/build_search.py   # rebuilds search.js
```

**Never hand-edit the copied folders**: they are deleted and rebuilt.

- `bar.css` styles the one 44px bar, fixed on every page. A tool with its own sticky or fixed element near the top needs a 44px offset there.
- `themes/<tool>.css` gives a copy the shared look.
- Search is plain keyword matching in `index.html` over `search.js` (no AI). When a search misses, add words to `ALIASES`, `TOPIC_WORDS` or `HAND` at the top of `build_search.py`.

## Stages

- [x] 1. Shell, unlinked and noindex
- [x] 2. Copies and bar
- [x] 3. Themes
- [x] 4. Home: search, tiles, questions
- [x] 5. Link check and screen tests
- [ ] Later: link from the homepage when asked

## Checking after a rebuild

- Serve the repo with `python3 -m http.server` and look at pages at 1100px and 390px, scrolled as well as at the top.
- List elements with `position: fixed` or `sticky` and a top under 44px; offset any new one in `bar.css`.
- `graphs/test/tests.js` and `grill/test/tests.js` accept `SW_URL` / `GR_URL`, so they can be pointed at the copies. One ShiftWork check fails on the copy by design (the old-version link is changed and hidden).

## Known limits

- IBEcon has no Unit 4 notes yet, so Unit 4 searches lead to definitions and Grill.
- Some copies are wider than a phone screen, as their originals are (ShiftWork, Central Bank Simulator, a few IBEcon and Econia pages).

## Reading tab (added 2026-12-20)

The Reading tab shows `econ/reading.json` with the shared `/reading/reading.js` (read `reading/CLAUDE.md`). **Never hand-edit `reading.json`**: the vault's Action "Publish portal reading lists" writes it from notes in `~/notes/Resources/` that say `publish: true`. `build.py` does not touch it; it only adds the tab to the bar of every copy.
