# Alkyon · branch `m-dtd-cover` — αναφορά 17/12/2026 ~07:25

Βάση: main `31ea8be` (1.14.304, έχει μέσα το m-dtd-photos). Commit `d5601a4` (push ✓). **Χωρίς merge / έκδοση**: τα κάνει η Κύρια (m-int).
Αφορμή: screenshots Dinos 06:51–06:52 (Library: Lures, Pauk Lead / Kanjac Lead με ψάρια, Red Killer Egi Deep / X Egi / Cro Egi / Red Shrimp με ψαριές). «Μπορείς να βρεις από το official site της DTD;» 06:59.

## Αιτία
- Το `dtd_hr.py` (30/11) αποθήκευε για κάθε σειρά την εικόνα της λίστας του dtd.hr (`thumb`). Δεν έλεγχε αν δείχνει το προϊόν.
- Σε **26 από τις 171** σειρές αυτή η εικόνα είναι εξώφυλλο:
  - ψαριά, καλαμάρι ή χταπόδι
  - το ψάρι που δίνει το όνομα (Pauk = δράκαινα, Kanjac = χάνος)
  - κολάζ από ψαριές (X Egi, Cro Egi, Red Shrimp, Bijela Oita)
  - σχέδιο αρματώματος (Tataki Set)
- Εμφανίζεται σε **84 μοντέλα**, τα περισσότερα στα Pauk Lead και Kanjac Lead (12+12).
- Το 1/12 το contact sheet έλεγχε μόνο αν η εικόνα είναι της σωστής σειράς.
- Το m-dtd-photos (16/12) πέρασε το ίδιο εξώφυλλο και στο Pauk 3.0 (`dtd/254`).

## Τι έγινε
- **Φωτογραφίες:** η σελίδα κάθε σειράς στο dtd.hr έχει και φωτογραφία του προϊόντος (`/uploads/images/0_…-3d….webp`). Βρέθηκε για όλες τις 26.
  - Κατέβηκαν από τον built-in browser (fetch).
  - Κόπηκαν στο προϊόν: 360 px, λευκό φόντο, WebP.
  - Ελέγχθηκαν όλες με contact sheet. Το Panic Shad 120 δείχνει τη συσκευασία του combo, όπως πουλιέται.
  - Ίδια ονόματα αρχείων (`img/tackle/dtd/<id>.webp`), οπότε τα δεδομένα της βιβλιοθήκης δεν αλλάζουν.
- **Πηγές:** `tools/tackle-data/src/dtd-product-shots.json` (σελίδα + εικόνα για κάθε σειρά).
- **`dtd_hr.py`:**
  - δεν αντικαθιστά πια αυτές τις φωτογραφίες
  - νέα εικόνα λίστας με <25% λευκά pixel = εξώφυλλο, άρα η σειρά μένει χωρίς φωτογραφία (δείχνει το σχέδιο)
  - δοκιμή με το `tk-dtd-hr.json`: κανένα αρχείο δεν αλλάζει, και ο έλεγχος βρίσκει ακριβώς τις 26 (+ την `287`, που δεν χρησιμοποιείται)
- **Tests:** νέο test στο `dtd-colours.test.mjs` (26 σειρές, μόνο από dtd.hr, Kanjac Lead / Pauk Lead / X Egi). Unit 1008/0.
- Το CI δεν το παρακολούθησα. NOT VERIFIED ON REAL DEVICE.

## Μέρος 2 (Dinos 07:15 «Έλεγξε και αυτά»): commit `0e2cc89` (push ✓)
- Τα Tataki Set (245, 274) ήταν ήδη διορθωμένα στο μέρος 1. Το κινητό τρέχει την 1.14.304, που δεν το έχει.
- **Soft Real Fish (58):** η εικόνα ήταν σύγκριση «OLD COLORS / NEW COLORS». Αντικαταστάθηκε από το `0_soft-real-fish-3d-knez`.
- **Zebra (283):** η εικόνα ήταν banner «zebra NEW». Αντικαταστάθηκε από το `0_zebra-web-dimenzija6` (καθαρή φωτογραφία).
- Αυτές οι δύο έχουν λευκό φόντο, οπότε ο αυτόματος έλεγχος δεν τις πιάνει. Βρέθηκαν όταν κοίταξα σε contact sheet και τις 143 υπόλοιπες φωτογραφίες.
- Οι υπόλοιπες είναι φωτογραφίες προϊόντος:
  - πολλές δείχνουν όλα τα χρώματα μαζί, με μικρές ετικέτες χρωμάτων
  - μερικές έχουν μικρό σήμα «DIRECT CAST» δίπλα στο δόλωμα
  - αυτές μένουν
- Σύνολο 28 σειρές στο `dtd-product-shots.json`. Test ✓.

