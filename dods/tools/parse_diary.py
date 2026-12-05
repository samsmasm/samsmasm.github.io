#!/usr/bin/env python3
"""Parse the master transcription (docx, via pandoc JSON) into dods/data/diary.json and intro.json.

Never edits the docx. Dods's words are carried through character for character;
only display markup is added. Run: python3 parse_diary.py master.docx outdir
"""
import json, re, subprocess, sys, html, unicodedata
from datetime import date

src, outdir = sys.argv[1], sys.argv[2]
ast = json.loads(subprocess.run(['pandoc', '--track-changes=accept', src, '-t', 'json'],
                                capture_output=True, check=True).stdout)
B = ast['blocks']

# ---------- people id mapping (docx heading anchor -> people.json id)
people = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else []
def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '', s)

def plain(x):
    out = []
    def w(n):
        if isinstance(n, dict):
            t = n.get('t')
            if t == 'Str': out.append(n['c'])
            elif t in ('Space', 'SoftBreak'): out.append(' ')
            elif t == 'LineBreak': out.append('\n')
            elif t == 'Note': return
            elif t == 'Strikeout': out.append('~~'); w(n['c']); out.append('~~')
            elif t == 'Link': w(n['c'][1])
            elif t == 'Span': w(n['c'][1])
            elif 'c' in n: w(n['c'])
        elif isinstance(n, list):
            for v in n: w(v)
    w(x)
    return ''.join(out)

anchor_to_pid = {}
h2 = [(i, bl) for i, bl in enumerate(B) if bl['t'] == 'Header' and bl['c'][0] == 2]
by_heading = {norm(p['heading']): p['id'] for p in people}
for i, bl in h2:
    anc = bl['c'][1][0]
    title = plain(bl['c'][2])
    base = re.sub(r'\s*\(.*\)\s*$', '', title)
    pid = by_heading.get(norm(base)) or by_heading.get(norm(title))
    anchor_to_pid[anc] = pid

# ---------- inline renderer
footnotes = []
mentions = []  # (anchor id, block index)
FN_OPEN, FN_CLOSE = '', ''

def esc(s):
    return html.escape(s, quote=False)

def render(inl, ctx):
    out = []
    for n in inl:
        t = n['t']
        if t == 'Str': out.append(esc(n['c']))
        elif t in ('Space', 'SoftBreak'): out.append(' ')
        elif t == 'LineBreak': out.append('<br>')
        elif t == 'Emph': out.append('<em>' + render(n['c'], ctx) + '</em>')
        elif t == 'Strong': out.append('<strong>' + render(n['c'], ctx) + '</strong>')
        elif t == 'Underline': out.append(render(n['c'], ctx))
        elif t == 'Strikeout':
            out.append('<s class="struck"><span class="sr-only">crossed out: </span>' + render(n['c'], ctx) + '</s>')
        elif t == 'Span':
            attr, kids = n['c']
            if attr[0].startswith('M_'):
                mentions.append((attr[0], ctx.get('block')))
                out.append(f'<span class="anchor" id="{attr[0]}"></span>')
            out.append(render(kids, ctx))
        elif t == 'Link':
            attr, kids, (url, _) = n['c']
            inner = render(kids, ctx)
            # footnote markers may not sit inside a link: move them just after it
            fns = ''.join(re.findall(FN_OPEN + r'\d+' + FN_CLOSE, inner))
            inner = re.sub(FN_OPEN + r'\d+' + FN_CLOSE, '', inner)
            if url.startswith('#M_'):
                out.append(f'<a class="mention" href="book.html#{url[1:]}">{inner}</a>')
            elif url.startswith('#'):
                pid = anchor_to_pid.get(url[1:])
                if pid:
                    out.append(f'<a class="person" href="people.html#{pid}" data-person="{pid}">{inner}</a>')
                else:
                    out.append(inner)  # internal back-link (People section); not used in diary text
            else:
                out.append(f'<a href="{html.escape(url)}" rel="noopener">{inner}</a>')
            out.append(fns)
        elif t == 'Note':
            n_no = len(footnotes) + 1
            paras = [render(p['c'], {'block': ctx.get('block')}) for p in n['c'] if p['t'] in ('Para', 'Plain')]
            ptxt = '\n'.join(plain(p['c']) for p in n['c'] if p['t'] in ('Para', 'Plain'))
            if ptxt.startswith('Transcription note'): kind = 'transcription'
            elif ptxt.startswith("Claude's note") or ptxt.startswith('Claude’s note'): kind = 'claude'
            elif 'Claude note' in ptxt: kind = 'sam+claude'
            else: kind = 'sam'
            footnotes.append({'n': n_no, 'kind': kind, 'html': ''.join(f'<p>{p}</p>' for p in paras), 'text': ptxt,
                              'block': ctx.get('block')})
            out.append(f'{FN_OPEN}{n_no}{FN_CLOSE}')
        elif t in ('Quoted',):
            q = '“' if n['c'][0]['t'] == 'DoubleQuote' else '‘'
            qe = '”' if q == '“' else '’'
            out.append(q + render(n['c'][1], ctx) + qe)
        else:
            raise SystemExit(f'Unhandled inline {t}')
    return ''.join(out)

