#!/usr/bin/env python3
"""Builds the homework packs from "Homework packs master.xlsx".

    python3 build.py            check everything, then build Word files and website
    python3 build.py --check    check only

Needs: pip install openpyxl python-docx segno
Edit the workbook, not the files in output/. Everything in output/ is replaced on each build.
Layout lives in this file: word_pack() for the Word sheets, site.css and site_page() for the website.
"""
import html, io, json, re, sys
from pathlib import Path
import openpyxl, segno
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = ROOT / "output"
MASTER = ROOT / "Homework packs master.xlsx"

# Workbook column heading -> short name used below
COLUMNS = {
    "Pack": "id", "Status": "status", "Unit": "unit", "Set after (2026-27 date)": "set_in",
    "Prepares for": "next", "Big question": "q", "Textbook section": "sec", "What to read": "read",
    "Look for": "look", "Words to know": "vocab", "Task title": "title", "Task instructions": "intro",
    "Table headings": "cols", "Table rows": "rows", "Stuck? hint": "hint", "Writing question": "write",
    "Picture step": "pic", "Care note for students": "care", "Teacher notes": "teacher",
    "Extra note for students": "extra", "Wording changes for this pack only": "own",
    "Counted passage": "passage", "Note-taking type": "style", "Cornell cues": "cues",
}
REQUIRED = ["id", "status", "unit", "next", "q", "sec", "read", "look", "vocab", "title", "intro",
            "cols", "rows", "hint", "write", "passage", "style"]
STATUSES = ["Draft", "Ready", "Hidden"]


# ---------- read the sources ----------

def text(v):
    return "" if v is None else str(v).replace("\r", "").strip()


def pairs(sheet):
    return {text(r[0]): r[1] for r in sheet.iter_rows(min_row=2, values_only=True) if text(r[0])}


def load():
    wb = openpyxl.load_workbook(MASTER, data_only=True)
    ws = wb["Packs"]
    heads = [text(c.value) for c in ws[1]]
    missing = [h for h in COLUMNS if h not in heads]
    if missing:
        sys.exit(f"The Packs tab is missing these columns: {missing}")
    packs = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        rec = {COLUMNS[h]: text(v) for h, v in zip(heads, row) if h in COLUMNS}
        if rec["id"]:
            packs.append(rec)
    units = {text(r[0]): {"start": int(r[1]), "end": int(r[2])}
             for r in wb["Units"].iter_rows(min_row=2, values_only=True) if text(r[0])}
    wording = {k: text(v) for k, v in pairs(wb["Shared wording"]).items()}
    rules = {k: v for k, v in pairs(wb["Rules"]).items()}
    book = json.loads((HERE / "textbook_index.json").read_text(encoding="utf-8"))
    types = {k: text(v) for k, v in pairs(wb["Note types"]).items()}
    return packs, units, wording, rules, book, types


def passage_words(book, sec, spec):
    """'Heading:1-3; Other heading:4-' -> words in those paragraphs. '@2' means the second such heading."""
    total = 0
    for part in filter(None, (s.strip() for s in spec.split(";"))):
        head, span = part.rsplit(":", 1)
        nth = 1
        m = re.search(r"@(\d+)$", head)
        if m:
            nth, head = int(m[1]), head[:m.start()]
        hits = [p for p in book[sec]["parts"] if head.strip().lower() in p["h"].lower()]
        a, b = span.split("-")
        chosen = hits[nth - 1]["p"][int(a) - 1:int(b) if b else None]
        if not chosen:
            raise ValueError(f"no paragraphs at {part!r}")
        total += sum(n for n, _ in chosen)
    return total


