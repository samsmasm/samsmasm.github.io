#!/usr/bin/env python3
"""Copy the Economics tools into econ/ with the shared portal bar. Originals are never written to.

Run from anywhere after changing an original or a css file:  python3 econ/build.py
Never hand-edit the copied folders: they are deleted and rebuilt.
"""
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ECON = ROOT / "econ"

# folder -> (portal tab it belongs to, files to copy: None means every tracked file that passes wanted())
TOOLS = {
    "ibecon": ("learn", None),
    "ibeconinequality": ("learn", ["index.html"]),
    "printergoesbrrr": ("learn", None),
    "definitions": ("remember", ["economics/index.html"]),
    "birds": ("remember", ["index.html"]),
    "econrevision": ("remember", ["index.html", "practice.html"]),
    "grill": ("practise", None),
    "graphs": ("practise", ["index.html", "favicon.svg"]),
    "samples": ("practise", None),
    "exhibita": ("realworld", None),
    "econia": ("ia", None),
    "econnews": ("realworld", ["index.html", "archives.html"]),   # posts stay live in /econnews
    "realecon": ("realworld", ["index.html", "data.json"]),
    "inflation": ("realworld", ["index.html", "app.js", "style.css", "data/hlpi.json"]),
}
# quiz is rebuilt every week, so nothing is copied: view.html shows /quiz/ under the bar.
TABS = [("home", "Home"), ("learn", "Learn"), ("remember", "Remember"),
        ("practise", "Practise and write"), ("ia", "IA"), ("realworld", "Real world"), ("reading", "Reading")]
TEXT = {".html", ".js", ".css", ".json", ".svg"}
SKIP_DIRS = {"test", "tests", "content_md", "original files", "originals", "today", "data_src", "src"}


def wanted(tool, rel):
    parts = Path(rel).parts
    if any(p in SKIP_DIRS for p in parts[:-1]):
        return False
    if rel.endswith((".md", ".py", ".toml", ".pdf", ".test.js", ".test.mjs")) or parts[-1].startswith((".", "today.")):
        return False
    # Econia's example page images are not used by any page
    return not (tool == "econia" and rel.startswith("example/img/"))


FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700'
         '&family=Fraunces:opsz,wght@9..144,500;9..144,700&display=swap">')

SHOW_CURRENT = ('<script>(function(){var b=document.getElementById("econ-bar"),a=b.querySelector("[aria-current]");'
                'if(a&&a.offsetLeft+a.offsetWidth>b.clientWidth)b.scrollLeft=a.offsetLeft-60})()</script>')


def bar(tool, tab):
    links = "".join('<a href="%s"%s>%s</a>' % ("/econ/econia/" if k == "ia" else "/econ/#" + k,   # IA has one thing in it: go straight there
                    ' aria-current="true"' if k == tab else "", v) for k, v in TABS)
    return ('<div id="econ-bar" class="econ-%s"><a class="econ-brand" href="/econ/"><img src="/geocornsmall.png" alt="">Economics</a>%s'
            '<a class="econ-site" href="/">unisam.nz</a></div>' % (tool, links) + SHOW_CURRENT)


