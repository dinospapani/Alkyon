# Alkyon · Συγκεντρωτική αναφορά: τεχνητά Φάση 2/3α, σημεία ανά είδος, οθόνη κλειδώματος, ρολόι (29/11/2026)

Ξεκίνησε από το main ef49183 (1.14.107). Κάθε branch είναι πάνω στο προηγούμενο. **Κανένα merge, deploy ή upload.**

## Branches

| # | Branch | Commit | CI | Αναφορά |
|---|---|---|---|---|
| 1 | `lure-phase2` | d77242d | ✅ Alkyon tests | `claude/alkyon-lure-phase2-branch-report.md` |
| 2 | `lure-phase3a` | 1c832b6 | ✅ Alkyon tests | `claude/alkyon-lure-phase3a-branch-report.md` |
| 3 | `species-spots` | 5fda0ca | ✅ Alkyon tests | `claude/alkyon-species-spots-branch-report.md` |
| 4 | `lock-actions` ⛔ | f541f60 | ✅ Alkyon tests · ✅ native build check | `claude/alkyon-lock-watch-branch-report.md` |
| 5 | `watch-lure` ⛔ | ebe80d7 | ✅ Alkyon tests (το f6062f9 είχε ❌ σε ένα unit test, διορθώθηκε) · ✅ native build check | `claude/alkyon-lock-watch-branch-report.md` |

Προτάσεις χωρίς υλοποίηση: `claude/alkyon-lure-proposals-2026-11-29.md`

Unit tests 285/285 και όλα τα browser tests πράσινα. Κανένα test δεν χαλάρωσε. Ένα test του lure-phase3a («καμία αλλαγή ρολογιού σε αυτό το branch») ίσχυε μόνο για εκείνο το branch. Στο watch-lure έγινε έλεγχος ότι το `lure-adv.js` δεν αγγίζει ρολόι ή οθόνη κλειδώματος.

## Τι θέλει την έγκρισή σου
1. **Merge 1–3** (μόνο web, χωρίς server): κανονικό merge, deploy ιστοσελίδας από το CI.
2. **ΣΤΟΠ, νέες πηγές δεδομένων** (Posidonia Κύπρου, EUSeaMap, ναυάγια UKHO): πίνακας με άδειες στην αναφορά species-spots. Δεν προστέθηκε τίποτα.
3. **`lock-actions`:** το merge στο main **ανεβάζει αυτόματα στο Play internal** (`android.yml`) και ξεκινά iOS build (`ios.yml`).
4. **`watch-lure`:** deploy της function `watch`, και merge (ίδιο αυτόματο upload Android/Wear). Χωριστά iOS upload και Garmin (ο κώδικας Garmin δεν είναι στο repo).
5. **Συγκέντρωση χρήσης τεχνητών, νέα δεδομένα στα ανώνυμα, κοινό κουτί με φίλους:** μόνο προτάσεις με κείμενα συναίνεσης.
6. **Ευρήματα κοινότητας και ειδοποίηση εποχής:** κλειδωμένα μέχρι 150 / 10 / 30.

## Προτεινόμενη σειρά merge
1. `lure-phase2` → 2. `lure-phase3a` → 3. `species-spots`: μαζί ή ένα-ένα, όλα μόνο web. Ένα νέο NEWS «1.14.108» τα περιγράφει· η έκδοση ανεβαίνει στο merge, όπως πάντα.
4. `lock-actions`: μόνο όταν θέλεις νέο build για testers.
5. `watch-lure`: μαζί με νέα builds ρολογιών και deploy της `watch`.

## Δεν ελέγχθηκε σε πραγματική συσκευή
- Ειδοποιήσεις φωτός και «χωρίς τσίμπημα» με σβηστή οθόνη (τρέχουν όσο ζει η εφαρμογή).
- Φωνή «άλλαξα ροζ» και μέτρηση ως τον βυθό σε κινητό/Bluetooth.
- Αναγνώριση τεχνητού σε πραγματικές φωτογραφίες.
- Ζωγραφική βιοτόπου σε αργό κινητό.
- Κουμπιά οθόνης κλειδώματος (Android 14/15, iPhone).
- Ρολόγια Apple Watch / Wear OS.

## Κανόνες που τηρήθηκαν
- Ο AlkyonScore, οι λόγοι, ο βαθμός τόπου και η σειρά των Καλύτερων σημείων, οι υπάρχουσες ειδοποιήσεις, το ML και το SPKB δεν άλλαξαν. Unit tests τα ελέγχουν.
- Ο φίλος δεν βλέπει τίποτα νέο: SQL test για `clr`, φως βάρκας, δοκιμή· εγγραφές `wact` εκτός κανόνων φίλων.
- Ψαροντούφεκο χωρίς τεχνητά· δίχτυα, παραγάδια και ζεμπίλια εκτός μάθησης· η νύχτα δεν είναι «δεν ψαρεύεται».
- `help.js` (Τι νέο, Πώς δουλεύει) και `notif-i18n.js`, ελληνικά και αγγλικά, με tests για 0 ελληνικά στην αγγλική οθόνη.
