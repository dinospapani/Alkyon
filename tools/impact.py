#!/usr/bin/env python3
"""Alkyon · m-ci-speed-c (Dinos 19/12/2026, σημείο 5): ποιες ενότητες του tests/run.py χρειάζονται για μια αλλαγή.

Χάρτης `tests/impact-map.json` (ή νεότερος από το τελευταίο πράσινο run του main): αρχείο → ενότητες που το ζητούν στον browser
(μετριέται αυτόματα σε κάθε ΠΛΗΡΕΣ run από το tests/shard.py). Κανόνες, από τον πιο αυστηρό:
  1. main, Run workflow, «[full-ci]» στο μήνυμα του commit, ή αλλαγή σε κοινό αρχείο (FULL πιο κάτω) → ΠΛΗΡΕΣ
  2. αρχείο που ο χάρτης δεν ξέρει (νέο ή που δεν ζητήθηκε ποτέ στον browser), ή αρχείο «core» (το ζητά ≥ 50% των ενοτήτων) → ΠΛΗΡΕΣ
  3. αρχεία που δεν επηρεάζουν τον browser (docs, εικόνες, tests/unit, sql, garmin, watch, android, ios) → μόνο «syntax»
  4. αλλιώς → οι ενότητες του χάρτη για κάθε αρχείο (+ «syntax»)
Το ΜΕΡΙΚΟ CI είναι μόνο για γρήγορη ματιά στα branches· πριν από κάθε merge χρειάζεται ΠΛΗΡΕΣ πράσινο run.

  python3 tools/impact.py --files a.js b.css                 εκτύπωση απόφασης
  python3 tools/impact.py --base origin/main                  αλλαγές από git diff
  python3 tools/impact.py --check                             ποια αρχεία της εφαρμογής δεν ξέρει ο χάρτης (→ πλήρες CI)
  (στο CI) --github-out → γράφει mode/shards/only στο GITHUB_OUTPUT και only.json
"""
import fnmatch, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
MAP = os.path.join(REPO, 'tests', 'impact-map.json')
TIMES = os.path.join(REPO, 'tests', 'shard-times.json')
# m-ci-speed-d (1/1/2027, Dot 9,5 GO): κομμάτια του ΠΛΗΡΟΥΣ CI. Επιστροφή στο παλιό: 8. Όχι 16 όσο η ομάδα Χάρτη (~21′) δεν σπάει.
FULL_SHARDS = 12
# κοινά: αλλαγή → πλήρες CI
FULL = ['tests/run.py', 'tests/run_env.py', 'tests/shard.py', 'tests/gotoretry.py', 'tests/fakeom.py', 'tests/server.mjs',
        'tests/*.json', 'tests/fixtures/*', 'tests/import-fixtures/*', '.github/workflows/*', 'tools/impact.py', 'tools/*.py', 'tools/*.mjs',
        'v4/core.js', 'v4/store.js', 'v4/shell.js', 'v4/ui.js', 'v4/common.js', 'v4/sw.js', 'sw.js', 'v4/index.html', 'index.html',
        'v4/help.js', 'i18n.js', 'i18n-en.js', 'version.js', 'v4/*.css', 'packs/*', 'packs/**', 'build_edge.py', 'native.js']
# δεν φορτώνονται στον browser των tests (τα ελέγχουν unit/SQL/build)
NONE = ['*.md', '**/*.md', '*.png', '*.jpg', '*.webp', '*.svg', 'img/**', 'tests/unit/*', 'tests/unit/**', 'tests/sql/*', 'sql/*',
        'garmin/**', 'watch/**', 'android/**', 'ios/**', 'cloudflare/**', 'store/**', 'github/**', 'tools/pre-push.sh', 'LICENSE']
APPFILES = ['v4/*.js', '*.js', 'v4/*.css', '*.html', 'v4/*.html']


def m(path, pats):
    return any(fnmatch.fnmatch(path, p) for p in pats)


