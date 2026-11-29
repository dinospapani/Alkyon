#!/usr/bin/env python3
"""Okuma (okumafishing.com/en, ο διεθνής κατάλογος) μουλινέ → tools/tackle-data/okuma.json

Πηγή: tk-okuma.json από τον browser (όλα τα προϊόντα του en/product.xml με τους πίνακες μοντέλων).
Στοιχεία: σχέση, βάρος, cm ανά στροφή, μέγιστο drag, χωρητικότητα μονόκλωνης (mm/m) στην περιγραφή.
Ο διεθνής κατάλογος της Okuma δεν έχει πίνακες για καλάμια· μπαίνουν μόνο μουλινέ.
Χρήση: python3 okuma.py tk-okuma.json ../okuma.json
"""
import json, re, sys

BR = 'Okuma'


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def nums(s):
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', (s or '').replace(',', '.'))]


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def base_name(t):
    t = t.split('|')[0]
    t = re.sub(r'\s+(SALTWATER\s+)?(SPINNING|LOW PROFILE|BAITCAST|LEVER DRAG|STAR DRAG|CONVENTIONAL|JIGGING|BAITFEEDER|LINE COUNTER|ELECTRIC|2-SPEED|TROLLING|OVERHEAD|ROUND|SURF|BAITRUNNER)\b.*$', '', t, flags=re.I)
    t = re.sub(r'\s+REELS?$', '', t, flags=re.I)
    return ' '.join(w.capitalize() if len(w) > 3 and not re.search(r'\d', w) else w for w in clean(t).split())


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))['out']
    rows, seen = [], set()
    for x in data:
        base = base_name(x.get('title') or '')
        for t in x['tables']:
            if not t: continue
            hdr = [clean(h).lower() for h in t[0]]
            if not any('gear' in h for h in hdr): continue
            for r in t[1:]:
                r = [clean(c) for c in r]
                if len(r) < 5: continue
                d = dict(zip(hdr, r))
                code = d.get('model', '')
                if not re.search(r'\d', code) or len(code) > 30: continue
                nm = code if code.lower().startswith(base.lower().split()[0]) else (base + ' ' + code)
                if nm.lower() in seen: continue
                seen.add(nm.lower())
                f = lambda p: next((v for k, v in d.items() if re.search(p, k)), '')
                spec = []
                gr = re.search(r'\d+(?:\.\d+)?\s*:\s*1', f(r'gear'))
                if gr: spec.append(gr.group().replace(' ', '').replace('.', ','))
                w = nums(f(r'^weight'))
                if w: spec.append(g(w[0]) + ' g')
                rt = nums(f(r'retrieve'))
                if rt: spec.append(g(rt[0]) + ' cm')
                mono = re.findall(r'(\d?\.\d+)\s*(?:mm)?\s*/\s*(\d+)', f(r'capacity'))
                if mono: spec.append('mono ' + ', '.join('%s mm/%s m' % (g(float(a)), b) for a, b in mono[:3]))
                o = {'model': BR + ' ' + nm, 'spec': ' · '.join(spec)}
                dr = nums(f(r'drag'))
                if dr and dr[0] < 60: o['drag'] = dr[0]
                rows.append(['reel', BR, nm, o])
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
