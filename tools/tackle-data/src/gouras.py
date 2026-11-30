#!/usr/bin/env python3
"""GourasFishing.gr (κατάστημα, WooCommerce Store API) → tools/tackle-data/gouras.json

Πηγή: tk-gouras.json από το Chrome του Dinos (το site έχει έλεγχο Cloudflare): όλα τα προϊόντα του
/wp-json/wc/store/v1/products με κατηγορίες και χαρακτηριστικά (Κατασκευαστής, Βάρος Τεχνητού, Μήκος Τεχνητού,
Ρυθμός Βύθισης, Μέγεθος, Διάμετρος, Μήκος Νήματος-Πετονιάς).
Μπαίνουν μόνο τεχνητά, καλαμαριέρες, χταποδιέρες, αγκίστρια, μολυβοκεφαλές και νήματα/πετονιές.
Βάρος, μήκος και βύθιση μόνο από τα χαρακτηριστικά του καταστήματος ή από τον τίτλο (π.χ. «40gr», «#3.5»).
Όταν ένα προϊόν έχει και πολλά βάρη και πολλά μήκη, τα ζεύγη είναι από τις παραλλαγές (PAIRS, 30/11/2026).
Τα χρώματα ενώνονται (ένα στοιχείο ανά μέγεθος). Το βάρος αποστολής δεν χρησιμοποιείται.
Χρήση: python3 gouras.py tk-gouras.json ../gouras.json <φάκελος tools/tackle-data για ορθογραφία μαρκών>
"""
import glob, json, os, re, sys
from collections import Counter

SKIP = re.compile('Κατάδυση|Camping|Μάσκες|Εξοπλισμός|Εργαλεία|Καλάμια|Μηχανισμοί|Ρούχα|Ένδυση|Τσάντες|Κουτιά|Αρματωσιές|Αναλώσιμα')
# ζεύγη (g, mm) από τις παραλλαγές· 21312: η παραλλαγή γράφει «155gr», το χαρακτηριστικό «15,5gr»
PAIRS = {21105: [(100, 200), (60, 170), (40, 150)], 21167: [(10, 100), (6, 80)], 21312: [(15.5, 80), (8, 66), (6, 55)],
         21359: [(100, 158), (80, 146), (60, 133)], 21415: [(6, 95), (5, 70)], 21609: [(19, 125), (13, 90)]}
KN = {'egi': 'squid jig (egi)', 'octo': 'octopus jig', 'tai': 'tai rubber / tenya', 'slow': 'slow pitch jig', 'jig': 'metal jig',
      'micro': 'casting / micro jig', 'minnow': 'minnow', 'popper': 'popper', 'pencil': 'stickbait / pencil', 'soft': 'soft plastic',
      'head': 'jig head', 'inch': 'inchiku', 'jerk': 'jerkbait', 'vib': 'vibration / blade', 'spoon': 'spoon', 'other': 'lure'}
CATK = [('Καλαμαριέρ|Θραψαλ', 'egi'), ('Χταποδ', 'octo'), ('Tai Rubber', 'tai'), ('Inchiku', 'inch'), ('Slow Jigging', 'slow'),
        ('Πλάνοι LRF', 'micro'), ('Πλάνοι', 'jig'), ('Μολυβοκεφ', 'head'), ('Popper', 'popper'), ('Pencil|Top Water', 'pencil'),
        ('Minnow', 'minnow'), ('Σιλικόν', 'soft'), ('Jerk', 'jerk'), ('Vibration|Blade', 'vib'), ('Κουτάλ|Spoon', 'spoon')]
GENERIC = r'^(Πλάνοι|Πλάνος|Νήμα|Νημα|Νήματα|Πετονιά|Πετονιές|Καλαμαριέρα|Καλαμαριέρες|Θραψαλιέρα|Χταποδιέρα|Μολυβοκεφαλές|Μολυβοκεφαλή|Αγκίστρια|Αγκίστρι|Σιλικόνες|Σιλικόνη|Τεχνητό)\s+'
ROWS, SEEN = [], set()


