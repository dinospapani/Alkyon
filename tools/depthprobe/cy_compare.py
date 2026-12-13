#!/usr/bin/env python3
"""Alkyon · σύγκριση πηγών βάθους στην Κύπρο (Dinos 13/12/2026 09:03 «ξεκίνα για την Κύπρο και βάλε σύγκριση τα βάθη»).
Αλήθεια: λέιζερ NASA ICESat-2 ATL24 (όπως ο έλεγχος της 9/12). Πηγές: ΤΚΧ (ισοβαθείς) · δικό μας SDB (sdb/cy) ·
EMODnet (115 m) · ΝΕΟ: Copernicus Marine «Global coastal satellite derived bathymetry» (100 m).
Για κάθε πηγή: RMSE ανά ζώνη βάθους, μεροληψία και ΚΑΛΥΨΗ (πόσα σημεία λέιζερ έχουν τιμή από την πηγή) — η κάλυψη
κοντά στην ακτή είναι αυτό που λείπει σήμερα στην Ελλάδα. Δεν αλλάζει τίποτα στην εφαρμογή.
Έξοδος: tools/depthprobe/out/cy/ report.json, report.md, <περιοχή>.png"""
import os, sys, json, glob, math, importlib, time
import numpy as np, requests
from scipy.interpolate import griddata, RegularGridInterpolator
from PIL import Image
sys.path.insert(0, 'tools/sdb')
OUT = 'tools/depthprobe/out/cy'; os.makedirs(OUT, exist_ok=True)
BANDS = [(0, 2), (2, 5), (5, 10), (10, 20), (20, 40)]
PRODUCT = 'BATHYMETRY_GLO_PHY_COASTAL_L4_MY_016_001'
LOG = []
def log(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); LOG.append(s)

# ---- δικό μας SDB (όπως στο check.py) ----
idx = json.load(open('sdb/cy/index.json')); SDB = []
for c in idx['cells']:
    SDB.append((c, np.array(Image.open(f"sdb/cy/{c['id']}.png").convert('L')).astype('float32') / 10.0))
def sdb_at(la, lo):
    out = np.full(la.shape, np.nan, 'float32')
    for c, a in SDB:
        x = np.floor((lo - c['w']) / c['st']).astype(int); y = np.floor((c['n'] - la) / c['st']).astype(int)
        m = (x >= 0) & (y >= 0) & (x < a.shape[1]) & (y < a.shape[0]) & np.isnan(out)
        v = np.full(la.shape, np.nan, 'float32'); v[m] = a[y[m], x[m]]; v[v <= 0] = np.nan
        out = np.where(np.isnan(out), v, out)
    return out
def emod(bb):
    S, W, N, E = bb
    import rasterio
    u = ('https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean'
         f'&subset=Lat({S - .02},{N + .02})&subset=Long({W - .02},{E + .02})&format=image/tiff')
    r = requests.get(u, timeout=180); r.raise_for_status()
    with rasterio.MemoryFile(r.content) as mf, mf.open() as src:
        z = src.read(1).astype('float64'); t = src.transform
    ys = t.f + t.e * (np.arange(z.shape[0]) + .5); xs = t.c + t.a * (np.arange(z.shape[1]) + .5)
    f = RegularGridInterpolator((ys[::-1], xs), z[::-1], bounds_error=False, fill_value=np.nan, method='nearest')
    return (lambda la, lo: f(np.stack([la, lo], 1))), (xs, ys[::-1], z[::-1])
def tin(dls):
    S, W, N, E = dls['bbox']; k = math.cos(math.radians((S + N) / 2)); P = []; Z = []
    for z, seg in dls['lines']:
        for x, y in seg: P.append(((x - W) * k * 111320, (y - S) * 110540)); Z.append(abs(z))
    P = np.array(P); Z = np.array(Z)
    return lambda la, lo: griddata(P, Z, np.stack([(lo - W) * k * 111320, (la - S) * 110540], 1), method='linear')

# ---- Copernicus coastal SDB ----
COP = {'dataset': None, 'var': None, 'units': None, 'sign': None}
def cop_find():
    import copernicusmarine as cm
    cat = cm.describe(product_id=PRODUCT)
    js = cat.model_dump() if hasattr(cat, 'model_dump') else json.loads(cat.json()) if hasattr(cat, 'json') else cat
    ds = []
    for p in js.get('products', []):
        COP['title'] = p.get('title')
        for d in p.get('datasets', []): ds.append(d.get('dataset_id'))
    COP['datasets'] = ds; log('Copernicus datasets:', ds); return ds
