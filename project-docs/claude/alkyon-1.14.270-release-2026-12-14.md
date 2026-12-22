# Alkyon 1.14.270 · έκδοση στους testers (14/12/2026)
Εντολή: 14/12 11:51 Dinos «Ναι» σε merge 1.14.269 + 1.14.270 και ανέβασμα σε Play Internal, Wear OS, TestFlight.

| Βήμα | Αποτέλεσμα |
|---|---|
| Merge στο main | `ae4400643a3764574fe3183372d8847e190a8701` (nc265 + fix-1214) |
| Tests main | run 49258637558 ✅ (fast + 4 browser) |
| Web (Cloudflare) | run 49263396761 ✅ (αυτόματο μετά τα tests) |
| Android build | run 49258650096 ✅ → play-aab `802fda28…`, alkyon.aab blob `12053a45…`, wear blob `d7bb84f4…` (ελέγχθηκαν στον browser) |
| Play Internal | 1014270 (1.14.270) δημοσιεύτηκε, ΕΛ/EN σημειώσεις |
| Wear OS Internal | 10142701 (1.14.270) δημοσιεύτηκε (release 29), ΕΛ/EN σημειώσεις |
| iOS | run 49258654486 ακυρώθηκε από το GitHub (κανένας Mac runner διαθέσιμος, όχι σφάλμα κώδικα) → νέο run 49261435987 ✅ → build **1014270.263** VALID στο App Store Connect |
| TestFlight What to Test | ΕΛ + EN γράφτηκαν (PATCH 200) |

Προειδοποιήσεις (όχι σφάλματα): Play – χωρίς debug symbols (όπως πάντα). Apple – από Απρίλιο 2027 χρειάζεται iOS 27 SDK / Xcode 27.

Native αλλαγές στο build: κλείδωμα zoom (iOS scrollView min/max 1, Android setSupportZoom false).

**NOT VERIFIED ON REAL DEVICE.**

**Δεν έγιναν:** WebKit test zoom · zoom στον προβολέα φωτογραφιών · άρνηση συλλογής · «Είσαι μακριά» στην Αρχική · όριο προσπαθειών κωδικών φίλων · αρχεία ΤΚΧ ακόμα στο δημόσιο repo (φεύγουν μετά από δοκιμή του Dinos) · ανεξάρτητος έλεγχος agent · Closed Alpha (μόνο με εντολή).
