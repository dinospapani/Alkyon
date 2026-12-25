/* Alkyon · Τομή βυθού v3 · sectui: η πρώτη οθόνη «Ντριφτ». Κλάδος m-sect-drift-b1b (Dinos 25/12/2026 06:06 «συνέχισε χωρίς το ναι μου», 07:32 «Όπως το προτείνατε»).
   ΜΟΝΟ για διαχειριστή (ανοίγει από τη μπάρα καταγραφής στιγμάτων). Τίποτα εδώ δεν έχει δοκιμαστεί σε κινητό ή στη θάλασσα· όλοι οι αριθμοί ντριφτ είναι υποθέσεις (sectcfg).
   Τι κάνει: δείχνει προς τα πού και πόσο γρήγορα παρασύρεται η βάρκα (εκτιμητής sectdrift, μόνο από θέσεις) και γράφει ένα συμβάν σε κάθε πάτημα
   (sectev πάνω σε IndexedDB μέσω sectdb): Έριξα, Πάτωσε, Τσιμπιά, Ψάρι πάνω, Ανέβασα άδειο, και στο «Άλλα»: Δεν πάτωσε, Έχασα, Σκάλωσε. Τα συμβάντα μένουν ΜΟΝΟ στο κινητό.
   Κανόνες (σχέδιο v3, κανόνας 5, 25/12):
   - Τα κουμπιά δεν αλλάζουν ποτέ θέση. Πορτοκαλί μόνο στο επόμενο αναμενόμενο: Έριξα → Πάτωσε → κανένα, ώσπου συμβάν που κλείνει τη ριξιά να το γυρίσει στο «Έριξα».
   - ✓ μόνο ΑΦΟΥ η αποθήκη επιβεβαιώσει την εγγραφή· αλλιώς κόκκινο «Δεν αποθηκεύτηκε».
   - Χωρίς GPS τα κουμπιά δουλεύουν: το συμβάν γράφεται χωρίς θέση. Ποτέ παλιά θέση σαν τωρινή.
   - Με «Μοτέρ ON» (ή τρόπο άγκυρα / με ταχύτητα) δεν δείχνεται ντριφτ: αυτό που μετριέται δεν είναι ντριφτ. Η θέση των συμβάντων γράφεται κανονικά.
   - Ένα στιγμιότυπο γράφει τη φορά («ανοιχτή αλλού»). Η συνεδρία (εκτιμητής, ριξιές) ζει έξω από την οθόνη: τηλεφώνημα ή παρασκήνιο δεν τη χάνουν.
   - ΕΝΑ GPS για όλη την Τομή: τα στίγματα έρχονται από το B.sectRec.onFix.
   Χρόνος συμβάντος: χρόνος GPS του τελευταίου στίγματος + ρολόι τοίχου από τότε· η βάση αυτή ακυρώνεται όταν η εφαρμογή πάει στο παρασκήνιο. Χωρίς κανένα στίγμα: ρολόι τοίχου, χωρίς θέση.
   ΔΕΝ έχει ακόμη (επόμενα κομμάτια): βάθος με το χέρι, αρματωσιά, καλάμια, «Αντίγραφο σε αρχείο», χάρτης και τομή, ακολουθία ρίψης, «όπως το προηγούμενο ντριφτ» (sectcalc),
   εφεδρεία όταν ο browser δεν έχει κλειδώματα (τότε η οθόνη ΔΕΝ γράφει συμβάντα και το λέει). Μετά από επαναφόρτωση ο εκτιμητής ξαναρχίζει από «Υπολογίζω». */
