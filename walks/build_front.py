#!/usr/bin/env python3
"""Builds the /walks front page: the list of cities, from cities.py. Run it after build_cities.py or auckland/build.py.

    python3 walks/build_front.py
"""
import html, json, pathlib
from cities import CITIES

HERE = pathlib.Path(__file__).parent
V = 12   # raised by tools/stamp.py, with the ?v= numbers in every index.html
esc = html.escape

rows = []
for folder, c in CITIES.items():
    n = sum("lat" in e for e in json.loads((HERE / folder / "events.json").read_text())["events"])
    rows.append(f'<li><a href="{folder}/"><strong>{esc(c["name"])}</strong><span>{esc(c["country"])}</span><span>{n} places</span></a></li>')

(HERE / "index.html").write_text(f'''<!DOCTYPE html>
<html lang="en">
<head>
<!-- Built by build_front.py. Do not edit by hand. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Walks: history on today's streets</title>
<meta name="description" content="Maps of places in Auckland, Ho Chi Minh City and Huế where something happened, on today's streets.">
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
<p>Pick a city.</p>
</div></div>
<main>
<ul class="cities">
{chr(10).join(rows)}
</ul>
</main>
</div>
<script data-goatcounter="https://samsmasm.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body>
</html>
''')
print(len(rows), "cities")
