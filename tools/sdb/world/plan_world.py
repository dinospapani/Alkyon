#!/usr/bin/env python3
"""Alkyon · SDB χώρα-χώρα (sdb-world, Dinos 9/12/2026 20:58).

1. Αν δεν υπάρχει ακόμα tools/sdb/world/<cc>/cells.json: φτιάχνει τα κελιά της περιοχής (0,15° × 0,20°, όπως η Κύπρος)
   από το EMODnet (στεριά + νερό 0–20 m μέσα στο κελί), σε κομμάτια 1° × 1° ώστε να μη ζητά τεράστιο αρχείο.
2. Διαλέγει την επόμενη παρτίδα (SDB_BATCH κελιά) που δεν έχει γίνει: πρώτα όσα δεν δοκιμάστηκαν, μετά όσα είχαν
   σφάλμα (όχι όσα απλώς δεν πέρασαν τον έλεγχο ακρίβειας), το πολύ 2 προσπάθειες ανά κελί.
3. Γράφει στο GITHUB_OUTPUT: cc, cells (JSON), left (πόσα μένουν μετά από αυτή την παρτίδα).
Δεν αγγίζει την εφαρμογή.
"""
import json, os, io, sys, time
import numpy as np, requests

HERE = os.path.dirname(os.path.abspath(__file__))
Q = json.load(open(os.path.join(HERE, 'queue.json')))
BATCH = int(os.environ.get('SDB_BATCH', '40'))
DLA, DLO = 0.15, 0.20


def emod_chunk(s, w, n, e):
    u = ('https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean'
         f'&subset=Lat({s},{n})&subset=Long({w},{e})&format=image/tiff')
    for k in range(4):
        try:
            r = requests.get(u, timeout=240); r.raise_for_status()
            import rasterio
            with rasterio.MemoryFile(r.content) as mf, mf.open() as src:
                return src.read(1).astype('float32'), src.transform
        except Exception as ex:
            print('EMODnet', s, w, 'προσπάθεια', k + 1, ex, flush=True); time.sleep(20 * (k + 1))
    return None, None


def make_cells(area):
    S0, W0, N0, E0 = area['bbox']
    pre = area['cc'] + '_'
    excl = area.get('exclude', [])  # [S,W,N,E] περιοχές που δεν θέλουμε (π.χ. ήδη έτοιμες)
    out = []
    la0 = S0
    while la0 < N0 - 1e-9:
        lo0 = W0
        while lo0 < E0 - 1e-9:
            la1, lo1 = min(N0, la0 + 1.05), min(E0, lo0 + 1.0)
            a, t = emod_chunk(round(la0, 4), round(lo0, 4), round(la1, 4), round(lo1, 4))
            if a is not None:
                la = la0
                while la < min(la0 + 1.0, N0) - 1e-9:
                    lo = lo0
                    while lo < lo1 - 1e-9:
                        c0, r0 = ~t * (lo, la + DLA); c1, r1 = ~t * (lo + DLO, la)
                        sub = a[int(max(0, r0)):int(max(0, r1)), int(max(0, c0)):int(max(0, c1))]
                        if sub.size:
                            land = int((sub >= 0).sum()); shallow = int(((sub < 0) & (sub > -20)).sum())
                            cx, cy = lo + DLO / 2, la + DLA / 2
                            skip = any(b[0] <= cy <= b[2] and b[1] <= cx <= b[3] for b in excl)
                            if land > 20 and shallow > 20 and not skip:
                                out.append({'id': (pre + f'{la:.2f}_{lo:.2f}').replace('.', 'p').replace('-', 'm'),
                                            'bbox': f'{la:.2f},{lo:.2f},{la + DLA:.2f},{lo + DLO:.2f}'})
                        lo += DLO
                    la += DLA
            lo0 += 1.0
        la0 += 1.0
    seen, uniq = set(), []
    for c in out:
        if c['id'] not in seen: seen.add(c['id']); uniq.append(c)
    uniq.sort(key=lambda c: (-float(c['bbox'].split(',')[0]), float(c['bbox'].split(',')[1])))
    return uniq


