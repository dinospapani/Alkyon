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

## Επόμενα
- `generic.py`: γενικός εξαγωγέας. Για κάθε πίνακα με «Ref.» βγάζει τον τίτλο πάνω από τον πίνακα και την πλησιέστερη εικόνα με διαφάνεια.
  - Δοκιμάστηκε σε καλάμια και αγκίστρια Fishus (σελ. 3-13, 89-99). Θέλει ένωση των πινάκων «Ref./Name» με τους πίνακες χαρακτηριστικών στα καλάμια.
- Yuki (324 σελ.):
  - μοιρασμένος ανά ενότητα: καλάμια ~5-80, μηχανές ~80-125, νήματα ~130-165, terminal tackle ~165-324
  - έξω μένουν ρούχα, καρέκλες και τσάντες
