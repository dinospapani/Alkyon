/* Alkyon · wave-one (1.14.283, Στάδιο Β, Dinos 14/12 19:01/21:57): ΕΝΑ κύμα παντού.
   Πριν: η Πρόγνωση έδειχνε το ανοιχτό μοντέλο (με localWave μόνο στο κύμα ανέμου), ο Χάρτης τη δική του εκτίμηση ακτής (seastate calc)
   → στο ίδιο σημείο «0,9 m» και «0,3 m». Τώρα:
   - «ανοιχτά» (open) = το marine best_match ΤΟΥ ΣΗΜΕΙΟΥ (Open-Meteo), όπως η Πρόγνωση· με κατεύθυνση/περίοδο swell.
   - «στο σημείο» (spot) = η εκτίμηση ακτής του Χάρτη (seastate-core spot: κύμα ανέμου SPM με fetch + swell × έκθεση + όριο βάθους),
     όπου υπάρχουν πλακίδια ακτής (Κύπρος, Ελλάδα). Αλλού spot = open (src 'model').
   - lo/hi: εύρος από ±15 % στον άνεμο· cons = συντηρητική τιμή για όρια (hi, swell ≥ 0,5 × ανοιχτά, ακρωτήριο → ανοιχτά).
   B.waveAt(lat,lon,ms) → Promise({open,spot,lo,hi,cons,src,diff,per,swDir}|null) · B.waveDay(lat,lon) → Promise(cache) · B.waveNow(lat,lon,ms) σύγχρονα από τη μνήμη.
   B.waveTxt(w) → «0,3 m στο σημείο · 0,9 m ανοιχτά» όταν διαφέρουν > 0,2 m, αλλιώς μία τιμή.
   Η διόρθωση κύματος του χρήστη (alkyon-seaobs) ΔΕΝ μπαίνει εδώ (ωμές τιμές)· ο server κρίνει χωρίς αυτήν (απόφαση Dinos 21:57).
   m-wave-1a (κοινό σχέδιο Claude + ChatGPT, Dinos 19/12 22:34):
   - ΚΛΕΙΔΙ ΑΝΑ ΑΚΡΙΒΕΣ ΣΗΜΕΙΟ (3 δεκαδικά ≈ 100 m, ίδιο με το αίτημα στο Open-Meteo) και έκδοση αλγορίθμου. Πριν το κλειδί ήταν 0,02° ενώ τα κελιά ακτής
     είναι 0,01°: το δεύτερο κοντινό σημείο έπαιρνε το κύμα του πρώτου (Πάφος: 1,97 αντί για 1,01 m, ανάλογα με τη σειρά).
   - Ελλιπή δεδομένα ≠ μπουνάτσα: χωρίς άνεμο/διεύθυνση ανέμου ή χωρίς ύψος swell για την ώρα → η τιμή του μοντέλου (src 'model', nolocal:true), ποτέ 0.
   - Διάρκεια ανέμου: σταματά σε κενό ωρών· στην αρχή του ιστορικού μένει το γνωστό κατώτατο όριο (πριν γινόταν 24 h).
   - Νέα πεδία: spotRaw/hiRaw (πριν το όριο θραύσης), breaking, depthQ, nolocal, alg. */
