# fmwtext: textbook homework for FMW

**Everything in this folder is public** at unisam.nz/fmwtext, this file included, and stays in the git history. Sam knows, and on 2026-12-23 said "nothing is secret. put it all in." Before adding a planner or class document, still check it for student names, passwords and join codes.

## What it is for
Reading homework for Sam's Grade 9 history course, Foundations of the Modern World (FMW), for school year 2027-28. It replaces an out-of-print textbook with passages from two free ones. There are 37 packs, one per homework. Each has a big question, a passage, a note-taking task and a short written answer, and takes 25 to 40 minutes.

The same packs come out three ways:
1. **Website**, live at unisam.nz/fmwtext: the reading on the left, the questions on the right. Students write in notebooks. Only text settings are saved, in their own browser.
2. **Printed student book**: 151 A4 pages, Word and PDF.
3. **Separate Word files**, one per pack.

Status (2026-12-23): first full version. Sam is sharing it with colleagues and will decide on changes after that.

## STOP: nothing gets rebuilt or corrected yet
Sam, 2026-12-23: "do not make any corrections" and "Do not regenerate." Known problems wait under "For later". Do none of them until Sam says so.
The website was rebuilt on 2027-01-01 only to add the source line Sam asked for. Nothing else on it changed.

## Files
```
fmwtext/
  index.html, img/, favicon.ico, apple-touch-icon.png   the live website (built, never hand-edit)
  update.py        copies a new website build into this folder
  fonts/           web fonts, kept here for reusing the look on other pages
  planning/        Sam's 2026-27 daily and year planners, and the first sample lesson (WWI)
  homework-packs/
    Homework packs master.xlsx               the source for every pack. Edit content here
    Textbook fact check log.xlsx             possible errors, rated. Nothing in it has been acted on
    Student homework book.docx / .pdf        the printed book
    Textbook readings for all packs.docx     the passages only, no questions
    readings.json                            the same passages as data
    output/word/                             one Word file per pack
    output/All packs in one file.docx        those files joined together
    output/Teacher notes.docx                notes for teachers, pack by pack
    output/website/                          an earlier homework website, replaced by the one above
    earlier versions/, design-options/       old books, the first site design, three design trials
    system/                                  what builds everything
      build.py                 checks the workbook, builds the Word files. Also holds shared code
      build_readings.py        builds the readings file and readings.json
      build_book.py            builds the printed book
      build_student_site.py    builds the website
      make_maps.py             drew the website's maps
      design_options.py        early design trials. build_book.py still uses its drawing functions
      student_site_template.html   the website's layout, styles and code
      site_guides.json         the website's added headings, pauses, people, dates and map captions
      figures.json, figures/   45 picture entries with captions and licences. figures/ is print size, figures/color/ is larger
      textbook_index.json      section links and word counts
      textbook_pages.json      the text of the sections used
      short_links.json         short LibreTexts addresses for the QR codes
      maps/, icons/, fonts/    parts of the website
      site_template.html       layout of the earlier homework website
```
Pack codes: REV (Atlantic Revolutions), IND (Industrial Revolution), AFR and ASI (imperialism in Africa and Asia), WW1, INT (interwar), WW2, CW (Cold War), NOW (1990-2015).

**Two copies.** The work began in the shared files of Sam's "FMW Textbook" Claude project, folder `homework-packs/`, and was copied here on 2026-12-23. Other sessions may still change that copy, and Sam may edit either workbook. Before any edit, compare the two workbooks and start from the newer one. If both have changed, ask Sam.

**Not here:** the 2025-26 daily planner. Sam chose to leave it out (2026-12-23). Do not add it.

## How it is built
`Homework packs master.xlsx` is the only place to edit content. Its tabs: Packs (one row per pack), Shared wording, Rules (time limits and reading speed), Book design (every size in the printed book), Note types, Units, Replaced readings, How to use. Sam may have edited it, so read it fresh, change cells in place and never regenerate it. The Word files and the website are replaced by each build, so edits made in them are lost.

