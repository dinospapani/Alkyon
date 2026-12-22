# Alkyon 1.14.240 · κυκλοφορία 10/12/2026 (Dinos 15:56 «Ναι και κάνε merge και upload»)

- Ξανατρέξιμο κομματιού 0 (pin-drag, μήνυμα που αντικαταστάθηκε) → CI 48557263639 attempt 2 ✅ όλα πράσινα.
- Merge `fix-1210` → main **`8965d6b`** (--no-ff, χωρίς συγκρούσεις, βάση `af30fbe`). Tests main 48566152861 ✅.
- Web (Cloudflare) 48570460748 ✅ · `alkyonfishing.com/version.js` = 1.14.240.
- Android 48566171279 → `play-aab` `ccdeadb` (VERSION 1.14.240):
  - Play Internal **1014240** (alkyon.aab 39,387,465 B, git SHA-1 `14250ecd…` ✓), σημειώσεις ΕΛ/EN.
  - Wear OS Internal **10142401** (alkyon-wear.aab 4,435,184 B, SHA-1 `5eaae574…` ✓).
- iOS 48566178267 → TestFlight **1014240.234** (build `f64287a8-1873-4328-b8ba-243473a3e874`, VALID), What to Test ΕΛ/EN (200).

## ΔΕΝ έγιναν (θέλουν εντολή)
- **Deploy server `watch`** (κρατά πίεση μόνο με raw:1). Τα νέα ρολόγια Wear OS/Apple Watch ήδη στέλνουν raw:1· μέχρι το deploy ο server δέχεται και τα παλιά.
- **Garmin 1.12.32**: build στο VS Code + Connect IQ upload (πηγή στο `D:\Alkyon\Alkyon\Garmin\alkyon-garmin-1.12.32\`).
- privacy.html (πρόταση κειμένου στην αναφορά `claude/alkyon-fix-1210-branch-report.md`).
- Closed-Alpha, δοκιμές Κ2. NOT VERIFIED ON REAL DEVICE.