(function(){
'use strict';
var B=window.AK; if(!B) return;
var HOUR=3600000, raw={}, rfly={}, mem={}, fail={}, MAXM=60;
function num(v){ return typeof v==='number'&&isFinite(v)?v:null; }
function at(a,i){ return Array.isArray(a)?num(a[i]):null; } /* m-wave-1a #2: ένα array που λείπει από την απάντηση δεν ρίχνει σφάλμα */
/* m-wave-1a #2 (review ChatGPT 9d9f18f): ΔΥΟ caches. raw = απαντήσεις Open-Meteo με κλειδί το ΑΙΤΗΜΑ (3 δεκαδικά)· mem = αποτέλεσμα με κλειδί
   αίτημα + ΚΕΛΙ ΑΚΤΗΣ (πλακίδιο:k ή «none») + έκδοση αλγορίθμου. Δύο σημεία 18 m απόσταση σε διαφορετικά κελιά δεν μοιράζονται πια αποτέλεσμα. */
function rkey(lat,lon){ return (+lat).toFixed(3)+','+(+lon).toFixed(3); }
function cid(SC,cl){ return cl?cl.t.lat1+'/'+cl.t.lon0+':'+cl.k:'none'; }
/* κελί σύγχρονα (για το waveNow): undefined = δεν ξέρουμε ακόμα (το πλακίδιο δεν έχει φορτώσει) */
function cellSync(SC,lat,lon){ if(!SC||!SC.tkey) return null; var k=SC.tkey(Math.floor(lat),Math.floor(lon)); if(SC.hasTile&&!SC.hasTile(k)) return null; if(!SC.tileAt(lat,lon)) return undefined; return SC.cellAt(lat,lon); }
function mkey(lat,lon,SC,cl){ return rkey(lat,lon)+'|'+cid(SC,cl)+'|'+((SC&&SC.ALG)||''); }
function prune(o){ var ks=Object.keys(o); if(ks.length<=MAXM) return; ks.sort(function(a,b){ return o[a].t-o[b].t; }).slice(0,ks.length-MAXM).forEach(function(k){ delete o[k]; }); }
function J(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
function hk(ms){ return Math.floor(ms/HOUR)*HOUR; }
function adiff(a,b){ var d=Math.abs(a-b)%360; return d>180?360-d:d; }
/* m-wave-1a #5 (review ChatGPT 0e63501):
   - ΟΡΙΖΟΝΤΑΣ: forecast_hours=73 (+ past_hours=24) = ακριβώς 24 ώρες πίσω, η τρέχουσα, 72 μπροστά. Με forecast_days=3 το Open-Meteo έδινε
     408 ώρες (μέτρηση ChatGPT) και η τοπική εκτίμηση έβγαινε και στις +90 h, έξω από τον συμφωνημένο ορίζοντα. Επιπλέον προστασία: H μόνο ως +72 h.
   - ΜΕΡΙΚΗ ΑΠΟΤΥΧΙΑ: αν απέτυχε μόνο ο άνεμος (ή μόνο η θάλασσα), κρατάμε ό,τι ήρθε και ξαναζητάμε ΜΟΝΟ ό,τι έλειψε, με αυξανόμενη αναμονή
     (60″, 2′, 4′ … έως 15′). Πριν, η μερική απάντηση έμενε 1 ώρα στη μνήμη και ο άνεμος δεν ξαναζητιόταν.
   - ΠΛΗΡΗΣ ΑΠΟΤΥΧΙΑ: ίδια αναμονή· το fail[k] λέει στην Πρόγνωση «σφάλμα» (όχι «χωρίς κάλυψη»). */
var FH='&past_hours=24&forecast_hours=73&timezone=GMT', HMAX=72*HOUR;
function backoff(n){ return Math.min(15*60000,60000*Math.pow(2,Math.max(0,n-1))); }
/* m-wave-keep (Μ13.31, κινητό Dinos 30/12: χωρίς σήμα χάνονταν οι πρώτες ~72 ώρες): τα στοιχεία της εκτίμησης ακτής μένουν στο κινητό ανά σημείο, με τη ΔΙΚΗ τους ώρα λήψης (ως 4 σημεία, μόνο πλήρη).
   Διαβάζονται όταν δεν υπάρχουν στη μνήμη. Μετρούν ως 24 ώρες (όσο και η αποθηκευμένη πρόγνωση) ΜΟΝΟ όταν δεν γίνεται νέα λήψη· με σήμα ισχύουν τα όρια που ίσχυαν (1 / 3 ώρες). */
var KEEP='alkyon-v4-wraw', KEEPH=24*HOUR;
function kept(k){ var a=B.ls?B.ls.get(KEEP,[]):[], r=(Array.isArray(a)?a:[]).filter(function(x){ return x&&x.k===k; })[0], n=Date.now(); return r&&typeof r.t==='number'&&r.t<=n+HOUR&&n-r.t<=KEEPH&&r.w&&Array.isArray(r.w.time)&&r.m&&Array.isArray(r.m.time)?{t:r.t,tw:r.tw,tm:r.tm,w:r.w,m:r.m,mll:r.mll||null,partial:false,kept:true}:null; }
/* έχει πραγματικές τιμές ανέμου και κύματος για τις επόμενες ώρες· «{time:[]}» ή όλο κενά δεν είναι πλήρης απάντηση */
function good(r){ if(!r||r.partial||!r.w||!r.m||!Array.isArray(r.w.time)||!Array.isArray(r.m.time)) return false; var n=Date.now()-HOUR, W={}, D={}; r.w.time.forEach(function(t,i){ if(at(r.w.wind_speed_10m,i)!=null&&at(r.w.wind_direction_10m,i)!=null) W[t]=1; }); /* στις ΙΔΙΕΣ ώρες */
  return r.m.time.filter(function(t,i){ if(D[t]||!W[t]||!(Date.parse(t+'Z')>=n)||at(r.m.wave_height,i)==null||at(r.m.swell_wave_height,i)==null) return false; D[t]=1; return true; }).length>=12; }
function dark(k){ return navigator.onLine===false||!!fail[k]; }
function maxAge(k){ return raw[k]&&!raw[k].partial&&dark(k)?KEEPH:3*HOUR; }
/* γράφει ό,τι ισχύει για το σημείο → 'full' γράφτηκε · 'none' δεν χρειάζεται (όχι ακτή) · 'fail' */
function waveKeep(lat,lon){ var k=rkey(lat,lon), SC=window.AlkyonSeaCore; return waveDay(lat,lon).then(function(m){ if(m&&!m.coast&&!(SC&&SC.tileState&&SC.tileState(SC.tkey(Math.floor(lat),Math.floor(lon)))==='error')) return 'none'; var R=raw[k]; if(!m||!good(R)||!B.ls) return 'fail'; var a=B.ls.get(KEEP,[]); a=(Array.isArray(a)?a:[]).filter(function(x){ return x&&x.k!==k; }); a.push({k:k,t:R.t,tw:R.tw,tm:R.tm,w:R.w,m:R.m,mll:R.mll});
    return B.ls.set(KEEP,a.slice(-4))===false?'fail':'full'; }).catch(function(){ return 'fail'; }); }
function getRaw(lat,lon){ var k=rkey(lat,lon), m=raw[k], f=fail[k], now=Date.now();
  if(!m||m.partial){ var kp=kept(k); if(kp) m=raw[k]=kp; }
  if(m&&!m.partial&&now-m.t<HOUR) return Promise.resolve(m);
  if(rfly[k]) return rfly[k]; if(navigator.onLine===false) return Promise.resolve(m||null);
  if(f&&now<f.next) return Promise.resolve(m||null); /* μέσα στην αναμονή: ό,τι έχουμε (μερικό ή τίποτα) */
  /* m-wave-1a #6 (review ChatGPT f355ea2): ΧΩΡΙΣΤΗ ηλικία ανέμου (tw) και θάλασσας (tm). Πριν, σε κάθε μερική επανάληψη το t γινόταν «τώρα» και
     η θάλασσα που κρατιόταν φαινόταν καινούργια (3 h 15′ σε παρατεταμένη διακοπή). Κρατάμε κάθε μέρος μόνο αν είναι < 1 h, και t = το ΠΑΛΙΟΤΕΡΟ. */
  var la=lat.toFixed(3), lo=lon.toFixed(3), keepW=m&&m.w&&now-(m.tw||m.t)<HOUR?m.w:null, keepM=m&&m.m&&now-(m.tm||m.t)<HOUR?m.m:null;
  var pW=keepW?Promise.resolve({hourly:keepW}):J('https://api.open-meteo.com/v1/forecast?latitude='+la+'&longitude='+lo+'&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn'+FH);
  var pM=keepM?Promise.resolve({hourly:keepM,latitude:m.mll&&m.mll[0],longitude:m.mll&&m.mll[1]}):J('https://marine-api.open-meteo.com/v1/marine?latitude='+la+'&longitude='+lo+'&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_direction,swell_wave_period,wind_wave_height,wind_wave_direction,wind_wave_period'+FH+'&cell_selection=sea');
  rfly[k]=Promise.all([pW.catch(function(){ return null; }),pM.catch(function(){ return null; })]).then(function(r){ delete rfly[k];
    var w=r[0]&&r[0].hourly&&Array.isArray(r[0].hourly.time)?r[0].hourly:null, mh=r[1]&&r[1].hourly&&Array.isArray(r[1].hourly.time)?r[1].hourly:null;
    var tn=Date.now(), tw=w?(keepW?(m.tw||m.t):tn):null, tm=mh?(keepM?(m.tm||m.t):tn):null;
    var o={t:Math.min(tw!=null?tw:tn,tm!=null?tm:tn),tw:tw,tm:tm,w:w,m:mh,mll:r[1]&&r[1].latitude!=null?[r[1].latitude,r[1].longitude]:null,partial:!w||!mh};
    if(!good(o)&&good(m)&&Date.now()-m.t<=KEEPH){ var n1=(f?f.n:0)+1; fail[k]={n:n1,next:Date.now()+backoff(n1),what:!w&&!mh?'all':!w?'wind':'sea'}; return m; } /* m-wave-keep: μισή ή καμία απάντηση δεν σβήνει τα πλήρη που έχουμε */
    if(o.partial){ var n=(f?f.n:0)+1; fail[k]={n:n,next:Date.now()+backoff(n),what:!w&&!mh?'all':!w?'wind':'sea'}; } else delete fail[k];
    if(!mh){ if(w){ raw[k]=o; prune(raw); } return null; } raw[k]=o; prune(raw); return o; },function(){ delete rfly[k]; return null; });
  return rfly[k]; }
/* υπολογισμός όλων των ωρών για ΕΝΑ κελί (ή κανένα) από τις ωμές τιμές */
function compute(R,cl,SC){ var w=R.w, mh=R.m, wind={};
  if(w&&Array.isArray(w.time)) w.time.forEach(function(t,i){ wind[Date.parse(t+'Z')]={sp:at(w.wind_speed_10m,i),dir:at(w.wind_direction_10m,i)}; });
  var H={}, keys=Object.keys(wind).map(Number).sort(function(a,b){ return a-b; }), r2=function(v){ return Math.round(v*100)/100; };
  var lim=hk(R.t)+HMAX; /* m-wave-1a #5: τοπική εκτίμηση μόνο ως +72 h από τη λήψη */
  mh.time.forEach(function(t,i){ var ms=Date.parse(t+'Z'), open=at(mh.wave_height,i); if(open==null||ms>lim) return;
    var wd=wind[ms]||{}, swH=at(mh.swell_wave_height,i), inp={windKn:wd.sp,windDir:wd.dir,open:open,swH:swH||0,swDir:at(mh.swell_wave_direction,i),swPer:at(mh.swell_wave_period,i)||0,
      per:at(mh.wave_period,i),wvDir:at(mh.wave_direction,i),wwH:at(mh.wind_wave_height,i),wwDir:at(mh.wind_wave_direction,i),wwPer:at(mh.wind_wave_period,i)}; /* m-coastwave-2: τα μέρη του μοντέλου· αν λείπουν, το spot μένει όπως πριν */
    var o={open:r2(open),per:at(mh.wave_period,i),swDir:inp.swDir,src:'model',alg:SC&&SC.ALG};
    /* χωρίς άνεμο, διεύθυνση ανέμου ή ύψος swell δεν φτιάχνουμε τοπική εκτίμηση (πριν: άνεμος 0 → «μπουνάτσα» 0 m δίπλα σε 1,6 m ανοιχτά) */
    var lack=wd.sp==null||wd.dir==null||swH==null;
    if(cl&&SC&&!lack){
      /* διάρκεια ανέμου: συνεχόμενες ώρες με περίπου ίδιο άνεμο (±45°, ≥ 50 %), όπως ο Χάρτης.
         m-wave-1a #2: ποιότητα διάρκειας. 'complete' = ο άνεμος πραγματικά άλλαξε πριν· 'history_start' = τελείωσε το ιστορικό· 'missing_gap' = λείπει ώρα.
         Όταν ΔΕΝ ξέρουμε πότε άρχισε ο άνεμος: το spot (που φαίνεται) με τη γνωστή διάρκεια, αλλά lo/hi/cons με απεριόριστη διάρκεια (μόνο fetch),
         ώστε ένα κενό στα δεδομένα να μη δίνει ποτέ ευνοϊκότερη ένδειξη (ChatGPT: 1,93 → 0,47 m αφαιρώντας μόνο την t−1 h). */
      var D=1, ki=keys.indexOf(ms), j=ki-1, dq='complete';
      for(;j>=0;j--){ var x=wind[keys[j]]; if(keys[j+1]-keys[j]!==HOUR||!x||x.sp==null||x.dir==null){ dq='missing_gap'; break; } if(x.sp>=Math.max(3,0.5*wd.sp)&&adiff(x.dir,wd.dir)<=45) D++; else break; }
      if(j<0) dq='history_start'; if(ki<0) dq='missing_gap'; if(dq!=='complete'&&D>=24) dq='complete'; /* 24+ συνεχόμενες ώρες: ήδη ανεπτυγμένο */
      inp.dur=D; var s=SC.spot(cl,inp), sC=s;
      if(dq!=='complete'){ var i2=Object.assign({},inp,{dur:Infinity}); sC=SC.spot(cl,i2); }
      var c=SC.conservative(cl,inp,dq!=='complete'?Object.assign({},sC):s);
      o.spot=r2(s.spot); o.lo=r2(Math.min(s.lo,sC.lo)); o.hi=r2(Math.max(s.hi,sC.hi)); o.cons=r2(Math.max(c,sC.hiRaw)); o.spotRaw=r2(s.spotRaw); o.hiRaw=r2(Math.max(s.hiRaw,sC.hiRaw));
      o.breaking=!!(s.breaking||sC.breaking); o.depthQ=s.depthQ; o.src='coast'; o.distKm=Math.round(s.distKm*10)/10; o.dur=D; o.durQ=dq; if(s.byModel) o.byModel=true; if(s.near!=null) o.w2=true; /* m-coast-num: βγήκε με όλα τα μέρη του μοντέλου */
      /* sea-ask Ε.1 (1.14.288): έκθεση του σημείου (χωρίς ερώτηση): fetch προς τον άνεμο, μέρος του swell που φτάνει, βάθος */
      if(isFinite(s.fetchKm)) o.fetchKm=Math.round(s.fetchKm); if(isFinite(s.depth)) o.depth=Math.round(s.depth*10)/10;
      if(inp.swDir!=null&&SC.swellExpo&&inp.swH>0){ try{ var se=SC.swellExpo(cl,inp.swDir,s.depth,inp.swPer); if(isFinite(se)) o.swExpo=Math.round(Math.min(1,se)*100)/100; }catch(x2){} } }
    else { o.spot=o.lo=o.hi=o.cons=o.open; if(cl) o.nolocal=true; }
    o.diff=Math.abs(o.spot-o.open)>0.2; H[ms]=o; });
  return H; }
function waveDay(lat,lon){ lat=num(lat); lon=num(lon); if(lat==null||lon==null) return Promise.resolve(null); var SC=window.AlkyonSeaCore;
  var pC=SC&&SC.cellLoad?SC.cellLoad(lat,lon).catch(function(){ return null; }):Promise.resolve(null);
  return Promise.all([getRaw(lat,lon),pC]).then(function(r){ var R=r[0], cl=r[1]; if(!R||!R.m) return null;
    var k=mkey(lat,lon,SC,cl), m=mem[k]; if(m&&m.rt===R.t&&!!m.partial===!!R.partial) return m;
    /* m-wave-1a #3 (review ChatGPT 99de7c2): ηλικία = του ΑΙΤΗΜΑΤΟΣ (t = rt = πότε ήρθαν τα δεδομένα), όχι του υπολογισμού (ct).
       Πριν, offline, ένα νέο γειτονικό σημείο υπολογιζόταν από δεδομένα 4 ωρών και φαινόταν «φρέσκο». */
    var res={t:R.t,rt:R.t,ct:Date.now(),k:k,lat:lat,lon:lon,coast:!!cl,cell:cid(SC,cl),partial:!!R.partial,h:compute(R,cl,SC)}; mem[k]=res; prune(mem); return res; }); }
function pick(m,ms){ if(!m) return null; var o=m.h[hk(ms)]; return o||null; }
function waveAt(lat,lon,ms){ return waveDay(lat,lon).then(function(m){ return pick(m,ms||Date.now()); }); }
function waveNow(lat,lon,ms,held){ /* held: μόνο η σελίδα της Πρόγνωσης, που γράφει και από πότε είναι· Χάρτης και έξοδος κρατούν το όριο των 3 ωρών */ lat=num(lat); lon=num(lon); if(lat==null||lon==null) return null; var SC=window.AlkyonSeaCore, cl=cellSync(SC,lat,lon); if(cl===undefined) return null;
  var m=mem[mkey(lat,lon,SC,cl)]; return m&&Date.now()-m.rt<(held?maxAge(rkey(lat,lon)):3*HOUR)?pick(m,ms||Date.now()):null; } /* m-wave-1a #3: φρεσκάδα από τον χρόνο λήψης */
/* m-wave-1a #5 (review ChatGPT 0e63501): κατάσταση τοπικής εκτίμησης για ένα σημείο, ώστε η Πρόγνωση να μη μπερδεύει «άγνωστη κάλυψη» με «χωρίς κάλυψη».
   'none' = χωρίς πλακίδιο ή σημείο χωρίς κελί θάλασσας (κρίνει το μοντέλο) · 'loading' = φορτώνει · 'ok' = υπάρχει φρέσκια, πλήρης εκτίμηση ·
   'error' = απέτυχε κάτι (πλακίδιο, άνεμος ή θάλασσα) · 'stale' = έληξε. need = πρέπει να ξαναζητηθεί τώρα (δεν είμαστε μέσα σε αναμονή). */
/* m-wave-tell: η πρόγνωση που ήταν ήδη στο κινητό ως την ώρα maxT, για το ΣΗΜΕΙΟ και την ώρα ms: εισόδους μοντέλου από λήψη ως 3 km μακριά, υπολογισμός στο ίδιο το κελί. Κανένα αίτημα. */
function waveHeld(lat,lon,ms,maxT){ var SC=window.AlkyonSeaCore, cl=cellSync(SC,lat,lon), best=null, bt=0; if(cl===undefined) return null;
  Object.keys(raw).forEach(function(k){ var R=raw[k], p=k.split(','), y=(p[0]-lat)*111.2, x=(p[1]-lon)*111.2*Math.cos(lat*Math.PI/180); var rt=Math.max(R.tw||R.t,R.tm||R.t); /* κριτής κώδικα: η νεότερη από τις δύο λήψεις, όχι η παλιότερη */ if(!R.m||!R.w||rt>maxT||Math.sqrt(x*x+y*y)>3) return; if(!best||rt>bt){ best=R; bt=rt; } });
  if(!best) return null; var o=compute(best,cl,SC)[hk(ms)]; if(!o) return null; var i=(best.m.time||[]).findIndex(function(t){ return Date.parse(t+'Z')===hk(ms); }), j=(best.w.time||[]).findIndex(function(t){ return Date.parse(t+'Z')===hk(ms); }), M=best.m, W=best.w;
  o.rt=bt; o.mll=best.mll; o.inp={windKn:at(W.wind_speed_10m,j),windDir:at(W.wind_direction_10m,j),dur:o.dur||0,open:at(M.wave_height,i),per:at(M.wave_period,i),wvDir:at(M.wave_direction,i),swH:at(M.swell_wave_height,i),swDir:at(M.swell_wave_direction,i),swPer:at(M.swell_wave_period,i)||0,wwH:at(M.wind_wave_height,i),wwDir:at(M.wind_wave_direction,i),wwPer:at(M.wind_wave_period,i)};
  return o; }
/* ως ποια ώρα φτάνει η εκτίμηση που κρατάμε (πέρα από εκεί κρίνει το μοντέλο ανοιχτής θάλασσας, όπως πάντα μετά τις 72 ώρες) και από πότε είναι, όταν είναι παλιά */
function heldOf(lat,lon){ var SC=window.AlkyonSeaCore, cl=cellSync(SC,+lat,+lon), m=cl?mem[mkey(+lat,+lon,SC,cl)]:null; return m&&dark(rkey(+lat,+lon))&&Date.now()-m.rt<KEEPH?m:null; }
B.waveLim=function(lat,lon){ var m=heldOf(lat,lon); return (m?hk(m.rt):Date.now())+HMAX; };
B.waveOld=function(lat,lon){ var m=heldOf(lat,lon); return m&&Date.now()-m.rt>=3*HOUR?m.rt:0; };
B.waveKeep=waveKeep;
function waveCov(lat,lon){ lat=num(lat); lon=num(lon); var SC=window.AlkyonSeaCore; if(lat==null||lon==null||!SC||!SC.tileState) return {st:'none',need:false};
  var k=rkey(lat,lon), f=fail[k], due=!f||Date.now()>=f.next, ts=SC.tileState(SC.tkey(Math.floor(lat),Math.floor(lon)));
  if(ts==='none') return {st:'none',need:false}; if(ts==='error') return {st:'error',need:due,what:'tile'}; if(ts==='loading') return {st:'loading',need:!rfly[k]};
  var cl=SC.cellAt(lat,lon); if(!cl) return {st:'none',need:false}; /* ξηρά ή έξω από τη ζώνη ακτής */
  var m=mem[mkey(lat,lon,SC,cl)];
  if(rfly[k]) return {st:'loading',need:false};
  var hold=m&&!m.partial&&dark(k)&&Date.now()-m.rt<KEEPH; if(hold) return {st:'ok',need:navigator.onLine!==false&&due}; /* m-wave-keep */
  if(f) return {st:'error',need:due,what:f.what};
  if(!m) return {st:'loading',need:true};
  if(Date.now()-m.rt>=3*HOUR) return {st:'stale',need:true};
  return {st:'ok',need:Date.now()-m.rt>=HOUR}; }
function fmt(v){ var U=window.AlkyonUnits; return U&&U.wave?U.wave(v):B.num(v,1)+' m'; }
/* μία ή δύο τιμές· full=false → σύντομο («0,3 m · 0,9 ανοιχτά») για στενά κουτάκια */
function waveTxt(w,full){ if(!w) return ''; if(!w.diff) return fmt(w.spot);
  if(full==='short') return fmt(w.spot)+B.T(' εδώ · ',' here · ')+B.num(w.open,1)+' '+B.T('ανοιχτά','offshore'); /* fc-style: σύντομο για την κάρτα (χωρά σε μία γραμμή) */
  return full===false?fmt(w.spot)+' · '+B.num(w.open,1)+' '+B.T('ανοιχτά','offshore'):fmt(w.spot)+B.T(' στο σημείο · ',' at the spot · ')+fmt(w.open)+B.T(' ανοιχτά',' offshore'); }
/* m-coast-num (Dinos 26/12/2026 11:06 «να φαίνεται η πρόγνωση η δική μας για το κύμα από τώρα»): η δική μας εκτίμηση για ΕΝΑ σημείο, σε μία γραμμή, δίπλα στο κύμα ανοιχτά.
   Μόνο με τον νέο υπολογισμό (w2a, διακόπτης coastw2), μόνο με όλα τα στοιχεία, αλλιώς null = καμία γραμμή. Κρίση: ΠΟΤΕ δεν χαλαρώνει τίποτα· μόνο όταν warn (πάνω από το όριο ενώ τα ανοιχτά όχι) το σκέτο «✓» εκείνης της ώρας γίνεται «!» (waveOwnMsg).
   open = το κύμα ανοιχτά που γράφει η οθόνη, lim = το όριο του χρήστη → {t, warn, v}. */
function waveOwn(lat,lon,ms,open,lim){ var SC=window.AlkyonSeaCore; if(!SC||SC.ALG!=='w2a') return null; var w=waveNow(lat,lon,ms); if(!w||w.src!=='coast'||!w.w2||w.spot==null||w.open==null) return null;
  var T=B.T, v=w.spot, o=open!=null?open:w.open, P=T('Κύμα Alkyon ','Alkyon waves ');
  if((v<0.3&&Math.max(o,w.open)>=1)||(Math.max(o,w.open)>=0.5&&v<0.3*Math.max(o,w.open))) return {t:P+T('ίσως πιο χαμηλό, δεν ξέρουμε πόσο','maybe lower, we cannot say how much'),warn:false,v:null}; /* «0,0 m με 2,3 m ανοιχτά» (25/12): σχεδόν μηδέν δίπλα σε κύμα δεν γράφεται ως αριθμός · m-own-big: ούτε κάτω από το 30 % των ανοιχτών (εκεί έβγαινε συχνότερα επικίνδυνα χαμηλή) */
  var over=lim!=null&&Math.round(v*10)/10>lim&&!(o>lim), n=v<0.3?'< '+fmt(0.3):'≈ '+fmt(v);
  return {t:P+n+' · '+(over?T('δοκιμή, πάνω από το όριό σου','trial, over your limit'):v>o+0.2?T('δοκιμή, πάνω από τα ανοιχτά','trial, above offshore'):T('δοκιμή, ίσως ψηλότερο','trial, may be higher')),warn:over,v:v,n:n,hi:v>o+0.2}; }
/* m-own-big: γιατί δεν υπάρχει αριθμός σε σημείο που είναι μέσα στην περιοχή μας: 'late' (πέρα από 72 h), 'load', 'miss'· null = το σημείο δεν είναι σε κελί ακτής (ή κλειστός διακόπτης) */
function waveOwnWhy(lat,lon,ms){ var SC=window.AlkyonSeaCore; if(!SC||SC.ALG!=='w2a'||!SC.cellAt||!SC.cellAt(lat,lon)) return null; var m=mem[mkey(lat,lon,SC,SC.cellAt(lat,lon))], st=waveCov(lat,lon).st; if(ms>hk(m?m.rt:Date.now())+HMAX) return 'late'; return st==='loading'&&!(typeof navigator!=='undefined'&&navigator.onLine===false)?'load':'miss'; }
/* φορτώνει ό,τι λείπει για το waveOwn· αίτημα καιρού ΜΟΝΟ αν το σημείο είναι σε κελί ακτής (ως ~10 km). Γυρίζει true = ήρθε, false = δεν υπάρχει εκτίμηση εδώ, null = απέτυχε (ξαναδοκιμάζεται σε 1′) */
function waveOwnLoad(lat,lon){ var SC=window.AlkyonSeaCore; if(!SC||SC.ALG!=='w2a'||!SC.cellLoad) return Promise.resolve(false); if(navigator.onLine===false) return Promise.resolve(null);
  return SC.cellLoad(lat,lon).then(function(cl){ return cl?waveDay(lat,lon).then(function(m){ return m&&!m.partial?true:null; }):SC.tileState&&SC.tileState(SC.tkey(Math.floor(lat),Math.floor(lon)))==='error'?null:false; }).catch(function(){ return null; }); }
B.waveOwnMsg=function(){ return B.T('Η εκτίμηση Alkyon περνά το όριό σου','Alkyon estimate is over your limit'); }; B.waveOwn=waveOwn; B.waveOwnWhy=waveOwnWhy; B.waveOwnLoad=waveOwnLoad;
/* m-miss-verdict (Dinos 26/12 14:50, ασφάλεια): όταν λείπει το κύμα ή οι ριπές, η ώρα δεν κρίνεται «μέσα στα όρια». Εδώ μόνο ΤΙ λείπει· το forecast.js (safe, παράθυρα, Δείκτης, server) δεν αλλάζει.
   hs = ώρες πρόγνωσης, lake = λίμνη (εκεί κύμα δεν υπάρχει και δεν λείπει), wv = προαιρετικά το κύμα που ξέρουμε από αλλού (ακτή). span {ms,from,to} = και ώρα που λείπει ολόκληρη ή πρόγνωση που τελειώνει νωρίτερα (ChatGPT P0). Γυρίζει null όταν δεν λείπει τίποτα. */
B.limMiss=function(hs,lake,wv,span){ var ok=function(v){ return typeof v==='number'&&isFinite(v); }, m={wave:false,gust:false}, H=3600000, nx=span?span.from:0; (hs||[]).forEach(function(q){ if(!q) return; if(span){ var t=span.ms(q); if(t>nx) m.hrs=true; nx=Math.max(nx,t+H); } if(!ok(q.gust)) m.gust=true; if(!lake&&!ok(q.wave)&&!(wv&&ok(wv(q)))) m.wave=true; }); if(span&&nx<span.to) m.hrs=true; return m.wave||m.gust||m.hrs?m:null; };
B.limMissWhat=function(m){ return m.hrs?B.T('λείπουν ώρες της πρόγνωσης','forecast hours are missing'):m.wave&&m.gust?B.T('λείπουν το κύμα και οι ριπές','waves and gusts are missing'):m.wave?B.T('λείπει το κύμα','waves are missing'):B.T('λείπουν οι ριπές','gusts are missing'); };
/* m: τι λείπει· act: και τι να κάνεις (κάρτα, Έναρξη, έξοδος) */
B.limMissTxt=function(m,act){ return B.T('Δεν ξέρουμε αν είναι μέσα στα όριά σου: ','We can’t tell if it is within your limits: ')+B.limMissWhat(m)+(act?B.T('. Δες το επίσημο δελτίο','. Check the official forecast'):''); };
/* m-wind-note (Dinos 26/12 14:50): μόνιμη συμβουλή δίπλα στο «μέσα στα όριά σου». Δεν αλλάζει αριθμό, κρίση, χρώμα, Δείκτη ή ειδοποίηση. Διακόπτης windnote.
   B.windNote(πριν, μετά) → η ΙΔΙΑ πρόταση, όλη πατιέται· null = κλειστό. Το πάτημα πιάνεται από το document, ώστε να δουλεύει και στο αντίγραφο της Ανάλυσης. */
B.windNoteTxt=function(){ return B.T('κράτα περιθώριο στον άνεμο ›','leave a margin for wind ›'); };
B.windNote=function(pre,post,act){ if(act===false||(B.flag&&!B.flag('windnote'))) return null; var h=B.h; return h('span',{class:'wnote',role:'button',tabindex:'0','aria-haspopup':'dialog',data:{wn:'1'}},h('span',{text:pre+(act?'. ':', ')}),h('b',{class:'wnb',text:act||B.windNoteTxt()}),post?h('span',{text:post}):null); };
/* m-near-lim (Dinos 26/12 14:50, τρίτο της Ε8.42): «! Κοντά στο όριό σου» πάνω από το 80 % του ορίου, ίδιος κανόνας με τον Χάρτη (wxtop level). Μόνο εμφάνιση: safe, παράθυρα, Δείκτης, ειδοποιήσεις δεν αλλάζουν. Διακόπτης nearlim.
   hs = ώρες ΜΕΣΑ στα όρια, lim(q) = τα όρια εκείνης της ώρας (νύχτα, άλλο σκάφος), lake, wv(q) = κύμα που δείχνει η οθόνη. Σύγκριση πριν από τη στρογγυλοποίηση. → το πιο κοντινό στο όριο {k,v,lim,q} ή null. */
B.limNear=function(hs,lim,lake,wv,only){ /* only: 'wave' = μόνο κύμα, 'wind' = μόνο άνεμος και ριπές· χωρίς αυτό όλα, όπως πριν */ if(B.flag&&!B.flag('nearlim')) return null; var best=null, r=0.8, ok=function(v){ return typeof v==='number'&&isFinite(v); };
  (hs||[]).forEach(function(q){ var L=q&&lim(q); if(!L) return; var wq=lake?null:wv?wv(q):q.wave, wo=!!(wq&&typeof wq==='object'); [['wind',q.wind,L.wind],['gust',q.gust,L.gust],['wave',wo?wq.v:wq,L.wave,wo&&wq.off]].forEach(function(x){ if(only&&(x[0]==='wave')!==(only==='wave')) return; if(!ok(x[1])||!(x[2]>0)) return; var p=x[1]/x[2]; if(p>r+1e-9){ r=p; best={k:x[0],v:x[1],lim:x[2],q:q}; if(x[3]) best.off=true; } }); }); return best; };
/* σκάφος: περνά και από τα ανοιχτά, άρα μετρά το μεγαλύτερο από «στο σημείο» και «ανοιχτά» (όπως κρίνονται και τα όρια) → {v,off} */
B.nearWv=function(v,o,boat){ return boat&&typeof o==='number'&&isFinite(o)&&!(typeof v==='number'&&v>=o)?{v:o,off:typeof v==='number'}:{v:v,off:false}; };
B.limNearTxt=function(n){ var T=B.T, U=window.AlkyonUnits||{}, nm={wind:T('άνεμος ','wind '),gust:T('ριπές ','gusts '),wave:n.off?T('κύμα ανοιχτά ','open-sea waves '):T('κύμα ','waves ')}[n.k], f=function(v){ if(n.k==='wave') return U.wave?U.wave(v):B.num(v,1)+' m'; return U.windP?U.windP(v).join(' '):Math.round(v)+' kn'; }, a=f(n.v), b=f(n.lim), un=b.replace(/^[^ ]+/,'');
  return T('Κοντά στο όριό σου (','Close to your limit (')+nm+(a===b?a+T(', σχεδόν στο όριο',', almost at the limit'):(un&&a.slice(-un.length)===un?a.slice(0,-un.length):a)+T(', όριο ',', limit ')+b)+')'; };
B.limNearAct=function(n){ return n.k==='wave'?false:B.T('Ίσως φυσήξει δυνατότερα ›','It may blow stronger ›'); }; /* κύμα → false: η συμβουλή για τον άνεμο δεν μπαίνει δίπλα σε κύμα (κριτική 26/12) */
B.windNoteSheet=function(){ var T=B.T,h=B.h, P=function(t){ return h('p',{class:'wnp',text:t}); }; return B.sheet({stack:true,cls:'wnsheet',title:T('Κράτα περιθώριο στον άνεμο','Leave a margin for wind'),body:h('div',null,
  P(T('Ο άνεμος μπορεί να βγει δυνατότερος από την πρόγνωση. Και με «✓» μπορεί να περάσει το όριό σου.','The wind can turn out stronger than forecast. Even with “✓” it can go over your limit.')),
  P(T('Αν η πρόγνωση είναι κοντά στο όριό σου, διάλεξε πιο ήρεμη ώρα ή ανέβαλε την έξοδο. Αν δυναμώνει, γύρνα νωρίς. Κοίτα και τις ριπές, και το επίσημο δελτίο.','If the forecast is close to your limit, pick a calmer time or put the trip off. If it picks up, head back early. Check the gusts too, and the official forecast.')),
  P(T('Τι μετρήσαμε: 9 αεροδρόμια Κύπρου και Ελλάδας, Οκτώβριο–Δεκέμβριο 2026, με όριο 14 kn (ριπές 24). Από τις μέρες που η πρόγνωση για αύριο έλεγε «μέσα», 1 στις 6 το πέρασε έστω για λίγο: περίπου 4 στις 10 όταν η πρόγνωση ήταν κοντά στο όριο (πάνω από το 80 %), περίπου 1 στις 11 όταν ήταν πιο χαμηλά. Στις μισές περίπου από αυτές έφτασε τα 17 kn ή παραπάνω. Με άλλο όριο οι αριθμοί αλλάζουν.','What we measured: 9 airports in Cyprus and Greece, October–December 2026, with a 14 kn limit (gusts 24). Of the days when the forecast for tomorrow said “within”, 1 in 6 went over it, at least briefly: about 4 in 10 when the forecast was close to the limit (above 80%), about 1 in 11 when it was lower. On about half of those it reached 17 kn or more. With another limit the numbers change.')),
  P(T('Για τη θάλασσα και για άλλες χώρες δεν το έχουμε μετρήσει.','We have not measured this at sea or in other countries.')))}); };
if(typeof document!=='undefined'&&document.addEventListener){ var wnHit=function(e){ var t=e.target&&e.target.closest?e.target.closest('[data-wn]'):null; if(!t||(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')) return; e.preventDefault(); e.stopPropagation(); if(e.repeat||document.querySelector('.sheet.on.wnsheet, .sheet.on .wnsheet')) return; B.windNoteSheet(); };
  document.addEventListener('click',wnHit,true); document.addEventListener('keydown',wnHit,true); }
B.waveDay=waveDay; B.waveHeld=waveHeld; B.waveAt=waveAt; B.waveNow=waveNow; B.waveCov=waveCov; B._waveFail=function(){ return fail; }; B.waveTxt=waveTxt; B._waveMem=function(){ return mem; }; B._waveRaw=function(){ return raw; }; /* για τα tests */
})();
