# Alkyon · Handoff Κύριας → νέα Κύρια (16/12/2026 ~21:00)

**Κατάσταση:**
- main `d945791` = **1.14.302** (m-fcd-analysis).
- Play Internal 1014302 και Wear 10143021: «Available to internal testers».
- TestFlight: `ios.yml upload=true`, run 49875866840, βρήκε Mac και έτρεχε.
- Server: ίδιος με την 1.14.297 (edge-deploy `cd44623`).

## Διάβασε πρώτα
1. Μέρος Κ: `claude/alkyon-master-plan-final-2026-12-02.md` και η προσθήκη `claude/alkyon-part-k-addendum-d-2026-12-15-main.md` (ως **Κ1.189**).
2. Οι αναφορές της ημέρας:
   - `claude/alkyon-m-fcd-analysis-branch-report-2026-12-16.md`
   - `claude/alkyon-m-fcd-days-branch-report-2026-12-16.md`
3. Το brief `claude/alkyon-m-fc-design-brief-2026-12-16.md` (C1/C2/C3).

## Επόμενο
- **C2 `m-fcd-details`** πάνω στο main 1.14.302:
  - Οι καρτέλες της «Ανάλυσης» (Γιατί, Γραφήματα, Ώρες, Ακτή) βρίσκονται πλέον σε σελίδα πλήρους οθόνης (`anPaint` στο `v4/forecast-view.js`).
  - Γνωστό κενό: όταν η κάρτα «μετακινείται» στην επόμενη μέρα, οι καρτέλες Γιατί/Ακτή της σημερινής μέρας δείχνουν ό,τι υπάρχει στην κρυφή προβολή.
  - Πρώτα brief (τι υπάρχει / τι αλλάζει / τι μένει ίδιο) και αναμονή για «ναι».
- Μετά: C3 `m-fcd-species`, μετά Καν. (ΕΕ) 2026/2473.
- Ιδέες χωρίς απόφαση:
  - «Σύγκριση 7 ημερών» (Κ1.189)
  - «λιμάνι μου» με κατεύθυνση εισόδου
- Ανοιχτά:
  - διόρθωση του server `water-clarity` (κελιά ξηράς)
  - αιτία του `Page.goto` timeout στο CI
  - iOS: αν ξαναγίνει ακύρωση χωρίς Mac, πρόταση runner `macos-15-intel` (περιμένει απάντηση Dinos)

## Κανόνες δουλειάς (Dinos)
- Brief πριν από κάθε branch, μετά αναμονή για «ναι». Να λες αν είναι «το καλύτερο που γίνεται». Επιβεβαίωση της αιτίας στον κώδικα.
- Εικόνες πριν/μετά ΕΛ/EN σε 390 και 360 (`tools/preview/shot.py`· νέες σκηνές `fc-an-menu`, `fc-an-sun2`).
- ChatGPT πριν το push:
  - συζήτηση `6b222615-a7e4-83eb-b8da-31e6eb7b7a89`
  - εικόνες στο orphan branch `review-shots`, που σβήνεται μετά από τη σελίδα branches του GitHub
- Τοπικά μόνο τα τμήματα που αγγίζονται (`/tmp/sel.py REGEX` → `tests/_sel_run.py`, που δεν μπαίνει σε commit), μετά ένα CI χωρίς polling.
- Merge: unit tests στο `m-int-XXX` (έκδοση + «Τι νέο»), CI πράσινο, ff στο main. Μετά `android.yml track=none` → Play/Wear από τον built-in browser (Range fetch, git SHA-1, DataTransfer) και `ios.yml upload=true`.
- Server, SQL, λογαριασμοί, production: μόνο με εντολή. **Ποτέ force push** (εξαίρεση μόνο το `review-shots`). Ο Δείκτης δεν αλλάζει.
- Στο τέλος: αναφορά στο Project και ενημέρωση του Μέρους Κ.