def prepare(p, wording, rules, book, types):
    """Add link, minutes and this pack's own wording."""
    p["w"] = dict(wording)
    for line in p["own"].split("\n"):
        if "=" in line:
            k, v = line.split("=", 1)
            p["w"][k.strip()] = v.strip()
    s = book[p["sec"]]
    p["url"], p["sec_title"], p["book"] = s["url"], s["title"], s["book"]
    p["num"] = p["sec"].split()[-1]  # "OS 12.1" is OpenStax 12.1
    p["words"] = passage_words(book, p["sec"], p["passage"])
    p["read_min"] = max(1, round(p["words"] / float(rules["Reading speed (words a minute)"])))
    p["steps_min"] = {k: int(rules[r]) for k, r in {
        "first": "Minutes: first answer", "task": "Minutes: sorting task", "pic": "Minutes: picture step",
        "write": "Minutes: writing question", "back": "Minutes: look back",
        "cues": "Minutes: writing cues"}.items()}
    p["cornell"] = p["style"].startswith("Cornell")
    # Less help as the year goes on: a printed page, then a notebook with the main ideas given, then a notebook alone
    p["cornell_mode"] = "" if not p["cornell"] else "own" if "on your own" in p["style"] else "ideas" if "notebook" in p["style"] else "page"
    skip = {k for k, used in (("pic", p["pic"]), ("cues", p["cornell"])) if not used}
    p["minutes"] = p["read_min"] + sum(v for k, v in p["steps_min"].items() if k not in skip)
    p["col_list"] = [c.strip() for c in p["cols"].split("|")]
    p["row_list"] = [r.strip() for r in p["rows"].split("\n") if r.strip()]
    p["cue_list"] = [c.strip() for c in p["cues"].split("\n")] if p["cues"] else []
    own = p["cue_list"].count("?")
    p["cue_help"] = "all printed" if not own else "none printed" if own == len(p["cue_list"]) else "some printed"
    name = "Cornell notes" if p["cornell"] else p["style"].removeprefix("Guided: ")
    p["note_line"] = f"{name}. {types.get(p['style'], '')}"
    p["word_list"] = [tuple(x.strip() for x in v.split(":", 1)) for v in p["vocab"].split("\n") if v.strip()]


def say(p, key):
    """A line of shared wording with this pack's details filled in."""
    out = p["w"].get(key, "")
    for k, v in {"minutes": p["minutes"], "next class": p["next"], "section": p["num"],
                 "section title": p["sec_title"], "book search": p["w"]["Book search: " + p["book"]], "unit": p["unit"]}.items():
        out = out.replace("{" + k + "}", str(v))
    return out


def starters(p):
    return [s.strip() for s in say(p, "Look back starters").split("|") if s.strip()]


# ---------- check ----------

def check(packs, units, wording, rules, book, types):
    problems, seen = [], set()
    lo, hi = int(rules["Shortest pack (minutes)"]), int(rules["Longest pack (minutes)"])
    dash = re.compile("[\u2014\u2013]")
    for k, v in wording.items():
        if dash.search(v):
            problems.append(f"Shared wording '{k}': contains a long dash")
    for p in packs:
        who = p["id"]
        bad = lambda msg: problems.append(f"{who}: {msg}")
        if who in seen:
            bad("this pack name is used twice")
        seen.add(who)
        if not re.fullmatch(r"[A-Z0-9]+-\d+", who):
            bad("pack name should look like WW1-2")
        empty = [k for k in REQUIRED if not p[k]]
        if empty:
            bad(f"empty: {empty}")
            continue
        if p["status"] not in STATUSES:
            bad(f"status must be one of {STATUSES}")
        if p["unit"] not in units:
            bad(f"unit '{p['unit']}' is not on the Units tab")
        if p["sec"] not in book:
            bad(f"section {p['sec']} is not in textbook_index.json, so there is no link for it")
            continue
        try:
            prepare(p, wording, rules, book, types)
        except Exception as e:
            bad(f"counted passage does not match the textbook ({e})")
            continue
        if p["minutes"] > hi:
            bad(f"takes {p['minutes']} minutes, over the {hi} limit")
        elif p["minutes"] < lo:
            print(f"Note: {who} takes {p['minutes']} minutes, under {lo}. Built anyway.")
        if len(p["col_list"]) < 2 or len(p["row_list"]) < 2:
            bad("the task table needs at least two headings and two rows")
        if p["style"] not in types:
            bad(f"note-taking type '{p['style']}' is not on the Note types tab")
        if p["cornell_mode"] == "page" and len(p["cue_list"]) != len(p["row_list"]):
            bad("a Cornell page needs one cue line for each table row (write ? where students make their own)")
        if any(len(v) != 2 for v in p["word_list"]):
            bad("each word to know needs 'word: meaning'")
        if len(p["word_list"]) > int(rules["Most words to know"]):
            bad("too many words to know")
        unknown = [l.split("=")[0].strip() for l in p["own"].split("\n") if l.strip() and l.split("=")[0].strip() not in wording]
        if unknown:
            bad(f"wording change for unknown line {unknown}")
        # Quoted headings and opening words in the reading instruction must exist on the page
        norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("\u2019", "'")).strip()
        parts = book[p["sec"]]["parts"]
        onpage = [norm(x["h"]) for x in parts] + [norm(t) for x in parts for _, t in x["p"]]
        for quote in re.findall(r'"([^"]+)"', p["read"]):
            if quote.startswith("as high as"):
                continue
            if not any(norm(quote) in t for t in onpage):
                bad(f"reading instruction quotes \"{quote}\", not found as a heading or opening words in {p['sec']}")
        student_text = " ".join(v for k, v in p.items() if k in COLUMNS.values() and k != "teacher").lower()
        for phrase in str(rules["Phrases that let students opt out"]).split("|"):
            if phrase.strip().lower() in student_text:
                bad(f"lets students opt out: '{phrase.strip()}'")
        if any(dash.search(p[k]) for k in COLUMNS.values()):
            bad("contains a long dash")
    return problems


