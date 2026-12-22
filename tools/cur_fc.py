#!/usr/bin/env python3
"""Alkyon · m-cur-fc · ΜΕΤΡΗΣΗ (probe) για τη μελέτη ακρίβειας ρεύματος. Dinos 22/12/2026 11:42 «Ναι».

Σχέδιο: Project `claude/alkyon-current-verif-step0-2026-12-22.md` (ChatGPT «εγκρίνω το σχέδιο v2»).
Αυτό το αρχείο κάνει ΜΟΝΟ probe: μετρά και γράφει σύνοψη. Δεν αποθηκεύει τίποτα μόνιμο, δεν αγγίζει βάση, εφαρμογή ή άλλο αρχείο.
Η καθημερινή αποθήκευση προγνώσεων θα γραφτεί ΜΕΤΑ, με τους αριθμούς που θα βγάλει το probe και με χωριστό «ναι».

Τι μετρά:
  1. Open-Meteo ρεύμα (όπως το βλέπει ο χρήστης): πόσες ώρες πρόγνωσης δίνει στην πράξη, κενά, ποιο κελί επιστρέφει, μονάδες.
  2. Copernicus Μεσογείου (MEDSEA_ANALYSISFORECAST_PHY_006_013): ποια datasets ρεύματος υπάρχουν, και το ΠΡΑΓΜΑΤΙΚΟ μέγεθος
     ενός συμπιεσμένου αρχείου για το κουτί της Κύπρου (ωριαίο, 0–20 m, όλη η πρόγνωση).
  3. Είναι το ρεύμα του Open-Meteo ίδιο με το SMOC του Copernicus; Και η διεύθυνσή του είναι «προς» ή «από»;
  4. Μετρήσεις (Copernicus In Situ): ποια αρχεία HF radar / drifter / σταθμών έχουν πρόσφατα δεδομένα, και ποια πέφτουν στη Λεβαντίνη.
  5. --watch-min N: επαναλαμβανόμενες αναγνώσεις, για να φανεί ΠΟΤΕ αλλάζει το δελτίο κάθε πηγής (όρος ChatGPT πριν από κάθε cron).

Ο λογαριασμός Copernicus και το κλειδί Open-Meteo διαβάζονται ΜΟΝΟ από το περιβάλλον και δεν γράφονται πουθενά.
Στη σύνοψη (δημόσια) μπαίνει μόνο ο ΤΥΠΟΣ κάθε σφάλματος τρίτου, ποτέ το κείμενό του ούτε διεύθυνση με κλειδί.

Χρήση: python3 tools/cur_fc.py --out OUT [--watch-min 0] [--every-min 15] [--skip med,smoc,insitu]
"""
import sys, os, re, csv, io, json, math, time, hashlib, argparse, logging, urllib.parse, urllib.request, datetime as dt

UTC = dt.timezone.utc
BOX = (31.0, 33.5, 35.5, 36.5)             # W, S, E, N — ίδιο κουτί με το πλέγμα κύματος
LEVANT = (28.0, 30.0, 36.5, 37.0)          # W, S, E, N — πού ψάχνουμε μετρήσεις
MED_RES = 1.0 / 24                         # πλέγμα Copernicus Μεσογείου
MED_PRODUCT = 'MEDSEA_ANALYSISFORECAST_PHY_006_013'
GLO_PRODUCT = 'GLOBAL_ANALYSISFORECAST_PHY_001_024'
INSITU = ('INSITU_GLO_PHY_UV_DISCRETE_NRT_013_048', 'INSITU_MED_PHYBGCWAV_DISCRETE_MYNRT_013_035')
# Αν ο κατάλογος δεν απαντήσει. Το πρώτο το ανέφερε το ChatGPT από το εγχειρίδιο του προϊόντος· το probe το επιβεβαιώνει ή όχι.
MED_FALLBACK = ('cmems_mod_med_phy-cur_anfc_4.2km-3D_PT1H-m', 'cmems_mod_med_phy-cur_anfc_4.2km-2D_PT1H-m', 'cmems_mod_med_phy-cur_anfc_4.2km_P1D-m')
SMOC = 'cmems_mod_glo_phy_anfc_merged-uv_PT1H-i'
OM_META = 'meteofrance_currents'           # ΥΠΟΘΕΣΗ για το όνομα του μοντέλου στο Open-Meteo· το probe γράφει αν υπάρχει
PACK_STEP, PACK_FILL = 0.001, -32768       # int16, βήμα 1 mm/s
BINS = (0.1, 0.3, 0.5)                     # κατηγορίες ταχύτητας: [0–0,1) [0,1–0,3) [0,3–0,5) [0,5+)
CUR_PARAMS = ('EWCT', 'NSCT', 'HCSP', 'HCDT', 'EWCS', 'NSCS', 'LRZA', 'VRZA')   # κωδικοί ρεύματος στα ευρετήρια In Situ
SECRETS = ('COPERNICUSMARINE_SERVICE_PASSWORD', 'COPERNICUSMARINE_SERVICE_USERNAME', 'OM_KEY')
# Σημεία θάλασσας. Το ZENOBIA είναι η θέση του ADCP του ORION (SeaDataNet). Τα τρία τελευταία είναι κάτω από HF radar της Μεσογείου.
POINTS = [('ZENOBIA', 34.8836, 33.6501), ('PAPHOS', 34.70, 32.38), ('AKAMAS', 35.08, 32.25), ('LIMASSOL', 34.62, 33.05),
          ('GRECO', 34.93, 34.12), ('KYRENIA', 35.40, 33.30), ('KARPAS', 35.72, 34.62), ('MORPHOU', 35.25, 32.80),
          ('EBRO', 40.70, 1.10), ('TIRLIG', 44.00, 9.60), ('MALTA', 36.30, 14.50)]
