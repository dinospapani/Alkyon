#!/usr/bin/env python3
"""Alkyon · πακέτα Copernicus για όλες τις ακτές του κόσμου (Dinos 13/12/2026 14:40: «ξεκίνα» → 1, 2, 3 μαζί).
Ίδια μορφή με pack_build.py (πλακίδια 0.5°, PNG L dm). Μόνο πλακίδια με ακτή (μάσκα ξηράς global-land-mask, 60 S – 72 N),
όσα δεν υπάρχουν ήδη (Μεσόγειος). Τρέχει σε N παράλληλα κομμάτια.
  python3 pack_world.py plan N      → tools/depthprobe/world_tiles.json + matrix στο GITHUB_OUTPUT
  python3 pack_world.py build k N   → depthpacks/world/<id>.png + depthpacks/world/part_<k>.json
  python3 pack_world.py merge       → τα part_*.json μπαίνουν στο depthpacks/index.json (region «world»)"""
import os, sys, json, glob, time
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/depthprobe')
import pack_build as PB

TILES = 'tools/depthprobe/world_tiles.json'; OUT = 'depthpacks/world'

def plan(n):
    from global_land_mask import globe
    T, k = PB.TILE, 20; off = (np.arange(k) + .5) * T / k
    lon0 = np.arange(-180, 180, T); have = set()
    if os.path.exists('depthpacks/index.json'): have = {t['id'] for t in json.load(open('depthpacks/index.json'))['tiles']}
    out = []
    for la in np.arange(-60, 72, T):
        LA = np.broadcast_to((la + off)[:, None, None], (k, k, len(lon0))).ravel()
        LO = np.broadcast_to(lon0[None, None, :] + off[None, :, None], (k, k, len(lon0))).ravel()
        f = globe.is_land(LA, LO).reshape(k, k, len(lon0)).mean((0, 1))
        for j in np.where((f > 0) & (f < 1))[0]:
            s, w = round(float(la), 1), round(float(lon0[j]), 1)
            if PB.tid(s, w) not in have: out.append([s, w])
    json.dump(out, open(TILES, 'w')); print('πλακίδια με ακτή (νέα):', len(out))
    if os.environ.get('GITHUB_OUTPUT'):
        open(os.environ['GITHUB_OUTPUT'], 'a').write(f"matrix={json.dumps(list(range(n)))}\ncount={len(out)}\n")

def build(k, n):
    import copernicusmarine as cm
    tiles = json.load(open(TILES))[k::n]; os.makedirs(OUT, exist_ok=True)
    cat = cm.describe(product_id=PB.PRODUCT); js = cat.model_dump() if hasattr(cat, 'model_dump') else cat
    ds = [d.get('dataset_id') for p in js.get('products', []) for d in p.get('datasets', [])]
    did = next((d for d in ds if 'comp' in d), ds[0])
    x = cm.open_dataset(dataset_id=did); a = x['height']
    for dim in list(a.dims):
        if dim not in ('latitude', 'longitude'): a = a.isel({dim: 0})
    a = a.transpose('latitude', 'longitude'); ys_all = a['latitude'].values; xs_all = a['longitude'].values
    part = f'{OUT}/part_{k}.json'; res = json.load(open(part)) if os.path.exists(part) else {}
    t0 = time.time(); print('κομμάτι', k, 'πλακίδια', len(tiles), 'dataset', did, flush=True)
    for i, (s, w) in enumerate(tiles):
        id_ = PB.tid(s, w)
        if id_ in res: continue
        try:
            i0, i1 = np.searchsorted(ys_all, [s, s + PB.TILE]) if ys_all[0] < ys_all[-1] else (None, None)
            j0, j1 = np.searchsorted(xs_all, [w, w + PB.TILE])
            if i0 is None:  # φθίνον πλάτος
                iy = np.where((ys_all >= s) & (ys_all < s + PB.TILE))[0]; i0, i1 = iy.min(), iy.max() + 1
            if i1 <= i0 or j1 <= j0: res[id_] = None; continue
            h = a.isel(latitude=slice(int(i0), int(i1)), longitude=slice(int(j0), int(j1))).values.astype('float32')
            ys = ys_all[i0:i1]; xs = xs_all[j0:j1]
            if ys[0] < ys[-1]: ys = ys[::-1]; h = h[::-1]
            d = np.where(h < 0, -h, np.nan); nv = int(np.isfinite(d).sum())
            if nv < 50: res[id_] = None; continue
            dy = abs(float(ys[0] - ys[1])); dx = abs(float(xs[1] - xs[0]))
            Image.fromarray(PB.enc(d), 'L').save(f'{OUT}/{id_}.png')
            res[id_] = {'id': id_, 'region': 'world', 's': s, 'w': w, 'n': round(s + PB.TILE, 1), 'e': round(w + PB.TILE, 1),
                        'cop': {'file': f'{OUT}/{id_}.png', 'n': round(float(ys[0]) + dy / 2, 7), 'w': round(float(xs[0]) - dx / 2, 7),
                                'sty': round(dy, 9), 'stx': round(dx, 9), 'px': [int(d.shape[1]), int(d.shape[0])], 'valid': nv,
                                'shallow_10m': int(((d > 0) & (d < 10)).sum())}}
        except Exception as ex:
            print('σφάλμα', id_, str(ex)[:200], flush=True)
        if i % 100 == 0:
            json.dump(res, open(part, 'w')); print(f'{i}/{len(tiles)} · {time.time() - t0:.0f} s', flush=True)
    json.dump(res, open(part, 'w')); print('τέλος κομματιού', k, sum(1 for v in res.values() if v), 'με βάθος')

def merge():
    idx = json.load(open('depthpacks/index.json')); tiles = {t['id']: t for t in idx['tiles']}; n = 0
    for f in sorted(glob.glob(f'{OUT}/part_*.json')):
        for id_, t in json.load(open(f)).items():
            if t and (id_ not in tiles or tiles[id_]['region'] == 'world'): tiles[id_] = t; n += 1
    print('πλακίδια κόσμου:', n)
    PB.write(idx['sources']['cop']['dataset'], tiles)

if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'plan': plan(int(sys.argv[2]))
    elif m == 'build': build(int(sys.argv[2]), int(sys.argv[3]))
    else: merge()
