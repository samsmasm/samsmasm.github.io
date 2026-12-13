# Weather, `/weather`

Sam's daily weather app. **Wet bulb is not the point of this page.** It started as "Wet Bulb Range" (a heat league table), which kept wet bulb at the front long after the page became a general weather dashboard. On 2026-12-13 Sam asked for it to be his everyday weather app: a quick, readable look at the top, data rich further down. Wet bulb is now one measure among several. Do not give it pride of place again.

Single static file: `index.html` (CSS, markup and one script in an IIFE). No build step, no backend, no API key. Deploys on push to `main` like the rest of the repo, so follow the root `CLAUDE.md`. Keep it off the public index (`index.html`, `/tools`, `/experiments`) until Sam decides where it goes. Add files by name, never `git add -A`.

GoatCounter (samsmasm.goatcounter.com, standard snippet before `</body>`) counts page loads as `/weather/`.

## What Sam wants (2026-12-13)

- **Top of the page = quick glance** for the last city viewed: temperature now and feels like (big), the other "how it feels" measures (humidity, dew point, wet bulb), today's high and low, rain in the next 12 hours, UV, wind, a next-12-hours strip, and a line for tomorrow. Then his saved cities, then 7 days.
- **Below = model by model.** If something looks off, he scrolls down and compares what each model says.
- **No verdicts from the page.** Sam judges model agreement himself. Do not add "sources agree closely", confidence labels, comfort words, "best time to go out" or invented heat levels. Show numbers, ranges across models and counts of models. Standard published scales (WHO UV, US AQI) are fine as colour bands.
- **Never show example (made-up) values as weather** at the top or in the model cards. If there is no live data, say so; if there are saved figures, show them faded with their age.

## Page layout

1. **City now** (`#glance`, `renderGlance`): big average temperature and feels like across the 8 models, with the model range; 9 fact tiles (each average with lowest to highest model); "Next 12 hours: N of 8 models expect 1 mm or more"; the 12-hour strip (`strip12`: hour, temperature, feels like, rain bar = average mm/h, models with 0.1 mm+ that hour, night shaded); tomorrow's line; a status line (models, updated time and age). ☆ Save is here (`#saveBtn`).
2. **Your places** (`#prows`, `renderPlaces`): one row per saved city with local time, temperature now, feels like, today's high/low, rain in the next 12 hours and models with 1 mm+. Tap a row to put it at the top. "Find a city" box below.
3. **Next 7 days** (`#week`, `renderWeek`): bar from average low to average high, thin line from coldest to hottest model, feels-like max, rain total with models with 1 mm+ and the model range. Uses each model's daily figures; fewer models reach the later days (Meteo-France stops early), shown in the "x/n" count.
4. **Model by model** (`#fcBox`, `renderForecast`): the existing detailed cards for the top city: day summary, rain by model, temperature/feels like/wet bulb, sun, strips (storm energy, gusts, dew point, UV, cloud, air quality). Today, tomorrow, day after.
5. **Folded away** (`<details id="extras">`, state `xopen` in `wbr`): the 152-city table (`#league`), with a day picker. Wet bulb is only a column there, a top fact tile and a line in the model cards' temperature chart. No wet bulb section, no game (both removed 2026-12-13), and no page header text (a visually hidden `<h1 class="sr">` remains). The table's 10 requests only load once the section is opened.

## Data and refresh

Open-Meteo (free, no key, **non-commercial use only**, CC BY 4.0, keep the attribution in the notes). Limits: 600 calls a minute, 5,000 an hour, 10,000 a day. Browser requests are allowed from any site.

- **City forecast** (`fcUrl`, `parseFc`): 8 models (`ecmwf_ifs025`, `gfs_seamless`, `icon_seamless`, `gem_seamless`, `jma_seamless`, `meteofrance_seamless`, `ukmo_seamless`, `cma_grapes_global`), hourly, `forecast_days=7`, plus daily `temperature_2m_max/min`, `apparent_temperature_max`, `precipitation_sum`, `sunrise`, `sunset` (`WEEKV`, stored as `fc.week`). Hourly arrays are cut to 72 hours (the model cards and the top use those); the 7 days come from the daily figures. Plus the air quality request (`aqUrl`: PM2.5, US AQI, CAMS UV). One pair per city: the top city and every saved city.
- **Refresh:** `tick` runs every minute and when the page becomes visible again; `fcLoad` only refetches after 10 minutes (2 minute back-off after a failure). After each load `afterFc` redraws the top and stores the computed top figures (`glanceOf`) in `localStorage` key `wx-glance` (top city and saved cities only), shown faded with their age if a later load fails (kept up to 24 h).
- **City table** (folded): 10 requests of 15 cities (4 models, 3 days), cached in `wbr-live4` for 10 minutes, refetched by `tick` when older and the section is open.
- **Queue:** every request goes through `NET`/`getJson` (at most 3 in flight, 429 retried with back-off). Open-Meteo returns 429 "Too many concurrent requests" otherwise. Do not bypass it with a bare `fetch`.
- Known gaps: UV only from GFS plus CAMS; JMA has no gusts, shortwave or CAPE; UKMO shortwave stops partway through day 3. Gaps are left out of averages and ranges, never counted as zero.