N_SMOC = 5


class CurErr(Exception):
    """Δικό μας σφάλμα: το κείμενό του το γράφουμε εμείς, άρα μπορεί να φανεί δημόσια."""


def log(*a):
    print(*a, flush=True)


# ------------------------------------------------------------------ καθαρή λογική (χωρίς δίκτυο· ελέγχεται στα tests)
def scrub(text, env=None):
    """Σβήνει λογαριασμό και κλειδί (και τις κωδικοποιημένες για URL μορφές τους) από ένα κείμενο."""
    env = os.environ if env is None else env
    s = str(text)
    for k in SECRETS:
        v = env.get(k) or ''
        if len(v) >= 3:
            for form in sorted({v, urllib.parse.quote(v, safe=''), urllib.parse.quote_plus(v), urllib.parse.quote(v)}, key=len, reverse=True):
                s = s.replace(form, '***')
    return s


def public_err(e, stage):
    if isinstance(e, CurErr):
        return '%s: %s' % (stage, scrub(e))
    return '%s: %s' % (stage, type(e).__name__)


def iso(t):
    return t.astimezone(UTC).strftime('%Y-%m-%dT%H:%M:%SZ')


def parse_t(s):
    """'2026-12-22T10:00' ή '…:00Z' ή '…:00:00+00:00' → datetime UTC. Χωρίς ζώνη = UTC (έτσι τα ζητάμε)."""
    s = str(s).strip().replace('Z', '+00:00')
    t = dt.datetime.fromisoformat(s)
    return t.replace(tzinfo=UTC) if t.tzinfo is None else t.astimezone(UTC)


def to_ms(v, unit):
    """Ταχύτητα σε m/s από τη μονάδα που ΔΗΛΩΝΕΙ το API. Άγνωστη μονάδα → σφάλμα (ποτέ σιωπηλή υπόθεση)."""
    if v is None:
        return None
    u = (unit or '').strip().lower()
    k = {'km/h': 1 / 3.6, 'm/s': 1.0, 'kn': 0.514444, 'mp/h': 0.44704, 'mph': 0.44704}.get(u)
    if k is None:
        raise CurErr('άγνωστη μονάδα ταχύτητας: %r' % unit)
    return v * k


def uv(speed, direction, towards=True):
    """(ταχύτητα, διεύθυνση σε μοίρες) → (u ανατολή, v βορράς). towards=True: η διεύθυνση είναι ΠΡΟΣ τα πού πάει το νερό."""
    if speed is None or direction is None:
        return None
    r = math.radians(direction)
    u, v = speed * math.sin(r), speed * math.cos(r)
    return (u, v) if towards else (-u, -v)


def lead_h(valid, available):
    """Χρόνος πρόγνωσης για τον ΧΡΗΣΤΗ σε ώρες: ώρα ισχύος − ώρα που το δελτίο ήταν διαθέσιμο."""
    return (valid - available).total_seconds() / 3600.0


def scorable(valid_from, available):
    """Μια τιμή μετρά ως πρόγνωση μόνο αν το διάστημά της ΑΡΧΙΖΕΙ μετά τη στιγμή που το δελτίο ήταν διαθέσιμο."""
    return valid_from > available


def speed_bin(s):
    """Κατηγορία ταχύτητας με όρια χωρίς επικάλυψη: 0 = [0–0,1) · 1 = [0,1–0,3) · 2 = [0,3–0,5) · 3 = [0,5+)."""
    if s is None or s != s or s < 0:
        return None
    return sum(1 for b in BINS if s >= b)


