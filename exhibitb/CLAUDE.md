# exhibitb: Exhibit B (unisam.nz/exhibitb)

Exhibit A's 17 cases in the Handout look (Option C in /AESTHETIC.md). Started 2026-12-23 as a two-case trial; Sam asked for the rest on 2026-12-24. Noindex, not linked from anywhere. Do not restyle /exhibita from this until Sam decides.

- **Facts live in Exhibit A.** Cases, comics, diagrams and video players load from `/exhibita` (`js/data.js`, `embed.js`, `diagrams.js`, `images/`). Fix a fact there. Raise the `?v=` dates in this `index.html` too when those files change
- Key word definitions load from `/definitions/data/economics.json`. `WORDS` in `js/app.js` maps a phrase to its term; the first use in each part of the page is marked
- Fonts load from `/fmwtext/fonts/`
- `js/more.js` holds the `know` block (story boxes, three rounded figures, diagram) for the nine supporting cases that have none in data.js, plus the diagrams Exhibit A lacks (monopoly, ceiling, floor, lira, adright, ustariff). Its figures are copies of sourced ones, so when a figure changes in data.js, check here too. If a case gets its own `know` in data.js, that one wins and the entry here can go
- Supporting cases use their `check.q` as the big question, labelled "Paper 1, part (b)" if it says evaluate or discuss, otherwise "Short question"
- Cases with a `use` block (anchors) get two windows from 1000px wide: case on the left, questions and writing on the right, divider can be dragged. Supporting cases, and everything on phones, are one column
- The recall check hides the figures in the case and the worked paragraph while it runs. "More data" can still be opened
- Progress, writing and text settings are saved in localStorage under `exhibitb.v1`, never `exhibita.v1`
- Colors: yellow for words that open, blue for our help (hints, paragraph labels, the change in a diagram), green for "Stop and write". Diagram colors are remapped in `css/style.css`
- After changing js or css here, change the `?v=` in `index.html`
