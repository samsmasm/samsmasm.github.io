# Where am I, `/whereami`

One button that gives the phone's exact position: latitude and longitude (6 decimals), degrees, minutes and seconds, accuracy, altitude, copy, and a Google Maps link. For Sam to use on his phone.

Two tabs: **Coordinates**, and **Compass and sun** (`#sun`): a live compass dial that turns with the phone, with sunrise, sunset and the sun's path marked for any day.

- `index.html` plus `sky.js` (sun position, rise and set, magnetic correction from WMM 2025, good to the end of 2029), no libraries or fonts. Change `?v=` on the `sky.js` script tag when you edit it (4h cache). Run `node whereami/test/run.js` before committing.
- The sun is always worked out from the phone's own position, never a set city. Phones report magnetic north; `reading()` adds the correction for where you are. iPhones need `requestPermission()` straight after a tap.
- The Claude artifact copy has only the first tab (location is blocked there).
- Own nautical chart look, not AESTHETIC.md: Sam saw it as a Claude artifact and asked for it to go up as it was.
- Uses `watchPosition` and keeps the most accurate reading, stopping at 8 m or after 20 seconds from the first reading (`GOOD`, `LIMIT`).
- `formats()` holds the copy-ready versions, one row each: AI chat sentence, map link, plus code, DMS, decimal minutes, spreadsheet, GeoJSON (longitude first), GPX. The main Copy button gives plain "lat, lon" for Google Maps.
- Nothing is stored or sent. Google only gets the position if the map button is tapped.
- Location needs https. Inside a Claude artifact it is blocked, so there (framed and refused) it shows a labelled example.
- Noindex, not linked from any index.
