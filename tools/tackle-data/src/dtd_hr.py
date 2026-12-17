#!/usr/bin/env python3
"""DTD (dtd.hr) → φωτογραφίες + συμπληρώσεις specs για τη βιβλιοθήκη εξοπλισμού.

Είσοδος: tk-dtd-hr.json (σελίδες προϊόντων του dtd.hr: κατηγορία, τίτλος, URL, πίνακες specs, thumbnail webp).
Έξοδος:
  img/tackle/dtd/<id>.webp        μία φωτογραφία ανά σειρά (σελίδα) DTD· <id> = αριθμός σελίδας στο dtd.hr
  tools/tackle-data/fill/dtd-hr.json   img + ό,τι λείπει (βάρος, μήκος, βύθιση) στις γραμμές του dtd.json
  tools/tackle-data/dtd-hr.json        μοντέλα/μεγέθη του dtd.hr που δεν υπάρχουν στο dtd.json

Άδεια DTD (email 30/11/2026): φωτογραφίες μόνο για προϊόντα DTD, από το dtd.hr. Ποτέ από το dtdshop.eu (άλλη εταιρεία).
Εκτός: DTD Promo (ρούχα), ξύλινα καρούλια, καμάκια, φακοί (δεν υπάρχουν στο tk-dtd-hr.json).

Χρήση: python3 -I tools/tackle-data/src/dtd_hr.py <tk-dtd-hr.json> <repo root>
"""
import base64, io, json, re, sys
from pathlib import Path

SKIP_CAT = {'dtd-promo'}
CAT_KIND = {  # κατηγορία dtd.hr → kind στο dtd.json
    'squid-jigs-bukva': 'egi', 'egi-squid-jigs': 'egi', 'soft-squid-jigs': 'egi', 'lead-squid-jigs': 'egi',
    'trolling-squid-jigs': 'trsq', 'octopus-fishing': 'other', 'lures': None}
CAT_SPEC = {'squid-jigs-bukva': 'squid jig (egi)', 'egi-squid-jigs': 'squid jig (egi)', 'soft-squid-jigs': 'squid jig (egi)',
            'lead-squid-jigs': 'lead squid jig', 'trolling-squid-jigs': 'trolling squid jig', 'octopus-fishing': 'octopus jig'}
DROP_TOK = {'lead', 'trolling', 'system', '-', 'mm', 'minnow'}


def num(s):
    return float(s.replace(',', '.'))


def fmt(x):
    return ('%g' % x).replace('.', ',')


# γραμμές του dtd.hr που χρειάζονται χειροκίνητη ερμηνεία (όνομα γραμμής → [μοντέλο στο dtd.json ή νέο, spec, kind, w])
MANUAL = {
    '50435': ('Panic Shad 120 16 g combo', 'soft plastic · 120 mm · sink 0,5–0,7 s/m · soft shad · jig head + body', 'soft', [16]),
    '50445': ('Panic Shad 120 bodies', 'soft plastic · 120 mm · 3 spare bodies', 'soft', None),
    'RAK XL': ('Crab XL', 'octopus crab lure · 110 × 60 mm', 'other', None),
    'RAK XXL': ('Crab XXL', 'octopus crab lure · 130 × 80 mm', 'other', None),
    'CRAB JUMBO': ('Crab Jumbo', 'octopus crab lure · 170 × 130 mm', 'other', None),
    'OCTOPUS JIG XL + CRAB XL': ('Octopus Jig XL + Crab XL', 'octopus jig · set: octopus jig XL + crab XL (110 × 60 mm)', 'other', None),
    'OCTOPUS JIG XXL + CRAB XXL': ('Octopus Jig XXL + Crab XXL', 'octopus jig · set: octopus jig XXL + crab XXL (130 × 80 mm)', 'other', None),
    'OCTOPUS JIG XXL + CRAB JUMBO': ('Octopus Jig XXL + Crab Jumbo', 'octopus jig · set: octopus jig XXL + crab Jumbo (170 × 130 mm)', 'other', None),
}


