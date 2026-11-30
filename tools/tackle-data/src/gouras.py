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

SKIP = re.compile('Κασετίνες|Βυθόμετρα|Πένσες|Εξοπλισμός Σκάφους|Κατάδυση|Camping|Μάσκες|Ρούχα|Ρουχισμός|Ένδυση|Τσάντες|Κουτιά|Θήκες|Ψαροντούφεκα|Βατραχοπέδιλα|Αναπνευστήρες|Combo|Bundles|Ανταλλακτικά|Αξεσουάρ Μηχανισμών|Αξεσουάρ Καλαμιών|Σκηνές|Ψυγεία|Σακίδια|Φακοί|Μαχαίρια|Ζυγαριές|Fish Grips|Απόχες|Δολώματα-Μαλάγρες|Ενισχυτικά')
# ζεύγη (g, mm) από τις παραλλαγές· 21312: η παραλλαγή γράφει «155gr», το χαρακτηριστικό «15,5gr»
PAIRS = {21105: [(100, 200), (60, 170), (40, 150)], 21167: [(10, 100), (6, 80)], 21312: [(15.5, 80), (8, 66), (6, 55)],
         21359: [(100, 158), (80, 146), (60, 133)], 21415: [(6, 95), (5, 70)], 21609: [(19, 125), (13, 90)]}
KN = {'egi': 'squid jig (egi)', 'octo': 'octopus jig', 'tai': 'tai rubber / tenya', 'slow': 'slow pitch jig', 'jig': 'metal jig',
      'micro': 'casting / micro jig', 'minnow': 'minnow', 'popper': 'popper', 'pencil': 'stickbait / pencil', 'soft': 'soft plastic',
      'head': 'jig head', 'inch': 'inchiku', 'jerk': 'jerkbait', 'vib': 'vibration / blade', 'spoon': 'spoon', 'other': 'lure'}
CATK = [('Καλαμαριέρ|Θραψαλ', 'egi'), ('Χταποδ', 'octo'), ('Tai Rubber', 'tai'), ('Inchiku', 'inch'), ('Slow Jigging', 'slow'),
        ('Πλάνοι LRF', 'micro'), ('Πλάνοι', 'jig'), ('Μολυβοκεφ', 'head'), ('Popper', 'popper'), ('Pencil|Top Water', 'pencil'),
        ('Minnow', 'minnow'), ('Σιλικόν', 'soft'), ('Jerk', 'jerk'), ('Vibration|Blade', 'vib'), ('Κουτάλ|Spoon', 'spoon')]
GENERIC = r'^(Καλάμι|Καλάμια|Μηχανισμός|Μηχανισμοί|ΜΟΛΥΒΟΚΕΦΑΛΕΣ|ΜΟΛΥΒΟΚΕΦΑΛΗ|ΚΑΛΑΜΑΡΙΕΡΑ|ΚΑΛΑΜΑΡΙΕΡΕΣ|ΠΛΑΝΟΙ|ΠΛΑΝΟΣ|ΑΓΚΙΣΤΡΙΑ|ΝΗΜΑ|Καλαμαριέρες|Πλάνοι|Πλάνος|Νήμα|Νημα|Νήματα|Πετονιά|Πετονιές|Καλαμαριέρα|Καλαμαριέρες|Θραψαλιέρα|Χταποδιέρα|Μολυβοκεφαλές|Μολυβοκεφαλή|Αγκίστρια|Αγκίστρι|Σιλικόνες|Σιλικόνη|Τεχνητό)\s+'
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
    for b in {brand, brand.replace(' ', ''), brand.upper()}:
        n = re.sub(r'(^|\s)' + re.escape(b) + r'(\s|$)', ' ', n, flags=re.I)
    n = clean(n)
    for _ in range(2):
        n = re.sub(GENERIC, '', n, flags=re.I)
        n = re.sub(r'^(Ψαρέματος|Ψαρεματος)\s+', '', n, flags=re.I)
    n = re.sub(r'^(Oceanic\s+)?Team\s+', '', clean(n)) if brand == 'Oceanic Team' else n
    n = re.sub(r'\s+-\s*[A-Z]\d{3,5}$', '', clean(n))  # κωδικός καταστήματος στο τέλος
    # ολόκληρες λέξεις με κεφαλαία (π.χ. «JIGPARA BUNTA DART») → «Jigpara Bunta Dart»· οι σύντομοι κωδικοί μένουν
    n = ' '.join(w.capitalize() if (w.isupper() and len(w) > 3 and not re.search(r'\d', w)) else w for w in n.split())
    return clean(n).strip(' –-') or clean(p['n'])


