# Alkyon · Παράδοση Κύριας 16/12/2026 07:15 → νέα συνομιλία
Διάβασε: αυτό, `claude/alkyon-part-k-addendum-d-2026-12-15-main.md` (Κ1.169–Κ1.173), `claude/alkyon-prompt-map-topcard-timestrip-2026-12-16.md`, `claude/alkyon-map-timebar-brief-2026-12-16.md`.

## Κατάσταση
- **main = 1.14.294 `ad71203`** (m-zones-fix). Πριν: 1.14.293 `ab76d90` (r-a2 + m-old-cond-miss) σε Play 1014293 / Wear 10142931 / TestFlight ✅. 1.14.294: **Play 1014294 + Wear 10142941 + TestFlight ✅ (07:55–07:57)**. Μετά από κάθε merge: `android.yml track=none` με το χέρι (το Android του push δεν βγάζει AAB για το Play).
- **Επόμενο: Branch 1 `m-topcard`** — ο Dinos είπε «Οκ» στο brief (07:12, βλ. Κ1.173). Ξεκίνα πάνω στο main 1.14.294 χωρίς νέο brief· εικόνες πριν/μετά (ΕΛ/EN, 384×832 + 360×780, Android 48 px) + ChatGPT για την κάρτα **πριν το push**. Μετά Branch 2 `m-topcard-trip` με δικό του brief.
- Σειρά μετά: `m-layers-menu` (brief `claude/alkyon-m-layers-menu-brief-2026-12-16.md`, να ελεγχθεί με τη νέα κάρτα) → `m-fc-fix` (brief `claude/alkyon-m-fc-fix-brief-2026-12-16.md`, περιμένει «ναι») → `m-fc-fish` → `m-fc-design` → Καν. (ΕΕ) 2026/2473.
- **Project σχεδόν γεμάτο:** στην αρχή σβήσε (με «ναι» που υπάρχει, 16/12 07:06) τις σημειώσεις `claude/alkyon-1.9.10.md` … `claude/alkyon-1.10.13-sounder-files.md` (~75) **πρώτα αντίγραφο** στο `D:\Alkyon\Project backup\` (φάκελος με άδεια μέσω device_request_folder_access· commit με device_commit_files από `/mnt/user-data/outputs/backup/`). Subagent δεν έχει εργαλείο Projects.

## Εργαλεία
- Repo: `add_repo` (push) → clone `/home/claude/alkyon` (shallow). Push `git -c push.negotiate=true push`. Διαγραφή branch: όχι από proxy (403) → built-in browser github.com/…/branches.
- Επιλογή ενοτήτων run.py: script με `tests/shard.py plan()` (βλ. `/home/claude/scripts/sel.py` στην παλιά συνομιλία: κρατά common+summary+ομάδες που ταιριάζουν σε regex). Τρέχε με `TZ=UTC` για να πιάνεις λάθη ώρας.
- Screenshots χάρτη: Playwright με hook στο `window.L` setter (`L.Map.addInitHook → window.__map`), φόντο `coast_cy.geojson`, πλακίδια μπλοκαρισμένα.
- ChatGPT: built-in browser, chatgpt.com· οι εικόνες δεν ανεβαίνουν με fetch (CSP) → προσωρινό branch με PNG + raw URL στο μήνυμα, μετά σβήσιμο.