def parse_row(name, cells):
    """βάρος, μήκος, βύθιση/συμπεριφορά από τα κελιά (ο κάθε πίνακας έχει άλλες στήλες)"""
    w = mm = sink = None
    for c in cells:
        c = re.sub(r',\s*(g|gr)$', r' \1', c.strip())   # «5,5, g»
        m = re.fullmatch(r'(\d+(?:[.,]\d+)?)\s*(?:g|gr)', c)
        if m and w is None: w = num(m.group(1)); continue
        m = re.fullmatch(r'(\d+(?:[.,]\d+)?)\s*mm', c)
        if m and mm is None: mm = num(m.group(1)); continue
        m = re.fullmatch(r'(\d+(?:[.,]\d+)?)\s*s/m', c)
        if m and sink is None: sink = 'sink ' + fmt(num(m.group(1))) + ' s/m'; continue
        if c.lower() in ('suspending', 'floating', 'sinking', 'slow sinking') and sink is None: sink = c.lower()
    if w is None:  # στα μολυβένια το βάρος είναι στο όνομα
        m = re.search(r'(\d+(?:[.,]\d+)?)\s*g\b', name)
        if m: w = num(m.group(1))
    return w, mm, sink


def toks(s):
    s = s.lower().replace('–', '-').replace('fishegi', 'fish egi').replace('clasic', 'classic')
    s = re.sub(r'(\d)\s*g\b', r'\1 g', s)
    s = re.sub(r'-\s*2h', ' 2h', s)
    s = re.sub(r'\bgr\b', 'g', s)
    t = [x for x in re.split(r'[\s\-+/]+', s) if x and x not in DROP_TOK]
    return tuple(sorted(t))


def slug_of(url):
    # ο αριθμός σελίδας του dtd.hr (μοναδικός· κοντό όνομα για μικρότερο tackle-lib-lure.js)
    return re.search(r'-(\d+)$', url.rstrip('/')).group(1)


# 17/12/2026: σε 26 σειρές η εικόνα της λίστας του dtd.hr είναι εξώφυλλο (ψαριά, το ψάρι του ονόματος, κολάζ, σχέδιο).
# Γι' αυτές η φωτογραφία του προϊόντος ήρθε από την ίδια τη σελίδα (/uploads/images/…-3d…) και δεν αντικαθίσταται.
PRODUCT_SHOTS = set(json.load(open(Path(__file__).resolve().parent / 'dtd-product-shots.json', encoding='utf-8'))['shots'])


def is_cover(data_uri):
    """Φωτογραφία προϊόντος = κυρίως λευκό φόντο. Κάτω από 25% λευκά pixel = εξώφυλλο."""
    from PIL import Image
    im = Image.open(io.BytesIO(base64.b64decode(data_uri.split(',', 1)[1]))).convert('RGBA')
    bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3])
    raw = bg.resize((120, max(1, round(120 * bg.height / bg.width)))).tobytes()
    n = len(raw) // 3
    return sum(1 for i in range(0, len(raw), 3) if raw[i] > 235 and raw[i + 1] > 235 and raw[i + 2] > 235) / n < 0.25


def save_img(data_uri, out):
    from PIL import Image
    raw = base64.b64decode(data_uri.split(',', 1)[1])
    im = Image.open(io.BytesIO(raw)).convert('RGBA')
    im.thumbnail((360, 360))
    bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3])
    out.parent.mkdir(parents=True, exist_ok=True)
    bg.save(out, 'WEBP', quality=72, method=6)


