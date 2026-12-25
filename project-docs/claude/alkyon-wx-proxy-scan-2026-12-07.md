# Alkyon · wx-proxy: έλεγχος πριν τον κώδικα · 7/12/2026 ~17:00 Κύπρου
Εντολή Dinos 16:31: διάβασε brief + email + Μέρος Κ/handoff · έλεγξε Worker/WX_BASE/health · πλήρης σάρωση απευθείας κλήσεων Open-Meteo · πες τι δεν ισχύει στο brief → **ΣΤΟΠ, περιμένει «ναι»**. Κανένας κώδικας γράφτηκε.
Βάση κώδικα: `scroll-fix` (= main `90f7c63` 1.14.187 + 188–189, ίδιος κώδικας καιρού).

## 1. Κατάσταση Worker / πύλης
- **Worker «alkyon-wx» ανεβασμένος** (τελευταίο deploy 7/12 14:33, run 47821300115). `GET /wx/om/api/v1/forecast?...` → 200, `x-alkyon-wx: up` ✓.
- **`WX_BASE` ενεργό** στο main: `https://alkyonfishing.com/wx` (`v4/wxsrc.js`, από 1.14.167). Στα tests (webdriver) κλειστό εκτός `alkyon-wx-test=1`.
- **`/wx/health`** → `{"ok":true,"req":0,"mem":0,"up":0,"stale":0,"bad":0}`: μετρά μόνο τη μνήμη του τρέχοντος isolate· **δεν δίνει κλήσεις ανά μήνα**.
- Πύλη: `v4/wxsrc.js` φορτώνεται πρώτη στο `v4/index.html` (πριν από `forecast.js` κ.λπ.)· τυλίγει `window.fetch` για `api / archive-api / marine-api` → Worker, **εφεδρεία απευθείας**· **geocoding → πάντα απευθείας** (`wxUrl` επιστρέφει null).
- Worker: όριο 120 αιτήματα/λεπτό/IP (υπάρχει ήδη) · λίστα επιτρεπτών 3 hosts/3 endpoints + PARAMS · `OM_KEY` → `customer-*` έτοιμο · **geocoding ΔΕΝ υποστηρίζεται** (`/wx/om/geocoding-api/...` → 400).

## 2. Σάρωση «αρχείο → πώς καλεί σήμερα»
**Εφαρμογή (web + Android/iOS WebView) — μέσω πύλης `wxsrc.js` → Worker, με εφεδρεία απευθείας:**
`forecast.js` (forecast, marine) · `hist.js` (forecast, archive, marine) · `bitewx.js` (forecast, archive) · `seastate.js` (forecast, marine) · `exposure.js` (marine) · `windlocal.js` (forecast, marine) · `windmap.js` (forecast) · `v4/bestspot.js` · `v4/bitewin.js` (+archive) · `v4/forecast-view.js` · `v4/lure-sug.js` · `v4/map-view.js` · `v4/pdyn.js` (+archive) · `v4/seacal.js` · `v4/species-spots.js` · `v4/syscheck.js` · `v4/tide.js` · `v4/trip-extra.js` · `v4/wxfx.js` · `v4/years.js` (+archive).
**Εφαρμογή — ΑΠΕΥΘΕΙΑΣ (εκτός Worker):**
- `v4/forecast-view.js` ~1060: **geocoding** `geocoding-api…/v1/search` (αναζήτηση τόπου) — περνά από την πύλη αλλά πάει απευθείας (ο Worker δεν το δέχεται).
- **`sw.js` (ρίζα, web push)**: `planPrefetch` → `PF.getForecast(…, ff)` με το `fetch` του service worker → forecast + marine **απευθείας** (η πύλη δεν υπάρχει μέσα σε service worker). Μόνο web.
- Εφεδρεία `wxsrc.js` όταν ο Worker αποτύχει → απευθείας.
- `v4/sw.js`: μόνο cache/offline για `open-meteo.com` (δεν κάνει δικές του κλήσεις).
**Native:** Android (`android/`, Wear OS `Core.kt`) και iOS (`ios/`, Apple Watch `Shared.swift`): **καμία** κλήση Open-Meteo· τα ρολόγια καλούν μόνο τη function `watch`.
**Garmin** (PC `Desktop\Alkyon\Garmin\alkyon-garmin-1.12.26` — η νεότερη πηγή στον φάκελο· η πηγή της 1.12.30 δεν βρέθηκε εκεί): μόνο `…/functions/v1/watch`, **καμία** κλήση Open-Meteo.
**Website:** καμία (το `site/` έχει μόνο εικόνες).
**Server — ΑΠΕΥΘΕΙΑΣ:**
| Αρχείο | Πού τρέχει | Κλήσεις |
|---|---|---|
| `quick-processor-index.ts` | Supabase function | forecast ×5, archive ×1, marine ×4 |
| `watch-edge-index.ts` (παράγεται από `forecast.js` + `watch-index.ts` με `build_edge.py`) | Supabase function `watch` | forecast ×2, marine ×2 (+ retry `OM_TRY_MS`) |
| `water-clarity-index.ts` | Supabase function | forecast, marine |
| `wind-grid-index.ts` | Supabase function | forecast |
| **`safety-job.mjs`** | **GitHub Actions `safety.yml`, κάθε 5′** (όχι Supabase function) | forecast ×3, archive, marine ×2 |
| **`wind_build.py`** | **GitHub Actions `wind-sync.yml`, κάθε 3 ώρες** | forecast |

