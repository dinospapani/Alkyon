#!/usr/bin/env python3
"""Exelixsea (exelixsea.gr, κατάστημα) · ό,τι δεν έχει ήδη το exelixsea.json → tools/tackle-data/exelixsea-all.json

Πηγή: το ίδιο tk-exelixsea.json (29/11). Το exelixsea.py κράτησε μόνο ζόκες, κοντοφύλακες, χταποδιέρες κ.λπ.
Εδώ μπαίνουν τα υπόλοιπα: καλάμια ανά μοντέλο, μηχανισμοί ανά μέγεθος, τεχνητά, αγκίστρια, πετονιές
και αξεσουάρ (στριφτάρια, παραμάνες, κρίκοι, χάντρες, βαρίδια, rigs), με τους ίδιους κανόνες με το gouras.py:
βάρος/μήκος μόνο από τα χαρακτηριστικά του καταστήματος, τον τίτλο ή τα «Τεχνικά χαρακτηριστικά».
Χρήση: python3 exelixsea_all.py tk-exelixsea.json ../exelixsea-all.json <φάκελος tools/tackle-data>
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exelixsea as EX  # noqa: E402
import gouras as G  # noqa: E402

ATTR = {'Vendors': 'Κατασκευαστής', 'ΒΑΡΟΣ': 'Βάρος Τεχνητού', 'Βάρος Πλάνων': 'Βάρος Τεχνητού', 'MΗΚΟΣ': 'Μήκος Τεχνητού', 'ΜΗΚΟΣ': 'Μήκος Τεχνητού',
        'ΜΕΓΕΘΟΣ': 'Μέγεθος', 'Νούμερο Αγκιστριού': 'Μέγεθος', 'ΜΕΓΕΘΟΣ ΑΓΚΙΣΤΡΙΟΥ': 'Μέγεθος', 'ΜΟΝΤΕΛΟ': 'Μοντέλο', 'ΔΙΑΜΕΤΡΟΣ': 'Διάμετρος', 'PE': 'P.E.'}


def covered(x):
    """τα προϊόντα που ήδη βγάζει το exelixsea.py"""
    brand = (x['brands'] or [''])[0]
    if brand in EX.SKIP: return True
    k = EX.kind_of(x)
    if not k: return False
    target = k in ('octo', 'head', 'skirt', 'feather', 'trsq', 'acc:sinker') or any(c in x['cats'] for c in ('Θραψαλιέρες', 'Καλαμαριέρες Γουρουνάκια'))
    return bool(target or brand in EX.OURS)


def main(src, dst, ddir):
    data = json.load(open(src, encoding='utf-8'))
    out = []
    for x in data:
        if covered(x):
            continue
        a = {}
        for k, v in x['attrs']:
            k2 = ATTR.get(G.clean(k), G.clean(k))
            a.setdefault(k2, []).extend(G.clean(t) for t in v)
        if x.get('brands') and 'Κατασκευαστής' not in a:
            a['Κατασκευαστής'] = [x['brands'][0]]
        # το κατάστημα γράφει «MΗΚΟΣ- ACTION» για καλάμια: δεν είναι μήκος τεχνητού
        out.append({'id': x['id'], 'n': G.clean(x['name']), 'cats': [G.clean(c).replace('&amp;', '&') for c in x['cats']], 'attrs': a, 'd': x.get('d') or '', 'sd': x.get('sd') or ''})
    G.PAIRS = {}  # τα ζεύγη του gouras.py αφορούν id του Gouras
    G.convert(out, ddir, extra_known=('Primus', 'Exelixsea', 'Oceanic Team', 'UNO', 'Zoga Eye'))
    G.write(dst)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
