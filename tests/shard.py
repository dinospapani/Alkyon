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


WAIT_JS = re.compile(r'await [Ww]\((\d+)\)')
BROWSER_CALLS = {'click', 'fill', 'evaluate', 'tap', 'screenshot', 'new_context', 'new_page'}


def estimate(lines, secs, want):
    """m-ci-speed-d (1/1/2027): εκτίμηση σε δευτερόλεπτα για ενότητες που ΔΕΝ έχουν μετρηθεί ακόμη (νέες σε κλάδο).
    Πριν έπαιρναν όλες 15″: η m-map-offwx κράτησε 317″ και το κομμάτι της τελείωνε ~5′ μετά τα άλλα.
    Μετρά σταθερές αναμονές, πλοηγήσεις και κλήσεις στον browser, με τους βρόχους και τις βοηθητικές συναρτήσεις.
    Οι συντελεστές βγήκαν από τους 508 πραγματικούς χρόνους του run #2084. Επηρεάζει ΜΟΝΟ το μοίρασμα, ποτέ ποιες ενότητες τρέχουν."""
    def parse(src):
        try:
            return ast.parse(textwrap.dedent(src))
        except SyntaxError:
            return None

    def defs_of(tree):
        d = {}
        for n in ast.walk(tree):
            if isinstance(n, ast.FunctionDef):
                d[n.name] = n
            elif isinstance(n, ast.Assign) and isinstance(n.value, ast.Lambda) and isinstance(n.targets[0], ast.Name):
                d[n.targets[0].id] = n.value
        return d

    def times_of(it):
        if isinstance(it, (ast.Tuple, ast.List)):
            return max(1, len(it.elts))
        if isinstance(it, ast.Call) and getattr(it.func, 'id', '') == 'range' and it.args and all(isinstance(a, ast.Constant) and isinstance(a.value, int) for a in it.args):
            return max(1, len(range(*[a.value for a in it.args])))
        return 2

    def cost(tree, defs, stack=()):
        f = [0.0, 0.0, 0.0]   # αναμονές σε δευτερόλεπτα, πλοηγήσεις, κλήσεις

        def walk(n, m):
            for ch in ast.iter_child_nodes(n):
                if isinstance(ch, (ast.FunctionDef, ast.Lambda)):
                    continue   # μετρά όταν καλείται
                if isinstance(ch, ast.Call):
                    attr, name = getattr(ch.func, 'attr', None), getattr(ch.func, 'id', None)
                    if attr == 'wait_for_timeout' and ch.args:
                        v = getattr(ch.args[0], 'value', None)
                        f[0] += m * (v / 1000 if isinstance(v, (int, float)) else 0.5)
                    elif attr in ('goto', 'reload'):
                        f[1] += m
                    elif attr in BROWSER_CALLS:
                        f[2] += m
                    if name in defs and name not in stack and len(stack) < 6:
                        for i, x in enumerate(cost(defs[name], defs, stack + (name,))):
                            f[i] += m * x
                if isinstance(ch, ast.Constant) and isinstance(ch.value, str):
                    f[0] += m * sum(int(x) for x in WAIT_JS.findall(ch.value)) / 1000
                walk(ch, m * times_of(ch.iter) if isinstance(ch, ast.For) else m)
        walk(tree, 1)
        return f

    want = list(want)
    if not want:
        return {}
    whole = parse('\n'.join(lines))
    glob = defs_of(whole) if whole else {}
    out = {}
    for k in want:
        tree = parse('\n'.join(lines[i] for i in secs[k]['lines']))
        if tree is None:
            out[k] = DEFAULT_SEC
            continue
        w, nav, calls = cost(tree, dict(glob, **defs_of(tree)))
        out[k] = int(min(900, max(DEFAULT_SEC, 12 + 0.37 * w + 1.1 * nav + 0.35 * calls)))
    return out


def plan(n, only=None):
    lines = load()
    common, secs, summary = sections(lines)
    tm = json.load(open(TIMES, encoding='utf-8')) if os.path.exists(TIMES) else {}

    new = estimate(lines, secs, [k for k, s in enumerate(secs) if s['title'][:40] not in tm])
    for k, s in enumerate(secs):
        s['new'] = k in new
        s['sec'] = new[k] if k in new else tm[s['title'][:40]]

    def dur(s):
        return s['sec']

    gs, pre = groups(lines, common, secs)
    if only is not None:   # m-ci-speed-c (σημείο 5): μόνο οι ομάδες με τουλάχιστον μία επιλεγμένη ενότητα (ολόκληρη η ομάδα, για τα κοινά ονόματα)
        gs = [g for g in gs if any(only(secs[k]['title']) for k in g)]
    gs.sort(key=lambda g: -sum(dur(secs[k]) for k in g))
    bins = [[0, []] for _ in range(n)]
    for g in gs:
        b = min(bins, key=lambda x: x[0])
        b[0] += sum(dur(secs[k]) for k in g)
        b[1].extend(g)
    return lines, common, secs, summary, [(t, sorted(ks)) for t, ks in bins], gs, pre


