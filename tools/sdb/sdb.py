#!/usr/bin/env python3
"""Alkyon · βάθος από δορυφόρο (SDB) — πρώτη δοκιμή σε μία περιοχή (Dinos 9/12/2026 00:12 «Ναι σε αυτήν τη σειρά», 07:47 token).

Βήματα:
 1. Sentinel-2 L2A (Earth Search / AWS, ανοιχτά): καλοκαιρινές λήψεις με λίγα σύννεφα, μόνο εικονοστοιχεία «νερό» (SCL=6),
    διάμεσος μπλε (B02) και πράσινου (B03) ανά κελί 10 m.
 2. ICESat-2 ATL24 (NASA, με EARTHDATA_TOKEN): βάθη από λέιζερ κατά μήκος των τροχιών.
 3. Stumpf (log-ratio μπλε/πράσινο): βάθος = m1·ratio + m0, βαθμονόμηση με τις μισές τροχιές, έλεγχος με τις άλλες μισές.
 4. Κανόνας ποιότητας: RMSE ελέγχου ≤ 2 m και αρκετά σημεία → «περνά». Αλλιώς δεν μπαίνει πουθενά.
Έξοδος: tools/sdb/out/<area>/ report.md, report.json, preview.png, depth_cm.png (16-bit, εκατοστά, 0 = χωρίς τιμή), bounds.json.
Δεν αλλάζει τίποτα στην εφαρμογή.
"""
import os, sys, json, math, time, io, re
import numpy as np
import requests

AREA = os.environ.get('SDB_AREA', 'latsi')
AREAS = {  # (south, west, north, east)
    'latsi': (34.98, 32.24, 35.12, 32.44),   # Λατσί / Ακάμας (καθαρά νερά, Amphitheatre)
}
if os.environ.get('SDB_BBOX'):  # κελί από το σχέδιο (plan.py): "S,W,N,E"
    S, W, N, E = [float(v) for v in os.environ['SDB_BBOX'].split(',')]
else:
    S, W, N, E = AREAS[AREA]
OUT = os.path.join(os.path.dirname(__file__), 'out', AREA); os.makedirs(OUT, exist_ok=True)
TOKEN = os.environ.get('EARTHDATA_TOKEN', '').strip()
LOG = []
def log(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); LOG.append(s)

