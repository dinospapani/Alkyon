/* Alkyon · «vf-collect» — συλλέκτης επαλήθευσης προγνώσεων (Κύμα · Φάση 1Β, m-wave-1b). Έκδοση συλλέκτη: vf6.
   Κάθε SQL, cron και deploy θέλει χωριστό «ναι» του Dinos. Σχέδιο: claude/alkyon-wave-1b-step0-2026-12-20.md.
   vf2 (Dinos 20/12 16:05 «Εγκρίνω»): διορθώσεις από τον έλεγχο του ChatGPT στο 84781a5 (claude/alkyon-m-wave-1b-chatgpt-review-2026-12-20.md).
   vf3 (Dinos 20/12 16:28 «Ναι»): διορθώσεις από τον 2ο έλεγχο του ChatGPT στο 50d3cfd: η ταυτότητα (exact / estimated / mixed / product) και η
   ώρα πρώτης ΕΠΙΤΥΧΗΜΕΝΗΣ λήψης βγαίνουν στη βάση από τις αποθηκευμένες σειρές · το data_end_time είναι ΑΠΟΚΛΕΙΣΤΙΚΟ όριο · «χωρίς κάλυψη» μετρά
   ως πλήρες μόνο για ρητά γνωστά ζεύγη μοντέλου–σημείου (NOCOVER), κάθε άλλο κενό ξαναδοκιμάζεται · πληρότητα ανά σειρά (n_valid / n_exp) ·
   μετρήσεις ανά αισθητήρα (διάδρομοι αεροδρομίων), το COR δεν σβήνεται από παλαιότερο δελτίο, διπλή ώρα στην αλλαγή σε χειμερινή.
   vf4 (Dinos 20/12 16:59 «εγκρίνω»): διορθώσεις από τον 3ο έλεγχο του ChatGPT στο 35d343d: πληρέστερη μεταγενέστερη λήψη γράφεται ως ΝΕΑ ΕΚΔΟΣΗ
   της σειράς (η πρώτη μένει αυτούσια) · κάθε μέτρηση γράφει την έκδοση θέσης του σταθμού της (loc), που αποφασίζεται ΠΡΙΝ από την εγγραφή ·
   πρόγνωση από το Forecast/Marine API χωρίς έγκυρο data_end_time δεν γράφεται · πίνακας με λάθος μήκος = ελαττωματική απάντηση (όχι «χωρίς
   κάλυψη») · σε κλήση πολλών σημείων απαιτείται πλήρης αρίθμηση location_id · διπλή ώρα χωρίς ανοχή · αδύνατες τιμές (αρνητικές) = NULL.
   vf5 (Dinos 20/12 17:14 «Προχώρα»): διορθώσεις από τον 4ο έλεγχο του ChatGPT στο 0c46a82: νέα έκδοση σειράς και όταν φέρνει ώρες που δεν
   είχε καμία προηγούμενη (στη βάση) · το COR χωρίς συντεταγμένες κρατά τη θέση της μέτρησης (στη βάση) · αριθμοί που απορρίφθηκαν (π.χ. −999)
   δίνουν «invalid», όχι «χωρίς κάλυψη» · ο έλεγχος ορίων γίνεται ΠΡΙΝ από τη στρογγυλοποίηση.
   vf6 (m-wave-p2, Dinos 21/12 14:31 «Ναι»· 2ος και 3ος γύρος 14:57 μετά τους ελέγχους του ChatGPT στο bf6657d και στο 48e3a54): η λίστα «μετά την έναρξη» του 5ου ελέγχου του ChatGPT. Θέλει ΠΡΩΤΑ το sql/2026-12-21-wave-verif-p2.sql.
   τιμή που δεν είναι ούτε null ούτε αριθμός (π.χ. "0.5", false) = «invalid» · «old run» δεν είναι καθαρή επιτυχία · receiptTime του METAR ·
   πηγή που στέλνει μόνο μετρήσεις που έχουμε ήδη = «stuck» μετά από όριο, και πόσοι σταθμοί έχουν παλιά μέτρηση (lag) · δεύτερο COR (στη βάση) ·
   παρατεταμένο «noid» ανά μοντέλο και ομάδα σημείων → alert στην κατάσταση · γράφεται ποιος server του Open-Meteo κλήθηκε (customer / free), ΠΟΤΕ το κλειδί.
   Τι κάνει (μόνο στον server, χωριστά από το quick-processor της ασφάλειας):
   - POST ?task=fc (pg_cron ανά 15′). Τρεις τρόποι ανά μοντέλο:
       «run»     άνεμος: νέο run στο metadata + 10′ → Single Runs API με ΡΗΤΟ run= (ταυτότητα «exact»). Αν το Single Runs δεν απαντήσει σε
                 4 προσπάθειες, πέφτει στον τρόπο «est».
       «est»     κύμα (δεν υπάρχει Single Runs): Forecast/Marine API, metadata ΠΡΙΝ και ΜΕΤΑ τη λήψη (αν άλλαξε το run, η λήψη πετιέται),
                 κόψιμο στο data_end_time του run. Ταυτότητα «estimated».
       «product» ό,τι δείχνει η εφαρμογή (icon_seamless, gfs_seamless): στιγμιότυπο ανά 3 ώρες, ΟΧΙ run. Ταυτότητα «product».
     Όλη η εγγραφή ενός run γίνεται σε ΜΙΑ συναλλαγή (RPC vf_store_run): ποτέ «ok» χωρίς σειρές. Η πρώτη λήψη μιας σειράς δεν αλλάζει ποτέ·
     οι επόμενες προσπάθειες προσθέτουν ό,τι λείπει και, αν φέρουν ΠΕΡΙΣΣΟΤΕΡΕΣ έγκυρες τιμές για σειρά που υπάρχει, νέα έκδοσή της (ver).
   - POST ?task=obs (pg_cron ανά 10′): METAR Κύπρου (aviationweather.gov) και σταθμοί Τμήματος Μετεωρολογίας, απευθείας, ανά πηγή.
   Κανόνες: τιμή που λείπει = NULL, ποτέ 0 · ώρες με πραγματικό UTC (όχι θέση στον πίνακα) · εγγενές βήμα του μοντέλου · σταθμοί ξηράς
   cell_selection=land, σημεία θάλασσας sea, και γράφεται το κελί που επέστρεψε το API · έλεγχος μονάδων · απουσία ριπής ≠ μηδενική ριπή.
   Απευθείας στο Open-Meteo (όχι μέσω του Worker «wx»)· με OM_KEY → customer-*. Το κλειδί δεν γράφεται σε βάση, απάντηση ή log.
   Φρένα: μυστικό cron · VF_OFF=1 · βάση ≥ 350 MB (και για τις μετρήσεις) · ενιαίο χρονικό όριο · έως 6 προσπάθειες ανά run.
   Το αρχείο είναι σκέτη JavaScript (χωρίς τύπους), ώστε να τρέχει ίδιο στο Deno και στα unit tests (Node). */
globalThis.__ALKYON_EDGE_BUILD = '8ab2e0468cb9';
export const ALG = 'vf7';
export const WAIT_MS = 10 * 60e3;      /* αναμονή μετά το last_run_availability_time (σύσταση Open-Meteo) */
export const DB_STOP_MB = 350;         /* το Supabase Free έχει 500 MB */
export const MAX_TRIES = 6;            /* προσπάθειες για ελλιπές run (6 × 15′) */
export const SR_TRIES = 4;             /* τόσες με Single Runs· μετά «est» */
export const BUDGET_MS = 45e3;         /* ενιαίο όριο για όλο το task (το cron περιμένει 60″) */
export const PROD_H = 3;               /* στιγμιότυπο «προϊόντος» ανά 3 ώρες */
export const FUTURE_OBS_MS = 10 * 60e3;
export const FAR_DEG = 0.6;            /* κελί που επέστρεψε το API πιο μακριά από τόσο = λάθος αντιστοίχιση σημείου */
export const DB_WARN_MB = [250, 300];  /* προειδοποίηση πριν από το φρένο */
export const NOID_WARN_MS = 4 * 3600e3;   /* τόσο συνεχόμενο «noid» σε ένα μοντέλο → alert στην κατάσταση (δεν στέλνει ειδοποίηση πουθενά) */
/* Πηγή που απαντά, αλλά μόνο με μετρήσεις που έχουμε ήδη: τόσες συνεχόμενες εκτελέσεις (ανά 10′) χωρίς ΚΑΜΙΑ νέα γραμμή → «stuck».
   METAR: νέο δελτίο ανά 30–60′ → 2 ώρες. ΤΜ: ενημέρωση ανά 10′ → 1 ώρα. */
export const QUIET_MAX = { METAR: 12, DoM: 6 };
/* Σταθμός του οποίου η πιο πρόσφατη μέτρηση είναι παλαιότερη από τόσο μετριέται στο lag (μόνο πληροφορία). */
export const LAG_MS = { METAR: 100 * 60e3, DoM: 45 * 60e3 };
/* Ζεύγη μοντέλου–σημείου όπου το μοντέλο ΔΕΝ έχει κελί θάλασσας (ζωντανός έλεγχος 20/12/2026: null σε όλη τη σειρά). ΜΟΝΟ αυτά μετρούν ως
   «πλήρες χωρίς τιμή». Συνεχίζουν να ζητούνται σε κάθε run: αν κάποτε έρθει τιμή, γράφεται κανονικά. Κάθε άλλο κενό = ελλιπές. */
