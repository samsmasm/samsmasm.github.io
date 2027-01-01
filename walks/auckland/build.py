#!/usr/bin/env python3
"""Builds events.json, the data behind the Auckland map.

    python3 walks/auckland/build.py

Three places feed it:
  events-maori.md     the researched events. The facts and their sources are read from there, word for word.
  events-crime.md     the same, but everything comes from there: place, position, line, doubts, tags. C below only names the ones to show.
  ../devonport/walk.json   the stops of the Devonport walk, with their stories, sources and photographs.
This file adds what the map needs: position, tags, year, and the wording of the place, the doubts and what is there now.

An event appears only if it is listed below. Held ones are in confirm-later.md: never add one from there until Sam says so.
A fact whose only source is Wikipedia is left out (rule at the top of events-maori.md).
"""
import json, pathlib, re, sys

HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from cities import config

# number in events-maori.md: id, year, (lat, lon), kind, tags, place, what is there now, not certain, then options
# kind: exact, area (hollow pin) or stretch (hollow pin, dashed line). stand: where to stand, if not at the pin. line: the stretch.
M = {
2: ("flag", 1840, (-36.84467, 174.77230), "stretch", "Crown and government, land and shoreline, plaque", "The red fence on Quay Street, near Britomart Place. The headland that stood here has been dug away.",
    "A rock memorial to Āpihai Te Kawau, unveiled in 2018, somewhere along this fence.",
    "We have not found exactly where on the fence the rock is. The Waitangi Tribunal's page for schools puts the flagstaff at the top of Queen Street instead.", dict(line=[(-36.844299, 174.770973), (-36.845056, 174.773678)])),
3: ("tenths", 1844, (-36.849892, 174.770286), "exact", "Crown and government, Treaty, land and shoreline", "Old Government House, Waterloo Quadrant. The first Government House stood here until it burnt down in 1848.",
    "Old Government House, finished in 1856, now part of the university.", "That both houses stood on the same site comes from one historian.", {}),
4: ("mechanicsbay", 1851, (-36.85066, 174.77481), "stretch", "ships and harbour, crime, land and shoreline", "The old beach at Mechanics Bay, along today's Beach Road. The shore has been filled in.",
    "Beach Road follows the old shore. There is a Foreshore Heritage Walk sign.",
    "All the reports are from the settlers' newspapers. We have not found Ngāti Pāoa's own account. The number of people differs: later writers say 350 to 450.", dict(line=[(-36.850430, 174.774441), (-36.850894, 174.775171)], stand=(-36.850406, 174.774190))),
5: ("hostelry", 1850, (-36.85169, 174.77445), "stretch", "work and industry, food and trade, ships and harbour", "Near Beach Road and Stanley Street. Roads and railways have changed the ground.",
    "Nothing. The site is roads.", "Who built it differs. One account says Ngāti Whātua, others the government.", dict(line=[(-36.852480, 174.773728), (-36.850894, 174.775171)], stand=(-36.850894, 174.775171))),
6: ("domaincottage", 1845, (-36.86150, 174.77390), "exact", "Crown and government, famous people, still visible", "Pukekaroa, the small hill in the Auckland Domain with the carved fence and the tōtara.",
    "The tōtara, inside its carved fence.", "That the cottage stood on this hill comes from Ngāti Whātua's heritage manager. We have not seen a plan.", {}),
8: ("kingsdinner", 1882, (-36.851469, 174.770293), "exact", "Crown and government, food and drink, famous people, still visible", "Old Choral Hall, 5 to 7 Symonds Street.",
    "The hall still stands.", "Both papers that reported the dinner are on the settlers' side, and one mocks the guests.", {}),
10: ("tetoki", 1863, (-36.860756, 174.777810), "exact", "war, ships and harbour, arts and music, still visible", "Auckland Museum, where the canoe is now. None of this happened here: it was at Waiuku and Onehunga.",
    "The canoe itself, inside the museum.", "The price is given as £400, £500 or £600.", dict(when="November 1863 (seen here today)")),
11: ("mounteden", 1917, (-36.867154, 174.766838), "exact", "crime, war, protest, Crown and government", "The old stone prison at Mount Eden, seen from Lauder Road.",
    "Part of a prison. View it from the street.", "This is Ngāti Pāoa's account, from their Treaty settlement. We have not yet found names and dates in the newspapers.", dict(stand=(-36.867481, 174.765473))),
12: ("communitycentre", 1947, (-36.84607, 174.75651), "exact", "arts and music, sport and entertainment, food and drink, gone", "The corner of Fanshawe and Halsey Streets, facing Victoria Park.",
    "The building is gone. The park is still opposite.", "We don't know which of the four corners it stood on. Its opening is given as 1947, 1948 or 1949.", {}),
13: ("bridgesways", 1975, (-36.83050, 174.74574), "exact", "protest, women's history, land and shoreline, famous people, transport, still visible", "Auckland Harbour Bridge. You can't walk on it, so look from Victoria Park, where the rally was.",
    "The bridge, and the park.", None, dict(stand=(-36.846638, 174.754293))),
14: ("firsttribunal", 1977, (-36.847965, 174.770639), "exact", "Crown and government, Treaty, famous people, still visible", "The old Intercontinental Hotel, on the corner of Waterloo Quadrant and Princes Street.",
    "Still a hotel, now the Pullman.", None, {}),
16: ("waipapa", 1988, (-36.851541, 174.772654), "exact", "arts and music, religion, still visible", "Waipapa Marae, beside 16 Wynyard Street, University of Auckland.",
    "A working marae. View it from the street unless you are invited.", None, {}),
21: ("remuerafeast", 1844, (-36.878287, 174.787450), "stretch", "food and drink, Crown and government, disputed", "Somewhere between Ōhinerau / Mount Hobson and Te Kōpuke / Mount St John. No one agrees where.",
    "Houses, and the two hills. Both are public reserves.", "The pin is on Ōhinerau because you can stand there. Four or five sites are argued for. Some sources say Ngāti Whātua hosted it, others Waikato.", dict(line=[(-36.878287, 174.787450), (-36.883278, 174.779611)])),
22: ("bakerymarae", 1966, (-36.878633, 174.776961), "exact", "religion, women's history, famous people, food and trade, still visible", "Te Unga Waka Marae, 1 Clyde Street, Epsom.",
    "A working marae. View it from the street unless you are invited.", None, {}),
23: ("karakabay", 1840, (-36.849367, 174.876580), "area", "Crown and government, Treaty, plaque, still visible, disputed", "Karaka Bay, Glendowie, down a steep path from the end of Peacock Street.",
    "A memorial seat and fountain, just off the path. There are steps.", "The exact beach is not certain. It was on this stretch of coast, and probably here. The number who signed differs by one or two.", {}),
25: ("kohimarama", 1860, (-36.847160, 174.829457), "exact", "Crown and government, Treaty, still visible", "The Melanesian Mission, 40 to 44 Tamaki Drive, Mission Bay.",
    "The mission's stone dining hall, now a restaurant.", "The speeches were made in the schoolroom, which is gone. The final resolutions were written down by the Government's side.", {}),
26: ("maoriparliament", 1879, (-36.850782, 174.816742), "area", "Crown and government, Treaty, protest, gone", "Ōkahu Bay. The spot where the hall stood is not known.",
    "A park and a beach. The hall is gone.", None, {}),
27: ("sewer", 1910, (-36.85132, 174.81650), "exact", "Crown and government, land and shoreline, food and drink, grim content", "Tamaki Drive at Ōkahu Bay. The road was built over the pipe.",
    "The road.", None, {}),
28: ("okahuburning", 1952, (-36.852889, 174.820076), "area", "Crown and government, land and shoreline, women's history, grim content", "The flat behind Ōkahu Bay, now a park.",
    "Open grass. Please keep to the park and walk quietly.", "The date is given as 1951 or 1952. The meeting house was already being taken down when it was set alight, and accounts of who did it differ.", {}),
32: ("swearorleave", 1863, (-36.982981, 174.753013), "area", "war, Crown and government, land and shoreline", "Ihumātao. The order was read out at Pūkaki and Māngere too. The pin is at the public Ōtuataua Stonefields reserve, not the village.",
    "The stonefields, a public reserve.", "The looting is from Te Ākitai Waiohua's account. We have not found a second one yet.", {}),
34: ("pukaki", 2004, (-36.993422, 174.810472), "exact", "Crown and government, transport, land and shoreline, still visible", "Pūkaki Marae, Pukaki Road, Māngere.",
    "A working marae with homes around it. View it from the road unless you are invited.", "That the land was given back comes from the iwi's settlement.", dict(stand=(-36.989996, 174.813028))),
35: ("ihumataosewage", 1960, (-36.962890, 174.777471), "area", "Crown and government, land and shoreline, food and drink, grim content", "The Māngere treatment plant. Look from the coastal walkway.",
    "The plant, which is closed to the public.", "This is Te Ākitai Waiohua's account, from their Treaty settlement.", dict(stand=(-36.966668, 174.773965))),
36: ("protectihumatao", 2016, (-36.986316, 174.758956), "exact", "protest, land and shoreline, women's history, disputed", "Ihumatao Quarry Road, Māngere.",
    "The land, and the stonefields reserve next door.", "Local people were on different sides, and both are given here. We have not checked what has happened since 2021.", {}),
37: ("tepueamarae", 1965, (-36.941919, 174.792142), "exact", "women's history, land and shoreline, still visible", "Te Puea Memorial Marae, Miro Road, Māngere Bridge.",
    "A working marae. View it from the street unless you are invited.", "“First” means the first marae. The Community Centre in Fanshawe Street was earlier, but was not a marae.", {}),
38: ("kingscottage", 1890, (-36.948355, 174.789512), "exact", "famous people, Crown and government, still visible, altered", "Beside the Māngere Mountain Education Centre, Coronation Road. It was moved here from Wallace Road.",
    "The restored cottage.", "Another source says it was moved in 2017. The library has photographs of the move in 2012.", {}),
40: ("kirikiri", 1863, (-37.068052, 174.980446), "area", "war, Crown and government, crime", "The village of Kirikiri, by the hill Pukekiwiriki, Red Hill Road, Papakura. The pin is on the hill, not the village.",
    "A public reserve run with iwi. Please don't eat or drink on it.", "Exactly where the village stood is not known.", {}),
43: ("strand", 1945, (-37.201393, 174.907908), "exact", "sport and entertainment, children's history, gone", "The corner of King Street and Massey Avenue, Pukekohe, where the Strand Theatre stood.",
    "The theatre is gone. There is a mural of it on the side of 159 King Street.", "The iwi's account does not name the theatre. A researcher does. Accounts of when the seating rule began run from the 1920s to the 1930s.", {}),
48: ("manukautreaty", 1840, (-37.047947, 174.611152), "area", "Crown and government, Treaty, famous people, land and shoreline", "Ōrua Bay, Āwhitu Peninsula.",
    "A beach and a reserve.", "The meetings were somewhere near this bay. No source gives the spot.", dict(stand=(-37.049056, 174.611279))),
51: ("umupuia", 1854, (-36.902379, 175.065675), "area", "land and shoreline, Crown and government, war", "Umupuia, on the coast between Maraetai and Clevedon. The pin stands for the whole settlement.",
    "A working marae and a beach. View it from the road unless you are invited.", "One source says Ngāi Tai were neutral, another that most were loyal to the Crown. We have not found the iwi's own telling.", {}),
71: ("cornwallis", 1836, (-36.999286, 174.604152), "area", "land and shoreline, Crown and government, disputed", "Cornwallis Beach. The pin stands for all the land in the deal.",
    "A beach and a park.", "The two iwi tell it differently. Ngāti Tamaoho say one of their leaders signed. Te Kawerau ā Maki say all three signers were from another iwi.", dict(stand=(-36.998447, 174.603274))),
72: ("waiti", 1910, (-36.883582, 174.451915), "area", "land and shoreline, Crown and government, gone", "Te Henga / Bethells Beach, by the bridge over the Waitī Stream.",
    "Farmland and wetland, not all of it public. The village is not marked.", "The village was close to this bridge, but the exact spot is not known. The flooding came on over years, and most people stayed until 1912.", dict(stand=(-36.883726, 174.452485))),
73: ("hoaniwaititi", 1980, (-36.906543, 174.631850), "exact", "children's history, arts and music, still visible", "Hoani Waititi Marae, West Coast Road, by Parrs Park.",
    "A working marae and school. View it from the road or the park unless you are invited.", "The school says it was the first of its kind. Another source says only that it is often called the first.", {}),
74: ("awataha", 1925, (-36.826695, 174.746580), "exact", "crime, protest, land and shoreline, religion, women's history, children's history", "Northcote Point wharf, where they were put on the boat.",
    "The ferry wharf. We have not checked that it is on the same spot as in 1925.", "Ngāti Pāoa say all seven were their people. The newspaper says some were Ngāti Maru.", {}),
}

