/* Alkyon · r-model (Φάση 1.1, 15/12/2026): ΕΝΑ αντικείμενο «περιοχής» για όλη την εφαρμογή (alkyon-region/2).
   «Περιοχή» = χώρα (ISO-2) και υπο-περιοχή όπου αλλάζει ο νόμος (πολιτεία, κρατίδιο, νομός…). ΔΕΝ είναι η «λεκάνη» του regions.js
   (Μεσόγειος/Ατλαντικός/…, όπου ζει ένα είδος). Νόμοι, μέθοδοι, αριθμοί έκτακτης ανάγκης, είδη και προφίλ διαβάζουν από εδώ·
   κανείς δεν κρατά δικό του πίνακα χωρών.
   Δεδομένα: packs/index.json (κάθε pack με hash, μέγεθος, εξαρτήσεις, ενσωματωμένο ή όχι) → packs/country-<ID>.json (manifest) →
   κομμάτια: pack (packs/region/<ID>.json, πακέτο χώρας), laws (packs/laws2-<ID>.json, ενιαίο σχήμα, laws2.js), zones, species …
   Όλα παράγονται από το tools/build-packs.mjs. Τα ενσωματωμένα (CY, GR, ΕΕ) είναι στην αποθήκη της έκδοσης· τα άλλα ζητούνται με
   ?h=<hash> και ο service worker τα κρατά στην «alkyon-region», που δεν σβήνεται στις αναβαθμίσεις.
   API:
     AlkyonRegion.resolve(lat,lon)  → {id:'CY', iso:'cy', sub:null, basin:'m', known:true} ή null (χωρίς θέση / δεν φορτώθηκε ακόμα η χώρα)
     AlkyonRegion.current(ctx)      → ίδιο + source: σειρά GPS ψαριού (ctx.fish) → έξοδος (ctx.trip ή η ενεργή) → προφίλ/ρύθμιση (AK.country)
     AlkyonRegion.need(id, parts)   → Promise {id, manifest, chain:[manifests με τη σειρά extends], parts:{pack:[…], laws:[…], …}}
     AlkyonRegion.emergency(ctx)    → αριθμοί έκτακτης ανάγκης {call:[…], police, amb, fire, sea:[…], vhf:16, v, source} (συγχρονικό· r-sos)
     AlkyonRegion.guard(rule, now)  → η ενέργεια που εφαρμόζεται (φύλακες νόμων· ο νόμος ποτέ δεν μπλοκάρει την αποθήκευση)
     event 'alkyon-region' (window): όταν αλλάζει η τρέχουσα περιοχή (detail = το αποτέλεσμα του current()).
   Το packs.js (AlkyonPacks) μένει όπως είναι για τις σημερινές οθόνες· το need() με παλιό id περνά σε αυτό (shim). */
