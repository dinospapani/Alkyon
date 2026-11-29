#!/usr/bin/env python3
"""PowerPro (fishshop.shimano.com, το κατάστημα της Shimano Βορείου Αμερικής) → tools/tackle-data/powerpro.json

Πηγή: tk-powerpro.json από τον browser (Shopify products.json: οι παραλλαγές «lb / yd/m / χρώμα»).
Ένα στοιχείο ανά αντοχή και μήκος (τα χρώματα ενώνονται). Η διάμετρος δεν δίνεται εκεί και δεν μπαίνει.
Χρήση: python3 powerpro.py tk-powerpro.json ../powerpro.json
"""
import json, re, sys

BR = 'PowerPro'
YD = 0.9144


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for p in data:
        t = re.sub(r'^PowerPro\s*', '', p['title'], flags=re.I).strip() or 'Spectra'
        t = t.title() if t.isupper() else t
        mono = 'hollow' in t.lower() or 'one shot' in t.lower()
        for v in p['variants']:
            lb = re.search(r'(\d+(?:\.\d+)?)\s*lb', v[0] or '', re.I)
            ln = v[1] or ''
            m = re.search(r'(\d+)\s*m\b', ln) or None
            yd = re.search(r'(\d+)\s*yd', ln, re.I)
            if not lb or not (m or yd): continue
            meters = int(m.group(1)) if m else round(int(yd.group(1)) * YD)
            nm = '%s %slb %dm' % (t, lb.group(1), meters)
            if nm.lower() in seen: continue
            seen.add(nm.lower())
            kg = float(lb.group(1)) * 0.45359237
            rows.append(['line', BR, nm, {'model': BR + ' ' + nm, 'spec': 'braided · %s lb (%s kg) · %d m' % (lb.group(1), g(round(kg, 1)), meters), 'qty': meters}])
    rows.sort(key=lambda r: (r[2].split(' ')[0], float(re.search(r'(\d+(?:\.\d+)?)lb', r[2]).group(1)), r[3]['qty']))
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows), sorted({r[2].rsplit(' ', 2)[0] for r in rows}))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
