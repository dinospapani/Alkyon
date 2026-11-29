#!/usr/bin/env python3
"""PENN (pennfishing.com) και Abu Garcia (abugarcia.com) → tools/tackle-data/penn.json, abu-garcia.json

Πηγή: tk-penn.json / tk-abugarcia.json από τον browser (Shopify products.json για τη λίστα και οι πίνακες
«Model Number …» κάθε σελίδας). Τα δύο sites είναι της Pure Fishing με τον ίδιο πίνακα.
Μονάδες ΗΠΑ → μετρικές: ft → m, oz → g, lb drag → kg, yd → m. Η χωρητικότητα braid δίνεται σε lb (όχι PE),
άρα μπαίνει μόνο στην περιγραφή, όχι στο cap. Το βάρος μουλινέ δεν υπάρχει στον πίνακα και δεν μπαίνει.
Χρήση: python3 purefishing.py PENN tk-penn.json ../penn.json
"""
import json, re, sys

OZ, LB, YD = 28.349523125, 0.45359237, 0.9144


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def frac(s):
    s = s.strip()
    m = re.match(r'^(\d+)\s*[- ]\s*(\d+)/(\d+)$', s)
    if m: return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.match(r'^(\d+)/(\d+)$', s)
    if m: return int(m.group(1)) / int(m.group(2))
    try: return float(s)
    except ValueError: return None


def ftin(s):
    m = re.match(r"\s*(\d+)\s*['’′]\s*(?:(\d+(?:\.\d+)?)\s*[\"”″])?", s or '')
    return (int(m.group(1)) * 12 + float(m.group(2) or 0)) * 0.0254 if m else None


def oz_rng(s):
    s = clean(s).lower().replace('oz', '').replace('–', '-').strip()
    if not s: return None
    parts = re.split(r'\s+-\s+|-(?=\d+(?:/\d+)?$)|(?<=\d)-(?=\d)', s) if ' - ' in s else re.split(r'-(?=[\d])', s, maxsplit=1)
    v = [frac(p) for p in parts if p.strip()]
    v = [x for x in v if x]
    if len(v) == 2 and v[0] <= v[1]: return (round(v[0] * OZ, 1), round(v[1] * OZ, 1))
    if len(v) == 1: return (round(v[0] * OZ, 1), round(v[0] * OZ, 1))
    return None


def base_name(t):
    t = re.sub(r'[®™]', '', t)
    t = re.sub(r'\s*\((Prior Gen|New)\)', '', t, flags=re.I)
    t = re.sub(r'\s+(Spinning|Conventional|Casting|Baitcast|Low Profile|Lever Drag|Star Drag|Jigging|Inshore|Surf)?\s*(Reel|Rod)s?( Kit)?$', '', t, flags=re.I)
    return clean(t)


def main(brand, src, dst):
    data = json.load(open(src, encoding='utf-8'))['out']
    rows, seen = [], set()
    for x in data:
        typ = x['type']
        kind = 'reel' if 'Reel' in typ else 'rod' if 'Rod' in typ else None
        if not kind: continue
        base = base_name(x['title'])
        for t in x['tables']:
            if not t or 'Model Number' not in ' '.join(t[0]): continue
            hdr = [clean(h) for h in t[0]]
            for r in t[1:]:
                r = [clean(c) for c in r]
                if len(r) < len(hdr) - 1: continue
                d = dict(zip(hdr, r))
                code = d.get('Model Number', '')
                if not code: continue
                if kind == 'reel':
                    size = d.get('Reel Size', '')
                    nm = base + ' ' + (size or code)
                    spec = []
                    gr = re.search(r'\d+(?:\.\d+)?:1', d.get('Gear Ratio', ''))
                    if gr: spec.append(gr.group().replace('.', ','))
                    braid = d.get('Braid Capacity (yds/lbs)', '')
                    bc = re.findall(r'(\d+)\s*/\s*(\d+)', braid)
                    if bc: spec.append('braid ' + ', '.join('%d m/%s lb' % (round(int(a) * YD), b) for a, b in bc[:3]))
                    o = {'model': brand + ' ' + nm, 'spec': ' · '.join(spec)}
                    rt = d.get('Retrieve', '').lower()
                    if 'right' in rt and 'left' in rt: o['hand'] = 'LR'
                    elif 'left' in rt: o['hand'] = 'L'
                    elif 'right' in rt: o['hand'] = 'R'
                    dm = re.search(r'(\d+(?:\.\d+)?)\s*lb', d.get('Max Drag', ''), re.I)
                    if dm: o['drag'] = round(float(dm.group(1)) * LB, 1)
                    if 'LH' in code.upper() or code.upper().endswith('L') and o.get('hand') != 'LR': pass
                else:
                    nm = base + ' ' + code
                    spec = []
                    ln = ftin(d.get('Rod Length', ''))
                    if ln: spec.append(g(round(ln, 2)) + ' m')
                    if d.get('Rod Power'): spec.append(d['Rod Power'].lower())
                    if d.get('Rod Action'): spec.append(d['Rod Action'].lower())
                    if 'Spinning' in typ: spec.append('spinning')
                    elif 'Casting' in typ: spec.append('casting')
                    o = {'model': brand + ' ' + nm, 'spec': ' · '.join(spec)}
                    lw = oz_rng(d.get('Lure Rating', ''))
                    if lw: o['lw'] = [lw[0], lw[1]]
                    T = (x['title'] + ' ' + x['handle']).lower()
                    o['tech'] = 'jig' if 'jig' in T else 'pop' if 'popping' in T else 'cast'
                key = kind + '|' + nm.lower()
                if key in seen: continue
                seen.add(key)
                rows.append([kind, brand, nm, o])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(brand, len(rows), dict(Counter(r[0] for r in rows)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
