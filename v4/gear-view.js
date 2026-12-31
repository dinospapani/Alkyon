/* Alkyon 4 · Εργαλεία: παραγάδια, δίχτυα, ζεμπίλια. Ίδια δεδομένα με την κλασική (alkyon-gear, bite.gear).
   Ρίψη (διαδρομή) → στη θάλασσα → ανέβασμα (διαδρομή). Τα ψάρια που καταγράφονται στο ανέβασμα συνδέονται με το εργαλείο.
   Η νομιμότητα του εργαλείου είναι ευθύνη του χρήστη. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
/* m-fishctx-data (Dinos 19/12, απάντηση 3): το κείμενο για τον νόμο της Ελλάδας βγήκε (δεν ήταν ελεγμένο στο επίσημο κείμενο).
   Μένει μόνο ότι η καταγραφή δεν νομιμοποιεί το εργαλείο. Ο έλεγχος στο ΦΕΚ γίνεται χωριστά. */
function grNote(){ return ''; }
var KEY='alkyon-gear', sortK=ls.get('alkyon-sort-gear','new');
var TYPES={ll:{el:'Παραγάδι',en:'Longline',pt:false,c:'#3aa0ff'},net:{el:'Δίχτυ',en:'Net',pt:false,c:'#35c9a7'},trap:{el:'Κλουβί',en:'Pot',pt:true,c:'#b98cff'}};   /* m-fishctx-data: «Κλουβί» παντού (πριν «Ζεμπίλι / παγίδα»· οι παλιές τιμές διαβάζονται) */
/* τεχνική σε νέα ψάρια από εργαλείο: ΜΙΑ τιμή, ίδια σε όλες τις γλώσσες (όπως το nc262) */
var TECH={ll:'Παραγάδι',net:'Δίχτυ',trap:'Κλουβί'};
function tn(t){ var x=TYPES[t]||TYPES.net; return EN?x.en:x.el; }
/* B4 (1.14.118): μέγεθος εργαλείου: παραγάδι = αγκίστρια, δίχτυ = μέτρα, κλουβιά = κομμάτια. Απόδοση και ανά 100 αγκίστρια / 100 m / κλουβί. */
var SZ={ll:[T('Αγκίστρια','Hooks'),100,T(' ανά 100 αγκίστρια',' per 100 hooks')],net:[T('Μήκος δικτυού (m)','Net length (m)'),100,T(' ανά 100 m',' per 100 m')],trap:[T('Κλουβιά (κομμάτια)','Pots (pieces)'),1,T(' ανά κλουβί',' per pot')]};
function szOf(it){ var v=+(it&&it.sz); return v>0&&v<100000?v:null; }
function G(){ var g=ls.get(KEY,null); if(!g||!Array.isArray(g.items)) g={items:[],seq:{}}; if(!g.seq) g.seq={}; return g; }
/* m-fishctx-data (§18Β 9): κάθε ριξιά είναι εγγραφή kind 'gear' (πηγή αλήθειας, συγχρονίζεται ανά ριξιά, με tombstone σε κάθε διαγραφή).
   Το blob alkyon-gear μένει το αντίγραφο εργασίας των Εργαλείων ΚΑΙ καθρέφτης για τα παλιά κινητά (μέσα στις ρυθμίσεις) για ≥ 2 εκδόσεις.
   put(g): γράφει το blob και περνά στις εγγραφές ό,τι άλλαξε (gearSync). Τα σημεία GPS δεν μπαίνουν πια στο blob σε κάθε σημείο (alkyon-gear-pts). */
function put(g){ if(ls.set(KEY,g)===false){ if(B.storeFail) B.storeFail('gear'); return false; } gearSync(); B.emit('store',KEY); watch(); return true; } /* m-store-guard */
/* 1.10.4: εργαλείο από το ρολόι που το άλλαξες στο κινητό: μένει η αλλαγή του κινητού (δεν το ξαναγράφει ο συγχρονισμός) */
function mine(it){ if(it&&it.src==='watch'){ it.edited=true; it._u=Date.now(); } }
/* ---------- εγγραφές ↔ blob (m-fishctx-data) ----------
   Κανόνες: (1) ίδιο περιεχόμενο → τίποτα. (2) το blob άλλαξε από την τελευταία φορά που καθρεφτίστηκε (εδώ ή από παλιό κινητό), ή είναι εργαλείο του
   ρολογιού που άλλαξες στο κινητό, ή έχει μεγαλύτερο _u → γίνεται η εγγραφή. (3) αλλιώς κερδίζει η εγγραφή (ήρθε από άλλη συσκευή / το ρολόι).
   Ριξιά στο blob χωρίς εγγραφή → εγγραφή (μία φορά· αν έχει σβηστεί αλλού, φεύγει από το blob). Εγγραφή χωρίς ριξιά στο blob: αν ήταν στο blob και
   έφυγε χωρίς αλλαγή → διαγράφηκε εδώ ή σε παλιό κινητό → tombstone· αλλιώς μπαίνει στο blob. */
var MH='alkyon-gearrec-mh';
function canon(o){ if(o===null||typeof o!=='object') return JSON.stringify(o); if(Array.isArray(o)) return '['+o.map(canon).join(',')+']'; return '{'+Object.keys(o).filter(function(k){ return k!=='_u'&&k!=='_su'&&o[k]!==undefined; }).sort().map(function(k){ return JSON.stringify(k)+':'+canon(o[k]); }).join(',')+'}'; }
function hsh(o){ var s=canon(o), x=5381; for(var i=0;i<s.length;i++) x=((x<<5)+x+s.charCodeAt(i))|0; return s.length+':'+x; }
function clean(r){ var c={}; for(var k in r) if(Object.prototype.hasOwnProperty.call(r,k)&&k!=='_su') c[k]=r[k]; return c; }
var syncing=false;
function gearSync(){ if(syncing||!B.store||!B.store.raw||(B.cloud&&B.cloud.wiped&&B.cloud.wiped())) return 0; syncing=true; var n=0;
  try{
    var S=B.store, recs={}, dead={}, mh=ls.get(MH,{})||{}, g=G(), out=[], blobCh=false, seen={};
    S.raw('gear').forEach(function(r){ if(r&&r.id&&!r.deleted) recs[r.id]=r; });
    S.tombs().forEach(function(t){ if(t.k==='gear') dead[t.id]=1; });
    g.items.forEach(function(b){ if(!b||!b.id||seen[b.id]){ blobCh=true; return; } seen[b.id]=1; var r=recs[b.id], hb=hsh(b);
      if(!r){ if(dead[b.id]){ blobCh=true; delete mh[b.id]; return; } if(S.save('gear',b)){ n++; } mh[b.id]=hb; out.push(b); return; }
      var hr=hsh(r); if(hb===hr){ mh[b.id]=hb; out.push(b); return; }
      var edited=mh[b.id]!==undefined&&mh[b.id]!==hb, keepW=b.src==='watch'&&b.edited&&!r.edited, newer=(+b._u||0)>(+r._u||0);
      if(edited||keepW||newer){ if(S.save('gear',b)) n++; mh[b.id]=hb; out.push(b); }
      else { var c=clean(r); out.push(c); mh[b.id]=hsh(c); blobCh=true; } });
    Object.keys(recs).forEach(function(id){ if(seen[id]) return; var r=recs[id];
      if(mh[id]!==undefined&&mh[id]===hsh(r)){ S.remove('gear',id); delete mh[id]; n++; return; }
      var c=clean(r); out.push(c); mh[id]=hsh(c); blobCh=true; });
    Object.keys(mh).forEach(function(id){ if(!seen[id]&&!recs[id]) delete mh[id]; });
    if(blobCh){ g.items=out; ls.set(KEY,g); B.emit('store',KEY); }
    ls.set(MH,mh);
  }catch(e){} finally{ syncing=false; }
  return n; }
B.gearPhase=function(it,k){ return phasePts(it,k); };
B.gearSync=gearSync; B.gearPut=function(g){ return put(g); };
function DN(x){ return x&&window.dataName?window.dataName(x):x; }   /* 1.10.6 */
function nm(it){ return DN(it.name)||tn(it.type); }
function R(x){ return Math.round(x*1e5)/1e5; }
function dist(a,b){ var r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)*Math.sin(dn/2); return 12742000*Math.asin(Math.min(1,Math.sqrt(x))); }
function len(p){ var m=0; for(var i=1;i<(p||[]).length;i++) m+=dist(p[i-1],p[i]); return m; }
function km(p){ var m=len(p); return m>20?B.num(m/1000,2)+' km':''; }
function dur(ms){ var m=Math.max(0,Math.round(ms/60000)), hh=Math.floor(m/60); return hh?hh+T(' ώρ. ',' h ')+B.pad(m%60)+T(' λ.',' min'):m+T(' λ.',' min'); }
function clock(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function day(ms){ var d=new Date(ms); return B.dateShort(d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())); }
/* m-fishctx-data (§18Β 8): πολλά εργαλεία μπορούν να τρέχουν μαζί. active() = όλα σε ρίψη/ανέβασμα· cur() = το τελευταίο που ξεκίνησε (εκεί πάνε τα σημεία GPS) */
function phOf(i){ return i.state==='setting'?i.set:i.haul; }
function actives(g){ return (g||G()).items.filter(function(i){ return i.state==='setting'||i.state==='hauling'; }); }
function active(g){ var a=actives(g); return a.sort(function(x,y){ return ((phOf(y)||{}).ta||0)-((phOf(x)||{}).ta||0); })[0]||null; }
function hauling(){ return G().items.filter(function(i){ return i.state==='hauling'; }).sort(function(x,y){ return ((y.haul||{}).ta||0)-((x.haul||{}).ta||0); })[0]||null; }
function fishOf(it){ var n=0,kg=0; B.store.raw('bites').forEach(function(b){ if(b.gear===it.id&&!b.miss&&!B.pest(b)){ n+=Math.max(1,Math.floor(+b.cnt)||1); kg+=b.rel?0:(+b.kg||0); } }); return {n:n,kg:Math.round(kg*10)/10}; }
function state(it){ return it.state==='done'?T('Ολοκληρώθηκε','Completed'):it.state==='out'?T('Στη θάλασσα','At sea'):it.state==='setting'?T('Σε ρίψη','Setting'):T('Σε ανέβασμα','Hauling'); }
/* m-gear-soak (Dinos 29/12 21:05): ΜΙΑ μέτρηση χρόνου στο νερό για λίστα, λεπτομέρειες και στατιστικά: ρίψη → ΑΡΧΗ ανεβάσματος (ms). Άγνωστη ρίψη ή αρχή ανεβάσματος → 0, ποτέ ώρα από το τέλος του. */
function soak(it){ var s=it.set||{}, hh=it.haul||{}, a=+s.ta, b=+hh.ta; return a>0&&b>a&&!s.unknown?b-a:0; }

/* ---------- θέση και καταγραφή διαδρομής ---------- */
function here(){ return new Promise(function(res){ if(!navigator.geolocation){ res(null); return; }
  navigator.geolocation.getCurrentPosition(function(p){ res([R(p.coords.latitude),R(p.coords.longitude)]); },function(){ res(null); },{enableHighAccuracy:true,timeout:15000,maximumAge:10000}); }); }
/* m-fishctx-data (§18Β 18): τα σημεία της φάσης που τρέχει μένουν ΤΟΠΙΚΑ (alkyon-gear-pts, δεν συγχρονίζεται) και μπαίνουν αραιωμένα (≤ 120) στην
   εγγραφή μόνο όταν κλείσει η ρίψη ή το ανέβασμα. Χάρτης και λεπτομέρειες διαβάζουν και αυτά όσο τρέχει η φάση. */
var PK='alkyon-gear-pts';
function lp(){ var o=ls.get(PK,{}); return o&&typeof o==='object'&&!Array.isArray(o)?o:{}; }
function livePts(id,phase){ var o=lp()[id]; return o&&o.ph===phase&&Array.isArray(o.pts)?o.pts:[]; }
function liveAdd(it,pt,t){ var o=lp(), ph=it.state==='setting'?'set':'haul', e=o[it.id]; if(!e||e.ph!==ph) e=o[it.id]={ph:ph,pts:[]};
  var base=(phOf(it)||{}).pts||[], last=e.pts[e.pts.length-1]||base[base.length-1];
  if(last){ var d=dist(last,pt); if(d<10||(d>3000&&(t||Date.now())-(e.lastT||0)<20000)) return false; }
  e.pts.push(pt); e.lastT=t||Date.now(); if(e.pts.length>3000) e.pts=e.pts.filter(function(_,i){ return i%2===0; }); ls.set(PK,o); return true; }
