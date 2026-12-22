# Alkyon 1.14.235 — merge, server, Internal, TestFlight, Garmin 1.12.31 (9/12/2026)

**Εντολή Dinos 9/12 21:42:** «Καντα ολα» · 21:47 «Ναι, trust» (VS Code, φάκελος 1.12.31) · 22:17 «Ανέβασα στο connect iq, και ενώθηκα με το appstoreconnect».

| | |
|---|---|
| **main** | **`cec7b94`** = merge στοίβας 1.14.223–235 (`section-land` … `sect-c`, `watch-baro-j`, `fix4-1209`, `pin-drag`, `shoal-calm`, `watch-pos-f`). CI tests ✅ (48389207372) · Android ✅ · iOS ✅ · **web Cloudflare ✅ (48393205807)** · GitHub Pages ✅. |
| **Server** | **watch v45** (import από `cec7b94`, verify_jwt false). Logs: v45 απαντά 200. Rollback = v44 (`a1629b2…`). |
| **Play Internal** | **1014235 (1.14.235)** «Available to internal testers». AAB `play-aab` `63fd5bc`, git SHA-1 `208d2a78…` ✓ μέσα στη σελίδα. Συσκευές ίδιες (12.688 κινητά / 6.937 tablet). Μόνο η γνωστή προειδοποίηση debug symbols. Σημειώσεις EN/EL. |
| **Wear OS Internal** | **10142351 (1.14.235)** «Available to internal testers». SHA-1 `413c0148…` ✓. 82 ρολόγια, χωρίς απώλεια. Σημειώσεις EN/EL. |
| **TestFlight** | **1014235.228 VALID** (`ios.yml` 48389382789). **What to Test EN + EL γράφτηκε (HTTP 200)** μετά το sign-in του Dinos. Ατομικοί testers: το προηγούμενο 1014222.226 δεν είχε κανέναν (μόνο ομάδες) → τίποτα να προστεθεί. |
| **Garmin 1.12.31** | VS Code (trust με έγκριση) → Monkey C: Export Project → **90/90 BUILD SUCCESSFUL** → `D:\Alkyon\Alkyon\Garmin\alkyon-garmin-1.12.31\Alkyon.iq` (7.773.244 bytes, SHA-1 `5ad3a1d3f979a03fe9daf1f764de75115fa44ff9`), αντίγραφο `garmin-store` `f391226`. |
| **Connect IQ Store** | **Ανέβηκε από τον Dinos 22:17** (δημόσια εφαρμογή `691342f0…`, έκδοση 1.12.31). Δεν επιβεβαιώθηκε από εδώ ότι φαίνεται δημόσια. |

## Δεν έγιναν
- Closed-Alpha: μένει όπως ήταν (promote μόνο με εντολή).
- Δοκιμές συσκευής 1.14.223–235 και Garmin 1.12.31 στο D2 (Κ2).

NOT VERIFIED ON REAL DEVICE.