def cop_grid(bb):
    import copernicusmarine as cm
    S, W, N, E = bb; last = None
    for did in COP['datasets']:
        try:
            x = cm.open_dataset(dataset_id=did, minimum_longitude=W - .02, maximum_longitude=E + .02,
                                minimum_latitude=S - .02, maximum_latitude=N + .02)
            vs = [v for v in x.data_vars if x[v].ndim >= 2]
            vs = sorted(vs, key=lambda v: 0 if v in ('height', 'elevation', 'deptho', 'depth') else 1)  # 13/12: όχι Quality_indicator
            if not vs: continue
            v = vs[0]; a = x[v]
            for dim in list(a.dims):
                if dim not in ('latitude', 'longitude', 'lat', 'lon') and a.sizes[dim] >= 1: a = a.isel({dim: 0})
            la_n = 'latitude' if 'latitude' in a.dims else 'lat'; lo_n = 'longitude' if 'longitude' in a.dims else 'lon'
            a = a.transpose(la_n, lo_n); ys = a[la_n].values.astype('float64'); xs = a[lo_n].values.astype('float64'); z = a.values.astype('float64')
            if ys[0] > ys[-1]: ys = ys[::-1]; z = z[::-1]
            COP.update(dataset=did, var=v, units=str(x[v].attrs.get('units')), long_name=str(x[v].attrs.get('long_name')), all_vars=list(x.data_vars))
            fin = z[np.isfinite(z)]
            if COP['sign'] is None and fin.size: COP['sign'] = -1 if np.nanmedian(fin) < 0 else 1
            return xs, ys, z
        except Exception as ex:
            last = ex; log('Copernicus', did, 'σφάλμα', str(ex)[:300])
    raise RuntimeError(f'Copernicus: κανένα dataset δεν άνοιξε ({last})')
def cop_fn(g):
    xs, ys, z = g; d = z * (COP['sign'] or 1)
    f = RegularGridInterpolator((ys, xs), d, bounds_error=False, fill_value=np.nan, method='nearest')
    return lambda la, lo: f(np.stack([la, lo], 1))

def stats(pred, truth):
    res = {}
    for lo, hi in BANDS:
        allm = (truth >= lo) & (truth < hi); m = allm & np.isfinite(pred) & (pred > 0)
        n_all = int(allm.sum())
        if n_all < 20: continue
        r = {'n_truth': n_all, 'cov': round(float(m.sum()) / n_all, 2)}
        if m.sum() >= 20:
            e = pred[m] - truth[m]; r.update(rmse=round(float(np.sqrt(np.mean(e ** 2))), 2), bias=round(float(np.mean(e)), 2))
        res[f'{lo}-{hi}'] = r
    return res

def plot(a, bb, eg, cg, pts):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    S, W, N, E = bb; fig, ax = plt.subplots(1, 2, figsize=(12, 5.4), dpi=110)
    for k, (nm, g, sg) in enumerate([('EMODnet (115 m)', eg, -1), ('Copernicus παράκτιο SDB (100 m)', cg, COP['sign'] or 1)]):
        if g is None: ax[k].set_title(nm + ': —'); continue
        xs, ys, z = g; d = z * sg; d = np.where(d <= 0, np.nan, d)
        im = ax[k].pcolormesh(xs, ys, d, cmap='viridis_r', vmin=0, vmax=30, shading='nearest')
        ax[k].set_xlim(W, E); ax[k].set_ylim(S, N); ax[k].set_title(nm); ax[k].set_aspect(1 / math.cos(math.radians((S + N) / 2)))
        ax[k].scatter(pts[1], pts[0], s=0.3, c='r', alpha=.4)
    fig.colorbar(im, ax=ax, label='βάθος (m)', shrink=.8)
    fig.suptitle(f'{a}: βάθη 0–30 m (κόκκινα: σημεία λέιζερ NASA ATL24)'); fig.savefig(f'{OUT}/{a}.png'); plt.close(fig)

