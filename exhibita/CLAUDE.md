# exhibita: Exhibit A (unisam.nz/exhibita)

Real-world examples for IB Economics Paper 1 part (b). Students tick off examples and topic coverage fills in. Static, no build step.

Status (2026-12-17): provisional draft. Unlinked and noindex until Sam approves. India 1991 is the sourced pilot (verified, resources added, awaiting Sam's review); the other 13 cases are unchecked.

## Files

- `js/data.js`: single source of truth (topics, examples, practice questions)
- `js/app.js`: views and progress (browser localStorage only, key `exhibita.v1`)
- `js/embed.js`: turns resource links into click to load players or link cards
- `FACTCHECK.md`: log of every sourced claim, for Sam to check with other LLMs in one run at the end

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

## To do (plan agreed with Sam 2026-12-17)

Work case by case: one round of research sources the figures and finds the resources.

1. Pilot India 1991 end to end. Done, awaiting Sam's review
2. Sam reviews the pilot (pitch, number of resources, page). Fix the template before repeating it
3. Source the other five anchors the same way: Japan deflation, UK/US 2022 inflation, Singapore, Bangladesh garments, Botswana vs Nigeria
4. Write a short `overview` (one or two paragraphs) for each anchor, after it is sourced. Deliberately middle band: what happened and the core idea, no evaluation or specific figures. End by naming what a top-band answer would add and which resource to go to. Add the rules here before writing them
5. Source the 8 supporting cases (lighter resource lists, often 1 or 2 items)
6. Fill gaps: a case for common access resources, a success case for monetary policy against deflation or recession, maybe a second market power case
7. Housekeeping: data.js says 22 topics but there are 20; keep this status line current
8. Sam's final read, then remove noindex, link from /econ and push

Test embedded players on the live site once resources go live (Error 153 means the page sent no referrer).
