# Report comments v2 (`/reports2`)

A rebuild of the report comment generator (`/reports`, which stays untouched and in use). Started 2026-12-10 from Sam's list: a get-started pitch page, a three-step flow with a colour per step, a live editable comment beside the ticks, and flexible categories per class. Neutral branding (any teacher), IB wording lives only in the banks.

**Do not edit `/reports`.** It works and Sam uses it. reports2 shares nothing with it, uses its own storage key, and can be deleted without affecting it.

## Files

| File | What it is |
|---|---|
| `index.html` | Shell only: masthead, `#app`, footer. Noindex until Sam says otherwise. |
| `styles.css` | Option B (paper and ink) from `AESTHETIC.md`. Step colours: 1 blue, 2 green, 3 brown, set by `body[data-step]`. |
| `engine.js` | Pure functions, no DOM: `generate`, `validateBank`, `normaliseBank`, `longestPossible`, `parseStudents`, `convertV2`. Test in Node. |
| `bank.js` | THE BANK SLOT. `window.RCG_BUNDLED_BANKS`. The general "Default set" in Sam's style (from his other session, 2026-12-10). Format in `BANK-SPEC.md`. Tests use `test/fixture-bank.json` (the old placeholder) for wording checks, so editing this bank does not break them; `engine.test.mjs` only checks that it is valid and keeps the ids the front page uses. |
| `app.js` | The interface: welcome, class, students, comments, bank editor. |
| `BANK-SPEC.md` | The bank format and what the real bank needs. |
| `test/` | `run.sh` runs `engine.test.mjs` then `smoke.mjs` (headless Chromium, needs Playwright). |

## How it differs from `/reports`

- Banks are lists of categories (format version 3), not a fixed grid. Teachers add, rename, reorder and delete categories per class in the app (step 1, Edit categories). A class can have its own copy of a bank.
- A new bank can start from the default set (a copy of the bundled bank) or blank, and while ticking in step 2 the teacher can write their own choice into any category ("+ Add your own choice"). It is added to the class's bank and ticked.
- Combined wording for two categories (the old tool's 16 understanding x effort sentences) is editable in the bank editor, and new pairings can be added.
- Adding students: Class and Block boxes (both optional) above a box of lines like `Sarah Smith F` (M, F or N at the end; none means they/them). Spreadsheet columns `First, Last, Class, Block, Gender` still work. "Fill with made-up students" adds 60 (`sample: true`): ENG blocks A and B, MATH C and D, SCI E and F, 10 each; adding real students removes them.
- Bank builder ("Make a comment bank with an AI chatbot", its own card on the class page; `S.builder`): the teacher ticks which categories and comment types to include, adds their own types or whole categories, sets the subject and target length, and copies a prompt containing a JSON skeleton with exactly those ids and labels and empty `text`. The chatbot fills in the wording; the pasted reply becomes a bank (assigned to the ticked classes), and its contents decide the buttons in step 2. It starts from the default set's categories. (This replaced an earlier per-class "Advanced" section that hid categories; on load every class's `hidden` list is cleared, and `classBank()` stays as a no-op filter.)
- The prompt includes the target length: a typical comment (one choice in every category, two in one) must not exceed it. `typicalLength()` in the engine measures the same thing, and the bank check screen shows it. Pasted replies can include code fences and chat text around the JSON.
- No blank banks: a new bank always starts as a copy of the default set.
- The bundled bank in `bank.js` updates in place for existing users if they have not edited it (`seedHash`).
- Old (version 2) banks load and are converted by `convertV2`. Tested in `engine.test.mjs`.
- No fixed trait list in the code: the chips on screen come from the bank assigned to the student's class.
- The engine is its own file so it can be tested without a browser (the old tool's single file broke silently once; `smoke.mjs` fails on any console error).

## Layout

The students page is fitted to Sam's 13-inch MacBook Air (screen 1470 x 956, so about 1470 x 830 in a browser window): full width, a slim one-line step header, no status bar (Save and Backup are in the menu), ticks in auto-fit columns, the comment in a 360px column on the right. `smoke.mjs` fails if any tick button or the comment box needs scrolling at 1470 x 830.

The preamble (per class, goes before every comment when copying or downloading) is edited on the class page and at the top of each class on the comments page.

## Storage

`localStorage` key `rcg2_state_v1` only (students, banks, class settings). It never touches the old tool's `rcg_*` keys. Student names never leave the browser; there is no network call apart from the Google Fonts stylesheet.

Save and Backup are also in the top menu on every page (Save confirms; Backup shows "due" when there are changes since the last backup file). Saving is two layers, also shown in a status bar under the masthead once there are students (and on the class page, for Restore, before there are any):
1. Autosave in the browser on every change ("Saved in this browser at 04:59 PM").
2. A backup file the teacher downloads, as protection against cleared browser data. The bar says "No backup file yet", "Changes since your last backup file (date)" (warning, with the Download backup button as the main button) or "Backup file is up to date (date)". "Restore from backup" loads a file and counts as backed up.

`S.dirty` is set by any data change and cleared by a backup or restore. Navigation-only saves (changing step, selecting a student) call `save(true)` so they do not mark the backup as out of date.

## Student ID

`first_last_class_block`, lowercased, spaces to underscores. Re-adding the same student keeps their ticks.

## Rules

- Writing: no em dashes anywhere (UI text, banks, docs).
- Buttons that delete use two clicks ("Click again to confirm"), never pop-up dialogs.
- Selected states always show a tick or a word, never colour alone. No pill shapes.
- When the bundled bank in `bank.js` changes, the app adds it as a new bank on next load (matched by a hash); existing students keep their old bank until reassigned in step 1.

## Not built yet

- **Blending, reordering and splitting.** The welcome page picture (`compareHTML` in `app.js`) shows choices flowing into each other, and one idea appearing in two places in the paragraph. The engine does not do that yet. Today it joins each category's sentence in the bank's fixed order; the only blending is `combos` (wording for two choices ticked together in one category) and `pairs` (one sentence covering a choice from each of two categories). Reordering a paragraph and splitting one choice across two places would need a new bank format (wording in pieces with places they can go) and a smarter composer. The picture is ahead of the product until that exists.
- Repeat detector across a class, worst-case length per class, and the grade-scale presets from the monetisation plan.
- Importing a student's saved data from the old tool.
- A licence or free-tier cap (only matters if it is sold).

## Testing

`reports2/test/run.sh` (add a screenshot folder as an argument to keep PNGs). Needs `playwright` resolvable, for example `NODE_PATH=$(npm root -g)`.
