#!/usr/bin/env python3
"""Πληρότητα φραγμάτων: βρίσκει το πιο πρόσφατο Excel του Τμήματος Αναπτύξεως Υδάτων (gov.cy),
το διαβάζει και γράφει dams_levels.json.
Πρώτη πηγή (m-dams-api, 19/12): το JSON του επίσημου dashboard της ΤΑΥ (dams.wdd.moa.gov.cy),
ημερήσιο, 21 φράγματα. Αν αποτύχει ή φαίνεται λάθος → τα Excel του gov.cy όπως πριν.
Χρήση:  python3 dams_build.py               (API, αλλιώς gov.cy)
        python3 dams_build.py αρχείο.xlsx   (τοπικό αρχείο, για δοκιμή)"""
import sys, re, json, io, datetime, urllib.request, urllib.parse

PAGE = 'https://www.gov.cy/moa-wdd/documents/tamieytires-neroy-fragmata-ydatodexamenes/plirotita-fragmaton/'
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'el-GR,el;q=0.9,en;q=0.8'}
SKIP = ('ΟΛΙΚΟ', 'ΣΥΝΟΛΟ', 'ΝΟΤΙΟΣ', 'ΠΑΦΟΣ', 'ΧΡΥΣΟΧΟΥ', 'ΛΕΥΚΩΣΙΑ', 'ΦΡΑΓΜΑ', 'ΤΑΜΙΕΥΤΗΡ')

API = 'https://dams.wdd.moa.gov.cy/api/'
# ίδια σειρά και ίδια ελληνικά ονόματα με τα Excel της ΤΑΥ (η εφαρμογή ταιριάζει ονόματα με nrm())
GR = {'Kouris': 'Κούρης', 'Kalavasos': 'Καλαβασός', 'Lefkara': 'Λεύκαρα', 'Dipotamos': 'Διπόταμος',
      'Germasogeia': 'Γερμασόγεια', 'Arminou': 'Αρμίνου', 'Polemidia': 'Πολεμίδια', 'Achna': 'Αχνα',
      'Asprokremmos': 'Ασπρόκρεμμος', 'Kannaviou': 'Κανναβιού', 'Mavrokolympos': 'Μαυροκόλυμπος',
      'Evretou': 'Ευρέτου', 'Argaka': 'Αργάκα', 'Pomos': 'Πωμός', 'Agia Marina': 'Αγία Μαρίνα',
      'Vyzakia': 'Βυζακιά', 'Xyliatos': 'Ξυλιάτος', 'Kalopanayiotis': 'Καλοπαναγιώτης',
      'Tamasou': 'Ταμασός', 'Klirou': 'Κλήρου-Μαλούντα', 'Solea': 'Σολέα'}


