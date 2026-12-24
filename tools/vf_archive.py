#!/usr/bin/env python3
"""Alkyon · m-vf-archive · ΑΝΤΙΓΡΑΦΟ των πινάκων vf_* σε ιδιωτικό κάδο R2 (Dinos 24/12/2026 03:36 «Α», 03:47 «Ναι» στο branch και στο νέο workflow).

Brief: claude/alkyon-m-vf-archive-brief-2026-12-24.md (v2). ΜΟΝΟ ανάγνωση της βάσης: αυτό το αρχείο δεν έχει εντολή που γράφει ή σβήνει εκεί.
Τρία ΧΩΡΙΣΤΑ βήματα, σε χωριστές διεργασίες, ώστε ο κωδικός της βάσης και το κλειδί του κάδου να μη βρεθούν ποτέ στην ίδια διεργασία:
  export   βλέπει ΜΟΝΟ τον κωδικό του ρόλου vf_reader. Διαβάζει τη βάση σε ΜΙΑ συναλλαγή (ίδια στιγμή για όλα) και γράφει τα κομμάτια
           σε προσωρινό φάκελο, μαζί με plan.json. Δεν ξέρει τον κάδο. (λειτουργία «dry» = μόνο αυτό)
  publish  βλέπει ΜΟΝΟ το κλειδί του κάδου. Ελέγχει ξανά ό,τι έγραψε το export και ανεβάζει ό,τι δεν υπάρχει ήδη.
  verify   βλέπει ΜΟΝΟ το κλειδί του κάδου. Ξανακατεβάζει αντικείμενα του νεότερου μητρώου και ελέγχει αποτύπωμα και πλήθος γραμμών.

Τα bytes των αρχείων τα βγάζει Η ΙΔΙΑ Η ΒΑΣΗ (COPY … CSV, NULL = \\N, UTC, ISO): εδώ δεν μετατρέπεται καμία τιμή. Το Python κόβει μόνο
το ρεύμα σε κομμάτια (μέρα / μοντέλο / πηγή) πάνω στα όρια των εγγραφών, χωρίς να αγγίζει τα bytes τους.
Η βάση διαβάζεται με το psql του συστήματος (όχι με πακέτο του pip): ο κωδικός της βάσης δεν φτάνει ποτέ σε κώδικα τρίτων.

Κανόνες του κάδου:
  - Κάθε εγγραφή είναι «μόνο αν δεν υπάρχει». Τίποτα δεν πατιέται, τίποτα δεν σβήνεται: δεν υπάρχει κώδικας για κανένα από τα δύο.
  - Το όνομα ενός αντικειμένου περιέχει το sha256 των ασυμπίεστων δεδομένων του. Αν το κομμάτι αλλάξει (νέα ver, COR), βγαίνει ΝΕΟ αντικείμενο.
  - Αν το αντικείμενο υπάρχει ήδη (απάντηση «υπάρχει» ή «κλειδωμένο»), ξανακατεβαίνει και ελέγχεται πριν μετρηθεί ως επιτυχία.
  - Το μητρώο (manifest) είναι ΠΛΗΡΗΣ κατάλογος όλου του αρχείου και γράφεται ΤΕΛΕΥΤΑΙΟ, μόνο αφού επαληθευτούν όλα.
    Αποτυχημένη εκτέλεση αφήνει έγκυρο το προηγούμενο μητρώο. Κάθε μητρώο γράφει το αποτύπωμα του προηγούμενου (αλυσίδα).
  - Κομμάτι που μπορεί ακόμη να αλλάξει (σημερινά runs, πρόσφατες μετρήσεις) αντιγράφεται από την πρώτη μέρα, με σήμανση provisional.

Δημόσια (log, σύνοψη) φαίνονται ΜΟΝΟ πλήθη και μεγέθη: ποτέ σταθμός, τιμή, κείμενο ξένου σφάλματος ή traceback.

Χρήση: python3 tools/vf_archive.py export  --stage DIR [--scope recent|full]
       python3 tools/vf_archive.py publish --stage DIR [--init]
       python3 tools/vf_archive.py verify  --out DIR [--sample N]
"""
import sys, os, re, io, csv, json, gzip, base64, shutil, hashlib, argparse, subprocess, datetime as dt

SCHEMA = 'alkyon-vf-archive/1'
BUCKET = 'alkyon-vf-archive'
PREFIX = 'v1/'
UTC = dt.timezone.utc
R2_ENV = ('R2_VF_ACCESS_KEY_ID', 'R2_VF_SECRET_ACCESS_KEY', 'CLOUDFLARE_ACCOUNT_ID')
PG_SECRET = 'VF_READER_PASSWORD'
# η αρχή πιστοποίησης «Supabase Root 2021 CA» (λήγει 26/4/2031), όπως την κατέβασε ο Dinos από τον πίνακα του Supabase 24/12/2026
CA_SHA256 = '700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7'
TABLES = ('vf_fc', 'vf_models', 'vf_obs', 'vf_points', 'vf_runs', 'vf_stations')      # οι ΜΟΝΟΙ πίνακες που επιτρέπεται να διαβάζει ο ρόλος
STRICT_SCHEMAS = ('public', 'auth', 'storage', 'vault')                               # εδώ ο ρόλος δεν πρέπει να διαβάζει τίποτε άλλο
RECENT_DAYS = 7                                 # κάθε ανάγνωση μετρά στην κίνηση της βάσης (Supabase Free: 5 GB τον μήνα)· ό,τι αλλάξει αργότερα το πιάνει η πλήρης ανάγνωση (full)
FC_SETTLE_H = 24                                # run «κλειστό»: ok, ή τελευταία προσπάθεια πριν από τόσες ώρες, ΚΑΙ η μέρα του έκλεισε πριν από τόσες
OBS_SETTLE_H = 48
MAX_PART_BYTES = 400 * 1000 * 1000              # ασυμπίεστα, ανά κομμάτι
MAX_PARTS = 40000
MAX_STDERR = 2000
CSV_OPTS = "with (format csv, header, null '\\N')"
SRC_RX = re.compile(r'[A-Za-z0-9_-]{1,20}')
HEX_RX = re.compile(r'[0-9a-f]{64}')
DAY_RX = re.compile(r'[0-9]{4}-[0-9]{2}-[0-9]{2}')
RUN_RX = re.compile(r'[0-9]{8}T[0-9]{6}Z-[0-9]{1,20}-[0-9]{1,4}')
PID_RX = re.compile(r'(fc/[0-9]{4}-[0-9]{2}-[0-9]{2}/m[0-9]{3,5}|runs/[0-9]{4}-[0-9]{2}-[0-9]{2}|obs/[0-9]{4}-[0-9]{2}-[0-9]{2}/[A-Za-z0-9_-]{1,20}|ref/[a-z0-9_-]{1,30})')
KEY_RX = re.compile(r'v1/[a-z0-9/_.-]{1,160}')
HOST_RX = re.compile(r'[a-z0-9][a-z0-9.-]{1,120}\.supabase\.(co|com)')
USER_RX = re.compile(r'vf_reader(\.[a-z0-9]{10,40})?')
SQLSTATE_RX = re.compile(r'ERROR:\s+([0-9A-Z]{5})\s*$', re.M)
# αποτυχία ΣΥΝΔΕΣΗΣ (psql 2): από το κείμενο του psql βγαίνει μόνο ΜΙΑ δική μας ετικέτα, ποτέ το ίδιο το κείμενο
CONN_LABELS = (('certificate', 'tls'), ('SSL', 'tls'), ('password authentication', 'auth'), ('SASL', 'auth'), ('enant', 'tenant'), ('not permitted to log in', 'login'),
               ('too many connections', 'connections'), ('connection limit', 'connections'), ('translate host name', 'dns'), ('timeout', 'timeout'), ('timed out', 'timeout'),
               ('refused', 'refused'), ('unreachable', 'network'))
PRIV_STATE = 'VF001'                            # δικός μας κωδικός: ο ρόλος έχει περισσότερα δικαιώματα από όσα πρέπει
OBS_DIR = {'METAR': 'obs-metar', 'DoM': 'obs-tm'}      # οι μετρήσεις του Τμήματος Μετεωρολογίας σε ΔΙΚΟ τους φάκελο: αν δεν δοθεί άδεια, βγαίνουν χωριστά

