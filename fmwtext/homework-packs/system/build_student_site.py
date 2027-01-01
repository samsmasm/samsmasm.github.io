#!/usr/bin/env python3
"""Builds the student reading website: textbook passage on the left, questions on the right.

    python3 system/build_student_site.py                    every pack
    python3 system/build_student_site.py --out PATH         write somewhere else, for a test

Only reads the master workbook, textbook_pages.json, build.py and build_readings.py. Layout is in
student_site_template.html, our own headings, pauses, people and dates in site_guides.json, and the
maps in maps/ (drawn by make_maps.py). Teacher notes are never read into the page. Output: student-site/index.html
"""
import base64, html, json, math, re, sys
from PIL import Image
import build as b
import build_readings as r

FIGURES = json.loads((b.HERE / "figures.json").read_text(encoding="utf-8"))
GUIDES = json.loads((b.HERE / "site_guides.json").read_text(encoding="utf-8"))  # our own headings, pauses, map, people, dates
PICTURES = {}  # file name on the site -> original
OUT = b.ROOT / "student-site"
e = html.escape

# The short source line above each reading. The full credit stays below it.
FROM = {
    "OpenStax": "<i>World History, Volume 2: from 1400</i>, a college textbook from OpenStax",
    "LibreTexts": "<i>Modern World History: New Perspectives</i>, a college textbook on LibreTexts",
}

# Lines that differ from the paper packs, because the text is already on the page
SITE = {
    "read": "Read the text on the left. The paragraphs are numbered, so write the number next to anything you want to find again. You do not need to understand every word.",
    "read_table": "First, copy the table below into your notebook. Then read the text on the left. Each green band tells you when to stop and fill in part of the table. You do not need to understand every word.",
    "read_cornell": "First, set up your Cornell page as described below. Then read the text on the left. Each green band tells you when to stop and write. You do not need to understand every word.",
    "title_table": "Read, and fill in your table",
    "title_cornell": "Read, and take Cornell notes",
    "map_credit": "Borders from Historical Basemaps by A. Ourednik (GPL-3.0). Simplified.",
    "notebook": "Write everything in your notebook.",
    "table": "Copy this table into your notebook. Leave plenty of space in each box.",
    "cornell": "Set up a page like this in your notebook. Leave plenty of space in each box.",
    "bring": "Bring your notebook to class. We will use it.",
}


def marked(line):
    """Textbook Markdown emphasis to HTML."""
    s = e(line, quote=False)
    s = re.sub(r"\*\*\*(.+?)\*\*\*", r"<b><i>\1</i></b>", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"\*(.+?)\*", r"<i>\1</i>", s)


def split_long(line, longest=110, piece=80):
    """Marks sentence starts (with a null character) that cut a long paragraph into pieces of about equal length."""
    total = len(line.split())
    if total <= longest:
        return line
    # Not after initials or titles, and not inside bold or italic text
    ends = [m.end() for m in re.finditer(r'(?<![A-Z])(?<!\bMr)(?<!\bDr)(?<!\bSt)(?<!\bMrs)[.!?][”"’)]?\s+(?=[“"‘(]?[A-Z])', line) if line[:m.end()].count("*") % 2 == 0]
    want, cuts = math.ceil(total / piece), set()
    for k in range(1, want):
        near = min(ends, key=lambda i: abs(len(line[:i].split()) - total * k / want), default=None)
        if near and 25 <= len(line[:near].split()) <= total - 25:
            cuts.add(near)
    for i in sorted(cuts, reverse=True):
        line = line[:i] + "\0" + line[i:]
    return line


def picture(f):
    """Color version, small enough for the web. Clicking it opens it larger. Captions are kept whole: they hold the credit."""
    name = f["figure"] + ".jpg"
    PICTURES[name] = b.ROOT / f["color_file"]
    w, h = Image.open(PICTURES[name]).size
    alt = e(f["alt"].replace("Details in text.", "").strip())
    link = f' <a href="{e(f["license_url"])}" target="_blank" rel="noopener">License</a>' if f["license_url"] else ""
    return (f'<figure><button class="zoom" aria-label="Enlarge Figure {e(f["figure"])}"><img src="img/{name}" width="{w}" height="{h}" loading="lazy" alt="{alt}"></button>'
            f'<figcaption>{marked(f["caption"])}{link}</figcaption></figure>')