def pack(values, step=PACK_STEP):
    """m/s → int16 με βήμα 1 mm/s. Το κενό ΔΕΝ γίνεται ποτέ 0: παίρνει την τιμή PACK_FILL. Εκτός εύρους → σφάλμα."""
    out = []
    for v in values:
        if v is None or v != v:
            out.append(PACK_FILL)
            continue
        q = int(round(v / step))
        if not -32767 <= q <= 32767:
            raise CurErr('τιμή εκτός εύρους int16: %r' % v)
        out.append(q)
    return out


def unpack(ints, step=PACK_STEP):
    return [None if q == PACK_FILL else q * step for q in ints]


def box_cells(box=BOX, res=MED_RES):
    """Πόσα κελιά πλέγματος έχει το κουτί (πριν βγει η στεριά): (γραμμές, στήλες, σύνολο)."""
    nlat, nlon = int(round((box[3] - box[1]) / res)), int(round((box[2] - box[0]) / res))
    return nlat, nlon, nlat * nlon


def raw_mb(cells, hours, levels, comps=2, bytes_per=2):
    """Ασυμπίεστο μέγεθος σε MB (10^6) ενός δελτίου: κελιά × ώρες × επίπεδα × συνιστώσες × bytes."""
    return cells * hours * levels * comps * bytes_per / 1e6


def horizon(times, values, now=None):
    """Τι δίνει στην πράξη μια σειρά: πλήθος, πρώτη / τελευταία ώρα με τιμή, κενά ανάμεσα, ώρες μπροστά από το «τώρα»."""
    idx = [i for i, v in enumerate(values) if v is not None and v == v]
    r = {'n': len(times), 'valid': len(idx), 'first': None, 'last': None, 'gaps': 0, 'ahead_h': None}
    if idx:
        r['first'], r['last'] = times[idx[0]], times[idx[-1]]
        r['gaps'] = (idx[-1] - idx[0] + 1) - len(idx)
        if now is not None:
            r['ahead_h'] = round(lead_h(parse_t(times[idx[-1]]), now), 1)
    return r


def fingerprint(values):
    """Αποτύπωμα μιας σειράς τιμών (στρογγυλεμένες στο 0,001): ίδιο δελτίο → ίδιο αποτύπωμα."""
    s = ','.join('' if (v is None or v != v) else '%.3f' % v for v in values)
    return hashlib.sha1(s.encode()).hexdigest()[:12]


def day_values(times, values, day):
    """Οι τιμές μιας σειράς που ανήκουν σε μία ημερολογιακή μέρα UTC (σταθερός στόχος για το αποτύπωμα)."""
    d = day.isoformat()
    return [v for t, v in zip(times, values) if str(t)[:10] == d]


def changes(ticks, key):
    """Από [(ώρα, {πηγή: αποτύπωμα})] → οι ώρες όπου το αποτύπωμα της πηγής άλλαξε σε σχέση με την προηγούμενη ΕΠΙΤΥΧΗ ανάγνωση."""
    out, prev = [], None
    for t, fp in ticks:
        cur = fp.get(key)
        if cur is None:
            continue
        if prev is not None and cur != prev:
            out.append(t)
        prev = cur
    return out


def rms(pairs):
    d = [(a - b) ** 2 for a, b in pairs if a is not None and b is not None]
    return None if not d else math.sqrt(sum(d) / len(d))


def vec_rms(a, b):
    """RMS διανυσματικής διαφοράς δύο σειρών (u, v)· αγνοεί ώρες όπου λείπει κάτι. → (τιμή, πόσα ζεύγη)."""
    d = [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 for p, q in zip(a, b) if p is not None and q is not None]
    return (None, 0) if not d else (math.sqrt(sum(d) / len(d)), len(d))


def in_box(lat_min, lat_max, lon_min, lon_max, box=LEVANT):
    """Τέμνει το ορθογώνιο μιας πλατφόρμας το κουτί;"""
    return lat_max >= box[1] and lat_min <= box[3] and lon_max >= box[0] and lon_min <= box[2]


def index_rows(text):
    """Ευρετήριο In Situ (CSV με γραμμές σχολίων «#» και μία γραμμή τίτλων) → λίστα από dict. Άγνωστη μορφή → []."""
    lines = [l for l in str(text).splitlines() if l.strip()]
    head = None
    for i, l in enumerate(lines):
        low = l.lstrip('# ').lower()
        if 'file_name' in low and 'geospatial_lat_min' in low:
            head = [h.strip() for h in low.split(',')]
            lines = lines[i + 1:]
            break
    if head is None:
        return []
    out = []
    for row in csv.reader(io.StringIO('\n'.join(l for l in lines if not l.startswith('#')))):
        if len(row) >= len(head):
            out.append(dict(zip(head, [c.strip() for c in row])))
    return out


