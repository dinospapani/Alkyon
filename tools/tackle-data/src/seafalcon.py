#!/usr/bin/env python3
"""Sea Falcon (shop.seafalcon.jp, το κατάστημα του κατασκευαστή Bluing Hearts) → tools/tackle-data/seafalcon.json

Πηγή: tk-seafalcon.json από τον browser (τίτλος προϊόντος + οι επιλογές «βάρος / μήκος / τιμή»).
Ένα προϊόν ανά χρώμα στο κατάστημα· εδώ μία εγγραφή ανά σειρά και μέγεθος (βάρος), με το μήκος
όπου το γράφει η επιλογή. Τα ιαπωνικά ονόματα μένουν μόνο όπου υπάρχει γνωστό λατινικό όνομα (JP).
Χρήση: python3 seafalcon.py tk-seafalcon.json ../seafalcon.json
"""
import json, re, sys

BR = 'Sea Falcon'
JP = {'まんま太刀魚': 'Manma Tachiuo', 'まんまサバ': 'Manma Saba', 'まんま秋刀魚': 'Manma Sanma', 'ＴＧスプーン': 'TG Spoon', '【ウッドルアー】': '', '特攻野郎': 'Tokko Yaro', '暴走スライダー': 'Boso Slider', 'プリッパー': 'Pripper',
      'ロング': 'Long', 'スーパーロング': 'Super Long', 'セミロング': 'Semi Long'}
# σειρά → είδος (μόνο όσα ξέρουμε σίγουρα)
KIND = [(r'^Z Slow', 'slow'), (r'^S Impact', 'slow'), (r'^Slow Squid', 'slow'), (r'Inchiku', 'inch'), (r'^Cast Jig', 'micro'),
        (r'Dead Bait Metal Cast', 'micro'), (r'^(Dead Bait Metal|Long Slider|Dragon Knight|Manma Tachiuo|Tokko Yaro|Boso Slider|Pripper|Rapid Edge|Sardine|Bait Fish|Mini Slider|Sea Falcon Jig)', 'jig'),
        (r'^Manma', 'jig'), (r'^TG Spoon', 'spoon'), (r'^NOVA Popper', 'popper'), (r'^(Falcon|NOVA)', 'pencil')]


def series(title):
    t = re.sub(r'【[^】]*】|≪[^≫]*≫|\([^)]*\)|（[^）]*）', ' ', title)
    t = re.sub(r'\s[A-Z]?\d{1,2}\s*[:：].*$', '', t)    # « 05:ピンク…», « H04：…» = χρώμα
    t = re.sub(r'\s(\d+g・?)+\s*/.*$', '', t)            # «300g・400g/クリア系»
    t = re.sub(r'(NOVA \w+).*', r'\1', t)                 # «NOVA Prey クロマグロ…» → «NOVA Prey»
    t = re.sub(r'\s+\d+g\s*-\s*\d+g', '', t)
    for k, v in sorted(JP.items(), key=lambda kv: -len(kv[0])): t = t.replace(k, ' ' + v + ' ')
    t = re.sub(r'\s*/\s*', ' / ', t)
    t = re.sub(r'\s+', ' ', t).strip().replace(' mini', ' Mini')
    if re.search(r'[぀-ヿ一-鿿]', t): return None
    return t


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows, seen = [], set()
    for x in data:
        s = series(x.get('title') or '')
        if not s: continue
        kind = next((k for p, k in KIND if re.search(p, s, re.I)), None)
        if not kind: continue
        for o in x.get('opts') or []:
            m = re.search(r'(?:(\d+)\s*mm\s*[/ ]\s*)?(\d+(?:\.\d+)?)\s*g(?:\s+(\d+)\s*mm)?', o)
            if not m: continue
            w = float(m.group(2)); ln = m.group(1) or m.group(3)
            nm = '%s %sg' % (s, ('%g' % w))
            if nm.lower() in seen: continue
            seen.add(nm.lower())
            spec = [{'jig': 'metal jig', 'slow': 'slow pitch jig', 'micro': 'casting / micro jig', 'inch': 'inchiku', 'pencil': 'stickbait / pencil', 'spoon': 'spoon', 'popper': 'popper'}[kind]]
            if ln: spec.append(ln + ' mm')
            rows.append(['lure', BR, nm, {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'kind': kind, 'w': [w]}])
    rows.sort(key=lambda r: (r[2].rsplit(' ', 1)[0], r[3]['w'][0]))
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows), sorted({r[2].rsplit(' ', 1)[0] for r in rows}))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
