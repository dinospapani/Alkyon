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
var DEPS=['sectgeo.js','sectcfg.js','sectrack.js','sectdrift.js','sectdb.js','sectev.js','sectgrid.js','sectzone.js','sectcalc.js','castsim.js'], testLoad=null;
var KIND={drop:['Έριξα','Dropped'],bottom:['Πάτωσε','Hit bottom'],bite:['Τσιμπιά','Bite'],fish:['Ψάρι πάνω','Fish on'],up:['Ανέβασα άδειο','Up empty'],nobottom:['Δεν πάτωσε','No bottom'],lost:['Έχασα','Lost it'],snag:['Σκάλωσε','Snagged']};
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
  s.textContent='.sx{position:fixed;inset:0;z-index:195;background:var(--bg,#E9F0EF);color:var(--ink,#0A2633);display:flex;flex-direction:column;font:500 15px/1.25 var(--font,system-ui);padding-top:env(safe-area-inset-top,0px)}'+
  '.sx button{font:700 15px var(--font,system-ui);color:inherit;border:1.5px solid var(--ink,#0A2633);background:var(--surface,#fff);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 8px;line-height:1.1;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
  '.sx .sxtop{flex:1;min-height:0;overflow:auto;padding:0 12px;display:flex;flex-direction:column;gap:8px}'+
  '.sx .sxhd{min-height:48px;display:flex;align-items:center;gap:12px;flex:none}.sx .sxhd b{font-size:18px;flex:1;font-variant-numeric:tabular-nums}.sx .sxhd button{height:44px}.sx .sxhd small{font-weight:600;font-size:11px}'+
  '.sx .sxgo{background:var(--surface,#fff);border-radius:16px;padding:4px 4px 4px 12px;display:flex;gap:8px;align-items:center;min-height:72px;flex:none}.sx .sxgo>div{flex:1;min-width:0}'+
  '.sx .sxbig{font-size:20px;font-weight:800;line-height:1.1}.sx .sxl2{font-size:17px;font-weight:800;font-variant-numeric:tabular-nums}.sx .sxsrc{font-size:14px;color:var(--ink-2,#4B6570);font-weight:700}'+
  '.sx .sxmot{height:56px;width:100px;font-size:12px;white-space:nowrap}.sx .sxmot b{font-size:18px}.sx .sxmd{height:56px;width:48px;font-size:11px}.sx .sxmd b{font-size:18px;line-height:.8}.sx .sxon{background:var(--ink,#0A2633);color:var(--surface,#fff)}'+
  '.sx .sxst{border-radius:10px;padding:6px 12px;font-weight:700;font-size:14px;min-height:32px;display:flex;align-items:center;flex:none}'+
  '.sx .sxst.ok{background:var(--good-bg,#DDF2E7);color:#145C3A}.sx .sxst.calc{background:var(--fair-bg,#FBEFD2);color:#7A4E00}.sx .sxst.bad{background:var(--poor-bg,#FADDD7);color:#7d1d10}'+
  '.sx .sxfr{flex:1;min-height:0;border-radius:16px;background:var(--surface,#fff);padding:8px;font-size:12px;color:var(--ink-2,#4B6570);font-weight:600;display:flex;flex-direction:column;gap:6px}'+
  '.sx .sxtwo{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sx .sxcell{height:48px;align-items:flex-start;border:0;background:var(--bg,#E9F0EF);padding:0 10px}.sx .sxcell small{font-size:11px;color:var(--ink-2,#4B6570);font-weight:700}.sx .sxcell b{font-size:18px;white-space:nowrap}.sx .sxcell.old{background:var(--fair-bg,#FBEFD2)}.sx .sxcell.old b,.sx .sxcell.old small{color:#7A4E00}.sx .sxpic{position:relative;flex:1;min-height:96px;max-height:200px;border-radius:10px;overflow:hidden}.sx .sxpic canvas{position:absolute;inset:0;width:100%;height:100%}.sx .sxzr{display:flex;gap:8px;flex:none}.sx .sxseg{display:flex;flex:none}.sx .sxseg button{height:44px;min-width:60px;font-size:13px;border-radius:0}.sx .sxseg button:first-child{border-radius:10px 0 0 10px}.sx .sxseg button:last-child{border-radius:0 10px 10px 0;border-left:0}.sx .sxback{position:absolute;inset:0;background:rgba(10,38,51,.35);z-index:1}'+
  '.sx .sxzn{height:44px;flex:1;min-width:0;align-items:flex-start;border:0;background:var(--bg,#E9F0EF);padding:0 10px}.sx .sxzn{overflow:hidden}.sx .sxzn small{font-size:12px;color:var(--ink,#0A2633);font-weight:700;white-space:nowrap}.sx .sxzn b{font-size:14px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.sx .sxzn.big b{font-size:17px;font-weight:800}.sx .sxzn.in{background:var(--good-bg,#DDF2E7);color:#145C3A}.sx .sxzn.in small{color:#145C3A}.sx .sxzn.go{background:var(--ink,#0A2633);color:#fff}.sx .sxzn.go small{color:#fff}.sx .sxzn.warn{background:var(--fair-bg,#FBEFD2);color:#7A4E00}.sx .sxzn.warn small{color:#7A4E00}.sx .sxzv{font-size:22px;font-weight:800;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:-6px}.sx .sxzv small{font-size:14px;font-weight:700;color:var(--ink-2,#4B6570)}.sx .sxsheet .dark{background:var(--ink,#0A2633);border-color:var(--ink,#0A2633);color:#fff}.sx .sxlab{font-size:13px;font-weight:700;color:var(--ink-2,#4B6570);margin-bottom:-6px}'+
  '.sx .sxinfo{font-size:12px;color:var(--ink-2,#4B6570);font-weight:600}'+
  '.sx .sxnum{font-size:44px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums}.sx .sxr4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.sx .sxwarn{font-size:15px;font-weight:600;line-height:1.35}.sx .sxrow{display:flex;gap:8px;align-items:center;font-weight:700}.sx .sxrow button{flex:1;min-height:56px}'+
  '.sx .sxlast{background:var(--surface,#fff);border-radius:12px;min-height:56px;flex:none;display:flex;align-items:center;gap:12px;padding:0 0 0 12px;font-weight:700;font-size:15px;line-height:1.15}.sx .sxlast span{flex:1}.sx .sxlast.err{background:var(--poor-bg,#FADDD7);color:#7d1d10}'+
  '.sx .sxlast button{height:56px;font-size:14px}.sx .sxun{width:96px}.sx .sxmore{width:80px}.sx .off{opacity:.45}'+
  '.sx .sxbot{flex:none;padding:12px 12px calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:12px;border-top:1.5px solid var(--line,#D5E0DE);background:var(--bg,#E9F0EF)}'+
  '.sx .sxr3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.sx .sxr3 button{height:64px;font-size:16px}'+
  '.sx .sxr2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.sx .sxr2 button{height:64px;font-size:19px}.sx .sxmain{height:96px;font-size:28px;font-weight:800;margin-top:8px}'+
  '.sx .next{background:var(--accent,#CC4521);border-color:var(--accent,#CC4521);color:#fff}.sx .wait{opacity:.6}.sx .done{background:#145C3A;border-color:#145C3A;color:#fff}.sx .fail{background:#7d1d10;border-color:#7d1d10;color:#fff}'+
  '.sx .sxsheet{position:absolute;left:0;right:0;bottom:0;background:var(--surface,#fff);border-radius:16px 16px 0 0;padding:16px 12px calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:12px;box-shadow:0 -8px 30px rgba(0,0,0,.3);z-index:2}.sx .sxsheet button{min-height:64px;font-size:18px}.sx .sxsheet .sel{background:var(--ink,#0A2633);color:var(--surface,#fff)}';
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
var SEC_M=300, SEC_N=61, MAP_M=300, MAP_N=24;
function profile(lat,lon,dir){ var G=B.sectGeo, out=[], i; for(i=0;i<SEC_N;i++){ var d=-SEC_M/3+i*SEC_M/(SEC_N-1), p=G.dest(lat,lon,d>=0?dir:(dir+180)%360,Math.abs(d)), r=ses.grid.at(p.lat,p.lon); out.push({d:d,z:r.ok?r.z:null,why:r.ok?'':r.why[0]}); } return out; }
function tiles(lat,lon){ var G=B.sectGeo, out=[], i, j, st=2*MAP_M/MAP_N; for(j=0;j<MAP_N;j++) for(i=0;i<MAP_N;i++){ var e=-MAP_M+(i+0.5)*st, n=MAP_M-(j+0.5)*st, p=G.dest(lat,lon,90,e), q=G.dest(p.lat,p.lon,0,n), r=ses.grid.at(q.lat,q.lon); out.push(r.ok?r.z:(r.why[0]==='land'?-1:null)); } return out; }
function cssVar(n,f){ try{ var v=getComputedStyle(el).getPropertyValue(n).trim(); return v||f; }catch(e){ return f; } }
function drawPic(){ if(!ses||!ses.ui||!ses.ui.cv) return; var cv=ses.ui.cv, r=cv.getBoundingClientRect(), dpr=Math.min(3,root.devicePixelRatio||1), W=Math.round(r.width), H=Math.round(r.height); if(W<40||H<40) return;
  if(cv.width!==W*dpr||cv.height!==H*dpr){ cv.width=W*dpr; cv.height=H*dpr; } var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
  var ink=cssVar('--ink','#0A2633'), ink2=cssVar('--ink-2','#4B6570'), sea=cssVar('--sea-2','#BFDCE6'), g=gpsNow(), f=ses.fix&&ses.trk.last&&ses.trk.last(), d=ses.est.get(g!=null?g:undefined), blocked=ses.motor||ses.mode==='anchor'||ses.mode==='gear', zn=ses.zone;
  function msg(t){ c.fillStyle=cssVar('--bg','#E9F0EF'); c.fillRect(0,0,W,H); c.fillStyle=ink2; c.font='600 13px '+cssVar('--font','system-ui'); c.textAlign='center'; c.textBaseline='middle'; c.fillText(t,W/2,H/2); cv.setAttribute('aria-label',t); ses.pic={kind:'msg',text:t}; }
  function tag(t,x,y,al){ c.font='700 12px '+cssVar('--font','system-ui'); c.textAlign=al||'left'; c.textBaseline='top'; var w=c.measureText(t).width+10, x0=al==='right'?x-w:al==='center'?x-w/2:x; c.fillStyle='rgba(255,255,255,.92)'; c.fillRect(x0,y,w,18); c.fillStyle=ink; c.fillText(t,al==='right'?x-5:al==='center'?x:x+5,y+3); }
  if(!f||g==null){ msg(T('Χωρίς στίγμα: δεν σχεδιάζεται βυθός','No fix: no seabed drawn')); return; }
  if(ses.picMode==='map'){ var Tl=tiles(f.lat,f.lon), any=Tl.filter(function(v){ return v!=null&&v>0; }); if(!any.length){ msg(ses.gridSt&&ses.gridSt.loading?T('Φορτώνω βάθη…','Loading depths…'):T('Δεν υπάρχει κάλυψη βυθού εδώ','No seabed cover here')); return; }
    var lo=Math.min.apply(null,any), hi=Math.max.apply(null,any), zc=0, S=Math.min(W,H), ox=(W-S)/2, oy=(H-S)/2, cs=S/MAP_N, i, j; c.fillStyle=cssVar('--bg','#E9F0EF'); c.fillRect(0,0,W,H);
    for(j=0;j<MAP_N;j++) for(i=0;i<MAP_N;i++){ var v=Tl[j*MAP_N+i]; if(v==null) continue; if(v<0){ c.fillStyle='#c9b48a'; } else { var k=hi>lo?(v-lo)/(hi-lo):0.5; c.fillStyle='rgb('+Math.round(191-150*k)+','+Math.round(220-110*k)+','+Math.round(230-70*k)+')'; } c.fillRect(ox+i*cs,oy+j*cs,cs+0.5,cs+0.5); if(zn&&v>0&&v>=zn.lo&&v<=zn.hi){ c.fillStyle='rgba(106,27,154,.6)'; c.fillRect(ox+i*cs,oy+j*cs,cs+0.5,cs+0.5); c.strokeStyle='rgba(255,255,255,.75)'; c.lineWidth=1; c.beginPath(); c.moveTo(ox+i*cs,oy+(j+1)*cs); c.lineTo(ox+(i+1)*cs,oy+j*cs); c.stroke(); zc++; }   /* μοβ ΚΑΙ διαγράμμιση: όχι μόνο χρώμα */ }
    var cx=W/2, cy=H/2; if(!blocked&&d.state==='stable'&&d.dir!=null){ var a=d.dir*Math.PI/180, L2=S*0.38; c.strokeStyle=ink; c.lineWidth=2.5; c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+Math.sin(a)*L2,cy-Math.cos(a)*L2); c.stroke(); c.fillStyle=ink; c.beginPath(); c.arc(cx+Math.sin(a)*L2,cy-Math.cos(a)*L2,4,0,7); c.fill(); }
    c.fillStyle='#fff'; c.strokeStyle=ink; c.lineWidth=2; c.beginPath(); c.arc(cx,cy,6,0,7); c.fill(); c.stroke(); tag(T('ΕΣΥ','YOU'),cx+10,cy-9); tag(T('Β ↑','N ↑'),6,6); tag(Math.round(lo)+'–'+Math.round(hi)+' m · ±'+MAP_M+' m',W-6,H-24,'right');
    cv.setAttribute('aria-label',T('Χάρτης βάθους γύρω σου: ','Depth map around you: ')+Math.round(lo)+'–'+Math.round(hi)+' m'); if(zn&&!zc) tag(T('ζώνη: όχι εδώ','zone: not here'),6,H-24); ses.pic={kind:'map',lo:lo,hi:hi,n:any.length,zone:zn?zc:null}; return; }
  if(blocked||d.state!=='stable'||d.dir==null){ msg(blocked?T('Με μοτέρ / άγκυρα δεν υπάρχει τομή ντριφτ','No drift section with motor / anchor'):T('Υπολογίζω ντριφτ: η τομή έρχεται μόλις σταθεροποιηθεί','Working out the drift: the section follows')); return; }
  var P=prof(f,d.dir), zs=P.filter(function(p){ return p.z!=null; }).map(function(p){ return p.z; }); if(zs.length<2){ msg(ses.gridSt&&ses.gridSt.loading?T('Φορτώνω βάθη…','Loading depths…'):T('Δεν υπάρχει κάλυψη βυθού εδώ','No seabed cover here')); return; }
  var zmax=Math.max.apply(null,zs)*1.3, top=22, bot=H-4, X=function(dd){ return (dd+SEC_M/3)/SEC_M*W; }, Y=function(z){ return top+(bot-top)*Math.min(1,z/zmax); };
  c.fillStyle=sea; c.fillRect(0,top,W,bot-top); c.fillStyle='#c9b48a'; var run=[]; function flush(){ if(run.length>1){ c.beginPath(); c.moveTo(X(run[0].d),bot); run.forEach(function(p){ c.lineTo(X(p.d),Y(p.z)); }); c.lineTo(X(run[run.length-1].d),bot); c.closePath(); c.fill(); } run=[]; }
  P.forEach(function(p){ if(p.z!=null) run.push(p); else flush(); }); flush();
  var zN=0; if(zn&&zn.lo<zmax){ var y1=Y(zn.lo), y2=Y(Math.min(zn.hi,zmax)); c.fillStyle='rgba(106,27,154,.22)'; c.fillRect(0,y1,W,y2-y1); c.strokeStyle='#6A1B9A'; c.lineWidth=2; c.beginPath(); c.moveTo(0,y1); c.lineTo(W,y1); c.moveTo(0,y2); c.lineTo(W,y2); c.stroke();
    c.lineCap='round'; [[7,'#fff'],[5,'#6A1B9A']].forEach(function(st){ c.lineWidth=st[0]; c.strokeStyle=st[1]; for(var qi=1;qi<P.length;qi++){ var pa=P[qi-1], pb=P[qi]; if(pa.z!=null&&pb.z!=null&&pa.z>=zn.lo&&pa.z<=zn.hi&&pb.z>=zn.lo&&pb.z<=zn.hi){ c.beginPath(); c.moveTo(X(pa.d),Y(pa.z)); c.lineTo(X(pb.d),Y(pb.z)); c.stroke(); if(st[0]===5) zN++; } } }); c.lineCap='butt'; }
  c.strokeStyle=ink; c.lineWidth=1.5; c.setLineDash([4,3]); c.beginPath(); c.moveTo(X(0),top); c.lineTo(X(0),bot); c.stroke(); c.setLineDash([]);
  var z0=P.filter(function(p){ return Math.abs(p.d)<1e-6; })[0]; tag(T('ΕΣΥ','YOU'),X(0),2,'center'); tag('◀ '+Math.round(SEC_M/3)+' m',4,2); tag(Math.round(SEC_M*2/3)+' m ▶',W-4,2,'right'); if(z0&&z0.z!=null) tag(T('χάρτης ','chart ')+chartTxt({z:z0.z,resM:chartZ().resM||0}),W-4,bot-20,'right');
  cv.setAttribute('aria-label',T('Τομή βυθού κατά μήκος του ντριφτ','Seabed section along the drift')+(zn?T(' · ζώνη ',' · zone ')+zn.lo+'–'+zn.hi+' m':'')); ses.pic={kind:'sec',n:zs.length,zmin:Math.min.apply(null,zs),zmax:Math.max.apply(null,zs),under:z0?z0.z:null,zone:zn?zN:null}; }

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
function rigName(r){ var k=RIGS.filter(function(x){ return x[0]===r.kind; })[0]; return (k?T(k[1],k[2]):r.kind)+' · '+r.w+' g'; }
function zState(){ var z=ses&&ses.z; if(!z) return 'none'; var age=wall()-z.wall; if(age>Z_MS) return 'old'; var f=ses.fix&&ses.trk.last&&ses.trk.last();
  if(z.lat==null||!f) return age>Z_NOPOS_MS?'old':'ok';   /* χωρίς θέση για σύγκριση δεν ξέρουμε πόσο έφυγε η βάρκα: ισχύει μόνο για λίγο */
  return B.sectGeo.dist(z.lat,z.lon,f.lat,f.lon)>Z_M?'old':'ok'; }
