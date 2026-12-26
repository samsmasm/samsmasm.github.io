#!/usr/bin/env python3
"""Builds the walking network that the walk maker uses: every street, footpath and track people may walk on,
cut into small tiles so a phone loads only the ones near the start.

    python3 walks/tools/graph.py auckland 174.42 -37.32 175.12 -36.42 [segments.parquet]

The numbers are west, south, east, north. It downloads from Overture Maps (which carries OpenStreetMap) and takes about
a minute; give a saved download as the last argument to skip that. Needs pyarrow. Writes walks/<folder>/graph/.

A tile is a list of paths. All numbers are varints. A path is: number of points, then the points as zigzag steps in
units of 0.00001 degrees (about a metre), the first counted from the last path's first point. Two paths meet where they share an end point.
"""
import collections, concurrent.futures as cf, io, json, math, pathlib, re, struct, sys, urllib.request
from urllib.parse import quote
import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq

RELEASE = "release/2026-12-16.0/"
HOST = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
COLS = ["bbox", "geometry", "subtype", "class", "subclass", "access_restrictions", "connectors"]
TILE = 0.04          # degrees; the page reads this from index.json
UNIT = 1e-5


def get(url, headers={}):
    for go in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60).read()
        except OSError as e:
            err = e
    raise err


class Remote(io.RawIOBase):
    """Just enough of a file to let pyarrow read parts of a remote one."""
    def __init__(s, key, size):
        s.key, s.size, s.pos, s.start = key, size, 0, max(0, size - 600000)
        s.tail = s.fetch(s.start, size)
    def fetch(s, a, b): return get(HOST + quote(s.key), {"Range": f"bytes={a}-{b - 1}"})
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.pos
    def seek(s, o, w=0): s.pos = o + (0, s.pos, s.size)[w]; return s.pos
    def read(s, n=-1):
        n = min(s.size - s.pos, n if n >= 0 else s.size)
        if n <= 0: return b""
        d = s.tail[s.pos - s.start:s.pos - s.start + n] if s.pos >= s.start else s.fetch(s.pos, s.pos + n)
        s.pos += len(d); return d


def download(box):
    w, s, e, n = box
    keys, token = [], ""
    while True:
        x = get(HOST + "?list-type=2&prefix=" + quote(RELEASE + "theme=transportation/type=segment/") + (("&continuation-token=" + quote(token, safe="")) if token else "")).decode()
        keys += [(k, int(z)) for k, z in re.findall(r"<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>", x) if int(z)]
        m = re.search("<NextContinuationToken>([^<]*)", x)
        if not m: break
        token = m[1]
    def one(a):
        f = pq.ParquetFile(Remote(*a)); md = f.metadata; out = []
        ix = {md.schema.column(i).path: i for i in range(md.num_columns)}
        for g in range(md.num_row_groups):
            st = lambda c: md.row_group(g).column(ix["bbox." + c]).statistics
            if st("xmax").max < w or st("xmin").min > e or st("ymax").max < s or st("ymin").min > n: continue
            t = f.read_row_group(g, columns=COLS); b = lambda c: pc.struct_field(t["bbox"], c)
            t = t.filter(pc.and_(pc.and_(pc.greater(b("xmax"), w), pc.less(b("xmin"), e)), pc.and_(pc.greater(b("ymax"), s), pc.less(b("ymin"), n))))
            if t.num_rows: out.append(t)
        return out
    with cf.ThreadPoolExecutor(12) as ex:
        return pa.concat_tables([t for r in ex.map(one, keys) for t in r], promote_options="permissive")


def walkable(r):
    if r["subtype"] != "road" or r["class"] in ("motorway", "unknown", "standard_gauge"): return False
    foot = shut = private = False
    for a in r["access_restrictions"] or []:
        when = a["when"] or {}
        modes = when.get("mode") or []
        if modes and "foot" not in modes: continue               # a rule about cars or bicycles
        if when.get("heading") or when.get("vehicle"): continue  # one-way streets are fine on foot
        if a["access_type"] == "denied": shut = True
        elif modes and not (when.get("recognized") or when.get("using")): foot = True
        elif "as_private" in (when.get("recognized") or []): private = True
    if foot: return True
    if shut or private: return False
    return r["class"] != "trunk" and r["subclass"] not in ("driveway", "parking_aisle")


def points(wkb):
    order = "<" if wkb[0] else ">"
    n = struct.unpack_from(order + "I", wkb, 5)[0]
    v = struct.unpack_from(f"{order}{2 * n}d", wkb, 9)
    return list(zip(v[::2], v[1::2]))


def metres(a, b, k): return math.hypot((a[0] - b[0]) * k, (a[1] - b[1]) * 111320)


