#!/usr/bin/env python3
"""Brings a new build of the FMW reading website into this folder.

    python3 fmwtext/update.py PATH_TO_STUDENT_SITE

PATH_TO_STUDENT_SITE is the folder the build script writes: index.html, img/ and the tab icons.
The only changes made to the page are in its <head>: search engines are asked not to list it, and
each tab icon's address gets a version, so browsers fetch a new icon when it changes.
"""
import hashlib, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
HEAD = ('<meta name="robots" content="noindex, nofollow">\n'
        '<meta name="description" content="Reading homework for Foundations of the Modern World: the textbook on the left, the questions on the right.">')

if len(sys.argv) != 2:
    sys.exit(__doc__)
src = Path(sys.argv[1])
page = (src / "index.html").read_text(encoding="utf-8")
page, n = re.subn(r'<meta name="claude:search"[^>]*>', HEAD, page, count=1)
if n != 1:
    sys.exit("The page's <head> has changed. Check where the noindex tag should go, then update this script.")

used = set(re.findall(r'<img src="img/([^"]+)"', page))
missing = sorted(x for x in used if not (src / "img" / x).is_file())
if missing:
    sys.exit(f"Pictures missing from the build: {missing}")
icons = set(re.findall(r'<link rel="[a-z -]*icon"[^>]*href="([^"/:]+)"', page))
lost = sorted(x for x in icons if not (src / x).is_file())
if lost or not icons:
    sys.exit(f"Tab icons missing from the build: {lost or 'all'}")
for x in icons:  # a new icon gets a new address, so browsers do not keep showing the old one
    page = page.replace(f'href="{x}"', f'href="{x}?v={hashlib.sha256((src / x).read_bytes()).hexdigest()[:8]}"')
packs, credits = page.count("<article "), page.count("<b>License:</b>")
if not packs or credits != packs:
    sys.exit(f"{packs} readings but {credits} license notes. Every reading needs its credit.")

(HERE / "index.html").write_text(page, encoding="utf-8")
(HERE / "img").mkdir(exist_ok=True)
for old in (HERE / "img").iterdir():
    if old.name not in used:
        old.unlink()
for name in icons:
    shutil.copyfile(src / name, HERE / name)
for name in used:
    shutil.copyfile(src / "img" / name, HERE / "img" / name)
print(f"{packs} readings, {len(used)} pictures, {len(icons)} icons")