## How the numbers are made

- Top figures: average across models at the current local minute (interpolated, `atNow`), with lowest and highest model. Today/tomorrow highs and lows: each model's max/min over the local day, then averaged. Rain: each model's total over the period; "expects rain" = 1 mm or more (`WET`), 0.1 mm in a single hour in the strip.
- City table: each day at its **hottest hour** (highest median feels like across the 4 models). Changed from the peak wet bulb hour on 2026-12-13.
- Wet bulb: Stull (2011) only. Plain wet bulb, not WBGT.
- **Rain in the model cards is deliberately not just averaged** (Sam's call): stacked bars show each model's share, plus 6-hour totals, a dot per model and a per-model view. Do not collapse this into one average.
- Removed 2026-12-13 as verdicts: the "Heat level" strip (thresholds Claude made up), the best/hardest three hours, and the "sources agree / disagree" line.

## Code map (all in `index.html`)

- `RAW` city list (name, country, search words, lat, lon, example-mode guesses): the 152 cities for the table. The finder (`#find`) matches these first, then any place from the Open-Meteo geocoding API (`geocoding-api.open-meteo.com`, debounced, through `getJson`). A place found that way becomes a `custom` city (id `g<geonameId>`, kept in `localStorage` `wx-custom` while it is saved or at the top) and works everywhere except the table.
- State in `localStorage` key `wbr`: `city` (the top city), `places`, `sort`, `xopen`. `topCity()` is the city at the top. `refreshView()` redraws top, model cards and table.
- Top: section `/* ---------- top of the page ... */` near the end: `glanceOf`, `glanceFor`, `afterFc`, `strip12`, `renderGlance`, `renderWeek`, `renderTop`, `refreshLive`, `tick`. `renderPlaces` sits with the finder code.
- Model cards: section `/* ---------- forecast detail for the selected city ---------- */`: `exFc`, `parseFc`, `fcLoad`, `across`/`agg`, `rainSVG`, `tempSVG`, `sunSVG`, `stripsSVG`/`stripRows`, `renderForecast`, `tipFor`. Explanations live in the one "How to read these charts" card (`HOWTO`), not on the charts.
- City table: `COLS`, `rowStats`, `renderLeague`, `parseDays`, `loadLiveAll`, `calc`, `wbOf`.
- `?demo` in the URL lets the top and model cards use the simulated example forecast (`exFc`), for looking at the layout offline. Without it they never do.

## Design

Does **not** follow `AESTHETIC.md`: Barlow Condensed and IBM Plex, pill buttons, grey cards, system dark mode. Restyling is a possible later job. Keep the data-viz encoding: every model colour carries a letter (E, G, I, C, J, F, U, M), no meaning rests on colour alone. Sam uses it on his phone: one column, must work at 360px with no sideways scroll. From 1000px the top is two columns (city left; places and 7 days right) and the model cards form a grid.

## Testing

From `tests/`: `npm install jsdom --no-save` (never commit `node_modules`), then:
- `node top.js`: the top, places, 7 days and model cards with a fake Open-Meteo (`fake.js`, any models, hourly and daily, times from local midnight today), then offline with and without saved figures. Checks no NaN/undefined, no verdict words, no example values, the game keeps the top city. About 20 seconds.
- `node run.js`: the city table (rows, sorting, filter, day change, row click puts the city at the top; opens the folded section first).
- `run2.js` is out of date (looks for `.fcres`/`.fclead`, removed in October).
To test against the real API in jsdom, give the page a `fetch` that drops the `signal` option. None of this replaces a look at the real page on a phone.

## Ideas not built

- Real airport observations (e.g. Tan Son Nhat for HCMC) next to the model "now". Probably needs a small relay (Cloudflare Worker) for METAR; check CORS first.
- Install to the phone home screen (web app manifest and icon).
- Rain column in the city table; weighting models by recent skill; UTCI or WBGT.
