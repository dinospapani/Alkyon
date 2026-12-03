"""route-safe (3/12/2026): ακτογραμμή σε πλακίδια 1°×1° για τη διαδρομή «Πήγαινε εκεί» (route.js).
Από τα coast_cy.geojson / coast_gr.geojson (OpenStreetMap land polygons, © OpenStreetMap contributors, ODbL 1.0, φτιάχνονται από το
coastline-sync). Γράφει coast/c_<lat>_<lon>.json = {"l": [[lat,lon,lat,lon,…],…]} (γραμμές, όχι πολύγωνα: η διαδρομή χρειάζεται μόνο τα όρια)
και coast/index.json. Τρέχει: python3 tools/coast_tiles_build.py ."""
import json, math, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
out = os.path.join(root, 'coast'); os.makedirs(out, exist_ok=True)
tiles = {}
def key(la, lo): return (math.floor(la), math.floor(lo))
for fn in ('coast_cy.geojson', 'coast_gr.geojson'):
    p = os.path.join(root, fn)
    if not os.path.exists(p): continue
    for f in json.load(open(p))['features']:
        g = f['geometry']; polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in polys:
            for ring in poly:
                runs = {}
                for i in range(1, len(ring)):
                    (lo0, la0), (lo1, la1) = ring[i - 1], ring[i]
                    for k in {key(la0, lo0), key(la1, lo1)}:
                        r = runs.setdefault(k, [])
                        if r and r[-1][-1] == (la0, lo0): r[-1].append((la1, lo1))
                        else: r.append([(la0, lo0), (la1, lo1)])
                for k, rs in runs.items():
                    T = tiles.setdefault(k, [])
                    for r in rs: T.append([round(v, 5) for pt in r for v in pt])
idx = []
for (la, lo), L in sorted(tiles.items()):
    n = 'c_%d_%d' % (la, lo); idx.append(n)
    json.dump({'l': L}, open(os.path.join(out, n + '.json'), 'w'), separators=(',', ':'))
json.dump({'tiles': idx, 'src': 'OpenStreetMap land polygons (© OpenStreetMap contributors, ODbL 1.0)', 'built_from': ['coast_cy.geojson', 'coast_gr.geojson']}, open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':'))
print(len(idx), 'tiles')