export const NOCOVER = { ecmwf_wam025: [38, 39, 40] };
const H = 3600e3, T_META = 8000, T_FC = 20000, T_DB = 12000, T_OBS = 15000, MIN_LEFT = 4000;

/* 26 σημεία: 16 παράκτιοι σταθμοί ανέμου (ακριβώς στη θέση του σταθμού) + 10 σημεία θάλασσας (ελεγμένα με το coast_cy.geojson).
   Το 40 είναι η θέση του κυματογράφου Spotter του HydrOTEC (ΤΕΠΑΚ) στη Μαρίνα Αγίας Νάπας, από τα δημοσιευμένα CSV (34,9761 / 33,9396).
   ΠΡΟΣΟΧΗ: αν αλλάξει η θέση ενός σημείου, παίρνει ΝΕΟ id (ο συλλέκτης αρνείται να γράψει σε σημείο που «μετακινήθηκε»). */
export const POINTS = [
  { id: 1, code: 'LCPH', name: 'Αεροδρόμιο Πάφου', lat: 34.7154, lon: 32.4791, kind: 'station', station: 'LCPH' },
  { id: 2, code: 'PAPHOS', name: 'Πάφος', lat: 34.7794, lon: 32.4385, kind: 'station', station: 'PAPHOS' },
  { id: 3, code: 'AKAMAS', name: 'Ακάμας', lat: 35.026, lon: 32.3289, kind: 'station', station: 'AKAMAS' },
  { id: 4, code: 'POLIS', name: 'Πόλη Χρυσοχούς', lat: 35.042, lon: 32.4372, kind: 'station', station: 'POLIS' },
  { id: 5, code: 'KPYRGOS', name: 'Κάτω Πύργος', lat: 35.1816, lon: 32.6871, kind: 'station', station: 'KPYRGOS' },
  { id: 6, code: 'AVDIMOU', name: 'Αυδήμου', lat: 34.6844, lon: 32.7574, kind: 'station', station: 'AVDIMOU' },
  { id: 7, code: 'LCRA', name: 'Ακρωτήρι', lat: 34.5904, lon: 32.9879, kind: 'station', station: 'LCRA' },
  { id: 8, code: 'LIMASSOL', name: 'Λεμεσός (λιμάνι)', lat: 34.6457, lon: 33.004, kind: 'station', station: 'LIMASSOL' },
  { id: 9, code: 'TEPAK', name: 'Λεμεσός (ΤΕΠΑΚ)', lat: 34.677, lon: 33.0375, kind: 'station', station: 'TEPAK' },
  { id: 10, code: 'PAREKLISIA', name: 'Παρεκκλησιά', lat: 34.7388, lon: 33.159, kind: 'station', station: 'PAREKLISIA' },
  { id: 11, code: 'PENTAKOMO', name: 'Πεντάκωμο', lat: 34.7076, lon: 33.2617, kind: 'station', station: 'PENTAKOMO' },
  { id: 12, code: 'ZYGI', name: 'Ζύγι', lat: 34.7413, lon: 33.3271, kind: 'station', station: 'ZYGI' },
  { id: 13, code: 'LCLK', name: 'Αεροδρόμιο Λάρνακας', lat: 34.8735, lon: 33.6173, kind: 'station', station: 'LCLK' },
  { id: 14, code: 'FANEROMENI', name: 'Λάρνακα', lat: 34.9116, lon: 33.6301, kind: 'station', station: 'FANEROMENI' },
  { id: 15, code: 'XYLOPHAGOU', name: 'Ξυλοφάγου', lat: 34.9778, lon: 33.838, kind: 'station', station: 'XYLOPHAGOU' },
  { id: 16, code: 'CAVO_GRECO', name: 'Κάβο Γκρέκο', lat: 34.971, lon: 34.0708, kind: 'station', station: 'CAVO_GRECO' },
  { id: 31, code: 'SEA_PAPHOS_W', name: 'Πάφος ανοιχτά (δυτικά)', lat: 34.72, lon: 32.33, kind: 'sea' },
  { id: 32, code: 'SEA_CHRYSOCHOU', name: 'Κόλπος Χρυσοχούς', lat: 35.08, lon: 32.42, kind: 'sea' },
  { id: 33, code: 'SEA_POMOS', name: 'Πωμός – Κάτω Πύργος', lat: 35.2, lon: 32.6, kind: 'sea' },
  { id: 34, code: 'SEA_EPISKOPI', name: 'Κόλπος Επισκοπής (Πισσούρι)', lat: 34.62, lon: 32.78, kind: 'sea' },
  { id: 35, code: 'SEA_AKROTIRI', name: 'Κόλπος Ακρωτηρίου (Λεμεσός)', lat: 34.62, lon: 33.08, kind: 'sea' },
  { id: 36, code: 'SEA_ZYGI', name: 'Ζύγι – Βασιλικό', lat: 34.68, lon: 33.33, kind: 'sea' },
  { id: 37, code: 'SEA_LARNACA', name: 'Κόλπος Λάρνακας', lat: 34.88, lon: 33.7, kind: 'sea' },
  { id: 38, code: 'SEA_AYIA_NAPA', name: 'Αγία Νάπα – Κάβο Γκρέκο', lat: 34.93, lon: 34.02, kind: 'sea' },
  { id: 39, code: 'SEA_PROTARAS', name: 'Πρωταράς (ανατολικά)', lat: 35.02, lon: 34.1, kind: 'sea' },
  { id: 40, code: 'SEA_HYDROTEC', name: 'Μαρίνα Αγίας Νάπας (κυματογράφος HydrOTEC)', lat: 34.9761, lon: 33.9396, kind: 'sea' },
];

/* Μοντέλα. code = όπως το ζητά το API (&models=) · meta = φάκελος metadata. Ελέγχθηκαν ζωντανά 20/12/2026 (metadata + Single Runs):
   icon_eu: τα runs 03/09/15/21 φτάνουν μόνο +30 h · gfs_global = άνεμος GFS 0,13° + ριπές/πίεση GFS 0,25° (το gfs013 μόνο του δεν έχει
   ριπές/πίεση) · το AIFS δεν έχει ριπές · η προεπιλογή του Marine API στην Κύπρο = meteofrance_wave · το ecmwf_wam025 δεν έχει τιμή
   σε μερικά παράκτια κελιά → και το ecmwf_wam (9 km) · τα ECMWF WAM δεν δίνουν χωριστά κύμα ανέμου / swell. */
export const MODELS = [
  { id: 1, code: 'ecmwf_ifs025', kind: 'wind', mode: 'run', meta: 'ecmwf_ifs025', hz: 168 },
  { id: 2, code: 'ecmwf_ifs', kind: 'wind', mode: 'run', meta: 'ecmwf_ifs', hz: 168 },
  { id: 5, code: 'ecmwf_aifs025_single', kind: 'wind', mode: 'run', meta: 'ecmwf_aifs025_single', hz: 168 },
  { id: 6, code: 'icon_eu', kind: 'wind', mode: 'run', meta: 'dwd_icon_eu', hz: 120 },
  { id: 7, code: 'icon_global', kind: 'wind', mode: 'run', meta: 'dwd_icon', hz: 168 },
  { id: 8, code: 'gfs_global', kind: 'wind', mode: 'run', meta: 'ncep_gfs013', hz: 168 },
  { id: 3, code: 'icon_seamless', kind: 'wind', mode: 'product', hz: 168 },
  { id: 4, code: 'gfs_seamless', kind: 'wind', mode: 'product', hz: 168 },
  { id: 11, code: 'meteofrance_wave', kind: 'wave', mode: 'est', meta: 'meteofrance_wave', hz: 168 },
  { id: 12, code: 'ecmwf_wam025', kind: 'wave', mode: 'est', meta: 'ecmwf_wam025', hz: 168 },
  { id: 13, code: 'ecmwf_wam', kind: 'wave', mode: 'est', meta: 'ecmwf_wam', hz: 168 },
];

