#!/usr/bin/env python3
"""DTD κατάλογος 2026 (https://dtd.hr/content/DTD_2026.pdf) → τεχνητά/jigs που λείπουν + specs.

Διαβάζει τους πίνακες «Order no. NAME TYPE BODY WEIGHT LENGTH COLOR (DEEP)» των σελίδων LURES/JIGS
(σελίδες PDF 124–158) με pdftotext -layout.
Έξοδος:
  tools/tackle-data/dtd-cat.json        μοντέλα του καταλόγου που δεν υπάρχουν στο dtd.json / dtd-hr.json
  tools/tackle-data/fill/dtd-pdf.json   ό,τι λείπει (βάρος, μήκος, βάθος) στις υπάρχουσες γραμμές, και
                                        τα Octopus Jig XL/XXL (μήκος, μόλυβδος 150 g)
Χωρίς φωτογραφίες: οι εικόνες DTD παίρνονται μόνο από το dtd.hr (src/dtd_hr.py).
Ο κατάλογος λέει Turbo Papalina «TUBO»· Octopus Kabura «150 g» με βάρος 80 g στον πίνακα.
Εκτός: φωτιστικά (LIGHTS), καρούλια χεριού, καμάκια, φακοί.

Χρήση: python3 -I tools/tackle-data/src/dtd_pdf.py <DTD_2026.pdf> <repo root>
"""
import json, re, subprocess, sys
from pathlib import Path

PAGES = (124, 158)
ROW = re.compile(r'^\s*(5\d{4})\s+(.+?)\s+(PAINTED|HOLOGRAM|SILVER|silicone|\d+ Crops)\b(.*)$')


def num(s):
    return float(s.replace(',', '.'))


def fmt(x):
    return ('%g' % x).replace('.', ',')


def toks(s):
    s = s.lower().replace("''", ' ').replace('‘’', ' ').replace('’’', ' ')
    s = re.sub(r'(\d)\s*g\b', r'\1 g', s)
    s = re.sub(r'\b(\d+)\s*-\s*hologram', r'\1 hologram', s)
    t = [x for x in re.split(r'[\s\-+/]+', s) if x and x not in {'-', 'mm', 'minnow', 'jig', 'trolling', 'lead'}]
    return tuple(sorted(t))


def parse(pdf):
    rows = []
    for p in range(PAGES[0], PAGES[1] + 1):
        txt = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-layout', pdf, '-'],
                             capture_output=True, text=True).stdout
        for line in txt.splitlines():
            m = ROW.match(line)
            if not m: continue
            code, name, rest = m.group(1), m.group(2), m.group(4)
            name = re.sub(r'\s+', ' ', name).strip()
            if name.startswith('PANIC SHAD'): continue  # από το dtd.hr (src/dtd_hr.py)
            w = re.search(r'(\d+(?:[.,]\d+)?)\s*g(?:r)?\b', rest)
            mm = re.search(r'(\d+)\s*mm', rest)
            deep = re.search(r'(\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?)\s*m\s*$', rest.strip())
            wv = num(w.group(1)) if w else None
            if wv is None:  # jigs: το βάρος είναι στο όνομα
                w2 = re.search(r'(\d+(?:[.,]\d+)?)\s*g\b', name)
                wv = num(w2.group(1)) if w2 else None
            mmv = int(mm.group(1)) if mm and int(mm.group(1)) > 0 else None   # «00 mm» στον κατάλογο = άγνωστο
            rows.append({'code': code, 'name': name, 'w': wv, 'mm': mmv,
                         'deep': deep.group(1).replace('.', ',').replace(' ', '') if deep else None,
                         'body': m.group(3), 'page': p})
    return rows


def title(name):
    name = re.sub(r"[‘’']+", '', name)
    name = re.sub(r'^minnow\s+', '', name, flags=re.I)
    name = re.sub(r'\s*-\s*(\d+)\s*mm', r' \1', name)
    out = []
    for x in name.split():
        out.append(x if re.match(r'^[\d.,]+[A-Za-z]?$|^DD$|^g$', x) else x.capitalize())
    return ' '.join(out).replace(' g', ' g').replace('-hologram', ' Hologram').replace('-Hologram', ' Hologram')


def kind_spec(name, body, w, mm, deep):
    n = name.lower()
    if 'jig' in n and 'kabura' not in n:
        sp = ['metal jig']; kind = 'jig'
    elif 'kabura' in n:
        sp = ['kabura']; kind = 'other'
    elif re.match(r'(papalina \d+ g|mak )', n):
        sp = ['metal lure']; kind = 'spoon'
    elif n.startswith('blinker'):
        sp = ['metal squid lure · silicone skirt']; kind = 'other'
    elif 'popper' in n:
        sp = ['popper']; kind = 'popper'
    else:
        sp = ['minnow']; kind = 'minnow'
    if mm: sp.append(f'{mm} mm')
    if re.search(r'\d+S\b', name): sp.append('sinking')
    elif re.search(r'\d+F\b', name): sp.append('floating')
    if deep: sp.append(f'depth {deep} m')
    return kind, ' · '.join(sp)


