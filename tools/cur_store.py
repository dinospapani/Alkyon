#!/usr/bin/env python3
"""Alkyon · m-cur-store βήμα 2 · ΑΠΟΘΗΚΕΥΣΗ προγνώσεων ρεύματος σε ιδιωτικό κάδο R2 (Dinos 22/12/2026 20:05 «Ναι», μόνο κώδικας σε branch).

Brief v2 (ChatGPT «εγκρίνω το brief v2»). Δύο ΧΩΡΙΣΤΑ βήματα, σε δύο χωριστά jobs του workflow:
  collect  κατεβάζει (βλέπει ΜΟΝΟ Copernicus + Open-Meteo) και γράφει αρχεία + plan.json σε τοπικό φάκελο. Δεν ξέρει τον κάδο.
  publish  ανεβάζει (βλέπει ΜΟΝΟ το κλειδί του κάδου). Δεν εμπιστεύεται το plan: το ελέγχει ξανά πριν ανεβάσει οτιδήποτε.

Κανόνες του κάδου:
  - Κάθε εγγραφή είναι «μόνο αν δεν υπάρχει» (If-None-Match: *, από την πλευρά του R2). Τίποτα δεν πατιέται, τίποτα δεν σβήνεται:
    αυτό το αρχείο δεν έχει καν κώδικα για σβήσιμο ή για εγγραφή πάνω σε υπάρχον.
  - Το όνομα ενός αρχείου δεδομένων περιέχει το αποτύπωμα του ΠΕΡΙΕΧΟΜΕΝΟΥ: ίδιο δελτίο την ίδια μέρα δεν αποθηκεύεται δύο φορές.
  - Δύο αποτυπώματα: file_sha256 (τα bytes που ανέβηκαν· ελέγχεται με ξαναδιάβασμα από τον κάδο) και data_fingerprint (οι τιμές).
  - Κάθε φορά που βλέπουμε ένα δελτίο γράφεται χωριστή μικρή εγγραφή «το είδα στις …» (seen): από εκεί βγαίνει το πότε πρωτοφάνηκε.
  - Ο κατάλογος της εκτέλεσης (manifest) γράφεται ΤΕΛΕΥΤΑΙΟΣ και δεν αλλάζει ποτέ.
  - Κατάσταση ανά πηγή: αν μία αποτύχει, οι άλλες αποθηκεύονται· άδεια απάντηση ΔΕΝ είναι επιτυχία.

Μορφή: πλέγματα σε netCDF4, int16 με βήμα 0,001 m/s (scale_factor, CF), κενό = -32768 (ποτέ 0), zlib 9. Open-Meteo: η απάντηση
όπως ήρθε (χωρίς τον χρόνο υπολογισμού της), JSON σε gzip. Η ώρα κρατιέται όπως έρχεται· time_convention = UNCONFIRMED.

Τα μυστικά διαβάζονται ΜΟΝΟ από το περιβάλλον και δεν γράφονται πουθενά· δημόσια φαίνεται μόνο ο ΤΥΠΟΣ ενός ξένου σφάλματος.

Χρήση: python3 tools/cur_store.py collect --stage DIR
       python3 tools/cur_store.py publish --stage DIR [--dry]      (--dry: δεν μιλά καθόλου με τον κάδο)
"""
import sys, os, re, io, json, gzip, base64, hashlib, argparse, datetime as dt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cur_fc as C  # noqa: E402

SCHEMA = 'alkyon-cur-fc/1'
BUCKET = 'alkyon-cur-fc'
R2_ENV = ('R2_CUR_ACCESS_KEY_ID', 'R2_CUR_SECRET_ACCESS_KEY', 'CLOUDFLARE_ACCOUNT_ID')
STEP = 0.001                                   # m/s ανά μονάδα int16
FILL = -32768
BACK_HOURS = 48                                # και οι δύο προηγούμενες μέρες: ίδιο δελτίο σε δύο μέρες αναγνωρίζεται από τα αποτυπώματα ανά μέρα
HORIZON_DAYS = 11                              # ζητάμε λίγο παραπάνω από όσο δίνουν· κρατάμε ό,τι έρθει
OM_DAYS = 10
# W, S, E, N. Τα τρία παράθυρα radar είναι ΕΚΤΙΜΗΣΗ γύρω από το κέντρο κάθε συστήματος (δεν διαβάστηκαν τα πραγματικά όρια κάλυψης).
# Πλατιά επίτηδες (±1,0° / ±1,2° από το κέντρο): ό,τι μείνει έξω δεν ξαναβρίσκεται ποτέ· το κόψιμο στην πραγματική κάλυψη γίνεται στην ανάλυση.
WINDOWS = {'cy': C.BOX, 'malta': (13.3, 35.3, 15.7, 37.3), 'tirlig': (8.4, 43.0, 10.8, 45.0), 'ebro': (-0.1, 39.7, 2.3, 41.7)}
RADAR_C = {'malta': (36.30, 14.50), 'tirlig': (44.00, 9.60), 'ebro': (40.70, 1.10)}
OFFSHORE = [('OFF-AKROTIRI-S', 34.40, 33.00), ('OFF-KOURION-S', 34.35, 32.90), ('OFF-PAPHOS-SW', 34.55, 32.20), ('OFF-AKAMAS-W', 35.05, 32.05),
            ('OFF-CHRYSOCHOU', 35.15, 32.50), ('OFF-POMOS-N', 35.35, 32.60), ('OFF-KORMAKITIS-N', 35.50, 32.90), ('OFF-KYRENIA-N', 35.50, 33.40),
            ('OFF-KARPAS-N', 35.75, 34.20), ('OFF-APOSTOLOS-E', 35.70, 34.75), ('OFF-APOSTOLOS-SE', 35.55, 34.85), ('OFF-FAMAGUSTA', 35.15, 34.10),
            ('OFF-GRECO-SE', 34.85, 34.25), ('OFF-LARNACA-S', 34.70, 33.75), ('OFF-ZYGI-S', 34.55, 33.40), ('OFF-EPISKOPI', 34.55, 32.75),
            ('OFF-FAR-S', 34.10, 33.20), ('OFF-FAR-W', 34.80, 31.70)]