/* [αριθμός, όνομα Open-Meteo, πολλαπλασιαστής, μονάδα που ΠΡΕΠΕΙ να δηλώνει το API]. kn ×10 · μοίρες · hPa ×10 · cm · s ×10. */
export const VARS = {
  wind: [[1, 'wind_speed_10m', 10, 'kn'], [2, 'wind_direction_10m', 1, '°'], [3, 'wind_gusts_10m', 10, 'kn'], [4, 'pressure_msl', 10, 'hPa']],
  wave: [[10, 'wave_height', 100, 'm'], [11, 'wave_direction', 1, '°'], [12, 'wave_period', 10, 's'], [13, 'wind_wave_height', 100, 'm'], [14, 'wind_wave_direction', 1, '°'],
    [15, 'wind_wave_period', 10, 's'], [16, 'swell_wave_height', 100, 'm'], [17, 'swell_wave_direction', 1, '°'], [18, 'swell_wave_period', 10, 's']],
};
/* Χωρίς αυτή τη μεταβλητή το σημείο ΔΕΝ μετρά ως πλήρες: άνεμος χωρίς ταχύτητα ή κύμα χωρίς ύψος δεν είναι πρόγνωση. */
export const REQ = { wind: 1, wave: 10 };
/* ---- Πλέγμα θάλασσας (m-wave-grid, vf7): ΜΟΝΟ ύψος κύματος, για σύγκριση με τον δορυφόρο (ύψος κύματος κατά μήκος τροχιάς). Χωριστό
   task «grid» με δικό του cron και δική του κατάσταση («vf-grid»)· τα «fc» / «obs» δεν αλλάζουν. Τα μοντέλα του πλέγματος είναι ΨΕΥΔΟ-μοντέλα
   (id γονικού + 100, code «…@grid», parent = γονικό), ώστε τα runs και η πληρότητα των 10 σημείων να μη μπερδεύονται με του πλέγματος.
   ΞΗΡΑ (έλεγχος ChatGPT στο 0454632, P0.1 / P1.1): δεν υπάρχει έτοιμη μάσκα, και ένα κενό μπορεί να είναι προσωρινή βλάβη του παρόχου. Γι' αυτό
   κρατιέται ΜΑΣΚΑ ΚΑΛΥΨΗΣ ανά ψευδο-μοντέλο και κόμβο στην κατάσταση «vf-grid» (mask[code] = { w: κόμβοι που έδωσαν ΠΟΤΕ τιμή, d: πόσα
   διαφορετικά υγιή runs στη σειρά ήρθαν κενοί, r: τελευταίο run που μετρήθηκε }):
     · κόμβος που έχει δώσει τιμή και τώρα ήρθε κενός (ή με μακρινό κελί) → ΛΕΙΠΕΙ («lost»): το run μένει ελλιπές και ξαναζητείται·
     · κόμβος που δεν έδωσε ποτέ τιμή → «dry?» (ελλιπές) ώσπου να έρθει κενός σε GRID_DRY_RUNS διαφορετικά, ΥΓΙΗ και ΟΛΟΚΛΗΡΑ runs στη σειρά·
       μόνο τότε δηλώνεται «χωρίς κάλυψη». Μία έγκυρη τιμή αργότερα τον ξαναβάζει αμέσως στους κόμβους με κάλυψη·
     · υγιές = τουλάχιστον GRID_MIN των κόμβων έδωσαν τιμή. Σε μη υγιή προσπάθεια τίποτα δεν μετρά ως «χωρίς κάλυψη» και τίποτα δεν μαθαίνεται.
   Όλοι οι κόμβοι ζητούνται πάντα (η παράλειψη των επιβεβαιωμένων για οικονομία = επόμενο branch). Αν η μάσκα δεν διαβάζεται, το task σταματά
   χωρίς να γράψει κατάσταση (δεν πρέπει να σβηστεί ό,τι έχει μάθει).
   Φρένο χώρου (P1.3): το πλέγμα σταματά στα GRID_STOP_MB, πριν από το γενικό όριο, ώστε να μη φάει τον χώρο των μετρήσεων και των 10 σημείων. */
export const GRID = { lat0: 33.5, lat1: 36.5, lon0: 31, lon1: 35.5, step: 0.25 };
export const GRID_CHUNK = 100, GRID_MIN = 0.5, GRID_ID0 = 1000, GRID_DRY_RUNS = 6, GRID_STOP_MB = 300;
export const GRID_POINTS = (() => { const a = [], nr = Math.round((GRID.lat1 - GRID.lat0) / GRID.step) + 1, nc = Math.round((GRID.lon1 - GRID.lon0) / GRID.step) + 1;
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const lat = +(GRID.lat0 + r * GRID.step).toFixed(2), lon = +(GRID.lon0 + c * GRID.step).toFixed(2);
    a.push({ id: GRID_ID0 + r * nc + c, code: 'G' + Math.round(lat * 100) + 'N' + Math.round(lon * 100) + 'E', name: 'Πλέγμα ' + lat.toFixed(2) + ' Β ' + lon.toFixed(2) + ' Α', lat, lon, kind: 'grid' }); }
  return a; })();
export const GRID_MODELS = MODELS.filter(m => m.kind === 'wave').map(m => ({ ...m, id: m.id + 100, code: m.code + '@grid', api: m.code, parent: m.id, grid: true, vars: VARS.wave.filter(v => v[0] === REQ.wave) }));
const varsOf = m => m.vars || VARS[m.kind], apiCode = m => m.api || m.code, ALL_MODELS = MODELS;
export const METAR_IDS = ['LCLK', 'LCPH', 'LCRA', 'LCEN', 'LCGK'];
const DOM_URLS = ['https://www.dom.org.cy/AWS/OpenData/CyDoM.xml', 'http://www.dom.org.cy/AWS/OpenData/CyDoM.xml'];
const UA = { 'User-Agent': 'Alkyon/1.0 (fishing app)' };

const HOST = { wind: 'api', wave: 'marine-api' }, PATH = { wind: 'forecast', wave: 'marine' };
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const iso = ms => new Date(ms).toISOString();
/* κλιμάκωση σε smallint· ό,τι δεν είναι αριθμός ή δεν χωρά → null (ποτέ 0) */
export function scale(v, k) { if (v == null || typeof v !== 'number' || !Number.isFinite(v)) return null; const x = Math.round(v * k); return x >= -32768 && x <= 32767 ? x : null; }
/* λήψη ΚΑΙ ανάγνωση του σώματος μέσα στο ίδιο χρονικό όριο */
async function grab(F, url, opt, ms, as) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), Math.max(1, ms));
  try { const r = await F(url, { ...(opt || {}), signal: ac.signal }); const x = await r.text(); let body = x; if (as !== 'text') { try { body = x ? JSON.parse(x) : null; } catch (e) { body = undefined; } } return { ok: r.ok, status: r.status, body }; }
  finally { clearTimeout(t); }
}

export function metaUrl(m, key) {
  const h = HOST[m.kind];
  return key ? `https://customer-${h}.open-meteo.com/data/${m.meta}/static/meta.json?apikey=${encodeURIComponent(key)}` : `https://${h}.open-meteo.com/data/${m.meta}/static/meta.json`;
}
/* Σταθμοί ξηράς → κελί ξηράς· σημεία θάλασσας → κελί θάλασσας. Χωριστές κλήσεις (η επιλογή ισχύει για όλο το αίτημα). */
export function groups(m) {
  if (m.grid) { const g = []; for (let i = 0; i < GRID_POINTS.length; i += GRID_CHUNK) g.push({ sel: 'sea', tag: 'g' + g.length, pts: GRID_POINTS.slice(i, i + GRID_CHUNK) }); return g; }
  const sea = POINTS.filter(p => p.kind === 'sea');
  return m.kind === 'wave' ? [{ sel: 'sea', pts: sea }] : [{ sel: 'land', pts: POINTS.filter(p => p.kind === 'station') }, { sel: 'sea', pts: sea }];
}
export const expected = m => groups(m).reduce((a, g) => a + g.pts.length, 0);
/* api 's' = Single Runs (ρητό run=, η σειρά ξεκινά από την ώρα του run) · 'f' = Forecast/Marine API (οι ώρες πριν από το run ζητούνται μόνο
   για να υπάρχει η ώρα του run στη σειρά· δεν αποθηκεύονται). */
export function fcUrl(m, g, api, key, now, runMs, srHost) {
  const base = 'latitude=' + g.pts.map(p => p.lat.toFixed(4)).join(',') + '&longitude=' + g.pts.map(p => p.lon.toFixed(4)).join(',') +
    '&hourly=' + varsOf(m).map(v => v[1]).join(',') + (m.kind === 'wind' ? '&wind_speed_unit=kn' : '') + '&timezone=UTC&cell_selection=' + g.sel + '&models=' + apiCode(m);
  const k = key ? '&apikey=' + encodeURIComponent(key) : '';
  if (api === 's') return `https://${srHost || (key ? 'customer-single-runs-api' : 'single-runs-api')}.open-meteo.com/v1/forecast?${base}&run=${iso(runMs).slice(0, 16)}&forecast_hours=${m.hz + 1}${k}`;
  const past = Math.min(48, Math.max(1, Math.ceil((now - runMs) / H) + 1)), fut = Math.max(1, m.hz - past + 4);
  return `https://${key ? 'customer-' : ''}${HOST[m.kind]}.open-meteo.com/v1/${PATH[m.kind]}?${base}&past_hours=${past}&forecast_hours=${fut}${k}`;
}

