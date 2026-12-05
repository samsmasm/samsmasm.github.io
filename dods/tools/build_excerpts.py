#!/usr/bin/env python3
"""Build dods/data/excerpts.json from tools/excerpts_src.py, checking every quote against data/diary.json.
Run from dods/: python3 tools/build_excerpts.py"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from excerpts_src import EXCERPTS
d = json.load(open('data/diary.json'))
places = {p['id'] for p in json.load(open('data/places.json'))}
E = {e['id']: e for e in d['entries']}
PG = re.compile(r'[\[(]P\.\s?(\d+)(?:\]|\))')
out, bad = [], []
for pid, q in EXCERPTS:
    if pid not in places: bad.append(('no place', pid)); continue
    b = next((b for b in d['blocks'] if q in b['text']), None)
    if not b: bad.append(('not in transcription', q[:60])); continue
    i = b['text'].index(q)
    before = PG.findall(b['text'][:i])
    pages = [int(before[-1]) if before else b['pages'][0]] + [int(x) for x in PG.findall(q)]
    e = E.get(b['entry'])
    out.append({'place': pid, 'quote': q, 'match': PG.sub('', q).replace('~~', ''), 'block': b['i'], 'entry': b['entry'],
                'date_start': e['date_start'] if e else None, 'date_end': e['date_end'] if e else None, 'pages': pages,
                'words': len(PG.sub('', q).split())})
if bad:
    for x in bad: print('PROBLEM', x)
    sys.exit(1)
json.dump({'note': "Excerpts for the map panel, chosen by Claude (stage 2, revised 5 December 2026 after Sam's feedback). Edit tools/excerpts_src.py and rerun tools/build_excerpts.py. quote = exact transcription text; match = the same without page markers and strike marks, used to find it in the rendered html.",
           'excerpts': out}, open('data/excerpts.json', 'w'), ensure_ascii=False, indent=1)
print(len(out), 'excerpts')
