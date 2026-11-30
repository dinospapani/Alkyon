#!/usr/bin/env python3
"""Specs από τα κείμενα των καταστημάτων (GourasFishing, Exelixsea, Tsouros) → tools/tackle-data/fill/shops.json
Για γραμμές χωρίς αριθμούς: διαβάζει τα πεδία με ετικέτα («Μήκος: 2,40 m», «Casting Weight: 10-40 gr», «Φρένα: 8 kg»,
«Αναλογία: 5,2:1», «Βάρος: 27 γρ») και τους πίνακες μοντέλων μέσα στην περιγραφή του ίδιου προϊόντος.
Κανόνας: μία τιμή ανά πεδίο. Αν το προϊόν έχει πολλά μοντέλα, η τιμή παίρνεται μόνο από το κομμάτι του κειμένου
που ακολουθεί τον κωδικό του μοντέλου. Οι κλίμακες φίλτρων του Tsouros («00007.16,1 - 20 γρ») δεν χρησιμοποιούνται.
Χρήση: python3 shops_desc.py <φάκελος με tk-gouras.json, tk-exelixsea.json, tk-tsouros.json> <tools/tackle-data>"""
import html, json, os, re, sys

NUMK = ('w', 'lw', 'pe', 'drag', 'cap', 'sz', 'qty')
has = lambda d: d and (any(d.get(k) is not None for k in NUMK) or re.search(r'\d', d.get('spec', '')))
N = r'(\d+(?:[.,]\d+)?)'
f = lambda s: float(s.replace(',', '.'))
cm = lambda x: ('%g' % round(x, 2)).replace('.', ',')
def norm(s): return re.sub(r'[^\w]+', ' ', (s or '').lower()).strip()
def clean(s):
    s = html.unescape(html.unescape(s or ''))
    s = re.sub(r'0000\d\.[\d,]+\s*-\s*[\d,]+\s*γρ', ' ', s)          # κλίμακες φίλτρων Tsouros
    return re.sub(r'[ \t\xa0]+', ' ', s.replace('|', ' ').replace('‑', '-').replace('–', '-').replace('—', '-'))

G = r'(?:g|gr|γρ|γρ\.|γραμμάρια)\b'
LBL = {
  'len_m':  re.compile(r'(?:μήκος|μηκος|length)(?!\s*(?:κλειστ|μεταφ|συσκ|transport|closed))\s*(?:\(m\))?\s*[:：]?\s*' + N + r'\s*(?:m|μ|μέτρα)\b', re.I),
  'cw':     re.compile(r'(?:casting\s*weight|c\.?\s?w\.?|βάρος\s*ρίψης|βαρος\s*ριψης|action|δράση|lure\s*weight)\s*[:：]?\s*(?:από\s*)?' + N + r'\s*(?:-|έως|to)\s*' + N + r'\s*' + G, re.I),
  'pe':     re.compile(r'\bPE\s*#?\s*' + N + r'\s*(?:-|~)\s*' + N, re.I),
  'ratio':  re.compile(r'(?<![\d.,])(\d[.,]\d)\s*:\s*1\b|\b1\s*:\s*(\d[.,]\d)\b'),
  'weight': re.compile(r'(?:βάρος|βαρος|weight|ζυγίζει(?:\s*μόλις)?)\s*(?:μηχανισμού|τεχνητού|καλαμαριέρας)?\s*[:：]?\s*' + N + r'\s*' + G, re.I),
  'drag':   re.compile(r'(?:φρένα|φρένο|φρενο|drag)[^\d\n]{0,25}' + N + r'\s*(?:kg|κιλά|κιλών)\b', re.I),
  'lenmm':  re.compile(r'(?:μήκος|μηκος|length)(?!\s*(?:κλειστ|μεταφ))\s*[:：]?\s*' + N + r'\s*(mm|cm|εκ\.?)(?![\w])', re.I),
}
RAW = {  # χωρίς ετικέτα, μόνο μέσα στο κομμάτι μετά τον κωδικό μοντέλου
  'len_m': re.compile(r'(?<![\d.,])' + N + r'\s?(?:m|μ)\b(?!m)'),
  'cw': re.compile(r'(?<![\d.,])' + N + r'\s*-\s*' + N + r'\s*' + G, re.I),
  'pe': LBL['pe'], 'ratio': LBL['ratio'],
  'weight': re.compile(r'(?<![\d.,-])' + N + r'\s*' + G, re.I),
  'drag': re.compile(r'(?<![\d.,])' + N + r'\s*(?:kg|κιλά)\b', re.I),
}

