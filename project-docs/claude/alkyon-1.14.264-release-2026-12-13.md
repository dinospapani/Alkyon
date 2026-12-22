# Alkyon 1.14.264 (+ 1.14.263) · κυκλοφορία στους testers · 13/12/2026

Εντολή Dinos 13/12 14:52 «Ναι» (merge + upload). NOT VERIFIED ON REAL DEVICE.

- **main `048c07c`** = merge `nc264` (`6ee393a`, μέσα `nc263` `b957d17`).
- **Play Internal 1014264** — δημοσιεύτηκε 15:01 (AAB από `play-aab` `18afd00`, git blob `71e08832…` επαληθεύτηκε).
- **Wear OS Internal 10142641** — δημοσιεύτηκε 15:02 (blob `a73264aa…`).
- **TestFlight**: build iOS 49111945980 ✅ με upload. **What to Test ΟΧΙ**: το App Store Connect απαντά 401 — θέλει σύνδεση από τον Dinos.
- **Tests main** 49111925647 και web Cloudflare: έτρεχαν στη συγγραφή (βλ. Μέρος Κ).
- CI των branch: nc264 49108557280 ✅ όλο · nc263 49097838554: 0–2 ✅, κομμάτι 3 → 1 fail «en fishing-live» (άσχετο, περνά στο nc264 με τον ίδιο κώδικα).

## Release notes (Play)
EN: New catch: lake/dam no longer offers zoka or multi-hook rigs; phone keypad only for weight and length; new bigfin reef squid and chub mackerel baits; Cyprus reservoir release rules; spearfishing "under the limit, may not be shot"; Salagkia, Bombarda, Fylakas names; new methods for boat, shore, lake and spearfishing; many fixes from the final review.
EL: Νέο ψάρι: στη λίμνη/φράγμα όχι πια ζόκα και πολυάγκιστρο· βάρος και μήκος μόνο με το πληκτρολόγιο της εφαρμογής· νέο σουπιοκαλάμαρο και κολιός στα δολώματα· κανόνες φραγμάτων Κύπρου· ψαροντούφεκο «κάτω από το όριο δεν επιτρέπεται να χτυπηθεί»· Σαλαγκιά, Μπομπάρδα, Φύλακας· νέες μέθοδοι για σκάφος, ακτή, λίμνη και ψαροντούφεκο· πολλές διορθώσεις από τον τελικό έλεγχο.

## What to Test (TestFlight, όταν συνδεθεί ο Dinos) — ίδιο κείμενο με τα release notes, και για το 1014262.

## Δεν έγιναν
Closed-Alpha (μόνο με εντολή) · δοκιμές Κ2 · What to Test 1014262 και 1014264.

## Δοκιμή στο κινητό (Κ2)
Λίμνη: Δόλωμα → αρματωσιές χωρίς ζόκα/πολυάγκιστρο, με απίκο/μπομπάρδα · Samsung: πάτημα σε Βάρος/Μήκος → μόνο το πληκτρολόγιο της εφαρμογής · Ζωντανό → σουπιοκαλάμαρο νέα εικόνα · φράγμα Κύπρου + Κυπρίνος → «Αφέθηκε» με σημείωση · ψαροντούφεκο + σαργός 15 cm → «δεν επιτρέπεται να χτυπηθεί», χωρίς «Αφέθηκε» · επεξεργασία + ✕ → ερώτηση · νέα στυλ στις κάρτες Μεθόδου.
