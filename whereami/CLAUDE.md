# Where am I, `/whereami`

One button that gives the phone's exact position: latitude and longitude (6 decimals), degrees, minutes and seconds, accuracy, altitude, copy, and a Google Maps link. For Sam to use on his phone.

Six tabs. **Here** is the coordinates. **Tide** stands alone (below). The other four share one live compass dial that turns with the phone (`calc()` redraws it for the current `mode`). Every arrow on these tabs is a real direction and turns with the phone; never use an arrow as a plain icon (Sam read a fixed one as pointing north, 2026-12-29):

- **Sun** (`#sun`): sunrise, sunset, sun now (arrow, hollow when down), its path, golden and blue hour, any day.
- **Shade** (`#shade`): no dial. One picture (`scene()`): a post on round ground, sun and shadow in true proportion, with a Play button and slider from sunrise to sunset. Height is unit-free, 1 by default, with plus and minus; the post has one band per unit. Shadow length, height to shadow ratio, direction rows.
- **Moon** (`#moon`): phase drawn at the tilt it has in the sky here, moon now, moonrise, moonset, next full and new moon.
- **Places** (`#places`): direction and distance to a city or coordinates, against the direction on a flat Mercator map. City search is Open-Meteo; only the typed name is sent.

- **Tide** (`#tide`): Phu My Hung river tide, its own panel (`v-tide`) and script block, no location or compass needed. Level now, next high and low, level curve (drag to move, pinch or the plus and minus buttons to stretch from 3 hours to 14 days; `view` holds its window, any day button resets it; height scale fixed so days compare), 14-day table from any day, always Vietnam time. Maths in `tide.js`; method, data, measured error and how to improve it in `tide-fit/README.md`. A trial from 31 days of gauge readings: Sam is checking it from his window from 29 Dec 2026. Keep the error figures and the "not for boats or flooding" line on the page. Bump `tide.js?v=` when it changes.

- `index.html` plus `sky.js` (sun, moon to about 0.3°, light bands, routes, magnetic correction from WMM 2025, good to the end of 2029), no libraries or fonts. Change `?v=` on the `sky.js` script tag when you edit it (4h cache). Run `node whereami/test/run.js` before committing.
- The sun is always worked out from the phone's own position, never a set city. Phones report magnetic north; `reading()` adds the correction for where you are. iPhones and newer Chrome on Android need `requestPermission(true)` straight after a tap (true adds the magnetometer), and location is asked for only after that answer. Chrome leaves a listener dead if it was added before permission, so `listen()` removes and re-adds it after every answer; `AbsoluteOrientationSensor` is the backup after 1.2 s. If refused, the page still listens, and shows unblocking steps plus a "Details" line with the exact answer. Sam's phone is a Xiaomi 15T Pro (Android); it was blocked there on 2026-12-29.
- The Claude artifact copy has only the first tab (location is blocked there).
- Own nautical chart look, not AESTHETIC.md: Sam saw it as a Claude artifact and asked for it to go up as it was.
- Uses `watchPosition` and keeps the most accurate reading, stopping at 8 m or after 20 seconds from the first reading (`GOOD`, `LIMIT`).
- `formats()` holds the copy-ready versions, one row each: AI chat sentence, map link, plus code, DMS, decimal minutes, spreadsheet, GeoJSON (longitude first), GPX. The main Copy button gives plain "lat, lon" for Google Maps.
- Nothing is stored or sent. Google only gets the position if the map button is tapped.
- Location needs https. Inside a Claude artifact it is blocked, so there (framed and refused) it shows a labelled example.
- Noindex, not linked from any index.