# stop id in the Devonport walk: year, star, tags
D = {
"wharf": (1939, 0, "disasters, death, transport, ships and harbour, grim content"),
"council": (1981, 1, "protest, Crown and government, still visible"),
"vote": (1893, 1, "protest, women's history, Crown and government, gone"),
"greatfire": (1888, 1, "disasters, food and trade, gone"),
"navalgate": (1947, 1, "protest, crime, war, work and industry"),
"calliopefire": (1933, 0, "disasters, women's history"),
"transit": (1947, 0, "homes, children's history, altered"),
"summit": (1827, 0, "Māori history, land and shoreline, still visible"),
"takararo": (1450, 0, "Māori history, land and shoreline, gone"),
"vigil": (1918, 1, "Māori history, protest, war, women's history, famous people"),
"camp": (1918, 1, "Māori history, disasters, death, war, women's history, grim content"),
"tram": (1886, 0, "transport, work and industry, gone"),
"tunnels": (1992, 1, "war, legends, still visible"),
"prisoners": (1888, 0, "crime, war, work and industry, still visible"),
"moa": (1400, 1, "Māori history, food and drink"),
"luckner": (1917, 1, "war, crime, famous people, ships and harbour"),
"spring": (1350, 1, "Māori history, by tradition, name origins, ships and harbour"),
"village": (1863, 1, "Māori history, war, gone"),
"tainui": (1350, 0, "Māori history, by tradition, ships and harbour, plaque"),
"kapanui": (1905, 1, "disasters, death, ships and harbour, grim content"),
"hanging": (1847, 1, "crime, death, children's history, plaque, grim content"),
}
SKIP = {"moa": "Human remains"}     # a paragraph to leave out of this map


