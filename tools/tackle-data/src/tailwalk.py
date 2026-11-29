#!/usr/bin/env python3
"""Tailwalk (tailwalk.jp/en) → tools/tackle-data/tailwalk.json

Πηγή: tk-tailwalk.json από τον browser (WordPress REST: product ανά κατηγορία + οι πίνακες
προδιαγραφών κάθε σελίδας προϊόντος). Μόνο ό,τι γράφει ο κατασκευαστής:
  καλάμια: μήκος, βάρος καλαμιού, βάρος δολώματος (g, ή oz → g), PE, νούμερο καλαμαριέρας
  μουλινέ: σχέση, βάρος, μέγιστο drag, χωρητικότητα PE, cm ανά στροφή, χέρι (R/L)
  πετονιές: PE, διάμετρος, lb/kg, μήκος
  τεχνητά: μήκος, βάρος, τύπος (floating/sinking), βύθιση
Δεν μπαίνουν: τα «tailwalk limited color» (χρώματα σε τεχνητά άλλων εταιρειών), τιμές, JAN.
Χρήση: python3 tailwalk.py tk-tailwalk.json ../tailwalk.json
"""
import json, re, sys, html

BR = 'Tailwalk'
FT = 0.3048
OZ = 28.349523125

# κατηγορίες του site → τεχνική καλαμιού (σειρά = προτεραιότητα)
TECH = [(26, 'slow'), (28, 'bottom'), (37, 'bottom'), (30, 'egi'), (31, 'egi'), (34, 'egi'), (25, 'jig'), (27, 'jig'),
        (32, 'jig'), (24, 'pop'), (33, 'cast'), (35, 'cast'), (36, 'cast'), (29, 'any'), (22, 'cast')]
# τεχνητά Tailwalk (μόνο δικά τους) → είδος
LURE_KIND = {'GUNZ (SINKING)': 'pencil', 'GUNZ [GRITTER COLOR]': 'pencil', 'RAIZEN': 'pencil', 'BARI YABAI JIG': 'jig',
             'BLINK MAN': 'jig', 'GREAT BARRIER': 'jig', 'YUMMY JIG TG': 'jig', 'YUMMY JIG TG SLENDER': 'jig',
             'YUMMY JIG TG TACHIUO GAME TUNED': 'jig', 'YUMMY JIG TG TAI GAME TUNED': 'jig', 'KEISON JIG MINNOW': 'minnow',
             'IKE [ RA; ] MINNOW': 'minnow'}


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def num(s):
    m = re.search(r'\d+(?:\.\d+)?', str(s or '').replace(',', '.'))
    return float(m.group()) if m else None


def nums(s):
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', str(s or '').replace(',', '.'))]


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def frac(s):
    """«1/8», «1-1/2», «3/4» → float"""
    s = s.strip()
    m = re.match(r'^(\d+)[-\s](\d+)/(\d+)$', s)
    if m: return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.match(r'^(\d+)/(\d+)$', s)
    if m: return int(m.group(1)) / int(m.group(2))
    try: return float(s)
    except ValueError: return None


def rng(s):
    """«max 20» → (0,20) · «7-28» → (7,28) · «20» → (20,20)"""
    s = clean(s).lower().replace('～', '-').replace('〜', '-').replace('~', '-').replace('–', '-')
    if not s or s in ('-', '－', 'ask'): return None
    v = nums(s)
    if not v: return None
    if 'max' in s or 'up to' in s: return (0.0, v[-1])
    if len(v) >= 2: return (min(v[0], v[1]), max(v[0], v[1]))
    return (v[0], v[0])


def rng_oz(s):
    """«1/8-3/8», «3/16-1.5», «3/4-10» (oz) → g · «50-200(g)» → g · τυπογραφικά «1-16-3/8» = 1/16-3/8"""
    s = clean(s).lower().replace('～', '-').replace('〜', '-').replace('~', '-').replace(' ', '')
    if not s or s in ('-', '－'): return None
    if '(g)' in s: return rng(s)
    if s.startswith('max'):
        x = frac(s[3:])
        return (0.0, x * OZ) if x else None
    t = s.split('-')
    if len(t) == 3 and t[0].isdigit() and t[1].isdigit(): t = [t[0] + '/' + t[1], t[2]]
    v = [frac(x) for x in t if x]
    if len(v) == 2 and all(v) and v[0] <= v[1]: return (v[0] * OZ, v[1] * OZ)
    if len(v) == 1 and v[0]: return (v[0] * OZ, v[0] * OZ)
    return None


def ftin(s):
    m = re.match(r"\s*(\d+)\s*'\s*(\d+(?:\.\d+)?)?", clean(s).replace('′', "'").replace('’', "'"))
    if not m: return None
    return (int(m.group(1)) * 12 + float(m.group(2) or 0)) * 0.0254


