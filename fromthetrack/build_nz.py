#!/usr/bin/env python3
"""Make nz/<route>.json (road line, drive times, towns, places) and nz/routes.json for the New Zealand road trips.

Edit ROUTES and PLACES, then run: python3 fromthetrack/build_nz.py
The line (nz/<route>.line.txt, "lat lon" pairs) comes from tools/roads.html?line=<route>&show=line, read off the live page.
Positions come from the same map data (tools/roads.html show=find, stops, peaks, rivers), never from memory.
off = km each way by road from the route, from tools/roads.html show=detour. None for things seen from the car.
sure: 1 = a written source says it is seen from the road, or it is on the road or the shore. 0 = shown as "likely".
Side and distance are worked out here from the road itself. Side is L or R going from the first end to the second.
"""
import json, math, os, re, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__)) + "/nz/"
TA, NZTA, DOC = "https://teara.govt.nz/en/", "https://www.nzta.govt.nz/", "https://www.doc.govt.nz/"
CHECKED = "31 December 2026"
ROUTES = [{"id": "akl-wgtn", "name": "Auckland to Wellington", "a": "Auckland", "b": "Wellington", "road": "SH1", "refs": ["1"],
  # km from, km to, usual speed, 1 = expressway or motorway (no slowing for bends)
  "speeds": [(0, 24, 85, 1), (24, 147.5, 98, 1), (147.5, 171.8, 84, 0), (171.8, 173.6, 48, 0), (173.6, 181, 90, 0), (181, 185, 52, 0), (185, 203, 90, 0),
    (203, 206, 50, 0), (206, 259, 92, 0), (259, 272, 88, 0), (272, 319, 84, 0), (319, 321, 65, 0), (321, 381, 92, 0), (381, 383.5, 60, 0), (383.5, 408.5, 92, 0),
    (408.5, 411.5, 50, 0), (411.5, 456.6, 90, 0), (456.6, 458.4, 50, 0), (458.4, 490.4, 90, 0), (490.4, 492.4, 50, 0), (492.4, 496.8, 90, 0), (496.8, 498.8, 50, 0),
    (498.8, 527.8, 92, 0), (527.8, 530, 60, 0), (530, 545.5, 90, 0), (545.5, 549.4, 48, 0), (549.4, 561, 80, 0), (561, 600, 97, 1), (600, 627, 95, 1), (627, 700, 85, 1)],
  "towns": [("Auckland", -36.8632, 174.7651), ("Pōkeno", -37.2460, 175.0269), ("Hamilton turn-off", -37.8061, 175.3482), ("Tīrau", -37.97701, 175.75631), ("Putāruru", -38.05139, 175.77855),
    ("Tokoroa", -38.21862, 175.87349), ("Taupō turn-off", -38.6097, 176.0922), ("Tūrangi", -38.98959, 175.81048), ("Waiouru", -39.47954, 175.66835), ("Taihape", -39.67650, 175.79947),
    ("Mangaweka", -39.80963, 175.78889), ("Hunterville", -39.93602, 175.56979), ("Bulls", -40.17439, 175.38549), ("Foxton", -40.47447, 175.28119), ("Levin", -40.62146, 175.28619),
    ("Paraparaumu", -40.89873, 175.01129), ("Wellington", -41.2746, 174.7749)]}]