function setZ(v){ if(!ses) return; if(v==null){ ses.z=null; return; } var f=ses.fix&&ses.trk.last&&ses.trk.last(); ses.z={v:Math.max(1,Math.min(1500,Math.round(v))),wall:wall(),lat:f?f.lat:null,lon:f?f.lon:null}; }

/* ---------- συνεδρία: ζει έξω από την οθόνη ---------- */
function onFix(p,e){ if(!ses) return; if(e){ ses.gpsErr=e.code===1?'deny':'err'; return; } if(!p||!p.coords) return; var c=p.coords, f={t:p.timestamp,lat:c.latitude,lon:c.longitude,acc:c.accuracy};
  ses.gpsErr=''; ses.acc=c.accuracy; var r=ses.est.push(f); ses.trk.push(f); if(r==='ok'||r===undefined) ses.fix={t:p.timestamp,wall:wall()};
  ses.ev.tick(p.timestamp,ses.trk).catch(function(){});
  if(ses.grid){ var d=ses.est.get(p.timestamp); ses.gridSt=ses.grid.update({lat:f.lat,lon:f.lon,kn:d.raw&&d.raw.kn!=null?d.raw.kn:0,now:mono()}); } }
function onVis(){ if(!ses) return; if(document.hidden){ var g0=gpsNow(); ses.fix=null; if(ses.ev) ses.ev.flush(g0,ses.trk).catch(function(){}); wake(false); } else { wake(true); relock(); paint(); } }   /* στο παρασκήνιο το ρολόι τοίχου δεν είναι βάση για χρόνο στίγματος */
function onHide(){ if(ses&&ses.lock){ ses.lock.release(); ses.lock=null; ses.locked=false; } }
function wake(on){ if(!ses) return; if(on&&!ses.wl&&navigator.wakeLock&&!document.hidden){ try{ navigator.wakeLock.request('screen').then(function(l){ if(!ses||!el){ try{ l.release(); }catch(e){} return; } ses.wl=l; l.addEventListener('release',function(){ if(ses&&ses.wl===l) ses.wl=null; }); }).catch(function(){}); }catch(e){} }
  if(!on&&ses.wl){ try{ ses.wl.release(); }catch(e){} ses.wl=null; } }
