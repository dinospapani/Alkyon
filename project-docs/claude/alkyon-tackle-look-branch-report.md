# Alkyon · Αναφορά branch `tackle-look` (1.14.121) · 4/12/2026

**Βάση:** main `8eed99f` (1.14.120). **Commits:** `bcbca1e`, `729926a`, `5192a76` (στο GitHub: `origin/tackle-look`).
**ΣΤΟΠ: όχι merge, build ή upload χωρίς εντολή.** NOT VERIFIED ON REAL DEVICE.
Το brief εγκρίθηκε στις 4/12 19:45 («Ναι»), μαζί με τα 8α–8ε. Η δοκιμή των 3 τεχνητών εγκρίθηκε στις 19:57 («Ναι μου αρέσουν»).
Το `packs-a` περιμένει ακόμα (δεν έγινε merge).

## Τι έγινε
### Εικόνες (ChatGPT στο Chrome του Dinos)
- **Κάρτες «Είδος»:** 9 εικόνες στο στυλ του mockup του Dinos (Rod, Reel, Main line, Leader, Hook, Lure, Accessory, Set, Other), στο `img/tk3/k-*.webp`. Τετράγωνες, με την εικόνα να γεμίζει την κάρτα και το όνομα μέσα της. Το κύριο νήμα βάφεται (κωδικός χρώματος, πράσινο στην κάρτα).
- **Λίστα εξοπλισμού (χωρίς φωτογραφία):** καινούργια `g-rod`, `g-reel`, `g-hook`, `g-set`, `g-other`, `g-leader`, `g-acc-swivel` και `g-line` (+μάσκα), στο ίδιο στυλ.
- **23 τεχνητά:** καινούργιες εικόνες. Τα 22 έχουν κωδικούς χρώματος (πλάτη κόκκινη, κοιλιά μπλε) και βάφονται όπως πριν (`mk3d.py`). Το «Άλλο» είναι σε φυσικά χρώματα (κουτάλι, σιλικόνη, φτερό).
  - Η καλαμαριέρα δεν έχει πια αγκάθια στην πλάτη.
  - Η ζόκα έχει φυσικό μάτι. Η προεπιλογή του 2ου χρώματος έγινε σκούρα (`#1f262c`) αντί για γαλάζια.
- Prompts: όπως στο `claude/alkyon-lure-ai-prompts-2026-12-03.md`, με το νέο στυλ. Πηγές στα Windows Downloads (`alkyon-kind-*`, `alkyon-l3-*`, `alkyon-l4-*.png`).

### Φόρμα «Νέο κομμάτι»
- **«📚 Βιβλιοθήκη · αριθμός» και «📷 Ετικέτα»:** δύο ίσα κουμπιά αμέσως κάτω από το «Είδος», πριν από το «Όνομα». Ο αριθμός είναι τα μοντέλα του είδους (π.χ. 7.047 καλάμια).
- **Είδος τεχνητού:** κάρτες 5:4 με το όνομα μέσα. Σύντομα ονόματα μέσα στην ομάδα, σε μία γραμμή (Plug, Squid, Skirt, Feather, Slow pitch, Μεταλλικό…). Το πλήρες όνομα μένει στο title.
- **Μαζεμένες ομάδες:** η κεφαλίδα δείχνει έως 4 μικρές εικόνες και ανοίγει/κλείνει με ένα πάτημα. Ανοιχτή μένει η ομάδα του επιλεγμένου.
- **Άδεια οθόνη Εξοπλισμού:** γραμμή για τη βιβλιοθήκη (πάνω από 29.000 μοντέλα).

### Βιβλιοθήκη
- **Χωρίς φωτογραφία:** μικρό ουδέτερο (ασημί) σχέδιο σε σκούρο φόντο, όχι μεγάλη γκρι κάρτα με χρώματα που δεν είναι του προϊόντος.
- **«N χρώματα»** όπου ο κατάλογος τα γράφει (cols ή «colours:»).
- **Δεύτερη γραμμή:** είδος · μέγεθος · βάρος, χωρίς ό,τι γράφει ήδη το όνομα (π.χ. «Squid jig · 5,5 g»).
- **Ίδια ονόματα:** το φίλτρο λέει «Slow pitch jigs», ίδιο με την κάρτα.
- **Διορθώσεις είδους (90):** `tools/tackle-data/rules.mjs` → `fixKind`.
  - Μόνο σίγουρες λέξεις-κλειδιά, για «συρτής» (skirt, jet head), καλαμαριέρες συρτής και σουπιές.
  - Είδος για τις σειρές χωρίς είδος του `base.js`.
  - Εξαιρέσεις με το χέρι: Illex Squirrel → jerk, Illex Chubby → crank, Rapala Tail Dancer → crank. Το Yo-Zuri 3D Inshore μένει χωρίς είδος, γιατί είναι μικτή σειρά.
  - Δεν μπαίνουν στο skirt: VMC Neko Skirt, Blue Fox Skirt Kit, DTD Blinker Lignjic.
