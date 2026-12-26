#!/usr/bin/env python3
"""Builds walk.json for the Huế walk from the text below plus places.json
(coordinates and route from OpenStreetMap, photos from Wikimedia Commons).

    python3 walks/hue/build.py
"""
import json, pathlib

HERE = pathlib.Path(__file__).parent
P = json.loads((HERE / "places.json").read_text())

SOURCES = {
    "usmc": {"short": "US Marine Corps history", "title": "US Marines in Vietnam: The Defining Year, 1968 (Shulimson and others)",
             "url": "https://www.marines.mil/Portals/1/Publications/US%20Marines%20In%20Vietnam%20The%20Defining%20Year%201968%20%20PCN%2019000313800_3.pdf"},
    "gurske": {"short": "Gurske, day by day", "title": "The Battle of Hue, day by day (Walter Gurske)", "url": "https://www.hearmyselftalkhistory.com/daybyday"},
    "willbanks": {"short": "Willbanks", "title": "The Battle for Hue, 1968 (James Willbanks)", "url": "https://tom.pilsch.com/Battle%20of%20Hue-Willbanks.pdf"},
    "names": {"short": "old street names", "title": "Renamed streets of Huế (Vietnamese Wikipedia)", "url": "https://vi.wikipedia.org/wiki/Hu%E1%BA%BF_(th%C3%A0nh_ph%E1%BB%91_thu%E1%BB%99c_t%E1%BB%89nh)"},
    "macv": {"short": "Pilsch, MACV compound", "title": "The MACV compound (Tom Pilsch)", "url": "http://www.tom.pilsch.com/AirOps/hue-compound.html"},
    "school": {"short": "Jeanne d'Arc school history", "title": "Jeanne d'Arc school, 100 years", "url": "http://www.songvang.net/THJD/THJD_writings/JdA_100Nam.htm"},
    "nwt": {"short": "Vietnam War Travel", "title": "Hue City (Vietnam War Travel)", "url": "https://namwartravel.com/hue-city/"},
    "hht": {"short": "Hoàng Hoa Thám street", "title": "Hoàng Hoa Thám street history", "url": "https://tinbds.com/thua-thien-hue/thuan-hoa/duong-hoang-hoa-tham"},
    "prison": {"short": "Khám phá Huế", "title": "Thừa Phủ prison memorial (Khám phá Huế)", "url": "https://khamphahue.com.vn/Van-hoa/Chi-tiet/tid/Khu-chung-tich-lao-Thua-Phu.html/pid/15094/cid/147"},
    "freed": {"short": "TCNNLD", "title": "The freeing of the Thừa Phủ prisoners (TCNNLD)", "url": "https://tcnnld.vn/news/detail/74040/"},
    "x68": {"short": "Xuân 68 street", "title": "Xuân 68 street history", "url": "https://tinbds.com/thua-thien-hue/phu-xuan/duong-xuan-68"},
    "airfield": {"short": "Thanh Niên newspaper", "title": "Tây Lộc airfield memorial (Thanh Niên)", "url": "https://thanhnien.vn/ky-uc-hue-mau-than-1968-truoc-den-tuong-niem-san-bay-tay-loc-185731727.htm"},
    "giahoi": {"short": "Nguyễn Chí Thanh street", "title": "Nguyễn Chí Thanh street history", "url": "https://tinbds.com/thua-thien-hue/phu-xuan/duong-nguyen-chi-thanh"},
}