function relock(){ if(!ses||ses.lock||ses.locking) return Promise.resolve(); ses.locking=true;
  return B.sectDb.lock({locks:navigator.locks}).then(function(k){ if(!ses){ k.release(); return; } ses.locking=false; ses.weak=!!k.weak; ses.locked=!!k.ok&&!k.weak; ses.lock=k.ok?k:null; paint(); }); }   /* χωρίς κλειδώματα στον browser δεν ξέρουμε αν γράφει και άλλη καρτέλα: σε αμφιβολία δεν γράφουμε (κανόνας 5, 25/12) */
function begin(){ if(ses) return Promise.resolve(ses); var A=B, u=uid();
  var s={uid:u,est:A.sectDrift.estimator(),trk:A.sectTrack.tracker({}),fix:null,acc:null,gpsErr:'',motor:false,mode:'free',nD:1,d0:wall(),next:'drop',last:null,undoPrev:null,err:'',busy:'',locked:false,weak:false,lock:null,locking:false,wl:null,ready:false,dbErr:'',picMode:'sec',pic:null,z:null,rig:loadRig(),rod:0,bk:'',rs:null,zone:loadZone(),zCue:'',zBeep:{},zOutT:null,zGoT:null,zHold:null,zp:null,pf:null,rawG:null,hadBathy:!!root.AlkyonBathy};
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
    var was=more; ses.undoPrev={next:ses.next,last:ses.last}; ses.last={id:r.id,kind:kind,wall:wall(),pos:!!r.pos,stale:!!r.stale}; ses.next=nextAfter(kind,ses.next); more=false; beep(880); if(was) draw(); else paint(); flash(kind,'done'); },
    function(){ unwait(); if(!ses) return; ses.busy=''; ses.err=T('Δεν αποθηκεύτηκε: ','Not saved: ')+L(KIND[kind]); beep(220); paint(); }); }