def main(src, root):
    root = Path(root)
    data = json.load(open(src, encoding='utf-8'))
    dtd = json.load(open(root / 'tools/tackle-data/dtd.json', encoding='utf-8'))
    idx = {}
    for r in dtd:
        d = r[3] if len(r) > 3 else {}
        idx.setdefault((d.get('kind'), toks(r[2])), []).append(r)
        idx.setdefault((None, toks(r[2])), []).append(r)
    fill, new, unmatched, used, mism = {}, [], [], set(), []
    imgs = 0
    for it in data['items']:
        cat = it['c']
        if cat in SKIP_CAT: continue
        slug = slug_of(it['u'])
        img = 'dtd/' + slug + '.webp'
        if slug in PRODUCT_SHOTS and (root / 'img/tackle' / img).exists():
            pass  # 17/12/2026: φωτογραφία προϊόντος από τη σελίδα του dtd.hr (όχι το εξώφυλλο της λίστας)
        elif it.get('thumb', '').startswith('data:image'):
            if is_cover(it['thumb']):
                img = None  # εξώφυλλο (ψαριά, ψάρι, κολάζ, σχέδιο), όχι το προϊόν: καλύτερα το δικό μας σχέδιο
            else:
                save_img(it['thumb'], root / 'img/tackle' / img); imgs += 1
        else:
            img = None
        series_rows = [r for t in it['tb'] for r in t[1:] if r and r[0].strip()]
        is_line = 'LINE' in it['t'].upper()
        for r in series_rows:
            name = r[0].strip()
            mk = MANUAL.get(name) or (MANUAL.get(r[0].strip()) if False else None)
            if mk:
                model, spec, kind, w = mk
                ex = [c for c in dtd if c[2] == model]
                if ex:  # διορθώνει spec που είχε βγει λάθος από τον παλιό πίνακα (π.χ. «sink 110» αντί για διαστάσεις)
                    p = {'spec': spec}
                    if img: p['img'] = img
                    if w and not (ex[0][3] or {}).get('w'): p['w'] = w
                    fill['lure|DTD|' + model] = p; used.add(model)
                else:
                    d = {'model': 'DTD ' + model, 'spec': spec, 'kind': kind}
                    if w: d['w'] = w
                    if img: d['img'] = img
                    new.append(['lure', 'DTD', model, d])
                continue
            if is_line:
                m = re.search(r'#\s*([\d.]+)', name)
                key = 'line|DTD|Eging Line X8 PE ' + m.group(1)
                mm = r[2].strip(); kg = r[3].strip()
                new.append(['line', 'DTD', 'Eging Line X8 PE ' + m.group(1),
                            {'model': 'DTD Eging Line X8 PE ' + m.group(1),
                             'spec': 'PE braid X8 · PE ' + m.group(1) + ' · ' + mm.replace('.', ',') + ' · ' + kg.replace('.', ','),
                             **({'img': img} if img else {})}])
                continue
            w, mm, sink = parse_row(name, r[1:])
            k = CAT_KIND.get(cat)
            cand = idx.get((k, toks(name))) if k else None
            if not cand: cand = idx.get((None, toks(name)))
            cand = [c for c in (cand or []) if c[2] not in used] or cand
            if not cand or len({c[2] for c in cand}) != 1:
                # το όνομα της γραμμής είναι κωδικός ή δεν έχει μέγεθος: σειρά (τίτλος σελίδας) + ίδιο βάρος/μήκος
                tt = set(toks(it['t']))
                pool = [c for c in dtd if c[0] == 'lure' and tt <= set(toks(c[2])) and (k is None or (c[3] or {}).get('kind') == k)
                        and len(toks(c[2])) - len(tt) <= 2 and c[2] not in used]
                f = [c for c in pool if (w and (c[3] or {}).get('w') == [w]) or (not w and mm and ('%g mm' % mm) in (c[3] or {}).get('spec', ''))]
                if len({c[2] for c in f}) == 1: cand = f
            if cand and len({c[2] for c in cand}) == 1:
                row = cand[0]; used.add(row[2])
                d = row[3] if len(row) > 3 else {}
                if w and d.get('w') and abs(d['w'][0] - w) > 0.05: mism.append((row[2], d['w'][0], w))
                p = {}
                if img: p['img'] = img
                if w and not d.get('w'): p['w'] = [w]
                add = []
                sp = d.get('spec') or ''
                if mm and ' mm' not in sp: add.append(fmt(mm) + ' mm')
                if sink and not re.search(r's/m|suspending|floating|sinking', sp): add.append(sink)
                if add: p['add'] = ' · '.join(add)
                if p: fill['lure|DTD|' + row[2]] = p
            elif cand:
                unmatched.append((cat, it['t'], name, w, mm, sink, img, [c[2] for c in cand]))
            else:  # μέγεθος/μοντέλο που δεν υπάρχει στο dtd.json → νέα γραμμή
                model = ' '.join(x.capitalize() if not re.match(r'[\d.]+$', x) else x for x in re.sub(r'\s*-\s*', ' ', name.replace('egi', 'Egi')).split())
                sp = [CAT_SPEC.get(cat, 'lure')]
                m = re.search(r'\b(\d\.\d)\b', name)
                if m and CAT_KIND.get(cat) == 'egi' and cat != 'lead-squid-jigs': sp.append('size ' + m.group(1))
                if mm: sp.append(fmt(mm) + ' mm')
                if sink: sp.append(sink)
                d = {'model': 'DTD ' + model, 'spec': ' · '.join(sp), 'kind': CAT_KIND.get(cat) or 'other'}
                if w: d['w'] = [w]
                if img: d['img'] = img
                new.append(['lure', 'DTD', model, d])
    return fill, new, unmatched, imgs, mism


