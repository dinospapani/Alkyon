#!/usr/bin/env python3
"""Molix: «Weight: … / Length: …» από το τέλος του κειμένου κάθε σελίδας (tk-molix.json, molix.com) → fill/molix-text.json
Μόνο για γραμμές του molix.json χωρίς αριθμούς. oz/in → g/mm όταν η σελίδα δεν γράφει μετρικά.
Χρήση: python3 molix_text.py <tk-molix.json> <tools/tackle-data>"""
import json, os, re, sys
from fractions import Fraction
NUMK = ('w', 'lw', 'pe', 'drag', 'cap', 'sz', 'qty')
has = lambda d: d and (any(d.get(k) is not None for k in NUMK) or re.search(r'\d', d.get('spec', '')))
norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()
def frac(s):
    s = s.strip().replace('.', ' ').replace('-', ' ')
    try: return float(sum(Fraction(p) for p in s.split()))
    except (ValueError, ZeroDivisionError): return None
def grams(seg):
    g = [float(x.replace(',', '.')) for x in re.findall(r'(\d+(?:[.,]\d+)?)\s*g\b', seg)]
    if g: return sorted(set(g))
    oz = [frac(x) for x in re.findall(r'(\d+(?:[ .-]\d+/\d+|/\d+)?)\s*oz', seg)]
    return sorted(set(round(x * 28.3495, 1) for x in oz if x)) or None
def mm(seg):
    c = re.findall(r'(\d+(?:[.,]\d+)?)\s*cm\b', seg)
    if c: return sorted(set(round(float(x.replace(',', '.')) * 10) for x in c))
    m = re.findall(r'(\d+)\s*mm\b', seg)
    if m: return sorted(set(int(x) for x in m))
    i = [frac(x) for x in re.findall(r'(\d+(?:[ .-]\d+/\d+|/\d+)?)\s*(?:in\b|inch|")', seg)]
    return sorted(set(round(x * 25.4) for x in i if x)) or None
def main(src, td):
    pages = json.load(open(src, encoding='utf-8'))
    rows = json.load(open(os.path.join(td, 'molix.json'), encoding='utf-8'))
    out = {}
    for k, b, m, *rest in rows:
        if has(rest[0] if rest else None) or k != 'lure': continue
        nm = norm(m)
        cand = [p for p in pages if norm(p['u'].rstrip('/').split('/')[-1].replace('-', ' ')) == nm]
        if len(cand) != 1: continue
        t = re.sub(r'\s+', ' ', cand[0]['b'])
        i = max(t.rfind('Weight'), t.rfind('Length'))
        if i < 0 or len(t) - i > 160: continue   # μόνο τα στοιχεία στο τέλος της σελίδας
        tail = t[max(0, i - 120):]
        wseg = re.search(r'Weight\s*:?\s*(.*?)(?=Length|$)', tail)
        lseg = re.search(r'Length\s*:?\s*(.*?)(?=Weight|$)', tail)
        W = grams(wseg[1]) if wseg else None
        L = mm(lseg[1]) if lseg else None
        p, add = {}, []
        if L: add.append('/'.join(map(str, L)) + ' mm')
        if W:
            add.append('/'.join(('%g' % x).replace('.', ',') for x in W) + ' g'); p['w'] = W
        if add: p['add'] = ' · '.join(add); out['%s|%s|%s' % (k, b, m)] = p
    with open(os.path.join(td, 'fill', 'molix-text.json'), 'w', encoding='utf-8') as f:
        f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + '\n')
    print('%d Molix rows from page texts' % len(out))
if __name__ == '__main__': main(*sys.argv[1:3])
