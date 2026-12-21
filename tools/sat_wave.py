#!/usr/bin/env python3
"""Alkyon · m-wave-sat · δορυφορικές μετρήσεις ύψους κύματος γύρω από την Κύπρο (Copernicus Marine).

Προϊόν: WAVE_GLO_PHY_SWH_L3_NRT_014_001 (ύψος κύματος κατά μήκος της τροχιάς, ένα dataset ανά δορυφόρο, 1 Hz και 5 Hz).
Άδεια: δωρεάν, και για εμπορική χρήση, με αναφορά της πηγής:
  «Generated using E.U. Copernicus Marine Service Information; https://doi.org/10.48670/moi-00179»

Τι κάνει:
  1. βρίσκει τα datasets του προϊόντος (ώστε νέος δορυφόρος να μπαίνει μόνος του)
  2. κατεβάζει τα παγκόσμια 3ωρα αρχεία των τελευταίων N ημερών (το ίδιο παράθυρο ξαναβγαίνει ενημερωμένο: κρατά το νεότερο)
  3. κόβει στο κουτί του πλέγματος κύματος (33,5–36,5 Β × 31,0–35,5 Α) — ΧΩΡΙΣ φίλτρο ακτής ή ποιότητας
  4. probe: μόνο σύνοψη + δείγμα (τίποτα μόνιμο)· write: ενώνει σε αρχεία ανά μέρα (ο φάκελος γίνεται το branch sat-wave-data)

Ο λογαριασμός διαβάζεται ΜΟΝΟ από το περιβάλλον (COPERNICUSMARINE_SERVICE_USERNAME / _PASSWORD) από το ίδιο το εργαλείο
copernicusmarine. Το script δεν τον διαβάζει για δική του χρήση, δεν τον γράφει πουθενά και τον σβήνει από κάθε μήνυμα λάθους.

Η σύζευξη με το πλέγμα προγνώσεων (Βήμα 3β) ΔΕΝ γίνεται εδώ. Το script δεν αγγίζει βάση, εφαρμογή ή άλλα αρχεία του repo.

Χρήση: python3 tools/sat_wave.py --mode probe|write --days 10 --out OUT [--data DIR]
"""
import sys, os, re, io, csv, json, math, argparse, datetime as dt

PRODUCT = 'WAVE_GLO_PHY_SWH_L3_NRT_014_001'
DOI = 'https://doi.org/10.48670/moi-00179'
CREDIT = 'E.U. Copernicus Marine Service Information; ' + DOI
BOX = (31.0, 33.5, 35.5, 36.5)            # W, S, E, N — ίδιο με το πλέγμα κύματος (m-wave-grid)
WINDOW_H = 3                               # τα αρχεία είναι ανά 3 ώρες (00, 03 … 21 UTC)
PASS_GAP_S = 60                            # κενό > 60″ στον ίδιο δορυφόρο = νέο πέρασμα
MAX_DAYS = 31
UTC = dt.timezone.utc
# Αν ο κατάλογος δεν απαντήσει: τα γνωστά datasets (21/12/2026). Η έκδοση (_2022xx) δεν γράφεται, τη βρίσκει το εργαλείο.
FALLBACK = (['cmems_obs-wave_glo_phy-swh_nrt_%s-l3_PT1S' % m for m in
             ('al', 'c2', 'cfo', 'h2b', 'h2c', 'j3', 's3a', 's3b', 's6a', 's6b', 'swon')] +
            ['cmems_obs-wave_glo_phy-swh_nrt_%s-l3-1km_PT0.2S-i' % m for m in
             ('al', 'c2', 'cfo', 'h2b', 'h2c', 'j3', 's3a', 's3b', 's6a', 's6b', 'swon')])
COLS = {'1hz': ['time_utc', 'lat', 'lon', 'sat', 'vavh', 'vavh_unf', 'wind', 'src_prod'],
        '5hz': ['time_utc', 'lat', 'lon', 'sat', 'vavh', 'vavh_unf', 'vavh_unc', 'src_prod']}
STAMP = re.compile(r'(\d{8}T\d{6})_(\d{8}T\d{6})_(\d{8}T\d{6})(?:\.nc)?$')


def log(*a):
    print(*a, flush=True)