def selector(match=None, only_file=None):
    """m-ci-speed-c: συνάρτηση τίτλος → bool από regex (--match) ή από λίστα τίτλων (--only αρχείο JSON, τα 40 πρώτα γράμματα)· None = όλες."""
    if match:
        rx = re.compile(match, re.I)
        return lambda t: bool(rx.search(t))
    if only_file:
        want = set(x[:40] for x in json.load(open(only_file, encoding='utf-8')))
        return lambda t: t[:40] in want or t == 'syntax'
    return None


def run_shard(k, n, out, match=None, only_file=None):
    sel = selector(match, only_file)
    if match and not only_file:   # m-ci-speed-a (σημείο 9): τοπικός έλεγχος πριν το push → ένα κομμάτι
        n, k = 1, 0
    lines, common, secs, summary, bins, gs, pre = plan(n, sel)
    keep = set(common) | set(summary)
    mine = bins[k][1] if k < len(bins) else []
    if sel and not any(bins[i][1] for i in range(len(bins))):
        print('καμία ενότητα δεν ταιριάζει'); sys.exit(2)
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
    hook = ("_shT(None); import json as _shj; _shj.dump({'shard':%d,'of':%d,'ids':%r,'ok':OK[0],'fail':len(FAIL),'failed':FAIL,'goto_retries':GOTO_RETRY,'est':%d,'sec':_shT0(),'new':%r,'times':_shTD,'files':{k:sorted(v) for k,v in _shFD.items()}},"
            "open(%r,'w',encoding='utf-8'),ensure_ascii=False)") % (k, n, ids, bins[k][0] if k < len(bins) else 0, {secs[i]['title'][:40]: secs[i]['sec'] for i in mine if secs[i]['new']}, out)
    src.insert(S, hook)
    print('# shard %d/%d: %d ενότητες, ~%d″ (εκτίμηση)' % (k, n, len(mine), bins[k][0]))
    g = {'__file__': RUN, '__name__': '__main__'}
    import time as _t
    TD, last = {}, [None, None]

    import faulthandler as _fh

    def mark(title):
        # m-ci-speed-c: αν μια ενότητα κολλήσει > 5′ (π.χ. evaluate σε «παγωμένη» σελίδα, χωρίς timeout), γράφεται η στοίβα της Python
        # (σε ποια γραμμή του run.py περιμένει) — αλλιώς το κομμάτι έφτανε σιωπηλά στο όριο των 45′ (CI 50535581707)
        try:
            _fh.cancel_dump_traceback_later()
            if title is not None:
                _fh.dump_traceback_later(300, repeat=True)
        except Exception:
            pass
        now = _t.time()
        if last[0] is not None:
            TD[last[0]] = TD.get(last[0], 0) + round(now - last[1])
        last[0], last[1] = title, now
    g['_shT'], g['_shTD'] = mark, TD
    t0 = _t.time()
    g['_shT0'] = lambda: round(_t.time() - t0)   # m-ci-speed-d: πραγματικός χρόνος του κομματιού, δίπλα στην εκτίμηση
    # m-ci-speed-c: διάγνωση των goto timeout — αρχείο δικτύου του Chromium (net-log), μόνο όταν ALK_NETLOG=1 (commit με «[netlog]»)
    if os.environ.get('ALK_NETLOG') == '1':
        try:
            from playwright.sync_api._generated import BrowserType as _BT
            _ol = _BT.launch

            def launch(self, **kw):
                kw['args'] = list(kw.get('args') or []) + ['--log-net-log=%s' % os.path.abspath('netlog-%d.json' % k), '--net-log-capture-mode=Default']
                return _ol(self, **kw)
            _BT.launch = launch
            print('netlog: netlog-%d.json' % k)
        except Exception as e:
            print('netlog: όχι (%s)' % e)
    # m-ci-speed-c (σημείο 5): ποια αρχεία της εφαρμογής ζητά κάθε ενότητα (μόνο τοπικά .js/.css/.json/.html) → χάρτης επηρεασμού
    FD = {}
    g['_shFD'] = FD
    try:
        from playwright.sync_api._generated import BrowserContext as _BC
        from urllib.parse import urlsplit as _us
        _orig_np = _BC.new_page
        rxf = re.compile(r'\.(js|css|json|html|mjs)$')

        def _rec(req):
            u = _us(req.url)
            if u.hostname == '127.0.0.1' and last[0] is not None:
                pth = u.path.lstrip('/')
                mm = rxf.search(pth)
                if not mm:
                    return
                # μόνο ό,τι πραγματικά εκτελείται/εφαρμόζεται: .js ως script (όχι η προφόρτωση με fetch του lazy.js), .css ως stylesheet
                rt = req.resource_type
                if mm.group(1) in ('js', 'mjs') and rt != 'script':
                    return
                if mm.group(1) == 'css' and rt != 'stylesheet':
                    return
                FD.setdefault(last[0], set()).add(pth)

        def new_page(self, *a, **kw):
            pg = _orig_np(self, *a, **kw)
            try:
                pg.on('request', _rec)
            except Exception:
                pass
            return pg
        _BC.new_page = new_page
    except Exception as e:
        print('impact: δεν καταγράφονται αρχεία (%s)' % e)
    import importlib
    for nm, (mod, attr) in pre.items():  # π.χ. `_os` που η ενότητα «offline» παίρνει από το `import os as _os` άλλης ενότητας
        m = importlib.import_module(mod)
        g[nm] = getattr(m, attr) if attr else m
    sys.argv = [RUN]
    exec(compile('\n'.join(src), RUN, 'exec'), g)


