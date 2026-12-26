# Walks, `/walks`

Maps of historic places on today's streets. Each one has a route, a story for every stop, old photographs, and a source after every fact. Static pages, no accounts, nothing stored. Started 2026-12-26 as a prototype. Sam wants to add more places and features.

| Folder | What | How |
|---|---|---|
| `hue/` | The Battle of Huế, 1968 | On foot, 6.6 km, 14 stops |
| `southsaigon/` | Old District 7 and Nhà Bè, several periods | By motorbike, 23 km, 12 stops |
| `devonport/` | Devonport, Auckland, about 1350 to 1994 | On foot, 10.7 km, 25 stops, longer stories |

The front page is `/walks/`. All of it is noindex and not linked from the homepage, `/tools` or `/find`. Leave it that way until Sam says otherwise.

## Start of a session

1. Read this file. The repo's own `CLAUDE.md` still applies: `git pull` first, commit only named paths (never `git add -A`), update the tracker in the same commit.
2. Read `southsaigon/build.py` before writing any text. It is the best example of the tone, the length and how sources are given.
3. In a cloud session, get the repo with `add_repo` (samsmasm/samsmasm.github.io, push access) and make a shallow clone. Pushing to `main` puts it live.
4. For a new place, show Sam a list of possible stops first and wait for his yes or no on each (step 1 below). After that he does not want to be asked questions or led. Make sensible choices, build it, push it, then say what was chosen and what is uncertain. The exception is something that can't be undone.
5. He dictates, so place names can arrive misheard. Take the likely one and say which you took.

## Add a new place

Run everything from the repo root. Most of the time goes on research and writing. The scripts do the rest.

**1. Offer Sam a list, then wait.** Do a quick search and give him 12 to 15 numbered possibilities, a mix of kinds and periods. For each: the name, the date, one line on what happened there, and what can be seen today. Say if the exact spot is uncertain. Ask which kinds of event interest him, and let him answer yes or no by number. Build nothing until he has answered. If his answers show a pattern, use it to pick any extra stops.

What he likes: **places where something actually happened**, where you can stand on the spot. An ordinary street corner with a real story beats a famous building without one. A monument or memorial is fine only if it stands for a real event, and best if it is where the event took place. Leave out statues, museums, temples and viewpoints that have no event behind them.

**2. Settle the stops and the route.** Use what he said yes to. Aim for 8 to 14. On foot, up to about 7 km. By motorbike, 15 km is comfortable and up to about 25 is fine if it saves an important site. If a site is across a river, stop on the near side and look over. Places too far off the route go in `EXTRAS`. A mix of periods is fine: the stops do not have to tell one story.

**3. Research each stop.** Find what happened, when, exactly where, and what is there now. Get at least one source you have opened and read for every fact. Look for local-language sources as well as English ones, because they often disagree and both sides belong on the page. Save the text of each page as you go, so facts can be checked again later.

**4. Make the folder.**

```
python3 walks/tools/new.py hoian "Hội An: a walk through the old port"
python3 walks/tools/new.py cuchi "Củ Chi: a ride to the tunnels" --ride
```

Folder names are lower-case letters and numbers only.

**5. Get positions, route and photos.** Fill in `plan.json`: the stops in order, what to search the map for, and Commons picture searches. Then run:

```
python3 walks/tools/mapdata.py hoian
```

It lists the OpenStreetMap matches for each place. Check which one is right and copy its `lat`, `lon` and `osm` into `plan.json`, with an honest `confidence` and a `note`. Run it again and it fetches the route and photos and writes `places.json`. Places used only in `EXTRAS` go in `places` but not in `stops`.

A cloud session usually can't reach these sites from the shell. The script then prints the addresses. Fetch them with TinyFish `fetch_content` (10 at a time) and pass the saved results back:

```
python3 walks/tools/mapdata.py hoian --raw result1.txt result2.txt
```

A small TinyFish result is shown in the chat and not saved to a file. Add a long page, such as a big Wikipedia article, to the same call and it will be saved.

**6. Check the route.** Read the leg distances. A leg that is much too long usually means a pin on the wrong side of a canal, wall or one-way street. Move the pin to the nearest real street, or change the order.

**7. Write the text** in `build.py`, then run `python3 walks/hoian/build.py`. It stops if a paragraph has no source or a source is never used. It prints every line marked as ours: read that list and make sure none of them is a fact.

**8. Add it to the front page.** Put one line in `WALKS` in `build_front.py`: folder, place, short title, one or two plain sentences.

**9. Stamp and test.**

```
python3 walks/tools/stamp.py        raises the version numbers and rebuilds the front page
node walks/tools/test.js            every walk, phone and desktop
```

Look at the screenshots in `/tmp/walks`. The test leaves out map tiles and photos, so check those on the live page.

**10. Publish.** Add the walk to the table at the top of this file, with anything unsure under "Still to check". Update the "City walks" entry in `tracker/projects.md`. Commit `walks` and `tracker/projects.md`, `git pull --rebase`, push to `main`. It takes two to four minutes to go live.

**11. Check it live.** Open `/walks/<folder>/?a=1` (the ending gets past the cache) and look at the map, the pins and every photo. Some browsers without 3D graphics can't draw the map and say so on the page. That is not a fault in the walk.

## Change an existing walk

