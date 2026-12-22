#!/usr/bin/env python3
"""Alkyon · m-wave-sat · δορυφορικές μετρήσεις ύψους κύματος γύρω από την Κύπρο (Copernicus Marine).

Προϊόν: WAVE_GLO_PHY_SWH_L3_NRT_014_001 (ύψος κύματος κατά μήκος της τροχιάς, ένα dataset ανά δορυφόρο, 1 Hz και 5 Hz).
Άδεια: δωρεάν, και για εμπορική χρήση, με αναφορά της πηγής:
  «Generated using E.U. Copernicus Marine Service Information; https://doi.org/10.48670/moi-00179»

Τι κάνει:
  1. βρίσκει τα datasets του προϊόντος (ώστε νέος δορυφόρος να μπαίνει μόνος του)
  2. κατεβάζει τα παγκόσμια 3ωρα αρχεία των τελευταίων N ημερών (το ίδιο παράθυρο ξαναβγαίνει ενημερωμένο: κρατά το νεότερο)
  3. κόβει στο κουτί του πλέγματος κύματος (33,5–36,5 Β × 31,0–35,5 Α) — ΧΩΡΙΣ φίλτρο ακτής ή ποιότητας
  4. probe: μόνο σύνοψη + δείγμα (τίποτα μόνιμο, μερική συλλογή επιτρέπεται)
     write: ενώνει σε αρχεία ανά μέρα + μητρώο αρχείων-πηγών (ο φάκελος γίνεται το branch sat-wave-data).
            ΟΛΑ ή ΤΙΠΟΤΑ: αν ένα αρχείο που ζητήθηκε δεν ήρθε ή δεν διαβάστηκε, αν ένα όνομα δεν αναγνωρίστηκε,
            αν ένα παράθυρο δεν είναι ακριβές 3ωρο ή αν ένα σημείο είναι εκτός του παραθύρου του → δεν γράφεται τίποτα.

Ταυτότητα μιας μέτρησης = το ΑΡΧΕΙΟ από το οποίο ήρθε (dataset + αρχή παραθύρου), όχι στρογγυλοποίηση της ώρας της.
Το μητρώο (manifest) θυμάται την τελευταία παραγωγή κάθε παραθύρου, ΚΑΙ όταν έδωσε 0 σημεία στο κουτί.

Ο λογαριασμός διαβάζεται ΜΟΝΟ από το περιβάλλον, από το ίδιο το εργαλείο copernicusmarine. Το script δεν τον γράφει πουθενά.
Στη σύνοψη (δημόσια) μπαίνει μόνο ο ΤΥΠΟΣ κάθε σφάλματος τρίτου, ποτέ το κείμενό του.

Η σύζευξη με το πλέγμα προγνώσεων (Βήμα 3β) ΔΕΝ γίνεται εδώ. Το script δεν αγγίζει βάση, εφαρμογή ή άλλα αρχεία του repo.

Χρήση: python3 tools/sat_wave.py --mode probe|write --days 10 --out OUT [--data DIR]
"""
import sys, os, re, io, csv, json, math, time, argparse, logging, urllib.parse, datetime as dt

PRODUCT = 'WAVE_GLO_PHY_SWH_L3_NRT_014_001'
DOI = 'https://doi.org/10.48670/moi-00179'
# Άδεια Copernicus Marine, παράρτημα §2.4: για παράγωγο / επεξεργασμένο προϊόν (εδώ: κομμένο, στρογγυλοποιημένο, σε CSV)
# η αναφορά είναι «Generated using E.U. Copernicus Marine Service Information; <DOI>».
CREDIT = 'Generated using E.U. Copernicus Marine Service Information; ' + DOI
BOX = (31.0, 33.5, 35.5, 36.5)            # W, S, E, N — ίδιο με το πλέγμα κύματος (m-wave-grid)
WINDOW_H = 3                               # τα αρχεία είναι ανά 3 ώρες (00, 03 … 21 UTC)
PASS_GAP_S = 60                            # κενό > 60″ στον ίδιο δορυφόρο = νέο πέρασμα
MAX_DAYS = 31
SCHEMA = 1
UTC = dt.timezone.utc
# Αν ο κατάλογος δεν απαντήσει: τα γνωστά datasets (21/12/2026). Η έκδοση (_2022xx) δεν γράφεται, τη βρίσκει το εργαλείο.
_SATS = ('al', 'c2', 'cfo', 'h2b', 'h2c', 'j3', 's3a', 's3b', 's6a', 's6b', 'swon')
FALLBACK = (['cmems_obs-wave_glo_phy-swh_nrt_%s-l3_PT1S' % m for m in _SATS] +
            ['cmems_obs-wave_glo_phy-swh_nrt_%s-l3-1km_PT0.2S-i' % m for m in _SATS])
