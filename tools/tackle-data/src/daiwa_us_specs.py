#!/usr/bin/env python3
"""Daiwa US: πίνακες χαρακτηριστικών από τις σελίδες προϊόντων του daiwa.us → tools/tackle-data/fill/daiwa-us.json
Πηγή: tk-daiwa-us-specs.json από τον browser ({handle: {H: [στήλες], R: [[κελιά]]}}), όπως τα δείχνει η Daiwa στον πίνακα SPECIFICATIONS.
Συμπληρώνει μόνο γραμμές του daiwa.json χωρίς αριθμούς. Μονάδες ΗΠΑ → m, g, kg (ft/in, oz, lb, yd).
Χρήση: python3 daiwa_us_specs.py <tk-daiwa-us-specs.json> <tools/tackle-data>"""
import json, re, sys, os

def fnum(s):
    s = s.strip()
    m = re.fullmatch(r'(\d+)\s+(\d+)/(\d+)', s)
    if m: return int(m[1]) + int(m[2]) / int(m[3])
    m = re.fullmatch(r'(\d+)/(\d+)', s)
    if m: return int(m[1]) / int(m[2])
    try: return float(s)
    except ValueError: return None

def comma(x, d=2): return ('%.*f' % (d, x)).rstrip('0').rstrip('.').replace('.', ',')

def length_m(s):
    # 7'  7'6"  και τα λάθη πληκτρολόγησης της σελίδας: 6'6'  7"3"  10" (ράβδος 10 ποδιών, όχι ιντσών)
    m = re.fullmatch(r"\s*(\d+)\s*['\"]\s*(?:(\d+(?:\.\d+)?)\s*(?:\"|''|')?)?\s*", s)
    if not m: return None
    ft, inch = int(m[1]), float(m[2] or 0)
    if not 4 <= ft <= 16 or inch >= 12: return None
    return (ft * 12 + inch) * 0.0254

def rng(s):
    s = s.replace('–', '-').strip()
    if s in ('', '-', '--'): return None
    p = [fnum(x) for x in re.split(r'\s*-\s*', s) if x.strip()]
    if not p or any(x is None for x in p): return None
    return (p[0], p[-1])

def clean(h): return re.sub(r'^All-*', '', h).strip()

def main(src, out_dir):
    data = json.load(open(src, encoding='utf-8'))
    table = {}
    for handle, v in data.items():
        if not v: continue
        H = [clean(h) for h in v['H']]
        for r in v['R']:
            if r and r[0]: table.setdefault(r[0].strip().upper(), dict(zip(H, r)))
    rows = json.load(open(os.path.join(out_dir, 'daiwa.json'), encoding='utf-8'))
    NUMK = ('w', 'lw', 'pe', 'drag', 'cap', 'sz', 'qty')
    has = lambda d: d and (any(d.get(k) is not None for k in NUMK) or re.search(r'\d', d.get('spec', '')))
    out, miss = {}, 0
    for k, b, m, *rest in rows:
        d = rest[0] if rest else None
        if has(d) or k == 'lure': continue
        code = m.split()[-1].upper()
        t = table.get(code)
        if not t: miss += 1; continue
        add, p = [], {}
        if k == 'rod':
            L = length_m(t.get('LENGTH', ''))
            if L: add.append('%s m (%s)' % (comma(L), t['LENGTH'].strip()))
            for col in ('POWER', 'ACTION'):
                v = t.get(col, '').strip()
                if v and v not in ('-', '--'): add.append(v)
            pc = (t.get('PIECES') or t.get('SECTIONS') or '').strip()
            if pc.isdigit(): add.append(pc + ' pc')
            lw = rng(t.get('LURE WEIGHT', ''))
            if lw and lw[1] > 0:
                # η στήλη είναι σε oz· κάποιες σειρές (slow jigging) γράφουν γραμμάρια (π.χ. 150-250)
                g = [round(x, 1) for x in lw] if lw[1] > 24 else [round(x * 28.3495, 1) for x in lw]
                if g[0] <= g[1]: p['lw'] = [g[0] if g[0] else 0, g[1]]
            li = rng(t.get('LINE WEIGHT', ''))
            if li: add.append('line %s–%s lb' % (comma(li[0], 1), comma(li[1], 1)) if li[0] != li[1] else 'line %s lb' % comma(li[0], 1))
        elif k == 'reel':
            gr = re.fullmatch(r'(\d+(?:\.\d+)?)(?:\s*:\s*1)?', t.get('GEAR RATIO', '').strip())
            if gr and 2.5 <= float(gr[1]) <= 10: add.append(gr[1].replace('.', ',') + ':1')
            w = fnum(t.get('WEIGHT (OZ)', '') or '')
            if w: add.append('%d g' % round(w * 28.3495))
            lpc = fnum(t.get('LINE PER CRANK (IN)', '') or '')
            if lpc: add.append('%d cm/στροφή' % round(lpc * 2.54))
            dr = fnum(t.get('DRAG MAX', '') or '')
            if dr: p['drag'] = round(dr * 0.4536, 1)
            for col, nm in (('J-BRAID CAPACITY', 'braid'), ('MONO CAPACITY', 'mono')):
                v = t.get(col, '').strip()
                if re.match(r'\d', v): add.append('%s %s (lb/yd)' % (nm, v)); break
        elif k in ('line', 'leader'):
            lb, kg, mm = fnum(t.get('LB TEST', '') or ''), fnum(t.get('KG TEST', '') or ''), fnum(t.get('DIAMETER (MM)', '') or '')
            if lb: add.append('%s lb' % comma(lb, 1) + (' (%s kg)' % comma(kg, 1) if kg else ''))
            if mm and 0.03 <= mm <= 3: add.append('%s mm' % comma(mm, 3))
            ln = re.match(r'(\d+)\s*(yd|m)', t.get('LENGTH', '').strip())
            if ln:
                meters = int(ln[1]) * (0.9144 if ln[2] == 'yd' else 1)
                add.append('%d m' % round(meters)); p['qty'] = round(meters)
        if add: p['add'] = ' · '.join(add)
        if p: out['%s|%s|%s' % (k, b, m)] = p
    with open(os.path.join(out_dir, 'fill', 'daiwa-us.json'), 'w', encoding='utf-8') as f:
        f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + '\n')
    print('%d rows filled, %d codes not on daiwa.us pages, %d models read' % (len(out), miss, len(table)))

if __name__ == '__main__': main(*sys.argv[1:3])
