# Yuki 2027 · νήματα (σελ. 143-165 του PDF), 2/12/2026.
# Κάθε κωδικός NY… είναι ένα μέγεθος/μπομπίνα: μία γραμμή ανά κωδικό.
# Η σειρά κάθε κωδικού βγαίνει από το πρόθεμα (RULES), που αντιστοιχίστηκε με το μάτι σε κάθε σελίδα.
# Ø, kg, lb και μέτρα βγαίνουν από τις λέξεις της ίδιας γραμμής του πίνακα και την ετικέτα «NN mt» πάνω από τον πίνακα.
# Φθοράνθρακες → leader. Μονόκλωνα «Leader» και «Invisible Pink» → leader. Τα υπόλοιπα → line.
# Έξω: tapered/shock leaders (Kei Cast, Safu Cast, Saikou Shock Leader, Taper Line) με κωδικούς CR…,
# και Carrera NYGA (μπομπίνες με μήκος σε μέτρα στον πίνακα, ασαφές). Θα μπουν σε επόμενο πέρασμα.
# Χρήση: python3 yuki_lines.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys

# (πρόθεμα, σελίδες ή None, σειρά, τύπος, χρώμα, kind)
RULES = [
 ('NYSP8M', None, 'Saikou Braid Prime 8X Multicolor', 'braid 8', 'multicolor', 'line'),
 ('NYSP8F', None, 'Saikou Braid Prime 8X Fluo Green', 'braid 8', 'fluo green', 'line'),
 ('NYS8G', None, 'Saikou Braid 8X Light Grey', 'braid 8', 'light grey', 'line'),
 ('NYS8D', None, 'Saikou Braid 8X Dark Green', 'braid 8', 'dark green', 'line'),
 ('NYS8F', None, 'Saikou Braid 8X Fluo Green', 'braid 8', 'fluo green', 'line'),
 ('NYS8M', None, 'Saikou Braid 8X Multicolor', 'braid 8', 'multicolor (10 m)', 'line'),
 ('NYS8P', None, 'Saikou Braid 8X Pink', 'braid 8', 'pink', 'line'),
 ('NYPNM', None, 'Neox Premium PE 8X Multicolor', 'braid 8', 'multicolor (5 m)', 'line'),
 ('NYPN', None, 'Neox Premium PE 8X', 'braid 8', 'chartreuse', 'line'),
 ('NYPO', None, 'Ultra PE One', 'braid 8', 'chartreuse', 'line'),
 ('NYPG', None, 'Ultra PE Egi', 'braid 8', 'yellow', 'line'),
 ('NYPC', None, 'Ultra PE Cast', 'braid 8', 'multicolor', 'line'),
 ('NYS10K', None, 'Seaguar Kaori', 'fluorocarbon', 'clear', 'leader'),
 ('NYSK', None, 'Seaguar Kaori', 'fluorocarbon', 'clear', 'leader'),
 ('NYSNB', None, 'Seaguar Neox Big Game', 'fluorocarbon', 'clear', 'leader'),
 ('NYSN', (159,), 'Seaguar Neox', 'fluorocarbon', 'clear', 'leader'),
 ('NYSN', (148,), 'Next Gen Sand', 'monofilament', 'sand', 'line'),
 ('NYST', None, 'Seaguar Saikou Stiff', 'fluorocarbon', 'clear', 'leader'),
 ('NYSS', None, 'Seaguar Saikou Soft', 'fluorocarbon', 'clear', 'leader'),
 ('NYSL', None, 'Seaguar Final Line', 'fluorocarbon', 'clear', 'leader'),
 ('NYSZ', None, 'Seaguar ZR Sea Bass', 'fluorocarbon', 'clear', 'leader'),
 ('NYSQ', None, 'Seaguar QR3', 'fluorocarbon', 'clear', 'leader'),
 ('NYSG', None, 'Seaguar Goku', 'fluorocarbon', 'clear', 'leader'),
 ('NYSW', None, 'Seaguar Sawa', 'fluorocarbon', 'clear', 'leader'),
 ('NYMI', None, 'Mite', 'fluorocarbon', 'clear', 'leader'),
 ('NYIGO', None, 'IGFA Orange', 'monofilament', 'orange', 'line'),
 ('NYIGB', None, 'IGFA Blue', 'monofilament', 'blue', 'line'),
 ('NYIPG', None, 'Invisible Big Game Pink', 'monofilament', 'pink', 'line'),
 ('NYIP', None, 'Invisible Pink', 'monofilament', 'pink', 'leader'),
 ('NYIBK', None, 'Invisible Blue Knot', 'monofilament', 'blue', 'line'),
 ('NYIF', None, 'Invisible Fluo', 'monofilament', 'yellow fluo', 'line'),
 ('NYIR', None, 'Invisible Red', 'monofilament', 'red', 'line'),
 ('NYIN', None, 'Invisible', 'monofilament', 'clear', 'line'),
 ('NYKF', None, 'Kenta Fluo', 'monofilament', 'yellow fluo', 'line'),
 ('NYKC', None, 'Kenta Carp', 'monofilament', 'dark green', 'line'),
 ('NYKE', None, 'Kenta', 'monofilament', 'cherry', 'line'),
 ('NYKJ', None, 'Koji', 'monofilament', 'green fluo', 'line'),
 ('NYIV', None, 'Invictus', 'monofilament', 'light grey-violet', 'line'),
 ('NYNG', None, 'Next Gen Pink', 'monofilament', 'pink', 'line'),
 ('NYNS', None, 'Next Gen Sand', 'monofilament', 'sand', 'line'),
 ('NYMA', None, 'Maru', 'monofilament', 'red', 'line'),
 ('NYFD', None, 'FD 3G', 'monofilament', 'salmon', 'line'),
 ('NYMS', None, 'Massimo One', 'monofilament', 'clear', 'line'),
 ('NYOR', None, 'Orata', 'monofilament', 'salmon', 'line'),
 ('NYCAR', None, 'Carboline', 'monofilament', 'black', 'line'),
 ('NYTL', None, 'Level Top', 'monofilament', 'clear', 'line'),
 ('NYCA', None, 'Carrera', 'monofilament', 'clear', 'line'),
 ('NYX', None, 'X1', 'monofilament', 'clear', 'line'),
 ('NY11F', None, '111 Feeder', 'monofilament', 'brown', 'line'),
 ('NYCM', None, 'Carp Match', 'monofilament', 'brown', 'line'),
 ('NYSU', None, 'Sure Carp', 'monofilament', 'dark green', 'line'),
 ('NYMT', None, 'Max Trout', 'monofilament', 'multicolor (50 cm)', 'line'),
 ('NYMG', None, 'Max Trout Green', 'monofilament', 'green fluo', 'line'),
 ('NYLE', None, 'Leader', 'monofilament', 'clear', 'leader'),
]
BRAID_SIZE = ('NYSP8', 'NYS8', 'NYPN')   # Ø · ref · PE · kg · lb  (NYPN: Ø · PE · ref · kg · lb)
NUM = re.compile(r'^\d+(?:[.,]\d+)?$')
def f(s): return float(s.replace(',', '.'))

