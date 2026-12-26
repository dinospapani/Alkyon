#!/usr/bin/env python3
"""Alkyon · m-wind-retro-dl · κατέβασμα και φύλαξη παλιών προγνώσεων ανέμου (Στάδιο 1 του verification-retro-v1).

Dinos 25/12/2026 09:27 «Ναι» (Ε8.12· brief claude/alkyon-wind-retro-brief-2026-12-25.md §3 Στάδιο 1).
ΜΟΝΟ κατέβασμα και φύλαξη ωμών δεδομένων. ΚΑΜΙΑ σύγκριση πρόγνωσης με μέτρηση εδώ.

Τι κατεβάζει:
  1. Open-Meteo Single Runs: άνεμος, διεύθυνση, ριπές (kn) για ΚΑΘΕ έκδοση 4 μοντέλων, σε 10 αεροδρόμια (3 Κύπρου, 7 ελληνικά).
     Ένα μοντέλο και μία έκδοση ανά αίτημα (όπως ο συλλέκτης vf-collect). Άδεια: CC BY 4.0, «Weather data by Open-Meteo.com».
  2. METAR των ίδιων αεροδρομίων από το Iowa Environmental Mesonet (δημόσια, «public domain», με αναφορά της πηγής).

Πώς γράφει (ο φάκελος --out γίνεται ένα commit στο κλαδί vf-retro-data):
  fc/<μοντέλο>/<μήνας>.jsonl.gz      μία γραμμή ανά έκδοση, όπως ήρθε (τίποτα δεν κόβεται, τα null μένουν)
  manifest/<μοντέλο>/<μήνας>.json    τι περιμέναμε, τι ήρθε, κελιά, μονάδες, παράμετροι ΧΩΡΙΣ κλειδί, αποτύπωμα κάθε έκδοσης και του αρχείου
  metar/<ICAO>/<μήνας>.csv.gz, manifest/metar/<ICAO>/<μήνας>.json
  ΟΛΟ ή ΤΙΠΟΤΑ ανά μοντέλο και μήνα: αν μία έκδοση δεν πήρε οριστική απάντηση, ο μήνας αυτού του μοντέλου δεν γράφεται.
  Ό,τι υπάρχει ήδη στο κλαδί (--data) παραλείπεται: η επόμενη εκτέλεση συνεχίζει από εκεί που έμεινε. Τίποτα δεν ξαναγράφεται.

Κλειδί: διαβάζεται ΜΟΝΟ από το περιβάλλον (OM_KEY). Η διεύθυνση με το κλειδί δεν τυπώνεται και δεν γράφεται πουθενά·
από σφάλμα τρίτου φαίνεται μόνο ο τύπος ή ο κωδικός HTTP. Χωρίς κλειδί το script σταματά (το δωρεάν API δεν είναι για εμπορική χρήση).

Σύνολα (--set): airports (προεπιλογή), sea20-land, sea20-sea (m-wx-agree-dl, 26/12/2026: ίδιοι κανόνες, άλλα σημεία, δικοί τους φάκελοι).
Χρήση: python3 tools/wind_retro.py --mode probe|write|verify [--set …] --months 2026-04[,2026-05…] --out OUT [--data DIR] [--end 2026-12-21]
"""
import sys, os, re, io, json, gzip, math, time, hashlib, argparse, datetime as dt
import urllib.request, urllib.parse, urllib.error

SCHEMA = 1
UTC = dt.timezone.utc
START = dt.date(2026, 4, 2)                # πρώτη έκδοση στο αρχείο Single Runs (Βήμα 0, 24/12/2026)
END_DEFAULT = dt.date(2026, 12, 21)        # τέλος της περιόδου του brief
HOST = 'customer-single-runs-api.open-meteo.com'
VARS = (('ws', 'wind_speed_10m', 'kn'), ('wd', 'wind_direction_10m', '°'), ('wg', 'wind_gusts_10m', 'kn'))
# κύκλοι = ώρες UTC που βγαίνει έκδοση· hours = πόσες ώρες ζητάμε (το μέγιστο· οι κοντές εκδόσεις γυρίζουν λιγότερες ή null)
MODELS = {
    'ecmwf_ifs':   {'cycles': (0, 6, 12, 18), 'hours': 169},
    'icon_eu':     {'cycles': (0, 3, 6, 9, 12, 15, 18, 21), 'hours': 121},
    'icon_global': {'cycles': (0, 6, 12, 18), 'hours': 169},
    'gfs_global':  {'cycles': (0, 6, 12, 18), 'hours': 169},
}
# Σημεία αναφοράς αεροδρομίων. Κύπρος: ίδια με το vf-collect (ώστε να συγκρίνονται με τον συλλέκτη). Ελλάδα: ο κατάλογος σταθμών
# του Iowa Environmental Mesonet (GR__ASOS), ελεγμένος 25/12/2026· ο ίδιος κατάλογος δίνει Κύπρο ως 0,7 km από τα δικά μας.
# ΕΞΑΙΡΕΣΗ Πάρος: ο κατάλογος IEM έχει ακόμη το ΠΑΛΙΟ αεροδρόμιο (37,0103 / 25,1280, έκλεισε 25/7/2016). Εδώ το νέο
# (37,0206 / 25,1132· GeoNames, SkyVector, Wikipedia, ελεγμένα 25/12/2026), άρα το km_apart της Πάρου θα γράφει ~1,7.
# Η απόσταση από το σημείο που δίνει το αρχείο METAR γράφεται και στον κατάλογο κάθε μήνα.
POINTS = (
    ('LCPH', 34.7154, 32.4791), ('LCLK', 34.8735, 33.6173), ('LCRA', 34.5904, 32.9879),
    ('LGKP', 35.4214, 27.1460), ('LGSR', 36.3992, 25.4793), ('LGPA', 37.0206, 25.1132), ('LGSO', 37.4228, 24.9509),
    ('LGLM', 39.9171, 25.2363), ('LGIR', 35.3397, 25.1803), ('LGRP', 36.4054, 28.0862),
)
CELL_SEL = 'land'
SET = 'airports'                           # ποιο σύνολο σημείων τρέχει· το αλλάζει μόνο το use_set()
PFX = ''                                   # υποφάκελος κάτω από fc/ και manifest/ (κενό για τα αεροδρόμια: οι παλιές διαδρομές μένουν ίδιες)
# m-wx-agree-dl (Dinos 26/12/2026 10:18 «Ναι», Ε8.37): 20 σημεία θάλασσας του κλειδωμένου πρωτοκόλλου wx-agree-v1 (26/12/2026 09:45:14), μία φορά με το
# κελί που παίρνει η εφαρμογή (land) και μία με κελί θάλασσας (sea). Μόνο η έκδοση 12:00 UTC, 37 ώρες (φτάνει ως τις 19:00 τοπική της επόμενης). Χωρίς METAR.
SEA20 = (
    ('CY01', 35.07, 32.42), ('CY02', 34.95, 32.24), ('CY03', 34.67, 32.32), ('CY04', 34.62, 32.80), ('CY05', 34.66, 33.09),
    ('CY06', 34.70, 33.34), ('CY07', 34.93, 33.70), ('CY08', 34.92, 34.12), ('CY09', 35.05, 34.09), ('CY10', 34.58, 33.68),
    ('GR01', 37.72, 23.42), ('GR02', 38.28, 24.05), ('GR03', 39.25, 22.97), ('GR04', 40.05, 23.52), ('GR05', 38.05, 24.72),
    ('GR06', 37.07, 25.31), ('GR07', 36.15, 28.17), ('GR08', 35.18, 23.58), ('GR09', 35.48, 25.17), ('GR10', 38.15, 20.27),
)
SEA20_MODELS = {m: {'cycles': (12,), 'hours': 37} for m in ('icon_eu', 'ecmwf_ifs', 'gfs_global')}
SEA20_SOURCE = 'Alkyon protocol wx-agree-v1 (locked 2026-12-26 09:45:14, Asia/Nicosia): 10 sea points Cyprus, 10 Greece.'
SEA20_RULE = 'Πρωτόκολλο wx-agree-v1: έκδοση που λείπει ή είναι άδεια = κενή μέρα σε όλα τα σημεία. Σημείο με πάνω από %g %% κενές μέρες σε ΟΛΗ την περίοδο βγαίνει· ο μήνας μόνος του δεν βγαίνει.'
SEA20_END = dt.date(2026, 12, 20)          # κλειδωμένο τέλος: άλλο end θα έγραφε δεύτερο αρχείο Δεκεμβρίου με τις ίδιες εκδόσεις
SETS = ('airports', 'sea20-land', 'sea20-sea')
POINTS_SOURCE = 'Cyprus: Alkyon vf-collect points. Greece: IEM station catalog GR__ASOS (checked 2026-12-25), except LGPA = new Paros airport (IEM still lists the old site, 1.7 km away).'
FAR_DEG = 0.25                             # κελί πιο μακριά από το σημείο = λάθος σημείο ή αντιμετάθεση. Το vf-collect έχει 0,6·
                                           # εδώ πιο σφιχτό, γιατί Πάρος–Σύρος απέχουν 0,41°. Ζωντανός έλεγχος 25/12: κελιά ως 0,10° μακριά.