# ---------- one neutral outline, used by both outputs ----------

def steps(p):
    """(purpose, title, minutes, blocks). Purposes: read, do. Blocks: para, link, table, lines, bullets, hint."""
    m = p["steps_min"]
    if p["cornell"]:
        return cornell_steps(p, m)
    out = [("do", say(p, "Step: first answer"), m["first"], [("para", say(p, "First answer")), ("lines", 2)]),
           ("read", say(p, "Step: read"), p["read_min"], [
               ("link", None), ("para", p["read"]), ("label", say(p, "Look for label"), p["look"]),
               ("small", say(p, "If the page has moved"))]),
           ("do", p["title"], m["task"], [("label", say(p, "Note type label"), p["note_line"]), ("para", p["intro"]), ("table", None),
                                          ("label", say(p, "Stuck label"), p["hint"])])]
    if p["pic"]:
        out.append(("do", say(p, "Step: picture"), m["pic"], [("para", p["pic"]), ("lines", 2)]))
    out.append(("do", say(p, "Step: write"), m["write"], [("para", p["write"]), ("small", say(p, "Writing length")), ("lines", 5)]))
    back = [("para", say(p, "Look back"))]
    if starters(p):
        back += [("bullets", starters(p)), ("lines", 2)]
    out.append(("do", say(p, "Step: look back"), m["back"], back))
    return out


def cornell_steps(p, m):
    """Instructions first, then the notes page itself, then the look back."""
    if p["cornell_mode"] != "page":
        return notebook_steps(p, m)
    return [
        ("do", say(p, "Step: first answer"), m["first"], [("para", say(p, "First answer")), ("lines", 2)]),
        ("read", say(p, "Step: read"), p["read_min"], [
            ("link", None), ("para", p["read"]), ("label", say(p, "Look for label"), p["look"]),
            ("small", say(p, "If the page has moved"))]),
        ("do", say(p, "Step: Cornell notes"), m["task"], [
            ("label", say(p, "Note type label"), p["note_line"]), ("para", say(p, "Cornell notes")), ("label", say(p, "Stuck label"), p["hint"])]),
        ("do", say(p, "Step: Cornell cues: " + p["cue_help"]), m["cues"], [("para", say(p, "Cornell cues: " + p["cue_help"]))]),
        ("do", say(p, "Step: Cornell summary"), m["write"], [("para", say(p, "Cornell summary")), ("cornell", None)]),
        ("do", say(p, "Step: Cornell check"), m["back"], [("para", say(p, "Cornell check")), ("lines", 2)]),
    ]