def vals(rx, text, key):
    out = []
    for m in rx.finditer(text):
        g = [x for x in m.groups() if x]
        try:
            if key in ('cw', 'pe'):
                a, b = f(g[0]), f(g[1])
                if a < b: out.append((a, b))
            elif key == 'lenmm':
                out.append(f(g[0]) * (1 if g[1].lower() == 'mm' else 10))
            else: out.append(f(g[0]))
        except (IndexError, ValueError): pass
    return out

def one(v): return v[0] if v and all(x == v[0] for x in v) else None

def patch(kind, got):
    p, add = {}, []
    L = got.get('len_m')
    if kind == 'rod':
        if L and 1.2 <= L <= 15: add.append(cm(L) + ' m')
        if got.get('cw') and got['cw'][1] <= 1500: p['lw'] = list(got['cw'])
        if got.get('pe') and got['pe'][1] <= 20: p['pe'] = list(got['pe'])
    elif kind == 'reel':
        r = got.get('ratio')
        if r and 2.5 <= r <= 10: add.append(cm(r) + ':1')
        w = got.get('weight')
        if w and 80 <= w <= 2500: add.append('%g g' % w)
        d = got.get('drag')
        if d and 1 <= d <= 60: p['drag'] = d
    elif kind in ('lure', 'acc', 'hook'):
        mm = got.get('lenmm')
        if mm and 10 <= mm <= 600: add.append('%d mm' % round(mm))
        w = got.get('weight')
        if w and 0.3 <= w <= 1500:
            if kind == 'lure': p['w'] = [w]
            else: add.append('%g g' % w)
    if add: p['add'] = ' · '.join(add)
    return p

def opts_patch(kind, name, opts):
    """Οι επιλογές (παραλλαγές) του προϊόντος στο κατάστημα: βάρη, μήκη, μεγέθη, εκδόσεις καλαμιών.
    Αν το όνομα της γραμμής περιέχει μία από τις επιλογές, κρατιέται μόνο αυτή."""
    vs = [clean(v).strip() for v in opts if v]
    nn = norm(name)
    mine = [v for v in vs if norm(v) and re.search(r'(?<!\w)' + re.escape(norm(v)) + r'(?!\w)', nn)]
    if mine: vs = mine
    W, L, R, SZ, EG, LS = [], [], [], [], [], []
    for v in vs:
        m = re.fullmatch(r'(?:max\.?\s*)?' + N + r'\s*(?:γρ|gr|g)\.?', v, re.I)
        if m: W.append(f(m[1])); continue
        m = re.fullmatch(N + r'\s*-\s*' + N + r'\s*(?:γρ|gr|g)\.?', v, re.I)
        if m: R.append((f(m[1]), f(m[2]))); continue
        m = re.search(N + r'\s*(mm|cm|m)\b', v, re.I)
        if m and not re.search(r'γρ|gr\b', v, re.I):
            x = f(m[1]); u = m[2].lower(); L.append(x / 1000 if u == 'mm' else x / 100 if u == 'cm' else x); continue
        m = re.fullmatch(r'(?:No\.?\s*|#|Νο\.?\s*)?(\d+(?:/0)?)', v, re.I)
        if kind == 'hook' and m: SZ.append(m[1]); continue   # στα τεχνητά τα «#01» είναι συνήθως κωδικοί χρωμάτων
        if kind == 'hook' and re.fullmatch(r'(?:SSS|SS|S|M|L|LL|XL|XXL|3L|Small|Medium|Large|X-?Large)', v, re.I): LS.append(v); continue
        if kind == 'lure' and re.fullmatch(r'#?[1-4][.,][05]', v): EG.append('#' + v.lstrip('#').replace(',', '.'))
    p, add = {}, []
    srt = lambda a: sorted(set(a))
    if W:
        W = srt(W)
        if kind == 'lure' and all(0.3 <= x <= 1500 for x in W): p['w'] = W
        elif kind == 'rod' and len(W) == 1: p['lw'] = [0, W[0]]
        else: add.append('/'.join('%g' % x for x in W) + ' g')
    if R:
        R = srt(R)
        if kind == 'rod' and len(R) == 1: p['lw'] = list(R[0])
        else: add.append('/'.join('%g-%g' % x for x in R) + ' g')
    if L:
        L = srt(L)
        if kind == 'rod' and all(1.2 <= x <= 15 for x in L): add.append('/'.join(cm(x) for x in L) + ' m')
        elif all(0.003 <= x <= 2 for x in L): add.append('/'.join('%g' % round(x * 1000) for x in L) + ' mm')
    order = lambda v: (v.endswith('/0'), int(v.split('/')[0]) * (1 if v.endswith('/0') else -1))
    if SZ and kind == 'hook': p['sz'] = sorted(set(SZ), key=order)
    if LS and kind == 'hook' and not SZ:
        rank = {k: i for i, k in enumerate('sss ss s small m medium l large ll xl x-large xxl 3l'.split())}
        p['sz'] = sorted(set(LS), key=lambda v: rank.get(v.lower(), 99))
    if EG and not re.search(r'#\s?[1-4]', name): add.append('/'.join(srt(EG)))
    if add: p['add'] = ' · '.join(add)
    return p