CREDIT_FC = 'Weather data by Open-Meteo.com (CC BY 4.0, https://open-meteo.com/). Models: ECMWF IFS, DWD ICON-EU / ICON, NOAA NCEP GFS.'
CREDIT_METAR = ('METAR archive: Iowa Environmental Mesonet, Iowa State University (https://mesonet.agron.iastate.edu/). '
                'Terms: https://mesonet.agron.iastate.edu/disclaimer.php (public domain, attribution appreciated; checked 2026-12-25). '
                'Original reports: national meteorological services / airports.')
METAR_URL = 'https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py'
METAR_PAUSE_S = 4.0                        # Βήμα 0: τα γρήγορα διαδοχικά αιτήματα γυρίζουν κενά
PAUSE_S = 0.25
WAITS = (2, 5, 15, 45, 90)                 # αναμονές πριν από κάθε επανάληψη
MAX_REQ = 7000
MAX_MIN = 200                              # μετά από τόσα λεπτά δεν αρχίζει νέο αίτημα: ό,τι ολοκληρώθηκε φυλάγεται (όριο του job: 240)
MODEL_CHANGES = {'ecmwf_ifs': [{'from_run': '2026-05-12T06:00', 'what': 'IFS Cycle 49r1 -> 50r1',
                                'source': 'https://confluence.ecmwf.int/display/FCST/Implementation+of+IFS+Cycle+50r1', 'checked': '2026-12-25'}]}
VERIFY_N = 20
MISS_PCT = 5.0                             # κριτήριο διακοπής του brief §4
# Ζωντανός έλεγχος 25/12/2026 (δωρεάν διεύθυνση): έκδοση που δεν υπάρχει → 400 «The requested model run is not available. …»·
# λάθος παράμετρος → 400 «Invalid value: …». Μόνο το πρώτο είναι «δεν υπάρχει»· κάθε άλλο 400 είναι δικό μας λάθος και σταματά όλα.
GONE_RX = re.compile(r'model run is not available', re.I)
GONE = 'run-not-available'                 # σταθερή ετικέτα: το κείμενο του παρόχου ΔΕΝ γράφεται και δεν τυπώνεται πουθενά
MAX_BODY = 8 * 1024 * 1024
MONTH_RX = re.compile(r'^(20\d\d)-(0[1-9]|1[0-2])$')


class RetroErr(Exception):
    """Δικό μας σφάλμα: το κείμενό του το γράφουμε εμείς, άρα μπορεί να φανεί δημόσια."""


class Fatal(RetroErr):
    """Σταματά όλη την εκτέλεση (άρνηση πρόσβασης, όριο αιτημάτων)."""


class NoData(Exception):
    """Οριστική απάντηση «η έκδοση δεν υπάρχει» (HTTP 400 ΜΕ τη φράση του παρόχου γι' αυτό). Κουβαλά μόνο τη σταθερή ετικέτα GONE."""


class Retry(Exception):
    """Παροδικό: θα ξαναδοκιμαστεί. Το κείμενό του είναι ΔΙΚΟ μας (κωδικός ή τύπος), ποτέ του τρίτου."""


class ShortMetar(Retry):
    """METAR που δεν καλύπτει τα άκρα του μήνα."""


def use_set(name):
    """Διαλέγει σύνολο σημείων. Για «airports» δεν αλλάζει τίποτα."""
    global SET, PFX, POINTS, POINTS_SOURCE, CELL_SEL, MODELS
    if name not in SETS:
        raise RetroErr('set: ' + ', '.join(SETS))
    if name != 'airports':
        SET, PFX, POINTS, POINTS_SOURCE, CELL_SEL, MODELS = name, name + '/', SEA20, SEA20_SOURCE, name.split('-')[1], SEA20_MODELS


def man_rel(model, st):
    return 'manifest/%s%s/%s.json' % (PFX, model, st)


def null_note(man):
    """sea20: πόσες τιμές ανέμου λείπουν μέσα σε εκδόσεις που ήρθαν (φαίνεται στη σύνοψη, δεν απορρίπτει τίποτα)."""
    if not PFX:
        return ''
    n = sum(x['n'] * len(man['points']) - x['ws_valid'] for x in man['runs'] if x['status'] == 'ok')
    return ' ⚠ %d κενές τιμές ανέμου' % n if n else ''