def notebook_steps(p, m):
    """Cornell notes in the student's own notebook, so nothing here needs lines except the first answer."""
    style, hint = ("label", say(p, "Note type label"), p["note_line"]), ("label", say(p, "Stuck label"), p["hint"])
    out = [
        ("do", say(p, "Step: first answer"), m["first"], [("para", say(p, "First answer")), ("lines", 2)]),
        ("read", say(p, "Step: read"), p["read_min"], [
            ("link", None), ("para", p["read"]), ("label", say(p, "Look for label"), p["look"]),
            ("small", say(p, "If the page has moved"))])]
    if p["cornell_mode"] == "own":
        out.append(("do", say(p, "Step: Cornell notebook"), m["task"] + m["cues"] + m["write"], [
            style, ("para", say(p, "Cornell notebook: on your own")), hint]))
    else:
        out += [
            ("do", say(p, "Step: Cornell notebook"), m["task"], [
                style, ("para", say(p, "Cornell notebook: main ideas given")),
                ("para", say(p, "Cornell main ideas label")), ("bullets", p["row_list"]), hint]),
            ("do", say(p, "Step: Cornell notebook cues"), m["cues"], [("para", say(p, "Cornell notebook cues"))]),
            ("do", say(p, "Step: Cornell summary"), m["write"], [("para", say(p, "Cornell notebook summary"))])]
    out.append(("do", say(p, "Step: Cornell check"), m["back"], [("para", say(p, "Cornell notebook check"))]))
    return out


# ---------- Word ----------

FONT = "Verdana"
INK = {"home": "1E5B3A", "read": "5B3A8C", "do": "1B4F9C", "big": "8B1A1A", "grey": "555555"}
FILL = {"home": "E3F1E8", "read": "EEE8F7", "do": "E4EDFA", "care": "FBEDED"}


def shade(cell, fill):
    el = OxmlElement("w:shd")
    for k, v in (("val", "clear"), ("color", "auto"), ("fill", fill)):
        el.set(qn("w:" + k), v)
    cell._tc.get_or_add_tcPr().append(el)


def borders(table, color, inside=True):
    b = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right") + (("insideH", "insideV") if inside else ()):
        e = OxmlElement("w:" + side)
        for k, v in (("val", "single"), ("sz", "6"), ("space", "0"), ("color", color)):
            e.set(qn("w:" + k), v)
        b.append(e)
    table._tbl.tblPr.append(b)


def widths(table, cms):
    table.autofit = False
    for g, w in zip(table._tbl.tblGrid.findall(qn("w:gridCol")), cms):
        g.set(qn("w:w"), str(int(w * 567)))
    for row in table.rows:
        for c, w in zip(row.cells, cms):
            c.width = Cm(w)


def run(par, s, size=None, bold=False, color=None):
    r = par.add_run(s)
    r.bold = bold
    if size:
        r.font.size = Pt(size)
    if color:
        r.font.color.rgb = RGBColor.from_string(color)
    return r


def hyperlink(par, url, label):
    rid = par.part.relate_to(url, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
    h = OxmlElement("w:hyperlink")
    h.set(qn("r:id"), rid)
    r = run(par, label, bold=True, color=INK["read"])
    r.underline = True
    h.append(r._r)
    par._p.append(h)


def new_doc(footer):
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.left_margin = s.right_margin = Cm(1.9)
    s.top_margin, s.bottom_margin, s.footer_distance = Cm(1.4), Cm(1.5), Cm(0.7)
    names = [("Normal", 10, "000000"), ("Title", 15, INK["big"]), ("Heading 1", 14, INK["home"]),
             ("Heading 2", 11.5, INK["do"]), ("List Bullet", 10, "000000")]
    for name, size, color in names:
        st = d.styles[name]
        st.font.name, st.font.size = FONT, Pt(size)
        st.font.color.rgb = RGBColor.from_string(color)
        fonts = st.element.get_or_add_rPr().get_or_add_rFonts()
        for a in list(fonts.attrib):
            if "Theme" in a:
                del fonts.attrib[a]
        for a in ("ascii", "hAnsi", "eastAsia", "cs"):
            fonts.set(qn("w:" + a), FONT)
        st.paragraph_format.space_before, st.paragraph_format.space_after = Pt(0), Pt(4)
        st.paragraph_format.line_spacing = 1.15
    ppr = d.styles["Title"].element.get_or_add_pPr()
    for e in ppr.findall(qn("w:pBdr")):
        ppr.remove(e)
    d.styles["Title"].font.bold = True
    d.styles["Title"].paragraph_format.space_before = Pt(8)
    d.styles["Title"].paragraph_format.space_after = Pt(6)
    d.styles["Heading 2"].paragraph_format.space_before = Pt(9)
    d.styles["Heading 2"].paragraph_format.keep_with_next = True
    run(s.footer.paragraphs[0], footer, 7.5, color=INK["grey"])
    return d


def box(d, fill, width=17.2):
    t = d.add_table(1, 1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    widths(t, [width])
    shade(t.cell(0, 0), fill)
    return t.cell(0, 0)


def writing_lines(d, n):
    t = d.add_table(n, 1)
    widths(t, [17.2])
    b = OxmlElement("w:tblBorders")
    for side in ("bottom", "insideH"):
        e = OxmlElement("w:" + side)
        for k, v in (("val", "single"), ("sz", "4"), ("space", "0"), ("color", "999999")):
            e.set(qn("w:" + k), v)
        b.append(e)
    t._tbl.tblPr.append(b)
    for i, r in enumerate(t.rows, 1):
        r.height = Cm(0.8)
        no_split(r)
        r.cells[0].paragraphs[0].paragraph_format.keep_with_next = i < n


def no_split(row):
    row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))


