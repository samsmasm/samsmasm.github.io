# Walks, `/walks`

Maps of historic places on today's streets. Each one has a route, a story for every stop, old photographs, and a source after every fact. Static pages, no accounts, nothing stored. Started 2026-12-26 as a prototype. Sam wants to add more places and features.

| Folder | What | How |
|---|---|---|
| `hue/` | The Battle of Huế, 1968 | On foot, 6.6 km, 14 stops |
| `southsaigon/` | Old District 7 and Nhà Bè, several periods | By motorbike, 23 km, 12 stops |
| `devonport/` | Devonport, Auckland, about 1350 to 1994 | On foot, 10.7 km, 25 stops, longer stories |
| `auckland/` | Auckland: what happened here | One map of 113 events with filters, and a walk maker. See "The Auckland map" below |

| `hcmc/` | Ho Chi Minh City | City page: 153 places, 134 on the map, most not checked yet |
| `huecity/` | Huế | City page: the 22 mapped places of the Huế walk |

The front page is `/walks/`, a list of cities and nothing else. All of it is noindex and not linked from the homepage, `/tools` or `/find`. Leave it that way until Sam says otherwise.

## Cities first (Sam, 2027-01-01)

- **Front page:** only a list of cities. **City page:** opens on a map of all its dots, so people can wander. Planned walks are a folded list on that page.
- **No new planned walks yet.** Sam wants to think about them first. His ideas: a crime walk, an everything walk, a District 1 walk, a District 7 walk. The three finished walks are listed under their cities.
- **How it works:** `city.js` and `city.css` are shared by every city page (they were `auckland/map.js` and `map.css`). `cities.py` holds each city's name, first view, filters, planned walks and notes. `build_cities.py` builds Ho Chi Minh City and Huế; `auckland/build.py` builds Auckland. Only Auckland has a walk maker (it needs a `graph/`).
- **To add a city:** a folder with an `index.html` copied from `hcmc/`, an entry in `cities.py`, and its places in `build_cities.py`.
- **Dots:** zoomed out they are small and group only when they nearly touch, because Sam wants to see all of them.
- **Choices Claude made, not confirmed:** Huế's city page is at `/walks/huecity/`, so that links to the walk at `/walks/hue/` still work. The first view of Ho Chi Minh City covers District 1 to Chợ Lớn; the District 7 dots are just off it to the south-east.

## The Auckland map (built 2026-12-26, first version)

Sam said go on 2026-12-26: a map for Auckland with filters, and a walk of a chosen length from any start that joins up as many places as it can.

- **What is on it:** 113 events: 33 of the Māori history events, 59 from the crime research and 21 of the 25 Devonport stops. The map shows only researched events, never leads. Say so whenever the numbers come up: Sam was surprised that the 80 crime leads were missing from the first version.
- **Sensitive events stay off** (Sam, same day): when in doubt leave it out, and list it in `auckland/confirm-later.md`. Nothing on that list goes on the map until he says yes.
- **To add or change an event:** research it in `events-*.md`, then give it an entry in `auckland/build.py` (position, year, tags, and public wording for the place, the doubts and what is there now). Run `python3 walks/auckland/build.py`. Facts are copied from the `.md` word for word. Facts that rest only on Wikipedia are dropped. The build stops if an event is held back or a position differs from the checked one. Devonport stories come from `devonport/walk.json`, so rebuild after changing them. A new research file (crime) needs its own reader in `build.py`, like `maori()`.
- **Walk maker:** `auckland/route.js`. It runs on the visitor's own phone, so their location is never sent anywhere. Up to 11 places in reach it tries every order; above that it uses a quick search that matched the exact answer in all 60 test cases. It counts places, then prefers starred ones, then the shorter walk. 1 to 15 km, back to the start or ending anywhere. It never uses the ferry, and it knows nothing about hills or closed gates.
- **Streets:** `auckland/graph/`, 2 MB in 310 tiles, made by `python3 walks/tools/graph.py auckland 174.42 -37.32 175.12 -36.42` (about 90 seconds). It covers Pūhoi to Pukekohe. Motorways, private roads, driveways and car park lanes are left out.
- **Choices Claude made, not yet confirmed by Sam:** everything shows by default, with a "Best stories only" button (his idea was starred first; with 104 pins, worth asking again); a tag becomes a filter at 5 events, not 10; picking two kinds shows events with either; the stars and tags on the Devonport stops.
- **Test:** `node walks/auckland/test/route.js` and `node walks/auckland/test/page.js`. `stamp.py` raises its version numbers too.
- **Crime events** are read whole from `events-crime.md` (place, line, doubts, tags), so edit them there. `C` in `build.py` only lists which numbers to show and their ids.
- **Several events at one spot** (three hangings at Queen and Victoria Streets, four prison stories) stand in a ring around it when you are close in. The walk maker counts stories, not places.
- **Next:** finish the crime research (see First batch: crime). Fix the Rīria pin.

