#!/usr/bin/env python3
"""Make trains.json: the timetable, and the main line with official kilometre marks (Hanoi 0, Saigon 1726).

Times: timetables/*.csv from github.com/elpwc/VietnamRailwayData (CC BY 4.0, itself from Vietnam Railways), checked
against giotaugiave.dsvn.vn on 2026-12-31 (SE1 and SE21 identical), plus the trains in EXTRA, copied from that site
the same day. SE23, SE24, SNT3 to SNT8, SE46 and SE62 look like holiday extras and may not run every day.
Stations on branches (Quy Nhon, Phan Thiet) are left out: only the main line has kilometre marks.
Run: python3 fromthetrack/build_trains.py   (prints how well the drawn line matches the official distances)
"""
import csv, glob, json, os
from build_sights import dist, HERE
import heapq
from build_stations import load, project

EXTRA = """
SE11 Hà Nội 20:40 20:40|Phủ Lý 21:42 21:45|Nam Định 22:19 22:22|Ninh Bình 22:56 22:59|Vinh 03:52 03:59|Yên Trung 04:30 04:33|Hương Phố 05:29 05:32|Đồng Lê 06:33 06:36|Đồng Hới 08:20 08:32|Đông Hà 10:10 10:13|Huế 11:26 11:31|Đà Nẵng 14:50 15:05|Trà Kiệu 15:47 15:50|Tam Kỳ 16:28 16:31|Núi Thành 17:00 17:03|Quảng Ngãi 17:43 17:48|Đức Phổ 18:31 18:34|Bồng Sơn 19:25 19:30|Diêu Trì 21:09 21:21|Nha Trang 01:44 01:54|Tháp Chàm 04:20 04:23|Sông Mao 05:40 05:43|Bình Thuận 06:48 06:58|Long Khánh 09:01 09:06|Biên Hòa 10:23 10:26|Dĩ An 10:40 10:48|Sài Gòn 11:20 11:20
SE29 Diêu Trì 13:15 13:30|La Hai 14:33 14:36|Tuy Hoà 15:24 15:27|Giã 16:43 16:46|Ninh Hoà 17:28 17:31|Nha Trang 18:08 18:18|Tháp Chàm 19:52 19:55|Biên Hòa 03:01 03:04|Dĩ An 03:18 03:21|Sài Gòn 03:55 03:55
SE23 Hà Nội 14:15 14:15|Phủ Lý 15:11 15:19|Nam Định 15:52 15:55|Ninh Bình 16:29 16:32|Thanh Hoá 17:45 17:48|Chợ Sy 19:26 19:29|Vinh 20:18 20:28|Yên Trung 20:52 20:55|Hương Phố 22:22 22:25|Đồng Lê 23:26 23:29|Đồng Hới 01:28 01:40|Huế 05:20 05:25|Đà Nẵng 08:20 08:46|Tam Kỳ 10:04 10:08|Quảng Ngãi 11:43 11:48|Diêu Trì 14:38 14:50|Tuy Hoà 17:12 17:15|Nha Trang 20:25 20:39|Tháp Chàm 22:17 22:25|Bình Thuận 02:17 02:22|Biên Hòa 05:49 05:52|Dĩ An 06:06 06:09|Sài Gòn 07:05 07:05
SNT3 Nha Trang 20:40 20:40|Biên Hòa 05:49 05:52|Dĩ An 06:06 06:09|Sài Gòn 07:05 07:05
SNT5 Nha Trang 12:20 12:20|Tháp Chàm 14:03 14:06|Bình Thuận 16:59 17:09|Biên Hòa 20:01 20:09|Dĩ An 20:23 20:26|Sài Gòn 21:20 21:20
SE22 Sài Gòn 10:15 10:15|Dĩ An 10:43 10:46|Biên Hòa 10:59 11:02|Long Khánh 12:01 12:04|Bình Thuận 13:46 13:51|Sông Mao 15:10 15:13|Tháp Chàm 16:29 16:32|Nha Trang 18:05 18:12|Ninh Hoà 18:55 18:58|Giã 19:26 19:29|Tuy Hoà 21:14 21:17|La Hai 22:05 22:08|Diêu Trì 23:13 23:25|Đức Phổ 01:25 01:28|Quảng Ngãi 02:28 02:33|Núi Thành 03:29 03:32|Tam Kỳ 04:02 04:05|Trà Kiệu 04:44 04:55|Đà Nẵng 05:40 05:40
SE12 Sài Gòn 21:00 21:00|Dĩ An 21:28 21:31|Biên Hòa 21:44 21:47|Long Khánh 22:46 22:49|Tháp Chàm 03:19 03:22|Nha Trang 04:54 05:01|Ninh Hoà 05:43 05:46|Giã 06:13 06:17|Tuy Hoà 07:31 07:34|La Hai 08:30 08:33|Diêu Trì 09:34 09:46|Bồng Sơn 10:58 11:02|Đức Phổ 11:53 11:58|Quảng Ngãi 12:40 12:45|Núi Thành 13:33 13:36|Tam Kỳ 14:06 14:09|Trà Kiệu 15:09 15:12|Đà Nẵng 16:14 16:29|Huế 19:01 19:06|Đông Hà 20:34 20:37|Đồng Hới 22:17 22:29|Vinh 03:11 03:23|Thanh Hoá 06:02 06:05|Ninh Bình 07:09 07:12|Nam Định 08:03 08:06|Phủ Lý 08:41 09:06|Hà Nội 10:10 10:10
SE24 Sài Gòn 14:25 14:25|Dĩ An 14:54 14:57|Biên Hòa 15:11 15:14|Long Khánh 16:53 16:56|Bình Thuận 19:05 19:10|Tháp Chàm 22:20 22:23|Nha Trang 00:20 00:27|Tuy Hoà 02:50 02:53|Diêu Trì 05:10 05:22|Quảng Ngãi 08:12 08:17|Tam Kỳ 09:59 10:06|Đà Nẵng 12:44 13:38|Huế 16:47 16:52|Đông Hà 18:10 18:27|Đồng Hới 20:44 20:56|Đồng Lê 22:52 22:55|Vinh 01:57 02:04|Thanh Hoá 05:12 05:15|Bỉm Sơn 05:50 05:53|Ninh Bình 06:26 06:29|Nam Định 07:04 07:07|Phủ Lý 08:00 08:03|Hà Nội 09:35 09:35
SE30 Sài Gòn 18:00 18:00|Dĩ An 18:28 18:31|Biên Hòa 18:44 18:47|Long Khánh 19:46 19:49|Bình Thuận 21:30 21:35|Nha Trang 01:51 02:00|Ninh Hoà 02:42 02:45|Giã 03:12 03:15|Tuy Hoà 04:15 04:18|La Hai 05:06 05:15|Diêu Trì 07:20 07:35
SE46 Sài Gòn 22:15 22:15|Nha Trang 06:30 06:30
SE62 Bình Thuận 16:25 16:25|Tuy Hoà 08:00 08:00
SNT6 Sài Gòn 22:45 22:45|Dĩ An 23:14 23:17|Biên Hòa 23:31 23:34|Tháp Chàm 06:37 06:40|Nha Trang 08:15 08:15
SNT8 Sài Gòn 21:00 21:00|Dĩ An 21:28 21:31|Biên Hòa 21:44 21:47|Long Khánh 22:46 22:49|Tháp Chàm 03:19 03:22|Nha Trang 04:54 04:54
"""
# Stations whose position is well known pin the drawn line to the official kilometres; the rest sit between them
ANCHOR = {"Hà Nội": (105.8412, 21.0245), "Nam Định": (106.165, 20.424), "Ninh Bình": (105.9747, 20.242), "Thanh Hoá": (105.766, 19.807),
          "Vinh": (105.666, 18.687), "Đồng Hới": (106.600, 17.469), "Đông Hà": (107.098, 16.810), "Huế": (107.578, 16.4567), "Đà Nẵng": (108.2092, 16.0717),
          "Quảng Ngãi": (108.7815, 15.1235), "Diêu Trì": (109.137, 13.809), "Tuy Hoà": (109.303, 13.0875), "Ninh Hoà": (109.125, 12.493),
          "Nha Trang": (109.1842, 12.2484), "Tháp Chàm": (108.9515, 11.6006), "Bình Thuận": (108.018, 10.978), "Long Khánh": (107.243, 10.937),
          "Biên Hòa": (106.8215, 10.957), "Dĩ An": (106.769, 10.9063), "Sài Gòn": (106.6773, 10.7823)}
