#!/usr/bin/env python3
"""Build dods/data/route.geojson: every leg of the journey with mode, confidence and geometry.

Sea legs: searoute (shipping lane network) or hand-set waypoints, checked against Natural Earth land.
Rail legs: 1885 station waypoints (to be replaced by OSM traces of the old lines in stage 3).
Coach, horse, boat and lake legs: hand-traced from the diary's description.
Longitudes run continuously eastward from England (0) round to England again (360), so the whole
loop draws without a break across the 180th meridian.
"""
import json, math, sys
import searoute as sr
from shapely.geometry import shape, LineString, Point
from shapely.ops import unary_union

OUT = sys.argv[1]
P = {p['id']: p for p in json.load(open(sys.argv[2]))}
R = {r['leg_id']: r for r in json.load(open(sys.argv[3]))}
from shapely.validation import make_valid
from shapely.prepared import prep
land = prep(unary_union([make_valid(shape(f['geometry'])) for f in json.load(open(sys.argv[4]))['features']]))

def ll(pid): p = P[pid]; return [p['lon'], p['lat']]

def unwrap(coords, start_east=False):
    out = []
    for lon, lat in coords:
        if out:
            prev = out[-1][0]
            while lon - prev > 180: lon -= 360
            while prev - lon > 180: lon += 360
        out.append([round(lon, 5), round(lat, 5)])
    return out

def densify(coords, step_deg=0.5):
    """Great-circle-ish densify for long hand-set sea legs (linear in lon/lat is fine at this scale)."""
    out = [coords[0]]
    for a, b in zip(coords, coords[1:]):
        n = max(1, int(math.hypot(b[0]-a[0], b[1]-a[1]) / step_deg))
        for i in range(1, n + 1):
            out.append([a[0] + (b[0]-a[0])*i/n, a[1] + (b[1]-a[1])*i/n])
    return out

def sea(a, b, restrictions=('suez', 'panama')):
    r = sr.searoute(a, b, restrictions=list(restrictions))
    c = r['geometry']['coordinates']
    return [a] + c + [b]

def rail(leg_id, reverse=False):
    w = [[x['lon'], x['lat']] for x in R[leg_id]['waypoints']]
    return w[::-1] if reverse else w

def land_hits(coords, skip_ends_km=6):
    """Points (other than the harbour ends) that fall on land."""
    hits = []
    for i, (lon, lat) in enumerate(densify(coords, 0.05)):
        lon2 = ((lon + 180) % 360) - 180
        pt = Point(lon2, lat)
        if land.contains(pt):
            d0 = math.hypot(lon - coords[0][0], lat - coords[0][1]) * 111
            d1 = math.hypot(lon - coords[-1][0], lat - coords[-1][1]) * 111
            if d0 > skip_ends_km and d1 > skip_ends_km: hits.append((round(lon2, 3), round(lat, 3)))
    return hits

LEGS = []
def leg(id, frm, to, start, end, mode, confidence, coords, source, pages, note='', vessel=None, check_land=False):
    LEGS.append(dict(id=id, frm=frm, to=to, start=start, end=end or start, mode=mode, confidence=confidence,
                     coords=coords, source=source, pages=pages, note=note, vessel=vessel, check_land=check_land))

# ---------- Outward
leg('manchester-plymouth', 'manchester', 'plymouth', '1884-12-05', None, 'rail', 'described',
    rail('manchester-plymouth'), 'rail-waypoints', [5],
    'Midland train from Manchester, changing at Bristol. Stations between are the usual route of the day, not named by Dods.')
leg('plymouth-hobart', 'plymouth', 'hobart', '1884-12-06', '1885-01-12', 'sea', 'reconstructed',
    sea([-4.14, 50.36], [147.34, -42.88]), 'searoute', [5, 6],
    'Ionic, Shaw Savill and Albion line. Dods records only the Bay of Biscay; the pages for the rest of the voyage are missing or were never written. Drawn by the usual route round the Cape of Good Hope.',
    vessel='Ionic', check_land=True)
