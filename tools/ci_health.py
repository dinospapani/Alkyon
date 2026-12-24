#!/usr/bin/env python3
"""Alkyon · ci-health (m-ci-speed-b, σημείο 15, Dinos 19/12/2026).

Εβδομαδιαία ματιά στο CI της προηγούμενης εβδομάδας (μόνο ανάγνωση του GitHub API, με το GH_TOKEN του workflow):
  - «Alkyon tests»: μέσος/μέγιστος χρόνος (wall) των runs που ολοκληρώθηκαν
  - λεπτά runner ανά workflow (άθροισμα διάρκειας των jobs), και του SDB
  - επαναλήψεις `Page.goto` (γραμμή «goto retries: N» του job «complete»)
  - ασταθή tests: run που απέτυχε και μετά πέρασε στο ίδιο commit (rerun) → τα ονόματα από τη γραμμή «FAILED:» της 1ης προσπάθειας
  - runs που ακυρώθηκαν ή ξανάτρεξαν
Γράφει Job Summary και ci-health.json. Με CI_DATA_DIR (m-ci-health-data, Dinos 24/12/2026) γράφει εκεί ξανά το ci-health.json και ΠΡΟΣΘΕΤΕΙ
μία γραμμή στο history.jsonl (το workflow τα ανεβάζει στο κλαδί δεδομένων `ci-health-data`, για ανώνυμη ανάγνωση). Χωρίς μυστικά στα αρχεία. Όρια: χρόνος > 10′ · > 3 goto την εβδομάδα · ίδιο ασταθές ≥ 2 · λεπτά > CI_TARGET_MIN.
Βγαίνει πάντα με 0 (αναφορά, όχι πύλη)· τα όρια που ξεπεράστηκαν γράφονται ως ::warning.
"""
import datetime as dt, json, os, re, subprocess, sys, collections, urllib.request, urllib.error

REPO = os.environ.get('GITHUB_REPOSITORY', 'dinospapani/Alkyon')
DAYS = int(os.environ.get('CI_DAYS', '7'))
TARGET = float(os.environ.get('CI_TARGET_MIN', '0') or 0)   # λεπτά runner/εβδομάδα για «Alkyon tests» (από την αναφορά m-ci-speed)
NOW = dt.datetime.now(dt.timezone.utc)
since = NOW - dt.timedelta(days=DAYS)
MAC_X = 10          # ο πολλαπλασιαστής χρέωσης του GitHub για macOS runners
SDB_RE = re.compile(r'\bSDB\b')   # workflows του SDB, με το όνομά τους (π.χ. «Satellite depth world (SDB, night)»)
# Το GITHUB_TOKEN ενός workflow έχει όριο 1.000 αιτήματα την ώρα ανά repo, και η εβδομάδα έχει > 2.000 runs. Γι' αυτό:
#  - jobs (ακριβή λεπτά, macOS) ζητούνται μόνο για τα «βαριά» workflows· για τα υπόλοιπα τα λεπτά ΕΚΤΙΜΩΝΤΑΙ από τη διάρκεια του run
#  - μέτρηση αιτημάτων· πάνω από το BUDGET σταματούν τα ακριβή αιτήματα και το αρχείο γράφει budget_hit: true
EXACT_WF = ('Alkyon tests', 'Alkyon iOS', 'Alkyon watches', 'Alkyon native build check', 'Alkyon watch video')   # tests + ό,τι τρέχει σε macOS
BUDGET = int(os.environ.get('CI_API_BUDGET', '950'))
CALLS, ERRS = [0], [0]


def api(path, raw=False):
    CALLS[0] += 1
    r = subprocess.run(['gh', 'api', '-H', 'Accept: application/vnd.github+json', path], capture_output=True, text=True)
    if r.returncode:
        ERRS[0] += 1
        if ERRS[0] <= 3:   # οι πρώτες αποτυχίες φαίνονται στο log (χωρίς token: μόνο η διαδρομή και το μήνυμα του gh)
            print('ci-health: αποτυχία API %s → %s' % (path.split('?')[0], (r.stderr or r.stdout or '').strip()[:300]), file=sys.stderr)
        return None if not raw else ''
    return r.stdout if raw else json.loads(r.stdout or 'null')


