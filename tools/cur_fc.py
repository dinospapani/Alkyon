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

Έλεγχος ChatGPT 22/12 (1ος γύρος, «όχι ακόμη») → v2: κοινό κελί στη σύγκριση SMOC· άδεια απάντηση ≠ επιτυχία (κατάσταση ανά ενότητα)·
αποτύπωμα με ώρα + δύο συνιστώσες και «ανεπαρκή δεδομένα» όταν δεν υπάρχουν δύο συγκρίσιμες αναγνώσεις· όλη η σύνοψη περνά από scrub·
πραγματικά HF radar της Μεσογείου, μεταβλητές ενός αρχείου drifter, χρονικά όρια, μέγεθος στη ΣΧΕΔΙΑΖΟΜΕΝΗ μορφή αποθήκευσης.

Χρήση: python3 tools/cur_fc.py --out OUT [--watch-min 0] [--every-min 15] [--skip om,med,smoc,insitu]
"""
import sys, os, re, csv, io, json, math, time, hashlib, inspect, argparse, logging, urllib.parse, urllib.request, datetime as dt

UTC = dt.timezone.utc
BOX = (31.0, 33.5, 35.5, 36.5)             # W, S, E, N — ίδιο κουτί με το πλέγμα κύματος
LEVANT = (28.0, 30.0, 36.5, 37.0)          # W, S, E, N — πού ψάχνουμε μετρήσεις
MEDSEA = (-6.0, 30.0, 36.5, 46.0)          # W, S, E, N — όλη η Μεσόγειος, για τα HF radar
SKIPS = ('om', 'med', 'smoc', 'insitu')
FP_NEED = 24                               # ένα αποτύπωμα μετρά μόνο με ΟΛΕΣ τις 24 ώρες της μέρας (αλλιώς αλλαγή κάλυψης θα φαινόταν ως αλλαγή τιμών)
WATCH_MAX = 300                            # λεπτά· το job έχει όριο 350
TARGET_DEPTH = 15.0                        # βάθος του drogue των drifters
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


def scrub_obj(o, env=None):
    """Το ίδιο σε ολόκληρη δομή (κλειδιά και τιμές), ΠΡΙΝ γίνει JSON: έτσι δεν ξεφεύγει τίποτα λόγω escaping."""
    if isinstance(o, str):
        return scrub(o, env)
    if isinstance(o, dict):
        return {scrub(k, env) if isinstance(k, str) else k: scrub_obj(v, env) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [scrub_obj(v, env) for v in o]
    return o


def public_err(e, stage):
    """Τι επιτρέπεται να φανεί δημόσια: στάδιο + τύπος (+ αριθμός HTTP). Κείμενο μόνο αν είναι δικό μας (CurErr)."""
    if isinstance(e, CurErr):
        return '%s: %s' % (stage, scrub(e))
    code = getattr(e, 'code', None)
    if isinstance(code, int) and 100 <= code <= 599:
        return '%s: %s %d' % (stage, type(e).__name__, code)
    return '%s: %s' % (stage, type(e).__name__)


def parse_skip(s):
    """'med, smoc' → {'med','smoc'}. Άγνωστη λέξη σταματά (ένα «mes» δεν πρέπει να περάσει σιωπηλά)."""
    out = {x.strip() for x in str(s or '').split(',') if x.strip()}
    bad = sorted(out - set(SKIPS))
    if bad:
        raise CurErr('άγνωστο skip: %s (επιτρέπονται: %s)' % (', '.join(bad), ', '.join(SKIPS)))
    return out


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
    """ΓΕΩΜΕΤΡΙΚΗ εκτίμηση κελιών του κουτιού (πριν βγει η στεριά): (γραμμές, στήλες, σύνολο). Οι πραγματικές διαστάσεις υπερισχύουν."""
    nlat, nlon = int(round((box[3] - box[1]) / res)), int(round((box[2] - box[0]) / res))
    return nlat, nlon, nlat * nlon


def raw_mb(cells, hours, levels, comps=2, bytes_per=2):
    """Ασυμπίεστο μέγεθος σε MB (10^6) ενός δελτίου: κελιά × ώρες × επίπεδα × συνιστώσες × bytes."""
    return cells * hours * levels * comps * bytes_per / 1e6


def _ok(v):
    return v is not None and v == v


def horizon(times, values, now=None, dirs=None):
    """Τι δίνει στην πράξη μια σειρά: πλήθος, ώρες με ταχύτητα, ώρες με ΠΛΗΡΕΣ διάνυσμα, πρώτη / τελευταία, κενά, ώρες μπροστά."""
    idx = [i for i, v in enumerate(values) if _ok(v)]
    r = {'n': len(times), 'valid': len(idx), 'vec': None, 'first': None, 'last': None, 'gaps': 0, 'ahead_h': None}
    if dirs is not None:
        r['vec'] = sum(1 for v, d in zip(values, dirs) if _ok(v) and _ok(d))
    if idx:
        r['first'], r['last'] = times[idx[0]], times[idx[-1]]
        r['gaps'] = (idx[-1] - idx[0] + 1) - len(idx)
        if now is not None:
            r['ahead_h'] = round(lead_h(parse_t(times[idx[-1]]), now), 1)
    return r


def fingerprint(values):
    """Αποτύπωμα μιας σειράς τιμών (στρογγυλεμένες στο 0,001): ίδιες τιμές → ίδιο αποτύπωμα."""
    s = ','.join('' if not _ok(v) else '%.3f' % v for v in values)
    return hashlib.sha1(s.encode()).hexdigest()[:12]


def fp_vec(times, a, b, day, need=FP_NEED, tag=''):
    """Αποτύπωμα δελτίου για ΜΙΑ μέρα UTC από (ώρα, πρώτη συνιστώσα, δεύτερη συνιστώσα) → 'τιμές@κελί'.
    Λιγότερες από `need` πλήρεις ΜΟΝΑΔΙΚΕΣ ώρες → None: η ανάγνωση ΔΕΝ μετρά (ποτέ αποτύπωμα άδειας ή μισής μέρας).
    Το κελί (tag) μπαίνει ΧΩΡΙΣΤΑ μετά το '@': αλλαγή κελιού δεν πρέπει να διαβαστεί ως αλλαγή τιμών."""
    d, rows = day.isoformat(), {}
    for t, x, y in zip(times, a, b):
        if str(t)[:10] == d and _ok(x) and _ok(y):
            rows[str(t)[:13]] = '%s|%.3f|%.3f' % (str(t)[:13], x, y)
    if len(rows) < need:
        return None
    h = lambda z: hashlib.sha1(z.encode()).hexdigest()   # noqa: E731
    return h('\n'.join(rows[k] for k in sorted(rows)))[:12] + '@' + h(str(tag))[:6]


def changes(ticks, key):
    """Από [(ώρα, {πηγή: αποτύπωμα})] → [{'last_old', 'first_new', 'kind'}]: κάτι άλλαξε ΑΝΑΜΕΣΑ στις δύο ώρες.
    kind 'values' = ίδιο κελί, άλλες τιμές. kind 'cell' = άλλαξε το κελί: οι δύο αναγνώσεις ΔΕΝ συγκρίνονται.
    Σύγκριση μόνο με την προηγούμενη ΕΠΙΤΥΧΗ ανάγνωση της ίδιας πηγής."""
    out, prev, prev_t = [], None, None
    for t, fp in ticks:
        cur = fp.get(key)
        if cur is None:
            continue
        if prev is not None and cur != prev:
            same_cell = str(cur).partition('@')[2] == str(prev).partition('@')[2]
            out.append({'last_old': prev_t, 'first_new': t, 'kind': 'values' if same_cell else 'cell'})
        prev, prev_t = cur, t
    return out


def watch_state(ticks, key):
    """'INSUFFICIENT_DATA' αν δεν υπάρχουν δύο επιτυχείς αναγνώσεις της πηγής· 'CHANGED' μόνο για αλλαγή ΤΙΜΩΝ στο ίδιο κελί·
    'CELL_CHANGED' αν το μόνο που άλλαξε είναι το κελί· αλλιώς 'NO_CHANGE'."""
    if sum(1 for _, fp in ticks if fp.get(key) is not None) < 2:
        return 'INSUFFICIENT_DATA'
    kinds = {c['kind'] for c in changes(ticks, key)}
    return 'CHANGED' if 'values' in kinds else ('CELL_CHANGED' if kinds else 'NO_CHANGE')


def vec_rms(a, b):
    """RMS διανυσματικής διαφοράς δύο σειρών (u, v)· αγνοεί ώρες όπου λείπει κάτι. → (τιμή, πόσα ζεύγη)."""
    d = [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 for p, q in zip(a, b) if p is not None and q is not None]
    return (None, 0) if not d else (math.sqrt(sum(d) / len(d)), len(d))


def km(a, b):
    """Απόσταση δύο σημείων [lat, lon] σε km."""
    if None in (a[0], a[1], b[0], b[1]):
        return None
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    x = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return round(2 * 6371.0 * math.asin(math.sqrt(x)), 1)


def nearest_cell(lats, lons, valid, lat0, lon0):
    """Το κοντινότερο ΕΓΚΥΡΟ κελί ενός πλέγματος στο (lat0, lon0). valid[iy][ix] = το κελί έχει τιμή σε ΟΛΕΣ τις μεταβλητές.
    → (iy, ix, απόσταση km) ή None αν δεν υπάρχει έγκυρο κελί."""
    best = None
    for iy, la in enumerate(lats):
        for ix, lo in enumerate(lons):
            if valid[iy][ix]:
                d = km([lat0, lon0], [la, lo])
                if best is None or d < best[2]:
                    best = (iy, ix, d)
    return best


def levels_for(depths, target=TARGET_DEPTH):
    """Δείκτες επιπέδων για το σχεδιαζόμενο αρχείο: το πρώτο, και τα δύο εκατέρωθεν του βάθους-στόχου."""
    if not depths:
        return []
    below = [i for i, d in enumerate(depths) if d <= target]
    above = [i for i, d in enumerate(depths) if d > target]
    out = {0}
    if below:
        out.add(max(below, key=lambda i: depths[i]))
    if above:
        out.add(min(above, key=lambda i: depths[i]))
    return sorted(out)


def in_box(lat_min, lat_max, lon_min, lon_max, box=LEVANT):
    """Τέμνει το ορθογώνιο μιας πλατφόρμας το κουτί;"""
    return lat_max >= box[1] and lat_min <= box[3] and lon_max >= box[0] and lon_min <= box[2]


def index_rows(text):
    """Ευρετήριο In Situ (CSV με γραμμές σχολίων «#» και μία γραμμή τίτλων) → (στήλες ή None, λίστα από dict).
    Στήλες None = ΑΓΝΩΣΤΗ ΜΟΡΦΗ: ο καλών το δείχνει ως UNRECOGNIZED_SCHEMA, δεν το μετρά ως «0 πλατφόρμες»."""
    lines = [l for l in str(text).splitlines() if l.strip()]
    head = None
    for i, l in enumerate(lines):
        low = l.lstrip('# ').lower()
        if 'file_name' in low and 'geospatial_lat_min' in low:
            head = [h.strip() for h in low.split(',')]
            lines = lines[i + 1:]
            break
    if head is None:
        return None, []
    out = []
    for row in csv.reader(io.StringIO('\n'.join(l for l in lines if not l.startswith('#')))):
        if len(row) >= len(head):
            out.append(dict(zip(head, [c.strip() for c in row])))
    return head, out


def platform_of(file_name):
    """'…/GL_TV_HF_HFR-TirLig-Total.nc' → 'HFR-TirLig-Total' · '…/GL_TS_DB_6203651_202612.nc' → '6203651'."""
    stem = re.sub(r'\.nc$', '', os.path.basename(str(file_name)))
    parts = stem.split('_')
    if len(parts) >= 4:
        return parts[3]
    return stem


def index_pick(rows, box=LEVANT, since=None, params=CUR_PARAMS):
    """ΥΠΟΨΗΦΙΑ αρχεία μετρήσεων: τέμνουν το κουτί και τελειώνουν μετά το since.
    cur = True / False αν η στήλη parameters λέει ότι έχουν ρεύμα· None αν η στήλη λείπει (τότε ΔΕΝ το θεωρούμε επιβεβαιωμένο).
    Μια γραμμή που τέμνει το κουτί δεν αποδεικνύει ότι η πλατφόρμα μέτρησε ρεύμα ΜΕΣΑ στο κουτί πρόσφατα."""
    out = []
    for r in rows:
        try:
            ok = in_box(float(r['geospatial_lat_min']), float(r['geospatial_lat_max']), float(r['geospatial_lon_min']), float(r['geospatial_lon_max']), box)
        except (KeyError, ValueError):
            continue
        if not ok:
            continue
        p = r.get('parameters')
        cur = None if p is None else any(c in p.split() for c in params)
        end = r.get('time_coverage_end') or ''
        if since is not None:
            try:
                if parse_t(end) < since:
                    continue
            except ValueError:
                continue
        out.append({'file': os.path.basename(r.get('file_name', '')), 'platform': platform_of(r.get('file_name', '')), 'end': end, 'cur': cur,
                    'lat': [r['geospatial_lat_min'], r['geospatial_lat_max']], 'lon': [r['geospatial_lon_min'], r['geospatial_lon_max']], 'params': p or ''})
    return out


def om_url(points, days, key=None, host='marine-api', path='marine', hourly='ocean_current_velocity,ocean_current_direction'):
    """Διεύθυνση Open-Meteo για πολλά σημεία. Με κλειδί → ο server πελατών. ΔΕΝ τυπώνεται ποτέ."""
    q = ('latitude=' + ','.join('%.4f' % p[1] for p in points) + '&longitude=' + ','.join('%.4f' % p[2] for p in points) +
         '&hourly=' + hourly + '&forecast_days=%d&timezone=UTC&cell_selection=sea' % days)
    if key:
        return 'https://customer-%s.open-meteo.com/v1/%s?%s&apikey=%s' % (host, path, q, urllib.parse.quote(key, safe=''))
    return 'https://%s.open-meteo.com/v1/%s?%s' % (host, path, q)


def om_parse(body, points, now=None):
    """Απάντηση Open-Meteo (ένα αντικείμενο ή λίστα) → ανά σημείο: κελί, μονάδα, ορίζοντας, σειρές σε m/s.
    Σημείο χωρίς σειρές γίνεται δεκτό ΕΔΩ (φαίνεται ως 0 ώρες)· αν η απάντηση είναι αξιοποιήσιμη το κρίνει η usable()."""
    arr = body if isinstance(body, list) else [body]
    if len(arr) != len(points):
        raise CurErr('ζητήθηκαν %d σημεία, ήρθαν %d' % (len(points), len(arr)))
    out = []
    for p, j in zip(points, arr):
        h, un = j.get('hourly') or {}, j.get('hourly_units') or {}
        t = h.get('time') or []
        raw = h.get('ocean_current_velocity') or [None] * len(t)
        di = h.get('ocean_current_direction') or [None] * len(t)
        if len(raw) != len(t) or len(di) != len(t):
            raise CurErr('σειρές με άλλο μήκος από τον χρόνο')
        du = un.get('ocean_current_direction')
        if any(_ok(d) for d in di) and '°' not in str(du or '') and 'deg' not in str(du or '').lower():
            raise CurErr('η διεύθυνση δεν είναι σε μοίρες: %r' % du)
        sp = [to_ms(v, un.get('ocean_current_velocity')) for v in raw]
        out.append({'code': p[0], 'ask': [p[1], p[2]], 'cell': [j.get('latitude'), j.get('longitude')], 'unit': un.get('ocean_current_velocity'),
                    'dir_unit': du, 'hz': horizon(t, sp, now, di), 'time': t, 'speed': sp, 'dir': di})
    return out


def usable(points):
    """Πόσα σημεία έχουν έστω μία ώρα με ΠΛΗΡΕΣ διάνυσμα. 0 = η απάντηση είναι άδεια, όσο έγκυρο κι αν είναι το JSON."""
    return sum(1 for p in points if (p['hz'].get('vec') or 0) > 0)


def status(R):
    """Κατάσταση ανά ενότητα: OK · PARTIAL · FAILED · SKIPPED. Επιτυχία HTTP ≠ αξιοποιήσιμα δεδομένα."""
    skip, st = set(R.get('skip') or []), {}
    om = R.get('om') or {}
    n, tot = om.get('usable') or 0, len(om.get('points') or [])
    st['om'] = 'SKIPPED' if 'om' in skip else ('FAILED' if n == 0 else ('OK' if n == tot and not om.get('tried') else 'PARTIAL'))
    med = R.get('med')
    st['med'] = 'SKIPPED' if 'med' in skip else ('FAILED' if not med or not med.get('file_mb') or not med.get('sea_cells') else ('PARTIAL' if med.get('error') or med.get('plan_error') else 'OK'))
    sm = R.get('smoc')
    rows = (sm or {}).get('rows') or []
    good = sum(1 for r in rows if (r.get('n_total') or 0) > 0)
    st['smoc'] = 'SKIPPED' if 'smoc' in skip else ('FAILED' if good == 0 else ('OK' if good == len(rows) else 'PARTIAL'))
    ins = R.get('insitu')
    idx = [x for v in (ins or {}).values() for x in (v.get('index') or {}).values()]
    good = sum(1 for x in idx if x.get('rows'))
    smp = [x for v in (ins or {}).values() for x in (v.get('samples') or {}).values()]   # χωρίς κανένα δείγμα ή με δείγμα που απέτυχε → όχι OK
    st['insitu'] = 'SKIPPED' if 'insitu' in skip else ('FAILED' if good == 0 else ('OK' if good == len(idx) and smp and all(x.get('vars') and not x.get('error') for x in smp) and not any(v.get('error') for v in ins.values()) else 'PARTIAL'))
    w = R.get('watch')
    if w:
        states = [w.get('om_state'), w.get('med_state')]
        st['watch'] = 'FAILED' if all(s in (None, 'INSUFFICIENT_DATA', 'SKIPPED') for s in states) else ('PARTIAL' if 'INSUFFICIENT_DATA' in states or 'CELL_CHANGED' in states else 'OK')
    return st


def summarize(R, env=None):
    """Σύνοψη σε Markdown. Μπαίνει στη (δημόσια) σελίδα της εκτέλεσης. ΟΛΟ το κείμενο περνά από scrub στο τέλος."""
    st = status(R)
    L = ['## Ρεύμα · probe · %s' % R.get('now', ''), '', 'Δεν γράφτηκε τίποτα μόνιμο. Διάρκεια %s″.' % R.get('seconds', '?'), '',
         '| ενότητα | κατάσταση |', '|---|---|'] + ['| %s | **%s** |' % (k, v) for k, v in st.items()] + ['']
    om = R.get('om') or {}
    L += ['### 1. Open-Meteo (όπως το βλέπει ο χρήστης)', '', '- server: %s · μέρες που ζητήθηκαν στο αίτημα που κρατήθηκε: %s · σημεία με δεδομένα: %s από %s' % (
        om.get('host', '?'), om.get('days', '?'), om.get('usable', 0), len(om.get('points') or []))]
    for t in om.get('tried') or []:
        L.append('- αίτημα που ΔΕΝ κρατήθηκε: ' + t)
    if om.get('meta'):
        L.append('- metadata μοντέλου (όνομα-ΥΠΟΘΕΣΗ `%s`): %s' % (OM_META, om['meta']))
    if om.get('points'):
        L += ['', '| σημείο | κελί που ήρθε | απόσταση km | μονάδα | ώρες | με ταχύτητα | με πλήρες διάνυσμα | κενά | πρώτη | τελευταία | ώρες μπροστά |', '|---|---|---|---|---|---|---|---|---|---|---|']
        for p in om['points']:
            z = p['hz']
            L.append('| %s | %s, %s | %s | %s | %d | %d | %s | %d | %s | %s | %s |' % (p['code'], p['cell'][0], p['cell'][1], km(p['ask'], p['cell']), p['unit'], z['n'], z['valid'], z.get('vec'), z['gaps'], z['first'], z['last'], z['ahead_h']))
    med = R.get('med') or {}
    nlat, nlon, n = box_cells()
    L += ['', '### 2. Copernicus Μεσογείου', '', '- datasets ρεύματος: %s' % (', '.join('`%s`' % d for d in med.get('datasets') or []) or '—'),
          '- κουτί %s–%s Β × %s–%s Α: γεωμετρική εκτίμηση %d × %d = %d κελιά (οι πραγματικές διαστάσεις πιο κάτω υπερισχύουν)' % (BOX[1], BOX[3], BOX[0], BOX[2], nlat, nlon, n)]
    names = {'error': 'ΣΦΑΛΜΑ', 'dataset': 'dataset που μετρήθηκε', 'file_mb': 'αρχείο όπως το δίνει το εργαλείο (ΟΛΑ τα επίπεδα 0–20 m, ορθογώνιο), MB', 'compression': 'συμπίεση',
             'dims': 'διαστάσεις', 'depths': 'βάθη (m)', 'units': 'μονάδες', 'time_first': 'πρώτη ώρα', 'time_last': 'τελευταία ώρα', 'hours': 'ώρες',
             'd0_from_midnight': 'περιέχει τη σημερινή μέρα από τις 00:00 UTC', 'sea_cells': 'κελιά θάλασσας', 'time_bounds': 'χρονικά όρια (πρώτα διαστήματα)',
             'cell_methods': 'cell_methods των u/v', 'attrs': 'attributes', 'plan_levels': 'ΣΧΕΔΙΑΖΟΜΕΝΗ μορφή: βάθη που κρατιούνται (m)',
             'plan_mb': 'ΣΧΕΔΙΑΖΟΜΕΝΗ μορφή (3 επίπεδα, μόνο θάλασσα, int16, συμπιεσμένο), MB ανά δελτίο', 'plan_mb_year': '→ MB τον χρόνο με ένα δελτίο τη μέρα',
             'plan_error': 'ΣΦΑΛΜΑ στη σχεδιαζόμενη μορφή'}
    for k, lab in names.items():
        if med.get(k) is not None:
            L.append('- %s: %s' % (lab, med[k]))
    m2 = R.get('med2d')
    if m2:
        L += ['', '### 2β. Copernicus Μεσογείου · ΕΠΙΦΑΝΕΙΑ ωριαία (2D): πόσο μακριά φτάνει', '']
        if m2.get('error'):
            L.append('- ΣΦΑΛΜΑ: %s' % m2['error'])
        for k, lab in (('dataset', 'dataset'), ('file_mb', 'αρχείο όπως το δίνει το εργαλείο, MB'), ('dims', 'διαστάσεις'), ('units', 'μονάδες'),
                       ('hours', 'ώρες στο αρχείο (από τις 00:00 UTC σήμερα, όχι από τώρα)'),
                       ('hours_with_values', 'ώρες με τιμή και στις δύο συνιστώσες σε ΤΟΥΛΑΧΙΣΤΟΝ ένα κελί'), ('time_first', 'πρώτη ώρα'), ('time_last', 'τελευταία ώρα'),
                       ('last_with_values', 'τελευταία ώρα με τιμές'), ('days_ahead', 'μέρες μπροστά από τώρα'), ('sea_cells', 'κελιά θάλασσας (η μεγαλύτερη κάλυψη που φάνηκε)'),
                       ('min_fill', 'η πιο άδεια ώρα ως την τελευταία με τιμές έχει αυτό το κλάσμα των κελιών'), ('gaps_inside', 'εντελώς κενές ώρες στη μέση'), ('last_full', 'τελευταία ώρα με ≥ 99 % των κελιών'),
                       ('cut_by_request', 'κόπηκε από το αίτημα των 11 ημερών;'), ('time_bounds', 'χρονικά όρια'),
                       ('cell_methods', 'cell_methods'), ('attrs', 'attributes')):
            if m2.get(k) is not None:
                L.append('- %s: %s' % (lab, m2[k]))
        cs = m2.get('vs3d')
        if isinstance(cs, dict):
            cs = [cs]
        if cs:
            L.append('- σύγκριση με το 1ο επίπεδο του 3D, σε %d σημεία (ΟΧΙ σε όλο το κουτί), στις κοινές ώρες του σημερινού δελτίου:' % len(cs))
            for c in cs:
                L.append('  - %s: %s' % (c.get('point', POINTS[0][0]), c.get('error') or c.get('note') or
                         'ίδιο κελί %s · κοινές ώρες %s · RMS %s · μέγιστη διαφορά %s m/s → %s · ώρες του 2D ΜΕΤΑ το τέλος του 3D: %s · ώρες που έχει μόνο το 2D συνολικά: %s (με τιμές: 2D %s, 3D %s)' % (
                             c.get('cell_2d'), c.get('common_hours'), c.get('rms'), c.get('max'), c.get('verdict'), c.get('extra_tail_hours'), c.get('only_2d_hours'), c.get('hours_2d'), c.get('hours_3d'))))
        dd = m2.get('daily')
        if dd:
            L.append('- ημερήσιος μέσος όρος `%s` στο %s: %s' % (dd.get('dataset'), POINTS[0][0], dd.get('error') or '%s μέρες με τιμές στην ΕΠΙΦΑΝΕΙΑ (%s → %s)· τα 10 / 30 / 50 m δεν ελέγχθηκαν' % (dd.get('days'), dd.get('first'), dd.get('last'))))
    sm = R.get('smoc') or {}
    L += ['', '### 3. Open-Meteo απέναντι στο SMOC του Copernicus', '']
    if sm.get('error'):
        L.append('- ΣΦΑΛΜΑ: ' + sm['error'])
    if sm.get('vars'):
        L.append('- μεταβλητές του SMOC: %s' % ', '.join(sm['vars']))
    if sm.get('rows'):
        L += ['', 'ΙΔΙΟ κελί SMOC για όλες τις συνιστώσες, το κοντινότερο έγκυρο στο κελί που έδωσε το Open-Meteo. RMS διανυσματικής διαφοράς σε m/s',
              '(μικρό = ίδια ποσότητα). «προς» / «από» = πώς διαβάζουμε τη διεύθυνση του Open-Meteo.', '',
              '| σημείο | κελί SMOC | απόσταση km | ζεύγη συνόλου | σύνολο, προς | σύνολο, από | ζεύγη uo/vo | μόνο uo/vo, προς | σημείωση |', '|---|---|---|---|---|---|---|---|---|']
        for r in sm['rows']:
            L.append('| %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (r['code'], r.get('cell'), r.get('dist_km'), r.get('n_total'), r.get('total_to'), r.get('total_from'), r.get('n_eul'), r.get('eul_to'), r.get('note', '')))
    L += ['', '### 4. Μετρήσεις (Copernicus In Situ)', '',
          'Τα αρχεία είναι ΥΠΟΨΗΦΙΑ: μια γραμμή ευρετηρίου που τέμνει το κουτί δεν αποδεικνύει πρόσφατη μέτρηση ρεύματος μέσα σε αυτό.', '']
    for prod, v in (R.get('insitu') or {}).items():
        L.append('- **%s**: %s' % (prod, v.get('error') or 'datasets %s' % ', '.join('`%s`' % d for d in v.get('datasets') or [])))
        for ds, x in (v.get('index') or {}).items():
            if x.get('error'):
                L.append('  - `%s`: ΣΦΑΛΜΑ %s' % (ds, x['error']))
                continue
            L.append('  - `%s`: αρχεία ευρετηρίου %s · Λεβαντίνη (%s–%s Β × %s–%s Α): %d με ρεύμα, %d χωρίς στήλη παραμέτρων, %d πλατφόρμες, %d με τέλος στις τελευταίες 30 μέρες' % (
                ds, x.get('files'), LEVANT[1], LEVANT[3], LEVANT[0], LEVANT[2], x.get('lev_cur', 0), x.get('lev_unknown', 0), x.get('lev_platforms', 0), x.get('lev_recent', 0)))
            for f in (x.get('lev_sample') or [])[:12]:
                L.append('    - %s · ως %s · %s' % (f['file'], f['end'], f['params'][:60]))
            if x.get('radar'):
                L.append('    - HF radar Μεσογείου (νεότερο τέλος ανά πλατφόρμα): ' + ' · '.join('%s ως %s' % (r['platform'], r['end']) for r in x['radar'][:30]))
        for kind, smp in (v.get('samples') or {}).items():
            L.append('  - δείγμα %s: %s' % (kind, smp.get('error') or '`%s` · %s MB · ώρες %s → %s · τελευταία ΜΗ ΚΕΝΗ τιμή %s (%s) · τελευταία ώρα με ΚΑΙ τις δύο συνιστώσες %s · σημαίες ποιότητας (QC): %s — ΔΕΝ εφαρμόστηκαν' % (
                smp.get('file'), smp.get('mb'), smp.get('time_first'), smp.get('time_last'), smp.get('last_nonempty'), smp.get('last_nonempty_var'), smp.get('last_vec') or 'ΑΝΕΠΙΒΕΒΑΙΩΤΟ', ', '.join(smp.get('qc_vars') or []) or 'δεν βρέθηκαν')))
            if smp.get('vars'):
                L.append('    - μεταβλητές: ' + ' · '.join('%s [%s] %s' % (k, d.get('units', ''), d.get('long_name', '')[:40]) for k, d in sorted(smp['vars'].items())))
    w = R.get('watch')
    if w:
        fmt = lambda cs: ', '.join('%sανάμεσα %s και %s' % ('ΑΛΛΟ ΚΕΛΙ (δεν συγκρίνεται) ' if c.get('kind') == 'cell' else '', c['last_old'], c['first_new']) for c in cs) or '—'   # noqa: E731
        L += ['', '### 5. Πότε αλλάζουν οι τιμές (%d αναγνώσεις ανά %s′, πρόγνωση για τη μέρα %s)' % (len(w.get('ticks') or []), w.get('every'), w.get('day')), '',
              'CHANGED = άλλαξαν οι τιμές στο ΙΔΙΟ κελί, με πλήρεις 24 ώρες και στις δύο αναγνώσεις. ΔΕΝ αποδεικνύει μόνη της ότι βγήκε νέο δελτίο.', '',
              '- Open-Meteo: **%s** · %s' % (w.get('om_state'), fmt(w.get('om_changes') or [])),
              '- Copernicus Μεσογείου: **%s** · %s' % (w.get('med_state'), fmt(w.get('med_changes') or [])),
              '- αναγνώσεις που απέτυχαν ή ήταν ελλιπείς: Open-Meteo %s · Copernicus %s' % (w.get('om_failed', 0), w.get('med_failed', 0))]
    if R.get('notes'):
        L += ['', '### Σημειώσεις', ''] + ['- ' + str(x) for x in R['notes']]
    return scrub('\n'.join(L) + '\n', env)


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
    req = urllib.request.Request(url, headers={'User-Agent': 'alkyon-cur-probe/2'})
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
    """Κόψιμο σε αρχείο. Η συμπίεση ζητείται ΜΟΝΟ αν η υπογραφή του εργαλείου έχει την παράμετρο (όχι με σύλληψη TypeError). → (διαδρομή, πώς)."""
    base = dict(output_directory=tmp, output_filename=name, disable_progress_bar=True, **kw)
    try:
        has = 'netcdf_compression_level' in inspect.signature(cm.subset).parameters
    except (TypeError, ValueError):
        has = False
    if has:
        cm.subset(netcdf_compression_level=4, **base)
        how = 'ναι (επίπεδο 4)'
    else:
        cm.subset(**base)
        how = 'όχι (το εργαλείο δεν έχει την παράμετρο)'
    p = os.path.join(tmp, name)
    if not os.path.exists(p):
        got = [f for f in os.listdir(tmp) if f.startswith(os.path.splitext(name)[0])]
        if not got:
            raise CurErr('το κόψιμο δεν έβγαλε αρχείο')
        p = os.path.join(tmp, got[0])
    return p, how


def _tiny(lat, lon, d=0.06):
    return dict(minimum_longitude=lon - d, maximum_longitude=lon + d, minimum_latitude=lat - d, maximum_latitude=lat + d)


def _nc_times(nc):
    import netCDF4
    import numpy as np
    tv = nc.variables['time']
    t = netCDF4.num2date(tv[:], tv.units, getattr(tv, 'calendar', 'standard'), only_use_cftime_datetimes=False, only_use_python_datetimes=True)
    return [x.replace(tzinfo=UTC) for x in np.ma.asarray(t).ravel().tolist()]


def _nc_coord(nc, *names):
    for n in names:
        if n in nc.variables:
            return n
    return None


def _nc_bounds(nc):
    """Τα πραγματικά χρονικά όρια, αν το αρχείο τα έχει: time.bounds → η μεταβλητή → τα 3 πρώτα διαστήματα."""
    import netCDF4
    tv = nc.variables['time']
    b = getattr(tv, 'bounds', None)
    if not b or b not in nc.variables:
        return 'ΑΝΕΠΙΒΕΒΑΙΩΤΟ: το αρχείο δεν έχει χρονικά όρια (time.bounds = %r)' % b
    bv = nc.variables[b]
    out = []
    for row in bv[:3].tolist():
        d = netCDF4.num2date(row, getattr(bv, 'units', tv.units), getattr(tv, 'calendar', 'standard'), only_use_cftime_datetimes=False, only_use_python_datetimes=True)
        out.append('%s → %s' % (iso(d[0].replace(tzinfo=UTC)), iso(d[1].replace(tzinfo=UTC))))
    return out


def _cell_series(path, names, lat0, lon0):
    """Από μικρό πλεγματικό αρχείο: ΕΝΑ κοινό κελί (το κοντινότερο στο lat0/lon0 που έχει τιμή σε ΟΛΕΣ τις μεταβλητές που υπάρχουν)
    και οι σειρές όλων των μεταβλητών ΣΤΟ ΙΔΙΟ κελί, στο πρώτο βάθος. → dict."""
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(path) as nc:
        times = _nc_times(nc)
        la, lo = _nc_coord(nc, 'latitude', 'lat'), _nc_coord(nc, 'longitude', 'lon')
        if la is None or lo is None:
            raise CurErr('το αρχείο δεν έχει latitude / longitude· υπάρχουν: ' + ', '.join(sorted(nc.variables))[:200])
        lats, lons = [float(x) for x in np.atleast_1d(nc.variables[la][:]).tolist()], [float(x) for x in np.atleast_1d(nc.variables[lo][:]).tolist()]
        arrs, units = {}, {}
        for n in names:
            if n not in nc.variables:
                continue
            v = nc.variables[n]
            dims = [d.lower() for d in v.dimensions]
            if v.ndim == 4:
                raw = v[:, 0]
            elif v.ndim == 3:
                raw = v[:]
            else:
                raise CurErr('%s: απρόσμενες διαστάσεις %s' % (n, ','.join(dims)))
            if not dims[0].startswith('time') or not dims[-1].startswith('lon'):
                raise CurErr('%s: απρόσμενη σειρά διαστάσεων %s' % (n, ','.join(dims)))
            a = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(raw, dtype='f8')), np.nan)
            if a.shape != (len(times), len(lats), len(lons)):
                raise CurErr('%s: σχήμα %s αντί για (%d, %d, %d)' % (n, a.shape, len(times), len(lats), len(lons)))
            arrs[n], units[n] = a, str(getattr(v, 'units', ''))
        have = sorted(nc.variables)
    if not arrs:
        raise CurErr('καμία από τις μεταβλητές %s· υπάρχουν: %s' % (', '.join(names), ', '.join(have)[:200]))
    valid = None
    for a in arrs.values():
        ok = (~np.isnan(a)).any(axis=0)
        valid = ok if valid is None else (valid & ok)
    hit = nearest_cell(lats, lons, valid.tolist(), lat0, lon0)
    if hit is None:
        raise CurErr('κανένα κελί με τιμή σε όλες τις μεταβλητές (%s)' % ', '.join(arrs))
    iy, ix, d = hit
    series = {n: [None if x != x else float(x) for x in a[:, iy, ix].tolist()] for n, a in arrs.items()}
    return {'times': times, 'series': series, 'cell': [round(lats[iy], 4), round(lons[ix], 4)], 'dist_km': d, 'have': have, 'units': units}


def med_plan(path, tmp):
    """Το ίδιο κουτί στη ΣΧΕΔΙΑΖΟΜΕΝΗ μορφή αποθήκευσης: 3 επίπεδα, μόνο κελιά θάλασσας, int16 (1 mm/s), συμπιεσμένο. Μόνο για μέτρηση μεγέθους."""
    import netCDF4
    import numpy as np
    out = os.path.join(tmp, 'med-plan.nc')
    with netCDF4.Dataset(path) as nc:
        u, v = nc.variables['uo'], nc.variables['vo']
        if u.ndim != 4:
            raise CurErr('uo: %d διαστάσεις αντί για 4 (χρόνος, βάθος, πλάτος, μήκος)' % u.ndim)
        dn = _nc_coord(nc, 'depth', 'deptht', 'lev')
        depths = [float(x) for x in nc.variables[dn][:].tolist()]
        lv = levels_for(depths)
        la, lo = _nc_coord(nc, 'latitude', 'lat'), _nc_coord(nc, 'longitude', 'lon')
        lats, lons = np.asarray(nc.variables[la][:], dtype='f4'), np.asarray(nc.variables[lo][:], dtype='f4')
        ua = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(u[:, lv], dtype='f4')), np.nan)
        va = np.ma.filled(np.ma.masked_invalid(np.ma.asarray(v[:, lv], dtype='f4')), np.nan)
        tvals, tunits = np.asarray(nc.variables['time'][:]), nc.variables['time'].units
    sea = (~np.isnan(ua[:, 0])).any(axis=0)
    yy, xx = np.nonzero(sea)

    def q(a):
        s = a[:, :, yy, xx]
        r = np.where(np.isnan(s), PACK_FILL, np.rint(s / PACK_STEP))
        if (np.abs(r[r != PACK_FILL]) > 32767).any():
            raise CurErr('τιμή εκτός εύρους int16')
        return r.astype('i2')
    with netCDF4.Dataset(out, 'w') as w:
        w.createDimension('time', ua.shape[0])
        w.createDimension('lev', len(lv))
        w.createDimension('cell', len(yy))
        t = w.createVariable('time', 'f8', ('time',))
        t.units = tunits
        t[:] = tvals
        w.createVariable('depth', 'f4', ('lev',))[:] = [depths[i] for i in lv]
        w.createVariable('lat', 'f4', ('cell',), zlib=True)[:] = lats[yy]
        w.createVariable('lon', 'f4', ('cell',), zlib=True)[:] = lons[xx]
        for n, a in (('uo', ua), ('vo', va)):
            x = w.createVariable(n, 'i2', ('time', 'lev', 'cell'), zlib=True, complevel=4, shuffle=True, fill_value=PACK_FILL)
            x.scale_factor = PACK_STEP
            x.set_auto_maskandscale(False)
            x[:] = q(a)
    mb = os.path.getsize(out) / 1e6
    os.remove(out)
    return {'plan_levels': [round(depths[i], 2) for i in lv], 'plan_mb': round(mb, 2), 'plan_mb_year': round(mb * 365)}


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
    p = None
    try:
        day0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
        p, how = _subset(cm, tmp, 'med-box.nc', dataset_id=ds, variables=['uo', 'vo'], minimum_longitude=BOX[0], maximum_longitude=BOX[2],
                         minimum_latitude=BOX[1], maximum_latitude=BOX[3], minimum_depth=0, maximum_depth=20,
                         start_datetime=iso(day0)[:19], end_datetime=iso(now + dt.timedelta(days=11))[:19])
        R['compression'], R['file_mb'] = how, round(os.path.getsize(p) / 1e6, 2)
        with netCDF4.Dataset(p) as nc:
            u = nc.variables['uo']
            R['dims'] = {d: len(nc.dimensions[d]) for d in u.dimensions}
            R['units'] = {n: str(getattr(nc.variables[n], 'units', '')) for n in ('uo', 'vo') if n in nc.variables}
            dn = _nc_coord(nc, 'depth', 'deptht', 'lev')
            R['depths'] = [] if dn is None else [round(float(x), 2) for x in nc.variables[dn][:].tolist()]
            tt = _nc_times(nc)
            R['hours'] = len(tt)
            R['time_first'], R['time_last'] = iso(tt[0]), iso(tt[-1])
            R['d0_from_midnight'] = 'ναι' if tt[0] <= day0 + dt.timedelta(hours=1) else 'ΟΧΙ: αρχίζει %s' % iso(tt[0])
            R['time_bounds'] = _nc_bounds(nc)
            R['cell_methods'] = str(getattr(u, 'cell_methods', '')) or 'δεν δηλώνεται'
            first = np.ma.masked_invalid(np.ma.asarray(u[0, 0] if u.ndim == 4 else u[0], dtype='f8'))
            R['sea_cells'] = int(first.count())
            R['attrs'] = {k: str(getattr(nc, k))[:80] for k in nc.ncattrs() if re.search(r'bulletin|date|source|title|version|reference', k, re.I)}
        if not R['sea_cells']:
            R['error'] = 'το αρχείο ήρθε αλλά δεν έχει κανένα κελί με τιμή'
            return R
        try:
            R.update(med_plan(p, tmp))
        except Exception as e:  # noqa: BLE001
            R['plan_error'] = public_err(e, 'σχεδιαζόμενη μορφή')
    except Exception as e:  # noqa: BLE001
        R['error'] = public_err(e, 'κόψιμο κουτιού')
    finally:
        if p and os.path.exists(p):
            os.remove(p)
    return R


def med_surface(cm, tmp, now, datasets):
    """m-cur-store βήμα 1: πόσο μακριά φτάνει το ΕΠΙΦΑΝΕΙΑΚΟ ωριαίο (2D) του MED, και αν είναι ίδιο με το πρώτο επίπεδο του 3D.
    Ο κατάλογος έδειχνε το 2D ~5 μέρες πιο μακριά από το 3D· εδώ μετριέται με πραγματική λήψη. Μόνο μέτρηση, δεν γράφει πουθενά."""
    import netCDF4
    import numpy as np
    R = {}
    d2 = next((d for d in datasets if '2D_PT1H' in d), None)
    d3 = next((d for d in datasets if '3D_PT1H' in d), None)
    if not d2:
        return {'error': 'δεν βρέθηκε επιφανειακό ωριαίο dataset (2D_PT1H)'}
    R['dataset'] = d2
    day0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    span = dict(start_datetime=iso(day0)[:19], end_datetime=iso(now + dt.timedelta(days=11))[:19])
    p = None
    try:
        p, how = _subset(cm, tmp, 'med2d-box.nc', dataset_id=d2, variables=['uo', 'vo'], minimum_longitude=BOX[0], maximum_longitude=BOX[2],
                         minimum_latitude=BOX[1], maximum_latitude=BOX[3], **span)
        R['compression'], R['file_mb'] = how, round(os.path.getsize(p) / 1e6, 2)
        with netCDF4.Dataset(p) as nc:
            u, v = nc.variables['uo'], nc.variables['vo']
            R['dims'] = {d: len(nc.dimensions[d]) for d in u.dimensions}
            R['units'] = {n: str(getattr(nc.variables[n], 'units', '')) for n in ('uo', 'vo')}
            tt = _nc_times(nc)
            a = np.ma.masked_invalid(np.ma.asarray(u[:], dtype='f8')).reshape(len(tt), -1)
            b = np.ma.masked_invalid(np.ma.asarray(v[:], dtype='f8')).reshape(len(tt), -1)
            both = (~np.ma.getmaskarray(a)) & (~np.ma.getmaskarray(b))
            ok = np.nonzero(both.any(axis=1))[0]
            R['hours'], R['hours_with_values'] = len(tt), int(len(ok))
            R['time_first'], R['time_last'] = iso(tt[0]), iso(tt[-1])
            R['last_with_values'] = iso(tt[int(ok[-1])]) if len(ok) else 'ΚΑΜΙΑ ώρα με τιμές'
            R.update(fill_stats([int(x) for x in both.sum(axis=1).tolist()], [iso(t) for t in tt]))
            R['days_ahead'] = round((tt[int(ok[-1])] - now).total_seconds() / 86400.0, 1) if len(ok) else None
            R['cut_by_request'] = 'ΝΑΙ: το αρχείο φτάνει ως το τέλος του αιτήματος, ίσως υπάρχουν κι άλλες ώρες' if tt[-1] >= now + dt.timedelta(days=11) - dt.timedelta(hours=2) else 'όχι'
            R['time_bounds'] = _nc_bounds(nc)
            R['cell_methods'] = str(getattr(u, 'cell_methods', '')) or 'δεν δηλώνεται'
            R['attrs'] = {k: str(getattr(nc, k))[:80] for k in nc.ncattrs() if re.search(r'bulletin|date|source|title|version|reference', k, re.I)}
    except Exception as e:  # noqa: BLE001
        R['error'] = public_err(e, 'επιφάνεια 2D')
        return R
    finally:
        if p and os.path.exists(p):
            os.remove(p)
    if not d3:
        R['vs3d'] = {'note': 'δεν βρέθηκε 3D για σύγκριση'}
        return R
    R['vs3d'] = []
    for name, la, lo in POINTS[:3]:   # τρία σημεία Κύπρου, όχι ένα: ίδιο κελί, ίδιες ώρες — είναι το 2D το πρώτο επίπεδο του 3D;
        q2 = q3 = None
        try:
            q2, _ = _subset(cm, tmp, 'med2d-pt.nc', dataset_id=d2, variables=['uo', 'vo'], **_tiny(la, lo, 0.13), **span)
            q3, _ = _subset(cm, tmp, 'med3d-pt.nc', dataset_id=d3, variables=['uo', 'vo'], minimum_depth=0, maximum_depth=2, **_tiny(la, lo, 0.13), **span)
            c = surface_vs3d(_cell_series(q2, ['uo', 'vo'], la, lo), _cell_series(q3, ['uo', 'vo'], la, lo))
        except Exception as e:  # noqa: BLE001
            c = {'error': public_err(e, 'σύγκριση 2D με 3D')}
        finally:
            for q in (q2, q3):
                if q and os.path.exists(q):
                    os.remove(q)
        c['point'] = name
        R['vs3d'].append(c)
    dd = next((d for d in datasets if d.endswith('_P1D-m') and 'detided' not in d), None)
    if dd:   # πόσες μέρες φτάνει ο ημερήσιος μέσος όρος (για τα βάθη 10 / 30 / 50 m του αρχείου)
        q = None
        try:
            _, la, lo = POINTS[0]
            q, _ = _subset(cm, tmp, 'med-p1d-pt.nc', dataset_id=dd, variables=['uo', 'vo'], minimum_depth=0, maximum_depth=2, **_tiny(la, lo, 0.13), **span)
            g = _cell_series(q, ['uo', 'vo'], la, lo)
            okd = [t for t, x, y in zip(g['times'], g['series'].get('uo', []), g['series'].get('vo', [])) if _ok(x) and _ok(y)]
            R['daily'] = {'dataset': dd, 'days': len(okd), 'first': iso(okd[0]) if okd else None, 'last': iso(okd[-1]) if okd else None}
        except Exception as e:  # noqa: BLE001
            R['daily'] = {'dataset': dd, 'error': public_err(e, 'ημερήσιο P1D')}
        finally:
            if q and os.path.exists(q):
                os.remove(q)
    return R


def fill_stats(counts, times):
    """Πληρότητα ανά ώρα από το πλήθος έγκυρων κελιών κάθε ώρας. Παρονομαστής = η ΜΕΓΙΣΤΗ κάλυψη που είδαμε (όχι η πρώτη ώρα).
    Η πιο άδεια ώρα μετριέται ΜΑΖΙ με τις εντελώς κενές, ως την τελευταία ώρα με τιμές· τα εσωτερικά κενά μετριούνται χωριστά."""
    top = max(counts) if counts else 0
    if not top:
        return {'sea_cells': 0}
    last = max(i for i, c in enumerate(counts) if c > 0)
    frac = [c / float(top) for c in counts[:last + 1]]
    full = [i for i, f in enumerate(frac) if f >= 0.99]
    return {'sea_cells': top, 'min_fill': round(min(frac), 3), 'gaps_inside': sum(1 for c in counts[:last + 1] if c == 0),
            'last_full': times[full[-1]] if full else 'ΚΑΜΙΑ ώρα με ≥ 99 % των κελιών'}


def surface_vs3d(g2, g3):
    """Σύγκριση δύο σειρών σημείου (όπως τις δίνει το _cell_series) στις ΚΟΙΝΕΣ ώρες. Άλλο κελί ή καμία κοινή ώρα → δεν συγκρίνεται
    (και το λέει ρητά: «0 κοινές ώρες» ΔΕΝ σημαίνει ότι το 2D έχει περισσότερες)."""
    def pairs(g):
        return {iso(t): ((x, y) if _ok(x) and _ok(y) else None) for t, x, y in zip(g['times'], g['series'].get('uo', []), g['series'].get('vo', []))}
    a, b = pairs(g2), pairs(g3)
    va, vb = sorted(t for t in a if a[t] is not None), sorted(t for t in b if b[t] is not None)
    out = {'cell_2d': list(g2['cell']), 'cell_3d': list(g3['cell']), 'hours_2d': len(va), 'hours_3d': len(vb)}
    if any(abs(float(x) - float(y)) > 0.01 for x, y in zip(g2['cell'], g3['cell'])):
        out['note'] = 'ΑΛΛΟ κελί (2D %s, 3D %s): δεν συγκρίνεται' % (out['cell_2d'], out['cell_3d'])
        return out
    common = sorted(set(va) & set(vb))
    if not common:
        out['note'] = 'ΚΑΜΙΑ κοινή ώρα, δεν συγκρίθηκε τίποτα: το 2D αρχίζει %s, το 3D %s (άλλη σήμανση ώρας;)' % (va[0] if va else '—', vb[0] if vb else '—')
        return out
    r, n = vec_rms([a[t] for t in common], [b[t] for t in common])
    mx = max(math.hypot(a[t][0] - b[t][0], a[t][1] - b[t][1]) for t in common)
    verdict = 'ίδιες τιμές (στρογγύλευση)' if mx <= 0.001 else ('σχεδόν ίδιες, θέλει έλεγχο' if mx <= 0.01 else 'ΔΙΑΦΟΡΕΤΙΚΕΣ: άλλη ποσότητα ή άλλο δελτίο')
    out.update(common_hours=n, rms=round(r, 4), max=round(mx, 4), verdict=verdict, only_2d_hours=sum(1 for t in va if b.get(t) is None),
               extra_tail_hours=sum(1 for t in va if t > vb[-1]))
    return out


def med_point(cm, tmp, ds, day, tag):
    """Αποτύπωμα δελτίου στο ZENOBIA: uo ΚΑΙ vo επιφάνειας, ΜΙΑ σταθερή μέρα, ΙΔΙΟ κελί. None αν η μέρα δεν είναι πλήρης."""
    _, la, lo = POINTS[0]
    p, _ = _subset(cm, tmp, 'med-pt-%s.nc' % tag, dataset_id=ds, variables=['uo', 'vo'], minimum_depth=0, maximum_depth=2,
                   start_datetime=day.isoformat() + 'T00:00:00', end_datetime=day.isoformat() + 'T23:59:59', **_tiny(la, lo, 0.13))
    try:
        g = _cell_series(p, ['uo', 'vo'], la, lo)
        if 'uo' not in g['series'] or 'vo' not in g['series']:
            return None
        return fp_vec([iso(t) for t in g['times']], g['series']['uo'], g['series']['vo'], day, tag=g['cell'])
    finally:
        os.remove(p)


def smoc_probe(cm, tmp, om_points, now):
    R = {'rows': []}
    t0 = now.replace(minute=0, second=0, microsecond=0)
    r3 = lambda x: None if x is None else round(x, 3)   # noqa: E731
    for p in om_points[:N_SMOC]:
        row = {'code': p['code'], 'n_total': 0, 'n_eul': 0}
        try:
            c = p['cell'] if None not in p['cell'] else p['ask']      # κέντρο = το κελί που ΕΔΩΣΕ το Open-Meteo
            f, _ = _subset(cm, tmp, 'smoc-%s.nc' % p['code'], dataset_id=SMOC, minimum_depth=0, maximum_depth=1,
                           start_datetime=iso(t0)[:19], end_datetime=iso(t0 + dt.timedelta(hours=36))[:19], **_tiny(c[0], c[1], 0.17))
            try:
                g = _cell_series(f, ['utotal', 'vtotal', 'uo', 'vo'], c[0], c[1])
            finally:
                os.remove(f)
            R['vars'], R['units'] = g['have'], g['units']
            bad = [n for n, u in g['units'].items() if u and u.replace(' ', '') not in ('m/s', 'ms-1', 'ms**-1')]
            if bad:
                raise CurErr('μονάδες SMOC όχι m/s: %s' % ', '.join('%s=%s' % (n, g['units'][n]) for n in bad))
            s, times = g['series'], g['times']
            by = {parse_t(t): (sp, d) for t, sp, d in zip(p['time'], p['speed'], p['dir'])}
            pair = lambda a, b: [None if (x is None or y is None) else (x, y) for x, y in zip(s.get(a) or [None] * len(times), s.get(b) or [None] * len(times))]   # noqa: E731
            tot, eul = pair('utotal', 'vtotal'), pair('uo', 'vo')
            to = [uv(*by.get(t, (None, None)), towards=True) for t in times]
            fr = [uv(*by.get(t, (None, None)), towards=False) for t in times]
            a, n = vec_rms(to, tot)
            b, _ = vec_rms(fr, tot)
            e, ne = vec_rms(to, eul)
            row.update(cell=g['cell'], dist_km=g['dist_km'], n_total=n, n_eul=ne, total_to=r3(a), total_from=r3(b), eul_to=r3(e))
            if n == 0:
                row['note'] = 'καμία κοινή ώρα (οι ώρες του SMOC δεν ταιριάζουν με του Open-Meteo;)'
        except Exception as e:  # noqa: BLE001
            row['note'] = public_err(e, 'smoc')
        R['rows'].append(row)
    return R


def _describe_nc(path, vel=('EWCT', 'NSCT', 'HCSP', 'EWCS', 'NSCS')):
    """Τι έχει ένα αρχείο μετρήσεων: μεταβλητές, μονάδες, ώρες, η τελευταία ΜΗ ΚΕΝΗ τιμή ρεύματος και η τελευταία ώρα με ΚΑΙ
    τις δύο συνιστώσες. Οι σημαίες ποιότητας (QC) καταγράφονται αλλά ΔΕΝ εφαρμόζονται: το «μη κενή» δεν σημαίνει «καλή»."""
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(path) as nc:
        R = {'vars': {k: {'units': str(getattr(v, 'units', '')), 'long_name': str(getattr(v, 'long_name', '')), 'dims': list(v.dimensions)} for k, v in nc.variables.items()},
             'attrs': {k: str(getattr(nc, k))[:80] for k in nc.ncattrs() if re.search(r'platform|drogue|wmo|source|title|license|licence|citation|data_mode|time_coverage', k, re.I)}}
        tn = _nc_coord(nc, 'TIME', 'time')
        if tn is None:
            return R
        tv = nc.variables[tn]
        tt = netCDF4.num2date(tv[:], tv.units, getattr(tv, 'calendar', 'standard'), only_use_cftime_datetimes=False, only_use_python_datetimes=True)
        tt = [x.replace(tzinfo=UTC) for x in np.ma.asarray(tt).ravel().tolist()]
        if tt:
            R['time_first'], R['time_last'] = iso(tt[0]), iso(tt[-1])
        def cnt(n):
            a = np.ma.masked_invalid(np.ma.asarray(nc.variables[n][:], dtype='f8')).reshape(len(tt), -1)
            return ~np.ma.getmaskarray(a)
        have = [n for n in vel if n in nc.variables and nc.variables[n].dimensions and nc.variables[n].dimensions[0] == tv.dimensions[0]]
        R['qc_vars'] = sorted(k for k in nc.variables if k.endswith('_QC') and k[:-3] in have)
        if have and tt:
            ok = np.nonzero(cnt(have[0]).any(axis=1))[0]
            R['last_nonempty_var'] = have[0]
            R['last_nonempty'] = iso(tt[int(ok[-1])]) if len(ok) else 'ΚΑΜΙΑ τιμή'
        if 'EWCT' in have and 'NSCT' in have and tt:
            e, n = cnt('EWCT'), cnt('NSCT')
            if e.shape == n.shape:
                ok = np.nonzero((e & n).any(axis=1))[0]
                R['last_vec'] = iso(tt[int(ok[-1])]) if len(ok) else 'ΚΑΜΙΑ ώρα με πλήρες διάνυσμα'
        return R


def _sample(cm, tmp, ds, name, kind):
    d = os.path.join(tmp, 'smp-' + kind)
    os.makedirs(d, exist_ok=True)
    cm.get(dataset_id=ds, filter='*' + name, output_directory=d, no_directories=True, overwrite=True, disable_progress_bar=True)
    p = os.path.join(d, name)
    if not os.path.exists(p):
        raise CurErr('το αρχείο δεν κατέβηκε')
    try:
        R = _describe_nc(p)
        R.update(file=name, mb=round(os.path.getsize(p) / 1e6, 2))
        return R
    finally:
        os.remove(p)


def insitu_probe(cm, tmp, now):
    out, since = {}, now - dt.timedelta(days=30)
    for prod in INSITU:
        v = out[prod] = {'index': {}, 'samples': {}}
        try:
            v['datasets'] = ds_ids(cm, prod, r'.')
        except Exception as e:  # noqa: BLE001
            v['error'] = public_err(e, 'κατάλογος')
            continue
        best = {}                                   # είδος → (τέλος, dataset, αρχείο)
        for ds in v['datasets']:
            x = v['index'][ds] = {}
            try:
                d = os.path.join(tmp, 'idx-' + re.sub(r'[^A-Za-z0-9_.-]', '_', ds))
                os.makedirs(d, exist_ok=True)
                cm.get(dataset_id=ds, index_parts=True, output_directory=d, no_directories=True, overwrite=True, disable_progress_bar=True)
                rows, files = [], {}
                for f in sorted(os.listdir(d)):
                    if 'history' in f:                          # όλο το αρχείο από το 1986: δεν το διαβάζουμε
                        files[f] = 'παραλείφθηκε'
                        continue
                    with open(os.path.join(d, f), encoding='utf-8', errors='replace') as fh:
                        head, rr = index_rows(fh.read())
                    files[f] = 'UNRECOGNIZED_SCHEMA' if head is None else '%d γραμμές' % len(rr)
                    rows += rr
                    if head is not None:
                        x['cols'] = head
                lev = index_pick(rows, LEVANT, None)
                rec = index_pick(rows, LEVANT, since)
                x.update(files=files, rows=len(rows), lev_cur=sum(1 for r in lev if r['cur']), lev_unknown=sum(1 for r in lev if r['cur'] is None),
                         lev_platforms=len({r['platform'] for r in lev if r['cur']}), lev_recent=sum(1 for r in rec if r['cur']),
                         lev_sample=sorted([r for r in (rec or lev) if r['cur']], key=lambda r: r['end'], reverse=True)[:12])
                med = index_pick(rows, MEDSEA, None)
                is_radar = 'radar' in ds.lower()
                hf = [r for r in med if '_HF_' in r['file']] or (med if is_radar else [])
                if hf:
                    latest = {}
                    for r in hf:
                        if r['platform'] not in latest or r['end'] > latest[r['platform']]['end']:
                            latest[r['platform']] = r
                    x['radar'] = sorted(({'platform': k, 'end': r['end'], 'file': r['file']} for k, r in latest.items()), key=lambda r: r['end'], reverse=True)
                    tot = [r for r in x['radar'] if 'total' in r['file'].lower()]   # ΜΟΝΟ total: radial δεν είναι διάνυσμα ρεύματος
                    if tot and ('radar' not in best or tot[0]['end'] > best['radar'][0]):
                        best['radar'] = (tot[0]['end'], ds, tot[0]['file'])
                dr = [r for r in (lev or med) if r['cur'] and ('_DB_' in r['file'] or '_DC_' in r['file'] or ('drifter' in ds.lower() and '_HF_' not in r['file']))]
                if dr:
                    top = max(dr, key=lambda r: r['end'])
                    if 'drifter' not in best or top['end'] > best['drifter'][0]:
                        best['drifter'] = (top['end'], ds, top['file'])
            except Exception as e:  # noqa: BLE001
                x['error'] = public_err(e, 'ευρετήριο')
        for kind, (_, ds, name) in best.items():
            try:
                v['samples'][kind] = _sample(cm, tmp, ds, name, kind)
            except Exception as e:  # noqa: BLE001
                v['samples'][kind] = {'error': '%s (%s)' % (public_err(e, 'δείγμα'), name)}
    return out


def save(R, out):
    """Γράφει σύνοψη + probe.json ΤΩΡΑ (μετά από κάθε στάδιο και κάθε ανάγνωση): αν το job κοπεί, μένει ό,τι είχε βρεθεί."""
    clean = scrub_obj(R)
    md = summarize(clean)
    with open(os.path.join(out, 'summary.md'), 'w', encoding='utf-8') as f:
        f.write(md)
    with open(os.path.join(out, 'probe.json'), 'w', encoding='utf-8') as f:
        f.write(scrub(json.dumps(clean, ensure_ascii=False, indent=1, default=str)))
    return md


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--days', type=int, default=16)
    ap.add_argument('--watch-min', type=int, default=0)
    ap.add_argument('--every-min', type=int, default=15)
    ap.add_argument('--skip', default='')
    a = ap.parse_args(argv)
    try:
        skip = parse_skip(a.skip)
    except CurErr as e:
        log('ΣΦΑΛΜΑ: %s' % e)
        return 2
    days, watch, every = max(1, min(16, a.days)), max(0, min(WATCH_MAX, a.watch_min)), max(5, min(60, a.every_min))
    import tempfile
    t0, now = time.time(), dt.datetime.now(UTC)
    os.makedirs(a.out, exist_ok=True)
    R = {'now': iso(now), 'notes': [], 'skip': sorted(skip), 'om': {'days': None, 'tried': []}}
    pts = []
    if 'om' not in skip:
        for d in sorted({days, 10, 8, 7}, reverse=True):            # η τεκμηρίωση δίνει αντιφατικό μέγιστο· από το μεγαλύτερο προς τα κάτω
            if d > days:
                continue
            try:
                got, host = om_fetch(POINTS, d, now)
                n = usable(got)
                if n == 0:                                           # έγκυρο JSON χωρίς καμία τιμή ΔΕΝ είναι επιτυχία: δοκιμάζουμε μικρότερο ορίζοντα
                    R['om']['tried'].append('%d μέρες → απάντηση χωρίς καμία τιμή ρεύματος' % d)
                    continue
                pts = got
                R['om'].update(host=host, days=d, usable=n, points=[{k: v for k, v in p.items() if k not in ('time', 'speed', 'dir')} for p in got])
                break
            except Exception as e:  # noqa: BLE001
                R['om']['tried'].append('%d μέρες → %s' % (d, public_err(e, 'Open-Meteo')))
        try:
            R['om']['meta'] = om_meta()
        except Exception as e:  # noqa: BLE001
            R['notes'].append('Open-Meteo metadata (όνομα-υπόθεση %s): %s' % (OM_META, public_err(e, 'meta')))
    save(R, a.out)
    cm = None
    if not {'med', 'smoc', 'insitu'} <= skip:
        try:
            import copernicusmarine as cm
            quiet_toolbox()
        except Exception as e:  # noqa: BLE001
            R['notes'].append('Το εργαλείο Copernicus δεν φορτώθηκε (%s).' % public_err(e, 'import'))
    with tempfile.TemporaryDirectory() as tmp:
        if cm and 'med' not in skip:
            R['med'] = med_probe(cm, tmp, now, R['notes'])
            save(R, a.out)
            try:
                R['med2d'] = med_surface(cm, tmp, now, R['med'].get('datasets') or list(MED_FALLBACK))
            except Exception as e:  # noqa: BLE001 — ό,τι κι αν γίνει εδώ, οι επόμενες ενότητες τρέχουν
                R['med2d'] = {'error': public_err(e, 'επιφάνεια 2D')}
            save(R, a.out)
        if cm and 'smoc' not in skip:
            try:
                R['smoc'] = smoc_probe(cm, tmp, pts, now) if pts else {'error': 'δεν υπάρχουν τιμές Open-Meteo για σύγκριση', 'rows': []}
            except Exception as e:  # noqa: BLE001
                R['smoc'] = {'error': public_err(e, 'smoc'), 'rows': []}
            save(R, a.out)
        if cm and 'insitu' not in skip:
            R['insitu'] = insitu_probe(cm, tmp, now)
            save(R, a.out)
        if watch:
            ds = (R.get('med') or {}).get('dataset') or MED_FALLBACK[0]
            do_om, do_med = 'om' not in skip, bool(cm) and 'med' not in skip
            ticks, fail, end = [], {'om': 0, 'med': 0}, time.time() + watch * 60
            day = (now + dt.timedelta(days=2)).date()          # σταθερή μέρα-στόχος: ίδιες ώρες σε κάθε ανάγνωση, και μετά τα μεσάνυχτα
            W = R['watch'] = {'every': every, 'day': day.isoformat(), 'ticks': ticks}
            while True:
                tn, fp = dt.datetime.now(UTC), {}
                if do_om:
                    try:
                        one, _ = om_fetch(POINTS[:1], 4, tn)
                        fp['om'] = fp_vec(one[0]['time'], one[0]['speed'], one[0]['dir'], day, tag=one[0]['cell'])
                    except Exception:  # noqa: BLE001
                        fp['om'] = None
                    fail['om'] += fp['om'] is None
                if do_med:
                    try:
                        fp['med'] = med_point(cm, tmp, ds, day, str(len(ticks)))
                    except Exception:  # noqa: BLE001
                        fp['med'] = None
                    fail['med'] += fp['med'] is None
                ticks.append((iso(tn), fp))
                W.update(om_state=watch_state(ticks, 'om') if do_om else 'SKIPPED', med_state=watch_state(ticks, 'med') if do_med else 'SKIPPED',
                         om_changes=changes(ticks, 'om'), med_changes=changes(ticks, 'med'), om_failed=fail['om'], med_failed=fail['med'])
                R['seconds'] = round(time.time() - t0)
                save(R, a.out)
                log('ανάγνωση %d · %s · %s' % (len(ticks), iso(tn), json.dumps(fp)))
                if time.time() + every * 60 > end:
                    break
                time.sleep(every * 60)
    R['seconds'] = round(time.time() - t0)
    log(save(R, a.out))
    st = status(R)
    return 0 if any(st.get(k) in ('OK', 'PARTIAL') for k in ('om', 'med')) else 2


if __name__ == '__main__':
    sys.exit(main())
