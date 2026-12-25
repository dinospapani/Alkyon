/* Alkyon · m-sect-calc (24/12/2026, brief m-sect-core Βήμα 3· Dinos 24/12 16:48, 20:00, 22:17 «Ναι»): υπολογισμοί της νέας Τομής βυθού.
   Καθαρή λογική, χωρίς DOM, GPS, ρολόι του κινητού ή αποθήκευση. ΔΕΝ φορτώνεται ακόμη από την εφαρμογή. Όλοι οι αριθμοί στο sectcfg.js (calc),
   όλοι υποθέσεις ώσπου να υπάρξει πραγματική καταγραφή.
   Τι δίνει:
   1. sink      χρόνος βύθισης μιας αρματωσιάς: από τον πίνακα του castsim («εκτίμηση», −15 / +40 %) ή από δικές σου μετρήσεις.
   2. driftLog  ημερολόγιο ντριφτ στη μνήμη (γίνεται JSON): ποια μέτρηση έδωσε κάθε ντριφτ, διαφωνία με το ζωντανό, κλειδωμένη αφετηρία.
   3. pickDrift ποιο ντριφτ ισχύει τώρα και πόσο το εμπιστευόμαστε: confirmed (δύο μετρήσεις από διαφορετικά ντριφτ που συμφωνούν) ·
                single (ό,τι άλλο υπάρχει) · τίποτα.
   4. tempArrow προσωρινό βέλος με φαρδύ κώνο. Ποτέ ταχύτητα, ποτέ σε ακίνητη βάρκα. Με τις πύλες του φαίνεται ΛΙΓΟ: περίπου 10–45 s πριν από
                το «σταθερό» (2–4 % του χρόνου)· πρώτη φορά στα ~105 / 150 / 265 s για 0,8 / 0,5 / 0,3 kn (προσομοίωση ελέγχου 24/12).
   5. start     αφετηρία L = ντριφτ × (αναμονή + βύθιση + 20 s) + 10 m, όρια 25–150 m. Χωρίς μετρημένο ντριφτ ΔΕΝ βγαίνει αφετηρία.
   6. passCheck μέσα στο πέρασμα η αφετηρία δεν αλλάζει· με το νέο «σταθερό» λέει μόνο πόσα μέτρα πλάγια από τον στόχο θα περάσεις, με ± (errM).
   7. dropNow   «ρίξε τώρα» ΜΟΝΟ ως χρόνος βύθισης. Η προπορεία σε μέτρα είναι πίσω από τον διακόπτη leadOn (κλειστός).
   Κανόνες: κάθε συνάρτηση γυρίζει ΠΑΝΤΑ αντικείμενο {ok, why:[…]}· με ok:false όλοι οι αριθμοί είναι null. Ο χρόνος είναι ο χρόνος των στιγμάτων
   (GPS), όπως τον δίνει το get(now) του εκτιμητή· χωρίς now (ageMs null) καμία έξοδος, γιατί μπαγιάτικο «σταθερό» θα περνούσε ως ζωντανό.
   Γωνίες: ΑΛΗΘΗΣ βορράς, κατεύθυνση ΠΡΟΣ την οποία πάει η βάρκα.
   Δεν λύνεται εδώ (προσομοίωση ελέγχου 24/12, συνθετικός θόρυβος GPS, 60 διαδρομές ανά περίπτωση):
   - Το GPS δεν ξεχωρίζει αέρα από ρεύμα: ο χρόνος βύθισης δεν λέει ΠΟΥ θα πατώσει. Ο πίνακας βύθισης είναι ανά ΕΙΔΟΣ: δεν ξέρει βάρος, νήμα, ντριφτ
     (40 g και 300 g δίνουν τον ίδιο χρόνο)· μόνο η δική σου μέτρηση το διορθώνει.
   - Πόσο αλλάζει το ντριφτ σε 10–40 λεπτά δεν έχει μετρηθεί. Όταν έχει γυρίσει 40°, δύο μετρήσεις βγαίνουν ψεύτικα «confirmed» στο 3–17 % των
     κλειδωμάτων (χειρότερα στα 0,5 kn). Με ίδιο ντριφτ το «confirmed» βγαίνει στο ~45–58 / 97 / 100 % στα 0,3 / 0,5 / 0,8 kn (~13–17 / 52 / 73 % με κακό GPS).
   - Σε πέρασμα με «confirmed» (αναμονή 25 s) μια στροφή του ντριφτ ΔΕΝ προλαβαίνει να φανεί πριν από τον στόχο: ο εκτιμητής θέλει ~120 s και πάνω.
     Η οθόνη δείχνει την ηλικία της μέτρησης και δεν υπόσχεται διόρθωση μέσα στο πέρασμα.
   - Χωρίς επιβεβαίωση, το «σταθερό» έρχεται πριν από τον στόχο στο 79 / 100 / 100 / 100 % στα 0,3 / 0,5 / 0,8 / 1,5 kn, αλλά πριν από τη στιγμή
     της ρίψης μόνο στο 33 / 63 / 85 / 0 %. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{},
    geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo), cfg=node?require('./sectcfg.js'):(root.AKSectCfg||A.sectCfg);
  if(!geo||!cfg) throw new Error('sectcalc: λείπουν sectgeo.js / sectcfg.js (φορτώνονται πρώτα)'); var C=factory(geo,cfg,root);
  if(node) module.exports=C; else { root.AKSectCalc=C; if(root.AK) root.AK.sectCalc=C; } })(this,function(G,CFG,ROOT){
'use strict';
var D2R=Math.PI/180, HAS=Object.prototype.hasOwnProperty;
function pos(x){ return G.num(x)&&x>0; }
function r1(x){ return Math.round(x*10)/10; }
function ll(p){ return !!p&&G.num(p.lat)&&G.num(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180; }
function copy(o){ return o==null?o:JSON.parse(JSON.stringify(o)); }
var FREE={free:1,drogue:1};   /* τρόποι όπου αυτό που μετριέται είναι ντριφτ */