def rows_of(tab):
    """Πίνακας με rowspan: οι γραμμές που λείπουν αρχικά κελιά παίρνουν τα κελιά της προηγούμενης."""
    if not tab: return [], []
    hdr = [clean(h) for h in tab[0]]
    out, prev = [], None
    for r in tab[1:]:
        r = [clean(c) for c in r]
        if not any(r): continue
        if len(r) < len(hdr) and prev: r = prev[:len(hdr) - len(r)] + r
        if len(r) != len(hdr): continue
        out.append(dict(zip(hdr, r))); prev = r
    return hdr, out


def col(row, *keys):
    for k in row:
        kk = re.sub(r'[\s()（）]', '', k).lower()
        for want in keys:
            if re.search(want, kk): return row[k]
    return ''


def title_of(x):
    return re.sub(r'\s*\[(?:new gen|1st gen|2nd gen)[^\]]*\]', lambda m: ' ' + m.group().strip(' []'), clean(x['title']), flags=re.I).strip()


def rods(x):
    out = []
    ts = [t for c, t in TECH if c in x['cats'] and c != 22]
    # καλάμια πολλαπλών χρήσεων (κατηγορία multipurpose ή πολλές τεχνικές) → «Γενικό»
    tech = 'any' if 23 in x['cats'] or len(set(ts)) > 1 else (ts[0] if ts else ('cast' if 22 in x['cats'] else 'any'))
    base = title_of(x)
    for tab in x['tables']:
        hdr, rows = rows_of(tab)
        if not hdr or not any('LENGTH' in h.upper() for h in hdr): continue
        for r in rows:
            mdl = col(r, r'^model$')
            item = col(r, r'^item$')
            name = (item if item and item not in ('－', '-') else mdl).strip()
            if not name or name.upper() in ('ASK',) or len(name) > 40 or re.search(r'[^\x00-\x7f]', name): continue
            if re.search(r'\bNET\b', base): continue  # απόχες
            ln = ftin(col(r, r'^length'))
            rw = num(col(r, r'^rodweight'))
            spec = []
            if ln: spec.append(g(round(ln, 2)) + ' m')
            if rw: spec.append(g(rw) + ' g')
            if re.match(r'^[SC]?S\d|^S\d|spinning', name, re.I) or name.upper().startswith('S'): spec.append('spinning')
            elif re.match(r'^[BC]\d|^B', name, re.I): spec.append('casting')
            d = {'model': BR + ' ' + base + ' ' + name, 'spec': ''}
            lwg = col(r, r'^lureweightg$', r'^lureweight$', r'^egiweightg$')
            lwo = col(r, r'^lureweightoz$')
            lw = (rng(lwg) if lwg else None) or (rng_oz(lwo) if lwo else None)
            if lw: d['lw'] = [round(lw[0], 1), round(lw[1], 1)]
            egi = col(r, r'^egi号$', r'^egi$', r'^egiweightgou$', r'lureweight号')
            if egi and rng(egi): a, b = rng(egi); spec.append('egi #' + (g(a) + '–' + g(b) if a != b and a > 0 else g(b)))
            pe = rng(col(r, r'linew\w*pe', r'^pe$'))
            if pe: d['pe'] = [round(pe[0], 2), round(pe[1], 2)]
            lb = rng(col(r, r'linew\w*lb'))
            if lb and not pe: spec.append('line ' + (g(lb[0]) + '–' + g(lb[1]) if lb[0] != lb[1] and lb[0] > 0 else 'max ' + g(lb[1])) + ' lb')
            dr = num(col(r, r'^drag'))
            if dr: spec.append('drag ' + g(dr) + ' kg')
            d['spec'] = ' · '.join(spec)
            d['tech'] = tech
            out.append(['rod', BR, base + ' ' + name, d])
    return out


def reels(x):
    out = []
    base = title_of(x)
    for tab in x['tables']:
        hdr, rows = rows_of(tab)
        if not hdr or not any('Gear' in h for h in hdr): continue
        for r in rows:
            mdl, item = col(r, r'^model$'), col(r, r'^item$')
            name = item if item and item not in ('－', '-') else mdl
            name = re.sub(r'\s+', ' ', name).strip()
            if not name or re.search(r'SPOOL|HANDLE|KNOB', name + ' ' + base, re.I): continue
            hand = None
            m = re.match(r'^(.*?)(?:/|-)?\s*([RL])$', name)
            if m and re.search(r'\d', m.group(1)): name, hand = m.group(1).rstrip('/- '), m.group(2)
            m = re.match(r'^(.*\d)(B?)([RL])$', name)
            if not hand and m: name, hand = m.group(1) + m.group(2), m.group(3)
            if not re.search(r'\d\s*:\s*1', col(r, r'^gearratio')): continue  # πίνακες ανταλλακτικής μπομπίνας
            spec = []
            gr = re.search(r'\d+(?:\.\d+)?\s*:\s*1', col(r, r'^gearratio'))
            if gr: spec.append(gr.group().replace(' ', '').replace('.', ','))
            w = num(col(r, r'^weight'))
            if w: spec.append(g(w) + ' g')
            rt = col(r, r'^lineretrieve')
            if re.search(r'cm', rt, re.I) and num(rt): spec.append(g(num(rt)) + ' cm')
            d = {'model': BR + ' ' + base + ' ' + name, 'spec': ' · '.join(spec)}
            if hand: d['hand'] = hand
            dr = num(col(r, r'^dragmax', r'^drag'))
            if dr: d['drag'] = dr
            cap = [[float(a), float(b)] for a, b in re.findall(r'PE\s*(\d+(?:\.\d+)?)\s*-\s*(\d+)\s*m', col(r, r'^linecapacity'), re.I)]
            if cap: d['cap'] = cap
            out.append(['reel', BR, base + ' ' + name, d])
    # R και L με ίδια στοιχεία → μία εγγραφή με χέρι LR
    merged, idx = [], {}
    for row in out:
        k = (row[2], json.dumps({a: b for a, b in row[3].items() if a != 'hand'}, sort_keys=True))
        if k in idx:
            prev = merged[idx[k]][3]
            if prev.get('hand') and row[3].get('hand') and prev['hand'] != row[3]['hand']: prev['hand'] = 'LR'
            continue
        idx[k] = len(merged); merged.append(row)
    return merged


