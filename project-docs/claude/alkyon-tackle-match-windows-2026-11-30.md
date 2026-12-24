# Alkyon — Ταίριασμα εξοπλισμού: παράθυρα ανά τεχνική (ΠΡΟΣ ΕΓΚΡΙΣΗ)

**Ημερομηνία:** 30/11/2026 · **Κατάσταση:** πρόταση, χωρίς κώδικα. Ο κώδικας θα μπει στο branch `tackle-match` (από το `tackle-brands`) μετά την έγκριση του Dinos.

## Αρχή
- Τα **στοιχεία κάθε κομματιού** (εύρος PE και βάρος δολώματος του καλαμιού, χωρητικότητα και drag του μουλινέ, αντοχή της πετονιάς) έρχονται από τη βιβλιοθήκη, όπως τα δίνει ο κατασκευαστής.
- Τα **παράθυρα ανά τεχνική** είναι «συνήθης πρακτική» με πηγή. Η εφαρμογή τα δείχνει με αυτή την ετικέτα και ποτέ ως κανόνα κατασκευαστή.
- Αν κάποιο κομμάτι δεν έχει αριθμούς (π.χ. καλάμια ή μηχανισμοί από καταστήματα, μόνο με όνομα), ο έλεγχος γράφει «δεν υπάρχουν στοιχεία». Δεν μαντεύει.
- Όπου ο κατασκευαστής δίνει δικό του όριο (π.χ. «προτεινόμενο μέγεθος μουλινέ» ή «μέγιστο drag» του καλαμιού), αυτό έχει προτεραιότητα από το παράθυρο.

