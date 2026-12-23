# Alkyon · m-protect Βήμα 2 (m-protect-data) — αναφορά 19/12/2026

**NOT VERIFIED ON REAL DEVICE.**

## Τι έγινε (χωρίς deploy, χωρίς αλλαγή στο Cloudflare)
- Branch `m-protect-data` → CI 50495461770 πράσινο → main **42ea237 = 1.14.332** (fast-forward).
- Εφαρμογή (web + Android + iOS):
  - Ραντάρ ΤΜ Κύπρου (`v4/map-view.js`): ζητά πρώτα `https://alkyonfishing.com/live/radar/radar.json`, οι εικόνες από την ίδια πηγή. Αν το R2 δεν απαντά, δίνει λάθος ή κενό, ή το τελευταίο καρέ είναι >45′ παλιό, γυρίζει στο `raw.githubusercontent.com/.../radar-data/` όπως πριν.
  - Άνεμος Κύπρου (`windmap.js`): πρώτα `alkyonfishing.com/live/wind/cy-wind.json`, μετά GitHub (ίδιοι έλεγχοι εγκυρότητας/ηλικίας 8 ωρών σε κάθε πηγή). `v4/lazy.js` προθερμαίνει το R2.
- Worker `alkyon-depth` (κώδικας, ΟΧΙ deploy): εξυπηρετεί και `/live/*` — μόνο `live/radar/radar.json`, `live/radar/radar_YYYYMMDDHHMM.png`, `live/wind/cy-wind.json` (όχι το radar-debug.json). Cache: radar.json 60″, εικόνες 1 ημέρα immutable, άνεμος 10′, 404 no-store. Νέο `/live/health` (ηλικία ραντάρ/ανέμου, 503 αν ραντάρ >90′ ή άνεμος >6 ώρες). `wrangler.toml`: + route `alkyonfishing.com/live/*`.
- Workflows `radar-sync.yml` / `wind-sync.yml`: πρώτα GitHub όπως πριν, μετά (νέο βήμα, continue-on-error) ανέβασμα στο R2 `alkyon-depth` κάτω από `live/` με τα υπάρχοντα secrets R2. **Κλειστό** μέχρι να οριστεί η μεταβλητή repo `LIVE_R2=1` (επιβεβαιώθηκε: radar run 50499137131 → βήμα R2 «skipped»). Ραντάρ: πρώτα εικόνες, μετά radar.json, μετά σβήσιμο παλιών εικόνων.
- Σήμερα το `alkyonfishing.com/live/*` δίνει 404 σε ~0,1–0,3″ (δοκιμή από τον browser) → η εφαρμογή παίρνει αμέσως το GitHub: ο χρήστης δεν βλέπει διαφορά.

## Δοκιμές
- unit 1118/0 (+3 στο depth-worker: κλειδιά live, cache, fetch/404/health).
- Νέα ενότητα run.py «m-protect-data (1.14.332)» 4/4: R2 OK → τίποτα από GitHub· R2 404 → GitHub· παλιό R2 → GitHub· χωρίς σφάλματα JS. Ενότητες ραντάρ/ανέμου/timeline 62/0. Το τεστ 1.9.20 έγινε ανεξάρτητο από τη σειρά ραντάρ/πρόγνωσης στο DOM (εξαρτάται από το ποιο απαντά πρώτο).
- build_edge --check OK. `AlkyonWindMap.stFetch` εκτίθεται μόνο για δοκιμές.

## Testers
- Play Internal: τηλέφωνο **1014332** (12.698 τηλέφωνα, καμία απώλεια) και Wear **10143321** (82) — «Available to internal testers». AAB play-aab 73c5d87, SHA-1 blob ✓.
- TestFlight: run 50499295560 ✅.

## Έγινε με το «ναι» του Dinos (16:59)
- `depth-deploy` 50502156227 ✅: routes `alkyonfishing.com/depth/*` + `alkyonfishing.com/live/*`.
- `LIVE_R2=1`· radar-sync 50502333774 και wind-sync 50502335766 ανέβασαν στο R2.
- `/live/health` ok:true (ραντάρ 0′, άνεμος 1′). Ιστοσελίδα 1.14.332 (deploy-web 50505408658), ο άνεμος από `/live/wind/`.
- Rollback: `LIVE_R2=0`· η εφαρμογή γυρίζει μόνη στο GitHub.

## (Ιστορικό) Τι έμενε πριν το «ναι»
1. Deploy Worker `alkyon-depth` (GitHub › Actions › «Alkyon depth Worker (Cloudflare)» = depth-deploy.yml): προσθέτει route `alkyonfishing.com/live/*` στο Cloudflare.
2. Μεταβλητή repo `LIVE_R2=1` (GitHub › Settings › Variables): ανοίγει το ανέβασμα ραντάρ (κάθε 20′) και ανέμου (κάθε 3 ώρες) στο R2.
3. Έλεγχος `alkyonfishing.com/live/health` → ok:true.
Μετά από αυτά: Βήμα 3 (ΤΚΧ σε ιδιωτικό bucket) και 3β (/v4/ μόνο για testers), με brief πρώτα. Τα 4–5 δεν ξεκινούν.