leg('hobart-wellington', 'hobart', 'wellington', '1885-01-13', '1885-01-20', 'sea', 'described',
    [[147.34, -42.88], [147.6, -43.3], [148.5, -43.6], [152, -42.5], [160, -41.2], [168, -40.6], [172.5, -40.35],
     [173.6, -40.42], [174.2, -40.85], [174.45, -41.2], [174.62, -41.36], [174.83, -41.37], [174.845, -41.30], [174.80, -41.285], [174.78, -41.283]],
    'hand-traced', [7, 8],
    'Across the Tasman to Cook Strait, passing the north-west coast of the South Island with Mount Taranaki in view to the north.',
    vessel='Ionic', check_land=True)

# ---------- Wellington
leg('wellington-lower-hutt', 'wellington', 'lower-hutt', '1885-01-24', None, 'rail', 'described',
    rail('wellington-lower-hutt'), 'rail-waypoints', [12], 'Out and back by rail along the harbour shore.')

# ---------- To Otago
leg('wellington-port-chalmers', 'wellington', 'port-chalmers', '1885-01-28', '1885-01-30', 'sea', 'described',
    [[174.78, -41.283], [174.80, -41.29], [174.845, -41.30], [174.83, -41.38], [174.6, -41.55], [174.4, -41.9],
     [173.9, -42.4], [173.5, -43.0], [173.35, -43.5], [173.3, -43.9], [172.9, -44.2], [172.2, -44.5], [171.6, -44.75], [171.2, -45.2],
     [170.9, -45.6], [170.76, -45.77], [170.72, -45.785], [170.66, -45.80], [170.625, -45.815]],
    'hand-traced', [18, 19], 'Down the east coast with the South Island in view, anchoring off the Otago Heads before steaming up to Port Chalmers.',
    check_land=True)
leg('port-chalmers-dunedin', 'port-chalmers', 'dunedin', '1885-01-30', None, 'rail', 'described',
    rail('port-chalmers-dunedin'), 'rail-waypoints', [19])
leg('dunedin-invercargill', 'dunedin', 'invercargill', '1885-02-03', None, 'rail', 'described',
    rail('dunedin-invercargill'), 'rail-waypoints', [26, 27, 30])
leg('invercargill-kingston', 'invercargill', 'kingston', '1885-02-04', None, 'rail', 'described',
    rail('invercargill-kingston'), 'rail-waypoints', [30, 31])

# ---------- Lake Wakatipu
WAKA_S = [[168.7135, -45.3330], [168.722, -45.30], [168.735, -45.26], [168.745, -45.20], [168.742, -45.13],
          [168.73, -45.075], [168.70, -45.047], [168.665, -45.037]]
WAKA_N = [[168.665, -45.037], [168.62, -45.052], [168.56, -45.072], [168.50, -45.078], [168.45, -45.065],
          [168.41, -45.03], [168.395, -44.97], [168.385, -44.91], [168.37, -44.865], [168.352, -44.845]]
leg('kingston-queenstown', 'kingston', 'queenstown', '1885-02-04', None, 'lake-steamer', 'described', WAKA_S, 'hand-traced', [31, 32])
leg('queenstown-kinloch', 'queenstown', 'kinloch-wakatipu', '1885-02-06', None, 'lake-steamer', 'described', WAKA_N, 'hand-traced', [33])
leg('kinloch-queenstown', 'kinloch-wakatipu', 'queenstown', '1885-02-10', None, 'lake-steamer', 'described', WAKA_N[::-1], 'hand-traced', [38, 39])
leg('queenstown-kingston', 'queenstown', 'kingston', '1885-02-11', None, 'lake-steamer', 'described', WAKA_S[::-1], 'hand-traced', [39],
    vessel='Mountaineer')

