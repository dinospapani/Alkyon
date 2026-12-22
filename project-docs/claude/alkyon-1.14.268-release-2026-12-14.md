# Alkyon 1.14.268 — κυκλοφορία στους testers (14/12/2026)

**Εντολές Dinos:** 14/12 03:54 «Ναι» (ένωση, Cloudflare, testers) · 06:41 «Ναι» (ξανατρέξιμο κομματιών 0 και 2 μετά τις 07:00).

## Περιεχόμενο
Main `b9401d56` = merge του `rel268` (`d7c9c5b`). Περιέχει:
- cyzones 1.14.265
- depth 1.14.266
- routefix 1.14.267
- sect-fix 1.14.268
- τις διορθώσεις των agents 14/12 03:02

Στην ένωση:
- Η ακτή στα πρώτα 5 m δεν μετρά στο «Καλύτερα».
- Δηλωμένη αλλαγή test: οι έλεγχοι sect-aim τρέχουν χωρίς `coast/`.

## Έλεγχοι
- CI rel268 49198144315 ✅ όλα, σε 3 προσπάθειες:
  - κομμάτι 0: το 1.11.6 πέφτει πριν τις 06:00 UTC (γνωστό)
  - κομμάτι 2: timeout φόρτωσης σελίδας· τοπικά 558/0
- Unit 844/0.
- Τοπικά ενότητες Τομής/διαδρομής/ζωνών/βάθους 366/0.

## Ανέβηκαν
- Play Internal **1014268**.
- Wear OS **10142681**.
- AAB από play-aab `05dc26c6`, blob SHA-1 επιβεβαιωμένο:
  - alkyon `daf0d763`
  - wear `6a4d3366`
- iOS build 49229266885 ✅, ανέβηκε στο TestFlight.
  - **What to Test όχι**: το ASC απαντά 401, θέλει σύνδεση από τον Dinos.
- Cloudflare:
  - Worker `alkyon-depth` στο `alkyonfishing.com/depth/*` (deploy 49228107831). Το bucket υπήρχε ήδη.
  - Πρώτο ανέβασμα πακέτων 49228217688 ✅, index `made` 2026-12-14T05:56Z.
  - Περιλαμβάνει το commit «depth-probe: αποτελέσματα» (81 νέα κελιά SDB Ελλάδας).
  - `live.json` στο sdb-world (`dd46acb`): cy, gr, pack_cy/gr/medc/mede/medw/world, uploaded.
  - Το `index.json` απαντά 200.
- Web: ανεβαίνει μόνο του μετά τα tests του main (έτρεχαν).

## Δεν έγιναν
- What to Test (TestFlight 1014262, 1014264, 1014268).
- Closed-Alpha: μόνο με εντολή.
- Κ2: έλεγχος σε κινητό.
- Αρχεία ΤΚΧ (SQL/bucket): περιμένει «ναι».

NOT VERIFIED ON REAL DEVICE.