# Τι σημαίνουν τα δεδομένα. Γράφεται στον κάδο ως ref/schema.<sha>.json. Ό,τι δεν προκύπτει από τον κώδικα του συλλέκτη ή από το SQL
# γράφεται «άγνωστο», όχι υπόθεση. (Το «Κύμα» το ελέγχει πριν από την πρώτη εγγραφή.)
COLUMNS_DOC = {
    # κάθε στήλη των 6 πινάκων έχει γραμμή εδώ· το tests/sql/vf-archive.test.py το ελέγχει απέναντι στον κατάλογο της βάσης
    'vf_points.id': 'αριθμός σημείου (σε αυτόν δείχνει το vf_fc.point_id)',
    'vf_points.code': 'σύντομο όνομα σημείου',
    'vf_points.name': 'περιγραφή / τοποθεσία',
    'vf_points.lat': 'γεωγραφικό πλάτος που ζητείται από το API, μοίρες',
    'vf_points.lon': 'γεωγραφικό μήκος που ζητείται από το API, μοίρες',
    'vf_points.kind': 'station (έχει σταθμό μετρήσεων) · sea (σημείο στη θάλασσα) · grid (κόμβος πλέγματος κύματος)',
    'vf_points.station': 'ο σταθμός του σημείου = vf_obs.station· NULL αν δεν έχει',
    'vf_points.wave': 'true για kind = sea και grid· sea: ζητούνται άνεμος και κύμα, grid: μόνο ύψος κύματος',
    'vf_points.holdout': 'άγνωστο: ο συλλέκτης δεν το γράφει (μένει false) και κανένας κώδικας δεν το διαβάζει ως 24/12/2026',
    'vf_points.active': 'άγνωστο: ο συλλέκτης δεν τη γράφει ούτε τη διαβάζει ως 24/12/2026',
    'vf_models.id': 'αριθμός μοντέλου (σε αυτόν δείχνει το vf_runs.model_id· είναι και στο κλειδί fc/…/m<id>)',
    'vf_models.code': 'όνομα μοντέλου όπως το δέχεται το Open-Meteo· <μοντέλο>@grid = ψευδο-μοντέλο πλέγματος',
    'vf_models.kind': 'wind · wave',
    'vf_models.mode': 'run (ρητό run μοντέλου) · est (run με εκτιμώμενη ταυτότητα, κύμα) · product (στιγμιότυπο μείγματος, όχι run)',
    'vf_models.horizon_h': 'ανώτατο όριο ορίζοντα σε ώρες· ο πραγματικός μιας σειράς = (n_exp − 1) × step_min λεπτά',
    'vf_models.parent_id': 'για ψευδο-μοντέλο πλέγματος: το μοντέλο από το οποίο προέρχεται· αλλιώς NULL',
    'vf_models.active': 'άγνωστο: ο συλλέκτης δεν τη γράφει ούτε τη διαβάζει ως 24/12/2026',
    'vf_runs.id': 'αριθμός run (σε αυτόν δείχνει το vf_fc.run_id)',
    'vf_runs.model_id': 'vf_models.id',
    'vf_runs.run_utc': 'ώρα αρχικοποίησης του run. ΟΧΙ για mode = product: βλ. rules.product_runs',
    'vf_runs.available_utc': 'πότε έγινε διαθέσιμο το run κατά το Open-Meteo· NULL για product',
    'vf_runs.data_end_utc': 'τέλος των δεδομένων του run, ΑΠΟΚΛΕΙΣΤΙΚΟ όριο (η ώρα αυτή δεν περιέχεται)· NULL όταν δεν δόθηκε',
    'vf_runs.retrieved_utc': 'πότε λήφθηκε η ΠΡΩΤΗ αποθηκευμένη σειρά του run· NULL αν καμία',
    'vf_runs.first_attempt_utc': 'πρώτη προσπάθεια λήψης',
    'vf_runs.last_attempt_utc': 'τελευταία προσπάθεια λήψης',
    'vf_runs.collector': 'έκδοση του συλλέκτη στην ΠΡΩΤΗ προσπάθεια του run (δεν αλλάζει σε επανάληψη)',
    'vf_runs.status': 'ok · partial · failed',
    'vf_runs.ident': 'exact = όλες οι σειρές από Single Runs · estimated = από Forecast / Marine API · mixed · product · NULL = καμία σειρά ακόμη',
    'vf_runs.n_points': 'πόσα σημεία έχουν την υποχρεωτική μεταβλητή (var 1 για άνεμο, 10 για κύμα) με n_valid ≥ 90% του n_exp· σημείο με ελλιπέστερη σειρά δεν μετριέται',
    'vf_runs.info': 'JSON του συλλέκτη (τι έλειψε, τι δεν καλύπτεται, σφάλματα)',
    'vf_fc.run_id': 'vf_runs.id',
    'vf_fc.point_id': 'vf_points.id',
    'vf_fc.var': 'κωδικός μεταβλητής: βλ. vf_fc.var πιο πάνω',
    'vf_fc.ver': 'έκδοση της σειράς, από 1: βλ. reading.versions',
    'vf_fc.t0': 'ώρα ισχύος της πρώτης τιμής του vals',
    'vf_fc.step_min': 'λεπτά ανάμεσα σε διαδοχικές τιμές του vals',
    'vf_fc.vals': 'οι τιμές, ακέραιοι: kn × 10, hPa × 10, s × 10, cm για ύψη, μοίρες για διευθύνσεις (ανά var). NULL = λείπει ή απορρίφθηκε ως μη έγκυρη, ποτέ 0. Βλ. example και rules.vals_length',
    'vf_fc.n_valid': 'πόσες τιμές του vals δεν είναι NULL',
    'vf_fc.n_exp': 'πόσες τιμές έπρεπε να έχει η σειρά (από το πραγματικό μήκος του run)',
    'vf_fc.api': 's = Single Runs (ρητό run) · f = Forecast / Marine API',
    'vf_fc.cell_lat': 'πλάτος του κελιού του μοντέλου που επέστρεψε το API',
    'vf_fc.cell_lon': 'μήκος του κελιού του μοντέλου που επέστρεψε το API',
    'vf_fc.cell_sel': 'land / sea: η επιλογή κελιού που ζητήθηκε',
    'vf_fc.retrieved_utc': 'πότε λήφθηκε αυτή η έκδοση της σειράς',
    'vf_stations.code': 'κωδικός σταθμού = vf_obs.station',
    'vf_stations.src': 'πηγή: METAR · DoM',
    'vf_stations.loc': 'αριθμός θέσης, από 1: νέος αριθμός μόνο όταν η θέση που δίνει η πηγή απέχει πάνω από 0,003° από κάθε γνωστή θέση του σταθμού· αν γυρίσει σε παλιά θέση ξαναπαίρνει τον παλιό αριθμό (δεν είναι χρονολογική σειρά)',
    'vf_stations.name': 'όνομα όπως το δίνει η πηγή (για το Τμήμα Μετεωρολογίας γράφεται ο κωδικός του σταθμού)',
    'vf_stations.lat': 'πλάτος κατά την πηγή, μοίρες',
    'vf_stations.lon': 'μήκος κατά την πηγή, μοίρες',
    'vf_stations.elev': 'υψόμετρο κατά την πηγή, m· NULL αν δεν δίνεται',
    'vf_stations.first_seen_utc': 'πότε είδαμε πρώτη φορά αυτή τη θέση του σταθμού',
    'vf_stations.colocated_with': 'άλλος σταθμός στην ίδια θέση / με το ίδιο όργανο (π.χ. METAR και Τμήμα στο ίδιο αεροδρόμιο)· συμπληρώνεται με το χέρι, NULL αν όχι',
    'vf_obs.station': 'κωδικός σταθμού',
    'vf_obs.t': 'ώρα παρατήρησης (UTC)· για METAR, αν λείπει, η ώρα του δελτίου',
    'vf_obs.src': 'πηγή: METAR · DoM',
    'vf_obs.sensor': "αισθητήρας μέσα στον σταθμό· '' όταν είναι ένας",
    'vf_obs.rtype': 'METAR · SPECI · DoM',
    'vf_obs.ws': 'ταχύτητα ανέμου, kn × 10',
    'vf_obs.wd': 'διεύθυνση ανέμου, μοίρες· NULL με wd_vrb = true σημαίνει μεταβλητή',
    'vf_obs.wd_vrb': 'true = το δελτίο έγραψε μεταβλητή διεύθυνση (VRB)',
    'vf_obs.wg': 'ριπή, kn × 10· NULL = το δελτίο δεν έχει ριπή, ΟΧΙ μηδενική ριπή',
    'vf_obs.pres': 'πίεση, hPa × 10· ο τύπος της στο pres_type',
    'vf_obs.pres_type': 'slp ή qnh από METAR (προτιμάται το slp όταν υπάρχει) · msl, qnh ή station από το Τμήμα Μετεωρολογίας (κατά το όνομα της μέτρησης) · NULL = χωρίς πίεση',
    'vf_obs.report_utc': 'ώρα έκδοσης του δελτίου κατά την πηγή (METAR)· NULL αν δεν δίνεται και πάντα NULL για το Τμήμα',
    'vf_obs.receipt_utc': 'πότε παρέλαβε το δελτίο ο πάροχος (METAR) = πότε ήταν πραγματικά διαθέσιμο· NULL για το Τμήμα, για METAR χωρίς ή με ασυνεπή ώρα παραλαβής, και για γραμμές πριν από τις 21/12/2026',
    'vf_obs.receipt_seen_utc': 'NULL = η ώρα παραλαβής ήρθε μαζί με το δελτίο· αλλιώς πότε τη μάθαμε εκ των υστέρων',
    'vf_obs.retrieved_utc': 'πότε το πήραμε εμείς πρώτη φορά (δεν αλλάζει)',
    'vf_obs.updated_utc': 'πότε αντικαταστάθηκε τελευταία η ενεργή τιμή από διορθωμένο δελτίο (COR)· NULL αν ποτέ. Δεν αλλάζει όταν προστίθεται εγγραφή στο hist ή συμπληρώνεται το receipt_utc',
    'vf_obs.is_cor': 'true = η ενεργή τιμή προέρχεται από διορθωμένο δελτίο (COR)',
    'vf_obs.cor_n': 'πόσες φορές αντικαταστάθηκε η ενεργή τιμή από διορθωμένο δελτίο, ως 5· is_cor = true με cor_n = 0 σημαίνει ότι το πρώτο που πήραμε ήταν ήδη διορθωμένο',
    'vf_obs.rep': 'πόσες ΣΥΝΕΧΟΜΕΝΕΣ προηγούμενες μετρήσεις του ίδιου αισθητήρα, στην ίδια θέση (loc) και χωρίς κενό πάνω από 3 ώρες, είχαν ακριβώς τον ίδιο άνεμο (ws, wd, wd_vrb). 0 = άλλαξε, πρώτη μέτρηση, κενό, άλλη θέση ή γραμμή πριν από τις 21/12/2026. Ένδειξη κολλημένου οργάνου· δεν απορρίπτει τίποτα',
    'vf_obs.hist': 'JSON· applied = true: τιμή που ήταν ενεργή και αντικαταστάθηκε (from / until)· applied = false: διόρθωση που είδαμε αλλά ΔΕΝ έγινε ενεργή (seen, amb)· NULL αν καμία',
    'vf_obs.loc': 'αριθμός θέσης του σταθμού τη στιγμή της μέτρησης: ένωση με vf_stations στα (code, src, loc)· NULL όταν η πηγή δεν έδωσε θέση',
    'vf_obs.raw': 'το δελτίο METAR όπως ήρθε, ως 400 χαρακτήρες· NULL για το Τμήμα Μετεωρολογίας και όταν η πηγή δεν έδωσε κείμενο',
}