(function(root){
'use strict';
var BASE='../packs/', FORMAT_INDEX='alkyon-packs/1', FORMAT_REGION='alkyon-region/2';
var idxP=null, files={};
function AK(){ return root.AK||null; }
function ls(){ var a=AK(); return a&&a.ls?a.ls:null; }
function okNum(x){ return typeof x==='number'&&isFinite(x); }
/* ---------- hash (ίδιο με το build: SHA-256 των bytes UTF-8, 12 πρώτοι χαρακτήρες hex) ---------- */
function sha12(txt){ var c=root.crypto&&root.crypto.subtle; if(!c||!root.TextEncoder) return Promise.resolve(null);
  return c.digest('SHA-256',new root.TextEncoder().encode(txt)).then(function(b){ var u=new Uint8Array(b), s=''; for(var i=0;i<6;i++) s+=('0'+u[i].toString(16)).slice(-2); return s; }).catch(function(){ return null; }); }
/* ---------- index ---------- */
function index(){
  if(!idxP) idxP=fetch(BASE+'index.json').then(function(r){ if(!r.ok) throw new Error('index '+r.status); return r.json(); })
    .then(function(I){ if(!I||I.format!==FORMAT_INDEX||!I.packs) throw new Error('index: μορφή'); prune(I); return I; })
    .catch(function(e){ idxP=null; throw e; });
  return idxP; }
/* παλιά αντίγραφα άλλων χωρών (άλλο hash από το index): σβήνονται */
function prune(I){ try{ if(!root.caches) return; root.caches.open('alkyon-region').then(function(c){ return c.keys().then(function(ks){ ks.forEach(function(rq){
  try{ var u=new URL(rq.url), f=u.pathname.split('/packs/')[1], h=u.searchParams.get('h'), ok=false;
    Object.keys(I.packs).forEach(function(id){ var p=I.packs[id]; if(p.f===f&&p.h===h) ok=true; }); if(!ok) c.delete(rq); }catch(e){} }); }); }).catch(function(){}); }catch(e){} }
/* ένα αρχείο του index, με έλεγχο hash. Ενσωματωμένο: χωρίς ?h (είναι στην αποθήκη της έκδοσης) */
function file(I,id){
  var p=I.packs[id]; if(!p) return Promise.reject(new Error('pack '+id+': δεν υπάρχει στο index'));
  var key=id+'@'+p.h; if(files[key]) return files[key];
  var u=BASE+p.f+(p.embed?'':'?h='+p.h);
  files[key]=fetch(u).then(function(r){ if(!r.ok) throw new Error('pack '+id+': '+r.status); return r.text(); })
    .then(function(t){ return sha12(t).then(function(h){ if(h&&h!==p.h) throw new Error('pack '+id+': hash '+h+' ≠ '+p.h); return JSON.parse(t); }); })
    .catch(function(e){ delete files[key]; throw e; });
  return files[key]; }
/* ---------- χώρα / υπο-περιοχή από θέση ---------- */
function resolve(lat,lon){
  if(lat==null||lon==null||!okNum(+lat)||!okNum(+lon)) return null;
  var A=AK(), iso=A&&A.countryAt?A.countryAt(+lat,+lon):null; if(iso==null) return null;
  var basin=typeof root.regionAt==='function'?root.regionAt(+lat,+lon):null;
  return mk(iso,null,basin); }
function mk(iso,sub,basin){ iso=/^[a-z]{2}$/.test(iso||'')?iso:'';
  var I=lastIdx, ID=iso?(I&&I.countries&&I.countries[iso])||iso.toUpperCase():'';
  return {id:ID,iso:iso||null,sub:sub||null,basin:basin||null,known:!!(I&&ID&&I.packs['country-'+ID])}; }
var lastIdx=null;
/* ---------- τρέχουσα περιοχή: GPS ψαριού → έξοδος → προφίλ/ρύθμιση ---------- */
function pos(o){ return o&&okNum(+o.lat)&&okNum(+o.lon)&&!(o.lat==null||o.lon==null)?{lat:+o.lat,lon:+o.lon}:null; }
function tripPos(t){ if(t) return pos(t)||pos(t.start)||pos(t.pos);
  try{ var A=AK(), tr=A&&A.trip; if(tr&&tr.active&&tr.active()){ var f=tr.fix&&tr.fix(); return pos(f); } }catch(e){} return null; }
function current(ctx){ ctx=ctx||{}; var r=null, src=null, p;
  if((p=pos(ctx.fish))&&(r=resolve(p.lat,p.lon))) src='fish';
  else if((p=tripPos(ctx.trip))&&(r=resolve(p.lat,p.lon))) src='trip';
  else { var A=AK(), c=A&&A.country?A.country():null; r=mk(c&&c!=='xx'?c:'',null,null); src='profile'; }
  r.source=src; if(!ctx.fish&&!ctx.trip) note(r); return r; }
/* event όταν αλλάζει η περιοχή του χρήστη (όχι για ένα παλιό ψάρι) */
function note(r){ var L=ls(), k=r.id+'|'+(r.sub||''), was=L?L.get('alkyon-region-cur',null):null;
  if(was===k) return; if(L) L.set('alkyon-region-cur',k);
  try{ root.dispatchEvent(new root.CustomEvent('alkyon-region',{detail:r})); }catch(e){} }
/* ---------- need: manifest + extends + κομμάτια ---------- */
var LEGACY=null;
function need(id,parts){
  var P=root.AlkyonPacks;
  if(P&&P._map&&(P._map[id]||(P._fallback&&P._fallback[id]))) return P.need([id]).then(function(){ return {id:id,legacy:true}; });   /* shim: παλιό id */
  return index().then(function(I){ lastIdx=I; var ID=String(id||'').toUpperCase(), seen={}, chain=[];
    function man(x){ if(seen[x]) return Promise.resolve(); seen[x]=1;
      return file(I,'country-'+x).then(function(m){ if(m.format!==FORMAT_REGION) throw new Error('country '+x+': μορφή');
        return (m.extends||[]).reduce(function(q,e){ return q.then(function(){ return man(e); }); },Promise.resolve()).then(function(){ chain.push(m); }); }); }
    return man(ID).then(function(){ var want=parts||['pack','laws'], out={};
      var jobs=[]; chain.forEach(function(m){ want.forEach(function(k){ (m.parts&&m.parts[k]||[]).forEach(function(pid){
        jobs.push(file(I,pid).then(function(d){ (out[k]=out[k]||[]).push({from:m.id,id:pid,data:d}); })); }); }); });
      return Promise.all(jobs).then(function(){
        Object.keys(out).forEach(function(k){ out[k].sort(function(a,b){ return idxOf(a.from)-idxOf(b.from); }); });   /* γονείς πρώτα, η χώρα τελευταία */
        function idxOf(x){ for(var i=0;i<chain.length;i++) if(chain[i].id===x) return i; return 99; }
        return {id:ID,manifest:chain[chain.length-1],chain:chain,parts:out}; }); }); }); }
/* ---------- φύλακες νόμων (review-data §1.3) ----------
   hide/forceRelease/mustKill χωρίς επιβεβαίωση → warn · checked > 18 μήνες ή expires στο παρελθόν → info · suppress χωρίς επιβεβαίωση → δεν ισχύει.
   Καμία ενέργεια δεν μπλοκάρει την αποθήκευση ψαριού (δεν υπάρχει τέτοια ενέργεια). */
var STRONG={hide:1,forceRelease:1,mustKill:1}, MONTHS18=18*30.44*864e5;
function day(s){ var t=typeof s==='string'?Date.parse(s.slice(0,10)+'T00:00:00Z'):NaN; return isNaN(t)?null:t; }
function guard(rule,now){ now=now==null?Date.now():+now;
  var a=rule&&rule.action, out={action:a,why:null};
  if(!a) return {action:null,why:'empty'};
  if(a==='suppress'&&rule.verified!==true) return {action:null,why:'unverified-relax'};
  var ck=day(rule.checked), ex=rule.expires?day(rule.expires):null;
  if(ex!=null&&ex<now){ out.action='info'; out.why='expired'; return out; }
  if(ck==null||now-ck>MONTHS18){ out.action='info'; out.why=ck==null?'unchecked':'stale'; return out; }
  if(STRONG[a]&&rule.verified!==true){ out.action='warn'; out.why='unverified'; }
  return out; }
/* ---------- r-sos (Φάση 2.1): αριθμοί έκτακτης ανάγκης (packs/emergency.json, ενσωματωμένο) ----------
   Χώρα με τη σειρά: GPS τώρα (ctx.pos) → τελευταίο σημείο (AK.lastPos) → ρύθμιση/προφίλ (AK.country) → 112.
   Συγχρονικό: το SOS δεν περιμένει δίκτυο. Το αρχείο φορτώνεται νωρίς· η καταχώριση της χώρας κρατιέται και στο ls για την επόμενη φορά. */
var EM=null, emP=null, EMK='alkyon-emergency-last', FALL={call:['112'],v:false};
function emLoad(){ if(EM) return Promise.resolve(EM);
  if(!emP) emP=index().then(function(I){ lastIdx=I; return file(I,'emergency'); }).then(function(d){ if(!d||d.format!=='alkyon-emergency/1'||!d.c) throw new Error('emergency: μορφή'); EM=d; return d; })
    .catch(function(e){ emP=null; throw e; });
  return emP; }
function emOf(iso){ if(!iso) return null; iso=String(iso).toLowerCase();
  if(EM&&EM.c[iso]) return EM.c[iso];
  var L=ls(), last=L?L.get(EMK,null):null; return last&&last.iso===iso?last.e:null; }
function emergency(ctx){ ctx=ctx||{}; var A=AK(), iso=null, src='fallback', p;
  if(ctx.iso&&/^[a-z]{2}$/i.test(ctx.iso)){ iso=String(ctx.iso).toLowerCase(); src='given'; }   /* συγκεκριμένη χώρα (π.χ. ο Οδηγός) */
  if(!iso&&(p=pos(ctx.pos))&&A&&A.countryAt){ iso=A.countryAt(p.lat,p.lon); if(iso) src='gps'; }
  if(!iso){ try{ p=pos(A&&A.lastPos&&A.lastPos()); if(p&&A.countryAt){ iso=A.countryAt(p.lat,p.lon); if(iso) src='last'; } }catch(e){} }
  if(!iso){ var c=A&&A.country?A.country():null; if(c&&c!=='xx'){ iso=c; src='setting'; } }
  var e=emOf(iso), out={iso:iso||null,source:e?src:'fallback',vhf:16,dsc:true};
  if(e){ var L=ls(); if(L&&EM&&EM.c[iso]) L.set(EMK,{iso:iso,e:e}); }
  else e=FALL;
  ['call','police','amb','fire','sea','v','note','src'].forEach(function(k){ if(e[k]!==undefined) out[k]=e[k]; });
  if(!out.call||!out.call.length) out.call=['112'];
  return out; }
root.AlkyonRegion={resolve:resolve,current:current,need:need,guard:guard,emergency:emergency,emergencyLoad:emLoad,index:index,
  _reset:function(){ idxP=null; files={}; lastIdx=null; EM=null; emP=null; }, _sha12:sha12};
/* μόλις φορτωθεί ο πίνακας χωρών ή αλλάξει η ρύθμιση/θέση, ξαναϋπολογίζεται η τρέχουσα περιοχή (μόνο το event, χωρίς δίκτυο) */
try{ root.addEventListener('alkyon-country',function(){ try{ current(); }catch(e){} });
  setTimeout(function(){ emLoad().catch(function(){}); try{ if(root.AlkyonCountry&&root.AlkyonCountry.at) root.AlkyonCountry.at(0,0); }catch(e){} },1500);   /* + ο πίνακας χωρών (country.bin), ώστε το SOS να ξέρει τη χώρα από το GPS χωρίς αναμονή */   /* αριθμοί έκτακτης ανάγκης νωρίς (από την αποθήκη· συμμαζεύει και την «alkyon-region») */   /* index νωρίς (από την αποθήκη· συμμαζεύει την «alkyon-region») */
  var A0=AK(); if(A0&&A0.on) A0.on('store',function(k){ if(k==='alkyon-country'||k==='alkyon-v4-pos'){ try{ current(); }catch(e){} } }); }catch(e){}
})(typeof window!=='undefined'?window:globalThis);