PAGE_RE = re.compile(r'[\[(]P\.\s?(\d+)(' + FN_OPEN + r'\d+' + FN_CLOSE + r')?[\])]')

def decorate(h):
    """Add display classes for the transcription conventions. Characters are unchanged."""
    def pb(m):
        fn = m.group(2) or ''
        return f'<span class="pb" data-page="{m.group(1)}" role="separator" aria-label="Page {m.group(1)}"></span>{fn}'
    h = PAGE_RE.sub(pb, h)
    h = re.sub(r'\[illegible\]', '<span class="illegible">[illegible]</span>', h)
    h = re.sub(r'\[sic\]', '<span class="sic">[sic]</span>', h)
    h = re.sub(r'\[([^\[\]<>' + FN_OPEN + r']*\?)\]', r'<span class="guess" title="Best guess at a hard-to-read word">[\1]</span>', h)
    h = re.sub(r'\[((?:small sketch|drawing)[^\[\]<>]*)\]', r'<span class="sketch">[\1]</span>', h)
    h = re.sub(FN_OPEN + r'(\d+)' + FN_CLOSE, r'<sup class="fn" id="fnref-\1"><a href="#fn-\1" data-fn="\1">\1</a></sup>', h)
    return h

def pages_in(h):
    return [int(p) for p in re.findall(r'data-page="(\d+)"', h)]

def text_of(h):
    """Plain text from rendered html: tags removed, page breaks restored as [P. n], notes dropped."""
    h = re.sub(r'<span class="sr-only">.*?</span>', '', h)
    h = re.sub(r'<sup class="fn".*?</sup>', '', h)
    h = re.sub(r'<span class="pb" data-page="(\d+)"[^>]*></span>', r'[P. \1]', h)
    h = re.sub(r'<br>', '\n', h)
    return html.unescape(re.sub(r'<[^>]+>', '', h))

