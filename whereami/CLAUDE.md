# Where am I, `/whereami`

One button that gives the phone's exact position: latitude and longitude (6 decimals), degrees, minutes and seconds, accuracy, altitude, copy, and a Google Maps link. For Sam to use on his phone.

- Single self-contained `index.html`, no libraries or fonts. Own nautical chart look, not AESTHETIC.md: Sam saw it as a Claude artifact and asked for it to go up as it was.
- Uses `watchPosition` and keeps the most accurate reading, stopping at 8 m or after 20 seconds from the first reading (`GOOD`, `LIMIT`).
- `formats()` holds the copy-ready versions, one row each: AI chat sentence, map link, plus code, DMS, decimal minutes, spreadsheet, GeoJSON (longitude first), GPX. The main Copy button gives plain "lat, lon" for Google Maps.
- Nothing is stored or sent. Google only gets the position if the map button is tapped.
- Location needs https. Inside a Claude artifact it is blocked, so there (framed and refused) it shows a labelled example.
- Noindex, not linked from any index.
