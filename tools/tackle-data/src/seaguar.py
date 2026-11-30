#!/usr/bin/env python3
"""Seaguar (seaguar.com, Shopify) → tools/tackle-data/seaguar.json

Πηγή: tk-seaguar.json από τον browser (παραλλαγές «lb · διάμετρος mm · μήκος»). Ένα στοιχείο ανά αντοχή και μήκος.
Fluorocarbon με μήκος ως 50 m → leader (shock leader)· τα υπόλοιπα → πετονιά. Smackdown, TactX, Threadlock
και PEX8 είναι πλεκτά (braided). yd → m.
Χρήση: python3 seaguar.py tk-seaguar.json ../seaguar.json
"""
import json, re, sys, html

BR = 'Seaguar'
YD = 0.9144
BRAID = r'smackdown|tactx|threadlock|pex8|braid'


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for p in data:
        title = clean(re.sub(r'[®™]|EXCLUSIVE\s+', '', p['title']))
        oi = {o: i for i, o in enumerate(p['opts'])}
        li = next((i for o, i in oi.items() if o.startswith('LB Test')), None)
        si = next((i for o, i in oi.items() if o.startswith('Spool Length')), None)
        if li is None: continue
        braid = re.search(BRAID, title, re.I)
        for v in p['variants']:
            s = v[li] or ''
            lb = re.match(r'\s*(\d+(?:\.\d+)?)\s*LB', s, re.I)
            mm = re.search(r'(\d*\.\d+|\d+(?:\.\d+)?)\s*mm', s)
            if not lb: continue
            ln = None
            if si is not None and v[si]:
                m = re.match(r'\s*(\d+)\s*(YD|YDS|Meter|M)\b', v[si], re.I)
                if m: ln = int(m.group(1)) if m.group(2).lower().startswith('m') else round(int(m.group(1)) * YD)
            kind = 'line' if braid or (ln and ln > 50) else 'leader'
            nm = '%s %slb' % (title, lb.group(1)) + (' %dm' % ln if ln else '')
            if nm.lower() in seen: continue
            seen.add(nm.lower())
            spec = ['braided' if braid else 'fluorocarbon', '%s lb (%s kg)' % (lb.group(1), ('%g' % round(float(lb.group(1)) * 0.45359237, 1)).replace('.', ','))]
            if mm: spec.append(g(float(mm.group(1))) + ' mm')
            if ln: spec.append('%d m' % ln)
            o = {'model': BR + ' ' + nm, 'spec': ' · '.join(spec)}
            if ln: o['qty'] = ln
            rows.append([kind, BR, nm, o])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(len(rows), dict(Counter(r[0] for r in rows)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