# ---------- date table: block index -> (start, end, label as Dods wrote it)
D = lambda m, d, y=1885: date(y, m, d).isoformat()
DATES = {
    21: (D(12, 5, 1884), None), 25: (D(12, 6, 1884), None), 27: (D(12, 7, 1884), None), 29: (D(12, 8, 1884), None),
    36: (D(1, 19), None), 38: (D(1, 21), None), 43: (D(1, 22), None), 46: (D(1, 23), None), 48: (D(1, 24), None),
    54: (D(1, 25), None), 58: (D(1, 26), None), 61: (D(1, 27), None), 66: (D(1, 28), None), 68: (D(1, 30), None),
    73: (D(1, 31), None), 76: (D(2, 1), None), 79: (D(2, 2), None), 87: (D(2, 3), None), 91: (D(2, 4), None),
    93: (D(2, 5), None), 96: (D(2, 6), None), 101: (D(2, 7), None), 103: (D(2, 8), None), 105: (D(2, 9), None),
    109: (D(2, 10), None), 111: (D(2, 11), None), 120: (D(2, 15), None), 122: (D(2, 16), None), 125: (D(2, 17), None),
    127: (D(2, 18), None), 130: (D(2, 19), None), 132: (D(2, 20), None), 137: (D(2, 21), None), 140: (D(2, 22), None),
    143: (D(2, 23), None), 146: (D(2, 24), None), 149: (D(2, 25), None), 152: (D(2, 26), None), 156: (D(2, 27), None),
    159: (D(2, 28), None), 162: (D(3, 1), None), 164: (D(3, 2), None), 166: (D(3, 3), None), 169: (D(3, 4), None),
    171: (D(3, 5), None), 175: (D(3, 6), D(3, 11)), 178: (D(3, 12), None), 181: (D(3, 13), None), 183: (D(3, 14), None),
    185: (D(3, 15), D(3, 18)), 187: (D(3, 19), D(3, 23)), 190: (D(3, 24), None), 195: (D(3, 25), None),
    197: (D(3, 26), None), 199: (D(3, 27), None), 203: (D(3, 28), D(4, 1)), 204: (D(4, 2), None), 207: (D(4, 3), None),
    209: (D(4, 4), None), 214: (D(4, 5), None), 217: (D(4, 6), None), 220: (D(4, 7), None), 222: (D(4, 8), None),
    224: (D(4, 9), None), 227: (D(4, 10), None), 229: (D(4, 11), None), 232: (D(4, 12), None), 234: (D(4, 13), None),
    236: (D(4, 14), D(4, 19)), 238: (D(4, 20), D(4, 26)), 240: (D(4, 29), D(4, 30)), 243: (D(5, 3), None),
    246: (D(5, 4), None), 253: (D(5, 10), None), 255: (D(5, 17), None),
}
INLINE_DATE = {185: '15th/18th', 203: '28th March to 1st April'}  # date opens a paragraph of text
UNDATED = {
    18: ('title-page', None, None, 'Title page, signed and dated 4 December 1884.'),
    32: ('hobart', D(1, 10), D(1, 16), 'Undated. Written at Hobart, where the Ionic called on the way out, in the days before the 19 January entry.'),
    113: ('oamaru', D(2, 12), D(2, 14), 'Pages 40 and 41 are missing. This fragment comes from the journey north from Otago to Christchurch, some time between 12 and 14 February 1885.'),
    259: ('thoughts-on-moving', None, None, 'Undated notes at the end of the diary.'),
}

start = next(i for i, bl in enumerate(B) if bl['t'] == 'Header' and plain(bl['c'][2]) == '[England]')
end = next(i for i, bl in enumerate(B) if bl['t'] == 'Header' and bl['c'][0] == 1 and 'People' in plain(bl['c'][2]))

blocks, entries = [], []
section = None
cur_entry = None
cur_page = None
def new_entry(eid, ds, de, label, note, i):
    global cur_entry
    cur_entry = {'id': eid, 'date_start': ds, 'date_end': de, 'label': label, 'date_note': note,
                 'section': section['id'], 'heading': section['heading'], 'pages': [], 'blocks': []}
    entries.append(cur_entry)

