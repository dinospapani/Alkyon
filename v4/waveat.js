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
var HOUR=3600000, mem={}, fly={}, MAXM=60;
function num(v){ return typeof v==='number'&&isFinite(v)?v:null; }
function key(lat,lon){ var SC=window.AlkyonSeaCore; return (+lat).toFixed(3)+','+(+lon).toFixed(3)+'|'+((SC&&SC.ALG)||''); }
function prune(){ var ks=Object.keys(mem); if(ks.length<=MAXM) return; ks.sort(function(a,b){ return mem[a].t-mem[b].t; }).slice(0,ks.length-MAXM).forEach(function(k){ delete mem[k]; }); }
function J(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
function hk(ms){ return Math.floor(ms/HOUR)*HOUR; }
function adiff(a,b){ var d=Math.abs(a-b)%360; return d>180?360-d:d; }
function waveDay(lat,lon){ lat=num(lat); lon=num(lon); if(lat==null||lon==null) return Promise.resolve(null);
  var k=key(lat,lon), m=mem[k]; if(m&&Date.now()-m.t<HOUR) return Promise.resolve(m);
  if(fly[k]) return fly[k]; if(navigator.onLine===false) return Promise.resolve(m||null);
  var la=lat.toFixed(3), lo=lon.toFixed(3), SC=window.AlkyonSeaCore;
  var pW=J('https://api.open-meteo.com/v1/forecast?latitude='+la+'&longitude='+lo+'&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&past_hours=24&forecast_days=3&timezone=GMT');
  var pM=J('https://marine-api.open-meteo.com/v1/marine?latitude='+la+'&longitude='+lo+'&hourly=wave_height,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period&past_hours=24&forecast_days=3&timezone=GMT&cell_selection=sea');
  var pC=SC&&SC.cellLoad?SC.cellLoad(lat,lon).catch(function(){ return null; }):Promise.resolve(null);
  fly[k]=Promise.all([pW.catch(function(){ return null; }),pM.catch(function(){ return null; }),pC]).then(function(r){ delete fly[k];
    var w=r[0]&&r[0].hourly, mh=r[1]&&r[1].hourly, cl=r[2]; if(!mh||!mh.time) return null;
    var wind={}; if(w&&w.time) w.time.forEach(function(t,i){ wind[Date.parse(t+'Z')]={sp:num(w.wind_speed_10m[i]),dir:num(w.wind_direction_10m[i])}; });
    var H={}, keys=Object.keys(wind).map(Number).sort(function(a,b){ return a-b; });
    mh.time.forEach(function(t,i){ var ms=Date.parse(t+'Z'), open=num(mh.wave_height&&mh.wave_height[i]); if(open==null) return;
      var wd=wind[ms]||{}, swH=num(mh.swell_wave_height&&mh.swell_wave_height[i]), inp={windKn:wd.sp,windDir:wd.dir,open:open,swH:swH||0,swDir:num(mh.swell_wave_direction&&mh.swell_wave_direction[i]),swPer:num(mh.swell_wave_period&&mh.swell_wave_period[i])||0};
      var o={open:Math.round(open*100)/100,per:num(mh.wave_period&&mh.wave_period[i]),swDir:inp.swDir,src:'model',alg:SC&&SC.ALG};
      /* m-wave-1a: χωρίς άνεμο, διεύθυνση ανέμου ή ύψος swell δεν φτιάχνουμε τοπική εκτίμηση (πριν: άνεμος 0 → «μπουνάτσα» 0 m δίπλα σε 1,6 m ανοιχτά) */
      var lack=wd.sp==null||wd.dir==null||swH==null;
      if(cl&&SC&&!lack){
        /* διάρκεια ανέμου: συνεχόμενες ώρες με περίπου ίδιο άνεμο (±45°, ≥ 50 %), όπως ο Χάρτης· σταματά σε κενό ωρών (m-wave-1a) */
        var D=1, ki=keys.indexOf(ms), j=ki-1; for(;j>=0;j--){ var x=wind[keys[j]]; if(keys[j+1]-keys[j]===HOUR&&x&&x.sp!=null&&x.dir!=null&&x.sp>=Math.max(3,0.5*wd.sp)&&adiff(x.dir,wd.dir)<=45) D++; else break; } inp.dur=D;
        var s=SC.spot(cl,inp), c=SC.conservative(cl,inp,s), r2=function(v){ return Math.round(v*100)/100; };
        o.spot=r2(s.spot); o.lo=r2(s.lo); o.hi=r2(s.hi); o.cons=r2(c); o.spotRaw=r2(s.spotRaw); o.hiRaw=r2(s.hiRaw); o.breaking=!!s.breaking; o.depthQ=s.depthQ; o.src='coast'; o.distKm=Math.round(s.distKm*10)/10;
        /* sea-ask Ε.1 (1.14.288): έκθεση του σημείου (χωρίς ερώτηση): fetch προς τον άνεμο, μέρος του swell που φτάνει, βάθος */
        if(isFinite(s.fetchKm)) o.fetchKm=Math.round(s.fetchKm); if(isFinite(s.depth)) o.depth=Math.round(s.depth*10)/10;
        if(inp.swDir!=null&&SC.swellExpo&&inp.swH>0){ try{ var se=SC.swellExpo(cl,inp.swDir,s.depth,inp.swPer); if(isFinite(se)) o.swExpo=Math.round(Math.min(1,se)*100)/100; }catch(x){} } }
      else { o.spot=o.lo=o.hi=o.cons=o.open; if(cl) o.nolocal=true; }
      o.diff=Math.abs(o.spot-o.open)>0.2; H[ms]=o; });
    var res={t:Date.now(),k:k,lat:lat,lon:lon,coast:!!cl,h:H}; mem[k]=res; prune(); return res; },function(){ delete fly[k]; return null; });
  return fly[k]; }
function pick(m,ms){ if(!m) return null; var o=m.h[hk(ms)]; return o||null; }
function waveAt(lat,lon,ms){ return waveDay(lat,lon).then(function(m){ return pick(m,ms||Date.now()); }); }
function waveNow(lat,lon,ms){ var m=mem[key(lat,lon)]; return m&&Date.now()-m.t<3*HOUR?pick(m,ms||Date.now()):null; }
function fmt(v){ var U=window.AlkyonUnits; return U&&U.wave?U.wave(v):B.num(v,1)+' m'; }
/* μία ή δύο τιμές· full=false → σύντομο («0,3 m · 0,9 ανοιχτά») για στενά κουτάκια */
function waveTxt(w,full){ if(!w) return ''; if(!w.diff) return fmt(w.spot);
  if(full==='short') return fmt(w.spot)+B.T(' εδώ · ',' here · ')+B.num(w.open,1)+' '+B.T('ανοιχτά','offshore'); /* fc-style: σύντομο για την κάρτα (χωρά σε μία γραμμή) */
  return full===false?fmt(w.spot)+' · '+B.num(w.open,1)+' '+B.T('ανοιχτά','offshore'):fmt(w.spot)+B.T(' στο σημείο · ',' at the spot · ')+fmt(w.open)+B.T(' ανοιχτά',' offshore'); }
B.waveDay=waveDay; B.waveAt=waveAt; B.waveNow=waveNow; B.waveTxt=waveTxt; B._waveMem=function(){ return mem; };
})();
