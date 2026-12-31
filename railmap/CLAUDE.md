# Vietnam rail map, `/railmap`

Rail lines in black over pale grey roads, so Sam can follow the line without zooming right in. Built 2026-12-31. Noindex, not linked from any index. Option B masthead; the map itself is deliberately white and grey.

- `index.html`: everything (MapLibre 4.7.1, own style over OpenFreeMap vector tiles, OpenMapTiles schema). Each road type can be hidden, grey or highlighted. Choices in localStorage `railmap`, map position in the URL hash.
- `overview.json`: rail below zoom 8, because the tiles have no rail there. Natural Earth (public domain), within about 1 to 1.5 km of the real line; from zoom 8 the real OSM line takes over. Rebuild with `build_overview.py`.
- **Live train:** "Show my train" puts a red train at the phone's GPS position and follows it until the map is dragged. It starts by itself if location was already allowed. The nose flips east or west with the direction of travel; the train fades when GPS drops.
- **Things to see:** `sights.json`, 58 sights from Da Nang to Ho Chi Minh City, made by `build_sights.py` (edit the list there, then run it; it works out route order, distance and side, and flags any side that disagrees). Tags: sea, mountain, tower, water, farm, landmark. Side is E, W, B (both) or ? (not confirmed); `sure: 0` shows as "likely". Choosing East or West also keeps the "both" ones.
- **What is not certain:** positions are approximate (from general knowledge, not surveyed), and visibility has not been checked from a train. Five sides are unconfirmed: Khuong My, Canh Tien, Last rail of 1936, Hoa Lai, Chau Thoi. Sam can correct them as he rides.
- **Next:** Hanoi to Da Nang (Sam, 2026-12-31: "we can do the rest later").
- `window.railmap` is the map object, for tests.
- The cloud sandbox can't reach OpenFreeMap; check real tiles on the live page.
