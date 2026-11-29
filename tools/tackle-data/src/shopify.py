#!/usr/bin/env python3
"""Shopify κατάλογοι (products.json, σώζονται από τον browser ως tk-<μάρκα>.json) → tools/tackle-data/<μάρκα>.json.
Κανόνας: βάρος, μήκος, βύθιση και βάθος μόνο όπου τα γράφει ο κατασκευαστής (τίτλος, επιλογές, περιγραφή).
Το βάρος αποστολής της Shopify (grams) ΔΕΝ χρησιμοποιείται: είναι βάρος συσκευασίας.
Ίντσες, oz, πόδια και γιάρδες μετατρέπονται σε mm, g και m.
Χρήση: python3 shopify.py <brand> <tk-dump.json> <out.json>"""
import json, re, sys

def frac(s):
    """'1-1/2' '1 1/2' '3/4' '1.25' → float"""
    s = s.strip().replace('½', ' 1/2').replace('¼', ' 1/4').replace('¾', ' 3/4')
    m = re.fullmatch(r'(\d+)[\s.-]+(\d+)/(\d+)', s)
    if m: return int(m[1]) + int(m[2]) / int(m[3])
    m = re.fullmatch(r'(\d+)/(\d+)', s)
    if m: return int(m[1]) / int(m[2])
    return float(s)

NUM = r'(\d+(?:[.,]\d+)?(?:[\s-]+\d+/\d+)?|\d+/\d+)'
def grams(t):
    """όλα τα βάρη σε g από κείμενο: '85g', '1-1/2oz', '3/4 oz'"""
    out = []
    for m in re.finditer(NUM + r'\s*(g|gr|grams?|oz)\b', t, re.I):
        v = frac(m[1].replace(',', '.'))
        if m[2].lower() == 'oz': v *= 28.3495
        out.append(round(v, 1))
    return out
def g_first(t):
    """πρώτο βάρος: αν υπάρχουν και g και oz για το ίδιο (π.χ. '120g - 4oz'), κρατά τα g"""
    m = re.search(NUM + r'\s*(g|gr|grams?)\b', t, re.I)
    if m: return round(frac(m[1].replace(',', '.')), 1)
    m = re.search(NUM + r'\s*oz\b', t, re.I)
    if m: return round(frac(m[1].replace(',', '.')) * 28.3495, 1)
    return None
def inch_mm(t):
    m = re.search(r'(\d+(?:\.\d+)?(?:[\s-]+\d+/\d+)?|\d+/\d+)\s*(?:"|″|”|in\b|inch)', t)
    return round(frac(m[1]) * 25.4) if m else None
def mm_of(t):
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*mm\b', t)
    return round(float(m[1].replace(',', '.'))) if m else None
def ft_m(ft, inch=0): return round((ft * 12 + inch) * 0.0254, 2)
def m_txt(v): return ('%.2f' % v).rstrip('0').rstrip('.').replace('.', ',') + ' m'
def lb_kg(lb): return round(lb * 0.45359, 1)
def yd_m(yd): return round(yd * 0.9144)

KN = {'egi': 'squid jig (egi)', 'trsq': 'trolling squid / cuttlefish lure', 'skirt': 'trolling skirt (octopus)', 'feather': 'trolling feather', 'octo': 'octopus jig', 'minnow': 'minnow', 'crank': 'crankbait', 'jerk': 'jerkbait',
      'pencil': 'stickbait / pencil', 'popper': 'popper', 'jig': 'metal jig', 'slow': 'slow pitch jig', 'micro': 'casting / micro jig',
      'soft': 'soft plastic', 'head': 'jig head', 'spoon': 'spoon', 'tai': 'tai rubber / tenya', 'inch': 'inchiku', 'troll': 'trolling lure',
      'spin': 'spinner / spinnerbait', 'vib': 'vibration / blade', 'sabiki': 'sabiki', 'other': 'lure'}

ROWS = []
SEEN = set()
def add(kind, brand, name, d):
    name = re.sub(r'\s+', ' ', name).strip()
    k = kind + '|' + name.lower()
    if k in SEEN: return
    SEEN.add(k)
    d = {x: v for x, v in d.items() if v not in (None, '', [])}
    d['model'] = brand + ' ' + name
    ROWS.append([kind, brand, name, dict([('model', d.pop('model'))] + list(d.items()))])
def clean(name):
    """όνομα χωρίς μονάδες ΗΠΑ: '- 4 1/2"' και '- 15oz' φεύγουν (η τιμή μπαίνει στα στοιχεία), '420g' → '420 g'"""
    n = re.sub(r'\s*\bLive Ops\b', '', name)
    has_g = re.search(r'\d\s*g\b', n)
    n = re.sub(r'\s*-?\s*(\d+(?:\.\d+)?(?:[\s-]+\d+/\d+)?|\d+/\d+)\s*(?:"|″|”)', ' ', n)
    oz = r'\s*-?\s*(\d+(?:\.\d+)?(?:[\s-]+\d+/\d+)?|\d+/\d+)\s*oz\b'
    n = re.sub(oz, ' ' if has_g else (lambda m: ' %g g ' % round(frac(m[1]) * 28.3495, 1)), n, flags=re.I)
    n = re.sub(r'(\d)\s*g\b', r'\1 g', n)
    n = re.sub(r'\s+-\s*$', '', re.sub(r'\s+', ' ', n)).strip(' -')
    return n