def rewrite(tool, text):
    if tool == "econnews":
        text = text.replace("fetch('posts.json", "fetch('/econnews/posts.json").replace("fetch('posts/'", "fetch('/econnews/posts/'")
        text = text.replace('href="posts/', 'href="/econ/view.html?p=/econnews/posts/')
        text = text.replace('href="style.css', 'href="/econnews/style.css')
    if tool == "definitions":
        text = text.replace('href="/definitions/"', 'href="/econ/#remember"')
    names = "|".join(t for t in TOOLS if t != "econnews")
    text = re.sub(r"https://(?:www\.)?unisam\.nz/(%s)(?=[/\"'`#?])" % names, r"/econ/\1", text)
    text = re.sub(r"""(["'`])/(%s)(?=[/"'`#?])""" % names, r"\1/econ/\2", text)
    text = re.sub(r"""(["'])/econnews/?(["'])""", r"\1/econ/econnews/\2", text)
    text = re.sub(r"""(["'])/quiz/?(["'])""", r"\1/econ/view.html?p=/quiz/\2", text)
    if tool == "econia":   # example PDFs (behind the page's own question) are not copied
        text = text.replace("iframe.src = p.file", "iframe.src = '/econia/example/' + p.file")
    if tool == "graphs":   # the frozen old version stays outside the portal
        text = text.replace('href="../graphsold/"', 'href="/graphsold/"')
    text = re.sub(r"/unisam(?:icon2?|sq)\.(?:png|jpg)", "/geocornsmall.png", text)   # photo icons: use the unicorn
    return text.replace('href="/"', 'href="/econ/"').replace('href="/index.html"', 'href="/econ/"')


def stamp(text):
    def v(m):
        f = ECON / m.group(1)
        return "/econ/%s?v=%s" % (m.group(1), hashlib.md5(f.read_bytes()).hexdigest()[:8])
    return re.sub(r"/econ/((?:themes/)?[a-z]+\.css)(?:\?v=\w+)?", v, text)


def questions():
    """Home page review questions: definitions from the Definition Drill bank, minus those still to be checked."""
    names = {1: "Unit 1: Introduction to economics", 2: "Unit 2: Microeconomics",
             3: "Unit 3: Macroeconomics", 4: "Unit 4: The global economy"}
    units = {}
    for d in json.loads((ROOT / "definitions/data/economics.json").read_text(encoding="utf-8")):
        if d.get("review"):
            continue
        a = " ".join(d["p"])
        topic = units.setdefault(d["unit"], {}).setdefault(d["topic"], [])
        topic.append({"q": d["term"], "a": a[0].upper() + a[1:], "hl": int(bool(d.get("hl")))})
    key = lambda name: [int(x) for x in name.split()[0].split(".")]
    out = [{"unit": names[u], "topics": [{"name": t, "qs": units[u][t]} for t in sorted(units[u], key=key)]} for u in sorted(units)]
    (ECON / "questions.js").write_text("// Generated by build.py. Do not edit.\nwindow.ECON_QUESTIONS = "
                                       + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")


def main():
    for tool, (tab, only) in TOOLS.items():
        files = only or subprocess.check_output(["git", "-c", "core.quotepath=off", "ls-files", "."], cwd=ROOT / tool, text=True).splitlines()
        out = ECON / tool
        shutil.rmtree(out, ignore_errors=True)
        for rel in (f for f in files if wanted(tool, f)):
            src, dst = ROOT / tool / rel, out / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            if src.suffix not in TEXT:
                shutil.copyfile(src, dst)
                continue
            text = src.read_bytes().decode("utf-8")
            if src.suffix not in (".json", ".svg"):
                text = rewrite(tool, text)
            if src.suffix == ".html":
                head = FONTS + '<link rel="stylesheet" href="/econ/bar.css">'
                if (ECON / "themes" / (tool + ".css")).exists():
                    head += '<link rel="stylesheet" href="/econ/themes/%s.css">' % tool
                if not re.search(r"""name=["']robots["'][^>]*noindex""", text):
                    head = '<meta name="robots" content="noindex">' + head
                text, n_head = re.subn(r"</head>", lambda m: head + "</head>", text, count=1)
                text, n_body = re.subn(r"<body[^>]*>", lambda m: m.group(0) + bar(tool, tab), text, count=1)
                if not (n_head and n_body):
                    raise SystemExit("no head or body to add the bar to: %s/%s" % (tool, rel))
            dst.write_bytes(text.encode("utf-8"))
        print(tool, "ok")
    questions()

    for page in ECON.rglob("*.html"):
        old = page.read_bytes().decode("utf-8")
        if stamp(old) != old:
            page.write_bytes(stamp(old).encode("utf-8"))


if __name__ == "__main__":
    main()
