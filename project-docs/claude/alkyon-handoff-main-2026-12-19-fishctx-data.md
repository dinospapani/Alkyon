# Alkyon · Handoff Κύριας → νέα συνομιλία · `m-fishctx-data` (19/12/2026 ~11:20)

## Κατάσταση
- **main `d126dd8` = 1.14.329**, στους testers:
  - Play Internal 1014329, Wear 10143291·
  - TestFlight («Upload succeeded»).
  - Λεπτομέρειες: Κ1.225.
- **Χωρίς server.** NOT VERIFIED ON REAL DEVICE.
- Το `m-fishctx-data` **δεν έχει ξεκινήσει σε κώδικα.** Έχει «Οκ» του Dinos (09:44) με 4 απαντήσεις (Κ1.225).
  - Brief: `claude/alkyon-m-fishctx-data-brief-2026-12-19.md`.
  - Βήμα 0 / συμβόλαιο: `claude/alkyon-fishctx-step0-prep-2026-12-19.md`.
  - Εργαλεία: `claude/alkyon-passive-gear-link-check-2026-12-19.md`.

## Επανέλεγχος στο main `d126dd8` (μετά το c3b), 11:15
- Οι γραμμές του `trip.js` μένουν ίδιες:
  - `safeLoc` :53, `pushTrip` :57 (hash ίδιο), `NT` :220, `nativeStart` :229, `mergeQ` :245·
  - `gearCompact` :329, args του ▶ :721, `nightDraw` :739.
- **Δύση / «Ως τη δύση»:** το `d0.set` είναι σε λεπτά τοπικής ώρας του τόπου, με τη ζώνη ώρας της απάντησης του API (`forecast.js:162/210`, `nicOffAt`). Το `setMs = base + set·60000`, με `base` = μεσάνυχτα του τόπου (`trip.js:739–740`). Είναι σωστό: το test c3b δίνει Λεμεσό 16:40 και Λονδίνο 15:53. Το «Ως τη δύση» του ψαροντουφέκου (στο `start`) πρέπει να χρησιμοποιεί **το ίδιο** `setMs`, όχι το `B.hm` της συσκευής.
- **Native plugin** (`AlkTripPlugin` σε Android και iOS):
  - μέθοδοι `start` / `stop` / `fixes` / `status` (+ `label` / `actions` / `appSettings` στο Android)·
  - **μία υπηρεσία τη φορά**, με `start({id, key, url, apikey, interval, title, text})`. Με `url: ''` δεν στέλνεται τίποτα.
- **gear-view:**
  - το blob `alkyon-gear` είναι το αντίγραφο εργασίας·
  - σημεία: `:46–51` (watchPosition + wakeLock, `ls.set` σε κάθε σημείο), `:69/75` (αρχή/τέλος φάσης), `:87` `B.gearPts`, `:185–202` χάρτης, `:296–308` λεπτομέρειες·
  - «Παλιά ρίψη» `:150–158`: έξοδος `'g'+id` χωρίς `att`· νόμος Ελλάδας `:8` `grNote`.
- **⚠ Σύγκρουση κλειδιού:** το `store.js` γράφει κάθε kind στο `'alkyon-'+k`. Αυτό σημαίνει ότι το `kind 'gear'` πέφτει πάνω στο **υπάρχον blob `alkyon-gear`**.
  - Χρειάζεται αντιστοίχιση kind → κλειδί, π.χ. `gear` → `alkyon-gearrec`, και `vessels` → `alkyon-vessels`.
  - Σημεία που αλλάζουν: `store.js:12–13` (raw/put), `:127/142` (wipe), `:144`, `:187/190` (loadSt/storeSt), `:214` (`ex` = όσα δεν είναι στα KINDS· να μείνουν `settings` + τα `gear` των παλιών ρολογιών πριν από το KINDS), events `'alkyon-'+k`.
  - Επίσης `syncmerge.js:14` KINDS (δική του λίστα), και `core.js:28–29` `records()` (μόνο αν χρειαστεί).

## Σχέδιο υλοποίησης (με αυτή τη σειρά, τοπικά tests ανά βήμα, ένα CI στο τέλος)
1. **`v4/fishctx.js`:**
   - `resolve`, `legacyProf(water, platform, how)`, `LABELS` ΕΛ/EN·
   - το «Κλουβί» παντού στις ετικέτες·
   - φόρτωση πριν από τα `trip.js` / `bite-form.js` στο `index.html` και στο `v4/sw.js`.
2. **`v4/vessels.js`:**
   - `list` / `get` / `main` / `put` / `del` / `snap` / `forTime`·
   - μετάβαση `v_legacy` (μπορεί να τρέξει ξανά χωρίς πρόβλημα)·
   - `mirrorMain`: από παλιό κινητό περνούν μόνο αυστηρότερα όρια·
   - min-merge στο `mergeRow` μόνο για `vessels`·
   - backup `vessels` στο `tackle-core.js:137/151`.
