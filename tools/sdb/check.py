#!/usr/bin/env python3
"""Έλεγχος πηγών βάθους με λέιζερ ICESat-2 ATL24 (Dinos 9/12/2026 10:35, brief ΤΚΧ μέρος Γ).
Για κάθε περιοχή: ATL24 (αλήθεια) έναντι 4 επιλογών — ΤΚΧ (TIN από ισοβαθείς + ακτογραμμή 0 m) · SDB (κελιά sdb/cy) ·
ΤΚΧ+SDB (SDB μέσα στη ζώνη ανάμεσα στις δύο ισοβαθείς) · EMODnet (bilinear, «στεριά» = 0 m).
ΠΡΟΣΟΧΗ: το SDB βαθμονομήθηκε με τις μισές τροχιές ATL24 → εδώ φαίνεται λίγο καλύτερο απ' ό,τι είναι (το «καθαρό» RMSE του είναι στο report κάθε κελιού).
Έξοδος: tools/sdb/out/check/ report.json, report.md, *.png. Δεν αλλάζει τίποτα στην εφαρμογή."""
import os, json, io, math, importlib, glob
import numpy as np, requests
from scipy.interpolate import griddata, RegularGridInterpolator
from PIL import Image
OUT = 'tools/sdb/out/check'; os.makedirs(OUT, exist_ok=True)
BANDS = [(0, 5), (5, 10), (10, 20), (20, 40), (40, 60)]
LV = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260]
idx = json.load(open('sdb/cy/index.json'))
SDB = []
for c in idx['cells']:
    a = np.array(Image.open(f"sdb/cy/{c['id']}.png").convert('L')).astype('float32') / 10.0
    SDB.append((c, a))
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
    f = RegularGridInterpolator((ys[::-1], xs), z[::-1], bounds_error=False, fill_value=np.nan)
    return lambda la, lo: f(np.stack([la, lo], 1))
def tin(dls):
    S, W, N, E = dls['bbox']; lat0 = (S + N) / 2; k = math.cos(math.radians(lat0))
    P = []; Z = []
    for z, seg in dls['lines']:
        for x, y in seg: P.append(((x - W) * k * 111320, (y - S) * 110540)); Z.append(abs(z))
    P = np.array(P); Z = np.array(Z)
    def f(la, lo): return griddata(P, Z, np.stack([(lo - W) * k * 111320, (la - S) * 110540], 1), method='linear')
    return f
def band_clip(zt, zs):
    out = zt.copy(); m = np.isfinite(zs) & np.isfinite(zt) & (zt < 60)
    L = np.array(LV, float); i = np.clip(np.searchsorted(L, zt[m], side='right') - 1, 0, len(L) - 2)
    out[m] = np.clip(zs[m], L[i], L[i + 1]); return out
def stats(err, truth):
    res = {}
    for lo, hi in BANDS:
        m = (truth >= lo) & (truth < hi) & np.isfinite(err)
        n_all = int(((truth >= lo) & (truth < hi)).sum())
        if m.sum() >= 20: res[f'{lo}-{hi}'] = {'n': int(m.sum()), 'cov': round(m.sum() / max(1, n_all), 2), 'rmse': round(float(np.sqrt(np.mean(err[m] ** 2))), 2), 'bias': round(float(np.mean(err[m])), 2)}
    return res
sdbmod = importlib.import_module('sdb')
REP = {}
for f in sorted(glob.glob('tools/sdb/dls/*.json')):
    dls = json.load(open(f)); a = dls['area']; S, W, N, E = dls['bbox']
    sdbmod.S, sdbmod.W, sdbmod.N, sdbmod.E = S, W, N, E
    P = sdbmod.atl24_points()
    if P is None or not len(P): REP[a] = {'error': 'χωρίς ATL24'}; print(a, 'χωρίς ATL24'); continue
    # μέσος όρος ανά κελί ~10 m ανά τροχιά (πολλά φωτόνια = ένα σημείο)
    key = np.round(P[:, 0] / 9e-5).astype(np.int64) * 100000 + np.round(P[:, 1] / 1.1e-4).astype(np.int64)
    u, inv = np.unique(key * 1000 + P[:, 3].astype(np.int64) % 1000, return_inverse=True)
    la = np.bincount(inv, P[:, 0]) / np.bincount(inv); lo = np.bincount(inv, P[:, 1]) / np.bincount(inv); d = np.bincount(inv, P[:, 2]) / np.bincount(inv)
    m = (d > 0.3) & (d < 60); la, lo, d = la[m], lo[m], d[m]
    zt = tin(dls)(la, lo); zs = sdb_at(la, lo); ze = -emod(dls['bbox'])(la, lo); land = ze <= 0; ze2 = np.where(land, 0, ze)
    zc = np.where(np.isfinite(zs), band_clip(zt, zs), zt)
    R = {'points': int(len(d)), 'emod_land': int(land.sum()),
         'tkx': stats(zt - d, d), 'sdb': stats(zs - d, d), 'tkx_sdb': stats(zc - d, d), 'emodnet': stats(ze2 - d, d)}
    REP[a] = R; print(a, json.dumps(R, ensure_ascii=False))
    np.savez_compressed(f'{OUT}/{a}.npz', la=la, lo=lo, d=d, zt=zt, zs=zs, ze=ze2)
json.dump(REP, open(f'{OUT}/report.json', 'w'), ensure_ascii=False, indent=1)
# σύνολο όλων των περιοχών
tot = {}
for meth in ['tkx', 'sdb', 'tkx_sdb', 'emodnet']:
    tot[meth] = {}
    for b in [f'{lo}-{hi}' for lo, hi in BANDS]:
        xs = [(REP[a][meth][b]['n'], REP[a][meth][b]['rmse']) for a in REP if 'error' not in REP[a] and b in REP[a][meth]]
        if xs: n = sum(x[0] for x in xs); tot[meth][b] = {'n': n, 'rmse': round(math.sqrt(sum(x[0] * x[1] ** 2 for x in xs) / n), 2)}
REP['_all'] = tot; json.dump(REP, open(f'{OUT}/report.json', 'w'), ensure_ascii=False, indent=1)
L = ['# Έλεγχος πηγών βάθους με ATL24', '', 'RMSE (m) ανά ζώνη βάθους · n σημεία · (κάλυψη)', '']
for a in REP:
    if 'error' in REP[a]: L.append(f'## {a}: {REP[a]["error"]}'); continue
    L.append(f'## {a}' + (f' · σημεία {REP[a]["points"]} · EMODnet «στεριά» {REP[a]["emod_land"]}' if a != '_all' else ''))
    L.append('| ζώνη | ΤΚΧ | SDB | ΤΚΧ+SDB | EMODnet |'); L.append('|---|---|---|---|---|')
    for b in [f'{lo}-{hi}' for lo, hi in BANDS]:
        row = [b]
        for meth in ['tkx', 'sdb', 'tkx_sdb', 'emodnet']:
            s = REP[a][meth].get(b); row.append(f"{s['rmse']} (n {s['n']}{', ' + str(int(s['cov'] * 100)) + '%' if 'cov' in s else ''})" if s else '—')
        L.append('| ' + ' | '.join(row) + ' |')
    L.append('')
open(f'{OUT}/report.md', 'w').write('\n'.join(L)); print('\n'.join(L))
