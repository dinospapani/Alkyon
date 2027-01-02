/* Alkyon 1.9.59 · «Τι κοινό είχαν τα ψαρέματά σου»
   Από τα ψάρια σου (και τις συνθήκες που κράτησε η εφαρμογή σε κάθε ψάρι) βρίσκει τι είχαν κοινό οι μέρες που έπιασες,
   χωριστά για τα μεγάλα (≥ 2 kg) και τα μικρά. Αν υπάρχουν έξοδοι χωρίς ψάρι, δείχνει και πώς ήταν εκείνες, για σύγκριση.
   Λέει τι ήταν κοινό, όχι γιατί τσίμπησαν: γράφει πάντα σε πόσες μέρες στηρίζεται κάθε γραμμή. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var h=B.h, T=B.T, EN=B.EN;
function S(){ return B.store; }
var MN=EN?['January','February','March','April','May','June','July','August','September','October','November','December']:['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
var TECHN={'Πεταχτάρι με ψωμί':'Bread float','Feeder / κυπρίνος':'Feeder / carp','Μικρό spinner (πέρκα)':'Small spinner (perch)','Καθετή με καλαμαριέρες':'Vertical with squid jigs','Ζωντανό ψαράκι με φελλό':'Live baitfish under a float','Καλαμαριέρα αργά στον βυθό':'Squid jig slow on the bottom','Καθετή σε ποσειδωνία':'Vertical over seagrass','Αργή συρτή σουπιάς':'Slow cuttlefish trolling','Ζωντανή γαρίδα ή ψαράκι':'Live shrimp or baitfish','Συρτή καλαμαριών':'Squid trolling','Θραψαλιέρες βαθιά':'Deep flying-squid jigs','Βυθού':'Bottom fishing','Καθετή ρηχή':'Shallow vertical','Καθετή βαθιά':'Deep vertical','Τρόλινγκ':'Trolling','Σαλαγκιά':'Octopus drag lure','Πρακαρόλα':'Octopus drag-line','Συρτή με φύλακα':'Slow live-bait trolling with sinker','Συρτή με downrigger':'Downrigger trolling','Πεταχτάρι (πετονιά χειρός)':'Hand line','Εγγλέζικο (waggler)':'Waggler / match float','Μπολονέζ':'Bolognese float','Χταποδόσχοινο':'Octopus line','Ψωμί στην επιφάνεια (κυπρίνος)':'Surface bread (carp)','Επιφάνειας (topwater)':'Topwater','Στην επιφάνεια':'Surface hunting','Βουτιά από πάνω (πτώση)':'Drop / descent attack','Στον κυματισμό':'Surf-zone hunting','Χταπόδι με το χέρι':'Octopus by hand','Φελλός με ψωμί / ζύμη':'Bread / dough under a float','Συρτή αφρού':'Surface trolling','Συρτή βυθού':'Deep / bottom trolling','Δίχτυ':'Net','Παραγάδι':'Longline','Ζωντανό δόλωμα':'Live bait'};
function num(v){ var x=v==null||v===''?NaN:+v; return isNaN(x)?null:x; }
function med(a){ a=a.filter(function(x){ return x!=null; }).sort(function(x,y){ return x-y; }); if(!a.length) return null; var m=Math.floor(a.length/2); return a.length%2?a[m]:(a[m-1]+a[m])/2; }
function mode(a){ var c={}, best=null; a.forEach(function(x){ if(x==null||x==='') return; c[x]=(c[x]||0)+1; if(best==null||c[x]>c[best]) best=x; }); return best==null?null:{v:best,n:c[best]}; }
function fmt(x,d){ return B.num?B.num(x,d):String(Math.round(x*Math.pow(10,d))/Math.pow(10,d)); }
function hm(m){ m=Math.round(m); return B.pad(Math.floor(m/60))+':'+B.pad(m%60); }
function tzAt(date){ try{ return -new Date(date+'T12:00:00').getTimezoneOffset(); }catch(e){ return 120; } }

/* μία εγγραφή ανά μέρα με ψάρια */
function days(keep){
  var by={};
  S().raw('bites').forEach(function(b){ if(!b||b.deleted||b.miss||(B.pest&&B.pest(b))||!b.date) return; if(keep&&!keep(b)) return;
    var d=by[b.date]||(by[b.date]={date:b.date,b:[]}); d.b.push(b); });
  return Object.keys(by).sort().map(function(k){ var d=by[k], bs=d.b;
    var kg=bs.map(function(b){ return num(b.kg); }).filter(function(x){ return x!=null; });
    var tms=bs.map(function(b){ var p=String(b.time||'').split(':'); return p.length>1?(+p[0])*60+(+p[1]):null; }).filter(function(x){ return x!=null&&!isNaN(x); });
    var la=med(bs.map(function(b){ return num(b.lat); })), lo=med(bs.map(function(b){ return num(b.lon); }));
    var o={date:k,month:+k.slice(5,7)-1,n:bs.reduce(function(s,b){ return s+Math.max(1,Math.floor(+b.cnt)||1); },0),kgMax:kg.length?Math.max.apply(null,kg):null,
      sp:bs.map(function(b){ return b.species; }).filter(Boolean),
      sst:med(bs.map(function(b){ return num(b.sst); })),wind:med(bs.map(function(b){ return num(b.wind); })),wave:med(bs.map(function(b){ return num(b.wave); })),
      depth:med(bs.map(function(b){ return num(b.depth); })),pt:mode(bs.map(function(b){ return b.ptrend; })),tide:mode(bs.map(function(b){ return b.tide; })),
      bait:mode(bs.map(function(b){ var v=String(b.bait||'').trim(); return window.baitBase?window.baitBase(v):v; })),tech:mode(bs.map(function(b){ var v=String(b.tech||'').trim(); return window.techCanon?window.techCanon(v):v; })),t0:tms.length?Math.min.apply(null,tms):null,illum:null,afterRise:null};
    try{ if(window.PF&&o.t0!=null){ var tz=tzAt(k), ms=Date.parse(k+'T00:00:00Z')-tz*60000+o.t0*60000; o.illum=PF.moonPhase(ms).illum;
      if(la!=null&&lo!=null){ var sm=PF.sunMoon(k,la,lo,tz); if(sm&&sm.rise!=null) o.afterRise=(o.t0-sm.rise)/60; } } }catch(e){}
    return o; });
}
/* m-log-short (25/12/2026, Dinos 07:35 / 10:58): ΕΝΑΣ κανόνας «ποιο ψάρι ανήκει σε ποια έξοδο», για Ημερολόγιο και στατιστικά.
   1) b.trip που υπάρχει (sid ή id εξόδου, κερδίζει το sid): μόνο εκεί, ό,τι ώρα κι αν έχει το ψάρι.
   2) b.trip που ΔΕΝ υπάρχει (σβησμένη έξοδος ή δεν ήρθε ακόμη): σε καμία. Εξαιρέσεις, με την ώρα: ψάρι ρολογιού που έφτασε αφού η έξοδός του
      ενώθηκε με του κινητού (trip-watch.js), και έξοδος που έφτιαξες από τα ψάρια της μέρας (tripfill.js, fromCatches).
   3) χωρίς b.trip (παλιά δεδομένα): όλες οι έξοδοι σε ±10′, όπως πάντα· στα σύνολα μετρά μία φορά.
   Ο κανόνας μόνο διαβάζει· πλήθος και κιλά εξόδου γράφονται μόνο όταν σβήνεις ή μεταφέρεις ψάρι της (recountTrip, store.js). */