STOPS = [
 dict(id="macv", title="The US advisers' compound", when="31 January", then="MACV compound, Duy Tân street (Highway 1)", now="Corner of Hùng Vương and Trần Cao Vân",
  story=["About 200 American and Australian advisers lived in this block, in and around a three-storey former hotel. It was the only US base in Huế, and one of two places in the city that never fell.",
         "Every Marine who fought on the south bank came through here first."],
  events=[["31 Jan, before dawn", "Rockets hit the block. Minutes later North Vietnamese infantry charge across the road from the university and the Jeanne d'Arc school. The guards hold them off."],
          ["31 Jan, about 15:00", "The first Marines arrive from Phú Bài after fighting their way up what is now Hùng Vương."]],
  look="Almost nothing of the compound is left. Look at how short the distance is to the next stop: it took the Marines four days to win it.",
  way="Go along Trần Cao Vân.", sources=["macv", "gurske", "willbanks"]),
 dict(id="jeannedarc", title="Jeanne d'Arc school", when="1 to 4 February", then="Jeanne d'Arc girls' school, Trần Cao Vân", now="Nguyễn Trường Tộ High School, Trần Cao Vân",
  story=["The North Vietnamese used this Catholic girls' school to block the street. Marines trying to reach the prison were stopped within about a block of their own base.",
         "Street fighting was new to them. They had trained for the jungle, and learned here to go through walls instead of along roads."],
  events=[["1 Feb, 07:00", "Company G turns into Trần Cao Vân with two tanks. A rocket from the school chapel hits the first tank and the attack stalls."],
          ["4 Feb", "Company A, 1st Marines clears the buildings. Sergeant Alfredo Gonzalez is killed firing rockets at the positions that had pinned his men. He is awarded the Medal of Honor."]],
  way="Carry on along Trần Cao Vân to Hoàng Hoa Thám.", sources=["gurske", "usmc", "school"]),
 dict(id="treasury", title="The treasury and post office", when="3 and 4 February", then="Lý Thường Kiệt street (this part)", now="Hoàng Hoa Thám, by the main post office",
  story=["The treasury was a thick-walled concrete building with a clear view of the street. A machine gun in Lê Lợi primary school covered the road in front of it, so anyone who stepped out was hit.",
         "Lieutenant Colonel Ernest Cheatham took charge on 3 February. He brought up recoilless rifles to break walls and tear gas to clear rooms."],
  events=[["3 Feb, 13:45", "Company F attacks the treasury and fails. Company H takes the public health building next door, then has to give it up at 19:24."],
          ["4 Feb, 07:00", "A second attack begins. An officer uses a hand-cranked field telephone to fire the tear gas launcher."],
          ["4 Feb, by 17:00", "The treasury, post office and public health building are all taken."]],
  doubt="The post office is still on this street. It is not confirmed exactly where the treasury and public health building stood.",
  way="Head for Lê Lợi and follow it west along the river.", sources=["gurske", "usmc", "hht"]),
 dict(id="hospital", title="Huế Central Hospital", when="5 and 6 February", then="Huế hospital, Lê Lợi and Nguyễn Trãi", now="Huế Central Hospital, Lê Lợi and Hai Bà Trưng",
  story=["By 09:00 on 5 February the Marines had reached what is now Hà Nội street. Then they hit the hospital, which the North Vietnamese had fortified.",
         "They fought through it a room at a time, with patients still in their beds."],
  events=[["5 Feb, morning", "Company F tries again and again to cross Nguyễn Trãi, now Hai Bà Trưng, and is driven back."],
          ["5 Feb, 13:00", "Marines get into the buildings with help from an Ontos, a small vehicle carrying six recoilless rifles."],
          ["6 Feb, 04:25", "A counterattack is beaten off. By early afternoon the hospital is in Marine hands."]],
  look="This is a working hospital. Look from the street, and please don't go in to take photos.",
  way="Continue west on Lê Lợi.", sources=["gurske", "usmc", "names"]),
 dict(id="province", title="The provincial headquarters", when="6 February", then="Thừa Thiên provincial headquarters, Lê Lợi", now="Government offices, Lê Lợi",
  story=["This was the seat of government for the province, and the Front's flag had flown over it since 31 January. Taking it down was the moment the south bank turned.",
         "Marines ran up an American flag. That broke the rules, since only South Vietnam's flag was meant to fly here, but Cheatham let it stay for a while."],
  events=[["6 Feb, 08:20", "Company H attacks across open ground and is stopped. Tear gas blows away on the river breeze."],
          ["6 Feb, 16:03", "With a television crew filming, a Marine hauls down the Front's flag and the US flag goes up."]],
  doubt="One historian dates the flag-raising to 5 February.",
  way="Go around to Lê Lai, behind the building.", sources=["gurske", "usmc", "willbanks"]),
 dict(id="prison", title="Thừa Phủ prison", when="31 January to 6 February", then="Thừa Thiên provincial prison", now="Thừa Phủ prison memorial, 1 Lê Lai",
  story=["Behind the headquarters stood the provincial prison, used by the French from 1899 and later by South Vietnam. Its South Vietnamese guards held out for three days, calling on the radio for help that could not reach them.",
         "Today it is a museum about the political prisoners held here, so it tells a different story from the American accounts."],
  events=[["2 Feb, night", "The prison falls. The prisoners are freed and armed."],
          ["6 Feb, 14:15", "Marines blast through the wall and take it quickly."]],
  look="The watchtower, gate and old concrete wall survive. The memorial lists Wednesday and Friday opening, 07:30 to 11:30 and 13:30 to 17:30. Check before you go.",
  doubt="The number is on Lê Lai street, up to about 100 metres from the gate, because OpenStreetMap does not show the memorial. A Vietnamese article dates the freeing of the prisoners to dawn on 4 February.",
  way="Walk back along Lê Lợi beside the river.", sources=["gurske", "prison", "freed"]),
 dict(id="university", title="The university building", when="2 February", then="Huế University, Lê Lợi and Duy Tân", now="Saigon Morin hotel, Lê Lợi and Hùng Vương",
  story=["This French-era hotel was part of the university in 1968. It looks straight down at the bridge and the riverbank where helicopters landed, so neither side could ignore it.",
         "Once the Marines had it, the courtyard held mortars and the rooms filled with refugees."],
  events=[["2 Feb, 12:00", "Company G attacks."], ["2 Feb, 14:45", "The first Marines get inside."], ["2 Feb, 18:15 to 22:00", "A counterattack is driven off."]],
  doubt="A company commander who was there later said Marines did not reach the university on 2 February.",
  way="Cross the road to the bridge.", sources=["gurske", "usmc", "nwt"]),
 dict(id="bridge", title="Trường Tiền Bridge", when="31 January and 7 February", then="Nguyễn Hoàng Bridge", now="Trường Tiền Bridge",
  story=["On the first afternoon Company G was ordered to cross here and break through to the South Vietnamese headquarters at the far end of the Citadel. The bridge was too damaged for their tanks, so they went on foot.",
         "The hump in the middle hid the far bank until they were over it."],
  events=[["31 Jan, just after 16:00", "Most of the company is past the middle when machine guns open fire. Lance Corporal Lester Tully knocks out one gun with a grenade."],
          ["7 Feb, morning", "North Vietnamese engineers drop a span into the river. Civilians escape across the wreckage."]],
  look="Vietnam War Travel reports bullet marks still visible on the ironwork.",
  way="Cross, turn left on Trần Hưng Đạo, then right on Đinh Tiên Hoàng.", sources=["gurske", "usmc", "nwt"]),
 dict(id="thuongtu", title="Thượng Tứ gate", when="31 January and 23 February", then="Thượng Tứ gate, Đinh Bộ Lĩnh street", now="Thượng Tứ gate, Đinh Tiên Hoàng street",
  story=["The street runs about 160 metres from the river road to the gate, with nowhere to hide. The gate was shut and there were guns on the wall above it.",
         "Company G lost about a third of its men in this attack. The survivors carried the wounded back over the bridge."],
  events=[["31 Jan, late afternoon", "Company G is stopped short of the gate and pulls back."],
          ["5 Feb", "South Vietnamese troops who had crossed the river by boat are also turned back here."],
          ["21 Feb, 08:00", "A Marine party that slipped behind the lines overnight opens fire from buildings overlooking the gate."],
          ["23 Feb, by 10:00", "The gate is finally taken, from the inside."]],
  way="Go through the gate, then left on 23 Tháng 8 street.", sources=["gurske", "usmc"]),
 dict(id="flagtower", title="The flag tower", when="31 January to 24 February", then="Kỳ Đài", now="Kỳ Đài",
  story=["This flagpole can be seen from both sides of the river, so whoever held it could tell the whole city who was winning.",
         "The National Liberation Front's flag flew here for 25 days."],
  events=[["31 Jan, 08:00", "South Vietnam's flag comes down and the Front's blue and red flag with a gold star goes up."],
          ["24 Feb, 05:00", "South Vietnamese troops raise their flag again."]],
  way="Cross to the gate opposite.", sources=["usmc", "gurske", "willbanks"]),
 dict(id="palace", title="The Imperial City", when="24 February", then="Imperial Palace (Đại Nội)", now="Imperial City, Ngọ Môn gate",
  story=["The North Vietnamese made the palace one of their headquarters. Commanders held back heavy guns and bombs for a time to protect it, then relaxed the rules as losses rose.",
         "The final assault was left to South Vietnamese troops, led by the Hắc Báo, or Black Panther, company."],
  events=[["24 Feb, 07:30", "South Vietnamese troops attack the palace walls."],
          ["24 Feb, 15:15 to 17:00", "They enter the palace and clear it."]],
  look="Many of the palace buildings were lost in 1947 and 1968. Empty lawns and new reconstruction show where they stood.",
  doubt="Some accounts date the retaking of the palace to 22 February.",
  way="Take 23 Tháng 8, then Đoàn Thị Điểm up the east side of the Imperial City, and turn right on Hàn Thuyên.", sources=["gurske", "willbanks"]),
 dict(id="hanthuyen", title="The Hàn Thuyên line", when="17 and 18 February", then="Hàn Thuyên and Đinh Bộ Lĩnh", now="Hàn Thuyên and Đinh Tiên Hoàng",
  story=["You are walking against the direction of the fighting. The Marines came towards you, house by house, from the north.",
         "They reached this street on 17 February, four blocks from where they started, and stopped. They had run low on men and tank shells. In five days the battalion had lost 47 killed and 240 wounded."],
  events=[["17 Feb", "The Marines reach Hàn Thuyên."], ["18 Feb", "Major Robert Thompson rests his battalion."], ["19 Feb", "The attack starts again."]],
  look="In 1968 these blocks were low houses with walled gardens and thick hedges, each of which could hide a gun.",
  way="Head east towards the wall, then north along Xuân 68. The route cuts through a small alley.", sources=["gurske", "willbanks"]),
 dict(id="dongba", title="Đông Ba gate", when="13 to 16 February", then="Đông Ba gate, Nguyễn Thành street", now="Đông Ba gate, Xuân 68 and Mai Thúc Loan",
  story=["A tower stood on top of this gate, and from it the defenders could fire along every street the Marines had to use. This was the hardest fight in the Citadel.",
         "The road along the wall is now called Xuân 68, meaning Spring 68. It is named after this battle, from the winning side's point of view."],
  events=[["13 Feb, 08:15", "Company A runs into fire from the tower and loses 35 men, most of them in the first minutes."],
          ["15 Feb", "After shelling and bombing, Company D fights for about six hours and takes the ruins. Six Marines are killed and more than 50 wounded."],
          ["16 Feb, 04:30", "The North Vietnamese retake the tower and lose it again before dawn."]],
  doubt="One account says the tower was first taken on 13 February and lost overnight.",
  way="Walk west along Mai Thúc Loan.", sources=["usmc", "gurske", "x68"]),
 dict(id="phaselinegreen", title="Mai Thúc Loan street", when="13 to 16 February", then="Mai Thúc Loan and Đinh Bộ Lĩnh", now="Mai Thúc Loan and Đinh Tiên Hoàng",
  story=["This street was meant to be the starting line. South Vietnamese paratroopers were supposed to be holding it when the Marines came down on the morning of 13 February. They had pulled out during the night and the North Vietnamese had moved in.",
         "The Marines walked into an ambush before their attack had begun. It took them most of three days to get across the road."],
  events=[["13 Feb, 08:00", "Marines come south from Mang Cá and are hit about 200 metres before this street."],
          ["15 Feb, 08:00", "Companies B and C cross with less resistance, as the fighting centres on Đông Ba gate."]],
  look="Stand on the north side and look across. This road was the front line.",
  sources=["gurske", "usmc"]),
]