# ------------------------------------------------------------------ καθαρή λογική (χωρίς δίκτυο· ελέγχεται στα tests)
def scrub(text, env=None):
    """Σβήνει τον λογαριασμό από οποιοδήποτε κείμενο πριν τυπωθεί (μηνύματα λάθους τρίτων)."""
    env = os.environ if env is None else env
    s = str(text)
    for k in ('COPERNICUSMARINE_SERVICE_PASSWORD', 'COPERNICUSMARINE_SERVICE_USERNAME'):
        v = env.get(k) or ''
        if len(v) >= 3:
            s = s.replace(v, '***')
    return s


def ds_info(dataset_id):
    """dataset id → (δορυφόρος, '1hz' | '5hz') ή None αν δεν είναι dataset ύψους κύματος αυτού του προϊόντος."""
    m = re.search(r'swh_nrt_([a-z0-9]+)-l3(-1km)?_(PT1S|PT0\.2S)', dataset_id or '')
    if not m:
        return None
    return m.group(1), ('5hz' if m.group(3) == 'PT0.2S' else '1hz')


def _ts(s):
    return dt.datetime.strptime(s, '%Y%m%dT%H%M%S').replace(tzinfo=UTC)


def parse_name(name):
    """Όνομα αρχείου → (αρχή παραθύρου, τέλος παραθύρου, ώρα παραγωγής) ή None αν δεν έχει τις τρεις ώρες στο τέλος."""
    m = STAMP.search(os.path.basename(str(name)))
    if not m:
        return None
    try:
        a, b, c = _ts(m.group(1)), _ts(m.group(2)), _ts(m.group(3))
    except ValueError:
        return None
    return (a, b, c) if a < b else None


def days_back(now, n):
    """Οι n τελευταίες μέρες UTC (σήμερα μαζί), παλαιότερη πρώτη."""
    n = max(1, min(int(n), MAX_DAYS))
    d0 = now.astimezone(UTC).date()
    return [d0 - dt.timedelta(days=i) for i in range(n - 1, -1, -1)]


def day_regex(days):
    """Κανονική έκφραση για τα αρχεία που το παράθυρό τους ΑΡΧΙΖΕΙ σε μία από τις μέρες."""
    alt = '|'.join(d.strftime('%Y%m%d') for d in days)
    return r'.*_(%s)T\d{6}_\d{8}T\d{6}_\d{8}T\d{6}\.nc$' % alt


def pick_latest(names):
    """Από πολλά αρχεία του ίδιου dataset: για κάθε παράθυρο κρατά αυτό με τη νεότερη ώρα παραγωγής."""
    best = {}
    for n in names:
        p = parse_name(n)
        if not p:
            continue
        if p[0] not in best or p[2] > best[p[0]][0]:
            best[p[0]] = (p[2], n)
    return [best[k][1] for k in sorted(best)]


def norm_lon(x):
    return ((x + 180.0) % 360.0) - 180.0


def in_box(lat, lon, box=BOX):
    return box[1] <= lat <= box[3] and box[0] <= lon <= box[2]


