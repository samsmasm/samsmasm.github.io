#!/usr/bin/env python3
"""Make overview.json, the simplified rail lines shown below zoom 8.

Source: Natural Earth 10m railroads (public domain).
  curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_railroads.geojson
  python3 fromthetrack/build_overview.py ne_10m_railroads.geojson      (needs shapely)
"""
import json, os, sys
from shapely.geometry import shape, box
from shapely.ops import linemerge, unary_union

area = box(98, 7.5, 112, 25)
lines = []
for f in json.load(open(sys.argv[1]))["features"]:
    if f["geometry"]:
        g = shape(f["geometry"]).intersection(area)
        lines += [p for p in getattr(g, "geoms", [g]) if p.geom_type == "LineString"]
m = linemerge(unary_union(lines)).simplify(0.002)
out = [[[round(x, 4), round(y, 4)] for x, y in l.coords] for l in getattr(m, "geoms", [m])]
# Natural Earth still has two railways that closed long ago: Di An to Loc Ninh, and Thap Cham to Da Lat. They go in oldrail.json.
OLD = [((106.7094, 10.9044), (106.6167, 11.8881)), ((108.9483, 11.6172), (108.4819, 11.95))]
old = [l for l in out if (tuple(l[0]), tuple(l[-1])) in OLD]
assert len(old) == len(OLD), "the closed lines moved: find their new ends"
here = os.path.dirname(os.path.abspath(__file__))
for name, part in (("overview.json", [l for l in out if l not in old]), ("oldrail.json", old)):
    json.dump({"type": "Feature", "properties": {}, "geometry": {"type": "MultiLineString", "coordinates": part}},
              open(os.path.join(here, name), "w"), separators=(",", ":"))
    print(name, len(part), "lines")
