# ww1, FMW Grade 9 World War One: Class 4 organiser

Single HTML page at unisam.nz/ww1. Students never type into it: Part 1 has a Copy button for a note-taking table (year strip plus one row per group), and Part 2 lets them pick a group of people (Path A) or a battle or turning point (Path B) and copy a question table plus "Where to look" suggestions (Britannica and Gale search terms, YouTube search terms and channels) into their own Google Doc.

- Option B look (see AESTHETIC.md). All content is in the `data` object in the script; Part 1 groups are in the `groups` array.
- Questions come from the Class 4 slides (FMW WW1 26 SG). Search terms are suggestions, not exact article titles.
- Copy uses the Clipboard API with HTML and plain text, falling back to selection copy. Table borders are inline styles so they survive pasting into Google Docs.
- Not linked from any index yet.