function liveDrop(id){ var o=lp(); if(o[id]){ delete o[id]; ls.set(PK,o); } }
function thin(p){ if(!p||p.length<=120) return p||[]; var k=Math.ceil(p.length/120); return p.filter(function(_,i){ return i%k===0||i===p.length-1; }); }
/* σημεία φάσης για προβολή: της εγγραφής + τα τοπικά */
function phasePts(it,phase){ var s=it&&it[phase]; var a=(s&&s.pts)||[]; var st=it&&(it.state==='setting'?'set':it.state==='hauling'?'haul':null); return st===phase?a.concat(livePts(it.id,phase)):a; }
/* ---------- native GPS (απόφαση Dinos 4, 19/12) ----------
   Στην εφαρμογή (Android/iPhone): μέσα σε έξοδο τα σημεία έρχονται από τη διαδρομή της εξόδου (native, σβηστή οθόνη) — χωρίς watchPosition και wakeLock.
   Χωρίς έξοδο: η ίδια native υπηρεσία ξεκινά με δικό της id, ΜΟΝΟ όσο διαρκεί ρίψη ή ανέβασμα, χωρίς παλμό και χωρίς τίποτα στον server (url κενό),
   με ειδοποίηση «Alkyon · εργαλείο στη θάλασσα». Σταματά με το «Τέλος», ή στα 60′ (με υπενθύμιση). Αν ξεκινήσει έξοδος, την παίρνει η έξοδος.
   Στο web/PWA μένει το watchPosition με αναμμένη οθόνη, όπως πριν. ⚠ NOT VERIFIED ON REAL DEVICE. */
var NK='alkyon-gear-nat', NMAX=60*60000, NNID=7300001;
function NTv(){ return window.AKN&&window.AKN.trip; }
function tripOn(){ try{ return !!(B.trip&&B.trip.active&&B.trip.active()); }catch(e){ return false; } }
function hexKey(){ var b=new Uint8Array(16); try{ crypto.getRandomValues(b); }catch(e){ for(var i=0;i<b.length;i++) b[i]=Math.random()*256; } return Array.prototype.map.call(b,function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }
function LNp(){ try{ return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications||null; }catch(e){ return null; } }
function remind(at){ var ln=LNp(); if(!ln) return; try{ var c=ln.cancel({notifications:[{id:NNID}]}); if(c&&c.catch) c.catch(function(){}); }catch(e){}
  if(!at) return; try{ var r=ln.schedule({notifications:[{id:NNID,title:T('Εργαλείο: τέλος καταγραφής διαδρομής','Gear: line recording stopped'),body:T('Πέρασαν 60′ σε ρίψη ή ανέβασμα. Η διαδρομή του εργαλείου δεν καταγράφεται πια· πάτα «Τέλος» στην εφαρμογή όταν τελειώσεις.','60′ in a set or haul. The gear line is no longer recorded; tap “Finish” in the app when you are done.'),channelId:'alkyon',smallIcon:'ic_stat_alkyon',iconColor:'#FF7A4D',schedule:{at:new Date(at),allowWhileIdle:true},extra:{alkGear:1}}]}); if(r&&r.catch) r.catch(function(){}); }catch(e){} }
function natState(){ var o=ls.get(NK,null); return o&&o.gid?o:null; }
function natPull(){ var n=NTv(), o=natState(); if(!n||!o||!n.fixes) return Promise.resolve(0);
  return n.fixes({id:'gear-'+o.gid,since:o.since||0}).then(function(r){ var a=(r&&r.fixes)||[], g=G(), it=g.items.filter(function(x){ return x.id===o.gid; })[0], k=0, mx=o.since||0;
    if(!it||!(it.state==='setting'||it.state==='hauling')) return 0;
    a.forEach(function(f){ if(!f||f.length<3||f[3]>60) return; mx=Math.max(mx,+f[2]||0); if(liveAdd(it,[R(+f[0]),R(+f[1])],+f[2])) k++; });
    var q=natState(); if(q&&q.gid===o.gid){ q.since=mx; ls.set(NK,q); } if(k) B.emit('gear-pos'); return k; }).catch(function(){ return 0; }); }
function natStart(it){ var n=NTv(), o=natState(); if(!n||!it) return; if(o&&o.gid===it.id) return;
  var p=o?natPull():Promise.resolve(); p.then(function(){ var t0=Date.now();
    ls.set(NK,{gid:it.id,since:t0-5000,t0:t0}); remind(t0+NMAX);
    n.start({id:'gear-'+it.id,key:hexKey(),url:'',apikey:'',interval:180,title:T('Alkyon · εργαλείο στη θάλασσα','Alkyon · gear at sea'),text:T('Καταγραφή της διαδρομής του εργαλείου. Τέλος από την εφαρμογή.','Recording the gear line. Finish it in the app.')})
      .then(function(r){ var q=natState(); if(q&&q.gid===it.id){ q.ns=r&&r.ok?'ok':'no:'+String((r&&r.err)||'?').slice(0,20); ls.set(NK,q); } },function(e){ var q=natState(); if(q&&q.gid===it.id){ q.ns='err:'+String((e&&(e.code||e.message))||e||'?').slice(0,40); ls.set(NK,q); } }); }); }
/* σταματά την υπηρεσία του εργαλείου· ΠΟΤΕ την υπηρεσία μιας εξόδου που τρέχει (την πήρε η έξοδος) */
function natStop(cap){ var n=NTv(), o=natState(); if(!n||!o||o.stopped) return Promise.resolve(); return natPull().then(function(){ ls.set(NK,cap?{gid:o.gid,t0:o.t0,stopped:1}:null); if(!cap) remind(0); if(!tripOn()&&n.stop) return n.stop().catch(function(){}); }); }   /* cap = 60′: σταματά και ΔΕΝ ξαναρχίζει για το ίδιο εργαλείο (η υπενθύμιση έχει ήδη προγραμματιστεί) */
var wid=null, wl=null, nT=0;
function webStop(){ if(wid!=null){ try{ navigator.geolocation.clearWatch(wid); }catch(e){} wid=null; } if(wl){ try{ wl.release(); }catch(e){} wl=null; } }
function watch(){
  var a=active();
  if(!a){ webStop(); natStop(); if(natState()&&natState().stopped){ ls.set(NK,null); remind(0); } clearInterval(nT); nT=0; return; }
  if(NTv()){ webStop();
    if(tripOn()){ natStop(); }   /* μέσα σε έξοδο: τα σημεία από τη διαδρομή της εξόδου, στο τέλος της φάσης */
    else { var o=natState(); if(o&&o.gid===a.id&&!o.stopped&&Date.now()-(o.t0||0)>=NMAX){ natStop(true); } else if(!o||o.gid!==a.id){ natStart(a); } }
    if(!nT) nT=setInterval(function(){ var o=natState(); if(o&&!o.stopped){ if(!document.hidden) natPull(); if(Date.now()-(o.t0||0)>=NMAX) natStop(true); } },60000);
    return; }
  /* web/PWA: η οθόνη μένει αναμμένη όσο τρέχει ρίψη ή ανέβασμα (αλλιώς ο browser σταματά το GPS) */
  if(!wl&&navigator.wakeLock&&!document.hidden){ try{ navigator.wakeLock.request('screen').then(function(l){ wl=l; l.addEventListener('release',function(){ wl=null; }); }).catch(function(){}); }catch(e){} }
  if(wid!=null||!navigator.geolocation) return;
  wid=navigator.geolocation.watchPosition(function(p){
    var it=active(); if(!it) return; var c=p.coords; if(c.accuracy&&c.accuracy>60) return;
    if(liveAdd(it,[R(c.latitude),R(c.longitude)],Date.now())) B.emit('gear-pos');
  },function(){},{enableHighAccuracy:true,maximumAge:5000,timeout:30000});
}
document.addEventListener('visibilitychange',function(){ if(!document.hidden){ watch(); natPull(); } });
try{ B.on('trip',function(){ setTimeout(watch,50); }); }catch(e){}
setTimeout(function(){ gearSync(); watch(); gearFix(); },1500);

/* τέλος φάσης: σημεία εγγραφής + τοπικά (+ μέσα σε έξοδο, της διαδρομής της εξόδου) → αραιωμένα ≤ 120 */
function closePts(it,phase,tEnd){ var s=it[phase]||{}, pts=(s.pts||[]).concat(livePts(it.id,phase));
  try{ var tr=B.trip&&B.trip.track&&B.trip.track(); if(tr&&Array.isArray(tr.pts)&&s.ta){ var add=tr.pts.filter(function(q){ return +q[2]>=s.ta&&+q[2]<=(tEnd||Date.now()); }).map(function(q){ return [R(+q[0]),R(+q[1]),+q[2]]; });
      if(add.length){ var all=pts.map(function(q,i){ return [q[0],q[1],i===0?s.ta:(s.ta+i)]; }).concat(add).sort(function(x,y){ return x[2]-y[2]; }), outp=[]; all.forEach(function(q){ var l=outp[outp.length-1]; if(!l||dist(l,q)>=10) outp.push([q[0],q[1]]); }); pts=outp; } } }catch(e){}
  liveDrop(it.id); return thin(pts); }
function withTrip(){ return B.trip&&B.trip.mergeNow?B.trip.mergeNow().catch(function(){}):Promise.resolve(); }

/* ---------- ενέργειες ---------- */
function newId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,5); }
/* m-fishctx-data (§18Β 8): άλλο εργαλείο σε εξέλιξη → ερώτηση «Τέλος του Δίχτυ 1 εδώ;» αντί για μπλοκάρισμα. Ναι = κλείνει εδώ· Όχι = συνεχίζουν και τα δύο. */
function busy(go){ var a=active(); if(!a){ go(); return; }
  var ask=B.ask?B.ask(T('Τέλος του «','Finish “')+nm(a)+T('» εδώ;','” here?'),[T('Τέλος εδώ','Finish here'),T('Όχι, συνεχίζει','No, keep it going')],false):Promise.resolve(false);
  Promise.resolve(ask).then(function(y){ if(y){ (a.state==='setting'?endSet:endHaul)(a.id,go); } else go(); }); }
/* ---------- m-gear-pick (21/12/2026, Dinos 03:59 μέσω Εξοπλισμού): «Ποιο ρίχνεις;» — τα δικά σου δίχτυα / παραγάδια / κλουβιά (εγγραφές tackle με type net|ll|trap, m-tk-gear).
   Η ρίψη κρατά tkg (id του κομματιού) και tkgs (στιγμιότυπο ονόματος/στοιχείων, για να διαβάζεται και αν σβηστεί το κομμάτι). Χωρίς καταχωρισμένα εργαλεία του τύπου, τίποτα δεν αλλάζει. ---------- */
function tkOf(type){ try{ return (B.store&&B.store.raw?B.store.raw('tackle'):[]).filter(function(x){ return x&&!x.deleted&&x.type===type; }).sort(function(a,b){ return (b.star?1:0)-(a.star?1:0)||String(a.name||'').localeCompare(String(b.name||'')); }); }catch(e){ return []; } }
function tkBusy(id){ return !!id&&G().items.some(function(i){ return i.tkg===id&&(i.state==='setting'||i.state==='hauling'||i.state==='out'); }); }
function tkSnap(t){ var o={name:String(t.name||'')}; ['len','mesh','ht','nk','hooks','hsz','n','tgt'].forEach(function(k){ if(t[k]!=null&&t[k]!=='') o[k]=t[k]; }); return o; }
function tkSub(t){ var a=[], N=function(v,d){ return B.num?B.num(+v,d||0):String(v); }; if(t.type==='net'){ if(+t.len>0) a.push(N(t.len)+' m'); if(+t.mesh>0) a.push(T('μάτι ','mesh ')+N(t.mesh)+' mm'); if(+t.ht>0) a.push(T('ύψος ','height ')+N(t.ht,1)+' m'); }
  else if(t.type==='ll'){ if(+t.hooks>0) a.push(N(t.hooks)+T(' αγκίστρια',' hooks')); if(+t.len>0) a.push(N(t.len)+' m'); } else if(t.type==='trap'){ if(+t.n>0) a.push(N(t.n)+T(' κλουβιά',' pots')); if(t.tgt) a.push(DN(String(t.tgt))); } return a.join(' · '); }
function tkName(t,type){ return DN(String(t.name||'').trim())||tn(type); }
/* fresh: μόνο πρόσφατο στίγμα (2′)· παλιά θέση σε φράγμα δεν κρύβει ποτέ το δίχτυ */
function hereCy(fresh){ var p=null; try{ p=B.lastPos&&B.lastPos(); }catch(e){} if(fresh&&!(p&&p.t>0&&Date.now()-p.t<=120000)) return null; return p&&typeof p.lat==='number'?[p.lat,p.lon]:null; }
function pickTk(type,title,go){ var L=tkOf(type), nn=type==='net'&&B.nets&&B.nets.cy(hereCy()); /* m-nets-zone: στην Κύπρο το «Δίχτυ» ανοίγει πάντα το φύλλο, με τη γραμμή για τους ερασιτέχνες */ if(!L.length&&!nn){ go(null); return; } var sh, body=h('div',{class:'gpick'}); if(nn) body.append(B.nets.note(false,true));
  L.forEach(function(t){ var busyNow=tkBusy(t.id), sub=[tkSub(t),busyNow?T('στο νερό','in the water'):''].filter(Boolean).join(' · ');
    body.append(h('button',{class:'btn gpk'+(busyNow?' busy':''),type:'button','data-id':t.id,'aria-disabled':busyNow?'true':null,onclick:function(){ if(busyNow){ B.toast(T('Αυτό είναι ήδη στο νερό. Σήκωσέ το πρώτα ή διάλεξε άλλο.','This one is already in the water. Haul it first or pick another.')); return; } sh.close(); setTimeout(function(){ go(t); },60); }},
      h('b',{text:(t.star?'★ ':'')+tkName(t,type)}),sub?h('small',{text:sub}):null)); });
  body.append(h('button',{class:'btn gpk gpknone',type:'button','data-id':'',onclick:function(){ sh.close(); setTimeout(function(){ go(null); },60); }},h('b',{text:T('Χωρίς καταχωρισμένο','Unlisted gear')}),h('small',{text:tn(type)})));
  sh=B.sheet({title:title||T('Ποιο ρίχνεις;','Which one?'),body:body}); }
