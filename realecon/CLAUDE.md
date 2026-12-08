# realecon, `/realecon`

Library of real academic economics for IB Economics students, to show them what economists actually do. Not for every topic, rarely updated, so very unlike `econnews/`. Sam's plan note: `~/notes/Projects/Academic article library.md` (keep the two in step). Status: trial prototype (2026-12-08), pushed, tested at 1280 and 390 wide. `index.html` renders three questions from `data.json`: a hub (Phillips curve), a timeline (is GDP the right target) and a seesaw (Keynesian vs new classical). 12 articles, all from the first batch in `~/notes/Projects/Academic article library candidates.md`. Unlinked and noindex until Sam approves.

## Decisions

- Prefer free PDFs we can link to directly (NBER, SSRN, author or university pages).
- Paywalled but good articles (JSTOR etc.): plain-English summary plus exact title, authors and an easy search string students paste into their own library database.
- Link check once a year so PDF links stay alive.
- Own small site for now. It will migrate into the single economics site later (like the BM one in progress), so build it with no recoding needed: keep each article as a structured data record, separate from page layout.
- At least one article per sub-topic, but two or three is fine, especially for different academic perspectives (e.g. minimum wage). Not comprehensive, especially at the start.
- Modern and seminal papers both welcome. Students are capable: no dumbing down, hard maths included.
- Start with macro, Unit 3: 3.1 and 3.2 first (Keynesian vs new classical sits in 3.2), then the rest of Unit 3.

## Record fields (draft)

Title, authors, year, free PDF link, search string, syllabus tag (ECON x.y), rating dials, landmark tag, short student summary (the question, what the economists did, what they found).

## Rating dials

No single difficulty score. Independent dials, lower is easier: maths load, theory beyond the course, data and statistics methods, reading load. Plus a separate landmark tag (foundational or seminal, through to a smaller piece of work along the way).

## Look

Read `AESTHETIC.md` first. Economics green, Option B (paper and ink) for new pages. Logo is `/geocorn.png`.

## Presentation (decided 2026-12-08)

Not a list. Each topic sits under a compelling or guiding question, and the articles answer it through the layout that suits that question best: seesaw, seesaw into a yes/no fork, hub and spokes (arrows labelled), timeline, possibly a reading ladder. One layout per question, never all together.

- Each article is a box showing the title; click to expand the summary (details/summary or small JS, must work on phones and by keyboard).
- Rating dials and the landmark tag show on each box so students can prepare and choose. No filter or slider by dial.
- Generate arrows from data: each record carries `relations` (responds to, disagrees with, updates, same method) and each question carries a `layout` type. No hand-drawn arrows.
- Seesaw tilt reflects what each side claims, not who won.
- Possible feature: hide summaries so students predict an article's argument from title, authors and year before expanding.

## Parked for later

Sign-in (later): once unisam.nz has its global Google sign-in, mark which articles each student has read, and nothing more. No comment box or notes field. Keep progress per article id so it carries over when this migrates into the single economics site.

"If you're short on time, read this part" pointers for each paper. Extra work, so not now.

## Files

- `data.json`: all content. `dialDefs`, `landmarkDefs`, `articles` (keyed by id: title, authors, year, venue, free, url, linkNote, search, syllabus, dials 1 to 5, landmark, summary) and `questions` (each with a `layout`: hub, timeline or seesaw, plus its articles and a short `rel` label for each arrow or step).
- `index.html`: Option B page, hash routed: home (toggle between "What do you care about?" themes, the default, and "By course syllabus" units; choice kept in sessionStorage), `#unit/<id>`, `#theme/<id>`, `#q/<id>`. Fetches `data.json` and draws each question with the layout it names. Hub arrows are SVG drawn from measured box positions and redrawn when a box opens or the width changes. Below 820px (900px for the timeline) layouts stack. Boxes are buttons that open in place.
- `data.json` also holds `units` (id, num, name, long, subtopics) and `themes`; each question has `syllabus` codes (it appears under every unit its codes touch) and `themes` ids.
- To add a question: add its articles to `articles` and a `questions` entry with `syllabus` and `themes`. No page code changes unless it needs a new layout.
