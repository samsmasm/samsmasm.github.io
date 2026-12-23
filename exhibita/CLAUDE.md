# exhibita: Exhibit A (unisam.nz/exhibita)

Real-world examples for IB Economics Paper 1 part (b). Students tick off examples and topic coverage fills in. Static, no build step.

Status (2026-12-21): launched with Sam's approval. Indexed, and linked from the homepage Economics menu and panel, /find and /econ (the /econ copy stays noindex as a duplicate). All 17 cases are sourced and verified (14 original plus 3 gap fillers: fishing quotas, the Fed after 2008, NZ supermarkets) (India 1991 was the pilot; anchors have about 6 resources, supporting cases 3). Anchors have overviews; supporting cases do not yet. The LLM fact-check run is done (Gemini, then two Claude passes, 2026-12-20) and all approved fixes are applied; new figures are FACTCHECK.md #154 to #156.

## Files

- `js/data.js`: single source of truth (topics, examples, practice questions)
- `js/app.js`: views and progress (browser localStorage only, key `exhibita.v1`)
- `js/diagrams.js`: the exam diagrams (SVG). New files must be `git add`ed before `econ/build.py`, which only copies tracked files
- `js/embed.js`: turns resource links into click to load players or link cards
- `FACTCHECK.md`: log of every sourced claim, for Sam to check with other LLMs in one run at the end

`/exhibitb` (a trial of the Handout look) also loads `data.js`, `embed.js`, `diagrams.js` and `images/`, so check it after changing their structure.

## Adding resources

Put `{ type, title, url, note }` in an example's `resources` array. type is video, article, data, audio or slides.

- Aim for a varied set, roughly 3 to 5 for an anchor (a guide, not a rule) and 1 or 2 for a supporting case: short videos (2 to 10 min, popular channels welcome), a readable article, an official data page
- Include at least one resource that argues the limit or the other side, so students have evaluation material
- note: "Publisher, length. What it is for", e.g. "CNBC International, 3 min. Start here: ..."
- Check a YouTube video allows embedding before adding it: `https://www.youtube.com/oembed?url=<watch url>&format=json` returns JSON if it does and 401 if not
- India 1991 is the worked example to copy

## Content rules

- Every figure needs a source before `verified` can be true: `{ t, src, url }`, where src is a short citation ("World Bank, GDP growth (annual %)") and url links to it. Prefer official sources (central banks, World Bank, IMF, government). Figures on unverified cases were written from general knowledge and are unchecked
- Cite the primary source where one exists (RBI, government, World Bank), not a secondary report of it. Name the series and its basis (PPP year, income concept), and record how any figure you calculate was worked out in a comment next to it
- When a case is sourced, add each figure (same wording as data.js, with its source and link) and the video lengths to `FACTCHECK.md`, numbered on from the last entry
- Correlation is not cause: word figures so they do not claim a policy caused a trend unless the source says so
- Fix a figure to what the source says, even if it weakens the case (India's growth was already about 5.7% in the 1980s, and inequality was rising before 1991)
- Short plain student-facing bullets, no em or en dashes
- Practice questions are IB style, never pasted IB paper text

## New case page (from 2026-12-22)

A case with a `know` block gets the new layout (`viewCase` in app.js): Know this, Check yourself, A fuller overview (folded; `overview.text`, or `what` if there is no overview), Use it, Go deeper. The `further` line sits in Go deeper with the resources, so it does not give away the "What is missing?" task. Cases without one keep the old page. Done so far: all six anchors (India, Singapore, Bangladesh, Japan, UK/US, Botswana and Nigeria), South Korea and fisheries-quotas. The other 9 supporting cases wait for Sam's comics (prompts are in the project files, `exhibita/gemini-comic-prompts.md`; Sam's Gemini limit ran out). The start page, progress stages and week-later rechecks come after that.

