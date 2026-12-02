# Yuki 2027 · shock leaders / tapered lines (σελ. 154-156 του PDF), 2/12/2026. kind leader (τα Taper Line 220/250 m ως line), μία γραμμή ανά κωδικό.
# Λέξεις της γραμμής: Ø από-έως, χρώμα, kg από-έως, lb από-έως. Ο κατάλογος έχει ανακατέψει τις αντοχές του
# CRKE18C και του CRKB18C, γι' αυτό διορθώνονται (το 0,18-0,33 πάει ως 14,62 kg, όπως το CRKB16C).
# Χρήση: python3 yuki_shock.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys
S = [('CRSTL', 'Saikou Taper Line', 'monofilament · tapered line · multicolor, change every 25 m · 250 m'),
     ('CRTL5', 'Taper Line Cast', 'monofilament · tapered line · multicolor, change every 25 m · 220 m'),
     ('CRTL', 'Taper Line Cast', 'monofilament · tapered line · multicolor, change every 25 m · 220 m'),
     ('CRSS', 'Saikou Shock Leader', 'monofilament · tapered shock leader · 15 m × 10 pcs'),
     ('CR5S', 'Saikou Shock Leader Compact', 'monofilament · tapered shock leader · 15 m × 5 pcs'),
     ('CRSA', 'Safu Cast', 'monofilament · tapered shock leader · bicolor (7,5 m colour + 7,5 m clear) · 15 m × 10 pcs'),
     ('CRKE', 'Kei Cast', 'monofilament · tapered shock leader · 15 m × 10 pcs'), ('CRKB', 'Kei Cast', 'monofilament · tapered shock leader · 15 m × 10 pcs')]
FIX = {'CRKE18C': ('4,62-35,00', '9,9-77,36'), 'CRKB18C': ('4,62-14,62', '9,9-31,96')}
RNG = re.compile(r'^\d+[.,]\d+-\d+[.,]?\d*$')
if __name__ == '__main__':
    d = fitz.open(sys.argv[1]); out = []
    for pn in (154, 155, 156):
        ws = d[pn - 1].get_text('words')
        for w in ws:
            if not re.match(r'^CR[A-Z0-9-]{3,}$', w[4]) or w[4] == 'CRYSTAL': continue
            ser = next(s for s in S if w[4].startswith(s[0]))
            yc = (w[1] + w[3]) / 2
            row = [v for v in sorted([v for v in ws if abs((v[1] + v[3]) / 2 - yc) < 3], key=lambda v: v[0])]
            left = [v[4] for v in row if v[2] <= w[0] + 1 and w[0] - v[2] < 70]
            right = [v[4] for v in row if v[0] >= w[2] - 1 and v[0] - w[2] < 200]
            lj = ''.join(left).replace('.', ',')
            dia = lj if RNG.match(lj) else (left[-1].replace('.', ',') if left else '')
            rj = ' '.join(right)
            col = ' / '.join(x for x in re.findall(r'\b(Clear|Black|Orange|Yellow|Red)\b', rj))
            nums = re.sub(r'\s*-\s*', '-', rj)
            rr = re.findall(r'\d+(?:,\d+)?-\d+(?:,\d+)?', nums)
            kg, lb = (FIX[w[4]] if w[4] in FIX else (rr[0] if rr else None, rr[1] if len(rr) > 1 else None))
            nm = '%s %s mm%s' % (ser[1], dia, (' ' + col.split(' / ')[-1]) if col and col != 'Clear' else '')
            parts = [ser[2], 'Ø ' + dia + ' mm', col.lower() or None, (kg + ' kg') if kg else None, (lb + ' lb') if lb else None, 'ref. ' + w[4]]
            dd = {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p)}
            if ser[0] in ('CRSTL', 'CRTL5', 'CRTL'): dd['qty'] = 250.0 if ser[0] == 'CRSTL' else 220.0  # κωνικά κύρια νήματα → line
            out.append(['line' if 'qty' in dd else 'leader', 'Yuki', nm, dd])
    n = [r[2] for r in out]; dup = {x for x in n if n.count(x) > 1}
    for r in out:
        if r[2] in dup: r[2] += ' ' + r[3]['spec'].split('ref. ')[1]; r[3]['model'] = 'Yuki ' + r[2]
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in out: print(r[2], '|', r[3]['spec'])