# ---------- 1. Sentinel-2 ----------
def s2_items():
    body = {'collections': ['sentinel-2-l2a'], 'bbox': [W, S, E, N], 'limit': 100,
            'datetime': os.environ.get('SDB_DATES') or '2023-05-15T00:00:00Z/2025-10-15T00:00:00Z',  # 19/12: 2ο πέρασμα με νεότερες λήψεις
            'query': {'eo:cloud_cover': {'lt': 5}}}
    r = requests.post('https://earth-search.aws.element84.com/v1/search', json=body, timeout=60); r.raise_for_status()
    feats = r.json()['features']
    it = [f for f in feats if 5 <= int(f['properties']['datetime'][5:7]) <= 10]
    if not it:  # 25/12: τροπικά (Καραϊβική, Μπαχάμες, Αυστραλία) — Μάιος–Οκτώβριος συννεφιά/εποχή βροχών → όλοι οι μήνες
        it = feats; log('S2: καμία λήψη Μάι–Οκτ → όλοι οι μήνες', len(it))
    if not it:  # ακόμη καμία → σύννεφα < 15 %
        body['query'] = {'eo:cloud_cover': {'lt': 15}}
        r = requests.post('https://earth-search.aws.element84.com/v1/search', json=body, timeout=60); r.raise_for_status()
        it = r.json()['features']; log('S2: σύννεφα < 15 %', len(it))
    if not it: raise RuntimeError('καμία καθαρή λήψη Sentinel-2')
    # ένα μόνο πλακίδιο MGRS (το συχνότερο) για ίδια γεωμετρία
    from collections import Counter
    tiles = Counter(f['properties'].get('grid:code') or f['properties'].get('s2:mgrs_tile') for f in it)
    log('S2: λήψεις', len(it), 'πλακίδια', dict(tiles))
    # 9/12: το πλακίδιο που ΚΑΛΥΠΤΕΙ περισσότερο το κελί (όχι απλώς το συχνότερο· στις άκρες των πλακιδίων έδινε «νερό 0»)
    def inside(x, y, ring):
        c = False
        for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / ((y2 - y1) or 1e-12) + x1: c = not c
        return c
    def cover(f):
        g = f.get('geometry') or {}; polys = g.get('coordinates') or []
        rings = [p[0] for p in polys] if g.get('type') == 'MultiPolygon' else [polys[0]] if polys else []
        pts = [(W + (E - W) * (i + .5) / 12, S + (N - S) * (j + .5) / 12) for i in range(12) for j in range(12)]
        return sum(any(inside(x, y, [tuple(q[:2]) for q in r]) for r in rings) for x, y in pts) / len(pts)
    cov = {}
    for f in it:
        t = f['properties'].get('grid:code') or f['properties'].get('s2:mgrs_tile'); cov[t] = max(cov.get(t, 0), cover(f))
    log('S2: κάλυψη κελιού ανά πλακίδιο', {k: round(v, 2) for k, v in cov.items()})
    best = max(tiles, key=lambda t: (round(cov.get(t, 0), 2), tiles[t]))
    it = [f for f in it if (f['properties'].get('grid:code') or f['properties'].get('s2:mgrs_tile')) == best]
    it.sort(key=lambda f: f['properties']['eo:cloud_cover'])
    return it[:int(os.environ.get('SDB_MAX_SCENES', '14'))]

def s2_composite(items):
    import rasterio
    from rasterio.warp import transform_bounds
    from rasterio.windows import from_bounds
    blues, greens, reds, ref = [], [], [], None
    for f in items:
        a = f['assets']; p = f['properties']
        try:
            with rasterio.open(a['blue']['href']) as src:
                bb = transform_bounds('EPSG:4326', src.crs, W, S, E, N)
                win = from_bounds(*bb, transform=src.transform).round_offsets().round_lengths()
                b = src.read(1, window=win).astype('float32'); tr = src.window_transform(win); crs = src.crs
            with rasterio.open(a['green']['href']) as src:
                g = src.read(1, window=win).astype('float32')
            with rasterio.open(a['red']['href']) as src:
                rd = src.read(1, window=win).astype('float32')
            with rasterio.open(a['scl']['href']) as src:  # 20 m → ξαναδειγματοληψία στα 10 m
                win20 = from_bounds(*bb, transform=src.transform).round_offsets().round_lengths()
                scl = src.read(1, window=win20, out_shape=b.shape, resampling=rasterio.enums.Resampling.nearest)
        except Exception as e:
            log('S2: παράλειψη', p.get('s2:product_uri', f['id']), e); continue
        off = 0.0 if p.get('earthsearch:boa_offset_applied') else (-1000.0 if float(p.get('s2:processing_baseline', '0') or 0) >= 4 else 0.0)
        b = (b + off) / 10000.0; g = (g + off) / 10000.0; rd = (rd + off) / 10000.0
        m = (scl == 6) & (b > 0) & (g > 0)
        b[~m] = np.nan; g[~m] = np.nan; rd[~m] = np.nan
        if ref is None: ref = (tr, crs, b.shape)
        elif b.shape != ref[2]: log('S2: άλλο σχήμα, παράλειψη'); continue
        blues.append(b.astype('float16')); greens.append(g.astype('float16')); reds.append(rd.astype('float16'))
        log('S2:', f['id'], 'σύννεφα', p['eo:cloud_cover'], 'νερό', int(m.sum()))
    ns = len(blues)
    if not ns: raise SystemExit('S2: καμία λήψη με νερό στο κελί')
    B = np.nanmedian(np.stack(blues), 0).astype('float32'); del blues
    G = np.nanmedian(np.stack(greens), 0).astype('float32'); del greens
    R = np.nanmedian(np.stack(reds), 0).astype('float32'); del reds
    return B, G, R, ref, ns