def maori():
    md = (HERE / "events-maori.md").read_text()
    for block in re.split(r"\n(?=## \d+\. )", md)[1:]:
        n, star, head = re.match(r"## (\d+)\. (⭐ )?(.+)", block).groups(); n = int(n)
        if n not in M: continue
        assert "**Status:** Ready to map" in block, f"event {n} is held back"
        slug, year, (lat, lon), kind, tags, place, now, doubt, more = M[n]
        for a in [(lat, lon), *([more["stand"]] if "stand" in more else [])]:       # positions must match the checked ones
            assert all(any(abs(float(m) - v) < 1e-6 for m in re.findall(r"-?\d+\.\d{4,}", block)) for v in a), (n, a)
        title, _, when = head.partition(", ")
        facts = []
        for text, url in re.findall(r"^  - (.+) \[source\]\((\S+)\)$", block, re.M):
            if "en.wikipedia.org" in url: continue
            facts.append({"t": re.sub(r" ?\(event \d+\)| This covers lead \d+ as well\.", "", text), "c": [[SITES.get(host(url), host(url)), url]]})
        assert facts, n
        assert len(facts) + block.count("](https://en.wikipedia.org") >= block.count("\n  - "), f"event {n}: a fact did not parse"
        yield dict(id=slug, title=title, when=(lambda w: w[0].upper() + w[1:])(more.get("when", when)), year=year, star=bool(star), kind=kind, lat=lat, lon=lon, stand=more.get("stand"), line=more.get("line"),
                   tags=["Māori history"] + tags.split(", "), place=place, now=now, doubt=doubt, story=facts, photos=[])