(function(root){ 'use strict';
var B=root.AK; if(!B||!B.h) return; var T=B.T, h=B.h;
var DEPS=['sectgeo.js','sectcfg.js','sectrack.js','sectdrift.js','sectdb.js','sectev.js','sectgrid.js','sectzone.js','sectcalc.js','castsim.js','secthab.js','sectpic.js'], testLoad=null, testHab=null;
var KIND={drop:['Έριξα','Dropped'],bottom:['Πάτωσε','Hit bottom'],bite:['Τσιμπιά','Bite'],fish:['Ψάρι πάνω','Fish landed'],up:['Ανέβασα άδειο','Up empty'],nobottom:['Δεν πάτωσε','No bottom'],lost:['Έχασα','Lost it'],snag:['Σκάλωσε','Snagged']};
var MODES=[['free','Ελεύθερο ντριφτ','Free drift'],['drogue','Πλωτή άγκυρα','Drift sock'],['anchor','Άγκυρα','Anchored'],['gear','Με ταχύτητα (μηχανή)','In gear']];
var DIRS=[['Β','N'],['ΒΑ','NE'],['Α','E'],['ΝΑ','SE'],['Ν','S'],['ΝΔ','SW'],['Δ','W'],['ΒΔ','NW']];
var RIGS=[['slow','Slow jig','Slow jig'],['jig','Jig','Jig'],['inchiku','Inchiku','Inchiku'],['kabura','Tai rubber','Tai rubber'],['bait','Δόλωμα με βαρίδι','Bait and sinker']];
var HOLD_MS=1000, UNDO_MS=180000, Z_MS=300000, Z_M=60, Z_NOPOS_MS=90000, RIGKEY='alkyon-sect-rig', ZONEKEY='alkyon-sect-zone', CAST={slow:'slow',jig:'jig',inchiku:'inch',kabura:'tai',bait:'sinker'},   /* είδος αρματωσιάς → γραμμή του πίνακα βύθισης (castsim)· το «δόλωμα» μετρά ως βαρίδι: υπόθεση */
    ses=null, el=null, tick=null, more=false, sheet='';   /* sheet: '', 'mode', 'z', 'rig', 'bk' */
function L(a){ return T(a[0],a[1]); }
function uid(){ try{ var s=B.cloud&&B.cloud.session&&B.cloud.session(); return s&&s.uid||''; }catch(e){ return ''; } }
function wall(){ return Date.now(); }
function hm(t){ var d=new Date(t); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function dur(ms){ var s=Math.max(0,Math.round(ms/1000)); return Math.floor(s/60)+':'+('0'+s%60).slice(-2); }
function dirName(d){ return L(DIRS[Math.round(d/45)%8]); }
function round10(d){ return (Math.round(d/10)*10)%360; }
/* χρόνος στην κλίμακα των στιγμάτων· null όταν δεν υπάρχει έγκυρη βάση */
function gpsNow(){ var f=ses&&ses.fix; return f?f.t+(wall()-f.wall):null; }
function beep(f,sec,vol){ try{ if(navigator.vibrate&&!sec) navigator.vibrate(40); var C=root.AudioContext||root.webkitAudioContext; if(!C) return; var a=beep.c||(beep.c=new C()); if(a.state==='suspended') a.resume(); var o=a.createOscillator(), g=a.createGain(); o.frequency.value=f||880; g.gain.value=vol||0.25; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime+(sec||0.12)); }catch(e){} }
function css(){ if(document.getElementById('sxCss')) return; var s=document.createElement('style'); s.id='sxCss';
  /* m-sect-look: εμφάνιση του mockup v21. Τα χρώματα είναι του σκούρου θέματος της εφαρμογής (app.css), μέσα στην οθόνη πάντα σκούρα εκτός αν ο χρήστης διαλέξει «Ήλιος» */
  s.textContent='.sx{--bg:#06171F;--surface:#0D2A36;--surface-2:#123545;--ink:#E6F1F2;--ink-2:#A9C0C8;--line:#5E8EA1;--accent:#FF7A4D;--accent-ink:#1A0A04;--good-bg:#103A2A;--good-tx:#7BE5B2;--fair-bg:#3A2E10;--fair-tx:#FFD774;--poor-bg:#4A1D16;--poor-tx:#FFC2B5;--go-bg:#E6F1F2;--go-tx:#06171F;position:fixed;inset:0;z-index:195;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;font:500 15px/1.25 var(--font,system-ui);padding-top:env(safe-area-inset-top,0px)}'+
  '.sx.sun{--bg:#FFFFFF;--surface:#FFFFFF;--surface-2:#EEF6FA;--ink:#000000;--ink-2:#1A1A1A;--line:#000000;--accent:#B83300;--accent-ink:#FFFFFF;--good-bg:#CDEFD9;--good-tx:#004D21;--fair-bg:#FFE7A8;--fair-tx:#5C3200;--poor-bg:#FFD3CC;--poor-tx:#7d1d10;--go-bg:#000000;--go-tx:#FFFFFF}'+
  '.sx button{font:700 15px var(--font,system-ui);color:var(--ink);border:1.5px solid var(--line);background:var(--surface-2);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 6px;line-height:1.1;touch-action:manipulation;-webkit-tap-highlight-color:transparent;min-width:0}'+
  '.sx .sxtop{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:6px}'+
  '.sx .sxhd{height:52px;padding:4px 10px 0;display:flex;align-items:center;gap:6px;flex:none;background:var(--surface)}.sx .sxtt{flex:1;min-width:0;display:flex;flex-direction:column}.sx .sxtt b{font-size:17px;white-space:nowrap}.sx .sxtt small{font-size:13px;color:var(--ink-2);font-variant-numeric:tabular-nums}.sx .sxhd button{height:44px}.sx .sxhd small{font-weight:600;font-size:11px}.sx .sxhd .sxsun{width:58px;font-size:14px}'+
  '.sx .sxans{display:flex;gap:8px;padding:0 10px;flex:none}.sx .sxzn{flex:1;min-height:72px;align-items:flex-start;justify-content:center;gap:3px;border:0;border-radius:12px;background:transparent;padding:4px 8px;text-align:left;overflow:hidden}.sx .sxzn>*{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sx .sxzn .sxst{font-size:13px;font-weight:600;color:var(--ink-2)}.sx .sxzn .sxbig{font-size:22px;font-weight:800;line-height:1.1}.sx .sxzn .sxbig.sm{font-size:18px}.sx .sxzn.go .sxbig{font-size:26px}.sx .sxzn .sxl2{font-size:13px;font-weight:700;color:var(--ink)}'+
  '.sx .sxzn.go{background:var(--go-bg);color:var(--go-tx)}.sx .sxzn.in{background:var(--good-bg);color:var(--good-tx)}.sx .sxzn.warn{background:var(--fair-bg);color:var(--fair-tx)}.sx .sxzn.bad{background:var(--poor-bg);color:var(--poor-tx)}.sx .sxzn:is(.go,.in,.warn,.bad) :is(.sxst,.sxl2){color:inherit}'+
  '.sx .sxmot{width:86px;flex:none;font-size:12px}.sx .sxmot b{font-size:18px}.sx .sxon{background:var(--ink);color:var(--bg);border-color:var(--ink)}'+
  '.sx .sxpic{position:relative;flex:1;min-height:180px;overflow:hidden}.sx .sxpic canvas{position:absolute;inset:0;width:100%;height:100%}.sx .sxpic button{position:absolute;right:3px;top:4px;width:48px;height:48px;font-size:16px;background:var(--bg)}.sx .sxpic button small{font-size:11px;font-weight:700}'+
  '.sx .sxthree{display:grid;grid-template-columns:1.12fr 1fr 82px;gap:8px;padding:0 10px;flex:none}.sx .sxcell{height:48px;align-items:flex-start;padding:0 9px;overflow:hidden}.sx .sxcell small{font-size:11px;color:var(--ink-2);font-weight:700;white-space:nowrap}.sx .sxcell b{font-size:16px;white-space:nowrap}.sx .sxcell.old{background:var(--fair-bg)}.sx .sxcell.old b,.sx .sxcell.old small{color:var(--fair-tx)}'+
  '.sx .sxlast{min-height:44px;flex:none;display:flex;align-items:center;gap:8px;padding:0 10px 5px;font-weight:700;font-size:14px;line-height:1.15}.sx .sxlast span{flex:1;min-width:0}.sx .sxlast.err{background:var(--poor-bg);color:var(--poor-tx)}.sx .sxlast button{height:44px;font-size:14px}.sx .sxun{width:104px;flex-direction:row}.sx .sxmore{width:72px}.sx .off{opacity:.45}'+
  '.sx .sxbot{flex:none;padding:8px 10px calc(12px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;border-top:1.5px solid var(--line);background:var(--surface)}'+
  '.sx .sxr3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.sx .sxr3 button{height:58px;font-size:17px}.sx .sxgo2{display:grid;grid-template-columns:1fr 2fr;gap:10px}.sx .sxgo2 button{height:72px;font-size:16px}.sx .sxgo2 .sxmain{font-size:26px;font-weight:800}'+
  '.sx .sxr2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.sx .sxr2 button{height:64px;font-size:18px}'+
  '.sx button{margin:0}.sx .next{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.sx .wait{opacity:.6}.sx .done{background:#145C3A;border-color:#145C3A;color:#fff}.sx .fail{background:#7d1d10;border-color:#7d1d10;color:#fff}'+
  '.sx .sxback{position:absolute;inset:0;background:rgba(3,10,14,.6);z-index:1}.sx .sxnum{font-size:44px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums}.sx .sxr4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.sx .sxwarn{font-size:15px;font-weight:600;line-height:1.35}.sx .sxrow{display:flex;gap:8px;align-items:center;font-weight:700}.sx .sxrow button{flex:1;min-height:56px}'+
  '.sx .sxzv{font-size:22px;font-weight:800;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:-6px}.sx .sxzv small{font-size:14px;font-weight:700;color:var(--ink-2)}.sx .sxsheet .dark{background:var(--ink);border-color:var(--ink);color:var(--bg)}'+
  '.sx .sxsheet{position:absolute;left:0;right:0;bottom:0;max-height:100%;overflow:auto;background:var(--surface);border-top:1.5px solid var(--line);border-radius:16px 16px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;z-index:2}.sx .sxsheet button{min-height:58px;font-size:17px}.sx .sxsheet .sel{background:var(--ink);color:var(--bg)}.sx .sxinfo{font-size:12px;color:var(--ink-2);font-weight:600}';
  document.head.appendChild(s); }

/* Βάθος χάρτη (m-sect-drift-b2a): ο ίδιος φορτωτής με την παλιά Τομή (EMODnet + πακέτα ΤΚΧ / δορυφόρου / Copernicus όπου υπάρχουν), μέσα από το sectgrid
   που ακολουθεί τη βάρκα. ΔΕΝ δοκιμάστηκε με πραγματικό δίκτυο (στα tests μπαίνει ψεύτικος φορτωτής). Αποτυχία ή «χωρίς κάλυψη» = καμία τιμή, ποτέ 0. */
function keepRaw(g){ if(g&&g.blank&&g.land) g.land=null;   /* πλέγμα μόνο από πακέτα (χωρίς EMODnet από κάτω): όπου το πακέτο δεν έχει τιμή ΔΕΝ ξέρουμε αν είναι στεριά· το depthbest το σημαδεύει «στεριά», εδώ γίνεται «χωρίς κάλυψη» (βρέθηκε με τον πραγματικό φορτωτή 25/12) */
  if(ses&&g&&g.data) ses.rawG=g; return g; }
function loadDepth(b){ return loadDepth0(b).then(keepRaw); }
function loadDepth0(b){ if(testLoad) return Promise.resolve().then(function(){ return testLoad(b); });
  /* ΓΝΩΣΤΟ ΟΡΙΟ (έλεγχος 25/12): το bathy-lines.js ορίζει το AlkyonBathy (EMODnet) μόνο όταν υπάρχει ανοιχτός χάρτης. Αν ο Χάρτης δεν άνοιξε σε αυτή τη συνεδρία, εδώ υπάρχουν
     μόνο τα πακέτα (ΤΚΧ / δορυφόρος / Copernicus), όπου έχουν κάλυψη. Δεν φορτώνουμε εμείς το bathy-lines.js ούτε το sea-tools.js: τρέχουν ήδη αλλού και δεύτερη εκτέλεση διπλασιάζει ακροατές. */
  var need=B.depthBest?Promise.resolve():B.loadScripts(['depthbest.js']).catch(function(){});
  return need.then(function(){ var DBs=B.depthBest, PG=function(){ return DBs&&DBs.packGrid?DBs.packGrid(b).catch(function(){ return null; }):Promise.reject(new Error('no-depthbest')); };   /* χωρίς το depthbest.js δεν ξέρουμε αν υπάρχει κάλυψη: αποτυχία («χωρίς σήμα»), όχι «χωρίς κάλυψη» */
    if(!root.AlkyonBathy||(B.inEmod&&!B.inEmod(b.lat,b.lon))) return PG();
    return Promise.resolve().then(function(){ return root.AlkyonBathy.fetchGrid(b,1/960); }).then(function(g){ if(!g) return PG(); return DBs&&(DBs.on()||(DBs.any&&DBs.any()))?DBs.improve(b,g):g; }).catch(function(){ return PG(); }); }); }
function mono(){ return root.performance&&performance.now?performance.now():wall(); }
/* βάθος χάρτη κάτω από τη βάρκα ΤΩΡΑ: μόνο με φρέσκο στίγμα. {z, resM} ή {why} */
function chartZ(){ if(!ses||!ses.grid||!ses.fix||wall()-ses.fix.wall>10000) return {why:'nofix'};   /* στίγμα πάνω από 10 s παλιό: η βάρκα μπορεί να έφυγε, δεν λέμε «κάτω σου» */
  var f=ses.trk.last&&ses.trk.last(); if(!f) return {why:'nofix'}; var r=ses.grid.at(f.lat,f.lon); return r.ok?{z:r.z,resM:r.resM}:{why:r.why[0]||'no-grid'}; }
/* πλέγμα πάνω από ~60 m δεν δείχνει ξέρα 50 m: ο αριθμός στρογγυλεύεται στα 10 και γράφει «περίπου» */
function chartTxt(c){ return c.resM>60?T('περίπου ','about ')+Math.round(c.z/10)*10+' m':'~'+Math.round(c.z)+' m'; }

/* ---------- χάρτης από πάνω και τομή από το πλάι (m-sect-drift-b2b) ----------
   Και τα δύο από το ΙΔΙΟ πλέγμα βάθους (καμία νέα λήψη), σε έναν καμβά με διακόπτη «Χάρτης | Τομή».
   Τομή: κατά μήκος της κατεύθυνσης του ντριφτ, «ΕΣΥ» στο 1/3 από αριστερά (αριστερά = από εκεί που ήρθες, δεξιά = εκεί που πας). Χωρίς σταθερό ντριφτ δεν σχεδιάζεται
   τομή (δεν ξέρουμε προς τα πού): μένει μόνο το μήνυμα. Όπου το πλέγμα δεν έχει τιμή, κενό στη γραμμή του βυθού, ποτέ παρεμβολή πάνω από κενό.
   Ο βυθός της τομής είναι ΠΑΝΤΑ του χάρτη και το γράφει· το βάθος του βυθομέτρου φαίνεται μόνο στο κελί του, δεν μετακινεί την τομή.
   Χάρτης: βορράς πάνω, η βάρκα στο κέντρο, πιο σκούρο = πιο βαθιά, βέλος προς τα πού πάει το ντριφτ. Δεν είναι για ναυσιπλοΐα. */
var SEC_M=300, SEC_N=61;
function profile(lat,lon,dir){ var G=B.sectGeo, out=[], i; for(i=0;i<SEC_N;i++){ var d=-SEC_M/3+i*SEC_M/(SEC_N-1), p=G.dest(lat,lon,d>=0?dir:(dir+180)%360,Math.abs(d)), r=ses.grid.at(p.lat,p.lon); out.push({d:d,z:r.ok?r.z:null,why:r.ok?'':r.why[0],err:r.ok?errAt(p.lat,p.lon,r.z):null,k:r.ok?kindAt(p.lat,p.lon):null}); } return out; }
var STRIP_NX=44, STRIP_NY=16, MARK_M=600, THEMEKEY='alkyon-sect-theme';
/* θέμα: σκούρο όπως στο v21· «Ήλιος» με κουμπί (ή αν όλη η εφαρμογή είναι ήδη σε «Ήλιος»). Το θυμάται αυτό το κινητό. */
function theme(){ try{ var t=root.localStorage.getItem(THEMEKEY); if(t==='sun'||t==='dark') return t; }catch(e){} return document.documentElement.getAttribute('data-theme')==='sun'?'sun':'dark'; }
function setTheme(t){ try{ root.localStorage.setItem(THEMEKEY,t); }catch(e){} if(el) el.classList.toggle('sun',t==='sun'); draw(); }
/* τύπος βυθού γύρω από τη βάρκα: νέα λήψη όταν η βάρκα πλησιάσει την άκρη του κουτιού· αποτυχία → ξανά σε 60 s. Χωρίς απάντηση ο βυθός μένει ουδέτερος. */
function habTick(f){ if(!ses||!f||!B.sectHab||testHab===false) return; var H=ses.hab, n=mono(); if(ses.habBusy||(ses.habNext&&n<ses.habNext)) return; if(H&&!H.part&&B.sectGeo.dist(H.lat,H.lon,f.lat,f.lon)<H.half-320) return;
  var S0=ses; ses.habBusy=true; (testHab||B.sectHab.load)({lat:f.lat,lon:f.lon,half:900}).then(function(h2){ if(ses!==S0) return; S0.habBusy=false; if(h2){ S0.hab=h2; S0.habNext=h2.part?mono()+60000:0; } else S0.habNext=mono()+60000; },function(){ if(ses===S0){ S0.habBusy=false; S0.habNext=mono()+60000; } }); }
function kindAt(la,lo){ return ses.hab?(ses.hab.at?ses.hab.at(la,lo):B.sectHab.at(ses.hab,la,lo)):null; }
/* αβεβαιότητα βάθους ανά σημείο: από τον πίνακα του depthbest (err) όπου υπάρχει, αλλιώς 10 % (τουλάχιστον 1 m)· σε αδρό κελί 15 %. Υπόθεση, όχι μέτρηση. */
function errAt(la,lo,z){ var g=ses.rawG; if(g&&g.err&&g.src){ var i=Math.floor((lo-g.x0)/g.dx), j=Math.floor((la-g.y0)/g.dy); if(i>=0&&j>=0&&i<g.w&&j<g.h){ var e=g.err[j*g.w+i]; if(e>0) return e; } } return Math.max(1,z*0.1*(chartZ().resM>60?1.5:1)); }
/* χάρτης-λωρίδα: άξονας x προς turn μοίρες (Τομή → = κατεύθυνση ντριφτ, Βορράς ↑ = ανατολή δεξιά), ίδια κλίμακα με την τομή από κάτω */
/* vx0..vx1 και yc ± vh = τι φαίνεται· το πλέγμα πιάνει PAD m παραπάνω, ώστε με μετακίνηση κάτω από 3,5 m (θόρυβος GPS) να ΜΕΤΑΤΟΠΙΖΕΤΑΙ η ίδια εικόνα αντί να ξαναζωγραφίζεται (μπαταρία) */
function strip(f,dirX,x0,x1,yc,hM){ var G=B.sectGeo, PAD=6, key=[x0.toFixed(1),x1.toFixed(1),yc.toFixed(1),hM.toFixed(1),ses.gridSt&&ses.gridSt.n,ses.gridSt&&ses.gridSt.resM].join('|'), o=ses.stripC, v=[], i, j, q0, X0=x0-PAD, X1=x1+PAD, HM=hM+PAD;
  if(!(o&&o.k0===key&&Math.abs(((dirX-o.dirX+540)%360)-180)<2&&G.dist(o.lat,o.lon,f.lat,f.lon)<3.5)){
    for(j=0;j<STRIP_NY;j++) for(i=0;i<STRIP_NX;i++){ var x=X0+(i+0.5)*(X1-X0)/STRIP_NX, y=yc+HM-(j+0.5)*2*HM/STRIP_NY, p=G.dest(f.lat,f.lon,(x>=0?dirX:dirX+180)%360,Math.abs(x)), q=G.dest(p.lat,p.lon,(y>=0?dirX+270:dirX+90)%360,Math.abs(y)), r=ses.grid?ses.grid.at(q.lat,q.lon):{ok:false,why:['no-grid']}; v.push(r.ok?r.z:(r.why[0]==='land'?-1:null)); }
    ses.stripN=(ses.stripN||0)+1; o=ses.stripC={k0:key,key:ses.stripN+'|'+key,lat:f.lat,lon:f.lon,dirX:dirX,nx:STRIP_NX,ny:STRIP_NY,v:v,x0:X0,x1:X1,hM:HM,yc:yc,vx0:x0,vx1:x1,vh:hM,turn:((dirX-90)%360+360)%360}; }
  q0=rel(f,o.lat,o.lon,o.dirX); o.ax=q0.x; o.ay=q0.y; return o; }
function rel(f,la,lo,dirX){ var G=B.sectGeo, d=G.dist(f.lat,f.lon,la,lo), a=(G.bearing(f.lat,f.lon,la,lo)-dirX)*Math.PI/180; return {x:d*Math.cos(a),y:-d*Math.sin(a)}; }
var BED={sand:['άμμος','sand'],cymo:['άμμος με κυμοδόκεα','sand with Cymodocea'],posi:['ποσειδωνία','Posidonia'],rock:['βράχια','rock'],other:['άλλος βυθός','other seabed']};
function bedText(P){ var seen=[]; P.forEach(function(p){ if(p.k&&BED[p.k]&&seen.indexOf(p.k)<0) seen.push(p.k); }); return T('Ενδεικτικό · ','Illustration · ')+(seen.length?seen.slice(0,3).map(function(k){ return L(BED[k]); }).join(', ')+(ses.hab&&ses.hab.src?T(': χάρτης ',': map ')+T(ses.hab.src,ses.hab.srcEn||ses.hab.src):''):T('άγνωστος τύπος βυθού','seabed type unknown')); }
/* η ζώνη μπροστά περνά πριν προλάβει να πατώσει το τεχνητό; (ίδιο όριο 2,1 × βύθιση με το «ΡΙΞΕ»)· άγνωστη αρματωσιά ή ζώνη ως το τέλος της τομής → όχι */
function narrow(P,zp,kn){ if(!ses.zone||zp.inM==null||!(kn>0)) return false; var e=null, i, s; for(i=0;i<P.length;i++){ if(P[i].d<zp.inM+1) continue; if(P[i].z==null||P[i].z<ses.zone.lo||P[i].z>ses.zone.hi){ e=P[i].d; break; } } if(e==null) return false; s=sinkSec((ses.zone.lo+ses.zone.hi)/2); return s!=null&&(e-zp.inM)/(kn*0.514444)<s*2.1; }
function drawPic(){ if(!ses||!ses.ui||!ses.ui.cv||!B.sectPic) return; var cv=ses.ui.cv, r=cv.getBoundingClientRect(), dpr=Math.min(3,root.devicePixelRatio||1), W=Math.round(r.width), H=Math.round(r.height); if(W<80||H<120) return;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); } var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
  var g=gpsNow(), fresh=ses.fix&&wall()-ses.fix.wall<=10000, f=ses.fix&&ses.trk.last&&ses.trk.last(), d=ses.est.get(g!=null?g:undefined), blocked=ses.motor||ses.mode==='anchor'||ses.mode==='gear', go=!!f&&g!=null&&fresh&&!blocked&&d.state==='stable'&&d.dir!=null, pw=W-B.sectPic.AX, sh=Math.round(Math.max(76,Math.min(128,H*0.33))), zp=ses.zp||{};
  var m={sun:theme()==='sun',T:T,zone:ses.zone,loading:!!(ses.gridSt&&ses.gridSt.loading),safe:pw>300?T('Βάθη χάρτη (~) · έλεγξε το βυθόμετρο · όχι για ναυσιπλοΐα','Chart depths (~) · check your sounder · not for navigation'):T('Βάθη χάρτη · όχι για ναυσιπλοΐα','Chart depths · not for navigation')}, x0=-SEC_M/3, x1=SEC_M*2/3;
  if(f){ var north=ses.north||!go, dx=north?90:d.dir, hM=sh/2/(pw/SEC_M), al=go?(Math.round(d.dir/15)*15-90)*Math.PI/180:null, sxx=north&&go?Math.cos(al)*SEC_M/4:0, yc=north&&go?-Math.sin(al)*hM*0.6:0, a0=north?-SEC_M/2+sxx:x0, a1=north?SEC_M/2+sxx:x1;   /* βορράς πάνω: η βάρκα μπαίνει αντίθετα από το ντριφτ, για να φαίνεται μπροστά */
    m.strip=strip(f,dx,a0,a1,yc,hM); dx=m.strip.dirX; m.boatX=0; m.old=!fresh;
    if(go){ m.dir=((d.dir-dx)%360+360)%360; m.cone=Math.max(6,2*(d.dirErr||0)); }
    m.path=(ses.path||[]).map(function(p){ var q=rel(f,p.lat,p.lon,dx); q.brk=!!p.brk; return q; }).concat([{x:0,y:0}]);
    m.marks=(ses.marks||[]).filter(function(k){ return B.sectGeo.dist(f.lat,f.lon,k.lat,k.lon)<MARK_M; }).map(function(k){ var q=rel(f,k.lat,k.lon,dx), o={x:q.x,y:q.y,z:k.z}; if(go){ var s2=rel(f,k.lat,k.lon,d.dir); o.d=s2.x; o.cr=s2.y; } return o; }); }
  if(go){ var P=prof(f,d.dir), sn=zState()==='ok'?ses.z.v:null, cz=chartZ(); if(P.some(function(p){ return p.z!=null; })){
      m.sec={P:P,d0:x0,d1:x1,kn:d.kn,inM:zp.inM!=null&&zp.cue!=='mismatch'?zp.inM:null,lab:zp.coarse?T('ζώνη περίπου εδώ','zone about here'):zp.cast||narrow(P,zp,d.kn)?T('ζώνη από εδώ','zone from here'):   /* στενή ζώνη που δεν προλαβαίνεις να πατώσεις: ποτέ «ρίξε εδώ», ίδιος κανόνας με το «ΡΙΞΕ» */ T('ρίξε εδώ','drop here'),from:T('από εδώ ήρθες','you came from here'),to:T('πας ','going ')+dirName(d.dir),bed:bedText(P),
        under:{z:sn!=null?sn:cz.z,own:sn!=null,txt:sn!=null?T('βυθόμετρο ','sounder ')+sn+' m':cz.z!=null?T('κάτω σου ','under you ')+chartTxt(cz):''}};
      ses.lastSec={m:m.sec,wall:wall()}; }
    else m.dim={t1:m.loading?T('Φορτώνω βάθη…','Loading depths…'):T('Δεν υπάρχει κάλυψη βυθού εδώ','No seabed cover here')}; }
  else { if(ses.lastSec&&wall()-ses.lastSec.wall<600000) m.sec=ses.lastSec.m;   /* τελευταία έγκυρη τομή, σκοτεινή: δεν ενημερώνεται */
    m.dim=!f||g==null||!fresh?{t1:T('Χωρίς στίγμα GPS','No GPS fix'),t2:m.sec?T('Η τομή δεν ενημερώνεται. Βλέπεις την τελευταία.','The section is not updating. This is the last one.'):''}:blocked?{t1:T('Με μοτέρ / άγκυρα δεν υπάρχει τομή ντριφτ','No drift section with motor / anchor'),t2:T('Η θέση και τα πατήματά σου γράφονται κανονικά.','Your position and taps are still saved.')}:{t1:T('Υπολογίζω ντριφτ…','Working out the drift…'),t2:T('Η τομή έρχεται μόλις σταθεροποιηθεί η πορεία.','The section comes once the course is steady.')}; }
  if(ses.ui.nbSet) ses.ui.nbSet(ses.north||!go); B.sectPic.loadImgs(paint); var o=B.sectPic.draw(c,W,H,m); ses.pic={kind:go&&o.sec?'sec':'msg',text:m.dim?m.dim.t1:'',n:o.sec&&!m.dim?o.sec.n:0,zmin:o.sec?o.sec.zmin:null,zmax:o.sec?o.sec.zmax:null,under:o.sec?o.sec.under:null,zone:go&&o.sec?o.sec.zone:null,map:o.strip,sec:o.sec,dim:!!m.dim};
  cv.setAttribute('aria-label',m.dim?m.dim.t1:T('Χάρτης από πάνω και τομή βυθού κατά μήκος του ντριφτ','Map from above and seabed section along the drift')+(ses.zone?T(' · ζώνη ',' · zone ')+ses.zone.lo+'–'+ses.zone.hi+' m':'')); }

