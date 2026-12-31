#!/usr/bin/env python3
"""Make sights.json: things to see from the train, in order from Da Nang to Ho Chi Minh City.

Edit SIGHTS, then run: python3 railmap/build_sights.py
Side: E or W of the track (E is the left going south), B both, ? not confirmed.
sure: 1 = a written source gives the side, the sea settles it, or the place is well clear of the track.
      0 = worked out from the simplified line in overview.json, or close to the track. Shown as "likely".
Sights on side B sit on the track itself, and rivers on the bridge. Positions come from tools/crossings.html (open it live).
The script prints any side that disagrees with the geometry, for a person to judge.
"""
import heapq, json, math, os, re, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
V = "https://vietnamwherestay.com/how-to-get-from-nha-trang-to-quy-nhon-by-train/"
T = "https://talesfromrails.com/posts/trips/2024-10-07-the-reunification-express-vietnam/"
SA = "https://baoquangngai.vn/channel/2028/201905/kham-pha-ve-dep-dong-muoi-sa-huynh-2945588/"
CN = "https://danviet.vn/bien-ca-na-o-phia-nam-tinh-khanh-hoa-tren-troi-duoi-ca-nguoi-la-di-mot-vong-tha-ho-thich-d1354906.html"
DR = "https://baophapluat.vn/da-rang-cay-cau-sat-lon-thu-nhi-dong-duong-thoi-phap-post437245.html"
# name, tag, lat, lon, side, sure, note, source
SIGHTS = [
 ("Marble Mountains", "mountain", 16.004, 108.263, "E", 1, "Five steep marble hills standing alone on the flat coast. Look back towards the sea as you leave Da Nang.", ""),
 ("Bà Nà hills", "mountain", 15.998, 107.988, "W", 1, "The high green wall inland of Da Nang, often with its head in cloud.", ""),
 ("Thu Bồn river", "water", 15.85647, 108.19189, "B", 1, "The river that runs down to Hội An. Look both ways from the bridge.", ""),
 ("Trà Kiệu hill church", "tower", 15.824, 108.2337, "E", 0, "A church on a small hill, on the site of an old Cham capital.", "https://hoianit.com/nha-tho-tra-kieu/"),
 ("Mountains around Mỹ Sơn", "mountain", 15.74, 108.10, "W", 1, "The ring of peaks that hides the Mỹ Sơn temples. You can't see the temples themselves.", ""),
 ("Chiên Đàn towers", "tower", 15.6139, 108.4389, "E", 0, "Three Cham brick towers beside Highway 1, about 5 km before Tam Kỳ.", "https://cungphuot.info/nhieu-dau-tich-co-xua-o-thap-chien-dan-quang-nam-post28022.cp"),
 ("Khương Mỹ towers", "tower", 15.5497, 108.5019, "?", 0, "Three Cham towers in a row, just south of Tam Kỳ and close to the line.", "https://vi.wikipedia.org/wiki/Th%C3%A1p_Kh%C6%B0%C6%A1ng_M%E1%BB%B9"),
 ("Chu Lai airfield", "landmark", 15.405, 108.706, "E", 0, "A big wartime air base, now an airport, on the sandy flats.", ""),
 ("Trà Khúc river", "water", 15.13259, 108.77874, "B", 1, "A wide, sandy river just before Quảng Ngãi station.", ""),
 ("Thiên Ấn hill", "mountain", 15.146, 108.815, "E", 1, "A flat-topped hill with a pagoda on it, across the river from Quảng Ngãi.", ""),
 # position from OpenStreetMap. Sam saw it from the train, 2026-12-31
 ("Giant Quan Âm statue", "tower", 15.15431, 108.88219, "E", 1, "A 125 m Quan Âm, called the tallest in Vietnam, on Thiên Mã hill at the mouth of the river. Look downstream, beyond Thiên Ấn hill.", "https://www.vietnamplus.vn/den-quang-ngai-chiem-bai-tuong-phat-quan-am-cao-nhat-viet-nam-post1141878.vnp"),
 ("An Khê lagoon", "water", 14.717, 109.064, "E", 0, "A quiet freshwater lagoon behind the dunes. The 3,000-year-old Sa Huỳnh culture was found here.", "https://thanhnien.vn/muu-sinh-tren-dam-an-khe-noi-tien-nhan-va-hau-the-1851520070.htm"),
 ("Sa Huỳnh beach", "sea", 14.668, 109.074, "E", 1, "Open sea and golden sand after a long stretch inland.", "https://vietmaptravel.vn/sa-huynh-quang-ngai.html"),
 ("Sa Huỳnh salt fields", "farm", 14.655, 109.066, "E", 0, "Over 100 hectares of mirror-like pans with white heaps of salt. Best from March to August.", SA),
 ("Coconut groves of Tam Quan", "farm", 14.56491, 109.05043, "B", 1, "Mile after mile of coconut palms around Tam Quan and Bồng Sơn.", ""),
 ("Lại Giang river", "water", 14.42991, 109.02102, "B", 1, "A broad river crossing at Bồng Sơn.", T),
 ("Núi Bà range", "mountain", 14.0, 109.17, "E", 1, "The big range between Phù Cát and the sea.", ""),
 ("Phú Lốc tower", "tower", 13.9536, 109.049, "W", 0, "A lone Cham tower on a bare hilltop.", ""),
 ("Cánh Tiên tower", "tower", 13.9258, 109.0747, "?", 0, "The Fairy Wing tower, in the old Cham capital of Vijaya. Very close to the line.", ""),
 ("Bánh Ít towers", "tower", 13.868, 109.128, "E", 1, "Four Cham towers on a hill, named after little rice cakes. Among the best towers on the whole trip.", "https://baodaklak.vn/channel/9803/201710/thap-banh-it-kiet-tac-kien-truc-cua-nguoi-cham-pa-5552143/"),
 ("Vân Canh valley", "mountain", 13.62, 108.96, "W", 1, "The line leaves the coast and climbs through forested hills and small villages.", ""),
 ("Kỳ Lộ river", "water", 13.37141, 109.11226, "B", 1, "Green river country around La Hai, before the line turns back to the coast.", ""),
 ("Ô Loan lagoon", "water", 13.275, 109.275, "E", 1, "A wide lagoon below Quán Cau pass, known for its cockles and its sunsets.", "https://dulichbui.org/phu-yen/diem-tham-quan"),
 ("Tuy Hòa rice plain", "farm", 13.0318, 109.32345, "B", 1, "The biggest stretch of flat rice land on this coast.", ""),
 ("Nhạn tower", "tower", 13.0849, 109.3035, "E", 0, "A Cham tower on a small hill at the north end of the Đà Rằng bridge.", "https://localvietnam.com/phu-yen/nhan-tower/"),
 ("Đà Rằng bridge", "water", 13.07258, 109.30605, "B", 1, "About 1.1 km and 21 spans over the widest river on this coast.", DR),
 ("Đá Bia mountain", "mountain", 12.893, 109.398, "E", 1, "A 706 m peak with a giant finger of rock on top. Watch for it across the plain south of Tuy Hòa.", "https://en.wikipedia.org/wiki/Ph%C3%BA_Y%C3%AAn_province"),
 ("Last rail of 1936", "landmark", 12.925, 109.366, "?", 0, "A memorial near Hảo Sơn marks where the north and south halves of the line were joined on 2 September 1936.", "https://baodaklak.vn/van-hoa-xa-hoi/202610/tieng-coi-tau-vang-tren-ga-tuy-hoa-xua-e17422d/"),
 ("Vũng Rô bay", "sea", 12.87, 109.415, "E", 1, "Tunnels, then a deep blue bay full of fishing rafts far below. One of the great views of the line.", T),
 ("Cả pass", "mountain", 12.86, 109.36, "W", 1, "Steep jungle slopes rising straight from the track.", "https://datviettour.com.vn/tin-tuc/cung-duong-du-lich-tau-hoa-dep-nhat-viet-nam"),
 ("Đại Lãnh beach", "sea", 12.832, 109.362, "E", 1, "A long curve of white sand right beside the station.", V),
 ("Vân Phong bay", "sea", 12.68, 109.32, "E", 1, "A huge sheltered bay closed in by a long sandy peninsula.", V),
 ("Vọng Phu mountain", "mountain", 12.73, 108.97, "W", 1, "The Waiting Wife: a high ridge with rocks said to be a mother and child looking out for her husband.", ""),
 ("Ninh Hòa rice fields", "farm", 12.50136, 109.12988, "B", 1, "The line swings inland through rice fields and farmland.", V),
 ("Hòn Hèo range", "mountain", 12.43, 109.27, "E", 1, "Dry, rocky mountains across the water.", ""),
 ("Nha Phu lagoon", "water", 12.40, 109.21, "E", 1, "Sea views with fish traps and islands as the line runs down the shore to Nha Trang.", V),
 ("Cô Tiên mountain", "mountain", 12.298, 109.197, "E", 0, "The Fairy: three peaks said to be a woman lying on her back.", V),
 ("Cái river, Nha Trang", "water", 12.2688, 109.17454, "B", 1, "The river crossing just north of Nha Trang station.", V),
 ("White Buddha of Long Sơn", "tower", 12.2515, 109.180, "W", 1, "A 24 m white Buddha on the hill beside Nha Trang station.", "https://vietnamnet.vn/en/explore-nha-trang-s-iconic-24-meter-white-buddha-at-long-son-pagoda-2403239.html"),
 ("Hòn Bà mountain", "mountain", 12.12, 108.95, "W", 1, "The high forested massif where Alexandre Yersin had his mountain station.", ""),
 ("Cam Ranh bay", "sea", 11.95, 109.16, "E", 1, "One of the finest natural harbours in Asia. Glimpses only.", ""),
 ("Núi Chúa mountains", "mountain", 11.75, 109.14, "E", 1, "The driest corner of Vietnam: bare, bouldery hills and thorn scrub.", ""),
 ("Hòa Lai towers", "tower", 11.6966, 109.035, "?", 0, "Cham towers more than 1,000 years old, beside Highway 1.", "https://vnexpress.net/cum-thap-cham-1-300-nam-tuoi-tren-huong-tuyen-duong-sat-toc-do-cao-5083367.html"),
 ("Po Klong Garai towers", "tower", 11.6008, 108.9461, "W", 1, "The classic Cham towers of the trip, on a hill beside Tháp Chàm station.", "https://www.24h.com.vn/du-lich-24h/trai-nghiem-thu-vi-bang-tau-hoa-o-viet-nam-qua-con-mat-phong-vien-nuoc-ngoai-c76a1067715.html"),
 ("Phan Rang vineyards", "farm", 11.55204, 108.93543, "B", 0, "Grapes on low trellises in the dry heat, with sheep and goats between the fields.", ""),
 ("Cà Ná salt fields", "farm", 11.365, 108.885, "E", 0, "Bright white salt pans on the flats before the sea.", "https://baokhanhhoa.vn/kinh-te/thong-tin-doanh-nghiep/201908/nhung-diem-den-tuyet-dep-tren-tuyen-duong-ven-bien-ninh-thuan-8127599/"),
 ("Cà Ná beach", "sea", 11.335, 108.868, "E", 1, "The last great sea view: clear blue water and boulders, with road and rail squeezed along the shore.", CN),
 ("Cà Ná boulder hills", "mountain", 11.36, 108.845, "W", 1, "Piles of bare rock right above the track.", CN),
 ("Tuy Phong wind farm", "landmark", 11.217, 108.66, "E", 0, "Rows of giant white turbines on the plain by Highway 1.", "https://vietnamtourism.gov.vn/post/34324"),
 ("Dragon fruit farms", "farm", 11.00427, 108.03559, "B", 1, "Endless rows of cactus on posts. After dark they are often lit up to make them flower.", "https://maikatours.com/train-travel-in-vietnam/"),
 ("Tà Cú mountain", "mountain", 10.816, 107.893, "E", 1, "A 649 m mountain alone on the coastal plain, home to a huge reclining Buddha you can't see from here.", "https://thesjourney.com/ho-chi-minh-to-nha-trang-luxury-train/"),
 ("Núi Ông forest", "mountain", 11.03, 107.70, "W", 0, "Forested hills around Suối Kiết, the wildest part of the southern stretch.", ""),
 ("Chứa Chan mountain", "mountain", 10.9425, 107.384, "E", 1, "At 837 m, the second highest mountain in the south. The line curves around it near Gia Ray.", "https://vi.wikipedia.org/wiki/N%C3%BAi_Ch%E1%BB%A9a_Chan"),
 ("Long Khánh orchards", "farm", 10.93414, 107.24979, "B", 1, "Rambutan, durian and mangosteen, with rubber plantations in straight lines.", "https://thesjourney.com/ho-chi-minh-to-nha-trang-luxury-train/"),
 ("Churches of Hố Nai", "tower", 10.96187, 106.87912, "B", 1, "Spire after spire, built by Catholic families who came from the north in 1954.", ""),
 ("Đồng Nai river", "water", 10.93047, 106.82387, "B", 1, "Two bridges with an island between them, just after Biên Hòa.", ""),
 ("Châu Thới hill", "tower", 10.9239, 106.804, "?", 0, "A small hill with an old pagoda on top, close to the line.", ""),
 ("Saigon river, Bình Lợi", "water", 10.82577, 106.70908, "B", 1, "The last big bridge before the city closes in.", ""),
 ("Landmark 81", "landmark", 10.795, 106.722, "E", 1, "The tallest building in Vietnam, seen from around the Bình Lợi bridge.", ""),
]