## 3. Τι δεν ισχύει πια στο brief / καλύτερος τρόπος
1. **Worker/WX_BASE:** ήδη ανεβασμένος και ενεργός (όχι «να ελεγχθεί»).
2. **Geocoding:** ο Worker **δεν** το περνά σήμερα (400)· πρέπει να προστεθεί (`geocoding-api /v1/search`, χωρίς cache θέσης).
3. **`safety-job` δεν είναι Supabase function:** τρέχει στο GitHub Actions κάθε 5′· και **λείπει από το brief το `wind_build.py`** (κάθε 3 ώρες).
4. **Λείπει από το brief το web push (`sw.js` ρίζας)** → πρέπει κι αυτό μέσω Worker (μικρή αλλαγή στο `ff`).
5. **Ρολόγια/native/website:** τίποτα να αλλάξει → δεν χρειάζονται branches ρολογιών.
6. **Όριο ανά IP:** υπάρχει ήδη 120/λεπτό. Στα κινητά δίκτυα πολλοί χρήστες μοιράζονται IP (CGNAT) → πρόταση να ανέβει (π.χ. 600) όπως λέει το brief, μαζί με κεφαλίδα εφαρμογής.
7. **Μέτρηση μήνα:** μετρητής σε KV **ανά αίτημα δεν συνιστάται** (όρια εγγραφών KV, δωρεάν 1.000/μέρα). Καλύτερα: Workers Analytics Engine (ή μετρητής στη μνήμη + μία εγγραφή KV ανά λεπτό/ώρα).
8. **Server προς Open-Meteo:** οι Supabase functions και τα GitHub Actions **είναι ήδη δικός μας server**, άρα ο όρος proxy του Open-Meteo καλύπτεται και με απευθείας κλήση **με κλειδί** (`customer-` URL). Το πέρασμα από τον Worker δίνει κοινή μνήμη + έναν μετρητή, αλλά προσθέτει σημείο αποτυχίας. **Πρόταση:** functions/Actions μέσω Worker (απόφαση Dinos 15:36), αλλά με **μόνιμη** εφεδρεία απευθείας με κλειδί (όχι μόνο ως την κυκλοφορία) — πρώτα για το `safety-job`. Το `OM_DIRECT_FALLBACK=false` αφορά μόνο την εφαρμογή.
9. **Attribution:** σήμερα η εφαρμογή δεν έχει «Weather data by Open-Meteo.com» πουθενά· μόνο αναφορά στο `privacy.html`.
10. **Ελάχιστη έκδοση:** υπάρχει ήδη μηχανισμός (`app-version.json` `min`, `tools/store-version.mjs --min`).
