# Alkyon · αναφορά 02/12/2026: 5 σημεία από screenshots + βιβλιοθήκη KZ / Misaki

Κανένα merge, deploy ή upload.

## Branch `ux-fixes` (49c301d, από main d5cd1ad)
1. **Ημερολόγιο › Διάστημα:** η ετικέτα, το εικονίδιο ημερολογίου και η επιλογή είναι μέσα σε ένα κουτί ίδιο με την αναζήτηση, σε όλο το πλάτος.
2. **Νέο κομμάτι εξοπλισμού:**
   - Δεν μπαίνει πια αυτόματα ο κέρσορας στο «Όνομα». Το πληκτρολόγιο δεν ανοίγει, οπότε τα εικονίδια «Είδος» δεν κρύβονται προς τα πάνω.
   - Ό,τι συμπλήρωσε η βιβλιοθήκη (χαρακτηριστικά, είδος, βάρη, μάρκα, χρώμα) σβήνει όταν σβήνεις ή αλλάζεις το μοντέλο. Ό,τι έγραψες με το χέρι μένει.
3. **Χάρτης, μπάρα πάνω χωρίς στρώμα ανέμου/κύματος:** δείχνει την πρόγνωση τώρα για τον τόπο της Πρόγνωσης (`alkyon-fc7`), όχι για τον σταυρό. Γι' αυτό δεν άλλαζε όταν κουνούσες τον χάρτη. Τώρα γράφει και ποιος τόπος είναι, π.χ. «Η θέση μου · 1 Bft · 0,8 m».
4. **Σταυρός:** το «⋯» στο πλάι αντικαταστάθηκε από ετικέτα κάτω από τον σταυρό. Δείχνει «Εδώ ›», ή τις τιμές στον σταυρό όταν άνεμος/κύμα είναι ανοιχτά (π.χ. «ΒΑ 1 Bft · 0,2 m ›»). Το πάτημα ανοίγει το ίδιο μενού όπως πριν.
5. **Εισαγωγή Furuno:**
   - Το GPX (TZtouch / TZtouch2 / TZtouch3 / GP-1871F) διαβαζόταν ήδη. Η Furuno προστέθηκε στη λίστα.
   - Νέο: CSV σημείων NavNet 3D / TZtouch (`_wpt.csv`, θέση `DD-MM.mmmmN`, βάθος σε cm).
   - Νέο: παλιά GP με γραμμές NMEA `$PFEC,GPwpl`.
   - Το `_rte.csv` δεν έχει θέσεις και δίνει σαφές μήνυμα.
   - Το `.tzd` είναι κλειστή μορφή και η εφαρμογή δίνει οδηγία: Files › Export File Format › GPX.
- **Tests:** unit `ux-1202` (6), όλα τα unit 360/0, 3 νέοι έλεγχοι browser. Στον παλιό έλεγχο του σταυρού (1.14.115) το `grid` έγινε `flex` λόγω της νέας διάταξης. Το CI τρέχει.
- **NOT VERIFIED ON REAL DEVICE:** πληκτρολόγιο Android/iOS στη φόρμα, πραγματικό αρχείο Furuno (δοκιμάστηκε μόνο με δείγματα κατά την περιγραφή της μορφής).

## Branch `lib-kz-misaki` (42a426f, από main d5cd1ad)
### KZ Lures (kzlures.com)
- Από τα 113 προϊόντα του site μπήκαν μόνο τα τεχνητά. Ρούχα, καπέλα, μαθήματα και αγκίστρια άλλων μαρκών έμειναν έξω.
- **Χρώματα ανά μοντέλο:** BR75, BR110, BR200, Coeball, Eginator, Devilman, Zoka, Xibia.
- **Νέα γραμμή:** «Eginator #3.5 Silicone UV Skirts», με βύθιση 5–6 s/m (το απλό 3–4 s/m).
- **Βάρη:** Zoka 45–200 g, Xibia 110/145/190 g.
- **Φωτογραφίες:** άδεια Dinos 2/12/2026 07:17 («μίλησα εγώ μαζί του»). 12 μοντέλα, μία φωτογραφία ανά μοντέλο, `img/tackle/kz/` (52 KB).
  - Τις κατέβασε το GitHub Actions (`tools/kz_images.py`, workflow `KZ images`), γιατί το container δεν φτάνει στο Shopify. Ελέγχθηκαν με contact sheet.
  - Το Xibia δεν έχει φωτογραφία, γιατί είναι προϊόν Monster Fishing / Enri Lures.
- **Αφαιρέθηκαν (έγκριση Dinos 2/12 07:27):**
  - οι 6 διπλές γραμμές «KZ» του Tsouros (λάθος είδος minnow), μέσω `fill/drop.json`
  - το «KZ Lures Eginator #3.0», από το base.js

### Misaki
- Ο κατάλογος Misaki 2027 (specs) είναι ήδη στο main από την 1.14.115.
- **Άδεια φωτογραφιών:** email ArtFishing (Saleh Lakdim, comercial@artfishing.net), 30/11/2026 11:44. Τα handoff έγραφαν λάθος «χωρίς άδεια».
- **Φωτογραφίες:** 26 εικόνες από το `Misaki-2027.pdf`, μία ανά σειρά/παραλλαγή, σε `img/tackle/misaki/` (116 KB). Αντιστοίχιση με τη θέση της εικόνας στη σελίδα (PyMuPDF), έλεγχος με contact sheet. Συνδέονται σε 32 γραμμές μέσω `fill/misaki-img.json`.
  - **Τεχνητά:** Egi Tune (+ Jisshoku, Sunao, Kaname), Egi Tune Shallow (+ Jisshoku, Seitaiika, Sunao, Sunao Iwashi), Ebi Kaji (+ Kaname, Sunao, Red Head/Stripe Tiger, Jisshoku), Ebi Madani, Elochibi (70, Soft, Soft 2H, Fat Soft 2H, 4Eyes), Squid Minnow.
  - **Αξεσουάρ:** Egi Stocker, Attractor Gel, UV Charging Box, Snaps A/B.
  - **Χωρίς φωτογραφία:** τα καλάμια (λεπτές εικόνες χωρίς αξία ως εικονίδιο), τα Tataki rigs, το Egi +Cast (δεν υπάρχει στον κατάλογο).
- Το `Misaki.zip` (1 GB) δεν χρειάστηκε. Αν θέλεις φωτογραφία ανά χρώμα, είναι επόμενο βήμα.
- **Κώδικας:**
  - `IMG_OK` στο `tools/build-tackle-lib.mjs`: DTD, KZ Lures, Misaki
  - `libImg` / `libCredit` στο `v4/tackle-view.js`
  - το test «photos only for brands with permission» ενημερώθηκε στις 3 μάρκες
- **Tests:** unit 354/0. Οι προτάσεις στη φόρμα δείχνουν τις φωτογραφίες KZ και Misaki (έλεγχος browser).
