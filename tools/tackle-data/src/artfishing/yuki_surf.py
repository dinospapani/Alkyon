# Yuki 2027 · καλάμια surf casting 3 τεμαχίων, beach ledgering, power, casting (σελ. 8-61 του PDF), 2/12/2026.
# Ο πίνακας REF/SECTIONS/LENGTH/CLOSED L./WEIGHT/POWER είναι κείμενο. Τα C.W. και OPTIMAL C.W. είναι εικόνες-σήματα
# (π.χ. «100/250»), γι' αυτό διαβάστηκαν με το μάτι μία φορά ανά xref (BADGE).
# Χωρίς φωτογραφίες: στον κατάλογο τα καλάμια είναι κάθετες λωρίδες.
# Combo καλάμι+μηχανή (PKAZN, PKATM, PKAHK) έξω.
# Χρήση: python3 yuki_surf.py <yuki.pdf> <out.json>
import pymupdf as fitz, re, json, sys

BADGE = {333: (90, 130), 499: (100, 170), 590: (100, 140), 624: (120, 160), 648: (80, 225), 649: (80, 130), 651: (80, 110),
 653: (80, 150), 707: (40, 140), 711: (75, 150), 715: (75, 110), 717: (50, 90), 736: (50, 150), 742: (60, 110), 744: (70, 140),
 850: (100, 350), 852: (130, 220), 863: (150, 800), 865: (150, 500), 917: (100, 350), 7858: (100, 250), 7864: (100, 180),
 7907: (100, 250), 7915: (100, 150), 7922: (100, 130), 7934: (100, 180), 7966: (100, 170), 8002: (100, 140), 8004: (100, 160),
 8006: (90, 130), 8029: (130, 250), 8030: (160, 190), 8032: (200, 400), 8034: (200, 600), 8036: (180, 300), 8044: (150, 250),
 8046: (120, 220), 8048: (100, 300)}
TITLE_FIX = {8: 'NEOX GRAPHENE G6'}           # ο τίτλος της σελ. 8 είναι εικόνα
SKIP = {'PKAZN', 'PKATM', 'PKAHK'}
# διορθώσεις από ανάγνωση της σελίδας (σήματα ανά ref ή εκτός μπλοκ)
FIX = {'CSSAH42': {'opt': (90, 130)},
       'CSSC42HH': {'cw': (100, 400), 'opt': (150, 350), 'POWER': 'HH'}, 'CSSC42MH': {'cw': (100, 350), 'opt': (130, 300)},
       'CSSDC42': {'title': 'SAIKOU CASTING DSC'}, 'CSSDC45': {'title': 'SAIKOU CASTING DSC'},
       'CSSWP50': {'LENGTH': '5,00 mt + mini 0,50 mt'}, 'CSSCP42HH': {'LENGTH': '4,20 mt', 'WEIGHT': ''},
       'CSSSC42': {'POWER': ''}, 'CSSSC45': {'POWER': ''}}
SECTION = [(8, 'surf casting'), (52, 'surf casting · beach ledgering'), (56, 'surf casting · power'), (58, 'surf casting · casting')]

