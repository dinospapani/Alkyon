# ArtFishing κατάλογοι 2027 (Misaki, Fishus, Yuki) → βιβλιοθήκη

Άδεια φωτογραφιών: ArtFishing, comercial@artfishing.net, 30/11/2026 («photos for all our articles»).
Τα PDF δεν μπαίνουν στο repo. Είναι στο PC του Dinos: `D:\Alkyon\Downloads\catalogues\Artfishing-ecommerce files\Yuki-Fishus\catalogues\`.
Στη συνομιλία τα παίρνεις με device_stage_files.

## Fishus τεχνητά (έγινε 2/12)
- `fishus.py`: ετικέτες χρωμάτων (κωδικός + όνομα) → εικόνα πάνω από την ετικέτα, φωτογραφίες σε `img/tackle/fishus/c/<σειρά>-<κωδ>.webp`.
- `fishus_rows.py`: πίνακες με `page.find_tables()`. Αν δεν βρεθεί πίνακας, οι λέξεις πηγαίνουν στη γραμμή με το πλησιέστερο Ref. Βγάζει το `tools/tackle-data/fishus-2027.json`.
- Πεδία βιβλιοθήκης: `cols` (κωδικοί, * = υπάρχει φωτογραφία) και `cn` («CP=Chrome Pilchard|…»).
- Χειροκίνητες διορθώσεις: Trollink Deep/Shallow (σελ. 85-86), Shad Attack Tails FISLT55 (ο κατάλογος γράφει 565 mm).
- Δεν μπήκε: Umiko Casting Jig (χωρίς πίνακα στη σελίδα).

## Fishus καλάμια, αγκίστρια, αξεσουάρ (έγινε 2/12, branch lib-artfishing)
- `fishus_rods.py`: 54 καλάμια (SW, FW, Backo, Siam, Starling, Akita Egi, Slow Silicon), μία γραμμή ανά Ref. Η ένωση «Ref./Name» με τα χαρακτηριστικά γράφτηκε με το χέρι.
  - Χωρίς φωτογραφίες: στον κατάλογο τα καλάμια είναι μακριές λωρίδες και σε 240 px δεν διαβάζονται.
  - Backo Shore: ο κατάλογος γράφει PE «5-4», οπότε δεν μπήκε PE.
- `fishus_acc.py` (σελ. 89-98):
  - 7 σειρές αγκίστρια (sz από το Num)
  - 7 jigheads, μία γραμμή ανά σειρά με όλα τα βάρη (όριο αρχείου τεχνητών 900 KB)
  - feathers, assist, κρίκοι, snaps και βαρίδια ως acc
  - PE X4 και Assist PE Line ως line
  - Φωτογραφίες: xref διαλεγμένα με το μάτι (23). Το X-Lure Snap μένει χωρίς φωτογραφία, γιατί η συσκευασία γράφει ένα μέγεθος.
- **Εκτός:** τα 8 εργαλεία (knotters, ψαλίδι, πένσες, lip grips), με απόφαση Dinos 2/12 ότι δεν χρειάζονται.
- Έξω επίσης: κόλλα, attractant gel, γάντια, αυτοκόλλητα, κουτιά, hook stocker, τσάντες.
- ⚠ `tackle-lib-lure.js` είναι 918 KB από όριο 900 KiB (921,6 KB). Τα τεχνητά Yuki δεν χωράνε χωρίς απόφαση.

## Yuki 2027 (έγινε 2/12, branch lib-artfishing) → `tools/tackle-data/yuki-2027.json`
- `yuki_surf.py`: 111 καλάμια surf/beach ledgering/power/casting (σελ. 8-61). Τα C.W. και optimal C.W. είναι εικόνες-σήματα, γι' αυτό υπάρχει πίνακας BADGE ανά xref.
- `yuki_rods_sea.py`: 169 καλάμια (σελ. 63-111): telesurf, βάρκας, egi, Nuba, spinning.
- `yuki_rods_fresh.py`: 111 καλάμια (σελ. 112-131): trout, telespin/telematch, bolognese, pole, carp/ISO, feeder.
- Και τα τρία σενάρια καλαμιών γράφτηκαν με το χέρι από σελίδα+κείμενο. Χωρίς φωτογραφίες, όπως και στη Fishus.
- `yuki_reels.py`: 44 μηχανές (σελ. 132-141), 23 φωτογραφίες σε `img/tackle/yuki/`. Χωρίς ανταλλακτικές μπομπίνες και χερούλια.
- `yuki_lines.py`: 692 κωδικοί νημάτων (σελ. 143-165), μία γραμμή ανά κωδικό. Οι φθοράνθρακες Seaguar μπήκαν ως leader. Χωρίς φωτογραφίες.
- `yuki_hooks.py`: 59 σειρές αγκίστρια (σελ. 170-181), sz από τη σειρά «N.». Χωρίς φωτογραφίες.
- Οι φωτογραφίες Yuki επιτρέπονται στα `IMG_OK` (build), `libImg`/`libCredit` (v4/tackle-view.js) και στο test.

- **Παλιές διπλές γραμμές Yuki** (Exelixsea, Gouras): 47 σβήστηκαν με `fill/drop.json` (απόφαση Dinos 2/12). Έμειναν όσες δεν υπάρχουν στον κατάλογο 2027 (Saiko A2/A3/A5-A7, Aron, Orus, Nuba No Limits) και τα 2 αξεσουάρ μέχρι να μπει το terminal.

- `yuki_lures.py`: 75 τεχνητά (σελ. 256-265) με 80 φωτογραφίες, μαζί με φωτογραφία ανά χρώμα για Egi Flash, Zebra Flash, Guru Egi και 5 Shrimp Rig. Περιέχει καλαμαριέρες, poteras, χταποδιέρες, sabiki και feather rigs.
- Όριο `tackle-lib-lure.js`: ανέβηκε στα 1,2 MB (απόφαση Dinos 2/12). Σήμερα το αρχείο είναι 931,7 KB.

- `yuki_swivels.py`: 239 στριφτάρια/παραμάνες (σελ. 194-199). Διορθώθηκαν τα λάθη του καταλόγου στα EYBLD-010/012 και EYNLI→EYBLI.
- `yuki_sinkers.py`: 15 σειρές μολύβια (σελ. 200-203), όχι κασετίνες/συλλογές.
- `yuki_beads.py`: 13 σειρές χάντρες (σελ. 190-193).
- `yuki_rigs.py`: 8 δεμένα αγκίστρια (hook) και 35 σειρές αρματωσιές (acc rig) (σελ. 182-189).

- `yuki_floats.py`: 42 φελλοί (σελ. 284-289), στη νέα κατηγορία αξεσουάρ `float` «Φελλοί» (απόφαση Dinos 2/12). Η αλλαγή άγγιξε `build-tackle-lib.mjs` (ACC_K), `v4/tackle-browse.js` (CATS), `v4/tackle-core.js` (ACCK) και `v4/tackle-art.js` (εικονίδιο).
- `yuki_acc.py`: 14 αξεσουάρ (feeders, clips συρτής, stoppers, ατσάλινα παράμαλλα, καμπανάκια/alarm), μόνο όσα ενέκρινε ο Dinos.

### Yuki: τι μένει
- **Shock leaders** (Kei Cast, Safu Cast, Saikou Shock Leader, Taper Line).
- **Φωτογραφίες** νημάτων, αγκιστριών, terminal και φελλών.
- **Κατηγορίες:** χαρτογράφηση τύπου αγκιστριών Yuki.
- **`help.js`:** δεν ενημερώθηκε για την κατηγορία «Φελλοί», για να μη συγκρουστεί με το design-lock. Να μπει μετά το merge.
- **Browser tests:** δεν έτρεξαν σε αυτό το branch (μόνο unit).

## Επόμενα
- `generic.py`: γενικός εξαγωγέας. Για κάθε πίνακα με «Ref.» βγάζει τον τίτλο πάνω από τον πίνακα και την πλησιέστερη εικόνα με διαφάνεια.
  - Δοκιμάστηκε σε καλάμια και αγκίστρια Fishus (σελ. 3-13, 89-99). Θέλει ένωση των πινάκων «Ref./Name» με τους πίνακες χαρακτηριστικών στα καλάμια.
- Yuki (324 σελ.):
  - μοιρασμένος ανά ενότητα: καλάμια ~5-80, μηχανές ~80-125, νήματα ~130-165, terminal tackle ~165-324
  - έξω μένουν ρούχα, καρέκλες και τσάντες

## Yuki photos: lines, hooks, terminal tackle, floats (2/12)
`yuki_photo_maps.json` holds the hand-checked map from series name (or swivel/snap code) to image.
Every pick was checked against a contact sheet of the catalogue pages.
- Lines/leaders: the longest series-name prefix of the row name → `yuki/l-*.webp` (659 rows).
- Hooks: series prefix → `yuki/h-*.webp` (43 series). Pictures showing only a shank were left out.
- Swivels/snaps/rings: the code as a whole word in the name (EYRD, EYB, AEF …) → `yuki/t-<code>.webp`.
- Sinkers, beads, floats: exact series name → `yuki/t-*.webp`.
Not every row has a photo. Some have no clear picture in the catalogue (e.g. EYSQ-C, several floats, rigs, IGFA Orange), and a wrong photo is worse than none.
