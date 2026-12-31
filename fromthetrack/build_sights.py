#!/usr/bin/env python3
"""Make sights.json: things to see from the train, in order along the main line and the northern branches.

Edit SIGHTS, then run: python3 fromthetrack/build_sights.py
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

# Hanoi to Da Nang and the northern lines (researched 2026-12-31). Positions, distances and sides from OpenStreetMap through tools/scan.html.
# An optional ninth value is the measured distance to the track in km.
D = "https://danangfantasticity.com/en/di-san-canh-quan/deo-hai-van-thien-ha-de-nhat-hung-quan"
NORTH = [
 ("Thống Nhất Park", "landmark", 21.01154, 105.8433, "E", 1, "A big park round Bảy Mẫu lake, just after leaving Hanoi station.", "", .2),
 ("Đọi Sơn hill", "mountain", 20.58696, 105.97443, "E", 1, "A lone hill on the flat delta with an old pagoda, Long Đọi Sơn, near the top.", "", 5),
 ("Kim Bảng limestone hills", "mountain", 20.55, 105.86, "W", 1, "The first limestone after Hanoi, some of it cut away by quarries.", "", 5),
 ("Church spires of Nam Định", "tower", 20.37701, 106.13461, "B", 1, "One of the most Catholic corners of the north. Look for spires standing up out of the rice.", ""),
 ("Gôi hill", "mountain", 20.32875, 106.07638, "E", 0, "A small hill right beside Núi Gôi station.", "", .3),
 ("Đáy river, Ninh Bình", "water", 20.26119, 105.98466, "B", 1, "The bridge just before Ninh Bình station.", ""),
 ("Non Nước rock", "mountain", 20.26188, 105.98262, "W", 1, "A little cliff at the river bridge. Poets carved verses into it for centuries.", "", .2),
 ("Cánh Diều mountain", "mountain", 20.25088, 105.98416, "E", 1, "A sharp limestone hill beside the city. Its name means kite's wing.", "", .5),
 ("Tam Cốc and Tràng An karsts", "mountain", 20.225, 105.93, "W", 1, "Limestone towers rising straight out of the rice fields, a World Heritage site.", "", 3),
 ("Tam Điệp pass", "mountain", 20.13377, 105.86475, "B", 1, "Low hills on both sides as the line crosses from Ninh Bình into Thanh Hóa.", ""),
 ("Lèn river", "water", 19.97923, 105.84332, "B", 1, "The bridge at Đò Lèn, with limestone hills upstream.", ""),
 ("Hàm Rồng bridge", "landmark", 19.83837, 105.79406, "B", 1, "The Dragon's Jaw, over the Mã river. American planes attacked it for years before it fell in 1972.", ""),
 ("Hai Vai rock", "mountain", 18.95906, 105.5325, "W", 1, "A limestone rock with two humps, so people call it Two Shoulders.", "", 5),
 ("Thần Vũ mountain", "mountain", 18.86629, 105.59687, "W", 1, "The ridge closest to the line in Nghệ An, about 440 m high.", "", 2),
 ("Quyết hill, Vinh", "mountain", 18.64665, 105.69933, "E", 1, "A hill by the Lam river with a temple to the emperor Quang Trung on top.", "", 4),
 ("Hồng Lĩnh range", "mountain", 18.545, 105.79129, "E", 1, "The long range south of Vinh, said to have 99 peaks.", "", 18),
 ("Yên Xuân bridge", "water", 18.59595, 105.61384, "B", 1, "Almost 600 m over the wide Lam river, with the view opening out on both sides.", "https://www.saostar.vn/sac-mau-cuoc-song/di-tau-qua-que-huong-ba-xa-ho-van-cuong-doan-nao-dep-nhat-202609091428062729.html"),
 ("La river", "water", 18.54122, 105.5909, "B", 1, "The second big bridge south of Vinh.", ""),
 ("Ngàn Sâu valley", "water", 18.40376, 105.58879, "B", 1, "The line leaves the coast and follows this winding river into the hills. It swaps sides several times.", ""),
 ("Trường Sơn range", "mountain", 18.0, 105.7, "W", 1, "The long mountain wall between Vietnam and Laos.", "", 15),
 ("Khe Nét pass", "mountain", 18.01236, 105.89942, "B", 1, "Forest, tight bends and small bridges over the pass into Quảng Bình.", "https://hopluu.net/p132a3015/18/chuyen-tau-thong-nhat"),
 ("Gianh river, Minh Cầm", "water", 17.8278, 106.1425, "E", 1, "The river runs right below the track, with limestone cliffs behind it.", "https://vigotrip.com/dia-danh/minh-cam-quang-binh-id1858", .1),
 ("Minh Cầm cliffs and tunnels", "mountain", 17.81672, 106.16696, "B", 1, "The track squeezes between cliffs and the river. Some caves here are natural, some were cut for the railway.", "https://vigotrip.com/dia-danh/minh-cam-quang-binh-id1858"),
 ("Lệ Sơn village and cliffs", "mountain", 17.77872, 106.25764, "B", 1, "An old village between the Gianh river and steep limestone.", "https://phongnhainfo.com/dia-diem-du-lich-noi-bat-tai-tuyen-hoa-quang-binh/"),
 ("Son river", "water", 17.67949, 106.39516, "B", 1, "This river flows out of Phong Nha cave.", ""),
 ("Phong Nha mountains", "mountain", 17.55, 106.25, "W", 1, "The edge of the huge limestone block that holds the world's biggest known cave.", "", 20),
 ("Long Đại river", "water", 17.32464, 106.62395, "B", 1, "A clear river coming down from the mountains south of Đồng Hới.", ""),
 ("Kiến Giang river", "water", 17.18845, 106.79708, "B", 1, "A quiet river crossing near Mỹ Trạch station.", ""),
 ("Bến Hải river", "landmark", 16.97365, 107.03305, "B", 1, "The old border between North and South Vietnam from 1954. The crossing is short, so watch for it.", "https://hopluu.net/p132a3015/18/chuyen-tau-thong-nhat"),
 ("Hiếu river, Đông Hà", "water", 16.8284, 107.08442, "B", 1, "The river through Đông Hà, just south of the old border zone.", ""),
 ("Thạch Hãn river", "water", 16.74158, 107.18098, "B", 1, "The river at Quảng Trị. The town's citadel, on the seaward side, saw terrible fighting in 1972.", ""),
 ("La Vang church", "tower", 16.70546, 107.19586, "W", 0, "Vietnam's best known Catholic pilgrimage church.", "", 2),
 ("Thiên Mụ pagoda", "tower", 16.45372, 107.54458, "W", 0, "A seven-storey tower on the river bank. Look upstream from the bridge.", "", 2.7),
 ("Perfume River, Huế", "water", 16.45959, 107.57086, "B", 1, "The bridge beside little Dã Viên island, close to Huế station.", ""),
 ("Huế citadel", "landmark", 16.47607, 107.57264, "E", 1, "The walled city of the Nguyễn emperors, across the river from the station.", "", 1.2),
 ("Ngự Bình hill", "mountain", 16.44181, 107.59613, "W", 1, "The flat-topped hill that stood as a screen in front of the imperial city.", "", 1.2),
 ("Bạch Mã mountains", "mountain", 16.195, 107.857, "W", 1, "White Horse mountain, often in cloud. A national park with an old French hill station.", "", 9),
 ("Cầu Hai lagoon", "water", 16.32294, 107.85626, "E", 1, "The south end of the huge Tam Giang lagoon, with fish traps and stilt huts.", "", 4),
 ("Lập An lagoon", "water", 16.24085, 108.05718, "E", 1, "The line curves right round the inland edge of the lagoon, with mountains reflected in it.", "https://vnexpress.net/48-gio-o-lang-co-4768641.html", 2),
 ("Lăng Cô beach and bay", "sea", 16.245, 108.088, "E", 1, "The long curve of sand. The best view is back and down as the train climbs towards Hải Vân.", "https://vnexpress.net/cam-nang-du-lich-lang-co-4625414.html", 3),
 ("Hải Vân coves", "sea", 16.2, 108.16, "E", 1, "Jungle, cliffs and small empty beaches far below. The most famous stretch of the whole line.", D, .5),
 ("Hải Vân mountain", "mountain", 16.19221, 108.1366, "W", 1, "The mountain rises straight up from the track. The road goes over the top, the train goes round.", D, 1.5),
 ("Sơn Chà island", "sea", 16.21803, 108.20514, "E", 1, "A small green island off the point of Hải Vân.", "", 6),
 ("Cu Đê river, Nam Ô", "water", 16.12137, 108.12305, "B", 1, "The bridge at the foot of the pass, by the fishing village of Nam Ô.", ""),
 ("Sơn Trà peninsula", "mountain", 16.11959, 108.28665, "E", 1, "The dark green mountain across Da Nang bay.", "", 10),
 ("Lady Buddha, Sơn Trà", "tower", 16.09968, 108.27702, "E", 0, "A white Quan Âm, 67 m tall, on the side of Sơn Trà facing the city.", "", 8),
]
LC = "https://vetau247.vn/cam-nang-di-tau-ha-noi-lao-cai-hanh-trinh-cham-rai-kham-pha-tay-bac"
LS = "https://www.vietnamcoracle.com/hanoi%E2%86%92lang-son%E2%86%92dong-dang-by-train-passengers-motorbikes/"
DL = "https://baolamdong.vn/chuyen-tau-di-giua-duong-hoa-477624.html"
# On these lines W is always the left side going out and E the right, whatever the compass says; index.html (LINES) gives each its real name.
BRANCH = {
"laocai": [
 ("Hanoi Train Street", "landmark", 21.02958, 105.84332, "B", 1, "Houses and cafes a hand's width from the window. Trains north and to Hải Phòng squeeze through here.", ""),
 ("Long Biên Bridge and Red River", "landmark", 21.04442, 105.86143, "B", 1, "The iron bridge of 1902, patched after wartime bombing. Banana gardens on the island below.", ""),
 ("Đuống river", "water", 21.07757, 105.90844, "B", 1, "A busy barge river, north of Gia Lâm.", ""),
 ("Tam Đảo range", "mountain", 21.47932, 105.63114, "E", 1, "Three peaks in a row above the plain, often with cloud on top.", "", 20),
 ("Đầm Vạc lake", "water", 21.30592, 105.59949, "W", 1, "The wide lake at Vĩnh Yên.", "", .4),
 ("Ba Vì mountain", "mountain", 21.05799, 105.36735, "W", 1, "Home of the mountain god Tản Viên. It stands alone to the south, best on a clear day.", "", 27),
 ("Lô river, Việt Trì", "water", 21.30322, 105.44013, "B", 1, "The big bridge at Việt Trì, close to where the Lô meets the Red River.", ""),
 ("Hùng Kings temple hill", "tower", 21.36955, 105.32417, "E", 1, "The wooded hill where Vietnam honours its first kings.", "", 2),
 ("Red River, lower valley", "water", 21.41522, 105.15622, "W", 1, "The line meets the Red River here and keeps it close for most of the way to the border.", LC, .2),
 ("Palm and tea hills of Phú Thọ", "farm", 21.47215, 105.09584, "B", 1, "Low round hills with tea rows and tall fan palms.", ""),
 ("Cinnamon hills of Văn Yên", "farm", 21.89973, 104.66473, "B", 1, "Hillsides planted with cinnamon trees. You may see bark drying near the stations.", ""),
 ("Con Voi range", "mountain", 22.0, 104.67, "E", 1, "Elephant Mountains, the long ridge between the Red River and the Chảy river.", "", 8),
 ("Bảo Hà temple", "tower", 22.17099, 104.35161, "W", 0, "A riverside temple to Ông Hoàng Bảy, crowded with pilgrims, 800 m from the station.", "https://toplaocaiaz.com/den-tho-ong-hoang-bay-bao-ha/", .9),
 ("Red River, upper valley", "water", 22.36051, 104.14528, "W", 1, "The valley narrows and the train runs just above the brown water.", LC, .1),
 ("Hoàng Liên Sơn and Fansipan", "mountain", 22.30308, 103.77544, "W", 1, "The highest mountains in Vietnam, above Sa Pa. Fansipan is over 3,100 m.", "", 25),
 ("Chinese border, Lào Cai", "landmark", 22.50187, 103.97134, "B", 1, "End of the line for passengers. The tall buildings to the north are Hekou, in China.", ""),
],
"langson": [
 ("Lim hill", "mountain", 21.14159, 106.02021, "E", 1, "A small hill with a pagoda, home of the Lim festival of quan họ singing.", "", .5),
 ("Phật Tích Buddha", "tower", 21.09664, 106.02653, "E", 0, "A giant stone Buddha on a hillside to the south.", "", 5),
 ("Bà Chúa Kho temple", "tower", 21.20523, 106.08506, "W", 0, "People come here at New Year to borrow money from the Lady of the Storehouse.", "", .6),
 ("Cầu river", "water", 21.2049, 106.09104, "B", 1, "The river at Bắc Ninh, once the defence line against armies from the north.", ""),
 ("Thương river, Bắc Giang", "water", 21.27563, 106.18567, "B", 1, "The bridge in Bắc Giang. The line follows this river again higher up.", ""),
 ("Bảo Đài hills", "mountain", 21.41048, 106.36422, "E", 1, "The first real hills, just after Kép.", "", 4),
 ("Cai Kinh limestone range", "mountain", 21.58, 106.44, "W", 1, "A long broken wall of limestone beside the upper Thương valley.", LS, 7),
 ("Chi Lăng pass", "landmark", 21.60202, 106.53532, "B", 1, "The narrow valley where Lê Lợi's army ambushed the Ming in 1427.", LS),
 ("Thái Họa mountain", "mountain", 21.60261, 106.57064, "E", 1, "The steep side of the Chi Lăng valley, over 600 m high.", "", 3),
 ("Mẫu Sơn mountains", "mountain", 21.83612, 106.96069, "E", 1, "A high range on the Chinese border. It sometimes gets frost and even snow.", "", 12),
 ("Tô Thị rock, Lạng Sơn", "mountain", 21.85646, 106.74844, "W", 0, "A rock shaped like a woman holding her child, waiting for her husband.", "", 1.7),
 ("Đồng Đăng temple", "tower", 21.95155, 106.69634, "W", 0, "A busy Mother Goddess temple on a hillside by the border town.", "", .5),
 ("Hữu Nghị border gate", "landmark", 21.97133, 106.7158, "B", 1, "Friendship Pass, the main crossing to China.", ""),
],
"haiphong": [
 ("Red River delta fields", "farm", 20.96655, 106.14919, "B", 1, "Flat rice and vegetable fields, brick villages and family tombs.", "https://baohaiphong.vn/duong-sat-ket-noi-hanh-trinh-kham-pha-hai-phong-552201.html"),
 ("Thái Bình river", "water", 20.94376, 106.35425, "B", 1, "The Phú Lương bridge, just after Hải Dương.", ""),
 ("Rạng river", "water", 20.97316, 106.38755, "B", 1, "The Lai Vu bridge, the second big crossing.", ""),
 ("An Phụ hill", "mountain", 21.01431, 106.49265, "W", 1, "A hill with a temple to the father of Trần Hưng Đạo, who beat the Mongols.", "", 5),
 ("Đông Triều mountains", "mountain", 21.15, 106.55, "W", 1, "The long blue ridge to the north on a clear day. Yên Tử is part of it.", "", 18),
 ("Cấm river", "water", 20.89013, 106.62002, "W", 1, "The river that carries ships to Hải Phòng.", "", .2),
 ("Voi hill", "mountain", 20.83971, 106.56777, "E", 1, "Elephant hill, a low rocky ridge with caves.", "", 6),
 ("Hải Phòng station", "landmark", 20.85579, 106.68741, "B", 1, "The yellow French station at the end of the line.", ""),
],
"halong": [
 ("Lục Nam river", "water", 21.2367, 106.35742, "B", 1, "The big bridge south of Kép.", ""),
 ("Huyền Đinh mountain", "mountain", 21.23068, 106.42372, "W", 1, "A forested ridge over 600 m high.", "", 4),
 ("Phả Lại power station", "landmark", 21.115, 106.312, "?", 0, "Tall chimneys beside the river near Chí Linh.", ""),
 ("Côn Sơn hills", "tower", 21.15052, 106.38207, "W", 1, "Pine hills with an old pagoda where the poet Nguyễn Trãi lived.", "", 4),
 ("Yên Tử mountain", "mountain", 21.16078, 106.71493, "W", 1, "The holy mountain of Vietnamese Zen, with a bronze pagoda on the very top.", "", 8),
 ("Hạ Long Bay", "sea", 20.93, 107.04, "E", 0, "The first glimpse of the bay, behind the hotels of Bãi Cháy.", "", 4),
 ("Bài Thơ mountain", "mountain", 20.94832, 107.0783, "E", 0, "Poem Mountain, the rock above Hòn Gai across the water.", "", 4),
],
"dalat": [
 ("Đà Lạt station", "landmark", 11.9419, 108.4549, "B", 1, "The 1930s station with three steep roofs, like the peaks of Lang Biang.", "https://vinpearl.com/vi/ga-xe-lua-da-lat-toa-do-check-in-sieu-xin"),
 ("Greenhouses and flower farms", "farm", 11.95087, 108.48116, "B", 1, "Vegetable terraces, flower beds and glasshouses almost touching the train.", DL),
 ("Linh Phước pagoda, Trại Mát", "tower", 11.9446, 108.4997, "?", 0, "Covered in broken china and bottle glass. A short walk from the last station.", DL, .2),
]}

def slug(n):   # confirmations are stored under this, so renaming a sight starts its count again
    n = unicodedata.normalize("NFD", n.lower().replace("đ", "d"))
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in n if not unicodedata.combining(c))).strip("-")

def dist(a, b):
    return math.hypot((a[0]-b[0]) * math.cos(math.radians((a[1]+b[1])/2)), a[1]-b[1]) * 111.2

# The lines: main, plus the branches, from tools/scan.json (simplified, so distances measured by hand win)
LINES = json.load(open(HERE + "/tools/scan.json"))["lines"]
def main_line():
    g, ends = {}, []
    def join(a, b, w):
        g.setdefault(a, {}).setdefault(b, w); g.setdefault(b, {}).setdefault(a, w)
    for l in json.load(open(HERE + "/overview.json"))["geometry"]["coordinates"]:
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

def locate(x, y, L, left):
    CUM = [0]
    for a, b in zip(L, L[1:]): CUM.append(CUM[-1] + dist(a, b))
    k, best = math.cos(math.radians(y)), (1e9,)
    for i, (a, b) in enumerate(zip(L, L[1:])):
        ax, ay, dx, dy = (a[0]-x)*k, a[1]-y, (b[0]-a[0])*k, b[1]-a[1]
        q = dx*dx + dy*dy
        if not q: continue
        t = max(0, min(1, -(ax*dx + ay*dy) / q)); r = math.hypot(ax+t*dx, ay+t*dy) * 111.2
        if r < best[0]: best = (r, CUM[i] + t*(CUM[i+1]-CUM[i]), a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]))
    r, km, px, py = best
    A = max(j for j, c in enumerate(CUM) if c <= max(0, km-2)); B = min(j for j, c in enumerate(CUM) if c >= min(CUM[-1], km+2))
    cross = (L[B][0]-L[A][0])*k*(y-py) - (L[B][1]-L[A][1])*(x-px)*k
    return r, km, left if cross > 0 else "EW".replace(left, "")

out = []
SOUTH = main_line()
for n_, (line, L, left, items) in enumerate([("", LINES["main"], "E", NORTH), ("", SOUTH, "E", SIGHTS)] + [(b, LINES[b], "W", BRANCH[b]) for b in BRANCH]):
    for n, tag, lat, lon, side, sure, note, src, *far in items:
        r, km, g = locate(lon, lat, L, left)
        if side in "EW" and g != side: print(f"check: {n} is {side}, geometry says {g} ({r:.1f} km off)")
        o = {"id": slug(n), "n": n, "tag": tag, "at": [lon, lat], "side": side, "sure": sure, "km": round(far[0] if far else 0 if side == "B" else r), "note": note, "src": src}
        if line: o["line"] = line
        out.append(((n_, km), o))
out.sort(key=lambda o: o[0])
with open(HERE + "/sights.json", "w") as f:
    f.write("[\n" + ",\n".join(json.dumps(o, ensure_ascii=False) for _, o in out) + "\n]\n")
assert len({o["id"] for _, o in out}) == len(out)
if __name__ == "__main__": print(len(out), "sights")