def extract(pdf):
    d = fitz.open(pdf); out = []
    for pn in range(8, 62):
        p = d[pn - 1]; ws = p.get_text('words'); D = p.get_text('dict')
        spans = [s for b in D['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['text'].strip()]
        imgs = [(i['xref'], fitz.Rect(i['bbox'])) for i in p.get_image_info(xrefs=True)]
        hdrs = sorted([w for w in ws if w[4] in ('REF.', 'REF')], key=lambda w: w[1])
        gbs = sorted([w for w in ws if w[4] in ('BRAND', 'CARBON') and any(abs(v[1] - w[1]) < 4 and v[4] == 'TIP' for v in ws)], key=lambda w: w[1])
        gys = sorted({round(g[1]) for g in gbs})
        for h in hdrs:
            hy = h[1]
            cols = []
            for w in sorted([w for w in ws if abs(w[1] - hy) < 4], key=lambda w: w[0]):
                if cols and w[0] - cols[-1][1] < 8: cols[-1] = [cols[-1][0], w[2], cols[-1][2] + ' ' + w[4]]
                else: cols.append([w[0], w[2], w[4]])
            nxt = min([g for g in gys if g > hy] + [9999])
            refs = sorted([w for w in ws if re.match(r'^[A-Z]{2,}[0-9][A-Z0-9]*$', w[4]) and hy < w[1] < nxt and w[0] < h[0] + 40], key=lambda w: w[1])
            c = [s for s in spans if s['bbox'][3] <= hy + 1 and s['size'] >= 14 and re.search(r'[A-Z]{2}', s['text'])]
            title = TITLE_FIX.get(pn) or (max(c, key=lambda s: s['bbox'][3])['text'].strip() if c else '?')
            res = {}
            if nxt < 9999:
                g = [x for x in ws if abs(x[1] - nxt) < 4]
                row = [(xr, b) for xr, b in imgs if nxt + 8 < b.y0 < nxt + 45]
                def pick(xa, xb):
                    cc = [xr for xr, b in row if xa - 8 <= (b.x0 + b.x1) / 2 <= xb + 8]
                    return cc[0] if cc else None
                cw = [x for x in g if x[4] in ('C.W.', 'C.W')]; opt = [x for x in g if x[4] == 'OPTIMAL']
                if cw: res['cw'] = BADGE.get(pick(cw[0][0] - 5, cw[0][2] + 20))
                if opt: res['opt'] = BADGE.get(pick(opt[0][0], opt[0][0] + 70))
            for r in refs:
                if r[4] in SKIP: continue
                cells = {}
                for w in ws:
                    if abs((w[1] + w[3]) / 2 - (r[1] + r[3]) / 2) < 4 and w is not r:
                        xc = (w[0] + w[2]) / 2
                        cc = min(cols, key=lambda c: 0 if c[0] - 6 <= xc <= c[1] + 6 else min(abs(xc - c[0]), abs(xc - c[1])))
                        cells.setdefault(cc[2], []).append(w[4])
                o = {'page': pn, 'title': title, 'ref': r[4], **{k: ' '.join(v) for k, v in cells.items()}, **res}
                o.update(FIX.get(r[4], {}))
                if not any(x['ref'] == o['ref'] for x in out): out.append(o)
    return out

def g(x): return ('%g' % x).replace('.', ',')
def tc(s):
    s = s.replace('360˚', '360')
    return ' '.join(w if re.match(r'^(DSC|TRT|XH|HW|TW|HT|TT|H2|T2|G6|A4|\d+)$', w) else '-'.join(x.capitalize() for x in w.split('-')) for w in s.split())

def rows(ex):
    out = []
    for o in ex:
        m = re.search(r'(\d+(?:,\d+)?)\s*mt', o.get('LENGTH', ''))
        L = float(m.group(1).replace(',', '.')) if m else None
        Ls = ('%.2f' % L).replace('.', ',') if L else None
        sec = [s for p0, s in SECTION if o['page'] >= p0][-1]
        ser = tc(re.sub(r'\s+', ' ', o['title']))
        if o['ref'] in ('CSSAT42',): ser = 'Anura T'
        if o['ref'] in ('CSSAH42',): ser = 'Anura H'
        if o['ref'] in ('CSSC42HH', 'CSSC42MH'): ser += ' ' + o['ref'][-2:]
        name = ser + (' ' + Ls + ' m' if Ls else '')
        if o['ref'] == 'CSSWP50': name += ' + mini'
        wt = re.search(r'(\d+(?:,\d+)?)', o.get('WEIGHT', ''))
        cl = re.search(r'(\d+)', o.get('CLOSED L.', ''))
        pw = (o.get('POWER') or '').replace(' - 100', '').strip()
        parts = [(Ls + ' m') if Ls else None, ('CW %d-%d g' % o['cw']) if o.get('cw') else None,
                 (wt.group(1) + ' g') if wt else None, pw or None, '%s sections' % o.get('SECTIONS', '?'),
                 ('closed %s cm' % cl.group(1)) if cl else None, ('optimal %d-%d g' % o['opt']) if o.get('opt') else None,
                 sec, 'ref. ' + o['ref']]
        if o['ref'] == 'CSSWP50': parts.insert(1, '+ 0,50 m mini extension')
        dd = {'model': 'Yuki ' + name, 'spec': ' · '.join(x for x in parts if x), 'tech': 'any'}
        if o.get('cw'): dd['lw'] = [float(o['cw'][0]), float(o['cw'][1])]
        out.append(['rod', 'Yuki', name, {k: dd[k] for k in ('model', 'spec', 'lw', 'tech') if k in dd}])
    n = [r[2] for r in out]; assert len(n) == len(set(n)), [x for x in n if n.count(x) > 1]
    return out

if __name__ == '__main__':
    ex = extract(sys.argv[1]); R = rows(ex)
    json.dump(R, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in R: print(r[2], '|', r[3]['spec'])
    print(len(R), 'rods')
