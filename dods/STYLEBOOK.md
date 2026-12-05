# Survey office: style book for the Henry Dods diary site

The house style for unisam.nz/dods. It is separate from the site-wide `AESTHETIC.md` and overrides it inside `dods/`. Every page in this folder should be checkable against this file.

Status: draft for Sam's approval (stage 1, December 2026). The pages built from it are `index.html` (map), `book.html`, `people.html` and `ledger.html`.

## 1. The idea in one paragraph

The site should feel like a well-kept public record of the 1880s seen through a clean modern window: the plain authority of a Lands and Survey plan, a Government Printer report and a merchant's ledger, with none of their dust. Cool paper, dark brown-black ink, one red for the things a surveyor would mark in red (the route, the dates, the links), hairline rules where other sites use boxes. The diary is the main thing on every page; the design stays quiet so Dods's words carry it.

What it is not: not a heritage theme (no parchment, sepia, torn edges, stains, script fonts, wax seals, compass roses), and not a startup page (no hero headline with tagline, no cards with soft shadows, no pill buttons or tags, no gradients, no icon rows or emoji, no scroll-triggered animation, no sans-serif UI font next to a display serif, no cream-and-terracotta palette).

## 2. Sources of the look

1. Lands and Survey Department plans of the 1880s: fine black linework, red for roads and boundaries being described, water in a thin blue-grey, names in a hierarchy of capitals, small capitals and italics (italic for water features).
2. Government Printer reports (AJHR): one serif face in many sizes, small capitals for headings, generous margins, ruled tables with right-aligned figures.
3. Merchants' ledgers: double hairlines at the top of a column, single hairlines between entries, money set in columns of pounds, shillings and pence.

## 3. Colour

All colours are CSS custom properties in `css/survey.css`. Nothing else is used: no gradients, no shadows, no transparency effects except the map's water tint and hillshade.

| Token | Hex | Use | Contrast on paper |
|---|---|---|---|
| `--paper` | `#F4F3EF` | Page background, map land | |
| `--paper-2` | `#ECEAE4` | Quiet fill: scan backgrounds, the current row in a list, hover on a ledger row | |
| `--ink` | `#2A2622` | All body text, Dods's words | 13.5 : 1 |
| `--ink-2` | `#5C554E` | Editorial matter: margin dates, page numbers, sidenotes, captions, Sam's headings | 6.6 : 1 |
| `--ink-3` | `#6B645C` | Uncertain readings `[word?]`, `[illegible]`, words Dods struck out | 5.3 : 1 |
| `--rule` | `#C9C5BC` | Hairline rules (1px) | graphic only |
| `--red` | `#A3412F` | Survey red: the route, links, dates in headings, the current position | 5.6 : 1 |
| `--red-deep` | `#8B3626` | Red on hover and when pressed | 7.1 : 1 |
| `--sea` | `#8A9BA3` | Water edges, sea routes drawn in the margin diagrams | graphic only |
| `--sea-fill` | `#DDE3E5` | Map water fill | graphic only |
| `--sea-ink` | `#566A75` | Water names on the map | 5.1 : 1 |

Red is rationed. In running text it appears only on links (including People names) and nowhere else. If a page looks red, something is wrong.

## 4. Type

One family throughout: **Source Serif 4** (Adobe, SIL Open Font License), self-hosted from `fonts/`, variable in weight and optical size. It is a transitional serif in the Fournier and Scotch tradition, it has true small capitals (`smcp`, `c2sc`) and old-style figures (`onum`), and it reads well on screens. Newsreader and Libre Caslon Text were tested and rejected because neither has real small capitals or old-style figures. There is no second font: navigation, buttons, map labels and form fields are all Source Serif 4.

Base settings: `font-optical-sizing: auto` (the font picks its caption, text, subhead or display cut from the size), `font-variant-numeric: oldstyle-nums proportional-nums` in text, `font-kerning: normal`, hanging punctuation where supported.

| Role | Size (desktop / phone) | Weight | Setting |
|---|---|---|---|
| Body (diary text) | 19px / 17px | 400 | line-height 1.55, measure 60 to 68 characters |
| Sam's headings `[Wellington]` | 15px | 500 | small capitals, letter-spacing 0.06em, `--ink-2`, brackets kept |
| Page title | 34px / 28px | 400 | display optical size, sentence case, no tagline under it |
| Section label | 13px | 500 | all small capitals (`c2sc smcp`), letter-spacing 0.08em |
| Margin date | 14px | 500 | small capitals, `--red`, old-style figures |
| Margin page number | 13px | 400 | `--ink-2`, old-style figures, "p. 12" |
| Sidenote | 14px | 400 | line-height 1.45, `--ink-2`; note type ("Transcription note") in small capitals |
| Ledger figures | 17px | 400 | `font-variant-numeric: oldstyle-nums tabular-nums`, right-aligned |
| Map place label | 12 to 15px | 400 / 500 | towns roman; regions in spaced small capitals; water in italic `--sea-ink` |

