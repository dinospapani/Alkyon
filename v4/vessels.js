/* Alkyon · m-fishctx-data (19/12/2026): πολλά σκάφη ως εγγραφές kind 'vessels' (συμβόλαιο Σ3–Σ9). Καμία οθόνη δεν αλλάζει εδώ.
   - Κάθε σκάφος μία εγγραφή, με tombstone στη διαγραφή· ΟΧΙ μέσα στο blob ρυθμίσεων (παλιό κινητό θα τα έσβηνε).
   - Μετάβαση Σ7: από alkyon-boat / alkyon-limits γίνεται το σκάφος 'v_legacy' (★), ίδιο id σε όλες τις συσκευές· τρέχει όσες φορές χρειαστεί χωρίς να διπλασιάζει.
   - Διπλή εγγραφή Σ4/Σ5: το ★ καθρεφτίζεται στα alkyon-boat.boat (name, model, len), alkyon-limits (wind, gust, wave) και alkyon-smart.cruise,
     που διαβάζουν σήμερα η Πρόγνωση, οι ειδοποιήσεις, ο server και τα ρολόγια.
   - Αλλαγή αυτών των κλειδιών ΣΕ ΑΥΤΟ το κινητό (σημερινές οθόνες Όρια/Σκάφος) περνά αυτούσια στο ★ (fromLocal).
     Αλλαγή που ήρθε από ΠΑΛΙΟ κινητό (ρυθμίσεις του server) περνά στο ★, αλλά τα όρια ΜΟΝΟ αν είναι αυστηρότερα (afterSync).
   - Σ6 στο syncmerge: σε σύγκρουση του ίδιου σκάφους κερδίζει το μικρότερο wind/gust/wave. */