def simplify(p, k, tol=2.0):
    """Douglas-Peucker, to 2 metres."""
    if len(p) < 3: return p
    ax, ay = p[0]; dx, dy = (p[-1][0] - ax) * k, (p[-1][1] - ay) * 111320; L = math.hypot(dx, dy)
    def off(q):
        x, y = (q[0] - ax) * k, (q[1] - ay) * 111320
        return abs(x * dy - y * dx) / L if L else math.hypot(x, y)
    i = max(range(1, len(p) - 1), key=lambda j: off(p[j]))
    return simplify(p[:i + 1], k, tol)[:-1] + simplify(p[i:], k, tol) if off(p[i]) > tol else [p[0], p[-1]]


def main():
    folder, box = sys.argv[1], [float(x) for x in sys.argv[2:6]]
    table = pq.read_table(sys.argv[6]) if len(sys.argv) > 6 else download(box)
    k = 111320 * math.cos(math.radians((box[1] + box[3]) / 2))
    q = lambda p: (round(p[0] / UNIT), round(p[1] / UNIT))
    edges = []                                                    # each a list of (lon, lat)
    for r in table.select([c for c in COLS if c != "bbox"]).to_pylist():
        if not walkable(r): continue
        p = points(r["geometry"]); at = [0.0]
        for a, b in zip(p, p[1:]): at.append(at[-1] + metres(a, b, k))
        cuts = {0, len(p) - 1}
        for c in r["connectors"] or []:                           # junctions are points of the line
            d = c["at"] * at[-1]; cuts.add(min(range(len(p)), key=lambda i: abs(at[i] - d)))
        cuts = sorted(cuts)
        edges += [p[a:b + 1] for a, b in zip(cuts, cuts[1:]) if at[b] > at[a]]
    print(len(edges), "pieces of street and path")

    ends = collections.defaultdict(set)
    for i, e in enumerate(edges):
        for p in (e[0], e[-1]): ends[q(p)].add(i)
    # keep only parts joined to at least 3 km of others, so nobody starts on a stranded scrap of path
    part, size = {}, []
    for i in range(len(edges)):
        if i in part: continue
        n, todo, total = len(size), [i], 0; part[i] = n
        while todo:
            j = todo.pop(); total += sum(metres(a, b, k) for a, b in zip(edges[j], edges[j][1:]))
            for p in (edges[j][0], edges[j][-1]):
                for m in ends[q(p)]:
                    if m not in part: part[m] = n; todo.append(m)
        size.append(total)
    live = {i: edges[i] for i in range(len(edges)) if size[part[i]] >= 3000}
    ends = collections.defaultdict(set)
    for i, e in live.items():
        for p in (e[0], e[-1]): ends[q(p)].add(i)
    for p, s in list(ends.items()):                               # join two pieces that simply carry on
        if len(s) != 2: continue
        a, b = s; A, B = live[a], live[b]
        if q(A[0]) == q(A[-1]) or q(B[0]) == q(B[-1]): continue
        A = A if q(A[-1]) == p else A[::-1]; B = B if q(B[0]) == p else B[::-1]
        if q(A[0]) == q(B[-1]): continue                           # keep loops in two pieces
        live[a] = A + B[1:]; del live[b], ends[p]
        far = ends[q(B[-1])]; far.discard(b); far.add(a)
    print(len(live), "paths,", round(sum(metres(a, b, k) for e in live.values() for a, b in zip(e, e[1:])) / 1000), "km")

    tiles = collections.defaultdict(list)
    for e in live.values():
        s = [q(p) for p in simplify(e, k)]
        s = [s[0]] + [b for a, b in zip(s, s[1:]) if a != b]
        if len(s) > 1: tiles[math.floor(e[0][0] / TILE), math.floor(e[0][1] / TILE)].append(s)
    out = pathlib.Path(__file__).parent.parent / folder / "graph"; out.mkdir(exist_ok=True)
    for f in out.glob("*"): f.unlink()
    def varint(n, buf):
        while n > 127: buf.append(n & 127 | 128); n >>= 7
        buf.append(n)
    zig = lambda n: 2 * n if n >= 0 else -2 * n - 1
    names = []
    for (x, y), paths in sorted(tiles.items()):
        buf = bytearray(); ox, oy = round(x * TILE / UNIT), round(y * TILE / UNIT)
        for s in sorted(paths):
            varint(len(s), buf); px, py = ox, oy
            for a, b in s: varint(zig(a - px), buf); varint(zig(b - py), buf); px, py = a, b
            ox, oy = s[0]
        (out / f"{x}_{y}.bin").write_bytes(buf); names.append(f"{x}_{y}")
    (out / "index.json").write_text(json.dumps({"tile": TILE, "unit": UNIT, "source": RELEASE.strip("/"), "tiles": names}))
    z = [f.stat().st_size for f in out.glob("*.bin")]
    print(len(z), "tiles,", sum(z) // 1024, "KB, the largest", max(z) // 1024, "KB")


main()
