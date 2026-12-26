#!/usr/bin/env python3
"""Turns walks/<folder>/plan.json into places.json: positions, route and photos.

    python3 walks/tools/mapdata.py hoian                    fetches what it needs
    python3 walks/tools/mapdata.py hoian --raw a.json b.txt  uses pages fetched another way

Run it as often as you like. It does what it can and says what is missing:
  1. A place with "find" but no lat/lon: lists the OpenStreetMap matches. Pick one and copy it into plan.json by hand.
  2. Every stop has a position: gets the route and the distance of each leg.
  3. "photos": lists the openly licensed Commons pictures and saves them all. build.py chooses which to show.

If this computer cannot reach those sites, it prints the addresses. Fetch them with another tool, save the
results, and pass the files with --raw: either {address: text} or a TinyFish fetch_content result.
"""
import html, json, pathlib, re, sys, time, urllib.parse, urllib.request

if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
    sys.exit(__doc__)
here = pathlib.Path(__file__).parent.parent / sys.argv[1]
plan = json.loads((here / "plan.json").read_text())
raw, missing, tried = {}, [], False


def add(d):
    if isinstance(d, list):
        for x in d:
            add(json.loads(x["text"], strict=False) if isinstance(x, dict) and "text" in x and "url" not in x else x)
    elif isinstance(d, dict) and "results" in d:
        raw.update({r["url"]: r["text"] for r in d["results"]})
    elif isinstance(d, dict):
        raw.update({k: v if isinstance(v, str) else json.dumps(v) for k, v in d.items()})


for f in sys.argv[sys.argv.index("--raw") + 1:] if "--raw" in sys.argv else []:
    s = pathlib.Path(f).read_text()
    add(json.JSONDecoder(strict=False).raw_decode(s[min(i for i in (s.find("{"), s.find("[")) if i >= 0):])[0])
raw = {urllib.parse.unquote(k): v for k, v in raw.items()}


def get(url):
    """The JSON at an address, or None (and the address is listed at the end)."""
    global tried
    key = urllib.parse.unquote(url)
    if key not in raw and not (tried and missing):
        tried = True
        try:
            time.sleep(1.1)          # Nominatim allows one request a second
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "unisam.nz walks"}), timeout=30) as r:
                raw[key] = r.read().decode()
        except Exception as e:
            print("Could not fetch:", e)
    if key not in raw:
        missing.append(url)
        return None
    return json.loads(raw[key])


q = urllib.parse.quote
places = plan["places"]
for k, p in places.items():
    if p.get("lat") is None and p.get("find"):
        found = get(f"https://nominatim.openstreetmap.org/search?format=json&limit=5&q={q(p['find'])}")
        if found is not None:
            print(f"\n{k}: {len(found)} matches for {p['find']!r}")
            for x in found:
                print(f'  "lat": {x["lat"]}, "lon": {x["lon"]}, "osm": "{x["osm_type"]}/{x["osm_id"]}"   {x["type"]}: {x["display_name"]}')

old = json.loads((here / "places.json").read_text()) if (here / "places.json").exists() else {}
out = {"places": {k: {**{a: b for a, b in p.items() if a != "find"}, "source": "OpenStreetMap"} for k, p in places.items() if p.get("lat") is not None},
       "route": old.get("route"), "photos": old.get("photos", {})}

nowhere = [s for s in plan["stops"] if s not in out["places"]]
if nowhere:
    print("\nNo route yet. These stops have no position:", ", ".join(nowhere))
else:
    line = ";".join(f'{places[s]["lon"]},{places[s]["lat"]}' for s in plan["stops"])
    d = get(f'https://routing.openstreetmap.de/routed-{plan["travel"]}/route/v1/driving/{line}?overview=full&geometries=geojson')
    if d:
        r = d["routes"][0]
        legs = [{"from": a, "to": b, "metres": round(l["distance"])} for a, b, l in zip(plan["stops"], plan["stops"][1:], r["legs"])]
        out["route"] = {"main": {"legs": legs, "total_m": sum(l["metres"] for l in legs), "coords": [[y, x] for x, y in r["geometry"]["coordinates"]],
                                 "source": f'OSRM {plan["travel"]} profile, routing.openstreetmap.de; data © OpenStreetMap contributors'}}
        print(f'\nRoute: {sum(l["metres"] for l in legs) / 1000:.1f} km')
        for l, w in zip(legs, d["waypoints"][1:]):
            print(f'  {l["from"]} to {l["to"]}: {l["metres"]} m' + (f'   (stops {w["distance"]:.0f} m short of the pin)' if w["distance"] > 40 else ""))

for k, searches in plan.get("photos", {}).items():
    seen = {}
    for s in searches:
        d = get("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=" + q(s)
                + "&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&iiextmetadatafilter=ImageDescription|Artist|LicenseShortName|LicenseUrl|DateTimeOriginal&format=json")
        for p in (d or {}).get("query", {}).get("pages", {}).values():
            i = p.get("imageinfo", [{}])[0]
            m = i.get("extmetadata", {})
            text = lambda n: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", str(m.get(n, {}).get("value", ""))))).strip()
            if text("LicenseShortName") and p["title"].lower().endswith((".jpg", ".jpeg", ".png", ".tif", ".tiff", ".gif", ".svg")):
                seen[p["title"]] = {"title": p["title"][5:], "thumb": i.get("thumburl") or i["url"], "page": i["descriptionurl"], "author": text("Artist"), "licence": text("LicenseShortName"),
                                    "licence_url": text("LicenseUrl"), "date": text("DateTimeOriginal"), "caption": text("ImageDescription")}
    if seen:
        out["photos"][k] = list(seen.values())
        print(f"\n{k}: {len(seen)} pictures")
        for x in seen.values():
            print(f'  {x["title"]} | {x["date"][:30]} | {x["licence"]} | {x["caption"][:160]}')

(here / "places.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
if missing:
    print("\nFetch these another way, save the results, and run again with --raw <files>:\n" + "\n".join(missing))