- **Αγγλικά ονόματα (1.326):** `enName` με λεξικό όρων. Το build γράφει `E?[en]:[el]`. Στα αγγλικά δεν μένει κανένα ελληνικό όνομα, και στα ελληνικά μένει το ελληνικό. Οι γενικές μάρκες στα αγγλικά (Metal, Silicone…) πάνε στο «No brand».
- **Πιο φυσικά αγγλικά (5192a76, Dinos 20:24 «διόρθωσέ τα»):**
  - το είδος μπαίνει μετά το μοντέλο και πριν από τα μεγέθη ή τους κωδικούς
  - τα επίθετα πριν από το ουσιαστικό, και η γενική πρώτη
  - χωρίς διπλό είδος, π.χ. «Παραμάνες W Snap» → «W Snap»
  - πλήρης λίστα: `claude/alkyon-tackle-look-en-names.md`
- Μέγεθος `tackle-lib-lure.js`: 969 KB (όριο 1,2 MB).

## Tests
- `tests/unit/tackle-look.test.mjs` (5 tests) και όλα τα unit: **472/472 ✓** τοπικά (με τους νέους ελέγχους για τα αγγλικά).
- `tests/run.py`: ενημερώθηκαν οι έλεγχοι για τα σύντομα ονόματα και για τα k-* χωρίς μάσκα. Η πλήρης σουίτα τρέχει στο CI του branch.
- Έλεγχος οθόνης τοπικά (Playwright, 412 px, ΕΛ ανοιχτό / EN σκούρο): φόρμα, ομάδες μαζεμένες και ανοιχτές, βιβλιοθήκη JLC και Exelixsea, χωρίς σφάλματα.

## Τι ΔΕΝ άλλαξε
AlkyonScore, Best Spots, ML, αποθηκευμένος εξοπλισμός, φωτογραφίες DTD/KZ/Misaki/Fishus/Yuki, τα αρχεία `tools/tackle-data/*.json`. Οι διορθώσεις γίνονται στο build.

## Για τη δοκιμή στο κινητό (NOT VERIFIED ON REAL DEVICE)
- Βάψιμο των νέων τεχνητών σε Android/iPhone (μάσκες CSS στο WebView)
- Κάρτες 4 στηλών σε μικρή οθόνη
- Άνοιγμα/κλείσιμο ομάδων
- Αριθμός στη «Βιβλιοθήκη»