def word_pack(d, p, rules):
    c = box(d, FILL["home"])
    par = c.paragraphs[0]
    run(par, f"{p['unit']}: homework {p['id']}", 10, True, INK["home"])
    par = c.add_paragraph()
    run(par, say(p, "Time and purpose"), 9)
    if say(p, "Name line"):
        run(c.add_paragraph(), say(p, "Name line"), 9)
    d.add_paragraph(p["q"], style="Title")
    if p["care"]:
        par = box(d, FILL["care"]).paragraphs[0]
        run(par, say(p, "Care label") + " ", 9.5, True, INK["big"])
        run(par, p["care"], 9.5)
    if p["extra"]:
        d.add_paragraph(p["extra"])
    h = d.add_heading(say(p, "Words heading"), 2)
    h.runs[0].font.color.rgb = RGBColor.from_string(INK["read"])
    for term, meaning in p["word_list"]:
        par = d.add_paragraph()
        par.paragraph_format.space_after = Pt(1)
        run(par, term + ": ", 9.5, True)
        run(par, meaning, 9.5)
    for i, (kind, title, mins, blocks) in enumerate(steps(p), 1):
        h = d.add_heading(level=2)
        run(h, f"{i}. {title} ", color=INK[kind])
        r = run(h, f"({mins} min)", 9, color=INK["grey"])
        together = blocks[-1][0] == "lines"  # keep a question on the same page as its writing lines
        for b in blocks:
            if b[0] == "para":
                d.add_paragraph(b[1]).paragraph_format.keep_with_next = together
            elif b[0] == "small":
                par = d.add_paragraph()
                par.paragraph_format.keep_with_next = together
                run(par, b[1], 9, color=INK["grey"])
            elif b[0] == "label":
                par = d.add_paragraph()
                par.paragraph_format.space_before = Pt(3)
                run(par, b[1] + " ", bold=True)
                run(par, b[2])
            elif b[0] == "bullets":
                for s in b[1]:
                    par = d.add_paragraph(s, style="List Bullet")
                    par.paragraph_format.space_after = Pt(1)
                    par.paragraph_format.keep_with_next = together
            elif b[0] == "lines":
                writing_lines(d, b[1])
            elif b[0] == "link":
                t = d.add_table(1, 2)
                widths(t, [13.8, 3.4])
                left, right = t.rows[0].cells
                shade(left, FILL["read"]); shade(right, FILL["read"])
                run(left.paragraphs[0], p["w"]["Book name: " + p["book"]], 9)
                hyperlink(left.add_paragraph(), p["url"], f"{p['num']} {p['sec_title']}")
                run(left.add_paragraph(), say(p, "How to open on paper"), 9)
                buf = io.BytesIO()
                segno.make(p["url"], error="l", micro=False).save(buf, kind="png", scale=6, border=2)
                buf.seek(0)
                right.paragraphs[0].add_run().add_picture(buf, width=Cm(3.0))
                doc_pr = right._tc.findall(".//" + qn("wp:docPr"))[0]
                doc_pr.set("descr", f"QR code that opens textbook section {p['num']}")
                d.add_paragraph().paragraph_format.space_after = Pt(0)
                d.paragraphs[-1].paragraph_format.line_spacing = Pt(5)
            elif b[0] == "cornell":
                cornell_page(d, p, rules)
            elif b[0] == "table":
                n = len(p["col_list"])
                t = d.add_table(1 + len(p["row_list"]), n)
                borders(t, "8FA9CF")
                first = 4.6 if n > 2 else 6.0
                widths(t, [first] + [(17.2 - first) / (n - 1)] * (n - 1))
                for cell, s in zip(t.rows[0].cells, p["col_list"]):
                    shade(cell, FILL["do"])
                    run(cell.paragraphs[0], s, 9, True)
                t.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))
                space = float(rules["Task table height on paper (cm)"]) / len(p["row_list"])
                for row, s in zip(t.rows[1:], p["row_list"]):
                    row.height = Cm(max(1.4, space))
                    run(row.cells[0].paragraphs[0], s, 9.5)
                for row in t.rows:
                    no_split(row)
    par = d.add_paragraph()
    par.paragraph_format.space_before = Pt(8)
    run(par, say(p, "Bring to class"), bold=True, color=INK["home"])