def index_pick(rows, box=LEVANT, since=None, params=CUR_PARAMS):
    """Γραμμές ευρετηρίου που τέμνουν το κουτί, έχουν παράμετρο ρεύματος (αν η στήλη υπάρχει) και τελειώνουν μετά το since."""
    out = []
    for r in rows:
        try:
            ok = in_box(float(r['geospatial_lat_min']), float(r['geospatial_lat_max']), float(r['geospatial_lon_min']), float(r['geospatial_lon_max']), box)
        except (KeyError, ValueError):
            continue
        if not ok:
            continue
        p = r.get('parameters')
        if p is not None and params and not any(c in p.split() for c in params):
            continue
        end = r.get('time_coverage_end') or ''
        if since is not None:
            try:
                if parse_t(end) < since:
                    continue
            except ValueError:
                continue
        out.append({'file': os.path.basename(r.get('file_name', '')), 'end': end, 'lat': [r['geospatial_lat_min'], r['geospatial_lat_max']],
                    'lon': [r['geospatial_lon_min'], r['geospatial_lon_max']], 'params': p or ''})
    return out


def om_url(points, days, key=None, host='marine-api', path='marine', hourly='ocean_current_velocity,ocean_current_direction'):
    """Διεύθυνση Open-Meteo για πολλά σημεία. Με κλειδί → ο server πελατών. ΔΕΝ τυπώνεται ποτέ."""
    q = ('latitude=' + ','.join('%.4f' % p[1] for p in points) + '&longitude=' + ','.join('%.4f' % p[2] for p in points) +
         '&hourly=' + hourly + '&forecast_days=%d&timezone=UTC&cell_selection=sea' % days)
    if key:
        return 'https://customer-%s.open-meteo.com/v1/%s?%s&apikey=%s' % (host, path, q, urllib.parse.quote(key, safe=''))
    return 'https://%s.open-meteo.com/v1/%s?%s' % (host, path, q)


def om_parse(body, points, now=None):
    """Απάντηση Open-Meteo (ένα αντικείμενο ή λίστα) → ανά σημείο: κελί, μονάδα, ορίζοντας, σειρές σε m/s."""
    arr = body if isinstance(body, list) else [body]
    if len(arr) != len(points):
        raise CurErr('ζητήθηκαν %d σημεία, ήρθαν %d' % (len(points), len(arr)))
    out = []
    for p, j in zip(points, arr):
        h, un = j.get('hourly') or {}, j.get('hourly_units') or {}
        t = h.get('time') or []
        sp = [to_ms(v, un.get('ocean_current_velocity')) for v in (h.get('ocean_current_velocity') or [None] * len(t))]
        di = h.get('ocean_current_direction') or [None] * len(t)
        if len(sp) != len(t) or len(di) != len(t):
            raise CurErr('σειρές με άλλο μήκος από τον χρόνο')
        out.append({'code': p[0], 'ask': [p[1], p[2]], 'cell': [j.get('latitude'), j.get('longitude')], 'unit': un.get('ocean_current_velocity'),
                    'dir_unit': un.get('ocean_current_direction'), 'hz': horizon(t, sp, now), 'time': t, 'speed': sp, 'dir': di})
    return out


def km(a, b):
    """Απόσταση δύο σημείων [lat, lon] σε km."""
    if None in (a[0], a[1], b[0], b[1]):
        return None
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    x = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return round(2 * 6371.0 * math.asin(math.sqrt(x)), 1)


