#!/usr/bin/env python3
"""Builds Textbook readings for all packs.docx (each assigned passage, word for word)
and readings.json, the same passages as data for the website.

    python3 system/build_readings.py

Reads the "Counted passage" column of the master workbook and the saved page text in textbook_pages.json.
Stops if the copied text does not match the page, or the paragraph or word count does not match the workbook.
"""
import io, json, re, sys
from docx import Document
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt
import segno
import build as b

FILE = b.ROOT / "Textbook readings for all packs.docx"
DATA = b.ROOT / "readings.json"
CC = "https://creativecommons.org/licenses/by-nc-sa/4.0/"
FREE = "Access for free at https://openstax.org/books/world-history-volume-2/pages/1-introduction"
BOOKS = {
    "OpenStax": "Ann Kordas, Ryan J. Lynch, Brooke Nelson and Julie Tatlock, World History, Volume 2: from 1400 (Houston, Texas: OpenStax, 2022)",
    "LibreTexts": "ASCCC Open Educational Resources Initiative (OERI), Modern World History: New Perspectives (LibreTexts)",
}


def clean(line):
    """Drop link targets, keep the words."""
    return re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", line).strip()


def plain(line):
    return re.sub(r"\s+", " ", clean(line).replace("*", ""))


def passage(p, pages, index):
    """[(kind, value)] with kinds head, gap, para, table; plus the expected word count."""
    lines = [l for l in pages[p["sec"]]["text"].split("\n") if l.strip()]
    plains = [plain(l) for l in lines]
    out, expected, last = [], 0, None
    for part in filter(None, (s.strip() for s in p["passage"].split(";"))):
        head, span = part.rsplit(":", 1)
        nth, m = 1, re.search(r"@(\d+)$", head)
        if m:
            nth, head = int(m[1]), head[:m.start()]
        hit = [x for x in index[p["sec"]]["parts"] if head.strip().lower() in x["h"].lower()][nth - 1]
        a, z = span.split("-")
        rows = hit["p"][int(a) - 1:int(z) if z else None]
        # A later part that starts mid-section follows a skip in the reading instruction
        if last and int(a) > 1:
            out.append(("gap", None))
        elif hit["h"] != "(start)":
            if p["id"] == "IND-3" and not last:  # its data table sits under the heading before
                i = next(i for i, l in enumerate(plains) if l == "## Why not China?")
                out.append(("head", "Why not China?"))
                out.append(("para", lines[i + 1]))
                j = i + 2
                rows_t = []
                while lines[j].startswith("|"):
                    rows_t.append([c.strip() for c in lines[j].strip().strip("|").split("|")])
                    j += 1
                out.append(("table", [r for r in rows_t if not set("".join(r)) <= {"-", ":", " "}]))
                out.append(("caption", re.sub(r"\\\(\\PageIndex\{(\d+)\}\\\)", r"5.1.\1", lines[j])))
            out.append(("head", hit["h"]))
        for n, opening in rows:
            found = [l for l, t in zip(lines, plains) if t.startswith(plain(opening)[:60])]
            if len(found) != 1:
                sys.exit(f"{p['id']}: {len(found)} matches for a paragraph in {part}")
            out.append(("para", clean(found[0])))
            expected += n
        last = hit
    return out, expected


def add_marked(par, line):
    """Bold and italic as published."""
    bold = italic = False
    for bit in re.split(r"(\*{1,3})", line):
        if bit and set(bit) == {"*"}:
            bold ^= len(bit) >= 2
            italic ^= len(bit) != 2
        elif bit:
            r = par.add_run(bit)
            r.bold, r.italic = bold or None, italic or None


def field(par, code, shown, size, color=None):
    """A Word field, with the value to show until Word refreshes it."""
    for kind in ("begin", None, "separate", "shown", "end"):
        r = b.run(par, shown if kind == "shown" else "", size, color=color)
        if kind == "shown":
            continue
        if kind:
            e = OxmlElement("w:fldChar")
            e.set(qn("w:fldCharType"), kind)
        else:
            e = OxmlElement("w:instrText")
            e.set(qn("xml:space"), "preserve")
            e.text = f" {code} "
        r._r.append(e)


def footer(section, left, extra=None):
    section.footer.is_linked_to_previous = False
    par = section.footer.paragraphs[0]
    b.run(par, left + ", page ", 8, color=b.INK["grey"])
    field(par, "PAGE", "1", 8, b.INK["grey"])
    if extra:
        b.run(section.footer.add_paragraph(), extra, 8, color=b.INK["grey"])


def link(par, url, label):
    b.hyperlink(par, url, label)