def getjson(path):
    req = urllib.request.Request(API + path, headers={'User-Agent': 'AlkyonDamsSync/1.0 (+https://alkyonfishing.com)',
                                                      'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def interp(series, day):
    """Τιμή στη μέρα day από σειρά [{date, value}] (γραμμική ανάμεσα στα δύο κοντινότερα σημεία, έως 31 μέρες)."""
    pts = sorted((datetime.date.fromisoformat(p['date']), num(p['value'])) for p in series or [] if num(p.get('value')) is not None)
    for (d0, v0), (d1, v1) in zip(pts, pts[1:]):
        if d0 <= day <= d1 and (d1 - d0).days <= 31:
            return v0 if d1 == d0 else v0 + (v1 - v0) * (day - d0).days / (d1 - d0).days
    for d0, v0 in pts:
        if d0 == day:
            return v0
    return None


def month_ends(lst):
    """m-dams-look: η ΤΑΥ γράφει από τον 2/2026 ΜΙΑ τιμή τον μήνα με ημερομηνία «-15», που είναι η τελευταία του μήνα
    (Δεκ 2026 «15» = τιμή 23/12, όχι 15/12). Αν δεν υπάρχει η «-01» του επόμενου μήνα, η «-15» παίρνει την ημερομηνία του τέλους."""
    have = {x['date'] for x in lst or []}
    out = []
    for x in lst or []:
        d = x['date']
        if d >= '2026-02' and d[8:] == '15':
            y, m = int(d[:4]), int(d[5:7])
            nx = datetime.date(y + m // 12, m % 12 + 1, 1)
            if nx.isoformat() not in have:
                d = (nx - datetime.timedelta(days=1)).isoformat()
        out.append({'date': d, 'value': x['value']})
    return sorted(out, key=lambda x: x['date'])


def year_hist(lst, date, cap):
    """Πληρότητα % στο τέλος των 12 προηγούμενων μηνών (None = δεν υπάρχει μέτρηση ως 3 μέρες από το τέλος)."""
    pts = [(datetime.date.fromisoformat(x['date']), num(x['value'])) for x in lst or []]
    pts = [q for q in pts if q[1] is not None]
    out = []
    for k in range(12, 0, -1):
        i = date.year * 12 + date.month - 1 - k + 1
        end = datetime.date(i // 12, i % 12 + 1, 1) - datetime.timedelta(days=1)
        near = sorted((abs((a - end).days), v) for a, v in pts if abs((a - end).days) <= 3)
        out.append(round(near[0][1] / cap * 100, 1) if near else None)
    return out


def week(dl, date, cap):
    """Μεταβολή 7 ημερών σε μονάδες %, από μέτρηση 7–10 μέρες πριν. Χωρίς τέτοια μέτρηση: None (ποτέ από πιο κοντινή)."""
    for back in range(7, 11):
        d0 = (date - datetime.timedelta(days=back)).isoformat()
        if d0 in dl and date.isoformat() in dl:
            return round((dl[date.isoformat()] - dl[d0]) / cap * 100, 1), d0
    return None, None


def old_days():
    """Οι ημερήσιες τιμές που κρατήσαμε: το API δίνει μόνο τον τρέχοντα μήνα, άρα στις 1–7 του μήνα η βάση είναι στον προηγούμενο."""
    try:
        j = json.load(open('dams_levels.json', encoding='utf-8'))
        return {n: dict(zip(j.get('days') or [], d.get('dv') or [])) for n, d in j['dams'].items()}
    except Exception:
        return {}


def from_api():
    lt = getjson('latest')
    caps = {d['name']: num(d.get('capacity')) for d in lt['dams']}
    mk = lt['monthKey']
    days = sorted({int(k) for v in lt['daily'].values() for k in v})
    if not days:
        raise ValueError('api: no daily values')
    date = datetime.date.fromisoformat('%s-%02d' % (mk, days[-1]))
    if (datetime.date.today() - date).days > 21:
        raise ValueError('api: data too old %s' % date)
    try:
        hist = getjson('historical/storage')
    except Exception as e:
        print('api history fail', e)
        hist = {}
    try:
        ly_day = date.replace(year=date.year - 1)
    except ValueError:  # 29/2
        ly_day = date - datetime.timedelta(days=365)
    kept, keep = old_days(), []
    for i in range(11):
        keep.append((date - datetime.timedelta(days=10 - i)).isoformat())
    dams = {}
    for en, cap in caps.items():
        dl = {int(k): num(v) for k, v in (lt['daily'].get(en) or {}).items() if num(v) is not None}
        if not cap or cap <= 0 or days[-1] not in dl:
            continue
        stor = dl[days[-1]]
        if stor < 0 or stor > cap * 1.15:
            raise ValueError('api: bad value %s %s / %s' % (en, stor, cap))
        prev = dl.get(days[-1] - 1)
        hs = month_ends(hist.get(en))
        ly = interp(hs, ly_day)
        dd = {k: v for k, v in (kept.get(GR.get(en, en)) or {}).items() if v is not None}
        dd.update({'%s-%02d' % (mk, k): v for k, v in dl.items()})
        d7, d7f = week(dd, date, cap)
        dams[GR.get(en, en)] = {
            'cap': round(cap, 3), 'stor': round(stor, 3), 'pct': round(stor / cap * 100, 1),
            'in24': None if prev is None else round(stor - prev, 3), 'inSince': None,
            'ly': None if ly is None else round(ly, 3), 'lyPct': None if ly is None else round(ly / cap * 100, 1),
            'max': None, 'maxDate': None, 'd7': d7, 'd7f': d7f, 'yr': year_hist(hs, date, cap),
            'dv': [None if dd.get(k) is None else round(dd[k], 3) for k in keep]}
    if len(dams) < 15:
        raise ValueError('api: few dams %d' % len(dams))
    return date.isoformat(), dams, None


def get(url):
    # 1) curl_cffi: μιμείται τον Chrome (και στο TLS), περνά τα περισσότερα φίλτρα κατά των bots
    try:
        from curl_cffi import requests as cr
        r = cr.get(url, impersonate='chrome', timeout=60, headers={'Accept-Language': UA['Accept-Language']})
        if r.status_code == 200:
            return r.content, str(r.url)
        print('curl_cffi', r.status_code, url)
    except ImportError:
        pass
    except Exception as e:
        print('curl_cffi fail', url, e)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(), r.geturl()


def find_xlsx():
    """Επιστρέφει λίστα με URLs .xlsx από τη σελίδα (και από υποσελίδες εγγράφων), πρώτα τα πιο πρόσφατα."""
    html, base = get(PAGE)
    html = html.decode('utf-8', 'replace')
    links = [urllib.parse.urljoin(base, h) for h in re.findall(r'href="([^"]+)"', html)]
    xl = [u for u in links if re.search(r'\.xlsx?(\?|$)', u, re.I)]
    if not xl:  # ίσως τα αρχεία είναι σε υποσελίδες
        subs = [u for u in links if 'plirotita' in u.lower() and u.rstrip('/') != PAGE.rstrip('/')][:10]
        for s in subs:
            try:
                h, b = get(s)
                xl += [urllib.parse.urljoin(b, x) for x in re.findall(r'href="([^"]+\.xlsx?[^"]*)"', h.decode('utf-8', 'replace'), re.I)]
            except Exception as e:
                print('subpage fail', s, e)
    # προτίμηση στα ελληνικά «-GR» αρχεία, όχι στα Graphs/EN
    def score(u):
        n = urllib.parse.unquote(u).upper()
        return (('GR' in n) - ('GRAPH' in n) - ('-EN' in n), n)
    seen = []
    for u in sorted(xl, key=score, reverse=True):
        if u not in seen:
            seen.append(u)
    return seen


def num(v):
    if v is None or v == '':
        return None
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).replace(',', '.').replace('%', '').strip())
    except ValueError:
        return None


def parse(data):
    import openpyxl
    wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True, read_only=True)
    ws = None
    for name in wb.sheetnames:
        if name.upper().startswith('ΙΣΤΟΣΕΛΙΔΑ-GR') or name.lower() == 'sorted':
            ws = wb[name]
            break
    if ws is None:
        ws = wb[wb.sheetnames[0]]
    date = None
    total = None
    dams = {}
    for row in ws.iter_rows(values_only=True):
        cells = list(row) + [None] * 10
        if date is None:
            for c in cells[:12]:
                if isinstance(c, datetime.datetime):
                    date = c.date().isoformat()
                    break
        # όνομα: πρώτο κείμενο στις 3 πρώτες στήλες· τα νούμερα αρχίζουν 3 στήλες μετά (Ε–M στο αρχείο του ΤΑΥ)
        ni = next((i for i in range(3) if isinstance(cells[i], str) and cells[i].strip()), None)
        if ni is None:
            continue
        nm = cells[ni]
        nm = re.sub(r'\s+', ' ', nm).strip()
        if isinstance(cells[ni + 1], (int, float)) or isinstance(cells[ni + 2], (int, float)):
            continue  # π.χ. ο πίνακας εισροής ανά μήνα κάτω από τα φράγματα
        if 'ΓΕΝΙΚΟ' in nm.upper() and num(cells[ni + 3]) and num(cells[ni + 6]) is not None:
            total = {'cap': round(num(cells[ni + 3]), 3), 'stor': round(num(cells[ni + 6]), 3)}
            total['pct'] = round(total['stor'] / total['cap'] * 100, 1)
        if not nm or any(s in nm.upper() for s in SKIP):
            continue
        cap, in24, insince, stor, pct, ly, lypct, mx, mxd = cells[ni + 3:ni + 12]
        cap, stor, pct = num(cap), num(stor), num(pct)
        if cap is None or stor is None or cap <= 0:
            continue
        if pct is None:
            pct = stor / cap * 100
        elif pct <= 1.0 and stor / cap > 0.02:  # ποσοστό ως κλάσμα
            pct *= 100
        if isinstance(mxd, datetime.datetime):
            mxd = mxd.strftime('%d/%m')
        lyp = num(lypct)
        if lyp is not None and lyp <= 1.0 and (num(ly) or 0) / cap > 0.02:
            lyp *= 100
        dams[nm] = {
            'cap': round(cap, 3), 'stor': round(stor, 3), 'pct': round(pct, 1),
            'in24': num(in24), 'inSince': num(insince),
            'ly': num(ly), 'lyPct': None if lyp is None else round(lyp, 1),
            'max': num(mx), 'maxDate': None if mxd is None else str(mxd)
        }
    if len(dams) < 8:
        raise ValueError('few dams parsed: %d' % len(dams))
    return date, dams, total


def main():
    src = None
    if len(sys.argv) > 1:
        data = open(sys.argv[1], 'rb').read()
        src = sys.argv[1].split('/')[-1]
        date, dams, total = parse(data)
    else:
        last = None
        try:
            date, dams, total = from_api()
            src = 'https://dams.wdd.moa.gov.cy/'
        except Exception as e:
            print('api fail, trying gov.cy xlsx:', e)
    if src is None:
        try:
            urls = find_xlsx()[:6]
        except Exception as e:
            raise SystemExit('gov.cy page not reachable: %s' % e)
        for u in urls:
            try:
                data, _ = get(u)
                date, dams, total = parse(data)
                src = u
                break
            except Exception as e:
                last = e
                print('skip', u, e)
        if src is None:
            raise SystemExit('no usable xlsx found (%s)' % last)
    if not date:
        raise SystemExit('no date in data, keep existing file')
    old = {}
    try:
        old = json.load(open('dams_levels.json', encoding='utf-8'))
        if old.get('date') == date and old.get('days') and not any('dv' in d for d in dams.values()):
            print('same date from API already there, keep')  # Excel ίδιας μέρας: δεν σβήνει ημέρες και ιστορικό
            return
        if old.get('date') and date and old['date'] > date:
            print('existing data newer, keep', old['date'])
            return
    except Exception:
        pass
    if not total:
        c = sum(d['cap'] for d in dams.values()); st = sum(d['stor'] for d in dams.values())
        total = {'cap': round(c, 3), 'stor': round(st, 3), 'pct': round(st / c * 100, 1)}
    # αποτυχία του ιστορικού: μένουν τα «πέρσι» και οι 12 μήνες της ίδιας μέρας (οι μήνες και άλλης μέρας του ίδιου μήνα)
    if (old.get('date') or '')[:7] == date[:7]:
        for n, d in dams.items():
            o = (old.get('dams') or {}).get(n) or {}
            if 'yr' in d and o.get('yr') and not any(v is not None for v in d['yr']):
                d['yr'] = o['yr']
                if d.get('lyPct') is None and old['date'] == date:
                    d['ly'], d['lyPct'] = o.get('ly'), o.get('lyPct')
    if old.get('days') and not any('dv' in d for d in dams.values()):  # Excel νεότερης μέρας: κρατά τις ημέρες για την επόμενη εκτέλεση
        for n, d in dams.items():
            if ((old.get('dams') or {}).get(n) or {}).get('dv'):
                d['dv'] = old['dams'][n]['dv']
    out = {'date': date, 'source': src,
           'total': total,
           'dams': dams}
    if any('dv' in d for d in dams.values()):  # ημερομηνίες των dv, κοινές για όλα
        z = datetime.date.fromisoformat(date)
        out['days'] = old['days'] if not any('d7' in d for d in dams.values()) else [(z - datetime.timedelta(days=10 - i)).isoformat() for i in range(11)]
    with open('dams_levels.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', date, len(dams), 'dams', out['total'])


if __name__ == '__main__':
    main()