COLS = ['time_utc', 'lat', 'lon', 'sat', 'vavh', 'vavh_unf', 'wind', 'vavh_unc', 'src_start', 'src_prod']
NUM = ('vavh', 'vavh_unf', 'wind', 'vavh_unc')
MAN = ('dataset', 'sat', 'src_start', 'src_end', 'src_prod', 'file', 'path', 'bytes', 'retrieved_utc', 'outside')
STAMP = re.compile(r'(\d{8}T\d{6})_(\d{8}T\d{6})_(\d{8}T\d{6})(?:\.nc)?$')
FMT = '%Y%m%dT%H%M%S'


class SatErr(Exception):
    """Δικό μας σφάλμα: το κείμενό του το γράφουμε εμείς, άρα μπορεί να φανεί δημόσια."""


def log(*a):
    print(*a, flush=True)


# ------------------------------------------------------------------ καθαρή λογική (χωρίς δίκτυο· ελέγχεται στα tests)
def scrub(text, env=None):
    """Σβήνει τον λογαριασμό (και τις κωδικοποιημένες για URL μορφές του) από ένα κείμενο."""
    env = os.environ if env is None else env
    s = str(text)
    for k in ('COPERNICUSMARINE_SERVICE_PASSWORD', 'COPERNICUSMARINE_SERVICE_USERNAME'):
        v = env.get(k) or ''
        if len(v) >= 3:
            for form in sorted({v, urllib.parse.quote(v, safe=''), urllib.parse.quote_plus(v), urllib.parse.quote(v)}, key=len, reverse=True):
                s = s.replace(form, '***')
    return s


def public_err(e, stage):
    """Τι επιτρέπεται να φανεί δημόσια για ένα σφάλμα: στάδιο + τύπος. Κείμενο μόνο αν είναι δικό μας (SatErr)."""
    if isinstance(e, SatErr):
        return '%s: %s' % (stage, scrub(e))
    return '%s: %s' % (stage, type(e).__name__)


def ds_info(dataset_id):
    """dataset id → (δορυφόρος, '1hz' | '5hz') ή None αν δεν είναι dataset ύψους κύματος αυτού του προϊόντος."""
    m = re.search(r'swh_nrt_([a-z0-9]+)-l3(-1km)?_(PT1S|PT0\.2S)', dataset_id or '')
    if not m:
        return None
    return m.group(1), ('5hz' if m.group(3) == 'PT0.2S' else '1hz')


def _ts(s):
    return dt.datetime.strptime(s, FMT).replace(tzinfo=UTC)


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


def aligned(win):
    """Ακριβές 3ωρο παράθυρο που αρχίζει σε 00, 03 … 21 UTC;"""
    a, b = win[0], win[1]
    return (b - a) == dt.timedelta(hours=WINDOW_H) and a.hour % WINDOW_H == 0 and a.minute == 0 and a.second == 0


def days_back(now, n):
    """Οι n τελευταίες μέρες UTC (σήμερα μαζί), παλαιότερη πρώτη."""
    n = max(1, min(int(n), MAX_DAYS))
    d0 = now.astimezone(UTC).date()
    return [d0 - dt.timedelta(days=i) for i in range(n - 1, -1, -1)]


def day_regex(days):
    """ΕΥΡΥ πρώτο φίλτρο: κάθε αρχείο που έχει μία από τις μέρες οπουδήποτε στο όνομά του. Η αυστηρή αναγνώριση γίνεται
    μετά (pick_latest), ώστε ένα όνομα με άλλη μορφή να φαίνεται ως «άγνωστο» αντί να χάνεται σιωπηλά."""
    return r'.*(%s)[^/]*$' % '|'.join(d.strftime('%Y%m%d') for d in days)


