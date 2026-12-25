# Alkyon · «Rod button» στην εφαρμογή (Κ6.4) · brief + αναφορά branch `rod-key` 1.14.213 · 8/12/2026

Σειρά εγκρίθηκε 22:15: φίλτρο «Όλα» ✅ (`lure-all`) → **Rod button** → παλίρροια/τομή ακτής 2D.
Πηγές: `claude/alkyon-rod-button-product-plan-2026-12-02.md` (v0.3), `claude/alkyon-rod-button-brief-en-2026-12-02.md`, Κ13 ιδέα 3.

## Πλαίσιο
Το Alkyon Rod Button είναι hardware που δεν υπάρχει ακόμα (κανένα δείγμα). Επιλογές: **Α** κουμπί Bluetooth/ένταση με ό,τι υπάρχει · Β BLE beacon χωρίς δείγμα (όχι) · Γ μόνο προετοιμασία.
**Dinos 22:49: «Α».** Εικόνες πριν/μετά στάλθηκαν (rodkey-1-before, -2-after-row, -3-after-sheet). **Dinos 22:55: «Ναι».**

## Τι έγινε — branch `rod-key` 1.14.213 (`7ddf765`, πάνω στο `lure-all`) · ΧΩΡΙΣ merge
- **`v4/rodkey.js`** (νέο): σε ενεργή έξοδο, με την εφαρμογή ανοιχτή: 1 πάτημα = ψάρι, 2 γρήγορα (< 650 ms) = χάθηκε, με `B.quickRec` (ίδια καταγραφή με το 🐟· src `rod` / `rod-miss`)· μήνυμα 6″ με «Αναίρεση» (`store.remove`). Ρύθμιση `alkyon-rodkey`, **κλειστή από προεπιλογή**. Πλήκτρα: ένταση +/−, Enter, play/pause, κάμερα. Το Enter μέσα σε πεδίο/κουμπί δεν πιάνεται.
- **Προφίλ › Τα δικά μου › Εξοπλισμός και συσκευές › «Κουμπί Bluetooth»** (μετά το Ρολόι): σελίδα με 1×/2×, διακόπτη «Ενεργό στις εξόδους», οδηγία ζευγαρώματος, «Δοκιμή: πάτα τώρα το κουμπί» (δεν καταγράφει), σημείωση πλατφόρμας.
- **Android:** `AlkKeyPlugin.java` (setEnabled, event `key`) + `MainActivity.dispatchKeyEvent`: τα πλήκτρα πιάνονται **μόνο όταν είναι ενεργό ΚΑΙ τρέχει έξοδος (ή στη σελίδα δοκιμής)**· τότε η ένταση δεν αλλάζει.
- **iPhone:** `AlkKeyPlugin` στο `SceneDelegate.swift` (καταχωρείται στο AlkBridgeViewController): παρακολουθεί την ένταση (`outputVolume`) και την επαναφέρει (MPVolumeView), ώστε να ξαναπιάνεται και στο μέγιστο· **μόνο με ανοιχτή οθόνη**. Το Enter των τηλεχειριστηρίων το πιάνει η σελίδα.
- `native.js`: `AKN.rodkey = reg('AlkKey')`. `index.html`, `sw.js` (+rodkey.js), `app.css`, εικονίδιο γραμμής.
- `help.js` «Τι νέο» 1.14.213 ΕΛ/EN · version/sw 1.14.213.
- Tests: run.py «rod-key» (κλειστό = τίποτα· δοκιμή χωρίς καταγραφή· ενεργό: 1 → ψάρι rod, 2 → χάθηκε rod-miss, αναίρεση) + `tests/unit/rod-key.test.mjs`. **Δηλωμένη αλλαγή test:** `tests/unit/v1494.test.mjs` — το νέο πρόσθετο AlkKey προστέθηκε σκόπιμα στις λίστες πρόσθετων (Android 6, iPhone 4), όπως ζητά το ίδιο το test.
- **CI «Alkyon tests» 48162422512 ✅ · «native build check» 48162422585 ✅** (μεταγλώττιση Android + iOS).
- Δεν αγγίζει server, Δείκτη, βάρη, Best Spots.

## NOT VERIFIED ON REAL DEVICE
Θέλει build (μόνο με εντολή). Να δοκιμαστεί: Android και iPhone, κουμπιά έντασης και τηλεχειριστήριο κάμερας (π.χ. AB Shutter3)· iPhone: ότι η ένταση επανέρχεται και ότι η μουσική άλλων εφαρμογών δεν σταματά· Android: ότι εκτός εξόδου η ένταση δουλεύει κανονικά.

## Μετά την κυκλοφορία
Το πραγματικό Alkyon Rod Button (BLE) στέλνει στην ίδια ροή (`B.rodKey.press`). Παράλληλα (εκτός κώδικα): παραγγελία δειγμάτων (βήμα 2 του σχεδίου 2/12).
