# Alkyon 1.14.247: check of all forms (11/12/2026, ~21:30)

Dinos 20:55: «Μπορείς να ελέγξεις όλες τις φόρμες εσύ να δούμε αν είναι όλα οκ?» The check read the app only; no code was changed.

## How
- Script: `/home/claude/shots/audit.py`. It is not in the repo and is lost with the workspace.
- Code checked: main `8c693ef` (1.14.247).
- Sizes: Greek UI at 390×844 and English UI at 360×740. A fake Android navigation bar of 48 px was added through `--safe-area-inset-bottom`.
- Keyboard: simulated by shrinking the window height by 360 px (or 320 px), the way Android shrinks the WebView (adjustResize). With the window shrunk, each text field was focused and checked for whether it is on screen and whether something covers it (`elementFromPoint`).
- Also checked: horizontal overflow, buttons and fields smaller than 40 px, text smaller than 12 px, JS errors.

Results: `/home/claude/aud2` (52 runs) and `/home/claude/aud3` (safety screens).

## Real problems (seen in the images)
1. **New catch / Edit catch › species**: while you type, the field goes up under the fixed tabs «Ψάρι · Εξοπλισμός · Λοιπά», so you cannot see what you type. Dinos's screenshots show the same thing. The suggestion list also opens half-width over the other fields.
2. **New catch › Λοιπά › «Ώρες που τσιμπούσαν (από–έως)»**: with the keyboard open, both hour fields hide behind the save bar. The same happens in Edit catch.
3. **Method › «Άλλη τεχνική (γράψ' την)»**: the field stays under the keyboard and does not move up.
4. **Tackle (new and edit)**: the fixed «Αποθήκευση» button covers the field you are typing in. This happens with Μάρκα/μοντέλο, Σημειώσεις, Ποσότητα, Χρώμα and Βάρη (on the lure form).
5. **Species picture on top of the name** (from Dinos's screenshot, «Greater amberjack»).

## Smaller
- Text at 11.5 px:
  - Tackle › lure groups (Jigs, Τεχνητά πετάγματος…);
  - New spot › «Διάλεξε μορφή».
- Touch targets smaller than 44 px:
  - New spot › coordinate format buttons (32 px);
  - Πότε·Πού › «Γράψε συντεταγμένες» / «Χωρίς θέση» (36 px);
  - Account › links (34 px);
  - Tackle › «Ψαροντούφεκο ▸» (23 px);
  - Λοιπά › «Ώρες που τσιμπούσαν» (36 px).

## Uncertain
The older sheets put their bottom button above the Android navigation buttons using only `env(safe-area-inset-bottom)`. The new catch form also uses Capacitor's `--safe-area-inset-bottom`. The affected sheets are Έναρξη εξόδου, Σχόλια, Έχασα εξοπλισμό and Εξοπλισμός. In the simulation their button sits 10–22 px under the Android buttons, but the simulation gives env() = 0. The app's bottom bar uses the same env() and looks fine on Dinos's phone, so this is probably fine on the device. A screenshot of «Έναρξη εξόδου» would settle it.

## OK
These showed no problem with a field, the keyboard, overflow or errors:
- Πότε·Πού;
- Σε τι τσίμπησε (Τεχνητό/Δόλωμα/Ζωντανό);
- Στοιχεία;
- Καλάμι & μηχανή;
- Έξοδος σε εξέλιξη;
- Νέο σημείο / Σημείο;
- Σετ;
- Λογαριασμός;
- Σχόλια;
- Επαφή ασφαλείας;
- Όρια ασφαλείας;
- Λαγοκέφαλος;
- Αρματωσιά συρτής.

## Not checked
- A real keyboard (this was a simulation).
- iPhone.
- Import, community post, day note, voice.

NOT VERIFIED ON REAL DEVICE.

## Proposal (waiting for «ναι»)
One package, 1.14.248:
- New catch form at full screen, with a full-screen species search page.
- One shared rule for all forms: while the keyboard is open, the fixed save buttons hide, and the field you type in moves to the visible area below the headers. This fixes problems 1–4.
- The species name stays clear of its picture.
- Text at least 12 px and touch targets at least 44 px for the items listed above.
