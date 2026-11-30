#!/usr/bin/env python3
"""Major Craft τεχνητά από το κατάστημα hook-up.eu → tools/tackle-data/majorcraft-lures.json

Το majorcraft.co.jp έχει τα τεχνητά μόνο με ιαπωνικά ονόματα. Το hook-up.eu (Γαλλία) τα πουλά με τα λατινικά
ονόματα της Major Craft και γράφει βάρος/μήκος/βύθιση στον τίτλο ή στις επιλογές (π.χ. «40g - 08»).
Τα στοιχεία παρακάτω είναι αυτά που έδωσε ο browser στις 30/11/2026 (μόνο τα μεγέθη, όχι χρώματα/τιμές).
Σειρές χωρίς βάρος ή μήκος στη σελίδα (Jigpara Slow, First Jig, Big Eye Metal κ.ά.) δεν μπαίνουν.
Χρήση: python3 hookup_majorcraft.py ../majorcraft-lures.json
"""
import json, sys

BR = 'Major Craft'
KN = {'head': 'jig head', 'jig': 'metal jig', 'slow': 'slow pitch jig', 'micro': 'casting / micro jig', 'vib': 'vibration / blade',
      'spin': 'spinner / spinnerbait', 'soft': 'soft plastic', 'pencil': 'stickbait / pencil', 'jerk': 'jerkbait', 'popper': 'popper',
      'minnow': 'minnow', 'egi': 'squid jig (egi)', 'octo': 'octopus jig'}
# (σειρά, είδος, [βάρη g], [μήκη mm], βύθιση)
W = [
    ('Jigpara Head Dart', 'head', [2, 2.5, 3]), ('Jigpara Head Bunta', 'head', [5, 7, 10, 15, 20, 30, 40]),
    ('Jigpara Bun Head Type', 'head', [3.5, 5, 7, 10, 14, 20, 30, 40]), ('Hama-Oh Head', 'head', [21, 28]),
    ('Fish Face Jig Head', 'head', [3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60]), ('Tuna Head', 'head', [40, 55, 70]),
    ('Gekisasu Head Swim', 'head', [0.6, 0.8, 1, 1.25, 1.5, 1.75, 2, 2.5, 3]), ('Gekisasu Head Dart', 'head', [0.6, 0.8, 1, 1.25, 1.5, 1.75, 2, 2.5, 3]),
    ('Jigpara', 'jig', [20, 30, 40, 50, 60]), ('Jigpara Short Type', 'jig', [120, 150, 180]), ('Jigpara Surf', 'jig', [28, 35]),
    ('Jigpara TG', 'jig', [24, 32, 40, 50, 60]), ('Jigpara Vertical Short', 'jig', [80, 100, 120, 150, 180]),
    ('Jigpara Vertical Long', 'jig', [100, 120, 150, 200]), ('Jigpara Vertical OVER200', 'jig', [200, 250, 300]),
    ('Jigpara TJD Standard', 'jig', [80, 100, 120, 150, 180]), ('Maki Jet Jig', 'jig', [30, 40, 60]),
    ('Jigpara TJD Slowfall', 'slow', [80, 100, 120, 150, 180]), ('Jigpara Vertical Long Slow', 'slow', [300, 400]), ('Maki Slow Jig', 'slow', [20, 30, 40, 60]),
    ('Jigpara Micro Jig', 'micro', [7, 10, 15]), ('Maki Micro', 'micro', [10, 15]),
    ('Jigpara Blade', 'vib', [7, 14]), ('Jigpara Spin', 'spin', [7, 18, 30]),
]
# (σειρά, είδος, mm, g, βύθιση)
ONE = [
    ('Ceana Lipless 65', 'vib', 65, 10, 'sinking'), ('Ceana Lipless 65', 'vib', 65, 14, 'sinking'), ('Ceana Lipless 75', 'vib', 75, 21, 'sinking'),
    ('Ceana Pencil 90', 'pencil', 90, 13, 'floating'), ('Ceana Pencil 110', 'pencil', 110, 23, 'floating'),
    ('Ceana Jerk Shallow 90', 'jerk', 90, 10, 'suspending'), ('Ceana Jerk Shallow 110', 'jerk', 110, 16, 'suspending'),
    ('Ceana Jerk Middle 90', 'jerk', 90, 11, 'suspending'), ('Ceana Jerk Middle 110', 'jerk', 110, 17, 'suspending'),
    ('Ceana Popper 60', 'popper', 60, 9, ''), ('Ceana Popper 70', 'popper', 70, 12, ''),
    ('Eden 45 SS', 'minnow', 45, 3, 'slow sinking'), ('Eden 45 S', 'minnow', 45, 3.7, 'sinking'), ('Eden 50 S', 'minnow', 50, 4.5, 'sinking'),
    ('Eden 50 HW', 'minnow', 50, 5.5, 'heavy sinking'), ('Eden 60 S', 'minnow', 60, 5.7, 'sinking'), ('Eden 60 HW', 'minnow', 60, 5.7, 'heavy sinking'),
    ('Big Eye Egi Sutte', 'egi', 46, 6, 'sinking'), ('Live Squid', 'soft', 101, 9, ''), ('Puri Puri Taco Ebi', 'octo', 95, 40, ''),
]
# (σειρά, είδος, [mm])
LEN = [('Hama-Oh Shad', 'soft', [89, 101]), ('Eely Shad', 'soft', [75, 95, 115, 130, 145, 160]),
       ('Stabi Shad', 'soft', [89, 101, 126, 152, 178]), ('Stabi Shad Slim', 'soft', [89, 101, 126, 152, 178]),
       ('Egizo Bait Feather Onpa', 'egi', [90, 120])]
EGI = [('Egizo', [2.5, 3.0, 3.5]), ('Egizo Bait Feather Non Rattle', [1.6, 1.8, 2.0, 2.5, 3.0, 3.5])]


def g(x):
    return ('%g' % x).replace('.', ',')


def main(dst):
    rows = []
    def add(name, spec, kind, w=None):
        d = {'model': BR + ' ' + name, 'spec': spec, 'kind': kind}
        if w is not None: d['w'] = [float(w)]
        rows.append(['lure', BR, name, d])
    for ser, k, ws in W:
        for w in ws:
            add('%s %s g' % (ser, g(w)), KN[k], k, w)
    for ser, k, mm, w, sk in ONE:
        add('%s %s g' % (ser, g(w)), ' · '.join([KN[k], '%d mm' % mm] + ([sk] if sk else [])), k, w)
    for ser, k, mms in LEN:
        for mm in mms:
            add('%s %d mm' % (ser, mm), '%s · %d mm' % (KN[k], mm), k)
    for ser, szs in EGI:
        for s in szs:
            add('%s #%s' % (ser, g(s)), 'squid jig (egi) · #%s' % g(s), 'egi')
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows))


if __name__ == '__main__':
    main(sys.argv[1])