SMOC_VARS = ('uo', 'vo', 'utide', 'vtide', 'vsdx', 'vsdy', 'utotal', 'vtotal')   # σκέτο ρεύμα, παλίρροια, κύμα (Stokes), σύνολο
OM_CUR = 'ocean_current_velocity,ocean_current_direction,wave_height,wave_direction,wave_period'
OM_WIND = 'wind_speed_10m,wind_direction_10m,wind_gusts_10m'
OM_NEED = {'marine': ('ocean_current_velocity', 'ocean_current_direction'), 'wind': ('wind_speed_10m', 'wind_direction_10m')}   # χωρίς αυτά το αρχείο είναι άχρηστο
MAX_OBJECTS = 40
MAX_BYTES = 60 * 1000 * 1000                   # ανά αντικείμενο
PLAN_MAX = 1000 * 1000                         # bytes του plan.json
DEPTH_TOL = 3.0                                # m: ένα επίπεδο μετρά για έναν στόχο μόνο αν είναι τόσο κοντά
NAME_RX = re.compile(r'[a-z0-9][a-z0-9-]{1,40}')
FILE_RX = re.compile(r'[a-z0-9][a-z0-9-]{1,40}\.(nc|json\.gz)')
HEX_RX = re.compile(r'[0-9a-f]{64}')
DAY_RX = re.compile(r'[0-9]{4}-[0-9]{2}-[0-9]{2}')
RUN_RX = re.compile(r'[0-9]{8}T[0-9]{6}Z-[0-9]{1,20}-[0-9]{1,4}')
UTC_RX = re.compile(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z')
SHA_RX = re.compile(r'[0-9a-f]{0,40}')
# μοντέλα του Open-Meteo που ΙΣΩΣ κρύβονται πίσω από το «best match» για κύμα / άνεμο. Ονόματα από μνήμης: όποιο δεν υπάρχει γράφεται ως τέτοιο.
OM_MODELS = {'marine-api': ('meteofrance_currents', 'meteofrance_wave', 'ecmwf_wam025', 'ncep_gfswave025', 'dwd_ewam', 'dwd_gwam'),
             'api': ('ecmwf_ifs025', 'ncep_gfs013', 'ncep_gfs025', 'dwd_icon', 'dwd_icon_eu', 'meteofrance_arpege_europe', 'meteofrance_arpege_world025')}
STATES = ('OK', 'EMPTY', 'FAILED')


# ------------------------------------------------------------------ καθαρή λογική (χωρίς δίκτυο, χωρίς numpy· ελέγχεται στα tests)
def clean(text, env=None):
    """scrub του probe + τα τρία του κάδου (και ο αριθμός λογαριασμού: δεν είναι μυστικό, αλλά δεν χρειάζεται να φαίνεται)."""
    env = os.environ if env is None else env
    s = C.scrub(text, env)
    for k in R2_ENV:
        v = env.get(k) or ''
        if len(v) >= 3:
            s = s.replace(v, '***')
    return s


def clean_obj(o, env=None):
    if isinstance(o, str):
        return clean(o, env)
    if isinstance(o, dict):
        return {clean(k, env) if isinstance(k, str) else k: clean_obj(v, env) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [clean_obj(v, env) for v in o]
    return o


def canon(o):
    """Ένα και μόνο JSON για το ίδιο περιεχόμενο (ταξινομημένα κλειδιά, χωρίς κενά). NaN δεν γίνεται δεκτό."""
    try:
        return json.dumps(o, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False).encode('utf-8')
    except ValueError:
        raise C.CurErr('τιμή NaN / άπειρο σε JSON')


def sha(b):
    return hashlib.sha256(b).hexdigest()


def gz(b):
    """gzip χωρίς ώρα μέσα: ίδια bytes για ίδιο περιεχόμενο."""
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode='wb', mtime=0, compresslevel=9) as f:
        f.write(b)
    return buf.getvalue()


def run_id(now, gh_run, attempt):
    return '%s-%s-%s' % (now.astimezone(C.UTC).strftime('%Y%m%dT%H%M%SZ'), re.sub(r'\D', '', str(gh_run or '')) or '0', re.sub(r'\D', '', str(attempt or '')) or '1')


def data_key(day, name, fp, ext):
    return 'v1/data/%s/%s-%s.%s' % (day, name, fp[:24], ext)


def seen_key(day, name, fp, rid):
    return 'v1/seen/%s/%s-%s-%s.json' % (day, name, fp[:24], rid)


def manifest_key(day, rid):
    return 'v1/manifest/%s/%s.json' % (day, rid)


def nearest_levels(depths, targets, tol=DEPTH_TOL):
    """Δείκτες των επιπέδων που είναι πιο κοντά σε κάθε βάθος-στόχο. Στόχος χωρίς επίπεδο σε απόσταση tol, ή δύο στόχοι στο ίδιο επίπεδο → σφάλμα
    (ποτέ σιωπηλά «ό,τι βρέθηκε»: ένα αρχείο με άλλα βάθη από αυτά που γράφει το όνομά του είναι χειρότερο από κανένα αρχείο)."""
    out = []
    for t in targets:
        i = min(range(len(depths)), key=lambda k: abs(depths[k] - t)) if depths else None
        if i is None or abs(depths[i] - t) > tol or i in out:
            raise C.CurErr('δεν υπάρχει δικό του επίπεδο βάθους κοντά στα %s m' % t)
        out.append(i)
    return sorted(out)


def pick3d(depths, target=C.TARGET_DEPTH, tol=DEPTH_TOL):
    """Το πρώτο επίπεδο (επιφάνεια) και τα δύο εκατέρωθεν των 15 m. Αν λείπει κάποιο από τα τρία → σφάλμα."""
    idx = C.levels_for(depths, target)
    if len(idx) != 3 or depths[idx[0]] > 2.0 or not depths[idx[1]] <= target < depths[idx[2]] or target - depths[idx[1]] > tol or depths[idx[2]] - target > tol:
        raise C.CurErr('τα επίπεδα γύρω από τα %s m δεν είναι αυτά που περιμένουμε' % target)
    return idx


def cell(v, n=80):
    """Κείμενο που ήρθε από το άλλο job, για να μπει σε πίνακα Markdown: μία γραμμή, χωρίς | και χωρίς εντολές του GitHub."""
    return re.sub(r'[\r\n|`]|::', ' ', str(v))[:n]


def om_points():
    """26 σημεία Κύπρου (8 του probe + 18 ανοιχτά) και 9 ανά radar (πλέγμα 3×3 γύρω από το κέντρο)."""
    cy = [p for p in C.POINTS if p[0] not in ('EBRO', 'TIRLIG', 'MALTA')] + OFFSHORE
    out = [tuple(p) for p in cy]
    for w in sorted(RADAR_C):
        la, lo = RADAR_C[w]
        for i, dy in enumerate((-0.3, 0.0, 0.3)):
            for j, dx in enumerate((-0.4, 0.0, 0.4)):
                out.append(('%s-%d%d' % (w.upper(), i, j), round(la + dy, 4), round(lo + dx, 4)))
    return out


def om_strip(body):
    """Η απάντηση του Open-Meteo χωρίς τον χρόνο υπολογισμού της (αλλάζει σε κάθε κλήση και θα χάλαγε το αποτύπωμα)."""
    arr = body if isinstance(body, list) else [body]
    return [{k: v for k, v in j.items() if k != 'generationtime_ms'} for j in arr]


def om_count(arr, names):
    """Πόσες τιμές (όχι κενές) υπάρχουν συνολικά στις μεταβλητές που ζητήσαμε. 0 = άδεια απάντηση."""
    n = 0
    for j in arr:
        h = j.get('hourly') or {}
        for k in names:
            n += sum(1 for v in (h.get(k) or []) if C._ok(v))
    return n


def om_pairs(arr, a, b, now=None):
    """Πόσες ώρες-σημεία έχουν ΚΑΙ τις δύο τιμές (ταχύτητα + διεύθυνση)· με now, μόνο όσες είναι από τώρα και μετά."""
    n, t0 = 0, (now.strftime('%Y-%m-%dT%H:%M') if now else '')
    for j in arr:
        h = j.get('hourly') or {}
        for t, x, y in zip(h.get('time') or [], h.get(a) or [], h.get(b) or []):
            n += 1 if C._ok(x) and C._ok(y) and str(t) >= t0 else 0
    return n


def om_doc(kind, points, hourly, days, body, now=None):
    """→ (bytes για αποθήκευση, data_fingerprint, μικρή περιγραφή). Σημεία ≠ απαντήσεις ή καμία τιμή → σφάλμα / EMPTY από τον καλούντα."""
    arr = om_strip(body)
    if len(arr) != len(points):
        raise C.CurErr('ζητήθηκαν %d σημεία, ήρθαν %d' % (len(points), len(arr)))
    names = hourly.split(',')
    doc = {'schema': SCHEMA, 'kind': kind, 'request': {'hourly': hourly, 'forecast_days': days, 'timezone': 'UTC', 'cell_selection': 'sea'},
           'points': [[p[0], p[1], p[2]] for p in points], 'time_convention': 'UNCONFIRMED', 'response': arr}
    t = [x for j in arr for x in ((j.get('hourly') or {}).get('time') or [])]
    need = OM_NEED[kind]
    meta = {'points': len(points), 'values': om_count(arr, names), 'pairs': om_pairs(arr, *need), 'future_pairs': om_pairs(arr, need[0], need[1], now),
            'per_var': {k: om_count(arr, [k]) for k in names}, 'time_first': min(t) if t else None, 'time_last': max(t) if t else None,
            'units': (arr[0].get('hourly_units') if arr else None)}
    raw = canon(doc)
    if clean(raw.decode('utf-8')) != raw.decode('utf-8'):
        raise C.CurErr('η απάντηση περιέχει μυστικό· δεν αποθηκεύεται')
    return gz(raw), sha(raw), meta


def check_plan(plan, now=None, gh_run=None):
    """Το publish ΔΕΝ εμπιστεύεται το plan (το έγραψε job που έτρεξε ξένο κώδικα): σχήμα, ονόματα, κλειδιά, μεγέθη, μέρα. Σφάλμα → δεν ανεβαίνει τίποτα."""
    if not isinstance(plan, dict) or plan.get('schema') != SCHEMA:
        raise C.CurErr('plan: άγνωστο σχήμα')
    run = plan.get('run')
    if not isinstance(run, dict) or set(run) != {'id', 'utc', 'day', 'sha'} or not all(isinstance(v, str) for v in run.values()):
        raise C.CurErr('plan: άκυρη ταυτότητα εκτέλεσης')
    if not RUN_RX.fullmatch(run['id']) or not DAY_RX.fullmatch(run['day']) or not UTC_RX.fullmatch(run['utc']) or not SHA_RX.fullmatch(run['sha']):
        raise C.CurErr('plan: άκυρη ταυτότητα εκτέλεσης')
    try:
        day = dt.date.fromisoformat(run['day'])
    except ValueError:
        raise C.CurErr('plan: άκυρη μέρα')
    if run['id'][:8] != run['day'].replace('-', '') or run['utc'][:10] != run['day']:
        raise C.CurErr('plan: η μέρα δεν ταιριάζει με την ταυτότητα')
    if now is not None and abs((now.astimezone(C.UTC).date() - day).days) > 1:
        raise C.CurErr('plan: η μέρα δεν είναι η σημερινή')
    if gh_run and run['id'].split('-')[1] != re.sub(r'[^0-9]', '', str(gh_run)):
        raise C.CurErr('plan: η ταυτότητα δεν είναι αυτής της εκτέλεσης')
    src = plan.get('sources')
    if not isinstance(src, dict) or not src or len(src) > MAX_OBJECTS:
        raise C.CurErr('plan: άκυρο πλήθος πηγών')
    if not isinstance(plan.get('notes') or [], list) or not all(isinstance(x, str) for x in plan.get('notes') or []):
        raise C.CurErr('plan: άκυρες σημειώσεις')
    seen = set()
    for name, s in src.items():
        if not isinstance(name, str) or not NAME_RX.fullmatch(name) or not isinstance(s, dict) or s.get('status') not in STATES:
            raise C.CurErr('plan: άκυρη πηγή')
        if not isinstance(s.get('meta') or {}, dict) or not isinstance(s.get('error') or '', str):
            raise C.CurErr('plan: άκυρη περιγραφή πηγής')
        if s['status'] != 'OK':
            if any(k in s for k in ('file', 'key', 'bytes', 'file_sha256', 'data_fingerprint')):
                raise C.CurErr('plan: πηγή χωρίς δεδομένα δεν έχει αρχείο')
            continue
        f, fp, fs = s.get('file'), s.get('data_fingerprint'), s.get('file_sha256')
        if not isinstance(f, str) or not FILE_RX.fullmatch(f) or not f.startswith(name + '.'):
            raise C.CurErr('plan: άκυρο όνομα αρχείου')
        ext = f[len(name) + 1:]
        if not isinstance(fp, str) or not isinstance(fs, str) or not HEX_RX.fullmatch(fp) or not HEX_RX.fullmatch(fs):
            raise C.CurErr('plan: άκυρο αποτύπωμα')
        if type(s.get('bytes')) is not int or not 0 < s['bytes'] <= MAX_BYTES:
            raise C.CurErr('plan: άκυρο μέγεθος')
        if s.get('key') != data_key(run['day'], name, fp, ext) or s['key'] in seen:
            raise C.CurErr('plan: το κλειδί δεν βγαίνει από το όνομα και το αποτύπωμα')
        seen.add(s['key'])
    return run


class DryClient:
    """Για --dry: δεν μιλά με κανέναν. Λέει «δεν υπάρχει τίποτα» και δεν κρατά τίποτα."""
    dry = True

    def put_new(self, key, body, meta):
        return True

    def head(self, key):
        return None

    def get(self, key):
        return None


def publish(plan, read_file, cl, now, gh_run=None):
    """Ανεβάζει ό,τι είναι OK στο plan. → (manifest, rc). rc 0 μόνο αν ΟΛΕΣ οι πηγές είναι αποθηκευμένες ΚΑΙ γράφτηκε ο κατάλογος."""
    run = check_plan(plan, now, gh_run)
    dry = bool(getattr(cl, 'dry', False))
    out, bad, bodies, pre = {}, 0, {}, {}
    for name in sorted(plan['sources']):             # ΟΛΟΙ οι έλεγχοι μεγέθους / sha πριν από το πρώτο PUT
        s = plan['sources'][name]
        if s['status'] == 'OK':
            try:
                body = read_file(s['file'])
                if len(body) != s['bytes'] or sha(body) != s['file_sha256']:
                    raise C.CurErr('το αρχείο δεν είναι αυτό που περιγράφει το plan')
                bodies[name] = body
            except Exception as e:  # noqa: BLE001
                pre[name] = C.public_err(e, 'ανέβασμα')
    for name in sorted(plan['sources']):
        s = plan['sources'][name]
        r = {k: v for k, v in s.items() if k != 'file'}
        if s['status'] != 'OK' or name in pre:
            if name in pre:
                r['status'], r['error'] = 'FAILED', pre[name]
            r['stored'] = 'no'
            out[name] = r
            bad += 1
            continue
        try:
            body = bodies[name]
            meta = {'sha256': s['file_sha256'], 'fp': s['data_fingerprint'], 'schema': SCHEMA}
            if cl.put_new(s['key'], body, meta):
                back = body if dry else cl.get(s['key'])
                if back is None or sha(back) != s['file_sha256']:
                    raise C.CurErr('ο κάδος επέστρεψε άλλα bytes από αυτά που ανέβηκαν')
                r['stored'] = 'dry' if dry else 'new'
            else:
                h = cl.head(s['key'])
                if h is None:
                    raise C.CurErr('ο κάδος αρνήθηκε την εγγραφή αλλά δεν δείχνει αντικείμενο σε αυτό το κλειδί')
                h = {str(k).lower(): v for k, v in h.items()}
                if h.get('fp') != s['data_fingerprint']:
                    raise C.CurErr('στο ίδιο κλειδί υπάρχει ήδη ΑΛΛΟ περιεχόμενο· δεν το πατάμε')
                # m-cur-cron: «υπάρχει» ΜΟΝΟ αν το αποθηκευμένο ξαναδιαβαστεί και είναι ακέραιο (πριν: μόνο όταν διέφεραν τα bytes).
                # Χωρίς εγκρίνοντα και με Bucket Lock, αντικείμενο με σωστά metadata και άλλα bytes θα έμενε για πάντα ως «αποθηκευμένο».
                back = cl.get(s['key'])
                if back is None or not h.get('sha256') or sha(back) != h.get('sha256'):
                    raise C.CurErr('το αντικείμενο που υπάρχει ήδη δεν συμφωνεί με το δικό του αποτύπωμα')
                if h.get('sha256') != s['file_sha256']:
                    r['note'] = 'ίδιες τιμές, άλλα bytes από το αρχείο που υπάρχει ήδη (ξαναδιαβάστηκε, ακέραιο)'
                r['stored'], r['stored_file_sha256'] = 'existing', h.get('sha256')
        except Exception as e:  # noqa: BLE001
            r['status'], r['stored'], r['error'] = 'FAILED', 'no', pub_err(e, 'ανέβασμα')
            bad += 1
        if r.get('stored') in ('new', 'existing', 'dry'):
            rec = {'schema': SCHEMA, 'key': s['key'], 'data_fingerprint': s['data_fingerprint'], 'seen_utc': (s.get('meta') or {}).get('fetched_utc') or run['utc'], 'run': run['id'], 'run_utc': run['utc'],
                   'fetch_started_utc': (s.get('meta') or {}).get('fetch_started_utc'), 'availability': s.get('availability')}
            r['seen_key'] = seen_key(run['day'], name, s['data_fingerprint'], run['id'])
            try:
                cl.put_new(r['seen_key'], canon(clean_obj(rec)), {'schema': SCHEMA})   # υπάρχει ήδη = η ίδια εκτέλεση ξανά· δεν είναι σφάλμα
            except Exception as e:  # noqa: BLE001 — τα δεδομένα ΕΙΝΑΙ στον κάδο· λείπει μόνο το «το είδα»
                r['seen_error'] = pub_err(e, 'το είδα')
                bad += 1
        out[name] = r
    man = {'schema': SCHEMA, 'bucket': BUCKET, 'run': run, 'published_utc': C.iso(now), 'time_convention': 'UNCONFIRMED',
           'om_meta': plan.get('om_meta'), 'notes': plan.get('notes') or [], 'sources': out, 'complete': bad == 0}
    man = clean_obj(man)
    mk = manifest_key(run['day'], run['id'])
    try:
        wrote = cl.put_new(mk, canon(man), {'schema': SCHEMA})
        man_state = ('dry' if dry else 'new') if wrote else 'ΥΠΑΡΧΕΙ ΗΔΗ κατάλογος με αυτή την ταυτότητα· δεν αλλάχτηκε'
    except Exception as e:  # noqa: BLE001
        wrote, man_state = False, C.public_err(e, 'κατάλογος')
    return dict(man, manifest_key=mk, manifest_state=man_state), (0 if bad == 0 and wrote else 1)


def pub_err(e, stage):
    """Όπως το public_err, συν τον αριθμό HTTP και τον κωδικό του κάδου (δικά του, όχι κείμενο τρίτου)."""
    st, code = R2._code(e)
    if st is None and code is None:
        return C.public_err(e, stage)
    return '%s: κάδος %s %s' % (stage, st or '', cell(code or '', 40))


def summarize(doc, title):
    L = ['## %s' % title, '']
    run = doc.get('run') or {}
    L.append('- εκτέλεση `%s` · %s · κώδικας `%s`' % (run.get('id'), run.get('utc'), str(run.get('sha') or '')[:7]))
    if 'manifest_key' in doc:
        L.append('- κατάλογος: `%s` → %s · πλήρης: %s' % (doc['manifest_key'], doc.get('manifest_state'), 'ΝΑΙ' if doc.get('complete') else 'ΟΧΙ'))
    L += ['', '| πηγή | κατάσταση | αποθήκευση | MB | ώρες | με τιμές | πρώτη → τελευταία | βάθη | αποτύπωμα |', '|---|---|---|---|---|---|---|---|---|']
    tot = 0
    for name in sorted(doc.get('sources') or {}):
        s = doc['sources'][name]
        m = s.get('meta') if isinstance(s.get('meta'), dict) else {}
        b = s.get('bytes') if type(s.get('bytes')) is int else 0
        tot += b
        L.append('| %s |' % ' | '.join(cell(x) for x in (
            name, '**%s**' % s.get('status'), s.get('stored', '—'), ('%.2f' % (b / 1e6)) if b else '—', m.get('hours', '—'),
            m.get('hours_with_values', m.get('values', '—')), '%s → %s' % (m.get('time_first', '—'), m.get('last_with_values', m.get('time_last', '—'))),
            m.get('depths', '—'), str(s.get('data_fingerprint') or '—')[:12])))
        for k in ('error', 'seen_error', 'note'):
            if s.get(k):
                L.append('| ↳ | %s | | | | | | | |' % cell(s[k], 200))
        if m.get('native'):
            L.append('| ↳ | αρχεία προέλευσης: %s | | | | | | | |' % cell(m['native'].get('summary', ''), 300))
    L += ['', '- σύνολο: %.2f MB σε αυτή την εκτέλεση' % (tot / 1e6)]
    for n in doc.get('notes') or []:
        L.append('- ⚠ %s' % cell(n, 300))
    return clean('\n'.join(L) + '\n')


# ------------------------------------------------------------------ δίκτυο / numpy (τρέχει μόνο στο workflow και στην τοπική δοκιμή)
def pack_grid(src, dst, dataset, names, pick=None, now=None):
    """Αρχείο του εργαλείου Copernicus → δικό μας netCDF4 (int16, βήμα 0,001 m/s, zlib 9) με τα επίπεδα που διαλέγει το pick. → περιγραφή.
    Άγνωστη μονάδα, άγνωστη σειρά διαστάσεων ή τιμή εκτός εύρους σταματούν (ποτέ σιωπηλή υπόθεση)."""
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(src) as nc:
        la, lo, zn = C._nc_coord(nc, 'latitude', 'lat'), C._nc_coord(nc, 'longitude', 'lon'), C._nc_coord(nc, 'depth')
        if not la or not lo or 'time' not in nc.variables:
            raise C.CurErr('λείπουν συντεταγμένες')
        have = [n for n in names if n in nc.variables]
        if have != list(names):
            raise C.CurErr('λείπουν μεταβλητές: %s' % ', '.join(n for n in names if n not in have))
        tt = C._nc_times(nc)
        if not tt:
            return {'dataset': dataset, 'hours': 0, 'hours_with_values': 0, 'future_min': 0}
        lats, lons = [float(x) for x in nc.variables[la][:].tolist()], [float(x) for x in nc.variables[lo][:].tolist()]
        depths = [float(x) for x in np.ma.asarray(nc.variables[zn][:]).ravel().tolist()] if zn else []
        arrs, cm_, units = {}, {}, {}
        d0 = nc.variables[have[0]].dimensions
        if d0 == ('time', zn, la, lo):
            idx = list(range(len(depths))) if pick is None else list(pick(depths))
            if not idx or min(idx) < 0 or max(idx) >= len(depths):
                raise C.CurErr('κανένα επίπεδο βάθους')
        elif d0 == ('time', la, lo):
            idx = None
        else:
            raise C.CurErr('άγνωστη σειρά διαστάσεων')
        for n in have:
            v = nc.variables[n]
            u = str(getattr(v, 'units', '')).strip()
            if u not in ('m s-1', 'm/s', 'm.s-1'):
                raise C.CurErr('άγνωστη μονάδα ταχύτητας: %r' % u)
            a = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(v[:], dtype='f8')), np.nan)
            if v.dimensions != d0:
                raise C.CurErr('οι μεταβλητές δεν έχουν τις ίδιες διαστάσεις')
            if idx is not None:
                a = a[:, idx]
            if np.isfinite(a).any() and float(np.nanmax(np.abs(a))) > 32.0:
                raise C.CurErr('τιμή εκτός εύρους int16')
            arrs[n] = np.where(np.isnan(a), FILL, np.rint(a / STEP)).astype('<i2')
            cm_[n], units[n] = getattr(v, 'cell_methods', None), u
        lev = [round(depths[i], 3) for i in idx] if idx is not None else []
        both = (arrs[have[0]] != FILL) & (arrs[have[1]] != FILL)
        per_t = both.reshape(both.shape[0], -1).sum(axis=1)
        cells0 = (both[:, 0] if both.ndim == 4 else both).reshape(both.shape[0], -1).sum(axis=1)
        ok = np.nonzero(per_t > 0)[0]
        times = [C.iso(t) for t in tt]
        head = {'schema': SCHEMA, 'dataset': dataset, 'vars': have, 'depths': lev, 'lat': [round(x, 5) for x in lats], 'lon': [round(x, 5) for x in lons],
                'time': times, 'step': STEP, 'fill': FILL}
        h = hashlib.sha256(canon(head))
        for n in have:
            h.update(n.encode('ascii') + b'\0' + arrs[n].tobytes())
        fut = [i for i, t in enumerate(tt) if now is None or t >= now]
        future = {}                                  # ανά μεταβλητή και επίπεδο: πόσες ΜΕΛΛΟΝΤΙΚΕΣ ώρες έχουν έστω μία τιμή. 0 οπουδήποτε = το αρχείο δεν είναι πλήρες
        for n in have:
            a3 = arrs[n][fut] if fut else arrs[n][:0]
            a4 = a3 if a3.ndim == 4 else a3[:, None]
            future[n] = [int(((a4[:, k] != FILL).reshape(a4.shape[0], -1).any(axis=1)).sum()) for k in range(a4.shape[1])]
        days = {}                                    # αποτύπωμα ανά ημέρα ισχύος: το ίδιο δελτίο σε δύο μέρες (ή μισό-μισό μέσα σε μία λήψη) φαίνεται εδώ
        for d in sorted({t[:10] for t in times}):
            k = [i for i, t in enumerate(times) if t[:10] == d]
            hd = hashlib.sha256(canon([d, lev, len(k)]))
            for n in have:
                hd.update(arrs[n][k].tobytes())
            days[d] = hd.hexdigest()[:16]
        src_attrs = {k: str(nc.getncattr(k))[:200] for k in nc.ncattrs() if k.lower() in ('bulletin_date', 'bulletin_type', 'source', 'title', 'institution', 'references', 'field_type')}
        meta = {'dataset': dataset, 'vars': have, 'units': units, 'cell_methods': cm_, 'dims': {'time': len(times), 'depth': len(lev), 'lat': len(lats), 'lon': len(lons)},
                'depths': lev, 'hours': len(times), 'hours_with_values': int(len(ok)), 'time_first': times[0] if times else None, 'time_last': times[-1] if times else None,
                'last_with_values': times[int(ok[-1])] if len(ok) else None, 'time_bounds': C._nc_bounds(nc), 'source_attrs': src_attrs,
                'step_ms': STEP, 'time_convention': 'UNCONFIRMED', 'day_digest': days, 'future_hours': future,
                'future_min': min([x for v in future.values() for x in v] or [0])}
        meta.update(C.fill_stats([int(x) for x in cells0.tolist()], times))
    epoch = dt.datetime(1970, 1, 1, tzinfo=C.UTC)
    with netCDF4.Dataset(dst, 'w', format='NETCDF4') as o:
        o.createDimension('time', len(tt))
        if lev:
            o.createDimension('depth', len(lev))
        o.createDimension('latitude', len(lats))
        o.createDimension('longitude', len(lons))
        tv = o.createVariable('time', 'i4', ('time',))
        tv.units, tv.calendar = 'seconds since 1970-01-01T00:00:00Z', 'standard'
        tv[:] = np.array([int(round((t - epoch).total_seconds())) for t in tt], dtype='i4')
        if lev:
            zv = o.createVariable('depth', 'f8', ('depth',))
            zv.units, zv.positive = 'm', 'down'
            zv[:] = np.array(lev)
        for nm, vals, un in (('latitude', lats, 'degrees_north'), ('longitude', lons, 'degrees_east')):
            cv = o.createVariable(nm, 'f8', (nm,))
            cv.units = un
            cv[:] = np.array(vals)
        dims = ('time', 'depth', 'latitude', 'longitude') if lev else ('time', 'latitude', 'longitude')
        for n in have:
            ov = o.createVariable(n, 'i2', dims, zlib=True, complevel=9, shuffle=True, fill_value=FILL)
            ov.set_auto_maskandscale(False)
            ov.scale_factor, ov.add_offset, ov.units = STEP, 0.0, 'm s-1'
            if cm_[n]:
                ov.source_cell_methods = str(cm_[n])
            ov[:] = arrs[n]
        o.schema, o.source_dataset, o.time_convention = SCHEMA, dataset, 'UNCONFIRMED'
        o.packing = 'int16 x 0.001 m/s, fill -32768 (never 0). Lossy to 1 mm/s.'
        o.source_attrs = json.dumps(src_attrs, ensure_ascii=False, sort_keys=True)
    meta['data_fingerprint'] = h.hexdigest()
    return meta