/* αρματωσιά: θυμάται την τελευταία σε αυτό το κινητό (όχι συγχρονισμός)· βάθος με το χέρι: δεμένο με ώρα και θέση, παύει να ισχύει ως «κάτω σου» μετά από Z_MS ή Z_M μέτρα (χωρίς θέση για σύγκριση: Z_NOPOS_MS). Γράφεται ως zSrc 'sounder': είναι η ένδειξη του βυθομέτρου του. */
/* ---------- ζώνη στόχου βάθους και ακολουθία ρίψης (m-sect-drift-b2c· λογική στο sectzone.js) ----------
   Η ζώνη είναι δύο βάθη που βάζει ο ψαράς (π.χ. 55–65 m)· τη θυμάται αυτό το κινητό. Στην τομή φαίνεται ως λωρίδα και ο βυθός μέσα της τονίζεται· στον χάρτη τα κελιά της χρωματίζονται.
   Η γραμμή «ΖΩΝΗ» γράφει πότε να ρίξεις: χρόνος ώσπου η βάρκα να μπει στη ζώνη μείον τον χρόνο βύθισης της αρματωσιάς (πίνακας ανά είδος, εκτίμηση −15 / +40 %).
   Ο βυθός μπροστά είναι του ΧΑΡΤΗ· σε αδρό χάρτη (κελί πάνω από 60 m) δεν βγαίνει αντίστροφη μέτρηση, μόνο «περίπου». Δεν λέει πού θα πατώσει το τεχνητό. Τίποτα δεν δοκιμάστηκε στη θάλασσα. */
function loadZone(){ try{ return B.sectZone.clean(JSON.parse(root.localStorage.getItem(ZONEKEY)||'null')); }catch(e){ return null; } }
function setZone(z){ if(!ses) return; ses.zone=z?B.sectZone.clean(z):null; ses.zCue=''; ses.zShowK=null; ses.zBeep={}; ses.zOutT=null; ses.zGoT=null; ses.zHold=null; try{ if(ses.zone) root.localStorage.setItem(ZONEKEY,JSON.stringify(ses.zone)); else root.localStorage.removeItem(ZONEKEY); }catch(e){} }
function sinkSec(z){ if(!ses.rig||!CAST[ses.rig.kind]||!B.sectCalc) return null; if(!ses.calc) ses.calc=B.sectCalc.make({}); var r=ses.calc.sink({rig:{kind:CAST[ses.rig.kind],w:ses.rig.w},depthM:z}); return r.ok?r.sec:null; }
/* το κελί του χάρτη σε αυτό το σημείο είναι από λεπτή πηγή (ΤΚΧ ή δορυφόρος); Το depthbest πυκνώνει ΟΛΟ το πλέγμα όταν έχει έστω ένα τέτοιο κελί, άρα το μέγεθος κελιού μόνο του δεν αρκεί:
   κελί EMODnet (src 0) ή Copernicus (src 3) μέσα σε πυκνό πλέγμα μένει αδρό. Πλέγμα χωρίς πίνακα src κρίνεται μόνο από το μέγεθος του κελιού. */
