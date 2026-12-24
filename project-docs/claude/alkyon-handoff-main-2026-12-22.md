# Alkyon · Κύρια · κατάσταση και παράδοση · 22/12/2026 12:50

Γράφτηκε χωριστά γιατί ο χάρτης αρχείων και το έγγραφο Μέρους Κ άλλαξαν από άλλες συνομιλίες και η Κύρια δεν είχε πια χώρο να τα ξαναδιαβάσει. **Η επόμενη Κύρια: πέρασε τα δύο πρώτα κομμάτια στον χάρτη (`claude/alkyon-file-owners.md`) και στο `claude/alkyon-part-k-additions-2026-12-22.md` (ως Κ1.263), μετά σβήσε τα από εδώ.**

## Για τον χάρτη αρχείων (ΟΛΕΣ οι συνομιλίες)
**✅ 22/12 12:45 · ΤΟ MAIN ΕΙΝΑΙ ΕΛΕΥΘΕΡΟ: `c83876a` = 1.14.359 + `m-safety-srv-1`. Επόμενο τρένο 1.14.360.**
- 1.14.359 = `m-safety-end2` + `m-wx-7days` πακέτο 1 (main `c1d4e70`). Play «Latest release» **1014359** και **10143591** ελεγμένα (android 51031702542). **TestFlight: ΟΧΙ ΑΚΟΜΗ** (ios 51031708487, 2η προσπάθεια τρέχει· στην 1η το GitHub δεν έδωσε μηχάνημα macOS).
- **✅ DEPLOY `quick-processor` 12:33** (Dinos 11:26 «Ναι σε όλα!!!»): edge-deploy 51034843180, sha main `c83876a`, **τρέχει `3150f4ae9718`**. Περιέχει `m-safety-srv-1` **και `m-notif-d2a`**. Φύλακας 12:35: τίποτα κάτω. Rollback: edge-deploy, `target=quick-processor`, `rollback=true`, sha `e93e3620af7c695d8bd0a6398a06b46231ebf8ba`. **Ειδοποιήσεις 2: το `d2a` τρέχει στον server· μην κάνετε δεύτερο deploy γι' αυτό.**
- **✅ SQL 11:27** (migration `safety_srv_1_retry_columns`): `fail_at`, `fail_due`, `undeliv_at`, `nochan` στο `safety_trips`.
- Ενώστε το `c83876a`. Αλλάζει: `safety-job.mjs`, `quick-processor-index.ts`, `v4/trip.js` (`pendOne` / `pendFlush`), `v4/map-view.js` / `v4/wxfx.js` / `v4/wxtop.js` (5 γραμμές), `tests/run.py` (2 ενότητες της Κύριας). `m-notif-d2b`: μετά την ένωση `python3 build_edge.py`. `m-cur-fc`: ελεύθερο για ff.
- Η Κύρια κρατά: `v4/map-view.js`, `v4/wxfx.js`, `v4/wxtop.js`, `v4/map.css` (7 μέρες πακέτα 2–3, `m-map-wxcard` α) και `v4/forecast-view.js`, `v4/forecast-more.js`, `v4/advise.js`, `personal.js` (`m-fc-spchip`).

## Για το Μέρος Κ (Κ1.263)
**22/12 11:26 → 12:45 · Dinos «Ναι σε όλα!!!» στην ερώτηση «merge `m-safety-srv-1` + SQL 4 στηλών + deploy `quick-processor`» (με το SQL γραμμένο μπροστά του): ✅ και τα τρία έγιναν. ✅ Τρένο 1.14.359 στο main.**
- 1ο CI του 359 (51021520030) έπεσε σε 2 browser tests της Κύριας για την ουρά (δεν είχαν τρέξει τοπικά· λάθος της Κύριας) → δηλωμένη διόρθωση, 184/184 τοπικά → 2ο CI 51027127676 ✅.
- Merge server: CI 51027233572 ✅ με την πρώτη. Το σχόλιο στήλης του αρχείου SQL δεν έτρεξε (μόνο ό,τι είδε ο Dinos).
- **☐ Δεν έγιναν:** TestFlight 1.14.359 (να ελεγχθεί «Upload succeeded»)· έλεγχος σε πραγματική έξοδο με επαφή που δεν παραλαμβάνει· τελικός γύρος ChatGPT για τον server μετά τα P1· `nochan` από την εφαρμογή (τώρα γίνεται, το SQL υπάρχει)· ερώτηση στην εφαρμογή για ορφανές εξόδους (εγκρίθηκε 11:07)· `tests/sql` για τις νέες στήλες. NOT VERIFIED ON REAL DEVICE.

## Τι ακολουθεί (όλα εγκεκριμένα από τον Dinos 22/12 11:07, Κ1.262)
1. `m-wx-7days` πακέτα 2–3: «λιγότερο βέβαιο» από 3η μέρα (βροχή / καταιγίδα) και 4η (ρεύματα)· «ενδεικτικό» στις μέρες 5–7· καταιγίδα μετά την 4η μέρα = «⚡?» στη μέρα, ποτέ «✕» σε ώρα. **ChatGPT: NO-GO για δημόσια κυκλοφορία πριν από αυτό.** Σχέδιο: `claude/alkyon-map-wx-step0-2026-12-22.md` §Α.
2. `m-map-wxcard` πακέτο α: ετικέτα σταυρού + βάθος, πίσω από διακόπτη `wxcard`· η παλιά κάρτα μένει. Ίδιο έγγραφο §Β· brief `claude/alkyon-m-map-wxcard-brief-2026-12-21.md` §2δ. Γνώμη ChatGPT με πραγματικές εικόνες.
3. `m-fc-spchip`: `claude/alkyon-m-fc-spchip-step0-2026-12-22.md`. Αποφάσεις: **Ροφός αυστηρά** (ακριβές λατινικό)· **παράθυρο ωρών = βάρος 1 μοιρασμένο**.
4. Ασφάλεια: ερώτηση ορφανών εξόδων στην εφαρμογή· `nochan` προς τον server.
5. Περιμένουν εντολή: ψαροντούφεκο (β2), `SAFE_SUPERSEDE` (μένει κλειστό).

## Εργαλεία της Κύριας (στο workspace αυτής της συνομιλίας, χάνονται με νέα συνομιλία)
- Εικόνες Χάρτη με ψεύτικο Open-Meteo: ιδέα = Playwright, `route('**/*')`, απάντηση ανά `latitude` / `hourly` / `forecast_hours`· `localStorage alkyon-v4-mapui='clean'`· άνοιγμα στρώματος από `.mclay` → `.mcpan .ltile`· ώρα με `AK.wxTop.go(n)`.
- ChatGPT: συνομιλία «Κριτική σχεδίασης Alkyon» στο project Alkyon του ChatGPT.
- Play Console: `…/app/4975505539623531764/tracks/internal-testing` και `…/tracks/4698927138540897433` (Wear).
