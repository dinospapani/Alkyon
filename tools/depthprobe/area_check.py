#!/usr/bin/env python3
"""Alkyon · βήμα 3 του πλάνου claude/alkyon-depth-packs-plan-2026-12-13.md (Dinos 13/12 «Ναι»):
έλεγχος ακρίβειας Ρόδου + Κρήτης με το λέιζερ NASA ATL24, ίδια μέθοδος με την Κύπρο (cy_compare.py).
Πηγές: δικό μας SDB (sdb/gr, sdb/cy) · EMODnet · Copernicus παράκτιο. Δεν αλλάζει τίποτα στην εφαρμογή.
Έξοδος: tools/depthprobe/out/grcheck/ report.json, report.md, <περιοχή>.png"""
import os, sys, json, glob, math, importlib, time
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/depthprobe'); sys.path.insert(0, 'tools/sdb')
import cy_compare as C

for f in glob.glob('sdb/*/index.json'):
    if f.startswith('sdb/cy'): continue
    cc = f.split('/')[1]
    for c in json.load(open(f))['cells']:
        C.SDB.append((c, np.array(Image.open(f"sdb/{cc}/{c['id']}.png").convert('L')).astype('float32') / 10.0))
C.log('κελιά SDB φορτωμένα:', len(C.SDB))

# μικρές παράκτιες περιοχές (S, W, N, E): τα μέρη των screenshots (Ρόδος, Κρήτη), ακτές από διάφορες πλευρές
SETS = {
    'gr': {  # 13/12: τα μέρη των screenshots (Ρόδος, Κρήτη)
        'rhodes_city':     (36.40, 28.15, 36.47, 28.26),
        'rhodes_lindos':   (36.04, 28.03, 36.12, 28.13),
        'rhodes_kamiros':  (36.29, 27.88, 36.37, 27.99),
        'crete_heraklion': (35.30, 25.05, 35.40, 25.25),
        'crete_chania':    (35.48, 23.75, 35.58, 23.98),
        'crete_ierapetra': (34.97, 25.65, 35.04, 25.85),
        'crete_elafonisi': (35.22, 23.50, 35.32, 23.60)},
    'med': {  # 13/12 14:40: έλεγχος Copernicus έξω από την Ελλάδα
        'malta_stpauls':    (35.87, 14.35, 35.97, 14.50),
        'sicily_trapani':   (38.00, 12.40, 38.10, 12.60),
        'mallorca_alcudia': (39.78, 3.05, 39.88, 3.20),
        'mallorca_palma':   (39.45, 2.60, 39.55, 2.80),
        'spain_cabodegata': (36.70, -2.20, 36.80, -2.05),
        'turkey_kemer':     (36.55, 30.52, 36.65, 30.62),
        'croatia_split':    (43.35, 16.35, 43.50, 16.55),
        'croatia_zadar':    (44.05, 15.15, 44.15, 15.30),
        'tunisia_djerba':   (33.70, 10.75, 33.90, 11.05)},
}
SET = (open('tools/depthprobe/RUN.md').readline().split() + ['gr'])[1] if os.path.exists('tools/depthprobe/RUN.md') else 'gr'
SET = SET if SET in SETS else 'gr'
AREAS = SETS[SET]
OUT = f'tools/depthprobe/out/{SET}check'; os.makedirs(OUT, exist_ok=True); C.OUT = OUT
METH = ['sdb', 'emodnet', 'copernicus']
NM = {'sdb': 'δικό μας SDB', 'emodnet': 'EMODnet', 'copernicus': 'Copernicus παράκτιο'}

