#!/usr/bin/env python3
"""Alkyon · m-ci-speed-c: σύνοψη του net-log του Chromium όταν κόλλησε ένα goto (τρέχει μέσα στο CI, γιατί το artifact δεν
κατεβαίνει από τη συνομιλία). Δείχνει τα τοπικά αιτήματα (127.0.0.1) που δεν τελείωσαν και πού σταμάτησαν.
  python3 tools/netlog_summary.py netlog-3.json
"""
import json, sys, collections


def load(p):
    t = open(p, encoding='utf-8', errors='replace').read().rstrip()
    try:
        return json.loads(t)
    except Exception:   # ο Chromium δεν έκλεισε το αρχείο (σκοτώθηκε): κλείσιμο με το χέρι
        t = t.rstrip(',\n ')
        if not t.endswith(']}'):
            t += ']}'
        return json.loads(t)


def main(p):
    d = load(p)
    C = d['constants']
    tn = {v: k for k, v in C['logEventTypes'].items()}
    sn = {v: k for k, v in C['logSourceType'].items()}
    ph = {v: k for k, v in C['logEventPhase'].items()}
    ev = d['events']
    by = collections.defaultdict(list)
    for e in ev:
        by[e['source']['id']].append(e)
    cnt = collections.Counter(tn.get(e['type']) for e in ev)
    print('γεγονότα: %d' % len(ev))
    for k in ('SOCKET_POOL_STALLED_MAX_SOCKETS', 'SOCKET_POOL_STALLED_MAX_SOCKETS_PER_GROUP', 'HTTP_STREAM_JOB_CONTROLLER_PROXY_SERVER_RESOLVED',
              'URL_REQUEST_DELEGATE_RESPONSE_STARTED', 'TCP_CONNECT', 'SOCKET_CLOSED', 'CANCELLED'):
        if cnt.get(k):
            print('  %s: %d' % (k, cnt[k]))
    t_end = max(int(e['time']) for e in ev)
    open_reqs = []
    for sid, es in by.items():
        s0 = es[0]['source']
        if sn.get(s0['type']) != 'URL_REQUEST':
            continue
        url = None
        for e in es:
            p_ = e.get('params') or {}
            if 'url' in p_:
                url = p_['url']
                break
        if not url or '127.0.0.1' not in url:
            continue
        ended = any(tn.get(e['type']) == 'REQUEST_ALIVE' and ph.get(e['phase']) == 'PHASE_END' for e in es)
        if not ended:
            open_reqs.append((int(es[0]['time']), url, es))
    # τα πιο αργά τοπικά αιτήματα (το κόλλημα φαίνεται ως μεγάλο κενό ανάμεσα σε δύο γεγονότα· ο browser τα κλείνει στο τέλος)
    slow = []
    for sid, es in by.items():
        if sn.get(es[0]['source']['type']) != 'URL_REQUEST':
            continue
        url = next(((e.get('params') or {}).get('url') for e in es if 'url' in (e.get('params') or {})), None)
        if not url or '127.0.0.1' not in url:
            continue
        ts = [int(e['time']) for e in es]
        dur = ts[-1] - ts[0]
        if dur < 15000:
            continue
        gi = max(range(1, len(es)), key=lambda i: ts[i] - ts[i - 1]) if len(es) > 1 else 0
        g = (ts[gi] - ts[gi - 1]) / 1000 if gi else 0
        slow.append((dur, url, '%s → [%.1f″] → %s' % (tn.get(es[gi - 1]['type']) + '(' + ph.get(es[gi - 1]['phase'], '?')[6:] + ')', g, tn.get(es[gi]['type']) + '(' + ph.get(es[gi]['phase'], '?')[6:] + ')') if gi else '-', (t_end - ts[0]) / 1000))
    slow.sort(reverse=True)
    print('τοπικά αιτήματα > 15″: %d' % len(slow))
    for dur, url, gap, ago in slow[:15]:
        print('  %5.1f″ · ξεκίνησε %.0f″ πριν το τέλος · %s\n      μεγαλύτερο κενό: %s' % (dur / 1000, ago, url[-70:], gap))
    # το ίδιο για τα HTTP_STREAM_JOB / SOCKET (πού περίμεναν)
    waits = collections.Counter()
    for sid, es in by.items():
        if len(es) < 2:
            continue
        ts = [int(e['time']) for e in es]
        for i in range(1, len(es)):
            if ts[i] - ts[i - 1] > 15000:
                waits['%s: %s → %s' % (sn.get(es[0]['source']['type']), tn.get(es[i - 1]['type']), tn.get(es[i]['type']))] += 1
    print('αναμονές > 15″ ανά είδος πηγής:')
    for k, v in waits.most_common(12):
        print('  %3d × %s' % (v, k))
    print('τοπικά αιτήματα που ΔΕΝ τελείωσαν: %d' % len(open_reqs))
    for t0, url, es in sorted(open_reqs)[:20]:
        tail = ['%s%s' % (tn.get(e['type']), '' if ph.get(e['phase']) == 'PHASE_NONE' else '(' + ph.get(e['phase'], '?')[6:] + ')') for e in es[-6:]]
        print('  +%5.1f″ πριν το τέλος · %s\n      ' % ((t_end - t0) / 1000, url[-80:]) + ' → '.join(tail))
    # οι υποδοχές (sockets) προς τον τοπικό server: πόσες ανοιχτές και η τελευταία τους κίνηση
    socks = []
    for sid, es in by.items():
        if sn.get(es[0]['source']['type']) not in ('SOCKET', 'TCP_SOCKET'):
            continue
        txt = json.dumps([e.get('params') for e in es[:4]])
        if '127.0.0.1' not in txt:
            continue
        closed = any(tn.get(e['type']) in ('SOCKET_ALIVE',) and ph.get(e['phase']) == 'PHASE_END' for e in es)
        if not closed:
            socks.append((sid, es))
    print('υποδοχές προς 127.0.0.1 ακόμα ανοιχτές στο τέλος: %d' % len(socks))
    for sid, es in socks[:10]:
        print('  socket %s: ' % sid + ' → '.join('%s' % tn.get(e['type']) for e in es[-5:]) + ' · τελευταία κίνηση %.1f″ πριν το τέλος' % ((t_end - int(es[-1]['time'])) / 1000))


if __name__ == '__main__':
    for f in sys.argv[1:]:
        print('==', f)
        try:
            main(f)
        except Exception as e:
            print('δεν διαβάστηκε:', e)
