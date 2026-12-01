#!/usr/bin/env python3
"""Misaki (ArtFishing S.L., Ισπανία· τεχνητά και καλάμια για καλαμάρι) → tools/tackle-data/misaki.json

Πηγές, και οι δύο του κατασκευαστή:
- κατάλογος Misaki 2027 (PDF, σελ. 428–437, από τον Dinos 30/11/2026): κωδικοί, μέγεθος, μήκος, βάρος, βύθιση
- misaki-fishing.com (30/11/2026): μόνο ό,τι δεν έχει ο κατάλογος (Egi +Cast, βάθος συρτής του Squid Minnow)
Όπου διαφέρουν, μετρά ο κατάλογος 2027 (νεότερος). Ρυθμός βύθισης «4,5 sec./mt.» → 4,5 s/m.
Χρήση: python3 misaki.py ../misaki.json
"""
import json, sys

BR = 'Misaki'
# καλάμια (κατάλογος): (όνομα, κωδικός, m, g, βάρος ρίψης ή None, egi, έξτρα)
RODS = [('Egi', 'CMEGI26', 2.60, 111.6, None, '2.5–3.5', ''), ('Tip Run', 'CMTR19', 1.95, 84.8, (35, 60), '1.8–3.5', ''),
        ('Tataki', 'CMTK20', 2.00, 120.1, None, '1.8–3.5', 'max 120 g'), ('Craken', 'CMCR23', 2.30, 174, (100, 200), '1.8–3.5', ''),
        ('Craken', 'CMCR27', 2.70, 198, (100, 200), '1.8–3.5', ''), ('Craken Casting', 'CMCC23', 2.30, 166, (100, 200), '1.8–3.5', 'casting'),
        ('Craken Casting', 'CMCC27', 2.70, 202, (100, 200), '1.8–3.5', 'casting')]
# egi (κατάλογος, εκτός +Cast από το site): (όνομα, μέγεθος, mm ή None, g, s/m, έξτρα)
EGI = [('Egi Tune Shallow #3.5', 3.5, 105, 17.5, 4.5, 'shallow'), ('Egi Tune #2.5', 2.5, 67, 11.2, 2.9, ''), ('Egi Tune #3.0', 3.0, 90, 16.9, 2.7, ''),
       ('Egi Tune Kaname #3.0', 3.0, 90, 16.9, 2.7, ''), ('Egi Tune Kaname #3.5', 3.5, 105, 20.5, 4.0, ''),
       ('Egi +Cast Deep #3.5', 3.5, None, 19, 3.9, 'deep'), ('Egi +Cast Slow Flat #3.5', 3.5, None, 17, 5.0, 'slow flat'),
       ('Ebi Kaji #2.5', 2.5, 75, 9.2, None, 'floating · shrimp'), ('Ebi Kaji #1.8', 1.8, 55, 6.5, None, 'slow sinking · shrimp'),
       ('Ebi Madani #1.8', 1.8, 55, 6.2, None, 'shrimp')]
# άλλα (κατάλογος): (όνομα, mm, g ή None, kind, spec)
OTHER = [('Elochibi 70', 70, None, 'egi', 'squid jig (sutte) · 1 hook row'), ('Elochibi Soft 80', 80, None, 'egi', 'soft squid jig · 1 hook row'),
         ('Elochibi Soft 2H 80', 80, None, 'egi', 'soft squid jig · 2 hook rows'), ('Elochibi Fat Soft 2H 75', 75, None, 'egi', 'soft squid jig · 2 hook rows'),
         ('Elochibi 4Eyes Soft 2H 75', 75, None, 'egi', 'soft squid jig · 2 hook rows'),
         ('Squid Minnow 125', 125, 13, 'trsq', 'trolling squid minnow · floating · depth 0,6–1 m at 2–3 knots'),
         ('Squid Minnow 160', 160, 29, 'trsq', 'trolling squid minnow · floating · depth 0,6–1 m at 2–3 knots')]
