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
/* hours: [{hr,score,safe}] μιας μέρας · h0..h1 ώρες χρήστη → {s,e,best,pk} ή null (καμία ασφαλής ώρα) */
function bestWin(hours,h0,h1){ var hs=(hours||[]).filter(function(q){ return q&&q.hr>=h0&&q.hr<=h1&&q.safe!==false&&q.score!=null; }).sort(function(a,b){ return a.hr-b.hr; });
  if(!hs.length) return null; var best=Math.round(Math.max.apply(null,hs.map(function(q){ return q.score; }))), runs=[], cur=null;
  /* συνεχόμενες ώρες ≥ best − 6· μεγαλύτερο παράθυρο, και σε ισοπαλία αυτό με την καλύτερη ώρα */
  hs.forEach(function(q,i){ var ok=Math.round(q.score)>=best-6, cont=i>0&&q.hr===hs[i-1].hr+1; if(ok&&cur&&cont){ cur.e=i; } else if(ok){ cur={s:i,e:i}; runs.push(cur); } else cur=null; });
  var pkOf=function(r){ var pk=null; for(var k=r.s;k<=r.e;k++) if(!pk||hs[k].score>pk.score) pk=hs[k]; return pk; };
  runs.sort(function(x,y){ return (y.e-y.s)-(x.e-x.s)||pkOf(y).score-pkOf(x).score; }); var r=runs[0], pk=pkOf(r);
  return {s:hs[r.s].hr,e:hs[r.e].hr,best:best,pk:pk}; }
/* ίδια διόρθωση χλωροφύλλης/θερμοκλινούς με την Πρόγνωση (forecast-view chlNow/thdNow, μόνο Μεσόγειος, 2 πρώτες μέρες):
   χλωροφύλλη από το cache του δορυφόρου για το σημείο, αλλιώς από τη σάρωση των Best Spots (a.p.chl, mg/m³)· θερμοκλινές από το cache */
function med(la,lo){ return la>30&&la<46.5&&lo>-6&&lo<37; }
function chlFor(a,la,lo){ try{ if(!med(la,lo)) return null; var c=ls.get('alkyon-v4-clar',{})||{}, hit=c[la.toFixed(2)+','+lo.toFixed(2)], v=hit&&hit.v;
  if(v&&!v.err&&+v.kd490>0&&v.date&&Date.now()-Date.parse(v.date.slice(0,10))<=4*864e5){ var x=(+v.kd490-0.0166)/0.0773; return x>0?Math.round(Math.pow(x,1/0.6715)*1000)/1000:0.02; }
  return a&&a.p&&+a.p.chl>0?+a.p.chl:null; }catch(e){ return null; } }
function thdFor(la,lo){ try{ if(!med(la,lo)||!B.clarity||!B.clarity.thermo) return null; var c=ls.get('alkyon-v4-clar',{})||{}, hit=c['p'+la.toFixed(2)+','+lo.toFixed(2)];
  if(!hit||!hit.v||!hit.v.prof||Date.now()-hit.at>36*3600e3||hit.v.prof.length<3) return null; var th=B.clarity.thermo(hit.v.prof); return th?th.top:0; }catch(e){ return null; } }
function dayOff(date){ var t=new Date(), td=Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()), p=String(date||'').split('-').map(Number); return p.length===3?Math.round((Date.UTC(p[0],p[1]-1,p[2])-td)/864e5):0; }
/* a: Best Spot (a.p.la, a.p.lo, a.d.date) · w: {h0,h1} → Promise<{s,e,best,lv}|{none:true}|{err:true}> */
function forSpot(a,w){ var PF=window.PF; if(!PF||!PF.getForecast||!a||!a.p) return Promise.resolve({err:true});
  var la=+a.p.la, lo=+a.p.lo, date=a.d&&a.d.date, sp=spCfg(), off=Math.max(0,dayOff(date)), chl=chlFor(a,la,lo), thd=thdFor(la,lo), key=la.toFixed(3)+','+lo.toFixed(3)+'|'+date+'|'+(sp?sp.n:'')+'|'+w.h0+'-'+w.h1+'|'+chl+'|'+thd;
  if(C[key]&&Date.now()-C[key].t<3600e3) return Promise.resolve(C[key].v);
  return PF.getForecast(la,lo,null,{days:Math.min(7,off+1),sp:sp,chl:chl,thd:thd}).then(function(fc){ var d=(fc&&fc.days||[]).filter(function(x){ return x.date===date; })[0];
    if(!d) return {err:true}; var r=bestWin(d.hours,w.h0,w.h1); if(!r) return {none:true};
    var lv=null; try{ var sm=PF.sunMoon(d.date,la,lo,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), e=PF.scoreHour(sm,r.pk,{dayOffset:off,unc:d.unc,prof:B.prof?B.prof():null,sp:sp}); lv=e&&e.confidence&&e.confidence.level||null; }catch(x){}
    return {s:r.s,e:r.e,best:r.best,lv:lv}; }).catch(function(){ return {err:true}; }).then(function(v){ if(!v.err) C[key]={t:Date.now(),v:v}; return v; }); }
var LV={high:T('Υψηλή','High'),medium:T('Μέση','Medium'),low:T('Χαμηλή','Low')};
function text(v){ if(!v||v.err) return T('Καλύτερη ώρα: χωρίς δεδομένα (χρειάζεται σύνδεση).','Best time: no data (needs a connection).');
  if(v.none) return T('Καλύτερη ώρα: καμία ασφαλής ώρα μέσα στις ώρες σου (όρια ανέμου/κύματος).','Best time: no safe hour within your hours (wind/wave limits).');
  return T('Καλύτερη ώρα: ','Best time: ')+B.pad(v.s)+':00–'+B.pad((v.e+1)%24)+':00 · '+T('βαθμός ','score ')+v.best+(v.lv?' · '+T('βεβαιότητα ','confidence ')+LV[v.lv]:''); }
B.spotBest={forSpot:forSpot,text:text,_bestWin:bestWin};
})();
