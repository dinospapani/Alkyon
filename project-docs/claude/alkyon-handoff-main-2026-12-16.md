# Alkyon · Παράδοση Κύριας 16/12/2026 00:35 → νέα συνομιλία
Η προηγούμενη Κύρια έκλεισε επειδή η συνομιλία μεγάλωσε πολύ. Διάβασε μόνο: αυτό το έγγραφο, `claude/alkyon-part-k-addendum-d-2026-12-15-main.md` (Κ1.143–Κ1.168) και ό,τι χρειάζεται για το επόμενο branch.

## Κατάσταση
- **main = 1.14.292 `7ccce04`** (m-flags, r-a1, m-crash). Server: quick-processor v82, watch v49 (σφραγίδες· deploy με `edge-deploy.yml`, token `SUPABASE_ACCESS_TOKEN` δουλεύει). Φύλακας `alkyon-guard` κάθε 5′, Telegram + email.
- **Testers:** Play Internal 1014292 + Wear 10142921 (16/12 00:10). **TestFlight: 1.14.293 (1014293.277) «Upload succeeded» 16/12 02:11** (ios.yml 49679301153, ξαναδοκιμή 02:00· η 07:00 ακυρώθηκε). What to Test: θέλει σύνδεση ASC του Dinos.
- **Ανοιχτά branches με push (CI):**
  - `r-a2` `0d91e41` (σειρά καρτών ΚΥ/ΕΛ, γλυκά νερά ΕΛ, χέλι, ψαροντούφεκο ΕΕ, αγγλικά, rudd) — αναφορά `claude/alkyon-r-a2-branch-report-2026-12-16.md`.
  - `m-old-cond-miss` `b7e2a73` (τσιμπήματα χωρίς ψάρι στη διόρθωση συνθηκών) — Κ1.168.
  - Και τα δύο πάνω στο main 1.14.292. CI πράσινο → merge ως **1.14.293** (έκδοση, sw.js, «Τι νέο» ΕΛ/EN στο merge, build_edge --check) → testers (πάγια έγκριση 17:13 / 00:18). Μετά: SQL για τα 3 ids του Κ1.168.
- **Σειρά επόμενων (Dinos 16/12 00:18):** `m-zones-fix` → `m-layers-menu` → `m-fc-fix` → `m-fc-fish` → `m-fc-design`. Ένα τη φορά· **πριν από κάθε branch brief με εικόνες πριν/μετά και «ναι»**· όχι αλλαγή έκδοσης στο branch· ένα CI στο τέλος· CI πράσινο → merge + testers. Οδηγίες: `claude/alkyon-prompt-map-zones-layers-2026-12-15.md` (+ review), `claude/alkyon-prompt-forecast-fix-design-2026-12-15.md` (+ `claude/alkyon-forecast-screen-review-2026-12-15.md`). Αποφάσεις: χρώματα μένουν, βέλος ανέμου = προς τα πού φυσά, Days = σχέδιο Β + κουμπιά Α, γράφημα = C + κάρτα D. Mockups: `D:\Alkyon\Downloads\alkyon-forecast-mockups-2026-12-15.zip`, `D:\Alkyon\Downloads\Alkyon_design_mockups.pdf` (σύνδεση με το PC μέσω desktop app).
- **Μετά:** Καν. (ΕΕ) 2026/2473 (κανόνες ερασιτεχνικής αλιείας Μεσογείου, ισχύς 24/11/2026) · `r-species` (μεγέθη ανά χώρα, αστακοί Β) · Play Data safety «Crash logs» → Optional (όταν η 1.14.292 είναι στους testers: έγινε) · δοκιμή 25′ στο κινητό (Dinos).

## Εργαλεία / σημειώσεις
- Repo `/home/claude/alkyon` (shallow· `git fetch --deepen` όταν λείπει merge-base). Push: `git -c push.negotiate=true push`. Τοπικά tests: `node --test tests/unit/*.test.mjs`· ενότητες browser με script που διαλέγει ενότητες του `tests/run.py` (το παλιό `/tmp/sel/sel.py` δεν περνά σε νέα συνομιλία: φτιάξ' το ξανά με `tests/shard.py plan`).
- Play upload: built-in browser, `play-aab` (android.yml `track=none` στο main), fetch από raw.githubusercontent → έλεγχος git SHA-1 → input file. **Έλεγξε ότι το release γίνεται «Available to internal testers», όχι Draft** (η 1.14.290 είχε μείνει Draft).
- Sentry: οργανισμός `alkyon` (ΕΕ), project `alkyon-app`, χωρίς IP· σύνδεση με Google alkyonfishingapp@gmail.com.
- Project σχεδόν γεμάτο: λιγότερα/μικρότερα έγγραφα, ενημέρωση υπάρχοντος αντί για νέο· μη σβήνεις χωρίς εντολή.
- Συνεργασία με ChatGPT για κάρτες/σχέδια: built-in browser, chatgpt.com (λογαριασμός Constantinos).