Italic is for water names, the titles of books and ships (*Ionic*, *Tainui*), and Sam's or Claude's notes when quoted inside other text. Bold is not used except for a figure the reader must not miss in the ledger, and even there sparingly.

## 5. How the transcription conventions are shown

The words on screen must be character-for-character the master transcription. These are display treatments only; the characters themselves (brackets, question marks, `[sic]`) stay in the text.

| In the transcription | On the site |
|---|---|
| `[word?]` best guess | The whole bracketed group in `--ink-3`. Hover or focus shows "Best guess at a hard-to-read word" |
| `[illegible]` | Brackets and word in `--ink-3`, italic |
| `~~struck~~` (crossed out by Dods) | `<s>` in `--ink-3` with a 1px line in `--ink-3`; screen readers hear "crossed out:" before it |
| `[P. 12]` page break | Removed from the line and replaced by a thin vertical hairline (`¦` drawn as a 1px rule, 0.9em high) at the exact point; "p. 12" set in the left margin level with it. In the book view a page break is also where the spread turns |
| `[sic]` | Kept, `--ink-3`, italic |
| `[Place names]` Sam's headings | Small capitals, `--ink-2`, brackets kept, with a hairline above |
| Dates written by Dods ("21st Jany.") | Kept in the text exactly as written, in roman. The normalised date (21 January 1885) goes in the left margin in red small capitals |
| Footnotes | Sidenotes in the right margin on wide screens, level with their marker; tap-to-open notes on phones. Markers are superior old-style figures in `--red` |
| People links | First mention of each person is a link (`--red`, no underline until hover). It opens that person's entry |
| Dods's sketches (`[small sketch of the peak drawn here]`) | Kept as written, `--ink-3` italic |

Every page that shows People entries carries this note in full, in the sidenote style: "These entries were researched in 2026 by Claude (Anthropic's AI) and have not yet been reviewed, so some identifications may be wrong." Labels Confirmed, Probable, Possible and Not identified are set in small capitals in `--ink-2`, never as coloured tags.

## 6. Layout

A page is one wide text column with a margin on each side, like a printed report.

```
| left margin  |        text column        |   right margin   |
|  11rem       |  34 to 38rem (~65 chars)  |   15rem          |
| dates, p. 12 |  Dods's words             |   sidenotes      |
```

1. Desktop (1100px and wider): three columns as above, centred, with at least 3rem of paper on either side.
2. Tablet (720 to 1099px): left margin narrows to 6rem; sidenotes become tap-to-open notes under the paragraph.
3. Phone (under 720px): single column, 1.25rem side padding. Margin dates sit above their entry as a small-capital line; page numbers sit inline as "p. 12" in `--ink-2`.

Furniture:

1. **Masthead line**, not a banner: one row with "Henry Dods · Journal of a visit to New Zealand, 1884 to 1885" in small capitals on the left and the navigation on the right (Map, Book, Then and now, People, About), all 14px small capitals. A single hairline below. No logo in the masthead; the unisam.nz unicorn appears small (24px) in the footer beside "unisam.nz".
2. **Rules**: 1px `--rule` hairlines separate sections. A double hairline (two 1px lines 2px apart) marks the top of a ledger or table. No boxes around text, no rounded corners anywhere, no shadows.
3. **Buttons**: text in small capitals with a 1px `--ink` underline offset 3px. A button that needs more presence (e.g. "Show the original for this page") gets a square-cornered 1px `--ink-2` rule round it, padding 0.35em 0.8em, transparent fill. Hover: text and rule turn `--red`. Never filled, never pill-shaped.
4. **Links** in text: `--red`, no underline; underline (1px, offset 2px) on hover and focus.
5. **Focus**: 2px solid `--red` outline, offset 3px, square.
6. **Feedback**: a plain text link in the footer of every page, "Suggest a correction or ask for something to be removed", opening a short form that posts to the shared unisam.nz feedback inbox (app name `dods`).

## 7. The map