/* opt: {cast: αντικείμενο με sinkTime(kind, z) και KIND (το AlkyonCast του castsim.js)· οποιοσδήποτε αριθμός του calc ως παράκαμψη} */
function make(opt){ opt=opt||{}; var c={}, k;
  for(k in CFG.calc) c[k]=CFG.calc[k];
  for(k in opt) if(HAS.call(c,k)&&G.num(opt[k])&&opt[k]>=0) c[k]=opt[k];   /* άκυρη, αρνητική ή άγνωστη ρύθμιση αγνοείται */
  function cast(){ return opt.cast||(ROOT&&ROOT.AlkyonCast)||null; }      /* διαβάζεται την ώρα της κλήσης: το castsim μπορεί να φορτωθεί αργότερα */

  /* ---------- 1. βύθιση ---------- */
  /* ταχύτητα πίνακα (m/s) ή λόγος που δεν υπάρχει. Κανένας αριθμός του castsim δεν αντιγράφεται εδώ. */
  function tableMs(kind){ var K=cast(); if(!K||typeof K.sinkTime!=='function'||!K.KIND) return {why:'no-table'};
    if(typeof kind!=='string'||kind==='other'||!HAS.call(K.KIND,kind)) return {why:'unknown-kind'};   /* το castsim θα έδινε σιωπηλά τα 0,5 m/s του «other» */
    var t=null; try{ t=K.sinkTime(kind,1); }catch(e){ return {why:'no-table'}; } if(!pos(t)) return {why:'no-sink'};                                     /* πρώτα ο έλεγχος, μετά η διαίρεση */
    var s=1/t; return s<c.sinkMinMs?{why:'no-sink'}:{ms:s}; }
  function rigKey(rig){ if(!rig||typeof rig!=='object') return null; if(rig.id!=null&&rig.id!=='') return 'id:'+rig.id;
    return typeof rig.kind==='string'&&pos(rig.w)?rig.kind+'|'+r1(rig.w):null; }
  function noSink(w,inp){ return {ok:false,why:[w],sec:null,lo:null,hi:null,src:null,ms:null,n:0,kindOnly:null,calcV:CFG.calcV,in:inp}; }
  /* o: {rig:{id?, kind, w (g)}, depthM, meas:[{z (m), sec, key?}]}. Οι μετρήσεις είναι ΤΗΣ ΙΔΙΑΣ αρματωσιάς· όποια έχει key διαφορετικό από το
     rigKey της αρματωσιάς αγνοείται. Μέτρηση = από τη στιγμή που το τεχνητό αγγίζει το νερό ως το λάσκο στον βυθό, με ελεύθερο καρούλι. */
  function sink(o){ o=o||{}; var rig=o.rig, z=o.depthM, key=rigKey(rig), inp={key:key,kind:rig&&rig.kind!=null?rig.kind:null,w:rig&&G.num(rig.w)?rig.w:null,depthM:G.num(z)?z:null};
    if(!rig||typeof rig!=='object'||!pos(z)) return noSink('bad-input',inp);
    var m=(Array.isArray(o.meas)?o.meas:[]).filter(function(x){ return x&&pos(x.z)&&pos(x.sec)&&(x.key==null||x.key===key)&&x.z/x.sec>=c.sinkMinMs&&x.z/x.sec<=c.sinkMaxMs; });
    if(!m.length){ var t=tableMs(rig.kind); if(!t.ms) return noSink(t.why,inp);
      var s0=z/t.ms; return {ok:true,why:[],sec:r1(s0),lo:r1(s0*(1-c.tblLo)),hi:r1(s0*(1+c.tblHi)),src:'table',ms:t.ms,n:0,kindOnly:true,calcV:CFG.calcV,in:inp}; }   /* kindOnly: ο πίνακας δεν ξέρει βάρος, νήμα ή ντριφτ */
    var n=m.length, sz=0, st=0, zmin=Infinity, zmax=0, i;
    for(i=0;i<n;i++){ sz+=m[i].z; st+=m[i].sec; zmin=Math.min(zmin,m[i].z); zmax=Math.max(zmax,m[i].z); }
    var ms=sz/st, a=0, b=1/ms, fit=false;   /* απλή αναλογία από το μηδέν: t = z / ms */
    if(n>=c.mineFitN&&zmax/zmin>=c.mineFitRatio){   /* ευθεία t = a + b·z (a = καθυστέρηση εισόδου) μόνο με αρκετές μετρήσεις σε αρκετά διαφορετικά βάθη */
      var zm=sz/n, tm=st/n, szz=0, szt=0; for(i=0;i<n;i++){ szz+=(m[i].z-zm)*(m[i].z-zm); szt+=(m[i].z-zm)*(m[i].sec-tm); }
      var bb=szz>0?szt/szz:0, aa=tm-bb*zm;
      if(bb>0&&aa>=0&&aa<=c.mineDelayMax&&1/bb>=c.sinkMinMs&&1/bb<=c.sinkMaxMs){ a=aa; b=bb; fit=true; } }
    var sec=a+b*z, rng;
    if(n<=2) rng=c.mineR12; else if(n<=4) rng=c.mineR34;
    else { var ss=0, p; for(i=0;i<n;i++){ p=a+b*m[i].z; ss+=((m[i].sec-p)/p)*((m[i].sec-p)/p); } rng=Math.min(c.mineR12,Math.max(c.mineRMin,2*Math.sqrt(ss/n))); }
    var far=z>c.mineExtrap*zmax||z<zmin/c.mineExtrap;   /* πιο βαθιά ή πιο ρηχά από όσο μετρήθηκε: η δική σου ταχύτητα, αλλά με το φαρδύ εύρος του πίνακα */
    return {ok:true,why:[],sec:r1(sec),lo:r1(sec*(1-(far?c.tblLo:rng))),hi:r1(sec*(1+(far?c.tblHi:rng))),src:far?'mine-far':'mine',ms:fit?1/b:ms,n:n,fit:fit,kindOnly:false,calcV:CFG.calcV,in:inp}; }

  /* ---------- 4. προσωρινό βέλος (και πύλη «το πρόχειρο ντριφτ αξίζει να το κοιτάξεις») ---------- */
  var BADWHY={slow:1,fast:1,regain:1,noise:1,motor:1,mode:1};
  function now(g){ return !!g&&typeof g==='object'&&G.num(g.ageMs)&&G.num(g.t); }
  function rawOk(g){ if(g.state!=='estimating'||!g.raw||!G.num(g.raw.dir)||!G.num(g.raw.kn)||!G.num(g.raw.dirErr)) return 'no-raw';
    if(g.motor||!FREE[g.mode]) return 'mode';
    var w=g.why||[], i; for(i=0;i<w.length;i++) if(BADWHY[w[i]]) return w[i];
    if(!(g.distM>=c.arrowMinM)||!(g.raw.kn>=c.arrowMinKn)) return 'small';
    return ''; }
  function noArrow(w){ return {ok:false,why:[w],dir:null,halfDeg:null,calcV:CFG.calcV}; }
  /* g = get(now) του εκτιμητή. Μόνο κατεύθυνση και μισό άνοιγμα κώνου· η οθόνη το ζωγραφίζει διακεκομμένο, χωρίς ταχύτητα και χωρίς αφετηρία. */
  function tempArrow(g){ if(!g||typeof g!=='object') return noArrow('bad-input'); if(g.state==='none') return noArrow('nofix'); if(!now(g)) return noArrow('no-now');
    var w=rawOk(g); if(w) return noArrow(w);
    var h=c.arrowErrK*g.raw.dirErr; if(h>c.arrowHalfMax) return noArrow('wide');   /* πιο αβέβαιο από αυτό: κανένα βέλος, όχι στενότερος κώνος */
    return {ok:true,why:[],dir:g.raw.dir,halfDeg:Math.max(c.arrowHalfMin,Math.round(h)),calcV:CFG.calcV}; }

  /* ---------- 2. ημερολόγιο ντριφτ ---------- */
  /* Ένα «ντριφτ» = από ένα «Νέο ντριφτ» (next) ως το επόμενο· αλλαγή τρόπου ή μοτέρ ανοίγει επίσης νέο (άλλο πράγμα μετριέται).
     Μέτρηση ενός ντριφτ = η τελευταία τιμή ενός ΣΥΝΕΧΟΥΣ διαστήματος «σταθερό»· κάθε έξοδος από «σταθερό» μηδενίζει τη διάρκεια (ο εκτιμητής
     μπορεί να ξανάρχισε το παράθυρο: αλλαγή ντριφτ, κενό στιγμάτων). Μετρά από weakStableSec, επιβεβαιώνει από goodStableSec. */
  function driftLog(init){ var S={v:1,seq:0,cur:null,done:[],dis:{since:null,last:null,latched:false},lock:null,prev:null,conf:null};
    if(init) load(init);
    function close(){ if(S.cur&&S.cur.meas){ S.done.push({seq:S.cur.seq,mode:S.cur.mode,meas:S.cur.meas}); while(S.done.length>c.doneKeep) S.done.shift(); } S.cur=null; }
    function open(g){ S.cur={seq:S.seq,mode:g.mode,motor:!!g.motor,run:null,meas:null,lastT:g.t}; }
    /* σε κάθε χτύπο: g = get(now) του εκτιμητή, p = {lat, lon} της βάρκας τώρα */
    function note(g,p){ if(!g||typeof g!=='object') return {ok:false,why:['bad-input']}; if(g.state==='none') return {ok:false,why:['nofix']}; if(!now(g)) return {ok:false,why:['no-now']};
      if(S.cur&&g.t<S.cur.lastT){ S.cur=null; S.dis.since=null; S.dis.last=null; S.conf=null; }   /* το ρολόι των στιγμάτων πήγε πίσω: ό,τι μετριόταν τώρα πετιέται */
      if(S.cur&&(S.cur.mode!==g.mode||S.cur.motor!==!!g.motor)){ close(); S.seq++; S.dis={since:null,last:null,latched:false}; S.conf=null; }   /* άλλος τρόπος: οι παλιές μετρήσεις δεν συγκρίνονται πια */
      if(!S.cur) open(g);
      var u=S.cur, okStable=g.state==='stable'&&G.num(g.kn)&&G.num(g.dir)&&!g.motor&&FREE[g.mode];
      if(okStable){ var gap=u.run?g.t-u.run.last:Infinity;
        if(!u.run||!(gap>=0&&gap<=CFG.drift.staleMs)){ u.run={sec:0,last:g.t}; S.conf=null; }   /* νέο διάστημα «σταθερό» = νέα μέτρηση: η υστέρηση της παλιάς δεν τη βοηθά */
        else { u.run.sec+=gap/1000; u.run.last=g.t; }
        if(ll(p)) u.run.pos={lat:p.lat,lon:p.lon};   /* η τελευταία γνωστή θέση του διαστήματος: ένας χτύπος χωρίς θέση δεν αχρηστεύει τη μέτρηση */
        if(u.run.sec>=c.weakStableSec) u.meas={kn:g.kn,dir:g.dir,dirErr:G.num(g.dirErr)?g.dirErr:0,t:g.t,sec:Math.round(u.run.sec),pos:u.run.pos||null};   /* η νεότερη μέτρηση κερδίζει: αν ο εκτιμητής ξανάρχισε, το ντριφτ άλλαξε */
        S.dis.since=null; S.dis.last=null; if(u.run.sec>=c.weakStableSec) S.dis.latched=false; }   /* το μάνδαλο της διαφωνίας λύνεται μόνο όταν το νέο «σταθερό» γίνει μέτρηση (αλλιώς ένα σύντομο «σταθερό» θα άφηνε το απορριμμένο ντριφτ να ξαναχρησιμοποιηθεί) */
      else { u.run=null; S.conf=null; }
      u.lastT=g.t; return {ok:true,why:[],seq:u.seq,stableSec:u.run?Math.round(u.run.sec):0}; }
    /* «Νέο ντριφτ». o (προαιρετικά): {target:{lat, lon}, sinkSec, sinkHiSec?} → κλειδώνει την αφετηρία του περάσματος από τις ΚΛΕΙΣΤΕΣ μετρήσεις (εκείνη τη
       στιγμή ο εκτιμητής μόλις ξανάρχισε, ζωντανό ντριφτ δεν υπάρχει). g, p: get(now) και θέση τώρα. Γυρίζει {ok, why, lock}· το ντριφτ αλλάζει
       αριθμό ακόμη κι όταν δεν κλειδώνεται αφετηρία (χωρίς στόχο, χωρίς χρόνο, χωρίς μέτρηση: «θέλει ντριφτ»). */
    function next(o,g,p){ var keep=copy(S), was=S.dis.latched; keep.prev=null; close(); S.seq++; S.dis={since:null,last:null,latched:was}; S.lock=null; S.prev=keep;   /* το μάνδαλο ΔΕΝ λύνεται εδώ: μόνο με νέο «σταθερό» */
      if(!o||!ll(o.target)) return {ok:false,why:['no-target'],lock:null};
      if(!now(g)) return {ok:false,why:[g&&g.state==='none'?'nofix':'no-now'],lock:null};
      var d=pick(g,p,true), st=start({drift:d,sinkSec:o.sinkSec,sinkHiSec:o.sinkHiSec}), a=st.ok?G.dest(o.target.lat,o.target.lon,st.brg,st.m):null;
      S.lock={t:g.t,seq:S.seq,target:{lat:o.target.lat,lon:o.target.lon},from:a?{lat:a.lat,lon:a.lon}:null,start:st,drift:d};
      return {ok:st.ok,why:st.why.slice(),lock:copy(S.lock)}; }
    /* αναίρεση του τελευταίου «Νέο ντριφτ» (ένα βήμα): γυρίζουν πίσω μετρήσεις, μάνδαλο και κλείδωμα */
    function undo(){ if(!S.prev) return false; S=S.prev; S.prev=null; S.dis.since=null; S.dis.last=null; S.conf=null; return true; }   /* ο μετρητής 15 s ξαναρχίζει· το μάνδαλο γυρίζει όπως ήταν */
    function cands(g,p,closedOnly){ var out=[], i, e;
      function add(seq,mode,m){ if(!m||mode!==g.mode) return; var age=(g.t-m.t)/60000; if(!(age>=0&&age<=c.prevMaxMin)) return;   /* αρνητική ηλικία = άλμα ρολογιού */
        if(!ll(p)||!m.pos||G.dist(p.lat,p.lon,m.pos.lat,m.pos.lon)>c.prevMaxM) return;                                             /* χωρίς θέση δεν αποδεικνύεται ότι είσαι κοντά */
        out.push({seq:seq,kn:m.kn,dir:m.dir,dirErr:m.dirErr,sec:m.sec,age:age}); }
      for(i=0;i<S.done.length;i++){ e=S.done[i]; add(e.seq,e.mode,e.meas); }
      if(!closedOnly&&S.cur&&!S.cur.run) add(S.cur.seq,S.cur.mode,S.cur.meas);   /* παλιότερη μέτρηση του ίδιου ντριφτ, όσο δεν είναι «σταθερό» τώρα */
      return out.sort(function(a,b){ return a.age-b.age; }); }
    /* m-sect-drift-a (25/12): δύο μετρήσεις «συμφωνούν» όταν διαφορά κατεύθυνσης + confErrK × √(ea² + eb²) ≤ confDeg (η αβεβαιότητα μετρά ΕΝΑΝΤΙΟΝ
       της συμφωνίας) και λόγος ταχυτήτων ≤ confRatio. Ζεύγος που ήδη συμφώνησε (S.conf) κρίνεται με confDeg + confHystDeg πάνω στην ΙΔΙΑ ποσότητα,
       για να μην τρεμοπαίζει η ετικέτα κοντά στο όριο. Monte Carlo 500 μετρήσεων ανά περίπτωση (υποθετικός θόρυβος), 0,3 / 0,5 / 0,8 kn, καλό GPS:
       ίδιο ντριφτ → 20 / 88 / 96 % (πριν 31 / 96 / 96)· γυρισμένο 30° → 4,0 / 5,4 / 3,2 % (πριν 17 / 50 / 51)· 40° → 1,0 / 1,2 / 0 % (πριν 8,4 / 11,6 / 3,0).
       Αυτά είναι επί ΟΛΩΝ των ζευγών (μαζί με όσα δεν έχουν δύο καλές μετρήσεις). Όταν υπάρχουν δύο καλές μετρήσεις, στα 0,3 kn: σωστή ~57–59 %, ψεύτικη στις 30° ~9–11 %·
       κακό GPS 0,5 kn: ~70 % και ~7–9 % (λίγα ζεύγη). Στον πραγματικό κώδικα (300 ζεύγη ντριφτ), στο ΚΛΕΙΔΩΜΑ: ίδιο ντριφτ 19 / 87 / 95 %, 30° → 4,3 / 4,0 / 2,0 %, 40° → 1,0 / 0,3 / 0 %.
       Με υστέρηση η ζωντανή ετικέτα στο τέλος του ντριφτ στις 30° ανεβαίνει ως ~3 μονάδες (0,5 kn: 4,0 → 7,3 %), γι' αυτό ισχύει μόνο στη ζωντανή ένδειξη· κερδίζει λίγο
       (αλλαγές ετικέτας ανά πέρασμα 0,46 → 0,31 / 1,20 → 1,05 / 1,11 → 1,11). Για την οθόνη: στις 30° η ζωντανή ετικέτα γίνεται «confirmed» κάποια στιγμή στο 7 / 16 / 10 % των περασμάτων.
       «Μόνο η νεότερη»: όταν η νεότερη άλλου ντριφτ ήταν πραγματικά άλλο ντριφτ (Α, Α, Β, τώρα Α) η επιβεβαίωση χάνεται (μακρύτερη αφετηρία, όχι λάθος αφετηρία). Το dirErr του εκτιμητή καλύπτει το
       αληθινό σφάλμα στο ~90 % (≈1,9 σ), άρα το 0,5 είναι περίπου 1 σ της διαφοράς: υπόθεση ώσπου να υπάρξουν πραγματικές καταγραφές. */
    function pairKey(a,b){ return a.seq<b.seq?a.seq+':'+b.seq:b.seq+':'+a.seq; }
    function agree(a,b,hyst){ var q=Math.abs(G.angDiff(a.dir,b.dir))+c.confErrK*Math.sqrt((a.dirErr||0)*(a.dirErr||0)+(b.dirErr||0)*(b.dirErr||0)), k=pairKey(a,b);
      if(!(Math.max(a.kn,b.kn)/Math.min(a.kn,b.kn)<=c.confRatio)||!(q<=c.confDeg+(hyst&&S.conf===k?c.confHystDeg:0))){ if(S.conf===k) S.conf=null; return false; }
      if(hyst) S.conf=k; return true; }
    /* η ΝΕΟΤΕΡΗ καλή μέτρηση άλλου ντριφτ, και μόνο αυτή: με «οποιαδήποτε από τις παλιές» η ψεύτικη συμφωνία στις 30° ανέβαινε 5,7 → 13 % με 3 παλιές (έλεγχος 25/12) */
    function partner(L,from,m,hyst){ for(var i=from;i<L.length;i++) if(L[i].seq!==m.seq&&L[i].sec>=c.goodStableSec) return agree(m,L[i],hyst)?L[i]:null; return null; }
    function none(w,g){ return {ok:false,why:[w],src:null,trust:null,kn:null,dir:null,dirErr:null,ageMin:null,n:0,seq:S.seq,mode:g&&g.mode||null,calcV:CFG.calcV}; }
    function pick(g,p,closedOnly){ if(!g||typeof g!=='object') return none('bad-input',null); if(g.state==='none') return none('nofix',g); if(!now(g)) return none('no-now',g);
      if(g.state==='lost') return none('lost',g);                                /* χάθηκαν τα στίγματα: ΠΟΤΕ αυτόματα το προηγούμενο */
      if(g.motor||!FREE[g.mode]) return none('mode',g);
      if(closedOnly&&S.dis.latched) return none('prev-disagree',g);   /* «Νέο ντριφτ» πάνω σε απορριμμένο προηγούμενο: καμία αφετηρία από αυτό */
      var L=cands(g,p,closedOnly), u=S.cur, i, other, d;
      if(!closedOnly&&g.state==='stable'&&G.num(g.kn)&&G.num(g.dir)){ var cur=u&&u.run&&u.run.last===g.t&&u.mode===g.mode;   /* το διάστημα «σταθερό» μετρά μόνο αν το note είδε ΑΥΤΟΝ τον χτύπο (πρώτα note, μετά pick) */
        var live={seq:u?u.seq:S.seq,kn:g.kn,dir:g.dir,dirErr:G.num(g.dirErr)?g.dirErr:0,sec:cur?u.run.sec:0,age:0}; other=null;
        if(live.sec>=c.goodStableSec) other=partner(L,0,live,true);   /* υστέρηση μόνο στη ζωντανή ένδειξη */   /* η νεότερη (το ζωντανό) είναι τωρινή· η παλιά ως prevMaxMin */
        d=other?Math.max(live.dirErr,Math.abs(G.angDiff(live.dir,other.dir))):live.dirErr;   /* η διαφορά των δύο μετρήσεων φαίνεται στην πλάγια αβεβαιότητα */
        return {ok:true,why:[],src:'live',trust:other?'confirmed':'single',kn:live.kn,dir:live.dir,dirErr:d,ageMin:0,n:1+L.length,seq:live.seq,mode:g.mode,calcV:CFG.calcV}; }
      if(S.dis.latched) return none('prev-disagree',g);
      if(!L.length) return none('need-drift',g);
      var P=L[0];
      if(!closedOnly&&!rawOk(g)){   /* το ζωντανό πρόχειρο ντριφτ λέει άλλα: αν κρατήσει rejHoldSec, το προηγούμενο δεν χρησιμοποιείται ώσπου να ξαναγίνει «σταθερό» */
        var dd=Math.abs(G.angDiff(P.dir,g.raw.dir)), rr=Math.max(P.kn,g.raw.kn)/Math.min(P.kn,g.raw.kn);
        if(dd>Math.max(c.rejDeg,c.rejErrK*g.raw.dirErr)||rr>c.rejRatio){
          if(S.dis.since==null||S.dis.last==null||!(g.t-S.dis.last>=0&&g.t-S.dis.last<=CFG.drift.staleMs)) S.dis.since=g.t;   /* «συνεχώς»: χτύποι διαφωνίας χωρίς κενό ανάμεσα */
          S.dis.last=g.t; if(g.t-S.dis.since>=c.rejHoldSec*1000){ S.dis.latched=true; S.conf=null; return none('prev-disagree',g); } }
        else { S.dis.since=null; S.dis.last=null; } }
      else if(!closedOnly){ S.dis.since=null; S.dis.last=null; }   /* το πρόχειρο ντριφτ έπεσε κάτω από την πύλη: ο μετρητής ξαναρχίζει */
      other=P.sec>=c.goodStableSec&&P.age<=c.confMaxMin?partner(L,1,P,false):null;   /* κλειστές μετρήσεις (και το κλείδωμα αφετηρίας): ο αυστηρός κανόνας, χωρίς υστέρηση */
      d=P.dirErr+P.age*c.ageDegPerMin; if(other) d=Math.max(d,Math.abs(G.angDiff(P.dir,other.dir)));
      return {ok:true,why:[],src:'prev',trust:other?'confirmed':'single',kn:P.kn,dir:P.dir,dirErr:r1(d),ageMin:r1(P.age),n:L.length,seq:P.seq,mode:g.mode,calcV:CFG.calcV}; }
    /* μέσα στο πέρασμα: με το ΖΩΝΤΑΝΟ «σταθερό» ντριφτ, πόσο πλάγια από τον στόχο θα περάσει η βάρκα. Η αφετηρία δεν αλλάζει· αποφασίζει ο ψαράς. */
    function passCheck(g,p){ var no=function(w){ return {ok:false,why:[w],missM:null,errM:null,side:null,alongM:null,etaSec:null,passed:null,early:null,calcV:CFG.calcV}; };
      if(!S.lock) return no('no-lock'); if(!g||typeof g!=='object') return no('bad-input'); if(g.state==='none') return no('nofix'); if(!now(g)) return no('no-now');
      if(g.motor||!FREE[g.mode]) return no('mode');
      if(!ll(p)) return no('no-pos'); if(g.state!=='stable'||!G.num(g.kn)||!G.num(g.dir)||!(g.kn>0)) return no('need-drift');
      var q=G.plane(p.lat,p.lon).toXY(S.lock.target.lat,S.lock.target.lon), off=G.offLine(0,0,g.dir,q.x,q.y);   /* ο στόχος ως προς τη γραμμή του ντριφτ από τη βάρκα */
      var u=S.cur, sec=u&&u.run&&u.run.last===g.t?u.run.sec:0, e=Math.min(90,c.sideErrK*(G.num(g.dirErr)&&g.dirErr>0?g.dirErr:0));
      /* errM: το missM έχει σφάλμα όσο και το ίδιο το μέγεθος (p90 12–14 m για αληθινά 15 m, 19–26 m στο πρώτο «σταθερό»)· το errM το καλύπτει στο
         ~80–94 % με καλό GPS και 62–82 % με κακό, ΟΧΙ 95 %. early = το «σταθερό» είναι ακόμη νεότερο από goodStableSec: η οθόνη δεν το δείχνει ως βέβαιο */
      return {ok:true,why:[],missM:Math.round(Math.abs(off.cross)),errM:Math.round(Math.abs(off.along)*Math.sin(e*D2R)+c.passAccM),side:off.cross>=0?'right':'left',alongM:Math.round(off.along),
        etaSec:off.along>0?Math.round(off.along/G.ms(g.kn)):0,passed:off.along<0,early:sec<c.goodStableSec,calcV:CFG.calcV}; }
    function dump(){ return copy(S); }
    function meas(m){ return !!m&&G.num(m.kn)&&m.kn>0&&G.num(m.dir)&&G.num(m.dirErr)&&G.num(m.t)&&G.num(m.sec)&&(m.pos==null||ll(m.pos)); }
    function clean(x){ if(!x||x.v!==1||typeof x.seq!=='number'||!Array.isArray(x.done)) return null;   /* ό,τι δεν έχει το σχήμα πετιέται, δεν σκάει αργότερα */
      x.done=x.done.filter(function(e){ return !!e&&typeof e.seq==='number'&&typeof e.mode==='string'&&meas(e.meas); });
      x.conf=null;   /* η υστέρηση της συμφωνίας δεν επιβιώνει από φόρτωμα */
      x.dis={since:null,last:null,latched:!!(x.dis&&x.dis.latched)};   /* ο μετρητής 15 s δεν επιβιώνει από κενό· το μάνδαλο ναι */
      if(x.cur){ if(typeof x.cur.seq!=='number'||typeof x.cur.mode!=='string'||!G.num(x.cur.lastT)) x.cur=null; else { x.cur.run=null; if(!meas(x.cur.meas)) x.cur.meas=null; } } else x.cur=null;   /* ούτε το διάστημα «σταθερό» */
      if(!(x.lock&&ll(x.lock.target)&&G.num(x.lock.t)&&x.lock.start&&typeof x.lock.start.ok==='boolean')) x.lock=null;
      x.prev=x.prev?clean(x.prev):null; if(x.prev) x.prev.prev=null; return x; }
    function load(j){ var x=null; try{ x=clean(typeof j==='string'?JSON.parse(j):copy(j)); }catch(e){ x=null; } if(!x) return false; S=x; return true; }
    return {note:note,next:next,undo:undo,pick:function(g,p){ return pick(g,p,false); },passCheck:passCheck,lock:function(){ return copy(S.lock); },list:function(){ return copy(S.done); },seq:function(){ return S.seq; },dump:dump,load:load}; }
  function pickDrift(log,g,p){ return log&&typeof log.pick==='function'?log.pick(g,p):{ok:false,why:['bad-input'],src:null,trust:null,kn:null,dir:null,dirErr:null,ageMin:null,n:0,seq:null,mode:null,calcV:CFG.calcV}; }

  /* ---------- 5. αφετηρία ---------- */
  function noStart(w,inp){ return {ok:false,why:[w],m:null,requiredM:null,limited:null,shortfallM:null,waitSec:null,waitLeftSec:null,confirm:null,toTargetSec:null,brg:null,sideM:null,ageMin:null,label:null,warn:[],calcV:CFG.calcV,in:inp}; }
  /* o: {drift: αποτέλεσμα του pickDrift, sinkSec, sinkHiSec? (το πάνω άκρο του χρόνου βύθισης)}. Με trust 'confirmed' αναμονή waitConfSec· αλλιώς
     μακριά αναμονή, ώστε ο εκτιμητής να ξαναγίνει «σταθερός» ΠΡΙΝ από τον στόχο.
     confirm = θα ξαναελεγχθεί το ντριφτ μέσα στο πέρασμα;  'done' ήδη επιβεβαιωμένο (ΔΕΝ ξαναελέγχεται πριν από τον στόχο) · 'likely' χωρά όλη η
     αναμονή (το «σταθερό» έρχεται πριν από τη ρίψη στο 85–100 % με καλό GPS, 70–80 % με κακό) · 'maybe' (μένει λιγότερη, αλλά τουλάχιστον recheckMinSec: 27–74 %) · 'none' (κάτω από recheckMinSec: 0–17 %).
     Μετρά ως τη στιγμή της ΡΙΨΗΣ, όχι ως τον στόχο: στα 0,3 kn το «σταθερό» έρχεται πριν από τη ρίψη στο ~30 %, πριν από τον στόχο στο 56–79 %.
     warn: 'no-bottom' δεν πατώνεις πριν από τον στόχο (shortfallM) · 'bottom-tight' πατώνεις μόνο αν η βύθιση δεν αργήσει · 'capped-max' το όριο
     των 150 m έκοψε την αναμονή · 'maybe-no-recheck' / 'no-recheck' ίσως / δεν θα ξαναελεγχθεί το ντριφτ πριν από τη ΡΙΨΗ. */
  function start(o){ o=o||{}; var d=o.drift, inp={kn:d&&d.ok?d.kn:null,dir:d&&d.ok?d.dir:null,dirErr:d&&d.ok?d.dirErr:null,src:d&&d.ok?d.src:null,trust:d&&d.ok?d.trust:null,sinkSec:G.num(o.sinkSec)?o.sinkSec:null};
    if(!d||!d.ok) return noStart(d&&d.why&&d.why[0]||'need-drift',inp);
    if(!pos(o.sinkSec)||!G.num(d.kn)||!G.num(d.dir)) return noStart('bad-input',inp);
    if(!(d.kn>0)||d.kn<c.minKn) return noStart('slow',inp);
    var v=G.ms(d.kn), conf=d.trust==='confirmed', T=conf?c.waitConfSec:c.waitBaseSec+Math.max(c.waitFloorSec,c.waitDistM/v);
    var need=v*(o.sinkSec+c.startPadSec)+c.startPadM, req=v*(T+o.sinkSec+c.startPadSec)+c.startPadM, m=req, lim=null, warn=[];
    if(m>c.startMaxM){ m=c.startMaxM; lim='max'; }
    if(!conf&&(m-c.startPadM)/v>c.firstMaxSec){ m=v*c.firstMaxSec+c.startPadM; lim='time'; }   /* χωρίς επιβεβαίωση: το πολύ firstMaxSec ως τον στόχο */
    if(m<c.startMinM){ m=c.startMinM; lim='min'; }
    var left=Math.max(0,(m-c.startPadM)/v-o.sinkSec-c.startPadSec), short=need>m+1e-9?need-m:0, cf;
    if(short>0) warn.push('no-bottom');
    else if(pos(o.sinkHiSec)&&v*(o.sinkHiSec+c.startPadSec)+c.startPadM>m+1e-9) warn.push('bottom-tight');
    if(lim==='max'&&req>m+1e-9) warn.push('capped-max');
    if(conf) cf='done'; else if(left+1e-9>=T) cf='likely';
    else if(left>=c.recheckMinSec){ cf='maybe'; warn.push('maybe-no-recheck'); }   /* κάτω από recheckMinSec ο εκτιμητής δεν προλαβαίνει ποτέ (30 s ηρεμία + παράθυρο 90 s) */
    else { cf='none'; warn.push('no-recheck'); }
    var e=Math.min(90,c.sideErrK*(G.num(d.dirErr)&&d.dirErr>0?d.dirErr:0));
    return {ok:true,why:[],m:r1(m),requiredM:r1(req),limited:lim,shortfallM:r1(short),waitSec:Math.round(T),waitLeftSec:Math.round(left),confirm:cf,
      toTargetSec:Math.round((m-c.startPadM)/v),brg:G.norm360(d.dir+180),sideM:Math.round(m*Math.sin(e*D2R)),   /* πλάγια αβεβαιότητα: περίπου 85–95 % των περιπτώσεων, ΟΧΙ 95 % */
      ageMin:G.num(d.ageMin)?d.ageMin:0,label:conf?d.src:(d.n<=1?'first-est':'unconfirmed'),warn:warn,calcV:CFG.calcV,in:inp}; }

  /* ---------- 7. «ρίξε τώρα» ---------- */
  /* o: {rig, depthM, meas, drift?}. Γυρίζει ΜΟΝΟ χρόνο βύθισης. Το πεδίο leadM υπάρχει μόνο με leadOn και ζωντανό «σταθερό» ντριφτ, πάντα unverified. */
  function dropNow(o){ o=o||{}; var s=sink(o), out={ok:s.ok,why:s.why.slice(),sinkSec:s.sec,lo:s.lo,hi:s.hi,src:s.src,n:s.n,kindOnly:s.kindOnly,calcV:CFG.calcV};   /* kindOnly: «ανά είδος, μέτρησε τη δική σου» */
    if(c.leadOn&&s.ok&&o.drift&&o.drift.ok&&o.drift.src==='live'&&G.num(o.drift.kn)){ out.leadM=Math.round(G.ms(o.drift.kn)*s.sec); out.unverified=true; }
    return out; }
  var cc={}; for(k in c) cc[k]=c[k];
  return {cfg:cc,rigKey:rigKey,sink:sink,driftLog:driftLog,pickDrift:pickDrift,tempArrow:tempArrow,start:start,dropNow:dropNow};
}
return {make:make};
});