def log(*a):
    print(*a, flush=True)


# ------------------------------------------------------------------ καθαρή λογική (χωρίς δίκτυο· ελέγχεται στα tests)
def scrub(text, key=None):
    """Σβήνει το κλειδί (και τις κωδικοποιημένες μορφές του) και κάθε «apikey=…» από ένα κείμενο."""
    key = os.environ.get('OM_KEY', '') if key is None else key
    s = str(text)
    if len(key) >= 3:
        for form in sorted({key, urllib.parse.quote(key, safe=''), urllib.parse.quote_plus(key)}, key=len, reverse=True):
            s = s.replace(form, '***')
    return re.sub(r'(?i)apikey=[^&\s"\']*', 'apikey=***', s)


def public_err(e, stage):
    """Τι επιτρέπεται να φανεί δημόσια: στάδιο + τύπος. Κείμενο μόνο αν είναι δικό μας."""
    if isinstance(e, (RetroErr, Retry)):
        return '%s: %s' % (stage, scrub(e))
    return '%s: %s' % (stage, type(e).__name__)


def parse_months(text):
    out = []
    for m in [x.strip() for x in str(text or '').split(',') if x.strip()]:
        if not MONTH_RX.match(m):
            raise RetroErr('months: μόνο ΕΕΕΕ-ΜΜ χωρισμένα με κόμμα')
        if m not in out:
            out.append(m)
    if not out or len(out) > 12:
        raise RetroErr('months: 1 ως 12 μήνες')
    return out


def month_days(month, end):
    """Οι μέρες του μήνα μέσα στο [START, end]."""
    y, m = int(month[:4]), int(month[5:7])
    d, out = dt.date(y, m, 1), []
    while d.month == m:
        if START <= d <= end:
            out.append(d)
        d += dt.timedelta(days=1)
    return out


def stem(month, end):
    """Όνομα αρχείου του μήνα. Μήνας που ΔΕΝ είναι ολόκληρος ως το end παίρνει «.toΗΗ», ώστε αργότερα ο πλήρης μήνας
    να γραφτεί σε ΑΛΛΟ αρχείο και να μη χρειαστεί ποτέ να ξαναγραφτεί το πρώτο. (Ο Απρίλιος αρχίζει πάντα 2/4: σταθερό START.)"""
    y, m = int(month[:4]), int(month[5:7])
    last = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1))
    return month if end >= last else '%s.to%02d' % (month, end.day)


def runs_of(model, month, end):
    return [dt.datetime(d.year, d.month, d.day, h, tzinfo=UTC) for d in month_days(month, end) for h in MODELS[model]['cycles']]


def run_iso(r):
    return r.strftime('%Y-%m-%dT%H:%M')


def params(model, run):
    """Οι παράμετροι του αιτήματος ΧΩΡΙΣ το κλειδί (αυτές γράφονται στον κατάλογο)."""
    return [('latitude', ','.join('%.4f' % p[1] for p in POINTS)), ('longitude', ','.join('%.4f' % p[2] for p in POINTS)),
            ('hourly', ','.join(v[1] for v in VARS)), ('wind_speed_unit', 'kn'), ('timezone', 'UTC'), ('cell_selection', CELL_SEL),
            ('models', model), ('run', run_iso(run)), ('forecast_hours', str(MODELS[model]['hours']))]


def fc_url(model, run, key):
    return 'https://%s/v1/forecast?%s' % (HOST, urllib.parse.urlencode(params(model, run) + [('apikey', key)], safe=',:'))


def canon(obj):
    return json.dumps(obj, sort_keys=True, separators=(',', ':'), ensure_ascii=False)


def sha16(obj):
    return hashlib.sha256(canon(obj).encode('utf-8')).hexdigest()[:16]


def parse_fc(body, model, run):
    """Απάντηση → γραμμή {'run','n','pts':{ICAO:{'cell':[lat,lon,elev],'ws':[…],'wd':[…],'wg':[…]}}}.
    Οι τιμές μένουν ΟΠΩΣ ήρθαν (αριθμός ή null). Ό,τι δεν έχει τη σωστή μορφή → Retry (ποτέ μισή γραμμή)."""
    try:
        data = json.loads(body)
    except ValueError:
        raise Retry('η απάντηση δεν είναι JSON')
    if isinstance(data, dict):
        data = [data]
    if not isinstance(data, list) or len(data) != len(POINTS):
        raise Retry('άλλο πλήθος σημείων από όσα ζητήθηκαν')
    pts, n0, want0, blank = {}, None, run_iso(run), 0
    for i_pt, ((code, _lat, _lon), d) in enumerate(zip(POINTS, data)):
        # Το API γράφει location_id = θέση στο αίτημα (λείπει στο πρώτο· ζωντανός έλεγχος 25/12/2026). Όπου υπάρχει, πρέπει να ταιριάζει.
        if (d or {}).get('location_id', i_pt) != i_pt:
            raise Retry('άλλο location_id από τη σειρά που ζητήθηκε')
        h, u = (d or {}).get('hourly'), (d or {}).get('hourly_units') or {}
        t = (h or {}).get('time')
        if not isinstance(t, list) or not t or t[0] != want0:
            raise Retry('η σειρά δεν αρχίζει στην ώρα της έκδοσης')
        for i in range(1, len(t)):
            if t[i] != run_iso(run + dt.timedelta(hours=i)):
                raise Retry('οι ώρες δεν είναι συνεχόμενες')
        if n0 is None:
            n0 = len(t)
            if PFX and n0 != MODELS[model]['hours']:        # sea20: κοντή απάντηση δεν περνά ποτέ ως πλήρης (τα αρχεία δεν ξαναγράφονται)
                raise Retry('άλλο πλήθος ωρών από όσες ζητήθηκαν')
        if len(t) != n0:
            raise Retry('τα σημεία έχουν άλλο πλήθος ωρών')
        lat, lon = d.get('latitude'), d.get('longitude')
        if not all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in (lat, lon)):
            raise Retry('λείπει το κελί')
        if abs(lat - _lat) > FAR_DEG or abs(lon - _lon) > FAR_DEG:
            raise Retry('κελί μακριά από το σημείο που ζητήθηκε (λάθος σειρά σημείων;)')
        el = d.get('elevation')
        if not (el is None or (isinstance(el, (int, float)) and not isinstance(el, bool))):
            raise Retry('υψόμετρο που δεν είναι αριθμός')
        row = {'cell': [lat, lon, el]}
        for short, name, unit in VARS:
            k = name + '_' + model if (name + '_' + model) in h else name
            a = h.get(k)
            if not isinstance(a, list) or len(a) != n0:
                raise Retry('λείπει μεταβλητή ή έχει άλλο μήκος')
            # Έκδοση που υπάρχει αλλά είναι άδεια: ο πάροχος γράφει μονάδα «undefined» και ΟΛΕΣ τις τιμές null (ζωντανό παράδειγμα 25/12/2026:
            # icon_global 13/12 00Z και 14/12 12Z). Περνά ως «χωρίς τιμές» (empty) ΜΟΝΟ αν ισχύει για όλες τις μεταβλητές όλων των σημείων·
            # αλλιώς (ένα σημείο, μία μεταβλητή, έστω μία τιμή) μένει σφάλμα και ξαναδοκιμάζεται.
            blank += u.get(k) == 'undefined' and all(x is None for x in a)
            if u.get(k) != unit and not (u.get(k) == 'undefined' and all(x is None for x in a)):
                raise Retry('άλλη μονάδα από την αναμενόμενη')
            if any(not (x is None or (isinstance(x, (int, float)) and not isinstance(x, bool))) for x in a):
                raise Retry('τιμή που δεν είναι αριθμός ή null')
            row[short] = a
        pts[code] = row
    if blank not in (0, len(POINTS) * len(VARS)):
        raise Retry('μερικώς άδεια απάντηση')
    return {'run': want0, 'n': n0, 'pts': pts}


