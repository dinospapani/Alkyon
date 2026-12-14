#!/usr/bin/env python3
"""Alkyon · βήμα 2 του πλάνου claude/alkyon-depth-packs-plan-2026-12-13.md (Dinos 13/12 «Ναι»): πακέτα βάθους.
Πλακίδια 0.5° × 0.5° μόνο όπου υπάρχει ακτή. Ανά πλακίδιο:
  · cop: Copernicus Marine παράκτιο SDB (100 m, dataset «comp», μεταβλητή height) → PNG γκρι 8-bit
  · sdb: λίστα με τα κελιά του δικού μας SDB (sdb/<cc>/<id>.png, ~10 m) που πέφτουν μέσα, με το RMSE τους
Κωδικοποίηση PNG (ίδια με sdb/): τιμή = βάθος σε dm (1–254) · 255 = βαθύτερα από 25.4 m · 0 = χωρίς τιμή/στεριά.
Γραμμή 0 = βόρεια άκρη. Έξοδος: depthpacks/index.json, depthpacks/<region>/<tile>.png. Ποτέ στο main (κλαδί sdb-world).
Περιοχές: πρώτη λέξη μετά το «pack» στο RUN.md (π.χ. «pack gr cy» ή «pack med»)."""
import os, sys, json, glob, math, time
import numpy as np
from PIL import Image

PRODUCT = 'BATHYMETRY_GLO_PHY_COASTAL_L4_MY_016_001'
TILE = 0.5
REGIONS = {  # S, W, N, E — gr/cy πρώτα· med* = η υπόλοιπη Μεσόγειος (πλακίδια που υπάρχουν ήδη σε άλλη περιοχή παραλείπονται)
    'cy':   (34.5, 32.0, 36.0, 34.7),
    'gr':   (34.5, 19.0, 41.5, 30.0),
    'medw': (30.0, -6.0, 46.0, 10.0),
    'medc': (30.0, 10.0, 46.0, 20.0),
    'mede': (30.0, 20.0, 41.5, 36.5),
}
OUT = 'depthpacks'; LOG = []
def log(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); LOG.append(s)

def tid(s, w): return f"t{s:+06.1f}_{w:+06.1f}".replace('+', 'p').replace('-', 'm').replace('.', 'd')

def enc(depth):
    v = np.zeros(depth.shape, 'uint8'); ok = np.isfinite(depth) & (depth > 0.05)
    dm = np.rint(depth * 10); v[ok] = np.clip(dm[ok], 1, 254).astype('uint8'); v[ok & (depth > 25.4)] = 255
    return v

def sdb_cells():
    out = []
    for f in sorted(glob.glob('sdb/*/index.json')):
        cc = f.split('/')[1]
        for c in json.load(open(f)).get('cells', []):
            w, h = c['px']; out.append({'id': c['id'], 'path': f"sdb/{cc}/{c['id']}.png", 'rmse': c.get('rmse'),
                                        'n': c['n'], 'w': c['w'], 's': c['n'] - h * c['st'], 'e': c['w'] + w * c['st'], 'st': c['st'], 'px': c['px']})
    return out

def checks():
    """RMSE ανά ζώνη βάθους του Copernicus από τους ελέγχους με λέιζερ (Κύπρος, Ρόδος/Κρήτη)."""
    r = {}
    for nm, f in [('cy', 'tools/depthprobe/out/cy/report.json'), ('gr', 'tools/depthprobe/out/grcheck/report.json'), ('med', 'tools/depthprobe/out/medcheck/report.json')]:
        if os.path.exists(f):
            j = json.load(open(f)).get('_all', {})
            r[nm] = {'copernicus': j.get('copernicus'), 'sdb': j.get('sdb')}
    return r