SCHEMA_DOC = {
    'schema': SCHEMA,
    'what': 'Αντίγραφο των πινάκων vf_* του Alkyon (επαλήθευση προγνώσεων ανέμου / κύματος). Κάθε αρχείο είναι η έξοδος του COPY της Postgres, αυτούσια.',
    'format': {
        'file': 'CSV σε gzip, UTF-8, με κεφαλίδα· γραμμές στη σειρά του πρωτεύοντος κλειδιού (κείμενο με σειρά bytes, COLLATE "C")',
        'null': 'πεδίο \\N χωρίς εισαγωγικά = NULL · κενό πεδίο = κενό κείμενο · "\\N" ΜΕ εισαγωγικά = το κείμενο \\N. Ένας απλός αναγνώστης CSV δεν ξεχωρίζει το τρίτο από το πρώτο.',
        'time': 'timestamptz σε UTC, μορφή ISO της Postgres (π.χ. 2026-12-21 21:06:00+00)',
        'array': 'πίνακας τιμών όπως τον γράφει η Postgres, π.χ. {12,NULL,15}· NULL μέσα στον πίνακα = λείπει η τιμή (ποτέ 0)',
        'float': 'real / double με extra_float_digits = 1 (η συντομότερη μορφή που ξαναδίνει ακριβώς τον ίδιο αριθμό)',
        'name': '…<sha256>.csv.gz όπου sha256 = αποτύπωμα των ΑΣΥΜΠΙΕΣΤΩΝ bytes. Το gzip μπορεί να διαφέρει από έκδοση σε έκδοση· το ασυμπίεστο όχι.',
    },
    'layout': {
        'όλα τα κλειδιά': 'αρχίζουν με v1/ · <sha> = 64 δεκαεξαδικά ψηφία (βλ. format.name)',
        'v1/fc/ΕΕΕΕ/ΜΜ/ΗΗ/m<id>.<sha>.csv.gz': 'γραμμές του vf_fc για τα runs ενός μοντέλου με run_utc εκείνη τη μέρα (UTC). <id> = vf_models.id με τουλάχιστον 3 ψηφία (m007). '
                                               'Το όνομα του μοντέλου ΔΕΝ είναι στο κλειδί: είναι στο μητρώο και στο ref/vf_models.',
        'v1/runs/ΕΕΕΕ/ΜΜ/ΗΗ/runs.<sha>.csv.gz': 'γραμμές του vf_runs με run_utc εκείνη τη μέρα (UTC), όλα τα μοντέλα',
        'v1/obs-metar/ΕΕΕΕ/ΜΜ/ΗΗ/obs.<sha>.csv.gz': 'γραμμές του vf_obs με src = METAR και ώρα παρατήρησης t εκείνη τη μέρα (UTC)',
        'v1/obs-tm/ΕΕΕΕ/ΜΜ/ΗΗ/obs.<sha>.csv.gz': 'το ίδιο για src = DoM (Τμήμα Μετεωρολογίας Κύπρου). Άλλη πηγή, αν εμφανιστεί, πάει σε obs-<όνομα πηγής με πεζά, ό,τι δεν είναι γράμμα ή ψηφίο γίνεται «-»>.',
        'v1/ref/vf_points.<sha>.csv.gz, v1/ref/vf_models.…, v1/ref/vf_stations.…': 'ολόκληρος ο πίνακας όπως ήταν στη στιγμή του μητρώου',
        'v1/ref/cat-columns.…, v1/ref/cat-constraints.…, v1/ref/cat-indexes.…': 'στήλες, περιορισμοί και ευρετήρια των 6 πινάκων, από τον κατάλογο της βάσης (ισοδύναμο του DDL)',
        'v1/ref/schema.<sha>.json': 'αυτό το κείμενο (χωρίς gzip)',
        'v1/manifest/h<8 ψηφία>.json.gz': 'πλήρης κατάλογος: για κάθε κομμάτι το τρέχον αντικείμενο και όσα το προηγήθηκαν. Ο αριθμός είναι η θέση του μητρώου στην αλυσίδα (1, 2, 3 …), όχι ώρα.',
    },
    'reading': {
        'current': 'Πάρε το ΝΕΟΤΕΡΟ μητρώο (το μεγαλύτερο όνομα κάτω από manifest/). Για κάθε κομμάτι, entries[…].key είναι το τρέχον αρχείο· older = τι ξέραμε παλιότερα.',
        'provisional': 'provisional = true: το κομμάτι μπορεί ακόμη να αλλάξει (run που δεν έκλεισε, μέρα μετρήσεων νεότερη από %d ώρες). Μην το χρησιμοποιείς για τελική σύγκριση.' % OBS_SETTLE_H,
        'valid_time': 'vf_fc: ώρα ισχύος της i-οστής τιμής (i από 0) = t0 + i × step_min λεπτά',
        'versions': 'vf_fc.ver: σειρά που γράφτηκε δεν αλλάζει· μεταγενέστερη λήψη γράφεται ως ver + 1 με δικό της retrieved_utc. Η μεγαλύτερη ver μόνη της ΔΕΝ αρκεί: '
                    'για «τι ήταν γνωστό τη στιγμή Τ», για κάθε ώρα ισχύος πάρε την πρώτη έκδοση που την έχει με retrieved_utc ≤ Τ.',
        'obs_history': 'vf_obs: retrieved_utc = πρώτη παραλαβή (δεν αλλάζει)· updated_utc, is_cor, cor_n = διορθώσεις (COR) της ενεργής τιμής· hist = προηγούμενες ενεργές τιμές ΚΑΙ διορθώσεις που δεν εφαρμόστηκαν (βλ. columns)· loc = αριθμός θέσης του σταθμού (vf_stations.loc).',
    },
    'vf_fc.var': {
        '1': 'ταχύτητα ανέμου, kn × 10', '2': 'διεύθυνση ανέμου, μοίρες', '3': 'ριπή, kn × 10', '4': 'πίεση στη στάθμη θάλασσας (pressure_msl), hPa × 10',
        '10': 'ύψος κύματος, cm', '11': 'διεύθυνση κύματος, μοίρες', '12': 'περίοδος κύματος, s × 10',
        '13': 'ύψος κύματος ανέμου, cm', '14': 'διεύθυνση κύματος ανέμου, μοίρες', '15': 'περίοδος κύματος ανέμου, s × 10',
        '16': 'ύψος swell, cm', '17': 'διεύθυνση swell, μοίρες', '18': 'περίοδος swell, s × 10',
    },
    'vf_fc': {'api': 's = Single Runs (ρητό run) · f = Forecast / Marine API', 'cell_lat, cell_lon': 'το κελί του μοντέλου που επέστρεψε το API',
              'cell_sel': 'land / sea: η επιλογή κελιού που ζητήθηκε', 'n_valid / n_exp': 'πόσες τιμές υπάρχουν / πόσες έπρεπε'},
    'vf_runs': {'status': 'ok · partial · failed', 'ident': 'exact = όλες οι σειρές από Single Runs · estimated = από Forecast / Marine API · mixed · product = στιγμιότυπο της εφαρμογής, όχι run',
                'collector': 'έκδοση του συλλέκτη που έγραψε το run', 'info': 'JSON του συλλέκτη (miss, nocover, err …)'},
    'vf_models': {'mode': 'run · est (run με εκτιμώμενη ταυτότητα, κύμα) · product', 'parent_id': 'ψευδο-μοντέλο πλέγματος (<μοντέλο>@grid) → το μοντέλο από το οποίο προέρχεται'},
    'vf_points': {'kind': 'station · sea · grid'},
    'vf_obs': {'ws, wg': 'kn × 10 (wg NULL = το δελτίο δεν έχει ριπή, ΟΧΙ μηδενική ριπή)', 'wd': 'μοίρες (NULL με wd_vrb = μεταβλητή)', 'pres': 'hPa × 10, με τον τύπο της στο pres_type',
               'rtype': 'METAR · SPECI · DoM', 't': 'ώρα παρατήρησης', 'raw': 'το δελτίο METAR, ως 400 χαρακτήρες· NULL για το Τμήμα Μετεωρολογίας', 'sensor': "αισθητήρας μέσα στον σταθμό ('' όταν είναι ένας)"},
    'columns': COLUMNS_DOC,
    'requested': {
        'άνεμος προγνώσεων': 'ο συλλέκτης ζητά από το Open-Meteo wind_speed_10m, wind_direction_10m, wind_gusts_10m με wind_speed_unit=kn, και pressure_msl: άνεμος στα 10 m, σε κόμβους',
        'κύμα': 'wave_height, wave_direction, wave_period, wind_wave_height / _direction / _period, swell_wave_height / _direction / _period του Open-Meteo Marine',
        'άνεμος Τμήματος Μετεωρολογίας': 'κρατιούνται μόνο οι μετρήσεις με ετικέτα «(10m)»· m/s × 1,94384 και km/h ÷ 1,852 γίνονται κόμβοι, οι κόμβοι μένουν, άλλη μονάδα ή τιμή από 200 kn και πάνω απορρίπτεται· η ώρα της πηγής είναι τοπική Κύπρου και γράφεται στο t σε UTC',
        'πίεση μετρήσεων (METAR, Τμήμα)': 'τιμή έξω από 940–1070 hPa γράφεται NULL· στις προγνώσεις (var 4) δεν υπάρχει τέτοιο όριο',
    },
    'rules': {
        'product_runs': 'vf_models.mode = product (στιγμιότυπο του μείγματος που δείχνει η εφαρμογή): το run_utc ΔΕΝ είναι run μοντέλου. Είναι η ώρα λήψης στρογγυλεμένη προς τα κάτω σε 3 ώρες. '
                        'available_utc = NULL. Όποιος τα διαβάσει ως runs βγάζει λάθος ορίζοντες.',
        'available_utc': 'υπάρχει για mode = run και mode = est (last_run_availability_time του Open-Meteo)· NULL μόνο για product',
        'grid': 'ψευδο-μοντέλο πλέγματος (code <μοντέλο>@grid, parent_id = το μοντέλο): γράφει ΜΟΝΟ var 10 (ύψος κύματος), σε σημεία με kind = grid',
        'step_min': 'το βήμα το δίνει το Open-Meteo ανά μοντέλο (για product είναι 60)· ο ορίζοντας διαφέρει ανά μοντέλο και run: διάβαζε πάντα το step_min και το n_exp της γραμμής, μην τα υποθέτεις',
        'vals_length': 'τα NULL στο τέλος του vals κόβονται πριν γραφτεί: μήκος μικρότερο από n_exp σημαίνει ότι οι τελευταίες ώρες έλειπαν',
        'obs_series': 'μία σειρά μετρήσεων = (station, src, sensor). Το ίδιο αεροδρόμιο μπορεί να έχει METAR (src = METAR, sensor κενό) ΚΑΙ αισθητήρα διαδρόμου του Τμήματος '
                      '(src = DoM, sensor όχι κενό): όποιος πάρει όλες τις γραμμές ενός station τις μετρά διπλά. Βλ. και vf_stations.colocated_with.',
        'points_without_obs': 'ένα σημείο με kind = station μπορεί να μην έχει καμία γραμμή στο vf_obs (αιτία άγνωστη)',
        'names': 'ονόματα και θέσεις σταθμών: στο ref/vf_stations και ref/vf_points αυτού του κάδου, όχι εδώ',
    },
    'example': {
        'πρόγνωση': 'γραμμή vf_fc με var = 1, t0 = 2026-12-21 00:00:00+00, step_min = 60, vals = {52,NULL,131}: άνεμος 5,2 kn στις 00:00 UTC, άγνωστος στη 01:00, 13,1 kn στις 02:00',
        'κύμα': 'var = 10, vals = {85}: ύψος κύματος 0,85 m στην ώρα t0',
        'μέτρηση': 'γραμμή vf_obs με ws = 104, wd = 250, wg = \\N, pres = 10132, pres_type = qnh: άνεμος 10,4 kn από 250°, το δελτίο δεν έδωσε ριπή, QNH 1013,2 hPa',
    },
    'unknown': {
        'χρόνος μέσου όρου ανέμου, σταθμοί Τμήματος Μετεωρολογίας (DoM)': 'άγνωστο (το ύψος είναι 10 m κατά την ετικέτα της πηγής· το πραγματικό ύψος κάθε ιστού δεν ελέγχθηκε)',
        'ύψος αισθητήρα METAR': 'άγνωστο εδώ (σύμβαση ICAO: 10 m, μέσος όρος 10 λεπτών· δεν ελέγχθηκε ανά αεροδρόμιο)',
        'ποιο ύψος κύματος (σημαντικό ή άλλο)': 'άγνωστο εδώ: όπως το δίνει το Open-Meteo Marine για κάθε μοντέλο',
        'έκδοση κύκλου του μοντέλου πίσω από κάθε run': 'άγνωστο: το Open-Meteo δεν τη δίνει',
    },
    'sources': {
        'προγνώσεις (vf_fc, vf_runs)': {'from': 'Open-Meteo (Forecast, Single Runs, Marine API)', 'licence': 'άγνωστο εδώ: ισχύουν οι όροι του εμπορικού πλάνου Open-Meteo και των μοντέλων πίσω του· να ελεγχθούν πριν από κάθε αναδημοσίευση'},
        'METAR': {'from': 'aviationweather.gov (API δεδομένων), αεροδρόμια Κύπρου', 'licence': 'άγνωστο εδώ: να ελεγχθεί πριν από κάθε αναδημοσίευση'},
        'DoM': {'from': 'Τμήμα Μετεωρολογίας Κύπρου, dom.org.cy (AWS OpenData)', 'licence': 'ΧΩΡΙΣ ΑΔΕΙΑ ακόμη (αίτημα 23/12/2026). ΔΕΝ αναδημοσιεύεται, ΔΕΝ βγαίνει από ιδιωτικό χώρο.'},
    },
    'see_also': 'Δορυφορικές μετρήσεις ύψους κύματος για το ίδιο κουτί: branch sat-wave-data του repo (Generated using E.U. Copernicus Marine Service Information; https://doi.org/10.48670/moi-00179).',
}


csv.field_size_limit(MAX_PART_BYTES)             # ένα πεδίο (info, hist, raw) μπορεί να είναι μεγάλο· το προεπιλεγμένο όριο των 131072 θα σταματούσε κάθε εξαγωγή
MAN_RX = re.compile(r'v1/manifest/h[0-9]{8}\.json\.gz')


class VfErr(Exception):
    """Δικό μας σφάλμα: το μήνυμά του είναι γραμμένο εδώ και δεν περιέχει ποτέ ξένο κείμενο, τιμές ή μυστικά."""


# ------------------------------------------------------------------ καθαρή λογική (χωρίς δίκτυο, χωρίς βάση· ελέγχεται στα tests)
def sha(b):
    return hashlib.sha256(b).hexdigest()


def gz(b):
    """gzip χωρίς ώρα και χωρίς όνομα μέσα."""
    buf = io.BytesIO()
    with gzip.GzipFile(filename='', fileobj=buf, mode='wb', mtime=0, compresslevel=9) as f:
        f.write(b)
    return buf.getvalue()


def gunzip(b, limit=MAX_PART_BYTES):
    """Αποσυμπίεση με όριο: ένα αντικείμενο του κάδου δεν το εμπιστευόμαστε για το μέγεθός του."""
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(b), mode='rb') as f:
            out = f.read(limit + 1)
    except (OSError, EOFError, ValueError):
        raise VfErr('αντικείμενο που δεν είναι έγκυρο gzip')
    if len(out) > limit:
        raise VfErr('αντικείμενο μεγαλύτερο από το όριο')
    return out


def canon(o):
    try:
        return json.dumps(o, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False).encode('utf-8')
    except ValueError:
        raise VfErr('τιμή NaN / άπειρο σε JSON')


def iso(t):
    return t.astimezone(UTC).strftime('%Y-%m-%dT%H:%M:%SZ')


def run_id(now, gh_run, attempt):
    return '%s-%s-%s' % (now.astimezone(UTC).strftime('%Y%m%dT%H%M%SZ'), re.sub(r'\D', '', str(gh_run or '')) or '0', re.sub(r'\D', '', str(attempt or '')) or '1')


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', str(s).lower()).strip('-')[:40] or 'x'


def part_id(kind, day=None, model_id=None, src=None, name=None):
    if kind == 'fc':
        return 'fc/%s/m%03d' % (day, int(model_id))
    if kind == 'runs':
        return 'runs/%s' % day
    if kind == 'obs':
        return 'obs/%s/%s' % (day, src)
    return 'ref/%s' % name


