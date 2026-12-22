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

## How a comment is worded (2026-12-22)

Sam's ask: comments should flow as `/reports` did, without its repeats. In `engine.js`:
- **Blending.** A list category with `blend_into` (Standout qualities into Approach in class) is said inside the opening: the approach's `short` form (or its two-approach combo without the full stop) + `blend_join` + the quality wording. A quality is said once only. Old (v2) banks keep their hand-written openings per quality as `blends` on each approach.
- **Other versions.** Choices and pairs can have `alts`, list categories `leads`. `smoothest()` picks one version per sentence so the paragraph has the fewest repeated word families, repeated phrases and neighbouring sentences starting with the same word. Nothing is random: same ticks, same comment. The usual wording wins ties. Next-steps lists with the usual "[NAME] would benefit from" lead and no `leads` use the built-in `STEP_LEADS`.
- **No "This will help him..." line.** `/reports` had one; left out on purpose (vague, and repeated "help").
- **Repeat check.** `repeatReport()` lists words two choices share that no version avoids; shown on the Banks page and in the bank editor.
- The AI prompt asks for `short`, `blend_join`, `alts` and `leads`, and has an "Avoid repeats" section.
- Shortening drops the blended quality last.

Measured on 5,000 random sets of ticks with the default set: comments with two or more repeated words went from 64% to under 1%. `engine.test.mjs` guards this, so rewording `bank.js` carelessly fails the tests.

## Two groups that swap places (2026-12-22)

Sam's ask: flip any student between leading with **effort and class disposition** (`group: 'class'`: approach, effort, qualities) and leading with **academic performance** (`group: 'academic'`: understanding, progress, skill strengths). Everything else (`'none'`: next steps, outlook) comes after both. One bank does both orders.
- `groupOf()` uses a category's own `group`, or guesses from its name (a blended category takes its host's group). Set it in "Settings and order" ("Which part of the comment is it?"). `naturalLead()` is null when a bank lacks one of the groups; then nothing is reordered and no switch shows.
- `generate(student, bank, { lead })`. In the app `leadFor()` is the student's `lead`, else the class's (`S.classes[code].lead`), else the bank's order. The switch ("Comes first") is on steps 2 and 3; the class default is on step 1. Picking the class's own setting clears the student's.
- `fixOpenings()`: when the order is not the bank's usual one, the sentence that now opens gets the name ("Maya's understanding") and the usual opening becomes "In class, she has been". For they/them it makes verbs plural, or keeps the name if it cannot do so safely.
- **Understanding + effort `pairs` across the two groups are no longer used** (they tied the groups together), except where a choice has no wording of its own (old v2 banks). They are kept in the bank, and the default set and AI prompt no longer have them.

## Changing the buttons over the years (2026-12-22)

On the Banks page: **On/Off** per choice (`option.off`; hidden in step 2 unless that student has it ticked, left out of checks and prompts through `activeBank()`), **Up/Down**, "+ Add a choice", and Delete says how many students have it ticked. **Freshen the wording** (`freshPrompt`, `freshMerge`) gives a prompt holding the current wording plus an optional note; the reply is matched by id into a copy of the bank, so buttons, settings, ticks and resting choices are kept and the old bank is untouched. Not yet tried with a real chatbot.

## Layout

The students page is fitted to Sam's 13-inch MacBook Air (screen 1470 x 956, so about 1470 x 830 in a browser window): full width, a slim one-line step header, no status bar (Save and Backup are in the menu), ticks in auto-fit columns, the comment in a 360px column on the right. `smoke.mjs` fails if any tick button or the comment box needs scrolling at 1470 x 830.

The preamble (per class, goes before every comment when copying or downloading) is edited on the class page and at the top of each class on the comments page.

## Skill categories

The bank builder adds two categories: **Skill strengths** (after Standout qualities, list mode, lead "[THEIR_CAP] strongest skills include", up to 2) and **Skills to develop** (before Next steps, list mode, lead "[NAME] is now developing", up to 2). Their comment types come from `SKILL_SETS` in `app.js`, chosen by "Skills for" in the builder and guessed from the Class box (FMW or HIST gives FMW; ECON, BUS, BM or IB gives the IB list):
- **FMW**: from Sam's FMW skills sequencing work (`/fmwskills`, `skills-overview.md` threads), plus finding evidence and citing sources.
- **IB Economics and Business Management** (one shared list): from the markbands, Sam's marking guides and his feedback themes (using data, explaining why evidence matters, conclusions with judgment).
- **General**: a short any-subject list.
Labels use US spelling, as Sam's reports do.

## Banks explorer (`step: 'banks'`, menu "Banks")

