# Alkyon · r-model · αναφορά branch (15/12/2026)
Συνομιλία «Περιοχή». Branch `r-model` (`f5083b0`, από main `fb0508e` 1.14.284). CI 49491551686 (δεν περιμένω, χωρίς polling). **NOT VERIFIED ON REAL DEVICE.** Χωρίς merge/upload.

## Τι έγινε (Φάση 1.1–1.2)
- **`packs/index.json`** (`alkyon-packs/1`): 134 packs με SHA-256 (12 χαρ.), μέγεθος, εξαρτήσεις, `embed`, `rev`. Φτιάχνεται από `tools/build-packs.mjs`· το CI αποτυγχάνει αν δεν είναι ενημερωμένο.
- **Manifest ανά χώρα** `packs/country-<ID>.json` (`alkyon-region/2`): 36 χώρες ISO-2 + EU, EU-MED, EU-BALTIC· υπο-περιοχές από τα πακέτα (US 11, AU 6, JP 6, DE 3, GB 4 …)· κομμάτια `pack`/`laws`/`zones`/`species`. Χειρόγραφα μόνο στο `tools/regions/` (CY, GR, EU, EU-MED: όνομα, πηγή, ενσωμάτωση, CY-N).
- **78 πακέτα χώρας** των agents όπως ήρθαν στο `packs/region/` + `tools/region/validate.py` (μόνο διαδρομές + exit code) στο CI.
- **Ενιαίοι νόμοι** `laws2.js` → `packs/laws2-<ID>.json` (CY, GR, HR, SI, ES, IT, FR, MT, EU): `checked` + `src` σε κάθε μπλοκ. Το build ελέγχει ότι δίνουν **ακριβώς** τα παλιά δεδομένα.
- **`region.js`**: `AlkyonRegion.resolve/current/need/guard`, event `alkyon-region`. Χώρα από το υπάρχον `AK.countryAt` (κανένας νέος πίνακας). `current`: GPS ψαριού → έξοδος → προφίλ. `need`: manifest + extends, έλεγχος hash. Shim: παλιά ids → `AlkyonPacks`.
- **Φύλακες νόμων** (`guard`): ανεπιβεβαίωτο hide/forceRelease/mustKill → warn · checked > 18 μήνες ή expires στο παρελθόν → info · ανεπιβεβαίωτο suppress → δεν ισχύει. Ελέγχθηκαν και στους 482 κανόνες.
- **Service worker**: γραμμή `const PACKS` από το index. Ενσωματωμένα CY, GR, ΕΕ, EU-MED. Άλλες χώρες με `?h=` στην αποθήκη `alkyon-region`, που δεν σβήνεται στις αναβαθμίσεις· το `region.js` σβήνει παλιά hash.
- **Λεκάνη ≠ περιοχή**: `regions.js` = λεκάνη (`basinAt`), `region.js` = χώρα/υπο-περιοχή.
- `tools/build-web.mjs`: τα packs από το index (όχι λίστα με το χέρι).

## Τι μένει ίδιο
Οθόνες, αποθηκευμένες τιμές, AlkyonScore/βάρη/Best Spots/ML. Golden CY/GR/νόμων ίδια (χωρίς δηλωμένη αλλαγή). «Τι νέο»: τίποτα για τον χρήστη (αόρατη αλλαγή).

## Tests
Unit 864/0 (νέο `region.test.mjs` 14). Browser τοπικά 129/0 (packs-a/b, νόμοι, law-tabs, offline, Οδηγός, pages). **Δηλωμένη αλλαγή:** `packs.test.mjs` λίστα sw.js (τα 7 παλιά ίδια + τα νέα ενσωματωμένα από το index).

## Lint (σημειώσεις, όχι σφάλματα)
- Κάρτες χωρίς δική τους πηγή (μόνο επίσημες σελίδες χώρας): HR «Protected areas», SI «Licence», SI «Catch limit», ES «Licence».
- `laws2-EU`: χωρίς ημερομηνία ελέγχου.
- Manifests χωρίς πηγή: AU, EG, ID, PH, TH (το πακέτο τους δεν έχει κανόνα με url).

## Τι ΔΕΝ υποστηρίζει ακόμα ο κώδικας (validate.py: 78 πακέτα, 482 κανόνες, 0 προβλήματα, 0 άγνωστα ids)
Καμία μηχανή κανόνων/καρτών ακόμα (→ `r-b`):
- ενέργειες: hide 93 · warn 170 · validate 55 · info 80 · forceRelease 36 · limit 41 · mustKill 6 · suppress 1
- `when`: type, card, tech, gear, species, geo (58 ids, + `not`), date, time:night, sunMarginMin, weekday, live, bait, notBait, rig, lure, hooks, lines, light, chum, scuba, deploy, platform, spot, fate, fishState, size, weightKg, resident, spearGun, tab
- `labels.local` (282 ids, 5 `card:`, 1 `@tab`), `types.seasonal` (4), presets, `noRulesBanner`, πεδία κανόνα `bag/size/target/lines/note`
- `existing-ids.json` είναι στιγμιότυπο· στο `r-b` να βγαίνει από το registry.
- Κανένα πακέτο δεν έχει ακόμα `emergency` (→ `r-sos`/`r-d`).

## Ανοιχτά
- Βάση: `fc-style` (sw.js) και `octo-gr` (laws-local) δεν είναι στο main· μετά το merge τους χρειάζεται rebase και `node tools/build-packs.mjs`.
- CY-N (Βόρεια Κύπρος) υπάρχει ως υπο-περιοχή χωρίς πολύγωνο· ενεργοποιείται στο `r-e`.