def lure(brand, name, kind, w=None, mm=None, extra=None):
    name = clean(name)
    sp = [KN[kind]]
    if mm: sp.append('%d mm' % mm)
    if extra: sp += [e for e in extra if e]
    add('lure', brand, name, {'spec': ' · '.join(sp), 'kind': kind, 'w': [w] if isinstance(w, (int, float)) else (w or None)})

def opt(x, *names):
    for o in x['o']:
        if o[0].lower() in names: return o[1]
    return []
def action(t):
    t = t.lower()
    for a, lab in [('fast sinking', 'fast sinking'), ('slow sinking', 'slow sinking'), ('sinking', 'sinking'), ('suspending', 'suspending'),
                   ('slow floating', 'slow floating'), ('floating', 'floating'), ('topwater', 'topwater')]:
        if a in t: return lab
    return None

# ---------------------------------------------------------------- Nomad Design
def nomad(d):
    B = 'Nomad Design'
    skip = re.compile(r'bundle|apparel|shirt|hat|storage|short|headwear|womens|gift|tool|accessor|sticker|bag|wallet|roll|glove', re.I)
    for x in d:
        ty, t = x['ty'], x['t']
        if skip.search(ty) and not re.search(r'split rings|assist hooks', t, re.I): continue
        if re.search(r'black obsidian|bundle', t, re.I): continue  # ειδική έκδοση χρώματος: ίδιο μοντέλο
        t0 = re.sub(r'\s*-\s*(Sale|Live Ops)\b', '', t).replace('™', '').strip()
        t0 = re.sub(r'\s*-\s*\d+\s*Pack\b', '', t0).strip()
        if re.search(r'braid', t, re.I):
            yd = re.search(r'(\d+)\s*yds?', t, re.I); yd = int(yd[1]) if yd else None
            base = re.sub(r'\s*\d+\s*yds?', '', t0).strip()
            for r in opt(x, 'line rating'):
                pe = re.match(r'PE\s*(\d+(?:\.\d+)?)', r, re.I); lb = re.match(r'(\d+)\s*lb', r, re.I)
                lab = ('PE ' + pe[1]) if pe else (lb[1] + ' lb') if lb else r
                sp = ['braided', ('PE ' + pe[1]) if pe else ('%s lb (%s kg)' % (lb[1], lb_kg(int(lb[1])))) if lb else r]
                if yd: sp.append('%d m (%d yd)' % (yd_m(yd), yd))
                add('line', B, '%s %s%s' % (base, lab, (' %d yd' % yd) if yd else ''), {'spec': ' · '.join(sp), 'qty': yd_m(yd) if yd else None})
            continue
        if re.search(r'assist hooks', t, re.I):
            add('hook', B, t0, {'spec': 'assist hook' + (' · BKK' if 'BKK' in x['b'] else ''), 'sz': opt(x, 'size')})
            continue
        if t == 'Split Rings':
            add('acc', B, 'Split Rings', {'spec': 'split ring · ' + ', '.join(opt(x, 'size')), 'kind': 'ring'}); continue
        if ty.startswith('Rods'):
            ser = 'Seacore ' if 'Seacore' in t else ''
            for v in opt(x, 'length', 'size'):
                code = v.split()[0]
                m = re.search(r"(\d+)\s*(?:ft|')\s*(\d+)?", v); ln = ft_m(int(m[1]), int(m[2] or 0)) if m else None
                typ = 'overhead' if re.search(r'overhead', v, re.I) else 'spin'
                lb = re.search(r'(\d+)\s*lb\s*-\s*(\d+)', v)
                pe = re.search(r'PE\s*(\d+(?:\.\d+)?)', v)
                sp = [m_txt(ln) if ln else None, typ, ('line %s–%s lb' % (lb[1], lb[2])) if lb else None]
                tech = 'slow' if 'Slow Pitch' in t else 'jig' if 'Jigging' in t else 'cast'
                add('rod', B, ser + code, {'spec': ' · '.join(s for s in sp if s), 'pe': [float(pe[1]), float(pe[1])] if pe else None, 'tech': tech})
            continue
        if re.search(r'flipping jig|swim jig', t, re.I):
            lure(B, t0, 'head', g_first(t0), None, ['bass jig']); continue
        k = None; low = t0.lower()
        if re.search(r'slow pitch|buffalo', low): k = 'slow'
        elif re.search(r'jig\b|ridgeback|streaker|gypsea|iron', low): k = 'jig'
        elif re.search(r'vibe|lipless|swimtrex', low): k = 'vib'
        elif 'popper' in low or 'chug norris' in low: k = 'popper'
        elif 'topwater' in low or 'dartwing' in low: k = 'pencil'
        elif 'crankbait' in low: k = 'crank'
        elif 'jerkbait' in low and 'shad' not in low: k = 'jerk'
        elif re.search(r'madmacs|trolling|dtx', low): k = 'troll'
        elif re.search(r'madscad|riptide|minnow', low) and not re.search(r'spectre|dozer', low): k = 'minnow'
        elif ty.startswith('Lures - Soft') or re.search(r'shrimp|swimbait|jerkshad|maniax|minnow|wingman', low): k = 'soft'
        elif re.search(r'slipstream|flying fish', low): k = 'troll'
        if not k: continue
        w = g_first(t0)
        nm = re.search(r'\b(\d{2,3})\b', t0); ins = inch_mm(t0)
        mm = None
        if nm and ins and abs(int(nm[1]) - ins) <= 0.12 * ins: mm = int(nm[1])
        elif ins: mm = ins
        name = re.sub(r'^The\s+', '', t0)
        lure(B, name, k, w, mm, [action(t0)])