def verify(files, times_out=None, only_file=None, impact_out=None, counts_out=None):
    sel = selector(None, only_file)
    _, _, secs, _, bins, _, _ = plan(1, sel)
    keepi = set(bins[0][1])
    allsecs = secs
    secs = [s for i, s in enumerate(secs) if i in keepi]
    want = [s['id'] for s in secs]
    seen, ok, fail, failed, gr, tm, fd = [], 0, 0, [], [], {}, {}
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        seen += d['ids']
        ok += d['ok']
        fail += d['fail']
        failed += d['failed']
        gr += d.get('goto_retries', [])
        tm.update(d.get('times', {}))
        for t, fl in d.get('files', {}).items():
            fd.setdefault(t, set()).update(fl)
    miss = [i for i in want if i not in seen]
    dup = sorted({i for i in seen if seen.count(i) > 1})
    extra = [i for i in seen if i not in want]
    print('ενότητες: %d αναμενόμενες, %d έτρεξαν' % (len(want), len(seen)))
    print('σύνολο: %d ok, %d fail' % (ok, fail))
    print('goto retries: %d' % len(gr) + (' · ' + ', '.join(gr[:10]) if gr else ''))
    if times_out and tm:   # m-ci-speed-b: χρόνοι αυτού του run → artifact «shard-times» (το επόμενο run μοιράζει με αυτούς)
        old = json.load(open(TIMES, encoding='utf-8')) if os.path.exists(TIMES) else {}
        old.update(tm)
        json.dump({k: old[k] for k in sorted(old) if any(s['title'][:40] == k for s in allsecs)}, open(times_out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print('χρόνοι: %d ενότητες, %d′ συνολικά' % (len(tm), sum(tm.values()) // 60))
    if impact_out and fd and not only_file:   # m-ci-speed-c: χάρτης επηρεασμού μόνο από ΠΛΗΡΗ run
        impact_map(fd, allsecs, impact_out)
    full = not only_file
    print('CI: %s' % ('ΠΛΗΡΕΣ' if full else 'ΜΕΡΙΚΟ (μόνο οι επηρεαζόμενες ενότητες · όχι για merge)'))
    sm = os.environ.get('GITHUB_STEP_SUMMARY')   # m-ci-speed-a: σύνοψη του run
    if sm:
        with open(sm, 'a', encoding='utf-8') as f:
            f.write('### Alkyon tests · %s\n\n| ενότητες | ok | fail | goto retries |\n|---|---|---|---|\n| %d/%d | %d | %d | %d |\n' % ('ΠΛΗΡΕΣ' if full else 'ΜΕΡΙΚΟ (όχι για merge)', len(set(seen)), len(want), ok, fail, len(gr)))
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
    if counts_out and not bad:   # m-deploy-gate: τι μπαίνει στην απόδειξη πλήρους CI (tools/ci_gate.py)
        json.dump({'mode': 'full' if full else 'partial', 'sections': len(want), 'ran': len(seen), 'ok': ok, 'fail': fail, 'shard_files': len(files)}, open(counts_out, 'w'))
    sys.exit(1 if bad else 0)


CORE_SHARE = 0.5


def impact_map(fd, secs, out):
    """m-ci-speed-c: αρχείο → ενότητες που το ζητούν. Όσα ζητά ≥ 50%% των ενοτήτων με αρχεία = «core» (αλλαγή → πλήρες CI)."""
    titles = [s['title'][:40] for s in secs]
    used = [t for t in titles if fd.get(t)]
    by = {}
    for t in used:
        for f in fd[t]:
            by.setdefault(f, set()).add(t)
    core = sorted(f for f, ts in by.items() if len(ts) >= CORE_SHARE * max(1, len(used)))
    m = {'v': 1, 'sections': len(titles), 'with_files': len(used), 'core': core,
         'files': {f: sorted(ts) for f, ts in sorted(by.items()) if f not in core}}
    json.dump(m, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('χάρτης επηρεασμού: %d αρχεία (%d core), %d/%d ενότητες με αρχεία' % (len(by), len(core), len(used), len(titles)))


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
        opt = lambda k: a[a.index(k) + 1] if k in a else None
        to, oo, io, co = opt('--times-out'), opt('--only'), opt('--impact-out'), opt('--counts-out')
        skip = {'--times-out', '--only', '--impact-out', '--counts-out', to, oo, io, co}
        fs = [f for f in a[a.index('--verify') + 1:] if f not in skip]
        verify(fs, to, oo, io, co)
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
            run_shard(k, n, out, a[a.index('--match') + 1] if '--match' in a else None, a[a.index('--only') + 1] if '--only' in a else None)
