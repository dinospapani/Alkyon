#!/usr/bin/env python3
"""Alkyon · hab/cy.png από τον «Habitat map of the coastal waters of Cyprus» (CY005001), Τμήμα Αλιείας και Θαλασσίων Ερευνών (ΤΑΘΕ), CC BY 4.0.
   python3 tools/hab_cy.py EMODnetSBHsurvey_CY005001.zip      (θέλει pyproj, numpy, pillow)
   Η πηγή έχει κελιά 100 × 100 m σε πλέγμα UTM 36N, με ως 3 οικοτόπους ανά κελί και ποσοστό. Εδώ μένει το ΙΔΙΟ πλέγμα, χωρίς αλλαγή προβολής:
   R = % ποσειδωνία (1120), G = % κυμοδόκεα (1110), B = % ύφαλος (1170) · 101 = υπάρχει, άγνωστο ποσοστό · R+128 = όλο το κελί χαρτογραφήθηκε και δεν έχει κανέναν
   από τους τρεις (η πηγή το γράφει «Na», χωρίς όνομα βυθού: ΔΕΝ το λέμε άμμο) · G+128 = ένα μέρος του κελιού δεν χαρτογραφήθηκε («data inconclusive») ·
   255,255,255 = έξω από τον χάρτη."""
import sys, os, json, struct, zipfile, hashlib
import numpy as np
from PIL import Image
from pyproj import Transformer
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X0, X1, Y0, Y1 = 4295, 6024, 38198, 38960
IX = {'1120': 0, '1110': 1, '1170': 2}

def pct(q):
    if q in ('Unknown', ''): return 101
    if q.startswith('<'): return 1
    return min(100, max(1, round(float(q) * 100)))

def main(src):
    z = zipfile.ZipFile(src); shp = z.read('CY005001.shp'); f = z.open('CY005001.dbf')
    h = f.read(32); n, hl, rl = struct.unpack('<IHH', h[4:12]); fd = f.read(hl - 32); off, p, q = {}, 1, 0
    while fd[q] != 13:
        nm = fd[q:q + 11].split(b'\0')[0].decode(); off[nm] = (p, fd[q + 16]); p += fd[q + 16]; q += 32
    rec, xs, ys, P = [], [], [], 100
    for _ in range(n):
        r = f.read(rl); g = lambda k: r[off[k][0]:off[k][0] + off[k][1]].decode().strip()
        x0, y0, x1, y1 = struct.unpack('<4d', shp[P + 12:P + 44]); P += 8 + struct.unpack('>i', shp[P + 4:P + 8])[0] * 2
        xs.append((x0 + x1) / 2); ys.append((y0 + y1) / 2); rec.append((g('HAB_TYPE'), g('COMP'), g('COMP_TYPE')))
    E, N = Transformer.from_crs(4326, 32636, always_xy=True).transform(xs, ys); E, N = np.array(E), np.array(N)
    assert np.abs(E % 100 - 50).max() < 1 and np.abs(N % 100 - 50).max() < 1, 'το πλέγμα δεν είναι UTM 36N / 100 m'
    A = np.full((Y1 - Y0 + 1, X1 - X0 + 1, 3), 255, np.uint8); seen = set()
    for e, m, (hab, comp, typ) in zip(E, N, rec):
        x, y = int(e // 100) - X0, Y1 - int(m // 100); assert 0 <= x < A.shape[1] and 0 <= y < A.shape[0]
        if (x, y) not in seen: seen.add((x, y)); A[y, x] = 0
        c = A[y, x]
        if hab in IX: k = IX[hab]; fl = int(c[k]) & 128; c[k] = max(int(c[k]) & 127, pct(comp)) | fl
        elif hab == 'Na': c[0 if typ == 'single habitat' else 1] |= 128
        else: raise SystemExit('άγνωστος τύπος ' + hab)
    os.makedirs(os.path.join(HERE, 'hab'), exist_ok=True); out = os.path.join(HERE, 'hab', 'cy.png'); Image.fromarray(A).save(out, optimize=True)
    json.dump({'title': 'Habitat map of the coastal waters of Cyprus in the Eastern Mediterranean Sea (CY005001)', 'owner': 'Department of Fisheries and Marine Research (DFMR), Cyprus',
               'via': 'EMODnet Seabed Habitats', 'record': 'https://gis.ices.dk/geonetwork/srv/api/records/decd1149-b37e-41b5-a379-b068d9782920', 'licence': 'CC BY 4.0', 'licenceUrl': 'https://creativecommons.org/licenses/by/4.0/',
               'dataset': '2024-05-20', 'survey': '0-50 m: 09/2022 · 50-250 m: 04/2019, 10/2023', 'changes': 'Modified by Alkyon: habitat percentages per 100 m cell written to an image on the same UTM 36N grid; no positions or values interpolated.',
               'grid': {'crs': 'EPSG:32636', 'cell': 100, 'x0': X0 * 100, 'yTop': (Y1 + 1) * 100, 'w': X1 - X0 + 1, 'h': Y1 - Y0 + 1}, 'cells': len(seen),
               'sourceSha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'pngSha256': hashlib.sha256(open(out, 'rb').read()).hexdigest()}, open(os.path.join(HERE, 'hab', 'cy.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(len(seen), 'κελιά ·', os.path.getsize(out), 'bytes')

if __name__ == '__main__': main(sys.argv[1])