mins = lambda t: int(t[:2]) * 60 + int(t[3:])
raw, KM = {}, {}
for f in sorted(glob.glob(HERE + "/timetables/*.csv")):
    rows = list(csv.DictReader(open(f, encoding="utf-8-sig")))
    n = os.path.basename(f)[:-4]
    raw[n] = [(r["station"], r["arrive"], r["depart"]) for r in rows]
    if rows[0]["station"] == "Hà Nội": KM.update({r["station"]: int(r["distance"]) for r in rows})
    if rows[0]["station"] == "Đà Nẵng" and rows[-1]["station"] == "Sài Gòn": KM.update({r["station"]: 791 + int(r["distance"]) for r in rows})
for l in EXTRA.strip().split("\n"):
    n, rest = l.split(" ", 1)
    raw[n] = [tuple(s.rsplit(" ", 2)) for s in rest.split("|")]
KM.setdefault("Lăng Cô", 755)

trains = {}
for n, stops in raw.items():
    stops = [s for s in stops if s[0] in KM or print("left out", n, s[0])]
    day, last, out = 0, -1, []
    for s, a, d in stops:
        for t in (a, d):
            m = mins(t)
            if m + day * 1440 < last: day += 1
            last = m + day * 1440; out.append(last)
    # an overnight leg longer than a day never happens, so each step back in clock time is one midnight
    trains[n] = {"dir": 1 if KM[stops[-1][0]] > KM[stops[0][0]] else -1, "stops": [[s[0], out[2*i], out[2*i+1]] for i, s in enumerate(stops)]}

