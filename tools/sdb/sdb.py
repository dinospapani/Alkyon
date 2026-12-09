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
S, W, N, E = AREAS[AREA]
OUT = os.path.join(os.path.dirname(__file__), 'out', AREA); os.makedirs(OUT, exist_ok=True)
TOKEN = os.environ.get('EARTHDATA_TOKEN', '').strip()
LOG = []
def log(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); LOG.append(s)

# ---------- 1. Sentinel-2 ----------
def s2_items():
    body = {'collections': ['sentinel-2-l2a'], 'bbox': [W, S, E, N], 'limit': 100,
            'datetime': '2023-05-15T00:00:00Z/2025-10-15T00:00:00Z',
            'query': {'eo:cloud_cover': {'lt': 5}}}
    r = requests.post('https://earth-search.aws.element84.com/v1/search', json=body, timeout=60); r.raise_for_status()
    it = [f for f in r.json()['features'] if 5 <= int(f['properties']['datetime'][5:7]) <= 10]
    # ένα μόνο πλακίδιο MGRS (το συχνότερο) για ίδια γεωμετρία
    from collections import Counter
    tiles = Counter(f['properties'].get('grid:code') or f['properties'].get('s2:mgrs_tile') for f in it)
    log('S2: λήψεις', len(it), 'πλακίδια', dict(tiles))
    best = tiles.most_common(1)[0][0]
    it = [f for f in it if (f['properties'].get('grid:code') or f['properties'].get('s2:mgrs_tile')) == best]
    it.sort(key=lambda f: f['properties']['eo:cloud_cover'])
    return it[:int(os.environ.get('SDB_MAX_SCENES', '14'))]

def s2_composite(items):
    import rasterio
    from rasterio.warp import transform_bounds
    from rasterio.windows import from_bounds
    blues, greens, ref = [], [], None
    for f in items:
        a = f['assets']; p = f['properties']
        try:
            with rasterio.open(a['blue']['href']) as src:
                bb = transform_bounds('EPSG:4326', src.crs, W, S, E, N)
                win = from_bounds(*bb, transform=src.transform).round_offsets().round_lengths()
                b = src.read(1, window=win).astype('float32'); tr = src.window_transform(win); crs = src.crs
            with rasterio.open(a['green']['href']) as src:
                g = src.read(1, window=win).astype('float32')
            with rasterio.open(a['scl']['href']) as src:  # 20 m → ξαναδειγματοληψία στα 10 m
                win20 = from_bounds(*bb, transform=src.transform).round_offsets().round_lengths()
                scl = src.read(1, window=win20, out_shape=b.shape, resampling=rasterio.enums.Resampling.nearest)
        except Exception as e:
            log('S2: παράλειψη', p.get('s2:product_uri', f['id']), e); continue
        off = 0.0 if p.get('earthsearch:boa_offset_applied') else (-1000.0 if float(p.get('s2:processing_baseline', '0') or 0) >= 4 else 0.0)
        b = (b + off) / 10000.0; g = (g + off) / 10000.0
        m = (scl == 6) & (b > 0) & (g > 0)
        b[~m] = np.nan; g[~m] = np.nan
        if ref is None: ref = (tr, crs, b.shape)
        elif b.shape != ref[2]: log('S2: άλλο σχήμα, παράλειψη'); continue
        blues.append(b); greens.append(g)
        log('S2:', f['id'], 'σύννεφα', p['eo:cloud_cover'], 'νερό', int(m.sum()))
    B = np.nanmedian(np.stack(blues), 0); G = np.nanmedian(np.stack(greens), 0)
    return B, G, ref, len(blues)

# ---------- 2. ATL24 ----------
def atl24_points():
    if not TOKEN:
        log('ATL24: δεν υπάρχει EARTHDATA_TOKEN'); return None
    hdr = {'Authorization': 'Bearer ' + TOKEN}
    q = {'short_name': 'ATL24', 'bounding_box': f'{W},{S},{E},{N}', 'page_size': 200}
    r = requests.get('https://cmr.earthdata.nasa.gov/search/granules.json', params=q, timeout=60); r.raise_for_status()
    ents = r.json()['feed']['entry']; log('ATL24: granules', len(ents))
    import h5py
    pts = []  # lat, lon, depth, track id
    shown = False
    for k, e in enumerate(ents[:int(os.environ.get('SDB_MAX_GRANULES', '40'))]):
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

