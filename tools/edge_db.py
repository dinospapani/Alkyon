#!/usr/bin/env python3
"""Alkyon · m-deploy-gate P1 (Dinos 1/1/2027, κρίση Dot): ρητή επιβεβαίωση ότι η παλιά έκδοση του server δουλεύει με τη ΣΗΜΕΡΙΝΗ βάση.
Τρέχει σε ΚΑΘΕ επιστροφή. Άγνωστο, παλιό ή ελλιπές → άρνηση.

  edge_db.py --ops ΦΑΚΕΛΟΣ --src ΦΑΚΕΛΟΣ --base B --build fn=αποτύπωμα [--build …]      (DB_STATE, DB_URL, DB_PUBLIC_KEY από το περιβάλλον)
  1. Φρέσκος κωδικός βάσης (DB_STATE): όποιος ζητά την επιστροφή τρέχει εκείνη την ώρα το tools/edge-db-state.sql (μόνο ανάγνωση) και δίνει
     το «db-<ώρα>-<αποτύπωμα>». Ισχύει 60 λεπτά. Το αποτύπωμα αλλάζει με κάθε αλλαγή σε στήλες, constraints, triggers, rpc, δικαιώματα ή
     migrations, και αν έγινε εκτός Git.
  2. Γραπτός έλεγχος «db_ok» στο tools/edge-known-good.json για αυτή τη function, αυτό το build, ΑΥΤΗ την κατάσταση βάσης και αυτά τα αρχεία SQL,
     που δηλώνει ότι είδε και τα πέντε: writes, rpc, grants, constraints, migrations. Άλλαξε κάτι από αυτά → νέος έλεγχος.
  3. Επιπλέον, ζωντανά: υπάρχουν οι πίνακες και οι στήλες που ΔΙΑΒΑΖΕΙ η παλιά έκδοση. Δημόσιο κλειδί, limit=0: καμία γραμμή, καμία εγγραφή.
Ο κωδικός είναι δήλωση ανθρώπου: η πύλη δεν έχει κλειδί βάσης για να τον ξαναϋπολογίσει. Το 3 δεν αποδεικνύει συμβατότητα, μόνο βρίσκει ό,τι λείπει.
"""
import datetime, hashlib, json, os, re, subprocess, sys, time

FILES = {'quick-processor': 'quick-processor-index.ts', 'watch': 'watch-edge-index.ts', 'vf-collect': 'vf-collect-index.ts'}
OPS = r'(?:eq|neq|gt|gte|lt|lte|like|ilike|is|in|not|cs|cd|ov)'
GHOST = 'alkyon_no_such_column'
CHECKED = ['constraints', 'grants', 'migrations', 'rpc', 'writes']
MAX_MIN, STATE_SQL = 60, 'tools/edge-db-state.sql'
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
                c.update(re.findall(r'(?<![\w.])([a-z_]\w*)(?:->>?\w+)*\.(?:not\.)?%s\.' % OPS, v))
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
            if p.lower().endswith('.sql') and not p.startswith('tests/') and p != STATE_SQL:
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


def fresh(code, now=None):
    """Το αποτύπωμα μέσα στον κωδικό, μόνο αν βγήκε την τελευταία ώρα."""
    m = re.fullmatch(r'db-([0-9]{12})-([0-9a-f]{24})', code)
    if not m:
        raise RuntimeError('η επιστροφή χρειάζεται «db_state»: τρέξε το %s στο Supabase SQL Editor και βάλε το αποτέλεσμα' % STATE_SQL)
    now = now or datetime.datetime.now(datetime.timezone.utc)
    age = (now - datetime.datetime.strptime(m[1] + '+0000', '%Y%m%d%H%M%z')).total_seconds() / 60
    if not -2 <= age <= MAX_MIN:
        raise RuntimeError('ο κωδικός «db_state» δεν είναι της τελευταίας ώρας (%d λεπτά). Τρέξε ξανά το %s' % (age, STATE_SQL))
    return m[2]


def confirmed(x, fn, b, state, sid):
    return (x.get('fn'), x.get('build'), x.get('state'), x.get('sql')) == (fn, b, state, sid) and sorted(x.get('checked') or []) == CHECKED and len(x.get('why') or '') > 20


def check(ops, src, base, builds, state, url, key, q=ask):
    ok, log, sid = True, [], sql_id(sql(ops, base))
    K = json.load(open(os.path.join(ops, 'tools/edge-known-good.json'), encoding='utf-8'))
    for fn, b in sorted(builds.items()):
        r = [x for x in K.get('db_ok', []) if confirmed(x, fn, b, state, sid)]
        if r:
            log.append('%s %s: γραπτός έλεγχος %s (%s): %s' % (fn, b, r[0]['date'], r[0]['by'], r[0]['why']))
        else:
            ok = False
            log.append('%s %s: ΑΓΝΩΣΤΗ συμβατότητα, δεν υπάρχει πλήρης γραπτός έλεγχος για τη σημερινή βάση (state %s, sql %s)' % (fn, b, state, sid))
        T, rpc = contract(open(os.path.join(src, FILES[fn]), encoding='utf-8').read())
        if not T:
            raise RuntimeError('δεν βρέθηκε κανένας πίνακας στο ' + FILES[fn])
        bad = [w for w in (live(url, key, t, c, q) for t, c in sorted(T.items())) if w]
        ok = ok and not bad
        log += ['%s: %s' % (fn, w) for w in bad] or ['%s: δεν λείπει τίποτα από %d πίνακες και %d στήλες που διαβάζει (όχι απόδειξη συμβατότητας)%s' % (fn, len(T), sum(map(len, T.values())), ' · rpc, μόνο από τον γραπτό έλεγχο: ' + ', '.join(sorted(rpc)) if rpc else '')]
    return ok, log


def main(a):
    g = lambda k: a[a.index(k) + 1]
    url, key = os.environ['DB_URL'], os.environ['DB_PUBLIC_KEY']
    if not url.startswith('https://') or not key.startswith('sb_publishable_'):
        raise RuntimeError('μόνο https και μόνο το δημόσιο κλειδί')
    ok, log = check(g('--ops'), g('--src'), g('--base'), dict(a[i + 1].split('=', 1) for i, x in enumerate(a) if x == '--build'), fresh(os.environ.get('DB_STATE', '')), url, key)
    for l in log:
        print('  ' + l)
    print('✅ υπάρχει ρητή επιβεβαίωση για αυτή την έκδοση και τη σημερινή κατάσταση της βάσης' if ok else '::error::Κανένα deploy: δεν υπάρχει ρητή επιβεβαίωση ότι η παλιά έκδοση δουλεύει με τη σημερινή βάση')
    return 0 if ok else 1


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:
        print('::error::Κανένα deploy: ο έλεγχος της βάσης δεν ολοκληρώθηκε (%s: %s)' % (type(e).__name__, e))
        sys.exit(1)