def cornell_page(d, p, rules):
    """Cue column, notes column and summary strip, on a page of their own."""
    title = d.add_paragraph()
    title.paragraph_format.page_break_before = True
    run(title, say(p, "Cornell page title") + " ", 11.5, True, INK["home"])
    run(title, p["q"], 10, True, INK["big"])
    cue_w, note_w = 5.4, 11.8
    t = d.add_table(2 + len(p["row_list"]), 2)
    borders(t, "8FA9CF")
    widths(t, [cue_w, note_w])
    for cell, key in zip(t.rows[0].cells, ("Cornell cue heading", "Cornell notes heading")):
        shade(cell, FILL["do"])
        run(cell.paragraphs[0], say(p, key), 9.5, True)
    space = float(rules["Cornell notes height on paper (cm)"]) / len(p["row_list"])
    for row, name, cue in zip(t.rows[1:-1], p["row_list"], p["cue_list"]):
        row.height = Cm(space)
        left, right = row.cells
        if cue == "?":
            run(left.paragraphs[0], say(p, "Cornell own cue"), 9, color=INK["grey"])
        else:
            run(left.paragraphs[0], cue, 10, True)
        run(right.paragraphs[0], name, 10, True)
        run(right.add_paragraph(), say(p, "Cornell box prompt"), 8.5, color=INK["grey"])
    last = t.rows[-1]
    last.height = Cm(float(rules["Cornell summary height on paper (cm)"]))
    cell = last.cells[0].merge(last.cells[1])
    shade(cell, FILL["home"])
    run(cell.paragraphs[0], say(p, "Cornell summary heading"), 9.5, True)
    for row in t.rows:
        no_split(row)


def safe(s):
    return re.sub(r"\s+", " ", re.sub(r"[^\w ,'-]", " ", s)).strip()


def build_word(packs, rules, wording):
    folder = OUT / "word"
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.docx"):
        old.unlink()
    everything = new_doc(wording["Credit"])
    for i, p in enumerate(packs, 1):
        d = new_doc(wording["Credit"])
        d.core_properties.title, d.core_properties.author = f"{p['id']} {p['next']}", ""
        word_pack(d, p, rules)
        d.save(folder / f"{i:02d} {p['id']} {safe(p['next'])}.docx")
        if i > 1:
            everything.paragraphs[-1].add_run().add_break(WD_BREAK.PAGE)
        word_pack(everything, p, rules)
    everything.core_properties.title, everything.core_properties.author = "All homework packs", ""
    everything.save(OUT / "All packs in one file.docx")


