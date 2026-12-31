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


def make_cells_cop(area):
    """23/12: για περιοχές εκτός EMODnet (Ερυθρά, Καραϊβική, Αυστραλία…): ρηχά 0,1–20 m από τα πακέτα Copernicus
    (depthpacks) + στεριά από τη μάσκα ξηράς global-land-mask. Ίδια κελιά 0,15° × 0,20°."""
    from PIL import Image
    from global_land_mask import globe
    S0, W0, N0, E0 = area['bbox']; pre = area['cc'] + '_'
    ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
    idx = json.load(open(os.path.join(ROOT, 'depthpacks', 'index.json')))
    out = []
    for t in idx['tiles']:
        c = t.get('cop')
        if not c or t['n'] <= S0 or t['s'] >= N0 or t['e'] <= W0 or t['w'] >= E0: continue
        a = np.array(Image.open(os.path.join(ROOT, c['file'])))
        la = round(t['s'], 2)
        while la < t['n'] - 1e-9:
            lo = round(t['w'], 2)
            while lo < t['e'] - 1e-9:
                if S0 <= la + DLA / 2 <= N0 and W0 <= lo + DLO / 2 <= E0:
                    r0 = int(max(0, (c['n'] - (la + DLA)) / c['sty'])); r1 = int(max(0, (c['n'] - la) / c['sty']))
                    c0 = int(max(0, (lo - c['w']) / c['stx'])); c1 = int(max(0, (lo + DLO - c['w']) / c['stx']))
                    sub = a[r0:r1, c0:c1]
                    shallow = int(((sub >= 1) & (sub <= 200)).sum())
                    if shallow > 20:
                        ys = np.linspace(la, la + DLA, 15); xs = np.linspace(lo, lo + DLO, 20)
                        X, Y = np.meshgrid(xs, ys); land = int(globe.is_land(Y.ravel(), X.ravel()).sum())
                        if land >= 3:
                            out.append({'id': (pre + f'{la:.2f}_{lo:.2f}').replace('.', 'p').replace('-', 'm'),
                                        'bbox': f'{la:.2f},{lo:.2f},{la + DLA:.2f},{lo + DLO:.2f}'})
                lo = round(lo + DLO, 2)
            la = round(la + DLA, 2)
    seen, uniq = set(), []
    for c in out:
        if c['id'] not in seen: seen.add(c['id']); uniq.append(c)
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
            cells = make_cells_cop(area) if area.get('src') == 'cop' else make_cells(area)
            json.dump(cells, open(cf, 'w'))
            print(cc, ': νέο σχέδιο,', len(cells), 'κελιά', flush=True)
        excl = area.get('exclude', [])  # 12/12: εφαρμόζεται και σε ήδη έτοιμο σχέδιο
        ctr = lambda c: [float(v) for v in c['bbox'].split(',')]
        cells = [c for c in cells if not any(b[0] <= (ctr(c)[0] + ctr(c)[2]) / 2 <= b[2] and b[1] <= (ctr(c)[1] + ctr(c)[3]) / 2 <= b[3] for b in excl)]
        if area.get('order') == 'south':  # 12/12 (Dinos «Οκ»): πρώτα τα νότια, καθαρά νερά
            cells = sorted(cells, key=lambda c: (ctr(c)[0], ctr(c)[1]))
        prog = load(os.path.join(d, 'progress.json'), {})
        todo = [c for c in cells if c['id'] not in prog]
        retry = [c for c in cells if prog.get(c['id'], {}).get('st') == 'err' and (prog[c['id']].get('try', 1) < 2 or (prog[c['id']].get('try', 1) < 3 and 'max() iterable' in (prog[c['id']].get('why') or '')))]  # 1/1/2027: μία ακόμη για τα «max() empty» που έγιναν πριν τη διόρθωση της 25/12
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
            if v.get('st') != 'fail': return False
            if v.get('try', 1) >= 2:  # 23/12 (Dinos «κάν' τα όλα»): ξανά κάθε 90 μέρες, μέχρι 4 φορές, με ό,τι νέο έχει βγει
                age = time.time() - time.mktime(time.strptime(v.get('t', '2000-01-01T00:00:00Z'), '%Y-%m-%dT%H:%M:%SZ'))
                if v.get('try', 1) >= 4 or age < 90 * 86400: return False
            r = v.get('rmse'); w = v.get('why') or ''
            return w in ('λίγα σημεία ελέγχου', 'χωρίς σημεία λέιζερ') or (isinstance(r, (int, float)) and r <= 3.0)
        cand = [c for c in cells if ok(c)]
        if not cand: continue
        pick = cand[:BATCH]; left = len(cand) - len(pick)
        print(cc, ': 2ο πέρασμα', len(pick), '· μένουν', left, flush=True)
        o = os.environ.get('GITHUB_OUTPUT')
        if o:
            with open(o, 'a') as f:
                f.write('cc=' + cc + '\n'); f.write('cells=' + json.dumps(pick) + '\n'); f.write('left=' + str(left) + '\n'); f.write('pass2=1\n'); f.write('dates=2023-05-15T00:00:00Z/' + time.strftime('%Y-%m-%dT00:00:00Z', time.gmtime()) + '\n')
        return
    # 27/12 (Dinos «να καλύψεις όλο τον κόσμο σιγά σιγά»): όταν τελειώσει η λίστα, προσθέτει μόνο του το επόμενο
    # τετράγωνο 10° × 10° με ακτή (από τα πακέτα Copernicus): πρώτα τα τροπικά/υποτροπικά (|πλάτος| < 35°, καθαρότερα νερά),
    # με τα περισσότερα ρηχά. Εξαιρεί ό,τι καλύπτουν ήδη οι περιοχές της λίστας. Μετά ξαναξεκινά τον κύκλο.
    nxt = next_world_block()
    if nxt:
        Q['areas'].append(nxt); json.dump(Q, open(os.path.join(HERE, 'queue.json'), 'w'), ensure_ascii=False, indent=1)
        print('νέα περιοχή κόσμου:', nxt['cc'], nxt['bbox'], flush=True)
        return main()
    o = os.environ.get('GITHUB_OUTPUT')
    if o:
        with open(o, 'a') as f: f.write('cc=\ncells=[]\nleft=0\n')
    print('όλες οι περιοχές τελείωσαν (και το 2ο πέρασμα)')


