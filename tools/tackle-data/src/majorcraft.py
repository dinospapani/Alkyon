#!/usr/bin/env python3
"""Major Craft (majorcraft.co.jp) καλάμια → tools/tackle-data/majorcraft.json

Πηγή: tk-majorcraft-rods.json από τον browser (όλες οι σελίδες καλαμιών από το wp-sitemap και οι πίνακες
μοντέλων τους). Ο κωδικός μοντέλου (π.χ. XR1-962M/LSJ) είναι λατινικός· το όνομα της σειράς μπαίνει
μόνο όπου είναι γνωστό στα λατινικά (SERIES), αλλιώς μένει μόνο ο κωδικός.
Στοιχεία: μήκος, βάρος καλαμιού, βάρος δολώματος (g), νούμερο καλαμαριέρας, PE, lb.
Τα τεχνητά της Major Craft δεν μπαίνουν ακόμα: τα ονόματά τους στο site είναι μόνο ιαπωνικά.
Χρήση: python3 majorcraft.py tk-majorcraft-rods.json ../majorcraft.json
"""
import json, re, sys

BR = 'Major Craft'
SERIES = [(r'^xr(\d)', 'Crossride {}G'), (r'^gk(\d)', 'Giant Killing {}G'), (r'^ad(\d)', 'Ajidou {}G'), (r'^new-sp-|^sp-', 'Solpara'),
          (r'^crx|^dc-crx', 'Crostage'), (r'^tcx|^dc-tcx', 'Triple Cross'), (r'^new-fc-|^fc-', 'Firstcast'), (r'^days', 'Days'),
          (r'^basspara', 'Basspara'), (r'^benkei', 'Benkei'), (r'^finetail', 'Finetail')]
TECH = [(r'slow', 'slow'), (r'eging|tiprun|ikametal|omorig', 'egi'), (r'shore jigging|jigging|tachiuo jig', 'jig'),
        (r'tai rubber|tenya|taco|kawahagi|vertical contact', 'bottom'), (r'casting', 'cast'),
        (r'seabass|surf|rock|ajing|mebaru|light game|chinning|kurodai|area|native|stream|bass|trout|float|caro|spinn|bait|ayu', 'cast')]


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def nums(s):
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', (s or '').replace(',', '.'))]


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def ftin(s):
    m = re.match(r"\s*(\d+)\s*['’′]\s*(\d+(?:\.\d+)?)?", s or '')
    return (int(m.group(1)) * 12 + float(m.group(2) or 0)) * 0.0254 if m else None


def rng(s):
    s = clean(s).replace('〜', '-').replace('～', '-').replace('~', '-')
    v = nums(s)
    if not v: return None
    if re.search(r'max', s, re.I): return (0.0, v[-1])
    return (min(v[0], v[1]), max(v[0], v[1])) if len(v) >= 2 else (v[0], v[0])


def series_of(slug):
    for p, name in SERIES:
        m = re.match(p, slug)
        if m: return name.format(*m.groups()) if m.groups() else name
    return ''


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for x in data:
        slug = x['link'].split('/rod/')[1].split('/')[0]
        ser = series_of(slug)
        sub = (x.get('title') or '').lower()
        tech = next((t for p, t in TECH if re.search(p, sub)), 'any')
        for tab in x['tables']:
            hdr = [clean(h) for h in tab[0]]
            for r in tab[1:]:
                r = [clean(c) for c in r]
                if len(r) != len(hdr): continue
                d = dict(zip(hdr, r))
                code = d.get('Model') or d.get('MODEL') or ''
                code = re.sub(r'^(NEW|【[^】]*】)\s*', '', code).strip()
                if not re.match(r'^[A-Z0-9][A-Z0-9\-/+.]{3,}', code): continue
                nm = (ser + ' ' + code).strip()
                if nm.lower() in seen: continue
                seen.add(nm.lower())
                spec = []
                ln = ftin(d.get('全長', ''))
                if ln: spec.append(g(round(ln, 2)) + ' m')
                rw = nums(d.get('標準自重', ''))
                if rw: spec.append(g(rw[0]) + ' g')
                if re.search(r'^[A-Z0-9]+-[A-Z]*S\d|S\d{2,3}', code) and 'B' not in code.split('-')[-1][:1]: pass
                out = {'model': BR + ' ' + nm, 'spec': ''}
                lure = d.get('ルアー', '')
                if lure and 'g' in lure and '号' not in lure:
                    lw = rng(lure)
                    if lw: out['lw'] = [lw[0], lw[1]]
                egi = d.get('エギ', '') or (lure if '号' in lure else '')
                if egi and rng(egi):
                    a, b = rng(egi); spec.append('egi #' + (g(a) + '–' + g(b) if a != b else g(b)))
                pe = rng(d.get('PEライン', ''))
                if pe: out['pe'] = [pe[0], pe[1]]
                lb = rng(d.get('ライン', ''))
                if lb and not pe: spec.append('line ' + g(lb[0]) + '–' + g(lb[1]) + ' lb')
                out['spec'] = ' · '.join(spec)
                out['tech'] = tech
                rows.append(['rod', BR, nm, out])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    from collections import Counter
    print(len(rows), Counter(r[3]['tech'] for r in rows))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