def lines(x):
    out = []
    base = title_of(x)
    for tab in x['tables']:
        hdr, rows = rows_of(tab)
        if not hdr: continue
        for r in rows:
            size = col(r, r'^item$', r'^size$')
            ln = num(col(r, r'^length'))
            dia = num(col(r, r'^diameter'))
            lb, kg = num(col(r, r'^maxlbs', r'lb')), num(col(r, r'^maxkg'))
            if not size or not ln: continue
            kind = 'leader' if ln <= 50 else 'line'
            spec = (['braided'] if kind == 'line' else ['shock leader']) + ['PE ' + size]
            if lb: spec.append(g(lb) + ' lb' + (' (' + g(kg) + ' kg)' if kg else ''))
            if dia: spec.append(g(dia) + ' mm')
            spec.append(g(ln) + ' m')
            nm = base + ' PE ' + size + ' ' + g(ln) + ' m'
            out.append([kind, BR, nm, {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'qty': ln}])
    return out


def hooks(x):
    out = []
    base = title_of(x)
    for tab in x['tables']:
        hdr, rows = rows_of(tab)
        seen = set()
        for r in rows:
            size = col(r, r'^size$')
            if not size or size in seen: continue
            seen.add(size)
            hs = col(r, r'^hooksize')
            spec = ['assist hook' if 'ASSIST' in base.upper() else 'blade hook']
            if hs: spec.append(hs.replace('＃', '#'))
            pk = num(col(r, r'^pack'))
            if pk: spec.append(g(pk) + ' pcs')
            nm = base + ' ' + size
            out.append(['hook', BR, nm, {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'sz': [size]}])
    return out


def lures(x):
    t = clean(x['title'])
    if 'limited color' in t.lower() or 189 in x['cats']: return []
    kind = LURE_KIND.get(t)
    if not kind: return []
    out, seen = [], set()
    base = t.replace(' [GRITTER COLOR]', ' GRITTER')
    for tab in x['tables']:
        hdr, rows = rows_of(tab)
        for r in rows:
            item = col(r, r'^item$')
            mdl = col(r, r'^model$')
            w = num(col(r, r'^weight'))
            szc = col(r, r'^size', r'^length')
            ln = num(szc)
            if ln and re.search(r'cm', ' '.join(k for k in r if re.search('size|length', k, re.I)), re.I): ln *= 10
            nm = base + ' ' + (item if item and item.upper() != base.upper() and not re.match(r'^[A-Z]{2,}\d', item) else (g(w) + ' g' if w else ''))
            if base == 'GREAT BARRIER': nm = 'GREAT BARRIER ' + item
            if 'IKE' in base: nm = base
            nm = re.sub(r'\s+', ' ', nm).strip()
            if nm in seen: continue
            seen.add(nm)
            spec = [{'jig': 'metal jig', 'pencil': 'stickbait / pencil', 'minnow': 'minnow'}[kind]]
            if ln: spec.append(g(ln) + ' mm')
            ty = col(r, r'^type$').lower()
            if 'sink' in ty: spec.append('sinking')
            elif 'float' in ty: spec.append('floating')
            sp = col(r, r'^sinkingspeed')
            if sp:
                v = nums(sp)
                if len(v) >= 2 and v[0] > 0: spec.append('sink %s s/m' % g(v[1] / v[0]))
            d = {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'kind': kind}
            if w: d['w'] = [w]
            out.append(['lure', BR, nm, d])
    return out


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    out = []
    for x in data:
        if x['typ'] == 'rod': out += rods(x)
        elif x['typ'] == 'reel': out += reels(x)
        elif x['typ'] == 'line': out += lines(x)
        elif x['typ'] == 'hook': out += hooks(x)
        elif x['typ'] == 'lure': out += hooks(x) if 205 in x['cats'] else lures(x)
    uniq, seen = [], set()
    for r in out:
        k = r[0] + '|' + r[2].lower()
        if k in seen: continue
        seen.add(k); uniq.append(r)
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in uniq) + '\n]\n')
    from collections import Counter
    print(len(uniq), dict(Counter(r[0] for r in uniq)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
