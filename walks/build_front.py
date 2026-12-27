#!/usr/bin/env python3
"""Builds the /walks front page from each walk's walk.json. Run it after any walk's build.py.

    python3 walks/build_front.py
"""
import html, json, math, pathlib

HERE = pathlib.Path(__file__).parent
V = 10   # raise with the ?v= numbers in the walks' index.html files

# folder, place, short title, one or two plain sentences
WALKS = [
    ("hue", "Huế", "The Battle of Huế, 1968", "Follow the 25 days of fighting from the south bank of the river, over the bridge and into the old Citadel, with the street names of 1968 beside today's."),
    ("southsaigon", "Ho Chi Minh City, south", "Southern Saigon: the river road", "Old District 7 and Nhà Bè by motorbike: a French attack in 1859, a hidden bunker, a burning fuel depot, and a new town built on a marsh."),
    ("devonport", "Auckland, Devonport", "Devonport: a walk around the point", "A siege, a village that left in one night, a woman keeping watch outside an army camp, a mutiny, a shipwreck and a hanging, on a loop from the ferry over two volcanoes."),
]
esc = html.escape


def drawing(w, wide=210, high=190, pad=12):
    """The route as a plain black line, with a square at each stop."""
    k = math.cos(math.radians(w["route"][0][0]))
    xy = lambda lat, lon: (lon * k, -lat)
    pts, stops = [xy(*p) for p in w["route"]], [xy(s["lat"], s["lon"]) for s in w["stops"]]
    x0, y0 = min(p[0] for p in pts + stops), min(p[1] for p in pts + stops)
    dx, dy = max(p[0] for p in pts + stops) - x0, max(p[1] for p in pts + stops) - y0
    f = min((wide - 2 * pad) / dx, (high - 2 * pad) / dy)
    at = lambda p: (round((p[0] - x0) * f + (wide - dx * f) / 2, 1), round((p[1] - y0) * f + (high - dy * f) / 2, 1))
    line, last = [], None
    for p in map(at, pts):
        if last is None or math.dist(p, last) > 1.2:
            line.append(p); last = p
    squares = "".join(f'<path d="M{x - 4:.1f} {y - 4:.1f}h8v8h-8z"/>' for x, y in map(at, stops))
    return (f'<svg viewBox="0 0 {wide} {high}" aria-hidden="true"><path fill="none" stroke="#000" stroke-width="2" d="M' + "L".join(f"{x} {y}" for x, y in line)
            + f'"/><g fill="#fff" stroke="#000" stroke-width="2">{squares}</g></svg>')


entries = []
for folder, where, title, about in WALKS:
    w = json.loads((HERE / folder / "walk.json").read_text())
    how, verb = ("By motorbike", "Open the ride") if w.get("mode") == "ride" else ("On foot", "Open the walk")
    rows = "\n".join(f'<li><a href="{folder}/#{s["id"]}"><b>{i}</b><span>{esc(s["title"])}</span><i></i><small>{esc(s["when"])}</small></a></li>' for i, s in enumerate(w["stops"], 1))
    entries.append(f'''<section class="entry">
<div class="head"><div>
<p class="unit">{esc(where)}</p>
<h2><a href="{folder}/">{esc(title)}</a></h2>
<p class="code">{how}, {w["total_m"] / 1000:.1f} km, about {esc(w["time"])}</p>
<p class="about">{esc(about)}</p>
<a class="open" href="{folder}/">{verb}</a>
</div>
{drawing(w)}</div>
<ol class="contents">
{rows}
</ol>
</section>''')

# The Auckland map is not a walk with a set route, so it has its own entry, first
found = json.loads((HERE / "auckland" / "events.json").read_text())["events"]
entries.insert(0, f'''<section class="entry">
<div><p class="unit">Auckland</p>
<h2><a href="auckland/">Auckland: what happened here</a></h2>
<p class="code">{len(found)} events on one map</p>
<p class="about">Filter the map by kind and by date. Then choose a start and a length, and it makes a walk past as many places as it can.</p>
<p><a class="open" href="auckland/">Open the map</a></p>
<a class="open" href="auckland/#w=new">Make a walk</a>
</div>
</section>''')

(HERE / "index.html").write_text(f'''<!DOCTYPE html>
<html lang="en">
<head>
<!-- Built by build_front.py. Do not edit by hand. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Walks: history on today's streets</title>
<meta name="description" content="Walking and riding maps of historic places in Vietnam and New Zealand, on today's streets.">
<link rel="icon" type="image/svg+xml" href="/walks/favicon.svg">
<link rel="preload" href="/walks/fonts/texgyreadventor-regular-vi.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/walks/fonts/texgyreadventor-bold-vi.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/walks/walk.css?v={V}">
</head>
<body>
<div class="front">
<div class="panel"><div>
<h1>Walks</h1>
<p>Go to the places where history happened, on today's streets.</p>
<p>Every map has the story of each place, and a source for every fact.</p>
</div></div>
<main>
{chr(10).join(entries)}
</main>
</div>
</body>
</html>
''')
print(len(entries) - 1, "walks and the Auckland map")