def bookmark(par, name, n):
    for tag in ("bookmarkStart", "bookmarkEnd"):
        e = OxmlElement("w:" + tag)
        e.set(qn("w:id"), str(n))
        if tag == "bookmarkStart":
            e.set(qn("w:name"), name)
        par._p.append(e)


def inside_link(par, name, label):
    h = OxmlElement("w:hyperlink")
    h.set(qn("w:anchor"), name)
    r = b.run(par, label, 9.5, color=b.INK["read"])
    h.append(r._r)
    par._p.append(h)


def book_steps(p):
    """The usual steps, with the web directions replaced by ones that work on paper."""
    out = []
    for i, (kind, title, mins, blocks) in enumerate(b.steps(p), 1):
        if i == 2:
            blocks = [("para", b.say(p, "Book: read")), ("label", b.say(p, "Look for label"), p["look"])]
        elif p["pic"] and blocks[0] == ("para", p["pic"]):
            blocks = [("para", b.say(p, "Book: picture step"))] + blocks[1:]
        out.append((kind, title, mins, blocks))
    return out


def contents(d, packs):
    """Links to each pack, by unit."""
    unit = None
    for p in packs:
        if p["unit"] != unit:
            unit = p["unit"]
            h = d.add_paragraph()
            h.paragraph_format.space_before, h.paragraph_format.space_after = Pt(5), Pt(0)
            h.paragraph_format.line_spacing, h.paragraph_format.keep_with_next = 1, True
            b.run(h, unit, 9.5, True, b.INK["home"])
        par = d.add_paragraph()
        par.paragraph_format.space_after, par.paragraph_format.line_spacing = Pt(0), 1
        inside_link(par, p["id"].replace("-", "_"), f"{p['id']}  {p['next']}")


def reading(d, items):
    for kind, v in items:
        if kind == "head":
            d.add_heading(v, 2)
        elif kind == "gap":
            d.add_paragraph("[...]")
        elif kind == "caption":
            b.run(d.add_paragraph(), plain(v), 9, color=b.INK["grey"])
        elif kind == "table":
            t = d.add_table(len(v), len(v[0]))
            b.borders(t, "8FA9CF")
            b.widths(t, [4.6] + [2.1] * (len(v[0]) - 1))
            for i, (row, vals) in enumerate(zip(t.rows, v)):
                b.no_split(row)
                for j, (cell, x) in enumerate(zip(row.cells, vals)):
                    par = cell.paragraphs[0]
                    par.paragraph_format.space_after = Pt(3)
                    b.run(par, x, 9, i == 0 or j == 0)
                    if i == 0:
                        b.shade(cell, b.FILL["do"])
            d.add_paragraph().paragraph_format.space_after = Pt(0)
        else:
            par = d.add_paragraph()
            par.paragraph_format.line_spacing, par.paragraph_format.space_after = 1.3, Pt(8)
            add_marked(par, v)
            for r in par.runs:
                r.font.size = Pt(11)


def credit(d, p):
    t = d.add_table(1, 2)
    b.widths(t, [13.8, 3.4])
    b.no_split(t.rows[0])
    left, right = t.rows[0].cells
    b.shade(left, b.FILL["read"])
    b.shade(right, b.FILL["read"])
    par = left.paragraphs[0]
    b.run(par, "Source: ", 8.5, True)
    b.run(par, f"{BOOKS[p['book']]}, section {p['num']}, ", 8.5)
    link(par, p["url"], f"\"{p['sec_title']}\"")
    par = left.add_paragraph()
    b.run(par, "License: ", 8.5, True)
    link(par, CC, "CC BY-NC-SA 4.0")
    b.run(par, " (creativecommons.org/licenses/by-nc-sa/4.0). This is an excerpt. Pictures and captions are left out, and the wording is not changed.", 8.5)
    b.run(left.add_paragraph(), "Scan the code for the web page, with pictures.", 8.5)
    for par in left.paragraphs:
        for r in par._p.iter(qn("w:sz")):
            r.set(qn("w:val"), "17")
    buf = io.BytesIO()
    segno.make(p["url"], error="l", micro=False).save(buf, kind="png", scale=6, border=2)
    buf.seek(0)
    right.paragraphs[0].add_run().add_picture(buf, width=Cm(3.0))
    right._tc.findall(".//" + qn("wp:docPr"))[0].set("descr", f"QR code that opens textbook section {p['num']}")


