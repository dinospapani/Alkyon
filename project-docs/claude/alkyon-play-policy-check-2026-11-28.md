# Alkyon: έλεγχος για τις αλλαγές του Google Play (newsletter Νοέμβριος 2026), 2026-11-28

Ελέγχθηκε ο κώδικας του main (android/, v4/).

## Τοποθεσία
- Manifest: ACCESS_FINE + ACCESS_COARSE, FOREGROUND_SERVICE_LOCATION. Το ACCESS_BACKGROUND_LOCATION ΔΕΝ υπάρχει.
- Το GPS της εξόδου τρέχει μέσα από το AlkTripService (foreground service τύπου location, με μόνιμη ειδοποίηση). Το service ξεκινά μόνο όταν ο χρήστης πατήσει έναρξη εξόδου, με την εφαρμογή στην οθόνη.
- targetSdk 36. Η υποχρέωση για το location button ισχύει από το targetSdk 37. Τότε θα χρειαστεί για τις στιγμιαίες χρήσεις: coordpick, guide-core, gear-view, sea-tools, smart. Η παρακολούθηση της εξόδου και του χάρτη δικαιολογεί την ακριβή θέση.
- Το autostart.js παρακολουθεί τη θέση μόνο όσο η εφαρμογή είναι ανοιχτή.
- Να επιβεβαιωθεί στο Play Console η δήλωση για το foreground service τύπου location (εξήγηση και βίντεο).
- Γνωστό όριο: με START_REDELIVER_INTENT, αν το Android ξαναξεκινήσει το service ενώ η εφαρμογή είναι στο παρασκήνιο, σε Android 14+ το service σταματά χωρίς σφάλμα (το exception πιάνεται). Αποτέλεσμα: χάνεται η καταγραφή της διαδρομής.

## Foldables / Tier 3 (Απρίλιος 2027)
- Δεν υπάρχει κλείδωμα προσανατολισμού στο Android (το "orientation: portrait" του manifest.webmanifest αφορά μόνο την PWA).
- Το configChanges περιλαμβάνει screenSize, smallestScreenSize και screenLayout, άρα το WebView δεν ξαναφορτώνει όταν ο χρήστης ανοίγει ή κλείνει το foldable.
- Ο χάρτης πιάνει όλη την οθόνη. Οι άλλες σελίδες έχουν στήλη max-width 560px στο κέντρο: δεν είναι letterbox, αλλά δείχνουν άδεια στις μεγάλες οθόνες (θέμα Tier 2).
- Χρειάζονται 3 screenshots από foldable (και προαιρετικά landscape 16:9) για τη σελίδα του Store.
- Να γίνει έλεγχος σε emulator foldable (Pixel Fold) και σε landscape.

## Zero Tap Sign-In (Απρίλιος 2027)
- Σήμερα η σύνδεση γίνεται με OAuth redirect στον browser (/auth/v1/authorize?provider=google). Δεν υπάρχει Credential Manager / Restore Credentials. Χρειάζεται διερεύνηση πριν τη δημόσια κυκλοφορία.
