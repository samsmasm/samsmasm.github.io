#!/usr/bin/env python3
"""Builds the printed student book, as Word and PDF, from the master workbook.

    python3 system/build_book.py

Every size, height and font comes from the "Book design" tab. Change them there, not here.
Each pack starts on a new page: start page, notes page (unless notes go in the notebook), the reading, then the written answer.
Paper costs money, so no page is left empty. Each pack is tried at five settings, from roomy to tight, and then again with
the written answer under the notes. It gets the roomiest one that uses the fewest pages. The tight limits are on the
"Book design" tab.
Pictures come from figures.json and the figures folder. A step that asks for writing must get enough lines, or the build stops.
Needs LibreOffice for the PDF, the contents page numbers and the page check. If it has no Century Gothic,
map that name to URW Gothic, which has the same letter widths.
"""
import io, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import openpyxl, segno
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH as ALIGN, WD_LINE_SPACING, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml.ns import qn
from docx.shared import Cm, Pt
import build as b
import build_readings as r
from design_options import add, el, fresh, grid, new, pad, page_no, put, rule, small_gap

BOOK = b.ROOT / "Student homework book.docx"
WIDE = 21.0
FIGURES = b.HERE / "figures"
SHORT = json.loads((b.HERE / "short_links.json").read_text(encoding="utf-8"))  # LibreTexts page numbers, for simpler QR codes
STEPS = 4
COUNT = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}


def lines_needed(ask):
    """Two lines for each sentence asked for, and never fewer than three."""
    found = [COUNT[w] for m in re.finditer(r"((?:\w+ or )?\w+) sentences?\b", ask.lower()) for w in m[1].split() if w in COUNT]
    return max(3, 2 * max(found, default=0))


def settings():
    ws = openpyxl.load_workbook(b.MASTER, data_only=True)["Book design"]
    return {x[0]: x[1] for x in ws.iter_rows(min_row=2, values_only=True) if x[0]}


def tightened(s, level):
    """The settings at one step between roomy (0) and the tightest allowed (STEPS)."""
    k, out = level % (STEPS + 1) / STEPS, dict(s)
    out["answer with notes"] = level > STEPS
    if level > STEPS:
        out["Line height in notes boxes (cm)"] = s["Line height in notes boxes (cm)"] - 0.05
    for name, limit in (("Reading line spacing", "Tightest reading line spacing"), ("Tallest picture (cm)", "Smallest picture height (cm)"),
                        ("Writing line height (cm)", "Smallest writing line height (cm)")):
        out[name] = round(s[name] + (s[limit] - s[name]) * k, 2)
    if k > 0.5:
        out["Reading text size"] = s["Smallest reading text size"]
    out["Tallest map across the page (cm)"] = s["Tallest map across the page (cm)"] - 4 * k
    out["gap"] = 8 - 3 * k
    out["Text line spacing"] = round(s["Text line spacing"] - 0.1 * k, 2)
    return out