# number in events-crime.md: id (used in shared links, so never change one)
C = {
1: "firstexecution", 2: "stocks", 3: "temania", 4: "screws", 5: "shirt", 7: "lastpublichanging", 10: "francesmarshall", 12: "postmaster", 13: "fanlight", 14: "fortress",
15: "norfolkstreet", 16: "gamblingraid", 17: "riot1932", 18: "nineteen", 20: "missingbride", 21: "floras", 22: "ranchhod", 23: "leehoychong", 24: "milkbar", 25: "jukebox", 26: "payroll", 27: "lastexecution",
28: "nash", 29: "wilder", 30: "bassettroad", 31: "prisonriot", 32: "greer", 38: "mainstreet", 39: "riot1984", 40: "rainbowwarrior", 48: "emptysafe", 50: "motorbandits", 51: "maskedmen",
52: "mareo", 54: "bankfight", 55: "franklinfire", 56: "jervoisfire", 57: "opiumtins", 58: "policemensfire", 59: "easternstar", 60: "whiskystill", 61: "disguise", 62: "flourbombs", 65: "westfield", 66: "forgedtickets",
68: "bastionpoint", 69: "onehungabank", 73: "northcotepoison", 74: "butchersafes", 75: "councilsafe", 76: "twohundredkeys", 77: "otahuhumurders", 78: "elsiewalker", 79: "remuerabank", 101: "hauraki", 102: "hair", 103: "cointhief", 104: "kroadriot", 105: "bloodyfriday",
}


