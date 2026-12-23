# fmwtext: FMW reading homework

Live at unisam.nz/fmwtext. 37 homework readings for Grade 9 Foundations of the Modern World (2027-28), with textbook text on the left and questions on the right. Students write in notebooks, so nothing they do is stored; only text settings are kept, in their own browser.

## Do not edit index.html or img/ by hand
They are built from a master workbook kept outside this repo, and the next build would undo the change. To update after a new build:

    python3 fmwtext/update.py PATH_TO_STUDENT_SITE

It copies the page and pictures, removes pictures no longer used, adds the noindex tag, and stops if a picture, credit or licence note is missing. Then commit `fmwtext/` with the tracker entry. The live site changes when that reaches `main`.

## Rules
- **Noindex, and not linked from any index**, until Sam says otherwise.
- **Never commit teacher notes, the workbook or the textbook error log.** This folder is public.
- **Do not change textbook wording**, even to fix an error.
- Each reading has its own address, such as `/fmwtext/#ww1-2`.
- Look: Option C (Handout) in `AESTHETIC.md`. No site logo and no "made by" notes on the page.

## Licences
- Readings: CC BY-NC-SA 4.0, from *Modern World History: New Perspectives* (LibreTexts) and *World History, Volume 2* (OpenStax). Keep the source and licence note under every reading. Non-commercial use only: no adverts or charging.
- Pictures: each has its own credit in its caption.
- Map borders: Historical Basemaps by A. Ourednik, GPL-3.0, credited under each map.
- Fonts: TeX Gyre Adventor and OpenDyslexic. Licences are in `fonts/`. The page carries its own copies of the fonts; the files in `fonts/` are for reusing the look elsewhere.