# Γραμμές DTD σε άλλα αρχεία (καταστήματα, π.χ. gouras.json) με άλλη γραφή του ονόματος.
ALIAS = [(r'^Αρματωσιά\s+', ''), (r'\bBallistic\b', 'Ball'), (r'^Ball-X Zebra', 'Ball Zebra'), (r'^Ball – X Barbone', 'Ball Barbone X'),
         (r'^(Weak Fish|Wounded Fish|Panic) Oita', r'\1 Egi'), (r'^Cro Egi Oita (\S+) Limited Edition', r'Cro Egi \1'),
         (r'^Camberino', 'Gamberino'), (r'^Gira Smeda', 'Smeda Gira'), (r'^Soft Black Diablo', 'Black Diablo'), (r'\s+Bukva\b', ''),
         (r'#', ''), (r'(\d),(\d)', r'\1.\2'), (r'(?<![\d.])(\d)(?![\d.])', r'\1.0')]
# ίδιο μοντέλο αλλά όχι ίδιο προϊόν (π.χ. limited edition χρώμα): παίρνει φωτογραφία/specs, δεν αφαιρείται
KEEP = {'Cro Egi Oita 3.0 Limited Edition'}
# σειρές χωρίς μέγεθος στο όνομα: φωτογραφία + τα μεγέθη της σειράς από το dtd.hr
SERIES = {'Αρματωσιά Tataki Set': ('Tataki Set', 'tataki set of 3 soft squid jigs · 1.5/1.5/2.0, 2.0/2.0/2.5 or mini 0.8/1.0/1.5'),
          'Αρματωσιά Tataki Set Old School Small/Big': ('Tataki Set Old School', 'tataki set · small: 35 g, 1.5/1.5 · big: 50 g, 2.0/2.0'),
          'Srdela': ('Srdela Trolling', 'trolling squid jig · 90 mm 11,2 g / 110 mm 15 g'),
          'Gavun Calamari': ('Gavun Calamari', 'trolling squid jig · 100 mm 11 g / 120 mm 10,8 g / 130 mm 10,2 g'),
          'Bijela Oita #2.5/#3.0/#3.5': ('Bijela Oita', 'squid jig (egi) · 2.5: 78 mm 9,1 g · 3.0: 96 mm 14,1 g · 3.5: 105 mm 17,4 g')}