Edit its `build.py`, run it, then do steps 9 to 11. To move a pin or change the order, edit `places.json` through `plan.json` and `mapdata.py`. Huế and southern Saigon were made before `plan.json` existed, so make one for them first, copying positions from `places.json`. `mapdata.py` rewrites the whole of `places` and the route, and replaces the photos only for the stops it searches, so list every place in the plan. Compare with `git diff` before you commit.

## Rules for the text

- **Every fact has a source, shown after its paragraph.** This is Sam's rule. Write `T("A fact.", "key")`, or `T("A fact.", "key:p. 174")` to add a page or date.
- Cite only what you have opened and read for that sentence. If two facts in a paragraph come from different sources, split it.
- `"osm"` cites the place's own OpenStreetMap entry. Use it for today's place names.
- `T("...", OURS)` is for directions, polite requests and remarks about the page. Never for a fact.
- Where sources disagree, say so in `doubt`. Say it too when a pin is approximate.
- Never write a position from memory. A place with no reliable position gets no entry in `places.json` and is listed without a pin.
- Plain, short sentences. Most paragraphs are one to three sentences. Since Devonport, Sam wants longer stories: four to seven short paragraphs a stop, with enough sourced detail to picture the scene while standing there. More stops are fine too. No em dashes.
- Be fair to every side of a war. Give both sides' numbers when they differ.
- Photos: open licences only, from Wikimedia Commons, with author and licence (the script collects them). If a photo's exact spot is unknown, the caption says so. No photos of the dead.
- Tell people not to photograph military sites, fuel depots and similar, and to be quiet at cemeteries, pagodas and schools.

A stop has: `id`, `title`, `when`, `then` (old name, may be left out), `now`, `story`, `events` (a list of `(date, text)`, may be empty), `look`, `doubt`, and `way` (directions to the next stop, needs no source). `look` and `doubt` may be left out.

`build()` options: `mode="ride"` gives riding times and words. `then_label` is the label beside the old name ("In 1968" for Huế).

## Look

Sam chose AESTHETIC.md Option C, "Handout" (he calls it the white and yellow one). It replaces the site's usual Option B here.

- Black on white, one typeface, square corners, thick rules. No logo, no shadows, no cards.
- Yellow has one job: this is where you are. It fills the cover panel, the open stop's pin, and whatever the pointer is on.
- Pins are squares with numbers. Places off the route are small empty squares. The route is a black line.
- Use the fonts in `walks/fonts/`. The copies in `/fmwtext/fonts/` have almost no Vietnamese letters. For another language, check that the font has its letters before you publish.

## Files

- `walk.js`, `walk.css`: the page itself, shared by every walk. A change here changes all of them, so test all of them.
- `walkbuild.py`: sources, photos and checks, used by every `build.py`.
- `build_front.py`: writes `index.html`, the front page.
- `tools/`: `new.py`, `mapdata.py`, `stamp.py`, `test.js`.
- `<folder>/build.py`: **the text lives here.** `plan.json` and `places.json` hold the map data.
- Built, never edit by hand: `walks/index.html` and every `walk.json`.
- Borrowed: MapLibre from `/dods/vendor/maplibre/`. Map tiles from OpenFreeMap. Routes from routing.openstreetmap.de (`foot`, or `bike` for motorbikes, since it has no motorbike planner). Photos load from Wikimedia.

## Notes on the walks so far

**Huế street names.** Nguyễn Trãi (1968, by the hospital) is now Hai Bà Trưng; today's Nguyễn Trãi was Cường Để. Hùng Vương (1968, inside the Citadel) is now Nguyễn Chí Diểu; today's Hùng Vương was Duy Tân.

Huế research: Sam's Claude doc "Battle of Huế 1968: where and when, on today's streets".

Still to check:

- Walk the route in Huế: crossings, the alley between Hàn Thuyên and Xuân 68, and the pins for the MACV block and Thừa Phủ prison.
- Events after 18 February rest mainly on one secondary account (Gurske).
- Ride the southern Saigon route: it came from a bicycle planner, so check one-way streets. Check the pins for Xóm Ông Đội (our reading of a map reference) and Gò Ô Môi (approximate, 116 Đào Trí), and the old blockhouse said to be behind 357 Huỳnh Tấn Phát.
- The fuel depot (1973) and Gò Ô Môi (1966) rest mostly on Vietnamese official accounts, which disagree with each other and with American ones.
- Walk the Devonport route, especially the paths into Mount Victoria Cemetery, through Mount Cambria Reserve and around Maungauika.
- Devonport pins that are approximate: the 1939 ferry ramp, the 1888 shops, the 1947 naval gate, Rīria, Te Puea's place on Vauxhall Road, the 1863 meeting house, and which of the summit buildings was the prison.
- Devonport claims to firm up: the battle at Narrow Neck about 1790 rests on one short school history; who besieged Maungauika in 1793 is disputed (Ngāpuhi or Ngāti Whātua); whether the 1981 nuclear-free vote was taken at 3 Victoria Road is our reading; the claim that a woman voted here first in 1893. The Māori history comes mostly from Pākehā writers, so an iwi source would improve it.

**Research tips for New Zealand.** Papers Past refuses scripts but opens in the cloud browser: add `#text-tab` to an article address to get the text. OpenStreetMap has many plaques as named points.