/* Απάντηση ενός σημείου → { rows, has, why } ή { bad }.
   - Κάθε τιμή αντιστοιχίζεται με το ΠΡΑΓΜΑΤΙΚΟ UTC της (όχι με τη θέση της)· ώρα που λείπει από την απάντηση = null στη θέση της.
   - endMs = data_end_time του run, ΑΠΟΚΛΕΙΣΤΙΚΟ όριο (τελευταία ώρα + ένα βήμα): γράφονται μόνο ώρες < endMs.
   - bad: χωρίς hourly/time, ώρες διπλές ή μη αύξουσες, η ώρα του run λείπει από τη σειρά, χωρίς κελί, κελί πολύ μακριά από το σημείο,
     ή πίνακας μεταβλητής με άλλο μήκος από τις ώρες (ελαττωματική απάντηση: δεν κρατιέται τίποτα από το σημείο).
   - Μονάδα διαφορετική από την αναμενόμενη → η μεταβλητή απορρίπτεται. Μεταβλητή χωρίς καμία τιμή δεν γράφεται.
   - Τιμή φυσικά αδύνατη (αρνητική, ή διεύθυνση > 360°) ή που δεν χωρά → null, και μετριέται ως «απορρίφθηκε» (έλεγχος πριν από τη στρογγυλοποίηση).
     Το ίδιο και τιμή που δεν είναι ούτε null ούτε αριθμός (π.χ. "0.5", false: αλλαγή μορφής του API): null, «απορρίφθηκε», ποτέ μετατροπή.
   - Κάθε σειρά έχει n_valid (τιμές που υπάρχουν) και n_exp (όσες έπρεπε, από το πραγματικό μήκος του run): η πληρότητα κρίνεται στη βάση.
   - has: υπάρχει η υποχρεωτική μεταβλητή. Αλλιώς why: empty = η υποχρεωτική ΥΠΑΡΧΕΙ στην απάντηση, με σωστό μήκος και σωστή μονάδα, όλες
     οι τιμές της είναι ΠΡΑΓΜΑΤΙΚΑ null και δεν ήρθε καμία άλλη τιμή (μόνο αυτό μπορεί να σημαίνει «χωρίς κάλυψη») · units (απορρίφθηκε για
     μονάδα) · invalid (ο πάροχος έστειλε αριθμούς στην υποχρεωτική, αλλά απορρίφθηκαν όλοι, π.χ. −999) ·
     novar (η υποχρεωτική λείπει εντελώς από την απάντηση) · noreq (η υποχρεωτική κενή, ενώ άλλες μεταβλητές έχουν τιμές). */
const DIRV = [2, 11, 14, 17];
export function rowsFor(m, pt, one, runMs, stepH, endMs) {
  const h = one && one.hourly; if (!h || !Array.isArray(h.time) || !h.time.length) return { bad: 'shape' };
  if (typeof one.latitude !== 'number' || typeof one.longitude !== 'number') return { bad: 'cell' };
  if (Math.abs(one.latitude - pt.lat) > FAR_DEG || Math.abs(one.longitude - pt.lon) > FAR_DEG) return { bad: 'far' };
  const idx = new Map(); let prev = -Infinity;
  for (let i = 0; i < h.time.length; i++) { const t = Date.parse(h.time[i] + ':00Z'); if (!Number.isFinite(t) || t <= prev) return { bad: 'time' }; prev = t; idx.set(t, i); }
  if (!idx.has(runMs)) return { bad: 'norun' };
  const units = one.hourly_units || {}, rows = []; let has = false, unitBad = false, reqNull = false, reqInv = false;
  const end = Number.isFinite(endMs) && endMs > runMs ? endMs : Infinity;
  for (const [vid, name, k, unit] of varsOf(m)) {
    const key = h[name + '_' + apiCode(m)] !== undefined ? name + '_' + apiCode(m) : name, a = h[key]; if (a === undefined) continue;
    if (!Array.isArray(a) || a.length !== h.time.length) return { bad: 'shape' };
    const vals = []; let nv = 0, nr = 0;
    for (let t = runMs; t <= runMs + m.hz * H && t < end; t += stepH * H) { const i = idx.get(t), raw = i == null ? null : a[i]; let x = null;
      if (typeof raw === 'number' && Number.isFinite(raw)) { x = raw < 0 || (DIRV.includes(vid) && raw > 360) ? null : scale(raw, k); if (x == null) nr++; }
      else if (raw != null) nr++;   /* ούτε null ούτε αριθμός: ο πάροχος έστειλε ΚΑΤΙ που δεν διαβάζεται */
      if (x != null) nv++; vals.push(x); }
    if (units[key] !== unit) { if (nv || vid === REQ[m.kind]) unitBad = true; continue; }   /* π.χ. km/h αντί για kn: δεν γράφεται */
    if (!nv) { if (vid === REQ[m.kind]) { if (nr) reqInv = true; else reqNull = true; } continue; }
    const nExp = vals.length; while (vals.length && vals[vals.length - 1] == null) vals.pop();
    rows.push({ point_id: pt.id, var: vid, t0: iso(runMs), step_min: stepH * 60, vals, n_valid: nv, n_exp: nExp });
    if (vid === REQ[m.kind]) has = true;
  }
  return { rows, has, why: has ? null : unitBad ? 'units' : reqInv ? 'invalid' : !reqNull ? 'novar' : rows.length ? 'noreq' : 'empty' };
}

function db(env, F, left) {
  const Hd = { apikey: env.SERVICE_KEY, Authorization: 'Bearer ' + env.SERVICE_KEY, 'Content-Type': 'application/json' };
  return async (path, opt = {}) => {
    const r = await grab(F, env.SUPABASE_URL + '/rest/v1/' + path, { ...opt, headers: { ...Hd, ...(opt.headers || {}) } }, Math.min(T_DB, left ? Math.max(left(), 2000) : T_DB));
    if (!r.ok) throw new Error('db ' + r.status + ' ' + path.split('?')[0]);
    return r.body;
  };
}
const UPS = { Prefer: 'resolution=merge-duplicates,return=minimal' };
async function dbFull(sb, res, stop = DB_STOP_MB) { const mb = await sb('rpc/vf_db_mb', { method: 'POST', body: '{}' }); res.db_mb = mb; const w = typeof mb === 'number' ? DB_WARN_MB.filter(x => mb >= x).pop() : null; if (w) res.warn = 'db ' + w + ' MB'; return !(typeof mb === 'number' && mb < stop); }
async function note(sb, name, now, ok, info) {
  try { await sb('job_state?on_conflict=name', { method: 'POST', headers: UPS, body: JSON.stringify({ name, last_try: iso(now), ...(ok ? { last_ok: iso(now) } : {}), info }) }); return true; } catch (e) { return false; /* fc/obs: η κατάσταση είναι βοηθητική. Πλέγμα: κρατά τη μάσκα → ο καλών το κάνει εμφανές σφάλμα */ }
}
/* προηγούμενη κατάσταση του task (μετρητές που συνεχίζονται από εκτέλεση σε εκτέλεση)· αν δεν διαβάζεται, συνεχίζουμε χωρίς αυτήν */
async function prevInfo(sb, name) { try { const a = await sb('job_state?select=info&name=eq.' + name); return a && a[0] && a[0].info || {}; } catch (e) { return {}; } }
/* ποιος server του Open-Meteo ΚΛΗΘΗΚΕ (όχι αν χρεώθηκε: αυτό φαίνεται μόνο στο dashboard του Open-Meteo). Ποτέ το κλειδί. */
export const omHost = (key, api, srHost) => (api === 's' && srHost ? 'custom' : key ? 'customer' : 'free');
/* ο κώδικας είναι η μία πηγή για σημεία και μοντέλα· σημείο που άλλαξε θέση με το ίδιο id → άρνηση (θα μπέρδευε παλιά με νέα δεδομένα) */
/* grid = true: ΜΟΝΟ οι κόμβοι και τα ψευδο-μοντέλα του πλέγματος (θέλουν το sql …-wave-grid: είδος σημείου «grid», στήλη parent_id). Το «fc»
   στέλνει ακριβώς ό,τι έστελνε (χωρίς parent_id), άρα δουλεύει και σε βάση που δεν έχει πάρει το migration του πλέγματος. */
async function syncRef(sb, grid) {
  /* [P0.2] κάθε task ελέγχει ΜΟΝΟ τα δικά του σημεία: κόμβος πλέγματος με λάθος θέση στη βάση δεν σταματά τα 11 κανονικά μοντέλα, και αντίστροφα */
  const pts = grid ? GRID_POINTS : POINTS, mods = grid ? GRID_MODELS : MODELS, old = await sb('vf_points?select=id,lat,lon&id=' + (grid ? 'gte.' : 'lt.') + GRID_ID0) || [];
  for (const o of old) { const p = pts.find(x => x.id === o.id); if (p && (Math.abs(p.lat - o.lat) > 1e-4 || Math.abs(p.lon - o.lon) > 1e-4)) throw new Error('point moved ' + p.code); }
  await sb('vf_points?on_conflict=id', { method: 'POST', headers: UPS, body: JSON.stringify(pts.map(p => ({ id: p.id, code: p.code, name: p.name, lat: p.lat, lon: p.lon, kind: p.kind, station: p.station || null, wave: p.kind !== 'station' }))) });
  await sb('vf_models?on_conflict=id', { method: 'POST', headers: UPS, body: JSON.stringify(mods.map(x => ({ id: x.id, code: x.code, kind: x.kind, mode: x.mode, horizon_h: x.hz, ...(grid ? { parent_id: x.parent } : {}) }))) });
}

