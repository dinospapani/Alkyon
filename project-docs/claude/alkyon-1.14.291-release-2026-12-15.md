# Alkyon 1.14.291 · merge, server, testers (15/12/2026)
Εντολές Dinos: 17:13 «ό,τι τελειώνει και είναι σωστό μπορεί να γίνεται merge» · 18:46 «Ναι» (deploy με `edge-deploy` + Play Internal/Wear απόψε + TestFlight 21:30 με 1.14.291). NOT VERIFIED ON REAL DEVICE.

| | |
|---|---|
| **main** | `e8e66e9d8b5319c15976e3b04f2bebf2e043fe3d` = `m-int-291` (main `b2dd1c4` + m-edge-ci + m-dls-public + m-snaps + m-old-cond + έκδοση/«Τι νέο» + test fc-style με σταθερή ώρα), fast-forward 19:41 (όχι force). CI 49596062422 ✅ |
| Περιέχει | Πρόγνωση εξόδου: ξαναδοκιμή + συγκατάθεση στο τέλος · Παλιά ψάρια: συνθήκες ξανά στο σημείο του ψαριού (ό,τι έγραψε ο χρήστης δεν αλλάζει) · ΤΚΧ για όλους (CC BY 4.0) · σφραγίδα έκδοσης server + `edge-deploy.yml` · guard-deploy έλεγχος σε 10′ |
| **Server** | **Πρώτο deploy με `edge-deploy.yml`** (49605419408 ✅, token `github-edge-deploy` δουλεύει χωρίς επιπλέον δικαίωμα): `quick-processor` **v82** (σφραγίδα `66a1cbdfe56b`), `watch` **v49** (`cb3777ac26be`). Το «πριν» έγραψε «?» γιατί οι παλιές εκδόσεις δεν είχαν `?build`. Rollback: Run workflow, rollback=true, sha `b2dd1c4…` (v81/v48). Heartbeat 17:45 UTC μετά το deploy ✅ |
| **Play Internal** | **1014291 (1.14.291)** «Available to internal testers» 19:54 · AAB `play-aab` `ded5073` (android.yml track=none 49606570321), git SHA-1 `b9146d97…` ✓ (40.364.609 bytes) · συσκευές ίδιες (12.707 κινητά / 6.974 tablet) · μόνο η γνωστή προειδοποίηση debug symbols · σημειώσεις ΕΛ/EN (1.14.290 + 1.14.291) |
| ⚠ 1.14.290 | **Δεν είχε δημοσιευτεί ποτέ στο Play**: είχε μείνει «Draft» (η αναφορά 1.14.290 έγραφε λάθος «δημοσιεύτηκε»). Το draft έγινε η 1.14.291 (αφαιρέθηκε το bundle 1014290). Οι testers πήγαν 1.14.289 → 1.14.291 |
| **Wear OS Internal** | **10142911 (1.14.291)** 19:56 · SHA-1 `8b965ea7…` ✓ (4.435.190 bytes) · 82 ρολόγια, χωρίς απώλεια |
| **TestFlight** | ⏳ 21:31 ios.yml upload=true 49628096130: πάλι «not acquired by Runner… capacity constraints macOS arm64», ακυρώθηκε μετά από ~17′ χωρίς βήματα (4η φορά σήμερα). Το build ελέγχου από το push (49605385416, 19:40) πέρασε (~5′ αναμονή). Πρόταση: ξαναδοκιμή αργά τη νύχτα / πρωί ή runner `macos-15-intel` (αλλαγή στο ios.yml, θέλει «ναι») |