# ---------------------------------------------------------------- Halco
def halco(d):
    B = 'Halco'
    for x in d:
        if x['ve'] not in ('Halco', 'Halco Lures'): continue
        ty, t = x['ty'], x['t'].replace('″', '"').strip()
        low = (t + ' ' + ty).lower(); txt = t + ' ' + x['b']
        if re.search(r'trace|swivel|snap|ring|rig\b|leader', low):
            continue
        k = None
        if re.search(r'popper|roosta|chugger', low): k = 'popper'
        elif re.search(r'stick ?bait|slidog|nitro', low): k = 'pencil'
        elif re.search(r'micro jig|twisty|jig\b|karcass|hex', low): k = 'micro' if re.search(r'micro|twisty', low) else 'jig'
        elif re.search(r'spoon|wobbler|slice|ts\d|tasman', low): k = 'spoon'
        elif re.search(r'vibe|vib|max\b|outlaw', low): k = 'vib'
        elif re.search(r'soft plastic|flick|paddle|crazy|squidgie', low) or ty == 'Soft Plastics': k = 'soft'
        elif re.search(r'laser pro|crazy deep|sorcerer|scorpion|poltergeist|combat|tilsan|hard body|minnow|crank|lure', low): k = 'troll' if re.search(r'laser pro 1[6-9]\d|laser pro 2\d\d|max 1[3-9]\d|max 2\d\d', low) else ('crank' if re.search(r'scorpion|poltergeist|crank', low) else 'minnow')
        if not k: continue
        sizes = opt(x, 'size', 'weight')
        ws = [g for s in sizes for g in grams(s)]
        t = re.sub(r'^Twisty (Green|Red|Gold|Chrome)\b', 'Twisty', t)
        deps = re.findall(r'(\d+(?:\.\d+)?)\s*m\s*(deep diver|crazy deep|dive|depth|deep)', x['b'], re.I)
        dd = None
        if len(set(v for v, _ in deps)) == 1: dd = deps[0][0]
        elif re.search(r'XDD\b', t): dd = next((v for v, w in deps if w.lower() == 'crazy deep'), None)
        elif re.search(r'\dDD\b|\sDD\b', t): dd = next((v for v, w in deps if w.lower() == 'deep diver'), None)
        mm = mm_of(x['b'])
        nm = re.search(r'(?<!\d)(\d{2,3})(?=\D|$)', t)
        if not mm and nm and k in ('minnow', 'crank', 'troll', 'pencil', 'popper', 'vib'): mm = int(nm[1])  # Halco: ο αριθμός του μοντέλου είναι το μήκος σε mm
        extra = [('dive %s m' % dd) if dd else None]
        if ws and len(ws) > 1:
            for w in ws: lure(B, '%s %sg' % (t, ('%g' % w)), k, w, mm, extra)
        else:
            lure(B, t, k, ws[0] if ws else g_first(t), mm, extra)