function fineAt(lat,lon){ var g=ses&&ses.rawG; if(!g||!g.src) return true; var i=Math.floor((lon-g.x0)/g.dx), j=Math.floor((lat-g.y0)/g.dy); if(i<0||j<0||i>=g.w||j>=g.h) return false; var q=g.src[j*g.w+i]; return q===1||q===2; }
var ZHOLD_MS=20000, ZS_M=15, ZMIS=function(z){ return Math.max(5,z*0.1); };   /* για τη ζώνη το βυθόμετρο με το χέρι ισχύει μόνο ως 15 m από εκεί που δόθηκε· «διαφωνία» χάρτη–βυθομέτρου: πάνω από 5 m ή 10 % */
function zonePlan(){ if(!ses||!ses.zone||!B.sectZone) return {cue:''}; var g=gpsNow(), d=ses.est.get(g!=null?g:undefined), blocked=ses.motor||ses.mode==='anchor'||ses.mode==='gear', cz=chartZ(), f=ses.fix&&wall()-ses.fix.wall<=10000&&ses.trk.last&&ses.trk.last(),   /* στίγμα πάνω από 10 s παλιό = δεν ξέρουμε πού είσαι: καμία ένδειξη ζώνης, ούτε από το βυθόμετρο */
    snd=f&&zState()==='ok'&&(ses.z.lat==null||B.sectGeo.dist(ses.z.lat,ses.z.lon,f.lat,f.lon)<=ZS_M)?ses.z.v:null, under=snd!=null?snd:(f&&cz.z!=null?cz.z:null), ok=!blocked&&g!=null&&f&&d.state==='stable'&&d.dir!=null&&d.kn!=null&&ses.grid,
    ahead=ok?B.sectGeo.dest(f.lat,f.lon,d.dir,100):null, coarse=!(cz.z!=null&&cz.resM<=60&&fineAt(f.lat,f.lon)&&(!ahead||fineAt(ahead.lat,ahead.lon))), mismatch=snd!=null&&cz.z!=null&&Math.abs(snd-cz.z)>ZMIS(snd);
  var arg={zone:ses.zone,under:under,P:ok?prof(f,d.dir):null,kn:ok?d.kn:0,sink:sinkSec,coarse:coarse,blocked:blocked,mismatch:mismatch,prev:ses.zCue,hold:g!=null&&ses.zHold!=null&&g<ses.zHold&&g>ses.zHold-ZHOLD_MS}, r=B.sectZone.plan(arg);
  if(!coarse&&r.inM!=null&&ok){ var pin=B.sectGeo.dest(f.lat,f.lon,d.dir,r.inM); if(!fineAt(pin.lat,pin.lon)){ arg.coarse=coarse=true; r=B.sectZone.plan(arg); } }   /* και το σημείο εισόδου πρέπει να είναι σε λεπτό κελί, αλλιώς καμία αντίστροφη μέτρηση */ r.coarse=coarse; r.blocked=blocked; r.go=r.cue==='in'&&ses.next==='drop'&&!blocked&&!!f&&!(ses.zBeep&&ses.zBeep.off)&&(B.sectZone.inside(under,ses.zone)||arg.hold)&&!(r.tOut!=null&&!r.more&&r.sinkSec!=null&&r.tOut<r.sinkSec*2.1);   /* όχι «ΡΙΞΕ» στο περιθώριο έξω από τη ζώνη (πέρα από τα 20 s κρατήματος), ούτε όταν σε λίγο θα γράψει «Βγαίνεις» */   /* «ρίξε» μόνο με ζωντανό στίγμα και χωρίς μοτέρ / άγκυρα */ r.cast=ses.next!=='drop'; return r; }
function zoneTxt(r){ var Z=B.sectZone, U={min:T(' λεπ.',' min'),sec:T(' δευτ.',' s'),dec:T(',','.')}, m, fw=Math.round(SEC_M*2/3); if(!r||!r.cue) return T('βάλε βάθη','set depths');
  if(r.cue==='in'||r.cue==='leave'){ if(r.cue==='leave'&&!r.cast) return T('Βγαίνεις σε ','Leaving in ')+Z.tm(r.tOut,U); if(r.go) return T('ΡΙΞΕ · στη ζώνη','DROP · in zone');
    return r.unk?T('Μέσα · άγνωστο μετά','In zone · unknown next'):r.tOut==null?T('Μέσα στη ζώνη','In zone'):r.more?T('Μέσα · >','In zone · >')+Z.tm(r.tOut,U).replace('~',''):T('Μέσα · άλλα ','In zone · ')+Z.tm(r.tOut,U); }
  if(r.cue==='wait') return r.blocked?T('όχι με μοτέρ / άγκυρα','not with motor / anchor'):T('Δεν έχω ντριφτ ακόμη','No drift yet');
  if(r.cue==='mismatch') return T('Κοίτα το βυθόμετρο','Check your sounder');   /* ο χάρτης διαφωνεί με το βυθόμετρο: καμία πρόβλεψη από τον χάρτη */
  if(r.cue==='unknown') return T('Άγνωστος βυθός','Unknown seabed');
  if(r.cue==='far') return T('Καμία ζώνη σε ','No zone within ')+fw+' m';
  if(r.cue==='dist'){ if(r.coarse) return '~'+Math.max(50,Math.round(r.inM/50)*50)+T(' m · αδρός χάρτης',' m · coarse chart'); m=Math.max(10,Math.round(r.inM/10)*10); return T('απέχει ','')+m+T(' m · ',' m away · ')+Z.tm(r.tIn,U); }
  if(r.cue==='drop') return T('Ζώνη σε ','Zone in ')+Z.tm(r.tIn,U);
  if(r.cast) return T('Μάζεψε · ','Reel in · ')+Z.tm(r.tIn,U);   /* το τεχνητό είναι κάτω και η ζώνη πλησιάζει: μάζεψε για να ρίξεις στην είσοδο */
  if(r.cue==='reel') return T('Κοντά · ','Close · ')+Z.tm(r.tIn,U);
  return T('Περίμενε · ','Wait · ')+Z.tm(r.tIn,U); }   /* ΟΧΙ «ετοιμάσου»: όποιος ρίξει πριν από την είσοδο πατώνει πριν από τη ζώνη */
/* η τομή υπολογίζεται ΜΙΑ φορά σε κάθε χτύπο και τη μοιράζονται η ζώνη και το σχέδιο */
function prof(f,dir){ if(!ses.pf) ses.pf=profile(f.lat,f.lon,dir); return ses.pf; }
function loadRig(){ try{ var r=JSON.parse(root.localStorage.getItem(RIGKEY)||'null'); if(r&&typeof r.kind==='string'&&RIGS.some(function(x){ return x[0]===r.kind; })&&r.w>=1&&r.w<=3000) return {kind:r.kind,w:Math.round(r.w)}; }catch(e){} return null; }
function saveRig(){ try{ if(ses.rig) root.localStorage.setItem(RIGKEY,JSON.stringify(ses.rig)); else root.localStorage.removeItem(RIGKEY); }catch(e){} }
function rigShort(r){ return r.kind==='bait'?T('Δόλωμα','Bait'):rigName(r).split(' · ')[0]; }   /* στο στενό κελί: όνομα πάνω, γραμμάρια κάτω, τίποτα κομμένο */
function rigName(r){ var k=RIGS.filter(function(x){ return x[0]===r.kind; })[0]; return (k?T(k[1],k[2]):r.kind)+' · '+r.w+' g'; }
function zState(){ var z=ses&&ses.z; if(!z) return 'none'; var age=wall()-z.wall; if(age>Z_MS) return 'old'; var f=ses.fix&&ses.trk.last&&ses.trk.last();
  if(z.lat==null||!f) return age>Z_NOPOS_MS?'old':'ok';   /* χωρίς θέση για σύγκριση δεν ξέρουμε πόσο έφυγε η βάρκα: ισχύει μόνο για λίγο */
  return B.sectGeo.dist(z.lat,z.lon,f.lat,f.lon)>Z_M?'old':'ok'; }
function setZ(v){ if(!ses) return; if(v==null){ ses.z=null; return; } var f=ses.fix&&ses.trk.last&&ses.trk.last(); ses.z={v:Math.max(1,Math.min(1500,Math.round(v))),wall:wall(),lat:f?f.lat:null,lon:f?f.lon:null}; }

/* ---------- συνεδρία: ζει έξω από την οθόνη ---------- */
function onFix(p,e){ if(!ses) return; if(e){ ses.gpsErr=e.code===1?'deny':'err'; return; } if(!p||!p.coords) return; var c=p.coords, f={t:p.timestamp,lat:c.latitude,lon:c.longitude,acc:c.accuracy};
  ses.gpsErr=''; ses.acc=c.accuracy; var r=ses.est.push(f); ses.trk.push(f); if(r==='ok'||r===undefined){ ses.fix={t:p.timestamp,wall:wall()}; var lp=ses.path[ses.path.length-1]; if(!lp||B.sectGeo.dist(lp.lat,lp.lon,f.lat,f.lon)>=8){ ses.path.push({lat:f.lat,lon:f.lon,t:p.timestamp,brk:!!lp&&p.timestamp-lp.t>60000&&p.timestamp-(ses.lastFixT||0)>20000}); if(ses.path.length>120) ses.path.shift(); } ses.lastFixT=p.timestamp; habTick(f); }
  ses.ev.tick(p.timestamp,ses.trk).catch(function(){});
  if(ses.grid){ var d=ses.est.get(p.timestamp); ses.gridSt=ses.grid.update({lat:f.lat,lon:f.lon,kn:d.raw&&d.raw.kn!=null?d.raw.kn:0,now:mono()}); } }
function onVis(){ if(!ses) return; if(document.hidden){ var g0=gpsNow(); ses.fix=null; if(ses.ev) ses.ev.flush(g0,ses.trk).catch(function(){}); wake(false); } else { wake(true); relock(); paint(); } }   /* στο παρασκήνιο το ρολόι τοίχου δεν είναι βάση για χρόνο στίγματος */
function onHide(){ if(ses&&ses.lock){ ses.lock.release(); ses.lock=null; ses.locked=false; } }
function wake(on){ if(!ses) return; if(on&&!ses.wl&&navigator.wakeLock&&!document.hidden){ try{ navigator.wakeLock.request('screen').then(function(l){ if(!ses||!el){ try{ l.release(); }catch(e){} return; } ses.wl=l; l.addEventListener('release',function(){ if(ses&&ses.wl===l) ses.wl=null; }); }).catch(function(){}); }catch(e){} }
  if(!on&&ses.wl){ try{ ses.wl.release(); }catch(e){} ses.wl=null; } }
function relock(){ if(!ses||ses.lock||ses.locking) return Promise.resolve(); ses.locking=true;
  return B.sectDb.lock({locks:navigator.locks}).then(function(k){ if(!ses){ k.release(); return; } ses.locking=false; ses.weak=!!k.weak; ses.locked=!!k.ok&&!k.weak; ses.lock=k.ok?k:null; paint(); }); }   /* χωρίς κλειδώματα στον browser δεν ξέρουμε αν γράφει και άλλη καρτέλα: σε αμφιβολία δεν γράφουμε (κανόνας 5, 25/12) */
function begin(){ if(ses) return Promise.resolve(ses); var A=B, u=uid();
  var s={uid:u,est:A.sectDrift.estimator(),trk:A.sectTrack.tracker({}),fix:null,acc:null,gpsErr:'',motor:false,mode:'free',nD:1,d0:wall(),next:'drop',last:null,undoPrev:null,err:'',busy:'',locked:false,weak:false,lock:null,locking:false,wl:null,ready:false,dbErr:'',north:false,pic:null,path:[],marks:[],stripC:null,lastSec:null,hab:null,habBusy:false,habNext:0,z:null,rig:loadRig(),rod:0,bk:'',rs:null,zone:loadZone(),zCue:'',zBeep:{},zOutT:null,zGoT:null,zHold:null,zp:null,pf:null,rawG:null,hadBathy:!!root.AlkyonBathy};
  try{ s.db=A.sectDb.make({idb:root.indexedDB,timer:root.setTimeout.bind(root)}); }catch(e){ s.dbErr='noidb'; }
  if(s.db) s.ev=A.sectEv.make({store:s.db,uid:uid,sess:'d'+Math.floor(wall()/1000).toString(36),app:String(B.VERSION||root.ALKYON_VERSION||'').slice(0,24)});
  try{ s.grid=A.sectGrid.make({load:loadDepth}); }catch(e){ s.grid=null; }
  ses=s; s.unsub=B.sectRec.onFix(onFix); document.addEventListener('visibilitychange',onVis); root.addEventListener('pagehide',onHide);
  return relock().then(function(){ if(!s.ev) return s; return s.ev.open().then(function(o){ s.ready=!!o.ok; if(!o.ok) s.dbErr='open'; return s; }); }); }
