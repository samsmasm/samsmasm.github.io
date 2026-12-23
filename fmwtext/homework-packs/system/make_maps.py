#!/usr/bin/env python3
"""Draws the website's maps from real border data into maps/.

    python3 make_maps.py FOLDER      FOLDER holds world_1783.geojson and so on, from
                                     https://github.com/aourednik/historical-basemaps (GPL-3.0)

Each map: year, box (west, south, east, north), fill {country: 0 to 3, pale to dark}, labels (text, lon, lat, style)
with style "b" bold, "w" white bold, "" plain; dots (text, lon, lat, side) with side r, l, t or b."""
import json, math, sys
from pathlib import Path

SHADE = ["#eef0f3", "#cfdcf7", "#8fb0ee", "#0b3fb8"]
WORLD = (-128, -44, 156, 64)
WARSAW_PACT = ["Poland", "Czechoslovakia", "Hungary", "Romania", "Bulgaria"]
UK_1900 = "United Kingdom of Great Britain and Ireland"
BRITISH_1900 = [UK_1900, "British Raj", "Ceylon", "Canada", "Cape Colony", "Natal", "Egypt", "Ndebele", "Malaya", "Māori", "South Australia (UK)", "Western Australia (UK)", "New South Wales (UK)", "Queensland (UK)", "Victoria (UK)", "Northern Territory (UK)"]
f3 = lambda *n: {x: 3 for x in n}
f2 = lambda *n: {x: 2 for x in n}
f1 = lambda *n: {x: 1 for x in n}
MAPS = {
 "france-1783": dict(year=1783, box=(-7, 41, 17, 54.5), fill=f2("France"), labels=[("France", 2.8, 46.6, "b"), ("Britain", -1.6, 52.6, ""), ("Spain", -3.5, 41.9, ""), ("Austrian Empire", 14, 47.8, "")], dots=[("Paris", 2.35, 48.86, "r"), ("Versailles", 2.12, 48.8, "l")]),
 "france-1800": dict(year=1800, box=(-9, 38, 24, 56), fill=f2("France"), labels=[("France", 2.8, 46.6, "b"), ("Britain", -1.6, 52.6, ""), ("Spain", -4, 40, ""), ("Austria", 16, 47.4, ""), ("Prussia", 15.5, 52.8, "")], dots=[("Paris", 2.35, 48.86, "t")]),
 "haiti-1783": dict(year=1783, box=(-91, 9, -59, 34), fill={**f3("Saint-Domingue"), **f1("United States of America")}, labels=[("United States", -84, 32.6, "b"), ("Louisiana", -89, 30.7, ""), ("Cuba (Spain)", -79.3, 22.6, ""), ("Jamaica (Britain)", -77.6, 17, "")], dots=[("Saint Domingue (France)", -72.6, 19.2, "t")]),
 "haiti-1815": dict(year=1815, box=(-96, 14, -60, 47), fill={**f3("Haiti"), **f1("United States")}, labels=[("United States", -83.5, 37.5, "b"), ("Cuba", -79, 22, "")], dots=[("Boston", -71.06, 42.36, "r"), ("Haiti", -72.6, 19.2, "t")]),
 "trade-1800": dict(year=1800, box=WORLD, fill={**f3("United Kingdom")}, labels=[], dots=[("Britain", -1.5, 52.5, "l"), ("United States", -77, 39, "l"), ("Caribbean", -72, 18, "b"), ("India", 78, 22, "b"), ("China", 112, 32, "b")]),
 "industry-1900": dict(year=1900, box=WORLD, fill={**f2(UK_1900, "France", "Germany", "Belgium", "Netherlands", "Switzerland", "United States of America", "Imperial Japan")}, labels=[("United States", -98, 39, "b"), ("Latin America", -58, -10, "b"), ("Africa", 20, 6, "b"), ("China", 104, 34, "b")], dots=[("Western Europe", 6, 49, "l"), ("Japan", 138, 36, "b"), ("India", 78, 22, "b")]),
 "west-africa-1880": dict(year=1880, box=(-18, 0, 18, 19), fill={**f2("Sokoto Caliphate"), **f1("Oyo", "Ibadan", "Dahomey", "Benin")}, labels=[("Sokoto Caliphate", 8.2, 11.2, "b"), ("Yoruba kingdoms", 4.4, 8.1, ""), ("Atlantic Ocean", -8, 2.5, "")], dots=[("Whydah", 2.09, 6.36, "b")]),
 "africa-1914": dict(year=1914, box=(-20, -36, 53, 38), base=1, fill={"Belgian Congo": 3, "Abyssinia": 0, "Liberia": 0, "Ottoman Empire": 0, "Arabia (Nejd)": 0, "Spain": 0, "Portugal": 0, "Kingdom of Italy": 0, "Greece": 0, "Persia": 0, "Kuwait": 0, "None": 0, "Qatar": 0}, labels=[("Congo", 23.5, -2.5, "w"), ("Ethiopia", 39.5, 8.3, "b"), ("French West Africa", -1, 16, ""), ("Algeria (France)", 3, 28, ""), ("Egypt (Britain)", 29.5, 26.5, ""), ("South Africa (Britain)", 23.5, -30.5, ""), ("Nigeria (Britain)", 8, 9.3, "")], dots=[("Liberia", -9.4, 6.4, "b")]),
 "empire-1900": dict(year=1900, box=WORLD, fill={x: 2 for x in BRITISH_1900}, labels=[], dots=[("London", -.1, 51.5, "l"), ("New York", -74, 40.7, "l"), ("Sudan", 32.5, 15.6, "b"), ("Rhodesia", 29, -19, "b"), ("Bombay", 72.8, 19, "l"), ("Shanghai", 121.5, 31.2, "r"), ("Singapore", 103.8, 1.3, "b"), ("Sydney", 151.2, -33.9, "l")]),
 "china-1880": dict(year=1880, box=(66, 5, 132, 47), fill={**f2("Manchu Empire"), **f1("British Raj")}, labels=[("China (Qing empire)", 102, 35.5, "b"), ("India (Britain)", 78.5, 22.5, "b")], dots=[("Beijing", 116.4, 39.9, "t"), ("Nanking", 118.8, 32.05, "l"), ("Shanghai", 121.5, 31.2, "b"), ("Canton", 113.26, 23.13, "l"), ("Hong Kong", 114.17, 22.3, "b"), ("Calcutta", 88.36, 22.57, "b")]),
 "india-1880": dict(year=1880, box=(58, 4, 102, 38), fill={**f2("British Raj"), **f1("Ceylon")}, labels=[("India", 78, 24, "b"), ("Ceylon", 84, 7, ""), ("China", 92, 34, "")], dots=[("Delhi", 77.2, 28.6, "r"), ("Bombay", 72.8, 19, "l"), ("Calcutta, in Bengal", 88.36, 22.57, "b")]),
 "europe-1914": dict(year=1914, box=(-10.5, 35, 38.5, 58.5), fill={"Serbia": 3, "Austro-Hungarian Empire": 2, "German Empire": 1, "Russian Empire": 1, "Ottoman Empire": 1}, labels=[("Britain", -1.6, 52.4, ""), ("France", 2.6, 46.7, ""), ("Germany", 10.6, 51.4, "b"), ("Russia", 30, 54, "b"), ("Austria-Hungary", 18.4, 47.4, "b"), ("Ottoman Empire", 32.2, 39.2, "b"), ("Italy", 12.6, 42.7, ""), ("Romania", 26, 44.4, ""), ("Bulgaria", 25.2, 42.35, ""), ("Greece", 21.7, 39.2, ""), ("Serbia", 21, 43.75, "w")], dots=[("Sarajevo, in Bosnia", 18.41, 43.86, "line")]),
 "western-front-1914": dict(year=1914, box=(-3, 46.5, 11, 53), fill={**f2("Belgium"), **f1("France", "German Empire")}, labels=[("France", 2.2, 47.6, "b"), ("Germany", 8.8, 50.6, "b"), ("Belgium", 4.9, 50.65, "b"), ("Britain", -.9, 51.9, "")], dots=[("Paris", 2.35, 48.86, "b"), ("Ypres", 2.89, 50.85, "l"), ("The Somme", 2.7, 50, "l"), ("Verdun", 5.38, 49.16, "b")]),
 "world-1914": dict(year=1914, box=WORLD, fill={**f2("British Raj", "French West Africa", "Manchu Empire", "Algeria", "French Indochina"), **f1("Canada", "Australia", "South Africa", "New Zealand")}, labels=[("Canada", -103, 55, "b"), ("French West Africa", -2, 16, "b"), ("South Africa", 24, -30, "b"), ("India", 79, 23, "b"), ("China", 105, 34, "b"), ("Australia", 134, -25, "b"), ("Indochina", 106, 13.5, ""), ("Algeria", 3, 29, "")], dots=[("Western Front", 3, 50, "l")]),
 "europe-1920": dict(year=1920, box=(-10.5, 37, 42, 61), fill={**f2("Poland", "Czechoslovakia", "Yugoslavia", "Estonia", "Latvia", "Lithuania", "Finland"), **f1("Germany", "East Prussia", "Austria", "Hungary")}, labels=[("Britain", -1.6, 52.4, ""), ("France", 2.6, 46.7, ""), ("Germany", 10.6, 51.2, "b"), ("Poland", 20.5, 52, "b"), ("Austria", 14, 47.5, ""), ("Hungary", 19.4, 47, ""), ("Yugoslavia", 19.5, 44, "b"), ("Czechoslovakia", 17, 49.4, "b"), ("Russia", 36, 56, ""), ("Finland", 26.5, 60.5, "")], dots=[]),
 "world-1920": dict(year=1920, box=WORLD, fill={**f2("French Indo-China", "Annam", "Cochin China"), **f1("United States", "Germany", "Empire of Japan", "France")}, labels=[("United States", -98, 39, "b")], dots=[("Paris and Versailles", 2.3, 48.8, "l"), ("Germany", 11, 51, "r"), ("Korea", 127.5, 37, "l"), ("Vietnam", 106, 19, "l"), ("Japan", 138, 36, "b")]),
 "soviet-1930": dict(year=1930, box=(15, 36, 110, 70), fill={**f2("White Russia", "Far Eastern SSR", "Georgia", "Armenia", "Azerbaijan")}, labels=[("Soviet Union", 72, 58, "b"), ("Ukraine", 32, 49, "b"), ("Poland", 20, 52, "")], dots=[("Moscow", 37.6, 55.75, "r"), ("Leningrad", 30.3, 59.9, "r")]),
 "germany-1930": dict(year=1930, box=(-1, 45, 27, 57), fill=f2("Germany", "East Prussia"), labels=[("Germany", 9.6, 49.6, "b"), ("East Prussia", 21.4, 54, "b"), ("France", 3, 47.4, ""), ("Poland", 20, 51.8, ""), ("Austria", 14.5, 47.4, ""), ("Czechoslovakia", 16.5, 49.5, "")], dots=[("Berlin", 13.4, 52.52, "t"), ("Munich", 11.58, 48.14, "t"), ("Weimar", 11.33, 50.98, "r")]),
 "china-1930": dict(year=1930, box=(84, 17, 147, 53), fill={**f2("Chinese Warlords"), **f1("Manchuria"), **f3("Empire of Japan")}, labels=[("China", 104, 34.5, "b"), ("Manchuria", 126, 46.5, "b"), ("Jiangxi", 115.5, 27.3, ""), ("Mongolia", 103, 46.5, "")], dots=[("Beijing", 116.4, 39.9, "l"), ("Nanking", 118.8, 32.05, "l"), ("Shanghai", 121.5, 31.2, "r"), ("Canton", 113.26, 23.13, "b"), ("Japan", 138, 36, "b")]),
 "appeasement-1930": dict(year=1930, box=(-1, 44.5, 27, 56.5), fill={**f2("Germany", "East Prussia"), **f1("Austria", "Czechoslovakia")}, labels=[("Germany", 10.3, 51.6, "b"), ("Austria", 14.5, 47.3, "b"), ("Czechoslovakia", 18, 49, "b"), ("France", 3, 47.4, ""), ("Poland", 20, 52, "")], dots=[("Rhineland", 7, 50.4, "l"), ("Munich", 11.58, 48.14, "t"), ("Sudetenland", 13.2, 50.35, "t"), ("Berlin", 13.4, 52.52, "t")]),
 "europe-ww2": dict(year=1938, box=(-10.5, 38, 50, 62.5), fill={**f2("Germany"), **f1("USSR", "Poland", "France", "United Kingdom")}, labels=[("Britain", -2, 53.4, "b"), ("France", 2.6, 46.7, "b"), ("Germany", 10.6, 50.6, "b"), ("Soviet Union", 38, 52.3, "b"), ("Poland", 22.5, 51, "b"), ("Italy", 12.6, 42.7, "")], dots=[("London", -.1, 51.5, "b"), ("Paris", 2.35, 48.86, "b"), ("Berlin", 13.4, 52.52, "t"), ("Warsaw", 21, 52.2, "t"), ("Leningrad", 30.3, 59.9, "r"), ("Moscow", 37.6, 55.75, "t"), ("Stalingrad", 44.5, 48.7, "l")]),
 "holocaust-places": dict(year=1938, box=(-2, 45, 36, 57), fill={**f2("Germany"), **f1("Poland", "Netherlands")}, labels=[("Germany", 10.6, 50.4, "b"), ("Poland", 22.4, 50.8, "b"), ("Soviet Union", 31, 52.6, ""), ("France", 3, 47.4, "")], dots=[("Amsterdam", 4.9, 52.37, "t"), ("Berlin", 13.4, 52.52, "t"), ("Warsaw", 21, 52.2, "t"), ("Kiev", 30.5, 50.45, "b")]),
 "pacific-1938": dict(year=1938, box=(74, -14, 210, 53), fill={**f3("Empire of Japan", "Saipan"), **f1("French Indo-China", "Laos", "Cambodia", "Cochin China", "Dutch East Indies", "Philippines", "Guam", "United States")}, labels=[("China", 106, 33, ""), ("Dutch East Indies", 114, -5.2, ""), ("Pacific Ocean", 172, 12, "")], dots=[("Manchuria", 125, 44, "t"), ("Tokyo", 139.7, 35.7, "r"), ("French Indochina", 106.5, 16.5, "l"), ("Hong Kong", 114.2, 22.3, "l"), ("Philippines", 121, 15, "r"), ("Pearl Harbor, Hawaii", 202, 21.35, "l")]),
 "europe-1945": dict(year=1945, box=(-8, 40, 42, 58), fill={"Germany (Soviet)": 3, "Germany (UK)": 1, "Germany (USA)": 2, "Germany (France)": 1, "Saar Protectorate": 1}, labels=[("Poland", 19.5, 52, ""), ("Soviet Union", 34, 53, ""), ("France", 2.6, 46.7, ""), ("Britain", -1.6, 52.4, ""), ("Italy", 12.6, 42.7, "")], dots=[("Berlin and Potsdam", 13.2, 52.45, "t"), ("Yalta", 34.15, 44.5, "b")]),
 "east-west-1945": dict(year=1945, box=(-10.5, 36, 45, 61), fill={"USSR": 2, **f2(*WARSAW_PACT), "Germany (Soviet)": 2}, labels=[("Soviet Union", 36, 53.5, "b"), ("Poland", 19.5, 52, "b"), ("Czechoslovakia", 17, 49.4, "b"), ("Hungary", 19.4, 47, "b"), ("Romania", 25, 45.8, "b"), ("Bulgaria", 25.2, 42.6, "b"), ("France", 2.6, 46.7, ""), ("Britain", -1.6, 52.4, ""), ("Italy", 12.6, 42.7, "")], dots=[("Moscow", 37.6, 55.75, "t")]),
 "germany-1960": dict(year=1960, box=(2, 46.3, 20, 55.8), fill={"West Germany": 1, "East Germany": 2}, labels=[("West Germany", 9, 49.6, "b"), ("East Germany", 12.3, 51.4, "b"), ("Poland", 17.5, 52, ""), ("Czechoslovakia", 15.8, 49.6, ""), ("France", 4.7, 48, "")], dots=[("Berlin", 13.4, 52.52, "t")]),
 "vietnam-1960": dict(year=1960, box=(96, 7.5, 115, 24.5), fill={**f2("Vietnam"), **f1("Laos", "Cambodia")}, labels=[("China", 110, 24, ""), ("Laos", 103, 19.6, "b"), ("Cambodia", 105, 12.6, "b"), ("Thailand", 100.5, 16, ""), ("North Vietnam", 109.4, 19.3, "b"), ("South Vietnam", 111.6, 13.4, "b")], dots=[("Hanoi", 105.85, 21.03, "r"), ("Saigon", 106.7, 10.78, "b")], dash=[(105.2, 17), (109.4, 17)]),
 "cuba-1960": dict(year=1960, box=(-91, 15, -66, 32), fill={**f3("Cuba"), **f1("United States")}, labels=[("United States", -85.5, 31.5, "b"), ("Haiti", -73, 17.6, ""), ("Jamaica", -77.3, 17.5, ""), ("Mexico", -89.7, 18.5, "")], dots=[("Miami", -80.2, 25.8, "r"), ("Havana", -82.4, 23.1, "l"), ("Bay of Pigs", -81.2, 22.1, "b")]),
 "soviet-1960": dict(year=1960, box=(5, 28, 100, 68), fill={"USSR": 2, **f1(*WARSAW_PACT, "East Germany")}, labels=[("Soviet Union", 65, 58, "b"), ("Afghanistan", 65.5, 33.6, "b"), ("Poland", 19.5, 52, ""), ("Iran", 54, 32, "")], dots=[("Berlin", 13.4, 52.5, "t"), ("Moscow", 37.6, 55.75, "t"), ("Chernobyl", 30.1, 51.3, "r")]),
 "europe-1994": dict(year=1994, box=(4, 38, 62, 62.5), fill={**f3("Estonia", "Latvia", "Lithuania"), **f2("Russia", "Byelarus", "Ukraine", "Moldova", "Georgia", "Armenia", "Azerbaijan", "Kazakhstan", "Uzbekistan", "Turkmenistan")}, labels=[("Russia", 46, 56, "b"), ("Ukraine", 31.5, 48.7, "b"), ("Belarus", 28.2, 53.2, "b"), ("Poland", 19.5, 52, ""), ("Romania", 25, 45.8, ""), ("Germany", 10.4, 50.6, ""), ("Georgia", 43.7, 42.2, ""), ("Lithuania", 23.9, 55.2, "w"), ("Latvia", 25.4, 56.9, "w"), ("Estonia", 25.8, 58.75, "w"), ("Kazakhstan", 57, 49, "")], dots=[("Berlin", 13.4, 52.52, "t"), ("Moscow", 37.6, 55.75, "t")]),
 "gulf-2000": dict(year=2000, box=(28, 12, 82, 43), fill={**f2("Iraq", "Afghanistan"), **f1("Kuwait", "Pakistan", "Iran")}, labels=[("Iraq", 43, 33.6, "b"), ("Iran", 54, 32.8, "b"), ("Afghanistan", 65.8, 33.6, "b"), ("Pakistan", 68.6, 28.4, "b"), ("Saudi Arabia", 45, 24, ""), ("Turkey", 35, 39, ""), ("India", 77.5, 23, "")], dots=[("Kuwait", 47.8, 29.3, "b")]),
 "arab-2010": dict(year=2010, box=(-18, 9, 62, 41), fill={"Tunisia": 3, **f2("Egypt", "Libya", "Syria", "Yemen"), **f1("Morocco", "Lebanon")}, labels=[("Libya", 17.5, 27, "b"), ("Egypt", 29.5, 26.3, "b"), ("Syria", 38.6, 35, "b"), ("Yemen", 47.6, 15.6, "b"), ("Morocco", -6, 32, "b"), ("Algeria", 2.5, 28, ""), ("Saudi Arabia", 45, 24, "")], dots=[("Tunisia", 9.4, 34.5, "r"), ("Lebanon", 35.8, 33.9, "l")]),
}