## The plan for the database (2026-12-26)

Items marked *(proposed)* are Claude's suggestions that Sam has not confirmed.

**The idea.** A database of hundreds of sourced events and sites across a city, each with a position, dates and many tags. All of them show on one map that can be filtered. Later, the site could build a walk from the filters, a starting point and a length of time. Auckland first, Ho Chi Minh City after it works.

### How it is stored

- **Places and events are separate records.** A place holds the location. An event holds the date, tags, story and sources, and points to a place. Where a current stop has two events, split them.
- **One pin per place.** A filter picks events; the map shows one pin for each place with a match, and opening it lists the matches. Pins very close together also group.
- *(proposed)* Group pins that overlap on screen and separate them on zooming in. On a walk, group places within 30 to 40 metres, with an override where a cliff or busy road lies between them.
- *(proposed)* Plain files in the repo, no server: 500 stops would be about 1.6 MB.
- *(proposed)* Each event also keeps the saved source text, a short and a long story, a visit time, and how sure we are of the facts.

### Locations

**These rules are Sam's and apply to every theme.**

- **Papers Past works well for this.** The day page (`/newspapers/press/1975/09/24`) lists every article. Article numbers often follow that order, so the 32nd item is `CHP19750924.2.32`, but check the title. A page address (`/newspapers/nz-truth/1925/03/28/6`) fetched with links on gives the article numbers for that page.
- **Hunt for the address.** Do not settle for the first report. Read the full text, not the search extract, then look for the same event in other papers, which often give the number or corner. Look for neighbouring shops, hotels, chase routes and the people's own addresses, then try an old street directory, electoral roll or map.
- **How exact is enough for the map:** a number or corner is best, a street alone is fine, a suburb alone ("Ponsonby") is too broad. An area is fine only if the event or place really filled it, such as a riot in a square or a pā on a hill.
- **Too broad or unknown: store it, don't map it.** Keep the event in the database with its sources, tagged **do not publish**, and note what was tried. Come back to the good stories later. Never guess a pin to get one onto the map.
- **Worked-out spots:** mark them "inferred", show the likely stretch, not a sharp pin, and say on the page how it was worked out. If the clues don't narrow it down, leave it as street only and say so on the page. Street numbers and street names may have changed since.
- **Pin where it happened, not where it was tried.** A court counts only if the event took place in the court itself, such as Te Mania being snatched from it in 1844. A hanging is pinned where the hanging was.

**Checking pins.** The Rīria pin in Devonport says it is on the edge of a block but is about 50 m outside it. To stop that happening again *(all proposed)*:

