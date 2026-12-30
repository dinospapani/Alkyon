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
    /* m-wave-1a: walg = έκδοση αλγορίθμου κύματος. Ψάρια με waveSpot ΧΩΡΙΣ walg (1.14.283 ως τη διόρθωση) = πιθανή σύγκρουση cache: οι τιμές τους δεν αλλάζουν,
       αλλά δεν χρησιμοποιούνται για μάθηση/αξιολόγηση κύματος (κοινό σχέδιο: waveQuality 'potential_cache_conflict'). */
    if(wa){ o.cond.waveSpot=wa.spot; o.cond.waveOpen=wa.open; o.cond.waveSrc=wa.src; if(wa.alg) o.cond.walg=wa.alg; if(wa.nolocal) o.cond.waveNoLocal=true; if(wa.durQ) o.cond.waveDurQ=wa.durQ; if(wa.breaking!=null) o.cond.waveBreaking=!!wa.breaking; if(wa.depthQ) o.cond.waveDepthQ=wa.depthQ; if(wa.distKm!=null) o.cond.distKm=wa.distKm;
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
    if(B.biteMs(cur)!==ms||cur.lat!==b.lat||cur.lon!==b.lon) return false; /* m-tz-repair: άλλαξε ώρα ή θέση όσο περιμέναμε → καιρός άλλης στιγμής, δεν γράφεται */
    var nx=Object.assign({},cur); if(cur.cond&&cur.cond.v!==2) nx.cond1=cur.cond; /* παλιό μπλοκ (δεν σβήνεται) */
    CK.forEach(function(k){ if(o[k]!=null) nx[k]=o[k]; }); nx.cond=o.cond; delete nx.condNeed; if(o.hist) nx.hist=true;
    S.save('bites',nx); try{ B.emit('store','alkyon-bites'); }catch(e){} return true; },function(){ delete busy[id]; return false; }); }
function fillPending(){ try{ if(navigator.onLine===false||!B.store) return; var L=(B.store.raw('bites')||[]).filter(function(b){ return !b.deleted&&b.condNeed&&num(b.lat)!=null; }).slice(0,20); (function next(i){ if(i>=L.length) return; condFill(L[i].id).then(function(){ setTimeout(function(){ next(i+1); },400); }); })(0); }catch(e){} }
try{ window.addEventListener('online',function(){ setTimeout(fillPending,4000); }); }catch(e){}
setTimeout(fillPending,20000);


/* ---- m-old-cond (Στάδιο Γ, Dinos 15/12 16:51 «άμεσα», «ναι» 16:56 με (α) + «ό,τι έγραψες εσύ δεν αλλάζει») ----
   Διόρθωση συνθηκών ΠΑΛΙΩΝ ψαριών: τιμές ΣΤΟ ΣΗΜΕΙΟ του ψαριού, στο λεπτό (γραμμική παρεμβολή ανάμεσα σε δύο ώρες),
   με «πριν» (cond.pre) και «μετά» (cond.aft). Πηγή: forecast past_days (λεπτό πλέγμα, < 85 μέρες) = 'fcpast', αλλιώς ERA5 = 'era5'.
   - Ποια: όσα δεν έχουν cond.gv (δεν διορθώθηκαν ακόμα). Όχι λίμνη, όχι χωρίς θέση, όχι σβησμένα. Τα νέα (cond.v2 'fc') κρατούν τις τιμές
     της στιγμής και παίρνουν μόνο pre/aft, όταν περάσουν ≥ 6 ώρες (aftSrc 'real').
   - Σειρά: πρώτα όσα πλησιάζουν το όριο των 85 ημερών (για να προλάβουν την καλή πηγή), μετά τα νεότερα, στο τέλος τα παλιά (ERA5).
   - Οι παλιές τιμές μένουν στο cond1 (δεν σβήνονται ποτέ: επιστροφή δυνατή). Ό,τι έγραψε ο χρήστης ΔΕΝ αλλάζει: seaObs, pbaro/wbaro (χωριστά πεδία).
   - Τρέχει μόνο του με σήμα, σε παρτίδες, με κοινές κλήσεις ανά κελί 0,05° και μέρα· σε λογαριασμό με πολλές συσκευές μόνο μία (κλείδωμα).
   ΚΑΝΟΝΑΣ ML: pre/aft και όλες οι συνθήκες ψαριού δεν γίνονται ποτέ features του μοντέλου «≥ 1 ψάρι». */