# γραμμές χρωμάτων (κατάλογος 2027, σελ. 430–434): (όνομα, κωδικός, μέγεθος, mm, g, s/m, χρώματα, έξτρα)
VAR = [('Egi Tune Shallow Jisshoku #3.5', 'MIES35JI', 3.5, 105, 17.5, 4.5, 'MO, RBS, SD', 'shallow'),
       ('Egi Tune Shallow Seitaiika #3.5', 'MIES35S', 3.5, 105, 17.5, 4.5, 'G, R, P', 'shallow'),
       ('Egi Tune Shallow Sunao Iwashi #3.5', 'MIES35SI', 3.5, 105, 17.5, 4.5, 'IG, IO, IP, IY', 'shallow'),
       ('Egi Tune Shallow Sunao #3.5', 'MIES35SR', 3.5, 105, 17.5, 4.5, 'RB, RG, RO, RP', 'shallow'),
       ('Egi Tune Jisshoku #3.0', 'MIET30J', 3.0, 90, 16.9, 2.7, 'NS, SD', ''),
       ('Egi Tune Sunao #2.5', 'MIET25S', 2.5, 67, 11.2, 2.9, 'IG, IO, IP, IY, RB, RG, RO, RP', ''),
       ('Egi Tune Sunao #3.0', 'MIET30S', 3.0, 90, 16.9, 2.7, 'IG, IO, IP, IY, RB, RG, RO, RP', ''),
       ('Ebi Kaji Red Head / Stripe Tiger #1.8', 'MIEKS18', 1.8, 55, 6.5, None, 'RHB, RHG, RHO, RHP, RHR, STG, STO, STP, STY', 'slow sinking · shrimp'),
       ('Ebi Kaji Kaname #2.5', 'MIEK90', 2.5, 75, 9.2, None, 'A, BG, BS, GG, OG, OSA, PG, PKS, PST, RS', 'floating · shrimp'),
       ('Ebi Kaji Kaname #1.8', 'MIEKK18', 1.8, 55, 6.5, None, 'A, BG, GG, OG, OSA, PG, PKS, WS', 'slow sinking · shrimp'),
       ('Ebi Kaji Sunao #2.5', 'MIEK90', 2.5, 75, 9.2, None, 'NS', 'floating · shrimp'),
       ('Ebi Kaji Jisshoku #1.8', 'MIEKJ18SD', 1.8, 55, 6.5, None, 'SD', 'slow sinking · shrimp')]
# χρώματα στις σειρές που υπήρχαν ήδη (κατάλογος 2027)
COLS = {'Egi Tune Kaname #3.0': 'MIET30K · colours GG, OG, OSA, PG, PKS, RW, WS', 'Egi Tune Kaname #3.5': 'MIET35 · colours BS, GG, GS, NS, OG, OSA, OSH, PG, PKS, PST, WS',
        'Ebi Madani #1.8': 'MIEM75 · colours A, BG, BS, GG, NS, OG, OSA, PG, PKS, PST',
        'Squid Minnow 125': 'MISM12 · colours GS, GH, LC, MA, MO, PS, SD, TC, YS, RT', 'Squid Minnow 160': 'MISM16 · colours GS, GH, LC, MA, MO, PS, SD, TC, YS, RT',
        'Elochibi 70': 'MI4 · colours 10, 11, 12, 16, 17, 18, 20', 'Elochibi Soft 80': 'MI3 · colours 12, 17', 'Elochibi Soft 2H 80': 'MI2 · colours 09, 12, 16, 17, 18, 20, 22, 24',
        'Elochibi Fat Soft 2H 75': 'MI7 · colours 16, 18, SG, SP, SR', 'Elochibi 4Eyes Soft 2H 75': 'MI6 · colours 16, 18, SG, SP, SR'}