var tkPend={}; /* ChatGPT P1: ούτε διπλό πάτημα ούτε απευθείας κλήση με id φτιάχνει δεύτερη ρίψη για το ίδιο εργαλείο */
function tkFree(tk){ if(!tk||!tk.id) return true; if(tkBusy(tk.id)||tkPend[tk.id]){ B.toast(T('Αυτό είναι ήδη στο νερό. Σήκωσέ το πρώτα ή διάλεξε άλλο.','This one is already in the water. Haul it first or pick another.')); return false; } tkPend[tk.id]=1; setTimeout(function(){ delete tkPend[tk.id]; },20000); return true; }
function tkStamp(it,t){ if(t&&t.id){ it.tkg=t.id; it.tkgs=tkSnap(t); var n=String(t.name||'').trim(); if(n) it.name=n; } return it; }
function startSet(type,tk){ if(!tkFree(tk)) return; busy(function(){ here().then(function(p){ if(!p){ B.toast(T('Δεν βρέθηκε θέση GPS. Δοκίμασε ξανά.','No GPS fix. Try again.')); return; }
  var g=G(); g.seq[type]=(g.seq[type]||0)+1; var pt=TYPES[type].pt;
  if(tk&&tkBusy(tk.id)){ delete tkPend[tk.id]; return; } /* ένα εργαλείο δεν έχει δύο ενεργές ρίψεις μαζί */
  var it0=tkStamp({id:newId(),type:type,name:tn(type)+' '+g.seq[type],state:pt?'out':'setting',set:{a:p,ta:Date.now(),pts:[p],b:pt?p:null,tb:pt?Date.now():null},haul:null},tk); g.items.push(it0);
  put(g); if(tk) delete tkPend[tk.id]; B.toast((pt?T('Τοποθετήθηκε: ','Placed: '):T('Ρίψη: ','Setting: '))+nm(it0)); }); }); }
function haulNew(type,tk){ if(!tkFree(tk)) return; busy(function(){ here().then(function(p){ if(!p){ B.toast(T('Δεν βρέθηκε θέση GPS. Δοκίμασε ξανά.','No GPS fix. Try again.')); return; }
  var g=G(); g.seq[type]=(g.seq[type]||0)+1;
  if(tk&&tkBusy(tk.id)){ delete tkPend[tk.id]; return; }
  g.items.push(tkStamp({id:newId(),type:type,name:tn(type)+' '+g.seq[type],state:'hauling',set:{a:null,ta:null,pts:[],b:null,tb:null,unknown:true},haul:{a:p,ta:Date.now(),pts:[p],b:null,tb:null}},tk));
  put(g); B.toast(T('Ανέβασμα. Τα ψάρια που καταγράφεις θα συνδέονται με αυτό το εργαλείο.','Hauling. Catches you log are linked to this gear.')); }); }); }
function endSet(id,then){ Promise.all([here(),natPull(),withTrip()]).then(function(r){ var p=r[0], g=G(), it=g.items.filter(function(x){ return x.id===id; })[0]; if(!it) return;
  var now=Date.now(), pts=closePts(it,'set',now); if(p){ var l=pts[pts.length-1]; if(!l||dist(l,p)>3) pts.push(p); it.set.b=p; } else it.set.b=pts[pts.length-1]||it.set.a;
  it.set.pts=pts; it.set.tb=now; it.state='out'; put(g); B.toast(T('Τέλος ρίψης: ','Set finished: ')+nm(it)); if(then) setTimeout(then,60); }); }
function startHaul(id){ busy(function(){ here().then(function(p){ if(!p){ B.toast(T('Δεν βρέθηκε θέση GPS. Δοκίμασε ξανά.','No GPS fix. Try again.')); return; }
  var g=G(), it=g.items.filter(function(x){ return x.id===id; })[0]; if(!it) return; it.haul={a:p,ta:Date.now(),pts:[p],b:null,tb:null}; it.state='hauling'; mine(it); put(g);
  B.toast(T('Ανέβασμα: ','Hauling: ')+nm(it)+T('. Τα ψάρια συνδέονται με αυτό.','. Catches are linked to it.')); }); }); }
/* τέλος ανεβάσματος. Με ενεργή έξοδο: η ριξιά ανήκει σε ΑΥΤΗ την έξοδο (att = id εξόδου) και τα ψάρια της παίρνουν την έξοδο (trip). */
function endHaul(id,then){ Promise.all([here(),natPull(),withTrip()]).then(function(r){ var p=r[0], g=G(), it=g.items.filter(function(x){ return x.id===id; })[0]; if(!it) return;
  var now=Date.now(), pts=closePts(it,'haul',now); if(p){ var l=pts[pts.length-1]; if(!l||dist(l,p)>3) pts.push(p); it.haul.b=p; } else it.haul.b=pts[pts.length-1]||it.haul.a;
  it.haul.pts=pts; it.haul.tb=now; it.state='done'; it.done=now;
  var sid=null; try{ var sf=ls.get('alkyon-safe',{})||{}; if(sf.active&&sf.id) sid=sf.id; }catch(e){}
  if(sid&&!it.att) it.att=sid;
  put(g);
  if(sid){ try{ B.store.raw('bites').forEach(function(b){ if(b&&!b.deleted&&b.gear===it.id&&!b.trip) B.store.save('bites',Object.assign({},b,{trip:sid})); }); }catch(e){} }
  var f=fishOf(it); B.toast(nm(it)+': '+f.n+' '+T('ψάρια','catches')+(f.kg?', '+B.num(f.kg,1)+' kg':'')); if(then) setTimeout(then,60); }); }

/* ---------- m-trip-gear (Dinos 26/12 01:33, 02:36): ενέργειες μέσα στην έξοδο, για το φύλλο και τη μπάρα του v4/tripgear.js ----------
   Η ώρα είναι του ΠΑΤΗΜΑΤΟΣ και η ριξιά γράφεται αμέσως· το GPS συμπληρώνεται μετά. Χωρίς GPS δεν χάνεται: μένει χωρίς θέση (set.a / haul.a = null), ποτέ παλιό στίγμα.
   Καμία ερώτηση «Τέλος εδώ;»: πολλά εργαλεία μαζί. Κάθε ενέργεια γυρίζει «αναίρεση» για ΑΥΤΟ το id, που ισχύει μόνο αν η ριξιά είναι ακόμη όπως την άφησε η ενέργεια. */
var gxLast={};
function gxGet(g,id){ return g.items.filter(function(x){ return x.id===id; })[0]||null; }
function gxOnce(k){ var n=Date.now(); if(gxLast[k]&&n-gxLast[k]<2500) return false; gxLast[k]=n; return true; }   /* δεύτερο πάτημα δεν γράφει δεύτερη ριξιά */
function gxCopy(o){ return o?JSON.parse(JSON.stringify(o)):o; }
function gxPos(id,ph,ta,fn){ here().then(function(p){ var g=G(), it=gxGet(g,id), s=it&&it[ph]; if(!s||s.ta!==ta||!p||s.a){ if(fn) fn(!!(s&&s.a)); return; } s.a=p; s.pts=[p].concat(s.pts||[]); if(TYPES[it.type].pt&&ph==='set') s.b=p; mine(it); put(g); if(fn) fn(true); }); }
B.gearDo={
  set:function(type,tkId,fn){ if(!TYPES[type]) return null; var tk=tkId?tkOf(type).filter(function(x){ return x.id===tkId; })[0]||null:null, t=Date.now(), pt=TYPES[type].pt; if(tk&&tkBusy(tk.id)) return null; if(!gxOnce('set:'+type+':'+(tkId||''))) return null;
    var g=G(); g.seq[type]=(g.seq[type]||0)+1; var it=tkStamp({id:newId(),type:type,name:tn(type)+' '+g.seq[type],state:pt?'out':'setting',set:{a:null,ta:t,pts:[],b:null,tb:pt?t:null},haul:null},tk), id=it.id; g.items.push(it); if(!put(g)) return null; gxPos(id,'set',t,fn);
    return {id:id,name:nm(it),t:t,undo:function(){ var g=G(), x=gxGet(g,id); if(!x||x.haul||x.state!==(pt?'out':'setting')||fishOf(x).n) return false; g.items=g.items.filter(function(y){ return y.id!==id; }); liveDrop(id); return put(g); }}; },
  setEnd:function(id,fn){ var t=Date.now(), a=gxGet(G(),id); if(!a||a.state!=='setting'||!gxOnce('e:'+id)) return null; var was=gxCopy(a.set);
    var g=G(), it=gxGet(g,id); it.set.pts=closePts(it,'set',t); it.set.b=it.set.pts[it.set.pts.length-1]||it.set.a; it.set.tb=t; it.state='out'; mine(it); if(!put(g)) return null;
    here().then(function(p){ if(!p) return; var g=G(), x=gxGet(g,id), l; if(!x||!x.set||x.set.tb!==t) return; l=x.set.pts[x.set.pts.length-1]; if(!l||dist(l,p)>3) x.set.pts.push(p); x.set.b=p; if(!x.set.a) x.set.a=x.set.pts[0]; mine(x); put(g); if(fn) fn(true); });
    return {id:id,name:nm(it),t:t,undo:function(){ var g=G(), x=gxGet(g,id); if(!x||x.state!=='out'||x.set.tb!==t) return false; x.set.b=null; x.set.tb=null; if(was.a) x.set.a=was.a; x.state='setting'; mine(x); return put(g); }}; },
  haul:function(id,fn){ var t=Date.now(), g=G(), it=gxGet(g,id); if(!it||it.state!=='out'||!gxOnce('h:'+id)) return null; it.haul={a:null,ta:t,pts:[],b:null,tb:null}; it.state='hauling'; mine(it); if(!put(g)) return null; gxPos(id,'haul',t,fn);
    return {id:id,name:nm(it),t:t,undo:function(){ var g=G(), x=gxGet(g,id); if(!x||x.state!=='hauling'||!x.haul||x.haul.ta!==t||fishOf(x).n) return false; x.haul=null; x.state='out'; liveDrop(id); mine(x); return put(g); }}; },
  haulNew:function(type,tkId,fn){ if(!TYPES[type]) return null; var tk=tkId?tkOf(type).filter(function(x){ return x.id===tkId; })[0]||null:null, t=Date.now(); if(tk&&tkBusy(tk.id)) return null; if(!gxOnce('hn:'+type)) return null;
    var g=G(); g.seq[type]=(g.seq[type]||0)+1; var it=tkStamp({id:newId(),type:type,name:tn(type)+' '+g.seq[type],state:'hauling',set:{a:null,ta:null,pts:[],b:null,tb:null,unknown:true},haul:{a:null,ta:t,pts:[],b:null,tb:null}},tk), id=it.id; g.items.push(it); if(!put(g)) return null; gxPos(id,'haul',t,fn);
    return {id:id,name:nm(it),t:t,undo:function(){ var g=G(), x=gxGet(g,id); if(!x||x.state!=='hauling'||fishOf(x).n) return false; g.items=g.items.filter(function(y){ return y.id!==id; }); liveDrop(id); return put(g); }}; },
  haulEnd:function(id){ var t=Date.now(), g=G(), it=gxGet(g,id); if(!it||it.state!=='hauling'||!gxOnce('e:'+id)) return null; var hadA=!!it.att, sid=null, tied=[]; it.haul.pts=closePts(it,'haul',t); it.haul.b=it.haul.pts[it.haul.pts.length-1]||it.haul.a; it.haul.tb=t; it.state='done'; it.done=t;
    try{ var sf=ls.get('alkyon-safe',{})||{}; if(sf.active&&sf.id) sid=sf.id; }catch(e){} if(sid&&!it.att) it.att=sid; mine(it); if(!put(g)) return null;
    if(sid) B.store.raw('bites').forEach(function(b){ if(b&&!b.deleted&&b.gear===id&&!b.trip){ tied.push(b.id); B.store.save('bites',Object.assign({},b,{trip:sid})); } });
    here().then(function(p){ if(!p) return; var g=G(), x=gxGet(g,id), l; if(!x||!x.haul||x.haul.tb!==t) return; l=x.haul.pts[x.haul.pts.length-1]; if(!l||dist(l,p)>3) x.haul.pts.push(p); x.haul.b=p; if(!x.haul.a) x.haul.a=x.haul.pts[0]; mine(x); put(g); });
    /* η ίδια ριξιά ξανανοίγει· τα ψάρια μένουν δεμένα σε αυτήν, και ό,τι έδεσε με την έξοδο το τέλος λύνεται */
    return {id:id,name:nm(it),t:t,undo:function(){ var g=G(), x=gxGet(g,id); if(!x||x.state!=='done'||x.done!==t) return false; x.haul.b=null; x.haul.tb=null; delete x.done; x.state='hauling'; if(!hadA&&x.att===sid) delete x.att; mine(x); if(!put(g)) return false;
      tied.forEach(function(b){ var y=B.store.get('bites',b); if(y&&y.trip===sid&&y.gear===id){ y=Object.assign({},y); delete y.trip; B.store.save('bites',y); } }); return true; }}; },
  place:function(id,la,lo){ var g=G(), it=gxGet(g,id), s; if(!it) return false; s=it.set&&!it.set.a&&!it.set.unknown?it.set:it.haul&&!it.haul.a?it.haul:null; if(!s) return false; s.a=[R(la),R(lo)]; s.pts=[s.a].concat(s.pts||[]); if(!s.b&&s.tb) s.b=s.a; mine(it); return put(g); },
  noPos:function(it){ return !!(it&&((it.set&&!it.set.unknown&&!it.set.a&&!(it.set.pts||[]).length)||(it.haul&&!it.haul.a&&!(it.haul.pts||[]).length&&it.set&&it.set.unknown))); },
  mine:function(type){ return tkOf(type).map(function(t){ return {id:t.id,star:!!t.star,name:tkName(t,type),sub:tkSub(t),busy:tkBusy(t.id)}; }); },
  list:function(){ return G().items.filter(function(i){ return i.state&&i.state!=='done'; }); },
  name:function(it){ return nm(it); }, dist:function(it,p){ var a=it&&((it.set&&(it.set.a||it.set.b))||(it.haul&&it.haul.a)); return a&&p?dist(a,[p.lat,p.lon]):null; },
  /* μόλις ανέβηκε: ως 30′, στην ίδια έξοδο, αν δεν ξεκίνησε νέα ρίψη μετά */
  last:function(sid,since){ var g=G(), d=g.items.filter(function(i){ return i.state==='done'&&i.done&&i.att===sid&&Date.now()-i.done<1800000&&i.done>=(since||0); }).sort(function(a,b){ return b.done-a.done; })[0]; if(!d||g.items.some(function(i){ return i.set&&i.set.ta>d.done; })) return null; return {id:d.id,type:d.type,name:nm(d),recent:1,t:d.done}; }
};

