#!/usr/bin/env python3
"""Jaxon (jaxon.pl/en, επίσημος κατάλογος) → tools/tackle-data/jaxon.json

Πηγή: tk-jaxon.json από τον browser (30/11/2026): κατηγορίες Rods, Reels, Lines, Hooks/jig heads, Lures,
Accessories, Sea fishing, με τους πίνακες μοντέλων. Οι στήλες έχουν εικονίδιο με τίτλο (NAME, CODE, LENGTH,
CASTING WEIGHT, WEIGHT, GEAR RATIO, SPOOL CAPACITY, DIAMETER, MAX FISH, DIVING DEPTH κ.λπ., μερικές στα πολωνικά).
Δεν μπαίνουν: carp, feeder, method, match, bolo, pole, whips, fly, ice, πλωτήρες, έτοιμα παράμαλλα/hair rigs,
οδηγοί καλαμιών, εξοπλισμός carp. Ένα στοιχείο ανά κωδικό (καλάμια, μουλινέ) ή ανά μέγεθος (τεχνητά, πετονιές,
αγκίστρια). Χωρίς τιμές και χρώματα.
Χρήση: python3 jaxon.py tk-jaxon.json ../jaxon.json
"""
import json, re, sys
from collections import Counter

BR = 'Jaxon'
SKIP = re.compile(r'mormysz|mormyshk|mormishk|lead sets?|lead shots|live bait leaders|carp|feeder|method|match|bolo|pole|whip|fly|ice|winter|under ice|lead core|alborella|bream|float|hooklength|hair rig|rigs?\b|przypon|tip guide|guides?\b|tips?\b|spod|pva|alarm|banksticks?|headlamp|catapult|elastics|forceps|winder|latex|crimp|set rl|set s,', re.I)
ROWS, SEEN = [], set()


def clean(s):
    return re.sub(r'\s+', ' ', (s or '').replace('&#8211;', '–')).strip()


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


def num(s):
    m = re.search(r'\d+(?:[.,]\d+)?', s or '')
    return float(m.group().replace(',', '.')) if m else None


def nums(s):
    return [float(x.replace(',', '.')) for x in re.findall(r'\d+(?:[.,]\d+)?', s or '')]


def tc(s):
    return ' '.join(w.capitalize() if (w.isupper() and len(w) > 3 and not re.search(r'\d', w)) else w for w in clean(s).split())


def series(title):
    t = re.sub(r'^(JAXON|Jaxon)\s+', '', clean(title))
    t = re.sub(r'\b(Rod|Rods|ROD|RODS|Reel|Kołowrotek|Wobbler|WOBBLER|Soft Lure|Spinner|Spoon|Braided Line|Braid)\b', '', t)
    t = re.sub(r'^(JAXON|Jaxon)\s+', '', clean(t))
    return tc(t.strip(' –-,'))


def add(kind, name, d):
    name = clean(name)
    k = kind + '|' + name.lower()
    if not name or k in SEEN:
        return
    SEEN.add(k)
    d = {x: v for x, v in d.items() if v not in (None, '', [])}
    ROWS.append([kind, BR, name, dict([('model', BR + ' ' + name)] + list(d.items()))])


def dicts(p):
    for t in p['tabs']:
        hdr = [clean(h).upper() for h in t[0]]
        for r in t[1:]:
            yield dict(zip(hdr, [clean(c) for c in r]))


def col(d, *keys):
    for k in keys:
        for h, v in d.items():
            if h == k or (k.endswith('*') and h.startswith(k[:-1])):
                if v and v != '-':
                    return v
    return ''


def rod(p):
    T = p['title']
    tech = 'any' if re.search('catfish|surf|tele|travel|strong|distance', T, re.I) else 'cast'
    if re.search('troll', T, re.I): tech = 'troll'
    for d in dicts(p):
        code = col(d, 'CODE', 'KOD')
        nm = col(d, 'NAME', 'NAZWA') or series(T)
        L = col(d, 'LENGTH', 'DŁUGOŚĆ')
        m = num(L)
        if m and 'cm' in L.lower(): m = m / 100
        spec = ([g(m) + ' m'] if m else [])
        w = col(d, 'WEIGHT', 'WAGA')
        if num(w): spec.append(g(num(w)) + ' g')
        o = {'spec': ' · '.join(spec), 'tech': tech}
        cw = col(d, 'CASTING WEIGHT', 'CIĘŻAR WYRZUTU*')
        v = nums(cw) if 'g' in cw.lower() and 'lb' not in cw.lower() else []
        if v: o['lw'] = [v[0], v[-1]]
        add('rod', tc(nm) + (' ' + code if code else (' ' + g(m) + ' m' if m else '')), o)