def clean(s):
    return re.sub(r'\s+', ' ', (s or '').replace('&amp;', '&').replace('&#8211;', '–')).strip()


def num(s):
    m = re.search(r'\d+(?:[.,]\d+)?', s or '')
    return float(m.group().replace(',', '.')) if m else None


def g(x):
    return ('%g' % round(x, 3)).replace('.', ',')


def brand_map(d):
    m = {}
    for f in glob.glob(os.path.join(d, '*.json')):
        for r in json.load(open(f, encoding='utf-8')):
            m.setdefault(r[1].lower().replace(' ', ''), r[1])
    m['oceanic'] = 'Oceanic Team'  # το κατάστημα γράφει «OCEANIC» και «Oceanic Team …» στον τίτλο
    return m


def add(kind, brand, name, d):
    name = clean(name)
    k = kind + '|' + brand.lower() + '|' + name.lower()
    if not name or k in SEEN:
        return
    SEEN.add(k)
    d = {x: v for x, v in d.items() if v not in (None, '', [])}
    ROWS.append([kind, brand, name, dict([('model', brand + ' ' + name)] + list(d.items()))])


def base_name(p, brand):
    n = clean(p['n'])
    n = re.sub(GENERIC, '', n, flags=re.I)
    for b in {brand, brand.replace(' ', ''), brand.upper()}:
        n = re.sub(r'(^|\s)' + re.escape(b) + r'(\s|$)', ' ', n, flags=re.I)
    n = re.sub(r'^(Oceanic\s+)?Team\s+', '', clean(n)) if brand == 'Oceanic Team' else n
    n = re.sub(r'\s+-\s*[A-Z]\d{3,5}$', '', clean(n))  # κωδικός καταστήματος στο τέλος
    return clean(n).strip(' –-') or clean(p['n'])


def hook_size(s):
    s = clean(s).replace('No', '').replace('#', '').strip()
    if re.fullmatch(r'\d+/0', s): return s
    if re.fullmatch(r'\d+', s): return '#' + s
    return None