# ---------- 2. ATL24 ----------
def atl24_points():
    if not TOKEN:
        log('ATL24: δεν υπάρχει EARTHDATA_TOKEN'); return None
    hdr = {'Authorization': 'Bearer ' + TOKEN}
    q = {'short_name': 'ATL24', 'bounding_box': f'{W},{S},{E},{N}', 'page_size': 200}
    r = requests.get('https://cmr.earthdata.nasa.gov/search/granules.json', params=q, timeout=60); r.raise_for_status()
    ents = r.json()['feed']['entry']; log('ATL24: granules', len(ents))
    best = {}
    for e in ents:  # ίδια λήψη σε δύο εκδόσεις (006/007): κρατάμε τη νεότερη, αλλιώς μετριούνται διπλά
        t = e.get('title') or e.get('producer_granule_id') or ''
        m = re.search(r'ATL24_(\d{14}_\d{8})_(\d{3})_(\d{2})', t)
        k = m.group(1) if m else t; v = (m.group(2), m.group(3)) if m else ('0', '0')
        if k not in best or v > best[k][0]: best[k] = (v, e)
    ents = [v[1] for v in best.values()]; log('ATL24: μοναδικές λήψεις', len(ents))
    import h5py
    pts = []  # lat, lon, depth, track id
    shown = False
    for k, e in enumerate(ents[:int(os.environ.get('SDB_MAX_GRANULES', '200'))]):
        url = next((l['href'] for l in e.get('links', []) if l['href'].endswith('.h5') and l['href'].startswith('https')), None)
        if not url: continue
        try:
            s = requests.Session(); s.headers.update(hdr)
            rr = s.get(url, timeout=300, allow_redirects=True)
            if rr.status_code != 200:
                log('ATL24: HTTP', rr.status_code, url.split('/')[-1]); continue
            with h5py.File(io.BytesIO(rr.content), 'r') as h:
                if not shown:
                    names = []; h.visit(lambda n: names.append(n) if len(names) < 80 else None); log('ATL24 δομή:', names); shown = True
                for gt in [x for x in h.keys() if x.startswith('gt')]:
                    G = h[gt]
                    if 'lat_ph' not in G: continue
                    la = G['lat_ph'][:]; lo = G['lon_ph'][:]; cl = G['class_ph'][:]
                    if 'depth' in G: d = G['depth'][:]
                    else: d = G['surface_h'][:] - G['ortho_h'][:]
                    ok = (cl == 40) & (la >= S) & (la <= N) & (lo >= W) & (lo <= E) & np.isfinite(d)
                    if 'low_confidence_flag' in G: ok &= (G['low_confidence_flag'][:] == 0)
                    if 'confidence' in G: ok &= (G['confidence'][:] >= 0.6)
                    if ok.any():
                        tid = k * 10 + ['gt1l', 'gt1r', 'gt2l', 'gt2r', 'gt3l', 'gt3r'].index(gt) if gt in ['gt1l', 'gt1r', 'gt2l', 'gt2r', 'gt3l', 'gt3r'] else k * 10
                        pts.append(np.stack([la[ok], lo[ok], d[ok], np.full(ok.sum(), tid)], 1))
            log('ATL24:', url.split('/')[-1], 'σημεία βυθού συνολικά', sum(len(p) for p in pts))
        except Exception as ex:
            log('ATL24: σφάλμα', url.split('/')[-1], ex)
    return np.concatenate(pts) if pts else None