def part_key(pid, digest, code=None, ext='csv.gz'):
    """Το όνομα στον κάδο. Βγαίνει ΜΟΝΟ από την ταυτότητα του κομματιού και το αποτύπωμα· το publish το ξαναϋπολογίζει."""
    if not PID_RX.fullmatch(pid) or not HEX_RX.fullmatch(digest):
        raise VfErr('άκυρη ταυτότητα ή αποτύπωμα κομματιού')
    p = pid.split('/')
    if p[0] == 'fc':
        return '%sfc/%s/%s.%s.%s' % (PREFIX, p[1].replace('-', '/'), p[2], digest, ext)      # ΧΩΡΙΣ το όνομα του μοντέλου: αν μετονομαστεί, το κλειδί δεν αλλάζει (το όνομα είναι στο μητρώο)
    if p[0] == 'runs':
        return '%sruns/%s/runs.%s.%s' % (PREFIX, p[1].replace('-', '/'), digest, ext)
    if p[0] == 'obs':
        return '%s%s/%s/obs.%s.%s' % (PREFIX, OBS_DIR.get(p[2]) or 'obs-' + slug(p[2]), p[1].replace('-', '/'), digest, ext)
    return '%sref/%s.%s.%s' % (PREFIX, p[1], digest, ext)


def manifest_key(height):
    """Το μητρώο ονομάζεται από τη ΘΕΣΗ του στην αλυσίδα (1, 2, 3 …), όχι από την ώρα: δύο εκτελέσεις που διάβασαν το ίδιο προηγούμενο
    μητρώο διεκδικούν το ΙΔΙΟ όνομα, και το «μόνο αν δεν υπάρχει» αφήνει να περάσει μόνο η μία."""
    if type(height) is not int or not 1 <= height <= 99999999:
        raise VfErr('άκυρη θέση μητρώου')
    return '%smanifest/h%08d.json.gz' % (PREFIX, height)


def is_provisional(kind, day, snapshot, settled=True):
    """Μπορεί το κομμάτι να αλλάξει ακόμη; fc / runs: όσο κάποιο run δεν έχει κλείσει ή η μέρα έκλεισε πριν από λιγότερο από 24 ώρες.
    obs: όσο η μέρα έκλεισε πριν από λιγότερο από 48 ώρες. ref: ποτέ (είναι στιγμιότυπο· το τρέχον το λέει το μητρώο)."""
    if kind == 'ref':
        return False
    end = dt.datetime.combine(dt.date.fromisoformat(day), dt.time(0), UTC) + dt.timedelta(days=1)
    if kind == 'obs':
        return snapshot < end + dt.timedelta(hours=OBS_SETTLE_H)
    return (not settled) or snapshot < end + dt.timedelta(hours=FC_SETTLE_H)


def cut_prefix(rec, n):
    """Βγάζει τα n πρώτα πεδία (τα βοηθητικά: μέρα, μοντέλο / πηγή). Είναι απλά, χωρίς εισαγωγικά· αν δεν είναι, σφάλμα."""
    out, pos = [], 0
    for _ in range(n):
        j = rec.find(b',', pos)
        if j < 0 or b'"' in rec[pos:j] or b'\n' in rec[pos:j]:
            raise VfErr('βοηθητικό πεδίο που δεν είναι απλό')
        out.append(rec[pos:j].decode('ascii', 'replace'))
        pos = j + 1
    return out, rec[pos:]


def parse_rec(rec):
    try:
        rows = list(csv.reader(io.StringIO(rec.decode('utf-8'), newline='')))
    except (UnicodeDecodeError, csv.Error):
        raise VfErr('εγγραφή που δεν διαβάζεται ως CSV / UTF-8')
    if len(rows) != 1:
        raise VfErr('εγγραφή που δεν είναι μία γραμμή CSV')
    return rows[0]


def count_csv(raw):
    """Πλήθος γραμμών δεδομένων με αναγνώστη CSV (ένα πεδίο μπορεί να έχει αλλαγές γραμμής)."""
    try:
        csv.field_size_limit(MAX_PART_BYTES)
        n = sum(1 for _ in csv.reader(io.StringIO(raw.decode('utf-8'), newline='')))
    except (UnicodeDecodeError, csv.Error):
        raise VfErr('αρχείο που δεν διαβάζεται ως CSV / UTF-8')
    return max(n - 1, 0)


def _int(v):
    return None if v in ('', '\\N') else int(v)


CHECK_COLS = {'fc': ('n_valid', 'run_id'), 'runs': ('n_points', 'id'), 'obs': ('ws', None)}


class Part:
    """Ένα κομμάτι όσο γράφεται: αποτύπωμα και gzip σε ένα πέρασμα, και οι αριθμοί του δεύτερου ελέγχου από τις ίδιες τις εγγραφές."""

    def __init__(self, kind, pid, header, path, meta):
        self.kind, self.pid, self.path, self.meta = kind, pid, path, meta
        self.h, self.rows, self.bytes = hashlib.sha256(), 0, 0
        self.hdr = sha(header)[:16]
        self.cols = parse_rec(header)
        a, b = CHECK_COLS.get(kind, (None, None))
        self.ia = self.cols.index(a) if a in self.cols else None
        self.ib = self.cols.index(b) if b in self.cols else None
        if (a and self.ia is None) or (b and self.ib is None):
            raise VfErr('λείπει στήλη ελέγχου από τον πίνακα')
        self.sum, self.nn, self.lo, self.hi = 0, 0, None, None
        self.f = open(path, 'wb')
        self.z = gzip.GzipFile(filename='', fileobj=self.f, mode='wb', mtime=0, compresslevel=9)
        self._w(header)

    def _w(self, b):
        self.h.update(b)
        self.bytes += len(b)
        if self.bytes > MAX_PART_BYTES:
            raise VfErr('κομμάτι μεγαλύτερο από το όριο')
        self.z.write(b)

    def add(self, rec):
        self._w(rec)
        self.rows += 1
        if self.ia is not None:
            r = parse_rec(rec)
            if len(r) != len(self.cols):
                raise VfErr('εγγραφή με άλλο πλήθος πεδίων από την κεφαλίδα')
            v = _int(r[self.ia])
            if v is not None:
                self.sum += v
                self.nn += 1
            if self.ib is not None:
                k = _int(r[self.ib])
                self.lo = k if self.lo is None else min(self.lo, k)
                self.hi = k if self.hi is None else max(self.hi, k)

    def close(self):
        self.z.close()
        self.f.close()
        d = {'sha256': self.h.hexdigest(), 'rows': self.rows, 'bytes': self.bytes, 'hdr': self.hdr, 'cols': self.cols, 'gz_bytes': os.path.getsize(self.path)}
        with open(self.path, 'rb') as f:
            d['gz_sha256'] = sha(f.read())
        if self.ia is not None:
            d['checks'] = {'sum': self.sum, 'n': self.nn, 'lo': self.lo, 'hi': self.hi}
        return d


def check_stat(kind, got, want):
    """Δεύτερος, ανεξάρτητος έλεγχος: οι αριθμοί που βγήκαν από τις εγγραφές απέναντι σε χωριστό ερώτημα της ίδιας συναλλαγής."""
    if want is None or got['rows'] != want['rows']:
        return False
    c = got.get('checks')
    if kind in ('fc', 'runs'):
        return c is not None and c['sum'] == want['sum'] and c['lo'] == want['lo'] and c['hi'] == want['hi']
    if kind == 'obs':
        return c is not None and c['sum'] == want['sum'] and c['n'] == want['n']
    return True


# ------------------------------------------------------------------ το σενάριο του psql (μία συναλλαγή, μόνο ανάγνωση)
def q_priv():
    """Τι μπορεί ΠΡΑΓΜΑΤΙΚΑ να κάνει ο ρόλος με τον οποίο συνδεθήκαμε (και όσα παίρνει μέσω «όλων»). Αν είναι περισσότερα από όσα πρέπει, δεν διαβάζουμε τίποτα.
    Μετρά και δικαιώματα ΑΝΑ ΣΤΗΛΗ (has_any_column_privilege) και τις ακολουθίες (setval)."""
    ns = "n.nspname not in ('pg_catalog','information_schema') and n.nspname !~ '^pg_' and has_schema_privilege(n.oid, 'USAGE')"
    rel = "from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r','p','v','m','f') and " + ns
    wr = ("(has_any_column_privilege(c.oid, 'INSERT') or has_any_column_privilege(c.oid, 'UPDATE') or has_table_privilege(c.oid, 'DELETE') or has_table_privilege(c.oid, 'TRUNCATE'))")
    rd = "has_any_column_privilege(c.oid, 'SELECT')"
    strict = ', '.join("'%s'" % x for x in STRICT_SCHEMAS)
    tabs = ', '.join("'%s'" % t for t in TABLES)
    fn = "from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.prosecdef and has_function_privilege(p.oid, 'EXECUTE') and " + ns
    return ("select (select count(*) from pg_roles r where r.rolname = current_user and (r.rolsuper or r.rolcreaterole or r.rolcreatedb or r.rolbypassrls or r.rolreplication or r.rolinherit)) as flags, "
            "(select count(*) from pg_auth_members m join pg_roles r on r.oid = m.member where r.rolname = current_user) as memberships, "
            "((select count(*) %s and %s) + (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'S' and %s and (case when c.relkind = 'S' then has_sequence_privilege(c.oid, 'UPDATE') else false end))) as writable, "
            "(select count(*) %s and n.nspname in (%s) and %s and not (n.nspname = 'public' and c.relname in (%s))) as extra_read, "
            "(select count(*) %s and n.nspname = 'public' and c.relname in (%s) and has_table_privilege(c.oid, 'SELECT')) as vf_read, "
            "(select count(*) %s and n.nspname not in (%s) and %s) as other_read, "
            "(select count(*) %s and n.nspname in (%s)) as secdef_exec, "
            "(select count(*) %s and n.nspname not in (%s)) as other_secdef, "
            "(select count(*) from pg_namespace n where n.nspname !~ '^pg_' and n.nspname <> 'information_schema' and has_schema_privilege(n.oid, 'CREATE')) as can_create"
            % (rel, wr, ns, rel, strict, rd, tabs, rel, tabs, rel, strict, rd, fn, strict, fn, strict))


def check_priv(row):
    """→ πλήθος πινάκων που διαβάζονται έξω από τα αυστηρά σχήματα (μόνο για την αναφορά). Οτιδήποτε άλλο περισσεύει → σφάλμα."""
    try:
        v = {k: int(row[k]) for k in ('flags', 'memberships', 'writable', 'extra_read', 'vf_read', 'other_read', 'secdef_exec', 'other_secdef', 'can_create')}
    except (KeyError, TypeError, ValueError):
        raise VfErr('ο έλεγχος δικαιωμάτων δεν έδωσε απάντηση')
    if v['flags'] or v['memberships']:
        raise VfErr('ο ρόλος της βάσης έχει ιδιότητες ή συμμετοχές που δεν πρέπει (superuser / createrole / bypassrls / inherit / μέλος άλλου ρόλου)')
    if v['writable'] or v['can_create']:
        raise VfErr('ο ρόλος της βάσης μπορεί να ΓΡΑΨΕΙ κάπου· δεν διαβάζω τίποτα')
    if v['extra_read']:
        raise VfErr('ο ρόλος της βάσης διαβάζει πίνακες πέρα από τους vf_*· δεν διαβάζω τίποτα')
    if v['secdef_exec']:
        raise VfErr('ο ρόλος της βάσης εκτελεί συναρτήσεις security definer· δεν διαβάζω τίποτα')
    if v['vf_read'] != len(TABLES):
        raise VfErr('ο ρόλος της βάσης δεν διαβάζει και τους %d πίνακες vf_*' % len(TABLES))
    return v['other_read'] + v['other_secdef']