def hook_size(s):
    s = clean(s).replace('No', '').replace('#', '').strip()
    if re.fullmatch(r'\d+/0', s): return s
    if re.fullmatch(r'\d+', s): return '#' + s
    return None


def desc_spec(p):
    """«Τεχνικά χαρακτηριστικά» της περιγραφής: «Βάρος: 10,5 g», «Μήκος: 9,5 cm» (μόνο αν εμφανίζονται μία φορά)"""
    d = p.get('d', '')
    W = re.findall(r'Βάρος\s*:\s*(\d+(?:[.,]\d+)?)\s*(?:g|gr|γρ)\b', d, re.I)
    L = re.findall(r'Μήκος\s*:\s*(\d+(?:[.,]\d+)?)\s*(cm|mm)\b', d, re.I)
    w = float(W[0].replace(',', '.')) if len(set(W)) == 1 else None
    l = None
    if len(set(L)) == 1:
        v = float(L[0][0].replace(',', '.'))
        l = round(v * 10) if L[0][1].lower() == 'cm' else round(v)
    return w, l


ROD = [('Συρτής', 'troll', 'trolling rod'), ('Vertical Jigging|Micro', 'jig', 'jigging rod'), ('Ζόκα|Φύλακα', 'bottom', 'bottom rod'), ('Eging', 'egi', 'eging rod'), ('LRF', 'cast', 'LRF rod'), ('Slow Jigging', 'slow', 'slow jigging rod'), ('Shore Jigging', 'jig', 'shore jigging rod'),
       ('Tai Rubber', 'bottom', 'tai rubber rod'), ('Καθετής - Συρτής', 'bottom', 'boat rod'), ('Φύλακας|Kabura', 'bottom', 'bottom rod'),
       ('Surf', 'any', 'surf casting rod'), ('Spinning|Σιλικόνες', 'cast', 'spinning rod'), ('Καθετής', 'bottom', 'boat rod')]
REEL = [('Eging', 'spinning reel (eging)'), ('LRF', 'spinning reel (LRF)'), ('Slow Jig', 'jigging reel'), ('Shore Jigging', 'spinning reel (shore jigging)'),
        ('Tai Rubber', 'baitcasting reel (tai rubber)'), ('Surf', 'surf casting reel'), ('Συρτής', 'trolling reel'), ('Ηλεκτρικοί', 'electric reel'),
        ('Tenya', 'baitcasting reel (tenya)'), ('Καθετής', 'bottom reel'), ('Εγγλέζικο', 'match reel'), ('Spinning', 'spinning reel'),
        ('Καθέτου Τυμπάνου', 'baitcasting / conventional reel'), ('Οριζοντίου Τυμπάνου', 'spinning reel')]