def crime():
    md = (HERE / "events-crime.md").read_text()
    for block in re.split(r"\n(?=## \d+\. )", md)[1:]:
        n, star, title, when = re.match(r"## (\d+)\. (⭐ )?(.+?), (.+)", block).groups(); n = int(n)
        if n not in C: continue
        f = dict(re.findall(r"^- \*\*(.+?):\*\* (.+)$", block, re.M))
        assert f["Status"].startswith("Ready to map"), f"crime {n} is held back"
        pairs = lambda key: [(float(a), float(b)) for a, b in re.findall(r"(-\d+\.\d{4,}), (\d+\.\d{4,})", f.get(key, ""))]
        (lat, lon), line, stand = pairs("Position")[0], pairs("Line"), pairs("Stand")
        facts = [{"t": t, "c": [[SITES.get(host(u), host(u)), u]]} for t, u in re.findall(r"^  - (.+) \[source\]\((\S+)\)$", block, re.M)]
        assert len(facts) == block.count("\n  - ") and facts, f"crime {n}: a fact did not parse"
        assert f["Kind"] in ("exact", "area", "stretch") and bool(line) == (f["Kind"] == "stretch") and "wikipedia" not in json.dumps(facts), n
        shown = lambda key: None if f[key] in ("None.", "Not checked.") else f[key]
        yield dict(id=C[n], title=title, when=when[0].upper() + when[1:], year=int(f["Year"]), star=bool(star), kind=f["Kind"], lat=lat, lon=lon, stand=stand[0] if stand else None, line=line or None,
                   tags=f["Tags"].split(", "), place=f["Place"], now=shown("There now"), doubt=shown("Doubts"), story=facts, photos=[])