def load(p, d):
    try: return json.load(open(p))
    except Exception: return d


def main():
    for area in Q['areas']:
        cc = area['cc']; d = os.path.join(HERE, cc); os.makedirs(d, exist_ok=True)
        cf = os.path.join(d, 'cells.json')
        cells = load(cf, None)
        if cells is None:
            cells = make_cells(area)
            json.dump(cells, open(cf, 'w'))
            print(cc, ': νέο σχέδιο,', len(cells), 'κελιά', flush=True)
        excl = area.get('exclude', [])  # 12/12: εφαρμόζεται και σε ήδη έτοιμο σχέδιο
        ctr = lambda c: [float(v) for v in c['bbox'].split(',')]
        cells = [c for c in cells if not any(b[0] <= (ctr(c)[0] + ctr(c)[2]) / 2 <= b[2] and b[1] <= (ctr(c)[1] + ctr(c)[3]) / 2 <= b[3] for b in excl)]
        if area.get('order') == 'south':  # 12/12 (Dinos «Οκ»): πρώτα τα νότια, καθαρά νερά
            cells = sorted(cells, key=lambda c: (ctr(c)[0], ctr(c)[1]))
        prog = load(os.path.join(d, 'progress.json'), {})
        todo = [c for c in cells if c['id'] not in prog]
        retry = [c for c in cells if prog.get(c['id'], {}).get('st') == 'err' and prog[c['id']].get('try', 1) < 2]
        pick = (todo + retry)[:BATCH]
        if not pick:
            print(cc, ': τελείωσε', flush=True); continue
        left = len(todo) + len(retry) - len(pick)
        print(cc, ': παρτίδα', len(pick), '· μένουν μετά', left, flush=True)
        o = os.environ.get('GITHUB_OUTPUT')
        if o:
            with open(o, 'a') as f:
                f.write('cc=' + cc + '\n'); f.write('cells=' + json.dumps(pick) + '\n'); f.write('left=' + str(left) + '\n')
        return
    # 19/12 (Dinos «θα τα ξαναπεράσεις;»): δεύτερο πέρασμα για κελιά που ΣΧΕΔΟΝ πέρασαν — λίγα σημεία ελέγχου, χωρίς λέιζερ,
    # ή RMSE ≤ 3 m — με περισσότερες και νεότερες λήψεις (καλοκαίρια 2023–2026) και ό,τι νέο λέιζερ έβγαλε η NASA. Μία φορά ανά κελί.
    for area in Q['areas']:
        cc = area['cc']; d = os.path.join(HERE, cc)
        cells = load(os.path.join(d, 'cells.json'), None) or []
        prog = load(os.path.join(d, 'progress.json'), {})
        def ok(c):
            v = prog.get(c['id'], {})
            if v.get('st') != 'fail' or v.get('try', 1) >= 2: return False
            r = v.get('rmse'); w = v.get('why') or ''
            return w in ('λίγα σημεία ελέγχου', 'χωρίς σημεία λέιζερ') or (isinstance(r, (int, float)) and r <= 3.0)
        cand = [c for c in cells if ok(c)]
        if not cand: continue
        pick = cand[:BATCH]; left = len(cand) - len(pick)
        print(cc, ': 2ο πέρασμα', len(pick), '· μένουν', left, flush=True)
        o = os.environ.get('GITHUB_OUTPUT')
        if o:
            with open(o, 'a') as f:
                f.write('cc=' + cc + '\n'); f.write('cells=' + json.dumps(pick) + '\n'); f.write('left=' + str(left) + '\n'); f.write('pass2=1\n')
        return
    o = os.environ.get('GITHUB_OUTPUT')
    if o:
        with open(o, 'a') as f: f.write('cc=\ncells=[]\nleft=0\n')
    print('όλες οι περιοχές τελείωσαν (και το 2ο πέρασμα)')


if __name__ == '__main__':
    main()
