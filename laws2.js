/* Alkyon · r-model (Φάση 1.2): ενιαίο σχήμα νόμων «alkyon-laws/2».
   Μέχρι σήμερα οι νόμοι είχαν δύο μορφές: laws-local.js (Κύπρος/Ελλάδα, `blocks`) και laws-world.js (άλλες χώρες, `cards` + `sos`/`off`/`ck`).
   Στο build (tools/build-packs.mjs) και οι δύο γίνονται ΕΝΑ σχήμα, ένα αρχείο ανά περιοχή: packs/laws2-<ID>.json.
     { format:'alkyon-laws/2', id:'laws2-CY', region:'CY', from:'local'|'world'|'eu', checked:'YYYY-MM-DD'|null,
       eu?, part?, off?:[src], sos?:[el,en],
       sections:[{ k:'note'|'law'|'links'|'dyn', t?, p?, i?, links?:[src], dyn?, src:[src], checked }] }
     src = { n:[el,en] } κείμενο · { u, n:[el,en] } σύνδεσμος (Κύπρος/Ελλάδα) · { u, n:'όνομα' } σύνδεσμος (laws-world)
   Κάθε μπλοκ έχει `checked` και `src` (κενό μόνο για εισαγωγή/κάρτες που φτιάχνει ο κώδικας/κάρτα «Πηγές»).
   toLegacy() δίνει ΑΚΡΙΒΩΣ τα παλιά δεδομένα (ελέγχεται στο build και στα tests), ώστε οι οθόνες να μην αλλάζουν.
   Τρέχει και στον browser (window.AlkyonLaws2) και στο node (vm). */
(function(root){
'use strict';
var FORMAT='alkyon-laws/2';
function srcIn(s){ /* παλιά πηγή → ενιαία */
  if(Array.isArray(s)){ if(s.length===2&&typeof s[0]==='string'&&/^https?:\/\//.test(s[0])&&typeof s[1]==='string') return {u:s[0],n:s[1]}; return {n:s.slice()}; }
  if(s&&typeof s==='object'&&typeof s.u==='string') return {u:s.u,n:Array.isArray(s.n)?s.n.slice():s.n};
  throw new Error('laws2: άγνωστη μορφή πηγής '+JSON.stringify(s)); }
function srcOut(s,from){
  if(from==='local') return s.u!=null?{u:s.u,n:s.n}:s.n;
  if(s.u!=null&&typeof s.n==='string') return [s.u,s.n];
  if(s.u!=null) return {u:s.u,n:s.n};
  return s.n; }
var SEC_KEYS=['t','p','i','links','dyn','src'];
function kindOf(b){ if(b.dyn) return 'dyn'; if(b.links) return 'links'; if(b.i||b.src) return 'law'; if(b.p) return 'note'; throw new Error('laws2: άγνωστο μπλοκ '+JSON.stringify(b).slice(0,80)); }
function section(b,checked){
  Object.keys(b).forEach(function(k){ if(SEC_KEYS.indexOf(k)<0) throw new Error('laws2: άγνωστο πεδίο μπλοκ '+k); });
  var o={k:kindOf(b)};
  if(b.t) o.t=b.t; if(b.p) o.p=b.p; if(b.i) o.i=b.i; if(b.links) o.links=b.links.map(srcIn); if(b.dyn) o.dyn=b.dyn;
  o.src=(b.src||[]).map(srcIn); o.checked=checked||null; return o; }
/* Κύπρος/Ελλάδα (laws-local) */
function fromLocal(id,c,checked){
  return {format:FORMAT,id:'laws2-'+id,region:id,from:'local',checked:checked||null,
    sections:c.blocks.map(function(b){ return section(b,checked); })}; }
/* άλλες χώρες (laws-world) */
function fromWorld(id,c){
  var ok=['ck','eu','part','off','cards','sos']; Object.keys(c).forEach(function(k){ if(ok.indexOf(k)<0) throw new Error('laws2: άγνωστο πεδίο χώρας '+k); });
  var o={format:FORMAT,id:'laws2-'+id,region:id,from:'world',checked:c.ck||null};
  if(c.eu!==undefined) o.eu=c.eu; if(c.part!==undefined) o.part=c.part; if(c.off) o.off=c.off.map(srcIn); if(c.sos) o.sos=c.sos;
  o.sections=(c.cards||[]).map(function(b){ return section(b,c.ck); }); return o; }
/* κοινοί κανόνες ΕΕ (laws-world, ALKYON_LAWS_EU: μία κάρτα) */
function fromEu(card,checked){ return {format:FORMAT,id:'laws2-EU',region:'EU',from:'eu',checked:checked||null,sections:[section(card,checked)]}; }
function secOut(s,from){ var b={};
  SEC_KEYS.forEach(function(k){
    if(k==='links'){ if(s.links) b.links=s.links.map(function(x){ return srcOut(x,from); }); }
    else if(k==='src'){ if(s.src.length) b.src=s.src.map(function(x){ return srcOut(x,from); }); }
    else if(s[k]!==undefined) b[k]=s[k]; });
  return b; }
/* ενιαίο → παλιό: {blocks} για local, {ck,eu,…,cards} για world, την κάρτα για eu */
function toLegacy(L){
  if(!L||L.format!==FORMAT) throw new Error('laws2: άγνωστη μορφή');
  if(L.from==='local') return {blocks:L.sections.map(function(s){ return secOut(s,'local'); })};
  if(L.from==='eu') return secOut(L.sections[0],'world');
  var o={}; ['ck','eu','part','off','cards','sos'].forEach(function(k){
    if(k==='ck') o.ck=L.checked; else if(k==='off') o.off=L.off.map(function(x){ return srcOut(x,'world'); });
    else if(k==='cards') o.cards=L.sections.map(function(s){ return secOut(s,'world'); });
    else if(L[k]!==undefined) o[k]=L[k]; });
  if(o.ck==null) delete o.ck; return o; }
/* lint: ό,τι λείπει (για το CI και την αναφορά). Κάρτα νόμου χωρίς πηγή = πρόβλημα, εκτός αν η χώρα έχει επίσημες σελίδες (off) */
var GRK=/[\u0370-\u03ff\u1f00-\u1fff]/;
function grk(x){ return GRK.test(String(x).replace(/“[^”]*”/g,'')); } /* ελληνικά μέσα σε “ ” (π.χ. η σήμανση «Υ.Δ.» στη σημαία) επιτρέπονται */
function lint(L){ var out=[];
  if(L.format!==FORMAT) out.push(L.id+': μορφή');
  if(!L.checked) out.push(L.id+': χωρίς ημερομηνία ελέγχου');
  L.sections.forEach(function(s,i){ var nm=L.id+' #'+i+(s.t?' «'+s.t[1]+'»':'');
    if(!s.checked) out.push(nm+': χωρίς checked');
    if(s.k==='law'&&!s.src.length) out.push(nm+(L.off&&L.off.length?': χωρίς δική της πηγή (μόνο οι επίσημες σελίδες της χώρας)':': χωρίς πηγή'));
    if(s.t&&grk(s.t[1])) out.push(nm+': ελληνικά στον αγγλικό τίτλο');
    (s.i||[]).forEach(function(x,j){ if(grk(x[1])) out.push(nm+' γραμμή '+j+': ελληνικά στο αγγλικό κείμενο'); }); });
  return out; }
root.AlkyonLaws2={FORMAT:FORMAT,fromLocal:fromLocal,fromWorld:fromWorld,fromEu:fromEu,toLegacy:toLegacy,lint:lint};
})(typeof window!=='undefined'?window:globalThis);
