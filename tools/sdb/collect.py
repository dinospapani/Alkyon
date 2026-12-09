#!/usr/bin/env python3
"""Ενώνει τα κελιά που πέρασαν σε sdb/cy/index.json (για την εφαρμογή) και γράφει σύνοψη."""
import json, glob, os
cells = []
for f in sorted(glob.glob('sdb/cy/*.json')):
    if f.endswith('index.json'): continue
    m = json.load(open(f)); cells.append({k: m[k] for k in ('id', 'n', 'w', 'st', 'px', 'rmse')})
json.dump({'v': 1, 'src': 'Sentinel-2 L2A (ESA/Copernicus) + ICESat-2 ATL24 (NASA)', 'unit': 'depth_dm', 'cells': cells}, open('sdb/cy/index.json', 'w'))
rows = []
for f in sorted(glob.glob('tools/sdb/out/*/report.json')):
    r = json.load(open(f)); rows.append(f"{r.get('area')}: {'ΠΕΡΝΑ' if r.get('pass') else 'όχι'} · RMSE {r.get('rmse')} · έλεγχος {r.get('test')} · λέιζερ {r.get('atl24_points')} · {r.get('by_depth')}")
open('tools/sdb/out/SUMMARY.md', 'w').write('# SDB Κύπρος\n\n' + '\n'.join('- ' + x for x in rows) + '\n')
print('\n'.join(rows)); print('στην εφαρμογή:', len(cells))
