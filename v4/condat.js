/* Alkyon · cond-v2 (1.14.282, Στάδιο Α, Dinos 14/12 19:01/21:16): ΜΙΑ συνάρτηση για τις συνθήκες ενός ψαριού / μιας εξόδου.
   Πριν: το condFor έπαιρνε τις τιμές από την πρόγνωση του τόπου που ήταν επιλεγμένος στην Πρόγνωση (alkyon-fc7), έως 30 km μακριά ή και χωρίς
   έλεγχο απόστασης· το cond0 έπαιρνε την πρώτη μέρα του fc7 χωρίς έλεγχο ημερομηνίας. Τώρα:
   - B.condAt(lat,lon,ms) → Promise({flat πεδία…, cond:{v:2,src,…}}): πρόγνωση ΣΤΟ ΣΗΜΕΙΟ (πλέγμα 0,05°, ίδια κλήση για όσα ψάρια πέφτουν στο ίδιο κελί,
     μνήμη 25′), για ψάρι έως ~90′ πριν· παλιότερο → ιστορικό (hist.js: forecast past_days < 85 μέρες = 'fcpast', αλλιώς ERA5 = 'era5').
   - B.condNow(lat,lon,ms): ΣΥΓΧΡΟΝΑ, για την αποθήκευση: από τη μνήμη του condAt· αλλιώς από το fc7 ΜΟΝΟ ως προσωρινό (src:'fc7', dist km, condNeed:1)
     όταν ο τόπος του fc7 βρέθηκε και απέχει ≤ 30 km· ποτέ «χωρίς έλεγχο απόστασης».
   - B.condFill(id): ξαναζητά με σήμα και γράφει τις σωστές τιμές (για όσα έχουν condNeed).
   cond = {v:2, src:'fc'|'fcpast'|'era5'|'fc7', at, ll:[lat,lon], wv:'open', waveM, waveLoc, wf, cloudPct, dP3h, tide, fp, dist?}
   Τα flat πεδία (wind, wave, cloud, ptrend, press, …) μένουν για οθόνη και στατιστικά· το wave είναι στην κλίμακα «ανοιχτά» (ωμό μοντέλο), ίδια με το wxFor
   του quick-processor, ώστε η μάθηση να βλέπει ένα κύμα· η τιμή ακτής κρατιέται στο cond.waveLoc και η διόρθωση χρήστη στο cond.wf.
   ΚΑΝΟΝΑΣ ML: οι συνθήκες ψαριού (και τα cond.pre/aft του Σταδίου Γ) ΔΕΝ γίνονται ποτέ features του μοντέλου «≥ 1 ψάρι» ανά έξοδο
   (υπάρχουν μόνο όταν υπάρχει ψάρι → διαρροή). Εκεί μόνο ό,τι ήξερε η πρόγνωση στην αρχή της εξόδου (στιγμιότυπο εξόδου). */