def slug(n):   # confirmations are stored under this, so renaming a sight starts its count again
    n = unicodedata.normalize("NFD", n.lower().replace("đ", "d"))
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in n if not unicodedata.combining(c))).strip("-")

def dist(a, b):
    return math.hypot((a[0]-b[0]) * math.cos(math.radians((a[1]+b[1])/2)), a[1]-b[1]) * 111.2

def main_line():
    lines = json.load(open(HERE + "/overview.json"))["geometry"]["coordinates"]
    g, ends = {}, []
    def join(a, b, w):
        g.setdefault(a, {}).setdefault(b, w); g.setdefault(b, {}).setdefault(a, w)
    for l in lines:
        l = [tuple(p) for p in l]
        ends += [p for p in (l[0], l[-1]) if 106.4 < p[0] < 109.6 and 10.5 < p[1] < 16.2]
        for a, b in zip(l, l[1:]): join(a, b, dist(a, b))
    for i, a in enumerate(ends):            # bridge small gaps in the source data
        for b in ends[:i]:
            if 0 < dist(a, b) < 12: join(a, b, dist(a, b) * 3)
    s, t = (min(g, key=lambda q: dist(p, q)) for p in ((108.209, 16.0717), (106.677, 10.782)))
    best, prev, q = {s: 0}, {}, [(0, s)]
    while q:
        c, u = heapq.heappop(q)
        for v, w in g[u].items():
            if c + w < best.get(v, 1e9): best[v] = c + w; prev[v] = u; heapq.heappush(q, (c + w, v))
    p = [t]
    while p[-1] != s: p.append(prev[p[-1]])
    return p[::-1]

