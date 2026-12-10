# exhibita: Exhibit A (unisam.nz/exhibita)

Real-world examples for IB Economics Paper 1 part (b). Students tick off examples and topic coverage fills in. Static, no build step.

Status (2026-12-10): provisional draft. Unlinked and noindex until Sam approves.

## Files

- `js/data.js`: single source of truth (topics, examples, practice questions)
- `js/app.js`: views and progress (browser localStorage only, key `exhibita.v1`)
- `js/embed.js`: turns resource links into click to load players or link cards

## Adding resources

Put `{ type, title, url, note }` in an example's `resources` array. type is video, article, data, audio or slides.

## Content rules

- Every figure needs a source in `src` before `verified` can be true. Current figures were written from general knowledge and are unchecked
- Short plain student-facing bullets, no em or en dashes
- Practice questions are IB style, never pasted IB paper text

## To do

- Check and source figures
- Vet and add videos and articles for the six anchor cases
- Gaps: success case for monetary policy and deflation, any case for common access resources, more HL market power
- Test embedded players on the live site
