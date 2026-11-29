#!/usr/bin/env python3
"""Shimano (fish.shimano.com/en-SG, ο αγγλικός κατάλογος Asia-Pacific) → tools/tackle-data/shimano-sg.json

Πηγή: tk-shimano.json από τον browser (όλες οι σελίδες προϊόντων του sitemap: τεχνητά, μουλινέ, καλάμια, πετονιές,
με τους πίνακες SPECIFICATION). Μόνο ό,τι γράφει η Shimano:
  μουλινέ: σχέση, μέγιστο drag, βάρος, cm ανά στροφή, χωρητικότητα PE, χέρι (RIGHT/LEFT)
  καλάμια: μήκος, βάρος, βάρος jig/δολώματος/plug (g), νούμερο καλαμαριέρας, PE, drag
  τεχνητά: μήκος, βάρος, βάθος· ένα μέγεθος ανά εγγραφή (τα χρώματα ενώνονται)
  πετονιές: PE, lb, μήκος
Τα ιδιόχειρα Shimano του base.js μένουν· εδώ μπαίνουν μόνο όσα λείπουν (το build αφαιρεί τα διπλά).
Χρήση: python3 shimano.py tk-shimano.json ../shimano-sg.json
"""
import json, re, sys

BR = 'Shimano'


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def nums(s):
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', (s or '').replace(',', '.'))]


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def rng(s):
    s = clean(s).replace('〜', '-').replace('～', '-').replace('~', '-')
    if not s or s in ('-', '—'): return None
    v = nums(s)
    if not v: return None
    if re.search(r'max', s, re.I): return (0.0, v[-1])
    return (min(v[0], v[1]), max(v[0], v[1])) if len(v) >= 2 else (v[0], v[0])


def title_of(x):
    t = clean(x.get('title') or '')
    t = re.sub(r'\s*\[[^\]]*\]$', '', t)
    if not t.isupper(): return t
    # «OCEA JIGGER DC SW» → «Ocea Jigger DC SW»: λέξεις ως 3 γράμματα (DC, SW, PE, BG, XG…) και κωδικοί με αριθμούς μένουν κεφαλαία
    return ' '.join(w if (len(w) <= 3 or re.search(r'\d', w)) else w.capitalize() for w in t.split(' '))


def cols(t):
    hdr = [clean(h).upper() for h in t[0]]
    out = []
    for r in t[1:]:
        r = [clean(c) for c in r]
        if len(r) < len(hdr) - 1 or not r[0]: continue
        out.append(dict(zip(hdr, r)))
    return hdr, out


def find(d, *pats):
    for k, v in d.items():
        for p in pats:
            if re.search(p, k): return v
    return ''


def reels(x):
    out = []
    base = title_of(x)
    for t in x['tables']:
        hdr, rows = cols(t)
        if not any('GEAR RATIO' in h for h in hdr): continue
        for d in rows:
            sku = d.get('SKU NUMBER', '')
            hand = 'R' if re.search(r'RIGHT|\bR$', sku) else 'L' if re.search(r'LEFT|\bL$', sku) else None
            nm = clean(re.sub(r'\b(RIGHT|LEFT)\b', '', sku))
            nm = (base + ' ' + nm).strip()
            spec = []
            gr = nums(find(d, r'^GEAR RATIO'))
            if gr: spec.append(g(gr[0]) + ':1')
            w = nums(find(d, r'^WEIGHT'))
            if w: spec.append(g(w[0]) + ' g')
            rt = nums(find(d, r'LINE RETRIEVE'))
            if rt: spec.append(g(rt[0]) + ' cm')
            o = {'model': BR + ' ' + nm, 'spec': ' · '.join(spec)}
            if hand: o['hand'] = hand
            dr = nums(find(d, r'^MAXIMUM DRAG'))
            if dr: o['drag'] = dr[0]
            pe = find(d, r'^PE BRAIDED \(NO')
            cap = [[float(a), float(b)] for a, b in re.findall(r'(\d+(?:\.\d+)?)\s*-\s*(\d+)', pe)]
            if cap: o['cap'] = cap
            out.append(['reel', BR, nm, o])
    merged, idx = [], {}
    for r in out:
        k = (r[2], json.dumps({a: b for a, b in r[3].items() if a != 'hand'}, sort_keys=True))
        if k in idx:
            p = merged[idx[k]][3]
            if p.get('hand') and r[3].get('hand') and p['hand'] != r[3]['hand']: p['hand'] = 'LR'
            continue
        idx[k] = len(merged); merged.append(r)
    return merged