# ---------- 3. Stumpf + έλεγχος ----------
def main():
    t0 = time.time()
    items = s2_items(); B, G, (tr, crs, shp), ns = s2_composite(items)
    n = 1000.0
    with np.errstate(invalid='ignore', divide='ignore'):
        ratio = np.log(n * B) / np.log(n * G)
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
    X = ratio.ravel()[K]; ok = np.isfinite(X) & (D > 0.5) & (D < 25)
    K, D, TR, X = K[ok], D[ok], TR[ok], X[ok]
    log('Κελιά με λέιζερ και δορυφόρο:', len(K), 'τροχιές', len(set(TR.tolist())))
    tracks = sorted(set(TR.tolist())); rng = np.random.default_rng(7); rng.shuffle(tracks)
    test_t = set(tracks[::2]); te = np.array([t in test_t for t in TR]); trn = ~te
    if trn.sum() < 30 or te.sum() < 30:
        te = (np.arange(len(K)) % 3 == 0); trn = ~te; log('Λίγες τροχιές: έλεγχος με τυχαίο 1/3 των κελιών (πιο αισιόδοξος).')
    m1, m0 = robust_fit(X[trn], D[trn])
    pred = m1 * X[te] + m0; err = pred - D[te]
    rmse = float(np.sqrt(np.mean(err ** 2))); bias = float(np.mean(err)); mae = float(np.mean(np.abs(err)))
    bins = {}
    for lo_, hi_ in [(0, 5), (5, 10), (10, 15), (15, 25)]:
        mm = (D[te] >= lo_) & (D[te] < hi_)
        if mm.sum() >= 10: bins[f'{lo_}-{hi_}'] = {'n': int(mm.sum()), 'rmse': round(float(np.sqrt(np.mean(err[mm] ** 2))), 2)}
    rep.update({'m1': m1, 'm0': m0, 'train': int(trn.sum()), 'test': int(te.sum()), 'rmse': round(rmse, 2), 'bias': round(bias, 2), 'mae': round(mae, 2), 'by_depth': bins})
    rep['pass'] = bool(rmse <= 2.0 and te.sum() >= 50)
    depth = m1 * ratio + m0; depth[(depth < 0.3) | (depth > 25) | ~np.isfinite(depth)] = np.nan
    # σημείο ελέγχου: Amphitheatre (visitcyprus: βάθος ως 18 m)
    try:
        ax, ay = wtr('EPSG:4326', crs, [32.31722], [35.07583]); c_, r_ = inv * (ax[0], ay[0]); rep['amphitheatre_m'] = None if not np.isfinite(depth[int(r_), int(c_)]) else round(float(depth[int(r_), int(c_)]), 1)
    except Exception: pass
    rep['seconds'] = round(time.time() - t0)
    log('Αποτέλεσμα:', json.dumps(rep, ensure_ascii=False))
    write(rep, depth, (X, D, te, m1, m0), tr, crs)

def robust_fit(x, y):
    m = np.ones(len(x), bool)
    for _ in range(5):
        A = np.vstack([x[m], np.ones(m.sum())]).T; m1, m0 = np.linalg.lstsq(A, y[m], rcond=None)[0]
        r = y - (m1 * x + m0); s = 1.4826 * np.median(np.abs(r[m] - np.median(r[m])))
        m = np.abs(r) <= max(2.5 * s, 0.5)
    return float(m1), float(m0)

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
        X, D, te, m1, m0 = fit
        im = Image.new('RGB', (600, 600), 'white'); d = ImageDraw.Draw(im)
        for x_, y_, t_ in zip(m1 * X + m0, D, te):
            px, py = 40 + x_ / 25 * 540, 560 - y_ / 25 * 520
            d.point((px, py), fill=(220, 60, 40) if t_ else (40, 90, 200))
        d.line((40, 560, 580, 40), fill=(0, 0, 0)); d.text((45, 10), f"x=δορυφόρος, y=λέιζερ (0–25 m) · κόκκινο=έλεγχος RMSE {rep.get('rmse')} m", fill=(0, 0, 0))
        im.save(os.path.join(OUT, 'scatter.png'))
    json.dump(rep, open(os.path.join(OUT, 'report.json'), 'w'), ensure_ascii=False, indent=1)
    open(os.path.join(OUT, 'report.md'), 'w').write('# SDB ' + AREA + '\n\n```\n' + '\n'.join(LOG) + '\n```\n')

if __name__ == '__main__':
    main()