def line_stats(line):
    """Για τον κατάλογο: ώρες, πόσες τιμές ανέμου υπάρχουν (όλα τα σημεία μαζί), αποτύπωμα."""
    v = {s: sum(1 for p in line['pts'].values() for x in p[s] if x is not None) for s, _n, _u in VARS}
    return {'run': line['run'], 'status': 'ok' if v['ws'] else 'empty', 'n': line['n'], 'ws_valid': v['ws'], 'wd_valid': v['wd'], 'wg_valid': v['wg'], 'sha16': sha16(line)}


def gz_bytes(raw):
    """gzip με σταθερή κεφαλίδα (mtime 0, χωρίς όνομα): ίδια δεδομένα → ίδιο αρχείο → ίδιο αποτύπωμα."""
    buf = io.BytesIO()
    with gzip.GzipFile(filename='', mode='wb', fileobj=buf, mtime=0, compresslevel=9) as g:
        g.write(raw)
    return buf.getvalue()


def cells_of(lines):
    """Ανά σημείο: τα διαφορετικά κελιά που απάντησαν και πόσες εκδόσεις το καθένα (αλλαγή κελιού μέσα στον μήνα φαίνεται)."""
    out = {}
    for ln in lines:
        for code, p in ln['pts'].items():
            k = canon(p['cell'])
            out.setdefault(code, {}).setdefault(k, 0)
            out[code][k] += 1
    return {c: [{'cell': json.loads(k), 'runs': n} for k, n in sorted(v.items())] for c, v in sorted(out.items())}


def build_month(model, month, end, results, sha, now):
    """results: {run_iso: γραμμή | ('nodata', reason)} για ΟΛΕΣ τις αναμενόμενες εκδόσεις → (bytes αρχείου, κατάλογος).
    Αν λείπει έστω μία απάντηση → RetroErr (όλο ή τίποτα). Αν δεν ήρθε ΚΑΜΙΑ έκδοση → RetroErr (πιθανό λάθος αιτήματος)."""
    want = [run_iso(r) for r in runs_of(model, month, end)]
    if not want:
        raise RetroErr('ο μήνας είναι έξω από την περίοδο')
    miss = [r for r in want if r not in results]
    if miss:
        raise RetroErr('%d εκδόσεις χωρίς οριστική απάντηση' % len(miss))
    lines = [results[r] for r in want if isinstance(results[r], dict)]
    nod = [(r, results[r][1]) for r in want if not isinstance(results[r], dict)]
    if not lines:
        raise RetroErr('καμία έκδοση δεν ήρθε (όλες «δεν υπάρχει»)')
    raw = ''.join(canon(ln) + '\n' for ln in lines).encode('utf-8')
    blob = gz_bytes(raw)
    stats = {ln['run']: line_stats(ln) for ln in lines}
    empty = sum(1 for x in stats.values() if x['status'] == 'empty')
    if empty == len(lines):
        raise RetroErr('καμία έκδοση δεν έχει τιμές ανέμου')
    pct = round(100.0 * (len(nod) + empty) / len(want), 2)
    man = {
        'schema': SCHEMA, 'kind': 'fc', 'model': model, 'month': month, 'stem': stem(month, end),
        'days': [month_days(month, end)[0].isoformat(), month_days(month, end)[-1].isoformat()],
        'source': CREDIT_FC, 'endpoint': 'https://%s/v1/forecast' % HOST,
        'params': dict(params(model, runs_of(model, month, end)[0]), run='<έκδοση>'),
        'points': [{'code': c, 'lat': la, 'lon': lo} for c, la, lo in POINTS],
        'vars': {s: {'name': n, 'unit': u} for s, n, u in VARS},
        'expected': len(want), 'ok': len(lines) - empty, 'empty': empty, 'nodata': len(nod), 'missing_pct': pct, 'over_limit': pct > MISS_PCT,
        'rule': (SEA20_RULE if PFX else 'Κριτήριο του brief §4: αν λείπουν πάνω από %g %% των εκδόσεων (nodata + empty), ο μήνας ΒΓΑΙΝΕΙ από τη μελέτη για αυτό το μοντέλο και δεν συμπληρώνεται. Τα ωμά μένουν εδώ όπως ήρθαν.') % MISS_PCT,
        'excluded_for_model': pct > MISS_PCT and not PFX,
        'points_source': POINTS_SOURCE,
        'model_changes': MODEL_CHANGES.get(model, []), 'model_changes_note': 'μόνο όσες αλλαγές ελέγχθηκαν στην πηγή· κενό ΔΕΝ σημαίνει ότι το μοντέλο δεν άλλαξε',
        'cells': cells_of(lines),
        'coverage': {c: {s: sum(1 for ln in lines for x in ln['pts'][c][s] if x is not None) for s, _n, _u in VARS} for c, _la, _lo in POINTS},
        'coverage_note': 'πλήθος τιμών που δεν είναι null, ανά αεροδρόμιο και μεταβλητή, σε όλες τις εκδόσεις του μήνα' if not PFX else 'πλήθος τιμών που δεν είναι null, ανά σημείο και μεταβλητή, σε όλες τις εκδόσεις του μήνα',
        'runs': [stats[r] if isinstance(results[r], dict) else {'run': r, 'status': 'nodata', 'reason': results[r][1]} for r in want],
        'file': 'fc/%s%s/%s.jsonl.gz' % (PFX, model, stem(month, end)), 'bytes': len(blob), 'sha256': hashlib.sha256(blob).hexdigest(),
        'sha256_jsonl': hashlib.sha256(raw).hexdigest(),
        **({'set': SET} if PFX else {}),
        'tool_commit': sha, 'workflow_run': os.environ.get('GITHUB_RUN_ID', ''), 'written_utc': now.strftime('%Y-%m-%dT%H:%M:%SZ'),
    }
    return blob, man


