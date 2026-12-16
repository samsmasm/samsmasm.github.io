# Setting up The Long Game

It uses the **coldwar-d8109** Firebase project, the same as Checkin, aiorus and Lineup. Its data lives in its own collection, `dilemmaRooms`.

## The one step that is needed

**Paste the rules.** The rules are the `dilemmaRooms` block at the end of `../checkin/firestore.rules` (a project has one ruleset, so every tool's rules live in that one file). Paste the **whole file** into Firebase console > coldwar-d8109 > Firestore Database > Rules > Publish.

To check whether the console is current, search its Rules tab for `dilemmaLibrary` (added with All strategies; before that `dilemmaClass`, with class mode, the host page and share codes, then `dilemmaPublic`, then `dilemmaRooms`). If it is not there, the rules need pasting. Until they are, the teacher page shows "Could not load rooms" and students get "The room would not accept it".

Everything else is already on for that project: Google sign-in (teachers), Anonymous sign-in (students), and unisam.nz and samsmasm.github.io as authorized domains.

## Data

```
dilemmaRooms/{CODE}            ownerUid, title, open, public, createdAt
  strategies/{uid_1..5}        a student's strategy: uid, handle, name, schemaVersion, json, createdAt
  strategies/{t...}            one the teacher added
  runs/{id}                    a saved tournament: settings, strategy ids, top of the leaderboard
  standings/current            public rooms: the official standings (settings + full ranking)
```

- A **public competition** is an ordinary room whose owner pressed "Make it a public competition". It is listed on `compete.html`, and anyone signed in (anonymous included) can read its strategies and standings. Going public exposes everything already sent, so the button takes two clicks.
- **Official standings**: after running a tournament with every strategy in a public room, the owner can press "Publish as official standings". The Compete page shows the top 20 and uses those settings (rounds, seed, self play) for every run there, so results compare.

- Students are anonymous. They can send up to 5 strategies per device per room, read back only their own, and never change or delete one. They can only send while the room is open.
- Only the teacher who made a room can read its strategies, remove them, close it, or save runs.
- The strategy is stored as a JSON string (max 8000 characters) and validated again when the teacher loads it.
- Deleting a room in the console does not delete its subcollections; delete those too if tidying up.

## Class mode (host.html and play.html)

No sign-in for anyone, so everything is an anonymous account in the same project. Two more collections, covered by the same pasted rules:

```
dilemmaClass/{CODE}            title, open, createdAt          (5 letter room code, made on host.html)
  entries/{uid}                designer, name, schemaVersion, json, createdAt   (one per student device, replaceable while open)
dilemmaCodes/{CODE6}           designer, name, schemaVersion, json, createdAt   (a share code, written once)
```

## All strategies

```
dilemmaLibrary/{uid_key}       uid, designer, name, schemaVersion, json, createdAt   (a copy of everything built, saved automatically)
dilemmaAdmin/library           uid, createdAt   (the one Google account that can read it)
```

After pasting the rules, open Teacher > All strategies with the Google account that should own it and press "Use this account". Do it straight away: the first real account to press it gets it. To move it to another account, delete `dilemmaAdmin/library` in the console and press it again.

## The password

The teacher password (0987, in `js/lock.js`, for host.html and teacher.html) is only a screen lock. The rules let any signed in browser read or delete a class room's entries, because there is no teacher account to check. Fine for a classroom, not for anything private. Share codes and entries hold only a strategy name, a designer name and the strategy rules.
