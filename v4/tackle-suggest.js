/* Alkyon 1.14.115 · «Πρότεινέ το για τη βιβλιοθήκη» (βήμα 5, Dinos 1/12/2026)
   Για κομμάτι εξοπλισμού που ο χρήστης έγραψε μόνος του (δεν υπάρχει στη βιβλιοθήκη): στέλνει μάρκα, όνομα, περιγραφή και τα στοιχεία της φόρμας
   (βάρη, είδος, PE, φρένο, χωρητικότητα, νούμερα…) στον πίνακα tackle_suggest (sql/2026-12-01-tackle-suggest.sql).
   - Χρειάζεται λογαριασμό. Ποτέ φωτογραφία, σημειώσεις, ποσότητα ή ιστορικό ψαριών.
   - Δεν μπαίνει αυτόματα: ο διαχειριστής εγκρίνει ή απορρίπτει (Προφίλ › Διαχείριση) και τα εγκεκριμένα προστίθενται στην επόμενη έκδοση
     με το tools/tackle-data/src/user_suggest.mjs, μετά από έλεγχο στοιχείων από τον κατασκευαστή. */
(function(){
var B=window.AK, h=B.h, T=B.T;
function C(){ return B.cloud; }
function sess(){ try{ return C()&&C().session&&C().session(); }catch(e){ return null; } }
function missing(e){ return /HTTP 404|relation|does not exist|PGRST20/i.test(String(e&&e.message)); }
var KINDS=['rod','reel','line','leader','hook','lure','acc'];
/* μόνο τα πεδία που έχει και η βιβλιοθήκη (tools/build-tackle-lib.mjs FIELDS), χωρίς φωτογραφία */
var DATA={rod:['lw','pe','tech'],reel:['hand','drag','cap'],line:[],leader:[],hook:['sz'],lure:['kind','w'],acc:['kind']};
function norm(s){ return String(s||'').trim().toLowerCase().replace(/\s+/g,' '); }
/* υπάρχει ήδη στη βιβλιοθήκη; (ίδιο κλειδί με τις προτάσεις του «Όνομα»: «μάρκα μοντέλο») */
function inLib(x){ var rows=((window.TACKLE_LIB_K||{})[x.type])||[], n=norm(x.name), b=norm(x.brand);
  return rows.some(function(r){ var k=norm(r[1]+' '+r[2]); return k===n||(b&&k===norm(x.brand+' '+x.name))||(r[3]&&r[3].model&&norm(r[3].model)===n)||(r[3]&&r[3].was&&(r[3].was===n||(b&&r[3].was===norm(x.brand+' '+x.name)))); }); } /* m-tk-data: `was` */
function can(x){ return !!(x&&KINDS.indexOf(x.type)>=0&&String(x.name||'').trim().length>=2&&!x.img&&!x.sug); }
function payload(x,note){ var d={}; (DATA[x.type]||[]).forEach(function(k){ var v=x[k]; if(v==null||v==='') return; if(k==='kind'&&/^c:/.test(v)) return; d[k]=v; });
  return {kind:x.type,brand:String(x.brand||'').trim().slice(0,60)||null,name:String(x.name).trim().slice(0,120),spec:String(x.spec||'').trim().slice(0,200)||null,data:d,note:String(note||'').trim().slice(0,240)||null,lang:B.EN?'en':'el'}; }
function send(x,note){ return C().rest('tackle_suggest',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(payload(x,note))}); }
var KN={rod:T('Καλάμι','Rod'),reel:T('Μηχανισμός','Reel'),line:T('Πετονιά','Line'),leader:T('Παράμαλλο','Leader'),hook:T('Αγκίστρι','Hook'),lure:T('Τεχνητό','Lure'),acc:T('Αξεσουάρ','Accessory')};
var FL={kind:T('Κατηγορία','Category'),w:T('Βάρος (g)','Weight (g)'),lw:T('Βάρος ρίψης (g)','Casting weight (g)'),pe:'PE',tech:T('Τεχνική','Technique'),hand:T('Χέρι','Handle'),drag:T('Φρένο (kg)','Drag (kg)'),cap:T('Χωρητικότητα (PE/m)','Capacity (PE/m)'),sz:T('Νούμερα','Sizes')};
function lines(p){ var out=[[T('Είδος','Type'),KN[p.kind]||p.kind]]; if(p.brand) out.push([T('Μάρκα','Brand'),p.brand]); out.push([T('Όνομα','Name'),p.name]); if(p.spec) out.push([T('Περιγραφή','Description'),p.spec]);
  Object.keys(p.data).forEach(function(k){ var v=p.data[k]; if(k==='kind'&&p.kind==='lure'&&B.tackleKindShort){ out.push([FL.kind,B.tackleKindShort(v)||v]); return; } out.push([FL[k]||k,Array.isArray(v)?v.map(function(z){ return Array.isArray(z)?z.join('/'):z; }).join(', '):String(v)]); }); return out; }
function table(p){ return h('div',{class:'tsglist'},lines(p).map(function(l){ return h('div',{class:'tsgrow'},h('span',{text:l[0]}),h('b',{text:l[1]})); })); }
/* φύλλο αποστολής· done(true) όταν στάλθηκε (η φόρμα σημειώνει το κομμάτι ώστε να μην ξαναπροταθεί) */
function sheet(x,done){
  if(!sess()){ B.toast(T('Χρειάζεται λογαριασμός: Προφίλ › Σύνδεση.','You need an account: Profile › Sign in.')); return; }
  if(inLib(x)){ B.toast(T('Υπάρχει ήδη στη βιβλιοθήκη.','Already in the library.')); return; }
  var p=payload(x,''), note=h('textarea',{rows:2,maxlength:240,placeholder:T('Προαιρετικά: πού το βρήκες, σύνδεσμος του κατασκευαστή…','Optional: where you found it, maker link…')}), sh,
    go=h('button',{class:'btn pri full',type:'button',text:T('Αποστολή','Send'),onclick:function(){ go.disabled=true;
      send(x,note.value).then(function(){ sh.close(); B.toast(T('Ευχαριστούμε! Θα ελεγχθεί πριν μπει στη βιβλιοθήκη.','Thank you! It will be checked before it goes into the library.')); done&&done(true); })
      .catch(function(e){ go.disabled=false; var m=String(e&&e.message);
        if(/HTTP 409|duplicate|unique/i.test(m)){ sh.close(); B.toast(T('Το έχεις ήδη προτείνει.','You already suggested it.')); done&&done(true); }
        else B.toast(missing(e)?T('Οι προτάσεις για τη βιβλιοθήκη δεν έχουν ενεργοποιηθεί ακόμη.','Library suggestions are not enabled yet.'):/rate/i.test(m)?T('Πολλές προτάσεις σήμερα. Δοκίμασε αύριο.','Too many suggestions today. Try tomorrow.'):T('Δεν στάλθηκε. Έλεγξε τη σύνδεση.','Not sent. Check the connection.')); }); }});
  sh=B.sheet({title:T('Πρότεινέ το για τη βιβλιοθήκη','Suggest it for the library'),stack:true,body:h('div',{class:'tsgform'},
    h('p',{class:'sub',text:T('Θα σταλούν μόνο αυτά. Όχι φωτογραφία, σημειώσεις ή ψάρια σου, και δεν φαίνεται το όνομά σου.','Only this will be sent. No photo, notes or catches, and your name is not shown.')}),table(p),
    h('label',{class:'fld'},h('span',{text:T('Σημείωση (προαιρετικά)','Note (optional)')}),note),
    h('p',{class:'foot',text:T('Ελέγχεται πριν μπει στη βιβλιοθήκη, με στοιχεία από τον κατασκευαστή. Δεν μπαίνει αμέσως.','It is checked against the maker’s data before it goes into the library. It does not appear right away.')}),go)});
}
/* ---------- διαχειριστής ---------- */
var admP=null;
function isAdmin(){ if(!sess()) return Promise.resolve(false); if(B.portNotes&&B.portNotes.isAdmin) return B.portNotes.isAdmin(); if(admP) return admP;
  admP=C().rest('app_admins?select=user_id&user_id=eq.'+encodeURIComponent(sess().uid)).then(function(r){ return r.json(); }).then(function(a){ return Array.isArray(a)&&a.length>0; }).catch(function(){ admP=null; return false; }); return admP; }
function pending(){ return C().rest('tackle_suggest?select=*&status=eq.pending&order=created_at.asc&limit=200').then(function(r){ return r.json(); }); }
function approved(){ return C().rest('tackle_suggest?select=kind,brand,name,spec,data,note,created_at&status=eq.ok&order=created_at.asc&limit=1000').then(function(r){ return r.json(); }); }
function review(){ var list=h('div',{class:'pnlist'},h('p',{class:'sub',text:T('Φορτώνω…','Loading…')}));
  var exp=h('button',{class:'btn full',type:'button',text:T('Αντιγραφή εγκεκριμένων (JSON για τη βιβλιοθήκη)','Copy approved (JSON for the library)'),onclick:function(){
    approved().then(function(a){ var t=JSON.stringify(a,null,1); return (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ B.toast(T('Αντιγράφηκαν ','Copied ')+a.length+'.'); }); }).catch(function(){ B.toast(T('Δεν έγινε.','Failed.')); }); }});
  B.sheet({title:T('Εξοπλισμός για τη βιβλιοθήκη','Tackle for the library'),body:h('div',{},h('p',{class:'sub',text:T('Έλεγξε με τα στοιχεία του κατασκευαστή. Τα εγκεκριμένα μπαίνουν στην επόμενη έκδοση.','Check against the maker’s data. Approved items go into the next release.')}),list,exp)});
  function draw(a){ list.replaceChildren(); if(!a.length){ list.append(h('p',{class:'sub',text:T('Δεν υπάρχει τίποτα σε αναμονή.','Nothing waiting.')})); return; }
    a.forEach(function(n){ var row=h('div',{class:'pnrow tsgr'},table(n),n.note?h('p',{text:'💬 '+n.note}):null,h('small',{text:new Date(n.created_at).toLocaleDateString()+(n.lang?' · '+n.lang:'')}));
      function dec(st){ C().rest('tackle_suggest?id=eq.'+n.id,{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({status:st})}).then(function(){ row.remove(); B.toast(st==='ok'?T('Εγκρίθηκε.','Approved.'):T('Απορρίφθηκε.','Rejected.')); if(!list.querySelector('.pnrow')) draw([]); }).catch(function(){ B.toast(T('Δεν έγινε.','Failed.')); }); }
      row.append(h('div',{class:'acts pnacts'},h('button',{class:'btn',type:'button',text:'❌ '+T('Απόρριψη','Reject'),onclick:function(){ dec('rejected'); }}),h('button',{class:'btn pri',type:'button',text:'✅ '+T('Έγκριση','Approve'),onclick:function(){ dec('ok'); }}))); list.append(row); }); }
  pending().then(draw).catch(function(e){ list.replaceChildren(h('p',{class:'sub',text:missing(e)?T('Δεν είναι διαθέσιμο ακόμα.','Not available yet.'):T('Δεν φόρτωσαν.','Did not load.')})); }); }
function adminRow(into,mk){ isAdmin().then(function(y){ if(!y) return; pending().then(function(a){ into.append(mk(a.length)); }).catch(function(e){ if(!missing(e)) into.append(mk(null)); }); }); }
B.tkSuggest={can:can,inLib:inLib,payload:payload,sheet:sheet,review:review,adminRow:adminRow,DATA:DATA};
})();
