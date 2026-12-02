# Yuki 2027 · μολύβια (σελ. 200-203 του PDF), 2/12/2026.
# Μία γραμμή ανά σειρά, με όλα τα βάρη (και χρώματα) από τους πίνακες. Έξω: κασετίνες/dispensers και συλλογές
# (Long Drop, Mascote, Soft Leads Tube, Ultra-Calibrated, Anchor, Lead Boxes, Compartment), σκόνη βαφής, dipstick.
# Χρήση: python3 yuki_sinkers.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys
S = {'PPFD': 'Fat Drop Lead White', 'PPLA': 'Extra Tear Drop Lead', 'PPLC': 'Competition Tear Drop Lead', 'PPPR': 'Accuracy Lead',
     'PPES': 'Lead Ball', 'PLOA': 'Diamond Lead', 'PLSCVG': 'Grapple Lead Winds', 'PLOSCG': 'Grapple Lead', 'PLOSFG': 'Fly Surf Grapple',
     'PLOCB': 'Spherical Lead', 'PLOCN': 'Casting Lead New', 'PLOO': 'Ojiva Lead', 'PLOP': 'Portuguese Lead', 'PLOPI': 'Pyramidal Lead'}
NOTE = {'PPLC': 'interchangeable, for competition', 'PPPR': 'calibrated, for competition', 'PLOCB': 'glow', 'PLOCN': 'glow', 'PLOP': 'glow', 'PLOPI': 'glow'}
def f(s): return float(s.replace(',', '.'))
def g(x): return ('%g' % x).replace('.', ',')
if __name__ == '__main__':
    d = fitz.open(sys.argv[1]); acc = {}
    for pn in range(200, 204):
        ws = d[pn - 1].get_text('words')
        for w in ws:
            m = re.match(r'^(P[A-Z]{2,7})\d', w[4])
            if not m or m.group(1) not in S: continue
            yc = (w[1] + w[3]) / 2
            t = [v[4] for v in sorted([v for v in ws if abs((v[1] + v[3]) / 2 - yc) < 3 and v[0] > w[2] - 1 and v[0] - w[2] < 120], key=lambda v: v[0])]
            if not t or not re.match(r'^\d+(?:[.,]\d+)?$', t[0]): continue
            a = acc.setdefault(m.group(1), {'w': set(), 'c': []})
            a['w'].add(f(t[0]))
            col = ' '.join(x for x in t[1:3] if re.match(r'^[A-Z][a-z]+(?:/[A-Z][a-z]+)?$', x) and x != 'Glow')
            if col and col not in a['c']: a['c'].append(col)
    acc['PTR'] = {'w': {20.0, 70.0, 100.0}, 'c': []}; S['PTR'] = 'Screw Lead Fishing Tube'
    out = []
    for k, a in acc.items():
        ws = sorted(a['w']); nm = S[k]
        parts = ['sinker', NOTE.get(k), ', '.join(g(x) for x in ws) + ' g', ('colours ' + ', '.join(a['c'])) if a['c'] else None, 'ref. ' + k]
        out.append(['acc', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p), 'kind': 'sinker'}])
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in out: print(r[2], '|', r[3]['spec'])