var NEAR=600000, IX=null;
function pcs(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function isFish(b){ return !b.miss&&!(B.pest&&B.pest(b)); }
function typed(t){ return !!t.manual&&!t.gear; }   /* πλήθος πληκτρολογημένο από τον χρήστη· οι έξοδοι εργαλείων (manual + gear) μετρούν από τις εγγραφές τους */
function tkey(t){ return t.sid||t.id; }
function bms(b){ var m=b.date&&B.biteMs?B.biteMs(b):null; return m!=null&&isFinite(m)?m:null; }
function near(t,m,pad){ return m!=null&&!!t.startMs&&!!t.endMs&&m>=t.startMs-pad&&m<=t.endMs+pad; }
function away(t,m){ return m<t.startMs?t.startMs-m:m>t.endMs?m-t.endMs:0; }
function build(){
  var trips=S().raw('trips').filter(function(t){ return t&&!t.deleted; }), sid={}, id={}, by={}, own={}, orph=[], sf=B.ls.get('alkyon-safe',{})||{}, live=sf.active&&sf.id?sf.id:null;
  trips.forEach(function(t){ if(t.sid&&(!sid[t.sid]||(sid[t.sid].src==='watch'&&t.src!=='watch'))) sid[t.sid]=t; if(t.id) id[t.id]=t; by[t.id]=[]; });
  S().raw('bites').forEach(function(b){ if(!b||b.deleted) return; var t=b.trip?(sid[b.trip]||id[b.trip]):null, L;
    if(t) L=[t]; else if(b.trip&&b.trip===live) L=[]; /* η έξοδος που τρέχει δεν έχει γραφτεί ακόμη */ else { var m=bms(b); if(b.trip) orph.push(b.miss?null:m);
      L=trips.filter(function(x){ return b.trip&&b.src!=='watch'?!!x.fromCatches&&near(x,m,0):near(x,m,NEAR); });
      if(b.trip&&L.length>1) L=[L.sort(function(x,y){ return away(x,m)-away(y,m)||Math.abs(x.startMs-m)-Math.abs(y.startMs-m); })[0]]; }   /* ορφανό: ποτέ σε δύο, η πλησιέστερη */
    own[b.id]=L; L.forEach(function(x){ by[x.id].push(b); }); });
  return {sid:sid,id:id,by:by,own:own,orph:orph,live:live}; }
/* ένα χτίσιμο ανά ζωγραφική· ξεχνιέται σε κάθε αλλαγή δεδομένων και στο τέλος του tick */
function ix(){ if(!IX){ IX=build(); Promise.resolve().then(function(){ IX=null; }); } return IX; }
if(B.on) B.on('store',function(){ IX=null; });
function of(t){ return ix().by[t.id]||[]; }
function fishOf(t){ return of(t).filter(isFish); }
function sumOf(L){ return L.reduce(function(s,b){ return s+pcs(b); },0); }
/* πληκτρολογημένη έξοδος: το μεγαλύτερο. Έξοδος της εφαρμογής ή του ρολογιού χωρίς ΚΑΜΙΑ εγγραφή: το αποθηκευμένο (τα ψάρια της δεν ήρθαν ακόμη)·
   μετά από διαγραφή το recountTrip το έχει ήδη κατεβάσει. */
function count(t){ var n=sumOf(fishOf(t)), c=Math.max(0,+t.count||0); return typed(t)?Math.max(c,n):(!n&&c&&t.sid&&ix().sid[t.sid]===t2(t)&&(t.src==='watch'||!of(t).length)?c:n); }
/* η ίδια έξοδος μέσα στον χάρτη (όχι αντίγραφο)· με ίδιο sid σε κινητό και ρολόι μετρά μόνο η μία */
function t2(t){ var x=ix().sid[t.sid]; return x&&x.id===t.id?x:null; }
function total(L){ var seen={}, n=0; L.forEach(function(t){ var f=fishOf(t); n+=count(t)-sumOf(f); f.forEach(function(b){ if(!seen[b.id]){ seen[b.id]=1; n+=pcs(b); } }); }); return n; }
/* m-log-qa396 (30/12/2026): ΕΝΑΣ κανόνας και για τα κιλά της εξόδου, με τα ίδια ψάρια που μετρά το count(). Μόνο διαβάζει, δεν γράφει τίποτα.
   kg = όσα κράτησες και ζύγισες (null = δεν ξέρουμε, ποτέ 0) · nokg = κρατημένα ψάρια χωρίς βάρος · rel = κιλά που άφησες.
   Χαμένα και λαγοκέφαλοι έξω. Εγγραφή «×20» με 20 kg = 20 kg σύνολο. Αποθηκευμένα κιλά (t.kg) ισχύουν μόνο όπου ισχύει και το αποθηκευμένο πλήθος:
   πληκτρολογημένη έξοδος (το μεγαλύτερο, ποτέ άθροισμα) ή έξοδος που οι εγγραφές της δεν ήρθαν ακόμη από το ρολόι. */
function r2(x){ return Math.round(x*100)/100; }
function wOf(L){ var o={kg:0,nokg:0,rel:0}; L.forEach(function(b){ var k=+b.kg>0?+b.kg:0; if(b.rel) o.rel+=k; else if(k) o.kg+=k; else o.nokg+=pcs(b); }); return o; }
function none(t){ return !!t.nothing||t.fish0==='none'; }   /* «Δεν έπιασα τίποτα»: αληθινό μηδέν */
function kgOf(t){ var f=fishOf(t), o=wOf(f), n=sumOf(f), c=count(t), s=+t.kg>0?+t.kg:0;
  if(typed(t)){ if(s>=o.kg&&s>0){ o.kg=s; o.nokg=0; } else o.nokg+=Math.max(0,c-n); }
  else if(!n){ if(c>0){ if(s) o.kg=s; else o.nokg=c; } else if(!ix().by[t.id]&&s) o.kg=s; /* έξοδος που δεν είναι στο κινητό */ }
  return {kg:o.kg>0?r2(o.kg):(!c&&none(t)?0:null),nokg:o.nokg,rel:r2(o.rel),unk:!c&&(t.fish0==='unlogged'||t.fish0==='log')}; }   /* unk: «έπιασα, δεν τα έγραψα» */
/* σύνολο πολλών εξόδων: ψάρι που φαίνεται σε δύο (παλιό, χωρίς b.trip) ζυγίζεται μία φορά */
function kgSum(L){ var seen={}, unk=false, o={kg:0,nokg:0,rel:0}; L.forEach(function(t){ var f=fishOf(t), w=wOf(f), k=kgOf(t), d=wOf(f.filter(function(b){ var x=!seen[b.id]; seen[b.id]=1; return x; }));
    if(k.unk) unk=true;
    ['kg','nokg','rel'].forEach(function(q){ o[q]+=(k[q]||0)-w[q]+d[q]; }); });
  return {kg:o.kg>0.001?r2(o.kg):null,nokg:Math.max(0,o.nokg),rel:r2(Math.max(0,o.rel)),unk:unk}; }
function kgNum(x){ return B.num(x,x>0&&x<0.1?2:1)+' kg'; }
/* «20,0 kg» · «12,5 kg + 3 χωρίς βάρος» (στη λίστα, που κόβεται στα στενά: «≥ 12,5 kg») · '' όταν δεν ξέρουμε κανένα */
function kgTx(o,short){ return o.kg==null?'':o.kg===0?'0 kg':short?(o.nokg?'≥ ':'')+kgNum(o.kg):kgNum(o.kg)+(o.nokg?' + '+o.nokg+T(' χωρίς βάρος',' without a weight'):''); }
/* κόστος ανά κιλό: με ψάρια χωρίς βάρος τα πραγματικά κιλά είναι περισσότερα, άρα ο αριθμός είναι «έως» */
function perKg(c,o){ return o.kg>0?{v:c/o.kg,max:o.nokg>0||!!o.unk}:null; }
var KEEP={};   /* έξοδοι που έχασαν το τελευταίο τους ψάρι σε αυτή τη συνεδρία: μένουν στη θέση τους (μόνο στη μνήμη) */
B.tripFish={of:of,live:function(b){ return !!b.trip&&b.trip===ix().live&&!(ix().own[b.id]||[]).length; } /* ψάρι της εξόδου που τρέχει τώρα */,known:function(t){ return !!(t&&ix().by[t.id]); } /* m-log-stats: έξοδος του κινητού, όχι άλλου χρήστη (admin-cond.js) */,fish:fishOf,count:count,total:total,kg:kgOf,kgSum:kgSum,kgTx:kgTx,kgNum:kgNum,perKg:perKg,key:tkey,has:function(t,b){ return of(t).some(function(x){ return x.id===b.id; }); },
  trips:function(b){ return (ix().own[b.id]||[]).slice(); },find:function(k){ return k?(ix().sid[k]||ix().id[k]||null):null; },
  typed:typed,kept:function(t){ return !!KEEP[tkey(t)]; }};
/* διαγραφή ψαριού από όλες τις οθόνες: ίδιο μήνυμα, ίδια μεταχείριση της εξόδου. del(μήνυμα) κάνει την ίδια τη διαγραφή (με ή χωρίς «Αναίρεση»). */
B.biteDel=function(b,del){
  var fish=isFish(b), L=fish?B.tripFish.trips(b):[], zero=L.filter(function(t){ return !typed(t)?count(t)-pcs(b)<=0:Math.max(+t.count||0,sumOf(fishOf(t))-pcs(b))<=0; });
  zero.forEach(function(t){ KEEP[tkey(t)]=1; });
  var nm=b.species||'', dn=nm&&window.dataName?window.dataName(nm,b.prof):nm;
  var msg=b.miss?T('Το χαμένο τσίμπημα διαγράφηκε.','Lost bite deleted.'):T('Διαγράφηκε: ','Deleted: ')+(dn||T('ψάρι','catch'))+'.'+(zero.length?'\n'+(zero.length>1?T('Οι έξοδοι μένουν, με 0 ψάρια.','Trips stay, with 0 fish.'):T('Η έξοδος μένει, με 0 ψάρια.','Trip stays, with 0 fish.')):'');
  /* ψάρι χωρίς δεσμό (παλιό ή ορφανό του ρολογιού): το recountTrip(b.trip) δεν βρίσκει τις εξόδους του, άρα πλήθος και κιλά θα έμεναν παλιά */
  var far=L.filter(function(t){ return !typed(t)&&(!b.trip||(t.sid!==b.trip&&t.id!==b.trip))&&(+t.count>0||+t.kg>0); /* !b.trip πρώτα: αλλιώς undefined===undefined σε έξοδο χωρίς sid */ }).map(function(t){ return {id:t.id,count:t.count,kg:t.kg}; });
  function each(f){ far.forEach(function(g){ var t=S().get('trips',g.id); if(t) f(t,g); }); }
  /* «Αναίρεση»: γυρίζει ακριβώς ό,τι ήταν γραμμένο, εκτός αν άλλαξε κάτι στο μεταξύ (τότε ξαναμετρά) */
  (del||function(m){ S().delUndo('bites',b,m,function(){ each(function(t,g){ if(t.count===g.c2&&t.kg===g.k2) S().save('trips',Object.assign({},t,{count:g.count,kg:g.kg})); else S().recountTrip(tkey(t)); }); }); })(msg);
  each(function(t,g){ S().recountTrip(tkey(t)); var x=S().get('trips',g.id)||{}; g.c2=x.count; g.k2=x.kg; });
};
/* έξοδοι χωρίς ψάρι (με ώρα), για σύγκριση. Αυστηρά: αποθηκευμένο πλήθος, λαγοκέφαλος ή ορφανό ψάρι μέσα στην ώρα = ΟΧΙ άδεια (ποτέ ψεύτικο μηδέν) */
function emptyTrips(){ var X=ix();
  return S().raw('trips').filter(function(t){ if(!t||t.deleted||!t.startMs||!t.endMs) return false; if(+t.count>0) return false;
    return !of(t).some(function(b){ return !b.miss; })&&!X.orph.some(function(m){ return near(t,m,NEAR); }); });
}
var PT={fast:T('έπεφτε απότομα','falling fast'),slow:T('έπεφτε αργά','falling slowly'),stable:T('σταθερή','steady'),rise:T('ανέβαινε','rising')};
var TIDE={up:T('ανέβαινε','rising'),down:T('κατέβαινε','falling')};
/* οι γραμμές μιας ομάδας: [τίτλος, κείμενο, πόσες μέρες στηρίζουν / από πόσες] */
function traits(G){
  var N=G.length, out=[];
  function share(f){ var c=0, k=0; G.forEach(function(d){ var v=f(d); if(v==null) return; k++; if(v) c++; }); return {c:c,k:k}; }
  /* εποχή */
  var ms=G.map(function(d){ return d.month; }), set={}; ms.forEach(function(m){ set[m]=1; });
  var mk=Object.keys(set).map(Number).sort(function(a,b){ return a-b; });
  if(mk.length){ var span=mk.length===1?MN[mk[0]]:(mk[mk.length-1]-mk[0]<=4?MN[mk[0]]+'–'+MN[mk[mk.length-1]]:mk.map(function(m){ return MN[m]; }).join(', '));
    out.push([T('Εποχή','Season'),span,N,N]); }
  /* νερό */
  var ss=G.map(function(d){ return d.sst; }).filter(function(x){ return x!=null; });
  if(ss.length>=2) out.push([T('Θάλασσα','Sea temp'),(Math.abs(Math.max.apply(null,ss)-Math.min.apply(null,ss))<0.15?fmt(Math.max.apply(null,ss),1):fmt(Math.min.apply(null,ss),1)+'–'+fmt(Math.max.apply(null,ss),1))+' °C',ss.length,N]);
  /* πίεση */
  var p=mode(G.map(function(d){ return d.pt&&d.pt.v; })), pk=G.filter(function(d){ return d.pt; }).length;
  if(p&&pk>=2) out.push([T('Πίεση','Pressure'),p.n/pk>=0.6?PT[p.v]||p.v:T('διάφορη (χωρίς κάτι κοινό)','varied (no common pattern)'),p.n/pk>=0.6?p.n:pk,pk]);
  /* άνεμος, κύμα */
  var ws=G.map(function(d){ return d.wind; }).filter(function(x){ return x!=null; });
  if(ws.length>=2){ var wmx=Math.max.apply(null,ws), wmn=Math.min.apply(null,ws); out.push([T('Άνεμος','Wind'),(wmx<=8?T('λίγος, ','light, '):wmx>=15?T('δυνατός, ','strong, '):'')+(Math.round(wmn)===Math.round(wmx)?Math.round(wmx):Math.round(wmn)+'–'+Math.round(wmx))+' kn',ws.length,N]); }
  var vs=G.map(function(d){ return d.wave; }).filter(function(x){ return x!=null; });
  if(vs.length>=2){ var vsorted=vs.slice().sort(function(a,b){ return a-b; }), within=vs.filter(function(x){ return x<=0.7; }).length;
    out.push([T('Κύμα','Waves'),within===vs.length?T('ως ','up to ')+fmt(vsorted[vs.length-1],1)+' m':fmt(vsorted[0],1)+'–'+fmt(vsorted[vs.length-1],1)+' m'+(within/vs.length>=0.6?T(' (συνήθως ως 0,7)',' (usually up to 0.7)'):''),vs.length,N]); }
  /* ώρα */
  var ar=G.map(function(d){ return d.afterRise; }).filter(function(x){ return x!=null; });
  if(ar.length>=2){ var early=ar.filter(function(x){ return x<=1.5; }).length, mid=ar.filter(function(x){ return x>3&&x<=7; }).length, t0=G.map(function(d){ return d.t0; }).filter(function(x){ return x!=null; });
    /* 1.14.37: το εύρος ωρών μόνο από τα ψάρια που ταιριάζουν στην περιγραφή (όχι από όλα) */
    var isE=early/ar.length>=0.6, isM=!isE&&mid/ar.length>=0.6; t0=G.filter(function(d){ return d.afterRise!=null&&d.t0!=null&&(isE?d.afterRise<=1.5:isM?(d.afterRise>3&&d.afterRise<=7):true); }).map(function(d){ return d.t0; });
    var tx=early/ar.length>=0.6?T('πολύ νωρίς, μέσα στην πρώτη ώρα από την ανατολή','very early, within the first hour after sunrise'):mid/ar.length>=0.6?T('αργά το πρωί, 3–7 ώρες μετά την ανατολή','late morning, 3–7 hours after sunrise'):T('διάφορες ώρες','various times');
    out.push([T('Ώρα','Time'),tx+' ('+(Math.min.apply(null,t0)===Math.max.apply(null,t0)?hm(t0[0]):hm(Math.min.apply(null,t0))+'–'+hm(Math.max.apply(null,t0)))+')',early/ar.length>=0.6?early:mid/ar.length>=0.6?mid:ar.length,ar.length]); }
  /* σελήνη */
  var il=G.map(function(d){ return d.illum; }).filter(function(x){ return x!=null; });
  if(il.length>=2){ var nw=il.filter(function(x){ return x<0.15; }).length, fl=il.filter(function(x){ return x>0.85; }).length;
    out.push([T('Σελήνη','Moon'),nw/il.length>=0.6?T('κοντά στη νέα σελήνη','near the new moon'):fl/il.length>=0.6?T('κοντά στην πανσέληνο','near the full moon'):(nw?nw+T(' κοντά στη νέα σελήνη, οι άλλες σε άλλες φάσεις',' near the new moon, the rest in other phases'):T('διάφορες φάσεις (χωρίς κάτι κοινό)','various phases (no common pattern)')),nw/il.length>=0.6?nw:fl/il.length>=0.6?fl:il.length,il.length]); }
  /* παλίρροια */
  var td=mode(G.map(function(d){ return d.tide&&d.tide.v; })), tk=G.filter(function(d){ return d.tide; }).length;
  if(td&&tk>=3&&td.n/tk>=0.75) out.push([T('Στάθμη θάλασσας','Tide'),TIDE[td.v]||td.v,td.n,tk]);
  /* δόλωμα, τεχνική, βάθος */
  var bt=mode(G.map(function(d){ return d.bait&&d.bait.v; })), bk=G.filter(function(d){ return d.bait&&d.bait.v; }).length;
  if(bt&&bk>=2&&bt.n/bk>=0.5) out.push([T('Δόλωμα','Bait'),bt.v,bt.n,bk]);
  var tc=mode(G.map(function(d){ return d.tech&&d.tech.v; })), tck=G.filter(function(d){ return d.tech&&d.tech.v; }).length;
  if(tc&&tck>=2&&tc.n/tck>=0.5) out.push([T('Τεχνική','Technique'),EN&&TECHN[tc.v]?TECHN[tc.v]:tc.v,tc.n,tck]);
  var dp=G.map(function(d){ return d.depth; }).filter(function(x){ return x!=null; });
  if(dp.length>=2){ var U=window.AlkyonUnits, un='m', D=function(m){ try{ if(U&&U.depthOut){ un=U.depthUnit?U.depthUnit():'m'; return Math.round(U.depthOut(m)); } }catch(e){} return Math.round(m); };
    var d0=D(Math.min.apply(null,dp)), d1=D(Math.max.apply(null,dp)); out.push([T('Βάθος','Depth'),(d0===d1?d1:d0+'–'+d1)+' '+un,dp.length,N]); }
  return out;
}
function group(title,G){
  var spc={}, spK={}; G.forEach(function(d){ (d.sp||[]).forEach(function(s0){ var k=window.spKey?window.spKey(s0):s0, s=spK[k]||(spK[k]=(window.dataName?window.dataName(s0):s0)); spc[s]=(spc[s]||0)+1; }); });   /* 1.14.54: το ίδιο είδος με δύο γραφές γράφεται μία φορά */
  var sp=Object.keys(spc).sort(function(a,b){ return spc[b]-spc[a]; }).slice(0,4);
  /* 1.14.54: κάθε ομάδα δικό της πλαίσιο: τίτλος με μετρητή δεξιά, είδη, και τα κοινά σε πλέγμα δύο στηλών (ετικέτα πάνω, τιμή κάτω) */
  var box=h('div',{class:'cmgrp cmbox'},h('h3',{class:'listh cmhd'},h('span',{class:'cmt',text:title}),h('span',{class:'cmsep',text:' · '}),h('span',{class:'cmcnt',text:G.length+(G.length===1?T(' μέρα',' day'):T(' μέρες',' days'))})),
    sp.length?h('p',{class:'sub cmsp',text:sp.join(', ')}):null);
  /* 1.14.45: πρώτα ό,τι ισχύει στις περισσότερες μέρες (σε ετικέτες), ο πλήρης πίνακας στις «Λεπτομέρειες» */
  var TR=traits(G), KEY=[T('Πίεση','Pressure'),T('Άνεμος','Wind'),T('Ώρα','Time'),T('Δόλωμα','Bait'),T('Τεχνική','Technique'),T('Βάθος','Depth')];
  var top=TR.filter(function(r){ return KEY.indexOf(r[0])>=0&&r[3]&&r[2]/r[3]>=0.6&&!/διάφορ|various|varied/.test(r[1]); });
  if(top.length) box.append(h('div',{class:'cmfacts'},top.map(function(r){ return h('div',{class:'cmfact'},h('i',{text:r[0]}),h('b',{text:String(r[1]).replace(/ \(.*$/,'').replace(/^[^,]*, (?=\d|μέσα|within|την |the )/,'').replace(/^(within the|μέσα στην) /,'')})); })));
  var det=h('details',{class:'spmore cmmore'},h('summary',{text:T('Λεπτομέρειες','Details')}));
  TR.forEach(function(r){ det.append(h('div',{class:'lyrow'},h('b',{text:r[0]}),h('span',{class:'cmv',text:r[1]}),h('small',{class:'cmn',text:r[2]+'/'+r[3]}))); });
  if(TR.length) box.append(det);
  return box;
}
var BIGSP=/^(epinephelus|mycteroperca|polyprion|dentex|pagrus|seriola|lichia|thunnus|euthynnus|katsuwonus|xiphias|tetrapturus|coryphaena|argyrosomus|umbrina cirrosa)\b/, BIGNM=/ροφ|ορφ|σφυρίδ|στήρ|βλάχ|συναγρίδ|φαγκρ|μαγιάτικ|λίτσα|τόνο|ξιφί|κυνηγ|grouper|dentex|amberjack|tuna|swordfish|wreckfish/;
B.commonCard=function(){
  var D=days(); if(D.length<2) return null;
  /* 1.14.60: «μεγάλα ψάρια» ανά είδος, όχι ανά κιλά (ένας ορφός 1 kg μετρά στα μεγάλα): ροφοί/σφυρίδες/στήρες, βλάχος, συναγρίδες, φαγκρί, μαγιάτικο, λίτσα, τόνοι, ξιφίας, κυνηγός, μυλοκόπι/κρανιός */
  /* 1.14.81: ο χωρισμός γίνεται ανά ψάρι, όχι ανά μέρα. Πριν, μια μέρα με έναν ροφό και πέντε γόπες μετρούσε ολόκληρη στα «μεγάλα», τα «άλλα» έμεναν με λιγότερες από 2 μέρες και η κάρτα γινόταν μία. Τώρα η ίδια μέρα μπαίνει και στις δύο ομάδες, η καθεμία με τα δικά της ψάρια (ώρες, βάθος, τεχνική, δόλωμα). */
  var bigFish=function(b){ var n=b.species||'', k=''; try{ k=window.spKey?window.spKey(n):String(n).toLowerCase(); }catch(e){} return BIGSP.test(String(b.latin||'').toLowerCase())||BIGSP.test(k)||BIGNM.test(String(n).toLowerCase()); };
  var big=days(function(b){ return bigFish(b); }), small=days(function(b){ return !!b.species&&!bigFish(b); });
  var c=h('section',{class:'card lycard cmcard'},h('h2',{text:T('Τι κοινό είχαν τα ψαρέματά σου','Your catches in common')}),
    null);
  if(big.length>=2&&small.length>=2){ c.append(group(T('Μεγάλα ψάρια (ροφοί, συναγρίδα, μαγιάτικο…)','Big fish (groupers, dentex, amberjack…)'),big)); c.append(group(T('Άλλα ψάρια','Other fish'),small)); }
  else { c.append(group(T('Μέρες με ψάρια','Days with catches'),D));
    if(big.length>=2||small.length>=2) c.append(h('p',{class:'foot cmwhy',text:big.length>=2?T('Τα «άλλα ψάρια» θα φανούν ξεχωριστά όταν έχεις γράψει τέτοια ψάρια σε τουλάχιστον 2 μέρες (τώρα: '+small.length+').','“Other fish” will show separately once you have logged such fish on at least 2 days (now: '+small.length+').'):T('Τα «μεγάλα ψάρια» θα φανούν ξεχωριστά όταν έχεις γράψει τέτοια ψάρια σε τουλάχιστον 2 μέρες (τώρα: '+big.length+').','“Big fish” will show separately once you have logged such fish on at least 2 days (now: '+big.length+').')})); }
  /* σύγκριση με εξόδους χωρίς ψάρι */
  var E=emptyTrips();
  if(E.length>=2){ var pt=mode(E.map(function(t){ return t.cond0&&t.cond0.ptrend; })), ws=E.map(function(t){ return t.cond0&&num(t.cond0.wind); }).filter(function(x){ return x!=null; });
    c.append(h('div',{class:'cmgrp cmbox cmnone'},h('h3',{class:'listh cmhd'},h('span',{class:'cmt',text:T('Έξοδοι χωρίς ψάρι','Trips with no catch')}),h('span',{class:'cmsep',text:' · '}),h('span',{class:'cmcnt',text:String(E.length)})),
      /* 1.14.37: μόνο γραμμές που ισχύουν σε αρκετές εξόδους (≥ 2 και ≥ 40%)· αλλιώς μία πρόταση */
      (function(){ var okN=function(n){ return n>=2&&n/E.length>=0.4; }, rows=[], w0=ws.length?Math.round(Math.min.apply(null,ws)):null, w1=ws.length?Math.round(Math.max.apply(null,ws)):null;
        if(pt&&okN(pt.n)) rows.push(h('div',{class:'lyrow'},h('b',{text:T('Πίεση','Pressure')}),h('span',{class:'cmv',text:PT[pt.v]||pt.v}),h('small',{class:'cmn',text:pt.n+'/'+E.length})));
        if(okN(ws.length)) rows.push(h('div',{class:'lyrow'},h('b',{text:T('Άνεμος','Wind')}),h('span',{class:'cmv',text:(w0===w1?w0:w0+'–'+w1)+' kn'}),h('small',{class:'cmn',text:ws.length+'/'+E.length})));
        return rows.length?rows:[h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα αρκετά στοιχεία καιρού στις εξόδους χωρίς ψάρι για σύγκριση.','Not enough weather data on trips with no catch yet to compare.')})]; })())); }
  /* 1.14.37: εξήγηση στο (i) */ (function(){ var t0=c.querySelector('h2'); if(B.infoAdd&&t0) B.infoAdd(t0,T('Τι είχαν κοινό οι μέρες που έπιασες, όχι γιατί τσίμπησαν. Για το «γιατί» χρειάζονται και οι έξοδοι χωρίς ψάρι','What your catch days shared, not why the fish bit. For the “why”, trips with no catch are needed too')+(E.length<2?T(' (καταγράφεις μία με «Ξεκινώ» και «Τέλος», ακόμα κι όταν δεν πιάσεις τίποτα).',' (log one with Start and End even when you catch nothing).'):'.')+' '+T('Με ','Based on ')+D.length+T(' μέρες: όσο περισσότερες, τόσο πιο σίγουρο.',' days: the more, the surer.')); else c.append(h('p',{class:'foot',text:T('Λέει τι είχαν κοινό οι μέρες που έπιασες, όχι γιατί τσίμπησαν. Για το «γιατί» χρειάζονται και οι έξοδοι χωρίς ψάρι','It says what your catch days had in common, not why fish bit. For the “why”, trips with no catch are needed too')+(E.length<2?T(' (καταγράφεις μία με «Ξεκινώ» και «Τέλος», ακόμα κι όταν δεν πιάσεις τίποτα).',' (log one with Start and End even when you catch nothing).'):'.')+' '+T('Με ','Based on ')+D.length+T(' μέρες: όσο περισσότερες, τόσο πιο σίγουρο.',' days: the more, the surer.')})); })();
  return c;
};
})();
/* m-past-fish (1/1/2027): ψάρια σε έξοδο που τελείωσε. Καθαρές συναρτήσεις, δεν γράφουν τίποτα.
   b.tq = πόσο ξέρουμε την ώρα: 'h' περίπου (η ώρα που διάλεξες), 'none' άγνωστη (b.time κενό, ποτέ 12:00). Χωρίς tq = όπως πάντα.
   b.posq='trip' = θέση κατά προσέγγιση, από την έξοδο. */
(function(){ 'use strict'; var B=window.AK, T=B.T, H=3600000, M=60000;
function p2(n){ return (n<10?'0':'')+n; }
function devTz(ms){ return -new Date(ms).getTimezoneOffset(); }
function tz(t){ return typeof t.tz==='number'?t.tz:devTz(+t.startMs||Date.parse((t.date||'')+'T12:00')||Date.now()); }
function wall(ms,z){ return new Date(ms+z*M).toISOString().slice(0,16); }   /* τοπική ώρα της εξόδου: YYYY-MM-DDTHH:MM */
function toMs(w,z){ var m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(w||''); return m?Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5])-z*M:NaN; }
function timed(t){ return +t.startMs>0&&+t.endMs>+t.startMs; }
/* ακέραιες ώρες μέσα στην έξοδο· η αρχή μπαίνει όταν απέχει ≥ 15′ από την πρώτη */
function hours(t){ if(!timed(t)||t.endMs-t.startMs>36*H) return []; var z=tz(t), out=[], k=Math.ceil((t.startMs+z*M)/H)*H-z*M; if(k-t.startMs>=15*M||k>t.endMs) out.push(+t.startMs); for(;k<=t.endMs;k+=H) out.push(k); return out; }
function track(t){ var o=[]; if(timed(t)&&Array.isArray(t.track)&&Array.isArray(t.trackT)) for(var i=0;i<t.track.length&&i<t.trackT.length;i++){ var q=t.track[i]; if(q&&typeof q[0]==='number'&&typeof q[1]==='number'&&isFinite(t.trackT[i])) o.push([q[0],q[1],t.startMs+t.trackT[i]*1000]); } return o; }
function km(a,b){ var y=(b[0]-a[0])*111.2, x=(b[1]-a[1])*111.2*Math.cos(a[0]*Math.PI/180); return Math.sqrt(x*x+y*y); }
function near(P,ms){ var b=null,d=1e15; P.forEach(function(q){ var x=Math.abs(q[2]-ms); if(x<d){ d=x; b=q; } }); return b&&d<=15*M?b:null; }
function around(L,c){ return L.every(function(q){ return km(c,q)<=0.5; }); }
/* θέση στη διαδρομή. 'exact': στίγμα ως 1′ από την ώρα, ή ως 15′ αν στεκόταν (στίγματα πριν και μετά, όλα μέσα σε 500 m)· αλλιώς κατά προσέγγιση (Dot 2/1/2027). 'h': μόνο αν όλη εκείνη η μισή ώρα πριν και μετά ήταν μέσα σε 500 m, αλλιώς κατά προσέγγιση.
   'none': κατά προσέγγιση, και μόνο αν όλη η διαδρομή χωρά σε 500 m. Χωρίς διαδρομή: το σημείο της εξόδου, κατά προσέγγιση. null = δεν ξέρουμε. */
function posAt(t,ms,mode){ var P=track(t); if(P.length<2) return typeof t.lat==='number'&&typeof t.lon==='number'?{lat:t.lat,lon:t.lon,ap:true}:null;
  if(mode==='none'){ var c=P[P.length>>1]; return around(P,c)?{lat:c[0],lon:c[1],ap:true}:null; }
  var b=near(P,ms); if(!b) return null; var h=mode==='h', w=(h?30:15)*M, L=P.filter(function(q){ return Math.abs(q[2]-ms)<=w; }), still=around(L,b)&&(h||L.some(function(q){ return q[2]<=ms; })&&L.some(function(q){ return q[2]>=ms; }));
  return {lat:b[0],lon:b[1],ap:h?!still:Math.abs(b[2]-ms)>M&&!still}; }
function timeTx(b){ return b.tq==='none'?T('άγνωστη ώρα','unknown time'):b.time?(b.tq==='h'?'~':'')+b.time:''; }
/* εύρος συνθηκών στις ώρες της εξόδου, για ψάρι χωρίς ώρα. Μόνο όταν καλύπτεται ΚΑΘΕ ώρα και όλη η διαδρομή είναι ως 10 km από το σημείο· αλλιώς {ok:false, why}.
   S = {t:[ms], πεδίο:[τιμές]} από το B.biteWin.fetch */
function span(t){ return timed(t)&&t.endMs-t.startMs<=18*H?{a:Math.floor(t.startMs/H)*H,e:Math.ceil(t.endMs/H)*H}:null; }
function cover(t,at){ if(!timed(t)) return 'times'; if(!span(t)) return 'long'; if(!at||typeof at.lat!=='number'||typeof at.lon!=='number') return 'pos'; var P=track(t); return P.some(function(q){ return km([at.lat,at.lon],q)>10; })?'route':''; }
function range(S,t,k){ var w=span(t); if(!w||!S||!S[k]) return null; var v=[]; for(var x=w.a;x<=w.e;x+=H){ var i=S.t.indexOf(x), y=i<0?null:S[k][i]; if(typeof y!=='number'||!isFinite(y)) return null; v.push(y); } return [Math.min.apply(null,v),Math.max.apply(null,v)]; }
B.pastFish={tz:tz,wall:wall,toMs:toMs,timed:timed,hours:hours,track:track,posAt:posAt,timeTx:timeTx,span:span,cover:cover,range:range};
})();