def summarize(R):
    """Σύνοψη σε Markdown. Μπαίνει στη (δημόσια) σελίδα της εκτέλεσης: μόνο αριθμοί και τύποι σφαλμάτων."""
    L = ['## Ρεύμα · probe · %s' % R.get('now', ''), '', 'Δεν γράφτηκε τίποτα μόνιμο. Διάρκεια %s″.' % R.get('seconds', '?'), '']
    om = R.get('om') or {}
    L += ['### 1. Open-Meteo (όπως το βλέπει ο χρήστης)', '', '- server: %s · ζητήθηκαν %s μέρες' % (om.get('host', '?'), om.get('days', '?'))]
    if om.get('error'):
        L.append('- ΣΦΑΛΜΑ: ' + om['error'])
    if om.get('meta'):
        L.append('- metadata μοντέλου (όνομα-υπόθεση `%s`): %s' % (OM_META, om['meta']))
    if om.get('points'):
        L += ['', '| σημείο | κελί που ήρθε | απόσταση km | μονάδα | ώρες | με τιμή | κενά | πρώτη | τελευταία | ώρες μπροστά |', '|---|---|---|---|---|---|---|---|---|---|']
        for p in om['points']:
            z = p['hz']
            L.append('| %s | %s, %s | %s | %s | %d | %d | %d | %s | %s | %s |' % (p['code'], p['cell'][0], p['cell'][1], km(p['ask'], p['cell']), p['unit'], z['n'], z['valid'], z['gaps'], z['first'], z['last'], z['ahead_h']))
    med = R.get('med') or {}
    nlat, nlon, n = box_cells()
    L += ['', '### 2. Copernicus Μεσογείου', '', '- datasets ρεύματος: %s' % (', '.join('`%s`' % d for d in med.get('datasets') or []) or '—'),
          '- κουτί %s–%s Β × %s–%s Α = %d × %d = **%d κελιά** πριν βγει η στεριά' % (BOX[1], BOX[3], BOX[0], BOX[2], nlat, nlon, n)]
    for k in ('error', 'dataset', 'file_mb', 'dims', 'depths', 'time_first', 'time_last', 'hours', 'sea_cells', 'has_bounds', 'compression', 'attrs', 'raw_mb_same_shape'):
        if med.get(k) is not None:
            L.append('- %s: %s' % (k, med[k]))
    sm = R.get('smoc') or {}
    L += ['', '### 3. Open-Meteo απέναντι στο SMOC του Copernicus', '']
    if sm.get('error'):
        L.append('- ΣΦΑΛΜΑ: ' + sm['error'])
    if sm.get('vars'):
        L.append('- μεταβλητές του SMOC: %s' % ', '.join(sm['vars']))
    if sm.get('rows'):
        L += ['', 'RMS διανυσματικής διαφοράς σε m/s (μικρότερο = ίδια ποσότητα). «προς» / «από» = πώς διαβάζουμε τη διεύθυνση του Open-Meteo.', '',
              '| σημείο | ζεύγη | σύνολο, προς | σύνολο, από | μόνο uo/vo, προς |', '|---|---|---|---|---|']
        for r in sm['rows']:
            L.append('| %s | %s | %s | %s | %s |' % (r['code'], r['n'], r['total_to'], r['total_from'], r['eul_to']))
    L += ['', '### 4. Μετρήσεις (Copernicus In Situ), κουτί %s–%s Β × %s–%s Α' % (LEVANT[1], LEVANT[3], LEVANT[0], LEVANT[2]), '']
    for prod, v in (R.get('insitu') or {}).items():
        L.append('- **%s**: %s' % (prod, v.get('error') or 'datasets %s' % ', '.join('`%s`' % d for d in v.get('datasets') or [])))
        for ds, x in (v.get('index') or {}).items():
            L.append('  - `%s`: %s' % (ds, x.get('error') or 'γραμμές ευρετηρίου %d · στο κουτί με ρεύμα %d · με δεδομένα τις τελευταίες 30 μέρες %d' % (x['rows'], x['in_box'], x['recent'])))
            for f in (x.get('sample') or [])[:15]:
                L.append('    - %s · ως %s · %s' % (f['file'], f['end'], f['params'][:60]))
    w = R.get('watch')
    if w:
        L += ['', '### 5. Πότε αλλάζει το δελτίο (%d αναγνώσεις ανά %s′, πρόγνωση για τη μέρα %s)' % (len(w.get('ticks') or []), w.get('every'), w.get('day')), '',
              '- Open-Meteo άλλαξε: %s' % (', '.join(w.get('om_changes') or []) or 'όχι μέσα στο διάστημα'),
              '- Copernicus Μεσογείου άλλαξε: %s' % (', '.join(w.get('med_changes') or []) or 'όχι μέσα στο διάστημα'),
              '- αναγνώσεις που απέτυχαν: %s' % w.get('failed', 0)]
    if R.get('notes'):
        L += ['', '### Σημειώσεις', ''] + ['- ' + scrub(x) for x in R['notes']]
    return '\n'.join(L) + '\n'


# ------------------------------------------------------------------ δίκτυο (τρέχει μόνο στο workflow)
class _Scrub(logging.Filter):
    def filter(self, rec):
        rec.msg, rec.args = scrub(rec.getMessage()), ()
        return True


def quiet_toolbox():
    for n in ('copernicusmarine', 'copernicusmarine_describe_logger', 'copernicusmarine_blank_logger'):
        lg = logging.getLogger(n)
        lg.setLevel(logging.WARNING)
        lg.addFilter(_Scrub())


def http_json(url, timeout=60):
    req = urllib.request.Request(url, headers={'User-Agent': 'alkyon-cur-probe/1'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))


def need_key():
    """Το δωρεάν API του Open-Meteo δεν είναι για εμπορική χρήση: χωρίς το κλειδί της συνδρομής δεν καλούμε καθόλου."""
    key = (os.environ.get('OM_KEY') or '').strip()
    if not key:
        raise CurErr('λείπει το OM_KEY')
    return key


def om_fetch(points, days, now, hourly=None):
    key = need_key()
    kw = {} if hourly is None else {'hourly': hourly}
    return om_parse(http_json(om_url(points, days, key, **kw)), points, now), 'customer'