One-off changes for a single pack go in its columns "Extra note for students" and "Wording changes for this pack only" (WW2-3 is an example).

### Rebuild (only when Sam asks)
From `homework-packs/`:
```
pip install openpyxl python-docx segno pillow
python3 system/build.py --check          checks only
python3 system/build.py                  Word files and teacher notes
python3 system/build_readings.py         readings file and readings.json
python3 system/build_book.py             printed book. About 1 minute, needs LibreOffice
python3 system/build_student_site.py     website, into student-site/ (ignored by git). --out PATH for a test
```
- `build.py` stops if a link, passage, time limit or wording rule is broken. `build_book.py` stops on an empty page or too few writing lines.
- The book's font is Century Gothic. Without it, map that name to URW Gothic, which has the same letter widths, or the pages will move.
- A new textbook section must be added to both `textbook_index.json` and `textbook_pages.json`.
- If a pack's table rows change, update its pauses in `site_guides.json`, because they name the rows.
- The book tries ten settings per pack, from roomy to tight, and keeps the roomiest that uses the fewest pages.

### Republish
1. From the repo: `python3 fmwtext/update.py fmwtext/homework-packs/student-site`. It copies the page, pictures and tab icons, adds the noindex tag, and stops if a picture or licence note is missing.
2. If you worked in the project copy instead, copy the changed files here.
3. Update the "FMW textbook replacement" entry in `tracker/projects.md`, then commit. It goes live when it reaches `main`.

## Sam's standing decisions
**Content**
- Teacher notes and textbook errors stay off the student website and out of the student book, though the files here are public.
- Never change textbook wording, even to fix an error ("I trust the textbooks"). Possible errors go in the log.
- Never let students opt out of hard content. A warning is fine. "Skip this if you prefer" is not.
- Homework for most classes, not every class. None late in the inquiry units (Revolutions, Africa, Asia), when students do their own research. 1990-2015 has it only at the start.
- Make hard text easier through design, not by cutting it.
- When Sam asks for a sample, make only that one and show it before doing the rest.

**Note-taking**
- Mix note styles. Cornell only where it does not get in the way of guided notes. Each pack names its style.
- Cornell help fades: REV-3 and ASI-2 give the table; WW1-4, INT-3 and INT-4 give main ideas, with notes in the notebook; NOW-1 and NOW-2 give no ideas. The other 30 packs use guided tables.

**Look** (Option C, "Handout", in `/AESTHETIC.md`)
- It must not look made by Claude. No "made by" notes on the page.
- Yellow is a key word, blue is our help, green is stop and write.
- No black "Next" boxes. Steps have "Open all".

**Printed book**
- Black only, with pictures in colour. No Name, Class, Due line.
- About 160 copies, so every page costs: no empty pages, no small spills.
- Every prompt that asks for writing gets enough lines.

**Website**
- For laptops, with at most two clicks to a reading. Text size, spacing and a dyslexia-friendly font can be changed.
- No logins, no Schoology links, no typing answers on screen, no printables.
- Each reading opens with a short source line, "This is an excerpt from...", so students know it is authoritative. The full credit stays at the bottom. Website only (Sam, 2027-01-01). The wording is `FROM` in `build_student_site.py`.
- Tab icon: the world on its foundations, not a letter.
- Noindex, and not linked from any index, until Sam says otherwise. `robots.txt` asks search engines to stay out of `homework-packs/` and `planning/`. Sam decides when students get the link.

## Licences
- **Readings:** both books are CC BY-NC-SA 4.0. 28 packs use *Modern World History: New Perspectives* (OERI, LibreTexts). Nine use *World History, Volume 2: from 1400* (OpenStax): REV-1, INT-1, INT-3, INT-5, WW2-1, WW2-6, CW-1, NOW-1, NOW-2. Keep the source and licence note with every reading, and share our versions under the same licence. Non-commercial only: no adverts or charging.
- **OpenStax also asks for** "Access for free at..." on every printed page (it is in the footers), its approval before commercial printing, and no use of its books in generative AI without permission. Sam's position: scripts copy the passages for class use, and Claude only helps choose sections. So don't read the OpenStax passages in full unless Sam says to.
- **Pictures** have their own owners. The credit is in each caption and in `figures.json`. Figure 11.3.1 (CW-2, map of Vietnam) is left out because its licence was not confirmed.
- **Map borders:** Historical Basemaps by A. Ourednik, GPL-3.0, credited under each map.
- **Fonts:** licences are beside the font files.