var OC_GV=1, OC_BATCH=8, OC_GAP=900;
function ocAge(ms){ return Date.now()-ms; }
/* m-wave-1a #2 (review ChatGPT): ΧΩΡΙΣ γέμισμα κενών. Αν λείπει μία από τις δύο ώρες, τιμή μόνο όταν η ζητούμενη στιγμή είναι ακριβώς η ώρα που υπάρχει·
   αλλιώς null (πριν επέστρεφε την άλλη ώρα, ακόμη και σε ακριβή ώρα με null → «επινοημένος» άνεμος σε ώρα χωρίς δεδομένα). */
function ocLerp(ts,vs,ms){ /* ts: ms ανά ώρα (αύξουσα), vs: τιμές · γραμμική παρεμβολή στο ms */
  for(var i=0;i<ts.length-1;i++){ if(ts[i]<=ms&&ts[i+1]>=ms){ var a=num(vs[i]), b=num(vs[i+1]); if(a==null||b==null||ts[i+1]-ts[i]>HOUR+60000){ if(a!=null&&ms===ts[i]) return a; if(b!=null&&ms===ts[i+1]) return b; return null; } var f=(ms-ts[i])/(ts[i+1]-ts[i]); return a+(b-a)*f; } }
  return null; }
function ocLerpDir(ts,vs,ms){ for(var i=0;i<ts.length-1;i++){ if(ts[i]<=ms&&ts[i+1]>=ms){ var a=num(vs[i]), b=num(vs[i+1]); if(a==null||b==null||ts[i+1]-ts[i]>HOUR+60000){ /* m-wave-1a #3: και κενό ώρας στη σειρά (λείπει όλη η εγγραφή) */ if(a!=null&&ms===ts[i]) return a; if(b!=null&&ms===ts[i+1]) return b; return null; } var d=((b-a+540)%360)-180, f=(ms-ts[i])/(ts[i+1]-ts[i]); return ((a+d*f)%360+360)%360; } } return null; }
function ocRange(ts,vs,t0,t1){ var o=[]; for(var i=0;i<ts.length;i++){ if(ts[i]>=t0&&ts[i]<=t1&&num(vs[i])!=null) o.push(vs[i]); } return o; }
function ocMax(a){ return a.length?Math.max.apply(null,a):null; }
function ocMean(a){ return a.length?a.reduce(function(s,x){ return s+x; },0)/a.length:null; }
function r1(v){ return v==null?null:Math.round(v*10)/10; }
/* κοινή κλήση ανά κελί 0,05° και διάστημα ημερών (πολλά ψάρια της ίδιας μέρας/περιοχής → μία κλήση) */
var ocMem={};
/* m-tz-repair: true = πρόσκαιρη αποτυχία (δίκτυο, 429, 5xx)· false = ο πάροχος δεν έχει στοιχεία για εκείνη την ημερομηνία (4xx) */
function netErr(e){ var c=parseInt(e&&e.message,10); return !(c>=400&&c<500&&c!==429); }
function ocJ(u){ if(ocMem[u]) return ocMem[u]; var p=fetch(u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); ocMem[u]=p; p.catch(function(){ delete ocMem[u]; }); return p; }
function ocSeries(lat,lon,ms){ var la=grid(lat).toFixed(2), lo=grid(lon).toFixed(2), age=ocAge(ms), fp=age<85*DAY, pos='latitude='+la+'&longitude='+lo+'&timezone=GMT';
  var d=function(x){ return new Date(x).toISOString().slice(0,10); }, d1=d(ms-DAY), d2=d(Math.min(Date.now()-HOUR,ms+DAY)), past=Math.min(92,Math.ceil(age/DAY)+2);
  var wv='pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,temperature_2m,precipitation,weather_code', mv='wave_height,wave_period,sea_surface_temperature,sea_level_height_msl,swell_wave_height,swell_wave_direction,swell_wave_period,wave_direction,wind_wave_height,wind_wave_direction,wind_wave_period';
  var wu=fp?'https://api.open-meteo.com/v1/forecast?'+pos+'&hourly='+wv+'&past_days='+past+'&forecast_days=1&wind_speed_unit=kn':'https://archive-api.open-meteo.com/v1/archive?'+pos+'&hourly='+wv+'&start_date='+d1+'&end_date='+d2+'&wind_speed_unit=kn';
  var mu='https://marine-api.open-meteo.com/v1/marine?'+pos+'&hourly='+mv+'&cell_selection=sea'+(fp?'&past_days='+past+'&forecast_days=1':'&start_date='+d1+'&end_date='+d2);
  return Promise.all([ocJ(wu),ocJ(mu).catch(function(e){ return {err:netErr(e)}; })]).then(function(r){ var w=r[0]&&r[0].hourly, m=r[1]&&r[1].hourly; if(!w||!w.time) return null;
    var T=function(a){ return (a||[]).map(function(t){ return Date.parse(t+'Z'); }); };
    return {seaErr:!!(r[1]&&r[1].err),src:fp?'fcpast':'era5',ll:[+la,+lo],w:w,wt:T(w.time),m:m,mt:m?T(m.time):[]}; }); }