export async function taskFc(env, F, now, grid = false) {
  const t0 = Date.now(), clock = () => now + (Date.now() - t0), left = () => BUDGET_MS - (Date.now() - t0);
  const MODELS = grid ? GRID_MODELS : ALL_MODELS, SN = grid ? 'vf-grid' : 'vf-fc';   /* το πλέγμα: ίδια ροή, άλλα μοντέλα / σημεία / κατάσταση */
  const sb = db(env, F, left), key = env.OM_KEY || '', res = { task: grid ? 'grid' : 'fc', alg: ALG, om: key ? 'customer' : 'free', models: {} };
  let gm = null;   /* μάσκα κάλυψης του πλέγματος (βλ. σχόλιο στο GRID) */
  if (grid) { try { const a = await sb('job_state?select=info&name=eq.' + SN); gm = JSON.parse(JSON.stringify(a && a[0] && a[0].info && a[0].info.mask || {})); } catch (e) { res.error = 'state'; return res; } res.mask = gm; }
  if (await dbFull(sb, res, grid ? GRID_STOP_MB : DB_STOP_MB)) { res.stopped = true; if (grid && typeof res.db_mb === 'number' && res.db_mb < DB_STOP_MB) res.why = 'grid reserve'; for (const m of MODELS) res.models[m.code] = 'db full'; await note(sb, SN, now, false, res); return res; }
  const have = await sb('vf_runs?select=id,model_id,run_utc,status,info&run_utc=gte.' + encodeURIComponent(iso(now - 3 * 86400e3)) + '&order=run_utc.desc&limit=600') || [];
  const meta = async m => { const r = await grab(F, metaUrl(m, key), null, Math.min(T_META, Math.max(left(), 1))); if (!r.ok || !r.body) throw new Error('meta ' + r.status); return r.body; };
  /* τα metadata είναι μικρά στατικά αρχεία: όλα μαζί. Οι προγνώσεις μία-μία (το API κόβει τις ταυτόχρονες κλήσεις). */
  const metas = new Map(await Promise.all(MODELS.filter(m => m.meta).map(m => meta(m).then(j => [m.id, j], e => [m.id, { err: String(e && e.message || e).slice(0, 30) }]))));
  /* η σειρά γυρίζει σε κάθε εκτέλεση, ώστε να μη μένουν πάντα τελευταία τα ίδια μοντέλα */
  const rot = Math.floor(now / (15 * 60e3)) % MODELS.length, order = MODELS.slice(rot).concat(MODELS.slice(0, rot));
  let synced = false, errs = 0, mj0 = null;
  const soft = {};   /* πλέγμα: μοντέλο του οποίου το «partial» οφείλεται ΜΟΝΟ σε κόμβους υπό επιβεβαίωση ως ξηρά (dry?), δηλ. κανονική μάθηση */
  const onlyDry = (miss, err) => !(err || []).length && Array.isArray(miss) && miss.length > 0 && miss.every(x => /^dry\? /.test(String(x)));
  const prev = await prevInfo(sb, SN), noid = { ...(prev.noid || {}) };   /* { 'μοντέλο:ομάδα': { since, n } }: μένει όπως ήταν όσο η ομάδα δεν ξαναζητήθηκε ή απέτυχε για άλλο λόγο (π.χ. 503) */
  for (const m of order) {
    if (left() < MIN_LEFT) { res.models[m.code] = 'later'; errs++; continue; }   /* ό,τι δεν πρόλαβε δεν είναι καθαρή επιτυχία */
    try {
      let runMs, avMs = null, endMs = null, stepH = 1, api, ident;
      if (m.mode === 'product') { runMs = Math.floor(now / (PROD_H * H)) * PROD_H * H; api = 'f'; ident = 'product'; }
      else {
        const mj = mj0 = metas.get(m.id); if (!mj || mj.err) { res.models[m.code] = mj && mj.err || 'meta'; errs++; continue; }
        runMs = mj.last_run_initialisation_time * 1000; avMs = (mj.last_run_availability_time || 0) * 1000;
        if (!Number.isFinite(runMs) || runMs <= 0 || runMs % H || !avMs || avMs < runMs) { res.models[m.code] = 'meta bad'; errs++; continue; }
        if (now - runMs > 47 * H) { res.models[m.code] = 'old run'; errs++; continue; }   /* ο πάροχος έχει μείνει πίσω: δεν είναι καθαρή επιτυχία */
        if (mj.data_end_time * 1000 > runMs) endMs = mj.data_end_time * 1000;
        stepH = Math.max(1, Math.round((mj.temporal_resolution_seconds || 3600) / 3600));
      }
      const old = have.find(r => r.model_id === m.id && Date.parse(r.run_utc) === runMs), tries = old && old.info && +old.info.tries || 0;
      if (old && old.status === 'ok') { res.models[m.code] = 'have'; continue; }
      if (tries >= MAX_TRIES) { res.models[m.code] = 'gave up ' + old.status; errs++; if (grid && old.status === 'partial' && onlyDry(old.info.miss, old.info.err)) soft[m.code] = 1; continue; }   /* εξαντλήθηκαν οι προσπάθειες: δεν είναι «έχω» */
      if (m.mode !== 'product') {
        if (now < avMs + WAIT_MS) { res.models[m.code] = 'wait'; continue; }
        api = m.mode === 'run' && tries < SR_TRIES ? 's' : 'f'; ident = api === 's' ? 'exact' : 'estimated';
        /* το Forecast/Marine API ενώνει runs: χωρίς έγκυρο τέλος του run δεν ξέρουμε πού σταματούν οι τιμές του → δεν γράφεται, ξαναδοκιμάζει */
        if (api === 'f' && !endMs) { res.models[m.code] = 'meta noend'; errs++; continue; }
      }
      if (!synced) { await syncRef(sb, grid); synced = true; }
      /* [γ3/γ4] η βάση είναι η αλήθεια για το «έχει δώσει ποτέ τιμή»: πριν από ΚΑΘΕ λήψη νέου run (όχι στα «έχω» / «περίμενε») οι κόμβοι με
         αποθηκευμένη τιμή ξαναδιαβάζονται (vf_grid_wet) και μπαίνουν στη μάσκα. Έτσι χαμένη εγγραφή της κατάστασης, παράλληλη εκτέλεση ή σβησμένη
         κατάσταση δεν μπορούν να κάνουν «χωρίς κάλυψη» κόμβο που έχει τιμή στη βάση. Αν δεν διαβάζεται → σφάλμα στο μοντέλο, τίποτα δεν γράφεται. */
      if (grid) { const cur = gm[m.code] || (gm[m.code] = { w: {}, d: {}, r: null }), ids = await sb('rpc/vf_grid_wet', { method: 'POST', body: JSON.stringify({ p_model: m.id }) });
        if (!Array.isArray(ids)) throw new Error('wet'); let add = 0;
        for (const id of ids) { if (!cur.w[id]) add++; cur.w[id] = 1; delete cur.d[id]; }
        if (add) (res.recovered || (res.recovered = {}))[m.code] = add; }
      let mk = null;   /* προσωρινό αντίγραφο της μάσκας του μοντέλου: γίνεται οριστικό ΜΟΝΟ μετά τον 2ο έλεγχο metadata και την επιτυχημένη αποθήκευση */
      const rows = [], nocover = [], miss = [], err = [], known = NOCOVER[m.code] || [], gv = [], ge = [];
      for (const g of groups(m)) {
        if (left() < MIN_LEFT) { err.push('time'); break; }
        const gt = g.tag || g.sel;   /* όνομα ομάδας στα μηνύματα (στο πλέγμα: g0, g1, …) */
        let r; try { r = await grab(F, fcUrl(m, g, api, key, now, runMs, env.SR_HOST), null, Math.min(T_FC, left())); } catch (e) { err.push(gt + ' net'); continue; }
        if (!r.ok || !r.body) { err.push(gt + ' ' + r.status); continue; }
        const arr = Array.isArray(r.body) ? r.body : [r.body], at = iso(clock());
        if (arr.length !== g.pts.length) { err.push(gt + ' count'); continue; }
        /* πολλά σημεία: το API αριθμεί κάθε απάντηση (location_id· στην πρώτη μπορεί να λείπει). Χωρίς πλήρη, σωστή αρίθμηση δεν ξέρουμε ποια
           απάντηση είναι ποιου σημείου (δύο γειτονικά σημεία δεν ξεχωρίζουν από το κελί) → η ομάδα απορρίπτεται και ξαναζητείται. */
        if (arr.length > 1 && arr.some((x, i) => !x || (i ? x.location_id !== i : x.location_id != null && x.location_id !== 0))) { const o = arr.some(x => x && x.location_id != null), k = m.code + ':' + gt;
          /* «noid» (ο πάροχος δεν αριθμεί τις απαντήσεις): μετριέται ανά μοντέλο ΚΑΙ ομάδα σημείων, από εκτέλεση σε εκτέλεση */
          if (!o) noid[k] = { since: noid[k] && noid[k].since || iso(now), n: (noid[k] && +noid[k].n || 0) + 1 };
          err.push(gt + (o ? ' order' : ' noid')); continue; }
        if (arr.length > 1) delete noid[m.code + ':' + gt];   /* σβήνει ΜΟΝΟ όταν η ίδια ομάδα του ίδιου μοντέλου δώσει σωστή αρίθμηση */
        g.pts.forEach((p, i) => {
          const q = rowsFor(m, p, arr[i], runMs, stepH, endMs); if (q.bad) { if (grid && q.bad === 'far') ge.push(p.id); else miss.push(p.id + ':' + q.bad); return; }
          if (!q.has) { if (grid && q.why === 'empty') ge.push(p.id); else if (q.why === 'empty' && known.includes(p.id)) nocover.push(p.id); else miss.push(p.id + ':' + q.why); }
          else if (grid) gv.push(p.id);
          const cl = +arr[i].latitude.toFixed(4), co = +arr[i].longitude.toFixed(4);
          for (const x of q.rows) rows.push({ ...x, cell_lat: cl, cell_lon: co, cell_sel: g.sel, api, retrieved_utc: at });
        });
      }
      if (grid) {   /* μάσκα κάλυψης: βλ. σχόλιο στο GRID */
        mk = JSON.parse(JSON.stringify(gm[m.code]));
        const exp = expected(m), healthy = gv.length >= GRID_MIN * exp, lost = [], maybe = [];
        for (const id of gv) { mk.w[id] = 1; delete mk.d[id]; }   /* μία πραγματική τιμή αρκεί ως ένδειξη κάλυψης, ακόμη και από μη υγιή προσπάθεια (εφόσον το run αποθηκευτεί)· η ΑΠΟΥΣΙΑ τιμής θέλει την αυστηρή επιβεβαίωση */
        if (healthy && !err.length && mk.r !== iso(runMs)) { for (const id of ge) if (!mk.w[id]) mk.d[id] = (+mk.d[id] || 0) + 1; mk.r = iso(runMs); }   /* μία φορά ανά run */
        for (const id of ge) { if (mk.w[id]) lost.push(id); else if (healthy && +mk.d[id] >= GRID_DRY_RUNS) nocover.push(id); else maybe.push(id); }
        if (!healthy) miss.unshift('few ' + gv.length + '/' + exp);   /* [P1.2] με τιμή / αναμενόμενοι, ό,τι κι αν έφταιξε */
        if (lost.length) miss.push('lost ' + lost.length + ': ' + lost.slice(0, 8).join(','));
        if (maybe.length) miss.push('dry? ' + maybe.length);
      }
      if (api === 'f' && m.mode !== 'product') {   /* το run δεν πρέπει να άλλαξε όσο κατεβάζαμε */
        const again = await meta(m).catch(() => null);
        if (!again || again.last_run_initialisation_time !== mj0.last_run_initialisation_time || again.last_run_availability_time !== mj0.last_run_availability_time || again.data_end_time !== mj0.data_end_time) { res.models[m.code] = 'changed'; errs++; continue; }
      }
      const head = { model_id: m.id, run_utc: iso(runMs), available_utc: avMs ? iso(avMs) : null, attempt_utc: iso(clock()), product: m.mode === 'product', collector: ALG,
        data_end_utc: endMs ? iso(endMs) : null, expected: expected(m), req_var: REQ[m.kind], nocover,
        info: { tries: tries + 1, step_h: stepH, last_api: api, host: omHost(key, api, env.SR_HOST), ...(err.length ? { err: err.slice(0, 6) } : {}), ...(miss.length ? { miss: miss.slice(0, 30) } : {}) }, rows };
      const out = await sb('rpc/vf_store_run', { method: 'POST', body: JSON.stringify({ p: head }) });
      if (!out || !out.status) throw new Error('store');
      if (out.status !== 'ok') errs++;
      if (grid && out.status === 'partial' && onlyDry(miss, err)) soft[m.code] = 1;
      if (mk) gm[m.code] = mk;
      res.models[m.code] = out.status + ' ' + out.n + '/' + head.expected + (out.nocover ? ' nocover ' + out.nocover : '') + ' ' + (out.ident || 'none');
    } catch (e) { errs++; res.models[m.code] = 'error ' + String(e && e.message || e).slice(0, 60); }
  }
  if (grid) res.learn = Object.fromEntries(MODELS.map(m => { const mk = gm[m.code] || { w: {}, d: {} }; return [m.code, { wet: Object.keys(mk.w).length, dry: Object.values(mk.d).filter(n => +n >= GRID_DRY_RUNS).length, open: Object.values(mk.d).filter(n => +n < GRID_DRY_RUNS).length }]; }));
  if (Object.keys(noid).length) { res.noid = noid; const old = Object.keys(noid).filter(c => +noid[c].n >= 3 && now - Date.parse(noid[c].since) >= NOID_WARN_MS);   /* όχι για ένα μεμονωμένο «noid» */
    if (old.length) { res.alert = 'noid ' + old.slice(0, 6).join(','); errs++; } }
  /* m-wave-alert: failN = συνεχόμενες εκτελέσεις όπου κανένα μοντέλο δεν πήγε καλά (η υγεία το δείχνει ως «failing» στις FAIL_RUNS).
     καλό = ok / have / wait, και partial (στο πλέγμα μόνο όταν οφείλεται αποκλειστικά σε «dry?»· partial με lost / few / σφάλμα δικτύου είναι κακό).
     ουδέτερο = «gave up partial» (έχουμε τα δεδομένα, απλώς σταμάτησαν οι επαναλήψεις· στο πλέγμα μόνο για «dry?»): ούτε αυξάνει ούτε μηδενίζει.
     κακό = οτιδήποτε άλλο (error, meta, old run, changed, later, gave up failed, db full). */
  const kind = (c, x) => (/^(ok|have|wait)\b/.test(x) ? 'g' : /^partial\b/.test(x) ? (grid && !soft[c] ? 'b' : 'g') : /^gave up partial\b/.test(x) ? (grid && !soft[c] ? 'b' : 'n') : 'b');
  const ks = Object.entries(res.models).map(([c, x]) => kind(c, String(x)));
  res.failN = ks.includes('g') ? 0 : ks.includes('b') ? (+prev.failN || 0) + 1 : (+prev.failN || 0);
  if (grid) res.since = prev.since || iso(now);
  res.ms = Date.now() - t0; const saved = await note(sb, SN, now, errs === 0, res);
  if (grid && !saved) res.error = 'state write';   /* η μάσκα δεν γράφτηκε: εμφανές σφάλμα (HTTP 500)· οι κόμβοι με τιμή ξαναδιαβάζονται από τη βάση στην επόμενη λήψη */
  return res;
}

