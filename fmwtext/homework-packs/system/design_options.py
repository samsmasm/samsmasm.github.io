#!/usr/bin/env python3
"""Three black and white designs for the student book, shown on one guided pack.

    python3 system/design_options.py          uses WW1-2
Samples only. The book itself is built by build_readings.py.
"""
import json, re, sys
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
import build as b
import build_readings as r

OUT = b.ROOT / "design-options"
ALIGN = WD_ALIGN_PARAGRAPH


def el(tag, **attrs):
    e = OxmlElement("w:" + tag)
    for k, v in attrs.items():
        e.set(qn("w:" + k), str(v))
    return e


def new(font, size, spacing, margins):
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.top_margin, s.right_margin, s.bottom_margin, s.left_margin = (Cm(m) for m in margins)
    s.header_distance = s.footer_distance = Cm(1)
    st = d.styles["Normal"]
    st.font.name, st.font.size, st.font.color.rgb = font, Pt(size), RGBColor(0, 0, 0)
    st.element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:cs"), font)
    st.paragraph_format.space_after, st.paragraph_format.line_spacing = Pt(6), spacing
    return d


def put(where, s="", size=None, bold=None, italic=None, font=None, before=None, after=None, align=None, keep=None, spacing=None):
    """Add a paragraph to a document or cell. A cell's first empty paragraph is used first."""
    first = getattr(where, "paragraphs", None)
    if hasattr(where, "_tc") and len(first) == 1 and not first[0].runs and not first[0].text and not first[0].paragraph_format.space_after:
        par = first[0]
    else:
        par = where.add_paragraph()
    if s:
        add(par, s, size, bold, italic, font)
    f = par.paragraph_format
    if before is not None: f.space_before = Pt(before)
    if after is not None: f.space_after = Pt(after)
    if align is not None: par.alignment = align
    if keep: f.keep_with_next = True
    if spacing: f.line_spacing = spacing
    return par


def add(par, s, size=None, bold=None, italic=None, font=None):
    x = par.add_run(s)
    x.bold, x.italic = bold, italic
    if size: x.font.size = Pt(size)
    if font:
        x.font.name = font
        x._r.get_or_add_rPr().get_or_add_rFonts().set(qn("w:cs"), font)
    return x


def rule(par, side="bottom", size=8, space=4, val="single"):
    ppr = par._p.get_or_add_pPr()
    box = el("pBdr")
    box.append(el(side, val=val, sz=size, space=space, color="000000"))
    ppr.insert_element_before(box, "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:spacing", "w:ind", "w:jc", "w:rPr")