/* τιμές στη στιγμή ms + pre/aft από τις ωριαίες σειρές */
function ocCompute(S,ms){ var w=S.w, wt=S.wt, m=S.m, mt=S.mt, L=function(k,t){ return ocLerp(wt,w[k]||[],t); }, LM=function(k,t){ return m?ocLerp(mt,m[k]||[],t):null; };
  var LD=function(k){ return m?ocLerpDir(mt,m[k]||[],ms):null; }; /* m-coastwave-2: διευθύνσεις κύματος κυκλικά (350° → 10° = 0°, όχι 180°) */
  var o={}, p=L('pressure_msl',ms), ws=L('wind_speed_10m',ms), g=L('wind_gusts_10m',ms), cc=L('cloud_cover',ms), tp=L('temperature_2m',ms), wd=ocLerpDir(wt,w.wind_direction_10m||[],ms);
  if(ws!=null) o.wind=Math.round(ws); if(wd!=null) o.wdeg=Math.round(wd); if(g!=null) o.gust=Math.round(g); if(p!=null) o.press=r1(p); if(tp!=null) o.temp=r1(tp);
  var cw=cloudW(cc); if(cw) o.cloud=cw;
  var p3=L('pressure_msl',ms-3*HOUR), p6=L('pressure_msl',ms-6*HOUR), d3=p!=null&&p3!=null?p-p3:null; if(d3!=null) o.ptrend=d3<=-3?'fast':d3<=-1?'slow':d3>=1?'rise':'stable';
  var wave=LM('wave_height',ms), per=LM('wave_period',ms), sst=LM('sea_surface_temperature',ms);
  if(wave!=null) o.wave=r1(wave); if(per!=null) o.wavePeriod=r1(per); if(sst!=null) o.sst=r1(sst);
  var sl=function(t){ return LM('sea_level_height_msl',t); }, s0=sl(ms-HOUR), s1=sl(ms+HOUR); if(s0!=null&&s1!=null){ var da=s1-s0; o.tide=da>0.01?'up':da<-0.01?'down':'slack'; }
  var W3=ocRange(wt,w.wind_speed_10m||[],ms-3*HOUR,ms), V3=m?ocRange(mt,m.wave_height||[],ms-3*HOUR,ms):[], w3=L('wind_speed_10m',ms-3*HOUR), v3=LM('wave_height',ms-3*HOUR);
  var pre={dP3:d3!=null?r1(d3):null,dP6:p!=null&&p6!=null?r1(p-p6):null,wMean3:r1(ocMean(W3)),wMax3:r1(ocMax(W3)),wTrend3:ws!=null&&w3!=null?r1(ws-w3):null,vMax3:r1(ocMax(V3)),vTrend3:wave!=null&&v3!=null?r1(wave-v3):null};
  var aft=null, last=Math.max(wt.length?wt[wt.length-1]:0,0);
  if(ms+6*HOUR<=Math.min(last,Date.now()-HOUR)){ var P=function(k){ var x=L('pressure_msl',ms+k*HOUR); return p!=null&&x!=null?r1(x-p):null; }, wa=L('wind_speed_10m',ms+3*HOUR), da3=ocLerpDir(wt,w.wind_direction_10m||[],ms+3*HOUR), va=LM('wave_height',ms+3*HOUR);
    var Wa=ocRange(wt,w.wind_speed_10m||[],ms,ms+3*HOUR), R6=ocRange(wt,w.precipitation||[],ms,ms+6*HOUR), C6=ocRange(wt,w.weather_code||[],ms,ms+6*HOUR);
    aft={dP1:P(1),dP3:P(3),dP6:P(6),wTrend3:ws!=null&&wa!=null?r1(wa-ws):null,wMax3:r1(ocMax(Wa)),wShift3:wd!=null&&da3!=null?Math.round(((da3-wd+540)%360)-180):null,vTrend3:wave!=null&&va!=null?r1(va-wave):null,
      rain6:R6.length?r1(R6.reduce(function(s,x){ return s+x; },0)):null,storm6:C6.length?C6.some(function(c){ return c>=95; }):null,tideTurn:null};
    if(o.tide&&o.tide!=='slack'){ for(var k=15;k<=12*60;k+=15){ var a=sl(ms+(k-60)*60000), b2=sl(ms+(k+60)*60000); if(a==null||b2==null) break; var dir=b2-a>0.01?'up':b2-a<-0.01?'down':'slack'; if(dir!==o.tide){ aft.tideTurn=k; break; } } } }
  return {flat:o,pre:pre,aft:aft,raw:{wind:ws,dir:wd,open:wave,swH:LM('swell_wave_height',ms),swDir:LD('swell_wave_direction'),swPer:LM('swell_wave_period',ms),
    per:per,wvDir:LD('wave_direction'),wwH:LM('wind_wave_height',ms),wwDir:LD('wind_wave_direction'),wwPer:LM('wind_wave_period',ms)}}; }
