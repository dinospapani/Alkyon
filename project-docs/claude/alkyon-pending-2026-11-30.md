# Alkyon · Εκκρεμότητες (30/11/2026, 16:30)

## ⚠️ ΚΑΝΟΝΑΣ ΑΠΟΘΗΚΕΥΣΗΣ (Dinos 30/11, 15:21) — ισχύει για ΟΛΑ τα chats
- **Ό,τι αποθηκεύεται για το Alkyon στον υπολογιστή του Dinos πηγαίνει στο `D:\Alkyon`.** Αυτό αφορά λήψεις καταλόγων (`tk-*.json`), εκδόσεις Garmin, AAB/IPA, exports, εικόνες και screenshots.
- **Όχι** στις Λήψεις (`C:\Users\dinos\Downloads`) και **όχι** στην Επιφάνεια εργασίας. Ο C: (SSD) μένει μόνο για Windows και προγράμματα.
- Δομή:
  - `D:\Alkyon\Alkyon\` (αντίγραφο του OneDrive\Desktop\Alkyon, μαζί με τον Garmin)
  - `Downloads\` (κατάλογοι κ.λπ.)
  - `Garmin-Store\` (B2: πακέτο Connect IQ Store, φάκελος Beta, εικόνες)
  - `Keys\` (μυστικά: .p8)
  - `Older\`
  - `Navigator_API_AllSites_082726_JSON\`
  - `_to_delete\`
  - `README.txt`
- Για browser downloads: στο «Save As» διάλεξε `D:\Alkyon\Downloads`. Για εκδόσεις Garmin: `D:\Alkyon\Garmin\alkyon-garmin-X.Y.Z` (νέος φάκελος ανά έκδοση).
- Το πρωτότυπο `OneDrive\Desktop\Alkyon` μένει όπως είναι (backup). Τα νέα αρχεία πάνε στον D:.

## Κατάσταση GitHub
- **main `14ebc92` = 1.14.113** (why-bestspot + wind-offline, έγκριση Dinos 09:44). Site ✓ 1.14.113. Builds χωρίς upload. **Play / TestFlight: όχι** (θέλει χωριστή εντολή).
- Play / TestFlight έχουν την 1.14.112 (Closed και Beta Review σε αναμονή έγκρισης).
- **Σχέδιο 1.14.114 (Dinos 30/11 15:58–15:59):** περιμένουμε να τελειώσει το chat των specs. Μετά γίνεται **ένα** κοινό merge, από **ένα μόνο chat**, με 5 branches: `lure-fix-minute`, `lang-sweep`, `garmin-lure`, `tackle-match` (`eeadd16`, CI ✓) και `tackle-specs`. Μόνο site, πλήρες CI στο rel114. Ξεκινά όταν ο Dinos γράψει «κάνε το merge».
- Branches:
  - `lure-fix-minute` `7244ccd` (A3): σφάλμα ακρίβειας λεπτού στη Διόρθωση τεχνητού + διόρθωση. CI ✓
  - `lang-sweep` `e79ffd6` (A4): σάρωση γλώσσας/ζωνών ώρας, διόρθωση «undefined ›» στο Πώς δουλεύει. CI ✓
  - `garmin-lure` (B1): κείμενα Garmin στο `strings-garmin.json` + test ισοτιμίας. CI ✓ (unit 298, browser 749)

## Τελικό πέρασμα
- Γύρος Α: A1 ✅ · A2 ✅ **απόφαση (α)**: μένει όπως είναι (stores ~1 s, web 4,9 s στην πρώτη επίσκεψη) · A3 ✅ · A4 ✅ (branches).
- **B1 ✅:** κώδικας Garmin 1.12.26 πλήρης στο `OneDrive\Desktop\Alkyon\Garmin\alkyon-garmin-1.12.26` και στο αντίγραφο `D:\Alkyon\Alkyon\Garmin\…` (αναφορά `claude/alkyon-b1-garmin-lure-2026-11-30.md`). Δεν έχει μεταγλωττιστεί: DEVICE TEST REQUIRED.
- **B2 ✅ (πακέτο, χωρίς ανέβασμα):** `D:\Alkyon\Garmin-Store\` + `claude/alkyon-b2-garmin-store-2026-11-30.md`.
  - 50 ρολόγια ✓ (το D2 Mach 1 Pro είναι το `epix2pro51mm`), όλα API ≥ 5.0, fallbacks CustomMenu / vector fonts / complication ✓.
  - Κείμενα en/el, εικονίδιο 500×500, hero 1440×720, φάκελος `beta-1.12.26` (id Beta) για δοκιμή στο ρολόι, οδηγός βημάτων.
  - Λείπουν: screenshots (simulator στο PC του Dinos → `D:\Alkyon\Garmin-Store\screens-raw\`, μετά επεξεργασία από Claude).
  - USER DECISION: 50 ή +20 ρολόγια (1.12.27) · πότε το δημόσιο ανέβασμα (απόφαση 29/11: μετά τα κινητά).
  - Πρόταση: μία πρόταση για «Άλλαξα τεχνητό» / δίχτυα στο `privacy.html` (θέλει έγκριση).
- **B3 ⏸ ΣΤΟΠ:** πίνακας αδειών `claude/alkyon-b3-licences-2026-11-30.md` (Posidonia Κύπρου CC-BY 4.0 ✓, EUSeaMap 2025 CC-BY 4.0 ✓, ναυάγια UKHO CC-BY 4.0 + OGL v3 ✓). Περιμένει έγκριση.
- Prompt συνέχειας: `claude/alkyon-prompt-continue-b3-2026-11-30.md`.

## Υπολογιστής (30/11)
- C: είχε 25 MB ελεύθερα. Έγινε καθαρισμός προσωρινών και μεταφορά του `C:\Autodesk` στο `D:\Autodesk`. Το διπλό zip των 2 GB πήγε στο `D:\Alkyon\_to_delete`. **C: ~29 GB ελεύθερα.**
- Έμεινε στον C:: λίγοι υποφάκελοι του Autodesk που θέλουν δικαίωμα διαχειριστή (UAC).
- Αρχεία Alkyon στις Λήψεις (`tk-*.json`, `alkyon-*.json`, `alkyon.aab`, Navigator, emodnet): υπάρχουν αντίγραφα στο `D:\Alkyon\Downloads`. Τα πρωτότυπα μένουν στις Λήψεις μέχρι να τελειώσει η συνεδρία των καταλόγων, μετά μεταφορά.
- Προτεινόμενα επόμενα (θέλουν τον Dinos μπροστά):
  - Βίντεο (15,2 GB) και Λήψεις → D: με την καρτέλα Location
  - «Change where new content is saved» → D:
  - Επανεκκίνηση για το Windows Update Clean-up (3,16 GB)

## Ανοιχτά
- Έλεγχος σε κινητό: 1.14.113 με airplane mode και στρώμα ανέμου· «Γιατί» χωρίς δικά σου ψάρια.
- TestFlight: Beta Review 1.14.112 σε αναμονή· δημόσιος σύνδεσμος με όριο 3 → ~100 με ρητή εντολή.
- Dinos: δοκιμές συσκευής (`alkyon-device-tests-2026-11-29`), screenshots, **αίτηση production στο Play ~4/12**, email στη DTD, `.tmp` στα Downloads, Garmin: SDK Manager + Beta 1.12.26 στο ρολόι + screenshots simulator (οδηγός B2).
- Μετά την κυκλοφορία (απόφαση 30/11): Tsouros πλήρες, απαιτήσεις Play Απρ. 2027, Navionics (περιμένουμε Garmin), κόμποι 3D, συνδρομή / διαφημίσεις / κρατήσεις.
- Κλειδωμένα: P1.3 και κοινοτική μάθηση (150/10/30), ML. Έλεγχος απορρήτου για ό,τι ήδη βλέπουν οι φίλοι έμεινε για αργότερα.
