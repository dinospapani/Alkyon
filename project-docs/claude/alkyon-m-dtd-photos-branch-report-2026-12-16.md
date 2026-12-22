# Alkyon · branch `m-dtd-photos` — αναφορά 16/12/2026 ~21:50

Βάση: main `d945791` (1.14.302). Commit `8c93ace` (push ✓). **Χωρίς merge / έκδοση** (η έκδοση και το «Τι νέο» μπαίνουν στο `m-int-XXX`).
Αφορμή: screenshot Dinos 21:20 (Library: Lures, DTD Real Fish Bukva 7 cm κ.ά. με το γενικό σχέδιο). Έγκριση «Και τα 2» 21:23.

## Αιτία
53 από τα 679 τεχνητά DTD δεν είχαν φωτογραφία:
1. **23 παλιές γραμμές του `base.js`**, γραμμένες με το χέρι σε cm («Real Fish Bukva 7 cm»). Οι φωτογραφίες του dtd.hr μπήκαν με το όνομα του `dtd.json` («Real Fish 2.5»), άρα δεν ταίριαξαν. Τέσσερις (Pirka 1.5–2.5, Pauk 3.0) είχαν ίδιο όνομα με το `dtd.json`: η γραμμή του `dtd.json` έπεφτε ως διπλή και το `dtd_hr.py` δεν έγραφε fill γι' αυτήν.
2. **30 γραμμές από `dtd-cat.json` / `gouras.json`**, χωρίς σελίδα στο dtd.hr. Το `dtd_hr.py` διαβάζει μόνο σελίδες του dtd.hr.

## Τι έγινε
- **Σβήστηκαν 15 διπλές γραμμές** του `base.js`. Αντιστοιχία με μήκος + βύθιση:
  - Real Fish Bukva 7/8 cm → Real Fish 2.5/3.0
  - Real Fish Oita 7.5 cm → Real Fish Egi 2.5
  - Premium Gira 7 cm → 2.5 · Wounded Fish Buvka 7 cm → Wounded Fish 2.5
  - Color Glavoc 7 cm → 2.5 · Flash Color Glavoc 8 cm → 3.0
  - Soft Flash / Soft Full Flash Glavoc 7 cm → 2.5 · Soft Red Devil 1.5 → Red Devil 1.5
  - Ballistic Full Color Egi 3.0 → Ball Full Color Egi 3.0 · Red Killer fluorescent 7 cm → Red Killer 2.5
  - Trolling Turbo Skusa DD 9 cm → Turbo Skusa DD 90 · Knez 90 trolling → Knez Trolling 90 · Zebra 1.5 (5.5 g) → Zebra 1.5
  - Μαζί: σβήστηκε το fill του Knez στο `manual-base.json`, και το `dups.json` δείχνει πλέον στο Ball Full Color Egi 3.0.
- **Νέο `fill/dtd-base-img.json`:**
  - Φωτογραφία σειράς dtd.hr για 8 γραμμές που μένουν: Pirka 1.5–2.5, Pauk 3.0, και 4 χωρίς ακριβή αντιστοιχία μεγέθους (Wounded Fish Oita 9 cm, Diamond Oita 10 cm, Full Color Oita 10 cm, Soft Diamond Glavoc 7 cm).
  - Φωτογραφίες καταλόγου για 28 γραμμές.
- **12 νέες εικόνες** `img/tackle/dtd/cat-*.webp` (360 px, λευκό φόντο, ~76 KB), από το `DTD_2026.pdf`, την κύρια εικόνα δίπλα στον τίτλο κάθε σειράς (σελ. 145, 153, 155–158, 167):
  - Skusica, Calamari Jig, Deep Kabura, Metal Gavun / Sardina / Fosfor jig, Papalina, Vertical Jig Sardina / Skusa (μπλε), Blinker Lignjic, Mak, Squid Jig Hook Protector.
  - Ελέγχθηκαν με contact sheet, όλες σωστές.
