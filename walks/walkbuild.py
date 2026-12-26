"""Shared by every walk's build.py: citations, photos, checks, and writing walk.json.

Text is written as T("A fact.", "key", "key:detail"). Each key is in the walk's SOURCES; the detail
(a page or a date) is added to the label. "osm" cites the place's own OpenStreetMap entry. T("...", OURS) marks something that is not a fact from a
source: a direction, a remark about this page, or our own reading. A paragraph with neither stops the build.
"""
import json, re

OURS = object()


def T(text, *cites):
    return (text, cites)


def cite(sources, spec, osm=None):
    key, _, detail = spec.partition(":")
    if key == "osm":                         # the place's own OpenStreetMap entry, from places.json
        kind, number = re.match(r"(way|node|relation)/(\d+)", osm).groups()
        return ["OpenStreetMap", f"https://www.openstreetmap.org/{kind}/{number}"]
    s = sources[key]
    url = s["days"][detail] if "days" in s else s["url"]
    return [s["short"] + (", " + detail if detail else ""), url]


def para(sources, item, where, osm=None):
    assert isinstance(item, tuple) and item[1], f"no source given: {where}: {str(item)[:70]}"
    text, cites = item
    return {"t": text, "c": [] if cites[0] is OURS else [cite(sources, c, osm) for c in cites]}


def photos(pool, wanted, fallback):
    out = []
    for part, caption in wanted:
        hit = [x for x in pool if part.lower() in (x["page"] + x["thumb"]).lower()]
        assert hit, part
        x = hit[0]
        author = x["author"] if len(x["author"]) < 60 else fallback
        if author.lower().startswith("unknown author"):      # Commons often repeats it
            author = "Unknown author"
        out.append(dict(thumb=x["thumb"], page=x["page"], author=author.rstrip("."), licence=x["licence"], licence_url=x["licence_url"], caption=caption))
    return out


def build(here, title, intro, about, time, sources, stops, extras, photo_text, photo_fallback, **options):
    places = json.loads((here / "places.json").read_text())
    pool = [x for v in places["photos"].values() for x in v]
    P = lambda item, where: para(sources, item, where)

    def place(s):
        w = s["id"]
        p = places["places"].get(w)          # no entry: shown in the list without a pin
        P = lambda item, where: para(sources, item, where, p and p.get("osm"))
        out = {**s, "then": P(s["then"], w) if "then" in s else None, "now": P(s["now"], w), "story": [P(p, w) for p in s["story"]],
               "events": [[when, P(what, w)] for when, what in s["events"]],
               "photos": photos(pool, photo_text.get(w, []), photo_fallback)}
        for k in ("look", "doubt"):
            if k in s:
                out[k] = P(s[k], w)
        return {**out, "lat": round(p["lat"], 6), "lon": round(p["lon"], 6)} if p else out

    stops, extras = [place(s) for s in stops], [place(s) for s in extras]
    main = places["route"]["main"]
    legs = {(l["from"], l["to"]): l["metres"] for l in main["legs"]}
    for a, b in zip(stops, stops[1:]):
        a["next_m"] = legs[(a["id"], b["id"])]
    route = [[round(a, 6), round(b, 6)] for a, b in main["coords"]]
    lat, lon = [c[0] for c in route] + [s["lat"] for s in stops], [c[1] for c in route] + [s["lon"] for s in stops]
    out = dict(title=title, intro=[P(p, "intro") for p in intro], about=[P(p, "about") for p in about], time=time, total_m=sum(legs.values()),
               bounds=[[min(lon), min(lat)], [max(lon), max(lat)]], stops=stops, extras=extras, route=route,
               sources=[{"title": s["title"], "url": s["url"]} for s in sources.values()], **options)
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    unused = [k for k, s in sources.items() if s["url"] not in text.split('"sources":')[0] and not s.get("days")]
    assert not unused, unused
    (here / "walk.json").write_text(text + "\n")
    n = [p for s in stops + extras for p in [*([s["then"]] if s["then"] else []), s["now"], *s["story"], *[e[1] for e in s["events"]], *[s[k] for k in ("look", "doubt") if k in s]]]
    print(len(stops), "stops,", len(extras), "extras,", out["total_m"], "m,", sum(len(s["photos"]) for s in stops + extras), "photos,",
          sum(bool(p["c"]) for p in n), "of", len(n), "pieces of text cited")
    for p in n:
        if not p["c"]:
            print("  ours:", p["t"])
