# Alkyon · Σχέδιο 1.14.115 (Dinos 1/12/2026: «Ναι συμφωνώ… μετά τα κάνουμε όλα μαζί») — κατάσταση 1/12 ~14:40

Βάση όλων των branches: main `ba2056b` (1.14.114). Merge / έκδοση / upload μόνο με χωριστή έγκριση Dinos. Όλα τα κείμενα ΕΛ/EN.

## Έτοιμα branches (push ✓, ΣΤΟΠ πριν το merge)
| Branch | Commit | CI | Τι κάνει | Αναφορά |
|---|---|---|---|---|
| `tackle-browse` | `9c2baa2` | ✓ 760/0 | Περιήγηση βιβλιοθήκης (κατηγορίες, φίλτρα, κάρτες) | `claude/alkyon-tackle-browse-branch-report.md` |
| `cross-longpress` | `b6b22ae` | ✓ 762/0 | Σταυρός πάντα ορατός (iPhone + Android, διακόπτης στο «Εμφάνιση») + παρατεταμένο πάτημα iPhone | `claude/alkyon-cross-longpress-branch-report.md` |
| `zone-rules` | `8f17088` | ✓ 760/0 | Απαγορεύσεις ανά εποχή/τρόπο (Λάρα), εποχικές, ψαροντούφεκο | `claude/alkyon-zone-rules-branch-report.md` |
| `suggest-lists` | `df53c2e` | ✓ 760/0 | Προτάσεις κάτω από το πεδίο (όλα τα datalist) | `claude/alkyon-suggest-lists-branch-report.md` |
| `misaki-full` | `5eb6b8f` | ✓ 758/0 | Misaki +15 (γραμμές χρωμάτων, αξεσουάρ), κωδικοί/χρώματα· σύνολο 46 | το commit message |
| `dtd-colours` | `df6bbab` | ✓ 760/0 | Φωτογραφία ανά χρώμα DTD (275 εικόνες, 609 μοντέλα) + επιλογή χρώματος στη φόρμα | `claude/alkyon-dtd-colours-branch-report.md` |
| `tour-depth` | `555aaa2` | ✓ 760/0 | Καλωσόρισμα σε φωτεινή εμφάνιση (iPhone) + χρώματα βάθους από WMTS (γρήγορα) | `claude/alkyon-tour-depth-branch-report.md` |
| `tackle-suggest` | `79c0e09` | ✓ 761/0 + SQL ✓ | Βήμα 5: «Πρότεινέ το για τη βιβλιοθήκη» με έγκριση διαχειριστή | `claude/alkyon-tackle-suggest-branch-report.md` |
| `no-select` | `eb0e266` | τρέχει | Χωρίς «Αντιγραφή» / «Copy · Select all» στο παρατεταμένο πάτημα σε χάρτη και οθόνη εξόδου | το commit message |
| `trip-one` (chat Garmin) | `cadd02a` | ✓ | Μία έξοδος από κινητό και ρολόι· απόφαση Dinos: στο ίδιο κοινό merge | `claude/alkyon-trip-one-branch-report.md` |

**Κοινό merge (rel115):**
- Συγκρούσεις που περιμένουμε:
  - `tests/run.py`: όλα προσθέτουν ελέγχους πριν το «# 29/11»· κρατάμε όλους.
  - `v4/help.js` (Πώς δουλεύει).
  - `v4/log.css` και `v4/tackle-view.js` (dtd-colours, tackle-suggest, tackle-browse: διαφορετικά σημεία).
  - `v4/map.css` (cross-longpress, no-select).
- Τα `cross-longpress`, `zone-rules` και `tour-depth` αλλάζουν το `map-view.js`, σε διαφορετικά σημεία.
- Τα `misaki-full` και `dtd-colours` αλλάζουν τα `tackle-lib-*.js`: μετά το merge τρέχουμε `node tools/build-tackle-lib.mjs`.
- **SQL:** το `sql/2026-12-01-tackle-suggest.sql` πρέπει να τρέξει στο Supabase (με έγκριση Dinos).
- **watch:** η v36 έγινε deploy από το `trip-one`. Κάθε επόμενο deploy της πρέπει να γίνει από main που περιέχει το `trip-one`.
- Γραμμές «Τι νέο» ΕΛ/EN: στις αναφορές κάθε branch.

## Δεν χρειάζονται merge (έλεγχος 1/12)
- `wind-data`, `radar-data`, `play-aab`: αυτόματα (δεδομένα / AAB).
- `ml-data-1.14.93`, `ml-contrib-send`: το περιεχόμενο υπάρχει ήδη στο main.
- `home-live`: πρωτότυπο 28/11, μόνο αν το ζητήσει ο Dinos.
- `watch-shots`, `watch-video`, `mockup-relief`, `dinospapani-patch-1`: παλιά προσωρινά.

## Ανοιχτό
- Μπάρα «New version … from Google Play»: ο Dinos έστειλε screenshots (1.14.110, 1.14.104). Ρώτησα τι ακριβώς τον ενοχλεί.
  - Στον browser φαίνεται κανονική (14 px).
  - Βρέθηκε ότι τα μηνύματα (toast) βγαίνουν στο ίδιο σημείο και τη σκεπάζουν.

## Επόμενα
1. Βήμα 6: έλεγχος «τι δεν δουλεύει παγκόσμια».
2. Κοινό merge 1.14.115 + SQL tackle-suggest, μόνο με εντολή «κάνε το merge».

## Αρχεία στο PC
Ο Dinos σύνδεσε το `D:\Alkyon\Downloads` στη συζήτηση 1/12. Εκεί υπάρχουν:
- `DTD_2026.pdf`
- `catalogues\Artfishing-ecommerce files\Yuki-Fishus\catalogues\Misaki-2027.pdf` (12 σελ.), `yuki-2027-web.pdf`, `FISHUS-LURES 2027-web.pdf`
- `Misaki.zip` (1 GB, φωτογραφίες ArtFishing· **όχι χωρίς γραπτή άδεια**)
