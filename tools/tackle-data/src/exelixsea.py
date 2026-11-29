#!/usr/bin/env python3
"""Exelixsea (exelixsea.gr, κατάστημα στον Πειραιά) → tools/tackle-data/exelixsea.json

Πηγή: tk-exelixsea.json από τον browser (WooCommerce /wp-json/wc/store/products: όνομα, κατηγορίες, μάρκα,
χαρακτηριστικά ΒΑΡΟΣ / ΜΕΓΕΘΟΣ / ΜΗΚΟΣ και περιγραφή).
Μπαίνουν (ζήτημα Dinos 29/11): ζόκες βυθού, χταποδιέρες, θραψαλιέρες, καλαμαριέρες συρτής και γουρουνάκια,
καλαμαράκια σιλικόνης και φτερά συρτής, tai rubber / tenya / kabura, και τα τεχνητά των ελληνικών μαρκών
(Exelixsea, Oceanic Team, Pregio, UNO, Zoga Eye) και των Yo-Zuri / IMA που δεν ανοίγουν τα δικά τους sites.
Δεν μπαίνουν οι μάρκες που ήδη έχουμε από τον κατασκευαστή (SKIP), καλάμια, μηχανισμοί, ρούχα, κουτιά.
Ένα μέγεθος / βάρος ανά εγγραφή, μόνο όπου το γράφει το κατάστημα.
Χρήση: python3 exelixsea.py tk-exelixsea.json ../exelixsea.json
"""
import json, re, sys, html

SKIP = {'DTD', 'JLC', 'DUO', 'Savage Gear', 'Rapala', 'Shimano', 'Daiwa', 'Major Craft', 'Tailwalk', 'Storm', 'VMC', 'Halco', 'Molix',
        'Nomad', 'Seaspin', 'Penn', 'Okuma', 'Abu Garcia', 'Sufix', 'Williamson', 'Blue Fox', 'Luhr Jensen', '13 Fishing', 'Z-Man'}
OURS = {'Exelixsea', 'Oceanic Team', 'Pregio', 'UNO', 'Zoga Eye', 'Shinka', 'Sinka', 'Yo-Zuri', 'Ima', 'NAKAZIMA', 'Ragot'}
CAT = [('Χταποδιέρες', 'octo'), ('Θραψαλιέρες', 'egi'), ('Καλαμαριέρες Συρτής', 'trsq'), ('Καλαμαριέρες Γουρουνάκια', 'egi'),
       ('Σιλικονούχες Καλαμαριέρες', 'egi'), ('Καλαμαριέρες Γαρίδες (Egi)', 'egi'), ('Tai Rubber', 'tai'), ('Tenya', 'tai'), ('Kabura', 'tai'),
       ('Inchiku', 'inch'), ('Πλάνοι Ψαρέματος', 'jig'), ('Minnows (με γλώσσα)', 'minnow'), ('Poppers', 'popper'),
       ('WTD (walk the dog)', 'pencil'), ('Τεχνητά Επιφανείας (Topwaters)', 'pencil'), ('Sinking Pencils (βυθιζόμενα)', 'pencil'),
       ('Καλαμαριέρες', 'egi')]
SPEC = {'octo': 'octopus jig', 'egi': 'squid jig', 'trsq': 'trolling squid / cuttlefish', 'tai': 'tai rubber / tenya', 'inch': 'inchiku',
        'jig': 'metal jig', 'minnow': 'minnow', 'popper': 'popper', 'pencil': 'stickbait / pencil', 'head': 'bottom jig head (zoka)',
        'skirt': 'trolling skirt', 'feather': 'trolling feather'}
GENERIC = r'^(Χειροποίητ\w+\s+)?(Καλαμαριέρ\w+|Τεχνητ\w+|Οκταποδιέρ\w+|Χταποδιέρ\w+|Θραψαλιέρ\w+|Ζόκ\w+|Συρτής|Ψαρέματος|Καλαμαράκι Σιλικόνης|Μολυβιού|με|για|\s)+\s*'


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def kind_of(x):
    nm = x['name']
    if re.search(r'φτερ|πούπουλ|feather', nm, re.I): return 'feather'
    if re.search(r'squirt|καλαμαράκι σιλικόνης συρτ|octopus skirt', nm, re.I): return 'skirt'
    if 'Ζόκες και Κοντοφύλακες' in x['cats']:
        if re.search(r'αρματωσι', nm, re.I): return None
        if re.search(r'κοντοφύλακ', nm, re.I): return 'acc:sinker'
        if re.search(r'tenya|kabura', nm, re.I): return 'tai'
        return 'head'
    if re.search(r'χταποδιέρ|οκταποδιέρ', nm, re.I): return 'octo'
    for c, k in CAT:
        if c in x['cats']: return k
    return None