/* για τη φόρμα ψαριού: σύνδεση με το εργαλείο που ανεβαίνει τώρα.
   m-fishctx-data: (α) όχι αν διάλεξες εξοπλισμό καλαμιού (rec.tk) · (β) ρητό gt, μία τιμή tech · (γ) χωρίς τεχνητό/εξοπλισμό καλαμιού · (δ) «Ιδιωτικό» από προεπιλογή. */
B.gearHauling=function(){ return hauling(); };
/* m-gear-pick: από τον Εξοπλισμό — B.gearStart('net'|'ll'|'trap'[, id κομματιού]) ανοίγει κατευθείαν τη Νέα ρίψη του τύπου (με «Ποιο ρίχνεις;» αν δεν δόθηκε κομμάτι) */
B.gearStart=function(type,tkId){ if(!TYPES[type]) return false; var t=tkId?tkOf(type).filter(function(x){ return x.id===tkId; })[0]:null; if(t){ startSet(type,t); return true; } pickTk(type,null,function(x){ startSet(type,x); }); return true; };
B.gearTkBusy=tkBusy;
B.gearHaulingAll=function(){ return G().items.filter(function(i){ return i.state==='hauling'; }).sort(function(x,y){ return ((y.haul||{}).ta||0)-((x.haul||{}).ta||0); }).map(function(i){ return {id:i.id,type:i.type,name:nm(i)}; }); };   /* m-fishctx-catch γ: όλες οι ριξιές που ανεβαίνουν, για το «Πώς» του ψαριού */
B.gearEnd={set:function(id,f){ endSet(id,f); },haul:function(id,f){ endHaul(id,f); }};   /* για τα tests και για το catch */
B.gearTag=function(rec,o){ var it=hauling()||(B.tripGear&&B.tripGear.recentIt&&B.tripGear.recentIt())||null; if(!it||rec.miss||rec.gear) return rec; if(rec.tk&&rec.tk.length&&!(o&&o.force)) return rec;
  rec.gear=it.id; rec.gt=it.type; rec.gearName=nm(it); if(!rec.tech) rec.tech=TECH[it.type]||''; B.gearStrip(rec); if(!(o&&o.keepPriv)) rec.priv=true; return rec; };
/* ψάρι από εργαλείο: τίποτα από τον εξοπλισμό καλαμιού (τεχνητό, βάρος, νούμερο, αγκίστρι) */
B.gearStrip=function(rec){ ['tk','tkw','tks','tkh','lure','lk'].forEach(function(k){ delete rec[k]; }); return rec; };
B.gearTech=function(type){ return TECH[type]||''; };
/* 21/11/2026 (φάση 1β): ρητό είδος εργαλείου (rec.gt) σε κάθε ψάρι από ανέβασμα· για παλιά ψάρια χωρίς gt, από το ίδιο το εργαλείο.
   Το «Βοήθησε την πρόγνωση» στέλνει ως τεχνική το είδος του εργαλείου, ώστε ο server να το κρατά έξω από τα «πότε τσιμπάνε» ακόμα κι αν ο χρήστης έγραψε άλλη τεχνική. */
B.gearTypeOf=function(rec){ if(!rec||!rec.gear) return null; if(rec.gt&&TYPES[rec.gt]) return rec.gt; var g=B.gearFind&&B.gearFind(rec.gear); return g&&TYPES[g.type]?g.type:null; };
B.gearTn=function(type){ return TYPES[type]?tn(type):null; };
B.gearOf=function(id){ return G().items.filter(function(x){ return x.id===id; })[0]||null; };
/* v31z549: εργαλείο και από παλιές εξόδους (αρχείο), για «Στον χάρτη» */
B.gearFind=function(id){ var g=B.gearOf(id); if(g) return g; var f=null; B.store.raw('trips').forEach(function(t){ if(f||t.deleted) return; (t.gear||[]).forEach(function(x){ if(!f&&x&&x.id===id) f=x; }); }); return f; };
B.gearPts=function(g){ var pts=[]; if(!g) return pts; ['set','haul'].forEach(function(k){ var s=g[k]; if(!s) return; var pp=phasePts(g,k); if(pp&&pp.length) pts=pts.concat(pp); else { if(s.a) pts.push(s.a); if(s.b) pts.push(s.b); } }); return pts; };
/* m-fishctx-data (§18Β 8): αλλαγή / αποσύνδεση ψαριού από ριξιά → ξαναμετρά n/kg της ριξιάς στις εξόδους που την έχουν. Το κουμπί μπαίνει στο catch. */
B.gearRelink=function(bite,gearId){ if(!bite||!bite.id) return null; var b=B.store.get('bites',bite.id)||bite, old=b.gear||null, nb=Object.assign({},b);
  if(gearId){ var it=B.gearFind(gearId); if(!it) return null; nb.gear=it.id; nb.gt=it.type; nb.gearName=nm(it); if(!nb.tech||(B.fishCtx&&B.fishCtx.techType(nb.tech))) nb.tech=TECH[it.type]||nb.tech; B.gearStrip(nb); }
  else { delete nb.gear; delete nb.gt; delete nb.gearName; if(B.fishCtx&&B.fishCtx.techType(nb.tech)) nb.tech=''; }
  var id=B.store.save('bites',nb); if(!id) return null;
  [old,gearId].filter(Boolean).forEach(function(gid){ var it=B.gearOf(gid)||{id:gid}, f=fishOf(it);
    B.store.raw('trips').forEach(function(t){ if(t.deleted||!Array.isArray(t.gear)) return; var ch=false, ng=t.gear.map(function(x){ if(x&&x.id===gid&&(x.n!==f.n||x.kg!==f.kg)){ ch=true; return Object.assign({},x,{n:f.n,kg:f.kg}); } return x; }); if(ch) B.store.save('trips',Object.assign({},t,{gear:ng})); }); });
  return id; };

/* ---------- καθαρισμός διπλών ριξιών στις εξόδους (§18Β 18, απόφαση Dinos 08:47) — ΜΙΑ φορά ανά κινητό ----------
   Αν υπάρχει έξοδος 'g'+id (δική της, π.χ. «Παλιά ρίψη» / ρολόι), η ριξιά βγαίνει από όλες τις άλλες εξόδους. Αλλιώς μένει μόνο στην έξοδο που
   περιέχει την ώρα ανεβάσματος· αν δεν υπάρχει τέτοια, στην πρώτη. Αλλάζει ΜΟΝΟ τη λίστα gear της εξόδου (όχι count/kg).
   Οι έξοδοι που αλλάζουν παίρνουν νέο _u (save). Ό,τι αφαιρείται κρατιέται τοπικά (alkyon-gearfix-1219-bak). */
var FIX='alkyon-gearfix-1219';
function gearFixRun(trips){ var by={}, own={}, plan=[];
  trips.forEach(function(t){ if(!t||t.deleted) return; if(/^g/.test(String(t.sid||''))) own[String(t.sid).slice(1)]=t.id; (Array.isArray(t.gear)?t.gear:[]).forEach(function(x){ if(x&&x.id) (by[x.id]=by[x.id]||[]).push(t); }); });
  Object.keys(by).forEach(function(gid){ var ts=by[gid]; if(ts.length<2&&!(own[gid]&&ts.length===1&&ts[0].id!==own[gid])) return;
    var keep=null; if(own[gid]) keep=own[gid];
    else { var x=null; ts[0].gear.forEach(function(y){ if(y&&y.id===gid) x=y; }); var hb=x&&x.haul&&(x.haul.tb||x.haul.ta);
      var hit=ts.filter(function(t){ return hb&&t.startMs&&t.endMs&&hb>=t.startMs&&hb<=t.endMs; })[0];
      keep=(hit||ts.slice().sort(function(a,b){ return (a.startMs||0)-(b.startMs||0); })[0]).id; }
    ts.forEach(function(t){ if(t.id!==keep) plan.push({trip:t.id,gid:gid}); }); });
  return plan; }
B.gearFixPlan=gearFixRun;
function gearFix(){ try{ if(ls.get(FIX,0)) return 0; var signed=!!(B.cloud&&B.cloud.session&&B.cloud.session()); if(signed&&!ls.get('alkyon-last',0)) return 0; /* πρώτα ο πρώτος συγχρονισμός */
  var trips=B.store.raw('trips'), plan=gearFixRun(trips), bak=[], by={};
  plan.forEach(function(p){ (by[p.trip]=by[p.trip]||{})[p.gid]=1; });
  Object.keys(by).forEach(function(tid){ var t=B.store.get('trips',tid); if(!t) return; var rm=(t.gear||[]).filter(function(x){ return x&&by[tid][x.id]; }); if(!rm.length) return;
    bak.push({trip:tid,sid:t.sid||null,gear:rm}); var ng=(t.gear||[]).filter(function(x){ return !(x&&by[tid][x.id]); }); var nt=Object.assign({},t); if(ng.length) nt.gear=ng; else delete nt.gear; B.store.save('trips',nt); });
  if(bak.length) ls.set(FIX+'-bak',(ls.get(FIX+'-bak',[])||[]).concat(bak)); ls.set(FIX,Date.now()); return bak.length; }catch(e){ return 0; } }
B.gearFix=gearFix;

