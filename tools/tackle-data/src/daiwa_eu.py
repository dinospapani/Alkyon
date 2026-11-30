#!/usr/bin/env python3
"""Daiwa Europe (daiwa.com/scandinavia, ο ευρωπαϊκός κατάλογος της Daiwa με τιμές σε €) → tools/tackle-data/daiwa-eu.json

Πηγή: tk-daiwa-eu.json από τον browser: όλα τα προϊόντα των κατηγοριών Reels, Rods, Line, Lures,
Terminal tackle & Accessories, με τους πίνακες μοντέλων όπως τους δίνει η Daiwa.
Στοιχεία μόνο από τους πίνακες του κατασκευαστή:
- μουλινέ: σχέση/cm ανά στροφή, βάρος, μέγιστο drag, χωρητικότητα braid και nylon (mm-m)
- καλάμια: μήκος (cm → m), βάρος, βάρος ρίψης (C/W), PE (LINE RATING)
- πετονιές/leaders: διάμετρος, αντοχή (kg), μήκος, PE· ένα στοιχείο ανά νούμερο (τα χρώματα ενώνονται)
- τεχνητά: μήκος (cm → mm), βάρος, βύθιση· ένα στοιχείο ανά μέγεθος (τα χρώματα ενώνονται)
- jig heads και αγκίστρια (Terminal tackle) ανά βάρος/μέγεθος
Τιμές, φωτογραφίες και περιγραφές δεν μπαίνουν. Ό,τι δεν γράφει ο πίνακας μένει κενό.
Χρήση: python3 daiwa_eu.py tk-daiwa-eu.json ../daiwa-eu.json
"""
import json, re, sys

BR = 'Daiwa'
ROWS, SEEN = [], set()


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def num(s):
    m = re.search(r'\d+(?:[.,]\d+)?', s or '')
    return float(m.group().replace(',', '.')) if m else None


def nums(s):
    return [float(x.replace(',', '.')) for x in re.findall(r'\d+(?:[.,]\d+)?', s or '')]


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


WORDS = {'JIG', 'IN', 'THE', 'ONE', 'PC', 'SET', 'BOX', 'NET', 'TOP', 'BIG', 'RED', 'SEA'}


def tc(s):
    """SALTIGA → Saltiga· κρατά κεφαλαία τα σύντομα (LT, TW, SV, MQ, AGS, PX) και ό,τι έχει ψηφία"""
    def one(p):
        if re.search(r'\d', p) or not p.isupper():
            return p
        return p.capitalize() if (len(p) > 3 or p in WORDS) else p
    return ' '.join('-'.join(one(p) for p in w.split('-')) for w in clean(s).split())


def metric_name(name, metres=None):
    """μήκος σε πόδια/ίντσες → m (από τον πίνακα), lb → kg"""
    def ft(m):
        v = metres or round((int(m[1]) * 12 + int(m[2] or 0)) * 0.0254, 2)
        return ' ' + g(v) + ' m '
    name = re.sub(r"(?<![\w.])(\d{1,2})\s*['’](?:\s*(\d{1,2})\s*(?:''|\"|”|’’|['’]))?", ft, name, count=1)
    def lb(m):
        v = [float(x) for x in re.findall(r'\d+(?:\.\d+)?', m[1])]
        return '-'.join(g(round(x * 0.45359, 1)) for x in v) + ' kg'
    name = re.sub(r'(\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?)\s*lbs?\b', lb, name, flags=re.I)
    return clean(name)


def add(kind, name, d):
    name = clean(name)
    k = kind + '|' + name.lower()
    if k in SEEN or not name:
        return
    SEEN.add(k)
    d = {x: v for x, v in d.items() if v not in (None, '', [])}
    ROWS.append([kind, BR, name, dict([('model', BR + ' ' + name)] + list(d.items()))])


def table_dicts(p):
    for t in p['tables']:
        if len(t) < 2:
            continue
        hdr = [clean(h).upper() for h in t[0]]
        for r in t[1:]:
            if len(r) != len(hdr):
                continue
            yield dict(zip(hdr, [clean(c) for c in r]))


def col(d, *pats):
    for p in pats:
        for k, v in d.items():
            if re.search(p, k):
                return v
    return ''


def title(p):
    return re.sub(r'^DAIWA\s+', '', clean(p['title'].split('(')[0].split('｜')[0]), flags=re.I)