def load_map(path=None):
    for p in [path, MAP]:
        if p and os.path.exists(p):
            try:
                return json.load(open(p, encoding='utf-8'))
            except Exception:
                pass
    return None


def decide(files, imap, msg='', event='push', ref=''):
    why = []
    if event != 'push' or ref == 'refs/heads/main':
        return 'full', ['%s / %s → πάντα πλήρες' % (event, ref or '?')], []
    if '[full-ci]' in (msg or ''):
        return 'full', ['[full-ci] στο commit'], []
    if not files:
        return 'full', ['δεν βρέθηκαν αλλαγές (ασφαλές: πλήρες)'], []
    if not imap:
        return 'full', ['δεν υπάρχει χάρτης επηρεασμού'], []
    secs = set()
    for f in files:
        if m(f, FULL):
            return 'full', ['κοινό αρχείο: ' + f], []
        if m(f, NONE):
            why.append('%s: εκτός browser' % f)
            continue
        if f in imap.get('core', []):
            return 'full', ['αρχείο «core» (το ζητούν οι περισσότερες ενότητες): ' + f], []
        ts = imap.get('files', {}).get(f)
        if not ts:
            return 'full', ['ο χάρτης δεν ξέρει το ' + f], []
        secs |= set(ts)
        why.append('%s → %d ενότητες' % (f, len(ts)))
    return 'partial', why, sorted(secs | {'syntax'})


def shards_for(secs):
    try:
        tm = json.load(open(TIMES, encoding='utf-8'))
    except Exception:
        tm = {}
    tot = sum(tm.get(t[:40], 15) for t in secs)
    return max(1, min(8, -(-tot // 240)))   # ~4′ ανά κομμάτι


def changed(base):
    r = subprocess.run(['git', 'diff', '--name-only', base + '...HEAD'], capture_output=True, text=True, cwd=REPO)
    return [l for l in r.stdout.split('\n') if l.strip()]


def check(imap):
    import glob
    known = set(imap.get('files', {})) | set(imap.get('core', [])) if imap else set()
    miss = []
    for pat in APPFILES:
        for f in sorted(glob.glob(os.path.join(REPO, pat))):
            rel = os.path.relpath(f, REPO)
            if not m(rel, FULL) and not m(rel, NONE) and rel not in known:
                miss.append(rel)
    return miss


def main():
    a = sys.argv[1:]
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    imap = load_map(opt('--map'))
    if '--check' in a:
        miss = check(imap)
        print('χάρτης: %d αρχεία, %d core' % (len((imap or {}).get('files', {})), len((imap or {}).get('core', []))))
        print('αρχεία που δεν ξέρει (αλλαγή τους → ΠΛΗΡΕΣ CI): %d' % len(miss))
        for f in miss:
            print('  ' + f)
        return
    if '--files' in a:
        files = a[a.index('--files') + 1:]
    elif '--files-from' in a:
        files = [l.strip() for l in open(opt('--files-from'), encoding='utf-8') if l.strip()]
    else:
        files = changed(opt('--base', 'origin/main'))
    mode, why, secs = decide(files, imap, os.environ.get('CI_MSG', ''), opt('--event', 'push'), opt('--ref', ''))
    n = FULL_SHARDS if mode == 'full' else shards_for(secs)
    print('CI: %s · %d κομμάτια' % ('ΠΛΗΡΕΣ' if mode == 'full' else 'ΜΕΡΙΚΟ', n))
    for w in why:
        print('  ' + w)
    if mode == 'partial':
        print('  ενότητες: %d' % len(secs))
    out = opt('--only-out')
    if out and mode == 'partial':
        json.dump(secs, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
    gh = os.environ.get('GITHUB_OUTPUT')
    if '--github-out' in a and gh:
        with open(gh, 'a') as f:
            f.write('mode=%s\nshards=%s\nn=%d\n' % (mode, json.dumps(list(range(n))), n))
    if '--regex' in a and mode == 'partial':   # για το tools/pre-push.sh
        print('REGEX=' + '|'.join(re.escape(t) for t in secs))


if __name__ == '__main__':
    main()