def front(d, title, lines):
    d.add_heading(title, 1)
    for s in lines:
        d.add_paragraph(s)
    par = d.add_paragraph("Both textbooks are free to share for non-commercial use with credit, under ")
    link(par, CC, "CC BY-NC-SA 4.0")
    par.add_run(". This file is shared under the same license.")


def save_data(packs, items):
    """The passages as data. Paragraph markdown has *italic* and **bold** as published."""
    out = []
    for p in packs:
        blocks, n = [], 0
        for kind, v in items[p["id"]]:
            if kind == "para":
                n += 1
                blocks.append({"type": "paragraph", "number": n, "markdown": v, "text": plain(v)})
            elif kind == "gap":
                blocks.append({"type": "gap"})
            elif kind == "table":
                blocks.append({"type": "table", "rows": v})
            else:
                blocks.append({"type": {"head": "heading"}.get(kind, kind), "text": plain(v)})
        out.append({"pack": p["id"], "unit": p["unit"], "title": p["next"], "book": p["book"], "section": p["num"],
                    "section_title": p["sec_title"], "url": p["url"], "words": p["words"],
                    "credit": f"{BOOKS[p['book']]}, section {p['num']}, \"{p['sec_title']}\"",
                    "license": "CC BY-NC-SA 4.0", "license_url": CC,
                    "changes": "Excerpt. Pictures and captions left out; wording not changed.",
                    "notice_required_on_every_page": FREE if p["book"] == "OpenStax" else None, "blocks": blocks})
    DATA.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")


def start_pack(d, p, kind):
    s = d.add_section(kind)
    footer(s, f"{p['id']}, {p['book']} {p['num']}", FREE if p["book"] == "OpenStax" else None)
    return s


def readings_file(packs, items):
    d = b.new_doc("")
    footer(d.sections[0], "Textbook readings")
    d.styles["Heading 2"].font.color.rgb = b.RGBColor.from_string(b.INK["read"])
    front(d, b.say(packs[0], "Site title").split(":")[0] + ": textbook readings", [
        "The reading for each homework pack, in order. The words are the textbook's own. Pictures, captions and picture descriptions are left out, so the text sometimes mentions a figure that is only on the website.",
        "[...] marks a place where the reading skips part of the section."])
    contents(d, packs)
    for k, p in enumerate(packs, 1):
        start_pack(d, p, WD_SECTION.NEW_PAGE)
        bookmark(d.add_heading(f"{p['id']}  {p['next']}", 1), p["id"].replace("-", "_"), k)
        b.run(d.add_paragraph(), f"From {p['num']} {p['sec_title']}", 10, color=b.INK["grey"])
        reading(d, items[p["id"]])
        credit(d, p)
    d.core_properties.title, d.core_properties.author = "Textbook readings", ""
    d.save(FILE)


def compare(path, packs, items):
    """Read a finished file back and compare it with the saved pages."""
    have = {re.sub(r"\s+", " ", x.text).strip() for x in Document(path).paragraphs}
    for p in packs:
        if any(kind == "para" and plain(v) not in have for kind, v in items[p["id"]]):
            sys.exit(f"{p['id']}: a paragraph is missing or changed in {path.name}")


def gather():
    """All shown packs and their checked passages: (packs, items, paragraph count, word count)."""
    packs, units, wording, rules, index, types = b.load()
    problems = b.check(packs, units, wording, rules, index, types)
    if problems:
        sys.exit("\n".join(problems))
    packs = [p for p in packs if p["status"] != "Hidden"]
    pages = json.loads((b.HERE / "textbook_pages.json").read_text(encoding="utf-8"))
    absent = [p["id"] for p in packs if p["sec"] not in pages]
    if absent:
        sys.exit(f"No saved page text for: {absent}")
    items, paras, total = {}, 0, 0
    for p in packs:
        got, expected = passage(p, pages, index)
        words = sum(len(v.split()) for kind, v in got if kind == "para") - (7 if p["id"] == "IND-3" else 0)  # its table title
        if words != expected or words != p["words"]:
            sys.exit(f"{p['id']}: copied {words} words, workbook says {p['words']}")
        if p["pic"] and not b.say(p, "Book: picture step"):
            sys.exit(f"{p['id']}: needs its own 'Book: picture step' line, because its picture is only on the web page")
        items[p["id"]] = got
        paras += sum(kind == "para" for kind, _ in got)
        total += words
    return packs, items, paras, total


def main():
    packs, items, paras, total = gather()
    save_data(packs, items)
    readings_file(packs, items)
    compare(FILE, packs, items)
    print(f"{len(packs)} readings, {paras} paragraphs, {total:,} words. All match the pages and the workbook.")


if __name__ == "__main__":
    main()
