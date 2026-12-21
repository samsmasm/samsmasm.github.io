# reading/, the Reading tab for /econ and /bm (and the Then and Now page for FMW)

Added 2026-12-20. Redesigned 2026-12-21 (Sam's brief, from a ChatGPT critique: curriculum first, each article once, connections discoverable):

- **Lanes**: each unit is a fixed lane in syllabus order (FMW is one lane of units), with its topics as named chips. A chip shows its article count; empty topics are dashed. No article cards show until a topic is chosen.
- **Choosing a topic** opens its articles as cards directly under that lane, ordered so each card sits nearest the topics it connects to. Each article appears once.
- **Lines**: curved SVG lines run from each card to every topic it covers, solid and bright to the chosen topic, dashed and muted to the others, drawn with a 0.6 s animation (none if the visitor prefers reduced motion). Clicking a muted line, a lit chip or a card's "Also connects to" tag moves to that topic. Lines are redrawn on resize.
- **Pairs ("Read together")**: a vault pair note (`type: pair`) becomes one card: a READ TOGETHER label, the pair's own sentence, the year range, then each article in reading order with its sentence, year and link. In the JSON a pair item has `p: [{s, y, u}, ...]` and `y0` (earliest year); its `u` is the first article's link.
- **Browse all** (folded, at the bottom) lists every article once with its topics as tags. `?topic=3.2` in the address opens one topic; Escape closes.

Nothing else from the vault is shown.

## Pieces

- `reading.js`: the shared display (builds the page from `econ/reading.json` or `bm/reading.json`, injects its own css, text only, no innerHTML). Each portal's `index.html` has `<section id="reading">` with `<div class="rd" data-src="/econ/reading.json" data-accent="#145c34">` and loads this script. The Reading link is in each portal's bar (`index.html`, `view.html` and `build.py` TABS).
- `thenandnow/` uses the same script for FMW, with `data-label="Unit"` (the menu label; default Topic). Read its CLAUDE.md.
- `econ/reading.json`, `bm/reading.json`, `thenandnow/reading.json`: **generated, never hand-edited.** Shape: `{course, checked, topics: [{code, name, unit, n}], items: [{s: sentence, y: year, u: url, t: [topic codes], y0?, p?}]}` (`y0` and `p` only on pairs). `topics` lists every topic of the course in syllabus order, with `n` = number of items (empty ones show as dashed chips).
- The data comes from the private vault repo `samsmasm/notes`. Its Action "Publish portal reading lists" (`.github/workflows/publish-resources.yml`, scripts in `.github/scripts/`) reads notes in `Resources/` that say `publish: true` and commits the two JSON files here using the repository secret `SITE_PUSH_TOKEN` (fine-grained token, Contents read and write on this repo only).
- Its Action "Link check" runs on 1 Jan, Apr, Jul and Oct: it checks every published link, hides ones that are clearly gone (404 or 410, or the web address no longer exists, on two tries), keeps unsure ones (sites that block automated checks), and writes a report note into the vault. "Links last checked" shows under the list.

## Rules

- Only `blurb`, `year`, `url`, `classes` and `syllabus` ever leave the vault. Private notes, summaries and "why it's useful" text never do.
- A note appears on a portal only if its classes include that course and its `syllabus` has at least one code for it (`ECON 3.2`, `BM 4.5`, `BM toolkit`). It appears once, linked to each of its topics.
- No Exhibit A link and no concept or definition links (Sam's choice).
- To change what is shown, change the notes in the vault, not these files. To change the layout, edit `reading.js`.
- **Cloudflare caches `reading.js`.** The three pages load it as `/reading/reading.js?v=YYYYMMDDNN`. After any change to `reading.js`, bump that number in `econ/index.html`, `bm/index.html` and `thenandnow/index.html`, or visitors keep the old script for hours.
