# Alkyon 1.14.257 (1.14.251–1.14.257) — κυκλοφορία στους testers (12/12/2026)

Εντολή Dinos 12:00: «Κάνε merge και upload στους testers και μετά διορθώνουμε».

## Κώδικας
- **main `7a24a3e`** = merge `--no-ff` του `nc257` (`4a4ccba`), που περιέχει nc251→nc257 (1.14.251–257), πάνω στο main `060bbc3` (1.14.250 + ενημέρωση φραγμάτων).
- CI branch nc257: κομμάτια 0–2 ✅, κομμάτι 3 κόλλησε μετά από 231 ok / 0 fail (design-pass, περνά τοπικά). Merge με εντολή Dinos.
- Tests main: 48960854939 (έτρεχαν τη στιγμή της αναφοράς). Web (Cloudflare) ξεκινά μόνο του μετά τα tests του main.

## Stores
- **Android** run 48960865433 (track=none) → play-aab `64dc12d`: alkyon.aab 39.776.195 B, git blob `76429411…` ✓· wear 4.435.180 B, git blob `5a02c841…` ✓ (ελέγχθηκαν μέσα στη σελίδα πριν το ανέβασμα).
- **Play Internal 1014257 (1.14.257): δημοσιεύτηκε** 12:09. Συσκευές χωρίς αλλαγή (Phone 12.689, Tablet 6.940). Μόνο η συνηθισμένη προειδοποίηση debug symbols. Release notes ΕΛ/EN.
- **Wear OS Internal 10142571: δημοσιεύτηκε.**
- **TestFlight 1014257.248: ανέβηκε** (iOS run 48960867504, «Upload succeeded» 10:05 UTC).
  - **What to Test ΔΕΝ γράφτηκε**: η σύνδεση στο App Store Connect έληξε (401). Θέλει σύνδεση από τον Dinos. Εκκρεμεί και το What to Test του 1014250.246.

### What to Test (έτοιμο)
- EL: Νέο ψάρι: καλαμαριέρες σε γραμμή (θέσεις, αστέρι, πόσα, βαρίδι, φως), αρματωσιές, «Τα δικά σου», «Αυτής της εξόδου», «Στη διαδρομή», «+1 στο προηγούμενο», Θράψαλο Illex. Εξοπλισμός με νέα σειρά. Μέθοδος στεριάς/λίμνης με ίδια ονόματα και νέα στυλ. Δοκιμάστε μια ψαριά καλαμαριών με 3 καλαμαριέρες και μία από στεριά.
- EN: New catch: squid jigs on a line (positions, star, count, sinker, light), rigs, "Yours", "This trip", "On the track", "+1 to previous", Illex squid. Gear tab in a new order. Shore/lake methods with the same names and new styles. Try a squid catch with 3 jigs and one from the shore.

## Αμετάβλητα
Server, watch, Garmin, Closed-Alpha (εντολή).

## NOT VERIFIED ON REAL DEVICE
Δοκιμές Κ2: καλαμαριέρες σε γραμμή + στατιστικά, «Τα δικά σου», «Στη διαδρομή» (και σε παλιό ψάρι), «Φως» με σημείωση νόμου, Illex/«flying squid», Εξοπλισμός νέα σειρά, Μέθοδος στεριάς/λίμνης (chip, κενό πεδίο, νέα στυλ/εικόνες), «Διάλεξε σετ».