# ---------- North to Christchurch (pages 40 and 41 missing)
leg('kingston-dunedin', 'kingston', 'dunedin', '1885-02-11', '1885-02-13', 'rail', 'reconstructed',
    rail('kingston-dunedin'), 'rail-waypoints', [39, 40, 41],
    'Pages 40 and 41 are missing. He left Kingston by rail on 11 February past the moraine; the line via Lumsden and Gore (open 1880) is the likely way back to Dunedin.')
leg('dunedin-christchurch', 'dunedin', 'christchurch', '1885-02-14', None, 'rail', 'described',
    rail('dunedin-christchurch'), 'rail-waypoints', [42, 43],
    'Oamaru, Timaru and the Canterbury Plains to Christchurch, arriving at eight.')

# ---------- Banks Peninsula
leg('christchurch-birdlings-flat', 'christchurch', 'birdlings-flat', '1885-02-17', None, 'rail', 'described',
    rail('christchurch-birdlings-flat'), 'rail-waypoints', [47], 'Little River branch, open only as far as Birdlings Flat in 1885.')
leg('birdlings-flat-kinloch', 'birdlings-flat', 'kinloch-banks-peninsula', '1885-02-17', None, 'coach', 'described',
    [[172.7058, -43.8244], [172.722, -43.818], [172.738, -43.808], [172.755, -43.795], [172.772, -43.782], [172.79, -43.771],
     [172.778, -43.774], [172.765, -43.779]], 'hand-traced', [47, 48],
    'By coach up the valley beside Lake Forsyth to Little River, then into the neighbouring glen to the Buchanans\' place.')
leg('little-river-akaroa-hills', 'little-river', 'akaroa', '1885-02-18', None, 'coach', 'reconstructed',
    [[172.79, -43.771], [172.81, -43.762], [172.835, -43.752], [172.855, -43.752], [172.872, -43.757]],
    'hand-traced', [49, 50], 'A long drive up the hills until Akaroa Harbour came in sight; out and back.')
leg('kinloch-christchurch', 'kinloch-banks-peninsula', 'christchurch', '1885-02-19', None, 'coach', 'described',
    [[172.765, -43.779], [172.778, -43.774], [172.79, -43.771], [172.772, -43.782], [172.755, -43.795], [172.738, -43.808],
     [172.722, -43.818], [172.7058, -43.8244]] + rail('christchurch-birdlings-flat', reverse=True)[1:], 'hand-traced', [50],
    'Back by coach to Birdlings Flat and rail to Christchurch.')

# ---------- North by sea
leg('christchurch-lyttelton-1', 'christchurch', 'lyttelton', '1885-02-20', None, 'rail', 'reconstructed',
    rail('christchurch-lyttelton'), 'rail-waypoints', [51], 'He sailed from Lyttelton at 8; the rail tunnel was the usual way to the port.')
leg('lyttelton-wellington', 'lyttelton', 'wellington', '1885-02-20', '1885-02-21', 'sea', 'described',
    [[172.72, -43.607], [172.76, -43.62], [172.82, -43.62], [172.9, -43.58], [173.15, -43.45], [173.6, -42.9], [174.1, -42.3],
     [174.45, -41.85], [174.7, -41.5], [174.83, -41.38], [174.845, -41.30], [174.80, -41.285], [174.78, -41.283]],
    'hand-traced', [51], vessel='Tarawera', check_land=True)