def main():
    import copernicusmarine as cm
    words = open('tools/depthprobe/RUN.md').readline().split()[1:] or ['gr', 'cy']
    regs = ['medw', 'medc', 'mede'] if 'med' in words else [w for w in words if w in REGIONS]
    log('περιοχές:', regs)
    cat = cm.describe(product_id=PRODUCT); js = cat.model_dump() if hasattr(cat, 'model_dump') else cat
    dsets = [d.get('dataset_id') for p in js.get('products', []) for d in p.get('datasets', [])]
    did = next((d for d in dsets if 'comp' in d), dsets[0]); log('dataset:', did, 'όλα:', dsets)
    os.makedirs(OUT, exist_ok=True)
    old = json.load(open(f'{OUT}/index.json')) if os.path.exists(f'{OUT}/index.json') else {}
    tiles = {t['id']: t for t in old.get('tiles', []) if t.get('region') not in regs}
    SDB = sdb_cells(); log('κελιά SDB:', len(SDB)); t0 = time.time()
    for rg in regs:
        S, W, N, E = REGIONS[rg]; os.makedirs(f'{OUT}/{rg}', exist_ok=True)
        x = cm.open_dataset(dataset_id=did, minimum_longitude=W, maximum_longitude=E, minimum_latitude=S, maximum_latitude=N)
        v = 'height' if 'height' in x.data_vars else [k for k in x.data_vars if x[k].ndim >= 2][0]
        a = x[v]
        for dim in list(a.dims):
            if dim not in ('latitude', 'longitude', 'lat', 'lon'): a = a.isel({dim: 0})
        la_n = 'latitude' if 'latitude' in a.dims else 'lat'; lo_n = 'longitude' if 'longitude' in a.dims else 'lon'
        a = a.transpose(la_n, lo_n); log(rg, 'μεταβλητή', v, 'μέγεθος', dict(a.sizes))
        ys_all = a[la_n].values; xs_all = a[lo_n].values
        n_t = 0
        for s in np.arange(S, N, TILE):
            for w in np.arange(W, E, TILE):
                s = round(float(s), 1); w = round(float(w), 1)
                iy = np.where((ys_all >= s) & (ys_all < s + TILE))[0]; ix = np.where((xs_all >= w) & (xs_all < w + TILE))[0]
                if not len(iy) or not len(ix): continue
                h = a.isel({la_n: slice(iy.min(), iy.max() + 1), lo_n: slice(ix.min(), ix.max() + 1)}).values.astype('float32')
                ys = ys_all[iy.min():iy.max() + 1]; xs = xs_all[ix.min():ix.max() + 1]
                if ys[0] < ys[-1]: ys = ys[::-1]; h = h[::-1]
                d = np.where(h < 0, -h, np.nan); nv = int(np.isfinite(d).sum())
                sd = [c for c in SDB if c['s'] < s + TILE and c['n'] > s and c['w'] < w + TILE and c['e'] > w]
                if nv < 50 and not sd: continue
                if tid(s, w) in tiles and tiles[tid(s, w)]['region'] != rg: continue
                t = {'id': tid(s, w), 'region': rg, 's': s, 'w': w, 'n': round(s + TILE, 1), 'e': round(w + TILE, 1)}
                if nv >= 50:
                    dy = abs(float(ys[0] - ys[1])) if len(ys) > 1 else 1 / 1080; dx = abs(float(xs[1] - xs[0])) if len(xs) > 1 else dy
                    Image.fromarray(enc(d), 'L').save(f"{OUT}/{rg}/{t['id']}.png")
                    t['cop'] = {'file': f"{OUT}/{rg}/{t['id']}.png", 'n': round(float(ys[0]) + dy / 2, 7), 'w': round(float(xs[0]) - dx / 2, 7),
                                'sty': round(dy, 9), 'stx': round(dx, 9), 'px': [int(d.shape[1]), int(d.shape[0])], 'valid': nv,
                                'shallow_10m': int(((d > 0) & (d < 10)).sum())}
                if sd: t['sdb'] = [{'id': c['id'], 'file': c['path'], 'rmse': c['rmse'], 'n': c['n'], 'w': c['w'], 'st': c['st'], 'px': c['px']} for c in sd]
                tiles[t['id']] = t; n_t += 1
        log(rg, 'πλακίδια:', n_t, f'({time.time() - t0:.0f} s)'); write(did, tiles)
    write(did, tiles)

