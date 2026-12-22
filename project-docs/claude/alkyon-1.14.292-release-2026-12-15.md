# Alkyon 1.14.292 · merge (15/12/2026 23:27)
Εντολή Dinos 17:13 «ό,τι τελειώνει και είναι σωστό μπορεί να γίνεται merge». NOT VERIFIED ON REAL DEVICE.

| | |
|---|---|
| **main** | `7ccce04` = `m-int-292` (main `e8e66e9` 1.14.291 + m-flags + r-a1 + m-crash + έκδοση/«Τι νέο»), fast-forward (όχι force). tests 49636666392 ✅ (μετά από ξανατρέξιμο: timeout φόρτωσης σελίδας, όχι test) · native 49636666516 ✅ **Android + iPhone** (το πακέτο sentry-cocoa χτίζεται) |
| Περιέχει | διακόπτες `flags.json` (oldcond/snaps/seaask) · ονόματα ειδών (Τούρνα, Αστακός, Ευρωπαϊκός αστακός, Μερλούτσο/Μπακαλιάρος, 8 λατινικά, 2 νέα) + παλιό→νέο στο spcanon · αστακοί Μεσογείου ΕΕ (Καν. 2019/1241: κέλυφος 9 cm / 30 cm ή κέλυφος 10,5) · αναφορές καταρρεύσεων Sentry ΕΕ (ανοιχτές, διακόπτης Προφίλ › Απόρρητο, χωρίς IP/θέση/χρήστη) · privacy ΕΛ/EN |
| **Server** | Καμία αλλαγή (build_edge --check OK) → χωρίς deploy |
| **Play Internal** | Dinos 16/12 00:07 «Ανέβασε» → **1014292 (1.14.292)** «Available to internal testers» · AAB `play-aab` `063fbcc` (android.yml 49659566479), SHA-1 `b8c74008…` ✓ (41.127.007 bytes) · συσκευές ίδιες (12.707 / 6.974) · μόνο η γνωστή προειδοποίηση debug symbols · σημειώσεις ΕΛ/EN |
| **Wear OS Internal** | **10142921 (1.14.292)** · SHA-1 `aaa2f08e…` ✓ (4.435.181 bytes) · 82 ρολόγια |
| **TestFlight** | οι αυτόματες ξαναδοκιμές 02:00/07:00 ανεβάζουν το main → **1.14.292** |
| Play Data safety | Crash logs ήδη δηλωμένα (Analytics, χωρίς κοινή χρήση)· μετά τους testers: σημείωση «Optional» |
