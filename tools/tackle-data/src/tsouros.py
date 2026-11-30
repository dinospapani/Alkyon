#!/usr/bin/env python3
"""Tsouros Marine (tsourosmarine.gr, κατάστημα) → tools/tackle-data/tsouros.json

Πηγή: tk-tsouros.json από τον browser (PrestaShop: ζόκες, κοντοφύλακες, καλαμαριέρες, τεχνητά, πλάνοι· τίτλος,
επιλογές «Βάρος / Μέγεθος» και περιγραφή). Τα φίλτρα του καταστήματος («36–50 γρ») ΔΕΝ χρησιμοποιούνται·
μόνο ακριβή βάρη από τις επιλογές ή από την περιγραφή (Μήκος / Βάρος).
Μπαίνουν μάρκες που δεν έχουμε ήδη από τον κατασκευαστή (SKIP): Yo-Zuri, IMA, Xorus, ελληνικές
(Technofish, Kendozo, Pregio, Oceanic…) και όσες άλλες έχει το κατάστημα. Ένα βάρος / μέγεθος ανά εγγραφή.
Χρήση: python3 tsouros.py tk-tsouros.json ../tsouros.json
"""
import json, re, sys, html

SKIP = {'DTD', 'JLC', 'DUO', 'Savage Gear', 'Rapala', 'Shimano', 'Daiwa', 'Major Craft', 'MajorCraft', 'Tailwalk', 'Storm', 'VMC', 'Halco', 'Molix',
        'Nomad', 'Seaspin', 'Penn', 'Okuma', 'Abu Garcia', 'Sufix', 'Williamson', 'Blue Fox', 'Luhr Jensen', '13 Fishing', 'Z-Man', 'Jackall', 'Sea Falcon', 'Owner', 'Mustad'}
BRANDS = ['Yo-Zuri', 'IMA', 'Ima', 'Xorus', 'DUEL', 'Jatsui', 'Yamashita', 'Technofish', 'Palms', 'Lucky Craft', 'Jackson', 'Kendozo', 'Little Jack', 'Hayabusa',
          'Bassday', 'Xesta', 'Rage Tackle', 'Tsurinoya', 'Fishus', 'Pregio', 'Cultiva', 'Tubertini', 'Zipbaits', 'Ryuji', 'Rebel', 'Strike Pro', 'Shinka',
          'Westin', 'Issei', 'Megabass', 'Behr', 'Tict', 'Proberos', 'Sicario', 'Wuzei', 'Fiiish', 'Rizor', 'Nakazima', 'Bomber', 'Oceanic Team', 'Oceanic',
          'Smith', 'Tackle House', 'Maria', 'Blue Blue', 'Gan Craft', 'Bent Minnow', 'Hots', 'Lollipop', 'Ecogear', 'Gekito', 'Spanish Lures',
          'Underground', 'RLinea', 'Free Style', 'Pro Hunter', 'KZ', 'Angel', "Ocean's Legacy", 'Ocean’s Legacy', 'Jigging Pro', 'Jigging Master', 'Hearty Rise', 'Ryobi', 'Yasi', 'Lurenzo'] + sorted(SKIP)
SPEC = {'octo': 'octopus jig', 'egi': 'squid jig', 'trsq': 'trolling squid / cuttlefish', 'tai': 'tai rubber / tenya', 'inch': 'inchiku', 'jig': 'metal jig',
        'slow': 'slow pitch jig', 'micro': 'casting / micro jig', 'minnow': 'minnow', 'popper': 'popper', 'pencil': 'stickbait / pencil', 'head': 'bottom jig head (zoka)',
        'skirt': 'trolling skirt', 'feather': 'trolling feather', 'crank': 'crankbait', 'jerk': 'jerkbait', 'vib': 'vibration / blade', 'spoon': 'spoon',
        'soft': 'soft plastic', 'troll': 'trolling plug'}
JPC = re.compile(r'[぀-ヿ一-鿿]')


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def num(s):
    return float(s.replace(',', '.'))


def brand_of(t):
    for b in sorted(BRANDS, key=len, reverse=True):
        if re.search(r'(^|\s)' + re.escape(b) + r'(\s|$)', t): return b
    return None