def reading(p, pages, index):
    items, expected = r.passage(p, pages, index)
    o, n, words, waiting = [], 0, 0, {w: m for w, m in p["word_list"]}
    guide = GUIDES.get(p["id"], {})
    parts = {x["before"]: x["heading"] for x in guide.get("parts", [])}
    pauses = {x["after"]: x["text"] for x in guide.get("pauses", [])}
    auto = guide.get("breaks") == "auto"
    breaks = [] if auto else list(guide.get("breaks", []))
    figs = {}
    for f in FIGURES.get(p["id"], []):
        figs.setdefault(f["place"], []).append(picture(f))
    o += figs.pop(0, [])
    for kind, v in items:
        if n + 1 in parts and kind in ("head", "para"):  # our heading goes above the textbook's own
            o.append(f'<h3 class="ours">{e(parts.pop(n + 1))}</h3>')
        if kind == "head":
            if not n and r.plain(v).lower() == p["sec_title"].lower():
                continue  # already the title above
            o.append(f"<h3>{e(r.plain(v))}</h3>")
        elif kind == "gap":
            o.append('<p class="gap">Part of the textbook section is left out here.</p>')
        elif kind == "caption":
            o.append(f'<p class="cap">{e(r.plain(v))}</p>')
        elif kind == "table":
            rows = ["".join(f"<{t}>{marked(c)}</{t}>" for c in row) for row, t in zip(v, ["th"] + ["td"] * len(v))]
            o.append('<div class="scroll"><table class="data">' + "".join(f"<tr>{x}</tr>" for x in rows) + "</table></div>")
        else:
            n += 1
            words += len(v.split())
            s = split_long(v) if auto else v
            for x in list(breaks):  # same words, new line: long paragraphs in smaller pieces
                if x in s:
                    s = s.replace(x, "\0" + x, 1)
                    breaks.remove(x)
            s = marked(s).replace("\0", '</span><span class="bit">')
            s = f'<span class="bit">{s}</span>'
            for w in list(waiting):  # the first use of each key word opens its meaning
                s, hit = re.subn(rf"(?<![\w<])({re.escape(w)}(?:e?s)?)(?![\w>])",
                                 lambda m: f'<button class="word" data-m="{e(w + ": " + waiting[w])}">{m[1]}</button>', s, count=1, flags=re.I)
                if hit:
                    del waiting[w]
            o.append(f'<p class="para" id="{p["id"].lower()}-p{n}"><span class="n" aria-label="Paragraph {n}">{n}</span>{s}</p>')
            o += figs.pop(n - (p["id"] == "IND-3"), [])  # there the data table's title line is not counted
            if n in pauses:
                o.append(f'<p class="pause"><b>Stop and write</b> {e(pauses.pop(n))}</p>')
    o += figs.pop("end", [])
    if parts or pauses or breaks:
        sys.exit(f"{p['id']}: guide entries with no place in the text: {parts} {pauses} {breaks}")
    if set(figs) - {"step"}:
        sys.exit(f"{p['id']}: pictures with no place in the text: {list(figs)}")
    if words - (7 if p["id"] == "IND-3" else 0) != expected:
        sys.exit(f"{p['id']}: {words} words on the page, {expected} expected")
    return "\n".join(o)


def table(p):
    """One box per row, like the notes page of the printed book."""
    cols = "".join(f"<span>{e(c)}</span>" for c in p["col_list"][1:])
    return (f'<p class="copy">{SITE["table"]}</p>' + "".join(f'<div class="box"><b>{e(x)}</b><div>{cols}</div></div>' for x in p["row_list"]))


def cornell(p):
    say = lambda k: e(b.say(p, k))
    rows = "".join(f'<tr><td>{"<small>" + say("Cornell own cue") + "</small>" if c == "?" else e(c)}</td><th scope="row">{e(n)}<small>{say("Cornell box prompt")}</small></th></tr>'
                   for n, c in zip(p["row_list"], p["cue_list"]))
    return (f'<p class="copy">{SITE["cornell"]}</p><table class="cornell"><thead><tr><th scope="col">{say("Cornell cue heading")}</th><th scope="col">{say("Cornell notes heading")}</th></tr></thead>'
            f'<tbody>{rows}<tr class="sum"><td colspan="2">{say("Cornell summary heading")}</td></tr></tbody></table>')