EXTRAS = [
 dict(id="ancuu", title="An Cựu bridge", when="31 January to 12 February", then="An Cựu bridge, Highway 1", now="An Cựu bridge, Hùng Vương",
  story=["The southern way into the city, and the only road link to the Marine base at Phú Bài."],
  events=[["31 Jan, 10:30", "The first Marines cross, passing burnt-out South Vietnamese tanks."], ["4 Feb, night", "Engineers finally destroy the bridge. Supplies have to come by river."]], sources=["gurske", "usmc"]),
 dict(id="tudo", title="Tự Do stadium", when="31 January and 9 February", then="Tự Do stadium", now="Tự Do stadium",
  story=["Mortars fired from the stadium in the opening attack. It was the main target when the Marines turned east."],
  events=[["9 Feb", "Marines take the stadium, then come under heavy fire beyond it."], ["10 Feb", "The area to the east is cleared after a long bombardment."]], sources=["gurske"]),
 dict(id="mangca", title="Mang Cá", when="Whole battle", then="1st ARVN Division headquarters", now="Mang Cá, northeast corner of the Citadel",
  story=["General Ngô Quang Trưởng's headquarters held out from the first night with about 200 staff, clerks and medics. Every counterattack in the Citadel started from here."],
  events=[["31 Jan", "Attackers get inside and are thrown out. The Black Panther company is called back from the airfield to help."], ["11 to 13 Feb", "US Marines arrive by helicopter and landing craft."]],
  look="Parts of this area have been military land. Don't photograph guarded buildings.", sources=["usmc", "gurske"]),
 dict(id="tayloc", title="Tây Lộc airfield", when="31 January to 7 February", then="Tây Lộc airfield", now="La Sơn Phu Tử street",
  story=["The runway is now a street in an ordinary neighbourhood. The old control tower stands in a roadside park.",
         "A memorial here says that 2,000 soldiers of the North Vietnamese 6th Regiment died in the campaign."],
  events=[["31 Jan, about 04:00", "The 800th Battalion attacks and the Black Panther company slows it down."], ["1 to 3 Feb", "South Vietnamese troops retake the airfield. Sources differ on the day."], ["7 Feb", "A night counterattack pushes them back to it."]], sources=["airfield", "usmc", "gurske"]),
 dict(id="chanhtay", title="Chánh Tây gate", when="31 January to 16 February", then="Chánh Tây gate", now="Chánh Tây gate",
  story=["Where the attack began. North Vietnamese soldiers in South Vietnamese uniforms killed the guards and opened the gate."],
  events=[["31 Jan, about 02:33", "A flare gives the signal."], ["12 to 14 Feb", "South Vietnamese troops are cut off here, then relieved."]], sources=["usmc", "gurske"]),
 dict(id="huu", title="Hữu gate", when="12 to 24 February", then="Hữu gate", now="Hữu gate",
  story=["The North Vietnamese brought in most of their men and supplies through this gate. In the last days it was also their main way out."],
  events=[["16 Feb", "Artillery catches a battalion marching in."], ["20 Feb", "Some units start to withdraw."], ["24 Feb", "Vietnamese Marines take the gate."]], sources=["gurske"]),
 dict(id="tudam", title="Từ Đàm pagoda", when="February", then="Từ Đàm pagoda", now="Từ Đàm pagoda",
  story=["The Front ran its political work on the south bank from this pagoda."], events=[["31 Jan", "Chosen as the political headquarters for the south bank."]], sources=["gurske"]),
 dict(id="bennugu", title="Bến Ngự bridge", when="9 February", then="Bến Ngự bridge, Phủ Cam canal", now="Bến Ngự bridge, An Cựu river",
  story=["The Marines destroyed the canal bridges to stop North Vietnamese troops escaping or bringing in help."],
  events=[["9 Feb, 17:20", "Marines trying to blow up the bridge are driven off. They call in artillery, which brings it down."], ["9 Feb, 18:20", "The Phủ Cam bridge is destroyed."]], sources=["gurske"]),
 dict(id="giahoi", title="Gia Hội High School", when="February", then="Gia Hội school, Võ Tánh street", now="Gia Hội High School, Nguyễn Chí Thanh",
  story=["The Front held the Gia Hội quarter longest, until about 25 February. It used this school for summary trials, and people were executed and buried in the grounds.",
         "Mass graves were found here and at other places around Huế in the months that followed. Counts for the school range from 107 to 203. The total killed, and who was responsible for some of the deaths, are still argued over. In Vietnam it remains a painful subject."],
  events=[["26 Feb", "The first graves are found in the school grounds."]],
  doubt="There is no pin for this place. The school is not on OpenStreetMap and there was no reliable position for it.",
  look="This is a school with children in it, and a place of mourning for some families. Please stay outside the gate.", sources=["gurske", "giahoi"]),
]

