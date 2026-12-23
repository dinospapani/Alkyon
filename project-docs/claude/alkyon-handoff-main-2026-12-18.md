# Alkyon · Handoff για νέα Κύρια (18/12/2026 15:45)

Διάβασε πρώτα:
- Μέρος Κ: `claude/alkyon-part-k-addendum-d-2026-12-15-main.md`, τελευταία Κ1.205–Κ1.218.
- Πρωινή αναφορά: `claude/alkyon-night-report-2026-12-18.md`.

NOT VERIFIED ON REAL DEVICE σε όλα.

## Κατάσταση
- **main `0adc6d0` = 1.14.321** (repo `dinospapani/Alkyon`).
- Testers:
  - Play Internal **1014321**, Wear **10143211**.
  - TestFlight: δόθηκε η εντολή `ios.yml upload=true` για την 1.14.321. Να ελεγχθεί ότι ολοκληρώθηκε.
- **Server:**
  - Ο quick-processor τρέχει **`42c862c30f04`** (= `8840c28`, m-safety-server: περιθώριο 15′, ατομικό κλείδωμα, ένα μήνυμα). Rollback: sha `b874b55`.
  - Watch `ff8027c2730f`.
  - Το GitHub `safety.yml` τρέχει από το main (ίδιο κλείδωμα).
- Από χθες βράδυ μπήκαν:
  - 1.14.312 Φ3 αγκίστρια;
  - 313 store-guard;
  - 314 safety-ui;
  - 315 lure-more;
  - 316 τσάντες;
  - 317 tripstart-a (κάρτα ασφάλειας);
  - 318 ζωγραφιές 39 ειδών;
  - 319 «Τεχνική και εξοπλισμός» (β1);
  - 320 «Τι και πώς» / έλεγχος / Περισσότερα / γραμμή συνθηκών (β2);
  - 321 Σχέδιο εξόδου (m-plan-a).

## Εκκρεμούν από τον Dinos
1. **Δοκιμή ειδοποίησης καθυστέρησης με πραγματική επαφή.** Έξοδος με επιστροφή σε 5′, χωρίς τερματισμό. Αναμένονται ένα μήνυμα έναρξης και ένα μήνυμα καθυστέρησης στο +15′ με +20′. Δεν έχει γίνει ακόμα.
2. Δοκιμές στο κινητό: λίστα που στάλθηκε στη συνομιλία 18/12 15:35 (ασφάλεια, νέα φόρμα έναρξης, σχέδιο, τεχνητά, αποθήκευση, ζωγραφιές).
3. Πάροχος SMS (Twilio / Vonage) για το brief του SMS ως εφεδρεία. Κανόνες α–γ, πληρώνει το Alkyon.

## Επόμενα (σειρά)
0. **(Προστέθηκε 18:02, Dinos)** Τα εγκεκριμένα της 17/12 20:07 που έπεσαν από τη λίστα: `m-fcpoint` («Map point» → «Πρόγνωση · τοπωνύμιο», αριθμός Δείκτη, σύρσιμο) + `m-zone-details` (φεύγει το «From 1 May», φύλλο ζώνης, διακεκομμένη πάνω από στεριά). Prompts 1 και 3 στο `claude/alkyon-prompt-fcpoint-bestspots-2026-12-17.md`. Μετά η νέα Έναρξη: `claude/alkyon-m-tripstart-c-brief-2026-12-18.md`.
1. **`m-plan-b` · Σενάρια.** Εγκρίθηκε με το brief `claude/alkyon-m-plan-brief-2026-12-18.md` («Ναι» 13:55), οπότε ξεκινά χωρίς νέο brief.
   - «Κράτησέ το ως σενάριο» στο σχέδιο, με αυτόματο όνομα «Τεχνική · Τόπος» και μετονομασία.
   - Πρόταση **μία φορά** μετά τη 2η όμοια έξοδο.
   - Ρυθμίσεις › Σενάρια (αλλαγή/διαγραφή).
   - «Ενημέρωση σεναρίου;» όταν αλλάζει το σχέδιο, ποτέ σιωπηλά.
   - Τοπικά και στο αντίγραφο ασφαλείας (`SETK` του tackle-core/backup).
   - **Ποτέ** επαφή, όρια, ώρα ή μέρα.
   - Θα γίνει 1.14.322.
2. **`m-plan-c` · server:** πρωινή push στην ώρα ξυπνήματος με την τελευταία πρόγνωση, που αντικαθιστά την παλιά. Hysteresis. «Φύγε… γύρνα ως…». Dedupe τοπικής/push.
   - Αλλαγή μόνο στον quick-processor, χωρίς SQL/cron. **Brief + «ναι» για deploy.**
   - Τα `planeve/planam/planx` υπάρχουν ήδη. Ο client στέλνει μόνο `B.plans.pub()` (date/id/name/lat/lon/t). Για το c θα χρειαστεί και το `dep`.