def build_script(nonce, scan_from, timeout_s):
    """Το σενάριο του psql. Όλα μέσα σε ΜΙΑ συναλλαγή REPEATABLE READ READ ONLY: ό,τι διαβάζεται είναι η ίδια στιγμή της βάσης.
    scan_from: None (όλα) ή μέρα· μπαίνει ως σταθερά (είναι ημερομηνία που φτιάξαμε εμείς, όχι ξένο κείμενο)."""
    if not re.fullmatch(r'[0-9a-f]{32}', nonce):
        raise VfErr('άκυρο διαχωριστικό')
    try:
        frm = "'-infinity'::timestamptz" if scan_from is None else "'%s 00:00:00+00'::timestamptz" % dt.date.fromisoformat(str(scan_from)).isoformat()
    except ValueError:
        raise VfErr('άκυρη αρχή του εύρους')
    D = lambda col: "(%s at time zone 'UTC')::date" % col       # noqa: E731
    tabs = ', '.join("'%s'" % t for t in TABLES)
    S = [
        ('meta', "select now() as snapshot_utc, current_setting('server_version') as server_version, current_setting('TimeZone') as tz, current_setting('DateStyle') as datestyle, current_setting('server_encoding') as enc"),
        ('priv', q_priv()),
        ('runs-state', "select %s as d, r.model_id, m.code, count(*) as runs, bool_and(r.status = 'ok' or r.last_attempt_utc < now() - interval '%d hours') as settled "
                       "from public.vf_runs r join public.vf_models m on m.id = r.model_id where r.run_utc >= %s group by 1, 2, 3 order by 1, 2" % (D('r.run_utc'), FC_SETTLE_H, frm)),
        ('st-fc', "select %s as d, r.model_id, count(*) as rows, coalesce(sum(f.n_valid), 0) as sum, min(f.run_id) as lo, max(f.run_id) as hi "
                  "from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.run_utc >= %s group by 1, 2 order by 1, 2" % (D('r.run_utc'), frm)),
        ('st-runs', "select %s as d, count(*) as rows, coalesce(sum(r.n_points), 0) as sum, min(r.id) as lo, max(r.id) as hi from public.vf_runs r where r.run_utc >= %s group by 1 order by 1" % (D('r.run_utc'), frm)),
        ('st-obs', "select %s as d, o.src, count(*) as rows, coalesce(sum(o.ws), 0) as sum, count(o.ws) as n from public.vf_obs o where o.t >= %s group by 1, 2 order by 1, 2" % (D('o.t'), frm)),
        ('st-ref', "select 'vf_points' as t, count(*) as rows from public.vf_points union all select 'vf_models', count(*) from public.vf_models union all select 'vf_stations', count(*) from public.vf_stations order by 1"),
        # σύνολα ανά πίνακα, με ΑΛΛΗ διατύπωση από τα ερωτήματα των κομματιών (χωρίς join, χωρίς ομαδοποίηση ανά μέρα): πιάνει ολόκληρο κομμάτι που δεν βγήκε ποτέ
        ('st-total', "select 'fc' as k, count(*) as rows, coalesce(sum(f.n_valid), 0) as sum from public.vf_fc f where f.run_id in (select r.id from public.vf_runs r where r.run_utc >= %s) "
                     "union all select 'runs', count(*), 0 from public.vf_runs r where r.run_utc >= %s union all select 'obs', count(*), 0 from public.vf_obs o where o.t >= %s order by 1" % (frm, frm, frm)),
        ('fc', "select %s as _d, r.model_id as _m, f.* from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.run_utc >= %s order by 1, 2, f.run_id, f.point_id, f.var, f.ver" % (D('r.run_utc'), frm)),
        ('runs', "select %s as _d, r.* from public.vf_runs r where r.run_utc >= %s order by 1, r.id" % (D('r.run_utc'), frm)),
        ('obs', "select %s as _d, o.src as _s, o.* from public.vf_obs o where o.t >= %s order by 1, o.src collate \"C\", o.station collate \"C\", o.t, o.sensor collate \"C\"" % (D('o.t'), frm)),
        ('ref/vf_points', 'select p.* from public.vf_points p order by p.id'),
        ('ref/vf_models', 'select m.* from public.vf_models m order by m.id'),
        ('ref/vf_stations', 'select s.* from public.vf_stations s order by s.code collate "C", s.src collate "C", s.loc'),
        ('ref/cat-columns', "select c.relname as tbl, a.attnum, a.attname as col, format_type(a.atttypid, a.atttypmod) as type, a.attnotnull as notnull, pg_get_expr(d.adbin, d.adrelid) as dflt "
                            "from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum "
                            "where n.nspname = 'public' and c.relname in (%s) and a.attnum > 0 and not a.attisdropped order by c.relname collate \"C\", a.attnum" % tabs),
        ('ref/cat-constraints', "select c.relname as tbl, k.conname as name, k.contype as type, pg_get_constraintdef(k.oid) as def from pg_constraint k join pg_class c on c.oid = k.conrelid "
                                "join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname in (%s) order by c.relname collate \"C\", k.conname collate \"C\"" % tabs),
        ('ref/cat-indexes', "select c.relname as tbl, i.relname as name, pg_get_indexdef(x.indexrelid) as def from pg_index x join pg_class i on i.oid = x.indexrelid join pg_class c on c.oid = x.indrelid "
                            "join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname in (%s) order by c.relname collate \"C\", i.relname collate \"C\"" % tabs),
    ]
    out = ['\\set ON_ERROR_STOP on', '\\set VERBOSITY sqlstate', '\\pset pager off',
           'begin isolation level repeatable read read only;',
           "set local search_path = pg_catalog; set local timezone = 'UTC'; set local datestyle = 'ISO, YMD'; set local intervalstyle = 'postgres'; set local extra_float_digits = 1; "
           "set local bytea_output = 'hex'; set local client_encoding = 'UTF8'; set local statement_timeout = '%ds'; set local lock_timeout = '5s';" % int(timeout_s)]
    for name, q in S:
        if '\n' in q or '\\' in q or '$$' in q:
            raise VfErr('ερώτημα που δεν χωρά σε μία γραμμή')
        out.append('\\echo %s %s' % (nonce, name))
        out.append('\\copy (%s) to stdout %s' % (q, CSV_OPTS))
        if name == 'priv':
            # ΠΡΙΝ διαβαστεί οτιδήποτε: αν ο ρόλος μπορεί περισσότερα από όσα πρέπει, η συναλλαγή σταματά εδώ (μέσα στη βάση, όχι εκ των υστέρων)
            out.append("do $$ declare vfp record; begin select * into vfp from (%s) vfq; if vfp.flags > 0 or vfp.memberships > 0 or vfp.writable > 0 or vfp.can_create > 0 or vfp.extra_read > 0 "
                       "or vfp.secdef_exec > 0 or vfp.vf_read <> %d then raise exception using errcode = '%s', message = 'vf'; end if; end $$;" % (q, len(TABLES), PRIV_STATE))
    out += ['\\echo %s end' % nonce, 'commit;', '']
    return '\n'.join(out), [n for n, _ in S]


PREFIX_N = {'fc': 2, 'runs': 1, 'obs': 2}


def read_dump(lines, nonce, names, stage):
    """Το ρεύμα του psql → μικροί πίνακες (λίστες λεξικών) και κομμάτια γραμμένα στον φάκελο stage. → (small, parts)
    parts: λίστα {'pid','kind','file',…αποτύπωμα και αριθμοί…}. Οι γραμμές έρχονται ταξινομημένες ανά κομμάτι: ένα ανοιχτό αρχείο κάθε φορά."""
    mark = nonce.encode('ascii') + b' '
    small, parts, seen, n_files = {}, [], [], [0]
    state = {'name': None, 'header': None, 'cur': None, 'key': None, 'rows': None}

    def finish():
        if state['cur'] is not None:
            p = state['cur']
            d = p.close()
            d.update({'pid': p.pid, 'kind': p.kind, 'file': os.path.basename(p.path)})
            d.update(p.meta)
            parts.append(d)
            state['cur'] = None

    def open_part(kind, pid, meta):
        if any(x['pid'] == pid for x in parts):
            raise VfErr('το ίδιο κομμάτι ήρθε δύο φορές από τη βάση (λάθος σειρά)')
        if len(parts) >= MAX_PARTS:
            raise VfErr('περισσότερα κομμάτια από το όριο')
        n_files[0] += 1
        state['cur'] = Part(kind, pid, state['header'], os.path.join(stage, 'p%06d.csv.gz' % n_files[0]), meta)

    def records():
        # μια εγγραφή τελειώνει σε αλλαγή γραμμής ΕΞΩ από εισαγωγικά (μέσα σε πεδίο διπλασιάζονται, άρα αρκεί το πλήθος τους ως εδώ να είναι ζυγό)
        buf, q = [], 0
        for ln in lines:
            if not buf and ln.startswith(mark):
                yield ('mark', ln[len(mark):].decode('ascii', 'replace').strip())
                continue
            buf.append(ln)
            q += ln.count(b'"')
            if q % 2 == 0 and ln.endswith(b'\n'):
                yield ('rec', b''.join(buf))
                buf, q = [], 0
        if buf:
            raise VfErr('το ρεύμα της βάσης κόπηκε στη μέση μιας εγγραφής')

    for typ, val in records():
        if typ == 'mark':
            finish()
            if state['name'] is not None and state['header'] is None:
                raise VfErr('ενότητα χωρίς κεφαλίδα')
            if state['name'] is not None and state['name'].startswith('ref/') and state['key'] is None:
                raise VfErr('ενότητα αναφοράς χωρίς αρχείο')
            if val == 'end':
                state['name'] = 'end'
                break
            if val not in names or val in seen:
                raise VfErr('άγνωστη ή διπλή ενότητα στο ρεύμα της βάσης')
            seen.append(val)
            state.update({'name': val, 'header': None, 'key': None, 'rows': []})
            continue
        name = state['name']
        if name is None or name == 'end':
            raise VfErr('δεδομένα έξω από ενότητα')
        if state['header'] is None:                     # η πρώτη εγγραφή κάθε ενότητας είναι η κεφαλίδα
            if name in PREFIX_N:
                _, state['header'] = cut_prefix(val, PREFIX_N[name])
            else:
                state['header'] = val
                if name.startswith('ref/'):
                    state['key'] = name
                    open_part('ref', part_id('ref', name=name[4:]), {})
                else:
                    small[name] = {'cols': parse_rec(val), 'rows': state['rows']}
            continue
        if name in PREFIX_N:
            pre, body = cut_prefix(val, PREFIX_N[name])
            if not DAY_RX.fullmatch(pre[0]):
                raise VfErr('κομμάτι χωρίς έγκυρη μέρα')
            if name == 'fc':
                if not re.fullmatch(r'[0-9]{1,5}', pre[1]):
                    raise VfErr('κομμάτι χωρίς έγκυρο μοντέλο')
                key, pid, meta = (pre[0], pre[1]), part_id('fc', pre[0], pre[1]), {'day': pre[0], 'model_id': int(pre[1])}
            elif name == 'obs':
                if not SRC_RX.fullmatch(pre[1]):
                    raise VfErr('κομμάτι με πηγή που δεν έχει τη μορφή που περιμένουμε')
                key, pid, meta = (pre[0], pre[1]), part_id('obs', pre[0], src=pre[1]), {'day': pre[0], 'src': pre[1]}
            else:
                key, pid, meta = (pre[0],), part_id('runs', pre[0]), {'day': pre[0]}
            if key != state['key']:
                finish()
                state['key'] = key
                open_part(name, pid, meta)
            state['cur'].add(body)
        elif name.startswith('ref/'):
            state['cur'].add(val)
        else:
            state['rows'].append(dict(zip(small[name]['cols'], parse_rec(val))))
            if len(state['rows']) > 200000:
                raise VfErr('μικρός πίνακας με υπερβολικά πολλές γραμμές')
    finish()
    if state['name'] != 'end' or seen != list(names):
        raise VfErr('το ρεύμα της βάσης δεν έφτασε ως το τέλος (λείπουν ενότητες)')
    return small, parts