def fnum(v):
    """Αριθμός ή None (NaN, άπειρο, masked, μη αριθμός → None). Το bool ΔΕΝ είναι αριθμός."""
    if v is None or isinstance(v, bool):
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def iso(t):
    return t.astimezone(UTC).strftime('%Y-%m-%dT%H:%M:%S.') + '%03dZ' % (t.microsecond // 1000)


def from_iso(s):
    return dt.datetime.strptime(s, '%Y-%m-%dT%H:%M:%S.%fZ').replace(tzinfo=UTC)


def window_of(t):
    t = t.astimezone(UTC)
    return t.replace(hour=t.hour - t.hour % WINDOW_H, minute=0, second=0, microsecond=0)


def crop(points, sat, prod, win, box=BOX):
    """points: [(datetime, lat, lon, vavh, vavh_unf, extra)] → (γραμμές μέσα στο κουτί και στο παράθυρο του αρχείου, πόσα σημεία
    του κουτιού ήταν εκτός παραθύρου).
    Κρατά ΚΑΙ γραμμές χωρίς τιμή ύψους (κενό κελί): φίλτρο ποιότητας δεν γίνεται εδώ."""
    out, outside = [], 0
    for t, la, lo, v, vu, ex in points:
        la, lo = fnum(la), fnum(lo)
        if t is None or la is None or lo is None:
            continue
        lo = norm_lon(lo)
        if not in_box(la, lo, box):
            continue
        if not (win[0] <= t < win[1]):
            outside += 1      # δεν θα έπρεπε να συμβαίνει· μετριέται και φαίνεται στη σύνοψη
            continue
        out.append({'time_utc': iso(t), 'lat': round(la, 5), 'lon': round(lo, 5), 'sat': sat,
                    'vavh': fnum(v), 'vavh_unf': fnum(vu), 'x': fnum(ex), 'src_prod': prod.strftime('%Y%m%dT%H%M%S')})
    return out, outside


def count_passes(rows, gap_s=PASS_GAP_S):
    """Περάσματα = συνεχόμενες ομάδες σημείων του ίδιου δορυφόρου (κενό > gap_s → νέο πέρασμα)."""
    last, n = {}, 0
    for r in sorted(rows, key=lambda r: (r['sat'], r['time_utc'])):
        t = from_iso(r['time_utc'])
        if r['sat'] not in last or (t - last[r['sat']]).total_seconds() > gap_s:
            n += 1
        last[r['sat']] = t
    return n


def merge_day(old, new, processed):
    """Ενώνει τις γραμμές μιας μέρας.
    processed: {(sat, αρχή παραθύρου ISO): ώρα παραγωγής} για ΚΑΘΕ παράθυρο που διαβάστηκε τώρα, ακόμη κι αν έδωσε 0 σημεία.
    Παλιές γραμμές ενός (sat, παραθύρου) φεύγουν μόνο αν το νέο αρχείο είναι ίδιο ή νεότερο· αλλιώς μένουν και οι νέες αγνοούνται."""
    keep, stale = [], set()
    for r in old:
        k = (r['sat'], iso(window_of(from_iso(r['time_utc']))))
        if k in processed and processed[k] >= r['src_prod']:
            continue
        if k in processed:
            stale.add(k)
        keep.append(r)
    for r in new:
        k = (r['sat'], iso(window_of(from_iso(r['time_utc']))))
        if k not in stale:
            keep.append(r)
    keep.sort(key=lambda r: (r['time_utc'], r['sat'], r['lat'], r['lon']))
    return keep


def _cell(v):
    return '' if v is None else (('%.3f' % v) if isinstance(v, float) else str(v))


def to_csv(rows, rate):
    cols = COLS[rate]
    xk = cols[6]
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\n')
    w.writerow(cols)
    for r in rows:
        w.writerow([r['time_utc'], '%.5f' % r['lat'], '%.5f' % r['lon'], r['sat'], _cell(r.get('vavh')),
                    _cell(r.get('vavh_unf')), _cell(r.get('x', r.get(xk))), r['src_prod']])
    return buf.getvalue()


def from_csv(text, rate):
    rows = []
    rd = csv.reader(io.StringIO(text))
    head = next(rd, None)
    if head != COLS[rate]:
        raise ValueError('άγνωστη κεφαλίδα CSV: %r' % (head,))
    for c in rd:
        if len(c) != 8:
            raise ValueError('γραμμή CSV με %d πεδία' % len(c))
        rows.append({'time_utc': c[0], 'lat': float(c[1]), 'lon': float(c[2]), 'sat': c[3],
                     'vavh': fnum(c[4] or None), 'vavh_unf': fnum(c[5] or None), 'x': fnum(c[6] or None), 'src_prod': c[7]})
    return rows


def latency_h(rows):
    """Ώρες από τη μέτρηση ως την παραγωγή του αρχείου, ανά σημείο → (ελάχιστο, διάμεσος, μέγιστο) ή None."""
    v = sorted((_ts(r['src_prod']) - from_iso(r['time_utc'])).total_seconds() / 3600.0 for r in rows)
    if not v:
        return None
    return round(v[0], 1), round(v[len(v) // 2], 1), round(v[-1], 1)


def summarize(rows_by_rate, files, days, extra):
    """Σύνοψη σε Markdown (για τη σελίδα της εκτέλεσης). files: [{dataset, sat, rate, name, bytes, points}]."""
    L = ['## Δορυφόρος κύματος · %s' % extra.get('mode', '?'), '',
         'Κουτί %s–%s Β × %s–%s Α · μέρες %s → %s (UTC) · εκτέλεση %s' % (
             BOX[1], BOX[3], BOX[0], BOX[2], days[0], days[-1], extra.get('now', '')), '']
    mb = sum(f.get('bytes') or 0 for f in files) / 1e6
    L += ['- Αρχεία που διαβάστηκαν: **%d** (%.1f MB)' % (len(files), mb),
          '- Σημεία του κουτιού εκτός του παραθύρου του αρχείου τους (πρέπει 0): **%d**' % sum(f.get('outside') or 0 for f in files)]
    for k in ('datasets', 'subset', 'toolbox', 'seconds'):
        if extra.get(k) is not None:
            L.append('- %s: %s' % (k, extra[k]))
    for rate in ('1hz', '5hz'):
        rows = rows_by_rate.get(rate) or []
        L += ['', '### %s · %d σημεία στο κουτί · %d περάσματα · %.1f περάσματα/μέρα' % (
            rate, len(rows), count_passes(rows), count_passes(rows) / float(len(days))), '',
            '| δορυφόρος | αρχεία | σημεία | με τιμή | περάσματα | καθυστέρηση ώρες (ελάχ / διάμ / μέγ) | τελευταία μέτρηση |', '|---|---|---|---|---|---|---|']
        sats = sorted({f['sat'] for f in files if f['rate'] == rate} | {r['sat'] for r in rows})
        for s in sats:
            rs = [r for r in rows if r['sat'] == s]
            lat = latency_h(rs)
            L.append('| %s | %d | %d | %d | %d | %s | %s |' % (
                s, sum(1 for f in files if f['rate'] == rate and f['sat'] == s), len(rs),
                sum(1 for r in rs if r.get('vavh') is not None), count_passes(rs),
                ('%s / %s / %s' % lat) if lat else '—', max((r['time_utc'] for r in rs), default='—')))
        per = {}
        for r in rows:
            per.setdefault(r['time_utc'][:10], []).append(r)
        if per:
            L += ['', '| μέρα | σημεία | περάσματα | KB (CSV) |', '|---|---|---|---|']
            for d in sorted(per):
                L.append('| %s | %d | %d | %.1f |' % (d, len(per[d]), count_passes(per[d]), len(to_csv(per[d], rate).encode()) / 1e3))
    for n in extra.get('notes') or []:
        L += ['', '> ' + n]
    L += ['', 'Πηγή: ' + CREDIT, '']
    return '\n'.join(L)


README = """# sat-wave-data

Δορυφορικές μετρήσεις σημαντικού ύψους κύματος (και ανέμου) γύρω από την Κύπρο, κουτί 33.5–36.5 N × 31.0–35.5 E.
Τις γράφει αυτόματα το workflow `sat-wave-sync` του Alkyon. Κομμένο αντίγραφο του προϊόντος, χωρίς αλλαγή τιμών, χωρίς φίλτρο.

**Source / Πηγή:** %s
Product `%s` (Copernicus Marine Service, WAVE-TAC / CLS). Provided without warranty; see the Copernicus Marine licence:
https://marine.copernicus.eu/user-corner/service-commitments-and-licence

- `1hz/YYYY/YYYY-MM-DD.csv`: time_utc, lat, lon, sat, vavh (m), vavh_unf (m), wind (m/s), src_prod
- `5hz/YYYY/YYYY-MM-DD.csv`: time_utc, lat, lon, sat, vavh (m), vavh_unf (m), vavh_unc (m), src_prod
- `src_prod` = ώρα παραγωγής του αρχείου-πηγής (UTC). Οι τελευταίες μέρες ξαναγράφονται όταν ο πάροχος τις ενημερώνει.
- `state.json`: τελευταία εκτέλεση.
""" % (CREDIT, PRODUCT)


# ------------------------------------------------------------------ δίκτυο / αρχεία (μόνο στο workflow)
def list_datasets(cm, notes):
    try:
        cat = cm.describe(product_id=PRODUCT, disable_progress_bar=True)
        ids = sorted({d.dataset_id for p in cat.products for d in p.datasets if ds_info(d.dataset_id)})
        if ids:
            return ids, 'κατάλογος (%d)' % len(ids)
        notes.append('Ο κατάλογος δεν έδωσε datasets ύψους κύματος· χρησιμοποιήθηκε η σταθερή λίστα.')
    except Exception as e:  # noqa: BLE001 — ό,τι κι αν πετάξει το εργαλείο, συνεχίζουμε με τη σταθερή λίστα
        notes.append('Κατάλογος: σφάλμα (%s)· χρησιμοποιήθηκε η σταθερή λίστα.' % scrub(type(e).__name__ + ': ' + str(e))[:300])
    return list(FALLBACK), 'σταθερή λίστα (%d)' % len(FALLBACK)


def _var(nc, *names):
    low = {k.lower(): k for k in nc.variables}
    for n in names:
        if n.lower() in low:
            return nc.variables[low[n.lower()]]
    return None


def read_nc(path):
    """Αρχείο NetCDF → ([(datetime, lat, lon, vavh, vavh_unf, extra)], περιγραφή μεταβλητών). extra = άνεμος (1 Hz) ή αβεβαιότητα (5 Hz)."""
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(path) as nc:
        desc = {k: {'dims': list(v.dimensions), 'units': getattr(v, 'units', None), 'long_name': getattr(v, 'long_name', None)}
                for k, v in nc.variables.items()}
        tv, la, lo = _var(nc, 'time'), _var(nc, 'latitude', 'lat'), _var(nc, 'longitude', 'lon')
        hv = _var(nc, 'VAVH')
        if tv is None or la is None or lo is None or hv is None:
            raise ValueError('λείπει time / latitude / longitude / VAVH: ' + ', '.join(sorted(nc.variables)))
        n = len(tv)
        if n == 0:
            return [], desc

        def arr(v):
            if v is None:
                return [None] * n
            a = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(v[:], dtype='f8')), np.nan).ravel()
            if len(a) != n:
                raise ValueError('μεταβλητή με άλλο μήκος από τον χρόνο')
            return a.tolist()
        times = netCDF4.num2date(tv[:], tv.units, getattr(tv, 'calendar', 'standard'),
                                 only_use_cftime_datetimes=False, only_use_python_datetimes=True)
        times = [None if t is None or t is np.ma.masked else t.replace(tzinfo=UTC) for t in np.ma.asarray(times).ravel().tolist()]
        ex = _var(nc, 'WIND_SPEED') if _var(nc, 'VAVH_UNCERTAINTY') is None else _var(nc, 'VAVH_UNCERTAINTY')
        return list(zip(times, arr(la), arr(lo), arr(hv), arr(_var(nc, 'VAVH_UNFILTERED')), arr(ex))), desc


def fetch(cm, ids, days, tmp, notes):
    """Κατεβάζει και κόβει. → (γραμμές ανά ρυθμό, λίστα αρχείων, processed ανά ρυθμό, περιγραφή μεταβλητών ανά ρυθμό)."""
    rows = {'1hz': [], '5hz': []}
    processed = {'1hz': {}, '5hz': {}}
    files, desc = [], {}
    rx = day_regex(days)
    for ds in ids:
        sat, rate = ds_info(ds)
        try:
            lst = cm.get(dataset_id=ds, regex=rx, dry_run=True, disable_progress_bar=True)
            cand = {os.path.basename(f.filename): f for f in lst.files}
            if not cand:
                notes.append('%s: κανένα αρχείο για αυτές τις μέρες.' % ds)
                continue
            want = pick_latest(cand)
            if not want:
                notes.append('%s: άγνωστη μορφή ονόματος, π.χ. %s' % (ds, sorted(cand)[0]))
                continue
            out = os.path.join(tmp, ds)
            os.makedirs(out, exist_ok=True)
            got = cm.get(dataset_id=ds, regex='.*(%s)$' % '|'.join(re.escape(w) for w in want), output_directory=out,
                         no_directories=True, overwrite=True, disable_progress_bar=True)
            for f in got.files:
                name = os.path.basename(f.filename)
                win = parse_name(name)
                p = os.path.join(out, name)
                if not win or not os.path.exists(p):
                    continue
                pts, d = read_nc(p)
                desc.setdefault(rate, d)
                r, outside = crop(pts, sat, win[2], win)
                rows[rate] += r
                processed[rate][(sat, iso(win[0]))] = win[2].strftime('%Y%m%dT%H%M%S')
                files.append({'dataset': ds, 'sat': sat, 'rate': rate, 'name': name, 'bytes': os.path.getsize(p), 'points': len(r), 'outside': outside})
                os.remove(p)
        except Exception as e:  # noqa: BLE001 — ένα dataset που αποτυγχάνει δεν σταματά τα υπόλοιπα· γράφεται στη σύνοψη
            notes.append('%s: σφάλμα (%s)' % (ds, scrub(type(e).__name__ + ': ' + str(e))[:300]))
    return rows, files, processed, desc


def try_subset(cm, ds, day):
    """Δοκιμή (χωρίς λήψη): δέχεται ο server κόψιμο κουτιού για αυτό το dataset;"""
    try:
        cm.subset(dataset_id=ds, minimum_longitude=BOX[0], maximum_longitude=BOX[2], minimum_latitude=BOX[1], maximum_latitude=BOX[3],
                  start_datetime=day.isoformat() + 'T00:00:00', end_datetime=day.isoformat() + 'T23:59:59', dry_run=True,
                  disable_progress_bar=True)
        return 'δουλεύει (dry run) για ' + ds
    except Exception as e:  # noqa: BLE001
        return 'όχι για %s (%s)' % (ds, scrub(type(e).__name__ + ': ' + str(e))[:200])


def split_days(rows):
    per = {}
    for r in rows:
        per.setdefault(r['time_utc'][:10], []).append(r)
    return per


def write_data(data, rows, processed, days, now):
    """Ενώνει στα αρχεία ανά μέρα του φακέλου data. Αγγίζει μόνο τις μέρες που ζητήθηκαν. → πόσα αρχεία άλλαξαν."""
    changed = 0
    for rate in ('1hz', '5hz'):
        per = split_days(rows[rate])
        for d in days:
            key = d.isoformat()
            path = os.path.join(data, rate, key[:4], key + '.csv')
            old_text = open(path, encoding='utf-8').read() if os.path.exists(path) else None
            old = from_csv(old_text, rate) if old_text else []
            proc = {k: v for k, v in processed[rate].items() if k[1][:10] == key}
            merged = merge_day(old, per.get(key, []), proc)
            if not merged and old_text is None:
                continue
            text = to_csv(merged, rate)
            if text != old_text:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, 'w', encoding='utf-8', newline='') as f:
                    f.write(text)
                changed += 1
    with open(os.path.join(data, 'README.md'), 'w', encoding='utf-8') as f:
        f.write(README)
    with open(os.path.join(data, 'state.json'), 'w', encoding='utf-8') as f:
        json.dump({'product': PRODUCT, 'credit': CREDIT, 'box_wsen': BOX, 'last_run_utc': iso(now), 'days': [d.isoformat() for d in days],
                   'files_changed': changed, 'points': {k: len(v) for k, v in rows.items()},
                   'windows': {k: len(v) for k, v in processed.items()}}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    return changed


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--mode', choices=['probe', 'write'], default='probe')
    ap.add_argument('--days', type=int, default=10)
    ap.add_argument('--out', required=True)
    ap.add_argument('--data')
    a = ap.parse_args(argv)
    if a.mode == 'write' and not a.data:
        ap.error('--data χρειάζεται στο write')
    import time
    import tempfile
    import copernicusmarine as cm
    t0, now = time.time(), dt.datetime.now(UTC)
    days = days_back(now, a.days)
    notes = []
    os.makedirs(a.out, exist_ok=True)
    ids, how = list_datasets(cm, notes)
    with tempfile.TemporaryDirectory() as tmp:
        rows, files, processed, desc = fetch(cm, ids, days, tmp, notes)
    extra = {'mode': a.mode, 'now': iso(now), 'datasets': how, 'toolbox': getattr(cm, '__version__', '?'), 'notes': notes}
    if a.mode == 'probe':
        one = next((i for i in ids if ds_info(i)[1] == '1hz'), None)
        if one:
            extra['subset'] = try_subset(cm, one, days[-2] if len(days) > 1 else days[-1])
        for rate in ('1hz', '5hz'):
            for d, rs in split_days(rows[rate]).items():
                p = os.path.join(a.out, 'sample', rate, d + '.csv')
                os.makedirs(os.path.dirname(p), exist_ok=True)
                with open(p, 'w', encoding='utf-8', newline='') as f:
                    f.write(to_csv(sorted(rs, key=lambda r: (r['time_utc'], r['sat'])), rate))
        with open(os.path.join(a.out, 'variables.json'), 'w', encoding='utf-8') as f:
            json.dump(desc, f, ensure_ascii=False, indent=1, default=str)
        with open(os.path.join(a.out, 'files.json'), 'w', encoding='utf-8') as f:
            json.dump(files, f, ensure_ascii=False, indent=1)
    else:
        n = write_data(a.data, rows, processed, days, now)
        notes.append('write: άλλαξαν %d αρχεία μέρας.' % n)
    extra['seconds'] = round(time.time() - t0)
    md = summarize(rows, files, days, extra)
    with open(os.path.join(a.out, 'summary.md'), 'w', encoding='utf-8') as f:
        f.write(md)
    log(md)
    if not files:
        log('ΚΑΝΕΝΑ αρχείο δεν διαβάστηκε → αποτυχία (δες τις σημειώσεις πιο πάνω).')
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())