def main():
    sdbmod = importlib.import_module('sdb'); REP = {'_t': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}
    try: C.cop_find()
    except Exception as ex: C.log('Copernicus describe σφάλμα', ex); C.COP['datasets'] = []
    C.COP['datasets'] = sorted(C.COP.get('datasets') or [], key=lambda d: 0 if 'comp' in d else 1)
    for a, bb in AREAS.items():
        S, W, N, E = bb; C.log('==', a, bb)
        try:
            sdbmod.S, sdbmod.W, sdbmod.N, sdbmod.E = S, W, N, E
            P = sdbmod.atl24_points()
            if P is None or not len(P): REP[a] = {'error': 'χωρίς σημεία λέιζερ ATL24'}; continue
            key = np.round(P[:, 0] / 9e-5).astype(np.int64) * 100000 + np.round(P[:, 1] / 1.1e-4).astype(np.int64)
            u, inv = np.unique(key * 1000 + P[:, 3].astype(np.int64) % 1000, return_inverse=True)
            n = np.bincount(inv); la = np.bincount(inv, P[:, 0]) / n; lo = np.bincount(inv, P[:, 1]) / n; d = np.bincount(inv, P[:, 2]) / n
            m = (d > 0.3) & (d < 40); la, lo, d = la[m], lo[m], d[m]
            ef, eg = C.emod(bb); ze = -ef(la, lo)
            ok = ~(np.isfinite(ze) & (ze > 60)); C.log(a, 'σημεία λέιζερ', int(len(d)), '→ μετά το φίλτρο', int(ok.sum()))
            la, lo, d, ze = la[ok], lo[ok], d[ok], ze[ok]
            zs = C.sdb_at(la, lo); zc = np.full(d.shape, np.nan); cg = None
            try:
                if C.COP['datasets']: cg = C.cop_grid(bb); zc = C.cop_fn(cg)(la, lo)
            except Exception as ex: C.log('Copernicus', a, ex)
            REP[a] = {'bbox': bb, 'points': int(len(d)), 'sdb': C.stats(zs, d), 'emodnet': C.stats(ze, d), 'copernicus': C.stats(zc, d)}
            C.log(a, json.dumps(REP[a], ensure_ascii=False))
            try: C.plot(a, bb, eg, cg, (la, lo))
            except Exception as ex: C.log('εικόνα', a, ex)
        except Exception as ex:
            REP[a] = {'error': str(ex)[:300]}; C.log('σφάλμα', a, ex)
    REP['_copernicus'] = {k: v for k, v in C.COP.items()}
    bands = [f'{lo}-{hi}' for lo, hi in C.BANDS]
    PRE = sorted({a.split('_')[0] for a in AREAS})
    for grp, pre in [('_' + x, x + '_') for x in PRE] + [('_all', '')]:
        tot = {}
        for meth in METH:
            tot[meth] = {}
            for b in bands:
                xs = [REP[a][meth][b] for a in AREAS if a.startswith(pre) and 'error' not in REP.get(a, {}) and b in REP[a][meth]]
                if not xs: continue
                nt = sum(x['n_truth'] for x in xs); nc = sum(round(x['n_truth'] * x['cov']) for x in xs)
                rr = [(round(x['n_truth'] * x['cov']), x['rmse']) for x in xs if 'rmse' in x]
                o = {'n_truth': nt, 'cov': round(nc / max(1, nt), 2)}
                if rr and sum(r[0] for r in rr): o['rmse'] = round(math.sqrt(sum(r[0] * r[1] ** 2 for r in rr) / sum(r[0] for r in rr)), 2)
                tot[meth][b] = o
        REP[grp] = tot
    json.dump(REP, open(f'{OUT}/report.json', 'w'), ensure_ascii=False, indent=1, default=str)
    L = [f'# {"Ρόδος + Κρήτη" if SET == "gr" else "Μεσόγειος εκτός Ελλάδας"} · σύγκριση πηγών βάθους με το λέιζερ NASA ATL24', '',
         f"Copernicus: dataset `{C.COP.get('dataset')}`, μεταβλητή `{C.COP.get('var')}`", '',
         'Σε κάθε κελί: **RMSE σε m** · (κάλυψη: % των σημείων λέιζερ όπου η πηγή δίνει βάθος)', '']
    TIT = {'_all': 'Σύνολο'}
    for a in ['_all'] + ['_' + x for x in PRE] + list(AREAS):
        r = REP.get(a, {})
        if 'error' in r: L.append(f'## {a}: {r["error"]}'); L.append(''); continue
        L.append(f'## {TIT.get(a, a)}' + (f" ({r.get('points')} σημεία λέιζερ)" if 'points' in r else ''))
        L.append('| ζώνη | ' + ' | '.join(NM[m] for m in METH) + ' |'); L.append('|---|---|---|---|')
        for b in bands:
            row = [b + ' m']
            for meth in METH:
                s = r.get(meth, {}).get(b)
                row.append('—' if not s else (f"{s['rmse']} ({int(s['cov'] * 100)}%)" if 'rmse' in s else f"— ({int(s['cov'] * 100)}%)"))
            L.append('| ' + ' | '.join(row) + ' |')
        L.append('')
    open(f'{OUT}/report.md', 'w').write('\n'.join(L)); open(f'{OUT}/log.txt', 'w').write('\n'.join(C.LOG)); print('\n'.join(L))

if __name__ == '__main__':
    main()
