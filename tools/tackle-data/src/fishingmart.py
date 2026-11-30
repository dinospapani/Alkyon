#!/usr/bin/env python3
"""fishing-mart.com.pl (κατάστημα, Πολωνία) → tools/tackle-data/bkk.json, ygk.json, majorcraft-lines.json

Πηγή: tk-fishingmart.json από τον browser: οι σειρές των BKK, YGK και Major Craft από τις σελίδες
«producers», με τα στοιχεία κάθε κωδικού όπως τα γράφει το κατάστημα (schema.org ProductModel).
- BKK: αγκίστρια ανά μέγεθος (το bkkhooks.com δεν δίνει μεγέθη ανά προϊόν)
- YGK, Major Craft: πετονιές και leaders ανά νούμερο: PE, διάμετρος, αντοχή, μήκος
Η διάμετρος παίρνεται από το όνομα όταν έχει περισσότερα δεκαδικά (το κατάστημα στρογγυλεύει στα 0,01).
lb → kg. Χρώματα ενώνονται. Τιμές, φωτογραφίες και περιγραφές δεν μπαίνουν.
Χρήση: python3 fishingmart.py tk-fishingmart.json <φάκελος tools/tackle-data>
"""
import json, os, re, sys
from collections import Counter

OUT = {'BKK': 'bkk.json', 'YGK': 'ygk.json', 'Major Craft': 'majorcraft-lines.json'}
ROWS = {b: [] for b in OUT}
SEEN = set()


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


def add(brand, kind, name, d):
    name = clean(name)
    k = brand + '|' + kind + '|' + name.lower()
    if k in SEEN:
        return
    SEEN.add(k)
    d = {x: v for x, v in d.items() if v not in (None, '', [])}
    ROWS[brand].append([kind, brand, name, dict([('model', brand + ' ' + name)] + list(d.items()))])


def series_name(s, brand):
    n = clean(s['crumbs'][-1] if s.get('crumbs') else s['title'].split(' - ')[0])
    n = re.sub(r'^' + re.escape(brand) + r'\s+', '', n, flags=re.I)
    n = re.sub(r'^(Braided lines|Hooks)\s+', '', n, flags=re.I)
    return clean(n)


def hook_size(s):
    s = clean(s).lstrip('#')
    if re.fullmatch(r'\d+/0', s): return s
    if re.fullmatch(r'\d+', s): return '#' + s
    return None


def bkk(s):
    ser = series_name(s, 'BKK')
    ser = ' '.join(w.capitalize() if w.isupper() and len(w) > 3 and not re.search(r'\d', w) else w for w in ser.split())
    cat = (s['crumbs'][3] if len(s['crumbs']) > 3 else '').lower()
    for it in s['items']:
        a = it['attrs']
        sz = hook_size(a.get('Size', ''))
        if not sz:
            continue
        n = it['name'].lower()
        if 'treble' in n or ('treble' in cat and 'double' not in n and 'double' not in a.get('Additional features', '')):
            spec = 'treble hook'
        elif 'double' in n or 'double' in a.get('Additional features', ''):
            spec = 'double hook'
        elif 'stinger' in n or 'trigger' in n:
            spec = 'stinger rig'
        elif 'worm' in n or 'dropshot' in n:
            spec = 'worm hook' if 'worm' in n else 'drop shot hook'
        else:
            spec = 'hook'
        if a.get('Type of hook') == 'barbless':
            spec += ' · barbless'
        add('BKK', 'hook', ser + ' ' + sz, {'spec': spec, 'sz': [sz]})


def kg_of(it):
    a, n = it['attrs'], it['name']
    for k in ('Strength kg', 'Strength'):
        m = re.match(r'([\d.]+)\s*kg', a.get(k, ''))
        if m: return float(m[1]), None
    m = re.search(r'([\d.]+)\s*kgf?\b', n, re.I)
    if m: return float(m[1]), None
    lb = None
    for k in ('Strength lb', 'Strength'):
        m = re.match(r'([\d.]+)\s*lb', a.get(k, ''))
        if m: lb = float(m[1]); break
    if lb is None:
        m = re.search(r'([\d.]+)\s*lb', n, re.I)
        if m: lb = float(m[1])
    return (round(lb * 0.45359, 1), lb) if lb else (None, None)


def line(s, brand):
    ser = series_name(s, brand)
    cat = (s['crumbs'][3] if len(s['crumbs']) > 3 else '').lower()
    for it in s['items']:
        a, n = it['attrs'], it['name']
        pe = re.search(r'#\s*(\d+(?:\.\d+)?)', n)
        pe = float(pe[1]) if pe else None
        dm = re.search(r'(\d?\.\d+)\s*mm', n)
        dia = float(dm[1]) if dm else (float(re.match(r'[\d.]+', a['Diameter'])[0]) if a.get('Diameter') else None)
        L = re.match(r'([\d.]+)\s*m', a.get('Length', ''))
        L = round(float(L[1])) if L else None
        kg, lb = kg_of(it)
        if not (pe or dia):
            continue
        fluoro = 'fluoro' in (cat + n).lower()
        mono = 'monofilament' in (cat + n).lower()
        mat = 'fluorocarbon' if fluoro else ('monofilament' if mono else 'braided')
        x = re.search(r'\b(?:W?X|P-1 ?)(\d)\b', ser)
        kind = 'leader' if ('leader' in (ser + n).lower() or (fluoro and L and L <= 100)) else 'line'
        spec = [mat + (' ' + x[1] if mat == 'braided' and x else '')]
        if pe: spec.append(('PE ' if mat == 'braided' else '#') + g(pe))
        if lb: spec.append('%s lb (%s kg)' % (g(lb), g(kg)))
        elif kg: spec.append(g(kg) + ' kg')
        if dia: spec.append(g(dia) + ' mm')
        if L: spec.append('%d m' % L)
        nm = ser + (' PE ' + g(pe) if pe and mat == 'braided' else (' #' + g(pe) if pe else '')) + (' %d m' % L if L else '')
        o = {'spec': ' · '.join(spec)}
        if L: o['qty'] = L
        add(brand, kind, nm, o)


def main(src, outdir):
    for s in json.load(open(src, encoding='utf-8')):
        if s.get('err') or not s.get('items'):
            continue
        if s['brand'] == 'BKK':
            bkk(s)
        else:
            line(s, s['brand'])
    for b, f in OUT.items():
        rows = ROWS[b]
        with open(os.path.join(outdir, f), 'w', encoding='utf-8') as fo:
            fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
        print(b, len(rows), dict(Counter(r[0] for r in rows)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