1. Basemap: plain modern vector map (OpenFreeMap tiles, MapLibre GL), restyled into this palette: land `--paper`, water `--sea-fill` with a `--sea` coastline, lakes and rivers the same, terrain as a very faint ink hillshade (opacity about 0.12). Roads, railways, buildings, boundaries other than national ones, and points of interest are removed (decision 5).
2. Map names are drawn in Source Serif 4 (glyphs generated into `glyphs/`), never the basemap's own sans font. Towns roman in `--ink-2`; regions and countries in spaced small capitals; seas, lakes and rivers in italic `--sea-ink`.
3. The route is the only strong line on the map: `--red`, 2px. Known routes are solid; reconstructed routes are dashed (6px dash, 4px gap) at the same weight, not faded, so the dash alone carries the meaning and it survives colour-blindness. Sea legs run along shipping lanes and never cross land.
4. Stops are small open circles (7px, 1.5px `--red` ring, `--paper` fill); the selected stop is filled `--red`. Labels for stops are in `--ink`, 13px.
5. The reading panel slides in once from the right (200ms, ease-out) and then stays; it is a plain paper column with a hairline on its left edge, not a floating card. It shows the place, the dates in red small capitals, one or more excerpts in diary type with their page numbers, and "Read more in the book" as a text link.
6. A small key sits bottom-left in sidenote type: solid line "route as described", dashed line "route reconstructed", circle "stop".

## 8. The book

1. Wide screens: a two-page spread that turns (StPageFlip), set on a `--paper-2` desk so the leaves read as pages, each diary page on its own leaf so the spread mirrors the original journal. Pages are `--paper` with a 1px `--rule` gutter line; no drawn page curl, no shadows beyond what the page-turn library needs during the turn, and that kept faint.
2. Sidenotes sit in the outer margins: notes to the left-hand page in the left margin, to the right-hand page in the right margin.
3. Running head on each leaf: the date range in red small capitals left, "p. 12" right, in `--ink-2`.
4. Under each leaf, "Show the original for this page" opens the scan beneath the text (hidden by default, decision 8), with a plain caption naming the scan file and page.
5. Phones: the same text as one continuous scroll with dates and page numbers inline (section 6).
6. "Download the transcription (PDF)" is a text link in the book's header line.

## 9. Then and now

1. Each figure is a ledger card: the diary line quoted at the top in diary type with its date and page in the margin; below it a double hairline, then two ruled columns, **1885** on the left and **Today** on the right, figures right-aligned in old-style tabular numerals, pounds-shillings-pence kept as Dods wrote them with the decimal conversion underneath in `--ink-2`.
2. A margin note in sidenote type says how far the comparison holds, with a word for it in small capitals: Close, Rough or Loose (the `comparable` field in `data/figures.json`: good, rough, poor).
3. Sources for the modern figure sit under the card in sidenote type.
4. The dataset download is a text link: "Download all figures (CSV)".

## 10. Motion

Only three things move: a link's underline appears on hover; the map's reading panel slides in once; the book's page turns. Map pans and zooms use MapLibre's default easing, shortened to 600ms. Everything respects `prefers-reduced-motion` (panel appears without sliding, page turn becomes a cut).

## 11. Words on the site

1. British and New Zealand spelling. Never an em dash anywhere on the site; spaced en dashes are also avoided in prose (use a comma, colon or full stop). Number ranges are written "1884 to 1885" in prose and "1884-85" in tight labels.
2. Dods's words are never changed, tidied or modernised. Sam's wording is not changed unless the meaning needs it.
3. Page furniture is plain and specific: "Read more in the book", "Show the original for this page", "Download all figures (CSV)". No marketing voice, no exclamation marks.
4. Dates in editorial text are written "21 January 1885".

## 12. Accessibility

1. Body text contrast at least 13 : 1; every text colour in the table above is at least 4.5 : 1 on `--paper`.
2. Uncertain and struck words are distinguished by more than colour (brackets, italic, the strike line) and have screen-reader text.
3. The map has a text alternative: the list of stops in order, each linking to its excerpt, available from a "List of places" link and to keyboard users first.
4. All interactive elements reachable by keyboard; focus always visible (section 6).
5. Respect `prefers-reduced-motion`; no autoplay of anything.

## 13. Implementation notes

1. Tokens and base type: `css/survey.css`. Pages link it and add only page-specific rules.
2. Fonts: `fonts/SourceSerif4-Roman.woff2` and `fonts/SourceSerif4-Italic.woff2` (variable, subset to Latin with all OpenType features kept). Licence in `fonts/LICENSE-SourceSerif4.md`.
3. Map glyphs: `glyphs/<fontstack>/<range>.pbf`, generated from the same font by `tools/make_glyphs.mjs`.
4. Third-party code is vendored into `vendor/` (MapLibre GL JS, later StPageFlip) so the site does not depend on a CDN.
