// @ts-nocheck
globalThis.__ALKYON_EDGE_BUILD = '227c5e6620df';
// Alkyon «watch» Edge Function. Παράγεται από build_edge.py (forecast.js + v4/data-el.js + watch-index.ts). Μην το επεξεργάζεσαι στο χέρι.
globalThis.self = globalThis.self || globalThis;
// ---- om-route.js ----
/* Alkyon · om-route (wx-proxy-srv 1.14.192, Κ5.1 + Κ1.40, Dinos 7/12 16:39–16:41 «ναι», τρόπος Β): οι κλήσεις του SERVER μας στο Open-Meteo
   (Supabase functions quick-processor / watch / water-clarity / wind-grid και GitHub Actions safety-job) περνούν από τον Worker «wx»
   (κοινή μνήμη + ένας μετρητής) με την κεφαλίδα x-alkyon-srv. ΜΟΝΙΜΗ εφεδρεία: αν ο Worker δεν απαντά → απευθείας στο Open-Meteo, με το
   εμπορικό κλειδί (customer-…, OM_KEY) αν υπάρχει — επιτρέπεται, γιατί ο server είναι δικός μας. Οι ειδοποιήσεις ασφαλείας δεν εξαρτώνται
   ποτέ μόνο από τον Worker.
   wx-srv-on (7/12 20:41, Dinos «ό,τι μου πεις, να τελειώσουμε γρήγορα»): μέσω Worker ΑΠΟ ΠΡΟΕΠΙΛΟΓΗ, χωρίς να χρειάζεται secret. Ο server μας
   κάνει λίγες κλήσεις (πολύ κάτω από τα όρια IP 1.200/300 του Worker)· αν ξεπεραστούν ή πέσει ο Worker → απευθείας (μόνιμη εφεδρεία).
   Ρυθμίσεις (προαιρετικές): WX_SRV_KEY (= SRV_KEY του Worker → χωρίς όρια IP) · OM_KEY (μετά τη συνδρομή) · WX_BASE · WX_OFF=1 (απευθείας, όπως πριν).
   Πηγή: om-route.js — μπαίνει αυτόματα από το build_edge.py. */
(function () {
  var G = globalThis; if (G.__alkyonOmRoute || typeof G.fetch !== 'function') return; G.__alkyonOmRoute = 1;
  var F = G.fetch.bind(G);
  var env = function (k) { try { if (typeof Deno !== 'undefined' && Deno.env) return (Deno.env.get(k) || '').trim(); } catch (e) {} try { return String((G.process && G.process.env && G.process.env[k]) || '').trim(); } catch (e) { return ''; } };
  var RE = /^https:\/\/(api|archive-api|marine-api|geocoding-api)\.open-meteo\.com\/v1\/([a-z_]+)\?(.*)$/;
  G.__alkyonOmStat = { worker: 0, direct: 0 };
  G.fetch = function (input, init) {
    var u = typeof input === 'string' ? input : (input && input.url) || '', m = RE.exec(u), meth = (init && init.method) || (input && input.method) || 'GET';
    if (!m || String(meth).toUpperCase() !== 'GET') return F(input, init);
    var sk = env('WX_SRV_KEY'), key = env('OM_KEY'), base = env('WX_BASE') || 'https://alkyonfishing.com/wx', off = env('WX_OFF') === '1';
    var direct = function () { G.__alkyonOmStat.direct++;
      if (key && m[1] !== 'geocoding-api') return F('https://customer-' + m[1] + '.open-meteo.com/v1/' + m[2] + '?' + m[3] + '&apikey=' + encodeURIComponent(key), init);
      return F(u, init); };
    if (off) return direct();
    var h = {}; try { var ih = init && init.headers; if (ih && typeof ih.forEach === 'function' && !Array.isArray(ih)) ih.forEach(function (v, k) { h[k] = v; }); else if (ih) Object.assign(h, ih); } catch (e) {}
    if (sk) h['x-alkyon-srv'] = sk;
    return F(base.replace(/\/$/, '') + '/om/' + m[1] + '/v1/' + m[2] + '?' + m[3], Object.assign({}, init || {}, { headers: h }))
      .then(function (r) { if (r.ok) { G.__alkyonOmStat.worker++; return r; } return direct(); },
        function (e) { if (init && init.signal && init.signal.aborted) throw e; return direct(); });
  };
})();
// ---- /om-route.js ----
// ---- score-config.js ----
/* Alkyon · score-config: τα ΒΑΡΗ και τα ΟΡΙΑ του βαθμού ψαρέματος. ΜΟΝΟ δεδομένα, καθόλου λογική.
   Η λογική είναι στο score-core.js. Φορτώνεται πριν από το score-core.js και το forecast.js (σελίδα, service worker, server, ρολόι).

   ΕΚΔΟΣΗ: κάθε αλλαγή αριθμού εδώ αλλάζει τον βαθμό που βλέπει ο χρήστης. Γι' αυτό:
   - αλλάζει ΚΑΙ το «version» (π.χ. '2026.12-1'), ώστε κάθε αποθηκευμένη πρόβλεψη να ξέρει με ποια βάρη βγήκε·
   - η προηγούμενη έκδοση μένει ως αναφορά στα tests (tests/unit/golden) και η διαφορά τεκμηριώνεται (τι, γιατί, bug ή πρόθεση).
   Η έκδοση 2026.11-1 έχει ΑΚΡΙΒΩΣ τους αριθμούς που είχε το forecast.js στην 1.14.83 (έλεγχος ισοτιμίας: tests/unit/score-parity.test.mjs).

   Κανόνες βημάτων: λίστα που διαβάζεται με τη σειρά· ισχύει ο πρώτος κανόνας που ταιριάζει.
   lt: <   le: ≤   gt: >   ge: ≥   (χωρίς συνθήκη = «αλλιώς»)   d: πόσους βαθμούς προσθέτει.
   Μονάδες (ίδιες σε εφαρμογή και server): άνεμος/ριπή kn · κύμα m · πίεση hPa · θερμοκρασία °C · βροχή: πιθανότητα % ΚΑΙ mm/ώρα (δύο πεδία) · συννεφιά %. */
(function(g){
'use strict';
g.AlkyonScoreConfig={
  version:'2026.12-1',
  base:50,
  clamp:[5,98],
  /* «μόνο τσίμπημα» (bite): σαν να ήταν ήρεμη η θάλασσα */
  neutral:{wind:8,wave:0.3},
  /* όταν το κύμα λείπει (π.χ. λίμνη ή χωρίς θαλάσσιο μοντέλο) ο βαθμός υπολογίζεται με αυτή την τιμή· το data contract το σημειώνει ως «default» */
  waveDefault:0.5,
  /* τάση πίεσης 3 ωρών. Οι μελέτες δεν βρίσκουν σταθερή επίδραση (Stoner 2004: υπάρχει, δεν επαληθεύτηκε για πίεση)· μικρό + στην άνοδο («Guy 1992» = υπόθεση Alkyon: μελέτη κίνησης σε λίμνη, χωρίς αλιεύματα· έλεγχος πηγών 14/12), μικρότερο στην απότομη πτώση */
  pressure:{slow:3,stable:3,rise:4,fast:1}, pressureDefault:'stable',
  cloud:{clear:0,part:2,over:4}, cloudDefault:'part',
  gust:[{ge:35,d:-10},{ge:28,d:-5},{d:0}],
  storm:{code:95,d:-15},
  rainProb:{from:70,d:-2},
  /* προφίλ ψαρέματος (εκτίμηση, όχι επικυρωμένη). Ό,τι άλλο εκτός από shore/lake/spear = boat */
  profiles:{
    boat:{ wind:[{lt:5,d:2},{le:12,d:4},{le:18,d:-3},{le:25,d:-12},{d:-25}],
           wave:[{le:0.5,d:3},{le:1,d:0},{le:1.5,d:-6},{le:2,d:-15},{d:-25}] },
    /* στεριά: αντέχει λίγο περισσότερο άνεμο, αλλά το δυνατό κύμα στην ακτή είναι επικίνδυνο */
    shore:{ wind:[{lt:5,d:2},{le:14,d:4},{le:20,d:-2},{le:27,d:-12},{d:-25}],
            wave:[{le:0.5,d:3},{le:1,d:1},{le:1.5,d:-5},{le:2,d:-16},{d:-28}] },
    /* λίμνη: δεν μετράει κύμα θάλασσας· θερμοκρασία αέρα ως ένδειξη για το ρηχό νερό· ελαφριά βροχή συχνά βοηθά */
    lake:{ wind:[{lt:5,d:3},{le:12,d:4},{le:18,d:-3},{le:25,d:-12},{d:-25}],
           wave:null,
           temp:[{lt:8,d:-4},{lt:14,d:-1},{le:27,d:3},{le:32,d:0},{d:-4}],
           rainProb:[{ge:40,lt:75,d:1},{d:0}] },
    /* ψαροντούφεκο: χαμηλό κύμα και ήπιος άνεμος μετράνε πολύ */
    spear:{ wind:[{lt:5,d:3},{le:10,d:4},{le:15,d:-6},{le:22,d:-16},{d:-28}],
            wave:[{le:0.3,d:4},{le:0.6,d:0},{le:1,d:-10},{le:1.5,d:-22},{d:-35}] }
  },
  /* φως: λυκαυγές/λυκόφως έως «window» λεπτά από ανατολή ή δύση (γραμμικά έως «max»)· μεσημέρι 11:00–15:00 */
  light:{ twilight:{window:75,max:14}, midday:{from:660,to:900,d:-4} },
  /* περίοδοι Knight από ακριβείς ώρες σελήνης: κύρια ±45′ +6 (μισό έως ±75′), δευτερεύουσα ±30′ +3 */
  solunar:{ major:{window:45,d:6,extra:30,dExtra:3}, minor:{window:30,d:3} },
  /* είδος-στόχος: θερμοκρασία θάλασσας ως προς το εύρος του είδους (knowledge.js)· ειδικοί κανόνες μόνο όπου υπάρχει μελέτη */
  species:{
    sst:{perDeg:2.5,max:10},
    order:['squid','sword'],
    kinds:{
      /* καλαμάρι (Cabanellas-Reboredo κ.ά. 2012): νέα σελήνη, λίγος άνεμος, χαμηλή πίεση, πιο κρύα θάλασσα, στενό παράθυρο στη δύση */
      squid:{ match:'loligo|καλαμάρ|squid', moonAmp:5, coldBonus:3, biteKeepsWind:true,
              wind:[{lt:8,d:3},{gt:14,d:-4},{d:0}], pres:[{lt:1012,d:3},{gt:1018,d:-2},{d:0}],
              dusk:{within:60,max:8,span:90} },
      /* ξιφίας (Ceyhan κ.ά. 2018, Αν. Μεσόγειος): καμία επίδραση σελήνης → χωρίς περιόδους solunar */
      sword:{ match:'xiphias|ξιφ|swordfish', noSolunar:true }
    }
  },
  /* «ο δείκτης μαθαίνει» (κοινά ευρήματα bite_stats): μόνο ισχυρά ευρήματα, συρρίκνωση n/(n+shrink), όριο πολλαπλασιαστή */
  learn:{shrink:60,min:0.85,max:1.15,minN:15},
  /* παράθυρο ημέρας: η μεγαλύτερη συνεχόμενη σειρά ωρών έως «within» βαθμούς κάτω από την καλύτερη· ώρες φωτός = ανατολή−pad έως δύση+pad (λεπτά) */
  window:{within:6,daylightPad:60},
  /* ΕΓΚΥΡΗ ΕΞΟΔΟΣ ΨΑΡΕΜΑΤΟΣ για την αξιολόγηση του βαθμού (ο κανόνας είναι στο score-core.js: session). Διάρκεια από minMin λεπτά έως maxHours ώρες. */
  session:{minMin:20,maxHours:16},
  /* 1.14.87 (P1.3a): πόσα πραγματικά δεδομένα χρειάζονται για να αξιολογηθεί ο βαθμός (και να ανοίξει το πλήρες P1.3). Ίδια όρια με το εργαλείο αξιολόγησης του P1.2.
     Μόνο πληροφορία: ο μετρητής ετοιμότητας τα δείχνει, ΔΕΝ ενεργοποιεί ούτε αλλάζει τίποτα στον βαθμό ή στη μάθηση. */
  evalGate:{minTrips:150,minUsers:10,minPos:30,minDelta:0.03},
  /* προεπιλεγμένα όρια «ασφαλούς» ώρας (ο χρήστης τα αλλάζει: alkyon-limits) */
  limits:{wind:14,wave:0.9,gust:24},
  /* κλάσεις συνθηκών (για τη μάθηση): όρια «μικρότερο από» με τη σειρά· κλάση = πόσα όρια ξεπερνά η τιμή */
  bins:{
    sun:{nightPad:60,edge:90,midHalf:120},
    presLevel:[1010,1015,1020], wind:[5,10,15], wave:[0.3,0.6,1],
    rainMm:0.2, afterSet:[60,180,360], preDawn:90, moonPhases:8,
    dark:{dayPad:90,cloudDefault:{clear:10,over:85,other:45},cloudDim:0.8,cuts:[0.05,0.25]},
    thermocline:[20,50], chl:[0.04,0.07,0.12], sst:[16,19,22,25]
  },
  /* επίπεδα για τις οθόνες και τις ειδοποιήσεις. ΔΕΝ χρησιμοποιούνται ακόμα από τον κώδικα (P1.2): καταγράφονται εδώ οι τιμές που είναι σήμερα διάσπαρτες */
  levels:{good:70,fair:50,dayExcellent:80,dayGood:70,alert:75,alertEve:-5,alertWorse:-8,nextGood:60},
  /* βεβαιότητα (Low / Medium / High): από την ποιότητα των δεδομένων, ΟΧΙ από τον βαθμό.
     Επίπεδο = το χαμηλότερο από «πληρότητα» και «ορίζοντας», μείον τις προσαρμογές.
     Οι προσαρμογές «τοπικότητα» και «τεκμήρια» έχουν βάρος 0 μέχρι να δείξει η αξιολόγηση (P1.2) ότι αξίζουν· καταγράφονται όμως στο αποτέλεσμα. */
  confidence:{
    levels:['low','medium','high'],
    /* πληρότητα: ποια δεδομένα είναι απαραίτητα (χωρίς αυτά: low) και ποια σημαντικά (λείπει ένα: έως medium· λείπουν ≥ 2: low) */
    required:['wind'], important:['wave','sst'],
    /* το κύμα δεν μετρά στη λίμνη */
    notNeeded:{lake:['wave','sst']},
    /* ορίζοντας σε ημέρες από σήμερα: έως highTo → high, έως mediumTo → medium, μετά low */
    horizon:{highTo:2,mediumTo:5},
    adjust:{modelDisagree:-1,noLocal:0,evidenceStrong:0}
  },
  /* data contract: μονάδα κάθε μεταβλητής. Ίδιο σε εφαρμογή και server. */
  units:{ wind:'kn',gust:'kn',windDir:'deg',wave:'m',wavePeriod:'s',current:'kn',currentDir:'deg',pressure:'hPa',pressureTrend:'class',
          sst:'°C',airTemp:'°C',rainProb:'%',rainMm:'mm/h',cloud:'%',moonPhase:'0-1',moonIllum:'0-1',moonAlt:'deg',
          tide:'class',seaLevel:'m',depth:'m',slope:'%',clarity:'m',chl:'mg/m3',thermocline:'m',frontChl:'log10/km',frontSst:'°C/km',
          minute:'min',month:'1-12',weatherCode:'wmo' },
  quality:['meas','model','est','default','missing']
};
/* τα βάρη δεν αλλάζουν την ώρα που τρέχει η εφαρμογή: κάθε αλλαγή γίνεται εδώ, με νέα έκδοση */
(function fr(o){ if(o&&typeof o==='object'&&!Object.isFrozen(o)){ Object.freeze(o); for(var k in o) fr(o[k]); } })(g.AlkyonScoreConfig);
})(typeof self!=='undefined'?self:this);

// ---- score-config2.js ----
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

// ---- score-core.js ----
/* Alkyon · score-core (AlkyonScore): ο ΕΝΑΣ πυρήνας του βαθμού ψαρέματος.
   Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο, χωρίς localStorage, χωρίς ρολόι. Ίδιο αρχείο σε σελίδα, service worker, server και ρολόι.
   Τα βάρη και τα όρια είναι ΜΟΝΟ στο score-config.js (AlkyonScoreConfig)· εδώ δεν υπάρχει κανένας αριθμός βαθμού.

   Τι δίνει:
   - hour(sm, hr, w, ctx)      → βαθμός ώρας (ακέραιος). Ίδιο αποτέλεσμα με το hourScore της 1.14.83 για το config 2026.11-1.
   - explain(sm, hr, w, ctx)   → {score, raw, base, reasons:[{k,d,v,unit}], cfg}: κάθε όρος που μπήκε στον βαθμό, με την τιμή που τον προκάλεσε.
   - window(hours, cand, key)  → {best, win}: το παράθυρο της ημέρας (ένας αλγόριθμος για βαθμό, τσίμπημα και προσωπικό).
   - bins(sm, h)               → κλάσεις συνθηκών (για τη μάθηση).
   - learn(L, sm, h)           → διόρθωση από τα κοινά ευρήματα (πολλαπλασιαστής με συρρίκνωση και όριο).
   - contract(h, meta)         → data contract: κάθε μεταβλητή ως {v, src, q, unit}. Τίποτα σιωπηλό: ό,τι λείπει γράφεται «missing» ή «default».
   - validate(input)           → λίστα σφαλμάτων (λάθος μονάδα, τιμή χωρίς πηγή, άγνωστη ποιότητα).
   - confidence(input, meta)   → {level:'low'|'medium'|'high', why[], pillars}: από την ποιότητα των δεδομένων, όχι από τον βαθμό.
   - evaluate(sm, h, meta)     → {score, bite, safe?, reasons, confidence, cfg}: όλα μαζί για μία ώρα πρόγνωσης.

   ctx = {sp, prof}: είδος-στόχος ({n, l, sst:[από,έως]} ή null) και προφίλ ('boat'|'shore'|'lake'|'spear').
   Ο πυρήνας ΔΕΝ τα μαντεύει: τα δίνει όποιος καλεί (το forecast.js τα διαβάζει από τις ρυθμίσεις του χρήστη). */
(function(g){
'use strict';
var CFG0=g.AlkyonScoreConfig;
if(!CFG0) throw new Error('score-core.js: φόρτωσε πρώτα το score-config.js');
var has=function(o,k){ return Object.prototype.hasOwnProperty.call(o,k); };
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
/* απόσταση δύο ωρών της ημέρας σε λεπτά (κυκλικά) */
function circDist(a,b){ var d=Math.abs(a-b)%1440; return Math.min(d,1440-d); }
/* απόσταση (λεπτά) της ώρας t από την πιο κοντινή περίοδο μιας λίστας */
function nearMin(t,arr){ var b=1e9, a=arr||[]; for(var i=0;i<a.length;i++) b=Math.min(b,Math.abs(t-a[i])); return b; }
/* κανόνες βημάτων: ο πρώτος που ταιριάζει (lt <, le ≤, gt >, ge ≥· χωρίς συνθήκη = αλλιώς) */
function step(v,rules){
  for(var i=0;i<rules.length;i++){ var r=rules[i];
    if(r.lt!==undefined&&!(v<r.lt)) continue;
    if(r.le!==undefined&&!(v<=r.le)) continue;
    if(r.gt!==undefined&&!(v>r.gt)) continue;
    if(r.ge!==undefined&&!(v>=r.ge)) continue;
    return r.d; }
  return 0;
}
/* κλάση = η θέση του πρώτου ορίου που η τιμή είναι μικρότερη· αλλιώς η τελευταία κλάση */
function cls(v,cuts){ for(var i=0;i<cuts.length;i++) if(v<cuts[i]) return i; return cuts.length; }

/* ---------- είδος ---------- */
var RX=[];   /* [config, [[kind, RegExp], …]] με τη σειρά του config */
function rxOf(cfg){ for(var i=0;i<RX.length;i++) if(RX[i][0]===cfg) return RX[i][1];
  var a=[], K=cfg.species.kinds, ord=cfg.species.order; for(var j=0;j<ord.length;j++) a.push([ord[j],new RegExp(K[ord[j]].match)]); RX.push([cfg,a]); return a; }
/* 'squid' | 'sword' | null: μόνο είδη με ειδικό κανόνα από μελέτη */
function kindOf(sp,cfg){ if(!sp) return null;
  var s=((sp.l||'')+' '+(sp.n||'')).toLowerCase(), rx=rxOf(cfg||CFG0);
  for(var i=0;i<rx.length;i++) if(rx[i][1].test(s)) return rx[i][0];
  return null; }
function profOf(prof,cfg){ return (prof==='shore'||prof==='lake'||prof==='spear')&&has(cfg.profiles,prof)?prof:'boat'; }

/* ---------- βαθμός ώρας ----------
   sm = ήλιος/σελήνη της ημέρας {f, rise, set, maj[], min[]} (λεπτά τοπικής ώρας), hr = ώρα 0–23,
   w = συνθήκες της ώρας {wind, wave, gust, ptrend, cloud, sst, temp, rain(%), pres, code, bite}.
   out (προαιρετικό): λίστα όπου μπαίνει κάθε όρος {k, d, v, unit}. Χωρίς out δεν δεσμεύεται μνήμη (καλείται χιλιάδες φορές). */
function hour(sm,hr,w,ctx,cfg,out){
  cfg=cfg||CFG0;
  var sp=ctx&&ctx.sp, kind=kindOf(sp,cfg), K=kind?cfg.species.kinds[kind]:null, P=cfg.profiles[profOf(ctx&&ctx.prof,cfg)], U=cfg.units, d;
  /* w.bite = μόνο «τσίμπημα»: σαν να ήταν ήρεμη η θάλασσα. Στο καλαμάρι ο άνεμος μένει, γιατί μετρά στο τσίμπημα (μελέτη). */
  var wind=w.bite?((K&&K.biteKeepsWind)?w.wind:cfg.neutral.wind):w.wind,
      wave=w.bite?cfg.neutral.wave:(w.wave==null?cfg.waveDefault:w.wave),
      gust=w.bite?null:w.gust;
  var base=cfg.base;
  if(K&&K.moonAmp){ d=Math.round(Math.cos(2*Math.PI*sm.f)*K.moonAmp); base+=d; if(out&&d) out.push({k:'moon',d:d,v:sm.f,unit:U.moonPhase}); }
  d=cfg.pressure[w.ptrend||cfg.pressureDefault]; base+=d; if(out&&d) out.push({k:'pressure',d:d,v:w.ptrend||cfg.pressureDefault,unit:U.pressureTrend});
  d=step(wind,P.wind); base+=d; if(out&&d) out.push({k:'wind',d:d,v:wind,unit:U.wind});
  if(P.wave){ d=step(wave,P.wave); base+=d; if(out&&d) out.push({k:'wave',d:d,v:wave,unit:U.wave}); }
  if(P.temp&&typeof w.temp==='number'){ d=step(w.temp,P.temp); base+=d; if(out&&d) out.push({k:'airTemp',d:d,v:w.temp,unit:U.airTemp}); }
  if(P.rainProb&&typeof w.rain==='number'){ d=step(w.rain,P.rainProb); base+=d; if(out&&d) out.push({k:'lightRain',d:d,v:w.rain,unit:U.rainProb}); }
  d=cfg.cloud[w.cloud||cfg.cloudDefault]; base+=d; if(out&&d) out.push({k:'cloud',d:d,v:w.cloud||cfg.cloudDefault,unit:'class'});
  if(gust!=null){ d=step(gust,cfg.gust); base+=d; if(out&&d) out.push({k:'gust',d:d,v:gust,unit:U.gust}); }
  /* θερμοκρασία θάλασσας σε σχέση με το εύρος του είδους. Χωρίς είδος δεν μετρά, γιατί η επίδραση αλλάζει από είδος σε είδος. */
  if(sp&&sp.sst&&w.sst!=null){ var lo=sp.sst[0], hi=sp.sst[1], dd=w.sst<lo?lo-w.sst:w.sst>hi?w.sst-hi:0;
    d=Math.min(cfg.species.sst.max,Math.round(dd*cfg.species.sst.perDeg)); base-=d; if(out&&d) out.push({k:'sst',d:-d,v:w.sst,unit:U.sst});
    if(K&&K.coldBonus&&!dd){ d=Math.round(K.coldBonus*(hi-w.sst)/Math.max(1,hi-lo)); base+=d; if(out&&d) out.push({k:'sstCold',d:d,v:w.sst,unit:U.sst}); } }
  if(K&&K.wind){ d=step(wind,K.wind); base+=d; if(out&&d) out.push({k:'speciesWind',d:d,v:wind,unit:U.wind});
    if(w.pres!=null){ d=step(w.pres,K.pres); base+=d; if(out&&d) out.push({k:'speciesPressure',d:d,v:w.pres,unit:U.pressure}); } }
  if(w.code!=null&&w.code>=cfg.storm.code){ d=cfg.storm.d; base+=d; if(out) out.push({k:'storm',d:d,v:w.code,unit:U.weatherCode}); }
  if(w.rain!=null&&w.rain>=cfg.rainProb.from){ d=cfg.rainProb.d; base+=d; if(out) out.push({k:'rain',d:d,v:w.rain,unit:U.rainProb}); }
  /* ώρα της ημέρας (κινητό μέρος, με δεκαδικά· στρογγυλεύεται στο τέλος) */
  var t=hr*60+30, b=0, L=cfg.light, S=cfg.solunar, x;
  var dTw=Math.min(circDist(t,sm.rise),circDist(t,sm.set));
  if(dTw<=L.twilight.window){ x=L.twilight.max*(1-dTw/L.twilight.window); b+=x; if(out) out.push({k:'twilight',d:x,v:dTw,unit:U.minute}); }
  var noSol=!!(K&&K.noSolunar), dMaj=noSol?1e9:sm.maj?nearMin(t,sm.maj):1e9, dMin=noSol?1e9:sm.min?nearMin(t,sm.min):1e9;
  if(K&&K.dusk){ var ds=circDist(t,sm.set); if(ds<=K.dusk.within){ x=K.dusk.max*(1-ds/K.dusk.span); b+=x; if(out) out.push({k:'speciesDusk',d:x,v:ds,unit:U.minute}); } }
  if(dMaj<=S.major.window){ b+=S.major.d; if(out) out.push({k:'solunarMajor',d:S.major.d,v:dMaj,unit:U.minute}); }
  else if(dMaj<=S.major.window+S.major.extra){ b+=S.major.dExtra; if(out) out.push({k:'solunarMajor',d:S.major.dExtra,v:dMaj,unit:U.minute}); }
  if(dMin<=S.minor.window){ b+=S.minor.d; if(out) out.push({k:'solunarMinor',d:S.minor.d,v:dMin,unit:U.minute}); }
  if(t>=L.midday.from&&t<=L.midday.to){ b+=L.midday.d; if(out) out.push({k:'midday',d:L.midday.d,v:t,unit:U.minute}); }
  if(out) out.raw=base+b;
  return clamp(Math.round(base+b),cfg.clamp[0],cfg.clamp[1]);
}
/* ο βαθμός μαζί με τους όρους του. Ισχύει πάντα: base + Σ d = raw, και score = στρογγύλεμα του raw μέσα στα όρια. */
function explain(sm,hr,w,ctx,cfg){ cfg=cfg||CFG0; var out=[], score=hour(sm,hr,w,ctx,cfg,out), raw=out.raw; delete out.raw;
  return {score:score,raw:raw,base:cfg.base,reasons:out,cfg:cfg.version}; }

/* ---------- παράθυρο ημέρας ----------
   hours = όλες οι ώρες της ημέρας με τη σειρά ({hr, …}), cand = οι ώρες που επιτρέπονται (υποσύνολο, ίδια αντικείμενα), key = 'score' | 'bite'.
   best = ο μεγαλύτερος βαθμός στις επιτρεπόμενες· win = η μεγαλύτερη συνεχόμενη σειρά επιτρεπόμενων ωρών έως «within» βαθμούς κάτω από τον best
   (2026.12-1: η σειρά που περιέχει την καλύτερη ώρα· σε ισοπαλία η μακρύτερη, μετά η πρώτη). Χωρίς επιτρεπόμενες ώρες: {best:null, win:null}. */
function windowOf(hours,cand,key,within){
  if(within==null) within=CFG0.window.within;
  if(!cand||!cand.length) return {best:null,win:null};
  /* όπως το Math.max(...τιμές): αριθμητική σύγκριση· αν κάποια τιμή δεν είναι αριθμός, το αποτέλεσμα είναι NaN (και δεν βγαίνει παράθυρο) */
  var best=-Infinity, i, v; for(i=0;i<cand.length;i++){ v=+cand[i][key]; if(v!==v){ best=NaN; break; } if(v>best) best=v; }
  var thr=best-within, groups=[], cur=null;
  /* best-window (2026.12-1, Στάδιο Δ, Dinos 14/12 19:16): το παράθυρο ΠΕΡΙΕΧΕΙ την καλύτερη ώρα της μέρας· αν το μέγιστο εμφανίζεται σε πολλές ώρες,
     η μακρύτερη σειρά, μετά η πρώτη. Πριν: η μακρύτερη σειρά οπουδήποτε (σε ισοπαλία η πρώτη της μέρας) → «06–07 · 77» με το 77 στις 16:00. */
  for(i=0;i<hours.length;i++){ var h=hours[i]; if(cand.indexOf(h)>=0&&h[key]>=thr){ if(cur&&cur.e===h.hr-1) cur.e=h.hr; else { cur={s:h.hr,e:h.hr,top:false}; groups.push(cur); } if(+h[key]===best) cur.top=true; } }
  var win=null; for(i=0;i<groups.length;i++){ var g=groups[i]; if(!g.top) continue; if(!win||(g.e-g.s)>(win.e-win.s)) win=g; }
  if(win) win={s:win.s,e:win.e};
  return {best:best,win:win};
}
/* ώρα φωτός (με περιθώριο): ανατολή−pad έως δύση+pad */
function daylight(sm,hr,pad){ if(pad==null) pad=CFG0.window.daylightPad; var t=hr*60+30; return t>=sm.rise-pad&&t<=sm.set+pad; }

/* ---------- κλάσεις συνθηκών (μάθηση) ---------- */
function bins(sm,h,cfg){ var B=(cfg||CFG0).bins, o={}, t=h.hr*60+30;
  if(sm&&sm.rise!=null){ var mid=(sm.rise+sm.set)/2;
    o.sun=t<sm.rise-B.sun.nightPad||t>sm.set+B.sun.nightPad?0:t<sm.rise+B.sun.edge?1:t>sm.set-B.sun.edge?5:(t<mid-B.sun.midHalf?2:t<=mid+B.sun.midHalf?3:4); }
  if(h.ptrend) o.pt=(h.ptrend==='fast'||h.ptrend==='slow')?0:h.ptrend==='rise'?2:1;
  if(typeof h.pres==='number') o.pl=cls(h.pres,B.presLevel);
  if(typeof h.wind==='number') o.wind=cls(h.wind,B.wind);
  if(typeof h.wave==='number') o.wave=cls(h.wave,B.wave);
  if(h.tide) o.tide=h.tide==='up'?0:h.tide==='down'?1:2;
  if(h.cloud) o.cloud=h.cloud==='clear'?0:h.cloud==='part'?1:2;
  if(typeof h.mm==='number') o.rain=h.mm>=B.rainMm?1:0;   /* βροχή σε mm (όχι πιθανότητα), όπως στον server */
  /* ώρες μετά τη δύση, φάση σελήνης, εποχή */
  if(sm&&sm.rise!=null){ var m=h.hr*60+30; if(m>=sm.rise&&m<sm.set) o.aft=0; else if(m<sm.rise&&m>=sm.rise-B.preDawn) o.aft=5;
    else { var af=m>=sm.set?m-sm.set:m+1440-sm.set; o.aft=cls(af,B.afterSet)+1; } }
  if(sm&&typeof sm.f==='number') o.moon=Math.round(sm.f*B.moonPhases)%B.moonPhases;
  if(h.t){ var mo=+String(h.t).slice(5,7)-1; if(mo>=0) o.season=mo===11||mo<=1?0:mo<=4?1:mo<=7?2:3; }
  /* σκοτάδι: μέρα → 0· αλλιώς φάση σελήνης × ύψος σελήνης × σύννεφα */
  if(sm&&sm.rise!=null&&typeof h.mal==='number'){ var m2=h.hr*60+30, D=B.dark;
    if(m2>=sm.rise+D.dayPad&&m2<=sm.set-D.dayPad) o.dark=0;
    else { var cl=typeof h.clp==='number'?h.clp:(h.cloud==='clear'?D.cloudDefault.clear:h.cloud==='over'?D.cloudDefault.over:D.cloudDefault.other);
      var Lm=(sm.illum||0)*Math.max(0,Math.sin(h.mal*Math.PI/180))*(1-D.cloudDim*Math.min(100,Math.max(0,cl))/100); o.dark=cls(Lm,D.cuts)+1; } }
  if(typeof h.thd==='number') o.thc=h.thd===0?0:cls(h.thd,B.thermocline)+1;
  if(typeof h.chl==='number') o.chl=cls(h.chl,B.chl);
  if(typeof h.sst==='number') o.sstb=cls(h.sst,B.sst);
  return o; }

/* ---------- μάθηση από τα κοινά ευρήματα ----------
   L = {ins:[{f, b, lift, n, src}]}. Μόνο ισχυρά ευρήματα (και οι δύο μέθοδοι, ή ≥ minN ψάρια), με συρρίκνωση n/(n+shrink). Όριο πολλαπλασιαστή min–max.
   Αλλάζει το h επιτόπου (score, bite, learn) και το επιστρέφει, όπως το learnAdj του forecast.js. */
function learn(L,sm,h,cfg){ var C=(cfg||CFG0).learn;
  if(!L||!L.ins||!L.ins.length) return h;
  var bb=bins(sm,h,cfg), lg=0, m=[];
  for(var i=0;i<L.ins.length;i++){ var x=L.ins[i]; if(!(x.src==='both'||x.n>=C.minN)||bb[x.f]!==x.b||!(x.lift>0)) continue;
    var wt=x.n/(x.n+C.shrink); lg+=wt*Math.log(x.lift); m.push({f:x.f,b:x.b,lift:x.lift}); }
  if(!m.length) return h;
  var k=Math.max(C.min,Math.min(C.max,Math.exp(lg)));
  h.learn={k:Math.round(k*100)/100,m:m};
  if(typeof h.score==='number') h.score=Math.max(0,Math.min(100,Math.round(h.score*k)));
  if(typeof h.bite==='number') h.bite=Math.max(0,Math.min(100,Math.round(h.bite*k)));
  return h; }

/* ---------- data contract ----------
   Από μία ώρα πρόγνωσης (όπως τη φτιάχνει το PF.getForecast) σε {μεταβλητή: {v, src, q, unit}}.
   q: 'model' (μοντέλο καιρού/θάλασσας) · 'meas' (μέτρηση, π.χ. βαρόμετρο συσκευής, δορυφόρος) · 'est' (εκτίμηση/διόρθωση) ·
      'default' (λείπει και ο βαθμός χρησιμοποίησε προεπιλογή) · 'missing' (λείπει και δεν μετρά στον βαθμό).
   meta = {sm, src:{…}, extra:{current, depth, slope, clarity, frontChl, frontSst, …}} — ό,τι δεν δοθεί γράφεται «missing». */
function ent(v,unit,src,q){ var ok=v!=null&&!(typeof v==='number'&&v!==v); return ok?{v:v,unit:unit,src:src,q:q}:{v:null,unit:unit,src:null,q:'missing'}; }
function contract(h,meta,cfg){ cfg=cfg||CFG0; meta=meta||{}; var U=cfg.units, S=meta.src||{}, sm=meta.sm||null, X=meta.extra||{}, o={};
  var wx=S.weather||'open-meteo', sea=S.marine||'open-meteo-marine';
  o.wind=ent(h.wind,U.wind,wx,'model');
  o.gust=ent(h.gust,U.gust,wx,'model');
  o.windDir=ent(h.dir,U.windDir,wx,'model');
  /* κύμα: με τοπική διόρθωση ακτής είναι εκτίμηση· αν λείπει, ο βαθμός παίρνει την προεπιλογή του config και αυτό ΓΡΑΦΕΤΑΙ */
  o.wave=h.wave!=null?ent(h.wave,U.wave,h.waveOff!=null?sea+'+exposure':sea,h.waveOff!=null?'est':'model'):{v:cfg.waveDefault,unit:U.wave,src:'config',q:'default'};
  o.wavePeriod=ent(h.period,U.wavePeriod,sea,'model');
  o.pressure=ent(h.pres!=null?h.pres:h.p,U.pressure,S.pressure||wx,S.pressure?'meas':'model');
  o.pressureTrend=h.ptrend?ent(h.ptrend,U.pressureTrend,S.pressure||wx,h.pres!=null||h.p!=null?(S.pressure?'meas':'model'):'default'):{v:cfg.pressureDefault,unit:U.pressureTrend,src:'config',q:'default'};
  o.sst=ent(h.sst,U.sst,sea,'model');
  o.airTemp=ent(h.temp,U.airTemp,wx,'model');
  o.rainProb=ent(h.rain,U.rainProb,wx,'model');
  o.rainMm=ent(h.mm,U.rainMm,wx,'model');
  o.cloud=ent(h.clp,U.cloud,S.cloud||wx,S.cloud?'meas':'model');
  o.weatherCode=ent(h.code,U.weatherCode,wx,'model');
  o.tide=ent(h.tide,U.tide,sea,'model');
  o.moonPhase=ent(sm?sm.f:null,U.moonPhase,'astro','meas');
  o.moonIllum=ent(sm?sm.illum:null,U.moonIllum,'astro','meas');
  o.moonAlt=ent(h.mal,U.moonAlt,'astro','meas');
  o.minute=ent(typeof h.hr==='number'?h.hr*60+30:null,U.minute,'clock','meas');
  o.month=ent(h.t?+String(h.t).slice(5,7):null,U.month,'clock','meas');
  o.chl=ent(h.chl,U.chl,S.chl||'copernicus','meas');
  o.thermocline=ent(h.thd,U.thermocline,S.thd||'copernicus','model');
  /* δεν μπαίνουν ακόμα στον βαθμό ώρας (βάρος 0)· υπάρχουν στο contract ώστε να φαίνεται τι είναι διαθέσιμο */
  var extra=['current','currentDir','seaLevel','depth','slope','clarity','frontChl','frontSst'];
  for(var i=0;i<extra.length;i++){ var k=extra[i], e=X[k]; o[k]=e&&typeof e==='object'?ent(e.v,U[k],e.src||null,e.q||'model'):ent(e,U[k],e!=null?'unknown':null,'model'); }
  return o; }
/* σφάλματα του contract: άγνωστη μεταβλητή, λάθος μονάδα, τιμή χωρίς πηγή, άγνωστη ποιότητα, αριθμός εκτός λογικής */
function validate(input,cfg){ cfg=cfg||CFG0; var U=cfg.units, Q=cfg.quality, errs=[];
  for(var k in input) if(has(input,k)){ var e=input[k];
    if(!has(U,k)){ errs.push(k+': unknown variable'); continue; }
    if(!e||typeof e!=='object'){ errs.push(k+': not an entry'); continue; }
    if(e.unit!==U[k]) errs.push(k+': unit '+e.unit+' (expected '+U[k]+')');
    if(Q.indexOf(e.q)<0) errs.push(k+': quality '+e.q);
    if(e.q==='missing'){ if(e.v!=null) errs.push(k+': missing but has a value'); }
    else { if(e.v==null) errs.push(k+': no value'); if(!e.src) errs.push(k+': no source'); }
    if(typeof e.v==='number'&&(e.v!==e.v||!isFinite(e.v))) errs.push(k+': not a finite number'); }
  return errs; }

/* ---------- βεβαιότητα ----------
   Από το data contract και τα στοιχεία της πρόγνωσης. Δεν εξαρτάται από τον βαθμό.
   meta = {dayOffset (ημέρες από σήμερα), prof, unc:{bad} (διαφωνία μοντέλων), local (υπάρχει τοπική διόρθωση/βυθός), evidence:'strong'|'some'|'none'} */
function confidence(input,meta,cfg){ cfg=cfg||CFG0; meta=meta||{}; var C=cfg.confidence, why=[], P={};
  var skip=(C.notNeeded&&C.notNeeded[profOf(meta.prof,cfg)])||[], miss=function(k){ var e=input&&input[k]; return !e||e.q==='missing'||e.q==='default'; };
  var lvl=2, i, req=0, imp=0;
  for(i=0;i<C.required.length;i++) if(miss(C.required[i])){ req++; why.push(C.required[i]+' missing'); }
  for(i=0;i<C.important.length;i++){ var k=C.important[i]; if(skip.indexOf(k)>=0) continue; if(miss(k)){ imp++; why.push(k+' missing'); } }
  P.completeness=req?0:imp>=2?0:imp===1?1:2;
  var off=meta.dayOffset; P.horizon=typeof off!=='number'?2:off<=C.horizon.highTo?2:off<=C.horizon.mediumTo?1:0;
  if(P.horizon<2) why.push('day +'+off);
  lvl=Math.min(P.completeness,P.horizon);
  P.models=meta.unc&&meta.unc.bad?0:(meta.unc?2:1);
  if(meta.unc&&meta.unc.bad){ lvl+=C.adjust.modelDisagree; why.push('weather models disagree'); }
  P.local=meta.local?2:1; if(!meta.local) lvl+=C.adjust.noLocal;
  P.evidence=meta.evidence==='strong'?2:meta.evidence==='some'?1:0; if(meta.evidence==='strong') lvl+=C.adjust.evidenceStrong;
  /* οι προσαρμογές δεν ανεβάζουν ποτέ το επίπεδο πάνω από ό,τι επιτρέπουν τα δεδομένα και ο ορίζοντας */
  lvl=clamp(lvl,0,Math.min(P.completeness,P.horizon));
  return {level:C.levels[lvl],n:lvl,why:why,pillars:P}; }

/* ---------- όλα μαζί για μία ώρα πρόγνωσης ----------
   h = ώρα του PF.getForecast (τα h.score / h.bite / h.learn που έχει ήδη ΔΕΝ διαβάζονται: όλα ξαναϋπολογίζονται από τις συνθήκες).
   Στρώματα: 1) πυρήνας (βάρη του config) → 2) κοινά ευρήματα (meta.learn = {ins:[…]}, με τα φρένα τους).
   Με τα ίδια meta.learn / sp / prof, το αποτέλεσμα ισούται με το h.score / h.bite του getForecast. */
function evaluate(sm,h,meta,cfg){ cfg=cfg||CFG0; meta=meta||{}; var ctx={sp:meta.sp||null,prof:meta.prof||null};
  var w=Object.assign({},h,{bite:false}), ex=explain(sm,h.hr,w,ctx,cfg), core=ex.score, coreBite=hour(sm,h.hr,Object.assign({},h,{bite:true}),ctx,cfg);
  var x=Object.assign({},h,{score:core,bite:coreBite}); delete x.learn; x=learn(meta.learn||null,sm,x,cfg);
  var reasons=ex.reasons; if(x.learn&&x.score!==core) reasons=reasons.concat([{k:'learn',d:x.score-core,v:x.learn.k,unit:'x'}]);
  var inp=contract(h,{sm:sm,src:meta.src,extra:meta.extra},cfg);
  var ev=meta.evidence||(x.learn?'some':'none');
  return {score:x.score,bite:x.bite,core:core,coreBite:coreBite,raw:ex.raw,base:ex.base,reasons:reasons,learn:x.learn||null,input:inp,
    confidence:confidence(inp,{dayOffset:meta.dayOffset,prof:meta.prof,unc:meta.unc,local:meta.local!=null?meta.local:h.waveOff!=null,evidence:ev},cfg),cfg:cfg.version}; }

/* ---------- έγκυρη έξοδος ψαρέματος ----------
   ΕΝΑΣ κανόνας, ίδιος στην εφαρμογή και στον server, για το ποιες έξοδοι μετράνε όταν ελέγχουμε «πόσο έπεσε μέσα ο βαθμός».
   Αρχή: μια έξοδος μετρά όταν η ΥΠΑΡΞΗ της δεν εξαρτάται από το αν πιάστηκαν ψάρια. Έξοδος χωρίς ψάρια είναι το ίδιο έγκυρη με έξοδο με ψάρια.
     live         καταγράφηκε την ώρα του ψαρέματος (Έναρξη/Τέλος, ρολόι, εργαλείο που ποντίστηκε και σηκώθηκε, διαδρομή με ώρες)   → ΕΓΚΥΡΗ
     nofish       «Ψάρεψα, τίποτα»: ο χρήστης δήλωσε μόνος του έξοδο χωρίς ψάρι                                                  → ΕΓΚΥΡΗ
     manual       έξοδος που πέρασε ο χρήστης με το χέρι (με ή χωρίς ψάρια)                                                      → ΕΓΚΥΡΗ
     fromCatches  «Έξοδος από τα ψάρια της ημέρας»: φτιάχνεται ΜΟΝΟ για μέρες που έχουν ψάρια, άρα έχει πάντα ψάρια             → ΟΧΙ (θα έδειχνε τον βαθμό καλύτερο ή χειρότερο χωρίς λόγο)
     unknown      παλιά γραμμή του server χωρίς σημάδι, με στρογγυλές ώρες και ψάρια: δεν ξέρουμε αν είναι manual ή fromCatches   → ΟΧΙ, μέχρι να την ξαναστείλει η εφαρμογή με σημάδι
     invalid      λάθος ώρες, κάτω από minMin λεπτά, πάνω από maxHours ώρες (ξεχασμένη έξοδος) ή χωρίς θέση                       → ΟΧΙ
   Δέχεται έξοδο της εφαρμογής ({startMs, endMs, lat, manual, nothing, fromCatches, sid, track, count}) ή γραμμή του catch_obs ({ms, ms2, lat, cnt, cond:{k}}).
   Το σημάδι cond.k που στέλνει η εφαρμογή: 'l' live · 'n' nofish · 'm' manual · 'c' fromCatches · 'x' invalid.
   Ο κανόνας αφορά ΜΟΝΟ την αξιολόγηση. Η μάθηση «πότε τσιμπάνε» και η προσωπική πρόγνωση συνεχίζουν να χρησιμοποιούν όλες τις εξόδους όπως πριν. */
var SK={l:'live',n:'nofish',m:'manual',c:'fromCatches',x:'invalid',u:'unlogged'}, SKR={live:'l',nofish:'n',manual:'m',fromCatches:'c',invalid:'x',unlogged:'u'};
/* 1.14.87 (P1.3a): ΜΕΤΡΗΤΗΣ ΕΤΟΙΜΟΤΗΤΑΣ. Πόσες έγκυρες έξοδοι / χρήστες / έξοδοι με ψάρια υπάρχουν σε σχέση με τα όρια του evalGate.
   Καθαρή συνάρτηση, μόνο πληροφορία: το open λέει πότε υπάρχουν αρκετά δεδομένα για να ΑΞΙΟΛΟΓΗΘΕΙ ο βαθμός. Δεν ενεργοποιεί μάθηση, δεν αλλάζει βαθμό. */
function readiness(c,cfg){ var G=(cfg||CFG0).evalGate, n=function(v){ v=Math.floor(+v); return v>0?v:0; }, t=n(c&&c.trips), u=n(c&&c.users), p=n(c&&c.pos);
  var miss={trips:Math.max(0,G.minTrips-t),users:Math.max(0,G.minUsers-u),pos:Math.max(0,G.minPos-p)};
  return {trips:t,users:u,pos:p,need:{trips:G.minTrips,users:G.minUsers,pos:G.minPos},missing:miss,pct:Math.round(Math.min(t/G.minTrips,u/G.minUsers,p/G.minPos,1)*100),open:!miss.trips&&!miss.users&&!miss.pos}; }
function session(t,cfg){ var S=(cfg||CFG0).session; if(!t) return {kind:'invalid',valid:false,why:'no trip',k:'x'};
  var app=t.startMs!=null||t.endMs!=null, s=+(app?t.startMs:t.ms), e=+(app?t.endMs:t.ms2), k=t.cond&&typeof t.cond.k==='string'?t.cond.k:null, cnt=+(app?t.count:t.cnt)||0;
  var out=function(kind,why){ var v=kind==='live'||kind==='nofish'||kind==='manual'; return {kind:kind,valid:v,why:why||null,k:SKR[kind]||null}; };
  if(!(s>0)||!(e>s)) return out('invalid','times');
  var lat=t.lat!=null?t.lat:(t.cond0&&t.cond0.lat); if(lat==null||lat==='') return out('invalid','position');
  var d=e-s; if(d<S.minMin*60000) return out('invalid','short'); if(d>S.maxHours*3600000) return out('invalid','long');
  if(t.fromCatches||k==='c') return out('fromCatches');
  if(k==='x') return out('invalid','flagged');
  /* 1.14.88: ο ψαράς είπε ότι έπιασε αλλά δεν τα έγραψε (ή είπε «θα τα γράψω» και δεν γράφτηκε κανένα): το αποτέλεσμα είναι άγνωστο, άρα εκτός ελέγχου */
  if(k==='u'||t.fish0==='unlogged'||(t.fish0==='log'&&!(cnt>0))) return out('unlogged','catch not logged');
  if(t.nothing||k==='n') return out('nofish');
  if(t.manual||k==='m') return out('manual');
  if(k==='l'||t.sid||(Array.isArray(t.track)&&t.track.length)) return out('live');
  /* χωρίς σημάδι: οι έξοδοι που καταγράφονται ζωντανά έχουν ώρες με ακρίβεια χιλιοστού· όσες μπαίνουν με το χέρι, ακέραια λεπτά */
  if(s%60000!==0||e%60000!==0) return out('live');
  if(app) return out('manual');
  return cnt>0?out('unknown','legacy row'):out('nofish'); }


/* ---------- ΝΕΟΣ βαθμός (score-config2 2026.12-2, Στάδια Ι + Λ): Δείκτης = ΜΟΝΟ ψάρια ----------
   Ομάδες με όριο ±groupCap: φως/ώρα · σελήνη · νερό · καιρός (· τοπικά = learn, έξω από εδώ). Μέσα σε κάθε ομάδα: ο ισχυρότερος θετικός
   όρος + ο ισχυρότερος αρνητικός (όχι άθροισμα, ώστε να μη διπλομετρούν σούρουπο + tod + καλαμάρι ή εποχή + SST).
   score = base + amp·tanh(raw/scale). Άνεμος/κύμα/ριπές/καταιγίδα ΔΕΝ μπαίνουν (πύλη θάλασσας).
   w: {sst, sstD48 (μεταβολή SST 48 h), rain, rain48 (mm), stormAgo (καταιγίδα 1–3 μέρες πριν), pres, ptrend, cloud, temp, wind, wave, month (0–11)}
   ctx: {sp:{n,l,sst,tod,m}, prof, lights (ψάρεμα με φώτα τη νύχτα), cc ('cy'|'gr'|…)}
   out: [{k,d,v,g}] (g = ομάδα)· οι υποθέσεις με βάρος 0 μπαίνουν στο out.hyp (δεν φαίνονται). */
var RX2=null;
function rx2(C){ if(RX2&&RX2.c===C) return RX2; var o={c:C}; for(var k in C.kinds) o[k]=new RegExp(C.kinds[k]); o.closed={}; for(var cc in C.closed) o.closed[cc]=new RegExp(C.closed[cc]); RX2=o; return o; }
function spIs(sp,re){ if(!sp) return false; return re.test(((sp.l||'')+' '+(sp.n||'')).toLowerCase()); }
function closedFor(sp,cc,C){ C=C||g.AlkyonScoreConfig2; if(!C||!sp||!cc) return false; var R=rx2(C); return !!(R.closed[cc]&&spIs(sp,R.closed[cc])); }
function grp(terms,cap){ var p=0,n=0,kp=null,kn=null; for(var i=0;i<terms.length;i++){ var t=terms[i]; if(t.d>p){ p=t.d; kp=t; } if(t.d<n){ n=t.d; kn=t; } }
  var s=Math.max(-cap,Math.min(cap,p+n)), used=[]; if(kp) used.push(kp); if(kn) used.push(kn); return {d:s,used:used}; }
function hour2(sm,hr,w,ctx,C,out){
  C=C||g.AlkyonScoreConfig2; if(!C) return null;
  var R=rx2(C), sp=ctx&&ctx.sp, prof=ctx&&ctx.prof, t=hr*60+30, L=C.light, M=C.moon, Wt=C.water, We=C.weather;
  var night=circDist(t,sm.rise)>0&&(t<sm.rise-L.nightPad||t>sm.set+L.nightPad), day=t>=sm.rise-60&&t<=sm.set+60;
  var squid=spIs(sp,R.squid), groups={};
  /* φως / ώρα */
  var lt=[], dTw=Math.min(circDist(t,sm.rise),circDist(t,sm.set));
  if(dTw<=L.twilight.window) lt.push({k:'twilight',d:L.twilight.max*(1-dTw/L.twilight.window),v:dTw});
  if(t>=L.midday.from&&t<=L.midday.to) lt.push({k:'midday',d:L.midday.d,v:t});
  if(sp&&Array.isArray(sp.tod)&&sp.tod.length===8){ var tv=sp.tod[Math.floor(hr/3)]; if(typeof tv==='number') lt.push({k:'speciesTod',d:(tv-0.5)/0.5*L.tod.amp,v:tv}); }
  if(squid){ var ds=circDist(t,sm.set); if(ds<=L.squidDusk.within) lt.push({k:'speciesDusk',d:L.squidDusk.max*(1-ds/L.squidDusk.span),v:ds}); }
  if(night&&spIs(sp,R.dentex)) lt.push({k:'dentexNight',d:L.dentexNight,v:t});
  groups.light=grp(lt,C.groupCap);
  /* σελήνη: ανά μέθοδο */
  var mt=[], full=(1-Math.cos(2*Math.PI*(sm.f||0)))/2, age=(sm.f||0)*29.53, cc=M.cloudClass[w.cloud||'part']; if(cc==null) cc=0.5;
  if(night&&ctx&&ctx.lights){ var dm=M.lightsFull*full*(1-cc); if(Math.abs(dm)>=0.5) mt.push({k:'moonLights',d:dm,v:sm.f});
    if(t<sm.rise&&age>=M.darkAge[0]&&age<=M.darkAge[1]) mt.push({k:'moonDark',d:M.darkAfterMidnight,v:age}); }
  if(spIs(sp,R.mahi)&&full>0.85) mt.push({k:'moonMahi',d:M.mahiFull,v:sm.f});
  if(spIs(sp,R.grouper)&&age>=1&&age<=8) mt.push({k:'moonGrouper',d:M.grouperWax,v:age});
  groups.moon=grp(mt,C.groupCap);
  /* νερό: SST ανά είδος, εποχή, πτώση SST, θολότητα/καταιγίδα (ένας όρος) */
  var wt=[];
  if(sp&&sp.sst&&typeof w.sst==='number'){ var lo=sp.sst[0], hi=sp.sst[1], mid=(lo+hi)/2, half=Math.max(0.5,(hi-lo)/2);
    if(w.sst>=lo&&w.sst<=hi) wt.push({k:'sstIn',d:Wt.sst.inMax*(1-Math.abs(w.sst-mid)/half),v:w.sst});
    else wt.push({k:'sstOut',d:-Math.min(Wt.sst.outMax,Wt.sst.perDeg*(w.sst<lo?lo-w.sst:w.sst-hi)),v:w.sst}); }
  if(sp&&Array.isArray(sp.m)&&sp.m.length===12&&typeof w.month==='number'){ var mv=sp.m[w.month]; if(typeof mv==='number') wt.push({k:'season',d:(mv-1.5)/1.5*Wt.season.amp,v:mv}); }
  if(typeof w.sstD48==='number'&&w.sstD48<=-Wt.sstDrop.deg) wt.push({k:'sstDrop',d:Wt.sstDrop.d,v:w.sstD48});
  if(prof!=='lake'&&((typeof w.rain48==='number'&&w.rain48>=Wt.turbid.rain48)||w.stormAgo)){
    var td=spIs(sp,R.seabass)||spIs(sp,R.bluefish)?Wt.turbid.likes:spIs(sp,R.sight)?Wt.turbid.sight:Wt.turbid.other; if(w.stormAgo&&td<0) td=Math.min(td,Wt.turbid.storm);
    wt.push({k:'turbid',d:td,v:w.rain48!=null?w.rain48:null}); }
  if(spIs(sp,R.amberjack)&&typeof w.month==='number'&&Wt.amberjackWinter.months.indexOf(w.month)>=0) wt.push({k:'amberjackWinter',d:Wt.amberjackWinter.d,v:w.month});
  groups.water=grp(wt,C.groupCap);
  /* καιρός (μόνο ό,τι αλλάζει τη συμπεριφορά των ψαριών· όχι ασφάλεια) */
  var we=[];
  if(w.ptrend==='fast') we.push({k:'pressureFast',d:We.pressure.fast,v:w.ptrend});
  if(squid&&typeof w.pres==='number'&&w.pres<We.squidLowPres.lt) we.push({k:'squidPres',d:We.squidLowPres.d,v:w.pres});
  if(day&&w.cloud&&We.cloudDay[w.cloud]) we.push({k:'cloud',d:We.cloudDay[w.cloud],v:w.cloud});
  if(typeof w.rain==='number'&&w.rain>=We.rainProb.from) we.push({k:'rain',d:We.rainProb.d,v:w.rain});
  if(squid&&typeof w.wind==='number'){ var sw=step(w.wind,We.squidWind); if(sw) we.push({k:'squidWind',d:sw,v:w.wind}); }
  if(prof==='shore'&&spIs(sp,R.seabass)&&typeof w.wave==='number'&&w.wave>=We.seabassFoam.from&&w.wave<=We.seabassFoam.to) we.push({k:'seabassFoam',d:We.seabassFoam.d,v:w.wave});
  if(prof==='lake'){ if(typeof w.temp==='number'){ var dt=step(w.temp,We.lakeTemp); if(dt) we.push({k:'airTemp',d:dt,v:w.temp}); } if(typeof w.rain==='number'){ var dr=step(w.rain,We.lakeRain); if(dr) we.push({k:'lightRain',d:dr,v:w.rain}); } }
  /* ο καιρός αθροίζεται (λίγοι, ανεξάρτητοι όροι), με όριο */
  var ws=0; we.forEach(function(x){ ws+=x.d; }); groups.weather={d:Math.max(-C.groupCap,Math.min(C.groupCap,ws)),used:we};
  var raw=groups.light.d+groups.moon.d+groups.water.d+groups.weather.d;
  if(out){ ['light','moon','water','weather'].forEach(function(gk){ groups[gk].used.forEach(function(x){ out.push({k:x.k,d:x.d,v:x.v,g:gk}); }); out.push({k:'group:'+gk,d:groups[gk].d,g:gk,sum:true}); });
    var hy=[]; if(sm.maj&&nearMin(t,sm.maj)<=C.solunar.major) hy.push('solunarMajor'); if(sm.min&&nearMin(t,sm.min)<=C.solunar.minor) hy.push('solunarMinor');
    if(night&&!(ctx&&ctx.lights)&&squid) hy.push('moonNoLights'); if(w.ptrend==='fast'||w.ptrend==='slow') hy.push('preFront'); out.hyp=hy; out.raw=raw; }
  return Math.round(C.base+C.squash.amp*Math.tanh(raw/C.squash.scale));
}
function explain2(sm,hr,w,ctx,C){ C=C||g.AlkyonScoreConfig2; var out=[], score=hour2(sm,hr,w,ctx,C,out), raw=out.raw, hyp=out.hyp; delete out.raw; delete out.hyp;
  return {score:score,raw:raw,base:C.base,reasons:out.filter(function(x){ return !x.sum; }),groups:out.filter(function(x){ return x.sum; }),hyp:hyp,cfg:C.version,closed:closedFor(ctx&&ctx.sp,ctx&&ctx.cc,C)}; }

/* m-good 1.14.287: ΕΝΑ σημείο για τα όρια «Πολύ καλή / Καλή / Μέτρια / Χαμηλή» και για το όριο ειδοποιήσεων (εκατοστημόρια, score-config2 levels) */
function LV(C){ C=C||g.AlkyonScoreConfig2; return (C&&C.levels)||{vgood:59,good:56,fair:50,alert:56,legacy:{}}; }
function level(sc,C){ var L=LV(C); sc=+sc; return !(sc===sc)?null:sc>=L.vgood?'vgood':sc>=L.good?'good':sc>=L.fair?'fair':'poor'; }
/* όριο ειδοποιήσεων: τιμή του χρήστη· παλιές τιμές (65–85, παλιός βαθμός, π.χ. από κινητό 1.14.273) → νέα κλίμακα· κενό → προεπιλογή */
function alertThr(t,C){ var L=LV(C), n=+t; if(!(n>0)) return L.alert; if(L.legacy&&L.legacy[n]!=null) return L.legacy[n]; if(n>=64) return L.vgood+3; return n; }
g.AlkyonScore={VERSION:CFG0.version,level:level,levels:LV,alertThr:alertThr,VERSION2:g.AlkyonScoreConfig2?g.AlkyonScoreConfig2.version:null,hour2:hour2,explain2:explain2,closedFor:closedFor,readiness:readiness,session:session,config:CFG0,hour:hour,explain:explain,window:windowOf,daylight:daylight,bins:bins,learn:learn,kindOf:kindOf,profOf:profOf,
  contract:contract,validate:validate,confidence:confidence,evaluate:evaluate,step:step,cls:cls,circDist:circDist,nearMin:nearMin,clamp:clamp};
})(typeof self!=='undefined'?self:this);

// ---- forecast.js ----
/* Πρόγνωση δραστηριότητας ψαριών (ίδιο μοντέλο με την καρτέλα «Σήμερα») και έλεγχος για ειδοποιήσεις.
   Χρησιμοποιείται από τη σελίδα και από το service worker (importScripts).
   1.14.84 (P1.1): ο βαθμός υπολογίζεται στον ενιαίο πυρήνα (score-core.js, AlkyonScore) με τα βάρη του score-config.js.
   Εδώ μένουν ο καιρός (Open-Meteo), ήλιος/σελήνη, οι ειδοποιήσεις και οι ρυθμίσεις του χρήστη (προφίλ, είδος, όρια)·
   το hourScore, το learnBins, το learnAdj και το παράθυρο της ημέρας καλούν τον πυρήνα. Ίδια αποτελέσματα με την 1.14.83 (tests/unit/score-parity). */
(function(g){
'use strict';
const AS=g.AlkyonScore, CFG=g.AlkyonScoreConfig, G2=g.AlkyonScoreConfig2;
/* score-gate: το είδος με ώρα/μήνα (tod, m) του SPKB για τον νέο βαθμό */
/* m-notif-closed (Μ4.23 · Dinos 24/12/2026 20:02 «Ναι», Ε4.9–Ε4.14): η χώρα του σημείου μέσα στον κοινό κώδικα, ώστε ο κανόνας «απαγορεύεται / κλειστός» να ισχύει και στον server
   και στο service worker (εκεί δεν υπάρχει το window.AK.region). ΚΑΘΑΡΟ ΑΝΤΙΓΡΑΦΟ του v4/core.js AK.region· το unit test ελέγχει ότι δίνουν το ίδιο σε πλέγμα σημείων. */
function regionOf(lat,lon){ if(lat==null||lon==null||lat===''||lon===''||isNaN(lat)||isNaN(lon)) return null; lat=+lat; lon=+lon;
  if(lat>34.4&&lat<35.8&&lon>32.1&&lon<34.7) return 'cy';
  if(lat<34.75||lat>41.8||lon<19.2||lon>29.8) return null;
  if(lat>40.6&&lon>26.65) return null;
  if(lat>38.45&&lat<=40.6&&lon>26.64) return null;
  if(lat>38.15&&lat<=38.45&&lon>26.24) return null;
  if(lat>37.3&&lat<=38.15&&lon>27.15) return null;
  if(lat>36.93&&lat<=37.3&&lon>27.38) return null;
  if(lat>36.68&&lat<=36.93&&lon>27.45) return null;
  if(lat>36.0&&lat<=36.68&&lon>28.3&&!(lat<36.17&&lon>29.5&&lon<29.62)) return null;
  return 'gr'; }
/* Κυνηγός (Coryphaena hippurus): κλειστός για ερασιτέχνες πριν τις 15/8 σε Κύπρο και Ελλάδα. ΙΔΙΟΣ κανόνας ημερομηνίας και περιοχής με τη σελίδα Πρόγνωση (v4/forecast-view.js dolShut)
   και τη φόρμα «Νέο ψάρι» (το ελέγχει το unit test). Ισχύει για κάθε έτος από το 2026 (Ε4.13: και στις 15/8/2027 ανοίγει με τον κανόνα του 2026). */
function isDolSp(sp){ return !!sp&&/coryphaena hippurus/.test(String(sp.l||'').toLowerCase()); }
function dolShutDay(sp,cc,date){ date=String(date||''); return isDolSp(sp)&&(cc==='cy'||cc==='gr')&&date.length>=10&&date.slice(0,4)>='2026'&&date.slice(5,10)<'08-15'; }
/* για τη σημείωση της σελίδας Ειδοποιήσεις: 'season' (Κυνηγός πριν τις 15/8) | 'ban' (απαγορεύεται για ερασιτέχνες) | null */
function closedKind(sp,lat,lon,date){ try{ const cc=regionOf(lat,lon), s=spFull(sp); if(!s||!cc) return null; if(dolShutDay(s,cc,date)) return 'season'; return (AS.closedFor&&AS.closedFor(s,cc))?'ban':null; }catch(e){ return null; } }
function spFull(sp){ if(!sp) return null; try{ const kb=(typeof self!=='undefined'&&self.SPKB)||[], l=(sp.l||'').toLowerCase(), n=sp.n||''; const e=kb.find(k=>(l&&(k.l||'').toLowerCase()===l)||k.n===n); return e?Object.assign({},sp,{tod:e.tod,m:e.m,sst:sp.sst||e.sst}):sp; }catch(e){ return sp; } }
if(!AS||!CFG) throw new Error('forecast.js: φόρτωσε πρώτα score-config.js και score-core.js');
const clamp=AS.clamp;
const pad=n=>String(n).padStart(2,'0');
const SYN=29.530588853, REF=Date.UTC(2000,0,6,18,14);
const circDist=AS.circDist;
/* offset (λεπτά) της Κύπρου για μια συγκεκριμένη μέρα, ώστε να μετράει η αλλαγή ώρας μέσα στην πρόγνωση */
function nicOffAt(date,fallback,zone){ try{ var p=new Intl.DateTimeFormat('en-US',{timeZone:zone||'Asia/Nicosia',timeZoneName:'shortOffset'}).formatToParts(new Date(date+'T12:00:00Z')).find(function(x){ return x.type==='timeZoneName'; }).value, m=/GMT([+-])(\d+)(?::(\d+))?/.exec(p); if(m) return (m[1]==='-'?-1:1)*(parseInt(m[2],10)*60+(m[3]?parseInt(m[3],10):0)); if(p==='GMT'||p==='UTC') return 0; }catch(e){} return fallback; }
/* v31z361: ακριβής θέση σελήνης (σειρά χαμηλής ακρίβειας του Meeus, ~0,3°) αντί για την παλιά προσέγγιση από τη φάση.
   Δίνει ώρες μεσουρανήματος (σελήνη από πάνω), αντιμεσουρανήματος (από κάτω), ανατολής και δύσης με ακρίβεια λίγων λεπτών. */
const RD=Math.PI/180;
const jdD=ms=>ms/86400000+2440587.5-2451545;
function sunLon(d){ const M=(357.529+0.98560028*d)*RD; return (M/RD+1.9148*Math.sin(M)+0.02*Math.sin(2*M)+180+102.9372)*RD; }
function moonEq(d){ const T0=d/36525;
  const L=218.32+481267.881*T0+6.29*Math.sin((135.0+477198.87*T0)*RD)-1.27*Math.sin((259.3-413335.36*T0)*RD)+0.66*Math.sin((235.7+890534.22*T0)*RD)+0.21*Math.sin((269.9+954397.74*T0)*RD)-0.19*Math.sin((357.5+35999.05*T0)*RD)-0.11*Math.sin((186.5+966404.03*T0)*RD);
  const B=5.13*Math.sin((93.3+483202.02*T0)*RD)+0.28*Math.sin((228.2+960400.89*T0)*RD)-0.28*Math.sin((318.3+6003.15*T0)*RD)-0.17*Math.sin((217.6-407332.21*T0)*RD);
  const lam=L*RD, b=B*RD, e=(23.4393-3.6e-7*d)*RD;
  return {ra:Math.atan2(Math.sin(lam)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(lam)),dec:Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(lam)),lam}; }
/* ύψος σελήνης (μοίρες, γεωκεντρικό) */
function moonAlt(ms,lat,lon){ const d=jdD(ms), m=moonEq(d), H=(280.46061837+360.98564736629*d)*RD+lon*RD-m.ra;
  return Math.asin(Math.sin(lat*RD)*Math.sin(m.dec)+Math.cos(lat*RD)*Math.cos(m.dec)*Math.cos(H))/RD; }
/* φάση: 0 = νέα, 0,5 = πανσέληνος· φωτισμός 0–1 */
function moonPhase(ms){ const d=jdD(ms), el=((moonEq(d).lam-sunLon(d))/RD%360+360)%360; return {f:el/360,illum:(1-Math.cos(el*RD))/2}; }
/* 1.9.44: επόμενη νέα σελήνη και πανσέληνος μετά από ms (ακρίβεια ~10′): {nw, full} σε ms */
/* 1.9.47: καλύτερα βράδια για καλαμάρι: ανά μέρα η καλύτερη ώρα γύρω από τη δύση (±90′) με άνεμο <8 kn, κύμα ≤0,6 m και ασφαλή,
   μόνο μέρες έως ~3 μέρες από τη νέα σελήνη (αν δοθεί nw). Ταξινόμηση από τον μεγαλύτερο βαθμό. */
/* 1.9.50: σκοτάδι για καλαμάρι: από το σούρουπο (δύση +30′) όσο η σελήνη είναι κάτω από τον ορίζοντα ή πολύ λεπτή (φωτισμός <15%),
   έως την ανατολή της ή την αυγή (ανατολή ηλίου −30′). Επιστρέφει {s,e,why} σε λεπτά από τα μεσάνυχτα της ημέρας (e μπορεί >1440): why 'moon' = βγαίνει το φεγγάρι, 'dawn' = σκοτάδι ως το πρωί. */
function darkWin(date,set,rise,lat,lon,tz){ if(set==null||rise==null||lat==null) return null;
  const [y,m,d]=date.split('-').map(Number), base=Date.UTC(y,m-1,d)-(tz||0)*60000, s0=set+30, e0=rise+1440-30, step=10;
  const dark=mn=>{ const ms=base+mn*60000; return moonAlt(ms,lat,lon)<0.125||moonPhase(ms).illum<0.15; };
  let s=null; for(let t=s0;t<e0;t+=step){ if(dark(t)){ s=Math.round(t); break; } } if(s==null) return null;
  for(let t=s;t<e0;t+=step){ if(!dark(t)) return {s,e:Math.round(t),why:'moon'}; }
  return {s,e:Math.round(e0),why:'dawn'}; }
/* κείμενο: «σκοτάδι 17:20 ως το πρωί» ή «σκοτάδι 22:40–01:30 (βγαίνει το φεγγάρι)» */
function darkTxt(w,en){ if(!w) return ''; const hm=m=>{ m=((Math.round(m)%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
  return (en?'dark ':'σκοτάδι ')+hm(w.s)+(w.why==='dawn'?(en?' till morning':' ως το πρωί'):'–'+hm(w.e)+(en?' (moonrise)':' (βγαίνει το φεγγάρι)')); }
function squidEves(days,nw,opt){ const D=86400000, out=[], now=opt&&opt.now;
  for(const d of days||[]){ if(d.set==null) continue;
    if(nw!=null&&Math.abs(Date.parse(d.date+'T12:00:00Z')-nw)>3.5*D) continue;
    let best=null;
    for(const x of d.hours||[]){ if(Math.abs(x.hr*60+30-d.set)>90) continue; if(now&&x.t<now) continue;
      if(x.safe===false||(x.wind!=null&&x.wind>=8)||(x.wave!=null&&x.wave>0.6)) continue;
      if(!best||x.score>best.score) best=x; }
    if(best) out.push({date:d.date,hr:best.hr,score:best.score,wind:best.wind,wave:best.wave,set:d.set,dark:opt&&opt.lat!=null?darkWin(d.date,d.set,d.rise,opt.lat,opt.lon,opt.tz):null}); }
  return out.sort((a,b)=>b.score-a.score); }
function nextMoon(ms){ const H=3600000, fz=t=>moonPhase(t).f; let nw=null, full=null, t=ms, a=fz(t);
  for(let i=0;i<24*32&&(nw==null||full==null);i++){ const t2=t+6*H, b=fz(t2);
    if(nw==null&&b<a){ let lo=t, hi=t2; for(let k=0;k<12;k++){ const m=(lo+hi)/2; if(fz(m)<fz(lo)) hi=m; else lo=m; } nw=Math.round(hi); }
    if(full==null&&a<0.5&&b>=0.5){ let lo=t, hi=t2; for(let k=0;k<12;k++){ const m=(lo+hi)/2; if(fz(m)<0.5) lo=m; else hi=m; } full=Math.round(hi); }
    t=t2; a=b; }
  return {nw,full}; }
/* γεγονότα σελήνης μεταξύ ms0 και ms1: rise, set, upper (από πάνω), lower (από κάτω). Ανατολή/δύση στο +0,125° (γεωκεντρικό, με διάθλαση και παράλλαξη). */
function moonEvents(ms0,ms1,lat,lon){
  const step=10*60000, H0=0.125, out=[]; let a0=moonAlt(ms0-step,lat,lon), a1=moonAlt(ms0,lat,lon);
  for(let t=ms0;t<ms1;t+=step){
    const a2=moonAlt(t+step,lat,lon);
    if((a1-H0)*(a2-H0)<=0&&a1!==a2){ const k=(H0-a1)/(a2-a1); if(k>=0&&k<1) out.push({type:a2>a1?'rise':'set',t:t+k*step}); }
    if((a1>=a0&&a1>a2)||(a1<=a0&&a1<a2)){ const den=a0-2*a1+a2, x=den?0.5*(a0-a2)/den:0; out.push({type:a1>a0||a1>a2?'upper':'lower',t:t+x*step,alt:a1}); }
    a0=a1; a1=a2;
  }
  return out.sort((x,y)=>x.t-y.t);
}
/* περίοδοι solunar (Knight): κύριες ±45′ γύρω από σελήνη πάνω/κάτω, δευτερεύουσες ±30′ γύρω από ανατολή/δύση */
const SOL_MAJ=CFG.solunar.major.window, SOL_MIN=CFG.solunar.minor.window;
function solunarPeriods(ms0,ms1,lat,lon){
  return moonEvents(ms0-3*3600000,ms1+3*3600000,lat,lon).map(e=>{
    const maj=e.type==='upper'||e.type==='lower', w=(maj?SOL_MAJ:SOL_MIN)*60000;
    return {kind:maj?'major':'minor',ev:e.type,t:e.t,s:e.t-w,e:e.t+w};
  }).filter(p=>p.e>=ms0&&p.s<=ms1);
}
function sunMoon(dateStr,lat,lon,tz){
  const [y,m,d]=dateStr.split('-').map(Number);
  const noonUtc=Date.UTC(y,m-1,d,12);
  const n=Math.floor((noonUtc-Date.UTC(y,0,0))/86400000), la=lat*Math.PI/180;
  const gm=2*Math.PI/365*(n-1);
  const eq=229.18*(0.000075+0.001868*Math.cos(gm)-0.032077*Math.sin(gm)-0.014615*Math.cos(2*gm)-0.040849*Math.sin(2*gm));
  const dec=0.006918-0.399912*Math.cos(gm)+0.070257*Math.sin(gm)-0.006758*Math.cos(2*gm)+0.000907*Math.sin(2*gm)-0.002697*Math.cos(3*gm)+0.00148*Math.sin(3*gm);
  const cosH=Math.cos(90.833*Math.PI/180)/(Math.cos(la)*Math.cos(dec))-Math.tan(la)*Math.tan(dec);
  const H=Math.acos(clamp(cosH,-1,1))*180/Math.PI;
  const noon=720-4*lon-eq+tz, rise=720-4*(lon+H)-eq+tz, set=720-4*(lon-H)-eq+tz;
  /* v31z361: σελήνη από ακριβή υπολογισμό. Λεπτά από τα μεσάνυχτα της τοπικής μέρας (μπορεί <0 ή >1440 για περιόδους που περνούν τα μεσάνυχτα) */
  const ms0=Date.UTC(y,m-1,d)-tz*60000, ph=moonPhase(ms0+12*3600000), mm=t=>(t-ms0)/60000;
  const per=solunarPeriods(ms0,ms0+86400000,lat,lon), pick=(k)=>{ const e=per.find(p=>p.ev===k&&p.t>=ms0&&p.t<ms0+86400000); return e?((mm(e.t)%1440)+1440)%1440:null; };
  return {rise,set,f:ph.f,illum:ph.illum,ms0,
    maj:per.filter(p=>p.kind==='major').map(p=>mm(p.t)), min:per.filter(p=>p.kind==='minor').map(p=>mm(p.t)), periods:per,
    transit:pick('upper'),anti:pick('lower'),mrise:pick('rise'),mset:pick('set')};
}
/* απόσταση (λεπτά) της ώρας t από την πιο κοντινή περίοδο μιας λίστας */
const nearMin=AS.nearMin;
/* v31z363: είδος-στόχος για τον βαθμό. Στη σελίδα έρχεται από «Τι να ψαρέψω» (alkyon-advsp + knowledge.js),
   στον server και στο service worker από τη ρύθμιση (cfg.sp = {n, l, sst}). */
function targetSp(w){
  if(w&&w.sp) return w.sp;
  try{ if(typeof localStorage==='undefined') return null; const n=localStorage.getItem('alkyon-advsp'); if(!n) return null; let v=n; try{ v=JSON.parse(n); }catch(x){} if(!v) return null;
    const kb=(typeof self!=='undefined'&&self.SPKB)||[], e=kb.find(k=>k.n===v); return e?{n:e.n,l:e.l,sst:e.sst}:{n:v}; }catch(e){ return null; }
}
/* ειδικοί κανόνες από μελέτες: καλαμάρι (Cabanellas-Reboredo κ.ά. 2012, Μαγιόρκα), ξιφίας (Ceyhan κ.ά. 2018, Αν. Μεσόγειος) */
function spKind(sp){ return AS.kindOf(sp); }
/* 1.9.27: τι λέει η έρευνα για τη φάση της σελήνης σε κάθε είδος (k: 'new' μετρά στον βαθμό, 'none' ψάχτηκε και δεν βρέθηκε, null καμία μελέτη) */
function moonInfo(sp){
  if(sp===undefined) sp=targetSp({});
  const s=((sp&&(sp.l||''))+' '+(sp&&sp.n||'')).toLowerCase();
  if(/loligo|καλαμάρ|squid/.test(s)) return {k:'new',el:'Καλαμάρι: πιο πολλά κοντά στη νέα σελήνη, με λίγο άνεμο και χαμηλή πίεση, σε ένα στενό παράθυρο γύρω από το σούρουπο. Μετρά στον βαθμό.',en:'Squid: more near the new moon, with light wind and low pressure, in a short window around sunset. Counted in the score.',src:'Cabanellas-Reboredo et al. 2012, ICES J. Mar. Sci. (Mallorca)'};
  /* score-gate 1.14.284: η Andrzejaczek 2024 αφορά μόνο μεγάλα πελαγικά, όχι σκουμπρί/σαφρίδι (έλεγχος πηγών 14/12)· ροφός/κυνηγός μετρούν λίγο στον νέο Δείκτη */
  if(/epinephelus|ροφ|grouper/.test(s)) return {k:'new',el:'Ροφός: λίγο περισσότερα από τη νέα σελήνη ως το πρώτο τέταρτο (+2). Χαμηλή βεβαιότητα.',en:'Dusky grouper: slightly more from new moon to first quarter (+2). Low confidence.',src:'υπόθεση Alkyon (έρευνα 14/12/2026)'};
  if(/coryphaena|κυνηγ|mahi|dorado/.test(s)) return {k:'new',el:'Κυνηγός: λίγο περισσότερα με πανσέληνο (+3). Χαμηλή βεβαιότητα.',en:'Mahi-mahi: slightly more at full moon (+3). Low confidence.',src:'υπόθεση Alkyon (έρευνα 14/12/2026)'};
  if(/sarda|thunnus|euthynnus|auxis|παλαμίδ|τόνο|bonito|tuna/.test(s)) return {k:'none',el:'Μεγάλα πελαγικά (τόνος, παλαμίδα): με φεγγάρι κατεβαίνουν πιο βαθιά τη νύχτα, αλλά οι μελέτες δεν βρίσκουν διαφορά στο πόσα πιάνονται. Δεν μετρά στον βαθμό.',en:'Large pelagics (tuna, bonito): with moonlight they go deeper at night, but studies find no difference in catch rates. Not counted in the score.',src:'Andrzejaczek et al. 2024, Rev. Fish Biol. Fish. (190 studies)'};
  if(/xiphias|ξιφ|swordfish/.test(s)) return {k:'none',el:'Ξιφίας: παγκόσμια πιάνεται περισσότερο με φεγγάρι, αλλά στην Ανατολική Μεσόγειο δεν βρέθηκε διαφορά. Δεν μετρά στον βαθμό.',en:'Swordfish: worldwide more are caught with moonlight, but no difference was found in the Eastern Mediterranean. Not counted in the score.',src:'Andrzejaczek et al. 2024; Ceyhan et al. 2018'};
  if(/diplodus sargus|σαργό|white seabream/.test(s)) return {k:'none',el:'Σαργός: η ανασκόπηση για τον σαργό δεν εξετάζει τη σελήνη (μετρούν η θερμοκρασία και ο καιρός). Δεν μετρά στον βαθμό.',en:'White seabream: the review on this species does not look at the moon (temperature and weather matter). Not counted in the score.',src:'Giacalone et al. 2022, Environ. Biol. Fish.'};
  if(sp&&(sp.n||sp.l)) return {k:null,el:'Δεν υπάρχει μελέτη για τη φάση της σελήνης σε αυτό το ψάρι, γι’ αυτό δεν μετρά στον βαθμό. Μετρά ό,τι δείχνουν τα δικά σου ψάρια.',en:'There is no study on moon phase for this fish, so it is not counted in the score. What your own catches show is what counts.',src:''};
  return {k:null,el:'Η φάση μετρά μόνο όταν διαλέξεις είδος που έχει μελέτη (π.χ. καλαμάρι). Στα άλλα ψάρια οι μελέτες βρίσκουν μικρή επίδραση (5–10%) και με αντίθετη κατεύθυνση από είδος σε είδος.',en:'Moon phase counts only when you pick a species with a study (e.g. squid). For other fish, studies find a small effect (5–10%) that goes in opposite directions between species.',src:'Pulver 2017, N. Am. J. Fish. Manage.; Lowry et al. 2007, Fish. Res.'};
}
/* Ο βαθμός της ώρας. Εδώ διαβάζονται μόνο οι ρυθμίσεις του χρήστη· ο υπολογισμός είναι στο AlkyonScore.hour (score-core.js) με τα βάρη του score-config.js.
   w.bite = μόνο «τσίμπημα» (σαν να ήταν ήρεμη η θάλασσα). w.sp / w.prof αν δοθούν υπερισχύουν των ρυθμίσεων (server, ρολόι, service worker). */
function scoreCtx(w){
  /* προφίλ ψαρέματος. Στο service worker και στον server δεν υπάρχει localStorage, άρα χωρίς w.prof ισχύει «βάρκα». */
  let prof=w.prof; if(!prof){ try{ prof=typeof localStorage!=='undefined'?localStorage.getItem('alkyon-fprof'):null; }catch(e){ prof=null; } }
  return {sp:targetSp(w),prof};
}
function hourScore(sm,hr,w){ return AS.hour(sm,hr,w,scoreCtx(w)); }
const bft=w=>[1,4,7,11,17,22,28,34,41,48,56,64].filter(x=>x<=w).length;
/* v31z525: όρια «ασφαλούς» ώρας ρυθμίζονται από τον χρήστη (alkyon-limits: kn, kn, m)· προεπιλογή όπως πριν */
const LIMD={wind:CFG.limits.wind,wave:CFG.limits.wave,gust:CFG.limits.gust}; let LIMO=null;
function lims(){ if(LIMO) return Object.assign({},LIMD,LIMO); try{ const o=typeof localStorage!=='undefined'?JSON.parse(localStorage.getItem('alkyon-limits')||'null'):null; if(o&&typeof o==='object') return Object.assign({},LIMD,o); }catch(e){} return LIMD; }
const safeWith=L=>h=>h.wind<=L.wind&&(h.wave==null||h.wave<=L.wave)&&(h.gust==null||h.gust<=L.gust)&&(h.code==null||h.code<CFG.storm.code);
const safeHour=h=>safeWith(lims())(h);
/* 1.14.23: «ο δείκτης μαθαίνει»: τα ευρήματα του «Πότε τσιμπάνε» (bite_stats) διορθώνουν λίγο τον δείκτη κάθε ώρας.
   Μόνο ισχυρά ευρήματα (και οι δύο μέθοδοι, ή ≥ 15 ψάρια), με «συρρίκνωση» n/(n+60): λίγα στοιχεία → σχεδόν καμία αλλαγή. Όριο ±15%.
   h.learn = τι ταίριαξε (για την εξήγηση). */
function learnBins(sm,h){ return AS.bins(sm,h); }
/* 1.14.24: {by:{sea,spear,lake}} → η ομάδα του προφίλ (σκάφος/ακτή = θάλασσα με καλάμι) */
const CEPH_L=['loligo vulgaris','loligo forbesii','alloteuthis media','alloteuthis subulata','todarodes sagittatus','illex coindetii','ommastrephes bartramii','sepia officinalis','sepia elegans','sepia orbignyana','sepioteuthis lessoniana','octopus vulgaris','eledone cirrhosa','eledone moschata'];
/* 1.14.26: με στόχο είδος: πρώτα τα ευρήματα του είδους (με δανεισμό από την ομάδα του), μετά κεφαλόποδα αν είναι κεφαλόποδο, αλλιώς η ομάδα του προφίλ */
function learnPick(L,sp){ if(!L||!L.by) return L; const la=String(sp&&typeof sp==='object'?(sp.l||''):(sp||'')).toLowerCase(); if(la){ if(L.sp&&L.sp[la]) return L.sp[la]; if(CEPH_L.indexOf(la)>=0) return L.by.ceph||null; } let p='boat'; try{ p=(typeof window!=='undefined'&&window.AK&&window.AK.prof)?window.AK.prof():'boat'; }catch(e){} return L.by[p==='spear'?'spear':p==='lake'?'lake':'sea']||null; }
function learnAdj(L,sm,h){ return AS.learn(L,sm,h); }
function ptrendOf(d){return d<=-3?'fast':d<=-1?'slow':d>=1?'rise':'stable';}
async function fetchJson(url,fetchFn){
  const f=fetchFn||fetch, ac=typeof AbortController!=='undefined'?new AbortController():null, t=ac&&setTimeout(()=>ac.abort(),12000);
  try{ const r=await f(url,ac?{signal:ac.signal}:undefined); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  finally{ if(t) clearTimeout(t); }
}
/* Επιστρέφει {days:[{date,best,win,hours,avgWind,avgWave,safe,why,wx}], tz, nowLocal}. opt.days = πόσες ημέρες (προεπιλογή 3, έως 14). */
const EXPC={};
async function getForecast(lat,lon,fetchFn,opt){
  const nd=Math.min(14,Math.max(1,(opt&&opt.days)||3));
  const q='latitude='+lat.toFixed(4)+'&longitude='+lon.toFixed(4);
  const [w,m]=await Promise.allSettled([
    fetchJson('https://api.open-meteo.com/v1/forecast?'+q+'&hourly=pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,temperature_2m,precipitation_probability,precipitation,weather_code,rain,showers,visibility,apparent_temperature,cape&wind_speed_unit=kn&timezone=auto&past_days=2&forecast_days='+(nd+1),fetchFn),
    fetchJson('https://marine-api.open-meteo.com/v1/marine?'+q+'&hourly=wave_height,wave_period,wind_wave_height,swell_wave_height,sea_surface_temperature,sea_level_height_msl&timezone=auto&past_days=2&forecast_days='+(nd+1),fetchFn)
  ]);
  if(w.status!=='fulfilled') throw new Error('weather');
  const H=w.value.hourly||{}, T=H.time||[], tz=Math.round((w.value.utc_offset_seconds||0)/60);
  const mar={}; if(m.status==='fulfilled'&&m.value.hourly&&m.value.hourly.time){ const MH=m.value.hourly; MH.time.forEach((t,i)=>{mar[t]={ww:MH.wind_wave_height?MH.wind_wave_height[i]:null,sw:MH.swell_wave_height?MH.swell_wave_height[i]:null,wave:MH.wave_height?MH.wave_height[i]:null,period:MH.wave_period?MH.wave_period[i]:null,sst:MH.sea_surface_temperature?MH.sea_surface_temperature[i]:null,lvl:MH.sea_level_height_msl?MH.sea_level_height_msl[i]:null};}); }
  const tideAt=(t)=>{ const i=m.status==='fulfilled'&&m.value.hourly&&m.value.hourly.time?m.value.hourly.time.indexOf(t):-1; const L=i>0&&m.value.hourly.sea_level_height_msl; if(!L||typeof L[i-1]!=='number'||typeof L[i+1]!=='number') return null; const d=L[i+1]-L[i-1]; return d>0.01?'up':d<-0.01?'down':'slack'; };
  const nowLocal=new Date(Date.now()+tz*60000).toISOString().slice(0,16);
  const today=nowLocal.slice(0,10);
  /* 1.2.1: και οι 2 προηγούμενες μέρες (past_days=2), βαθμολογημένες με τον ίδιο τρόπο, σε χωριστό fc.past· το fc.days μένει από σήμερα */
  const past0=(()=>{ const d=new Date(today+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()-2); return d.toISOString().slice(0,10); })();
  const at=(k,i)=>H[k]?H[k][i]:null, nn=v=>typeof v==='number'?v:null;
  /* 1.9.11: κατεύθυνση ανέμου ως προς την ακτή. Όταν ο άνεμος έρχεται από τη στεριά (λίγα km ανοιχτής θάλασσας προς τα εκεί),
     το κύμα ανέμου κοντά στο σημείο είναι μικρότερο από του μοντέλου (που είναι ανοιχτά). Μειώνεται ΜΟΝΟ το κύμα ανέμου (fetch-limited),
     το swell μένει όλο, και η τιμή δεν ανεβαίνει ποτέ πάνω από του μοντέλου. Μόνο στην εφαρμογή (χρειάζεται τον χάρτη ακτής). */
  const EXP=(opt&&opt.local===false)?null:(()=>{ try{ const X=typeof window!=='undefined'?window.AlkyonExposure:null; const k=lat.toFixed(3)+','+lon.toFixed(3); let r=EXPC[k]; if(r===undefined){ r=X&&X.compute?X.compute(lat,lon):null; EXPC[k]=r; } return r&&r.dirs?{r,hs:X.hs}:null; }catch(e){ return null; } })();
  const localWave=(mm,ws,dir)=>{ if(!EXP||mm.wave==null||mm.ww==null||mm.sw==null||ws==null||dir==null) return null;
    const f=EXP.r.dirs[Math.round((((dir%360)+360)%360)/22.5)%16].km; if(!(f<20)) return null;
    const wl=EXP.hs(ws*0.5144,Math.max(0.5,f)), ww=Math.min(mm.ww,wl), v=Math.sqrt(mm.sw*mm.sw+ww*ww);
    return v<mm.wave-0.05?Math.round(v*100)/100:null; };
  /* 1.14.87 (P1.3a): οι ρυθμίσεις του χρήστη περνούν ρητά εκεί που δεν υπάρχει localStorage (server, ρολόι, service worker), ώστε η ίδια ώρα να παίρνει τον ίδιο βαθμό με την εφαρμογή:
     opt.sp = είδος-στόχος, opt.prof = προφίλ ψαρέματος ('boat'|'shore'|'lake'|'spear'), opt.limits = τα όρια «ασφαλούς» ώρας του χρήστη. Χωρίς αυτά όλα μένουν όπως ήταν. */
  const UX=(opt&&(opt.sp||opt.prof))?Object.assign({},opt.sp?{sp:opt.sp}:null,opt.prof?{prof:opt.prof}:null):null;
  const SAFE=(opt&&opt.limits&&typeof opt.limits==='object')?safeWith(Object.assign({},LIMD,opt.limits)):safeHour;
  /* score-gate (Στάδια Ι + Λ, 2026.12-2): ο Δείκτης = ΜΟΝΟ ψάρια (AS.hour2), ο παλιός βαθμός κρυφά (scoreOld), πύλη θάλασσας (gate).
     opt.legacy = ακριβώς η παλιά πρόγνωση (tests ισοτιμίας με την 1.14.83· τίποτα νέο στις ώρες). */
  const NEW=!(opt&&opt.legacy)&&!!(AS.hour2&&G2);
  const ctx0=scoreCtx(UX||{}), sp2=spFull(ctx0.sp), cc2=(opt&&opt.cc)||(()=>{ try{ return typeof window!=='undefined'&&window.AK&&window.AK.region?window.AK.region(lat,lon):null; }catch(e){ return null; } })()||((opt&&opt.legacy)?null:regionOf(lat,lon)) /* m-notif-closed: server και service worker */;
  const lights2=(opt&&opt.lights!=null)?!!opt.lights:(()=>{ try{ return typeof localStorage!=='undefined'&&localStorage.getItem('alkyon-v4-lights')==='true'; }catch(e){ return false; } })();
  const prof2=ctx0.prof||'boat', ctx2={sp:sp2,prof:prof2,lights:lights2,cc:cc2}, closed2=AS.closedFor?AS.closedFor(sp2,cc2):false;
  /* Β.4: στο σκάφος, όταν ο τόπος ΔΕΝ είναι επιλεγμένο σημείο στη θάλασσα (GPS, λιμάνι, πόλη), τα όρια κρίνονται με το κύμα ΑΝΟΙΧΤΑ */
  const judge=h=>(NEW&&prof2==='boat'&&!(opt&&opt.seaSpot)&&h.waveOff!=null)?Object.assign({},h,{wave:h.waveOff}):h;
  const newHour=(h,sm,date,mal,chl,thd)=>{ const w2={sst:h.sst,sstD48:h.sD,rain:h.rain,rain48:h.r48,stormAgo:h.stA,pres:h.pres,ptrend:h.ptrend,cloud:h.cloud,temp:h.temp,wind:h.wind,wave:h.waveOff!=null?h.waveOff:h.wave,month:+date.slice(5,7)-1};
    const s2=AS.hour2(sm,h.hr,w2,ctx2), sOld=hourScore(sm,h.hr,UX?Object.assign({},UX,h):h), safe=SAFE(judge(h));
    return {chl,thd,mal,clp:h.clp,mm:h.mm,t:h.t,hr:h.hr,p:h.p,pres:h.pres,wind:h.wind,wave:h.wave,waveOff:h.waveOff,gust:h.gust,code:h.code,ptrend:h.ptrend,tide:h.tide,dir:h.dir,temp:h.temp,rain:h.rain,cloud:h.cloud,sst:h.sst,period:h.period,rmm:h.rmm,shw:h.shw,vis:h.vis,atp:h.atp,cape:h.cape, /* m-fc-wx: βροχή/μπόρες mm, ορατότητα m, «αισθάνεσαι» °C, CAPE J/kg (μόνο εμφάνιση, όχι Δείκτης) */
      score:s2,bite:s2,scoreOld:sOld,biteOld:hourScore(sm,h.hr,Object.assign({},UX,h,{bite:true})),safe,gate:safe?'ok':'no',closed:(closed2||dolShutDay(sp2,cc2,date))||undefined /* m-notif-closed: και ο Κυνηγός πριν τις 15/8 */,r48:h.r48,sD:h.sD}; };
  const byDay={};
  for(let i=0;i<T.length;i++){
    const t=T[i], date=t.slice(0,10); if(date<past0) continue;
    const p=at('pressure_msl',i), p0=i>=3?H.pressure_msl[i-3]:null, c=at('cloud_cover',i), ws=at('wind_speed_10m',i);
    if(ws==null) continue;
    const mm=mar[t]||{};
    /* score-gate (2026.12-2): ιστορικό 48 h για τον νέο βαθμό (βροχή, καταιγίδα 1–3 μέρες πριν, μεταβολή SST)· στις legacy ώρες δεν αντιγράφονται */
    let r48=null; if(H.precipitation&&i>=48){ r48=0; for(let k=i-48;k<i;k++){ const v=H.precipitation[k]; if(typeof v==='number') r48+=v; } }
    let stA=false; if(H.weather_code) for(let k=Math.max(0,i-72);k<=i-24;k++){ if(H.weather_code[k]>=95){ stA=true; break; } }
    const m48=i>=48?mar[T[i-48]]:null, sD=(m48&&typeof m48.sst==='number'&&typeof mm.sst==='number')?mm.sst-m48.sst:null;
    (byDay[date]=byDay[date]||[]).push({r48,stA,sD,t,hr:+t.slice(11,13),pres:p,wind:ws,gust:nn(at('wind_gusts_10m',i)),dir:nn(at('wind_direction_10m',i)),temp:nn(at('temperature_2m',i)),rain:nn(at('precipitation_probability',i)),mm:nn(at('precipitation',i)),code:nn(at('weather_code',i)),p:nn(p),cc:nn(c),rmm:nn(at('rain',i)),shw:nn(at('showers',i)),vis:nn(at('visibility',i)),atp:nn(at('apparent_temperature',i)),cape:nn(at('cape',i)),
      wave:(()=>{ const lw=localWave(mm,ws,nn(at('wind_direction_10m',i))); return lw!=null?lw:nn(mm.wave); })(),waveOff:localWave(mm,ws,nn(at('wind_direction_10m',i)))!=null?nn(mm.wave):null,period:nn(mm.period),sst:nn(mm.sst),tide:tideAt(t),ptrend:(p!=null&&p0!=null)?ptrendOf(p-p0):'stable',clp:c,cloud:c==null?'part':c<20?'clear':c<70?'part':'over'});
  }
  const num=a=>a.filter(v=>typeof v==='number'), av=a=>{a=num(a);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null;}, mx=a=>{a=num(a);return a.length?Math.max(...a):null;}, mn=a=>{a=num(a);return a.length?Math.min(...a):null;};
  const days=[], past=[], dks=Object.keys(byDay).sort();
  for(const date of dks.filter(x=>x<today).concat(dks.filter(x=>x>=today).slice(0,nd))){
    const zn=(typeof w.value.timezone==='string')?w.value.timezone:null, tzd=zn?nicOffAt(date,tz,zn):(tz===120||tz===180)?nicOffAt(date,tz):tz, sm=sunMoon(date,lat,lon,tzd), rows=byDay[date];
    const LRN=learnPick((opt&&opt.learn)||(opt&&opt.learn===false?null:(typeof window!=='undefined'&&window.AlkyonLearn)||null),opt&&opt.sp);
    const chl=(opt&&typeof opt.chl==='number'&&(Date.parse(date)-Date.parse(today))/864e5<=2)?opt.chl:null, thd=(opt&&typeof opt.thd==='number'&&(Date.parse(date)-Date.parse(today))/864e5<=2)?opt.thd:null;
    const hours=rows.map(h=>learnAdj(LRN,sm,NEW?newHour(h,sm,date,LRN?moonAlt(Date.parse(h.t+':00Z')-tzd*60000,lat,lon):null,chl,thd):{chl,thd,mal:LRN?moonAlt(Date.parse(h.t+':00Z')-tzd*60000,lat,lon):null,clp:h.clp,mm:h.mm,t:h.t,hr:h.hr,p:h.p,pres:h.pres,wind:h.wind,wave:h.wave,waveOff:h.waveOff,gust:h.gust,code:h.code,ptrend:h.ptrend,tide:h.tide,dir:h.dir,temp:h.temp,rain:h.rain,cloud:h.cloud,sst:h.sst,period:h.period,score:hourScore(sm,h.hr,UX?Object.assign({},UX,h):h),bite:hourScore(sm,h.hr,Object.assign({},UX,h,{bite:true})),safe:SAFE(h)}));
    const day=h=>AS.daylight(sm,h.hr);
    const cand=hours.filter(h=>h.safe&&!h.closed&&day(h)&&(date!==today||h.t>=nowLocal.slice(0,13)+':00'));
    /* παράθυρο της ημέρας (AlkyonScore.window): η μεγαλύτερη σειρά ασφαλών ωρών φωτός κοντά στον καλύτερο βαθμό */
    const W1=AS.window(hours,cand,'score'), best=cand.length?W1.best:0, win=W1.win;
    /* 1.9.32: τσίμπημα της μέρας: καλύτερη ώρα φωτός ανεξάρτητα από άνεμο/κύμα (και στις ώρες εκτός ορίων) */
    const bc=hours.filter(h=>day(h)&&(date!==today||h.t>=nowLocal.slice(0,13)+':00')), W2=AS.window(hours,bc,'bite'), bite=W2.best, biteWin=W2.win;
    const used=win?hours.filter(h=>h.hr>=win.s&&h.hr<=win.e):hours;
    const why=cand.length?'':(hours.some(h=>h.closed)?'closed':hours.some(h=>h.safe&&day(h))?'night':'unsafe'); /* score-gate (Λ): περίοδος απαγόρευσης για το είδος-στόχο → 'closed' */
    const dr=rows.filter(r=>AS.daylight(sm,r.hr)), use=dr.length?dr:rows;
    const cnt={}; let storm=false; use.forEach(r=>{ if(r.code!=null){ cnt[r.code]=(cnt[r.code]||0)+1; if(r.code>=95) storm=true; } });
    const mode=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
    const mid=rows.find(r=>r.hr===12)||rows[0];
    const wx={tmax:mx(rows.map(r=>r.temp)),tmin:mn(rows.map(r=>r.temp)),windAvg:av(use.map(r=>r.wind)),windMax:mx(use.map(r=>r.wind)),gustMax:mx(use.map(r=>r.gust)),windDir:mid?mid.dir:null,
      rainMax:mx(use.map(r=>r.rain)),rainMm:num(rows.map(r=>r.mm)).reduce((x,y)=>x+y,0),code:storm?95:(mode!=null?+mode:null),cloudAvg:av(use.map(r=>r.cc)),
      pStart:rows[0].p,pEnd:rows[rows.length-1].p,waveMax:mx(use.map(r=>r.wave)),waveAvg:av(use.map(r=>r.wave)),period:av(use.map(r=>r.period)),sst:av(rows.map(r=>r.sst)),illum:(1-Math.cos(2*Math.PI*sm.f))/2,rise:sm.rise,set:sm.set};
    (date<today?past:days).push({date,f:sm.f,rise:sm.rise,set:sm.set,best,win,bite,biteWin,why,hours,avgWind:av(used.map(h=>h.wind)),avgWave:av(used.filter(h=>h.wave!=null).map(h=>h.wave)),safe:cand.length>0,wx});
  }
  /* ωριαίο κύμα/βροχή και των 2 προηγούμενων ημερών, για την ορατότητα νερού (v31z531): [ώρα, κύμα, mm] */
  const wl=[]; for(let i=0;i<T.length;i++){ const t=T[i], mm=mar[t]||{}, r=nn(at('precipitation',i)); if(mm.wave==null&&r==null) continue; wl.push([t,mm.wave==null?null:Math.round(mm.wave*100)/100,r]); }
  /* 1.14.28: βεβαιότητα: πόσο διαφωνούν 3 μοντέλα (ECMWF, GFS, ICON) για τον μέσο άνεμο στις ώρες φωτός */
  if(opt&&opt.ens){ try{ const E=await ensSpread(lat,lon,fetchFn,nd); for(const d of days){ const e=E[d.date]; if(e){ d.unc=e; } } }catch(e){} }
  return {days,past,tz,nowLocal,wl};
}
const ENSC={};
async function ensSpread(lat,lon,fetchFn,nd){ const ck=lat.toFixed(2)+','+lon.toFixed(2); if(ENSC[ck]&&Date.now()-ENSC[ck].t<3*3600e3) return ENSC[ck].v; const v=await ensSpread0(lat,lon,fetchFn,nd); ENSC[ck]={t:Date.now(),v}; return v; }
async function ensSpread0(lat,lon,fetchFn,nd){
  const j=await fetchJson('https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(3)+'&longitude='+lon.toFixed(3)+'&hourly=wind_speed_10m&models=ecmwf_ifs025,gfs_seamless,icon_seamless&wind_speed_unit=kn&timezone=auto&forecast_days='+Math.min(14,(nd||7)+1),fetchFn);
  const H=(j&&j.hourly)||{}, T=H.time||[], M=['ecmwf_ifs025','gfs_seamless','icon_seamless'].map(k=>H['wind_speed_10m_'+k]).filter(a=>Array.isArray(a)); if(M.length<2) return {};
  const by={}; T.forEach((t,i)=>{ const hr=+t.slice(11,13); if(hr<6||hr>19) return; const d=t.slice(0,10); const o=by[d]=by[d]||M.map(()=>[]); M.forEach((a,k)=>{ if(typeof a[i]==='number') o[k].push(a[i]); }); });
  const out={}; for(const d of Object.keys(by)){ const mean=by[d].map(a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null).filter(v=>v!=null); if(mean.length<2) continue; const lo=Math.min(...mean), hi=Math.max(...mean); out[d]={lo:Math.round(lo),hi:Math.round(hi),spread:Math.round(hi-lo),bad:hi-lo>=6&&hi>=10}; }
  return out; }
/* 1.14.28: «Γιατί 72;»: πόσο ανεβάζει/κατεβάζει τον βαθμό κάθε παράγοντας (σύγκριση με «ουδέτερη» τιμή), συν όσα μετρήθηκαν (μάθηση). */
/* score-gate (Λ / Θ): οι ακριβείς αιτίες του νέου Δείκτη (μόνο ψάρια), ανά ομάδα· χωρίς «υπόλοιπο» */
function explainHour2(sm,h,o){ o=o||{}; if(!AS.explain2||!G2) return null; const c=scoreCtx(Object.assign({},h,o.sp?{sp:o.sp}:null,o.prof?{prof:o.prof}:null));
  const w2={sst:h.sst,sstD48:h.sD,rain:h.rain,rain48:h.r48,pres:h.pres,ptrend:h.ptrend,cloud:h.cloud,temp:h.temp,wind:h.wind,wave:h.waveOff!=null?h.waveOff:h.wave,month:h.t?+h.t.slice(5,7)-1:null};
  let lights=o.lights; if(lights==null){ try{ lights=typeof localStorage!=='undefined'&&localStorage.getItem('alkyon-v4-lights')==='true'; }catch(e){ lights=false; } }
  return AS.explain2(sm,h.hr,w2,{sp:spFull(c.sp),prof:c.prof||'boat',lights:!!lights,cc:o.cc||null}); }
function explainHour(sm,h,sp){ const w=Object.assign({},h,{bite:true}); if(sp) w.sp=sp; delete w.learn; const base=hourScore(sm,h.hr,w);
  const G={pt:{ptrend:'stable',pres:null},wind:{wind:8,gust:null},wave:{wave:0.3},sky:{cloud:'part',code:null,rain:0},water:{sst:null,temp:null}}, parts=[]; let sum=0;
  for(const k of Object.keys(G)){ const v=hourScore(sm,h.hr,Object.assign({},w,G[k])), d=base-v; if(Math.abs(d)>=1){ parts.push({k,d}); sum+=d; } }
  const rest=base-50-sum; if(Math.abs(rest)>=1) parts.push({k:'time',d:Math.round(rest)});
  const lk=(h.learn&&typeof h.bite==='number')?Math.round(h.bite-base):0; if(Math.abs(lk)>=1) parts.push({k:'learn',d:lk});
  return {base,score:base+lk,parts:parts.sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))}; }
/* Βρίσκει την πρώτη ιδανική ώρα τις επόμενες ~36 ώρες. */
function findIdeal(fc,threshold){
  const hourNow=fc.nowLocal.slice(0,13);
  for(const d of fc.days.slice(0,2)){
    if(!d.win||d.best<threshold) continue;
    const start=d.date+'T'+pad(d.win.s)+':00';
    if(d.date===fc.nowLocal.slice(0,10)&&start<hourNow+':00'&&d.win.e<+fc.nowLocal.slice(11,13)) continue;
    return {key:d.date+'T'+pad(d.win.s),date:d.date,win:d.win,best:d.best,wind:d.avgWind,wave:d.avgWave,isToday:d.date===fc.nowLocal.slice(0,10)};
  }
  return null;
}
function message(f){
  const day=f.isToday?'Σήμερα':'Αύριο';
  return {title:'Ιδανική ώρα για ψάρεμα',body:day+' '+pad(f.win.s)+':00–'+pad((f.win.e+1)%24)+':00 · δείκτης '+f.best+' · άνεμος '+bft(f.wind)+' Bft'+(f.wave!=null?' · κύμα '+f.wave.toFixed(1)+' m':'')};
}
/* cfg: {lat,lon,threshold,last}. Επιστρέφει {notify,key} ή null. */
async function check(cfg,fetchFn){
  if(!cfg||cfg.lat==null) return null;
  const fc=await getForecast(cfg.lat,cfg.lon,fetchFn);
  const f=findIdeal(fc,AS.alertThr?AS.alertThr(cfg.threshold):(cfg.threshold||75)); /* m-good 1.14.287: όριο από εκατοστημόρια· παλιές τιμές → νέα κλίμακα */
  if(!f||f.key===cfg.last) return null;
  const m=message(f); return {title:m.title,body:m.body,key:f.key};
}
/* Απότομη αλλαγή πίεσης τις επόμενες ~30 ώρες: ≥3 hPa σε 3 ώρες ή ≥6 hPa σε 12 ώρες. */
function pressureEvent(fc){
  const now=fc.nowLocal.slice(0,13)+':00', fut=[];
  fc.days.forEach(d=>d.hours.forEach(h=>{ if(h.p!=null&&h.t>=now) fut.push(h); }));
  let best=null;
  for(const [n,lim] of [[3,3],[12,6]]){
    for(let i=0;i+n<fut.length&&i<30;i++){
      const d=fut[i+n].p-fut[i].p;
      if(Math.abs(d)>=lim&&(!best||Math.abs(d)/lim>best.k)) best={d,k:Math.abs(d)/lim,from:fut[i].p,to:fut[i+n].p,t:fut[i].t,hours:n};
    }
  }
  return best?{dir:best.d<0?'fall':'rise',delta:Math.round(Math.abs(best.d)*10)/10,from:Math.round(best.from),to:Math.round(best.to),t:best.t,hours:best.hours}:null;
}
/* Αλλαγή ανέμου τις επόμενες `hours` ώρες σε σχέση με την τωρινή ώρα: διεύθυνση ≥deg° (όταν και οι δύο ≥4 kn) ή ένταση ≥kn. */
function windEvent(fc,w){
  const deg=(w&&w.deg)||60, kn=(w&&w.kn)||6, hours=(w&&w.hours)||6;
  const now=fc.nowLocal.slice(0,13), hs=[];
  fc.days.forEach(d=>d.hours.forEach(h=>{ if(h.t.slice(0,13)>=now&&h.wind!=null) hs.push(h); }));
  hs.sort((a,b)=>a.t<b.t?-1:1);
  if(hs.length<2) return null;
  const h0=hs[0], lim=hs.slice(1,hours+1);
  for(let i=0;i<lim.length;i++){
    const h=lim[i], ds=Math.abs(h.wind-h0.wind);
    /* 1.9.52: η στροφή μετρά μόνο με αισθητό άνεμο και στις δύο ώρες (≥7 kn)· η αλλαγή έντασης μόνο αν ο ισχυρότερος από τους δύο φτάνει τα 10 kn.
       Πριν: «NW 0 kn → NE 5 kn» έβγαινε ως αλλαγή ανέμου, ενώ είναι νηνεμία προς ελαφρύ αεράκι. */
    let dd=0; if(h0.dir!=null&&h.dir!=null&&h0.wind>=7&&h.wind>=7){ dd=Math.abs(h.dir-h0.dir)%360; if(dd>180) dd=360-dd; }
    if(dd>=deg||(ds>=kn&&Math.max(h.wind,h0.wind)>=10)) return {from:h0,to:h,dd,ds,inH:i+1};
  }
  return null;
}
/* Σημεία καμπής της πίεσης (κορυφή/κοιλάδα) σε λείανση 3 σημείων. Επιστρέφει γεγονότα:
   {kind:'peak-soon'|'trough-soon'|'peak-past'|'trough-past', t, p, h}. "soon" = σε ≤3 ώρες, "ahead" = σε 4–24 ώρες, "past" = ξεκίνησε η πτώση/άνοδος τις τελευταίες ≤4 ώρες (επιβεβαιωμένη ≥0.1 hPa). */
const TURN_PROM=0.3; /* η προηγούμενη πορεία (άνοδος πριν από κορυφή, πτώση πριν από κοιλάδα) πρέπει να είναι τουλάχιστον τόσο */
const TURN_REV=0.1;  /* v31z351: η αντιστροφή μετά την καμπή μετρά από 0,1 hPa (όχι 0,3), ώστε η ειδοποίηση να έρχεται μόλις αρχίσει η αλλαγή */
/* καμπή: πριν από αυτήν πορεία ≥0,3 hPa (μέσα σε 6 ώρες) και μετά αντιστροφή ≥0,1 hPa */
function turnOk(s,i,isMax){
  const lo=Math.max(0,i-6), hi=Math.min(s.length-1,i+6), pre=s.slice(lo,i+1), post=s.slice(i,hi+1);
  const before=isMax?s[i]-Math.min.apply(null,pre):Math.max.apply(null,pre)-s[i];
  const after=isMax?s[i]-Math.min.apply(null,post):Math.max.apply(null,post)-s[i];
  return before>=TURN_PROM-1e-6&&after>=TURN_REV-1e-6;
}
/* alert-s2 (1.14.169, Dinos 20:52): «πίεση καιρού» στις ειδοποιήσεις: όταν δοθεί wave(ms) (καθημερινό κύμα S2 + S1 της περιοχής), αφαιρείται
   πριν από τη λείανση και τους ίδιους κανόνες· χωρίς wave → ακριβώς όπως πριν. Ώρες h.t = τοπική ώρα της πρόγνωσης (fc.tz λεπτά από UTC). */
function wxP(fc,hs,wave){ if(typeof wave!=='function') return hs.map(h=>h.p); const tz=+fc.tz||0; return hs.map(h=>{ const ms=Date.parse(h.t.slice(0,16)+':00Z')-tz*60000, w=wave(ms); return h.p-(isFinite(w)?w:0); }); }
function pressureTurns(fc,wave){
  const hs=[]; fc.days.forEach(d=>d.hours.forEach(h=>{ if(h.p!=null) hs.push(h); }));
  hs.sort((a,b)=>a.t<b.t?-1:1);
  if(hs.length<8) return [];
  const raw=wxP(fc,hs,wave), s=raw.map((v,i)=>i>0&&i<raw.length-1?0.25*raw[i-1]+0.5*v+0.25*raw[i+1]:v);
  const now=fc.nowLocal.slice(0,13); let n0=-1; hs.forEach((h,i)=>{ if(h.t.slice(0,13)<=now) n0=i; });
  if(n0<0) return [];
  const out=[];
  for(let i=Math.max(3,n0-6);i<=Math.min(s.length-3,n0+24);i++){
    let isMax=true,isMin=true;
    for(let k=-2;k<=2;k++){ if(!k) continue; if(s[i+k]>s[i]) isMax=false; if(s[i+k]<s[i]) isMin=false; if(s[i+k]===s[i]&&k<0){ isMax=false; isMin=false; } }
    if(!isMax&&!isMin) continue;
    if(!turnOk(s,i,isMax)) continue;
    const ahead=i-n0, base={t:hs[i].t,p:Math.round(s[i]*10)/10,h:Math.abs(ahead)};
    if(ahead>0&&ahead<=3) out.push(Object.assign({kind:isMax?'peak-soon':'trough-soon'},base));
    else if(ahead>3) out.push(Object.assign({kind:isMax?'peak-ahead':'trough-ahead'},base));
    else if(ahead<=0&&ahead>=-6){ const mv=isMax?s[i]-s[n0]:s[n0]-s[i]; if(ahead<0&&mv>=TURN_REV-1e-6) out.push(Object.assign({kind:isMax?'peak-past':'trough-past'},base)); }
  }
  return out;
}
/* v31z355: έναρξη ανόδου. Ρυθμός = αλλαγή σε 3 ώρες (λειασμένη). «Άνοδος» από +0,5 hPa/3ω (RISE_RATE).
   Έναρξη = η πρώτη ώρα που ο ρυθμός περνά το όριο, αφού για 3 ώρες πριν δεν ήταν πάνω από αυτό (πτώση ή σταθερή). v31z357: 3 ώρες (ήταν 4), ώστε να πιάνει και νέα άνοδο μετά από σύντομη στασιμότητα.
   Επιστρέφει: rise-soon (σε 1–3 ώρες, από την πρόγνωση) και rise-start (άρχισε τις τελευταίες 3 ώρες). */
const RISE_RATE=0.5;
function pressureRise(fc,wave){
  const hs=[]; fc.days.forEach(d=>d.hours.forEach(h=>{ if(h.p!=null) hs.push(h); }));
  hs.sort((a,b)=>a.t<b.t?-1:1);
  if(hs.length<10) return [];
  const raw=wxP(fc,hs,wave), s=raw.map((v,i)=>i>0&&i<raw.length-1?0.25*raw[i-1]+0.5*v+0.25*raw[i+1]:v);
  const now=fc.nowLocal.slice(0,13); let n0=-1; hs.forEach((h,i)=>{ if(h.t.slice(0,13)<=now) n0=i; });
  if(n0<0) return [];
  const r3=s.map((v,i)=>i>=3?v-s[i-3]:null), out=[];
  for(let i=Math.max(7,n0-3);i<=Math.min(s.length-1,n0+3);i++){
    if(r3[i]==null||r3[i]<RISE_RATE-1e-6) continue;
    let quiet=true; for(let k=i-3;k<i;k++){ if(r3[k]!=null&&r3[k]>=RISE_RATE-1e-6){ quiet=false; break; } }
    if(!quiet) continue;
    /* η άνοδος να συνεχίζει (όχι στιγμιαίο σκαμπανέβασμα): +0,3 hPa συνολικά μέσα στις επόμενες 3 ώρες από την έναρξη */
    const j=Math.min(s.length-1,i+3); if(s[j]-s[Math.max(0,i-3)]<0.3) continue;
    const ahead=i-n0, base={t:hs[i].t,p:Math.round(s[i]*10)/10,h:Math.abs(ahead),rate:Math.round(r3[i]*10)/10};
    if(ahead>=1) out.push(Object.assign({kind:'rise-soon'},base)); else out.push(Object.assign({kind:'rise-start'},base));
    break;
  }
  return out;
}
/* Εικόνα πίεσης για την οθόνη: τάση τελευταίων 3 ωρών, επόμενη καμπή (κορυφή/κοιλάδα) και τελευταία καμπή. Ίδια λείανση με το pressureTurns, αλλά σε όλη την πρόγνωση. */
function pressureOutlook(fc){
  const hs=[]; fc.days.forEach(d=>d.hours.forEach(h=>{ if(h.p!=null) hs.push(h); }));
  hs.sort((a,b)=>a.t<b.t?-1:1);
  if(hs.length<8) return null;
  const raw=hs.map(h=>h.p), s=raw.map((v,i)=>i>0&&i<raw.length-1?0.25*raw[i-1]+0.5*v+0.25*raw[i+1]:v);
  const now=fc.nowLocal.slice(0,13); let n0=-1; hs.forEach((h,i)=>{ if(h.t.slice(0,13)<=now) n0=i; });
  if(n0<0) return null;
  const ex=[];
  for(let i=2;i<=s.length-3;i++){
    let isMax=true,isMin=true;
    for(let k=-2;k<=2;k++){ if(!k) continue; if(s[i+k]>s[i]) isMax=false; if(s[i+k]<s[i]) isMin=false; if(s[i+k]===s[i]&&k<0){ isMax=false; isMin=false; } }
    if(!isMax&&!isMin) continue;
    if(!turnOk(s,i,isMax)) continue;
    ex.push({kind:isMax?'peak':'trough',t:hs[i].t,p:Math.round(s[i]*10)/10,i});
  }
  const next=ex.filter(e=>e.i>n0)[0]||null, last=ex.filter(e=>e.i<=n0).pop()||null;
  const d3=n0>=3?raw[n0]-raw[n0-3]:null;
  return {now:Math.round(raw[n0]*10)/10,d3:d3==null?null:Math.round(d3*10)/10,trend:d3==null?null:d3<=-0.5?'fall':d3>=0.5?'rise':'steady',
    next:next&&{kind:next.kind,t:next.t,p:next.p,hours:next.i-n0},last:last&&last.i>=n0-12?{kind:last.kind,t:last.t,p:last.p,hours:n0-last.i}:null};
}
function compassOf(d,lang){ if(d==null) return ''; const c=lang==='en'?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ']; return c[Math.round((((d%360)+360)%360)/45)%8]; }
const DNG=['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'], DNE=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
let DN=(typeof self!=='undefined'&&self.LANG==='en')?DNE:DNG; /* η γλώσσα ορίζεται από το cfg.lang (και ο service worker την παίρνει από εκεί) */
function dayLabel(date){ const dt=new Date(date+'T12:00:00Z'); return DN[dt.getUTCDay()]+' '+date.slice(8)+'/'+date.slice(5,7); }
function goodDays(fc,thr){ return fc.days.filter(d=>d.safe&&d.win&&d.best>=thr).map(d=>({date:d.date,best:d.best,win:d.win,wind:d.avgWind,wave:d.avgWave,d:d})); }
/* v31z405: «γιατί» μια καλή μέρα: σελήνη, πίεση, άνεμος (Bft και διεύθυνση), κύμα, νερό, στο παράθυρο των καλύτερων ωρών */
/* m-notif-s3a (Dinos 24/12/2026 «ναι» στις 6 ερωτήσεις, Ε4.3 β): τα μηνύματα γράφουν άνεμο, κύμα και θερμοκρασία στις μονάδες του χρήστη.
   Ο άνεμος μένει πάντα σε Bft μπροστά· αν ο χρήστης έχει άλλη μονάδα, μπαίνει δίπλα σε παρένθεση: «5 Bft (19 kn)». Χωρίς μονάδες (παλιά εφαρμογή) → Bft / m / °C όπως πριν.
   Μόνο κείμενο: όρια, υπολογισμοί και Δείκτης δεν αλλάζουν. Οι τιμές γίνονται δεκτές μόνο από κλειστή λίστα. */
function unitFmt(u,en){ u=(u&&typeof u==='object')?u:{}; const W=['bft','kn','kmh','ms','mph'].indexOf(u.wind)>=0?u.wind:'bft', V=u.wave==='ft'?'ft':'m', T=u.temp==='f'?'f':'c', dc=x=>x.replace('.',en?'.':',');
  const w2=kn=>W==='kn'?Math.round(kn)+' kn':W==='kmh'?Math.round(kn*1.852)+' km/h':W==='ms'?dc((Math.round(kn*0.514444*10)/10).toFixed(1))+' m/s':W==='mph'?Math.round(kn*1.15078)+' mph':'';
  return {wind:kn=>bft(kn)+' Bft'+(W==='bft'?'':' ('+w2(kn)+')'), wave:m=>dc((Math.round((V==='ft'?m*3.28084:m)*10)/10).toFixed(1))+(V==='ft'?' ft':' m'), temp:c=>Math.round(T==='f'?c*9/5+32:c)+(T==='f'?'°F':'°C'), /* τα ΟΡΙΑ γράφονται ακριβώς (kn), όχι σε Bft: «≤ 7 Bft» θα έδειχνε όριο ως 33 kn ενώ είναι 30 */ lim:kn=>(W==='bft'||W==='kn')?kn+' kn':w2(kn), cfg:{wind:W,wave:V,temp:T}}; }
function unitsOf(cfg){ const a=cfg&&cfg.units, b=((cfg&&cfg.places)||[]).find(p=>p&&p.u&&typeof p.u==='object'); return (a&&typeof a==='object')?a:(b?b.u:null); }
function whyGood(d,win,en,F){
  F=F||unitFmt(null,en); const t=(a,b)=>en?b:a; if(!d||!d.hours) return '';
  const hs=d.hours.filter(h=>win&&h.hr>=win.s&&h.hr<=win.e); if(!hs.length) return '';
  const avg=a=>{ const v=a.filter(x=>typeof x==='number'); return v.length?v.reduce((x,y)=>x+y,0)/v.length:null; };
  const MP=en?['new moon','waxing crescent','first quarter','waxing gibbous','full moon','waning gibbous','last quarter','waning crescent']:['Νέα σελήνη','Αύξων μηνίσκος','Πρώτο τέταρτο','Αύξουσα σελήνη','Πανσέληνος','Φθίνουσα σελήνη','Τελευταίο τέταρτο','Φθίνων μηνίσκος'];
  const D8=en?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
  const cnt={}; hs.forEach(h=>{ if(h.ptrend) cnt[h.ptrend]=(cnt[h.ptrend]||0)+1; }); const pt=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  const PT={rise:t('πίεση σε άνοδο','pressure rising'),stable:t('σταθερή πίεση','steady pressure'),slow:t('πίεση πέφτει αργά','pressure falling slowly'),fast:t('πίεση πέφτει γρήγορα','pressure falling fast')};
  const w=avg(hs.map(h=>h.wind)), dirs=hs.map(h=>h.dir).filter(x=>typeof x==='number');
  let dir=null; if(dirs.length){ let sx=0,sy=0; dirs.forEach(a=>{ sx+=Math.sin(a*Math.PI/180); sy+=Math.cos(a*Math.PI/180); }); dir=(Math.atan2(sx,sy)*180/Math.PI+360)%360; }
  const wv=avg(hs.map(h=>h.wave)), sst=avg(hs.map(h=>h.sst));
  const out=[MP[g.AlkyonMoonIdx(d.f)]];
  if(pt&&PT[pt]) out.push(PT[pt]);
  if(w!=null) out.push((w<1?t('άπνοια','calm'):(dir!=null&&w>=3?D8[Math.round(dir/45)%8]+' ':'')+F.wind(w)));
  if(wv!=null) out.push(t('κύμα ','waves ')+F.wave(wv));
  if(sst!=null) out.push(t('νερό ','water ')+F.temp(sst));
  return out.join(', ');
}
/* cfg: {places,threshold,notified,pressure,turn,wind,lang,area}. Επιστρέφει {items,notified,title,body,msgs,...}.
   msgs = ξεχωριστή ειδοποίηση ανά γεγονός: {kind:'turn'|'pressure'|'wind'|'good', key, title, body (σύντομο), full (όλο το κείμενο), place:{name,lat,lon}, t}.
   Πίεση (καμπές και απότομες αλλαγές): μόνο για την περιοχή ψαρέματος — cfg.area (π.χ. θέση ενεργής εξόδου), αλλιώς «Η θέση μου»,
   αλλιώς η πρώτη τοποθεσία με ειδοποιήσεις. Καμπές: «πριν» (σε ≤3 ώρες) και «μόλις άρχισε» (έως 4 ώρες μετά), για κάθε καμπή. */
/* alert-s2: το κύμα της περιοχής από τον Worker του Alkyon (/wx/s2?cell=<0,5°>, από τα δεδομένα καιρού 60 ημερών), μία φορά ανά κουτάκι ανά
   εκτέλεση· αν δεν απαντά → ο μέσος τύπος (1,16·cos³φ hPa, κορυφές 10:00/22:00 τοπικής ηλιακής ώρας). Μόνο όταν cfg.s2wave. */
const S2URL='https://alkyonfishing.com/wx/s2?cell=', S2MEM={};
async function s2wave(lat,lon,fetchFn){
  const cell=Math.floor(lat*2)/2+'|'+Math.floor(lon*2)/2, lst=ms=>((ms/3600000+lon/15)%24+24)%24, W12=2*Math.PI/12, W24=2*Math.PI/24;
  let w=S2MEM[cell];
  if(w===undefined){ w=null; try{ const r=await (fetchFn||fetch)(S2URL+encodeURIComponent(cell)); if(r&&r.ok){ const j=await r.json(); if(j&&j.w&&j.w.amp>0) w=j.w; } }catch(e){} S2MEM[cell]=w; }
  const A2=w?+w.amp:1.16*Math.pow(Math.cos(lat*Math.PI/180),3), P2=w?+w.pk:10, s1=w&&w.s1&&w.s1.amp>0?w.s1:null;
  return ms=>{ const L=lst(ms); return A2*Math.cos(W12*(L-P2))+(s1?s1.amp*Math.cos(W24*(L-s1.pk)):0); };
}
/* m-notif-d1 (Dinos 21/12/2026 14:43 «Ναι σε όλα», Δ1): «Καλή θάλασσα» ανεξάρτητη από τον Δείκτη.
   gd = {m:'fish'|'sea'|'both', hs,he (ώρες που μπορώ: hs ≤ ώρα < he· χωρίς αυτές = ώρες με φως), n (ελάχιστη διάρκεια, ώρες), wd:[0..6] (μέρες εβδομάδας που μπορώ), x:[ημερομηνίες που δεν μπορώ]}.
   Έρχεται στο cfg.gd (εφαρμογή / service worker) ή μέσα στις τοποθεσίες (server, όπως τα morning / s2d). Χωρίς gd ή με m='fish' όλα μένουν όπως ήταν.
   Ο Δείκτης, το getForecast, το goodDays και το findIdeal ΔΕΝ αλλάζουν· εδώ διαβάζονται μόνο οι ώρες που το getForecast έβγαλε ήδη «μέσα στα όρια» (h.safe). */
function goodCfg(cfg){ const raw=(cfg&&cfg.gd&&typeof cfg.gd==='object')?cfg.gd:(((cfg&&cfg.places)||[]).find(p=>p&&p.gd&&typeof p.gd==='object')||{}).gd||null;
  const m=raw&&(raw.m==='sea'||raw.m==='both')?raw.m:'fish', iv=(v,a,b)=>{ v=Math.round(+v); return isFinite(v)&&v>=a&&v<=b?v:null; };
  let hs=raw?iv(raw.hs,0,23):null, he=raw?iv(raw.he,1,24):null; if(hs==null||he==null||he<=hs){ hs=null; he=null; }
  const n=(raw&&iv(raw.n,1,12))||3, wd=raw&&Array.isArray(raw.wd)?raw.wd.map(x=>iv(x,0,6)).filter(x=>x!=null):null, x=raw&&Array.isArray(raw.x)?raw.x.filter(v=>/^\d{4}-\d\d-\d\d$/.test(String(v))):[];
  const G={m,hs,he,n,wd:wd&&wd.length&&wd.length<7?wd:null,x}; /* m-notif-d2b (Ε): «Όχι ειδοποίηση με θολό νερό»· χωρίς ρητή επιλογή το αποφασίζει το προφίλ */ if(raw&&typeof raw.tb==='boolean') G.tb=raw.tb; /* m-notif-ux1: «Αυστηρότερα όρια τη νύχτα» και στις ειδοποιήσεις */ if(raw&&(raw.ns===1||raw.ns===true)) G.ns=1; return G; }
function goodFree(gd,date){ if(!gd) return true; if(gd.x.indexOf(date)>=0) return false; return !gd.wd||gd.wd.indexOf(new Date(date+'T12:00:00Z').getUTCDay())>=0; }
/* το μεγαλύτερο συνεχόμενο διάστημα ωρών μέσα στα όρια (σε ισοπαλία το πρώτο)· null αν είναι μικρότερο από gd.n ή η μέρα δεν είναι ελεύθερη */
/* έλεγχος ChatGPT 21/12 (P1): ώρα χωρίς στοιχεία ανέμου, ριπών, κύματος ή κωδικού καιρού (καταιγίδα) ΔΕΝ μετρά ως καλή (το h.safe τη δέχεται)· lake = φράγμα/λίμνη/ποτάμι, όπου κύμα δεν υπάρχει */
/* m-notif-d2b (Dinos 22/12/2026 05:03 «Ναι», Δ / περίοδος): το 4ο όρισμα (lake) δέχεται και αντικείμενο {lake, prof, pl, tb}.
   - pl.on / pl.off + pl.sh: όριο ανέμου ανάλογα με το αν ο άνεμος έρχεται ΑΠΟ τη στεριά (off) ή ΠΡΟΣ τη στεριά (on). Το pl.sh είναι 16 bit, ένα ανά τομέα 22,5°
     (bit i = άνεμος ΑΠΟ i×22,5° έρχεται από στεριά)· το υπολογίζει η εφαρμογή από τον χάρτη ακτής και το στέλνει μαζί με τα όρια της τοποθεσίας, ο server δεν έχει χάρτη.
     Ώρα χωρίς κατεύθυνση ανέμου κρίνεται με το αυστηρότερο από τα δύο.
   - Ακτή / Ψαροντούφεκο: ώρα με κύμα ≥ 0,5 m και περίοδο ≥ 7 s δεν μετρά (ίδιος κανόνας με το «Μεγάλα κύματα στα βράχια» της Πρόγνωσης). */
const SEA_SWELL={wave:0.5,per:7}, SEA_TURB={wave:1.0,h:48};
function seaX(lake){ return (lake&&typeof lake==='object')?lake:{lake:!!lake}; }
function seaShore(X){ return X.prof==='shore'||X.prof==='spear'; }
/* m-notif-ux1 (Dinos 22/12/2026 16:54 «Ναι»): τα «Αυστηρότερα όρια τη νύχτα» της κάρτας ορίων ισχύουν και στην «Καλή θάλασσα».
   Ίδιος κανόνας με την εφαρμογή (v4/extras.js B.nightLims): άνεμος −1 Bft, ριπές −5 kn, κύμα −25%· νύχτα = το μέσο της ώρας πριν από την ανατολή ή μετά τη δύση (όπως η Πρόγνωση). */
const NIGHT_BFT=[1,4,7,11,17,22,28,34,41,48,56,64];
function nightDown(kn){ const b=NIGHT_BFT.filter(x=>x<=Math.round(kn)).length; return b<=1?kn:NIGHT_BFT[b-1]-0.5; }
function nightLims(L){ return {wind:nightDown(L.wind),gust:Math.max(0,L.gust-5),wave:Math.round(L.wave*0.75*100)/100}; }
function nightHour(d,h){ return typeof d.rise==='number'&&typeof d.set==='number'&&isFinite(d.rise)&&isFinite(d.set)&&(h.hr*60+30<d.rise||h.hr*60+30>d.set); }
function seaOkFn(d,gd,nowLocal,lake){ const X=seaX(lake), today=nowLocal.slice(0,10), nowH=nowLocal.slice(0,13)+':00', sm={rise:d.rise,set:d.set}, num=v=>typeof v==='number'&&isFinite(v);
  const P=X.pl, DIRL=P&&num(P.sh)&&(num(P.on)||num(P.off)), SH=seaShore(X);
  const NL=(X.nl&&num(X.nl.wind)&&num(X.nl.gust)&&num(X.nl.wave))?X.nl:null, ngt=h=>!!NL&&nightHour(d,h), night=h=>!ngt(h)||(h.wind<=NL.wind&&h.gust<=NL.gust&&(!num(h.wave)||h.wave<=NL.wave));
  const coast=h=>{ if(!DIRL) return true; let lim; if(num(h.dir)){ const sec=Math.round((((h.dir%360)+360)%360)/22.5)%16; if(!((P.sh>>sec)&1)&&num(P.su)&&((P.su>>sec)&1)){ const a2=[P.on,P.off].filter(num); lim=a2.length?Math.min.apply(null,a2):null; } else lim=((P.sh>>sec)&1)?P.off:P.on; } else { const a=[P.on,P.off].filter(num); lim=a.length?Math.min.apply(null,a):null; } if(num(lim)&&ngt(h)) lim=nightDown(lim); return !num(lim)||h.wind<=lim; };
  /* έλεγχος ChatGPT 22/12 (P1): κύμα από 0,5 m χωρίς στοιχείο περιόδου δεν μετρά ως καλό σε Ακτή / Ψαροντούφεκο (ίδια αρχή με τα ελλιπή στοιχεία του Δ1) */
  const swell=h=>!(SH&&num(h.wave)&&h.wave>=SEA_SWELL.wave&&(!num(h.period)||h.period>=SEA_SWELL.per));
  return h=>!!(h.safe&&num(h.wind)&&num(h.gust)&&num(h.code)&&(X.lake||num(h.wave))&&coast(h)&&night(h)&&swell(h)&&(gd.hs!=null?(h.hr>=gd.hs&&h.hr<gd.he):AS.daylight(sm,h.hr))&&(d.date!==today||h.t>=nowH)); }
/* η περίοδος της ώρας με το μεγαλύτερο κύμα του διαστήματος (μόνο για το κείμενο του μηνύματος· κάτω από 0,3 m δεν λέει τίποτα) */
function seaPer(hs){ let b=null; for(const h of hs) if(typeof h.wave==='number'&&(!b||h.wave>b.wave)) b=h; /* έλεγχος ChatGPT 22/12 (P2): μόνο η περίοδος της ίδιας ώρας με το μεγαλύτερο κύμα */ return b&&b.wave>=0.3&&typeof b.period==='number'&&isFinite(b.period)?Math.round(b.period):null; }
/* m-notif-d2b (Ε): θολό νερό. Το μεγαλύτερο κύμα των 48 ωρών πριν από την αρχή του διαστήματος (fc.past = οι 2 προηγούμενες μέρες, ήδη στην πρόγνωση)· από 1 m και πάνω → {wave}. Μόνο Ακτή / Ψαροντούφεκο. */
function seaTurb(fc,date,hr,lake){ const X=seaX(lake); if(!seaShore(X)||!fc) return null; const t1=Date.parse(date+'T'+String(hr).padStart(2,'0')+':00:00Z'), t0=t1-SEA_TURB.h*3600e3; let mx=null;
  for(const d of (fc.past||[]).concat(fc.days||[])) for(const h of (d.hours||[])){ const t=Date.parse(d.date+'T'+String(h.hr).padStart(2,'0')+':00:00Z'); if(t>=t0&&t<t1&&typeof h.wave==='number'&&isFinite(h.wave)&&(mx==null||h.wave>mx)) mx=h.wave; }
  return mx!=null&&mx>=SEA_TURB.wave?{wave:mx}:null; }
function seaWindow(d,gd,nowLocal,lake){ if(!d||!d.hours||!goodFree(gd,d.date)) return null;
  const ok=seaOkFn(d,gd,nowLocal,lake);
  let best=null, cur=null; for(const h of d.hours){ if(ok(h)){ if(cur&&h.hr===cur.e+1) cur.e=h.hr; else cur={s:h.hr,e:h.hr}; if(!best||(cur.e-cur.s)>(best.e-best.s)) best={s:cur.s,e:cur.e}; } else cur=null; }
  if(!best||best.e-best.s+1<gd.n) return null;
  const hs=d.hours.filter(h=>h.hr>=best.s&&h.hr<=best.e), mx=k=>{ const v=hs.map(h=>h[k]).filter(x=>typeof x==='number'); return v.length?Math.max.apply(null,v):null; };
  const W={s:best.s,e:best.e,wind:mx('wind'),wave:mx('wave'),gust:mx('gust')}, per=seaPer(hs); if(per!=null) W.per=per; return W; }
/* m-notif-d2a (Dinos 22/12/2026 05:03 «Ναι», Β): η ΣΗΜΕΡΙΝΗ μέρα που ανακοινώθηκε. Από το ανακοινωμένο διάστημα (old {s,e}) μετρά ό,τι απομένει από τώρα ως το τέλος του.
   «Ισχύει» όταν από την αρχή του υπολοίπου βγαίνουν συνεχόμενες ώρες μέσα στα όρια τουλάχιστον όσες ζήτησες (ή όσες απομένουν, αν είναι λιγότερες). null = το διάστημα πέρασε.
   Έτσι η μέρα δεν βγαίνει «άλλαξε» μόνο και μόνο επειδή περνά η ώρα (το seaWindow για τη σημερινή μετρά μόνο τις ώρες που απομένουν). */
function seaToday(d,gd,nowLocal,lake,old){ if(!d||!d.hours||!old) return null; const s=Math.max(old.s,+nowLocal.slice(11,13)), e=old.e; if(!(s<=e)) return null;
  const ok=seaOkFn(d,gd,nowLocal,lake), by={}; d.hours.forEach(h=>{ by[h.hr]=h; });
  let run=0; for(let hr=s;hr<=e;hr++){ if(by[hr]&&ok(by[hr])) run++; else break; }
  if(run<Math.min(gd.n,e-s+1)) return {ok:false};
  const hs=[]; for(let hr=s;hr<s+run;hr++) hs.push(by[hr]); const mx=k=>{ const v=hs.map(h=>h[k]).filter(x=>typeof x==='number'); return v.length?Math.max.apply(null,v):null; };
  const W={s,e:s+run-1,wind:mx('wind'),wave:mx('wave'),gust:mx('gust')}, per=seaPer(hs); if(per!=null) W.per=per; return {ok:true,cut:e-(s+run-1),win:W}; }
/* m-notif-d2a (Γ): οι μέρες μιας πρόγνωσης με «Καλή θάλασσα», με τον ίδιο κανόνα των ειδοποιήσεων (για την προεπισκόπηση στην κάρτα) */
function seaDays(fc,gd,lake){ const out=[], X=seaX(lake); if(fc&&fc.days) for(const d of fc.days){ const w=seaWindow(d,gd,fc.nowLocal,lake); if(!w) continue; const tb=seaTurb(fc,d.date,w.s,lake); if(tb&&X.tb) continue; /* m-notif-d2b (Ε): «Όχι ειδοποίηση με θολό νερό» */ const o={date:d.date,win:w}; if(tb) o.turb=tb; out.push(o); } return out; }
function kmBetween(a,b){ const R=Math.PI/180, x=(b.lon-a.lon)*R*Math.cos((a.lat+b.lat)/2*R), y=(b.lat-a.lat)*R; return Math.sqrt(x*x+y*y)*6371; }
const SEA_NEAR_KM=15; /* m-notif-d2a (Η): ίδια μέρα σε τοποθεσία τόσο κοντά που ανακοινώθηκε ήδη = δεν ξαναστέλνεται */
/* m-notif-d2a (Α): τα όρια ΑΝΑ ΤΟΠΟΘΕΣΙΑ έρχονται στο p.pl. Το p.lim προς τον server είναι από το v31z543 τα ΓΕΝΙΚΑ όρια του χρήστη (καιρός κατά την έξοδο)
   και στο Δ1 πατούσε τα όρια της τοποθεσίας· εδώ δεν διαβάζεται πια. */
function placeLim(p){ const L=p&&p.pl, o={}; if(L&&typeof L==='object'){ for(const k of ['wind','wave','gust']) if(typeof L[k]==='number'&&isFinite(L[k])&&L[k]>0) o[k]=L[k];
  /* m-notif-d2b (Δ): όρια ανέμου ως προς την ακτή· ισχύουν μόνο μαζί με τον χάρτη τομέων sh */ if(Number.isInteger(L.sh)&&L.sh>=0&&L.sh<=65535){ let any=false; for(const k of ['on','off']) if(typeof L[k]==='number'&&isFinite(L[k])&&L[k]>0){ o[k]=L[k]; any=true; } if(any){ o.sh=L.sh; /* m-notif-d2c (έλεγχος ChatGPT 22/12, P1): su = οριακοί τομείς (ούτε καθαρά από στεριά ούτε καθαρά προς στεριά)· εκεί ισχύει το αυστηρότερο από τα δύο όρια */ if(Number.isInteger(L.su)&&L.su>0&&L.su<=65535) o.su=L.su; } } }
  return Object.keys(o).length?o:null; }
const SEA_CAP=2, SEA_CAPK='_seacap:z'; /* το πολύ 2 μηνύματα «Καλή θάλασσα» ανά 7 μέρες· το κλειδί τελειώνει σε «z» ώστε να μη σβήνεται από τον καθαρισμό ανά ημερομηνία */
async function checkPlaces(cfg,fetchFn){
  LIMO=(cfg&&cfg.limits&&typeof cfg.limits==='object')?cfg.limits:null;
  const thr=AS.alertThr?AS.alertThr(cfg.threshold):(cfg.threshold||75), /* m-good 1.14.287 */ notified=Object.assign({},cfg.notified||{}), goods=[], press=[], winds=[], turns=[], changes=[], eves=[], seas=[], seaX=[], seaEve=[], seaAm=[]; let nextSea=null, wkSea=null; const GD=goodCfg(cfg), FISH=GD.m!=='sea', SEA=GD.m!=='fish', LAKE=cfg.prof==='lake', seaMv=[]; /* m-notif-d2a (Β): πρωινό μόνο με ρύθμιση «Πρωί» / «Και τα 2» (cfg.morning από την εφαρμογή, places[].morning στον server) */ const MV=(cfg&&cfg.morning)||(((cfg&&cfg.places)||[]).find(p=>p&&p.morning)||{}).morning||'eve', AM=MV==='morn'||MV==='both'||MV==='on'; let nextGood=null, todayGood=null, tmrGood=null, wkGood=null; const errs=[]; let okN=0;
  const today=new Date(Date.now()-86400000).toISOString().slice(0,10);
  for(const k of Object.keys(notified)){ if(k.split(':').pop()<today) delete notified[k]; }
  const en=cfg.lang==='en'||(typeof self!=='undefined'&&self.LANG==='en'), t=(el,e)=>en?e:el;
  /* m-notif-closed: «έξω από τα όρια» μόνο από άνεμο, ριπές, κύμα (το h.safe δεν ξέρει για «κλειστό»): καμία ώρα μέρας που απομένει δεν είναι μέσα */
  const limOut=(d,fc)=>{ const nD=fc.nowLocal.slice(0,10), nT=fc.nowLocal.slice(0,13)+':00'; const rem=(d.hours||[]).filter(h=>AS.daylight({rise:d.rise,set:d.set},h.hr)&&(d.date!==nD||h.t>=nT)); /* έλεγχος agent (P1): όταν δεν απομένει καμία ώρα μέρας (σήμερα μετά τη δύση) η μέρα απλώς τελείωσε, δεν είναι «πάνω από τα όρια» */ return rem.length>0&&!rem.some(h=>h.safe); };
  /* m-notif-closed (Ε4.11): μέρα με ώρα καταιγίδας (κωδικός ≥ 95) που απέχει ≥ 96 ώρες από τώρα δεν ανακοινώνεται ακόμη· δεν σημειώνεται, ξανακρίνεται όταν πλησιάσει.
     Ίδιο όριο με τη σελίδα Πρόγνωση (v4/forecast-view.js STQ.day). Όχι στη legacy διαδρομή του golden. */
  const STQ_DAY=96, stormFar=(d,fc)=>{ if(cfg.legacy||!d||!d.hours) return false; const n0=Date.parse(fc.nowLocal.slice(0,16)+':00Z'); return d.hours.some(h=>h.code!=null&&h.code>=95&&(Date.parse(h.t+':00Z')-n0)/3600000>=STQ_DAY); };
  /* m-notif-miss (Dinos 27/12/2026 09:26 «Ναι», Ε4.15–Ε4.19): το h.safe μετρά «μέσα στα όρια» και την ώρα που ΔΕΝ έχει κύμα, ριπές ή κωδικό καιρού (null = εντάξει).
     Εδώ, μόνο για τις ειδοποιήσεις: μέρα «άγνωστη» = κάποια ώρα από την αρχή του καλού διαστήματος ως 2 ώρες μετά το τέλος του δεν έχει αριθμό σε άνεμο, ριπές, κωδικό καιρού
     ή κύμα (όχι σε γλυκό νερό), ή λείπει ολόκληρη. Άγνωστη μέρα δεν ανακοινώνεται ως καλή από κανένα μήνυμα· αν είχε ήδη ανακοινωθεί, φεύγει ένα ⚠️.
     Σειρά κρίσης: γνωστή υπέρβαση («πάνω από τα όριά σου») → άγνωστο → μέσα στα όρια. Ο Δείκτης, το getForecast και το safeWith ΔΕΝ αλλάζουν. Όχι στη legacy διαδρομή του golden. */
  const numOk=v=>typeof v==='number'&&isFinite(v), unk=[], unks=[];
  const unkOf=(d,win,fw)=>{ if(cfg.legacy||!d||!d.hours||!win) return null; const m={}, e=Math.min(23,win.e+2); let over=false;
    for(let hr=win.s;hr<=e;hr++){ const h=d.hours.find(x=>x.hr===hr), tail=hr>win.e; if(!h){ if(!tail) m.hrs=1; else m.Thrs=1; continue; }
      /* έλεγχος agent (P2): γνωστή υπέρβαση στις 2 ώρες μετά το διάστημα έχει προτεραιότητα· τότε η μέρα δεν είναι «άγνωστη», φεύγει το κανονικό ⚠️ «από τις 11:00 … πάνω από το όριό σου» */
      if(tail&&h.safe===false){ over=true; continue; } const P=tail?'T':''; if(!numOk(h.wind)) m[P+'wind']=1; if(!numOk(h.gust)) m[P+'gust']=1; if(!fw&&!numOk(h.wave)) m[P+'wave']=1; if(!numOk(h.code)) m[P+'code']=1; }
    const k=Object.keys(m).filter(x=>x.charAt(0)!=='T'), kt=over?[]:Object.keys(m).filter(x=>x.charAt(0)==='T').map(x=>x.slice(1)).filter(x=>k.indexOf(x)<0), all=k.concat(kt); return all.length?all:null; };
  /* πριν από το ⚠️ η πρόγνωση ζητιέται ΞΑΝΑ μέσα στον ίδιο έλεγχο: ένα timeout του παρόχου δεν στέλνει ψεύτικη προειδοποίηση. (Έλεγχος agent, P1: ο server ξανακοιτά κάθε χρήστη ανά ~3 ώρες,
     safety-job.mjs:861, άρα «δύο συνεχόμενοι έλεγχοι» δεν θα έφταναν ποτέ μέσα στο ίδιο βράδυ.) Γυρίζει {u} αν μένει άγνωστη, {d} με τη φρέσκια μέρα αν τα στοιχεία ήρθαν, null αν ούτε η δεύτερη λήψη βγήκε. */
  const again=async(lat,lon,o,date,fw,win,nm)=>{ let d2=null; try{ const f2=await getForecast(lat,lon,fetchFn,o); d2=(f2.days||[]).find(x=>x.date===date)||null; }catch(e){ d2=null; } if(!d2){ unk.push({place:nm,date,miss:['again']}); /* έλεγχος ChatGPT: ούτε η δεύτερη λήψη βγήκε· η ανακοινωμένη μέρα μένει χωρίς διόρθωση, να φαίνεται στο log */ return null; } const u=unkOf(d2,win||d2.win,fw); return u?{u}:{d:d2}; };
  const UF=unitFmt(unitsOf(cfg),en); const lateEve=[]; const dgNew=[], dgOld=[]; /* m-notif-s3b: υλικό για το βραδινό «Αύριο» */ const nightD={}, snapN=cfg.onlyNight?Object.assign({},cfg.notified||{}):null;
  DN=en?DNE:DNG;
  const watched=(cfg.places||[]).filter(p=>p.watch!==false&&p.lat!=null);
  let area=cfg.area&&cfg.area.lat!=null?cfg.area:(watched.find(p=>p.gps||p.id==='gps')||watched[0]||null);
  if(area&&!area.name) area=Object.assign({},area,{name:t('Περιοχή ψαρέματος','Fishing area')});
  const areaKey=area?('A'+(+area.lat).toFixed(1)+','+(+area.lon).toFixed(1)):'';
  let areaDone=false;
  const near=(p)=>area&&Math.abs(p.lat-area.lat)<0.02&&Math.abs(p.lon-area.lon)<0.02;
  async function doPressure(fc,pl){
    if(areaDone) return; areaDone=true;
    const wv=cfg.s2wave&&cfg.turn?await s2wave(+(area||pl).lat,+(area||pl).lon,fetchFn):null;   /* alert-s2 */
    if(cfg.pressure!==false){
      const ev=pressureEvent(fc);
      if(ev){ const key=areaKey+':pr-'+ev.dir+':'+ev.t.slice(0,10); if(!notified[key]) press.push(Object.assign({type:'pressure',place:pl,key},ev)); }
    }
    if(cfg.turn){
      for(const e of pressureTurns(fc,wv)){
        if(/-ahead$/.test(e.kind)) continue; /* μόνο «σε λίγο» και «μόλις άρχισε» */
        if(e.kind.indexOf('trough')===0) continue; /* v31z355: τη θέση της κοιλάδας παίρνει η «έναρξη ανόδου» */
        const pk=e.kind.startsWith('peak')?'peak':'trough', ph=/-soon$/.test(e.kind)?'pre':'post';
        const key=areaKey+':pt-'+pk+'-'+ph+'-'+String(Math.floor(+e.t.slice(11,13)/6))+':'+e.t.slice(0,10);
        if(!notified[key]) turns.push(Object.assign({type:'turn',place:pl,key},e));
      }
      for(const e of pressureRise(fc,wv)){
        /* ένα «σε λίγο» και ένα «ξεκίνησε» ανά κύκλο ανόδου· κλειδί με την ώρα έναρξης σε 4ωρα, ώστε μικρές μετακινήσεις του μοντέλου να μη δίνουν διπλά */
        const key=areaKey+':rs-'+(e.kind==='rise-soon'?'pre':'post')+'-'+String(Math.floor(+e.t.slice(11,13)/4))+':'+e.t.slice(0,10);
        if(!notified[key]) turns.push(Object.assign({type:'turn',place:pl,key},e));
      }
    }
  }
  for(const p of (cfg.onlyPlans?[]:cfg.places||[])){
    if(p.watch===false||p.lat==null) continue;
    try{
      /* m-notif-d1: όρια ανά τοποθεσία (p.lim), πάνω από τα γενικά του χρήστη· χωρίς p.lim το getForecast καλείται όπως πριν */
      const PL=placeLim(p), FO=PL?{days:7,sp:cfg.sp||null,prof:cfg.prof||null,legacy:!!cfg.legacy,limits:Object.assign({},lims(),PL)}:{days:7,sp:cfg.sp||null,prof:cfg.prof||null,legacy:!!cfg.legacy}, fc=await getForecast(p.lat,p.lon,fetchFn,FO);
      okN++;
      /* 1.14.28: καλή μέρα σε 2+ μέρες, μόνο αν τα μοντέλα συμφωνούν για τον άνεμο (αλλιώς περιμένουμε να ξεκαθαρίσει) */
      const FW=LAKE||!!p.fw; /* m-notif-miss: γλυκό νερό ανά σημείο (κουμπί «Είναι λίμνη ή φράγμα») */ let gd=FISH?goodDays(fc,thr).filter(g=>goodFree(GD,g.date)&&!stormFar(g.d,fc)):[]; gd=gd.filter(g=>{ const u=unkOf(g.d,g.win,FW); if(u) unk.push({place:p.name,date:g.date,miss:u}); return !u; }); const far=fc.nowLocal?new Date(Date.parse(fc.nowLocal.slice(0,10)+'T12:00:00Z')+2*864e5).toISOString().slice(0,10):null;
      /* m-notif-d2b: ό,τι κρίνει μια ώρα «Καλής θάλασσας» πέρα από τα όρια: τοποθεσία (άνεμος ως προς ακτή), προφίλ (περίοδος, θολό νερό)· «Όχι ειδοποίηση με θολό νερό»: ανοιχτό από προεπιλογή μόνο στο Ψαροντούφεκο */
      const X={lake:FW,prof:cfg.prof||null,pl:PL,nl:GD.ns?nightLims(Object.assign({},lims(),PL||{})):null,tb:GD.tb!=null?GD.tb:cfg.prof==='spear'}, TB=(dt,w)=>seaTurb(fc,dt,w.s,X);
      let sd=[]; if(SEA) for(const d of fc.days){ if(stormFar(d,fc)) continue; /* m-notif-closed */ const w=seaWindow(d,GD,fc.nowLocal,X); if(!w) continue; const tb=TB(d.date,w); if(tb&&X.tb) continue; sd.push({date:d.date,win:w,d,turb:tb}); }
      if(far&&(gd.some(g=>g.date>=far)||sd.some(g=>g.date>=far))){ try{ const E=await ensSpread(p.lat,p.lon,fetchFn,7); gd=gd.filter(g=>!(g.date>=far&&E[g.date]&&E[g.date].bad)); sd=sd.filter(g=>!(g.date>=far&&E[g.date]&&E[g.date].bad)); }catch(e){ /* έλεγχος ChatGPT 22/12 (P2): χωρίς στοιχεία συμφωνίας μοντέλων οι μακρινές μέρες «Καλής θάλασσας» δεν ανακοινώνονται τώρα (ξαναελέγχονται στον επόμενο έλεγχο)· το «Καλό ψάρεμα» μένει όπως ήταν */ sd=sd.filter(g=>g.date<far); } }
      for(const g of gd){ if(g.date===fc.nowLocal.slice(0,10)&&g.win&&g.win.e>=+fc.nowLocal.slice(11,13)&&(!todayGood||g.best>todayGood.best)) todayGood={place:p.name,date:g.date,best:g.best,win:g.win}; /* 1.14.13: καλύτερη ευκαιρία του Σαββατοκύριακου (Πέμπτη βράδυ) */ { const wdy=new Date(g.date+'T12:00:00Z').getUTCDay(); if((wdy===6||wdy===0)&&g.date>fc.nowLocal.slice(0,10)&&g.win&&(!wkGood||g.best>wkGood.best)) wkGood={place:p.name,date:g.date,best:g.best,win:g.win}; } /* 1.1.0: πρωινό μήνυμα */ { const tm=new Date(Date.parse(fc.nowLocal.slice(0,10)+'T12:00:00Z')+864e5).toISOString().slice(0,10); if(g.date===tm&&g.win&&(!tmrGood||g.best>tmrGood.best)) tmrGood={place:p.name,pid:p.id,date:g.date,best:g.best,win:g.win}; } /* 1.1.2: βραδινό μήνυμα για αύριο */ if(g.date>fc.nowLocal.slice(0,10)&&(!nextGood||g.date<nextGood.date||(g.date===nextGood.date&&g.best>nextGood.best))) nextGood={place:p.name,date:g.date,best:g.best,win:g.win}; const key=p.id+':'+g.date; if(notified[key]) continue; let why=''; try{ why=whyGood(g.d,g.win,en,UF); }catch(e){} goods.push({type:'good',/* m-notif-s3a: μέρα για αύριο που ανακοινώνεται μετά τις 19:00 δεν ξαναβγαίνει ως «Αύριο καλή μέρα» στις 22:00 */ place:p,key:((+fc.nowLocal.slice(11,13)>=19&&g.date===new Date(Date.parse(fc.nowLocal.slice(0,10)+'T12:00:00Z')+864e5).toISOString().slice(0,10))&&(lateEve.push(p.id+':eve:'+g.date),dgNew.push({place:p,key,date:g.date,best:g.best,win:g.win,d:fc.days.find(x=>x.date===g.date)||null,lim:Object.assign({},lims(),PL||{})})),key),date:g.date,best:g.best,win:g.win,wind:g.wind,why}); }
      /* v31z538: για μέρες που σου προτάθηκαν ήδη: (α) «άλλαξε η πρόγνωση» αν πέσει κάτω από τα όρια ασφαλείας ή αρκετά κάτω από τον στόχο,
         (β) υπενθύμιση το προηγούμενο βράδυ (19:00–23:59 τοπική ώρα) με τα τελευταία στοιχεία. Μία φορά η καθεμία ανά μέρα. */
      const nowD=fc.nowLocal.slice(0,10), nowH=+fc.nowLocal.slice(11,13), tmr=new Date(Date.parse(nowD+'T12:00:00Z')+864e5).toISOString().slice(0,10); nightD[p.id]=[nowD,tmr];
      for(const d of fc.days){
        /* m-notif-miss: μέρα που ανακοινώθηκε ως καλή και τώρα είναι άγνωστη. ΣΗΜΕΡΑ: από 2 ώρες πριν από την αρχή του διαστήματος ως το τέλος του (δύο έλεγχοι, ή ένας από 1 ώρα πριν). */
        /* έλεγχος agent (P1): με το διάστημα που ΑΝΑΚΟΙΝΩΘΗΚΕ (κλειδί «:w:»), όχι με το d.win της σημερινής, που μετρά μόνο τις ώρες που απομένουν· πάντα δύο έλεγχοι· μετά το τέλος του τίποτα */
        if(FISH&&!cfg.legacy&&notified[p.id+':'+d.date]&&d.date===nowD&&!notified[p.id+':x:'+d.date]){ const uk=p.id+':du:'+d.date, wm=/^(\d+)-(\d+)$/.exec(String(notified[p.id+':w:'+d.date]||'')), aw=wm?{s:+wm[1],e:+wm[2]}:null;
          if(aw&&!notified[uk]&&nowH>=aw.s-2&&nowH<=aw.e&&unkOf(d,aw,FW)){ const r=await again(p.lat,p.lon,FO,d.date,FW,aw,p.name); if(r&&r.u){ unks.push({type:'goodunk',place:p,key:uk,date:d.date,today:true,miss:r.u}); unk.push({place:p.name,date:d.date,miss:r.u,told:1}); } } }
        if(!FISH||!notified[p.id+':'+d.date]||d.date<nowD||(d.date===nowD&&!cfg.onlyNight)) continue; /* η σημερινή όχι: ο δείκτης της μετρά μόνο τις ώρες που απομένουν. m-notif-s3b: εκτός από τη νυχτερινή ειδοποίηση (μετά τα μεσάνυχτα η «αυριανή» είναι πια η σημερινή), και τότε μόνο για «πάνω από τα όρια» */
        const xk=p.id+':x:'+d.date, ek=p.id+':eve:'+d.date;
        if(!notified[xk]){
          const bad=d.why==='closed'?(limOut(d,fc)?'unsafe':null) /* m-notif-closed: μέρα κλειστή για τον στόχο δεν είναι «πάνω από τα όρια»· προειδοποίηση μόνο αν πράγματι καμία ώρα μέρας δεν είναι μέσα στα όρια */:d.date===nowD?((!d.safe&&d.why==='unsafe')?'unsafe':null) /* έλεγχος agent (P1): στις 23:xx η σημερινή δεν έχει πια ώρες μέρας (why 'night')· αυτό δεν είναι «πάνω από τα όρια» */:(!d.safe?'unsafe':(d.best<thr-8?'worse':null));
          if(bad){ changes.push({type:'goodx',place:p,key:xk,date:d.date,best:d.best,why:bad,d}); continue; }
        }
        /* m-notif-miss: ΑΥΡΙΟ. Άγνωστη μέρα δεν παίρνει τη βραδινή υπενθύμιση· μετά τις 20:00 και σε δεύτερο συνεχόμενο έλεγχο φεύγει το ⚠️ (δικό του κλειδί, όχι το dg:, ώστε το κανονικό «Αύριο» να μπορεί να φύγει αν γυρίσουν τα στοιχεία) */
        if(!cfg.legacy&&!notified[xk]&&d.date===tmr&&nowH>=19&&d.safe&&d.win&&d.best>=thr-5&&unkOf(d,d.win,FW)){ const uk=p.id+':du:'+d.date; if(notified[uk]) continue; /* το ⚠️ έφυγε ήδη απόψε: όχι νέα λήψη σε κάθε έλεγχο (έλεγχος agent, P2) */
          const r=await again(p.lat,p.lon,FO,d.date,FW,null,p.name);
          if(r&&r.d){ Object.assign(d,r.d); /* τα στοιχεία ήρθαν στη δεύτερη λήψη: η μέρα κρίνεται με τα φρέσκα */
            if(!(d.safe&&d.win&&d.best>=thr-5)){ /* έλεγχος agent (P2): φρέσκα στοιχεία πάνω από τα όρια δεν περιμένουν τον επόμενο έλεγχο */ if(!d.safe&&d.why==='unsafe') changes.push({type:'goodx',place:p,key:xk,date:d.date,best:d.best,why:'unsafe',d}); continue; } }
          else { if(r&&r.u){ unks.push({type:'goodunk',place:p,key:uk,date:d.date,miss:r.u}); unk.push({place:p.name,date:d.date,miss:r.u,told:1}); } continue; } }
        if(!notified[ek]&&!notified[xk]&&d.date===tmr&&nowH>=19&&d.safe&&d.win&&d.best>=thr-5){ let why=''; try{ why=whyGood(d,d.win,en,UF); }catch(e){} eves.push({type:'goodeve',place:p,key:ek,date:d.date,best:d.best,win:d.win,why}); dgOld.push({place:p,key:ek,date:d.date,best:d.best,win:d.win,d,lim:Object.assign({},lims(),PL||{})}); }
      }
      /* m-notif-d1: «Καλή θάλασσα». Νέα μέρα → seas (αν η ίδια μέρα φεύγει ήδη ως «Καλή μέρα για ψάρεμα», δεν στέλνεται δεύτερο μήνυμα).
         Για μέρες που ανακοινώθηκαν: «άλλαξε» αν δεν μένει πια διάστημα μέσα στα όρια, και υπενθύμιση το προηγούμενο βράδυ. */
      if(SEA){ const d3=new Date(Date.parse(nowD+'T12:00:00Z')+3*864e5).toISOString().slice(0,10);
        for(const g of sd){ if(g.date>nowD&&(!nextSea||g.date<nextSea.date)) nextSea={place:p.name,date:g.date,win:{s:g.win.s,e:g.win.e}};
          { const wdy=new Date(g.date+'T12:00:00Z').getUTCDay(); if((wdy===6||wdy===0)&&g.date>nowD&&(!wkSea||(g.win.e-g.win.s)>(wkSea.win.e-wkSea.win.s))) wkSea={place:p.name,date:g.date,win:{s:g.win.s,e:g.win.e}}; }
          const key=p.id+':sea:'+g.date; if(notified[key]) continue;
          if(notified[p.id+':'+g.date]||goods.some(x=>x.key===p.id+':'+g.date)){ notified[key]=1; continue; }
          /* m-notif-d2a (Η): η ίδια μέρα ανακοινώθηκε ήδη (σε προηγούμενο έλεγχο) για τοποθεσία έως SEA_NEAR_KM km → χωρίς νέο μήνυμα και χωρίς θέση στο φρένο· το διάστημα κρατιέται, ώστε υπενθύμιση και αλλαγές να ισχύουν και εδώ */
          if(watched.some(q=>q.id!==p.id&&/^\d+-\d+$/.test(String(notified[q.id+':sea:'+g.date]||''))&&!notified[q.id+':seanr:'+g.date]&&!notified[q.id+':seax:'+g.date]&&kmBetween(p,q)<=SEA_NEAR_KM)){ notified[key]=g.win.s+'-'+g.win.e; notified[p.id+':seanr:'+g.date]=1; /* έλεγχος ChatGPT 22/12 (P2): «σιωπηλή» τοποθεσία δεν γίνεται η ίδια αφετηρία για τρίτη πιο μακριά (όχι αλυσίδα Α→Β→Γ) */ continue; }
          seas.push({type:'sea',place:p,key,date:g.date,win:g.win,turb:g.turb||null,early:g.date>=d3,today:g.date===nowD,lim:Object.assign({},lims(),PL||{})}); }
        for(const d of fc.days){ const sk=p.id+':sea:'+d.date; if(!notified[sk]||d.date<nowD||notified[p.id+':'+d.date]) continue;
          /* m-notif-d2a: μέρα που την έβγαλες εσύ από τις ελεύθερες μετά την ανακοίνωση δεν είναι «άλλαξε η πρόγνωση»· απλώς δεν παρακολουθείται */
          if(!goodFree(GD,d.date)) continue;
          const xk=p.id+':seax:'+d.date, ek=p.id+':seaeve:'+d.date;
          /* m-notif-d2a (Β): σήμερα. «Άλλαξε» πάντα (κλείνει το κενό της νύχτας: αλλαγή μετά τις 23:00 για τη σημερινή δεν ανακοινωνόταν ποτέ)· «Καλή θάλασσα σήμερα» 07:00–09:59 με ρύθμιση Πρωί */
          if(d.date===nowD){ const o=/^(\d+)-(\d+)$/.exec(String(notified[sk])); if(!o||notified[xk]) continue;
            const st=seaToday(d,GD,fc.nowLocal,X,{s:+o[1],e:+o[2]}); if(!st) continue;
            if(!st.ok){ seaX.push({type:'seax',place:p,key:xk,date:d.date,d,today:true}); continue; }
            /* έλεγχος ChatGPT 22/12 (P1): το διάστημα ισχύει αλλά τελειώνει νωρίτερα από ό,τι ανακοινώθηκε (π.χ. 07–13 → ως τις 10, μετά πάνω από τα όρια) → «Άλλαξε η ώρα», πάντα, ανεξάρτητα από το πρωινό. Το νέο διάστημα γράφεται στην κατάσταση, άρα μία φορά ανά περικοπή. */
            if(st.cut>=1){ seaMv.push({type:'seamv',place:p,key:sk,date:d.date,win:st.win,was:{s:+o[1],e:+o[2]}}); continue; }
            /* έλεγχος ChatGPT 22/12 (P1): με «Όχι ειδοποίηση» για θολό νερό δεν φεύγει ούτε θετική υπενθύμιση (πρωινή / βραδινή)· οι προειδοποιήσεις «Άλλαξε» φεύγουν κανονικά */
            const ak=p.id+':seaam:'+d.date, tbA=TB(d.date,st.win); if(AM&&nowH>=7&&nowH<=9&&!notified[ak]&&!(tbA&&X.tb)) seaAm.push({type:'seaam',place:p,key:ak,date:d.date,win:st.win,turb:tbA});
            continue; }
          const w=seaWindow(d,GD,fc.nowLocal,X);
          if(!notified[xk]&&!w){ seaX.push({type:'seax',place:p,key:xk,date:d.date,d}); continue; }
          /* έλεγχος ChatGPT 21/12 (P1): το διάστημα που ανακοινώθηκε μετακινήθηκε (π.χ. 06–10 → 14–18): μένουν λιγότερες από N κοινές ώρες → «Άλλαξε η ώρα», μία φορά ανά νέο διάστημα */
          { const old=/^(\d+)-(\d+)$/.exec(String(notified[sk])); if(w&&old&&!notified[xk]){ const ov=Math.min(+old[2],w.e)-Math.max(+old[1],w.s)+1; if(ov<GD.n) seaMv.push({type:'seamv',place:p,key:sk,date:d.date,win:w,was:{s:+old[1],e:+old[2]}}); } }
          if(w&&!notified[ek]&&!notified[xk]&&d.date===tmr&&nowH>=19){ const tbE=TB(d.date,w); if(!(tbE&&X.tb)) seaEve.push({type:'seaeve',place:p,key:ek,date:d.date,win:w,turb:tbE}); } } }
      if(near(p)) await doPressure(fc,{name:p.name,lat:p.lat,lon:p.lon});
      if(cfg.wind){
        const we=windEvent(fc,cfg.wind);
        if(we){ const cp=compassOf(we.to.dir,cfg.lang), key=p.id+':wd-'+(cp||'sp')+Math.round(we.to.wind/4)+':'+we.to.t.slice(0,10); if(!notified[key]) winds.push({type:'wind',place:p,key,we}); }
      }
    }catch(e){ errs.push((p.name||p.id)+': '+(e&&e.message||e)); }
  }
  /* v31z545: μέτωπο θερμοκρασίας νερού κοντά στα σημεία (πλέγμα 5×5 ανά ~11 km, μοντέλο Open-Meteo): διαφορά ≥0,8° ανάμεσα σε γειτονικά σημεία, έως ~25 km από το σημείο. Μία φορά τη μέρα ανά σημείο. */
  const fronts=[];
  /* m-notif-s3b (Dinos 24/12/2026 06:00): cfg.onlyNight = ώρες ησυχίας με ανοιχτή την επιλογή «ειδοποίησέ με τη νύχτα αν η αυριανή μέρα βγει πάνω από τα όριά μου».
     Περνά ΜΟΝΟ το «Άλλαξε η πρόγνωση» τύπου «πάνω από τα όρια» (όχι «έπεσε ο δείκτης») για σημερινή ή αυριανή μέρα που έχει ανακοινωθεί. Όλα τα άλλα μένουν για το πρωί:
     η κατάσταση γυρίζει όπως ήταν πριν από τον έλεγχο, ώστε τίποτα να μη σημειωθεί ως «ειπώθηκε» χωρίς να έχει σταλεί. */
  if(cfg.onlyNight){ const ok=i=>(nightD[i.place&&i.place.id]||[]).indexOf(i.date)>=0, kc=changes.filter(i=>i.why==='unsafe'&&ok(i)), kx=seaX.filter(ok), ku=unks.filter(ok) /* m-notif-miss (Ε4.19 α): η νυχτερινή επιλογή καλύπτει και την απώλεια στοιχείων */;
    [goods,press,winds,turns,changes,eves,fronts,seas,seaX,seaEve,seaAm,seaMv,lateEve,dgNew,dgOld,unks].forEach(a=>{ a.length=0; }); kc.forEach(i=>changes.push(i)); kx.forEach(i=>seaX.push(i)); ku.forEach(i=>unks.push(i));
    Object.keys(notified).forEach(k=>{ delete notified[k]; }); Object.assign(notified,snapN); }
  if(cfg.front&&!cfg.onlyPlans&&!cfg.onlyNight) for(const p of (cfg.places||[]).filter(x=>x.watch!==false&&x.lat!=null).slice(0,3)){
    try{
      const N=5, st=0.1, la=[], lo=[]; for(let j=0;j<N;j++) for(let i=0;i<N;i++){ la.push((+p.lat+(j-2)*st).toFixed(3)); lo.push((+p.lon+(i-2)*st).toFixed(3)); }
      const j=await fetchJson('https://marine-api.open-meteo.com/v1/marine?latitude='+la.join(',')+'&longitude='+lo.join(',')+'&current=sea_surface_temperature&cell_selection=sea',fetchFn);
      const arr=Array.isArray(j)?j:[j], T=arr.map(x=>x&&x.current&&typeof x.current.sea_surface_temperature==='number'?x.current.sea_surface_temperature:null);
      const R=Math.PI/180, km=(a,b,c,d)=>{ const x=(d-b)*R*Math.cos((a+c)/2*R), y=(c-a)*R; return Math.sqrt(x*x+y*y)*6371; };
      let best=null;
      for(let jj=0;jj<N;jj++) for(let ii=0;ii<N;ii++){ const k=jj*N+ii; if(T[k]==null) continue;
        for(const [dj,di] of [[0,1],[1,0]]){ const j2=jj+dj, i2=ii+di; if(j2>=N||i2>=N) continue; const k2=j2*N+i2; if(T[k2]==null) continue;
          const df=Math.abs(T[k]-T[k2]); if(df<0.8) continue; const mla=(+la[k]+ +la[k2])/2, mlo=(+lo[k]+ +lo[k2])/2, dist=km(+p.lat,+p.lon,mla,mlo); if(dist>25) continue;
          if(!best||df>best.df+0.1||(Math.abs(df-best.df)<=0.1&&dist<best.dist)) best={df,dist,mla,mlo,t1:Math.max(T[k],T[k2]),t2:Math.min(T[k],T[k2])}; } }
      const today=new Date(Date.now()+(arr[0]&&arr[0].utc_offset_seconds||0)*1000).toISOString().slice(0,10), key='front:'+p.id+':'+today;
      if(best&&!notified[key]){ const br=(Math.atan2(Math.sin((best.mlo-p.lon)*R)*Math.cos(best.mla*R),Math.cos(p.lat*R)*Math.sin(best.mla*R)-Math.sin(p.lat*R)*Math.cos(best.mla*R)*Math.cos((best.mlo-p.lon)*R))/R+360)%360;
        fronts.push({type:'front',place:p,key,f:best,br}); }
    }catch(e){ errs.push((p.name||p.id)+' front: '+(e&&e.message||e)); }
  }
  /* v31z544: πλάνο εξόδου («Θα βγω»): υπενθύμιση το προηγούμενο βράδυ, «ώρα να ξεκινήσεις» ~1 ώρα πριν από το καλύτερο παράθυρο, και ειδοποίηση αν χαλάσει. */
  const plans=[];
  for(const pl of (cfg.plans||[]).slice(0,6)){
    if(!pl||pl.lat==null||!pl.date) continue;
    try{
      const fc=await getForecast(+pl.lat,+pl.lon,fetchFn,{days:7,sp:cfg.sp||null,prof:cfg.prof||null,legacy:!!cfg.legacy}); okN++;
      const nowD=fc.nowLocal.slice(0,10), nowM=+fc.nowLocal.slice(11,13)*60+(+fc.nowLocal.slice(14,16)||0), tmr=new Date(Date.parse(nowD+'T12:00:00Z')+864e5).toISOString().slice(0,10);
      if(pl.date<nowD) continue; const d=fc.days.find(x=>x.date===pl.date); if(!d) continue;
      const xk='plan:x:'+pl.date, ek='plan:eve:'+pl.date, ak='plan:am:'+pl.date, bad=d.why==='closed'?(limOut(d,fc)?'unsafe':null) /* m-notif-closed */:!d.safe?'unsafe':(d.best<thr-8?'worse':null);
      if(bad&&!notified[xk]&&(pl.date>nowD||(d.why!=='night'))){ plans.push({type:'planx',key:xk,pl,d,bad}); continue; }
      if(bad) continue;
      /* m-notif-miss: πλάνο σε άγνωστη μέρα → ⚠️ αντί για «Αύριο βγαίνεις» / «Ώρα να ξεκινήσεις» */
      { const fwP=LAKE||!!pl.fw||(cfg.places||[]).some(q=>q&&q.fw&&q.lat!=null&&Math.abs(q.lat-pl.lat)<0.02&&Math.abs(q.lon-pl.lon)<0.02) /* έλεγχος agent (P2): το πλάνο δεν κουβαλά fw· το παίρνει από σημείο γλυκού νερού στην ίδια θέση */, uk='plan:du:'+pl.date;
        const u=cfg.legacy?null:unkOf(d,d.win,fwP), evT=pl.date===tmr&&nowM>=19*60&&d.win, amT=pl.date===nowD&&d.win&&(d.win.s*60-nowM)<=120&&d.win.e*60+59>=nowM;
        if(u&&(evT||amT)){ const r=await again(+pl.lat,+pl.lon,{days:7,sp:cfg.sp||null,prof:cfg.prof||null,legacy:!!cfg.legacy},pl.date,fwP,null,pl.name||'plan');
          if(r&&r.d&&r.d.win&&r.d.safe) Object.assign(d,r.d); else if(r&&r.d) continue; /* φρέσκα στοιχεία που δεν βγάζουν πια καλή μέρα: ξανακρίνεται στον επόμενο έλεγχο */ else { if(r&&r.u&&!notified[uk]&&!(amT&&notified[ak])){ plans.push({type:'planunk',key:uk,pl,d,miss:r.u,today:!!amT}); unk.push({place:pl.name||'plan',date:pl.date,miss:r.u,told:1}); } continue; } }
        else if(u){ unk.push({place:pl.name||'plan',date:pl.date,miss:u}); if(pl.date===nowD||pl.date===tmr) continue; } }
      if(pl.date===tmr&&nowM>=19*60&&!notified[ek]){ let why=''; try{ why=whyGood(d,d.win,en,UF); }catch(e){} plans.push({type:'planeve',key:ek,pl,d,why}); }
      if(pl.date===nowD&&d.win&&!notified[ak]){ const until=d.win.s*60-nowM; if(until>=10&&until<=80) plans.push({type:'planam',key:ak,pl,d,until}); }
    }catch(e){ errs.push((pl.name||'plan')+': '+(e&&e.message||e)); }
  }
  if(area&&!cfg.onlyPlans&&!cfg.onlyNight&&!areaDone&&(cfg.pressure!==false||cfg.turn)){
    try{ const fc=await getForecast(area.lat,area.lon,fetchFn,{days:3,sp:cfg.sp||null,prof:cfg.prof||null,legacy:!!cfg.legacy}); okN++; await doPressure(fc,{name:area.name,lat:area.lat,lon:area.lon}); }
    catch(e){ errs.push((area.name||'area')+': '+(e&&e.message||e)); }
  }
  goods.sort((a,b)=>b.best-a.best);
  const top=goods.slice(0,4).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:b.best-a.best);
  const lines=top.map(i=>i.place.name+': '+dayLabel(i.date)+' · '+t('δείκτης ','score ')+i.best+' · '+pad(i.win.s)+':00–'+pad((i.win.e+1)%24)+':00');
  if(goods.length>top.length) lines.push('+'+(goods.length-top.length)+t(' ακόμα',' more'));
  const ptxt=i=>t('η πίεση ','pressure ')+(i.dir==='fall'?t('πέφτει','falling'):t('ανεβαίνει','rising'))+' '+i.delta+' hPa '+t('σε ','in ')+i.hours+t(' ώρες (',' h (')+i.from+'→'+i.to+t(' hPa, από ',' hPa, from ')+i.t.slice(11,16)+').';
  const pl=press.slice(0,2).map(i=>i.place.name+': '+ptxt(i)+' '+(i.dir==='fall'?t('Πριν αλλάξει ο καιρός τα ψάρια συχνά τσιμπούν πιο έντονα.','Before the weather changes fish often bite harder.'):t('Ο καιρός συνήθως σταθεροποιείται.','The weather usually settles.')));
  const wtxt=i=>{ const f=i.we.from, to=i.we.to, W=v=>Math.round(v)+' kn';
    return t('άνεμος ','wind ')+(f.dir!=null?compassOf(f.dir,en?'en':'el')+' ':'')+W(f.wind)+' → '+to.t.slice(11,16)+' '+(to.dir!=null?compassOf(to.dir,en?'en':'el')+' ':'')+W(to.wind)+(to.gust!=null&&to.gust>=to.wind+6?' ('+t('ριπές ','gusts ')+W(to.gust)+')':''); };
  /* 1.9.58: αλλαγή ανέμου το πολύ μία ειδοποίηση ανά 4 ώρες (για όλα τα σημεία μαζί). Πριν: με 11 σημεία έφευγαν δεκάδες τη μέρα,
     γιατί κάθε σημείο είχε δική του ειδοποίηση και κάθε μικρή αλλαγή της πρόγνωσης έφτιαχνε νέο κλειδί. */
  { const wk='_wind:'+today, lastW=+notified[wk]||0;
    if(winds.length&&Date.now()-lastW<4*3600000) winds.length=0;
    else if(winds.length){ winds.sort((a,b)=>Math.max(b.we.to.wind,b.we.from.wind)-Math.max(a.we.to.wind,a.we.from.wind)); notified[wk]=Date.now(); } }
  const wl=winds.slice(0,2).map(i=>i.place.name+': '+wtxt(i));
  const ttxt=e=>{ const hh=e.t.slice(11,16), p=String(e.p).replace('.',en?'.':',');
    return {'rise-soon':t('η πίεση αρχίζει να ανεβαίνει γύρω στις '+hh+', σε ~'+e.h+' ώρ. Καλή ώρα να είσαι ήδη στο σημείο.','pressure starts rising around '+hh+', in ~'+e.h+' h. A good time to be at your spot already.'),
      'rise-start':t('ξεκίνησε άνοδος πίεσης (+'+String(e.rate).replace('.',en?'.':',')+' hPa σε 3 ώρες, τώρα '+p+' hPa).','pressure has started rising (+'+e.rate+' hPa in 3 h, now '+p+' hPa).'),
      'peak-soon':t('η πίεση φτάνει κορυφή ('+p+' hPa) στις '+hh+', σε ~'+e.h+' ώρ. Μετά αρχίζει να πέφτει.','pressure peaks ('+p+' hPa) at '+hh+', in ~'+e.h+' h. Then it starts falling.'),
      'trough-soon':t('η πίεση φτάνει κοιλάδα ('+p+' hPa) στις '+hh+', σε ~'+e.h+' ώρ. Μετά αρχίζει να ανεβαίνει.','pressure bottoms out ('+p+' hPa) at '+hh+', in ~'+e.h+' h. Then it starts rising.'),
      'peak-past':t('πέρασε η κορυφή ('+p+' hPa στις '+hh+'), η πίεση άρχισε να πέφτει.','the peak has passed ('+p+' hPa at '+hh+'), pressure has started falling.'),
      'trough-past':t('πέρασε η κοιλάδα ('+p+' hPa στις '+hh+'), η πίεση άρχισε να ανεβαίνει.','the low has passed ('+p+' hPa at '+hh+'), pressure has started rising.')}[e.kind]||''; };
  const tl=turns.slice(0,2).map(e=>e.place.name+': '+ttxt(e));
  /* m-notif-d1: φρένο «Καλή θάλασσα» (SEA_CAP ανά 7 μέρες). Όσα δεν φύγουν τώρα δεν σημειώνονται, ώστε να φύγουν όταν ελευθερωθεί θέση. */
  let seaCap=(Array.isArray(notified[SEA_CAPK])?notified[SEA_CAPK]:[]).filter(x=>+x>Date.now()-7*864e5);
  if(seas.length&&seaCap.length>=SEA_CAP) seas.length=0; else if(seas.length) seaCap=seaCap.concat([Date.now()]);
  if(seaCap.length) notified[SEA_CAPK]=seaCap; else delete notified[SEA_CAPK];
  seas.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  /* m-notif-s3b · έλεγχος agent (P2): αν το βραδινό «Αύριο» έφυγε ήδη απόψε, οι υπόλοιπες υπενθυμίσεις δεν σημειώνονται ως «ειπώθηκαν» χωρίς μήνυμα */
  const dgTmr=dgOld.concat(dgNew).map(x=>x.date)[0]||'', dgSent=!!(dgTmr&&notified['dg:'+dgTmr]); if(dgSent){ eves.length=0; dgOld.length=0; }
  const items=goods.concat(press,winds,turns,changes,eves,plans,fronts,seas,seaX,seaEve,seaAm,unks);
  const seaKeep=seas.concat(seaMv); /* το διάστημα που ανακοινώθηκε κρατιέται στην κατάσταση («s-e»), για το «Άλλαξε η ώρα» */
  items.forEach(i=>{notified[i.key]=1;}); /* m-notif-miss: το διάστημα που ανακοινώθηκε για ψάρεμα («s-e»), για το ⚠️ της ίδιας μέρας */ goods.concat(dgOld).forEach(i=>{ if(i.win&&i.place&&!cfg.legacy) notified[i.place.id+':w:'+i.date]=i.win.s+'-'+i.win.e; }); lateEve.forEach(k=>{ notified[k]=1; }); seaKeep.forEach(i=>{ notified[i.key]=i.win.s+'-'+i.win.e; });
  seas.forEach(i=>{ if(i.today) notified[i.place.id+':seaam:'+i.date]=1; }); /* m-notif-d2a: μέρα που ανακοινώθηκε σήμερα το πρωί δεν παίρνει και «Καλή θάλασσα σήμερα» */
  const kinds=(goods.length?1:0)+(press.length?1:0)+(winds.length?1:0)+(turns.length?1:0);
  const title=kinds>1?t('Ενημέρωση ψαρέματος','Fishing update'):goods.length>1?t('Καλές μέρες για ψάρεμα','Good days for fishing'):goods.length?t('Καλή μέρα για ψάρεμα','Good day for fishing'):press.length?t('Αλλαγή πίεσης','Pressure change'):turns.length?t('Καμπή πίεσης','Pressure turning point'):t('Αλλαγή ανέμου','Wind change');
  /* ξεχωριστά μηνύματα */
  const P=pl0=>pl0?{name:pl0.name,lat:pl0.lat,lon:pl0.lon}:null, msgs=[];
  turns.forEach(e=>{ const up=e.kind.indexOf('trough')===0||e.kind.indexOf('rise')===0, pre=/-soon$/.test(e.kind), tx=ttxt(e);
    const TT={'rise-soon':t('🔔 Σε λίγο ξεκινά άνοδος πίεσης','🔔 Pressure rise coming'),'rise-start':t('📈 Ξεκίνησε άνοδος πίεσης','📈 Pressure started rising'),'peak-soon':t('⏳ Πλησιάζει κορυφή πίεσης','⏳ Pressure peak coming'),'peak-past':t('📉 Ξεκίνησε κάθοδος πίεσης','📉 Pressure started falling')}[e.kind];
    msgs.push({kind:'turn',key:e.key,place:P(e.place),t:e.t,title:(TT||((up?'↗ ':'↘ ')+t('Καμπή πίεσης','Pressure turning point')))+' · '+e.place.name,body:tx.charAt(0).toUpperCase()+tx.slice(1),
      full:e.place.name+': '+tx+' '+(pre?t('Ειδοποίηση πριν από την καμπή.','Alert before the turning point.'):t('Ειδοποίηση μόλις άρχισε η αλλαγή.','Alert just after the change started.'))+t(' Πρόγνωση μοντέλου (Open-Meteo), όχι μέτρηση.',' Model forecast (Open-Meteo), not a measurement.')}); });
  press.forEach(i=>{ const tx=ptxt(i);
    msgs.push({kind:'pressure',key:i.key,place:P(i.place),t:i.t,title:(i.dir==='fall'?'📉 ':'📈 ')+t('Απότομη αλλαγή πίεσης','Sharp pressure change')+' · '+i.place.name,body:tx.charAt(0).toUpperCase()+tx.slice(1),
      full:i.place.name+': '+tx+' '+(i.dir==='fall'?t('Πριν αλλάξει ο καιρός τα ψάρια συχνά τσιμπούν πιο έντονα. Πρόσεχε την αλλαγή καιρού.','Before the weather changes fish often bite harder. Watch for the weather change.'):t('Ο καιρός συνήθως σταθεροποιείται.','The weather usually settles.'))}); });
  /* 1.9.58: μία ειδοποίηση ανέμου: το σημείο με τον δυνατότερο άνεμο, και τα υπόλοιπα στο πλήρες κείμενο */
  if(winds.length){ const i=winds[0], tx=wtxt(i), more=winds.length-1;
    msgs.push({kind:'wind',key:winds.map(x=>x.key).join('|').slice(0,180),place:P(i.place),t:i.we.to.t,title:'🌬 '+t('Αλλαγή ανέμου','Wind change')+' · '+i.place.name+(more?' +'+more:''),body:tx.charAt(0).toUpperCase()+tx.slice(1),full:winds.map(x=>x.place.name+': '+wtxt(x)).join('\n')}); }
  /* m-notif-s3b: οι μέρες που μπαίνουν στο βραδινό «Αύριο» δεν φεύγουν και εδώ (εκτός αν το βραδινό έχει ήδη σταλεί απόψε) */
  const dgK=dgSent?[]:dgNew.map(x=>x.key), goodsM=goods.filter(i=>dgK.indexOf(i.key)<0);
  if(goodsM.length){ const top=goodsM.slice(0,4).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:b.best-a.best), lines=top.map(i=>i.place.name+': '+dayLabel(i.date)+' · '+t('δείκτης ','score ')+i.best+' · '+pad(i.win.s)+':00–'+pad((i.win.e+1)%24)+':00'), tx=lines.join('\n');
    msgs.push({kind:'good',key:goodsM.map(i=>i.key).sort().join('|').slice(0,180),place:goodsM.length===1?P(goodsM[0].place):null,t:top[0]&&top[0].date,title:'🎣 '+(goodsM.length>1?t('Καλές μέρες για ψάρεμα','Good days for fishing'):t('Καλή μέρα για ψάρεμα','Good day for fishing')),
      body:lines[0]+(lines.length>1?' · +'+(goodsM.length-1):'')+(top[0]&&top[0].why?'\n'+top[0].why:''),full:goodsM.map(i=>i.place.name+': '+dayLabel(i.date)+' · '+t('δείκτης ','score ')+i.best+' · '+pad(i.win.s)+':00–'+pad((i.win.e+1)%24)+':00'+(i.why?'\n   '+i.why:'')).join('\n')}); }
  const span=w=>pad(w.s)+':00–'+pad((w.e+1)%24)+':00';
  /* m-notif-s3a (Α2): «Άλλαξε η πρόγνωση» = ΕΝΑ μήνυμα ανά έλεγχο για όλες τις τοποθεσίες, με τα ονόματά τους. Τα κλειδιά μένουν ανά τοποθεσία και μέρα,
     άρα νέα επιδείνωση σε άλλη τοποθεσία ή άλλη μέρα στέλνει νέο μήνυμα. Δεν κόβεται ποτέ. */
  const chTx=i=>{ const d=i.d; return i.why==='unsafe'?t('Η θάλασσα πλέον βγαίνει πάνω από τα όριά σου','The sea is now forecast above your limits')+(d.avgWind!=null?' ('+t('άνεμος ','wind ')+UF.wind(d.wx&&d.wx.windMax!=null?d.wx.windMax:d.avgWind)+(d.wx&&d.wx.waveMax!=null?', '+t('κύμα ','waves ')+UF.wave(d.wx.waveMax):'')+')':'')+'.'
      :t('Ο δείκτης έπεσε στο ','The score dropped to ')+i.best+t(' (κάτω από τον στόχο σου '+thr+').',' (below your target of '+thr+').'); };
  if(changes.length){ changes.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0); const c0=changes[0], one=changes.every(x=>x.date===c0.date), more=changes.length-1;
    /* έλεγχος ψαρά (P1): στην οθόνη κλειδώματος τα ονόματα ΟΛΩΝ των τοποθεσιών (ως 3, μετά «και N ακόμη») και τα νούμερα της χειρότερης, όχι της πρώτης· ποτέ «+2» */
    const wv=x=>(x.d&&x.d.wx&&x.d.wx.windMax!=null)?x.d.wx.windMax:(x.d&&x.d.avgWind!=null?x.d.avgWind:-1), uns=changes.filter(x=>x.why==='unsafe'), worst=(uns.length?uns:changes).slice().sort((a,b)=>wv(b)-wv(a))[0];
    const nms=changes.map(x=>x.place.name).filter((v,k,a)=>a.indexOf(v)===k), nm=nms.slice(0,3).join(', ')+(nms.length>3?t(' και '+(nms.length-3)+' ακόμη',' and '+(nms.length-3)+' more'):'');
    msgs.push({kind:'good',key:changes.map(x=>x.key).sort().join('|').slice(0,180),place:more?null:P(c0.place),t:c0.date,title:'⚠️ '+t('Άλλαξε η πρόγνωση','Forecast changed')+(one?' · '+dayLabel(c0.date):''),body:(more?nm+': '+chTx(worst):c0.place.name+': '+chTx(c0)),full:changes.map(x=>x.place.name+', '+dayLabel(x.date)+': '+chTx(x)).join('\n')+'\n'+(more?t('Είχαν προταθεί ως καλές μέρες.','They had been suggested as good days.'):t('Είχε προταθεί ως καλή μέρα.','It had been suggested as a good day.'))}); }
  /* m-notif-miss: ⚠️ για μέρα που ανακοινώθηκε ως καλή και τώρα λείπουν στοιχεία της. ΕΝΑ μήνυμα ανά μέρα για όλες τις τοποθεσίες. Δίπλα στο «δεν ξέρουμε» δεν γράφονται οι τιμές που υπάρχουν. Τίτλος ως 40, σώμα ως 110. */
  /* έλεγχος ψαρά και ChatGPT: «λείπει η πρόγνωση κύματος», όχι «λείπει το κύμα» (διαβάζεται ως μπουνάτσα)· αγγλικά «wave data is missing» */
  const unkWhat=m=>{ const L=[]; if(m.indexOf('wave')>=0) L.push(t('κύματος','wave')); if(m.indexOf('gust')>=0) L.push(t('ριπών','gust')); if(m.indexOf('wind')>=0) L.push(t('ανέμου','wind'));
    if(m.indexOf('hrs')>=0) return {h:1,s:t('ώρες της πρόγνωσης','forecast hours')}; if(!L.length) return null; return {s:L.length>1?L.slice(0,-1).join(', ')+t(' και ',' and ')+L[L.length-1]:L[0]}; };
  const unkTail=t('Δεν ξέρουμε αν είναι μέσα στα όριά σου.','We can’t tell if it is within your limits.');
  const unkTx=(m,lead,short)=>{ const w=unkWhat(m), st=m.indexOf('code')>=0, L=lead?t('Σου είπαμε καλή μέρα, αλλά ','We called it a good day, but '):'';
    if(!w&&st) return L+t('δεν ξέρουμε πια αν θα έχει καταιγίδα.','now we can’t tell if a storm is coming.')+(short?'':t(' Δες την Πρόγνωση πριν βγεις.',' Check the Forecast before you go.'));
    const gen=L+t('τώρα λείπουν στοιχεία της πρόγνωσης. ','forecast data are now missing. ')+unkTail; if(st) return gen;
    const tx=L+(en?(w.h?w.s+' are':w.s+' data '+(/ and /.test(w.s)?'are':'is'))+' now missing. ':'τώρα '+(w.h?'λείπουν '+w.s:'λείπει η πρόγνωση '+w.s)+'. ')+unkTail; return tx.length>110?gen:tx; };
  const unkFull=t('Δες την Πρόγνωση πριν βγεις· αν λείπει ακόμη, δες και το δελτίο της Μετεωρολογικής Υπηρεσίας.','Check the Forecast before you go; if it is still missing, check the official marine forecast too.');
  const cap1=s0=>s0.charAt(0).toUpperCase()+s0.slice(1);
  { const by={}; unks.forEach(i=>{ (by[i.date]=by[i.date]||[]).push(i); }); Object.keys(by).sort().forEach(dt=>{ const g=by[dt], i=g[0], more=g.length-1, mAll=g.reduce((a,x)=>a.concat(x.miss.filter(k=>a.indexOf(k)<0)),[]);
    const hd='⚠️ '+(i.today?t('Σήμερα ','Today '):t('Αύριο ','Tomorrow '))+dayLabel(dt).split(' ')[0]+' · '+i.place.name, tl=more?t(' και '+more+' ακόμη',' and '+more+' more'):'', vl=x=>x.replace(/\uFE0F/g,'').length;
    let title=hd+tl; if(vl(title)>40) title=hd; if(vl(title)>40) title=title.slice(0,title.length-(vl(title)-39))+'…';
    msgs.push({kind:'good',key:g.map(x=>x.key).sort().join('|').slice(0,180),place:more?null:P(i.place),t:dt,title,body:cap1(unkTx(mAll,true)),full:g.map(x=>x.place.name+', '+dayLabel(x.date)+': '+unkTx(x.miss,false,true)).join('\n')+'\n'+(more?t('Είχαν προταθεί ως καλές μέρες. ','They had been suggested as good days. '):t('Είχε προταθεί ως καλή μέρα. ','It had been suggested as a good day. '))+unkFull}); }); }
  /* m-notif-s3b (Dinos 24/12/2026 02:34 «ναι», 06:00 «Ναι και στα 2», 06:02 «Α»): ΕΝΑ βραδινό μήνυμα «Αύριο» για όλες τις τοποθεσίες.
     Μέσα του: μέρες για αύριο που είχαν ανακοινωθεί (dgOld) και όσες ανακοινώνονται τώρα, μετά τις 19:00 (dgNew· αυτές δεν φεύγουν και ως «Καλή μέρα για ψάρεμα»).
     🎣 όταν η θάλασσα μένει μέσα στα όρια· ⚠️ όταν ένα όριο περνιέται νωρίς μετά το καλό διάστημα (πριν τις 14:00 ή μέσα σε 6 ώρες από την αρχή του), με το όριο γραμμένο ακριβώς.
     Ποτέ «ασφαλές»: «μέσα στα όριά σου». Τίτλος ως 40 χαρακτήρες, σώμα ως 110: αν δεν χωρά, φεύγει πρώτα το «και Ν ακόμη», μετά ο αριθμός του δείκτη. */
  const DG=dgSent?[]:dgOld.concat(dgNew).filter(x=>x.win&&x.d&&x.d.hours);
  if(DG.length){ notified['dg:'+dgTmr]=1;
    const D8=en?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'], mxk=(a,k)=>{ const v=a.map(h=>h[k]).filter(n=>typeof n==='number'); return v.length?Math.max.apply(null,v):null; };
    const info=x=>{ const hs=x.d.hours, w=x.win, L=x.lim||{}, inW=hs.filter(h=>h.hr>=w.s&&h.hr<=w.e), dirs=inW.map(h=>h.dir).filter(n=>typeof n==='number'); let dir=null;
      if(dirs.length){ let sx=0,sy=0; dirs.forEach(a=>{ sx+=Math.sin(a*Math.PI/180); sy+=Math.cos(a*Math.PI/180); }); dir=D8[Math.round(((Math.atan2(sx,sy)*180/Math.PI+360)%360)/45)%8]; }
      let cut=null; for(const h of hs){ if(h.hr<=w.e) continue; const k=(typeof h.wind==='number'&&L.wind!=null&&h.wind>L.wind)?'wind':(typeof h.gust==='number'&&L.gust!=null&&h.gust>L.gust)?'gust':(typeof h.wave==='number'&&L.wave!=null&&h.wave>L.wave)?'wave':null; if(k){ cut={hr:h.hr,k,v:h[k],lim:L[k]}; break; } }
      if(cut&&!(cut.hr<14||(cut.hr-w.s<=6&&cut.hr<=w.e+3))) cut=null; /* νωρίς: πριν τις 14:00, ή ως 6 ώρες από την αρχή και ως 2 ώρες μετά το τέλος του καλού διαστήματος */
      /* έλεγχος ψαρά (P1): ριπές πάνω από το όριο ΜΕΣΑ στο καλό διάστημα = προειδοποίηση, ποτέ «μέσα στα όριά σου» */
      const g1=inW.find(h=>typeof h.gust==='number'&&L.gust!=null&&h.gust>L.gust), gOver=!!g1; if(g1) cut={hr:g1.hr,k:'gust',v:g1.gust,lim:L.gust,inW:true};
      return {wind:mxk(inW,'wind'),wave:mxk(inW,'wave'),gust:mxk(inW,'gust'),dir,cut,gOver}; };
    const word=b=>b>=59?t('Πολύ καλό ψάρεμα','Very good fishing'):t('Καλό ψάρεμα','Good fishing');
    const seaTx=I=>(I.wind!=null?(I.dir?I.dir+' ':t('άνεμος ','wind '))+UF.wind(I.wind):'')+(I.wave!=null?(I.wind!=null?', ':'')+t('κύμα ','waves ')+UF.wave(I.wave):'');
    const cutW=c=>c.k==='wave'?t('κύμα ','waves ')+UF.wave(c.v):(c.k==='gust'?t('ριπές ','gusts '):t('άνεμος ','wind '))+UF.wind(c.v)+(UF.cfg.wind==='bft'?' ('+Math.round(c.v)+' kn)':''), cutL=c=>c.k==='wave'?UF.wave(c.lim):UF.lim(c.lim);
    /* έλεγχος ChatGPT (P1): με ριπές πάνω από το όριο μέσα στο διάστημα, το διάστημα δεν παρουσιάζεται ως καλό για θάλασσα: μόνο οι ριπές, το όριο και ο αριθμός του Δείκτη */
    const bodyOf=(x,I,sc)=>(I.cut&&I.cut.inW)?span(x.win)+' '+cutW(I.cut)+t(', πάνω από το όριό σου (',', above your limit (')+cutL(I.cut)+'). '+t('Δείκτης ψαρέματος ','Fishing score ')+x.best+'.':I.cut?t('Από τις ','From ')+pad(I.cut.hr)+':00'+t(' ',', ')+cutW(I.cut)+t(', πάνω από το όριό σου (',', above your limit (')+cutL(I.cut)+'). '+word(x.best)+' '+span(x.win)+'.'
      :word(x.best)+' '+span(x.win)+(sc?' ('+t('δείκτης ','score ')+x.best+')':'')+'. '+(I.gOver?'':t('Θάλασσα μέσα στα όριά σου: ','Sea within your limits: '))+seaTx(I)+'.';
    /* μπροστά η καλύτερη με θάλασσα που μένει μέσα στα όρια· αν όλες έχουν όριο που περνιέται, η καλύτερη */
    DG.forEach(x=>{ x.I=info(x); }); DG.sort((a,b)=>(a.I.cut?1:0)-(b.I.cut?1:0)||b.best-a.best);
    const x0=DG[0], I0=x0.I, more=DG.length-1, wkd=dayLabel(x0.date).split(' ')[0];
    const head=(I0.cut?'⚠️ ':'🎣 ')+t('Αύριο ','Tomorrow ')+wkd+' · '+x0.place.name, tail=I0.cut?' · '+(I0.cut.k==='wave'?t('Κύμα','Waves'):I0.cut.k==='gust'?t('Ριπές','Gusts'):t('Άνεμος','Wind'))+(I0.cut.inW?'':t(' από ',' ')+pad(I0.cut.hr)+':00'+t('','+')):(more?t(' και '+more+' ακόμη',' and '+more+' more'):'');
    const vl=s=>s.replace(/\uFE0F/g,'').length; let title=head+tail; if(vl(title)>40) title=head; if(vl(title)>40) title=title.slice(0,title.length-(vl(title)-39))+'…'; /* μακρύ τοπωνύμιο */
    const u1=b=>b.replace(/( Bft) \([^)]*\)/g,'$1'); let body=bodyOf(x0,I0,true); if(!I0.cut){ if(body.length>110) body=u1(body); if(body.length>110) body=u1(bodyOf(x0,I0,false)); }
    const lineOf=x=>{ const I=info(x); return x.place.name+': '+span(x.win)+', '+t('δείκτης ','score ')+x.best+'/100. '+seaTx(I)+(I.gust!=null?', '+t('ριπές ','gusts ')+UF.wind(I.gust):'')+'. '+(I.cut?t('Από τις ','From ')+pad(I.cut.hr)+':00 '+cutW(I.cut)+t(', πάνω από το όριό σου (',', above your limit (')+cutL(I.cut)+').':(I.gOver?'':t('Μέσα στα όριά σου.','Within your limits.'))); };
    msgs.push({kind:'good',key:DG.map(x=>x.key.indexOf(':eve:')>=0?x.key:x.place.id+':eve:'+x.date).sort().join('|').slice(0,180),place:more?null:P(x0.place),t:x0.date,title,body,full:t('Αύριο ','Tomorrow ')+dayLabel(x0.date)+'\n'+DG.map(lineOf).join('\n')+'\n'+t('Τελευταία πρόγνωση, απόψε.','Latest forecast, tonight.')}); }
  /* m-notif-d1: μηνύματα «Καλή θάλασσα». Ποτέ «ασφαλές»: «μέσα στα όριά σου». */
  { const dm=x=>(Math.round(x*10)/10).toFixed(1).replace('.',en?'.':','), sw=w=>pad(w.s)+':00–'+pad((w.e+1)%24)+':00';
    /* m-notif-d2b: + περίοδος κύματος (όταν το κύμα είναι από 0,3 m) και σημείωση «ίσως θολό νερό» (Ακτή / Ψαροντούφεκο) */
    const wx=w=>[w.wind!=null?t('έως ','up to ')+UF.wind(w.wind):'',w.wave!=null?t('κύμα έως ','waves up to ')+UF.wave(w.wave)+(w.per!=null?t(' ανά ',' every ')+w.per+' s':''):''].filter(Boolean).join(' · ');
    const tbn=i=>i.turb?' · '+t('ίσως θολό νερό','water may be murky'):'', tbf=a=>{ const m=a.filter(i=>i.turb).map(i=>i.turb.wave); return m.length?t('Ίσως θολό νερό: κύμα έως ','The water may be murky: waves up to ')+dm(Math.max.apply(null,m))+t(' m τις προηγούμενες 48 ώρες. ',' m in the previous 48 hours. '):''; };
    const ln=i=>dayLabel(i.date)+' · '+sw(i.win)+(wx(i.win)?' · '+wx(i.win):'')+tbn(i)+(i.early?' · '+t('πρώιμη εικόνα','early look'):'');
    const lt=L=>t('άνεμος ≤ ','wind ≤ ')+UF.lim(L.wind)+', '+t('ριπές ≤ ','gusts ≤ ')+UF.lim(L.gust)+', '+t('κύμα ≤ ','waves ≤ ')+UF.wave(L.wave);
    const NOTE=t('Πρόγνωση μοντέλου, μπορεί να αλλάξει. Η απόφαση να βγεις είναι δική σου: έλεγξε και τον επίσημο καιρό.','Model forecast, it can change. The decision to go out is yours: check the official forecast too.');
    if(seas.length){ const one=seas.every(i=>i.place.id===seas[0].place.id), top=seas.slice(0,4), more=seas.length-top.length;
      msgs.push({kind:'good',key:seas.map(i=>i.key).sort().join('|').slice(0,180),place:seas.length===1?P(seas[0].place):null,t:seas[0].date,title:'🌊 '+t('Καλή θάλασσα','Good sea')+(one?' · '+seas[0].place.name:''),
        body:(one?'':seas[0].place.name+': ')+ln(seas[0])+(seas.length>1?' · +'+(seas.length-1):'')+'\n'+t('Πρόγνωση εντός των ορίων σου.','Forecast within your limits.'),
        full:top.map(i=>i.place.name+': '+ln(i)).join('\n')+(more>0?'\n+'+more+t(' ακόμα',' more'):'')+'\n'+tbf(top)+(top.every(i=>lt(i.lim)===lt(seas[0].lim))?t('Μέσα στα όριά σου (','Within your limits (')+lt(seas[0].lim)+'). ':t('Μέσα στα όρια κάθε τοποθεσίας. ','Within the limits of each place. '))+NOTE}); }
    /* m-notif-d2a (Η): αλλαγές, υπενθυμίσεις και πρωινά της ίδιας μέρας για πολλές τοποθεσίες = ΕΝΑ μήνυμα (μία τοποθεσία: ίδιο μήνυμα με το Δ1) */
    const byDate=a=>{ const o={}, out=[]; a.forEach(i=>{ if(!o[i.date]){ o[i.date]=[]; out.push(o[i.date]); } o[i.date].push(i); }); return out; };
    const jk=g=>g.length===1?null:g.map(i=>i.key).sort().join('|').slice(0,180), more=g=>g.length>1?' · +'+(g.length-1):'';
    const xt=i=>{ const d=i.d; return (i.today?t('Σήμερα δεν μένει πια αρκετό διάστημα μέσα στα όριά σου','Today there is no longer a long enough spell within your limits'):t('Δεν μένει πια αρκετό διάστημα μέσα στα όριά σου','There is no longer a long enough spell within your limits'))+(d.wx&&d.wx.windMax!=null?' ('+t('άνεμος έως ','wind up to ')+UF.wind(d.wx.windMax)+(d.wx.waveMax!=null?', '+t('κύμα έως ','waves up to ')+UF.wave(d.wx.waveMax):'')+')':'')+'.'; };
    byDate(seaX).forEach(g=>{ const i=g[0];
      msgs.push({kind:'good',key:jk(g)||i.key,place:g.length===1?P(i.place):null,t:i.date,title:'⚠️ '+t('Άλλαξε η πρόγνωση','Forecast changed')+' · '+dayLabel(i.date),body:i.place.name+': '+xt(i)+more(g),full:g.map(x=>x.place.name+', '+dayLabel(x.date)+': '+xt(x)).join('\n')+' '+t('Είχε προταθεί ως καλή θάλασσα.','It had been suggested as a good sea day.')}); });
    const mt=i=>t('Άλλαξε η ώρα: τώρα ','The time changed: now ')+sw(i.win)+t(' (ήταν ',' (was ')+sw(i.was)+')'+(wx(i.win)?' · '+wx(i.win):'')+'.';
    byDate(seaMv).forEach(g=>{ const i=g[0];
      msgs.push({kind:'good',key:g.length===1?i.key+':mv:'+i.win.s:g.map(x=>x.key+':mv:'+x.win.s).sort().join('|').slice(0,180),place:g.length===1?P(i.place):null,t:i.date,title:'⚠️ '+t('Άλλαξε η πρόγνωση','Forecast changed')+' · '+dayLabel(i.date),body:i.place.name+': '+mt(i)+more(g),full:g.map(x=>x.place.name+', '+dayLabel(x.date)+': '+mt(x)).join('\n')+' '+t('Είχε προταθεί ως καλή θάλασσα. ','It had been suggested as a good sea day. ')+NOTE}); });
    /* m-notif-s3b: ίδιο σχήμα με το βραδινό «Αύριο» (τίτλος ως 40, σώμα ως 110) */
    byDate(seaEve).forEach(g=>{ const i=g[0], one=g.length===1, w=i.win, hd='🌊 '+t('Αύριο ','Tomorrow ')+dayLabel(i.date).split(' ')[0]+' · '+i.place.name, tl=one?'':t(' και '+(g.length-1)+' ακόμη',' and '+(g.length-1)+' more');
      const sb=[w.wind!=null?t('άνεμος έως ','wind up to ')+UF.wind(w.wind):'',w.gust!=null?t('ριπές έως ','gusts up to ')+UF.wind(w.gust):'',w.wave!=null?t('κύμα έως ','waves up to ')+UF.wave(w.wave):''].filter(Boolean).join(', ');
      let bd=t('Θάλασσα μέσα στα όριά σου ','Sea within your limits ')+sw(w)+(sb?': '+sb:'')+'.'+(i.turb?' '+t('Ίσως θολό νερό.','Water may be murky.'):''); if(bd.length>110) bd=bd.replace(/( Bft) \([^)]*\)/g,'$1');
      msgs.push({kind:'good',key:jk(g)||i.key,place:one?P(i.place):null,t:i.date,title:(hd+tl).replace(/\uFE0F/g,'').length>40?hd:hd+tl,body:bd,full:g.map(x=>x.place.name+': '+t('Αύριο ','Tomorrow ')+ln(x)).join('\n')+'\n'+tbf(g)+t('Πρόγνωση εντός των ορίων σου, απόψε. Αλλαγές μέσα στη νύχτα (23:00–07:00) έρχονται το πρωί: έλεγξε ξανά την πρόγνωση πριν φύγεις. ','Forecast within your limits, as of tonight. Changes during the night (23:00–07:00) arrive in the morning: check the forecast again before you leave. ')+NOTE}); });
    /* m-notif-d2a (Β): «Καλή θάλασσα σήμερα» για μέρα που ανακοινώθηκε και ισχύει ακόμη */
    byDate(seaAm).forEach(g=>{ const i=g[0], al=x=>t('Σήμερα ','Today ')+sw(x.win)+(wx(x.win)?' · '+wx(x.win):'')+tbn(x), one=g.length===1;
      msgs.push({kind:'good',key:jk(g)||i.key,place:one?P(i.place):null,t:i.date,title:'🌅 '+t('Καλή θάλασσα σήμερα','Good sea today')+(one?' · '+i.place.name:''),body:(one?'':i.place.name+': ')+al(i)+more(g)+'\n'+t('Πρόγνωση εντός των ορίων σου.','Forecast within your limits.'),full:g.map(x=>x.place.name+': '+al(x)).join('\n')+'\n'+tbf(g)+t('Μέσα στα όριά σου, με την πρωινή πρόγνωση. ','Within your limits, as of this morning\'s forecast. ')+NOTE}); }); }
  const sp2=w=>pad(w.s)+':00–'+pad((w.e+1)%24)+':00', cond=d=>[d.avgWind!=null?(en?'wind ':'άνεμος ')+UF.wind(d.avgWind):'',d.avgWave!=null?(en?'waves ':'κύμα ')+UF.wave(d.avgWave):''].filter(Boolean).join(', ');
  fronts.forEach(i=>{ const f=i.f, dg=x=>(Math.round(x*10)/10).toFixed(1).replace('.',en?'.':','), tx=dg(f.df)+t('° διαφορά σε ~11 km, περίπου ','° difference over ~11 km, about ')+Math.round(f.dist)+t(' km ',' km ')+compassOf(i.br,en?'en':'el')+t(' του σημείου (',' of the spot (')+dg(f.t1)+'° → '+dg(f.t2)+'°).';
    msgs.push({kind:'good',key:i.key,place:{name:i.place.name,lat:+f.mla.toFixed(4),lon:+f.mlo.toFixed(4)},t:null,title:'🌡 '+t('Μέτωπο θερμοκρασίας · ','Temperature front · ')+i.place.name,body:tx.charAt(0).toUpperCase()+tx.slice(1),full:i.place.name+': '+tx+' '+t('Στα μέτωπα συχνά μαζεύονται πελαγικά (λίτσες, μαγιάτικα, παλαμίδες). Πρόγνωση μοντέλου, όχι μέτρηση.','Pelagics (leerfish, amberjack, bonito) often gather on fronts. Model forecast, not a measurement.')}); });
  plans.forEach(i=>{ const nm=i.pl.name||t('το σημείο σου','your spot'), d=i.d;
    if(i.type==='planx'){ const tx=i.bad==='unsafe'?t('η θάλασσα πλέον βγαίνει πάνω από τα όριά σου','the sea is now forecast above your limits')+(d.wx&&d.wx.windMax!=null?' ('+t('άνεμος έως ','wind up to ')+UF.wind(d.wx.windMax)+(d.wx.waveMax!=null?', '+t('κύμα έως ','waves up to ')+UF.wave(d.wx.waveMax):'')+')':''):t('ο δείκτης έπεσε στο ','the score dropped to ')+d.best;
      msgs.push({kind:'good',key:i.key,place:P(i.pl),t:i.pl.date,title:'⚠️ '+t('Το πλάνο σου για ','Your plan for ')+dayLabel(i.pl.date),body:nm+': '+tx+'.',full:nm+', '+dayLabel(i.pl.date)+': '+tx+'. '+t('Δες την Πρόγνωση για άλλη μέρα.','Check the Forecast for another day.')}); }
    else if(i.type==='planunk'){ let tx=unkTx(i.miss,false); /* έλεγχος ασφάλειας: και το σύντομο κείμενο του πλάνου λέει τι να κάνεις, όταν χωρά */ { const act=t(' Δες την Πρόγνωση πριν βγεις.',' Check the Forecast before you go.'); if(tx.indexOf(act.trim())<0&&(nm+': '+tx+act).length<=110) tx+=act; }
      msgs.push({kind:'good',key:i.key,place:P(i.pl),t:i.pl.date,title:'⚠️ '+t('Το πλάνο σου για ','Your plan for ')+dayLabel(i.pl.date),body:nm+': '+tx,full:nm+', '+dayLabel(i.pl.date)+': '+unkTx(i.miss,false,true)+' '+unkFull}); }
    else if(i.type==='planeve'){ const tx=t('Αύριο ','Tomorrow ')+dayLabel(i.pl.date)+' · '+nm+(d.win?' · '+t('καλύτερη ώρα ','best time ')+sp2(d.win)+' · '+t('δείκτης ','score ')+d.best:'' /* m-notif-closed: στόχος κλειστός εκείνη τη μέρα → μόνο η θάλασσα, χωρίς «καλύτερη ώρα» και δείκτη */)+(cond(d)?' · '+cond(d):'');
      msgs.push({kind:'good',key:i.key,place:P(i.pl),t:i.pl.date,title:'📅 '+t('Αύριο βγαίνεις για ψάρεμα','Fishing tomorrow'),body:tx,full:tx+(i.why?'\n'+i.why:'')+'\n'+t('Ετοίμασε από απόψε: λίστα ελέγχου, δόλωμα, καύσιμα, επαφή ασφαλείας.','Prepare tonight: checklist, bait, fuel, safety contact.')}); }
    else { const tx=t('Η καλύτερη ώρα ξεκινά σε ~','The best time starts in ~')+i.until+t(' λεπτά (',' min (')+sp2(d.win)+') · '+nm+(cond(d)?' · '+cond(d):'');
      msgs.push({kind:'good',key:i.key,place:P(i.pl),t:i.pl.date,title:'⏰ '+t('Ώρα να ξεκινήσεις','Time to get going'),body:tx,full:tx}); } });
  return {unk:unk.length?unk:undefined /* m-notif-miss: μέρες που δεν ανακοινώθηκαν επειδή έλειπαν στοιχεία (για log στον server) */,gdm:GD.m==='fish'?undefined:GD.m,nextSea:nextSea||undefined,wkSea:wkSea||undefined,nextGood,todayGood,tmrGood,wkGood,items,notified,title,body:lines.concat(pl,tl,wl).join('\n'),msgs,area:area?{name:area.name,lat:area.lat,lon:area.lon}:null,errs,okN,goodsN:goods.length,pressN:press.length,turnsN:turns.length,windsN:winds.length};
}
/* P1.1: πλήρες αποτέλεσμα του πυρήνα για μία ώρα πρόγνωσης (βαθμός, λόγοι, data contract, βεβαιότητα, έκδοση βαρών).
   Δεν χρησιμοποιείται ακόμα από καμία οθόνη· υπάρχει για τους ελέγχους και για το P1.2. h = ώρα του getForecast, d = η ημέρα της, dayOffset = ημέρες από σήμερα. */
function scoreHour(sm,h,o){ o=o||{}; const c=scoreCtx(Object.assign({},h,o.sp?{sp:o.sp}:null,o.prof?{prof:o.prof}:null));
  /* τα κοινά ευρήματα διαλέγονται όπως στο getForecast (ανά είδος ή ανά προφίλ) */
  const L=learnPick(o.learn||(o.learn===false?null:(typeof window!=='undefined'&&window.AlkyonLearn)||null),o.sp);
  const ev=AS.evaluate(sm,h,{sp:c.sp,prof:c.prof,learn:L,dayOffset:o.dayOffset,unc:o.unc,local:o.local,evidence:o.evidence,src:o.src,extra:o.extra});
  /* score-gate (2026.12-2): ο Δείκτης της ώρας = ο νέος βαθμός (μόνο ψάρια)· ο παλιός μένει στο coreOld/scoreOld για τη σύγκριση */
  if(o.legacy||!G2||!AS.hour2) return ev;
  const w2={sst:h.sst,sstD48:h.sD,rain:h.rain,rain48:h.r48,pres:h.pres,ptrend:h.ptrend,cloud:h.cloud,temp:h.temp,wind:h.wind,wave:h.waveOff!=null?h.waveOff:h.wave,month:h.t?+h.t.slice(5,7)-1:null};
  const ctx=Object.assign({sp:spFull(c.sp),prof:c.prof||'boat',lights:!!o.lights,cc:o.cc||null}), s2=AS.hour2(sm,h.hr,w2,ctx);
  return Object.assign({},ev,{coreOld:ev.core,scoreOld:ev.score,biteOld:ev.bite,core:s2,score:typeof h.score==='number'&&h.scoreOld!=null?h.score:s2,bite:s2,cfgOld:ev.cfg,cfg:G2.version,gate:h.gate||(ev.safe===false?'no':'ok')}); }
/* P1.2 (αξιολόγηση): στιγμιότυπο της πρόγνωσης για αποθήκευση στην αρχή μιας εξόδου, ώστε αργότερα να συγκρίνεται με το τι έγινε.
   Γραμμή ανά ώρα: [ώρα UTC (ms/3600000), βαθμός όπως τον είδε ο χρήστης, βαθμός πυρήνα πριν από τη μάθηση, βεβαιότητα 0–2,
   τοπική διόρθωση κύματος 0/1, εφαρμόστηκαν κοινά ευρήματα 0/1]. Οι δύο πρώτες στήλες είναι ό,τι κρατούσε το scoreH ως τώρα (συμβατό με τις παλιές εξόδους).
   Δεν αλλάζει κανέναν βαθμό και δεν εμφανίζεται πουθενά. */
function scoreRows(fc,lat,lon,o){ const out=[], V=(o&&o.legacy)||!G2?CFG.version:G2.version; if(!fc||!fc.days) return {cfg:V,h:out};
  fc.days.forEach((d,di)=>{ let sm=null; try{ sm=sunMoon(d.date,+lat,+lon,fc.tz); }catch(e){}
    for(const x of d.hours){ if(x.score==null) continue; const row=[Math.floor((Date.parse(x.t+':00Z')-fc.tz*60000)/3600000),x.score];
      try{ if(sm){ const e=scoreHour(sm,x,Object.assign({dayOffset:di,unc:d.unc},o)); row.push(e.core,e.confidence.n,x.waveOff!=null?1:0,e.learn?1:0); if(x.scoreOld!=null) row.push(x.scoreOld,x.gate==='ok'?0:x.gate==='shel'?1:2); } /* score-gate: + παλιός βαθμός και πύλη (0 ✓ / 1 ⚠ / 2 ⛔) */ }catch(e){}
      out.push(row); } });
  return {cfg:V,cfgOld:V!==CFG.version?CFG.version:undefined,h:out}; }
/* 1.14.87 (P1.3a): οι ρυθμίσεις βαθμολόγησης ενός χρήστη για όσους υπολογίζουν ΧΩΡΙΣ το κινητό του μπροστά (quick-processor, ρολόι). Ένας κανόνας, καθαρή συνάρτηση.
   Πηγές, με αυτή τη σειρά: (1) ό,τι έστειλε η ίδια η εφαρμογή μαζί με τις τοποθεσίες των ειδοποιήσεων (places[].prof, places[].sp),
   (2) οι ρυθμίσεις του λογαριασμού (settings: alkyon-fprof, alkyon-limits), (3) το προφίλ της πιο πρόσφατης καταγραφής του (έξοδος/ψάρι).
   Επιστρέφει {prof, sp, limits, src}: null όπου δεν ξέρουμε (τότε ισχύει ό,τι ίσχυε: «σκάφος», χωρίς είδος, προεπιλεγμένα όρια). */
const PROFS=['boat','shore','lake','spear'];
function userPrefs(o){ o=o||{}; const P=Array.isArray(o.places)?o.places:[], S=(o.settings&&typeof o.settings==='object')?o.settings:{}, ok=v=>typeof v==='string'&&PROFS.indexOf(v)>=0?v:null;
  const unq=v=>{ if(typeof v!=='string') return v; const t=v.trim(); if(t.charAt(0)==='"'){ try{ return JSON.parse(t); }catch(e){} } return t; };
  let prof=null, src=null; const pp=P.map(p=>p&&ok(unq(p.prof))).find(Boolean); if(pp){ prof=pp; src='app'; }
  if(!prof){ const sp0=ok(unq(S['alkyon-fprof'])); if(sp0){ prof=sp0; src='settings'; } }
  if(!prof){ const lp=ok(unq(o.lastProf)); if(lp){ prof=lp; src='last'; } }
  const spo=(P.find(p=>p&&p.sp&&typeof p.sp==='object'&&(p.sp.n||p.sp.l))||{}).sp||null, sp=spo?{n:spo.n,l:spo.l,sst:Array.isArray(spo.sst)?spo.sst:undefined}:null;
  const L=S['alkyon-limits'], lim={}; if(L&&typeof L==='object') for(const k of ['wind','wave','gust']) if(typeof L[k]==='number'&&isFinite(L[k])&&L[k]>0) lim[k]=L[k];
  return {prof,sp,limits:Object.keys(lim).length?lim:null,src}; }
/* m-notif-closed: έξω από το PF (η λίστα του δεν αλλάζει) */ g.AlkClosed={kind:closedKind,region:regionOf};
g.PF={goodCfg,goodFree,nightLims,seaWindow,seaToday,seaDays,seaTurb,placeLim,userPrefs,readiness:(c)=>AS.readiness(c),session:(t)=>AS.session(t),scoreRows,scoreHour,scoreConfig:CFG.version,scoreConfig2:G2?G2.version:null,explainHour,explainHour2,ensSpread,learnPick,learnBins,learnAdj,darkTxt,darkWin,squidEves,nextMoon,moonInfo,lims,moonAlt,moonEvents,moonPhase,solunarPeriods,pressureRise,sunMoon,hourScore,getForecast,findIdeal,message,check,goodDays,checkPlaces,dayLabel,bft,pressureEvent,windEvent,pressureTurns,pressureOutlook};
g.PFwave=s2wave;
/* m-fc-wx (Dinos 17/12/2026, mockup «ναι» 10:07): καιρός για την απόφαση «πάω ή όχι». ΜΟΝΟ εμφάνιση· ο Δείκτης και το «safe» δεν αλλάζουν.
   Κανόνες (κριτικές 3 agents + ChatGPT): βροχή μόνο με πιθανότητα ≥ 30% ΚΑΙ ≥ 0,2 mm/ώρα· ένταση από τη μέγιστη ωριαία (ελαφριά < 2,5 · μέτρια ως 7,6 · δυνατή)·
   καταιγίδα πάντα «πιθανή» (weather_code 95/96/99), κόκκινη μόνο με CAPE > 800 J/kg· ομίχλη = code 45/48 ή ορατότητα < 1000 m· μπουρίνι = ριπές ≥ μέσος + 2 Bft
   ή ριπές/μέσος ≥ 1,5 (με ριπές ≥ 4 Bft) ή πτώση πίεσης ≥ 3 hPa σε 3 ώρες. Τιμή που λείπει (null) → τίποτα, ποτέ «0». */
g.PFwx=(()=>{
  const C={capeRed:800,rainP:30,rainMm:0.2,light:2.5,mod:7.6,fog:1000,fogRed:200,coldNight:5,hot:35,boatKn:15};
  const bft=k=>{ const w=Math.round(k); return [1,4,7,11,17,22,28,34,41,48,56,64].filter(x=>x<=w).length; };
  const isRain=q=>q&&typeof q.mm==='number'&&q.mm>=C.rainMm&&(q.rain==null||q.rain>=C.rainP);
  const isStorm=q=>q&&(q.code===95||q.code===96||q.code===99);
  const isFog=q=>q&&(q.code===45||q.code===48||(typeof q.vis==='number'&&q.vis<C.fog));
  const lvl=mm=>mm==null||mm<C.rainMm?0:mm<C.light?1:mm<=C.mod?2:3;
  /* συνεχόμενα διαστήματα ωρών που ικανοποιούν το f: [{a,b,hs}] (a,b δείκτες στη λίστα) */
  const runs=(hs,f)=>{ const o=[]; let cur=null; hs.forEach((q,i)=>{ if(f(q)){ if(!cur) cur={a:i,b:i,hs:[]}; cur.b=i; cur.hs.push(q); } else if(cur){ o.push(cur); cur=null; } }); if(cur) o.push(cur); return o; };
  const rain=hs=>{ const r=hs.filter(isRain); if(!r.length) return null; const max=Math.max(...r.map(q=>q.mm)), tot=r.reduce((s,q)=>s+q.mm,0);
    const sh=r.reduce((s,q)=>s+(q.shw||0),0), rn=r.reduce((s,q)=>s+(q.rmm||0),0);
    return {max:Math.round(max*10)/10,tot:Math.round(tot*10)/10,lvl:lvl(max),shw:sh>rn,first:r[0],last:r[r.length-1],n:r.length}; };
  /* m-storm-multi (εύρημα ChatGPT 20/12, Dinos «όπως νομίζεις» 09:40): με ΠΟΛΛΑ διαστήματα καταιγίδας την ίδια μέρα, το κόκκινο κοιτούσε όλες τις ώρες
     αλλά ώρα/ριπές/βροχή έβγαιναν από το πρώτο διάστημα (π.χ. «10:00–11:00» ενώ το κόκκινο ήταν η 12:00). Τώρα το διάστημα που δείχνεται είναι:
     1) το πρώτο που ΕΝΕΡΓΟΠΟΙΕΙ το κόκκινο (ώρα μέσα στην έξοδο με CAPE > όριο), αλλιώς 2) το πρώτο που αγγίζει την έξοδο, αλλιώς 3) το πρώτο της μέρας.
     Ώρα, ριπές και βροχή από το ΙΔΙΟ διάστημα· τα υπόλοιπα στο `more` για τις λεπτομέρειες. */
  const storm=(hs,win)=>{ const rs=runs(hs,isStorm); if(!rs.length) return null; const inW=win?hs.filter(q=>isStorm(q)&&win(q)):[];
    const isRed=q=>inW.indexOf(q)>=0&&typeof q.cape==='number'&&q.cape>C.capeRed, red=inW.some(isRed);
    const r=(red&&rs.find(x=>x.hs.some(isRed)))||(inW.length&&rs.find(x=>x.hs.indexOf(inW[0])>=0))||rs[0];
    const gm=Math.max(...r.hs.map(q=>q.gust||0)), mm=Math.max(...r.hs.map(q=>q.mm||0));
    return {first:r.hs[0],last:r.hs[r.hs.length-1],inWin:inW.length>0,red,gust:gm||null,mm:mm||null,more:rs.filter(x=>x!==r).map(x=>({first:x.hs[0],last:x.hs[x.hs.length-1]}))}; };
  const fog=(hs,prof)=>{ const f=hs.filter(isFog); if(!f.length) return null; const vs=f.map(q=>q.vis).filter(v=>typeof v==='number'), mv=vs.length?Math.min(...vs):null;
    const lv=prof==='shore'||prof==='lake'?'info':(prof==='boat'&&mv!=null&&mv<C.fogRed)?'red':'amb';
    return {first:f[0],last:f[f.length-1],minVis:mv,lv,txt:mv==null?null:mv<200?'< 200 m':mv<500?'< 500 m':'< 1 km'}; };
  const squall=hs=>{ for(let i=0;i<hs.length;i++){ const q=hs[i]; if(q.gust==null||q.wind==null) continue; const gb=bft(q.gust), wb=bft(q.wind);
      if(gb>=4&&(gb-wb>=2||q.gust/Math.max(1,q.wind)>=1.5)) return {q,kind:'gust',gb,wb}; }
    for(let i=0;i+3<hs.length;i++){ const a=hs[i].pres, b=hs[i+3].pres; if(typeof a==='number'&&typeof b==='number'&&a-b>=3) return {q:hs[i],kind:'pres',drop:Math.round((a-b)*10)/10}; } return null; };
  /* wind chill (Environment Canada) με τον άνεμο + ταχύτητα σκάφους· μόνο ως εκτίμηση, για T ≤ 10 °C */
  const chill=(t,kn)=>{ const v=(kn+C.boatKn)*1.852; if(t==null||t>10||v<4.8) return null; const p=Math.pow(v,0.16); return Math.round(13.12+0.6215*t-11.37*p+0.3965*t*p); };
  const feel=hs=>{ const a=hs.filter(q=>typeof q.atp==='number'); if(!a.length) return null; let lo=a[0], hi=a[0]; a.forEach(q=>{ if(q.atp<lo.atp) lo=q; if(q.atp>hi.atp) hi=q; });
    return {lo,hi,cold:Math.round(lo.atp),hot:Math.round(hi.atp),move:chill(lo.temp,lo.wind||0)}; };
  return {C,bft,isRain,isStorm,isFog,lvl,runs,rain,storm,fog,squall,feel,chill};
})();
/* m-fc-fix #3 (16/12/2026): όνομα φάσης σελήνης. Πριν 8 ίσα κουτιά (floor(f·8+0.5)) → «Πρώτο τέταρτο» για ±1,8 μέρες (15/12 = αύξων μηνίσκος 35%, όχι πρώτο τέταρτο).
   Τώρα νέα/πρώτο τέταρτο/πανσέληνος/τελευταίο τέταρτο μόνο ±1 μέρα από τη στιγμή τους, αλλιώς μηνίσκος/αύξουσα/φθίνουσα. Μόνο για ονόματα/εικονίδια· τα στατιστικά μένουν ως έχουν. */
g.AlkyonMoonIdx=function(f){ f=((+f%1)+1)%1; const E=1/29.530588853; if(f<E||f>1-E) return 0; if(Math.abs(f-0.25)<E) return 2; if(Math.abs(f-0.5)<E) return 4; if(Math.abs(f-0.75)<E) return 6; return f<0.25?1:f<0.5?3:f<0.75?5:7; };   /* alert-s2: έξω από το PF, ώστε το PF να μείνει ίδιο με το golden master */
})(typeof self!=='undefined'?self:this);

globalThis.__ALKYON_PF = self.PF;
globalThis.__ALKYON_EL = {"african sailfin flyingfish": "Χελιδονόψαρο", "albacore": "Τονάκι", "ambush (hovering)": "Αναμονή", "american eel": "Χέλι", "angler (monkfish)": "Πεσκανδρίτσα", "annular seabream": "Σπάρος", "atlantic bluefin tuna": "Τόνος", "atlantic bonito": "Παλαμίδα", "atlantic chub mackerel": "Κολιός", "atlantic cod": "Μπακαλιάρος", "atlantic herring": "Ρέγγα", "atlantic horse mackerel": "Σαφρίδι", "atlantic mackerel": "Σκουμπρί", "atlantic pomfret": "Μπράμα", "atlantic salmon": "Σολομός", "axillary seabream": "Φατσούκλι", "banded dye-murex": "Μούρεξ", "big-scale sand smelt": "Αθερίνα", "bigfin reef squid": "Σουπιοκαλάμαρο", "black goby": "Γωβιός", "black scorpionfish": "Σκορπίνα", "black seabream": "Σκαθάρι", "black-bellied angler": "Πεσκαντρίτσα", "blackbelly rosefish": "Σκορπιός", "blackchin guitarfish": "Βιόλα", "blackspot seabream": "Μπαλάς", "blotched picarel": "Μένουλα", "blue runner": "Σούρος", "blue shark": "Γαλάζιος καρχαρίας", "blue swimmer crab": "Γαλάζιο καβούρι", "bluefish": "Λουφάρι", "bluespotted cornetfish": "Πιθκιαύλι", "bluestriped lizardfish": "Σκαρμός", "bogue": "Γόπα", "bottom fishing": "Βυθού", "bottom with bait": "Βυθού με δόλωμα", "bread": "ψωμί", "brown meagre": "Σιακός", "brown trout": "Πέστροφα", "butterfly blenny": "Σάλιαρος", "caramote prawn": "Γαρίδα", "cardinal fish": "Κρομμύδι", "chub mackerel": "Σκουμπρί", "comber": "Χάννος", "common carp": "Κυπρίνος", "common cuttlefish": "Σουπιά", "common dentex": "Συναγρίδα", "common dolphinfish": "Κυνηγός", "common eagle ray": "Πεζουνόψαρο", "common octopus": "Χταπόδι", "common pandora": "Λιθρίνι", "common smooth-hound": "Γαλέος", "common sole": "Γλώσσα", "common spiny lobster": "Καραβίδα", "common stingray": "Τρυγόνα", "curled picarel": "Μαρίδα αμερικάνα", "current / open water": "Ρεύμα / ανοιχτά", "cuttlefish": "Σουπιά", "damselfish": "Παπαθκιά", "date mussel": "Θαλάσσιος χουρμάς", "deep / bottom trolling": "Συρτή βυθού", "deep dive": "Βαθιά κατάδυση", "deep vertical": "Καθετή βαθιά", "dentex": "Συναγρίδα", "derbio": "Λιτσούι", "dogtooth grouper": "Ασπρόβλαχος", "dusky grouper": "Ροφός", "dusky spinefoot": "Σιγανός", "european anchovy": "Γαύρος", "european barracuda": "Λούτσος", "european conger": "Μουγκρί", "european eel": "Χέλι", "european flat oyster": "Στρείδι", "european flying squid": "Θράψαλο", "european hake": "Μερλούτσο", "european lobster": "Αστακός", "european perch": "Πέρκα", "european pilchard": "Σαρδέλα", "european seabass": "Λαβράκι / Λαυράκι", "european sprat": "Παπαλίνα", "european squid": "Καλαμάρι", "fishing": "Ψάρεμα", "flathead grey mullet": "Κέφαλος", "float fishing": "Με πλωτήρα", "flying gurnard": "Όρνιθα", "forkbeard": "Γάρος", "garfish": "Ζαργάνα", "gilthead seabream": "Τσιπούρα", "goldband goatfish": "Τουρκομπάρμπουνο", "goldblotch grouper": "Στήρα", "gray triggerfish": "Γουρουνόψαρο", "great mediterranean scallop": "Χτένι", "greater amberjack": "Μαγιάτικο", "greater weever": "Δρακαίνα", "grey triggerfish": "Γουρουνόψαρο", "harbour / pier": "Λιμάνι / μώλος", "hardyhead silverside": "Αθερίνα", "holes and ledges": "Τρύπες και φωλιές", "horse mackerel": "Σαυρίδι", "japanese eel": "Χέλι", "john dory": "Χριστόψαρο", "ledge / drop-off": "Ταμπλά / κατωφλι", "leerfish": "Λίτσα", "lesser spotted dogfish": "Σκυλοψαράκι", "limpet": "Πεταλίδα", "live bait": "Ζωντανό δόλωμα", "live baitfish": "Ζωντανό ψαράκι", "live sardine": "ζωντανή σαρδέλα", "live shrimp": "ζωντανή γαρίδα", "live squid": "ζωντανό καλαμάρι", "live squid / cuttlefish": "Ζωντανό καλαμάρι / σουπιά", "longspine spinefish": "Ξιφιούδι", "map point": "Σημείο χάρτη", "marbled electric ray": "Νάρκη", "marbled spinefoot": "Κουρκούνα άσπρη", "mediterranean horse mackerel": "Σαφρίδι", "mediterranean moray": "Σμέρνα", "mediterranean mussel": "Μύδι", "mediterranean parrotfish": "Σκάρος", "mediterranean slipper lobster": "Αρκούδα", "mediterranean spearfish": "Ζαργάνα", "mediterranean triton": "Τρίτωνας", "mottled grouper": "Πίγγα", "musky octopus": "Μοσχιός", "my location": "Η θέση μου", "narrow-barred spanish mackerel": "Μάκερελ", "nile tilapia": "Τιλάπια", "noble pen shell": "Πίνα", "northern pike": "Λούτσος", "octopus": "χταπόδι", "oilfish": "Τσιρίτζι", "other": "Άλλο", "painted comber": "Πέρκα", "parrotfish": "Σκάρος", "peacock wrasse": "Χειλού", "pearly razorfish": "Ποντικός", "picarel": "Μαρίδα", "pilotfish": "Πιλότος", "pink dentex": "Φαγκρί κορωνάτο", "point": "Σημείο", "point from the logbook": "Σημείο από το Ημερολόγιο", "rainbow wrasse": "Γύλος", "red bandfish": "Κορδέλα", "red lionfish": "Λεοντόψαρο", "red mullet": "Κουτσομούρα", "red porgy": "Φαγκρί", "red scorpionfish": "Σκορπίνα", "red soldier fish": "Ρώσσος", "rocks / reef": "Βράχια / ύφαλος", "roughtail stingray": "Βατί", "round herring": "Στρογγυλόρεγγα", "round sardinella": "Φρίσσα", "saddled seabream": "Μελανούρι", "salema porgy": "Σάλπα", "sand": "Άμμος", "sardine": "σαρδέλα", "scorpionfish": "Σκορπίνα", "searching / roaming": "Περιπλάνηση", "shallow vertical": "Καθετή ρηχή", "sharpsnout seabream": "Ούγενα", "shi drum": "Μυλοκόπι", "shore bottom fishing": "Βυθού από στεριά", "shore float fishing": "Με πλωτήρα από στεριά", "shore spinning": "Spinning από στεριά", "shortnose greeneye": "Γουρλομάτης", "shrimp": "γαρίδα", "silver-cheeked toadfish": "Λαγοκέφαλος", "spiny dogfish": "Σκυλόψαρο", "spiny spider crab": "Αράχνη (καβούρι)", "spot": "Σημείο", "squid": "καλαμάρι", "squid jigging": "Καλαμαριέρα", "stargazer": "Λύχνος", "streaked gurnard": "Καπόνι", "striped red mullet": "Μπαρμπούνι", "striped seabream": "Μουρμούρα", "surface trolling": "Συρτή αφρού", "swallowtail seaperch": "Κοκκινόχαννος", "swordfish": "Ξιφίας", "thornback ray": "Ράζα", "trolling": "Τρόλινγκ", "turbot": "Καλκάνι", "two-banded seabream": "Χαρατζίδα", "vanikoro sweeper": "Φατσούι", "warty crab": "Καβούρι πέτρας", "warty venus": "Αχιβάδα", "wels catfish": "Γουλιανός", "white grouper": "Σφυρίδα", "white seabream": "Σαργός", "white trevally": "Καραγκίδα", "worm": "σκουλήκι", "wreck": "Ναυάγιο", "wreckfish": "Κολαούζος", "zebra seabream": "Σορκός φαραώ"};
// ---- ειδοποιήσεις (από το edge-handler.ts) ----
let fcmTok = '', fcmExp = 0;
function fcmSA() { try { const s = (Deno.env.get('FCM_SERVICE_ACCOUNT') || '').trim(); const j = s ? JSON.parse(s) : null; return j && j.client_email && j.private_key && j.project_id ? j : null; } catch (e) { return null; } }
function b64u(b) { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function fcmAccess(sa) {
  if (fcmTok && Date.now() < fcmExp - 120000) return fcmTok;
  const now = Math.floor(Date.now() / 1000), te = new TextEncoder();
  const head = b64u(te.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = b64u(te.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
  const pem = String(sa.private_key).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, te.encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + claim + '.' + b64u(sig) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('FCM auth ' + r.status + ' ' + (j.error_description || j.error || ''));
  fcmTok = j.access_token; fcmExp = Date.now() + (j.expires_in || 3600) * 1000; return fcmTok;
}
async function fcmSend(sa, token, payload, ttl) {
  let p = {}; try { p = typeof payload === 'string' ? JSON.parse(payload) : (payload || {}); } catch (e) { p = { body: String(payload) }; }
  const data = {}; for (const k of Object.keys(p)) { const v = p[k]; if (v == null) continue; data[k] = typeof v === 'string' ? v : JSON.stringify(v); }
  const tag = p.tag ? String(p.tag).slice(0, 60) : undefined;
  const msg = { message: { token, notification: { title: String(p.title || 'Alkyon').slice(0, 200), body: String(p.body || '').slice(0, 1000) }, data,
    android: { priority: 'HIGH', ttl: Math.max(60, Math.min(2419200, Math.round(ttl || 86400))) + 's', notification: { channel_id: 'alkyon', icon: 'ic_stat_alkyon', color: '#FF7A4D', sound: 'default', tag } } } };
  const r = await fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', { method: 'POST', headers: { Authorization: 'Bearer ' + await fcmAccess(sa), 'Content-Type': 'application/json' }, body: JSON.stringify(msg) });
  if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error('FCM ' + r.status + ' ' + t.slice(0, 200)); e.statusCode = (r.status === 404 || /UNREGISTERED|registration-token-not-registered/i.test(t)) ? 410 : r.status; e.body = t; throw e; }
  return { statusCode: 200 };
}
/* 1.13.0: ειδοποιήσεις στο iPhone/iPad κατευθείαν μέσω Apple Push Notification service (APNs, HTTP/2, κλειδί .p8 με JWT ES256).
   Η εφαρμογή iOS γράφει {endpoint:'apns:…', apns:'<device token hex>', apns_env:'production'|'sandbox'}.
   Secrets: APNS_KEY_P8 (όλο το .p8), APNS_KEY_ID, APNS_TEAM_ID· προαιρετικά APNS_TOPIC (αλλιώς com.alkyonfishing.app). */
let apnsJwt = '', apnsAt = 0;
function apnsCfg() { const k = (Deno.env.get('APNS_KEY_P8') || '').trim(), id = (Deno.env.get('APNS_KEY_ID') || '').trim(), team = (Deno.env.get('APNS_TEAM_ID') || '').trim();
  return k && id && team ? { k, id, team, topic: (Deno.env.get('APNS_TOPIC') || 'com.alkyonfishing.app').trim() } : null; }
async function apnsToken(c) {
  if (apnsJwt && Date.now() - apnsAt < 45 * 60000) return apnsJwt;   /* η Apple δέχεται το ίδιο token 20′–60′ */
  const te = new TextEncoder(), now = Math.floor(Date.now() / 1000);
  const head = b64u(te.encode(JSON.stringify({ alg: 'ES256', kid: c.id }))), claim = b64u(te.encode(JSON.stringify({ iss: c.team, iat: now })));
  const pem = c.k.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), ch => ch.charCodeAt(0)), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head + '.' + claim));   /* r||s, όπως θέλει το JWT */
  apnsJwt = head + '.' + claim + '.' + b64u(sig); apnsAt = Date.now(); return apnsJwt;
}
async function apnsSend(c, sub, payload, ttl) {
  let p = {}; try { p = typeof payload === 'string' ? JSON.parse(payload) : (payload || {}); } catch (e) { p = { body: String(payload) }; }
  const body = Object.assign({}, p, { aps: { alert: { title: String(p.title || 'Alkyon').slice(0, 200), body: String(p.body || '').slice(0, 1000) }, sound: 'default', 'thread-id': p.tag ? String(p.tag).slice(0, 60) : undefined } });
  const host = sub.apns_env === 'sandbox' ? 'api.sandbox.push.apple.com' : 'api.push.apple.com';
  const exp = Math.floor(Date.now() / 1000) + Math.max(60, Math.min(2419200, Math.round(ttl || 86400)));
  const h = { authorization: 'bearer ' + await apnsToken(c), 'apns-topic': c.topic, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(exp), 'content-type': 'application/json' };
  if (p.tag) h['apns-collapse-id'] = String(p.tag).slice(0, 60);
  const r = await fetch('https://' + host + '/3/device/' + encodeURIComponent(String(sub.apns)), { method: 'POST', headers: h, body: JSON.stringify(body) });
  if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error('APNs ' + r.status + ' ' + t.slice(0, 200)); e.statusCode = (r.status === 410 || /BadDeviceToken|Unregistered|DeviceTokenNotForTopic/.test(t)) ? 410 : r.status; e.body = t; throw e; }
  return { statusCode: 200 };
}
function pushx(wp) {
  return { sendNotification: async (sub, payload, opts) => {
    if (sub && sub.apns) { const c = apnsCfg(); if (!c) { const e = new Error('APNS secrets missing'); e.statusCode = 500; throw e; } return apnsSend(c, sub, payload, opts && opts.TTL); }
    if (sub && sub.fcm) { const sa = fcmSA(); if (!sa) { const e = new Error('FCM_SERVICE_ACCOUNT missing'); e.statusCode = 500; throw e; } return fcmSend(sa, String(sub.fcm), payload, opts && opts.TTL); }
    if (!wp) { const e = new Error('VAPID secrets missing'); e.statusCode = 500; throw e; }
    return wp.sendNotification(sub, payload, opts);
  } };
}
const __wpLazy = { sendNotification: async (sub, payload, opts) => {
  const V = (k) => (Deno.env.get(k) || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (!V('VAPID_PUBLIC') || !V('VAPID_PRIVATE')) { const e = new Error('VAPID secrets missing'); e.statusCode = 500; throw e; }
  const wp = (await import('npm:web-push@3.6.7')).default; if (!globalThis.__wpSet) { wp.setVapidDetails('https://dinospapani.github.io/Alkyon/', V('VAPID_PUBLIC'), V('VAPID_PRIVATE')); globalThis.__wpSet = 1; }
  return wp.sendNotification(sub, payload, opts); } };
globalThis.__ALKYON_PUSH = pushx(__wpLazy);
// ---- watch-index.ts ----
// Supabase Edge Function «watch» (v31z552, v31z553): η εφαρμογή Alkyon στο ρολόι Garmin.
//   GET  /functions/v1/watch?lat=34.9&lon=32.4[&code=ABC123]  → σύντομη πρόγνωση (ίδιος βαθμός με την εφαρμογή, από το forecast.js)
//   POST /functions/v1/watch  {code, t, lat, lon, kind:'fish'|'miss'|'pest', n, trip}  → γράφει το ψάρι στο Ημερολόγιο του χρήστη
//   GET  /functions/v1/watch?grid=1&lat=..&lon=..[&code=..]  → 1.9.72: χάρτης βυθού γύρω από το σημείο (συρτή βυθού στο ρολόι)
//   POST /functions/v1/watch  {code, kind:'undo'|'upd', cid[, miss, sp]}  → 1.9.75: αναίρεση/αλλαγή ψαριού από το ρολόι
//   POST /functions/v1/watch  {code, kind:'trip', ts, te, tz, tid, n, pts:[[lat,lon,ts],…]}  → 1.1.0: έξοδος από το ρολόι
//   POST /functions/v1/watch  {code, kind:'lure', ts, act:'next'}  → watch-lure (29/11/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): «Άλλαξα» από το ρολόι, ιδιωτική εγγραφή kind 'wact' που την περνά το κινητό στην έξοδο και τη σβήνει
//   POST /functions/v1/watch  {code, kind:'tstart', tid, ts}  → trip-one (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): έξοδος ξεκίνησε στο ρολόι → ιδιωτική εγγραφή kind 'wlive' (id 'main'), για να την ξεκινήσει και το κινητό
//   GET  …&code=…  → και pt:{id, s} (trip-one): η ενεργή έξοδος του κινητού (alkyon-trip-live), για να μπει το ρολόι στην ίδια έξοδο
//   GET  …&code=…  → και pe:{id} (watch-sync): η έξοδος του κινητού που τελείωσε (12 ώρες), για να σταματήσει και το ρολόι
//   POST /functions/v1/watch  {code, kind:'baro', pts:[[ts,hPa],…], lat, lon, dev}  (alt αγνοείται, watch-baro-j 9/12) → garmin-baro (6/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): ιστορικό βαρομέτρου του ρολογιού (ένα σημείο/15′), ιδιωτική εγγραφή kind 'wbaro' (48 ώρες)
//   GET  …&code=…&lite=1  → garmin-baro: μόνο ό,τι χρειάζεται η έξοδος (pt, pe, lw, ua), χωρίς πρόγνωση· το Garmin ρωτά κάθε ~60″ όσο τρέχει έξοδος
//   GET  …&code=…  → και ua: οι 4 πρώτοι χαρακτήρες του λογαριασμού (garmin-baro), για να φαίνεται στο ρολόι σε ποιον λογαριασμό γράφει
//   GET  …&code=…  → και lw:{n, s, x} (τι είναι στο νερό, πρόταση, επόμενο) από τις ρυθμίσεις του κινητού (alkyon-lure-watch), μόνο για τον ίδιο χρήστη
// Τα ρολόγια Apple Watch και Wear OS χρησιμοποιούν την ίδια function και στέλνουν επιπλέον dev = 'applewatch' | 'wearos'.
// Το «code» είναι ο κωδικός σύνδεσης ρολογιού (Προφίλ › Ρολόι Garmin στην εφαρμογή, πίνακας watch_links, βλ. watch-link.sql).
// Χρειάζεται: Verify JWT = off. Τα SUPABASE_URL και SUPABASE_SERVICE_ROLE_KEY υπάρχουν ήδη σε κάθε Edge Function.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const J = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache, ...CORS } });
/* 1.14.83 (P0.5): ο κώδικας της πρόγνωσης (forecast.js) και τα ελληνικά ονόματα ειδών μπαίνουν στη function κατά το χτίσιμο
   (build_edge.py → watch-edge-index.ts). Τίποτα δεν κατεβαίνει πια από το GitHub την ώρα που τρέχει. */
const mem = { pf: null, pfAt: 0, fc: new Map(), codes: new Map(), el: null, elAt: 0 };
/* 1.10.10: ελληνικά ονόματα για είδη που γράφτηκαν στα αγγλικά (ίδιος πίνακας με την εφαρμογή, v4/data-el.js) */
export async function elNames(F, now) { return globalThis.__ALKYON_EL || {}; }
export function elName(M, n) { const s = String(n || ''); if (!/[A-Za-z]{3}/.test(s)) return s; const k = s.trim().toLowerCase(), v = M[k];
  if (v) return /^[A-Z]/.test(s.trim()) ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  const g = k.match(/^(longline|net|pot|trap) (\d+)$/); return g ? ({ longline: 'Παραγάδι', net: 'Δίχτυ', pot: 'Κλουβί', trap: 'Κλουβί' })[g[1]] + ' ' + g[2] : s; }
const env = (k) => (typeof Deno !== 'undefined' ? Deno.env.get(k) : (globalThis.process && process.env[k])) || '';
/* κωδικός εξόδου/ψαριού: γράμματα, αριθμοί και «-» (trip-one: οι έξοδοι του κινητού είναι «trip-…») */
export const tripId = (v) => String(v || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 32);

export async function loadPF(F = fetch, now = Date.now()) {
  if (globalThis.__ALKYON_PF) return globalThis.__ALKYON_PF;
  throw new Error('forecast bundle missing (deploy watch-edge-index.ts from build_edge.py)');
}
/* 1.14.87 (P1.3a) · 1.14.88: οι ρυθμίσεις του χρήστη (προφίλ ψαρέματος, είδος-στόχος, όρια) με τον ΕΝΑ κανόνα PF.userPrefs. Η ίδια συνάρτηση δίνει
   το προφίλ και στις καταγραφές που γράφει το ρολόι (έξοδος, ψάρι, εργαλείο), ώστε να μη γράφονται πάντα ως «σκάφος». Αν κάτι αποτύχει: κενά (σκάφος). */
/* m-watch-bestthr (Ε10.6, Dinos 24/12/2026 18:21): το όριο «Καλή μέρα» του κινητού (push_subs.threshold, η πιο πρόσφατα ενημερωμένη γραμμή, όπως στις
   ειδοποιήσεις του κινητού) για την ειδοποίηση «καλύτερη ώρα σε λίγο» του ρολογιού. out.ps = 1 μόνο όταν η ανάγνωση πέτυχε· out.row = υπάρχει γραμμή. */
export function athOf(o) {
  if (!o || !o.ps) return undefined;                 // η ανάγνωση απέτυχε: κανένα ath, το ρολόι κρατά το τελευταίο που ξέρει
  if (!o.row) return 0;                              // καμία γραμμή (ειδοποιήσεις κινητού κλειστές ή ποτέ ανοιχτές): 0 = «κανένα», το ρολόι πάει στο 56
  const A = globalThis.AlkyonScore; let t = NaN;
  try { t = A && A.alertThr ? +A.alertThr(o.thr) : +o.thr; } catch (e) {}
  if (!Number.isFinite(t)) return undefined;
  if (!(A && A.alertThr) && (t < 50 || t > 62)) return undefined;   // χωρίς τον κανόνα μετατροπής δεν μαντεύουμε
  return Math.max(50, Math.min(62, Math.round(t)));                  // όπως θα ειδοποιούσε το κινητό, μέσα στα όρια της επιλογής του
}
/* m-watch-quiet (Μ10.22, Dinos 24/12/2026 22:09): ο διακόπτης «Ησυχία τη νύχτα» του κινητού (places[].quiet της ίδιας, πιο πρόσφατης γραμμής push_subs,
   ίδιος κανόνας με το safety-job: κλειστή όταν κάποια τοποθεσία γράφει 'off') για τις ειδοποιήσεις παρασκηνίου του ρολογιού.
   0 = κλειστή · 1 = ανοιχτή, και όταν δεν υπάρχει γραμμή · undefined = η ανάγνωση απέτυχε (το ρολόι κρατά ό,τι ήξερε· άγνωστο = ανοιχτή). */
export function aqOf(o) {
  if (!o || !o.qs) return undefined;
  if (!o.qrow) return 1;
  return o.q ? 0 : 1;
}
const quietSeen = (out, a) => { if (!Array.isArray(a)) return; out.qs = 1; out.qrow = a.length > 0; out.q = !!(a[0] && Array.isArray(a[0].places) && a[0].places.find((p) => p && p.quiet === 'off')); };
async function prefsOf(F, us, PF, out = null) {
  let up = { prof: null, sp: null, limits: null };
  if (!us || !PF || !PF.userPrefs) return up;
  try { const jj = async (pth) => { const r = await sb(F, pth); if (out && pth.indexOf('push_subs?') === 0) { if (!r.ok) { /* αν η στήλη threshold δεν διαβάζεται, τα όρια του χρήστη (places) δεν χάνονται: ξανά χωρίς αυτήν */ const r2 = await sb(F, pth.replace('select=places,threshold,updated_at', 'select=places,updated_at')); const a2 = r2.ok ? await r2.json() : []; if (r2.ok) quietSeen(out, a2); return a2; } const a = await r.json(); quietSeen(out, a); if (Array.isArray(a)) { out.ps = 1; out.row = a.length > 0; out.thr = a[0] ? a[0].threshold : null; } return a; } return r.ok ? await r.json() : []; };
    const [st, ps, lr] = await Promise.all([jj('records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=data&limit=1').catch(() => []), jj('push_subs?user_id=eq.' + us.user_id + '&select=places,threshold,updated_at&order=updated_at.desc.nullslast&limit=1').catch(() => []), jj('records?user_id=eq.' + us.user_id + '&kind=in.(trips,bites)&deleted=eq.false&select=p:data->>prof,s:data->>src&order=updated_at.desc&limit=8').catch(() => [])]);
    up = PF.userPrefs({ places: (ps && ps[0] && ps[0].places) || [], settings: st && st[0] && st[0].data, lastProf: ((lr || []).find((x) => x && x.p && x.s !== 'watch') || {}).p || null }); } catch (e) {}
  return up;
}
/* watch-pos-f: η τελευταία θέση του κινητού ΤΟΥ ΙΔΙΟΥ λογαριασμού (ιδιωτική εγγραφή ppos, τη γράφει η εφαρμογή ανά ~10′ όταν υπάρχει ρολόι). ≤ 2 ώρες αλλιώς null. */
export async function phonePos(F, us, now) { if (!us || !us.user_id) return null;
  try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.ppos&id=eq.main&deleted=eq.false&select=data&limit=1'); const a = r.ok ? await r.json() : []; const d = a && a[0] && a[0].data;
    if (!d || !Number.isFinite(+d.lat) || !Number.isFinite(+d.lon) || Math.abs(+d.lat) > 90 || Math.abs(+d.lon) > 180 || !(+d.t > now - 2 * 3600e3) || +d.t > now + 600e3) return null;
    return { lat: +d.lat, lon: +d.lon, t: +d.t }; } catch (e) { return null; } }
async function sb(F, path, opt = {}) {
  const url = env('SUPABASE_URL'), key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('service key');
  const r = await F(url + '/rest/v1/' + path, { ...opt, headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  return r;
}
/* 1.14.83 (P0.5): κωδικοί ρολογιού με λήξη (180 μέρες χωρίς χρήση· κάθε χρήση την ανανεώνει), ανάκληση (revoked_at ή διαγραφή από την εφαρμογή)
   και όριο αποτυχημένων προσπαθειών: από την ίδια IP έως 20 λάθος κωδικούς ανά 15′, μετά 429. Η μνήμη κρατά έναν σωστό κωδικό έως 60″,
   οπότε μια αποσύνδεση ρολογιού ισχύει μέσα σε ένα λεπτό. */
export const WATCH_TTL_DAYS = 180, FAIL_MAX = 20, FAIL_WIN_MS = 15 * 60e3, CODE_CACHE_MS = 60e3;
export function normCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export async function rateLimited(F, ip, now = Date.now()) {
  if (!ip) return false;
  try { const r = await sb(F, 'watch_auth_fail?select=at&ip=eq.' + encodeURIComponent(ip) + '&at=gt.' + encodeURIComponent(new Date(now - FAIL_WIN_MS).toISOString()) + '&limit=' + FAIL_MAX);
    if (!r.ok) return false; const a = await r.json(); return Array.isArray(a) && a.length >= FAIL_MAX; } catch (e) { return false; }
}
export async function userOf(F, code, now = Date.now(), ip = '') {
  code = normCode(code); if (code.length < 6) return null;
  const c = mem.codes.get(code); if (c && c.v && now - c.at < CODE_CACHE_MS) return c.v;
  if (await rateLimited(F, ip, now)) return { limited: true };
  const nowIso = new Date(now).toISOString();
  const r = await sb(F, 'watch_links?select=user_id,lang,last_used_at&code=eq.' + code + '&revoked_at=is.null&or=' + encodeURIComponent('(expires_at.is.null,expires_at.gt.' + nowIso + ')') + '&limit=1'); if (!r.ok) return null;
  const a = await r.json(); const v = a && a[0] ? { user_id: a[0].user_id, lang: a[0].lang } : null;
  if (!v) { mem.codes.delete(code); if (ip) sb(F, 'watch_auth_fail', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ ip, at: nowIso }]) }).catch(() => {}); return null; }
  mem.codes.set(code, { at: now, v });
  /* ανανέωση λήξης το πολύ μία φορά την ώρα */
  const lu = a[0].last_used_at ? Date.parse(a[0].last_used_at) : 0;
  if (!(now - lu < 3600e3)) sb(F, 'watch_links?code=eq.' + code, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ last_used_at: nowIso, expires_at: new Date(now + WATCH_TTL_DAYS * 864e5).toISOString() }) }).catch(() => {});
  return v;
}
/* 27/11/2026: κλήσεις στο Open-Meteo με όριο 5″ ανά προσπάθεια και μία ξαναδοκιμή (νέα σύνδεση). Όταν η function τρέχει στις ΗΠΑ (us-west-2),
   η κλήση καιρού κάποιες φορές κολλούσε ως το όριο των 12″ του forecast.js → 502. Το εξωτερικό όριο (12″) του forecast.js μένει και ισχύει πάντα.
   Μόνο για open-meteo.com· όλες οι άλλες κλήσεις (βάση, EMODnet) περνούν όπως πριν. */
export const OM_TRY_MS = [5000, 5000];
export function omFetch(F, log = null) {
  return async (url, opt = {}) => {
    if (!/open-meteo\.com/.test(String(url))) return F(url, opt);
    const outer = opt && opt.signal; let last = null;
    for (let i = 0; i < OM_TRY_MS.length; i++) {
      if (outer && outer.aborted) break;
      const ac = new AbortController(), t0 = Date.now(), stop = () => ac.abort();
      if (outer) outer.addEventListener('abort', stop, { once: true });
      const tm = setTimeout(stop, OM_TRY_MS[i]);
      try { const r = await F(url, { ...opt, signal: ac.signal }); clearTimeout(tm); if (outer) outer.removeEventListener('abort', stop); return r; }
      catch (e) { clearTimeout(tm); if (outer) outer.removeEventListener('abort', stop); last = e; if (log) log(i + 1, Date.now() - t0, e); }
    }
    throw last || new Error('aborted');
  };
}
/* 27/11/2026: τελευταία καλή πρόγνωση ανά θέση (έως 6 ώρες), για όταν αποτύχει η κλήση καιρού: το ρολόι παίρνει αυτήν (st: 1) αντί για σφάλμα. */
export const STALE_MS = 6 * 3600e3;
/* 27/11/2026: η function τρέχει πάντα δίπλα στη βάση (eu-west-1). Το Supabase την εκτελεί στην περιοχή πιο κοντά στο ρολόι· από τις δυτικές ΗΠΑ
   η κλήση καιρού κολλούσε (51 σφάλματα σε 84 αιτήματα), από την Ευρώπη 0 σε 221. Όταν ένα αίτημα φτάνει σε άλλη περιοχή, προωθείται στην eu-west-1
   (Regional Invocations: forceFunctionRegion + x-region). Αν η προώθηση αποτύχει γρήγορα (ή είναι GET), εξυπηρετείται τοπικά όπως πριν.
   Η διεύθυνση του ρολογιού περνά με υπογραφή (x-alk-ip + x-alk-fwd), ώστε το όριο λάθος κωδικών να μετρά το ρολόι και όχι τον server. */
export const HOME_REGION = 'eu-west-1';
async function fwdKey() {
  const k = env('SUPABASE_SERVICE_ROLE_KEY'); if (!k) return '';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('alk-watch-fwd:' + k));
  return Array.from(new Uint8Array(h)).slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
const rawIp = (req) => String(req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0] || '').trim().slice(0, 64);
export async function ipOfReq(req) {
  const f = req.headers.get('x-alk-fwd'), k = f ? await fwdKey() : '';
  if (f && k && f === k && req.headers.get('x-alk-ip')) return String(req.headers.get('x-alk-ip')).trim().slice(0, 64);
  return rawIp(req);
}
export async function regionProxy(req, F, region = env('SB_REGION'), now = Date.now) {
  if (!region || region === HOME_REGION || req.method === 'OPTIONS' || req.headers.get('x-alk-fwd')) return null;
  const base = env('SUPABASE_URL'), key = await fwdKey(); if (!base || !key) return null;
  const u = new URL(req.url), t = new URL(base.replace(/\/$/, '') + '/functions/v1/watch' + u.search); t.searchParams.set('forceFunctionRegion', HOME_REGION);
  const h = { 'x-region': HOME_REGION, 'x-alk-fwd': key, 'x-alk-ip': rawIp(req) };
  for (const k of ['content-type', 'apikey', 'authorization']) { const v = req.headers.get(k); if (v) h[k] = v; }
  const body = req.method === 'POST' ? await req.clone().text() : undefined;
  const t0 = now();
  try {
    const r = await F(t.toString(), { method: req.method, headers: h, body, signal: tmo(11000) });
    if (r.status >= 500 && req.method === 'GET') { try { console.log('watch fwd ' + region + ' → ' + r.status + ', local'); } catch (x) {} return null; }
    const out = { ...CORS, 'Content-Type': r.headers.get('content-type') || 'application/json', 'x-alk-via': region };
    const cc = r.headers.get('cache-control'); if (cc) out['Cache-Control'] = cc;
    return new Response(await r.arrayBuffer(), { status: r.status, headers: out });
  } catch (e) {
    try { console.log('watch fwd fail ' + region + ' ' + (now() - t0) + 'ms ' + String(e && e.message || e).slice(0, 60)); } catch (x) {}
    /* GET: πάντα τοπικά. POST: τοπικά μόνο αν απέτυχε γρήγορα (δεν έφτασε), αλλιώς 504 ώστε να μη γραφτεί δύο φορές */
    if (req.method === 'GET' || now() - t0 < 2500) return null;
    return J({ ok: 0, err: 'fwd' }, 504);
  }
}
const DAYS_EL = ['Κυρ', 'Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'], DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const bft = (kn) => kn == null ? null : [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].findIndex(x => kn < x) === -1 ? 12 : [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].findIndex(x => kn < x);
const r1 = (x) => x == null ? null : Math.round(x * 10) / 10;
/* σύντομη μορφή για το ρολόι (μικρή μνήμη): ως 6 μέρες + οι επόμενες 12 ώρες + πίεση */
export function compact(PF, fc, en, lat = null, lon = null) {
  const now = fc.nowLocal.slice(0, 13) + ':00', today = fc.nowLocal.slice(0, 10);
  const days = fc.days.filter(d => d.date >= today).slice(0, 6).map(d => {
    const dt = new Date(d.date + 'T12:00:00Z');
    return { n: d.date === today ? (en ? 'Today' : 'Σήμερα') : (en ? DAYS_EN : DAYS_EL)[dt.getUTCDay()] + ' ' + dt.getUTCDate(), s: d.safe ? d.best : null,
      w: d.safe && d.win ? String(d.win.s).padStart(2, '0') + '-' + String((d.win.e + 1) % 24).padStart(2, '0') : '', b: bft(d.wx && d.wx.windMax != null ? d.wx.windMax : d.avgWind), v: r1(d.wx && d.wx.waveMax != null ? d.wx.waveMax : d.avgWave), x: d.safe ? 0 : 1 };
  });
  const hrs = []; fc.days.forEach(d => d.hours.forEach(h => { if (h.t >= now && hrs.length < 12) hrs.push({ h: h.hr, s: h.score != null ? Math.round(h.score) : null, b: bft(h.wind), v: r1(h.wave), p: h.pres != null ? r1(h.pres) : null }); }));   // 1.2.0: με ένα δεκαδικό, για ομαλό γράφημα στο ρολόι
  let pr = null; try { const ev = PF.pressureEvent(fc); if (ev) pr = { d: r1(ev.d), h: ev.hours, t: ev.t.slice(11, 16), from: Math.round(ev.from), to: Math.round(ev.to) }; } catch (e) {}
  const cur = hrs[0] || {};
  /* 1.2.0: σημερινές 24 ώρες για το δαχτυλίδι του ρολογιού: βαθμός ανά ώρα (-1 = όχι ασφαλής), ανατολή/δύση σε λεπτά από τα μεσάνυχτα, καλύτερο παράθυρο */
  let td = null; const d0 = fc.days.find(d => d.date === today);
  if (d0) { const h = new Array(24).fill(-1); d0.hours.forEach(x => { if (x.hr >= 0 && x.hr < 24) h[x.hr] = x.safe && x.score != null ? Math.round(x.score) : -1; });
    td = { h, r: d0.rise != null ? Math.round(d0.rise) : null, st: d0.set != null ? Math.round(d0.set) : null, ws: d0.safe && d0.win ? d0.win.s : null, we: d0.safe && d0.win ? d0.win.e : null };
    /* 1.2.2: ηλιοσεληνιακές περίοδοι σήμερα (κέντρο, λεπτά από τα μεσάνυχτα): ma = κύριες, mi = δευτερεύουσες */
    try { if (lat != null && lon != null && PF.sunMoon) { const sm = PF.sunMoon(today, lat, lon, Number.isFinite(+fc.tz) ? +fc.tz : 120), inDay = (m) => m >= 0 && m < 1440;
      td.ma = (sm.maj || []).filter(inDay).map(Math.round); td.mi = (sm.min || []).filter(inDay).map(Math.round); } } catch (e) {} }
  /* 1.9.92: αύριο, για το δαχτυλίδι του ρολογιού όταν σήμερα δεν βγαίνει (ή πέρασε): ίδια μορφή με το td, χωρίς ηλιοσεληνιακά */
  let t2 = null; try { const d1 = fc.days.find(d => d.date > today);
    if (d1) { const h = new Array(24).fill(-1); d1.hours.forEach(x => { if (x.hr >= 0 && x.hr < 24) h[x.hr] = x.safe && x.score != null ? Math.round(x.score) : -1; });
      t2 = { h, r: d1.rise != null ? Math.round(d1.rise) : null, st: d1.set != null ? Math.round(d1.set) : null, ws: d1.safe && d1.win ? d1.win.s : null, we: d1.safe && d1.win ? d1.win.e : null }; } } catch (e) {}
  /* 1.2.2: επόμενο καλό παράθυρο (σήμερα ή αύριο) για την ειδοποίηση «σε 30′» στο ρολόι: ts σε δευτερόλεπτα UTC */
  let bw = null; try { const tz = Number.isFinite(+fc.tz) ? +fc.tz : 120, nowS = Date.now() / 1000;
    for (const d of fc.days.filter(x => x.date >= today).slice(0, 2)) { if (!d.safe || !d.win) continue; const ts = Math.round((Date.parse(d.date + 'T' + String(d.win.s).padStart(2, '0') + ':00:00Z') - tz * 60000) / 1000);
      if (ts > nowS) { bw = { ts, s: Math.round(d.best), w: String(d.win.s).padStart(2, '0') + '-' + String((d.win.e + 1) % 24).padStart(2, '0') }; break; } } } catch (e) {}
  /* 1.9.69: καλαμάρι για τη σελίδα του ρολογιού: il = φωτισμός φεγγαριού %, nd = μέρες ως τη νέα σελήνη, dk = σκοτάδι απόψε [αρχή, τέλος σε λεπτά, 1 = ως το πρωί],
     ev = τα καλύτερα βράδια γύρω από τη νέα σελήνη (έως 3: όνομα μέρας, ώρα, βαθμός) */
  let sq = null; try { const tz = Number.isFinite(+fc.tz) ? +fc.tz : 120, nowMs = Date.now(), nm = PF.nextMoon ? PF.nextMoon(nowMs) : {}, il = PF.moonPhase ? Math.round(PF.moonPhase(nowMs).illum * 100) : null;
    const d0 = fc.days.find(d => d.date === today); let dk = null;
    if (d0 && lat != null && PF.darkWin) { const w = PF.darkWin(today, d0.set, d0.rise, lat, lon, tz); if (w) dk = [Math.round(w.s), Math.round(w.e), w.why === 'dawn' ? 1 : 0]; }
    const dn = (date) => { if (date === today) return en ? 'Today' : 'Σήμερα'; const dt = new Date(date + 'T12:00:00Z'); return (en ? DAYS_EN : DAYS_EL)[dt.getUTCDay()] + ' ' + dt.getUTCDate(); };
    const nwNear = (PF.nextMoon(nowMs - 3.5 * 864e5) || {}).nw;   // 1.9.70: η νέα σελήνη που πέρασε ως 3,5 μέρες πριν (όπως στην εφαρμογή), όχι η επόμενη του μήνα
    const ev = PF.squidEves ? PF.squidEves(fc.days.filter(d => d.date >= today), nwNear, { now: fc.nowLocal.slice(0, 13) + ':00', lat, lon, tz }).slice(0, 3).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map(e => ({ n: dn(e.date), h: e.hr, s: Math.round(e.score), ss: e.set != null ? Math.round(e.set) : null })) : [];   // 1.9.70: ss = δύση (λεπτά)
    /* αν η νέα σελήνη πέρασε τις τελευταίες 4 μέρες, nd < 0 («πριν 2 μέρες»): είναι ακόμα καλή περίοδος */
    let nd = nm.nw ? (nm.nw - nowMs) / 864e5 : null; try { const pm = PF.nextMoon(nowMs - 4 * 864e5).nw; if (pm && pm <= nowMs) nd = -(nowMs - pm) / 864e5; } catch (e) {}
    /* 1.9.70: wx = 1 όταν το φεγγάρι μεγαλώνει (αύξουσα), για τη φάση και το σχέδιο στο ρολόι */
    let wx = null; try { if (nd != null) wx = nd < 0 || nd > 14.8 ? 1 : 0; } catch (e) {}
    sq = { il, nd: nd == null ? null : Math.round(nd * 10) / 10, dk, ev, wx }; } catch (e) {}
  /* 1.10.9: για τη σελίδα «Έξοδος» του ρολογιού: θερμοκρασία νερού (wt) και αλλαγή πίεσης στις τελευταίες 3 ώρες (pd, hPa) */
  let wt = null, pd = null; try { const all = []; fc.days.forEach(d => d.hours.forEach(h => all.push(h))); let ci = -1; all.forEach((h, i) => { if (h.t <= now) ci = i; });
    if (ci < 0) ci = 0; const hc = all[ci]; if (hc) { if (hc.sst != null) wt = r1(hc.sst); const h3 = all[ci - 3]; if (h3 && hc.pres != null && h3.pres != null) pd = r1(hc.pres - h3.pres); } } catch (e) {}
  return { ok: 1, now: { s: cur.s, b: cur.b, v: cur.v, p: cur.p, wt, pd }, days, hrs, pr, tn: turns(PF, fc), at: fc.nowLocal.slice(11, 16), td, t2, bw, sq };
}
/* v31z553: καμπές πίεσης (ίδιες με την ειδοποίηση της εφαρμογής, PF.pressureTurns): k = 'peak' (κορυφή → μετά πέφτει) ή 'low' (πάτος → μετά ανεβαίνει),
   ts = ώρα σε δευτερόλεπτα UTC, t = τοπική ώρα ΩΩ:ΛΛ, p = hPa. Μόνο από 1 ώρα πριν ως 24 ώρες μετά. */
export function turns(PF, fc) {
  const out = []; let a = []; try { a = PF.pressureTurns(fc) || []; } catch (e) { a = []; }
  const tz = Number.isFinite(+fc.tz) ? +fc.tz : 120, now = Date.now() / 1000;
  for (const e of a) {
    const ts = Math.round((Date.parse(e.t + ':00Z') - tz * 60000) / 1000);
    if (!Number.isFinite(ts) || ts < now - 3600 || ts > now + 24 * 3600) continue;
    out.push({ k: /^peak/.test(e.kind) ? 'peak' : 'low', ts, t: e.t.slice(11, 16), p: Math.round(e.p) });
  }
  return out.slice(0, 4);
}
/* Apple Watch / Wear OS (dev): ίδια function με το Garmin· αλλάζει μόνο το κείμενο της σημείωσης */
function recNote(en, dev) { const n = dev === 'applewatch' ? 'Apple Watch' : dev === 'wearos' ? 'Wear OS' : 'Garmin'; return en ? 'Recorded on the ' + n + ' watch' : 'Καταγράφηκε στο ρολόι ' + n; }
function rid() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function localParts(ms, tzMin) { const d = new Date(ms + tzMin * 60000); const iso = d.toISOString(); return { date: iso.slice(0, 10), time: iso.slice(11, 16) }; }
/* ώρα Κύπρου (ή της ζώνης που στέλνει το ρολόι) */
function tzOf(ms) { try { const s = new Date(ms).toLocaleString('en-GB', { timeZone: 'Asia/Nicosia', hour12: false }); const m = s.match(/(\d+)\/(\d+)\/(\d+),? (\d+):(\d+)/); const loc = Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4] % 24, +m[5]); return Math.round((loc - ms) / 60000); } catch (e) { return 120; } }


/* ---------- 1.9.72: χάρτης βυθού για τη συρτή βυθού στο ρολόι ----------
   GET /functions/v1/watch?grid=1&lat=..&lon=..[&code=..] → πλέγμα EMODnet (~115 m) ±1,3 km γύρω από το σημείο, βάθος σε μέτρα (0 = στεριά/κενό).
   Με code: μπαίνουν και οι διορθώσεις βυθομέτρου του χρήστη (alkyon-dcorr από τις ρυθμίσεις της εφαρμογής), όπως στο κινητό.
   Κελί (i, j): κέντρο lon = x0 + i·dx, lat = y0 − j·dy (πρώτη γραμμή = βόρεια). */
const WCS = 'https://ows.emodnet-bathymetry.eu/wcs', CELL = 1 / 960;
export function parseTiff(buf) {
  const dv = new DataView(buf), le = dv.getUint16(0) === 0x4949; if (!le && dv.getUint16(0) !== 0x4d4d) throw new Error('tiff');
  if (dv.getUint16(2, le) !== 42) throw new Error('tiff magic');
  const ifd = dv.getUint32(4, le), n = dv.getUint16(ifd, le), tg = {}, SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 };
  for (let i = 0; i < n; i++) {
    const o = ifd + 2 + i * 12, tag = dv.getUint16(o, le), typ = dv.getUint16(o + 2, le), cnt = dv.getUint32(o + 4, le), size = (SZ[typ] || 1) * cnt, p = size <= 4 ? o + 8 : dv.getUint32(o + 8, le); let vals = [];
    if (typ === 3) for (let k = 0; k < cnt; k++) vals.push(dv.getUint16(p + k * 2, le));
    else if (typ === 4) for (let k = 0; k < cnt; k++) vals.push(dv.getUint32(p + k * 4, le));
    else if (typ === 12) for (let k = 0; k < cnt; k++) vals.push(dv.getFloat64(p + k * 8, le));
    else if (typ === 2) { let s = ''; for (let k = 0; k < cnt; k++) { const ch = dv.getUint8(p + k); if (ch) s += String.fromCharCode(ch); } vals = [s]; }
    else if (typ === 16) for (let k = 0; k < cnt; k++) vals.push(Number(dv.getBigUint64(p + k * 8, le)));
    tg[tag] = vals;
  }
  const w = tg[256][0], h = tg[257][0], bits = (tg[258] || [32])[0], comp = (tg[259] || [1])[0], fmt = (tg[339] || [3])[0];
  if (comp !== 1 || bits !== 32 || fmt !== 3) throw new Error('tiff format');
  const data = new Float32Array(w * h);
  if (tg[324]) { const tw = tg[322][0], th = tg[323][0], tx = Math.ceil(w / tw), offs = tg[324];
    for (let t = 0; t < offs.length; t++) { const ox = (t % tx) * tw, oy = Math.floor(t / tx) * th; for (let y = 0; y < th && oy + y < h; y++) for (let x = 0; x < tw && ox + x < w; x++) data[(oy + y) * w + ox + x] = dv.getFloat32(offs[t] + (y * tw + x) * 4, le); } }
  else { const rps = (tg[278] || [h])[0], so = tg[273]; let row = 0; for (let si = 0; si < so.length; si++) for (let r = 0; r < rps && row < h; r++, row++) for (let x = 0; x < w; x++) data[row * w + x] = dv.getFloat32(so[si] + (r * w + x) * 4, le); }
  let x0, y0, dx, dy; const M = tg[34264], S = tg[33550], P = tg[33922];
  if (M && M.length >= 8) { dx = M[0]; x0 = M[3]; dy = M[5]; y0 = M[7]; } else if (S && P) { dx = S[0]; dy = -S[1]; x0 = P[3]; y0 = P[4]; } else throw new Error('georef');
  return { w, h, data, x0, y0, dx, dy };
}
/* bathy-wcs2 1.14.208: η EMODnet σταμάτησε το WCS 1.0.0· WCS 2.0.1 στη φυσική ανάλυση 1/960° (= CELL) */
const wcsUrl = (b, _interp = 'bilinear') => WCS + '?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean&subset=Lat(' + b.s + ',' + b.n + ')&subset=Long(' + b.w + ',' + b.e + ')&format=image/tiff';
const tmo = (ms) => { try { return AbortSignal.timeout(ms); } catch (e) { return undefined; } };
/* το WCS μπορεί να δίνει υψόμετρο (θάλασσα < 0) ή βάθος (θάλασσα > 0): ένα σημείο βαθιάς θάλασσας νότια της Κύπρου το ξεκαθαρίζει (όπως η εφαρμογή) */
async function dSign(F) {
  if (mem.dsign) return mem.dsign;
  const r = await F(wcsUrl({ w: 33.19, s: 34.19, e: 33.21, n: 34.21 }, 'nearest'), { signal: tmo(12000) }); if (!r.ok) throw new Error('wcs ' + r.status);
  const g = parseTiff(await r.arrayBuffer()); let sum = 0; for (const v of g.data) sum += v; mem.dsign = sum < 0 ? -1 : 1; return mem.dsign;
}
function distM(a1, o1, a2, o2) { const R = 6371000, dl = (a2 - a1) * Math.PI / 180, dn = (o2 - o1) * Math.PI / 180, x = Math.sin(dl / 2) ** 2 + Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
/* ίδιος τύπος με το corrAt της εφαρμογής (v4/troll.js): σταθμισμένος μέσος των διορθώσεων ως 2 km, που σβήνει μακριά από τις μετρήσεις */
export function corrAt(cs, lat, lon) { let sw = 0, sv = 0; for (const c of cs) { const d = distM(lat, lon, c[0], c[1]); if (d > 2000) continue; const w = 1 / Math.max(d, 60) ** 2; sw += w; sv += w * c[2]; }
  if (!sw) return 0; return sv / sw * Math.min(1, sw * 300 ** 2); }
/* έκταση του EMODnet DTM: 36°Δ–43°Α, 15°Β–90°Β */
export const emodCovers = (lat, lon) => lat >= 15 && lat <= 90 && lon >= -36 && lon <= 43;
export async function depthGrid(F, lat, lon, cs = [], rad = 1300) {
  const dla = rad / 111320, dlo = rad / (111320 * Math.cos(lat * Math.PI / 180));
  const b = { w: +(lon - dlo).toFixed(4), e: +(lon + dlo).toFixed(4), s: +(lat - dla).toFixed(4), n: +(lat + dla).toFixed(4) };
  const sg = await dSign(F);
  const r = await F(wcsUrl(b), { signal: tmo(12000) }); if (!r.ok) throw new Error('wcs ' + r.status);
  const g = parseTiff(await r.arrayBuffer());
  const x0 = g.x0 + g.dx / 2, y0 = g.y0 + g.dy / 2, ddy = -g.dy, d = new Array(g.w * g.h);
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { let v = g.data[j * g.w + i] * sg;
    if (!(v > 0) || v > 6000) { d[j * g.w + i] = 0; continue; }
    if (cs.length) v = Math.max(1, v + corrAt(cs, y0 - j * ddy, x0 + i * g.dx));
    d[j * g.w + i] = Math.round(v); }
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  return { ok: 1, x0: r6(x0), y0: r6(y0), dx: r6(g.dx), dy: r6(ddy), w: g.w, h: g.h, d, c: cs.length ? 1 : 0 };
}

/* 1.9.75: τα 4 είδη που πιάνεις πιο συχνά στη συρτή, συμπληρωμένα με τα γενικά: rows = [{sp, tech, w, m}] */
export function trollSpecies(rows) {
  const top = (rr) => { const c = new Map(); rr.forEach(x => { const n = String(x.sp || '').trim(); if (n && x.m !== 'true') c.set(n, (c.get(n) || 0) + 1); }); return [...c.entries()].sort((p, q) => q[1] - p[1]).map(e => e[0].slice(0, 30)); };   /* 1.9.93: 30 (με 18 έκοβε «Silver-cheeked toadfish»· το ρολόι μικραίνει τα γράμματα) */
  const tr = top(rows.filter(x => x.w || /συρτ|troll/i.test(String(x.tech || '')))), al = top(rows);
  return [...tr, ...al.filter(n => !tr.includes(n))].slice(0, 4);
}
/* 1.9.77: τα σημεία όπου έπιασες ψάρι με συρτή, ως 20 km από τη βάρκα (τα 40 κοντινότερα): [lat, lon, μολύβια|null, βυθός οργ.|null] */
export function trollSpots(rows, lat, lon) {
  return rows.filter(x => x.m !== 'true' && (x.w || /συρτ|troll/i.test(String(x.tech || ''))) && Number.isFinite(+x.la) && Number.isFinite(+x.lo) && (Math.abs(+x.la) > 0.01 || Math.abs(+x.lo) > 0.01))
    .map(x => ({ la: +x.la, lo: +x.lo, w: x.w && typeof x.w === 'object' ? x.w : {}, d: distM(lat, lon, +x.la, +x.lo) })).filter(x => x.d < 20000)
    .sort((p, q) => p.d - q.d).slice(0, 40)
    .map(x => [Math.round(x.la * 1e5) / 1e5, Math.round(x.lo * 1e5) / 1e5, Number.isFinite(+x.w.n) && +x.w.n > 0 ? Math.round(+x.w.n) : null, Number.isFinite(+x.w.bd) && +x.w.bd > 0 ? Math.round(+x.w.bd) : null]);
}
/* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): ειδοποίηση στις συσκευές του χρήστη (push_subs), όπως ο quick-processor.
   Η αποστολή (web push / FCM / APNs) μπαίνει στη function από το build_edge.py (globalThis.__ALKYON_PUSH)· χωρίς αυτήν δεν στέλνεται τίποτα.
   Τρέχει μετά την απάντηση στο ρολόι (EdgeRuntime.waitUntil), ώστε το ρολόι να μην περιμένει. */
export async function notifyPhone(F, uid, msg, ttl) {
  const px = globalThis.__ALKYON_PUSH; if (!px || !uid) return 0; let n = 0;
  try { const r = await sb(F, 'push_subs?user_id=eq.' + encodeURIComponent(uid) + '&select=id,sub'); const subs = r.ok ? await r.json() : [];
    for (const x of subs || []) { try { await px.sendNotification(x.sub, JSON.stringify(msg), { TTL: ttl || 3600, urgency: 'high' }); n++; }
      catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb(F, 'push_subs?id=eq.' + encodeURIComponent(x.id), { method: 'DELETE' }).catch(() => {}); } } } catch (e) {}
  try { console.log('watch push ' + (msg && msg.id || '') + ' ' + n); } catch (x) {}
  return n;
}
function later(p) { try { if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime && typeof EdgeRuntime.waitUntil === 'function') { EdgeRuntime.waitUntil(p); return Promise.resolve(); } } catch (e) {} return p; }
export async function health(F = fetch, now = Date.now()) {
  try {
    const url = env('SUPABASE_URL'), key = env('SUPABASE_SERVICE_ROLE_KEY');
    const r = await F(url + '/storage/v1/object/backups/_system/heartbeat.json', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    const hb = r.ok ? await r.json() : null, at = hb && hb.at ? Date.parse(hb.at) : 0, age = at ? Math.round((now - at) / 60000) : null;
    const sf = hb && +hb.safeFails || 0, ok = !!at && age <= 30 && sf < 3;
    return J({ ok: ok ? 1 : 0, watch: 1, hb: age, safeFails: sf }, ok ? 200 : 503);
  } catch (e) { return J({ ok: 0, watch: 1, hb: null, err: 'read' }, 503); }
}
export async function handle(req, F = fetch, now = Date.now()) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  /* small-1203 (5/12/2026): ?health=1 για εξωτερικό έλεγχο (UptimeRobot) και το watchdog. 200 όταν ο quick-processor έγραψε heartbeat
     τα τελευταία 30′ και ο έλεγχος ασφαλείας δεν απέτυχε 3 φορές στη σειρά· αλλιώς 503. Μόνο ηλικία και μετρητής, κανένα στοιχείο χρήστη. */
  if (req.method === 'GET' && new URL(req.url).searchParams.get('health') === '1') return health(F, now);
  /* m-edge-ci (15/12): ποιος κώδικας τρέχει (αποτύπωμα του build_edge.py) — το edge-deploy.yml το συγκρίνει μετά το deploy */
  if (req.method === 'GET' && new URL(req.url).searchParams.has('build')) return new Response(JSON.stringify({ ok: true, build: globalThis.__ALKYON_EDGE_BUILD || null }), { headers: { 'Content-Type': 'application/json' } });
  const via = await regionProxy(req, F); if (via) return via;
  const u = new URL(req.url), q = u.searchParams, ip = await ipOfReq(req);
  const user = async (code) => { const v = await userOf(F, code, now, ip).catch(() => null); return v && v.limited ? null : v; };
  try {
    if (req.method === 'GET') {
      let lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon'));
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return J({ ok: 0, err: 'pos' }, 400);
      if (q.get('grid') === '1') {   // 1.9.72: χάρτης βυθού για το ρολόι
        let cs = [];
        if (q.get('code')) { const us = await user(q.get('code'));
          if (us) try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=data&limit=1'); const a = r.ok ? await r.json() : [];
            const dc = a && a[0] && a[0].data ? a[0].data['alkyon-dcorr'] : null; if (Array.isArray(dc)) cs = dc.filter(c => Array.isArray(c) && Number.isFinite(+c[0]) && Number.isFinite(+c[1]) && Number.isFinite(+c[2]) && Math.abs(+c[2]) <= 60 && distM(lat, lon, +c[0], +c[1]) < 4000).map(c => [+c[0], +c[1], +c[2]]); } catch (e) {} }
        /* 29/11/2026 (v34: 7 × 502 από 37.42,-122.08): το EMODnet καλύπτει μόνο ευρωπαϊκές θάλασσες. Έξω από την κάλυψη (ή αν δεν έρθει πλέγμα) απαντά
           404 «nodata» αντί για 502: τα ρολόγια το χειρίζονται όπως πριν (χωρίς χάρτη βυθού), χωρίς προώθηση/επανάληψη και χωρίς ψεύτικο σφάλμα server. */
        if (!emodCovers(lat, lon)) return J({ ok: 0, err: 'nodata' }, 404, 'private, max-age=3600');
        const gk = 'g' + lat.toFixed(3) + ',' + lon.toFixed(3) + ':' + JSON.stringify(cs).length + ':' + cs.length;
        const gh = mem.fc.get(gk); if (gh && now - gh.at < 6 * 3600e3) return gh.none ? J({ ok: 0, err: 'nodata' }, 404, 'private, max-age=3600') : J(gh.v, 200, 'private, max-age=3600');
        let v;
        try { v = await depthGrid(F, lat, lon, cs); }
        catch (e) { const m = String(e && e.message || e); if (!/^tiff|^wcs 4/.test(m)) throw e;
          try { console.log('watch grid none ' + lat.toFixed(1) + ',' + lon.toFixed(1) + ' ' + m.slice(0, 30)); } catch (x) {}
          mem.fc.set(gk, { at: now, none: 1 }); return J({ ok: 0, err: 'nodata' }, 404, 'private, max-age=3600'); }
        mem.fc.set(gk, { at: now, v });
        return J(v, 200, 'private, max-age=3600');
      }
      let en = q.get('lang') === 'en', lim = null, us = null;
      if (q.get('code')) { us = await user(q.get('code')); if (us && us.lang && !q.get('lang')) en = us.lang === 'en'; }   // η γλώσσα του ρολογιού (lang) έχει προτεραιότητα
      /* garmin-baro (6/12/2026): το κομμάτι της απάντησης που αφορά την έξοδο (τεχνητό στο νερό, έξοδος του κινητού, λογαριασμός),
         κοινό για την πλήρη απάντηση και το ελαφρύ ρώτημα (lite=1) που κάνει το Garmin κάθε ~60″ όσο τρέχει έξοδος */
      const syncOf = async (us, o) => {
        o = { ...o, ua: String(us.user_id || '').replace(/[^0-9a-f]/gi, '').slice(0, 4) };
        /* watch-lure: τεχνητό στο νερό / πρόταση / επόμενο, όπως τα έγραψε το κινητό του ίδιου χρήστη στις ρυθμίσεις του (μόνο όσο η έξοδος είναι ενεργή) */
        /* trip-one (1/12/2026): και η ενεργή έξοδος του κινητού (pt), ώστε το ρολόι να γράφει στην ίδια έξοδο και όχι σε δεύτερη */
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=lw:data->alkyon-lure-watch,pt:data->alkyon-trip-live&limit=1'); const a = r.ok ? await r.json() : [];
          const lw = a && a[0] && a[0].lw; if (lw && typeof lw === 'object' && +lw.t > now - 12 * 3600e3) o = { ...o, lw: { n: String(lw.n || '').slice(0, 24), s: String(lw.s || '').slice(0, 40), x: String(lw.x || '').slice(0, 24) } };
          const pt = a && a[0] && a[0].pt; if (pt && typeof pt === 'object' && pt.on && tripId(pt.id) && +pt.s > now - 24 * 3600e3 && +pt.s < now + 600e3) o = { ...o, pt: { id: tripId(pt.id), s: Math.round(+pt.s / 1000) } };
          /* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): pe = η έξοδος του κινητού που μόλις τελείωσε (on:0, τελευταίες 12 ώρες). Το ρολόι που γράφει στην ίδια έξοδο τη σταματά με δόνηση («Τέλος από το κινητό») */
          else if (pt && typeof pt === 'object' && !pt.on && tripId(pt.id) && +pt.t > now - 12 * 3600e3) o = { ...o, pe: { id: tripId(pt.id) } }; } catch (e) {}
        return o; };
      if (q.get('lite') === '1') return us ? J(await syncOf(us, { ok: 1, lite: 1, tv: 1 }), 200, 'no-store') : J({ ok: 0, err: 'code' }, 403);   /* garmin-baro: χωρίς πρόγνωση */
      /* watch-pos-f 1.14.235 (F, Dinos 9/12 17:43): θέση της πρόγνωσης του ρολογιού. Το ρολόι στέλνει pk ('g' GPS · 's' Spot ρύθμισης · 'o' παλιό fix) και pa (ηλικία, δευτ.).
         Σειρά: φρέσκο GPS ρολογιού (≤ 30′) → τελευταία θέση του ΚΙΝΗΤΟΥ του ίδιου λογαριασμού (≤ 2 ώρες, ιδιωτική εγγραφή ppos) → Spot → παλιό fix με σήμανση.
         Παλιές εκδόσεις ρολογιού (χωρίς pk/pa): το κινητό αν είναι φρέσκο, αλλιώς ό,τι έστειλε το ρολόι. pl:{src,age} → γραμμή «📍 από κινητό · πριν 40′» στο ρολόι. */
      let pl = null; const pk = q.get('pk') || '', pa = parseFloat(q.get('pa'));
      if (us && !(pk === 'g' && Number.isFinite(pa) && pa <= 1800)) { const pp = await phonePos(F, us, now); if (pp) { lat = pp.lat; lon = pp.lon; pl = { src: 'p', age: Math.round((now - pp.t) / 60000) }; } }
      if (!pl && pk === 's') pl = { src: 's' };
      else if (!pl && pk === 'o') pl = { src: 'o', age: Number.isFinite(pa) ? Math.round(pa / 60) : null };
      const withPl = (o) => (pl ? { ...o, pl } : o);
      const PF = await loadPF(F, now);
      /* 1.14.87 (P1.3a): το ρολόι βαθμολογεί με τις ρυθμίσεις του χρήστη (προφίλ ψαρέματος, είδος-στόχος, όρια), όπως η εφαρμογή του. Ο κανόνας είναι ο PF.userPrefs.
         Χωρίς κωδικό ή αν κάτι αποτύχει: όπως πριν (σκάφος, χωρίς είδος, προεπιλεγμένα όρια). */
      let up = { prof: null, sp: null, limits: null };
      const po = {};
      if (us) up = await prefsOf(F, us, PF, po);
      lim = up.limits;
      const key = lat.toFixed(2) + ',' + lon.toFixed(2) + (en ? 'e' : 'g') + JSON.stringify(lim || '') + '|' + (up.prof || '') + '|' + (up.sp ? String(up.sp.l || up.sp.n || '') : '');
      const bg = q.get('bg') === '1';   // από το παρασκήνιο του ρολογιού: μόνο οι καμπές πίεσης (λίγη μνήμη)
      /* m-watch-bestthr: ath μόνο στην απάντηση παρασκηνίου, μόνο με έγκυρο κωδικό, πάντα σε ΝΕΟ αντικείμενο (ποτέ μέσα στην κρυφή μνήμη ή στο κλειδί της) */
      const ath = bg && us ? athOf(po) : undefined;
      const aq = bg && us ? aqOf(po) : undefined;   // m-watch-quiet: ανά χρήστη, εκτός κρυφής μνήμης, μόνο στο παρασκήνιο
      const withAth = (o) => (ath === undefined && aq === undefined ? o : { ...o, ...(ath === undefined ? {} : { ath }), ...(aq === undefined ? {} : { aq }) });
      const small = (v) => bg ? { ok: 1, tn: v.tn || [], p: v.now ? v.now.p : null, s: v.days && v.days[0] ? v.days[0].s : null, w: v.days && v.days[0] ? v.days[0].w : '', bw: v.bw || null } : v;
      /* 1.2.0: ώρα επιστροφής από το πλάνο εξόδου του κινητού (αν υπάρχει ενεργό), για το δαχτυλίδι της εξόδου στο ρολόι */
      const withDue = async (v) => { if (bg || !us) return v; let o = { ...v, tv: 1 };   /* trip-one: tv = ο server ξέρει το kind 'tstart' (το Garmin 1.12.27 το στέλνει μόνο τότε) */
        try { const r = await sb(F, 'safety_trips?user_id=eq.' + us.user_id + '&status=eq.active&select=due_at&order=due_at.desc&limit=1'); const a = r.ok ? await r.json() : [];
          const ms = a && a[0] ? Date.parse(a[0].due_at) : NaN; if (Number.isFinite(ms) && ms > now - 12 * 3600e3) o = { ...o, due: Math.round(ms / 1000) }; } catch (e) {}
        /* 1.2.2: τα 12 κοντινότερα αποθηκευμένα σημεία του χρήστη, για τη σελίδα «Σημείο» του ρολογιού: [όνομα, lat, lon] */
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.spots&deleted=eq.false&select=data&limit=500'); const a = r.ok ? await r.json() : [];
          const d2 = (x) => (x.lat - lat) ** 2 + ((x.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2;
          const sp = (a || []).map(x => x && x.data).filter(x => x && Number.isFinite(+x.lat) && Number.isFinite(+x.lon) && !x.deleted).map(x => ({ n: String(x.name || '').slice(0, 20), lat: +x.lat, lon: +x.lon }))
            .sort((p, q) => d2(p) - d2(q)).slice(0, 12).map(x => [x.n, Math.round(x.lat * 1e5) / 1e5, Math.round(x.lon * 1e5) / 1e5]);
          if (sp.length && !en) { const M = await elNames(F, now); sp.forEach(x => { x[0] = elName(M, x[0]).slice(0, 20); }); }   /* 1.10.10: «Map point» → «Σημείο χάρτη» */
          if (sp.length) o = { ...o, sp }; } catch (e) {}
        /* 1.9.75: τα 4 είδη που πιάνεις πιο συχνά στη συρτή (αλλιώς γενικά), για την επιλογή είδους στο ρολόι */
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.bites&deleted=eq.false&select=sp:data->>species,tech:data->>tech,w:data->wtr,m:data->>miss,la:data->>lat,lo:data->>lon&order=updated_at.desc&limit=1500'); const a = r.ok ? await r.json() : [];
          const tsp = trollSpecies(a || []); if (tsp.length) o = { ...o, tsp }; if (tsp.length && !en) { const M = await elNames(F, now); const tspl = tsp.map(n => elName(M, n)); if (tspl.some((x, i) => x !== tsp[i])) o = { ...o, tspl }; }   /* 1.10.10: όνομα στη γλώσσα του ρολογιού, η τιμή μένει ίδια */
          const tc = trollSpots(a || [], lat, lon); if (tc.length) o = { ...o, tc }; } catch (e) {}
        o = await syncOf(us, o);
        return o; };
      const hit = mem.fc.get(key); if (hit && now - hit.at < 30 * 60e3) return J(withAth(withPl(small(await withDue(hit.v)))), 200, 'private, max-age=300');
      const reg = env('SB_REGION') || '';
      const omLog = (n, ms, e) => { try { console.log('watch om: try ' + n + ' ' + ms + 'ms ' + (reg || '?') + ' ' + String(e && e.message || e).slice(0, 80)); } catch (x) {} };
      let fc;
      try { fc = await PF.getForecast(lat, lon, omFetch(F, omLog), { days: 6, prof: up.prof, sp: up.sp, limits: up.limits }); }
      catch (e) {
        const old = mem.fc.get('s:' + key);
        try { console.log('watch fc fail ' + (reg || '?') + ' ' + lat.toFixed(1) + ',' + lon.toFixed(1) + ' stale=' + (old && now - old.at < STALE_MS ? 1 : 0)); } catch (x) {}
        if (old && now - old.at < STALE_MS) return J(withAth(withPl(small(await withDue({ ...old.v, st: 1 })))), 200, 'private, max-age=120');
        throw e;
      }
      const v = compact(PF, fc, en, lat, lon); if (mem.fc.size > 300) mem.fc.clear(); mem.fc.set(key, { at: now, v }); mem.fc.set('s:' + key, { at: now, v });
      return J(withAth(withPl(small(await withDue(v)))), 200, 'private, max-age=300');
    }
    if (req.method === 'POST') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const us0 = await userOf(F, b.code, now, ip); if (us0 && us0.limited) return J({ ok: 0, err: 'rate' }, 429);
      const us = us0; if (!us) return J({ ok: 0, err: 'code' }, 403);
      /* 1.14.88: το προφίλ ψαρέματος του χρήστη για ό,τι γράφει το ρολόι (υπολογίζεται μία φορά, μόνο όταν χρειαστεί) */
      /* watch-pos-f C: ΠΟΤΕ «boat» από μαντεψιά (πριν: || 'boat'). Χωρίς ρύθμιση → null και το κινητό βάζει της εξόδου / της εφαρμογής. pf:1 = από τις ρυθμίσεις του χρήστη */
      let wp; const wprof = async () => { if (wp === undefined) { let PFw = null; try { PFw = await loadPF(F, now); } catch (e) {} wp = (await prefsOf(F, us, PFw)).prof || null; } return wp; };
      const t0 = Number.isFinite(+b.t) ? +b.t : Number.isFinite(+b.ts) ? +b.ts * 1000 : NaN;   // το ρολόι στέλνει ts σε δευτερόλεπτα
      const t = t0 > 1.5e12 && t0 < now + 600e3 ? t0 : now;
      /* trip-one (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): η έξοδος ξεκίνησε στο ρολόι → ιδιωτική εγγραφή που διαβάζει μόνο το κινητό του χρήστη και ξεκινά την ίδια έξοδο */
      const wlive = async (d) => { try { await sb(F, 'records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'wlive', id: 'main', data: { ...d, t: now }, deleted: false, updated_at: new Date(now).toISOString() }]) }); } catch (e) {} };
      /* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): η ενεργή έξοδος του κινητού (alkyon-trip-live), για να ξέρουμε αν αξίζει ειδοποίηση στο κινητό */
      const phoneLive = async () => { try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=pt:data->alkyon-trip-live&limit=1'); const a = r.ok ? await r.json() : []; const pt = a && a[0] && a[0].pt; return pt && typeof pt === 'object' ? pt : null; } catch (e) { return null; } };
      if (b.kind === 'tstart') {
        const tid = tripId(b.tid); const s0 = Number.isFinite(+b.ts) ? +b.ts * 1000 : now;
        if (!tid || !(s0 > 1.5e12) || s0 > now + 600e3) return J({ ok: 1, skip: 1 });   // ποτέ 4xx: το ρολόι κρατά στην ουρά ό,τι δεν πάρει 200
        if (now - s0 < 12 * 3600e3) {
          await wlive({ tid, s: s0, on: 1 });
          /* watch-sync: ειδοποίηση στο κινητό, ώστε να ξεκινήσει την ίδια έξοδο και με κλειστή εφαρμογή (με το πάτημα). Όχι αν το κινητό έχει ήδη δική του έξοδο */
          const pl = await phoneLive(); const en = us.lang === 'en';
          if (!(pl && pl.on)) await later(notifyPhone(F, us.user_id, { title: en ? '⌚ Trip started on the watch' : '⌚ Η έξοδος ξεκίνησε από το ρολόι', body: en ? 'Tap to continue the same trip on the phone.' : 'Πάτα για να συνεχίσει η ίδια έξοδος και στο κινητό.', kind: 'info', id: 'wts:' + tid, tag: 'alk-wtrip', url: '#map', at: new Date(now).toISOString() }, 3 * 3600));
        }
        return J({ ok: 1, id: tid });
      }
      /* 1.1.0: έξοδος από το ρολόι (δραστηριότητα «Ψάρεμα»): αρχή/τέλος, διαδρομή, πόσα ψάρια → μία έξοδος στο Ημερολόγιο */
      if (b.kind === 'trip') {
        const tz = Number.isFinite(+b.tz) ? +b.tz : null;
        const s0 = Number.isFinite(+b.ts) ? +b.ts * 1000 : NaN, e0 = Number.isFinite(+b.te) ? +b.te * 1000 : now;
        if (!(s0 > 1.5e12) || e0 < s0 || e0 - s0 > 36 * 3600e3) return J({ ok: 0, err: 'time' }, 400);
        const pts = (Array.isArray(b.pts) ? b.pts : []).filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1]) && Math.abs(+p[0]) <= 90 && Math.abs(+p[1]) <= 180 && (Math.abs(+p[0]) > 0.01 || Math.abs(+p[1]) > 0.01))
          .slice(0, 1000).map(p => [Math.round(+p[0] * 1e5) / 1e5, Math.round(+p[1] * 1e5) / 1e5, Number.isFinite(+p[2]) ? +p[2] * 1000 : null]);
        let km = 0; for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], R = 6371, dl = (c[0] - a[0]) * Math.PI / 180, dn = (c[1] - a[1]) * Math.PI / 180, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(c[0] * Math.PI / 180) * Math.sin(dn / 2) ** 2; km += 2 * R * Math.asin(Math.sqrt(x)); }
        const lp = localParts(s0, tz != null ? tz : tzOf(s0)), en = us.lang === 'en', tid = tripId(b.tid) || rid(), mid = pts.length ? pts[Math.floor(pts.length / 2)] : null;
        const n = Math.max(0, Math.min(999, Math.floor(+b.n) || 0));
        const tprof = await wprof(); const data = { id: tid, sid: tid, prof: tprof, ...(tprof ? { pf: 1 } : {}), date: lp.date, spot: '', tech: '', species: '', count: n, kg: 0, startMs: s0, endMs: e0, km: Math.round(km * 10) / 10, track: pts, lat: mid ? mid[0] : null, lon: mid ? mid[1] : null,
          notes: recNote(en, b.dev), src: 'watch', _u: now };
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'trips', id: tid, data, deleted: false, updated_at: new Date(now).toISOString() }]) });
        if (!r.ok && r.status !== 409) return J({ ok: 0, err: 'db ' + r.status, detail: (await r.text()).slice(0, 200) }, 502);
        await wlive({ tid, s: s0, e: e0, on: 0 });   /* trip-one: τέλος στο ρολόι → το κινητό κλείνει την ίδια έξοδο */
        /* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY, απόφαση Dinos): τέλος στο ρολόι = τέλος και στο κινητό, και για έξοδο που ξεκίνησε στο κινητό.
           Η ασφάλεια της ίδιας εξόδου κλείνει αμέσως εδώ (ώστε να μην ειδοποιηθεί η επαφή αν το κινητό μείνει κλειστό), και το κινητό παίρνει ειδοποίηση.
           Αν πατήσεις «Αναίρεση» στο κινητό, η ασφάλεια ξανανοίγει από το κινητό (safety_trips status 'active'). */
        if (r.status !== 409 && now - e0 < 12 * 3600e3) {   // 409 = ξαναστάλθηκε: έγινε ήδη
          const pl = await phoneLive();
          /* μόνο κινητό με watch-sync (ws): ένα παλιό κινητό δεν κλείνει την έξοδο, άρα ούτε η ασφάλεια κλείνει εδώ */
          if (pl && pl.on && pl.ws && tripId(pl.id) === tid) {
            try { await sb(F, 'safety_trips?user_id=eq.' + us.user_id + '&id=eq.' + encodeURIComponent(tid) + '&status=eq.active', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'done' }) }); } catch (e) {}
            await later(notifyPhone(F, us.user_id, { title: en ? '⌚ Trip ended on the watch' : '⌚ Η έξοδος τελείωσε από το ρολόι', body: en ? 'It ended on the phone too. Open Alkyon to undo.' : 'Τελείωσε και στο κινητό. Άνοιξε το Alkyon για «Αναίρεση».', kind: 'info', id: 'wte:' + tid, tag: 'alk-wtrip', url: '#map', at: new Date(now).toISOString() }, 6 * 3600));
          }
        }
        return J({ ok: 1, id: tid });   // 409 = υπάρχει ήδη (το ρολόι το ξανάστειλε)
      }
      /* 1.10.4: δίχτυ / παραγάδι / κλουβί από το ρολόι. st 'out' = ρίχτηκε (φαίνεται «Στη θάλασσα» στην εφαρμογή), 'done' = ανέβηκε με n ψάρια.
         Γράφει το εργαλείο (kind 'gear', το παίρνει η εφαρμογή στα Εργαλεία) και, στο ανέβασμα, μία έξοδο και τα ψάρια (όπως η «Παλιά ρίψη» της εφαρμογής). */
      if (b.kind === 'gear') {
        const gid = tripId(b.gid); if (!gid) return J({ ok: 0, err: 'gid' }, 400);
        const en = us.lang === 'en', type = ['net', 'll', 'trap'].includes(b.gt) ? b.gt : 'net';
        const TN = { net: en ? 'Net' : 'Δίχτυ', ll: en ? 'Longline' : 'Παραγάδι', trap: en ? 'Pot' : 'Κλουβί' };
        const pt = (v) => Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && Math.abs(+v[0]) <= 90 && Math.abs(+v[1]) <= 180 && (Math.abs(+v[0]) > 0.01 || Math.abs(+v[1]) > 0.01) ? [Math.round(+v[0] * 1e5) / 1e5, Math.round(+v[1] * 1e5) / 1e5] : null;
        const ms = (v) => Number.isFinite(+v) && +v > 1.5e9 && +v * 1000 < now + 600e3 ? +v * 1000 : null;
        const sa = pt(b.sa), sB = pt(b.sb) || sa, s0 = ms(b.s0), s1 = ms(b.s1) || s0, ha = pt(b.ha), hb = pt(b.hb) || ha, h0 = ms(b.h0), h1 = ms(b.h1) || h0;
        const done = b.gst === 'done' && h0 != null, name = String(b.gnm || '').trim().slice(0, 30) || TN[type];
        if (done && s0 != null && h1 < s0) return J({ ok: 0, err: 'time' }, 400);
        const it = { id: gid, type, name, state: done ? 'done' : 'out', src: 'watch',
          set: { a: sa, ta: s0, tb: s1, b: sB, pts: [sa, sB].filter(Boolean), ...(s0 == null ? { unknown: true } : {}) },
          haul: done ? { a: ha, ta: h0, tb: h1, b: hb, pts: [ha, hb].filter(Boolean) } : null, ...(done ? { done: h1 } : {}), _u: now };
        const rows = [{ user_id: us.user_id, kind: 'gear', id: gid, data: it, deleted: false, updated_at: new Date(now).toISOString() }];
        if (done) {
          const gprof = await wprof();
          const n = Math.max(0, Math.min(999, Math.floor(+b.n) || 0)), sid = 'g' + gid, tz = Number.isFinite(+b.tz) ? +b.tz : tzOf(h1), hp = localParts(h1, tz), sp0 = localParts(s0 != null ? s0 : h0, tz), pos = hb || ha || sB || sa;
          if (n > 0) rows.push({ user_id: us.user_id, kind: 'bites', id: 'b' + gid, data: { id: 'b' + gid, date: hp.date, time: hp.time, species: '', latin: '', bait: '', tech: TN[type], depth: null, kg: null, len: null, cnt: n, notes: '', place: '',
            lat: pos ? pos[0] : null, lon: pos ? pos[1] : null, photo: false, src: 'watch', prof: gprof, gear: gid, gearName: name, trip: sid, _u: now }, deleted: false, updated_at: new Date(now).toISOString() });
          rows.push({ user_id: us.user_id, kind: 'trips', id: sid, data: { id: sid, sid, date: sp0.date, spot: name, prof: gprof, tech: TN[type], species: '', count: n, kg: 0, startMs: s0 != null ? s0 : h0, endMs: h1,
            lat: pos ? pos[0] : null, lon: pos ? pos[1] : null, notes: recNote(en, b.dev), src: 'watch', manual: true, gear: [it], _u: now }, deleted: false, updated_at: new Date(now).toISOString() });
        }
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) });
        if (!r.ok) return J({ ok: 0, err: 'db ' + r.status, detail: (await r.text()).slice(0, 200) }, 502);
        return J({ ok: 1, id: gid });
      }
      /* 1.9.75: αναίρεση ή αλλαγή ψαριού από το ρολόι (οθόνη 6″ μετά το START στη συρτή): cid = ο κωδικός που έδωσε το ρολόι στο ψάρι */
      /* watch-lure (ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): «Άλλαξα» → ιδιωτική εγγραφή που διαβάζει μόνο το κινητό του χρήστη (δεν τη βλέπουν φίλοι· ο κανόνας φίλων δίνει μόνο bites/spots) */
      if (b.kind === 'lure') {
        const id = 'wa' + Math.round(t) + Math.floor(Math.random() * 1000);
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'wact', id, data: { id, t, act: 'next', src: 'watch' }, deleted: false, updated_at: new Date(now).toISOString() }]) });
        if (!r.ok && r.status !== 409) return J({ ok: 0, err: 'db ' + r.status }, 502);
        return J({ ok: 1, id });
      }
      /* garmin-baro (6/12/2026) → watch-baro-j (Dinos 9/12 17:43, brief claude/alkyon-watch-pos-baro-brief-2026-12-09.md, J): ιστορικό βαρομέτρου ρολογιού.
         ΚΑΜΙΑ διόρθωση υψομέτρου (το alt αγνοείται: η τιμή του Garmin ήταν ήδη στη στάθμη της θάλασσας → +23 hPa στα 190 m).
         Ένα σημείο που γράφτηκε ΔΕΝ ξαναγράφεται (πριν, κάθε 30′ οι 4 ώρες ξαναϋπολογίζονταν με το τωρινό υψόμετρο). src ανά ρολόι, v:2.
         Το επίπεδο το βάζει το κινητό από σταθμό/μοντέλο· από το ρολόι μετρούν μόνο οι αλλαγές. Η παλιά σειρά (χωρίς v:2) κρατιέται ως inv, δεν σβήνεται.
         Ιδιωτική εγγραφή kind 'wbaro' (οι φίλοι βλέπουν μόνο bites/spots). Ποτέ 4xx: το παρασκήνιο δεν ξαναστέλνει. */
      if (b.kind === 'baro') {
        /* watch-baro-a 1.14.240 (Dinos 10/12 07:27 «Πάμε με την Α»): αποθηκεύεται ΜΟΝΟ πίεση από έξοδο (raw:1). Ό,τι έρχεται από το παρασκήνιο
           χωρίς έξοδο (παλιά ρολόγια) αγνοείται χωρίς 4xx (το παρασκήνιο δεν ξαναστέλνει). */
        if (+b.raw !== 1) return J({ ok: 1, n: 0, skip: 'notrip' });
        const dev = b.dev === 'applewatch' || b.dev === 'wearos' ? b.dev : 'garmin';
        const add = (Array.isArray(b.pts) ? b.pts : []).slice(0, 40).filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1]))
          .map(p => [Math.round(+p[0] * 1000 / 900e3) * 900e3, Math.round(+p[1] * 10) / 10]).filter(p => p[0] > now - 48 * 3600e3 && p[0] < now + 600e3 && p[1] > 870 && p[1] < 1090);
        if (!add.length) return J({ ok: 1, n: 0 });
        let od = null;
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.wbaro&id=eq.main&select=data&limit=1'); const a = r.ok ? await r.json() : []; od = a && a[0] && a[0].data ? a[0].data : null; } catch (e) {}
        const v2 = !!(od && od.v === 2), old = od && Array.isArray(od.pts) ? od.pts : [];
        const M = new Map(); if (v2) old.forEach(p => { if (Array.isArray(p) && +p[0] > now - 48 * 3600e3) M.set(+p[0], +p[1]); });
        add.forEach(p => { if (!M.has(p[0])) M.set(p[0], p[1]); });
        const pts = [...M.entries()].sort((x, y) => x[0] - y[0]).slice(-200);
        const inv = v2 ? (od.inv || null) : (old.length ? { pts: old.slice(-200), why: 'alt-x2', until: now, alt: od && od.alt != null ? od.alt : null } : null);
        const la = Number.isFinite(+b.lat) && Math.abs(+b.lat) <= 90 && Math.abs(+b.lat) > 0.01 ? Math.round(+b.lat * 100) / 100 : null, lo = la != null && Number.isFinite(+b.lon) && Math.abs(+b.lon) <= 180 ? Math.round(+b.lon * 100) / 100 : null;
        const data = { pts, t: now, lat: la, lon: lo, src: dev, v: 2 }; if (inv) data.inv = inv;
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'wbaro', id: 'main', data, deleted: false, updated_at: new Date(now).toISOString() }]) });
        if (!r.ok) { try { console.log('watch baro db ' + r.status); } catch (x) {} return J({ ok: 1, n: 0, skip: 1 }); }
        return J({ ok: 1, n: pts.length });
      }
      if (b.kind === 'undo' || b.kind === 'upd') {
        const cid = tripId(b.cid); if (!cid) return J({ ok: 0, err: 'cid' }, 400);
        const q = 'records?user_id=eq.' + us.user_id + '&kind=eq.bites&id=eq.' + cid;
        if (b.kind === 'undo') {
          /* 1.14.83: νέο _u στη διαγραφή, ώστε να κερδίζει καθαρά την προηγούμενη έκδοση σε κάθε κινητό */
          const g0 = await sb(F, q + '&select=data&limit=1'); const d0 = g0.ok ? await g0.json() : [];
          const r = await sb(F, q, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ deleted: true, data: { ...((d0 && d0[0] && d0[0].data) || {}), _u: now }, updated_at: new Date(now).toISOString() }) });
          if (!r.ok) return J({ ok: 0, err: 'db ' + r.status }, 502);
          return J({ ok: 1, id: cid });
        }
        const r0 = await sb(F, q + '&select=data&limit=1'); const a0 = r0.ok ? await r0.json() : [];
        if (!a0 || !a0[0] || !a0[0].data) return J({ ok: 1, id: cid, skip: 1 });   // δεν υπάρχει (π.χ. σβήστηκε): τίποτα
        const d = { ...a0[0].data, _u: now };
        if (b.miss) { d.miss = true; d.species = ''; d.latin = ''; delete d.cnt; }
        if (typeof b.sp === 'string' && b.sp.trim()) { d.species = b.sp.trim().slice(0, 40); delete d.miss; }
        const r = await sb(F, q, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ data: d, updated_at: new Date(now).toISOString() }) });
        if (!r.ok) return J({ ok: 0, err: 'db ' + r.status }, 502);
        return J({ ok: 1, id: cid });
      }
      const kind = b.kind === 'miss' ? 'miss' : b.kind === 'pest' ? 'pest' : 'fish';
      const lp = localParts(t, Number.isFinite(+b.tz) ? +b.tz : tzOf(t)), en = us.lang === 'en';
      /* watch-pos-f: pna:1 = το ρολόι δεν είχε φρέσκο GPS → χωρίς θέση (ποτέ προεπιλεγμένη)· το κινητό τη συμπληρώνει από διαδρομή/GPS ή γράφει «Άγνωστη θέση» */
      const noPos = +b.pna === 1, lat0 = !noPos && Number.isFinite(+b.lat) && Math.abs(+b.lat) > 0.01 && Math.abs(+b.lat) <= 90 ? Math.round(+b.lat * 1e5) / 1e5 : null, lon0 = lat0 != null && Number.isFinite(+b.lon) && Math.abs(+b.lon) > 0.01 && Math.abs(+b.lon) <= 180 ? Math.round(+b.lon * 1e5) / 1e5 : null;
      const lat = lon0 == null ? null : lat0, lon = lon0;
      const prof = await wprof();
      const id = tripId(b.cid) || rid();   // 1.9.75: ο κωδικός του ρολογιού, για αναίρεση/αλλαγή αργότερα
      const data = { id, date: lp.date, time: lp.time, species: kind === 'pest' ? (en ? 'Silver-cheeked toadfish' : 'Λαγοκέφαλος') : '', latin: kind === 'pest' ? 'Lagocephalus sceleratus' : '', bait: '', tech: '', depth: null, kg: null, len: null,
        notes: '', place: '', lat, lon, photo: false, src: 'watch', prof, ...(prof ? { pf: 1 } : {}), ...(lat == null ? { pna: 1 } : {}), _u: now, ...(kind === 'miss' ? { miss: true } : {}), ...(kind === 'pest' ? { pest: true } : {}), ...(Math.floor(+b.n) > 1 && Math.floor(+b.n) < 100 ? { cnt: Math.floor(+b.n) } : {}), ...(tripId(b.trip) ? { trip: tripId(b.trip) } : {}), ...(kind === 'fish' && b.tr && typeof b.tr === 'object' ? { wtr: { m: b.tr.m === 'b' ? 'bottom' : 'surface', kn: Number.isFinite(+b.tr.kn) ? Math.round(+b.tr.kn * 10) / 10 : null, hd: Number.isFinite(+b.tr.hd) ? Math.round(+b.tr.hd) : null, n: Number.isFinite(+b.tr.n) && +b.tr.n > 0 && +b.tr.n < 100 ? Math.round(+b.tr.n) : null, ln: Number.isFinite(+b.tr.ln) && +b.tr.ln > 0 && +b.tr.ln < 400 ? Math.round(+b.tr.ln) : null, bd: Number.isFinite(+b.tr.bd) && +b.tr.bd > 0 && +b.tr.bd < 500 ? Math.round(+b.tr.bd * 10) / 10 : null, cl: Number.isFinite(+b.tr.cl) && Math.abs(+b.tr.cl) < 100 ? Math.round(+b.tr.cl * 10) / 10 : null } } : {}) }; /* 1.6.4: συρτή από το ρολόι */
      const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'bites', id, data, deleted: false, updated_at: new Date(now).toISOString() }]) });
      if (!r.ok && r.status !== 409) return J({ ok: 0, err: 'db ' + r.status, detail: (await r.text()).slice(0, 200) }, 502);   // 409 = το ρολόι το ξανάστειλε
      return J({ ok: 1, id, time: lp.time });
    }
    return J({ ok: 0, err: 'method' }, 405);
  } catch (e) { return J({ ok: 0, err: String(e && e.message || e) }, 502); }
}
if (typeof Deno !== 'undefined' && Deno.serve) Deno.serve(req => handle(req));
