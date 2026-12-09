#!/usr/bin/env python3
"""Σχέδιο κελιών SDB για την Κύπρο: πλέγμα 0,15° × 0,20°, κρατάμε όσα έχουν ακτή (EMODnet: στεριά και νερό 0–20 m)."""
import json, os, io, requests, numpy as np
S0, N0, W0, E0 = 34.50, 35.75, 32.20, 34.65
u = ('https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean'
     f'&subset=Lat({S0},{N0})&subset=Long({W0},{E0})&format=image/tiff')
r = requests.get(u, timeout=180); r.raise_for_status()
import rasterio
with rasterio.MemoryFile(r.content) as mf, mf.open() as src:
    a = src.read(1).astype('float32'); t = src.transform
cells = []
dla, dlo = 0.15, 0.20
la = S0
while la < N0 - 1e-9:
    lo = W0
    while lo < E0 - 1e-9:
        r0, c0 = ~t * (lo, la + dla); r1, c1 = ~t * (lo + dlo, la)
        sub = a[int(max(0, c0)):int(max(0, c1)), int(max(0, r0)):int(max(0, r1))]
        if sub.size:
            land = (sub >= 0).sum(); shallow = ((sub < 0) & (sub > -20)).sum()
            if land > 20 and shallow > 20:
                cells.append({'id': f'c{la:.2f}_{lo:.2f}'.replace('.', 'p'), 'bbox': f'{la:.2f},{lo:.2f},{la + dla:.2f},{lo + dlo:.2f}'})
        lo += dlo
    la += dla
cells.append({'id': 'latsi', 'bbox': '34.98,32.24,35.12,32.44'})  # 9/12: πιλότος Λατσί (πέρασε RMSE 1,8)· το μεγάλο κελί γύρω του δεν πέρασε
ONLY = [x for x in os.environ.get('SDB_ONLY', '').split(',') if x]
if ONLY: cells = [c for c in cells if c['id'] in ONLY]
print('κελιά με ακτή:', len(cells))
open(os.environ.get('GITHUB_OUTPUT', '/dev/stdout'), 'a').write('cells=' + json.dumps(cells) + '\n')