def see(n, tags, lat, lon, side, sure, note, src): return dict(n=n, kind="see", tags=tags.split(), at=(lat, lon), side=side, sure=sure, note=note, src=src)
def stop(n, tags, lat, lon, off, stay, cost, kids, note, src, **more): return dict(n=n, kind="stop", tags=tags.split(), at=(lat, lon), side="", sure=1, off=off, stay=stay, cost=cost, kids=kids, note=note, src=src, **more)
# Tags, first one gives the colour: sea mountain water landmark history maori quirky lookout walk wildlife waterfall play food toilets garden paid (paid is a label only, never a filter)
PLACES = {"akl-wgtn": [
 see("Maungawhau / Mount Eden", "mountain maori", -36.877, 174.764, "R", 0, "At 196 m, the highest volcano in Auckland. It was a huge pā, home to thousands of people.", "https://maunga.nz/maunga/maungawhau"),
 stop("Auckland Botanic Gardens", "garden play toilets food", -37.01283, 174.90770, .6, "1 hour", "Free", "Good for children: the Potter Children's Garden has a jungle, a desert and a maze.", "A big garden right beside the motorway, with outdoor sculpture and a café.", "https://www.aucklandbotanicgardens.co.nz/visit-us/"),
 stop("Whangamarino Redoubt and Te Teoteo's Pā", "history maori walk", -37.29403, 175.06306, .4, "30 min", "Free", "Easy, but it is a hill walk with few things for small children.", "A 25 minute walk to a British redoubt and an older pā, both used in the Waikato War. Get there from Oram Road.", DOC + "link/5d46e0456edc4f1e801547c8e5a15b2c.aspx"),
 stop("Rangiriri Pā", "maori history", -37.42825, 175.13006, .6, "30 min", "Free to walk, tours cost extra", "Room to run about, but it is a battlefield, so treat it with respect.", "The decisive battle of the Waikato War was fought here on 20 November 1863. Signs explain the trenches, and part of them has been rebuilt by Ngāti Naho.", "https://nzhistory.govt.nz/media/photo/rangiriri"),
 see("Huntly Power Station", "landmark", -37.54389, 175.15278, "R", 0, "Two chimneys, each 150 m high, beside the Waikato River. SH1 now passes about 4 km to the east.", "https://en.wikipedia.org/wiki/Huntly_Power_Station"),
 see("Waka Maumahara", "maori quirky landmark", -37.68076, 175.21390, "L", 1, "A 16 m stainless steel sculpture by Fred Graham, marking the journey of the Tainui waka.", "https://nzta.govt.nz/media-releases/new-sculpture-adorns-waikato-expressway"),
 stop("Hamilton Gardens", "garden play food toilets paid", -37.80614, 175.30260, 4.5, "1.5 to 2 hours", "Adults from outside Hamilton $20 to $27.50 (its own pages differ), under 16 free", "Good for children: a playground, a lake and gardens like film sets.", "Eighteen walled gardens, from ancient Egypt to the surreal. The outer gardens and playground are free.", "https://hamiltongardens.co.nz/plan-your-visit-to-hamilton-gardens/mygardenspass"),
 see("Lake Karāpiro", "water", -37.94432, 175.56512, "R", 1, "A long lake made in 1947 by damming the Waikato River, and one of the country's top rowing courses. There is a rest area with toilets beside SH1.", "https://nzhistory.govt.nz/media/video/lake-karapiro-roadside-stories"),
 see("Maungatautari", "mountain wildlife", -38.01890, 175.57599, "R", 0, "An old volcano, 797 m high. A 47 km fence keeps pests out so native birds can live there.", "https://www.waikatoregion.govt.nz/story-hub/sanctuary-mountain-maungatautari-fence"),
 stop("Tīrau's corrugated iron animals", "quirky toilets food", -37.97701, 175.75631, 0, "15 min", "Free", "Good for children: you can walk up to a giant dog and sheep.", "A dog, a sheep and a ram as big as buildings, all made of corrugated iron. The dog has the information centre and public toilets.", TA + "interactive/35240/roadside-stories-tirau-corrugated-iron-capital"),
 stop("Blue Spring, Te Waihou Walkway", "walk water toilets", -38.01949, 175.81351, 3.1, "45 min, or 3 hours for the whole track", "Free", "Fine for children on the short walk. Keep them close by the water.", "Very clear, very blue spring water. The short way is 15 minutes on foot from the Leslie Road car park, about 4 km past this one. Parking fills up on holidays, and you can't park on the highway.", "https://southwaikato.govt.nz/our-district/sport-and-recreation/parks-and-reserves/te-waihou-walkway"),
 stop("New Zealand Timber Museum", "history toilets food paid", -38.06868, 175.79050, .2, "1 hour", "Adult $12.50, child $7", "Good for children, above all TrainWorld, which opens fewer days than the museum.", "Old sawmill buildings, bush machines and model trains, right beside the road. Open 9am to 3pm.", "https://sites.google.com/nztm.org.nz/nztm/home"),
 stop("Tokoroa's Talking Poles and Pine Man", "quirky toilets play", -38.21862, 175.87349, .1, "15 min", "Free", "Good for children: a skate park and toilets are close by.", "More than 40 carved poles for the many cultures of a timber town. The Pine Man is a forestry worker with his chainsaw.", "https://www.southwaikato.govt.nz/our-district/arts-and-culture/talking-poles"),
 stop("Hatupatu's Rock", "maori", -38.37797, 176.00175, 0, "5 min", "Free", "A good story for children.", "The rock that opened to hide Hatupatu from Kurangaituku, part bird and part woman. It is wāhi tapu (sacred), so look but don't climb or take anything.", TA + "photograph/30824/hatupatus-rock"),
 see("Pōhaturoa", "mountain maori", -38.40172, 176.00849, "R", 0, "A steep volcanic plug, 520 m high, standing over Lake Ātiamuri.", "https://southwaikato.govt.nz/our-district/about-district/atiamuri"),
 see("Waikato River at Ātiamuri", "water", -38.39242, 176.01339, "B", 1, "New Zealand's longest river. SH1 crosses it here, beside one of its hydro power stations.", "https://southwaikato.govt.nz/our-district/about-district/atiamuri"),
 see("Steam at Wairākei", "landmark", -38.62036, 176.07341, "R", 0, "Steam from New Zealand's first geothermal power station, built between 1956 and 1963. Best on a cold morning.", TA + "volcanic-plateau-places/page-9"),
 stop("Aratiatia Rapids", "water walk lookout toilets", -38.61861, 176.13662, 4.2, "30 min", "Free", "Good for children who stay on the track. Never go down to the river bed.", "Dam gates open and flood a dry gorge for 15 minutes. It is only worth the trip at those times.", DOC + "link/5a3f05c0d3584e6f81b8773d11017135.aspx", release={"summer": [10, 12, 14, 16], "winter": [10, 12, 14]}),
 stop("Craters of the Moon", "walk quirky toilets paid", -38.64430, 176.07139, 4.6, "1 hour", "Adult $10, child $5, under 5 free", "Fine for children who will stay on the boardwalk.", "Steaming craters and bubbling mud on an easy loop walk. Open from 9:30am, last entry 4pm.", "https://lovetaupo.com/en/operators/craters-of-the-moon-geothermal-walk"),
 stop("Huka Falls", "waterfall lookout walk toilets", -38.64944, 176.08881, 4.1, "20 min", "Free", "Good for children: the lookout is a few minutes' walk.", "The Waikato River squeezed through a narrow gap, bright blue and very loud. The car park is locked from 5:30pm to 8:30am.", DOC + "link/9aed265315cd4a3096e97391441f9d1f.aspx"),
 see("Mount Tauhara", "mountain maori", -38.69409, 176.16316, "L", 0, "A 1,088 m volcano. In the Ngāti Tūwharetoa story, it is one of the mountains that fought for Pīhanga and lost.", TA + "whenua-how-the-land-was-shaped/page-4"),
 stop("Taupō's DC-3 and playground", "quirky food play toilets", -38.68963, 176.07167, 4.2, "30 min", "Free to look, food costs extra", "Good for children: you can sit in a real aeroplane, beside a playground.", "A 1943 aeroplane that is now part of a McDonald's, close to the lake front.", "https://www.lovetaupo.com/en/operators/mcdonalds/"),
 see("Lake Taupō", "water mountain", -38.80, 176.03, "R", 1, "New Zealand's biggest lake fills the crater of its biggest volcano. SH1 follows the shore for about 40 km.", TA + "volcanic-plateau-places/page-10"),
 stop("Jellicoe Point", "water toilets", -38.88047, 175.97383, 0, "15 min", "Free", "Watch children near the road and the water.", "A lakeshore reserve with picnic spots and toilets, looking across Lake Taupō.", "https://www.nzmca.org.nz/trails/waipehi-walk"),
 see("Tongariro River", "water", -38.98598, 175.81905, "B", 1, "New Zealand's best-known trout river. Look for people fishing in it.", TA + "volcanic-plateau-places/page-14"),
 stop("Tongariro National Trout Centre", "wildlife walk toilets paid", -39.01898, 175.80894, .1, "45 min", "Adult $22, child $12", "Good for children: an underwater window into a trout stream.", "Trout, native fish and a hatchery in the bush, right beside SH1. Open 10am to 3pm, closed Mondays in winter.", "https://www.lovetaupo.com/en/operators/tongariro-national-trout-centre.amp.html"),
 see("Pīhanga", "mountain maori", -39.04152, 175.76861, "R", 0, "In the Ngāti Tūwharetoa story, the mountains fought over her. Tongariro won, and Taranaki and the others left.", TA + "whenua-how-the-land-was-shaped/page-4"),
 see("Mount Tongariro", "mountain maori", -39.12988, 175.63538, "R", 0, "A wide, broken volcano, 1,967 m high. Its national park was New Zealand's first, begun by a deed from Horonuku Te Heuheu in 1887.", "https://www.teara.govt.nz/en/node/9394"),
 see("Mount Ngāuruhoe", "mountain", -39.15679, 175.63195, "R", 1, "The steep, even cone, 2,287 m high. It last erupted in the 1970s.", "https://www.tripideas.nz/desert-road"),
 see("Mount Ruapehu", "mountain", -39.28120, 175.56429, "R", 1, "The highest mountain in the North Island, 2,797 m, and an active volcano. It last erupted in 2007.", "https://www.gns.cri.nz/assets/Our-Science/Subfiles/Natural-Hazards-and-Risks/Subfiles/Volcanoes/Volcano-Fact-Sheet-Ruapehu.pdf"),
 see("Rangipo Desert", "landmark", -39.3315, 175.7255, "B", 1, "Bare ground and tussock over 1,000 m up. It rains here, but wind, cold and volcanic soil keep most plants away. The Desert Road is the highest main highway in the country.", "https://www.tripideas.nz/desert-road"),
 stop("National Army Museum", "history food toilets play paid", -39.48130, 175.67008, .1, "1 to 1.5 hours", "Adult $15, child $5, family $35", "Good for children: Kids HQ has games and dressing up. Tanks outside are free to look at.", "New Zealand's soldiers and their stories, in a building like a fort. Open 9am to 4:30pm.", "https://www.armymuseum.co.nz/whats_on/prices-opening-hours/"),
 stop("Taihape's giant gumboot", "quirky toilets food", -39.67412, 175.79398, 0, "10 min", "Free", "Good for children: there is a lane in town for throwing gumboots.", "A huge corrugated iron gumboot, for the town that calls itself the gumboot capital of the world.", TA + "photograph/18981/taihape-gumboot"),
 stop("Mangaweka's old bridge", "history water walk", -39.80881, 175.80797, 1.4, "20 min", "Free", "Fine for children. Hold hands on the bridge.", "A 1904 bridge high over the Rangitīkei River, kept for walkers and bikes when the new one opened beside it.", "https://heritage.org.nz/news/stories/mangaweka-cantilever-bridge-receives-heritage-recognition"),
 see("Rangitīkei cliffs", "mountain water", -39.82781, 175.78149, "L", 1, "Tall pale cliffs of papa, a soft mudstone, cut by the Rangitīkei River.", "https://www.aa.co.nz/travel/editorial/rangitikei-a-place-to-stretch-the-legs-and-enjoy-life-off-the-beaten-track/"),
 stop("Hunterville's huntaway", "quirky toilets food", -39.93602, 175.56979, 0, "10 min", "Free", "Good for children: a dog statue and a small park.", "A statue of a huntaway, the farm dog bred in New Zealand to move sheep by barking.", "https://www.aa.co.nz/travel/editorial/rangitikei-a-place-to-stretch-the-legs-and-enjoy-life-off-the-beaten-track/"),
 stop("Bulls and its puns", "quirky toilets food", -40.17523, 175.38559, 0, "15 min", "Free", "Good for children who can read: count the puns.", "Nearly every sign in town is a bull joke. The police are const-a-bull and the medical centre is cure-a-bull.", TA + "interactive/35274/roadside-stories-incorrig-a-bull-bulls"),
 stop("Foxton's windmill and Te Awahou", "quirky maori history food toilets", -40.47447, 175.28119, .4, "45 min", "Koha (donation)", "Good for children: you can climb inside a working windmill.", "A Dutch windmill that still grinds flour. Next door, Te Awahou Nieuwe Stroom has a Māori museum and a Dutch one.", "https://www.teawahou.com/Plan-Your-Visit/Te-Awahou-Riverside-Cultural-Park-Information/Admissions-Hours"),
 see("Manawatū River", "water", -40.51415, 175.27737, "B", 1, "The long bridge before the river crosses a floodway, which is dry most of the time.", NZTA + "projects/whirokino-trestle-and-manawatu-river-bridge/"),
 stop("Levin Adventure Park", "play toilets", -40.62547, 175.28157, .1, "30 min", "Free", "Made for children, with an area for under fives. Free miniature train rides from 1pm to 3pm on weekends and holidays.", "One of the best playgrounds on SH1, with a flying fox, ropes and a climbing wall.", "https://www.horowhenua.govt.nz/Places-Events/Parks-Reserves-Recreation/Adventure-Park-Levin"),
 stop("Lake Papaitonga", "walk wildlife lookout", -40.6470, 175.2375, 1.9, "30 min", "Free", "Fine for children, but the track is slippery and in poor condition. No dogs.", "Ten minutes through old coastal forest to a lookout over a dune lake full of birds.", DOC + "parks-and-recreation/places-to-go/manawatu-whanganui/places/papaitonga-scenic-reserve/things-to-do/papaitonga-scenic-reserve-walks/"),
 see("Tararua Range", "mountain", -40.72997, 175.35557, "L", 0, "The long wall of mountains inland, often under cloud. This peak is Waiopehu, 1,094 m.", DOC + "parks-and-recreation/places-to-go/wellington-kapiti/places/tararua-forest-park/"),
 see("Ōtaki River", "water", -40.77163, 175.14709, "B", 1, "A stony river straight out of the Tararua Range. The SH1 bridge is 330 m long.", NZTA + "projects/wellington-northern-corridor/peka-peka-to-otaki-expressway/"),
 stop("Southward Car Museum", "history food toilets paid", -40.89414, 175.02871, 4.9, "1 to 1.5 hours", "Adult $23, child $6, under 5 free", "Good for children who like cars.", "More than 400 cars and machines, from the first motor cars to Bugattis. Open 9am to 4:30pm, last entry 4pm.", "https://www.southwardcarmuseum.co.nz/admission"),
 see("Kāpiti Island", "sea wildlife maori", -40.84812, 174.91542, "R", 1, "A bird sanctuary with no rats or stoats, about 5 km off the coast. It was the stronghold of the Ngāti Toa leader Te Rauparaha.", "https://blog.doc.govt.nz/2022/02/10/how-the-kapiti-island-rat-eradication-almost-didnt-happen/"),
 stop("Queen Elizabeth Park and its trams", "sea play walk toilets", -40.96995, 174.97857, .8, "1 hour", "Park free, tram rides cost extra", "Good for children: old Wellington trams run through the dunes to the beach.", "Dunes, a beach and picnic spots just off SH1. Trams run on weekends and public holidays, and daily from Boxing Day to late January.", "https://www.gw.govt.nz/qep"),
 stop("Paekākāriki Hill lookout", "lookout sea", -41.00408, 174.93840, 4.9, "15 min", "Free", "Keep children away from the edge and the road.", "The whole Kāpiti Coast and Kāpiti Island from above. The road up is narrow and winding.", "https://newzealand.com/us/plan/business/utours-coastal-k-piti-tour-7-5-hours-"),
 see("Pouāwhā / Wainui Saddle", "mountain landmark", -41.01288, 174.95860, "B", 1, "The top of Transmission Gully, 253 m up. The cuttings are up to 70 m deep.", "https://nzta.govt.nz/projects/wellington-northern-corridor/transmission-gully-motorway/faqs"),
 see("Pāuatahanui Inlet", "water wildlife", -41.09785, 174.89325, "R", 0, "The largest natural estuary left in the southern North Island, and good for wading birds.", "https://doc.govt.nz/parks-and-recreation/places-to-go/wellington-kapiti/places/pauatahanui-wildlife-reserve"),
 see("Wellington Harbour and Matiu / Somes Island", "sea maori wildlife", -41.25773, 174.86533, "L", 1, "The harbour is Te Whanganui-a-Tara. The island in the middle belongs to Taranaki Whānui, and is a wildlife reserve.", "https://www.doc.govt.nz/parks-and-recreation/places-to-go/wellington-kapiti/places/matiu-somes-island/"),
]}

