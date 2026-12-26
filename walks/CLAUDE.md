# City walks, `/walks`

Walking maps of historical events on today's streets. Prototype started 2026-12-26 with the Battle of Huế, 1968 (`/walks/hue/`). Sam wants to see what the format can do, then add features and other cities. Noindex, not linked from any index.

## Pieces

- `walk.js`, `walk.css`: the engine and look (AESTHETIC.md Option B, History orange), shared by every city. It reads `walk.json` from the page's own folder.
- `hue/index.html`: a thin shell. Copy it for a new city and change the title and header.
- `hue/build.py`: **the text lives here.** Run `python3 walks/hue/build.py` to rewrite `walk.json`. Never edit `walk.json` by hand.
- `hue/places.json`: raw map data: OpenStreetMap positions (with OSM ids and how sure we are), foot route from routing.openstreetmap.de, Wikimedia Commons photos with licences.
- MapLibre is borrowed from `/dods/vendor/maplibre/`. Map tiles: OpenFreeMap, positron style. Photos load from Wikimedia.

After changing `walk.js`, `walk.css` or `walk.json`, raise the `?v=` numbers and `data-v` in `hue/index.html` (Cloudflare caches for 4 hours).

## Data rules

- A stop: id, title, when, then (1968 name), now, story, events [[when, what]], look, doubt, way (directions to the next stop), sources, photos.
- `extras` are off-route places. One with no position is listed without a pin (Gia Hội school: not in OSM).
- Say where sources disagree, in `doubt`. A photo whose exact spot is unknown says so in its caption. No photos of the dead.
- Never write a position from memory.
- The research behind it is Sam's Claude doc "Battle of Huế 1968: where and when, on today's streets".

## Street-name trap

Nguyễn Trãi (1968, by the hospital) is now Hai Bà Trưng; today's Nguyễn Trãi was Cường Để. Hùng Vương (1968, inside the Citadel) is now Nguyễn Chí Diểu; today's Hùng Vương was Duy Tân.

## To check

- Walk the route in Huế: crossings, the alley between Hàn Thuyên and Xuân 68, and the pins for the MACV block and Thừa Phủ prison.
- Events after 18 February rest mainly on one secondary account (Gurske).