def main():
    sdbmod = importlib.import_module('sdb'); REP = {'_t': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}
    try: cop_find()
    except Exception as ex: log('Copernicus describe σφάλμα', ex); COP['datasets'] = []
    for f in sorted(glob.glob('tools/sdb/dls/*.json')):
        dls = json.load(open(f)); a = dls['area']; bb = dls['bbox']; S, W, N, E = bb
        log('==', a, bb)
        sdbmod.S, sdbmod.W, sdbmod.N, sdbmod.E = S, W, N, E
        P = sdbmod.atl24_points()
        if P is None or not len(P): REP[a] = {'error': 'χωρίς ATL24'}; continue
        key = np.round(P[:, 0] / 9e-5).astype(np.int64) * 100000 + np.round(P[:, 1] / 1.1e-4).astype(np.int64)
        u, inv = np.unique(key * 1000 + P[:, 3].astype(np.int64) % 1000, return_inverse=True)
        la = np.bincount(inv, P[:, 0]) / np.bincount(inv); lo = np.bincount(inv, P[:, 1]) / np.bincount(inv); d = np.bincount(inv, P[:, 2]) / np.bincount(inv)
        m = (d > 0.3) & (d < 40); la, lo, d = la[m], lo[m], d[m]
        ef, eg = emod(bb); ze = -ef(la, lo)
        # 13/12: το ATL24 δίνει ψεύτικα ρηχά στα ανοιχτά (όπως στον έλεγχο της 9/12) → κρατάμε μόνο σημεία όπου το EMODnet λέει < 60 m ή στεριά
        ok = ~(np.isfinite(ze) & (ze > 60)); log(a, 'σημεία λέιζερ', int(len(d)), '→ μετά το φίλτρο ανοιχτής θάλασσας', int(ok.sum()))
        la, lo, d, ze = la[ok], lo[ok], d[ok], ze[ok]
        zt = tin(dls)(la, lo); zs = sdb_at(la, lo)
        zc = np.full(d.shape, np.nan); cg = None
        try:
            if COP['datasets']: cg = cop_grid(bb); zc = cop_fn(cg)(la, lo)
        except Exception as ex: log('Copernicus', a, ex); REP.setdefault('_errors', []).append(f'{a}: {str(ex)[:200]}')
        R = {'points': int(len(d)), 'tkx': stats(zt, d), 'sdb': stats(zs, d), 'emodnet': stats(ze, d), 'copernicus': stats(zc, d)}
        REP[a] = R; log(a, json.dumps(R, ensure_ascii=False))
        try: plot(a, bb, eg, cg, (la, lo))
        except Exception as ex: log('εικόνα', a, ex)
    REP['_copernicus'] = {k: v for k, v in COP.items()}
    # σύνολο
    tot = {}
    for meth in ['tkx', 'sdb', 'emodnet', 'copernicus']:
        tot[meth] = {}
        for b in [f'{lo}-{hi}' for lo, hi in BANDS]:
            xs = [REP[a][meth][b] for a in REP if not a.startswith('_') and 'error' not in REP[a] and b in REP[a][meth]]
            if not xs: continue
            nt = sum(x['n_truth'] for x in xs); nc = sum(round(x['n_truth'] * x['cov']) for x in xs)
            rr = [(round(x['n_truth'] * x['cov']), x['rmse']) for x in xs if 'rmse' in x]
            o = {'n_truth': nt, 'cov': round(nc / max(1, nt), 2)}
            if rr and sum(r[0] for r in rr): o['rmse'] = round(math.sqrt(sum(r[0] * r[1] ** 2 for r in rr) / sum(r[0] for r in rr)), 2)
            tot[meth][b] = o
    REP['_all'] = tot
    json.dump(REP, open(f'{OUT}/report.json', 'w'), ensure_ascii=False, indent=1, default=str)
    NM = {'tkx': 'ΤΚΧ', 'sdb': 'δικό μας SDB', 'emodnet': 'EMODnet', 'copernicus': 'Copernicus παράκτιο'}
    L = ['# Κύπρος · σύγκριση πηγών βάθους με το λέιζερ NASA ATL24', '', f"Copernicus: dataset `{COP.get('dataset')}`, μεταβλητή `{COP.get('var')}` ({COP.get('units')})", '',
         'Σε κάθε κελί: **RMSE σε m** · (κάλυψη: % των σημείων λέιζερ όπου η πηγή δίνει βάθος)', '']
    for a in [k for k in REP if not k.startswith('_')] + ['_all']:
        if 'error' in REP.get(a, {}): L.append(f'## {a}: {REP[a]["error"]}'); continue
        L.append(f'## {"Σύνολο Κύπρου" if a == "_all" else a}'); L.append('| ζώνη | ' + ' | '.join(NM.values()) + ' |'); L.append('|---|---|---|---|---|')
        for b in [f'{lo}-{hi}' for lo, hi in BANDS]:
            row = [b + ' m']
            for meth in NM:
                s = REP[a][meth].get(b); row.append('—' if not s else (f"{s['rmse']} ({int(s['cov'] * 100)}%)" if 'rmse' in s else f"— ({int(s['cov'] * 100)}%)"))
            L.append('| ' + ' | '.join(row) + ' |')
        L.append('')
    open(f'{OUT}/report.md', 'w').write('\n'.join(L)); open(f'{OUT}/log.txt', 'w').write('\n'.join(LOG)); print('\n'.join(L))

if __name__ == '__main__':
    main()