/* κύμα ΣΤΟ ΣΗΜΕΙΟ για παλιά ώρα: ίδια εκτίμηση ακτής με το B.waveAt (seastate-core), με τις ιστορικές τιμές· αλλού = ανοιχτά */
function ocSpot(lat,lon,raw,S,ms){ var SC=window.AlkyonSeaCore; if(!SC||!SC.cellLoad||raw.open==null) return Promise.resolve(null);
  return SC.cellLoad(lat,lon).then(function(cl){ if(!cl) return {spot:raw.open,open:raw.open,src:'model',alg:SC.ALG};
    /* m-wave-1a: χωρίς άνεμο/διεύθυνση ή ύψος swell → η τιμή του μοντέλου, όχι «μπουνάτσα» */
    if(raw.wind==null||raw.dir==null||raw.swH==null) return {spot:raw.open,open:raw.open,src:'model',nolocal:true,alg:SC.ALG};
    var inp={windKn:raw.wind||0,windDir:raw.dir,open:raw.open,swH:raw.swH||0,swDir:raw.swDir,swPer:raw.swPer||0,per:raw.per,wvDir:raw.wvDir,wwH:raw.wwH,wwDir:raw.wwDir,wwPer:raw.wwPer}, D=1;
    var dq='complete'; for(var k=1;k<=24;k++){ var t=ms-k*HOUR, s=ocLerp(S.wt,S.w.wind_speed_10m||[],t), dd=ocLerpDir(S.wt,S.w.wind_direction_10m||[],t); if(s==null||dd==null){ dq='missing_gap'; break; } if(s>=Math.max(3,0.5*raw.wind)&&Math.abs(((dd-raw.dir+540)%360)-180)<=45) D++; else break; } if(D>=24) dq='complete'; inp.dur=D;
    var r=SC.spot(cl,inp); return {spot:Math.round(r.spot*100)/100,open:Math.round(raw.open*100)/100,src:'coast',distKm:Math.round(r.distKm*10)/10,alg:SC.ALG,durQ:dq,breaking:!!r.breaking,depthQ:r.depthQ}; }).catch(function(){ return null; }); }
function ocWant(b){ if(!b||b.deleted||num(b.lat)==null||num(b.lon)==null||b.prof==='lake') return false; /* m-old-cond-miss (Dinos 15/12 23:16): και τα τσιμπήματα χωρίς ψάρι με θέση (ίδιοι κανόνες) */ var c=b.cond; if(c&&c.gv>=OC_GV) return false;
  var ms=B.biteMs?B.biteMs(b):null; if(!(ms>0)||ms>Date.now()-HOUR) return false;
  if(c&&c.v===2&&c.src==='fc') return ms+7*HOUR<Date.now();   /* νέο ψάρι: μόνο pre/aft, όταν περάσουν οι 6 ώρες */
  return true; }
