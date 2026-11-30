#!/usr/bin/env python3
"""Misaki (misaki-fishing.com, ArtFishing S.L., Ισπανία· τεχνητά και καλάμια για καλαμάρι) → tools/tackle-data/misaki.json

Μικρός κατάλογος: τα στοιχεία είναι οι πίνακες των σελίδων προϊόντων, όπως τους έδωσε ο browser στις 30/11/2026.
Ρυθμός βύθισης «1mt/4sec» → 4 s/m. Πόδια στα καλάμια: κρατιέται το μήκος σε m του πίνακα.
Χρήση: python3 misaki.py ../misaki.json
"""
import json, sys

BR = 'Misaki'
# καλάμια: (όνομα, m, g, βάρος ρίψης g ή None, PE, τεχνική)
RODS = [('Craken 230', 2.30, 174, (100, 200)), ('Craken 270', 2.70, 198, (100, 200)), ('Craken Casting 230', 2.30, 166, (100, 200)),
        ('Craken Casting 270', 2.70, 202, (100, 200)), ('Egi 260', 2.60, 112, None), ('Tataki 200', 2.00, 120, None), ('Tip Run 195', 1.95, 85, (35, 60))]
# καλαμαριέρες egi: (όνομα, μέγεθος, g, s/m, τύπος)
EGI = [('Egi Tune Deep #3.5', 3.5, 20, 4, 'deep'), ('Egi Tune Shallow #3.5', 3.5, 17.5, 4.5, 'shallow'), ('Egi Tune Deep #3.0', 3.0, 16.7, 2.7, 'deep'),
       ('Egi Tune Deep #2.5', 2.5, 10.6, 2.9, 'deep'), ('Egi +Cast Deep #3.5', 3.5, 19, 3.9, 'deep'), ('Egi +Cast Slow Flat #3.5', 3.5, 17, 5, 'slow flat')]
# άλλα τεχνητά καλαμαριού: (όνομα, mm, g ή None, τύπος, kind, spec)
OTHER = [('Ebi Madani 75', 75, 6.2, 'slow sinking', 'egi', 'squid jig (shrimp)'), ('Ebi Kaji 90', 90, 9.2, 'floating', 'egi', 'squid jig (shrimp)'),
         ('Ebi Kaji 55', 55, None, 'slow sinking', 'egi', 'squid jig (shrimp)'), ('Elochibi 70', 70, None, '', 'egi', 'squid jig (sutte, 1 hook row)'),
         ('Elochibi Soft 2H 80', 80, None, '', 'egi', 'soft squid jig (2 hook rows)'), ('Elochibi Fat Soft 2H 75', 75, None, '', 'egi', 'soft squid jig (2 hook rows)'),
         ('Squid Minnow 125', 125, 13, 'floating', 'trsq', 'trolling squid minnow · depth 0,6–1 m at 2–3 knots'),
         ('Squid Minnow 160', 160, 29, 'floating', 'trsq', 'trolling squid minnow · depth 0,6–1 m at 2–3 knots')]


def g(x):
    return ('%g' % x).replace('.', ',')


def main(dst):
    rows = []
    def add(t, name, d):
        rows.append([t, BR, name, dict([('model', BR + ' ' + name)] + list(d.items()))])
    for n, m, w, cw in RODS:
        o = {'spec': '%s m · %d g · PE 0,4–1 · squid' % (g(m), w), 'pe': [0.4, 1.0], 'tech': 'egi'}
        if cw: o['lw'] = [float(cw[0]), float(cw[1])]
        if n.startswith('Tataki'): o['spec'] += ' · max 120 g'
        add('rod', n, o)
    for n, sz, w, s, t in EGI:
        add('lure', n, {'spec': 'squid jig (egi) · #%s · sink %s s/m · %s' % (g(sz), g(s), t), 'kind': 'egi', 'w': [float(w)]})
    for n, mm, w, t, k, sp in OTHER:
        o = {'spec': ' · '.join([sp, '%d mm' % mm] + ([t] if t else [])), 'kind': k}
        if w: o['w'] = [float(w)]
        add('lure', n, o)
    add('acc', 'Egi Snaps', {'spec': 'snap', 'kind': 'snap'})
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows))


if __name__ == '__main__':
    main(sys.argv[1])
