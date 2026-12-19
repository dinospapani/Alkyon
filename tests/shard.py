"""Alkyon · ci-shards (6/12/2026): τρέχει ΕΝΑ ΚΟΜΜΑΤΙ του tests/run.py, ώστε το CI να τρέχει τα κομμάτια παράλληλα.

Το run.py ΔΕΝ αλλάζει. Το shard.py το χωρίζει σε ενότητες (κάθε `print('# …')`), βρίσκει ποιες ενότητες
χρειάζονται ονόματα που ορίζει μια προηγούμενη (τις κρατά μαζί), μοιράζει τις ομάδες σε N κομμάτια με βάση
τους χρόνους του CI (tests/shard-times.json) και τρέχει μόνο τις ενότητες του κομματιού του.
Οι γραμμές που δεν ανήκουν στο κομμάτι γίνονται κενές, άρα οι αριθμοί γραμμής στα σφάλματα μένουν ίδιοι με το run.py.

Χρήση:
  python tests/shard.py --shard 0 --of 4 [--out shard-0.json]   τρέχει το κομμάτι 0 από 4
  python tests/shard.py --list --of 4                            δείχνει τον χωρισμό
  python tests/shard.py --verify shard-*.json [--times-out t.json] κάθε ενότητα έτρεξε ακριβώς μία φορά; σύνολο ok/fail; χρόνοι
  python tests/shard.py --times job.log                          ξαναγράφει το shard-times.json από log του CI
  python tests/shard.py --match 'ραντάρ|m-fc' --out /tmp/x.json  μόνο οι ενότητες που ταιριάζουν (tools/pre-push.sh)

Ασφάλεια: αν μια ενότητα λείπει ή τρέξει δύο φορές, το --verify βγαίνει με 1 (CI κόκκινο).
"""
import ast, json, os, re, sys, textwrap

HERE = os.path.dirname(os.path.abspath(__file__))
RUN = os.path.join(HERE, 'run.py')
TIMES = os.path.join(HERE, 'shard-times.json')
DEFAULT_SEC = 15


def load():
    return open(RUN, encoding='utf-8').read().split('\n')


def title_of(line):
    m = re.search(r"print\('# ([^']*)'", line)
    return (m.group(1) if m else line.strip())[:70]


def sections(lines):
    """Επιστρέφει (common, secs, summary): common = γραμμές που τρέχουν πάντα,
    secs = [{id,title,lines:[i..], body:bool}], summary = γραμμές της τελικής σύνοψης."""
    W = next(i for i, l in enumerate(lines) if l.startswith('with sync_playwright() as p:'))
    L = W + 1
    assert 'p.chromium.launch' in lines[L], 'run.py: η γραμμή μετά το with δεν είναι το launch'
    E = next(i for i in range(L + 1, len(lines)) if lines[i] and not lines[i].startswith((' ', '#')))
    S = next(i for i in range(len(lines) - 1, -1, -1) if lines[i].startswith("print('\\n%d ok"))
    secs = []
    common = set(range(0, L + 1))
    # προ-with: μόνο η ενότητα «syntax» (από το print ως την επόμενη def) είναι ενότητα· τα υπόλοιπα είναι κοινά
    sx = next((i for i in range(W) if lines[i].startswith("print('# ")), None)
    if sx is not None:
        ex = next(i for i in range(sx + 1, W) if lines[i].startswith('def '))
        while ex - 1 > sx and (not lines[ex - 1].strip() or lines[ex - 1].startswith('#')):
            ex -= 1
        secs.append({'title': title_of(lines[sx]), 'lines': list(range(sx, ex)), 'body': False})
        common -= set(range(sx, ex))
    # μέσα στο with: χωρισμός στα `    print('# `
    starts = [i for i in range(L + 1, E) if lines[i].startswith("    print('# ")]
    cuts = [L + 1] + starts + [E]
    for a, z in zip(cuts, cuts[1:]):
        if z <= a:
            continue
        t = title_of(lines[a]) if a in starts else 'pages'
        secs.append({'title': t, 'lines': list(range(a, z)), 'body': True})
    # μετά το with ως πριν τη σύνοψη: χωρισμός στα `print('# `
    pstarts = [i for i in range(E, S) if lines[i].startswith("print('# ")]
    pcuts = [E] + pstarts + [S]
    for a, z in zip(pcuts, pcuts[1:]):
        if z <= a:
            continue
        if a not in pstarts and not any(lines[i].strip() and not lines[i].startswith('#') for i in range(a, z)):
            common |= set(range(a, z))
            continue
        secs.append({'title': title_of(lines[a]) if a in pstarts else 'post', 'lines': list(range(a, z)), 'body': False})
    summary = list(range(S, len(lines)))
    for k, s in enumerate(secs):
        s['id'] = '%03d %s' % (k, s['title'])
    return sorted(common), secs, summary