# ---------------------------------------------------------------- Seaspin (WooCommerce Store API, κείμενα στα ιταλικά)
def num_it(v): return float(v.replace(',', '.'))
def seaspin(d):
    B = 'Seaspin'
    for x in d:
        t, c, b = x['t'].strip(), set(x['c']), x['b']
        if c & {'Abbigliamento', 'Bags'}: continue
        if 'Rods' in c:
            m = re.search(r"(\d+)\s*['’]\s*(\d+)?", b); ln = ft_m(int(m[1]), int(m[2] or 0)) if m else None
            lw = re.search(r'(?:lure[s]? weight|lw)[:\s(a-z)]*?(\d+(?:[.,]\d+)?)\s*/\s*(\d+(?:[.,]\d+)?)\s*(gr|g)\b', b, re.I)
            lwo = re.search(r'(?:lure[s]? weight)[:\s]*(\d+(?:\s+\d+/\d+)?|\d+/\d+|[½¼¾])\s*(?:oz\.?)?\s*[–-]\s*(\d+(?:\s+\d+/\d+|\s*[½¼¾])?|\d+/\d+)\s*oz', b, re.I)
            pe = re.search(r'PE\s*(\d+(?:[.,]\d+)?)\s*/\s*(\d+(?:[.,]\d+)?)', b)
            act = re.search(r'Azione:\s*([A-Za-z ]+?)[;.–]', b); pw = re.search(r'Power:\s*([A-Za-z /]+?)[;.–]', b)
            egi = re.search(r'egi dal ([\d.,]+) al ([\d.,]+)', b)
            L = None
            if lw: L = [num_it(lw[1]), num_it(lw[2])]
            elif lwo: L = [round(frac(lwo[1].replace('½', '1/2').replace('¼', '1/4').replace('¾', '3/4')) * 28.3495), round(frac(lwo[2].replace('½', ' 1/2').replace('¼', ' 1/4').replace('¾', ' 3/4').strip()) * 28.3495)]
            sp = [m_txt(ln) if ln else None, (act[1].strip() + ' action') if act else None, pw[1].strip() if pw else None, ('egi %s–%s' % (egi[1], egi[2])) if egi else None]
            tech = 'egi' if egi else 'jig' if 'Jigging' in t else 'cast'
            add('rod', B, t, {'spec': ' · '.join(z for z in sp if z), 'lw': L, 'pe': [num_it(pe[1]), num_it(pe[2])] if pe else None, 'tech': tech})
            continue
        if 'Fili' in c:
            pes = next((a[1] for a in x['a'] if a[0] == 'PE'), [])
            for v in x['v']:
                pe, col, mt = [z.strip() for z in v.split('/')]
                add('line', B, '%s PE %s %s m' % (t, pe, mt), {'spec': 'braided · 8 strands · PE %s · %s m' % (pe, mt), 'qty': int(mt)})
            continue
        if 'Snap' in t:
            add('acc', B, t, {'spec': 'snap', 'kind': 'snap'}); continue
        if re.search(r'ancorett|amo|ami\b', b[:200], re.I) and 'Accessories' in c and 'Grub' not in t:
            sz = next((a[1] for a in x['a'] if a[0].lower() == 'size'), [])
            add('hook', B, t, {'spec': 'treble hook' if 'ancorett' in b.lower() else 'hook', 'sz': sz}); continue
        k = None
        if c & {'Casting Jig'}: k = 'jig'
        elif 'totanara' in b.lower() or 'eging' in b.lower()[:300] and 'Hard Baits' in c: k = 'egi'
        elif c & {'Softbait'} or 'Grub' in t or 'silicon' in b.lower()[:200]: k = 'soft'
        elif c & {'Popper'}: k = 'popper'
        elif c & {'Wtd', 'Pencil', 'Needle'}: k = 'pencil'
        elif c & {'Jerkbait'}: k = 'jerk'
        elif c & {'Minnow', 'SWIM BAIT', 'Hard Baits'}: k = 'minnow'
        if not k: continue
        w = re.search(r'[Pp]eso[^0-9]{0,12}(\d+(?:[.,]\d+)?)\s*(?:g|gr|grammi)\b', b) or re.search(r'(\d+(?:[.,]\d+)?)\s*(?:g|grammi)\b', b)
        L = re.search(r'[Ll]unghezza[^0-9]{0,12}(\d+(?:[.,]\d+)?)\s*(mm|cm)', b) or re.search(r'(\d+(?:[.,]\d+)?)\s*(mm|cm)\b', b)
        mm = round(num_it(L[1]) * (10 if L[2] == 'cm' else 1)) if L else None
        wv = num_it(w[1]) if w else None
        nm = re.search(r'(\d+)', t)
        if k == 'jig' and nm and wv and int(nm[1]) != round(wv): wv = mm = None  # Leppa: ο αριθμός είναι το βάρος· κείμενο που δεν ταιριάζει → κενό
        dep = re.search(r'[Pp]rofondità di nuoto[^0-9]{0,15}(\d+)\s*[–-]\s*(\d+)\s*cm', b)
        snk = re.search(r'(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*secondi per metro', b)
        bl = b.lower(); hits = [(bl.find(a), lab) for a, lab in [('slow sinking', 'slow sinking'), ('slow floating', 'slow floating'), ('affondante', 'sinking'), ('galleggiante', 'floating'), ('sinking', 'sinking'), ('floating', 'floating')] if a in bl]
        act = min(hits)[1] if hits else None  # η πρώτη αναφορά στο κείμενο
        cd = re.search(r'\b(SF|SS)\b', t)  # ο κωδικός στο όνομα έχει προτεραιότητα
        if cd: act = {'SF': 'slow floating', 'SS': 'slow sinking'}[cd[1]]
        ex = [act, ('swim depth %s–%s cm' % (dep[1], dep[2])) if dep else None, ('sink %s s/m' % (snk[1] + ('–' + snk[2] if snk[2] else ''))).replace('.', ',') if snk else None]
        if k == 'egi': ex = [e for e in ex if e not in ('sinking', 'floating')]
        lure(B, t, k, wv, mm, ex)

