#!/usr/bin/env python3
"""Start a new walk: makes walks/<folder>/ with index.html, plan.json and a build.py to fill in.

    python3 walks/tools/new.py hoian "Hội An: a walk through the old port"
    python3 walks/tools/new.py cuchi "Củ Chi: a ride to the tunnels" --ride

Then add the walk to its city in cities.py, and point the link in the page's header at that city.
"""
import json, pathlib, re, sys

args = [a for a in sys.argv[1:] if a != "--ride"]
ride = "--ride" in sys.argv
if len(args) != 2 or not re.fullmatch(r"[a-z0-9]+", args[0]):
    sys.exit(__doc__)
folder, title = args
walks = pathlib.Path(__file__).parent.parent
here = walks / folder
if here.exists():
    sys.exit(f"{here} already exists")
here.mkdir()

page = (walks / "hue/index.html").read_text()          # Huế's page is the pattern, so there is no second copy to keep up
page = page.replace("Huế 1968: a walk through the battle", title)
page = page.replace('<a href="/walks/huecity/">Huế</a>', '<a href="/walks/">Walks</a>')
page = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + f"A {'motorbike' if ride else 'walking'} map of historic places, on today's streets.", page)
if ride:
    page = page.replace("Walk details", "Ride details").replace("Loading the walk", "Loading the ride").replace("Map of the walk", "Map of the ride")
(here / "index.html").write_text(page)

(here / "plan.json").write_text(json.dumps({
    "travel": "bike" if ride else "foot",
    "stops": ["first", "second"],
    "places": {
        "first": {"find": "words to search OpenStreetMap for", "name": "", "lat": None, "lon": None, "osm": "", "confidence": "high, medium or low", "note": "how we know it is here"},
        "second": {"find": "", "name": "", "lat": None, "lon": None, "osm": "", "confidence": "", "note": ""}},
    "photos": {"first": ["words to search Wikimedia Commons for"]}}, ensure_ascii=False, indent=1) + "\n")

(here / "build.py").write_text(f'''#!/usr/bin/env python3
"""Builds walk.json for this walk from the text below plus places.json.
Every fact carries its sources: see T() in ../walkbuild.py.

    python3 walks/{folder}/build.py
"""
import pathlib, sys

HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from walkbuild import T, OURS, build

SOURCES = {{
    "key": {{"short": "Label shown after a paragraph", "title": "Full title for the source list", "url": "https://"}},
}}

STOPS = [
 dict(id="first", title="Name of the stop", when="Date", then=T("Old name", "key"), now=T("Name today", "osm"),
  story=[T("One or two facts, in plain words.", "key"), T("The next fact.", "key:p. 12")],
  events=[["Date or time", T("What happened.", "key")]],
  look=T("What can still be seen here.", "key"),
  doubt=T("Where sources disagree, or how sure the pin is.", "key"),
  way="Directions to the next stop."),
 dict(id="second", title="Name of the stop", when="Date", now=T("Name today", "osm"), story=[T("A fact.", "key")], events=[]),
]

EXTRAS = []          # places off the route, same shape. No entry in places.json: listed without a pin

PHOTOS = {{}}          # "first": [("part_of_the_Commons_file_address", "Caption.")]

INTRO = [T("What this is about.", "key"), T("Tap a number on the map to see what happened there.", OURS)]
ABOUT = [T("Every fact is followed by its source. Lines without a source are directions or our own remarks.", OURS),
         T("This is a prototype. Nobody has {'ridden' if ride else 'walked'} the route yet. Watch the traffic.", OURS)]

build(HERE, "{title}", INTRO, ABOUT, "2 hours with stops", SOURCES, STOPS, EXTRAS, PHOTOS, "Unknown photographer"{', mode="ride"' if ride else ''}, then_label="Then")
''')
print(f"Made walks/{folder}/. Next: fill in plan.json, then python3 walks/tools/mapdata.py {folder}")