def pick_latest(names, days=None):
    """→ (για κάθε παράθυρο το αρχείο με τη νεότερη ώρα παραγωγής, ονόματα που δεν αναγνωρίστηκαν).
    Με days: αρχεία που αναγνωρίζονται αλλά το παράθυρό τους ΑΡΧΙΖΕΙ άλλη μέρα απλώς δεν ζητούνται (δεν είναι άγνωστα)."""
    best, bad = {}, []
    keep = None if days is None else {d.strftime('%Y%m%d') for d in days}
    for n in names:
        p = parse_name(n) if str(n).endswith('.nc') else None
        if not p:
            bad.append(n)
            continue
        if keep is not None and p[0].strftime('%Y%m%d') not in keep:
            continue
        if p[0] not in best or p[2] > best[p[0]][0]:
            best[p[0]] = (p[2], n)
    return [best[k][1] for k in sorted(best)], sorted(bad)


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


def crop(points, sat, win):
    """points: [(datetime, lat, lon, vavh, vavh_unf, wind, vavh_unc)] → (γραμμές μέσα στο κουτί, πόσες είναι εκτός του παραθύρου του αρχείου).
    ΟΛΑ τα σημεία του κουτιού κρατιούνται, και όσα είναι εκτός παραθύρου (μετριούνται· το write τότε σταματά).
    Κρατά και σημεία χωρίς τιμή ύψους: φίλτρο ποιότητας δεν γίνεται εδώ."""
    out, outside = [], 0
    start, prod = win[0].strftime(FMT), win[2].strftime(FMT)
    for t, la, lo, v, vu, w, un in points:
        la, lo = fnum(la), fnum(lo)
        if t is None or la is None or lo is None:
            continue
        lo = norm_lon(lo)
        if not in_box(la, lo):
            continue
        if not (win[0] <= t < win[1]):
            outside += 1
        out.append({'time_utc': iso(t), 'lat': round(la, 5), 'lon': round(lo, 5), 'sat': sat, 'vavh': fnum(v), 'vavh_unf': fnum(vu),
                    'wind': fnum(w), 'vavh_unc': fnum(un), 'src_start': start, 'src_prod': prod})
    return out, outside


def _q(v):
    return None if v is None else round(v, 3)


def dedup(rows):
    """Ίδιος δορυφόρος, ίδια στιγμή, ίδια θέση = μία γραμμή (κρατιέται της νεότερης παραγωγής).
    → (γραμμές, πόσες ήταν διπλές, πόσες από αυτές είχαν ΔΙΑΦΟΡΕΤΙΚΕΣ τιμές = σύγκρουση)."""
    best, dups, conflicts = {}, 0, 0
    for r in rows:
        k = (r['sat'], r['time_utc'], r['lat'], r['lon'])
        o = best.get(k)
        if o is None:
            best[k] = r
            continue
        dups += 1
        if any(_q(o.get(c)) != _q(r.get(c)) for c in NUM):
            conflicts += 1
        if (r['src_prod'], r['src_start']) > (o['src_prod'], o['src_start']):
            best[k] = r
    out = sorted(best.values(), key=lambda r: (r['time_utc'], r['sat'], r['lat'], r['lon']))
    return out, dups, conflicts


def count_passes(rows, gap_s=PASS_GAP_S):
    """Περάσματα = συνεχόμενες ομάδες σημείων του ίδιου δορυφόρου (κενό > gap_s → νέο πέρασμα)."""
    last, n = {}, 0
    for r in sorted(rows, key=lambda r: (r['sat'], r['time_utc'])):
        t = from_iso(r['time_utc'])
        if r['sat'] not in last or (t - last[r['sat']]).total_seconds() > gap_s:
            n += 1
        last[r['sat']] = t
    return n


def mkey(f):
    return '%s|%s' % (f['dataset'], f['src_start'])