/* ---------- πίνακας ενεργειών (από τον χάρτη) ---------- */
B.gearPanel=function(){ if(B.tripGear&&B.tripGear.on()) return B.tripGear.open();   /* m-trip-gear: ίδιο φύλλο από παντού, όσο τρέχει η έξοδος */
  var g=G(), a=active(g), AA=actives(g), body=h('div',{class:'bform'}), sh;
  if(!(B.nets&&B.nets.live().length)) body.append(h('p',{class:'warnbox',text:T('Δίχτυα και παραγάδια είναι συνήθως εργαλεία επαγγελματικής αλιείας. Η καταγραφή δεν νομιμοποιεί το εργαλείο: έλεγξε την ισχύουσα νομοθεσία.','Nets and longlines are usually commercial gear. Logging does not make the gear legal: check the regulations.')+grNote()}));
  if(B.nets&&B.nets.live().length){ var nb0=h('div'), nbp=function(){ nb0.replaceChildren(B.nets.note(B.nets.live().some(B.nets.warnIt))); }; nbp(); B.nets.need(nbp); body.append(nb0); }
  var TK=Object.keys(TYPES).filter(function(k){ return k!=='net'||!B.nets||!B.nets.noNet(hereCy(true)); }); /* Dinos 1/1/2027 00:23: σε φράγμα της Κύπρου δεν εμφανίζεται το δίχτυ */
  /* m-fishctx-data: μία κάρτα για κάθε εργαλείο σε ρίψη/ανέβασμα (μπορούν να τρέχουν μαζί) */
  AA.forEach(function(a){ var f=fishOf(a), pp=phasePts(a,a.state==='setting'?'set':'haul'), ph=a.state==='setting'?a.set:a.haul;
    body.append(h('div',{class:'card gact'},h('b',{text:(a.state==='setting'?T('Ρίχνεις: ','Setting: '):T('Ανεβάζεις: ','Hauling: '))+nm(a)}),h('p',{class:'sub',text:[km(pp)||'0 km',dur(Date.now()-(ph.ta||Date.now())),a.state==='hauling'?f.n+' '+T('ψάρια','catches'):''].filter(Boolean).join(' · ')}),
      h('div',{class:'acts'},a.state==='hauling'?h('button',{class:'btn',type:'button',text:T('+ Αλίευμα','+ Catch'),onclick:function(){ sh.close(true); B.biteForm(null,{gear:a}); }}):null,
        h('button',{class:'btn pri',type:'button',text:a.state==='setting'?T('Τέλος ρίψης','Finish set'):T('Τέλος ανεβάσματος','Finish haul'),onclick:function(){ sh.close(); if(a.state==='setting') endSet(a.id); else endHaul(a.id); }})))); });
  var out=g.items.filter(function(i){ return i.state==='out'; });
  if(out.length){ body.append(h('h3',{class:'listh',text:T('Στη θάλασσα','At sea')})); var l=h('div',{class:'list'});
    out.forEach(function(it){ l.append(h('div',{class:'li'},h('span',{class:'tx'},h('b',{text:nm(it)}),h('small',{text:T('μέσα ','in ')+dur(Date.now()-(it.set.ta||Date.now()))})),h('button',{class:'btn',type:'button',text:T('Ανέβασμα','Haul'),onclick:function(){ sh.close(); startHaul(it.id); }}))); });
    body.append(l); }
  if(true){ body.append(h('h3',{class:'listh',text:T('Νέα ρίψη','New set')}));   /* m-fishctx-data: και με άλλο εργαλείο σε εξέλιξη (ρωτά «Τέλος του … εδώ;») */ var g2=h('div',{class:'acts'}); TK.forEach(function(k){ g2.append(h('button',{class:'btn',type:'button',text:tn(k),onclick:function(){ sh.close(); setTimeout(function(){ pickTk(k,null,function(t){ startSet(k,t); }); },tkOf(k).length?220:0); }})); }); body.append(g2);
    body.append(h('h3',{class:'listh',text:T('Ανέβασμα χωρίς καταγραμμένη ρίψη','Haul without a recorded set')})); var g3=h('div',{class:'acts'}); TK.forEach(function(k){ g3.append(h('button',{class:'btn',type:'button',text:tn(k),onclick:function(){ sh.close(); setTimeout(function(){ pickTk(k,T('Ποιο σηκώνεις;','Haul which one?'),function(t){ haulNew(k,t); }); },tkOf(k).length?220:0); }})); }); body.append(g3); }
  body.append(h('h3',{class:'listh',text:T('Έγινε χωρίς την εφαρμογή','Done without the app')}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('+ Παλιά ρίψη','+ Past set'),onclick:function(){ sh.close(); setTimeout(B.gearPast,200); }}))); /* 1.10.2 */
  body.append(h('p',{class:'foot',text:NTv()?T('Όσο τρέχει ρίψη ή ανέβασμα, η διαδρομή καταγράφεται και με σβηστή οθόνη (χωρίς έξοδο: έως 60′).','While a set or haul runs, the route is recorded even with the screen off (without a trip: up to 60′).'):T('Όσο τρέχει ρίψη ή ανέβασμα, η οθόνη μένει αναμμένη για να καταγράφεται η διαδρομή.','While a set or haul runs, the screen stays on so the route is recorded.')}));
  sh=B.sheet({title:T('Εργαλεία','Gear'),body:body});
};

/* ---------- 1.10.2: παλιά ρίψη (δίχτυ / παραγάδι / κλουβί που έγινε χωρίς την εφαρμογή) ----------
   Γράφει: εργαλείο «Ολοκληρώθηκε» (ώρες ρίψης/ανεβάσματος, μήκος, σημείο), μία έξοδο στο Ημερολόγιο και τα ψάρια ανά είδος, συνδεδεμένα με το εργαλείο. */
B.gearPast=function(){
  var sh, now=new Date(), ds=function(d){ return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }, today=ds(now);
  var type='net';
  /* m-nets-zone: δίχτυ στην Κύπρο → η γραμμή για τους ερασιτέχνες αντί για τη γενική· μέσα στη ζώνη 1/5–31/10 και «Πιθανή ζώνη». Σε φράγμα της Κύπρου το Δίχτυ δεν εμφανίζεται. */
  var hk=h('input',{type:'number',min:'0',step:'10',inputmode:'numeric',placeholder:T('π.χ. 200','e.g. 200')}), hkf=h('label',{class:'fld'},h('span',{text:T('Αγκίστρια','Hooks')}),hk); /* τα αγκίστρια δεν αφορούν δίχτυ */
  var tseg=h('div'), tn0=h('div'), hid=null;
  function tpaint(){ var off=!!(B.nets&&B.nets.noNet(pos)); if(off!==hid){ hid=off; var gone=off&&type==='net'; if(gone) type=''; else if(!off&&type==='') type='net';
      tseg.replaceChildren(B.seg([['ll',T('Παραγάδι','Longline')],['net',T('Δίχτυ','Net')],['trap',T('Κλουβί','Pot')]].filter(function(x){ return !off||x[0]!=='net'; }),type,function(v){ type=v; tpaint(); },T('Εργαλείο','Gear'))); }
    hkf.hidden=type==='net'||type==='';
    if(type===''){ tn0.replaceChildren(h('p',{class:'warnbox',text:T('Στα φράγματα της Κύπρου απαγορεύονται τα δίχτυα. Αν το σημείο είναι λάθος, διόρθωσέ το.','Nets are prohibited in Cyprus reservoirs. If the spot is wrong, correct it.')})); return; }
    if(type==='net'&&B.nets&&B.nets.cy(pos)){ var w=!!pos&&B.nets.warn(lp&&lp.length?lp:[pos],d0.value,d1.value); tn0.replaceChildren(B.nets.note(w,true)); if(pos&&!nAsk){ nAsk=true; B.nets.need(tpaint,function(){ nAsk=false; }); } return; }
    tn0.replaceChildren(h('p',{class:'warnbox',text:T('Δίχτυα και παραγάδια είναι συνήθως εργαλεία επαγγελματικής αλιείας. Η καταγραφή δεν νομιμοποιεί το εργαλείο: έλεγξε την ισχύουσα νομοθεσία.','Nets and longlines are usually commercial gear. Logging does not make the gear legal: check the law.')+grNote()})); }
  var nAsk=false;
  /* προεπιλογή: ανέβασμα 06:00 της πιο πρόσφατης πρωίας που έχει περάσει, ρίψη 18:00 το προηγούμενο απόγευμα (12 ώρες) */
  var hb=new Date(now.getFullYear(),now.getMonth(),now.getDate(),6,0); if(hb.getTime()>now.getTime()) hb=new Date(hb.getTime()-86400000); var sb=new Date(hb.getTime()-12*3600000);
  var d0=h('input',{type:'date',value:ds(sb),max:today,'aria-label':T('Ημερομηνία ρίψης','Set date')}), t0=h('input',{type:'time',value:'18:00','aria-label':T('Ώρα ρίψης','Set time')});
  var d1=h('input',{type:'date',value:ds(hb),max:today,'aria-label':T('Ημερομηνία ανεβάσματος','Haul date')}), t1=h('input',{type:'time',value:'06:00','aria-label':T('Ώρα ανεβάσματος','Haul time')});
  var ln=h('input',{type:'number',min:'0',step:'10',inputmode:'numeric',placeholder:T('π.χ. 300','e.g. 300')});
  var dp=h('input',{type:'number',min:'0',step:'1',inputmode:'numeric',placeholder:T('π.χ. 40','e.g. 40')});
  var sp=h('input',{type:'text',maxlength:'60',list:'gpSpots',placeholder:T('Όνομα ή συντεταγμένες','Name or coordinates')});
  var spl=h('datalist',{id:'gpSpots'}), spots=B.store.raw('spots').filter(function(x){ return !x.deleted&&x.name; }); spots.forEach(function(x){ spl.append(h('option',{value:x.name})); });
  /* 1.10.5: θέση από αποθηκευμένο σημείο, από το GPS («Εδώ»), από τον χάρτη ή γραμμένες συντεταγμένες («35.06, 32.40») */
  var pos=null, lp=null, pinfo=h('small',{class:'gppos'}), clr=h('button',{class:'btn sm',type:'button',text:'×','aria-label':T('Χωρίς θέση','No position'),onclick:function(){ pos=null; lp=null; spKeep(); show(); }});
  function show(){ if(pos&&lp&&(lp[0][0]!==pos[0]||lp[0][1]!==pos[1])) lp=null; pinfo.textContent=lp&&lp.length>1?'〰 '+T('Διαδρομή','Line')+' · '+lp.length+' '+T('σημεία','points')+' · '+pos[0].toFixed(5)+', '+pos[1].toFixed(5):pos?'📍 '+pos[0].toFixed(5)+', '+pos[1].toFixed(5):T('Χωρίς θέση στον χάρτη','No position on the map'); clr.hidden=!pos; tpaint(); }
  /* το κείμενο του σημείου διαβάζεται μία φορά: ό,τι βάλεις μετά από χάρτη, «Εδώ» ή «×» δεν το αλλάζει η «Αποθήκευση» */
  var spWas=''; function spKeep(){ spWas=sp.value.trim(); }
  function fromText(){ var v=sp.value.trim(); if(v===spWas) return; spWas=v; var so=spots.filter(function(x){ return x.name===v; })[0];
    if(so&&typeof so.lat==='number'){ pos=[R(so.lat),R(so.lon)]; show(); return; }
    var m=v.match(/^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/); if(m){ var la=+m[1].replace(',','.'), lo=+m[2].replace(',','.'); if(Math.abs(la)<=90&&Math.abs(lo)<=180){ pos=[R(la),R(lo)]; sp.value=''; spWas=''; show(); } } }
  sp.addEventListener('input',function(){ spWas=null; }); /* το ξαναδιάλεξες: διαβάζεται πάλι */ sp.addEventListener('change',fromText);
  var bHere=h('button',{class:'btn sm',type:'button',text:T('📍 Εδώ','📍 Here'),onclick:function(){ bHere.disabled=true; here().then(function(p){ bHere.disabled=false; if(p){ pos=p; lp=null; spKeep(); show(); } else B.toast(T('Δεν βρέθηκε θέση GPS. Δοκίμασε ξανά.','No GPS fix. Try again.')); }); }});
  var bMap=h('button',{class:'btn sm',type:'button',text:T('🗺 Στον χάρτη','🗺 On the map'),onclick:function(){ if(!B.mapPick) return; var me=pos?{lat:pos[0],lon:pos[1]}:(B.lastPos&&B.lastPos()), back=location.hash||'#log';
    sh.close(true); var reopen=function(){ setTimeout(function(){ sh=B.sheet({title:T('Παλιά ρίψη','Past set'),body:body}); },450); };
    B.mapPick({lat:me?me.lat:undefined,lon:me?me.lon:undefined,z:13,back:back,title:T('Πού ήταν το εργαλείο;','Where was the gear?'),saveLabel:T('Εντάξει','OK'),line:true,pts:lp||(pos?[pos]:[]),onLine:function(L0){ lp=L0.length?L0.map(function(p){ return [R(p[0]),R(p[1])]; }):null; pos=lp?lp[0]:pos; spKeep(); show(); reopen(); },onCancel:reopen}); }});
  [d0,t0,d1,t1].forEach(function(x){ x.addEventListener('change',tpaint); }); show();
  var nt=h('textarea',{maxlength:'500',rows:'2',placeholder:T('Δόλωμα, μάτι, άνεμος','Bait, mesh, wind')}), msg=h('p',{class:'err',role:'alert'});
  var rows=h('div',{class:'gprows'});
  function addRow(){ var r=h('div',{class:'gprow',style:{display:'grid',gridTemplateColumns:'1fr 84px 84px',gap:'8px',marginBottom:'8px'}},
      h('input',{type:'text',maxlength:'40',list:'gpSp',placeholder:T('Είδος','Species'),'aria-label':T('Είδος','Species')}),
      h('input',{type:'number',min:'0',step:'1',inputmode:'numeric',placeholder:T('Πόσα','Count'),'aria-label':T('Πόσα','Count'),style:{width:'100%',minWidth:'0',boxSizing:'border-box'}}),
      h('input',{type:'number',min:'0',step:'0.1',inputmode:'decimal',placeholder:'kg','aria-label':'kg',style:{width:'100%',minWidth:'0',boxSizing:'border-box'}})); rows.append(r); }
  var spd=h('datalist',{id:'gpSp'}), seen={}; B.store.raw('bites').forEach(function(b){ var v=(b.species||'').trim(); if(v&&!seen[v]){ seen[v]=1; spd.append(h('option',{value:v})); } });
  addRow(); addRow();
  function f(l,el){ return h('label',{class:'fld'},h('span',{text:l}),el); }
  function ms(d,t){ return new Date(d+'T'+(t||'00:00')).getTime(); }
  function save(){ msg.textContent=''; fromText(); if(!type){ msg.textContent=T('Διόρθωσε το σημείο ή διάλεξε εργαλείο.','Correct the spot or pick a gear.'); return; }
    if(!/^\d{4}-\d\d-\d\d$/.test(d0.value)||!/^\d{4}-\d\d-\d\d$/.test(d1.value)){ msg.textContent=T('Διάλεξε ημερομηνίες.','Pick the dates.'); return; }
    var a=ms(d0.value,t0.value), b=ms(d1.value,t1.value);
    if(b<=a){ msg.textContent=T('Το ανέβασμα πρέπει να είναι μετά τη ρίψη.','The haul must be after the set.'); return; }
    if(b>Date.now()+60000){ msg.textContent=T('Η ώρα ανεβάσματος είναι στο μέλλον.','The haul time is in the future.'); return; }
    var spot=sp.value.trim();
    var cs=[]; rows.querySelectorAll('.gprow').forEach(function(r){ var i=r.querySelectorAll('input'), s=i[0].value.trim(), n=Math.max(0,Math.round(+i[1].value||0)), k=Math.max(0,+i[2].value||0); if(s||n||k) cs.push({s:s,n:n||1,kg:k}); });
    var g=G(); g.seq[type]=(g.seq[type]||0)+1;
    var it={id:newId(),type:type,name:tn(type)+' '+g.seq[type],state:'done',past:true,set:{a:pos,ta:a,tb:a,pts:lp&&lp.length>1?lp:(pos?[pos]:[]),b:lp&&lp.length>1?lp[lp.length-1]:pos},haul:{a:pos,ta:b,tb:b,pts:pos?[pos]:[],b:pos},done:b};
    if(+ln.value>0) it.len=Math.round(+ln.value); if(type!=='net'&&+hk.value>0) it.hooks=Math.round(+hk.value); if(+dp.value>0) it.depth=Math.round(+dp.value); if(nt.value.trim()) it.notes=nt.value.trim(); if(spot) it.spot=spot;
    it.att='g'+it.id;   /* m-fishctx-data (§18Β 8): η «Παλιά ρίψη» έχει δική της έξοδο· δεν κολλάει πια και στην επόμενη έξοδο που κλείνει */
    g.items.push(it); put(g);
    var sid='g'+it.id, tot=cs.reduce(function(x,c){ return x+c.n; },0), kgt=Math.round(cs.reduce(function(x,c){ return x+c.kg; },0)*10)/10;
    var hd=new Date(b), hdate=ds(hd), htime=B.pad(hd.getHours())+':'+B.pad(hd.getMinutes());
    cs.forEach(function(c){ B.store.save('bites',{date:hdate,time:htime,tz:-hd.getTimezoneOffset(),species:c.s,latin:'',bait:'',tech:TECH[type],gt:type,priv:true /* m-fishctx-data: ψάρι από εργαλείο = Ιδιωτικό από προεπιλογή */,depth:it.depth||null,kg:c.kg||null,len:null,cnt:c.n,notes:'',place:spot,lat:pos?pos[0]:null,lon:pos?pos[1]:null,photo:false,src:'gear-past',prof:'boat',gear:it.id,gearName:it.name,trip:sid}); });
    var det=[it.len?it.len+' m':'',it.hooks?it.hooks+T(' αγκίστρια',' hooks'):'',it.depth?it.depth+' m '+T('βάθος','deep'):''].filter(Boolean).join(' · ');
    B.store.save('trips',{sid:sid,date:ds(new Date(a)),spot:spot||it.name,prof:'boat',tech:TECH[type],species:cs.map(function(c){ return c.s; }).filter(Boolean).join(', '),count:tot,kg:kgt,startMs:a,endMs:b,notes:[det,it.notes||''].filter(Boolean).join('\n'),manual:true,gear:[it]});
    sh.close(); if(B.logTab&&/^#log/.test(location.hash||'')) B.logTab('gear'); else ls.set('alkyon-v4-logtab','gear');
    B.toast(it.name+': '+tot+' '+T('ψάρια','catches')+(kgt?', '+B.num(kgt,1)+' kg':'')+T(' · αποθηκεύτηκε',' · saved'));
  }
  var body=h('div',{class:'bform gearpast'},
    tseg,tn0,
    h('div',{class:'two',style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'}},f(T('Ρίψη','Set'),d0),f(T('ώρα','time'),t0),f(T('Ανέβασμα','Haul'),d1),f(T('ώρα','time'),t1)),
    h('div',{class:'two',style:{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'8px'}},f(T('Μήκος (m)','Length (m)'),ln),hkf,f(T('Βάθος (m)','Depth (m)'),dp)),
    f(T('Σημείο','Spot'),sp),spl,h('div',{class:'acts gpwhere'},bHere,bMap),h('div',{class:'gpposrow'},pinfo,clr),
    h('h3',{class:'listh',text:T('Αλιεύματα','Catch')}),rows,spd,
    h('button',{class:'btn sm',type:'button',text:T('+ Είδος','+ Species'),onclick:addRow}),
    f(T('Σημειώσεις','Notes'),nt),msg,
    h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Αποθήκευση','Save'),onclick:save})));
  sh=B.sheet({title:T('Παλιά ρίψη','Past set'),body:body});
};

/* ---------- χάρτης: γραμμές εργαλείων ---------- */
/* 1.14.83 (P0.10): το Leaflet βάζει τα κείμενα του tooltip ως HTML· το όνομα εργαλείου (ή από αντίγραφο) μπαίνει ως απλό κείμενο */
function tipEl(t){ var e=document.createElement('span'); e.textContent=String(t==null?'':t); return e; }
B.gearLayers=function(L,onlyIds){
  var out=[], g=G(), list=g.items.slice();
  if(onlyIds) onlyIds.forEach(function(id){ if(!list.some(function(x){ return x.id===id; })){ var x=B.gearFind(id); if(x) list.push(x); } });
  list.forEach(function(it){ if(onlyIds?onlyIds.indexOf(it.id)<0:it.state==='done') return;
    var c=(TYPES[it.type]||TYPES.net).c, s=it.set||{}, hh=it.haul;
    var sP=phasePts(it,'set'), hP=hh?phasePts(it,'haul'):[];   /* m-fishctx-data: και τα σημεία της φάσης που τρέχει (τοπικά) */
    if(sP.length>1) out.push(L.polyline(sP,{color:c,weight:4,opacity:.9}));
    if(s.a) out.push(L.circleMarker(s.a,{radius:7,color:'#fff',weight:2,fillColor:'#2e9e5b',fillOpacity:1}).bindTooltip(tipEl(nm(it)+' · '+T('ρίψη ','set ')+(s.ta?clock(s.ta):''))));
    if(s.b&&(!s.a||s.b[0]!==s.a[0]||s.b[1]!==s.a[1])) out.push(L.circleMarker(s.b,{radius:7,color:'#fff',weight:2,fillColor:'#d33',fillOpacity:1}).bindTooltip(tipEl(nm(it)+' · '+T('τέλος ρίψης','end of set'))));
    if(hh){ if(hP.length>1) out.push(L.polyline(hP,{color:'#ffd23a',weight:4,opacity:.9,dashArray:'8 8'})); if(hh.a) out.push(L.circleMarker(hh.a,{radius:7,color:'#fff',weight:2,fillColor:'#ffd23a',fillOpacity:1}).bindTooltip(tipEl(nm(it)+' · '+T('ανέβασμα ','haul ')+clock(hh.ta)))); }
  });
  /* m-trip-gear: «Δίχτυ 07:10» στον χάρτη, με μέρα όταν δεν είναι σημερινό */
  if(B.tripGear&&B.tripGear.on()) list.forEach(function(it){ if(it.state==='done') return; var p=(it.set&&(it.set.a||it.set.b))||(it.haul&&it.haul.a); if(p) out.push(L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'gtlab',iconSize:null,html:'<b>'+B.tripGear.when(it,true)+'</b>'})})); });
  return out;
};

