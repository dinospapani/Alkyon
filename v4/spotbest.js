/* Alkyon 4 · §12 Καλύτερη ώρα ανά σημείο (spot-best-time, 3/12/2026).
   Στο «Γιατί εδώ;» κάθε Best Spot: «Καλύτερη ώρα: 06:00–08:00 · βαθμός 72 · βεβαιότητα Μέση».
   - Ο ίδιος υπολογισμός ώρα-ώρα με την Πρόγνωση (PF.getForecast → q.score, PF.scoreHour → βεβαιότητα), για το σημείο και τη μέρα της αναζήτησης,
     με την ίδια διόρθωση χλωροφύλλης/θερμοκλινούς (3/12 20:45, Dinos).
   - Παράθυρο: μέσα στις ώρες που διάλεξες (alkyon-v4-bswin)· οι συνεχόμενες ώρες ≥ (καλύτερη − 6), όπως η «καλύτερη ώρα» της Πρόγνωσης.
   - Επικίνδυνες ώρες (safe === false, όρια του χρήστη) δεν προτείνονται ποτέ.
   - Φορτώνει μόνο όταν ανοίγεις το σημείο (2 αιτήματα, cache)· τα βάρη και η σειρά των Best Spots ΔΕΝ αλλάζουν. */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls, C={};
function spCfg(){ var n=ls.get('alkyon-advsp',''); if(!n) return null; var e=(window.SPKB||[]).filter(function(k){ return k.n===n; })[0]; return e?{n:e.n,l:e.l,sst:e.sst}:{n:n}; }
/* m-best-miss (ασφάλεια): ώρα χωρίς κύμα ή ριπές δεν κρίνεται μέσα στα όρια (το safe τη δέχεται) → ποτέ «καλύτερη ώρα». Ίδιος κανόνας με τις άλλες οθόνες: B.limMiss. Το forecast.js δεν αλλάζει. */
function lake(){ return !!(B.prof&&B.prof()==='lake'); }
function open(hours,h0,h1){ return (hours||[]).filter(function(q){ return q&&q.hr>=h0&&q.hr<=h1&&q.safe!==false&&!q.closed /* m-notif-closed: στόχος κλειστός ή απαγορευμένος → καμία «καλύτερη ώρα» */&&q.score!=null; }); }
/* hours: [{hr,score,safe,wave,gust}] μιας μέρας · h0..h1 ώρες χρήστη → {s,e,best,pk} ή null (καμία ασφαλής ώρα) */
function bestWin(hours,h0,h1){ var lk=lake(), hs=open(hours,h0,h1).filter(function(q){ return !B.limMiss([q],lk); }).sort(function(a,b){ return a.hr-b.hr; });
  if(!hs.length) return null; var best=Math.round(Math.max.apply(null,hs.map(function(q){ return q.score; }))), runs=[], cur=null;
  /* συνεχόμενες ώρες ≥ best − 6· μεγαλύτερο παράθυρο, και σε ισοπαλία αυτό με την καλύτερη ώρα */
  hs.forEach(function(q,i){ var ok=Math.round(q.score)>=best-6, cont=i>0&&q.hr===hs[i-1].hr+1; if(ok&&cur&&cont){ cur.e=i; } else if(ok){ cur={s:i,e:i}; runs.push(cur); } else cur=null; });
  var pkOf=function(r){ var pk=null; for(var k=r.s;k<=r.e;k++) if(!pk||hs[k].score>pk.score) pk=hs[k]; return pk; };
  runs.sort(function(x,y){ return (y.e-y.s)-(x.e-x.s)||pkOf(y).score-pkOf(x).score; }); var r=runs[0], pk=pkOf(r);
  return {s:hs[r.s].hr,e:hs[r.e].hr,best:best,pk:pk}; }
/* ίδια διόρθωση χλωροφύλλης/θερμοκλινούς με την Πρόγνωση (forecast-view chlNow/thdNow, μόνο Μεσόγειος, 2 πρώτες μέρες):
   μία κοινή πηγή: B.clarity.chlAt / thdAt (δορυφόρος, αλλιώς η σάρωση των Best Spots) */
function chlFor(a,la,lo){ return B.clarity&&B.clarity.chlAt?B.clarity.chlAt(la,lo,false):null; }
function thdFor(la,lo){ return B.clarity&&B.clarity.thdAt?B.clarity.thdAt(la,lo,false):null; }
function dayOff(date){ var t=new Date(), td=Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()), p=String(date||'').split('-').map(Number); return p.length===3?Math.round((Date.UTC(p[0],p[1]-1,p[2])-td)/864e5):0; }
/* a: Best Spot (a.p.la, a.p.lo, a.d.date) · w: {h0,h1} → Promise<{s,e,best,lv}|{none:true}|{err:true}> */
function forSpot(a,w){ var PF=window.PF; if(!PF||!PF.getForecast||!a||!a.p) return Promise.resolve({err:true});
  var la=+a.p.la, lo=+a.p.lo, date=a.d&&a.d.date, sp=spCfg(), off=Math.max(0,dayOff(date)), chl=chlFor(a,la,lo), thd=thdFor(la,lo), key=la.toFixed(3)+','+lo.toFixed(3)+'|'+date+'|'+(sp?sp.n:'')+'|'+w.h0+'-'+w.h1+'|'+chl+'|'+thd+(lake()?'|l':'');
  if(C[key]&&Date.now()-C[key].t<3600e3) return Promise.resolve(C[key].v);
  return PF.getForecast(la,lo,null,{days:Math.min(7,off+1),sp:sp,chl:chl,thd:thd}).then(function(fc){ var d=(fc&&fc.days||[]).filter(function(x){ return x.date===date; })[0];
    if(!d) return {err:true}; var r=bestWin(d.hours,w.h0,w.h1); if(!r){ var ms=B.limMiss(open(d.hours,w.h0,w.h1),lake()); return ms?{none:true,miss:ms}:{none:true}; }
    var lv=null; try{ var sm=PF.sunMoon(d.date,la,lo,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), e=PF.scoreHour(sm,r.pk,{dayOffset:off,unc:d.unc,prof:B.prof?B.prof():null,sp:sp}); lv=e&&e.confidence&&e.confidence.level||null; }catch(x){}
    return {s:r.s,e:r.e,best:r.best,lv:lv}; }).catch(function(){ return {err:true}; }).then(function(v){ if(!v.err&&!v.miss) C[key]={t:Date.now(),v:v}; return v; }); }
var LV={high:T('Υψηλή','High'),medium:T('Μέση','Medium'),low:T('Χαμηλή','Low')};
function text(v){ if(!v||v.err) return T('Καλύτερη ώρα: χωρίς δεδομένα (χρειάζεται σύνδεση).','Best time: no data (needs a connection).');
  if(v.miss) return T('Καλύτερη ώρα: ','Best time: ')+B.limMissTxt(v.miss)+'.';
  if(v.none) return T('Καλύτερη ώρα: καμία ώρα μέσα στα όριά σου για άνεμο και κύμα, στις ώρες σου.','Best time: no hour within your wind and wave limits, in your hours.');
  return T('Καλύτερη ώρα: ','Best time: ')+B.pad(v.s)+':00–'+B.pad((v.e+1)%24)+':00 · '+T('βαθμός ','score ')+v.best+(v.lv?' · '+T('βεβαιότητα ','confidence ')+LV[v.lv]:''); }
B.spotBest={forSpot:forSpot,text:text,_bestWin:bestWin};
})();