for i in range(start, end):
    bl = B[i]
    if bl['t'] == 'Header':
        heading = plain(bl['c'][2]).strip()
        if not heading: continue
        section = {'id': bl['c'][1][0], 'heading': heading}
        blocks.append({'i': i, 'type': 'heading', 'section': section['id'], 'html': esc(heading), 'text': heading,
                       'entry': None, 'pages': [cur_page] if cur_page else []})
        if i in UNDATED:
            eid, ds, de, note = UNDATED[i]
            new_entry(eid, ds, de, None, note, i)
        continue
    if bl['t'] != 'Para':
        raise SystemExit(f'Unexpected block {bl["t"]} at {i}')
    if i in UNDATED:
        eid, ds, de, note = UNDATED[i]
        new_entry(eid, ds, de, None, note, i)
    raw = render(bl['c'], {'block': i})
    h = decorate(raw)
    t = plain(bl['c'])
    btype = 'para'
    if i in DATES and i not in INLINE_DATE:
        btype = 'date'
    elif re.fullmatch(r'\s*[\[(]P\.\s?\d+' + '[\\])]?' + r'\s*', t) or PAGE_RE.fullmatch(raw.strip()):
        btype = 'page'
    elif t.strip() in ('—',):
        btype = 'rule'
    elif t.strip() in ('[P. 40-41 MISSING]', '[New page]', '[END]'):
        btype = 'editorial'
        h = f'<span class="ed">{h}</span>'
    if i in DATES:
        ds, de = DATES[i]
        label = INLINE_DATE.get(i, t.strip())
        eid = ds if de is None else f'{ds}_{de}'
        if any(e['id'] == eid for e in entries): eid += '-b'   # the two 13ths of April
        new_entry(eid, ds, de, label, None, i)
    pg = pages_in(h)
    pages = ([cur_page] if cur_page and btype not in ('page',) else []) + pg
    if pg: cur_page = pg[-1]
    if btype == 'page' and not pg:
        m = re.search(r'(\d+)', t); cur_page = int(m.group(1)); pages = [cur_page]
    blocks.append({'i': i, 'type': btype, 'section': section['id'], 'entry': cur_entry['id'] if cur_entry else None,
                   'html': h, 'text': t, 'pages': sorted(set(p for p in pages if p))})
    if cur_entry is not None:
        cur_entry['blocks'].append(i)
        for p in blocks[-1]['pages']:
            if p not in cur_entry['pages']: cur_entry['pages'].append(p)
    # check: rendered html gives back the same words
    back = text_of(h)
    want = re.sub(r'~~', '', t)
    want = PAGE_RE.sub(lambda m: f'[P. {m.group(1)}]', want)
    want = re.sub(r'[\[(]P\.\s?(\d+)[\])]', r'[P. \1]', want)
    if back.strip() != want.strip():
        print('MISMATCH at block', i, '\n  html->', back[:200], '\n  docx->', want[:200])

# entries that start before the first date paragraph of England: Dec 5th sits after title page
for e in entries:
    e['first_page'] = e['pages'][0] if e['pages'] else None

# people mentions: anchor -> block -> entry/page
blk = {b['i']: b for b in blocks}
pm = {}
for anc, bi in mentions:
    base = re.sub(r'_\d+$', '', anc)
    b = blk.get(bi)
    if not b: continue
    pm.setdefault(anc, {'anchor': anc, 'block': bi, 'entry': b['entry'], 'pages': b['pages']})

# page -> scan (pages 38 on, from page_images.md; 5-37 still to be indexed)
scans = {}
pi = open(sys.argv[4]).read() if len(sys.argv) > 4 else ''
for m in re.finditer(r'(chunk\d+)\.pdf page (\d+): left (p\d+|unnumbered[^;]*); right (p\d+|unnumbered[^\n]*|blank)', pi):
    for side, v in (('left', m.group(3)), ('right', m.group(4))):
        if v.startswith('p'):
            scans[int(v[1:])] = {'file': f'Henry Dods diary3_{m.group(1)}.pdf', 'pdf_page': int(m.group(2)), 'half': side, 'checked': True}
all_pages = sorted({p for b in blocks for p in b['pages']})
pages = [{'page': p, 'entries': sorted({b['entry'] for b in blocks if p in b['pages'] and b['entry']},
                                        key=lambda x: [e['id'] for e in entries].index(x)),
          'scan': scans.get(p)} for p in all_pages]