# ---------- EMODnet (για «βαθύ νερό» και έλεγχο) ----------
def emod_on(tr, crs, shp):
    import rasterio
    from rasterio.warp import reproject, Resampling
    u = ('https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean'
         f'&subset=Lat({S},{N})&subset=Long({W},{E})&format=image/tiff')
    r = requests.get(u, timeout=120); r.raise_for_status()
    with rasterio.MemoryFile(r.content) as mf, mf.open() as src:
        out = np.full(shp, np.nan, 'float32')
        reproject(src.read(1).astype('float32'), out, src_transform=src.transform, src_crs=src.crs or 'EPSG:4326', dst_transform=tr, dst_crs=crs, resampling=Resampling.bilinear)
    return -out  # θετικό = βάθος

def cop_on(tr, crs, shp):
    """23/12: βάθη αναφοράς από τα πακέτα Copernicus (depthpacks) όπου δεν υπάρχει EMODnet. 255 (> 25,4 m) → 99 m («βαθιά»)."""
    import rasterio
    from rasterio.warp import reproject, Resampling
    from rasterio.transform import from_origin
    from PIL import Image
    root = os.path.join(os.path.dirname(__file__), '..', '..')
    try: idx = json.load(open(os.path.join(root, 'depthpacks', 'index.json')))
    except Exception: return None
    out = np.full(shp, np.nan, 'float32'); got = False
    for t in idx['tiles']:
        c = t.get('cop')
        if not c or t['n'] <= S or t['s'] >= N or t['e'] <= W or t['w'] >= E: continue
        a = np.array(Image.open(os.path.join(root, c['file']))).astype('float32')
        d = np.where(a == 0, np.nan, np.where(a == 255, 99.0, a / 10.0)).astype('float32')
        tmp = np.full(shp, np.nan, 'float32')
        reproject(d, tmp, src_transform=from_origin(c['w'], c['n'], c['stx'], c['sty']), src_crs='EPSG:4326', src_nodata=np.nan,
                  dst_transform=tr, dst_crs=crs, dst_nodata=np.nan, resampling=Resampling.nearest)
        out = np.where(np.isfinite(out), out, tmp); got = True
    return out if got else None