function end(){ if(!ses) return; var s=ses; try{ s.unsub&&s.unsub(); }catch(e){} document.removeEventListener('visibilitychange',onVis); root.removeEventListener('pagehide',onHide); wake(false);
  if(s.ev) s.ev.flush(gpsNow(),s.trk).catch(function(){}).then(function(){ try{ s.db.close(); }catch(e){} }); if(s.lock) s.lock.release(); ses=null; }

/* ---------- ενέργειες ---------- */
function canWrite(){ return !!(ses&&ses.ready&&ses.locked&&uid()&&uid()===ses.uid); }
function nextAfter(kind,cur){ return kind==='drop'?'bottom':kind==='bottom'?'':kind==='bite'?cur:'drop'; }
function press(kind,btn){ if(!ses||ses.busy) return; if(!canWrite()){ ses.err=why(); paint(); return; }
  var g=gpsNow(), t=g!=null?g:wall(), d=ses.est.get(g!=null?g:undefined), dr={state:g!=null?d.state:'lost'}; if(g!=null&&d.kn!=null){ dr.kn=d.kn; dr.dir=d.dir; dr.dirErr=d.dirErr; dr.src='live'; }
  ses.busy=kind; if(btn) btn.classList.add('wait');
  function unwait(){ if(btn) btn.classList.remove('wait'); }
  var ev={kind:kind,t:t,mode:ses.mode==='free'&&ses.motor?'motor':ses.mode,motor:ses.motor,drift:dr}; if(zState()==='ok'){ ev.z=ses.z.v; ev.zSrc='sounder'; } else { var cz=chartZ(); if(cz.z!=null){ ev.z=cz.resM>60?Math.round(cz.z):Math.round(cz.z*10)/10; ev.zSrc='chart'; } } if(ses.rig) ev.rig={kind:ses.rig.kind,w:ses.rig.w}; if(ses.rod) ev.rod=ses.rod;
  if(ses.zone){ ev.zone={lo:ses.zone.lo,hi:ses.zone.hi}; if(ses.zp&&ses.zp.cue) ev.cue=ses.zp.cue; if(ses.zGoT!=null&&g!=null&&g>=ses.zGoT) ev.cueAgo=Math.round((g-ses.zGoT)/1000); }   /* για να συγκριθεί μετά: πότε είπε «ρίξε», πότε έριξες, πότε πάτωσε */
  ses.ev.add(ev,g!=null?{tracker:ses.trk}:{}).then(function(r){ unwait(); if(!ses) return; ses.busy='';
    if(!r||!r.ok){ ses.err=T('Δεν αποθηκεύτηκε: ','Not saved: ')+L(KIND[kind])+T(' · δοκίμασε ξανά',' · try again'); beep(220); flash(kind,'fail'); paint(); return; }
    ses.err=''; if(r.dup){ beep(880); flash(kind,'done'); return; }   /* διπλό πάτημα: το ίδιο συμβάν, τίποτα δεν αλλάζει */
    var was=more; ses.undoPrev={next:ses.next,last:ses.last}; ses.last={id:r.id,kind:kind,wall:wall(),pos:!!r.pos,stale:!!r.stale}; if((kind==='bite'||kind==='fish')&&r.pos&&!r.stale){ var lf=ses.trk.last&&ses.trk.last(); if(lf) ses.marks.push({id:r.id,lat:lf.lat,lon:lf.lon,z:ev.z!=null?ev.z:null}); } ses.next=nextAfter(kind,ses.next); more=false; beep(880); if(was) draw(); else paint(); flash(kind,'done'); },
    function(){ unwait(); if(!ses) return; ses.busy=''; ses.err=T('Δεν αποθηκεύτηκε: ','Not saved: ')+L(KIND[kind]); beep(220); paint(); }); }
function flash(kind,cls){ if(!el) return; var b=el.querySelector('[data-k="'+kind+'"]'); if(!b) return; b.classList.add(cls); setTimeout(function(){ if(b.isConnected) b.classList.remove(cls); },600); }
function undo(){ if(!ses||!ses.last||ses.busy||wall()-ses.last.wall>UNDO_MS) return; var g=gpsNow(), k=ses.last.kind; ses.busy='undo';
  ses.ev.undo(g!=null?g:wall()).then(function(ok){ if(!ses) return; ses.busy=''; if(ok){ var uid0=ses.last&&ses.last.id; ses.marks=ses.marks.filter(function(q){ return q.id!==uid0; }); ses.err=T('Αναιρέθηκε: ','Undone: ')+L(KIND[k]); if(ses.undoPrev){ ses.next=ses.undoPrev.next; ses.last=ses.undoPrev.last; } else ses.last=null; ses.undoPrev=null; beep(440); } else ses.err=T('Η αναίρεση δεν έγινε.','Undo failed.'); paint(); },function(){ if(ses){ ses.busy=''; ses.err=T('Η αναίρεση δεν έγινε.','Undo failed.'); paint(); } }); }
function setMotor(on){ if(!ses) return; ses.motor=on; var g=gpsNow(); ses.est.mark(on?'motor_on':'motor_off',g!=null?g:undefined); beep(on?660:520); paint(); }
function setMode(m){ if(!ses) return; ses.mode=ses.est.setMode(m); sheet=''; draw(); }
function newDrift(){ if(!ses) return; var g=gpsNow(); ses.est.mark('off',g!=null?g:undefined); ses.nD++; ses.path=[]; ses.lastSec=null; ses.zBeep={}; ses.zCue=''; ses.zShowK=null; ses.zOutT=null; ses.zGoT=null; ses.zHold=null; ses.d0=wall(); ses.next='drop'; ses.err=''; beep(990); paint(); }
/* Αντίγραφο σε αρχείο (Ε6.14): μόνο με ρητό πάτημα, μετά την προειδοποίηση. Ουδέτερο όνομα αρχείου· ο χρήστης διαλέγει πού θα σωθεί (φύλλο κοινοποίησης / αποθήκευσης του συστήματος). */
function backup(){ if(!ses||!ses.ev||ses.bk==='run') return; ses.bk='run'; ses.bkFile=null; draw();
  ses.ev.exportFull().then(function(x){ if(!ses) return; if(!x||!x.data){ ses.bk=T('Το αντίγραφο δεν έγινε.','Backup failed.'); draw(); return; }
    ses.bkFile={txt:JSON.stringify(x.data),n:x.data.n,t0:x.data.t0,t1:x.data.t1,miss:x.missed||0}; ses.bk=''; draw(); },function(){ if(ses){ ses.bk=T('Το αντίγραφο δεν έγινε.','Backup failed.'); draw(); } }); }
/* δεύτερο βήμα, με δικό του πάτημα (η κοινοποίηση αρχείου θέλει φρέσκο άγγιγμα): το κείμενο του αρχείου σβήνεται από τη μνήμη αμέσως μετά.
   Η εφαρμογή ξέρει μόνο ότι το αρχείο ΠΑΡΑΔΟΘΗΚΕ στο φύλλο του συστήματος, όχι ότι σώθηκε: γι' αυτό «Το αρχείο έχει Ν συμβάντα», όχι «Σώθηκαν». */
function backupSave(){ var f=ses&&ses.bkFile; if(!f) return; ses.bkFile=null;
  var info=T('Το αρχείο έχει ','The file holds ')+f.n+T(' συμβάντα',' events')+(f.n&&f.t0!=null?' · '+day(f.t0)+'–'+day(f.t1):'')+(f.miss?T(' · ΛΕΙΠΟΥΝ ',' · MISSING ')+f.miss:'')+T('. Έλεγξε ότι το βλέπεις εκεί που το έσωσες.','. Check that you can see it where you saved it.');
  var bad=function(){ if(ses){ ses.bk=T('Το αρχείο δεν σώθηκε.','The file was not saved.'); draw(); } };
  try{ B.saveFile('alkyon-backup.json',f.txt,'application/json','alkyon-backup.json').then(function(r){ if(!ses) return; ses.bk=r==='cancel'?T('Ακυρώθηκε: δεν σώθηκε αρχείο.','Cancelled: no file was saved.'):info; draw(); },bad); }catch(e){ bad(); } f.txt=null; }
/* ---------- επαναφορά από αρχείο (m-sect-drift-b2d) ----------
   Δύο βήματα: πρώτα ΜΕΤΡΗΜΑ χωρίς εγγραφή (τι θα μπει, τι υπάρχει ήδη, τι είναι άκυρο), μετά δεύτερο πάτημα που τα προσθέτει. Η επαναφορά δεν σβήνει και δεν αλλάζει κανένα υπάρχον
   συμβάν (sectev.importFull)· ό,τι υπάρχει ήδη προσπερνιέται, άρα το ίδιο αρχείο δύο φορές δεν διπλασιάζει τίποτα. Το αρχείο δεν έχει ταυτότητα λογαριασμού: ό,τι μπει γίνεται δικό σου. */
var RS_MAX=30e6, rsSeq=0;
function rsWhy(w){ return w==='bad-file'?T('Αυτό δεν είναι αρχείο αντιγράφου του Alkyon.','This is not an Alkyon backup file.'):w==='too-big'?T('Το αρχείο έχει πάρα πολλά συμβάντα για αυτό το κινητό.','The file holds too many events for this phone.'):T('Δεν γίνεται τώρα: κλείσε και ξανάνοιξε την Τομή.','Not possible now: close and reopen the Section.'); }
function rsNow(){ var g=gpsNow(); return g!=null?g:wall(); }
function restoreRead(txt){ if(!ses) return Promise.resolve(null); if(!ses.ev){ ses.rs={msg:rsWhy('')}; draw(); return Promise.resolve(null); } if(!canWrite()){ ses.rs={msg:why()}; draw(); return Promise.resolve(null); }
  var d=null, my=(rsSeq=rsSeq+1); try{ d=JSON.parse(txt); }catch(e){} if(!d||typeof d!=='object'||!Array.isArray(d.events)) d=null; ses.rs={st:'run'}; draw();
  return ses.ev.importFull(d,{now:rsNow(),dry:true}).then(function(r){ if(!ses||my!==rsSeq) return null;   /* νεότερη επιλογή αρχείου: το παλιό αποτέλεσμα πετιέται */ if(!d||!r||(!r.ok&&!r.added)){ ses.rs={msg:rsWhy(r&&r.why&&r.why[0])}; draw(); return r; }
    var n=d.events.length, t=d.events.map(function(e){ return e&&e.t; }).filter(function(x){ return typeof x==='number'&&isFinite(x); });
    ses.rs={data:d,pre:r,uid:uid(),msg:T('Το αρχείο έχει ','The file holds ')+n+T(' συμβάντα',' events')+(t.length?' · '+day(Math.min.apply(null,t))+'–'+day(Math.max.apply(null,t)):'')+T('. Νέα: ','. New: ')+r.added+T(' · τα έχεις ήδη: ',' · already here: ')+r.skipped+(r.bad?T(' · άκυρα: ',' · invalid: ')+r.bad:'')+(r.over?T(' · δεν χωρούν: ',' · no room: ')+r.over:'')+'.'+(r.why.indexOf('n-mismatch')>=0?T(' Το αρχείο ίσως είναι κομμένο.',' The file may be cut short.'):'')}; draw(); return r; },
    function(){ if(ses&&my===rsSeq){ ses.rs={msg:rsWhy('')}; draw(); } return null; }).catch(function(){ if(ses&&my===rsSeq){ ses.rs={msg:rsWhy('bad-file')}; draw(); } return null; }); }
function restorePick(f){ if(!ses||!f) return Promise.resolve(null); rsSeq++; if(!ses.ev){ ses.rs={msg:rsWhy('')}; draw(); return Promise.resolve(null); } if(f.size>RS_MAX){ ses.rs={msg:T('Το αρχείο είναι πολύ μεγάλο.','The file is too large.')}; draw(); return Promise.resolve(null); }
  return new Promise(function(res){ var fr=new FileReader(); var my=rsSeq; fr.onload=function(){ if(my!==rsSeq){ res(null); return; } res(restoreRead(String(fr.result||''))); }; fr.onerror=function(){ if(ses){ ses.rs={msg:T('Το αρχείο δεν διαβάστηκε.','The file could not be read.')}; draw(); } res(null); }; fr.readAsText(f); }); }