def build_teacher(packs):
    d = new_doc("For teachers only. Not on the student website or the student sheets.")
    d.add_heading("Homework packs: teacher notes", 1)
    d.add_paragraph("Dates are from 2026-27 and only show the order. Minutes are an estimate.")
    d.add_paragraph("On Cornell packs, students can cover the notes column in class and quiz each other from the cues for three minutes.")
    t = d.add_table(1, 5)
    borders(t, "BBBBBB")
    cols = [1.9, 2.0, 6.6, 4.9, 1.8]
    for c, s in zip(t.rows[0].cells, ["Pack", "Set after", "Prepares for", "Reading", "Minutes"]):
        shade(c, FILL["home"])
        run(c.paragraphs[0], s, 9, True)
    t.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))
    for p in packs:
        row = t.add_row()
        no_split(row)
        for c, s in zip(row.cells, [p["id"], p["set_in"], p["next"], f"{p['book']} {p['num']}, {p['words']:,} words", str(p["minutes"])]):
            run(c.paragraphs[0], s, 9)
    widths(t, cols)
    unit = None
    for p in packs:
        if p["unit"] != unit:
            unit = p["unit"]
            d.add_heading(unit, 1).paragraph_format.space_before = Pt(16)
        d.add_heading(f"{p['id']} {p['next']}", 2)
        par = d.add_paragraph()
        run(par, "Note-taking: ", bold=True)
        run(par, p["style"])
        d.add_paragraph(p["teacher"] or "No notes yet.")
        if p["cornell"]:
            par = d.add_paragraph()
            run(par, "For discussion, not on the student sheet: ", bold=True)
            run(par, p["write"])
        if p["care"]:
            par = d.add_paragraph()
            run(par, "Students are told: ", bold=True)
            run(par, p["care"])
    d.core_properties.title, d.core_properties.author = "Teacher notes", ""
    d.save(OUT / "Teacher notes.docx")


# ---------- website (one self-contained page) ----------

def site_pack(p, prev, nxt):
    e = html.escape
    o = [f'<article id="{p["id"].lower()}" data-title="{e(p["next"])}">',
         f'<header class="band top"><a href="#home">All homework</a><p class="unit">{e(p["unit"])}, homework {p["id"]}'
         + (' <span class="tag">Draft</span>' if p["status"] == "Draft" else "") + "</p>",
         f'<p>{e(say(p, "Time and purpose"))}</p></header>',
         f'<div class="band big"><h1>{e(p["q"])}</h1></div><div class="band body">']
    if p["care"]:
        o.append(f'<p class="care"><b>{e(say(p, "Care label"))}</b> {e(p["care"])}</p>')
    if p["extra"]:
        o.append(f'<p>{e(p["extra"])}</p>')
    o.append(f'<p class="bring">{e(say(p, "Website note"))}</p>')
    o.append(f'<section class="read"><h2>{e(say(p, "Words heading"))}</h2><dl>'
             + "".join(f"<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>" for a, b in p["word_list"]) + "</dl></section>")
    for i, (kind, title, mins, blocks) in enumerate(steps(p), 1):
        o.append(f'<section class="{kind}"><h2>{i}. {e(title)} <small>{mins} min</small></h2>')
        for b in blocks:
            if b[0] == "para":
                o.append(f"<p>{e(b[1])}</p>")
            elif b[0] == "small":
                o.append(f'<p class="small">{e(b[1])}</p>')
            elif b[0] == "label":
                o.append(f"<p><b>{e(b[1])}</b> {e(b[2])}</p>")
            elif b[0] == "bullets":
                o.append("<ul>" + "".join(f"<li>{e(s)}</li>" for s in b[1]) + "</ul>")
            elif b[0] == "link":
                o.append(f'<p><a class="open" href="{e(p["url"])}" target="_blank" rel="noopener">Open {e(p["num"])} {e(p["sec_title"])}</a></p><p class="small">{e(p["w"]["Book name: " + p["book"]])}</p>')
            elif b[0] == "cornell":
                rows = "".join(
                    f'<div class="cue">{"<i>" + e(say(p, "Cornell own cue")) + "</i>" if c == "?" else "<b>" + e(c) + "</b>"}</div>'
                    f'<div class="note"><b>{e(n)}</b><i>{e(say(p, "Cornell box prompt"))}</i></div>' for n, c in zip(p["row_list"], p["cue_list"]))
                o.append(f'<div class="cornell"><div class="head">{e(say(p, "Cornell cue heading"))}</div><div class="head">{e(say(p, "Cornell notes heading"))}</div>'
                         f'{rows}<div class="sum"><b>{e(say(p, "Cornell summary heading"))}</b></div></div>')
            elif b[0] == "table":
                o.append('<table class="stack"><thead><tr>' + "".join(f'<th scope="col">{e(c)}</th>' for c in p["col_list"]) + "</tr></thead><tbody>"
                         + "".join(f"<tr><th scope='row'>{e(r)}</th>" + "".join(f'<td data-l="{e(c)}"></td>' for c in p["col_list"][1:]) + "</tr>" for r in p["row_list"])
                         + "</tbody></table>")
        o.append("</section>")
    o.append(f'<p class="bring">{e(say(p, "Bring to class"))}</p><nav class="move" aria-label="Other homework">'
             + (f'<a href="#{prev["id"].lower()}">Previous: {e(prev["next"])}</a>' if prev else "<span></span>")
             + (f'<a href="#{nxt["id"].lower()}">Next: {e(nxt["next"])}</a>' if nxt else "<span></span>") + "</nav></div></article>")
    return "\n".join(o)