# αξεσουάρ (κατάλογος 2027, σελ. 437)
ACC = [('MIEST', 'Egi Stocker', 'egi storage bag · 25,5 × 20 cm · 2 pockets', 'other'),
       ('MIAG/KR', 'Egi Attractor Gel Krill', 'attractor gel · krill', 'other'),
       ('MIUV', 'UV Charging Box', 'UV charger for luminous jigs · 16 UV LED 400 nm · 3 W · 12,5 × 9,5 × 6,5 cm · USB-C · 1800 mAh · IPX4', 'other')]
# rigs tataki (κατάλογος): (κωδικός, κύρια διάμετρος mm, μήκος m)
RIGS = [('MI011', 0.28, 2), ('MI012', 0.28, 2), ('MI013', 0.28, 2), ('MI014', 0.28, 2), ('MI015', 0.35, 6.5)]


def g(x):
    return ('%g' % x).replace('.', ',')


def main(dst):
    rows = []
    def add(t, name, d):
        rows.append([t, BR, name, dict([('model', BR + ' ' + name)] + list(d.items()))])
    for n, code, m, w, cw, egi, ex in RODS:
        sp = ['%s m' % g(m), '%s g' % g(w), 'egi ' + egi, 'PE 0,4–1'] + ([ex] if ex else [])
        o = {'spec': ' · '.join(sp), 'pe': [0.4, 1.0], 'tech': 'egi'}
        if cw: o['lw'] = [float(cw[0]), float(cw[1])]
        add('rod', '%s %s' % (n, code), o)
    for n, sz, mm, w, s, ex in EGI:
        sp = ['squid jig (egi)', '#' + g(sz)] + (['%d mm' % mm] if mm else []) + (['sink %s s/m' % g(s)] if s else []) + ([ex] if ex else [])
        if n in COLS: sp.append('ref. ' + COLS[n])
        add('lure', n, {'spec': ' · '.join(sp), 'kind': 'egi', 'w': [float(w)]})
    for n, mm, w, k, sp in OTHER:
        head, _, tail = sp.partition(' · ')
        o = {'spec': ' · '.join([head, '%d mm' % mm] + ([tail] if tail else []) + (['ref. ' + COLS[n]] if n in COLS else [])), 'kind': k}
        if w: o['w'] = [float(w)]
        add('lure', n, o)
    for code, dia, L in RIGS:
        add('acc', 'Tataki Rig ' + code, {'spec': 'rig · main line %s mm · %s m' % (g(dia), g(L)), 'kind': 'rig'})
    # 1.14.115 (Dinos 1/12: «δεν μπήκαν όλα»): οι γραμμές χρωμάτων του καταλόγου 2027 (σελ. 430–434) ως χωριστά μοντέλα, με κωδικό και χρώματα,
    # χρώματα και στις υπάρχουσες σειρές, και τα αξεσουάρ της σελ. 437. Μόνο κείμενο του καταλόγου, όχι φωτογραφίες (δεν υπάρχει άδεια ArtFishing).
    for n, code, sz, mm, w, s, cols, ex in VAR:
        sp = ['squid jig (egi)', '#' + g(sz), '%s mm' % g(mm)] + (['sink %s s/m' % g(s)] if s else []) + ([ex] if ex else []) + ['ref. ' + code, 'colours ' + cols]
        add('lure', n, {'spec': ' · '.join(sp), 'kind': 'egi', 'w': [float(w)]})
    for code, n, sp, k in ACC:
        add('acc', n, {'spec': sp + ' · ref. ' + code, 'kind': k})
    add('acc', 'Egi Snaps A', {'spec': 'snap · A', 'kind': 'snap'})
    add('acc', 'Egi Snaps B', {'spec': 'snap · B', 'kind': 'snap'})
    with open(dst, 'w', encoding='utf-8') as fo:
        fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows))


if __name__ == '__main__':
    main(sys.argv[1])
