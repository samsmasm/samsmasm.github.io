#!/usr/bin/env python3
"""Builds events.json for the city pages made from planned walks and lists of places: hcmc/ and huecity/.
(Auckland has its own, auckland/build.py.)

    python3 walks/build_cities.py

hcmc/places.json is edited by hand: one place a line. "kind" is exact or area. No lat and lon: listed without a dot.
Take "checked": true only when every fact has been read again at its source.
"""
import json, pathlib
from cities import config

HERE = pathlib.Path(__file__).parent

# year of each stop on the southern Saigon ride, and its tags
SOUTH = {"xomongdoi": (1968, "war"), "tanthuan": (1859, "war"), "exportzone": (1991, "work and trade"), "memorial": (1980, "politics and protest"), "cemetery": (1975, "war, burial place"), "phumybridge": (2009, "legend"),
         "goomoi": (1966, "war"), "phumyhung": (1993, "work and trade"), "longhoa": (1965, "war, religion"), "phuxuan": (1900, "religion"), "depot": (1973, "war"), "ferry": (1966, "war"), "ybridge": (1968, "war"),
         "fieldhospital": (2021, "disaster"), "phuockien": (1975, "war")}
ROUGH = {"xomongdoi", "goomoi", "prison"}          # pins their walk calls approximate


def stops(folder, **extra):
    """A planned walk's stops, as events. Their facts are already checked."""
    w = json.loads((HERE / folder / "walk.json").read_text())
    for s in w["stops"] + w["extras"]:
        e = dict(id=s["id"], title=s["title"], when=s["when"], place=s["now"]["t"].rstrip(".") + ".", story=s["story"], events=s["events"], look=s.get("look"), doubt=(s.get("doubt") or {}).get("t"),
                 photos=s["photos"], star=s in w["stops"], checked=True, tags=[], year=1968, kind="area" if s["id"] in ROUGH else "exact", lat=s.get("lat"), lon=s.get("lon"), **extra)
        if folder == "southsaigon":
            e["year"], t = SOUTH[s["id"]]; e["tags"] = t.split(", ")
        yield e


def places():
    for p in json.loads((HERE / "hcmc" / "places.json").read_text()):
        yield dict(id=p["id"], title=p["title"], when=p["when"], year=p["year"], star=p.get("star"), kind=p.get("kind"), lat=p.get("lat"), lon=p.get("lon"), area=p["area"], tags=p["tags"],
                   place=p["place"], doubt=p.get("doubt"), checked=p.get("checked"), story=[{"t": p["text"], "c": p["sources"]}])


def write(folder, events):
    events = sorted(events, key=lambda e: e["year"])
    assert len({e["id"] for e in events}) == len(events), folder
    assert all(any(p["c"] for p in e["story"]) for e in events), "a place has no source"
    events = [{k: v for k, v in e.items() if v not in (None, [], False)} for e in events]
    (HERE / folder / "events.json").write_text(json.dumps({"city": config(folder), "events": events}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(folder, len(events), "places,", sum("lat" in e for e in events), "on the map")


write("hcmc", [*places(), *stops("southsaigon", area="District 7 and Nhà Bè")])
write("huecity", stops("hue"))
