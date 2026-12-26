# vf-retro-data · παλιές προγνώσεις ανέμου και METAR (Alkyon, μελέτη verification-retro-v1)

Ωμά δεδομένα, όπως ήρθαν. Τα γράφει ΜΟΝΟ το workflow «Wind retro sync» (tools/wind_retro.py). Κανένα αρχείο δεν ξαναγράφεται.

- `fc/<μοντέλο>/<μήνας>.jsonl.gz`: μία γραμμή ανά έκδοση μοντέλου. `ws` άνεμος, `wg` ριπές (kn), `wd` διεύθυνση (°), ανά ώρα από την ώρα της έκδοσης (UTC).
- `fc/sea20-land/…`, `fc/sea20-sea/…`: 20 σημεία θάλασσας (μελέτη wx-agree-v1), μόνο έκδοση 12:00 UTC, 37 ώρες· με το κελί της εφαρμογής και με κελί θάλασσας.
- `manifest/…`: τι περιμέναμε, τι ήρθε, κελιά, παράμετροι, αποτυπώματα.
- `metar/<ICAO>/<μήνας>.csv.gz`: μετρήσεις αεροδρομίων (μόνο αν εγκριθεί· αλλιώς μόνο κατάλογος στο `manifest/metar-catalog/`, με πλήθος γραμμών και αποτύπωμα).
- `verify/…`: δεύτερο κατέβασμα δείγματος και σύγκριση με το πρώτο.

Για όποιον τα χρησιμοποιήσει:
- Η ώρα που ΚΑΤΕΒΗΚΕ μια έκδοση (Δεκέμβριος 2026) δεν λέει πότε έγινε διαθέσιμη τότε. Το αρχείο δεν δίνει ώρα διαθεσιμότητας· τη θέτει το πρωτόκολλο της μελέτης.
- Το ECMWF IFS άλλαξε από Cycle 49r1 σε 50r1 στην έκδοση 12/5/2026 06 UTC (ανακοίνωση ECMWF). Για τα άλλα μοντέλα οι αλλαγές δεν έχουν ελεγχθεί.
- Πέρα από το ωριαίο εύρος κάθε μοντέλου οι ωριαίες τιμές είναι παρεμβολή του παρόχου και δεν σημαίνονται.
- Μισός μήνας έχει όνομα «.toΗΗ»· αν αργότερα γραφτεί και ο πλήρης, οι ίδιες εκδόσεις υπάρχουν δύο φορές: κρατιέται μία ανά έκδοση.
- Αρχείο `verify/*.diff*` σταματά κάθε νέα εγγραφή. Λύνεται μόνο με το χέρι, με γραπτή απόφαση (νέο αρχείο `verify/*.resolved.md`
  και μετονομασία του diff σε όνομα ΧΩΡΙΣ «.diff.», με κανονικό commit)· τίποτα δεν σβήνεται.

Πηγές:
- Weather data by Open-Meteo.com (CC BY 4.0, https://open-meteo.com/). Models: ECMWF IFS, DWD ICON-EU / ICON, NOAA NCEP GFS.
- METAR archive: Iowa Environmental Mesonet, Iowa State University (https://mesonet.agron.iastate.edu/). Terms: https://mesonet.agron.iastate.edu/disclaimer.php (public domain, attribution appreciated; checked 2026-12-25). Original reports: national meteorological services / airports.
