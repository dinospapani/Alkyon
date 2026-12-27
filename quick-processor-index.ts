// @ts-nocheck
globalThis.__ALKYON_EDGE_BUILD = '98aad91ccbb7';
// Alkyon cron: forecast push, ασφάλεια εξόδων (Telegram), πτώση πίεσης. Παράγεται από build_edge.py. Μην το επεξεργάζεσαι στο χέρι.
import webpush from 'npm:web-push@3.6.7';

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

const PF = self.PF;

// ---- safety-job.mjs ----
// Τρέχει στο GitHub Actions κάθε ~5 λεπτά. Στέλνει αυτόματα ειδοποίηση ασφαλείας (Telegram και email)
// όταν μια έξοδος δεν έχει επιβεβαιωθεί μετά την ώρα επιστροφής, όταν χαθεί η επαφή με το κινητό (πρώτα ρωτάει τον ψαρά στο Telegram)
// ή όταν η μπαταρία είναι πολύ χαμηλή. Στέλνει επίσης "ξεκίνησε" και "γύρισε ασφαλής".

const TZ = 'Asia/Nicosia';
/* 1.14.118 (worldwide, audit §2.2): ώρα του χρήστη για ώρες ησυχίας, σύνοψη εβδομάδας, πρωί/βράδυ, ώρες μέσα στα μηνύματα.
   Η εφαρμογή στέλνει places[].tz (ζώνη ώρας IANA της συσκευής, π.χ. 'America/New_York'). Χωρίς έγκυρη ζώνη: ώρα Κύπρου, όπως πριν (καμία αλλαγή στην Κύπρο). */
export const tzValid = z => { if (typeof z !== 'string' || !z || z.length > 64) return false; try { new Intl.DateTimeFormat('en-US', { timeZone: z }).format(0); return true; } catch (e) { return false; } };
export const userTz = rows => { for (const r of [].concat(rows || [])) for (const p of ((r && r.places) || [])) if (p && tzValid(p.tz)) return p.tz; return TZ; };
export const nowIn = (z, ms = Date.now()) => new Date(new Date(ms).toLocaleString('en-US', { timeZone: z }));
export const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const quietAt = (z, ms = Date.now()) => { const h = nowIn(z, ms).getHours(); return h >= 23 || h < 7; };
/* σε κάποια ζώνη ώρας του κόσμου (UTC−12…+14) είναι Κυριακή 20:xx μόνο από Κυριακή 06:00 ως Δευτέρα 09:00 UTC */
export const sunEveAnywhere = (ms = Date.now()) => { const d = new Date(ms), w = d.getUTCDay() * 24 + d.getUTCHours(); return w >= 6 && w < 24 + 9; };
const hm = iso => new Intl.DateTimeFormat('el-GR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const hash32 = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const mapLink = (la, lo) => (la != null && lo != null) ? `https://maps.google.com/?q=${(+la).toFixed(5)},${(+lo).toFixed(5)}` : '';

/* 25/11/2026 (A1 · S1): όρια χρόνου. Η Edge Function έχει όριο 150″ ανά εκτέλεση· μία κολλημένη κλήση (25/11 04:00 UTC: HTTP 546 στα 150″,
   χωρίς καμία γραμμή log) έκοβε ολόκληρο τον κύκλο, και μαζί τον έλεγχο ασφαλείας. Τώρα:
   - κάθε αίτημα δικτύου του run() κόβεται στα NET_MS (και η ανάγνωση της απάντησης),
   - κάθε αποστολή push / email κόβεται στα SEND_MS (η αποτυχία πιάνεται από τα υπάρχοντα try/catch· δεν σβήνει συνδρομή),
   - τα βήματα που ΔΕΝ είναι ασφάλεια (πρόγνωση, κοινότητα, καλαμάρια, «πότε τσιμπάνε») δεν ξεκινούν αν έχουν περάσει BUDGET_MS·
     τρέχουν στην επόμενη εκτέλεση. Τα βήματα ασφαλείας (1–5), η πτώση πίεσης (7), ο καιρός εξόδου (8) και η υγεία (9) τρέχουν πάντα.
   - stats.ms: πόσο κράτησε κάθε ομάδα βημάτων, για να φαίνεται στα logs τι αργεί. */
/* r-sos (Φάση 2.2, 15/12/2026): μηνύματα ασφαλείας στη γλώσσα του ψαρά, με την ώρα της ζώνης του, τον αριθμό έκτακτης ανάγκης
   της χώρας του και τον σωστό τύπο εξόδου. Η εφαρμογή στέλνει lang / tz / em / prof (sql/2026-12-15-safety-locale.sql)· χωρίς αυτά:
   ελληνικά, ώρα Κύπρου, 112, «έξοδο ψαρέματος» (όπως πριν, αλλά χωρίς να λέει «με σκάφος» για ψάρεμα από ακτή). */
/* m-safety-server (Dinos 17/12/2026 21:32): η επαφή ειδοποιείται 15′ μετά την ώρα επιστροφής (πριν: στο ίδιο λεπτό). Προς τα πάνω μόνο με απόφαση Dinos. */
export const SAFE_GRACE_MIN = 15;
/* m-safety-srv-1 (22/12/2026, ΘΕΛΕΙ «ναι» Dinos για SQL + deploy · brief claude/alkyon-m-safety-srv-brief-2026-12-22.md):
   α) όριο επαναλήψεων: SAFE_RETRY_MIN λεπτά μετά την πρώτη αποτυχία παράδοσης η έξοδος σημειώνεται «δεν παραδίδεται» (undeliv_at) με ΕΝΑ τελικό
      μήνυμα διαχειριστή· χωρίς κανάλι (ή nochan) αμέσως. Το status ΔΕΝ αλλάζει (η εφαρμογή ξαναγράφει 'active' σε κάθε upsert).
   β) ορφανές: στην έναρξη νέας εξόδου οι άλλες 'active' του ίδιου χρήστη που έχουν περάσει την ώρα επιστροφής → 'superseded', χωρίς μήνυμα στην επαφή.
   γ) γηρασμένη: ανοιχτή έξοδος SAFE_AGED_H ώρες μετά την ώρα επιστροφής χωρίς σήμα → ένα μήνυμα διαχειριστή, όχι αυτόματο κλείσιμο.
   δ) το token του bot δεν γράφεται ποτέ σε log ή σε μήνυμα σφάλματος.
   Οι στήλες fail_at / undeliv_at / nochan μπαίνουν με το sql/2026-12-22-safety-srv.sql· ΧΩΡΙΣ αυτές ο κώδικας συμπεριφέρεται όπως πριν. */
/* 2ος γύρος (ChatGPT 22/12, P1): οι σημάνσεις δένονται με το ΑΚΡΙΒΕΣ due_at που απέτυχε (fail_due)· μετά το undeliv_at οι προσπάθειες ΔΕΝ σταματούν,
   αραιώνουν (μία ανά SAFE_RETRY_SLOW_MIN ως SAFE_RETRY_MAX_H ώρες μετά την ώρα επιστροφής), χωρίς άλλα μηνύματα διαχειριστή· το κλείσιμο ορφανών
   είναι ΚΛΕΙΣΤΟ εκτός αν οριστεί SAFE_SUPERSEDE=1 (απόφαση Dinos εκκρεμεί). */
export const SAFE_RETRY_MIN = 30, SAFE_AGED_H = 24, SAFE_RETRY_SLOW_MIN = 30, SAFE_RETRY_MAX_H = 6;
export const maskTok = s => String(s == null ? '' : s).replace(/bot\d+:[A-Za-z0-9_-]+/g, 'bot***');
/* m-fishctx-grace (19/12/2026, ΘΕΛΕΙ «ναι» Dinos για SQL + deploy): περιθώριο ανά έξοδο από τη στήλη safety_trips.grace_min (5–60′,
   π.χ. ψαροντούφεκο μόνος +10′, με ζευγάρι +15′). Χωρίς τη στήλη ή με κενή τιμή: 15′ όπως πριν. Το ερώτημα διαβάζει από το ελάχιστο (5′)
   και ο κώδικας κρατά μόνο όσες πέρασαν το δικό τους περιθώριο, ώστε να δουλεύει και πριν/χωρίς το SQL. */
export const SAFE_GRACE_MIN_LOW = 5, SAFE_GRACE_MIN_HIGH = 60;
/* m-wke-closed: 'season' | 'ban' | null. Κλειστός στόχος = ο AlkClosed.kind δίνει τιμή για ΚΑΘΕ σημείο με συντεταγμένες και για Σάββατο ΚΑΙ Κυριακή (thu = η Πέμπτη, τοπική ώρα χρήστη).
   Αν έστω ένα σημείο ή μία μέρα είναι ανοιχτή, ή λείπει κάτι, null → μένει το παλιό κείμενο. Αν διαφέρει το είδος κλεισίματος, 'ban' μόνο όταν είναι παντού 'ban'. */
export const WKE_RULE_YEAR = 2026;
export function wkeClosed(AC, places, thu) { try { if (!AC || !AC.kind || !thu) return null; const P = (places || []).filter(p => p && p.watch !== false && p.lat != null && p.lon != null && p.lat !== '' && p.lon !== '' && isFinite(+p.lat) && isFinite(+p.lon)), /* ίδια σημεία με το checkPlaces: τα ανενεργά (watch:false) δεν μετράνε */ sp = ((places || []).find(p => p && p.sp) || {}).sp || null; if (!sp || !P.length) return null;
  const ymd = n => { const d = new Date(thu.getTime() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, ds = [ymd(2), ymd(3)], ks = [];
  for (const p of P) for (const d of ds) { const k = AC.kind(sp, +p.lat, +p.lon, d); if (!k) return null; ks.push(k); }
  return ks.every(k => k === 'ban') ? 'ban' : 'season'; } catch (e) { return null; } }
export function graceOf(t) { const g = Number(t && t.grace_min); return Number.isInteger(g) && g >= SAFE_GRACE_MIN_LOW && g <= SAFE_GRACE_MIN_HIGH ? g : SAFE_GRACE_MIN; }
export const SAFE_ESCALATE_MIN = 30;   /* δεύτερη ειδοποίηση αν δεν έχει επιβεβαιώσει 30′ μετά την πρώτη */
/* r-overdue (15/12, συμβάν 13:00: 4 δεύτερες ειδοποιήσεις για εξόδους που είχαν μείνει «alerted» από τον Οκτ/Νοέ): ΜΟΝΟ αν η πρώτη έγινε τις τελευταίες 2 ώρες */
export const SAFE_ESCALATE_MAX_MIN = 120;
/* m-safety-contact (24/12/2026, Ε4): σύντομο θέμα email ανά είδος μηνύματος. Πριν: η πρώτη πρόταση του κειμένου κομμένη στους 90 χαρακτήρες. */
export function safetySubject(kind, t) {
  const en = t && t.lang === 'en', who = String((t && t.user_name) || '').replace(/\s+/g, ' ').trim().slice(0, 40) || (en ? 'Your friend' : 'Ο φίλος σου');
  const SUBJ = { start: ['ξεκίνησε έξοδο', 'started a trip'], done: ['γύρισε', 'is back'], overdue: ['ΔΕΝ έχει γυρίσει', 'is NOT back'], overdue2: ['ΔΕΝ έχει γυρίσει (2η ειδοποίηση)', 'is NOT back (2nd alert)'],
    silence: ['χωρίς σήμα', 'no signal'], lowbat: ['χαμηλή μπαταρία', 'low battery'], ext: ['νέα ώρα επιστροφής', 'new return time'] }, S = Object.hasOwn(SUBJ, String(kind)) ? SUBJ[kind] : null;
  return S ? 'Alkyon: ' + who + ' · ' + S[en ? 1 : 0] : (en ? 'Alkyon safety: ' : 'Alkyon ασφάλεια: ') + who;
}
export function safetyMsg(kind, t, o = {}) {
  const en = t && t.lang === 'en', z = tzValid(t && t.tz) ? t.tz : TZ, em = /^\+?\d{2,15}$/.test(String(t && t.em || '')) ? t.em : '112';
  const L = (el, e) => en ? e : el;
  const hmz = iso => iso ? new Intl.DateTimeFormat(en ? 'en-GB' : 'el-GR', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)) : '';   /* 24ωρο (πριν: «05:00 μ.μ.») */
  const who = (t && t.user_name) || L('Ο φίλος σου', 'Your friend');
  const P = { boat: ['έξοδο με σκάφος', 'boat trip'], shore: ['έξοδο ψαρέματος από ακτή', 'shore fishing trip'], lake: ['έξοδο ψαρέματος σε λίμνη', 'lake fishing trip'], spear: ['έξοδο για ψαροντούφεκο', 'spearfishing trip'] }[t && t.prof] || ['έξοδο ψαρέματος', 'fishing trip'];
  const trip = L(P[0], P[1]) + (t && t.route ? ' (' + t.route + ')' : '');
  const link = o.link || '', pos = link ? L('Τελευταία γνωστή θέση (', 'Last known position (') + hmz(t.last_at) + '): ' + link + '\n' : L('Δεν υπάρχει καταγεγραμμένη θέση.\n', 'No position recorded.\n');
  /* m-safety-text (Dinos 22/12 20:24, 21:10 · δοκιμή πραγματικής εξόδου): το κείμενο λέει μόνο ό,τι κάνει ο κώδικας (D5).
     alertAt = ώρα επιστροφής + το περιθώριο ΤΗΣ εξόδου (graceOf)· όνομα στο «πάρε τηλέφωνο» μόνο αν υπάρχει· η 1η λέει ότι ακολουθεί 2η, η 2η ότι είναι η τελευταία αυτόματη. */
  const alertAt = iso => iso ? hmz(new Date(Date.parse(iso) + graceOf(t) * 60000).toISOString()) : '';
  const nm = (t && t.user_name) ? String(t.user_name) : '';
  /* 2ος γύρος (3 agents + ChatGPT 23/12): «τώρα»· η 1η να μη διαβάζεται «περίμενε 30′»· η 2η να λέει τι κάνεις μετά· «στέλνουμε», όχι «έρχεται» (ο server δεν ελέγχει την παραλαβή) */
  const call = (nm ? L('Πάρε τώρα τηλέφωνο (' + nm + ').', 'Call ' + nm + ' now.') : L('Πάρε τώρα τηλέφωνο.', 'Call them now.')) + L(' Αν δεν απαντά, κάλεσε το ' + em + '.', ' If there is no answer, call ' + em + '.');
  const sil = (o.selfTg && t && Number(t.silence_min) > 0 && t.prof !== 'spear') ? L(` Αν πριν από την ώρα επιστροφής η εφαρμογή δεν δώσει σημάδι για περίπου ${t.silence_min} λεπτά και δεν απαντήσει στον έλεγχο «είσαι καλά;», μπορεί να σου στείλουμε ειδοποίηση νωρίτερα.`, ` If before the return time the app gives no sign for about ${t.silence_min} minutes and they do not answer the “are you OK?” check, we may send you an alert earlier.`) : '';
  switch (kind) {
    case 'start': return L(`${who} ξεκίνησε ${trip}. Επιστροφή στις ${hmz(t.due_at)}. Αν δεν επιβεβαιώσει ότι γύρισε ως τις ${alertAt(t.due_at)}, θα σου στείλουμε εδώ ειδοποίηση. Τη στέλνει ο server του Alkyon, ακόμα κι αν το κινητό που έχει μαζί στην έξοδο χάσει σήμα ή σβήσει.`,
      `${who} started a ${trip}. Due back at ${hmz(t.due_at)}. If they do not confirm they are back by ${alertAt(t.due_at)}, we will send you an alert here. Alkyon’s server sends it, even if the phone they have on the trip loses signal or switches off.`) + sil;
    case 'done': return (t.alerted_at || t.silence_sent || t.lowbat_sent)
      ? L(`ΟΛΑ ΚΑΛΑ: ${who} επιβεβαίωσε ότι γύρισε ασφαλής. Ευχαριστούμε.`, `ALL OK: ${who} confirmed they are back safe. Thank you.`)
      : L(`✅ ${who} γύρισε από την ${trip}. Όλα καλά.`, `✅ ${who} is back from the ${trip}. All OK.`);
    case 'overdue': return L(`ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ: ${who} είχε δηλώσει επιστροφή στις ${hmz(t.due_at)} από ${trip} και δεν έχει επιβεβαιώσει ότι γύρισε.\n`,
      `SAFETY ALERT: ${who} was due back at ${hmz(t.due_at)} from a ${trip} and has not confirmed they are back.\n`) + pos + call + L(` Μην περιμένεις τη δεύτερη ειδοποίηση: θα σταλεί σε περίπου ${SAFE_ESCALATE_MIN} λεπτά αν δεν επιβεβαιώσει.`, ` Do not wait for the second alert: it will be sent in about ${SAFE_ESCALATE_MIN} minutes if they do not confirm.`);
    case 'overdue2': return L(`ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ (2η): ${who} ακόμα δεν έχει επιβεβαιώσει ότι γύρισε από ${trip}. Επιστροφή ήταν στις ${hmz(t.due_at)}.\n`,
      `SAFETY ALERT (2nd): ${who} has still not confirmed they are back from a ${trip}. They were due back at ${hmz(t.due_at)}.\n`) + pos + call + L(' Δεν θα σταλεί άλλη αυτόματη ειδοποίηση για αυτή την ώρα επιστροφής. Θα σου γράψουμε μόνο αν επιβεβαιώσει ότι γύρισε ή αλλάξει ώρα.', ' No further automatic alert will be sent for this return time. We will message you only if they confirm they are back or change the time.');
    case 'lowbat': return L(`ΜΠΑΤΑΡΙΑ: το κινητό της εφαρμογής (${who}) έχει ${t.battery}% μπαταρία και μπορεί να σβήσει σύντομα, ενώ είναι σε ${trip}. Επιστροφή δηλωμένη στις ${hmz(t.due_at)}.\n`,
      `BATTERY: the app phone (${who}) is at ${t.battery}% and may switch off soon, during a ${trip}. Due back at ${hmz(t.due_at)}.\n`) + (link ? pos.trim() : '');
    case 'silence': return L(`ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ: χάθηκε η επαφή με το κινητό (${who}) εδώ και ${o.age} λεπτά, σε ${trip}, και δεν απάντησε στον έλεγχο «είσαι καλά;». Επιστροφή δηλωμένη στις ${hmz(t.due_at)}.\n`,
      `SAFETY ALERT: contact with the phone (${who}) was lost ${o.age} minutes ago, during a ${trip}, and they did not answer the “are you OK?” check. Due back at ${hmz(t.due_at)}.\n`) + pos + call + L(' Μπορεί απλώς να είναι εκτός δικτύου.', ' They may simply be out of coverage.');
    case 'ping': return L(`Είσαι καλά; Δεν έχουμε σήμα από το κινητό σου εδώ και ${o.age} λεπτά στην έξοδό σου. Πάτα το κουμπί αν όλα πάνε καλά. Αν δεν απαντήσεις σε ${o.wait} λεπτά, θα ειδοποιηθεί η επαφή ασφαλείας σου.`,
      `Are you OK? We have had no signal from your phone for ${o.age} minutes during your trip. Tap the button if all is well. If you do not answer within ${o.wait} minutes, your safety contact will be alerted.`);
    case 'okBtn': return L('✅ Είμαι καλά', '✅ I am OK');
    /* m-tg-en (Dinos 23/12 08:10): οι απαντήσεις του bot μετά το «Είμαι καλά» στη γλώσσα της εξόδου (πριν: μόνο ελληνικά) */
    case 'okThanks': return L('Ευχαριστώ!', 'Thank you!');
    /* ChatGPT 23/12: όχι υπόσχεση «σε ξαναρωτάω» ούτε «χάθηκε το σήμα» ως μόνη αιτία· «έχει σταλεί», όχι «έχει ειδοποιηθεί» (ο server δεν ξέρει αν διαβάστηκε) */
    case 'okDone': return L('✅ Ευχαριστώ! Καταγράφηκε ότι είσαι καλά. Αν σταματήσω να λαμβάνω ενημερώσεις από το κινητό σου, μπορεί να σε ξαναρωτήσω.', '✅ Thank you! I\'ve recorded that you\'re OK. If I stop receiving updates from your phone, I may ask again.');
    case 'okDoneSil': return L('✅ Καταγράφηκε ότι είσαι καλά. Έχει ήδη σταλεί ειδοποίηση στην επαφή ασφαλείας σου. Κάλεσέ την τώρα για να της πεις ότι είσαι καλά.', '✅ I\'ve recorded that you\'re OK. An alert has already been sent to your safety contact. Call them now to let them know you\'re safe.');
    case 'okStale': return L('Δεν καταγράφηκε: παλιά ερώτηση. Πάτα ✅ στο πιο πρόσφατο μήνυμα.', 'Not recorded: this is an old question. Tap ✅ on the newest message.')   /* έλεγχος 23/12: να λέει ρητά ότι ΔΕΝ καταγράφηκε */;
    case 'okNone': return L('Δεν εκκρεμεί ερώτηση ασφαλείας για αυτή την έξοδο.', 'There is no safety question pending for this trip.');
    case 'okNoTrip': return L('Δεν καταγράφηκε: η έξοδος δεν βρέθηκε. Άνοιξε την εφαρμογή Alkyon.', 'Not recorded: trip not found. Open the Alkyon app.');
    /* r-overdue Α2 (15/12): η επαφή μαθαίνει κάθε παράταση. o.prev = η προηγούμενη ώρα, o.alerted = είχε ήδη σταλεί ειδοποίηση */
    case 'ext': return o.alerted
      ? L(`ΕΝΗΜΕΡΩΣΗ: ${who} έδωσε νέα ώρα επιστροφής από την εφαρμογή, ${hmz(t.due_at)} (ήταν ${hmz(o.prev)}), από ${trip}. Η αυτόματη ειδοποίηση ισχύει ξανά για τη νέα ώρα.`,
        `UPDATE: ${who} set a new return time in the app, ${hmz(t.due_at)} (was ${hmz(o.prev)}), on a ${trip}. The automatic alert applies again to the new time.`)
      : L(`⏱ ${who}: νέα ώρα επιστροφής ${hmz(t.due_at)} (ήταν ${hmz(o.prev)}), από ${trip}. Αν δεν επιβεβαιώσει ότι γύρισε ως τις ${alertAt(t.due_at)}, θα σου στείλουμε εδώ ειδοποίηση.`,
        `⏱ ${who}: new return time ${hmz(t.due_at)} (was ${hmz(o.prev)}), on a ${trip}. If they do not confirm they are back by ${alertAt(t.due_at)}, we will send you an alert here.`);
    case 'failPush': return { title: L('⚠️ Η επαφή σου δεν ειδοποιήθηκε', '⚠️ Your contact was not alerted'), body: L('Αργείς να επιστρέψεις και το μήνυμα προς την επαφή σου δεν έφυγε (Telegram/email). Αν είσαι καλά, σύρε «Γύρισα» ή δώσε νέα ώρα. Αν όχι, κάλεσε 112 / VHF 16.', 'You are overdue and the message to your contact did not go out (Telegram/email). If you are OK, slide “I’m back” or set a new time. If not, call 112 / VHF 16.') };
    case 'latePush': return { title: L('⚠️ Δεν γύρισε ακόμα', '⚠️ Not back yet'), body: (t.user_name || L('Ο φίλος σου', 'Your friend')) + L(': είχε δηλώσει επιστροφή στις ', ': was due back at ') + hmz(t.due_at) + L(' και δεν έχει επιβεβαιώσει ότι γύρισε. Κάλεσέ τον· αν δεν απαντά, ', ' and has not confirmed. Call them; if there is no answer, ') + em + '.' };
  }
  throw new Error('safetyMsg: ' + kind);
}
export const NET_MS = 20000, SEND_MS = 15000, BUDGET_MS = 100000;
export function timedFetch(F0, ms = NET_MS) {
  return (u, o) => (o && o.signal) ? F0(u, o) : F0(u, { ...(o || {}), signal: AbortSignal.timeout(ms) });
}
export function timedSend(fn, ms = SEND_MS, what = 'send') {
  return (...a) => { let t; const to = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(what + ' timeout ' + ms + 'ms')), ms); });
    return Promise.race([Promise.resolve().then(() => fn(...a)), to]).finally(() => clearTimeout(t)); };   /* το race «πιάνει» και ένα σφάλμα που έρχεται αργότερα */
}

/* 1.14.83 (P0.7): παλμός από το native GPS του κινητού (Android foreground service / iOS background location), με σβηστή οθόνη.
   Δεν έχει token χρήστη: αποδεικνύει ποια έξοδο ενημερώνει με το κλειδί hb_key που έγραψε η εφαρμογή στο safety_trips όταν ξεκίνησε η έξοδος.
   Ενημερώνει μόνο θέση/ώρα/μπαταρία ενεργής εξόδου· τίποτα άλλο. Αγνοεί παλμούς πιο πυκνούς από 20″. */