class Book:
    def __init__(self, s):
        self.s = s
        m = s["Page margin (cm)"]
        self.w = WIDE - 2 * m
        self.d = new(s["Font"], s["Text size"], s["Text line spacing"], (m, m, m, m))
        self.small, self.step = s["Small text size"], s["Step heading size"]
        edge = (int(s["Box line thickness (points)"] * 8), "single")
        self.drawn = 0  # writing lines, to compare with the finished file
        self.short = []  # writing prompts without enough room
        self.figures = json.loads((b.HERE / "figures.json").read_text(encoding="utf-8"))
        self.thick = {k: edge for k in ("top", "left", "bottom", "right")}

    # ----- small pieces -----

    def heading(self, where, title, minutes=None, size=None, before=0, after=3):
        par = put(where, before=before, after=after, keep=not hasattr(where, "_tc"), spacing=1.05)
        add(par, title, size or self.step, True)
        if minutes and self.s["Show times on steps"] == "Yes":
            add(par, f"   {minutes}\u00a0min", self.small)
        return par

    def label(self, where, name, text, after=4):
        par = put(where, after=after, spacing=self.s["Text line spacing"])
        add(par, name + " ", bold=True)
        add(par, text)

    def ruled(self, where, n, height=None):
        """Lines to write on. Each paragraph differs by a hair so that no program joins their borders into one box."""
        blank = where.paragraphs[0] if len(where.paragraphs) == 1 and not where.paragraphs[0].text else None
        for i in range(n):
            par = blank if i == 0 and blank is not None else where.add_paragraph()
            f = par.paragraph_format
            f.space_before = f.space_after = Pt(0)
            self.drawn += 1
            f.line_spacing_rule, f.line_spacing = WD_LINE_SPACING.EXACTLY, Cm(height or self.s["Writing line height (cm)"])
            f.left_indent = Cm(0.004 * (i % 2))
            f.widow_control = False
            rule(par, size=4, space=0)

    def answer(self, p, title, mins, asks, n, boxed=False, prompt=None, picture=None):
        """One writing step, kept together on a page: heading, what to write, and the lines for it."""
        beside = 9.0  # with a picture: the picture on the left, and twice as many half-width lines on the right
        t = grid(self.d, 2 if picture else 1, [self.w - beside, beside] if picture else [self.w], **(self.thick if boxed else {}))
        if boxed:
            pad(t, 0.25)
        c = t.rows[0].cells[0]
        if picture:
            c = c.merge(t.rows[0].cells[1])
        if prompt:
            self.heading(c, prompt, mins, self.s["Text size"] + 0.5, after=2)
        else:
            self.heading(c, title, mins)
        for x in asks:
            put(c, x, after=2, spacing=1.1)
        self.room(p, title, " ".join(asks), n)
        if picture:
            for par in c.paragraphs:
                par.paragraph_format.keep_with_next = True
            self.picture(t.rows[1].cells[0], picture, self.w - beside - 0.6)
            self.ruled(t.rows[1].cells[1], 2 * n)
        else:
            self.ruled(c, n)
        tight = self.s["answer with notes"]
        if not tight or boxed:
            put(t.rows[-1].cells[-1], after=0, spacing=0.3)
        small_gap(self.d, 1 if tight else 8)

    def room(self, p, title, ask, n):
        self.asked.append(title)
        need = lines_needed(ask)
        if n < need:
            self.short.append(f"{p['id']}: \"{title}\" has {n} lines and needs {need}")

    def fill(self, p, name, height, used):
        """How many writing lines fit in a notes box of this height."""
        line = self.s["Line height in notes boxes (cm)"]
        n = int((height - used) / line + 0.01)
        if n < 3:
            self.short.append(f"{p['id']}: the notes box \"{name}\" has {n} lines and needs 3")
        return n, line

    def picture(self, where, f, width, tall=None):
        """A picture with the caption and credit the textbook gives it."""
        from PIL import Image
        w, h = Image.open(FIGURES / f["file"]).size
        width = min(width, (tall or self.s["Tallest picture (cm)"]) * w / h)
        par = put(where, before=4, after=2, spacing=1, keep=not hasattr(where, "_tc"))
        par.add_run().add_picture(str(FIGURES / f["file"]), width=Cm(width))
        par._p.findall(".//" + qn("wp:docPr"))[0].set("descr", f["alt"][:900])
        put(where, f["caption"], self.s["Caption size"], after=8, spacing=1.05)

    def footer(self, section, left, extra=None):
        section.footer.is_linked_to_previous = False
        par = section.footer.paragraphs[0]
        par.style = self.d.styles["Normal"]
        par.paragraph_format.space_before, par.paragraph_format.space_after, par.paragraph_format.line_spacing = Pt(6), Pt(0), 1
        par.paragraph_format.tab_stops.add_tab_stop(Cm(self.w), WD_TAB_ALIGNMENT.RIGHT)
        add(par, left + "\t", self.small)
        page_no(par, self.small)
        if extra:
            put(section.footer, extra, 8, after=0, spacing=1)

    def columns(self, section, n):
        cols = section._sectPr.find(qn("w:cols"))
        if cols is None:
            cols = el("cols")
            section._sectPr.insert_element_before(cols, "w:titlePg", "w:docGrid")
        for a in list(cols.attrib):
            del cols.attrib[a]
        cols.set(qn("w:num"), str(n))
        cols.set(qn("w:space"), "620")
        if n > 1 and self.s["Line between columns"] == "Yes":
            cols.set(qn("w:sep"), "1")

    # ----- pages -----

    def front(self, packs, numbers):
        d = self.d
        title = b.say(packs[0], "Book: title").split(": ")
        par = put(d, title[0], self.s["Big question size"], True, after=2, spacing=1.05)
        put(d, title[-1][0].upper() + title[-1][1:], self.s["Topic size"], after=8, spacing=1)
        put(d, b.say(packs[0], "Book: how it works"), self.small, after=4)
        par = put(d, after=6)
        add(par, "Both textbooks are free to share for non-commercial use with credit, under CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). This book is shared under the same license. Each picture has its own credit under it.", self.small)
        rule(par, size=18, space=6)
        unit = None
        for p in packs:
            if p["unit"] != unit:
                unit = p["unit"]
                put(d, unit, self.small, True, before=4, after=0, keep=True, spacing=1)
            par = put(d, after=0, spacing=1)
            par.paragraph_format.tab_stops.add_tab_stop(Cm(self.w), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
            h = el("hyperlink", anchor=p["id"].replace("-", "_"))
            h.append(add(par, f"{p['id']}  {p['next']}", self.small)._r)
            par._p.append(h)
            add(par, "\t", self.small)
            r.field(par, f"PAGEREF {p['id'].replace('-', '_')}", str(numbers.get(p["id"], "")), self.small)
        self.footer(d.sections[0], title[-1][0].upper() + title[-1][1:])

    def start_page(self, p, st, n):
        d, s = self.d, self.s
        top = put(d, p["unit"].upper(), s["Unit and homework code size"], True, after=0, spacing=1.05)
        r.bookmark(top, p["id"].replace("-", "_"), n)
        put(d, p["next"], s["Topic size"], True, after=1, spacing=1.05)
        put(d, f"Homework {p['id']}", s["Unit and homework code size"], after=7, spacing=1.05)
        put(d, p["q"], s["Big question size"], True, after=4, spacing=1.05)
        put(d, f"About {p['minutes']} minutes", after=5, spacing=1.1)
        care = b.say(p, "Book: care note") or p["care"]
        if care:
            self.label(d, b.say(p, "Care label"), care, 5)
        if p["extra"]:
            put(d, p["extra"], after=8)
        self.heading(d, b.say(p, "Words heading"), after=4)
        words = p["word_list"]
        t = grid(d, -(-len(words) // 2), [self.w / 2] * 2)
        for i, (term, meaning) in enumerate(words):
            par = put(t.rows[i // 2].cells[i % 2], after=4, spacing=1.05)
            add(par, term, bold=True)
            add(par, ": " + meaning)
        small_gap(d, 4)
        kind, title, mins, blocks = st[0]
        self.answer(p, title, mins, [blocks[0][1]], int(s["Lines: first answer, Cornell" if p["cornell"] else "Lines: first answer"]), boxed=True)
        # A notebook pack has all its instructions here; a printed Cornell page repeats its own summary step
        steps = {"": st[1:2], "page": st[1:4], "ideas": st[1:3]}.get(p["cornell_mode"], st[1:])
        for kind, title, mins, blocks in steps:
            self.heading(d, title, mins, before=5)
            for x in blocks:
                if x[0] == "para":
                    if x[1] == b.say(p, "Cornell main ideas label"):
                        continue
                    book = b.say(p, "Book: read, notebook notes") if kind == "read" and p["cornell_mode"] in ("ideas", "own") else x[1]
                    put(d, book, after=4, spacing=s["Text line spacing"])
                elif x[0] == "bullets":
                    self.label(d, b.say(p, "Cornell main ideas label"), "; ".join(x[1]) + ".")
                elif x[0] == "label":
                    self.label(d, x[1], x[2])
            if kind == "do" and p["cornell_mode"] in ("ideas", "own"):
                self.asked.append(title)  # written in the notebook
        if not p["cornell"]:
            small_gap(d, 3)
            kind, title, mins, blocks = st[-1]
            starts = [" / ".join(x[1]) for x in blocks if x[0] == "bullets"]
            self.answer(p, title, mins, [b.say(p, "Book: look back")] + starts, int(s["Lines: look back"]))

    def notes_guided(self, p, st):
        d, s = self.d, self.s
        kind, title, mins, blocks = st[2]
        under = s["answer with notes"] and not p["pic"] and len(p["row_list"]) <= 4
        self.heading(d, title, mins, s["Task title size"] - (4 if under else 0), after=2 if under else 4)
        for x in blocks:
            if x[0] == "label":
                self.label(d, x[1], x[2], 2 if under else 3)
            elif x[0] == "para":
                put(d, x[1], after=2 if under else 3, spacing=s["Text line spacing"])
        small_gap(d, 4)
        n, cols = len(p["row_list"]), len(p["col_list"]) - 1
        line = s["Line height in notes boxes (cm)"]
        height = 3 * line + 0.62 if under else s["Notes boxes total height (cm)"] / n - 0.7
        for name in p["row_list"]:
            t = grid(d, 2, [self.w / cols] * cols, insideV=(6, "dashed"), **self.thick)
            top = t.rows[0].cells[0]
            if cols > 1:
                top = top.merge(t.rows[0].cells[-1])
            put(top, name, s["Text size"], True, before=2, after=0, spacing=1)
            two = any(len(x) > 26 * 3 / cols for x in p["col_list"][1:])
            if under and two:
                height = 3 * line + 1.02
            t.rows[1].height = Cm(height)
            many, line = self.fill(p, name, height, 1.0 if two else 0.6)
            for c, x in zip(t.rows[1].cells, p["col_list"][1:]):
                put(c, x, self.small, before=1, after=0, spacing=1)
                self.ruled(c, many, line)
            small_gap(d, 2 if under else 5)
        self.asked.append(title)
        if under:
            self.writing(p, st)

    def notes_cornell(self, p, st):
        d, s = self.d, self.s
        self.heading(d, b.say(p, "Cornell page title") + " " + p["next"], size=s["Task title size"] - 4, after=6)
        cue = 5.4
        n = len(p["row_list"])
        t = grid(d, n + 2, [cue, self.w - cue], insideH=(6, "single"), insideV=(6, "single"), **self.thick)
        for c, k in zip(t.rows[0].cells, ("Cornell cue heading", "Cornell notes heading")):
            put(c, b.say(p, k), s["Text size"], True, before=2, after=2, spacing=1)
        under = s["answer with notes"]
        height = 3 * s["Line height in notes boxes (cm)"] + 1.07 if under else s["Cornell notes total height (cm)"] / n
        for row, name, q in zip(t.rows[1:-1], p["row_list"], p["cue_list"]):
            row.height = Cm(height)
            left, right = row.cells
            own = q == "?"
            put(left, b.say(p, "Cornell own cue") if own else q, self.small if own else s["Text size"], None if own else True, before=2, after=0, spacing=1.05)
            if own:
                self.ruled(left, *self.fill(p, "cue for " + name, height, 1.0))
            put(right, name, s["Text size"], True, before=2, after=1, spacing=1.05)
            put(right, b.say(p, "Cornell box prompt"), self.small, after=0, spacing=1)
            self.ruled(right, *self.fill(p, name, height, 1.05))
        self.asked += [st[2][1], st[3][1]]
        kind, title, mins, blocks = st[4]
        whole = t.rows[-1].cells[0].merge(t.rows[-1].cells[1])
        self.heading(whole, b.say(p, "Cornell summary heading"), mins, s["Text size"], before=2, after=1)
        put(whole, blocks[0][1].replace("At the bottom of the page, answer", "Answer"), self.small, after=0, spacing=1)
        many = int(s["Lines: Cornell summary"])
        self.room(p, title, blocks[0][1], many)
        self.ruled(whole, many, s["Line height in notes boxes (cm)"])
        put(whole, after=0, spacing=0.3)
        if under:
            small_gap(d, 1)
            self.writing(p, st)

    def writing(self, p, st):
        """The picture question and the written answer, or the last Cornell steps."""
        s = self.s
        if st[-1][1] in self.asked and p["cornell"] or b.say(p, "Step: write") in self.asked:
            return  # already under the notes
        if p["cornell_mode"] == "ideas":
            small_gap(self.d, 6)
            for kind, title, mins, blocks in st[3:]:
                self.label(self.d, f"{title} ({mins}\u00a0min):", blocks[0][1])
                self.asked.append(title)
        for kind, title, mins, blocks in {"": st[3:-1], "page": st[5:]}.get(p["cornell_mode"], []):
            asks = [x[1] for x in blocks if x[0] in ("para", "small")]
            if p["pic"] and title == b.say(p, "Step: picture"):
                shown = [f for f in self.figures.get(p["id"], []) if f["place"] == "step"]
                self.answer(p, title, mins, asks, int(s["Lines: picture question"]), picture=shown[0] if shown else None)
            elif title == b.say(p, "Step: write"):
                self.answer(p, title, mins, asks[1:], int(s["Lines: writing question"]), prompt=asks[0])
            else:
                self.answer(p, title, mins, asks, int(s["Lines: look back"]))

    def reading(self, p, items):
        d, s = self.d, self.s
        par = put(d, p["sec_title"], s["Reading title size"], True, after=8, spacing=1.05)
        rule(par, size=18, space=5)
        items, seen = list(items), 0
        figs = [f for f in self.figures.get(p["id"], []) if f["place"] not in ("step", "end")]
        kinds = [k for k, _ in items]
        if "table" in kinds:  # a wide table goes across the page, above the columns
            cut = kinds.index("caption") + 1
            seen = sum(k == "para" for k in kinds[:cut]) - 1  # the first line is the table's title
            for kind, v in items[:cut]:
                if kind == "head":
                    self.heading(d, v)
                elif kind == "table":
                    first = 4.6
                    t = grid(d, len(v), [first] + [(self.w - first) / (len(v[0]) - 1)] * (len(v[0]) - 1),
                             **{k: (6, "single") for k in ("top", "left", "bottom", "right", "insideH", "insideV")})
                    for i, (row, vals) in enumerate(zip(t.rows, v)):
                        for j, (c, x) in enumerate(zip(row.cells, vals)):
                            put(c, x, self.small, i == 0 or j == 0, before=2, after=2, spacing=1)
                    small_gap(d, 6)
                else:
                    put(d, r.plain(v), 8.5 if kind == "caption" else None, spacing=1.05)
            items = items[cut:]
        self.columns(d.add_section(WD_SECTION.CONTINUOUS), int(s["Reading columns"]))
        wide = (self.w - 1.1 * (int(s["Reading columns"]) - 1)) / int(s["Reading columns"])
        for f in figs:
            if f["place"] == 0:
                self.picture(d, f, wide)
        for i, (kind, v) in enumerate(items):
            if kind == "head" and not (i == 0 and v == p["sec_title"]):
                self.heading(d, v, before=6 if i else 0, after=4)
            elif kind == "gap":
                put(d, "[...]", after=s["gap"])
            elif kind == "para":
                par = put(d, after=s["gap"], spacing=s["Reading line spacing"])
                r.add_marked(par, v)
                for x in par.runs:
                    x.font.size = Pt(s["Reading text size"])
                seen += 1
                for f in figs:
                    if f["place"] == seen:
                        self.picture(d, f, wide)
        self.columns(d.add_section(WD_SECTION.CONTINUOUS), 1)
        for f in self.figures.get(p["id"], []):
            if f["place"] == "end":
                self.picture(d, f, self.w, self.s["Tallest map across the page (cm)"])
        self.source(p)

    def source(self, p):
        """Credit and code side by side, kept together, under the reading."""
        d = self.d
        small_gap(d, 4)
        size = self.s["QR code size (cm)"]
        t = grid(d, 1, [self.w - size - 0.4, size + 0.4], top=(6, "single"))
        left, right = t.rows[0].cells
        par = put(left, before=6, after=0, spacing=1.1)
        add(par, f"{r.BOOKS[p['book']]}, section {p['num']}, ", 8)
        rid = d.part.relate_to(p["url"], "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
        h = el("hyperlink")
        h.set(qn("r:id"), rid)
        h.append(add(par, f"\"{p['sec_title']}\"", 8)._r)
        par._p.append(h)
        add(par, ". CC BY-NC-SA 4.0. This is an excerpt, and its wording is not changed. Each picture has its own credit. Scan the code for the web page.", 8)
        buf = io.BytesIO()
        go = f"https://human.libretexts.org/@go/page/{SHORT[p['num']]}" if p["book"] == "LibreTexts" else p["url"]
        segno.make(go, error="l", micro=False).save(buf, kind="png", scale=6, border=2)
        buf.seek(0)
        par = put(right, before=4, after=0, spacing=1)
        par.alignment = ALIGN.RIGHT
        par.add_run().add_picture(buf, width=Cm(size))
        par._p.findall(".//" + qn("wp:docPr"))[0].set("descr", f"QR code that opens textbook section {p['num']}")
        small_gap(d, 1)


def make(path, packs, items, numbers, levels):
    s = settings()
    k = Book(s)
    k.front(packs, numbers)
    for n, p in enumerate(packs, 1):
        k.s = tightened(s, levels.get(p["id"], 0))
        st = r.book_steps(p)
        sec = k.d.add_section(WD_SECTION.NEW_PAGE)
        k.columns(sec, 1)
        k.footer(sec, f"{p['id']}  {p['next']}", r.FREE if p["book"] == "OpenStax" else None)
        k.asked = []
        k.start_page(p, st, n)
        if p["cornell_mode"] in ("", "page"):
            fresh(k.d)
            (k.notes_cornell if p["cornell"] else k.notes_guided)(p, st)
        fresh(k.d)
        k.reading(p, items[p["id"]])
        k.writing(p, st)
        k.short += [f"{p['id']}: no writing space for \"{x[1]}\"" for x in st if x[0] == "do" and x[1] not in k.asked]
    if k.short:
        sys.exit("Not enough room to write:\n" + "\n".join(k.short))
    for x in k.d.element.body.iter(qn("wp:inline")):  # without these, some programs indent every picture
        for side in "TBLR":
            x.set("dist" + side, "0")
    found = sum(1 for x in k.d.element.body.iter(qn("w:spacing")) if x.get(qn("w:lineRule")) == "exact"
                and x.getparent().find(qn("w:pBdr")) is not None)
    if found != k.drawn:
        sys.exit(f"The book should have {k.drawn} writing lines but has {found}")
    k.d.core_properties.title, k.d.core_properties.author = "Student homework book", ""
    k.d.save(path)


def pdf_pages(path):
    """Make the PDF beside the Word file and return the text of each page."""
    with tempfile.TemporaryDirectory() as home:
        subprocess.run(["soffice", f"-env:UserInstallation=file://{home}", "--headless", "--convert-to", "pdf", "--outdir", str(path.parent), str(path)],
                       check=True, capture_output=True, timeout=170)
    out = subprocess.run(["pdftotext", "-layout", str(path.with_suffix(".pdf")), "-"], check=True, capture_output=True, text=True).stdout
    return out.split("\f")[:-1]


def starts(pages):
    """The first page of each pack."""
    first = {}
    for n, s in enumerate(pages, 1):
        m = re.search(r"^\s*Homework ([A-Z0-9]+-\d+)\s*$", s, re.M)
        if m:
            first.setdefault(m[1], n)
    return first


def best_levels(packs, items):
    """The roomiest setting that gives each pack its fewest pages."""
    with tempfile.TemporaryDirectory() as tmp:
        def count(level):
            path = Path(tmp) / f"try{level}.docx"
            make(path, packs, items, {}, dict.fromkeys((p["id"] for p in packs), level))
            pages = pdf_pages(path)
            first = starts(pages)
            order = [first[p["id"]] for p in packs] + [len(pages) + 1]
            return [z - a for a, z in zip(order, order[1:])]
        with ThreadPoolExecutor(min(4, os.cpu_count() or 1)) as pool:
            table = list(pool.map(count, range(2 * STEPS + 2)))
    return {p["id"]: min(range(2 * STEPS + 2), key=lambda n: (table[n][i], n)) for i, p in enumerate(packs)}, table


def main():
    packs, items, _, _ = r.gather()
    levels, table = best_levels(packs, items)
    for _ in range(4):
        make(BOOK, packs, items, {}, levels)
        first = starts(pdf_pages(BOOK))
        make(BOOK, packs, items, first, levels)
        pages = pdf_pages(BOOK)
        ends = [first[p["id"]] for p in packs[1:]] + [len(pages) + 1]
        # LibreOffice can break a page differently in the full book: move any such pack to its next best setting
        slipped = False
        for i, (p, z) in enumerate(zip(packs, ends)):
            now = z - first[p["id"]]
            if now > min(row[i] for row in table):
                table[levels[p["id"]]][i] = now
                levels[p["id"]] = min(range(len(table)), key=lambda n: (table[n][i], n))
                slipped = True
        if not slipped:
            break
    r.compare(BOOK, packs, items)

    problems = [f"{p['id']}: not found" for p in packs if p["id"] not in first]
    squash = lambda s: re.sub(r"\W+", "", s)
    for p in packs:
        n = first.get(p["id"], 1)
        last = 1 if p["cornell_mode"] in ("ideas", "own") else 2  # pages from the start page to the reading
        if last == 2 and squash(b.say(p, "Cornell summary heading") if p["cornell"] else p["row_list"][-1]) not in squash(pages[n]):
            problems.append(f"{p['id']}: the notes do not fit on one page")
        if squash(p["sec_title"]) not in squash(pages[n - 1 + last][:700]):
            problems.append(f"{p['id']}: the start page or notes run onto an extra page")
    problems += [f"page {n} is empty" for n, s in enumerate(pages, 1) if len(s.split()) < 12]
    print(f"Student book: {len(pages)} pages.")
    print("; ".join(f"{p['id']} {z - first[p['id']]}p step {levels[p['id']]}" for p, z in zip(packs, ends)))
    if problems:
        sys.exit("Check these:\n" + "\n".join(problems))
    print("No empty pages. Every start page and notes page fits on one page.")
    print("Every writing step and notes box has enough lines.")


if __name__ == "__main__":
    main()
