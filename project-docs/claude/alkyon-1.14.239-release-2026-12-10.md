# Alkyon 1.14.239 — merge, web, Internal, Wear OS, TestFlight (10/12/2026)

**Εντολή Dinos 10/12 11:09: «Ναι»** (ξανατρέξιμο του ελέγχου που έπεσε, merge `sect-ui2` + `zone-en`, ανέβασμα 1.14.239).

| | |
|---|---|
| **Τι μπήκε** | `sect-ui2` 1.14.238 (`a902ac2`: πλαίσιο ανέμου κάτω από την πάνω μπάρα, μεγάλη Τομή 62 %, γράφημα αμέσως μετά το «Ρίξε», λαβή χωρίς μίκρεμα) · `zone-en` 1.14.239 (`128ba4a`: 31 ονόματα + 24 κανόνες περιοχών αλιείας Κύπρου πλήρως στα αγγλικά) |
| **CI** | `sect-ui2` ✅ 48501369598 · `zone-en` 48507137037: 1 έλεγχος `pin-drag` έπεσε από μήνυμα της ώρας («Έρχεται καλή ώρα για ψάρεμα…») → ξανατρέξιμο μόνο του κομματιού ✅ (attempt 2) |
| **main** | **`af30fbe`** (merge `--no-ff` του `zone-en`, που περιέχει το `sect-ui2` και το main `7b09306`· ίδιο δέντρο). Tests main ✅ 48515230726 · **web Cloudflare ✅ 48518813215** (alkyonfishing.com/version.js = 1.14.239). |
| **Android** | Το πρώτο `android.yml` που ξεκίνησε έπιασε ακόμα το παλιό commit `7b09306` → ακυρώθηκε· νέο ✅ 48515423558 από `af30fbe` → `play-aab` **`eca2dc7`** (VERSION 1.14.239· alkyon.aab 39.376.726 B SHA-1 `41b8974a…`· alkyon-wear.aab 4.435.171 B `6023467e…`, και τα δύο ✓ μέσα στη σελίδα). |
| **Play Internal** | **1014239 (1.14.239)** «Available to internal testers». Συσκευές ίδιες (12.688 / 6.937). Μόνο debug symbols. Σημειώσεις EN/EL. |
| **Wear OS Internal** | **10142391 (1.14.239)** «Available to internal testers». Μόνο debug symbols. Σημειώσεις EN/EL. |
| **TestFlight** | `ios.yml` ✅ 48515234805 → **1014239.232 VALID** · What to Test EN + EL (HTTP 200). |
| **Server / Garmin** | Καμία αλλαγή (watch v45, Garmin 1.12.31). |

## Δεν έγιναν
- Closed-Alpha: όπως ήταν (promote μόνο με εντολή).
- Δοκιμές συσκευής 1.14.238–239 (Κ2).

NOT VERIFIED ON REAL DEVICE.