function restoreGo(){ var q=ses&&ses.rs; if(!q||!q.data||q.st==='run') return Promise.resolve(null); if(!canWrite()||q.uid!==uid()){ ses.rs={msg:why()||rsWhy('')}; draw(); return Promise.resolve(null); }   /* η προσθήκη γίνεται μόνο από τον λογαριασμό που είδε το μέτρημα */ var d=q.data; ses.rs={st:'run'}; draw();
  return ses.ev.importFull(d,{now:rsNow()}).then(function(r){ if(!ses) return null; var m=T('Προστέθηκαν ','Added ')+(r?r.added:0)+T(' συμβάντα',' events')+(r&&r.skipped?T(' · υπήρχαν ήδη ',' · already here ')+r.skipped:'')+(r&&r.bad?T(' · άκυρα ',' · invalid ')+r.bad:'')+(r&&r.over?T(' · δεν χώρεσαν ',' · no room for ')+r.over:'')+'.';
    if(r&&r.failed) m+=T(' ΔΕΝ αποθηκεύτηκαν ',' NOT saved: ')+r.failed+T('. Δοκίμασε ξανά με το ίδιο αρχείο: όσα μπήκαν δεν μπαίνουν δεύτερη φορά.','. Try again with the same file: what went in is not added twice.');
    if(r&&q.pre&&r.added!==q.pre.added&&!r.failed) m+=T(' (το μέτρημα έλεγε ',' (the count said ')+q.pre.added+')';
    if(r&&!r.ok&&!r.added&&!r.failed) m=rsWhy(r.why&&r.why[0]); ses.rs={msg:m,done:r&&r.added>0}; draw(); return r; },function(){ if(ses){ ses.rs={msg:rsWhy('')}; draw(); } return null; }); }
function day(t){ var d=new Date(t); return d.getDate()+'/'+(d.getMonth()+1); }
function why(){ if(!ses) return ''; if(!uid()||uid()!==ses.uid) return T('Άλλαξε ο λογαριασμός: κλείσε και ξανάνοιξε την Τομή.','Account changed: close and reopen.'); if(ses.dbErr) return T('Η αποθήκη του κινητού δεν άνοιξε: τα πατήματα δεν γράφονται.','Phone storage did not open: taps are not saved.');
  if(ses.weak) return T('Αυτός ο browser δεν προστατεύει από δεύτερη καρτέλα: εδώ δεν γράφονται συμβάντα.','This browser cannot guard against a second tab: nothing is saved here.');
  if(!ses.locked) return T('Η Τομή είναι ανοιχτή σε άλλη καρτέλα: εδώ δεν γράφονται συμβάντα.','Section is open in another tab: nothing is saved here.'); if(!ses.ready) return T('Ανοίγω την αποθήκη…','Opening storage…'); return ''; }

/* ---------- οθόνη ---------- */
function view(){ var g=gpsNow(), d=ses.est.get(g!=null?g:undefined), blocked=ses.motor||ses.mode==='anchor'||ses.mode==='gear', o={state:d.state,blocked:blocked,big:'',l2:'',src:'',cls:'calc',strip:''};
  var nofix=d.state==='none'||d.state==='lost'||g==null;
  if(ses.gpsErr==='deny'){ o.big=T('Χωρίς άδεια θέσης','No location permission'); o.cls='bad'; o.strip='▲ '+T('Πατήματα χωρίς θέση','Taps without position'); return o; }
  if(nofix){ o.big=T('Χωρίς GPS','No GPS'); var f=ses.trk.last&&ses.trk.last(); o.src=f&&ses.fix?T('χάθηκε πριν ','lost ')+dur(wall()-ses.fix.wall)+T('',' ago'):(d.why&&d.why[0]==='acc'?T('κακή ακρίβεια στίγματος','poor fix accuracy'):T('περιμένω το πρώτο στίγμα','waiting for the first fix'));
    o.cls='bad'; o.strip='▲ '+T('Πατήματα χωρίς φρέσκια θέση','Taps without a fresh position'); return o; }
  var acc=ses.acc!=null?'GPS ±'+Math.round(ses.acc)+' m':'GPS';
  if(blocked){ o.big=ses.motor?T('Μοτέρ πλώρης','Bow motor'):L(MODES.filter(function(m){ return m[0]===ses.mode; })[0].slice(1)); o.src=acc; o.strip='… '+T('χωρίς ντριφτ · η θέση γράφεται','no drift · position is saved'); return o; }
  if(d.state==='stable'&&d.kn!=null){ o.big=T('Πάω προς ','Drifting ')+dirName(d.dir); o.l2='~'+round10(d.dir)+'° · '+d.kn.toFixed(1).replace('.',T(',','.'))+' kn'; o.src='GPS'; o.cls='ok';
    o.strip='● GPS · '+d.kn.toFixed(1).replace('.',T(',','.'))+' kn '+dirName(d.dir)+T(' · σταθερό ',' · stable ')+Math.max(1,Math.round(d.winSec/60))+T(' λεπ.',' min')+(ses.mode==='drogue'?T(' · πλωτή',' · sock'):''); return o; }
  o.big=T('Υπολογίζω…','Working it out…'); o.src=T('ντριφτ · ','drift · ')+acc; o.strip='… '+acc+' · '+(d.state==='settling'?T('ακόμη τσουλά','still coasting'):T('χωρίς πορεία','no course yet')); return o; }
function btn(kind,cls){ return h('button',{type:'button','data-k':kind,class:cls||'',text:L(KIND[kind]),onclick:function(e){ press(kind,e.currentTarget); }}); }
function hold(label,sub,fn,k){ var tm=0, b=h('button',{type:'button','data-k':k},label,h('small',{text:sub})); function up(){ if(tm){ clearTimeout(tm); tm=0; b.classList.remove('wait'); } }
  b.addEventListener('pointerdown',function(){ up(); b.classList.add('wait'); tm=setTimeout(function(){ tm=0; b.classList.remove('wait'); fn(); },HOLD_MS); }); ['pointerup','pointerleave','pointercancel'].forEach(function(n){ b.addEventListener(n,up); });
  /* πληκτρολόγιο ή αναγνώστης οθόνης (κλικ χωρίς δάχτυλο, detail 0): δεύτερο πάτημα μέσα σε 4 s = επιβεβαίωση */
  b.addEventListener('keydown',function(e){ if(e.repeat) e.preventDefault(); });   /* κρατημένο Enter δεν επιβεβαιώνει μόνο του */
  var arm=0; b.addEventListener('click',function(e){ if(e.detail) return; var s=b.querySelector('small'); if(arm){ clearTimeout(arm); arm=0; s.textContent=sub; fn(); return; } s.textContent=T('πάτα ξανά','press again'); arm=setTimeout(function(){ arm=0; s.textContent=sub; },4000); }); return b; }