## Α. Έλεγχοι για κάθε set (ισχύουν σε όλες τις τεχνικές)
1. **Πετονιά ↔ καλάμι:** το PE της πετονιάς να είναι μέσα στο εύρος PE του καλαμιού.
2. **Τεχνητό ↔ καλάμι:** το βάρος του τεχνητού να είναι μέσα στο βάρος δολώματος του καλαμιού. Για καλαμιέρες, ως μέγεθος (#) όπου το καλάμι δίνει μεγέθη.
3. **Μπομπίνα ↔ πετονιά:** τα μέτρα που χωράνε από αυτό το PE (από τον πίνακα του μουλινέ) να είναι αρκετά για την τεχνική (βλ. Β).
   - Αν το μουλινέ δεν δίνει το συγκεκριμένο PE, γίνεται εκτίμηση από τη διάμετρο: μέτρα × (d_γνωστό / d_νέο)². Επισημαίνεται ως «εκτίμηση».
4. **Drag ↔ πετονιά:** προτεινόμενη ρύθμιση ως ποσοστό της αντοχής της πετονιάς, πάντα κάτω από το μέγιστο drag του μουλινέ και του καλαμιού (όπου δίνεται).
   - Braid έως 20 lb: 15%. Braid 30–65 lb: 20%. Braid πάνω από 65 lb: 25%.
   - Μονόκλωνο έως 20 lb: 20%. 30–50 lb: 25%. 80–130 lb: 30%.
   - Πηγή: The Fisherman, «Fight Time: Dragging It Out».
5. **Παράμαλλο ↔ κύρια:** το παράμαλλο κοντά στην αντοχή της κύριας. Στο slow jig, συχνά ~10 lb πάνω από την κύρια (Mustad). Σε LRF και eging, ίσο ή λίγο πιο ελαφρύ.
6. **Μέγεθος μουλινέ:** σύγκριση μόνο μέσα στην ίδια μάρκα. Τα μεγέθη δεν αντιστοιχούν μεταξύ μαρκών (π.χ. ένα Daiwa 4000 είναι μεγαλύτερο από ένα Shimano 4000).

## Β. Παράθυρα ανά τεχνική

| Τεχνική | Καλάμι | Μουλινέ | Κύρια | Παράμαλλο | Δόλωμα | Πηγές |
|---|---|---|---|---|---|---|
| **Eging από ακτή** | 7'6"–8'6", εύρος PE ~0.4–1.0, καλαμιέρες #1.8–#4.0 | Spinning 2500 (Shimano), PE 0.6–0.8 με 150–200 m | PE 0.6–0.8 (0.4–1.0) | FC ~2–3 (**προς επιβεβαίωση**) | Καλαμιέρα #2.5–#3.5 | Daiwa Emeraldas MX 711MLM (PE 0.4–1.0, #1.8–4.0)· Shimano Vanquish 2500 (PE 0.6/200, 0.8/150) |
| **LRF** | 6'–7'6", 0.5–7 g ή 1–8 g | 500–2000. Για PE 0.2, 1000 με ρηχή μπομπίνα | PE 0.2–0.6 | FC, κοντό (3–5 ft) | Ζόκες έως ~5–7 g + σιλικόνες | Sea Angler· Britannic Trade· Fishing Megastore |
| **Spinning / shore jigging, ελαφρύ** | ~8'–9', PE ~1.5, 8–35 g | 4000–5000 (Shimano) | PE 1–1.5 | FC ~25 lb | Jig / minnow 10–35 g | Shimano Hardrocker BB 8'3 (PE 1.5, 8–32 g) με Twinpower 5000· Hawaii Nearshore |
| **Shore jigging, βαρύ** | ~10', 50–150 g | 5000–6000+ | PE 2–3 | FC 40–80 lb | Jig 40–150 g | Shimano Bassterra XT+ Shore Jigging 10' 50–150 g· Shimano SEA catalogue (5000: PE 2/300)· Take Me Fishing |
| **Light / super light jigging (σκάφος)** | Εύρος PE ~0.6–2.0 | Spinning 3000–4000 | PE 0.6–1.0 | FC 14–16 lb | Jig ~20–60 g | Sunline SLJ (PE 0.8 + FC 14/16 lb, jig 28–30 g)· Daiwa Outrage XV LJ (PE 0.6–2.0) |
| **Slow pitch jigging** | Κατηγορία καλαμιού = βάρος jig, μέγιστο PE κατασκευαστή | Overhead, μικρό σώμα, μεγάλη χωρητικότητα | PE 1.5–3 | FC 50–80 lb (ή +10 lb από την κύρια) | **Jig ≈ 1 g ανά πόδι βάθους** (~3,3 g/m), βαρύτερο με ρεύμα | JYG· Saltwater Sportsman· Mustad· Shimano Grappler SJ B662 (PE max 2, jig 200 g) |
| **Tai rubber / inchiku** | Εύρος PE ~0.5–1.2, δόλωμα έως 120–200 g, μαλακή μύτη | Μικρό overhead ή spinning | PE 0.6–1.0 | FC ελαφρύ | Κεφαλή 60–120 g (~80 g έως 50 m) | Tailwalk Tai Game TZ/SD (PE max 0.8–1.0, drag max 1.5–1.6 kg)· Black Hole Tai Special (PE 0.5–2)· Asian Portal |
| **Συρτή βυθού (μολύβια)** | — | — | Μονόκλωνο / Dacron | — | — | Ήδη στο μοντέλο `troll.js` (μολύβια, Dacron). Χωρίς νέο παράθυρο. Μόνο έλεγχος χωρητικότητας μπομπίνας. |
| **Βαθύ βυθού / ηλεκτρικό μουλινέ (60–120 m+)** | — | — | — | — | — | **Εκκρεμεί:** χρειάζεται έρευνα με πηγές πριν γραφτεί παράθυρο. |

### Μέτρα στη μπομπίνα (έλεγχος Α3)
- **Ρηχά / από ακτή (eging, LRF, spinning):** τουλάχιστον ~150 m. Αυτό είναι το χαμηλότερο που δίνουν συνήθως οι πίνακες της Shimano για τα μεγέθη αυτά (π.χ. Vanquish 2500: PE 0.8/150).
- **Κάθετο από σκάφος (SLJ, slow jig, tai rubber):** βάθος + ~90 m (100 yd) περιθώριο (AFTCO). Για slow jig, ιδανικά ~600 m PE (Sato, όπως το μεταφέρει το anglers-secrets).

## Γ. Τι θα δείχνει η εφαρμογή (πρόταση)
- **Έλεγχος set:** ✓ / ⚠ / — ανά έλεγχο, με μία πρόταση η καθεμία. Π.χ. «Η PE 2 είναι εκτός εύρους του καλαμιού (0.4–1.0)», «Drag: ρύθμισε ~1,4 kg (15% της πετονιάς)».
- **Πρόταση από τον εξοπλισμό του χρήστη:** για την τεχνική της εξόδου, ποιο από τα δικά του σετ ταιριάζει καλύτερα.
- **Πρόταση από τη βιβλιοθήκη (αργότερα):** μόνο κομμάτια με πλήρη στοιχεία, ταξινομημένα κατά «πόσο κεντραρισμένα» είναι στο παράθυρο. Χωρίς κατάταξη μαρκών, χωρίς τιμές.
- **Από το ημερολόγιο (αργότερα, μόνο με αρκετά δεδομένα):** «με αυτό το set οι περισσότερες ψαριές σου σε 40–60 m».

## Δ. Ερωτήσεις προς τον Dinos
1. Εγκρίνεις τα παράθυρα του πίνακα Β ή θέλεις αλλαγές (ειδικά eging και tai rubber, που τα ψαρεύεις);
2. Παράμαλλο στο eging: τι χρησιμοποιείς; Το γράφω «προς επιβεβαίωση» μέχρι να βρω πηγή.
3. Βαθύ / ηλεκτρικό: να κάνω έρευνα με πηγές για να μπει και αυτό;
4. Οι έλεγχοι drag ως συμβουλή (ρύθμισε ~Χ kg) ή μόνο προειδοποίηση όταν το μουλινέ δεν φτάνει;

## Πηγές
- Drag: https://www.thefisherman.com/article/fight-time-dragging-it-out/ · https://www.saltwatersportsman.com/techniques/set-drag-snap/
- Eging: https://decathlon.com.hk/en/p/mp/daiwa/emeraldas-mx-711mlm-s-fishing-cost-effective-lure-rod/_/R-p-d8c9c072-c699-46dd-885e-eecc3a915d3e · https://www.marine-deals.co.nz/shimano-23-vanquish-2500-shg-c-zodias-medium-spin-combo-8ft-2in-5-12lb-2pc
- LRF: https://www.seaangler.co.uk/fishing-tackle/reels/buying-an-lrf-reel/ · https://britannictrade.co.uk/blogs/fishing-guides/what-is-lrf-fishing-gear-tactics-best-reels-for-uk-waters · https://blog.fishingmegastore.com/2018/03/lrf-fishing-tips-and-tackle.html
- Shore jigging / spinning: https://www.ottostackleworld.com.au/lightweight-premium-shimano-shorejig-combo · https://fish.shimano.com/en-GB/product/rods/saltwaterpredator/shorejigging/p-bassterra-xtpa-shore-jigging.html · https://issuu.com/shimanosea/docs/shimano_sea_catalogue_2019_low_res · https://hawaiinearshorefishing.com/tag/jdm-rods-and-reels/ · https://takemefishing.org/blog/july-2019/jigging-for-beginners-5-tips-for-gear-tackle-and-technique
- SLJ: https://fishing.sunline.co.jp/english/?p=17965 · https://www.daiwa.com/southeastasia/product/muktlja
- Slow pitch: https://jygprofishing.com/pages/how-to-rig-your-jig · https://www.saltwatersportsman.com/?p=68316 · https://mustad-fishing.com/us/article/get-in-on-the-slow-pitch-jig-craze · https://www.aftco.com/blogs/saltwater-how-to/slow-pitch-jigging-3-tips · https://anglers-secrets.com/what-is-slow-pitch-jigging/?amp=1 · https://www.decathlon.co.uk/p/mp/casting-rod-shimano-25grappler-type-sj-b662-200g/9d0fa2c9-eac2-496a-b84f-b8cc40726c6d/c1
- Tai rubber: https://www.tailwalk.jp/en/product/taigame-tz/ · https://www.tailwalk.jp/en/product/tai-game-sd/ · https://www.tomostackle.com/black-hole-tai-special/ · https://asianportal-fishing.com/products/4573236269245.oembed