def main(pdf, root):
    root = Path(root)
    have = json.load(open(root / 'tools/tackle-data/dtd.json', encoding='utf-8'))
    hr = root / 'tools/tackle-data/dtd-hr.json'
    have += json.load(open(hr, encoding='utf-8')) if hr.exists() else []
    hrfill = json.load(open(root / 'tools/tackle-data/fill/dtd-hr.json', encoding='utf-8'))
    idx = {}
    for r in have:
        if r[0] == 'lure': idx.setdefault(toks(r[2]), []).append(r)
    fill, new, seen = {}, [], set()
    for x in parse(pdf):
        n0 = x['name'].replace('TUBO ', 'TURBO ')            # τυπογραφικό του καταλόγου
        n0 = re.sub(r'\s*-\s*HOLOGRAM', ' HOLOGRAM', n0)
        cands = [n0] if n0.startswith('BLINKER') else [n0, title(n0)]   # Blinker Lignjic ≠ μολυβένιο Lignjic
        if x['mm']: cands.append(f"{n0} {x['mm']}")          # «POPPER» → Popper 105
        cands.append(n0 + ' HOLOGRAM')                        # «SKUSA 100» → Skusa 100 Hologram
        if x['w']: cands.append(re.sub(r'\d+(?:[.,]\d+)?\s*g\b', '%g g' % x['w'], n0))  # «OCTOPUS KABURA 150 g» με βάρος 80 g
        hit = None
        for c in cands:
            hit = idx.get(toks(c))
            if hit: break
        if hit and len(hit) == 1:
            r = hit[0]; d = dict(r[3]); d.update({k: v for k, v in hrfill.get('lure|DTD|' + r[2], {}).items() if k != 'add'})
            sp = d.get('spec', '') + ' ' + hrfill.get('lure|DTD|' + r[2], {}).get('add', '')
            p = {}
            if x['w'] and not d.get('w'): p['w'] = [x['w']]
            add = []
            if x['mm'] and ' mm' not in sp: add.append(f"{x['mm']} mm")
            elif x['mm'] and not re.search(r'\b%d mm' % x['mm'], sp): print('  mm≠ (κρατιέται του dtd.hr)', r[2], x['mm'])
            if x['deep'] and 'depth' not in sp and ' m ' not in sp + ' ': add.append(f"depth {x['deep']} m")
            if add: p['add'] = ' · '.join(add)
            if x['w'] and d.get('w') and abs(d['w'][0] - x['w']) > 0.05:
                print('  w≠', r[2], d['w'], x['w'])
            if p: fill['lure|DTD|' + r[2]] = p
            continue
        model = title(x['name'])
        if model in seen: continue
        seen.add(model)
        kind, spec = kind_spec(x['name'], x['body'], x['w'], x['mm'], x['deep'])
        d = {'model': 'DTD ' + model, 'spec': spec, 'kind': kind}
        if x['w']: d['w'] = [x['w']]
        new.append(['lure', 'DTD', model, d])
    # Octopus Jig XL/XXL (σελ. «OCTOPUS FISHING»): συνολικό μήκος, μόλυβδος 150 g, αγκίστρια ø 2,5 mm
    fill['lure|DTD|Octopus Jig XL'] = {'add': '150 mm · optional casting lead 150 g · hooks ø 2,5 mm'}
    fill['lure|DTD|Octopus Jig XXL'] = {'add': '185 mm · optional casting lead 150 g · hooks ø 2,5 mm'}
    return fill, new


if __name__ == '__main__':
    pdf, root = sys.argv[1], Path(sys.argv[2])
    fill, new = main(pdf, root)
    fill = {'_src': 'DTD κατάλογος 2026 (dtd.hr/content/DTD_2026.pdf), σελίδες LURES/JIGS, src/dtd_pdf.py', **dict(sorted(fill.items()))}
    (root / 'tools/tackle-data/fill/dtd-pdf.json').write_text(
        '{\n' + ',\n'.join(' ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in fill.items()) + '\n}\n', encoding='utf-8')
    (root / 'tools/tackle-data/dtd-cat.json').write_text(
        '[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in new) + '\n]\n', encoding='utf-8')
    print('fill', len(fill) - 1, 'new', len(new))
    for r in new: print('  +', r[2], '|', r[3]['spec'], r[3].get('w'))