def write(did, tiles):
    size = sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/*/*.png'))
    IDX = {'v': 1, 'made': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'tile_deg': TILE,
           'encoding': 'PNG L 8-bit: depth dm 1–254 · 255 = deeper than 25.4 m · 0 = no value/land · row 0 = north edge',
           'order': 'own depths → ΤΚΧ (CY) → sdb (rmse per cell, 0–15 m) → cop (0–20 m) → EMODnet → GEBCO; shallower on disagreement > 2 m in < 10 m',
           'sources': {
               'cop': {'name': 'Copernicus Marine global coastal satellite-derived bathymetry (100 m)', 'product': PRODUCT, 'dataset': did,
                       'attribution': 'Generated using E.U. Copernicus Marine Service Information'},
               'sdb': {'name': 'Alkyon SDB (Sentinel-2 + ICESat-2 ATL24, ~10 m, gate RMSE ≤ 2 m)',
                       'attribution': 'Contains modified Copernicus Sentinel-2 data · NASA ICESat-2 ATL24'}},
           'checks_vs_laser': checks(), 'bytes_png': size,
           'tiles': sorted(tiles.values(), key=lambda t: (t['region'], -t['s'], t['w']))}
    json.dump(IDX, open(f'{OUT}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    by = {}
    for t in IDX['tiles']: by.setdefault(t['region'], [0, 0, 0]); by[t['region']][0] += 1; by[t['region']][1] += 'cop' in t; by[t['region']][2] += len(t.get('sdb', []))
    L = ['# Πακέτα βάθους · σύνοψη', '', f"Φτιάχτηκε {IDX['made']} · dataset `{did}` · PNG σύνολο {size / 1e6:.1f} MB", '',
         '| περιοχή | πλακίδια | με Copernicus | κελιά δικού μας SDB |', '|---|---|---|---|']
    for rg, (a1, a2, a3) in by.items(): L.append(f'| {rg} | {a1} | {a2} | {a3} |')
    open(f'{OUT}/README.md', 'w').write('\n'.join(L) + '\n'); open(f'{OUT}/log.txt', 'w').write('\n'.join(LOG)); print('\n'.join(L))

def refs():
    """14/12: μόνο ανανέωση των κελιών SDB στο index.json (χωρίς Copernicus) — τρέχει μετά από κάθε κύκλο SDB."""
    idx = json.load(open(f'{OUT}/index.json')); tiles = {t['id']: t for t in idx['tiles']}; SDB = sdb_cells(); n0 = sum(len(t.get('sdb', [])) for t in tiles.values())
    for t in tiles.values(): t.pop('sdb', None)
    for c in SDB:
        for s in np.arange(np.floor(c['s'] / TILE) * TILE, c['n'], TILE):
            for w in np.arange(np.floor(c['w'] / TILE) * TILE, c['e'], TILE):
                s1, w1 = round(float(s), 1), round(float(w), 1); k = tid(s1, w1)
                if k not in tiles:
                    tiles[k] = {'id': k, 'region': c['path'].split('/')[1], 's': s1, 'w': w1, 'n': round(s1 + TILE, 1), 'e': round(w1 + TILE, 1)}
                tiles[k].setdefault('sdb', []).append({'id': c['id'], 'file': c['path'], 'rmse': c['rmse'], 'n': c['n'], 'w': c['w'], 'st': c['st'], 'px': c['px']})
    log('κελιά SDB στο ευρετήριο:', n0, '→', sum(len(t.get('sdb', [])) for t in tiles.values()))
    write(idx['sources']['cop']['dataset'], tiles)

if __name__ == '__main__':
    refs() if sys.argv[1:2] == ['refs'] else main()