- Visuals replace text here, they do not add to it (Sam, 2026-12-22: "it's just a wall of text")
- `know`: `flow` (three or four boxes, heading plus a few words; `compare: true` when the last two are alternatives), `claims` (three figures, see below), `best` (one or two topic ids), `time`, and for supporting cases `start` (index of the one resource shown open)
- `comic` replaces `flow` when there is a comic strip: `[image, alt text, caption]` per panel. Sam makes the strip in Gemini as one image (no text in it); cut it into panels in `images/` named `<case id>-1.webp` and so on, about 300px wide; add or raise `?v=` when replacing one. Captions are page text, checked against the sourced facts
- Each claim: `t` is the full sentence "figure, so meaning" used by the check; `label`, `num`, `of`, `so` and one graphic draw its card: `bars` (label, value, text, with `max`; 100 shows a share of a whole), `squares` [filled, total] or `people` [filled, total]. Bar lengths use the exact sourced values
- `diagram` and `caption` name an exam diagram in `js/diagrams.js` (lras, tariff, fishing, minwage, exports, ppc, oil, recgap, forex, housing, adleft, costpush, fdi, infant; lras and tariff carry India labels). These are models, not drawn to data
- Braces in a claim, as in `about {3 weeks}`, mark what the recall check hides and asks for
- Claims are rounded for learning and must match a sourced figure in `data`. Log them at the end of `FACTCHECK.md`
- `use` (anchors): `question` (a practice question id), `para` (labelled Point, Case, Theory, Link), `missing` (points at the evaluation without giving it away), `own` (`question`, `prompt`, `hint`). The student's writing is saved in localStorage under `w`
- After changing js or css, change the `?v=` date in `index.html`, because files are cached for hours

## Overviews

Each anchor has `overview: { text: [one or two paragraphs], further: "..." }`, shown as "The short version" at the top of the case page.

- Deliberately middle band: enough for an okay mark, not a great one. Say what happened and give the core economic idea, in plain words
- No evaluation and no specific data (years and named policies are fine). The figures, the evaluation and the counter-arguments are what students must get from the resources
- `further` says what a top-band answer would add (data, evaluation, the other side) and names the resource to start with, by publisher, as it appears in the resources list
- Only write one after the case is sourced, keep every claim consistent with its sourced data, and add its factual claims to `FACTCHECK.md`
- Short sentences, UK spelling, no em or en dashes

## To do (plan agreed with Sam 2026-12-17)

Work case by case: one round of research sources the figures and finds the resources.

1. Pilot India 1991 end to end. Done
2. Sam reviews the pilot. Done: sources and the 15 min video approved
3. Source the other five anchors the same way. Done 2026-12-17, awaiting Sam's review
4. Write a short `overview` for each anchor (rules above). Done 2026-12-17 for all six, awaiting Sam's review
5. Source the 8 supporting cases (lighter resource lists). Done 2026-12-17, awaiting Sam's review
6. Fill gaps. Done 2026-12-17: fisheries-quotas (common access resources), fed-2008-qe (monetary policy success), nz-supermarkets (HL market power). Every topic now has a case
7. Housekeeping: data.js says 22 topics but there are 20; keep this status line current
8. Fact-check run of FACTCHECK.md. Done 2026-12-20/21: Gemini's run, Claude's counter-check and second pass (kept outside the repo), 12 second-pass fixes and the 8 must-fix items applied. Light live test 2026-12-21: every link checked by script (one dead SkillsFuture link replaced), all 36 YouTube videos embeddable, live pages show the fixes, a sample embed plays
9. Rechecks due: Bangladesh wage (#42, #154) when the final gazette is out; Turkey (#109) after the CBRT meeting on 21 January 2027; Google appeal (#101) after the argument on 28 January 2027; NZ supermarkets once a government forms and the Commission reconsiders the Foodstuffs merger
10. Launch. Done 2026-12-21 on Sam's go-ahead: noindex removed, footer no longer says draft, linked from the homepage Economics menu and panel and /find (it was already on /econ)
11. New case page. Live 2026-12-22 on 8 of 17 cases, awaiting Sam's review; 9 supporting cases to go

Test embedded players on the live site once resources go live (Error 153 means the page sent no referrer).