def reel(p):
    for d in dicts(p):
        nm = col(d, 'NAME', 'NAZWA') or series(p['title'])
        sz = col(d, 'SIZE', 'ROZMIAR')
        spec = []
        gr = re.search(r'(\d+(?:[.,]\d+)?)\s*:\s*1', col(d, 'GEAR RATIO', 'PRZEŁOŻENIE'))
        if gr: spec.append(g(float(gr[1].replace(',', '.'))) + ':1')
        w = num(col(d, 'WEIGHT', 'WAGA'))
        if w: spec.append(g(w) + ' g')
        cap = re.search(r'(\d?[.,]\d+)\s*-\s*(\d+)', col(d, 'SPOOL CAPACITY', 'POJEMNOŚĆ SZPULKI'))
        if cap: spec.append('mono %s mm/%s m' % (g(float(cap[1].replace(',', '.'))), cap[2]))
        bb = col(d, 'NUMBER OF BEARINGS', 'BEARINGS', 'LICZBA ŁOŻYSK')
        if bb: spec.append(bb.split('-')[0] + ' BB')
        add('reel', tc(nm) + (' ' + sz if sz and sz not in nm else ''), {'spec': ' · '.join(spec)})


def line(p):
    T = series(p['title'])
    fluo = re.search('fluoro', p['title'], re.I)
    braid = re.search(r'braid|\d+X\b|PE\b|kizuna|crius|sumato|hegemon', p['title'], re.I) and not fluo
    mat = 'fluorocarbon' if fluo else ('braided' if braid else 'monofilament')
    kind = 'leader' if re.search('leader', p['title'], re.I) else 'line'
    for d in dicts(p):
        dia = num(col(d, 'DIAMETER', 'ŚREDNICA', 'LINE DIAMETER'))
        if not dia: continue
        kg = num(col(d, 'MAX FISH', 'MAX RYBA', 'FISH UP TO', 'STRENGTH'))
        L = num(col(d, 'LENGTH', 'DŁUGOŚĆ'))
        spec = [mat, g(dia) + ' mm'] + ([g(kg) + ' kg'] if kg else []) + (['%d m' % L] if L and L >= 5 else [])
        o = {'spec': ' · '.join(spec)}
        if L and L >= 5: o['qty'] = L
        add(kind, '%s %s mm%s' % (T, g(dia), (' %d m' % L) if L and L >= 5 else ''), o)


def hook(p):
    T = series(p['title'])
    head = re.search(r'jig ?head|główka|cheburashka|tanami|sumato black|sumato silver|marine|red eye|big game', p['title'], re.I) and not re.search('hooks? set|weedless hooks', p['title'], re.I)
    for d in dicts(p):
        ws = nums(col(d, 'CASTING WEIGHT', 'WEIGHT', 'WAGA')) if re.search(r'\dg', col(d, 'CASTING WEIGHT', 'WEIGHT', 'WAGA').replace(' ', '')) else []
        sizes = [s.strip() for s in re.split(r'[,;]', col(d, 'SIZE', 'ROZMIAR', 'ROZMIAR / LENGTH', 'H SIZE')) if s.strip()]
        if head and ws:
            for w in ws:
                sz = sizes[0] if len(sizes) == 1 else ''
                hs = ('#' + sz if re.fullmatch(r'\d+', sz) else sz) if sz else ''
                add('lure', '%s %s g%s' % (T, g(w), (' ' + hs) if hs else ''), {'spec': 'jig head' + (' · hook ' + hs if hs else ''), 'kind': 'head', 'w': [w]})
        elif not head:
            for sz in sizes:
                hs = '#' + sz if re.fullmatch(r'\d+', sz) else (sz if re.fullmatch(r'\d+/0', sz) else '')
                if hs: add('hook', '%s %s' % (T, hs), {'spec': 'hook', 'sz': [hs]})


