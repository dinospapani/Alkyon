#!/usr/bin/env python3
"""Αξεσουάρ (στριφτάρια, παραμάνες, κρίκοι, χάντρες) από τους καταλόγους κατασκευαστών που ήδη έχουμε
→ tools/tackle-data/acc-owner.json, acc-mustad.json, acc-daiwa-eu.json

Πηγές (ίδια dumps με τους άλλους converters):
- tk-owner.json (ownerhooks.com, κατηγορία accessories): μέγεθος και αντοχή «# 4 - 70 lb.»
- tk-mustad.json (mustad-fishing.com/eu): πίνακας Reference/Size
- tk-daiwa-eu.json (daiwa.com/scandinavia, Terminal tackle): SIZE/STRENGTH
lb → kg. Ένα στοιχείο ανά μέγεθος. Χωρίς τιμές.
Χρήση: python3 accessories.py <tk-owner.json> <tk-mustad.json> <tk-daiwa-eu.json> <φάκελος tools/tackle-data>
"""
import json, os, re, sys

LB = 0.45359
LABEL = {'swivel': 'swivel', 'snap': 'snap', 'ring': 'split / solid ring', 'beads': 'beads', 'sinker': 'sinker'}


def clean(s):
    return re.sub(r'\s+', ' ', (s or '').replace('&#8211;', '–').replace('&amp;', '&')).strip()


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


def kind_of(name):
    n = name.lower()
    if 'swivel' in n and 'snap' not in n: return 'swivel'
    if 'snap' in n: return 'snap'
    if re.search(r'\bring', n) and 'plier' not in n and 'tool' not in n: return 'ring'
    if 'bead' in n: return 'beads'
    return None


def emit(rows, seen, brand, kind, name, extra):
    k = name.lower()
    if k in seen: return
    seen.add(k)
    rows.append(['acc', brand, name, {'model': brand + ' ' + name, 'spec': ' · '.join([LABEL[kind]] + [e for e in extra if e]), 'kind': kind}])


def strength(s):
    m = re.search(r'(\d+(?:\.\d+)?)\s*lbs?', s or '', re.I)
    if m: return '%s lb (%s kg)' % (g(float(m[1])), g(round(float(m[1]) * LB, 1)))
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*kg', s or '', re.I)
    return (g(float(m[1].replace(',', '.'))) + ' kg') if m else ''


def owner(src):
    rows, seen = [], set()
    for p in json.load(open(src, encoding='utf-8')):
        if 'accessories' not in p['cats']: continue
        name = clean(p['name'])
        k = kind_of(name)
        if not k: continue
        A = {a[0]: a[1] for a in p['attrs']}
        sizes = A.get('Size - Rating') or A.get('Size') or []
        for s in sizes:
            m = re.match(r'\s*(X+\s*)?#?\s*(\d+(?:\.\d+)?)', s)
            if not m:
                emit(rows, seen, 'Owner', k, name + ' ' + clean(s.split('lb')[0]).rstrip(' -'), [strength(s)])
                continue
            sz = '#' + m[2]
            emit(rows, seen, 'Owner', k, '%s %s' % (name, sz), [sz, strength(s)])
    return rows


def mustad(src):
    rows, seen = [], set()
    for p in json.load(open(src, encoding='utf-8')):
        name = clean(p['name'])
        k = kind_of(name)
        if not k or 'leader' in name.lower() or 'rig' in name.lower() or not p.get('tables'): continue
        t = p['tables'][0]
        hdr = t[0]
        if 'Size' not in hdr: continue
        i = hdr.index('Size')
        for r in t[1:]:
            s = clean(r[i]) if i < len(r) else ''
            if not s: continue
            sz = s if re.search(r'mm|^[SMLX]+$', s) else '#' + s
            emit(rows, seen, 'Mustad', k, '%s %s' % (name, sz), [sz])
    return rows


def daiwa(src):
    rows, seen = [], set()
    for p in json.load(open(src, encoding='utf-8')):
        T = clean(p['title'].split('(')[0])
        k = kind_of(T)
        if not k: continue
        base = ' '.join(w.capitalize() if len(w) > 2 else w for w in T.split())
        for t in p['tables']:
            if len(t) < 2: continue
            hdr = [h.upper() for h in t[0]]
            for r in t[1:]:
                d = dict(zip(hdr, [clean(c) for c in r]))
                sz = d.get('SNAP SIZE') or d.get('SIZE') or ''
                if not sz: continue
                emit(rows, seen, 'Daiwa', k, '%s %s' % (base, sz.lower() if sz.isupper() and len(sz) > 2 else sz), [sz, strength(d.get('STRENGTH', ''))])
    return rows


def write(path, rows):
    with open(path, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(os.path.basename(path), len(rows))


if __name__ == '__main__':
    o, m, d, out = sys.argv[1:5]
    write(os.path.join(out, 'acc-owner.json'), owner(o))
    write(os.path.join(out, 'acc-mustad.json'), mustad(m))
    write(os.path.join(out, 'acc-daiwa-eu.json'), daiwa(d))