def names(src):
    """(ορισμένα, χρησιμοποιούμενα) ονόματα ενός κομματιού κώδικα· None αν δεν διαβάζεται μόνο του."""
    try:
        tree = ast.parse(textwrap.dedent(src))
    except SyntaxError:
        return None
    st, ld = set(), set()
    imp = {}
    for n in ast.walk(tree):
        if isinstance(n, ast.Name):
            (st if isinstance(n.ctx, (ast.Store, ast.Del)) else ld).add(n.id)
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            st.add(n.name)
        elif isinstance(n, ast.Import):
            for a in n.names:
                k = (a.asname or a.name).split('.')[0]
                st.add(k)
                imp[k] = (a.name if a.asname else a.name.split('.')[0], None)
        elif isinstance(n, ast.ImportFrom):
            for a in n.names:
                k = a.asname or a.name
                st.add(k)
                if n.module and not n.level:
                    imp[k] = (n.module, a.name)
        elif isinstance(n, ast.arg):
            st.add(n.arg)
        elif isinstance(n, ast.ExceptHandler) and n.name:
            st.add(n.name)
        elif isinstance(n, (ast.Global, ast.Nonlocal)):
            st.update(n.names)
    return st, ld, imp


def groups(lines, common, secs):
    """Ενώνει ενότητες που χρησιμοποιούν ονόματα που ορίζει μια προηγούμενη ενότητα (όχι το κοινό κομμάτι)."""
    base = names('\n'.join(lines[i] for i in common if not lines[i].startswith('with ') and 'p.chromium.launch' not in lines[i])) or (set(), set(), {})
    common_def = base[0] | {'p', 'b'}
    pre = {}  # ονόματα που μια ενότητα παίρνει από import άλλης: φορτώνονται από πριν σε κάθε κομμάτι (όχι δέσιμο ενοτήτων)
    par = list(range(len(secs)))

    def find(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x

    defined_by = {}
    prev_unparsed = None
    for k, s in enumerate(secs):
        nm = names('\n'.join(lines[i] for i in s['lines']))
        if nm is None:  # δεν διαβάζεται μόνο του → μένει με την προηγούμενη (ασφαλές)
            if k:
                par[find(k)] = find(k - 1)
            continue
        st, ld, imp = nm
        for n in ld - st - common_def:
            if n in defined_by:
                j, how = defined_by[n]
                if how:
                    pre[n] = how
                else:
                    par[find(k)] = find(j)
        for n in st - common_def:
            defined_by[n] = (k, imp.get(n))
    out = {}
    for k in range(len(secs)):
        out.setdefault(find(k), []).append(k)
    return list(out.values()), pre


def plan(n):
    lines = load()
    common, secs, summary = sections(lines)
    tm = json.load(open(TIMES, encoding='utf-8')) if os.path.exists(TIMES) else {}

    def dur(s):
        return tm.get(s['title'][:40], DEFAULT_SEC)

    gs, pre = groups(lines, common, secs)
    gs.sort(key=lambda g: -sum(dur(secs[k]) for k in g))
    bins = [[0, []] for _ in range(n)]
    for g in gs:
        b = min(bins, key=lambda x: x[0])
        b[0] += sum(dur(secs[k]) for k in g)
        b[1].extend(g)
    return lines, common, secs, summary, [(t, sorted(ks)) for t, ks in bins], gs, pre


def run_shard(k, n, out, match=None):
    lines, common, secs, summary, bins, gs, pre = plan(n)
    keep = set(common) | set(summary)
    if match:   # m-ci-speed-a (σημείο 9): μόνο οι ενότητες που ταιριάζουν (μαζί με όσες χρειάζονται), για τον τοπικό έλεγχο πριν το push
        rx = re.compile(match, re.I)
        mine = sorted({i for g in gs if any(rx.search(secs[j]['title']) for j in g) for i in g})
        bins = [(sum(15 for _ in mine), mine)]; k = 0; n = 1
        if not mine:
            print('καμία ενότητα δεν ταιριάζει με', match); sys.exit(2)
    else:
        mine = bins[k][1]
    for i in mine:
        keep |= set(secs[i]['lines'])
    src = [l if i in keep else '' for i, l in enumerate(lines)]
    # m-ci-speed-b (σημείο 3): χρόνος κάθε ενότητας (σημάδι στην ίδια γραμμή με το print('# …'), άρα οι αριθμοί γραμμής μένουν ίδιοι)
    for i in mine:
        a = secs[i]['lines'][0]
        if src[a].lstrip().startswith("print('# "):
            ind = src[a][:len(src[a]) - len(src[a].lstrip())]
            src[a] = ind + '_shT(%r); ' % secs[i]['title'][:40] + src[a].lstrip()
    ids = [secs[i]['id'] for i in mine]
    S = summary[0]
    hook = ("_shT(None); import json as _shj; _shj.dump({'shard':%d,'of':%d,'ids':%r,'ok':OK[0],'fail':len(FAIL),'failed':FAIL,'goto_retries':GOTO_RETRY,'times':_shTD},"
            "open(%r,'w',encoding='utf-8'),ensure_ascii=False)") % (k, n, ids, out)
    src.insert(S, hook)
    print('# shard %d/%d: %d ενότητες, ~%d″ (εκτίμηση)' % (k, n, len(mine), bins[k][0]))
    g = {'__file__': RUN, '__name__': '__main__'}
    import time as _t
    TD, last = {}, [None, None]

    def mark(title):
        now = _t.time()
        if last[0] is not None:
            TD[last[0]] = TD.get(last[0], 0) + round(now - last[1])
        last[0], last[1] = title, now
    g['_shT'], g['_shTD'] = mark, TD
    import importlib
    for nm, (mod, attr) in pre.items():  # π.χ. `_os` που η ενότητα «offline» παίρνει από το `import os as _os` άλλης ενότητας
        m = importlib.import_module(mod)
        g[nm] = getattr(m, attr) if attr else m
    sys.argv = [RUN]
    exec(compile('\n'.join(src), RUN, 'exec'), g)


def verify(files, times_out=None):
    _, _, secs, _, _, _, _ = plan(1)
    want = [s['id'] for s in secs]
    seen, ok, fail, failed, gr, tm = [], 0, 0, [], [], {}
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        seen += d['ids']
        ok += d['ok']
        fail += d['fail']
        failed += d['failed']
        gr += d.get('goto_retries', [])
        tm.update(d.get('times', {}))
    miss = [i for i in want if i not in seen]
    dup = sorted({i for i in seen if seen.count(i) > 1})
    extra = [i for i in seen if i not in want]
    print('ενότητες: %d αναμενόμενες, %d έτρεξαν' % (len(want), len(seen)))
    print('σύνολο: %d ok, %d fail' % (ok, fail))
    print('goto retries: %d' % len(gr) + (' · ' + ', '.join(gr[:10]) if gr else ''))
    if times_out and tm:   # m-ci-speed-b: χρόνοι αυτού του run → artifact «shard-times» (το επόμενο run μοιράζει με αυτούς)
        old = json.load(open(TIMES, encoding='utf-8')) if os.path.exists(TIMES) else {}
        old.update(tm)
        json.dump({k: old[k] for k in sorted(old) if any(s['title'][:40] == k for s in secs)}, open(times_out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print('χρόνοι: %d ενότητες, %d′ συνολικά' % (len(tm), sum(tm.values()) // 60))
    sm = os.environ.get('GITHUB_STEP_SUMMARY')   # m-ci-speed-a: σύνοψη του run
    if sm:
        with open(sm, 'a', encoding='utf-8') as f:
            f.write('### Alkyon tests\n\n| ενότητες | ok | fail | goto retries |\n|---|---|---|---|\n| %d/%d | %d | %d | %d |\n' % (len(set(seen)), len(want), ok, fail, len(gr)))
            if gr:
                f.write('\nΕπαναλήψεις goto (μόνο timeout/δίκτυο):\n' + ''.join('- `%s`\n' % u for u in gr))
    bad = False
    if miss:
        bad = True
        print('ΛΕΙΠΟΥΝ:', miss)
    if dup:
        bad = True
        print('ΔΙΠΛΕΣ:', dup)
    if extra:
        bad = True
        print('ΑΓΝΩΣΤΕΣ:', extra)
    if fail:
        bad = True
        print('FAILED:', ', '.join(failed))
    sys.exit(1 if bad else 0)


def times(log):
    import datetime
    pts, last = [], None
    for l in open(log, encoding='utf-8-sig', errors='replace'):
        m = re.match(r'﻿?(\d{4}-\S+?)\.\d+Z (.*)', l.rstrip('\n'))
        if not m:
            continue
        t = datetime.datetime.fromisoformat(m.group(1))
        s = m.group(2)
        if s.startswith('# ') and not s.startswith('# Subtest') and not re.match(r'# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms|shard)\b', s):
            pts.append((t, s[2:]))
        last = t
    out = {}
    for i, (t, s) in enumerate(pts):
        d = ((pts[i + 1][0] if i + 1 < len(pts) else last) - t).total_seconds()
        key = s[:40]
        if key.startswith('pages'):
            key = 'pages'
        out[key] = out.get(key, 0) + round(d)
    json.dump(out, open(TIMES, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    print('γράφτηκε', TIMES, len(out), 'ενότητες,', sum(out.values()) // 60, 'λεπτά')


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--verify' in a:
        to = a[a.index('--times-out') + 1] if '--times-out' in a else None
        fs = [f for f in a[a.index('--verify') + 1:] if f not in ('--times-out', to)]
        verify(fs, to)
    elif '--times' in a:
        times(a[a.index('--times') + 1])
    else:
        n = int(a[a.index('--of') + 1]) if '--of' in a else 4
        if '--list' in a:
            _, _, secs, _, bins, gs, pre = plan(n)
            print('φορτώνονται από πριν (imports άλλων ενοτήτων):', ', '.join('%s=%s%s' % (k, v[0], '.' + v[1] if v[1] else '') for k, v in sorted(pre.items())))
            print('%d ενότητες, %d ομάδες' % (len(secs), len(gs)))
            for g in gs:
                if len(g) > 1:
                    print('  μαζί:', ' + '.join(secs[k]['title'][:30] for k in g))
            for k, (t, ks) in enumerate(bins):
                print('κομμάτι %d: %d ενότητες, ~%d′' % (k, len(ks), t // 60))
        else:
            k = int(a[a.index('--shard') + 1]) if '--shard' in a else 0
            out = a[a.index('--out') + 1] if '--out' in a else 'shard-%d.json' % k
            run_shard(k, n, out, a[a.index('--match') + 1] if '--match' in a else None)
