#!/usr/bin/env python3
"""Owner (ownerhooks.com) και Gamakatsu (gamakatsu.com) αγκίστρια → tools/tackle-data/owner.json, gamakatsu.json

Πηγή: tk-owner.json / tk-gamakatsu.json από τον browser (WooCommerce /wp-json/wc/store/products: όνομα,
κατηγορίες, χαρακτηριστικό Size και τεμάχια ανά συσκευασία). Ένα στοιχείο ανά μέγεθος (ζήτημα Dinos 29/11).
Οι μολυβοκεφαλές (Ultrahead, Jig Heads) μπαίνουν ως τεχνητά «Ζόκα / jig head» με το βάρος (oz → g)·
οι κρίκοι της Owner ως αξεσουάρ με την αντοχή. Ρούχα, κουτιά, εργαλεία και τεχνητά Cultiva δεν μπαίνουν.
Χρήση: python3 hooks_wc.py Owner tk-owner.json ../owner.json
"""
import json, re, sys, html

OZ, LB = 28.349523125, 0.45359237
SKIP = r'clothing|shirts|hats|storage|gear|knives|stickers|edc|tools|misc|cultiva|closeouts|sun|bags'
HEAD = r'ultraheads|jig-heads'
CAT_SPEC = [('circle', 'circle hook'), ('treble', 'treble hook'), ('assist', 'assist hook'), ('jig-hooks', 'jig hook'), ('drop-shot', 'drop shot hook'),
            ('fly', 'fly hook'), ('worm|bass|heavy-cover|finesse', 'worm / bass hook'), ('saltwater|ssw', 'saltwater hook'), ('sabiki', 'sabiki rig')]


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def frac(s):
    s = s.strip()
    m = re.match(r'^(\d+)[- ](\d+)/(\d+)$', s)
    if m: return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.match(r'^(\d+)/(\d+)$', s)
    if m: return int(m.group(1)) / int(m.group(2))
    try: return float(s)
    except ValueError: return None


def hook_key(s):
    m = re.match(r'#?\s*(\d+(?:\.\d+)?)(/0)?', s.strip())
    if not m: return (2, s)
    v = float(m.group(1))
    return (1, v) if m.group(2) else (0, -v)


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def main(brand, src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for x in data:
        cats = ' '.join(x['cats'])
        if re.search(SKIP, cats) and not re.search(r'hook|head|terminal|ring', cats): continue
        name = clean(x['name']).replace('–', '-')
        A = {a: [clean(t) for t in v] for a, v in x['attrs']}
        sizes = next((v for k, v in A.items() if re.search(r'size', k, re.I) and not re.search(r'japanese', k, re.I)), [])
        if not sizes: continue
        pack = next((v for k, v in A.items() if re.search(r'qty|pack', k, re.I)), [])
        if re.search(r'split ring|solid ring', name, re.I):
            for s in sizes:
                m = re.match(r'#?\s*(\d+)\s*-\s*(\d+)\s*lb', s.replace('# ', '#'))
                if not m: continue
                nm = '%s #%s' % (name, m.group(1))
                if nm.lower() in seen: continue
                seen.add(nm.lower())
                rows.append(['acc', brand, nm, {'model': brand + ' ' + nm, 'spec': 'split ring · %s lb (%s kg)' % (m.group(2), g(round(int(m.group(2)) * LB, 1))), 'kind': 'ring'}])
            continue
        is_head = re.search(HEAD, cats) or re.search(r'\bhead\b', name, re.I)
        for s in sorted(set(sizes), key=hook_key):
            if is_head:
                m = re.match(r'^(#?\s*\d+(?:/0)?)\s*[- ]\s*(\d+(?:[- ]\d+)?/\d+|\d+(?:\.\d+)?)\s*oz', s.replace('# ', '#') + ('oz' if 'oz' not in s else ''))
                if not m: continue
                hk, oz = m.group(1).replace(' ', ''), frac(m.group(2).replace(' ', '-'))
                if not oz: continue
                w = round(oz * OZ, 1)
                nm = '%s %s %sg' % (name, hk, g(w).replace(',', '.'))
                if nm.lower() in seen: continue
                seen.add(nm.lower())
                rows.append(['lure', brand, nm, {'model': brand + ' ' + nm, 'spec': 'jig head · hook %s · %s oz' % (hk, m.group(2)), 'kind': 'head', 'w': [w]}])
                continue
            sz = s.replace('# ', '#').strip()
            if not re.match(r'^#?\d', sz) or re.search(r'lb|oz|pack', sz, re.I): continue
            sz = sz if sz.startswith('#') or '/' in sz else '#' + sz
            nm = '%s %s' % (name, sz)
            if nm.lower() in seen: continue
            seen.add(nm.lower())
            sp = next((t for p, t in CAT_SPEC if re.search(p, cats + ' ' + name.lower())), 'hook')
            if pack and len(set(pack)) == 1: sp += ' · %s pcs' % pack[0]
            rows.append(['hook', brand, nm, {'model': brand + ' ' + nm, 'spec': sp, 'sz': [sz]}])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(brand, len(rows), dict(Counter(r[0] for r in rows)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