function draw(){ if(!el||!ses) return; el.textContent='';
  el.classList.toggle('sun',theme()==='sun'); var u={}, top=h('div',{class:'sxtop'});
  /* κεφαλίδα · τίτλος-απάντηση (πάτημα = ζώνη στόχου) και Μοτέρ πλώρης · εικόνα · κελιά · τελευταίο συμβάν · καρφωμένα κουμπιά */
  u.title=h('b'); u.time=h('small'); top.append(h('div',{class:'sxhd'},h('div',{class:'sxtt'},u.title,u.time),hold(T('Νέο ντριφτ','New drift'),T('κράτα 1″','hold 1 s'),newDrift,'newdrift'),h('button',{type:'button',class:'sxsun'+(theme()==='sun'?' sxon':''),'data-k':'sun','aria-pressed':theme()==='sun'?'true':'false',text:T('Ήλιος','Sun'),onclick:function(){ setTheme(theme()==='sun'?'dark':'sun'); }}),hold(T('Τέλος','End'),T('κράτα 1″','hold 1 s'),close,'end')));
  u.strip=h('span',{class:'sxst'}); u.big=h('b',{class:'sxbig','aria-live':'polite'}); u.l2=h('span',{class:'sxl2'});
  u.zn=h('button',{type:'button',class:'sxzn','data-k':'zone',onclick:function(){ var gt=gpsNow(); if(ses.zp&&ses.zp.go&&ses.zGoT!=null&&gt!=null&&gt-ses.zGoT<ZHOLD_MS) return;   /* τα πρώτα 20 s του «ΡΙΞΕ» το πάτημα ΔΕΝ ανοίγει ρυθμίσεις: ο ψαράς θα έχανε το πέρασμα */ sheet='zone'; var cz=chartZ(), c0=zState()==='ok'?ses.z.v:(cz.z!=null?Math.round(cz.z):50); ses.zoneEdit=ses.zone?{lo:ses.zone.lo,hi:ses.zone.hi}:{lo:Math.max(1,c0-5),hi:c0+5}; draw(); }},u.strip,u.big,u.l2);
  u.mot=h('button',{type:'button',class:'sxmot','data-k':'motor',onclick:function(){ setMotor(!ses.motor); }}); top.append(h('div',{class:'sxans'},u.zn,u.mot));
  u.cv=h('canvas',{role:'img'}); u.info=h('div',{class:'sxinfo'});
  u.nbSet=function(n){ var t=n?T('Β ↑','N ↑'):'→', k=n?T('Βορράς','North'):T('Ντριφτ','Drift'); if(u.nb.firstChild.textContent!==t){ u.nb.setAttribute('aria-pressed',n?'true':'false'); u.nb.setAttribute('aria-label',n?T('Χάρτης: βορράς πάνω','Map: north up'):T('Χάρτης: κατά το ντριφτ. Πάτα για βορρά πάνω','Map: along the drift. Tap for north up')); u.nb.firstChild.textContent=t; u.nb.lastChild.textContent=k; } };   /* γράφει πάντα πώς είναι ΤΩΡΑ ο χάρτης: χωρίς πορεία είναι με τον βορρά πάνω */
  u.nb=h('button',{type:'button','data-k':'north','aria-pressed':ses.north?'true':'false','aria-label':ses.north?T('Χάρτης: βορράς πάνω. Πάτα για κατεύθυνση ντριφτ','Map: north up. Tap for drift direction'):T('Χάρτης: κατεύθυνση ντριφτ. Πάτα για βορρά πάνω','Map: along the drift. Tap for north up'),onclick:function(){ ses.north=!ses.north; draw(); }},h('span'),h('small'));
  u.nbSet(ses.north); top.append(h('div',{class:'sxpic'},u.cv,u.nb));
  u.zc=h('button',{type:'button',class:'sxcell','data-k':'z',onclick:function(){ sheet='z'; var cq=chartZ(); ses.zEdit=ses.z?ses.z.v:(cq.z!=null?Math.round(cq.z):50); draw(); }}); u.rc=h('button',{type:'button',class:'sxcell','data-k':'rig',onclick:function(){ sheet='rig'; ses.rigEdit=ses.rig?{kind:ses.rig.kind,w:ses.rig.w}:{kind:'slow',w:150}; draw(); }});
  top.append(h('div',{class:'sxthree'},u.zc,u.rc,h('button',{type:'button','data-k':'mode',onclick:function(){ sheet=sheet==='mode'?'':'mode'; draw(); },text:T('Εργαλεία','Tools')})));
  u.lastT=h('span',{role:'status'}); u.un=h('button',{type:'button',class:'sxun','data-k':'undo',text:'↩ '+T('Αναίρεση','Undo'),onclick:undo});
  u.last=h('div',{class:'sxlast'},u.lastT,u.un,h('button',{type:'button',class:'sxmore','data-k':'more','aria-expanded':more?'true':'false',text:T('Άλλα','More')+(more?' ▾':' ›'),onclick:function(){ more=!more; draw(); }})); top.append(u.last);
  var bot=h('div',{class:'sxbot'}); if(more) bot.append(h('div',{class:'sxr3'},btn('nobottom'),btn('lost'),btn('snag')));
  bot.append(h('div',{class:'sxr3'},btn('bottom'),btn('bite'),btn('fish')),h('div',{class:'sxgo2'},btn('up'),btn('drop','sxmain')));
  el.append(top,bot);
  var shut=function(){ sheet=''; if(ses){ ses.bkFile=null; ses.rs=null; } draw(); }, X=function(){ return h('button',{type:'button','data-k':'shut',text:T('Κλείσιμο','Close'),onclick:shut}); }, sh;
  if(sheet==='mode'){ sh=h('div',{class:'sxsheet',role:'dialog','aria-label':T('Τρόπος κίνησης','Movement mode')},h('b',{class:'sxh',text:T('Πώς κινείται η βάρκα','How the boat moves')})); MODES.forEach(function(m){ sh.append(h('button',{type:'button','data-mode':m[0],class:ses.mode===m[0]?'sel':'',text:T(m[1],m[2]),onclick:function(){ setMode(m[0]); }})); });
    sh.append(h('button',{type:'button','data-k':'bk',text:T('Αντίγραφο σε αρχείο ›','Backup to a file ›'),onclick:function(){ sheet='bk'; if(ses.bk!=='run') ses.bk=''; draw(); }}),X(),u.info); }   /* η γραμμή διάγνωσης (δοκιμή διαχειριστή) ζει εδώ, για να μη τρώει ύψος από την τομή */
  else if(sheet==='z'){ sh=h('div',{class:'sxsheet',role:'dialog','aria-label':T('Βάθος κάτω σου','Depth under you')},h('div',{class:'sxwarn',text:T('Το βάθος που βλέπεις στο βυθόμετρο, τώρα. Γράφεται στα πατήματά σου όσο μένεις κοντά (60 m, 5 λεπτά)· μετά πάτα το ξανά.','The depth your sounder shows now. It is saved with your taps while you stay close (60 m, 5 min); then set it again.')}),h('div',{class:'sxnum','data-k':'zval',text:ses.zEdit+' m'}));
    var r4=h('div',{class:'sxr4'}); [-10,-1,1,10].forEach(function(d){ r4.append(h('button',{type:'button','data-dz':String(d),text:(d>0?'+':'−')+Math.abs(d),onclick:function(){ ses.zEdit=Math.max(1,Math.min(1500,ses.zEdit+d)); var n=sh.querySelector('[data-k="zval"]'); if(n) n.textContent=ses.zEdit+' m'; }})); }); sh.append(r4);   /* αλλάζει μόνο ο αριθμός: τα κουμπιά δεν ξαναφτιάχνονται κάτω από το δάχτυλο */
    sh.append(h('button',{type:'button','data-k':'zok',class:'next',text:T('Έτοιμο','Done'),onclick:function(){ setZ(ses.zEdit); shut(); }}),h('button',{type:'button','data-k':'zno',text:T('Χωρίς βάθος','No depth'),onclick:function(){ setZ(null); shut(); }}),X()); }
  else if(sheet==='rig'){ sh=h('div',{class:'sxsheet',role:'dialog','aria-label':T('Αρματωσιά','Rig')}); var kr=h('div',{class:'sxr2'}); RIGS.forEach(function(k){ kr.append(h('button',{type:'button','data-rig':k[0],class:ses.rigEdit.kind===k[0]?'sel':'',text:T(k[1],k[2]),onclick:function(){ ses.rigEdit.kind=k[0]; draw(); }})); }); sh.append(kr,h('div',{class:'sxnum','data-k':'wval',text:ses.rigEdit.w+' g'}));
    var w4=h('div',{class:'sxr4'}); [-50,-10,10,50].forEach(function(d){ w4.append(h('button',{type:'button','data-dw':String(d),text:(d>0?'+':'−')+Math.abs(d),onclick:function(){ ses.rigEdit.w=Math.max(5,Math.min(3000,ses.rigEdit.w+d)); var n=sh.querySelector('[data-k="wval"]'); if(n) n.textContent=ses.rigEdit.w+' g'; }})); }); sh.append(w4);
    var rr=h('div',{class:'sxrow'},T('Καλάμι','Rod')); [0,1,2,3,4].forEach(function(n){ rr.append(h('button',{type:'button','data-rod':String(n),class:ses.rod===n?'sel':'',text:n?String(n):T('ένα','one'),onclick:function(){ ses.rod=n; draw(); }})); }); sh.append(rr);
    sh.append(h('button',{type:'button','data-k':'rigok',class:'next',text:T('Έτοιμο','Done'),onclick:function(){ ses.rig={kind:ses.rigEdit.kind,w:ses.rigEdit.w}; saveRig(); shut(); }}),h('button',{type:'button','data-k':'rigno',text:T('Δεν δηλώνω','Not stated'),onclick:function(){ ses.rig=null; saveRig(); shut(); }}),X()); }
  else if(sheet==='zone'){ sh=h('div',{class:'sxsheet',role:'dialog','aria-modal':'true','aria-label':T('Ζώνη στόχου βάθους','Target depth zone')},h('div',{class:'sxwarn',text:T('Σε ποια βάθη θέλεις να ψαρέψεις. Ρίχνεις όταν η βάρκα μπαίνει στη ζώνη: το τεχνητό πατώνει περίπου εκεί που το ρίχνεις. Ο βυθός μπροστά είναι του χάρτη: αν το βυθόμετρο δείχνει άλλο, ισχύει το βυθόμετρο. Όχι για ναυσιπλοΐα.','The depths you want to fish. You drop when the boat enters the zone: the lure lands about where you drop it. The seabed ahead comes from the chart: if your sounder shows something else, trust the sounder. Not for navigation.')}));
    [['lo','Ρηχό όριο','Shallowest'],['hi','Βαθύ όριο','Deepest']].forEach(function(q){ var val=h('b',{'data-k':'zn'+q[0],text:ses.zoneEdit[q[0]]+' m'}), r4=h('div',{class:'sxr4'}); [-10,-1,1,10].forEach(function(d){ r4.append(h('button',{type:'button','data-zn':q[0]+d,'aria-label':T(q[1],q[2])+' '+(d>0?'+':'−')+Math.abs(d)+' m',text:(d>0?'+':'−')+Math.abs(d),onclick:function(){ var e=ses.zoneEdit; e[q[0]]=Math.max(q[0]==='lo'?1:3,Math.min(q[0]==='lo'?1498:1500,e[q[0]]+d)); if(q[0]==='lo'&&e.hi<e.lo+2) e.hi=e.lo+2; if(q[0]==='hi'&&e.lo>e.hi-2) e.lo=e.hi-2;
          ['lo','hi'].forEach(function(k){ var n=sh.querySelector('[data-k="zn'+k+'"]'); if(n) n.textContent=e[k]+' m'; }); }})); }); sh.append(h('div',{class:'sxzv'},h('small',{text:T(q[1],q[2])}),val),r4); });
    sh.append(h('button',{type:'button','data-k':'znok',class:'dark',text:T('Έτοιμο','Done'),onclick:function(){ setZone(ses.zoneEdit); shut(); }}),h('div',{class:'sxr2'},h('button',{type:'button','data-k':'znno',text:T('Χωρίς ζώνη','No zone'),onclick:function(){ setZone(null); shut(); }}),X())); }
  else if(sheet==='bk'){ sh=h('div',{class:'sxsheet',role:'dialog','aria-label':T('Αντίγραφο σε αρχείο','Backup to a file')},h('div',{class:'sxwarn','data-k':'bkwarn',text:T('Το αρχείο έχει ΟΛΑ τα σημεία σου με συντεταγμένες, χωρίς κωδικό. Όποιος το πάρει τα βλέπει και μπορεί να τα φορτώσει στο δικό του Alkyon. Φύλαξέ το έξω από το κινητό και μην το μοιραστείς.','The file holds ALL your spots with coordinates, with no password. Anyone who gets it can see them and load them into their own Alkyon. Keep it off the phone and do not share it.')}));
    if(ses.bk&&ses.bk!=='run') sh.append(h('div',{class:'sxwarn','data-k':'bkmsg',role:'status',text:ses.bk}));
    if(ses.bkFile) sh.append(h('button',{type:'button','data-k':'bksave',class:'next',text:T('Σώσε τώρα · ','Save now · ')+ses.bkFile.n+T(' συμβάντα',' events'),onclick:backupSave}));
    else sh.append(h('button',{type:'button','data-k':'bkgo',class:ses.bk==='run'?'wait':'',text:ses.bk==='run'?T('Ετοιμάζω…','Preparing…'):T('Κατάλαβα · ετοίμασε το αρχείο','I understand · prepare the file'),onclick:backup}));
    sh.append(h('button',{type:'button','data-k':'rs',text:T('Επαναφορά από αρχείο ›','Restore from a file ›'),onclick:function(){ sheet='rs'; ses.rs=null; ses.bkFile=null; draw(); }}),X()); }
  else if(sheet==='rs'){ var q=ses.rs||{}; sh=h('div',{class:'sxsheet',role:'dialog','aria-label':T('Επαναφορά από αρχείο','Restore from a file')},h('div',{class:'sxwarn','data-k':'rswarn',text:T('Προσθέτει στο κινητό τα συμβάντα ενός αρχείου αντιγράφου. Δεν σβήνει και δεν αλλάζει κανένα από όσα έχεις ήδη. Διάλεξε μόνο αρχείο που έφτιαξες εσύ: ό,τι μπει γίνεται δικό σου.','Adds the events of a backup file to this phone. It does not delete or change any event you already have. Only pick a file you made yourself: whatever goes in becomes yours.')}));
    if(q.msg) sh.append(h('div',{class:'sxwarn','data-k':'rsmsg',role:'status',text:q.msg}));
    if(q.st==='run') sh.append(h('button',{type:'button',class:'wait','data-k':'rsrun',text:T('Διαβάζω…','Reading…')}));
    else if(q.data&&q.pre&&q.pre.added>0) sh.append(h('button',{type:'button','data-k':'rsgo',class:'next',text:T('Πρόσθεσε ','Add ')+q.pre.added+T(' συμβάντα',' events'),onclick:restoreGo}));
    if(q.st!=='run'){ var fi=h('input',{type:'file',accept:'.json,application/json','data-k':'rsfile',style:'display:none',onchange:function(e){ var f=e.target.files&&e.target.files[0]; if(f) restorePick(f); }}); sh.append(fi,h('button',{type:'button','data-k':'rspick',class:q.data||q.done?'':'next',text:q.data||q.done||q.msg?T('Διάλεξε άλλο αρχείο','Pick another file'):T('Διάλεξε αρχείο','Pick a file'),onclick:function(){ fi.click(); }})); }
    sh.append(X()); }
  if(sh) el.append(h('div',{class:'sxback','data-k':'back',onclick:shut}),sh);   /* ό,τι είναι κάτω από το φύλλο δεν πατιέται· πάτημα έξω το κλείνει */
  ses.ui=u; paint(); }