def shop_rows(root, all_rows, fill):
    rows_by = {toks(r[2]): r for r in all_rows}
    dropped = json.load(open(root / 'tools/tackle-data/fill/dups.json', encoding='utf-8'))
    out, left = {}, []
    for f in sorted((root / 'tools/tackle-data').glob('*.json')):
        if f.name in ('dtd.json', 'dtd-hr.json'): continue
        for r in json.load(open(f, encoding='utf-8')):
            key = r[0] + '|' + r[1] + '|' + r[2]
            if r[1] != 'DTD' or r[0] != 'lure' or key in dropped: continue
            if r[2] in SERIES:
                pref, spec = SERIES[r[2]]
                ref = next((x for x in all_rows if x[2].startswith(pref)), None)
                img = (ref[3].get('img') or fill.get('lure|DTD|' + ref[2], {}).get('img')) if ref else None
                out[key] = {'spec': spec, **({'img': img} if img else {})}; continue
            n = r[2]
            for a, b in ALIAS: n = re.sub(a, b, n)
            t = toks(n)
            hit = rows_by.get(t) or rows_by.get(toks(n + 'B')) or rows_by.get(toks(re.sub(r'(\d\.\d)$', r'\1B', n)))
            if not hit:
                pre = [x for x in all_rows if set(t) <= set(toks(x[2])) and len(toks(x[2])) == len(t) + 1]
                if len(pre) == 1: hit = pre[0]
            if not hit: left.append((f.name, r[2])); continue
            if r[2] in KEEP:
                d = dict(hit[3]); d.update(fill.get('lure|DTD|' + hit[2], {}))
                p = {'add': ' · '.join(x for x in re.split(r' · ', d.get('spec', ''))[1:] if x) + ' · limited edition colours'}
                if d.get('w'): p['w'] = d['w']
                if d.get('img'): p['img'] = d['img']
                out[key] = p
            else:
                out[key] = {'drop': True, 'dup_of': 'DTD ' + hit[2]}
    return out, left


if __name__ == '__main__':
    src, root = sys.argv[1], Path(sys.argv[2])
    fill, new, unmatched, imgs, mism = main(src, root)
    shop, left = shop_rows(root, json.load(open(root / 'tools/tackle-data/dtd.json', encoding='utf-8')) + new, fill)
    fill.update(shop)
    fill = {'_src': 'dtd.hr (σελίδες προϊόντων DTD, πίνακες specs + φωτογραφία σειράς· άδεια DTD 30/11/2026), src/dtd_hr.py', **dict(sorted(fill.items()))}
    (root / 'tools/tackle-data/fill/dtd-hr.json').write_text(
        '{\n' + ',\n'.join(' ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in fill.items()) + '\n}\n', encoding='utf-8')
    (root / 'tools/tackle-data/dtd-hr.json').write_text(
        '[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in new) + '\n]\n', encoding='utf-8')
    refs = {v['img'] for v in fill.values() if isinstance(v, dict) and 'img' in v} | {r[3]['img'] for r in new if 'img' in r[3]}
    for f in (root / 'img/tackle/dtd').glob('*.webp'):
        # 16/12/2026: μόνο οι εικόνες του dtd.hr (<αριθμός σελίδας>.webp)· οι cat-*.webp είναι από τον κατάλογο (fill/dtd-base-img.json)
        if re.fullmatch(r'\d+\.webp', f.name) and 'dtd/' + f.name not in refs: f.unlink(); print('  unused image removed', f.name)
    print('images', imgs, 'fill', len(fill) - 1, 'new', len(new), 'ambiguous', len(unmatched), 'weight mismatches', len(mism))
    for u in unmatched: print('  ?', u[:6], u[7])
    print('shop rows', len(shop), '(drop', sum(1 for v in shop.values() if v.get('drop')), ') left', left)
    for x in mism: print('  w≠', x)
