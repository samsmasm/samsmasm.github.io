#!/usr/bin/env python3
"""Raises every version number by one, so visitors get the new files (Cloudflare keeps old ones for 4 hours),
then rebuilds the city pages and the front page. Run it once, last, before committing.

    python3 walks/tools/stamp.py
"""
import pathlib, re, runpy, sys

walks = pathlib.Path(__file__).parent.parent
front = walks / "build_front.py"
v = int(re.search(r"^V = (\d+)", front.read_text(), re.M)[1]) + 1
front.write_text(re.sub(r"^V = \d+", f"V = {v}", front.read_text(), flags=re.M))
for f in walks.glob("*/index.html"):
    f.write_text(re.sub(r'(\?v=|data-v=")\d+', lambda m: m[1] + str(v), f.read_text()))
sys.path.insert(0, str(walks))
for f in ("build_cities.py", "build_front.py"):
    runpy.run_path(str(walks / f))
print("version", v)