# ---------- 3. Stumpf + έλεγχος ----------
def main():
    t0 = time.time()
    items = s2_items(); B, G, R, (tr, crs, shp), ns = s2_composite(items)
    n = 1000.0
    with np.errstate(invalid='ignore', divide='ignore'):
        ratio = np.log(n * B) / np.log(n * G)
    try:
        EM = emod_on(tr, crs, shp)
        if not np.isfinite(EM).any() or np.nanmax(EM) < 1: raise RuntimeError('εκτός EMODnet')
    except Exception as ex:
        log('EMODnet:', ex, '→ πακέτα Copernicus'); EM = cop_on(tr, crs, shp)  # 23/12: εκτός Ευρώπης
    try:
        if EM is None: raise RuntimeError('χωρίς βάθη αναφοράς')
        deep = np.isfinite(G) & (EM > 60)
        gdeep = float(np.nanmedian(G[deep])) if deep.sum() > 500 else float(np.nanpercentile(G, 20)); log('EMODnet: βαθύ νερό κελιά', int(deep.sum()), 'πράσινο βαθιού', round(gdeep, 4))
    except Exception as ex:
        EM = None; gdeep = float(np.nanpercentile(G, 20)); log('EMODnet: σφάλμα', ex)
    # οπτικά βαθύ: το πράσινο δεν ξεχωρίζει από το βαθύ νερό → ο δορυφόρος δεν «βλέπει» βυθό
    from scipy import ndimage
    land = ~np.isfinite(G); near = ndimage.binary_dilation(land, iterations=2)
    seen = np.isfinite(ratio) & (G > gdeep * float(os.environ.get('SDB_DEEPK', '1.25'))) & ~near
    log('Κελιά με ορατό βυθό:', int(seen.sum()), 'από', int(np.isfinite(G).sum()))
    with np.errstate(invalid='ignore', divide='ignore'):
        FB, FG, FR = np.log(n * B), np.log(n * G), np.log(np.clip(n * R, 1e-3, None))
    P = atl24_points()
    rep = {'area': AREA, 'bbox': [S, W, N, E], 'scenes': ns, 'atl24_points': 0 if P is None else int(len(P))}
    if P is None or len(P) < 200:
        log('Λίγα σημεία λέιζερ: δεν γίνεται βαθμονόμηση.'); rep['pass'] = False; write(rep, None, None, tr, crs); return
    # σημεία λέιζερ → κελιά 10 m (διάμεσος)
    from rasterio.warp import transform as wtr
    xs, ys = wtr('EPSG:4326', crs, P[:, 1].tolist(), P[:, 0].tolist())
    inv = ~tr; cols, rows = inv * (np.array(xs), np.array(ys)); cols = cols.astype(int); rows = rows.astype(int)
    keep = (rows >= 0) & (rows < shp[0]) & (cols >= 0) & (cols < shp[1])
    key = rows[keep] * shp[1] + cols[keep]; dep = P[keep, 2]; trk = P[keep, 3]
    cells = {}
    for kk, dd, tt in zip(key, dep, trk): cells.setdefault(int(kk), ([], tt))[0].append(dd)
    K = np.array(list(cells.keys())); D = np.array([np.median(v[0]) for v in cells.values()]); TR = np.array([v[1] for v in cells.values()])
    X = ratio.ravel()[K]; ok = np.isfinite(X) & (D > 0.5) & (D < 25) & seen.ravel()[K]
    K, D, TR, X = K[ok], D[ok], TR[ok], X[ok]
    F = np.stack([ratio.ravel()[K], FB.ravel()[K], FG.ravel()[K], FR.ravel()[K]], 1); okf = np.all(np.isfinite(F), 1)
    K, D, TR, X, F = K[okf], D[okf], TR[okf], X[okf], F[okf]
    log('Κελιά με λέιζερ και δορυφόρο:', len(K), 'τροχιές', len(set(TR.tolist())))
    tracks = sorted(set(TR.tolist())); rng = np.random.default_rng(7); rng.shuffle(tracks)
    test_t = set(tracks[::2]); te = np.array([t in test_t for t in TR], dtype=bool); trn = ~te  # 15/12: dtype=bool (άδειο TR → σφάλμα invert)
    if trn.sum() < 30 or te.sum() < 30:
        te = (np.arange(len(K)) % 3 == 0); trn = ~te; log('Λίγες τροχιές: έλεγχος με τυχαίο 1/3 των κελιών (πιο αισιόδοξος).')
    m1, m0 = robust_fit(X[trn], D[trn])
    e1 = (m1 * X[te] + m0) - D[te]
    coef = robust_multi(F[trn], D[trn]); e2 = (F[te] @ coef[:-1] + coef[-1]) - D[te]
    r1, r2 = float(np.sqrt(np.mean(e1 ** 2))), float(np.sqrt(np.mean(e2 ** 2))); log('Έλεγχος: Stumpf RMSE', round(r1, 2), '· πολλά κανάλια RMSE', round(r2, 2))
    multi = r2 < r1 - 0.1; err = e2 if multi else e1; rep['model'] = 'multi' if multi else 'stumpf'; rep['coef'] = [float(c) for c in coef]
    rmse = float(np.sqrt(np.mean(err ** 2))); bias = float(np.mean(err)); mae = float(np.mean(np.abs(err)))
    bins = {}
    for lo_, hi_ in [(0, 5), (5, 10), (10, 15), (15, 25)]:
        mm = (D[te] >= lo_) & (D[te] < hi_)
        if mm.sum() >= 10: bins[f'{lo_}-{hi_}'] = {'n': int(mm.sum()), 'rmse': round(float(np.sqrt(np.mean(err[mm] ** 2))), 2)}
    rep.update({'m1': m1, 'm0': m0, 'train': int(trn.sum()), 'test': int(te.sum()), 'rmse': round(rmse, 2), 'bias': round(bias, 2), 'mae': round(mae, 2), 'by_depth': bins})
    rep['pass'] = bool(rmse <= 2.0 and te.sum() >= 50)
    if multi: depth = coef[0] * ratio + coef[1] * FB + coef[2] * FG + coef[3] * FR + coef[4]
    else: depth = m1 * ratio + m0
    depth[(depth < 0.3) | (depth > float(os.environ.get('SDB_MAXD', '20'))) | ~seen | ~np.isfinite(depth)] = np.nan
    if EM is not None: depth[np.isfinite(EM) & (EM > 30)] = np.nan  # μακριά στα βαθιά = θόρυβος, όχι βυθός
    lab, nl = ndimage.label(np.isfinite(depth))  # κρατάμε μόνο κομμάτια που ακουμπούν τη ζώνη της ακτής
    if nl:
        touch = np.unique(lab[ndimage.binary_dilation(land, iterations=6) & (lab > 0)])
        depth[~np.isin(lab, touch)] = np.nan
    if EM is not None:
        both = np.isfinite(depth) & np.isfinite(EM) & (EM > 2) & (EM < 20)
        if both.sum() > 100: rep['vs_emodnet'] = {'n': int(both.sum()), 'median_diff_m': round(float(np.median(depth[both] - EM[both])), 2)}
    rep['seen_cells'] = int(seen.sum()); rep['depth_cells'] = int(np.isfinite(depth).sum())
    # σημείο ελέγχου: Amphitheatre (visitcyprus: βάθος ως 18 m)
    try:
        ax, ay = wtr('EPSG:4326', crs, [32.31722], [35.07583]); c_, r_ = inv * (ax[0], ay[0]); rep['amphitheatre_m'] = None if not np.isfinite(depth[int(r_), int(c_)]) else round(float(depth[int(r_), int(c_)]), 1)
    except Exception: pass
    rep['seconds'] = round(time.time() - t0)
    log('Αποτέλεσμα:', json.dumps(rep, ensure_ascii=False))
    write(rep, depth, (X, D, te, m1, m0, (F @ coef[:-1] + coef[-1]) if multi else None), tr, crs)

