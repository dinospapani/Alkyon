# Yuki 2027 · φελλοί (σελ. 284-289 του PDF), 2/12/2026. Νέα κατηγορία αξεσουάρ «float» (απόφαση Dinos 2/12).
# Μία γραμμή ανά μοντέλο με τα γραμμάρια. Ονόματα από τους τίτλους της σελίδας (αντιστοίχιση ref → όνομα με το χέρι).
# Στο spec μπαίνουν μόνο γραμμάρια και ref (τα υλικά στο N είναι σημειώσεις, όχι ελεγμένα ανά μοντέλο).
# Γραμμάρια: από τη σειρά «Gr.» μετά το Ref. στο κείμενο. X-Fit (σελ. 285) με το χέρι.
# Χρήση: python3 yuki_floats.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys
N = {'FLV1S': ('10S', 'fiberglass stem · curved stem · bi-color starlite 3 mm'), 'FLV2S': ('20S', 'fiberglass stem · bi-color starlite 3 mm'),
     'FLV3S': ('30S', 'interline · bi-color starlite'), 'FLV4S': ('40S', 'bi-color starlite 4,5 mm'), 'FLV5S': ('50S', 'interline · bi-color starlite'),
     'FLV6S': ('60S', 'bi-color starlite 4,5 mm'),
     'FITE': ('Tenca', 'peacock feather · internal line'), 'FIHA': ('Hawk', 'plastic'), 'FIPW': ('Pure Waggler', 'plastic · starlite 4,5 mm'),
     'FISU': ('Supreme', 'curved stem'), 'FLGF': ('Güifor Sliding', 'flexy antenna'), 'FLCR': ('Carry Sliding', 'interchangeable flexy antenna'),
     'FLCT': ('Cartagena Sliding', 'interchangeable flexy antenna'), 'FLAC': ('Alicante Sliding', 'interchangeable flexy antenna'),
     'FLAL': ('Alba', 'starlite 2 mm'), 'FLSD': ('Sandra', 'plastic'), 'FLMO': ('Monaco', 'plastic'), 'FLVG': ('VGO', 'carbon'),
     'FLMR': ('Martinique', 'fiberglass'), 'FLGU': ('Guadeloupe', 'fiberglass'), 'FLTR': ('Trinidad', 'fiberglass'), 'FCMI': ('Mixto', 'plastic · steel'),
     'FLZA': ('Zay', 'plastic · starlite'), 'FCWI': ('Wizard', 'fiberglass · starlite'), 'FLBRU': ('Bruney', 'fiberglass'), 'FCSO': ('Soleil Sliding', 'internal line · starlite 4,5 mm'),
     'FCPI': ('Pierre', 'fiberglass'), 'FLCY': ('Carty', 'plastic'), 'FLPL': ('Planet', 'plastic'), 'FLAX': ('Axe', 'steel · internal line'),
     'FCVU': ('Vulna Sliding', 'fiberglass · internal line · starlite 4,5 mm'), 'FCBR': ('Bruney Sliding', 'fiberglass · internal line'),
     'FCCA': ('Cabo Sliding', 'carbon · internal line'), 'FCIB': ('Ibana Sliding', 'carbon · internal line'), 'FCM1': ('M1 Sliding', 'plastic · internal line'),
     'FCM2': ('M2 Sliding', 'plastic · internal line'), 'FCTE': ('Teo Sliding', 'plastic · internal line'), 'FCDO': ('Domus', 'plastic · in line')}
XFIT = {'FLX02A': ('X-Fit 02A Sliding', '1+0,75, 1,5+0,75, 2+0,75, 3+0,75'), 'FLX09S': ('X-Fit 09S Sliding', '2+1, 3+1, 4+1, 5+1, 6+1'),
        'FLX05C': ('X-Fit 05C Sliding', '1+0,75, 1,5+0,75, 2+0,75, 3+0,75'), 'FLX08L': ('X-Fit 08L Sliding', '2+1, 3+1, 4+1, 5+1, 6+1')}
NUM = re.compile(r'^\d+(?:[.,]\d+)?(?:\+\d+(?:[.,]\d+)?)?$')
def g(s): return ('%g' % float(s.replace(',', '.'))).replace('.', ',') if '+' not in s else s.replace('.', ',')
if __name__ == '__main__':
    d = fitz.open(sys.argv[1]); gr = {}
    for pn in range(284, 290):
        T = [t.strip() for t in d[pn - 1].get_text().split('\n') if t.strip()]
        for i, t in enumerate(T):
            if t == 'Ref.' and i + 1 < len(T) and T[i + 1] in N:
                ref = T[i + 1]; j = i + 2
                while j < len(T) and T[j] != 'Gr.' and T[j] != 'Ref.': j += 1
                vals = []
                if j < len(T) and T[j] == 'Gr.':
                    k = j + 1
                    while k < len(T) and (NUM.match(T[k]) or T[k] == '€'):
                        if T[k] != '€': vals.append(T[k])
                        k += 1
                gr[ref] = vals
    out = []
    for ref, (nm, note) in N.items():
        v = gr.get(ref, [])
        parts = ['float',  # τα υλικά/χαρακτηριστικά στο N δεν μπαίνουν: η σειρά τους στο κείμενο δεν δένει σίγουρα με το μοντέλο
 (', '.join(g(x) for x in v) + ' g') if v else None, 'ref. ' + ref]
        out.append(['acc', 'Yuki', nm + ' Float', {'model': 'Yuki ' + nm + ' Float', 'spec': ' · '.join(p for p in parts if p), 'kind': 'float'}])
    for ref, (nm, w) in XFIT.items():
        out.append(['acc', 'Yuki', nm + ' Float', {'model': 'Yuki ' + nm + ' Float', 'spec': 'float · stainless steel stem · lead progressive weighting · starlite · %s g · ref. %s' % (w, ref), 'kind': 'float'}])
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in out: print(r[2], '|', r[3]['spec'])