def rods(x):
    out = []
    base = title_of(x)
    cat = x['link'].split('/rods/')[1].split('/')[0]
    T = base.upper()
    tech = {'jigging': 'jig', 'eging': 'egi', 'popping': 'pop', 'bass': 'cast', 'shoregame': 'cast', 'telescopicsurf': 'cast',
            'multi-piecesurf': 'cast', 'versatile': 'any', 'galatama': 'any', 'boatgame': 'any'}.get(cat, 'any')
    if re.search(r'SLOW|INFINITY|∞', T): tech = 'slow'
    if re.search(r'ENGETSU|TAI ?RUBBER|TAIRUBBER|KABURA', T): tech = 'bottom'
    if re.search(r'SEPHIA|EGING|TIP ?EGI', T): tech = 'egi'
    for t in x['tables']:
        hdr, rows = cols(t)
        if not any('TOTAL LENGTH' in h for h in hdr): continue
        for d in rows:
            sku = d.get('SKU NUMBER', '')
            if not sku: continue
            nm = (base + ' ' + sku).strip()
            spec = []
            ln = nums(find(d, r'^TOTAL LENGTH \(M\)'))
            if ln: spec.append(g(ln[0]) + ' m')
            w = nums(find(d, r'^WEIGHT'))
            if w: spec.append(g(w[0]) + ' g')
            if re.match(r'^S\d|^S\-', sku): spec.append('spinning')
            elif re.match(r'^B\d|^C\d', sku): spec.append('casting')
            o = {'model': BR + ' ' + nm, 'spec': ''}
            lw = rng(find(d, r'^LURE WEIGHT', r'^JIG WEIGHT', r'^PLUG WEIGHT', r'^EGI WEIGHT'))
            if lw: o['lw'] = [lw[0], lw[1]]
            egi = rng(find(d, r'^EGI SIZE'))
            if egi: spec.append('egi #' + (g(egi[0]) + '–' + g(egi[1]) if egi[0] != egi[1] and egi[0] > 0 else g(egi[1])))
            sk = find(d, r'^SINKER SIZE')
            if sk and sk != '-': spec.append('sinker ' + sk + ' gou')
            pe = rng(find(d, r'^PE BRAIDED'))
            if pe: o['pe'] = [pe[0], pe[1]]
            lb = rng(find(d, r'^NYLON \(LB\)', r'^NYLON'))
            if lb and not pe: spec.append('line ' + g(lb[0]) + '–' + g(lb[1]) + ' lb')
            dr = nums(find(d, r'^MAX DRAG'))
            if dr: spec.append('drag ' + g(dr[0]) + ' kg')
            o['spec'] = ' · '.join(spec)
            o['tech'] = tech
            out.append(['rod', BR, nm, o])
    return out


LK = [('/eging/', 'egi'), ('/lightsaltlure/metaljig', 'micro'), ('/metaljig', 'jig'), ('/sinkingpencil', 'pencil'), ('/crankbait', 'crank'),
      ('/minnow', 'minnow'), ('/spintail', 'spin'), ('/spinnerbait', 'spin'), ('/vibration', 'vib'), ('/shad', 'crank')]


