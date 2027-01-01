#!/usr/bin/env python3
"""Alkyon · m-ci-speed-d (1/1/2027): πού πήγε ο χρόνος ενός run. Μόνο πληροφορία, δεν κρίνει το CI.

  python3 tools/ci_report.py jobs.json shard-0.json shard-1.json …
jobs.json = απάντηση του GitHub (actions/runs/<id>/attempts/<n>/jobs). Γράφει στο GITHUB_STEP_SUMMARY και στην οθόνη.
"""
import datetime, json, os, re, sys


def ts(s):
    return datetime.datetime.fromisoformat(s.replace('Z', '+00:00')) if s else None


def ms(x):
    return '%d:%02d' % (x // 60, x % 60) if x is not None else '—'


def report(jobs, shards, now=None):
    now = now or datetime.datetime.now(datetime.timezone.utc)
    sec = lambda a, b: max(0, int((b - a).total_seconds())) if a and b else None
    by = {d['shard']: d for d in shards}
    rows, runner, first, last = [], 0, None, None
    for j in jobs:
        c, s, e = ts(j.get('created_at')), ts(j.get('started_at')), ts(j.get('completed_at')) or now
        if not s or j.get('conclusion') == 'skipped':
            continue
        runner += sec(s, e)
        first, last = min(first or s, s), max(last or e, e)
        m = re.match(r'browser \((\d+)\)', j['name'])
        st = next((x for x in j.get('steps', []) if x['name'].startswith('Έλεγχοι στον browser')), {}) if m else {}
        d = by.get(int(m.group(1)), {}) if m else {}
        rows.append((int(m.group(1)) if m else -1, j['name'], sec(c, s), sec(s, ts(st.get('started_at'))), sec(ts(st.get('started_at')), ts(st.get('completed_at'))), d.get('est'), sec(s, e)))
    rows.sort()
    out = ['### Χρόνοι', '', '| job | ουρά | προετοιμασία | έλεγχοι | εκτίμηση | σύνολο |', '|---|---|---|---|---|---|']
    out += ['| %s | %s | %s | %s | %s | %s |' % ((r[1],) + tuple(ms(x) for x in r[2:])) for r in rows]
    ex = [r[4] for r in rows if r[4]]
    out += ['', 'Από την αρχή ως τώρα: **%s** · runner: **%.1f′** · μέγιστη ουρά: %s' % (ms(sec(first, last)), runner / 60, ms(max([r[2] or 0 for r in rows] or [0])))]
    if ex:
        out.append('Κομμάτια: %d · πιο αργό %s · πιο γρήγορο %s · διαφορά %s' % (len(ex), ms(max(ex)), ms(min(ex)), ms(max(ex) - min(ex))))
    new = [(t, est, d.get('times', {}).get(t)) for d in shards for t, est in d.get('new', {}).items()]
    if new:
        out += ['', 'Νέες ενότητες (εκτίμηση → πραγματικά): ' + ' · '.join('%s %d″ → %s″' % (t, a, b if b is not None else '?') for t, a, b in new[:12])]
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    J = json.load(open(sys.argv[1], encoding='utf-8'))['jobs']
    S = [json.load(open(f, encoding='utf-8')) for f in sys.argv[2:]]
    t = report(J, S)
    print(t)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8').write(t)