def ts(s):
    return dt.datetime.fromisoformat(s.replace('Z', '+00:00')) if s else None


def runs():
    # το API κόβει κάθε αναζήτηση στα 1.000 αποτελέσματα: μία αναζήτηση ανά μέρα (η εβδομάδα έχει > 2.000 runs)
    out, seen = [], set()
    for k in range(DAYS + 1):
        day = (since + dt.timedelta(days=k)).strftime('%Y-%m-%d')
        for page in range(1, 11):
            d = api('repos/%s/actions/runs?per_page=100&page=%d&created=%s' % (REPO, page, day))
            if d is None:   # αποτυχία API: καλύτερα καμία γραμμή παρά μόνιμη γραμμή με μηδενικά στο history.jsonl
                sys.exit('ci-health: το API των runs απέτυχε (%s, σελίδα %d)' % (day, page))
            rs = d.get('workflow_runs', [])
            for r in rs:
                if r['id'] not in seen:
                    seen.add(r['id'])
                    out.append(r)
            if len(rs) < 100:
                break
        else:
            sys.exit('ci-health: πάνω από 1.000 runs σε μία μέρα (%s): η μέτρηση θα ήταν ελλιπής' % day)
    return [r for r in out if ts(r['created_at']) >= since]


def wall_min(r):
    a, b = ts(r.get('run_started_at') or r.get('created_at')), ts(r.get('updated_at'))
    return (b - a).total_seconds() / 60 if a and b and b > a else 0


def jobs(run_id, attempt=None):
    p = 'repos/%s/actions/runs/%d%s/jobs?per_page=100' % (REPO, run_id, '/attempts/%d' % attempt if attempt else '')
    return (api(p) or {}).get('jobs', [])


def is_mac(j):
    return any('macos' in str(l).lower() for l in (j.get('labels') or []))


def mins(j):
    a, b = ts(j.get('started_at')), ts(j.get('completed_at'))
    return (b - a).total_seconds() / 60 if a and b and b > a else 0


class _NoRedir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def log_of(job_id):
    """Το log ενός job. ΟΧΙ με `gh api`: στους runners το gh αρνείται απαντήσεις με χαρακτήρες διαφυγής τερματικού
    (τα logs έχουν χρώματα). Το API απαντά με ανακατεύθυνση σε προσωρινή διεύθυνση· το token πηγαίνει ΜΟΝΟ στο api.github.com,
    η δεύτερη λήψη γίνεται χωρίς κεφαλίδα Authorization."""
    CALLS[0] += 1
    tok = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN') or ''
    try:
        if not tok:   # εκτός workflow (τοπική δοκιμή): το gh έχει τη δική του σύνδεση
            r = subprocess.run(['gh', 'api', 'repos/%s/actions/jobs/%d/logs' % (REPO, job_id)], capture_output=True, text=True)
            if r.returncode:
                raise RuntimeError((r.stderr or '').strip()[:200])
            return r.stdout
        req = urllib.request.Request('https://api.github.com/repos/%s/actions/jobs/%d/logs' % (REPO, job_id),
                                     headers={'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json', 'User-Agent': 'alkyon-ci-health'})
        try:
            with urllib.request.build_opener(_NoRedir).open(req, timeout=30) as f:
                return f.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            loc = e.headers.get('Location') if e.code in (301, 302, 303, 307, 308) else None
            if not loc:
                raise
        with urllib.request.urlopen(urllib.request.Request(loc, headers={'User-Agent': 'alkyon-ci-health'}), timeout=60) as f:
            return f.read().decode('utf-8', 'replace')
    except Exception as e:
        ERRS[0] += 1
        if ERRS[0] <= 3:
            print('ci-health: αποτυχία log job %d → %s' % (job_id, str(e)[:200]), file=sys.stderr)
        return ''


