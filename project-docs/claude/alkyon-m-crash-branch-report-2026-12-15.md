# Alkyon · `m-crash` · αναφορές καταρρεύσεων (15/12/2026)
Dinos 18:47 «Ναι» (Sentry ΕΕ) · 21:54 «Ναι» (ανοιχτό από προεπιλογή + διακόπτης). Branch από `m-int-291` (= main 1.14.291). Push `e67d25a`. NOT VERIFIED ON REAL DEVICE.

## Sentry
- Λογαριασμός Dinos (Google alkyonfishingapp@gmail.com), οργανισμός `alkyon`, περιοχή **ΕΕ (de.sentry.io)**, project **`alkyon-app`** (Capacitor).
- Ρυθμίσεις οργανισμού: Data Scrubber + προεπιλογές, **χωρίς IP**, ευαίσθητα πεδία lat/lon/latitude/longitude/email/phone/tel/name/pos/coords.
- DSN (δημόσιο): `https://b6e86fda951696a71b1caa73cf991edf@o4512606667997184.ingest.de.sentry.io/4512607181733968`.

## Εφαρμογή
- **Android:** `io.sentry:sentry-android-core:8.63.0` (χωρίς NDK/replay)· `AlkCrashPlugin.start()` πριν από το `super.onCreate`, μόνο αν ο διακόπτης είναι ανοιχτός (SharedPreferences `alkyon/crash_on`, προεπιλογή true)· `io.sentry.auto-init=false` στο manifest.
- **iPhone:** πακέτο SPM `sentry-cocoa` (≥ 9.9.0, έως την επόμενη κύρια) στο `App.xcodeproj`· `AlkCrashPlugin` μέσα στο `AppDelegate.swift` (χωρίς νέο αρχείο στο project), καταχώρηση στο `SceneDelegate`· UserDefaults `alkyon-crash-on`.
- Και στα δύο: `sendDefaultPii=false`, χωρίς στιγμιότυπα/ιεραρχία οθόνης, **χωρίς sessions**, χωρίς breadcrumbs αγγιγμάτων, `user`/`serverName` σβήνονται πριν σταλεί· release `alkyon@<έκδοση>`, environment debug/production.
- JS: `AKN.crash` (`get`/`set`)· Προφίλ › Απόρρητο και κοινοποίηση › **«Αναφορές καταρρεύσεων»** (μόνο στην εφαρμογή, όχι web): κλείνει αμέσως, ανοίγει από την επόμενη εκκίνηση.
- `privacy.html`: νέα παράγραφος ΕΛ/EN (Sentry, Φρανκφούρτη, τι περιέχει/δεν περιέχει, 90 μέρες, έννομο συμφέρον, πώς κλείνει).
- Το `errlog.js` → `app_errors` (σφάλματα JS) μένει όπως είναι.

## Έλεγχοι
- Νέο `tests/unit/crash.test.mjs` (3). Δηλωμένη αλλαγή: `v1494.test.mjs` (+ AlkCrashPlugin στις λίστες plugins). Unit 912/0. run.py προφίλ/απόρρητο 13/0.
- **Το native build (Android + iPhone) ελέγχεται μόνο στο CI** (native-check 49635197247· το iPhone θέλει Mac, που σήμερα αργεί).

## Εκκρεμεί
- Google Play › App content › **Data safety**: δήλωση «Crash logs» (App activity / App info and performance), όχι κοινή χρήση, όχι προαιρετική συλλογή ⇒ «optional: yes» (υπάρχει διακόπτης).
- App Store App Privacy: «Crash Data» είναι ήδη δηλωμένο (15/11).
- Πρώτη πραγματική αναφορά: μετά την εγκατάσταση της 1.14.292.