function paint(){ if(!el||!ses||!ses.ui) return; ses.pf=null; var u=ses.ui, v=view(), w=why();
  u.title.textContent=T('Ντριφτ ','Drift ')+ses.nD; u.time.textContent=dur(wall()-ses.d0);
  u.mot.textContent=''; u.mot.append(T('Μοτέρ πλώρης','Bow motor'),h('b',{text:ses.motor?'ON':'OFF'}));   /* Dinos 25/12 08:02: ολόκληρο το όνομα, για να μη μπερδεύεται με τη μηχανή */ u.mot.classList.toggle('sxon',ses.motor); u.mot.setAttribute('aria-pressed',ses.motor?'true':'false');
  var d=ses.est.get(gpsNow()!=null?gpsNow():undefined), st=ses.trk.stats?ses.trk.stats():null;
  var zs=zState(), cz=zs==='ok'?null:chartZ(), lab, val, old=false;   /* σειρά: φρέσκο βυθόμετρο → χάρτης → παλιό βυθόμετρο → τίποτα */
  if(zs==='ok'){ lab=T('ΒΥΘΟΜΕΤΡΟ','SOUNDER'); val=ses.z.v+' m'; }
  else if(cz&&cz.z!=null){ lab=cz.resM>60?T('ΧΑΡΤΗΣ · αδρός','CHART · coarse'):T('ΒΑΘΟΣ · ΧΑΡΤΗΣ','DEPTH · CHART'); val=chartTxt(cz); }
  else if(zs==='old'){ lab=T('ΒΥΘΟΜΕΤΡΟ · πάτα ξανά','SOUNDER · set again'); val=ses.z.v+' m'+T(' · παλιό',' · old'); old=true; }
  else { lab=cz&&cz.why==='land'?T('ΧΑΡΤΗΣ: στεριά','CHART: land'):cz&&cz.why==='no-data'&&ses.gridSt&&(ses.gridSt.state==='ok'||ses.gridSt.state==='edge')?T('ΧΑΡΤΗΣ: κενό','CHART: no cover'):cz&&ses.gridSt&&ses.gridSt.state==='failed'&&ses.gridSt.err!=='no-cover'?T('ΧΑΡΤΗΣ: σφάλμα','CHART: failed'):T('ΚΑΤΩ ΣΟΥ','UNDER YOU'); val=T('βάλε βάθος','set depth'); }
  u.zc.textContent=''; u.zc.append(h('small',{text:lab}),h('b',{text:val})); u.zc.classList.toggle('old',old);
  u.rc.textContent=''; u.rc.append(h('small',{text:(ses.rig?rigShort(ses.rig):T('ΑΡΜΑΤΩΣΙΑ','RIG'))+(ses.rod?' · '+T('Κ','R')+ses.rod:'')}),h('b',{text:ses.rig?ses.rig.w+' g':T('διάλεξε','choose')}));
  if(root.AlkyonBathy&&!ses.hadBathy&&ses.grid){ ses.hadBathy=true; try{ ses.grid.clear(); }catch(e){} }   /* ο Χάρτης άνοιξε μέσα στη συνεδρία: ξαναφόρτωσε, τώρα και με EMODnet */
  var zp=zonePlan(), act=!!zp.go||zp.cue==='reel'||zp.cue==='ready', wr=zp.cue==='leave'&&!zp.cast||zp.cue==='mismatch'||zp.cue==='unknown'; ses.zp=zp;
  /* σταθεροποίηση: αλλαγή ανάμεσα σε ΜΗ κρίσιμες ενδείξεις (ζώνη σε / κοντά / περίμενε / απέχει / καμία / άγνωστος…) φαίνεται μόνο αν κρατήσει 3 χτύπους· το «ΡΙΞΕ», το «Μέσα», το σβήσιμό τους και κάθε νέα ζώνη φαίνονται αμέσως */
  var real=zp, dk=zp.cue+(zp.cast?'c':''), soft=!zp.go&&zp.cue!=='in'&&zp.cue!=='leave'&&zp.cue!==''; if(ses.zShowK==null||!soft||!ses.zShowSoft||dk===ses.zShowK){ ses.zShowK=dk; ses.zShowSoft=soft; ses.zPend=null; ses.zShowP=zp; }
  else { if(ses.zPend!==dk){ ses.zPend=dk; ses.zPendN=1; } else ses.zPendN++; if(ses.zPendN>=3){ ses.zShowK=dk; ses.zPend=null; ses.zShowP=zp; } else zp=ses.zShowP||zp; }
  act=!!zp.go||zp.cue==='reel'||zp.cue==='ready'; wr=zp.cue==='leave'&&!zp.cast||zp.cue==='mismatch'||zp.cue==='unknown';
  /* τίτλος-απάντηση: με ζώνη και σταθερό ντριφτ λέει πότε ρίχνεις· αλλιώς τι κάνει η βάρκα. Χωρίς GPS ή με μοτέρ αυτό λέγεται πρώτο. */
  var useZ=!!ses.zone&&(v.cls==='ok'||v.cls!=='bad'&&(zp.cue==='in'||zp.cue==='mismatch'))&&!v.blocked&&   /* «μέσα στη ζώνη» ισχύει και πριν σταθεροποιηθεί το ντριφτ: ο ήχος και ο τίτλος λένε πάντα το ίδιο */ zp.cue!==''&&zp.cue!=='wait', zl=ses.zone?T('ΖΩΝΗ ','ZONE ')+ses.zone.lo+'–'+ses.zone.hi+' m'+(zp.go?'':' ✎'):T('ΖΩΝΗ ΣΤΟΧΟΥ','TARGET ZONE')+' ✎', zt=zoneTxt(zp), t1=v.strip, t2=useZ?zt:v.big, dz=useZ&&zs==='ok'?(function(){ var q=chartZ(); return q.z!=null?Math.round(ses.z.v-q.z):0; })():0, t3=useZ&&Math.abs(dz)>=2&&!zp.go?ses.zone.lo+'–'+ses.zone.hi+' m'+T(' · χάρτης · βυθόμ. ',' · chart · sounder ')+(dz>0?'+':'−')+Math.abs(dz)+' m':useZ?zl+(zp.go&&zp.tOut!=null?T(' · άλλα ',' · ')+(zp.more?'>':'')+B.sectZone.tm(zp.tOut,{min:T(' λεπ.',' min'),sec:T(' δευτ.',' s'),dec:T(',','.')}).replace(zp.more?'~':'',''):zp.cue==='in'||zp.cue==='leave'||zp.coarse?'':T(' · πρόβλεψη',' · forecast')):zl+(ses.zone?'':' · '+zt);
  if(u.zn._k!==t1+'|'+t2+'|'+t3){ u.zn._k=t1+'|'+t2+'|'+t3; u.strip.textContent=t1; u.big.textContent=t2; u.big.classList.toggle('sm',t2.length>17); u.l2.textContent=t3; }   /* το κείμενο αλλάζει στο DOM μόνο όταν αλλάζει: ο αναγνώστης οθόνης δεν το επαναλαμβάνει κάθε δευτερόλεπτο */
  u.zn.classList.toggle('big',useZ&&act); u.zn.classList.toggle('go',useZ&&!!zp.go&&zp.cue==='in'); u.zn.classList.toggle('in',useZ&&(zp.cue==='in'||zp.cue==='leave'&&zp.cast)&&!zp.go); u.zn.classList.toggle('warn',useZ&&wr); u.zn.classList.toggle('bad',v.cls==='bad');
  /* ήχος ΜΙΑ φορά ανά πέρασμα: «ετοιμάσου» ένα μπιπ, «ρίξε» διπλό μπιπ και δόνηση. Οι σημαίες ξαναγεμίζουν μόνο όταν η ζώνη δεν είναι πια μπροστά, με νέο ντριφτ ή νέα ζώνη· απώλεια στίγματος δεν τις μηδενίζει */
  zp=real; var zb=ses.zBeep||(ses.zBeep={}), gz=gpsNow(), inz=zp.cue==='in'||zp.cue==='leave';
  if(zb.go&&!zp.go) zb.off=1;   /* το «ΡΙΞΕ» ανάβει ΜΙΑ φορά ανά πέρασμα: αν σβήσει (βγαίνεις, χάθηκε το στίγμα, θόρυβος στο όριο) δεν ξανανάβει ώσπου να ξαναοπλιστεί */
  if(inz) ses.zOutT=null; else if(zb.go&&gz!=null){ if(ses.zOutT==null) ses.zOutT=gz; else if(gz-ses.zOutT>ZHOLD_MS){ ses.zBeep=zb={}; ses.zOutT=null; ses.zGoT=null; ses.zCue=''; } }   /* βγήκες από τη ζώνη για πάνω από 20 s: η επόμενη είσοδος (δεύτερη ζώνη στο ίδιο ντριφτ) ειδοποιεί ξανά */
  if(zp.cue===''||((zp.cue==='far'||zp.cue==='drop')&&!zb.go)){ ses.zBeep=zb={}; ses.zGoT=null; }   /* μετά το «ΡΙΞΕ» η επανόπλιση γίνεται ΜΟΝΟ με τον κανόνα των 20 s έξω: ένα άλμα στίγματος δεν ξαναχτυπά */
  { if(zp.cue==='ready'&&!zb.ready){ zb.ready=1; beep(700,0.3,0.6); }
    if(zp.go&&zp.cue==='in'&&!zb.go){ zb.go=1; var gh=gpsNow(); ses.zHold=gh!=null?gh+ZHOLD_MS:null; ses.zGoT=gh;   /* 20 s (χρόνος GPS) μετά το «ρίξε» η ένδειξη δεν σβήνει για θόρυβο στίγματος στο όριο της ζώνης */ [0,550,1100].forEach(function(dl){ setTimeout(function(){ beep(990,0.4,1); },dl); }); try{ if(navigator.vibrate) navigator.vibrate([400,150,400,150,400]); }catch(e){} }   /* τρία μπιπ 0,4 s σε πλήρη ένταση: με αέρα το κοντό μπιπ δεν ακούγεται, και στο iPhone ο ήχος είναι το μόνο σήμα */ }
  if(zp.cue==='in'||zp.cue==='leave'||zp.cue==='ready'||zp.cue==='reel'||zp.cue==='drop'||zp.cue==='dist'||zp.cue==='far'||zp.cue==='') ses.zCue=zp.cue;   /* το «περιμένω» (χωρίς στίγμα για λίγο) δεν σβήνει την υστέρηση */
  u.info.textContent=(w?w+' ':'')+T('Δοκιμή διαχειριστή · στίγματα ','Admin test · fixes ')+(st&&st.ok!=null?st.ok:'–')+' · '+T('παράθυρο ','window ')+(d.winSec||0)+' s'+((d.why||[]).length?' · '+d.why.join(','):'')+(ses.gridSt?' · '+T('χάρτης: ','chart: ')+T({ok:'έτοιμος',edge:'στην άκρη',loading:'φορτώνει',failed:'απέτυχε'}[ses.gridSt.state]||ses.gridSt.state,ses.gridSt.state)+(ses.gridSt.resM?' '+ses.gridSt.resM+' m':''):'');
  var ok=!ses.err||/^(Αναιρέθηκε|Undone)/.test(ses.err); u.last.classList.toggle('err',!!ses.err&&!ok||!!w);
  u.lastT.textContent=w?w:ses.err?ses.err:ses.last?'✓ '+L(KIND[ses.last.kind])+' · '+hm(ses.last.wall)+(ses.last.pos?(ses.last.stale?T(' · παλιά θέση',' · old position'):''):T(' · χωρίς θέση',' · no position')):T('Κανένα συμβάν ακόμη','No event yet');
  { var uo=!(ses.last&&wall()-ses.last.wall<=UNDO_MS); u.un.classList.toggle('off',uo); u.un.setAttribute('aria-disabled',uo?'true':'false'); }
  drawPic();
  Array.prototype.forEach.call(el.querySelectorAll('.sxbot [data-k]'),function(b){ b.classList.toggle('next',b.getAttribute('data-k')===ses.next&&!w); }); }
function open(){ css(); return B.loadScripts(DEPS).then(begin).then(function(){ if(B.sectPic) B.sectPic.loadImgs(function(){ if(el&&ses) paint(); }); if(!el){ el=h('section',{class:'sx','aria-label':T('Τομή · Ντριφτ','Section · Drift')}); document.body.appendChild(el); } more=false; sheet=''; wake(true); draw(); if(tick) clearInterval(tick); tick=setInterval(paint,1000); return true; }); }
function close(){ if(tick){ clearInterval(tick); tick=null; } if(el){ el.remove(); el=null; } end(); }
B.sectUI={open:open,close:close,on:function(){ return !!el; },_t:{fineAt:fineAt,restoreRead:restoreRead,restoreGo:restoreGo,zone:function(){ return ses&&ses.zone; },setZone:setZone,zonePlan:zonePlan,zoneTxt:zoneTxt,state:function(){ return ses; },press:press,undo:undo,setMotor:setMotor,setMode:setMode,newDrift:newDrift,setZ:setZ,zState:zState,chartZ:function(){ return ses?chartZ():null; },pic:function(){ return ses?ses.pic:null; },setLoad:function(fn){ testLoad=fn; },setHab:function(fn){ testHab=fn; },theme:theme,setTheme:setTheme,view:function(){ return ses?view():null; },fix:onFix,paint:paint,KIND:KIND}};
})(typeof globalThis!=='undefined'?globalThis:this);