def mm_m(s):
    """'0.13mm-190m' → (0.13, 190)"""
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*mm\s*[-/]\s*(\d+)\s*m', s or '')
    return (float(m[1].replace(',', '.')), int(m[2])) if m else None


# ── μουλινέ ──
def reels(p):
    for d in table_dicts(p):
        name = col(d, r'^DESCRIPTION')
        if not name or not re.search(r'\d', name):
            continue
        spec = []
        rc = col(d, r'RATIO')
        gr = re.search(r'(\d+(?:\.\d+)?)\s*:\s*1', rc)
        if gr:
            spec.append(g(float(gr[1])) + ':1')
        w = num(col(d, r'^WEIGHT'))
        if w:
            spec.append(g(w) + ' g')
        cm = re.search(r'/\s*(\d+(?:[.,]\d+)?)\s*cm', rc, re.I)
        if cm:
            spec.append(g(float(cm[1].replace(',', '.'))) + ' cm')
        br = mm_m(col(d, r'L/C \(J-BRAID\)', r'L/C \(PE\)', r'^L/C$'))
        if br:
            spec.append('braid %s mm/%d m' % (g(br[0]), br[1]))
        ny = mm_m(col(d, r'L/C \(NYLON\)'))
        if ny:
            spec.append('mono %s mm/%d m' % (g(ny[0]), ny[1]))
        o = {'spec': ' · '.join(spec)}
        dr = num(col(d, r'MAX DRAG'))
        if dr and dr < 60:
            o['drag'] = dr
        add('reel', metric_name(tc(name)), o)


# ── καλάμια ──
def tech_of(style, name):
    s = (style + ' ' + name).upper()
    if 'SLOW' in s or re.search(r'\bSJ\b', s): return 'slow'
    if 'JIG' in s: return 'jig'
    if 'EGI' in s: return 'egi'
    if 'POPPER' in s or 'STICKBAIT' in s: return 'pop'
    if 'TROLL' in s or 'BENT BUTT' in s or 'STAND' in s: return 'troll'
    if 'BOAT' in s: return 'bottom'
    if re.search(r'SPIN|CAST|BAIT|SURF|LURE', s): return 'cast'
    return 'any'


def rods(p):
    t = title(p)
    for d in table_dicts(p):
        name = col(d, r'^DESCRIPTION')
        if not name:
            continue
        spec = []
        L = col(d, r'^LENGTH')
        cm = re.search(r'(\d+(?:[.,]\d+)?)\s*cm', L, re.I)
        metres = float(cm[1].replace(',', '.')) / 100 if cm else None
        if metres:
            spec.append(g(metres) + ' m')
        w = num(col(d, r'^WEIGHT'))
        if w:
            spec.append(g(w) + ' g')
        st = col(d, r'^STYLE')
        if st:
            spec.append(st.lower())
        o = {'spec': ' · '.join(spec)}
        cw = col(d, r'^C/W')
        v = nums(cw) if re.search(r'g\b|^\s*[\d.,\s-]+$', cw, re.I) and 'lb' not in cw.lower() and 'oz' not in cw.lower() else []
        if v:
            o['lw'] = [v[0], v[1] if len(v) > 1 else v[0]]
        lr = col(d, r'LINE RATING')
        if re.search(r'PE', lr, re.I):
            pv = nums(lr)
            if pv:
                o['pe'] = [pv[0], pv[1] if len(pv) > 1 else pv[0]]
        o['tech'] = tech_of(st, t + ' ' + name)
        add('rod', metric_name(tc(name), metres), o)


# ── πετονιές ──
def lines(p):
    t = tc(title(p))
    is_fc = 'FLUORO' in t.upper()
    for d in table_dicts(p):
        typ = col(d, r'^TYPE')
        dia = num(col(d, r'^DIA'))
        kg = num(col(d, r'STRENGTH'))
        L = num(col(d, r'^LENGTH'))
        pe = num(col(d, r'PE RATING'))
        if not (dia or kg or pe):
            continue
        tl = typ.lower()
        mat = 'fluorocarbon' if is_fc or 'fluoro' in tl else ('braided' if 'braid' in tl or 'braid' in t.lower() else 'monofilament')
        parts = [t]
        if pe: parts.append('PE ' + g(pe))
        if dia: parts.append(g(dia) + ' mm')
        if L: parts.append('%d m' % L)
        spec = [mat + (' %s' % re.sub(r'\s*BRAID', '', typ, flags=re.I).strip() if 'braid' in tl and re.search(r'\d', typ) else '')]
        if pe: spec.append('PE ' + g(pe))
        if dia: spec.append(g(dia) + ' mm')
        if kg: spec.append(g(kg) + ' kg')
        if L: spec.append('%d m' % L)
        kind = 'leader' if (L and L <= 100 and mat != 'braided') else 'line'
        o = {'spec': ' · '.join(spec)}
        if L: o['qty'] = L
        add(kind, ' '.join(parts).replace('.', ','), o)


