#!/usr/bin/env python3
"""Ocean Born (A Band of Anglers) από το κατάστημα hook-up.eu → tools/tackle-data/ocean-born.json

Το abandofanglers.com δεν λειτουργεί πια (ανακατεύθυνση σε κλειστό κατάστημα). Τα στοιχεία είναι οι πίνακες
μοντέλων του hook-up.eu (μήκος mm, βάρος g, τύπος), όπως τους έδωσε ο browser στις 30/11/2026.
Τα Swimming/Bouncing Bucktail δεν έχουν βάρη στη σελίδα και δεν μπαίνουν.
Χρήση: python3 hookup_oceanborn.py ../ocean-born.json
"""
import json, sys

BR = 'Ocean Born'
# (σειρά, μοντέλο, mm, g, τύπος) από τους πίνακες του hook-up.eu
DATA = [
    ('Flying Popper 140', 'FL', 140, 56, 'floating'), ('Flying Popper 140', 'SK', 140, 80, 'sinking'), ('Flying Popper 140', 'SLD', 140, 112, 'sinking'),
    ('Flying Pencil 160', 'FL', 160, 68, 'floating'), ('Flying Pencil 160', 'SK', 160, 90, 'sinking'), ('Flying Pencil 160', 'SLD', 160, 126, 'sinking'),
    ('Flying Popper 100', 'FL', 100, 21, 'floating'), ('Flying Pencil 110', 'SP', 110, 46, 'sinking'),
]
KIND = {'Popper': ('popper', 'popper'), 'Pencil': ('pencil', 'stickbait / pencil')}


def main(dst):
    rows = []
    for ser, mdl, mm, w, typ in DATA:
        k, s = KIND['Popper' if 'Popper' in ser else 'Pencil']
        name = '%s %s' % (ser, mdl)
        extra = ' · super long distance' if mdl == 'SLD' else ''
        rows.append(['lure', BR, name, {'model': BR + ' ' + name, 'spec': '%s · %d mm · %s%s' % (s, mm, typ, extra), 'kind': k, 'w': [float(w)]}])
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows))


if __name__ == '__main__':
    main(sys.argv[1])
