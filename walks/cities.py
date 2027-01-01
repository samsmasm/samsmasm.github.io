"""The cities on the front page, and the planned walks each city page offers. Used by build_front.py, build_cities.py,
auckland/build.py and tools/new.py. To add a planned walk, add a line to its city's "walks"."""
import json, pathlib

HERE = pathlib.Path(__file__).parent

# folder of the city page: name and country; bounds (west, south, east, north) for the first view, or None to show every dot;
# periods for the filter; walks: folder, title, one plain sentence
CITIES = {
    "auckland": dict(
        name="Auckland", country="New Zealand", bounds=[[174.735, -36.876], [174.832, -36.808]], maker=True,
        periods=[["1", "Before 1840", -10000, 1839], ["2", "1840 to 1869", 1840, 1869], ["3", "1870 to 1944", 1870, 1944], ["4", "1945 to now", 1945, 10000]],
        walks=[["devonport", "Devonport: around the point", "A loop from the ferry, over two volcanoes."]],
        about=["This is a first version. So far it has Māori history from around the region, crimes from 1842 to 1989, and stops from the Devonport walk. Protest, disasters and more are coming.",
               "Older stories marked “by tradition” come from oral history. Where iwi tell a story differently, both are given. Some events are held back until the people they belong to have been asked.",
               "Streets and paths come from OpenStreetMap contributors, through Overture Maps."]),
    "hcmc": dict(
        name="Ho Chi Minh City", country="Vietnam", bounds=[[106.648, 10.746], [106.712, 10.797]],
        periods=[["1", "Before 1900", -10000, 1899], ["2", "1900 to 1954", 1900, 1954], ["3", "1955 to 1975", 1955, 1975], ["4", "After 1975", 1976, 10000]],
        walks=[["southsaigon", "Southern Saigon: the river road", "Old District 7 and Nhà Bè, by motorbike."]],
        warning="Most of these are first notes. They have a source, but the facts and the exact spots have not been checked yet.",
        about=["The places in District 7 and Nhà Bè come from the finished ride, and their facts are checked. The rest come from two rounds of first reading, and say “Not checked yet”.",
               "Vietnamese and American accounts often differ on numbers and names. Where we know of a difference, we say so.",
               "District names are the old ones. Districts were abolished in July 2025.",
               "Positions come from OpenStreetMap contributors and others, through Overture Maps."]),
    "huecity": dict(
        name="Huế", country="Vietnam", bounds=None, periods=[],
        walks=[["hue", "The Battle of Huế, 1968", "From the south bank, over the bridge and into the Citadel."]],
        about=["So far every place here is from the Battle of Huế in 1968."]),
}


def config(folder):
    """What the city page needs to know about itself, for its events.json."""
    c = CITIES[folder]
    walks = []
    for f, title, about in c["walks"]:
        w = json.loads((HERE / f / "walk.json").read_text())
        walks.append(dict(href=f"/walks/{f}/", title=title, about=about, how=f'{"By motorbike" if w.get("mode") == "ride" else "On foot"}, {w["total_m"] / 1000:.1f} km, about {w["time"]}'))
    return {**{k: v for k, v in c.items() if v}, "walks": walks}


def city_of(walk):
    """The folder of the city that offers this walk."""
    return next(k for k, c in CITIES.items() if any(w[0] == walk for w in c["walks"]))