def om_meta():
    u = 'https://customer-marine-api.open-meteo.com/data/%s/static/meta.json?apikey=%s' % (OM_META, urllib.parse.quote(need_key(), safe=''))
    j = http_json(u, 30)
    return {k: j.get(k) for k in ('last_run_initialisation_time', 'last_run_modification_time', 'last_run_availability_time', 'update_interval_seconds') if k in j}


def ds_ids(cm, product, rx):
    cat = cm.describe(product_id=product, disable_progress_bar=True)
    return sorted({d.dataset_id for p in cat.products for d in p.datasets if re.search(rx, d.dataset_id)})


def _subset(cm, tmp, name, **kw):
    """Κόψιμο σε αρχείο. Η συμπίεση ζητείται αν το εργαλείο τη δέχεται. → (διαδρομή, 'ναι' | 'όχι (δεν τη δέχεται το εργαλείο)')."""
    base = dict(output_directory=tmp, output_filename=name, disable_progress_bar=True, **kw)
    try:
        cm.subset(netcdf_compression_level=4, **base)
        how = 'ναι (επίπεδο 4)'
    except TypeError:
        cm.subset(**base)
        how = 'όχι (δεν τη δέχεται το εργαλείο)'
    p = os.path.join(tmp, name)
    if not os.path.exists(p):
        got = [f for f in os.listdir(tmp) if f.startswith(os.path.splitext(name)[0])]
        if not got:
            raise CurErr('το κόψιμο δεν έβγαλε αρχείο')
        p = os.path.join(tmp, got[0])
    return p, how


def _tiny(lat, lon, d=0.06):
    return dict(minimum_longitude=lon - d, maximum_longitude=lon + d, minimum_latitude=lat - d, maximum_latitude=lat + d)


def _series(path, names):
    """Από μικρό αρχείο: οι ώρες και, για κάθε μεταβλητή, η σειρά στο πρώτο κελί με τιμή (πρώτο βάθος)."""
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(path) as nc:
        tv = nc.variables['time']
        times = netCDF4.num2date(tv[:], tv.units, getattr(tv, 'calendar', 'standard'), only_use_cftime_datetimes=False, only_use_python_datetimes=True)
        times = [t.replace(tzinfo=UTC) for t in np.ma.asarray(times).ravel().tolist()]
        out, have = {}, sorted(nc.variables)
        for n in names:
            if n not in nc.variables:
                continue
            v = nc.variables[n]
            raw = v[:, 0] if v.ndim == 4 else v[:]              # time, depth, lat, lon → πρώτο βάθος
            a = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(raw, dtype='f8')), np.nan).reshape(len(times), -1)
            col = next((c for c in range(a.shape[1]) if not np.isnan(a[:, c]).all()), None)
            out[n] = [None] * len(times) if col is None else [None if x != x else float(x) for x in a[:, col].tolist()]
        return times, out, have


def med_probe(cm, tmp, now, notes):
    import netCDF4
    import numpy as np
    R = {}
    try:
        R['datasets'] = ds_ids(cm, MED_PRODUCT, r'phy-cur_anfc')
    except Exception as e:  # noqa: BLE001
        notes.append('Copernicus Μεσογείου: ο κατάλογος δεν απάντησε (%s)· χρησιμοποιήθηκε η σταθερή λίστα.' % public_err(e, 'κατάλογος'))
        R['datasets'] = list(MED_FALLBACK)
    ds = next((d for d in R['datasets'] if '3D_PT1H' in d), None) or next((d for d in R['datasets'] if 'PT1H' in d), None)
    if not ds:
        R['error'] = 'δεν βρέθηκε ωριαίο dataset ρεύματος'
        return R
    R['dataset'] = ds
    try:
        p, how = _subset(cm, tmp, 'med-box.nc', dataset_id=ds, variables=['uo', 'vo'], minimum_longitude=BOX[0], maximum_longitude=BOX[2],
                         minimum_latitude=BOX[1], maximum_latitude=BOX[3], minimum_depth=0, maximum_depth=20,
                         start_datetime=iso(now - dt.timedelta(hours=1))[:19], end_datetime=iso(now + dt.timedelta(days=11))[:19])
        R['compression'], R['file_mb'] = how, round(os.path.getsize(p) / 1e6, 2)
        with netCDF4.Dataset(p) as nc:
            u = nc.variables['uo']
            R['dims'] = {d: len(nc.dimensions[d]) for d in u.dimensions}
            dv = next((nc.variables[k] for k in ('depth', 'deptht', 'lev') if k in nc.variables), None)
            R['depths'] = [] if dv is None else [round(float(x), 2) for x in dv[:].tolist()]
            tv = nc.variables['time']
            tt = netCDF4.num2date(tv[:], tv.units, getattr(tv, 'calendar', 'standard'), only_use_cftime_datetimes=False, only_use_python_datetimes=True)
            R['hours'] = len(tt)
            R['time_first'], R['time_last'] = iso(tt[0].replace(tzinfo=UTC)), iso(tt[-1].replace(tzinfo=UTC))
            R['has_bounds'] = sorted(k for k in nc.variables if 'bnds' in k.lower() or 'bounds' in k.lower()) or 'όχι'
            first = np.ma.masked_invalid(np.ma.asarray(u[0, 0] if u.ndim == 4 else u[0], dtype='f8'))
            R['sea_cells'] = int(first.count())
            R['attrs'] = {k: str(getattr(nc, k))[:80] for k in nc.ncattrs() if re.search(r'bulletin|date|source|title|version|reference', k, re.I)}
            R['raw_mb_same_shape'] = round(raw_mb(R['sea_cells'], R['hours'], max(1, len(R['depths']))), 1)
        os.remove(p)
    except Exception as e:  # noqa: BLE001
        R['error'] = public_err(e, 'κόψιμο κουτιού')
    return R


