#!/usr/bin/env python3
"""Mustad (mustad-fishing.com/eu) αγκίστρια → tools/tackle-data/mustad.json

Πηγή: tk-mustad.json από τον browser (σελίδες του eu/sitemap.xml: όνομα από το schema Product και ο πίνακας
μεγεθών: Hook Size, διάμετρος σύρματος, άνοιγμα, μήκος σε mm). Ένα στοιχείο ανά μέγεθος.
Χρήση: python3 mustad.py tk-mustad.json ../mustad.json
"""
import json, re, sys, html

BR = 'Mustad'


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for x in data:
        nm0 = clean(re.sub(r'[®™]', '', x.get('name') or ''))
        if not nm0 or not x.get('tables') or not x['tables'][0]: continue
        t = x['tables'][0]
        hdr = [clean(h) for h in t[0]]
        si = next((i for i, h in enumerate(hdr) if re.match(r'^(Hook )?Size$', h)), None)
        if si is None: continue
        di = next((i for i, h in enumerate(hdr) if h == 'Diameter (mm)'), None)
        gi = next((i for i, h in enumerate(hdr) if h.startswith('Gap')), None)
        li = next((i for i, h in enumerate(hdr) if h == 'Length (mm)'), None)
        kind = 'treble hook' if re.search(r'treble', nm0, re.I) else 'circle hook' if re.search(r'circle', nm0, re.I) else 'assist hook' if re.search(r'assist', nm0, re.I) else 'hook'
        for r in t[1:]:
            r = [clean(c) for c in r]
            if len(r) <= si: continue
            sz = r[si]
            if not re.match(r'^\d+(/0)?$', sz): continue
            sz = sz if '/' in sz else '#' + sz
            nm = '%s %s' % (nm0, sz)
            if nm.lower() in seen: continue
            seen.add(nm.lower())
            spec = [kind]
            if di is not None and len(r) > di and r[di]: spec.append('wire ' + r[di].replace('mm', ' mm').replace('.', ','))
            if gi is not None and len(r) > gi and re.match(r'^[\d.]+', r[gi]): spec.append('gap ' + re.match(r'^[\d.]+', r[gi]).group().replace('.', ',') + ' mm')
            if li is not None and len(r) > li and r[li]: spec.append('length ' + r[li].replace('mm', ' mm').replace('.', ','))
            rows.append(['hook', BR, nm, {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'sz': [sz]}])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