def grid(d, rows, cms, **sides):
    """A table with only the borders asked for: top=(size, style) and so on."""
    t = d.add_table(rows, len(cms))
    b.widths(t, cms)
    box = el("tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        if side in sides:
            size, style = sides[side]
            box.append(el(side, val=style, sz=size, space=0, color="000000"))
    t._tbl.tblPr.append(box)
    for row in t.rows:
        b.no_split(row)
    return t


def pad(t, cm):
    m = el("tblCellMar")
    for side in ("top", "left", "bottom", "right"):
        m.append(el(side, w=int(cm * 567), type="dxa"))
    t._tbl.tblPr.append(m)


def lines(d, n, width, height=0.85, style="single", size=4, indent=0):
    t = grid(d, n, ([indent] if indent else []) + [width])
    for row in t.rows:
        row.height = Cm(height)
        c = row.cells[-1]
        edge = el("tcBorders")
        edge.append(el("bottom", val=style, sz=size, space=0, color="000000"))
        c._tc.get_or_add_tcPr().append(edge)
        c.paragraphs[0].paragraph_format.space_after = Pt(0)
    return t


def no_number(par):
    ppr = getattr(par, "_p", par).get_or_add_pPr()
    ppr.insert_element_before(el("suppressLineNumbers"), "w:pBdr", "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:spacing", "w:ind", "w:jc", "w:rPr", "w:sectPr")


def small_gap(d, pts=4):
    par = d.add_paragraph()
    par.paragraph_format.space_after, par.paragraph_format.line_spacing = Pt(0), Pt(pts)


def fresh(d):
    d.paragraphs[-1].paragraph_format.space_after = Pt(0)
    par = d.add_paragraph()
    par.paragraph_format.page_break_before = True
    par.paragraph_format.space_after, par.paragraph_format.line_spacing = Pt(0), Pt(1)


def split(p):
    """The pack's steps by job."""
    st = r.book_steps(p)
    names = ["first", "read", "task", "write", "back"]
    return {n: {"title": s[1], "min": s[2], "blocks": s[3]} for n, s in zip(names, st)}


def said(step, kind="para", n=0):
    return [x for x in step["blocks"] if x[0] == kind][n][1]


def source(d, p, size, font=None):
    par = put(d, before=12, after=0, spacing=1.1)
    rule(par, "top", 6, 6)
    add(par, f"{r.BOOKS[p['book']]}, section {p['num']}, \"{p['sec_title']}\". {p['url'].split('/')[2]}. "
        "License: CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). Excerpt: pictures and captions are left out, and the wording is not changed.", size, font=font)


def page_no(par, size, font=None):
    r.field(par, "PAGE", "1", size)
    for x in par.runs:
        x.font.color.rgb = RGBColor(0, 0, 0)


# ---------- A: textbook, with a margin for words and times ----------

def textbook(p, items):
    G = "Georgia"
    d = new("Calibri", 12, 1.25, (2.3, 1.8, 1.9, 1.8))
    s = d.sections[0]
    head = s.header.paragraphs[0]
    head.style = d.styles["Normal"]  # the header style has its own centre tab
    head.paragraph_format.tab_stops.add_tab_stop(Cm(17.4), WD_TAB_ALIGNMENT.RIGHT)
    add(head, f"{p['unit']}\t{p['id']}", 10, font=G)
    rule(head, size=4)
    foot = s.footer.paragraphs[0]
    foot.alignment = ALIGN.CENTER
    page_no(foot, 10)
    M, W = 4.1, 13.3
    q = split(p)

    put(d, p["next"], 30, font=G, before=10, after=4, spacing=1)
    par = put(d, p["q"], 16, italic=True, font=G, after=14, spacing=1.15)
    rule(par, size=12, space=10)
    t = grid(d, 2, [M, W])
    side, main = t.rows[0].cells
    put(side, b.say(p, "Words heading"), 12, True, font=G, after=4)
    for term, meaning in p["word_list"]:
        x = put(side, after=7, spacing=1.1)
        add(x, term, 10.5, True)
        add(x, " " + meaning, 10.5)
    put(main, q["first"]["title"], 15, font=G, after=3)
    put(main, said(q["first"]))
    for _ in range(4):
        x = put(main, after=0, spacing=1)
        x.paragraph_format.line_spacing = Pt(27)
        rule(x, size=4, space=1)
        add(x, " ")
    # neighbouring rules merge into one box in Word unless a rule is also drawn between them
    for x in main.paragraphs[-4:]:
        x._p.pPr.find(qn("w:pBdr")).append(el("between", val="single", sz=4, space=1, color="000000"))
    side, main = t.rows[1].cells
    put(side, f"About {q['read']['min']} minutes", 10.5, italic=True, before=24)
    put(main, q["read"]["title"], 15, font=G, before=20, after=3)
    put(main, said(q["read"]))
    put(main, p["look"], italic=True)

    fresh(d)
    k = q["task"]
    t = grid(d, 1, [M, W])
    side, main = t.rows[0].cells
    put(side, f"About {k['min']} minutes", 10.5, italic=True, before=5)
    put(main, k["title"], 20, font=G, after=3, spacing=1)
    put(main, said(k))
    small_gap(d, 6)
    t = grid(d, 1 + len(p["row_list"]), [M] + [W / (len(p["col_list"]) - 1)] * (len(p["col_list"]) - 1), top=(12, "single"), bottom=(12, "single"), insideH=(4, "single"))
    for c, x in zip(t.rows[0].cells, p["col_list"]):
        put(c, x, 11, True, before=3, after=3)
    for row, x in zip(t.rows[1:], p["row_list"]):
        row.height = Cm(9.4 / len(p["row_list"]))
        put(row.cells[0], x, 12, font=G, before=3)
    small_gap(d, 8)
    t = grid(d, 2, [M, W])
    side, main = t.rows[0].cells
    put(side, k["blocks"][0][2][0].upper() + k["blocks"][0][2][1:], 10.5, italic=True, spacing=1.1)
    put(main, p["hint"])
    side, main = t.rows[1].cells
    put(side, f"About {q['write']['min']} minutes", 10.5, italic=True, before=9)
    put(main, p["write"], 13, font=G, before=6, after=2, spacing=1.15)
    put(main, said(q["write"], "small"), 10.5)
    lines(d, 4, W, indent=M)
    small_gap(d, 8)
    t = grid(d, 1, [M, W])
    side, main = t.rows[0].cells
    put(side, f"About {q['back']['min']} minutes", 10.5, italic=True, before=4)
    put(main, q["back"]["title"], 13, font=G, after=2)
    put(main, said(q["back"]) + " " + " / ".join(b.starters(p)), 11, after=0, spacing=1.1)
    lines(d, 2, W, indent=M)

    fresh(d)
    left = dict(p["word_list"])
    title = True
    for kind, v in items:
        if kind == "head":
            put(d, v, 22 if title else 15, font=G, before=0 if title else 4, after=6 if title else 3, keep=True, spacing=1.05)
            title = False
        elif kind == "para":
            t = d.add_table(1, 2)
            b.widths(t, [M, W])
            side, main = t.rows[0].cells
            text = r.plain(v)
            for term in list(left):
                if re.search(r"\b" + re.escape(re.sub("s$", "", term)), text, re.I):
                    x = put(side, after=6, spacing=1.1)
                    add(x, term, 10.5, True)
                    add(x, " " + left.pop(term), 10.5)
            par = put(main, after=7, spacing=1.2)
            r.add_marked(par, v)
            for x in par.runs:
                x.font.size = Pt(11.5)
    source(d, p, 9)
    return d


# ---------- B: exam paper, with numbered questions and numbered lines ----------

def exam(p, items):
    d = new("Arial", 12, 1.25, (1.9, 2, 1.9, 2))
    foot = d.sections[0].footer.paragraphs[0]
    foot.alignment = ALIGN.CENTER
    page_no(foot, 11)
    q = split(p)
    N, W = 1.1, 15.9

    def question(n, title, text, minutes):
        t = grid(d, 1, [N, W])
        num, body = t.rows[0].cells
        put(num, str(n), 13, True, before=4)
        body.paragraphs[0].paragraph_format.tab_stops.add_tab_stop(Cm(W - 0.4), WD_TAB_ALIGNMENT.RIGHT)
        x = put(body, before=4, after=2)
        add(x, title, 13, True)
        add(x, f"\t[{minutes} minutes]", 11)
        for s in text:
            put(body, s, after=4)

    put(d, p["unit"].upper(), 12, True, align=ALIGN.CENTER, after=2)
    put(d, p["next"], 20, True, align=ALIGN.CENTER, after=2, spacing=1)
    par = put(d, f"Homework {p['id']}", align=ALIGN.CENTER, after=10)
    rule(par, size=18, space=8)
    par = put(d, f"Time allowed: about {p['minutes']} minutes", after=2)
    put(d, "Answer every question. The text is on the page facing question 3.", after=12)
    t = grid(d, 1, [17], **{k: (8, "single") for k in ("top", "left", "bottom", "right")})
    pad(t, 0.35)
    c = t.rows[0].cells[0]
    put(c, p["q"], 16, True, align=ALIGN.CENTER, before=4, after=4, spacing=1.15)
    small_gap(d, 14)
    put(d, "Glossary", 13, True, after=4)
    t = grid(d, len(p["word_list"]), [4.2, 12.8], top=(4, "single"), bottom=(4, "single"), insideH=(4, "single"))
    for row, (term, meaning) in zip(t.rows, p["word_list"]):
        put(row.cells[0], term, 12, True, before=3, after=3)
        put(row.cells[1], meaning, before=3, after=3)
    small_gap(d, 14)
    question(1, q["first"]["title"], [said(q["first"])], q["first"]["min"])
    lines(d, 4, W, 0.95, "dotted", 8, N)
    small_gap(d, 14)
    question(2, q["read"]["title"], [said(q["read"]).replace("Turn the page. ", ""), p["look"]], q["read"]["min"])
    put(d, "Turn over", 12, True, align=ALIGN.RIGHT, before=16)

    fresh(d)
    k = q["task"]
    question(3, k["title"], [said(k), p["hint"]], k["min"])
    small_gap(d, 4)
    n = len(p["col_list"]) - 1
    t = grid(d, 1 + len(p["row_list"]), [4] + [13 / n] * n, **{s: (8, "single") for s in ("top", "left", "bottom", "right", "insideH", "insideV")})
    for c, x in zip(t.rows[0].cells, p["col_list"]):
        put(c, x, 11, True, before=4, after=4, align=ALIGN.CENTER)
    for row, x in zip(t.rows[1:], p["row_list"]):
        row.height = Cm(8.4 / len(p["row_list"]))
        put(row.cells[0], x, 11.5, before=4)
    small_gap(d, 12)
    question(4, q["write"]["title"], [p["write"], said(q["write"], "small")], q["write"]["min"])
    lines(d, 4, W, 0.9, "dotted", 8, N)
    small_gap(d, 12)
    question(5, q["back"]["title"], [said(q["back"]) + " " + " / ".join(b.starters(p))], q["back"]["min"])
    lines(d, 2, W, 0.9, "dotted", 8, N)

    # Word numbers only the reading's section; this keeps other programs from numbering the questions too
    for x in d.element.body.iter(qn("w:p")):
        no_number(x)
    s = d.add_section(WD_SECTION.NEW_PAGE)
    s.left_margin = Cm(2.6)
    s._sectPr.insert_element_before(el("lnNumType", countBy=5, distance=280, restart="newSection"), "w:pgNumType", "w:cols", "w:titlePg", "w:docGrid")

    par = put(d, "Text for questions 2 to 5", 13, True, align=ALIGN.CENTER, after=10)
    rule(par, size=18, space=8)
    no_number(par)
    for kind, v in items:
        if kind == "head":
            no_number(put(d, v, 13, True, before=6, after=4, keep=True))
        elif kind == "para":
            par = put(d, after=8, spacing=1.3)
            r.add_marked(par, v)
            for x in par.runs:
                x.font.size = Pt(11.5)
    source(d, p, 9)
    no_number(d.paragraphs[-1])
    return d


# ---------- C: classroom handout, with open boxes and a two-column reading ----------

def handout(p, items):
    d = new("Century Gothic", 11.5, 1.25, (1.6, 1.6, 1.6, 1.6))
    foot = d.sections[0].footer.paragraphs[0]
    foot.style = d.styles["Normal"]
    foot.paragraph_format.tab_stops.add_tab_stop(Cm(17.8), WD_TAB_ALIGNMENT.RIGHT)
    add(foot, f"{p['id']}  {p['next']}\t", 10)
    page_no(foot, 10)
    q = split(p)
    W = 17.8
    thick = {k: (18, "single") for k in ("top", "left", "bottom", "right")}

    def box(height, title, text=(), minutes=None):
        t = grid(d, 1, [W], **thick)
        pad(t, 0.3)
        t.rows[0].height = Cm(height)
        c = t.rows[0].cells[0]
        x = put(c, after=3)
        add(x, title, 13, True)
        if minutes:
            add(x, f"   {minutes} min", 10.5)
        for s in text:
            put(c, s, after=4)
        small_gap(d, 10)
        return c

    put(d, p["q"], 27, True, after=14, spacing=1.05)
    put(d, b.say(p, "Time and purpose"), after=12)
    put(d, b.say(p, "Words heading"), 13, True, after=4)
    half = -(-len(p["word_list"]) // 2)
    t = grid(d, half, [W / 2, W / 2])
    for i, (term, meaning) in enumerate(p["word_list"]):
        x = put(t.rows[i // 2].cells[i % 2], after=8)
        add(x, term, bold=True)
        add(x, ": " + meaning)
    small_gap(d, 10)
    box(7.2, q["first"]["title"], [said(q["first"])], q["first"]["min"])
    x = put(d, after=3, before=4)
    add(x, q["read"]["title"], 13, True)
    add(x, f"   {q['read']['min']} min", 10.5)
    put(d, said(q["read"]))
    put(d, p["look"])

    fresh(d)
    k = q["task"]
    x = put(d, after=3, spacing=1)
    add(x, k["title"], 22, True)
    add(x, f"   {k['min']} min", 10.5)
    put(d, said(k) + " " + p["hint"], after=8)
    n = len(p["col_list"]) - 1
    for name in p["row_list"]:
        t = grid(d, 2, [W / n] * n, insideV=(6, "dashed"), **thick)
        pad(t, 0.2)
        top = t.rows[0].cells[0].merge(t.rows[0].cells[-1])
        put(top, name, 13, True, after=0)
        t.rows[1].height = Cm(8.6 / len(p["row_list"]))
        for c, x in zip(t.rows[1].cells, p["col_list"][1:]):
            put(c, x, 10, after=0)
        small_gap(d, 7)
    x = put(d, before=2, after=2)
    add(x, p["write"], bold=True)
    add(x, f"   {q['write']['min']} min", 10.5)
    put(d, said(q["write"], "small"), after=0)
    lines(d, 4, W, 0.85)
    x = put(d, before=9, after=2)
    add(x, q["back"]["title"], bold=True)
    add(x, f"   {q['back']['min']} min", 10.5)
    put(d, said(q["back"]) + " " + " / ".join(b.starters(p)), 10.5, after=0, spacing=1.1)
    lines(d, 2, W, 0.85)

    fresh(d)
    heads = [v for kind, v in items if kind == "head"]
    par = put(d, heads[0], 22, True, after=10, spacing=1)
    rule(par, size=18, space=6)
    s = d.add_section(WD_SECTION.CONTINUOUS)
    cols = s._sectPr.find(qn("w:cols"))
    if cols is None:
        cols = el("cols")
        s._sectPr.append(cols)
    for k_, v in (("num", 2), ("space", 620), ("sep", 1)):
        cols.set(qn("w:" + k_), str(v))
    for i, (kind, v) in enumerate(items):
        if kind == "head" and i:
            put(d, v, 13, True, before=6, after=4, keep=True, spacing=1.1)
        elif kind == "para":
            r.add_marked(put(d, after=9, spacing=1.35), v)
    source(d, p, 8.5)
    return d


OPTIONS = [("A Textbook", textbook), ("B Exam paper", exam), ("C Classroom handout", handout)]


def main():
    packs, units, wording, rules, index, types = b.load()
    problems = b.check(packs, units, wording, rules, index, types)
    if problems:
        sys.exit("\n".join(problems))
    pages = json.loads((b.HERE / "textbook_pages.json").read_text(encoding="utf-8"))
    p = next(x for x in packs if x["id"] == "WW1-2")
    items, _ = r.passage(p, pages, index)
    OUT.mkdir(exist_ok=True)
    for name, make in OPTIONS:
        d = make(p, items)
        d.core_properties.title, d.core_properties.author = "", ""
        d.save(OUT / f"{name}.docx")
        print("saved", name)


if __name__ == "__main__":
    main()