# ---------------------------------------------------------------- JLC (jlclures.com, WooCommerce, ισπανικά). Μόνο προϊόντα JLC (το κατάστημα πουλά και άλλες μάρκες).
def jlc(d):
    B = 'JLC'
    def att(x, *pref):
        for a in x['a']:
            if any(a[0].lower().startswith(p) for p in pref): return [v.strip() for v in a[1]]
        return []
    def wl(vals): return [g for v in vals for g in grams(v.replace('gr', 'g'))]
    for x in d:
        t = x['t'].replace('®', '').replace('–', '-').strip(); b = x['b']
        if 'JLC' not in t: continue
        if re.search(r'Camiseta|Gorr|Pegatina|Cuerpo|Tijera|Cuchillo|Sudadera|Bolsa|Caja|Pasador|Culo|Sonajero|Pulsera|Puntero|Funda|Chaqueta|Bandana|Cubre|Aguja|Pegamento|Kit|Set |Punz|Sujeta|Tentacul|Faldillas|Plomo|Cabeza|Montaje JLC|Montaje Tenya|Pulpito', t): continue
        if t.startswith('Trenzado'):
            caps = att(x, 'capacidad')
            for c in att(x, 'caracter'):
                m = re.match(r'([\d,]+)\s*kgs\s+(\d+)\s*lbs\s+([\d,]+)\s*mm\s+#([\d.]+)\s*PE', c)
                if not m: continue
                for cap in caps:
                    mt = int(re.match(r'\d+', cap)[0])
                    add('line', B, 'ABYSS 8X PE %s %d m' % (m[4], mt), {'spec': 'braided · 8 strands · PE %s · %s lb (%s kg) · %s mm · %d m' % (m[4], m[2], m[1], m[3], mt), 'qty': mt})
            continue
        if t.startswith('Caña'):
            name = re.sub(r'^Caña\s+(Rockfishing / Light Game\s+)?', '', t).replace('JLC ', '').strip()
            mods = next((a[1] for a in x['a']), []) or [None]
            for mo in mods:
                if not mo:
                    lw = re.search(r'(\d+)\s*g\b', t); add('rod', B, name, {'spec': 'squid trolling', 'lw': [0, int(lw[1])] if lw else None, 'tech': 'troll'}); continue
                code = re.search(r'\b([SB]\d{3}|\d{3}[A-Z]{1,2})\b', mo)
                mx = re.search(r'Acc\.?\s*Max\.?:?\s*(\d+)', mo); rg = re.search(r'Acc\.?\s*([\d.,]+)\s*-\s*([\d.,]+)\s*g', mo)
                ln = re.search(r'(\d,\d+)\s*m', mo)
                if not code and 'Baelo' in name:
                    code = re.search(r'([SB])(\d{3})', mo.replace('Spinning ', 'S').replace('Baitcasting ', 'B'))
                lw = [float(rg[1].replace(',', '.')), float(rg[2].replace(',', '.'))] if rg else [0, int(mx[1])] if mx else None
                if not lw and code and 'Baelo' in name: lw = [0, int(code[0][1:])]
                sp = [ln[1] + ' m' if ln else None, 'baitcasting' if mo.strip().upper().startswith(('B', 'BAIT')) or ' B6' in mo else 'spinning']
                tech = 'slow' if 'Slow' in name else 'cast' if 'Trafalgar' in name else 'jig'
                add('rod', B, '%s %s' % (name, code[0] if code else mo), {'spec': ' · '.join(z for z in sp if z), 'lw': lw, 'tech': tech})
            continue
        if re.search(r'Anzuelo|assist|Hook', t, re.I) and ('Anzuelos' in x['c'] or re.match(r'(Anzuelo|Assist)', t)):
            sz = att(x, 'tamaño', 'tipo de anz')
            sz = [re.sub(r'\s*-\s*\d+\s*u$', '', v) for v in sz]
            add('hook', B, re.sub(r'\s*\d+\s*uds?\.?$', '', t).replace(' JLC', ''), {'spec': 'assist hook' if 'assist' in t.lower() else 'hook', 'sz': sz}); continue
        if t.startswith('Snaps'):
            add('acc', B, 'Snaps', {'spec': 'snap', 'kind': 'snap'}); continue
        k = None; base = t
        if t.startswith('Jibionera'):
            k = 'egi'; base = re.sub(r'^Jibionera\s+', '', t); base = re.sub(r'\s+JLC\s+(Mirage|Real|Fluor)\b', '', base).replace(' JLC', '')
            sizes = att(x, 'tamaño')
            if sizes:
                for v in sizes:
                    mm = mm_of(v); g = g_first(v); sz = re.search(r'size\s*([\d.]+)', v)
                    lure(B, '%s %d mm' % (base, mm), k, g, mm, [('size %s' % sz[1]) if sz else None, 'trolling' if 'Trolling' in base else None])
            else:
                mm = mm_of(base); g = g_first(base); base = re.sub(r'\s*\d+\s*mm\s*\d+(?:[.,]\d+)?\s*g', '', base)
                lure(B, '%s %d mm' % (base, mm), k, g, mm)
            continue
        if t.startswith('JLC Trolling lures'):
            nm = t.replace('JLC Trolling lures ', '').strip(); cm = re.search(r'([\d,]+)\s*cm', nm)
            mm = round(float(cm[1].replace(',', '.')) * 10) if cm else None
            lure(B, 'Trolling ' + re.sub(r'\s*[\d,]+\s*cm', '', nm) + (' %d mm' % mm if mm else ''), 'troll', g_first(b), mm, ['skirted / soft head'])
            continue
        if re.search(r'Nautilus', t): k = 'tai'; base = re.sub(r'JLC\s*', '', t).replace('  ', ' ').strip()
        elif re.search(r'Inchiku', t): k = 'inch'; base = re.sub(r'^Jig\s+', '', t).replace(' JLC', '').replace(' Montaje', '')
        elif re.search(r'Real Jig|Real Slow Jig|Slow Drop', t): k = 'slow'; base = t.replace(' JLC', '').replace(' Montaje', '')
        elif re.search(r'Xipi|Xoco|Sepia|Calamar|Oki|OKI|Ika|IKA|Tokuri|TOKURI', t): k = 'trsq'
        elif re.search(r'Real Fish|Fly|Zanz|Denton|Dentón|Killer|Alev', t): k = 'soft'
        if not k: continue
        if k in ('trsq', 'soft'):
            base = re.sub(r'^(Vinilo\s+(montaje\s+)?|Doble Combo\s+|Combo\s+|Vinilo Doble combo\s+)', '', t, flags=re.I)
            base = re.sub(r'^Doble combo\s+', '', base, flags=re.I)
            base = re.sub(r'\s*tentáculos \+ assist', '', base).replace(' JLC', '').replace('Zanzíbar', 'Zanzibar').replace('Dentón', 'Denton').replace('Alevin', 'Alevín')
            base = base.replace('IKA', 'Ika').replace('TOKURI', 'Tokuri').replace('OKI', 'Oki')
        mm = mm_of(base) or mm_of(b if k in ('trsq', 'soft') and not re.search(r'\d+\s*mm', base) else '')
        if re.search(r'\d+\s*mm', base): base = re.sub(r'\s*(\d+)\s*mm', r' \1 mm', base)
        ws = wl(att(x, 'peso'))
        ws = sorted(set(ws), key=ws.index)
        for w in ws or [None]:
            lure(B, base + (' %g g' % w if w else ''), k, w, mm)

