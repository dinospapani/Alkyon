/* Alkyon 1.9.59 · «Τι κοινό είχαν τα ψαρέματά σου»
   Από τα ψάρια σου (και τις συνθήκες που κράτησε η εφαρμογή σε κάθε ψάρι) βρίσκει τι είχαν κοινό οι μέρες που έπιασες,
   χωριστά για τα μεγάλα (≥ 2 kg) και τα μικρά. Αν υπάρχουν έξοδοι χωρίς ψάρι, δείχνει και πώς ήταν εκείνες, για σύγκριση.
   Λέει τι ήταν κοινό, όχι γιατί τσίμπησαν: γράφει πάντα σε πόσες μέρες στηρίζεται κάθε γραμμή. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var h=B.h, T=B.T, EN=B.EN;
function S(){ return B.store; }
var MN=EN?['January','February','March','April','May','June','July','August','September','October','November','December']:['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
var TECHN={'Πεταχτάρι με ψωμί':'Bread float','Feeder / κυπρίνος':'Feeder / carp','Μικρό spinner (πέρκα)':'Small spinner (perch)','Καθετή με καλαμαριέρες':'Vertical with squid jigs','Ζωντανό ψαράκι με φελλό':'Live baitfish under a float','Καλαμαριέρα αργά στον βυθό':'Squid jig slow on the bottom','Καθετή σε ποσειδωνία':'Vertical over seagrass','Αργή συρτή σουπιάς':'Slow cuttlefish trolling','Ζωντανή γαρίδα ή ψαράκι':'Live shrimp or baitfish','Συρτή καλαμαριών':'Squid trolling','Θραψαλιέρες βαθιά':'Deep flying-squid jigs','Βυθού':'Bottom fishing','Καθετή ρηχή':'Shallow vertical','Καθετή βαθιά':'Deep vertical','Τρόλινγκ':'Trolling','Σαλαγκιά':'Octopus lure (salagkia)','Πρακαρόλα':'Octopus drag-line (prakarola)','Συρτή με φύλακα':'Slow live-bait trolling (fylakas)','Συρτή με downrigger':'Downrigger trolling','Πεταχτάρι (πετονιά χειρός)':'Hand line (petachtari)','Εγγλέζικο (waggler)':'Waggler / match float','Μπολονέζ':'Bolognese float','Χταποδόσχοινο':'Octopus line','Ψωμί στην επιφάνεια (κυπρίνος)':'Surface bread (carp)','Επιφάνειας (topwater)':'Topwater','Στην επιφάνεια':'Surface hunting','Βουτιά από πάνω (πτώση)':'Drop / descent attack','Στον κυματισμό':'Surf-zone hunting','Χταπόδι με το χέρι':'Octopus by hand','Φελλός με ψωμί / ζύμη':'Bread / dough under a float','Συρτή αφρού':'Surface trolling','Συρτή βυθού':'Deep / bottom trolling','Δίχτυ':'Net','Παραγάδι':'Longline','Ζωντανό δόλωμα':'Live bait'};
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
/* έξοδοι χωρίς ψάρι (με ώρα), για σύγκριση */
function emptyTrips(){
  var bs=S().raw('bites').filter(function(b){ return b&&!b.deleted&&!b.miss; });
  return S().raw('trips').filter(function(t){ if(!t||t.deleted||!t.startMs||!t.endMs) return false; if(+t.count>0) return false;
    return !bs.some(function(b){ var m=B.biteMs?B.biteMs(b):null; return (t.sid&&b.trip===t.sid)||(m!=null&&m>=t.startMs-600000&&m<=t.endMs+600000); }); });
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
