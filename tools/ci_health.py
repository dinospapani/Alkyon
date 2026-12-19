#!/usr/bin/env python3
"""Alkyon · ci-health (m-ci-speed-b, σημείο 15, Dinos 19/12/2026).

Εβδομαδιαία ματιά στο CI της προηγούμενης εβδομάδας (μόνο ανάγνωση του GitHub API, με το GH_TOKEN του workflow):
  - «Alkyon tests»: μέσος/μέγιστος χρόνος (wall) των runs που ολοκληρώθηκαν
  - λεπτά runner ανά workflow (άθροισμα διάρκειας των jobs), και του SDB
  - επαναλήψεις `Page.goto` (γραμμή «goto retries: N» του job «complete»)
  - ασταθή tests: run που απέτυχε και μετά πέρασε στο ίδιο commit (rerun) → τα ονόματα από τη γραμμή «FAILED:» της 1ης προσπάθειας
  - runs που ακυρώθηκαν ή ξανάτρεξαν
Γράφει Job Summary και ci-health.json. Όρια: χρόνος > 10′ · > 3 goto την εβδομάδα · ίδιο ασταθές ≥ 2 · λεπτά > CI_TARGET_MIN.
Βγαίνει πάντα με 0 (αναφορά, όχι πύλη)· τα όρια που ξεπεράστηκαν γράφονται ως ::warning.
"""
import datetime as dt, json, os, re, subprocess, sys, collections

REPO = os.environ.get('GITHUB_REPOSITORY', 'dinospapani/Alkyon')
DAYS = int(os.environ.get('CI_DAYS', '7'))
TARGET = float(os.environ.get('CI_TARGET_MIN', '0') or 0)   # λεπτά runner/εβδομάδα για «Alkyon tests» (από την αναφορά m-ci-speed)
since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=DAYS)


def api(path, raw=False):
    r = subprocess.run(['gh', 'api', '-H', 'Accept: application/vnd.github+json', path], capture_output=True, text=True)
    if r.returncode:
        return None if not raw else ''
    return r.stdout if raw else json.loads(r.stdout or 'null')


def ts(s):
    return dt.datetime.fromisoformat(s.replace('Z', '+00:00')) if s else None


def runs():
    out, page = [], 1
    while page < 30:
        d = api('repos/%s/actions/runs?per_page=100&page=%d&created=>=%s' % (REPO, page, since.strftime('%Y-%m-%d')))
        rs = (d or {}).get('workflow_runs', [])
        out += rs
        if len(rs) < 100:
            break
        page += 1
    return [r for r in out if ts(r['created_at']) >= since]


def jobs(run_id, attempt=None):
    p = 'repos/%s/actions/runs/%d%s/jobs?per_page=100' % (REPO, run_id, '/attempts/%d' % attempt if attempt else '')
    return (api(p) or {}).get('jobs', [])


def mins(j):
    a, b = ts(j.get('started_at')), ts(j.get('completed_at'))
    return (b - a).total_seconds() / 60 if a and b and b > a else 0


def log_of(job_id):
    return api('repos/%s/actions/jobs/%d/logs' % (REPO, job_id), raw=True) or ''


def main():
    rs = runs()
    by_wf = collections.defaultdict(float)
    tests, goto, flaky, cancelled, reran = [], 0, collections.Counter(), 0, 0
    for r in rs:
        js = jobs(r['id'])
        by_wf[r['name']] += sum(mins(j) for j in js)
        if r['conclusion'] == 'cancelled':
            cancelled += 1
        if (r.get('run_attempt') or 1) > 1:
            reran += 1
        if r['name'] != 'Alkyon tests' or r['status'] != 'completed':
            continue
        wall = (ts(r['updated_at']) - ts(r['run_started_at'] or r['created_at'])).total_seconds() / 60
        tests.append(wall)
        for j in js:
            if j['name'] == 'complete':
                m = re.search(r'goto retries: (\d+)', log_of(j['id']))
                goto += int(m.group(1)) if m else 0
        if r['conclusion'] == 'success' and (r.get('run_attempt') or 1) > 1:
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
    warn = []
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
