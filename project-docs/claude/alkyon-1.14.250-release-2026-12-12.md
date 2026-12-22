# Alkyon 1.14.250 (1.14.248 + 1.14.249 + 1.14.250, New catch): release to testers (11–12/12/2026, overnight)

Dinos 11/12 22:50: «Μπορείς να κάτσεις απόψε να τα κάνεις όλα και μέχρι το πρωί να τα έχεις έτοιμα merge και ανεβασμένα στους testers;»

## Code
| Branch | Version | Commit | CI |
|---|---|---|---|
| `forms-kb` | 1.14.248 | `f938893` | 48863846966 ✅ |
| `nc249` | 1.14.249 | `7ebc601` | 48872629799 ✅ |
| `nc250` | 1.14.250 | `2ccc50c` | 48876927473 ✅ |

- **main `211a7cf`:** merge `--no-ff` of `nc250`, which includes all three.
- **Main tests:** 48881082763 ✅.
- **Web:** Cloudflare 48884974386 ✅.

### 1.14.250
- **When & where:** quick buttons Now / 15′ / 1 h, Today / Yesterday / 2 days ago, and −5′ / +5′. The exact time stays below. Future time shows a hint that never blocks Save.
- **When · Where row:** shows the time and the coordinates.
- **Method:**
  - Vertical styles without rigs or live bait;
  - Trolling without «Τρόλινγκ» or «Κλέφτες»;
  - «Άλλη τεχνική» is a visible field;
  - an empty method shows «Διάλεξε μέθοδο».
- **Details:** −/+ for depth, visibility and lure depth, plus a new «Βαρίδι (g)» field.
- **New OPTIONAL catch fields:**
  - `snk`: sinker in grams;
  - `auto`: which of `'tk'`, `'tech'`, `'depth'` the app filled and the user did not change.
  - Records without them count as the user's own. Sync is unchanged (generic JSON data).
- **Tests:**
  - new section `nc250`, 6 checks; no existing test changed;
  - local: 116 ok / 0 fail;
  - unit 830/830;
  - audit: 54 scenarios, 0 problems.

## Stores
- **Android** run 48881092663 (track=none) → play-aab `804a2e4`:
  - alkyon.aab: 39,686,297 B, git blob `882b1121…`;
  - wear: 4,435,169 B, git blob `d3c19bcf…`;
  - both checked in the browser before upload.
- **Play Internal 1014250:** published. Release notes in Greek and English. Only the usual debug-symbols warning.
- **Wear OS Internal 10142501:** published.
- **TestFlight 1014250.246:** uploaded (iOS run 48881096887, «Upload succeeded»).
  - **What to Test not written:** the App Store Connect session in the browser had expired (401).
  - In the morning: Dinos signs in, then I patch the text below.

### What to Test text (for the morning)
- EL: Νέο ψάρι: όλη η οθόνη, αναζήτηση είδους, πληκτρολόγιο που δεν κρύβει πεδία. Ψαροντούφεκο χωρίς εξοπλισμό σκάφους. Πρώτα αρματωσιά, μετά δόλωμα. Πότε & πού: Τώρα / 15′ / 1 ώρα, Χθες, ±5′. Στοιχεία: −/+ και βαρίδι. Δοκιμάστε μια ψαριά από σκάφος και μία με ψαροντούφεκο.
- EN: New catch: full screen, species search, keyboard never hides fields. Spearfishing without boat gear. Rig first, then bait. When & where: Now / 15′ / 1 h, Yesterday, ±5′. Details: −/+ and sinker. Try one boat catch and one spearfishing catch.

## Unchanged
Server, watch, Garmin, Closed-Alpha (needs an order).

## Not done
- «Κουτιά αυτής της εξόδου», the track slider and the full «Οποιοσδήποτε τύπος» list: too large for tonight.
- Duplicate-catch check: it would annoy when logging squid one after another.
- The native date format.

## Phone tests (Κ2), NOT VERIFIED ON REAL DEVICE
- New catch at 390×844 with the Android nav bar:
  - species search with the keyboard;
  - hours with the keyboard;
  - spearfishing switch: gear cleared, only spearguns;
  - bait: rig first, then form/state;
  - When & where: chips, −5′/+5′, «Χθες» (position goes to «Χωρίς θέση» as before);
  - Details: −/+ and sinker;
  - save, then edit an old catch: nothing changes.