def questions(p):
    """One step open at a time. With a guide, reading and note-taking are one step, because the pauses ask for notes."""
    guide, todo = GUIDES.get(p["id"], {}), []
    style = "cornell" if p["cornell"] else "table"
    read_title = guide.get("read_title") or SITE["title_" + style]
    for i, (kind, title, mins, blocks) in enumerate(b.steps(p), 1):
        o = []
        if kind == "read":
            look = next(x for x in blocks if x[0] == "label")
            o.append(f"<p>{e(SITE['read_' + style] if guide else SITE['read'])}</p><p><b>{e(look[1])}</b> {e(look[2])}</p>")
        else:
            writing = any(x[0] == "lines" for x in blocks)  # green, like the pauses: this is where they write
            for x in blocks:
                if x[0] in ("para", "small"):
                    pic = bool(p["pic"]) and x[1] == p["pic"]
                    green = ' class="write"' if writing and x is blocks[0] else ""
                    o.append(f"<p{green}>{e(p['w'].get('Book: picture step') or x[1]) if pic else e(x[1])}</p>")
                    if pic:
                        o += [picture(f) for f in FIGURES.get(p["id"], []) if f["place"] == "step"]
                elif x[0] == "label":
                    o.append(f"<p><b>{e(x[1])}</b> {e(x[2])}</p>")
                elif x[0] == "bullets":
                    o.append("<ul>" + "".join(f"<li>{e(s)}</li>" for s in x[1]) + "</ul>")
                elif x[0] == "table":
                    o.append(table(p))
            if p["cornell_mode"] == "page" and i == 3:  # show the page layout where note-taking starts
                o.append(cornell(p))
        if guide and i == 3:
            todo[-1][1] += mins
            todo[-1][2] += o
        else:
            todo.append([read_title if guide and kind == "read" else title, mins, o])
    out = []
    for i, (title, mins, o) in enumerate(todo, 1):
        after = "" if i < len(todo) else f'<p class="bring">{SITE["bring"]}</p>'
        out.append(f'<details name="{p["id"].lower()}-steps"{" open" if i == 1 else ""}><summary><h3><span>{i}</span>{e(title)}</h3><small>{mins} min</small></summary><div>{"".join(o)}{after}</div></details>')
    return '<div class="steps"><button class="all">Open all</button></div>\n' + "\n".join(out)


def helps(p):
    """The strip above the reading: key words, map, people, dates."""
    g = GUIDES.get(p["id"], {})
    rows = lambda xs: "<dl>" + "".join(f"<div><dt>{e(a)}</dt><dd>{e(c)}</dd></div>" for a, c in xs) + "</dl>"
    tabs = [("words", "Words", rows(p["word_list"]))]
    if "map" in g:
        m = g["map"]
        tabs.append(("map", "Map", f'{(b.HERE / "maps" / m["file"]).read_text(encoding="utf-8").replace("<svg ", '<svg preserveAspectRatio="xMinYMin" ', 1)}<p>{e(m["caption"])}</p><small>{e(SITE["map_credit"])}</small>'))
    if "people" in g:
        tabs.append(("people", "People", rows(g["people"])))
    if "timeline" in g:
        tabs.append(("dates", "Dates", '<ol class="dates">' + "".join(f"<li><b>{e(a)}</b><span>{e(c)}</span></li>" for a, c in g["timeline"]) + "</ol>"))
    i = p["id"].lower()
    return ('<div class="helps"><div class="tabs">' + "".join(f'<button aria-expanded="false" aria-controls="{i}-{k}">{t}</button>' for k, t, _ in tabs) + "</div>"
            + "".join(f'<div class="help {k}" id="{i}-{k}" role="group" aria-label="{t}" hidden><div>{h}</div></div>' for k, t, h in tabs) + "</div>")