out = {
    'source': 'Dods full diary with people.docx (tracked changes accepted). Generated by tools/parse_diary.py; do not edit by hand.',
    'conventions': {'guess': '[word?] best guess', 'illegible': '[illegible]', 'struck': 'crossed out by Dods',
                    'pb': '[P. n] start of diary page n', 'heading': '[Place names] are Sam\'s headings'},
    'blocks': blocks, 'entries': entries, 'footnotes': footnotes, 'pages': pages,
    'people_mentions': list(pm.values()), 'missing_pages': [40, 41],
}
json.dump(out, open(f'{outdir}/diary.json', 'w'), ensure_ascii=False, indent=1)

# intro (Sam's words), blocks before England
intro = []
for i in range(0, start):
    bl = B[i]
    if bl['t'] == 'Header':
        t = plain(bl['c'][2]).strip()
        if t: intro.append({'type': 'heading', 'html': esc(t)})
    elif bl['t'] == 'Para':
        intro.append({'type': 'para', 'html': render(bl['c'], {})})
    elif bl['t'] == 'BulletList':
        items = []
        for it in bl['c']:
            for p in it:
                if p['t'] in ('Para', 'Plain'): items.append(render(p['c'], {}))
                elif p['t'] == 'BlockQuote':
                    items += [render(q['c'], {}) for q in p['c'] if q['t'] in ('Para', 'Plain')]
        intro.append({'type': 'list', 'items': items})
intro = [x for x in intro if not (x['type'] == 'para' and not x['html'].strip())]
json.dump(intro, open(f'{outdir}/intro.json', 'w'), ensure_ascii=False, indent=1)

# ---------- People section, rendered from the docx (Sam's edits there win over people.json)
pstart = end
pblocks = []
def render_block(bl):
    if bl['t'] in ('Para', 'Plain'): return '<p>' + render(bl['c'], {}) + '</p>'
    if bl['t'] == 'BulletList':
        return '<ul>' + ''.join('<li>' + ''.join(render_block(p) for p in it) + '</li>' for it in bl['c']) + '</ul>'
    if bl['t'] == 'BlockQuote': return ''.join(render_block(p) for p in bl['c'])
    if bl['t'] == 'Header': return '<h3>' + render(bl['c'][2], {}) + '</h3>'
    return ''
people_intro, people_out, cur = [], [], None
fn_before = len(footnotes)
for i in range(pstart + 1, len(B)):
    bl = B[i]
    if bl['t'] == 'Header' and bl['c'][0] <= 2:
        if bl['c'][0] == 1: break
        anc = bl['c'][1][0]
        pid = anchor_to_pid.get(anc)
        base = next((p for p in people if p['id'] == pid), {})
        cur = {'id': pid, 'heading_html': render(bl['c'][2], {}), 'label': base.get('label'),
               'full_name': base.get('full_name'), 'html': ''}
        people_out.append(cur); continue
    h = render_block(bl)
    if cur is None: people_intro.append(h)
    else: cur['html'] += h
people_notes = footnotes[fn_before:]
del footnotes[fn_before:]
json.dump({'intro_html': ''.join(people_intro), 'review_note': 'These entries were researched in 2026 by Claude (Anthropic\'s AI) and have not yet been reviewed, so some identifications may be wrong.',
           'people': people_out, 'notes': people_notes}, open(f'{outdir}/people.json', 'w'), ensure_ascii=False, indent=1)

print(f'people {len(people_out)}, people-section notes {len(people_notes)}')
print(f'blocks {len(blocks)}, entries {len(entries)}, footnotes {len(footnotes)}, pages {len(pages)}, '
      f'people mentions {len(pm)}, unmapped people anchors {[a for a,p in anchor_to_pid.items() if not p]}')
