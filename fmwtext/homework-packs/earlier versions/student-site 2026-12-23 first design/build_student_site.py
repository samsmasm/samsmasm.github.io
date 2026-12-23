#!/usr/bin/env python3
"""Builds the student reading website: textbook passage on the left, questions on the right.

    python3 system/build_student_site.py            packs listed in OPEN can be opened, the rest are listed only
    python3 system/build_student_site.py --all      every pack can be opened

Only reads the master workbook, textbook_pages.json, build.py and build_readings.py. Layout is in
student_site_template.html. Teacher notes are never read into the page. Output: student-site/index.html
"""
import base64, html, json, re, sys
import build as b
import build_readings as r

OPEN = ["WW1-2"]
OUT = b.ROOT / "student-site"
e = html.escape

# Lines that differ from the paper packs, because the text is already on the page
SITE = {
    "read": "Read the text on the left. The paragraphs are numbered, so write the number next to anything you want to find again. You do not need to understand every word.",
    "notebook": "Write everything in your notebook.",
    "table": "Copy this table into your notebook. Leave plenty of space in each box.",
    "cornell": "Set up a page like this in your notebook. Leave plenty of space in each box.",
    "bring": "Bring your notebook to class. We will use it.",
    "picture": "The picture is on the textbook's own page.",
}


def marked(line):
    """Textbook Markdown emphasis to HTML."""
    s = e(line, quote=False)
    s = re.sub(r"\*\*\*(.+?)\*\*\*", r"<b><i>\1</i></b>", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"\*(.+?)\*", r"<i>\1</i>", s)


def reading(p, pages, index):
    items, expected = r.passage(p, pages, index)
    o, n, words, waiting = [], 0, 0, {w: m for w, m in p["word_list"]}
    for kind, v in items:
        if kind == "head":
            if not o and r.plain(v).lower() == p["sec_title"].lower():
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
            s = marked(v)
            for w in list(waiting):  # the first use of each key word opens its meaning
                s, hit = re.subn(rf"(?<![\w<])({re.escape(w)}(?:e?s)?)(?![\w>])",
                                 lambda m: f'<button class="word" data-m="{e(w + ": " + waiting[w])}">{m[1]}</button>', s, count=1, flags=re.I)
                if hit:
                    del waiting[w]
            o.append(f'<p class="para" id="{p["id"].lower()}-p{n}"><span class="n" aria-label="Paragraph {n}">{n}</span>{s}</p>')
    if words - (7 if p["id"] == "IND-3" else 0) != expected:
        sys.exit(f"{p['id']}: {words} words on the page, {expected} expected")
    return "\n".join(o)


def table(p):
    return (f'<p class="copy">{SITE["table"]}</p><table class="model"><thead><tr>' + "".join(f'<th scope="col">{e(c)}</th>' for c in p["col_list"])
            + "</tr></thead><tbody>" + "".join(f'<tr><th scope="row">{e(x)}</th>' + "<td></td>" * (len(p["col_list"]) - 1) + "</tr>" for x in p["row_list"])
            + "</tbody></table>")


def cornell(p):
    say = lambda k: e(b.say(p, k))
    rows = "".join(f'<tr><td>{"<small>" + say("Cornell own cue") + "</small>" if c == "?" else e(c)}</td><th scope="row">{e(n)}<small>{say("Cornell box prompt")}</small></th></tr>'
                   for n, c in zip(p["row_list"], p["cue_list"]))
    return (f'<p class="copy">{SITE["cornell"]}</p><table class="model cornell"><thead><tr><th scope="col">{say("Cornell cue heading")}</th><th scope="col">{say("Cornell notes heading")}</th></tr></thead>'
            f'<tbody>{rows}<tr class="sum"><td colspan="2">{say("Cornell summary heading")}</td></tr></tbody></table>')


def questions(p):
    o = []
    for i, (kind, title, mins, blocks) in enumerate(b.steps(p), 1):
        o.append(f'<section class="{kind}"><h3><span>{i}</span>{e(title)} <small>{mins} min</small></h3>')
        if kind == "read":
            look = next(x for x in blocks if x[0] == "label")
            o.append(f"<p>{SITE['read']}</p><p><b>{e(look[1])}</b> {e(look[2])}</p>")
        else:
            for x in blocks:
                if x[0] in ("para", "small"):
                    o.append(f"<p>{e(x[1])}</p>")
                    if x[1] == p["pic"]:
                        o.append(f'<p><a href="{e(p["url"])}" target="_blank" rel="noopener">{SITE["picture"]}</a></p>')
                elif x[0] == "label":
                    o.append(f"<p><b>{e(x[1])}</b> {e(x[2])}</p>")
                elif x[0] == "bullets":
                    o.append("<ul>" + "".join(f"<li>{e(s)}</li>" for s in x[1]) + "</ul>")
                elif x[0] == "table":
                    o.append(table(p))
            if p["cornell"] and i == 3:  # show the page layout where note-taking starts
                o.append(cornell(p))
        o.append("</section>")
    return "\n".join(o)