function ocList(){ var S=B.store; if(!S) return []; var L=(S.raw('bites')||[]).filter(ocWant).map(function(b){ return {id:b.id,ms:B.biteMs(b)}; });
  L.sort(function(a,b){ var A=ocAge(a.ms), Bb=ocAge(b.ms), fa=A<85*DAY, fb=Bb<85*DAY; if(fa!==fb) return fa?-1:1; return fa?Bb-A:A-Bb; }); return L; }
/* το μπλοκ cond από μια ιστορική σειρά (κοινό με το m-tz-repair, tzfix.js) */
function ocBlock(Sr,R,wa,prev,now){ var c={v:2,src:Sr.src,gv:OC_GV,at:now,ll:Sr.ll,wv:'open',waveM:R.raw.open!=null?Math.round(R.raw.open*100)/100:null,waveLoc:wa&&wa.src==='coast'?wa.spot:null,wf:1,
    cloudPct:null,dP3h:R.pre.dP3,tide:R.flat.tide||null,pre:R.pre,aft:R.aft,aftSrc:R.aft?'real':null,
    fix:{at:now,prev:{wave:prev.wave!=null?prev.wave:null,wind:prev.wind!=null?prev.wind:null,press:prev.press!=null?prev.press:null}}};
  if(wa){ c.waveSpot=wa.spot; c.waveOpen=wa.open; c.waveSrc=wa.src; if(wa.alg) c.walg=wa.alg; if(wa.nolocal) c.waveNoLocal=true; if(wa.durQ) c.waveDurQ=wa.durQ; if(wa.breaking!=null) c.waveBreaking=!!wa.breaking; if(wa.depthQ) c.waveDepthQ=wa.depthQ; if(wa.distKm!=null) c.distKm=wa.distKm; }
  return c; }
/* υπολογισμός για συγκεκριμένη στιγμή, χωρίς να γράφει τίποτα → {flat, cond} ή null */
function ocCalc(lat,lon,ms,prev){ return ocSeries(lat,lon,ms).then(function(Sr){ if(!Sr) return null; var R=ocCompute(Sr,ms); return ocSpot(lat,lon,R.raw,Sr,ms).then(function(wa){ var c=ocBlock(Sr,R,wa,prev||{},Date.now()); return {flat:R.flat,cond:c,seaErr:Sr.seaErr}; }); }); }
function ocOne(id){ var S=B.store, b=S&&S.get('bites',id); if(!ocWant(b)) return Promise.resolve(false); var ms=B.biteMs(b);
  return ocSeries(+b.lat,+b.lon,ms).then(function(Sr){ if(!Sr) return false; var R=ocCompute(Sr,ms);
    return ocSpot(+b.lat,+b.lon,R.raw,Sr,ms).then(function(wa){ var cur=S.get('bites',id); if(!ocWant(cur)||B.biteMs(cur)!==ms||cur.lat!==b.lat||cur.lon!==b.lon) return false; var nx=Object.assign({},cur), c0=cur.cond||null, now=Date.now();
      if(c0&&c0.v===2&&c0.src==='fc'){ nx.cond=Object.assign({},c0,{pre:R.pre,aft:R.aft,aftSrc:R.aft?'real':null,gv:OC_GV}); }
      else { var prev={}; CK.forEach(function(k){ if(cur[k]!=null) prev[k]=cur[k]; });
        if(!cur.cond1) nx.cond1=Object.assign({at:now,flat:prev},c0?{cond:c0}:{},cur.hist?{hist:true}:{});   /* οι παλιές τιμές: μία φορά, δεν σβήνονται */
        CK.forEach(function(k){ if(R.flat[k]!=null) nx[k]=R.flat[k]; });
        nx.cond=ocBlock(Sr,R,wa,prev,now);
        nx.cond.fp=fp(nx); nx.hist=true; delete nx.condNeed; }
      /* seaObs (δική σου απάντηση), pbaro/wbaro (μετρήσεις) μένουν όπως είναι: η αντιγραφή κράτησε τα πεδία */
      S.save('bites',nx); return true; }); }).catch(function(){ return false; }); }
