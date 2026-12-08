# realecon, `/realecon`

Library of real academic economics for IB Economics students, to show them what economists actually do. Not for every topic, rarely updated, so very unlike `econnews/`. Sam's plan note: `~/notes/Projects/Academic article library.md` (keep the two in step). Status: planning. Nothing searched or built yet; do not start until Sam says go.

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

## Tracker

Add a `realecon` entry (status `idea`) to `tracker/projects.md` and run `python3 tracker/publish.py`. Not done from the cloud session, because projects.md is private and the admin key is only on Sam's machine.