def grid_sources(datasets):
    d3 = next((d for d in datasets if '3D_PT1H' in d), None)
    d2 = next((d for d in datasets if '2D_PT1H' in d), None)
    dd = next((d for d in datasets if d.endswith('_P1D-m') and 'detided' not in d), None)
    S = [dict(name='med3d-cy', ds=d3, box=WINDOWS['cy'], vars=('uo', 'vo'), z=(0, 17), pick=pick3d)]
    S += [dict(name='med2d-%s' % w, ds=d2, box=WINDOWS[w], vars=('uo', 'vo'), z=None, pick=None) for w in sorted(WINDOWS)]
    S += [dict(name='medp1d-cy', ds=dd, box=WINDOWS['cy'], vars=('uo', 'vo'), z=(8, 56), pick=lambda d: nearest_levels(d, (10, 30, 50)))]
    S += [dict(name='smoc-%s' % w, ds=C.SMOC, box=WINDOWS[w], vars=SMOC_VARS, z=(0, 1), pick=lambda d: [0]) for w in sorted(WINDOWS)]
    return S


def native_files(cm, tmp, dataset, now):
    """Τα ΑΡΧΕΙΑ ΠΡΟΕΛΕΥΣΗΣ του dataset για τις μέρες που κατεβάζουμε (όνομα, μέγεθος, ώρα τελευταίας αλλαγής, etag), ΧΩΡΙΣ να τα κατεβάσει:
    το όνομα γράφει ημερομηνία δελτίου και τύπο (an / sm / fc) και η ώρα αλλαγής είναι η μόνη πραγματική ένδειξη για το πότε βγήκε το δελτίο.
    Αν το εργαλείο δεν έχει dry_run, ΔΕΝ καλείται καθόλου (χωρίς αυτό θα κατέβαζε όλο το dataset)."""
    import inspect
    try:
        if 'dry_run' not in inspect.signature(cm.get).parameters:
            return {'error': 'το εργαλείο δεν έχει dry_run· δεν ζητήθηκε'}
        res = cm.get(dataset_id=dataset, dry_run=True, output_directory=tmp, disable_progress_bar=True)
        want = {(now + dt.timedelta(days=d)).strftime('%Y%m%d') for d in range(-3, HORIZON_DAYS + 1)}
        out = []
        for f in getattr(res, 'files', None) or []:
            nm = os.path.basename(str(getattr(f, 'filename', '') or getattr(f, 'file_path', '') or ''))
            if nm[:8] in want or any(('_%s' % w) in nm or ('-%s' % w) in nm for w in want):
                lm = getattr(f, 'last_modified_datetime', None)
                out.append({'name': nm[:160], 'size': getattr(f, 'file_size', None), 'modified': str(lm)[:40] if lm else None, 'etag': str(getattr(f, 'etag', '') or '')[:80]})
        out.sort(key=lambda x: x['name'])
        mods = sorted(x['modified'] for x in out if x['modified'])
        return {'files': out[:80], 'summary': '%d αρχεία · νεότερη αλλαγή %s' % (len(out), mods[-1] if mods else 'άγνωστη')}
    except Exception as e:  # noqa: BLE001
        return {'error': C.public_err(e, 'αρχεία προέλευσης')}