# ── τεχνητά ──
LK = [(r'SK JIG|SAMURAI JIG', 'jig', 'metal jig'), (r'MICRO BLADED|SPIN JIG|FLEX BLADE|MICRO SPINNER', 'micro', 'casting / micro jig'),
      (r'METAL VIBE', 'vib', 'vibration / blade'), (r'SPINNERBAIT|SPINNER', 'spin', 'spinner / spinnerbait'),
      (r'CRANK|FLAT BAIT|DIVING MINNOW', 'crank', 'crankbait'), (r'JERK', 'jerk', 'jerkbait'), (r'MINNOW 1|MINNOW 9|WISE MINNOW|MASAU', 'minnow', 'minnow'),
      (r'PENCEEL|PROP', 'pencil', 'stickbait / pencil'), (r'SHAD|BAIT JUNKIE|D\'FIN|CRITTER', 'soft', 'soft plastic'),
      (r'STICKLE|FLUTTER|CRUSADOR', 'spoon', 'spoon')]
SINK = {'suspending': 'suspending', 'slow sinking': 'slow sinking', 'sinking': 'sinking', 'floating': 'floating', 'fast sinking': 'fast sinking'}


def lures(p):
    t = tc(title(p))
    T = t.upper()
    if re.search(r'KIT|RIG|COLOR SET', T):
        return
    kind = next(((k, s) for pat, k, s in LK if re.search(pat, T)), ('other', 'lure'))
    for d in table_dicts(p):
        L = col(d, r'^LENGTH')
        mm = None
        m = re.search(r'(\d+(?:[.,]\d+)?)\s*(cm|mm)', L, re.I)
        if m:
            v = float(m[1].replace(',', '.'))
            mm = round(v * 10) if m[2].lower() == 'cm' else round(v)
        wv = col(d, r'^WEIGHT')
        ws = [x for x in nums(wv)] if re.search(r'g\b', wv, re.I) else []
        if not (mm or ws):
            continue
        sk = SINK.get(col(d, r'^SINKING').lower(), '')
        nm = [t]
        if mm and str(mm // 10) not in t and str(mm) not in t:
            nm.append('%d mm' % mm)
        if ws:
            nm.append('/'.join(g(x) for x in ws) + ' g')
        spec = [kind[1]] + (['%d mm' % mm] if mm else []) + ([sk] if sk else [])
        add('lure', ' '.join(nm), {'spec': ' · '.join(spec), 'kind': kind[0], 'w': ws})


# ── jig heads, αγκίστρια, fluorocarbon leader από το Terminal tackle ──
def size_of(s):
    s = clean(s).lstrip('#')
    if re.fullmatch(r'\d+/0', s): return s
    if re.fullmatch(r'\d+', s): return '#' + s
    return None


def terminal(p):
    t = tc(title(p))
    T = t.upper()
    if 'FLUOROCARBON' in T:
        return lines(p)
    head = re.search(r'JIG ?HEAD|PELAGIC HEAD', T)
    hook = re.search(r'HOOK|TREBLE|STINGER$', T)
    if not (head or hook):
        return
    for d in table_dicts(p):
        sz = size_of(col(d, r'HOOK SIZE', r'^SIZE'))
        wv = col(d, r'^WEIGHT')
        ws = nums(wv) if re.search(r'g\b', wv, re.I) else []
        if head:
            if not ws:
                continue
            nm = t + ' ' + g(ws[0]) + ' g' + (' ' + sz if sz else '')
            add('lure', nm, {'spec': 'jig head' + (' · hook ' + sz if sz else ''), 'kind': 'head', 'w': ws[:1]})
        elif sz:
            add('hook', t + ' ' + sz, {'spec': 'hook' if 'WORM' not in T else 'worm hook', 'sz': [sz]})


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    fn = {'Reels': reels, 'Rods': rods, 'Line': lines, 'Lures': lures}
    for p in data:
        fn.get(p['cat'], terminal)(p)
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in ROWS) + '\n]\n')
    from collections import Counter
    print(len(ROWS), dict(Counter(r[0] for r in ROWS)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