def main(src, dst, ddir):
    bm = brand_map(ddir)
    for p in json.load(open(src, encoding='utf-8')):
        cats = p['cats']
        if any(SKIP.search(c) for c in cats):
            continue
        a = {k: [clean(x) for x in v] for k, v in p['attrs'].items()}
        braw = (a.get('Κατασκευαστής') or [''])[0]
        if not braw or braw in ('OEM',):
            continue
        brand = bm.get(braw.lower().replace(' ', ''), ' '.join(w.capitalize() for w in braw.split()))
        name = base_name(p, brand)
        C = ' '.join(cats)
        if re.search('Αγκίστρ|Assist Hook', C) and not re.search('Τεχνητά', C):
            szs = [s for s in (hook_size(x) for x in a.get('Μέγεθος', []) + a.get('Μέγεθος Αγκιστριού', [])) if s]
            spec = 'assist hook' if 'Assist' in C else 'hook'
            if szs:
                for s in szs:
                    add('hook', brand, name + ' ' + s, {'spec': spec, 'sz': [s]})
            else:
                add('hook', brand, name, {'spec': spec})
            continue
        if re.search('Νήματα|Πετονί', C):
            dias = [num(x) for x in a.get('Διάμετρος', []) if num(x) and 'mm' in x.lower()]
            pe_d = [num(x) for x in a.get('Διάμετρος', []) if num(x) and 'mm' not in x.lower()]
            Ls = [num(x) for x in a.get('Μήκος Νήματος-Πετονιάς', []) if num(x)]
            pes = pe_d + [num(x) for x in a.get('Μέγεθος', []) + a.get('P.E.', []) + a.get('P.E', []) if 'PE' in x.upper() or re.fullmatch(r'[\d.,]+', x)]
            lbs = [num(x) for x in a.get('Μέγεθος', []) if 'lb' in x.lower()]
            if re.search('fluoro', C + ' ' + p['n'], re.I): mat = 'fluorocarbon'
            elif 'Νήματα' in cats or 'Assist Braid' in cats or pe_d or re.search(r'\bPE\b|braid|\bX\s?\d\b|Νήμα|Νημα', p['n'], re.I): mat = 'braided'
            else: mat = 'monofilament'
            kind = 'leader' if re.search('leader|Assist', C + ' ' + p['n'], re.I) else 'line'
            qty = Ls[0] if len(Ls) == 1 else None
            tail = (' · %d m' % qty) if qty else ''
            variants = [('%s mm' % g(x), '%s mm' % g(x)) for x in dias] or [('PE ' + g(x), 'PE ' + g(x)) for x in pes] or \
                       [('%s lb' % g(x), '%s lb (%s kg)' % (g(x), g(round(x * 0.45359, 1)))) for x in lbs] or [('', '')]
            for nm, sp in variants:
                add(kind, brand, (name + ' ' + nm).strip(), {'spec': mat + (' · ' + sp if sp else '') + tail, 'qty': qty})
            continue
        if not re.search('Τεχνητά|Καλαμαριέρ|Θραψαλ|Χταποδ|Tai Rubber|Πλάνοι|Μολυβοκεφ|Inchiku|Σιλικόν|Minnow|Popper|Pencil', C):
            continue
        kind = next((k for pat, k in CATK if re.search(pat, C)), 'other')
        ws = sorted({num(x) for x in a.get('Βάρος Τεχνητού', []) + a.get('Βάρος', []) if num(x)})
        ls = sorted({num(x) for x in a.get('Μήκος Τεχνητού', []) if num(x)})
        if not ws:
            ws = sorted({float(m.replace(',', '.')) for m in re.findall(r'(\d+(?:[.,]\d+)?)\s*(?:g|gr|γρ)\b', p['n'], re.I)})
        sink = [x for x in a.get('Ρυθμός Βύθισης', []) if num(x)]
        egi = re.search(r'#\s*(\d(?:[.,]\d)?)\b', p['n'])
        egisz = [num(x) for x in a.get('Μέγεθος', []) if re.fullmatch(r'(No|#)?\s*\d(?:[.,]\d)?', x)] if kind == 'egi' else []
        def spec(mm=None, extra=None):
            s = [KN[kind]]
            if mm: s.append('%d mm' % mm)
            if len(sink) == 1: s.append('sink %s s/m' % g(num(sink[0])))
            if extra: s.append(extra)
            return ' · '.join(s)
        nm_has = lambda x: re.search(r'(?<![\d.,])%s\s*(g|gr|γρ)\b' % re.escape(g(x)).replace(',', '[.,]'), name, re.I)
        if p['id'] in PAIRS:
            for w, mm in PAIRS[p['id']]:
                add('lure', brand, '%s %d mm %s g' % (name, mm, g(w)), {'spec': spec(mm), 'kind': kind, 'w': [float(w)]})
        elif len(ws) > 1:
            mm = ls[0] if len(ls) == 1 else None
            for w in ws:
                add('lure', brand, name if nm_has(w) else '%s %s g' % (name, g(w)), {'spec': spec(mm), 'kind': kind, 'w': [w]})
        elif kind == 'egi' and len(egisz) > 1 and not egi:
            for s in egisz:
                add('lure', brand, '%s #%s' % (name, g(s)), {'spec': spec(None, '#' + g(s)), 'kind': kind, 'w': ws})
        else:
            mm = ls[0] if len(ls) == 1 else None
            add('lure', brand, name, {'spec': spec(mm, ('#' + g(num(egi[1]))) if egi and kind == 'egi' else None), 'kind': kind, 'w': ws})
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in ROWS) + '\n]\n')
    print(len(ROWS), dict(Counter(r[0] for r in ROWS)), 'with w:', sum(1 for r in ROWS if r[3].get('w')))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
