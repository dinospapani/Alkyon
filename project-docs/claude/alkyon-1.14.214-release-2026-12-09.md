# Alkyon · κυκλοφορία 1.14.214 στους testers · 9/12/2026 ~07:50 Κύπρου
**Εντολή Dinos:** 07:17 «Ξεκίνα merge και upload».

- **main `daa3746`**: merge `--no-ff` του `shore-section` πάνω στο `42e0b67` (Dams fullness update, χωρίς συγκρούσεις). Μέσα: small2-1208 1.14.209 · watch-parity 1.14.210 · hab-admin 1.14.211 · lure-all 1.14.212 · rod-key 1.14.213 · Τομή βυθού 1.14.214. CI shore-section 48191443885 ✅ · **CI main 48234941290 ✅**.
- **Web 1.14.214 ✅** (deploy-web 48237212516).
- **Server:** καμία αλλαγή (watch v43).
- **Play Internal (κινητά/tablet) 1014214 (1.14.214)** ✅ «Available to internal testers», 07:39. Android run 48234964324, AAB `play-aab` `5e912dc`, git SHA-1 `e56cb5976b26b376f71e36635e5560b8b44c6b5b` (34.934.822 bytes) ✓. Συσκευές ίδιες (12.717 κινητά, 6.949 tablet). Μόνο η γνωστή προειδοποίηση debug symbols. Σημειώσεις EN/EL.
- **Play Internal Wear OS 10142141 (1.14.214)** ✅ (πριν: 10141191 / 1.14.119). `alkyon-wear.aab` SHA-1 `cc7926df7e79dbb1dc5a0bd5022e924f386c348c` ✓. 82 ρολόγια, καμία απώλεια. Σημειώσεις EN/EL (λήξη σε ~1′, βαρόμετρο, λογαριασμός).
- **TestFlight 1014214.222** ✅ Upload succeeded (ios 48237284750) · `VALID` · `IN_BETA_TESTING` (εσωτερική ομάδα). What to Test (en-US) γράφτηκε (200). Individual testers: το 1014208.220 δεν είχε, οπότε κανένας.
- **Εκκρεμότητα που έκλεισε:** What to Test του 1014208.220 γράφτηκε (200).
- Δεν έγινε: Closed / Production / Beta App Review (δεν ζητήθηκε).

## What to Test (EN, TestFlight)
1.14.214 - New: Seabed section. Map > Tools > Seabed section, tap a point > Seabed section from here, or shore Forecast. Check: depth at 30/60/90 m, seabed type, fish depth band, where waves break, sea level 12 h (slider). Turn the line with the handle or Point with the phone (compass). I measured here. Scales 150/300/1000 m. Also: Profile > Bluetooth button, lure picker All filter, Apple Watch ends in ~1 min and sends barometer.

## Δοκιμή συσκευής · NOT VERIFIED ON REAL DEVICE
Τομή βυθού (πυξίδα iPhone/Android, λαβή, «Μέτρησα εδώ», Πρόγνωση Ακτή) · κουμπί έντασης/Bluetooth σε έξοδο · φίλτρο «Όλα» · Apple Watch / Wear OS: λήξη ~1′, βαρόμετρο ⌚ στο γράφημα, «Λογαριασμός» · Βιότοπος βυθού: μόνο ο Dinos τον βλέπει στον χάρτη · Έλεγχος πριν βγεις ανά τύπο.
