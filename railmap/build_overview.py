#!/usr/bin/env python3
"""Make overview.json, the simplified rail lines shown below zoom 8.

Source: Natural Earth 10m railroads (public domain).
  curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_railroads.geojson
  python3 railmap/build_overview.py ne_10m_railroads.geojson      (needs shapely)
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
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "overview.json")
json.dump({"type": "Feature", "properties": {}, "geometry": {"type": "MultiLineString", "coordinates": out}},
          open(path, "w"), separators=(",", ":"))
print(len(out), "lines", os.path.getsize(path), "bytes")