/* ---------- Ημερολόγιο › Εργαλεία ---------- */
/* ---------- στατιστικά εργαλείων (όπως η κλασική gearstats.js): απόδοση ανά ώρες μέσα, σελήνη στη ρίψη, καιρός όσο ήταν μέσα, μήνας ---------- */
var WXK='alkyon-gearwx', GSK='alkyon-gearstat-type', HOUR=3600000, gsBusy=false, gsHost=null, gsRange=null;
var MOON8=EN?['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']:['Νέα σελήνη','Αύξων μηνίσκος','Πρώτο τέταρτο','Αύξουσα κυρτή','Πανσέληνος','Φθίνουσα κυρτή','Τελευταίο τέταρτο','Φθίνων μηνίσκος'];
var MON12=EN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μαρ','Απρ','Μάι','Ιουν','Ιουλ','Αυγ','Σεπ','Οκτ','Νοε','Δεκ'];
function ldate(ms){ var d=new Date(ms); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
/* long (προαιρετικό) = {id: ριξιά} με γνωστές ώρες πάνω από 96: μένουν έξω από τα στατιστικά και η σελίδα το λέει */
function gsItems(long){
  var out=[], seen={};
  function add(g,f){ if(!g||!g.id||seen[g.id]) return; var s=g.set||{}, hh=g.haul||{}, t0=+s.ta, sk=soak(g), t1=t0+sk; if(!sk) return; seen[g.id]=1; if(sk>96*HOUR){ if(long) long[g.id]={type:g.type,t0:t0}; return; }
    var pos=(s.pts&&s.pts[0])||s.a||s.b||(hh.pts&&hh.pts[0])||hh.a||hh.b||null;
    out.push({id:g.id,type:g.type,name:g.name,t0:t0,t1:t1,hrs:sk/HOUR,n:f.n,kg:f.kg,pos:pos}); }
  G().items.forEach(function(g){ if(g.state==='done') add(g,fishOf(g)); if(g.id) seen[g.id]=1; }); /* το ζωντανό εργαλείο είναι η αλήθεια: το αντίγραφο μέσα στην έξοδο δεν μετρά δεύτερη φορά, ούτε όταν του λείπει ώρα */
  /* αντίγραφα της ίδιας ριξιάς σε δύο εξόδους με άλλες ώρες (πριν από το gearFix, ή νέα από συγχρονισμό μετά τη μία του φορά): πρώτο το αντίγραφο που κρατά ο κανόνας του gearFix, με σταθερή σειρά, όχι όπως έτυχε στη λίστα */
  var tr=B.store.raw('trips').filter(function(t){ return t&&!t.deleted&&Array.isArray(t.gear); }).sort(function(a,b){ return (a.startMs||0)-(b.startMs||0)||(String(a.id)<String(b.id)?-1:1); }), drop={}; gearFixRun(tr).forEach(function(p){ drop[p.trip+'|'+p.gid]=1; });
  [0,1].forEach(function(k){ tr.forEach(function(t){ t.gear.forEach(function(g){ if(g&&(drop[t.id+'|'+g.id]?1:0)===k) add(g,{n:+g.n||0,kg:+g.kg||0}); }); }); });
  return out;
}
function moonIdx(ms){ try{ return Math.round(PF.moonPhase(ms).f*8)%8; }catch(e){ return null; } }
function gsGroup(list,keyFn,order){ var m={}; list.forEach(function(g){ var k=keyFn(g); if(k==null) return; var o=m[k]||(m[k]={k:k,sets:0,n:0,kg:0,h:0}); o.sets++; o.n+=g.n; o.kg+=g.kg; o.h+=g.hrs; }); return order.filter(function(k){ return m[k]; }).map(function(k){ return m[k]; }); }
function rate12(o){ return o.h>0?o.n/o.h*12:0; }
function gsSection(box,title,rows,lab){ if(!rows.length) return; var mx=Math.max.apply(null,rows.map(rate12))||1, c=h('section',{class:'card'},h('h2',{text:title}));
  rows.forEach(function(o){ var r=rate12(o); c.append(h('div',{class:'bar'},h('span',{class:'bl',text:lab(o.k)}),h('span',{class:'bt'},h('i',{style:{width:Math.max(3,Math.round(r/mx*100))+'%'}})),h('span',{class:'bv',text:B.num(r,1)})),h('small',{class:'gsub',text:o.sets+(o.sets===1?T(' ριξιά · ',' set · '):T(' ριξιές · ',' sets · '))+o.n+(o.n===1?T(' ψάρι',' catch'):T(' ψάρια',' catches'))})); });
  box.append(c); }
/* ο αποθηκευμένος καιρός ισχύει μόνο για το διάστημα ΚΑΙ το σημείο που ζητήθηκε (k· η «Διόρθωση διαδρομής» αλλάζει σημείο με ίδιες ώρες)· παλιός χωρίς k (ως το τέλος του ανεβάσματος) ή άλλες ώρες → ξαναζητείται */
function wxKey(g){ return g.t0+'-'+g.t1+'@'+(g.pos?(+g.pos[0]).toFixed(3)+','+(+g.pos[1]).toFixed(3):''); }
function wxFor(list){ var w=ls.get(WXK,{})||{}, o={}; list.forEach(function(g){ var c=w[g.id]; if(c&&c.k===wxKey(g)) o[g.id]=c; }); return o; }
function gsFillWx(list){
  var w=wxFor(list), todo=list.filter(function(g){ var c=w[g.id]; return g.pos&&(!c||(c.x===0&&Date.now()-(c.at||0)>6*HOUR)); });
  if(!todo.length||gsBusy||!window.AlkyonHist||!AlkyonHist.range||navigator.onLine===false) return;
  gsBusy=true; var i=0;
  (function next(){ if(i>=todo.length||i>=12){ gsBusy=false; gsPaint(); return; } var g=todo[i++];
    AlkyonHist.range(g.pos[0],g.pos[1],g.t0,g.t1).then(function(r){ var ww=ls.get(WXK,{})||{}; ww[g.id]=r?{x:1,k:wxKey(g),w:r.w,wm:r.wm,v:r.v,p:r.p,pd:r.pd}:{x:0,k:wxKey(g),at:Date.now()}; ls.set(WXK,ww);
      var n=gsHost&&gsHost.querySelector('.gsnote'); if(n) n.textContent=T('Φέρνω καιρό… ','Fetching weather… ')+i+'/'+Math.min(todo.length,12); }).catch(function(){}).then(function(){ setTimeout(next,250); }); })();
}
/* B4 (1.14.118): συνθήκες στις ώρες του εργαλείου (ριξιές με ψάρια) σε σύγκριση με τα τσιμπήματα στο καλάμι.
   Μόνο για να τα δεις δίπλα-δίπλα· τα ψάρια από εργαλεία μένουν ΕΞΩ από τη μάθηση του καλαμιού (insights/whycatch/«Πότε τσιμπάνε» φιλτράρουν b.gear).
   Κανόνας ειλικρίνειας: ≥ 3 ριξιές με ψάρια και καιρό, ≥ 10 τσιμπήματα καλαμιού με καιρό· αλλιώς λέει πόσα λείπουν. */
function med(a){ a=a.filter(function(v){ return typeof v==='number'&&isFinite(v); }).sort(function(x,y){ return x-y; }); var n=a.length; return n?(n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2):null; }
function share(a,k){ var n=a.filter(function(x){ return x!=null; }).length; return n?Math.round(a.filter(function(x){ return x===k; }).length/n*100):null; }
function rodBites(){ return B.store.raw('bites').filter(function(b){ return !b.deleted&&!b.gear&&!b.miss&&!B.pest(b)&&(typeof b.wind==='number'||typeof b.wave==='number'); }); }
function vsRod(host,list,wx){
  var gw=list.filter(function(g){ return g.n>0&&wx[g.id]&&wx[g.id].x===1; }).map(function(g){ return wx[g.id]; }), rb=rodBites(), U=window.AlkyonUnits;
  var c=h('section',{class:'card gvsrod'},h('h2',{text:T('Εργαλεία και καλάμι: σε τι συνθήκες έπιασες','Gear and rod: conditions when you caught')}));
  if(gw.length<3||rb.length<10){ c.append(h('p',{class:'sub',text:T('Χρειάζονται τουλάχιστον 3 ριξιές με ψάρια (έχεις ','At least 3 sets with fish (you have ')+gw.length+T(') και 10 ψάρια στο καλάμι με καιρό (έχεις ',') and 10 rod catches with weather (you have ')+rb.length+T(') για σύγκριση.',') are needed for a comparison.')})); host.append(c); return; }
  var pdK=function(v){ return v==null?null:v<=-2?'f':v>=2?'r':'s'; }, ptK=function(t){ return t==='fast'||t==='slow'?'f':t==='rise'?'r':t==='stable'?'s':null; }; /* forecast.js ptrendOf: fast/slow = πέφτει, rise = ανεβαίνει, stable */
  var W=function(v){ return v==null?'—':(U&&U.wind?U.wind(v):Math.round(v)+' kn'); }, V=function(v){ return v==null?'—':(U&&U.wave?U.wave(v,1):B.num(v,1)+' m'); }, P=function(v){ return v==null?'—':v+'%'; };
  var rows=[[T('Άνεμος (διάμεσος)','Wind (median)'),W(med(gw.map(function(x){ return x.w; }))),W(med(rb.map(function(b){ return b.wind; })))],
    [T('Κύμα (διάμεσος)','Waves (median)'),V(med(gw.map(function(x){ return x.v; }))),V(med(rb.map(function(b){ return b.wave; })))],
    [T('Πίεση πέφτει','Pressure falling'),P(share(gw.map(function(x){ return pdK(x.pd); }),'f')),P(share(rb.map(function(b){ return ptK(b.ptrend); }),'f'))],
    [T('Πίεση ανεβαίνει','Pressure rising'),P(share(gw.map(function(x){ return pdK(x.pd); }),'r')),P(share(rb.map(function(b){ return ptK(b.ptrend); }),'r'))]];
  var tb=h('table',{class:'gvt'},h('thead',null,h('tr',null,h('th',{text:''}),h('th',{text:T('Εργαλεία','Gear')+' ('+gw.length+')'}),h('th',{text:T('Καλάμι','Rod')+' ('+rb.length+')'}))),h('tbody',null,rows.map(function(r){ return h('tr',null,h('td',{text:r[0]}),h('td',{text:r[1]}),h('td',{text:r[2]})); })));
  c.append(tb,h('p',{class:'foot',text:T('Εργαλεία: ο καιρός όσο ήταν στο νερό (ριξιές με ψάρια). Καλάμι: ο καιρός τη στιγμή του τσιμπήματος. Ενδεικτικό, από τα δικά σου μόνο· δεν μπαίνει στη μάθηση του καλαμιού.','Gear: the weather while in the water (sets with fish). Rod: the weather at the bite. Indicative, from your own data only; it does not enter the rod learning.')}));
  host.append(c); }
B.gearVsRod=function(host){ var L=gsItems(); vsRod(host,L,wxFor(L)); };
function gsPaint(first){
  if(!gsHost||(!first&&!gsHost.isConnected)) return; var host=gsHost; host.replaceChildren();
  var sel=ls.get(GSK,'all'), long={};
  var all=gsItems(long).filter(function(g){ return !gsRange||gsRange(ldate(g.t0)); }), wx=wxFor(all);
  host.append(B.seg([['all',T('Όλα','All')],['net',T('Δίχτυ','Net')],['ll',T('Παραγάδι','Longline')],['trap',T('Κλουβιά','Pots')]],sel,function(v){ ls.set(GSK,v); gsPaint(); },T('Τύπος εργαλείου','Gear type')));
  var list=all.filter(function(g){ return sel==='all'||g.type===sel; });
  /* ίδιο φίλτρο και Διάστημα με τα υπόλοιπα· άγνωστη ώρα και «χωρίς ψάρι» δεν είναι εδώ */
  var nl=Object.keys(long).filter(function(id){ var g=long[id]; return (sel==='all'||g.type===sel)&&(!gsRange||gsRange(ldate(g.t0))); }).length, longP=nl?h('p',{class:'foot gslong',text:nl===1?T('1 ριξιά πάνω από 96 ώρες δεν μετρά εδώ.','1 set over 96 hours is not counted here.'):nl+T(' ριξιές πάνω από 96 ώρες δεν μετρούν εδώ.',' sets over 96 hours are not counted here.')}):null;
  if(!list.length&&longP){ host.append(longP); return; } /* υπάρχουν ολοκληρωμένες ριξιές, απλώς πάνω από το όριο: όχι «δεν υπάρχουν» */
  if(!list.length){ host.append(h('div',{class:'card empty'},h('h3',{text:T('Δεν υπάρχουν ακόμα στοιχεία','No data yet')}),h('p',{text:T('Δεν υπάρχουν ακόμα ολοκληρωμένες ριξιές με ώρα ρίψης και ανεβάσματος σε αυτό το διάστημα.','No completed sets with set and haul times in this period yet.')}))); return; }
  var sets=list.length, n=0, kg=0, hr=0; list.forEach(function(g){ n+=g.n; kg+=g.kg; hr+=g.hrs; });
  host.append(h('div',{class:'kpis k6'},[[String(sets),T('ριξιές','sets')],[String(n),T('ψάρια','catches')],[B.num(kg,1),T('κιλά','kilos')],[B.num(hr,1)+' h',T('ώρες μέσα','hours in water')],[B.num(hr/sets,1)+' h',T('μέσος χρόνος','average soak')],[hr>0?B.num(n/hr*12,1):'–',T('ψάρια ανά 12 ώρες','catches per 12 h')]].map(function(k){ return h('div',{class:'kpi'},h('b',{text:k[0]}),h('span',{text:k[1]})); })));
  if(sets<10) host.append(h('p',{class:'foot',text:T('Λίγες ριξιές (','Few sets (')+sets+T('). Δες τα ως ένδειξη και όχι ως κανόνα.','). Treat this as a hint, not a rule.')}));
  if(longP) host.append(longP);
  host.append(h('p',{class:'foot',text:T('Οι μπάρες δείχνουν ψάρια ανά 12 ώρες μέσα στο νερό. Ο χρόνος μετριέται από την ώρα ρίψης μέχρι την αρχή του ανεβάσματος.','Bars show catches per 12 hours in the water. Time runs from the set until hauling starts.')}));
  gsSection(host,T('Ώρες μέσα στη θάλασσα','Time in the water'),gsGroup(list,function(g){ return g.hrs<6?'a':g.hrs<=12?'b':'c'; },['a','b','c']),function(k){ return k==='a'?T('Κάτω από 6 ώρες','Under 6 h'):k==='b'?T('6–12 ώρες','6–12 h'):T('Πάνω από 12 ώρες','Over 12 h'); });
  gsSection(host,T('Σελήνη (στη ρίψη)','Moon (at set)'),gsGroup(list,function(g){ return moonIdx(g.t0); },[0,1,2,3,4,5,6,7]),function(k){ return MOON8[k]; });
  var wl=list.filter(function(g){ return wx[g.id]&&wx[g.id].x===1; });
  if(wl.length){ var ws=function(title,fn,lab){ gsSection(host,title,gsGroup(wl,function(g){ return fn(wx[g.id]); },['a','b','c']),function(k){ return lab[k]; }); };
    ws(T('Άνεμος όσο ήταν μέσα','Wind while in the water'),function(c){ return c.w==null?null:c.w<=6?'a':c.w<=16?'b':'c'; },{a:T('Ήρεμος (έως 2 Bft)','Calm (to 2 Bft)'),b:T('Μέτριος (3–4 Bft)','Moderate (3–4 Bft)'),c:T('Δυνατός (5+ Bft)','Strong (5+ Bft)')});
    ws(T('Κύμα (μέγιστο)','Waves (max)'),function(c){ return c.v==null?null:c.v<0.5?'a':c.v<=1?'b':'c'; },{a:T('Κάτω από 0,5 m','Under 0.5 m'),b:T('0,5–1 m','0.5–1 m'),c:T('Πάνω από 1 m','Over 1 m')});
    ws(T('Πίεση όσο ήταν μέσα','Pressure while in the water'),function(c){ return c.pd==null?null:c.pd<=-2?'a':c.pd>=2?'c':'b'; },{a:T('Πέφτει','Falling'),b:T('Σταθερή','Steady'),c:T('Ανεβαίνει','Rising')}); }
  gsSection(host,T('Μήνας','Month'),gsGroup(list,function(g){ return new Date(g.t0).getMonth(); },[0,1,2,3,4,5,6,7,8,9,10,11]),function(k){ return MON12[k]; });
  try{ vsRod(host,list,wx); }catch(e){}
  var pend=list.filter(function(g){ return g.pos&&!wx[g.id]; }).length, failed=list.filter(function(g){ return wx[g.id]&&wx[g.id].x===0; }).length;
  host.append(h('p',{class:'foot gsnote',text:wl.length?T('Ο καιρός είναι εκτίμηση μοντέλου (Open-Meteo) και αφορά ','Weather is a model estimate (Open-Meteo) for ')+wl.length+T(' από ',' of ')+list.length+T(' ριξιές.',' sets.'):(pend?T('Φέρνω τον καιρό…','Fetching weather…'):(failed?T('Δεν βρέθηκε καιρός (χρειάζεται σύνδεση).','Weather not found (needs internet).'):''))}));
  gsFillWx(list);
}
B.gearStats=function(page,inRange){ gsHost=h('div',{class:'gstats'}); gsRange=inRange; page.append(gsHost); gsPaint(true); };

B.gearLog=function(page,inRange){
  var gv=ls.get('alkyon-v4-gearview','list');
  /* 1.10.5: δίχτυ, παραγάδι, κλουβί καταγράφονται και από εδώ */
  page.append(h('div',{class:'acts gearadd'},h('button',{class:'btn pri',type:'button',text:T('+ Ρίψη τώρα','+ Set now'),onclick:function(){ B.gearPanel(); }}),h('button',{class:'btn',type:'button',text:T('+ Παλιά ρίψη','+ Past set'),onclick:function(){ B.gearPast(); }})));
  page.append(h('div',{style:{margin:'0 0 12px'}},B.seg([['list',T('Λίστα','List')],['stats',T('Στατιστικά','Statistics')]],gv,function(v){ ls.set('alkyon-v4-gearview',v); B.emit('store',KEY); },T('Προβολή','View'))));
  if(gv==='stats'){ B.gearStats(page,inRange); return; }
  gearList(page,inRange);
};
function gearList(page,inRange){
  var g=G(), tOf=function(i){ return (i.set&&i.set.ta)||(i.haul&&i.haul.ta)||0; }, sH=function(i){ return soak(i)/3600000; };
  var items=g.items.filter(function(i){ var t=tOf(i); if(!t) return true; var d=new Date(t); return inRange(d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())); }).sort(function(p,q){
    if(sortK==='old') return tOf(p)-tOf(q);
    if(sortK==='eff'){ var rp=sH(p)>0?fishOf(p).n/sH(p):-1, rq=sH(q)>0?fishOf(q).n/sH(q):-1; return (rq-rp)||(tOf(q)-tOf(p)); }
    if(sortK==='hrs') return (sH(q)-sH(p))||(tOf(q)-tOf(p));
    return tOf(q)-tOf(p); });
  if(!items.length){ page.append(h('div',{class:'card empty'},h('h3',{text:T('Κανένα εργαλείο σε αυτό το διάστημα','No gear in this period')}),h('p',{text:T('Παραγάδια, δίχτυα και κλουβιά καταγράφονται από Ημερολόγιο › Νέα έξοδος ή από τον χάρτη (Εργαλεία).','Longlines, nets and pots are logged from the map, with the “Gear” button.')}),h('a',{class:'btn pri',href:'#map',text:T('Άνοιγμα χάρτη','Open map')}))); return; }
  var tn_=0, tk=0, done=items.filter(function(i){ return i.state==='done'; }); done.forEach(function(i){ var f=fishOf(i); tn_+=f.n; tk+=f.kg; });
  var so=h('select',{class:'select','aria-label':T('Ταξινόμηση','Sort by')}); [['new',T('Νεότερα πρώτα','Newest first')],['old',T('Παλαιότερα πρώτα','Oldest first')],['eff',T('Καλύτερη απόδοση (ψάρια/ώρα)','Best catch rate (catches/hour)')],['hrs',T('Περισσότερες ώρες μέσα','Most hours in water')]].forEach(function(o){ so.append(h('option',{value:o[0],text:o[1]})); });
  so.value=sortK; so.addEventListener('change',function(){ sortK=so.value; ls.set('alkyon-sort-gear',sortK); B.emit('store',KEY); });
  page.append(h('p',{class:'sum',text:items.length+' '+T(items.length===1?'εργαλείο':'εργαλεία','gear')+', '+tn_+' '+T('ψάρια','catches')+(tk?', '+B.num(tk,1)+' kg':'')+T(' (ολοκληρωμένα)',' (completed)')}),so);
  var l=h('div',{class:'list',style:{marginTop:'10px'}});
  items.forEach(function(it){ var f=fishOf(it), t=tOf(it), sk=soak(it);
    l.append(h('button',{class:'li triprow',type:'button',onclick:function(){ detail(it.id); }},h('span',{class:'tc'+(f.n?'':' z'),style:{background:(TYPES[it.type]||TYPES.net).c+'33',color:(TYPES[it.type]||TYPES.net).c},text:String(f.n)}),
      h('span',{class:'tx'},h('b',{text:nm(it)}),h('small',{text:[t?day(t):'',state(it),sk?T('μέσα ','soaked ')+dur(sk):'',f.kg?B.num(f.kg,1)+' kg':''].filter(Boolean).join(' · ')})),B.icon('chev'))); });
  page.append(l);
}
function detail(id){
  var it=B.gearOf(id); if(!it) return; var s=it.set||{}, hh=it.haul, f=fishOf(it), sk=soak(it), body=h('div',{class:'det'}), sh;
  var rows=[[T('Τύπος','Type'),tn(it.type)],[T('Κατάσταση','Status'),state(it)],[T('Ρίψη','Set'),s.ta?day(s.ta)+' '+clock(s.ta)+(s.tb?' → '+clock(s.tb):'')+(km(phasePts(it,'set'))?' · '+km(phasePts(it,'set')):''):T('Δεν καταγράφηκε','Not recorded')]];
  if(hh&&hh.ta) rows.push([T('Ανέβασμα','Haul'),day(hh.ta)+' '+clock(hh.ta)+(hh.tb?' → '+clock(hh.tb):'')+(km(phasePts(it,'haul'))?' · '+km(phasePts(it,'haul')):'')]);
  if(sk) rows.push([T('Χρόνος στη θάλασσα','Time in water'),dur(sk)]);
  rows.push([T('Ψάρια','Catches'),f.n+(f.kg?' · '+B.num(f.kg,1)+' kg':'')]);
  if(sk&&f.n) rows.push([T('Απόδοση','Catch rate'),B.num(f.n/(sk/3600000),1)+T(' ψάρια/ώρα',' catches/hour')]);
  var z=szOf(it), zt=SZ[it.type]; if(z&&zt){ rows.push([zt[0].replace(/ \(.*\)$/,''),String(z)+(it.type==='net'?' m':'')]); if(f.n) rows.push([T('Ψάρια','Catches')+zt[2],B.num(f.n/z*zt[1],1)]); }
  body.append(h('div',{class:'card'},h('div',{class:'rows one'},rows.map(function(r){ return h('div',{class:'row'},h('span',{text:r[0]}),h('b',{text:r[1]})); }))));
  if(it.notes) body.append(h('div',{class:'card'},h('p',{class:'p',text:it.notes})));
  var bs=B.store.raw('bites').filter(function(b){ return b.gear===it.id&&!b.miss&&!B.pest(b); });
  if(bs.length){ var l=h('div',{class:'list'}); bs.forEach(function(b){ l.append(h('button',{class:'li',type:'button',onclick:function(){ sh.close(true); if(B.biteDetail) B.biteDetail(b); }},h('span',{class:'tx'},h('b',{text:(DN(b.species)||'')+(+b.cnt>1?' ×'+b.cnt:'')}),h('small',{text:[b.time,+b.kg?b.kg+' kg':''].filter(Boolean).join(' · ')})))); }); body.append(h('h3',{class:'listh',text:T('Αλιεύματα','Catches')}),l); }
  body.append(h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('+ Αλίευμα','+ Catch'),onclick:function(){ sh.close(true); B.biteForm(null,{gear:it}); }}),h('a',{class:'btn',href:'#map',onclick:function(){ ls.set('alkyon-v4-gearshow',it.id); sh.close(true); },text:T('Στον χάρτη','On the map')})),
    /* 1.10.6: διαδρομή στον χάρτη με σημεία (αρχή → τέλος), για κάθε εργαλείο· το κλουβί είναι ένα σημείο */
    B.mapPick?h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:it.type==='trap'?(s.a?T('Διόρθωση σημείου','Fix position'):T('Σημείο στον χάρτη','Set position on map')):(s.pts&&s.pts.length>1?T('Διόρθωση διαδρομής','Fix the line'):T('Διαδρομή στον χάρτη','Draw the line on the map')),onclick:function(){ var P0=(s.pts&&s.pts.length?s.pts:(s.a?[s.a]:[])), me=P0.length?{lat:P0[P0.length-1][0],lon:P0[P0.length-1][1]}:(B.lastPos&&B.lastPos()), back=location.hash||'#log'; sh.close(true);
      var done=function(L0){ var g=G(), x=g.items.filter(function(i){ return i.id===it.id; })[0]; if(!x||!L0.length) return; var P=L0.map(function(p){ return [R(p[0]),R(p[1])]; });
        x.set=x.set||{}; x.set.pts=P; x.set.a=P[0]; x.set.b=P[P.length-1]; if(x.haul&&(!x.haul.pts||x.haul.pts.length<=1)){ x.haul.a=P[P.length-1]; x.haul.b=P[0]; x.haul.pts=[P[P.length-1]]; } mine(x); put(g);
        B.store.raw('bites').forEach(function(b){ if(b.gear===x.id&&typeof b.lat!=='number') B.store.save('bites',Object.assign({},b,{lat:P[0][0],lon:P[0][1]})); });
        setTimeout(function(){ detail(x.id); },450); };
      var o={lat:me?me.lat:undefined,lon:me?me.lon:undefined,z:14,back:back,title:T('Πού ήταν το εργαλείο;','Where was the gear?'),saveLabel:T('Αποθήκευση','Save'),onCancel:function(){ setTimeout(function(){ detail(it.id); },450); }};
      if(it.type==='trap') o.onPick=function(la,lo){ done([[la,lo]]); }; else { o.line=true; o.pts=P0; o.onLine=done; }
      B.mapPick(o); }})):null,
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Επεξεργασία','Edit'),onclick:function(){ sh.close(true); edit(it.id); }}),h('button',{class:'btn del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ B.ask(T('Να διαγραφεί «','Delete “')+nm(it)+T('»; Τα ψάρια του μένουν.','”? Its catches stay.'),T('Διαγραφή','Delete'),true).then(function(y){ if(!y) return; var g=G(); g.items=g.items.filter(function(x){ return x.id!==it.id; }); put(g); /* m-fishctx-data: η εγγραφή σβήνεται με tombstone (gearSync), για κάθε εργαλείο */ sh.close(); B.toast(T('Διαγράφηκε.','Deleted.')); }); }})));
  sh=B.sheet({title:nm(it),body:body});
}
function dtv(ms){ if(!ms) return ''; var d=new Date(ms); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())+'T'+B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function edit(id){
  var it=B.gearOf(id); if(!it) return;
  var nmI=h('input',{type:'text',maxlength:'40',value:it.name||'',placeholder:tn(it.type)}), ty=h('select',{class:'select'}); Object.keys(TYPES).forEach(function(k){ ty.append(h('option',{value:k,text:tn(k)})); }); ty.value=it.type;
  var st=h('input',{type:'datetime-local',value:dtv(it.set&&it.set.ta)}), ht=it.haul&&it.haul.ta?h('input',{type:'datetime-local',value:dtv(it.haul.ta)}):null, nt=h('textarea',{rows:'2',maxlength:'300'}); nt.value=it.notes||'';
  var err=h('p',{class:'err',role:'alert'});
  var szI=h('input',{type:'number',min:'1',max:'99999',inputmode:'numeric',value:szOf(it)||''}), szL=h('span',{text:(SZ[it.type]||SZ.net)[0]});
  ty.addEventListener('change',function(){ szL.textContent=(SZ[ty.value]||SZ.net)[0]; });
  var f=h('form',{class:'bform',novalidate:true},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),nmI),h('label',{class:'fld'},szL,szI),h('label',{class:'fld'},h('span',{text:T('Τύπος','Type')}),ty),h('label',{class:'fld'},h('span',{text:T('Ώρα ρίψης','Set time')}),st),ht?h('label',{class:'fld'},h('span',{text:T('Ώρα ανεβάσματος','Haul time')}),ht):null,h('label',{class:'fld'},h('span',{text:T('Σημειώσεις','Notes')}),nt),err,h('button',{class:'btn pri full',type:'submit',text:T('Αποθήκευση','Save')}));
  f.addEventListener('submit',function(ev){ ev.preventDefault(); var sv=st.value?Date.parse(st.value):0, hv=ht&&ht.value?Date.parse(ht.value):0;
    if(hv&&sv&&hv<sv){ err.textContent=T('Το ανέβασμα δεν μπορεί να είναι πριν τη ρίψη.','The haul cannot be before the set.'); return; }
    var g=G(), x=g.items.filter(function(i){ return i.id===id; })[0]; if(!x) return; mine(x);
    var n=nmI.value.trim().slice(0,40); if(n) x.name=n; else delete x.name; x.type=ty.value;
    if(sv){ x.set=x.set||{}; x.set.ta=sv; delete x.set.unknown; } if(hv&&x.haul) x.haul.ta=hv;
    var tt=nt.value.trim().slice(0,300); if(tt) x.notes=tt; else delete x.notes;
    var zv=parseInt(szI.value,10); if(zv>0&&zv<100000) x.sz=zv; else delete x.sz;
    if(!put(g)) return; sh.close(); B.toast(T('Αποθηκεύτηκε.','Saved.')); });
  var sh=B.sheet({title:T('Επεξεργασία εργαλείου','Edit gear'),body:f});
}
})();