## Λίστα διορθώσεων είδους (αρχείο | μάρκα | μοντέλο | πριν | μετά)
- jlc.json | JLC | Trolling Target 140 mm | troll | skirt
- jlc.json | JLC | Trolling Tormentor 140 mm | troll | skirt
- jlc.json | JLC | Trolling Pegasus 230 mm | troll | skirt
- jlc.json | JLC | Trolling Smoker 220 mm | troll | skirt
- jlc.json | JLC | Trolling Atlantic 215 mm | troll | skirt
- jlc.json | JLC | Trolling Striker 190 mm | troll | skirt
- jlc.json | JLC | Trolling Devil 170 mm | troll | skirt
- jlc.json | JLC | Trolling Predator 170 mm | troll | skirt
- jlc.json | JLC | Trolling Alborán 165 mm | troll | skirt
- williamson.json | Williamson | High Speed Sailfish Catcher 65 | troll | skirt
- williamson.json | Williamson | High Speed Sailfish Catcher 45 | troll | skirt
- williamson.json | Williamson | High Speed Sailfish Catcher 25 | troll | skirt
- williamson.json | Williamson | Sailfish Catcher 4 | troll | skirt
- williamson.json | Williamson | Sailfish Catcher 5 | troll | skirt
- williamson.json | Williamson | Dorado Catcher 4 | troll | skirt
- williamson.json | Williamson | Dorado Catcher 6 | troll | skirt
- williamson.json | Williamson | Soft Dorado Catcher 6 | troll | skirt
- williamson.json | Williamson | Wahoo Catcher 6 | troll | skirt
- base.js | Rapala | X-Rap |  | minnow
- base.js | Rapala | Countdown |  | minnow
- base.js | Rapala | Skitter Pop |  | popper
- base.js | Rapala | Shadow Rap |  | minnow
- base.js | Rapala | Original Floater |  | minnow
- base.js | Rapala | Husky Jerk |  | jerk
- base.js | Rapala | Max Rap |  | minnow
- base.js | Rapala | Sub Walk |  | pencil
- base.js | Rapala | Tail Dancer |  | crank
- base.js | Yo-Zuri | Crystal Minnow |  | minnow
- base.js | Yo-Zuri | Mag Darter |  | pencil
- base.js | Yo-Zuri | Pins Minnow |  | minnow
- base.js | Duo | Realis Jerkbait |  | jerk
- base.js | Duo | Press Bait |  | pencil
- base.js | Duo | Tide Minnow |  | minnow
- base.js | Duo | Bay Ruf |  | minnow
- base.js | Duo | Beach Walker |  | pencil
- base.js | Duo | Drag Metal Cast |  | jig
- base.js | Berkley | Gulp |  | soft
- base.js | Berkley | PowerBait |  | soft
- base.js | Berkley | Hit Stick |  | minnow
- base.js | Berkley | Flicker Shad |  | soft
- base.js | Savage Gear | Sandeel |  | soft
- base.js | Savage Gear | Salt Pulse Tail |  | soft
- base.js | Illex | Squirrel |  | jerk
- base.js | Illex | Chubby |  | crank
- base.js | Daiwa | Emeraldas Egi |  | egi
- base.js | Shimano | Colt Sniper |  | popper
- base.js | Shimano | Cardiff |  | crank
- base.js | Shimano | Sephia Egi |  | egi
- base.js | Yamashita | Egi-Oh |  | egi
- base.js | Storm | 360GT |  | soft
- base.js | Williamson | Benthos Jig |  | jig
- base.js | Williamson | Kensaki Jig |  | jig
- base.js | Williamson | Abyss Jig |  | jig
- base.js | Zerek | Live Shrimp |  | soft
- base.js | Fiiish | Black Minnow |  | minnow
- base.js | Svartzonker | McRubber |  | soft
- base.js | Spro | Bronzeye |  | popper
- base.js | Zoom | Trick Worm |  | soft
- base.js | Mepps | Aglia |  | spin
- base.js | Mepps | Black Fury |  | spin
- base.js | Mepps | Comet |  | spin
- base.js | Mepps | Syclops |  | spoon
- base.js | Abu Garcia | Toby |  | spoon
- base.js | Abu Garcia | Droppen |  | spin
- base.js | Μεταλλικό | Jig |  | jig
- base.js | Μεταλλικό | Slow jig |  | slow
- base.js | Μεταλλικό | Casting jig |  | jig
- base.js | Μεταλλικό | Κουτάλι |  | spoon
- base.js | Σιλικόνη | Shad |  | soft
- base.js | Σιλικόνη | Grub |  | soft
- base.js | Σιλικόνη | Paddle tail |  | soft
- base.js | Ψεύτικο | Minnow |  | minnow
- base.js | Ψεύτικο | Popper |  | popper
- base.js | Ψεύτικο | Stickbait |  | pencil
- base.js | Ψεύτικο | Crankbait |  | crank
- base.js | Williamson | Benthos Speed Jig |  | jig
- base.js | Shimano | Butterfly Flat-Fall |  | slow
- base.js | Daiwa | Saltiga SK Slow Pitch |  | slow
- base.js | Mustad | Moonriser |  | jig
- base.js | AnglerCo | Imposter |  | slow
- base.js | Seafloor Control | Messiah |  | jig
- base.js | Seafloor Control | Secret Rector |  | jig
- base.js | Megabass | Vision 110 |  | jerk
- base.js | Megabass | X-80 |  | jerk
- base.js | Halco | Roosta Popper |  | popper
- base.js | JLC | Xoco 150 mm | other | trsq
- base.js | DTD | Trolling Turbo Skusa DD 9 cm | troll | egi
- base.js | DTD | Knez 90 trolling | troll | egi
- base.js | KZ Lures | Devilman Trolling Squid Jig 130 mm | troll | egi
- base.js | KZ Lures | Xibia MonsterFishing Cuttlefish | other | trsq