3. Ο Dinos διαλέγει ανάμεσα σε: **Παλέτα A+** (`claude/alkyon-palette-proposals-2026-12-17.md`, Φάση 6, νέο token κινδύνου, σκληρογραμμένα → tokens), **Καν. (ΕΕ) 2026/2473** (`claude/alkyon-reg-2026-2473-research-2026-12-16.md`).
4. Μικρά:
   - σβήσιμο branch `review-shots` (built-in browser, σελίδα branches);
   - κουμπί ξυπνητηριού Android (native, ACTION_SET_ALARM);
   - «εξοπλισμός k/M» στη γραμμή ελέγχου;
   - φύλλο «Άλλο είδος» με ζωγραφιές.

## Κανόνες (ίδιοι)
- brief + «ναι» πριν από κάθε branch.
- Εικόνες πριν/μετά και μικρή γνώμη ChatGPT ανά κάρτα. Συζήτηση «Review Alkyon Screen» https://chatgpt.com/c/6b241dfd-10c4-83eb-b6ef-17c7dbfe6832, σε Claude in Chrome. Το πεδίο είναι `[contenteditable=true]` + `execCommand('insertText')` + κουμπί με aria-label «Send». Οι εικόνες πάνε μέσω του orphan branch `review-shots` (worktree `/tmp/rs`) και raw URL.
- Ο Δείκτης δεν αλλάζει ποτέ. Γράμματα ≥ 12 px (νέα ≥ 13), αφή ≥ 44 px.
- Ένα CI ανά branch. Merge + testers όταν το CI είναι πράσινο (μόνιμη έγκριση).
- Server deploy/SQL/cron/push: **ρώτα πρώτα**. **Ποτέ force push**: όταν χρειαστεί rebase, νέο όνομα branch.
- Όχι αιτήματα που περιμένουν απάντηση (π.χ. πρόσβαση σε φάκελο) όσο κοιμάται ο Dinos.

## Τεχνικά (workspace)
- `add_repo dinospapani/Alkyon access=push`, κλωνοποίηση στο `/home/claude/alkyon`.
- `/home/claude/scripts/sel.py "REGEX"` γράφει `tests/_sel_run.py` (ενότητες του run.py). Δεν μπαίνει στο git.
  - Εξαρτήσεις: `_png` (ενότητα «1.9.8: ραντάρ»), `_mscan` (phase-i-map), `_wxS` (m-fc-wx1).
- Unit: `node --test tests/unit/*.test.mjs` (1068). Server: `node tests/server.mjs` (182).
- **`gh workflow run` δεν δουλεύει** (GraphQL κλειστό). Χρησιμοποίησε `gh api -X POST repos/dinospapani/Alkyon/actions/workflows/<f>/dispatches -f ref=main -f 'inputs[track]=none'` (android) / `-f 'inputs[upload]=true'` (ios).
  - Μετά το push στο main, **ακύρωσε τα push runs** android/ios, γιατί το concurrency ακυρώνει το dispatch.
- AAB: `git fetch origin +play-aab:refs/remotes/origin/play-aab` (με **+**, γιατί γίνεται forced update).
- Play upload (built-in browser):
  - `…/tracks/internal-testing` → «Create new release» → JS fetch από raw.githubusercontent σε κομμάτια 4 MiB → έλεγχος git blob SHA-1 → DataTransfer στο `input[type=file]`.
  - Σημειώσεις `<en-US>…</en-US><el-GR>…</el-GR>` με native setter.
  - Next → «Save and publish» → το 2ο κουμπί του διαλόγου.
  - Wear: `…/tracks/4698927138540897433`.
  - Συσκευές: Phone 12.726, Wear 82.
- Edge deploy: `gh api … edge-deploy.yml/dispatches -f 'inputs[target]=quick-processor' -f 'inputs[sha]=<full sha>'`. Μόνο με «ναι».
- Ζωγραφιές ειδών: `tools/sp-art/mksp.py in.png out.webp [g|m]` → `img/sp/<latin>.webp` + κλειδί στο `SPK` (`v4/log-view.js`). Λήψεις του Chrome: `C:\Users\dinos\Downloads` (πρόσβαση ανάγνωσης δόθηκε).
- Νέα API: `B.lureStartBlock(init)` με `peek/setTech/sum/setNames/boxNames`, `B.lureTripTech`, `B.crossFc.peek`, `B.meWxPeek`, `B.offline.precheckLink(fn,{compact})`, `B.plans.pub`, `B.planSheet/planCard/planStart/planSched` (`v4/plan.js`), `B.tripStart({plan})`.