# ---------------------------------------------------------------- Molix (molix.com/en, σελίδες προϊόντων)
def molix(d):
    B = 'Molix'
    UP = {'evo', 'sv', 'ra', 'dc', 'sr', 'mx', 'fs', 'jr', 'xl', 'xs', 'tx', 'lb', 'ss', 'sf', 'ul', 'gt', 'rt', 'fc', 'hs', 'cjm', 'hdm', 'mtw', 'ac', 'swd', 'wtd', 'dr', 'lc', 'aps', 'usa', 'rs'}
    def nm_of(u):
        from urllib.parse import unquote
        sl = unquote(u.rstrip('/').split('/')[-1]).replace('″', '').replace('”', '')
        sl = re.sub(r'-(en|2)$', '', sl)
        sl = re.sub(r'(?<![\d])(\d)-(\d)(?![\d])', r'\1.\2', sl)  # '4-5' → 4.5 (ίντσες στο όνομα)
        return ' '.join(w.upper() if w in UP or re.fullmatch(r'[a-z]\d+|\d+[a-z]{1,2}', w) else w.capitalize() for w in sl.split('-'))
    def cmv(v): return float(v.replace(',', '.'))
    for x in d:
        if 'err' in x: continue
        c = set(x['c']); b = x['b'].replace('Product Description', '').replace('<>', ' <> '); name = nm_of(x['u'])
        if c & {'Storage', 'Accessories', 'Pliers & Grips', 'Covers & Wraps', 'Lure Case', 'Tackle Boxes', 'Tackle Bags', 'Apparel', 'Stoppers'}: continue
        if any('Rods' in z for z in c):
            parts = re.split(r'\b(M[A-Z]{1,5}-[A-Z0-9]+(?:-[A-Z0-9]+)*)\b', b)
            for i in range(1, len(parts) - 1, 2):
                code, tx = parts[i], parts[i + 1]
                ln = re.search(r'Length:\s*[^()]*\((\d+)\s*cm\)', tx)
                lu = re.search(r'Lure:\s*([\d,./]+)\s*-\s*([\d,./]+)\s*(g|gr|oz)', tx)
                li = re.search(r'Line:\s*([\d,.]+\s*-\s*[\d,.]+\s*lb|PE\s*[\d,.]+\s*-\s*[\d,.]+)', tx)
                ac = re.search(r'Action:\s*([A-Za-z\- ]+?)(?=\s+M[A-Z]{1,5}-|\s*$|\s+[A-Z][a-z]+:)', tx)
                typ = 'casting' if re.search(r'-P?C\d?-|-C\d|-PH-C', code + '-') or re.search(r'Casting\s*[–-]', tx[:300]) else 'spinning'
                L = None
                if lu:
                    a, z = lu[1], lu[2]
                    L = [round(frac(a.replace(',', '.')) * (28.3495 if lu[3] == 'oz' else 1), 1), round(frac(z.replace(',', '.')) * (28.3495 if lu[3] == 'oz' else 1), 1)]
                pe = re.search(r'PE\s*([\d,.]+)\s*-\s*([\d,.]+)', tx)
                sp = [m_txt(int(ln[1]) / 100) if ln else None, typ, ('line ' + li[1]) if li and 'PE' not in li[1] else None, (ac[1].strip() + ' action') if ac else None]
                add('rod', B, '%s %s' % (re.sub(r'\s*R?\s*Area Fishing|-?\s*\b(R|Rods)\b', '', name).strip(), code), {'spec': ' · '.join(z for z in sp if z), 'lw': L, 'pe': [cmv(pe[1]), cmv(pe[2])] if pe else None, 'tech': 'cast'})
            continue
        if 'Fishing Line' in c:
            spool = re.search(r'Spool:\s*(\d+)\s*m', b); qty = int(spool[1]) if spool else None
            fl = 'fluoro' in x['u'] or 'Fluoro' in b[:200]
            kind = 'leader' if fl and 'coated' not in x['u'] else 'line'
            for m in re.finditer(r'Ø\s*([\d,]+)\s*mm\s*[–-]\s*([\d,]+)\s*kg\s*[–-]\s*([\d,]+)\s*lb', b):
                mmv, kg, lb = cmv(m[1]), cmv(m[2]), cmv(m[3])
                add(kind, B, '%s %s mm' % (name, ('%.3f' % mmv).rstrip('0').rstrip('.')), {'spec': '%s · %s mm · %g kg (%g lb)%s' % ('fluorocarbon' if fl else 'line', m[1], kg, lb, (' · %d m' % qty) if qty else ''), 'qty': qty})
            for m in re.finditer(r'PE\s*#?([\d.,]+)\s*[–-]\s*([\d,]+)\s*lb', b):
                add('line', B, '%s PE %s' % (name, m[1]), {'spec': 'braided · PE %s · %s lb%s' % (m[1], m[2], (' · %d m' % qty) if qty else ''), 'qty': qty})
            continue
        if 'Terminal Tackle' in c:
            if re.search(r'hook', x['u']):
                sz = re.findall(r'#\s*\d+(?:/0)?', b)
                add('hook', B, name, {'spec': 'hook', 'sz': list(dict.fromkeys(z.replace(' ', '') for z in sz))})
            continue
        k = None; u = x['u'].lower()
        if 'Metal Jig' in c: k = 'jig'
        elif 'Vibration Jigs' in c: k = 'vib'
        elif c & {'Spinnerbaits', 'Wire Baits', 'Buzzbaits'}: k = 'spin'
        elif c & {'Skirted Jigs', 'Jigs & Jig Heads', 'Jig Heads'}: k = 'head'
        elif 'Soft Baits' in c or 'Frogs & Hollow Body' in c: k = 'soft'
        elif 'Top Water' in c: k = 'popper' if 'pop' in u else 'pencil'
        elif 'Crank Baits & Lipless' in c: k = 'vib' if re.search(r'lipless|rattlin|vib', u + b[:200].lower()) else 'crank'
        elif 'Jig Minnows & Stick Baits' in c: k = 'pencil'
        elif 'Jerk Baits & Minnows' in c: k = 'jerk' if 'jerk' in u else 'minnow'
        elif c & {'Swimbaits & Jerk', 'Hard Baits'}: k = 'minnow'
        if not k: continue
        Ls = [round(cmv(m[1]) * 10) for m in re.finditer(r'Length:\s*([\d,]+)\s*cm', b)]
        Ws = [cmv(m[1]) for m in re.finditer(r'(?:Weight:\s*:?\s*|<>\s*)([\d,]+)\s*gr?\b', b)]
        dr = re.search(r'Deep Range:\s*(\d+)\s*to\s*(\d+)\s*cm', b)
        act = re.search(r'\b(SUSPENDING|FLOATING|SINKING|SLOW SINKING|SLOW FLOATING)\b', b, re.I)
        ex = [act[1].lower() if act else None, ('depth %s–%s cm' % (dr[1], dr[2])) if dr else None]
        def nL(L): return name if re.search(r'\b%d\b' % L, name) or re.search(r'\b%d\b' % (L // 10), name) and len(Ls) == 1 else '%s %d mm' % (name, L)
        if len(Ls) > 1 and len(Ws) == len(Ls):
            for L, W in zip(Ls, Ws): lure(B, nL(L), k, W, L, ex)
        elif len(Ls) > 1:
            for L in Ls: lure(B, nL(L), k, None, L, ex)
        elif len(Ws) > 1:
            for W in Ws: lure(B, '%s %g g' % (name, W), k, W, Ls[0] if Ls else None, ex)
        else:
            lure(B, name, k, Ws[0] if Ws else None, Ls[0] if Ls else None, ex)

# ---------------------------------------------------------------- DUO (duo-international.com: στοιχεία ανά παραλλαγή· tk-duo2 = δομημένα, tk-duo = κείμενο «Product Info» για όσα δεν έχουν παραλλαγές)
def duo(d2, d1=None):
    B = 'DUO'
    def z(v): return (v or '').replace('㎜', 'mm').replace('ｇ', 'g').replace('ｍ', 'm').replace('～', '~').replace('<br/>', ', ').replace('<br>', ', ').strip()
    def kind_of(name, cc, typ):
        t = (name + ' ' + cc).upper()
        if re.search(r'\bEGI', t) or 'IKAMAKURA' in t or 'SQUID JIG' in t: return 'egi'
        if 'SOFT VIBRATION' in t: return 'vib'
        if 'SOFTBAIT' in (typ or '').upper().replace(' ', '') or 'SOFT BAIT' in t: return 'soft'
        if 'JIGHEAD' in t or 'BR HEAD' in t: return 'head'
        if 'SPINNERBAIT' in t or 'SPINNER' in t or 'SPINBAIT' in t: return 'spin'
        if 'PLATE-VIB' in t or 'VIBRATION' in t or 'TIDE VIB' in t or 'APEX VIBE' in t: return 'vib'
        if 'DRAG METAL' in t or 'PLATE-JIG' in t or re.search(r'"JIG"', cc) or 'METAL KAMUY' in t: return 'jig'
        if 'POP' in t or 'BUBBLY' in t: return 'popper'
        if 'PENCIL' in t or 'TOPWATER' in t or 'SPYBAIT' in t: return 'pencil'
        if 'CRANK' in t: return 'crank'
        if 'JERKBAIT' in name.upper() or 'ROZANTE' in t: return 'jerk'
        if 'JIG MINNOW' in t or 'BEACH WALKER' in t: return 'pencil' if 'FLIPPER' not in t and 'WEDGE' not in t else 'jig'
        if 'MINNOW' in t or 'BIG BAIT' in t: return 'minnow'
        return None
    def emit(name, vn, length, weight, typ, rng, cc):
        if re.search(r'Case|Hook|Pokémon', name): return
        k = kind_of(name, cc, typ)
        if not k: return
        length, weight, typ, rng = z(length), z(weight), z(typ), z(rng)
        full = (name.strip() + ' ' + (vn or '')).strip() if vn and vn.upper() not in name.upper() else name.strip()
        full = re.sub(r'\s+', ' ', full)
        full = re.sub(r'(\d+(?:\.\d+)?)\s*(?:inch|")', lambda m: '%d mm' % round(float(m[1]) * 25.4), full)
        act = re.match(r'\s*(Floating|Sinking|Suspending|Slow Floating|Slow Sinking|Fast Sinking)', typ, re.I)
        dep = re.match(r'([\d.]+)\s*~\s*([\d.]+)\s*m', rng.replace(' ', ''))
        ex = [act[1].lower() if act else None, ('depth %s–%s m' % (dep[1], dep[2])) if dep else None]
        pairs = re.findall(r'\[(\d+(?:\.\d+)?)g\]\s*(\d+)\s*mm', length)
        if pairs:
            for g, mm in pairs: lure(B, '%s %s g' % (full, g), k, float(g), int(mm), ex)
            return
        mm = mm_of(length) or (round(float(re.match(r'([\d.]+)\s*inch', length)[1]) * 25.4) if re.match(r'([\d.]+)\s*inch', length) else None)
        ws = [float(g) for g in re.findall(r'(\d+(?:\.\d+)?)\s*g', weight)]
        if len(ws) > 1:
            for g in ws: lure(B, '%s %g g' % (full, g), k, g, mm, ex)
        else:
            lure(B, full, k, ws[0] if ws else None, mm, ex)
    seen = set()
    for x in d2:
        seen.add(x['pid']); emit(x['product'], x['vn'], x['length'], x['weight'], x['type'], x['range'], x['cc'])
    for x in d1 or []:
        pid = int(x['u'].split('/product/')[1].split('?')[0])
        if pid in seen: continue
        info = x['info']; head = x['head']
        CAT = r'(?:SALT WATER|FRESH WATER|TROUT|PREDATOR|GEAR|HOOKS & RINGS|ROD)'
        m = re.match(r'HOME' + CAT + r'+(.+?)' + CAT + r'+\s', head)
        if not m: continue
        name = m[1].strip(); cat = head[m.end():]
        L = re.search(r'Length\s*(.+?)(?=\s*(?:Weight|Type|Range|Hook|Pieces|Ring|Inner|Size)\b|$)', info); W = re.search(r'Weight\s*(.+?)(?=\s*(?:Type|Range|Hook|Pieces|Ring|Inner|Size)\b|$)', info)
        T = re.search(r'Type\s*(.+?)(?=\s*(?:Range|Hook|Pieces|Ring|Inner)\b|$)', info); R = re.search(r'Range\s*([\d.~ m]+)', info)
        head = cat
        emit(name, None, L[1] if L else '', W[1] if W else '', T[1] if T else '', R[1] if R else '', head)

BRANDS = {'nomad': nomad, 'halco': halco, 'seaspin': seaspin, 'jlc': jlc, 'molix': molix, 'duo': duo}
if __name__ == '__main__':
    br, inp, out = sys.argv[1:4]
    extra = [json.load(open(f, encoding='utf8')) for f in sys.argv[4:]]
    BRANDS[br](json.load(open(inp, encoding='utf8')), *extra)
    with open(out, 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in ROWS) + '\n]\n')
    from collections import Counter
    print(out, len(ROWS), dict(Counter(r[0] for r in ROWS)))
