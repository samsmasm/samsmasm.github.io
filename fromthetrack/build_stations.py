#!/usr/bin/env python3
"""Make stations.json from stations.txt: every station, with its kilometre mark if it is on the main line.
Timetable stops (big dots) take the official mark, the rest sit between them. Run build_trains.py first, as it pins the line to these positions.
Run: python3 fromthetrack/build_stations.py"""
import json, math, os, re, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))

def load():
    out, line = [], None
    for l in open(HERE + "/stations.txt", encoding="utf-8"):
        l = l.strip()
        if l.startswith("["): line = l[1:-1]
        elif l and l[0] != "#": n, x, y = l.split("|"); out.append((line, n, float(x), float(y)))
    return out

def project(parts, p):
    """Nearest point on the line: (km away, part, piece, how far along the piece, mark)"""
    best = None
    for i, part in enumerate(parts):
        for j, (a, b) in enumerate(zip(part, part[1:])):
            c = math.cos(math.radians(p[1])) * 111.2
            ax, ay, bx, by = (a[0] - p[0]) * c, (a[1] - p[1]) * 111.2, (b[0] - p[0]) * c, (b[1] - p[1]) * 111.2
            dx, dy = bx - ax, by - ay; q = dx * dx + dy * dy
            if not q: continue
            t = max(0, min(1, -(ax * dx + ay * dy) / q)); d = math.hypot(ax + t * dx, ay + t * dy)
            if best is None or d < best[0]: best = (d, i, j, t, a[2] + t * (b[2] - a[2]))
    return best

def slug(n): return re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFD", n.replace("Đ", "D").replace("đ", "d")).encode("ascii", "ignore").decode().lower())

if __name__ == "__main__":
    T = json.load(open(HERE + "/trains.json")); out, used, prev = [], set(), -1
    for line, n, x, y in load():
        i = "st-" + slug(n)
        while i in used: i += "-2"
        used.add(i); s = {"id": i, "n": n, "tag": "station", "at": [x, y], "side": "B", "sure": 1, "km": 0}
        if line == "main":
            d, *_, k = project(T["line"], (x, y)); s["mark"] = T["km"].get(n, round(k, 1)); s["pass"] = 0
            if n in T["km"]: s["big"] = 1
            assert d < 3 and s["mark"] > prev and abs(k - s["mark"]) < .3, (n, d, k, s["mark"])
            prev = s["mark"]
        else: s["line"] = line
        out.append(s)
    assert set(T["km"]) <= {s["n"] for s in out}
    json.dump(out, open(HERE + "/stations.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "stations,", sum("big" in s for s in out), "with timetabled trains")