def make_plan(small, parts, run, scope, scan_from, tool_sha=''):
    """Έλεγχοι πάνω σε ό,τι διαβάστηκε → plan (ό,τι θα ανέβει). Κάθε απόκλιση από τα χωριστά ερωτήματα της ίδιας συναλλαγής → σφάλμα."""
    m = small['meta']['rows']
    if len(m) != 1 or m[0].get('tz') != 'UTC' or not str(m[0].get('datestyle', '')).startswith('ISO') or m[0].get('enc') != 'UTF8':
        raise VfErr('η σύνδεση δεν είναι σε UTC / ISO / UTF8')
    try:
        snap = dt.datetime.fromisoformat(m[0]['snapshot_utc'].replace(' ', 'T'))
    except (KeyError, ValueError):
        raise VfErr('η βάση δεν έδωσε έγκυρη ώρα')
    if snap.tzinfo is None or snap.utcoffset() != dt.timedelta(0):
        raise VfErr('η ώρα της βάσης δεν είναι σε UTC')
    pr = small['priv']['rows']
    other = check_priv(pr[0] if len(pr) == 1 else {})
    st = {}
    for r in small['st-fc']['rows']:
        st[part_id('fc', r['d'], r['model_id'])] = {'rows': int(r['rows']), 'sum': int(r['sum']), 'lo': _int(r['lo']), 'hi': _int(r['hi'])}
    for r in small['st-runs']['rows']:
        st[part_id('runs', r['d'])] = {'rows': int(r['rows']), 'sum': int(r['sum']), 'lo': _int(r['lo']), 'hi': _int(r['hi'])}
    for r in small['st-obs']['rows']:
        if not SRC_RX.fullmatch(r['src']):
            raise VfErr('πηγή μετρήσεων που δεν έχει τη μορφή που περιμένουμε')
        st[part_id('obs', r['d'], src=r['src'])] = {'rows': int(r['rows']), 'sum': int(r['sum']), 'n': int(r['n'])}
    for r in small['st-ref']['rows']:
        st[part_id('ref', name=r['t'])] = {'rows': int(r['rows'])}
    code, settled, day_settled = {}, {}, {}
    for r in small['runs-state']['rows']:
        ok = r['settled'] == 't'
        code[int(r['model_id'])] = r['code']
        settled[(r['d'], int(r['model_id']))] = ok
        day_settled[r['d']] = day_settled.get(r['d'], True) and ok
    got = {p['pid'] for p in parts}
    if not small['st-runs']['rows'] or not small['st-obs']['rows']:
        raise VfErr('η βάση δεν έδωσε ΚΑΝΕΝΑ run ή ΚΑΜΙΑ μέτρηση στο εύρος: μάλλον λείπει πολιτική ανάγνωσης ή σταμάτησε ο συλλέκτης. Δεν γράφω αντίγραφο από άδεια ανάγνωση')
    if {k for k in st if st[k]['rows'] > 0} - got:
        raise VfErr('λείπει κομμάτι που η βάση λέει ότι έχει γραμμές')
    tot = {r['k']: (int(r['rows']), int(r['sum'])) for r in small['st-total']['rows']}
    for k in ('fc', 'runs', 'obs'):
        have = [p for p in parts if p['kind'] == k]
        if k not in tot or tot[k][0] != sum(p['rows'] for p in have) or (k == 'fc' and tot[k][1] != sum(p['checks']['sum'] for p in have)):
            raise VfErr('το σύνολο του πίνακα δεν συμφωνεί με το άθροισμα των κομματιών του')
    items, cols = [], {}
    for p in sorted(parts, key=lambda x: x['pid']):
        ck = p['pid'] if p['kind'] == 'ref' else p['kind']
        if cols.setdefault(ck, p['cols']) != p['cols']:
            raise VfErr('δύο κομμάτια του ίδιου πίνακα με άλλες στήλες')
        kind, pid = p['kind'], p['pid']
        want = st.get(pid)
        if kind == 'ref' and pid.startswith('ref/cat-'):
            want = {'rows': p['rows']}                    # ο κατάλογος δεν έχει δεύτερο ερώτημα· ελέγχεται μόνο το ξαναδιάβασμα
        if not check_stat(kind, p, want):
            raise VfErr('κομμάτι που δεν συμφωνεί με τον έλεγχο της βάσης (πλήθος / άθροισμα / άκρα)')
        it = {k: p[k] for k in ('pid', 'kind', 'file', 'sha256', 'gz_sha256', 'rows', 'bytes', 'gz_bytes', 'hdr') if k in p}
        if 'checks' in p:
            it['checks'] = p['checks']
        mc = None
        if kind == 'fc':
            mc = code.get(p['model_id'])
            if mc is None:
                raise VfErr('γραμμές πρόγνωσης για μοντέλο χωρίς run')
            it.update({'day': p['day'], 'model_id': p['model_id'], 'model': mc,
                       'provisional': is_provisional('fc', p['day'], snap, settled.get((p['day'], p['model_id']), False))})
        elif kind == 'runs':
            it.update({'day': p['day'], 'provisional': is_provisional('runs', p['day'], snap, day_settled.get(p['day'], False))})
        elif kind == 'obs':
            it.update({'day': p['day'], 'src': p['src'], 'provisional': is_provisional('obs', p['day'], snap)})
        else:
            it['provisional'] = False
        it['key'] = part_key(pid, p['sha256'], mc)
        items.append(it)
    doc = canon(SCHEMA_DOC)
    return {'schema': SCHEMA, 'run': run, 'tool_sha': tool_sha, 'scope': scope, 'scan_from': None if scan_from is None else str(scan_from), 'snapshot_utc': iso(snap),
            'server_version': re.sub(r'[^0-9A-Za-z. ()-]', '', str(m[0].get('server_version', '')))[:40], 'other_read': other,
            'cols': cols,
            'schema_doc': {'pid': 'ref/schema', 'sha256': sha(doc), 'bytes': len(doc), 'key': part_key('ref/schema', sha(doc), ext='json')},
            'items': items}


# ------------------------------------------------------------------ export (βλέπει μόνο τη βάση)
def pg_env(env):
    """Το περιβάλλον του psql: ΜΟΝΟ ό,τι χρειάζεται για τη σύνδεση. Κανένα άλλο μυστικό δεν περνά στη διεργασία του."""
    host, user, pw = (env.get('VF_PGHOST') or '').strip(), (env.get('VF_PGUSER') or '').strip(), env.get(PG_SECRET) or ''
    base = {'PATH': env.get('PATH', '/usr/bin:/bin'), 'PGDATABASE': 'postgres', 'PGAPPNAME': 'alkyon-vf-archive', 'PGCONNECT_TIMEOUT': '20', 'PGCLIENTENCODING': 'UTF8', 'LC_ALL': 'C.UTF-8'}
    if env.get('VF_LOCAL') == '1':
        # ΜΟΝΟ για τα tests: τοπικό Postgres μέσω unix socket. Δεν γίνεται με κωδικό, με κλειδί κάδου ή με όνομα υπολογιστή.
        if not re.fullmatch(r'/[A-Za-z0-9._/-]{1,200}', host) or pw or any(env.get(k) for k in R2_ENV) or not re.fullmatch(r'[a-z_][a-z0-9_]{0,30}', user or ''):
            raise VfErr('η τοπική δοκιμή θέλει unix socket και κανένα μυστικό')
        base.update({'PGHOST': host, 'PGPORT': str(int(env.get('VF_PGPORT') or 5432)), 'PGUSER': user})
        return base
    if any(env.get(k) for k in R2_ENV):
        raise VfErr('το βήμα της βάσης δεν πρέπει να βλέπει το κλειδί του κάδου')
    if not HOST_RX.fullmatch(host) or not USER_RX.fullmatch(user):
        raise VfErr('λείπει ή δεν έχει τη σωστή μορφή η διεύθυνση / ο χρήστης της βάσης (VF_PGHOST, VF_PGUSER)')
    if len(pw) < 20:
        raise VfErr('λείπει ο κωδικός του ρόλου ανάγνωσης (ή είναι πολύ μικρός)')
    ca = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'supabase-ca.crt')
    try:
        with open(ca, 'rb') as f:
            ok = sha(f.read(200000)) == CA_SHA256        # ακριβώς το αρχείο που ελέγχθηκε: αλλαγμένο ή συμπληρωμένο αρχείο δεν γίνεται δεκτό
    except OSError:
        ok = False
    if not ok:
        raise VfErr('λείπει ή δεν είναι η αναμενόμενη η αρχή πιστοποίησης της βάσης (tools/supabase-ca.crt): χωρίς αυτήν δεν συνδέομαι')
    base.update({'PGHOST': host, 'PGPORT': '5432', 'PGUSER': user, 'PGPASSWORD': pw, 'PGSSLMODE': 'verify-full', 'PGSSLROOTCERT': ca, 'PGGSSENCMODE': 'disable'})
    return base


def peek_priv(path, nonce):
    """Μόνο τα ΠΛΗΘΗ του ελέγχου δικαιωμάτων (π.χ. writable=0 can_create=1), για να φανεί τι περισσεύει. Τίποτε άλλο από το ρεύμα."""
    try:
        with open(path, 'rb') as f:
            lines = f.read(20000).split(b'\n')
        i = lines.index(('%s priv' % nonce).encode('ascii'))
        row = dict(zip(parse_rec(lines[i + 1] + b'\n'), parse_rec(lines[i + 2] + b'\n')))
        return ' '.join('%s=%d' % (k, int(row[k])) for k in ('flags', 'memberships', 'writable', 'can_create', 'extra_read', 'secdef_exec', 'vf_read', 'other_read', 'other_secdef'))
    except Exception:  # noqa: BLE001
        return 'τα πλήθη δεν διαβάστηκαν'


def stage_dir(path, env=None):
    """Ο προσωρινός φάκελος: έξω από το checkout, μόνο για εμάς."""
    env = os.environ if env is None else env
    p = os.path.realpath(path)
    ws = os.path.realpath(env['GITHUB_WORKSPACE']) if env.get('GITHUB_WORKSPACE') else None
    repo = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    for root in (ws, repo):
        if root and (p == root or p.startswith(root + os.sep)):
            raise VfErr('ο προσωρινός φάκελος δεν πρέπει να είναι μέσα στο checkout')
    os.makedirs(p, mode=0o700, exist_ok=True)
    os.chmod(p, 0o700)
    return p


def do_export(stage, scope, env, now):
    os.umask(0o077)
    stage = stage_dir(stage, env)
    if os.listdir(stage):
        raise VfErr('ο προσωρινός φάκελος δεν είναι άδειος')
    penv = pg_env(env)
    nonce = hashlib.sha256(os.urandom(32)).hexdigest()[:32]
    scan_from = None if scope == 'full' else (now.astimezone(UTC).date() - dt.timedelta(days=RECENT_DAYS))
    script, names = build_script(nonce, scan_from, 900 if scope == 'full' else 300)
    sp, dp, ok = os.path.join(stage, 'script.sql'), os.path.join(stage, 'dump.bin'), False
    try:
        with open(sp, 'w', encoding='utf-8') as f:
            f.write(script)
        with open(dp, 'wb') as out:
            try:
                r = subprocess.run([(env.get('VF_PSQL') if env.get('VF_LOCAL') == '1' else None) or 'psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', sp], env=penv, stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.PIPE, timeout=1500)
            except FileNotFoundError:
                raise VfErr('δεν βρέθηκε το psql')
            except subprocess.TimeoutExpired:
                raise VfErr('η ανάγνωση της βάσης πέρασε το χρονικό όριο')
        if r.returncode != 0:
            # από το stderr του psql κρατάμε ΜΟΝΟ κωδικούς SQLSTATE (5 χαρακτήρες): ποτέ το κείμενό του
            codes = sorted(set(SQLSTATE_RX.findall(r.stderr[:MAX_STDERR].decode('ascii', 'replace')))) if r.returncode == 3 else []
            if PRIV_STATE in codes:
                raise VfErr('ο ρόλος της βάσης μπορεί περισσότερα από όσα πρέπει· η ανάγνωση σταμάτησε πριν διαβαστεί οτιδήποτε (%s)' % peek_priv(dp, nonce))
            err = r.stderr[:MAX_STDERR].decode('ascii', 'replace')
            lab = next((v for k, v in CONN_LABELS if k in err), 'άγνωστο') if r.returncode == 2 else ''
            raise VfErr('η ανάγνωση της βάσης απέτυχε (psql %d%s%s)' % (r.returncode, ', SQLSTATE ' + ' '.join(codes[:4]) if codes else '', ', σύνδεση: ' + lab if lab else ''))
        with open(dp, 'rb') as f:
            small, parts = read_dump(f, nonce, names, stage)
        run = {'id': run_id(now, env.get('GITHUB_RUN_ID'), env.get('GITHUB_RUN_ATTEMPT')), 'utc': iso(now)}
        plan = make_plan(small, parts, run, scope, scan_from, re.sub(r'[^0-9a-f]', '', env.get('GITHUB_SHA') or '')[:40])
        with open(os.path.join(stage, 'schema.json'), 'wb') as f:
            f.write(canon(SCHEMA_DOC))
        with open(os.path.join(stage, 'plan.json'), 'wb') as f:
            f.write(canon(plan))
        ok = True
        return plan
    finally:
        for p in (sp, dp):
            try:
                os.remove(p)
            except OSError:
                pass
        if not ok:                                       # σε αποτυχία δεν μένει τίποτα πίσω
            shutil.rmtree(stage, ignore_errors=True)


