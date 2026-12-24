# Alkyon · Brief «Όλες οι κλήσεις καιρού μέσω server» (Κ5.1 + Κ1.40) · 7/12/2026 15:40 Κύπρου
**Κατάσταση: ΠΡΟΤΑΣΗ, περιμένει «ναι» του Dinos.** Κανένα merge, deploy, SQL ή ανέβασμα χωρίς εντολή.
Βάση: απάντηση Open-Meteo 7/12 15:23 (`claude/alkyon-openmeteo-email-2026-12-07.md`), brief καιρού `claude/alkyon-wx-phase2-brief-2026-12-06.md`, branch report `claude/alkyon-wx-stack-branch-report.md`.

## Γιατί
Το Open-Meteo (7/12) επιτρέπει cache και αναδιανομή σε πολλούς χρήστες με **μία** συνδρομή Professional, **με όρο ότι όλα τα αιτήματα περνούν από δικό μας server**. Μέχρι την κυκλοφορία επιτρέπεται το δωρεάν API. Άρα πριν την κυκλοφορία **καμία** κλήση στο `*.open-meteo.com` δεν πρέπει να γίνεται απευθείας από κινητό, ρολόι ή browser.
Απόφαση Dinos 7/12 15:36–15:38: όλα μέσω του Worker «wx» (όχι κλειδί σε κάθε function ξεχωριστά), και **τώρα**, όχι λίγο πριν την κυκλοφορία.

## Τι υπάρχει ήδη (να επιβεβαιωθεί στο σημερινό main)
- Πύλη `v4/wxsrc.js`: τυλίγει το `fetch` για `*.open-meteo.com`, στέλνει στον Worker (`WX_BASE`), **με εφεδρεία απευθείας στο Open-Meteo**, μνήμη στο κινητό, μετρητές.
- Worker `cloudflare/wx`: cache ανά κελί 0,05°, πλέγματα, `fmt=c`, προθέρμανση, παλιά απάντηση έως 12 ώρες, έτοιμος για `OM_KEY` → `customer-*.open-meteo.com`, geocoding ως διέλευση.
- **Να ελεγχθεί πρώτα και να αναφερθεί:** έχει γίνει deploy ο Worker; Είναι ενεργό το `WX_BASE` στο main/testers; Τι δείχνει το `/wx/health`;

## Κενά που κλείνει αυτό το branch
1. **Εφεδρεία απευθείας στο Open-Meteo.** Μετά τη συνδρομή παραβιάζει τον όρο proxy (και θα πήγαινε στο δωρεάν μη εμπορικό API). → Νέα σημαία στην πύλη `OM_DIRECT_FALLBACK` (τώρα `true`, στην κυκλοφορία `false`). Με `false`: αν ο Worker δεν απαντά → μνήμη κινητού / παλιά απάντηση με σήμανση «παλιά δεδομένα», όχι απευθείας κλήση. Ο Δείκτης και τα Best Spots δουλεύουν όπως χωρίς σήμα.
2. **Κλήσεις εκτός πύλης.** Πλήρης έλεγχος (grep `open-meteo`) σε: `v4/`, παλιά αρχεία που φορτώνει το v4 (`hist.js`, `bitewx.js`, `forecast.js`, `windlocal.js`, `seastate.js`, `exposure.js` κ.λπ.), native κώδικα Capacitor (Android/iOS), **ρολόγια** (Garmin Connect IQ στο `C:\Users\dinos\OneDrive\Desktop\Alkyon\Garmin`, Apple Watch, Wear OS), website, service worker. Ό,τι δεν περνά από την πύλη → μέσω Worker. Λίστα «αρχείο → πριν → μετά» στο report.
3. **Geocoding** (αναζήτηση τόπου): επιβεβαίωση ότι περνά από `/wx/` (διέλευση, χωρίς καταγραφή θέσης).
4. **Supabase functions (Φάση 3 / Κ1.40):** `quick-processor`, `watch`, `wind-grid`, `water-clarity`, `safety-job` καλούν σήμερα απευθείας `api`/`marine-api`/`archive-api`. → Βοηθός `omFetch()` στις functions που καλεί τον Worker με κεφαλίδα server (`X-Alkyon-Srv: <secret>`), εφεδρεία μόνο όσο `OM_DIRECT_FALLBACK=true`. **Οι ειδοποιήσεις ασφαλείας (`safety-job`) δεν πρέπει ποτέ να μείνουν χωρίς δεδομένα:** για αυτές, αν πέσει ο Worker, χρήση παλιάς απάντησης και καταγραφή σφάλματος.
5. **Προστασία του Worker από κατάχρηση** (με εμπορικό κλειδί πίσω του, ένα ανοιχτό proxy κοστίζει): έλεγχος Origin/app (κεφαλίδα εφαρμογής), όριο ανά IP (Cloudflare rate limiting ή KV), επιτρεπτές μόνο οι παράμετροι/hosts που χρησιμοποιεί το Alkyon (λίστα υπάρχει ήδη· έλεγχος ότι κλειδώνει και τα archive/geocoding).
6. **Μηνιαία μέτρηση:** μετρητής κλήσεων προς Open-Meteo ανά μέρα/μήνα σε KV, με το ίδιο κλασματικό βάρος του Open-Meteo (>10 μεταβλητές ή >2 εβδομάδες → πολλαπλές· π.χ. 4 εβδομάδες = 3,0), και `/wx/health` που δείχνει «σήμερα / αυτόν τον μήνα / εκτίμηση μήνα». Για να διαλέξουμε μηνιαία ή ετήσια χρέωση.
7. **Αναφορά πηγών (attribution, CC BY 4.0):** Προφίλ › Σχετικά › «Πηγές δεδομένων» και website: «Weather data by Open-Meteo.com» (σύνδεσμος) + οι πάροχοι που χρησιμοποιούμε (ECMWF, DWD, MetNO, Copernicus Marine, GeoNames κ.λπ.), ΕΛ/EN. Μικρός σύνδεσμος «Open-Meteo» κοντά στα δεδομένα καιρού (Πρόγνωση/Χάρτης). Να διαβαστεί η τρέχουσα open-meteo.com/en/licence και να μπουν ακριβώς οι πάροχοι των μοντέλων που ζητάμε.
8. **Παλιές εκδόσεις:** σημείωση για την κυκλοφορία — ελάχιστη έκδοση («Απαιτείται ενημέρωση») ώστε εκδόσεις χωρίς πύλη/με απευθείας εφεδρεία να μην καλούν το Open-Meteo.