def model_of(x, brand):
    nm = clean(x['name'])
    i = nm.lower().find(brand.lower()) if brand else -1
    if i >= 0:
        rest = clean(nm[i + len(brand):])
        if rest: return rest
        nm = clean(nm[:i])
    return nm   # όνομα χωρίς μάρκα μέσα (π.χ. «Χειροποίητη Ζόκα Πορφύρα»): ολόκληρο, για να φαίνεται τι είναι


def sizes(x):
    """[(w_g, len_mm, label)] από ΒΑΡΟΣ, ΜΕΓΕΘΟΣ/ΜΗΚΟΣ ή ζεύγη «12,5 g · 90 mm» της περιγραφής"""
    A = {clean(a).replace('M', 'Μ'): v for a, v in x['attrs']}
    out = []
    for v in A.get('ΒΑΡΟΣ', []) + A.get('Βάρος Πλάνων', []):
        m = re.search(r'(\d+(?:[.,]\d+)?)\s*g', v, re.I)
        if m: out.append((float(m.group(1).replace(',', '.')), None, None))
    if out: return out
    for v in A.get('ΜΕΓΕΘΟΣ', []) + A.get('ΜΗΚΟΣ', []):
        v = clean(v)
        m = re.search(r'(\d+(?:[.,]\d+)?)\s*(cm|mm)', v, re.I)
        if m:
            ln = float(m.group(1).replace(',', '.')) * (10 if m.group(2).lower() == 'cm' else 1)
            out.append((None, ln, None))
        elif re.match(r'^#?\d(\.\d)?$', v): out.append((None, None, '#' + v.lstrip('#')))
    txt = clean(x['sd'] + ' ' + x['d'])
    pairs = re.findall(r'(\d+(?:[.,]\d+)?)\s*(?:gr?|γρ)\b[^0-9]{0,12}(\d+(?:[.,]\d+)?)\s*mm', txt, re.I)
    if pairs and (not out or all(o[1] for o in out)):
        out = [(float(a.replace(',', '.')), float(b.replace(',', '.')), None) for a, b in pairs]
    if not out:
        w = re.findall(r'(\d+(?:[.,]\d+)?)\s*(?:gr|g)\b', txt)
        ws = sorted({float(v.replace(',', '.')) for v in w if 1 <= float(v.replace(',', '.')) <= 1500})
        if 1 <= len(ws) <= 6: out = [(v, None, None) for v in ws]
    return out


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for x in data:
        brand = (x['brands'] or [''])[0]
        if brand in SKIP: continue
        k = kind_of(x)
        if not k: continue
        target = k in ('octo', 'head', 'skirt', 'feather', 'trsq', 'acc:sinker') or any(c in x['cats'] for c in ('Θραψαλιέρες', 'Καλαμαριέρες Γουρουνάκια'))
        if not (target or brand in OURS): continue
        if re.search(r'Έτοιμη Αρματωσιά|Αρματωσιά με|Ανταλλακτικ|Σετ\b|Combo', x['name'], re.I): continue
        br = {'Ima': 'IMA', 'NAKAZIMA': 'Nakazima', 'Sinka': 'Shinka', '': 'Exelixsea'}.get(brand, brand)
        mdl = model_of(x, brand)
        sz = sizes(x) or [(None, None, None)]
        for w, ln, lab in sz:
            suf = (' %gg' % w) if w and len(sz) > 1 else (' %g mm' % ln if ln and len(sz) > 1 else (' ' + lab if lab else ''))
            nm = clean(mdl + suf)
            key = br.lower() + '|' + nm.lower()
            if key in seen: continue
            seen.add(key)
            if k == 'acc:sinker':
                o = {'model': br + ' ' + nm, 'spec': 'sinker (kontofylakas)' + (' · %s g' % g(w) if w else ''), 'kind': 'sinker'}
                rows.append(['acc', br, nm, o]); continue
            spec = [SPEC[k]]
            if ln: spec.append(g(ln) + ' mm')
            o = {'model': br + ' ' + nm, 'spec': ' · '.join(spec), 'kind': k}
            if w: o['w'] = [w]
            rows.append(['lure', br, nm, o])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(len(rows), dict(Counter(r[3].get('kind') for r in rows)), dict(Counter(r[1] for r in rows)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