def next_world_block():
    ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
    try: idx = json.load(open(os.path.join(ROOT, 'depthpacks', 'index.json')))
    except Exception: return None
    have = {a['cc'] for a in Q['areas']}
    boxes = [a['bbox'] for a in Q['areas']]
    score = {}
    for t in idx['tiles']:
        c = t.get('cop')
        if not c or not c.get('shallow_10m'): continue
        cy, cx = t['s'] + 0.25, t['w'] + 0.25
        if any(b[0] <= cy <= b[2] and b[1] <= cx <= b[3] for b in boxes): continue  # ήδη σε περιοχή της λίστας
        k = (int((t['s'] + 90) // 10), int((t['w'] + 180) // 10)); score[k] = score.get(k, 0) + c['shallow_10m']
    cand = []
    for (i, j), v in score.items():
        S, W = i * 10 - 90, j * 10 - 180; cc = f'w{S:+d}{W:+d}'.replace('+', 'p').replace('-', 'm')
        if cc in have or v < 500: continue
        tropic = abs(S + 5) < 35
        cand.append((0 if tropic else (1 if abs(S + 5) < 60 else 2), -v, cc, [S, W, S + 10, W + 10]))
    if not cand: return None
    cand.sort(); _, v, cc, bb = cand[0]
    ex = [b for b in boxes if b[0] < bb[2] and b[2] > bb[0] and b[1] < bb[3] and b[3] > bb[1]]
    return {'cc': cc, 'name': f'Κόσμος {bb[0]}…{bb[2]}° πλάτος, {bb[1]}…{bb[3]}° μήκος', 'bbox': bb, 'src': 'cop',
            'exclude': ex, 'order': 'south', 'note': 'αυτόματα (Dinos 27/12 09:02 «όλο τον κόσμο σιγά σιγά»)'}


if __name__ == '__main__':
    main()