Like the old tool's Templates tab: pick a bank, then every category is a table of button label, wording, and "how it reads" for a sample student (name and he/she/they at the top). Combos and pairs (understanding x effort) are rows too. Edits save as you type (`data-xbind` paths on the bank). "Find wording" filters rows. "Settings and order" opens the older detailed editor (select, mode, drop order, lead, tail, reordering). Class cards link here with "See and edit the wording".

## One bank per class

The class page says so: each class card shows "On the default set" with a "Make a bank for this class" button (fills the builder's Class box and opens it), or "Own bank: name". The builder has one **Class** field; it goes into the skeleton's `class_codes`, so pasting the reply attaches the bank to that class automatically.

## Google (sign-in, Drive backup, Google Doc export)

**Rule from Sam (2026-12-10): data lives only in the teacher's own browser or their own Google account.** Nothing is stored on any server of Sam's: no Firebase, no Firestore, no Worker, and no record of who signed in.

- Sign-in is Google Identity Services, loaded on demand from `https://accounts.google.com/gsi/client` (`window.RCG_GIS_SRC` overrides it; the smoke test points it at `test/fake/gsi.js`). Not Firebase Auth, which would keep a list of everyone's email addresses in Sam's Firebase console.
- `CLIENT_ID` (in `app.js`, near "Google Identity Services") is the OAuth web client ID from Sam's Google Cloud project, with `https://unisam.nz` as an authorised JavaScript origin. It is public, not a secret. Empty means sign-in says "not switched on for this site yet". `window.RCG_GOOGLE_CLIENT_ID` overrides it (tests).
- Scope `https://www.googleapis.com/auth/drive.file` only: the app sees only files it created. The access token is kept in memory for 50 minutes and never saved; the signed-in email comes from Drive's `about` call and is shown, not stored.
- **Automatic Drive saving**: while signed in (token under 50 minutes old) and `S.autoDrive !== false`, every data change schedules `driveSave()` after `SYNC_MS` (8 s; tests use `window.RCG_SYNC_MS`). The panel shows "Saved to Google Drive at ...", a tick box to switch it off, and a "Sign in again" note once the sign-in times out. Banks, students, comments and preambles all travel together in that one backup file.
- Backup menu opens a panel (in `#status`): "This computer" (download or restore a file) and "Google Drive" (sign in, save, restore). Drive backup is one file, `Report comments backup.json`, tagged `appProperties.rcg2 = 'backup'`; later saves update the same file (`S.driveFileId`). Restore lists tagged files.
- Comments page: "Export to Google Doc" uploads HTML (grouped by class and block, name in bold, preamble then comment) as a Google Doc and shows a link.
- The smoke test fakes the sign-in library and Drive (Playwright route on www.googleapis.com) and checks: the token on every call, only drive.file asked for, the same Drive file updated on a second save, the Doc holding the comments, and nothing but `rcg2_state_v1` in localStorage, with no token or email in it.
- **One-off console setup by Sam (not yet done or tested against real Google):** enable the Google Drive API; set up the OAuth consent screen (External, In production) with the drive.file scope; create an OAuth client ID of type "Web application" with authorised JavaScript origin `https://unisam.nz`, and put its client ID into `CLIENT_ID`. School Google Workspace accounts may block outside apps until the school admin allows them.
- Privacy wording on the welcome page and footer says names stay in the browser unless the teacher backs up or exports to their own Drive.

## Drafts and addresses

- Typing that has not been submitted yet (the student list, the chatbot reply, a new comment type or category) is kept in `S.drafts` by element id and put back after every redraw, so switching tabs never clears it. It is dropped once used. Boxes that already save themselves are excluded (`isDraftable`). Give any new free-text box an `id` and it is covered automatically.
- Each tab has an address: `#welcome`, `#class`, `#students`, `#comments`, `#banks`. `go()` pushes history, so the browser's Back and Forward move between tabs, and opening an address goes straight to that tab.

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

- **Reordering and splitting.** The welcome page picture (`compareHTML` in `app.js`) also shows ideas moving to a different order and one idea appearing in two places. The engine keeps the bank's order. The picture is ahead of the product on that part.
- Repeat detector across a class, worst-case length per class, and the grade-scale presets from the monetisation plan.
- Importing a student's saved data from the old tool.
- A licence or free-tier cap (only matters if it is sold).

## Before committing

The site caches files for hours. When any of `styles.css`, `engine.js`, `bank.js` or `app.js` changes, change the `?v=` date on all four in `index.html`, so nobody runs a mix of old and new files.

## Testing

`reports2/test/run.sh` (add a screenshot folder as an argument to keep PNGs). Needs `playwright` resolvable, for example `NODE_PATH=$(npm root -g)`.