def robust_multi(F, y):
    A = np.hstack([F, np.ones((len(F), 1))]); m = np.ones(len(y), bool)
    for _ in range(5):
        c = np.linalg.lstsq(A[m], y[m], rcond=None)[0]; r = y - A @ c; s = 1.4826 * np.median(np.abs(r[m] - np.median(r[m]))); m = np.abs(r) <= max(2.5 * s, 0.5)
    return c

def robust_fit(x, y):
    m = np.ones(len(x), bool)
    for _ in range(5):
        A = np.vstack([x[m], np.ones(m.sum())]).T; m1, m0 = np.linalg.lstsq(A, y[m], rcond=None)[0]
        r = y - (m1 * x + m0); s = 1.4826 * np.median(np.abs(r[m] - np.median(r[m])))
        m = np.abs(r) <= max(2.5 * s, 0.5)
    return float(m1), float(m0)

def export_app(rep, depth, tr, crs):
    """Για την εφαρμογή: πλέγμα WGS84 1/10800° (~10 m), PNG 8-bit γκρι, τιμή = βάθος×10 (0 = χωρίς τιμή, ως 25,5 m)."""
    from rasterio.warp import reproject, Resampling
    from rasterio.transform import from_origin
    from PIL import Image
    st = 1 / 10800.0; w = int(round((E - W) / st)); h = int(round((N - S) / st))
    dst = np.full((h, w), np.nan, 'float32')
    reproject(depth.astype('float32'), dst, src_transform=tr, src_crs=crs, dst_transform=from_origin(W, N, st, st), dst_crs='EPSG:4326', resampling=Resampling.bilinear, src_nodata=np.nan, dst_nodata=np.nan)
    v = np.where(np.isfinite(dst), np.clip(np.round(dst * 10), 1, 255), 0).astype('uint8')
    ys, xs = np.nonzero(v)
    if not len(ys): return
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1  # κόβουμε στο κομμάτι με τιμές
    v = v[y0:y1, x0:x1]; cid = os.environ.get('SDB_ID', AREA)
    d = os.path.join(os.path.dirname(__file__), '..', '..', 'sdb', os.environ.get('SDB_CC', 'cy')); os.makedirs(d, exist_ok=True)  # sdb-world: φάκελος χώρας (16/12: το makedirs ήταν μέσα στο σχόλιο → σφάλμα στα πρώτα κελιά νέας χώρας)
    Image.fromarray(v, 'L').save(os.path.join(d, cid + '.png'), optimize=True)
    meta = {'id': cid, 'n': N - y0 * st, 'w': W + x0 * st, 'st': st, 'px': [int(x1 - x0), int(y1 - y0)], 'rmse': rep.get('rmse'), 'by_depth': rep.get('by_depth'), 'bias': rep.get('bias'), 'scenes': rep.get('scenes'), 'test': rep.get('test')}
    json.dump(meta, open(os.path.join(d, cid + '.json'), 'w'))
    rep['app'] = meta

