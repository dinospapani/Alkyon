#!/usr/bin/env python3
"""Alkyon · m-deploy-gate (1/1/2027, κρίση Dot): δύο έλεγχοι πριν από το deploy του server. Σφάλμα ή αμφιβολία → άρνηση.

  edge_guard.py env --repo R
      Το environment «edge-prod» υπάρχει και δέχεται ΜΟΝΟ το main. Εκεί μένει το κλειδί, ώστε κανένας άλλος κλάδος να μην το διαβάζει.
  edge_guard.py rollback --repo R --sha S --build fn=αποτύπωμα [--build …]
      Επιστροφή χωρίς νέο CI μόνο σε SHA που αποδεδειγμένα είχε ανέβει σωστά, για ΚΑΘΕ function που ζητήθηκε, με το ίδιο αποτύπωμα:
      (α) artifact «edge-deployed-<sha>» επιτυχημένου edge-deploy από το main, ή (β) tools/edge-known-good.json. Και όχι στη λίστα blocked.
"""
import datetime, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ci_gate as G

ENV = 'edge-prod'
WORKFLOW = '.github/workflows/edge-deploy.yml'
FNS = ('quick-processor', 'watch', 'vf-collect')


def get(path):
    import subprocess
    r = subprocess.run(['gh', 'api', path], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError('GitHub API: ' + (r.stderr or r.stdout).strip()[:300])
    return json.loads(r.stdout)


def check_env(env, policies):
    if env.get('name') != ENV:
        return 'άλλο environment'
    d = env.get('deployment_branch_policy') or {}
    if d.get('custom_branch_policies') is not True or d.get('protected_branches') is not False:
        return 'το «%s» δεν περιορίζει τους κλάδους' % ENV
    if [(p.get('name'), p.get('type', 'branch')) for p in policies] != [('main', 'branch')]:
        return 'το «%s» πρέπει να δέχεται μόνο το main' % ENV
    return None


def proven(fn, sha, build, known, records, today):
    """Πού αποδεικνύεται ότι αυτή η function ανέβηκε από αυτό το SHA με αυτό το αποτύπωμα· None αν πουθενά."""
    for k in known:
        if (k['fn'], k['sha'], k['build']) == (fn, sha, build) and today <= k['until']:
            return 'run %s (%s)' % (k['run'], k['date'])
    for run, rec in records:
        if rec.get('v') == 1 and rec.get('sha') == sha and rec.get('run') == run['id'] and (rec.get('fns') or {}).get(fn) == build:
            return 'run %s (%s)' % (run['id'], run['run_started_at'][:10])
    return None


def good_run(r, repo):
    return (r['path'].split('@')[0] == WORKFLOW and r['head_branch'] == 'main' and r['event'] == 'workflow_dispatch' and r['status'] == 'completed'
            and r['conclusion'] == 'success' and ((r.get('head_repository') or {}).get('full_name') or '').lower() == repo.lower())


def rollback(repo, sha, builds):
    if not re.fullmatch(r'[0-9a-f]{40}', sha) or not builds or any(f not in FNS or not re.fullmatch(r'[0-9a-f]{12}', b) for f, b in builds.items()):
        raise RuntimeError('λάθος SHA ή αποτύπωμα')
    K = json.load(open(os.path.join(HERE, 'edge-known-good.json'), encoding='utf-8'))
    for b in K['blocked']:
        if b['sha'] == sha:
            return False, ['μπλοκαρισμένο για επιστροφή: ' + b['why']]
    records = []
    for a in G.api('repos/%s/actions/artifacts?name=edge-deployed-%s' % (repo, sha), 'artifacts'):
        if a['expired'] or a['name'] != 'edge-deployed-' + sha:
            continue
        r = get('repos/%s/actions/runs/%d' % (repo, a['workflow_run']['id']))
        if good_run(r, repo):
            records.append((r, G.read_json(repo, a['id'], 'edge-deployed.json')))
    today, log, ok = datetime.date.today().isoformat(), [], True
    for fn, b in sorted(builds.items()):
        w = proven(fn, sha, b, K['known'], records, today)
        ok = ok and bool(w)
        log.append('%s %s: %s' % (fn, b, 'είχε ανέβει σωστά, ' + w if w else 'ΔΕΝ αποδεικνύεται ότι ανέβηκε ποτέ από αυτό το SHA'))
    return ok, log


def main(a):
    repo = a[a.index('--repo') + 1]
    if a[0] == 'env':
        why = check_env(get('repos/%s/environments/%s' % (repo, ENV)), G.api('repos/%s/environments/%s/deployment-branch-policies' % (repo, ENV), 'branch_policies'))
        print('::error::Κανένα deploy: ' + why if why else '✅ environment «%s»: μόνο main' % ENV)
        return 1 if why else 0
    if a[0] == 'rollback':
        ok, log = rollback(repo, a[a.index('--sha') + 1], dict(a[i + 1].split('=', 1) for i, x in enumerate(a) if x == '--build'))
        for l in log:
            print('  ' + l)
        print('✅ επιτρεπτή επιστροφή' if ok else '::error::Κανένα deploy: η επιστροφή δέχεται μόνο έκδοση που αποδεδειγμένα είχε ανέβει σωστά')
        return 0 if ok else 1
    raise RuntimeError('άγνωστη εντολή')


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:
        print('::error::Κανένα deploy: ο έλεγχος δεν ολοκληρώθηκε (%s)' % e)
        sys.exit(1)