def export_summary(plan):
    it = plan['items']
    k = lambda kind: sum(1 for x in it if x['kind'] == kind)       # noqa: E731
    return '\n'.join([
        '## vf-archive · ανάγνωση της βάσης (%s)' % plan['scope'],
        '',
        '- στιγμή της βάσης: %s' % plan['snapshot_utc'],
        '- κομμάτια: %d (προγνώσεις %d · runs %d · μετρήσεις %d · αναφοράς %d)' % (len(it), k('fc'), k('runs'), k('obs'), k('ref')),
        '- από αυτά προσωρινά (μπορεί να αλλάξουν ακόμη): %d' % sum(1 for x in it if x.get('provisional')),
        '- γραμμές: %d · μέγεθος: %.1f MB ασυμπίεστο, %.1f MB σε gzip' % (sum(x['rows'] for x in it), sum(x['bytes'] for x in it) / 1e6, sum(x['gz_bytes'] for x in it) / 1e6),
        '- έλεγχος δικαιωμάτων του ρόλου: πέρασε (πίνακες που διαβάζονται έξω από τα αυστηρά σχήματα: %d)' % plan['other_read'],
        '- κάθε κομμάτι συμφωνεί με χωριστό ερώτημα της ίδιας συναλλαγής (πλήθος, άθροισμα, άκρα κλειδιού)',
        '']) + '\n'