def merge_day(old_rows, old_manifest, files):
    """Ενώνει μία μέρα ενός ρυθμού (1 Hz ή 5 Hz).
    files: τα αρχεία-πηγές που διαβάστηκαν τώρα και το παράθυρό τους ΑΡΧΙΖΕΙ αυτή τη μέρα, το καθένα με 'rows' (και όταν είναι []).
    Κανόνας: ένα αρχείο αντικαθιστά ΟΛΕΣ τις γραμμές του ίδιου (δορυφόρου, αρχής παραθύρου) αν η παραγωγή του είναι ίδια ή
    νεότερη από αυτή που θυμάται το μητρώο· παλαιότερο αρχείο αγνοείται, ΚΑΙ όταν το νεότερο είχε δώσει 0 σημεία.
    → (γραμμές, μητρώο, στατιστικά)"""
    man = dict(old_manifest)
    rows = list(old_rows)
    st = {'replaced': 0, 'stale': 0, 'dups': 0, 'conflicts': 0}
    for f in sorted(files, key=lambda f: (mkey(f), f['src_prod'])):
        k = mkey(f)
        other = sorted({m['dataset'] for m in man.values() if m['sat'] == f['sat'] and m['src_start'] == f['src_start']} - {f['dataset']})
        if other:
            raise SatErr('δύο datasets για τον ίδιο δορυφόρο και παράθυρο: %s και %s' % (f['dataset'], other[0]))
        if k in man and man[k]['src_prod'] > f['src_prod']:
            st['stale'] += 1
            continue
        rows = [r for r in rows if not (r['sat'] == f['sat'] and r['src_start'] == f['src_start'])]
        rows += f['rows']
        if not (k in man and man[k]['src_prod'] == f['src_prod'] and man[k].get('points') == len(f['rows'])):
            man[k] = {c: f[c] for c in MAN}      # ίδια παραγωγή που ξαναδιαβάστηκε: το μητρώο κρατά το ΠΡΩΤΟ «πότε το πήραμε»
            man[k]['points'] = len(f['rows'])
        st['replaced'] += 1
    rows, st['dups'], st['conflicts'] = dedup(rows)
    return rows, dict(sorted(man.items())), st


def _cell(v):
    return '' if v is None else (('%.3f' % v) if isinstance(v, float) else str(v))


def to_csv(rows):
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\n')
    w.writerow(COLS)
    for r in rows:
        w.writerow([r['time_utc'], '%.5f' % r['lat'], '%.5f' % r['lon'], r['sat']] + [_cell(r.get(c)) for c in NUM] + [r['src_start'], r['src_prod']])
    return buf.getvalue()


def from_csv(text):
    rows = []
    rd = csv.reader(io.StringIO(text))
    head = next(rd, None)
    if head != COLS:
        raise SatErr('άγνωστη κεφαλίδα CSV')
    for c in rd:
        if len(c) != len(COLS):
            raise SatErr('γραμμή CSV με λάθος αριθμό πεδίων')
        r = {'time_utc': c[0], 'lat': float(c[1]), 'lon': float(c[2]), 'sat': c[3], 'src_start': c[8], 'src_prod': c[9]}
        for i, k in enumerate(NUM):
            r[k] = fnum(c[4 + i] or None)
        rows.append(r)
    return rows