def om_models():
    """Ώρες δελτίου (αρχικοποίηση / διαθεσιμότητα) για κάθε μοντέλο του Open-Meteo που μπορεί να δίνει ρεύμα, κύμα ή άνεμο. Ό,τι δεν απαντά γράφεται ως τέτοιο."""
    key, out = urllib_quote(C.need_key()), {}
    for host, names in OM_MODELS.items():
        out[host] = {}
        for m in names:
            try:
                j = C.http_json('https://customer-%s.open-meteo.com/data/%s/static/meta.json?apikey=%s' % (host, m, key), 30)
                out[host][m] = {k: j.get(k) for k in ('last_run_initialisation_time', 'last_run_modification_time', 'last_run_availability_time', 'update_interval_seconds') if k in j}
            except Exception as e:  # noqa: BLE001
                out[host][m] = C.public_err(e, 'meta')
    return out


def urllib_quote(v):
    import urllib.parse
    return urllib.parse.quote(v, safe='')


def _stage_file(stage, name, ext, body):
    f = '%s.%s' % (name, ext)
    with open(os.path.join(stage, f), 'wb') as fh:
        fh.write(body)
    return f


def collect(stage, now, env=None):
    env = os.environ if env is None else env
    import tempfile
    import copernicusmarine as cm
    C.quiet_toolbox()
    if os.path.isdir(stage) and os.listdir(stage):
        raise C.CurErr('ο φάκελος λήψης δεν είναι άδειος')
    os.makedirs(stage, exist_ok=True)
    day = now.strftime('%Y-%m-%d')
    run = {'id': run_id(now, env.get('GITHUB_RUN_ID'), env.get('GITHUB_RUN_ATTEMPT')), 'utc': C.iso(now), 'day': day, 'sha': env.get('GITHUB_SHA') or ''}
    plan = {'schema': SCHEMA, 'run': run, 'sources': {}, 'notes': [], 'om_meta': None, 'tools': {'copernicusmarine': str(getattr(cm, '__version__', '?'))}}
    try:
        datasets = C.ds_ids(cm, C.MED_PRODUCT, r'phy-cur_anfc')
    except Exception as e:  # noqa: BLE001
        plan['notes'].append('ο κατάλογος του Copernicus δεν απάντησε (%s)· σταθερή λίστα' % C.public_err(e, 'κατάλογος'))
        datasets = list(C.MED_FALLBACK)
    span = dict(start_datetime=C.iso(now.replace(hour=0, minute=0, second=0, microsecond=0) - dt.timedelta(hours=BACK_HOURS)), end_datetime=C.iso(now + dt.timedelta(days=HORIZON_DAYS)))

    def put(name, ext, body, fp, meta, avail=None):
        if len(body) > MAX_BYTES:
            raise C.CurErr('αρχείο πάνω από το όριο μεγέθους')
        f = _stage_file(stage, name, ext, body)
        plan['sources'][name] = {'status': 'OK', 'file': f, 'bytes': len(body), 'file_sha256': sha(body), 'data_fingerprint': fp,
                                 'key': data_key(day, name, fp, ext), 'meta': meta, 'availability': avail}

    native = {}
    with tempfile.TemporaryDirectory() as tmp:
        for s in grid_sources(datasets):
            src = dst = None
            t_start = C.iso(dt.datetime.now(C.UTC))
            try:
                if not s['ds']:
                    raise C.CurErr('το dataset δεν υπάρχει στον κατάλογο')
                b = s['box']
                kw = dict(dataset_id=s['ds'], variables=list(s['vars']), minimum_longitude=b[0], minimum_latitude=b[1], maximum_longitude=b[2], maximum_latitude=b[3], **span)
                if s['z']:
                    kw.update(minimum_depth=s['z'][0], maximum_depth=s['z'][1])
                src, _ = C._subset(cm, tmp, s['name'] + '-src.nc', **kw)
                dst = os.path.join(tmp, s['name'] + '.nc')
                t_done = C.iso(dt.datetime.now(C.UTC))
                meta = pack_grid(src, dst, s['ds'], s['vars'], s['pick'], now)
                meta['fetch_started_utc'], meta['fetched_utc'], meta['box'] = t_start, t_done, list(b)
                if s['ds'] not in native:
                    native[s['ds']] = native_files(cm, tmp, s['ds'], now)
                meta['native'] = native[s['ds']]
                if not meta['hours_with_values'] or not meta['future_min']:
                    plan['sources'][s['name']] = {'status': 'EMPTY', 'error': 'καμία ΜΕΛΛΟΝΤΙΚΗ τιμή σε τουλάχιστον μία μεταβλητή ή ένα επίπεδο', 'meta': {k: v for k, v in meta.items() if k != 'data_fingerprint'}}
                else:
                    with open(dst, 'rb') as fh:
                        put(s['name'], 'nc', fh.read(), meta.pop('data_fingerprint'), meta, {k: v for k, v in native[s['ds']].items() if k != 'files'})
            except Exception as e:  # noqa: BLE001
                plan['sources'][s['name']] = {'status': 'FAILED', 'error': C.public_err(e, s['name'])}
            finally:
                for p in (src, dst):
                    if p and os.path.exists(p):
                        os.remove(p)
            C.log('%s: %s' % (s['name'], plan['sources'][s['name']]['status']))
    plan['om_meta'] = om_models()
    if not any(isinstance(v, dict) for v in plan['om_meta'].values()):
        plan['notes'].append('Open-Meteo: δεν διαβάστηκε η ώρα διαθεσιμότητας κανενός μοντέλου')
    plan['notes'].append('Open-Meteo κύμα / άνεμος: ζητήθηκαν χωρίς συγκεκριμένο μοντέλο («best match»)· ποιο μοντέλο απάντησε ΔΕΝ το λέει η απάντηση')
    pts = om_points()
    for name, kind, hourly, host, path in (('om-cur', 'marine', OM_CUR, 'marine-api', 'marine'), ('om-wind', 'wind', OM_WIND, 'api', 'forecast')):
        try:
            t_start = C.iso(dt.datetime.now(C.UTC))
            body = C.http_json(C.om_url(pts, OM_DAYS, C.need_key(), host=host, path=path, hourly=hourly))
            blob, fp, meta = om_doc(kind, pts, hourly, OM_DAYS, body, now)
            meta['fetch_started_utc'], meta['fetched_utc'], meta['host'] = t_start, C.iso(dt.datetime.now(C.UTC)), 'customer-' + host
            if not meta['future_pairs']:
                plan['sources'][name] = {'status': 'EMPTY', 'error': 'καμία μελλοντική ώρα με ταχύτητα ΚΑΙ διεύθυνση (%s)' % ' + '.join(OM_NEED[kind]), 'meta': meta}
            else:
                put(name, 'json.gz', blob, fp, meta, plan['om_meta'].get(host))
        except Exception as e:  # noqa: BLE001
            plan['sources'][name] = {'status': 'FAILED', 'error': C.public_err(e, name)}
        C.log('%s: %s' % (name, plan['sources'][name]['status']))
    plan = clean_obj(plan)
    canon(plan)                                           # NaN εδώ, όχι αφού ανέβουν τα δεδομένα
    check_plan(plan, now)
    with open(os.path.join(stage, 'plan.json'), 'w', encoding='utf-8') as f:
        f.write(clean(json.dumps(plan, ensure_ascii=False, indent=1, default=str)))
    with open(os.path.join(stage, 'summary.md'), 'w', encoding='utf-8') as f:
        f.write(summarize(plan, 'Ρεύμα · λήψη προγνώσεων (τίποτα δεν ανέβηκε ακόμη)'))
    n_ok = sum(1 for s in plan['sources'].values() if s['status'] == 'OK')
    return 0 if n_ok else 1


