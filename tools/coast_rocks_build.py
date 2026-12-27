#!/usr/bin/env python3
"""m-coast-rocks (brief 26/12/2026, Dinos 26/12 00:15 «Ναι»): τα μικρά βραχάκια που λείπουν από το `land` των cx_* (σχεδόν όλα κάτω από ~200 m²).
Το coastline_build.py πετά από το `land` ό,τι είναι κάτω από ~200 m² (2e-8 μοίρες²). Εδώ γράφονται χωριστά, στο πεδίο `rocks` κάθε πλακιδίου.
Πηγή: coast_cy.geojson / coast_gr.geojson (OpenStreetMap land polygons, © OpenStreetMap contributors, ODbL 1.0), που κρατούν όσα
έχουν πάνω από ~10 m² ΜΕΤΑ την απλοποίηση. ΔΕΝ είναι πλήρη: κάποια χάνονται στην απλοποίηση, τα ελληνικά βγαίνουν συχνά πιο μικρά από το πραγματικό,
και έξω από τα κουτιά των geojson (REGIONS στο coastline_build.py) δεν υπάρχουν. Θέση: ως ~5 m στην Κύπρο, συνήθως 10–20 m στην Ελλάδα, μπορεί και πάνω από 30 m, συν το λάθος του OSM.
ΔΕΝ αλλάζει κανένα άλλο πεδίο (κύμα, βάθη, `land`, διαδρομή). Το διαβάζει μόνο το v4/landpt.js.
    python3 tools/coast_rocks_build.py [ρίζα]          γράφει
    python3 tools/coast_rocks_build.py [ρίζα] --check  βγαίνει 1 αν τα cx_* δεν ταιριάζουν με τα geojson
Μορφή: [[x,y,dx,dy,…],…] σε 1e-5 μοίρες, όπως το `land`, χωρίς το διπλό τελευταίο σημείο. Το καλεί και το coastline_build.py μετά από κάθε νέα ακτή."""
import glob, json, math, os, re, sys

MAXM = 400  # ως τόσα μέτρα είναι «βράχος / νησάκι», ίδιο όριο με το landpt.js


def undelta(fl):
    x = y = 0; o = []
    for i in range(0, len(fl), 2):
        x += fl[i]; y += fl[i + 1]; o.append((x, y))
    return o


def inside(rings, x, y):
    """ζυγό-μονό, όπως το landpt.js. rings = [(bbox, σημεία)]"""
    c = False
    for b, p in rings:
        if x < b[0] or x > b[2] or y < b[1] or y > b[3]: continue
        j = len(p) - 1
        for i in range(len(p)):
            (xi, yi), (xj, yj) = p[i], p[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
            j = i
    return c


def bbox(p): return (min(q[0] for q in p), min(q[1] for q in p), max(q[0] for q in p), max(q[1] for q in p))


def overlap(rings, p, b, n=12):
    """(ποσοστό του πολυγώνου που είναι ήδη στο land, εμβαδόν m²) με δείγμα n×n· λεπτό πολύγωνο χωρίς δείγμα = οι κορυφές του"""
    q = [(b[0] + (b[2] - b[0]) * (i + .5) / n, b[1] + (b[3] - b[1]) * (j + .5) / n) for i in range(n) for j in range(n)]
    q = [c for c in q if inside([(b, p)], *c)] or p
    a = abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
    return sum(inside(rings, *c) for c in q) / len(q), a * 1.1132 ** 2 * math.cos(math.radians(b[1] / 1e5))


def build(root):
    tiles = {}
    for f in sorted(glob.glob(os.path.join(root, 'cx_N*E*.json'))):
        m = re.search(r'cx_N(\d+)E(\d+)\.json$', f); src = open(f, encoding='utf-8').read(); d = json.loads(src)
        R = [undelta(r) for r in d.get('land') or []]
        tiles[int(m[1]), int(m[2])] = {'f': f, 'src': src, 'd': d, 'r': [(bbox(p), p) for p in R if len(p) > 2], 'o': []}
    n = 0
    for fn in ('coast_cy.geojson', 'coast_gr.geojson'):
        for ft in json.load(open(os.path.join(root, fn), encoding='utf-8'))['features']:
            g = ft['geometry']
            for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
                p = [(round(x * 1e5), round(y * 1e5)) for x, y in poly[0]]
                p = [q for i, q in enumerate(p) if i == 0 or q != p[i - 1]]
                if len(p) > 1 and p[0] == p[-1]: p.pop()
                if len(p) < 3: continue
                b = bbox(p); my = 1.1132
                if max((b[2] - b[0]) * my * math.cos(math.radians(b[1] / 1e5)), (b[3] - b[1]) * my) >= MAXM: continue
                t = tiles.get((b[1] // 100000, b[0] // 100000))
                part, m2 = overlap(t['r'], p, b) if t else (0, 0)
                if part >= .5 or (part > 0 and m2 > 300): continue  # υπάρχει ήδη στο `land` (ίδιο νησάκι, άλλη απλοποίηση)
                fl = [p[0][0], p[0][1]]
                for i in range(1, len(p)): fl += [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]
                hit = 0  # βράχος πάνω σε όριο 1°: γράφεται ολόκληρος και στα δύο πλακίδια
                for la in range(b[1] // 100000, b[3] // 100000 + 1):
                    for lo in range(b[0] // 100000, b[2] // 100000 + 1):
                        if (la, lo) in tiles: tiles[la, lo]['o'].append(fl); hit = 1
                n += hit
    out = {}
    for t in tiles.values():
        d = {k: v for k, v in t['d'].items() if k != 'rocks'}; d['rocks'] = sorted(t['o'])
        out[t['f']] = (t['src'], json.dumps(d, separators=(',', ':')))
    return n, out


def main(root, check=False):
    n, out = build(root); bad = [f for f, (a, b) in out.items() if a != b]
    if check:
        print(f'{n} βραχάκια, ' + ('ok' if not bad else f'{len(bad)} πλακίδια δεν ταιριάζουν: τρέξε python3 tools/coast_rocks_build.py')); return 1 if bad else 0
    for f in bad:
        with open(f, 'w', encoding='utf-8') as fh: fh.write(out[f][1])
    print(f'rocks: {n} βραχάκια, {len(bad)} πλακίδια άλλαξαν'); return 0


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    sys.exit(main(a[0] if a else '.', '--check' in sys.argv))