def latency_h(rows):
    """Ώρες από τη μέτρηση ως την παραγωγή του αρχείου, ανά σημείο → (ελάχιστο, διάμεσος, μέγιστο) ή None."""
    v = sorted((_ts(r['src_prod']) - from_iso(r['time_utc'])).total_seconds() / 3600.0 for r in rows)
    if not v:
        return None
    return round(v[0], 1), round(v[len(v) // 2], 1), round(v[-1], 1)


def problems(report, files):
    """Τι εμποδίζει το write (όλα ή τίποτα). report: ανά dataset {requested, read, bad_names, error}."""
    p = []
    for ds in sorted(report):
        r = report[ds]
        if r.get('error'):
            p.append('%s: %s' % (ds, r['error']))
        if r.get('bad_names'):
            p.append('%s: %d ονόματα αρχείων δεν αναγνωρίστηκαν' % (ds, r['bad_names']))
        if r.get('requested', 0) != r.get('read', 0):
            p.append('%s: ζητήθηκαν %d αρχεία, διαβάστηκαν %d' % (ds, r.get('requested', 0), r.get('read', 0)))
    seen = {}
    for ds in sorted(set(report) | {f['dataset'] for f in files}):
        info = ds_info(ds)
        if info is None:
            continue
        if info in seen:
            p.append('δύο datasets για τον ίδιο δορυφόρο και ρυθμό (%s %s): %s και %s' % (info[0], info[1], seen[info], ds))
        seen.setdefault(info, ds)
    for f in files:
        if not f['aligned']:
            p.append('%s: παράθυρο που δεν είναι ακριβές 3ωρο (%s → %s)' % (f['dataset'], f['src_start'], f['src_end']))
        if f['outside']:
            p.append('%s %s: %d σημεία εκτός του παραθύρου του αρχείου' % (f['dataset'], f['src_start'], f['outside']))
    return p


def summarize(rows_by_rate, files, days, report, extra):
    """Σύνοψη σε Markdown (για τη σελίδα της εκτέλεσης)."""
    L = ['## Δορυφόρος κύματος · %s' % extra.get('mode', '?'), '',
         'Κουτί %s–%s Β × %s–%s Α · μέρες %s → %s (UTC) · εκτέλεση %s' % (
             BOX[1], BOX[3], BOX[0], BOX[2], days[0], days[-1], extra.get('now', '')), '']
    mb = sum(f.get('bytes') or 0 for f in files) / 1e6
    L += ['- Αρχεία που διαβάστηκαν: **%d** (%.1f MB)' % (len(files), mb),
          '- Σημεία του κουτιού εκτός του παραθύρου του αρχείου τους (πρέπει 0): **%d**' % sum(f.get('outside') or 0 for f in files),
          '- Παράθυρα που δεν είναι ακριβή 3ωρα (πρέπει 0): **%d**' % sum(1 for f in files if not f.get('aligned'))]
    for k in ('datasets', 'subset', 'toolbox', 'seconds', 'result'):
        if extra.get(k) is not None:
            L.append('- %s: %s' % (k, extra[k]))
    for rate in ('1hz', '5hz'):
        rows = rows_by_rate.get(rate) or []
        np_ = count_passes(rows)
        L += ['', '### %s · %d σημεία στο κουτί · %d περάσματα · %.1f περάσματα/μέρα' % (rate, len(rows), np_, np_ / float(len(days))), '',
              '| δορυφόρος | αρχεία | σημεία | με τιμή | περάσματα | καθυστέρηση ώρες (ελάχ / διάμ / μέγ) | τελευταία μέτρηση |', '|---|---|---|---|---|---|---|']
        for s in sorted({f['sat'] for f in files if f['rate'] == rate} | {r['sat'] for r in rows}):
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
                L.append('| %s | %d | %d | %.1f |' % (d, len(per[d]), count_passes(per[d]), len(to_csv(per[d]).encode()) / 1e3))
    L += ['', '### Ανά dataset', '', '| dataset | ζητήθηκαν | διαβάστηκαν | άγνωστα ονόματα | δευτ. | σφάλμα |', '|---|---|---|---|---|---|']
    for ds in sorted(report):
        r = report[ds]
        L.append('| %s | %d | %d | %d | %d | %s |' % (ds, r.get('requested', 0), r.get('read', 0), r.get('bad_names', 0), r.get('seconds', 0), r.get('error') or '—'))
    for n in extra.get('notes') or []:
        L += ['', '> ' + n]
    L += ['', 'Πηγή: ' + CREDIT, '']
    return '\n'.join(L)


README = """# sat-wave-data

Δορυφορικές μετρήσεις σημαντικού ύψους κύματος (και ανέμου) γύρω από την Κύπρο, κουτί 33.5–36.5 N × 31.0–35.5 E.
Τις γράφει το workflow `sat-wave-sync` του Alkyon. Παράγωγο του προϊόντος: κομμένο στο κουτί και γραμμένο σε CSV, χωρίς διόρθωση και χωρίς φίλτρο.
Οι αριθμοί είναι στρογγυλοποιημένοι: θέση 5 δεκαδικά, τιμές 3 δεκαδικά, χρόνος σε ms.

**Source / Πηγή:** %s
Product `%s` (Copernicus Marine Service, WAVE-TAC / CLS). Provided without warranty; see the Copernicus Marine licence:
https://marine.copernicus.eu/user-corner/service-commitments-and-licence

- `1hz/YYYY/YYYY-MM-DD.csv`, `5hz/YYYY/YYYY-MM-DD.csv` — ίδιες στήλες:
  time_utc, lat, lon, sat, vavh (m), vavh_unf (m), wind (m/s), vavh_unc (m), src_start, src_prod
- Η μέρα του αρχείου είναι η μέρα που ΑΡΧΙΖΕΙ το 3ωρο παράθυρο του αρχείου-πηγής (`src_start`, UTC).
- `src_prod` = ώρα παραγωγής του αρχείου-πηγής. Οι τελευταίες μέρες ξαναγράφονται όταν ο πάροχος τις ενημερώνει.
- `manifest/<1hz|5hz>/YYYY/YYYY-MM-DD.json`: για κάθε αρχείο-πηγή dataset, όνομα, διαδρομή (με την έκδοση του dataset),
  παράθυρο, παραγωγή, πότε το πήραμε, πόσα σημεία έδωσε (και 0).
- `state.json`: τελευταία εκτέλεση.
""" % (CREDIT, PRODUCT)


# ------------------------------------------------------------------ αρχεία του κλαδιού δεδομένων
def _read(path):
    return open(path, encoding='utf-8').read() if os.path.exists(path) else None


def _write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(text)


def write_data(data, files, days, now):
    """Ενώνει στον φάκελο data. Αγγίζει μόνο τις μέρες που ζητήθηκαν. → (πόσα αρχεία μέρας άλλαξαν, στατιστικά)."""
    changed, tot = 0, {'replaced': 0, 'stale': 0, 'dups': 0, 'conflicts': 0}
    for rate in ('1hz', '5hz'):
        for d in days:
            key = d.isoformat()
            mine = [f for f in files if f['rate'] == rate and f['src_start'][:8] == d.strftime('%Y%m%d')]
            cp = os.path.join(data, rate, key[:4], key + '.csv')
            mp = os.path.join(data, 'manifest', rate, key[:4], key + '.json')
            old_csv, old_man = _read(cp), _read(mp)
            if not mine and old_csv is None and old_man is None:
                continue
            rows, man, st = merge_day(from_csv(old_csv) if old_csv else [], json.loads(old_man) if old_man else {}, mine)
            for k in tot:
                tot[k] += st[k]
            new_csv = to_csv(rows)
            new_man = json.dumps(man, ensure_ascii=False, indent=1, sort_keys=True) + '\n'
            if (rows or old_csv is not None) and new_csv != old_csv:
                _write(cp, new_csv)
                changed += 1
            if new_man != old_man:
                _write(mp, new_man)
    _write(os.path.join(data, 'README.md'), README)
    _write(os.path.join(data, 'state.json'), json.dumps({
        'schema': SCHEMA, 'product': PRODUCT, 'credit': CREDIT, 'box_wsen': BOX, 'last_run_utc': iso(now),
        'days': [d.isoformat() for d in days], 'day_files_changed': changed, 'files_read': len(files), 'merge': tot}, ensure_ascii=False, indent=1) + '\n')
    return changed, tot


# ------------------------------------------------------------------ δίκτυο (μόνο στο workflow)
class _Scrub(logging.Filter):
    def filter(self, rec):
        try:
            rec.msg, rec.args = scrub(rec.getMessage()), ()
        except Exception:  # noqa: BLE001
            rec.msg, rec.args = 'log', ()
        rec.exc_info = rec.exc_text = rec.stack_info = None     # ποτέ traceback τρίτου στα δημόσια logs
        return True


def quiet_toolbox():
    """Το εργαλείο γράφει στα (δημόσια) logs μόνο προειδοποιήσεις, και αυτές περνούν από τη scrub."""
    for n in ('copernicusmarine', 'copernicusmarine_describe_logger', 'copernicusmarine_blank_logger'):
        lg = logging.getLogger(n)
        lg.setLevel(logging.WARNING)
        lg.addFilter(_Scrub())


def list_datasets(cm, notes):
    try:
        cat = cm.describe(product_id=PRODUCT, disable_progress_bar=True)
        ids = sorted({d.dataset_id for p in cat.products for d in p.datasets if ds_info(d.dataset_id)})
        if ids:
            return ids, 'κατάλογος (%d)' % len(ids)
        notes.append('Ο κατάλογος δεν έδωσε datasets ύψους κύματος· χρησιμοποιήθηκε η σταθερή λίστα.')
    except Exception as e:  # noqa: BLE001 — ό,τι κι αν πετάξει το εργαλείο, συνεχίζουμε με τη σταθερή λίστα
        notes.append('Χρησιμοποιήθηκε η σταθερή λίστα (%s).' % public_err(e, 'κατάλογος'))
    return list(FALLBACK), 'σταθερή λίστα (%d)' % len(FALLBACK)


def _var(nc, *names):
    low = {k.lower(): k for k in nc.variables}
    for n in names:
        if n.lower() in low:
            return nc.variables[low[n.lower()]]
    return None


def read_nc(path):
    """Αρχείο NetCDF → ([(datetime, lat, lon, vavh, vavh_unf, wind, vavh_unc)], περιγραφή μεταβλητών).
    Κάθε μεταβλητή διαβάζεται με το δικό της όνομα· όποια λείπει μένει κενή (ο άνεμος ΔΕΝ μπαίνει ποτέ στη θέση της αβεβαιότητας)."""
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(path) as nc:
        desc = {k: {'dims': list(v.dimensions), 'units': str(getattr(v, 'units', '')), 'long_name': str(getattr(v, 'long_name', ''))}
                for k, v in nc.variables.items()}
        tv, la, lo, hv = _var(nc, 'time'), _var(nc, 'latitude', 'lat'), _var(nc, 'longitude', 'lon'), _var(nc, 'VAVH')
        if tv is None or la is None or lo is None or hv is None:
            raise SatErr('λείπει time / latitude / longitude / VAVH· υπάρχουν: ' + ', '.join(sorted(nc.variables))[:300])
        n = len(tv)
        if n == 0:
            return [], desc

        def arr(v):
            if v is None:
                return [None] * n
            a = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(v[:], dtype='f8')), np.nan).ravel()
            if len(a) != n:
                raise SatErr('μεταβλητή με άλλο μήκος από τον χρόνο')
            return a.tolist()
        times = netCDF4.num2date(tv[:], tv.units, getattr(tv, 'calendar', 'standard'),
                                 only_use_cftime_datetimes=False, only_use_python_datetimes=True)
        times = [None if t is None or t is np.ma.masked else t.replace(tzinfo=UTC) for t in np.ma.asarray(times).ravel().tolist()]
        if len(times) != n:
            raise SatErr('χρόνος με περισσότερες από μία διαστάσεις')
        return list(zip(times, arr(la), arr(lo), arr(hv), arr(_var(nc, 'VAVH_UNFILTERED')), arr(_var(nc, 'WIND_SPEED')),
                        arr(_var(nc, 'VAVH_UNCERTAINTY')))), desc