class R2:
    """Ο κάδος. Έχει ΜΟΝΟ: γράψε-αν-δεν-υπάρχει, δες, διάβασε. Κανένα σβήσιμο, καμία εγγραφή χωρίς τον όρο."""
    dry = False

    def __init__(self, env=None):
        env = os.environ if env is None else env
        acc, kid, sec = [(env.get(k) or '').strip() for k in ('CLOUDFLARE_ACCOUNT_ID', 'R2_CUR_ACCESS_KEY_ID', 'R2_CUR_SECRET_ACCESS_KEY')]
        if not acc or not kid or not sec:
            raise C.CurErr('λείπουν τα στοιχεία του κάδου')
        if not re.match(r'^[0-9a-f]{32}$', acc):
            raise C.CurErr('ο αριθμός λογαριασμού δεν έχει τη μορφή που περιμένουμε')
        import boto3
        from botocore.config import Config
        self.c = boto3.client('s3', endpoint_url='https://%s.r2.cloudflarestorage.com' % acc, aws_access_key_id=kid, aws_secret_access_key=sec, region_name='auto',
                              config=Config(signature_version='s3v4', retries={'max_attempts': 4, 'mode': 'standard'},
                                            request_checksum_calculation='when_required', response_checksum_validation='when_required'))

    @staticmethod
    def _code(e):
        r = getattr(e, 'response', None) or {}
        return (r.get('ResponseMetadata') or {}).get('HTTPStatusCode'), (r.get('Error') or {}).get('Code')

    def put_new(self, key, body, meta):
        try:
            self.c.put_object(Bucket=BUCKET, Key=key, Body=body, Metadata=meta, IfNoneMatch='*',
                              ContentMD5=base64.b64encode(hashlib.md5(body).digest()).decode('ascii'),
                              ContentType='application/json' if key.endswith('.json') else 'application/octet-stream')
            return True
        except Exception as e:  # noqa: BLE001
            st, code = self._code(e)
            if st == 412 or code == 'PreconditionFailed':
                return False
            if st == 409 and code == 'ObjectLockedByBucketPolicy':
                # m-cur-cron: με Bucket Lock στον κάδο το R2 ελέγχει ΠΡΩΤΑ το κλείδωμα και μετά το If-None-Match: υπάρχον αντικείμενο → 409 με αυτόν τον κωδικό, όχι 412.
                # Το lock δεν εμποδίζει ΝΕΑ αντικείμενα, άρα ο κωδικός σημαίνει «υπάρχει ήδη και δεν αλλάχτηκε»· ο καλών το επαληθεύει με head / αποτύπωμα όπως στο 412.
                # ΜΟΝΟ αυτός ο συνδυασμός: κάθε άλλο 409 μένει σφάλμα.
                return False
            raise

    def head(self, key):
        try:
            return {str(k).lower(): v for k, v in (self.c.head_object(Bucket=BUCKET, Key=key).get('Metadata') or {}).items()}
        except Exception as e:  # noqa: BLE001
            st, code = self._code(e)
            if st == 404 or code in ('404', 'NoSuchKey', 'NotFound'):
                return None
            raise

    def get(self, key):
        return self.c.get_object(Bucket=BUCKET, Key=key)['Body'].read()