def host(url): return re.match(r"https?://(?:www\.)?([^/]+)", url)[1]
SITES = {"paperspast.natlib.govt.nz": "Newspaper, Papers Past", "whakatau.govt.nz": "Treaty settlement, whakatau.govt.nz", "forms.justice.govt.nz": "Waitangi Tribunal report",
         "waitangitribunal.govt.nz": "Waitangi Tribunal", "tamaoho.iwi.nz": "Ngāti Tamaoho", "teakitai.com": "Te Ākitai Waiohua", "rnz.co.nz": "RNZ", "nzherald.co.nz": "NZ Herald",
         "aucklandmuseum.com": "Auckland Museum", "kura.aucklandlibraries.govt.nz": "Auckland Libraries", "nzhistory.govt.nz": "NZHistory", "ngatiwhatuaorakei.com": "Ngāti Whātua Ōrākei",
         "wtrngatiwhatuaorakei.auckland.ac.nz": "Ngāti Whātua Ōrākei history", "e-tangata.co.nz": "E-Tangata", "assets.nationbuilder.com": "Agreement between the council and Te Kawerau ā Maki, 2025",
         "piha.co.nz": "Waitākere heritage report", "doc.govt.nz": "Department of Conservation", "teaonews.co.nz": "Te Ao Māori News", "ahi.auckland.ac.nz": "Auckland History Initiative",
         "dynamic-rsnz.natlib.govt.nz": "Newspaper, Papers Past", "teara.govt.nz": "Te Ara", "police.govt.nz": "New Zealand Police", "pacificarchaeology.org": "Journal of Pacific Archaeology",
         "heritageetal.blogspot.com": "Heritage et al, a history blog", "timespanner.blogspot.com": "Timespanner, a local historian", "remueraheritage.org.nz": "Remuera Heritage", "audioculture.co.nz": "AudioCulture",
         "legislation.govt.nz": "Act of Parliament", "blogs.loc.gov": "Library of Congress", "wgtn.ac.nz": "Victoria University, Lost Cases", "counterfutures.nz": "Counterfutures, a journal", "thespinoff.co.nz": "The Spinoff",
         "parliament.nz": "New Zealand Parliament", "drugfoundation.org.nz": "NZ Drug Foundation", "cinematreasures.org": "Cinema Treasures",
         "discoverwaikumetecemetery.blogspot.com": "Discover Waikumete Cemetery", "digitalnz.org": "DigitalNZ", "ngataonga.org.nz": "Ngā Taonga Sound & Vision", "speedy.co.nz": "Squire Speedy's memoir"}


def devonport():
    w = json.loads((HERE.parent / "devonport" / "walk.json").read_text())
    for s in w["stops"]:
        if s["id"] not in D: continue
        year, star, tags = D[s["id"]]
        story = [p for p in s["story"] if not (s["id"] in SKIP and p["t"].startswith(SKIP[s["id"]]))]
        assert s["id"] not in SKIP or len(story) == len(s["story"]) - 1
        yield dict(id=s["id"], title=s["title"], when=s["when"], year=year, star=bool(star), kind="exact", lat=s["lat"], lon=s["lon"], stand=None, line=None, tags=tags.split(", "),
                   place=s["now"]["t"].rstrip(".") + ", Devonport.", now=None, look=s.get("look"), doubt=(s.get("doubt") or {}).get("t"), story=story, photos=s["photos"])


events = sorted([*maori(), *crime(), *devonport()], key=lambda e: e["year"])
assert len(events) == len(M) + len(C) + len(D) == len({e["id"] for e in events}), (len(events), len(M), len(C), len(D))
events = [{k: v for k, v in e.items() if v not in (None, [], False)} for e in events]
(HERE / "events.json").write_text(json.dumps({"city": config("auckland"), "events": events}, ensure_ascii=False, separators=(",", ":")) + "\n")
count = {}
for e in events:
    for t in e["tags"]: count[t] = count.get(t, 0) + 1
print(len(events), "events,", sum(e.get("star", False) for e in events), "starred"); print(sorted(count.items(), key=lambda x: -x[1]))