## For later
Do none of this until Sam says so. Items 1 to 3 are copying mistakes on our side, in the book and on the website.
1. **WW2-1:** the last paragraph is missing (130 words, starting "Kristallnacht caused a severe deterioration"). The workbook's "Counted passage" stops at paragraph 9 and should go to 10. The students' table needs it.
2. **CW-3:** a paragraph of about 80 words is missing, starting "Figure 11.6.1 is a headshot of Fidel Castro". It was dropped as if it were a caption.
3. **CW-4:** spaces are missing in "glasnost(openness)" and "perestroika(restructuring)".
4. **OpenStax "Link to Learning" boxes:** WW2-6 keeps the sentence without its heading or link, and CW-1 drops the box. Decide whether to show them.
5. **Slips in our own material:** the 16 listed below.
6. **Fact check log:** 152 possible errors in the 28 LibreTexts passages (11 critical), each rated for importance and certainty. Sam is discussing it with colleagues. The nine OpenStax passages have not been checked.
7. **Website guides for the nine OpenStax packs** were written from headings and paragraph openings, so Sam needs to check them.
8. **Reading speed** is a guess (80 words a minute). Time a few students, then change it on the Rules tab.

### The 16 slips in our own material
Evidence and sources are on the "Our own material" tab of the fact check log. Suggested fixes, not made:

| | Pack | Where | Suggested fix |
|---|---|---|---|
| 1 | AFR-2, critical | Table rows "The Berlin Conference (1884)" and "New borders" | Together they suggest Berlin drew the borders. Say most were drawn later, in deals between two countries |
| 2 | WW2-4, critical | Table row order | Oil was cut off after Japan entered southern Indochina, not before. Order: US stops steel and aviation fuel (1940), Japan enters Indochina (1940-41), US cuts off oil (July 1941), Pearl Harbor |
| 3 | ASI-1 | "Stuck?" hint and opium row | Opium stayed illegal until 1858, so don't point to the Treaty of Nanking for it |
| 4 | CW-3 | "Stuck?" hint | Add that one American promise was kept secret at the time |
| 5 | IND-3 | Teacher notes | US share: 23.6%, not 26.6%. The book's table has the copying slip |
| 6 | IND-3 | Website timeline and heading "What was new after 1830?" | Most histories date the Second Industrial Revolution from about 1870 |
| 7 | ASI-1 | Website timeline | 1729 was China's first law against opium (smoking and selling), not an import ban |
| 8 | WW2-3 | Writing question | Use the usual version of Frankfurter's words: "I am not saying that he is lying. I only said that I cannot believe him." |
| 9 | WW1-2 | Website map caption and timeline | Austria-Hungary "formally annexed" Bosnia in 1908, after running it since 1878 |
| 10 | WW1-3 | "Stuck?" hint | China was officially neutral until 1917 |
| 11 | WW2-3 | Website map caption | "all three of the cities marked outside Germany", not four |
| 12 | AFR-1 | Words to know, "caliphate" | "a state whose ruler claims to lead the wider Muslim community" |
| 13 | INT-6 | Teacher notes | Add that Roosevelt was not really a Keynesian |
| 14 | WW2-5 | "Stuck?" hint | "look for a war inside Russia", not something in the 1920s |
| 15 | CW-1 | Table | "the western zones of Germany (1948)", because West Germany began in 1949 |
| 16 | CW-2 | Table row on Ho Chi Minh's letters | Teacher note: independence was declared in September 1945, and the known telegram is from February 1946 |
