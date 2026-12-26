# City walks, `/walks`

Walking maps of historical events on today's streets. Prototype started 2026-12-26. Two so far: the Battle of Huế, 1968 (`/walks/hue/`, on foot, 6.6 km) and old District 7 and Nhà Bè (`/walks/southsaigon/`, by motorbike, 23 km). Sam wants to see what the format can do, then add features and other cities. Front page at `/walks/`. Noindex, not linked from any index.

## Pieces

- `index.html`: the front page, BUILT by `build_front.py` from each `walk.json`. Run it after any walk's `build.py`; add new walks to its `WALKS` list and keep its `V` in step with the `?v=` numbers.
- `fonts/`: TeX Gyre Adventor with Vietnamese letters. The copy in `/fmwtext/fonts/` has none (no ơ, ư, ế, ộ and so on), so don't use that one for Vietnamese names.
- `walk.js`, `walk.css`: the engine and look, shared by every city. Sam chose AESTHETIC.md Option C, Handout ("the white and yellow one"), on 2026-12-26. Yellow means "you are here": the cover panel, the open stop, the pointer. Square pins, black route, no logo. It reads `walk.json` from the page's own folder.
- `walkbuild.py`: shared build code: citations, photos, checks, writing `walk.json`.
- `<city>/index.html`: a thin shell. Copy it for a new city and change the title and header.
- `<city>/build.py`: **the text lives here.** Run `python3 walks/<city>/build.py` to rewrite `walk.json`. Never edit `walk.json` by hand.
- `<city>/places.json`: raw map data: OpenStreetMap positions (with OSM ids and how sure we are), route from routing.openstreetmap.de, Wikimedia Commons photos with licences.
- MapLibre is borrowed from `/dods/vendor/maplibre/`. Map tiles: OpenFreeMap, positron style. Photos load from Wikimedia.

After changing `walk.js`, `walk.css` or a `walk.json`, raise the `?v=` numbers and `data-v` in every city's `index.html` (Cloudflare caches for 4 hours).

Options passed to `build()`: `mode="ride"` (riding times and words instead of walking ones), `then_label` (the label beside the old name: "In 1968" for Huế, "Then" by default).

## Citations (Sam's rule: every fact has one, shown after the paragraph)

- Text is written `T("A fact.", "key", "key:p. 174")`. Keys are in `SOURCES`. `"osm"` cites the place's own OpenStreetMap entry. Gurske's keys take a day, `"g:4 Feb"`, and link to that day's page.
- `T("...", OURS)` is only for directions, polite requests and remarks about the page, never for a fact. The build stops if a paragraph has neither, and prints everything marked OURS so it can be checked.
- Cite only what you have opened and read for that sentence. If a paragraph rests on two sources for different facts, split it.

## Data rules

- A stop: id, title, when, then (old name, may be left out), now, story, events [[when, what]], look, doubt, way (directions to the next stop, no citation).
- `extras` are off-route places. One with no position is listed without a pin.
- Say where sources disagree, in `doubt`. A photo whose exact spot is unknown says so in its caption. No photos of the dead.
- Never write a position from memory.
- The research behind Huế is Sam's Claude doc "Battle of Huế 1968: where and when, on today's streets".

## Street-name trap (Huế)

Nguyễn Trãi (1968, by the hospital) is now Hai Bà Trưng; today's Nguyễn Trãi was Cường Để. Hùng Vương (1968, inside the Citadel) is now Nguyễn Chí Diểu; today's Hùng Vương was Duy Tân.

## To check

- Walk the route in Huế: crossings, the alley between Hàn Thuyên and Xuân 68, and the pins for the MACV block and Thừa Phủ prison.
- Events after 18 February rest mainly on one secondary account (Gurske).
- Ride the southern Saigon route: it came from a bicycle planner, so check one-way streets. Check the pins for Xóm Ông Đội (our reading of a map reference) and Gò Ô Môi (approximate, 116 Đào Trí), and the old blockhouse said to be behind 357 Huỳnh Tấn Phát.
- The fuel depot (1973) and Gò Ô Môi (1966) rest mostly on Vietnamese official accounts, which disagree with each other and with American ones.