def draw(name, m, folder):
    west, south, east, north = m["box"]
    merc = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(max(-75, min(80, lat))) / 2))
    W = 680
    k = W / math.radians(east - west)
    H = round((merc(north) - merc(south)) * k)
    wrap = lambda x: x + 360 if east > 180 and x < 0 else x
    xy = lambda lon, lat: (math.radians(wrap(lon) - west) * k, (merc(north) - merc(lat)) * k)
    paths, used = [], set()
    for f in json.load(open(folder / f"world_{m['year']}.geojson"))["features"]:
        g = f["geometry"]
        if not g:
            continue
        d, who = "", str(f["properties"].get("NAME"))
        for poly in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
            pts = [[xy(p[0], p[1]) for p in ring] for ring in poly]
            if not any(-30 < x < W + 30 and -30 < y < H + 30 for x, y in pts[0]):
                xs, ys = [p[0] for p in pts[0]], [p[1] for p in pts[0]]
                if not (min(xs) < W and max(xs) > 0 and min(ys) < H and max(ys) > 0):
                    continue
            if max(p[0] for p in pts[0]) - min(p[0] for p in pts[0]) > 900 and east > 180:
                continue  # wraps the wrong way round the globe
            for ring in pts:
                out = []
                for x, y in ring:
                    p = (round(max(-60, min(W + 60, x)), 1), round(max(-60, min(H + 60, y)), 1))
                    if not out or math.dist(p, out[-1]) > 1:
                        out.append(p)
                if len(out) > 2:
                    d += "M" + "L".join(f"{x:g} {y:g}" for x, y in out) + "Z"
        if d:
            used.add(who)
            paths.append((m["fill"].get(who, m.get("base", 0)), d))
    # No name on this map matched a listed country: a spelling slip or a different name that year
    missing = [n for n in m["fill"] if n not in used and m["fill"][n]]
    land = "".join(f'<path fill="{SHADE[s]}" d="{d}"/>' for s, d in sorted(paths, key=lambda p: p[0]))
    halo = 'stroke="#fff" stroke-width="3" stroke-opacity=".8" paint-order="stroke" stroke-linejoin="round"'
    t = ""
    if "dash" in m:
        (a, b), (c, d) = (xy(*p) for p in m["dash"])
        t += f'<path d="M{a:.0f} {b:.0f}L{c:.0f} {d:.0f}" stroke="#000" stroke-width="2.5" stroke-dasharray="7 5"/>'
    for text, lon, lat, style in m["labels"]:
        x, y = xy(lon, lat)
        size = 13 if style == "w" and len(text) > 5 else 17 if style else 15
        look = f' font-weight="700" fill="#fff"' if style == "w" else f' font-weight="700" {halo}' if style else f" {halo}"
        t += f'<text x="{x:.0f}" y="{y + 5:.0f}" font-size="{size}"{look}>{text}</text>'
    for text, lon, lat, side in m["dots"]:
        x, y = xy(lon, lat)
        if side == "line":
            t += f'<path d="M240 {H - 76}L{x - 5:.0f} {y + 7:.0f}" stroke="#000" stroke-width="1.5"/>'
            tx, ty, anchor = 236, H - 60, "middle"
        else:
            tx, ty, anchor = {"r": (x + 10, y + 5, "start"), "l": (x - 10, y + 5, "end"), "t": (x, y - 11, "middle"), "b": (x, y + 21, "middle")}[side]
        t += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="5" stroke="#fff" stroke-width="1.5"/><text x="{tx:.0f}" y="{ty:.0f}" text-anchor="{anchor}" font-size="15" font-weight="700" {halo}>{text}</text>'
    names = ", ".join([x[0] for x in m["labels"]] + [x[0] for x in m["dots"]])
    svg = (f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Map showing {names}."><rect width="{W}" height="{H}" fill="#fff"/>'
           f'<g stroke="#fff" stroke-width="1" stroke-linejoin="round">{land}</g><g text-anchor="middle">{t}</g></svg>')
    (Path(__file__).parent / "maps" / f"{name}.svg").write_text(svg, encoding="utf-8")
    print(f"{name}: {len(svg) // 1024} KB, {W}x{H}" + (f"  NOT FOUND: {missing}" if missing else ""))


if __name__ == "__main__":
    for name, m in MAPS.items():
        draw(name, m, Path(sys.argv[1]))