def fetch(cm, ids, days, tmp, now):
    """Κατεβάζει και κόβει. → (αρχεία-πηγές με τις γραμμές τους, αναφορά ανά dataset, περιγραφή μεταβλητών ανά dataset)."""
    files, report, desc = [], {}, {}
    rx = day_regex(days)
    got_at = iso(now)
    for ds in ids:
        sat, rate = ds_info(ds)
        rep = report[ds] = {'requested': 0, 'read': 0, 'bad_names': 0, 'error': None, 'seconds': 0}
        stage, t_ds = 'λίστα', time.monotonic()
        mine = []
        try:
            lst = cm.get(dataset_id=ds, regex=rx, dry_run=True, disable_progress_bar=True)
            cand = {os.path.basename(f.filename): f for f in lst.files}
            want, bad = pick_latest(cand, days)
            rep['bad_names'] = len(bad)
            rep['requested'] = len(want)
            if not want:
                continue
            stage = 'λήψη'
            out = os.path.join(tmp, ds)
            os.makedirs(out, exist_ok=True)
            cm.get(dataset_id=ds, regex='.*(%s)$' % '|'.join(re.escape(w) for w in want), output_directory=out,
                   no_directories=True, overwrite=True, disable_progress_bar=True)
            stage = 'ανάγνωση'
            for name in want:
                p = os.path.join(out, name)
                if not os.path.exists(p):
                    continue                      # φαίνεται ως «ζητήθηκαν ≠ διαβάστηκαν»
                win = parse_name(name)
                pts, d = read_nc(p)
                desc.setdefault(ds, d)
                rows, outside = crop(pts, sat, win)
                mine.append({'dataset': ds, 'sat': sat, 'rate': rate, 'file': name,
                             'path': urllib.parse.urlsplit(str(getattr(cand[name], 'https_url', '') or '')).path,
                             'src_start': win[0].strftime(FMT), 'src_end': win[1].strftime(FMT), 'src_prod': win[2].strftime(FMT),
                             'aligned': aligned(win), 'bytes': os.path.getsize(p), 'retrieved_utc': got_at,
                             'outside': outside, 'points': len(rows), 'rows': rows})
                rep['read'] += 1
                os.remove(p)
        except Exception as e:  # noqa: BLE001 — γράφεται ανά dataset· στο write σταματά τα πάντα (problems)
            rep['error'] = public_err(e, stage)
        finally:
            rep['seconds'] = round(time.monotonic() - t_ds)      # πού πάει ο χρόνος (όριο του job: 45′)
        files += mine
    return files, report, desc