## Μέρος 3 (Dinos 07:17 «άλλα λάθη; και άλλα brands;»): commit `8b0f7c9` (push ✓)
Έλεγχος με το μάτι, σε contact sheets, όλων των φωτογραφιών της βιβλιοθήκης: **481 σειρές, 779 φωτογραφίες χρωμάτων, 5 μάρκες** (DTD 182, Yuki 191, Fishus 70, Misaki 26, KZ Lures 12). Κάθε σειρά δείχνει τη φωτογραφία της μαζί με τα χρώματα, τον κωδικό και το όνομά τους.

**Λάθη που διορθώθηκαν (όλα σε φωτογραφίες χρωμάτων):**
- DTD Red Shrimp 3.0: οι B/G/R/O/P έδειχναν κομμένο, μισό δόλωμα. Μένουν χωρίς φωτογραφία.
- DTD Octopus Kabura 80 g: οι B/P έδειχναν μεταλλικά jig, άλλο προϊόν. Μένουν χωρίς φωτογραφία.
- DTD Silicone Papalina (R) και Meka Papalina (W/B/R): σωστό χρώμα, αλλά η εικόνα ήταν όρθια. Στράφηκε οριζόντια.
- Fishus Espetit Soft Shad (SS): έδειχνε κομμάτι από crankbait. Μένει χωρίς φωτογραφία.
- Αρχεία: `src/dtd-colour-images.json`, `fill/dtd-colours.json` (μόνο οι 2 γραμμές), `fishus-2027.json`.
- Το `dtd_colours.py` δεν ξανατρέχει: αλλάζει τη σειρά των χρωμάτων σε 56 άσχετες γραμμές.

**Χωρίς λάθος:** Misaki, KZ Lures και οι υπόλοιπες Fishus/Yuki. Οι μικρές ασυνέπειες που δεν διορθώθηκαν:
- Yuki μηχανές: φωτογραφίες σε μαύρο φόντο με λεπτές γραμμές κοπής του καταλόγου.
- Yuki «Seaguar …» (Final Line, Goku, Kaori, Neox, QR3, Sawa, ZR Bass, σαμπίκι R203–R215): η μάρκα της γραμμής είναι Yuki, ενώ το προϊόν είναι Seaguar (από τον κατάλογο Yuki). Θέμα δεδομένων, όχι φωτογραφίας. Περιμένει απόφαση Dinos.
- DTD: μικρό σήμα «DIRECT CAST» σε 9 σειρές Ball/Projectile.

## Μέρος 4 (Dinos 07:24 «να μπαίνουν όπως πρέπει σωστά»): commit `f1e8427` (push ✓)
- **Νήματα Seaguar του καταλόγου Yuki:** γράφονται πλέον με μάρκα **Seaguar** και όνομα χωρίς το «Seaguar».
  - 172 γραμμές: Kaori, Neox, Neox Big Game, Sawa, QR3, Goku, ZR Sea Bass, Final Line, Saikou Soft/Stiff.
  - Γίνεται με το `fixBrand` στο `tools/tackle-data/rules.mjs`, που τρέχει στο build μετά τα fill. Ισχύει και αν ξαναβγεί το `yuki-2027.json`.
- **Μένουν Yuki:** Sabiki Seaguar R2xx, Surf Rig Seaguar, YM01 Tied CX01 Seaguar. Είναι αρματωσιές της Yuki με νήμα Seaguar.
- **Φωτογραφίες:** το `IMG_OK` δέχεται Seaguar μόνο με φωτογραφία νήματος από τον κατάλογο Yuki (`yuki/l-*.webp`, άδεια ArtFishing). Η λεζάντα μένει «Φωτογραφία: Yuki».
- **Tests:** νέο test για το `fixBrand`, και η λίστα αδειών περιλαμβάνει πλέον το Seaguar. Unit 1009/0.
- **«Τι νέο»** (πρόσθεσε στη γραμμή του branch):
  - ΕΛ: «… Τα νήματα Seaguar γράφουν πλέον σωστά μάρκα Seaguar.»
  - EN: «… Seaguar lines now show the Seaguar brand.»

## Για το merge (Κύρια)
- Χωρίς κοινά αρχεία με το main μετά το `31ea8be`, εκτός αν άλλο branch αγγίζει `img/tackle/dtd/` ή `dtd-colours.test.mjs`.
- Οι εικόνες κρατούν τα ίδια ονόματα. Στο web, ο service worker τις ξαναφέρνει με τη νέα έκδοση (cache `V`).
- «Τι νέο»:
  - ΕΛ: «Βιβλιοθήκη: στα DTD φαίνεται πλέον το ίδιο το δόλωμα, όχι φωτογραφίες από ψαριές.»
  - EN: «Library: DTD items now show the lure itself, not catch photos.»