def build_site(packs, units, wording):
    e = html.escape
    used = [u for u in units if any(p["unit"] == u for p in packs)]
    lo = min(units[u]["start"] for u in used) // 50 * 50
    hi = -(-max(units[u]["end"] for u in used) // 50) * 50
    pct = lambda y: (y - lo) / (hi - lo) * 100
    slug = lambda u: "unit-" + re.sub(r"[^a-z0-9]+", "-", u.lower()).strip("-")
    bars = "".join(
        f'<a href="#{slug(u)}"><span>{e(u)}</span><i><b style="left:{pct(units[u]["start"]):.1f}%;width:{pct(units[u]["end"]) - pct(units[u]["start"]):.1f}%"></b></i></a>'
        for u in used)
    ticks = "".join(f'<span style="left:{pct(y):.1f}%">{y}</span>' for y in range(lo, hi + 1, 50))
    lists = "".join(
        f'<section id="{slug(u)}"><h2>{e(u)}</h2><ol>' + "".join(
            f'<li><a href="#{p["id"].lower()}"><b>{e(p["q"])}</b><span>{p["id"]}. For class: {e(p["next"])}. About {p["minutes"]} minutes</span></a></li>'
            for p in packs if p["unit"] == u) + "</ol></section>" for u in used)
    arts = "\n".join(site_pack(p, packs[i - 1] if i else None, packs[i + 1] if i + 1 < len(packs) else None)
                     for i, p in enumerate(packs))
    page = (HERE / "site_template.html").read_text(encoding="utf-8")
    for k, v in {"TITLE": e(wording["Site title"]), "INTRO": e(wording["Site introduction"]), "BARS": bars, "TICKS": ticks,
                 "LISTS": lists, "PACKS": arts, "CREDIT": e(wording["Credit"])}.items():
        page = page.replace("[[" + k + "]]", v)
    (OUT / "website").mkdir(parents=True, exist_ok=True)
    (OUT / "website" / "index.html").write_text(page, encoding="utf-8")


# ---------- run ----------

def main():
    packs, units, wording, rules, book, types = load()
    problems = check(packs, units, wording, rules, book, types)
    if problems:
        print(f"{len(problems)} problem(s). Nothing was built.")
        print("\n".join("- " + x for x in problems))
        sys.exit(1)
    shown = [p for p in packs if p["status"] != "Hidden"]
    mins = [p["minutes"] for p in shown]
    print(f"{len(shown)} packs pass every check. {min(mins)} to {max(mins)} minutes each, {len(packs) - len(shown)} hidden.")
    if "--check" in sys.argv:
        return
    OUT.mkdir(exist_ok=True)
    build_word(shown, rules, wording)
    build_teacher(shown)
    build_site(shown, units, wording)
    print(f"Built Word files, teacher notes and website in {OUT}")


if __name__ == "__main__":
    main()