leg('wellington-auckland', 'wellington', 'auckland', '1885-02-21', '1885-02-24', 'sea', 'described',
    [[174.78, -41.283], [174.80, -41.29], [174.845, -41.30], [174.83, -41.37], [174.84, -41.44], [175.0, -41.52], [175.25, -41.67],
     [175.45, -41.63], [175.85, -41.5], [176.15, -41.25], [176.5, -40.9], [176.75, -40.45], [177.15, -40.0], [177.25, -39.7],
     [177.05, -39.52], [176.95, -39.48],  # off Napier, 22nd
     [177.25, -39.5], [177.6, -39.45], [178.05, -39.3], [178.15, -39.0], [178.1, -38.72],   # off Gisborne, 23rd
     [178.45, -38.4], [178.65, -37.9], [178.72, -37.65], [178.4, -37.4], [177.6, -37.3], [176.8, -37.1], [176.3, -36.8], [175.95, -36.45],
     [175.75, -36.36], [175.55, -36.36], [175.38, -36.41], [175.15, -36.55], [174.98, -36.68], [174.92, -36.75], [174.85, -36.82], [174.78, -36.84]],
    'hand-traced', [51, 52], 'Calling off Napier and Gisborne without going ashore, then round East Cape to Auckland past Rangitoto.',
    vessel='Tarawera', check_land=True)

# ---------- Waikato and the Hot Lakes
leg('auckland-cambridge', 'auckland', 'cambridge', '1885-02-27', None, 'rail', 'described',
    rail('auckland-cambridge'), 'rail-waypoints', [54])
leg('cambridge-ohinemutu', 'cambridge', 'ohinemutu', '1885-02-28', None, 'coach', 'reconstructed',
    [[175.467, -37.883], [175.56, -37.92], [175.66, -37.95], [175.758, -37.977], [175.83, -37.995], [175.9, -38.03],
     [175.98, -38.07], [176.08, -38.10], [176.16, -38.09], [176.215, -38.085], [176.24, -38.11], [176.252, -38.133]],
    'hand-traced', [55], 'The coach road over the Mamaku plateau, 52 miles, rising to 2000 feet through the bush. Line drawn through the likely stages.')
leg('ohinemutu-te-wairoa', 'ohinemutu', 'te-wairoa', '1885-03-02', None, 'coach', 'described',
    [[176.252, -38.133], [176.258, -38.15], [176.265, -38.165], [176.29, -38.18], [176.315, -38.19], [176.33, -38.205],
     [176.35, -38.212], [176.383, -38.2167]], 'hand-traced', [57, 58], 'Eleven miles past two small lakes (Tikitapu and Rotokakahi) to Te Wairoa.')
leg('te-wairoa-terraces', 'te-wairoa', 'pink-and-white-terraces', '1885-03-03', None, 'boat', 'reconstructed',
    [[176.383, -38.2167], [176.395, -38.218], [176.41, -38.228], [176.424, -38.242], [176.432, -38.254], [176.428, -38.262], [176.42, -38.265]],
    'hand-traced', [58], 'By boat across Lake Tarawera, then on foot to Lake Rotomahana and the terraces. Both were destroyed in the eruption of 10 June 1886.')
leg('terraces-ohinemutu', 'pink-and-white-terraces', 'ohinemutu', '1885-03-03', None, 'coach', 'reconstructed',
    [[176.42, -38.265], [176.428, -38.262], [176.432, -38.254], [176.424, -38.242], [176.41, -38.228], [176.395, -38.218], [176.383, -38.2167],
     [176.35, -38.212], [176.33, -38.205], [176.315, -38.19], [176.29, -38.18], [176.265, -38.165], [176.258, -38.15], [176.252, -38.133]],
    'hand-traced', [59], 'Back across the lake and on to Ohinemutu the same evening.')
leg('ohinemutu-cambridge', 'ohinemutu', 'cambridge', '1885-03-04', None, 'coach', 'reconstructed',
    LEGS[-5]['coords'][::-1] if False else [[176.252, -38.133], [176.24, -38.11], [176.215, -38.085], [176.16, -38.09], [176.08, -38.10],
     [175.98, -38.07], [175.9, -38.03], [175.83, -37.995], [175.758, -37.977], [175.66, -37.95], [175.56, -37.92], [175.467, -37.883]],
    'hand-traced', [59], 'A scramble for coach seats and rain nearly all day.')
leg('cambridge-auckland', 'cambridge', 'auckland', '1885-03-05', None, 'rail', 'described',
    rail('auckland-cambridge', reverse=True), 'rail-waypoints', [59, 60])