def try_subset(cm, ds, day):
    """Δοκιμή (χωρίς λήψη): δέχεται ο server κόψιμο κουτιού για αυτό το dataset;"""
    try:
        cm.subset(dataset_id=ds, minimum_longitude=BOX[0], maximum_longitude=BOX[2], minimum_latitude=BOX[1], maximum_latitude=BOX[3],
                  start_datetime=day.isoformat() + 'T00:00:00', end_datetime=day.isoformat() + 'T23:59:59', dry_run=True,
                  disable_progress_bar=True)
        return 'δουλεύει (dry run) για ' + ds
    except Exception as e:  # noqa: BLE001
        return 'όχι για %s (%s)' % (ds, public_err(e, 'subset'))


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--mode', choices=['probe', 'write'], default='probe')
    ap.add_argument('--days', type=int, default=10)
    ap.add_argument('--out', required=True)
    ap.add_argument('--data')
    a = ap.parse_args(argv)
    if a.mode == 'write' and not a.data:
        ap.error('--data χρειάζεται στο write')
    import tempfile
    import copernicusmarine as cm
    quiet_toolbox()
    t0, now = time.time(), dt.datetime.now(UTC)
    days = days_back(now, a.days)
    notes = []
    os.makedirs(a.out, exist_ok=True)
    ids, how = list_datasets(cm, notes)
    with tempfile.TemporaryDirectory() as tmp:
        files, report, desc = fetch(cm, ids, days, tmp, now)
    rows = {'1hz': [], '5hz': []}
    for f in files:
        rows[f['rate']] += f['rows']
    extra = {'mode': a.mode, 'now': iso(now), 'datasets': how, 'toolbox': getattr(cm, '__version__', '?'), 'notes': notes}
    for rate in rows:
        rows[rate], dups, conf = dedup(rows[rate])
        if dups:
            notes.append('%s: %d διπλές γραμμές στην είσοδο (από αυτές %d με διαφορετικές τιμές).' % (rate, dups, conf))
    probs = problems(report, files)
    rc = 0
    if a.mode == 'probe':
        one = next((i for i in ids if ds_info(i)[1] == '1hz'), None)
        if one:
            extra['subset'] = try_subset(cm, one, days[-2] if len(days) > 1 else days[-1])
        for rate in rows:
            per = {}
            for r in rows[rate]:
                per.setdefault(r['src_start'][:8], []).append(r)
            for d, rs in per.items():
                _write(os.path.join(a.out, 'sample', rate, '%s-%s-%s.csv' % (d[:4], d[4:6], d[6:8])), to_csv(rs))
        _write(os.path.join(a.out, 'variables.json'), json.dumps(desc, ensure_ascii=False, indent=1, sort_keys=True))
        _write(os.path.join(a.out, 'files.json'), json.dumps([{k: v for k, v in f.items() if k != 'rows'} for f in files], ensure_ascii=False, indent=1))
        notes += ['Θα εμπόδιζε το write: ' + p for p in probs[:40]]
        if not files:
            rc = 2
    elif not files:
        rc = 2
        extra['result'] = 'ΔΕΝ ΓΡΑΦΤΗΚΕ ΤΙΠΟΤΑ: κανένα αρχείο δεν διαβάστηκε'
    elif probs:
        rc = 3
        extra['result'] = 'ΔΕΝ ΓΡΑΦΤΗΚΕ ΤΙΠΟΤΑ (όλα ή τίποτα): %d προβλήματα' % len(probs)
        notes += probs[:40]
    else:
        try:
            n, tot = write_data(a.data, files, days, now)
            extra['result'] = 'άλλαξαν %d αρχεία μέρας · %s' % (n, json.dumps(tot, ensure_ascii=False))
        except SatErr as e:      # το βήμα αποτυγχάνει → το artifact και το publish δεν τρέχουν, ό,τι γράφτηκε τοπικά πετιέται
            rc = 3
            extra['result'] = 'ΔΕΝ ΔΗΜΟΣΙΕΥΕΤΑΙ ΤΙΠΟΤΑ: ' + scrub(e)
    extra['seconds'] = round(time.time() - t0)
    md = summarize(rows, files, days, report, extra)
    _write(os.path.join(a.out, 'summary.md'), md)
    log(md)
    return rc


if __name__ == '__main__':
    sys.exit(main())
