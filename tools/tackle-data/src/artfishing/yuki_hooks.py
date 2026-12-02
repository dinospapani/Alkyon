# Yuki 2027 · αγκίστρια (σελ. 170-181 του PDF), 2/12/2026.
# Μία γραμμή ανά σειρά, με sz από τη σειρά «N.» του καταλόγου. Η εξαγωγή έγινε αυτόματα (λέξεις «N.» → πλησιέστερος τίτλος σειράς)
# και διορθώθηκε με το χέρι πάνω στις σελίδες (FIX). Χωρίς φωτογραφίες σε αυτό το πέρασμα.
# Τα δεμένα αγκίστρια και οι αρματωσιές (σελ. 182-189) μπαίνουν χωριστά.
# Χρήση: python3 yuki_hooks.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys
SZ = re.compile(r'^(\d{1,2}(?:/0)?)$')
FIX = {
 'Y005N': {'sz': ['20', '18', '16', '14', '12', '10', '8'], 'ref': 'Y005N'},
 'Y006N': {'sz': ['18', '16', '14', '12', '10', '8'], 'ref': 'Y006N', 'page': 174},
 'DX36': {'sz': ['18', '16', '14', '12', '9'], 'ref': 'YTDX36', 'page': 176},
 'ZT10': {'ref': 'YHZT10', 'note': 'special tournament'},
 'Y017': {'ref': 'Y017'}, 'Y007': {'ref': 'Y007'}, 'Y119': {'ref': 'Y119'},
 'CX300': {'ref': 'YHCX300'}, 'ZX100': {'ref': 'YHZX100'}, 'BX500': {'ref': 'YHBX500'},
 'BX48': {'note': 'with swivel, for tuna'},
 '6700 Tuna Hook': {'sz': ['4', '3', '2', '1'], 'ref': 'Y6700', 'page': 181, 'note': 'stainless steel, for tuna and big fish'},
 'NR NICKEL': {'name': 'NR Nickel'}, 'NR BLACK': {'name': 'NR Black'},
}

def key(s):  # 20 … 1, 1/0 … 10/0
    return (1, int(s[:-2])) if s.endswith('/0') else (0, -int(s))

def extract(pdf):
    d = fitz.open(pdf); res = {}
    for pn in range(170, 182):
        p = d[pn - 1]; ws = p.get_text('words'); D = p.get_text('dict')
        T = [(fitz.Rect(s['bbox']), s['text'].strip()) for b in D['blocks'] for l in b.get('lines', []) if abs(l['dir'][1]) < 0.5
             for s in l['spans'] if s['size'] >= 17 and re.search(r'[A-Z0-9]{2}', s['text'])]
        T = [t for t in T if t[1] not in ('MADE IN', 'JAPAN', 'FLATTED', 'RINGED', 'TIED HOOKS') and not t[1].startswith('ANZUELOS')]
        for n in [w for w in ws if w[4] == 'N.']:
            row = sorted([v for v in ws if abs(v[1] - n[1]) < 4 and v[0] > n[2]], key=lambda v: v[0])
            sz = []; last = n[2]
            for v in row:  # μόνο ο πίνακας αυτής της σειράς: σταματά σε λέξη που δεν είναι μέγεθος ή σε μεγάλο κενό
                if not SZ.match(v[4]) or v[0] - last > 90: break
                sz.append(v[4]); last = v[2]
            cand = [t for t in T if t[0].y1 <= n[1] + 2]
            if not cand: continue
            t = min(cand, key=lambda t: (n[1] - t[0].y1) + 0.3 * max(0, abs((t[0].x0 + t[0].x1) / 2 - n[0]) - 150))
            r = res.setdefault(t[1], {'page': pn, 'sz': [], 'ref': None})
            r['sz'] += sz
            if r['ref'] is None:
                rw = [w for w in ws if w[4] == 'Ref.' and abs(w[1] - t[0].y1) < 40 and abs(w[0] - t[0].x0) < 80]
                if rw:
                    nx = sorted([v for v in ws if abs(v[1] - rw[0][1]) < 3 and v[0] > rw[0][2]], key=lambda v: v[0]); r['ref'] = nx[0][4] if nx else None
    for k, v in FIX.items():
        r = res.setdefault(k, {'page': v.get('page'), 'sz': [], 'ref': None}); r.update({x: y for x, y in v.items() if x != 'page'})
    return res

def rows(res):
    out = []
    for k, r in res.items():
        sz = sorted(set(r['sz']), key=key)
        if not sz: continue
        nm = r.get('name') or k
        parts = ['bait hook', r.get('note'), 'sizes ' + ', '.join(sz), ('ref. ' + r['ref']) if r.get('ref') else None]
        out.append(['hook', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p), 'sz': sz}])
    return out

if __name__ == '__main__':
    R = rows(extract(sys.argv[1])); json.dump(R, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in R: print(r[2], '|', r[3]['spec'])
    print(len(R), 'hooks')