g, ends = {}, []
def join(a, b, w): g.setdefault(a, {}).setdefault(b, w); g.setdefault(b, {}).setdefault(a, w)
for l in json.load(open(HERE + "/overview.json"))["geometry"]["coordinates"]:
    l = [tuple(p) for p in l]
    ends += [p for p in (l[0], l[-1]) if 104.5 < p[0] < 109.6 and 10.5 < p[1] < 21.3]
    for a, b in zip(l, l[1:]): join(a, b, dist(a, b))
for i, a in enumerate(ends):
    for b in ends[:i]:
        if 0 < dist(a, b) < 12: join(a, b, dist(a, b) * 3)
def path(s, t):
    s, t = (min(g, key=lambda q: dist(p, q)) for p in (s, t))
    best, prev, q = {s: 0}, {}, [(0, s)]
    while q:
        c, u = heapq.heappop(q)
        for v, w in g[u].items():
            if c + w < best.get(v, 1e9): best[v] = c + w; prev[v] = u; heapq.heappush(q, (c + w, v))
    p = [t]
    while p[-1] != s: p.append(prev[p[-1]])
    return p[::-1]
line = []
names = sorted(ANCHOR, key=KM.get)
for a, b in zip(names, names[1:]):
    p = path(ANCHOR[a], ANCHOR[b])
    if b == "Sài Gòn": p.append(ANCHOR[b])
    c = [0]
    for u, v in zip(p, p[1:]): c.append(c[-1] + dist(u, v))
    real = KM[b] - KM[a]
    print(f"{a:11}{b:11} official {real:4} km, drawn {c[-1]:6.1f}, ratio {c[-1]/real:.2f}")
    seg = [[round(x, 4), round(y, 4), round(KM[a] + real * k / c[-1], 2)] for (x, y), k in zip(p, c)]
    if line and b == names[names.index("Đà Nẵng") + 1]: parts = [line, []]; line = parts[1]   # trains reverse at Da Nang, so the line is kept in two parts
    line += seg if not line else seg[1:]
# Pin the line to the true position of every timetable stop (stations.txt): Huế was 7.5 km out before this
parts = [parts[0], line]
hits = sorted((project(parts, (x, y))[1:], KM[n]) for l, n, x, y in load() if l == "main" and n in KM)
assert [k for _, k in hits] == sorted(KM.values())
knots = [(h[3], k) for h, k in hits]
def warp(m):
    for (a, ka), (b, kb) in zip(knots, knots[1:]):
        if m <= b: return ka + (kb - ka) * (m - a) / (b - a)
    return knots[-1][1]
new = []
for i, part in enumerate(parts):
    pts = [(p[2], p[0], p[1]) for p in part]
    for (h, j, t, m), k in hits:
        if h == i and 0 < t < 1: a, b = part[j], part[j + 1]; pts.append((m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    new.append([[round(x, 4), round(y, 4), round(max(0, warp(m)), 2)] for m, x, y in sorted(pts)])
parts = new
# The overview line is up to 4 km out between Dĩ An and Saigon, so that stretch runs from station to station instead. Sóng Thần is officially at 1710.6
where = {n: (x, y) for l, n, x, y in load()}
parts[1] = [p for p in parts[1] if p[2] < 1707] + [[round(where[n][0], 4), round(where[n][1], 4), k] for n, k in (("Dĩ An", 1707.0), ("Sóng Thần", 1710.6), ("Bình Triệu", 1718.0), ("Gò Vấp", 1721.9), ("Sài Gòn", 1726.0))]
json.dump({"checked": "2026-12-31", "km": dict(sorted(KM.items(), key=lambda x: x[1])), "line": parts, "trains": trains},
          open(HERE + "/trains.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(trains), "trains,", os.path.getsize(HERE + "/trains.json"), "bytes")