def lures(x):
    base = title_of(x)
    path = x['link'].split('/lures/')[1]
    T = base.upper()
    kind = next((k for p, k in LK if p in '/' + path), None)
    if not kind and '/topwater' in path: kind = 'popper' if 'POPPER' in T else 'pencil'
    if not kind:
        if re.search(r'JIG(?!HEAD)', T): kind = 'jig'
        elif re.search(r'POPPER', T): kind = 'popper'
        elif re.search(r'PENCIL', T): kind = 'pencil'
        elif re.search(r'MINNOW|FLASH ?BOOST|\d+(S|F|SP|HS|SS)\b', T): kind = 'minnow'
        elif re.search(r'VIB', T): kind = 'vib'
        elif re.search(r'SPOON', T): kind = 'spoon'
        else: return []
    out, seen = [], set()
    for t in x['tables']:
        hdr, rows = cols(t)
        if 'SKU NUMBER' not in hdr: continue
        sizes = {}
        for d in rows:
            ln = nums(find(d, r'^FULL LENGTH')); w = nums(find(d, r'^WEIGHT')); gou = nums(find(d, r'^SIZE \(GOU\)')); dep = find(d, r'^DIVING DEPTH')
            key = (ln[0] if ln else None, w[0] if w else None, gou[0] if gou else None)
            if key not in sizes: sizes[key] = dep
        multi = len(sizes) > 1
        for (ln, w, gou), dep in sizes.items():
            if not (ln or w or gou): continue
            suf = ''
            if multi or kind in ('jig', 'micro', 'egi'):
                if gou and kind == 'egi': suf = ' #' + ('%g' % gou)
                elif w and not re.search(r'\b%sg?\b' % re.escape('%g' % w), base): suf = ' %gg' % w
                elif ln and not re.search(r'\b%g\b' % ln, base): suf = ' %gmm' % ln
            nm = base + suf
            if nm.lower() in seen: continue
            seen.add(nm.lower())
            spec = [{'jig': 'metal jig', 'micro': 'casting / micro jig', 'egi': 'squid jig', 'pencil': 'stickbait / pencil', 'popper': 'popper',
                     'minnow': 'minnow', 'crank': 'crankbait', 'spin': 'spinner / spinnerbait', 'vib': 'vibration / blade', 'spoon': 'spoon'}[kind]]
            if ln: spec.append(g(ln) + ' mm')
            if dep and nums(dep): spec.append('depth ' + dep.replace(' ', '') + ' m')
            o = {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'kind': kind}
            if w: o['w'] = [w]
            out.append(['lure', BR, nm, o])
    return out


def lines(x):
    out = []
    base = title_of(x)
    for t in x['tables']:
        hdr, rows = cols(t)
        if 'LENGTH (M)' not in hdr: continue
        for d in rows:
            ln = nums(d.get('LENGTH (M)', '')); pe = nums(find(d, r'^SIZE \(GOU\)')); lb = nums(find(d, r'STRENGTH \(LB\)')); dia = nums(find(d, r'^DIAMETER'))
            if not ln or not (pe or dia): continue
            braided = '/pe-braided' in x['link']
            kind = 'line'
            nm = '%s %s %gm' % (re.sub(r'(\s+\d+M|\s+PE)+$', '', base), ('PE %g' % pe[0]) if pe else ('%gmm' % dia[0]), ln[0])
            spec = (['braided'] if braided else ['monofilament' if '/monofilament' in x['link'] else 'fluorocarbon'])
            if pe: spec.append(('PE ' if braided else '#') + g(pe[0]))
            if lb: spec.append(g(lb[0]) + ' lb')
            if dia: spec.append(g(dia[0]) + ' mm')
            spec.append('%g m' % ln[0])
            if nm.lower() in {r[2].lower() for r in out}: continue
            out.append([kind, BR, nm, {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'qty': ln[0]}])
    return out


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows = []
    for x in data:
        if not x.get('tables'): continue
        k = x['link'].split('/product/')[1].split('/')[0]
        rows += {'reels': reels, 'rods': rods, 'lures': lures, 'lines': lines}[k](x)
    uniq, seen = [], set()
    for r in rows:
        key = r[0] + '|' + r[2].lower()
        if key in seen: continue
        seen.add(key); uniq.append(r)
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in uniq) + '\n]\n')
    from collections import Counter
    print(len(uniq), dict(Counter(r[0] for r in uniq)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
