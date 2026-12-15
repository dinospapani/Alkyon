/* Alkyon · score-config2: ο ΝΕΟΣ βαθμός «με τεκμήρια» (Στάδια Ι + Λ, Dinos 14/12 19:46 / 20:38 / 20:44, έναρξη 15/12 01:31).
   ΜΟΝΟ δεδομένα· η λογική είναι στο score-core.js (hour2/explain2). Ο παλιός βαθμός (score-config.js, 2026.12-1 = βάρη 2026.11-1 + νέο παράθυρο)
   υπολογίζεται ΚΡΥΦΑ δίπλα στον νέο (scoreOld) για τη σύγκριση 150/10/30.
   Λ: ο Δείκτης μετρά ΜΟΝΟ τα ψάρια· άνεμος/κύμα/ριπές/καταιγίδα δεν μπαίνουν εδώ, είναι η χωριστή πύλη θάλασσας (✓/⚠/⛔, όρια χρήστη).
   Πηγές: claude/alkyon-bite-evidence-research-2026-12-14.md (3 γύροι, ~130 πηγές). Κανόνας μετατροπής: πόντοι ≈ 15·ln(λόγος αλιευμάτων).
   Οι τιμές είναι ΚΡΙΣΗ από τη βιβλιογραφία, όχι προσαρμογή σε δικά μας δεδομένα· αλλάζουν μόνο με νέα έκδοση. */