# ------------------------------------------------------------------ publish / verify (βλέπουν μόνο τον κάδο)
def check_plan(plan, now=None, gh_run=None):
    """Το publish ξαναελέγχει το plan πριν ανεβάσει οτιδήποτε: σχήμα, ονόματα, κλειδιά (τα ξαναϋπολογίζει), μεγέθη."""
    if not isinstance(plan, dict) or plan.get('schema') != SCHEMA:
        raise VfErr('plan: άγνωστο σχήμα')
    run = plan.get('run')
    if not isinstance(run, dict) or not isinstance(run.get('id'), str) or not RUN_RX.fullmatch(run['id']):
        raise VfErr('plan: άκυρη ταυτότητα εκτέλεσης')
    if gh_run and run['id'].split('-')[1] != (re.sub(r'\D', '', str(gh_run)) or '0'):
        raise VfErr('plan: δεν είναι αυτής της εκτέλεσης')
    try:
        snap = dt.datetime.strptime(plan.get('snapshot_utc'), '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=UTC)
    except (TypeError, ValueError):
        raise VfErr('plan: άκυρη ώρα της βάσης')
    if now is not None and abs((now - snap).total_seconds()) > 6 * 3600:
        raise VfErr('plan: η ώρα της βάσης απέχει πολύ από τώρα')
    if plan.get('scope') not in ('recent', 'full') or (plan.get('scan_from') is not None and not DAY_RX.fullmatch(str(plan['scan_from']))) or (plan['scope'] == 'full') != (plan.get('scan_from') is None):
        raise VfErr('plan: άκυρο εύρος')
    items = plan.get('items')
    if not isinstance(items, list) or not items or len(items) > MAX_PARTS:
        raise VfErr('plan: άκυρο πλήθος κομματιών')
    seen = set()
    for it in items:
        if not isinstance(it, dict) or not isinstance(it.get('pid'), str) or not PID_RX.fullmatch(it['pid']) or it['pid'] in seen:
            raise VfErr('plan: άκυρο ή διπλό κομμάτι')
        seen.add(it['pid'])
        if it.get('kind') != it['pid'].split('/')[0] or not isinstance(it.get('file'), str) or not re.fullmatch(r'p[0-9]{6}\.csv\.gz', it['file']):
            raise VfErr('plan: άκυρο αρχείο κομματιού')
        for k in ('sha256', 'gz_sha256'):
            if not isinstance(it.get(k), str) or not HEX_RX.fullmatch(it[k]):
                raise VfErr('plan: άκυρο αποτύπωμα')
        for k in ('rows', 'bytes', 'gz_bytes'):
            if type(it.get(k)) is not int or it[k] < 0 or it[k] > MAX_PART_BYTES:
                raise VfErr('plan: άκυρο μέγεθος')
        if type(it.get('provisional')) is not bool:
            raise VfErr('plan: λείπει η σήμανση provisional')
        if it.get('key') != part_key(it['pid'], it['sha256'], it.get('model')) or not KEY_RX.fullmatch(it['key']):
            raise VfErr('plan: το κλειδί δεν βγαίνει από το κομμάτι και το αποτύπωμα')
    sd = plan.get('schema_doc')
    if not isinstance(sd, dict) or sd.get('pid') != 'ref/schema' or not HEX_RX.fullmatch(str(sd.get('sha256'))) or sd.get('key') != part_key('ref/schema', sd['sha256'], ext='json'):
        raise VfErr('plan: άκυρη περιγραφή σχήματος')
    return run, snap


def check_manifest(man):
    if not isinstance(man, dict) or man.get('schema') != SCHEMA or not isinstance(man.get('entries'), dict) or not isinstance(man.get('run'), dict) or type(man.get('height')) is not int \
            or not re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z', str(man.get('snapshot_utc'))):
        raise VfErr('το προηγούμενο μητρώο δεν έχει τη μορφή που περιμένουμε')
    for pid, e in man['entries'].items():
        if not PID_RX.fullmatch(pid) or not isinstance(e, dict) or not KEY_RX.fullmatch(str(e.get('key'))) or not HEX_RX.fullmatch(str(e.get('sha256'))) or type(e.get('rows')) is not int:
            raise VfErr('το προηγούμενο μητρώο έχει άκυρη εγγραφή')
        if not isinstance(e.get('older', []), list):
            raise VfErr('το προηγούμενο μητρώο έχει άκυρη εγγραφή')
    return man


def in_scan(pid, scan_from):
    p = pid.split('/')
    return p[0] == 'ref' or scan_from is None or p[1] >= str(scan_from)


def merge(prev, plan, rid):
    """Προηγούμενο μητρώο + ό,τι εξετάστηκε τώρα → νέα entries (ΠΛΗΡΗΣ κατάλογος) και μετρήσεις.
    Ό,τι δεν εξετάστηκε μεταφέρεται όπως είναι. Ό,τι άλλαξε κρατά το παλιό του αντικείμενο στο older. Τίποτα δεν βγαίνει από τον κατάλογο."""
    old = {k: dict(v) for k, v in (prev['entries'] if prev else {}).items()}
    ent, st = {}, {'new': 0, 'unchanged': 0, 'changed': 0, 'changed_closed': 0, 'carried': 0, 'gone': 0, 'upload': []}
    items = list(plan['items']) + [dict(plan['schema_doc'], kind='ref', rows=0, provisional=False, gz_bytes=plan['schema_doc']['bytes'], gz_sha256=plan['schema_doc']['sha256'], hdr='')]
    for it in items:
        pid, o = it['pid'], old.pop(it['pid'], None)
        e = {k: it[k] for k in ('key', 'sha256', 'gz_sha256', 'rows', 'bytes', 'gz_bytes', 'hdr', 'provisional', 'checks', 'model', 'src') if k in it}
        e.update({'snapshot_utc': plan['snapshot_utc'], 'checked_utc': plan['snapshot_utc'], 'run': rid, 'older': []})
        if o is None:
            st['new'] += 1
            st['upload'].append(pid)
        elif o['sha256'] == it['sha256']:
            if o['key'] != e['key']:
                raise VfErr('ίδιο αποτύπωμα με άλλο όνομα στο προηγούμενο μητρώο')
            e.update({k: o[k] for k in ('snapshot_utc', 'run', 'gz_sha256', 'gz_bytes') if k in o})      # το αντικείμενο του κάδου είναι το παλιό
            e['older'] = list(o.get('older', []))
            st['unchanged'] += 1
        else:
            e['older'] = list(o.get('older', [])) + [{k: o[k] for k in ('key', 'sha256', 'rows', 'snapshot_utc', 'provisional', 'run') if k in o}]
            st['changed'] += 1
            st['changed_closed'] += 1 if not o.get('provisional') and not pid.startswith('ref/') else 0
            st['upload'].append(pid)
        ent[pid] = e
    for pid, o in old.items():
        if in_scan(pid, plan.get('scan_from')) and not o.get('gone_utc'):
            o['gone_utc'] = plan['snapshot_utc']       # ήταν στο εύρος που διαβάσαμε και δεν ήρθε: στη βάση δεν υπάρχει πια. Το αντίγραφο μένει.
            st['gone'] += 1
        else:
            st['carried'] += 1
        ent[pid] = o
    return ent, st


class R2:
    """Ο κάδος. Έχει ΜΟΝΟ: γράψε-αν-δεν-υπάρχει, διάβασε, βρες το νεότερο μητρώο. Κανένα σβήσιμο, καμία εγγραφή χωρίς τον όρο."""

    def __init__(self, env=None):
        env = os.environ if env is None else env
        if env.get(PG_SECRET) or env.get('PGPASSWORD'):
            raise VfErr('το βήμα του κάδου δεν πρέπει να βλέπει τον κωδικό της βάσης')
        acc, kid, sec = [(env.get(k) or '').strip() for k in ('CLOUDFLARE_ACCOUNT_ID', 'R2_VF_ACCESS_KEY_ID', 'R2_VF_SECRET_ACCESS_KEY')]
        if not acc or not kid or not sec:
            raise VfErr('λείπουν τα στοιχεία του κάδου')
        if not re.fullmatch(r'[0-9a-f]{32}', acc):
            raise VfErr('ο αριθμός λογαριασμού δεν έχει τη μορφή που περιμένουμε')
        import boto3
        from botocore.config import Config
        self.c = boto3.client('s3', endpoint_url='https://%s.r2.cloudflarestorage.com' % acc, aws_access_key_id=kid, aws_secret_access_key=sec, region_name='auto',
                              config=Config(signature_version='s3v4', retries={'max_attempts': 4, 'mode': 'standard'},
                                            request_checksum_calculation='when_required', response_checksum_validation='when_required'))

    @staticmethod
    def _code(e):
        r = getattr(e, 'response', None) or {}
        return (r.get('ResponseMetadata') or {}).get('HTTPStatusCode'), (r.get('Error') or {}).get('Code')

    def put_new(self, key, body):
        """True = γράφτηκε τώρα · False = υπήρχε ήδη («υπάρχει» 412 ή «κλειδωμένο» 409: ο κάδος ελέγχει το κλείδωμα πριν από τον όρο)."""
        try:
            self.c.put_object(Bucket=BUCKET, Key=key, Body=body, IfNoneMatch='*', ContentMD5=base64.b64encode(hashlib.md5(body).digest()).decode('ascii'),
                              ContentType='application/json' if key.endswith('.json') else 'application/gzip')
            return True
        except Exception as e:  # noqa: BLE001
            st, code = self._code(e)
            if st in (412, 409) or code in ('PreconditionFailed', 'ObjectLockedByBucketPolicy'):
                return False
            raise

    def get(self, key):
        return self.c.get_object(Bucket=BUCKET, Key=key)['Body'].read()

    def latest_manifest(self):
        best, tok = None, None
        while True:
            kw = {'Bucket': BUCKET, 'Prefix': PREFIX + 'manifest/'}
            if tok:
                kw['ContinuationToken'] = tok
            r = self.c.list_objects_v2(**kw)
            for o in r.get('Contents') or []:
                k = o.get('Key') or ''
                if MAN_RX.fullmatch(k) and (best is None or k > best):
                    best = k
            if not r.get('IsTruncated'):
                return best
            tok = r.get('NextContinuationToken')
            if not tok:
                raise VfErr('ο κάδος δεν έδωσε συνέχεια στη λίστα των μητρώων')


def ensure(cl, key, body, raw_sha, is_gz=True):
    """Γράψε-αν-δεν-υπάρχει και ΠΑΝΤΑ ξαναδιάβασε. → ('written' | 'existed', gz_sha256, gz_bytes) του αντικειμένου που είναι ΣΤΟΝ ΚΑΔΟ."""
    wrote = cl.put_new(key, body)
    back = cl.get(key)
    if back is None:
        raise VfErr('αντικείμενο που δεν ξαναδιαβάζεται από τον κάδο')
    if wrote and sha(back) != sha(body):
        raise VfErr('ό,τι γράφτηκε στον κάδο δεν είναι ό,τι στάλθηκε')
    if sha(gunzip(back) if is_gz else back) != raw_sha:
        raise VfErr('το αντικείμενο που υπάρχει ήδη στον κάδο με αυτό το όνομα έχει ΑΛΛΟ περιεχόμενο')
    return ('written' if wrote else 'existed'), sha(back), len(back)


def publish(plan, read_file, cl, now, init=False, gh_run=None):
    """→ (manifest, σύνοψη). Σειρά: έλεγχος plan και αρχείων → προηγούμενο μητρώο → αντικείμενα (το καθένα ξαναδιαβάζεται) → μητρώο ΤΕΛΕΥΤΑΙΟ."""
    run, _ = check_plan(plan, now, gh_run)
    files = {it['pid']: it for it in plan['items']}

    def body(pid, full=False):
        if pid == 'ref/schema':
            doc = read_file('schema.json')
            if sha(doc) != plan['schema_doc']['sha256'] or doc != canon(SCHEMA_DOC):
                raise VfErr('η περιγραφή σχήματος δεν είναι αυτή του κώδικα')
            return doc
        it = files[pid]
        b = read_file(it['file'])
        if len(b) != it['gz_bytes'] or sha(b) != it['gz_sha256']:
            raise VfErr('αρχείο του export που δεν είναι αυτό που περιγράφει το plan')
        if full:
            raw = gunzip(b)
            if sha(raw) != it['sha256'] or len(raw) != it['bytes'] or count_csv(raw) != it['rows']:
                raise VfErr('αρχείο του export με άλλο περιεχόμενο ή πλήθος γραμμών από το plan')
        return b
    for pid in ['ref/schema'] + sorted(files):               # ΟΛΟΙ οι έλεγχοι αρχείων πριν από την πρώτη κλήση στον κάδο (ένα αρχείο τη φορά στη μνήμη)
        body(pid, full=True)
    if init and plan['scope'] != 'full':
        raise VfErr('η πρώτη εγγραφή (init) θέλει scope full: αλλιώς ο πρώτος κατάλογος δεν θα είχε ό,τι είναι παλαιότερο από %d μέρες' % RECENT_DAYS)
    pk = cl.latest_manifest()
    prev, prev_ref, height = None, None, 1
    if pk is None:
        if not init:
            raise VfErr('δεν βρέθηκε προηγούμενο μητρώο στον κάδο. Αν είναι η ΠΡΩΤΗ εγγραφή, τρέξε με init· αλλιώς κάτι λείπει και δεν γράφω νέο κατάλογο από την αρχή')
    else:
        if init:
            raise VfErr('ζητήθηκε init αλλά ο κάδος έχει ήδη μητρώο')
        pb = cl.get(pk)
        try:
            prev = check_manifest(json.loads(gunzip(pb).decode('utf-8')))
        except (ValueError, UnicodeDecodeError):
            raise VfErr('το προηγούμενο μητρώο δεν διαβάζεται')
        if manifest_key(prev['height']) != pk or prev['run'].get('id') == run['id']:
            raise VfErr('το προηγούμενο μητρώο δεν είναι στη θέση που γράφει ή είναι αυτής της ίδιας εκτέλεσης')
        prev_ref, height = {'key': pk, 'sha256': sha(pb)}, prev['height'] + 1
    ent, st = merge(prev, plan, run['id'])
    if st['gone']:
        # τίποτα δεν σβήνεται από τη βάση (απόφαση «Α»). Αν λείπει κομμάτι που είχαμε, κάτι δεν πάει καλά: δεν γράφεται νέο μητρώο, αποφασίζει άνθρωπος
        raise VfErr('%d κομμάτια που υπάρχουν στο αρχείο ΔΕΝ ήρθαν από τη βάση. Δεν γράφω νέο μητρώο· το αρχείο μένει όπως ήταν' % st['gone'])
    n_written, n_existed, up_bytes = 0, 0, 0
    for pid in sorted(st['upload']):
        how, gs, gb = ensure(cl, ent[pid]['key'], body(pid), ent[pid]['sha256'], is_gz=pid != 'ref/schema')
        ent[pid]['gz_sha256'], ent[pid]['gz_bytes'] = gs, gb
        n_written += how == 'written'
        n_existed += how == 'existed'
        up_bytes += gb if how == 'written' else 0
    man = {'schema': SCHEMA, 'height': height, 'run': {'id': run['id'], 'utc': iso(now), 'tool_sha': plan.get('tool_sha', '')}, 'snapshot_utc': plan['snapshot_utc'], 'scope': plan['scope'],
           'scan_from': plan.get('scan_from'), 'server_version': plan.get('server_version', ''), 'prev': prev_ref, 'schema_doc': plan['schema_doc']['key'], 'cols': plan.get('cols', {}),
           'stats': {k: st[k] for k in ('new', 'unchanged', 'changed', 'changed_closed', 'carried', 'gone')}, 'entries': ent}
    mb = gz(canon(man))
    wrote = cl.put_new(manifest_key(height), mb)
    if sha(cl.get(manifest_key(height))) != sha(mb):
        # wrote = False και άλλο περιεχόμενο: άλλη εκτέλεση έγραψε πρώτη το επόμενο μητρώο. (False με ΙΔΙΟ περιεχόμενο = δική μας εγγραφή που ξαναστάλθηκε.)
        raise VfErr('το μητρώο που γράφτηκε δεν είναι αυτό που στάλθηκε' if wrote else
                    'άλλη εκτέλεση έγραψε πρώτη το επόμενο μητρώο· το δικό μας ΔΕΝ γράφτηκε και ο κατάλογος μένει έγκυρος. Τα αντικείμενα ανέβηκαν· ξανατρέξε')
    prov = sum(1 for e in ent.values() if e.get('provisional'))
    md = '\n'.join([
        '## vf-archive · αποθήκευση στον κάδο (%s%s)' % (plan['scope'], ' · πρώτη εγγραφή' if init else ''),
        '',
        '- στιγμή της βάσης: %s' % plan['snapshot_utc'],
        '- κομμάτια στον κατάλογο: %d (προσωρινά %d)' % (len(ent), prov),
        '- εξετάστηκαν τώρα: %d → νέα %d · ίδια με πριν %d · άλλαξαν %d (από αυτά ήδη κλειστά: %d)' % (len(plan['items']) + 1, st['new'], st['unchanged'], st['changed'], st['changed_closed']),
        '- μεταφέρθηκαν χωρίς έλεγχο (έξω από το εύρος): %d' % st['carried'],
        '- αντικείμενα που γράφτηκαν: %d (%.2f MB) · υπήρχαν ήδη και επαληθεύτηκαν: %d' % (n_written, up_bytes / 1e6, n_existed),
        '- κάθε αντικείμενο ξαναδιαβάστηκε από τον κάδο· το μητρώο γράφτηκε τελευταίο',
        ('- ⚠ κομμάτια που υπήρχαν στο αρχείο και ΔΕΝ υπάρχουν πια στη βάση: %d (το αντίγραφο μένει)' % st['gone']) if st['gone'] else '- κανένα κομμάτι δεν χάθηκε από τη βάση',
        '']) + '\n'
    return man, md


def verify(cl, sample, seed):
    """Δείγμα αντικειμένων του νεότερου μητρώου (sample = 0: όλα): ξανακατέβασμα, αποτύπωμα ασυμπίεστων, πλήθος γραμμών. → (σύνοψη, rc)"""
    pk = cl.latest_manifest()
    if pk is None:
        raise VfErr('δεν βρέθηκε μητρώο στον κάδο')
    try:
        man = check_manifest(json.loads(gunzip(cl.get(pk)).decode('utf-8')))
    except (ValueError, UnicodeDecodeError):
        raise VfErr('το μητρώο δεν διαβάζεται')
    objs, bad0 = [], 0
    if manifest_key(man['height']) != pk:
        raise VfErr('το νεότερο μητρώο δεν είναι στη θέση που γράφει')
    if man.get('prev'):                                   # ο κρίκος με το προηγούμενο: υπάρχει και έχει το αποτύπωμα που γράφει το νεότερο
        try:
            if man['prev'].get('key') != manifest_key(man['height'] - 1) or sha(cl.get(man['prev']['key'])) != man['prev'].get('sha256'):
                bad0 += 1
        except Exception:  # noqa: BLE001
            bad0 += 1
    elif man['height'] != 1:
        bad0 += 1
    for pid, e in man['entries'].items():
        objs.append((pid, e['key'], e['sha256'], e['rows']))
        for o in e.get('older', []):
            if isinstance(o, dict) and KEY_RX.fullmatch(str(o.get('key'))) and HEX_RX.fullmatch(str(o.get('sha256'))):
                objs.append((pid, o['key'], o['sha256'], o.get('rows')))
            else:
                bad0 += 1                                 # εγγραφή παλαιότερου αντικειμένου που δεν διαβάζεται: μετρά ως κακό, δεν προσπερνιέται
    objs.sort(key=lambda x: sha((seed + x[1]).encode('utf-8')))
    pick = objs if not sample else objs[:sample]
    bad = bad0
    for pid, key, want, rows in pick:
        try:
            b = cl.get(key)
            raw = b if key.endswith('.json') else gunzip(b)
            if sha(raw) != want or (not key.endswith('.json') and type(rows) is int and count_csv(raw) != rows):
                bad += 1
        except VfErr:
            bad += 1
        except Exception:  # noqa: BLE001 — λείπει ή δεν διαβάζεται: μετρά ως κακό, χωρίς ξένο κείμενο
            bad += 1
    md = '\n'.join(['## vf-archive · έλεγχος του κάδου', '', '- μητρώο: της %s, %d κομμάτια' % (man.get('snapshot_utc'), len(man['entries'])),
                    '- αντικείμενα στον κατάλογο (τρέχοντα και παλαιότερα): %d · ελέγχθηκαν: %d' % (len(objs), len(pick)),
                    ('- ❌ αντικείμενα που λείπουν ή δεν συμφωνούν: %d' % bad) if bad else '- όλα συμφωνούν (αποτύπωμα και πλήθος γραμμών)', '']) + '\n'
    return md, (1 if bad else 0)


# ------------------------------------------------------------------ εκτέλεση
def _out(path, text):
    os.makedirs(path, exist_ok=True)
    with open(os.path.join(path, 'summary.md'), 'w', encoding='utf-8') as f:
        f.write(text)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=('export', 'publish', 'verify'))
    ap.add_argument('--stage')
    ap.add_argument('--out')
    ap.add_argument('--scope', choices=('recent', 'full'), default='recent')
    ap.add_argument('--init', action='store_true')
    ap.add_argument('--sample', type=int, default=25)
    a = ap.parse_args(argv)
    env, now, where = os.environ, dt.datetime.now(UTC), 'αρχή'
    try:
        if a.cmd == 'export':
            if not a.stage:
                raise VfErr('λείπει το --stage')
            where = 'ανάγνωση της βάσης'
            plan = do_export(a.stage, a.scope, env, now)
            _out(a.out or a.stage, export_summary(plan))
        elif a.cmd == 'publish':
            if not a.stage:
                raise VfErr('λείπει το --stage')
            stage = stage_dir(a.stage, env)
            where = 'έλεγχος του plan'
            with open(os.path.join(stage, 'plan.json'), 'rb') as f:
                plan = json.loads(f.read().decode('utf-8'))

            def read_file(name):
                if not re.fullmatch(r'(p[0-9]{6}\.csv\.gz|schema\.json)', name):
                    raise VfErr('άκυρο όνομα αρχείου')
                with open(os.path.join(stage, name), 'rb') as f:
                    return f.read()
            where = 'σύνδεση με τον κάδο'
            cl = R2(env)
            where = 'αποθήκευση στον κάδο'
            _, md = publish(plan, read_file, cl, now, a.init, env.get('GITHUB_RUN_ID'))
            _out(a.out or stage, md)
        else:
            if not a.out:
                raise VfErr('λείπει το --out')
            where = 'σύνδεση με τον κάδο'
            cl = R2(env)
            where = 'έλεγχος του κάδου'
            md, rc = verify(cl, max(0, min(a.sample, 100000)), run_id(now, env.get('GITHUB_RUN_ID'), env.get('GITHUB_RUN_ATTEMPT')))
            _out(a.out, md)
            if rc:
                print('::error::ο έλεγχος του κάδου βρήκε αντικείμενα που λείπουν ή δεν συμφωνούν')
            return rc
        return 0
    except VfErr as e:
        print('::error::vf-archive (%s): %s' % (where, e))
        return 1
    except Exception as e:  # noqa: BLE001 — ΠΟΤΕ το κείμενο ή το traceback ενός ξένου σφάλματος: μπορεί να έχει δεδομένα ή διευθύνσεις
        print('::error::vf-archive (%s): απρόσμενο σφάλμα τύπου %s' % (where, re.sub(r'[^A-Za-z0-9_.]', '', type(e).__name__)[:60]))
        return 1


if __name__ == '__main__':
    sys.exit(main())