/* ---- μετρήσεις σταθμών ---- */
const tag = (s, t) => { const m = s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)); return m ? m[1].trim() : null; };
/* "2026-10-27 23:10 (Local Time)" (ώρα Κύπρου) → ms UTC. Στην αλλαγή σε χειμερινή ώρα η ίδια τοπική ώρα υπάρχει ΔΥΟ φορές:
   διαλέγεται η πιο πρόσφατη που δεν είναι στο μέλλον ως προς την ώρα λήψης (now), ΧΩΡΙΣ ανοχή (η ανοχή των 10′ ισχύει μόνο στον γενικό
   έλεγχο φρεσκάδας). Ώρα που δεν υπάρχει (αλλαγή σε θερινή) → null. */
const NIC = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Nicosia', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
export function cyLocalMs(s, now) {
  const m = s && s.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number), want = Date.UTC(y, mo - 1, d, h, mi), c = [];
  for (const off of [3, 2]) { const t = want - off * H, p = NIC.formatToParts(new Date(t)).reduce((a, x) => (a[x.type] = x.value, a), {});
    if (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) === want) c.push(t); }   /* c: αύξουσα σειρά */
  if (!c.length) return null;
  if (c.length === 1 || !Number.isFinite(now)) return c[c.length - 1];
  const ok = c.filter(t => t <= now); return ok.length ? ok[ok.length - 1] : c[0];
}
const hpa = v => (typeof v === 'number' && v >= 940 && v <= 1070 ? scale(v, 10) : null);
/* "2026-12-20 12:54:10" ή ISO, πάντα UTC → ms· ό,τι δεν διαβάζεται → NaN */
const utcMs = v => { const s = typeof v === 'string' ? v.trim() : ''; return s ? Date.parse(s.replace(' ', 'T') + (/Z$|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z')) : NaN; };
/* METAR: ώρα παρατήρησης (obsTime) χωριστά από την ώρα αναφοράς και από την ώρα που το παρέλαβε ο πάροχος (receiptTime → receipt_utc: πότε
   ήταν πραγματικά διαθέσιμο· ορίζει και τη σειρά των διορθώσεων, άρα ώρα ΜΕΤΑ τη λήψη μας, έστω και λίγο, = άκυρη → null, και μετριέται)· VRB = μεταβλητή διεύθυνση (όχι 0°)· χωρίς ριπή στο δελτίο = null
   (ΔΕΝ είναι «μηδενική ριπή»)· πίεση: slp αν υπάρχει, αλλιώς QNH (altim), με τον τύπο της· κρατιέται και το ακατέργαστο δελτίο. */
export function metarRows(raw, now) {
  const rows = [], st = []; let rcFuture = 0;
  for (const m of Array.isArray(raw) ? raw : []) {
    const id = String(m && m.icaoId || ''); if (!METAR_IDS.includes(id)) continue;
    const rs = m.reportTime ? String(m.reportTime) : '', rep = utcMs(rs), rc = utcMs(m.receiptTime);
    const t = typeof m.obsTime === 'number' ? m.obsTime * 1000 : rep; if (!Number.isFinite(t)) continue;
    const ws = scale(m.wspd, 10); if (ws == null) continue;
    if (ws < 0) continue;
    const vrb = String(m.wdir).toUpperCase() === 'VRB', slp = hpa(m.slp), qnh = hpa(m.altim), rawOb = typeof m.rawOb === 'string' ? m.rawOb.slice(0, 400) : null;
    rows.push({ station: id, t: iso(t), src: 'METAR', sensor: '', is_cor: /\sCOR\s/.test(' ' + (rawOb || '') + ' '), rtype: /^SPECI\b/.test(rawOb || '') || m.metarType === 'SPECI' ? 'SPECI' : 'METAR', ws, wd: vrb ? null : scale(m.wdir, 1), wd_vrb: vrb,
      wg: scale(m.wgst, 10), pres: slp != null ? slp : qnh, pres_type: slp != null ? 'slp' : qnh != null ? 'qnh' : null, report_utc: Number.isFinite(rep) ? iso(rep) : null,
      receipt_utc: Number.isFinite(rc) && rc <= now ? iso(rc) : null, raw: rawOb, retrieved_utc: iso(now) }); if (rc > now) rcFuture++;
    if (Number.isFinite(m.lat) && Number.isFinite(m.lon)) st.push({ code: id, src: 'METAR', name: m.name || id, lat: m.lat, lon: m.lon, elev: Number.isFinite(m.elev) ? m.elev : null });
  }
  return { rows, st, rcFuture };
}
/* Τμήμα Μετεωρολογίας: άνεμος 10 m (όχι 2 m) ΑΝΑ ΑΙΣΘΗΤΗΡΑ: «Wind Speed (10m) at Runway 22» → sensor «RUNWAY 22», ώστε ταχύτητα και
   διεύθυνση να ζευγαρώνουν από τον ίδιο αισθητήρα, όποια κι αν είναι η σειρά στο XML. Χωρίς όνομα αισθητήρα → sensor ''.
   Πίεση με τον τύπο της (προτίμηση σε μέση στάθμη θάλασσας). Δεν δίνει ριπές → null. Αρνητικές τιμές (π.χ. −999) = δεν υπάρχει μέτρηση. */
export function domRows(xml, now) {
  const rows = [], st = [], coords = {}, sec = String(xml || '').match(/<stations>([\s\S]*?)<\/stations>/);
  for (const m of (sec ? sec[1] : '').matchAll(/<station>([\s\S]*?)<\/station>/g)) {
    const c = tag(m[1], 'station_code'), la = parseFloat(tag(m[1], 'station_latitude') || ''), lo = parseFloat(tag(m[1], 'station_longitude') || '');
    if (c && Number.isFinite(la) && Number.isFinite(lo)) coords[c] = { lat: la, lon: lo };
  }
  for (const m of String(xml || '').matchAll(/<observations>([\s\S]*?)<\/observations>/g)) {
    const code = tag(m[1], 'station_code'); if (!code || !coords[code]) continue;
    const t = cyLocalMs(tag(m[1], 'date_time'), now); if (t == null) continue;
    const sens = new Map(), S = k => { if (!sens.has(k)) sens.set(k, { ws: null, wd: null, wg: null }); return sens.get(k); }; let pres = null, pt = null;
    for (const o of m[1].matchAll(/<observation>([\s\S]*?)<\/observation>/g)) {
      const n = (tag(o[1], 'observation_name') || '').toLowerCase().trim(), v = parseFloat(tag(o[1], 'observation_value') || ''), u = (tag(o[1], 'observation_unit') || '').toLowerCase();
      if (!Number.isFinite(v)) continue;
      const w = n.match(/^wind (speed|direction|gust)[^(]*\(10m\)(?:\s+at\s+(.+))?$/);
      if (w) { const x = S((w[2] || '').toUpperCase().replace(/\s+/g, ' ').trim().slice(0, 24)), kn = u.startsWith('m/s') ? v * 1.94384 : u.startsWith('km') ? v / 1.852 : u.startsWith('kn') || u.startsWith('kt') ? v : NaN;
        if (w[1] === 'direction') x.wd = v >= 0 && v <= 360 ? scale(v, 1) : null; else if (Number.isFinite(kn) && kn >= 0 && kn < 200) x[w[1] === 'gust' ? 'wg' : 'ws'] = scale(kn, 10);
      } else if (n.includes('pressure') && !n.includes('tendency') && !n.includes('change') && (u.startsWith('hpa') || u.startsWith('mb'))) {
        const ty = /sea|msl|mean/.test(n) ? 'msl' : /qnh/.test(n) ? 'qnh' : 'station', rank = { msl: 3, qnh: 2, station: 1 }, p = hpa(v);
        if (p != null && (pt == null || rank[ty] > rank[pt])) { pres = p; pt = ty; }
      }
    }
    let any = false;
    for (const [sensor, x] of [...sens].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { if (x.ws == null) continue; any = true;
      rows.push({ station: code, t: iso(t), src: 'DoM', sensor, is_cor: false, rtype: 'DoM', ws: x.ws, wd: x.wd, wd_vrb: false, wg: x.wg, pres, pres_type: pt, report_utc: null, receipt_utc: null, raw: null, retrieved_utc: iso(now) }); }
    if (any) st.push({ code, src: 'DoM', name: code, lat: coords[code].lat, lon: coords[code].lon, elev: null });
  }
  return { rows, st };
}

export async function taskObs(env, F, now) {
  const t0 = Date.now(), left = () => BUDGET_MS - (Date.now() - t0), sb = db(env, F, left), res = { task: 'obs', alg: ALG, src: {} };
  if (await dbFull(sb, res)) { res.stopped = true; await note(sb, 'vf-obs', now, false, res); return res; }
  const fresh = r => { const t = Date.parse(r.t); return t <= now + FUTURE_OBS_MS && t >= now - 6 * H; }, tm = () => Math.max(1, Math.min(T_OBS, left() - MIN_LEFT));
  const jobs = {
    METAR: async () => { const r = await grab(F, env.METAR_URL || `https://aviationweather.gov/api/data/metar?ids=${METAR_IDS.join(',')}&format=json`, { headers: UA }, tm()); if (!r.ok || !Array.isArray(r.body)) throw new Error('http ' + r.status); return metarRows(r.body, now); },
    DoM: async () => { let last = 'net'; for (const u of env.DOM_URL ? [env.DOM_URL] : DOM_URLS) { try { const r = await grab(F, u, { headers: UA }, tm(), 'text'); if (r.ok && /<observations>/.test(r.body || '')) return domRows(r.body, now); last = 'http ' + r.status; } catch (e) { last = 'net'; } } throw new Error(last); },
  };
  const names = Object.keys(jobs), got = await Promise.all(names.map(n => jobs[n]().then(v => ({ v }), e => ({ e: String(e && e.message || e).slice(0, 30) }))));
  let rows = [], st = [], okN = 0; res.stations = {}; res.lag = {};
  const quiet = { ...((await prevInfo(sb, 'vf-obs')).quiet || {}) }, live = [];
  got.forEach((g, i) => { if (g.e) { res.src[names[i]] = 'error ' + g.e; return; } const r = g.v.rows.filter(fresh); res.src[names[i]] = r.length; res.stations[names[i]] = new Set(r.map(x => x.station)).size;
    if (r.length) { okN++; live.push(names[i]); }   /* απάντηση χωρίς καμία πρόσφατη μέτρηση ΔΕΝ είναι επιτυχία της πηγής */
    /* lag: πόσοι σταθμοί της πηγής έχουν ως πιο πρόσφατη μέτρηση κάτι παλιό (ο σταθμός «απαντά», αλλά με την ίδια παλιά μέτρηση) */
    const newest = new Map(); for (const x of r) { const t = Date.parse(x.t); if (!(newest.get(x.station) >= t)) newest.set(x.station, t); }
    res.lag[names[i]] = [...newest.values()].filter(t => now - t > LAG_MS[names[i]]).length;
    rows = rows.concat(r); st = st.concat(g.v.st); if (g.v.rcFuture) res.rc_future = g.v.rcFuture; });
  res.n = rows.length; res.failed = okN === 0;
  if (rows.length) {
    /* μία γραμμή ανά σταθμό/ώρα/πηγή/αισθητήρα· η πρώτη παραλαβή μένει· μόνο διορθωμένο δελτίο (COR) αντικαθιστά, ποτέ το αντίστροφο (στη βάση).
       Θέση σταθμού: στην ΙΔΙΑ συναλλαγή και ΠΡΙΝ από τις μετρήσεις, η βάση βρίσκει την έκδοση θέσης (loc) κάθε σταθμού· θέση που δεν ταιριάζει
       με καμία γνωστή γίνεται νέα έκδοση (η παλιά δεν αλλάζει) και κάθε μέτρηση γράφει μόνιμα το loc της. moved = σταθμοί εκτός αρχικής θέσης. */
    const has = new Set(rows.map(r => r.station + '|' + r.src)), seen = new Map();
    for (const x of st) { const k = x.code + '|' + x.src; if (has.has(k) && !seen.has(k)) seen.set(k, x); }
    const out = await sb('rpc/vf_store_obs', { method: 'POST', body: JSON.stringify({ p: { rows, stations: [...seen.values()], at: iso(now) } }) }); res.stored = out && out.inserted; res.corrected = out && out.corrected;
    if (out && Array.isArray(out.moved) && out.moved.length) res.moved = out.moved.slice(0, 10);
    /* διορθώσεις που είδαμε αλλά δεν έγιναν ενεργές (held: πληροφορία)· capped = μέτρηση που εξάντλησε το όριο διορθώσεων, overflow = διόρθωση που δεν χώρεσε ούτε στο ιστορικό (και τα δύο: όχι καθαρή εκτέλεση) */
    if (out && +out.held > 0) res.cor_held = +out.held; if (out && +out.capped > 0) res.cor_capped = +out.capped; if (out && +out.hist_overflow > 0) res.cor_overflow = +out.hist_overflow;
    /* πηγή που έδωσε μετρήσεις αλλά καμία ΝΕΑ: μετρητής συνεχόμενων εκτελέσεων. Πηγή με σφάλμα κρατά τον μετρητή της (το σφάλμα φαίνεται αλλού).
       Χρειάζεται το by_src της βάσης (sql …-p2)· χωρίς αυτό δεν μετριέται τίποτα. */
    if (out && out.by_src && typeof out.by_src === 'object') for (const n of live) quiet[n] = +out.by_src[n] > 0 ? 0 : (+quiet[n] || 0) + 1;
  }
  res.quiet = quiet; const stuck = names.filter(n => +quiet[n] >= QUIET_MAX[n]); if (stuck.length) res.stuck = stuck;
  await note(sb, 'vf-obs', now, okN === names.length && !res.moved && !stuck.length && !res.cor_capped && !res.cor_overflow, res);
  return res;
}

/* ---- υγεία της συλλογής (m-wave-alert): τη διαβάζει ο φύλακας alkyon-guard κάθε 5′ και γράφει στον διαχειριστή ----
   Δημόσια απάντηση, όπως το watch?health=1. Περιέχει ΜΟΝΟ ηλικίες εκτελέσεων και προκαθορισμένους κωδικούς προβλημάτων: ποτέ κείμενο
   σφάλματος, δεδομένα ή κλειδιά (οι λεπτομέρειες μένουν στο ιδιωτικό job_state). Από τη βάση διαβάζονται μόνο τα πεδία που χρειάζονται
   (όχι η μάσκα του πλέγματος) και η απάντηση κρατιέται HEALTH_TTL_MS στη μνήμη, ώστε πολλά αιτήματα να μη φορτώνουν τη βάση.
   tryMin: τόσα λεπτά χωρίς ΚΑΜΙΑ εκτέλεση = το cron ή η function σταμάτησε (fc/grid ανά 15′, obs ανά 10′) → stale.
   okMin: τόσα λεπτά χωρίς ΚΑΘΑΡΗ εκτέλεση (ο πάροχος μπορεί να αργεί ώρες χωρίς να φταίμε) → no_ok.
   Το πλέγμα όσο μαθαίνει την ξηρά δεν έχει καμία καθαρή εκτέλεση: εξαιρείται από το never_ok μόνο για GRID_LEARN_H ώρες από την πρώτη του εκτέλεση.
   failing: FAIL_RUNS συνεχόμενες εκτελέσεις όπου ΚΑΝΕΝΑ μοντέλο δεν ήταν ok / partial / have / wait (τρέχει, αλλά δεν παίρνει τίποτα). */
export const HEALTH = { fc: { name: 'vf-fc', tryMin: 40, okMin: 360 }, obs: { name: 'vf-obs', tryMin: 30, okMin: 120 }, grid: { name: 'vf-grid', tryMin: 40, okMin: 720 } };
export const GRID_LEARN_H = 96, FAIL_RUNS = 3, HEALTH_TTL_MS = 60e3;
const HEALTH_FLAGS = ['alert', 'error', 'stopped', 'stuck', 'moved', 'failed', 'cor_capped', 'cor_overflow'];
let HEALTH_MEM = null;
export const _healthReset = () => { HEALTH_MEM = null; };   /* για tests */
export async function health(env, F, now) {
  if (HEALTH_MEM && now - HEALTH_MEM.at >= 0 && now - HEALTH_MEM.at < HEALTH_TTL_MS) return { ...HEALTH_MEM.body, cached: true };
  const sb = db(env, F), cols = 'name,last_try,last_ok,' + HEALTH_FLAGS.concat('failN', 'since').map(f => f + ':info->' + f).join(',');
  const rows = await sb('job_state?select=' + cols + '&name=in.(' + Object.values(HEALTH).map(h => h.name).join(',') + ')') || [];
  const age = t => { const x = Date.parse(t); return Number.isFinite(x) ? Math.max(0, Math.round((now - x) / 60e3)) : null; }, jobs = {};
  for (const [k, h] of Object.entries(HEALTH)) {
    const r = rows.find(x => x.name === h.name), fl = [];
    if (!r) { jobs[k] = { try_min: null, ok_min: null, flags: ['no_state'] }; continue; }
    const ta = age(r.last_try), oa = r.last_ok ? age(r.last_ok) : null, sa = age(r.since), learning = k === 'grid' && (sa == null || sa <= GRID_LEARN_H * 60);
    if (ta == null || ta > h.tryMin) fl.push('stale');
    else if (oa != null ? oa > h.okMin : !learning) fl.push(oa == null ? 'never_ok' : 'no_ok');
    if (+r.failN >= FAIL_RUNS) fl.push('failing');
    for (const f of HEALTH_FLAGS) { const v = r[f]; if (v && !(Array.isArray(v) && !v.length)) fl.push(f); }
    jobs[k] = { try_min: ta, ok_min: oa, flags: fl };
  }
  const body = { ok: true, vf: 1, alg: ALG, at: iso(now), off: env.VF_OFF === '1', jobs };   /* off = σκόπιμο σταμάτημα: ο φύλακας δεν το μετρά ούτε ως βλάβη ούτε ως αποκατάσταση */
  HEALTH_MEM = { at: now, body }; return body;
}

export async function handle(req, env, F = fetch, now = Date.now()) {
  const u = new URL(req.url);
  if (req.method === 'GET' && u.searchParams.has('build')) return J({ ok: true, build: globalThis.__ALKYON_EDGE_BUILD || null });
  if (req.method === 'GET' && u.searchParams.has('health')) { try { return J(await health(env, F, now)); } catch (e) { return J({ ok: false, vf: 0, error: 'state' }, 503); } }
  if (req.method !== 'POST') return J({ error: 'method' }, 405);
  if (!env.CRON_SECRET || req.headers.get('x-cron-secret') !== env.CRON_SECRET) return J({ error: 'forbidden' }, 403);
  if (env.VF_OFF === '1') return J({ ok: true, off: true });
  const task = u.searchParams.get('task');
  try {
    if (task === 'fc') return J({ ok: true, ...(await taskFc(env, F, now)) });
    if (task === 'grid') { const r = await taskFc(env, F, now, true); return J({ ok: !r.error, ...r }, r.error ? 500 : 200); }
    if (task === 'obs') { const r = await taskObs(env, F, now); return J({ ok: !r.failed, ...r }, r.failed ? 502 : 200); }   /* όλες οι πηγές κάτω = αποτυχία, όχι 200 */
    return J({ error: 'task' }, 400);
  } catch (e) { return J({ ok: false, error: String(e && e.message || e).slice(0, 80) }, 500); }
}

if (typeof Deno !== 'undefined' && Deno.serve) {
  const g = k => Deno.env.get(k) || '';
  Deno.serve(req => handle(req, { SUPABASE_URL: g('SUPABASE_URL'), SERVICE_KEY: g('SERVICE_KEY') || g('SUPABASE_SERVICE_ROLE_KEY'), CRON_SECRET: g('CRON_SECRET'), OM_KEY: g('OM_KEY'), VF_OFF: g('VF_OFF'), SR_HOST: g('SR_HOST'), METAR_URL: g('METAR_URL'), DOM_URL: g('DOM_URL') }));
}