LK = [(r'popper', 'popper'), (r'spoon|błystka|karaś|kara´s|ultra light spoon', 'spoon'), (r'spinner|rublex|lukris|holo reflex (swing|sniper|uran)', 'spin'),
      (r'intensa|soft|ripper|twister|shad|larva|paproch|krapik|dominator|zircon|regis|bongo', 'soft'), (r'jerk', 'jerk'), (r'pilker|jig\b', 'jig'),
      (r'deep diver|diver|fat|crank|carpan|beetle|chrabąszcz|żuk', 'crank')]
KN = {'popper': 'popper', 'spoon': 'spoon', 'spin': 'spinner / spinnerbait', 'soft': 'soft plastic', 'jerk': 'jerkbait', 'jig': 'metal jig', 'crank': 'crankbait', 'minnow': 'minnow'}
VER = [('suspend', 'suspending'), ('slow sink', 'slow sinking'), ('sink', 'sinking'), ('float', 'floating')]


def lure(p):
    T = series(p['title'])
    kind = next((k for pat, k in LK if re.search(pat, p['title'], re.I)), 'minnow')
    for d in dicts(p):
        nm = tc(col(d, 'NAME', 'NAZWA')) or T
        Ls = col(d, 'LENGTH', 'SIZE', 'DŁUGOŚĆ', 'ROZMIAR')
        mm = None
        m = re.search(r'(\d+(?:[.,]\d+)?)\s*(cm|mm)', Ls, re.I)
        if m:
            v = float(m[1].replace(',', '.'))
            mm = round(v * 10) if m[2].lower() == 'cm' else round(v)
        wv = col(d, 'WEIGHT', 'WAGA', 'CASTING WEIGHT')
        ws = nums(wv) if re.search(r'\dg', wv.replace(' ', '')) else []
        if not (mm or ws): continue
        ver = (col(d, 'VERSION', 'WERSJA', '') or '').lower()
        sk = next((s for k, s in VER if k in ver), '')
        dep = nums(col(d, 'DIVING DEPTH', 'RUNNING DEPTH', 'GŁĘBOKOŚĆ*'))
        spec = [KN[kind]] + (['%d mm' % mm] if mm else []) + ([sk] if sk else []) + (['depth %s–%s m' % (g(dep[0]), g(dep[-1]))] if len(dep) >= 2 else [])
        tag = (' ' + ver.split('-')[0].upper()) if sk and len(ver.split('-')[0]) <= 3 else ''
        name = '%s %s%s%s' % (nm, ('%d mm' % mm) if mm else '', tag, (' ' + '/'.join(g(w) for w in ws) + ' g') if ws else '')
        add('lure', name, {'spec': ' · '.join(spec), 'kind': kind, 'w': ws})


def acc(p):
    t = p['title'].lower()
    k = 'swivel' if 'swivel' in t and 'snap' not in t and 'bead' not in t else 'snap' if 'snap' in t else 'beads' if 'bead' in t else 'sinker' if re.search('sinker|ciężar', t) else 'ring' if re.search(r'\bring', t) else None
    if not k: return
    lab = {'swivel': 'swivel', 'snap': 'snap', 'beads': 'beads', 'sinker': 'sinker', 'ring': 'split / solid ring'}[k]
    T = series(p['title'])
    for d in dicts(p):
        sz = col(d, 'SIZE', 'ROZMIAR', 'WEIGHT', 'WAGA', 'RING/SIZE')
        if not sz: continue
        t2 = '#' + sz if re.fullmatch(r'\d+', sz) else sz
        add('acc', '%s %s' % (T, t2), {'spec': lab + ' · ' + t2, 'kind': k})


def main(src, dst):
    fn = {'rod': rod, 'reel': reel, 'line': line, 'hook': hook, 'lure': lure, 'acc': acc}
    for p in json.load(open(src, encoding='utf-8')):
        if p.get('err') or not p.get('tabs') or p['cat'] not in fn:
            continue
        if SKIP.search(p['title']) and not (p['cat'] == 'line' and re.search('spinning|premium|marine|leader|crius|sumato|hegemon|kizuna', p['title'], re.I) and not re.search('carp|feeder|match|ice|winter|method', p['title'], re.I)):
            continue
        fn[p['cat']](p)
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in ROWS) + '\n]\n')
    print(len(ROWS), dict(Counter(r[0] for r in ROWS)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
