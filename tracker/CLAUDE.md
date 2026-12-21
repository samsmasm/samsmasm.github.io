# Tracker, `/tracker`

Sam's wall of projects, in two tabs (Work: Econ, BM, FMW and other teaching; Personal: everything else; `area` in projects.md, `#personal` in the address opens that tab): plain black and white panels with just the name and days since last touched, grouped under small headings (Needs work, Works, To check, Ideas). Click one and it **expands in place** across the full row (summary, link, last thing done, what it needs to work at all, next features); click again to close, one open at a time. **No pop-ups or modals**: Sam rejected the first version's dialog. Built 2026-11-07 because Sam starts projects, gets distracted and forgets them. Noindex, not linked from any index.

## Pieces

Public and static since 2026-12-13 (Sam: the list isn't private). Before that it had Google sign-in, a Cloudflare Worker `unisam-tracker` with KV, and a projects.md kept only on the Linux laptop; all gone from the repo (the Worker may still be deployed in Cloudflare, unused).

- `projects.md`: **the list**, committed. Format at its top. Order within a status is the order shown.
- `build.py`: parses `projects.md` into `projects.json`, adding `touched`: the last git commit in the project's `folder` (commits touching only its CLAUDE.md don't count), else the date starting `last`, else `added`. The notes repo is private, so Obsidian notes give no dates. `python3 tracker/build.py --check` prints the list without writing.
- `.github/workflows/tracker.yml` ("Tracker"): runs build.py on every push to main and daily at 03:00 Vietnam (pushes by other workflows don't trigger it), commits `projects.json` if it changed. So after a push, `git pull` before the next one.
- `index.html`: fetches `projects.json`, no sign-in. Work and Personal tabs. A `url` starting with `/` or `http` is a link. "Edit projects.md" links to GitHub's editor.

## Keeping it up to date

1. **After any change to a project in this repo**: update its entry in `projects.md` (`last`, `functional`, `features`, `status`) in the same commit. Dates come from git automatically.
2. **New project**: add an entry. Finished and nothing planned: remove it (Sam does not want finished sites on the wall).
3. **Occasionally** (when Sam asks, or when working on the tracker): look through `~/notes/Projects/` in the Obsidian vault for new or changed project notes and bring the list in line.
4. Every entry has `area: work` or `area: personal`.
5. Statuses: `needs-work` (not functional yet), `works` (has next steps), `check` (Sam to look at and decide), `idea` (not started).

Sweep 2026-12-13 (site folders, their CLAUDE.md files, the vault's Projects/ and memory): added unfinished work (Exhibit A, Real Economics, MOA26, Report comments v2, Global unit, BM and Econ portals, ShiftWork, MOA stubs, Macro slides, Busia A/B results, FMW textbook) and personal (Dods, Print a Map, Weather, Turtle, Circle inversion map, Auckland traffic); revision sites moved to check. Treated as finished and left off: Dice, Tote, Typurr, Mortgage, Longcut, Griz, Birds, Covers, Stock Shock, WW1 organiser, fmwafrica, wc26, Mapic, Pulse, Spectra, Econia, QReview, Trees, Walker.

Nescafé brand study removed 2026-12-14 (Sam: done, it was only for a course); never add it back.

## Sam's manual overrides

Sam sets these by hand; they win over the "keep it up to date" rules above. Don't undo them when updating an entry: change only `last`, `functional` and `features`, and leave the status and presence alone until Sam says otherwise.

- 2026-12-18 Hunt removed (Sam: finished). Never add it back, even after more work in `hunt/`.
- 2026-12-18 Family tree (`/tree`) and Henry Dods's journal (`/dods`) are `needs-work`.

Sam's choices (2026-11-07): You're the Boss and the colouring book pipeline are off the list; Report comments is "check" (paid version undecided); Talkonomics stays as a project; the tracker itself is not on its own list. Exception: "Tracker and Obsidian coordination" (idea) is on the list at Sam's request.

## E-paper board (later)

Browser first; buy the board once the layout has been used for a while. Sam wants an all-in-one ESP32 e-paper board from Shopee Vietnam (not "raw display" or "without PCB"). It can read `https://unisam.nz/tracker/projects.json` directly (no key needed now). Fallback: an old Android tablet or Kindle in kiosk mode.

## Look

Deliberately not AESTHETIC.md: Sam asked for really plain, black and white, minimalist. No logo, system font, 1px black borders.