3. **Store:**
   - αντιστοίχιση kind → κλειδί·
   - `KINDS += vessels, gear` (`store.js` + `syncmerge.js`), **όχι** στο SETS (test-φρουρός).
4. **Gear records:**
   - το blob μένει αντίγραφο εργασίας και καθρέφτης για τα παλιά κινητά (SETS, ≥ 2 εκδόσεις)·
   - μετά από κάθε `put(g)` → `B.store.save('gear', item)` για όσα άλλαξαν· διαγραφή → `remove` (tombstone για όλα, όχι μόνο του ρολογιού)·
   - μετά από κάθε sync, records → blob: κερδίζει το μεγαλύτερο `_u`, τα tombstones σβήνουν, το blob χωρίς record → record (μία φορά)·
   - διπλά Garmin: ίδιο id με ίδιο ή παλιότερο `_u` αγνοείται.
5. **Σημεία GPS:** σε φάση ρίψης ή σηκώματος πάνε στο `alkyon-gear-pts` (τοπικό). Η εγγραφή παίρνει ≤ 120 σημεία στο τέλος της φάσης. Ο χάρτης και η λεπτομέρεια διαβάζουν και το τοπικό κλειδί όσο η φάση τρέχει.
6. **Native GPS** (απόφαση Dinos 4):
   - **μέσα σε έξοδο:** σημεία από τη διαδρομή της εξόδου (`fixes`), χωρίς watchPosition και χωρίς wakeLock·
   - **εκτός εξόδου:** `start({id: 'gear-<id>', key: '', url: '', title: 'Alkyon · εργαλείο στη θάλασσα'})` μόνο όσο διαρκεί το ρίξιμο ή το σήκωμα·
   - σταματά με το «Τέλος», ή στα 60′ με τοπική υπενθύμιση·
   - αν ξεκινήσει έξοδος, την παίρνει η έξοδος· δεν καταγράφει όσο το εργαλείο μένει στο νερό·
   - στο web μένει το watchPosition.
7. **Bugs §18Β 8:**
   - `gearCompact`: μόνο χωρίς `att`, χωρίς έξοδο `'g'`, και με ώρα σηκώματος μέσα στην έξοδο·
   - η «Παλιά ρίψη» γράφει `att`·
   - στο σήκωμα με ενεργή έξοδο: `att` + `trip`·
   - `bite-form.js:1391` `gt`·
   - `:1505/1509`: χωρίς `tk` / `lureAssign` όταν δένεται σε εργαλείο·
   - `tech` = «Δίχτυ» / «Παραγάδι» / «Κλουβί»· διαβάζονται και οι παλιές τιμές·
   - `gearTag`: όχι αν διάλεξες εξοπλισμό καλαμιού·
   - πολλές ριξιές μαζί, με ερώτηση «Τέλος του Δίχτυ 1 εδώ;»·
   - `B.gearRelink`.
8. **Καθαρισμός διπλών:** μία φορά (`alkyon-gearfix-1219`), με αντίγραφο `alkyon-gearfix-1219-bak` και νέο `_u` στις εξόδους που αλλάζουν.
9. **Απόρρητο:**
   - νέο ψάρι από εργαλείο → `priv: true`·
   - `contrib.js:38–40` → χωρίς lat/lon για ψάρι από εργαλείο·
   - SQL φίλων ως αρχείο + rollback, **χωρίς εφαρμογή**.
10. **Νόμος Ελλάδας:** βγαίνει το `grNote` (`gear-view.js:8`). Μένει «η καταγραφή δεν νομιμοποιεί το εργαλείο· έλεγξε την ισχύουσα νομοθεσία».
11. **`grace_min`:** χωριστό branch `m-fishctx-grace` (SQL + rollback + job). Χωρίς merge ή deploy χωρίς «ναι».
12. **Tests:** τα 10 του Βήματος 0 + τα 13 του brief + golden payload / ειδοποίηση εξόδου (μπλοκάρουν το release). «Τι νέο» ΕΛ/EN, έκδοση 1.14.330.

## Εργαλεία (νέο workspace)
- `add_repo dinospapani/Alkyon access=push` → clone στο `/home/claude/alkyon`.
- `sel.py` (εκτελεί ενότητες του run.py με regex μέσω `tests/shard.py`):
  - φόρτωση `shard.plan(1)`·
  - κράτημα των ομάδων που περιέχουν ενότητες με τίτλο που ταιριάζει·
  - `exec` του run.py με κενές γραμμές στις άλλες.
- Εικόνες: Playwright με `fakeom.respond_tz('Asia/Nicosia', 7200)`. Το mockup αποδίδεται από τα `.dc.html` με μικρό renderer (sc-for / sc-if / {{}}) και τη γραμματοσειρά Commissioner της εφαρμογής.
- Play: built-in browser, όπως στο `claude/alkyon-handoff-main-2026-12-18.md`.