KEYS = {'rod': ('len_m', 'cw', 'pe'), 'reel': ('ratio', 'weight', 'drag'), 'lure': ('lenmm', 'weight'), 'acc': ('weight',), 'hook': (), 'line': (), 'leader': ()}
PACK = re.compile(r'συσκευασία\s*(?:των\s*)?(\d+)\s*τεμ|(?:pack\s*of|σετ\s*των)\s*(\d+)', re.I)
CODE = re.compile(r'^(?=.*\d)[A-Za-z0-9][\w./-]{1,}$')

def main(src_dir, td):
    U = lambda n: os.path.join(src_dir, n)
    S = {}
    g = json.load(open(U('tk-gouras.json'), encoding='utf-8'))
    S['gouras.json'] = [(p['n'], (p.get('sd') or '') + '\n' + (p.get('d') or ''), [v for vs in (p.get('attrs') or {}).values() for v in vs]) for p in g]
    e = json.load(open(U('tk-exelixsea.json'), encoding='utf-8'))
    S['exelixsea-all.json'] = S['exelixsea.json'] = [(p['name'], (p.get('sd') or '') + '\n' + (p.get('d') or ''), [v for a in (p.get('attrs') or []) for v in a[1]]) for p in e]
    t = json.load(open(U('tk-tsouros.json'), encoding='utf-8'))['out']
    S['tsouros.json'] = [(p['title'], (p.get('desc') or '') + '\n' + '\n'.join(a + ': ' + b for a, b in (p.get('feat') or [])), list(p.get('opts') or [])) for p in t]
    out, n_rows = {}, 0
    for fname, prods in S.items():
        rows = json.load(open(os.path.join(td, fname), encoding='utf-8'))
        idx = [(set(norm(n + ' ' + ' '.join(a)).split()), n, clean(txt), norm(n).split(), a) for n, txt, a in prods]
        todo = [r for r in rows if not has(r[3] if len(r) > 3 else None) and r[0] in KEYS]
        n_rows += len(todo)
        bymatch = {}
        for r in todo:
            tk = set(norm(r[2]).split())
            c = [x for x in idx if tk <= x[0]]
            if len(c) == 1: bymatch.setdefault(c[0][1], []).append(r)
        for name, rs in bymatch.items():
            prod = next(x for x in idx if x[1] == name)
            text, ptoks = prod[2], set(prod[3])
            # κωδικοί μοντέλων που ξεχωρίζουν τις γραμμές του ίδιου προϊόντος
            codes = {id(r): [w for w in r[2].split() if CODE.match(w) and norm(w) not in ptoks] for r in rs}
            allcodes = [w for v in codes.values() for w in v]
            for r in rs:
                kind, got = r[0], {}
                seg = None
                if len(rs) > 1 or codes[id(r)]:
                    for w in codes[id(r)]:
                        m = re.search(r'(?<![\w])' + re.escape(w) + r'(?![\w])', text, re.I)
                        if m:
                            rest = text[m.end():m.end() + 160]
                            cut = [rest.lower().find(o.lower()) for o in allcodes if o.lower() != w.lower() and rest.lower().find(o.lower()) > 0]
                            seg = rest[:min(cut)] if cut else rest
                            break
                for k in KEYS[kind]:
                    if seg is not None:
                        v = one(vals(LBL[k], seg, k) or vals(RAW.get(k, LBL[k]), seg, k))
                    elif len(rs) == 1:
                        v = one(vals(LBL[k], text, k))
                    else: v = None
                    if v is not None: got[k] = v
                p = patch(kind, got) or opts_patch(kind, r[2], prod[4])
                pk = PACK.findall(text) if len(rs) == 1 or seg is not None else []
                pk = sorted(set(int(x or y) for x, y in pk))
                if len(pk) == 1 and 1 < pk[0] <= 500 and kind in ('hook', 'lure', 'acc'):
                    p = dict(p); p['add'] = (p['add'] + ' · ' if p.get('add') else '') + 'συσκευασία %d τεμ.' % pk[0]
                if p: out['%s|%s|%s' % (r[0], r[1], r[2])] = p
    with open(os.path.join(td, 'fill', 'shops.json'), 'w', encoding='utf-8') as fo:
        fo.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + '\n')
    print('%d of %d rows without specs filled from shop texts' % (len(out), n_rows))

if __name__ == '__main__': main(*sys.argv[1:3])