def write(rep, depth, fit, tr, crs):
    from PIL import Image, ImageDraw
    if depth is not None:
        cm = np.where(np.isfinite(depth), np.clip(depth * 100, 1, 65535), 0).astype('uint16')
        Image.fromarray(cm).save(os.path.join(OUT, 'depth_cm.png'))
        # προεπισκόπηση: 0 m ανοιχτό κυανό → 25 m σκούρο μπλε, γκρι = χωρίς τιμή
        v = np.clip(np.nan_to_num(depth, nan=-1) / 25.0, 0, 1); rgb = np.zeros(depth.shape + (3,), 'uint8')
        rgb[..., 0] = (180 * (1 - v)).astype('uint8'); rgb[..., 1] = (235 - 170 * v).astype('uint8'); rgb[..., 2] = (240 - 110 * v).astype('uint8')
        rgb[~np.isfinite(depth)] = (60, 60, 60)
        im = Image.fromarray(rgb); im.thumbnail((1400, 1400)); im.save(os.path.join(OUT, 'preview.png'), optimize=True)
        h, w = depth.shape; rep['shape'] = [h, w]; rep['transform'] = list(tr)[:6]; rep['crs'] = str(crs)
    if fit is not None:
        X, D, te, m1, m0, PM = fit
        im = Image.new('RGB', (600, 600), 'white'); d = ImageDraw.Draw(im)
        for x_, y_, t_ in zip(PM if PM is not None else m1 * X + m0, D, te):
            px, py = 40 + x_ / 25 * 540, 560 - y_ / 25 * 520
            d.point((px, py), fill=(220, 60, 40) if t_ else (40, 90, 200))
        d.line((40, 560, 580, 40), fill=(0, 0, 0)); d.text((45, 10), f"x=δορυφόρος, y=λέιζερ (0–25 m) · κόκκινο=έλεγχος RMSE {rep.get('rmse')} m", fill=(0, 0, 0))
        im.save(os.path.join(OUT, 'scatter.png'))
    if depth is not None and rep.get('pass'):
        export_app(rep, depth, tr, crs)
    json.dump(rep, open(os.path.join(OUT, 'report.json'), 'w'), ensure_ascii=False, indent=1)
    open(os.path.join(OUT, 'report.md'), 'w').write('# SDB ' + AREA + '\n\n```\n' + '\n'.join(LOG) + '\n```\n')

if __name__ == '__main__':
    try:
        main()
    except BaseException as ex:  # sdb-world 12/12: αναφορά με τον λόγο, για να φαίνεται χωρίς τα logs
        import traceback
        json.dump({'area': AREA, 'pass': False, 'error': (str(ex) or type(ex).__name__)[:300], 'trace': traceback.format_exc()[-800:], 'log': LOG[-15:]},
                  open(os.path.join(OUT, 'report.json'), 'w'), ensure_ascii=False, indent=1)
        raise