def slug(n):
    n = unicodedata.normalize("NFD", n.lower().replace("'", ""))
    return "nz-" + re.sub(r"[^a-z0-9]+", "-", "".join(c for c in n if not unicodedata.combining(c))).strip("-")[:36].strip("-")
def xy(p, o): return (p[1]-o[1]) * 111.2 * math.cos(math.radians((p[0]+o[0])/2)), (p[0]-o[0]) * 111.2
def dist(a, b): return math.hypot(*xy(a, b))

index = []
for R in ROUTES:
    L = [tuple(map(float, p.split())) for l in open(HERE + R["id"] + ".line.txt") for p in l.strip().split(",")]
    K = [0]
    for a, b in zip(L, L[1:]): K.append(K[-1] + dist(a, b))
    turn = [0] * len(L)                         # degrees the road bends at each point
    for i in range(1, len(L)-1):
        (ax, ay), (bx, by) = xy(L[i], L[i-1]), xy(L[i+1], L[i])
        turn[i] = abs((math.degrees(math.atan2(bx, by) - math.atan2(ax, ay)) + 540) % 360 - 180)
    M = [0]
    for i in range(1, len(L)):
        mid = (K[i-1] + K[i]) / 2; v, fast = next((s[2], s[3]) for s in R["speeds"] if s[0] <= mid < s[1])
        bend = sum(t for t, k in zip(turn, K) if abs(k - mid) < 1) / 2          # degrees per km, over 2 km
        if not fast: v /= 1 + max(0, bend - 25) / 450
        M.append(M[-1] + (K[i] - K[i-1]) / (v * .93) * 60)                      # .93: trucks, roadworks and other cars
    def near(p):
        best = (1e9,)
        for i in range(1, len(L)):
            (ax, ay), (bx, by) = xy(L[i-1], p), xy(L[i], p); dx, dy = bx-ax, by-ay; q = dx*dx + dy*dy
            if not q: continue
            t = max(0, min(1, -(ax*dx + ay*dy) / q)); d = math.hypot(ax+t*dx, ay+t*dy)
            if d < best[0]: best = (d, K[i-1] + t*(K[i]-K[i-1]), "L" if dx*ay - dy*ax < 0 else "R", M[i-1] + t*(M[i]-M[i-1]))
        return best
    out = []
    for p in PLACES[R["id"]]:
        d, k, g, m = near(p["at"])
        if p["side"] in ("L", "R") and p["side"] != g: print("check side:", p["n"], "is", p["side"], "but the road says", g, round(d, 2), "km")
        o = {"id": slug(p["n"]), "n": p["n"], "kind": p["kind"], "tags": p["tags"], "at": [p["at"][1], p["at"][0]], "side": p["side"] or g, "sure": p["sure"], "k": round(k, 1), "km": round(d, 1)}
        if p["side"] == "B": assert d < .1, p["n"] + " is not on the road"
        if p["kind"] == "stop": o.update(off=p["off"], extra=max(1, round(p["off"] * 2 / 50 * 60)) if p["off"] >= .2 else 0, stay=p["stay"], cost=p["cost"], kids=p["kids"])
        if "release" in p: o["release"] = p["release"]
        o.update(note=p["note"], src=p["src"]); out.append(o)
    out.sort(key=lambda o: o["k"])
    assert len({o["id"] for o in out}) == len(out) and all(re.fullmatch(r"[a-z0-9-]{2,40}", o["id"]) for o in out)
    assert "\u2014" not in json.dumps(out, ensure_ascii=False)
    data = {**{k: R[k] for k in ("id", "name", "a", "b", "road", "refs")}, "checked": CHECKED, "km": round(K[-1], 1), "min": round(M[-1]),
      "line": [[p[1], p[0], round(k, 3), round(m, 2)] for p, k, m in zip(L, K, M)], "towns": [[n, round(near((a, b))[1], 1)] for n, a, b in R["towns"]], "places": out}
    json.dump(data, open(HERE + R["id"] + ".json", "w"), ensure_ascii=False, separators=(",", ":"))
    index.append({**{k: data[k] for k in ("id", "name", "a", "b", "road", "km", "min")}, "shape": [data["line"][i][:2] for i in range(0, len(L), 25)] + [data["line"][-1][:2]]})
    gaps = [(b["k"]-a["k"], a["n"], b["n"]) for a, b in zip(out, out[1:]) if b["k"]-a["k"] > 25]
    print(R["name"], round(K[-1], 1), "km", f"{int(M[-1]//60)} h {int(M[-1]%60):02d}", len(out), "places", sum(o["kind"] == "stop" for o in out), "stops; gaps", gaps)
json.dump(index, open(HERE + "routes.json", "w"), ensure_ascii=False, separators=(",", ":"))