(function(){
'use strict';
var B=window.AK; if(!B) return;
var ls=B.ls, HOUR=3600000, DAY=86400000, G=0.05;
var CK=['wind','wdeg','wave','gust','press','ptrend','cloud','temp','sst','tide','wavePeriod'];
function num(v){ return typeof v==='number'&&isFinite(v)?v:null; }
function km(a,b,c,d){ var r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*6371; }
function grid(v){ return Math.round(v/G)*G; }
function key(lat,lon){ return grid(lat).toFixed(2)+','+grid(lon).toFixed(2); }
function cloudW(c){ if(typeof c==='string') return c; var n=num(c); return n==null?null:n<20?'clear':n<70?'part':'over'; }
function ptW(p){ if(typeof p==='string') return p; var n=num(p); return n==null?null:['fast','slow','stable','rise'][n]||null; }
/* αποτύπωμα των flat πεδίων: φαίνεται αν μια παλιότερη έκδοση της εφαρμογής τα άλλαξε μετά */
function fp(o){ return CK.map(function(k){ return o[k]==null?'':String(o[k]); }).join('|'); }
function wfAt(lat,lon){ try{ return B.waveFactor?B.waveFactor(lat,lon):1; }catch(e){ return 1; } }

/* ---- πρόγνωση στο κελί (μνήμη 25′, μία κλήση ανά κελί ακόμα κι αν ζητηθεί από πολλά ψάρια μαζί) ---- */
var mem={}, fly={};
function fcAt(lat,lon){ var k=key(lat,lon), m=mem[k];
  if(m&&Date.now()-m.t<25*60000) return Promise.resolve(m);
  if(fly[k]) return fly[k];
  if(!window.PF||!PF.getForecast||navigator.onLine===false) return Promise.resolve(null);
  var la=grid(lat), lo=grid(lon), wf0=wfAt(la,lo), ff=B.wfFetch?B.wfFetch(wf0):null, wf=ff?wf0:1; /* ff: μόνο για την τιμή που βλέπει ο χρήστης· το waveM είναι πάντα ωμό */
  fly[k]=PF.getForecast(la,lo,ff,{days:2}).then(function(fc){ delete fly[k]; if(!fc||!fc.days) return null; var o={fc:fc,t:Date.now(),ll:[+la.toFixed(2),+lo.toFixed(2)],wf:Math.round(wf*100)/100}; mem[k]=o; return o; },function(){ delete fly[k]; return null; });
  return fly[k]; }
/* ώρα του ψαριού στη ζώνη της πρόγνωσης (fc.tz λεπτά): ημερομηνία + ώρα από το ms, όχι από τη συσκευή */
function hourOf(fc,ms){ var tz=num(fc.tz); if(tz==null) tz=-new Date().getTimezoneOffset(); var s=new Date(ms+tz*60000).toISOString(), d=s.slice(0,10), hr=+s.slice(11,13), q=null, p3=null;
  (fc.days||[]).forEach(function(x){ (x.hours||[]).forEach(function(h){ var t=h.t||(x.date+'T'+B.pad(h.hr)+':00'); if(t.slice(0,10)===d&&h.hr===hr) q=h; }); });
  if(q){ var ms3=ms-3*HOUR, s3=new Date(ms3+tz*60000).toISOString(), d3=s3.slice(0,10), h3=+s3.slice(11,13); (fc.days||[]).forEach(function(x){ (x.hours||[]).forEach(function(h){ var t=h.t||(x.date+'T'+B.pad(h.hr)+':00'); if(t.slice(0,10)===d3&&h.hr===h3) p3=h; }); }); }
  return q?{q:q,p3:p3}:null; }
function fromHour(H,src,ll,wf,extra){ var q=H.q, o={}, open=num(q.waveOff)!=null?num(q.waveOff):num(q.wave), pres=num(q.pres!=null?q.pres:q.p);
  /* το flat wave στην κλίμακα «ανοιχτά» (wv:'open'): χωρίς τοπική εκτίμηση και χωρίς διόρθωση χρήστη (το wf είναι ήδη μέσα στο q.wave/q.waveOff όταν ff≠null) */
  var raw=open!=null&&wf>0?Math.round(open/wf*100)/100:open;
  if(num(q.wind)!=null) o.wind=q.wind; if(raw!=null) o.wave=Math.round(raw*10)/10; if(num(q.gust)!=null) o.gust=q.gust; if(num(q.temp)!=null) o.temp=q.temp; if(num(q.sst)!=null) o.sst=q.sst;
  var pt=ptW(q.ptrend); if(pt) o.ptrend=pt; var cw=cloudW(q.cloud!=null?q.cloud:q.clp); if(cw) o.cloud=cw; if(pres!=null) o.press=Math.round(pres*10)/10; if(num(q.dir)!=null) o.wdeg=Math.round(q.dir); if(num(q.period)!=null) o.wavePeriod=q.period;
  if(q.tide) o.tide=q.tide;
  var p0=H.p3?num(H.p3.pres!=null?H.p3.pres:H.p3.p):null;
  o.cond=Object.assign({v:2,src:src,at:Date.now(),ll:ll,wv:'open',waveM:raw,waveLoc:num(q.waveOff)!=null?(wf>0?Math.round(num(q.wave)/wf*100)/100:num(q.wave)):null,wf:wf,
    cloudPct:num(q.clp)!=null?Math.round(q.clp):null,dP3h:pres!=null&&p0!=null?Math.round((pres-p0)*10)/10:null,tide:q.tide||null},extra||{});
  o.cond.fp=fp(o); return o; }

/* ---- ΑΣΥΓΧΡΟΝΑ: σωστές συνθήκες στο σημείο ---- */
function condAt(lat,lon,ms){ lat=num(lat); lon=num(lon); if(lat==null||lon==null||!(ms>0)) return Promise.resolve(null);
  var age=Date.now()-ms;
  if(age<=90*60000) return Promise.all([fcAt(lat,lon),B.waveAt?B.waveAt(lat,lon,ms).catch(function(){ return null; }):null]).then(function(r){ var m=r[0], wa=r[1]; if(!m) return null; var H=hourOf(m.fc,ms); if(!H) return null; var o=fromHour(H,'fc',m.ll,m.wf);
    /* wave-one: και το κύμα στο σημείο (εκτίμηση ακτής) με την πηγή του, χωρίς να αλλάζει το flat wave (κλίμακα «ανοιχτά») */
    if(wa){ o.cond.waveSpot=wa.spot; o.cond.waveOpen=wa.open; o.cond.waveSrc=wa.src; if(wa.distKm!=null) o.cond.distKm=wa.distKm;
      /* sea-ask Ε.1: έκθεση σημείου ως features (μόνο όπου υπάρχουν πλακίδια ακτής· αλλού λείπουν) */ if(wa.fetchKm!=null) o.cond.fetchKm=wa.fetchKm; if(wa.depth!=null) o.cond.depthM=wa.depth; if(wa.swExpo!=null) o.cond.swExpo=wa.swExpo; } return o; });
  if(!window.AlkyonHist) return Promise.resolve(null);
  return AlkyonHist.fetch(lat,lon,ms).then(function(h){ if(!h) return null; var o={}; CK.forEach(function(k){ if(h[k]!=null) o[k]=k==='cloud'?cloudW(h[k]):k==='ptrend'?ptW(h[k]):h[k]; });
    o.cond={v:2,src:age<85*DAY?'fcpast':'era5',at:Date.now(),ll:[+lat.toFixed(4),+lon.toFixed(4)],wv:'open',waveM:num(h.wave),waveLoc:null,wf:1,cloudPct:null,dP3h:null,tide:h.tide||null};
    o.cond.fp=fp(o); o.hist=true; return o; }); }

/* ---- ΣΥΓΧΡΟΝΑ, για την ώρα της αποθήκευσης ---- */
function fc7Place(fc7){ var p=null; try{ var L=(ls.get('alkyon-places',[])||[]).slice(), g=B.lastPos&&B.lastPos(); if(g) L.push({id:'gps',lat:g.lat,lon:g.lon}); p=L.filter(function(x){ return x&&x.id===fc7.id; })[0]||null; }catch(e){} return p; }
function condNow(lat,lon,ms){ lat=num(lat); lon=num(lon); if(lat==null||lon==null||!(ms>0)) return {};
  var m=mem[key(lat,lon)];
  if(m&&Date.now()-m.t<3*HOUR){ var H=hourOf(m.fc,ms); if(H) return fromHour(H,'fc',m.ll,m.wf); }
  /* χωρίς σήμα: το fc7 ΜΟΝΟ ως προσωρινό, μόνο αν ξέρουμε τον τόπο του και απέχει ≤ 30 km· το ψάρι σημειώνεται για να ξαναπάρει τιμές */
  var c=ls.get('alkyon-fc7',null); if(!c||!c.fc||!c.fc.days) return {};
  var pl=fc7Place(c); if(!pl||num(pl.lat)==null) return {};
  var d=km(lat,lon,+pl.lat,+pl.lon); if(d>30) return {};
  var H2=hourOf(c.fc,ms); if(!H2) return {};
  var w7=wfAt(+pl.lat,+pl.lon); if(Math.abs(w7-1)<0.03) w7=1; /* το fc7 φτιάχνεται με το ίδιο κατώφλι */
  var o=fromHour(H2,'fc7',[+(+pl.lat).toFixed(3),+(+pl.lon).toFixed(3)],w7,{dist:Math.round(d*10)/10}); o.condNeed=1; return o; }

/* ---- γέμισμα με σήμα: ψάρι με condNeed (ή που δεν πήρε τίποτα) ---- */
var busy={};
function condFill(id){ var S=B.store, b=S&&S.get('bites',id); if(!b||b.deleted||busy[id]||num(b.lat)==null) return Promise.resolve(false);
  var ms=B.biteMs?B.biteMs(b):(window.AlkyonCore&&AlkyonCore.biteMs?AlkyonCore.biteMs(b):null); if(!(ms>0)) return Promise.resolve(false);
  busy[id]=1; return condAt(b.lat,b.lon,ms).then(function(o){ delete busy[id]; if(!o) return false; var cur=S.get('bites',id); if(!cur||cur.deleted) return false;
    var nx=Object.assign({},cur); if(cur.cond&&cur.cond.v!==2) nx.cond1=cur.cond; /* παλιό μπλοκ (δεν σβήνεται) */
    CK.forEach(function(k){ if(o[k]!=null) nx[k]=o[k]; }); nx.cond=o.cond; delete nx.condNeed; if(o.hist) nx.hist=true;
    S.save('bites',nx); try{ B.emit('store','alkyon-bites'); }catch(e){} return true; },function(){ delete busy[id]; return false; }); }
function fillPending(){ try{ if(navigator.onLine===false||!B.store) return; var L=(B.store.raw('bites')||[]).filter(function(b){ return !b.deleted&&b.condNeed&&num(b.lat)!=null; }).slice(0,20); (function next(i){ if(i>=L.length) return; condFill(L[i].id).then(function(){ setTimeout(function(){ next(i+1); },400); }); })(0); }catch(e){} }
try{ window.addEventListener('online',function(){ setTimeout(fillPending,4000); }); }catch(e){}
setTimeout(fillPending,20000);

B.condAt=condAt; B.condNow=condNow; B.condFill=condFill; B.condFillPending=fillPending; B.condKeys=CK;
B._condMem=function(){ return mem; }; /* για τα tests */
})();