- Store the kind of location: exact spot, building, street, area or unknown. Draw an area as an area, with a hollow pin in the middle.
- Keep "where it happened" apart from "where to stand".
- Store the source's own location words beside the position.
- A script compares every pin with those words, using OpenStreetMap: inside the block, at the corner, on the street. A failure stops the event being published. Do not rely on an LLM to judge coordinates.
- **Where positions come from when Nominatim and Overpass are blocked** (they are in Claude's cloud sessions): Overture Maps, on `overturemaps-us-west-2.s3.us-west-2.amazonaws.com`. It carries OpenStreetMap features and New Zealand's official address points. Prefer the building or land outline, or the address point. Its business points can be hundreds of metres out (Pūkaki Marae was). Check that no pin sits on or beside burial land, which is in the same data.
- Run this on all 25 Devonport stops when they go into the database.

### Tags

Tag generously while the source is open. Sam would rather delete tags later than add them. Every event can have many. Write a one-line rule for each tag before research starts, and show a tag as a filter only when about ten events have it.

- **Themes to research:** Māori history, crime, war, protest, ghost stories and legends (always marked as legend), disasters.
- **Protest** includes activism and social change, such as women's suffrage. Rule *(proposed)*: people trying to change something, or the moment it changed.
- **Death** is checked on every event, not researched as a theme. Rule *(proposed)*: someone died here. War does not automatically mean death.
- **Also check on every event:** still visible, altered or gone; period (from the date); indigenous or colonial; building or event; women's history; Pasifika, Chinese, Dalmatian and other communities; children; certainty.
- **Watch for:** work and industry, disease and medicine, sport and entertainment, Crown and government, famous people, firsts and records, disputed, name origins, land and shoreline, ships and harbour, transport, religion, schools and childhood, scandal and hoaxes, science and invention, arts, music and film, food, drink and pubs, LGBTQ+ history, animals.
- **For visits:** free, street view only or private; step-free; plaque; good photo or then-and-now pair; grim content.
- **Other:** a free note for anything that fits no tag. If the same note keeps appearing, make it a tag.

### Starred and wider

Sam's idea (2026-12-26): the map shows **starred** events by default. A wider search adds all the others. This keeps the first view short and good, and still has plenty for people who want more.

The details below are *(proposed)*:

- A star means a strong story, a good place to stand and a solid source. It is not a rating of certainty or importance.
- Both levels meet the same rules for sources, places and checking. The wider ones get a shorter story, not a lower standard.
- About one in three is starred, spread across themes and areas so that each filter has some.
- If a filter finds only a few starred events, show the wider ones as well and say so.
- A starred pin with wider events at the same place says how many more there are.
- Walks choose starred events first, then fill gaps with wider ones.

### Checking

There will be too many for Sam to check, so other LLMs do it. Give the checker one claim and the saved source text and ask whether the text supports it. Never ask from memory. Serious claims need two independent sources. Sam sees only disagreements and sensitive items. Māori history needs iwi sources where they exist, and leaves out places iwi would not want publicised.

### Order of work *(proposed)*

1. Research one theme in small batches, starting with crime (started, see below).
2. Set up the records and the pin check. Move the Devonport stops in.
3. One Auckland map with filters and no route.
4. More themes, up to about 100 events around central Auckland. Then measure the errors and time per event before going further.
5. Walks: automatic walks are built (see "The Auckland map"). Choosing the stops yourself is not.

The three existing walks stay as they are.

### First batch: crime (rules agreed by Sam 2026-12-26)

**Status (2026-12-27):** 80 leads in `auckland/leads-crime.md`, researched into `auckland/events-crime.md`: 59 ready and on the map, 22 held, each with its reason and the next page to open. The North Shore leads (71 to 76) are done. Still to do, nearly all on Papers Past: (a) the held ones that only need a page read (9, 44, 46, 71) or a building found (80); (b) reread facts that came through a summarising tool, and the dynamic-rsnz links in 16, 17, 50, 58, 65; (c) hangings of Bowden 1852, Marsden and White 1856; (d) more finds for the centre and inner suburbs. **Reading limits:** on 2026-12-27 Papers Past answered TinyFish with a "confirm you are a real person" check after about 25 pages, several at a time. Don't go round it: stop, and next time ask for one or two pages at a time. Its search pages (`/newspapers?query=...&start_date=dd-mm-yyyy&end_date=...`, links on) open too and give article numbers. TinyFish opens Papers Past in full but has a daily free limit (resets 00:00 UTC); WebFetch only summarises, allows about 100 pages an hour across all agents, and Papers Past blocks it. Do not send eight agents at once: they used up both in minutes. Since the starred and wider idea, a lead stays in unless he says no. Research the starred ones first and in full, then the others with shorter stories.

- **Area and dates:** central Auckland, about 3 km around Queen Street, 1840 to 1996. Sam: 30 years is long enough ago. This area is only the start; it grows to the rest of Auckland afterwards. Batch 2 (same day) covers the isthmus, Devonport, Northcote and the older North Shore.
- **Leads first:** about 40 one-line leads (what, when, where, one source, how exact the place is). Sam says yes or no. Then research about 15 fully.
- **Must have all three:** a place exact enough for the map (see Locations; if not, store it unpublished); a source we can open, ideally a newspaper or court report from the time; an outcome or a dispute we can describe fairly.
- **And at least one of:** it changed something (a law, policing, hanging); it shows what the city was like then; it is a surprising story; there is something to see today.
- **Mix:** murders are no more than about half. Include theft, fraud, smuggling, sly grog, riots, escapes, and things that were crimes then and are not now.
- **Leave out:** sexual crimes with a named victim, child victims unless the case changed something (Sam made exceptions for the Ōtāhuhu murders and Elsie Walker), naming anyone as guilty who was not convicted, and private homes where the exact number adds nothing.
- **After 1996:** only crimes of national importance, such as the Rainbow Warrior bombing.

### Māori history (started 2026-12-26)

Sam has said crime has enough leads to start with (80, in `auckland/leads-crime.md`). See its status above.

- **Status:** 74 leads in `auckland/leads-maori.md`. Sam kept them all (2026-12-26). 54 are researched in `auckland/events-maori.md` (every starred mainland lead, the unstarred ones near the city, and the outer mainland), 41 ready to map and 13 held back. That file is the pattern for a researched event: status, place, position, facts with a source each, doubts, what is there now, tags. Left near the city: 9, 24 and 39, which have no place good enough. Every fact in the first 42 was checked a second time against its source on 2026-12-26 (the 12 outer mainland ones were compared with their sources once, while writing), by the same model that researched them, not a different one. Map positions were added the same day for all 41 ready events: 20 are an exact place, corner or street, and 21 are an area or an inferred stretch (1, 2, 4, 5, 6, 17, 18, 19, 21, 23, 26, 28, 32, 35, 40, 46, 48, 51, 63, 71, 72), to be drawn hollow. The rock memorial (2) could be on any part of about 260 m of the red fence, so it needs a photo or a visit. Still to do before a map: better sources for the 8 facts that rest on Wikipedia (listed at the top of the file). Event 63 needs a Ngāti Rongo or Ngāti Manuhiri account before it is published. The mainland leads are finished. Left for later: the island leads, and new searches for the areas in the list's Gaps section (only when Sam asks).
- **Area: focus on the mainland, closest to the city first** (Sam, 2026-12-26, after seeing the list: the net was "very wide"). Keep the island and far-out leads already found, but don't search for more there yet. The first list covered the whole region (Sam: "not just in central Auckland"). Claude took that as the council area: Kaipara, Mahurangi, Waitākere, Manukau, Franklin, Clevedon and the Gulf islands. Pōkeno and Kaiwaka are outside.
- **Work as for crime,** with the same location rules (see Locations): a numbered list of leads first, in `auckland/leads-maori.md`, with stars, sources and how exact each place is. No start date. Then full research.
- **Sources:** iwi first, then Waitangi Tribunal reports and Te Ara, newspapers last.
- **More than one account:** several iwi have ties to the same places and tell their histories differently. Show both.
- **Areas more than pins:** pā, gardens and villages covered whole hillsides.
- **Leave out** burial places and anything iwi would not want publicised. If an iwi calls the ground a wāhi tapu (sacred place), hold the event until they have been asked, even when the place is known (Burtt's farm, event 42). A church pin may sit in a churchyard only if the church itself is the story; pin the building and have people stand on the road (Pukekohe East, event 41). Check viewing spots against burial land too, and don't write down why one was dropped, because this repo is public.
- **"By tradition"** marks the older stories. Keep them apart from the ghost stories and legends tag.
- **Already in the crime leads, tag these too:** 1, 3, 4, 5, 6, 37, 43, 44, 68, 70. Rua Kēnana's trial (11) was dropped from crime and could return here.
- **Best sources so far: the historical accounts in iwi settlement deeds and Acts.** They give dates, names and places, agreed by the iwi and the Crown. Each is one iwi's account, so look for the neighbours' too. The PDFs open at whakatau.govt.nz, not at www.govt.nz. The Acts are at legislation.govt.nz. The Waitangi Tribunal reports open at forms.justice.govt.nz. Te Ara, NZHistory and Auckland Council PDFs refuse Claude's tools; don't go round that, use the sources they cite.

**Then:** protest (quickest, about ten leads already in the crime list), disasters, war, ghost stories and legends.

## Ho Chi Minh City, District 1 and around it (started 2026-12-31)

**On the site since 2027-01-01.** Sam asked for all of them to be up so he can see them. This is an exception to "only researched events on the map", for this city only. Every one says "Not checked yet" until its facts have been read again at the source. Never drop that label to tidy up.

- **The list is `hcmc/places.json`**, one place a line, edited by hand. Then run `python3 walks/build_cities.py`. Set `"checked": true` when a place is fully checked. The stops of the southern Saigon ride are added from its `walk.json` and count as checked.
- **Numbers** (`n`) match the lead lists: 1 to 60 District 1 (`hcmc/leads-d1.md`), 61 to 99 around it (`hcmc/leads-around-d1.md`), 101 to 152 Chợ Lớn. Gaps are deliberate: leave them, and ask Sam before filling one. Number new ones from 153.
- **Civilian deaths are not a reason to leave a place out. They should be recognised** (Sam, 2027-01-01). An event that Vietnam officially honours can go in. Burial places can go in here too: pin the best guess and say that it is disputed. The Māori history rule on burial places has not changed.
- **Positions** were worked out on 2027-01-01 from Overture Maps (buildings, corners, address points), never from memory. 17 places have no exact spot and are listed under the map. Pins near an old house number (16, 113, 114) say so.
- **Next:** check the facts, starred ones first; find the 17 missing spots; walk it. More detailed notes on the starred places are kept outside this repo, so ask Sam.
- **Choices Claude made, not confirmed:** the tags and areas, the old district names, which pins count as exact.
- **Both sides:** Vietnamese official accounts and American ones differ on numbers and names. Give both.
- **Street names changed two or three times.** The old names are at the top of the lead list. House numbers may have changed too, so don't trust an old number without a second source.
- **Good sources:** historicvietnam.com (Tim Doling, address by address), saigoneer.com, history.state.gov, indochine.uqam.ca, and the Vietnamese papers (tuoitre.vn, thanhnien.vn, vnexpress.net, sggp.org.vn). TinyFish opens all of them, and its search shows extracts. Doling's posts are about ten years old, so check that a building still stands.

## Start of a session

1. Read this file. The repo's own `CLAUDE.md` still applies: `git pull` first, commit only named paths (never `git add -A`), update the tracker in the same commit.
2. Read `southsaigon/build.py` before writing any text. It is the best example of the tone, the length and how sources are given.
3. In a cloud session, get the repo with `add_repo` (samsmasm/samsmasm.github.io, push access) and make a shallow clone. Pushing to `main` puts it live.
4. For a new place, show Sam a list of possible stops first and wait for his yes or no on each (step 1 below). After that he does not want to be asked questions or led. Make sensible choices, build it, push it, then say what was chosen and what is uncertain. The exception is something that can't be undone.
5. He dictates, so place names can arrive misheard. Take the likely one and say which you took.

## Add a new place

Run everything from the repo root. Most of the time goes on research and writing. The scripts do the rest.

**1. Offer Sam a list, then wait.** Do a quick search and give him 12 to 15 numbered possibilities, a mix of kinds and periods. For each: the name, the date, one line on what happened there, and what can be seen today. Say if the exact spot is uncertain. Ask which kinds of event interest him, and let him answer yes or no by number. Build nothing until he has answered. If his answers show a pattern, use it to pick any extra stops.

What he likes: **places where something actually happened**, where you can stand on the spot. An ordinary street corner with a real story beats a famous building without one. A monument or memorial is fine only if it stands for a real event, and best if it is where the event took place. Leave out statues, museums, temples and viewpoints that have no event behind them.

**2. Settle the stops and the route.** Use what he said yes to. There is no cap on the number (Devonport has 25). On foot, up to about 10 km. By motorbike, 15 km is comfortable and up to about 25 is fine if it saves an important site. If a site is across a river, stop on the near side and look over. Places too far off the route go in `EXTRAS`. A mix of periods is fine: the stops do not have to tell one story.

**3. Research each stop.** Find what happened, when, exactly where, and what is there now. Get at least one source you have opened and read for every fact. Look for local-language sources as well as English ones, because they often disagree and both sides belong on the page. Save the text of each page as you go, so facts can be checked again later.

**4. Make the folder.**

```
python3 walks/tools/new.py hoian "Hội An: a walk through the old port"
python3 walks/tools/new.py cuchi "Củ Chi: a ride to the tunnels" --ride
```

Folder names are lower-case letters and numbers only.

**5. Get positions, route and photos.** Fill in `plan.json`: the stops in order, what to search the map for, and Commons picture searches. Then run:

```
python3 walks/tools/mapdata.py hoian
```

It lists the OpenStreetMap matches for each place. Check which one is right and copy its `lat`, `lon` and `osm` into `plan.json`, with an honest `confidence` and a `note`. Run it again and it fetches the route and photos and writes `places.json`. Places used only in `EXTRAS` go in `places` but not in `stops`.

A cloud session usually can't reach these sites from the shell. The script then prints the addresses. Fetch them with TinyFish `fetch_content` (10 at a time) and pass the saved results back:

```
python3 walks/tools/mapdata.py hoian --raw result1.txt result2.txt
```

A small TinyFish result is shown in the chat and not saved to a file. Add a long page, such as a big Wikipedia article, to the same call and it will be saved.

**6. Check the route.** Read the leg distances. A leg that is much too long usually means a pin on the wrong side of a canal, wall or one-way street. Move the pin to the nearest real street, or change the order.

**7. Write the text** in `build.py`, then run `python3 walks/hoian/build.py`. It stops if a paragraph has no source or a source is never used. It prints every line marked as ours: read that list and make sure none of them is a fact.

**8. Add it to its city.** Put one line in that city's `walks` in `cities.py`, and point the link in the page's header at the city. Its stops should also be dots on the city page: see `stops()` in `build_cities.py`.

**9. Stamp and test.**

```
python3 walks/tools/stamp.py        raises the version numbers and rebuilds the city and front pages
node walks/tools/test.js            every walk and city, phone and desktop
```

Look at the screenshots in `/tmp/walks`. The test leaves out map tiles and photos, so check those on the live page.

**10. Publish.** Add the walk to the table at the top of this file, with anything unsure under "Still to check". Update the "City walks" entry in `tracker/projects.md`. Commit `walks` and `tracker/projects.md`, `git pull --rebase`, push to `main`. It takes two to four minutes to go live.

**11. Check it live.** Open `/walks/<folder>/?a=1` (the ending gets past the cache) and look at the map, the pins and every photo. Some browsers without 3D graphics can't draw the map and say so on the page. That is not a fault in the walk.

## Change an existing walk

Edit its `build.py`, run it, then do steps 9 to 11. To move a pin or change the order, edit `places.json` through `plan.json` and `mapdata.py`. Huế and southern Saigon were made before `plan.json` existed, so make one for them first, copying positions from `places.json`. `mapdata.py` rewrites the whole of `places` and the route, and replaces the photos only for the stops it searches, so list every place in the plan. Compare with `git diff` before you commit.

## Rules for the text

- **Every fact has a source, shown after its paragraph.** This is Sam's rule. Write `T("A fact.", "key")`, or `T("A fact.", "key:p. 174")` to add a page or date.
- Cite only what you have opened and read for that sentence. If two facts in a paragraph come from different sources, split it.
- `"osm"` cites the place's own OpenStreetMap entry. Use it for today's place names.
- `T("...", OURS)` is for directions, polite requests and remarks about the page. Never for a fact.
- Where sources disagree, say so in `doubt`. Say it too when a pin is approximate.
- Never write a position from memory. A place with no reliable position gets no entry in `places.json` and is listed without a pin.
- Plain, short sentences. Most paragraphs are one to three sentences. Since Devonport, Sam wants longer stories: four to seven short paragraphs a stop, with enough sourced detail to picture the scene while standing there. More stops are fine too. No em dashes.
- Be fair to every side of a war. Give both sides' numbers when they differ.
- Photos: open licences only, from Wikimedia Commons, with author and licence (the script collects them). If a photo's exact spot is unknown, the caption says so. No photos of the dead.
- Tell people not to photograph military sites, fuel depots and similar, and to be quiet at cemeteries, pagodas and schools.

A stop has: `id`, `title`, `when`, `then` (old name, may be left out), `now`, `story`, `events` (a list of `(date, text)`, may be empty), `look`, `doubt`, and `way` (directions to the next stop, needs no source). `look` and `doubt` may be left out.

`build()` options: `mode="ride"` gives riding times and words. `then_label` is the label beside the old name ("In 1968" for Huế).

## Look

Sam chose AESTHETIC.md Option C, "Handout" (he calls it the white and yellow one). It replaces the site's usual Option B here.

- Black on white, one typeface, square corners, thick rules. No logo, no shadows, no cards.
- Yellow has one job: this is where you are. It fills the cover panel, the open stop's pin, and whatever the pointer is on.
- Pins are squares with numbers. Places off the route are small empty squares. The route is a black line.
- Use the fonts in `walks/fonts/`. The copies in `/fmwtext/fonts/` have almost no Vietnamese letters. For another language, check that the font has its letters before you publish.

## Files

- `walk.js`, `walk.css`: the page itself, shared by every walk. A change here changes all of them, so test all of them.
- `walkbuild.py`: sources, photos and checks, used by every `build.py`.
- `cities.py`, `city.js`, `city.css`, `build_cities.py`: the city pages. See "Cities first".
- `build_front.py`: writes `index.html`, the list of cities.
- `tools/`: `new.py`, `mapdata.py`, `stamp.py`, `test.js`.
- `<folder>/build.py`: **the text lives here.** `plan.json` and `places.json` hold the map data.
- Built, never edit by hand: `walks/index.html`, every `walk.json` and every `events.json`.
- Borrowed: MapLibre from `/dods/vendor/maplibre/`. Map tiles from OpenFreeMap. Routes from routing.openstreetmap.de (`foot`, or `bike` for motorbikes, since it has no motorbike planner). Photos load from Wikimedia.

## Notes on the walks so far

**Huế street names.** Nguyễn Trãi (1968, by the hospital) is now Hai Bà Trưng; today's Nguyễn Trãi was Cường Để. Hùng Vương (1968, inside the Citadel) is now Nguyễn Chí Diểu; today's Hùng Vương was Duy Tân.

Huế research: Sam's Claude doc "Battle of Huế 1968: where and when, on today's streets".

Still to check:

- Walk the route in Huế: crossings, the alley between Hàn Thuyên and Xuân 68, and the pins for the MACV block and Thừa Phủ prison.
- Events after 18 February rest mainly on one secondary account (Gurske).
- Ride the southern Saigon route: it came from a bicycle planner, so check one-way streets. Check the pins for Xóm Ông Đội (our reading of a map reference) and Gò Ô Môi (approximate, 116 Đào Trí), and the old blockhouse said to be behind 357 Huỳnh Tấn Phát.
- The fuel depot (1973) and Gò Ô Môi (1966) rest mostly on Vietnamese official accounts, which disagree with each other and with American ones.
- Walk the Devonport route, especially the paths into Mount Victoria Cemetery, through Mount Cambria Reserve and around Maungauika.
- **Wrong pin, not yet fixed:** Rīria in Devonport. It should be in the block bounded by Allenby, Derby, Albert and Lake Roads. The pin is about 50 m east of the Derby and Albert corner, outside the block, so the note saying it is on the edge is wrong too.
- Devonport pins that are approximate: the 1939 ferry ramp, the 1888 shops, the 1947 naval gate, Rīria, Te Puea's place on Vauxhall Road, the 1863 meeting house, and which of the summit buildings was the prison.
- Devonport claims to firm up: the battle at Narrow Neck about 1790 rests on one short school history; who besieged Maungauika in 1793 is disputed (Ngāpuhi or Ngāti Whātua); whether the 1981 nuclear-free vote was taken at 3 Victoria Road is our reading; the claim that a woman voted here first in 1893. The Māori history comes mostly from Pākehā writers, so an iwi source would improve it.

**Research tips for New Zealand.** Papers Past refuses scripts but opens in the cloud browser: add `#text-tab` to an article address to get the text. OpenStreetMap has many plaques as named points.
