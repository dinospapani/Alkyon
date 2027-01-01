#!/usr/bin/env python3
"""Alkyon · m-deploy-gate P1 (Dinos 1/1/2027, κρίση Dot): ταιριάζει η παλιά έκδοση του server με τη ΣΗΜΕΡΙΝΗ βάση; Τρέχει μόνο σε επιστροφή.

  edge_db.py --ops ΦΑΚΕΛΟΣ --src ΦΑΚΕΛΟΣ --sha S --base B --build fn=αποτύπωμα [--build …]
  1. SQL: από το S ως το B δεν άλλαξε κανένα αρχείο SQL της βάσης (όχι tests/). Αν άλλαξε, χρειάζεται γραπτός έλεγχος στο «db_ok» του
     tools/edge-known-good.json για αυτή τη function, αυτό το αποτύπωμα και ΑΚΡΙΒΩΣ αυτό το σύνολο SQL. Κάθε νέο SQL θέλει νέο έλεγχο.
  2. Ζωντανή βάση: κάθε πίνακας και στήλη που ΔΙΑΒΑΖΕΙ ή φιλτράρει η παλιά έκδοση υπάρχει. Δημόσιο κλειδί της εφαρμογής, limit=0: καμία
     γραμμή δεν διαβάζεται, τίποτα δεν γράφεται. Σε κάθε πίνακα ζητά και μία στήλη που δεν υπάρχει· αν η βάση δεν το πει, ο έλεγχος δεν μετρά.
Δεν καλύπτει το 2: στήλες που μόνο ΓΡΑΦΟΝΤΑΙ, συναρτήσεις rpc (δεν καλούνται, θα έτρεχαν), κανόνες και triggers. Αυτά τα πιάνει μόνο το 1.
Σφάλμα ή αμφιβολία → άρνηση.
"""
import hashlib, json, os, re, subprocess, sys, time

FILES = {'quick-processor': 'quick-processor-index.ts', 'watch': 'watch-edge-index.ts', 'vf-collect': 'vf-collect-index.ts'}
OPS = r'(?:eq|neq|gt|gte|lt|lte|like|ilike|is|in|not|cs|cd|ov)'
GHOST = 'alkyon_no_such_column'
SKIP = {'select', 'order', 'limit', 'offset', 'on_conflict', 'columns', 'or', 'and'}


def contract(src):
    """Πίνακες → στήλες που διαβάζει ο κώδικας, και rpc. Από τα κείμενα διευθύνσεων του PostgREST μέσα στο αρχείο."""
    T, rpc = {}, set(re.findall(r"""['"`]rpc/(\w+)""", src))
    src = re.sub(r"(['\"])\s*\+\s*[\w.()\[\], ]+?\s*\+\s*\1", '\0', src)          # 'a=eq.' + x + '&b=…' → ένα κείμενο
    src = re.sub(r"(['\"])\s*\+\s*encodeURIComponent\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*\+\s*\1", '\0', src)
    for m in re.finditer(r"""(?:rest/v1/|['"`])([a-z][a-z0-9_]*)\?((?:\$\{[^}]*\}|[^'"`\s])*)""", src):
        t, q = m[1], re.sub(r'\$\{[^}]*\}', '\0', m[2])
        if not re.search(r'(?:^|&)(?:select|on_conflict)=|(?:^|&)\w+=%s\.|(?:^|&)or=' % OPS, q):
            continue
        c = T.setdefault(t, set())
        for p in q.split('&'):
            k, _, v = p.partition('=')
            if k == 'select':
                for x in split(v):
                    x = re.sub(r'^\w+:(?!:)', '', x)
                    n = re.match(r'[a-z_]\w*', x)
                    if n and '\0' not in x.split('->')[0] and '(' not in x:
                        c.add(n[0])
            elif k in ('order', 'on_conflict', 'columns'):
                c.update(n for n in (re.match(r'[a-z_]\w*', x) and re.match(r'[a-z_]\w*', x)[0] for x in v.split(',')) if n)
            elif k in ('or', 'and'):
                c.update(re.findall(r'(?<![\w.>])([a-z_]\w*)(?:->>?\w+)*\.(?:not\.)?%s\.' % OPS, v))
            elif k not in SKIP and re.fullmatch(r'[a-z_]\w*(?:->>?\w+)*', k) and re.match(OPS + r'\.', v):
                c.add(k.split('->')[0])
    return T, rpc


def split(v):
    out, d, cur = [], 0, ''
    for ch in v:
        d += (ch == '(') - (ch == ')')
        if ch == ',' and d == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    return out + [cur]


