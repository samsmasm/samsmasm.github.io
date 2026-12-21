#!/usr/bin/env python3
"""Copy the BM tools into bm/ with the shared portal bar. Originals are never written to.

Run from anywhere after changing an original:  python3 bm/build.py
Never hand-edit the copied folders: they are deleted and rebuilt.
"""
import hashlib
import re, shutil, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BM = ROOT / "bm"

# folder -> (portal tab it belongs to, files to copy: None means every tracked file)
TOOLS = {
    "ibbm": ("learn", None),
    "boss": ("learn", None),
    "stockshock": ("learn", None),
    "definitions": ("remember", ["business/index.html"]),
    "birds": ("remember", None),
    "bmrevision": ("remember", ["index.html"]),
    "slopstudy": ("practise", None),
    "qreview": ("home", ["index.html"]),
    "ratibro": ("ratibro", None),
    "busia": ("ia", None),
    "businews": ("explore", ["index.html"]),   # cases and list stay live in /businews
    "newbiz": ("explore", None),
}
TABS = [("home", "Home"), ("learn", "Learn"), ("remember", "Remember"),
        ("practise", "Practise and write"), ("ratibro", "RatIBro"), ("ia", "IA"), ("explore", "Explore"), ("reading", "Reading")]
TEXT = {".html", ".js", ".css", ".json"}

def wanted(rel):
    parts = Path(rel).parts
    return not (parts[-1] in ("CLAUDE.md", "PLAN.md", "PROJECT.md", ".gitignore")
                or rel.endswith((".py", ".toml")) or parts[0] in ("ab", "test", "tests", "content_md", "originalfiles")
                or rel.endswith(("test.js", ".test.mjs")))

FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700'
         '&family=Fraunces:opsz,wght@9..144,500;9..144,700&display=swap">')

SHOW_CURRENT = ('<script>(function(){var b=document.getElementById("bm-bar"),a=b.querySelector("[aria-current]");'
                'if(a&&a.offsetLeft+a.offsetWidth>b.clientWidth)b.scrollLeft=a.offsetLeft-60})()</script>')

def bar(tool, tab):
    links = "".join('<a href="/bm/#%s"%s>%s</a>' % (k, ' aria-current="true"' if k == tab else "", v) for k, v in TABS)
    return ('<div id="bm-bar" class="bm-%s"><a class="bm-brand" href="/bm/"><img src="/geocornsmall.png" alt="">Business Management</a>%s'
            '<a class="bm-site" href="/">unisam.nz</a></div>' % (tool, links) + SHOW_CURRENT)

def rewrite(tool, text):
    if tool == "busia":   # the finished A/B test must not run from the copy
        text = re.sub(r'[ \t]*<script src="/busia/ab/assign\.js[^"]*"></script>\n?', "", text)
        text = re.sub(r"\n// A/B test[^\n]*\n\(function\(\)\{[^\n]*ab/ab\.js[^\n]*\n?", "\n", text)
    if tool == "businews":
        text = text.replace("fetch('cases.json", "fetch('/businews/cases.json").replace('href="cases/', 'href="/bm/view.html?p=/businews/cases/')
        text = text.replace('href="style.css', 'href="/businews/style.css').replace('href="unit.html', 'href="/bm/view.html?p=/businews/unit.html')
    if tool == "definitions":
        text = text.replace('href="/definitions/"', 'href="/bm/#remember"')
    names = "|".join(t for t in TOOLS if t != "businews")
    text = re.sub(r"""(["'`])/(%s)(?=[/"'`#?])""" % names, r"\1/bm/\2", text)
    text = re.sub(r"""(["'])/businews/?(["'])""", r"\1/bm/businews/\2", text)
    return text.replace('href="/"', 'href="/bm/"')

def stamp(text):
    def v(m):
        f = BM / m.group(1)
        return "/bm/%s?v=%s" % (m.group(1), hashlib.md5(f.read_bytes()).hexdigest()[:8])
    return re.sub(r"/bm/((?:themes/)?[a-z]+\.css)(?:\?v=\w+)?", v, text)

def main():
    for tool, (tab, only) in TOOLS.items():
        files = only or subprocess.check_output(["git", "ls-files", "."], cwd=ROOT / tool, text=True).splitlines()
        out = BM / tool
        shutil.rmtree(out, ignore_errors=True)
        for rel in filter(wanted, files):
            src, dst = ROOT / tool / rel, out / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            if src.suffix not in TEXT:
                shutil.copyfile(src, dst)
                continue
            text = src.read_text(encoding="utf-8")
            if src.suffix != ".json":
                text = rewrite(tool, text)
            if src.suffix == ".html":
                head = FONTS + '<link rel="stylesheet" href="/bm/bar.css">'
                if (BM / "themes" / (tool + ".css")).exists():
                    head += '<link rel="stylesheet" href="/bm/themes/%s.css">' % tool
                if not re.search(r'name=.robots.[^>]*noindex', text):
                    head = '<meta name="robots" content="noindex">' + head
                text = text.replace("</head>", head + "</head>", 1)
                text = re.sub(r"<body[^>]*>", lambda m: m.group(0) + bar(tool, tab), text, count=1)
            dst.write_text(text, encoding="utf-8")
        print(tool, "ok")

    for page in BM.rglob("*.html"):
        old = page.read_text(errors="surrogateescape")
        if stamp(old) != old:
            page.write_text(stamp(old), errors="surrogateescape")

if __name__ == "__main__":
    main()