def pack(p, pages, index):
    words = "".join(f"<div><dt>{e(w)}</dt><dd>{e(m)}</dd></div>" for w, m in p["word_list"])
    care = f'<p class="care"><b>{e(b.say(p, "Care label"))}</b> {e(p["care"])}</p>' if p["care"] else ""
    extra = f"<p>{e(p['extra'])}</p>" if p["extra"] else ""
    return f'''<article id="{p["id"].lower()}" data-title="{e(p["next"])}" hidden>
<div class="pane text" tabindex="0" role="region" aria-label="Textbook reading"><div class="in">
<h2>{e(p["sec_title"])}</h2><p class="from">{e(b.say(p, "Book name: " + p["book"]))}, section {e(p["num"])}</p>{care}
{reading(p, pages, index)}
<footer><p><b>Source:</b> {e(r.BOOKS[p["book"]])}, section {e(p["num"])}, <a href="{e(p["url"])}" target="_blank" rel="noopener">"{e(p["sec_title"])}"</a>.{" " + e(r.FREE) + "." if p["book"] == "OpenStax" else ""}</p>
<p><b>License:</b> <a href="{r.CC}" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. This is an excerpt, shared under the same license. The wording is unchanged. Pictures are left out, and paragraph numbers and key word meanings are added.</p></footer>
</div></div>
<div class="bar" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Move the divider between text and questions" aria-valuemin="30" aria-valuemax="70" aria-valuenow="55"></div>
<div class="pane ask" tabindex="0" role="region" aria-label="Questions"><div class="in">
<h2 class="big">{e(p["q"])}</h2>
<p class="lead">About {p["minutes"]} minutes. {SITE["notebook"]}</p>{extra}
<section class="vocab"><h3>{e(b.say(p, "Words heading"))}</h3><dl>{words}</dl></section>
{questions(p)}
<p class="bring">{SITE["bring"]}</p>
</div></div></article>'''


def main():
    packs, units, wording, rules, index, types = b.load()
    problems = b.check(packs, units, wording, rules, index, types)
    if problems:
        sys.exit("\n".join(problems))
    packs = [p for p in packs if p["status"] != "Hidden"]
    ready = {p["id"] for p in packs} if "--all" in sys.argv else set(OPEN)
    pages = json.loads((b.HERE / "textbook_pages.json").read_text(encoding="utf-8"))
    used = [u for u in units if any(p["unit"] == u for p in packs)]
    lo, hi = 1750, 2020
    slug = lambda u: "unit-" + re.sub(r"[^a-z0-9]+", "-", u.lower()).strip("-")
    pct = lambda y: (y - lo) / (hi - lo) * 100
    bars, lists = [], []
    for u in used:
        a, z = units[u]["start"], units[u]["end"]
        side = f"left:{pct(a):.2f}%;color:#173f29;font-weight:700" if z - a > 60 else f"right:{100 - pct(a):.2f}%" if pct(z) > 55 else f"left:{pct(z):.2f}%"
        bars.append(f'<a href="#{slug(u)}"><i style="left:{pct(a):.2f}%;width:{pct(z) - pct(a):.2f}%"></i><span style="{side}">{e(u)}</span></a>')
        rows = []
        for p in (p for p in packs if p["unit"] == u):
            body = f'<b>{e(p["next"])}</b><span>{e(p["q"])}</span><small>{p["id"]}, about {p["minutes"]} minutes</small>'
            rows.append(f'<li><a href="#{p["id"].lower()}">{body}</a></li>' if p["id"] in ready else f'<li class="soon">{body}</li>')
        lists.append(f'<section id="{slug(u)}"><h2>{e(u)}<small>{a} to {z}</small></h2><ol>{"".join(rows)}</ol></section>')
    ticks = "".join(f'<span style="left:{pct(y):.2f}%">{y}</span>' for y in range(1750, 2001, 50))
    note = "" if len(ready) == len(packs) else '<p class="note">Sample: only "' + '", "'.join(e(p["next"]) for p in packs if p["id"] in ready) + '" opens so far.</p>'
    font = lambda f: base64.b64encode((b.HERE / "fonts" / f"{f}-normal.woff2").read_bytes()).decode()
    fill = {"BARS": "".join(bars), "TICKS": ticks, "LISTS": "\n".join(lists), "NOTE": note,
            "PACKS": "\n".join(pack(p, pages, index) for p in packs if p["id"] in ready),
            "A400": font("atkinson-hyperlegible-latin-400"), "A700": font("atkinson-hyperlegible-latin-700"),
            "D400": font("opendyslexic-latin-400"), "D700": font("opendyslexic-latin-700")}
    page = (b.HERE / "student_site_template.html").read_text(encoding="utf-8")
    page = re.sub(r"\[\[([A-Z0-9]+)\]\]", lambda m: fill[m[1]], page)
    OUT.mkdir(exist_ok=True)
    target = OUT / "index.html" if "--out" not in sys.argv else b.Path(sys.argv[sys.argv.index("--out") + 1])
    target.write_text(page, encoding="utf-8")
    print(f"{len(ready)} of {len(packs)} packs open. Wrote {target}")


if __name__ == "__main__":
    main()