## Προτεινόμενα branches (στοίβα, ένα push, CI, κανένα deploy/merge)
| Branch | Τι |
|---|---|
| `wx-proxy-app` | κενά 1, 2 (εφαρμογή/native), 3, 7 · έκδοση = επόμενη ελεύθερη |
| `wx-proxy-worker` | κενά 5, 6 (Worker) · tests Node |
| `wx-proxy-srv` | κενό 4 (Supabase functions) · **deploy functions μόνο με εντολή** |
| ρολόγια | αν βρεθούν απευθείας κλήσεις: χωριστό branch ανά ρολόι, χωρίς build/upload |

## Τι ΔΕΝ αλλάζει
AlkyonScore, βάρη, Best Spots, ML/κοινότητα (κλειδωμένα 150/10/30), τιμές καιρού (ίδιες παράμετροι), συγχρονισμός, απόρρητο (στρογγυλεμένες θέσεις, καμία καταγραφή), `forecast.js` χωρίς νέο αντίγραφο στον server.

## Έλεγχοι
- Unit + όλο το `run.py` (4 κομμάτια) + tests Worker σε Node.
- Νέο test: με `OM_DIRECT_FALLBACK=false` και Worker κάτω → **μηδέν** κλήσεις σε `*.open-meteo.com`, η εφαρμογή δείχνει παλιά δεδομένα με σήμανση.
- Νέο test: σάρωση όλου του bundle για απευθείας URL `open-meteo.com` εκτός πύλης/Worker → αποτυγχάνει αν βρει.
- **NOT VERIFIED ON REAL DEVICE.**

## Σειρά ενεργοποίησης (κάθε βήμα με εντολή Dinos)
1. Deploy Worker (+ secret `SRV_KEY` για τις functions) → `/wx/health`.
2. Merge εφαρμογής → testers με `WX_BASE` ενεργό, `OM_DIRECT_FALLBACK=true`.
3. Deploy functions (`wx-proxy-srv`).
4. 1–2 εβδομάδες μέτρηση (μηνιαία εκτίμηση από `/wx/health`).
5. Λίγο πριν την κυκλοφορία: συνδρομή Professional (μηνιαία πρώτα, ετήσια μετά από 1–2 μήνες), `OM_KEY` στον Worker, `OM_DIRECT_FALLBACK=false`, ελάχιστη έκδοση.

## Ερωτήσεις προς τον Dinos (απάντηση με αριθμό)
1. Ναι στο brief και στα branches;
2. Μικρός σύνδεσμος «Open-Meteo» κοντά στα δεδομένα + πλήρης λίστα στο «Πηγές δεδομένων» (**πρόταση**) ή μόνο στο «Πηγές δεδομένων»;
3. Όριο ανά IP στον Worker: ~600 αιτήματα/λεπτό ανά IP (**πρόταση**) ή άλλο;