def main():
    rs = runs()
    by_wf, mac_wf = collections.defaultdict(float), collections.defaultdict(float)
    tests, goto, flaky, cancelled, reran = [], 0, collections.Counter(), 0, 0
    t_all = t_ok = t_fail = t_canc = t_reran = 0
    est_wf, budget_hit = set(), False
    for r in rs:
        exact = r['name'] in EXACT_WF and not (r['name'] == 'Alkyon tests' and r['conclusion'] == 'cancelled')
        if exact and CALLS[0] >= BUDGET:
            exact, budget_hit = False, True
        js = jobs(r['id']) if exact else []
        if exact:
            by_wf[r['name']] += sum(mins(j) for j in js)
        else:   # εκτίμηση: διάρκεια του run (σωστή για workflows με ένα job· για ακυρωμένα «Alkyon tests» είναι κάτω όριο)
            by_wf[r['name']] += wall_min(r)
            est_wf.add(r['name'])
        mac = sum(mins(j) for j in js if is_mac(j))
        if mac:
            mac_wf[r['name']] += mac
        if r['conclusion'] == 'cancelled':
            cancelled += 1
        if (r.get('run_attempt') or 1) > 1:
            reran += 1
        if r['name'] != 'Alkyon tests':
            continue
        t_all += 1
        t_canc += r['conclusion'] == 'cancelled'
        t_reran += (r.get('run_attempt') or 1) > 1
        if r['status'] != 'completed':
            continue
        t_ok += r['conclusion'] == 'success'
        t_fail += r['conclusion'] in ('failure', 'timed_out')
        wall = (ts(r['updated_at']) - ts(r['run_started_at'] or r['created_at'])).total_seconds() / 60
        tests.append(wall)
        for j in js:
            if j['name'] == 'complete' and CALLS[0] < BUDGET:
                m = re.search(r'goto retries: (\d+)', log_of(j['id']))
                goto += int(m.group(1)) if m else 0
        if r['conclusion'] == 'success' and (r.get('run_attempt') or 1) > 1 and CALLS[0] < BUDGET:
            for j in jobs(r['id'], 1):
                if j.get('conclusion') == 'failure' and j['name'] != 'complete':   # το complete πέφτει μόνο επειδή έπεσε κάποιο κομμάτι
                    m = re.search(r'FAILED: (.*)', log_of(j['id']))
                    for n in (m.group(1).split(', ') if m else ['(%s: χωρίς FAILED — μάλλον timeout/εγκατάσταση)' % j['name']]):
                        flaky[n.strip()[:120]] += 1
    tmin = by_wf.get('Alkyon tests', 0)
    rep = {
        'from': since.isoformat(), 'days': DAYS, 'runs': len(rs),
        'tests_runs': len(tests), 'tests_wall_avg': round(sum(tests) / len(tests), 1) if tests else None,
        'tests_wall_max': round(max(tests), 1) if tests else None,
        'runner_min_by_workflow': {k: round(v) for k, v in sorted(by_wf.items(), key=lambda x: -x[1])},
        'goto_retries': goto, 'flaky': dict(flaky.most_common()), 'cancelled': cancelled, 'reran': reran,
        'target_min': TARGET or None,
    }
    # m-ci-health-data: τα ίδια και λίγα ακόμη, με σταθερά ονόματα, για τον εξωτερικό εβδομαδιαίο έλεγχο
    mac_raw = sum(mac_wf.values())
    rep.update({
        'schema': 1, 'trigger': os.environ.get('GITHUB_EVENT_NAME') or 'local', 'generated_at': NOW.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'week': {'from': since.strftime('%Y-%m-%dT%H:%M:%SZ'), 'to': NOW.strftime('%Y-%m-%dT%H:%M:%SZ')},
        'tests': {'runs': t_all, 'completed': len(tests), 'wall_avg_min': rep['tests_wall_avg'], 'wall_max_min': rep['tests_wall_max'],
                  'success': t_ok, 'failure': t_fail,
                  # ποσοστό επιτυχίας = πέτυχαν / (πέτυχαν + απέτυχαν)· οι ακυρωμένες δεν μετρούν (συνήθως νεότερο push)
                  'success_pct': round(100.0 * t_ok / (t_ok + t_fail), 1) if (t_ok + t_fail) else None,
                  'reruns': t_reran, 'cancelled': t_canc, 'runner_min': round(tmin)},
        'runner_min': {'total': round(sum(by_wf.values())), 'by_workflow': rep['runner_min_by_workflow'],
                       'macos_raw': round(mac_raw), 'macos_x10': round(mac_raw * MAC_X), 'macos_by_workflow': {k: round(v) for k, v in sorted(mac_wf.items(), key=lambda x: -x[1])},
                       'sdb': round(sum(v for k, v in by_wf.items() if SDB_RE.search(k))), 'sdb_workflows': sorted(k for k in by_wf if SDB_RE.search(k)),
                       'estimated_from_run_duration': sorted(est_wf)},
        'api_calls': CALLS[0], 'api_errors': ERRS[0], 'budget_hit': budget_hit,
        'target_min': TARGET or None,
    })
    if ERRS[0] > 20:   # π.χ. όριο αιτημάτων: τα νούμερα θα ήταν λάθος και η γραμμή του history.jsonl δεν σβήνεται
        sys.exit('ci-health: %d αποτυχημένα αιτήματα API, δεν γράφω τίποτα' % ERRS[0])
    warn = []
    if budget_hit:
        warn.append('όριο αιτημάτων API (%d): μέρος των λεπτών / goto / ασταθών είναι εκτίμηση ή λείπει' % BUDGET)
    if rep['tests_wall_avg'] and rep['tests_wall_avg'] > 10:
        warn.append('μέσος χρόνος «Alkyon tests» %.1f′ > 10′' % rep['tests_wall_avg'])
    if goto > 3:
        warn.append('%d επαναλήψεις goto (> 3)' % goto)
    for n, c in flaky.items():
        if c >= 2:
            warn.append('ασταθές %d φορές: %s' % (c, n))
    if TARGET and tmin > TARGET:
        warn.append('λεπτά runner «Alkyon tests» %d > στόχος %d' % (tmin, TARGET))
    rep['warnings'] = warn
    json.dump(rep, open('ci-health.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    out = os.environ.get('CI_DATA_DIR')
    if out:
        os.makedirs(out, exist_ok=True)
        json.dump(rep, open(os.path.join(out, 'ci-health.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        row = {'generated_at': rep['generated_at'], 'from': rep['week']['from'], 'to': rep['week']['to'], 'days': DAYS,
               'tests_runs': t_all, 'wall_avg_min': rep['tests_wall_avg'], 'wall_max_min': rep['tests_wall_max'], 'success_pct': rep['tests']['success_pct'],
               'reruns': t_reran, 'cancelled': t_canc, 'goto_retries': goto, 'flaky': sum(flaky.values()), 'tests_runner_min': round(tmin),
               'runner_min_total': rep['runner_min']['total'], 'macos_x10': rep['runner_min']['macos_x10'], 'sdb_min': rep['runner_min']['sdb'],
               'target_min': TARGET or None, 'warnings': len(warn), 'budget_hit': budget_hit,
               'trigger': os.environ.get('GITHUB_EVENT_NAME') or 'local'}   # schedule = η κανονική εβδομαδιαία γραμμή· workflow_dispatch = με το χέρι
        with open(os.path.join(out, 'history.jsonl'), 'a', encoding='utf-8') as f:   # προσθήκη, ποτέ αντικατάσταση
            f.write(json.dumps(row, ensure_ascii=False) + '\n')
    lines = ['### ci-health · τελευταίες %d μέρες' % DAYS, '',
             '| «Alkyon tests» runs | μέσος | μέγιστος | goto retries | ακυρώθηκαν | ξανάτρεξαν |', '|---|---|---|---|---|---|',
             '| %d | %s′ | %s′ | %d | %d | %d |' % (len(tests), rep['tests_wall_avg'], rep['tests_wall_max'], goto, cancelled, reran), '',
             '**Λεπτά runner ανά workflow**', ''] + ['- %s: %d′' % (k, v) for k, v in rep['runner_min_by_workflow'].items()]
    if flaky:
        lines += ['', '**Ασταθή (απέτυχαν και πέρασαν σε rerun)**', ''] + ['- %s ×%d' % (n, c) for n, c in flaky.most_common()]
    lines += ['', ('**Όρια που ξεπεράστηκαν:** ' + ' · '.join(warn)) if warn else '**Όλα εντός ορίων.**']
    txt = '\n'.join(lines) + '\n'
    print(txt)
    sm = os.environ.get('GITHUB_STEP_SUMMARY')
    if sm:
        open(sm, 'a', encoding='utf-8').write(txt)
    for w in warn:
        print('::warning::ci-health: ' + w)


if __name__ == '__main__':
    main()
