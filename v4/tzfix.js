/* Alkyon 4 · m-tz-repair (Dinos 30/12/2026 19:07 «Ναι» μόνο για κώδικα· brief claude/alkyon-m-tz-repair-brief-2026-12-30.md v3).
   43 παλιά ψάρια θερινής ώρας γράφτηκαν χειμώνα με tz 120 αντί 180 (η φόρμα διορθώθηκε στο 1.14.261): η ώρα που έγραψε ο ψαράς είναι σωστή, η ΣΤΙΓΜΗ
   είναι 1 ώρα αργότερα, άρα και ο καιρός. Μαζί 27 έξοδοι που έφτιαξε το tripfill.js, ακριβώς ±60′ γύρω από αυτά.
   - ΚΛΕΙΣΤΟ: ξεκινά μόνο με B.flagOn('tzrepair') (flags.json "on", ανά λογαριασμό) ΚΑΙ με το «Διόρθωση τώρα» του χρήστη.
   - ΑΥΤΟΜΑΤΑ (m-tz-auto, Dinos 1/1/2027 06:49: οι testers είναι φίλοι, χωρίς μήνυμα): με δεύτερο κλειστό διακόπτη 'tzauto' στον ίδιο λογαριασμό γίνεται χωρίς ερώτηση
     και χωρίς μήνυμα. Μένουν η γραμμή «Αναίρεση διόρθωσης» και το μήνυμα για γεμάτο χώρο. Το αυτόματο «go» έχει σημάδι a=1: αν κλείσει το 'tzauto' σταματά, και μετά
     ξαναρωτά. Ό,τι αναιρέθηκε μένει έτσι σε κάθε κινητό (σημάδι στην εγγραφή)· το «Όχι, άφησέ τα» ισχύει μόνο στο κινητό που πατήθηκε.
   - Διπλός έλεγχος: κλειστή λίστα (αποτυπώματα των id, όχι τα id: το repo είναι δημόσιο) ΚΑΙ κανόνας. Αν δεν συμφωνούν, η εγγραφή δεν αγγίζεται.
   - Πρώτα έρχεται όλος ο νέος καιρός, μετά ΜΙΑ αποθήκευση με όλα τα πεδία και αντίγραφο των παλιών (tz0 στο ψάρι, ms0 στην έξοδο).
   - Ποτέ δεν αλλάζουν: ημερομηνία, ώρα, είδος, κιλά, μήκος, θέση, σημειώσεις, φωτογραφίες, seaObs, win, cond1, βαρόμετρο.
   - Αντέχει δύο κινητά μαζί: κάθε αλλαγή ξεκινά από τις παλιές τιμές του αντιγράφου, ποτέ «άλλη μία ώρα πίσω». */
