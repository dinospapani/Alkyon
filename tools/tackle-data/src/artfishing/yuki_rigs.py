# Yuki 2027 · δεμένα αγκίστρια (σελ. 182-183) και έτοιμες αρματωσιές (σελ. 184-189), 2/12/2026.
# Δεμένα αγκίστρια → hook (sz από τον κατάλογο, γραμμένα με το χέρι). Αρματωσιές → acc rig, μία γραμμή ανά σειρά,
# με όλα τα νούμερα και τις διαμέτρους από τους πίνακες (εξαγωγή από λέξεις).
# Χρήση: python3 yuki_rigs.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys
TIED = [
 ('YM01 Tied CX01 Seaguar', ['6', '5', '4', '2'], 'bait hook · tied · CX01 on Seaguar fluorocarbon 0,26-0,28 mm · 2 m · ref. YM01'),
 ('YM15 Tied CX01', ['10', '8', '6', '5', '4', '3', '2', '1', '1/0'], 'bait hook · tied · CX01 on Invisible 0,26-0,35 mm · 2 m · ref. YM15'),
 ('YM16 Tied CX01', ['10', '8', '6', '4'], 'bait hook · tied · CX01 on Invisible 0,18-0,26 mm · 2 m · ref. YM16'),
 ('YM20 Tied NR Black', ['20', '18', '16', '14', '12'], 'bait hook · tied · NR black · 0,12 mm · 1 m · ref. YM20'),
 ('YM21 Tied NR Nickel', ['20', '18', '12'], 'bait hook · tied · NR nickel · 0,10-0,18 mm · 1 m · ref. YM21'),
 ('YM22 Tied', ['18', '16', '14', '12'], 'bait hook · tied · 0,10-0,16 mm · 1 m · ref. YM22'),
 ('Chinu Black Nickel Tied', ['12', '10', '8', '6', '4', '2', '1', '1/0', '2/0', '3/0'], 'bait hook · tied · chinu · black nickel · 0,22-0,40 mm · 2 m · ref. SSMEC'),
 ('Jig Oshi Assist', ['3/0', '5/0'], 'assist hook for jigs · ref. JS-OS'),
]
SER = [(r'^SSAT0\d', 'Atlantic Surf Rig'), (r'^SSS\d', 'Surf Rig Seaguar'), (r'^SSSH', 'Shore Rig'), (r'^MI\d', 'Squid Jig Rig'),
       (r'^SSB\d', 'Boat Rig'), (r'^SSV3', 'Boat 3 Hooks Rig'), (r'^SSV[A-F]$', 'Multiple Rig')]
def key(s): return (1, int(s[:-2])) if s.endswith('/0') else (0, -int(s))
if __name__ == '__main__':
    d = fitz.open(sys.argv[1]); grp = {}
    for pn in range(184, 190):
        ws = d[pn - 1].get_text('words')
        for w in ws:
            if not re.match(r'^(SS[A-Z]{1,3}\d{0,3}[A-Z]?\d{0,2}|MI\d{3})$', w[4]): continue
            yc = (w[1] + w[3]) / 2
            t = [v[4] for v in sorted([v for v in ws if abs((v[1] + v[3]) / 2 - yc) < 3 and v[0] > w[2] - 1 and v[0] - w[2] < 130], key=lambda v: v[0])]
            if not t or not re.match(r'^\d', t[0]): continue
            s = next((n for p, n in SER if re.match(p, w[4])), None)
            if not s: continue
            sid = re.match(r'^(SSAT0\d|SSS\d|SSSH[A-E]|MI\d{3}|SSB\d|SSV3|SSV[A-F])', w[4]).group(1)
            g = grp.setdefault((s, sid), {'sz': set(), 'dia': set(), 'refs': []}); g['refs'].append(w[4])
            if s == 'Squid Jig Rig': g['dia'].add(t[3]); g['len'] = t[0] + ' m'; g['hooks'] = t[2]; continue
            if s == 'Boat 3 Hooks Rig': g['sz'].update(x.lstrip('0') for x in re.split(r'-', t[0]) if x.isdigit()); g['dia'].add(t[1]); continue
            if s == 'Multiple Rig': g['dia'].update(t[:2]); continue
            for x in t[:2]:
                if re.match(r'^\d[\d.,-]*$', x): g['dia'].add(x.replace('.', ','))
            for x in t[2:5]:
                if re.match(r'^\d{1,2}(?:/0)?$', x): g['sz'].add(x.lstrip('0') or '0'); break
    out = [['hook', 'Yuki', n, {'model': 'Yuki ' + n, 'spec': s, 'sz': z}] for n, z, s in TIED]
    for (s, sid), g in grp.items():
        sz = sorted(g['sz'], key=key)
        parts = ['rig', ('hook sizes ' + ', '.join(sz)) if sz else None, ('line ' + ', '.join(sorted(g['dia'])) + ' mm') if g['dia'] else None,
                 ('%s hooks · %s' % (g['hooks'], g['len'])) if 'len' in g else None, ('hooks BX50 3/0-5/0' if sid == 'SSB9' else '10 + 1/0' if sid == 'SSB8' else None), 'ref. ' + sid]
        nm = '%s %s' % (s, sid)
        out.append(['acc', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p), 'kind': 'rig'}])
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in out: print(r[2], '|', r[3]['spec'])