PHOTOS = {  # stop: [(part of the Commons page address, our caption)], first one is the lead picture
 "macv": [("MACV_Compound_in_Hue", "The compound in June 1966."), ("Frank_Doezema", "The compound in May 1969, renamed after Frank Doezema, who died defending it.")],
 "jeannedarc": [("Members_of_1st_Battalion", "Company A, 1st Marines leave a church they have just taken, February 1968. The archive does not name the church.")],
 "treasury": [("Marines_Use_an_M-48", "Marines advance behind a tank, 3 or 4 February 1968. The street is not recorded.")],
 "hospital": [("Marine_carries_an_elderly", "A Marine of Company H carries a patient out of the hospital."), ("BV_TW", "The hospital from the air in 2025.")],
 "province": [("Marines_raise_the_US_flag_outside", "The flag goes up outside the headquarters, 6 February 1968."), ("People%27s_Commi", "The site in 2024.")],
 "university": [("Marine_firing_from", "A Marine fires from a university classroom, February 1968."), ("106mm", "A recoilless rifle set up inside a classroom."), ("Clear_Buildings", "Marines clear buildings near the university, early February 1968."), ("Morin", "The hotel in 2024.")],
 "bridge": [("Destroyed_bridge_across", "The bridge after a span was dropped, February 1968."), ("This_bridge_over", "Refugees cross while the bridge still stands."), ("Navy_LCU", "A Navy landing craft under fire beside the bridge."), ("2024-07", "The bridge in 2024.")],
 "thuongtu": [("South_Vietnamese_flag", "South Vietnam's flag over the gate, 24 February 1968."), ("C%E1%BB%ADa_Th", "The gate in 2018.")],
 "flagtower": [("Flag_Tower_of_Vietnam", "The tower in 1969, its base marked by bullets."), ("Flag_Tower_of_Hu", "The tower in 2018.")],
 "palace": [("Meridian", "Ngọ Môn gate in 2024."), ("Citadel_Inner_Wall", "The shell-pocked palace wall in 1969.")],
 "hanthuyen": [("cleaning_his_M-16", "A Marine cleans his rifle during a lull in the Citadel, February 1968. The street is not recorded.")],
 "dongba": [("Burning_buildings", "Buildings burn in the Citadel as the fighting ends, 26 February 1968. The street is not recorded.")],
 "phaselinegreen": [("Tank_supporting", "A tank with the 1st Battalion, 5th Marines in the Citadel, dated 12 February 1968. The street is not recorded.")],
 "tudo": [("do_stadium", "Outside the stadium in 2026.")],
 "mangca": [("1.5_Marines_enter", "The 1st Battalion, 5th Marines enter the Citadel, 12 February 1968.")],
 "tayloc": [("Airfield%2C_Hue", "The airfield in July 1967."), ("Taxiing", "A spotter plane on the runway, July 1967.")],
 "huu": [("H%E1%BB%AFu", "The gate in 2018.")],
 "tudam": [("Ch%C3%B9a_T", "The pagoda in 2018.")],
}