def med_point(cm, tmp, ds, day, tag):
    """Μικρή ανάγνωση στο ZENOBIA για αποτύπωμα δελτίου: uo επιφάνειας για ΜΙΑ σταθερή μέρα (ίδιες ώρες σε κάθε ανάγνωση)."""
    _, la, lo = POINTS[0]
    p, _ = _subset(cm, tmp, 'med-pt-%s.nc' % tag, dataset_id=ds, variables=['uo'], minimum_depth=0, maximum_depth=2,
                   start_datetime=day.isoformat() + 'T00:00:00', end_datetime=day.isoformat() + 'T23:59:59', **_tiny(la, lo))
    try:
        _, s, _ = _series(p, ['uo'])
        return fingerprint(s.get('uo') or [])
    finally:
        os.remove(p)


def smoc_probe(cm, tmp, om_points, now):
    R = {'rows': []}
    t0 = now.replace(minute=0, second=0, microsecond=0)
    for p in om_points[:N_SMOC]:
        try:
            f, _ = _subset(cm, tmp, 'smoc-%s.nc' % p['code'], dataset_id=SMOC, minimum_depth=0, maximum_depth=1,
                           start_datetime=iso(t0)[:19], end_datetime=iso(t0 + dt.timedelta(hours=36))[:19], **_tiny(p['ask'][0], p['ask'][1], 0.09))
            times, s, have = _series(f, ['utotal', 'vtotal', 'uo', 'vo'])
            os.remove(f)
            R['vars'] = have
            by = {parse_t(t): (sp, d) for t, sp, d in zip(p['time'], p['speed'], p['dir'])}
            tot = [None if None in (a, b) else (a, b) for a, b in zip(s.get('utotal') or [None] * len(times), s.get('vtotal') or [None] * len(times))]
            eul = [None if None in (a, b) else (a, b) for a, b in zip(s.get('uo') or [None] * len(times), s.get('vo') or [None] * len(times))]
            to = [uv(*by.get(t, (None, None)), towards=True) for t in times]
            fr = [uv(*by.get(t, (None, None)), towards=False) for t in times]
            a, n = vec_rms(to, tot)
            b, _ = vec_rms(fr, tot)
            c, _ = vec_rms(to, eul)
            r3 = lambda x: None if x is None else round(x, 3)   # noqa: E731
            R['rows'].append({'code': p['code'], 'n': n, 'total_to': r3(a), 'total_from': r3(b), 'eul_to': r3(c)})
        except Exception as e:  # noqa: BLE001
            R['rows'].append({'code': p['code'], 'n': 0, 'total_to': public_err(e, 'smoc'), 'total_from': '', 'eul_to': ''})
    return R