# ---------- Hauraki Gulf and Coromandel
AKL_OUT = [[174.78, -36.84], [174.85, -36.82], [174.88, -36.80], [174.86, -36.76]]
leg('auckland-waiwera', 'auckland', 'waiwera', '1885-03-12', None, 'sea', 'described',
    AKL_OUT + [[174.9, -36.70], [174.9, -36.64], [174.88, -36.59], [174.8, -36.565], [174.73, -36.558], [174.703, -36.56]], 'hand-traced', [61],
    'A rough five-hour passage; passengers landed through the surf by boat and cart.', check_land=True)
leg('waiwera-auckland', 'waiwera', 'auckland', '1885-03-19', None, 'sea', 'reconstructed',
    LEGS[-1]['coords'][::-1], 'hand-traced', [63], 'Back in Auckland by the 19th; the diary does not say how. Probably by steamer.')
GULF_E = [[174.84, -36.72], [174.95, -36.62], [175.1, -36.52], [175.3, -36.43], [175.45, -36.35], [175.62, -36.38], [175.78, -36.47],
          [175.86, -36.53]]
leg('auckland-mercury-bay', 'auckland', 'mercury-bay-whitianga', '1885-03-23', '1885-03-24', 'sea', 'described',
    AKL_OUT + GULF_E + [[175.89, -36.565], [175.88, -36.575], [175.89, -36.6], [175.86, -36.68], [175.80, -36.77], [175.74, -36.82], [175.71, -36.83]],
    'hand-traced', [64, 65], 'Glenelg. Off Mercury Island before dawn; the wind was too strong for a boat to come out, so he was carried on and put ashore at Mercury Bay.',
    vessel='Glenelg', check_land=True)
leg('mercury-bay-island', 'mercury-bay-whitianga', 'great-mercury-island', '1885-03-25', None, 'sea', 'described',
    [[175.71, -36.83], [175.74, -36.82], [175.80, -36.77], [175.86, -36.68], [175.89, -36.6], [175.88, -36.578]],
    'hand-traced', [67, 68], 'Glenelg again, with the injured woodman aboard; landed by boat at the island after nine at night.', vessel='Glenelg', check_land=True)
leg('island-ride', 'great-mercury-island', 'peach-tree-grove', '1885-03-27', None, 'ride', 'reconstructed',
    [[175.885, -36.575], [175.90, -36.59], [175.915, -36.60], [175.93, -36.607], [175.94, -36.615]], 'hand-traced', [69, 70],
    'On horseback along the south coast to Peach Tree Grove and back across the middle of the island.')
leg('island-auckland', 'great-mercury-island', 'auckland', '1885-03-27', '1885-03-28', 'sea', 'described',
    [[175.88, -36.578], [175.89, -36.565], [175.86, -36.53]] + GULF_E[::-1][1:] + AKL_OUT[::-1], 'hand-traced', [70],
    'Night steamer to Auckland, arriving early in the morning.', check_land=True)

# ---------- South again and home
leg('auckland-wellington', 'auckland', 'wellington', '1885-04-02', '1885-04-05', 'sea', 'described',
    LEGS[[l['id'] for l in LEGS].index('wellington-auckland')]['coords'][::-1], 'hand-traced', [71, 72],
    'Wairarapa: a stop at Gisborne (no landing) and a morning ashore at Napier.', vessel='Wairarapa', check_land=True)
leg('wellington-lyttelton', 'wellington', 'lyttelton', '1885-04-06', '1885-04-07', 'sea', 'described',
    LEGS[[l['id'] for l in LEGS].index('lyttelton-wellington')]['coords'][::-1], 'hand-traced', [73], 'Held back a day for the English mail.', check_land=True)
leg('lyttelton-christchurch', 'lyttelton', 'christchurch', '1885-04-07', '1885-04-10', 'rail', 'described',
    rail('christchurch-lyttelton', reverse=True), 'rail-waypoints', [73, 74, 75], 'Several trips up to Christchurch while staying at the British Hotel, Lyttelton.')