(function(){
'use strict';
var B=window.AK, ls=B.ls;
var K='vessels', LID='v_legacy', MIR='alkyon-vessels-mir', LIMD={wind:14,wave:0.9,gust:24}, LIMK=['wind','gust','wave'];
var KINDV=['boat','rib','kayak','float','shore'];
function S(){ return B.store; }
function alive(){ try{ return S().raw(K).filter(function(v){ return v&&v.id&&!v.deleted; }); }catch(e){ return []; } }
function dead(id){ try{ return S().tombs().some(function(t){ return t.k===K&&t.id===id; }); }catch(e){ return false; } }
function num(v){ v=+v; return isFinite(v)?v:null; }
function limOf(o){ var L={}; LIMK.forEach(function(k){ var v=o&&num(o[k]); L[k]=v!=null&&v>=0?v:LIMD[k]; }); if(o&&o.swellT10!=null&&num(o.swellT10)!=null) L.swellT10=num(o.swellT10); return L; }
function minLim(a,b){ var o=Object.assign({},b||{},a||{}); LIMK.forEach(function(k){ var x=a&&num(a[k]), y=b&&num(b[k]); o[k]=x!=null&&y!=null?Math.min(x,y):(x!=null?x:y); }); return o; }
function norm(v){ var o=Object.assign({},v); o.kind=KINDV.indexOf(o.kind)>=0?o.kind:'boat'; o.name=String(o.name||'').slice(0,40); o.limits=limOf(o.limits);
  ['len','draft','keel','cruise'].forEach(function(k){ if(o[k]!=null&&num(o[k])==null) delete o[k]; }); o.main=!!o.main; return o; }
function list(){ return alive().slice().sort(function(a,b){ return (b.main?1:0)-(a.main?1:0)||String(a.name).localeCompare(String(b.name)); }); }
function get(id){ return alive().filter(function(v){ return v.id===id; })[0]||null; }
function main(){ var a=alive(), m=a.filter(function(v){ return v.main; }).sort(function(x,y){ return (+y._u||0)-(+x._u||0); })[0]; return m||a[0]||null; }
function put(v){ if(!v) return null; var n=norm(v), was=n.id?get(n.id):null;
  if(n.main) alive().forEach(function(o){ if(o.main&&o.id!==n.id) S().save(K,Object.assign({},o,{main:false})); });
  var id=S().save(K,n); if(!id) return null; if(n.main||(was&&was.main)) mirrorMain(); return id; }
function del(id){ var v=get(id); if(!v) return false; S().remove(K,id);
  if(v.main){ var n=alive()[0]; if(n) S().save(K,Object.assign({},n,{main:true})); } mirrorMain(); return true; }
/* Σ8: αντίγραφο του σκάφους μέσα στην έξοδο (μετονομασία/αλλαγή/διαγραφή αργότερα δεν αλλάζει την έξοδο) */
function snapOf(id){ var v=id?get(id):main(); if(!v) return null; var L=limOf(v.limits); return {id:v.id,kind:v.kind,name:v.name||'',len:v.len!=null?v.len:null,limits:{wind:L.wind,gust:L.gust,wave:L.wave},rev:+v._u||0}; }
/* απόφαση 08:32: ποιο σκάφος ισχύει τη στιγμή t — ενεργή έξοδος → προγραμματισμένη έξοδος που συμπίπτει → ★ */
function forTime(t){ t=+t||Date.now();
  try{ var s=ls.get('alkyon-safe',null); if(s&&s.active&&(+s.start||0)<=t+60000){ if(s.vesselId&&get(s.vesselId)) return get(s.vesselId); } }catch(e){}
  try{ var P=ls.get('alkyon-v4-plans',[])||[]; for(var i=0;i<P.length;i++){ var p=P[i]; if(p&&p.vesselId&&p.dep&&t>=+p.dep&&t<=+p.dep+(+p.dur||4)*3600e3&&get(p.vesselId)) return get(p.vesselId); } }catch(e){}
  return main(); }

/* ---------- καθρέφτης ★ ↔ παλιά κλειδιά ---------- */
function legacy(){ var b=ls.get('alkyon-boat',null), L=ls.get('alkyon-limits',null), sm=ls.get('alkyon-smart',null), bb=b&&b.boat&&typeof b.boat==='object'?b.boat:{};
  return {name:bb.name!=null?String(bb.name):'',model:bb.model!=null?String(bb.model):'',len:num(bb.len),cruise:sm&&num(sm.cruise)!=null&&+sm.cruise>0?+sm.cruise:null,
    wind:L&&num(L.wind)!=null?+L.wind:null,gust:L&&num(L.gust)!=null?+L.gust:null,wave:L&&num(L.wave)!=null?+L.wave:null,hasBoat:!!(b&&b.boat&&(bb.name||bb.len||bb.model)),hasLim:!!(L&&typeof L==='object')}; }
function sig(o){ return JSON.stringify([o.name||'',o.model||'',o.len==null?null:+o.len,o.cruise==null?null:+o.cruise,o.wind==null?null:+o.wind,o.gust==null?null:+o.gust,o.wave==null?null:+o.wave]); }
function ofVessel(v){ var L=limOf(v.limits); return {name:v.name||'',model:v.model||'',len:v.len!=null?+v.len:null,cruise:v.cruise!=null?+v.cruise:null,wind:L.wind,gust:L.gust,wave:L.wave}; }
/* γράφει το ★ στα παλιά κλειδιά, ΜΟΝΟ αν διαφέρουν (αλλιώς θα ανέβαιναν άσκοπα οι ρυθμίσεις) */
var mirroring=false;
function mirrorMain(){ var m=main(); if(!m&&!mirroring) return holdSync(); if(!m||mirroring) return false; var w=ofVessel(m), cur=legacy(), ch=false, limCh=false; mirroring=true;
  /* m-fishctx-start α: όσο τρέχει έξοδος με στιγμιότυπο, το alkyon-limits κρατά τα όρια ΤΗΣ ΕΞΟΔΟΥ (όχι του ★)· ό,τι κι αν αλλάξει στο ★ ή από άλλη συσκευή, η έξοδος δεν χαλαρώνει */
  try{ var tl=tripLimits(); if(tl){ w.wind=tl.wind; w.gust=tl.gust; w.wave=tl.wave; } }catch(e){}
  try{
    /* η κάρτα «Ακτή» (kind shore) δεν έχει σκάφος: δεν γράφει στο alkyon-boat */
    if(m.kind!=='shore'&&(w.name!==cur.name||w.model!==cur.model||w.len!==cur.len)){ var b=ls.get('alkyon-boat',null); if(!b||typeof b!=='object') b={}; b.boat=Object.assign({},b.boat||{});
      if(w.name) b.boat.name=w.name; else delete b.boat.name; if(w.model) b.boat.model=w.model; else delete b.boat.model; if(w.len!=null) b.boat.len=w.len; else delete b.boat.len; ls.set('alkyon-boat',b); ch=true; }
    if(w.wind!==cur.wind||w.gust!==cur.gust||w.wave!==cur.wave){ var L=ls.get('alkyon-limits',null); L=Object.assign({},L&&typeof L==='object'?L:{},{wind:w.wind,gust:w.gust,wave:w.wave}); ls.set('alkyon-limits',L); ch=true; limCh=true; }
    if(w.cruise!=null&&w.cruise!==cur.cruise){ var sm=ls.get('alkyon-smart',{}); if(!sm||typeof sm!=='object'||Array.isArray(sm)) sm={}; sm.cruise=w.cruise; ls.set('alkyon-smart',sm); ch=true; }
    ls.set(MIR,sig(legacy()));
  }finally{ mirroring=false; }
  if(limCh){ try{ window.dispatchEvent(new Event('alkyon-limits')); }catch(e){} }
  if(ch){ try{ B.emit('store','alkyon-limits'); }catch(e){} }
  return ch; }
/* ---------- m-start-noboat (28/12/2026): έξοδος ΧΩΡΙΣ κανένα σκάφος στον λογαριασμό ----------
   Χωρίς ★ δεν υπάρχει εγγραφή που να κρατά τα κανονικά όρια, άρα πριν γραφτούν στο alkyon-limits τα όρια της εξόδου σώζεται εδώ ό,τι υπήρχε (ή «δεν υπήρχε»).
   HOLD={id εξόδου, had:0|1, old, tmp:[άνεμος,ριπές,κύμα]}, μόνο σε αυτό το κινητό (όχι στο SETS του store.js, όχι στο αντίγραφο). Όσο υπάρχει: κανένα σκάφος από το alkyon-limits,
   και ό,τι ανεβαίνει είναι τα κανονικά όρια, ποτέ της εξόδου. Σειρά γραφής: πρώτα το HOLD, μετά τα όρια· στο τέλος πρώτα τα όρια, μετά σβήνει το HOLD. */
var HOLD='alkyon-limits-hold';
function holdGet(){ var x=ls.get(HOLD,null); return x&&typeof x==='object'&&Array.isArray(x.tmp)&&x.tmp.length===3&&x.tmp.every(function(v){ return typeof v==='number'&&isFinite(v); })&&(x.had===0||(x.had===1&&!!x.old&&typeof x.old==='object'))?x:null; }
function holdDel(){ try{ localStorage.removeItem(ls.key?ls.key(HOLD):HOLD); }catch(e){} }
function trio(L){ return LIMK.map(function(k){ var v=L&&L[k]!=null?num(L[k]):null; return v==null?null:v; }); }
function same3(a,b){ return JSON.stringify(a)===JSON.stringify(b); }
function limNow(){ var L=ls.get('alkyon-limits',null); return L&&typeof L==='object'&&!Array.isArray(L)?L:null; }
function limEv(){ try{ window.dispatchEvent(new Event('alkyon-limits')); }catch(e){} try{ B.emit('store','alkyon-limits'); }catch(e){} }
/* γραφή που επαληθεύεται με ανάγνωση: με γεμάτη μνήμη το ls.set αποτυγχάνει χωρίς σφάλμα */
function putOk(k,v){ try{ ls.set(k,v); return JSON.stringify(ls.get(k,null))===JSON.stringify(v); }catch(e){ return false; } }
var holdMsg='';
function holdFull(id){ if(holdMsg===id) return; holdMsg=id; try{ if(B.toast) B.toast(B.T('⚠ Η μνήμη του κινητού είναι γεμάτη: τα όρια αυτής της εξόδου δεν αποθηκεύτηκαν σωστά. Ελευθέρωσε χώρο.','⚠ Phone storage is full: this trip’s limits were not saved properly. Free some space.'),9000); }catch(e){} }
/* ολοκληρώνει ό,τι έμεινε στη μέση: γραφή που κόπηκε → ξαναγράφεται· αλλαγή του χρήστη που κόπηκε → εφαρμόζεται */
function holdSync(){ var H=holdGet(), s=ls.get('alkyon-safe',null)||{}, g=trio(limNow()); return H&&tripSnap()&&H.id===(s.id||'')&&limNow()&&!same3(g,H.tmp)&&!same3(g,H.from)?holdAbsorb():holdWrite(); }
/* όρια της εξόδου → alkyon-limits. Έξοδος χωρίς δικά της όρια (π.χ. από ρολόι) → επιστρέφουν τα κανονικά.
   Αν κάτι δεν χωρέσει, μένουν όλα όπως ήταν, ο χρήστης το βλέπει, και ξαναδοκιμάζει σε κάθε αλλαγή της εξόδου. Οι συναγερμοί καιρού της εξόδου διαβάζουν και το στιγμιότυπο (sea-tools.js wxLims). */
function holdWrite(){ var sn=tripSnap(); if(!sn) return holdEnd(); var s=ls.get('alkyon-safe',null)||{}, was=holdGet(), H=was, cur=limNow(), w=trio(tripLimits());
  if(!H) H={had:cur?1:0,old:cur}; if(was&&H.id===(s.id||'')&&same3(H.tmp,w)&&same3(trio(cur),w)){ if(H.from){ delete H.from; putOk(HOLD,H); } return false; }
  H={id:s.id||'',had:H.had,old:H.old||null,tmp:w,from:trio(cur)}; /* from: ό,τι έγραφε το κλειδί πριν· αν κοπεί ανάμεσα στις δύο γραφές, το άνοιγμα ξέρει ότι δεν είναι αλλαγή του χρήστη */ var ok=putOk(HOLD,H);
  if(ok&&!putOk('alkyon-limits',Object.assign({},H.old||{},{wind:w[0],gust:w[1],wave:w[2]}))){ ok=false; if(was) putOk(HOLD,was); else holdDel(); }
  if(!ok){ holdFull(s.id); return false; }
  if(!holdGet()||!tripSnap()){ if(H.had&&H.old) putOk('alkyon-limits',H.old); else try{ localStorage.removeItem('alkyon-limits'); }catch(e){} return false; }   /* έκλεισε στο μεταξύ από άλλο παράθυρο */
  delete H.from; putOk(HOLD,H);   /* η γραφή ολοκληρώθηκε */
  limEv(); return true; }
/* τέλος: με σκάφος που μπήκε στο μεταξύ ισχύουν τα δικά του· αλλιώς ό,τι υπήρχε, ή τίποτα. Το HOLD σβήνει μόνο αφού επαληθευτεί η επιστροφή */
function holdEnd(){ var H=holdGet(), m; if(!H) return false; m=main();
  if(m){ var ch=mirrorMain(); if(same3(trio(limNow()),trio(limOf(m.limits)))) holdDel(); return ch; }
  if(H.had&&H.old){ if(!putOk('alkyon-limits',H.old)) return false; } else { try{ localStorage.removeItem('alkyon-limits'); }catch(e){} if(limNow()) return false; }
  holdDel(); limEv(); return true; }
/* τιμή που ήρθε από τον λογαριασμό ή από αντίγραφο όσο τρέχει η έξοδος: πάει στα κανονικά όρια, η έξοδος δεν αλλάζει.
   false = δεν κρατιέται τίποτα, γράψε κανονικά · true = αποθηκεύτηκε εδώ. Δεν χώρεσε → σφάλμα, ώστε ο συγχρονισμός να ξαναδοκιμάσει και να μη γράψει πάνω στην έξοδο */
function heldLimits(v){ var H=main()?null:holdGet(); if(!H||!v||typeof v!=='object') return false; H.had=1; H.old=Object.assign({},v); if(!putOk(HOLD,H)) throw new Error('hold-full'); return true; }
/* ο χρήστης άλλαξε το alkyon-limits μέσα στην έξοδο: αυστηρότερο ισχύει αμέσως, χαλαρότερο μετά την έξοδο.
   Σειρά: πρώτα η πρόθεση (κανονικά όρια στο HOLD), μετά το στιγμιότυπο, μετά το alkyon-limits· αν κοπεί στη μέση, το άνοιγμα το ολοκληρώνει */
function holdAbsorb(){ var H=holdGet(), cur=limNow(), g=trio(cur), t=H.tmp, ch=false, later=false, tight={}, old;
  if(!cur||same3(g,t)) return holdWrite();
  { old=Object.assign({},H.had&&H.old?H.old:LIMD); LIMK.forEach(function(k,i){ if(g[i]==null||g[i]===t[i]) return; ch=true; if(g[i]<t[i]){ tight[k]=g[i]; old[k]=Math.min(num(old[k])==null?g[i]:num(old[k]),g[i]); } else { old[k]=g[i]; later=true; } });
    if(ch){ if(old.gust<old.wind) old.wind=old.gust; /* ποτέ προς το χαλαρότερο */ H.had=1; H.old=old; } }
  if(!putOk(HOLD,H)) holdFull(H.id);   /* δεν χώρεσε η πρόθεση για μετά· το αυστηρότερο ισχύει έτσι κι αλλιώς τώρα */
  else if(later) laterMsg();
  if(Object.keys(tight).length){ snapTighten(tight); var n=limOf((tripSnap()||{}).limits); if(LIMK.some(function(k){ return tight[k]!=null&&n[k]>tight[k]; })){ holdFull(H.id); return true; } }   /* δεν γράφτηκε το στιγμιότυπο: το alkyon-limits μένει στο αυστηρότερο που έβαλε, και ξαναδοκιμάζει */
  holdWrite(); return true; }
/* κανονικά όρια έξω από την έξοδο: του ★, αλλιώς τα γενικά του χρήστη, αλλιώς τα αρχικά */
function baseLimits(){ var m=main(), L; if(m) return limOf(m.limits); L=blobLimits(limNow()); return limOf(L||{}); }
/* Σ7: μετάβαση — σταθερό id, μία φορά ανά λογαριασμό (όσες φορές κι αν τρέξει) */
function migrate(){ try{
  if(holdGet()) return null;   /* m-start-noboat: το alkyon-limits κρατά προσωρινά όρια εξόδου· δεν γίνεται ποτέ σκάφος από αυτά */
  if(alive().length||dead(LID)) return null;
  if(B.cloud&&B.cloud.wiped&&B.cloud.wiped()) return null;   /* m-signout-safe: μόλις σβήστηκαν τα δεδομένα από το κινητό· το σκάφος έρχεται από τον λογαριασμό */
  var g=legacy(); if(!g.hasBoat&&!g.hasLim) return null;
  var fp=null; try{ fp=ls.raw?ls.raw('alkyon-fprof'):localStorage.getItem('alkyon-fprof'); if(fp&&fp.charAt(0)==='"') fp=JSON.parse(fp); }catch(e){ fp=null; }
  var kind=g.hasBoat||fp==='boat'||!fp?'boat':'shore';
  var v={id:LID,kind:kind,name:g.name||'',model:g.model||'',len:g.len,draft:null,cruise:g.cruise,home:null,limits:{wind:g.wind!=null?g.wind:LIMD.wind,gust:g.gust!=null?g.gust:LIMD.gust,wave:g.wave!=null?g.wave:LIMD.wave},main:true};
  if(v.len==null) delete v.len; if(v.cruise==null) delete v.cruise;
  var id=S().save(K,v); ls.set(MIR,sig(legacy())); return id; }catch(e){ return null; } }
/* αλλαγή των παλιών κλειδιών σε ΑΥΤΟ το κινητό → ★ (όπως είναι, και πιο χαλαρά όρια: το επέλεξε ο χρήστης εδώ) */
function fromLocal(){ return absorb(false); }
/* μετά τον συγχρονισμό: ό,τι άλλαξε στα παλιά κλειδιά ήρθε από άλλο (παλιό) κινητό → όρια ΜΟΝΟ αυστηρότερα (Σ4/Σ6), τα άλλα όπως ήρθαν */
function afterSync(){ var m=!!migrate(), r=absorb(true); /* m-fishctx-start α: σε έξοδο, ό,τι αυστηρότερο ήρθε για το σκάφος της περνά στα όρια της εξόδου αμέσως */ try{ if(tripSnap()) mirrorMain(); }catch(e){} return r||m; }   /* true = άλλαξε κάτι που πρέπει να ανέβει (ο store προγραμματίζει συγχρονισμό) */
function absorb(strict){ if(mirroring) return false; try{
  var m=main(); if(!m){ if(holdGet()) return holdSync(); /* ό,τι έρχεται από συγχρονισμό ή αντίγραφο περνά από το heldLimits, δεν γράφεται εδώ */ migrate(); return false; }
  var g=legacy(), s=sig(g), last=ls.get(MIR,null);
  if(last===s) return false;
  if(last==null){ ls.set(MIR,s); return false; }   /* πρώτη φορά σε αυτό το κινητό: ό,τι υπάρχει ήδη είναι συνεπές με τη μετάβαση */
  var w=ofVessel(m), nv=Object.assign({},m), ch=false;
  if(g.hasBoat&&m.kind!=='shore'){ if(g.name!==w.name){ nv.name=g.name; ch=true; } if(g.model!==w.model){ nv.model=g.model; ch=true; } if(g.len!==w.len){ if(g.len==null) delete nv.len; else nv.len=g.len; ch=true; } }
  if(g.cruise!=null&&g.cruise!==w.cruise){ nv.cruise=g.cruise; ch=true; }
  var GL={wind:g.wind,gust:g.gust,wave:g.wave}, NL=limOf(m.limits);
  /* m-fishctx-start α: έξοδος με στιγμιότυπο → τα παλιά κλειδιά δείχνουν τα όρια της εξόδου. Αλλαγή από αυτό το κινητό: αυστηρότερο → στην έξοδο (και στο σκάφος της)· πιο χαλαρό → μετά την έξοδο.
     Ό,τι ήρθε από συγχρονισμό (strict) δεν αγγίζει την έξοδο ούτε περνά τα όρια της εξόδου στο ★. */
  var sn=tripSnap();
  if(sn){ if(ch) S().save(K,nv);
    if(!strict){ var tv=get(sn.id), TL=tripLimits(), want2=false, tight={}; LIMK.forEach(function(k){ if(GL[k]==null||GL[k]===TL[k]) return; if(GL[k]>TL[k]) want2=true; else tight[k]=GL[k]; });
      if(Object.keys(tight).length){ snapTighten(tight); if(tv){ var vl=limOf(tv.limits), nl=Object.assign({},vl); LIMK.forEach(function(k){ if(tight[k]!=null&&tight[k]<vl[k]) nl[k]=tight[k]; }); S().save(K,Object.assign({},get(sn.id),{limits:nl})); } ch=true; }
      if(want2&&tv){ var pq=pendGet(), d2={}; LIMK.forEach(function(k){ d2[k]=GL[k]!=null?GL[k]:TL[k]; }); pq.lim={id:sn.id,limits:d2}; pendSet(pq); laterMsg(); } }
    var mc2=mirrorMain(); return ch||mc2; }
  /* m-fishctx-boats (Dinos 20/12 19:03): μέσα σε ενεργή έξοδο, πιο χαλαρό όριο από τις σημερινές οθόνες (Όρια ασφαλείας) ΔΕΝ ισχύει τώρα·
     κρατιέται για μετά την έξοδο (pend) και ο καθρέφτης γράφει πίσω τα όρια που ισχύουν. Αυστηρότερο όριο περνά αμέσως. */
  var hold=!strict&&tripOn()&&inEffect(m.id), want=false;
  LIMK.forEach(function(k){ if(GL[k]==null||GL[k]===NL[k]) return; if(hold&&GL[k]>NL[k]){ want=true; return; } if(!strict||GL[k]<NL[k]){ NL[k]=GL[k]; ch=true; } });
  nv.limits=NL;
  if(want){ var pl=pendGet(), des={}; LIMK.forEach(function(k){ des[k]=GL[k]!=null?GL[k]:NL[k]; }); pl.lim={id:m.id,limits:des}; pendSet(pl); laterMsg(); }
  else if(ch&&!strict){ var p1=pendGet(); if(p1.lim&&p1.lim.id===m.id){ delete p1.lim; pendSet(p1); } }
  if(ch) S().save(K,nv);
  var mc=mirrorMain(); return ch||mc; }catch(e){ return false; } }
/* Σ4β: επαναφορά αντιγράφου. Νέο αντίγραφο (με σκάφη) → τα σκάφη επιστρέφουν (restoreRec)· παλιό → μετάβαση / μόνο αυστηρότερα όρια στο ★ */
function restore(list){ var n=0; (Array.isArray(list)?list:[]).forEach(function(v){ if(v&&typeof v==='object'&&v.id){ var r=S().restoreRec(K,v); if(r==='restored'||r==='new') n++; } }); afterSync(); return n; }
/* ---------- m-fishctx-boats (20/12/2026): βοηθητικά της οθόνης «Σκάφη» ----------
   - Όρια πρώτης φοράς (Dinos 19/12 02:46, ενδεικτικά): καγιάκ ≤ 10/15 kn · 0,5 m, float tube ≤ 8/12 kn, ακτή κύμα ≤ 1,0 m. Ο χρήστης τα αλλάζει μόνο ο ίδιος.
   - Κανόνας «μόνο αυστηρότερα σε έξοδο» (Dinos 20/12 19:03): όσο τρέχει έξοδος, αλλαγή ★ ή ορίων του σκάφους που ισχύει περνά ΑΜΕΣΩΣ μόνο
     αν κανένα όριο δεν γίνεται πιο χαλαρό· αλλιώς κρατιέται (alkyon-vessels-pend, μόνο σε αυτό το κινητό) και εφαρμόζεται όταν τελειώσει η έξοδος. */
var PEND='alkyon-vessels-pend', SHORE_ID='v_shore';
/* ---------- m-fishctx-start α (20/12/2026): όρια της εξόδου = στιγμιότυπο της Έναρξης (alkyon-safe.vesselSnap), μόνο προς το αυστηρότερο ---------- */
function tripSnap(){ try{ var s=ls.get('alkyon-safe',null); if(s&&s.active&&s.vesselSnap&&s.vesselSnap.id&&s.vesselSnap.limits) return s.vesselSnap; }catch(e){} return null; }
function snapTighten(L){ try{ var s=ls.get('alkyon-safe',null); if(!s||!s.active||!s.vesselSnap||!s.vesselSnap.limits) return false; var o=limOf(s.vesselSnap.limits), ch=false;
  LIMK.forEach(function(k){ var v=L&&num(L[k]); if(v!=null&&v>=0&&v<o[k]){ o[k]=v; ch=true; } }); if(ch){ s.vesselSnap=Object.assign({},s.vesselSnap,{limits:{wind:o.wind,gust:o.gust,wave:o.wave}}); ls.set('alkyon-safe',s); } return ch; }catch(e){ return false; } }
/* όρια που ισχύουν στην έξοδο: το στιγμιότυπο, σφιγμένο με ό,τι αυστηρότερο έχει τώρα το σκάφος της (π.χ. αλλαγή από άλλη συσκευή)· ποτέ πιο χαλαρό από το στιγμιότυπο */
function tripLimits(){ var sn=tripSnap(); if(!sn) return null; var v=get(sn.id); if(v) snapTighten(limOf(v.limits)); sn=tripSnap(); return sn?limOf(sn.limits):null; }
/* στην Έναρξη: το σκάφος της εξόδου (ή το ★) → {vesselId, vesselSnap} για το alkyon-safe */
function startSnap(id){ var v=(id&&get(id))||main(); if(!v) return null; return {vesselId:v.id,vesselSnap:snapOf(v.id)}; }
/* ό,τι ανεβαίνει (ρυθμίσεις, ειδοποιήσεις server): πάντα τα όρια του ★, ποτέ τα προσωρινά όρια της εξόδου (αλλιώς άλλες συσκευές θα τα περνούσαν στο δικό τους ★) */
/* β1: «Άλλο σκάφος» (φίλου, ενοικιασμένο): αυστηρά όρια μόνο για αυτή την έξοδο· δεν γίνεται εγγραφή σκάφους, δεν συγχρονίζεται */
function startSnapOther(L){ var d={wind:10,gust:15,wave:0.5}, o={}; LIMK.forEach(function(k){ var v=L&&num(L[k]); o[k]=v!=null&&v>0?v:d[k]; }); /* m-start-c: όρια που έβαλε ο χρήστης στην Έναρξη, μέσα στα ίδια εύρη με την οθόνη Σκάφη */ o.wind=Math.max(6,Math.min(30,o.wind)); o.gust=Math.max(10,Math.min(40,Math.max(o.gust,o.wind))); o.wave=Math.max(0.3,Math.min(2.5,o.wave)); return {vesselId:null,vesselSnap:{id:'v_other',name:'',kind:'boat',other:1,limits:o}}; }
/* m-start-noboat: χωρίς σκάφος, από Ακτή → παγώνουν τα γενικά όρια, ώστε να μη τα χαλαρώσει συγχρονισμός μέσα στην έξοδο */
function startSnapBase(){ var L=baseLimits(); return {vesselId:null,vesselSnap:{id:'v_base',name:'',kind:'shore',base:1,limits:{wind:L.wind,gust:L.gust,wave:L.wave}}}; }
function blobLimits(v){ try{ var m=main(), H=holdGet(); if(H&&!m) return H.had&&H.old?Object.assign({},H.old):undefined; if(!H&&!tripSnap()) return v; if(!m) return v; var L=limOf(m.limits); return Object.assign({},v&&typeof v==='object'?v:{},{wind:L.wind,gust:L.gust,wave:L.wave}); }catch(e){ return v; } }
var FIRST={boat:null,rib:null,kayak:{wind:10,gust:15,wave:0.5},float:{wind:8,gust:12,wave:0.5},shore:{wind:18,gust:28,wave:1.0}};
function firstLimits(kind){ var f=FIRST[kind]; return f?Object.assign({},f):Object.assign({},LIMD); }
function tripOn(){ try{ var s=ls.get('alkyon-safe',null); return !!(s&&s.active); }catch(e){ return false; } }
function inEffect(id){ try{ var v=forTime(Date.now()); return !!(v&&v.id===id); }catch(e){ return false; } }
function looserKeys(nl,ol){ return LIMK.filter(function(k){ return +nl[k]>+ol[k]; }); }
function pendGet(){ var p=ls.get(PEND,null); return p&&typeof p==='object'&&!Array.isArray(p)?p:{}; }
function pendSet(p){ if(p&&(p.main||p.lim)) ls.set(PEND,p); else ls.set(PEND,null); }
function pending(){ var p=pendGet(); if(p.main&&!get(p.main)) delete p.main; if(p.lim&&!get(p.lim.id)) delete p.lim; return p; }
var msgT=0;
function laterMsg(){ clearTimeout(msgT); msgT=setTimeout(function(){ try{ if(B.toast) B.toast(B.T('Σε έξοδο ισχύουν αμέσως μόνο αυστηρότερα όρια. Τα νέα ισχύουν από την επόμενη έξοδο.','During a trip only stricter limits apply right away. The new ones apply from the next trip.')); }catch(e){} },60); }
/* νέο σκάφος: είδος + όρια πρώτης φοράς· ποτέ ★ μόνο του (εκτός αν είναι το πρώτο) */
function add(kind,name){ kind=KINDV.indexOf(kind)>=0?kind:'boat'; var first=!alive().length, v={kind:kind,name:String(name||''),limits:firstLimits(kind),main:first};
  if(kind==='shore'){ var sh=alive().filter(function(x){ return x.kind==='shore'; })[0]; if(sh) return sh.id; if(!dead(SHORE_ID)) v.id=SHORE_ID; }
  return put(v); }
/* ★: 'now' = ισχύει αμέσως · 'later' = από την επόμενη έξοδο */
function setMain(id){ var v=get(id); if(!v) return false; var cur=main(); if(cur&&cur.id===id){ var p0=pendGet(); if(p0.main){ delete p0.main; pendSet(p0); } return 'now'; }
  if(tripOn()&&!tripSnap()&&cur&&inEffect(cur.id)&&looserKeys(limOf(v.limits),limOf(cur.limits)).length){ var p=pendGet(); p.main=id; pendSet(p); return 'later'; }
  var q=pendGet(); if(q.main){ delete q.main; pendSet(q); }
  return put(Object.assign({},v,{main:true}))?'now':false; }
/* όρια ενός σκάφους: 'now' · 'later' (τίποτα δεν άλλαξε τώρα) · 'part' (τα αυστηρότερα τώρα, τα χαλαρότερα μετά την έξοδο) */
function setLimits(id,L){ var v=get(id); if(!v) return false; var old=limOf(v.limits), want=limOf(Object.assign({},old,L)), p=pendGet();
  try{ var sn=tripSnap(); if(sn&&sn.id===id){ var TL=tripLimits(); LIMK.forEach(function(k){ old[k]=Math.min(old[k],TL[k]); }); } }catch(e){}
  if(!(tripOn()&&inEffect(id))||!looserKeys(want,old).length){ if(p.lim&&p.lim.id===id){ delete p.lim; pendSet(p); } var r0=put(Object.assign({},v,{limits:want}))?'now':false; mirrorMain(); return r0; }
  var now=Object.assign({},want), ch=false; LIMK.forEach(function(k){ now[k]=Math.min(want[k],old[k]); if(now[k]!==old[k]) ch=true; });
  p.lim={id:id,limits:want}; pendSet(p); if(ch){ put(Object.assign({},v,{limits:now})); mirrorMain(); } return ch?'part':'later'; }
/* τέλος εξόδου (ή άνοιγμα εφαρμογής χωρίς έξοδο): ό,τι κρατήθηκε εφαρμόζεται */
function applyPending(){ if(tripOn()) return false; holdEnd(); var p=pendGet(); if(!p.main&&!p.lim){ try{ mirrorMain(); }catch(e){} return false; } ls.set(PEND,null); var ch=false;
  try{ if(p.lim){ var v=get(p.lim.id); if(v){ put(Object.assign({},v,{limits:limOf(Object.assign({},limOf(v.limits),p.lim.limits))})); ch=true; } }
    if(p.main){ var m=get(p.main); if(m&&!m.main){ put(Object.assign({},m,{main:true})); ch=true; } } }catch(e){}
  try{ mirrorMain(); }catch(e){}
  return ch; }
/* ακύρωση εκκρεμότητας (what: 'main' | 'lim' | τίποτα = όλα) */
function cancelPending(what){ var p=pendGet(); if(!what||what==='main') delete p.main; if(!what||what==='lim') delete p.lim; pendSet(p); return true; }
/* ποιο γίνεται ★ αν σβηστεί το id (ίδιος κανόνας με το del) — για να το γράφει η επιβεβαίωση διαγραφής */
function nextMain(id){ var v=get(id); if(!v||!v.main) return null; return alive().filter(function(x){ return x.id!==id; })[0]||null; }
/* αλλαγή είδους σε καγιάκ / float tube: ποια όρια του σκάφους είναι πιο χαλαρά από τα όρια πρώτης φοράς του νέου είδους (η οθόνη ρωτά· ποτέ αυτόματα) */
function looserThanFirst(id,kind){ var v=get(id), f=FIRST[kind]; if(!v||!f||kind==='shore') return []; return looserKeys(limOf(v.limits),f); }
/* διαγραφή από την οθόνη: true · 'last' (το τελευταίο δεν σβήνεται) · 'trip' (είναι το σκάφος της εξόδου που τρέχει: θα άλλαζε τα όρια μέσα στην έξοδο) */
function canDel(id){ if(!get(id)) return false; if(alive().length<=1) return 'last'; if(tripOn()&&inEffect(id)) return 'trip'; return true; }
B.vessels={list:list,get:get,main:main,put:put,del:del,snapOf:snapOf,forTime:forTime,migrate:migrate,mirrorMain:mirrorMain,fromLocal:fromLocal,afterSync:afterSync,restore:restore,minLim:minLim,LID:LID,
  add:add,canDel:canDel,tripSnap:tripSnap,tripLimits:tripLimits,startSnap:startSnap,startSnapOther:startSnapOther,blobLimits:blobLimits,cancelPending:cancelPending,nextMain:nextMain,looserThanFirst:looserThanFirst,setMain:setMain,setLimits:setLimits,firstLimits:firstLimits,heldLimits:heldLimits,startSnapBase:startSnapBase,baseLimits:baseLimits,LIMD:Object.assign({},LIMD),pending:pending,applyPending:applyPending,tripOn:tripOn,inEffect:inEffect,limOf:limOf,KINDS:KINDV.slice(),SHORE_ID:SHORE_ID};
/* πρώτο φόρτωμα: μετάβαση και καθρέφτης (χωρίς να αλλάζει τιμές που υπάρχουν) */
/* m-start-noboat: ΠΡΙΝ από τη μετάβαση — έξοδος που τελείωσε: επιστρέφουν τα όρια που υπήρχαν· έξοδος που τρέχει: ξαναγράφονται τα όριά της */
try{ if(!tripOn()) holdEnd(); else if(!main()) holdSync(); }catch(e){}
try{ migrate(); fromLocal(); applyPending(); }catch(e){}
try{ if(B.on) B.on('tripend',function(){ setTimeout(function(){ try{ applyPending(); }catch(e){} },0); }); }catch(e){}
/* έξοδος που έκλεισε χωρίς «tripend», ή όρια που δεν χώρεσαν πριν */
try{ if(B.on) B.on('trip',function(){ if(tripOn()){ if(!main()&&tripSnap()) holdSync(); } else if(holdGet()) setTimeout(function(){ try{ applyPending(); }catch(e){} },0); }); }catch(e){}
window.addEventListener('alkyon-limits',function(){ try{ fromLocal(); }catch(e){} });
})();
