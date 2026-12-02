# Yuki 2027 · στριφτάρια και παραμάνες (σελ. 194-199 του PDF), 2/12/2026.
# Οι γραμμές «ΚΩΔ-ΝΝΝ | νούμερο | kg | …» βγαίνουν από τις λέξεις της σελίδας. Η περιγραφή και το είδος κάθε σειράς
# γράφτηκαν με το χέρι από τις σελίδες (D).
# Έξω: δακτύλιοι/σωληνάκια σύσφιξης (EYTOA, EYTOD, TRA), πλαστικές παραμάνες (EECF), surf snaps (EESC),
# ERPF/ERPM/ERPP (μεγέθη S/M/L χωρίς αντοχή). Θα έπεφταν στα «Άλλα».
# Χρήση: python3 yuki_swivels.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys

D = {  # σειρά: (περιγραφή, kind)
 'EYTPL': ('Triple Swivel Luminous Beads', 'swivel'), 'EYTP': ('Triple Swivel Red Beads', 'swivel'),
 'EYN': ('Niskvan Snap', 'snap'), 'EYB': ('Barrel Swivel', 'swivel'), 'EYRD': ('Double Rolling Swivel', 'swivel'),
 'EYDS': ('Double Safety Snap', 'snap'), 'EYRG': ('Rolling Swivel', 'swivel'), 'EYNS': ('Swivel Nice Snap', 'snap'),
 'EYI': ('English Snap', 'snap'), 'EYA': ('German Snap', 'snap'), 'EYCL': ('Crane Swivel with Snap', 'snap'),
 'EYIS': ('Swivel Insurance Snap', 'snap'), 'EYBLD': ('Barrel Swivel Snap Golden', 'snap'),
 'EYBLI': ('Barrel Swivel Snap Nickel', 'snap'), 'EYBLN': ('Barrel Swivel Snap Black', 'snap'),
 'EYS': ('Security Swivel', 'snap'), 'EYRF': ('Rolling Fast Snap', 'snap'),
 'EYR': ('Rolling Swivel', 'swivel'), 'EYCI': ('Crane Swivel Italian', 'swivel'), 'EYT': ('Triple Swivel', 'swivel'),
 'EYRSR': ('Rolling Swivel Screw Snap', 'snap'), 'EYSS': ('Super Security Swivel', 'snap'),
 'EPN': ('Pater Noster Swivel', 'swivel'), 'EYRL': ('Long Rolling Swivel', 'swivel'),
 'EYRT': ('Rolling Triple Swivel', 'swivel'), 'EYRE': ('Rolling Swivel with Snap', 'snap'),
 'EYRB': ('Ball Bearing Swivel', 'swivel'), 'EYRS': ('Ball Bearing Swivel with Snap', 'snap'),
 'EYIT': ('Italian Swivel', 'swivel'), 'ERR': ('Rolling Swivel Red', 'swivel'), 'ENSN': ('Nice Snap Black', 'snap'),
 'ELN': ('Swivel Safety Snap Black', 'snap'), 'ELD': ('Swivel Safety Snap Golden', 'snap'), 'ER': ('Rolling Swivel Budget', 'swivel'),
 'ERS': ('Rolling Swivel Snap', 'snap'), 'ETPL': ('Triple Swivel Red Beads Budget', 'swivel'),
 'ERTA': ('Double Swivel with Extension', 'swivel'), 'ESN': ('Safety Swivel Black', 'snap'),
 'ERBL': ('Rolling Stainless Tube Swivel', 'swivel'), 'EIS': ('Insurance Snap', 'snap'), 'AEF': ('Extra Strong Lure Ring', 'ring'),
}
EXTRA = [('acc', 'Yuki', 'Egi Lure Snap EYSQ-C', {'model': 'Yuki Egi Lure Snap EYSQ-C', 'spec': 'snap for egi and lures · ref. EYSQ-C', 'kind': 'snap'}),
         ('acc', 'Yuki', 'Lure Special Snap EEA-S', {'model': 'Yuki Lure Special Snap EEA-S', 'spec': 'lure snap · size S · ref. EEA-S', 'kind': 'snap'})]

def extract(pdf):
    d = fitz.open(pdf); out = []; seen = set()
    for pn in range(194, 200):
        ws = d[pn - 1].get_text('words')
        for w in ws:
            m = re.match(r'^([A-Z]{2,6})-(\d{1,4}|\d/0)$', w[4])
            if not m or m.group(1) not in D or w[4] in seen: continue
            seen.add(w[4]); yc = (w[1] + w[3]) / 2
            t = [v[4] for v in sorted([v for v in ws if abs((v[1] + v[3]) / 2 - yc) < 3 and v[0] > w[2] - 1 and v[0] - w[2] < 150], key=lambda v: v[0])]
            out.append((m.group(1), w[4], t))
    return out

# λάθη του καταλόγου στις στήλες (EYBLD-010/012) και κωδικός με τυπογραφικό (EYNLI-010 = EYBLI-010)
FIXT = {'EYBLD-010': ['10', '9'], 'EYBLD-012': ['12', '7']}
def rows(ex):
    out = []
    ex = ex + [('EYBLI', 'EYBLI-010', ['10', '9'])]
    for ser, ref, t in ex:
        t = FIXT.get(ref, t)
        desc, kind = D[ser]
        if len(t) >= 3 and t[1] in ('x', '+'): size, rest = t[0] + t[1] + t[2], t[3:]
        else: size, rest = (t[0] if t else ''), t[1:]
        kg = rest[0] if rest and re.match(r'^\d+(?:,\d+)?$', rest[0]) else None
        if ser in ('ELN', 'ELD', 'ESN', 'ERBL', 'ERS', 'ETPL', 'EIS', 'ER', 'ENSN', 'ERR'):  # «Num | Kg | Pc/bag»
            kg = rest[0] if rest and re.match(r'^\d+(?:,\d+)?$', rest[0]) else None
        size = size.replace('x', ' x ')
        nm = '%s %s #%s' % (desc, ser, size)
        parts = [desc.lower(), '#' + size, (kg + ' kg') if kg else None, 'ref. ' + ref]
        out.append(['acc', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p), 'kind': kind}])
    out += [list(x) for x in EXTRA]
    n = [r[2] for r in out]; dup = {x for x in n if n.count(x) > 1}
    for r in out:
        if r[2] in dup: r[2] += ' ' + r[3]['spec'].split('ref. ')[-1]; r[3]['model'] = 'Yuki ' + r[2]
    return out

if __name__ == '__main__':
    R = rows(extract(sys.argv[1])); json.dump(R, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in R[::8]: print(r[2], '|', r[3]['spec'])
    import collections; print(len(R), collections.Counter(r[3]['kind'] for r in R))