HORN = [[172.72, -43.607], [172.76, -43.62], [172.82, -43.60], [172.86, -43.585], [173.1, -43.6], [173.3, -43.75], [174, -44.4], [180, -46.5], [190, -48.6], [200, -50.2], [215, -52.2],
        [230, -53.6], [245, -54.7], [260, -55.5], [275, -56.1], [287, -56.35], [292.7, -56.35],  # off Cape Horn, 30 miles
        [295.5, -55.6], [296.5, -54.6], [297.5, -52.5], [299, -49.5], [302, -46.0], [306, -42.5], [309.5, -37.0], [312.5, -31.5],
        [315.0, -26.5], [316.4, -23.6], [316.83, -23.02], [316.84, -22.93]]
leg('lyttelton-rio', 'lyttelton', 'rio-de-janeiro', '1885-04-12', '1885-05-03', 'sea', 'described', densify(HORN, 2.0), 'hand-traced', [76, 77, 78, 79, 80],
    'Tainui. A somewhat northerly course, adding about 400 miles, then Cape Horn at noon on 26 April, seen from 30 miles with Tierra del Fuego snow-covered behind it.',
    vessel='Tainui', check_land=True)
HOME = [[316.84, -22.93], [316.85, -23.05], [316.9, -23.1], [317.5, -23.15], [318.3, -23.15], [319.0, -22.4], [320.7, -20.0], [322, -16.0], [327, -9.0], [331, -3.0], [333.5, 1.0],
        [335.0, 8.0], [335.7, 12.5], [336.0, 15.2],  # past Fogo, 17 May the peak bore south west
        [337.5, 19.0], [340.0, 24.0], [341.6, 27.3], [342.5, 27.75], [343.3, 27.85], [344.0, 28.3],  # Hierro, Gomera, Tenerife
        [345.0, 31.5]]
leg('rio-canaries', 'rio-de-janeiro', 'tenerife', '1885-05-05', '1885-05-18', 'sea', 'described', densify(HOME, 2.0), 'hand-traced', [84, 85, 86],
    'Across the line on 11 May, past Fogo in the Cape Verde Islands, then between the Canary Islands with Tenerife 35 miles off.',
    vessel='Tainui', check_land=True)
leg('canaries-plymouth', 'tenerife', 'plymouth', '1885-05-18', '1885-05-24', 'sea', 'reconstructed',
    densify([[345.0, 31.5], [347.0, 36.0], [349.5, 41.0], [350.5, 44.5], [353.5, 47.6], [354.9, 48.6], [355.86, 50.30]], 2.0),
    'hand-traced', [86], 'The diary ends among the Canary Islands. The last week to the Channel is drawn as a reconstruction.', vessel='Tainui', check_land=True)

# ---------- unwrap so the line runs continuously eastward, then check land
features, report = [], []
offset = 0.0
for i, L in enumerate(LEGS):
    c = unwrap(L['coords'])
    if features:
        # keep each leg's longitudes near the end of the previous leg on the outward/return loop
        pass
    L['coords'] = c
for L in LEGS:
    hits = land_hits(L['coords']) if L['check_land'] else []
    if hits: report.append((L['id'], len(hits), hits[:6]))
    features.append({'type': 'Feature', 'geometry': {'type': 'LineString', 'coordinates': L['coords']},
                     'properties': {k: L[k] for k in ('id', 'frm', 'to', 'start', 'end', 'mode', 'confidence', 'source', 'pages', 'note', 'vessel')}})
json.dump({'type': 'FeatureCollection', 'note': 'Generated by tools/build_legs.py. Longitudes run 0 to 360 on the homeward leg so the loop draws unbroken.',
           'features': features}, open(OUT, 'w'), ensure_ascii=False)
print(len(features), 'legs')
for r in report: print('LAND', r)
