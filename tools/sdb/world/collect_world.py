#!/usr/bin/env python3
"""Alkyon · SDB χώρα-χώρα: μετά από κάθε παρτίδα ενημερώνει την πρόοδο, το index της χώρας και τη σύνοψη.
Είσοδος: SDB_CC, SDB_CELLS (JSON της παρτίδας). Διαβάζει tools/sdb/out/<id>/report.json και sdb/<cc>/<id>.json.
Κατάσταση κελιού: pass (μπήκε) · fail (δεν πέρασε τον έλεγχο ακρίβειας ή δεν έχει δεδομένα) · err (σφάλμα, ξαναδοκιμή μία φορά).
"""
import json, os, glob, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
cc = os.environ['SDB_CC']; batch = json.loads(os.environ.get('SDB_CELLS', '[]'))
d = os.path.join(HERE, cc); os.makedirs(d, exist_ok=True)
pf = os.path.join(d, 'progress.json')
try: prog = json.load(open(pf))
except Exception: prog = {}
now = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
for c in batch:
    cid = c['id']; rp = os.path.join(ROOT, 'tools', 'sdb', 'out', cid, 'report.json'); prev = prog.get(cid, {})
    tr = prev.get('try', 0) + 1
    if os.path.exists(rp):
        try: r = json.load(open(rp))
        except Exception: r = {}
        app = os.path.exists(os.path.join(ROOT, 'sdb', cc, cid + '.json'))
        if r.get('error'):
            prog[cid] = {'st': 'err', 'why': r['error'][:160], 'try': tr, 't': now}
        else:
            st = 'pass' if (r.get('pass') and app) else 'fail'
            why = None if st == 'pass' else ('χωρίς σημεία λέιζερ' if not r.get('atl24_points') else (f"RMSE {r.get('rmse')} > 2 m" if r.get('rmse') and r.get('rmse') > 2 else 'λίγα σημεία ελέγχου'))
            prog[cid] = {'st': st, 'rmse': r.get('rmse'), 'why': why, 'try': tr, 't': now}
    else:
        prog[cid] = {'st': 'err', 'try': tr, 't': now}
json.dump(prog, open(pf, 'w'), indent=0, sort_keys=True)

os.makedirs(os.path.join(ROOT, 'sdb', cc), exist_ok=True)
cells = []
for f in sorted(glob.glob(os.path.join(ROOT, 'sdb', cc, '*.json'))):
    if f.endswith('index.json'): continue
    m = json.load(open(f)); cells.append({k: m[k] for k in ('id', 'n', 'w', 'st', 'px', 'rmse')})
json.dump({'v': 1, 'cc': cc, 'src': 'Sentinel-2 L2A (ESA/Copernicus) + ICESat-2 ATL24 (NASA)', 'unit': 'depth_dm', 'cells': cells},
          open(os.path.join(ROOT, 'sdb', cc, 'index.json'), 'w'))

try:  # 16/12: χωρίς τα κελιά που εξαιρέσαμε (π.χ. Μαρμαράς), για να μη φαίνονται σαν να λείπουν
    _cl = json.load(open(os.path.join(d, 'cells.json'))); _cl = _cl['cells'] if isinstance(_cl, dict) else _cl
    _ex = next((a.get('exclude', []) for a in json.load(open(os.path.join(ROOT, 'tools/sdb/world/queue.json')))['areas'] if a['cc'] == cc), [])
    def _in(c):
        b = [float(v) for v in c['bbox'].split(',')]; la, lo = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        return any(e[0] <= la <= e[2] and e[1] <= lo <= e[3] for e in _ex)
    total = sum(1 for c in _cl if not _in(c)); _keep = {c['id'] for c in _cl if not _in(c)}
except Exception: total = 0; _keep = None
if _keep is not None: prog_v = {k: v for k, v in prog.items() if k in _keep}
else: prog_v = prog
n = {k: sum(1 for v in prog_v.values() if v.get('st') == k) for k in ('pass', 'fail', 'err')}
rm = sorted(v['rmse'] for v in prog.values() if v.get('st') == 'pass' and isinstance(v.get('rmse'), (int, float)))
line = (f"{cc}: {len(prog_v)}/{total} κελιά δοκιμάστηκαν · {n['pass']} πέρασαν · {n['fail']} όχι · {n['err']} σφάλμα"
        + (f" · RMSE {rm[0]}–{rm[-1]} m" if rm else ''))
st = {'cc': cc, 'total': total, 'done': len(prog_v), 'pass': n['pass'], 'fail': n['fail'], 'err': n['err'], 'updated': now, 'line': line}
json.dump(st, open(os.path.join(d, 'status.json'), 'w'), ensure_ascii=False)
with open(os.path.join(HERE, 'LOG.md'), 'a') as f: f.write(f'- {now} · παρτίδα {len(batch)} · {line}\n')
print(line)