def insitu_probe(cm, tmp, now):
    out, since = {}, now - dt.timedelta(days=30)
    for prod in INSITU:
        v = out[prod] = {'index': {}}
        try:
            v['datasets'] = ds_ids(cm, prod, r'.')
        except Exception as e:  # noqa: BLE001
            v['error'] = public_err(e, 'κατάλογος')
            continue
        for ds in v['datasets']:
            x = v['index'][ds] = {}
            try:
                d = os.path.join(tmp, 'idx-' + re.sub(r'[^A-Za-z0-9_.-]', '_', ds))
                os.makedirs(d, exist_ok=True)
                cm.get(dataset_id=ds, index_parts=True, output_directory=d, no_directories=True, overwrite=True, disable_progress_bar=True)
                rows = []
                for f in sorted(os.listdir(d)):
                    if 'latest' in f or 'platform' in f:       # όχι το index_history: είναι όλο το αρχείο από το 1986
                        with open(os.path.join(d, f), encoding='utf-8', errors='replace') as fh:
                            rows += index_rows(fh.read())
                hit = index_pick(rows, LEVANT, None)
                rec = index_pick(rows, LEVANT, since)
                x.update(rows=len(rows), in_box=len(hit), recent=len(rec), sample=sorted(rec or hit, key=lambda r: r['end'], reverse=True)[:15])
            except Exception as e:  # noqa: BLE001
                x['error'] = public_err(e, 'ευρετήριο')
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--days', type=int, default=16)
    ap.add_argument('--watch-min', type=int, default=0)
    ap.add_argument('--every-min', type=int, default=15)
    ap.add_argument('--skip', default='')
    a = ap.parse_args(argv)
    skip = {s.strip() for s in a.skip.split(',') if s.strip()}
    days, watch, every = max(1, min(16, a.days)), max(0, min(330, a.watch_min)), max(5, min(60, a.every_min))
    import tempfile
    t0, now = time.time(), dt.datetime.now(UTC)
    os.makedirs(a.out, exist_ok=True)
    R = {'now': iso(now), 'notes': [], 'om': {'days': days}}
    pts = []
    tried = []
    for d in sorted({days, 10, 8, 7}, reverse=True):            # η τεκμηρίωση δίνει αντιφατικό μέγιστο· δοκιμάζουμε από το μεγαλύτερο
        if d > days:
            continue
        try:
            pts, R['om']['host'] = om_fetch(POINTS, d, now)
            R['om']['days'] = d
            R['om']['points'] = [{k: v for k, v in p.items() if k not in ('time', 'speed', 'dir')} for p in pts]
            R['om'].pop('error', None)
            break
        except Exception as e:  # noqa: BLE001
            tried.append('%d μέρες → %s' % (d, public_err(e, 'Open-Meteo')))
            R['om']['error'] = tried[-1]
    if tried:
        R['notes'].append('Open-Meteo, αιτήματα που απέτυχαν: ' + ' · '.join(tried))
    try:
        R['om']['meta'] = om_meta()
    except Exception as e:  # noqa: BLE001
        R['notes'].append('Open-Meteo metadata (όνομα-υπόθεση %s): %s' % (OM_META, public_err(e, 'meta')))
    cm = None
    if not {'med', 'smoc', 'insitu'} <= skip or watch:
        try:
            import copernicusmarine as cm
            quiet_toolbox()
        except Exception as e:  # noqa: BLE001
            R['notes'].append('Το εργαλείο Copernicus δεν φορτώθηκε (%s).' % public_err(e, 'import'))
    with tempfile.TemporaryDirectory() as tmp:
        if cm and 'med' not in skip:
            R['med'] = med_probe(cm, tmp, now, R['notes'])
        if cm and 'smoc' not in skip and pts:
            try:
                R['smoc'] = smoc_probe(cm, tmp, pts, now)
            except Exception as e:  # noqa: BLE001
                R['smoc'] = {'error': public_err(e, 'smoc')}
        if cm and 'insitu' not in skip:
            R['insitu'] = insitu_probe(cm, tmp, now)
        if watch:
            ds = (R.get('med') or {}).get('dataset') or MED_FALLBACK[0]
            ticks, failed, end = [], 0, time.time() + watch * 60
            day = (now + dt.timedelta(days=2)).date()          # σταθερή μέρα-στόχος: ίδιες ώρες σε κάθε ανάγνωση, και μετά τα μεσάνυχτα
            while True:
                tn, fp = dt.datetime.now(UTC), {}
                try:
                    one, _ = om_fetch(POINTS[:1], 4, tn)
                    fp['om'] = fingerprint(day_values(one[0]['time'], one[0]['speed'], day))
                except Exception:  # noqa: BLE001
                    failed += 1
                if cm:
                    try:
                        fp['med'] = med_point(cm, tmp, ds, day, str(len(ticks)))
                    except Exception:  # noqa: BLE001
                        failed += 1
                ticks.append((iso(tn), fp))
                log('ανάγνωση %d · %s · %s' % (len(ticks), iso(tn), json.dumps(fp)))
                if time.time() + every * 60 > end:
                    break
                time.sleep(every * 60)
            R['watch'] = {'every': every, 'day': day.isoformat(), 'ticks': ticks, 'failed': failed, 'om_changes': changes(ticks, 'om'), 'med_changes': changes(ticks, 'med')}
    R['seconds'] = round(time.time() - t0)
    md = summarize(R)
    with open(os.path.join(a.out, 'summary.md'), 'w', encoding='utf-8') as f:
        f.write(md)
    with open(os.path.join(a.out, 'probe.json'), 'w', encoding='utf-8') as f:
        f.write(scrub(json.dumps(R, ensure_ascii=False, indent=1, default=str)))
    log(md)
    return 0 if (pts or R.get('med', {}).get('file_mb')) else 2


if __name__ == '__main__':
    sys.exit(main())