- **Μένουν χωρίς φωτογραφία (2):** Projectile Deep Bukva, Καλαμαρίερα-Καφτερό. Δεν υπάρχουν στον κατάλογο 2026.

## Αποτέλεσμα
- DTD τεχνητά: 679 → 664 γραμμές. Χωρίς φωτογραφία: **53 → 2**.
- Unit 988/0 · `build-tackle-lib.mjs --check` ✓. Το CI δεν παρακολουθήθηκε (χωρίς polling).
- NOT VERIFIED ON REAL DEVICE.

## Μέρος 2 (Dinos 21:36 «Ναι»): commit `1ef1c7b` (push ✓)
- **Χρώματα στις σειρές του καταλόγου:**
  - Με φωτογραφία ανά χρώμα (13 εικόνες `dtd/c/cat-*.webp`, contact sheet ✓): Calamari Jig 20 g O/R/P/FP, Deep Kabura B/O/P, Vertical Jig Sardina B/P/RG, Vertical Jig Skusa B/P/PL.
  - Μόνο κωδικοί, χωρίς φωτογραφία: Metal Gavun/Sardina/Fosfor B/P/PL, Skusica NM/RH. Στον κατάλογο τα χρώματά τους είναι σε μία κοινή εικόνα με κομμένα δολώματα.
  - Κώδικας: το `dtd/cat-<σειρά>.webp` γίνεται δεκτό για cols (`build-tackle-lib.mjs`, `v4/tackle-view.js` colList, test). Νέο όνομα χρώματος FP = φωσφοριζέ ροζ / fluo pink.
- **Οι 4 αβέβαιες γραμμές σβήστηκαν:** Wounded Fish Oita 9 cm, Diamond Oita 10 cm, Full Color Oita 10 cm, Soft Diamond Glavoc 7 cm. Ο κατάλογος 2026 δεν τις έχει (σελ. 13, 59, 72, 74, 84), ενώ οι σειρές τους υπάρχουν ανά μέγεθος με φωτογραφία.
- **Η αιτία στον κώδικα:**
  - Pirka 1.5–2.5 και Pauk 3.0: το `dtd_hr.py` έγραφε σωστά γραμμή με φωτογραφία στο `dtd-hr.json`, αλλά το build την πετούσε ως διπλή της γραμμής του `base.js`.
  - Διόρθωση στο `build-tackle-lib.mjs`: η γραμμή του `base.js` παίρνει πλέον `img`/`cols`/`cn` από τη διπλή. Τα χειροκίνητα fill σβήστηκαν. Η αλλαγή επηρέασε μόνο γραμμές DTD.
- **Κίνδυνος που βρέθηκε και διορθώθηκε:** αν ξανάτρεχε το `dtd_hr.py`, θα έσβηνε τις `cat-*.webp` ως «αχρησιμοποίητες». Τώρα σβήνει μόνο `<αριθμός>.webp`. Δοκιμάστηκε με το `tk-dtd-hr.json`: ίδιο αποτέλεσμα, 0 ασαφή.
- DTD τεχνητά: 660 γραμμές, χωρίς φωτογραφία 2. Νέο test γι' αυτό. Unit 989/0 · `--check` ✓. NOT VERIFIED ON REAL DEVICE.

## Εκκρεμεί (DTD)
- Φωτογραφία ανά χρώμα στις υπόλοιπες σειρές dtd.hr. Μόνο 61 σειρές την έχουν· στις άλλες, π.χ. Arbun 1.0, φαίνονται μόνο κωδικοί. Χωριστό branch, με contact sheets πριν μπουν.
- Δεν μπήκαν στη βιβλιοθήκη μοντέλα του καταλόγου που λείπουν, π.χ. Calamari Jig 40/60 g, Octopus/Sepia Kabura, Micro Jig.

## Για το «Τι νέο» (στο m-int)
- ΕΛ: «Βιβλιοθήκη: φωτογραφίες σε όλα σχεδόν τα τεχνητά DTD και λιγότερα διπλά μοντέλα.»
- EN: «Library: photos for almost all DTD lures, and fewer duplicate models.»
