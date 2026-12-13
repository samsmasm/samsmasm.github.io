#!/usr/bin/env python3
"""Build tracker/projects.json from tracker/projects.md for the page at /tracker.

Adds each project's last-touched date: the last git commit in its `folder`,
otherwise the date at the start of `last`, otherwise `added`. The GitHub Action
"Tracker" runs this on every push and once a day. Run by hand to check:

    python3 tracker/build.py            # write projects.json
    python3 tracker/build.py --check    # parse only, print the list
"""
import json, pathlib, re, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent
STATUSES = ['needs-work', 'works', 'check', 'idea']


def parse(text):
    projects, cur = [], None
    for line in text.splitlines():
        if line.startswith('## '):
            cur = {'name': line[3:].strip()}
            projects.append(cur)
        elif cur is not None and line.startswith('- ') and ':' in line:
            key, _, val = line[2:].partition(':')
            key, val = key.strip(), val.strip()
            if key == 'features':
                cur[key] = [f.strip() for f in val.split(';') if f.strip()]
            elif val:
                cur[key] = val
    for p in projects:
        if p.get('status') not in STATUSES:
            sys.exit(f"{p['name']}: status must be one of {', '.join(STATUSES)}")
    return projects


def last_commit(path):
    # Commits that only touch the folder's CLAUDE.md (notes, not work) don't count.
    out = subprocess.run(['git', '-C', str(SITE), 'log', '-1', '--format=%cI', '--', path,
                          f':(exclude){path.rstrip("/")}/CLAUDE.md'],
                         capture_output=True, text=True).stdout.strip()
    return out or None


def touched(p):
    if p.get('folder') and (SITE / p['folder']).exists():
        t = last_commit(p['folder'])
        if t:
            return t
    m = re.match(r'(\d{4}-\d{2}-\d{2})', p.get('last', ''))
    if m:
        return m.group(1)
    return p.get('added')


def main():
    projects = parse((HERE / 'projects.md').read_text())
    for p in projects:
        p['touched'] = touched(p)
    if '--check' in sys.argv:
        for p in projects:
            print(f"{p['status']:10} {p['touched'] or '-':26} {p['name']}")
        return
    out = json.dumps({'projects': projects}, ensure_ascii=False, indent=1) + '\n'
    (HERE / 'projects.json').write_text(out)
    print(f"{len(projects)} projects written to tracker/projects.json")


if __name__ == '__main__':
    main()
