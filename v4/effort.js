/* Alkyon 4 · effort-zero (6/12/2026, 1.14.153, Dinos 12:48 (α) / 12:51 «Ναι όλα»): προσπάθεια ψαρέματος.
   Οι έξοδοι χωρίς ψάρι μετρούν ως ώρες ψαρέματος (μηδέν ψάρια, όχι «χωρίς δεδομένα»)· τα «Χάθηκε» και τα ψάρια μετρούν ως τσιμπήματα
   (δραστηριότητα)· ο χαμένος εξοπλισμός (κόλλημα, κόψιμο χωρίς τσίμπημα) μετρά χωριστά, όχι ως τσίμπημα.
   Ίδιος κανόνας με τον έλεγχο ακρίβειας (score-core.js session): έξοδος «Έπιασα, αλλά δεν θα τα γράψω» (fish0 'unlogged'), ή «θα τα γράψω»
   χωρίς τελικά ψάρι ('log'), δεν μετρά: το μηδέν της δεν είναι αληθινό. Το «Δεν έπιασα τίποτα» (fish0 'none') είναι αληθινό μηδέν.
   Βάση για το stats-rate (ψάρια ανά ώρα ψαρέματος). Δεν αλλάζει κανέναν βαθμό. */
(function(G){
'use strict';
var H=3600000, MAXH=24;
function bc(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function isPest(b){ try{ return !!(G.AK&&G.AK.pest&&G.AK.pest(b)); }catch(e){ return false; } }
/* m-log-stats (25/12/2026): οι εγγραφές ΜΙΑΣ εξόδου για τους ρυθμούς, κάθε εγγραφή σε μία μόνο έξοδο. Στην εφαρμογή ο κοινός κανόνας (common.js B.tripFish),
   μόνο για έξοδο του κινητού και μόνο από τα bites που δόθηκαν· παλιό ψάρι που ταιριάζει σε δύο κοντινές εξόδους πάει στην πλησιέστερη στην ώρα του.
   Αλλιώς (Node, admin-cond.js με εξόδους άλλων) μόνο με b.trip. Το b.trip ελέγχεται ΠΡΩΤΟ: το παλιό b.trip===t.sid ίσχυε και για undefined===undefined,
   οπότε κάθε ψάρι χωρίς έξοδο μετρούσε σε κάθε έξοδο χωρίς sid («6,16 ψάρια ανά ώρα»). */
function msOf(b){ if(b.date&&!b.time) return null; /* χωρίς ώρα θα έμπαινε στις 12:00 */ try{ var m=G.AK&&G.AK.biteMs?G.AK.biteMs(b):G.AlkyonCore&&G.AlkyonCore.biteMs?G.AlkyonCore.biteMs(b):null; return m!=null&&isFinite(m)?m:null; }catch(e){ return null; } }
function rule(t){ var X=G.AK&&G.AK.tripFish; return X&&X.known&&X.known(t)?X:null; }
function off(t,m){ var a=+t.startMs||0, e=+t.endMs||a; return m<a?a-m:m>e?m-e:0; }
/* σε ποια έξοδο μετρά ένα ψάρι (μόνο δεδομένα του κινητού) */
function ownerOf(b){ var X=G.AK&&G.AK.tripFish, L=X?X.trips(b):[]; if(L.length<2) return L[0]||null; var m=msOf(b); if(m==null) return L[0];
  return L.sort(function(x,y){ return (b.gear?0:(x.gear?1:0)-(y.gear?1:0)) /* ψάρι με καλάμι: πρώτα έξοδος με καλάμι */||off(x,m)-off(y,m)||(+x.startMs||0)-(+y.startMs||0)||(String(x.id)<String(y.id)?-1:1); })[0]; }
/* ημερομηνία ενός ψαριού για το «Διάστημα»: της εξόδου του (έξοδος 31/12 → 1/1 δεν χωρίζεται στα δύο), αλλιώς η δική του */
function dateOf(b){ var t=ownerOf(b); return (t&&t.date)||b.date||''; }
var idA=null, idN=0, idS=null;
function idSet(L){ if(L!==idA||L.length!==idN){ idA=L; idN=L.length; idS={}; L.forEach(function(b){ if(b) idS[b.id]=1; }); } return idS; }
function own(t,bites){ var L=bites||[]; if(rule(t)){ var S=idSet(L); return rule(t).of(t).filter(function(b){ if(!S[b.id]) return false; var o=ownerOf(b); return !!o&&o.id===t.id; }); }
  return L.filter(function(b){ return b&&!b.deleted&&b.trip&&(b.trip===t.sid||b.trip===t.id); }); }
/* κεφαλόποδα: ίδιος κανόνας με bite-form.js και lure-adv.js. Μετρούν μόνο ως πλήθος και κιλά, ποτέ στον ρυθμό (Dinos 25/12 08:45) */
var CEPH_LA=/^(loligo|sepioteuthis|illex|todarodes|ommastrephidae|ommastrephes|alloteuthis|sepia|sepiola|rossia|octopus|eledone)\b/i, CEPH_NM=/καλαμ|σουπι|χταπ|θράψαλ|θραψαλ|μοσχι|squid|cuttle|octop/i;
function isCeph(b){ return CEPH_LA.test(String(b.latin||''))||CEPH_NM.test(String(b.species||'')); }
/* t = έξοδος, bites = όλα τα ψάρια/τσιμπήματα (για το b.trip) */
function info(t,bites){ var a=+t.startMs, e=+t.endMs, h=(a>0&&e>a)?(e-a-(+t.pauseMs||0))/H:null; if(h!=null&&(h<=0||h>MAXH)) h=null;
  var bs=own(t,bites).filter(function(b){ return !b.gear; }), fish=0, lost=0, X=rule(t), n=X?X.count(t):+t.count||0;
  bs.forEach(function(b){ if(isPest(b)) return; if(b.miss) lost++; else fish+=bc(b); });
  var snag=Array.isArray(t.tkLoss)?t.tkLoss.length:0, logged=fish>0||n>0;
  /* ψάρια που δεν έχουν εγγραφή (πλήθος πληκτρολογημένο, ή ρολόι που δεν ήρθε ακόμη): οι ώρες της θα έδιναν ψεύτικο μηδέν */
  var bare=X?Math.max(0,n-X.fish(t).reduce(function(s,b){ return s+bc(b); },0)):0;
  var why=t.gear?'gear':(t.fish0==='unlogged'||(t.fish0==='log'&&!logged))?'unlogged':bare?'typed':h==null?'noh':null;
  return {sid:t.sid,id:t.id,a:a>0?a:null,e:e>0?e:null,h:h,fish:fish,lost:lost,bites:fish+lost,snag:snag,zero:!logged,ans:t.fish0||null,why:why,bare:bare,excl:why!=null&&why!=='noh',ok:why==null}; }
function list(trips,bites,inRange){ return (trips||[]).filter(function(t){ return t&&!t.deleted&&(!inRange||inRange(t.date||'')); }).map(function(t){ return info(t,bites); }); }
function sum(L){ var o={trips:0,h:0,fish:0,lost:0,bites:0,snag:0,zero:0,excl:0,noH:0};
  L.forEach(function(x){ if(x.excl){ o.excl++; return; } if(x.h==null){ o.noH++; return; } o.trips++; o.h+=x.h; o.fish+=x.fish; o.lost+=x.lost; o.bites+=x.bites; o.snag+=x.snag; if(x.zero) o.zero++; });
  o.fph=o.h?o.fish/o.h:null; o.bph=o.h?o.bites/o.h:null; return o; }
/* ωριαίες θέσεις μιας εξόδου: [{t: αρχή ώρας (ms), dh: ποσοστό ώρας}], για τον παρονομαστή «ώρες ψαρέματος». Οι παύσεις μοιράζονται παντού: άθροισμα dh = x.h */
function slots(x){ var out=[], all=0; if(!x||!x.a||!x.e||x.h==null) return out; var k=Math.floor(x.a/H)*H;
  for(;k<x.e;k+=H){ var s=Math.max(k,x.a), e=Math.min(k+H,x.e); if(e>s){ out.push({t:k,dh:(e-s)/H}); all+=(e-s)/H; } }
  if(all>0&&Math.abs(all-x.h)>1e-9) out.forEach(function(o){ o.dh*=x.h/all; }); return out; }
/* η στιγμή ενός ψαριού μέσα στις ώρες της εξόδου του: ως 10′ έξω → στην κοντινή άκρη· πιο έξω → null («εκτός ωρών») */
var PAD=600000;
function inHours(x,b){ var m=msOf(b); if(m==null||m<x.a-PAD||m>x.e+PAD) return null; return Math.min(Math.max(m,x.a),x.e-1); }
/* Σύνοψη Στατιστικών: ένας υπολογισμός για όλους τους αριθμούς της. trips, bites = μέσα στο Διάστημα· all = όλα τα ψάρια (μια έξοδος 31/12 → 1/1 κρατά όλα τα δικά της).
   Ρυθμός: ψάρια (όχι κεφαλόποδα) των εξόδων που μετρούν / ΟΛΕΣ οι ώρες τους, μαζί με τις άψαρες. why: κάθε αλίευμα με καλάμι σε ΕΝΑ κουτί, άθροισμα = rod. */
function summary(trips,bites,all){ all=all||bites||[]; /* στο Διάστημα μπαίνει με την ημερομηνία της εξόδου του: dateOf */ var o={rod:0,gear:0,all:0,kg:0,kept:0,rel:0,relKg:0,ceph:0,cephKg:0,lost:0,bare:0,noTrip:0,noTripG:0,live:0,liveG:0,trips:0,rTrips:0,rHit:0,h:0,rFish:0,rLost:0,rAll:0,rKg:0,rK:0,rW:0,snag:0,
    tx:{gear:0,unlogged:0,typed:0,noh:0},why:{rate:0,ceph:0,live:0,none:0,gear:0,unlogged:0,typed:0,noh:0,out:0}}, by={}, X=G.AK&&G.AK.tripFish; if(X&&!X.live) X=null;
  (trips||[]).forEach(function(t){ if(!t||t.deleted) return; var x=info(t,all); by[t.id]=x; o.trips++; o.bare+=x.bare; if(!t.gear) o.snag+=x.snag; if(x.why){ o.tx[x.why]++; return; }
    o.rTrips++; o.h+=x.h; o.rLost+=x.lost; o.rAll+=x.fish; if(x.fish>0) o.rHit++;
    own(t,all).forEach(function(b){ if(b.miss||b.gear||isPest(b)||isCeph(b)) return; var n=bc(b); o.rFish+=n; if(!b.rel){ o.rK+=n; if(+b.kg>0){ o.rKg+=+b.kg; o.rW+=n; } } }); });
  (bites||[]).forEach(function(b){ if(!b||b.deleted||isPest(b)) return; if(b.miss){ if(!b.gear) o.lost++; return; } var n=bc(b), k=+b.kg||0; var t=ownerOf(b), lv=!t&&X&&X.live(b); if(b.gear){ o.gear+=n; if(!t&&!lv) o.noTripG+=n; if(lv) o.liveG+=n; return; }
    o.rod+=n; if(b.rel){ o.rel+=n; o.relKg+=k; } else { o.kept+=n; o.kg+=k; }
    if(!t&&!lv) o.noTrip+=n; if(lv) o.live+=n;
    if(isCeph(b)){ o.ceph+=n; o.cephKg+=k; o.why.ceph+=n; return; }
    var x=t?by[t.id]:null; o.why[lv?'live':!t?'none':!x?'out':x.why||'rate']+=n; });
  o.all=o.rod+o.gear; o.fph=o.h?o.rFish/o.h:null; o.bph=o.h?(o.rAll+o.rLost)/o.h:null;
  /* κιλά ανά ώρα: όσα κράτησε. full = όλα ζυγισμένα, min = 80–99% (τότε είναι «τουλάχιστον»), αλλιώς δεν λέγεται */
  o.kphs=!o.h||!o.rW?null:o.rW===o.rK?'full':o.rW/o.rK>=0.8?'min':null; o.kph=o.kphs?o.rKg/o.h:null; return o; }
/* ψάρια / ώρες / έξοδοι ανά συνθήκη: key(ms, έξοδος) = κουτί της στιγμής. opt.keep(b): ποια ψάρια μετρούν (χωρίς αυτό: όλα εκτός από κεφαλόποδα) */
var LIM={trips:3,h:6,fish:10};
function by(trips,bites,key,opt){ var keep=opt&&opt.keep||function(b){ return !isCeph(b); }, o={m:{},out:0,h:0,fish:0,trips:0};
  function at(k){ return o.m[k]||(o.m[k]={k:k,h:0,fish:0,trips:0}); }
  (trips||[]).forEach(function(t){ if(!t||t.deleted) return; var x=info(t,bites), hit={}; if(!x.ok) return; o.trips++;
    slots(x).forEach(function(s){ o.h+=s.dh; var k=key(Math.max(s.t,x.a),t); if(k==null) return; at(k).h+=s.dh; hit[k]=1; });
    own(t,bites).forEach(function(b){ if(b.miss||b.gear||isPest(b)||!keep(b)) return; var m=inHours(x,b); if(m==null){ o.out+=bc(b); return; } o.fish+=bc(b); var k=key(m,t); if(k==null) return; at(k).fish+=bc(b); hit[k]=1; });
    Object.keys(hit).forEach(function(k){ o.m[k].trips++; }); });
  return o; }
function enough(o){ return !!o&&o.trips>=LIM.trips&&o.h>=LIM.h&&o.fish>=LIM.fish; }
/* τι λείπει από μια συνθήκη για να συγκριθεί */
function lack(o){ return {trips:Math.max(0,LIM.trips-o.trips),h:Math.max(0,LIM.h-o.h),fish:Math.max(0,LIM.fish-o.fish)}; }
var API={info:info,list:list,sum:sum,slots:slots,own:own,ownerOf:ownerOf,dateOf:dateOf,inHours:inHours,isCeph:isCeph,summary:summary,by:by,enough:enough,lack:lack,LIM:LIM};
G.AlkyonEffort=API; if(G.AK) G.AK.effort=API;
})(typeof window!=='undefined'?window:globalThis);
