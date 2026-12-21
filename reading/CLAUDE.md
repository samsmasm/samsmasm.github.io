# reading/, the Reading tab for /econ and /bm (and the Then and Now page for FMW)

Added 2026-12-20; map added 2026-12-21 (Sam's design). Two views of the same articles:

- **Map**: each unit is a horizontal line with a dot per topic (FMW is one long timeline with unit names). Each article appears once, as a circle with its year, placed between the lines it connects to and joined to each of its topics. The order of the unit lines is chosen (all orders tried) to make the total connection length as short as possible, and gaps grow to fit their articles. Tapping a dot filters to that topic; tapping a circle lights its links and its card.
- **List**: each article once (never repeated per topic): one sentence, year, "Read at example.com", and its topics as tag buttons that filter. A menu filters too; `?topic=3.2` in the address opens one topic.

Nothing else from the vault is shown.

## Pieces

- `reading.js`: the shared display (builds the page from `econ/reading.json` or `bm/reading.json`, injects its own css, text only, no innerHTML). Each portal's `index.html` has `<section id="reading">` with `<div class="rd" data-src="/econ/reading.json" data-accent="#145c34">` and loads this script. The Reading link is in each portal's bar (`index.html`, `view.html` and `build.py` TABS).
- `thenandnow/` uses the same script for FMW, with `data-label="Unit"` (the menu label; default Topic). Read its CLAUDE.md.
- `econ/reading.json`, `bm/reading.json`, `thenandnow/reading.json`: **generated, never hand-edited.** Shape: `{course, checked, topics: [{code, name, unit}], items: [{s: sentence, y: year, u: url, t: [topic codes]}]}`. `topics` lists every topic of the course in syllabus order, with `n` = number of items (empty ones show as hollow dots on the map).
- The data comes from the private vault repo `samsmasm/notes`. Its Action "Publish portal reading lists" (`.github/workflows/publish-resources.yml`, scripts in `.github/scripts/`) reads notes in `Resources/` that say `publish: true` and commits the two JSON files here using the repository secret `SITE_PUSH_TOKEN` (fine-grained token, Contents read and write on this repo only).
- Its Action "Link check" runs on 1 Jan, Apr, Jul and Oct: it checks every published link, hides ones that are clearly gone (404 or 410, or the web address no longer exists, on two tries), keeps unsure ones (sites that block automated checks), and writes a report note into the vault. "Links last checked" shows under the list.

## Rules

- Only `blurb`, `year`, `url`, `classes` and `syllabus` ever leave the vault. Private notes, summaries and "why it's useful" text never do.
- A note appears on a portal only if its classes include that course and its `syllabus` has at least one code for it (`ECON 3.2`, `BM 4.5`, `BM toolkit`). It appears once, linked to each of its topics.
- No Exhibit A link and no concept or definition links (Sam's choice).
- To change what is shown, change the notes in the vault, not these files. To change the layout, edit `reading.js`.
- **Cloudflare caches `reading.js`.** The three pages load it as `/reading/reading.js?v=YYYYMMDDNN`. After any change to `reading.js`, bump that number in `econ/index.html`, `bm/index.html` and `thenandnow/index.html`, or visitors keep the old script for hours.
