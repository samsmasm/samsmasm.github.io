# Hunt, `/hunt`

Photo scavenger hunt, built 2026-12-17. Sam uploads photos of spots around school, each with a hidden word (and an optional clue or instruction, e.g. "What is the third word on the sign above this?"). Teams open the room link on one phone, tap a photo, find the spot, and type the word. When every word is right they get a full-screen win screen to show Sam. The teacher page has a live leaderboard.

Phone first throughout. Option B (paper and ink) from AESTHETIC.md.

## Decisions Sam made

- Firebase (coldwar-d8109, Firestore, anonymous accounts), like Lineup and The Long Game.
- Teacher access is a **PIN per room**, chosen when the room is made.
- Student link is **unisam.nz/hunt/#room**.
- Leaderboard: live progress (words found out of total), finish time breaks ties. Teacher only: students never see other teams.
- Word checking ignores capitals and extra spaces (`norm` in hunt.js). Nothing else is forgiven.
- Photos are shrunk on the teacher's phone (1280px long side, JPEG, under ~650 KB) and stored as data URLs in Firestore. No Firebase Storage.

## Files

- `index.html` + `student.js`: student page. No hash: join box. `#room`: team name, photo grid, viewer, win screen.
- `teach.html` + `teach.js`: teacher page. Room name, then PIN (create or open), then Photos / Leaderboard / More (clear teams, delete hunt). QR code from cdnjs qrcode-generator; tap it for a big one to project.
- `hunt.js`: Firebase config, `norm`, hashing, helpers.
- `style.css`: shared styles.
- `stamp.py`: run before every commit (4 hour cache).

## Data

- `huntRooms/{room}`: `title`, `order` (photo ids), `createdAt`. Readable by anyone signed in.
- `huntRooms/{room}/photos/{pid}`: `img`, `clue`, `hash` = sha256('hunt|room|pid|normalised word'), `n`. Students check words by hashing, so the words never reach their phones. A determined student could brute force a dictionary word against the hash; fine for a school game.
- `huntRooms/{room}/secret/answers`: `answers` map pid -> word. Owners only.
- `huntRooms/{room}/teams/{uid}`: `name`, `words` (pid -> word typed), `joinedAt`, `updatedAt`, `doneAt`. A team reads only its own doc; owners read all. The teacher page re-checks every word against the answers, so a faked doc scores nothing.
- `huntKeys/{sha256('huntpin|room|pin')}`: `room`. Nobody can read or list these. Only creatable in the same batch that creates the room.
- `huntOwners/{room}__{uid}`: `room`, `uid`, `key`. Writing it with the right key is how a PIN opens a room on a new phone; the rules check the key doc exists and names the room.

Rules: the "Hunt" block (marker `huntRooms`) near the end of `../checkin/firestore.rules`. Sam pastes the whole file into Firebase console > Firestore Database > Rules > Publish.

## Testing

No test suite. It was checked with Playwright against an in-memory stand-in for Firestore (create room, upload 3 photos incl. a 12 MB one, words and clue, wrong and right answers, a photo with no word yet, win screen, leaderboard).