export async function heartbeat({ env, fetch: F = fetch, now = Date.now() }, b) {
  const id = String(b && b.id || ''), key = String(b && b.key || ''), lat = +(b && b.lat), lon = +(b && b.lon);
  if (!/^[\w.-]{3,80}$/.test(id) || !/^[a-f0-9]{32,128}$/.test(key)) return { status: 400, body: { ok: false, error: 'bad request' } };
  const hasPos = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
  const H = { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY };
  const r = await F(env.SUPABASE_URL + '/rest/v1/safety_trips?id=eq.' + encodeURIComponent(id) + '&hb_key=eq.' + key + '&status=in.(active,alerted)&select=id,hb_at,last_at', { headers: H });
  /* 21/11/2026: σφάλμα ανάγνωσης της βάσης → 503, όχι 404. Πριν απαντούσε 404 «no active trip» και για έξοδο που τρέχει κανονικά.
     Τα κινητά (AlkHbRule, 1.14.95) ούτε μετρούν ούτε σταματούν σε 5xx· τα παλιότερα σταματούσαν σε κάθε 404. 404 μένει ΜΟΝΟ όταν η βάση απάντησε ότι δεν υπάρχει. */
  if (!r.ok) return { status: 503, body: { ok: false, error: 'read ' + r.status } };
  let a;
  try { a = await r.json(); } catch (e) { return { status: 502, body: { ok: false, error: 'read json' } }; }
  if (!Array.isArray(a)) return { status: 502, body: { ok: false, error: 'read shape' } };
  if (!a.length) return { status: 404, body: { ok: false, error: 'no active trip' } };
  const last = a[0].hb_at ? Date.parse(a[0].hb_at) : 0;
  if (now - last < 20e3) return { status: 200, body: { ok: true, skipped: 'rate' } };
  const at = new Date(now).toISOString(), o = { hb_at: at, hb_src: 'native' };
  /* 25/11/2026: ώρα ΤΗΣ ΘΕΣΗΣ, όχι του παλμού. Χωρίς σήμα GPS (κτίριο, καμπίνα) το κινητό ξαναστέλνει την τελευταία θέση έως 15′·
     πριν γραφόταν με last_at = τώρα και φαινόταν φρέσκια στην επαφή και στο SOS (Galaxy 25/11: θέση 14:48 ως 15:01).
     Τα κινητά από 1.14.98 στέλνουν age = δευτερόλεπτα από τη λήψη της θέσης. Χωρίς age (παλιές εκδόσεις): όπως πριν.
     age > 15′: η θέση δεν γράφεται (μόνο ο παλμός). Ποτέ δεν αντικαθίσταται νεότερη θέση με παλιότερη. */
  const ageRaw = b && b.age, age = ageRaw == null || ageRaw === '' ? null : +ageRaw;
  const ageOk = age != null && Number.isFinite(age) && age >= 0;
  const fixMs = ageOk ? now - Math.round(Math.min(age, 86400) * 1000) : now;
  const prevMs = a[0].last_at ? Date.parse(a[0].last_at) : NaN;
  const posOk = hasPos && !(ageOk && age > 900) && !(Number.isFinite(prevMs) && prevMs <= now + 60e3 && fixMs < prevMs);   /* last_at στο μέλλον (ρολόι συσκευής μπροστά): αγνοείται */
  if (posOk) { o.last_lat = Math.round(lat * 1e5) / 1e5; o.last_lon = Math.round(lon * 1e5) / 1e5; o.last_at = new Date(fixMs).toISOString(); }
  const bat = Math.round(+(b && b.battery)); if (Number.isFinite(bat) && bat >= 0 && bat <= 100) o.battery = bat;
  const u = await F(env.SUPABASE_URL + '/rest/v1/safety_trips?id=eq.' + encodeURIComponent(id) + '&hb_key=eq.' + key, { method: 'PATCH', headers: { ...H, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(o) });
  return u.ok ? { status: 200, body: { ok: true } } : { status: 502, body: { ok: false, error: 'update ' + u.status } };
}
/* 1.14.83 (P0.6): πρέπει να τρέξει ένα περιοδικό βήμα; Με ανοχή 60″ ώστε ένας cron κάθε 5′ να το τρέχει κάθε ~15′ χωρίς να γλιστρά. */
export function isDue(lastOk, nowMs, periodMs, slackMs = 60e3) {
  const t = lastOk ? Date.parse(lastOk) : NaN;
  if (!Number.isFinite(t)) return true;
  if (t > nowMs + 5 * 60e3) return true;   // ρολόι/τιμή στο μέλλον: δεν μπλοκάρει για πάντα
  return nowMs - t >= periodMs - slackMs;
}
/* 1.14.83 (P0.6): «κλείδωμα» βήματος χωρίς ακριβές λεπτό. Τρέχει μόνο αν (α) πέρασε η περίοδος από την τελευταία ΕΠΙΤΥΧΙΑ και
   (β) καμία άλλη εκτέλεση δεν το έχει ήδη πάρει τα τελευταία 5′. Το «πάρσιμο» είναι ατομικό: PATCH με όρο την προηγούμενη τιμή last_try
   (αν δύο εκτελέσεις τρέξουν μαζί, μόνο η μία βρίσκει τη γραμμή αμετάβλητη). Αν μια εκτέλεση πέσει στη μέση, μετά από 5′ το βήμα ξαναπαίρνεται. */
export async function claimStep(sb, name, periodMs, now = Date.now(), staleMs = 5 * 60e3) {
  const r = await sb(`job_state?name=eq.${encodeURIComponent(name)}&select=last_ok,last_try`);
  const row = r && r[0];
  if (!isDue(row ? row.last_ok : null, now, periodMs)) return false;
  const lt = row && row.last_try ? Date.parse(row.last_try) : NaN, lo = row && row.last_ok ? Date.parse(row.last_ok) : NaN;
  if (Number.isFinite(lt) && now - lt < staleMs && !(Number.isFinite(lo) && lo >= lt)) return false;   // τρέχει ήδη αλλού
  const at = new Date(now).toISOString();
  if (!row) {
    const ins = await sb('job_state', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify([{ name, last_try: at }]) });
    return Array.isArray(ins) && ins.length === 1;
  }
  const cond = row.last_try ? 'last_try=eq.' + encodeURIComponent(row.last_try) : 'last_try=is.null';
  const up = await sb(`job_state?name=eq.${encodeURIComponent(name)}&${cond}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ last_try: at }) });
  return Array.isArray(up) && up.length === 1;
}
/* 28/11/2026: λίστα «Ειδοποίησέ με» του website (public.waitlist). Για κάθε νέα εγγραφή: email καλωσορίσματος στον επισκέπτη (EN/EL)
   και email στον διαχειριστή (alkyonfishingapp@gmail.com), μέσω Resend (14/12/2026, Dinos «Ναι»: χωρίς την ενότητα «What’s coming» — να μη φαίνονται λειτουργίες πριν την κυκλοφορία) από hello@alkyonfishing.com. Τρέχει μόνο αν υπάρχει RESEND_API_KEY.
   Κάθε γραμμή «κλειδώνεται» πρώτα (welcomed_at, μόνο αν ήταν κενό) ώστε να μη σταλεί δύο φορές· αν η αποστολή αποτύχει, ξεκλειδώνεται
   και μετριέται (mail_tries)· μετά από 3 αποτυχίες σταματά και ο διαχειριστής ενημερώνεται μία φορά. */
export const WL_FROM = 'Alkyon <hello@alkyonfishing.com>', WL_REPLY = 'info@alkyonfishing.com', WL_ADMIN = 'alkyonfishingapp@gmail.com', WL_MAX_TRIES = 3;   // αποστολέας hello@· απαντήσεις/διαγραφές → info@ (επίσημο· Cloudflare Email Routing → Gmail)· ειδοποίηση διαχειριστή κατευθείαν στο Gmail
const WL_T = {
  en: { subject: 'You’re on the Alkyon list', pre: 'We’ll let you know the day Alkyon launches.',
        h: 'You’re on the list.', intro: 'Thanks for signing up. We’ll email you the day Alkyon launches on Google Play and the App Store — and now and then with news worth reading.',
        follow: 'Follow along until launch:',
        foot: 'You’re receiving this because you signed up at alkyonfishing.com. Don’t want these emails? Reply to this message or write to info@alkyonfishing.com and we’ll remove you.' },
  el: { subject: 'Είσαι στη λίστα του Alkyon', pre: 'Θα σε ειδοποιήσουμε τη μέρα που θα κυκλοφορήσει το Alkyon.',
        h: 'Είσαι στη λίστα.', intro: 'Ευχαριστούμε για την εγγραφή. Θα σου στείλουμε email τη μέρα που το Alkyon θα κυκλοφορήσει στο Google Play και στο App Store — και πού και πού νέα που αξίζει να διαβάσεις.',
        follow: 'Ακολούθησέ μας μέχρι την κυκλοφορία:',
        foot: 'Λαμβάνεις αυτό το email επειδή γράφτηκες στο alkyonfishing.com. Δεν θέλεις αυτά τα emails; Απάντησε σε αυτό το μήνυμα ή γράψε στο info@alkyonfishing.com και θα σε διαγράψουμε.' } };
const wlEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WL_IG = 'https://www.instagram.com/alkyonfishingapp/', WL_TT = 'https://www.tiktok.com/@alkyonfishingapp', WL_LOGO = 'https://alkyonfishing.com/icon-192.png';
/* Κείμενο (για προγράμματα χωρίς HTML) και HTML με πίνακες/inline CSS, ώστε να εμφανίζεται σωστά σε Gmail, Outlook, Apple Mail. */
const wlText = t => [t.h, t.intro, t.follow + '\nInstagram: ' + WL_IG + '\nTikTok: ' + WL_TT, '— Alkyon · https://alkyonfishing.com', t.foot].join('\n\n');
const wlHtml = (t, L) => {
  const E = wlEsc, F = 'font-family:Helvetica,Arial,sans-serif;';
  const btn = (href, label) => '<a href="' + href + '" style="display:inline-block;margin:0 6px 8px 0;padding:11px 18px;border-radius:10px;background:#0D2A36;color:#ffffff;text-decoration:none;' + F + 'font-size:14px;font-weight:bold">' + label + '</a>';
  return '<!DOCTYPE html><html lang="' + L + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>' + E(t.subject) + '</title></head>'
    + '<body style="margin:0;padding:0;background:#EEF3F5">'
    + '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + E(t.pre) + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF3F5"><tr><td align="center" style="padding:24px 12px">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">'
    + '<tr><td style="background:#06171F;padding:22px 28px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td style="padding-right:12px"><img src="' + WL_LOGO + '" width="40" height="40" alt="" style="display:block;border-radius:10px;border:0"></td>'
    + '<td style="' + F + 'font-size:22px;font-weight:bold;color:#E6F1F2">Alkyon</td></tr></table></td></tr>'
    + '<tr><td style="padding:30px 28px 8px 28px;' + F + '"><h1 style="margin:0 0 12px 0;' + F + 'font-size:26px;line-height:32px;color:#0B2230">' + E(t.h) + '</h1>'
    + '<p style="margin:0;' + F + 'font-size:16px;line-height:24px;color:#33505C">' + E(t.intro) + '</p></td></tr>'
    + '<tr><td style="padding:18px 28px 0 28px"><div style="height:1px;background:#E3EBEE;font-size:0;line-height:0">&nbsp;</div></td></tr>'
    + '<tr><td style="padding:20px 28px 26px 28px;' + F + '"><p style="margin:0 0 12px 0;' + F + 'font-size:15px;line-height:22px;color:#33505C">' + E(t.follow) + '</p>'
    + btn(WL_IG, 'Instagram') + btn(WL_TT, 'TikTok') + '</td></tr>'
    + '<tr><td style="background:#F5F8F9;padding:18px 28px;' + F + 'font-size:12px;line-height:18px;color:#6B8590">'
    + '<a href="https://alkyonfishing.com" style="color:#0B2230;font-weight:bold;text-decoration:none">alkyonfishing.com</a><br>'
    + E(t.foot).replace('info@alkyonfishing.com', '<a href="mailto:info@alkyonfishing.com" style="color:#6B8590">info@alkyonfishing.com</a>')
    + '</td></tr></table></td></tr></table></body></html>';
};
/* m-safety-mail: email ασφαλείας προς την επαφή μέσω Resend. Αποστολέας info@ (Dinos 22/12: κάθε email από info@alkyonfishing.com).
   Πετά σφάλμα σε κάθε μη 2xx, ώστε το notify() να ΜΗ μετρήσει το κανάλι ως παραδομένο (ο κύκλος των 5′ ξαναδοκιμάζει). Ποτέ το κλειδί στο μήνυμα. */
export const SAFE_FROM = 'Alkyon <info@alkyonfishing.com>';
export function resendMail(F, key, { from = SAFE_FROM, ms = SEND_MS - 3000 } = {}) {
  /* έλεγχος κανόνα 18: το αίτημα κόβεται ΠΡΙΝ από το όριο του timedSend (αλλιώς ένα email που το Resend δέχτηκε αργά θα μετρούσε «δεν παραδόθηκε»
     και θα έφευγε δεύτερο στον επόμενο κύκλο)· στο σφάλμα μένει μόνο ο κωδικός HTTP (το σώμα μπορεί να έχει τη διεύθυνση της επαφής). */
  const clean = x => String(x == null ? '' : x).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ');
  return async o => {
    const to = String((o && o.to) || '').trim();
    if (!/^[^\s@<>,;]+@[^\s@<>,;.]+(\.[^\s@<>,;.]+)+$/.test(to)) throw new Error('Resend: άκυρη διεύθυνση επαφής');
    const r = await F('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(Math.max(1000, ms)), headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], reply_to: WL_REPLY, subject: clean(o.subject || 'Alkyon').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Alkyon', text: clean(o.text) }) });
    if (!r.ok) throw new Error('Resend ' + r.status);
    return true;
  };
}
export function waitlistMails(row, n = {}) {
  const L = row.lang === 'el' ? 'el' : 'en', t = WL_T[L];
  const welcome = { from: WL_FROM, to: [row.email], reply_to: WL_REPLY, subject: t.subject, text: wlText(t), html: wlHtml(t, L),
    headers: { 'List-Unsubscribe': '<mailto:' + WL_REPLY + '?subject=unsubscribe>' } };
  const when = new Intl.DateTimeFormat('el-GR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }).format(new Date(row.created_at || Date.now()));
  const fail = n.failed ? '\n\n⚠ Το email καλωσορίσματος ΔΕΝ στάλθηκε μετά από ' + WL_MAX_TRIES + ' προσπάθειες (' + String(n.err || '').slice(0, 200) + ').' : '';
  const admin = { from: WL_FROM, to: [WL_ADMIN], subject: 'Alkyon · νέα εγγραφή στη λίστα' + (n.failed ? ' (χωρίς καλωσόρισμα)' : ''),
    text: 'Νέα εγγραφή στη λίστα «Ειδοποίησέ με» του alkyonfishing.com:\n\nEmail: ' + row.email + '\nΓλώσσα: ' + (L === 'el' ? 'Ελληνικά' : 'English') + '\nΏρα: ' + when + fail + '\n\nΌλη η λίστα: Supabase › Table Editor › waitlist' };
  return { welcome, admin };
}
export async function waitlistStep({ sb, F, key, log = () => {}, now = () => new Date().toISOString(), limit = 10 }) {
  const send = async m => { const r = await F('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(m) });
    if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 160)); return r.json().catch(() => ({})); };
  const rows = (await sb(`waitlist?welcomed_at=is.null&mail_tries=lt.${WL_MAX_TRIES}&select=id,email,lang,created_at,mail_tries&order=id.asc&limit=${limit}`)) || [];
  const out = { sent: 0, failed: 0, admin: 0 };
  for (const r of rows) {
    const got = (await sb(`waitlist?id=eq.${r.id}&welcomed_at=is.null`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ welcomed_at: now() }) })) || [];
    if (!got.length) continue;   // την πήρε ήδη άλλη εκτέλεση
    const m = waitlistMails(r);
    try { await send(m.welcome); out.sent++; }
    catch (e) {
      out.failed++; const tries = (r.mail_tries || 0) + 1;
      log('waitlist: ' + e.message);
      await sb(`waitlist?id=eq.${r.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(tries >= WL_MAX_TRIES ? { mail_tries: tries } : { welcomed_at: null, mail_tries: tries }) }).catch(() => {});
      if (tries < WL_MAX_TRIES) continue;
      try { await send(waitlistMails(r, { failed: true, err: e.message }).admin); out.admin++; } catch (e2) { log('waitlist: admin ' + e2.message); }
      continue;
    }
    try { await send(m.admin); out.admin++; } catch (e) { log('waitlist: admin ' + e.message); }
  }
  return out;
}

