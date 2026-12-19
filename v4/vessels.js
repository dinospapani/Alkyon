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
  ['len','draft','cruise'].forEach(function(k){ if(o[k]!=null&&num(o[k])==null) delete o[k]; }); o.main=!!o.main; return o; }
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
function mirrorMain(){ var m=main(); if(!m||mirroring) return false; var w=ofVessel(m), cur=legacy(), ch=false, limCh=false; mirroring=true;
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
/* Σ7: μετάβαση — σταθερό id, μία φορά ανά λογαριασμό (όσες φορές κι αν τρέξει) */
function migrate(){ try{
  if(alive().length||dead(LID)) return null;
  var g=legacy(); if(!g.hasBoat&&!g.hasLim) return null;
  var fp=null; try{ fp=ls.raw?ls.raw('alkyon-fprof'):localStorage.getItem('alkyon-fprof'); if(fp&&fp.charAt(0)==='"') fp=JSON.parse(fp); }catch(e){ fp=null; }
  var kind=g.hasBoat||fp==='boat'||!fp?'boat':'shore';
  var v={id:LID,kind:kind,name:g.name||'',model:g.model||'',len:g.len,draft:null,cruise:g.cruise,home:null,limits:{wind:g.wind!=null?g.wind:LIMD.wind,gust:g.gust!=null?g.gust:LIMD.gust,wave:g.wave!=null?g.wave:LIMD.wave},main:true};
  if(v.len==null) delete v.len; if(v.cruise==null) delete v.cruise;
  var id=S().save(K,v); ls.set(MIR,sig(legacy())); return id; }catch(e){ return null; } }
/* αλλαγή των παλιών κλειδιών σε ΑΥΤΟ το κινητό → ★ (όπως είναι, και πιο χαλαρά όρια: το επέλεξε ο χρήστης εδώ) */
function fromLocal(){ return absorb(false); }
/* μετά τον συγχρονισμό: ό,τι άλλαξε στα παλιά κλειδιά ήρθε από άλλο (παλιό) κινητό → όρια ΜΟΝΟ αυστηρότερα (Σ4/Σ6), τα άλλα όπως ήρθαν */
function afterSync(){ var m=!!migrate(); return absorb(true)||m; }   /* true = άλλαξε κάτι που πρέπει να ανέβει (ο store προγραμματίζει συγχρονισμό) */
function absorb(strict){ if(mirroring) return false; try{
  var m=main(); if(!m){ migrate(); return false; }
  var g=legacy(), s=sig(g), last=ls.get(MIR,null);
  if(last===s) return false;
  if(last==null){ ls.set(MIR,s); return false; }   /* πρώτη φορά σε αυτό το κινητό: ό,τι υπάρχει ήδη είναι συνεπές με τη μετάβαση */
  var w=ofVessel(m), nv=Object.assign({},m), ch=false;
  if(g.hasBoat&&m.kind!=='shore'){ if(g.name!==w.name){ nv.name=g.name; ch=true; } if(g.model!==w.model){ nv.model=g.model; ch=true; } if(g.len!==w.len){ if(g.len==null) delete nv.len; else nv.len=g.len; ch=true; } }
  if(g.cruise!=null&&g.cruise!==w.cruise){ nv.cruise=g.cruise; ch=true; }
  var GL={wind:g.wind,gust:g.gust,wave:g.wave}, NL=limOf(m.limits);
  LIMK.forEach(function(k){ if(GL[k]==null||GL[k]===NL[k]) return; if(!strict||GL[k]<NL[k]){ NL[k]=GL[k]; ch=true; } });
  nv.limits=NL;
  if(ch) S().save(K,nv);
  var mc=mirrorMain(); return ch||mc; }catch(e){ return false; } }
/* Σ4β: επαναφορά αντιγράφου. Νέο αντίγραφο (με σκάφη) → τα σκάφη επιστρέφουν (restoreRec)· παλιό → μετάβαση / μόνο αυστηρότερα όρια στο ★ */
function restore(list){ var n=0; (Array.isArray(list)?list:[]).forEach(function(v){ if(v&&typeof v==='object'&&v.id){ var r=S().restoreRec(K,v); if(r==='restored'||r==='new') n++; } }); afterSync(); return n; }
B.vessels={list:list,get:get,main:main,put:put,del:del,snapOf:snapOf,forTime:forTime,migrate:migrate,mirrorMain:mirrorMain,fromLocal:fromLocal,afterSync:afterSync,restore:restore,minLim:minLim,LID:LID};
/* πρώτο φόρτωμα: μετάβαση και καθρέφτης (χωρίς να αλλάζει τιμές που υπάρχουν) */
try{ migrate(); fromLocal(); }catch(e){}
window.addEventListener('alkyon-limits',function(){ try{ fromLocal(); }catch(e){} });
})();
