# Vietnam rail map, `/railmap`

Rail lines in black over pale grey roads, so Sam can follow the line without zooming right in. Built 2026-12-31. Noindex, not linked from any index. Option B masthead; the map itself is deliberately white and grey.

- `index.html`: everything (MapLibre 4.7.1, own style over OpenFreeMap vector tiles, OpenMapTiles schema). Each road type can be hidden, grey or highlighted. Choices in localStorage `railmap`, map position in the URL hash.
- `overview.json`: rail below zoom 8, because the tiles have no rail there. Natural Earth (public domain), within about 1 to 1.5 km of the real line; from zoom 8 the real OSM line takes over. Rebuild with `build_overview.py`.
- **Live train:** "Show my train" puts a red train at the phone's GPS position and follows it until the map is dragged. It starts by itself if location was already allowed. The nose flips east or west with the direction of travel; the train fades when GPS drops.
- `window.railmap` is the map object, for tests.
- The cloud sandbox can't reach OpenFreeMap; check real tiles on the live page.