def extra(p, a, cats, C, brand, name):
    """καλάμια, μηχανισμοί και αξεσουάρ· True αν το προϊόν μπήκε ή απορρίφθηκε εδώ"""
    if re.search(r'Καλάμια', C):
        tech, label = next(((t, l) for pat, t, l in ROD if re.search(pat, C)), ('any', 'rod'))
        mdl = a.get('Μοντέλο', [])
        mt = re.search(r'(\d+[.,]\d{1,2})\s*m\b', p['n'])
        if len(mdl) > 1:
            for m in mdl:
                add('rod', brand, name + ' ' + m, {'spec': label, 'tech': tech})
        else:
            sp = ([g(float(mt[1].replace(',', '.'))) + ' m'] if mt and not re.search(r'\d[.,]\d+\s*-\s*\d', p['n']) else []) + [label]
            add('rod', brand, (name + ' ' + mdl[0]) if mdl and mdl[0] not in name else name, {'spec': ' · '.join(sp), 'tech': tech})
        return True
    if re.search(r'Μηχανισμοί', C):
        label = next((l for pat, l in REEL if re.search(pat, C)), 'reel')
        szs = [x for x in a.get('Μέγεθος', []) if re.search(r'\d', x)]
        if szs:
            for sz in szs:
                add('reel', brand, name if sz in name else name + ' ' + sz, {'spec': label})
        else:
            add('reel', brand, name, {'spec': label})
        return True
    N = p['n']
    acc = None
    if re.search(r'Στριφτάρ|Swivel', N, re.I): acc = 'swivel'
    elif re.search(r'Παραμάν|Snap|Κλιπ', N, re.I): acc = 'snap'
    elif re.search(r'Split Ring|Solid Ring|Κρικ', N + ' ' + C, re.I): acc = 'ring'
    elif re.search(r'Χάντρ|Bead', N, re.I): acc = 'beads'
    elif re.search(r'Φωτάκι|LED|Starlight|Cyalume', N, re.I): acc = 'led'
    elif re.search(r'Μολύβ|Βαρίδ|Sinker|Κοντοφύλακ|Ζόκα', N + ' ' + C, re.I) and not re.search('Τεχνητά|Πλάνοι|Μολυβοκεφ|Καλαμαρ', C): acc = 'sinker'
    elif re.search(r'Αρματωσι|Αρματωμένες Κεφαλές|Παράμαλα|Πολυάγκιστρα', C) and not re.search(r'Tai Rubber|Inchiku', C): acc = 'rig'
    if acc:
        label = {'swivel': 'swivel', 'snap': 'snap', 'ring': 'split / solid ring', 'beads': 'beads', 'led': 'LED light', 'sinker': 'sinker', 'rig': 'rig'}[acc]
        szs = [x for x in a.get('Μέγεθος', []) + a.get('Βάρος', []) if re.search(r'\d', x)]
        if szs:
            for sz in szs:
                hs = hook_size(sz)
                t = hs if hs else sz.replace('gr', ' g').replace('No', '#')
                add('acc', brand, name + ' ' + clean(t), {'spec': label + ' · ' + clean(t), 'kind': acc})
        else:
            add('acc', brand, name, {'spec': label, 'kind': acc})
        return True
    if re.search(r'Τσαπαρί|Sabiki', C + ' ' + N, re.I):
        add('lure', brand, name, {'spec': 'sabiki', 'kind': 'sabiki'})
        return True
    return False


def main(src, dst, ddir):
    convert(json.load(open(src, encoding='utf-8')), ddir)
    write(dst)


def write(dst):
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in ROWS) + '\n]\n')
    print(len(ROWS), dict(Counter(r[0] for r in ROWS)), 'with w:', sum(1 for r in ROWS if r[3].get('w')))


def convert(data, ddir, extra_known=()):
    bm = brand_map(ddir)
    global KNOWN
    KNOWN = sorted({v[0] for p in data for v in [p['attrs'].get('Κατασκευαστής', [''])] if v and v[0]} | set(bm.values()) | {'Kendozo', 'Tsuriken', 'Tsurinoya', 'Tubertini', 'Cultiva', 'Oceanic Team'} | set(extra_known), key=len, reverse=True)
    for p in data:
        cats = p['cats']
        if any(SKIP.search(c) for c in cats):
            continue
        a = {k: [clean(x) for x in v] for k, v in p['attrs'].items()}
        braw = (a.get('Κατασκευαστής') or [''])[0]
        if not braw:
            m = re.search(r'Μάρκα\s*:\s*([^\n/]+)', p.get('d', ''))
            braw = clean(m[1]) if m else ''
        if not braw:
            low = ' ' + clean(p['n']).lower() + ' '
            braw = next((b for b in KNOWN if (' ' + b.lower() + ' ') in low), '')
        if not braw or braw.upper() in ('OEM',):
            continue
        brand = bm.get(braw.lower().replace(' ', ''), ' '.join(w.capitalize() for w in braw.split()))
        name = base_name(p, brand)
        C = ' '.join(cats)
        if extra(p, a, cats, C, brand, name):
            continue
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
        dw, dl = desc_spec(p)
        if not ws and dw: ws = [dw]
        if not ls and dl: ls = [dl]
        if not ws:
            ws = sorted({float(m.replace(',', '.')) for m in re.findall(r'(\d+(?:[.,]\d+)?)\s*(?:g|gr|γρ)\b', p['n'], re.I)})
        if not ws and a.get('Μοντέλο'):
            mw = [re.search(r'\((\d+(?:[.,]\d+)?)\s*(?:g|gr)\)', x) for x in a['Μοντέλο']]
            if all(mw): ws = sorted({float(m[1].replace(',', '.')) for m in mw})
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

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