L = main_line(); CUM = [0]
for a, b in zip(L, L[1:]): CUM.append(CUM[-1] + dist(a, b))

def locate(x, y):
    k, best = math.cos(math.radians(y)), (1e9,)
    for i, (a, b) in enumerate(zip(L, L[1:])):
        ax, ay, dx, dy = (a[0]-x)*k, a[1]-y, (b[0]-a[0])*k, b[1]-a[1]
        t = max(0, min(1, -(ax*dx + ay*dy) / (dx*dx + dy*dy))); r = math.hypot(ax+t*dx, ay+t*dy) * 111.2
        if r < best[0]: best = (r, CUM[i] + t*(CUM[i+1]-CUM[i]), a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]))
    r, km, px, py = best
    A = max(j for j, c in enumerate(CUM) if c <= max(0, km-2)); B = min(j for j, c in enumerate(CUM) if c >= min(CUM[-1], km+2))
    cross = (L[B][0]-L[A][0])*k*(y-py) - (L[B][1]-L[A][1])*(x-px)*k
    return r, km, "E" if cross > 0 else "W"

out = []
for n, tag, lat, lon, side, sure, note, src in SIGHTS:
    r, km, g = locate(lon, lat)
    if side in "EW" and g != side: print(f"check: {n} is {side}, geometry says {g} ({r:.1f} km off)")
    out.append((km, {"id": slug(n), "n": n, "tag": tag, "at": [lon, lat], "side": side, "sure": sure, "km": round(r), "note": note, "src": src}))
out.sort(key=lambda o: o[0])
with open(HERE + "/sights.json", "w") as f:
    f.write("[\n" + ",\n".join(json.dumps(o, ensure_ascii=False) for _, o in out) + "\n]\n")
assert len({o["id"] for _, o in out}) == len(out)
print(len(out), "sights")