def extract(pdf):
    d = fitz.open(pdf); out = []
    for pn in range(143, 166):
        p = d[pn - 1]; ws = p.get_text('words')
        MT = [w for w in ws if w[4] in ('mt', 'mt.', 'm') and any(abs(v[1] - w[1]) < 3 and v[2] <= w[0] + 2 and NUM.match(v[4].replace('.', '')) for v in ws)]
        for w in ws:
            if not re.match(r'^NY[A-Z0-9][A-Z0-9\-/]{2,}$', w[4]) or w[4] == 'NYLON': continue
            yc = (w[1] + w[3]) / 2
            row = sorted([v for v in ws if abs((v[1] + v[3]) / 2 - yc) < 3 and v is not w], key=lambda v: v[0])
            left = [v[4] for v in row if v[2] <= w[0] + 1 and w[0] - v[2] < 70 and NUM.match(v[4])]
            right = [v[4] for v in row if v[0] >= w[2] - 1 and v[0] - w[2] < 140 and NUM.match(v[4])]
            # ετικέτα «NN mt» του ίδιου πίνακα: πάνω από τον κωδικό, αριστερά του ή λίγο δεξιά, η πιο κοντινή κάθετα
            mt = [m for m in MT if m[3] <= w[1] + 2 and -15 <= w[0] - m[0] < 80 and w[1] - m[3] < 450]
            sp = None
            if mt:
                m = min(mt, key=lambda m: (round((w[1] - m[1]) / 8), abs(w[0] - m[0]))); num = [v for v in ws if abs(v[1] - m[1]) < 3 and v[2] <= m[0] + 2 and m[0] - v[2] < 8]
                sp = num[-1][4].replace('.', '') if num else None
            out.append((pn, w[4], left, right, sp))
    return out

def g(x): return ('%g' % x).replace('.', ',')
def rows(ex):
    out = []; seen = set()
    for pn, ref, left, right, sp in ex:
        if ref in seen or ref.startswith('NYGA'): continue
        rule = next((r for r in RULES if ref.startswith(r[0]) and (r[1] is None or pn in r[1])), None)
        if not rule or not sp or not left: continue
        seen.add(ref)
        _, _, ser, typ, col, kind = rule
        pe = kg = lb = None
        if ref.startswith('NYPN'):
            dia, pe = f(left[-2]), f(left[-1]); kg, lb = f(right[0]), f(right[1])
        elif ref.startswith(BRAID_SIZE):
            dia = f(left[-1]); pe, kg, lb = f(right[0]), f(right[1]), f(right[2])
        else:
            dia = f(left[-1])
            if ref.startswith('NYIPG'): lb = f(right[0])
            elif ref.startswith('NYS10K'): pass
            elif len(right) >= 2: kg, lb = f(right[0]), f(right[1])
        L = float(sp)
        nm = '%s %s mm %s m' % (ser, g(dia), g(L))
        parts = [typ, g(dia) + ' mm', ('PE ' + g(pe)) if pe else None,
                 ' / '.join(x for x in [(g(kg) + ' kg') if kg else None, (g(lb) + ' lb') if lb else None] if x) or None,
                 g(L) + ' m', col, 'ref. ' + ref]
        out.append([kind, 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': ' · '.join(x for x in parts if x), 'qty': L}])
    n = [r[2] for r in out]; dup = {x for x in n if n.count(x) > 1}
    for r in out:
        if r[2] in dup: r[2] += ' ' + r[3]['spec'].split('ref. ')[1]; r[3]['model'] = 'Yuki ' + r[2]
    return out

if __name__ == '__main__':
    R = rows(extract(sys.argv[1])); json.dump(R, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    import collections
    c = collections.Counter(r[2].split(' 0')[0].split(' 1')[0] for r in R)
    for r in R[::25]: print(r[0], r[2], '|', r[3]['spec'])
    print(len(R), 'rows', collections.Counter(r[0] for r in R))
