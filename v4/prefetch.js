/* Alkyon 4 · κατέβασμα χάρτη και πρόγνωσης πριν την έξοδο (v31z550).
   Όταν πατάς «Θα βγω» για μια μέρα, και ξανά όταν ανοίγεις την εφαρμογή την προηγούμενη ή την ίδια μέρα, κατεβαίνουν:
   - ο δορυφορικός χάρτης με τα ναυτικά σήματα γύρω από το σημείο (πιο αναλυτικά κοντά, πιο αραιά μακριά, ~3–6 MB)
   - η πρόγνωση 7 ημερών (καιρός και θάλασσα) για το σημείο
   ώστε να δουλεύουν χωρίς σήμα στη θάλασσα. Με WiFi ή δεδομένα κινητής (4G/5G), εκτός αν διαλέξεις «Μόνο WiFi» ή «Όχι».
   Το ίδιο κάνει και ο service worker όταν έρθει η βραδινή ειδοποίηση του πλάνου, ακόμα και με κλειστή εφαρμογή (sw.js). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, K='alkyon-v4-pf', SK='alkyon-v4-pfst', busy=false;
var ZR=[[9,35],[10,25],[11,15],[12,10],[13,6],[14,3.5],[15,2]];   /* ζουμ → ακτίνα σε km */
function mode(){ var m=ls.get(K,'all'); return m==='wifi'||m==='off'?m:'all'; }
function st(){ return ls.get(SK,{})||{}; }
function tx(lon,z){ return Math.floor((lon+180)/360*Math.pow(2,z)); }
function ty(lat,z){ var r=Math.PI/180, s=Math.sin(Math.max(-85,Math.min(85,lat))*r); return Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*Math.pow(2,z)); }
function urls(lat,lon){ var tp=B.tileTpl||{sat:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',sea:'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'}, out=[];
  ZR.forEach(function(q){ var z=q[0], dLat=q[1]/111, dLon=q[1]/(111*Math.cos(lat*Math.PI/180)), x0=tx(lon-dLon,z), x1=tx(lon+dLon,z), y0=ty(lat+dLat,z), y1=ty(lat-dLat,z);
    for(var x=x0;x<=x1;x++) for(var y=y0;y<=y1;y++){ var f=function(t){ return t.replace('{z}',z).replace('{x}',x).replace('{y}',y); }; out.push(f(tp.sat)); if(z>=11) out.push(f(tp.sea)); } });
  return out; }
/* δίκτυο: «wifi» μόνο αν ο browser λέει ότι είναι WiFi/ethernet· αν δεν το ξέρει (π.χ. iPhone), το επιτρέπει */
function netOk(){ if(navigator.onLine===false) return false; var m=mode(); if(m==='off') return false; var c=navigator.connection; if(c&&c.saveData&&m!=='all') return false;
  if(m==='wifi'&&c&&c.type&&!/wifi|ethernet|wimax/.test(c.type)) return false; return true; }
function lims(){ try{ return JSON.stringify(PF.lims()); }catch(e){ return ''; } }
function today(){ var d=new Date(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function tomorrow(){ var d=new Date(Date.now()+864e5); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
/* m-prefetch-true (review Dot 30/12 04:46): «αποθηκεύτηκε» μόνο ό,τι επιβεβαιώθηκε. Μετράμε ένα πλακίδιο αφού το cache.put πετύχει, και στο τέλος η κρίση βγαίνει από το κοινό assess (offline.js).
   o.map / o.fcs: 'full' | 'partial' | 'none' | 'unknown' · o.full = και τα δύο · o.fc = πρόγνωση πλήρης · o.space = η αποθήκη αρνήθηκε εγγραφές.
   Ό,τι λείπει ξαναδοκιμάζεται (10′, 30′, 2 ώρες, 8 ώρες), όχι μετά από 8 ώρες όπως το πλήρες. */
var RETRY=[10,30,120,480], cur=null, curKey='', rt=0;
function wait(s){ return (s.full?480:RETRY[Math.min((s.tries||1)-1,3)])*60e3; }
/* εφαρμογή ανοιχτή και συνδεδεμένη χωρίς άλλο γεγονός: η επόμενη προσπάθεια έχει δικό της χρονόμετρο (ένα κάθε φορά) */
function arm(o){ clearTimeout(rt); rt=0; if(o&&!o.full) rt=setTimeout(function(){ rt=0; auto(); },wait(o)+1000); }
/* κάτι που δεν απαντά ποτέ δεν κρατά κλειδωμένη τη λήψη */
function limit(p,ms,v){ return new Promise(function(res,rej){ var t=setTimeout(function(){ v===undefined?rej(new Error('timeout')):res(v); },ms); p.then(function(x){ clearTimeout(t); res(x); },function(e){ clearTimeout(t); rej(e); }); }); }
/* τα μηνύματα λήψης δεν σκεπάζουν ποτέ άλλο μήνυμα (π.χ. «η επιστροφή δεν έφτασε στον server»): περιμένουν να φύγει, ως 1′ (το B.toastSoft περιμένει μόνο μηνύματα με κουμπί και μετά τα σκεπάζει), και βγαίνουν μόνο αν ισχύει ακόμη το ok() */
function say(t,ms,act,ok,n){ if(ok&&!ok()) return; if(document.querySelector('.mobok')) return; /* αμέσως μετά το MOB: κανένα μήνυμα λήψης */ if(document.querySelector('.toast.on')){ if((n||0)<30) setTimeout(function(){ say(t,ms,act,ok,(n||0)+1); },2000); return; } B.toast(t,ms,act); }
function run0(pl,force,net){
  if(!pl||pl.lat==null) return Promise.resolve(null); var key=pl.date+'|'+(+pl.lat).toFixed(3)+','+(+pl.lon).toFixed(3);
  if(busy) return force&&cur&&curKey===key?cur:Promise.resolve(null); if(!force&&!netOk()) return Promise.resolve(null);
  var s=st(), same=s.key===key, age=Date.now()-(s.at||0); if(!force&&same&&s.full!==undefined&&age>=0&&age<(net&&!s.full&&!s.space?60e3:wait(s))) return Promise.resolve(null);
  if(!('caches' in window)) return Promise.resolve(null);
  busy=true; curKey=key; var list=urls(+pl.lat,+pl.lon), ok=0, fail=0, i=0, deny=0, slow=0;
  /* η ίδια κρίση με τον Έλεγχο συστήματος και τον Έλεγχο πριν βγεις· ημερομηνία που πέρασε (έναρξη μετά τα μεσάνυχτα) → σήμερα. pf = υποψήφια πρόγνωση αντί για την αποθηκευμένη */
  function judge(pf,again){ var td=today(), q0=Object.assign({},pl,{lat:+pl.lat,lon:+pl.lon,date:pl.date<td?td:pl.date}), q={lat:q0.lat,lon:q0.lon,name:q0.name||'',plan:q0}; /* η ημέρα διαβάζεται σε ΚΑΘΕ κρίση: η λήψη μπορεί να περάσει τα μεσάνυχτα, ακόμη και μέσα στην ίδια την κρίση (τότε κρίνουμε ξανά, μία φορά) */
    return limit(Promise.resolve().then(function(){ return B.offline.assess(q,!!(B.prof&&B.prof()==='lake'),pf); }),20000).then(function(A){ return again||today()===td?A:judge(pf,true); }); }
  var tiles=limit(caches.open('alkyon-tiles'),20000).then(function(cache){
    function worker(){ if(i>=list.length) return Promise.resolve(); if(deny>=4||slow>=4){ fail+=list.length-i; i=list.length; return Promise.resolve(); } /* γεμάτη αποθήκη: δεν κατεβάζουμε MB που δεν θα μείνουν· δίκτυο που παγώνει: όχι 20′ αναμονή */ var u=list[i++];
      /* το όριο καλύπτει ΚΑΙ το κατέβασμα του σώματος και την εγγραφή· μετράμε από το αποτέλεσμα, άρα κάτι που τελειώνει αργότερα δεν μετρά δύο φορές */
      return limit(cache.match(u).then(function(hit){ return hit?1:fetch(u,{mode:'cors',credentials:'omit'}).then(function(r){ if(!r.ok) return 0; return cache.put(u,r).then(function(){ return 1; },function(){ return -1; }); }); }),30000,-2).catch(function(){ return 0; }).then(function(v){ if(v>0) ok++; else { fail++; if(v===-1) deny++; else if(v===-2) slow++; } }).then(worker); }
    return Promise.all([worker(),worker(),worker(),worker()]); }).catch(function(){ fail=list.length-ok; });
  /* η πρόγνωση περνά από τον service worker και μένει στην αποθήκη alkyon-offdata (ίδια διεύθυνση = διαθέσιμη χωρίς σήμα). Απάντηση από αποθήκη (x-alk-cached) δεν είναι νέα λήψη: δεν παίρνει τωρινή ώρα */
  var live=function(u,o){ return fetch(u,o).then(function(r){ if(r.headers&&r.headers.get&&r.headers.get('x-alk-cached')) throw new Error('cached'); return r; }); }, fcDeny=false;
  var fc=limit(Promise.resolve().then(function(){ return window.PF&&PF.getForecast?PF.getForecast(+pl.lat,+pl.lon,live,{days:7}):Promise.reject(new Error('pf')); }),45000).then(function(f){
    /* η νέα κρίνεται ΠΡΙΝ γραφτεί: με κενά, ενώ η αποθηκευμένη είναι πλήρης και ισχύει, δεν γράφεται ποτέ (ούτε για λίγο, αν κλείσει η εφαρμογή στη μέση) */
    var nw={key:key,lat:+pl.lat,lon:+pl.lon,t:Date.now(),sp:ls.get('alkyon-advsp','')||'',lm:lims(),fc:f}, put=function(){ fcDeny=ls.set('alkyon-v4-planfc',nw)===false; return !fcDeny; };
    return judge(nw).then(function(A){ return !A.fc?put():judge().then(function(P){ return !P.fc?false:put(); }); },function(){ return ls.get('alkyon-v4-planfc',null)?false:put(); }); }).catch(function(){ return false; });
  /* depth 1.14.266: και τα πακέτα βάθους της περιοχής (±35 km) */
  var dp=limit(Promise.resolve().then(function(){ return B.depthBest&&B.depthBest.offline?B.depthBest.offline({s:+pl.lat-35/111,n:+pl.lat+35/111,w:+pl.lon-35/(111*Math.cos(pl.lat*Math.PI/180)),e:+pl.lon+35/(111*Math.cos(pl.lat*Math.PI/180))}):0; }),120000,0).catch(function(){ return 0; });
  /* m-wave-keep: και τα στοιχεία του κύματος ακτής του σημείου */
  var wk=limit(Promise.resolve().then(function(){ return B.waveKeep&&!(B.prof&&B.prof()==='lake')?B.waveKeep(+pl.lat,+pl.lon):'none'; }),45000,'fail').catch(function(){ return 'fail'; });
  cur=Promise.all([tiles,fc,dp,wk]).then(function(r){
    var o={key:key,date:pl.date,name:pl.name||'',at:Date.now(),tiles:ok,fail:fail,depth:r[2]||0,space:deny>0||fcDeny,tries:same&&!s.full?(s.tries||0)+1:1,full:false,fc:false,map:'unknown',fcs:'unknown',wv:r[3]}; ls.set(SK,o);
    if(ok){ var rec=ls.get('alkyon-offl',[])||[]; rec=rec.filter(function(x){ return x.plan!==key; }); var dLat=35/111, dLon=35/(111*Math.cos(pl.lat*Math.PI/180));
      rec.push({t:Date.now(),n:ok,lay:'sat',plan:key,name:pl.name||'',s:+pl.lat-dLat,w:+pl.lon-dLon,nn:+pl.lat+dLat,e:+pl.lon+dLon}); ls.set('alkyon-offl',rec.slice(-20)); }
    return judge().then(function(A){
      o.map=!A.map?'full':A.map.k==='err'?'unknown':ok?'partial':'none'; o.fcs=!A.fc?'full':A.fc.k==='err'?'unknown':r[1]?'partial':'none'; },function(){}).then(function(){
      o.fc=o.fcs==='full'; o.full=o.map==='full'&&o.fc&&o.wv!=='fail'; ls.set(SK,o); return o; }); }).then(function(o){ busy=false; cur=null; arm(o); return o; },function(){ busy=false; cur=null; return null; });
  return cur; }
/* ---------- m-map-offwx Ε8 (Dinos 30/12/2026 18:19 «Ναι»): και ο καιρός του Χάρτη για το «Θα βγω» ----------
   Άνεμος, κύμα, ριπές και κωδικός καταιγίδας γύρω από το σημείο, χωριστά από τον Χάρτη (wxstore.js). Μόνο για το κοντινότερο σχέδιο, σήμερα ή αύριο.
   Κατάσταση alkyon-v4-wxpl: {key, at (τελευταία προσπάθεια), day, tries, full, miss, t (παλιότερη ώρα στοιχείων)}. Αποτυχία → ξανά σε 5′, ως 6 φορές. Πλήρες → ξανά στο πρώτο άνοιγμα της μέρας του, αν είναι πάνω από 1 ώρας, αλλιώς μετά από 8 ώρες. */
var WK='alkyon-v4-wxpl', WTRY=6, WGAP=300e3, wxP=null, wxT=0;
function pkey(pl){ return pl.date+'|'+(+pl.lat).toFixed(3)+','+(+pl.lon).toFixed(3); }
function tripOn(){ try{ return !!(B.trip&&B.trip.active&&B.trip.active()); }catch(e){ return false; } }
function saver(){ var c=navigator.connection; return !!(c&&c.saveData); }
function wst(){ return ls.get(WK,{})||{}; }
/* αλλαγή ή ακύρωση του σχεδίου, ή πέρασε η μέρα του → ελευθερώνεται η θέση. Σε ενεργή έξοδο περιμένει το τέλος της */
function wxFree(){ var s=wst(), pl=due(); if(!s.key||tripOn()||!B.wxDb||(pl&&pkey(pl)===s.key)) return Promise.resolve(false); clearTimeout(wxT); return B.wxDb().then(function(S){ return S.free(pl?pkey(pl):''); }).then(function(ok){ if(ok&&wst().key===s.key) ls.set(WK,{}); /* απέτυχε → ξανά στο επόμενο άνοιγμα */ return ok; }).catch(function(){ return false; }); }
function wxDue(s,pl){ var n=Date.now(), a=n-(s.at||0), td=today(); if(s.full===undefined||a<0) return true; if(pl.date===td&&s.day!==td&&(!s.full||n-(s.t||0)>3600e3)) return true; return s.full?a>=480*60e3:(s.tries||0)<WTRY?a>=WGAP:a>=480*60e3; }
/* ό,τι υπάρχει στη βάση για το σχέδιο, σε μορφή κατάστασης */
function wxSee(pl){ return B.wxDb().then(function(S){ return S.check(pl,pkey(pl),!!(B.prof&&B.prof()==='lake')); }).then(function(R){ return {key:pkey(pl),full:R.full,miss:['w','h','g'].filter(function(k){ return !R[k]; }),t:R.at||0}; },function(){ return null; }); }
function wxRun(pl,force,again){ if(!pl||pl.lat==null||!B.wxDb) return Promise.resolve(null); var key=pkey(pl), d=due(); if(!d||pkey(d)!==key) return Promise.resolve(null); if(wxP&&wxP.key===key) return wxP.p;
  if(navigator.onLine===false||(!force&&(!netOk()||saver()))) return Promise.resolve(null); var s=wst(); if(s.key!==key) s={}; if(!force&&!wxDue(s,pl)){ if(!s.full||again) return Promise.resolve(null); /* «πλήρες» μόνο αν το λέει ΤΩΡΑ η βάση (άλλος λογαριασμός, το κινητό την άδειασε) */ return wxSee(pl).then(function(x){ if(x&&!x.full){ ls.set(WK,{key:key,at:0,day:s.day,tries:0}); return wxRun(pl,false,true); } return null; }); }
  var lake=!!(B.prof&&B.prof()==='lake'), still=function(){ var x=due(); return !!x&&pkey(x)===key; }, done=function(R){ if(wxP&&wxP.key===key) wxP=null; if(!still()){ if(!tripOn()){ var d2=due(); B.wxDb().then(function(S){ return S.free(d2?pkey(d2):''); }).catch(function(){}); } return null; } var old=!!(R&&R.full&&R.stale&&R.stale.length), o={key:key,at:Date.now(),day:today(),full:!!(R&&R.full)&&!old,old:old,space:!!(R&&R.space),miss:R?['w','h','g'].filter(function(k){ return !R[k]; }):['w','h','g'],t:R&&R.at||0}; if(o.miss.length===3&&!R) o.err=1; o.tries=o.full?0:o.space?WTRY:(s.day===o.day||pl.date!==o.day?(s.tries||0):0)+1; ls.set(WK,o); clearTimeout(wxT); wxT=0; if(!o.full&&o.tries<WTRY) wxT=setTimeout(function(){ wxT=0; if(!document.hidden&&!tripOn()) wxRun(due()); },WGAP+1000); return o; };
  var p=limit(B.wxDb().then(function(S){ return S.plan(pl,{key:key,lake:lake,still:still,max:3600e3,time:100000}); }),120000).then(done,function(){ return done(null); }); wxP={key:key,p:p}; ls.set(WK,Object.assign({},s,{key:key})); return p; }
/* χάρτης / πρόγνωση και καιρός του Χάρτη μαζί. o.wx μόνο όταν το σημείο είναι του κοντινότερου σχεδίου */
function run(pl,force,net){ var a=run0(pl,force,net); if(!B.wxDb||!pl||pl.lat==null) return a; return Promise.all([a,wxRun(pl,force)]).then(function(r){ var o=r[0]; if(!o||r[1]){ if(o) o.wx=r[1]; return o; } var d=due(); if(!d||pkey(d)!==pkey(pl)) return o; return wxSee(pl).then(function(x){ o.wx=x; return o; }); }); }
window.addEventListener('alkyon-wxgone',function(){ clearTimeout(wxT); ls.set(WK,{}); });
var WN={w:T('άνεμος','wind'),h:T('κύμα','waves'),g:T('ριπές και καταιγίδα','gusts and storms')};
/* σύντομα: το μήνυμα κόβεται πάνω από 90 χαρακτήρες, και αυτό που λείπει πρέπει να φαίνεται πρώτο */
function whenT(t){ var d=new Date(t||0), n=new Date(); return (d.toDateString()===n.toDateString()?'':T('χθες ','yesterday '))+B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function wxMiss(m){ m=m||[]; return m.length>2?T('Ο καιρός του Χάρτη δεν αποθηκεύτηκε.','Map weather was not saved.'):T('Λείπει καιρός του Χάρτη: ','Map weather missing: ')+m.map(function(k){ return WN[k]; }).join(', ')+'.'; }
/* ένα μήνυμα για κάθε σημείο που κατεβάζει: λέει ακριβώς τι αποθηκεύτηκε */
function msg(o,name){ var x=o&&o.wx; if(!x) return msg0(o,name); if(x.old) return T('Ο καιρός του Χάρτη δεν ανανεώθηκε. Έχεις από ','Map weather not refreshed. You have ')+whenT(x.t)+'. '+(o.full?'':msg0(o,name)); if(x.space&&!x.full) return wxMiss(x.miss)+' '+T('Ίσως δεν υπάρχει χώρος στο κινητό.','The phone may be out of space.'); if(!x.full) return wxMiss(x.miss)+' '+(o.full?T('Χάρτης και πρόγνωση: εντάξει.','Map and forecast: OK.'):msg0(o,name)); return o.full?T('Όλα αποθηκεύτηκαν. Άνοιξε τον Χάρτη με σήμα λίγο πριν φύγεις.','All saved. Open the Map with signal just before you leave.'):msg0(o,name); }
function msg0(o,name){ var nm=name?T(' για ',' for ')+name:''; if(!o) return T('Δεν κατέβηκαν. Δοκίμασε ξανά με σύνδεση.','Not downloaded. Try again when online.');
  if(o.full) return T('Χάρτης και πρόγνωση αποθηκεύτηκαν','Map and forecast saved')+nm+T(' για χρήση χωρίς σήμα.',' for use without signal.');
  if(o.map==='full'&&o.fcs==='full'&&o.wv==='fail') return T('Χάρτης και πρόγνωση αποθηκεύτηκαν','Map and forecast saved')+nm+T(', όχι όμως το κύμα κοντά στην ακτή. Δοκίμασε ξανά με σύνδεση.',', but not the waves near the shore. Try again when online.');
  if(o.map==='unknown'||o.fcs==='unknown') return T('Δεν μπορέσαμε να επαληθεύσουμε τι αποθηκεύτηκε','We could not verify what was saved')+nm+T('. Δες τον Έλεγχο συστήματος.','. See System check.');
  var M={full:T('Ο χάρτης αποθηκεύτηκε','The map was saved'),partial:T('Ο χάρτης αποθηκεύτηκε μισός','The map was only partly saved'),none:T('Ο χάρτης δεν αποθηκεύτηκε','The map was not saved')}, F={full:T('η πρόγνωση αποθηκεύτηκε','the forecast was saved'),partial:T('η πρόγνωση έχει κενά','the forecast has gaps'),none:T('η πρόγνωση δεν αποθηκεύτηκε','the forecast was not saved')};
  return M[o.map]+nm+', '+F[o.fcs]+'. '+(o.space?T('Ίσως δεν υπάρχει χώρος στο κινητό.','The phone may be out of space.'):T('Δοκίμασε ξανά με σύνδεση.','Try again when online.')); }
function due(){ var td=today(), tm=tomorrow(); return (B.plans?B.plans.list():[]).filter(function(p){ return p.date===td||p.date===tm; })[0]||null; }
function auto(net){ if(document.hidden) return; try{ if(B.trip&&B.trip.active&&B.trip.active()) return; }catch(e){} wxFree(); var pl=due(); if(pl) run(pl,false,net===true).then(function(o){ if(o&&(o.full||o.tries===1)) say(msg(o,o.name||T('την έξοδό σου','your trip'))); }); } /* αποτυχία: το λέει μία φορά, οι επόμενες προσπάθειες σιωπηλά */
/* όταν πατάς «Θα βγω»: αμέσως */
function hook(){ if(!B.plans||B.plans._pf) return; var set0=B.plans.set; B.plans.set=function(date,p){ var r=set0.apply(this,arguments); wxFree().then(function(){ var q=due(); if(q&&!(p&&q.date===date)) wxRun(q); }); /* m-map-offwx: άλλαξε το κοντινότερο σχέδιο */ if(p){ var pl={date:date,lat:p.lat,lon:p.lon,name:p.name,dep:p.dep,dur:p.dur}; setTimeout(function(){ run(pl,false).then(function(o){ if(o) say(msg(o)); }); },1500); } return r; }; B.plans._pf=1; }
if(B.on) B.on('tripend',function(){ setTimeout(function(){ wxFree().then(function(){ auto(); }); },4000); });
B.prefetch={wx:wxRun,wxFree:wxFree,wxStatus:wst,key:pkey,WN:WN,run:run,mode:mode,set:function(m){ ls.set(K,m); try{ if(B.pushSync) B.pushSync(); }catch(e){} },status:st,urls:urls,due:due,msg:msg,say:say};
/* επιλογή (στις Ειδοποιήσεις, κάρτα πλάνων, και στον Έλεγχο συστήματος) */
B.prefetchRow=function(){ var sel=h('select',{class:'select','aria-label':T('Κατέβασμα πριν την έξοδο','Download before the trip')});
  [['all',T('Με WiFi ή 4G/5G','On WiFi or 4G/5G')],['wifi',T('Μόνο με WiFi','WiFi only')],['off',T('Όχι','Off')]].forEach(function(o){ sel.append(h('option',{value:o[0],text:o[1]})); }); sel.value=mode();
  sel.addEventListener('change',function(){ B.prefetch.set(sel.value); });
  var s=st(); return h('label',{class:'fld pfrow'},h('span',{text:T('Χάρτης και πρόγνωση πριν την έξοδο','Map and forecast before the trip')}),sel,
    h('small',{class:'sub',text:T('Όταν πατάς «Θα βγω», κατεβαίνουν ο χάρτης (~3–6 MB), η πρόγνωση και ο καιρός του Χάρτη για την περιοχή, για χρήση χωρίς σήμα. Άνοιξε τον Χάρτη με σήμα λίγο πριν φύγεις.','When you tap “I’ll go out”, the area’s map (~3–6 MB), forecast and Map weather are downloaded for use without signal. Open the Map with signal just before you leave.')+(s.at?' '+T('Τελευταίο: ','Last: ')+(s.name||'')+' · '+new Date(s.at).toLocaleString(EN?'en-GB':'el-GR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+s.tiles+T(' πλακίδια',' tiles')+(s.full===false?T(' · δεν ολοκληρώθηκε',' · not complete'):''):'')})); };
setTimeout(function(){ hook(); auto(); },12000); setTimeout(hook,0);
document.addEventListener('visibilitychange',function(){ if(!document.hidden) setTimeout(function(){ auto(); },6000); });
window.addEventListener('online',function(){ setTimeout(function(){ auto(true); },5000); });
})();