def kind_of(x, model):
    t = x['title']; c = x['cat']; T = (t + ' ' + model).lower()
    if re.search(r'φτερ|feather', T): return 'feather'
    if re.search(r'squirt|καλαμαράκι σιλικόνης συρτ|skirt', T): return 'skirt'
    if c.startswith('249'): return 'acc:sinker'
    if c.startswith('248'): return 'tai' if re.search(r'tenya|kabura|rubber', T) else 'head'
    if re.search(r'χταποδιέρ|οκταποδιέρ|octopus', T): return 'octo'
    if c.startswith('22'):
        if re.search(r'συρτής|trolling', T): return 'trsq'
        return 'egi'
    if c.startswith('57'):
        if re.search(r'inchiku', T): return 'inch'
        if re.search(r'tai rubber|kabura|tenya', T): return 'tai'
        if re.search(r'slow', T): return 'slow'
        if re.search(r'casting|micro|slj|light', T): return 'micro'
        return 'jig'
    if re.search(r'επιφανείας', T) and not re.search(r'popper', T): return 'pencil'
    for p, k in [(r'popper|pop\b|chappy|chug', 'popper'), (r'pencil|stick|dog|walk|wtd|sinking pen|σπαστ', 'pencil'), (r'vib|blade', 'vib'),
                 (r'crank|deep|diver', 'crank'), (r'jerk', 'jerk'), (r'spoon|κουταλ', 'spoon'), (r'jig\b|metal|πλάνος', 'jig'),
                 (r'σιλικόν|soft|shad|worm|grub', 'soft'), (r'συρτής|trolling', 'troll'), (r'minnow|\d+\s*(s|f|sp|ss|sf|hs)\b|σκληρό|τεχνητ', 'minnow')]:
        if re.search(p, T): return k
    return None


def sizes(x, kind):
    out = []
    for o in x['opts']:
        o = clean(o)
        m = re.match(r'^(\d+(?:[.,]\d+)?)\s*(?:γρ|gr|g)\.?$', o, re.I)
        if m: out.append(('w', num(m.group(1)))); continue
        if kind == 'egi':
            m = re.match(r'^#?(\d(?:[.,]\d)?)$', o)
            if m and 1.5 <= num(m.group(1)) <= 4.5: out.append(('egi', num(m.group(1)))); continue
        m = re.match(r'^(\d+(?:[.,]\d+)?)\s*(εκ|cm|mm)\.?$', o, re.I)
        if m: out.append(('l', num(m.group(1)) * (1 if m.group(2).lower() == 'mm' else 10)))
    seen, res = set(), []
    for s in out:
        if s not in seen: seen.add(s); res.append(s)
    return res


def desc_spec(d):
    d = clean(d)
    ln = re.search(r'(?:Μήκος|Length|Size)\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|εκ)', d, re.I)
    w = re.search(r'(?:Βάρος|Weight)\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*(g|gr|γρ)\b', d, re.I)
    L = num(ln.group(1)) * (1 if ln.group(2).lower() == 'mm' else 10) if ln else None
    return L, (num(w.group(1)) if w else None)


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))['out']
    rows, seen = [], set()
    for x in data:
        t = clean(x.get('title'))
        if not t or JPC.search(t) or re.search(r'Σετ|Αρματωσι|Ανταλλακτ|Κουτί|Θήκη|Καλύμματα|Αξεσουάρ|Λάμπα|Φακός|\bLed\b|Σπίθ|Φως', t): continue
        b = brand_of(t)
        if b in SKIP: continue
        br = {'Ima': 'IMA', 'Oceanic': 'Oceanic Team'}.get(b, b) if b else None
        model = clean(t[t.find(b) + len(b):]) if b else clean(re.sub(r'^(Ζόκες|Ζόκα|Κοντοφύλακ\w+|Καλαμαριέρ\w+|Τεχνητ\w+|Πλάνοι|Πλάνος)\s+', '', t))
        if not b:
            if not (x['cat'].startswith('248') or x['cat'].startswith('249')) or not re.search(r'Χειροποίητ', t): continue
            br = 'Χειροποίητη'   # χειροποίητες ζόκες / κοντοφύλακες χωρίς μάρκα
        else:
            br = br.replace('’', "'")
            model = clean(re.sub(r'\b(Επιφανείας|Βυθιζόμενο|Βυθιζόμενα|Αιωρούμενο|Πλωτό|Τεχνητό|Τεχνητά)\b', '', model))
        if not model or len(model) < 2: continue
        k = kind_of(x, model)
        if not k: continue
        sz = sizes(x, k)
        L, W = desc_spec(x.get('desc') or '')
        if not sz: sz = [(None, None)]
        for typ, v in sz:
            w = v if typ == 'w' else (W if len(sz) == 1 else None)
            ln = v if typ == 'l' else (L if len(sz) == 1 else None)
            suf = (' %sg' % ('%g' % v)) if typ == 'w' and not re.search(r'\b%gg?\b' % v, model) else (' #%s' % ('%g' % v) if typ == 'egi' else (' %g mm' % v if typ == 'l' and len(sz) > 1 else ''))
            nm = clean(model + suf)
            key = br.lower() + '|' + nm.lower()
            if key in seen: continue
            seen.add(key)
            if k == 'acc:sinker':
                rows.append(['acc', br, nm, {'model': br + ' ' + nm, 'spec': 'sinker (kontofylakas)' + (' · %s g' % g(w) if w else ''), 'kind': 'sinker'}]); continue
            spec = [SPEC[k]]
            if ln: spec.append(g(ln) + ' mm')
            o = {'model': br + ' ' + nm, 'spec': ' · '.join(spec), 'kind': k}
            if w: o['w'] = [w]
            rows.append(['lure', br, nm, o])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(len(rows), dict(Counter(r[3].get('kind') for r in rows)))
    print(Counter(r[1] for r in rows).most_common(40))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
