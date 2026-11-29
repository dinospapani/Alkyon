#!/usr/bin/env python3
"""Varivas (varivas.co.jp/en, αγγλικές σελίδες προϊόντων) πετονιές → tools/tackle-data/varivas.json

Πηγή: tk-varivas.json από τον browser (wp-sitemap products_en και οι πίνακες Size / lb / dia.).
Ένα στοιχείο ανά νούμερο. Το μήκος καρουλιού δεν δίνεται στον πίνακα και δεν μπαίνει.
Leader / Shock Leader / Tippet → leader· τα άλλα → πετονιά. Ρούχα, εργαλεία, αγκίστρια δεν μπαίνουν.
Χρήση: python3 varivas.py tk-varivas.json ../varivas.json
"""
import json, re, sys, html

BR = 'Varivas'


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for x in data:
        t = re.sub(r'^VARIVAS\s+', '', clean(re.sub(r'【[^】]*】', '', clean(x.get('title')))), flags=re.I)
        if not re.search(r'PE|Fluoro|Nylon|Ester|Leader|Line|Braid', t, re.I) or re.search(r'Vest|Gaiter|Box|Protect|Hook|Tapered', t, re.I): continue
        mat = 'braided' if re.search(r'\bPE\b|Braid', t, re.I) else 'fluorocarbon' if re.search(r'Fluoro', t, re.I) else 'ester' if re.search(r'Ester', t, re.I) else 'nylon' if re.search(r'Nylon', t, re.I) else 'line'
        kind = 'leader' if re.search(r'Leader|Tippet', t, re.I) else 'line'
        for tab in x['tables']:
            if not tab: continue
            hdr = [clean(h).lower() for h in tab[0]]
            def ix(p): return next((i for i, h in enumerate(hdr) if re.search(p, h)), None)
            si, li, di, ki = ix(r'^size|号'), ix(r'lb'), ix(r'dia'), ix(r'strength|^kg$')
            if si is None: continue
            for r in tab[1:]:
                r = [clean(c) for c in r]
                if len(r) <= si: continue
                sz = r[si]
                if not re.match(r'^\d+(\.\d+)?$', sz): continue
                lab = ('PE ' if mat == 'braided' else '#') + sz
                nm = '%s %s' % (re.sub(r'\s*\[[^\]]*\]', '', t), lab)
                if nm.lower() in seen: continue
                seen.add(nm.lower())
                spec = [mat, lab.replace('.', ',')]
                if li is not None and len(r) > li and re.match(r'^\d', r[li]): spec.append(r[li].replace('.', ',') + ' lb')
                if ki is not None and len(r) > ki and re.match(r'^\d', r[ki]): spec.append(r[ki].replace('.', ',') + ' kg')
                if di is not None and len(r) > di and re.match(r'^\d*\.?\d+$', r[di]): spec.append(g(float(r[di])) + ' mm')
                rows.append([kind, BR, nm, {'model': BR + ' ' + nm, 'spec': ' · '.join(spec)}])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(len(rows), dict(Counter(r[0] for r in rows)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