function flash(kind,cls){ if(!el) return; var b=el.querySelector('[data-k="'+kind+'"]'); if(!b) return; b.classList.add(cls); setTimeout(function(){ if(b.isConnected) b.classList.remove(cls); },600); }
function undo(){ if(!ses||!ses.last||ses.busy||wall()-ses.last.wall>UNDO_MS) return; var g=gpsNow(), k=ses.last.kind; ses.busy='undo';
  ses.ev.undo(g!=null?g:wall()).then(function(ok){ if(!ses) return; ses.busy=''; if(ok){ ses.err=T('Αναιρέθηκε: ','Undone: ')+L(KIND[k]); if(ses.undoPrev){ ses.next=ses.undoPrev.next; ses.last=ses.undoPrev.last; } else ses.last=null; ses.undoPrev=null; beep(440); } else ses.err=T('Η αναίρεση δεν έγινε.','Undo failed.'); paint(); },function(){ if(ses){ ses.busy=''; ses.err=T('Η αναίρεση δεν έγινε.','Undo failed.'); paint(); } }); }
function setMotor(on){ if(!ses) return; ses.motor=on; var g=gpsNow(); ses.est.mark(on?'motor_on':'motor_off',g!=null?g:undefined); beep(on?660:520); paint(); }
function setMode(m){ if(!ses) return; ses.mode=ses.est.setMode(m); sheet=''; draw(); }
function newDrift(){ if(!ses) return; var g=gpsNow(); ses.est.mark('off',g!=null?g:undefined); ses.nD++; ses.zBeep={}; ses.zCue=''; ses.zShowK=null; ses.zOutT=null; ses.zGoT=null; ses.zHold=null; ses.d0=wall(); ses.next='drop'; ses.err=''; beep(990); paint(); }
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
  if(ses.gpsErr==='deny'){ o.big=T('Χωρίς άδεια θέσης','No location permission'); o.cls='bad'; o.strip='▲ '+T('Τα πατήματα γράφονται χωρίς θέση','Taps are saved without position'); return o; }
  if(nofix){ o.big=T('Χωρίς GPS','No GPS'); var f=ses.trk.last&&ses.trk.last(); o.src=f&&ses.fix?T('χάθηκε πριν ','lost ')+dur(wall()-ses.fix.wall)+T('',' ago'):(d.why&&d.why[0]==='acc'?T('κακή ακρίβεια στίγματος','poor fix accuracy'):T('περιμένω το πρώτο στίγμα','waiting for the first fix'));
    o.cls='bad'; o.strip='▲ '+T('Τα πατήματα γράφονται χωρίς φρέσκια θέση','Taps are saved without a fresh position'); return o; }
  var acc=ses.acc!=null?'GPS ±'+Math.round(ses.acc)+' m':'GPS';
  if(blocked){ o.big=ses.motor?T('Μοτέρ πλώρης','Bow motor'):L(MODES.filter(function(m){ return m[0]===ses.mode; })[0].slice(1)); o.src=acc; o.strip='… '+T('Έτσι δεν υπολογίζεται ντριφτ · η θέση γράφεται','No drift is measured like this · position is saved'); return o; }
  if(d.state==='stable'&&d.kn!=null){ o.big=T('Πάω προς ','Drifting ')+dirName(d.dir); o.l2='~'+round10(d.dir)+'° · '+d.kn.toFixed(1).replace('.',T(',','.'))+' kn'; o.src='GPS'; o.cls='ok';
    o.strip='● '+T('Σταθερό · μέτρηση ','Stable · measured over ')+Math.max(1,Math.round(d.winSec/60))+T(' λεπτών',' min')+(ses.mode==='drogue'?T(' · πλωτή άγκυρα',' · drift sock'):''); return o; }
  o.big=T('Υπολογίζω…','Working it out…'); o.src=T('ντριφτ · ','drift · ')+acc; o.strip='… '+(d.state==='settling'?T('Η βάρκα ακόμη τσουλά','Boat still coasting'):T('Χωρίς κατεύθυνση ακόμη','No direction yet')); return o; }