def read_month(blob):
    return [json.loads(x) for x in gzip.decompress(blob).decode('utf-8').splitlines() if x]


def pick_even(items, n):
    """n στοιχεία ομοιόμορφα απλωμένα (ντετερμινιστικά), χωρίς διπλά."""
    if len(items) <= n:
        return list(items)
    return [items[int(i * (len(items) - 1) / (n - 1))] for i in range(n)]


def km(lat1, lon1, lat2, lon2):
    a, b = math.radians(lat1), math.radians(lat2)
    h = math.sin((b - a) / 2) ** 2 + math.cos(a) * math.cos(b) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 6371.0 * 2 * math.asin(math.sqrt(h))


def metar_params(icao, month, end):
    days = month_days(month, end)
    a, b = days[0], days[-1] + dt.timedelta(days=1)
    return [('station', icao), ('data', 'sknt'), ('data', 'drct'), ('data', 'gust'), ('data', 'metar'),
            ('sts', a.strftime('%Y-%m-%dT00:00:00Z')), ('ets', b.strftime('%Y-%m-%dT00:00:00Z')), ('tz', 'UTC'), ('format', 'onlycomma'),
            ('latlon', 'yes'), ('elev', 'yes'), ('missing', 'M'), ('trace', 'T'), ('direct', 'no'), ('report_type', '3'), ('report_type', '4')]


def metar_days(text, month, end):
    """Μέρες (UTC) του μήνα χωρίς καμία γραμμή METAR: τα κενά μέσα στον μήνα φαίνονται στον κατάλογο."""
    got = {r.split(',')[1][:10] for r in text.splitlines()[1:] if r.count(',') > 1}
    return [d.isoformat() for d in month_days(month, end) if d.isoformat() not in got]


def parse_metar(text, icao, month, end, edges=True):
    """CSV του αρχείου → (πλήθος γραμμών, lat, lon). Κενό ή άλλη μορφή → Retry."""
    rows = [x for x in text.splitlines() if x.strip()]
    if len(rows) < 2 or not rows[0].startswith('station,valid'):
        raise Retry('κενή απάντηση METAR')
    head = rows[0].split(',')
    if 'lat' not in head or 'lon' not in head or 'sknt' not in head:
        raise Retry('άλλες στήλες METAR')
    for r in rows[1:]:
        if r.count(',') < 6 or r.split(',', 1)[0] != icao:
            raise Retry('χαλασμένη γραμμή METAR ή άλλου σταθμού')
    c = rows[1].split(',')
    days = month_days(month, end)
    first, last = rows[1].split(',')[1][:10], rows[-1].split(',')[1][:10]
    try:
        f, l = dt.date.fromisoformat(first), dt.date.fromisoformat(last)
    except ValueError:
        raise Retry('METAR χωρίς ώρα')
    # Πληρότητα: η πρώτη και η τελευταία μέτρηση ως 2 μέρες από τα άκρα του μήνα· αλλιώς η απάντηση θεωρείται κομμένη.
    if f < days[0] - dt.timedelta(days=1) or l > days[-1] + dt.timedelta(days=1):
        raise Retry('METAR έξω από τον μήνα')
    if edges and ((f - days[0]).days > 2 or (days[-1] - l).days > 2):
        raise ShortMetar('METAR που δεν καλύπτει τον μήνα')
    try:
        return len(rows) - 1, float(c[head.index('lat')]), float(c[head.index('lon')]), rows[1].split(',')[1], rows[-1].split(',')[1]
    except ValueError:
        raise Retry('METAR χωρίς συντεταγμένες')


# ------------------------------------------------------------------ δίκτυο
class Net:
    def __init__(self, key, sleep=time.sleep, opener=None, clock=time.monotonic):
        self.key, self.sleep, self.n, self.clock, self.t0 = key, sleep, 0, clock, clock()
        self.open = opener or self._open

    @staticmethod
    def _open(url):
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k):
                return None                 # καμία ανακατεύθυνση: η διεύθυνση με το κλειδί δεν πάει ποτέ σε άλλον host
        return urllib.request.build_opener(NoRedirect).open(urllib.request.Request(url, headers={'User-Agent': 'alkyon-wind-retro/1'}), timeout=90)

    def _get(self, url, gone_only=True):
        """→ κείμενο. Σφάλματα: NoData (400 «η έκδοση δεν υπάρχει»), Fatal (401/403 ή άλλο 400 του Open-Meteo: σταματά όλη η
        εκτέλεση), Retry (όλα τα άλλα). Από τρίτο φαίνεται μόνο κωδικός ή τύπος· το κείμενο του 400 διαβάζεται, δεν γράφεται πουθενά."""
        if self.clock() - self.t0 > MAX_MIN * 60:
            raise Fatal('τέλειωσε ο χρόνος της εκτέλεσης (%d λεπτά)' % MAX_MIN)
        self.n += 1
        if self.n > MAX_REQ:
            raise Fatal('πέρασα το όριο των %d αιτημάτων' % MAX_REQ)
        try:
            with self.open(url) as r:
                raw = r.read(MAX_BODY + 1)
                if len(raw) > MAX_BODY:
                    raise Retry('υπερβολικά μεγάλη απάντηση')
                return raw.decode('utf-8')
        except urllib.error.HTTPError as e:
            code = e.code
            if code == 400:
                try:
                    reason = str(json.loads(e.read().decode('utf-8', 'replace')).get('reason', ''))
                except Exception:
                    reason = ''
                if GONE_RX.search(reason):
                    raise NoData(GONE) from None
                if gone_only:
                    raise Fatal('ο πάροχος απέρριψε το αίτημα (HTTP 400, όχι «η έκδοση δεν υπάρχει»)') from None
                raise Retry('HTTP 400') from None
            if code in (401, 403):
                raise Fatal('ο πάροχος αρνήθηκε την πρόσβαση (HTTP %d)' % code) from None
            raise Retry('HTTP %d' % code) from None
        except (RetroErr, NoData, Retry):
            raise
        except Exception as e:
            raise Retry(type(e).__name__) from None

    def tries(self, fn):
        last = None
        for w in (0,) + WAITS:
            if w:
                self.sleep(w)
            try:
                return fn()
            except Retry as e:
                last = e
        raise last

    def fc(self, model, run):
        return self.tries(lambda: parse_fc(self._get(fc_url(model, run, self.key)), model, run))

    def metar(self, icao, month, end):
        # Απάντηση που δεν φτάνει ως τα άκρα του μήνα: ή κομμένη, ή ο σταθμός πράγματι δεν έδινε μετρήσεις (π.χ. Κάρπαθος).
        # Αν έρθει δύο φορές ΑΚΡΙΒΩΣ ίδια, φυλάγεται με σημαία edges_ok=false· αλλιώς ξαναδοκιμάζεται.
        seen = set()

        def one():
            text = self._get(METAR_URL + '?' + urllib.parse.urlencode(metar_params(icao, month, end)), gone_only=False)
            try:
                return text, parse_metar(text, icao, month, end) + (True,)
            except ShortMetar:
                if text in seen:
                    return text, parse_metar(text, icao, month, end, edges=False) + (False,)
                seen.add(text)
                raise
        return self.tries(one)


