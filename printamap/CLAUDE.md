# Print a Map, `/printamap`

Printable paper street maps from OpenStreetMap. Built 2026-12-13 for Sam's mother, who finds online maps hard. Every road is named, road hierarchy is clear, and the map works in black and white or colour. Not linked from any index yet.

## Files

- `index.html`: page shell, Option B look (navy masthead, paper, Fraunces + Atkinson). Map lettering uses **Be Vietnam Pro** (full Vietnamese diacritics); do not swap it for a font without them.
- `app.js`: everything else. No build step.

## How it works

- **Two views:** tabs at the top left of the work area ("1. Choose the area", "2. Edit the map") plus Change area / Make this map in section 1. Going back to the map without moving the area reuses the loaded data (`preparedSig`); the button says "Back to the map" or "Update the map" accordingly. `app.js` is loaded as `app.js?v=N`: bump N on every change, because a cached old app.js with a new index.html broke the scale list once (2026-12-13).
- **Area:** Leaflet picker (CARTO Voyager tiles, key from `mapping/gpsfixer`), a fixed box centred on the map. Paper (A4, A3, two A3 sheets), orientation and scale (every 1,000 from 1:2,000 to 1:20,000, default 1:8,000; an older map's in-between scale such as 1:7,500 is added to the list) set the box size.
- **Data:** OpenFreeMap vector tiles at z14 (OpenMapTiles schema), decoded in the browser (`decodeMVT`, extended from `mapping/mapic`). Layers used: transportation, transportation_name, water, waterway, park, landcover, landuse, poi, place. Not Overpass (see `mapping/CLAUDE.md`). Limit 90 tiles. `?tilejson=` overrides the TileJSON URL (for tests).
- **Layout is in paper millimetres.** `layout()` gives the sheet (header, grid bands, map frame, footer); the map frame sets the ground area. So the paper size must be chosen first: changing it re-lays the map around the same centre, and text and the key stay the same physical size.
- **Labels:** names from transportation_name are grouped by name, joined across tiles (`chains`) and placed along the road (SVG textPath, paths kept in the global `#defs` svg so print clones can use them). Candidates from the middle out, rejected if bendy, outside the frame or colliding (`Occ`, a circle index). Repeats every ~100 mm. A name that never fits (even at 86% size) gets a numbered box, listed in the street index. Every named road is either labelled or numbered.
- **Road names to show:** a collapsed list in Look (`NAME_TYPES`), one checkbox per OpenMapTiles class with its OSM highway tags as a tooltip and the count of named streets of that type on the map. Unticked classes (`S.nh`) are neither labelled, numbered nor indexed.
- **Order of claiming space:** inset, pins, kept landmarks, street labels, automatic landmarks (only where room), numbered boxes (forced).
- **Landmarks:** POIs mapped to letter glyphs (`poiCat`, `GLYPH_NAME`). Auto picks by priority then OMT rank, with spacing. Landmark mode: tap a circle to cycle keep / hide / auto, or use the list.
- **Walkable roads:** tap toggles a road piece (or the whole street). Stored as lat/lon points on the piece; a piece is walkable if a stored point is within 0.6 mm of it. Drawn as a dark wide underlay (green in colour, black in B&W).
- **Route:** walking graph built from the road pieces (noding as in mapic), A* between tapped points, prefers walkable roads (others cost 1.6x). Length and time at 4 km/h in the key.
- **Grid and index:** columns letters, rows numbers, adjustable, can be turned off. "Print street index" prints A4 pages: places (pins), numbered streets, streets with cells, landmarks.
- **Inset:** optional, five map widths across, lower-zoom tiles, place names, corner choice.
- **My maps:** every made map is kept in localStorage `printamap.maps` ({ id: { s, t } }), saved as it changes, with Open, Copy, Delete (second click confirms) and New map. Changing paper, orientation or scale on a made map never edits it in place (Sam, 2026-12-13): `forkFor` keeps the old version and opens a copy at the new size, same centre. Pins, route, walkable roads, landmarks, renames and hidden labels carry over; moved label positions are dropped because the labels are laid out afresh. Large print still changes in place.
- **State:** everything in the URL hash (`#s=` lz-string JSON, see `DEF`). Labels: `lab[key] = [dx, dy, hidden]`, renames in `ren`. `made: 1` opens straight into the preview.
- **Printing:** the sheet is cloned into one `.page` per sheet with `@page` set to the paper. Two-sheet maps overlap by 12 mm with a trim line on sheet 1. Print at 100%.
- **Real size:** zoom button shows the sheet at physical size, after a one-off bank card calibration (`localStorage printamap.calib`).

## Testing

The sandbox cannot reach OpenFreeMap. The 2026-12-13 tests used synthetic MVT tiles (a Node encoder) served through Playwright route interception, plus local copies of Leaflet and lz-string. Not yet tried on real tiles from a real browser: check Vietnamese data (alley names, POI ranks, `name:en`) on first real use.

## Ideas not built

Building outlines, house numbers, route turn list, drag route points, bus routes.
