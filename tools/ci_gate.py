#!/usr/bin/env python3
"""Alkyon · m-deploy-gate (1/1/2027, Dinos 16:46 και 17:43, Dot 9,5 GO): πύλη πριν από το deploy του server.

Περνά ΜΟΝΟ αν υπάρχει ΠΛΗΡΕΣ πράσινο «Alkyon tests» στο ίδιο ακριβώς SHA. Πριν αρκούσε οποιοδήποτε πράσινο, άρα και ΜΕΡΙΚΟ.
Απόδειξη είναι το artifact «full-ci-<SHA>-a<προσπάθεια>»: το ανεβάζει το τελευταίο βήμα του job «complete» (tests.yml),
μόνο σε πλήρες run και μόνο αφού περάσουν όλα τα jobs και ο έλεγχος «κάθε ενότητα έτρεξε ακριβώς μία φορά».
Ό,τι λείπει, δεν διαβάζεται ή δεν ταιριάζει → άρνηση (έξοδος 1), ποτέ «μάλλον εντάξει».

  GH_TOKEN=… python3 tools/ci_gate.py --repo dinospapani/Alkyon --sha <40 χαρακτήρες>
"""
import datetime, json, re, subprocess, sys

WORKFLOW = '.github/workflows/tests.yml'
MAX_AGE_DAYS = 7   # πιο παλιό CI → ξανατρέχει πριν το deploy
HARMLESS = ('success', 'cancelled', 'skipped', 'neutral')   # νεότερο run με άλλο αποτέλεσμα (failure, timed_out, …) μπλοκάρει


def ts(s):
    return datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))


def proof_name(sha, attempt):
    return 'full-ci-%s-a%d' % (sha, attempt)


def check_run(r, sha, repo, arts, jobs, now):
    """None αν το run είναι έγκυρη απόδειξη, αλλιώς ο λόγος της άρνησης."""
    if r['head_sha'] != sha:
        return 'άλλο SHA'
    if r['path'].split('@')[0] != WORKFLOW:
        return 'άλλο workflow'
    if ((r.get('head_repository') or {}).get('full_name') or '').lower() != repo.lower():
        return 'άλλο repo'
    if r['status'] != 'completed':
        return 'δεν τελείωσε'
    if r['conclusion'] != 'success':
        return 'δεν είναι πράσινο (%s)' % r['conclusion']
    if now - ts(r['run_started_at']) > datetime.timedelta(days=MAX_AGE_DAYS):
        return 'παλιό (πάνω από %d μέρες)' % MAX_AGE_DAYS
    a = [x for x in arts if x['name'] == proof_name(sha, r['run_attempt'])]
    if not a:
        return 'δεν έχει απόδειξη πλήρους CI (μερικό, ή παλιότερη προσπάθεια)'
    if not any(not x['expired'] and x['workflow_run']['id'] == r['id'] and x['workflow_run']['head_sha'] == sha for x in a):
        return 'η απόδειξη έληξε ή ανήκει σε άλλο run'
    # δεύτερος, ανεξάρτητος έλεγχος από τα ίδια τα jobs
    names = [j['name'] for j in jobs]
    if names.count('fast') != 1 or names.count('complete') != 1 or not any(re.fullmatch(r'browser \(\d+\)', n) for n in names):
        return 'λείπουν jobs (fast, browser, complete)'
    bad = [j['name'] for j in jobs if j['status'] != 'completed' or j['conclusion'] != 'success']
    if bad:
        return 'jobs που δεν πέρασαν: ' + ', '.join(bad)
    return None


def judge(sha, repo, runs, get_arts, get_jobs, now):
    """(ok, μηνύματα). get_arts / get_jobs: id run → λίστα."""
    if not re.fullmatch(r'[0-9a-f]{40}', sha or ''):
        return False, ['χρειάζεται πλήρες SHA (40 χαρακτήρες)']
    mine = [r for r in runs if r['head_sha'] == sha]
    if not mine:
        return False, ['δεν υπάρχει «Alkyon tests» για αυτό το SHA']
    log = []
    for r in sorted(mine, key=lambda r: ts(r['run_started_at']), reverse=True):   # από το νεότερο
        green = r['status'] == 'completed' and r['conclusion'] == 'success'
        why = check_run(r, sha, repo, get_arts(r['id']) if green else [], get_jobs(r['id']) if green else [], now)
        log.append('#%s (%s, προσπάθεια %s): %s' % (r['run_number'], r['head_branch'], r['run_attempt'], why or 'πλήρες και πράσινο'))
        if why is None:
            return True, log
        if r['status'] == 'completed' and r['conclusion'] not in HARMLESS:
            return False, log + ['το πιο πρόσφατο αποτέλεσμα σε αυτό το SHA είναι αποτυχία, δεν μετρά παλιότερο πράσινο']
    return False, log


def api(path, key):
    """Όλες οι σελίδες. Κάθε σφάλμα του GitHub σταματά την πύλη."""
    out, page = [], 1
    while True:
        r = subprocess.run(['gh', 'api', '%s%sper_page=100&page=%d' % (path, '&' if '?' in path else '?', page)], capture_output=True, text=True)
        if r.returncode:
            raise RuntimeError('GitHub API: ' + (r.stderr or r.stdout).strip()[:300])
        d = json.loads(r.stdout)
        out += d[key]
        if len(out) >= d['total_count']:
            return out
        if not d[key]:
            raise RuntimeError('GitHub API: λιγότερα αποτελέσματα από όσα δήλωσε')
        page += 1


def main(a):
    repo, sha = a[a.index('--repo') + 1], a[a.index('--sha') + 1]
    base = 'repos/%s/actions' % repo
    ok, log = judge(sha, repo, api('%s/workflows/tests.yml/runs?head_sha=%s' % (base, sha), 'workflow_runs') if re.fullmatch(r'[0-9a-f]{40}', sha) else [],
                    lambda i: api('%s/runs/%d/artifacts' % (base, i), 'artifacts'),
                    lambda i: api('%s/runs/%d/jobs?filter=latest' % (base, i), 'jobs'),
                    datetime.datetime.now(datetime.timezone.utc))
    for l in log:
        print('  ' + l)
    if ok:
        print('✅ πλήρες πράσινο CI για το ' + sha)
        return 0
    print('::error::Κανένα deploy: δεν υπάρχει έγκυρο ΠΛΗΡΕΣ πράσινο «Alkyon tests» για το %s. Τρέξε πλήρες CI στο ίδιο SHA.' % sha)
    return 1


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:
        print('::error::Κανένα deploy: η πύλη δεν μπόρεσε να ελέγξει το CI (%s)' % e)
        sys.exit(1)