def fetch_month(net, model, month, end):
    res = {}
    for r in runs_of(model, month, end):
        try:
            res[run_iso(r)] = net.fc(model, r)
        except NoData as e:
            res[run_iso(r)] = ('nodata', str(e))
        net.sleep(PAUSE_S)
    # Κάθε «δεν υπάρχει» ΚΑΙ κάθε «χωρίς τιμές» ξαναρωτιέται ΜΙΑ φορά στο τέλος του μήνα: μόνο αν το ξαναπεί γράφεται ως κενό.
    for r in runs_of(model, month, end):
        if not isinstance(res[run_iso(r)], dict) or line_stats(res[run_iso(r)])['status'] == 'empty':
            try:
                res[run_iso(r)] = net.fc(model, r)
            except NoData as e:
                res[run_iso(r)] = ('nodata', str(e))
            net.sleep(PAUSE_S)
    return res


def open_diffs(data):
    """Αρχεία verify/*.diff* στο κλαδί = δεύτερο κατέβασμα που διέφερε και δεν έχει λυθεί (ΣΤΟΠ του brief §4)."""
    d = os.path.join(data, 'verify') if data else ''
    return sorted(f for f in os.listdir(d) if '.diff.' in f) if d and os.path.isdir(d) else []


def put(root, rel, data):
    p = os.path.join(root, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f:
        f.write(data if isinstance(data, bytes) else (json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + '\n').encode('utf-8'))


def have(data, rel):
    return bool(data) and os.path.isfile(os.path.join(data, rel))


def stored_ok(data, rel):
    """Υπάρχει ο κατάλογος; Τότε το αρχείο του ΠΡΕΠΕΙ να υπάρχει με το ίδιο αποτύπωμα· αλλιώς Fatal (κατεστραμμένο κλαδί: ΣΤΟΠ)."""
    if not have(data, rel):
        return False
    try:
        with open(os.path.join(data, rel), encoding='utf-8') as f:
            man = json.load(f)
        with open(os.path.join(data, man['file']), 'rb') as f:
            good = hashlib.sha256(f.read()).hexdigest() == man['sha256']
    except (OSError, ValueError, KeyError, TypeError):
        good = False
    if not good:
        raise Fatal('ΣΤΟΠ: ο κατάλογος %s υπάρχει αλλά το αρχείο του λείπει ή δεν ταιριάζει' % rel)
    return True


README = """# vf-retro-data · παλιές προγνώσεις ανέμου και METAR (Alkyon, μελέτη verification-retro-v1)

Ωμά δεδομένα, όπως ήρθαν. Τα γράφει ΜΟΝΟ το workflow «Wind retro sync» (tools/wind_retro.py). Κανένα αρχείο δεν ξαναγράφεται.

- `fc/<μοντέλο>/<μήνας>.jsonl.gz`: μία γραμμή ανά έκδοση μοντέλου. `ws` άνεμος, `wg` ριπές (kn), `wd` διεύθυνση (°), ανά ώρα από την ώρα της έκδοσης (UTC).
- `fc/sea20-land/…`, `fc/sea20-sea/…`: 20 σημεία θάλασσας (μελέτη wx-agree-v1), μόνο έκδοση 12:00 UTC, 37 ώρες· με το κελί της εφαρμογής και με κελί θάλασσας.
- `manifest/…`: τι περιμέναμε, τι ήρθε, κελιά, παράμετροι, αποτυπώματα.
- `metar/<ICAO>/<μήνας>.csv.gz`: μετρήσεις αεροδρομίων (μόνο αν εγκριθεί· αλλιώς μόνο κατάλογος στο `manifest/metar-catalog/`, με πλήθος γραμμών και αποτύπωμα).
- `verify/…`: δεύτερο κατέβασμα δείγματος και σύγκριση με το πρώτο.

Για όποιον τα χρησιμοποιήσει:
- Η ώρα που ΚΑΤΕΒΗΚΕ μια έκδοση (Δεκέμβριος 2026) δεν λέει πότε έγινε διαθέσιμη τότε. Το αρχείο δεν δίνει ώρα διαθεσιμότητας· τη θέτει το πρωτόκολλο της μελέτης.
- Το ECMWF IFS άλλαξε από Cycle 49r1 σε 50r1 στην έκδοση 12/5/2026 06 UTC (ανακοίνωση ECMWF). Για τα άλλα μοντέλα οι αλλαγές δεν έχουν ελεγχθεί.
- Πέρα από το ωριαίο εύρος κάθε μοντέλου οι ωριαίες τιμές είναι παρεμβολή του παρόχου και δεν σημαίνονται.
- Μισός μήνας έχει όνομα «.toΗΗ»· αν αργότερα γραφτεί και ο πλήρης, οι ίδιες εκδόσεις υπάρχουν δύο φορές: κρατιέται μία ανά έκδοση.
- Αρχείο `verify/*.diff*` σταματά κάθε νέα εγγραφή. Λύνεται μόνο με το χέρι, με γραπτή απόφαση (νέο αρχείο `verify/*.resolved.md`
  και μετονομασία του diff σε όνομα ΧΩΡΙΣ «.diff.», με κανονικό commit)· τίποτα δεν σβήνεται.

Πηγές:
- %s
- %s
""" % (CREDIT_FC, CREDIT_METAR)


def main(argv=None, net=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--mode', choices=('probe', 'write', 'verify'), required=True)
    ap.add_argument('--months', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--data', default='')
    ap.add_argument('--end', default=END_DEFAULT.isoformat())
    ap.add_argument('--set', choices=SETS, default='airports')
    ap.add_argument('--metar', choices=('catalog', 'data'), default='catalog')
    a = ap.parse_args(argv)
    use_set(a.set)
    key = os.environ.get('OM_KEY', '')
    now = dt.datetime.now(UTC)
    os.makedirs(a.out, exist_ok=True)
    S, code = ['## Wind retro · %s%s · %s' % (a.mode, ' · ' + SET if PFX else '', now.strftime('%Y-%m-%d %H:%M UTC'))], 0
    net = net or Net(key)
    try:
        if len(key) < 8:
            raise RetroErr('λείπει το OM_KEY')
        months = parse_months(a.months)
        try:
            end = dt.date.fromisoformat(a.end)
        except ValueError:
            raise RetroErr('end: ΕΕΕΕ-ΜΜ-ΗΗ')
        if end < START or end >= now.date():
            raise RetroErr('end: από %s ως χθες' % START.isoformat())
        if (end == SEA20_END) != bool(PFX):
            raise RetroErr('end και set δεν ταιριάζουν: τα sea20-* τρέχουν μόνο με end %s, και τα airports ποτέ με αυτό' % SEA20_END.isoformat())
        if any(not month_days(m, end) for m in months):
            raise RetroErr('μήνας έξω από την περίοδο %s – %s' % (START.isoformat(), end.isoformat()))
        sha = os.environ.get('GITHUB_SHA', '')[:12]
        if a.mode == 'probe':
            day = month_days(months[0], end)
            if not day:
                raise RetroErr('ο μήνας είναι έξω από την περίοδο')
            S += ['', 'Μία μέρα (%s), όλες οι εκδόσεις. Δεν γράφεται τίποτα.' % day[0].isoformat(), '', '| Μοντέλο | Έκδοση | Ώρες | Τιμές ανέμου | Κελιά (lat, lon, υψόμετρο) |', '|---|---|---|---|---|']
            for model in MODELS:
                for h in MODELS[model]['cycles']:
                    r = dt.datetime(day[0].year, day[0].month, day[0].day, h, tzinfo=UTC)
                    try:
                        ln = net.fc(model, r)
                        st = line_stats(ln)
                        cells = '; '.join('%s %s' % (c, p['cell']) for c, p in ln['pts'].items()) if h == MODELS[model]['cycles'][0] else '〃'
                        S.append('| %s | %02dZ | %d | %d | %s |' % (model, h, st['n'], st['ws_valid'], cells))
                    except NoData as e:
                        S.append('| %s | %02dZ | δεν υπάρχει | | |' % (model, h))
                    except Retry as e:
                        S.append('| %s | %02dZ | δεν ήρθε | | %s |' % (model, h, public_err(e, 'λήψη')))
                    net.sleep(PAUSE_S)
        elif a.mode == 'write':
            if open_diffs(a.data):
                raise RetroErr('ΣΤΟΠ: υπάρχει δεύτερο κατέβασμα που διέφερε (%s). Δεν γράφεται τίποτα νέο ώσπου να εξεταστεί.' % ', '.join(open_diffs(a.data))[:200])
            put(a.out, 'README.md', README.encode('utf-8'))
            S += ['', '| Τι | Μήνας | Αποτέλεσμα |', '|---|---|---|']
            done = fail = wrote = 0
            stop = None
            for month in months:
                for model in MODELS:
                    stored_ok(a.data, man_rel(model, stem(month, end)))    # κατεστραμμένο κλαδί → σταματά πριν από κάθε λήψη
            for month in months:
                st = stem(month, end)
                for model in MODELS:
                    if stop:
                        break
                    rel = man_rel(model, st)
                    if stored_ok(a.data, rel):
                        S.append('| %s | %s | υπάρχει ήδη (αποτύπωμα ίδιο), παραλείπεται |' % (model, st)); continue
                    try:
                        blob, man = build_month(model, month, end, fetch_month(net, model, month, end), sha, dt.datetime.now(UTC))
                        put(a.out, man['file'], blob); put(a.out, rel, man); done += 1; wrote += 1
                        S.append('| %s | %s | %d από %d εκδόσεις, «δεν υπάρχει» %d, χωρίς τιμές %d (λείπει %.1f %%)%s, %d KB |' % (model, st, man['ok'], man['expected'], man['nodata'], man['empty'], man['missing_pct'], null_note(man) + ((' ⚠ ΠΑΝΩ ΑΠΟ 5 %' + ('' if PFX else ': ο μήνας βγαίνει για το μοντέλο')) if man['over_limit'] else ''), man['bytes'] // 1024))
                    except Retry as e:
                        fail += 1; S.append('| %s | %s | ΔΕΝ γράφτηκε (%s) |' % (model, st, public_err(e, 'λήψη')))
                    except Fatal as e:
                        stop = e; S.append('| %s | %s | ΔΕΝ γράφτηκε· η εκτέλεση σταμάτησε εδώ (%s) |' % (model, st, public_err(e, 'λήψη')))
                    except RetroErr as e:
                        fail += 1; S.append('| %s | %s | ΔΕΝ γράφτηκε (%s) |' % (model, st, public_err(e, 'έλεγχος')))
                for icao, la, lo in (() if PFX else POINTS):       # METAR μόνο για αεροδρόμια
                    if stop:
                        break
                    rel = 'manifest/metar/%s/%s.json' % (icao, st)
                    try:
                        skip = stored_ok(a.data, rel)
                    except Fatal as e:
                        stop = e; S.append('| METAR %s | %s | %s |' % (icao, st, public_err(e, 'έλεγχος'))); break
                    if skip or (a.metar == 'catalog' and have(a.data, 'manifest/metar-catalog/%s/%s.json' % (icao, st))):
                        continue
                    try:
                        text, (n, mla, mlo, v0, v1, eok) = net.metar(icao, month, end)
                        blob, nodays = gz_bytes(text.encode('utf-8')), metar_days(text, month, end)
                        if a.metar == 'data':
                            put(a.out, 'metar/%s/%s.csv.gz' % (icao, st), blob)
                        else:
                            rel = 'manifest/metar-catalog/%s/%s.json' % (icao, st)
                        put(a.out, rel, {'schema': SCHEMA, 'kind': 'metar' if a.metar == 'data' else 'metar-catalog', 'stored': a.metar == 'data', 'icao': icao, 'month': month, 'stem': st, 'source': CREDIT_METAR, 'endpoint': METAR_URL,
                                         'params': metar_params(icao, month, end), 'rows': n, 'first_valid': v0, 'last_valid': v1, 'edges_ok': eok, 'days_without_obs': nodays, 'archive_latlon': [mla, mlo], 'our_latlon': [la, lo], 'km_apart': round(km(la, lo, mla, mlo), 2),
                                         'file': 'metar/%s/%s.csv.gz' % (icao, st), 'bytes': len(blob), 'sha256': hashlib.sha256(blob).hexdigest(), 'tool_commit': sha,
                                         'written_utc': dt.datetime.now(UTC).strftime('%Y-%m-%dT%H:%M:%SZ')})
                        wrote += 1; S.append('| METAR %s | %s | %d γραμμές, %.1f km από το σημείο μας, μέρες χωρίς μέτρηση %d%s |' % (icao, st, n, km(la, lo, mla, mlo), len(nodays), '' if eok else ' ⚠ λείπει άκρο του μήνα'))
                    except (Retry, NoData, Fatal) as e:
                        fail += 1; S.append('| METAR %s | %s | ΔΕΝ γράφτηκε (%s) |' % (icao, st, public_err(e, 'λήψη')))
                    net.sleep(METAR_PAUSE_S)
            put(a.out, 'state.json', {'schema': SCHEMA, 'last_run_utc': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'months': months, 'end': end.isoformat(), **({'set': SET} if PFX else {}), 'written': done, 'failed': fail, 'requests': net.n, 'tool_commit': sha})
            S += ['', 'Γράφτηκαν %d μήνες μοντέλων· δεν γράφτηκαν %d κομμάτια (η επόμενη εκτέλεση τα ξαναπιάνει).' % (done, fail)]
            if stop or fail:                # μερική εκτέλεση: όσα ολοκληρώθηκαν φυλάγονται, αλλά το workflow βγαίνει ΚΟΚΚΙΝΟ στο τέλος
                put(a.out, 'partial', b'1')
                S += ['', '**ΜΕΡΙΚΗ ΕΚΤΕΛΕΣΗ: κάτι δεν γράφτηκε.** Τρέξε ξανά τους ίδιους μήνες· παραλείπεται ό,τι υπάρχει.']
            if stop and not wrote:
                raise stop
            if fail and not wrote:
                raise RetroErr('δεν γράφτηκε τίποτα')
        else:
            rep, diff_lines = {'schema': SCHEMA, 'kind': 'verify', **({'set': SET} if PFX else {}), 'utc': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'months': months, 'models': {}}, []
            S += ['', '| Μοντέλο | Ελέγχθηκαν | Ίδιες | Διαφέρουν | Δεν απάντησε τώρα (παροδικό) |', '|---|---|---|---|---|']
            stop = None
            gap = ['%s %s' % (model, m) for model in MODELS for m in months if PFX and not have(a.data, man_rel(model, stem(m, end)))]
            if gap:                         # sea20: μήνας που δεν έχει γραφτεί δεν περνά σιωπηλά ως ελεγμένος
                raise RetroErr('verify: δεν υπάρχουν ακόμη %s' % ', '.join(gap)[:200])
            for model in MODELS:
                stored = []
                if stop:
                    break
                for month in months:
                    p = os.path.join(a.data, man_rel(model, stem(month, end)))
                    if os.path.isfile(p):
                        with open(p, encoding='utf-8') as f:
                            stored += json.load(f)['runs']
                same, diff, gone = [], [], []
                odd = [x for x in stored if x['status'] != 'ok']       # όλα τα «δεν υπάρχει» και «χωρίς τιμές» ξαναελέγχονται
                for x in pick_even([x for x in stored if x['status'] == 'ok'], VERIFY_N) + odd:
                    r = dt.datetime.strptime(x['run'], '%Y-%m-%dT%H:%M').replace(tzinfo=UTC)
                    try:
                        ln = net.fc(model, r)
                        if sha16(ln) == x.get('sha16'):
                            same.append(x['run'])
                        else:
                            diff.append({'run': x['run'], 'was': x.get('sha16') or x['status'], 'now': sha16(ln)}); diff_lines.append(dict(ln, model=model))
                    except NoData:
                        if x['status'] == 'nodata':
                            same.append(x['run'])
                        else:
                            diff.append({'run': x['run'], 'was': x.get('sha16'), 'now': 'nodata'}); diff_lines.append({'run': x['run'], 'model': model, 'now': 'nodata'})
                    except Retry:
                        gone.append(x['run'])
                    except Fatal as e:          # ό,τι διαφορά βρέθηκε ως εδώ ΓΡΑΦΕΤΑΙ (αλλιώς το ΣΤΟΠ δεν θα ίσχυε)
                        stop = e; S.append('| %s | η εκτέλεση σταμάτησε εδώ (%s) | | | |' % (model, public_err(e, 'λήψη'))); break
                    net.sleep(PAUSE_S)
                rep['models'][model] = {'checked': len(same) + len(diff) + len(gone), 'same': len(same), 'diff': diff, 'gone': gone}
                S.append('| %s | %d | %d | %d | %d |' % (model, len(same) + len(diff) + len(gone), len(same), len(diff), len(gone)))
            rep['complete'] = not stop and not any(v['gone'] for v in rep['models'].values())
            if stop and not any(v['checked'] for v in rep['models'].values()):
                raise stop
            if not any(v['checked'] for v in rep['models'].values()):
                raise RetroErr('δεν βρέθηκε τίποτα αποθηκευμένο για αυτούς τους μήνες')
            tag = now.strftime('%Y%m%dT%H%M')
            put(a.out, 'verify/%s.json' % tag, rep)
            if diff_lines or not rep['complete']:
                put(a.out, 'partial', b'1')
            if not rep['complete']:
                S += ['', '**ΜΕΡΙΚΟΣ επανέλεγχος:** δεν απάντησαν όλες οι εκδόσεις. Δεν μετρά ως καθαρός· τρέξε τον ξανά.']
            if diff_lines:
                put(a.out, 'verify/%s.diff.jsonl.gz' % tag, gz_bytes(''.join(canon(x) + '\n' for x in diff_lines).encode('utf-8')))
                S += ['', '**ΣΤΟΠ: το δεύτερο κατέβασμα διαφέρει από το πρώτο.** Οι νέες τιμές κρατήθηκαν χωριστά· το πρώτο αρχείο δεν άλλαξε.']
    except RetroErr as e:
        code = 1; S += ['', '**Σταμάτησε:** ' + public_err(e, 'έλεγχος')]
    except Exception as e:
        code = 1; S += ['', '**Σταμάτησε:** ' + public_err(e, 'σφάλμα')]
    S += ['', 'Αιτήματα: %d.' % net.n]
    text = scrub('\n'.join(S) + '\n', key)
    with open(os.path.join(a.out, 'summary.md'), 'w', encoding='utf-8') as f:
        f.write(text)
    log(text)
    return code


if __name__ == '__main__':
    sys.exit(main())
