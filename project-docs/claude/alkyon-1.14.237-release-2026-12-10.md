# Alkyon 1.14.237 — merge, web, Internal, Wear OS, TestFlight (10/12/2026)

**Εντολή Dinos 10/12 07:29: «Ναι»** (στο «merge `sect-aim` + `fix-toast-bs` στο main και ανέβασμα 1.14.237 στο Play Internal, Wear OS, TestFlight»).

| | |
|---|---|
| **Τι μπήκε** | `sect-aim` 1.14.236 (`d03bccc` + β `a772084`: Τομή = πού/τι/ασφάλεια, v2 φύλλο, ⇩/⇧, Κρύψε, οριζόντια, καθαρός χάρτης) · `fix-toast-bs` 1.14.237 (`7fdaef5`: σβησμένο toast χωρίς pointer-events, Καλύτερα σημεία με gen/active) |
| **rel237** | merge `--no-ff` των δύο πάνω στο main `ac9352e` (1.14.235 + dams). Συγκρούσεις: `version.js`, `v4/sw.js`, `v4/help.js` (NEWS 237 πάνω από 236), `watch-pos-f.test.mjs` (ίδια αλλαγή). **Λάθος που διορθώθηκε πριν το push:** στο `sw.js` είχε μπει ολόκληρο το αρχείο του `fix-toast-bs` χωρίς `sectaim.js` → το έπιασε το unit sect-aim → `sw.js` από το `sect-aim` με V 1.14.237. Unit 824/824. **CI rel237 ✅ 48480757744.** |
| **main** | **`7b09306`** (merge `--no-ff` του rel237, ίδιο δέντρο). Tests main ✅ 48483437394 · GitHub Pages ✅ · **web Cloudflare ✅ 48486181364** (alkyonfishing.com/version.js = 1.14.237). |
| **Android** | `android.yml` track=none ✅ 48483447456 → `play-aab` **`810f65b`** (alkyon.aab 39.374.120 B, git SHA-1 `142634c7…`· alkyon-wear.aab 4.435.174 B, `d6cdfd8c…`, και τα δύο ✓ μέσα στη σελίδα). |
| **Play Internal** | **1014237 (1.14.237)** «Available to internal testers». Συσκευές ίδιες (12.688 κινητά / 6.937 tablet / 5 TV / 29 αυτοκίνητα / 77 desktop / 2 XR, 0 χάθηκαν). Μόνο η γνωστή προειδοποίηση debug symbols. Σημειώσεις EN/EL. |
| **Wear OS Internal** | **10142371 (1.14.237)** «Available to internal testers». Μόνο debug symbols. Σημειώσεις EN/EL («καμία αλλαγή στο ρολόι»). |
| **TestFlight** | `ios.yml` upload ✅ 48483451449 → **1014237.230 VALID** (~25′ επεξεργασία). **What to Test EN + EL γράφτηκε (HTTP 200).** Ατομικοί testers: το 1014235.228 δεν είχε κανέναν (μόνο ομάδες) → τίποτα να προστεθεί. |
| **Server** | Καμία αλλαγή (watch v45). |

## Δεν έγιναν
- Closed-Alpha: όπως ήταν (promote μόνο με εντολή).
- Garmin: καμία αλλαγή (1.12.31).
- Δοκιμές συσκευής 1.14.236–237 (Κ2).
- Τοπικά worktrees (`/home/claude/rel/ftb`) δεν καθαρίστηκαν (τεχνικό).

NOT VERIFIED ON REAL DEVICE.
