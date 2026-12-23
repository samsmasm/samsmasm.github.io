# exhibitb: Exhibit B (unisam.nz/exhibitb)

A trial of the Handout look (Option C in /AESTHETIC.md) on Exhibit A's cases, asked for by Sam on 2026-12-23 to compare with /exhibita. Noindex, not linked from anywhere. Do not restyle /exhibita from this until Sam decides.

- **No facts live here.** Cases, comics, diagrams and video players load from `/exhibita` (`js/data.js`, `embed.js`, `diagrams.js`, `images/`). Fix a fact there. Raise the `?v=` dates in this `index.html` too when those files change
- Key word definitions load from `/definitions/data/economics.json`. `WORDS` in `js/app.js` maps a phrase to its term; the first use in each part of the page is marked
- Fonts load from `/fmwtext/fonts/`
- `READY` in `js/app.js` lists the cases in the new look (India 1991, fishing quotas). The others link to Exhibit A. Only a case with a `know` block in data.js can be added
- Cases with a `use` block (anchors) get two windows from 1000px wide: case on the left, questions and writing on the right, divider can be dragged. Supporting cases, and everything on phones, are one column
- The recall check hides the figures in the case and the worked paragraph while it runs. "More data" can still be opened
- Progress, writing and text settings are saved in localStorage under `exhibitb.v1`, never `exhibita.v1`
- Colors: yellow for words that open, blue for our help (hints, paragraph labels, the change in a diagram), green for "Stop and write". Diagram colors are remapped in `css/style.css`
- After changing js or css here, change the `?v=` in `index.html`