(function(g){
'use strict';
g.AlkyonScoreConfig2={
  version:'2026.12-3',
  base:50,
  /* μαλακή συμπίεση (3ος έλεγχος): score = 50 + amp·tanh(raw/scale), αντί για σκληρό όριο 5–98 */
  squash:{amp:48,scale:40},
  /* ομάδες με όριο: μέσα στο φως και στο νερό μετρά μόνο ο ισχυρότερος όρος (θετικός) + ο ισχυρότερος αρνητικός */
  groupCap:12,
  light:{
    /* λυκαυγές/σούρουπο χωρίς είδος: έως +10, γραμμικά στα 75′ (Reebs 2002, Kuparinen 2010) */
    twilight:{window:75,max:10},
    midday:{from:660,to:900,d:-4},
    /* δραστηριότητα ανά 3ωρο από το SPKB (tod 0–1): ±6 */
    tod:{amp:6},
    /* καλαμάρι στη δύση: ~2,6× στα 30′ (Cabanellas-Reboredo) → +12, γραμμικά ως τα 90′ */
    squidDusk:{within:60,max:12,span:90},
    /* συναγρίδα τη νύχτα (Frontiers 2022, Sci Rep 2017) */
    dentexNight:-10,
    nightPad:60
  },
  moon:{
    /* ψάρεμα τη νύχτα ΜΕ φώτα (καλαμάρι, σαφρίδι/σκουμπρί στο φως): πανσέληνος −12 × (1 − σύννεφα) (Masuda 2014, Shikata)· «σκοτεινή νύχτα
       μετά τα μεσάνυχτα» (ηλικία ~3–9 μέρες) +4. Χωρίς φώτα / τη μέρα: 0 (υπόθεση). Κυνηγός (mahi-mahi) πανσέληνος +3· ροφός νέα → α' τέταρτο +2 */
    lightsFull:-12, darkAfterMidnight:4, darkAge:[3,9], mahiFull:3, grouperWax:2,
    cloudClass:{clear:0,part:0.5,over:0.9}
  },
  water:{
    /* θερμοκρασία νερού ως προς το είδος: μέσα στο εύρος έως +10 (κορυφή στη μέση), έξω −2,5/°C έως −10 */
    sst:{inMax:10,perDeg:2.5,outMax:10},
    /* εποχή από το SPKB (m 0–3) → −10…+10 */
    season:{amp:10},
    sstDrop:{deg:2,d:-5},
    /* θολότητα / 1–3 μέρες μετά από καταιγίδα / δυνατή βροχή 48 h: ΕΝΑΣ όρος (−5 όραση/τεχνητά, +3 λαβράκι/γοφάρι, −2 αλλιώς) */
    turbid:{rain48:20, sight:-5, likes:3, other:-2, storm:-5},
    amberjackWinter:{months:[11,0,1,2],d:-8}
  },
  weather:{
    /* πίεση: χωρίς σταθερή επίδραση (Kuparinen 2010, Golden 2021)· μόνο η γρήγορη πτώση −2. «Guy 1992» = υπόθεση Alkyon, όχι μελέτη αλιευμάτων */
    pressure:{fast:-2},
    squidLowPres:{lt:1012,d:2},
    /* συννεφιά μόνο τη μέρα (Golden 2021: καμία· Manns: λίγο +) */
    cloudDay:{clear:0,part:1,over:2},
    rainProb:{from:70,d:-2},
    /* καλαμάρι: ο άνεμος μετρά στο τσίμπημα (~−16 % ανά m/s, Cabanellas-Reboredo) */
    squidWind:[{lt:8,d:3},{gt:14,d:-4},{d:0}],
    /* λαβράκι από ακτή: λίγος αφρός βοηθά (0,5–1,5 m) */
    seabassFoam:{from:0.5,to:1.5,d:3},
    /* λίμνη: θερμοκρασία αέρα (ρηχό νερό) και ελαφριά βροχή όπως πριν */
    lakeTemp:[{lt:8,d:-4},{lt:14,d:-1},{le:27,d:3},{le:32,d:0},{d:-4}],
    lakeRain:[{ge:40,lt:75,d:1},{d:0}]
  },
  /* ποια είδη ανήκουν πού (regex στο λατινικό/ελληνικό όνομα) */
  kinds:{
    squid:'loligo|sepioteuthis|καλαμάρ|squid',
    dentex:'dentex dentex|συναγρίδ',
    amberjack:'seriola|μαγιάτικ|amberjack',
    mahi:'coryphaena|κυνηγ|mahi|dorado',
    grouper:'epinephelus|mycteroperca|ροφ|grouper',
    seabass:'dicentrarchus|λαβράκ|seabass|sea bass',
    bluefish:'pomatomus|γοφάρ|bluefish',
    sight:'seriola|sarda|thunnus|euthynnus|auxis|scomber|trachurus|coryphaena|sphyraena|dentex dentex|μαγιάτικ|παλαμίδ|τόνο|σκουμπρ|σαφρίδ|κυνηγ|λούτσ|συναγρίδ'
  },
  /* απαγορευμένα για ερασιτέχνες ανά χώρα → «απαγορεύεται» αντί για βαθμό (laws-local) */
  closed:{ cy:'xiphias|ξιφ', gr:'xiphias|ξιφ|thunnus thynnus|τόνος' },
  /* ΥΠΟΘΕΣΕΙΣ με βάρος 0: υπολογίζονται και αποθηκεύονται (explain2 → hyp), ΔΕΝ φαίνονται ως «+0» */
  hyp:['solunarMajor','solunarMinor','preFront','postFront','moonNoLights','tideRange','windOnshore'],
  solunar:{major:45,minor:30},
  /* m-good 1.14.287 (Dinos 15/12 12:46 «Ναι»): όρια από εκατοστημόρια του ΝΕΟΥ Δείκτη. Workflow «Alkyon score thresholds» run 49458097539
     (ERA5, 12 σημεία Κύπρου/Ελλάδας, όλα τα ψάρια, n=10.277 ώρες φωτός): p50=50 · p80=56 · p90=59.
     Καλή = πάνω 20% (p80) · Πολύ καλή = πάνω 10% (p90) · Μέτρια = από τη διάμεσο. Ανά είδος/περιοχή/μέθοδο: Δείκτης v3.
     legacy: τα παλιά όρια ειδοποιήσεων (65–85, προεπιλογή 75) του παλιού βαθμού → ίδιο νόημα στη νέα κλίμακα. */
  levels:{vgood:59,good:56,fair:50,src:'p80/p90 ERA5 2026-12-15',alert:56,alertOpts:[50,53,56,59,62],legacy:{65:53,70:56,75:56,80:59,85:62}}
};
(function fr(o){ if(o&&typeof o==='object'&&!Object.isFrozen(o)){ Object.freeze(o); for(var k in o) fr(o[k]); } })(g.AlkyonScoreConfig2);
})(typeof self!=='undefined'?self:this);