def pack(p, pages, index):
    key = ('<p class="key"><span><b class="k1">Yellow words</b> open a meaning.</span> <span><b class="k2">Blue</b> is extra help. It is not from the textbook.</span> <span><b class="k3">Green</b> means stop and write.</span></p>'
           if p["id"] in GUIDES else "")
    note = p["w"].get("Book: care note") or p["care"]
    care = f'<p class="care"><b>{e(b.say(p, "Care label"))}</b> {e(note)}</p>' if note else ""
    extra = f"<p>{e(p['extra'])}</p>" if p["extra"] else ""
    return f'''<article id="{p["id"].lower()}" data-title="{e(p["next"])}" hidden>
<div class="pane text" tabindex="0" role="region" aria-label="Textbook reading">{helps(p)}<div class="in">
<h2>{e(p["sec_title"])}</h2><p class="from">This is an excerpt from {FROM[p["book"]]}.</p>{key}{care}
{reading(p, pages, index)}
<footer><p><b>Source:</b> {e(r.BOOKS[p["book"]])}, section {e(p["num"])}, <a href="{e(p["url"])}" target="_blank" rel="noopener">"{e(p["sec_title"])}"</a>.{" " + e(r.FREE) + "." if p["book"] == "OpenStax" else ""}</p>
<p><b>License:</b> <a href="{r.CC}" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. This is an excerpt, shared under the same license. The wording is unchanged. Paragraph numbers, key word meanings and everything in blue or green are added, and long paragraphs are broken into smaller pieces. Each picture has its own credit. Any picture the text mentions that is not here is on the textbook's own page.</p></footer>
</div></div>
<div class="bar" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Move the divider between text and questions" aria-valuemin="30" aria-valuemax="70" aria-valuenow="55"></div>
<div class="pane ask" tabindex="0" role="region" aria-label="Questions"><div class="in">
<p class="unit">{e(p["unit"])}</p><p class="topic">{e(p["next"])}</p><p class="code">Homework {p["id"]}</p>
<h2>{e(p["q"])}</h2>
<p class="lead">About {p["minutes"]} minutes. {SITE["notebook"]}</p>{extra}
{questions(p)}
</div></div></article>'''


def main():
    packs, units, wording, rules, index, types = b.load()
    problems = b.check(packs, units, wording, rules, index, types)
    if problems:
        sys.exit("\n".join(problems))
    packs = [p for p in packs if p["status"] != "Hidden"]
    pages = json.loads((b.HERE / "textbook_pages.json").read_text(encoding="utf-8"))
    used = [u for u in units if any(p["unit"] == u for p in packs)]
    lists = []
    for u in used:
        rows = []
        for p in (p for p in packs if p["unit"] == u):
            body = f'<span class="id">{p["id"]}</span><span class="t">{e(p["next"])}</span><i></i><span class="m">{p["minutes"]} min</span>'
            rows.append(f'<li><a href="#{p["id"].lower()}">{body}</a></li>')
        lists.append(f'<section><h2>{e(u)}</h2><ol>{"".join(rows)}</ol></section>')
    font = lambda f: base64.b64encode((b.HERE / "fonts" / f"{f}.woff2").read_bytes()).decode()
    icon = (b.HERE / "icons" / "favicon.svg").read_text(encoding="utf-8")
    icon = re.sub(r'<metadata>.*?</metadata>| xmlns:c2pa="[^"]*"', "", icon, flags=re.S)  # the drawing only
    fill = {"LISTS": "\n".join(lists), "ICON": base64.b64encode(icon.encode()).decode(),
            "PACKS": "\n".join(pack(p, pages, index) for p in packs),
            "A400": font("texgyreadventor-regular"), "A700": font("texgyreadventor-bold"), "AITAL": font("texgyreadventor-italic"),
            "D400": font("opendyslexic-latin-400-normal"), "D700": font("opendyslexic-latin-700-normal")}
    page = (b.HERE / "student_site_template.html").read_text(encoding="utf-8")
    page = re.sub(r"\[\[([A-Z0-9]+)\]\]", lambda m: fill[m[1]], page)
    OUT.mkdir(exist_ok=True)
    target = OUT / "index.html" if "--out" not in sys.argv else b.Path(sys.argv[sys.argv.index("--out") + 1])
    target.write_text(page, encoding="utf-8")
    for icon in (b.HERE / "icons").iterdir():  # browser tab and home screen icons
        (target.parent / icon.name).write_bytes(icon.read_bytes())
    img = target.parent / "img"
    img.mkdir(exist_ok=True)
    for name, src in PICTURES.items():
        im = Image.open(src).convert("RGB")
        im.thumbnail((1400, 1400))
        im.save(img / name, quality=84)
    for old in img.glob("*.jpg"):
        if old.name not in PICTURES:
            old.unlink()
    print(f"{len(PICTURES)} pictures. {len(packs)} packs. Wrote {target}")


if __name__ == "__main__":
    main()
