# Alkyon 1.14.222 — κυκλοφορία στους testers (9/12/2026)

**Εντολή Dinos 9/12 12:51:** «Ναι, merge και ανέβασμα» · λίστα ΤΚΧ «Internal testers, όλοι».

## Τι μπήκε (main `68e5062`, merge του `dls-data`)
- **1.14.218 `wreck-warn` (για όλους, παντού):** ναυάγια > 10 m χωρίς ⚠ και χωρίς συναγερμό πορείας· ναυάγιο χωρίς βάθος ⚠ «άγνωστο βάθος» · «Τομή βυθού» στο «Σε αυτό το σημείο».
- **1.14.219 `gibs` (για όλους):** Θάλασσα › Δορυφόρος (χθες, VIIRS NOAA-20), Νερό vs κανονικό (MUR), Τροφή (NASA)· Νερό › Δορυφόρος εκτός Μεσογείου από MUR · privacy/πηγές.
- **1.14.220–222 ΤΚΧ (κρυφά: admin + 35 testers):** Α τοπωνύμια θάλασσας · Β απαγορεύσεις/περιορισμοί αλιείας (ProtectedSeas κρυφό στην Κύπρο) · Γ καλύτερη πηγή βάθους ανά ζώνη + 1.695 βράχοι.
- Λίστα testers ΤΚΧ (`v4/data/dls-testers.json`): 35 κωδικοί (8 χαρακτήρες), όλοι οι λογαριασμοί εκτός από τον λογαριασμό ελέγχου stores (alkyonfishingappreview). Στο repo μόνο κωδικοί, όχι email. Ανάγνωση `auth.users` (email + id) με άδεια Dinos 12:51.
- Email άδειας ΤΚΧ: **στάλθηκε από τον Dinos 9/12** — περιμένουμε γραπτή απάντηση· ως τότε όλα τα ΤΚΧ κρυφά.

## Έλεγχοι
- CI `dls-data` ✅ (48285510041) · CI main ✅ · τοπικά 263 ok / 0 fail.
- Web: Cloudflare ✅ (48292068072), GitHub Pages ✅.

## Stores
- **Play Internal 1014222** (AAB SHA-1 git blob `ebbe713…` ✓) — Available to internal testers.
- **Wear OS Internal 10142221** (`5e36348…` ✓).
- **TestFlight 1014222.226** (VALID· What to Test ΕΛ/EN ✓, run 48288991307).

NOT VERIFIED ON REAL DEVICE.
