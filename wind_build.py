#!/usr/bin/env python3
"""Alkyon: κοινό πλέγμα ανέμου για τα νερά της Κύπρου (τρέχει στο GitHub Actions κάθε 3 ώρες).
Ένα αίτημα στο Open-Meteo για όλους τους χρήστες, αντί για ένα αίτημα ανά κινητό. Το αρχείο
γράφεται στο κλαδί wind-data και το app το διαβάζει από raw.githubusercontent.com.
Χρήση: python3 wind_build.py out/cy-wind.json"""
import json, sys, time, urllib.request, datetime

S, NN, W, E = 33.0, 36.4, 31.0, 35.8   # νότια, βόρεια, δυτικά, ανατολικά (μοίρες)
N = 17                                  # 17 x 17 = 289 σημεία (~25 km)
MODELS = ['ecmwf_ifs', 'icon_eu']
HOURS = 168  # m-topcard: 7 μέρες όπως η Πρόγνωση (πριν 120)
PAST = 18    # m-topcard: οι προηγούμενες ώρες για την ταινία ώρας (πριν 1)

lat = [round(S + (NN - S) * k / (N - 1), 4) for k in range(N)]
lon = [round(W + (E - W) * k / (N - 1), 4) for k in range(N)]
la, lo = [], []
for j in range(N):
    for i in range(N):
        la.append('%.3f' % lat[j]); lo.append('%.3f' % lon[i])
url = ('https://api.open-meteo.com/v1/forecast?latitude=' + ','.join(la) + '&longitude=' + ','.join(lo) +
       '&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&past_hours=%d&forecast_hours=%d&timezone=UTC&models=%s' % (PAST, HOURS, ','.join(MODELS)))

# wx-proxy-srv (1.14.192, Κ5.1): πρώτα μέσω του Worker «wx» (αν υπάρχει WX_SRV_KEY), ΜΟΝΙΜΗ εφεδρεία απευθείας στο Open-Meteo
# με το εμπορικό κλειδί (OM_KEY → customer-api) αν υπάρχει. Χωρίς secrets: όπως πριν.
import os
def om_urls(u):
    sk, key = os.environ.get('WX_SRV_KEY', '').strip(), os.environ.get('OM_KEY', '').strip()
    base = (os.environ.get('WX_BASE', '').strip() or 'https://alkyonfishing.com/wx').rstrip('/')
    q = u.split('?', 1)[1]
    direct = ('https://customer-api.open-meteo.com/v1/forecast?' + q + '&apikey=' + key) if key else u
    out = []
    if os.environ.get('WX_OFF', '').strip() != '1':   # wx-srv-on: μέσω Worker από προεπιλογή· κλειδί μόνο αν υπάρχει
        out.append((base + '/om/api/v1/forecast?' + q, {'x-alkyon-srv': sk} if sk else {}))
    out.append((direct, {}))
    return out

data = None
for attempt in range(4):
    try:
        for i, (uu, hh) in enumerate(om_urls(url)):
            try:
                req = urllib.request.Request(uu, headers=dict({'User-Agent': 'alkyon-wind-sync'}, **hh))
                with urllib.request.urlopen(req, timeout=90) as r:
                    data = json.load(r)
                break
            except Exception as e1:
                if i == len(om_urls(url)) - 1:
                    raise
                print('worker failed, direct:', e1, file=sys.stderr)
        break
    except Exception as e:
        print('attempt', attempt + 1, 'failed:', e, file=sys.stderr)
        time.sleep(30 * (attempt + 1))
if data is None:
    sys.exit('no data')
arr = data if isinstance(data, list) else [data]
if len(arr) != N * N or 'hourly' not in arr[0]:
    sys.exit('bad answer: %d points' % len(arr))
# m-wind-fresh: το αρχείο γράφει τις ώρες μία φορά (στο πρώτο σημείο), άρα πρέπει να είναι ίδιες σε όλα
if any((p.get('hourly') or {}).get('time') != arr[0]['hourly']['time'] for p in arr):
    sys.exit('bad answer: different hours')

def r1(x):
    return None if x is None else round(x, 1)
def r0(x):
    return None if x is None else int(round(x))

out_pts = []
for k, p in enumerate(arr):
    h = p['hourly']; o = {}
    if k == 0:
        o['time'] = h['time']
    for m in MODELS:
        sp, dr = h.get('wind_speed_10m_' + m), h.get('wind_direction_10m_' + m)
        if sp and dr:
            o['wind_speed_10m_' + m] = [r1(x) for x in sp]
            o['wind_direction_10m_' + m] = [r0(x) for x in dr]
    out_pts.append({'hourly': o})

doc = {'v': 1, 'box': [S, NN, W, E], 'N': N, 'lat': lat, 'lon': lon, 'models': MODELS,
       'fetched_at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'data': out_pts}
with open(sys.argv[1] if len(sys.argv) > 1 else 'cy-wind.json', 'w') as f:
    json.dump(doc, f, separators=(',', ':'))
print('ok', len(out_pts), 'points', len(arr[0]['hourly']['time']), 'hours')