/* κλείδωμα ανά λογαριασμό: μία συσκευή τρέχει (εγγραφή kind 'oclock'· λήγει σε 20′). Χωρίς λογαριασμό/χωρίς απάντηση: τρέχει τοπικά. */
function ocDev(){ var d=ls.get('alkyon-dev-id',null); if(!d){ d='d'+Math.random().toString(36).slice(2,10); ls.set('alkyon-dev-id',d); } return d; }
function ocLock(){ var cl=B.cloud, s=null; try{ s=cl&&cl.session&&cl.session(); }catch(e){} if(!s||!s.uid||!cl.rest) return Promise.resolve(true);
  var me=ocDev(), now=Date.now();
  return cl.rest('records?kind=eq.oclock&id=eq.main&select=data&limit=1').then(function(r){ return r&&r.ok?r.json():[]; }).then(function(a){ var d=a&&a[0]&&a[0].data;
    if(d&&d.dev!==me&&now-(+d.t||0)<20*60000) return false;
    return cl.rest('records',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{user_id:s.uid,kind:'oclock',id:'main',data:{dev:me,t:now},deleted:false,updated_at:new Date(now).toISOString()}])})
      .then(function(){ return true; },function(){ return true; }); },function(){ return true; }); }
var ocBusy=false;
function ocRun(max){ if((B.flag&&!B.flag('oldcond'))||ocBusy||navigator.onLine===false||!B.store||!B.biteMs) return Promise.resolve(0); var L=ocList().slice(0,max||OC_BATCH); if(!L.length) return Promise.resolve(0);
  ocBusy=true; return ocLock().then(function(ok){ if(!ok){ ocBusy=false; return 0; } var n=0;
    return L.reduce(function(p,x){ return p.then(function(){ if(navigator.onLine===false) return; return ocOne(x.id).then(function(y){ if(y) n++; return new Promise(function(z){ setTimeout(z,OC_GAP); }); }); }); },Promise.resolve())
      .then(function(){ ocBusy=false; if(n){ try{ B.emit('store','alkyon-bites'); }catch(e){} } if(n&&ocList().length) setTimeout(function(){ ocRun(); },60000); return n; }); },function(){ ocBusy=false; return 0; }); }
setTimeout(function(){ ocRun(); },25000);
try{ window.addEventListener('online',function(){ setTimeout(function(){ ocRun(); },8000); }); }catch(e){}
setInterval(function(){ if(!document.hidden) ocRun(); },30*60000);   /* νέα ψάρια: τα «μετά» όταν περάσουν οι 6 ώρες */
B.oldCond={netErr:netErr,calc:ocCalc,fp:fp,list:ocList,one:ocOne,run:ocRun,compute:ocCompute,lerp:ocLerp,lerpDir:ocLerpDir,want:ocWant,GV:OC_GV};

/* m-wave-1a #2: ΚΟΙΝΗ αξιολόγηση ποιότητας του κύματος ενός ψαριού, για κάθε μελλοντική μάθηση/αξιολόγηση κύματος (καμία δεν το διαβάζει ακόμα):
   'ok' = εκτίμηση ακτής με έκδοση αλγορίθμου · 'potential_cache_conflict' = waveSpot χωρίς walg (1.14.283 ως το m-wave-1a) · 'no_local' = ελλιπή τοπικά δεδομένα ·
   'model' = μόνο μοντέλο (χωρίς πλακίδιο ακτής) · 'none' = χωρίς κύμα. Μόνο το 'ok' επιτρέπεται για αξιολόγηση της εκτίμησης ακτής. */
function waveQ(c){ if(!c||c.waveSpot==null) return 'none'; if(c.waveSrc==='coast'&&!c.walg) return 'potential_cache_conflict'; if(c.waveNoLocal) return 'no_local'; if(c.waveSrc!=='coast') return 'model';
  /* m-wave-1a #3: αβέβαιη τιμή (ελλιπής διάρκεια ανέμου, πιθανή θραύση, βάθος όχι αξιόπιστο) */ if(c.waveDurQ!=='complete'||c.waveBreaking!==false||c.waveDepthQ!=='emodnet') return 'uncertain'; return 'ok'; }
B.condWaveQ=waveQ;
B.condAt=condAt; B.condNow=condNow; B.condFill=condFill; B.condFillPending=fillPending; B.condKeys=CK;
B._condMem=function(){ return mem; }; /* για τα tests */
})();
