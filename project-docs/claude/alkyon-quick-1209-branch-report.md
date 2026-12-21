# Αναφορά branch `quick-1209` 1.14.224 (Πακέτο 1 · 9/12/2026)

**Εντολή:** Dinos 9/12 14:16 (πακέτα από `claude/alkyon-briefs-all-2026-12-09.md`). Commit `4c54898`, πάνω στο `section-land` 1.14.223 (στοίβα, χωρίς merge).

## 1α. Επιστροφή στην εφαρμογή
- `v4/shell.js`: κρατά `B.lastOpen` = το `alkyon-v4-last` όπως ήταν στο άνοιγμα (πριν το ξαναγράψει scroll/επαναφορά).
- `v4/start-pick.js`: `recentCold()` → ψυχρή εκκίνηση < 3 ώρες από το τελευταίο άνοιγμα **και** ίδια μέρα → χωρίς «Πού ψαρεύεις σήμερα;» (`cover(false)` + `hcTry`). Χωρίς ιστορικό / ≥ 3 ώρες / νέα μέρα → όπως πριν. `B.freshStart`/`B.resumeTo` αμετάβλητα· ενεργή έξοδος ποτέ· καλωσόρισμα νέου χρήστη αμετάβλητο.
- `v4/index.html` inline: ίδιος έλεγχος, ώστε να μη μπαίνει η κάλυψη `pre-pick` (δεν αναβοσβήνει).
- Android `styles.xml`: `windowSplashScreenBackground #06171F`, `postSplashScreenTheme @style/AppTheme.NoActionBar` (το εικονίδιο ως έχει). Δεν υπάρχει `values-night`. Το `@drawable/splash` έχει ήδη σκούρο φόντο. iOS LaunchScreen ήδη σκούρο (#06171F). **Θέλει νέο build Android.**

## 1β. Λαβή Τομής
- Επιλογή: **μοτίβο pin-hold** — `draggable:false`, δικό μας σύρσιμο με pointer events (+ touchstart για να μη φτάνει στο tapZoom), `containerPointToLatLng` → `bearing` → `setBrg(…,true)`.
- `map.dragging.disable()` στην αρχή· `enable()` στο pointerup/cancel/touchend **και** όταν κλείνει η Τομή στη μέση (`close()` → `mk.hdOff`). `.schd{touch-action:none}`.
- Η λαβή ακολουθεί την άκρη της γραμμής κατά το σύρσιμο.

## Tests
Νέα ενότητα `quick-1209` ΕΛ/EN: −10′ χωρίς ερώτηση/κάλυψη · −4 ώρες ρωτά · χωρίς ιστορικό ρωτά · 23:50→00:10 ρωτά · ενεργή έξοδος ποτέ · σύρσιμο λαβής: κέντρο ίδιο, κατεύθυνση αλλάζει, dragging κλειστό/ανοιχτό · κλείσιμο στη μέση → dragging ανοιχτό. Regressions (start-pick, καλωσόρισμα, resume-view, offline, Αρχική, Τομή, dls-data): 364 ok / 0 fail. Unit: μόνο το γνωστό τοπικό `spot-best-time`. Καμία αλλαγή υπάρχοντος test. CI: τρέχει στο push (μαζί με native build check).

## Συσκευή Dinos (NOT VERIFIED ON REAL DEVICE)
- Android: άνοιξε βαριά εφαρμογή, γύρνα → σκούρα splash, καμία ερώτηση, ίδια σελίδα.
- Android: σύρε την πορτοκαλί λαβή → ο χάρτης δεν κινείται· σύρε τον χάρτη αλλού → κινείται.