(function(){
'use strict';
var B=window.AK, T=B.T, h=B.h, ls=B.ls, H=3600000, FIX=Date.UTC(2026,11,13), KEY='alkyon-v4-tzfix', KEEP=60*86400000, FINE=85*86400000, MAXASK=3;
var LB=' 10zb006l1nu 11lgev96726 11xdzxozuxn 13ru4e4yeee 151iry9as42 1cqm3zfdwds 1dsdurs73pa 1dz436l8v56 1e3q2zu9swb 1ff08llqdtn 1gldq7a9egy 1h6mtuqekf3 1hbwwumxhye 1he15j9yk3i 1hoo0dexhjb 1mk8xw8kss3 1ntvxzoh3ho 1sj6onq69j4 1vezfs2oj56 1yk9grmadke 1yxn69omnnd 20d5ipfzwph 26tjzmvw5e2 27dn99bxrtb 29e1l2k22t 2aravu5v42p 2bb744cxlev 4ojq442uvc 5a9a74s5l1 5x2huhkvgl b4g5bz47gc c5to7tm90n hobuk6jppo jw3rohjf76 k9v43jj6uz msnz7xrpcs nfsv9aeawj op4f6nsmj5 pio5inqjj0 vnrg8kapao x4slxhkrhs x8o8kpk0kx z24wqieb73 ', LT=' 11i8vjplvb3 1424a60bo6m 14wcsteyfvs 185fizakoek 1ggg09pwtfe 1xb85sw8jm8 1y50km7siie 201isyr3mi5 2306l4m425x 24zdhrwow7f 2c7zluutq31 2k8qvtn03v 321n74q0hh 341m69u0xw 7zdgp9otms 8lob5n4ox9 906o3a7c83 bs480v1m3s f590xncdzi i7w3q1n0fz igapuiofp7 jlfb1798f9 mh0gm7k9cj s6xji63yuq xzp9oiaeob yhj05qnqgf zmb4jpgquo ';
var KEEP2=['ptrend','wind'];
var CK=['wind','wdeg','gust','wave','wavePeriod','press','ptrend','cloud','temp','sst','tide'];   /* πεδία που μένουν κενά (null) όταν δεν υπάρχουν στοιχεία */
var FX=B.tzh.FX;
function S(){ return B.store; }
function sess(){ var s=null; try{ s=B.cloud&&B.cloud.session&&B.cloud.session(); }catch(e){} return s&&s.uid?s:null; }
function inL(L,id){ return L.indexOf(' '+B.flagId(String(id))+' ')>=0; }
function num(v){ return typeof v==='number'&&isFinite(v)?v:null; }
function off(ms){ return -new Date(ms).getTimezoneOffset(); }
function born(id){ var n=parseInt(String(id||'').slice(0,8),36); return n>1.6e12&&n<2.1e12?n:null; }
function fixed(o){ return !!(o&&o.st==='done'); }

function auto(){ return B.flagOn('tzrepair')&&B.flagOn('tzauto'); }

/* ---------- ποια ---------- */
function rule(b){ if(b.gear||b.src==='watch'||b.tzn||b.tz0||num(b.tz)==null||!b.date||!b.time||num(b.lat)==null||num(b.lon)==null) return false;
  if(b.lat<33||b.lat>42||b.lon<19||b.lon>36) return false;                     /* Κύπρος / Ελλάδα */
  var c=born(b.id), w=new Date(b.date+'T'+String(b.time).slice(0,5)).getTime(); if(!c||c>=FIX||!isFinite(w)) return false;
  return off(c)===b.tz&&off(w)===b.tz+60; }
function okBite(b){ return !!b&&!b.deleted&&inL(LB,b.id)&&rule(b); }
/* στιγμή πριν από τη διόρθωση, και για ψάρι που διορθώθηκε ήδη */
function oldMs(b){ return B.biteMs(fixed(b.tz0)?Object.assign({},b,{tz:b.tz0.f.tz}):b); }
/* ψάρια της εξόδου με τις παλιές στιγμές. all=true: δέχεται και όσα δεν διορθώθηκαν ακόμη (για το μέτρημα στην αρχή) */
function okTrip(t,all){ if(!t||t.deleted||!t.fromCatches||t.sid||t.ms0||t.gear||!(t.startMs>0)||!(t.endMs>t.startMs)||!inL(LT,t.id)) return false;
  var L=S().raw('bites').filter(function(b){ if(!b||b.deleted||b.gear||!b.date||!b.time) return false; var m=oldMs(b); return m>=t.startMs&&m<=t.endMs; }), a=L.map(oldMs);
  return L.length>0&&L.every(function(b){ return (fixed(b.tz0)&&inL(LB,b.id)&&B.biteMs(b)===oldMs(b)-H)||(all&&okBite(b)); })&&Math.min.apply(null,a)-H===t.startMs&&Math.max.apply(null,a)+H===t.endMs; }
function todoB(){ return S().raw('bites').filter(okBite); }
function todoT(all){ return S().raw('trips').filter(function(t){ return okTrip(t,all); }); }

/* ---------- νέος καιρός για τη στιγμή ms (δεν γράφει τίποτα) ---------- */
function later(w){ var e=new Error('later '+w); e.later=1; return e; }
/* καιρός από λεπτό πλέγμα που δεν δίνεται πια (> 85 μέρες): άνεμος και πίεση από τη σειρά που έχει ήδη το ψάρι (wx, βήμα 30′, −1 ώρα = 2 θέσεις πριν).
   Ό,τι δεν φτάνει η σειρά μένει κενό· ποτέ διαφορά ανάμεσα σε δύο πηγές. */
function fine(b,ms){ var w=b.wx, c=b.cond; var br=born(b.id); if(c?c.src!=='fcpast':!(br&&br-ms<FINE-5*86400000)) return false;   /* χωρίς cond: γράφτηκε μέσα στις 80 μέρες → το wx του είναι από το λεπτό πλέγμα */
  return !!(Date.now()-ms>=FINE-6*H&&w&&w.v===1&&w.t0===ms+H&&Array.isArray(w.w)&&w.w.length===13&&num(w.w[4])!=null&&num(w.p&&w.p[4])!=null); }
function fromWx(b,ms,o){ var w=b.wx, i=4, BW=window.AlkyonBiteWx, f=o.flat, c=o.cond, r=function(v){ return num(v)==null?null:Math.round(v); }, sh=function(a){ return [null,null].concat((a||[]).slice(0,11)); };
  var fl={wind:r(w.w[i]),wdeg:r(w.d&&w.d[i]),gust:r(w.g&&w.g[i]),press:w.p[i],wave:f.wave,wavePeriod:f.wavePeriod,sst:f.sst,tide:f.tide};
  var cd={v:2,src:'fcpast',gv:c.gv,at:c.at,ll:b.cond&&b.cond.ll||c.ll,wv:'open',waveM:c.waveM,waveLoc:null,wf:1,cloudPct:null,dP3h:null,tide:c.tide,pre:null,aft:null,aftSrc:null,fix:c.fix};
  var m=BW.moonLight(ms,b.lat,b.lon,null), nw={v:1,t0:ms,la:w.la,lo:w.lo,p:sh(w.p),w:sh(w.w),g:sh(w.g),d:sh(w.d),fc:false,c:null,m:m};
  return BW.satCloud(b.lat,b.lon,ms,m).catch(function(){ return null; }).then(function(s){ nw.s=s||null; return {flat:fl,cond:cd,wx:nw}; }); }
function calc(b,ms){ var la=b.lat, lo=b.lon, BW=window.AlkyonBiteWx, fn=fine(b,ms);
  return B.oldCond.calc(la,lo,ms,{wave:b.wave,wind:b.wind,press:b.press}).then(function(o){
    if(!o||num(o.flat.wind)==null||num(o.flat.press)==null) throw later('wind'); if(o.seaErr) throw later('sea');
    return B.pdynJob.calc(b,ms).then(function(pd){ if(!pd) throw later('pdyn'); if(pd.seaErr) throw later('sea');
      return (fn?fromWx(b,ms,o):BW.fetch(la,lo,ms).then(function(w){ return {flat:o.flat,cond:o.cond,wx:w}; })).then(function(x){
        var p={}; CK.forEach(function(k){ if(x.flat[k]!=null) p[k]=x.flat[k]; }); p.cond=x.cond; p.pdyn=pd.pdyn; p.cdyn=pd.cdyn;
        if(x.wx) Object.assign(p,BW.wxPatch(Object.assign({},b,{cloud:p.cloud,cloudPct:null}),x.wx)); else p.wxNA=true;
        if(fn) delete p.cloud;
        return p; }); }); }); }

/* ---------- αποθήκευση ---------- */
function keep(o,K){ var f={}; K.forEach(function(k){ if(o[k]!==undefined) f[k]=o[k]; }); return f; }
function put(o,f,K){ var n=Object.assign({},o); K.forEach(function(k){ if(f[k]===undefined) delete n[k]; else n[k]=f[k]; }); return n; }
/* Dinos 1/1/2027 11:01 «Συμφωνώ»: το Open-Meteo δεν δίνει πια στάθμη και ρεύμα πριν από τις 8/11/2025. Όπου λείπουν, μένει η παλιά τιμή (μιας ώρας αργότερα), όχι κενό·
   σημειώνεται στο tz0.kt: όσα πεδία είναι εκεί αφορούν στιγμή +60′, όχι για στατιστική μάθηση. Οι καμπές κρατούν την αληθινή τους ώρα: αφού η στιγμή πάει 60′ πίσω, όσες ήταν μπροστά απέχουν +60′ και όσες ήταν πίσω −60′. */
function back(x){ return x&&x.ago>60?Object.assign({},x,{ago:x.ago-60}):null; }
function lacks(n,f){ var k=[]; if(n.tide==null&&f.tide!=null) k.push('tide'); if(!(n.cdyn&&n.cdyn.cur)&&f.cdyn&&f.cdyn.cur) k.push('cur'); return k; }
function keepSea(n,f){ var k=lacks(n,f), t, c;
  if(k.indexOf('tide')>=0){ n.tide=f.tide; n.cond=Object.assign({},n.cond,{tide:f.tide}); t=f.cond&&f.cond.aft&&num(f.cond.aft.tideTurn); if(n.cond.aft) n.cond.aft=Object.assign({},n.cond.aft,{tideTurn:t>0&&t<=660?t+60:null}); }
  if(k.indexOf('cur')>=0){ c=f.cdyn.cur; n.cdyn=Object.assign({},n.cdyn||{v:f.cdyn.v,wind:null,sst:null,at:Date.now()},{cur:Object.assign({},c,{turn:back(c.turn),shift:back(c.shift)})}); delete n.cdyn.na; }
  return k; }
function build(b,p){ var n=put(b,{},FX); FX.forEach(function(k){ if(p[k]!==undefined&&p[k]!==null) n[k]=p[k]; else if(CK.indexOf(k)>=0) n[k]=null; });
  n.tz=b.tz+60; n.tzn=B.tzh.zone().tzn||''; n.hist=true; delete n.condNeed; var kt=keepSea(n,b); n.cond=Object.assign({},n.cond,{fp:B.oldCond.fp(n)});
  n.tz0={v:1,st:'done',at:Date.now(),k:[b.date,b.time,b.lat,b.lon],f:keep(b,FX)}; if(kt.length) n.tz0.kt=kt; return n; }
function full(){ var e=new Error('full'); e.full=1; return e; }
function stop(w){ var e=new Error('stop '+w); e.stop=1; return e; }
/* ανοιχτό φύλλο ή σελίδα κρατά παλιό αντίγραφο της εγγραφής: καμία αποθήκευση όσο υπάρχει. Ούτε σε έξοδο, ούτε με MOB */
function quiet(){ if(document.hidden||document.querySelector('.sheet.on,.sppage,.spk,.camov,.onb,.mcdrw.open')) return false;
  try{ if(B.trip&&B.trip.active&&B.trip.active()) return false; if(B.mobLive&&B.mobLive()) return false; }catch(e){ return false; } return true; }
var uid0='', au=false, POLL=1500, GAP=900;
function wait(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }
function ready(){ var s=sess(); if(!s||s.uid!==uid0) return Promise.reject(stop('account')); if(!B.flagOn('tzrepair')||(au&&!auto())) return Promise.reject(stop('flag')); if(navigator.onLine===false) return Promise.reject(stop('offline'));
  return quiet()?Promise.resolve():wait(POLL).then(ready); }
function fixBite(id,n){ var b=S().get('bites',id); if(!okBite(b)) return Promise.resolve(false); var u=b._u, ms=B.biteMs(b)-H;
  return calc(b,ms).then(function(p){ return ready().then(function(){ var cur=S().get('bites',id); if(!okBite(cur)) return false;
    if(cur._u!==u){ if(n>=2) throw later('busy'); return fixBite(id,n+1); }   /* άλλαξε στο μεταξύ (σημείωση, βάρος, θέση): από την αρχή */
    var nx=build(cur,p); if(B.biteMs(nx)!==ms) throw later('ms'); if(!S().save('bites',nx,{quiet:true})) throw full(); return true; }); }); }
/* τα ψάρια της, με τη σειρά τους */
function first(t){ return S().raw('bites').filter(function(b){ if(!b||b.deleted||b.gear||!b.date||!b.time) return false; var m=oldMs(b); return m>=t.startMs&&m<=t.endMs; }).sort(function(a,b){ return oldMs(a)-oldMs(b); })[0]||{}; }
function fixTrips(){ var n=0; todoT(false).forEach(function(t){ var c=t.cond0||null, b0=first(t), nx=Object.assign({},t,{startMs:t.startMs-H,endMs:t.endMs-H});
    nx.ms0={v:1,st:'done',at:Date.now(),s:t.startMs,e:t.endMs,f:keep(t,['hc','condH'])}; if(c) nx.ms0.c=keep(c,KEEP2);
    delete nx.hc; delete nx.condH; if(c) nx.cond0=Object.assign({},c,{ptrend:b0.ptrend||null,wind:num(b0.wind)});   /* όπως το tripfill.js, από το διορθωμένο πρώτο ψάρι: για εξόδους > 85 ημερών (χωρίς condH) είναι η μόνη πηγή της προσωπικής πρόγνωσης. Η θέση μένει· το hc ξαναγίνεται από το rate.js */
    if(!S().save('trips',nx,{quiet:true})) throw full(); n++; });
  return n; }

/* ---------- όλο μαζί ---------- */
/* πλήρης λήψη που ξεκίνησε ΤΩΡΑ και τελείωσε χωρίς σφάλμα, αλλιώς δεν ξεκινάμε */
function syncAll(n){ var t0=Date.now(), C=B.cloud; try{ localStorage.removeItem('alkyon-sync-full'); }catch(e){}
  return Promise.resolve(C.sync(true)).then(function(){ var st=C.state()||{}, f=ls.get('alkyon-sync-full',null), s=sess();
    if(!st.err&&f&&s&&f.uid===s.uid&&f.t>=t0) return true; if(n>0) return wait(POLL).then(function(){ return syncAll(n-1); }); throw stop('sync'); }); }
var busy=null;
function run(){ if(busy) return busy; var s=sess(); if(!s) return Promise.resolve(null); uid0=s.uid; au=!!mine().a; var R={b:0,t:0,left:0,why:'',q:au};
  busy=ready().then(function(){ return syncAll(2); }).then(function(){ var L=todoB().map(function(b){ return b.id; });
      return L.reduce(function(p,id){ return p.then(function(){ return ready(); }).then(function(){ return fixBite(id,0).catch(function(e){ if(e.stop||e.full) throw e; R.why=e.message; return false; }); })
        .then(function(y){ if(y){ R.b++; R.t+=fixTrips(); } return wait(GAP); }); },Promise.resolve()); })
    .then(function(){ return ready(); }).then(function(){ R.t+=fixTrips(); })   /* και όσες έμειναν από διακοπή στη μέση */
    .catch(function(e){ R.why=e&&e.message||'?'; R.full=!!(e&&e.full); R.stop=!!(e&&e.stop); })
    .then(function(){ busy=null; R.left=todoB().length; R.leftT=todoT(true).length; var s1=sess(); if(!s1||s1.uid!==uid0) return null;   /* άλλαξε λογαριασμός όσο έτρεχε: τίποτα δεν γράφεται στον άλλον, ούτε μήνυμα */ var st=mine(); st.z=R.b||R.t?0:(st.z||0)+(R.q&&R.stop?0:1);   /* αυτόματα: κακό σήμα ή διακόπτης δεν μετρούν, αλλιώς θα σταματούσε για πάντα χωρίς να το ξέρει κανείς */    /* 6 φορές στη σειρά χωρίς καμία πρόοδο: σταματά να ξαναδοκιμάζει μόνο του */
      st.st=!(R.left||R.leftT)?'done':st.z>=6?'stuck':'go'; setMine(st); if(R.t){ try{ B.rateJob.step(); }catch(e){} } if(R.b||R.t) B.emit('store','alkyon-bites'); return R; });
  return busy; }
/* ψάρια που διορθώθηκαν με την 1.14.397 και έμειναν χωρίς παλίρροια ή ρεύμα: γυρίζουν από το αντίγραφό τους, μία φορά. Ό,τι άλλαξε ή αναίρεσε ο ψαράς δεν αγγίζεται */
function lost(){ return S().raw('bites').filter(function(b){ return canB(b)&&!b.tz0.kt&&lacks(b,b.tz0.f).length>0; }); }
var tried=false;
function refill(){ if(busy) return busy; var s=sess(), n=0; if(!s) return Promise.resolve(0); uid0=s.uid; au=false; tried=true;
  busy=ready().then(function(){ return syncAll(2); }).then(ready).then(function(){ lost().forEach(function(b){ var x=Object.assign({},b), k=keepSea(x,b.tz0.f); x.cond=Object.assign({},x.cond,{fp:B.oldCond.fp(x)}); x.tz0=Object.assign({},b.tz0,{kt:k}); if(!S().save('bites',x,{quiet:true})) throw full(); n++; }); })
    .catch(function(){}).then(function(){ busy=null; if(n) B.emit('store','alkyon-bites'); return n; });
  return busy; }
/* η απάντηση ανά λογαριασμό (κοινό κινητό) */
function mine(){ var s=sess(), a=ls.get(KEY,null)||{}; return s&&a[s.uid]||{st:'',n:0}; }
function setMine(st){ var s=sess(), a=ls.get(KEY,null)||{}; if(!s) return; a[s.uid]=st; ls.set(KEY,a); }

/* ---------- αναίρεση ---------- */
/* όλα τα πεδία της διόρθωσης γυρίζουν μαζί (η στιγμή αλλάζει, άρα κανένα από τα νέα δεν ισχύει πια). Αν ο ψαράς άλλαξε στο μεταξύ ημερομηνία, ώρα ή θέση
   (στην έξοδο: τις ώρες), η εγγραφή μένει όπως την έκανε. */
function canB(b){ var z=b&&!b.deleted&&b.tz0; return fixed(z)&&inL(LB,b.id)&&b.date===z.k[0]&&b.time===z.k[1]&&b.lat===z.k[2]&&b.lon===z.k[3]&&b.tz===z.f.tz+60; }
function canT(t){ var z=t&&!t.deleted&&t.ms0; return fixed(z)&&inL(LT,t.id)&&t.startMs===z.s-H&&t.endMs===z.e-H; }
function undo(){ var r={b:0,t:0,skip:0,full:false}, now=Date.now();
  S().raw('trips').filter(function(t){ return t&&!t.deleted&&fixed(t.ms0); }).forEach(function(t){ if(r.full) return; if(!canT(t)){ r.skip++; return; } var z=t.ms0, n=put(t,z.f,['hc','condH']); n.startMs=z.s; n.endMs=z.e;
    if(z.c&&n.cond0) n.cond0=put(n.cond0,z.c,KEEP2); n.ms0={v:1,st:'undone',at:now}; if(S().save('trips',n,{quiet:true})) r.t++; else r.full=true; });
  S().raw('bites').filter(function(b){ return b&&!b.deleted&&fixed(b.tz0); }).forEach(function(b){ if(r.full) return; if(!canB(b)){ r.skip++; return; }
    var n=put(b,b.tz0.f,FX); n.tz0={v:1,st:'undone',at:now}; if(S().save('bites',n,{quiet:true})) r.b++; else r.full=true; });
  return r; }

/* ---------- οθόνη ---------- */
/* πρώτα συγχρονισμός: η αναίρεση ξαναγράφει ολόκληρες εγγραφές, και θα σκέπαζε αλλαγή που έγινε σε άλλο κινητό και δεν έχει έρθει ακόμη */
function undoSafe(){ if(navigator.onLine===false||!sess()) return Promise.resolve(null); return syncAll(1).then(undo,function(){ return null; }); }
function nB(n){ return n+(n===1?T(' ψάρι',' catch'):T(' ψάρια',' catches')); }
function nT(n){ return n+(n===1?T(' έξοδο',' trip'):T(' εξόδους',' trips')); }
function both(b,t){ return b&&t?nB(b)+T(' και ',' and ')+nT(t):b?nB(b):nT(t); }
function say(R){ if(!R||(R.q&&!R.full)) return; if(!quiet()){ setTimeout(function(){ say(R); },5000); return; }   /* ποτέ πάνω σε έξοδο, MOB ή ανοιχτό φύλλο */
  var ok=R.b||R.t, left=R.left||R.leftT, st=mine().st, m=ok?T('Διορθώσαμε ','Corrected ')+both(R.b,R.t)+T('. Αναίρεση: στο τέλος του Ημερολογίου.','. Undo: at the end of the Logbook.'):'';
  if(R.full) m=T('Γέμισε ο χώρος της εφαρμογής στο κινητό. Σταμάτησε η διόρθωση καιρού σε παλιά ψάρια. Ό,τι έγινε έχει σωθεί.','The app storage on your phone is full. The weather correction on older catches stopped. What was done is saved.');
  else if(left&&st==='stuck') m+=(m?' ':'')+T('Κάποια ψάρια δεν διορθώθηκαν και έμειναν όπως ήταν.','Some catches could not be corrected and were left as they were.');
  else if(left&&st==='go') m+=ok?T(' Τα υπόλοιπα θα γίνουν όταν ξανανοίξεις την εφαρμογή με σύνδεση.',' The rest will be done next time you open the app online.'):T('Δεν έγινε ακόμη. Θα ξαναδοκιμάσει όταν ξανανοίξεις την εφαρμογή με σύνδεση.','Not done yet. It will try again next time you open the app online.');
  if(m) B.toast(m,8000); }
var shown=false;
function ask(nb,nt){ shown=true; var st=mine(), P=function(t){ return h('p',{class:'p',text:t}); }, done=false; st.n=(st.n||0)+1; setMine(st);
  var sh=B.sheet({title:T('Καιρός σε παλιά ψάρια','Weather on older catches'),body:h('div',{class:'bform tzfix'},
    P(T('Από δικό μας λάθος, μερικά παλιά καλοκαιρινά ψάρια σου δείχνουν τον καιρό που έκανε μία ώρα αργότερα. Βρήκαμε ','Due to a mistake on our side, some of your older summer catches show the weather from one hour later. We found ')+both(nb,nt)+'.'),
    P(nt?T('Διορθώνουμε τον καιρό τους και τις εξόδους που έγιναν από αυτά. Οι ώρες που βλέπεις μένουν ίδιες.','We will correct their weather and the trips made from them. The times you see stay the same.'):T('Διορθώνουμε τον καιρό τους. Οι ώρες που έγραψες δεν αλλάζουν.','We will correct their weather. The times you entered stay the same.')),
    P(T('Αν λείπουν στοιχεία, κάποιες τιμές (π.χ. κύμα) θα μείνουν κενές· παλίρροια και ρεύμα μένουν όπως ήταν. Τα στατιστικά σου μπορεί να αλλάξουν λίγο. Αναίρεση για 60 μέρες: Ημερολόγιο, στο τέλος των Ψαριών ή των Εξόδων.','If data is missing, some values (e.g. waves) will be left empty; tide and current stay as they were. Your stats may change a little. Undo for 60 days: Logbook, at the end of Catches or Trips.')),
    h('button',{class:'btn pri full',type:'button',text:T('Διόρθωση τώρα','Correct now'),onclick:function(){ done=true; var s=mine(); s.st='go'; s.a=0; setMine(s); sh.close(); B.toast(T('Η διόρθωση ξεκίνησε. Μπορείς να συνεχίσεις κανονικά.','The correction has started. You can carry on as usual.'),5000); run().then(say); }}),
    h('button',{class:'btn full',type:'button',text:T('Όχι, άφησέ τα','No, leave them'),onclick:function(){ done=true; var s=mine(); s.st='no'; setMine(s); sh.close(); }}))}); return sh; }
var bt=0;
function boot(){ clearTimeout(bt); if(shown||busy) return; if(row.has()) B.emit('store','alkyon-bites');
  if(!B.flagOn('tzrepair')||!sess()) return;
  if(!tried&&lost().length){ if(navigator.onLine===false||!quiet()){ bt=setTimeout(boot,20000); return; } refill().then(boot); return; }
  var st=mine(); if(st.st==='go'&&st.a&&!auto()){ st.st=''; st.a=0; setMine(st); } if(st.st==='no'||st.st==='stuck'||(!auto()&&st.st!=='go'&&(st.n||0)>=MAXASK)) return;
  var nb=todoB().length, nt=todoT(true).length; if(!nb&&!nt) return;
  if(navigator.onLine===false||!quiet()){ bt=setTimeout(boot,20000); return; }
  if(auto()&&st.st!=='go'){ st.st='go'; st.a=1; setMine(st); }
  if(st.st==='go'){ shown=true; run().then(say); return; }   /* το είχε δεχτεί και διακόπηκε */
  ask(nb,nt); }
/* γραμμή στο τέλος των Εξόδων και των Ψαριών, για 60 μέρες */
function doneL(){ var c=Date.now()-KEEP, a=S().raw('bites').filter(canB).filter(function(b){ return b.tz0.at>c; }), t=S().raw('trips').filter(canT).filter(function(x){ return x.ms0.at>c; }); return {b:a.length,t:t.length}; }
/* οι ώρες που φαίνονται δεν αλλάζουν ούτε στις εξόδους: η λίστα δεν δείχνει ώρα, και η λεπτομέρεια τη διαβάζει στη ζώνη των ψαριών της (log-view.js tripDetail) */
function rowText(d){ var one=d.b+d.t===1; return T('Διορθώσαμε δικό μας λάθος σε ','We corrected our own mistake in ')+both(d.b,d.t)+(one?T('. Έδειχνε','. It showed'):T('. Έδειχναν','. They showed'))+
  T(' τον καιρό μίας ώρας αργότερα. Οι ώρες που βλέπεις δεν άλλαξαν. Όπου λείπουν στοιχεία: κενό ή η παλιά τιμή.',' the weather from one hour later. The times you see did not change. Where data is missing: empty or the old value.'); }
function row(){ if(busy) return null; var d=doneL(); if(!d.b&&!d.t) return null;
  return h('div',{class:'tzrow'},h('p',{class:'sub',text:rowText(d)}),h('button',{class:'linkbtn',type:'button',text:T('Αναίρεση διόρθωσης','Undo the correction'),onclick:function(ev){ var bn=ev&&ev.currentTarget;
    B.ask(T('Να γυρίσουν όπως ήταν; Ο καιρός θα δείχνει πάλι μία ώρα αργότερα.','Put them back as they were? The weather will again be one hour late.'),[T('Αναίρεση','Undo'),T('Άκυρο','Cancel')],false,true).then(function(y){ if(!y) return; if(bn){ bn.disabled=true; bn.textContent=T('Συγχρονισμός…','Syncing…'); } undoSafe().then(function(r){ if(bn){ bn.disabled=false; bn.textContent=T('Αναίρεση διόρθωσης','Undo the correction'); } if(!r){ B.toast(T('Η αναίρεση θέλει σύνδεση στο ίντερνετ και στον λογαριασμό σου. Δεν άλλαξε τίποτα.','Undo needs an internet connection and your account. Nothing was changed.'),7000); return; } var s=mine(); s.st='no'; setMine(s); B.emit('store','alkyon-bites');
      B.toast(r.full?T('Δεν έγινε ολόκληρη: γέμισε ο χώρος της εφαρμογής.','Not completed: the app storage is full.'):T('Γύρισαν όπως ήταν: ','Put back: ')+both(r.b,r.t)+'.'+(r.skip?T(' Όσα άλλαξες εσύ στο μεταξύ έμειναν.',' What you changed in the meantime was kept.'):''),7000); }); }); }})); }
row.has=function(){ var d=doneL(); return d.b+d.t>0; };
B.tzFix={boot:boot,row:row,run:run,refill:refill,undo:undo,undoSafe:undoSafe,_:{rule:rule,lost:lost,keepSea:keepSea,okBite:okBite,okTrip:okTrip,todoB:todoB,todoT:todoT,mine:mine,calc:calc,build:build,fine:fine,fixBite:fixBite,fixTrips:fixTrips,quiet:quiet,ask:ask,say:say,set:function(o){ if(o.b) LB=' '+o.b.map(B.flagId).join(' ')+' '; if(o.t) LT=' '+o.t.map(B.flagId).join(' ')+' '; if(o.gap!=null) GAP=POLL=o.gap; },n:function(){ return [LB.trim().split(' ').length,LT.trim().split(' ').length]; }}};
})();
