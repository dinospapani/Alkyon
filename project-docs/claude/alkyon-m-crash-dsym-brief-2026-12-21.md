# Brief · `m-crash-dsym` · Sentry ALKYON-APP-1 · 21/12/2026 · περιμένει «ναι»

Πηγή: εντολή Dinos 21/12 14:00 και `claude/alkyon-sentry-apphang-brief-2026-12-20.md`. Κώδικας ελέγχθηκε στο main `17f483d`. NOT VERIFIED ON REAL DEVICE.

## Τι βρήκα στον κώδικα
- **iPhone:** `ios/App/App/AppDelegate.swift` γρ. 72–84, `SentrySDK.start`. Δεν ορίζει `enableAppHangTracking`, άρα ισχύει η προεπιλογή του Sentry (ανοιχτό). Από εκεί έρχεται το «App Hang Fully Blocked».
- **`ios.yml`:** το archive γράφεται στο `$RUNNER_TEMP/Alkyon.xcarchive` (γρ. 105–116). Κανένα βήμα δεν στέλνει dSYM στο Sentry. Το `uploadSymbols` της γρ. 130 τα στέλνει μόνο στην Apple.
- **Android:** `minifyEnabled true` (R8) και `sentry-android-core` 8.63.0, χωρίς το Sentry Gradle plugin. Το `android.yml` δεν ανεβάζει πουθενά το `mapping.txt`. Άρα και οι αναφορές Android θα έρχονται με κωδικοποιημένα ονόματα.

## Α · iPhone: κλείσιμο του ψευδούς συναγερμού
- 1 γραμμή στο `SentrySDK.start`: `o.enableAppHangTracking = false`.
- Οι πραγματικές καταρρεύσεις συνεχίζουν να στέλνονται όπως σήμερα.
- Θέλει νέο build iOS για να ισχύσει.

## Β · `ios.yml`: dSYM στο Sentry
- Νέο βήμα αμέσως μετά το «Archive», πριν από το ανέβασμα στο TestFlight.
- Εγκατάσταση `sentry-cli` με συγκεκριμένη έκδοση (όχι «latest»).
- `sentry-cli --url https://de.sentry.io debug-files upload --org alkyon --project alkyon-app "$RUNNER_TEMP/Alkyon.xcarchive/dSYMs"`.
- Το token μόνο από το secret `SENTRY_AUTH_TOKEN`. Δεν τυπώνεται στο log.
- Αν λείπει το secret ή αποτύχει το ανέβασμα: μήνυμα στο log και το build συνεχίζει (`continue-on-error`). Το TestFlight δεν εξαρτάται από το Sentry.

## Γ · Android: πρόταση (χωριστό «ναι»)
- Ίδια λογική: μετά το build, `sentry-cli upload-proguard` για το `mapping.txt` του κινητού και του Wear.
- Για να ταιριάξει το Sentry τον χάρτη με την έκδοση θέλει ένα αναγνωριστικό (`io.sentry.proguard-uuid`) μέσα στο `AndroidManifest.xml`, που το γράφει το workflow σε κάθε build.
- Αλλάζει `android.yml` και το manifest την ώρα του build. Δεν αλλάζει κώδικα της εφαρμογής.
- Προτείνω να γίνει στο ίδιο branch, σε δεύτερο commit, ώστε να δοκιμαστεί με το επόμενο build Android.

## Τι ΔΕΝ αλλάζει
- Server, SQL, cron: τίποτα.
- `privacy.html`: καμία αλλαγή (ίδια δεδομένα, ίδιος πάροχος, ίδια περιοχή ΕΕ).
- «Τι νέο»: τίποτα. Αριθμός έκδοσης: δεν χρειάζεται δικός του· μπαίνει με την επόμενη έκδοση.

## Αρχεία
- `ios/App/App/AppDelegate.swift` (1 γραμμή)
- `.github/workflows/ios.yml` (νέο βήμα)
- Γ, αν εγκριθεί: `.github/workflows/android.yml`
- νέο `tests/unit/m-crash-dsym.test.mjs` (ότι η γραμμή και το βήμα υπάρχουν, ότι το token δεν γράφεται πουθενά)

## Έλεγχος μετά το TestFlight
1. Στο log του `ios.yml`: το βήμα ανέβασε dSYM χωρίς σφάλμα.
2. Στο Sentry, σε επόμενο γεγονός iPhone: όχι «debug information file missing».
3. Resolve το ALKYON-APP-1.
4. Μέρος Κ.

## Ερωτήσεις προς Dinos
1. «Ναι» για Α + Β;
2. «Ναι» και για Γ (Android) στο ίδιο branch;
