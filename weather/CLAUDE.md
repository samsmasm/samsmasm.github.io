# Weather, `/weather`

Sam's daily weather app. **Wet bulb is not the point of this page.** It started as "Wet Bulb Range" (a heat league table), which kept wet bulb at the front long after the page became a general weather dashboard. On 2026-12-13 Sam asked for it to be his everyday weather app: a quick, readable look at the top, data rich further down. Wet bulb is now one measure among several. Do not give it pride of place again.

Single static file: `index.html` (CSS, markup and one script in an IIFE). No build step, no backend, no API key. Deploys on push to `main` like the rest of the repo, so follow the root `CLAUDE.md`. Keep it off the public index (`index.html`, `/tools`, `/experiments`) until Sam decides where it goes. Add files by name, never `git add -A`.

GoatCounter (samsmasm.goatcounter.com, standard snippet before `</body>`) counts page loads as `/weather/`.

## What Sam wants (2026-12-13)

- **Top of the page = quick glance** for the last city viewed: temperature now and feels like (big), today's low to high, humidity, dew point, wet bulb, UV, wind, gusts, and the next 12 hours. Then 7 days.
- **City choice is a dropdown** (2026-12-25): the city's name opens it, with the search box and the saved cities inside. Never put a city list between two blocks of the same city's weather again.
- **Say each figure once** (2026-12-25). Sam found the page repeated itself before and after the city list. No tomorrow line and no "Day summary" card: 7 days and the model table have those.
- **Why it exists:** he doesn't trust forecasts for Vietnam. He wants the averages, not dumbed down, and to see how the models differ from them.
- **Below = model by model.** If something looks off, he scrolls down and compares what each model says.
- **Agreement is stated, in four steps** (Sam asked for this 2026-12-25, replacing the earlier "no verdicts" rule for agreement): agree, mostly agree, partly disagree, disagree, always beside the plain statistic (typical gap from the average). `AGREE` holds the cut-offs. They are the quarter marks of real spreads across 40 cities and 7 days, measured 2026-12-25 (one winter week, so worth rerunning in another season: open `/weather/tests/agreement.html` on the live site and read the 25%, 50% and 75% columns). Still do not add comfort words, "best time to go out" or invented heat levels. Show numbers, ranges across models and counts of models. Standard published scales (WHO UV, US AQI) are fine as colour bands.
- **Never show example (made-up) values as weather** at the top or in the model cards. If there is no live data, say so; if there are saved figures, show them faded with their age.

## Page layout