def git(ops, *a):
    r = subprocess.run(['git', '-C', ops, *a], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError('git: ' + r.stderr.strip()[:200])
    return r.stdout


def sql(ops, ref):
    """{αρχείο: blob} για κάθε .sql της βάσης σε αυτό το commit."""
    out = {}
    for l in git(ops, 'ls-tree', '-r', '-z', ref).split('\0'):
        if l:
            meta, p = l.split('\t', 1)
            if p.lower().endswith('.sql') and not p.startswith('tests/'):
                out[p] = meta.split()[2]
    if not out:
        raise RuntimeError('δεν βρέθηκε κανένα SQL στο ' + ref[:8])
    return out


def sql_id(m):
    return hashlib.sha256('\n'.join('%s %s' % x for x in sorted(m.items())).encode()).hexdigest()[:16]


def ask(base, key, table, cols):
    """(status, code, μήνυμα) για select=cols&limit=0. Μόνο GET."""
    u = '%s/%s?select=%s&limit=0' % (base, table, ','.join(cols))
    for i in range(3):
        r = subprocess.run(['curl', '-sS', '-m', '20', '-H', 'apikey: ' + key, '-H', 'Accept: application/json', '-w', '\n%{http_code}', u], capture_output=True, text=True)
        body, _, st = r.stdout.rpartition('\n')
        if r.returncode == 0 and st.isdigit() and int(st) < 500:
            try:
                b = json.loads(body)
            except ValueError:
                b = {}
            if int(st) == 200:
                return 200, '' if b == [] else 'rows', ''
            return int(st), str(b.get('code') or ''), str(b.get('message') or '')
        time.sleep(float(os.environ.get('EDGE_WAIT', '2')))
    raise RuntimeError('η βάση δεν απάντησε (%s %s)' % (st or '-', r.stderr.strip()[:120]))


def live(base, key, table, cols, q=ask):
    """None αν ο πίνακας και όλες οι στήλες υπάρχουν· αλλιώς τι λείπει. «Δεν επιτρέπεται» (42501) = υπάρχει: η βάση λύνει πρώτα τα ονόματα."""
    s, c, m = q(base, key, table, [GHOST])
    if c != '42703':
        return 'ο πίνακας «%s» δεν υπάρχει ή δεν ελέγχεται (%s %s %s)' % (table, s, c, m[:120])
    if not cols:
        return None
    s, c, m = q(base, key, table, sorted(cols))
    if (s == 200 and c == '') or c == '42501':
        return None
    return 'πίνακας «%s»: %s %s %s' % (table, s, c, m[:160])


def check(ops, src, sha, base, builds, url, key, q=ask):
    ok, log = True, []
    old, now = sql(ops, sha), sql(ops, base)
    diff, sid = sorted(p for p in set(old) | set(now) if old.get(p) != now.get(p)), sql_id(now)
    K = json.load(open(os.path.join(ops, 'tools/edge-known-good.json'), encoding='utf-8'))
    for fn, b in sorted(builds.items()):
        if not diff:
            log.append('%s: κανένα SQL δεν άλλαξε από τότε' % fn)
        else:
            r = [x for x in K.get('db_ok', []) if (x['fn'], x['build'], x['sql']) == (fn, b, sid)]
            if r:
                log.append('%s: %d αρχεία SQL άλλαξαν, ελέγχθηκε %s: %s' % (fn, len(diff), r[0]['date'], r[0]['why']))
            else:
                ok = False
                log.append('%s %s: άλλαξαν %d αρχεία SQL και δεν υπάρχει γραπτός έλεγχος (sql %s): %s' % (fn, b, len(diff), sid, ', '.join(diff)))
        T, rpc = contract(open(os.path.join(src, FILES[fn]), encoding='utf-8').read())
        if not T:
            raise RuntimeError('δεν βρέθηκε κανένας πίνακας στο ' + FILES[fn])
        bad = [w for w in (live(url, key, t, c, q) for t, c in sorted(T.items())) if w]
        ok = ok and not bad
        log += ['%s: %s' % (fn, w) for w in bad] or ['%s: στη ζωντανή βάση υπάρχουν %d πίνακες και %d στήλες που διαβάζει%s' % (fn, len(T), sum(map(len, T.values())), ' · δεν ελέγχονται ζωντανά οι rpc: ' + ', '.join(sorted(rpc)) if rpc else '')]
    return ok, log


def main(a):
    g = lambda k: a[a.index(k) + 1]
    url, key = os.environ['DB_URL'], os.environ['DB_PUBLIC_KEY']
    if not url.startswith('https://') or not key.startswith('sb_publishable_'):
        raise RuntimeError('μόνο https και μόνο το δημόσιο κλειδί')
    ok, log = check(g('--ops'), g('--src'), g('--sha'), g('--base'), dict(a[i + 1].split('=', 1) for i, x in enumerate(a) if x == '--build'), url, key)
    for l in log:
        print('  ' + l)
    print('✅ ταιριάζει με τη σημερινή βάση' if ok else '::error::Κανένα deploy: η παλιά έκδοση δεν αποδεικνύεται ότι ταιριάζει με τη σημερινή βάση')
    return 0 if ok else 1


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:
        print('::error::Κανένα deploy: ο έλεγχος της βάσης δεν ολοκληρώθηκε (%s: %s)' % (type(e).__name__, e))
        sys.exit(1)
