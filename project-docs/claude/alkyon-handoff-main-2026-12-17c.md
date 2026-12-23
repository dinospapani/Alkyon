# Alkyon · Handoff Κύριας · 17/12/2026 14:25

Συνέχεια του `claude/alkyon-handoff-main-2026-12-17b.md`. Όλο το ιστορικό είναι στο Μέρος Κ: `claude/alkyon-part-k-addendum-d-2026-12-15-main.md`, ως το **Κ1.196**.

## Κατάσταση
- **main `3cf300c` = 1.14.307** (`m-sp-names` + `m-fc-wx1`).
  - Play Internal 1014307 και Wear 10143071 «Available to internal testers».
  - TestFlight 1014307.305.
- **Server:** quick-processor `171b0f67bb78` και watch `ff8027c2730f` τρέχουν το `3cf300c`. Rollback: sha `ed72252`.
- Branch `review-shots`: σβησμένο.
- Branch reports σήμερα: `m-crossbar`, `m-sp-names`, `m-fc-wx1`. NOT VERIFIED ON REAL DEVICE.

## Επόμενο
**`m-fc-wx2`.** Brief: `claude/alkyon-m-fc-wx2-brief-2026-12-17.md`. **Περιμένει «ναι» του Dinos.**

Μετά, με brief και «ναι» για το καθένα:
1. `m-fcplace-pin` — `claude/alkyon-m-fcplace-pin-brief-2026-12-17.md`
2. tripstart Βήμα 0 (χωρίς κώδικα) — `claude/alkyon-prompt-tripstart-plan-2026-12-17.md`
3. `m-lure-form` σε φάσεις — `claude/alkyon-m-lure-form-brief-2026-12-17.md`
4. `m-tripstart`, μετά `m-plan` (θέλει server/cron → ρωτάω πρώτα)

Πιο μετά: Καν. (ΕΕ) 2026/2473, «Σύγκριση 7 ημερών», «λιμάνι μου».

## Κανόνες (ίδιοι)
- **Πριν από κάθε branch:** brief, μετά «ναι». Η αιτία επιβεβαιώνεται στον κώδικα.
- **Εικόνες:** πριν/μετά ΕΛ/EN σε 390 και 360.
- **ChatGPT πριν το push:**
  - συνομιλία `6b222615-a7e4-83eb-b8da-31e6eb7b7a89`, στον built-in browser;
  - οι εικόνες σε orphan branch `review-shots`, με raw links;
  - μετά το σβήνω από τη σελίδα branches του GitHub (το proxy αρνείται τη διαγραφή).
- **Δεν αλλάζει ποτέ:** ο Δείκτης. Γράμματα ≥ 12 px στο `refine.css` (κανόνας Γ+).
- **Tests:** τοπικά μόνο οι σχετικές ενότητες με `/home/claude/scripts/sel.py REPO REGEX`. Ένα CI, χωρίς συχνό έλεγχο. Το `Page.goto` timeout είναι γνωστό flaky → rerun του κομματιού.
- **Πράσινο CI = μόνιμη έγκριση για merge + testers:**
  1. `m-int-XXX`: έκδοση σε `version.js` + `v4/sw.js`, «Τι νέο» ΕΛ/EN στο `v4/help.js` (γραμμή ` ['1.14.XXX',[T(...)]],` πάνω από την προηγούμενη).
  2. Όλα τα unit tests και πράσινο CI.
  3. Push `3cf300c`-style ως ff στο main.
- **Ανέβασμα στους testers:**
  - `android.yml track=none`, μετά Play: `play.google.com/console/u/0/developers/5988188764883286469/app/4975505539623531764/tracks/internal-testing` › Create new release.
    - AAB από raw.githubusercontent (`<sha play-aab>/alkyon.aab`) σε Range 4 MiB, έλεγχος git blob SHA-1, DataTransfer στο `input[accept*=.aab]`.
    - Σημειώσεις `<en-US>…</en-US><el-GR>…</el-GR>` (native setter + input), Next, «Save and publish» και επιβεβαίωση στον διάλογο.
    - Wear: μενού form factor › «Wear OS only», ίδια βήματα με το `alkyon-wear.aab`.
  - `ios.yml upload=true` → «Upload succeeded».
- **Server, SQL, λογαριασμοί, production: μόνο με εντολή.**
  - `edge-deploy.yml` (target both, sha) **μετά** το πράσινο tests του main.
- **Ποτέ force push** (εξαίρεση μόνο το `review-shots`).
- **Git και gh:**
  - push με `git -c push.negotiate=true push`;
  - `gh` με `env -u GH_TOKEN ... -R dinospapani/Alkyon`;
  - το repo κλωνοποιείται στο `/home/claude/alkyon`.
- **Στο τέλος κάθε branch:** αναφορά στο Project και ενημέρωση του Μέρους Κ.