0. **City bar** (`#citybar`): the name is a button (`#cityBtn`) that opens `#cityPanel`: `#find`, `#findList`, and the saved cities (`#prows`, `renderPlaces`: local time, now, feels like, high/low, rain 12 h). ☆ Save (`#saveBtn`) sits beside it. `openCity`/`closeCity`; on a phone the search box isn't focused when there are saved cities, so the keyboard doesn't cover them.
1. **City now** (`#glance`, `renderGlance`): big average temperature and feels like with the model range, today's low to high, 6 fact tiles, then the hourly graph (`hoursHTML`, `stripSVG`), which swipes sideways: next 12 hours, tomorrow, the day after. Never further, because Sam finds time-of-day forecasts meaningless beyond that. All three share one scale. (Each has a rain sentence and hour, temperature and feels like as numbers and as lines (same colours as the temperature chart), average rain bars, models with 0.1 mm+), then the status line.
2. **Next 7 days** (`#week`, `renderWeek`): each row is a button; tapping it opens that day in the model table (`setDay`).
3. **Model by model** (`#fcBox`, `renderForecast`): day picker for all 7 days (`fcUI.day`, separate from the city table's `state.day`), then `modelTable`: average, each model, spread (highest minus lowest) for high, low, feels like, rain, gusts, with a Figures / Difference switch (`fcUI.diff`, difference from the average). Tapping a model follows it through the charts (`fcUI.focus`). `agreeHTML` under the table gives the agreement statements. Charts below for the first three days only (hourly, then 3-hour blocks): rain by model, temperature (a thin line per model), sun, strips.
4. **Folded away:** the 152-city table (`<details id="extras">`, state `xopen` in `wbr`, its 10 requests only load once opened), then how to read the page and the sources (`#notes`, `HOWTO`). The Open-Meteo credit line stays visible at the bottom (licence).

## Data and refresh

Open-Meteo (free, no key, **non-commercial use only**, CC BY 4.0, keep the attribution in the notes). Limits: 600 calls a minute, 5,000 an hour, 10,000 a day. Browser requests are allowed from any site.

- **City forecast** (`fcUrl`, `parseFc`): 8 models (`ecmwf_ifs025`, `gfs_seamless`, `icon_seamless`, `gem_seamless`, `jma_seamless`, `meteofrance_seamless`, `ukmo_seamless`, `cma_grapes_global`), hourly, `forecast_days=7`, plus daily `temperature_2m_max/min`, `apparent_temperature_max`, `precipitation_sum`, `wind_gusts_10m_max`, `sunrise`, `sunset` (`WEEKV`, stored as `fc.week`). Hourly arrays are cut to 72 hours (the model cards and the top use those); the 7 days come from the daily figures. Plus the air quality request (`aqUrl`: PM2.5, US AQI, CAMS UV). One pair per city: the top city and every saved city.
- **Refresh:** `tick` runs every minute and when the page becomes visible again; `fcLoad` only refetches after 10 minutes (2 minute back-off after a failure). After each load `afterFc` redraws the top and stores the computed top figures (`glanceOf`) in `localStorage` key `wx-glance` (top city and saved cities only), shown faded with their age if a later load fails (kept up to 24 h).
- **City table** (folded): 10 requests of 15 cities (4 models, 3 days), cached in `wbr-live4` for 10 minutes, refetched by `tick` when older and the section is open.
- **Queue:** every request goes through `NET`/`getJson` (at most 3 in flight, 429 retried with back-off). Open-Meteo returns 429 "Too many concurrent requests" otherwise. Do not bypass it with a bare `fetch`.
- Known gaps: UV only from GFS plus CAMS; JMA has no gusts, shortwave or CAPE; UKMO shortwave stops partway through day 3. Gaps are left out of averages and ranges, never counted as zero.

## How the numbers are made

- Top figures: average across models at the current local minute (interpolated, `atNow`), with lowest and highest model. Day figures all come from `dayOf`/`dayStat`, so the 7 days, the table and the top agree: each model's max/min/total over the local day from its hourly figures for the first three days (its daily figure if hours are missing), daily figures after that. Tiny negative rain from a model is set to 0 (`noNeg`). Rain: each model's total over the period; "expects rain" = 1 mm or more (`WET`), 0.1 mm in a single hour in the strip.
- City table: each day at its **hottest hour** (highest median feels like across the 4 models). Changed from the peak wet bulb hour on 2026-12-13.
- Wet bulb: Stull (2011) only. Plain wet bulb, not WBGT.
- **Rain in the model cards is deliberately not just averaged** (Sam's call): stacked bars show each model's share, plus 6-hour totals, a dot per model and a per-model view. Do not collapse this into one average.
- Removed 2026-12-13 as verdicts: the "Heat level" strip (thresholds Claude made up), the best/hardest three hours, and the "sources agree / disagree" line.

## Code map (all in `index.html`)

- `RAW` city list (name, country, search words, lat, lon, example-mode guesses): the 152 cities for the table. The finder (`#find`) matches these first, then any place from the Open-Meteo geocoding API (`geocoding-api.open-meteo.com`, debounced, through `getJson`). A place found that way becomes a `custom` city (id `g<geonameId>`, kept in `localStorage` `wx-custom` while it is saved or at the top) and works everywhere except the table.
- State in `localStorage` key `wbr`: `city` (the top city), `places`, `sort`, `xopen`. `topCity()` is the city at the top. `refreshView()` redraws top, model cards and table.
- Top: section `/* ---------- top of the page ... */` near the end: `glanceOf`, `glanceFor`, `afterFc`, `strip12`, `renderGlance`, `renderWeek`, `renderTop`, `refreshLive`, `tick`. `renderPlaces` sits with the finder code.
- Model cards: section `/* ---------- forecast detail for the selected city ---------- */`: `exFc`, `parseFc`, `fcLoad`, `across`/`agg`, `rainSVG`, `tempSVG`, `sunSVG`, `stripsSVG`/`stripRows`, `renderForecast`, `tipFor`. Explanations live in the folded notes (`HOWTO`), not on the charts.
- City table: `COLS`, `rowStats`, `renderLeague`, `parseDays`, `loadLiveAll`, `calc`, `wbOf`.
- `?demo` in the URL lets the top and model cards use the simulated example forecast (`exFc`), for looking at the layout offline. Without it they never do.

## Design

Does **not** follow `AESTHETIC.md`: Barlow Condensed and IBM Plex, pill buttons, grey cards, system dark mode. Restyling is a possible later job. Keep the data-viz encoding: every model colour carries a letter (E, G, I, C, J, F, U, M), no meaning rests on colour alone. Sam uses it on his phone: one column, must work at 360px with no sideways scroll. From 1000px the top is two columns (now left; 7 days right) and the model cards form a grid.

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
