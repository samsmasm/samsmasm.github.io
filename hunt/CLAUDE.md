# Hunt, `/hunt`

Photo scavenger hunt, built 2026-12-17. Sam uploads photos of spots around school, each with a hidden word (and an optional clue or instruction, e.g. "What is the third word on the sign above this?"). Teams open the room link on one phone, tap a photo, find the spot, and type the word. When every word is right they get a full-screen win screen to show Sam. The teacher page has a live leaderboard.

Not on the tracker: Sam called Hunt finished on 2026-12-18 and removed it. Don't add it back to `tracker/projects.md`.

Phone first throughout. Option B (paper and ink) from AESTHETIC.md.

## Decisions Sam made

- Firebase (coldwar-d8109, Firestore, anonymous accounts), like Lineup and The Long Game.
- Teacher access is a **PIN per room**, chosen when the room is made.
- Student link is **unisam.nz/hunt/#room**.
- Leaderboard: live progress (words found out of total), finish time breaks ties. Teacher only: students never see other teams.
- Word checking ignores capitals and extra spaces (`norm` in hunt.js). Nothing else is forgiven.
- **Take a photo** button (camera, `capture=environment`) as well as Add photos; after a camera shot the word box is focused.
- Each photo has a **hidden word** and a **backup answer: nearest classroom** (2026-12-17), for when students steal the word. The backup question opens only near the end: once a team has `backupAt` or fewer photos left (default 2, set on More). A right classroom reveals the word; a wrong one only says so and locks that photo's backup for 20 seconds. Classrooms ignore everything but letters and numbers ("B 204" = "b204"); commas separate alternatives.
- **Final sentence** (2026-12-17): once a team has every word, they unscramble word tiles (one per photo word) into the teacher's sentence, then win. Punctuation and capitals ignored. Empty sentence: no unscramble step.
- **Paper backup** (2026-12-17): "Print A3 sheet" on the Photos tab fills a hidden `#sheet` and calls `window.print()`; print CSS sets A3 portrait, 12 mm margins. `bestGrid` picks the column count that makes photos biggest; over 20 photos it splits evenly across pages. Numbered photos, clue (if any photo has one), a word box under each ("or nearest classroom" where there is a backup), team line, one instruction paragraph, sentence lines if a sentence is set. Words are never printed.
- **Big screen leaderboard** (2026-12-17): "Show on the big screen" under the leaderboard opens `#big` (class `bigscreen`, not `big`, which is the large-button class) full screen. Navy, big type, rank, name, progress bar, score or a tick, finish time; top 16 teams; clock, or a countdown before the start time. No per-photo dots there.
- **Start time** (2026-12-17): More tab, `datetime-local` in the teacher phone's local time, stored as `startAt` (epoch ms) on the room. Before it, teams can name themselves but see a countdown; the rules stop them reading photos or adding words (`huntStarted`). "Start now" deletes `startAt`. Times taken count from the later of joining and the start time.
- **Prizes** (2026-12-18): Prizes tab on teach.html (camera or gallery, up to 12, editable label defaulting to "1st place", "2nd place"..., reorder swaps `n`). Stored in `huntRooms/{room}/prizes/{id}`: `img`, `label`, `n`; readable by anyone signed in, even before the start time. Students see them under the team-name box and under the countdown, not once the hunt is running.
- **Backup wait** (2026-12-18): `backupWait` seconds on the room (default 20, 0 to 600), set on More beside `backupAt`.
- **Preview** (2026-12-18): "Preview as a student" on teach.html opens `index.html#room/preview`. Same screens (prizes, team name, countdown with a Skip button, photos, backup, unscramble, win) but no team doc is written, so nothing reaches the leaderboard. Works before the start time because the teacher's phone is the room's owner.
- **Student leaderboard** (2026-12-18): students get Photos / Leaderboard tabs. Team docs hold typed words, so students can't read each other's; instead the teacher page (any owner device with the room open) publishes `huntRooms/{room}/public/board` (`rows`: id, name, got, done, unscrambling, finish; `n`; `updatedAt`) from its own checked results, 1.5 s after a change. If no teacher page is open, the board goes stale and shows "Updated N minutes ago". Own team outlined and marked (you).
- **End time** (2026-12-18): with a start time the teacher sets a length (`lengthMin`, "The game lasts 50 minutes"); without one, an end time (`endAt`). `endOf(info)` in hunt.js works out the end. Students see "mm:ss left" (amber under 5 minutes), then "Time's up" with their score; word, classroom and sentence entry stop. Rules `huntOpen` enforce it (one minute's grace for phone clocks). "Start now" sets `startAt` to now so a length counts from then. Big screen shows time left, then "Time's up".
- Photos are shrunk on the teacher's phone (1280px long side, JPEG, under ~650 KB) and stored as data URLs in Firestore. No Firebase Storage.

## Files

- `index.html` + `student.js`: student page. No hash: join box. `#room`: team name, photo grid, viewer, win screen.
- `teach.html` + `teach.js`: teacher page. Room name, then PIN (create or open), then Photos / Leaderboard / More (clear teams, delete hunt). QR code from cdnjs qrcode-generator; tap it for a big one to project.
- `hunt.js`: Firebase config, `norm`, hashing, helpers.
- `style.css`: shared styles.
- `stamp.py`: run before every commit (4 hour cache).

## Data

- `huntRooms/{room}`: `title`, `order` (photo ids), `createdAt`, `sentenceHash` (sha256 of 'huntsent|room|normalised sentence'), `backupAt`, `startAt` (epoch ms, optional), `lengthMin` or `endAt`, `backupWait`. Readable by anyone signed in.
- `huntRooms/{room}/photos/{pid}`: `img`, `clue`, `hash` = sha256('hunt|room|pid|normalised word'), `n`, `backup`: list of 'iv.ciphertext' (AES-GCM of the word, key = sha256('huntbk|room|pid|classroom'), one per accepted classroom). Students check words by hashing, so the words never reach their phones. A determined student could brute force a dictionary word against the hash; fine for a school game.
- `huntRooms/{room}/secret/answers`: `answers` (pid -> word), `backups` (pid -> classroom text), `sentence`. Owners only.
- `huntRooms/{room}/teams/{uid}`: `name`, `words` (pid -> word typed), `backup` (pid -> true if unlocked by classroom), `sentence`, `joinedAt`, `updatedAt`, `doneAt`. A team reads only its own doc; owners read all. The teacher page re-checks every word against the answers, so a faked doc scores nothing.
- `huntKeys/{sha256('huntpin|room|pin')}`: `room`. Nobody can read or list these. Only creatable in the same batch that creates the room.
- `huntOwners/{room}__{uid}`: `room`, `uid`, `key`. Writing it with the right key is how a PIN opens a room on a new phone; the rules check the key doc exists and names the room.

Rules: the "Hunt" block (marker `huntRooms`) near the end of `../checkin/firestore.rules`. Sam pastes the whole file into Firebase console > Firestore Database > Rules > Publish.

## Testing

No test suite. It was checked with Playwright against an in-memory stand-in for Firestore (create room, upload 3 photos incl. a 12 MB one, words and clue, wrong and right answers, a photo with no word yet, win screen, leaderboard). Again for v2: camera button, backup words (locked, wrong, unlocked), sentence warnings, unscramble wrong then right, leaderboard amber dot.
