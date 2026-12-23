# Alkyon · Handoff Κύριας · 20/12/2026 19:05 → νέα Κύρια για `m-fishctx-boats`

Αυτή η συνομιλία μεγάλωσε (συμπιέστηκε). Η νέα Κύρια ξεκινά από εδώ. NOT VERIFIED ON REAL DEVICE.

## Κατάσταση
- **main `a951b0e` = 1.14.339** (m-fishctx-catch α+β+γ). Testers ✅: Play Internal 1014339 + Wear 10143391 («Latest release» ελεγμένο), TestFlight «Upload succeeded».
- Ίδια μέρα: 1.14.337 (Ψάρεμα στο «Ψάρι», Ποτάμι), 1.14.338 (Εξοπλισμός m-tk-form Α), m-v4-close (3β: `/account`, «Σύντομα», Cloudflare Access στο `/v4` μόνο `info@alkyonfishing.com`, bypass `/v4/data` + `/v4/fonts`), m-fishctx-grace (SQL + edge-deploy quick-processor).
- **Κύμα:** `m-wave-1b` σε σειρά για ff στο main ~19:40 (μην κάνεις ff πριν· δες file map).

## Επόμενο (εγκεκριμένο)
**`m-fishctx-boats`** — brief `claude/alkyon-m-fishctx-boats-brief-2026-12-20.md`. **Dinos 19:03 «Συμφωνώ»** στο brief **και** στην πρόταση ασφάλειας: μέσα σε ενεργή έξοδο, αλλαγή ★ ή ορίων ισχύει αμέσως **μόνο αν είναι αυστηρότερη**· αλλιώς «Ισχύει από την επόμενη έξοδο».
- Ξεκίνα από το τρέχον main (μετά το ff του `m-wave-1b`).
- Πριν το push: εικόνες πριν/μετά ΕΛ/EN 390+360 στον Dinos + έλεγχος ChatGPT.

## Κανόνες που ισχύουν (σύντομα)
- Χάρτης αρχείων `claude/alkyon-file-owners.md`: διάβασε πριν το branch, ενημέρωσε όταν ανοίγει/κλείνει. Κοινά: `tests/run.py` (μόνο δικές σου ενότητες), έκδοση/help/sw.js (μία συνομιλία τη φορά), workflows (Κύρια).
- **Ανέβασμα στους testers:** το `android.yml` ΔΕΝ ανεβάζει (κενό `PLAY_SERVICE_ACCOUNT_JSON`). Χειροκίνητα από `play-aab` στο Play Console (κινητό + Wear), έλεγχος «Latest release», μετά TestFlight. Μόνο μετά λέμε «στάλθηκε» (Dinos 16:57).
- Πράσινο CI = merge + testers. Server/SQL/cron/deploy/Cloudflare: πρώτα ακριβώς τι θα τρέξει + «ναι». Ποτέ force push. Ο Δείκτης δεν αλλάζει. Κάθε απάντηση τελειώνει με ▶ ΤΩΡΑ ΑΠΟ ΣΕΝΑ / ΕΠΟΜΕΝΟ / ΣΕ ΑΝΑΜΟΝΗ / ΠΑΡΑΛΛΗΛΑ.
- `Page.goto` timeout στο #map = γνωστό flaky → rerun του κομματιού. Το `m-ci-pw` (Playwright 1.63) πέρασε χωρίς αυτό· merge μόνο με εντολή Dinos.

## Ανοιχτά / εκκρεμή
- `m-ci-pw` (merge με εντολή) · σημείο 2 του m-ci-speed (λιγότερα goto).
- Δεδομένα ανέμου: το GitHub έχασε 2 προγραμματισμένα runs (20/12 08:41, 11:41) → τρέχτηκε με το χέρι. Πρόταση: χρονισμός εκτός GitHub (Cloudflare/pg_cron), μόνο με «ναι».
- `dinospapani.github.io/Alkyon/v4/` μένει ανοιχτό (GitHub Pages) — για αργότερα.
- Μέρος Κ: να προστεθούν Κ1.235+ για τα σημερινά (grace deploy, 3β, Access, 1.14.337/339, κανόνας Play).