export async function run({ env, fetch: F0 = fetch, sendMail, log = console.log, PF = null, webpush = null, budgetMs = BUDGET_MS, netMs = NET_MS, sendMs = SEND_MS, tgRetryWaitMs = 2000, only = null, learnOpen = false }) {
  const T0 = Date.now(), F = timedFetch(F0, netMs);
  { const log_ = log; log = (...a) => log_(...a.map(x => typeof x === 'string' ? maskTok(x) : x)); }   /* m-safety-srv-1 δ */
  if (webpush && typeof webpush.sendNotification === 'function') { const wp0 = webpush; webpush = Object.assign(Object.create(wp0), { sendNotification: timedSend((s, p, o) => wp0.sendNotification(s, p, o), sendMs, 'push') }); }
  /* m-safety-mail (Dinos 23/12/2026 22:10 «Ναι»): στο Supabase ο έλεγχος έτρεχε με sendMail = null, άρα επαφή ΜΟΝΟ με email δεν ειδοποιούνταν ποτέ
     (το workflow του GitHub που έστελνε με SMTP είναι κλειστό από 27/10). Χωρίς δικό του sendMail, ο server στέλνει μέσω Resend όταν υπάρχει κλειδί. */
  if (typeof sendMail !== 'function' && env.RESEND_API_KEY) sendMail = resendMail(F, env.RESEND_API_KEY, { ms: sendMs - 3000 });
  if (typeof sendMail === 'function') sendMail = timedSend(sendMail, sendMs, 'email');
  const URL_ = env.SUPABASE_URL, KEY = env.SUPABASE_SERVICE_KEY, TG = env.TELEGRAM_BOT_TOKEN;
  if (!URL_ || !KEY) { log('Λείπουν τα SUPABASE_URL / SUPABASE_SERVICE_KEY.'); return { ok: false }; }
  const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
  const sb = async (path, opt = {}) => {
    const r = await F(URL_ + '/rest/v1/' + path, { ...opt, headers: { ...H, ...(opt.headers || {}) } });
    if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + (await r.text()).slice(0, 160));
    const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  // 1.14.87 (P1.3a): οι ρυθμίσεις βαθμολόγησης του χρήστη (προφίλ ψαρέματος, είδος-στόχος, όρια), ώστε ο server να βγάζει τον ίδιο βαθμό με την εφαρμογή του.
  // Ο κανόνας είναι ο PF.userPrefs (forecast.js)· εδώ μόνο διαβάζονται οι πηγές του. Αν κάτι αποτύχει, ισχύει ό,τι ίσχυε (σκάφος, προεπιλεγμένα όρια).
  const PREFS = new Map();
  const prefsOf = async (uid, places) => { const none = { prof: null, sp: null, limits: null, src: null };
    if (!PF.userPrefs) return none; let c = uid ? PREFS.get(uid) : null;
    if (uid && !c) { c = { settings: null, lastProf: null };
      try { const a = await sb(`records?user_id=eq.${encodeURIComponent(uid)}&kind=eq.settings&id=eq.main&select=data&limit=1`); c.settings = a && a[0] && a[0].data || null; } catch (e) { }
      try { const a = await sb(`records?user_id=eq.${encodeURIComponent(uid)}&kind=in.(trips,bites)&deleted=eq.false&select=p:data->>prof,s:data->>src&order=updated_at.desc&limit=8`); c.lastProf = ((a || []).find(x => x && x.p && x.s !== 'watch') || {}).p || null; } catch (e) { }   // όχι οι καταγραφές του ρολογιού: γράφονται πάντα ως «σκάφος»
      PREFS.set(uid, c); }
    try { return PF.userPrefs({ places: places || [], settings: c && c.settings, lastProf: c && c.lastProf }); } catch (e) { return none; } };
  /* m-tg-retry: το σφάλμα κρατά ΤΙ έγινε (net = δεν ήρθε απάντηση, timeout, status = HTTP της απάντησης), ώστε να μη διαβάζεται το μήνυμα.
     o.ms = δικό του όριο χρόνου για αυτό το αίτημα (η επανάληψη του getUpdates). */
  const tg = async (method, body, o) => {
    let r; try { r = await F(`https://api.telegram.org/bot${TG}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...(o && o.ms ? { signal: AbortSignal.timeout(o.ms) } : {}) }); }
    catch (e) { const n = String(e && e.name || ''); throw Object.assign(new Error(maskTok(e && e.message || e)), { tg: true, net: true, timeout: n === 'TimeoutError' || n === 'AbortError' }); }   /* m-safety-srv-1 δ: σφάλμα δικτύου μπορεί να περιέχει το URL με το token */
    const j = await r.json().catch(() => ({})); if (!j.ok) throw Object.assign(new Error(maskTok('Telegram ' + (j.description || r.status))), { tg: true, status: +r.status || 0 }); return j.result;
  };
  /* m-tg-retry: getUpdates με ΜΙΑ επανάληψη μετά από ~2″, μόνο για στιγμιαίο σφάλμα σύνδεσης ή 5xx που ήρθε γρήγορα (< 5″).
     Όχι μετά από timeout (θα έτρωγε τον χρόνο των βημάτων ασφαλείας), όχι για 4xx / 409 / 429 (ρύθμιση ή όριο: μετρά αμέσως).
     Ασφαλές: τίποτα δεν έχει επεξεργαστεί ακόμη και το offset είναι το ίδιο. */
  /* το callback_data έχει όριο 64 bytes· αν δεν χωρά ο αριθμός της ερώτησης, μένει το παλιό σχήμα */
  const okData = (id, iso) => { const d = 'ok:' + id + ':' + Math.floor(Date.parse(iso) / 1000); return d.length <= 64 ? d : 'ok:' + id; };
  const TG_RETRY_FAST_MS = 5000, TG_RETRY_MS = 5000;
  const tgUpdates = async body => {
    const t0 = Date.now();
    try { return await tg('getUpdates', body); }
    catch (e) {
      const st = +e.status || 0;
      if (!(Date.now() - t0 < TG_RETRY_FAST_MS && !e.timeout && (e.net || (st >= 500 && st < 600)))) throw e;
      await new Promise(r => setTimeout(r, tgRetryWaitMs));
      const res = await tg('getUpdates', body, { ms: TG_RETRY_MS });
      stats.tgRetry = (stats.tgRetry || 0) + 1; log0('Telegram updates retry ok (1η προσπάθεια: ' + e.message + ')');
      return res;
    }
  };
  const stats = { linked: 0, start: 0, alert: 0, clear: 0, ping: 0, silence: 0, lowbat: 0, ok: 0, fc: 0, pa: 0, squid: 0 };
  /* 25/11/2026 (A1 · S1): χρόνοι ανά ομάδα βημάτων και προϋπολογισμός χρόνου (βλ. BUDGET_MS) */
  const TM = {}; let tPrev = T0;
  const mark = k => { const n = Date.now(); TM[k] = n - tPrev; tPrev = n; };
  const late = () => Date.now() - T0 > budgetMs;
  const skip = k => { (stats.skip = stats.skip || []).push(k); log0('budget: ' + k + ' παραλείφθηκε στα ' + (Date.now() - T0) + ' ms (τρέχει στην επόμενη εκτέλεση)'); };
  const PING_WAIT_MIN = 15, LOWBAT = 10;
  // 1.9.50: τα σφάλματα των βημάτων μαζεύονται (για ειδοποίηση στους διαχειριστές στο τέλος· βλ. βήμα 9)
  const ERRS = [], log0 = log;
  const STEP_ERR = /^(Telegram updates|Telegram send|Email send|Telegram ping|safety read|late friends|port note decide|port notes|weekly|morning|Forecast job|Πίεση|Πίεση Telegram|Πίεση \(Open-Meteo\)|community push|squid|squid fc|squid notif_log|Καιρός εξόδου|bite stats|waitlist)$/;
  log = m => { log0(m); const t = String(m), k = t.split(':')[0].trim(); if (STEP_ERR.test(k)) ERRS.push({ k, m: t.slice(0, 300) }); };
  /* small-1203 (5/12/2026): ποια από τα παραπάνω είναι ο έλεγχος ασφαλείας (βήματα 1–5). Το heartbeat γράφει πόσες συνεχόμενες εκτελέσεις
     είχαν σφάλμα σε αυτά (safeFails) και το watchdog του GitHub ειδοποιεί στις 3, ανεξάρτητα από το Telegram του server. */
  const SAFE_ERR = /^(Telegram updates|Telegram send|Email send|Telegram ping|safety read|late friends)$/;
  /* 1.14.83 (P0.6): βήματα που τρέχουν «κάθε ~15′» δεν εξαρτώνται από το ακριβές λεπτό του cron: κρατιέται πότε έτρεξαν τελευταία φορά
     με επιτυχία (job_state). Αν ο cron αργήσει ή χάσει μια εκτέλεση, το βήμα τρέχει στην επόμενη. Χωρίς τον πίνακα (παλιό σχήμα): όπως πριν. */
  const jobs = {};
  const stepDue = async (name, periodMs) => {
    try { const ok = await claimStep(sb, name, periodMs, Date.now()); jobs[name] = { known: true }; return ok; }
    /* χωρίς τον πίνακα job_state (πριν το migration): τρέχει σε κάθε εκτέλεση· οι ειδοποιήσεις δεν διπλασιάζονται (notif_log) */
    catch (e) { jobs[name] = { known: false }; return true; } };
  const stepOk = async (name) => { if (!jobs[name] || !jobs[name].known) return;
    const at = new Date().toISOString();
    await sb(`job_state?name=eq.${encodeURIComponent(name)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ last_ok: at }) }).catch(e => log('job_state: ' + e.message)); };
  const patch = (id, o) => sb(`safety_trips?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(o) });
  /* m-safety-server: ατομικό «πάρσιμο» μιας γραμμής safety_trips. Επιστρέφει true μόνο αν αυτή η εκτέλεση άλλαξε τη γραμμή (Prefer return=representation).
     Αν η βάση δεν απαντήσει, δεν στέλνει (η επόμενη εκτέλεση ξαναδοκιμάζει) — καλύτερα 5′ αργότερα παρά διπλό ή χωρίς κλείδωμα. */
  const claim = async (id, cond, o) => { try { const up = await sb(`safety_trips?id=eq.${encodeURIComponent(id)}&${cond}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(o) }); return Array.isArray(up) && up.length === 1; } catch (e) { log('safety read: claim ' + e.message); return false; } };
  /* m-safety-srv-1: υπάρχουν οι νέες στήλες; (μία ανάγνωση ανά εκτέλεση, μόνο όταν χρειαστεί) Χωρίς αυτές: συμπεριφορά όπως πριν. */
  let SRV1 = null;
  const srv1 = async () => { if (SRV1 == null) SRV1 = await sb('safety_trips?select=fail_at,fail_due,undeliv_at,nochan&limit=1').then(() => true, () => false); return SRV1; };
  const noChan = (t, c) => !c || (!c.tg_chat_id && !c.email) || !!(t && t.nochan);
  /* m-safety-contact (Dinos 24/12 08:38): λογαριασμοί ελέγχου (π.χ. του Google Play, που τα ρομπότ του πατούν «Έναρξη» μετά από κάθε ανέβασμα).
     Πίνακας safety_quiet, τον διαβάζει μόνο ο server. Για αυτούς: κανένα μήνυμα διαχειριστή, δεν μετρά ως βλάβη· οι ειδοποιήσεις προς τη δική τους
     επαφή δουλεύουν κανονικά. Χωρίς τον πίνακα (πριν από το SQL) ή με σφάλμα ανάγνωσης: κανείς δεν είναι «ήσυχος» (όπως πριν). Μία ανάγνωση ανά εκτέλεση. */
  let QUIET = null;
  const quietSet = async () => { if (QUIET == null) { try { QUIET = new Set(((await sb('safety_quiet?select=user_id')) || []).filter(r => r && r.user_id).map(r => String(r.user_id))); } catch (e) { QUIET = new Set(); } if (QUIET.size) log0('safety quiet: ' + QUIET.size + ' λογαριασμοί ελέγχου'); } return QUIET; };
  const isQuiet = async t => !!(t && t.user_id) && (await quietSet()).has(String(t.user_id));
  /* καμία παράδοση: ξεκλείδωμα (μόνο αν η γραμμή είναι ακόμα όπως την αφήσαμε), ειδοποίηση διαχειριστών και push στον ψαρά — μία φορά ανά 30′ ανά έξοδο.
     m-safety-srv-1 α: SAFE_RETRY_MIN μετά την πρώτη αποτυχία (ή αμέσως χωρίς κανάλι) → undeliv_at + ΕΝΑ τελικό μήνυμα· ο έλεγχος καθυστέρησης την προσπερνά ώσπου να αλλάξει η ώρα επιστροφής. */
  const undoClaim = async (t, cond, o, kind, c) => {
    const nowMs = Date.now(), has = await srv1();
    const sameDue = t.fail_due && Date.parse(t.fail_due) === Date.parse(t.due_at);
    const first0 = has && t.fail_at && sameDue ? Date.parse(t.fail_at) : NaN, none = noChan(t, c);
    const final = has && (none || (Number.isFinite(first0) && nowMs - first0 >= SAFE_RETRY_MIN * 60000));
    const o2 = Object.assign({}, o); if (has && !Number.isFinite(first0)) { o2.fail_at = new Date(nowMs).toISOString(); o2.fail_due = t.due_at; }
    try { await sb(`safety_trips?id=eq.${encodeURIComponent(t.id)}&${cond}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(o2) }); } catch (e) { log('safety read: unclaim ' + e.message); }
    const why = !c ? 'χωρίς επαφή' : (!c.tg_chat_id && !c.email) ? 'η επαφή δεν έχει Telegram/email' : (t && t.nochan) ? 'η έξοδος ξεκίνησε χωρίς αυτόματη ειδοποίηση' : 'Telegram/email απέτυχαν';
    /* m-safety-contact: ένα μήνυμα ανά αιτία. «Χωρίς κανάλι» (χωρίς επαφή / επαφή χωρίς Telegram και email / έξοδος χωρίς αυτόματη ειδοποίηση) ΔΕΝ είναι βλάβη
       του server: γράφεται με κλειδί έξω από STEP_ERR / SAFE_ERR, άρα ούτε σύνοψη σφαλμάτων ούτε safeFails για τον φύλακα· μένει το ένα μήνυμα πιο κάτω.
       Πραγματική αποτυχία καναλιού («Telegram / email απέτυχαν») μένει βλάβη. Λογαριασμός ελέγχου: ούτε βλάβη ούτε μήνυμα διαχειριστή. */
    const quiet = await isQuiet(t);
    log((quiet ? 'safety quiet: ' : none ? 'safety nochan: ' : 'Telegram send: ') + kind + ' ΔΕΝ παραδόθηκε (' + why + ') ' + t.id);
    let giveUp = false;
    if (final) giveUp = await claim(t.id, 'undeliv_at=is.null&status=eq.active&due_at=eq.' + encodeURIComponent(t.due_at), { undeliv_at: new Date(nowMs).toISOString(), fail_due: t.due_at });   /* ατομικά: ένα τελικό μήνυμα, όσες εκτελέσεις κι αν τρέχουν */
    if (final && !giveUp) return;
    if (quiet) return;
    if (!final) {
      const slot = Math.floor(nowMs / (30 * 60000)), key = 'safefail:' + kind + ':' + t.id + ':' + slot;
      let first = true;
      try { const ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (t.user_id + '|' + key).slice(0, 250), user_id: t.user_id, at: new Date().toISOString(), kind: 'safety', title: 'safety fail', body: why }) }); first = Array.isArray(ins) && ins.length === 1; } catch (e) { first = true; }
      if (!first) return;
    }
    const tail = giveUp ? (none ? ' Τελευταίο μήνυμα για αυτή την ώρα επιστροφής.' : ' Τελευταίο μήνυμα· οι προσπάθειες συνεχίζουν αραιά (ανά ' + SAFE_RETRY_SLOW_MIN + '′, ως ' + SAFE_RETRY_MAX_H + ' ώρες).') : none ? '' : ' Νέα προσπάθεια σε ~5′' + (has ? ' (το πολύ ' + SAFE_RETRY_MIN + '′ συνολικά).' : '.');
    try { if (TG) for (const ch of await adminChats()) await tg('sendMessage', { chat_id: ch, text: '⚠️ Alkyon ασφάλεια: η ειδοποίηση «' + kind + '» για την έξοδο ' + t.id + ' (' + (t.user_name || '?') + ') ΔΕΝ παραδόθηκε: ' + why + '.' + tail }).catch(() => {}); } catch (e) {}
    if (webpush) try {
      const pl = { id: 'safefail:' + t.id, kind: 'sos', tag: 'safefail-' + t.id, url: '#map', title: safetyMsg('failPush', t).title, body: safetyMsg('failPush', t).body };
      for (const r of ((await sb(`push_subs?user_id=eq.${encodeURIComponent(t.user_id)}&select=id,sub`)) || [])) { try { await webpush.sendNotification(r.sub, JSON.stringify(pl), { TTL: 3600, urgency: 'high' }); } catch (e) {} }
    } catch (e) {}
  };
  /* m-safety-srv-1 β: ορφανές έξοδοι του ίδιου χρήστη. Μόνο 'active' (όχι 'alerted': εκεί η επαφή έχει ήδη ειδοποιηθεί και περιμένει «επέστρεψε»),
     μόνο όσες έχουν περάσει την ώρα επιστροφής, ποτέ η ίδια. Χωρίς μήνυμα στην επαφή. */
  const supersede = async (t) => { if (!t || !t.user_id || !t.id || env.SAFE_SUPERSEDE !== '1') return 0;
    try { const up = await sb(`safety_trips?user_id=eq.${encodeURIComponent(t.user_id)}&status=eq.active&id=neq.${encodeURIComponent(t.id)}&due_at=lt.${encodeURIComponent(new Date().toISOString())}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status: 'superseded' }) });
      const n = Array.isArray(up) ? up.length : 0; if (n) { stats.superseded = (stats.superseded || 0) + n; log('safety: ' + n + ' ορφανές έξοδοι έκλεισαν (superseded) με τη νέα ' + t.id); } return n; }
    catch (e) { log('safety read: supersede ' + e.message); return 0; } };
  // 1.9.19: τα Telegram των διαχειριστών (app_admins → το δικό τους Telegram από safety_contacts.self_chat_id)
  let ADM = null;
  const adminChats = async () => {
    if (ADM) return ADM;
    const a = (await sb('app_admins?select=user_id').catch(() => [])) || [];
    if (!a.length) return (ADM = []);
    const c = (await sb(`safety_contacts?user_id=in.(${a.map(x => x.user_id).join(',')})&select=self_chat_id`).catch(() => [])) || [];
    return (ADM = c.map(x => Number(x.self_chat_id)).filter(x => x && !isNaN(x)));
  };
  const contactOf = async uid => { const r = await sb(`safety_contacts?user_id=eq.${uid}&select=*`); return r && r[0]; };
  /* m-safety-contact (έλεγχος 24/12, Dinos 10:42 «Ναι»): στους κύκλους του scheduler η επαφή διαβάζεται με αυτό, ΠΡΙΝ από κάθε κλείδωμα / σημείωση.
     Σφάλμα ανάγνωσης (βάση 5xx) = βλάβη «safety read», η έξοδος μένει όπως ήταν και ο επόμενος κύκλος ξαναδοκιμάζει· οι υπόλοιπες έξοδοι του ίδιου κύκλου
     συνεχίζουν. Πριν: το σφάλμα σταματούσε όλη την εκτέλεση, και όπου είχε προηγηθεί κλείδωμα (1η / 2η ειδοποίηση, «ξεκίνησε») το μήνυμα χανόταν οριστικά.
     Επιστρέφει null στο σφάλμα, αλλιώς { c } (το c μπορεί να είναι κενό = δεν υπάρχει επαφή). */
  const contactTry = async uid => { try { return { c: await contactOf(uid) }; } catch (e) { log('safety read: contact ' + e.message); return null; } };

  // 1) Σύνδεση επαφών Telegram: /start ΚΩΔΙΚΟΣ
  if (TG) {
    try {
      const ups = await tgUpdates( { timeout: 0, allowed_updates: ['message', 'callback_query'] });
      /* m-tg-retry: κάθε update σε δικό του try. Απάντηση 4xx του Telegram (μπλοκαρισμένο bot, παλιό κουμπί) → γράφεται, προσπερνιέται και
         ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ, αλλιώς το ίδιο update ξαναπαίζει κάθε 5′. Οτιδήποτε άλλο (βάση, δίκτυο) → σταματά εκεί: επιβεβαιώνονται μόνο τα
         προηγούμενα και αυτό ξαναδοκιμάζεται στον επόμενο κύκλο (είναι ασφαλές: το «Είμαι καλά» γράφει μόνο όταν εκκρεμεί ερώτηση). */
      let last = null, stopErr = null;
      for (const u of ups || []) {
       try {
        const cq = u.callback_query;
        // 1.9.19: έγκριση/απόρριψη σημειώσεων λιμανιών από διαχειριστή (κουμπιά ✅/❌)
        if (cq && typeof cq.data === 'string' && /^pn:(ok|no):[0-9a-f-]{36}$/.test(cq.data)) {
          const chat = cq.message && cq.message.chat && cq.message.chat.id;
          const [, act, id] = cq.data.split(':');
          try {
            const chats = await adminChats();
            if (chats.includes(Number(chat))) {
              await sb(`port_notes?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: act === 'ok' ? 'ok' : 'rejected' }) });
              await tg('answerCallbackQuery', { callback_query_id: cq.id, text: act === 'ok' ? 'Εγκρίθηκε' : 'Απορρίφθηκε' });
              if (cq.message) await tg('editMessageText', { chat_id: chat, message_id: cq.message.message_id, text: (cq.message.text || '') + (act === 'ok' ? '\n\n✅ Εγκρίθηκε: φαίνεται σε όλους.' : '\n\n❌ Απορρίφθηκε.') }).catch(() => null);
              stats.pn = (stats.pn || 0) + 1;
            } else await tg('answerCallbackQuery', { callback_query_id: cq.id, text: 'Μόνο για διαχειριστές.' });
          } catch (e) { log('port note decide: ' + e.message); }
          last = u.update_id; continue;
        }
        if (cq && typeof cq.data === 'string' && cq.data.startsWith('ok:')) {
          /* m-tg-retry: το κουμπί γράφει ΠΟΙΑ ερώτηση απαντά: ok:<έξοδος>:<δευτερόλεπτο του ping_at>. Τα κουμπιά πριν από αυτή την έκδοση δεν έχουν το τρίτο μέρος. */
          const [, tripId, pingS] = cq.data.split(':'), pingTs = /^\d{9,11}$/.test(pingS || '') ? +pingS : 0;
          const rows = await sb(`safety_trips?id=eq.${encodeURIComponent(tripId)}&select=user_id,ping_at,hb_at,last_at,created_at,silence_sent,lang`);
          const c = rows && rows[0] ? await contactOf(rows[0].user_id) : null;
          const chat = cq.message && cq.message.chat && cq.message.chat.id;
          /* η απάντηση στο κουμπί είναι «όσο προλάβει» (το Telegram την απορρίπτει όταν το πάτημα είναι παλιό)· δεν κόβει ό,τι ακολουθεί */
          /* m-tg-en: γλώσσα = της εξόδου· χωρίς έξοδο, η γλώσσα του Telegram του χρήστη (ελληνικά μόνο αν είναι el) */
          const lt = rows && rows[0] ? rows[0] : { lang: /^el/i.test(String(cq.from && cq.from.language_code || 'el')) ? 'el' : 'en' };
          const answer = text => tg('answerCallbackQuery', { callback_query_id: cq.id, text }).catch(e => { log0('Telegram answer: ' + e.message); });
          if (c && c.self_chat_id != null && Number(c.self_chat_id) === Number(chat)) {
            /* Γράφει μόνο όταν το πάτημα απαντά στην ερώτηση που ΕΚΚΡΕΜΕΙ. Έτσι ένα πάτημα που ξαναπαίζει (ή παλιό κουμπί) δεν ξαναγράφει hb_at
               και δεν σβήνει μια νεότερη ερώτηση (θα κρατούσε σβηστό τον έλεγχο σιωπής).
               - κουμπί με αριθμό ερώτησης: πρέπει να είναι η τρέχουσα (ping_at)· αν το ping_at δεν πρόλαβε να γραφτεί, η ερώτηση να είναι μετά το τελευταίο σημάδι
               - παλιό κουμπί χωρίς αριθμό (μεταβατικό): η ώρα του μηνύματος να ταιριάζει με το ping_at, ή (χωρίς ping_at) να είναι μετά το τελευταίο σημάδι */
            const t0 = rows[0], hb = Date.parse(t0.hb_at || t0.last_at || t0.created_at || '') || 0, cur = t0.ping_at ? Math.floor(Date.parse(t0.ping_at) / 1000) : 0;
            const asked = pingTs ? pingTs * 1000 : (+(cq.message && cq.message.date) || 0) * 1000;
            /* παλιό κουμπί (χωρίς αριθμό) με ερώτηση που εκκρεμεί: δεκτό μόνο αν είναι το μήνυμα ΑΥΤΗΣ της ερώτησης (η ώρα του ως 2′ από το ping_at) */
            const msgS = +(cq.message && cq.message.date) || 0;
            const stale = !!(cur && (pingTs ? pingTs !== cur : !(msgS && Math.abs(msgS - cur) <= 120)));
            if (!stale && (cur || (asked && asked > hb))) {
              await patch(tripId, { hb_at: new Date().toISOString(), ping_at: null });
              await answer(safetyMsg('okThanks', lt));
              await tg('sendMessage', { chat_id: chat, text: safetyMsg(t0.silence_sent ? 'okDoneSil' : 'okDone', lt) });
              stats.ok++;
            } else await answer(safetyMsg(stale ? 'okStale' : 'okNone', lt));
          } else await answer(safetyMsg('okNoTrip', lt));
          last = u.update_id; continue;
        }
        const m = u.message; if (!m || !m.text || !m.chat || m.chat.id == null) { last = u.update_id; continue; }   /* m-tg-retry: χωρίς chat δεν υπάρχει σε ποιον να απαντήσουμε */
        const mm = m.text.match(/^\/start\s+([A-Za-z0-9]{6,32})/); if (!mm) { last = u.update_id; continue; }
        const name = [m.from && m.from.first_name, m.from && m.from.last_name].filter(Boolean).join(' ') || 'Επαφή';
        const byTg = await sb(`safety_contacts?tg_code=eq.${encodeURIComponent(mm[1])}&select=user_id`);
        if (byTg && byTg[0]) {
          await sb(`safety_contacts?user_id=eq.${byTg[0].user_id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ tg_chat_id: m.chat.id, tg_name: name }) });
          await tg('sendMessage', { chat_id: m.chat.id, text: 'Συνδέθηκες ως επαφή ασφαλείας στο Alkyon. Θα λαμβάνεις ειδοποίηση αν κάποιος που ψαρεύει δεν γυρίσει στην ώρα του ή χαθεί η επαφή μαζί του.' });
          stats.linked++; last = u.update_id; continue;
        }
        const bySelf = await sb(`safety_contacts?self_code=eq.${encodeURIComponent(mm[1])}&select=user_id`).catch(() => null);
        if (bySelf && bySelf[0]) {
          await sb(`safety_contacts?user_id=eq.${bySelf[0].user_id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ self_chat_id: m.chat.id }) });
          await tg('sendMessage', { chat_id: m.chat.id, text: 'Το Telegram σου συνδέθηκε με το Alkyon. Όταν είσαι σε έξοδο και χαθεί η επαφή με το κινητό σου, θα σε ρωτάω εδώ «είσαι καλά;» πριν ειδοποιήσω την επαφή ασφαλείας σου.' });
          stats.linked++; last = u.update_id; continue;
        }
        await tg('sendMessage', { chat_id: m.chat.id, text: 'Ο σύνδεσμος δεν είναι έγκυρος. Ζήτα νέο από τον φίλο σου.' });
       } catch (e) {
         const st = +e.status || 0;
         if (e.tg && (st === 400 || st === 403)) log0('Telegram update ' + u.update_id + ' προσπεράστηκε: ' + e.message);   /* 400 = παλιό / άκυρο για αυτό το update, 403 = ο χρήστης μπλόκαρε το bot */
         else { stopErr = e; break; }
       }
       last = u.update_id;
      }
      if (last != null) { try { await tgUpdates({ offset: last + 1, timeout: 0 }); } catch (e2) { if (!stopErr) throw e2; log0('Telegram offset: ' + e2.message); } }
      if (stopErr) throw stopErr;
    } catch (e) { log('Telegram updates: ' + e.message); }
  }

  /* m-safety-mail (Dinos 23/12/2026 22:24 «Ναι», Ε1.7): «Δεν γύρισε» και «σιωπή» πάνε ΠΑΝΤΑ σε Telegram + email (mail = true)·
     «ξεκίνησε», «γύρισε», «χαμηλή μπαταρία», παράταση: email μόνο όταν η επαφή δεν έχει Telegram ή το Telegram απέτυχε.
     Εξαίρεση (κρίση μας, να το δει ο Dinos): «γύρισε» / παράταση ΜΕΤΑ από συναγερμό ή μήνυμα σιωπής πάνε και στα δύο, όπως εκείνα
     (αλλιώς όποιος διαβάζει μόνο email βλέπει συναγερμό χωρίς λήξη). */
  const notify = async (c, text, trip, withLoc, mail = false, kind = '') => {
    let sent = 0;
    if (c && c.tg_chat_id && TG) {
      try { await tg('sendMessage', { chat_id: c.tg_chat_id, text }); if (withLoc && trip.last_lat != null) await tg('sendLocation', { chat_id: c.tg_chat_id, latitude: trip.last_lat, longitude: trip.last_lon }); sent++; }
      catch (e) { log('Telegram send: ' + e.message); }
    }
    if (c && c.email && sendMail && (mail || !sent)) {
      try { await sendMail({ to: c.email, subject: safetySubject(kind, trip), text }); sent++; }
      catch (e) { log('Email send: ' + e.message); }
    }
    return sent;
  };
  const who = t => (t.user_name || 'Ο φίλος σου');
  const startText = (t, c) => safetyMsg('start', t, { selfTg: !!(c && c.self_chat_id != null && TG) });   /* m-safety-text: ο έλεγχος σιωπής αναφέρεται μόνο όταν μπορεί να τρέξει (δικό του Telegram) */   /* r-sos: γλώσσα, ώρα, τύπος εξόδου του ψαρά */
  const doneText = t => safetyMsg('done', t);
  const nowIso = new Date().toISOString();

  // Άμεση ενημέρωση από την εφαρμογή (phase: start | end) για μία έξοδο ενός χρήστη. Δεν τρέχει τα υπόλοιπα βήματα.
  // 1.9.61: το βήμα της Κοινότητας ως συνάρτηση, ώστε να τρέχει και αμέσως όταν κάποιος ανεβάζει ψάρι / κάνει like / σχόλιο
  const commStep = async () => {
  // 7β) 1.9.25: Κοινότητα, σαν τα κοινωνικά δίκτυα:
  //   (α) νέο ψάρι από άλλον χρήστη → push σε όσους έχουν «Νέα στην Κοινότητα» (places[].comm !== 'off'). Αν είναι πολλά, ένα μήνυμα «3 νέα ψάρια».
  //   (β) like ή σχόλιο σε δική σου ανάρτηση → push σε σένα (places[].commre !== 'off').
  //   Όχι στις ώρες ησυχίας (23:00–07:00 Κύπρου). Μία φορά ανά γεγονός (notif_log, ignore-duplicates). Όριο: το (α) το πολύ μία φορά ανά 30 λεπτά ανά χρήστη.
  if (webpush) {
    try {
      const since = new Date(Date.now() - 6 * 60000).toISOString();
      const enc = encodeURIComponent(since);
      // 1.9.56: τα νέα ψάρια των τελευταίων 2 ωρών (όχι μόνο 6′), ώστε όποιος κόπηκε από το όριο των 30′ να τα πάρει αργότερα σε ένα μήνυμα, αντί να χάνονται
      const encP = encodeURIComponent(new Date(Date.now() - 2 * 3600000).toISOString());
      const postsAll = (await sb(`community_posts?created_at=gt.${encP}&hidden=eq.false&select=id,user_id,author,species,latin,kg,cond,created_at&order=created_at.asc`).catch(() => [])) || [];
      const posts = postsAll.filter(p => p.created_at > since);
      const likes = (await sb(`community_likes?created_at=gt.${enc}&select=post_id,user_id,created_at`).catch(() => [])) || [];
      const coms = (await sb(`community_comments?created_at=gt.${enc}&hidden=eq.false&select=id,post_id,user_id,author,body,created_at`).catch(() => [])) || [];
      // 1.9.65: νέες αναφορές (→ διαχειριστές) και η περίληψη της εβδομάδας (Κυριακή 20:00–20:59 Κύπρου)
      const repsNew = (await sb(`community_reports?created_at=gt.${enc}&select=id,post_id,comment_id,reason,created_at`).catch(() => [])) || [];
      // 1.14.118: Κυριακή 20:00–20:59 στην ώρα του κάθε χρήστη. Σε κάποια ζώνη ώρας του κόσμου είναι Κυριακή 20:xx μόνο από Κυριακή 06:00 ως Δευτέρα 09:00 UTC.
      const wkDue = sunEveAnywhere();
      if (postsAll.length || likes.length || coms.length || repsNew.length || wkDue) {
        const quietFor = rows => quietAt(userTz(rows));
        const subsAll = (await sb('push_subs?select=id,user_id,sub,places').catch(() => [])) || [];
        const byUser = {}; for (const r of subsAll) (byUser[r.user_id] = byUser[r.user_id] || []).push(r);
        const flag = (rows, k) => !(rows.find(r => (r.places || []).find(p => p && p[k] === 'off')));
        const isEn = rows => !!(rows.find(r => (r.places || []).find(p => p && p.lang === 'en')));
        const quietOn = rows => !(rows.find(r => (r.places || []).find(p => p && p.quiet === 'off')));
        // 1.9.63: «μόνο όσους ακολουθώ» (places[].comm === 'follow', places[].follow = [user_id])
        const followOf = rows => { for (const r of rows) for (const p of (r.places || [])) if (p && p.comm === 'follow') return new Set(Array.isArray(p.follow) ? p.follow : []); return null; };
        const send = async (uid, key, kind, title, body) => {
          const rows = byUser[uid] || []; // 1.9.56: γράφεται στο ιστορικό (Ειδοποιήσεις της εφαρμογής) ακόμα κι αν το κινητό δεν έχει ενεργή συνδρομή push
          const at = new Date().toISOString();
          let ins = null; try { ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (uid + '|' + key).slice(0, 250), user_id: uid, at, kind, title, body }) }); } catch (e) { return; }
          if (Array.isArray(ins) && !ins.length) return;   // ήδη στάλθηκε
          for (const r of rows) {
            try { await webpush.sendNotification(r.sub, JSON.stringify({ title, body, full: body, kind, id: key, tag: 'alk-' + key.slice(0, 40), at, url: '#community' }), { TTL: 3 * 3600 }); stats.comm = (stats.comm || 0) + 1; }
            catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'DELETE' }).catch(() => {}); }
          }
          return true;
        };
        // (α) νέα ψάρια
        if (postsAll.length) {
          // 1.9.63: νέο ρεκόρ Κοινότητας (βαρύτερο από κάθε προηγούμενη ανάρτηση του ίδιου είδους)
          for (const p of postsAll) {
            const q = p.cond && (p.cond.k === 'q' || p.cond.k === 'id');
            if (q || !(+p.kg > 0) || !p.species) continue;
            const prev = (await sb(`community_posts?species=eq.${encodeURIComponent(p.species)}&hidden=eq.false&created_at=lt.${encodeURIComponent(p.created_at)}&kg=not.is.null&select=kg&order=kg.desc&limit=1`).catch(() => [])) || [];
            if (prev.length && +p.kg > +prev[0].kg) p._rec = true;
          }
          // τελευταία ειδοποίηση «νέα ψάρια» ανά χρήστη (2 ώρες): ό,τι ανέβηκε μετά από αυτήν και δεν το έχει πάρει
          const recent = (await sb(`notif_log?kind=eq.comm&at=gt.${encP}&select=user_id,at`).catch(() => [])) || [];
          // 1.9.64: «Ειδοποίησέ με όταν κάποιος πιάσει…» (places[].wsp = κλειδιά ειδών, πεζά). Αμέσως, χωρίς το όριο των 30′, μία φορά ανά ανάρτηση.
          const spSent = {};
          for (const uid of Object.keys(byUser)) {
            const rows = byUser[uid]; const keys = new Set(); for (const r of rows) for (const pl of (r.places || [])) if (pl && Array.isArray(pl.wsp)) pl.wsp.forEach(k => keys.add(String(k).toLowerCase()));
            if (!keys.size || (quietFor(rows) && quietOn(rows))) continue;
            const en = isEn(rows);
            for (const p of postsAll) {
              if (p.user_id === uid || (p.cond && (p.cond.k === 'q' || p.cond.k === 'id'))) continue;
              const items = [{ s: p.species, la: p.latin, kg: p.kg }].concat((p.cond && Array.isArray(p.cond.more) ? p.cond.more : []).map(x => ({ s: x && x.s, kg: x && x.kg })));
              const hit = items.find(x => x.s && (keys.has(String(x.s).trim().toLowerCase()) || (x.la && keys.has(String(x.la).toLowerCase()))));
              if (!hit) continue;
              (spSent[uid] = spSent[uid] || new Set()).add(p.id);
              const kgT = hit.kg ? ' ' + String(hit.kg).replace('.', en ? '.' : ',') + ' kg' : '';
              await send(uid, 'csp:' + p.id.slice(0, 8), 'commsp', en ? `🐟 ${hit.s} in the Community` : `🐟 ${hit.s} στην Κοινότητα`, (p.author || (en ? 'An angler' : 'Ένας ψαράς')) + (en ? ' caught ' : ' έπιασε ') + hit.s + kgT);
            }
          }
          const lastAt = {}; for (const x of recent) if (!lastAt[x.user_id] || x.at > lastAt[x.user_id]) lastAt[x.user_id] = x.at;
          for (const uid of Object.keys(byUser)) {
            const rows = byUser[uid]; if (!flag(rows, 'comm') || (quietFor(rows) && quietOn(rows))) continue;
            const la = lastAt[uid] ? Date.parse(lastAt[uid]) : 0;
            if (la && Date.now() - la < 30 * 60000) continue;                 // όριο: μία φορά ανά 30′ (τα ψάρια περιμένουν, δεν χάνονται)
            const from = la ? new Date(la).toISOString() : since;              // από την τελευταία ειδοποίηση, αλλιώς τα 6′ όπως πριν
            const fs = followOf(rows);
            const mine = (la ? postsAll : posts).filter(p => p.user_id !== uid && p.created_at > from && (!fs || fs.has(p.user_id)) && !(spSent[uid] && spSent[uid].has(p.id))); if (!mine.length) continue;
            const en = isEn(rows), p0 = mine[mine.length - 1];
            const isQ = p => p.cond && (p.cond.k === 'q' || p.cond.k === 'id');
            const what = p => { if (isQ(p)) return (en ? 'asks: ' : 'ρωτά: ') + (p.cond.k === 'id' ? (en ? 'What fish is this?' : 'Τι ψάρι είναι;') : String(p.cond.q || '').slice(0, 80)); const more = (p.cond && Array.isArray(p.cond.more)) ? p.cond.more.length : 0; return (p.species || '') + (p.kg ? ' ' + String(p.kg).replace('.', en ? '.' : ',') + ' kg' : '') + (more ? (en ? ` +${more} more` : ` +${more} ακόμα`) : ''); };
            const rec = mine.filter(p => p._rec).pop();
            const title = rec ? (en ? `🏆 New Community record: ${rec.species}` : `🏆 Νέο ρεκόρ Κοινότητας: ${rec.species}`) : mine.length === 1 && isQ(p0) ? (en ? '❓ New question in the Community' : '❓ Νέα ερώτηση στην Κοινότητα') : mine.length > 1 ? (en ? `🐟 ${mine.length} new catches in the Community` : `🐟 ${mine.length} νέα ψάρια στην Κοινότητα`) : (en ? '🐟 New catch in the Community' : '🐟 Νέο ψάρι στην Κοινότητα');
            const one = p => (p.author || (en ? 'An angler' : 'Ένας ψαράς')) + (isQ(p) ? ' ' : (en ? ' caught ' : ' έπιασε ')) + what(p);
            const body = rec && mine.length === 1 ? one(rec) : mine.length > 1 ? mine.slice(-3).map(p => (p.author || '') + ': ' + what(p)).join(' · ') : one(p0);
            await send(uid, 'comm:' + mine.map(p => p.id.slice(0, 8)).join(','), 'comm', title, body);
          }
        }
        // (β) like / σχόλια στις δικές μου αναρτήσεις
        const pids = [...new Set([...likes.map(l => l.post_id), ...coms.map(c => c.post_id)])];
        if (pids.length) {
          const own = (await sb(`community_posts?id=in.(${pids.join(',')})&select=id,user_id,species`).catch(() => [])) || [];
          const po = {}; for (const p of own) po[p.id] = p;
          for (const l of likes) { const p = po[l.post_id]; if (!p || p.user_id === l.user_id) continue; const rows = byUser[p.user_id] || []; if (rows.length && (!flag(rows, 'commre') || (quietFor(rows) && quietOn(rows)))) continue;
            const en = isEn(rows); await send(p.user_id, 'cl:' + l.post_id.slice(0, 8) + ':' + l.user_id.slice(0, 8), 'commre', en ? '❤️ Someone liked your catch' : '❤️ Άρεσε σε κάποιον το ψάρι σου', p.species || ''); }
          for (const c of coms) { const p = po[c.post_id]; if (!p || p.user_id === c.user_id) continue; const rows = byUser[p.user_id] || []; if (rows.length && (!flag(rows, 'commre') || (quietFor(rows) && quietOn(rows)))) continue;
            const en = isEn(rows); await send(p.user_id, 'cc:' + c.id, 'commre', (en ? '💬 New comment on your ' : '💬 Νέο σχόλιο στο ') + (p.species || (en ? 'catch' : 'ψάρι σου')), (c.author ? c.author + ': ' : '') + String(c.body || '').slice(0, 120)); }
          // 1.9.62: απάντηση σε σχόλιο («@Όνομα …») → ειδοποίηση σε αυτόν που απάντησαν (αν δεν είναι ο ίδιος ή ο κάτοχος, που ήδη ειδοποιείται)
          const reps = coms.filter(c => /^@\S/.test(String(c.body || '')));
          if (reps.length) {
            const rp = [...new Set(reps.map(c => c.post_id))];
            const prev = (await sb(`community_comments?post_id=in.(${rp.join(',')})&hidden=eq.false&select=post_id,user_id,author`).catch(() => [])) || [];
            for (const c of reps) {
              const p = po[c.post_id]; const body = String(c.body || '');
              let to = null, name = '';
              for (const o of prev) { if (o.post_id !== c.post_id || !o.author || o.user_id === c.user_id) continue; if (body.startsWith('@' + o.author) && o.author.length > name.length) { name = o.author; to = o.user_id; } }
              if (!to || (p && to === p.user_id)) continue;
              const rows = byUser[to] || []; if (rows.length && (!flag(rows, 'commre') || (quietFor(rows) && quietOn(rows)))) continue;
              const en = isEn(rows);
              await send(to, 'cr:' + c.id, 'commre', (c.author || (en ? 'Someone' : 'Κάποιος')) + (en ? ' replied to you' : ' σου απάντησε'), body.slice(name.length + 1).trim().slice(0, 120) || (p && p.species) || '');
            }
          }
        }
        // 1.9.65: αναφορά → ειδοποίηση (εφαρμογή + Telegram) σε κάθε διαχειριστή, μία φορά ανά αναφορά
        if (repsNew.length) {
          const adm = (await sb('app_admins?select=user_id').catch(() => [])) || [];
          for (const r of repsNew) {
            let what = '';
            if (r.post_id) { const p = ((await sb(`community_posts?id=eq.${r.post_id}&select=author,species,cond`).catch(() => [])) || [])[0]; if (p) what = (p.author || '') + ': ' + (p.cond && p.cond.q ? String(p.cond.q).slice(0, 80) : (p.species || '')); }
            else if (r.comment_id) { const c = ((await sb(`community_comments?id=eq.${r.comment_id}&select=author,body`).catch(() => [])) || [])[0]; if (c) what = (c.author || '') + ': «' + String(c.body || '').slice(0, 100) + '»'; }
            if (!what) continue;
            const kindTxt = r.post_id ? 'ανάρτηση' : 'σχόλιο';
            for (const a of adm) {
              const ok = await send(a.user_id, 'rep:' + r.id, 'commadm', '🚩 Αναφορά σε ' + kindTxt + ' της Κοινότητας', what + ' · Κοινότητα › Αναφορές');
              if (ok && TG) { const c = await contactOf(a.user_id).catch(() => null); if (c && c.self_chat_id) await tg('sendMessage', { chat_id: c.self_chat_id, text: '🚩 Alkyon: αναφορά σε ' + kindTxt + ' της Κοινότητας\n' + what + '\nΆνοιξε Κοινότητα › Αναφορές για απόκρυψη ή απόρριψη.' }).catch(e => log('Telegram send: ' + e.message)); }
            }
          }
        }
        // 1.9.65: περίληψη εβδομάδας (Κυριακή βράδυ), σε όσους έχουν ανοιχτά τα «νέα ψάρια»
        if (wkDue) {
          const wk = ((await sb(`community_posts?created_at=gt.${encodeURIComponent(new Date(Date.now() - 7 * 864e5).toISOString())}&hidden=eq.false&select=user_id,author,species,kg,cond,day`).catch(() => [])) || []).filter(p => !(p.cond && (p.cond.k === 'q' || p.cond.k === 'id')) && p.species && (!p.day || Date.parse(p.day + 'T12:00:00Z') >= Date.now() - 7.5 * 864e5)); // 1.9.66: μόνο ψάρια που πιάστηκαν αυτή την εβδομάδα
          if (wk.length) {
            const cnt = {}; let big = null; const who = new Set();
            for (const p of wk) { who.add(p.user_id); const items = [{ s: p.species, kg: p.kg }].concat((p.cond && Array.isArray(p.cond.more) ? p.cond.more : []).filter(x => x && x.s)); for (const x of items) { cnt[x.s] = (cnt[x.s] || 0) + 1; if (+x.kg > 0 && (!big || +x.kg > big.kg)) big = { s: x.s, kg: +x.kg, a: p.author }; } }
            const n = Object.values(cnt).reduce((a, b) => a + b, 0), top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3);
            for (const uid of Object.keys(byUser)) {
              const rows = byUser[uid]; if (!flag(rows, 'comm')) continue;
              const ln = nowIn(userTz(rows)); if (ln.getDay() !== 0 || ln.getHours() !== 20) continue;
              const day = dayKey(ln);
              const en = isEn(rows), kg = v => String(v).replace('.', en ? '.' : ',') + ' kg';
              const body = en ? `${n} catches from ${who.size} anglers. Most: ${top.map(k => k + ' (' + cnt[k] + ')').join(', ')}.` + (big ? ` Biggest: ${big.s} ${kg(big.kg)} (${big.a || ''}).` : '')
                : `${n} ψάρια από ${who.size} ψαράδες. Περισσότερα: ${top.map(k => k + ' (' + cnt[k] + ')').join(', ')}.` + (big ? ` Μεγαλύτερο: ${big.s} ${kg(big.kg)} (${big.a || ''}).` : '');
              await send(uid, 'wk:' + day, 'commwk', en ? '📊 This week in the Community' : '📊 Η εβδομάδα στην Κοινότητα', body);
            }
          }
        }
      }
    } catch (e) { log('community push: ' + e.message); }
  }
  };
  if (only && only.comm) { await commStep(); return { ok: true, stats }; }
  /* r-overdue Α2 (15/12): παράταση από την εφαρμογή. Χωρίς token χρήστη: η έξοδος αποδεικνύεται με το hb_key (όπως ο παλμός).
     Μόνο προς τα εμπρός (PATCH με όρο due_at < νέα ώρα: δύο ίδιες κλήσεις → ένα μήνυμα), έως 24 ώρες από τώρα.
     Ξαναοπλίζει τον έλεγχο (status active, alerted_at/alert2_at null) και ενημερώνει την επαφή αν ήξερε για την έξοδο (start_sent). */
  if (only && only.ext) {
    const b = only.ext, id = String(b.id || ''), key = String(b.key || ''), due = Date.parse(String(b.due || '')), now = Date.now();
    if (!/^[\w.-]{3,80}$/.test(id) || !/^[a-f0-9]{32,128}$/.test(key) || !Number.isFinite(due)) return { ok: false, status: 400, error: 'bad request' };
    if (due < now - 60e3 || due > now + 24 * 3600e3) return { ok: false, status: 400, error: 'bad due' };
    const rows = (await sb(`safety_trips?id=eq.${encodeURIComponent(id)}&hb_key=eq.${key}&status=in.(active,alerted)&select=*`)) || [];
    const t = rows[0]; if (!t) return { ok: false, status: 404, error: 'no active trip' };
    const prev = t.due_at, iso = new Date(due).toISOString();
    if (!(Date.parse(prev) < due)) return { ok: true, sent: 0, why: 'same', due: prev };
    const o = { due_at: iso };
    if (due > now) Object.assign(o, { status: 'active', alerted_at: null, alert2_at: null });
    if (await srv1()) Object.assign(o, { fail_at: null, fail_due: null, undeliv_at: null });   /* m-safety-srv-1: νέα ώρα επιστροφής = νέες προσπάθειες */
    const up = await sb(`safety_trips?id=eq.${encodeURIComponent(id)}&hb_key=eq.${key}&due_at=lt.${encodeURIComponent(iso)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(o) });
    if (!Array.isArray(up) || !up.length) return { ok: true, sent: 0, why: 'same', due: prev };
    if (!t.start_sent) return { ok: true, sent: 0, why: 'nostart', due: iso };
    const c = await contactOf(t.user_id);
    const n = await notify(c, safetyMsg('ext', Object.assign({}, t, { due_at: iso }), { prev, alerted: !!t.alerted_at }), t, false, !!(t.alerted_at || t.alert2_at || t.silence_sent), 'ext');
    return { ok: true, sent: n, why: n ? '' : 'nocontact', due: iso };
  }
  if (only) {
    const rows = (await sb(`safety_trips?id=eq.${encodeURIComponent(only.id)}&user_id=eq.${encodeURIComponent(only.uid)}&select=*`)) || [];
    const t = rows[0]; if (!t) return { ok: true, sent: 0, why: 'no trip' };
    const c = await contactOf(t.user_id);
    if (only.phase === 'start') {
      if (t.status !== 'active' || t.start_sent) return { ok: true, sent: 0, why: 'already' };
      if (Date.parse(t.due_at) <= Date.now()) return { ok: true, sent: 0, why: 'late' };
      if (!(await claim(t.id, 'start_sent=eq.false', { start_sent: true }))) return { ok: true, sent: 0, why: 'already' };   /* m-safety-server: όχι διπλό «ξεκίνησε» με τον scheduler */
      await supersede(t);
      const n = t.nochan ? 0 : await notify(c, startText(t, c), t, false, false, 'start');
      return { ok: true, sent: n };
    }
    if (only.phase === 'end') {
      if (t.status !== 'done' || t.done_sent || !t.start_sent) return { ok: true, sent: 0, why: 'skip' };
      const n = await notify(c, doneText(t), t, false, !!(t.alerted_at || t.alert2_at || t.silence_sent), 'done');
      await patch(t.id, { done_sent: true });
      return { ok: true, sent: n };
    }
    return { ok: false, why: 'bad phase' };
  }

  // 2) Νέες έξοδοι: ενημέρωση "ξεκίνησε" (εφεδρικά, αν δεν πρόλαβε η άμεση ειδοποίηση από την εφαρμογή).
  //    Αν η ώρα επιστροφής έχει ήδη περάσει, δεν στέλνουμε «ξεκίνησε» (θα ακολουθήσει η ειδοποίηση ασφαλείας).
  /* m-safety-server: πρώτα «παίρνουμε» τη γραμμή (start_sent=false → true, ατομικά)· στέλνει μόνο όποια εκτέλεση την πήρε, ώστε δύο schedulers να μη στέλνουν διπλό «ξεκίνησε» */
  for (const t of (await sb(`safety_trips?status=eq.active&start_sent=eq.false&select=*`)) || []) {
    const late = Date.parse(t.due_at) <= Date.now();
    const cr = late ? { c: null } : await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
    if (!(await claim(t.id, 'start_sent=eq.false', { start_sent: true }))) continue;
    if (!late) await supersede(t);   /* m-safety-srv-1 β */
    const n = (late || t.nochan) ? 0 : await notify(c, startText(t, c), t, false, false, 'start');
    if (n) stats.start++;
  }

  // 3) Εκπρόθεσμες έξοδοι: ειδοποίηση
  /* m-safety-server (17/12/2026):
     α) περιθώριο SAFE_GRACE_MIN μετά την ώρα επιστροφής·
     β) ατομικό κλείδωμα: PATCH με όρο alerted_at=is.null ΠΡΙΝ την αποστολή· στέλνει μόνο η εκτέλεση που πήρε τη γραμμή (GitHub + pg_cron μαζί = ένα μήνυμα)·
     γ) «ειδοποιήθηκε» μόνο αν παραδόθηκε σε ≥1 κανάλι (Telegram/email). Αλλιώς η γραμμή ξεκλειδώνεται (νέα προσπάθεια στην επόμενη εκτέλεση, ~5′),
        οι διαχειριστές ενημερώνονται και ο ψαράς παίρνει push «η επαφή σου δεν ειδοποιήθηκε» (το πολύ μία φορά ανά 30′ ανά έξοδο). */
  const graceIso = new Date(Date.now() - SAFE_GRACE_MIN_LOW * 60000).toISOString();
  for (const t of (await sb(`safety_trips?status=eq.active&alerted_at=is.null&due_at=lt.${encodeURIComponent(graceIso)}&select=*`)) || []) {
    if (!(Date.parse(t.due_at) < Date.now() - graceOf(t) * 60000)) continue;   /* m-fishctx-grace: το δικό της περιθώριο (COALESCE(grace_min, 15)) */
    /* m-safety-srv-1 α: fail_at / undeliv_at μετρούν μόνο για το ΑΚΡΙΒΕΣ due_at που απέτυχε (fail_due). Αν η ώρα επιστροφής άλλαξε (παράταση ή upsert της
       εφαρμογής, προς τα εμπρός ή προς τα πίσω), οι παλιές σημάνσεις σβήνονται εδώ και η νέα καθυστέρηση ειδοποιείται κανονικά. */
    if ((t.undeliv_at || t.fail_at) && !(t.fail_due && Date.parse(t.fail_due) === Date.parse(t.due_at))) {
      try { await patch(t.id, { fail_at: null, fail_due: null, undeliv_at: null }); t.fail_at = t.fail_due = t.undeliv_at = null; } catch (e) { log('safety read: rearm ' + e.message); continue; } }
    if (t.undeliv_at) {   /* το τελικό μήνυμα έχει φύγει: αραιές προσπάθειες, σιωπηλά. Συνειδητό «χωρίς ειδοποίηση» (nochan): καμία. */
      if (t.nochan || Date.now() - Date.parse(t.due_at) > SAFE_RETRY_MAX_H * 3600e3) continue;
      let turn = false;
      try { const ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (t.user_id + '|saferetry:' + t.id + ':' + Math.floor(Date.now() / (SAFE_RETRY_SLOW_MIN * 60000))).slice(0, 250), user_id: t.user_id, at: new Date().toISOString(), kind: 'safety', title: 'safety retry', body: '' }) }); turn = Array.isArray(ins) && ins.length === 1; } catch (e) { turn = false; }
      if (!turn) continue; }
    /* m-safety-contact (έλεγχος 24/12): η επαφή διαβάζεται ΠΡΙΝ από το κλείδωμα. Πριν: αν η ανάγνωση αποτύγχανε (βάση 5xx) μετά το κλείδωμα, η εκτέλεση σταματούσε
       με την έξοδο 'alerted' χωρίς να έχει σταλεί τίποτα και χωρίς νέα προσπάθεια. Τώρα: σφάλμα ανάγνωσης = βλάβη («safety read»), η έξοδος μένει active, ο επόμενος κύκλος ξαναδοκιμάζει. */
    const cr = await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
    if (!(await claim(t.id, 'status=eq.active&alerted_at=is.null', { alerted_at: nowIso, status: 'alerted' }))) { log0('safety: overdue claimed elsewhere ' + t.id); continue; }
    const link = mapLink(t.last_lat, t.last_lon);
    const text = safetyMsg('overdue', t, { link });
    const n = t.nochan ? 0 : await notify(c, text, t, true, true, 'overdue');   /* m-safety-srv-1: έξοδος «χωρίς αυτόματη ειδοποίηση» δεν δοκιμάζει καν */
    /* m-safety-srv-1: ξεκλείδωμα ΜΟΝΟ του δικού μας κλειδώματος (alerted_at = η ώρα ΑΥΤΗΣ της εκτέλεσης), για το ίδιο due_at, και μόνο αν η έξοδος είναι ακόμη ανοιχτή. Πριν: αν η εφαρμογή την έκλεινε (done) όσο διαρκούσε η αποστολή, το ξεκλείδωμα την ξανάνοιγε ως 'active'. */
    if (!n) { await undoClaim(t, 'status=in.(active,alerted)&due_at=eq.' + encodeURIComponent(t.due_at) + '&alerted_at=eq.' + encodeURIComponent(nowIso), { alerted_at: null, status: 'active' }, 'overdue', c); stats.alertFail = (stats.alertFail || 0) + 1; continue; }
    // 1.14.13: και push στους φίλους του στην εφαρμογή (όπου κι αν βρίσκονται)
    if (webpush) try {
      const fr = ((await sb(`friends?owner=eq.${encodeURIComponent(t.user_id)}&select=viewer`)) || []).map(x => x.viewer).filter(v => v && v !== t.user_id);
      const nm = String(t.user_name || '').slice(0, 40) || 'Ο φίλος σου';
      const lp = safetyMsg('latePush', t);
      const pl = { id: 'late:' + t.id, kind: 'sos', tag: 'late-' + t.id, url: '#map', title: lp.title, body: lp.body,
        place: (typeof t.last_lat === 'number' && typeof t.last_lon === 'number') ? { name: nm, lat: t.last_lat, lon: t.last_lon } : undefined };
      for (const f of fr) for (const r of ((await sb(`push_subs?user_id=eq.${encodeURIComponent(f)}&select=id,sub`)) || [])) {
        try { await webpush.sendNotification(r.sub, JSON.stringify(pl), { TTL: 6 * 3600, urgency: 'high' }); } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'DELETE' }).catch(() => {}); }
      }
    } catch (e) { log('late friends: ' + e.message); }
    stats.alert++;
  }

  // 3α) r-sos: δεύτερη ειδοποίηση (κλιμάκωση) αν 30′ μετά την πρώτη δεν έχει επιβεβαιώσει. Θέλει τη στήλη alert2_at
  //     (sql/2026-12-15-safety-locale.sql)· αν λείπει, το βήμα απλώς δεν τρέχει (καταγράφεται), χωρίς να σταματά ο κύκλος.
  const esc = new Date(Date.now() - SAFE_ESCALATE_MIN * 60000).toISOString(), escMax = Date.now() - SAFE_ESCALATE_MAX_MIN * 60000;
  for (const t of (await sb(`safety_trips?status=in.(active,alerted)&alert2_at=is.null&alerted_at=lt.${encodeURIComponent(esc)}&alerted_at=gt.${encodeURIComponent(new Date(escMax).toISOString())}&due_at=lt.${encodeURIComponent(nowIso)}&select=*`).catch(e => { log('safety read: escalate ' + e.message); return []; })) || []) {
    if (!(Date.parse(t.alerted_at) > escMax)) { log('safety: escalate skip (πρώτη ειδοποίηση παλιότερη από ' + SAFE_ESCALATE_MAX_MIN + '′) ' + t.id); continue; }   /* και στον κώδικα, όχι μόνο στο φίλτρο */
    const cr = await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
    if (!(await claim(t.id, 'alert2_at=is.null', { alert2_at: nowIso }))) { log0('safety: overdue2 claimed elsewhere ' + t.id); continue; }   /* m-safety-server: κλείδωμα και στη 2η */
    const n = await notify(c, safetyMsg('overdue2', t, { link: mapLink(t.last_lat, t.last_lon) }), t, true, true, 'overdue2');
    if (!n) { await undoClaim(t, 'alert2_at=eq.' + encodeURIComponent(nowIso), { alert2_at: null }, 'overdue2', c); stats.alertFail = (stats.alertFail || 0) + 1; continue; }
    stats.alert2 = (stats.alert2 || 0) + 1;
  }

  // 3αα) m-safety-srv-1 γ: γηρασμένη έξοδος — ανοιχτή SAFE_AGED_H ώρες μετά την ώρα επιστροφής, χωρίς σήμα στο ίδιο διάστημα. ΕΝΑ μήνυμα διαχειριστή, δεν κλείνει μόνη της.
  try { const agedIso = new Date(Date.now() - SAFE_AGED_H * 3600e3).toISOString();
    for (const t of (await sb(`safety_trips?status=in.(active,alerted)&due_at=lt.${encodeURIComponent(agedIso)}&select=id,user_id,user_name,due_at,hb_at,last_at,status`)) || []) {
      const sig = Math.max(Date.parse(t.hb_at) || 0, Date.parse(t.last_at) || 0); if (sig > Date.now() - SAFE_AGED_H * 3600e3) continue;
      /* πριν από το notif_log: αν το κλείσιμο αποτύχει, ξαναδοκιμάζει στον επόμενο κύκλο */
      if (t.status === 'active' && await isQuiet(t)) { if (await claim(t.id, 'status=eq.active&alerted_at=is.null', { status: 'expired', done_sent: true })) { stats.expired = (stats.expired || 0) + 1; log0('safety quiet: έληξε η έξοδος ' + t.id); } continue; }
      let first = false;
      try { const ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (t.user_id + '|safeaged:' + t.id).slice(0, 250), user_id: t.user_id, at: new Date().toISOString(), kind: 'safety', title: 'safety aged', body: t.status }) }); first = Array.isArray(ins) && ins.length === 1; } catch (e) { first = false; }
      if (!first) continue;
      /* m-safety-contact (Dinos 24/12 08:38, σημείο δ): ΜΟΝΟ για λογαριασμό ελέγχου η γηρασμένη έξοδος λήγει μόνη της ('expired'), χωρίς μήνυμα σε κανέναν. Όχι αν είναι 'alerted' (η επαφή του έχει πάρει συναγερμό): εκεί ισχύει ο γενικός κανόνας.
         Για κάθε άλλον χρήστη μένει ο κανόνας 21/12: ένα μήνυμα διαχειριστή, ποτέ αυτόματο κλείσιμο. */
      stats.aged = (stats.aged || 0) + 1; log('safety: γηρασμένη έξοδος ' + t.id);
      try { if (TG) for (const ch of await adminChats()) await tg('sendMessage', { chat_id: ch, text: '⚠️ Alkyon ασφάλεια: η έξοδος ' + t.id + ' (' + (t.user_name || '?') + ') είναι ακόμη ανοιχτή (' + t.status + ') πάνω από ' + SAFE_AGED_H + ' ώρες μετά την ώρα επιστροφής, χωρίς σήμα. Δεν έκλεισε αυτόματα· θέλει έλεγχο.' }).catch(() => {}); } catch (e) {}
    } } catch (e) { log('safety read: aged ' + e.message); }

  // 3β) Χαμηλή μπαταρία
  /* small-1203: σφάλμα ανάγνωσης δεν είναι πια σιωπηλό (πριν .catch(() => []) έκρυβε ότι ο έλεγχος δεν έγινε)· η συμπεριφορά μένει ίδια (κενή λίστα) */
  for (const t of (await sb(`safety_trips?status=eq.active&lowbat_sent=eq.false&battery=lte.${LOWBAT}&select=*`).catch(e => { log('safety read: lowbat ' + e.message); return []; })) || []) {
    const cr = await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
    const link = mapLink(t.last_lat, t.last_lon);
    await notify(c, safetyMsg('lowbat', t, { link }), t, true, false, 'lowbat');
    await patch(t.id, { lowbat_sent: true });
    stats.lowbat++;
  }

  // 3γ) Έλεγχος σιωπής: πρώτα ρωτάμε τον ψαρά στο Telegram, μετά την επαφή
  const nowMs = Date.now();
  for (const t of (await sb(`safety_trips?status=eq.active&silence_min=gt.0&silence_sent=eq.false&due_at=gt.${encodeURIComponent(nowIso)}&select=*`).catch(e => { log('safety read: silence ' + e.message); return []; })) || []) {
    if (t.prof === 'spear') continue;   /* m-fishctx-grace (απόφαση 02:46): ο κανόνας «90′ χωρίς σήμα» δεν ισχύει στο ψαροντούφεκο· ισχύει πάντα η ειδοποίηση της ώρας επιστροφής */
    const hb = Date.parse(t.hb_at || t.last_at || t.created_at || nowIso);
    const age = Math.round((nowMs - hb) / 60000);
    if (t.ping_at && Date.parse(t.ping_at) < hb) { await patch(t.id, { ping_at: null }); t.ping_at = null; }
    if (!t.ping_at) {
      if (age < t.silence_min) continue;
      const cr = await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
      if (!c || c.self_chat_id == null || !TG) continue;
      try {
        await tg('sendMessage', { chat_id: c.self_chat_id, text: safetyMsg('ping', t, { age, wait: PING_WAIT_MIN }), reply_markup: { inline_keyboard: [[{ text: safetyMsg('okBtn', t), callback_data: okData(t.id, nowIso) }]] } });
        await patch(t.id, { ping_at: nowIso }); stats.ping++;
      } catch (e) { log('Telegram ping: ' + e.message); }
    } else if (nowMs - Date.parse(t.ping_at) >= PING_WAIT_MIN * 60000) {
      const cr = await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
      const link = mapLink(t.last_lat, t.last_lon);
      await notify(c, safetyMsg('silence', t, { link, age }), t, true, true, 'silence');
      await patch(t.id, { silence_sent: true }); stats.silence++;
    }
  }

  // 4) Επέκταση ώρας μετά από ειδοποίηση: ξανά σε ετοιμότητα
  /* r-overdue (15/12): και status 'active' με alerted_at. Η εφαρμογή ξαναγράφει την έξοδο (upsert, status 'active') κάθε λίγα λεπτά και άφηνε
     το alerted_at: μετά από παράταση ο έλεγχος δεν ξαναοπλιζόταν, και η 2η ειδοποίηση (που ζητούσε status 'alerted') δεν έφευγε. */
  for (const t of (await sb(`safety_trips?status=in.(active,alerted)&alerted_at=not.is.null&due_at=gt.${encodeURIComponent(nowIso)}&select=id`)) || [])
    await sb(`safety_trips?id=eq.${encodeURIComponent(t.id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'active', alerted_at: null, alert2_at: null }) });

  // 5) Γύρισε ασφαλής: σε κάθε έξοδο για την οποία η επαφή ενημερώθηκε ότι ξεκίνησε (τελευταίες 6 ώρες), και πάντα μετά από ειδοποίηση
  const doneQ = 'safety_trips?status=eq.done&done_sent=eq.false&select=*&';
  const since = encodeURIComponent(new Date(Date.now() - 6 * 3600e3).toISOString());
  const doneList = (await sb(doneQ + `or=(alerted_at.not.is.null,silence_sent.eq.true,lowbat_sent.eq.true,and(start_sent.eq.true,created_at.gt.${since}))`).catch(() => sb(doneQ + 'alerted_at=not.is.null'))) || [];
  for (const t of doneList) {
    const cr = await contactTry(t.user_id); if (!cr) continue; const c = cr.c;
    await notify(c, doneText(t), t, false, !!(t.alerted_at || t.alert2_at || t.silence_sent), 'done');
    await sb(`safety_trips?id=eq.${encodeURIComponent(t.id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ done_sent: true }) });
    stats.clear++;
  }
  // 5β) 1.9.19: νέες σημειώσεις λιμανιών/ραμπών → στους διαχειριστές στο Telegram με ✅/❌
  if (TG) {
    try {
      const pend = (await sb('port_notes?status=eq.pending&tg_sent=eq.false&select=*&order=created_at.asc&limit=20')) || [];
      const chats = pend.length ? await adminChats() : [];
      const TAG = { shallow: 'ρηχά', rocks: 'βράχια', swell: 'φουσκοθαλασσιά', slippery: 'γλιστερή ράμπα', fee: 'χρέωση', parking: 'πάρκινγκ', fuel: 'καύσιμα', water: 'νερό', crowded: 'πολύς κόσμος', good: 'καλή ράμπα', night: 'σκοτεινό τη νύχτα', wind: 'εκτεθειμένο στον άνεμο' };
      for (const n of pend) {
        if (!chats.length) break;
        const text = `📝 Νέα σημείωση για ${n.port_name || 'λιμάνι/ράμπα'}\n` + (n.tags && n.tags.length ? 'Ετικέτες: ' + n.tags.map(t => TAG[t] || t).join(', ') + '\n' : '') +
          (n.note ? `«${n.note}»\n` : '') + mapLink(n.lat, n.lon);
        for (const chat of chats) await tg('sendMessage', { chat_id: chat, text, reply_markup: { inline_keyboard: [[{ text: '✅ Έγκριση', callback_data: 'pn:ok:' + n.id }, { text: '❌ Απόρριψη', callback_data: 'pn:no:' + n.id }]] } }).catch(e => log('port note send: ' + e.message));
        await sb(`port_notes?id=eq.${n.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ tg_sent: true }) });
        stats.pnSent = (stats.pnSent || 0) + 1;
      }
    } catch (e) { if (!/relation|does not exist|404/i.test(e.message)) log('port notes: ' + e.message); }
  }

  mark('safety');
  // 6) Πρόγνωση: ειδοποιήσεις push για καλές μέρες ψαρέματος στις τοποθεσίες κάθε χρήστη (έλεγχος κάθε ~3 ώρες)
  if (PF && webpush && late()) skip('fc');
  else if (PF && webpush) {
    const stale = new Date(Date.now() - 3 * 3600e3).toISOString();
    let rows = [];
    const stale1 = new Date(Date.now() - 14 * 60e3).toISOString(); // v31z355: καμπές πίεσης κάθε ~15 λεπτά
    // v31z357: όσοι έχουν ενεργή έξοδο ελέγχονται κι αυτοί κάθε ~15 λεπτά, με ειδοποιήσεις καμπής ανοιχτές
    let tripUsers = [];
    try { tripUsers = [...new Set(((await sb('safety_trips?status=eq.active&select=user_id')) || []).map(x => x.user_id).filter(Boolean))]; } catch (e) { /* χωρίς λίστα εξόδων */ }
    const tripOr = tripUsers.length ? `,and(user_id.in.(${tripUsers.join(',')}),checked_at.lt.${encodeURIComponent(stale1)})` : '';
    try { rows = (await sb(`push_subs?or=(checked_at.is.null,checked_at.lt.${encodeURIComponent(stale)},and(turn.eq.true,checked_at.lt.${encodeURIComponent(stale1)})${tripOr})&select=*`)) || []; }
    catch (e) {
      try { rows = (await sb(`push_subs?or=(checked_at.is.null,checked_at.lt.${encodeURIComponent(stale)})&select=*`)) || []; }
      catch (e2) { log('push_subs: ' + e2.message); }
    }
    for (const r of rows) {
      const upd = o => sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(o) });
      try {
        // περιοχή ψαρέματος για την πίεση: η θέση της ενεργής εξόδου του χρήστη, αν υπάρχει
        // v31z358: ένας χρήστης με πολλές εγγραφές push (π.χ. παλιά συνδρομή ή δεύτερη συσκευή): ελέγχεται μόνο η πιο πρόσφατη
        // και τα μηνύματα πάνε σε όλες τις συσκευές του, ώστε να μην έρχονται διπλά ή με παλιές τοποθεσίες/γλώσσα
        let targets = [r];
        try { const all = await sb(`push_subs?user_id=eq.${r.user_id}&select=id,sub,updated_at`); if (Array.isArray(all) && all.length) targets = all; } catch (e) { /* μόνο αυτή */ }
        if (targets.length > 1) {
          const prim = targets.slice().sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))[0];
          if (prim && prim.id !== r.id) { await upd({ checked_at: new Date().toISOString() }); stats.dupRow = (stats.dupRow || 0) + 1; continue; }
        }
        // v31z358: γλώσσα ειδοποιήσεων από την εφαρμογή (στήλη lang ή μέσα στις τοποθεσίες)
        const lang = (r.lang === 'en' || ((r.places || []).find(p => p && p.lang) || {}).lang === 'en') ? 'en' : 'el';
        let area = null, onTrip = tripUsers.indexOf(r.user_id) >= 0;
        try { const tr = await sb(`safety_trips?user_id=eq.${r.user_id}&status=eq.active&last_lat=not.is.null&select=last_lat,last_lon&limit=1`); if (tr && tr[0]) { onTrip = true; area = { id: 'trip', name: lang === 'en' ? 'Trip now' : 'Έξοδος τώρα', lat: +tr[0].last_lat, lon: +tr[0].last_lon }; } } catch (e) { /* χωρίς έξοδο */ }
        // v31z539: ώρες ησυχίας 23:00–07:00 (ώρα Κύπρου), εκτός αν ο χρήστης τις έκλεισε ή είναι σε έξοδο. Δεν αλλάζει το checked_at, οπότε στις 07:00 ελέγχεται αμέσως.
        const quietOn = !((r.places || []).find(p => p && p.quiet === 'off'));
        const uz = userTz(r);   // 1.14.118: η ώρα του χρήστη (Κύπρος αν η εφαρμογή δεν έστειλε ζώνη)
        let cyH = new Date().getUTCHours(); try { cyH = nowIn(uz).getHours(); } catch (e) { /* UTC */ }
        // v31z544: πλάνα εξόδου (από την εφαρμογή, μέσα στις τοποθεσίες) · στις ώρες ησυχίας ελέγχονται μόνο αυτά (π.χ. «ώρα να ξεκινήσεις» στις 05:00)
        const plans = ((r.places || []).find(p => p && Array.isArray(p.plans)) || {}).plans || [];
        const quietNow = quietOn && !onTrip && (cyH >= 23 || cyH < 7);
        /* m-notif-s3b (Dinos 24/12/2026 06:00, 06:02 «Α»): επιλογή «ειδοποίησέ με τη νύχτα αν η αυριανή μέρα βγει πάνω από τα όριά μου» (places[].night = 'on', κλειστή από προεπιλογή).
           Τότε οι τοποθεσίες ελέγχονται και στις ώρες ησυχίας, αλλά το checkPlaces (onlyNight) αφήνει να περάσει μόνο το «Άλλαξε η πρόγνωση: πάνω από τα όριά σου» για σήμερα / αύριο. */
        const nightOn = quietNow && !!(r.places || []).find(p => p && p.night === 'on');
        if (quietNow && !plans.length && !nightOn) { stats.quiet = (stats.quiet || 0) + 1; continue; }
        // v31z357: κατά την έξοδο οι ειδοποιήσεις καμπής/έναρξης ανόδου είναι πάντα ανοιχτές
        const turnOn = r.turn === true || onTrip;
        const up = await prefsOf(r.user_id, r.places);   // 1.14.87: προφίλ και όρια του χρήστη, όπως στην εφαρμογή του
        const res = await PF.checkPlaces({ plans, onlyPlans: quietNow && !nightOn, onlyNight: nightOn, front: !!(r.places || []).find(p => p && p.front === 'on'), lang, sp: ((r.places || []).find(p => p && p.sp) || {}).sp || null, prof: up.prof, limits: up.limits || undefined, places: r.places || [], threshold: r.threshold || 75, pressure: r.pressure !== false, wind: r.wind || null, turn: turnOn, s2wave: !(r.places || []).find(p => p && p.s2d === 'on'), notified: r.state || {}, area }, F);   // alert-s2 (1.14.169): καμπές/άνοδος στην «πίεση καιρού»
        log(`Πρόγνωση ${String(r.id).slice(0, 6)}: καμπή=${r.turn === true ? 'ναι' : 'όχι'}${onTrip ? ' (έξοδος: ναι)' : ''} τοποθεσίες=${(r.places || []).length} περιοχή=${res.area ? res.area.name : '-'} ok=${res.okN} καλές=${res.goodsN} πίεση=${res.pressN} καμπές=${res.turnsN} άνεμος=${res.windsN} μηνύματα=${(res.msgs || []).length}` + (res.errs && res.errs.length ? ' ΣΦΑΛΜΑΤΑ: ' + res.errs.join(' | ').slice(0, 300) : ''));
        let gone = false, sent = 0, failed = 0;
        // v31z542: εβδομαδιαία σύνοψη, Κυριακή 19:00–22:59 (ώρα Κύπρου), μία φορά: έξοδοι, ψάρια (χωρίς λαγοκέφαλους), καλύτερη μέρα, επόμενη καλή μέρα
        try {
          const cyNow = nowIn(uz), wd = cyNow.getDay(), hh = cyNow.getHours();
          const dkey = cyNow.getFullYear() + '-' + String(cyNow.getMonth() + 1).padStart(2, '0') + '-' + String(cyNow.getDate()).padStart(2, '0'), wk = 'wk:' + dkey;
          if (wd === 0 && hh >= 19 && hh <= 22 && !(res.notified || {})[wk]) {
            res.notified = res.notified || {}; res.notified[wk] = 1;
            const lo = new Date(cyNow.getTime() - 6 * 864e5), los = lo.getFullYear() + '-' + String(lo.getMonth() + 1).padStart(2, '0') + '-' + String(lo.getDate()).padStart(2, '0');
            const rows = (await sb(`records?select=kind,data&user_id=eq.${r.user_id}&kind=in.(bites,trips)&deleted=eq.false&data->>date=gte.${los}&limit=2000`).catch(() => [])) || [];
            const en = lang === 'en', t = (a, b) => en ? b : a, PEST = /λαγοκ[εέ]φαλ|κουνελ[οό]ψαρ|toadfish|puffer ?fish|lagocephalus|torquigener/i;
            const pest = b => !!b.pest || /^(Lagocephalus|Torquigener|Sphoeroides)\s/.test(b.latin || '') || PEST.test(b.species || '');
            const bs = rows.filter(x => x.kind === 'bites').map(x => x.data || {}).filter(b => !b.miss && !b.gear && !pest(b) && (b.date || '') <= dkey);
            const ps = rows.filter(x => x.kind === 'bites').map(x => x.data || {}).filter(b => pest(b) && (b.date || '') <= dkey).length;
            const trips = rows.filter(x => x.kind === 'trips').length, n = bs.reduce((s, b) => s + Math.max(1, Math.floor(+b.cnt) || 1), 0);
            const byDay = {}; bs.forEach(b => { byDay[b.date] = (byDay[b.date] || 0) + Math.max(1, Math.floor(+b.cnt) || 1); });
            const bd = Object.keys(byDay).sort((a, b) => byDay[b] - byDay[a])[0], sp = {}; bs.forEach(b => { if (b.species) sp[b.species] = (sp[b.species] || 0) + 1; });
            const top = Object.keys(sp).sort((a, b) => sp[b] - sp[a])[0], ng = res.nextGood;
            const DN = en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'], dn = s => DN[new Date(s + 'T12:00:00Z').getUTCDay()];
            const pad = x => String(x).padStart(2, '0');
            const parts = [];
            if (trips || n) parts.push(t('Αυτή την εβδομάδα: ', 'This week: ') + trips + t(trips === 1 ? ' έξοδος, ' : ' έξοδοι, ', trips === 1 ? ' trip, ' : ' trips, ') + n + t(n === 1 ? ' ψάρι' : ' ψάρια', n === 1 ? ' fish' : ' fish') + (top ? t(', κυρίως ', ', mostly ') + top : '') + (bd && n > 1 ? t('. Καλύτερη μέρα: ', '. Best day: ') + dn(bd) + ' (' + byDay[bd] + ')' : '') + '.');
            else parts.push(t('Αυτή την εβδομάδα δεν κατέγραψες εξόδους.', 'No trips logged this week.'));
            if (ps) parts.push('🐡 ' + ps + t(ps === 1 ? ' λαγοκέφαλος (δεν μετράει).' : ' λαγοκέφαλοι (δεν μετράνε).', ' toadfish (not counted).'));
            /* m-notif-d1: από το κυριακάτικο που καταργήθηκε (βήμα ε): πόσο έπεσε μέσα ο δείκτης. Αν λείπουν στοιχεία, η φράση απλώς δεν μπαίνει. */
            try { const us = ((await sb(`user_bite_stats?user_id=eq.${encodeURIComponent(r.user_id)}&select=data`)) || [])[0], a = us && us.data && us.data.acc; if (a && a.r) { const ok = a.r.map((x, i) => [x, i]).filter(x => x[0] != null && a.n[x[1]] >= 2); if (ok.length >= 2 && ok[0][0] > 0) { const k = ok[ok.length - 1][0] / ok[0][0]; if (k >= 1.2) { const acc = String(Math.round(k * 10) / 10); parts.push(t('Στις ώρες με ψηλό δείκτη έπιασες ×' + acc.replace('.', ',') + ' περισσότερα.', 'In the hours with a high score you caught ×' + acc + ' more.')); } } } } catch (e) { /* χωρίς τη φράση */ }
            if (ng) parts.push(t('Επόμενη καλή μέρα: ', 'Next good day: ') + dn(ng.date) + ' ' + pad(ng.win.s) + ':00–' + pad((ng.win.e + 1) % 24) + ':00 · ' + ng.place + ' · ' + t('δείκτης ', 'score ') + ng.best + '.');
            /* m-notif-d1: με «Καλή θάλασσα» (χωρίς Δείκτη) η επόμενη μέρα μέσα στα όρια */
            { const ns = res.nextSea; if (ns && !(ng && ng.date <= ns.date)) parts.push(t('Επόμενη καλή θάλασσα: ', 'Next good sea: ') + dn(ns.date) + ' ' + pad(ns.win.s) + ':00–' + pad((ns.win.e + 1) % 24) + ':00 · ' + ns.place + '.'); }
            res.msgs = (res.msgs || []).concat([{ kind: 'info', key: wk, title: '📅 ' + t('Η εβδομάδα σου', 'Your week'), body: parts.join(' '), full: parts.join('\n'), place: null, t: null }]);
          }
        } catch (e) { log('weekly: ' + e.message); }
        // 1.14.13: Πέμπτη 18:00–21:59 (ώρα Κύπρου), μία φορά: η καλύτερη ευκαιρία του Σαββατοκύριακου στα σημεία σου, με τον δικό σου στόχο
        try {
          const cyNow = nowIn(uz), wd = cyNow.getDay(), hh = cyNow.getHours();
          const dkey = cyNow.getFullYear() + '-' + String(cyNow.getMonth() + 1).padStart(2, '0') + '-' + String(cyNow.getDate()).padStart(2, '0'), wk = 'wke:' + dkey;
          if (wd === 4 && hh >= 18 && hh <= 21 && !(res.notified || {})[wk]) {
            res.notified = res.notified || {}; res.notified[wk] = 1;
            const en = lang === 'en', t = (a, b) => en ? b : a, g = res.wkGood, pad = x => String(x).padStart(2, '0');
            const DN = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
            /* m-wke-closed (Μ12.34, 25/12/2026): όταν ο στόχος είναι κλειστός ή απαγορεύεται ΚΑΙ ΤΙΣ ΔΥΟ μέρες του Σαββατοκύριακου σε ΟΛΑ τα σημεία του χρήστη, το μήνυμα το λέει
               (πριν έγραφε «καμία μέρα δεν φτάνει τον στόχο σου», σαν να έφταιγε ο καιρός). Ο κανόνας είναι του forecast.js (AlkClosed), ίδιος με τη σελίδα Ειδοποιήσεις. */
            const ck = (g || res.gdm === 'sea') ? null : wkeClosed(globalThis.AlkClosed || (typeof self !== 'undefined' && self.AlkClosed), r.places, cyNow); /* με «μόνο Καλή θάλασσα» ο χρήστης δεν ζήτησε μέρες ψαρέματος: μένει το κείμενο της θάλασσας */
            /* για να μην έρχεται το ίδιο κάθε Πέμπτη επί μήνες: το «κλειστό / απαγορεύεται» γράφεται την πρώτη Πέμπτη που ισχύει για αυτό το είδος και μετά μία φορά τον μήνα
               (κλειδί στο notified ως το τέλος του μήνα)· τις άλλες Πέμπτες μόνο η θάλασσα (αν υπάρχει), αλλιώς κανένα μήνυμα */
            const spW = ((r.places || []).find(p => p && p.sp) || {}).sp || {}, mEnd = new Date(cyNow.getFullYear(), cyNow.getMonth() + 1, 0);
            const ckKey = 'wkc:' + String(spW.l || spW.n || '').toLowerCase().replace(/[^a-zα-ωά-ώ]+/g, '-').slice(0, 30) + ':' + mEnd.getFullYear() + '-' + pad(mEnd.getMonth() + 1) + '-' + pad(mEnd.getDate());
            const ckSay = !!ck && !res.notified[ckKey];
            const sat = new Date(cyNow.getTime() + 2 * 864e5), unconf = ck === 'season' && sat.getFullYear() > WKE_RULE_YEAR; /* ο κανόνας της κλειστής περιόδου έχει επιβεβαιωθεί μόνο για το 2026 (ίδιο με την Έναρξη εξόδου) */
            const seaOnly = (ck && res.gdm && res.wkSea) ? '🌊 ' + t('Θάλασσα μέσα στα όριά σου: ', 'Sea within your limits: ') + DN[new Date(res.wkSea.date + 'T12:00:00Z').getUTCDay()] + ' ' + pad(res.wkSea.win.s) + ':00–' + pad((res.wkSea.win.e + 1) % 24) + ':00 · ' + res.wkSea.place + '.' : '';
            const ckTxt = !ckSay ? '' : (ck === 'ban' ? t('Το είδος που διάλεξες απαγορεύεται για ερασιτέχνες στα σημεία σου.', 'The species you chose is not allowed for recreational fishing at your spots.')
              : unconf ? t('Το είδος που διάλεξες: ο κανόνας του ' + sat.getFullYear() + ' δεν έχει επιβεβαιωθεί· το ' + WKE_RULE_YEAR + ' ήταν κλειστό για ερασιτέχνες αυτή την περίοδο. Να μην κρατηθεί. Διάλεξε άλλο είδος στην Πρόγνωση.', 'The species you chose: the ' + sat.getFullYear() + ' rule is not confirmed yet; in ' + WKE_RULE_YEAR + ' it was closed to recreational fishing at this time of year. Better not to keep it. Choose another species in the Forecast.')
              : t('Το είδος που διάλεξες είναι κλειστό για ερασιτέχνες αυτή την περίοδο.', 'The species you chose is closed to recreational fishing at this time.')) + (ck === 'season' && unconf ? '' : ' ' + t('Διάλεξε άλλο είδος στην Πρόγνωση για να βλέπεις καλές μέρες.', 'Choose another species in the Forecast to see good days.'));
            const body = ck ? [ckTxt, seaOnly].filter(Boolean).join(' ')
              : g ? t('Καλύτερη ευκαιρία: ', 'Best chance: ') + DN[new Date(g.date + 'T12:00:00Z').getUTCDay()] + ' ' + pad(g.win.s) + ':00–' + pad((g.win.e + 1) % 24) + ':00 · ' + g.place + ' · ' + t('δείκτης ', 'score ') + g.best + '.'
              /* m-notif-d1: με «Καλή θάλασσα» (res.gdm 'sea' | 'both') και χωρίς καλή μέρα ψαρέματος: το μεγαλύτερο διάστημα μέσα στα όρια, χωρίς Δείκτη */
              : (res.gdm && res.wkSea) ? t('Καλή θάλασσα: ', 'Good sea: ') + DN[new Date(res.wkSea.date + 'T12:00:00Z').getUTCDay()] + ' ' + pad(res.wkSea.win.s) + ':00–' + pad((res.wkSea.win.e + 1) % 24) + ':00 · ' + res.wkSea.place + '. ' + t('Μέσα στα όριά σου.', 'Within your limits.')
              : res.gdm === 'sea' ? t('Αυτό το Σαββατοκύριακο δεν βγαίνει αρκετό διάστημα μέσα στα όριά σου στα σημεία σου. Δες την Πρόγνωση.', 'This weekend there is no long enough spell within your limits at your spots. See the Forecast.')
              : t('Αυτό το Σαββατοκύριακο καμία μέρα δεν φτάνει τον στόχο σου στα σημεία σου. Δες την Πρόγνωση για τις καλύτερες ώρες.', 'This weekend no day reaches your target at your spots. See the Forecast for the best hours.');
            if (body) { if (ckSay) res.notified[ckKey] = 1; /* μόνο αφού χτίστηκε το σώμα: αν κάτι σκάσει πιο πάνω, ο χρήστης δεν μένει χωρίς μήνυμα όλο τον μήνα */ res.msgs = (res.msgs || []).concat([{ kind: 'info', key: wk, title: '🎣 ' + t('Το Σαββατοκύριακό σου', 'Your weekend'), body, full: body, place: g ? null : null, t: null }]); } /* m-wke-closed: κενό σώμα (κλειστό είδος, όχι πρώτη Πέμπτη του μήνα, χωρίς καλή θάλασσα) → κανένα μήνυμα */
          }
        } catch (e) { log('weekly: ' + e.message); }
        // 1.1.0 / 1.1.2: «Σήμερα / Αύριο στα σημεία σου»: το προηγούμενο βράδυ (19:00–22:59) για αύριο, ή/και το πρωί (07:00–09:59) για σήμερα.
        // Ρύθμιση από την εφαρμογή: places[].morning = 'eve' (προεπιλογή) | 'morn' | 'both' | 'off' (το παλιό 'on' = πρωί).
        try {
          const mv = ((r.places || []).find(p => p && p.morning) || {}).morning || 'eve';
          const mode = mv === 'on' ? 'morn' : mv;
          const cyNow = nowIn(uz), hh = cyNow.getHours();
          const dkey = cyNow.getFullYear() + '-' + String(cyNow.getMonth() + 1).padStart(2, '0') + '-' + String(cyNow.getDate()).padStart(2, '0');
          const en = lang === 'en', pad = x => String(x).padStart(2, '0');
          res.notified = res.notified || {};
          const tg = res.todayGood, mk = 'mo:' + dkey;
          if ((mode === 'morn' || mode === 'both') && hh >= 7 && hh <= 9 && tg && tg.date === dkey && tg.win && tg.win.e >= hh && !res.notified[mk]) {
            res.notified[mk] = 1;
            const body = (en ? 'Today at ' : 'Σήμερα στο ') + tg.place + ': ' + pad(Math.max(tg.win.s, hh)) + ':00–' + pad((tg.win.e + 1) % 24) + ':00 · ' + (en ? 'score ' : 'δείκτης ') + tg.best + '.';
            res.msgs = (res.msgs || []).concat([{ kind: 'good', key: mk, title: '🌅 ' + (en ? 'Good fishing today' : 'Καλό ψάρεμα σήμερα'), body, full: body, place: null, t: null }]);
            stats.morning = (stats.morning || 0) + 1;
          }
          const mg = res.tmrGood, ek = mg ? 'ev:' + mg.date : null;
          /* αν ήδη φεύγει η βραδινή υπενθύμιση «Αύριο» για την ίδια τοποθεσία (από παλιότερη «καλή μέρα»), δεν στέλνεται δεύτερο μήνυμα */
          const dup = mg && ((res.msgs || []).some(m => m && m.key && String(m.key).indexOf(':eve:' + mg.date) >= 0) || !!res.notified['dg:' + mg.date] /* m-notif-s3b: το βραδινό «Αύριο» έφυγε ήδη απόψε */);
          if ((mode === 'eve' || mode === 'both') && hh >= 19 && hh <= 22 && mg && !res.notified[ek]) {
            res.notified[ek] = 1;
            if (!dup) {
              const body = (en ? 'Tomorrow at ' : 'Αύριο στο ') + mg.place + ': ' + pad(mg.win.s) + ':00–' + pad((mg.win.e + 1) % 24) + ':00 · ' + (en ? 'score ' : 'δείκτης ') + mg.best + '.';
              res.msgs = (res.msgs || []).concat([{ kind: 'good', key: ek, title: '🌙 ' + (en ? 'Good fishing tomorrow' : 'Καλό ψάρεμα αύριο'), body, full: body, place: null, t: mg.date }]);
              stats.evening = (stats.evening || 0) + 1;
            }
          }
        } catch (e) { log('morning: ' + e.message); }
        for (const m of res.msgs || []) {
          const at = new Date().toISOString();
          // v31z358: ίδιο μήνυμα την ίδια μέρα στον ίδιο χρήστη = μία φορά, ακόμα κι αν ο χρήστης έχει πολλές εγγραφές push (π.χ. παλιά συνδρομή)
          const ck = 'c' + m.kind + ':' + hash32(m.title + '|' + m.body) + ':' + at.slice(0, 10);
          const payload = { title: m.title, body: m.body, full: m.full, kind: m.kind, id: ck, tag: 'alk-' + ck, at, place: m.place || null, t: m.t || null };
          // ιστορικό στη βάση (για να φαίνεται στην εφαρμογή ακόμα κι αν δεν φτάσει το push)· αν υπάρχει ήδη, δεν ξαναστέλνεται
          let dup = false;
          try { const ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (r.user_id + '|' + ck).slice(0, 250), user_id: r.user_id, at, kind: m.kind, title: m.title, body: m.body, details: m.full, place: m.place || null, t: m.t || null }) }); dup = Array.isArray(ins) && ins.length === 0; }
          catch (e) { if (!stats.nlErr) { log('notif_log: ' + e.message + ' (τρέξε το notif_log.sql)'); stats.nlErr = 1; } }
          if (dup) { stats.dup = (stats.dup || 0) + 1; continue; }
          // στέλνεται σε όλες τις συσκευές του χρήστη μαζί
          for (const q of targets) {
            try { await webpush.sendNotification(q.sub, JSON.stringify(payload), { TTL: 6 * 3600 }); sent++; }
            catch (e) {
              if (e.statusCode === 404 || e.statusCode === 410) { await sb(`push_subs?id=eq.${encodeURIComponent(q.id)}`, { method: 'DELETE' }).catch(() => {}); if (q.id === r.id) gone = true; continue; }
              failed++; if (failed === 1) log('Push: ' + (e.statusCode || '') + ' ' + e.message + ' ' + String(e.body || '').slice(0, 160));
            }
          }
        }
        if (gone) continue;
        stats.fc += sent;
        // η κατάσταση «στάλθηκε» αποθηκεύεται πάντα, ώστε να μην ξαναβγαίνουν τα ίδια σε κάθε έλεγχο
        // v31z544: με πλάνο για σήμερα ξαναελέγχεται σε ~10 λεπτά (για το «ώρα να ξεκινήσεις»), αλλιώς σε ~3 ώρες
        const cyD = new Date().toLocaleDateString('en-CA', { timeZone: uz }), planToday = plans.some(p => p && p.date === cyD);
        /* m-notif-s3b · έλεγχος agent (P2): νυχτερινός έλεγχος κοντά στο ξημέρωμα δεν μεταθέτει τον πρωινό· ο επόμενος γίνεται στις 07:00 τοπική (όπως όταν η ησυχία δεν άγγιζε το checked_at) */
        let nightBack = 0; if (nightOn) { try { const c7 = nowIn(uz), to7 = ((7 - c7.getHours() + 24) % 24) * 60 - c7.getMinutes(); if (to7 > 0 && to7 < 180) nightBack = (180 - to7) * 60e3; } catch (e) { /* χωρίς ζώνη: κανονικά */ } }
        await upd({ checked_at: new Date(Date.now() - (planToday ? 170 * 60e3 : nightBack)).toISOString(), state: res.notified });
      } catch (e) { log('Forecast job: ' + e.message); try { await upd({ checked_at: new Date().toISOString() }); } catch (e2) { /* τίποτα */ } }
    }
  }
  mark('fc');
  // 7) Πτώση πίεσης κατά τη διάρκεια έξοδου: push και/ή Telegram στον ίδιο τον ψαρά (ενδεικτικό, από μοντέλο Open-Meteo)
  try {
    const PA_DROP = 3.0, PA_COOL = 3 * 3600e3;
    const act = (await sb('safety_trips?status=eq.active&last_lat=not.is.null&select=*')) || [];
    if (act.length && !('pa_at' in act[0])) log('Πίεση: λείπει η στήλη pa_at (τρέξε το safety-upgrade.sql).');
    else for (const t of act) {
      if (t.pa_at && Date.now() - Date.parse(t.pa_at) < PA_COOL) continue;
      let drop = null, now_ = null;
      try {
        const r = await F(`https://api.open-meteo.com/v1/forecast?latitude=${(+t.last_lat).toFixed(3)}&longitude=${(+t.last_lon).toFixed(3)}&hourly=pressure_msl&past_hours=4&forecast_hours=1&timezone=UTC`);
        const j = await r.json(), ts = (j.hourly && j.hourly.time) || [], ps = (j.hourly && j.hourly.pressure_msl) || [];
        let i = -1; for (let k = 0; k < ts.length; k++) if (Date.parse(ts[k] + 'Z') <= Date.now() && typeof ps[k] === 'number') i = k;
        if (i >= 3 && typeof ps[i - 3] === 'number') { now_ = ps[i]; drop = ps[i] - ps[i - 3]; }
      } catch (e) { log('Πίεση (Open-Meteo): ' + e.message); continue; }
      if (drop == null || drop > -PA_DROP) continue;
      const body = `Η πίεση πέφτει γρήγορα: ${drop.toFixed(1)} hPa σε 3 ώρες (τώρα ${Math.round(now_)} hPa). Συχνά σημαίνει αλλαγή καιρού. Κοίταξε τον ορίζοντα και την πρόγνωση. Ενδεικτικό, από μοντέλο.`;
      const c = await contactOf(t.user_id).catch(() => null);
      let sent = 0;
      if (c && c.self_chat_id != null && TG) { try { await tg('sendMessage', { chat_id: c.self_chat_id, text: '⚠ Alkyon: ' + body }); sent++; } catch (e) { log('Πίεση Telegram: ' + e.message); } }
      if (webpush) {
        const subs = await sb(`push_subs?user_id=eq.${t.user_id}&select=*`).catch(() => []);
        const at = new Date().toISOString(), key = 'trip-pa:' + t.id + ':' + at.slice(0, 13);
        try { await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (t.user_id + '|' + key).slice(0, 250), user_id: t.user_id, at, kind: 'pressure', title: '📉 Πτώση πίεσης στην έξοδο', body, details: body, place: { name: 'Έξοδος', lat: +t.last_lat, lon: +t.last_lon }, t: at }) }); } catch (e) { /* χωρίς ιστορικό */ }
        for (const r of subs || []) { try { await webpush.sendNotification(r.sub, JSON.stringify({ title: '📉 Πτώση πίεσης στην έξοδο', body, full: body, kind: 'pressure', id: key, tag: 'alk-trip-pa-' + at.slice(0, 13), at, place: { name: 'Έξοδος', lat: +t.last_lat, lon: +t.last_lon } }), { TTL: 3600 }); sent++; } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'DELETE' }).catch(() => {}); } }
      }
      await patch(t.id, { pa_at: new Date().toISOString() });
      if (sent) stats.pa++;
    }
  } catch (e) { log('Πίεση: ' + e.message); }
  mark('press');
  // 7β) Κοινότητα (βλ. commStep πιο πάνω· 1.9.61: καλείται και αμέσως από την εφαρμογή με action 'comm')
  if (late()) skip('comm'); else await commStep();
  mark('comm');

  // 7γ) 1.9.44 (1.9.47: καλύτερη ώρα, μόνο βράδια ±3 μέρες από τη νέα σελήνη): καλαμάρια γύρω από τη νέα σελήνη (μόνο όσοι το άνοιξαν: places[].squid === 'on').
  //   Οκτώβριος–Απρίλιος, 09:00–10:00 Κύπρου, από 3 μέρες πριν έως 2 μέρες μετά τη νέα σελήνη.
  //   Η καλύτερη ώρα κάθε βραδιού (δύση ±90′, άνεμος <8 kn, κύμα ≤0,6 m, PF.squidEves), πρώτο το καλύτερο. Μία ειδοποίηση ανά σελήνη ανά χρήστη (notif_log).
  if (webpush && late()) skip('squid');
  else if (webpush) {
    try {
      const nm = PF.nextMoon(Date.now() - 2 * 86400000); /* η νέα σελήνη που δεν έχει περάσει πάνω από 2 μέρες */
      /* 1.14.118: 09:00 στην ώρα του κάθε χρήστη (όχι πάντα Κύπρου), και εποχή ανά ημισφαίριο: Οκτ–Απρ στο βόρειο, Απρ–Οκτ στο νότιο (από το πρώτο μέρος του) */
      if (nm && nm.nw && nm.nw - Date.now() <= 3 * 86400000) {
        const nmKey = new Date(nm.nw).toISOString().slice(0, 10);
        const subsS = (await sb('push_subs?select=id,user_id,sub,places').catch(() => [])) || [];
        const byU = {}; for (const r of subsS) (byU[r.user_id] = byU[r.user_id] || []).push(r);
        const fcMem = {};
        for (const uid of Object.keys(byU)) {
          const rows = byU[uid]; const pls = rows.flatMap(r => r.places || []); if (!pls.find(p => p && p.squid === 'on')) continue;
          const uz = userTz(rows), ln = nowIn(uz), mon = ln.getMonth() + 1, south = (pls.find(p => p && typeof p.lat === 'number') || {}).lat < 0;
          if (ln.getHours() !== 9 || !(south ? (mon >= 4 && mon <= 10) : (mon >= 10 || mon <= 4))) continue;
          // 1.9.48: όλα τα μέρη του χρήστη (έως 6), όχι μόνο το πρώτο· το καλύτερο βράδυ από όλα, με το όνομα του μέρους
          const seen = {}, plist = [];
          for (const p of pls) { if (!p || typeof p.lat !== 'number' || typeof p.lon !== 'number') continue; const k = (+p.lat).toFixed(2) + ',' + (+p.lon).toFixed(2); if (seen[k]) continue; seen[k] = 1; plist.push({ p, k }); if (plist.length >= 6) break; }
          if (!plist.length) continue;
          const en = !!pls.find(p => p && p.lang === 'en');
          let good = [];
          for (const { p, k } of plist) {
            let fc = fcMem[k]; if (fc === undefined) { try { fc = await PF.getForecast(+p.lat, +p.lon, F, { days: 6, sp: { n: 'Καλαμάρι', l: 'Loligo vulgaris', sst: [14, 24] } }); } catch (e) { log('squid fc: ' + e.message); fc = null; } fcMem[k] = fc; }
            if (!fc || !fc.days) continue;
            good = good.concat(PF.squidEves(fc.days, nm.nw, { now: (fc.nowLocal || '').slice(0, 13) + ':00', lat: +p.lat, lon: +p.lon, tz: fc.tz }).map(g => ({ ...g, name: p.name || '' })));
          }
          if (!good.length) continue;
          good.sort((x, y) => y.score - x.score);
          // ένα βράδυ ανά μέρα στη λίστα (το καλύτερο μέρος εκείνης της μέρας)
          const byDay = {}; good = good.filter(g => byDay[g.date] ? false : (byDay[g.date] = 1));
          const multi = plist.length > 1;
          const pad = (n) => String(n).padStart(2, '0');
          const at_ = (g) => multi && g.name ? (en ? ' at ' : ' στο ') + g.name : '';
          const slot = (g) => PF.dayLabel(g.date) + ' ' + pad(g.hr) + ':00–' + pad((g.hr + 1) % 24) + ':00' + at_(g);
          const b0 = good[0], rest = good.slice(1, 4).map((g) => PF.dayLabel(g.date) + ' ' + pad(g.hr) + ':00' + at_(g));
          const nmTxt = new Date(nm.nw).toLocaleDateString(en ? 'en-GB' : 'el-GR', { timeZone: uz, weekday: 'long', day: 'numeric', month: 'long' });
          const title = en ? '🦑 Squid: new moon ' + nmTxt : '🦑 Καλαμάρια: νέα σελήνη ' + nmTxt;
          const body = (en ? 'Best: ' : 'Καλύτερο: ') + slot(b0) + (en ? ' (score ' : ' (βαθμός ') + b0.score + ')' + (b0.dark && PF.darkTxt ? ' · ' + PF.darkTxt(b0.dark, en) : '') + (rest.length ? (en ? ' · also ' : ' · επίσης ') + rest.join(', ') : '') + (!multi && b0.name ? ' · ' + b0.name : '');
          const at = new Date().toISOString();
          let ins = null; try { ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (uid + '|sq:' + nmKey).slice(0, 250), user_id: uid, at, kind: 'good', title, body }) }); } catch (e) { log('squid notif_log: ' + e.message); continue; } /* 1.9.48: χωρίς καταγραφή δεν στέλνουμε (αλλιώς θα ξαναστελνόταν την επόμενη μέρα) */
          if (!Array.isArray(ins) || !ins.length) continue;
          for (const r of rows) {
            try { await webpush.sendNotification(r.sub, JSON.stringify({ title, body, full: body, kind: 'good', id: 'sq:' + nmKey, tag: 'alk-sq-' + nmKey, at }), { TTL: 6 * 3600 }); stats.squid = (stats.squid || 0) + 1; }
            catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'DELETE' }).catch(() => {}); }
          }
        }
      }
    } catch (e) { log('squid: ' + e.message); }
  }

  mark('squid');
  // 8) v31z543: κατά την έξοδο, και με κλειστό κινητό: (α) καιρός που χαλάει τις επόμενες 3 ώρες στη θέση της εξόδου (καταιγίδα, άνεμος/ριπές/κύμα πάνω από τα όριά σου),
  //    (β) «ώρα να γυρίσεις»: απόσταση από το λιμάνι σου και ταχύτητα επιστροφής σε σχέση με τη δύση και την ώρα επιστροφής που δήλωσες. Έλεγχος ανά ~15 λεπτά.
  try {
    if (webpush && await stepDue('trip_wx', 15 * 60e3)) {
      const act = (await sb('safety_trips?status=eq.active&last_lat=not.is.null&select=*')) || [];
      for (const t of act) {
        const subs = (await sb(`push_subs?user_id=eq.${t.user_id}&select=*`).catch(() => [])) || []; if (!subs.length) continue;
        const pl = [].concat(...subs.map(x => x.places || [])), cfg = pl.find(p => p && (p.lim || p.home)) || pl[0] || {};
        const en = cfg.lang === 'en', tx = (a, b) => en ? b : a, L = Object.assign({ wind: 14, gust: 24, wave: 0.9 }, cfg.lim || {});
        const lat = +t.last_lat, lon = +t.last_lon, now = Date.now(), msgs = [];
        const uz = userTz(subs);   // 1.14.118: ώρες στα μηνύματα στην ώρα του χρήστη
        const hm = ms => new Date(ms).toLocaleTimeString('en-GB', { timeZone: uz, hour: '2-digit', minute: '2-digit' });
        /* (α) καιρός */
        try {
          const q = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&forecast_hours=4&timezone=UTC`;
          const [w, m] = await Promise.all([F(`https://api.open-meteo.com/v1/forecast?${q}&hourly=wind_speed_10m,wind_gusts_10m,weather_code&wind_speed_unit=kn`).then(r => r.json()), F(`https://marine-api.open-meteo.com/v1/marine?${q}&hourly=wave_height`).then(r => r.json()).catch(() => null)]);
          const ts = (w.hourly && w.hourly.time) || [], H = w.hourly || {}, wv = (m && m.hourly && m.hourly.wave_height) || [];
          let storm = null, over = null;
          ts.forEach((tt, i) => { const ms = Date.parse(tt + 'Z'); if (ms < now - 3600e3 || ms > now + 3 * 3600e3) return;
            if (!storm && H.weather_code && H.weather_code[i] >= 95) storm = ms;
            const ws = H.wind_speed_10m && H.wind_speed_10m[i], gs = H.wind_gusts_10m && H.wind_gusts_10m[i], wh = wv[i];
            if (!over && ((ws != null && ws > L.wind) || (gs != null && gs > L.gust) || (wh != null && wh > L.wave))) over = { ms, ws, gs, wh }; });
          if (storm) msgs.push({ k: 'storm:' + new Date(storm).toISOString().slice(0, 13), title: tx('⛈ Πιθανή καταιγίδα', '⛈ Thunderstorm possible'), body: tx('Γύρω στις ', 'Around ') + hm(storm) + tx(' στην περιοχή της εξόδου σου. Κοίταξε τον ουρανό και σκέψου την επιστροφή.', ' near your trip area. Watch the sky and consider heading back.') });
          if (over) msgs.push({ k: 'wx:' + new Date(over.ms).toISOString().slice(0, 10), title: tx('💨 Ο καιρός χαλάει', '💨 Weather is getting worse'), body: tx('Γύρω στις ', 'Around ') + hm(over.ms) + ': ' + [over.ws != null ? tx('άνεμος ', 'wind ') + Math.round(over.ws) + ' kn' : '', over.gs != null && over.gs > L.gust ? tx('ριπές ', 'gusts ') + Math.round(over.gs) + ' kn' : '', over.wh != null && over.wh > L.wave ? tx('κύμα ', 'waves ') + over.wh.toFixed(1) + ' m' : ''].filter(Boolean).join(', ') + tx(' (πάνω από τα όριά σου).', ' (over your limits).'), ms: over.ms });
        } catch (e) { log('Καιρός εξόδου: ' + e.message); }
        /* (β) ώρα να γυρίσεις */
        const hm0 = cfg.home;
        if (hm0 && hm0.lat != null) {
          const R = Math.PI / 180, dx = (hm0.lon - lon) * R * Math.cos((hm0.lat + lat) / 2 * R), dy = (hm0.lat - lat) * R, km = Math.sqrt(dx * dx + dy * dy) * 6371 * 1.1, nm = km / 1.852;
          const kn = +hm0.kn > 2 ? +hm0.kn : 15, eta = nm / kn * 60;
          if (nm >= 0.5) {
            const name = hm0.name || tx('το λιμάνι', 'the port'), due = t.due_at ? Date.parse(t.due_at) : null;
            if (due && due > now && due - now <= (eta + 10) * 60e3) msgs.push({ k: 'due:' + t.due_at, title: tx('🏠 Ώρα να γυρίσεις', '🏠 Time to head back'), body: tx('Για να είσαι πίσω στις ', 'To be back by ') + hm(due) + tx(' που δήλωσες, ξεκίνα τώρα: ~', ' as planned, leave now: ~') + Math.round(eta) + tx('′ για ', ' min to ') + name + ' (' + nm.toFixed(1) + ' nm).' });
            try { if (PF && PF.sunMoon) { const d = new Date().toLocaleDateString('en-CA', { timeZone: uz }), tz = Math.round((Date.parse(new Date().toLocaleString('en-US', { timeZone: uz })) - Date.parse(new Date().toLocaleString('en-US', { timeZone: 'UTC' }))) / 60000);
              const sm = PF.sunMoon(d, lat, lon, tz), set = Date.parse(d + 'T00:00:00Z') - tz * 60e3 + sm.set * 60e3;
              if (set > now && set - now <= (eta + 15) * 60e3) msgs.push({ k: 'sunset:' + d, title: tx('🌅 Η δύση πλησιάζει', '🌅 Sunset is near'), body: tx('Δύση στις ', 'Sunset at ') + hm(set) + tx('. Χρειάζεσαι ~', '. You need ~') + Math.round(eta) + tx('′ για ', ' min to ') + name + ' (' + nm.toFixed(1) + ' nm).' }); } } catch (e) { /* χωρίς δύση */ }
            const wx = msgs.find(x => x.ms); if (wx && wx.ms - now <= (eta + 30) * 60e3) msgs.push({ k: 'back:' + new Date(wx.ms).toISOString().slice(0, 13), title: tx('🏠 Ώρα να γυρίσεις', '🏠 Time to head back'), body: tx('Ο καιρός χαλάει γύρω στις ', 'The weather turns around ') + hm(wx.ms) + tx(' και η επιστροφή θέλει ~', ' and the trip home takes ~') + Math.round(eta) + tx('′ (', ' min (') + nm.toFixed(1) + ' nm).' });
          }
        }
        for (const m of msgs) {
          const at = new Date().toISOString(), key = 'trip-wx:' + t.id + ':' + m.k;
          let ins = null; try { ins = await sb('notif_log', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ id: (t.user_id + '|' + key).slice(0, 250), user_id: t.user_id, at, kind: 'info', title: m.title, body: m.body, details: m.body, place: { name: tx('Έξοδος', 'Trip'), lat, lon }, t: at }) }); } catch (e) { ins = [1]; }
          if (Array.isArray(ins) && !ins.length) continue; /* στάλθηκε ήδη */
          for (const r of subs) { try { await webpush.sendNotification(r.sub, JSON.stringify({ title: m.title, body: m.body, full: m.body, kind: 'info', id: key, tag: 'alk-' + key.slice(-40), at, place: { name: tx('Έξοδος', 'Trip'), lat, lon } }), { TTL: 1800 }); stats.tripwx = (stats.tripwx || 0) + 1; } catch (e) { /* συνδρομή που έληξε: καθαρίζεται στο 6 */ } }
        }
      }
      await stepOk('trip_wx');
    }
  } catch (e) { log('Καιρός εξόδου: ' + e.message); }
  mark('tripwx');
  // 8β) 1.14.21–1.14.23: «Πότε τσιμπάνε» από τον catch_obs (ανώνυμα, με συγκατάθεση).
  //  (α) Συμπλήρωση καιρού (κάθε εκτέλεση, λίγα κελιά) από το ιστορικό του Open-Meteo, ίδια πηγή για όλους:
  //      ψάρι/χαμένο → cond.e (η ώρα του) + cond.d (όλες οι ώρες φωτός της ίδιας μέρας, για σύγκριση)· έξοδος → cond.e (κάθε ώρα της). cond.enr=2.
  //  (β) Συγκεντρωτικά (μία φορά τη μέρα μετά τις 03:00 Κύπρου), δύο μέθοδοι:
  //      1. ΟΛΑ τα ψάρια, σύγκριση με τις ώρες της ίδιας μέρας (cc): πόσο πιο συχνή είναι μια συνθήκη στα ψάρια απ' ό,τι στις ώρες που υπήρχαν.
  //         Αφού ο ψαράς ήταν έξω εκείνη τη μέρα, η επιλογή «βγαίνω με καλό καιρό» δεν αλλοιώνει το αποτέλεσμα. Σελήνη: σύγκριση με ομοιόμορφη κατανομή.
  //      2. Έξοδοι (r): ψάρια ανά ώρα ψαρέματος, μετράνε και οι ώρες χωρίς ψάρι. Για είδος: οι έξοδοι με αυτόν τον στόχο (αν ≥ 10 ώρες).
  //      Ευρήματα (ins) με «both» όταν συμφωνούν και οι δύο, και «τι δούλεψε» (τεχνική, δόλωμα, βάθος) στις καλές συνθήκες.
  //      Κλειδιά bite_stats: 'all', 'sp:<είδος>', 'r:<κελί 2°>'· προσωπικά στον user_bite_stats (μόνο ο ίδιος τα διαβάζει).
  //  (γ) 1.14.23: κάθε απόγευμα (17–19 Κύπρου) ειδοποίηση «🎯 Αύριο … μοιάζει με τις καλύτερες ώρες σου» όταν η πρόγνωση ταιριάζει με τα προσωπικά ευρήματα.
  if (PF && late()) skip('bstats');
  else if (PF) {
    const HR = 3600000, DAY = 86400000, isoD = ms => new Date(ms).toISOString().slice(0, 10), nz = v => (typeof v === 'number' && isFinite(v)) ? v : null;
    const tzOf = lon => Math.round((+lon || 0) / 15) * 60, SMC = {}, SOL = {};
    const sunOf = (ms, la, lo) => { const tz = tzOf(lo), d = isoD(ms + tz * 60000), ck = d + ',' + la + ',' + lo; return { sm: SMC[ck] || (SMC[ck] = PF.sunMoon(d, +la, +lo, tz)), tz, d }; };
    const wxCache = {};
    const wxFor = async (la, lo, d1, d2) => {
      const ck = la + ',' + lo + ',' + d1 + ',' + d2; if (ck in wxCache) return wxCache[ck];
      const t1 = Date.parse(d1 + 'T00:00:00Z'), fut = Date.parse(d2 + 'T00:00:00Z') > Date.now() - DAY, recent = Date.now() - t1 < 85 * DAY;
      const past = Math.max(1, Math.min(92, Math.ceil((Date.now() - t1) / DAY) + 1)), pos = 'latitude=' + la + '&longitude=' + lo + '&timezone=GMT';
      const wv = 'temperature_2m,pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,precipitation';
      const mv = 'wave_height,wave_period,sea_surface_temperature,sea_level_height_msl,ocean_current_velocity';
      const fd = fut ? 3 : 1;
      const wu = recent ? `https://api.open-meteo.com/v1/forecast?${pos}&hourly=${wv}&past_days=${past}&forecast_days=${fd}&wind_speed_unit=kn`
        : `https://archive-api.open-meteo.com/v1/archive?${pos}&hourly=${wv}&start_date=${d1}&end_date=${d2}&wind_speed_unit=kn`;
      const mu = `https://marine-api.open-meteo.com/v1/marine?${pos}&hourly=${mv}` + (recent ? `&past_days=${past}&forecast_days=${fd}` : `&start_date=${d1}&end_date=${d2}`) + '&cell_selection=sea';
      const get = u => F(u).then(r => r.ok ? r.json() : null).catch(() => null);
      const [w, m] = await Promise.all([get(wu), get(mu)]);
      if (!w || !w.hourly || !w.hourly.time) return (wxCache[ck] = null);
      const H = {}, wh = w.hourly, mh = (m && m.hourly) || {}, mi = {};
      (mh.time || []).forEach((t, i) => { mi[t] = i; });
      wh.time.forEach((t, i) => { const k = mi[t], g = (a) => k == null ? null : nz(mh[a] && mh[a][k]);
        H[t] = { wind: nz(wh.wind_speed_10m[i]), gust: nz(wh.wind_gusts_10m && wh.wind_gusts_10m[i]), wdeg: nz(wh.wind_direction_10m && wh.wind_direction_10m[i]), press: nz(wh.pressure_msl[i]), cloud: nz(wh.cloud_cover[i]), rain: nz(wh.precipitation && wh.precipitation[i]), temp: nz(wh.temperature_2m[i]),
          wave: g('wave_height'), per: g('wave_period'), sst: g('sea_surface_temperature'), sl: g('sea_level_height_msl'), cur: g('ocean_current_velocity') }; });
      return (wxCache[ck] = H);
    };
    const key = ms => new Date(Math.round(ms / HR) * HR).toISOString().slice(0, 13) + ':00';
    const feat = (H, ms) => { const t = Math.round(ms / HR) * HR, a = H[key(t)]; if (!a) return null; const b = H[key(t - 3 * HR)], p1 = H[key(t - HR)], n1 = H[key(t + HR)];
      const o = { t, wind: a.wind, gust: a.gust, wdeg: a.wdeg, press: a.press, cloud: a.cloud, rain: a.rain, temp: a.temp, wave: a.wave, per: a.per, sst: a.sst, cur: a.cur };
      if (a.press != null && b && b.press != null) o.pt = Math.round((a.press - b.press) * 10) / 10;
      if (p1 && n1 && p1.sl != null && n1.sl != null) o.tide = Math.round((n1.sl - p1.sl) * 100) / 100;
      // 1.14.25: νερό που ζεσταίνει/κρυώνει (3 μέρες) και θάλασσα τις 2 προηγούμενες μέρες (θολούρα από κύμα: εκτίμηση διαύγειας)
      const s72 = H[key(t - 72 * HR)]; if (a.sst != null && s72 && s72.sst != null) o.sstd = Math.round((a.sst - s72.sst) * 10) / 10;
      let wmx = null; for (let q = 1; q <= 48; q++) { const x = H[key(t - q * HR)]; if (x && x.wave != null && (wmx == null || x.wave > wmx)) wmx = x.wave; } if (wmx != null) o.wv48 = wmx;
      for (const k of Object.keys(o)) if (o[k] == null) delete o[k]; else if (k !== 't' && k !== 'tide' && k !== 'pt' && k !== 'sstd') o[k] = Math.round(o[k] * 10) / 10;
      return o; };
    // ώρες φωτός (ανατολή −1 h … δύση +1 h) της τοπικής μέρας μιας στιγμής
    // 1.14.26: σύγκριση με τις ώρες που θα μπορούσε να πιαστεί: τσίμπημα τη μέρα → ώρες φωτός· τσίμπημα βράδυ/νύχτα → από 2 ώρες πριν τη δύση ως την ανατολή
    const nightHours = (ms, la, lo) => { const { sm, tz, d } = sunOf(ms, la, lo); if (!sm || sm.rise == null) return []; const d0 = Date.parse(d + 'T00:00:00Z') - tz * 60000, m = (ms + tz * 60000) % DAY / 60000, out = [];
      let a, b; if (m < sm.rise + 60) { const p = sunOf(ms - DAY, la, lo).sm; a = d0 - DAY + ((p && p.set != null ? p.set : sm.set) - 120) * 60000; b = d0 + sm.rise * 60000; } else { const nx = sunOf(ms + DAY, la, lo).sm; a = d0 + (sm.set - 120) * 60000; b = d0 + DAY + ((nx && nx.rise != null ? nx.rise : sm.rise)) * 60000; }
      for (let t = Math.ceil(a / HR) * HR; t <= b; t += HR) out.push(t); return out; };
    const ctlHours = (ms, la, lo) => { const { sm, tz } = sunOf(ms, la, lo); if (!sm || sm.rise == null) return []; const m = (ms + tz * 60000) % DAY / 60000; return (m >= sm.rise - 60 && m <= sm.set - 120) ? dayHours(ms, la, lo) : nightHours(ms, la, lo); };
    const thermoOf = P => { if (!P || P.length < 3) return null; let best = null; const gr = i => (P[i].t - P[i + 1].t) / Math.max(0.5, P[i + 1].d - P[i].d);
      for (let i = 0; i < P.length - 1; i++) { const g = gr(i); if (!best || g > best.g) best = { g, i }; }
      if (!best || best.g < 0.05 || P[0].t - P[P.length - 1].t < 1) return null; let a = best.i; while (a > 0 && gr(a - 1) >= best.g * 0.5) a--; return { top: P[a].d }; };
    const dayHours = (ms, la, lo) => { const { sm, tz, d } = sunOf(ms, la, lo); if (!sm || sm.rise == null) return []; const d0 = Date.parse(d + 'T00:00:00Z') - tz * 60000, out = [];
      for (let m = Math.ceil((sm.rise - 60) / 60) * 60; m <= sm.set + 60; m += 60) out.push(d0 + m * 60000); return out; };
    /* 26/11/2026: όριο χρόνου μέσα στη συμπλήρωση (καιρός, χλωροφύλλη, θερμοκλινές): νέα εγγραφή ξεκινά μόνο ως το μισό του προϋπολογισμού·
       οι υπόλοιπες μένουν για την επόμενη εκτέλεση. Μέρα χωρίς δορυφορική τιμή/προφίλ ακόμα: νέα προσπάθεια το νωρίτερο σε 3 ώρες
       (cond.cht / cond.tht = πότε δοκιμάστηκε), όχι σε κάθε εκτέλεση των 5′. */
    const enrLate = () => Date.now() - T0 > budgetMs * 0.5, RETRY = 3 * HR;
    const patchCond = (id, cond) => sb(`catch_obs?id=eq.${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ cond }) });
    try {
      const todo = (await sb(`catch_obs?select=id,kind,day,ms,ms2,lat,lon,cond&cond->>enr=is.null&ms=lt.${Date.now() - 2 * HR}&lat=not.is.null&order=id.asc&limit=60`)) || [];
      let cells = 0, done = 0;
      for (const r of todo) {
        if (enrLate()) { skip('benr'); break; }
        if (r.kind === 'trip' && !(r.ms2 && r.ms2 < Date.now() - HR)) continue;
        const t0 = +r.ms - 80 * HR, t1 = (r.kind === 'trip' ? +r.ms2 : +r.ms) + 30 * HR;
        const ck = r.lat + ',' + r.lon + ',' + isoD(t0) + ',' + isoD(t1); if (!(ck in wxCache)) { if (cells >= 10) continue; cells++; }
        const H = await wxFor(+r.lat, +r.lon, isoD(t0), isoD(t1));
        const cond = Object.assign({}, r.cond || {}); delete cond.e; delete cond.d;
        if (!H) cond.enr = -1;
        else if (r.kind === 'trip') { const hs = []; for (let t = Math.ceil(+r.ms / HR) * HR; t <= +r.ms2 && hs.length < 24; t += HR) { const f = feat(H, t); if (f) hs.push(f); }
          if (!hs.length) { const f = feat(H, (+r.ms + +r.ms2) / 2); if (f) hs.push(f); } cond.e = hs; cond.enr = hs.length ? 2 : -1; }
        else { const f = feat(H, +r.ms); if (f) { cond.e = f; cond.d = ctlHours(+r.ms, r.lat, r.lon).map(t => feat(H, t)).filter(Boolean); } cond.enr = f ? 2 : -1; }
        await sb(`catch_obs?id=eq.${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ cond }) });
        done++;
      }
      if (done) stats.benr = done;
    } catch (e) { log('bite stats: enrich ' + e.message); }
    // 1.14.29: χλωροφύλλη (Copernicus Μεσογείου, δορυφόρος L4 χωρίς κενά από σύννεφα) τη μέρα του ψαριού/της εξόδου → f.chl σε κάθε ώρα (cond.chv = 1 όταν ελέγχθηκε)
    try {
      const todoC = (await sb(`catch_obs?select=id,day,lat,lon,cond&cond->>enr=eq.2&and=(or(cond->>chv.is.null,cond->>chv.eq.1),or(cond->>cht.is.null,cond->>cht.lt.${Date.now() - RETRY}))&lat=gt.30&lat=lt.46.5&lon=gt.-6&lon=lt.37&order=id.asc&limit=12`)) || [];
      if (todoC.length) {
        const lr = await F(env.SUPABASE_URL + '/functions/v1/water-clarity?mode=layers').then(r => r.ok ? r.json() : null).catch(() => null), L = lr && lr.chl && lr.chl.layer;
        // παλιότερες μέρες: το αρχείο (MY L4) του ίδιου δορυφορικού προϊόντος· το NRT κρατά μόνο τους τελευταίους μήνες
        let LMY = null; const myLayer = async () => { if (LMY !== null) return LMY; LMY = ''; try { const r = await F('https://wmts.marine.copernicus.eu/teroWmts/OCEANCOLOUR_MED_BGC_L4_MY_009_144?service=WMTS&version=1.0.0&request=GetCapabilities'); if (r.ok) { const ids = [...(await r.text()).matchAll(/<(?:[\w-]+:)?Identifier[^>]*>\s*([^<]+?\/CHL)\s*<\//gi)].map(m => m[1]).filter(x => /P1D/i.test(x)); LMY = ids.sort((a, b) => (/gapfree/i.test(b) ? 1 : 0) - (/gapfree/i.test(a) ? 1 : 0))[0] || ''; } } catch (e) { } return LMY; };
        if (L) {
          const tile = (la, lo) => { const n = 1024, x = (lo + 180) / 360 * n, sn = Math.sin(la * Math.PI / 180), y = (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * n, col = Math.floor(x), row = Math.floor(y); return { col, row, i: Math.min(255, Math.floor((x - col) * 256)), j: Math.min(255, Math.floor((y - row) * 256)) }; };
          const num = o => { const fs = o && Array.isArray(o.features) ? o.features : []; for (const f of fs) { const v = f && f.properties && f.properties.value; const n = Array.isArray(v) ? v.find(x => typeof x === 'number') : v; if (typeof n === 'number' && isFinite(n) && n > 0 && n < 50) return n; } return null; };
          const one = async (la, lo, day, ly) => { const t = tile(la, lo); try { const r = await F('https://wmts.marine.copernicus.eu/teroWmts/?service=WMTS&version=1.0.0&request=GetFeatureInfo&layer=' + encodeURIComponent(ly || L) + '&tilematrixset=EPSG:3857&tilematrix=10&tilerow=' + t.row + '&tilecol=' + t.col + '&i=' + t.i + '&j=' + t.j + '&INFOFORMAT=application/json&time=' + day + 'T00:00:00.000Z'); return r.ok ? num(await r.json()) : null; } catch (e) { return null; } };
          let nC = 0;
          for (const r of todoC) {
            if (enrLate()) { skip('bchl'); break; }
            const la = +r.lat, lo = +r.lon, day = r.day; if (!day) continue; const d = 0.04, dl = d / Math.cos(la * Math.PI / 180);
            const pts = [[la, lo], [la + d, lo], [la - d, lo], [la, lo + dl], [la, lo - dl], [la + d, lo + dl], [la - d, lo - dl], [la + d, lo - dl], [la - d, lo + dl]];
            let v = (await Promise.all(pts.map(p => one(p[0], p[1], day)))).filter(x => x != null);
            if (!v.length) { const my = await myLayer(); if (my) v = (await Promise.all(pts.map(p => one(p[0], p[1], day, my)))).filter(x => x != null); }
            if (!v.length) { const pts2 = pts.slice(1).map(p => [la + (p[0] - la) * 2.2, lo + (p[1] - lo) * 2.2]); v = (await Promise.all(pts2.map(p => one(p[0], p[1], day)))).filter(x => x != null); }   // κοντά στην ακτή: ~9 km γύρω
            v.sort((a, b) => a - b); const chl = v.length ? Math.round(v[v.length >> 1] * 1000) / 1000 : null;
            if (chl == null && day >= isoD(Date.now() - 4 * DAY)) { await patchCond(r.id, Object.assign({}, r.cond || {}, { cht: Date.now() })); continue; }   // ο δορυφόρος βγάζει τη μέρα με 1–3 μέρες καθυστέρηση: ξαναδοκιμάζει σε 3 ώρες
            const cond = Object.assign({}, r.cond || {}); delete cond.cht; cond.chv = 2; if (chl != null) { cond.chl = chl; const put = o => { if (Array.isArray(o)) o.forEach(x => { if (x) x.chl = chl; }); else if (o) o.chl = chl; }; put(cond.e); put(cond.d); }
            await sb(`catch_obs?id=eq.${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ cond }) }); nC++; }
          if (nC) stats.bchl = nC;
        }
      }
    } catch (e) { log('bite stats: chl ' + e.message); }
    // 1.14.30: θερμοκλινές τη μέρα του ψαριού (μοντέλο Copernicus Μεσογείου, μέσω water-clarity ?mode=profile&day=) → f.thd σε κάθε ώρα: 0 = ανακατεμένο νερό, αλλιώς βάθος (m) που αρχίζει
    try {
      const todoT = (await sb(`catch_obs?select=id,day,lat,lon,cond&cond->>enr=eq.2&cond->>thv=is.null&or=(cond->>tht.is.null,cond->>tht.lt.${Date.now() - RETRY})&lat=gt.30&lat=lt.46.5&lon=gt.-6&lon=lt.37&order=id.asc&limit=6`)) || [];
      let nT = 0;
      for (const r of todoT) {
        if (enrLate()) { skip('bthd'); break; }
        if (!r.day) continue; let v = null;
        try { const q = await F(env.SUPABASE_URL + '/functions/v1/water-clarity?mode=profile&lat=' + (+r.lat).toFixed(2) + '&lon=' + (+r.lon).toFixed(2) + '&day=' + r.day); v = await q.json().catch(() => null); } catch (e) { v = null; }
        const P = v && Array.isArray(v.prof) ? v.prof.filter(x => typeof x.d === 'number' && typeof x.t === 'number').sort((a, b) => a.d - b.d) : null;
        if (!v || ((!P || P.length < 3) && r.day >= isoD(Date.now() - 4 * DAY))) { await patchCond(r.id, Object.assign({}, r.cond || {}, { tht: Date.now() })); continue; }   // χωρίς απάντηση ή πολύ πρόσφατη μέρα: ξανά σε 3 ώρες
        const cond = Object.assign({}, r.cond || {}); delete cond.tht; cond.thv = 1;
        if (P && P.length >= 3) { const th = thermoOf(P), thd = th ? th.top : 0; cond.thd = thd; const put = o => { if (Array.isArray(o)) o.forEach(x => { if (x) x.thd = thd; }); else if (o) o.thd = thd; }; put(cond.e); put(cond.d); }
        await sb(`catch_obs?id=eq.${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ cond }) }); nT++; }
      if (nT) stats.bthd = nT;
    } catch (e) { log('bite stats: thermo ' + e.message); }

    // συνθήκες → κουτάκια (ίδια σειρά με τις ετικέτες στο v4/contrib.js)
    const sunBin = (ms, la, lo) => { const { sm, tz } = sunOf(ms, la, lo); const m = (ms + tz * 60000) % DAY / 60000;
      if (!sm || sm.rise == null) return null; if (m < sm.rise - 60 || m > sm.set + 60) return 0; if (m < sm.rise + 90) return 1; if (m > sm.set - 90) return 5; const mid = (sm.rise + sm.set) / 2; return m < mid - 120 ? 2 : m <= mid + 120 ? 3 : 4; };
    const solBin = (ms, la, lo) => { const d = isoD(ms), ck = d + ',' + la + ',' + lo; const ps = SOL[ck] || (SOL[ck] = PF.solunarPeriods(Date.parse(d + 'T00:00:00Z') - 6 * HR, Date.parse(d + 'T00:00:00Z') + 30 * HR, +la, +lo));
      const p = ps.find(x => ms >= x.s && ms <= x.e && x.kind === 'major') || ps.find(x => ms >= x.s && ms <= x.e); return p ? (p.kind === 'major' ? 0 : 1) : 2; };
    const FX = {
      sun: (f, ms, la, lo) => sunBin(ms, la, lo), moon: (f, ms) => Math.round(PF.moonPhase(ms).f * 8) % 8, sol: (f, ms, la, lo) => solBin(ms, la, lo),
      pt: f => f.pt == null ? null : f.pt <= -0.7 ? 0 : f.pt >= 0.7 ? 2 : 1,
      pl: f => f.press == null ? null : f.press < 1010 ? 0 : f.press < 1015 ? 1 : f.press < 1020 ? 2 : 3,
      wind: f => f.wind == null ? null : f.wind < 5 ? 0 : f.wind < 10 ? 1 : f.wind < 15 ? 2 : 3,
      wave: f => f.wave == null ? null : f.wave < 0.3 ? 0 : f.wave < 0.6 ? 1 : f.wave < 1 ? 2 : 3,
      tide: f => f.tide == null ? null : f.tide >= 0.02 ? 0 : f.tide <= -0.02 ? 1 : 2,
      cloud: f => f.cloud == null ? null : f.cloud < 25 ? 0 : f.cloud < 75 ? 1 : 2,
      rain: f => f.rain == null ? null : f.rain >= 0.2 ? 1 : 0,
      cur: f => f.cur == null ? null : f.cur < 0.4 ? 0 : f.cur < 1 ? 1 : 2,
      sstd: f => f.sstd == null ? null : f.sstd <= -0.5 ? 0 : f.sstd >= 0.5 ? 2 : 1,
      // 1.14.26: πραγματικό σκοτάδι = φάση σελήνης × πόσο ψηλά είναι × νέφωση (0 μέρα, 1 πολύ σκοτεινά, 2 μισοσκόταδο, 3 φεγγαρόφωτο)
      dark: (f, ms, la, lo) => { const sb = sunBin(ms, la, lo); if (sb == null) return null; if (sb >= 2 && sb <= 4) return 0; const al = PF.moonAlt(ms, +la, +lo), il = PF.moonPhase(ms).illum;
        const L = il * Math.max(0, Math.sin(al * Math.PI / 180)) * (1 - 0.8 * Math.min(100, Math.max(0, f.cloud == null ? 30 : f.cloud)) / 100); return L < 0.05 ? 1 : L < 0.25 ? 2 : 3; },
      // ώρες μετά τη δύση (0 μέρα, 1 0–1 h, 2 1–3 h, 3 3–6 h, 4 αργά τη νύχτα, 5 πριν την αυγή)
      aft: (f, ms, la, lo) => { const { sm, tz } = sunOf(ms, la, lo); if (!sm || sm.rise == null) return null; const m = (ms + tz * 60000) % DAY / 60000;
        if (m >= sm.rise && m < sm.set) return 0; if (m < sm.rise && m >= sm.rise - 90) return 5; const after = m >= sm.set ? m - sm.set : m + 1440 - sm.set; return after < 60 ? 1 : after < 180 ? 2 : after < 360 ? 3 : 4; },
      season: (f, ms) => { const mo = new Date(ms).getUTCMonth(); return mo === 11 || mo <= 1 ? 0 : mo <= 4 ? 1 : mo <= 7 ? 2 : 3; },
      sstb: f => f.sst == null ? null : f.sst < 16 ? 0 : f.sst < 19 ? 1 : f.sst < 22 ? 2 : f.sst < 25 ? 3 : 4,
      wv48: f => f.wv48 == null ? null : f.wv48 < 0.5 ? 0 : f.wv48 < 1.2 ? 1 : 2,
      // 1.14.29: χλωροφύλλη (mg/m³): πολύ καθαρό νερό … θολό/πλούσιο
      thc: f => f.thd == null ? null : f.thd === 0 ? 0 : f.thd < 20 ? 1 : f.thd < 50 ? 2 : 3,
      chl: f => f.chl == null ? null : f.chl < 0.04 ? 0 : f.chl < 0.07 ? 1 : f.chl < 0.12 ? 2 : 3,
    };
    const NB = { sun: 6, moon: 8, sol: 3, pt: 3, pl: 4, wind: 4, wave: 4, tide: 3, cloud: 3, rain: 2, cur: 3, sstd: 3, wv48: 3, dark: 4, aft: 6, season: 4, sstb: 5, chl: 4, thc: 4 };
    const DAYLEVEL = new Set(['season', 'sstb', 'chl', 'thc']);   // ίδιο όλη τη μέρα: μόνο από τις εξόδους, όχι σύγκριση ίδιας μέρας
    const bins = (f, ms, la, lo) => { const o = {}; for (const k of Object.keys(FX)) { const b = FX[k](f || {}, ms, la, lo); if (b != null) o[k] = b; } return o; };
    const depB = v => v == null ? null : v < 10 ? '0–10 m' : v < 30 ? '10–30 m' : v < 60 ? '30–60 m' : v < 100 ? '60–100 m' : '100+ m';
    const arr = n => Array(n).fill(0);
    // ένα «σύνολο» ψαριών (όλοι / είδος / περιοχή / ένας χρήστης) → data
    const analyse = (catches, trips, minCase, excl) => { const EX = new Set(excl || []);
      const c = {}, ctl = {}, fish = {}, eff = {}, worked = {};
      for (const k of Object.keys(NB)) { c[k] = arr(NB[k]); ctl[k] = arr(NB[k]); fish[k] = arr(NB[k]); eff[k] = arr(NB[k]); }
      const tripsBy = {}; for (const t of trips) (tripsBy[t.user_id] = tripsBy[t.user_id] || []).push(t);
      for (const t of trips) for (const f of t.cond.e) { const bb = bins(f, f.t, t.lat, t.lon); for (const k in bb) eff[k][bb[k]] += 1; }
      let n = 0; const users = new Set();
      // 1.14.25: κάθε τσίμπημα μετράει ως «γεγονός»: 30 γόπες μαζί ≈ 6, όχι 30 (1 + log2 του πλήθους)
      const ev = r => 1 + Math.log2(Math.max(1, Math.min(64, r.cnt || 1)));
      // δίκαιο βάρος: με ≥ 3 ψαράδες κανείς δεν ξεπερνά το 25% του συνόλου
      const uT = {}; let tot = 0; for (const r of catches) { const v = ev(r); uT[r.user_id] = (uT[r.user_id] || 0) + v; tot += v; }
      const nu = Object.keys(uT).length, uf = {}; for (const u in uT) uf[u] = nu >= 3 ? Math.min(1, 0.25 * tot / uT[u]) : 1;
      for (const r of catches) {
        const w = ev(r) * uf[r.user_id], e = r.cond && r.cond.e && !Array.isArray(r.cond.e) ? r.cond.e : null, bb = bins(e, +r.ms, r.lat, r.lon);
        n += Math.max(1, Math.min(999, r.cnt || 1)); users.add(r.user_id);
        const inTrip = (tripsBy[r.user_id] || []).some(t => +r.ms >= +t.ms - 15 * 60000 && +r.ms <= +t.ms2 + 15 * 60000);
        for (const f in bb) { c[f][bb[f]] += w; if (inTrip) fish[f][bb[f]] += w;
          const wk = (worked[f + ':' + bb[f]] = worked[f + ':' + bb[f]] || { tech: {}, bait: {}, dep: {}, lure: {} });
          const lc = r.cond && r.cond.lc, lw = r.cond && r.cond.lw; if (lc || lw) { const lk = [lc, lw != null ? lw : ''].filter(x => x !== '' && x != null).join(' '); wk.lure[lk] = (wk.lure[lk] || 0) + w; }
          if (r.tech) wk.tech[r.tech] = (wk.tech[r.tech] || 0) + w; const bt = r.cond && r.cond.bait; if (bt) wk.bait[bt] = (wk.bait[bt] || 0) + w; const db = depB(r.cond && r.cond.depth); if (db) wk.dep[db] = (wk.dep[db] || 0) + w; }
        // σύγκριση ίδιας μέρας: οι ώρες φωτός εκείνης της μέρας, με βάρος ώστε κάθε ψάρι να μετράει όσο ένα
        const dd = (r.cond && Array.isArray(r.cond.d)) ? r.cond.d : [];
        if (dd.length >= 3) { const cb = {}; for (const f of dd) { const b2 = bins(f, f.t, r.lat, r.lon); for (const k in b2) if (k !== 'moon') (cb[k] = cb[k] || arr(NB[k]))[b2[k]] += 1; }
          for (const k in cb) { const s = cb[k].reduce((a, b) => a + b, 0); if (s) cb[k].forEach((v, i) => { ctl[k][i] += w * v / s; }); } }
      }
      { const W = Object.keys(uT).reduce((a, u) => a + uT[u] * uf[u], 0); ctl.moon = arr(8).map(() => W / 8); }   // η σελήνη: κάθε φάση διαρκεί περίπου το ίδιο
      const data = { v: 3, f: {}, ins: [] }, cand = {};
      for (const f of Object.keys(NB)) { if (EX.has(f)) continue;
        const C = c[f].reduce((a, b) => a + b, 0), CT = ctl[f].reduce((a, b) => a + b, 0), E = eff[f].reduce((a, b) => a + b, 0), FS = fish[f].reduce((a, b) => a + b, 0), base = E > 0 ? FS / E : 0;
        const cc = !DAYLEVEL.has(f) && CT >= 5 ? c[f].map((v, i) => { const sh = ctl[f][i] / CT; return sh >= 0.03 && C ? Math.round((v / C) / sh * 100) / 100 : null; }) : null;
        const r = E >= 10 && FS >= 3 ? eff[f].map((e, i) => e >= 4 ? Math.round(fish[f][i] / e * 100) / 100 : null) : null;
        if (!C && !E) continue;
        data.f[f] = { c: c[f], e: eff[f].map(x => Math.round(x)), r, cc };
        // συνδυασμένο «πόσο πιο συχνά» ανά κουτάκι (για τον δανεισμό είδος ← ομάδα)
        data.f[f].l = c[f].map((v, i) => { const a = cc && cc[i] != null ? cc[i] : null, b = r && base > 0 && r[i] != null && eff[f][i] >= 4 ? r[i] / base : null; return a != null && b != null ? Math.sqrt(Math.max(0.01, a) * Math.max(0.01, b)) : a != null ? a : b; });
        if (cc) cc.forEach((l, i) => { if (l != null && c[f][i] >= minCase && (l >= 1.3 || l <= 0.7)) cand[f + ':' + i] = { f, b: i, lift: l, n: c[f][i], src: 'cc' }; });
        if (r && FS >= 5 && base > 0) eff[f].forEach((e, i) => { if (e >= 8 && fish[f] && fish[f][i] >= 5) { const l = fish[f][i] / e / base; if (l >= 1.25 || l <= 0.75) { const k = f + ':' + i, o = cand[k];
          if (o && (o.lift >= 1) === (l >= 1)) { o.lift = Math.sqrt(o.lift * l); o.src = 'both'; o.h = Math.round(e); } else if (!o) cand[k] = { f, b: i, lift: l, n: fish[f][i], h: Math.round(e), src: 'trip' }; } } });
      }
      const top = o => Object.entries(o).filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
      data.wk = worked;
      data.ins = Object.values(cand).map(x => { x.lift = Math.round(x.lift * 100) / 100; if (x.lift > 1) { const wk = worked[x.f + ':' + x.b]; if (wk) { const w2 = { tech: top(wk.tech), bait: top(wk.bait), dep: top(wk.dep), lure: top(wk.lure) }; if (w2.tech.length || w2.bait.length || w2.dep.length || w2.lure.length) x.w = w2; } } return x; })
        .sort((a, b) => (b.src === 'both') - (a.src === 'both') || Math.abs(Math.log(b.lift)) - Math.abs(Math.log(a.lift))).slice(0, 6);
      data.hrs = Math.round(eff.sun.reduce((a, b) => a + b, 0));
      data.sun = c.sun; data.moon = c.moon; data.pt = c.pt; data.wind = c.wind;   // συμβατότητα με την 1.14.21
      return { n, users: users.size, data };
    };
    // 1.14.26: «δανεισμός» είδος ← ομάδα: με λίγα στοιχεία το είδος παίρνει τα ευρήματα της ομάδας του· όσο μαζεύονται, μετράει το ίδιο (K = 30 τσιμπήματα)
    const blend = (A, P, minCase) => { const K = 30, d = A.data, pd = P && P.data; if (!pd || !pd.f) { delete d.wk; return A; } const cand = [], top = o => Object.entries(o || {}).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
      for (const f of Object.keys(NB)) { const a = d.f[f], p = pd.f[f]; if (!a && !p) continue; const nb = NB[f];
        for (let i = 0; i < nb; i++) { const ns = a ? a.c[i] || 0 : 0, ls = a && a.l ? a.l[i] : null, lp = p && p.l ? p.l[i] : null; if (ls == null && lp == null) continue;
          const lg = ((ls != null ? ns * Math.log(Math.max(0.05, ls)) : 0) + (lp != null ? K * Math.log(Math.max(0.05, lp)) : 0)) / ((ls != null ? ns : 0) + (lp != null ? K : 0)), l = Math.exp(lg);
          if ((l >= 1.3 || l <= 0.7) && (ns >= minCase || (lp != null && p.c[i] >= 8))) { const x = { f, b: i, lift: Math.round(l * 100) / 100, n: Math.round(ns), src: ns >= 15 && ls != null && (ls >= 1) === (l >= 1) ? 'both' : 'blend' };
            if (l > 1) { const wk = d.wk && d.wk[f + ':' + i]; if (wk) { const w2 = { tech: top(wk.tech), bait: top(wk.bait), dep: top(wk.dep), lure: top(wk.lure) }; if (w2.tech.length || w2.bait.length || w2.dep.length || w2.lure.length) x.w = w2; } } cand.push(x); } } }
      d.ins = cand.sort((a, b) => b.n - a.n || Math.abs(Math.log(b.lift)) - Math.abs(Math.log(a.lift))).slice(0, 6); d.blend = true; delete d.wk; return A; };
    // 1.14.25: έλεγχος ότι η μάθηση βοηθάει. Οι έξοδοι χωρίζονται σε 4 ομάδες ανά μέρα· για κάθε ομάδα τα ευρήματα βγαίνουν ΧΩΡΙΣ αυτήν
    // και ελέγχεται αν ο δείκτης με τη διόρθωση ξεχωρίζει καλύτερα τις εξόδους με ψάρια (ψάρια ανά ώρα) από τον απλό δείκτη (AUC).
    // Αν δεν βοηθά, η διόρθωση απενεργοποιείται (learnOff). Χρειάζονται ≥ 8 έξοδοι με διαφορετικό αποτέλεσμα.
    // 1.14.87 (P1.3a): το f.rain των καταγεγραμμένων ωρών είναι βροχή σε mm/ώρα. Περνά ΜΟΝΟ ως mm (το θέλει η μάθηση, κλάση «βροχή ≥ 0,2 mm»)·
    // ΔΕΝ περνά πια και στο πεδίο rain, που για τον βαθμό σημαίνει πιθανότητα βροχής σε % (όρος −2 από 70% και πάνω). Πιθανότητα εκ των υστέρων δεν υπάρχει.
    const fcHour = (f, la, lo, prof) => { const tz = tzOf(lo), hr = Math.floor(((f.t + tz * 60000) % DAY) / HR);
      return { hr, chl: f.chl, thd: f.thd, wind: f.wind, gust: f.gust, wave: f.wave, pres: f.press, mm: f.rain, clp: f.cloud, mal: PF.moonAlt(f.t, +la, +lo), temp: f.temp, sst: f.sst, prof: prof || 'boat', t: new Date(f.t + tz * 60000).toISOString().slice(0, 16),
        ptrend: f.pt == null ? 'stable' : f.pt <= -3 ? 'fast' : f.pt <= -1 ? 'slow' : f.pt >= 1 ? 'rise' : 'stable',
        tide: f.tide == null ? null : f.tide > 0.01 ? 'up' : f.tide < -0.01 ? 'down' : 'slack', cloud: f.cloud == null ? 'part' : f.cloud < 20 ? 'clear' : f.cloud < 70 ? 'part' : 'over' }; };
    // 1.14.28: ο δείκτης «ξαναζυγίζεται» από τα στοιχεία (Poisson με ridge): κάθε ώρα εξόδου → πόσα τσιμπήματα είχε, ανά συνθήκη.
    // Ενεργοποιείται μόνο με ≥ 200 εξόδους ΚΑΙ αν στον έλεγχο (4 ομάδες ανά μέρα) ξεχωρίζει καλύτερα τις καλές εξόδους από τον σημερινό δείκτη.
    const FIT_MIN = 200;
    const fitPoisson = (catches, trips, ex) => {
      const EXs = new Set(ex || []), feats = Object.keys(NB).filter(k => !EXs.has(k)), idx = {}; let D = 0; for (const k of feats) { idx[k] = D; D += NB[k]; }
      const byU = {}; for (const r of catches) (byU[r.user_id] = byU[r.user_id] || []).push(r);
      const X = [], Y = []; for (const t of trips) for (const f of t.cond.e) { const bb = bins(f, f.t, t.lat, t.lon), row = []; for (const k in bb) if (idx[k] != null) row.push(idx[k] + bb[k]);
        const y = (byU[t.user_id] || []).filter(r => +r.ms >= f.t - HR / 2 && +r.ms < f.t + HR / 2).reduce((a, r) => a + 1 + Math.log2(Math.max(1, Math.min(64, r.cnt || 1))), 0); X.push(row); Y.push(y); }
      if (X.length < 50) return null; const N = X.length, w = new Float64Array(D), cnt = new Float64Array(D); let b0 = Math.log(Math.max(0.01, Y.reduce((a, b) => a + b, 0) / N)); for (const row of X) for (const j of row) cnt[j]++;
      const alpha = 2; for (let it = 0; it < 400; it++) { const g = new Float64Array(D); let gb = 0; for (let i = 0; i < N; i++) { let z = b0; for (const j of X[i]) z += w[j]; const lam = Math.exp(Math.min(5, z)), e = lam - Y[i]; gb += e; for (const j of X[i]) g[j] += e; }
        b0 -= 0.5 * gb / N; for (let j = 0; j < D; j++) w[j] -= 0.5 * (g[j] + alpha * w[j]) / Math.max(1, cnt[j] + alpha); }
      const ins = []; for (const k of feats) for (let b = 0; b < NB[k]; b++) { const j = idx[k] + b, l = Math.exp(w[j]); if (cnt[j] >= 20 && (l >= 1.3 || l <= 0.77)) ins.push({ f: k, b, lift: Math.round(l * 100) / 100, n: Math.round(cnt[j]), src: 'fit' }); }
      return { ins: ins.sort((a, c) => Math.abs(Math.log(c.lift)) - Math.abs(Math.log(a.lift))).slice(0, 8), score: (f, t) => { const bb = bins(f, f.t, t.lat, t.lon); let z = b0; for (const k in bb) if (idx[k] != null) z += w[idx[k] + bb[k]]; return z; } };
    };
    // 1.14.29: «Πόσο έπεσε μέσα»: κάθε έξοδος με τον βαθμό τσιμπήματος που θα έδινε ο δείκτης στις ώρες της (με τον καιρό που έγινε) → ψάρια ανά ώρα ανά ζώνη βαθμού
    const ACC_B = [50, 60, 70];
    // 1.14.86 (P1.2): ΕΓΚΥΡΗ ΕΞΟΔΟΣ για τον έλεγχο του βαθμού. Ο κανόνας είναι ένας, στο score-core.js (AlkyonScore.session), ίδιος με την εφαρμογή:
    // μετράνε οι έξοδοι που υπάρχουν ανεξάρτητα από το αν πιάστηκαν ψάρια (ζωντανή καταγραφή, «Ψάρεψα, τίποτα», με το χέρι), 20′ έως 16 ώρες, με θέση.
    // Μένουν έξω οι «έξοδοι από τα ψάρια της ημέρας» (έχουν πάντα ψάρια) και οι άκυρες. Η μάθηση (analyse) ΔΕΝ αλλάζει: χρησιμοποιεί όλες τις εξόδους όπως πριν.
    const sesOf = t => { try { return PF.session ? PF.session(t) : { kind: 'live', valid: true }; } catch (e) { return { kind: 'live', valid: true }; } };
    const evalOK = t => sesOf(t).valid;
    const sesCount = trips => { const o = {}; for (const t of trips) { const k = sesOf(t).kind; o[k] = (o[k] || 0) + 1; } return o; };
    const accOf = (catches, trips, g) => {
      const T = trips.filter(t => t.ms2 > t.ms && t.cond && Array.isArray(t.cond.e) && t.cond.e.length && evalOK(t)); if (T.length < 5) return null;
      const prof = g === 'spear' ? 'spear' : g === 'lake' ? 'lake' : 'boat', n = [0, 0, 0, 0], hr = [0, 0, 0, 0], fi = [0, 0, 0, 0], hit = [0, 0, 0, 0];
      for (const t of T) { const { sm } = sunOf(t.ms, t.lat, t.lon); let s = 0, k = 0; for (const f of t.cond.e) { const w = fcHour(f, t.lat, t.lon, prof); s += PF.hourScore(sm, w.hr, Object.assign({}, w, { bite: true })); k++; } if (!k) continue;
        const sc = s / k, b = sc < ACC_B[0] ? 0 : sc < ACC_B[1] ? 1 : sc < ACC_B[2] ? 2 : 3, fishN = catches.filter(r => r.user_id === t.user_id && +r.ms >= +t.ms - 15 * 60000 && +r.ms <= +t.ms2 + 15 * 60000).reduce((a, r) => a + Math.max(1, Math.min(64, r.cnt || 1)), 0);
        n[b]++; hr[b] += (t.ms2 - t.ms) / HR; fi[b] += fishN; if (fishN > 0 || t.cond.rt === 2) hit[b]++; }
      return { b: ACC_B, n, r: hr.map((h, i) => h >= 1 ? Math.round(fi[i] / h * 100) / 100 : null), hit: n.map((x, i) => x ? Math.round(hit[i] / x * 100) : null), trips: n.reduce((a, b) => a + b, 0) };
    };
    // vo = true: δοκιμάζεται ΜΟΝΟ στις έγκυρες εξόδους (TV)· τα ευρήματα κάθε ομάδας βγαίνουν όπως πάντα από όλες τις υπόλοιπες (T).
    // vo = false: ο έλεγχος όπως ήταν έως την 1.14.85 (από αυτόν εξαρτάται ακόμα το αν η μάθηση είναι ενεργή, ώστε να μην αλλάξει κανένας βαθμός).
    const backtest = (catches, trips, ex, g, vo) => {
      const T = trips.filter(t => t.ms2 > t.ms), TV = vo ? T.filter(evalOK) : T; if (TV.length < 8) return null;
      const fold = d => { let x = 0; for (const ch of String(d)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x % 4; };
      const prof = g === 'spear' ? 'spear' : g === 'lake' ? 'lake' : 'boat';
      const res = [];
      for (let k = 0; k < 4; k++) {
        const test = TV.filter(t => fold(t.day) === k); if (!test.length) continue;
        const L = analyse(catches.filter(r => fold(r.day) !== k), T.filter(t => fold(t.day) !== k), 8, ex).data;
        for (const t of test) { const fishN = catches.filter(r => r.user_id === t.user_id && +r.ms >= +t.ms - 15 * 60000 && +r.ms <= +t.ms2 + 15 * 60000).reduce((a, r) => a + Math.max(1, r.cnt || 1), 0);
          let sb0 = 0, sb1 = 0, nh = 0; const { sm } = sunOf(t.ms, t.lat, t.lon);
          for (const f of t.cond.e) { const w = fcHour(f, t.lat, t.lon, prof), b0 = PF.hourScore(sm, w.hr, Object.assign({}, w, { bite: true }));
            const h1 = PF.learnAdj({ ins: L.ins || [] }, sm, Object.assign({}, w, { score: b0, bite: b0 })); sb0 += b0; sb1 += h1.bite; nh++; }
          if (nh) res.push({ y: fishN / Math.max(1, (t.ms2 - t.ms) / HR), rt: t.cond && t.cond.rt, b0: sb0 / nh, b1: sb1 / nh }); }
      }
      // 1.14.28: «Πώς ήταν το ψάρεμα;»: έξοδος χωρίς καταγεγραμμένα ψάρια αλλά «Καλό» (π.χ. δίχτυ) μετράει σαν τυπική έξοδος με ψάρια, «Μέτριο» λιγότερο
      { const pos = res.filter(x => x.y > 0).map(x => x.y).sort((a, b) => a - b), med = pos.length ? pos[Math.floor(pos.length / 2)] : 0.5; for (const x of res) if (!(x.y > 0) && (x.rt === 2 || x.rt === 1)) x.y = x.rt === 2 ? med : med / 3; }
      const auc = key => { let s2 = 0, p = 0; for (let i = 0; i < res.length; i++) for (let j = 0; j < res.length; j++) { if (res[i].y <= res[j].y) continue; p++; s2 += res[i][key] > res[j][key] ? 1 : res[i][key] === res[j][key] ? 0.5 : 0; } return p ? { a: Math.round(s2 / p * 100) / 100, p } : null; };
      const A = auc('b0'), B2 = auc('b1'); if (!A || A.p < 10) return null;
      const out = { n: res.length, base: A.a, adj: B2.a, on: B2.a >= A.a - 0.01 };
      if (T.length >= FIT_MIN) {
        // βαθμός κάθε εξόδου από το μοντέλο που μάθαμε χωρίς αυτήν
        const resF = []; for (let k = 0; k < 4; k++) { const test = TV.filter(t => fold(t.day) === k); if (!test.length) continue; const F = fitPoisson(catches.filter(r => fold(r.day) !== k), T.filter(t => fold(t.day) !== k), ex); if (!F) continue;
          for (const t of test) { const fishN = catches.filter(r => r.user_id === t.user_id && +r.ms >= +t.ms - 15 * 60000 && +r.ms <= +t.ms2 + 15 * 60000).reduce((a, r) => a + Math.max(1, r.cnt || 1), 0); let z = 0, nh = 0; for (const f of t.cond.e) { z += F.score(f, t); nh++; } if (nh) resF.push({ y: fishN / Math.max(1, (t.ms2 - t.ms) / HR), b2: z / nh }); } }
        let s2 = 0, p = 0; for (let i = 0; i < resF.length; i++) for (let j = 0; j < resF.length; j++) { if (resF[i].y <= resF[j].y) continue; p++; s2 += resF[i].b2 > resF[j].b2 ? 1 : resF[i].b2 === resF[j].b2 ? 0.5 : 0; }
        if (p) { out.fit = Math.round(s2 / p * 100) / 100; out.fitOn = out.fit >= Math.max(out.base, out.adj) + 0.02; } }
      return out;
    };
    try {
      const cyH = +new Date().toLocaleString('en-GB', { timeZone: 'Asia/Nicosia', hour: '2-digit', hour12: false }).slice(0, 2);
      const cur = ((await sb('bite_stats?key=eq.all&select=updated_at')) || [])[0];
      if (cyH >= 3 && (!cur || Date.now() - Date.parse(cur.updated_at) > 20 * HR)) {
        const rows = [];
        for (let off = 0; off < 50000; off += 1000) { const a = (await sb(`catch_obs?select=user_id,kind,sp,day,ms,ms2,lat,lon,cnt,tech,prof,cond&order=id.asc&limit=1000&offset=${off}`)) || []; rows.push(...a); if (a.length < 1000) break; }
        // 1.14.24: χωριστά ανά είδος ψαρέματος: θάλασσα με καλάμι (σκάφος/ακτή), ψαροντούφεκο, λίμνη/φράγμα
        // 1.14.26: κεφαλόποδα (καλαμάρι, θράψαλο, σουπιά, σουπιοκαλάμαρο, χταπόδι…) χωριστή ομάδα· έξοδοι με στόχο κεφαλόποδο το ίδιο
        const CEPH = new Set(['loligo vulgaris', 'loligo forbesii', 'alloteuthis media', 'alloteuthis subulata', 'todarodes sagittatus', 'illex coindetii', 'ommastrephes bartramii', 'sepia officinalis', 'sepia elegans', 'sepia orbignyana', 'sepioteuthis lessoniana', 'octopus vulgaris', 'eledone cirrhosa', 'eledone moschata']);
        const grpOf = r => (r.sp && CEPH.has(r.sp)) ? 'ceph' : r.prof === 'spear' ? 'spear' : r.prof === 'lake' ? 'lake' : 'sea';
        const EXG = { sea: [], spear: [], ceph: [], lake: ['wave', 'tide', 'cur', 'sstd', 'wv48', 'chl', 'thc'] };
        // 1.14.25: μικρά ψάρια που πιάνονται κοπαδιαστά (γόπα, μαρίδα, σαρδέλα, γαύρος, σαυρίδι, κολιός…) ή < 20 cm: χωριστά από τα μεγάλα
        const SMALL = new Set(['boops boops', 'spicara smaris', 'spicara maena', 'spicara flexuosa', 'sardina pilchardus', 'sardinella aurita', 'engraulis encrasicolus', 'trachurus trachurus', 'trachurus mediterraneus', 'trachurus picturatus', 'scomber colias', 'scomber japonicus', 'scomber scombrus', 'atherina hepsetus', 'atherina boyeri', 'diplodus annularis', 'chromis chromis', 'coris julis', 'thalassoma pavo', 'serranus scriba', 'serranus cabrilla', 'serranus hepatus', 'pagellus acarne', 'oblada melanura', 'sarpa salpa', 'mullus barbatus', 'mullus surmuletus', 'gobius niger', 'symphodus tinca']);
        const isSmall = r => (r.sp && SMALL.has(r.sp)) || (r.cond && typeof r.cond.len === 'number' && r.cond.len > 0 && r.cond.len < 20);
        // 1.14.30: έλεγχος ποιότητας: εκτός από μελλοντικές ώρες/αδύνατες θέσεις, διπλές καταγραφές (ίδιος, ίδιο είδος, ±2′), > 60 εγγραφές ψαριού τη μέρα από έναν, έξοδοι < 10′ ή > 24 ώρες
        const QC = { fut: 0, pos: 0, dup: 0, flood: 0, trip: 0, cnt: 0 }, seenQ = new Map(), perDay = {};
        const okRow = r => { if (r.ms != null && +r.ms > Date.now() + HR) { QC.fut++; return false; } if (r.lat != null && (Math.abs(+r.lat) > 90 || Math.abs(+r.lon) > 180 || (+r.lat === 0 && +r.lon === 0))) { QC.pos++; return false; }
          if (r.kind === 'trip') { if (r.ms2 != null && r.ms != null && (+r.ms2 - +r.ms < 10 * 60000 || +r.ms2 - +r.ms > 24 * HR)) { QC.trip++; return false; } return true; }
          if (r.kind !== 'catch') return true; if ((r.cnt || 1) > 200) { r.cnt = 200; QC.cnt++; }
          const pd = r.user_id + '|' + r.day; perDay[pd] = (perDay[pd] || 0) + 1; if (perDay[pd] > 60) { QC.flood++; return false; }
          const k = r.user_id + '|' + (r.sp || '') + '|' + (r.cnt || 1), prev = seenQ.get(k); if (prev && prev.some(t => Math.abs(t - +r.ms) < 120000)) { QC.dup++; return false; } (prev || seenQ.set(k, []).get(k)).push(+r.ms); return true; };
        rows.sort((a, b) => (+a.ms || 0) - (+b.ms || 0)); const rowsQ = rows.filter(okRow);
        if (Object.values(QC).some(x => x)) log('bite stats: qc ' + JSON.stringify(QC));
        const catchesAll = rowsQ.filter(r => r.kind === 'catch' && r.ms != null && r.lat != null);
        const tripsAll = rowsQ.filter(r => r.kind === 'trip' && r.cond && Array.isArray(r.cond.e) && r.cond.e.length);
        /* 21/11/2026 (gear-findings): ψάρια από ΠΑΘΗΤΙΚΑ εργαλεία (δίχτυ, παραγάδι, ζεμπίλι/παγίδα) ΔΕΝ μπαίνουν στα «πότε τσιμπάνε».
           Η ώρα τους είναι η ώρα ανάσυρσης, όχι η ώρα που πιάστηκαν (στις 21/11 τα 5 από τα 8 ήταν την αυγή, όπου κάθεται το κορυφαίο εύρημα «αυγή ×2,72»).
           Η εφαρμογή γράφει την τεχνική από τον Εξοπλισμό (gear-view.js, TYPES: el/en). Μένουν στο «Τι πιάνεται τώρα» (είδη ανά περιοχή), στο «Τι δούλεψε»
           ανά περιοχή και στον μετρητή ετοιμότητας, όπως πριν. Ο βαθμός δεν αλλάζει (η μάθηση είναι κλειδωμένη). */
        const PASSIVE = new Set(['δίχτυ', 'παραγάδι', 'ζεμπίλι / παγίδα', 'κλουβί', 'net', 'longline', 'trap / pot', 'trap', 'pot']);
        const passive = r => !!r.tech && PASSIVE.has(String(r.tech).trim().toLowerCase());
        const catchesBite = catchesAll.filter(r => !passive(r)), tripsBite = tripsAll.filter(t => !passive(t));
        stats.bgear = catchesAll.length - catchesBite.length;
        // 1.14.87 (P1.3a): μετρητής ετοιμότητας (μόνο πληροφορία): έγκυρες έξοδοι όλων των ειδών ψαρέματος, πόσοι χρήστες, πόσες είχαν ψάρια, σε σχέση με τα όρια του score-config (evalGate)
        let READY = null; try { if (PF.readiness) { const VS = tripsAll.filter(evalOK); READY = PF.readiness({ trips: VS.length, users: new Set(VS.map(t => t.user_id)).size,
          pos: VS.filter(t => catchesAll.some(r => r.user_id === t.user_id && +r.ms >= +t.ms - 15 * 60000 && +r.ms <= +t.ms2 + 15 * 60000)).length }); } } catch (e) { }
        const cell = r => (Math.floor(+r.lat / 2) * 2) + '_' + (Math.floor(+r.lon / 2) * 2);
        const now = new Date().toISOString(), out = [];
        // 1.14.29: ημερολόγιο εποχής: τσιμπήματα ανά μήνα (βάρος 1+log2 πλήθους, ώρα Κύπρου ≈ UTC μήνας)
        const monOf = cs => { const m = new Array(12).fill(0); for (const r of cs) { const mo = new Date(+r.ms).getUTCMonth(); m[mo] += 1 + Math.log2(Math.max(1, Math.min(64, r.cnt || 1))); } return m.map(v => Math.round(v * 10) / 10); };
        const prune = async (table, col, keep) => { if (rows.length < 20 || !keep.length) return 0; const K = new Set(keep);
          const have = (((await sb(`${table}?select=${col}`)) || []).map(x => x[col])), gone = have.filter(k => !K.has(k));
          if (!gone.length) return 0; if (gone.length > Math.floor(have.length / 2)) { log(`bite stats: ${table} prune skipped ${gone.length}/${have.length}`); return -gone.length; }
          for (let i = 0; i < gone.length; i += 50) await sb(`${table}?${col}=in.(${encodeURIComponent(gone.slice(i, i + 50).map(k => '"' + String(k).replace(/["\\]/g, m => '\\' + m) + '"').join(','))})`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
          return gone.length; };
        const put = (k, a, g) => { a.data.grp = g; out.push({ key: k, n: a.n, users: a.users, data: a.data, updated_at: now }); };
        for (const g of ['sea', 'spear', 'lake', 'ceph']) {
          const catches = catchesBite.filter(r => grpOf(r) === g), trips = tripsBite.filter(t => grpOf(t) === g), ex = EXG[g];
          if (g !== 'sea' && !catches.length) continue;
          const pre = g === 'sea' ? '' : 'g:' + g + '|';   // θάλασσα: 'all', 'sp:…', 'r:…' (όπως πριν) · αλλιώς 'g:spear', 'g:spear|sp:…'
          const A0 = analyse(catches, trips, 8, ex); const A0wk = A0.data.wk; delete A0.data.wk; try { const bt = backtest(catches, trips, ex, g); A0.data.trips = trips.length; A0.data.ses = sesCount(trips); try { const bv = backtest(catches, trips, ex, g, true); if (bv) A0.data.btv = { n: bv.n, base: bv.base, adj: bv.adj }; } catch (e) { } A0.data.fitMin = FIT_MIN; A0.data.acc = accOf(catches, trips, g); if (g === 'sea') A0.data.qc = QC; if (bt) { A0.data.bt = bt; if (bt.fitOn) { const F = fitPoisson(catches, trips, ex); if (F && F.ins.length) { A0.data.ins = F.ins; A0.data.fitted = true; } } else if (!bt.on) A0.data.learnOff = true; } } catch (e) { log('bite stats: backtest ' + e.message); }
          /* 1.14.94: Η ΜΑΘΗΣΗ ΕΙΝΑΙ ΚΛΕΙΔΩΜΕΝΗ. Τα ευρήματα συνεχίζουν να υπολογίζονται και να φαίνονται ως πληροφορία, αλλά ΔΕΝ διορθώνουν τον βαθμό (learnOff σε όλα τα κλειδιά),
             ό,τι κι αν δείξει ο νυχτερινός έλεγχος (bt.on). Γιατί: με λίγες εξόδους ο έλεγχος άνοιγε και έκλεινε τη μάθηση από μέρα σε μέρα για διαφορά μίας μονάδας
             (19/11: 46% έναντι 50% → κλειστή· 20/11: 53% έναντι 52% → ανοιχτή), άρα ο ίδιος καιρός έπαιρνε άλλο βαθμό. Ανοίγει μόνο με ρητή απόφαση (αλλαγή εδώ και deploy),
             όταν καλυφθούν οι πύλες του evalGate και η αξιολόγηση δείξει όφελος. Το learnOpen υπάρχει μόνο για τα tests του παλιού κανόνα· η παραγωγή δεν το περνά. */
          if (!learnOpen) { A0.data.learnOff = true; A0.data.learnLock = true; }
          A0.data.gearOut = catchesAll.filter(r => grpOf(r) === g && passive(r)).length;   // 21/11/2026: πόσα ψάρια παθητικών εργαλείων έμειναν έξω
          A0.data.mon = monOf(catches); if (g === 'sea' && READY) A0.data.ready = READY; put(g === 'sea' ? 'all' : 'g:' + g, A0, g);
          /* 1.14.90: ο διακόπτης της μάθησης ισχύει για ΟΛΑ τα στατιστικά της ομάδας. Πριν έκλεινε μόνο στο γενικό («all» / «g:…»)· τα στατιστικά ανά περιοχή, είδος και μέγεθος
             δεν είχαν διακόπτη, οπότε η εφαρμογή συνέχιζε να διορθώνει τον βαθμό (έως ±15%) όποτε διάλεγε αυτά, και δύο κινητά στο ίδιο σημείο έδειχναν άλλο βαθμό. */
          const OFF = !!A0.data.learnOff, putG = (k, a) => { if (OFF) a.data.learnOff = true; put(k, a, g); };
          if (g !== 'ceph') for (const [sz, cs] of [['big', catches.filter(r => !isSmall(r))], ['small', catches.filter(isSmall)]]) if (cs.length >= 10 && cs.length < catches.length) { const a = analyse(cs, trips, 6, ex); a.data.size = sz; delete a.data.wk; putG(pre + sz, a); }
          const bySp = {}; for (const r of catches) if (r.sp) (bySp[r.sp] = bySp[r.sp] || []).push(r);
          for (const [sp, cs] of Object.entries(bySp)) { if (cs.length < 5) continue; const tg = trips.filter(t => t.sp === sp || (Array.isArray(t.cond.tg) && t.cond.tg.includes(sp))) /* 1.14.78: όλοι οι στόχοι της εξόδου */, hrs = tg.reduce((a, t) => a + t.cond.e.length, 0);
            const a = blend(analyse(cs, hrs >= 10 ? tg : trips, 5, ex), A0, 5); a.data.tgt = hrs >= 10; a.data.mon = monOf(cs); putG(pre + 'sp:' + sp, a); }
          const byR = {}; for (const r of catches) (byR[cell(r)] = byR[cell(r)] || []).push(r);
          if (Object.keys(byR).length > 1) for (const [rc, cs] of Object.entries(byR)) { if (cs.length < 30) continue; putG(pre + 'r:' + rc, blend(analyse(cs, trips.filter(t => cell(t) === rc), 8, ex), A0, 8)); }
        }
        // 1.14.28: «Τι πιάνεται τώρα»: ανά κελί 1°, τσιμπήματα της τελευταίας εβδομάδας σε σχέση με τον μέσο όρο των 4 προηγούμενων· μόνο από ≥ 3 ψαράδες
        const trendNew = [];
        try {
          const todayD = isoD(Date.now()), dAgo = n => isoD(Date.now() - n * DAY), c1 = r => Math.floor(+r.lat) + '_' + Math.floor(+r.lon), TR = {};
          for (const r of catchesAll) { if (!r.day || r.day < dAgo(35)) continue; const k = c1(r) + '|' + (r.sp || (r.cond && r.cond.nm) || '?'), o = TR[k] = TR[k] || { cell: c1(r), sp: r.sp, nm: {}, g: grpOf(r), n7: 0, p: 0, u7: new Set(), u: new Set() };
            const v = 1 + Math.log2(Math.max(1, Math.min(64, r.cnt || 1))), nm = r.cond && r.cond.nm; if (nm) o.nm[nm] = (o.nm[nm] || 0) + 1; o.u.add(r.user_id); if (r.day >= dAgo(7)) { o.n7 += v; o.u7.add(r.user_id); } else o.p += v / 4; }
          // 1.14.29: «Τι δουλεύει τώρα»: τεχνική / δόλωμα / τεχνητό (χρώμα, γραμμάρια) των τελευταίων 7 ημερών ανά κελί· μόνο τιμές από ≥ 2 ψαράδες, σε κελί με ≥ 3
          const WK = {}; for (const r of catchesAll) { if (!r.day || r.day < dAgo(7)) continue; const o = WK[c1(r)] = WK[c1(r)] || { u: new Set(), tech: {}, bait: {}, lure: {} }; o.u.add(r.user_id);
            const add = (m, v) => { if (!v) return; v = String(v).trim(); if (!v) return; const x = m[v.toLowerCase()] = m[v.toLowerCase()] || { v, u: new Set(), n: 0 }; x.u.add(r.user_id); x.n += 1 + Math.log2(Math.max(1, Math.min(64, r.cnt || 1))); };
            add(o.tech, r.tech); add(o.bait, r.cond && r.cond.bait); const lc = r.cond && r.cond.lc, lw = r.cond && r.cond.lw; if (lc || lw != null) add(o.lure, [lc, lw != null ? lw + 'g' : ''].filter(Boolean).join(' ')); }
          const works = {}; for (const [cl, o] of Object.entries(WK)) { if (o.u.size < 3) continue; const top = m => Object.values(m).filter(x => x.u.size >= 2).sort((a, b) => b.n - a.n).slice(0, 3).map(x => ({ v: x.v, n: Math.round(x.n), u: x.u.size }));
            const w = { tech: top(o.tech), bait: top(o.bait), lure: top(o.lure), users: o.u.size }; if (w.tech.length || w.bait.length || w.lure.length) works[cl] = w; }
          const byCell = {};
          for (const o of Object.values(TR)) { if (o.u7.size < 3 || o.n7 < 5) continue; const ratio = (o.n7 + 1) / (o.p + 1), nm = Object.entries(o.nm).sort((a, b) => b[1] - a[1])[0];
            const it = { sp: o.sp, nm: nm ? nm[0] : o.sp, g: o.g, n7: Math.round(o.n7), prev: Math.round(o.p * 10) / 10, ratio: Math.round(ratio * 10) / 10, users: o.u7.size, up: ratio >= 2, fresh: o.p < 0.5 };
            (byCell[o.cell] = byCell[o.cell] || []).push(it); if (it.up) trendNew.push(Object.assign({ cell: o.cell }, it)); }
          for (const cl of Object.keys(works)) byCell[cl] = byCell[cl] || [];
          for (const [cl, items] of Object.entries(byCell)) out.push({ key: 'trend:' + cl, n: items.reduce((a, x) => a + x.n7, 0), users: Math.max(works[cl] ? works[cl].users : 0, ...items.map(x => x.users)), data: { items: items.sort((a, b) => b.n7 - a.n7).slice(0, 8), works: works[cl] || null, day: todayD }, updated_at: now });
        } catch (e) { log('bite stats: trend ' + e.message); }
        if (out.length) await sb('bite_stats?on_conflict=key', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(out) });
        /* 25/11/2026: σβήνονται τα κλειδιά που ΔΕΝ ξαναγράφτηκαν απόψε. Πριν έμεναν για πάντα με τα παλιά ευρήματα: π.χ. ο λούτσος μετά τη 21/11
           (έπεσε κάτω από 5 εγγραφές χωρίς τα δίχτυα) κρατούσε το «αυγή ×3,05» των ανασύρσεων. Ασφάλειες στο prune(): μόνο μετά από επιτυχή εγγραφή,
           μόνο με ≥ 20 παρατηρήσεις, και ποτέ πάνω από τα μισά κλειδιά σε ένα βράδυ (ένα άδειο ή μισό διάβασμα της βάσης δεν σβήνει τα ευρήματα). */
        stats.bgone = await prune('bite_stats', 'key', out.map(o => o.key));
        // προσωπικά (μόνο ο ίδιος τα διαβάζει): data = το είδος ψαρέματος που κάνει πιο συχνά, data.by = όλα όσα έχουν ≥ 10 ψάρια
        const byU = {}; for (const r of catchesBite) (byU[r.user_id] = byU[r.user_id] || []).push(r);
        const pers = [];
        for (const [u, cs0] of Object.entries(byU)) {
          const by = {}; let main = null, mainN = 0, tot = 0;
          for (const g of ['sea', 'spear', 'lake', 'ceph']) { const cs = cs0.filter(r => grpOf(r) === g), n = cs.reduce((a, r) => a + Math.max(1, Math.min(20, r.cnt || 1)), 0); tot += n; if (n < 10) continue;
            const a = analyse(cs, tripsBite.filter(t => t.user_id === u && grpOf(t) === g), 4, EXG[g]); const sp = {}; cs.forEach(r => { if (r.sp) sp[r.sp] = (sp[r.sp] || 0) + 1; });
            a.data.top = Object.entries(sp).sort((x, y) => y[1] - x[1]).slice(0, 3).map(x => x[0]); a.data.grp = g; try { a.data.acc = accOf(cs, tripsBite.filter(t => t.user_id === u && grpOf(t) === g), g); } catch (e) { } delete a.data.wk; by[g] = { n: a.n, data: a.data }; if (n > mainN) { mainN = n; main = g; } }
          if (!main) continue;
          const data = Object.assign({}, by[main].data, { by });
          // «Η παρέα μου»: εσύ + όσοι φίλοι μοιράζονται τα ψάρια τους μαζί σου (και συμμετέχουν)
          try { const fr = new Set(((await sb(`friends?viewer=eq.${encodeURIComponent(u)}&select=owner,share`)) || []).filter(x => x.share !== false).map(x => x.owner)); fr.delete(u);
            const crewC = catchesBite.filter(r => grpOf(r) === main && (r.user_id === u || fr.has(r.user_id))), cu = new Set(crewC.map(r => r.user_id));
            if (cu.size >= 2 && crewC.length >= 20) { const a = analyse(crewC, tripsBite.filter(t => grpOf(t) === main && (t.user_id === u || fr.has(t.user_id))), 5, EXG[main]); delete a.data.wk; data.crew = { n: a.n, users: cu.size, data: a.data }; } } catch (e) { }
          pers.push({ user_id: u, n: tot, data, updated_at: now }); }
        let persOk = !pers.length; if (pers.length) await sb('user_bite_stats?on_conflict=user_id', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(pers) }).then(() => { persOk = true; }).catch(e => log('bite stats: user ' + e.message));
        if (persOk) stats.bpgone = await prune('user_bite_stats', 'user_id', pers.map(p => p.user_id));   // 25/11/2026: προσωπικά ευρήματα χρηστών που δεν πληρούν πια τα όρια
        const rows_ = rows;
        stats.bstats = out.length; stats.bobs = rows_.length; stats.bpers = pers.length;
      }
    } catch (e) { log('bite stats: ' + e.message); }

    // (δ) 1.14.28: «Ανεβαίνουν/Εμφανίστηκαν … κοντά σου» (09:00–20:00 Κύπρου, μία φορά την εβδομάδα το πολύ)
        // ειδοποίηση «ανεβαίνουν…» σε όσους έχουν σημείο σε αυτό το κελί (μία φορά την εβδομάδα το πολύ)
    /* 1.14.118: η ζώνη ώρας κάθε χρήστη με push (μία ανάγνωση ανά κύκλο, μόνο όταν χρειαστεί) */
    let tzU = null; const tzUsers = async () => { if (tzU) return tzU; tzU = {}; const by = {}; for (const r of ((await sb('push_subs?select=user_id,places').catch(() => [])) || [])) (by[r.user_id] = by[r.user_id] || []).push(r); for (const u of Object.keys(by)) tzU[u] = userTz(by[u]); return tzU; };
    try { /* 1.14.118: 09:00–20:00 στην ώρα του κάθε χρήστη (πριν: ώρα Κύπρου για όλους) */
      const trendNew = []; if (webpush) for (const x of ((await sb('bite_stats?key=like.trend:*&select=key,data').catch(() => [])) || [])) if (x.data && x.data.day >= isoD(Date.now() - 2 * DAY)) for (const it of ((x.data && x.data.items) || [])) if (it.up) trendNew.push(Object.assign({ cell: x.key.slice(6) }, it));
        if (webpush && trendNew.length) try {
          const subsT = (await sb('push_subs?select=id,user_id,sub,places').catch(() => [])) || [], wk = isoD(Date.now() - (new Date().getUTCDay() * DAY));
          const byUser = {}; for (const r of subsT) (byUser[r.user_id] = byUser[r.user_id] || []).push(r);
          for (const [u, subs] of Object.entries(byUser)) {
            { const hh = nowIn(userTz(subs)).getHours(); if (hh < 9 || hh >= 20) continue; }
            const cells = new Set(); subs.forEach(r => (r.places || []).forEach(p => { if (p && typeof p.lat === 'number' && typeof p.lon === 'number' && p.trend !== false) cells.add(Math.floor(p.lat) + '_' + Math.floor(p.lon)); }));
            const hit = trendNew.filter(x => cells.has(x.cell)).sort((a, b) => b.ratio - a.ratio)[0]; if (!hit) continue;
            const recent = (await sb(`notif_log?user_id=eq.${encodeURIComponent(u)}&kind=eq.trend&at=gt.${encodeURIComponent(new Date(Date.now() - 6 * DAY).toISOString())}&select=id`)) || []; if (recent.length) continue;
            const nid = 'trend:' + u + ':' + hit.cell + ':' + (hit.sp || hit.nm) + ':' + wk, ceph = hit.g === 'ceph';
            const msg = { id: nid, kind: 'trend', tag: 'trend-' + hit.cell, url: '#log', title: (ceph ? '🦑 ' : '🎣 ') + (hit.fresh ? 'Εμφανίστηκαν: ' : 'Ανεβαίνουν: ') + hit.nm + ' κοντά σου', body: hit.n7 + ' τσιμπήματα την τελευταία εβδομάδα από ' + hit.users + ' ψαράδες' + (hit.fresh ? '' : ' (×' + String(hit.ratio).replace('.', ',') + ' από πριν)') + '. · ' + (hit.fresh ? 'Showing up' : 'On the rise') + ' near you.' };
            for (const r of subs) { try { await webpush.sendNotification(r.sub, JSON.stringify(msg), { TTL: 24 * 3600 }); } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).catch(() => {}); } }
            await sb('notif_log', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ id: nid, user_id: u, kind: 'trend', title: msg.title, body: msg.body, at: new Date().toISOString() }) }).catch(() => {});
            stats.trend = (stats.trend || 0) + 1; }
        } catch (e) { log('bite stats: trend push ' + e.message); }
    } catch (e) { log('bite stats: trend push ' + e.message); }
    // (γ) «🎯 Αύριο … μοιάζει με τις καλύτερες ώρες σου»
    try {
      /* 1.14.118: 17:00–18:59 στην ώρα του κάθε χρήστη· «αύριο» και οι ώρες του μηνύματος επίσης στη δική του ώρα */
      const TZB = webpush ? await tzUsers() : {}, dueB = new Set(Object.keys(TZB).filter(u => { const hh = nowIn(TZB[u]).getHours(); return hh >= 17 && hh < 19; }));
      if (webpush && dueB.size) {
        const us = ((await sb('user_bite_stats?select=user_id,n,data').catch(() => [])) || []).filter(u => dueB.has(u.user_id));
        const LBL = { sun: ['νύχτα', 'αυγή', 'πρωί', 'μεσημέρι', 'απόγευμα', 'σούρουπο'], pt: ['πίεση πέφτει', 'πίεση σταθερή', 'πίεση ανεβαίνει'], sol: ['κύρια σεληνιακή περίοδος', 'δευτερεύουσα περίοδος', 'εκτός περιόδων'],
          pl: ['πίεση <1010', 'πίεση 1010–15', 'πίεση 1015–20', 'πίεση >1020'], wind: ['άνεμος 0–4 kn', 'άνεμος 5–9 kn', 'άνεμος 10–14 kn', 'άνεμος 15+ kn'], wave: ['κύμα <0,3 m', 'κύμα 0,3–0,6 m', 'κύμα 0,6–1 m', 'κύμα >1 m'],
          tide: ['στάθμη ανεβαίνει', 'στάθμη κατεβαίνει', 'στάθμη στάσιμη'], cloud: ['καθαρός ουρανός', 'λίγα σύννεφα', 'συννεφιά'], rain: ['χωρίς βροχή', 'βροχή'], cur: ['ρεύμα ασθενές', 'ρεύμα μέτριο', 'ρεύμα δυνατό'] };
        /* 1.14.89: «Το σχέδιο για αύριο» στη γλώσσα του χρήστη (πριν ήταν μισό ελληνικά, μισό αγγλικά για όλους). Ίδια σειρά με το LBL. */
        const LBL_EN = { sun: ['night', 'dawn', 'morning', 'midday', 'afternoon', 'dusk'], pt: ['pressure falling', 'pressure steady', 'pressure rising'], sol: ['major lunar period', 'minor lunar period', 'outside lunar periods'],
          pl: ['pressure <1010', 'pressure 1010–15', 'pressure 1015–20', 'pressure >1020'], wind: ['wind 0–4 kn', 'wind 5–9 kn', 'wind 10–14 kn', 'wind 15+ kn'], wave: ['waves <0.3 m', 'waves 0.3–0.6 m', 'waves 0.6–1 m', 'waves >1 m'],
          tide: ['tide rising', 'tide falling', 'slack tide'], cloud: ['clear sky', 'a few clouds', 'overcast'], rain: ['no rain', 'rain'], cur: ['weak current', 'moderate current', 'strong current'] };
        for (const u of us) {
          const good = ((u.data && u.data.ins) || []).filter(x => x.lift >= 1.3 && x.f !== 'moon'); if (good.length < 2) continue;
          const uz = TZB[u.user_id] || TZ, tom = dayKey(new Date(nowIn(uz).getTime() + DAY));
          const nid = 'best:' + u.user_id + ':' + tom; if (((await sb(`notif_log?id=eq.${encodeURIComponent(nid)}&select=id`)) || []).length) continue;
          const subs = (await sb(`push_subs?user_id=eq.${encodeURIComponent(u.user_id)}&select=id,sub,places`)) || []; if (!subs.length) continue;
          const pl = (subs.map(s => (s.places || []).find(p => p && typeof p.lat === 'number' && typeof p.lon === 'number')).find(Boolean)); if (!pl) continue;
          const la = Math.round(pl.lat * 10) / 10, lo = Math.round(pl.lon * 10) / 10, H = await wxFor(la, lo, isoD(Date.now() - DAY), isoD(Date.now() + 2 * DAY)); if (!H) continue;
          const hrs = dayHours(Date.parse(tom + 'T12:00:00Z') - tzOf(lo) * 60000, la, lo).filter(t => t > Date.now());
          const sc = hrs.map(t => { const f = feat(H, t); if (!f) return { t, s: 0, m: [] }; const bb = bins(f, t, la, lo), m = good.filter(x => bb[x.f] === x.b); return { t, s: m.reduce((a, x) => a + Math.log(x.lift), 0), m }; });
          let best = null; for (let i = 0; i < sc.length; i++) { if (sc[i].m.length < 2) continue; let j = i; while (j + 1 < sc.length && sc[j + 1].m.length >= 2 && j - i < 3) j++; const s = sc.slice(i, j + 1).reduce((a, x) => a + x.s, 0); if (!best || s > best.s) best = { i, j, s }; }
          if (!best) continue;
          const tz = new Date(sc[best.i].t).toLocaleString('en-GB', { timeZone: uz, hour: '2-digit', minute: '2-digit', hour12: false });
          const tz2 = new Date(sc[best.j].t + HR).toLocaleString('en-GB', { timeZone: uz, hour: '2-digit', minute: '2-digit', hour12: false });
          const en = !!subs.find(r => (r.places || []).find(p => p && p.lang === 'en')), LB = en ? LBL_EN : LBL;
          const why = [...new Set(sc[best.i].m.map(x => LB[x.f] && LB[x.f][x.b]).filter(Boolean))].slice(0, 3).join(' · ');
          // 1.14.30: «Το σχέδιο για αύριο»: και τι να δοκιμάσεις: ό,τι δούλεψε σε αυτές τις συνθήκες (προσωπικά ευρήματα), αλλιώς «τι δουλεύει τώρα» στην περιοχή
          let tryW = ''; { const ws = sc[best.i].m.map(x => x.w).filter(Boolean)[0]; const pick = w => w && [].concat(w.lure || [], w.tech || [], w.bait || []).slice(0, 2).join(', ');
            tryW = pick(ws) || ''; if (!tryW) { try { const tw = ((await sb(`bite_stats?key=eq.${encodeURIComponent('trend:' + Math.floor(pl.lat) + '_' + Math.floor(pl.lon))}&select=data`)) || [])[0]; const w = tw && tw.data && tw.data.day >= isoD(Date.now() - 3 * DAY) && tw.data.works; if (w) tryW = [].concat((w.lure || []).map(x => x.v), (w.tech || []).map(x => x.v), (w.bait || []).map(x => x.v)).slice(0, 2).join(', '); } catch (e) { } } }
          const pn = pl.name ? ' (' + String(pl.name).slice(0, 30) + ')' : '';
          const msg = en ? { id: nid, kind: 'best', tag: 'best-' + tom, url: '#forecast', title: '🎯 Plan for tomorrow: ' + tz + '–' + tz2,
            body: 'It matches the hours you catch the most fish in: ' + why + pn + '.' + (tryW ? ' Try: ' + tryW + '.' : '') + ' Your spots for that wind are in the forecast.' }
            : { id: nid, kind: 'best', tag: 'best-' + tom, url: '#forecast', title: '🎯 Το σχέδιο για αύριο: ' + tz + '–' + tz2,
            body: 'Μοιάζει με τις ώρες που πιάνεις τα περισσότερα ψάρια: ' + why + pn + '.' + (tryW ? ' Δοκίμασε: ' + tryW + '.' : '') + ' Τα σημεία σου για αυτόν τον άνεμο στην πρόγνωση.' };
          for (const r of subs) { try { await webpush.sendNotification(r.sub, JSON.stringify(msg), { TTL: 12 * 3600 }); } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb(`push_subs?id=eq.${encodeURIComponent(r.id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).catch(() => {}); } }
          await sb('notif_log', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ id: nid, user_id: u.user_id, kind: 'best', title: msg.title, body: msg.body, at: new Date().toISOString() }) }).catch(() => {});
          stats.best = (stats.best || 0) + 1;
        }
      }
    } catch (e) { log('bite stats: best ' + e.message); }
    // (ε) m-notif-d1 (Dinos 21/12/2026 14:43): το δεύτερο «📅 Η εβδομάδα σου» (Κυριακή 18:00, kind «week») καταργήθηκε. Έφευγε μαζί με το κυριακάτικο του βρόχου πρόγνωσης (19:00)
    //     σε κάθε χρήστη, κάθε Κυριακή (notif_log 22/11–20/12: 24 από 24 φορές, εκτός από 1). Μένει ΕΝΑ, στο βήμα 6· η φράση «×N στις ώρες με ψηλό δείκτη» μεταφέρθηκε εκεί.
  }
  mark('bstats');
  // 28/11/2026: λίστα «Ειδοποίησέ με» (website) → email καλωσορίσματος + email στον διαχειριστή (Resend). Χωρίς RESEND_API_KEY δεν κάνει τίποτα.
  if (env.RESEND_API_KEY && !late()) {
    try { const w = await waitlistStep({ sb, F, key: env.RESEND_API_KEY, log }); if (w.sent || w.failed) stats.wl = w; }
    catch (e) { log('waitlist: ' + e.message); }
  }
  mark('wl'); stats.ms = { ...TM, total: Date.now() - T0 };
  log('Safety job: ' + JSON.stringify(stats));
  // 9) 1.9.50: υγεία του server. Σε κάθε εκτέλεση γράφεται «heartbeat» (backups/_system/heartbeat.json, το διαβάζει το watchdog του GitHub).
  //    Αν ένα βήμα αποτύχει σε 2 συνεχόμενες εκτελέσεις (όχι ένα στιγμιαίο σφάλμα δικτύου), μήνυμα Telegram στους διαχειριστές, το πολύ μία φορά ανά 6 ώρες ανά βήμα.
  if (!only) {
    try {
      const HB = URL_ + '/storage/v1/object/backups/_system/heartbeat.json', AH = { apikey: KEY, Authorization: 'Bearer ' + KEY };
      const st0 = await F(HB, { headers: AH }).then(r => r.ok ? r.json() : {}).catch(() => ({})) || {};
      const now = Date.now(), byK = {}, fails = {}, alerted = { ...(st0.alerted || {}) };
      for (const e of ERRS) (byK[e.k] = byK[e.k] || []).push(e.m);
      for (const k of Object.keys(byK)) fails[k] = ((st0.fails || {})[k] || 0) + 1;
      const due = Object.keys(byK).filter(k => fails[k] >= 2 && !(alerted[k] && now - alerted[k] < 6 * 3600000));
      if (due.length && TG) {
        const chats = await adminChats();
        const text = '⚠ Alkyon server: σφάλμα σε ' + due.length + (due.length === 1 ? ' βήμα' : ' βήματα') + ' (2 συνεχόμενες εκτελέσεις)\n' + due.map(k => '• ' + byK[k][0]).join('\n');
        let ok = 0; for (const c of chats) { try { await tg('sendMessage', { chat_id: c, text }); ok++; } catch (_) { /* τίποτα */ } }
        if (ok) { for (const k of due) alerted[k] = now; stats.health = due.length; }
      }
      for (const k of Object.keys(alerted)) if (now - alerted[k] > 86400000) delete alerted[k];
      /* small-1203: συνεχόμενες εκτελέσεις με σφάλμα στον έλεγχο ασφαλείας (0 όταν πέρασε καθαρά) και το πρώτο μήνυμα, για το watchdog */
      const safeNow = ERRS.filter(e => SAFE_ERR.test(e.k)), safeFails = safeNow.length ? (+st0.safeFails || 0) + 1 : 0;
      await F(HB, { method: 'POST', headers: { ...AH, 'Content-Type': 'application/json', 'x-upsert': 'true' }, body: JSON.stringify({ at: new Date(now).toISOString(), fails, alerted, stats, safeFails, safeLast: safeNow.length ? safeNow[0].m : null }) });
    } catch (e) { log0('health: ' + e.message); }
  }
  return { ok: true, stats };
}

// ---- handler ----
let vapidSet = false;
/* 1.12.4: ειδοποιήσεις στην εφαρμογή Android μέσω Firebase Cloud Messaging (HTTP v1).
   Η εφαρμογή γράφει στο push_subs συνδρομή {endpoint:'fcm:…', fcm:'<token>'}. Το pushx() έχει την ίδια διεπαφή με το web-push
   (sendNotification(sub, payload, {TTL})): συνδρομή με «fcm» → Firebase, αλλιώς web-push. Ένα token που δεν ισχύει πια (UNREGISTERED)
   γυρίζει statusCode 410, ώστε ο υπάρχων κώδικας να σβήνει τη συνδρομή όπως κάνει με τις web-push.
   Secret: FCM_SERVICE_ACCOUNT = όλο το JSON του service account του Firebase (Project settings › Service accounts › Generate new private key). */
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
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  // m-edge-ci (15/12): ποιος κώδικας τρέχει (αποτύπωμα του build_edge.py) — το edge-deploy.yml το συγκρίνει μετά το deploy
  if (req.method === 'GET' && new URL(req.url).searchParams.has('build')) return J({ ok: true, build: globalThis.__ALKYON_EDGE_BUILD || null });
  const secret = Deno.env.get('CRON_SECRET');
  const E = k => Deno.env.get(k) || '';
  /* 1.9.25: τα κλειδιά VAPID πρέπει να είναι base64url χωρίς «=» (το web-push απέρριπτε το κλειδί και δεν έφευγε καμία ειδοποίηση).
     Καθαρίζουμε κενά/εισαγωγικά, μετατρέπουμε + / σε - _ και κόβουμε τα = ώστε να δουλεύει όπως κι αν αποθηκεύτηκε. */
  const V = k => E(k).trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  /* και το token του Telegram χωρίς κενά/εισαγωγικά/«bot» μπροστά */
  const TGT = () => E('TELEGRAM_BOT_TOKEN').trim().replace(/^["']|["']$/g, '').replace(/^bot/i, '');
  const env = {
    SUPABASE_URL: E('SUPABASE_URL'),
    SUPABASE_SERVICE_KEY: E('SERVICE_KEY') || E('SUPABASE_SERVICE_ROLE_KEY'),
    TELEGRAM_BOT_TOKEN: TGT(),
    RESEND_API_KEY: E('RESEND_API_KEY').trim(),   // 28/11/2026: emails της λίστας «Ειδοποίησέ με» (waitlistStep)
  };
  const isCron = !!secret && req.headers.get('x-cron-secret') === secret;
  if (!isCron) {
    // Διαδρομή εφαρμογής: άμεσο «ξεκίνησε/γύρισε» για μία έξοδο του συνδεδεμένου χρήστη (έλεγχος με το token του χρήστη).
    const auth = req.headers.get('authorization') || '';
    if (!/^Bearer\s+\S+/.test(auth)) return J({ ok: false, error: 'forbidden' }, 403);
    let body = {}; try { body = await req.json(); } catch (e) { /* κενό */ }
    // v31z351: δοκιμαστική ειδοποίηση push σε όλες τις συσκευές του συνδεδεμένου χρήστη (ελέγχει όλη την αλυσίδα server → κινητό)
    if (body && body.action === 'test') {
      try {
        const u = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: auth } });
        if (!u.ok) return J({ ok: false, error: 'unauthorized' }, 401);
        const uid = (await u.json()).id; if (!uid) return J({ ok: false, error: 'unauthorized' }, 401);
        const hasV = !!(E('VAPID_PUBLIC') && E('VAPID_PRIVATE'));
        if (!hasV && !fcmSA() && !apnsCfg()) return J({ ok: false, error: 'VAPID secrets missing' });
        if (hasV && !vapidSet) { webpush.setVapidDetails('https://dinospapani.github.io/Alkyon/', V('VAPID_PUBLIC'), V('VAPID_PRIVATE')); vapidSet = true; }
        const px = pushx(hasV ? webpush : null);
        const sr = await fetch(env.SUPABASE_URL + '/rest/v1/push_subs?user_id=eq.' + encodeURIComponent(uid) + '&select=id,sub,checked_at,turn', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY } });
        const subs = sr.ok ? await sr.json() : [];
        let sent = 0, gone = 0, err = '';
        const at = new Date().toISOString();
        for (const r of subs || []) {
          try { await px.sendNotification(r.sub, JSON.stringify({ title: 'Alkyon ✓', body: body.lang === 'en' ? 'Test notification from the server. Alerts reach this phone.' : 'Δοκιμαστική ειδοποίηση από τον server. Οι ειδοποιήσεις φτάνουν σε αυτό το κινητό.', kind: 'test', id: 'test-' + at, tag: 'alk-test', at }), { TTL: 600 }); sent++; }
          catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { gone++; await fetch(env.SUPABASE_URL + '/rest/v1/push_subs?id=eq.' + encodeURIComponent(r.id), { method: 'DELETE', headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY } }); } else err = String(e.statusCode || '') + ' ' + e.message; }
        }
        const last = (subs || []).map(r => r.checked_at).filter(Boolean).sort().pop() || null;
        return J({ ok: true, subs: (subs || []).length, sent, gone, err, last_check: last, turn: (subs || []).some(r => r.turn === true) });
      } catch (e) { return J({ ok: false, error: e.message }, 500); }
    }
    // 1.9.61: άμεση ειδοποίηση Κοινότητας: η εφαρμογή το καλεί αμέσως μετά από νέο ψάρι, like ή σχόλιο (ο cron κάθε 5′ μένει εφεδρικός· το notif_log εμποδίζει διπλή αποστολή)
    if (body && body.action === 'comm') {
      try {
        const u = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: auth } });
        if (!u.ok) return J({ ok: false, error: 'unauthorized' }, 401);
        const hasV = !!(E('VAPID_PUBLIC') && E('VAPID_PRIVATE'));
        if (!hasV && !fcmSA() && !apnsCfg()) return J({ ok: false, error: 'VAPID secrets missing' });
        if (hasV && !vapidSet) { webpush.setVapidDetails('https://dinospapani.github.io/Alkyon/', V('VAPID_PUBLIC'), V('VAPID_PRIVATE')); vapidSet = true; }
        const r = await run({ env, PF, webpush: pushx(hasV ? webpush : null), sendMail: null, log: m => console.log(String(m)), only: { comm: true } });
        return J({ ok: true, stats: r.stats });
      } catch (e) { return J({ ok: false, error: e.message }, 500); }
    }
    // 1.14.83 (P0.7): παλμός από το native GPS (σβηστή οθόνη) — κλειδί εξόδου αντί για token χρήστη
    // r-overdue Α2 (15/12): παράταση ώρας επιστροφής από την εφαρμογή → νέα ώρα στον server + μήνυμα στην επαφή (κλειδί εξόδου, όπως ο παλμός)
    if (body && body.action === 'ext') { try { const r = await run({ env, sendMail: null, log: m => console.log(String(m)), only: { ext: body } }); return J(r, r.status || 200); } catch (e) { console.log('ext error: ' + e.message); return J({ ok: false, error: e.message }, 500); } }
    if (body && body.action === 'hb') { try { const r = await heartbeat({ env }, body); return J(r.body, r.status); } catch (e) { return J({ ok: false, error: e.message }, 500); } }
    if (!body || body.action !== 'trip' || !/^[\w.-]{3,80}$/.test(String(body.id || '')) || !['start', 'end'].includes(body.phase)) return J({ ok: false, error: 'bad request' }, 400);
    try {
      const u = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: auth } });
      if (!u.ok) return J({ ok: false, error: 'unauthorized' }, 401);
      const uid = (await u.json()).id; if (!uid) return J({ ok: false, error: 'unauthorized' }, 401);
      const r = await run({ env, sendMail: null, log: m => console.log(String(m)), only: { uid, id: body.id, phase: body.phase } });
      return J(r);
    } catch (e) { console.log('trip error: ' + e.message); return J({ ok: false, error: e.message }, 500); }
  }
  let wp = null;
  if (E('VAPID_PUBLIC') && E('VAPID_PRIVATE')) {
    try {
      if (!vapidSet) { webpush.setVapidDetails('https://dinospapani.github.io/Alkyon/', V('VAPID_PUBLIC'), V('VAPID_PRIVATE')); vapidSet = true; }
      wp = webpush;
    } catch (e) { console.log('VAPID: ' + e.message); }
  }
  const logs = [];
  try {
    const r = await run({ env, PF, webpush: (wp || fcmSA() || apnsCfg()) ? pushx(wp) : null, sendMail: null, log: m => { logs.push(String(m)); console.log(m); } });
    return new Response(JSON.stringify({ ok: r.ok, stats: r.stats, logs }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.log('cron error: ' + e.message);
    return new Response(JSON.stringify({ ok: false, error: e.message, logs }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