function btn(kind,cls){ return h('button',{type:'button','data-k':kind,class:cls||'',text:L(KIND[kind]),onclick:function(e){ press(kind,e.currentTarget); }}); }
function hold(label,sub,fn,k){ var tm=0, b=h('button',{type:'button','data-k':k},label,h('small',{text:sub})); function up(){ if(tm){ clearTimeout(tm); tm=0; b.classList.remove('wait'); } }
  b.addEventListener('pointerdown',function(){ up(); b.classList.add('wait'); tm=setTimeout(function(){ tm=0; b.classList.remove('wait'); fn(); },HOLD_MS); }); ['pointerup','pointerleave','pointercancel'].forEach(function(n){ b.addEventListener(n,up); }); return b; }
function draw(){ if(!el||!ses) return; el.textContent='';
  var u={}, top=h('div',{class:'sxtop'});
  u.title=h('b'); top.append(h('div',{class:'sxhd'},u.title,hold(T('Νέο ντριφτ','New drift'),T('κράτα 1″','hold 1 s'),newDrift,'newdrift'),hold(T('Τέλος','End'),T('κράτα 1″','hold 1 s'),close,'end')));
  u.big=h('div',{class:'sxbig'}); u.l2=h('div',{class:'sxl2'}); u.src=h('div',{class:'sxsrc'});
  u.mot=h('button',{type:'button',class:'sxmot','data-k':'motor',onclick:function(){ setMotor(!ses.motor); }});
  top.append(h('div',{class:'sxgo'},h('div',{},u.big,u.l2,u.src),u.mot,h('button',{type:'button',class:'sxmd','data-k':'mode','aria-label':T('Τρόπος κίνησης','Movement mode'),onclick:function(){ sheet=sheet==='mode'?'':'mode'; draw(); }},h('b',{text:'⋯'}),T('τρόπος','mode'))));
  u.strip=h('div',{class:'sxst',role:'status'}); top.append(u.strip);
  u.zc=h('button',{type:'button',class:'sxcell','data-k':'z',onclick:function(){ sheet='z'; ses.zEdit=ses.z?ses.z.v:50; draw(); }}); u.rc=h('button',{type:'button',class:'sxcell','data-k':'rig',onclick:function(){ sheet='rig'; ses.rigEdit=ses.rig?{kind:ses.rig.kind,w:ses.rig.w}:{kind:'slow',w:150}; draw(); }});
  u.cv=h('canvas',{role:'img'}); var seg=function(k,a,b){ return h('button',{type:'button','data-pic':k,class:ses.picMode===k?'sxon':'','aria-pressed':ses.picMode===k?'true':'false',text:T(a,b),onclick:function(){ ses.picMode=k; draw(); }}); };
  u.zn=h('button',{type:'button',class:'sxzn','data-k':'zone','aria-live':'polite',onclick:function(){ var gt=gpsNow(); if(ses.zp&&ses.zp.go&&ses.zGoT!=null&&gt!=null&&gt-ses.zGoT<ZHOLD_MS) return;   /* τα πρώτα 20 s του «ΡΙΞΕ» το πάτημα ΔΕΝ ανοίγει ρυθμίσεις: ο ψαράς θα έχανε το πέρασμα */ sheet='zone'; var cz=chartZ(), c0=zState()==='ok'?ses.z.v:(cz.z!=null?Math.round(cz.z):50); ses.zoneEdit=ses.zone?{lo:ses.zone.lo,hi:ses.zone.hi}:{lo:Math.max(1,c0-5),hi:c0+5}; draw(); }});
  u.info=h('div',{class:'sxinfo'}); u.fr=h('div',{class:'sxfr'},h('div',{class:'sxtwo'},u.zc,u.rc),h('div',{class:'sxzr'},u.zn,h('div',{class:'sxseg'},seg('map','Χάρτης','Map'),seg('sec','Τομή','Section'))),h('div',{class:'sxpic'},u.cv)); top.append(u.fr);
  u.lastT=h('span'); u.un=h('button',{type:'button',class:'sxun','data-k':'undo',text:'↩ '+T('Αναίρεση','Undo'),onclick:undo});
  u.last=h('div',{class:'sxlast'},u.lastT,u.un,h('button',{type:'button',class:'sxmore','data-k':'more','aria-expanded':more?'true':'false',text:T('Άλλα','More')+(more?' ▾':' ›'),onclick:function(){ more=!more; draw(); }})); top.append(u.last);
  var bot=h('div',{class:'sxbot'}); if(more) bot.append(h('div',{class:'sxr3'},btn('nobottom'),btn('lost'),btn('snag')));
  bot.append(h('div',{class:'sxr2'},btn('bottom'),btn('bite'),btn('fish'),btn('up')),btn('drop','sxmain'));
  el.append(top,bot);
  var shut=function(){ sheet=''; if(ses){ ses.bkFile=null; ses.rs=null; } draw(); }, X=function(){ return h('button',{type:'button','data-k':'shut',text:T('Κλείσιμο','Close'),onclick:shut}); }, sh;
  if(sheet==='mode'){ sh=h('div',{class:'sxsheet',role:'dialog','aria-label':T('Τρόπος κίνησης','Movement mode')}); MODES.forEach(function(m){ sh.append(h('button',{type:'button','data-mode':m[0],class:ses.mode===m[0]?'sel':'',text:T(m[1],m[2]),onclick:function(){ setMode(m[0]); }})); });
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
  u.title.textContent=T('Ντριφτ ','Drift ')+ses.nD+' · '+dur(wall()-ses.d0);
  u.big.textContent=v.big; u.l2.textContent=v.l2; u.src.textContent=v.src; u.strip.textContent=v.strip; u.strip.className='sxst '+v.cls;
  u.mot.textContent=''; u.mot.append(T('Μοτέρ πλώρης','Bow motor'),h('b',{text:ses.motor?'ON':'OFF'}));   /* Dinos 25/12 08:02: ολόκληρο το όνομα, για να μη μπερδεύεται με τη μηχανή */ u.mot.classList.toggle('sxon',ses.motor); u.mot.setAttribute('aria-pressed',ses.motor?'true':'false');
  var d=ses.est.get(gpsNow()!=null?gpsNow():undefined), st=ses.trk.stats?ses.trk.stats():null;
  var zs=zState(), cz=zs==='ok'?null:chartZ(), lab, val, old=false;   /* σειρά: φρέσκο βυθόμετρο → χάρτης → παλιό βυθόμετρο → τίποτα */
  if(zs==='ok'){ lab=T('ΚΑΤΩ ΣΟΥ · ΒΥΘΟΜΕΤΡΟ','UNDER YOU · SOUNDER'); val=ses.z.v+' m'; }
  else if(cz&&cz.z!=null){ lab=cz.resM>60?T('ΧΑΡΤΗΣ · αδρός','CHART · coarse'):T('ΚΑΤΩ ΣΟΥ · ΧΑΡΤΗΣ','UNDER YOU · CHART'); val=chartTxt(cz); }
  else if(zs==='old'){ lab=T('ΒΥΘΟΜΕΤΡΟ · πάτα ξανά','SOUNDER · set again'); val=ses.z.v+' m'+T(' · παλιό',' · old'); old=true; }
  else { lab=cz&&cz.why==='land'?T('ΧΑΡΤΗΣ: στεριά','CHART: land'):cz&&cz.why==='no-data'&&ses.gridSt&&(ses.gridSt.state==='ok'||ses.gridSt.state==='edge')?T('ΧΑΡΤΗΣ: χωρίς κάλυψη','CHART: no cover'):cz&&ses.gridSt&&ses.gridSt.state==='failed'&&ses.gridSt.err!=='no-cover'?T('ΧΑΡΤΗΣ: χωρίς σήμα','CHART: no signal'):T('ΚΑΤΩ ΣΟΥ','UNDER YOU'); val=T('βάλε βάθος','set depth'); }
  u.zc.textContent=''; u.zc.append(h('small',{text:lab+' ›'}),h('b',{text:val})); u.zc.classList.toggle('old',old);
  u.rc.textContent=''; u.rc.append(h('small',{text:T('ΑΡΜΑΤΩΣΙΑ','RIG')+(ses.rod?' · '+T('καλάμι ','rod ')+ses.rod:'')+' ›'}),h('b',{text:ses.rig?rigName(ses.rig):T('δεν δηλώθηκε','not stated')}));
  if(root.AlkyonBathy&&!ses.hadBathy&&ses.grid){ ses.hadBathy=true; try{ ses.grid.clear(); }catch(e){} }   /* ο Χάρτης άνοιξε μέσα στη συνεδρία: ξαναφόρτωσε, τώρα και με EMODnet */
  var zp=zonePlan(), act=!!zp.go||zp.cue==='reel'||zp.cue==='ready', wr=zp.cue==='leave'&&!zp.cast||zp.cue==='mismatch'||zp.cue==='unknown'; ses.zp=zp;
  /* σταθεροποίηση: αλλαγή ανάμεσα σε ΜΗ κρίσιμες ενδείξεις (ζώνη σε / κοντά / περίμενε / απέχει / καμία / άγνωστος…) φαίνεται μόνο αν κρατήσει 3 χτύπους· το «ΡΙΞΕ», το «Μέσα», το σβήσιμό τους και κάθε νέα ζώνη φαίνονται αμέσως */
  var real=zp, dk=zp.cue+(zp.cast?'c':''), soft=!zp.go&&zp.cue!=='in'&&zp.cue!=='leave'&&zp.cue!==''; if(ses.zShowK==null||!soft||!ses.zShowSoft||dk===ses.zShowK){ ses.zShowK=dk; ses.zShowSoft=soft; ses.zPend=null; ses.zShowP=zp; }
  else { if(ses.zPend!==dk){ ses.zPend=dk; ses.zPendN=1; } else ses.zPendN++; if(ses.zPendN>=3){ ses.zShowK=dk; ses.zPend=null; ses.zShowP=zp; } else zp=ses.zShowP||zp; }
  act=!!zp.go||zp.cue==='reel'||zp.cue==='ready'; wr=zp.cue==='leave'&&!zp.cast||zp.cue==='mismatch'||zp.cue==='unknown';
  var zl=(ses.zone?T('ΖΩΝΗ ','ZONE ')+ses.zone.lo+'–'+ses.zone.hi+' m':T('ΖΩΝΗ ΣΤΟΧΟΥ','TARGET ZONE'))+(zp.go?'':' ✎'), zt=zoneTxt(zp); if(u.zn._k!==zl+'|'+zt){ u.zn._k=zl+'|'+zt; u.zn.textContent=''; u.zn.append(h('small',{text:zl}),h('b',{text:zt})); }   /* το κείμενο αλλάζει στο DOM μόνο όταν αλλάζει: ο αναγνώστης οθόνης δεν το επαναλαμβάνει κάθε δευτερόλεπτο */
  u.zn.classList.toggle('big',act); u.zn.classList.toggle('go',!!zp.go&&zp.cue==='in'); u.zn.classList.toggle('in',(zp.cue==='in'||zp.cue==='leave'&&zp.cast)&&!zp.go); u.zn.classList.toggle('warn',wr);
  /* ήχος ΜΙΑ φορά ανά πέρασμα: «ετοιμάσου» ένα μπιπ, «ρίξε» διπλό μπιπ και δόνηση. Οι σημαίες ξαναγεμίζουν μόνο όταν η ζώνη δεν είναι πια μπροστά, με νέο ντριφτ ή νέα ζώνη· απώλεια στίγματος δεν τις μηδενίζει */
  zp=real; var zb=ses.zBeep||(ses.zBeep={}), gz=gpsNow(), inz=zp.cue==='in'||zp.cue==='leave';
  if(zb.go&&!zp.go) zb.off=1;   /* το «ΡΙΞΕ» ανάβει ΜΙΑ φορά ανά πέρασμα: αν σβήσει (βγαίνεις, χάθηκε το στίγμα, θόρυβος στο όριο) δεν ξανανάβει ώσπου να ξαναοπλιστεί */
  if(inz) ses.zOutT=null; else if(zb.go&&gz!=null){ if(ses.zOutT==null) ses.zOutT=gz; else if(gz-ses.zOutT>ZHOLD_MS){ ses.zBeep=zb={}; ses.zOutT=null; ses.zGoT=null; ses.zCue=''; } }   /* βγήκες από τη ζώνη για πάνω από 20 s: η επόμενη είσοδος (δεύτερη ζώνη στο ίδιο ντριφτ) ειδοποιεί ξανά */
  if(zp.cue===''||((zp.cue==='far'||zp.cue==='drop')&&!zb.go)){ ses.zBeep=zb={}; ses.zGoT=null; }   /* μετά το «ΡΙΞΕ» η επανόπλιση γίνεται ΜΟΝΟ με τον κανόνα των 20 s έξω: ένα άλμα στίγματος δεν ξαναχτυπά */
  { if(zp.cue==='ready'&&!zb.ready){ zb.ready=1; beep(700,0.3,0.6); }
    if(zp.go&&zp.cue==='in'&&!zb.go){ zb.go=1; var gh=gpsNow(); ses.zHold=gh!=null?gh+ZHOLD_MS:null; ses.zGoT=gh;   /* 20 s (χρόνος GPS) μετά το «ρίξε» η ένδειξη δεν σβήνει για θόρυβο στίγματος στο όριο της ζώνης */ [0,550,1100].forEach(function(dl){ setTimeout(function(){ beep(990,0.4,1); },dl); }); try{ if(navigator.vibrate) navigator.vibrate([400,150,400,150,400]); }catch(e){} }   /* τρία μπιπ 0,4 s σε πλήρη ένταση: με αέρα το κοντό μπιπ δεν ακούγεται, και στο iPhone ο ήχος είναι το μόνο σήμα */ }
  if(zp.cue==='in'||zp.cue==='leave'||zp.cue==='ready'||zp.cue==='reel'||zp.cue==='drop'||zp.cue==='dist'||zp.cue==='far'||zp.cue==='') ses.zCue=zp.cue;   /* το «περιμένω» (χωρίς στίγμα για λίγο) δεν σβήνει την υστέρηση */
  u.info.textContent=(w?w+' ':'')+T('Δοκιμή διαχειριστή · στίγματα ','Admin test · fixes ')+(st&&st.ok!=null?st.ok:'–')+' · '+T('παράθυρο ','window ')+(d.winSec||0)+' s'+((d.why||[]).length?' · '+d.why.join(','):'')+(ses.gridSt?' · '+T('χάρτης ','chart ')+ses.gridSt.state+(ses.gridSt.resM?' '+ses.gridSt.resM+' m':''):'');
  var ok=!ses.err||/^(Αναιρέθηκε|Undone)/.test(ses.err); u.last.classList.toggle('err',!!ses.err&&!ok||!!w);
  u.lastT.textContent=w?w:ses.err?ses.err:ses.last?'✓ '+L(KIND[ses.last.kind])+' · '+hm(ses.last.wall)+(ses.last.pos?(ses.last.stale?T(' · παλιά θέση',' · old position'):''):T(' · χωρίς θέση',' · no position')):T('Κανένα συμβάν ακόμη','No event yet');
  u.un.classList.toggle('off',!(ses.last&&wall()-ses.last.wall<=UNDO_MS));
  drawPic();
  Array.prototype.forEach.call(el.querySelectorAll('.sxbot [data-k]'),function(b){ b.classList.toggle('next',b.getAttribute('data-k')===ses.next&&!w); }); }
function open(){ css(); return B.loadScripts(DEPS).then(begin).then(function(){ if(!el){ el=h('section',{class:'sx','aria-label':T('Τομή · Ντριφτ','Section · Drift')}); document.body.appendChild(el); } more=false; sheet=''; wake(true); draw(); if(tick) clearInterval(tick); tick=setInterval(paint,1000); return true; }); }
function close(){ if(tick){ clearInterval(tick); tick=null; } if(el){ el.remove(); el=null; } end(); }
B.sectUI={open:open,close:close,on:function(){ return !!el; },_t:{fineAt:fineAt,restoreRead:restoreRead,restoreGo:restoreGo,zone:function(){ return ses&&ses.zone; },setZone:setZone,zonePlan:zonePlan,zoneTxt:zoneTxt,state:function(){ return ses; },press:press,undo:undo,setMotor:setMotor,setMode:setMode,newDrift:newDrift,setZ:setZ,zState:zState,chartZ:function(){ return ses?chartZ():null; },pic:function(){ return ses?ses.pic:null; },setLoad:function(fn){ testLoad=fn; },view:function(){ return ses?view():null; },fix:onFix,paint:paint,KIND:KIND}};
})(typeof globalThis!=='undefined'?globalThis:this);