def load_stage(stage):
    """Ο φάκελος που ήρθε από το άλλο job: μόνο κανονικά αρχεία με επιτρεπτά ονόματα, plan.json με όριο μεγέθους. → plan."""
    for n in os.listdir(stage):
        p = os.path.join(stage, n)
        if os.path.islink(p) or not os.path.isfile(p) or not (n in ('plan.json', 'summary.md') or FILE_RX.fullmatch(n)):
            raise C.CurErr('ο φάκελος λήψης έχει κάτι που δεν περιμέναμε')
    p = os.path.join(stage, 'plan.json')
    if not os.path.isfile(p) or os.path.getsize(p) > PLAN_MAX:
        raise C.CurErr('λείπει το plan.json ή είναι πολύ μεγάλο')
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=('collect', 'publish'))
    ap.add_argument('--stage', required=True)
    ap.add_argument('--out', default=None)
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args(argv)
    now = dt.datetime.now(C.UTC)
    if a.cmd == 'collect':
        try:
            C.need_key()
            return collect(a.stage, now)
        except C.CurErr as e:
            C.log('ΣΦΑΛΜΑ: %s' % clean(e))
            return 2
    out = a.out or a.stage
    try:
        plan = load_stage(a.stage)
        gh_run = os.environ.get('GITHUB_RUN_ID')
        check_plan(plan, now, gh_run)                     # πριν ανοίξει οποιαδήποτε σύνδεση με τον κάδο

        def read_file(name):
            if not FILE_RX.fullmatch(name):
                raise C.CurErr('αρχείο που δεν επιτρέπεται')
            p = os.path.join(a.stage, name)
            if os.path.islink(p) or not os.path.isfile(p) or os.path.getsize(p) > MAX_BYTES:
                raise C.CurErr('αρχείο που δεν επιτρέπεται')
            with open(p, 'rb') as fh:
                return fh.read()
        man, rc = publish(plan, read_file, DryClient() if a.dry else R2(), now, gh_run)
        md = summarize(man, 'Ρεύμα · αποθήκευση στον κάδο' + (' — ΔΟΚΙΜΗ, δεν ανέβηκε τίποτα' if a.dry else ''))
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, 'publish.md'), 'w', encoding='utf-8') as f:
            f.write(md)
    except C.CurErr as e:
        C.log('ΣΦΑΛΜΑ: %s' % clean(e))
        return 2
    except Exception as e:  # noqa: BLE001
        C.log('ΣΦΑΛΜΑ: %s' % C.public_err(e, 'publish'))
        return 2
    C.log('εκτέλεση %s · πλήρης: %s' % (man['run']['id'], 'ναι' if rc == 0 else 'ΟΧΙ'))   # η σύνοψη πάει μόνο στο αρχείο: κείμενο του άλλου job δεν τυπώνεται στο log
    return rc


if __name__ == '__main__':
    sys.exit(main())