INTRO = ["At Tết in 1968, North Vietnamese and National Liberation Front troops took most of Huế in one night. It took US and South Vietnamese forces until 24 February to win it back, street by street.",
         "This walk follows the fighting on today's streets. Tap a number on the map to see what happened there."]
ABOUT = ["The south bank stops run roughly in the order of the battle. Inside the Citadel you walk north, towards the Marines' starting line, so the dates there run backwards.",
         "Most detailed accounts in English come from the American side, and that shapes what is told here. Where sources disagree, the stop says so.",
         "This is a prototype. The route follows OpenStreetMap paths and has not been walked and checked. Watch the traffic."]


POOL = [x for v in P["photos"].values() for x in v]


def photo(part, caption):
    hit = [x for x in POOL if part.lower() in (x["page"] + x["thumb"]).lower()]
    assert hit, part
    x = hit[0]
    author = x["author"] if len(x["author"]) < 60 else "US Marine Corps"
    return dict(thumb=x["thumb"], page=x["page"], author=author.rstrip("."), licence=x["licence"], licence_url=x["licence_url"], caption=caption)


def place(s):
    p = P["places"].get(s["id"])   # no entry: shown in the list without a pin
    pos = {"lat": round(p["lat"], 6), "lon": round(p["lon"], 6)} if p else {}
    return {**s, **pos, "photos": [photo(*a) for a in PHOTOS.get(s["id"], [])]}


stops = [place(s) for s in STOPS]
legs = {(l["from"], l["to"]): l["metres"] for l in P["route"]["main"]["legs"]}
for a, b in zip(stops, stops[1:]):
    a["next_m"] = legs[(a["id"], b["id"])]
extras = [place(s) for s in EXTRAS]
route = [[round(a, 6), round(b, 6)] for a, b in P["route"]["main"]["coords"]]
lat = [c[0] for c in route] + [s["lat"] for s in stops]
lon = [c[1] for c in route] + [s["lon"] for s in stops]
total = sum(legs.values())
for s in stops + extras:
    assert all(k in SOURCES for k in s["sources"]), s["id"]
out = dict(title="Huế 1968: a walk through the battle", intro=INTRO, about=ABOUT, time="2 to 3 hours with stops", total_m=total,
           bounds=[[min(lon), min(lat)], [max(lon), max(lat)]], stops=stops, extras=extras, route=route, extension=[], sources=SOURCES)
(HERE / "walk.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(stops), "stops,", len(extras), "extras,", total, "m,", sum(len(s["photos"]) for s in stops + extras), "photos")
