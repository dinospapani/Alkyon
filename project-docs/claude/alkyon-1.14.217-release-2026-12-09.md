# Alkyon · κυκλοφορία 1.14.217 στους testers · 9/12/2026 ~10:35 Κύπρου
**Εντολή Dinos:** 09:55 «Ναι, merge και ανέβασμα».

- **main `bca64d6`**: merge `--no-ff` του `sdb-sect` (μέσα `sect-live` 1.14.215 + `map-menu` 1.14.216 + `sdb-sect` 1.14.217) πάνω στο `daa3746`. Ίδιο δέντρο με το `sdb-sect` (CI branch `51a6516` ✅). **CI main 48258066905 ✅**.
- **Web 1.14.217 ✅** (deploy-web 48260779410).
- **Server / Worker:** καμία αλλαγή (watch v43).
- **Play Internal (κινητά/tablet) 1014217** ✅ «Available to internal testers». Android run 48258075430, `play-aab` `94e67da`, `alkyon.aab` git SHA-1 `584ddca68375a30a86f35bd3d524b8c6f411c686` (37.629.733 bytes) ✓. Συσκευές ίδιες (12.717 κινητά, 6.949 tablet). Μέγεθος +2,69 MB (δεδομένα SDB). Μόνο η γνωστή προειδοποίηση. Σημειώσεις EN/EL.
- **Play Internal Wear OS 10142171** ✅ (`alkyon-wear.aab` SHA-1 `c5ee5cf7a9fe0e371adae637ac8191810041c854` ✓). Ίδια εφαρμογή ρολογιού με 1.14.214.
- **TestFlight 1014217.224** ✅ (ios 48258079486) · `VALID` · `IN_BETA_TESTING` · What to Test (en-US) γράφτηκε (200).
- Δεν έγινε: Closed / Production / Beta App Review (δεν ζητήθηκε).

## Τι μπήκε
- `sect-live` 1.14.215: στο γύρισμα της Τομής, γραμμή / 30-60-90 / λαβή ακολουθούν αμέσως.
- `map-menu` 1.14.216 (Κ1.49): νέα σειρά ομάδων, ένα «Έτοιμα», Τομή στα Εργαλεία, σταυρός που «παγώνει», Ειδοποιήσεις μόνο από το καμπανάκι, Πηγές χάρτη στο Υπόμνημα. Αναφορά `claude/alkyon-map-menu-branch-report.md`.
- `sdb-sect` 1.14.217: Τομή βυθού με βάθος από δορυφόρο (SDB Κύπρου, 30 κελιά) ως 15 m, μετά EMODnet.

## What to Test (EN)
1.14.217 - Seabed section: on Cyprus coasts depth to 15 m now comes from satellite (Sentinel-2 + NASA ICESat-2 laser). Check Latsi or Limassol: depth source line, bays no longer Unknown. Turn the line: line, 30/60/90 marks and handle follow at once. Map menu: new group order, one Presets, Seabed section in Tools, crosshair stays when the menu opens, Notifications from the bell.

## Δοκιμή συσκευής · NOT VERIFIED ON REAL DEVICE
Μενού χάρτη (σειρά, Τομή στα Εργαλεία/Αγαπημένα, σταυρός) · γύρισμα Τομής με λαβή και πυξίδα · Τομή σε ακτή Κύπρου: γραμμή πηγής «δορυφόρος … ως 15 m», βάθη κοντά στην ακτή σε σύγκριση με βυθόμετρο.
