/* Alkyon 4 · Έξοδος και ασφάλεια: έναρξη / τέλος εξόδου, ώρα επιστροφής, έλεγχος σιωπής, SOS, επαφή ασφαλείας,
   διαδρομή GPS, συναγερμός άγκυρας, MOB. Ακριβής μεταφορά της κλασικής (extras.js, track.js, sea.js):
   ίδια κλειδιά (alkyon-safe, alkyon-track, alkyon-gps, alkyon-anchor, alkyon-mob), ίδιοι πίνακες στον server
   (safety_trips, safety_contacts) και ίδια κλήση στο quick-processor, ώστε ο server να ειδοποιεί την επαφή όπως πριν. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KEY='alkyon-safe', BOT='AlkyonMaydayBot';
var startVsl=null, startCtx=null, startNoChan=false, startO2=null, quietEnd=false; /* m-safety-1 #1: η έξοδος ξεκίνησε με ρητό «Συνέχεια χωρίς αυτόματη ειδοποίηση» (επαφή χωρίς Telegram / email) */ /* β1: startCtx = {w,h,p} από τη ζώνη «Πού · Πώς · Από πού» της Έναρξης (null = παλιά σειρά τύπων) */
 /* m-fishctx-start α: το σκάφος που διάλεξες στην Έναρξη (null = το ★) */
var sMem=null;   /* m14 (Μ13.49): τέλος εξόδου που το κινητό αρνήθηκε να γράψει */
function load(){ var r=ls.get(KEY,null)||{}; return sMem&&r.active&&r.id===sMem.id&&r.hbk===sMem.hbk?JSON.parse(JSON.stringify(sMem)):r; }
function save(s){ if(sMem&&s.id===sMem.id&&s.hbk===sMem.hbk&&!s.active) sMem=JSON.parse(JSON.stringify(s)); if(ls.set(KEY,s)!==false&&sMem&&!(ls.get(KEY,null)||{}).active) sMem=null; B.emit('trip'); }
function Cl(){ return B.cloud&&B.cloud.session()?B.cloud:null; }
/* DOT-398-FINAL-4: το id της δήλωσης στον server. Ίδιο με της εξόδου, εκτός αν χρειάστηκε ΝΕΑ δήλωση (reGen): τότε αλλάζει μόνο αυτό, και η διαδρομή, τα ψάρια και το MOB μένουν στη θέση τους με το ίδιο τοπικό id */
function sid(s){ return s.srvId||s.id||''; }
function off(){ return -new Date().getTimezoneOffset(); }
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function dur(ms){ var m=Math.max(0,Math.round(ms/60000)), hh=Math.floor(m/60); return hh?hh+T('ω ','h ')+B.pad(m%60)+T('λ','m'):m+T('λ','m'); }
function newCode(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',o=''; for(var i=0;i<10;i++) o+=a[Math.floor(Math.random()*a.length)]; return o; }
function toMs(hhmm){ var p=hhmm.split(':'), d=new Date(); d.setHours(+p[0],+p[1],0,0); var t=d.getTime(); if(t<Date.now()-60000) t+=86400000; return t; }
/* m-trip-farback (Dinos 2/1/2027 16:28, δοκιμή σε κινητό: 04:22 αντί 16:22): επιστροφή πάνω από 10 ώρες μακριά → ρωτά πριν ξεκινήσει. Δεν αλλάζει καμία ώρα και δεν μπλοκάρει */
function farBack(due,now){ return +due>0&&due-now>10*3600000; }
function mapLink(p){ return p&&p.lat!=null?'https://maps.google.com/?q='+p.lat.toFixed(5)+','+p.lon.toFixed(5):''; }
var batt=null; try{ if(navigator.getBattery) navigator.getBattery().then(function(b){ batt=b; }).catch(function(){}); }catch(e){}
function battPct(){ return batt&&typeof batt.level==='number'?Math.round(batt.level*100):null; }
function hasContact(d){ d=cView(d); return !!(d.phone||d.email||d.tgLinked); }   /* m-safety-contact-app: με ό,τι ξέρει ο server (cView), όχι με αλλαγή που περιμένει */
/* m-safety-ui (17/12/2026): «θα ειδοποιηθεί» μόνο με κανάλι που στέλνει ο server (Telegram συνδεδεμένο ή email) και λογαριασμό· το τηλέφωνο μόνο δεν φτάνει (όχι SMS ακόμα) */
function chanOk(d){ d=cView(d); return !!(d&&d.cleg!=='ask'&&(d.email||d.tgLinked)); }
function contactLine(d){ var logged=!!Cl(), v=cView(d), st=logged?cStat(d):null;
  /* m-watch-return α: έξοδος από το ρολόι· πρώτο, γιατί εκεί δεν υπάρχει ούτε «υπενθύμιση στο κινητό» (κριτής κειμένων P0) */
  if(d&&d.active&&d.fromWatch&&d.noAlert&&!d.sosAt) return {ok:false,off:true,t:T('Χωρίς ειδοποίηση επαφής','Contact alert off')};
  /* μετά από SOS σε έξοδο από το ρολόι (κριτές γύρου 2, ChatGPT P1): όχι «15′ μετά την ώρα σου» (ώρα δεν δηλώθηκε) ούτε «υπενθύμιση στο κινητό» (δεν υπάρχει)· ✓ μόνο αν η έξοδος έφτασε στον server και η επαφή έχει κανάλι */
  if(d&&d.active&&d.fromWatch&&d.noAlert&&d.sosAt) return (logged&&d.synced===true&&chanOk(d)&&!(!d.cuid&&cRaw(d)))?{ok:true,t:'SOS: '+(v.name?v.name:T('η επαφή σου','your contact'))+T(' παίρνει μήνυμα (Telegram/email) σε περίπου 15′',' gets a message (Telegram/email) in about 15′')}
    :{ok:false,off:true,t:T('SOS: δεν επιβεβαιώθηκε ότι έφτασε στην επαφή σου. Πάρε τηλέφωνο.','SOS: not confirmed that it reached your contact. Call them.')};
  if(!logged) return {ok:false,t:T('✗ Χωρίς λογαριασμό: μόνο υπενθύμιση στο κινητό · Ρύθμιση ›','✗ No account: phone reminder only · Set up ›')};
  if(d&&d.cleg==='ask') return {ok:false,t:T('✗ Η επαφή είναι μόνο σε αυτό το κινητό: δεν ειδοποιείται αυτόματα · Ρύθμιση ›','✗ Your contact is only on this phone: not alerted automatically · Set up ›')};
  /* κριτές (ChatGPT P1, agent κώδικα): επαφή παλιάς έκδοσης που ο λογαριασμός δεν έχει επιβεβαιώσει ακόμη (χωρίς σήμα μετά την ενημέρωση, ή μόλις ήρθε από αντίγραφο) δεν παίρνει ✓ */
  if(d&&!d.cuid&&cRaw(d)) return {ok:false,unk:true,t:T('Η επαφή σου δεν ελέγχθηκε ακόμη στον λογαριασμό (χωρίς σήμα)','Your contact has not been checked on your account yet (no signal)')};
  if(!hasContact(d)) return st&&(st.k==='unk'||st.k==='chk')?{ok:false,unk:true,t:st.t}:{ok:false,t:T('✗ Χωρίς επαφή: μόνο υπενθύμιση στο κινητό · Ρύθμιση ›','✗ No contact: phone reminder only · Set up ›')};
  if(!chanOk(d)) return {ok:false,t:T('✗ Η επαφή δεν έχει Telegram ή email: δεν ειδοποιείται αυτόματα · Ρύθμιση ›','✗ Your contact has no Telegram or email: not alerted automatically · Set up ›')};
  /* m-watch-return α (Μ1.43/Μ1.48): έξοδος με κλειστή ειδοποίηση (από το ρολόι, «χωρίς ειδοποίηση», άλλος λογαριασμός) δεν γράφει ποτέ «✓ Ειδοποίηση ενεργή» */
  if(d&&d.active&&d.noAlert&&!d.sosAt) return {ok:false,off:true,t:T('Χωρίς ειδοποίηση επαφής','Contact alert off')};
  /* μετά από SOS η γραμμή γυρίζει στην κανονική, και είναι αληθινή: το sos() βάζει την ώρα στο παρελθόν, το pushTrip στέλνει την έξοδο και ο server ειδοποιεί την επαφή ~15′ μετά (κριτής κώδικα P1-3) */
  return {ok:true,t:T('✓ Ειδοποίηση ενεργή: ','✓ Alert on: ')+(v.name?v.name:T('η επαφή σου','your contact'))+T(' παίρνει μήνυμα (Telegram/email) αν δεν γυρίσεις έως 15′ μετά την ώρα σου',' gets a message (Telegram/email) if you are not back within 15′ of your time')}; }
B.tripContactLine=function(){ return contactLine(load()); };
/* m-safety-ui: μία μορφή ώρας για την επιστροφή, πάντα 24ωρη, με «Σήμερα / Αύριο» (π.χ. «Αύριο · 00:57») */
function dueTxt(ms){ var d=new Date(ms), n=new Date(), d0=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(), dd=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()-d0)/864e5);
  return (dd===0?T('Σήμερα','Today'):dd===1?T('Αύριο','Tomorrow'):dd===-1?T('Χθες','Yesterday'):d.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short',day:'numeric'}))+' · '+hm(ms); }
B.dueTxt=dueTxt;
function vib(p){ try{ navigator.vibrate&&navigator.vibrate(p); }catch(e){} }

/* ---------- θέση ---------- */
var fixP=null;
function getPos(){ return new Promise(function(res,rej){ if(fixP&&Date.now()-fixP.t<60000){ res(fixP); return; }
  if(!navigator.geolocation){ rej(); return; } navigator.geolocation.getCurrentPosition(function(p){ fixP={lat:p.coords.latitude,lon:p.coords.longitude,t:Date.now()}; ls.set('alkyon-v4-pos',{lat:+fixP.lat.toFixed(5),lon:+fixP.lon.toFixed(5),t:fixP.t}); res(fixP); },rej,{enableHighAccuracy:true,timeout:15000,maximumAge:30000}); }); }

/* ---------- server (ίδιο με την κλασική) ---------- */
var extOK=true, srv='';
/* ---------- επαφή ανά λογαριασμό (m-safety-contact-app, 24/12/2026 · brief claude/alkyon-m-safety-contact-brief-2026-12-24.md §2Γ, §6α) ----------
   Η επαφή ανήκει στον λογαριασμό και ο server είναι η αλήθεια. Στο «alkyon-safe» τα πεδία της επαφής παίρνουν cuid (ποιου λογαριασμού είναι), crev (αριθμός αλλαγής
   του server), cAt (πότε την επιβεβαίωσε ο server) και cpend (αλλαγή που περιμένει αποστολή: {uid, rev0, p:{νέες τιμές}, b:{τιμές που ήξερε ο server}}).
   Η ενεργή έξοδος στο ίδιο κλειδί δεν αγγίζεται. Διάβασμα: pullContact (login, άνοιγμα εφαρμογής / Έναρξης / κάρτας). Εγγραφή: ΜΟΝΟ rpc/safety_contact_set,
   μόνο τα πεδία που άλλαξαν, πάντα μετά από διάβασμα. Η Έναρξη δεν γράφει ποτέ επαφή. */
/*@@CONTACT*/
var CSRV={name:'name',phone:'phone',email:'email',tgCode:'tg_code',selfCode:'self_code'}, CLOC=['name','phone','email','tgCode','tgLinked','tgName','selfCode','selfLinked','cuid','crev','cAt','cpend','cleg'];
var cOld=false, cSeen={uid:'',ok:false,t:0}, cBusy=null, cAsk=false, cLegAsked=false, CFRESH=600000;
function cUid(){ var cl=Cl(), s=cl&&cl.session(); return s&&s.uid?String(s.uid):''; }
function cMiss(e){ return /PGRST20[24]|42703|42883/.test(String(e&&e.message||e)); }
/* τι ξέρει ο server: όσο μια αλλαγή περιμένει, οι αποφάσεις («θα ειδοποιηθεί;») γίνονται με τις τιμές που είχε επιβεβαιώσει ο server, όχι με τις νέες */
function cView(d){ var pe=d&&d.cpend; if(!pe||!pe.b) return d||{}; var o=Object.assign({},d); Object.keys(pe.b).forEach(function(k){ o[k]=pe.b[k]; }); return o; }
function cRaw(d){ return !!(d&&(d.phone||d.email||d.tgLinked)); }
function cHas(c){ return !!(c&&(c.email||c.name||c.phone||c.tg_chat_id)); }
function dmhm(ms){ var x=new Date(ms); return x.getDate()+'/'+(x.getMonth()+1)+' '+hm(ms); }
function cGet(cl){ return (cOld?Promise.reject(new Error('42703')):cl.rest('safety_contacts?select=email,name,phone,rev,tg_code,self_code,tg_chat_id,tg_name,self_chat_id'))
    .catch(function(e){ if(!cMiss(e)) throw e; cOld=true; return cl.rest('safety_contacts?select=email,tg_code,self_code,tg_chat_id,tg_name,self_chat_id'); })
    .then(function(r){ return r.json(); }).then(function(j){ if(!Array.isArray(j)) throw new Error('bad answer'); return j[0]||null; }); }
function cPut(c,uid){ var d=load(); d.email=c&&c.email||''; if(!cOld){ d.name=c&&c.name||''; d.phone=c&&c.phone||''; } d.tgCode=c&&c.tg_code||''; d.selfCode=c&&c.self_code||'';
  d.tgLinked=!!(c&&c.tg_chat_id); d.tgName=c&&c.tg_name||''; d.selfLinked=!!(c&&c.self_chat_id); d.cuid=uid; d.crev=c?+c.rev||0:0; d.cAt=Date.now(); delete d.cleg; save(d); return d; }
function cClear(){ var d=load(); CLOC.forEach(function(k){ delete d[k]; }); save(d); cSeen={uid:'',ok:false,t:0}; cLegAsked=false; }
/* άλλος λογαριασμός στο ίδιο κινητό: η επαφή του προηγούμενου φεύγει αμέσως, πριν απαντήσει ο server. ΟΧΙ όταν απλώς έληξε η σύνδεση (τότε δεν υπάρχει uid). */
function cGuard(){ var uid=cUid(), d=load(); if(uid&&d.cuid&&d.cuid!==uid){ cClear(); return true; } return false; }
function cStat(d){ var uid=cUid(); if(!uid) return null; d=d||{}; var v=cView(d), nm=v.name||T('Η επαφή σου','Your contact'), tried=cSeen.uid===uid, fresh=tried&&cSeen.ok&&navigator.onLine!==false&&Date.now()-cSeen.t<CFRESH, ch=[], pv=cView(d);   /* ✓ μόνο με απάντηση του server των τελευταίων 10′ (κριτές: ένα παλιό διάβασμα δεν είναι επιβεβαίωση) */
  if(d.cpend&&d.cpend.uid===uid) return {k:'pend',t:(pv.email||pv.tgLinked)?T('Εκκρεμεί αλλαγή · οι ειδοποιήσεις πηγαίνουν ακόμη στην προηγούμενη επαφή','Change pending · alerts still go to the previous contact'):T('Δεν στάλθηκε ακόμη · ώσπου να βρεις σήμα, κανείς δεν ειδοποιείται','Not sent yet · until you have signal, nobody is alerted')};
  if(d.cleg==='ask') return {k:'leg',t:T('Μόνο σε αυτό το κινητό · δεν είναι ακόμη επαφή του λογαριασμού σου','Only on this phone · not your account’s contact yet')};
  if(!cRaw(v)&&!v.name) return fresh?{k:'none',t:''}:(tried||navigator.onLine===false)?{k:'unk',t:T('Χωρίς σήμα: δεν έλεγξα την επαφή σου','No signal: I could not check your contact')}:{k:'chk',t:T('Έλεγχος επαφής…','Checking your contact…')};
  if(v.email) ch.push('email'); if(v.tgLinked) ch.push('Telegram');
  if(fresh) return {k:'ok',t:nm+' · '+(ch.length?ch.map(function(x){ return x+' ✓'; }).join(' · '):T('χωρίς Telegram ή email','no Telegram or email'))};
  if(!tried&&navigator.onLine!==false) return {k:'chk',t:nm+' · '+T('έλεγχος…','checking…')};
  return {k:'old',t:nm+' · '+(d.cAt&&d.cuid===uid?T('όπως ήταν ','as of ')+dmhm(d.cAt):T('όπως είναι στο κινητό','as saved on this phone'))+' · '+T('χωρίς σήμα, δεν ελέγχθηκε','no signal, not checked')}; }
/* διάβασμα από τον server. Η απάντηση γράφεται μόνο αν η συνεδρία είναι ακόμη του ίδιου λογαριασμού και δεν περιμένει αλλαγή (τότε πρώτα φεύγει η αλλαγή). */
function pullContact(){ var cl=Cl(); if(!cl) return Promise.resolve(null); var uid=cUid(); if(cBusy&&cBusy.uid===uid) return cBusy.p; cGuard();
  var me={uid:uid,p:null}, free=function(){ if(cBusy===me) cBusy=null; }; cBusy=me;
  me.p=Promise.race([cGet(cl),new Promise(function(_,rej){ setTimeout(function(){ rej(new Error('timeout')); },12000); })]).then(function(c){ free(); if(cUid()!==uid) return null; cSeen={uid:uid,ok:true,t:Date.now()};
      var d=load(); if(d.cuid&&d.cuid!==uid){ cClear(); d=load(); }
      if(d.cpend){ if(d.cpend.uid===uid) return cSend(c,uid).then(function(){ return c; }); delete d.cpend; save(d); }
      if(!d.cuid&&cRaw(d)) return cLegacy(d,c,uid);
      cPut(c,uid); return c; },
    function(){ free(); if(cUid()===uid){ cSeen={uid:uid,ok:false,t:Date.now()}; B.emit('trip'); } return null; });
  return me.p; }
function cDrop(c,uid){ var q=load(); delete q.cpend; save(q); cPut(c,uid); }
/* αποστολή της αλλαγής που περιμένει. c = η επαφή όπως μόλις διαβάστηκε. Απάντηση: {st:'ok'|'pend'|'fail'|'clash', why} */
function cSend(c,uid,again){ var cl=Cl(), d=load(), pe=d.cpend; if(!cl||!pe||pe.uid!==uid||cUid()!==uid) return Promise.resolve({st:'pend'});
  var p={}, clash=false, sv=function(k){ return String(c&&c[CSRV[k]]||''); };
  Object.keys(pe.p).forEach(function(k){ p[CSRV[k]]=pe.p[k]||null; if(sv(k)!==String(pe.b[k]||'')&&sv(k)!==String(pe.p[k]||'')) clash=true; });
  /* στο μεταξύ το ίδιο πεδίο άλλαξε από άλλη συσκευή → δεν γράφω από πάνω, ρωτώ ποια κρατάς */
  if(clash&&!pe.force){ cClash(c,uid); return Promise.resolve({st:'clash'}); }
  if(cOld) return cSendOld(uid);
  return cl.rest('rpc/safety_contact_set',{method:'POST',body:JSON.stringify({p:p,p_rev:c?+c.rev||0:0})}).then(function(r){ return r.json(); }).then(function(j){
    if(cUid()!==uid) return {st:'pend'};
    if(j&&j.ok){ var q0=load(), np=q0.cpend;   /* ChatGPT P0: αν στο μεταξύ έγινε ΝΕΑ αλλαγή, η απάντηση της παλιάς δεν τη σβήνει: γίνεται βάση της και φεύγει η νέα */
      if(np&&np.uid===uid&&np.t!==pe.t){ Object.keys(pe.p).forEach(function(k){ if(k in np.p){ np.b[k]=pe.p[k]||''; if(String(np.p[k]||'')===String(np.b[k])){ delete np.p[k]; delete np.b[k]; } } }); q0.crev=+(j.contact&&j.contact.rev)||0; if(Object.keys(np.p).length) q0.cpend=np; else delete q0.cpend; save(q0); return q0.cpend?cFlush():{st:'ok'}; }
      cDrop(j.contact||null,uid); return {st:'ok'}; }
    var why=j&&j.why||'bad';
    if(why==='rev'&&!again) return cGet(cl).then(function(c2){ return cSend(c2,uid,true); });
    cDrop(j&&j.contact||c,uid);
    B.toast(why==='open_trip'?T('Δεν σβήστηκε: έχεις έξοδο σε εξέλιξη και αυτός είναι ο μόνος τρόπος να ειδοποιηθεί η επαφή σου. Τέλειωσε πρώτα την έξοδο.','Not removed: you have a trip in progress and this is the only way your contact can be alerted. End the trip first.')
      :why==='rev'?T('Η επαφή άλλαξε από άλλη συσκευή. Δες τη νέα και δοκίμασε ξανά.','Your contact was changed on another device. Check it and try again.')
      :T('Δεν αποθηκεύτηκε: έλεγξε όνομα, τηλέφωνο και email.','Not saved: check the name, phone and email.'),9000);
    return {st:'fail',why:why}; },
  function(e){ if(cMiss(e)){ cOld=true; return cSendOld(uid); } if(cUid()===uid){ cSeen={uid:uid,ok:false,t:Date.now()}; B.emit('trip'); } return {st:'pend'}; }).catch(function(){ return {st:'pend'}; }); }
/* βάση χωρίς τη συνάρτηση (πριν από το sql/2026-12-24-safety-contact.sql): άμεση εγγραφή όπως παλιά, αλλά ΠΟΤΕ κενό πεδίο και ποτέ από την Έναρξη */
function cSendOld(uid){ var cl=Cl(), d=load(), pe=d.cpend, body={updated_at:new Date().toISOString()}, n=0; ['email','tgCode','selfCode'].forEach(function(k){ if(pe.p[k]){ body[CSRV[k]]=pe.p[k]; n++; } });
  var gone=Object.keys(pe.p).filter(function(k){ return !pe.p[k]; }), fin=function(){ var q=load(); gone.forEach(function(k){ q[k]=pe.b[k]||''; }); delete q.cpend; q.cuid=uid; q.cAt=Date.now(); delete q.cleg; save(q); return {st:'ok'}; };
  if(!n){ fin(); if(gone.length) B.toast(T('Δεν σβήστηκε: ο server δεν δέχεται ακόμη σβήσιμο από την εφαρμογή.','Not removed: the server does not accept removal from the app yet.'),7000); return Promise.resolve(gone.length?{st:'fail',why:'old'}:{st:'ok'}); }
  return cl.rest('safety_contacts',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(body)}).then(fin,function(){ return {st:'pend'}; }); }
function cWho(c){ return c&&(c.name||c.email)||(c&&c.tg_chat_id?(c.tg_name||'Telegram'):T('καμία επαφή','no contact')); }
function cClash(c,uid){ if(cAsk||!B.sheet) return; cAsk=true; var d=load(), pe=d.cpend, FN={name:T('όνομα','name'),phone:T('τηλέφωνο','phone'),email:'email',tgCode:'Telegram',selfCode:'Telegram'}, mine=Object.keys(pe.p).map(function(k){ return FN[k]+': '+(pe.p[k]||T('(κενό)','(empty)')); }).join(' · '), sh,
    b1=h('button',{class:'btn pri full ccsrv',type:'button',text:T('Κράτα την επαφή του λογαριασμού','Keep the account’s contact')}), b2=h('button',{class:'btn full ccmine',type:'button',text:T('Κράτα τη δική μου αλλαγή','Keep my change')});
  b1.addEventListener('click',function(){ sh.close(); if(cUid()===uid) cDrop(c,uid); });
  b2.addEventListener('click',function(){ sh.close(); var q=load(); if(q.cpend&&q.cpend.uid===uid){ q.cpend.force=1; save(q); pullContact(); } });
  sh=B.sheet({stack:true,cls:'ccsheet',title:T('Η επαφή άλλαξε από άλλη συσκευή','Your contact was changed on another device'),onclose:function(){ cAsk=false; },body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},
    h('p',{class:'sub asksub',text:T('Στον λογαριασμό τώρα: ','On the account now: ')+cWho(c)+(c&&c.email&&c.name?' · '+c.email:'')+'. '+T('Η αλλαγή σου που δεν στάλθηκε: ','Your change that was not sent: ')+mine+'. '+T('Ώσπου να διαλέξεις, οι ειδοποιήσεις πηγαίνουν στην επαφή του λογαριασμού.','Until you choose, alerts go to the account’s contact.')}),b1,b2)}); }
/* επαφή από παλιά έκδοση (χωρίς cuid), μία φορά ανά κινητό: (1) ο λογαριασμός έχει ήδη επαφή → κρατιέται του λογαριασμού· όνομα / τηλέφωνο του κινητού τη συμπληρώνουν
   μόνο όταν τα email ταιριάζουν. (2) ο λογαριασμός είναι άδειος → ερώτηση «Να γίνει η Χ επαφή του λογαριασμού σου;». (3) τίποτα στο κινητό → δεν φτάνει εδώ. */
function cLegacy(d,c,uid){
  if(cHas(c)){ var lo=function(x){ return String(x||'').trim().toLowerCase(); }, same=!!d.email&&lo(d.email)===lo(c.email), fill={}, tell=(!!d.email&&!same)||(!d.email&&!!d.phone&&!!c.phone&&d.phone!==c.phone);
    if((same||(!d.email&&!c.email&&!!d.tgLinked&&!!c.tg_chat_id))&&!cOld){ if(!c.name&&d.name) fill.name=d.name; if(!c.phone&&d.phone) fill.phone=d.phone; }   /* και επαφή μόνο με Telegram και στις δύο πλευρές (agent βάσης P1) */
    cPut(c,uid); if(tell) B.toast(T('Κρατήθηκε η επαφή του λογαριασμού: ','Kept the account’s contact: ')+cWho(c),8000);
    if(Object.keys(fill).length){ var q=load(), b={}; Object.keys(fill).forEach(function(k){ b[k]=''; q[k]=fill[k]; }); q.cpend={uid:uid,rev0:+c.rev||0,p:fill,b:b,t:Date.now()}; save(q); return cSend(c,uid).then(function(){ return c; }); }
    return c; }
  /* η ερώτηση ανοίγει μόνη της μόνο όταν το κινητό έδειχνε κανάλι (email ή Telegram) που ο λογαριασμός δεν έχει: τότε νόμιζες ότι ειδοποιείται. Επαφή μόνο με τηλέφωνο δεν ειδοποιούνταν
     ούτε πριν· εκεί η ερώτηση φαίνεται στην κάρτα επαφής και στην Έναρξη, χωρίς να πετάγεται. */
  var q2=load(), urgent=!!(d.email||d.tgLinked); q2.cleg='ask'; q2.tgLinked=false; q2.tgName=''; q2.selfLinked=!!(c&&c.self_chat_id); save(q2); if(urgent&&!cLegAsked){ cLegAsked=true; setTimeout(function(){ cLegAskSheet(); },600); } return c; }
function cLegYes(){ var uid=cUid(), d=load(); if(!uid||d.cleg!=='ask') return Promise.resolve({st:'same'}); var p={}, b={}; ['name','phone','email'].forEach(function(k){ if(d[k]){ p[k]=d[k]; b[k]=''; } });
  delete d.cleg; d.cuid=uid; d.crev=0; d.cpend={uid:uid,rev0:0,p:p,b:b,t:Date.now()}; save(d); return cFlush(); }
function cLegNo(){ var uid=cUid(), d=load(); if(!uid||d.cleg!=='ask') return; CLOC.forEach(function(k){ delete d[k]; }); d.cuid=uid; d.crev=0; save(d); B.toast(T('Σβήστηκε από αυτό το κινητό.','Removed from this phone.'),4000); pullContact(); }
function cLegAskSheet(){ var d=load(); if(cAsk||!B.sheet||d.cleg!=='ask'||!cUid()) return; cAsk=true; var who=d.name||d.email||d.phone||T('η επαφή σου','your contact'), sh,
    b1=h('button',{class:'btn pri full clyes',type:'button',text:T('Ναι, επαφή του λογαριασμού','Yes, make it the account’s contact')}), b2=h('button',{class:'btn full clno',type:'button',text:T('Όχι, σβήσ’ την από το κινητό','No, remove it from this phone')});
  b1.addEventListener('click',function(){ sh.close(); cLegYes().then(function(r){ if(r&&r.st==='ok') B.toast('✓ '+who+T(': επαφή του λογαριασμού σου.',': your account’s contact.'),5000); else if(r&&r.st==='pend') B.toast(T('Αποθηκεύτηκε στο κινητό · θα σταλεί όταν βρεις σήμα','Saved on this phone · will be sent when you have signal'),6000); }); });
  b2.addEventListener('click',function(){ sh.close(); cLegNo(); });
  sh=B.sheet({stack:true,cls:'clsheet',title:T('Να γίνει επαφή του λογαριασμού σου;','Make it your account’s contact?'),onclose:function(){ cAsk=false; },body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},
    h('p',{class:'sub asksub',text:T('Η επαφή ασφαλείας «','The safety contact “')+who+T('» είναι αποθηκευμένη μόνο σε αυτό το κινητό και ο λογαριασμός σου δεν έχει επαφή. Ώσπου να απαντήσεις, δεν ειδοποιείται αυτόματα. Ως επαφή του λογαριασμού είναι η ίδια σε κάθε κινητό σου.','” is saved only on this phone and your account has no contact. Until you answer, they are not alerted automatically. As the account’s contact it is the same on every phone you use.')}),b1,b2)}); }
function cFlush(){ var cl=Cl(), d=load(), uid=cUid(); if(!d.cpend) return Promise.resolve({st:'same'}); if(!cl||d.cpend.uid!==uid) return Promise.resolve({st:'pend'});
  return cGet(cl).then(function(c){ if(cUid()!==uid) return {st:'pend'}; cSeen={uid:uid,ok:true,t:Date.now()}; return cSend(c,uid); },function(){ if(cUid()===uid){ cSeen={uid:uid,ok:false,t:Date.now()}; B.emit('trip'); } return {st:'pend'}; }); }
/* αλλαγή από την κάρτα «Επαφή ασφαλείας»: ch = μόνο τα πεδία που άλλαξαν. Γράφεται στο κινητό ως «εκκρεμεί» και φεύγει αμέσως αν υπάρχει σήμα. */
function cEdit(ch){ var d=load(), uid=cUid()||d.cuid||'', keys=Object.keys(ch||{});
  if(!uid){ keys.forEach(function(k){ d[k]=ch[k]; }); save(d); return Promise.resolve({st:keys.length?'local':'same'}); }   /* χωρίς λογαριασμό: μόνο στο κινητό */
  if(cUid()&&(!d.cuid||d.cleg==='ask')){ /* παλιά επαφή που δεν έχει κριθεί ακόμη: η αποθήκευση την κάνει επαφή του λογαριασμού, με όλα τα πεδία της */
    keys.forEach(function(k){ d[k]=ch[k]; }); var p0={}, b0={}; ['name','phone','email'].concat(keys.filter(function(k){ return k==='tgCode'||k==='selfCode'; })).forEach(function(k){ if(d[k]){ p0[k]=d[k]; b0[k]=''; } });
    delete d.cleg; d.cuid=uid; d.crev=+d.crev||0; if(Object.keys(p0).length) d.cpend={uid:uid,rev0:0,p:p0,b:b0,t:Date.now()}; save(d); return cFlush(); }
  var pe=d.cpend&&d.cpend.uid===uid?d.cpend:{uid:uid,rev0:+d.crev||0,p:{},b:{},t:0};
  keys.forEach(function(k){ if(!(k in pe.b)) pe.b[k]=d[k]||''; pe.p[k]=ch[k]||''; d[k]=ch[k]||''; });
  Object.keys(pe.p).forEach(function(k){ if(String(pe.p[k]||'')===String(pe.b[k]||'')){ delete pe.p[k]; delete pe.b[k]; } });
  pe.t=Date.now(); delete pe.force; if(Object.keys(pe.p).length) d.cpend=pe; else delete d.cpend; save(d);
  return cFlush(); }
/* ---------- δεύτερη ανοιχτή έξοδος στον ίδιο λογαριασμό (brief σημείο 17) ---------- */
function otherOpen(ms){ var cl=Cl(); if(!cl||navigator.onLine===false) return Promise.resolve(null);   /* null = δεν ξέρω (χωρίς σήμα ή αργή απάντηση) */
  var mine=(ls.get(PEND,[])||[]).concat([sid(load())]), q=cl.rest('safety_trips?select=id,status,due_at,created_at,alerted_at&status=in.(active,alerted)&order=created_at.desc&limit=5').then(function(r){ return r.json(); })
    .then(function(a){ return Array.isArray(a)?a.filter(function(x){ return x&&typeof x.id==='string'&&(x.status==='active'||x.status==='alerted')&&mine.indexOf(x.id)<0; }):null; }).catch(function(){ return null; });
  return ms?Promise.race([q,new Promise(function(res){ setTimeout(function(){ res(null); },ms); })]):q; }
var coCol=true;
/* «Εκείνη τελείωσε»: κλείνει την έξοδο της άλλης συσκευής και γράφει closed_other, ώστε το upsert εκείνης να μην την ξανανοίξει. alerted → χωρίς done_sent (η επαφή παίρνει «γύρισε»). */
function closeOther(rows){ var cl=Cl(); if(!cl) return Promise.resolve(false);
  var one=function(id){ var q='safety_trips?id=eq.'+encodeURIComponent(id), at=new Date().toISOString(), P=function(cond,body){ return cl.rest(q+cond,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(coCol?Object.assign({closed_other:at},body):body)}); },
      /* η επαφή έχει ήδη ειδοποιηθεί (alerted, ή active με alerted_at: το upsert της άλλης συσκευής ξαναγράφει «active» πάνω σε alerted) → κλείνει ΧΩΡΙΣ done_sent, ώστε να πάρει «γύρισε».
         Αν ο server την κάνει alerted ανάμεσα στα δύο PATCH, η ανάγνωση τη βρίσκει ανοιχτή και γίνεται δεύτερος γύρος. */
      run=function(){ return P('&status=in.(active,alerted)&alerted_at=not.is.null',{status:'done'}).then(function(){ return P('&status=eq.alerted',{status:'done'}); }).then(function(){ return P('&status=eq.active&alerted_at=is.null',{status:'done',done_sent:true}); }); },
      chk=function(){ return cl.rest(q+'&select=status').then(function(r){ return r.json(); }).then(function(a){ var st=Array.isArray(a)&&a[0]&&a[0].status; return Array.isArray(a)&&(!a.length||(st!=='active'&&st!=='alerted')); }); },
      go=function(){ return run().catch(function(e){ if(!coCol||!cMiss(e)) throw e; coCol=false; return run(); }).then(chk); };
    return go().then(function(ok){ return ok||go(); }).catch(function(){ return false; }); };
  return Promise.all(rows.map(function(r){ return one(r.id); })).then(function(ok){ return ok.every(Boolean); }); }
/* after = η νέα έξοδος τρέχει ήδη: τότε «Πίσω» = «Κράτα και τις δύο», η έξοδος δεν σταματά */
function o2Sheet(rows,after,cb){ if(!B.sheet||!rows.length) return; var d=load(), who=cView(d).name||T('Η επαφή σου','Your contact'), al=rows.some(function(r){ return r.status==='alerted'||!!r.alerted_at; }), dt=function(ms){ return new Date(ms).toDateString()===new Date().toDateString()?hm(ms):dueTxt(ms); }, sh, done=false, body=h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}});
  rows.slice(0,3).forEach(function(r){ var c0=Date.parse(r.created_at), du=Date.parse(r.due_at); body.append(h('p',{class:'sub asksub o2ln',text:T('Άλλη συσκευή','Another device')+(isFinite(c0)?' · '+T('ξεκίνησε ','started ')+dt(c0):'')+(isFinite(du)?' · '+T('επιστροφή ','back ')+dt(du):'')})); });
  if(al) body.append(h('p',{class:'trhint warn o2al',text:who+T(' έχει ήδη ειδοποιηθεί ότι δεν γύρισες.',' has already been told you are not back.')}));
  var b1=h('button',{class:'btn full o2end',type:'button',text:after?T('Κλείσε την άλλη έξοδο','Close the other trip'):T('Κλείσε την άλλη έξοδο · ξεκίνα νέα','Close the other trip · start a new one')}),
      b2=h('button',{class:'btn full o2both',type:'button',text:T('Κράτα και τις δύο','Keep both')}), b3=h('button',{class:'linkbtn o2back',type:'button',text:T('Πίσω','Back')}), fin=function(how){ if(done) return; done=true; sh.close(); if(cb) cb(how); };
  /* Ε1.10 (Dinos 24/12 16:15 «Ναι», μετά από 2 agents + ChatGPT): η άλλη έξοδος μπορεί να είναι άλλου ανθρώπου που είναι ακόμη στη θάλασσα. Η ερώτηση το λέει, τονισμένο είναι το «Κράτα την ανοιχτή»,
     και το ✕ δεν κλείνει τίποτα. */
  var sure=function(){ return new Promise(function(res){ var ans=false, cs, k=h('button',{class:'btn pri full o2keep',type:'button',text:T('Κράτα την ανοιχτή','Keep it open')}), x=h('button',{class:'btn full o2close',type:'button',text:T('Κλείσε την έξοδο','Close the trip')});
    k.addEventListener('click',function(){ cs.close(); }); x.addEventListener('click',function(){ ans=true; cs.close(); });
    cs=B.sheet({stack:true,cls:'o2sure',title:T('Να κλείσει η άλλη έξοδος;','Close the other trip?'),onclose:function(){ res(ans); },body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},
      h('p',{class:'sub asksub',text:T('Αν κάποιος είναι ακόμη στη θάλασσα με το άλλο κινητό, μην την κλείσεις. ','If someone is still at sea with the other phone, do not close it. ')+(al?T('Οι ειδοποιήσεις θα σταματήσουν και ','The alerts will stop and ')+(cView(d).name||T('η επαφή σου','your contact'))+T(' θα λάβει μήνυμα ότι γύρισες.',' will get a message that you are back.'):who+T(' δεν θα ειδοποιηθεί για αυτήν.',' will not be alerted about it.'))}),k,x)   /* ήδη ειδοποιημένη επαφή: όχι «δεν θα ειδοποιηθεί» (θα πάρει «γύρισε») */}); }); };
  b1.addEventListener('click',function(){ sure().then(function(y){ if(!y) return; b1.disabled=true; b2.disabled=true; b1.textContent=T('Κλείνω…','Closing…');
    closeOther(rows).then(function(ok){ if(ok){ B.toast(al?T('Έκλεισε. Η επαφή σου μαθαίνει ότι γύρισες.','Closed. Your contact is being told you are back.'):T('Η άλλη έξοδος έκλεισε.','The other trip is closed.'),5000); fin('closed'); return; }
      b1.disabled=false; b2.disabled=false; b1.textContent=T('Δοκίμασε ξανά','Try again'); B.toast(T('Δεν έκλεισε (χωρίς σήμα;). Η επαφή σου μπορεί να ειδοποιηθεί για εκείνη.','It did not close (no signal?). Your contact may be alerted about it.'),8000); }); }); });
  b2.addEventListener('click',function(){ fin('both'); }); b3.addEventListener('click',function(){ if(after) fin('both'); else { done=true; sh.close(); } });
  body.append(b1,b2,h('small',{class:'sub o2nt',text:who+T(' θα ειδοποιηθεί για όποια δεν κλείσει.',' will be alerted about whichever is not closed.')}),after?null:b3);   /* μετά την έναρξη δεν υπάρχει «Πίσω»: το ✕ = «Κράτα και τις δύο» */
  sh=B.sheet({stack:true,cls:'o2sheet',title:T('Υπάρχει ήδη ανοιχτή έξοδος','There is already an open trip'),body:body,onclose:function(){ if(!done&&after){ done=true; if(cb) cb('both'); } }}); }
/* μετά την έναρξη (και όταν γυρίσει το σήμα): πιάνει την έναρξη χωρίς σήμα και δύο κινητά που ξεκινούν μαζί */
function o2After(){ var s=load(); if(!s.active||s.fromWatch||s.o2===2||!Cl()) return Promise.resolve();
  return otherOpen(0).then(function(rows){ var q=load(); if(!q.active||q.id!==s.id||rows===null) return; var seen=q.o2ids||[], nw=rows.filter(function(r){ return seen.indexOf(r.id)<0; });
    q.o2=2; q.o2ids=seen.concat(nw.map(function(r){ return r.id; })).slice(-10); save(q); if(nw.length) o2Sheet(nw,true,null); }); }
/* η έξοδος αυτής της συσκευής έκλεισε από άλλη («Εκείνη τελείωσε»): τη μαθαίνει στον κύκλο και τελειώνει τοπικά */
var coAt=0, coOK=true;
function coCheck(){ var s=load(), cl=Cl(); if(!coOK||!cl||!s.active||!s.onSrv||navigator.onLine===false) return Promise.resolve(); coAt=Date.now();
  return cl.rest('safety_trips?id=eq.'+encodeURIComponent(sid(s))+'&select=status,closed_other').then(function(r){ return r.json(); }).then(function(a){ var r=Array.isArray(a)&&a[0], q=load();
    if(!r||!r.closed_other||r.status==='active'||r.status==='alerted'||!q.active||q.id!==s.id||sid(q)!==sid(s)) return; q.closedOther=1; save(q); var t0=hm(q.start||Date.now()); back();
    var n9=0, iv9=setInterval(function(){ if(load().active&&++n9<20) return; clearInterval(iv9); vib([200,100,200]); if(B.sheet) B.sheet({stack:true,cls:'cosheet',title:T('Η έξοδος έκλεισε από άλλη συσκευή','The trip was closed from another device'),body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},
      h('p',{class:'sub asksub',text:T('Η έξοδος που ξεκίνησε εδώ στις ','The trip started here at ')+t0+T(' έκλεισε από άλλη συσκευή του λογαριασμού σου. Η επαφή σου δεν ειδοποιείται πια για αυτήν. Αν είσαι ακόμη έξω, ξεκίνα νέα έξοδο.',' was closed from another device on your account. Your contact is no longer alerted about it. If you are still out, start a new trip.')}))}); },450); },
  function(e){ if(cMiss(e)) coOK=false; }); }
/*@@CONTACT-END*/
/* m14 (Μ1.57, ⚠ ασφάλεια): η απάντηση του server αφορά ΜΟΝΟ ό,τι στάλθηκε. Πριν, αργή απάντηση παλιάς εξόδου (ή της ίδιας πριν από SOS, παράταση, τέλος) σημείωνε τη ΝΕΑ κατάσταση ως «έφτασε»,
   ενώ η δική της αποστολή είχε αποτύχει, και δεν ξαναστελνόταν. pushSig = έξοδος + γενιά (hbk: νέο σε κάθε Έναρξη, και με ίδιο id) + όσα κρίνουν την ειδοποίηση. */
function pushUid(){ try{ return (Cl()&&Cl().session()||{}).uid||''; }catch(e){ return ''; } }
function pushSig(s){ return [s.id,s.hbk||'',s.active?1:0,dueFor(s),s.sosAt||0].join('|'); }
/* m14 (DOT-M14-REVIEW-01): η έξοδος ανήκει στον λογαριασμό που την ξεκίνησε (tuid)· το SOS σε όποιον το πάτησε (sosU)· χωρίς σημάδι είναι άγνωστο ποιανού είναι: μένει στο κινητό και δεν στέλνεται με κανέναν. Με άλλον συνδεδεμένο δεν στέλνεται τίποτα γι' αυτήν. */
function tripU(s){ return s.sosAt&&s.sosU?s.sosU:s.tuid||''; }
function tripMine(s,u){ return !!u&&tripU(s)===u; }
/* η (τελειωμένη) έξοδος που βρίσκεται στη θέση αυτού του λογαριασμού είναι άλλου; */
function tripAway(s){ var SL=B.store&&B.store.tripSlot, w=SL&&s.id?SL.own(s):''; return !!w&&w!==SL.me(); }
function tripGen(s){ return String(s.hbk||'').slice(0,8); }   /* γενιά της Έναρξης, όχι ολόκληρο το κλειδί */
var ackU='';   /* ποια κατάσταση επιβεβαιώθηκε τελευταία, και με ποιον λογαριασμό */
/* DOT-398-FINAL-1 (⚠ ασφάλεια): αν το κινητό αρνήθηκε να γράψει το τέλος, στο επόμενο άνοιγμα η έξοδος φορτώνεται ξανά «ενεργή» ενώ ο server την έχει τελειωμένη. Πριν σταλεί ΠΡΩΤΗ φορά «ενεργή» σε αυτό το άνοιγμα,
   ρωτάμε τον server για την ίδια έξοδο και την ίδια γενιά (hbk). Τελειωμένη → κλείνει εδώ, δεν ξανανοίγει ποτέ εκεί. Άγνωστο / χωρίς σήμα → δεν στέλνεται τίποτα, ξαναρωτά. SOS, MOB, άλλη / αβέβαιη γενιά ή γραμμή που λείπει → δεν κλείνει σιωπηλά, ρωτά.
   Έξοδος που ξεκίνησε σε αυτό το άνοιγμα είναι αληθινά ενεργή: GV, χωρίς ερώτηση. Το SOS δεν περιμένει ποτέ τον έλεγχο. */
var GV={}, GS={}, GN={}, GU={}, gQ=null, gQk='', gAsk='';
function gKey(s){ return s.id+'|'+(s.hbk||'')+'|'+pushUid(); }   /* έξοδος + γενιά + λογαριασμός */
function gLive(s){ if(s&&s.id){ var k=gKey(s); GV[k]='n'; GS[k]=1; } }   /* μόλις ξεκίνησε: πρώτη εγγραφή μόνο αν δεν υπάρχει γραμμή (INSERT), μετά ακριβής γενιά */
/* ρητή πράξη του ανθρώπου (SOS, «Αναίρεση», «Είμαι ακόμη έξω»): 'x' = μόνο πάνω στη ΔΙΚΗ ΤΗΣ γενιά, σε όποια κατάσταση κι αν είναι */
function gExp(s){ var k=gKey(s); if(GV[k]!=='n') GV[k]='x'; }
function gGet(s,who){ var cl=Cl(), u='safety_trips?id=eq.'+encodeURIComponent(sid(s))+'&select=', J=function(r){ return r.json(); }; return cl.rest(u+'status,hb_key',{as:who}).then(J,function(e){ if(!/42703|42501|PGRST204/.test(String(e&&e.message||e))) throw e; return cl.rest(u+'status',{as:who}).then(J); }); }
function gEm(s){ var a=ls.get('alkyon-mobat',null), e=+ls.get('alkyon-mobend',0)||0; return !!s.sosAt||(Array.isArray(a)&&a.some(function(t){ return t>=(+s.start||0)&&t>e; })); }
/* → true: στείλε· false: όχι τώρα. GV: 's' = ο server την έχει ανοιχτή με την ίδια γενιά · 'n' = πρώτη εγγραφή: ξεκίνησε εδώ, ή ο server δεν την έχει και τίποτα δεν λέει ότι είχε σταλεί · 'x' = ρητή πράξη */
function gate(s,who){ var k=gKey(s); if(GV[k]) return Promise.resolve(true); if(gQ&&gQk===k) return gQ; gQk=k;
  gQ=gGet(s,who).then(function(a){ if(!Array.isArray(a)) throw new Error('gate'); var q=load(), r=a[0], st; if(!q.active||gKey(q)!==k) return false; if(GV[k]) return true;
    if(!a.length){ if(q.onSrv||q.pgStart||q.synced===true){ gateAsk(q,'miss'); return false; } GV[k]='n'; return true; }   /* είχε σταλεί και τώρα λείπει: ίσως σβήστηκε, ίσως δεν φαίνεται → ρωτά */
    st=r&&r.status; if(['active','alerted','done','superseded'].indexOf(st)<0) throw new Error('gate');   /* άγνωστη κατάσταση: δεν στέλνεται, ξαναρωτά */
    if(!q.hbk||r.hb_key!==q.hbk){ gateAsk(q,!r.hb_key&&(st==='active'||st==='alerted')?'unk':'gen'); return false; }   /* άλλη ή άγνωστη γενιά: το τυχαίο κλειδί δεν λέει ποια είναι νεότερη → μόνο ο άνθρωπος */
    if(st==='active'||st==='alerted'){ GV[k]='s'; GS[k]=1; return true; }
    if(st==='superseded'){ gateAsk(q,'gen'); return false; }
    if(B.tripWatchPending&&B.tripWatchPending()){ gOff(k); return false; }   /* τέλος από το ρολόι: ρωτά ήδη εκείνο */
    /* την έκλεισε άλλη συσκευή → το λέει το coCheck. Σιωπηλά κλείνει μόνο ό,τι βρέθηκε τελειωμένο στο ΠΡΩΤΟ κοίταγμα· έξοδος που έτρεχε εδώ και τελείωσε αλλού → ρωτά */
    return Promise.resolve(coCheck()).catch(function(){}).then(function(){ var z=load(); if(!z.active||gKey(z)!==k||z.closedOther) return false; if(gEm(z)||GS[k]) gateAsk(z,'done'); else gateClose(z); return false; }); })
    .catch(function(){ gOff(k); return false; }).then(function(v){ gQ=null; gQk=''; return v; }); return gQ; }
function gOff(k){ var q=load(); srv=''; if(q.active&&gKey(q)===k&&q.synced!==false){ q.synced=false; save(q); } }   /* ποτέ «✓ προστατευμένη» όσο δεν είναι βέβαιο */
var locEnd='', locTx='';   /* τέλος ΜΟΝΟ στο κινητό: ο server δεν έχει δική της ανοιχτή γραμμή, άρα ούτε αποστολή ούτε ουρά (θα έκλεινε άλλη γενιά) */
function gateLoc(q,at,tx){ locEnd=q.id+'|'+q.hbk; locTx=tx||''; back(at||undefined); }
function gateClose(q){ quietEnd=true; gateLoc(q,q.last&&+q.last.t>q.start?+q.last.t:0,T('Η έξοδος είχε ήδη τελειώσει. Έκλεισε και σε αυτό το κινητό.','The trip had already ended. It is now closed on this phone too.')); }
/* νέα δήλωση με νέο id και νέο κλειδί στον server: η άλλη γραμμή του δεν αγγίζεται. ΜΙΑ εγγραφή στο κινητό, το τοπικό id μένει: δεν υπάρχει τίποτα να μεταφερθεί, άρα ούτε να χαθεί στη μέση. null = δεν γράφτηκε, τίποτα δεν άλλαξε */
function reGen(s){ var n=Object.assign({},s,{srvId:'trip-'+Date.now().toString(36)+hexKey().slice(0,4),nid:(s.nid||[]).concat([[sid(s),nSince()]]).slice(-5),nho:1,hbk:hexKey(),onSrv:0,synced:undefined,pgStart:0,pgEnd:0,hbu:0,extN:null,o2:2}), z; delete n.closedOther; if(ls.set(KEY,n)===false||(z=load()).srvId!==n.srvId||z.hbk!==n.hbk) return null; gLive(n);
  B.emit('trip'); try{ nativeStart(n); }catch(e){} return n; }
/* η αποστολή δεν βρήκε τη γραμμή που περίμενε (e.gate). SOS: δεν περιμένει κανέναν έλεγχο: ίδια γενιά → πρώτη εγγραφή → νέα δήλωση. Τέλος: κλειστό εκεί μόνο αν ο server δεν έχει δική της γραμμή */
function gMiss(s,sig,who,m){ var k=gKey(s), q=load(), on=function(){ var z=load(); return pushSig(z)===sig&&pushUid()===who?z:null; }; if(!on()) return;
  if(s.active){ if(GV[k]&&GV[k]!==m) return pushTrip(); /* άλλη αποστολή πρόλαβε */ if(s.sosAt&&m!=='s'){ if(!GN[k]){ GN[k]=1; GV[k]=m==='x'?'n':'x'; return pushTrip(); } if(reGen(q)) return pushTrip(); }   /* και οι δύο δρόμοι δοκιμάστηκαν μία φορά (χαμένη απάντηση = δική της γραμμή) */
    if(GV[k]===m) delete GV[k]; gOff(k); return; }
  return gGet(s,who).then(function(a){ var z=on(), r=Array.isArray(a)?a[0]:null; if(!z) return; if(Array.isArray(a)&&!a.length&&Date.now()-(GU[k]||0)<120000){ z.synced=false; save(z); return; }   /* η πρώτη εγγραφή έφυγε και δεν απάντησε: ίσως φτάσει ακόμη */
    if(Array.isArray(a)&&(!a.length||(r&&(['active','alerted'].indexOf(r.status)<0||(s.hbk&&r.hb_key&&r.hb_key!==s.hbk))))){ z.synced=true; z.onSrv=0; } else { z.synced=false; if(r&&(!s.hbk||!r.hb_key)) z.bare=1; /* ανοιχτή, χωρίς κλειδί να συγκριθεί: μόνο με ρητό «Ναι» (claim) */ } save(z); },function(){ var z=on(); if(z&&z.synced!==false){ z.synced=false; save(z); } }); }
function gateAsk(q,why){ var k=gKey(q); gOff(k); if(gAsk===k||!B.sheet) return; gAsk=k; var same=function(){ var z=load(); return z.active&&gKey(z)===k?z:null; }, sos112=T(' Σε κίνδυνο κάλεσε 112 ή VHF 16.',' In danger, call 112 or VHF 16.'), sh=B.sheet({stack:true,cls:'cosheet',title:T('Είσαι ακόμη έξω;','Are you still out?'),onClose:function(){ setTimeout(function(){ if(gAsk===k) gAsk=''; },60000); },body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},
    h('p',{class:'sub asksub',text:(why==='done'?T('Ο server έχει αυτή την έξοδο ως τελειωμένη, ενώ εδώ φαίνεται ανοιχτή. Ώσπου να απαντήσεις, η επαφή σου ΔΕΝ ειδοποιείται αυτόματα.','The server has this trip as ended, but here it looks open. Until you answer, your contact is NOT alerted automatically.')
      :why==='miss'?T('Δεν μπορώ να επιβεβαιώσω τη δήλωσή σου στον server. Ώσπου να απαντήσεις, μη βασίζεσαι στην αυτόματη ειδοποίηση της επαφής σου.','I cannot confirm your trip on the server. Until you answer, do not rely on your contact being alerted automatically.')
      :T('Ο server έχει άλλα στοιχεία για αυτή την έξοδο. Ώσπου να απαντήσεις, μη βασίζεσαι στην αυτόματη ειδοποίηση της επαφής σου.','The server has different details for this trip. Until you answer, do not rely on your contact being alerted automatically.'))+sos112}),
    h('button',{type:'button',class:'btn full',text:T('Ναι, είμαι ακόμη έξω','Yes, I am still out'),onclick:function(){ var z=same(); gAsk=''; if(sh&&sh.close) sh.close(); if(!z) return;
      if(why==='done') gExp(z); else if(why==='miss') GV[k]='n'; else if(!reGen(z)){ B.toast('⚠ '+T('Δεν αποθηκεύτηκε στο κινητό. Ελευθέρωσε χώρο και δοκίμασε ξανά. Το SOS λειτουργεί.','Not saved on the phone. Free some space and try again. SOS still works.'),12000); return; } pushTrip(); }}),
    h('button',{type:'button',class:'btn full ghost',text:T('Όχι, έχω γυρίσει','No, I am back'),onclick:function(){ var z=same(); if(sh&&sh.close) sh.close(); if(z){ if(why==='unk') back(); else gateLoc(z); } gAsk=''; }}))}); }   /* 'unk': ανοιχτή γραμμή χωρίς κλειδί, ίσως δική της → κανονικό τέλος: δεν την αγγίζει, αλλά μένει η ένδειξη ότι δεν επιβεβαιώθηκε */
var hbkOK=true;
/* r-sos (15/12/2026): γλώσσα, ζώνη ώρας, αριθμός έκτακτης ανάγκης της χώρας και τύπος εξόδου, για σωστά μηνύματα στην επαφή.
   Αν ο server δεν έχει ακόμα τις στήλες (sql/2026-12-15-safety-locale.sql), όπως πριν (ένα σφάλμα στήλης → χωρίς αυτά για τη συνεδρία). */
var locOK=true;
function safeLoc(s){ var o={lang:B.EN?'en':'el',prof:s.prof||(B.profBase?B.profBase():null)||null}; try{ o.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||null; }catch(e){}
  try{ var p=s.last||(s.cond0&&s.cond0.lat!=null?{lat:s.cond0.lat,lon:s.cond0.lon}:null), e=B.sosNear&&B.sosNear.em?B.sosNear.em(p):null; o.em=e&&e.call&&e.call[0]||null; }catch(x){}
  /* ίδιοι κανόνες με τον server (safety_trips_locale_ok): ό,τι δεν ταιριάζει δεν στέλνεται, για να μη χαθεί ποτέ η δήλωση εξόδου */
  if(['boat','shore','lake','spear'].indexOf(o.prof)<0) o.prof=null; if(!/^\+?\d{2,15}$/.test(String(o.em||''))) o.em=null; if(!o.tz||String(o.tz).length>64) o.tz=null; return o; }
function pushTrip(noExt){
  var s=load(), cl=Cl(); if(!s.id||!cl) return Promise.resolve();
  if((!s.noAlert||s.sosAt)&&!tripMine(s,pushUid())){ if(s.synced!==false){ s.synced=false; save(s); } srv=''; return Promise.resolve(); }   /* δεν έφτασε, και δεν το στέλνει άλλος: περιμένει τον δικό της λογαριασμό */
  if(s.active&&!(s.noAlert&&!s.sosAt)&&!GV[gKey(s)]) return gate(s,pushUid()).then(function(ok){ if(ok) return pushTrip(noExt); });
  /* r-overdue Α2: παράταση που δεν έχει φτάσει → πρώτα η διαδρομή «ext» (μήνυμα στην επαφή), μετά η έξοδος */
  if(noExt!==1&&s.active&&extOpen(s.extN)&&extWant(s)){ var again=function(){ return pushTrip(1); }; return sendExt().then(again,again); }
  if(s.noAlert&&!s.sosAt){ srv=''; return Promise.resolve(); }
  var sig=pushSig(s), who0=pushUid();
  var base={id:sid(s),user_name:(cl.session().name)||'',route:s.route||'',due_at:new Date(dueFor(s)).toISOString(),status:s.active?'active':'done',
    last_lat:s.last?s.last.lat:null,last_lon:s.last?s.last.lon:null,last_at:s.last?new Date(s.last.t).toISOString():null};
  if(s.noAlert&&s.sosAt) base.start_sent=true;
  var ext=Object.assign({},base,{battery:battPct(),hb_at:new Date().toISOString(),silence_min:s.noAlert?0:(s.sil||0)});
  /* 1.14.83 (P0.7): και το κλειδί του παλμού (native GPS)· αν ο server δεν έχει ακόμα τη στήλη, όπως πριν */
  var extK=s.hbk?Object.assign({},ext,{hb_key:s.hbk}):null;
  /* DOT-398-FINAL-2 / 3 / 4: κάθε έξοδος γράφει ΜΟΝΟ πάνω στη γραμμή με το ίδιο id και το ίδιο κλειδί γενιάς, και η απάντηση πρέπει να είναι αυτή ακριβώς η γραμμή. Ποτέ upsert: ούτε άλλη γενιά ούτε γραμμή που τελείωσε στο μεταξύ πατιέται */
  var gk=gKey(s), gm=s.active?GV[gk]:'e', gErr=function(){ var e=new Error('gate'); e.gate=1; return e; };
  var post=function(o){ if(gm==='n'){ GU[gk]=Date.now(); return cl.rest('safety_trips',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(o),as:who0}).then(function(){ if(!o.hb_key||o.hb_key!==s.hbk){ GV[gk]=''; throw new Error('nokey'); }   /* γράφτηκε χωρίς γενιά (server χωρίς τη στήλη): δεν επιβεβαιώνεται ποτέ ως «έφτασε» */ GV[gk]='s'; GN[gk]=0; GU[gk]=0; },function(e){ var t=String(e&&e.message||e); if(/HTTP \d/.test(t)) GU[gk]=0; throw /23505/.test(t)?gErr():(GN[gk]=0,e); }); }   /* απλό INSERT: αν υπάρχει γραμμή με αυτό το id, ο server αρνείται (409) και δεν αλλάζει τίποτα */
    return cl.rest('safety_trips?id=eq.'+encodeURIComponent(sid(s))+'&hb_key=eq.'+encodeURIComponent(s.hbk||'')+(gm==='s'?'&status=in.(active,alerted)':'')+'&select=id,hb_key,status',{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(o),as:who0})
      .then(function(r){ return r.json(); }).then(function(a){ var w=Array.isArray(a)&&a.length===1&&a[0]; if(!w||w.id!==sid(s)||w.hb_key!==s.hbk||w.status!==o.status) throw gErr(); if(s.active){ GV[gk]='s'; GS[gk]=1; GN[gk]=0; } }); };
  /* 21/11/2026: πιο απλή μορφή ΜΟΝΟ όταν ο server απαντά ότι λείπει στήλη (PGRST204 / 42703). Πριν, ένα σφάλμα δικτύου έστελνε την έξοδο ΧΩΡΙΣ το κλειδί
     του παλμού (ο server απέρριπτε μετά τον παλμό του κινητού → πιθανή ψεύτικη ειδοποίηση σιωπής, με κλειδωμένη οθόνη δεν ξαναστελνόταν) και
     έκλεινε για όλη τη συνεδρία την αποστολή μπαταρίας/παλμού/σιωπής (extOK). Τώρα ένα σφάλμα δικτύου ή server αφήνει την έξοδο «μη συγχρονισμένη»
     και ξαναστέλνεται ολόκληρη (tick / online). */
  var SKIP={}, schema=function(e){ return /PGRST204|42703/.test(String(e&&e.message||e)); };
  var full=extK&&hbkOK?extK:extOK?ext:base;
  return (locOK?post(Object.assign({},full,safeLoc(s))):Promise.reject(SKIP)).catch(function(e){ if(e!==SKIP){ if(!schema(e)) throw e; var m=String(e&&e.message||e); if(/hb_key/.test(m)) hbkOK=false; else if(/battery|hb_at|silence_min/.test(m)) extOK=false; else locOK=false; } return extK&&hbkOK?post(extK):Promise.reject(SKIP); })
    .catch(function(e){ if(e!==SKIP){ if(!schema(e)) throw e; if(/hb_key/.test(String(e&&e.message||e))) hbkOK=false; } return extOK?post(ext):Promise.reject(SKIP); })
    .catch(function(e){ if(e!==SKIP){ if(!schema(e)) throw e; extOK=false; } return post(base); })
    .then(function(){ var c0=load();
      if(pushUid()!==who0){ if(c0.id!==s.id&&s.active) pendAdd(sid(s),who0,s.hbk); return; }   /* μπήκε άλλος λογαριασμός ή βγήκε: η απάντηση δεν αφορά αυτόν που είναι τώρα μέσα */
      if(pushSig(c0)!==sig){
        /* άλλη έξοδος: τίποτα στη νέα. Αν η παλιά είχε σταλεί ανοιχτή, ίσως γράφτηκε στον server μετά το κλείσιμό της → κλείνει μέσα από την ουρά (αλλιώς ψεύτικη ειδοποίηση) */
        if(c0.id!==s.id){ if(s.active){ pendAdd(sid(s),who0,s.hbk); return pendFlush(); } return; }
        /* ίδια έξοδος, παλιότερη κατάσταση: ο server την ξέρει, αλλά μπορεί να κράτησε την παλιά → ξαναστέλνεται η τωρινή */
        if(c0.hbk===s.hbk) c0.onSrv=1; c0.synced=false; save(c0); return pushTrip(); }
      srv=s.active?T('Η δήλωση έφτασε στον server: η επαφή θα ειδοποιηθεί αυτόματα αν κάτι δεν πάει καλά.','The plan reached the server: your contact will be alerted automatically if something goes wrong.'):'';
      var q=load(), z0=function(k){ var z=load(); if(z.id===q.id&&z.hbk===q.hbk&&pushUid()===who0){ z[k]=0; save(z); } }; ackU=sig+'|'+who0; q.synced=true; if(!q.tuid&&!q.sosAt) q.tuid=who0; if(q.active) q.onSrv=1;
      if(q.extN&&q.extN.st==='pend'&&!extWant(q)) q.extN.st=alertOn(q)?'srv':'local';   /* r-overdue: παράταση που δεν πάει από τη διαδρομή «ext» */
      if(q.active&&!q.pgStart){ q.pgStart=1; save(q); fn('trip',sid(q),'start').catch(function(){ z0('pgStart'); }); }
      else if(!q.active&&q.pgStart&&!q.pgEnd){ q.pgEnd=1; save(q); fn('trip',sid(q),'end').catch(function(){ z0('pgEnd'); }); }
      else save(q);
      nativeSync(); /* 1.14.95 */ })
    .catch(function(e){ if(e&&e.gate) return gMiss(s,sig,who0,gm); var q=load(); if(pushSig(q)!==sig) return; /* η αποτυχία αφορά παλιά κατάσταση: την τωρινή την κρίνει η δική της αποστολή */ var u1=pushUid(); if(u1!==who0&&ackU===sig+'|'+u1) return; /* ο τωρινός λογαριασμός την έστειλε ήδη ο ίδιος (SOS) */ q.synced=false; save(q); srv=T('Δεν έφτασε στον server (έλεγξε τη σύνδεση). Η υπενθύμιση στο κινητό δουλεύει κανονικά.','It did not reach the server (check your internet). The reminder on your phone still works.'); });
}
/* άμεση ειδοποίηση επαφής μέσω του quick-processor (αλλιώς τη στέλνει ο server στην επόμενη επανάληψη) */
function fn(action,id,phase){ var s=B.cloud.session(); if(!s) return Promise.reject();
  return fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/quick-processor',{method:'POST',headers:{apikey:'sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA','Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify({action:action,id:id,phase:phase})}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); }); }

/* ---------- μηνύματα (WhatsApp / SMS) ---------- */
function plan(s,kind){
  var link=mapLink(s.last), t;
  if(kind==='sos'&&wNoDue(s)) t=T('ΒΟΗΘΕΙΑ (Alkyon): είμαι έξω για ψάρεμα και χρειάζομαι βοήθεια','HELP (Alkyon): I am out fishing and I need help')+(s.route?T(' (διαδρομή: ',' (route: ')+s.route+')':'')+'.';
  else if(kind==='sos') t=T('ΒΟΗΘΕΙΑ (Alkyon): δεν έχω επιστρέψει ακόμα και είχα δηλώσει επιστροφή στις ','HELP (Alkyon): I have not returned yet and I had declared my return at ')+hm(s.due)+(s.route?T(' (διαδρομή: ',' (route: ')+s.route+')':'')+'.';
  else if(wNoDue(s)) t=T('Σχέδιο εξόδου (Alkyon): ψαρεύω','Trip plan (Alkyon): fishing')+(s.route?' – '+s.route:'')+T('. Ξεκίνησα ','. I started ')+(new Date(s.start).toDateString()===new Date().toDateString()?T('στις ','at ')+hm(s.start):(EN?dueTxt(s.start):dueTxt(s.start).replace(/^./,function(c){ return c.toLowerCase(); })))+ /* έξοδος που πέρασε τα μεσάνυχτα: «χθες · 23:10» */T('. Η εφαρμογή δεν θα σε ειδοποιήσει αν αργήσω. Θα σου πω πότε υπολογίζω να γυρίσω. Αν πιστεύεις ότι κινδυνεύω, κάλεσε το ','. The app will not alert you if I am late. I will tell you when I expect to be back. If you think I am in danger, call ')+emNum(s)+'.';
  else t=T('Σχέδιο εξόδου (Alkyon): ψαρεύω','Trip plan (Alkyon): fishing')+(s.route?' – '+s.route:'')+T('. Επιστροφή στις ','. Return at ')+hm(s.due)+'.'
    +T(' Αν δεν γυρίσω ως τότε και δεν απαντώ, κάλεσε το ',' If I am not back by then and do not answer, call ')+emNum(s)+'.';   /* r-overdue Α4: ο αριθμός της χώρας, όχι πάντα 112 */
  if(link) t+=T(' Τελευταία θέση',' Last position')+(s.last&&s.last.t?' ('+hm(s.last.t)+')':'')+': '+link;
  return t;
}
function emNum(s){ try{ var p=s.last||(s.cond0&&s.cond0.lat!=null?{lat:s.cond0.lat,lon:s.cond0.lon}:null)||(B.lastPos&&B.lastPos()), e=B.sosNear&&B.sosNear.em?B.sosNear.em(p):null, n=e&&e.call&&e.call[0]; if(/^\+?\d{2,15}$/.test(String(n||''))) return String(n); }catch(x){} return '112'; }
function send(s,kind,via){ var text=plan(s,kind), phone=(s.phone||'').replace(/[^\d+]/g,''), digits=phone.replace(/^\+/,'');
  if(via==='wa'&&digits) window.open('https://wa.me/'+digits+'?text='+encodeURIComponent(text),'_blank');
  else if(via==='sms'&&phone) window.location.href='sms:'+phone+'?&body='+encodeURIComponent(text);
  else if(navigator.share) navigator.share({text:text}).catch(function(){});
  else { try{ navigator.clipboard.writeText(text); B.toast(T('Αντιγράφηκε το μήνυμα.','Message copied.')); }catch(e){} } }
function chooseSend(s,kind){ var body=h('div',{class:'bform'}), sh;
  body.append(h('button',{class:'btn pri full',type:'button',text:'WhatsApp',onclick:function(){ sh.close(); send(s,kind,'wa'); }}),h('button',{class:'btn full',type:'button',text:'SMS',onclick:function(){ sh.close(); send(s,kind,'sms'); }}),h('button',{class:'btn full',type:'button',text:T('Άλλος τρόπος','Other'),onclick:function(){ sh.close(); send(s,kind,''); }}));
  sh=B.sheet({title:kind==='sos'?'SOS':T('Σχέδιο εξόδου','Trip plan'),body:body}); }

/* ---------- διαδρομή GPS (alkyon-track, ίδια μορφή) ---------- */
var wid=null, wl=null;
function gpsOn(){ return (ls.raw('alkyon-gps')!=='"0"'&&ls.get('alkyon-gps','1')!=='0')||trollOn(); }
/* 1.9.8: με ανοιχτή συρτή η διαδρομή γράφεται πάντα, ακόμα κι αν το «Καταγραφή διαδρομής GPS» είναι κλειστό */
function trollOn(){ try{ return !!(B.troll&&B.troll.on&&B.troll.on()); }catch(e){ return false; } }
function dist(a,b){ var R=6371000, r=Math.PI/180, dLa=(b[0]-a[0])*r, dLo=(b[1]-a[1])*r, x=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLo/2)*Math.sin(dLo/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
/* 1.14.88: διάγνωση διαδρομής. Οι μετρητές των σημείων που απορρίπτονται μένουν στη μνήμη και γράφονται μαζί με το επόμενο σημείο που κρατιέται
   (όχι αποθήκευση όλης της διαδρομής σε κάθε θέση του GPS). */
var DGM={};
function dgm(k){ DGM[k]=(DGM[k]||0)+1; }
function dgf(t){ t.d=t.d||{}; Object.keys(DGM).forEach(function(k){ t.d[k]=(t.d[k]||0)+DGM[k]; }); DGM={}; return t; }
/* ελάχιστη απόσταση για νέο σημείο: 12 m, ή όσο η ακρίβεια του GPS όταν είναι χειρότερη, έως 25 m (λιγότερο «τρέμουλο» κοντά σε κτίρια) */
function need(a,b){ return Math.max(12,Math.min(25,Math.max(+a[3]||0,+b[3]||0))); }
/* trip-pos (1.14.138): η διαδρομή αρχίζει από την πρώτη θέση με ακρίβεια ≤ 30 m (όχι από μια θολή θέση μέσα στο σπίτι, από Wi-Fi/κεραίες).
   Αν σε 2′ από την έναρξη δεν έρθει τέτοια, δεχόμαστε ό,τι ≤ 60 m, όπως πριν, για να μη μείνει η έξοδος χωρίς διαδρομή. */
var START_ACC=30, START_WAIT=120000;
function startBad(pt){ var s=load(); return (+pt[3]||0)>START_ACC&&pt[2]-(+s.start||0)<START_WAIT; }
/* m-store-guard: αν το κινητό αρνηθεί την εγγραφή της διαδρομής, τα σημεία μένουν στη μνήμη (TMEM) και βγαίνει μία προειδοποίηση, όχι σε κάθε σημείο */
var TMEM=null, TWARN=0;
function tset0(t){ return tset(t); }
function tset(t){ if(ls.set('alkyon-track',t)!==false){ TMEM=null; return true; } TMEM=t; if(!TWARN){ TWARN=1; try{ B.toast(T('Ο χώρος της εφαρμογής γέμισε: η διαδρομή κρατιέται προσωρινά. Μην κλείσεις την εφαρμογή πριν τελειώσεις την έξοδο.','App storage is full: the track is kept for now. Don’t close the app before you end the trip.'),9000); }catch(e){} } return false; }
function track(){ var s=load(); if(!s.active) return null; if(TMEM&&TMEM.id===s.id) return TMEM; var t=ls.get('alkyon-track',null); if(!t||!Array.isArray(t.pts)||t.id!==s.id){ t={id:s.id,pts:[],m:0}; ls.set('alkyon-track',t); } return t; }
function onPos(p){ var c=p.coords; fixP={lat:c.latitude,lon:c.longitude,t:Date.now(),spd:c.speed,hd:c.heading}; /* 1.6.0: ταχύτητα/πορεία για τη συρτή */ onAnchor(c); if(load().active&&c.accuracy>60){ if(B.hazardNoFix) try{ B.hazardNoFix(); }catch(en){} else if(B.loadScripts&&!onPos.hl){ onPos.hl=1; B.loadScripts(['shallows.js']).catch(function(){}); } } if(load().active&&!(c.accuracy>60)){ if(B.hazardCheck) try{ B.hazardCheck({lat:fixP.lat,lon:fixP.lon,spd:fixP.spd,hd:fixP.hd,acc:c.accuracy}); }catch(eh){} else if(B.loadScripts&&!onPos.hl){ onPos.hl=1; B.loadScripts(['shallows.js']).catch(function(){}); } } /* 1.14.9: στεριά/ρηχά/ξέρα μπροστά (φορτώνει το shallows.js και χωρίς χάρτη) */ var t=track(); if(!t) return; if(c.accuracy&&c.accuracy>60){ dgm('jsAcc'); return; }
  var pt=[+c.latitude.toFixed(6),+c.longitude.toFixed(6),Date.now(),Math.round(c.accuracy||0)], last=t.pts[t.pts.length-1];
  if(!last&&startBad(pt)){ dgm('jsStart'); B.emit('track'); return; }   /* trip-pos (1.14.138): η διαδρομή αρχίζει από την πρώτη ακριβή θέση */
  if(last){ var d=dist(last,pt); if(d<need(last,pt)){ dgm('jsNear'); B.emit('track'); return; } if(d>2000&&pt[2]-last[2]<20000){ dgm('jsJump'); return; } t.m+=d; }
  t.pts.push(pt); dgf(t); t.d.js=(t.d.js||0)+1; if(t.pts.length>3000){ t.pts=t.pts.filter(function(_,i){ return i%2===0||i===t.pts.length-1; }); t.d.half=(t.d.half||0)+1; }
  tset(t); B.emit('track'); }
function watch(){
  var s=load(), need=(s.active&&gpsOn())||!!anc();
  if(need&&wid==null&&navigator.geolocation){ try{ wid=navigator.geolocation.watchPosition(onPos,function(e){ if(e&&e.code===1){ ls.set('alkyon-gps','0'); ls.set('alkyon-gps-auto','1'); /* 1.8.31: κλειστό από άρνηση άδειας, όχι από εσένα → ξαναρωτάει στην επόμενη έξοδο */ B.toast(T('Δεν δόθηκε άδεια θέσης. Η διαδρομή απενεργοποιήθηκε.','Location permission denied. Route recording is off.')); } },{enableHighAccuracy:true,maximumAge:5000,timeout:30000}); }catch(e){} }
  if(!need&&wid!=null){ try{ navigator.geolocation.clearWatch(wid); }catch(e){} wid=null; }
  /* οθόνη αναμμένη κατά την έξοδο και με συναγερμό άγκυρας */
  var wake=(s.active||!!anc())&&ls.get('alkyon-wake',true)!==false;
  if(wake&&!wl&&navigator.wakeLock&&!document.hidden){ try{ navigator.wakeLock.request('screen').then(function(l){ wl=l; l.addEventListener('release',function(){ wl=null; }); }).catch(function(){}); }catch(e){} }
  if(!wake&&wl){ try{ wl.release(); }catch(e){} wl=null; }
}
function simplify(pts,eps){ if(pts.length<3) return pts; var r=Math.PI/180, k=111320, la0=pts[0][0]*r, xs=pts.map(function(p){ return [p[1]*k*Math.cos(la0),p[0]*k]; }), keep=new Array(pts.length).fill(false), stack=[[0,pts.length-1]]; keep[0]=keep[pts.length-1]=true;
  while(stack.length){ var q=stack.pop(), a=xs[q[0]], b=xs[q[1]], mx=0, mi=-1, dx=b[0]-a[0], dy=b[1]-a[1], L2=dx*dx+dy*dy;
    for(var i=q[0]+1;i<q[1];i++){ var p=xs[i], u=L2?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2:0; u=Math.max(0,Math.min(1,u)); var d=Math.hypot(p[0]-(a[0]+u*dx),p[1]-(a[1]+u*dy)); if(d>mx){ mx=d; mi=i; } }
    if(mx>eps&&mi>0){ keep[mi]=true; stack.push([q[0],mi],[mi,q[1]]); } }
  return pts.filter(function(_,i){ return keep[i]; }); }
/* 1.14.88: φίλτρο ακινησίας. Όταν μένεις στο ίδιο σημείο (όλα τα σημεία μέσα σε R μέτρα για τουλάχιστον T), το «τρέμουλο» του GPS γίνεται ΕΝΑ σημείο
   (το κέντρο της στάσης). Γειτονικές στάσεις που τις χωρίζει ένα-δυο σημεία «πετάγματος» ενώνονται. Τα σημεία σε κίνηση μένουν όπως είναι.
   Επιστρέφει {pts, stops, cut}: νέα σημεία, πόσες στάσεις βρέθηκαν, πόσα σημεία αφαιρέθηκαν. */
var STOP_R=25, STOP_MS=120000;
function dwell(pts,R,T){ R=R||STOP_R; T=T||STOP_MS; var n=pts.length, out=[], i=0;
  while(i<n){ var la=pts[i][0], lo=pts[i][1], j=i;
    while(j+1<n&&dist([la,lo],pts[j+1])<=R){ j++; var k=j-i+1; la+=(pts[j][0]-la)/k; lo+=(pts[j][1]-lo)/k; }
    if(j>i&&pts[j][2]-pts[i][2]>=T){ out.push({p:[+la.toFixed(6),+lo.toFixed(6),pts[i][2]],stop:1,t1:pts[j][2]}); i=j+1; } else { out.push({p:pts[i]}); i++; } }
  /* στάση · έως 3 σημεία πετάγματος (έως 3R) · στάση στο ίδιο μέρος  →  μία στάση */
  for(var a=0;a<out.length;a++){ if(!out[a].stop) continue; var again=true;
    while(again){ again=false; for(var b=a+1;b<out.length&&b<=a+4;b++){ if(!out[b].stop){ if(dist(out[a].p,out[b].p)>3*R) break; continue; }
      if(dist(out[a].p,out[b].p)<=R){ out[a].t1=out[b].t1; out.splice(a+1,b-a); again=true; } break; } } }
  var stops=out.filter(function(o){ return o.stop; }).length, res=out.map(function(o){ return o.p; });
  return {pts:res,stops:stops,cut:n-res.length}; }
function pathM(pts){ var m=0; for(var i=1;i<pts.length;i++) m+=dist(pts[i-1],pts[i]); return m; }
/* διάγνωση: τι μετρήθηκε σε κάθε στάδιο (μπαίνει στην έξοδο ως «gps», φαίνεται στη Διαχείριση) */
/* 21/11/2026: κενό στο ΤΕΛΟΣ. Η υπηρεσία μετρά ένα κενό μόνο όταν έρθει η επόμενη θέση· αν οι θέσεις σταματήσουν, έγραφε «0 κενά» (Galaxy 1.14.94, 21/11: 1 θέση σε 22′).
   n.tail = δευτερόλεπτα από την τελευταία θέση της υπηρεσίας (ή από την αρχή, αν δεν ήρθε καμία) ως το τέλος της εξόδου· πάνω από 60″ μετρά στα gaps60/gapMax. */
function nTail(n,endMs,startMs){ if(!n||typeof n!=='object'||!(endMs>0)) return n; var o=Object.assign({},n), last=+n.t1||+n.t0||+startMs||0; if(!(last>0)||endMs<last) return o;
  var tl=endMs-last; o.tail=Math.round(tl/1000); if(tl>60000){ o.gaps60=(+n.gaps60||0)+1; o.gapMax=Math.max(+n.gapMax||0,Math.round(tl/1000)); } return o; }
B.gpsTail=nTail;
var endHow='';
function gpsDiag(t,dw,tr,eps,endMs,startMs){ var d=(dgf(t).d)||{}, p=t.pts||[], gap=0, g60=0, i;
  for(i=1;i<p.length;i++){ var dt=p[i][2]-p[i-1][2]; if(dt>gap) gap=dt; if(dt>60000) g60++; }
  var o={v:1,src:NT()?(/iPad|iPhone|iPod/.test(navigator.userAgent)?'ios':'android'):'web',raw:p.length,stops:dw?dw.stops:0,cut:dw?dw.cut:0,out:tr?tr.length:0,eps:eps?Math.round(eps*10)/10:0,
    kmRaw:Math.round((t.m||0)/100)/10,gapMax:Math.round(gap/1000),gaps60:g60,js:d.js||0,jsAcc:d.jsAcc||0,jsNear:d.jsNear||0,jsJump:d.jsJump||0,
    nat:d.nat||0,natAcc:d.natAcc||0,mNear:d.mNear||0,mJump:d.mJump||0,mg:d.mg||0,mgErr:d.mgErr||0,half:d.half||0,end:endHow||''};
  if(d.svcOn) o.svcOn=d.svcOn; if(d.svcOff) o.svcOff=d.svcOff; if(d.jsStart||d.mStart) o.start0=(d.jsStart||0)+(d.mStart||0);   /* trip-pos (1.14.138) */
  if(d.n) o.n=nTail(d.n,endMs,startMs); var ns=d.ns||NS0; if(ns) o.ns=ns; if(MGE) o.me=MGE; if(d.nu) o.nu=d.nu; NS0=''; MGE=''; return o; }
/* συμπέρασμα της διάγνωσης (ένας κανόνας, ίδιος στη Διαχείριση και στα tests):
   'sampling'  το κινητό έδινε θέση πιο αραιά από όσο ζητήθηκε (κάτω από 60% των αναμενόμενων θέσεων)
   'recording' η υπηρεσία παρασκηνίου δεν έτρεξε σε όλη την έξοδο (κάλυψε κάτω από 70% της διάρκειας) ή δεν ξεκίνησε
   'nogps'     (trip-pos 1.14.138) η υπηρεσία ΕΤΡΕΧΕ (το είδε η εφαρμογή, svcOn) πάνω από 2′ μετά την τελευταία θέση της, και δεν βρέθηκε
               ποτέ σταματημένη: το GPS δεν έδινε θέση (μέσα σε κτίριο, χωρίς ουρανό), όχι σταμάτημα της υπηρεσίας
   'merging'   η υπηρεσία έγραψε σημεία που δεν έφτασαν στη διαδρομή (χάθηκαν πάνω από 5%, ή έληξε ο χρόνος στο τέλος)
   'accuracy'  πάνω από 30% των θέσεων απορρίφθηκαν για κακή ακρίβεια (> 60 m)
   'ok'        τίποτα από τα παραπάνω: ό,τι λιγότερα σημεία έχει η αποθηκευμένη γραμμή, είναι από τις στάσεις και την απλοποίηση */
function gpsVerdict(g,durMs){ if(!g) return null; var n=g.n||null, o={code:'ok',cov:null,span:null,lost:0};
  if(g.src==='web') return o;
  var noGps=function(last){ return !g.svcOff&&g.svcOn>0&&g.svcOn-(+last||0)>120000; };
  if(!n||!(n.raw>=0)||!n.t0){ o.code=(g.nat>0)?'ok':(n&&n.t0&&noGps(n.t1||n.t0))?'nogps':'recording'; return o; }
  var span=Math.max(0,(n.t1||n.t0)-n.t0), exp=span/((n.every||5)*1000); o.span=durMs>0?Math.min(1,span/durMs):null; o.cov=exp>=12?Math.min(1,n.raw/exp):null;
  o.lost=(n.half||g.half)?0:Math.max(0,(n.kept||0)-(g.nat||0));
  if(o.span!=null&&o.span<0.7) o.code=noGps(n.t1||n.t0)?'nogps':'recording';
  else if(o.cov!=null&&o.cov<0.6) o.code='sampling';
  else if(g.end==='timeout'||g.end==='err'||g.mgErr>0||o.lost>Math.max(5,0.05*(n.kept||0))) o.code='merging';
  else if(n.raw>20&&(n.acc||0)/n.raw>0.3) o.code='accuracy';
  return o; }
B.gpsVerdict=gpsVerdict; B.gpsTools={dwell:dwell,simplify:simplify,need:need,pathM:pathM};
/* replay-time (1.14.143, Dinos 6/12): η ώρα κάθε σημείου της αποθηκευμένης διαδρομής, σε δευτερόλεπτα από την αρχή της εξόδου (trackT, ίδιο μήκος με το track).
   trackW: για τα σημεία-στάσεις, πότε έφυγε η βάρκα από εκεί ({δείκτης: δευτερόλεπτα}). Έτσι η «Επανάληψη εξόδου» κινεί τη βάρκα με τον ΧΡΟΝΟ, όπως τα ψάρια.
   Το track μένει [lat,lon] όπως πριν (τίποτα άλλο δεν αλλάζει). Αν κάποια ώρα λείπει ή πάει πίσω, δεν γράφεται τίποτα (η επανάληψη πάει με την απόσταση). */
function trackTimes(dpts,tr,raw,st){ if(!(st>0)||!tr||tr.length<2) return null; var t=[], w={}, nw=0, j=0;
  for(var i=0;i<tr.length;i++){ var a=+tr[i][2]; if(!(a>0)) return null; var sec=Math.max(0,Math.round((a-st)/1000)); if(i&&sec<t[i-1]) return null; t.push(sec); }
  /* στάση: το τελευταίο σημείο GPS κοντά σε αυτό το σημείο, πριν φτάσει η βάρκα στο επόμενο */
  for(i=0;i<tr.length-1;i++){ var a0=+tr[i][2], a1=+tr[i+1][2], te=0; while(j<raw.length&&+raw[j][2]<a0) j++;
    for(var k=j;k<raw.length&&+raw[k][2]<a1;k++){ if(dist(tr[i],raw[k])<=2*STOP_R) te=+raw[k][2]; }
    if(te-a0>=60000){ var ws=Math.round((te-st)/1000); if(ws>t[i]&&ws<=t[i+1]){ w[i]=ws; nw++; } } }
  return {t:t,w:nw?w:null}; }
function takeTrack(endMs,s){ s=s||load(); var t=(TMEM&&TMEM.id===s.id)?TMEM:ls.get('alkyon-track',null), out=null;   /* μόνο διαβάζει: τη σβήνει η recDone, αφού γραφτεί η εγγραφή */ /* m-store-guard: και τα σημεία που έμειναν στη μνήμη */
  if(t&&t.id===s.id&&Array.isArray(t.pts)){ var dw=null, tr=null, eps=0;
    if(t.pts.length>1&&t.m>=100){ dw=dwell(t.pts); eps=6; tr=simplify(dw.pts,eps); while(tr.length>400&&eps<400){ eps*=1.6; tr=simplify(tr,eps); }
      out={km:Math.round(pathM(dw.pts)/100)/10,moving:(window.PP&&window.PP.movingFrom?window.PP.movingFrom(t.pts):undefined),track:tr.map(function(p){ return [+p[0].toFixed(5),+p[1].toFixed(5)]; })};
      try{ var tm=trackTimes(dw.pts,tr,t.pts,s.start); if(tm){ out.trackT=tm.t; if(tm.w) out.trackW=tm.w; } }catch(e){} }
    out=out||{}; try{ out.gps=gpsDiag(t,dw,tr,eps,endMs,s.start); if(out.km!=null) out.gps.km=out.km; }catch(e){} }
  return out; }

/* ---------- 1.14.83 (P0.7): native GPS με σβηστή οθόνη ---------- */
var QP='https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/quick-processor', PUBK='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
function NT(){ return window.AKN&&window.AKN.trip; }
function hexKey(){ var b=new Uint8Array(24); try{ crypto.getRandomValues(b); }catch(e){ for(var i=0;i<b.length;i++) b[i]=Math.random()*256; } return Array.prototype.map.call(b,function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }
/* 1.14.95: η υπηρεσία παίρνει τη διεύθυνση του παλμού ΜΟΝΟ όταν η εφαρμογή καταχωρεί την έξοδο στον server — ίδιος όρος με το pushTrip:
   υπάρχει λογαριασμός ΚΑΙ (ειδοποίηση επαφής ανοιχτή Ή πατήθηκε SOS). Αλλιώς γράφει διαδρομή και δεν στέλνει τίποτα (ούτε θέση, ούτε παλμό).
   hbu = η διεύθυνση έχει ήδη δοθεί για αυτή την έξοδο: δεν αφαιρείται ποτέ μέσα στην ίδια έξοδο (π.χ. αν λήξει η σύνδεση του λογαριασμού),
   για να μη σταματήσει ο παλμός μιας εξόδου που ο server παρακολουθεί. Το ίδιο όταν η έξοδος έχει ήδη φτάσει στον server (synced):
   καλύπτει έξοδο που ξεκίνησε με παλιότερη έκδοση της εφαρμογής και συνεχίζεται μετά την ενημέρωση. */
function hbWant(s){ return !!s.hbu||s.synced===true||(!!Cl()&&!(s.noAlert&&!s.sosAt)); }
var NATW='';
/* DOT-398-FINAL-5: νέα δήλωση → η υπηρεσία πρέπει να πάρει νέο id για τον παλμό, αλλά το start με ΑΛΛΟ id σβήνει τα σημεία του προηγούμενου (AlkTripPlugin.java start, AlkTripPlugin.swift start). Το stop βγάζει μόνο το «τρέχον id», τα σημεία μένουν:
   stop → start, και τα παλιά μένουν διαθέσιμα (nid) ώσπου να διαβαστούν ΚΑΙ να γραφτούν στη διαδρομή. Το stop στο Android σβήνει και τα πατήματα της οθόνης κλειδώματος που περιμένουν· με keep:true μένουν στην ουρά και γράφονται όπως πάντα, χωρίς να περιμένει ο παλμός. Η δήλωση και το SOS δεν περιμένουν τίποτα από αυτά */
function nSince(){ var t=track(); return t&&t.nat||load().start||0; }
var natH='';
function natHand(s,up){ var n=NT(), k=s.id+'|'+s.hbk; if(natH===k) return; natH=k; var same=function(){ var z=load(); return z.active&&z.id===s.id&&z.hbk===s.hbk?z:null; };
  n.stop({keep:true}).then(function(){ natH=''; var z=same(); if(!z) return; z.nho=0; save(z); nativeStart(z,up); try{ B.lockSync&&B.lockSync(); }catch(e){} mergeQ(); },function(){ natH=''; setTimeout(function(){ var z=same(); if(z&&z.nho) nativeStart(z,up); },30000); }); }   /* το stop απέτυχε: κανένα start (θα έσβηνε σημεία), ξανά σε 30″ */
function nativeStart(s,up){ var n=NT(); if(!n||!s||!s.active||!s.hbk||!gpsOn()) return;
  if(s.nho){ natHand(s,up); return; }
  var w=hbWant(s); NATW=s.id+'|'+(w?1:0); if(w&&!s.hbu){ var z=load(); if(z.id===s.id){ z.hbu=1; save(z); } }
  /* 1.14.94: το αποτέλεσμα της εκκίνησης κρατιέται για τη διάγνωση (gps.ns): 'ok' · 'no:perm' (χωρίς άδεια θέσης) · 'err:…' (το πρόσθετο δεν απάντησε, π.χ. δεν είναι καταχωρημένο).
     Πριν η αποτυχία ήταν σιωπηλή, και στο iPhone δεν φάνηκε ότι το πρόσθετο δεν φορτωνόταν καθόλου.
     1.14.95: up = η υπηρεσία τρέχει ήδη και της δίνεται η διεύθυνση του παλμού (μετά από SOS ή σύνδεση)· το αποτέλεσμα γράφεται χωριστά (gps.nu) και δεν πατά το gps.ns. */
  n.start({id:sid(s),key:s.hbk,url:w?QP:'',apikey:PUBK,interval:180,title:T('Alkyon · έξοδος σε εξέλιξη','Alkyon · trip in progress'),text:T('Καταγραφή διαδρομής και ασφάλεια ενεργά. Τέλος από την εφαρμογή.','Track and safety active. End it in the app.')})
    .then(function(r){ natSt(r&&r.ok?'ok':'no:'+String((r&&r.err)||'?').slice(0,20),up); },function(e){ natSt('err:'+String((e&&(e.code||e.message))||e||'?').slice(0,40),up); }); }
/* 1.14.95: η έξοδος μόλις καταχωρήθηκε στον server ενώ η υπηρεσία τρέχει χωρίς διεύθυνση παλμού (SOS σε έξοδο χωρίς ειδοποίηση, ή σύνδεση σε λογαριασμό μέσα στην έξοδο) */
function nativeSync(){ var s=load(); if(s.active&&NATW===s.id+'|0'&&hbWant(s)) nativeStart(s,true); }
function natSt(v,up){ try{ var t=track(); if(t){ t.d=t.d||{}; t.d[up?'nu':'ns']=v; tset(t); } else if(!up) NS0=v; }catch(e){} }
var NS0='', MGE='';
function nativeStop(){ var n=NT(); if(n) n.stop().catch(function(){}); }
/* σημεία που κατέγραψε το native GPS όσο η οθόνη ήταν σβηστή: μπαίνουν στη διαδρομή με τη σειρά του χρόνου */
/* 21/11/2026: τα mergeFixes τρέχουν ΕΝΑ-ΕΝΑ. Πριν, άνοιγμα της εφαρμογής (visibilitychange) και «Τέλος» μαζί έκαναν δύο ταυτόχρονες αναγνώσεις από
   το ίδιο σημείο (Galaxy 1.14.95, 21/11: nat 612 = 2 × 306)· η διαδρομή έμενε σωστή (οι διπλές πετιούνται ως «κοντινές»), αλλά οι μετρητές διπλασιάζονταν. */
var mfQ=Promise.resolve();
function mergeQ(){ var p=mfQ.then(function(){ return mergeFixes(); },function(){ return mergeFixes(); }); mfQ=p.catch(function(){}); return p; }
/* trip-pos (1.14.138): σε κάθε ένωση ρωτάμε την υπηρεσία αν τρέχει. svcOn = τελευταία φορά που έτρεχε · svcOff = πρώτη φορά που βρέθηκε
   σταματημένη ενώ η έξοδος συνεχιζόταν (μόνο αφού είχε ξεκινήσει σωστά, ns 'ok'). Έτσι η διάγνωση ξεχωρίζει «η υπηρεσία έτρεχε αλλά το GPS
   δεν έδινε θέση» από «η υπηρεσία σταμάτησε». */
function svcCheck(n){ if(!n||!n.status) return Promise.resolve();
  return n.status().then(function(r){ var q=track(); if(!q||!r) return; q.d=q.d||{};
    if(r.running) q.d.svcOn=Date.now(); else if(q.d.ns==='ok'&&!q.d.svcOff) q.d.svcOff=Date.now(); tset(q); }).catch(function(){}); }
/* πρώτα ό,τι έμεινε σε παλιό id της ίδιας εξόδου (nid: [[id, από πότε]])· φεύγει από τη λίστα μόνο αφού διαβάστηκε και η διαδρομή γράφτηκε στο κινητό (όχι μόνο στη μνήμη). Διπλό διάβασμα δεν πειράζει: ίδια σημεία πετιούνται ως «κοντινά» */
function mergeFixes(){ return mergeStep(); }
function mergeStep(){ var s=load(), o=(s.nid||[])[0], st={}; if(!o||!NT()||!s.active) return mergeOne();
  return mergeOne(o[0],o[1],st).then(function(c){ var z=load(); if(!st.ok||z.id!==s.id||!(z.nid||[]).length||z.nid[0][0]!==o[0]) return mergeOne().then(function(d){ return c+d; }); z.nid=z.nid.slice(1); save(z); if((load().nid||[]).length>=(s.nid||[]).length) return mergeOne().then(function(d){ return c+d; }); return mergeStep().then(function(d){ return c+d; }); }); }
function mergeOne(id,from,st){ var n=NT(), s=load(); st=st||{}; if(!n||!s.active) return Promise.resolve(0);
  var t=track(); if(!t) return Promise.resolve(0); var since=id?from:t.nat||s.start||0, tset=function(q){ var v=tset0(q); st.ok=v; return v; };
  return svcCheck(n).then(function(){ return n.fixes({id:id||sid(s),since:since}); }).then(function(r){ var a=(r&&r.fixes)||[], q=track(); if(!q||q.id!==s.id) return 0; if(r&&Array.isArray(r.fixes)&&!a.length) st.ok=!TMEM;
    /* 21/11/2026: η διάγνωση της υπηρεσίας ανανεώνεται ΚΑΙ όταν δεν ήρθαν νέα σημεία (πριν έμενε η τελευταία με σημεία· ένα σταμάτημα δεν φαινόταν) */
    if(!a.length){ if(!id&&r&&r.diag&&typeof r.diag==='object'){ dgf(q); q.d.n=r.diag; tset0(q); } return 0; }
    var add=a.filter(function(f){ return f&&f.length>=3&&!(f[3]>60); }).map(function(f){ return [+(+f[0]).toFixed(6),+(+f[1]).toFixed(6),+f[2],Math.max(0,Math.round(+f[3]||0))]; });
    dgf(q); q.d.mg=(q.d.mg||0)+1; q.d.nat=(q.d.nat||0)+a.length; q.d.natAcc=(q.d.natAcc||0)+(a.length-add.length); if(r&&r.diag&&typeof r.diag==='object') q.d.n=r.diag;
    if(!add.length){ tset(q); return 0; } var all=q.pts.concat(add).sort(function(x,y){ return x[2]-y[2]; }), out=[], m=0, nr=0, jp=0;
    var sb=0; all.forEach(function(p){ var last=out[out.length-1]; if(!last&&startBad(p)){ sb++; return; } if(last){ var d=dist(last,p); if(d<need(last,p)){ nr++; return; } if(d>2000&&p[2]-last[2]<20000){ jp++; return; } m+=d; } out.push(p); });
    q.d.mNear=(q.d.mNear||0)+nr; q.d.mJump=(q.d.mJump||0)+jp; if(sb) q.d.mStart=(q.d.mStart||0)+sb;
    if(out.length>3000){ out=out.filter(function(_,i){ return i%2===0||i===out.length-1; }); q.d.half=(q.d.half||0)+1; }
    q.pts=out; q.m=m; q.nat=Math.max(q.nat||0,since,add[add.length-1][2]); tset(q); B.emit('track'); return add.length; }).catch(function(e){ dgm('mgErr'); MGE=String((e&&(e.code||e.message))||e||'?').slice(0,40); return 0; }); }
/* ---------- έξοδος ---------- */
var timer=null, lastTrack=0, lastAct=0;
function trackPos(){ var s=load(); if(!s.active) return Promise.resolve(); lastTrack=Date.now();
  return getPos().then(function(p){ var q=load(); if(q.id!==s.id||q.hbk!==s.hbk) return; /* m14 (Μ1.57): θέση που ζήτησε παλιά έξοδος δεν γράφεται στη νέα */ q.last={lat:p.lat,lon:p.lon,t:Date.now()}; save(q); return pushTrip(); },function(){ return pushTrip(); }); }
/* m-watch-return α: έξοδος που ξεκίνησε από το ρολόι δεν έχει ώρα επιστροφής που να έδωσε κάποιος (το s.due = «τώρα + 8 ώρες» μένει μόνο εσωτερικά, για το SOS). Δεν φαίνεται πουθενά, δεν «αργεί», δεν έχει παράταση ούτε υπενθυμίσεις. */
function wNoDue(s){ return !!(s&&s.fromWatch&&s.noAlert); }
B.tripNoDue=function(s){ return wNoDue(s||load()); };
B.tripPlanText=function(kind){ return plan(load(),kind); }; /* για τα tests: το κείμενο του «Στείλε το πλάνο» / χειροκίνητου SOS */
function late(s){ return s.active&&!wNoDue(s)&&Date.now()>s.due; }
/* r-overdue Α1 (Dinos 15/12 15:16): ΤΕΛΟΣ η αυτόματη παράταση. Πριν: μετά την ώρα, όσο πατούσες την οθόνη, +30′ μόνη της (έως 3 ώρες),
   χωρίς να το μάθει η επαφή. Τώρα: 15′ πριν, ειδοποίηση στο κινητό [+30′ → ώρα][+1 ώρα → ώρα][Άνοιξε] και φύλλο στην εφαρμογή (dueSync / dueCheck). */
function onAct(){ var now=Date.now(), was=lastAct; lastAct=now; var s=load(); if(!s.active) return;
  if(now-was>=60000){ lastTrack=now; trackPos(); } }
['pointerdown','touchstart','keydown'].forEach(function(ev){ document.addEventListener(ev,onAct,{passive:true,capture:true}); });
/* safety-end (Dinos 6/12 14:32, 8: «Είσαι καλά;» στο Telegram χωρίς έξοδο): μια έξοδος έμενε «active» στον server όταν η λήξη της δεν έφτανε
   (χωρίς σήμα στο λιμάνι). Πριν, η εφαρμογή ξανάστελνε μόνο ΕΝΕΡΓΗ έξοδο (tick/online) και η νέα έξοδος έσβηνε την παλιά από το κινητό.
   (1) λήξη που δεν έφτασε → ξαναστέλνεται στο άνοιγμα, στο online και στην επιστροφή στην εφαρμογή (ο server στέλνει κανονικά «Γύρισε»).
   (2) νέα έξοδος ενώ η προηγούμενη ΑΥΤΗΣ της συσκευής δεν έκλεισε στον server → το id της μπαίνει σε λίστα και κλείνει σιωπηλά (done, done_sent:
       χωρίς μήνυμα στην επαφή), μόνο αν είναι ακόμα «active». Έξοδοι άλλης συσκευής του ίδιου λογαριασμού δεν αγγίζονται. */
var PEND='alkyon-trip-pend';
/* m14: και ποιανού είναι η κάθε παλιά έξοδος (id → uid). Με άλλον λογαριασμό το PATCH θα έβρισκε 0 γραμμές, θα περνούσε για «έκλεισε» και η έξοδος θα έμενε ανοιχτή στον server */
var pendMem={};
function pendMap(){ var m=ls.get('alkyon-trip-pendu',{}); return m&&typeof m==='object'&&!Array.isArray(m)?m:{}; }
/* → false: δεν γράφτηκε (γεμάτο κινητό), άρα δεν επιτρέπεται να πατηθεί η έξοδος που θα ξεχνιόταν */
function pendAdd(id,u,k){ if(!id) return true; var ok=true; if(u){ pendMem[id]=u; if(k) pendMem['k:'+id]=k; var m=pendMap(), L=ls.get(PEND,[])||[], n={}; L.forEach(function(x){ if(m[x]) n[x]=m[x]; if(m['k:'+x]) n['k:'+x]=m['k:'+x]; }); n[id]=u; if(k) n['k:'+id]=k; /* γενιά: η ουρά κλείνει μόνο αυτήν */ ok=ls.set('alkyon-trip-pendu',n)!==false; } var a=ls.get(PEND,[])||[]; if(a.indexOf(id)<0){ a.push(id); ok=ls.set(PEND,a.slice(-20))!==false&&ok; } return ok; }
/* m-safety-end2 (22/12/2026, Dinos 11:07 «Ναι»): πριν το PATCH είχε όρο status=eq.active και μετρούσε ως επιτυχία και τις 0 γραμμές· έξοδος που ο server είχε
   ήδη κάνει «alerted» δεν έκλεινε ποτέ και έβγαινε από την ουρά. Τώρα: (1) alerted → done ΜΕ μήνυμα «επέστρεψε» στην επαφή (είχε ειδοποιηθεί)·
   (2) active → done σιωπηλά, όπως πριν· (3) ΑΝΑΓΝΩΣΗ της γραμμής: βγαίνει από την ουρά μόνο αν δεν υπάρχει ή δεν είναι πια active / alerted. */
function pendMine(cl,id){ var u=pendMem[id]||pendMap()[id]||'', me=(cl.session&&cl.session()||{}).uid||''; return !!u&&u===me; }   /* χωρίς σημάδι: μένει στην ουρά, κανένα αίτημα */
/* DOT-398-FINAL-4: παλιά εγγραφή χωρίς κλειδί γενιάς (πριν από την 398) δεν κλείνει ΠΟΤΕ μόνη της: ίσως το ίδιο id το έχει πια νεότερη έξοδος. Μόνο ανάγνωση· αν είναι ακόμη ανοιχτή μένει η ένδειξη, και κλείνει με ρητό «Ναι» πάνω στο κλειδί που μόλις διαβάστηκε (claim → key) */
function pendKey(id){ return pendMem['k:'+id]||pendMap()['k:'+id]||''; }
function pendBare(){ var cl=Cl()||{}, c=load(); return (ls.get(PEND,[])||[]).filter(function(id){ return pendMine(cl,id)&&!pendKey(id)&&!(c.active&&sid(c)===id); }).concat(c.id&&!c.active&&c.synced===false&&c.bare&&tripMine(c,pushUid())?[sid(c)]:[]); }
function pendOne(cl,id,as,strict,key){ var gk=key===undefined?pendKey(id):key, bare=key===undefined&&!gk, q='safety_trips?id=eq.'+encodeURIComponent(id)+(strict?'&user_id=eq.'+encodeURIComponent(as):''), P=function(cond,body){ return cl.rest(q+(gk?'&hb_key=eq.'+encodeURIComponent(gk):'&hb_key=is.null')+cond,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(body),as:as}); };
  return (bare?Promise.resolve():P('&status=eq.alerted',{status:'done'}).then(function(){ return P('&status=eq.active',{status:'done',done_sent:true}); }))
    .then(function(){ return cl.rest(q+'&select=status'+(gk?',hb_key':''),{as:as}); }).then(function(r){ return r&&r.json?r.json():null; })
    .then(function(rows){ if(!Array.isArray(rows)) return null; if(gk&&rows[0]&&rows[0].hb_key&&rows[0].hb_key!==gk) return id;   /* η γραμμή είναι πια άλλης γενιάς: δεν έχει τι να κλείσει */ if(!rows.length){ if(strict) return null; pendGone=true; }   /* καμία γραμμή: δεν είναι απόδειξη ότι κάποιος έμαθε την επιστροφή */ var st=rows[0]&&rows[0].status; return (!rows.length||(st!=='active'&&st!=='alerted'))?id:null; })
    .catch(function(){ return null; }); }
function pendFlush(){ var cl=Cl(), a=ls.get(PEND,[])||[]; if(!cl||!a.length||navigator.onLine===false) return Promise.resolve();
  var as=cl.session?(cl.session()||{}).uid:undefined; a=a.filter(function(id){ return pendMine(cl,id); }); if(!a.length) return Promise.resolve();
  return Promise.all(a.map(function(id){ return pendOne(cl,id,as); }))
    .then(function(ok){ var left=(ls.get(PEND,[])||[]).filter(function(id){ return ok.indexOf(id)<0; }); ls.set(PEND,left); }); }
function retryEnd(){ try{ var s=load(), p=[]; if(s.id&&!s.active&&s.synced===false&&!(s.noAlert&&!s.sosAt)) p.push(pushTrip()); p.push(pendFlush()); return Promise.all(p).then(endPaint,endPaint); }catch(e){ return Promise.resolve(); } }
/* m-safety-1 γ (22/12/2026, ChatGPT P2 + συμβάν trip-mxvdp8od): όσο ο server δεν έχει μάθει ότι μια έξοδος τελείωσε, μένει ΜΟΝΙΜΗ ένδειξη (και μετά από επανεκκίνηση),
   όχι μόνο ένα μήνυμα 12″. Δύο περιπτώσεις: η τελευταία έξοδος τελείωσε στο κινητό αλλά όχι στον server (synced===false, ο server την ήξερε), ή παλιότερη έξοδος στην ουρά PEND. */
function endPending(){ var s=load(); if(!Cl()) return 0; var a=(s.id&&!s.active&&s.synced===false&&s.onSrv&&!(s.noAlert&&!s.sosAt)&&tripMine(s,pushUid()))?1:0; return a+((ls.get(PEND,[])||[]).some(function(id){ return pendMine(Cl(),id); })?1:0); }
var endEl=null, endTm=null, endBusy=false;
/* m14 (DOT-M14-FINAL3): τι μένει στο κινητό από ΑΛΛΟΝ λογαριασμό ή από άγνωστον. act = έξοδος που τρέχει· quar = παλιότερη που δεν επιβεβαιώθηκε ότι έκλεισε. Δίνονται μόνο η ώρα επιστροφής και ότι υπάρχει */
var pendGone=false;
function pendUnk(id){ var u=pendMem[id]||pendMap()[id]||''; return !u||u==='?'; }
function endOpen(s){ return !s.active&&s.synced===false&&!!s.onSrv&&(!(s.noAlert&&!s.sosAt)||!!s.naU); }   /* τελείωσε εδώ, ο server την ήξερε ανοιχτή */
function endOther(){ var SL=B.store&&B.store.tripSlot, O=SL?SL.others():[], c=load(), act=null, me=pushUid(), quar=(ls.get(PEND,[])||[]).some(function(id){ return !pendMine(Cl()||{},id)&&pendMap()[id]!=='0'; });
  O.forEach(function(o){ if(o.s.active&&(!act||o.s.due<act.due)) act=o.s; }); if((c.id&&endOpen(c)&&!tripMine(c,me))||O.some(function(o){ return endOpen(o.s); })) quar=true;
  return {act:act&&{due:wNoDue(act)?0:act.due},quar:quar}; }
function quarTx(){ return T('Παλιότερη έξοδος μπορεί να είναι ακόμη ανοιχτή στον server. Η επαφή της μπορεί να ειδοποιηθεί.','An earlier trip may still be open on the server. Its contact may be alerted.'); }
function actTx(a){ return (a.due?(Date.now()>a.due?T('Πέρασε η ώρα επιστροφής: ','Past its return time: '):T('Επιστροφή: ','Back by: '))+dueTxt(a.due)+'. ':'')+T('Την κλείνει μόνο ο ίδιος.','Only they can end it.'); }
/* «Τι κάνω;»: ποτέ κλείσιμο ή επιβεβαίωση για άλλον */
function endHelp(){ var ot=endOther(), me=pushUid(), sh, p=function(t){ return h('p',{class:'sub',text:t}); }, bt=function(t,c,f){ return h('button',{class:'btn full'+c,type:'button',text:t,onclick:f}); }, go=function(f){ return function(){ sh.close(); setTimeout(f,150); }; }, b=h('div',{class:'bform endhelp'});
  if(ot.act) b.append(p(T('Στο κινητό τρέχει έξοδος άλλου λογαριασμού. Για να συνεχίσει ή να κλείσει, πρέπει να συνδεθεί ο ίδιος. Ως τότε η θέση του κινητού δεν γράφεται σε εκείνη.','A trip from another account is running on this phone. To continue or end it, that person must sign in. Until then this phone’s position is not recorded in it.')),
    p(T('Αν ανησυχείς για κάποιον, κάλεσέ τον ή πάρε ','If you are worried about someone, call them or dial ')+emNum(load())+'.'));
  if(ot.quar) b.append(p(quarTx()),p(T('Αν ήταν δική σου, πάρε την επαφή σου και πες ότι γύρισες. Μετά συνδέσου με τον λογαριασμό που την ξεκίνησε.','If it was yours, call your contact and say you are back. Then sign in with the account that started it.')));
  if(ot.quar&&me&&claimIds().length) b.append(bt(T('Έλεγξε αν είναι δική μου','Check if it is mine'),' pri endclaim',go(claim)));
  b.append(bt(me?T('Λογαριασμός','Account'):T('Σύνδεση','Sign in'),'',go(function(){ if(!me&&B.authSheet) B.authSheet({}); else location.hash='#profile'; })));
  if(ot.quar) b.append(h('a',{class:'btn full',href:'mailto:info@alkyonfishing.com',text:T('Γράψε στην υποστήριξη','Contact support')}));
  if(B.sosNear&&B.sosNear.helpSheet) b.append(bt(T('SOS · Βοήθεια','SOS · Help'),' sos',go(function(){ B.sosNear.helpSheet(fixP||B.lastPos(),null,{kind:'sos'}); })));
  sh=B.sheet({title:T('Έξοδος σε αυτό το κινητό','Trip on this phone'),body:b}); }
/* άγνωστου ιδιοκτήτη: μόνο με πάτημα, μόνο ανάγνωση, και μόνο αν ο server γυρίσει τη γραμμή με user_id του συνδεδεμένου είναι δική του. Μετά ρωτά αν γύρισε, και «✓» μόνο αφού ξαναδιαβαστεί κλειστή. Έξοδος με γνωστό άλλο λογαριασμό δεν στέλνεται ούτε ως ερώτηση */
function claimIds(){ var a=(ls.get(PEND,[])||[]).filter(pendUnk).concat(pendBare()), L=(B.store&&B.store.tripSlot?B.store.tripSlot.others():[]).map(function(o){ return o.s; }).concat([load()]); L.forEach(function(s){ if(s.id&&(s.active||endOpen(s))&&s.tuid===undefined&&(!s.naU||s.naU==='?')&&a.indexOf(sid(s))<0) a.push(sid(s)); }); return a; }
function claim(){ var cl=Cl(), me=pushUid(), ids=claimIds(), same=function(){ return pushUid()===me; }, fail=function(){ B.toast(T('Δεν έγινε ο έλεγχος. Δοκίμασε ξανά με σήμα.','The check did not run. Try again with signal.'),6000); return 'err'; };
  if(!cl||!me||!ids.length) return Promise.resolve(''); if(navigator.onLine===false) return Promise.resolve(fail());
  return cl.rest('safety_trips?id=in.('+ids.map(function(x){ return encodeURIComponent('"'+x+'"'); }).join(',')+')&user_id=eq.'+encodeURIComponent(me)+'&select=id,user_id,status,hb_key,due_at',{as:me}).then(function(r){ return r.json(); }).then(function(a){ if(!same()) return ''; if(!Array.isArray(a)) return fail();
    a=a.filter(function(r){ return r&&r.user_id===me&&ids.indexOf(r.id)>=0; }); if(!a.length){ B.toast('⚠ '+T('Δεν βρέθηκε στον λογαριασμό σου. Η προειδοποίηση μένει.','Not found on your account. The warning stays.'),8000); return 'none'; }
    var run=a.filter(function(r){ var o=claimSlot(r.id); return !!(o&&o.s.active); }), live=run.filter(function(r){ return claimLive(r.id,me); });
    if(run.length>live.length){ B.toast('⚠ '+(load().active?T('Είναι δική σου. Τελείωσε πρώτα την έξοδο που τρέχει τώρα και έλεγξε ξανά.','It is yours. End the trip running now first, then check again.'):T('Δεν αποθηκεύτηκε: ο χώρος της εφαρμογής στο κινητό γέμισε.','Not saved: the app storage on your phone is full.')),8000); return 'busy'; }
    var open=a.filter(function(r){ return live.indexOf(r)<0&&(r.status==='active'||r.status==='alerted'); }), shut=a.filter(function(r){ return live.indexOf(r)<0&&open.indexOf(r)<0; }); shut.forEach(function(r){ claimEnd(r.id); });
    if(live.length){ slotCheck(); B.toast(T('Η έξοδος είναι δική σου και τρέχει ακόμη.','The trip is yours and is still running.'),6000); }
    if(!open.length){ endPaint(); if(!live.length) B.toast(T('Ήταν δική σου και είναι ήδη κλειστή.','It was yours and is already closed.'),6000); return live.length?'live':'shut'; }
    return B.ask(T('Βρέθηκε έξοδος του λογαριασμού σου που είναι ακόμη ανοιχτή','A trip on your account is still open')+(open.length===1&&isFinite(Date.parse(open[0].due_at))?T(' (επιστροφή ',' (back by ')+dueTxt(Date.parse(open[0].due_at))+')':'')+T('. Γύρισες;','. Are you back?'),[T('Ναι, γύρισα','Yes, I am back'),T('Όχι','No')],false,false).then(function(y){ if(!y||!same()) return 'no';
      return Promise.all(open.map(function(r){ return pendOne(cl,r.id,me,true,r.hb_key||''); })).then(function(ok){ if(!same()) return ''; ok.forEach(function(id){ if(id) claimEnd(id); }); endPaint(); var all=ok.every(Boolean); B.toast(all?T('✓ Ο server έμαθε ότι γύρισες.','✓ The server knows you are back.'):'⚠ '+T('Δεν επιβεβαιώθηκε. Δοκίμασε ξανά με σήμα.','Not confirmed. Try again with signal.'),6000); return all?'ok':'fail'; }); }); },fail); }
function claimSlot(id){ return (B.store&&B.store.tripSlot?B.store.tripSlot.others():[]).filter(function(o){ return o.s.id===id&&o.s.tuid===undefined; })[0]; }
/* δική του και τρέχει: γίνεται η έξοδός του. Η άδεια θέση που είχε πάρει φεύγει (η επαφή ξανάρχεται από τον server), αφού γραφτεί στην ουρά ό,τι δεν είχε κλείσει */
function claimLive(id,me){ var o=claimSlot(id), c=load(); if(!o||!o.s.active||c.active||(c.id&&endOpen(c)&&!pendAdd(sid(c),me,c.hbk))) return false; o.s.tuid=me; delete o.s.naU; if(o.s.cuid!==me) CLOC.forEach(function(k){ delete o.s[k]; }); try{ localStorage.setItem(o.k,JSON.stringify(o.s)); return o.k==='alkyon-safe'&&B.store.tripSlot.take(me); }catch(e){ return false; } }
function claimEnd(id){ ls.set(PEND,(ls.get(PEND,[])||[]).filter(function(x){ return x!==id; })); var o=claimSlot(id), s=load(); if(o&&!o.s.active){ o.s.synced=true; try{ localStorage.setItem(o.k,JSON.stringify(o.s)); }catch(e){} } if(sid(s)===id&&!s.active&&s.synced===false){ s.synced=true; save(s); } }
/* άλλαξε η θέση εξόδου (μπήκε άλλος λογαριασμός ή γύρισε ο ίδιος): ό,τι έτρεχε για την προηγούμενη σταματά, χωρίς να αλλάξει τίποτα σε αυτήν. Τα σημεία που κράτησε η υπηρεσία μένουν με το id της και μπαίνουν όταν γυρίσει */
var slotNow=null, slotMem={};
function slotCheck(){ var SL=B.store&&B.store.tripSlot; if(!SL) return; var k=SL.slot(); if(slotNow===null){ slotNow=k; return; } if(k===slotNow) return; slotNow=k; if(TMEM){ slotMem[TMEM.id]=TMEM; TMEM=null; } srv=''; ackU=''; endHow=''; clearInterval(timer); timer=null; nativeStop();
  var s=load(); if(slotMem[s.id]){ TMEM=slotMem[s.id]; delete slotMem[s.id]; } watch(); if(s.active){ startTimer(); if(!s.hbk){ s.hbk=hexKey(); save(s); } mergeQ(); trackPos().then(function(){ nativeStart(load()); }); } setTimeout(recResume,3000); B.emit('trip'); B.emit('track'); }
function endPaint(){ try{ var n=endPending(), ot=endOther(), md=n?'own':ot.act?'act':ot.quar?'quar':''; if(endEl&&endEl._md!==md){ endEl.remove(); endEl=null; }
  if(!md){ if(endEl){ endEl.remove(); endEl=null; } if(endTm){ clearInterval(endTm); endTm=null; } document.body.classList.remove('has-endpend'); return; }
  if(!endEl){ var bt=md!=='own'?h('button',{type:'button',class:'endpb',text:T('Τι κάνω;','What now?'),onclick:endHelp}):h('button',{type:'button',class:'endpb',text:T('Δοκίμασε ξανά','Try again'),onclick:function(){ if(endBusy) return; endBusy=true; pendGone=false; bt.textContent=T('Στέλνω…','Sending…');
        Promise.resolve(retryEnd()).then(function(){ if(navigator.onLine===false||!pendBare().length) return 0; return claim().then(function(){ return 1; },function(){ return 1; }); }).then(function(said){ endBusy=false; if(said){ if(endEl) bt.textContent=T('Δοκίμασε ξανά','Try again'); endPaint(); return; } if(endEl){ bt.textContent=T('Δοκίμασε ξανά','Try again'); if(endPending()) B.toast(navigator.onLine===false?T('Χωρίς σύνδεση. Ξαναδοκιμάζω όταν υπάρχει σύνδεση και η εφαρμογή είναι ανοιχτή.','No connection. Retrying when there is a connection and the app is open.'):T('Δεν έφτασε ακόμη στον server. Ξαναδοκιμάζω κάθε λεπτό όσο η εφαρμογή είναι ανοιχτή.','It has not reached the server yet. Retrying every minute while the app is open.'),5000); } else if(pendGone) B.toast(T('Δεν βρέθηκε ανοιχτή έξοδος στον λογαριασμό σου.','No open trip was found on your account.'),6000); else if(endOther().quar) B.toast(quarTx(),8000); else B.toast(T('✓ Ο server έμαθε ότι γύρισες.','✓ The server knows you are back.'),4000); }); }});
      endEl=h('div',{class:'endpend',role:'status','aria-live':'polite'},h('span',{class:'endpt'},h('b',{text:'⚠ '+(md==='act'?T('Υπάρχει ενεργή έξοδος άλλου λογαριασμού','Another account has an active trip'):T('Η επιστροφή δεν επιβεβαιώθηκε','Return not confirmed yet'))}),h('small',{class:'endps'})),bt); endEl._md=md; document.body.appendChild(endEl); }
  var s=load(), on=!!(s.id&&!s.active&&s.synced===false&&alertOn(s)&&chanOk(s));
  var al=dueFor(s)+DUE_GRACE, old=(ls.get(PEND,[])||[]).length>0;
  /* κριτική ChatGPT: μετά την ώρα ειδοποίησης μην γράφεις «μπορεί να ειδοποιηθεί μετά τις…»· και σε νέα έξοδο με παλιά ανοιχτή στον server η ένδειξη μένει και το λέει */
  endEl.querySelector('.endps').textContent=md==='act'?actTx(ot.act)+(ot.quar?' '+quarTx():''):md==='quar'?quarTx():(on?(Date.now()<al?T('Η επαφή σου μπορεί να ειδοποιηθεί μετά τις ','Your contact may be alerted after ')+hm(al)+'.':T('Η επαφή σου μπορεί να έχει ήδη ειδοποιηθεί.','Your contact may already have been alerted.'))
    :old?T('Η προηγούμενη έξοδος δεν έκλεισε στον server. Η επαφή σου μπορεί να ειδοποιηθεί γι’ αυτήν.','Your previous trip is still open on the server. Your contact may be alerted about it.')
    :T('Ο server δεν έμαθε ακόμη το τέλος της εξόδου.','The server has not got the end of the trip yet.'))+(ot.act?' '+T('Υπάρχει και ενεργή έξοδος άλλου λογαριασμού.','Another account also has an active trip.'):ot.quar?' '+quarTx():'');
  document.body.classList.add('has-endpend'); try{ var eh=endEl.getBoundingClientRect().height; if(eh>0) document.body.style.setProperty('--endpend-h',Math.ceil(eh+8)+'px'); /* κρυμμένη σε αναζήτηση MOB: μένει το παλιό ύψος */ }catch(e2){} if(!endTm) endTm=setInterval(function(){ if(document.hidden) return; retryEnd(); },60000); }catch(e){} }
B.tripEndPending=endPending; B.tripEndPaint=endPaint; window.addEventListener('hashchange',function(){ if(endEl) setTimeout(endPaint,350); }); /* m-mob-endpend: άλλο πλάτος και θέση στον Χάρτη με MOB → νέο ύψος για τις άλλες σελίδες */
B.startFresh=function(){ try{ if(B.flag&&!B.flag('start2')) return false; var v=ls.get('alkyon-start2',0), se=B.cloud&&B.cloud.session&&B.cloud.session(); return !!(v&&B.whereSheet&&window.AKFresh)&&(se&&se.uid?v===se.uid:navigator.webdriver===true&&v===1); }catch(e){ return false; } };
/* m-start2-open (Dinos 28/12/2026 11:46 «Ναι»): η νέα Έναρξη ανοιχτή σε όλους ΜΟΝΟ για θάλασσα· λίμνη / ποτάμι με δικά τους όρια μένουν πίσω από την παλιά κλειστή ρύθμιση (startFresh), γιατί ο server δεν τα ξέρει.
   Κλείνει από απόσταση: «start2» στο flags.json → η προηγούμενη ζώνη. Στα αυτόματα tests (webdriver) θέλει ρητά alkyon-start2 = 1 (όλα) ή 2 (θάλασσα), ώστε να ελέγχεται και η προηγούμενη. */
B.startNew=function(){ try{ if(B.flag&&!B.flag('start2')) return false; /* πρώτα ο διακόπτης: κλείνει για όλους, και για τον διαχειριστή */ if(B.startFresh()) return true; if(!B.whereSheet||!window.AKFresh) return false; return navigator.webdriver!==true||ls.get('alkyon-start2',0)===2; }catch(e){ return false; } }; /* δεμένη με τον λογαριασμό του διαχειριστή: άλλος χρήστης στο ίδιο κινητό βλέπει τη σημερινή Έναρξη */ /* m-fishctx-start2: κλειστή ρύθμιση */B.tripRetryEnd=retryEnd;
function tick(){ var s=load(); if(!s.active){ clearInterval(timer); timer=null; retryEnd(); return; } dueCheck(); s=load(); if(s.synced===false||(s.extN&&s.extN.st==='fail')) pushTrip(); if(Date.now()-lastTrack>=180000) trackPos(); if(s.cpend&&navigator.onLine!==false) cFlush(); if(s.o2!==2) o2After(); if(Date.now()-coAt>=170000) coCheck(); B.emit('trip'); }
function startTimer(){ clearInterval(timer); timer=setInterval(tick,60000); }

function start(o){
  slotCheck(); var full=function(){ B.toast('⚠ '+T('Η έξοδος δεν ξεκίνησε: γέμισε ο χώρος της εφαρμογής. Ελευθέρωσε χώρο και δοκίμασε ξανά. Το SOS λειτουργεί.','The trip did not start: app storage is full. Free some space and try again. SOS still works.'),12000); return false; };
  if(!recResume(true)) return full();   /* η προηγούμενη δεν έχει γραφτεί ακόμη: η νέα θα πατούσε τη διαδρομή της */
  var d=load(), nid=o.id||'';
  /* έξοδος που ξεκίνησε χωρίς λογαριασμό και δεν έφτασε ποτέ στον server δεν έχει τι να κλείσει εκεί */
  if(d.id&&d.id!==nid&&(d.active||d.synced!==true)&&!(d.noAlert&&!d.sosAt&&!d.naU)&&!(d.tuid===''&&!d.onSrv&&!d.sosU)&&!pendAdd(sid(d),d.naU||tripU(d)||(d.tuid===undefined?'?':''),d.hbk)) return full();
  var s=Object.assign({},d,{prof:(o.prof&&B.PROF[o.prof])?o.prof:(B.profBase?B.profBase():'boat'),active:true,id:o.id||'trip-'+Date.now().toString(36),hbk:hexKey(),route:o.route||'',due:o.due,srvId:'',nid:null,nho:0,bare:0,extN:null,dueAsk:0,onSrv:0,sosAt:0,sosU:'',naU:'',pgStart:0,pgEnd:0,hbu:0,last:null,start:(o.start>0&&o.start<=Date.now())?o.start:Date.now(),fromWatch:o.fromWatch?1:0,startDate:B.store?todayStr():'',cond0:cond0(),sil:o.sil||0,noAlert:!o.notify,target:o.target||null,targets:o.targets||null,lure:o.lure||null,synced:undefined}); /* Φάση 1 τεχνητών: τρόπος, κουτί, καλάμια, τμήματα (ιδιωτικά) */
  /* m-fishctx-start α (Dinos 20/12 20:30): η έξοδος κρατά από την Έναρξη το σκάφος της και στιγμιότυπο των ορίων του (vesselSnap). Όσο τρέχει, τα όρια αλλάζουν μόνο προς το αυστηρότερο
     (vessels.js: tripLimits)· αλλαγή ★ ή ορίων από άλλη συσκευή δεν τη χαλαρώνει. Το payload προς τον server δεν αλλάζει. */
  gLive(s); delete s.nochan; if(startNoChan&&!o.fromWatch) s.nochan=1; startNoChan=false; s.tuid=cUid()||''; s.gown=''; if(!s.tuid) try{ var gw=B.store.tripSlot.me(); s.gown=gw==='-'?'':gw; }catch(e){} s.o2=0; s.o2ids=(!o.fromWatch&&startO2)||[]; startO2=null; delete s.closedOther; delete s.recw;
  try{ delete s.vesselId; delete s.vesselSnap; if(B.vessels&&B.vessels.startSnap){ var zv=!o.fromWatch&&(s.prof==='boat'||((s.prof==='spear'||s.prof==='shore')&&!!startCtx)); /* m-start-c: Ακτή από τη ζώνη → όρια της κάρτας «Ακτή», αν υπάρχει (αλλιώς ★ όπως πριν) */ /* ChatGPT P1 (21/12): ψαροντούφεκο από καγιάκ/σκάφος → όρια ΤΟΥ σκάφους που διάλεξες, όχι του ★ */
    var sn0=B.vessels.startSnap(zv?startVsl:null); if(zv&&startCtx&&startCtx.p==='other'&&B.vessels.startSnapOther) sn0=B.vessels.startSnapOther(startCtx.ol); if(!sn0&&zv&&startCtx&&startCtx.nw&&startCtx.p==='shore'&&B.vessels.startSnapBase) sn0=B.vessels.startSnapBase(); if(startCtx&&startCtx.fr&&!o.fromWatch) sn0={vesselId:null,vesselSnap:startCtx.fr}; /* m-fishctx-start2: λίμνη / ποτάμι με δικά τους όρια */ if(sn0&&sn0.vesselSnap){ s.vesselId=sn0.vesselId; s.vesselSnap=sn0.vesselSnap; if(s.prof==='boat'&&sn0.vesselId) ls.set('alkyon-trip-vessel-last',sn0.vesselId); } }
    delete s.phs; delete s.ctx; if(startCtx&&!o.fromWatch){ s.ctx={w:startCtx.w,h:startCtx.h,p:startCtx.p}; if(startCtx.nw){ ['m','pf','k'].forEach(function(k){ if(startCtx[k]) s.ctx[k]=startCtx[k]; }); if(startCtx.w==='sea'&&startCtx.h!=='rod') s.lure=null; } /* κρυμμένα τεχνητά δεν γράφονται σε δίχτυ / ψαροντούφεκο */ ls.set('alkyon-trip-ctx-last',s.ctx); } }catch(e){}
  if(ls.set(KEY,s)===false||load().id!==s.id) return full();   /* τίποτα δεν πατήθηκε: η προηγούμενη κατάσταση μένει */ slotCheck(); B.emit('trip');
  try{ if(B.vessels&&B.vessels.mirrorMain) B.vessels.mirrorMain(); }catch(e){} ls.set('alkyon-track',null); watch(); startTimer(); setTimeout(cond0Fill,1500); /* cond-v2 */
  /* sect-aim 1.14.236: έξοδος από στεριά → η Τομή βυθού της θέσης αποθηκεύεται για χρήση χωρίς σήμα */
  try{ var pq=B.lastPos&&B.lastPos(); if(s.prof==='shore'&&pq&&B.section&&B.section.prefetch) B.section.prefetch(pq.lat,pq.lon); }catch(e){}
  /* 1.6.1: με την έναρξη κατεβαίνουν χάρτης και πρόγνωση γύρω από τη θέση σου (αν υπάρχει σήμα και το επιτρέπει η ρύθμιση), για να δουλεύουν χωρίς σήμα */
  try{ var pp=B.lastPos(); if(B.prefetch&&pp){ var pl0={date:s.startDate||new Date().toISOString().slice(0,10),lat:pp.lat,lon:pp.lon};
    /* 1.9.11: αν η περιοχή δεν είναι αποθηκευμένη και δεν μπορεί να κατέβει αυτόματα (ρύθμιση «Όχι»/«Μόνο WiFi» ή χωρίς σήμα), υπενθύμιση με κουμπί */
    var cov=(ls.get('alkyon-offl',[])||[]).some(function(r){ return pp.lat>=r.s&&pp.lat<=r.nn&&pp.lon>=r.w&&pp.lon<=r.e&&Date.now()-(r.t||0)<30*864e5; });
    var same=function(){ var z=load(); return !!z.active&&z.id===s.id; }, p0=B.prefetch.mode()!=='off'?B.prefetch.run(pl0):Promise.resolve(null);
    p0.then(function(o){ if(o&&o.map==='full') B.prefetch.say(T('📥 Ο χάρτης της περιοχής αποθηκεύτηκε για χρήση χωρίς σήμα.','📥 The map of this area is saved for no signal.'),4000,null,same); else if(o?o.map!=='full':!cov) setTimeout(function(){
      B.prefetch.say(o&&navigator.onLine!==false?'📥 '+B.prefetch.msg(o):navigator.onLine===false?T('⚠ Ο χάρτης εδώ δεν είναι αποθηκευμένος και δεν έχεις σήμα. Ο χάρτης μπορεί να μη φαίνεται.','⚠ The map here is not saved and there is no signal. The map may not show.'):T('📥 Ο χάρτης εδώ δεν είναι αποθηκευμένος για χρήση χωρίς σήμα.','📥 The map here is not saved for no signal.'),9000,
        navigator.onLine===false?null:{label:T('Κατέβασμα','Download'),fn:function(){ B.toast(T('Κατεβαίνει ο χάρτης…','Downloading the map…'),3000); B.prefetch.run(pl0,true).then(function(o2){ B.prefetch.say(o2&&o2.map==='full'?T('📥 Έτοιμο: ο χάρτης αποθηκεύτηκε.','📥 Done: the map is saved.'):T('Δεν κατέβηκε ο χάρτης. Δοκίμασε ξανά με σήμα.','The map did not download. Try again with signal.'),4000,null,same); }); }},same); },4500); }); } }catch(e){}
  /* v31z543: στέλνει στον server όρια και λιμάνι, για ειδοποιήσεις καιρού / επιστροφής με κλειστό κινητό */
  try{ if(B.pushSync) B.pushSync(); }catch(e){}
  Promise.resolve().then(trackPos).then(pushTrip).then(function(){ nativeStart(load()); });   /* m-safety-contact-app: η Έναρξη ΔΕΝ γράφει πια επαφή (μια δεύτερη συσκευή με άδεια επαφή έσβηνε το email στον server) */
  setTimeout(o2After,15000);
  setTimeout(pendFlush,8000); setTimeout(endPaint,9500);   /* m-safety-1 γ: αν η παλιά έξοδος δεν έκλεισε στον server, η ένδειξη μένει */ /* safety-end: κλείνει τις παλιές μη κλεισμένες εξόδους αυτής της συσκευής */
  B.emit('tripstart',s);
  if(s.fromWatch) B.toast(T('⌚ Η έξοδος ξεκίνησε από το ρολόι· συνεχίζει και εδώ ως μία έξοδος.','⌚ The trip was started on the watch; it continues here as one trip.'),6000);   /* trip-one (1/12/2026) */
  else if(s.noAlert) B.toast(T('Καλή έξοδος! Η επαφή σου δεν θα ειδοποιηθεί σε αυτή την έξοδο (το SOS λειτουργεί).','Have a good trip! Your contact will not be notified on this trip (SOS still works).'));
  else B.toast(contactLine(d).ok?T('Καλή έξοδος! Η επαφή σου ενημερώθηκε.','Have a good trip! Your contact has been notified.'):contactLine(d).unk&&hasContact(d)?T('Καλή έξοδος! Η επαφή σου δεν ελέγχθηκε στον λογαριασμό (χωρίς σήμα).','Have a good trip! Your contact was not checked on your account (no signal).'):!hasContact(d)?T('Καλή έξοδος! Δεν έχεις επαφή ασφαλείας, θα έχεις μόνο υπενθύμιση στο κινητό.','Have a good trip! You have no safety contact, so you only get a reminder on your phone.'):T('Καλή έξοδος! Η επαφή σου δεν έχει Telegram ή email, οπότε δεν ειδοποιείται αυτόματα.','Have a good trip! Your contact has no Telegram or email, so they are not alerted automatically.'),6000); /* m-safety-ui: «ενημερώθηκε» μόνο με Telegram/email */
}
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
/* cond-v2 (Στάδιο Α): συνθήκες έναρξης ΣΤΗ ΘΕΣΗ του σκάφους, με την ώρα στη ζώνη της πρόγνωσης (B.condNow). Πριν: fc7.days[0] χωρίς έλεγχο
   τόπου, απόστασης ή ημερομηνίας (χθεσινό fc7 = χθεσινή μέρα). Μετά την έναρξη ξαναζητιέται στο σημείο (cond0Fill). */
function cond0(){ var p=B.lastPos(); if(!p) return null; var o={lat:p.lat,lon:p.lon};
  try{ var c=B.condNow?B.condNow(p.lat,p.lon,Date.now()):{}; ['press','ptrend','wind','wave','cloud','sst','tide'].forEach(function(k){ if(c[k]!=null) o[k]=c[k]; }); if(c.cond){ o.src=c.cond.src; if(c.cond.dist!=null) o.dist=c.cond.dist; if(c.condNeed) o.condNeed=1; } }catch(e){} return o; }
function cond0Fill(){ var s=ls.get(KEY,null); if(!s||!s.active||!s.cond0||!B.condAt||(s.cond0.src==='fc'&&!s.cond0.condNeed)) return; var id=s.id, c0=s.cond0;
  B.condAt(c0.lat,c0.lon,s.start||Date.now()).then(function(c){ if(!c) return; var s2=ls.get(KEY,null); if(!s2||s2.id!==id||s2.hbk!==s.hbk) return; var o=Object.assign({},s2.cond0); ['press','ptrend','wind','wave','cloud','sst','tide'].forEach(function(k){ if(c[k]!=null) o[k]=c[k]; }); o.src=c.cond.src; delete o.dist; delete o.condNeed; s2.cond0=o; ls.set(KEY,s2); }).catch(function(){}); }
function bms(b){ if(!b.date||!b.time) return null; var p=b.date.split('-').map(Number), q=b.time.split(':').map(Number); if(p.length<3||q.length<2||isNaN(p[0])||isNaN(q[0])) return null; return new Date(p[0],p[1]-1,p[2],q[0],q[1]).getTime(); }
function summary(s,end){
  var n=0,kg=0,pn=0,pkg=0,mi=0,sp={}, lo=Math.floor((s.start||0)/60000)*60000, hi=(end||Date.now())+10*60000, prev=B.store.raw('trips').filter(function(t){ return t.startMs&&t.endMs&&t.startMs<(s.start||0); });
  if(!s.start) return {n:0,kg:0,species:'',miss:0};
  B.store.raw('bites').forEach(function(b){ var ms=bms(b); if(ms==null) return; if(prev.some(function(t){ return ms>=Math.floor(t.startMs/60000)*60000&&ms<=t.endMs; })) return; if(ms<lo||ms>hi) return;
    if(b.miss){ mi++; return; } if(b.gear){ pn++; pkg+=b.rel?0:(+b.kg||0); return; } n++; kg+=b.rel?0:(+b.kg||0); if(b.species) sp[b.species]=(sp[b.species]||0)+1; });
  return {n:n,kg:Math.round(kg*10)/10,species:Object.keys(sp).sort(function(a,b){ return sp[b]-sp[a]; })[0]||'',miss:mi,pn:pn,pkg:Math.round(pkg*10)/10};
}
/* ολοκληρωμένα εργαλεία (δίχτυα κ.λπ.) μπαίνουν σύνοψη μέσα στην έξοδο, όπως στην κλασική.
   m-fishctx-data (§18Β 8): μία ριξιά σε ΜΙΑ έξοδο. Μπαίνει: (α) όσες ανέβηκαν μέσα σε αυτή την έξοδο (att = id εξόδου, από το «Τέλος ανεβάσματος»), ή
   (β) αν ισχύουν ΚΑΙ τα τρία: δεν έχει att, δεν έχει δική της έξοδο 'g'+id («Παλιά ρίψη» / ρολόι), και η ώρα ανεβάσματος είναι μέσα στην έξοδο. */
function gearCompact(tid,sid,t0,t1){ var g=ls.get('alkyon-gear',null); if(!g||!Array.isArray(g.items)) return null; var out=[], own={}, lo=Math.floor((+t0||0)/60000)*60000;
  B.store.raw('trips').forEach(function(t){ if(t&&!t.deleted&&/^g/.test(String(t.sid||''))) own[String(t.sid).slice(1)]=1; });
  g.items.forEach(function(it){ if(it.state!=='done') return;
    if(!(sid&&it.att===sid)){ if(it.att||own[it.id]) return; var hb=it.haul&&(it.haul.tb||it.haul.ta); if(!(hb&&lo&&t1&&hb>=lo&&hb<=t1)) return; }
    var n=0,kg=0; B.store.raw('bites').forEach(function(b){ if(b.gear===it.id&&!b.miss&&!B.pest(b)){ n+=Math.max(1,Math.floor(+b.cnt)||1); kg+=b.rel?0:(+b.kg||0); } });
    var thin=function(p){ if(!p||p.length<=120) return p||[]; var k=Math.ceil(p.length/120); return p.filter(function(_,i){ return i%k===0||i===p.length-1; }); };
    out.push({id:it.id,type:it.type,name:it.name||it.type,set:{a:it.set.a||null,b:it.set.b,ta:it.set.ta,tb:it.set.tb,pts:thin(it.set.pts)},haul:it.haul?{a:it.haul.a,b:it.haul.b,ta:it.haul.ta,tb:it.haul.tb,pts:thin(it.haul.pts)}:null,n:n,kg:Math.round(kg*10)/10}); it.att=tid; });
  if(out.length){ if(B.gearPut) B.gearPut(g); else ls.set('alkyon-gear',g); } return out.length?out:null; }   /* m-fishctx-data: και στις εγγραφές kind 'gear' */
/* ---------- m14 (Μ13.49, ⚠ απώλεια δεδομένων): η εγγραφή της εξόδου στο Ημερολόγιο ----------
   Πριν, η διαδρομή σβηνόταν ΠΡΙΝ γραφτεί η εγγραφή: γεμάτο κινητό ή κλείσιμο εκείνη τη στιγμή και χανόταν. Τώρα το τέλος γράφει recw = «εκκρεμεί εγγραφή» {e: ώρα τέλους} μέσα στην έξοδο, και το σημάδι με τη διαδρομή φεύγουν ΜΟΝΟ αφού
   διαβαστεί η εγγραφή γραμμένη, ή όταν ο χρήστης πει ρητά «Όχι». Σταθερό id ανά έξοδο και Έναρξη: όσες φορές κι αν ξαναγίνει, μία εγγραφή. Το «Γύρισα» προς τον server δεν περιμένει τίποτα από αυτά. */
var recAsk='', recSaid={}, recT=0;
function recId(s){ return 't-'+s.id+(tripGen(s)?'-'+tripGen(s):''); }
function recBuild(s){ var NOW=s.recw.e, sm=summary(s,NOW), tk=takeTrack(NOW,s);
    var pos=s.last||(s.cond0&&s.cond0.lat!=null?{lat:s.cond0.lat,lon:s.cond0.lon}:null);
    var rec={prof:s.prof||(B.profBase?B.profBase():B.prof()),   /* trip-type: ο τύπος της εξόδου */target:s.target||null,targets:s.targets||null,sid:s.id,date:s.startDate||todayStr(),spot:s.route||'',tech:'',species:sm.species,count:sm.n,miss:sm.miss,kg:sm.kg,pn:sm.pn||0,pkg:sm.pkg||0,startMs:s.start,endMs:NOW,tz:-new Date(s.start||NOW).getTimezoneOffset(),tzn:B.tzh?B.tzh.zone().tzn:'' /* tz-history (§25) */,cond0:s.cond0||null,lat:pos?pos.lat:null,lon:pos?pos.lon:null,notes:T('Καταγράφηκε από Έναρξη/Τέλος εξόδου','Recorded from Start/End trip')};
    if(tk){ if(tk.track){ rec.km=tk.km; rec.track=tk.track; if(tk.trackT){ rec.trackT=tk.trackT; if(tk.trackW) rec.trackW=tk.trackW; } if(tk.moving&&tk.moving.length) rec.moving=tk.moving; } if(tk.gps) rec.gps=tk.gps; }
    var ls0=load(); if(ls0&&ls0.lure&&ls0.id===s.id) rec.lure=ls0.lure; else if(s.lure) rec.lure=s.lure;
    /* m-fishctx-data: πλαίσιο ψαρέματος (ΠΟΥ/ΑΠΟ ΠΟΥ/ΠΩΣ) δίπλα στο prof· σε βάρκα το σκάφος που ισχύει και αντίγραφό του (Σ8/Σ9). Το prof μένει όπως ήταν. */
    try{ if(B.fishCtx){ var vm=rec.prof==='boat'&&B.vessels?B.vessels.forTime(s.start):null; if(vm&&vm.kind==='shore') vm=null; var oth=!!(s.vesselSnap&&s.vesselSnap.other); if(oth) vm=null;
      /* β1: ό,τι διάλεξες στη ζώνη της Έναρξης (ποτάμι, εργαλείο, είδος σκάφους) γράφεται στην έξοδο· το prof μένει όπως πριν */
      try{ var cx=s.ctx; if(cx){ if(cx.w==='river'&&rec.prof==='lake') rec.water=cx.k||'river'; if(cx.pf&&rec.prof==='lake') rec.platform=cx.pf==='mboat'||cx.pf==='oboat'?'boat':cx.pf; var cx0=s.phs&&s.phs[0]; if(cx0){ cx=Object.assign({},cx,{h:cx0.h,m:cx0.m}); rec.phases=s.phs.map(function(p){ return {h:p.h,m:p.m||'',t:p.t}; }); } /* m-trip-gear: how = πρώτη φάση (παλιές εκδόσεις), δίπλα όλες */ if(cx.m) rec.ctxM=cx.m; if(rec.prof==='boat'&&(cx.h==='net'||cx.h==='ll'||cx.h==='trap')) rec.how=cx.h; var pk=cx.p==='shore'?'shore':(s.vesselSnap&&!oth?s.vesselSnap.kind:null); if(pk&&(rec.prof==='boat'||rec.prof==='spear')&&{boat:1,rib:1,kayak:1,float:1,shore:1}[pk]&&!(rec.prof==='boat'&&pk==='shore')) rec.platform=pk; } }catch(e9){}
      B.fishCtx.stamp(rec,{vesselId:vm?vm.id:null,src:s.fromWatch?'watch':'prof'}); if(oth) rec.vesselSnap=s.vesselSnap; if(vm) rec.vesselSnap=(s.vesselSnap&&s.vesselSnap.id===vm.id)?s.vesselSnap:B.vessels.snapOf(vm.id); } }catch(e){}
    if(Array.isArray(s.tkLoss)&&s.tkLoss.length) rec.tkLoss=s.tkLoss.slice();   /* tackle-loss: οι απώλειες της εξόδου μένουν στην εγγραφή της */ /* τα τεχνητά της εξόδου μένουν μέσα στην ιδιωτική εγγραφή */
    rec.id=recId(s); return rec; }
/* φεύγουν το σημάδι και η διαδρομή αυτής της εξόδου, με αυτή τη σειρά (κλείσιμο ανάμεσα: μένει μόνο μια διαδρομή που δεν την περιμένει κανείς) */
function recDone(s){ var z=load(), t; if(z.id===s.id&&z.hbk===s.hbk&&z.recw){ delete z.recw; save(z); if(load().recw) return false; } t=ls.get('alkyon-track',null); if(t&&t.id===s.id) ls.set('alkyon-track',null); if(TMEM&&TMEM.id===s.id){ TMEM=null; TWARN=0; } return true; }
/* → το id, ή null: δεν γράφτηκε, όλα μένουν όπως ήταν και ξαναδοκιμάζει */
function recSave(s,opt){ var id=recId(s), z0=load(), ex, e=s.recw.e; if(recSaid[id]){ recDone(s); return id; } if(z0.id!==s.id||z0.hbk!==s.hbk) return null;   /* στο μεταξύ μπήκε άλλος λογαριασμός: περιμένει τον δικό της */ ex=B.store.get('trips',id); if(!ex||ex.deleted){ if(!B.store.save('trips',recBuild(s),opt)||!B.store.get('trips',id)) return null; }
  var gc=gearCompact(id,s.id,s.start,e); if(gc){ var t=B.store.get('trips',id); B.store.save('trips',Object.assign({},t,{gear:gc}),{quiet:true}); }
  recDone(s); recSaid[id]=1; B.emit('tripend',{id:id,startMs:s.start,endMs:e}); return id; }
/* έμεινε στη μέση (κλείσιμο, γεμάτο κινητό): στο άνοιγμα, κάθε λεπτό και πριν από νέα έξοδο. Χωρίς ερώτηση: κρατιέται, και ο χρήστης τη σβήνει αν θέλει. → false: εκκρεμεί ακόμη */
function recResume(force){ if(sMem) endSave(sMem); var s=load(), k0; if(s.active||!s.id) return true;
  if(!s.recw){ k0=ls.get('alkyon-track',null); if(k0&&k0.id===s.id&&B.store.get('trips',recId(s))) ls.set('alkyon-track',null); return true; }   /* έκλεισε αφού γράφτηκε η εγγραφή, πριν φύγει η διαδρομή */ if(!force&&(recAsk===s.id||Date.now()-recT<55000)) return false; recT=Date.now(); var was=recSaid[recId(s)];
  try{ if(!recSave(s,{quiet:true})) return false; }catch(e){ return false; } recAsk=''; if(!was) B.toast(T('Η προηγούμενη έξοδος καταχωρήθηκε στο Ημερολόγιο.','Your previous trip was saved to your Logbook.'),6000); return true; }
/* το τέλος της εξόδου στο κινητό. Γεμάτο: ξαναγράφεται χωρίς τα κενά πεδία, άρα μικρότερη από πριν (χωρά πάντα). Αν το κινητό δεν δέχεται τίποτα: στη μνήμη, ώστε ο server να μάθει την επιστροφή τώρα */
function endSave(s){ var ok=function(){ var z=ls.get(KEY,null)||{}; return z.id===s.id&&!z.active&&!!z.recw; }, m;
  sMem=null; ls.set(KEY,s); if(!ok()){ m={}; Object.keys(s).forEach(function(k){ var v=s[k]; if(v||v===false||k==='tuid'||k==='gown') m[k]=v; }); ls.set(KEY,m); } if(!ok()) sMem=JSON.parse(JSON.stringify(s)); B.emit('trip'); return !sMem; }
/* Dinos 1/1/2027 22:38: «έκλεισε» γράφεται μόνο όταν ο τερματισμός επιβεβαιώθηκε στο κινητό (endSave ξαναδιαβάζει)· αλλιώς ζητά νέα αποθήκευση. Ξαναδοκιμάζει και μόνο του κάθε λεπτό (recResume) */
function endAsk(){ B.toast('⚠ '+T('Το τέλος της εξόδου δεν γράφτηκε στο κινητό. Ελευθέρωσε χώρο και δοκίμασε ξανά την αποθήκευση, πριν κλείσεις την εφαρμογή.','The end of the trip was not saved on the phone. Free some space and try saving again before you close the app.'),20000,{label:T('Δοκίμασε ξανά','Try again'),fn:function(){ var z=load(); if(z.active) return; /* στο μεταξύ άρχισε νέα έξοδος */ if(sMem&&!endSave(sMem)){ setTimeout(endAsk,300); return; } B.toast(T('Η έξοδος έκλεισε και γράφτηκε στο κινητό.','The trip ended and was saved on the phone.'),6000); try{ recResume(true); }catch(e){} }}); }
function back(endAt,merged){
  /* 1.14.83: πρώτα τα σημεία του native GPS (σβηστή οθόνη), μετά το κλείσιμο της διαδρομής */
  if(!merged&&NT()&&load().active){ var w0=load(), once=false, go=function(how){ if(once) return; once=true; var w1=load(); if(w1.id!==w0.id||w1.hbk!==w0.hbk) return; /* m14: στο μεταξύ ξεκίνησε άλλη έξοδος: δεν κλείνει αυτή */ endHow=how; back(endAt,true); }; endHow='';
    /* 1.14.88: περιμένει έως 5″ (ήταν 1,5″) τα σημεία του παρασκηνίου και σημειώνει αν ήρθαν («ok») ή αν έληξε ο χρόνος («timeout») */
    mergeQ().then(function(){ go('ok'); },function(){ go('err'); }); setTimeout(function(){ go('timeout'); },5000); return; }
  /* 1.14.48: endAt = πότε τελείωσε πραγματικά, όταν η έξοδος είχε μείνει ανοιχτή */
  var NOW=(typeof endAt==='number'&&endAt>0&&endAt<Date.now())?endAt:Date.now();
  var s=load(); if(!s.active) return; if(NOW<=s.start) NOW=Date.now(); var d=NOW-s.start, sm=summary(s);
  if(TMEM&&TMEM.id===s.id) tset(TMEM);   /* σημεία που ήταν μόνο στη μνήμη */
  s.active=false; s.recw={e:NOW}; if(d>=20*60000||sm.n>0||sm.miss>0||(Array.isArray(s.tkLoss)&&s.tkLoss.length)) s.recw.k=1;
  var loc=locEnd===s.id+'|'+s.hbk, ltx=loc?locTx:''; locEnd=''; locTx=''; if(loc){ s.synced=true; s.onSrv=0; }
  if(!endSave(s)) endAsk(); else if(ltx) B.toast(ltx,9000);
  /* m-safety-1 (ChatGPT P1): αν το τέλος της εξόδου δεν φτάσει στον server, ο server τη θεωρεί ακόμη ανοιχτή → πες το καθαρά (ξαναστέλνεται μόνο του με το σήμα) */
  if(loc) endPaint(); else (function(q){ var warn=!!(q.onSrv&&alertOn(q)&&chanOk(q)); Promise.resolve(pushTrip()).then(function(){ var z=load(); if(warn&&z.id===q.id&&!z.active&&z.synced===false) B.toast('⚠ '+T('Το τέλος δεν έφτασε στον server. Ξαναδοκιμάζω. Η επαφή σου μπορεί να ειδοποιηθεί μετά τις ','The end did not reach the server. Retrying. Your contact may still be alerted after ')+hm(dueFor(q)+DUE_GRACE)+'.',12000); pendFlush().then(endPaint,endPaint); }); })(s);
  clearInterval(timer); timer=null; watch(); nativeStop();
  /* 27/11/2026: έξοδος κάτω από 20′ χωρίς ψάρια → ερώτηση «Να κρατηθεί;» (πριν πεταγόταν σιωπηλά, μόνο με μήνυμα) */
  var pos=s.last||(s.cond0&&s.cond0.lat!=null?{lat:s.cond0.lat,lon:s.cond0.lon}:null), quiet=quietEnd; quietEnd=false;
  var keep=function(){ recAsk='';
    var id=recSave(s,{retry:function(){ keep(); }}); if(!id) return; /* m-store-guard: «Δοκίμασε ξανά» ξαναγράφει την έξοδο· η διαδρομή και το σημάδι μένουν στο κινητό */
    /* m-safety-text 6 (Dinos 22/12): με 0 ψάρια το μήνυμα δεν γράφει «χωρίς ψάρια» ενώ ακολουθεί η ερώτηση «Έπιασες κάτι;»· το γράφει η απάντηση «Δεν έπιασα τίποτα» */
    B.toast(T('Η έξοδος καταχωρήθηκε: ','Trip saved: ')+dur(d)+(sm.n?', '+sm.n+' '+T('ψάρια','catches'):''));
    /* 1.6.1: πρώτα τα ψάρια χωρίς είδος (ένα πάτημα το καθένα), μετά η ερώτηση για τη θάλασσα */
    /* trip-summary (§16): στο τέλος των ερωτήσεων, η «Σύνοψη εξόδου» (Τι δούλεψε / Τι δεν δούλεψε / Τι να δοκιμάσεις) */
    var sum=function(){ if(B.tripSum) B.tripSum.show(id); }, loss=function(){ lossQuestion(id,s,sum); }, sea=function(){ seaQuestion(id,pos,loss); }, rate=function(){ rateQuestion(id,sea); };
    /* 1.14.88: έξοδος με 0 ψάρια → πρώτα «έπιασες;», για να ξέρουμε αν το 0 είναι αληθινό */
    var next=(sm.n>0||(sm.pn||0)>0)?rate:function(){ zeroQuestion(id,s.id,pos,rate,sea); };
    if(quiet) return; /* αποσύνδεση με ενεργή έξοδο: χωρίς τις ερωτήσεις μετά την έξοδο */ if(B.speciesFill) B.speciesFill(s.id,next); else next();
  };
  if(s.recw.k||quiet||!B.ask){ keep(); return; }   /* tackle-loss: έξοδος με δηλωμένη απώλεια κρατιέται */
  var drop=function(){ recAsk=''; if(!recSaid[recId(s)]){ recDone(s); B.emit('tripend',{id:null,startMs:s.start,endMs:NOW}); } B.toast(T('Καλωσόρισες πίσω. Η έξοδος δεν καταχωρήθηκε.','Welcome back. The trip was not saved.')); };
  recAsk=s.id; B.ask(T('Καλωσόρισες πίσω. Η έξοδος κράτησε '+dur(d)+' χωρίς ψάρια. Να κρατηθεί στο Ημερολόγιο;','Welcome back. The trip lasted '+dur(d)+' with no catches. Keep it in your Logbook?'),[T('Κράτησέ την','Keep it'),T('Όχι, δοκιμή ήταν','No, it was a test'),null],false,false).then(function(y){ if(y===false) drop(); else keep(); },keep);   /* σβήνεται μόνο με ρητό «Όχι»· κλείσιμο χωρίς απάντηση = κρατιέται */
}
/* 1.9.50: «Πώς ήταν το ψάρεμα;» (καλό / μέτριο / τίποτα): μετρά και τις εξόδους χωρίς ψάρι και δείχνει αν ο βαθμός της πρόγνωσης συμφωνεί με τη θάλασσα */
var RATE=[[2,T('Καλό','Good')],[1,T('Μέτριο','So-so')],[0,T('Τίποτα','Nothing')]];
function rateQuestion(id,next){ var body=h('div',{class:'bform rateq'}), sh, done=false, fin=function(){ if(done) return; done=true; if(next) setTimeout(next,250); };
  body.append(h('p',{class:'sub',text:T('Ένα πάτημα. Μετρά και όταν δεν έπιασες τίποτα: έτσι φαίνεται αν ο βαθμός της πρόγνωσης λέει την αλήθεια.','One tap. It counts even when you caught nothing: that is how we see if the forecast score tells the truth.')}));
  RATE.forEach(function(o){ body.append(h('button',{class:'btn full'+(o[0]===2?' pri':''),type:'button',text:o[1],onclick:function(){ var t=B.store.get('trips',id); if(t) B.store.save('trips',Object.assign({},t,{rate:o[0]})); sh.close(); fin(); }})); });
  body.append(h('button',{class:'linkbtn',type:'button',text:T('Παράλειψη','Skip'),onclick:function(){ sh.close(); fin(); }}));
  sh=B.sheet({title:T('Πώς ήταν το ψάρεμα;','How was the fishing?'),body:body,onclose:fin}); }
/* 1.14.88: έξοδος που τελείωσε με 0 ψάρια. «0 καταγεγραμμένα» μπορεί να σημαίνει «δεν έπιασα» ή «έπιασα και δεν τα έγραψα»: μία ερώτηση το ξεκαθαρίζει.
   fish0 = 'none' (αληθινό μηδέν, μετρά κανονικά) · 'log' (θα τα γράψει τώρα: ανοίγει η φόρμα, δεμένη με την έξοδο) · 'unlogged' (έπιασε, δεν θα τα γράψει:
   η έξοδος μένει στο ημερολόγιο αλλά βγαίνει από τον έλεγχο ακρίβειας, AlkyonScore.session → 'unlogged'). Αν κλείσει χωρίς απάντηση, δεν γράφεται τίποτα. */
/* tackle-loss (Dinos 6/12 10:15: «ναι» στην ερώτηση στο τέλος): «Έχασες εξοπλισμό σε αυτή την έξοδο;» μόνο όταν η έξοδος είχε εξοπλισμό
   (κουτί τεχνητών της εξόδου ή ψάρια με εξοπλισμό) και δεν δηλώθηκε ήδη απώλεια. Ναι → ίδιο φύλλο, στην εγγραφή της εξόδου. */
function lossQuestion(id,s,next){ var go=function(){ if(next) setTimeout(next,200); };
  /* trip-fish-loss (Dinos 6/12 14:52): ρωτά σε ΚΑΘΕ έξοδο (πριν μόνο αν η έξοδος είχε κουτί/ψάρι με τεχνητό, και ποτέ στο ψαροντούφεκο:
     «και στο ψαροντούφεκο μπορεί να χάσεις κάτι»). Όχι αν γράφτηκε ήδη απώλεια σε αυτή την έξοδο. */
  try{ if((Array.isArray(s.tkLoss)&&s.tkLoss.length)||!B.tkLossSheet){ go(); return; } }catch(e){ go(); return; }
  var spear=false; try{ spear=(s&&s.prof||(B.prof&&B.prof()))==='spear'; }catch(e){}   /* trip-type: ο τύπος της εξόδου (η έξοδος έχει ήδη κλείσει) */
  var done=false, sh, fin=function(fn){ if(done) return; done=true; try{ sh.close(true); }catch(e){} fn(); };
  var body=h('div',{class:'bform lossq'},h('p',{class:'sub',text:spear?T('Έχασες μύτη, καμάκι, σημαδούρα ή κάτι άλλο στον βυθό; Γράψ’ το εδώ: αφαιρείται από τον εξοπλισμό και δεν μετρά ως ψάρι.','Did you lose a spear tip, shaft, float or anything else on the bottom? Log it here: it is removed from your gear and does not count as a catch.'):T('Κόλλησε κάτι στον βυθό ή κόπηκε; Γράψ’ το εδώ: αφαιρείται από τον εξοπλισμό και δεν μετρά ως ψάρι.','Did something snag on the bottom or break off? Note it here: it comes off your tackle and does not count as a catch.')}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Όχι','No'),onclick:function(){ fin(go); }}),h('button',{class:'btn pri',type:'button',text:T('Ναι, έχασα','Yes, I lost some'),onclick:function(){ fin(function(){ B.tkLossSheet({trip:id,onDone:go}); }); }})));
  sh=B.sheet({title:T('Έχασες εξοπλισμό σε αυτή την έξοδο;','Did you lose any tackle on this trip?'),body:body,onclose:function(){ if(!done){ done=true; go(); } }}); }
function zeroQuestion(id,sid,pos,rate,sea){ var body=h('div',{class:'bform zeroq'}), sh, done=false, fin=function(fn){ if(done) return; done=true; if(fn) setTimeout(fn,250); };
  var set=function(v,extra){ var t=B.store.get('trips',id); if(t) B.store.save('trips',Object.assign({},t,{fish0:v},extra||null)); };
  body.append(h('p',{class:'sub',text:T('Η έξοδος έκλεισε χωρίς καταγεγραμμένο ψάρι. Ένα πάτημα, για να ξέρει η πρόγνωση αν όντως δεν έπιασες.','The trip ended with no logged catch. One tap, so the forecast knows whether you really caught nothing.')}));
  body.append(h('button',{class:'btn pri full',type:'button',text:T('Δεν έπιασα τίποτα','I caught nothing'),onclick:function(){ set('none',{rate:0}); try{ B.toast(T('Γράφτηκε ως έξοδος χωρίς ψάρια. Βοηθά την προσωπική σου πρόγνωση.','Saved as a trip with no catches. It helps your personal forecast.')); }catch(e){} fin(sea); sh.close(); }}),
    h('button',{class:'btn full',type:'button',text:T('Έπιασα, θα τα γράψω τώρα','I caught, I will log them now'),onclick:function(){ set('log'); fin(function(){ if(B.biteForm) B.biteForm(null,{trip:sid}); }); sh.close(); }}),
    h('button',{class:'btn full',type:'button',text:T('Έπιασα, αλλά δεν θα τα γράψω','I caught, but I will not log them'),onclick:function(){ set('unlogged'); fin(rate); sh.close(); }}));
  sh=B.sheet({title:T('Έπιασες κάτι;','Did you catch anything?'),body:body,onclose:function(){ fin(rate); }}); }
B.tripZero=zeroQuestion;
B.tripRate=rateQuestion; B.RATE=RATE;
/* sea-ask Στάδιο Ε (1.14.288, Dinos 14/12 19:13/19:16 + κλίμακα 22:18, «ναι» 15/12 12:46): «Πώς είναι το κύμα;» με ΜΙΑ κλίμακα παντού
   (φόρμα ψαριού και τέλος εξόδου): Λάδι · Ρυτίδες · Κυματάκι χωρίς αφρούς · Αφροί εδώ κι εκεί · Πολλοί αφροί. Χωρίς μέτρα στα κουμπιά.
   Εσωτερικά Douglas 0 / 1 (≤0,1 m) / 2 (0,1–0,5) / 3 (0,5–1,25) / ≥4 (>1,25 m). Ο αριθμός της εφαρμογής ΔΕΝ φαίνεται πριν την απάντηση (anchoring).
   Η διόρθωση κύματος (waveFactor) μένει ίδια: κάθε απάντηση γίνεται f = −1 / 0 / +1 σε σχέση με ό,τι έδειχνε η εφαρμογή στο σημείο.
   Οι παρατηρήσεις μένουν ΜΟΝΟ στο κινητό (Dinos 14/12 21:57). */
var SEAC=[{k:'oil',dg:0,lo:0,hi:0.05,el:'Λάδι',en:'Glassy'},{k:'rip',dg:1,lo:0,hi:0.1,el:'Ρυτίδες',en:'Ripples'},{k:'small',dg:2,lo:0.1,hi:0.5,el:'Κυματάκι χωρίς αφρούς',en:'Small waves, no whitecaps'},
  {k:'foam',dg:3,lo:0.5,hi:1.25,el:'Αφροί εδώ κι εκεί',en:'Some whitecaps'},{k:'many',dg:4,lo:1.25,hi:9,el:'Πολλοί αφροί',en:'Many whitecaps'}];
/* μικρά δικά μας εικονίδια (SVG): ύψος κύματος = κατηγορία, τελείες = αφροί */
function seaIco(i){ var A=[0,1.2,3,5,7][i], n=[0,0,0,2,5][i], NS='http://www.w3.org/2000/svg', sv=document.createElementNS(NS,'svg'); sv.setAttribute('viewBox','0 0 48 24'); sv.setAttribute('aria-hidden','true'); sv.setAttribute('class','seaico');
  var d='M2 14'; for(var x=2;x<46;x+=11) d+=' Q'+(x+2.75)+' '+(14-A)+' '+(x+5.5)+' 14 T'+(x+11)+' 14';
  var pa=document.createElementNS(NS,'path'); pa.setAttribute('d',i===0?'M2 14 L46 14':d); pa.setAttribute('fill','none'); pa.setAttribute('stroke','currentColor'); pa.setAttribute('stroke-width','2.4'); pa.setAttribute('stroke-linecap','round'); sv.append(pa);
  for(var j=0;j<n;j++){ var c=document.createElementNS(NS,'circle'); c.setAttribute('cx',String(7.5+j*(n>2?8:22))); c.setAttribute('cy',String(14-A-2.5)); c.setAttribute('r','1.7'); c.setAttribute('fill','currentColor'); sv.append(c); }
  return sv; }
/* f σε σχέση με ό,τι έδειχνε η εφαρμογή: −1 = πιο ήρεμη, +1 = πιο άγρια, 0 = όπως έλεγε (ή άγνωστο) */
function seaF(i,shown){ var r=SEAC[i]; if(!r||typeof shown!=='number'||!isFinite(shown)||shown<0) return 0; /* m-wave-1a: στη JS null>=0 είναι true → μια κενή τιμή έδινε f=+1 */ if(shown>r.hi*1.3+0.05) return -1; if(r.lo>0&&shown<r.lo*0.7) return 1; return 0; }
var seaT=0; /* m-wave-tell: η τελευταία εγγραφή, για να μπει και το ύψος (μόνο στο κινητό) */
function seaPut(t,x){ var a=ls.get('alkyon-seaobs',[])||[]; for(var i=a.length-1;i>=0;i--) if(a[i]&&a[i].t===t){ Object.assign(a[i],x); ls.set('alkyon-seaobs',a); return true; } return false; }
function seaRec(i,o){ /* o: {lat,lon,trip,kind,hr,ms} → εγγραφή στο alkyon-seaobs και το αντικείμενο για το ψάρι */
  var r=SEAC[i], ob={t:Date.now(),lat:+(+o.lat).toFixed(4),lon:+(+o.lon).toFixed(4),trip:o.trip||'',kind:o.kind||'trip',hr:o.hr!=null?o.hr:new Date().getHours(),cat:r.k,dg:r.dg};
  try{ var wn=B.waveNow?B.waveNow(o.lat,o.lon,o.ms||Date.now()):null; if(wn){ ob.shownSpot=wn.spot; ob.shownOpen=wn.open; ob.src=wn.src; if(wn.alg) ob.alg=wn.alg; /* m-coastwave-2: με ποια έκδοση κύματος κρίθηκε */ if(wn.distKm!=null) ob.distKm=wn.distKm; }
    else { var cn=B.condNow?B.condNow(o.lat,o.lon,o.ms||Date.now()):{}; if(cn.cond){ ob.shownOpen=cn.cond.waveM; ob.shownSpot=cn.cond.waveLoc!=null?cn.cond.waveLoc:cn.cond.waveM; ob.src=cn.cond.src; } } }catch(x){}
  ob.f=seaF(i,ob.shownSpot!=null?ob.shownSpot:ob.shownOpen);
  var a=(ls.get('alkyon-seaobs',[])||[]); if(ob.kind==='trip') a=a.filter(function(x){ return !(x.trip===ob.trip&&(x.kind||'trip')==='trip'); });
  if(ob.kind==='map') a=a.filter(function(x){ return !(x.kind==='map'&&ob.t-x.t<3600000&&Math.abs(x.lat-ob.lat)<0.01&&Math.abs(x.lon-ob.lon)<0.012); }); /* m-wave-tell: στον Χάρτη μία απάντηση ανά ώρα και ~1 km, η νεότερη αντικαθιστά (αλλιώς πολλά πατήματα θα άλλαζαν το waveFactor) */
  a.push(ob); ls.set('alkyon-seaobs',a.slice(-200)); seaT=ob.t;
  return {cat:ob.cat,dg:ob.dg,hr:ob.hr,spot:ob.shownSpot!=null?ob.shownSpot:null,open:ob.shownOpen!=null?ob.shownOpen:null,distKm:ob.distKm!=null?ob.distKm:null,src:ob.src||null}; }
/* ρωτάμε στη φόρμα ψαριού μόνο όταν αξίζει: σημείο ≠ ανοιχτά (> 0,2 m) ή αβέβαιη τιμή σημείου (χωρίς πλακίδιο ακτής / χωρίς δεδομένα)· το πολύ 1 φορά / 2 ώρες / έξοδο */
function seaWorth(lat,lon,trip){ if(lat==null||lon==null||(B.flag&&!B.flag('seaask'))) return false; /* m-flags */ try{ var q=ls.get('alkyon-seaask',null); if(q&&q.trip===(trip||'')&&Date.now()-q.t<2*3600000) return false; }catch(x){}
  var wn=B.waveNow?B.waveNow(lat,lon,Date.now()):null; return !wn||!!wn.diff||wn.src!=='coast'; }
function seaAsked(trip){ ls.set('alkyon-seaask',{trip:trip||'',t:Date.now()}); }
/* κουμπιά κλίμακας (ένα πάτημα, ξανά πάτημα = ακύρωση) */
function seaRow(onPick,cur){ var row=h('div',{class:'seaask',role:'radiogroup','aria-label':T('Πώς είναι το κύμα;','How are the waves?')}), sel=cur==null?null:cur;
  SEAC.forEach(function(r,i){ var b=h('button',{type:'button',class:'btn seab',role:'radio','aria-checked':String(sel===i),onclick:function(){ sel=sel===i?null:i; [].forEach.call(row.children,function(x,j){ x.setAttribute('aria-checked',String(sel===j)); }); onPick(sel); }},seaIco(i),h('span',{text:EN?r.en:r.el})); row.append(b); });
  return row; }
B.seaAsk={cats:SEAC,ico:seaIco,f:seaF,rec:seaRec,worth:seaWorth,asked:seaAsked,row:seaRow,put:seaPut,last:function(){ return seaT; }};
/* τέλος εξόδου: «Πώς ήταν η θάλασσα εκεί που ψάρευες;» με την ίδια κλίμακα (αντικαθιστά «Πιο ήρεμη / Όπως έλεγε / Πιο άγρια»).
   Η ώρα: του τελευταίου ψαριού της εξόδου που δεν έχει απάντηση κύματος (π.χ. από ρολόι ή γρήγορη καταγραφή), αλλιώς τώρα. */
function seaQuestion(id,pos,next){ var done=false, fin=function(){ if(done) return; done=true; if(next) setTimeout(next,250); };   /* trip-type: ο τύπος της εξόδου που μόλις έκλεισε (load().prof) */
  if((load().prof||B.prof())==='lake'||!pos){ fin(); return; } var body=h('div',{class:'bform'}), sh, at={lat:pos.lat,lon:pos.lon,ms:Date.now()};
  try{ B.store.raw('bites').forEach(function(b){ if(b.deleted||b.trip!==id||b.seaObs||typeof b.lat!=='number'||!b.date) return; var t=Date.parse(b.date+'T'+(b.time||'12:00')+':00'); if(isFinite(t)&&(!at.b||t>at.ms)) at={lat:b.lat,lon:b.lon,ms:t,b:1}; }); }catch(x){}
  var sb=at.b?T('Την ώρα του τελευταίου ψαριού (','At the time of your last catch (')+hm(at.ms)+')':T('Πες τι είδες.','Tell us what you saw.');
  /* m-wave-tell: εικόνα → ύψος → (αποστολή, κλειστή) → σύγκριση. Χωρίς το wavetell.js μένει η παλιά ερώτηση */
  if(B.waveTell){ B.waveTell.sheet({lat:at.lat,lon:at.lon,ms:at.ms,now:!at.b,trip:id,from:'trip',shore:(load().prof||B.prof())==='shore',sub:sb},fin); return; }
  body.append(h('p',{class:'sub',text:at.b?T('Την ώρα του τελευταίου ψαριού (','At the time of your last catch (')+hm(at.ms)+')':T('Ένα πάτημα. Πες τι είδες.','One tap. Tell us what you saw.')}),
    seaRow(function(i){ if(i==null) return; seaRec(i,{lat:at.lat,lon:at.lon,trip:id,kind:'trip',hr:new Date(at.ms).getHours(),ms:at.ms}); sh.close(); B.toast(T('Ευχαριστούμε. Κρατήσαμε την απάντησή σου.','Thanks. Your answer is saved.')); }));
  sh=B.sheet({title:T('Πώς ήταν η θάλασσα εκεί που ψάρευες;','How was the sea where you fished?'),body:body,onclose:fin}); }
/* ---------- r-overdue Πακέτο Α (Dinos 15/12 15:16 «Ναι και στα 2») ----------
   Α1 · 15′ πριν την ώρα επιστροφής: ειδοποίηση στο κινητό (LocalNotifications, iOS + Android) «Επιστροφή στις 17:00;» [+30′ → 17:30][+1 ώρα → 18:00][Άνοιξε]
        και φύλλο στην εφαρμογή «Επιστροφή σε 15′ · 17:00 · Αλλιώς ειδοποιείται η επαφή σου». Τα κουμπιά δείχνουν τη ΝΕΑ ώρα.
   Α2 · κάθε παράταση πάει στον server με τη διαδρομή «ext» (κλειδί εξόδου hb_key) και η επαφή παίρνει μήνυμα με τη νέα ώρα.
        Όσο η παράταση δεν έχει φτάσει, ο server κρατά την ΠΑΛΙΑ ώρα (dueFor), για να μη «χαθεί» το μήνυμα στην επαφή. Αν δεν φτάσει:
        «Η παράταση δεν στάλθηκε» (όχι ψεύτικη σιγουριά) και ξαναδοκιμάζει (tick / online). Server χωρίς «ext» (παλιό deploy): η νέα ώρα πάει
        όπως πριν και λέμε ότι η επαφή δεν ενημερώθηκε.
   Α3 · «Γύρισα» με σύρσιμο (68 px)· όχι στην οθόνη κλειδώματος.
   extN = {due, prev, at, st}: st 'pend' (στέλνεται) · 'sent' (η επαφή ενημερώθηκε) · 'srv' (η νέα ώρα στον server, χωρίς μήνυμα στην επαφή)
          · 'fail' (δεν έφτασε) · 'local' (χωρίς αυτόματη ειδοποίηση σε αυτή την έξοδο). */
var DUE_ID=777002, DUE_LEAD=15*60000, extSup=true, extP=null;
function cName(s){ return String(s.name||'').trim().slice(0,40); }
function alertOn(s){ return !!Cl()&&hasContact(s)&&!(s.noAlert&&!s.sosAt); }
function extWant(s){ return alertOn(s)&&!!s.hbk&&!!s.onSrv&&extSup; }
function extOpen(e){ return !!e&&(e.st==='pend'||e.st==='fail'); }
function dueFor(s){ return s.active&&extOpen(s.extN)&&extWant(s)&&s.extN.prev?s.extN.prev:s.due; }
function extAt(s,min){ return Math.max(s.due,Date.now())+min*60000; }
function who(s){ var n=cName(s); return T('η επαφή σου','your contact')+(n?' ('+n+')':''); }
function cap(t){ return t.charAt(0).toUpperCase()+t.slice(1); }
function extLine(s){ var e=s.extN; if(!e||e.due!==s.due) return '';
  if(e.st==='sent') return '✓ '+cap(who(s))+T(' πήρε τη νέα ώρα ',' got the new time ')+hm(e.due)+'.';
  if(e.st==='pend') return T('Στέλνεται η νέα ώρα ','Sending the new time ')+hm(e.due)+T('… Ως τότε ισχύει η ','… Until then ')+hm(e.prev)+T('.',' still applies.');
  if(e.st==='fail') return '⚠ '+T('Η παράταση δεν στάλθηκε (χωρίς σήμα;). Ξαναδοκιμάζω. Αν δεν φτάσει, η επαφή σου ειδοποιείται μετά τις ','The extension was not sent (no signal?). Retrying. If it does not get through, your contact is alerted after ')+hm(e.prev)+'.';
  if(e.st==='srv') return T('Η νέα ώρα ','The new time ')+hm(e.due)+T(' έφτασε στον server. Η επαφή σου δεν πήρε μήνυμα για την αλλαγή.',' reached the server. Your contact got no message about the change.');
  return ''; }
function sendExt(){ if(extP) return extP; var s=load(), e=s.extN; if(!s.active||!extOpen(e)||!extWant(s)) return Promise.resolve();
  if(pushUid()&&!tripMine(s,pushUid())) return Promise.resolve();
  var ses=null; try{ ses=B.cloud&&B.cloud.session&&B.cloud.session(); }catch(x){}
  extP=fetch(QP,{method:'POST',headers:{apikey:PUBK,'Content-Type':'application/json',Authorization:'Bearer '+(ses&&ses.access_token||PUBK)},body:JSON.stringify({action:'ext',id:sid(s),key:s.hbk,due:new Date(e.due).toISOString()})})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return {c:r.status,j:j||{}}; }); })
    .then(function(x){ var q=load(); if(q.id!==s.id||q.hbk!==s.hbk||!q.extN||q.extN.due!==e.due) return;
      if(x.c===200&&x.j.ok) q.extN.st=x.j.sent>0?'sent':'srv';
      else if(x.c===400||x.c===404){ if(x.c===400) extSup=false; q.extN.st='srv'; }   /* 400: server χωρίς «ext» (πριν το deploy) · 404: η έξοδος δεν είναι στον server */
      else q.extN.st='fail';
      save(q); },function(){ var q=load(); if(q.id===s.id&&q.hbk===s.hbk&&q.extN&&q.extN.due===e.due){ q.extN.st='fail'; save(q); } })
    .then(function(){ extP=null; },function(){ extP=null; });
  return extP; }
function extTo(min){ var s=load(); if(!s.active||wNoDue(s)) return Promise.resolve(null); var nd=extAt(s,min), keep=extOpen(s.extN)?s.extN.prev:null;
  s.extN={due:nd,prev:keep||s.due,at:Date.now(),st:alertOn(s)?'pend':'local'}; s.due=nd; save(s);
  if(s.extN.st==='local'){ pushTrip(); B.toast(T('Η ώρα επιστροφής έγινε ','Return time is now ')+hm(nd)+'.'); return Promise.resolve('local'); }
  B.toast(extLine(s),3500);
  return pushTrip().then(function(){ var q=load(); var l=extLine(q); if(l) B.toast(l,q.extN&&q.extN.st==='sent'?4000:9000); return q.extN&&q.extN.st; }); }
function ext(){ return extTo(30); }   /* παλιά διεπαφή (B.trip.ext): +30′ */
/* κουμπιά με τη ΝΕΑ ώρα: «→ 17:30 · +30′» και «→ 18:00 · +1 ώρα» */
function extBtns(s,after){ var mk=function(min,sub,pri){ return h('button',{class:'btn extb'+(pri?' pri':''),type:'button',onclick:function(){ if(after) after(); extTo(min); }},h('b',{text:'→ '+hm(extAt(s,min))}),h('small',{text:sub})); };
  return h('div',{class:'acts extrow'},mk(30,T('+30 λεπτά','+30 min'),true),mk(60,T('+1 ώρα','+1 hour'),false)); }
/* Α3: «Γύρισα» με σύρσιμο (68 px). Πληκτρολόγιο: Enter / κενό. */
function slideBack(onDone){ var knob=h('span',{class:'slk','aria-hidden':'true',text:'→'}), lab=h('span',{class:'sll',text:T('Σύρε: Γύρισα','Slide: I am back')}),
    el=h('div',{class:'slideback',role:'button',tabindex:'0','aria-label':T('Γύρισα. Σύρε προς τα δεξιά ή πάτα Enter.','I am back. Slide right or press Enter.')},lab,knob), x0=null, dx=0, mx=0, done=false;
  function fin(){ if(done) return; done=true; el.classList.add('done'); vib(30); onDone(); }
  function set(v){ dx=Math.max(0,Math.min(mx,v)); knob.style.transform='translateX('+dx+'px)'; lab.style.opacity=String(Math.max(0,1-dx/((mx||1)*0.7))); }
  el.addEventListener('pointerdown',function(e){ if(done) return; mx=Math.max(0,el.clientWidth-knob.offsetWidth-8); x0=e.clientX-dx; try{ el.setPointerCapture(e.pointerId); }catch(x){} el.classList.add('drag'); });
  el.addEventListener('pointermove',function(e){ if(x0==null) return; set(e.clientX-x0); });
  var up=function(){ if(x0==null) return; x0=null; el.classList.remove('drag'); if(mx>0&&dx>=mx*0.85){ set(mx); fin(); } else set(0); };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
  el.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fin(); } });
  var s9=load(), noal=!!(s9.active&&!s9.sosAt&&(s9.noAlert||!(alertOn(s9)&&chanOk(s9)))); /* και χωρίς λογαριασμό, επαφή ή κανάλι: δεν υπάρχει ειδοποίηση να σταματήσει (κριτής γύρου 2, P2) */ /* m-watch-return α: με κλειστή ειδοποίηση δεν υπόσχεται «σταματά η ειδοποίηση» */
  return h('div',{class:'slidewrap'},el,h('small',{class:'slsub',text:noal?T('Τέλος εξόδου.','Ends the trip.'):T('Τέλος εξόδου· σταματά η ειδοποίηση της επαφής.','Ends the trip and stops the alert to your contact.')})); }
/* Α1: φύλλο «Επιστροφή στις 17:00;» (με την εφαρμογή ανοιχτή 15′ πριν, μετά την ώρα, ή από την ειδοποίηση) */
function dueSheet(){ var s=load(); if(!s.active||wNoDue(s)) return; var lt=late(s), on=alertOn(s), sh, mins=Math.max(1,Math.ceil((s.due-Date.now())/60000)), close=function(){ try{ sh.close(); }catch(e){} };
  var big=h('div',{class:'duebig'+(lt?' late':'')},h('small',{text:lt?T('Αργείς ','Late by ')+Math.max(1,Math.round((Date.now()-s.due)/60000))+T('′',' min'):T('Επιστροφή σε ','Return in ')+mins+T('′',' min')}),h('b',{text:hm(s.due)}),
    h('span',{text:on?(lt?(!(chanOk(s)&&s.synced!==false)?T('Η επαφή σου ΔΕΝ ειδοποιείται αυτόματα τώρα. Πάρε τηλέφωνο την επαφή σου.','Your contact is NOT being alerted automatically now. Call your contact.'):Date.now()<dueFor(s)+DUE_GRACE?cap(who(s))+T(' ειδοποιείται περίπου στις ',' is alerted at about ')+hm(dueFor(s)+DUE_GRACE)+'.':T('Η ώρα ειδοποίησης της επαφής σου πέρασε. Αν είσαι καλά, σύρε «Γύρισα» ή δώσε νέα ώρα.','The alert time for your contact has passed. If you are OK, slide “I’m back” or set a new time.')) /* m-safety-text 5 + 2ος γύρος: ώρα αντί «σε λίγα λεπτά»· ποτέ «ειδοποιήθηκε» (η εφαρμογή δεν ξέρει αν παραδόθηκε)· χωρίς κανάλι ή αν ο server δεν ξέρει την έξοδο το λέει καθαρά */:T('Αλλιώς ειδοποιείται ','Otherwise ')+who(s)+T('.',' is alerted.')):T('Σε αυτή την έξοδο δεν ειδοποιείται κανείς αυτόματα.','Nobody is alerted automatically on this trip.')}));
  var body=h('div',{class:'bform dueq'},big,extBtns(s,close),on?h('p',{class:'sub extnote',text:cap(who(s))+T(' παίρνει τη νέα ώρα μόλις επιβεβαιωθεί.',' gets the new time once it is confirmed.')}):null,
    slideBack(function(){ setTimeout(function(){ close(); back(); },250); }),h('button',{class:'linkbtn',type:'button',text:T('Κλείσε','Close'),onclick:close}));
  sh=B.sheet({title:lt?T('Πέρασε η ώρα επιστροφής','Past your return time'):T('Επιστροφή στις ','Back at ')+hm(s.due)+T(';','?'),body:body}); }
function dueCheck(){ var s=load(); if(!s.active||wNoDue(s)||s.sosAt||document.hidden||Date.now()<s.due-DUE_LEAD||s.dueAsk===s.due) return; if(document.querySelector('.sheet')) return;
  s.dueAsk=s.due; save(s); dueSheet(); }
/* m-safety-1: άδεια ειδοποιήσεων του κινητού → cb('on' | 'off' | 'unknown'). «on» μόνο όταν έχει δοθεί· ό,τι δεν ξέρουμε σίγουρα = 'unknown' (κριτική ChatGPT: μην υπόσχεσαι υπενθύμιση με άγνωστη άδεια) */
function notifState(cb){ var done=false, fin=function(v){ if(!done){ done=true; cb(v==='granted'?'on':v==='denied'?'off':'unknown'); } }; setTimeout(function(){ fin(''); },1500);
  try{ var L=LNp(); if(L&&L.checkPermissions){ L.checkPermissions().then(function(r){ fin(r&&r.display); },function(){ fin(''); }); return; }
    fin(window.Notification?Notification.permission:''); }catch(e){ fin(''); } }
B.tripNotifState=notifState;
function LNp(){ try{ return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications||null; }catch(e){ return null; } }
var dueKey=null; /* m-watch-return α: null (όχι '') ώστε στο πρώτο πέρασμα να ακυρώνονται υπενθυμίσεις που προγραμμάτισε παλιότερη έκδοση με την ψεύτικη ώρα */
/* ειδοποίηση 15′ πριν: ξαναπρογραμματίζεται όταν αλλάζει η ώρα, σβήνει στο τέλος της εξόδου / μετά από SOS */
function dueSync(){ var ln=LNp(); if(!ln) return; var s=load(), now=Date.now(), act=!!(s.active&&!s.sosAt&&!wNoDue(s)), on=act&&alertOn(s)&&chanOk(s) /* m-safety-1 #3: «ειδοποιείται η επαφή» μόνο αν υπάρχει κανάλι που στέλνει ο server (πριν το έγραφε και για επαφή μόνο με τηλέφωνο) */,
    due=dueFor(s), /* m14 (Μ1.58): όσο η παράταση δεν επιβεβαιώθηκε, ο server ειδοποιεί με την παλιά ώρα → το ίδιο και η υπενθύμιση */
    plan=act?duePlan(due===s.due?s:Object.assign({},s,{due:due}),on).filter(function(n){ return n.at>now+30000; }):[], k=plan.length?s.id+'|'+tripGen(s)+'|'+due+'|'+s.due+'|'+(on?1:0)+'|'+B.LANG+'|'+plan.length:'';
  if(k===dueKey) return; dueKey=k; var c=ln.cancel({notifications:DUE_IDS.map(function(i){ return {id:i}; })}); if(c&&c.catch) c.catch(function(){}); dueClear(ln); if(!plan.length) return;
  var ty={id:'ALK_DUE',actions:[{id:'back',title:T('Γύρισα','I am back'),foreground:true},{id:'ext30',title:'+30′ → '+hm(s.due+30*60000),foreground:true},{id:'ext60',title:T('+1 ώρα → ','+1 hour → ')+hm(s.due+60*60000),foreground:true}]};
  (B.lnTypes?B.lnTypes('ALK_DUE',ty):Promise.resolve()).then(function(){ return ln.schedule({notifications:plan.map(function(n){ return {id:n.id,title:n.title,body:n.body,
    schedule:{at:new Date(n.at),allowWhileIdle:true},channelId:'alkyon',smallIcon:'ic_stat_alkyon',iconColor:'#FF7A4D',actionTypeId:'ALK_DUE',extra:{alkDue:1,id:s.id,g:tripGen(s),due:due,req:s.due}}; })}); })
    .catch(function(){ dueKey=''; }); }
/* m-safety-1 #3: υπενθυμίσεις επιστροφής. Τ−15′ και Τ πάντα· στο ⅓ και στα ⅔ του περιθωρίου (5′, 10′) μόνο όταν η επαφή όντως θα ειδοποιηθεί. Καθαρή συνάρτηση, για test. */
var DUE_IDS=[DUE_ID,DUE_ID+1,DUE_ID+2,DUE_ID+3], DUE_GRACE=15*60000;
/* κριτική ChatGPT (P1): και οι ήδη εμφανισμένες υπενθυμίσεις φεύγουν όταν αλλάξει η ώρα ή τελειώσει η έξοδος (τα κουμπιά τους δεν ισχύουν πια) */
function dueClear(ln){ try{ if(!ln.getDeliveredNotifications||!ln.removeDeliveredNotifications) return; ln.getDeliveredNotifications().then(function(r){ var mine=((r&&r.notifications)||[]).filter(function(n){ return DUE_IDS.indexOf(+n.id)>=0; }); if(mine.length) return ln.removeDeliveredNotifications({notifications:mine}); }).catch(function(){}); }catch(e){} }
function duePlan(s,on){ var w=who(s), g=DUE_GRACE, al=hm(s.due+g), tail=on?'':T(' Δεν ειδοποιείται κανείς αυτόματα.',' Nobody is alerted automatically.');
  /* κριτική ChatGPT (P1): μια ειδοποίηση μπορεί να φτάσει αργά (Doze, εξοικονόμηση μπαταρίας) → παντού απόλυτες ώρες, ποτέ «σε Ν′» */
  var at=T('Στις ','At ')+al+T(' ειδοποιείται ',' ')+w+(EN?' is alerted.':'.');
  var out=[{id:DUE_IDS[0],at:s.due-DUE_LEAD,title:T('Επιστροφή στις ','Back at ')+hm(s.due)+T(';','?'),body:on?at+T(' Πάτα παρατεταμένα για παράταση.',' Long-press to extend.'):T('Πάτα παρατεταμένα για παράταση.','Long-press to extend.')+tail},
    {id:DUE_IDS[1],at:s.due,title:T('Ώρα επιστροφής ','Return time ')+hm(s.due)+T('. Γύρισες;','. Are you back?'),body:on?at+T(' Πάτα «Γύρισα» ή δώσε παράταση.',' Tap “I am back” or extend.'):T('Πάτα «Γύρισα» ή δώσε παράταση.','Tap “I am back” or extend.')+tail}];
  if(on) [1,2].forEach(function(i){ out.push({id:DUE_IDS[1+i],at:s.due+g*i/3,title:T('Πέρασε η ώρα επιστροφής ','Past your return time ')+hm(s.due),body:at+T(' Πάτα «Γύρισα» ή δώσε παράταση.',' Tap “I am back” or extend.')}); });
  return out; }
B.tripDuePlan=function(s,on){ return duePlan(s,on); };
(function(){ var ln=LNp(); if(!ln||!ln.addListener) return; try{ ln.addListener('localNotificationActionPerformed',function(a){ var x=a&&a.notification&&a.notification.extra; if(!x||!x.alkDue) return; var s=load(); if(!s.active||s.id!==x.id) return;
  /* η ώρα άλλαξε από τότε που βγήκε η ειδοποίηση: τα κουμπιά της δεν ισχύουν, ανοίγει το φύλλο */
  /* req: η ώρα που ζητήθηκε, αν εκκρεμεί παράταση · g: η Έναρξη που τη βγάζει (ίδιο id ή ίδια ώρα δεν φτάνει). Το «Γύρισα» ξαναελέγχεται και τη στιγμή που κλείνει την έξοδο */
  var u0=pushUid(), ok=function(){ var z=load(); return !!z.active&&z.id===x.id&&x.g===tripGen(z)&&+x.due===dueFor(z)&&(x.req==null||+x.req===z.due)&&pushUid()===u0; }, same=ok();
  if((a.actionId==='ext30'||a.actionId==='ext60')&&same) extTo(a.actionId==='ext30'?30:60).then(function(){ setTimeout(B.tripSheet,400); });
  else if(a.actionId==='back'&&same) setTimeout(function(){ if(ok()) back(); else dueSheet(); },400);   /* «Γύρισα»: κλείνει την έξοδο όπως το κουμπί της εφαρμογής */
  else setTimeout(dueSheet,600); }); }catch(e){} })();
B.on('trip',dueSync);
function sos(){
  var s=load(); s.due=Date.now()-60000; s.sosAt=Date.now(); s.sosU=pushUid(); gExp(s); save(s);
  var manual=function(){ chooseSend(load(),'sos'); };
  /* 1.14.0: και στα κοντινά σκάφη (sosnear.js): η επαφή ασφαλείας ειδοποιείται όπως πριν */
  try{ if(B.sosNear) B.sosNear.start({quiet:true}); }catch(e){}
  /* r-sos (15/12/2026): μετά το SOS ανοίγει το φύλλο βοήθειας: VHF 16 / DSC → θέση με μεγάλα γράμματα → αριθμός έκτακτης ανάγκης της χώρας
     (και λιμενικό) → επαφή (αυτόματα μέσω Telegram ή κουμπί WhatsApp/SMS). Χωρίς sosnear.js: όπως πριν. */
  var help=function(auto){ var H=B.sosNear&&B.sosNear.helpSheet; if(!H) return false; var f=null; try{ f=B.trip&&B.trip.fix&&B.trip.fix(); }catch(e){} H(f&&f.lat!=null?f:B.lastPos(),null,{kind:'sos',auto:auto,contact:auto?null:manual}); return true; };
  trackPos().then(function(){ var d=load(), auto=!!(d.tgLinked&&d.synced!==false); if(auto) B.toast(T('SOS στάλθηκε. Η επαφή σου ειδοποιείται αυτόματα στο Telegram.','SOS sent. Your contact is being notified on Telegram.')); if(!help(auto)&&!auto) manual(); },function(){ if(!help(false)) manual(); });
}

/* ---------- οθόνες ---------- */
/* 1.14.48: έξοδος που έμεινε ανοιχτή πάνω από 14 ώρες: ρωτά αν τελείωσε, για να μη χαλάνε οι ώρες και τα «ψάρια ανά ώρα» */
var STALE_H=14, staleAsk=0;
function staleEnd(s){ var last=0; try{ B.store.raw('bites').forEach(function(b){ if(b.deleted||b.trip!==s.id||!b.date) return; var t=Date.parse(b.date+'T'+(b.time||'12:00')+':00'); if(isFinite(t)&&t>last) last=t; }); }catch(e){}
  var g=last?last+30*60000:(s.due&&s.due>s.start&&!wNoDue(s)?s.due:s.start+6*3600000); return Math.max(s.start+10*60000,Math.min(g,Date.now()-60000)); }
function staleCheck(){ var s=load(); if(!s.active||!s.start) return; var hrs=(Date.now()-s.start)/3600000; if(hrs<STALE_H||Date.now()-staleAsk<3*3600000) return;
  if(document.querySelector('.sheet')) return; staleAsk=Date.now(); var g=staleEnd(s), sh, sameDay=new Date(g).toDateString()===new Date().toDateString();
  var when=hm(g), dstr=sameDay?'':(' ('+new Date(g).toLocaleDateString(B.LANG==='en'?'en-GB':'el-GR',{day:'numeric',month:'short'})+')');
  var body=h('div',{class:'bform'},h('p',{class:'sub',text:T('Η έξοδος είναι ανοιχτή ','This trip has been open for ')+Math.round(hrs)+T(' ώρες. Αν γύρισες και ξέχασες να πατήσεις «Τέλος», διάλεξε πότε τελείωσε, για να βγουν σωστά οι ώρες.',' hours. If you are back and forgot to tap “End”, choose when it ended so the hours come out right.')}),
    h('button',{class:'btn pri full',type:'button',text:T('Τελείωσε στις ','Ended at ')+when+dstr,onclick:function(){ sh.close(); back(g); }}),
    h('button',{class:'btn full',type:'button',text:T('Τελείωσε τώρα','Ended just now'),onclick:function(){ sh.close(); back(); }}),
    h('button',{class:'linkbtn',type:'button',text:T('Είμαι ακόμα έξω','I am still out'),onclick:function(){ sh.close(); }}));
  sh=B.sheet({title:T('Τελείωσε η έξοδος;','Has the trip ended?'),body:body}); }
setTimeout(staleCheck,4000); document.addEventListener('visibilitychange',function(){ if(!document.hidden) setTimeout(staleCheck,1500); });
B.tripStaleCheck=staleCheck;
/* watch-sync (1/12/2026): «Αναίρεση» μετά τη λήξη από το ρολόι: ο server είχε κλείσει την ασφάλεια (status 'done'), εδώ ξαναστέλνεται ενεργή */
function reopen(){ var s=load(); if(!s.active) return Promise.resolve(); gExp(s); s.synced=undefined; save(s); return pushTrip(); }
/* tackle-loss (1.14.150, Dinos 6/12 10:15): «Έχασα εξοπλισμό» χωρίς ψάρι. Κρατιέται ΜΕΣΑ στην έξοδο (κατάσταση όσο τρέχει, εγγραφή εξόδου στο τέλος:
   tkLoss:[{t,lat,lon,tk:[id],why}]), ποτέ ως ψάρι: δεν αγγίζει μετρητές, «Πότε τσιμπάνε», μάθηση, Δείκτη, Best Spots, συμμετοχή. */
/* m-tk-lossn (δηλωμένη αλλαγή του Εξοπλισμού, Dinos 25/12/2026 07:16): το lossAdd γυρίζει true μόνο αν η εγγραφή βρέθηκε γραμμένη (και όχι δεύτερη φορά το ίδιο lid)·
   το lossDel σβήνει με lid (κείμενο) ή, για τις παλιές εγγραφές, με την ώρα (αριθμός), και γυρίζει αν έσβησε κάτι. */
function lossAdd(x){ var s=load(); if(!s.active||!x) return false; if(x.lid&&(s.tkLoss||[]).some(function(e){ return e.lid===x.lid; })) return true; s.tkLoss=(s.tkLoss||[]).concat([x]); save(s); var s2=load(); return !!(s2.active&&(s2.tkLoss||[]).some(function(e){ return x.lid?e.lid===x.lid:e.t===x.t; })); }
function lossDel(t){ var s=load(); if(!s.active||!s.tkLoss) return false; var n0=s.tkLoss.length; s.tkLoss=s.tkLoss.filter(function(e){ return typeof t==='string'?e.lid!==t:e.t!==t; }); if(s.tkLoss.length===n0) return false; save(s); return (load().tkLoss||[]).length<n0; } /* m-tk-lossn: αληθινό αποτέλεσμα (γεμάτο κινητό) */
function lossList(){ var s=load(); return s.active&&Array.isArray(s.tkLoss)?s.tkLoss.slice():[]; }
/* m-storm-start (Dinos 26/12 04:34, ασφάλεια): η Έναρξη δεν γράφει ποτέ «Μέσα στα όριά σου» με πρόγνωση καταιγίδας, ούτε όταν λείπει ο κωδικός καιρού.
   hs = ώρες της πρόγνωσης από την τωρινή, ms(q) → αρχή της ώρας, now0 = αρχή της τωρινής ώρας, end = επιστροφή + 15′.
   Κοιτά ΟΛΕΣ τις ώρες (όχι ως την πρώτη εκτός ορίων): storm = πρώτη ώρα με κωδικό ≥ 95, gap = λείπει ώρα ή κωδικός. */
var STORM=95; /* ίδιο με το storm.code του score-config.js */
function stormCode(q){ return !!(q&&q.code!=null&&q.code>=STORM); }
function stormScan(hs,ms,now0,end){ var o={storm:null,now:false,gap:false}, next=now0; for(var i=0;i<hs.length;i++){ var t=ms(hs[i]); if(t>=end) break; if(t<now0) continue; if(t>next) o.gap=true; next=t+3600000; if(typeof hs[i].code!=='number'||!isFinite(hs[i].code)) o.gap=true; if(!o.storm&&stormCode(hs[i])){ o.storm=hs[i]; o.now=t<=now0; } } if(next<end) o.gap=true; return o; }
/* m-storm-after (Μ2.34, Ε2.6): καταιγίδα έξω από την έξοδο αλλά δίπλα της. all = όλες οι ώρες της πρόγνωσης (και όσες πέρασαν), due = επιστροφή.
   before = η ώρα πριν από την τωρινή, after = πρώτη ώρα μετά το end (επιστροφή + 15′) ως 3 ώρες μετά την επιστροφή. 
   gap = λείπει ώρα ή κωδικός ανάμεσα στο end και στις 3 ώρες μετά την επιστροφή (ChatGPT P1): τότε δεν ελέγχθηκε όλο το διάστημα, άρα κανένα «✓»· το κενό μέσα στην έξοδο το λέει το stormScan. */
function stormNear(all,ms,now0,end,due){ var o={before:null,after:null,gap:false,gapB:false}, lim=due+3*3600000, has={}; for(var i=0;i<all.length;i++){ var t=ms(all[i]); if(typeof all[i].code==='number'&&isFinite(all[i].code)) has[t]=1; if(!stormCode(all[i])) continue; if(t===now0-3600000) o.before=all[i]; else if(t>=end&&t<=due+3*3600000&&(!o.after||t<ms(o.after))) o.after=all[i]; } for(var u=now0;u<=lim;u+=3600000) if(u>=end&&!has[u]) o.gap=true; o.gapB=!has[now0-3600000]; return o; }
B._stormScan=stormScan; B._stormNear=stormNear; B.STORM=STORM;
B.trip={extTo:extTo,dueSheet:dueSheet,extLine:function(){ return extLine(load()); },loss:{add:lossAdd,del:lossDel,list:lossList,box:function(){ var s=load(); return s.active&&s.lure&&Array.isArray(s.lure.box)?s.lure.box.slice():[]; }},state:load,active:function(){ return !!load().active; },mergeNow:function(){ return NT()&&load().active?mergeQ():Promise.resolve(0); },back:back,reopen:reopen,ext:ext,sos:sos,srv:function(){ return srv; },onServer:function(){ var s=load(); return !!(s.active&&s.onSrv&&s.synced!==false); },fix:function(){ return fixP; },track:function(){ var t=ls.get('alkyon-track',null), s=load(); return s.active&&t&&t.id===s.id?t:null; }};
/* trip-one (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ): έξοδος που ξεκίνησε στο ρολόι → ίδια έξοδος και στο κινητό (ίδιος κωδικός, ίδια ώρα έναρξης), χωρίς ειδοποίηση επαφής.
   Τα τεχνητά: το κουτί της προηγούμενης εξόδου (alkyon-lure-last), αν έχει, ώστε να δουλεύει το «Άλλαξα τεχνητό» στο ρολόι. */
B.tripJoin=function(tid,startMs){ if(load().active||!tid) return false; var lure=null;
  try{ var L=ls.get('alkyon-lure-last',{})||{}, ok=function(id){ try{ return !!B.store.get('tackle',id); }catch(e){ return false; } }, box=(L.box||[]).filter(ok).slice(0,5), r=L.rods===2&&box.length>1?2:1, t0=startMs>0?startMs:Date.now();
    if(box.length&&tProf!=='spear') lure={mode:L.mode||null,box:box,rods:r,seg:[{r:1,tk:box[0],t:t0}].concat(r===2?[{r:2,tk:box[1],t:t0}]:[])}; }catch(e){}
  return start({id:String(tid),start:startMs,fromWatch:1,due:Date.now()+8*3600e3,notify:false,lure:lure})!==false; };
B.tripStart=function(o){ o=o&&typeof o==='object'?o:null; /* v31z541: o.where = σημείο από την αυτόματη ερώτηση */
  var d=load();
  if(d.active){ B.tripSheet(); return; }
  /* nc265 (Part K 110 Α1): λίμνη στην Κύπρο → ώρες φραγμάτων (1 ώρα πριν την ανατολή – 1 ώρα μετά τη δύση)· προειδοποίηση αν τώρα ή η επιστροφή είναι εκτός */
  var damEl=h('p',{class:'trhint damhint',hidden:true});
  function damDraw(){ try{ var pp=B.lastPos?B.lastPos():null, on=typeof tProf!=='undefined'&&tProf==='lake'&&B.damCy&&B.damCy(pp&&pp.lat,pp&&pp.lon), dh=on&&B.damText?B.damText(pp&&pp.lat,pp&&pp.lon):null;
    damEl.hidden=!dh; if(!dh) return; var bk=tm.value?toMs(tm.value):0, x=!dh.w.ok?T('⚠ Τώρα είναι εκτός ωρών. ','⚠ It is outside the hours now. '):bk>dh.w.b?T('⚠ Η επιστροφή σου είναι μετά τις ','⚠ Your return is after ')+B.damHM(dh.w.b)+'. ':'';
    damEl.textContent=x+dh.t; damEl.classList.toggle('warn',!!x||!!dh.shut); /* r-cy-2027: και όταν η Άχνα είναι κλειστή */ }catch(e){ damEl.hidden=true; } }
  var tm=h('input',{type:'time'}), chips=h('div',{class:'chips',style:{margin:'0'}});
  /* trip-type (1.14.172, Dinos 21:51 «ναι, επιλογή στην έναρξη»): από πού ψαρεύεις σε αυτή την έξοδο· προεπιλογή ο τύπος της προηγούμενης εξόδου, αλλιώς του Προφίλ.
     Ο τύπος μένει στην έξοδο και στα ψάρια της· αλλάζει το εικονίδιο και την οθόνη εξόδου. Το Προφίλ δεν αλλάζει. */
  /* m-fishctx-start α: «Με ποιο σκάφος;» — μόνο για Βάρκα, με 2+ σκάφη και ανοιχτό διακόπτη fishstart. Με ένα σκάφος η οθόνη είναι όπως πριν. */
  var VS=B.vessels||null, vRow=h('div',{class:'tsvsl',role:'radiogroup','aria-label':T('Με ποιο σκάφος;','Which boat?'),hidden:true}), vFirst=h('p',{class:'trhint tsvfirst',hidden:true}), vNote=h('p',{class:'trhint tsvnote',hidden:true}), vSel=null;
  function vList(){ try{ return VS?VS.list().filter(function(v){ return v.kind!=='shore'; }):[]; }catch(e){ return []; } }
  function vOn(){ try{ return !!(VS&&(!B.flag||B.flag('fishstart'))&&tProf==='boat'&&vList().length>=2); }catch(e){ return false; } }
  var V_OTHER={id:'v_other',main:false,kind:'boat',other:1,name:T('Άλλο σκάφος','Another boat'),limits:{wind:10,gust:15,wave:0.5}}; /* m-start-c: τα αλλάζει ο χρήστης μόνο για αυτή την Έναρξη (δεν θυμόμαστε χαλαρά όρια για το επόμενο ξένο σκάφος) */
  function shRec(){ try{ return VS?VS.list().filter(function(v){ return v.kind==='shore'; })[0]||null:null; }catch(e){ return null; } }
  function vNm(v){ return (v.name||'').trim()||(B.fishCtx?B.fishCtx.label(v.kind,EN,true):v.kind); }
  /* m-fishctx-start2 (Dinos 26/12, εικόνες 10–12): νέα Έναρξη με το φύλλο «Πού θα ψαρέψεις;». Κλειστή ρύθμιση: ανοίγει μόνο ο διαχειριστής από το Προφίλ, ώσπου να περάσει από κριτές και κινητό. */
  var zN=B.startNew(), zFr=zN&&B.startFresh(), zK='river', zPF='', zM='', zFirst=false;
  function frOn(){ return !!(zFr&&zPF&&zW!=='sea'&&zOn()&&window.AKFresh); }
  function frSnap(){ var x=AKFresh.mark(ls.get(AKFresh.KEY,null),zW,zPF); if(x) try{ x.limits.wave=VS.baseLimits().wave; }catch(e){} return x; } /* το κύμα δεν κρίνεται· κρατά του ★ για να μη χαλαρώσει τίποτα άλλο */
  function frV(){ var L=AKFresh.get(ls.get(AKFresh.KEY,null),zW,zPF); return {id:'v_fresh',main:false,fresh:1,name:B.whereNames(zEnv()).f(zPF),limits:{wind:L[0],gust:L[1],wave:99}}; }
  function vCur(){ if(frOn()) return frV(); if(typeof zOn==='function'&&zOn()){ if(tProf==='shore') return shRec(); if(tProf!=='boat'&&tProf!=='spear') return null; if(zP==='shore') return shRec(); if(zP==='other') return V_OTHER; return vList().length>=2&&zP&&VS.get(zP)?VS.get(zP):null; } return vOn()&&vSel&&VS.get(vSel)?VS.get(vSel):null; }
  function sBoat(){ return tProf==='boat'||(tProf==='spear'&&typeof zP!=='undefined'&&!!zP&&zP!=='shore'); } function seaW(q){ return sBoat()&&q.waveOff!=null?q.waveOff:q.wave; } /* m-open-wave: από σκάφος τα όρια κρίνονται με το κύμα ανοιχτά· το q.wave είναι μειωμένο κοντά στην ακτή. Από στεριά και σε λίμνη μένει το τοπικό (Β.4, forecast.js) */
  function vOv0(q,L){ if(frOn()) return AKFresh.over(q,L); /* λίμνη / ποτάμι: ανάβει ΑΠΟ την τιμή, χωρίς κύμα */ var v=seaW(q); return (q.wind!=null&&q.wind>L.wind)||(q.gust!=null&&q.gust>L.gust)||(v!=null&&v>L.wave); }
  /* εκτός ορίων του σκάφους που διάλεξες· και ό,τι η Πρόγνωση λέει «όχι ασφαλές» για λόγο άλλο από τα όρια του ★ (καταιγίδα) */
  function vOver(q,L){ if(stormCode(q)) return true; /* m-storm-start: η καταιγίδα δεν χαλαρώνει με κανένα μέσο */ if(vOv0(q,L)) return true; if(frOn()) return false; /* όχι q.safe: κρίθηκε με όρια θάλασσας */ if(q.safe!==false) return false; try{ return !vOv0(q,VS.baseLimits()); }catch(e){ return true; } }
  function vDraw(){ var on=vOn(), a=on?vList():[]; vRow.hidden=!on; startVsl=null; vFirst.hidden=true; vNote.hidden=true;
    if(typeof zOn==='function'&&zOn()){ vRow.hidden=true; startVsl=((tProf==='boat'||tProf==='spear')&&zP&&zP!=='other'&&zP!=='shore'&&VS.get(zP))?zP:null; if(!startVsl&&(tProf==='shore'||(tProf==='spear'&&zP==='shore'))&&shRec()) startVsl=shRec().id; vHints(vCur()||(startVsl?VS.get(startVsl):null)); return; }
    if(!on) return;
    if(!vSel||!VS.get(vSel)){ var lst=ls.get('alkyon-trip-vessel-last',null), m0=VS.main(); vSel=(lst&&VS.get(lst)&&VS.get(lst).kind!=='shore')?lst:(m0&&m0.kind!=='shore'?m0.id:a[0].id); }
    startVsl=vSel; var U=window.AlkyonUnits, wv=function(x){ return U&&U.wave?U.wave(x):B.num(x,1)+' m'; };
    vRow.replaceChildren.apply(vRow,[h('span',{class:'tsvttl',text:T('Με ποιο σκάφος; · όρια άνεμος/ριπές · κύμα','Which boat? · limits wind/gusts · waves')})].concat(a.map(function(v){ var L=VS.limOf(v.limits); return h('button',{type:'button',role:'radio',class:'tsvb','data-id':v.id,'aria-checked':String(v.id===vSel),onclick:function(){ if(vSel===v.id) return; vSel=v.id; vDraw(); try{ condDraw(); }catch(e){} }},
      h('b',{text:(v.main?'★ ':'')+vNm(v)}),h('small',{text:Math.round(L.wind)+'/'+Math.round(L.gust)+' kn · '+wv(L.wave),'aria-label':T('άνεμος ','wind ')+Math.round(L.wind)+T(', ριπές ',', gusts ')+Math.round(L.gust)+T(' κόμβοι, κύμα ',' knots, waves ')+wv(L.wave)})); }).concat([h('button',{type:'button',class:'tsvmore linkbtn',text:T('Τα σκάφη μου ›','My boats ›'),onclick:function(){ B.loadScripts(['vessels-view.js']).then(function(){ B.vesselsView.open(function(){ try{ vDraw(); condDraw(); }catch(e){} }); }).catch(function(){}); }})])));
    vHints(VS.get(vSel)); }
  function vHints(c){ if(c&&c.fresh){ vNote.hidden=false; vNote.textContent=T('⚠ Οι ειδοποιήσεις ανέμου δεν καλύπτουν αυτή την έξοδο. Άνοιγε συχνά την εφαρμογή.','⚠ Wind alerts do not cover this trip. Open the app often.'); return; } var U=window.AlkyonUnits, wv=function(x){ return U&&U.wave?U.wave(x):B.num(x,1)+' m'; }, f=c&&(c.kind==='kayak'||c.kind==='float')?VS.firstLimits(c.kind):null, cl=c?VS.limOf(c.limits):null;
    if(c&&c.other){ vFirst.hidden=false; var st0=cl.wind<=10&&cl.gust<=15&&cl.wave<=0.5; vFirst.textContent=(st0?T('Άλλο σκάφος (φίλου, ενοικιασμένο): αυστηρά όρια μόνο για αυτή την έξοδο · άνεμος ≤ ','Another boat (a friend’s, rented): strict limits for this trip only · wind ≤ '):T('Άλλο σκάφος (φίλου, ενοικιασμένο): τα όρια που έβαλες, μόνο για αυτή την έξοδο · άνεμος ≤ ','Another boat (a friend’s, rented): the limits you set, for this trip only · wind ≤ '))+cl.wind+' kn, '+T('ριπές ≤ ','gusts ≤ ')+cl.gust+' kn, '+T('κύμα ≤ ','waves ≤ ')+wv(cl.wave)+'.'; }
    if(f&&cl.wind===f.wind&&cl.gust===f.gust&&cl.wave===f.wave){ vFirst.hidden=false; vFirst.textContent=T('Αρχικά όρια ','Starting limits · ')+B.fishCtx.label(c.kind,EN,true).toLowerCase()+' · '+T('άνεμος ≤ ','wind ≤ ')+f.wind+' kn, '+T('ριπές ≤ ','gusts ≤ ')+f.gust+' kn, '+T('κύμα ≤ ','waves ≤ ')+wv(f.wave)+'. '+T('Τα αλλάζεις από «Τα σκάφη μου».','Change them in “My boats”.'); }
    /* ChatGPT P1 (20/12): με σκάφος ≠ ★ ο server και το ρολόι κοιτάνε ακόμα το ★ → να το ξέρει ο χρήστης πριν ξεκινήσει */
    /* m-start-c · ChatGPT P1: Ακτή χωρίς κάρτα «Ακτή» → να φαίνεται ότι ισχύουν τα όρια του ★ (π.χ. κύμα 2,2 m για βράχια) */
    try{ var m7=VS.main(); if(!c&&typeof zOn==='function'&&zOn()&&zW==='sea'&&zP==='shore'&&m7&&m7.kind!=='shore'){ vNote.hidden=false; vNote.textContent=T('Δεν έχεις ορίσει όρια Ακτής · ισχύουν τα όρια του ★ ','You have not set Shore limits · the limits of ★ ')+vNm(m7)+' ('+zLim(VS.limOf(m7.limits))+T('). Όρισέ τα από «Τα σκάφη μου».',') apply. Set them in “My boats”.'); return; } }catch(e){}
    /* m-start-noboat: κανένα σκάφος → ποια όρια ισχύουν στην Ακτή, και ποια κοιτάνε οι ειδοποιήσεις */
    try{ if(!VS.main()&&typeof zOn==='function'&&zOn()&&zW==='sea'){ var bL=VS.baseLimits(), b0=zLim(bL).replace(/ (?=(kn|m|ft)\b)/g,'\u00a0'); if(zP==='shore'&&!c){ vNote.hidden=false; vNote.textContent=T('Δεν έχεις ξεχωριστά όρια για την Ακτή. Ισχύουν τα γενικά όρια (','You have not set separate shore limits. Your general limits apply (')+b0+').'; return; }
      if(c&&c.other){ vFirst.hidden=true; /* τα γράφει ήδη η κάρτα */ vNote.hidden=false; vNote.textContent=T('Οι ειδοποιήσεις καιρού και το ρολόι χρησιμοποιούν τα γενικά όρια (','Weather alerts and the watch use your general limits (')+b0+').'+(['wind','gust','wave'].some(function(k){ return bL[k]>+c.limits[k]; })?T(' Μπορεί να μη σε ειδοποιήσουν όταν ξεπεραστούν τα όρια αυτής της εξόδου.',' They may not warn you when this trip’s limits are exceeded.'):''); return; } } }catch(e){}
    var mm=VS.main(); if(c&&mm&&mm.id!==c.id){ vNote.hidden=false; vNote.textContent=T('Οι ειδοποιήσεις καιρού και το ρολόι χρησιμοποιούν τα όρια του ★ ','Weather alerts and the watch use the limits of ★ ')+vNm(mm)+(c.kind==='shore'?T('. Μέσα στην εφαρμογή ισχύουν τα όρια της Ακτής.','. Inside the app your Shore limits apply.'):T('. Μέσα στην εφαρμογή ισχύουν τα όρια του σκάφους που διάλεξες.','. Inside the app the limits of the boat you picked apply.')); } }
  var tp0=ls.get('alkyon-trip-prof-last',null), tProf=B.PROF[tp0]?tp0:(B.profBase?B.profBase():B.prof()), tpRow=h('div',{class:'tptype',role:'radiogroup','aria-label':T('Από πού ψαρεύεις;','Where are you fishing from?')});
  function tpSet(k,fromZone){ if(tProf===k) return; tProf=k; tpDraw(); if(!fromZone&&zOn()) zFromProf(); try{ vDraw(); }catch(e){} typeParts(); if(typeof restorePairs==='function'){ pairsOn=[]; pairNm=[]; tgs=[]; pairOrd=null; restorePairs(); c3Draw(); fsPaint(); } if(!fromZone) zDraw(); }
  function tpDraw(){ tpRow.replaceChildren.apply(tpRow,Object.keys(B.PROF).map(function(k){ return h('button',{type:'button',role:'radio',class:'tpb','aria-checked':String(k===tProf),onclick:function(){ tpSet(k); }},B.profIcon?h('i',{'aria-hidden':'true',html:B.profIcon(k)}):null,h('span',{text:({boat:T('Βάρκα','Boat'),shore:T('Στεριά','Shore'),lake:T('Λίμνη','Lake'),spear:T('Ψαροντούφεκο','Spearfishing')})[k]||B.PROF[k]})); })); } /* m-tripstart-one: σύντομες ετικέτες για το segmented· λέξεις Βάρκα/Στεριά (Dinos 14/12, nc265), όχι Σκάφος/Ακτή του mockup */
  tpDraw(); try{ vDraw(); }catch(e){}
  var farOk='';
  var durSel=4, tmManual=false; /* m-tripstart-a (§2): η ώρα επιστροφής υπολογίζεται στο ▶ (τώρα + διάρκεια), όχι στο άνοιγμα της φόρμας */
  function dueNow(){ if(!tmManual&&durSel) return Date.now()+durSel*3600000; return tm.value?toMs(tm.value):0; }
  function setDur(hrs){ durSel=hrs; tmManual=false; try{ if(lb&&lb.night) lb.night(); }catch(e){} var t=new Date(Date.now()+hrs*3600000); tm.value=B.pad(t.getHours())+':'+B.pad(t.getMinutes()); try{ tmPaint(); }catch(e){} [].forEach.call(chips.children,function(c){ c.setAttribute('aria-pressed',String(+c.dataset.h===hrs)); }); damDraw(); }
  [2,3,4,6,8].forEach(function(x){ chips.append(h('button',{type:'button',class:'chip',data:{h:x},text:x+T(' ώ',' h'),'aria-label':x+T(' ώρες',' hours'),onclick:function(){ setDur(x); try{ retPaint(); }catch(e){} }})); }); setDur(o&&o.plan&&+o.plan.dur>0?+o.plan.dur:4); /* m-plan-a: διάρκεια του σχεδίου· η επιστροφή μετρά από το ▶ */
  tm.addEventListener('input',function(){ tmManual=true; durSel=0; [].forEach.call(chips.children,function(c){ c.setAttribute('aria-pressed',String(c.classList.contains('tsclk'))); }); damDraw(); try{ scPaint(); retPaint(); }catch(e){} });
  /* v31z530: χωρίς αυτόματη συμπλήρωση του browser (έβαζε το όνομα του χρήστη)· παλιά τιμή που είναι όνομα ανθρώπου αγνοείται */
  var rv=String((o&&o.where)||(tripAway(d)?'':d.route)||'').trim(), ses=(B.cloud&&B.cloud.session&&B.cloud.session())||{}, bad=[ses.name,ses.email,d.name,d.contactName,(d.contact&&d.contact.name)].filter(Boolean).map(function(x){ return String(x).trim().toLowerCase(); });
  if(rv&&bad.indexOf(rv.toLowerCase())>=0) rv='';
  var rt=h('input',{type:'text',maxlength:'80',value:rv,placeholder:T('Πού πας; (προαιρετικό) π.χ. Πωμός','Where? (optional) e.g. Pomos'),autocomplete:'off',autocapitalize:'sentences',name:'alk-trip-where',enterkeyhint:'done',spellcheck:'false'});
  /* m-tripstart-a (brief m-tripstart §4, Dinos 17/12 18:43): «Απώλεια σήματος» chips 60′ / 90′ / 120′ / Όχι. Προεπιλογή ανά τύπο (Σκάφος 90′, Ακτή/Λίμνη 60′, Ψαροντούφεκο Όχι)·
     ό,τι διάλεξες σε έναν τύπο θυμάται για τον ίδιο τύπο (silBy)· παλιά τιμή 30′ κρατιέται ως «30′» μέχρι να αλλάξει. Ίδιο πεδίο sil στον server. */
  var SILD={boat:90,shore:60,lake:60,spear:0}, silTouched=false, silRow=h('div',{class:'chips lchips tsil',role:'radiogroup','aria-label':T('Απώλεια σήματος','Lost signal')}), sil={value:'0'};
  function silDef(tp){ var by=d.silBy||{}; if(by[tp]!=null) return +by[tp]; if(d.sil===30) return 30; return SILD[tp]!=null?SILD[tp]:60; }
  function silDraw(){ var opts=[60,90,120,0]; if(+sil.value===30) opts.unshift(30); silRow.replaceChildren.apply(silRow,opts.map(function(m){ return h('button',{type:'button',class:'chip',role:'radio','aria-checked':String(+sil.value===m),'aria-pressed':String(+sil.value===m),text:m?m+'′':T('Όχι','No'),onclick:function(){ sil.value=String(m); silTouched=true; silDraw(); try{ scPaint(); }catch(e){} }}); })); }
  var nt=h('input',{type:'checkbox',checked:true}), gpAuto=ls.get('alkyon-gps-auto','0')==='1', gp=h('input',{type:'checkbox',checked:gpsOn()||gpAuto});
  var c=hasContact(d), logged=!!Cl(), ex=null, lb=null, lsg=null; /* trip-type-form: χτίζονται στο typeParts() με τον τύπο της εξόδου */
  /* απλή μορφή: επαφή σε μία γραμμή, πότε γυρνάς, πού πας, ειδοποίηση· τα υπόλοιπα στο «Περισσότερα» */
  var SH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>';
  /* m-tripstart-a (brief §3): μία κάρτα ασφάλειας με διακόπτη και τις δύο αιτίες με την ΠΡΑΓΜΑΤΙΚΗ κατάσταση (Ε1: χωρίς δικό σου Telegram ο έλεγχος σήματος δεν τρέχει· Ε6: κλειστός διακόπτης = καμία ειδοποίηση) */
  function scFresh(){ d=load(); c=hasContact(d); logged=!!Cl(); try{ scPaint(); }catch(e){} }
  function openContact(){ if(!B.safetyCard) return; var cs=B.sheet({title:T('Επαφή ασφαλείας','Safety contact'),body:B.safetyCard({onSaved:function(){ try{ cs.close(); }catch(e){} }}),stack:true,onclose:function(){ setTimeout(scFresh,60); }}); }   /* m-safety-contact-app (Ε3): μετά την αποθήκευση πίσω στην Έναρξη */
  var scBody=h('div',{class:'tsclines'}), scSw=h('label',{class:'tg tscsw'},nt,h('span',{class:'tscswl'}));
  var info=h('div',{class:'tcontact tsafe'},h('span',{class:'tci',html:SH}),h('div',{class:'tx'},scSw,scBody));
  var nfSt='unknown';
  function nfTest(){ var ln=LNp(); if(!ln) return; var fail=function(){ nfSt='off'; scPaint(); B.toast(T('Οι ειδοποιήσεις είναι κλειστές. Άνοιξέ τες από τις Ρυθμίσεις του κινητού › Alkyon › Ειδοποιήσεις.','Notifications are off. Turn them on in phone Settings › Alkyon › Notifications.'),7000); };
    (ln.requestPermissions?ln.requestPermissions():Promise.resolve({display:'granted'})).then(function(r){ if(!r||r.display!=='granted'){ fail(); return; } nfSt='on'; scPaint();
      return ln.schedule({notifications:[{id:DUE_ID+9,title:T('Δοκιμή Alkyon','Alkyon test'),body:T('Έτσι θα έρθει η υπενθύμιση επιστροφής.','This is how the return reminder will arrive.'),schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true},channelId:'alkyon',smallIcon:'ic_stat_alkyon',iconColor:'#FF7A4D'}]})
        .then(function(){ B.toast(T('Η δοκιμή προγραμματίστηκε για σε 5″. Κλείδωσε την οθόνη τώρα.','Test scheduled in 5″. Lock the screen now.'),6000); }); }).catch(fail); }
  function scPaint(){ var nm=d.name||T('η επαφή σου','your contact'), cl=contactLine(d), lines=[];
    scSw.hidden=!(logged&&c); scSw.querySelector('.tscswl').textContent=T('Ειδοποίηση επαφής: ','Alert contact: ')+nm;
    if(!logged){ lines.push(h('button',{type:'button',class:'linkbtn tsl warn tsnoacc',text:cl.t,onclick:openContact})); }   /* Ε3: κουμπί προς την κάρτα επαφής (πριν σκέτο κείμενο) */
    else if(cl.unk){ lines.push(h('small',{class:'tsl tsunk',text:cl.t})); }
    else if(d.cleg==='ask'){ lines.push(h('button',{type:'button',class:'linkbtn tsl warn',text:cl.t,onclick:openContact})); }
    else if(!c){ lines.push(h('button',{type:'button',class:'linkbtn tsl warn',text:T('Χωρίς επαφή ασφαλείας · όρισε ›','No safety contact · set one ›'),onclick:openContact})); }
    else if(!nt.checked){ lines.push(h('b',{class:'tsl off tsoff',text:'⛔ '+T('Χωρίς ειδοποίηση σε αυτή την έξοδο','No alert on this trip')}),h('small',{class:'tsl off',text:nm+T(' ΔΕΝ θα ειδοποιηθεί σε αυτή την έξοδο (ούτε για καθυστέρηση ούτε για σήμα) · δεν θα μάθει αν αργήσεις · το SOS μένει διαθέσιμο',' will NOT be alerted on this trip (neither late return nor lost signal) · will not know if you are late · SOS stays available')})); }
    else if(!chanOk(d)){ lines.push(h('button',{type:'button',class:'linkbtn tsl warn',text:T('✗ Η επαφή δεν έχει Telegram ή email: δεν ειδοποιείται αυτόματα · Ρύθμιση ›','✗ Your contact has no Telegram or email: not alerted automatically · Set up ›'),onclick:openContact})); }
    else { var due=dueNow(), al=due?due+15*60000:0, tmw=al&&new Date(al).toDateString()!==new Date().toDateString();
      /* m-tripstart-one (mockup v12): «20:55 αν δεν γυρίσεις (επιστροφή + 15′)» · «ή 90′ χωρίς σήμα και χωρίς απάντηση ›» (πλήρης κανόνας στο πάτημα) */
      lines.push(h('b',{class:'tsl ok tsal'},h('span',{class:'tsalM',text:(tmw?T('αύριο ','tomorrow '):'')+(al?hm(al):'—')+' '+T('αν δεν γυρίσεις','if you are not back')}),h('small',{class:'tsalx'},h('span',{class:'tsalL',text:' '+T('(επιστροφή + 15′)','(return + 15′)')}),h('span',{class:'tsalS','aria-hidden':'true',text:' (+15′)'}))));
      var sv=+sil.value||0; if(!sv) lines.push(h('button',{type:'button',class:'linkbtn tsl off tsrule',text:T('Χωρίς έλεγχο σήματος ›','No signal check ›'),onclick:function(){ panel('more'); }})); if(sv>0) lines.push(d.selfLinked?h('button',{type:'button',class:'linkbtn tsl ok tsrule','aria-label':T('ή ','or ')+sv+T('′ χωρίς σήμα και χωρίς απάντηση','′ no signal and no answer'),onclick:function(){ panel('more'); }},h('span',{class:'tsalL',text:T('ή ','or ')+sv+T('′ χωρίς σήμα και χωρίς απάντηση\u00a0›','′ no signal and no answer\u00a0›')}),h('span',{class:'tsalS','aria-hidden':'true',text:T('ή ','or ')+sv+T('′ χωρίς σήμα και απάντηση\u00a0›','′ no signal and no answer\u00a0›')})):h('button',{type:'button',class:'linkbtn tsl off tsrule',text:T('Χαμένο σήμα: θέλει σύνδεση του δικού σου Telegram ›','Lost signal: needs your own Telegram connected ›'),onclick:openContact})); }
    /* m-safety-1 #2: μόνο στην εγκατεστημένη εφαρμογή (στο web δεν υπάρχουν τοπικές υπενθυμίσεις): προειδοποίηση όταν οι ειδοποιήσεις του κινητού είναι κλειστές + δοκιμή */
    if(LNp()){ if(nfSt==='off') lines.push(h('small',{class:'tsl warn tsnfoff',role:'status',text:'⚠ '+T('Ειδοποιήσεις κινητού κλειστές: δεν θα πάρεις υπενθύμιση επιστροφής.','Phone notifications are off: you will not get a return reminder.')}));
      lines.push(h('button',{type:'button',class:'linkbtn tsl tsnftest',text:T('Δοκιμή υπενθύμισης ›','Test the reminder ›'),onclick:nfTest})); }
    /* m-safety-contact-app (σημείο 16): χωρίς φρέσκια απάντηση του server, καμία ένδειξη ✓ για τα κανάλια· γράφει «όπως ήταν … · δεν ελέγχθηκε» ή «Εκκρεμεί αλλαγή» */
    var cs9=null; try{ cs9=logged&&(c||d.cpend)?cStat(d):null; if(cs9&&cs9.t&&cs9.k!=='ok'&&cs9.k!=='none'&&cs9.k!=='leg') lines.push(h('small',{class:'tsl tscst warn',role:'status',text:(cs9.k==='pend'?'⏳ ':'')+cs9.t})); }catch(e){}
    scBody.replaceChildren.apply(scBody,lines); info.classList.toggle('ok',!!(logged&&c&&nt.checked&&chanOk(d))); info.classList.toggle('warn',!(logged&&c&&nt.checked&&chanOk(d))); info.classList.toggle('off',!!(logged&&c&&!nt.checked));
    try{ scHead.textContent=T('ΜΕ ΤΗΝ ΕΝΑΡΞΗ','ON START')+(logged&&c&&d.name?' · '+String(d.name).toLocaleUpperCase('el'):''); scBadge.hidden=!(logged&&c&&nt.checked); var v9=cView(d); scBadge.textContent=(cs9&&cs9.k!=='ok')?'':v9.tgLinked&&v9.email?'email ✓ · Telegram ✓':v9.tgLinked?T('Telegram συνδεδεμένο ✓','Telegram connected ✓'):v9.email?T('email ✓','email ✓'):''; if(!scBadge.textContent) scBadge.hidden=true; }catch(e){} }
  nt.addEventListener('change',scPaint);
  if(LNp()) notifState(function(st){ nfSt=st; if(st!=='unknown') scPaint(); });
  var tmOut=h('b',{class:'ttout','aria-live':'polite'});   /* m-safety-ui: 24ωρη ώρα με «Σήμερα / Αύριο» και πόσο μακριά (το πεδίο ώρας του κινητού μπορεί να δείχνει 12ωρο «12:57 AM») */
  function tmPaint(){ var v=/^(\d\d):(\d\d)$/.exec(tm.value||''); if(!v){ tmOut.textContent=''; return; } var n=new Date(), t=new Date(n.getFullYear(),n.getMonth(),n.getDate(),+v[1],+v[2]).getTime(); if(t<=Date.now()) t+=864e5; var m=Math.round((t-Date.now())/60000); tmOut.textContent=dueTxt(t)+' · '+Math.floor(m/60)+' h '+B.pad(m%60)+'′'; }
  tm.addEventListener('input',tmPaint); setTimeout(tmPaint,0);
  var tmRow=h('label',{class:'ttime'},h('span',{text:T('Επιστροφή έως','Back by')}),tm,tmOut);
  /* 1.14.23: στόχος (προαιρετικό): κάνει σωστά τα στοιχεία «πότε τσιμπάνε» ανά είδος */
  /* 1.14.78: μία γραμμή που σέρνεται οριζόντια (η φόρμα χωράει σε μία οθόνη), πρώτο το «Αναζήτηση» για οποιοδήποτε είδος, μετά τα επιλεγμένα,
     μετά οι προτάσεις: τα είδη που πιάνεις πιο συχνά και, για νέο χρήστη χωρίς ψάρια, τα είδη της εποχής στην περιοχή του. Έως 4 στόχοι. */
  var tgs=(o&&o.plan&&Array.isArray(o.plan.tg)?o.plan.tg.slice(0,4):[]), tgChips=h('div',{class:'chips sm tgchips'}), tgN=h('em',{class:'tgn',text:''}), sugg=[], EN_=EN;
  function tgKey(o){ return String(o.latin||o.name||'').toLowerCase(); }
  function tgAdd(o){ var k=tgKey(o); if(!k) return; for(var i=0;i<tgs.length;i++) if(tgKey(tgs[i])===k) return; if(tgs.length>=4){ B.toast(T('Έως 4 είδη.','Up to 4 species.'),2500); return; } tgs.push(o); tgDraw(); }
  function tgDel(o){ var k=tgKey(o); tgs=tgs.filter(function(x){ return tgKey(x)!==k; }); tgDraw(); }
  function tgDraw(){ tgChips.replaceChildren(h('button',{type:'button',class:'chip sm tgfind',onclick:function(){ if(B.speciesPick) B.speciesPick(function(nm,sp){ tgAdd({name:nm,latin:(sp&&sp.la)||''}); }); }},h('span',{'aria-hidden':'true',text:'🔍 '}),T('Αναζήτηση','Search')));
    tgs.forEach(function(o){ tgChips.append(h('button',{type:'button',class:'chip sm',text:o.name,'aria-pressed':'true',onclick:function(){ tgDel(o); }})); });
    var have={}; tgs.forEach(function(o){ have[tgKey(o)]=1; });
    sugg.forEach(function(o){ if(have[tgKey(o)]) return; tgChips.append(h('button',{type:'button',class:'chip sm',text:o.name,'aria-pressed':'false',onclick:function(){ tgAdd(o); }})); });
    tgN.textContent=tgs.length?' · '+tgs.length+T(' επιλεγμένα',' selected'):''; tgChips.scrollLeft=0; if(lsg) lsg.refresh(tgs); /* Φάση 2 τεχνητών: η πρόταση ακολουθεί τους στόχους */ }
  function buildSugg(){ sugg=[]; try{ var tops={}, seen={}; var famT=function(p){ return p==='lake'?'lake':p==='spear'?'spear':'sea'; }, curP=(B.prof&&B.prof())||'boat';
    B.store.raw('bites').forEach(function(b){ if(b.deleted||b.miss||!b.species) return; if(famT(b.prof||'boat')!==famT(curP)&&!(famT(curP)==='sea'&&famT(b.prof||'boat')==='spear')&&!(famT(curP)==='spear'&&famT(b.prof||'boat')==='sea')) return; /* m-tripstart-fix (Dinos 19/12): στη λίμνη μόνο ψάρια λίμνης, στη θάλασσα μόνο θάλασσας */ var k=String(b.latin||b.species).toLowerCase(); (tops[k]=tops[k]||{n:0,name:b.species,latin:b.latin||''}).n++; });
    Object.keys(tops).sort(function(a,b){ return tops[b].n-tops[a].n; }).forEach(function(k){ var nm=String(tops[k].name).toLowerCase(); if(seen[nm]||seen[k]||sugg.length>=8) return; seen[nm]=seen[k]=1; sugg.push(tops[k]); });
    if(curP==='lake'){ var DBL={}; (window.SPECIES_DB||[]).forEach(function(r){ if(r[2]) DBL[String(r[2]).toLowerCase()]=r; }); lakeSp().forEach(function(la){ var r=DBL[la.toLowerCase()]; if(!r||sugg.length>=8||seen[la.toLowerCase()]) return; var el=r[0]?String(r[0]).split('/')[0].trim():'', nm=EN_?(r[1]||el):(el||r[1]); if(!nm||seen[nm.toLowerCase()]) return; seen[la.toLowerCase()]=seen[nm.toLowerCase()]=1; sugg.push({name:nm,latin:r[2]}); }); return; }
    if(sugg.length<8){ var mi=new Date().getMonth(), REG=window.SPECIES_REG||{}, pp=B.lastPos?B.lastPos():null, cur=(B.prof&&B.prof()==='lake')?'f':(pp&&window.regionAt?window.regionAt(pp.lat,pp.lon):'m'), DB={};
      (window.SPECIES_DB||[]).forEach(function(r){ if(r[2]) DB[String(r[2]).toLowerCase()]=r; });
      (window.SPKB||[]).filter(function(x){ return x.l&&x.m&&(x.m[mi]||0)>=2&&DB[x.l.toLowerCase()]&&(REG[x.l.toLowerCase()]||'m').indexOf(cur)>=0; }).sort(function(a,b){ return (b.m[mi]||0)-(a.m[mi]||0); }).forEach(function(x){ var k=x.l.toLowerCase(), r=DB[k]; if(seen[k]||sugg.length>=8) return; var el=r[0]?String(r[0]).split('/')[0].trim():'', nm=EN_?(r[1]||el):(el||r[1]); if(!nm||seen[nm.toLowerCase()]) return; seen[k]=seen[nm.toLowerCase()]=1; sugg.push({name:nm,latin:r[2]}); }); }
  }catch(e){} }
  /* trip-type-form (1.14.177, Dinos 7/12 01:22/01:57): ό,τι εξαρτάται από τον τύπο της εξόδου ξαναχτίζεται όταν αλλάζεις «Από πού ψαρεύεις;»
     (πριν χτιζόταν μία φορά με τον τύπο του Προφίλ): προτάσεις/τεχνητά (όχι στο ψαροντούφεκο, γλυκού νερού στη λίμνη), λιμάνι/σημείο εκκίνησης
     και λίστα ελέγχου (μόνο βάρκα), είδη-στόχοι της εποχής (γλυκού νερού στη λίμνη), συμβουλή λαγοκέφαλων (βάρκα/στεριά). Ό,τι έχεις ήδη βάλει μένει. */
  var lureW=h('div',{class:'tlurew'}), exW=h('div',{class:'texw'}), pestEl=null;
  var keepBox=null; /* small-1208 (Κ1.32): τα τεχνητά που είχες διαλέξει μένουν όταν αλλάζεις τύπο (και μέσα από το ψαροντούφεκο, που δεν έχει τεχνητά) */
  /* m-tripstart β1: «Τεχνική και εξοπλισμός ›» με περίληψη (τεχνική · σετ · κουτιά · τεχνητά), ανοίγει μέσα στη φόρμα */
  function gearDet(){ var sm=h('small',{class:'tgsum',hidden:true}), d0=h('div',{class:'tlure tgear tgflat'},sm,lb.el); /* m-fish-v12: χωρίς πτυσσόμενο «Τεχνική και εξοπλισμός» — κουτιά/σετ/νύχτα φαίνονται κατευθείαν (mockup v12) */
    function p(){ var t=lb.sum?lb.sum():''; sm.textContent=t||T('προαιρετικό','optional'); } p(); if(lb.onChange) lb.onChange(p); if(lb.due) lb.due(dueNow); return d0; }
  var keepBx=[]; function typeParts(){ if(lb&&lb.box) keepBox=lb.box(); try{ if(lb&&lb.boxRows) keepBx=lb.boxRows().filter(function(r){ return r.on&&!r.auto; }).map(function(r){ return r.k; }); }catch(e){} B.withProf(tProf,function(){ ex=B.tripStartExtras?B.tripStartExtras(rt):null; lb=B.lureStartBlock?B.lureStartBlock():null; lsg=lb&&B.lureSugBlock?B.lureSugBlock(lb):null; buildSugg(); });
    if(keepBox&&lb&&lb.keep){ lb.keep(keepBox); if(lsg) lsg.draw(); }
    if(keepBx.length&&lb&&lb.setBoxOn&&lb.boxRows){ var R0=lb.boxRows(); keepBx.forEach(function(k){ if(R0.some(function(r){ return r.k===k&&!r.on; })) lb.setBoxOn(k,true); }); } /* c3 (small-1208): τα κουτιά που διάλεξες με το χέρι μένουν όταν αλλάζεις τύπο */
    if(lsg&&lb.onChange) lb.onChange(function(){ lsg.draw(); });
    if(lb&&lb.onChange) lb.onChange(function(){ if(typeof c3Draw==='function'){ c3Draw(); fsPaint(); } clLine(); }); /* c3 · m-start-closed: η γραμμή ακολουθεί την τεχνική */
    lureW.replaceChildren.apply(lureW,[lsg?lsg.el:null,lb?gearDet():null].filter(Boolean)); lureW.hidden=!lureW.firstChild;
    exW.replaceChildren.apply(exW,ex?ex.nodes:[]);
    if(pestEl) pestEl.hidden=!(tProf==='boat'||tProf==='shore');
    if(!silTouched){ sil.value=String(silDef(tProf)); silDraw(); } try{ scPaint(); }catch(e){}
    tgDraw(); damDraw(); if(pcLink&&pcLink.refresh) pcLink.refresh(); try{ if(pairsOn.length){ var O2=(B.lureTripTech&&B.lureTripTech.OPT[tProf])||[]; pairsOn=pairsOn.filter(function(x){ return O2.indexOf(x.tech)>=0; }); if(pairsOn.length) pairsApply(); } pairDraw(); condDraw(); if(typeof moreDraw==='function'&&moreSum) moreDraw(); }catch(e){} }
  var pcLink=null; typeParts();
  /* m-tripstart β2 (Dinos 18/12 09:18 «Ναι»): «ΤΙ ΚΑΙ ΠΩΣ» — ζευγάρια «είδος · τεχνική» για σήμερα εδώ (SPKB + δικά σου, B.adv.suggest),
     με τη λέξη του Δείκτη του είδους (ίδια με την Πρόγνωση › Είδη· ο Δείκτης δεν αλλάζει)· πάτημα = στόχος + τεχνική στο «Τεχνική και εξοπλισμός».
     Πρόγνωση μόνο από ό,τι υπάρχει ήδη (πάνω κάρτα / σκάφος), χωρίς νέα κλήση· χωρίς πρόγνωση: είδη της εποχής, χωρίς λέξη. */
  /* m-tripstart-one (P0 1.14.321 «Here (land)» με Σκάφος): για Σκάφος, ο Δείκτης/τα όρια/η νύχτα από το ΣΗΜΕΙΟ της Πρόγνωσης (alkyon-fcsel ≠ gps, ίδια πρόγνωση alkyon-fc7)·
     αλλιώς η θέση σου (όπως πριν). Χωρίς νέα κλήση· αν η πρόγνωση του σημείου λείπει, ζητείται στο παρασκήνιο (B.fcBg) και ξαναζωγραφίζεται. */
  function fcPt(){ try{ var id=ls.get('alkyon-fcsel','gps'); if(!id||id==='gps') return null; var a=ls.get('alkyon-places',[]); a=Array.isArray(a)?a:[]; var p=a.filter(function(x){ return x&&x.id===id; })[0]; return p&&isFinite(+p.lat)&&!(B.damPl&&B.damPl(p)) /* m-dam-fc: Πρόγνωση σε φράγμα δεν κρίνει έξοδο με σκάφος */?p:null; }catch(e){ return null; } }
  function fcPtFc(){ var p=tProf==='boat'?fcPt():null; if(!p) return null; var c7=ls.get('alkyon-fc7',null); return c7&&c7.id===p.id&&c7.fc&&!c7.fc.dam?{fc:c7.fc,at:c7.t,pt:p}:{pt:p}; }
  function fcHave(){ var pf=fcPtFc(); if(pf&&pf.fc) return pf; var me=B.lastPos?B.lastPos():null, a=B.meWxPeek?B.meWxPeek():null; if(a) return a; var c=B.crossLL||null, p=me||(c?{lat:c.lat,lon:c.lng}:null); return B.crossFc&&B.crossFc.peek?B.crossFc.peek(p?p.lat:null,p?p.lon:null):null; }
  var TMAP={'Τρόλινγκ':'troll','Jigging':'jig','Spinning':'cast','Βυθού':'bottom','Ζωντανό δόλωμα':'bottom'};
  function techOf(e,pr){ var O=(B.lureTripTech&&B.lureTripTech.OPT[pr])||[], nm=String((e&&(e.n+' '+(e.en||'')+' '+(e.l||'')))||'').toLowerCase(), out=null;
    if(/καλαμ|squid|loligo|σουπι|sepia|θράψαλ|todarod|illex/.test(nm)) out='squid'; else if(/χταπ|octop/.test(nm)) out=pr==='boat'?null:'octo';
    if(!out) (e&&e.t||[]).some(function(t){ var k=TMAP[t]; if(k==='bottom'&&pr==='boat') k=(e.d&&e.d[1]>=150)?'deep':'vert'; if(k==='cast'&&pr==='boat') k=null; if(k&&O.indexOf(k)>=0){ out=k; return true; } return false; });
    return out&&O.indexOf(out)>=0?out:null; }
  /* m-tripstart-fix (Dinos 19/12 00:47 «στο lake δεν βρίσκεις Common dentex»): Λίμνη = ψάρια γλυκού νερού (ίδια λίστα με τη φόρμα ψαριού, nc260), χωρίς Δείκτη θάλασσας */
  function LAKETECH(){ return {'Cyprinus carpio':'bottom','Micropterus nigricans':'cast','Perca fluviatilis':'cast','Oncorhynchus mykiss':'cast','Salmo trutta':'cast','Silurus glanis':'bottom','Oreochromis niloticus':'bottom','Carassius carassius':'bottom'}; }
  function lakeSp(){ return Object.keys(LAKETECH()); } /* δήλωση συνάρτησης: διαθέσιμη και στο buildSugg, που τρέχει νωρίτερα */
  function pairsLake(){ var DBL={}, out=[]; (window.SPECIES_DB||[]).forEach(function(r){ if(r[2]) DBL[String(r[2]).toLowerCase()]=r; }); lakeSp().forEach(function(la){ var r=DBL[la.toLowerCase()]; if(!r) return; var el=r[0]?String(r[0]).split('/')[0].trim():'', nm=EN?(r[1]||el):(el||r[1]); if(nm) out.push({name:nm,latin:la,tech:LAKETECH()[la],lv:'',k:-1}); }); return out; }
  /* c3b (Dinos 19/12 06:42): μόνο λέξη, χωρίς αριθμό (δεν υπάρχει Δείκτης ανά είδος)· ίδια λέξη στο φύλλο και στην κάρτα Έναρξης */
  function lvWord(k){ return [T('Χαμηλή','Low'),T('Μέτρια','Fair'),T('Καλή','Good')][k]||''; }
  function pairsNow(pr){ if(pr==='lake') return pairsLake(); var KB=window.SPKB||[], byN={}, out=[]; KB.forEach(function(e){ byN[e.n]=e; }); var f=fcHave(), S=null;
    try{ if(f&&f.fc&&f.fc.days&&f.fc.days.length&&B.adv){ var d0=f.fc.days[0], nh=new Date().getHours(), q=(d0.hours||[]).filter(function(x){ return x.hr===nh; })[0]||(d0.hours||[])[0]; if(q) S=B.withProf(pr,function(){ return B.adv.suggest(B.adv.collect(),B.adv.slot(d0,q)); }); } }catch(e){ S=null; }
    if(S&&S.species&&S.species.length){ var mx=Math.max.apply(null,S.species.map(function(x){ return x.p||0; }))||1;
      S.species.forEach(function(x){ var e=byN[x.key]; if(!e) return; var t=techOf(e,pr); if(!t) return; var kk=x.p/mx>=0.75?2:x.p/mx>=0.45?1:0; out.push({name:x.name,latin:e.l||'',tech:t,lv:lvWord(kk),k:kk}); }); }
    if(!out.length){ var mi=new Date().getMonth(); KB.filter(function(e){ return e.m&&(e.m[mi]||0)>=2; }).sort(function(a,b){ return (b.m[mi]||0)-(a.m[mi]||0); }).forEach(function(e){ var t=techOf(e,pr); if(t) out.push({name:EN?(e.en||e.n):e.n,latin:e.l||'',tech:t,lv:'',k:-1}); }); }
    if(clDol()) out=out.filter(function(x){ return !clIsDol(x); }); /* m-start-closed: η εφαρμογή δεν προτείνει κλειστό είδος */
    return out.slice(0,8); }
  var pairW=h('div',{class:'fld tpairs'}), pairsOn=[];
  /* m-tripstart-gear (brief c2): ΕΩΣ 2 ζευγάρια «είδος · τεχνική»· τα επιλεγμένα γίνονται στόχοι (target/targets) και τεχνικές, που τσεκάρουν μόνες τους κουτιά/σετ.
     Με 2/2 τα υπόλοιπα αχνά (60 %, διακεκομμένο περίγραμμα) αλλά ευανάγνωστα. ⓘ: ο Δείκτης = συνθήκες ψαρέματος, όχι ασφάλεια. */
  /*@@CLOSED m-start-closed (Dinos 24/12/2026 19:58 «Ναι», brief v3, Μ2.32): κλειστά είδη στην Έναρξη.
     Κυνηγός 1/1–14/8 σε ΚΥ / ΕΛ: η εφαρμογή δεν τον προτείνει· από τελευταία έξοδο, Σχέδιο ή με το χέρι φαίνεται γκρι (clGrey, ΕΞΩ από pairsOn / tgs: δεν φτάνει στα δεδομένα της εξόδου).
     Ίδιος κανόνας ημερομηνίας με B.fcDol.shut (το δένει το unit test)· περιοχή όπως το lawReg της φόρμας «Νέο ψάρι»: σημείο, αλλιώς χώρα χρήστη. CL_Y = EUMED_Y του bite-form.js (test).
     Ξιφίας / τόνος: η φόρμα γράφει «Απαγορεύεται η κράτηση», όχι η στόχευση → μένουν επιλέξιμα, μόνο γραμμή ⚠. Το ▶ δεν μπλοκάρεται ποτέ. */
  var CL_Y=2026, CL_DOL='coryphaena hippurus', CL_KEEP={cy:['thunnus thynnus','xiphias gladius'],gr:['thunnus thynnus','xiphias gladius','thunnus alalunga']}, clGrey=[];
  function clNrm(v){ return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z\u03b1-\u03c9]+/g,' ').replace(/\u03c2/g,'\u03c3').trim(); }
  function clDolNames(){ var e=(window.SPKB||[]).filter(function(k){ return String(k.l||'').toLowerCase()===CL_DOL; })[0], a=['κυνηγος','λαμπουγκα','mahi mahi','mahi','dolphinfish','dolphin fish']; if(e) [e.n,e.en].concat(e.a||[]).forEach(function(x){ a.push(x); }); return a.map(clNrm).filter(function(x){ return x&&x!=='dorado'; }); } /* όχι «dorado» (και τσιπούρα / άλλα είδη) ούτε «μανάλι» (μικρό μαγιάτικο): χωρίς λατινικό δεν είναι σίγουρα Κυνηγός */
  function clIsDol(x){ if(!x) return false; var la=String(x.latin||x.l||'').toLowerCase().trim(); if(la) return la===CL_DOL; var n=clNrm(x.name||x.n); return !!n&&clDolNames().indexOf(n)>=0; }
  function clToday(){ var n=new Date(); return n.getFullYear()+'-'+B.pad(n.getMonth()+1)+'-'+B.pad(n.getDate()); } /* τοπική ημερομηνία του κινητού, όχι UTC */
  function clReg(){ if(tProf==='lake') return null; var p=null; try{ p=tProf==='boat'?fcPt():null; }catch(e){} if(p&&B.region) return B.region(+p.lat,+p.lon)||'other'; var c=''; try{ c=B.country?B.country():''; }catch(e){} return c==='cy'||c==='gr'?c:'other'; }
  /* 'shut' = κλειστός με δημοσιευμένο κανόνα · 'unk' = χρονιά χωρίς δημοσιευμένο κανονισμό (⚠, όχι ⛔) · null = κανένας κανόνας */
  function clDol(date){ date=String(date||clToday()); var r=clReg(); if(r!=='cy'&&r!=='gr') return null; if(date.slice(0,4)<'2026'||date.slice(5,10)>='08-15') return null; return +date.slice(0,4)>CL_Y?'unk':'shut'; }
  function clKeepBan(x){ var r=clReg(), L=CL_KEEP[r]; if(!L||!x) return false; var la=String(x.latin||'').toLowerCase().trim(); if(la) return L.indexOf(la)>=0; var n=clNrm(x.name); return n==='ξιφιασ'||n==='swordfish'; }
  function clAdd(x,src){ var g0=clGrey.filter(clIsDol)[0]; if(g0){ if(src==='last') g0.src='last'; g0.tech=g0.tech||x.tech||null; g0.off=0; return; } /* ίδιο είδος από Σχέδιο και τελευταία έξοδο: μία γραμμή, με την τεχνική, και μένει στην τελευταία έξοδο */ clGrey.push({name:x.name||T('Κυνηγός','Mahi-mahi'),latin:x.latin||'',tech:x.tech||null,src:src}); }
  function clVis(){ return clDol()?clGrey.filter(function(g){ return !g.off; }):[]; } /* ό,τι φαίνεται: όχι όσα έσβησες με ✕, τίποτα όταν δεν ισχύει κανόνας (π.χ. Λίμνη) */
  function clTechs(){ return clVis().map(function(g){ return g.tech; }).filter(Boolean); } /* το lure.js κρατά ως 2 τεχνικές: με 2 ζευγάρια άλλης τεχνικής η τεχνική του γκρι δεν χωρά */
  function clFromTgs(){ if(!clDol()) return; var keep=[]; tgs.forEach(function(t){ if(clIsDol(t)) clAdd(t,'plan'); else keep.push(t); }); tgs=keep; } /* στόχοι από το «Σχέδιο για αύριο» */
  function clRowTx(){ return clDol()==='unk'?'⚠ '+T('Κυνηγός · κανόνας ','Mahi-mahi · ')+clToday().slice(0,4)+T(' εκκρεμεί',' rule pending'):'⛔ '+T('Κυνηγός · κλειστός ως 14/8','Mahi-mahi · closed until 14 Aug'); }
  function clMsg(){ var st=clDol(), out=[], y=clToday().slice(0,4), md=clToday().slice(5,10), spr=tProf==='spear', sea=tProf==='boat'||tProf==='shore', tr=false; try{ tr=!!(lb&&lb.techs&&lb.techs().indexOf('troll')>=0); }catch(e){}
    if(st&&(clVis().length||tgs.some(clIsDol)||(sea&&tr&&md>='06-01')))
      out.push(st==='unk'?T('Κυνηγός: ο κανόνας του '+y+' δεν έχει επιβεβαιωθεί. Το '+CL_Y+' ήταν κλειστός ως 14/8. ','Mahi-mahi: the '+y+' rule is not confirmed. In '+CL_Y+' it was closed until 14 Aug. ') /* Dinos 24/12 21:29: «δεν έχει επιβεβαιωθεί» (μένει αληθές και σε εφαρμογή που δεν ενημερώθηκε) */+(spr?T('Να μη χτυπηθεί.','Do not spear it.'):T('Να μην κρατηθεί.','Do not keep it.'))
        :T('Κυνηγός: κλειστός για ερασιτέχνες ως 14/8. ','Mahi-mahi: closed to recreational fishing until 14 Aug. ')+(spr?T('Δεν επιτρέπεται να χτυπηθεί.','It may not be shot.'):T('Αν πιαστεί, αφήνεται αμέσως.','If caught, release it at once.')));
    tgs.filter(clKeepBan).forEach(function(t){ out.push('⚠ '+t.name+': '+T('απαγορεύεται η κράτηση (ερασιτεχνική αλιεία).','not allowed to keep (recreational).')); });
    return out; }
  /* πριν από το ▶: αν ο κανόνας άρχισε να ισχύει με το φύλλο ανοιχτό (άλλαξε το σημείο ή η μέρα), το κλειστό είδος βγαίνει από τους στόχους. Το ▶ συνεχίζει. */
  function clSweep(){ try{ if(!clDol()) return; var had=pairsOn.filter(clIsDol); if(had.length){ had.forEach(function(x){ clAdd(x,'hand'); }); pairsOn=pairsOn.filter(function(x){ return !clIsDol(x); }); pairsApply(); } tgs=tgs.filter(function(t){ return !clIsDol(t); }); }catch(e){} }
  var clP=h('p',{class:'tclosed',role:'status',hidden:true});
  function clLine(){ try{ var m=clMsg(); clP.hidden=!m.length; clP.replaceChildren.apply(clP,m.map(function(t){ return h('span',{text:t}); })); }catch(e){ try{ clP.hidden=true; }catch(x){} } }
  B.tripClosed={sweep:function(){ clSweep(); return {tgs:tgs.slice(),on:pairsOn.slice()}; },dol:function(d){ return clDol(d); },isDol:clIsDol,grey:function(){ return clVis(); },msg:function(){ return clMsg(); },Y:CL_Y};
  /*@@CLOSED-END*/
  function pairKey(x){ return x.name+'|'+x.tech; }
  var pairNm=[]; /* είδη που μπήκαν από ζευγάρια· τα «Άλλο είδος» που πρόσθεσες με το χέρι μένουν */
  function pairsApply(){ try{ c3ord.box=c3ord.set=null; }catch(e){} var keep=tgs.filter(function(t){ return pairNm.indexOf(t.name)<0; }), add=pairsOn.map(function(x){ return {name:x.name,latin:x.latin}; });
    tgs=add.concat(keep).filter(function(x,i,a){ return a.map(function(y){ return y.name; }).indexOf(x.name)===i; }).slice(0,4); pairNm=add.map(function(x){ return x.name; });
    var tq=pairsOn.map(function(x){ return x.tech; }).concat(clTechs()).filter(function(t,i,a){ return t&&a.indexOf(t)===i; }); /* m-start-closed: η τεχνική του γκρι είδους μένει επιλεγμένη */ if(lb&&lb.setTechs) lb.setTechs(tq); else if(lb&&lb.setTech&&tq[0]) lb.setTech(tq[0]); }
  /* c3b (mockup v12: 3 γραμμές, οι επιλεγμένες πρώτες): η σειρά παγώνει στο άνοιγμα του φύλλου· ό,τι διαλέγεις μετά μπαίνει στο τέλος, τίποτα δεν πηδά θέση */
  var pairOrd=null, pairSig='';
  function pairRows(P){ var top=P.slice(0,3), sig=top.map(pairKey).join(';'); if(sig!==pairSig){ pairOrd=null; pairSig=sig; }
    if(!pairOrd){ var sel=pairsOn.slice(), rest=top.filter(function(x){ return !sel.some(function(y){ return pairKey(y)===pairKey(x); }); }); pairOrd=sel.concat(rest).slice(0,Math.max(3,sel.length)); }
    pairsOn.forEach(function(x){ if(!pairOrd.some(function(y){ return pairKey(y)===pairKey(x); })) pairOrd.push(x); }); return pairOrd; }
  function pairDraw(){ if(tProf==='spear'){ pairW.hidden=true; return; } pairW.hidden=false; var P=pairsNow(tProf), tn=function(k){ return k==='squid'?T('Καλαμαριέρες','Egi'):B.lureTripTech?B.lureTripTech.name(k):k; }; /* c3: όπως το mockup «Καλαμάρι · Καλαμαριέρες» */
    var info=h('button',{type:'button',class:'tpinfo','aria-label':T('Τι είναι ο Δείκτης','What the Index is'),text:'ⓘ',onclick:function(){ B.toast(T('Ο Δείκτης δείχνει τις συνθήκες ψαρέματος, όχι την ασφάλεια.','The Index shows fishing conditions, not safety.'),5000); }});
    pairW.replaceChildren(h('div',{class:'tphr'},h('span',{class:'tph'},T('ΤΙ ΚΑΙ ΠΩΣ','WHAT AND HOW'),h('small',{text:' · '+T('ΕΩΣ 2','UP TO 2')+' ('+pairsOn.length+'/2) · '+String(ptName()||T('εδώ','here')).toLocaleUpperCase(B.EN?'en':'el').replace(/[\u0301\u0384]/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')})),info));
    var byK={}; P.forEach(function(y){ byK[pairKey(y)]=y; }); pairRows(P).map(function(x){ return byK[pairKey(x)]||x; }).forEach(function(x){ var on=pairsOn.some(function(y){ return pairKey(y)===pairKey(x); }), dim=!on&&pairsOn.length>=2;
      pairW.append(h('button',{type:'button',class:'tpair'+(dim?' tpdim':''),'aria-pressed':String(on),onclick:function(){ if(on) pairsOn=pairsOn.filter(function(y){ return pairKey(y)!==pairKey(x); }); else { if(pairsOn.length>=2){ B.toast(T('Έως 2 ζευγάρια. Βγάλε ένα πρώτα.','Up to 2 pairs. Remove one first.')); return; } pairsOn=pairsOn.concat([x]); } pairsApply(); tgDraw(); pairDraw(); zPairSync(); }},
        h('span',{class:'tpn'},on?h('span',{class:'tpck','aria-hidden':'true',text:'✓ '}):null,h('b',{text:x.name}),x.tech?h('span',{text:' · '+tn(x.tech)}):null),x.lv?h('span',{class:'tpidx',text:x.lv}):null)); });
    clVis().forEach(function(g){ pairW.append(h('div',{class:'tpair tpshut'},h('span',{class:'tpn',text:clRowTx()}),h('button',{type:'button',class:'tpshx','aria-label':T('Αφαίρεση: Κυνηγός','Remove: Mahi-mahi'),text:'✕',onclick:function(){ if(g.src==='last') g.off=1; /* φεύγει μόνο για αυτή την έξοδο· η τελευταία έξοδος το κρατά */ else clGrey=clGrey.filter(function(y){ return y!==g; }); pairsApply(); tgDraw(); pairDraw(); }}))); });
    pairW.append(h('div',{class:'tpx2'},h('button',{type:'button',class:'tpxb','aria-pressed':String(!tgs.length),text:(!tgs.length?'✓ ':'')+T('Ό,τι πιάσω','Whatever bites'),onclick:function(){ if(!tgs.length&&!pairsOn.length&&!clVis().length) return; clGrey=clGrey.filter(function(g){ return g.src==='last'; }); clGrey.forEach(function(g){ g.off=1; }); /* c3b: ήδη «Ό,τι πιάσω» → τίποτα δεν αλλάζει (δεν σβήνει την τεχνική της τελευταίας εξόδου, π.χ. Βαθιά καθετή) */ pairsOn=[]; pairNm=[]; tgs=[]; if(lb&&lb.setTechs) lb.setTechs([]); tgDraw(); pairDraw(); }}),
      h('button',{type:'button',class:'tpxb tpother',text:T('Άλλο είδος ›','Other species ›'),onclick:function(){ if(pairsOn.length>=2){ B.toast(T('Έως 2 ζευγάρια. Βγάλε ένα πρώτα.','Up to 2 pairs. Remove one first.')); return; }
        /* c3 (mockup v12): «Άλλο είδος ›» = αναζήτηση· το είδος γίνεται ζευγάρι (με την τεχνική του, αν τη γνωρίζουμε) */
        if(B.speciesPick) B.withProf(tProf,function(){ B.speciesPick(function(nm,sp){ var la=(sp&&sp.la)||'', e=(window.SPKB||[]).filter(function(k){ return la&&k.l===la; })[0], t=e?techOf(e,tProf):(tProf==='lake'?(LAKETECH()[la]||null):null); if(pairsOn.some(function(y){ return y.name===nm; })) return; if(clDol()&&clIsDol({name:nm,latin:la})){ clAdd({name:nm,latin:la,tech:null},'hand'); pairDraw(); return; } /* m-start-closed: με το χέρι → γκρι, όχι στόχος */ pairsOn=pairsOn.concat([{name:nm,latin:la,tech:t,lv:'',k:-1,extra:1}]); pairsApply(); tgDraw(); pairDraw(); zPairSync(); }); }); /* λίμνη → είδη γλυκού νερού (τύπος εξόδου) */ }})));
    if(!P.length) pairW.append(h('small',{class:'sub',text:T('Πάτα «Άλλο είδος ›» για να διαλέξεις.','Tap “Other species ›” to pick one.')})); clLine(); }
  var tgRow=h('div',{class:'fld tgfld'},h('span',{},T('Άλλο είδος (έως 4)','Another species (up to 4)'),tgN),tgChips);
  /* γραμμή συνθηκών πάνω από το ▶ (ίδια όρια με την πάνω κάρτα)· παλιά πρόγνωση → «ενημ. ΩΩ:ΛΛ», χωρίς ✓ */
  var cond=h('p',{class:'tcond',role:'status'});
  function condDraw(){ var f=fcHave(); if(!f||!f.fc){ condGap(); return; } /* m-storm-start: χωρίς πρόγνωση το λέει, δεν σωπαίνει */ try{ var fc=f.fc, tz=Number.isFinite(+fc.tz)?+fc.tz:0, nowK=new Date(Date.now()+tz*60000).toISOString().slice(0,13), due=dueNow()||Date.now()+4*3600000, hs=[], all=[];
      (fc.past||[]).forEach(function(d0){ (d0&&d0.hours||[]).forEach(function(q){ if(q&&q.t) all.push(q); }); }); /* m-storm-after: στις 00:20 η προηγούμενη ώρα είναι στο fc.past, όχι στο fc.days */
      (fc.days||[]).forEach(function(d0){ (d0.hours||[]).forEach(function(q){ if(q&&q.t) all.push(q); if(q&&q.t&&q.t.slice(0,13)>=nowK) hs.push(q); }); }); if(!hs.length){ condGap(); return; }
      var ms=function(q){ return Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000; }, q0=hs[0], U=window.AlkyonUnits, w=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; }, old=Date.now()-f.at>3*3600000, bad=null, vC=vCur(), vLm=vC?VS.limOf(vC.limits):null;
      /* ChatGPT P1 (20/12): ποτέ πράσινο «Μέσα στα όριά σου» αν οι νυχτερινές ώρες περνούν τα προαιρετικά αυστηρότερα όρια νύχτας (και για το ★) */
      var NSon=!!(B.nightStrict&&B.nightStrict()&&B.nightLims), Lx=vLm||(B.limits?B.limits():null), dmap={}; (fc.days||[]).forEach(function(d9){ if(d9&&d9.date) dmap[d9.date]=d9; });
      var nite=function(q){ var d9=dmap[q.t.slice(0,10)]; if(!d9||d9.set==null) return false; var m9=+q.t.slice(11,13)*60; return m9+60>d9.set||m9<(d9.rise!=null?d9.rise:360); };
      for(var i=0;i<hs.length&&ms(hs[i])<due+15*60000;i++){ if((vC&&!vC.main?vOver(hs[i],vLm):B.limBad(hs[i],Lx,sBoat()))||(NSon&&Lx&&nite(hs[i])&&vOv0(hs[i],B.nightLims(Lx)))){ bad=hs[i]; break; } } /* m-tripstart-one: ως την ώρα ειδοποίησης (επιστροφή + 15′) */
      var mis=!bad&&B.limMiss?B.limMiss(hs.filter(function(q){ return ms(q)<due+15*60000; }),tProf==='lake'):null; /* m-miss-verdict: λείπει κύμα ή ριπές ως την ειδοποίηση → ποτέ «✓» */
      var nr=!bad&&!mis&&Lx&&B.limNear?B.limNear(hs.filter(function(q){ return ms(q)<due+15*60000; }),function(q){ return NSon&&nite(q)?B.nightLims(Lx):Lx; },tProf==='lake',function(q){ return B.nearWv(q.wave,q.waveOff,sBoat()); }):null; /* m-near-lim: με τα όρια του σκάφους που διάλεξες και τα αυστηρότερα της νύχτας */
      var ST=stormScan(hs,ms,Date.parse(nowK+':00:00Z')-tz*60000,due+15*60000), stL=null; if(ST.storm&&Lx) for(i=0;i<hs.length&&ms(hs[i])<due+15*60000;i++){ if(vOv0(hs[i],Lx)||(NSon&&nite(hs[i])&&vOv0(hs[i],B.nightLims(Lx)))){ stL=hs[i]; break; } } /* m-storm-start: με καταιγίδα, η ώρα εκτός ορίων γράφεται από κάτω */
      var vals=[(q0.dir!=null&&B.comp8?T('Άνεμος ','Wind ')+B.comp8(q0.dir)+' ':T('Άνεμος ','Wind '))+(q0.wind!=null?w(q0.wind):'–'),q0.gust!=null?T('ριπές ','gusts ')+w(q0.gust):'',seaW(q0)!=null&&tProf!=='lake'?T('κύμα ','waves ')+(U&&U.wave?U.wave(seaW(q0)):B.num(seaW(q0),1)+' m'):''].filter(Boolean).join(' · ');
      var upd=T('ενημ.\u00a0','upd.\u00a0')+hm(f.at), ptn=f.pt?(ptName()||'')+' · ':''; /* c3b: όνομα τόπου, όχι «Σημείο πρόγνωσης» */
      /* Με GPS κλειστό: ΠΟΤΕ πράσινο ✓ — γκρι «Όρια: θα ελεγχθούν με GPS» και οι τιμές του σημείου πρόγνωσης */
      /* Μ13.28 (QA Dot 30/12): με κλειστό GPS η γνωστή υπέρβαση στο σημείο της πρόγνωσης φαίνεται πρώτη· το GPS από κάτω. Ποτέ ✓ */
      var gBad=gpsOff===true&&bad&&!old;
      var hd=gBad?'⚠ '+(bad===q0?T('Εκτός ορίων τώρα','Over your limits now'):T('Εκτός ορίων από ','Over your limits from ')+bad.t.slice(11,13)+':00')+(vC?' · '+vNm(vC):''):(gpsOff!==false)?'ⓘ '+T('Όρια: θα ελεγχθούν με GPS','Limits: will be checked with GPS'):old?'⚠ '+T('Παλιά πρόγνωση (ενημ. ','Old forecast (upd. ')+hm(f.at)+')':bad?'⚠ '+(bad===q0?T('Εκτός ορίων τώρα','Over your limits now'):T('Εκτός ορίων από ','Over your limits from ')+bad.t.slice(11,13)+':00'):mis?'ⓘ '+B.limMissTxt(mis,true):nr?'! '+B.limNearTxt(nr)+(vC?' · '+vNm(vC):''):'✓ '+T('Μέσα στα όριά σου όλη την έξοδο','Within your limits for the whole trip')+(vC?' · '+vNm(vC):'');
      var ovT=function(q){ return q===q0?T('Εκτός ορίων τώρα','Over your limits now'):T('Εκτός ορίων από ','Over your limits from ')+q.t.slice(11,13)+':00'; }, extra=[], st1=!!ST.storm;
      if(gBad) extra=[T('Για το σημείο της πρόγνωσης, όχι για τη θέση σου: το GPS είναι κλειστό.','For the forecast point, not your position: GPS is off.')]; else if(gpsOff===true&&tProf==='lake') extra=[T('Δεν ξέρουμε σε ποια λίμνη είσαι: οι τιμές είναι από την τελευταία γνωστή θέση.','We do not know which lake you are at: the values are from the last known position.')];
      if(st1){ hd='⚠ '+(old?T('Τελευταία πρόγνωση: πιθανή καταιγίδα. Μην ξεκινήσεις πριν την ανανεώσεις','Last forecast: possible thunderstorm. Don’t set out until you refresh it'):ST.now?T('Πιθανή καταιγίδα τώρα · μην ξεκινήσεις','Possible thunderstorm now · don’t set out'):T('Πιθανή καταιγίδα γύρω στις\u00a0','Possible thunderstorm around\u00a0')+ST.storm.t.slice(11,13)+':00'+T(' · μην ξεκινήσεις',' · don’t set out')); extra=gpsOff!==false?T('Όρια: θα ελεγχθούν με GPS','Limits: will be checked with GPS'):stL?ovT(stL):''; }
      else if(ST.gap&&gpsOff===false&&!old&&!bad) { hd='ⓘ '+T('Ελλιπής πρόγνωση · δεν αποκλείεται καταιγίδα','Incomplete forecast · a thunderstorm can’t be ruled out'); if(mis) extra=B.limMissTxt(mis,true); else if(nr) extra=B.limNearTxt(nr); }
      else if(ST.gap) extra=[].concat(extra,T('Ελλιπής πρόγνωση · δεν αποκλείεται καταιγίδα','Incomplete forecast · a thunderstorm can’t be ruled out')); /* παλιά, GPS κλειστό ή ήδη εκτός ορίων: το κενό γράφεται από κάτω */
      /* m-storm-after: καταιγίδα ως 3 ώρες μετά την επιστροφή ή την ώρα που πέρασε → ποτέ πράσινο, πάντα πάνω από το ▶· με παλιά πρόγνωση ή εκτός ορίων ο τίτλος μένει και γράφεται από κάτω.
         Σε ≤ 2 ώρες από τώρα → «μην ξεκινήσεις» (ίδιο όριο με το «Γύρνα» του storm-trip.js)· ≤ 1 ώρα μετά την επιστροφή → «βάλε πιο νωρίς την επιστροφή». */
      var stIn=st1, afT=T('Δεν ελέγχθηκαν όλες οι ώρες μετά την επιστροφή · δεν αποκλείεται καταιγίδα','Not all hours after your return were checked · a thunderstorm can’t be ruled out'), NR=st1?{}:stormNear(all,ms,Date.parse(nowK+':00:00Z')-tz*60000,due+15*60000,due), near=!!(NR.before||NR.after);
      if(near){ var nT=NR.after?ms(NR.after):0, nGo=!!nT&&nT-Date.now()<=2*3600000, nH=nT?NR.after.t.slice(11,13)+':00':'', keep=old||(bad&&(gpsOff===false||gBad));
        var nB=T('Η πρόγνωση έδινε καταιγίδα πριν από λίγο · κοίτα τον ουρανό','The forecast had a thunderstorm a short while ago · check the sky'), nA=T('Πιθανή καταιγίδα γύρω στις\u00a0','Possible thunderstorm around\u00a0')+nH+(nGo?T(' · μην ξεκινήσεις',' · don’t set out'):T(', μετά την επιστροφή',', after your return'));
        var nAdv=T('Μπορεί να έρθει νωρίτερα.','It may come earlier.')+(nGo?'':nT-due<=3600000?T(' Βάλε πιο νωρίς την επιστροφή.',' Set an earlier return.'):T(' Μην αργήσεις.',' Don’t be late back.')), nTh=T('Άκουσες βροντή; Μείνε σε ασφαλές καταφύγιο τουλάχιστον 30′ μετά την τελευταία.','Heard thunder? Stay in safe shelter for at least 30′ after the last one.');
        var nL=[]; if(NR.after) nL.push([nA,nAdv]); if(NR.before) nL[nGo||!nL.length?'push':'unshift']([nB,nTh]); /* πρώτο ό,τι θέλει πράξη τώρα */
        if(old) hd='⚠ '+T('Παλιά πρόγνωση (ενημ. ','Old forecast (upd. ')+hm(f.at)+')'; else if(!keep) hd='⚠ '+nL[0][0];
        extra=(keep?[nL[0][0]]:[]).concat([nL[0][1]],nL[1]||[],gpsOff!==false?T('Όρια: θα ελεγχθούν με GPS','Limits: will be checked with GPS'):'',ST.gap?T('Ελλιπής πρόγνωση για την έξοδο','Incomplete forecast for the trip'):'',mis?B.limMissTxt(mis,true):nr&&!keep?B.limNearTxt(nr):'',NR.gap&&!NR.after?afT:''); st1=true; }
      else if(NR.gapB&&!NR.gap&&!stIn&&!ST.gap){ var bfT=T('Δεν υπάρχουν στοιχεία για καταιγίδα την ώρα που πέρασε · κοίτα τον ουρανό','No thunderstorm data for the hour just past · check the sky'); if(hd.slice(0,1)==='✓') hd='ⓘ '+bfT; else extra=[].concat(extra||[],bfT); }
      /* ChatGPT P1: λείπουν ώρες μετά την επιστροφή → φεύγει το «✓» και το λέει· όπου υπάρχει ήδη άλλος τίτλος, γράφεται από κάτω */
      else if(NR.gap&&!stIn&&!ST.gap){ if(hd.slice(0,1)==='✓') hd='ⓘ '+afT; else extra=[].concat(extra||[],afT); }
      if(frOn()&&hd.slice(0,1)==='✓') hd='ⓘ '+(zW==='lake'?T('Άνεμος και ριπές εντός ορίων. Κύμα: χωρίς πρόγνωση.','Wind and gusts within limits. Waves: no forecast.'):T('Άνεμος και ριπές εντός ορίων. Άγνωστη ροή, στάθμη και βάθος.','Wind and gusts within limits. Unknown flow, level and depth.')+(zPF==='bank'?'':T(' Αν αμφιβάλλεις, μην μπεις.',' If in doubt, do not go in.'))); /* ποτέ σκέτο πράσινο */
      if(st1&&!old) vals=T('Τώρα: ά','Now: w')+vals.slice(1); vals=vals.replace(/(\d) (?=\D)/g,'$1\u00a0').replace(/\u00a0·/g,' ·'); var gapT=!st1&&hd.slice(0,1)==='ⓘ'&&gpsOff===false;
      var wnT=T('Μέσα στα όριά σου όλη την έξοδο','Within your limits for the whole trip'), nrT=nr?B.limNearTxt(nr):'', wn=tProf==='lake'||!B.windNote?null:hd.indexOf('✓ '+wnT)===0?B.windNote(wnT,hd.slice(2+wnT.length)):nr&&hd.indexOf('! '+nrT)===0?B.windNote(nrT,hd.slice(2+nrT.length),B.limNearAct(nr)):null; if(wn) wn=h('b',null,wn); /* m-wind-note· κλειστός διακόπτης → null → το παλιό κείμενο */
      var sym=hd.slice(0,1); /* c3b (mockup Main): εικονίδιο στη στήλη αριστερά, γραμμή σε όλο το πλάτος της κάρτας */ cond.className='tcond'+(near?' warn storm near':st1?' warn storm':gapT?' old gap':gBad?' warn':(gpsOff!==false)?' nogps':old?' old':bad?' warn':nr?' warn nearl':' ok'); cond.hidden=false; condPlace(); /* πρώτα η θέση, μετά το κείμενο: αλλιώς ο αναγνώστης οθόνης μπορεί να το χάσει */ condSet(h('span',{class:'tcico','aria-hidden':'true',text:sym+' '}),h('span',{class:'tcbd'},wn||h('b',{text:hd.slice(2)}),[].concat(extra).filter(Boolean).map(function(x){ return h('span',{class:'tcx',text:x}); }),near&&[].concat(extra).filter(Boolean).length>3?null:h('span',{class:'tcv',text:((gpsOff!==false)?ptn:'')+vals+(old&&(near||!st1)?'':' · '+upd)}) /* m-storm-after: με πολλές γραμμές φεύγουν οι τιμές του «Τώρα», για να χωρά όλη η προειδοποίηση και σε 320 px / 130% */)); nightDraw(f); }catch(e){ condGap(); } }
  /* m-storm-start: ούτε ώρες ούτε έλεγχος (ή λάθος) → το λέει, δεν σωπαίνει */
  function condGap(){ cond.className='tcond old gap'; condSet(h('span',{class:'tcico','aria-hidden':'true',text:'ⓘ '}),h('span',{class:'tcbd'},h('b',{text:T('Ελλιπής πρόγνωση · δεν αποκλείεται καταιγίδα','Incomplete forecast · a thunderstorm can’t be ruled out')}))); cond.hidden=false; condPlace(); }
  /* m-storm-start: με πιθανή καταιγίδα η γραμμή κάθεται πάνω από το ▶ (φαίνεται πάντα, χωρίς κύλιση)· αλλιώς στην κάρτα ασφάλειας όπως πριν */
  function condSet(a,b){ var k=a.textContent+b.textContent; if(cond._k===k) return; cond._k=k; cond.replaceChildren(a,b); } /* role=status: γράφεται ξανά μόνο όταν αλλάζει το κείμενο */
  function condPlace(){ if(!foot) return; if(/ storm/.test(cond.className)){ if(cond.parentNode!==foot) foot.insertBefore(cond,go); } else if(cond.parentNode===foot) info.insertBefore(cond,nightLn); }

  var moreSum=h('small',{class:'tmsum'}), liveEl=B.liveToggle?B.liveToggle():null;
  var more=h('details',{class:'tmore tmore2'},h('summary',null,h('span',{text:T('Περισσότερα','More')}),moreSum),h('label',{class:'fld twhere','aria-label':T('Πού πας (προαιρετικό)','Where (optional)')},rt),
    h('div',{class:'fld'},h('span',{text:T('Αν χαθεί το σήμα του κινητού','If the phone signal is lost')}),silRow,h('small',{text:T('«Όχι» = μόνο αν αργήσεις. Το σήμα έρχεται από το κινητό, όχι από το ρολόι.','“No” = only if you are late. The signal comes from the phone, not the watch.')}),h('small',{text:T('Αν το κινητό σταματήσει να στέλνει σήμα για τόσο χρόνο, σε ρωτά στο Telegram και μετά ειδοποιεί την επαφή.','If the phone stops sending a signal this long, it asks you on Telegram, then alerts your contact.')})),
    exW);
  /* 1.8.31: έξω από τις «Περισσότερες ρυθμίσεις», για να φαίνεται */
  var gpRow=h('div',null,h('label',{class:'tg'},gp,h('span',{text:T('Καταγραφή διαδρομής GPS (περισσότερη μπαταρία)','Record GPS route (uses more battery)')})),gpAuto?h('p',{class:'trhint warn',text:T('Την προηγούμενη φορά το κινητό δεν έδωσε άδεια θέσης και η καταγραφή έκλεισε. Την άνοιξα ξανά: αν σε ρωτήσει το κινητό, πάτα «Να επιτρέπεται».','Last time the phone did not allow location and recording turned off. Ticked again: if the phone asks, tap “Allow”.')}):null);
  /* m-tripstart β2: «Περισσότερα» = Πού πας, λιμάνι, σήμα, ζωντανή θέση, διαδρομή GPS· η περίληψη φαίνεται κλειστό */
  if(liveEl) more.insertBefore(liveEl,more.children[2]||null); more.insertBefore(gpRow,more.children[2]||null);
  function moreDraw(){ var lv=liveEl&&liveEl.querySelector('input'), sv=+sil.value||0, b=[rt.value.trim(),T('σήμα ','signal ')+(sv?sv+'′':T('όχι','off')),T('διαδρομή GPS ','GPS route ')+(gp.checked?T('ναι','on'):T('όχι','off'))]; if(lv) b.push(T('φίλοι ','friends ')+(lv.checked?T('ναι','on'):T('όχι','off'))); moreSum.textContent=b.filter(Boolean).join(' · '); }
  more.addEventListener('change',moreDraw); more.addEventListener('click',function(){ setTimeout(moreDraw,0); }); rt.addEventListener('input',moreDraw); moreDraw();
  var gpsAsked=false, olOk=null, ncOk=false, o2Ok=false; var go=h('button',{class:'btn pri full tgo',type:'button',html:'<svg class="tgoi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg><span>'+T('Έναρξη εξόδου','Start trip')+'</span>',onclick:function(){ if(!tm.value){ B.toast(T('Βάλε ώρα επιστροφής.','Set a return time.')); return; }
    /* β1 · ChatGPT P1 (21/12): Ακτή → Εργαλεία δεν διαλέγει μόνο του σκάφος (ούτε το ★)· χωρίς ρητή επιλογή δεν ξεκινά */
    try{ if(zN&&zOn()&&zNeed()){ zSheet(); return; } }catch(e){}
    try{ if(zOn()&&zNeed()){ zOpen=true; zDraw(); B.toast(T('Διάλεξε με ποιο σκάφος βγαίνεις.','Choose which boat you take.')); var zv9=zone.querySelector('.tszv'); if(zv9&&zv9.scrollIntoView) zv9.scrollIntoView({block:'center'}); return; } }catch(e){}
    /* m-start-c · ChatGPT P1 (21/12): «Άλλο σκάφος» — (α) με ανοιχτή ζώνη το πρώτο ▶ την κλείνει, ώστε να φαίνονται η περίληψη και οι σημειώσεις (ρολόι/server = ★) πριν ξεκινήσει·
       (β) όρια πιο χαλαρά από τα αρχικά 10/15/0,5 θέλουν μία ρητή επιβεβαίωση με τις τελικές τιμές (ξανά μόνο αν αλλάξουν). */
    try{ if(zOn()&&zW==='sea'&&zP==='other'&&(tProf==='boat'||tProf==='spear')){ var OL7=V_OTHER.limits;
      if(zOpen){ zOpen=false; zDraw(); try{ vDraw(); condDraw(); }catch(e){} B.toast(T('Έλεγξε τα όρια και τις σημειώσεις και πάτα ξανά ▶.','Check the limits and the notes, then press ▶ again.')); try{ mainP.scrollTop=0; if(zone.scrollIntoView) zone.scrollIntoView({block:'start'}); }catch(e){} return; }
      var sg7=OL7.wind+'/'+OL7.gust+'/'+OL7.wave; if((OL7.wind>10||OL7.gust>15||OL7.wave>0.5)&&olOk!==sg7&&B.ask){ B.ask((vList().length?T('Πιο χαλαρά όρια για ξένο σκάφος: άνεμος ≤ ','Looser limits on an unfamiliar boat: wind ≤ '):T('Πιο χαλαρά όρια από τα αρχικά: άνεμος ≤ ','Looser than the starting limits: wind ≤ '))+OL7.wind+' kn, '+T('ριπές ≤ ','gusts ≤ ')+OL7.gust+' kn, '+T('κύμα ≤ ','waves ≤ ')+zLim(OL7).split(' · ')[1]+T('. Ισχύουν μόνο για αυτή την έξοδο. Να ξεκινήσει με αυτά;','. They apply to this trip only. Start with these?'),[T('Ναι, με αυτά τα όρια','Yes, with these limits'),T('Όχι, πίσω','No, go back')],false,true).then(function(y){ if(y){ olOk=sg7; go.click(); } }); return; } } }catch(e){}
    /* m-safety-1 #1: επαφή χωρίς κανάλι που στέλνει ο server → ρητό βήμα πριν από την Έναρξη (πριν ήταν μόνο μια γραμμή που μπορούσες να προσπεράσεις).
       Δύο ουδέτερα κουμπιά· το ✕ ή το πάτημα έξω δεν ξεκινά τίποτα. Η «Συνέχεια» γράφει nochan στην έξοδο. */
    var d9=load(), np9=null, nc9=''; if(!ncOk&&Cl()&&hasContact(d9)&&nt.checked&&!chanOk(d9)&&B.sheet){ nc9=(d9.name?T('Δεν έχει οριστεί Telegram ή email για την επαφή ','No Telegram or email is set for your contact ')+d9.name+'.':T('Δεν έχει οριστεί Telegram ή email για την επαφή σου.','No Telegram or email is set for your contact.'))+T(' Αν αργήσεις, το Alkyon δεν μπορεί να της στείλει μήνυμα.',' If you are late, Alkyon cannot send them a message.'); var 
        nb1=h('button',{type:'button',class:'btn full tncset',text:T('Ρύθμιση επαφής (Telegram ή email)','Set up contact (Telegram or email)')}), nb2=h('button',{type:'button',class:'btn full tncgo',text:T('Συνέχεια χωρίς αυτόματη ειδοποίηση','Continue without automatic alert')}),
        ns=B.sheet({stack:true,cls:'tncsheet',title:T('Η επαφή σου ΔΕΝ θα ειδοποιηθεί','Your contact will NOT be alerted'),body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},np9=h('p',{class:'sub asksub tnctx',text:nc9+T(' Η υπενθύμιση στο κινητό θέλει ανοιχτές ειδοποιήσεις. Το SOS μένει διαθέσιμο.',' The phone reminder needs notifications turned on. SOS stays available.')}),nb1,nb2)});
      /* κριτική ChatGPT (P1): μην υπόσχεσαι υπενθύμιση αν οι ειδοποιήσεις του κινητού είναι κλειστές */
      notifState(function(st){ if(!np9||st==='unknown') return; np9.textContent=nc9+(st==='on'?T(' Θα έχεις μόνο την υπενθύμιση στο κινητό σου και το SOS.',' You will only have the reminder on your phone and SOS.'):T(' Οι ειδοποιήσεις του κινητού είναι κλειστές: δεν θα έχεις ούτε υπενθύμιση. Μένει μόνο το SOS.',' Phone notifications are off: you will not get a reminder either. Only SOS remains.')); if(st==='off') np9.classList.add('tncoff'); });
      nb1.addEventListener('click',function(){ ns.close(); openContact(); }); nb2.addEventListener('click',function(){ ns.close(); ncOk=true; startNoChan=true; go.click(); }); return; }
    /* m-trip-farback: μία ερώτηση ανά ώρα που διάλεξες (ξανά μόνο αν την αλλάξεις)· «Όχι» ή πάτημα έξω = δεν ξεκινά τίποτα */
    var far9=dueNow(), fk9=far9?hm(far9):''; if(farBack(far9,Date.now())&&farOk!==fk9&&B.ask){ var fm9=Math.round((far9-Date.now())/60000), ft9=new Date(far9).toDateString()!==new Date().toDateString();
      B.ask(T('Επιστροφή ','Return ')+(ft9?T('αύριο στις ','tomorrow at '):T('σήμερα στις ','today at '))+fk9+T(', σε ',', in ')+Math.floor(fm9/60)+T('ώ ','h ')+B.pad(fm9%60)+'′. '+(nt.checked&&hasContact(load())?T('Ως τότε η επαφή σου δεν θα ειδοποιηθεί ότι άργησες. ','Until then your contact will not be alerted that you are late. '):'')+T('Είναι σωστή η ώρα;','Is the time right?'),[T('Ναι, ','Yes, ')+fk9,T('Όχι, αλλαγή ώρας','No, change the time')],false,true).then(function(y){ if(y){ farOk=fk9; go.click(); } }); return; }
    if(gpsOff&&!gpsAsked&&B.sheet){ gpsAsked=true; /* κριτική: δύο ουδέτερα κουμπιά (πορτοκαλί μόνο στο ▶)· το ✕ ή το πάτημα έξω δεν κάνει τίποτα */ var qq=T('Το GPS είναι κλειστό: χωρίς θέση η επαφή δεν θα ξέρει πού είσαι και τα όρια δεν ελέγχονται εκεί που είσαι. Να ξεκινήσει η έξοδος;','GPS is off: without a position your contact will not know where you are and limits are not checked where you are. Start the trip?'), gb=h('button',{type:'button',class:'btn full',text:T('Έναρξη χωρίς GPS','Start without GPS')}), gg=h('button',{type:'button',class:'btn full',text:T('Άνοιγμα GPS','Turn on GPS')}), qs=B.sheet({stack:true,title:T('Να ξεκινήσει η έξοδος;','Start the trip?'),body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},h('p',{class:'sub asksub',text:qq.replace(/\s*(Να ξεκινήσει η έξοδος;|Start the trip\?)$/,'')}),gb,gg)}); gb.addEventListener('click',function(){ qs.close(); go.click(); }); gg.addEventListener('click',function(){ qs.close(); gpsLine.click(); }); return; } /* m-tripstart-one: ξαναρωτά, δεν μπλοκάρει */
    /* m-safety-contact-app (σημείο 17): υπάρχει ήδη ανοιχτή έξοδος στον λογαριασμό (άλλη συσκευή); Το ▶ γράφει «Έλεγχος…» έως 3″. Χωρίς σήμα ή απάντηση η έξοδος ξεκινά κανονικά
       και ο έλεγχος ξαναγίνεται μετά την έναρξη (o2After). Το «Πίσω» ή το ✕ δεν ξεκινά τίποτα. */
    if(!o2Ok&&Cl()&&B.sheet){ var gsp=go.querySelector('span'), gtx=gsp?gsp.textContent:''; go.disabled=true; go.classList.add('tgochk'); if(gsp) gsp.textContent=T('Έλεγχος…','Checking…');
      otherOpen(3000).then(function(rows){ go.disabled=false; go.classList.remove('tgochk'); if(gsp) gsp.textContent=gtx; if(go.isConnected===false) return;   /* η Έναρξη έκλεισε όσο έλεγχε: δεν ξεκινά τίποτα */
        if(rows&&rows.length){ o2Sheet(rows,false,function(how){ if(go.isConnected===false) return; o2Ok=how; startO2=how==='both'?rows.map(function(r){ return r.id; }):null; go.click(); }); return; } o2Ok=rows?'none':'unk'; go.click(); }); return; }
    clSweep(); /* m-start-closed */ ls.set('alkyon-gps',gp.checked?'1':'0'); ls.set('alkyon-gps-auto','0'); if(ex&&ex.apply) ex.apply(); sh.close(); ls.set('alkyon-trip-prof-last',tProf);
    var dueA=dueNow(); d=load(); var sb=Object.assign({},d.silBy||{}); sb[tProf]=+sil.value||0; d.silBy=sb; save(d); var args={prof:tProf,due:dueA,route:rt.value.trim(),sil:+sil.value||0,notify:nt.checked,target:tgs.length?{name:tgs[0].name,latin:tgs[0].latin}:null,lure:lb&&tProf!=='spear'?lb.get():null,targets:tgs.length?tgs.map(function(x){ return {name:x.name,latin:x.latin}; }):null};
    try{ var LLp=ls.get('alkyon-trip-last-'+tProf,null); if(LLp&&tProf!=='spear'){ LLp.pairs=pairsOn.concat(clGrey.filter(function(g){ return g.src==='last'; })).map(function(x){ return {name:x.name,latin:x.latin||'',tech:x.tech||null}; }); /* m-start-closed: ο γκρι στόχος της τελευταίας εξόδου δεν σβήνεται, επανέρχεται όταν ανοίξει */ ls.set('alkyon-trip-last-'+tProf,LLp); } }catch(e){} /* c3: ζευγάρια για την επόμενη φορά */ try{ if(zN&&zOn()&&tProf!=='spear'){ var LLm=ls.get('alkyon-trip-last-'+tProf,null)||{}; LLm.m=zM; ls.set('alkyon-trip-last-'+tProf,LLm); } }catch(e){} /* η μέθοδος μετά το lb.get(), που ξαναγράφει το κλειδί */
    if(!Cl()&&bgDue()) beforeGo(args); else start(args); }});
  pcLink=B.offline?B.offline.precheckLink(function(){ return tProf; },{compact:true}):null; /* offline-areas (§20)· small2-1208: ανά τύπο εξόδου· m-tripstart β2: μία γραμμή μέσα στην κάρτα ασφάλειας */
  if(pcLink){ var itx=info.querySelector('.tx'); (itx||info).append(pcLink); }
  pairDraw(); condDraw(); chips.addEventListener('click',function(){ setTimeout(condDraw,0); }); tm.addEventListener('input',condDraw);
  if(Cl()) pullContact().then(scFresh,scFresh);   /* m-safety-contact-app: στο άνοιγμα της Έναρξης η επαφή διαβάζεται από τον server */
  var planLn=null; if(o&&o.plan&&o.plan.dep){ var lateM=Math.round((Date.now()-o.plan.dep)/60000); planLn=h('p',{class:'trhint tplanln',text:T('Από το σχέδιο · αναχώρηση ','From the plan · departure ')+B.hm(new Date(o.plan.dep).getHours()*60+new Date(o.plan.dep).getMinutes())+(Math.abs(lateM)>=5?' ('+(Math.abs(lateM)>=60?Math.floor(Math.abs(lateM)/60)+T(' ώρ. ',' h ')+(Math.abs(lateM)%60)+'′':Math.abs(lateM)+'′')+' '+(lateM>0?T('αργότερα','later'):T('νωρίτερα','earlier'))+')':'')+T(' · η επιστροφή μετρά από τώρα',' · return time counts from now')}); }
  /* ---------- m-tripstart-one (Dinos 18/12 19:35 «κάν' τα όλα», brief claude/alkyon-m-tripstart-c-brief-2026-12-18.md, mockup v12 παγωμένο):
     ΜΙΑ σελίδα σε φύλλο όλου του ύψους· το ▶ στερεωμένο κάτω (δεν μετακινείται όταν εμφανίζονται γραμμές GPS/νύχτας)· πορτοκαλί ΜΟΝΟ το ▶.
     Τύπος · κάρτα «ΨΑΡΕΜΑ ΚΑΙ ΕΡΓΑΛΕΙΑ ›» (σύνοψη· ανοίγει πάνελ στο ίδιο φύλλο) · Επιστροφή (μεγάλη ώρα, 2–8 ώ, ακριβής ώρα, ΑΥΡΙΟ) · Ασφάλεια
     (κανόνες όπως τους κάνει ο server, διακόπτης, GPS, όρια όλη την έξοδο, νύχτα). Τα «Περισσότερα» πίσω από τον κανόνα σήματος. Το payload ΔΕΝ αλλάζει. ---------- */
  var gpsOff=null, gpsLine=h('button',{type:'button',class:'tsgps',hidden:true},h('span',{class:'tsgpst',text:'⚠ '+T('GPS\u00a0κλειστό · χωρίς\u00a0θέση','GPS\u00a0off · no\u00a0position')}),h('span',{class:'tsgpsa',text:T('Άνοιγμα ›','Turn on ›')}));
  function gpsCheck(){ var P=null; try{ var G=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Geolocation; if(G&&G.checkPermissions) P=G.checkPermissions().then(function(r){ return r&&(r.location||r.coarseLocation); }); }catch(e){}
    if(!P&&navigator.permissions&&navigator.permissions.query) P=navigator.permissions.query({name:'geolocation'}).then(function(r){ return r.state; });
    return (P||Promise.resolve('unknown')).then(function(st){ var lp=B.lastPos?B.lastPos():null, fresh=!!(lp&&lp.t&&Date.now()-lp.t<20*60000); return st==='denied'||(st!=='granted'&&!fresh); },function(){ var lp=B.lastPos?B.lastPos():null; return !(lp&&lp.t&&Date.now()-lp.t<20*60000); }); } /* κριτική: σφάλμα ελέγχου (π.χ. Τοποθεσία κλειστή στο Android) χωρίς πρόσφατη θέση = κλειστό, ποτέ ✓ */
  function gpsPaint(){ gpsCheck().then(function(off){ gpsOff=!!off; gpsLine.hidden=!gpsOff; try{ condDraw(); }catch(e){} }); }
  gpsLine.addEventListener('click',function(){ B.locate&&B.locate(9000).then(function(p){ gpsPaint(); if(!(p&&p.t&&Date.now()-p.t<60000)) B.toast(T('Άνοιξε την Τοποθεσία στις ρυθμίσεις του κινητού και δώσε άδεια στο Alkyon.','Turn on Location in the phone settings and allow Alkyon.'),5000); }); });
  var nightLn=h('p',{class:'tsnight',hidden:true});
  function nightDraw(f){ try{ var fc=f&&f.fc, tz=fc&&Number.isFinite(+fc.tz)?+fc.tz:-new Date().getTimezoneOffset(), dK=new Date(Date.now()+tz*60000).toISOString().slice(0,10), d0=fc&&fc.days&&(fc.days.filter(function(x){ return x&&x.date===dK; })[0]||fc.days[0]); if(!d0||d0.set==null){ nightLn.hidden=true; return; } /* m-tripstart-one (κριτική): ώρες δύσης/ανατολής στη ζώνη της πρόγνωσης, η σωστή μέρα */ var due=dueNow()||Date.now()+4*3600000, base=d0.date?Date.parse(d0.date+'T00:00:00Z')-tz*60000:new Date(new Date().setHours(0,0,0,0)).getTime(),
      setMs=base+d0.set*60000, riseMs=base+(d0.rise!=null?d0.rise:360)*60000, dark=Date.now()>setMs||Date.now()<riseMs||due>setMs; nightLn.hidden=!dark; try{ var nh=lureW.querySelector('.lnightw > .lsh'), mo=d0.f!=null?Math.round((1-Math.cos(2*Math.PI*d0.f))/2*100):null; var ntx=T('ΝΥΧΤΑ · ΔΥΣΗ ','NIGHT · SUNSET ')+B.hm(d0.set)+(mo!=null?T(' · ΦΕΓΓΑΡΙ ',' · MOON ')+mo+'%':''); if(nh) nh.textContent=ntx; if(ntx!==c3nightTxt){ c3nightTxt=ntx; if(typeof c3Draw==='function') c3Draw(); } }catch(e){} /* m-fish-v12 */ if(!dark) return;
      var moon=d0.f!=null?Math.round((1-Math.cos(2*Math.PI*d0.f))/2*100):null; nightLn.innerHTML='<svg class="tsmoon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>'; nightLn.append(h('span',{text:T('Δύση ','Sunset ')+B.hm(d0.set)+(moon!=null?' · '+T('φεγγάρι ','moon ')+moon+'%':'')+' · '+T('φώτα','lights')})); }catch(e){ nightLn.hidden=true; } }
  /* κάρτα ασφάλειας: κεφαλίδα «ΜΕ ΤΗΝ ΕΝΑΡΞΗ · ΟΝΟΜΑ» + σήμα καναλιού της ΕΠΑΦΗΣ (tgLinked = η επαφή έχει συνδέσει το Telegram) */
  var scHead=h('span',{class:'tschd'}), scBadge=h('span',{class:'tsbadge',hidden:true});
  info.querySelector('.tx').insertBefore(h('div',{class:'tshd'},scHead,scBadge),info.querySelector('.tx').firstChild);
  info.append(gpsLine,cond,nightLn); /* c3b (mockup Main): σε όλο το πλάτος της κάρτας */ scPaint();
  /* επιστροφή: μεγάλη ώρα (πατιέται → ακριβής ώρα), σήμερα / ΑΥΡΙΟ, segmented 2–8 ώ + ρολόι */
  var bigT=h('button',{type:'button',class:'tsbig','aria-label':T('Άλλαξε ώρα επιστροφής','Change return time'),onclick:function(){ custom(); }}), dayB=h('span',{class:'tsday'});
  var clk=h('button',{type:'button',class:'chip tsclk','aria-label':T('Ακριβής ώρα','Exact time'),'aria-pressed':'false',html:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',onclick:function(){ custom(); }}); chips.append(clk); chips.classList.add('tsseg');
  function custom(){ tmManual=true; if(durSel){ var t=new Date(Date.now()+durSel*3600000); tm.value=B.pad(t.getHours())+':'+B.pad(t.getMinutes()); } durSel=0; [].forEach.call(chips.children,function(c){ c.setAttribute('aria-pressed',String(c===clk)); }); retPaint(); try{ scPaint(); condDraw(); }catch(e){} setTimeout(function(){ try{ tm.focus(); if(tm.showPicker) tm.showPicker(); }catch(e){} },60); }
  function retPaint(){ var due=dueNow(), cust=tmManual||!durSel; bigT.hidden=cust; tm.hidden=!cust; clk.setAttribute('aria-pressed',String(cust)); if(!due){ bigT.textContent='—'; dayB.textContent=''; return; }
    var tmw=new Date(due).toDateString()!==new Date().toDateString(); bigT.textContent=hm(due); var m=Math.max(0,Math.round((due-Date.now())/60000));
    dayB.textContent=(tmw?T('ΑΥΡΙΟ','TOMORROW'):T('σήμερα','today'))+(cust?' · '+T('σε ','in ')+Math.floor(m/60)+T('ώ ','h ')+B.pad(m%60)+'′':''); dayB.classList.toggle('tmw',tmw); }
  var retN=0, retTick=setInterval(function(){ if(!document.body.contains(bigT)){ clearInterval(retTick); return; } retPaint(); try{ scPaint(); condDraw(); }catch(e){} if(++retN%4===0) gpsPaint(); },30000); /* κριτική: και όρια/νύχτα κάθε 30″, GPS κάθε 2′ */
  tm.addEventListener('input',retPaint); tmOut.hidden=true;
  var retCard=h('div',{class:'tscard tsret'},h('div',{class:'tsretr'},h('span',{class:'tsretl',text:T('Επιστροφή','Return')}),bigT,h('label',{class:'ttime'},tm,tmOut),dayB),chips);
  /* κάρτα «ΨΑΡΕΜΑ ΚΑΙ ΕΡΓΑΛΕΙΑ ›»: σύνοψη· ολόκληρη πατιέται και ανοίγει το πάνελ (ίδιο φύλλο, «Έτοιμο» σταθερό κάτω) */
  var fsSp=h('b',{class:'tsfsp'}), fsIx=h('span',{class:'tsfix'}), fsGr=h('span',{class:'tsfgr'});
  var fishCard=h('button',{type:'button',class:'tscard tsfish',onclick:function(){ panel('fish'); }},h('span',{class:'tsfx'},h('span',{class:'tscap',text:T('ΨΑΡΕΜΑ ΚΑΙ ΕΡΓΑΛΕΙΑ','FISHING AND GEAR')}),fsSp,fsIx,fsGr),h('span',{class:'tschev','aria-hidden':'true',text:'›'}));
  function fsPaint(){ try{ fishCard.hidden=!!(zN&&zone&&zOn()&&zW==='sea'&&zH!=='rod'); /* νέα Έναρξη: δίχτυ, παραγάδι, κλουβί, ψαροντούφεκο χωρίς κουτιά και σετ */ fsSp.textContent=tgs.length?tgs.map(function(x){ return x.name; }).join(' · '):T('Ό,τι πιάσω','Whatever bites');
    var P=pairsNow(tProf), ix=tgs.map(function(t){ var x=P.filter(function(y){ return (y.latin&&y.latin===t.latin)||y.name===t.name; })[0]; return x&&x.lv?t.name+': '+x.lv:t.name; }); /* c3b (Dinos 19/12 09:44): «Καλαμάρι: Καλή · Μαγιάτικο: Μέτρια»· είδος χωρίς επίπεδο → μόνο το όνομα· χωρίς αριθμό */ var anyLv=ix.some(function(v){ return v.indexOf(': ')>0; }); fsIx.textContent=anyLv?ix.join(' · '):''; fsIx.hidden=!anyLv;
    var g=lb&&lb.peek?lb.peek():null, bits=[]; if(g){ if(g.tech&&B.lureTripTech&&!(g.boxes&&g.boxes.length)&&!(g.sets&&g.sets.length)) bits.push(B.lureTripTech.name(g.tech)); if(g.boxes&&g.boxes.length) bits.push(g.boxes.length+(g.boxes.length===1?T(' κουτί',' box'):T(' κουτιά',' boxes'))); if(g.sets&&g.sets.length) bits.push(g.sets.length+T(' σετ',g.sets.length===1?' set':' sets')); }
    fsGr.textContent=bits.join(' · ')||(tProf==='spear'?B.PROF.spear:ls.get('alkyon-trip-last-'+tProf,null)?T('εξοπλισμός: όπως την προηγούμενη','gear: as last time'):T('χωρίς κουτιά και σετ','no boxes or sets')); }catch(e){} }
  var tgDraw0=tgDraw; tgDraw=function(){ tgDraw0(); fsPaint(); }; var pairDraw0=pairDraw; pairDraw=function(){ pairDraw0(); fsPaint(); };
  /* πάνελ μέσα στο ίδιο φύλλο (ίδιο μοτίβο: «‹» / ✕ / «Πίσω» του κινητού γυρίζουν στη σελίδα Έναρξης) */
  var fishDone=h('button',{type:'button',class:'btn full tsdone',text:T('Έτοιμο','Done'),onclick:function(){ panel(null); }});
  /* m-tripstart-gear: «Ίδια με την τελευταία» = ο εξοπλισμός της τελευταίας εξόδου αυτού του τύπου (alkyon-trip-last-<τύπος>: τεχνικές, σετ, κουτιά, τεχνητά).
     Ξαναχτίζει ΜΟΝΟ το μπλοκ εξοπλισμού· ποτέ διακόπτη, σήμα, επαφή ή ώρα. */
  function sameLast(){ B.withProf(tProf,function(){ lb=B.lureStartBlock?B.lureStartBlock():null; lsg=lb&&B.lureSugBlock?B.lureSugBlock(lb):null; buildSugg(); });
    if(lsg&&lb&&lb.onChange) lb.onChange(function(){ lsg.draw(); }); if(lb&&lb.onChange) lb.onChange(function(){ c3Draw(); fsPaint(); clLine(); }); c3ord.box=c3ord.set=null; lureW.replaceChildren.apply(lureW,[lsg?lsg.el:null,lb?gearDet():null].filter(Boolean)); lureW.hidden=!lureW.firstChild;
    pairsOn=[]; pairNm=[]; tgs=[]; pairOrd=null; restorePairs(); /* c3: «Ίδια με την τελευταία» = τα ζευγάρια της τελευταίας εξόδου (είδος + τεχνική) */
    tgDraw(); pairDraw(); c3Draw(); try{ fsPaint(); }catch(e){} B.toast(T('Ίδια με την τελευταία έξοδο','Same as the last trip')); }
  var sameBtn=h('button',{type:'button',class:'tssame',onclick:sameLast});
  /* mockup v12: «Ίδια με την τελευταία έξοδο · Καλαμάρι · Squid ›» — κουμπί όλου του πλάτους με τι θα έρθει */
  function sameDraw(){ var L=ls.get('alkyon-trip-last-'+tProf,null); sameBtn.hidden=!L||tProf==='spear'; if(!L) return; var bits=[];
    try{ var p0=(L.pairs||[]).filter(function(x){ return x&&x.name&&!(clDol()&&clIsDol(x)); })[0], pc=!p0&&(L.pairs||[]).filter(function(x){ return x&&x.tech; })[0]; /* m-start-closed: το κουμπί δεν υπόσχεται κλειστό είδος· γράφει την τεχνική του */ if(p0) bits.push(p0.name); /* mockup: «<είδος> · <κουτί> ›» */ else if(pc) bits.push(B.lureTripTech?B.lureTripTech.name(pc.tech):pc.tech); else (L.techs&&L.techs.length?L.techs:(L.tech?[L.tech]:[])).slice(0,1).forEach(function(k){ bits.push(B.lureTripTech?B.lureTripTech.name(k):k); }); var BX=B.lureBox?B.lureBox.list((B.store.raw('tackle')||[]).filter(function(x){ return x&&!x.deleted&&x.type==='lure'; })):[]; (L.boxes||[]).slice(0,1).forEach(function(k){ var b=BX.filter(function(x){ return x.k===k; })[0]; if(b) bits.push(b.n); }); bits=bits.filter(function(x,i,a){ return a.indexOf(x)===i; }); }catch(e){}
    sameBtn.textContent=T('Ίδια με την τελευταία έξοδο','Same as the last trip')+(bits.length?' · '+bits.join(' · '):'')+' ›'; }
  /* ---------- c3 (Dinos 19/12 02:50, mockup v12 «Fishing» + «Boxes»): το φύλλο «Ψάρεμα και εργαλεία» ξαναχτίστηκε· το παλιό UI του lureStartBlock δεν μπαίνει στην Έναρξη.
     Σειρά: Ίδια με την τελευταία · Τι και πώς · ΚΟΥΤΙΑ · ΣΕΤ · Αρματωσιά (μόνο Βαθιά καθετή) · ΝΥΧΤΑ · Έτοιμο. Η λογική (τεχνικές → κουτιά/σετ, χειροκίνητα σταθερά) είναι του lb. */
  var gearC3=h('div',{class:'c3gear'}), c3ord={box:null,set:null}, c3nightTxt='';
  function c3order(kind,rows){ var key=kind==='box'?'k':'id'; if(!c3ord[kind]){ var on=rows.filter(function(r){ return r.on; }), rest=rows.filter(function(r){ return !r.on; }).sort(function(a,b){ return ((b.fits?1:0)-(a.fits?1:0))||((b.was?1:0)-(a.was?1:0)); }); c3ord[kind]=on.concat(rest).map(function(r){ return r[key]; }); }
    var by={}; rows.forEach(function(r){ by[r[key]]=r; }); var L=c3ord[kind].map(function(k){ return by[k]; }).filter(Boolean); rows.forEach(function(r){ if(c3ord[kind].indexOf(r[key])<0) L.push(r); }); return L; }
  function c3chips(kind,rows,label,onTap,openAll){ var L=c3order(kind,rows), sel=L.filter(function(r){ return r.on; }), shown=sel.length?L.filter(function(r){ return r.on||sel.length<1; }).slice(0,4):L.filter(function(r){ return r.fits||r.was; }).slice(0,4);
    if(sel.length&&sel.length<4) shown=L.filter(function(r){ return r.on; }).slice(0,4); /* mockup: τα επιλεγμένα + «Όλα (N) ›» */
    var wrap=h('div',{class:'c3chips',role:'group'}); shown.forEach(function(r){ wrap.append(h('button',{type:'button',class:'c3chip','aria-pressed':String(!!r.on),onclick:function(){ onTap(r,!r.on); }},r.on?h('span',{class:'c3ck','aria-hidden':'true',text:'✓\u00a0'}):null,label(r))); });
    if(sel.length>shown.length) wrap.append(h('small',{class:'c3more',text:'+'+(sel.length-shown.length)+T(' επιλεγμένα',' selected')}));
    wrap.append(h('button',{type:'button',class:'c3chip c3all',text:T('Όλα (','All (')+rows.length+') ›',onclick:openAll})); return wrap; }
  function c3auto(rows){ var a=rows.filter(function(r){ return r.auto; }).map(function(r){ return r.n; }); return a.length?(a.length>2?a.length+T(' επιλογές',' picks'):a.join(', '))+T(': αυτόματα από τα ζευγάρια',': automatically from the pairs'):''; }
  function c3row(cls,label,value,fn){ return h('button',{type:'button',class:'c3line '+(cls||''),onclick:fn},h('span',{class:'c3l',text:label}),h('span',{class:'c3v',text:value+' ›'})); }
  function c3switch(label,on,fn,aria){ var i=h('input',{type:'checkbox',role:'switch','aria-label':aria||label}); i.checked=!!on; i.addEventListener('change',function(){ fn(i.checked); }); return h('label',{class:'c3line c3sw'},h('span',{class:'c3l',text:label}),i); }
  function c3pick(title,opts,cur,fn){ var body=h('div',{class:'c3pick'}), s2=null; opts.forEach(function(o){ var on=String(o[0])===String(cur); body.append(h('button',{type:'button',class:'c3row','aria-pressed':String(on),onclick:function(){ fn(o[0]); s2.close(); c3Draw(); }},h('i',{class:'c3box'+(on?' on':''),'aria-hidden':'true',text:on?'✓':''}),h('span',{class:'c3rn',text:o[1]}))); });
    s2=B.sheet({stack:true,title:title,body:body,cls:'c3list'}); }
  function c3Draw(){ try{ gearC3.replaceChildren(); if(!lb||tProf==='spear'||!lb.boxRows){ gearC3.hidden=true; return; } gearC3.hidden=false;
    var bx=lb.boxRows(), st=lb.setRows(), on=bx.filter(function(r){ return r.on; });
    if(bx.length){ gearC3.append(h('div',{class:'c3h',text:T('ΚΟΥΤΙΑ · ','BOXES · ')+on.length+(on.length===1?T(' ΕΠΙΛΕΓΜΕΝΟ · ',' SELECTED · '):T(' ΕΠΙΛΕΓΜΕΝΑ · ',' SELECTED · '))+lb.lureN()+T(' ΤΕΧΝΗΤΑ',' LURES')}),
        c3chips('box',bx,function(r){ return r.n+' · '+r.c; },function(r,v){ lb.setBoxOn(r.k,v); },function(){ c3List('box'); }));
      var ab=c3auto(bx); gearC3.append(h('small',{class:'c3note',text:ab||(on.length?T('Τα κουτιά τα διάλεξες εσύ.','You picked the boxes.'):T('Χωρίς κουτί: κανένα τεχνητό στην έξοδο.','No box: no lures on this trip.'))})); }
    if(st.length){ var so=st.filter(function(r){ return r.on; }); gearC3.append(h('div',{class:'c3h',text:T('ΣΕΤ · ','SETS · ')+so.length+(so.length===1?T(' ΕΠΙΛΕΓΜΕΝΟ',' SELECTED'):T(' ΕΠΙΛΕΓΜΕΝΑ',' SELECTED'))}),
        c3chips('set',st,function(r){ return r.n; },function(r,v){ lb.setSetOn(r.id,v); },function(){ c3List('set'); }));
      var as=c3auto(st); if(as) gearC3.append(h('small',{class:'c3note',text:as})); }
    else if(lb.twoRods) gearC3.append(h('div',{class:'c3card'},c3switch(T('Δύο καλάμια','Two rods'),lb.twoRods(),function(v){ lb.twoRods(v); })));
    if(lb.techs().indexOf('deep')>=0&&lb.rigEl){ var rs=lb.rigSum?lb.rigSum():''; gearC3.append(h('div',{class:'c3card'},c3row('c3rig',T('Αρματωσιά','Rig'),rs||T('βαρίδι, παράμαλλα, flasher','sinker, branches, flasher'),function(){ var el=lb.rigEl, home=el.parentNode; el.hidden=false; var s2=B.sheet({stack:true,title:T('Αρματωσιά','Rig'),body:h('div',{class:'c3rigw'},el),cls:'c3list',onclose:function(){ if(home) home.append(el); c3Draw(); }}); }))); }
    var nt=lb.nightInfo?lb.nightInfo():null; if(nt&&nt.on){ var lbl=function(L,v){ var o=L.filter(function(x){ return String(x[0])===String(v); })[0]; return o?o[1]:''; };
      gearC3.append(h('div',{class:'c3h',text:c3nightTxt||T('ΝΥΧΤΑ','NIGHT')}),h('div',{class:'c3card'},
        c3row('',T('Φως σκάφους','Boat light'),lbl(nt.lights,nt.light),function(){ c3pick(T('Φως σκάφους','Boat light'),nt.lights,nt.light,function(v){ lb.setLight(v); }); }),
        c3row('',T('Υπενθύμιση αν δεν τσιμπήσει','Reminder if no bite'),lbl(nt.nobites,nt.nobite),function(){ c3pick(T('Υπενθύμιση αν δεν τσιμπήσει','Reminder if no bite'),nt.nobites,nt.nobite,function(v){ lb.setNobite(v); }); }),
        c3switch(T('Ειδοποίηση στη δύση / σκοτάδι','Alert at sunset / dark'),nt.alert,function(v){ lb.setNightAlert(v); }))); }
  }catch(e){ if(window.console) console.error(e); } }
  /* λίστα «Όλα»: ένα component για κουτιά (με τσάντες) και σετ (χωρίς)· επιλεγμένα πρώτα μόνο στο άνοιγμα, σταθερή σειρά, γραμμές 54 px, «Έτοιμο · k …» σταθερό */
  function c3List(kind){ var isB=kind==='box', rows0=isB?lb.boxRows():lb.setRows(), key=isB?'k':'id', ord=rows0.filter(function(r){ return r.on; }).concat(rows0.filter(function(r){ return !r.on; })).map(function(r){ return r[key]; });
    var head=h('span',{class:'c3lh'}), q=rows0.length>=8?h('input',{type:'search',class:'input c3q',placeholder:isB?T('Αναζήτηση κουτιού','Search boxes'):T('Αναζήτηση σετ','Search sets'),'aria-label':T('Αναζήτηση','Search')}):null, lst=h('div',{class:'c3rows'}), done=h('button',{type:'button',class:'btn full c3done'}), foot=h('div',{class:'c3foot'});
    function rows(){ var R=isB?lb.boxRows():lb.setRows(), by={}; R.forEach(function(r){ by[r[key]]=r; }); return ord.map(function(k){ return by[k]; }).filter(Boolean); }
    function tick(on,part){ return h('i',{class:'c3box'+(on?' on':part?' part':''),'aria-hidden':'true',text:on?'✓':part?'−':''}); }
    function paint(){ var R=rows(), f=q&&q.value.trim().toLowerCase(), sel=R.filter(function(r){ return r.on; }); lst.replaceChildren();
      if(isB&&!f){ var G=lb.bagRows(); if(G.length){ lst.append(h('p',{class:'c3h',text:T('ΤΣΑΝΤΕΣ · − = ΜΕΡΙΚΑ ΚΟΥΤΙΑ','BAGS · − = SOME BOXES')})); var gw=h('div',{class:'c3group'});
        G.forEach(function(g){ var k=g.boxes.filter(function(b){ return R.some(function(r){ return r.k===b&&r.on; }); }).length, all=k===g.boxes.length, nm=g.boxes.map(function(b){ var r=R.filter(function(x){ return x.k===b; })[0]; return r?r.n:b; }).join(' · ');
          gw.append(h('button',{type:'button',class:'c3row c3bag','aria-pressed':all?'true':k?'mixed':'false',onclick:function(){ g.boxes.forEach(function(b){ var r=R.filter(function(x){ return x.k===b; })[0]; if(r&&r.on!==!all) lb.setBoxOn(b,!all); }); paint(); }},tick(all,k>0&&!all),h('span',{class:'c3rn'},h('b',{text:g.n}),h('small',{text:nm})),h('span',{class:'c3rr',text:k+'/'+g.boxes.length}))); }); lst.append(gw); }
        lst.append(h('p',{class:'c3h',text:T('ΟΛΑ ΤΑ ΚΟΥΤΙΑ','ALL BOXES')})); }
      var w=h('div',{class:'c3group'}); R.filter(function(r){ return !f||String(r.n).toLowerCase().indexOf(f)>=0; }).forEach(function(r){
        var sub=isB?(r.auto?h('small',{class:'c3autos',text:T('αυτόματα από τα ζευγάρια','automatically from the pairs')}):null):h('small',null,(r.techs.length?r.techs.map(function(t){ return B.lureTripTech?B.lureTripTech.name(t):t; }).join(' · '):T('χωρίς τεχνική','no technique')),r.auto?h('span',{class:'c3badge',text:T('αυτόματα','auto')}):null);
        w.append(h('button',{type:'button',class:'c3row','aria-pressed':String(!!r.on),onclick:function(){ if(isB) lb.setBoxOn(r.k,!r.on); else lb.setSetOn(r.id,!r.on); paint(); }},tick(r.on),h('span',{class:'c3rn'},h('b',{text:r.n}),sub),
          isB?h('span',{class:'c3rr',text:r.c+(r.c===1?T(' τεχνητό',' lure'):T(' τεχνητά',' lures'))}):null)); }); lst.append(w);
      if(!isB&&R.some(function(r){ return !r.techs.length; })) lst.append(h('button',{type:'button',class:'linkbtn c3addtech',text:T('Πρόσθεσε τεχνική στα σετ σου ›','Add a technique to your sets ›'),onclick:function(){ try{ B.closeSheet&&B.closeSheet(); }catch(e){} location.hash='#tackle'; }}));
      head.textContent=sel.length+T(' επιλεγμένα',' selected')+(isB?' · '+lb.lureN()+T(' τεχνητά',' lures'):'');
      done.textContent=T('Έτοιμο · ','Done · ')+sel.length+(isB?(sel.length===1?T(' κουτί',' box'):T(' κουτιά',' boxes')):T(' σετ',' sets')); }
    if(q) q.addEventListener('input',paint); foot.append(done); paint();
    var s2=B.sheet({stack:true,title:isB?T('Κουτιά','Boxes'):T('Σετ','Sets'),cls:'c3list c3all-'+kind,body:h('div',{class:'c3lw'},head,q,lst,foot),onclose:function(){ c3ord.box=c3ord.set=null; c3Draw(); fsPaint(); }});
    try{ var hd=[].slice.call(document.querySelectorAll('.sheet.c3all-'+kind)).pop(), hh=hd&&hd.querySelector('header'), h2=hh&&hh.querySelector('h2'); if(h2) h2.after(head); }catch(e){} /* mockup Boxes: «k επιλεγμένα · n τεχνητά» στη γραμμή του τίτλου */
    done.addEventListener('click',function(){ s2.close(); }); }
  var fishP=h('div',{class:'tspanel tsp-fish',hidden:true},sameBtn,pairW,gearC3,fishDone); /* c3: χωρίς «Άλλο είδος» chips και χωρίς το παλιό μπλοκ εξοπλισμού */
  /* c3: στο άνοιγμα, τα ζευγάρια της τελευταίας εξόδου αυτού του τύπου (όχι 0/2 όταν υπάρχει προηγούμενη έξοδος)· μόνο ψάρεμα, ποτέ ασφάλεια */
  function restorePairs(){ try{ clGrey=clGrey.filter(function(g){ return g.src!=='last'; }); /* m-start-closed: πρώτα καθάρισμα, και για ψαροντούφεκο / χωρίς ιστορικό */ if(tProf==='spear') return; var L=ls.get('alkyon-trip-last-'+tProf,null); if(!L) return; var O=(B.lureTripTech&&B.lureTripTech.OPT[tProf])||[], P=pairsNow(tProf), out=[], shut=clDol();
      (L.pairs||[]).forEach(function(x){ if(shut&&x&&x.name&&clIsDol(x)){ clAdd({name:x.name,latin:x.latin||'',tech:x.tech&&O.indexOf(x.tech)>=0?x.tech:null},'last'); return; } /* m-start-closed */ if(out.length<2&&x&&x.name&&(!x.tech||O.indexOf(x.tech)>=0)){ var m=P.filter(function(y){ return y.name===x.name&&y.tech===x.tech; })[0]; out.push(m||{name:x.name,latin:x.latin||'',tech:x.tech||null,lv:'',k:-1,extra:1}); } });
      if(!out.length&&!clVis().length) (L.techs&&L.techs.length?L.techs:(L.tech?[L.tech]:[])).forEach(function(t){ var m=P.filter(function(y){ return y.tech===t&&out.indexOf(y)<0; })[0]; if(m&&out.length<2) out.push(m); });
      if(out.length||clVis().length){ pairsOn=out; pairNm=[]; pairsApply(); tgDraw(); pairDraw(); } }catch(e){} }
  clFromTgs(); restorePairs(); clLine(); c3Draw();
  var ruleTxt=h('p',{class:'tsrulefull'});
  function ruleFill(){ var sv=+sil.value||0, nm=d.name||T('η επαφή σου','your contact'); ruleTxt.textContent=T('Με την Έναρξη: αν δεν γυρίσεις ως 15′ μετά την ώρα επιστροφής, ειδοποιείται ','When you start: if you are not back 15′ after your return time, ')+nm+T('.',' is alerted.')+(sv?' '+T('Αν χαθεί το σήμα του κινητού για ','If the phone signal is lost for ')+sv+T('′, σε ρωτάμε στο δικό σου Telegram· αν δεν απαντήσεις σε 15′, ειδοποιείται ',' min, we ask you on your own Telegram; if you do not answer within 15′, ')+nm+T(' (ισχύει ως την ώρα επιστροφής).',' is alerted (until your return time).'):' '+T('Χωρίς έλεγχο χαμένου σήματος.','No lost-signal check.')); }
  var moreDone=h('button',{type:'button',class:'btn full tsdone',text:T('Έτοιμο','Done'),onclick:function(){ panel(null); }});
  more.open=true; var moreP=h('div',{class:'tspanel tsp-more',hidden:true},ruleTxt,more,pcLink||null,damEl,moreDone);
  silRow.addEventListener('click',function(){ setTimeout(ruleFill,0); });
  var mainP=h('div',{class:'tsmain'}), cur=null;
  function panel(k){ cur=k; try{ sh.el.classList.toggle('tspanel-on',!!k); }catch(e){} /* c3b: η στενή κεφαλίδα μόνο στη σελίδα Έναρξης (στα φύλλα το ✕ έπεφτε πάνω στο «Ίδια με…») */ mainP.hidden=!!k; fishP.hidden=k!=='fish'; moreP.hidden=k!=='more'; foot.hidden=!!k; if(k==='more') ruleFill(); if(k==='fish'){ pairOrd=null; sameDraw(); pairDraw(); } if(!k){ fsPaint(); scPaint(); condDraw(); retPaint(); clLine(); } try{ sh.el.querySelector('header h2').textContent=k==='fish'?T('Ψάρεμα και εργαλεία','Fishing and gear'):k==='more'?T('Ασφάλεια και ρυθμίσεις','Safety and settings'):T('Έξοδος','Trip'); sh.el.querySelector('.body').scrollTop=0; }catch(e){} }
  /* κεφαλίδα: «📍 Πρόγνωση: Λάτσι · θάλασσα ›» (Σκάφος → το σημείο της Πρόγνωσης, ποτέ «Here (land)») */
  var ptBtn=h('button',{type:'button',class:'tspt',onclick:function(){ var pf=fcPtFc(), nm0=ptName(); B.sheet({stack:true,title:T('Πού υπολογίζονται','Where it is computed'),body:h('div',{class:'bform'},h('p',{text:T('Ο Δείκτης, τα όρια και η νύχτα υπολογίζονται για: ','The Index, limits and night are computed for: ')+nm0+'.'}),h('p',{class:'sub',text:pf?T('Είναι το Σημείο πρόγνωσης. Το αλλάζεις από την Πρόγνωση ή τον Χάρτη.','It is your Forecast point. Change it from the Forecast or the Map.'):T('Είναι η θέση σου. Για Σκάφος, βάλε Σημείο πρόγνωσης στη θάλασσα από τον Χάρτη.','It is your location. For Boat, set a Forecast point at sea from the Map.')}))}); }});
  function ptName(){ var pf=fcPtFc(); if(pf&&pf.pt){ var t0=String((B.fcpTitle?B.fcpTitle(pf.pt):pf.pt.name)||'').replace(/^(Πρόγνωση|Forecast) · /,'').trim(); if(t0&&!/^(Σημείο πρόγνωσης|Forecast point|Σημείο χάρτη|Map point|Τόπος πρόγνωσης|Forecast place)$/i.test(t0)) return t0;
      /* c3b (Dinos 19/12): όχι «Σημείο πρόγνωσης» — το πλησιέστερο χωριό/λιμάνι (μόνο το όνομα που φαίνεται· η πρόγνωση δεν αλλάζει) */ try{ var nk=B.nearKnown?B.nearKnown(+pf.pt.lat,+pf.pt.lon):null; if(nk&&nk.name) return nk.name; var pn=B.placeName?B.placeName({name:'',lat:+pf.pt.lat,lon:+pf.pt.lon}):''; if(pn&&!/^-?\d/.test(pn)) return pn.replace(/^(Κοντά: |Near )/,''); }catch(e){} return t0||T('Σημείο πρόγνωσης','Forecast point'); } /* m-tripstart-fix: όχι «Πρόγνωση: Πρόγνωση · Μουλιά» */ var me=B.lastPos?B.lastPos():null; if(me&&me.lat!=null){ try{ var pm=B.placeName?B.placeName({name:'',lat:me.lat,lon:me.lon}):''; if(pm&&!/^-?\d/.test(pm)) return pm.replace(/^(Κοντά: |Near )/,''); var nm=B.nearKnown?B.nearKnown(+me.lat,+me.lon):null; if(nm&&nm.name) return nm.name; /* c3b: ποτέ συντεταγμένες — το πλησιέστερο χωριό/λιμάνι */ }catch(e){} } return T('Η θέση μου','My location'); }
  function ptPaint(){ var pf=fcPtFc(); ptBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>'; ptBtn.append(T('Πρόγνωση: ','Forecast: ')+ptName()+(pf&&tProf==='boat'?' · '+T('θάλασσα','sea'):'')+' ›');
    if(pf&&!pf.fc&&B.fcBg&&!ptPaint.bg){ ptPaint.bg=1; B.fcBg().then(function(){ try{ pairDraw(); condDraw(); fsPaint(); }catch(e){} },function(){}); } }
  var typeParts0=typeParts; typeParts=function(){ typeParts0(); try{ ptPaint(); fsPaint(); }catch(e){} };
  var foot=h('div',{class:'tsfoot'},go); condPlace();

  /* ---------- m-fishctx-start β1 (Dinos 21/12 04:03 «Προχώρα»): ζώνη «Πού → Πώς → Από πού» πάνω από τις κάρτες, κλειστή ως περίληψη «✓ Θάλασσα · Καλάμι · ★ σκάφος · Αλλαγή ›».
     Το tProf (boat/shore/lake/spear) μένει η μηχανή όλης της Έναρξης· η ζώνη μόνο το διαλέγει. Η παλιά σειρά τύπων μένει στο DOM (κρυφή) και δουλεύει όταν ο διακόπτης fishzone είναι κλειστός. ---------- */
  var zOpen=false, zW='sea', zH='rod', zP=null, zone=h('div',{class:'tsz',hidden:true});
  function zOn(){ try{ return !!(VS&&B.fishCtx&&(VS.main()||zN)&&(!B.flag||(B.flag('fishstart')&&B.flag('fishzone')))); }catch(e){ return false; } }
  function zGear(x){ return x==='net'||x==='ll'||x==='trap'; }
  function zFromProf(){ zFrom0(); if(!zN) return; var c=ls.get('alkyon-trip-ctx-last',null)||{}, lst=ls.get('alkyon-trip-vessel-last',null), L=ls.get('alkyon-trip-last-'+tProf,null)||{};
    zFirst=!ls.get('alkyon-trip-ctx-last',null)&&!lst&&!B.PROF[tp0]; if(zW==='sea'&&zP!=='shore'&&(zFirst||(tProf==='boat'&&lst&&!VS.get(lst)&&zP!=='other'))) zP=null; /* πρώτη φορά ή σβησμένο σκάφος: ζητά επιλογή, ποτέ σιωπηλά το ★ */
    if(zW==='sea'&&!VS.main()&&!(c.w==='sea'&&c.p&&(c.p==='shore'||c.p==='other')&&zP===c.p)) zP=null; /* m-start-noboat: χωρίς σκάφη μόνο η τελευταία ρητή επιλογή του, αλλιώς ζητά */
    zK=c.k||'river'; zPF=zFr&&zW!=='sea'&&c.w===zW&&c.pf&&AKWhere.froms({w:zW},zEnv()).indexOf(c.pf)>=0?c.pf:''; if(zFr&&zW==='lake'&&zEnv().cy) zPF='bank'; zM=''; if(L.m&&AKWhere.methOk(zD(),L.m)) zM=L.m; }
  function zFrom0(){ var c=ls.get('alkyon-trip-ctx-last',null)||{}; zW=tProf==='lake'?(c.w==='river'?'river':'lake'):'sea'; zH=tProf==='spear'?'spear':(tProf==='boat'&&zGear(c.h)?c.h:'rod');
    if(tProf==='shore') zP='shore'; else if(tProf==='spear') zP=(c.h==='spear'&&c.p&&(c.p==='shore'||c.p==='other'||VS.get(c.p)))?c.p:'shore';
    else if(!(zP&&zP!=='shore'&&(zP==='other'||VS.get(zP)))){ var lst=ls.get('alkyon-trip-vessel-last',null), m0=VS.main(), a=vList(); zP=(lst&&VS.get(lst)&&VS.get(lst).kind!=='shore')?lst:(m0&&m0.kind!=='shore'?m0.id:(a[0]?a[0].id:'other')); } }
  function zProf(){ return zW!=='sea'?'lake':zH==='spear'?'spear':zP==='shore'?'shore':'boat'; }
  function zNeed(){ if(zN) return !!AKWhere.need(zD(),zEnv()); return zW==='sea'&&!(zP==='shore'||zP==='other'||(zP&&VS.get(zP))); }
  function zApply(){ if(zGear(zH)&&zP==='shore') zP=null; /* ChatGPT P1: τα εργαλεία (δίχτυ/παραγάδι/κλουβί) είναι πάντα από σκάφος· ο χρήστης το διαλέγει ρητά */ var k=zProf(); if(zP&&zP!=='shore'&&zP!=='other') vSel=zP; if(k!==tProf) tpSet(k,true); else { try{ vDraw(); condDraw(); }catch(e){} } zDraw(); }
  function zLim(L){ var U=window.AlkyonUnits; return Math.round(L.wind)+'/'+Math.round(L.gust)+' kn · '+(U&&U.wave?U.wave(L.wave):B.num(L.wave,1)+' m'); }
  /* ---------- νέα Έναρξη: πρόχειρο, περιβάλλον του φύλλου, κάρτα, εφαρμογή ---------- */
  function zD(){ return {w:zW,k:zW==='river'?zK:'',h:zW==='sea'?zH:'rod',f:zW!=='sea'?zPF:zP==='shore'||zP==='other'?zP:zP&&VS.get(zP)?'v:'+zP:'',g:'',m:zM}; }
  function zCy(){ var g=null; try{ var f=fcPtFc(); g=f&&f.pt||(B.lastPos?B.lastPos():null); }catch(e){} return !!(B.damCy&&B.damCy(g&&g.lat,g&&g.lon)); }
  function zEnv(){ return {start:true,base:!zFr,first:zFirst,cy:zCy(),boats:vList().map(function(v){ return {id:v.id,name:vNm(v),main:!!v.main,kind:v.kind}; }),hauls:[],mLabel:function(v,p){ return B.methName?B.methName(v,p):v; }}; }
  function zSheet(){ var oL=Object.assign({},V_OTHER.limits), fS=ls.get(AKFresh.KEY,null)||{}, U=window.AlkyonUnits, wv=function(v){ return U&&U.wave?U.wave(v):B.num(v,1)+' m'; };
    function mk(){ var env=zEnv(); env.sub=function(v){ if(v==='shore'){ var sh1=shRec(); return sh1?zLim(VS.limOf(sh1.limits)):T('βράχια · παραλία','rocks · beach'); } if(v==='other') return zLim(oL); if(v.indexOf('v:')===0){ var b=VS.get(v.slice(2)); return b?zLim(VS.limOf(b.limits)):''; } var w=env._w, F=AKFresh.get(fS,w,v); return F?F[0]+'/'+F[1]+' kn':''; };
      var st=function(k,d,stp,mn,mx){ return function(){ var v=Math.max(mn,Math.min(mx,Math.round((+oL[k]+d*stp)*10)/10)); oL[k]=v; if(k==='wind'&&oL.gust<v) oL.gust=v; if(k==='gust'&&oL.wind>v) oL.wind=v; }; };
      env.other={rows:function(){ return [[T('Άνεμος έως','Wind up to'),oL.wind+' kn',st('wind',-1,1,6,30),st('wind',1,1,6,30)],[T('Ριπές έως','Gusts up to'),oL.gust+' kn',st('gust',-1,1,10,40),st('gust',1,1,10,40)],[T('Κύμα έως','Waves up to'),wv(oL.wave),st('wave',-1,0.1,0.3,2.5),st('wave',1,0.1,0.3,2.5)]]; }};
      env.fresh={rows:function(w,f){ var v=AKFresh.get(fS,w,f), g=function(i,d){ return function(){ fS=AKFresh.put(fS,w,f,AKFresh.step(AKFresh.get(fS,w,f),i,d)); }; }; return [[T('Άνεμος από','Wind from'),v[0]+' kn',g(0,-1),g(0,1)],[T('Ριπές από','Gusts from'),v[1]+' kn',g(1,-1),g(1,1)]]; },reset:function(w,f){ fS=AKFresh.put(fS,w,f,null); }};
      env.boatsGo=function(done){ B.loadScripts(['vessels-view.js']).then(function(){ B.vesselsView.open(function(){ try{ done(); }catch(e){} }); }).catch(function(){}); }; env.again=mk; return env; }
    var d0=zD(); if(zFirst&&!d0.f) d0.h=d0.h||'rod';
    B.whereSheet({title:T('Πού θα ψαρέψεις;','Where will you fish?'),d:d0,env:mk(),always:true,onDone:function(d){ zW=d.w; if(d.w==='river') zK=d.k||'river'; if(d.w==='sea'){ zH=d.h; zP=d.f.indexOf('v:')===0?d.f.slice(2):d.f; } else zPF=d.f; Object.assign(V_OTHER.limits,oL); ls.set(AKFresh.KEY,fS); zFirst=false; var m=d.m, pf=zPF;
      zApply(); zM=m; zPF=d.w==='sea'?'':pf; zMeth(); zDraw(); try{ vDraw(); condDraw(); }catch(e){} }}); }
  /* μέθοδος → ομάδα τεχνικής για κουτιά και σετ. Ό,τι διάλεξε ο χρήστης τελευταίο ισχύει, το άλλο αλλάζει με μήνυμα */
  function zGrp(){ return zM&&window.AKMethods?AKMethods.group(tProf,zM):null; }
  function zMeth(){ try{ var g=zGrp(); if(!g||!lb||!lb.setTech) return; var rm=pairsOn.filter(function(x){ return x.tech&&x.tech!==g; }); if(rm.length){ pairsOn=pairsOn.filter(function(x){ return rm.indexOf(x)<0; }); pairsApply(); tgDraw(); pairDraw(); B.toast(T('Αφαιρέθηκε: ','Removed: ')+rm.map(function(x){ return x.name; }).join(', ')+T(' (άλλη τεχνική).',' (other technique).'),4000); } var t=lb.techs?lb.techs():[]; if(t.length!==1||t[0]!==g) lb.setTech(g); fsPaint(); }catch(e){} }
  function zPairSync(){ try{ if(!zN||!zM) return; var g=zGrp(), t=lb&&lb.techs?lb.techs():[]; if(g&&t.length&&(t.length>1||t[0]!==g)){ var n=zEnv().mLabel(zM,tProf); zM=''; zDraw(); B.toast(T('Η μέθοδος αφαιρέθηκε: ','Method removed: ')+n,4000); } }catch(e){} }
  function zCard(){ var d=zD(), env=zEnv(), N=B.whereNames(env), nd=AKWhere.need(d,env), fr=frOn(), sea=zW==='sea', L=null, l3='', U=window.AlkyonUnits, wv=function(v){ return U&&U.wave?U.wave(v):B.num(v,1)+' m'; };
    if(!nd&&sea){ var sh0=shRec(), pv=zP!=='shore'&&zP!=='other'?VS.get(zP):null, m0=VS.main(); L=VS.limOf(zP==='other'?V_OTHER.limits:zP==='shore'?(sh0?sh0.limits:VS.baseLimits()):pv.limits); l3=(zP==='shore'&&!sh0?(m0?T('Όρια του ★: ','Limits of ★: '):T('Γενικά όρια: ','General limits: ')):T('Όρια: ','Limits: '))+T('άνεμος\u00a0','wind\u00a0')+Math.round(L.wind)+' · '+T('ριπές\u00a0','gusts\u00a0')+Math.round(L.gust)+'\u00a0kn · '+T('κύμα\u00a0','waves\u00a0')+String(wv(L.wave)).replace(' ','\u00a0'); }
    if(!nd&&!sea&&!fr){ L=VS.baseLimits(); l3=(VS.main()?T('Όρια του ★: ','Limits of ★: '):T('Γενικά όρια: ','General limits: '))+T('άνεμος\u00a0','wind\u00a0')+Math.round(L.wind)+' · '+T('ριπές\u00a0','gusts\u00a0')+Math.round(L.gust)+'\u00a0kn'; } /* m-start2-open: όπως ισχύει σήμερα */
    if(!nd&&fr){ L=frV().limits; l3=T('Προειδοποίηση από άνεμο\u00a0','Warning from wind\u00a0')+L.wind+' · '+T('ριπές\u00a0','gusts\u00a0')+L.gust+'\u00a0kn'; }
    var a=nd?(nd==='f'||nd==='boat'?T('Διάλεξε από πού θα ψαρέψεις','Choose where you will fish from'):T('Διάλεξε πού θα ψαρέψεις','Choose where you will fish')):[zW==='river'?N.k(zK):N.w(zW),sea?N.h(zH):'',N.f(d.f)].filter(Boolean).join(' · '), b=nd?T('Αλλάζει τα όρια ασφαλείας','It changes the safety limits'):zM?N.m(zM,d):sea&&zH!=='rod'?'':T('Χωρίς μέθοδο','No method'), c=nd?T('Διάλεξε ›','Choose ›'):T('Αλλαγή ›','Change ›');
    zone.replaceChildren(h('button',{type:'button',class:'tscard tszsum wszc'+(nd?' need':''),'aria-label':[a,b,l3].filter(Boolean).join(', ')+'. '+c.replace(' ›',''),onclick:zSheet},h('span',{class:'tszst'},h('b',{text:a}),b?h('small',{text:b}):null,l3?h('small',{text:l3}):null),h('span',{class:'tszch',text:c})));
    try{ var gs=go.querySelector('span'); if(gs&&!go.disabled) gs.textContent=nd?T('Διάλεξε από πού','Choose from where'):T('Έναρξη εξόδου','Start trip'); go.classList.toggle('wsoff',!!nd); go.setAttribute('aria-disabled',String(!!nd)); fishCard.hidden=sea&&zH!=='rod'; }catch(e){} }
  function zDraw(){ var on=zOn(); zone.hidden=!on; tpRow.hidden=on; startCtx=on?{w:zW,h:zH,p:zP,ol:V_OTHER.limits}:null; if(!on) return;
    if(zN){ if(zW!=='sea') startCtx.h='rod'; startCtx.nw=1; startCtx.m=zM; startCtx.pf=zW==='sea'?'':zPF; startCtx.k=zW==='river'?zK:''; startCtx.fr=frOn()?frSnap():null; zCard(); return; }
    var FL=function(k){ return B.fishCtx.label(k,EN,true); }, pv=zP&&zP!=='shore'&&zP!=='other'?VS.get(zP):null, pName=zP==='shore'?FL('shore'):zP==='other'?V_OTHER.name:(pv?vNm(pv):'');
    var seg=function(lab,key,items,cur,fn){ return h.apply(null,['div',{class:'tszr'},h('span',{class:'tsvttl',text:lab}),h.apply(null,['div',{class:'tptype tszseg',role:'radiogroup','aria-label':lab,'data-z':key}].concat(items.map(function(it){ return h('button',{type:'button',role:'radio',class:'tpb','data-k':it[0],'aria-checked':String(it[0]===cur),onclick:function(){ fn(it[0]); }},h('span',{text:it[1]})); })))]); };
    if(zNeed()) zOpen=true;
    if(!zOpen){ var bits=[FL(zW)]; if(zW==='sea') bits.push(FL(zH));
      var sh0=shRec(), Ls=(tProf==='boat'||tProf==='spear'||tProf==='shore')?(zP==='other'?V_OTHER.limits:zP==='shore'?(sh0?VS.limOf(sh0.limits):null):(pv?VS.limOf(pv.limits):null)):null;
      zone.replaceChildren(h('button',{type:'button',class:'tscard tszsum','aria-expanded':'false','aria-label':bits.concat(zW==='sea'?[pName]:[]).filter(Boolean).join(', ')+'. '+T('Αλλαγή','Change'),onclick:function(){ zOpen=true; zDraw(); }},
        h('span',{class:'tszst'},h('b',null,h('span',{text:'✓ '+bits.filter(Boolean).join(' · ')+(zW==='sea'?' · ':'')}),zW==='sea'?h('span',{class:'tsznw',text:(pv&&pv.main?'★ ':'')+pName}):null),Ls?h('small',{text:T('όρια ','limits ')+zLim(Ls)}):null),h('span',{class:'tszch',text:T('Αλλαγή ›','Change ›')}))); return; }
    var kids=[seg(T('Πού','Where'),'w',[['sea',FL('sea')],['lake',FL('lake')],['river',FL('river')]],zW,function(v){ zW=v; zApply(); })];
    if(zW==='sea'){
      kids.push(seg(T('Πώς','How'),'h',[['rod',FL('rod')],['spear',FL('spear')],['gear',T('Εργαλεία','Nets & traps')]],zGear(zH)?'gear':zH,function(v){ zH=v==='gear'?(zGear(zH)?zH:'net'):v; zApply(); }));
      if(zGear(zH)) kids.push(seg(T('Ποιο εργαλείο','Which gear'),'g',[['net',FL('net')],['ll',FL('ll')],['trap',FL('trap')]],zH,function(v){ zH=v; zApply(); }));
      var vb=function(id,nm,sub,star){ return h('button',{type:'button',role:'radio',class:'tsvb','data-id':id,'aria-checked':String(id===zP),onclick:function(){ zP=id; zApply(); }},h('b',{text:(star?'★ ':'')+nm}),h('small',{text:sub})); };
      var bs=vList().map(function(v){ return vb(v.id,vNm(v),zLim(VS.limOf(v.limits)),v.main); });
      var sh1=shRec(); if(!zGear(zH)) bs.push(vb('shore',FL('shore'),sh1?zLim(VS.limOf(sh1.limits)):T('βράχια · παραλία','rocks · beach'),sh1&&sh1.main));
      bs.push(vb('other',V_OTHER.name,T('προσωρινά ','temporary ')+zLim(V_OTHER.limits)));
      bs.push(h('button',{type:'button',class:'tsvmore linkbtn',text:T('Τα σκάφη μου ›','My boats ›'),onclick:function(){ B.loadScripts(['vessels-view.js']).then(function(){ B.vesselsView.open(function(){ try{ if(zP&&zP!=='shore'&&zP!=='other'&&!VS.get(zP)) zP=null; zFromProf(); zApply(); }catch(e){} }); }).catch(function(){}); }}));
      if(zNeed()) kids.push(h('p',{class:'trhint tsvfirst tszneed',role:'status',text:T('Τα εργαλεία ρίχνονται από σκάφος. Διάλεξε με ποιο βγαίνεις.','Nets and traps are set from a boat. Choose which one you take.')}));
      kids.push(h.apply(null,['div',{class:'tsvsl tszv',role:'radiogroup','aria-label':zH==='spear'?FL('entry'):T('Από πού','From where')},h('span',{class:'tsvttl',text:zH==='spear'?FL('entry'):T('Από πού · όρια άνεμος/ριπές · κύμα','From where · limits wind/gusts · waves')})].concat(bs))); }
    if(zW==='sea'&&zP==='other'){ var OL=V_OTHER.limits, U9=window.AlkyonUnits, wT=function(v){ return Math.round(v)+' kn'; }, wvT=function(v){ return U9&&U9.wave?U9.wave(v):B.num(v,1)+' m'; };
      var st=function(lab,k,mn,mx,stp,fmt){ var set=function(d){ var v=Math.round((+OL[k]+d*stp)*10)/10; v=Math.max(mn,Math.min(mx,v)); if(v===OL[k]) return; OL[k]=v; if(k==='wind'&&OL.gust<v) OL.gust=v; if(k==='gust'&&OL.wind>v) OL.wind=v; zDraw(); try{ vDraw(); condDraw(); }catch(e){} var f9=zone.querySelector('.tszol [data-k="'+k+'"] [data-d="'+d+'"]'); if(f9&&!f9.disabled) f9.focus(); else { f9=zone.querySelector('.tszol [data-k="'+k+'"] [data-d="'+(-d)+'"]'); if(f9) f9.focus(); } };
        return h('div',{class:'tszolr','data-k':k,role:'group','aria-label':lab+' '+fmt(OL[k])},h('span',{class:'tszoll',text:lab}),h('button',{type:'button',class:'tszolb','data-d':'-1','aria-label':lab+': '+T('λιγότερο','less'),disabled:OL[k]<=mn?true:null,onclick:function(){ set(-1); }},'−'),h('b',{class:'tszolv','aria-live':'polite',text:fmt(OL[k])}),h('button',{type:'button',class:'tszolb','data-d':'1','aria-label':lab+': '+T('περισσότερο','more'),disabled:OL[k]>=mx?true:null,onclick:function(){ set(1); }},'+')); };
      kids.push(h('div',{class:'tszol',role:'group','aria-label':T('Όρια για αυτή την έξοδο','Limits for this trip')},h('span',{class:'tsvttl',text:T('Όρια για αυτή την έξοδο · ξεκίνα με συντηρητικά όρια','Limits for this trip · start with conservative limits')}),st(T('Άνεμος έως','Wind up to'),'wind',6,30,1,wT),st(T('Ριπές έως','Gusts up to'),'gust',10,40,1,wT),st(T('Κύμα έως','Waves up to'),'wave',0.3,2.5,0.1,wvT),(OL.wind!==10||OL.gust!==15||OL.wave!==0.5)?h('button',{type:'button',class:'tszolrs linkbtn',text:T('Επαναφορά αρχικών (10/15 kn · 0,5 m)','Reset to starting limits (10/15 kn · 0.5 m)'),onclick:function(){ OL.wind=10; OL.gust=15; OL.wave=0.5; zDraw(); try{ vDraw(); condDraw(); }catch(e){} }}):null)); }
    kids.push(h('button',{type:'button',class:'tszdone linkbtn',text:T('Έτοιμο ▴','Done ▴'),onclick:function(){ zOpen=false; zDraw(); }}));
    zone.replaceChildren.apply(zone,kids); }
  try{ if(zOn()){ zFromProf(); vDraw(); } zDraw(); }catch(e){}
  mainP.append(ptBtn,planLn||null,h('div',{class:'fld tstype'},zone,tpRow,vRow,vFirst,vNote),fishCard,clP,retCard,info); /* m-start-closed (Dinos 24/12 21:29): η γραμμή κάτω από την κάρτα «Ψάρεμα και εργαλεία», όχι δίπλα στο GPS */
  var body=h('div',{class:'bform tstart tsone'},mainP,fishP,moreP,foot);
  /* v31z542: συχνοί λαγοκέφαλοι εδώ; (από τα δικά σου τσιμπήματα σε 400 m) */
  try{ var me=B.lastPos(), pn=B.pestHere&&me?B.pestHere(me.lat,me.lon):null; if(pn){ pestEl=h('p',{class:'pesthint',hidden:!(tProf==='boat'||tProf==='shore'),text:'🐡 '+T('Συχνοί λαγοκέφαλοι εδώ (','Toadfish are common here (')+pn[0]+T(' στα ',' of ')+pn[1]+T(' τσιμπήματά σου). Πάρε συρματόλινα ή χοντρό παράμαλλο και προτίμησε τεχνητά από μαλακό δόλωμα.',' of your bites). Bring wire or a heavy leader and prefer lures to soft bait.')}); fishP.insertBefore(pestEl,fishDone); } }catch(e){}
  ptPaint(); fsPaint(); retPaint(); gpsPaint(); scPaint();
  var sh=B.sheet({title:T('Έξοδος','Trip'),body:body,cls:'tsfull',inner:function(){ if(cur){ panel(null); return true; } return false; }});
  /* m-fish-v12 (Dinos 19/12 02:02 «πάλι κόβεται»): στο κινητό η γραμμή κατάστασης (πάνω), τα κουμπιά Android (κάτω) και τα «μεγάλα γράμματα» συστήματος
     τρώνε ύψος που τα tests δεν έχουν. Αν η σελίδα δεν χωρά, σφίγγει σε 3 βήματα (κενά → δευτερεύοντα κείμενα → γραμμή νύχτας, που υπάρχει και στο «Ψάρεμα»).
     Ποτέ δεν κρύβει κανόνα ασφάλειας, ώρα ή διακόπτη. */
  var fitT=0, fitK=['tsfit1','tsfit2','tsfit3'];
  function fitNow(){ fitT=0; try{ if(cur||!document.body.contains(body)) return; var bd=sh.el.querySelector('.body'), root=sh.el.querySelector('.tsone')||body; if(!bd) return;
      fitK.forEach(function(k){ root.classList.remove(k); }); for(var i=0;i<fitK.length&&bd.scrollHeight-bd.clientHeight>2;i++) root.classList.add(fitK[i]); }catch(e){} }
  function fitSoon(){ if(!fitT) fitT=setTimeout(fitNow,60); }
  try{ var mo=new MutationObserver(function(L){ if(L.some(function(m){ return !(m.type==='attributes'&&m.attributeName==='class'&&m.target.classList&&m.target.classList.contains('tsone')); })) fitSoon(); }); mo.observe(body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','class']});
    window.addEventListener('resize',fitSoon); var unf=setInterval(function(){ if(!document.body.contains(body)){ mo.disconnect(); window.removeEventListener('resize',fitSoon); clearInterval(unf); } },5000); }catch(e){}
  setTimeout(fitNow,0); setTimeout(fitNow,400);
};
/* r-overdue Α4: χωρίς λογαριασμό, πριν την έναρξη: «Πριν φύγεις» — καμία αυτόματη ειδοποίηση· λογαριασμός (δωρεάν) ή πλάνο χειροκίνητα */
/* Dinos 16:14: στις 3 πρώτες εξόδους χωρίς λογαριασμό και μετά μία φορά τον μήνα· στις άλλες μένει η γραμμή «Χωρίς λογαριασμό» στη φόρμα */
function bgDue(){ var b=ls.get('alkyon-bg',null)||{n:0,t:0}; return (b.n||0)<3||Date.now()-(b.t||0)>30*864e5; }
function bgSeen(){ var b=ls.get('alkyon-bg',null)||{n:0,t:0}; ls.set('alkyon-bg',{n:(b.n||0)+1,t:Date.now()}); }
function beforeGo(args){ bgSeen(); var sh, done=false, go=function(fn){ if(done) return; done=true; try{ sh.close(true); }catch(e){} fn(); };
  var body=h('div',{class:'bform beforego'},h('div',{class:'bgwarn',role:'note'},h('b',{text:'⚠ '+T('Χωρίς αυτόματη ειδοποίηση','No automatic alert')}),
      h('span',{text:T('Χωρίς λογαριασμό, κανείς δεν ειδοποιείται αν δεν γυρίσεις. Η εφαρμογή σού θυμίζει μόνο την ώρα επιστροφής.','Without an account, nobody is alerted if you do not come back. The app only reminds you of your return time.')})),
    h('button',{class:'btn pri full',type:'button',onclick:function(){ go(function(){ if(B.authSheet) B.authSheet({reason:T('Οι ειδοποιήσεις ασφαλείας στέλνονται από τον server μέσω του λογαριασμού σου, ακόμα κι αν το κινητό σου κλείσει. Μετά τη σύνδεση πάτα ξανά «Έναρξη εξόδου».','Safety alerts are sent by the server through your account, even if your phone is off. After signing in, tap “Start trip” again.')}); }); }},
      h('b',{text:T('Άνοιξε ειδοποιήσεις ασφαλείας','Turn on safety alerts')}),h('small',{text:T('δωρεάν λογαριασμός · email, Google ή Apple','free account · email, Google or Apple')})),
    h('button',{class:'btn full',type:'button',text:T('Στείλε το πλάνο μου (χειροκίνητα)','Send my plan (manually)'),onclick:function(){ go(function(){ start(args); setTimeout(function(){ chooseSend(load(),'plan'); },300); }); }}),
    h('button',{class:'linkbtn',type:'button',text:T('Συνέχεια χωρίς αυτόματες ειδοποιήσεις','Continue without automatic alerts'),onclick:function(){ go(function(){ start(args); }); }}));
  sh=B.sheet({title:T('Πριν φύγεις','Before you go'),body:body}); }
B.tripSheet=function(){
  var s=load(); if(!s.active){ B.tripStart(); return; }
  var t=B.trip.track(), sm=summary(s), lt=late(s), body=h('div',{class:'bform'}), sh;
  if(B.biteForm) body.append(h('button',{class:'btn pri full',type:'button',text:'+ '+T('Νέο ψάρι','New catch'),onclick:function(){ sh.close(); setTimeout(function(){ B.biteForm(); },120); }}));
  var wnd=wNoDue(s), cl0=contactLine(s);   /* m-safety-ui: μόνιμη γραμμή κατάστασης επαφής + ώρα επιστροφής με «Σήμερα/Αύριο» */
  body.append(h('div',{class:'card tripcard'+(lt?' late':''),style:{margin:'0'}},h('b',{text:wnd?(s.sosAt?T('⌚ Έξοδος από το ρολόι','⌚ Trip started on your watch'):T('Χωρίς ειδοποίηση επαφής','Contact alert off')):lt?T('Πέρασε η ώρα επιστροφής (','Past your return time (')+dueTxt(s.due)+')':T('Επιστροφή: ','Back by: ')+dueTxt(s.due)+' ('+T('σε ','in ')+dur(s.due-Date.now())+')'}),
    wnd&&cl0.off&&!s.sosAt?null:cl0.off?h('p',{class:'tcline warn off',text:cl0.t}):h('button',{type:'button',class:'linkbtn tcline'+(cl0.ok?' ok':' warn'),text:cl0.t,onclick:function(){ if(!cl0.ok&&B.safetyCard) B.sheet({title:T('Επαφή ασφαλείας','Safety contact'),body:B.safetyCard(),stack:true}); }}),
    wnd&&!s.sosAt?h('p',{class:'tcwatch',role:'note',text:T('⌚ Έξοδος από το ρολόι: αν αργήσεις, δεν ειδοποιείται κανείς. Πες σε κάποιον πότε γυρνάς.','⌚ Watch trip: if you’re late, no one is alerted. Tell someone when you’ll be back.')}):null,
    h('p',{class:'sub',style:{margin:'4px 0 0'},text:[T('Έξοδος ','Out ')+dur(Date.now()-s.start),t&&t.m>=100?B.num(t.m/1000,1)+' km':'',sm.n+' '+T('ψάρια','catches')+(sm.kg?', '+B.num(sm.kg,1)+' kg':'')].filter(Boolean).join(' · ')}),
    (function(){ var q9=Cl()?cStat(s):null; return q9&&q9.t&&(q9.k==='old'||q9.k==='pend')&&alertOn(s)?h('p',{class:'sub tccst warn',style:{margin:'6px 0 0'},text:(q9.k==='pend'?'⏳ ':'')+q9.t}):null; })(),
    srv?h('p',{class:'sub',style:{margin:'6px 0 0'},text:(wnd||s.sosAt)?srv.replace(T(' Η υπενθύμιση στο κινητό δουλεύει κανονικά.',' The reminder on your phone still works.'),''):srv}):null, /* m-watch-return α: σε έξοδο ρολογιού ή μετά από SOS δεν υπάρχει υπενθύμιση στο κινητό (το pushTrip μένει ανέγγιχτο, το κείμενο κόβεται εδώ) */
    extLine(s)?h('p',{class:'sub extline'+(s.extN.st==='fail'?' warn':''),style:{margin:'6px 0 0'},text:extLine(s)}):null));
  try{ var stb=B.stormTrip&&B.stormTrip.tripBox(); if(stb) body.append(stb); }catch(e){} /* m-storm-trip: καταιγίδα / «δεν ελέγχθηκε» / «με κλειστή οθόνη…» */
  /* nc265: έξοδος σε φράγμα της Κύπρου → οι ώρες και προειδοποίηση εκτός ωρών */
  try{ var dp=B.lastPos?B.lastPos():null; if(s.prof==='lake'&&B.damCy&&B.damCy(dp&&dp.lat,dp&&dp.lon)){ var dh=B.damText(dp&&dp.lat,dp&&dp.lon); if(dh) body.append(h('p',{class:'trhint damhint'+(dh.w.ok&&!dh.shut?'':' warn'),text:(dh.w.ok?'':T('⚠ Τώρα είναι εκτός ωρών. ','⚠ It is outside the hours now. '))+dh.t})); } }catch(e){}
  /* m-fishctx-start2: λίμνη / ποτάμι → μόνιμη προειδοποίηση· «Άλλαξε ψάρεμα ›»: μόνο Πώς και Μέθοδος, για τα επόμενα ψάρια */
  if(s.vesselSnap&&s.vesselSnap.fresh) body.append(h('p',{class:'trhint warn wsfrn',text:T('⚠ Οι ειδοποιήσεις ανέμου δεν καλύπτουν αυτή την έξοδο. Άνοιγε συχνά την εφαρμογή.','⚠ Wind alerts do not cover this trip. Open the app often.')}));
  if(B.startNew()&&s.ctx&&s.prof!=='spear'&&(s.prof!=='lake'||B.startFresh())&&B.whereSheet) body.append(h('button',{type:'button',class:'btn full wschg',text:T('Άλλαξε ψάρεμα ›','Change fishing ›'),onclick:function(){ var c=s.ctx, f=s.prof==='boat'?(s.vesselId?'v:'+s.vesselId:'other'):s.prof==='shore'?'shore':c.pf||'bank';
    B.whereSheet({title:T('Άλλαξε ψάρεμα','Change fishing'),d:{w:s.prof==='lake'?(c.w==='river'?'river':'lake'):'sea',k:c.w==='river'?c.k||'river':'',h:c.h&&s.prof==='boat'?c.h:'rod',f:f,g:'',m:c.m||''},env:{run:s.prof==='boat',lockHow:s.prof!=='boat',only:true,boats:[],hauls:[],mLabel:function(v,p){ return B.methName?B.methName(v,p):v; }},onDone:function(d){ var x=load(); if(!x.active||x.id!==s.id||!x.ctx) return; B.tripHow(s.prof==='boat'?d.h:x.ctx.h||'rod',d.m); s=load(); B.toast(T('Ισχύει για τα επόμενα ψάρια.','Applies to your next catches.'),3000); }}); }}));
  var sx=B.tripSheetExtras&&B.tripSheetExtras(); if(sx) body.append(sx);
  /* r-overdue Α1/Α3: παράταση με τη νέα ώρα στο κουμπί· «Γύρισα» με σύρσιμο (πριν: κουμπί «Τέλος εξόδου», ένα πάτημα) */
  body.append(wnd?'':extBtns(s,function(){ sh.close(); }),h('button',{class:'btn full',type:'button',text:T('Στείλε το πλάνο σε κάποιον','Share the plan with someone'),onclick:function(){ sh.close(); chooseSend(load(),'plan'); }}));
  if(B.tripGear&&B.tripGear.on()){ var gsl=B.tripGear.stay(); if(gsl) body.append(h('p',{class:'trhint tgstay',text:gsl})); }
  body.append(slideBack(function(){ setTimeout(function(){ sh.close(); back(); },250); }));
  body.append(h('button',{class:'btn full sos',type:'button',text:'SOS',onclick:function(){ B.ask(T('Να σταλεί SOS με τη θέση σου στην επαφή ασφαλείας, στους φίλους σου στην εφαρμογή και στα σκάφη με Alkyon έως 10 ναυτικά μίλια;','Send an SOS with your location to your safety contact, your friends in the app and boats with Alkyon within 10 nautical miles?'),T('Αποστολή SOS','Send SOS'),true).then(function(y){ if(y){ sh.close(); sos(); } }); }}));
  try{ var sosB=body.querySelector('.btn.sos'), tcd=body.querySelector('.tripcard'); if(sosB&&tcd) tcd.after(sosB); }catch(e){} /* m-safety-ui: SOS ορατό χωρίς κύλιση, κάτω από την κάρτα της εξόδου */
  sh=B.sheet({title:T('Έξοδος σε εξέλιξη','Trip in progress'),body:body});
};
/* m-trip-gear: φάσεις ψαρέματος μέσα στην έξοδο. s.ctx = ό,τι ισχύει τώρα· s.phs = [{h,m,t}], πρώτη η Έναρξη. Σκάφος, όρια, επιστροφή, επαφή και payload ΔΕΝ αλλάζουν. */
B.tripHow=function(h0,m){ var s=load(), c=s.ctx, i, g={net:1,ll:1,trap:1}; if(!s.active||!c) return null; var was={ctx:Object.assign({},c),phs:s.phs?s.phs.slice():null}, L=s.phs?s.phs.slice():[{h:c.h||'rod',m:c.m||'',t:s.start}];
  if(m===undefined){ m=''; if(!g[h0]) for(i=L.length-1;i>=0;i--) if(L[i].h===h0){ m=L[i].m||''; break; } }   /* πίσω στο καλάμι → η μέθοδος που είχε */
  if((c.h||'rod')===h0&&(c.m||'')===(m||'')) return null; var now=Math.max(Date.now(),(L[L.length-1].t||0)+1); L.push({h:h0,m:m||'',t:now}); s.phs=L.slice(-40); s.ctx=Object.assign({},c,{h:h0,m:m||''}); save(s); B.emit('trip');
  return {undo:function(){ var x=load(), l=x.phs&&x.phs[x.phs.length-1]; if(!x.active||x.id!==s.id||!l||l.t!==now) return false; x.ctx=was.ctx; if(was.phs) x.phs=was.phs; else delete x.phs; save(x); B.emit('trip'); return true; }}; };
B.tripPhase=function(s,ms){ var L=s&&s.phs, r=null; if(!L||!L.length) return null; L.forEach(function(p){ if(p.t<=ms) r=p; }); return r||L[0]; };
/* μπάρα εξόδου πάνω από την κάτω πλοήγηση, σε όλες τις σελίδες */
var bar=null;
function paintBar(){
  var s=load(); if(!bar){ bar=h('button',{class:'tripbar',type:'button',onclick:function(){ B.tripSheet(); }}); document.body.appendChild(bar); }
  document.body.classList.toggle('ontrip',!!s.active); bar.hidden=true; /* 1.7.6: η κατάσταση φαίνεται στο κεντρικό κουμπί */ if(!s.active) return;
  var lt=late(s); bar.classList.toggle('late',lt);
  bar.textContent=wNoDue(s)?T('Σε έξοδο από το ρολόι · πάτα εδώ','On a watch trip · tap here'):(lt?T('Πέρασε η ώρα επιστροφής ','Past return time ')+dueTxt(s.due)+T(' · πάτα εδώ',' · tap here'):T('Σε έξοδο · επιστροφή ','On a trip · back ')+dueTxt(s.due)+' ('+dur(s.due-Date.now())+')');
}
B.on('trip',paintBar);
document.addEventListener('visibilitychange',function(){ if(!document.hidden){ paintBar(); watch(); if(load().active){ mergeQ(); trackPos(); } } });
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&load().active) setTimeout(dueCheck,1200); });   /* r-overdue Α1 */
window.addEventListener('online',function(){ if(load().active){ pushTrip(); pendFlush().then(endPaint,endPaint); setTimeout(o2After,4000); setTimeout(coCheck,6000); } else retryEnd(); if(Cl()) setTimeout(pullContact,2500); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&!load().active) setTimeout(retryEnd,2000); });
setTimeout(function(){ if(!load().active) retryEnd(); else pendFlush().then(endPaint,endPaint); },6000);
setTimeout(endPaint,1200);   /* μετά από επανεκκίνηση: η ένδειξη φαίνεται αμέσως, πριν από την πρώτη προσπάθεια */
B.on('trip',function(){ setTimeout(endPaint,50); });

/* ---------- επαφή ασφαλείας (Προφίλ) ---------- */
/* m-safety-contact-app: η κάρτα δείχνει τι ξέρει ο server («Χ · email ✓ · Telegram ✓», ή «όπως ήταν … · δεν ελέγχθηκε» χωρίς σήμα), γράφει μόνο τα πεδία που άλλαξαν
   και λέει «Αποθηκεύτηκε» μόνο όταν απαντήσει ο server. opt.onSaved: από την Έναρξη, για να γυρίσεις πίσω μετά την αποθήκευση. */
B.safetyCard=function(opt){ opt=opt||{};
  var d=load(), dirty=false, c=h('section',{class:'card'},h('h2',{text:T('Επαφή ασφαλείας','Safety contact')}),h('p',{class:'sub',style:{margin:'-4px 0 12px'},text:T('Το άτομο που ειδοποιείται αν δεν γυρίσεις στην ώρα σου ή αν χαθεί η επαφή μαζί σου. Δεν χρειάζεται να έχει την εφαρμογή.','The person alerted if you are not back on time or contact with you is lost. They do not need the app.')}));
  var stl=h('p',{class:'sub scst',role:'status','aria-live':'polite',hidden:true,style:{margin:'0 0 10px',fontWeight:'600'}}), pnl=h('p',{class:'trhint warn scpend',role:'status',hidden:true});
  var lgY=h('button',{class:'btn pri full',type:'button',text:T('Ναι, επαφή του λογαριασμού','Yes, make it the account’s contact')}), lgN=h('button',{class:'btn full',type:'button',text:T('Όχι, σβήσ’ την από το κινητό','No, remove it from this phone')}),
      lgB=h('div',{class:'scleg',hidden:true,style:{display:'grid',gap:'8px',margin:'0 0 12px'}},h('p',{class:'trhint warn',text:T('Αυτή η επαφή είναι μόνο σε αυτό το κινητό. Ο λογαριασμός σου δεν έχει επαφή, άρα δεν ειδοποιείται αυτόματα. Να γίνει επαφή του λογαριασμού σου;','This contact is only on this phone. Your account has no contact, so they are not alerted automatically. Make it your account’s contact?')}),lgY,lgN);
  var nm=h('input',{type:'text',maxlength:'40',value:d.name||'',autocomplete:'off'}), ph=h('input',{type:'tel',maxlength:'24',value:d.phone||'',placeholder:'+357…',inputmode:'tel',autocomplete:'off'}), em=h('input',{type:'email',maxlength:'80',value:d.email||'',inputmode:'email',autocomplete:'off'});
  [nm,ph,em].forEach(function(i){ i.addEventListener('input',function(){ dirty=true; }); });
  var tgs=h('p',{class:'sub sctg'}), me=h('p',{class:'sub scme'});
  function paint(fill){ var x=load(), st=cStat(x), pend=!!(st&&st.k==='pend');
    stl.hidden=!st||!st.t||pend||st.k==='leg'; if(st&&st.t) stl.textContent=st.t; stl.classList.toggle('warn',!!st&&(st.k==='old'||st.k==='unk'));
    pnl.hidden=!pend; if(pend) pnl.textContent='⏳ '+st.t+'.'; lgB.hidden=!(st&&st.k==='leg');
    if(fill&&!dirty){ nm.value=x.name||''; ph.value=x.phone||''; em.value=x.email||''; }
    tgs.textContent=x.tgLinked?T('Η επαφή είναι συνδεδεμένη στο Telegram','Your contact is connected on Telegram')+(x.tgName?': '+x.tgName:'')+' ✓':x.tgCode?T('Περιμένουμε να πατήσει η επαφή τον σύνδεσμο και Start.','Waiting for your contact to tap the link and Start.'):T('Δωρεάν αυτόματη ειδοποίηση της επαφής στο Telegram.','Free automatic alert to your contact on Telegram.');
    me.textContent=x.selfLinked?T('Το Telegram σου είναι συνδεδεμένο ✓','Your Telegram is connected ✓'):T('Αν χαθεί η επαφή με το κινητό σου, ο server σε ρωτά πρώτα εσένα στο Telegram και ειδοποιεί την επαφή μόνο αν δεν απαντήσεις.','If contact with your phone is lost, the server asks you first on Telegram and alerts your contact only if you do not reply.'); }
  function told(r){ var st=r&&r.st; if(st==='ok'||st==='same') B.toast(T('Αποθηκεύτηκε.','Saved.')); else if(st==='local') B.toast(T('Αποθηκεύτηκε στο κινητό.','Saved on this phone.'));
    else if(st==='pend') B.toast(T('Αποθηκεύτηκε στο κινητό · θα σταλεί όταν βρεις σήμα','Saved on this phone · will be sent when you have signal'),6000); return st==='ok'||st==='same'||st==='local'||st==='pend'; }
  var sv=h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση επαφής','Save contact'),onclick:function(){ var x=load(), v={name:nm.value.trim(),phone:ph.value.trim(),email:em.value.trim()}, ch={}; ['name','phone','email'].forEach(function(k){ if(String(x[k]||'')!==v[k]) ch[k]=v[k]; });
    if(v.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)){ B.toast(T('Το email δεν φαίνεται σωστό.','That email does not look right.')); return; }
    var run=function(){ sv.disabled=true; cEdit(ch).then(function(r){ sv.disabled=false; dirty=false; paint(true); if(told(r)&&opt.onSaved) setTimeout(opt.onSaved,r.st==='pend'?1600:500); },function(){ sv.disabled=false; }); };
    /* σβήσιμο email: πάντα με ερώτηση· ειδικό κείμενο όταν είναι ο μόνος τρόπος να ειδοποιηθεί η επαφή */
    var w=cView(x); if(Cl()&&'email' in ch&&!v.email&&w.email&&B.ask){ var who=w.name||T('η επαφή σου','your contact');
      B.ask(w.tgLinked?who+T(' δεν θα ειδοποιείται πια με email, μόνο με Telegram. Να σβηστεί το email;',' will no longer be alerted by email, only by Telegram. Remove the email?')
        :T('Το email είναι ο μόνος τρόπος να ειδοποιηθεί ','The email is the only way to alert ')+who+T('. Αν σβηστεί, δεν θα ειδοποιηθεί καθόλου. Να σβηστεί το email;','. If you remove it, they will not be alerted at all. Remove the email?'),[T('Σβήσε το','Remove it'),T('Κράτα το','Keep it')],true,true)
        .then(function(y){ if(y) run(); else { em.value=x.email||''; } }); return; }
    run(); }});
  lgY.addEventListener('click',function(){ lgY.disabled=true; cLegYes().then(function(r){ lgY.disabled=false; paint(true); told(r); }); }); lgN.addEventListener('click',function(){ cLegNo(); dirty=false; paint(true); });
  c.append(stl,pnl,lgB,h('div',{class:'bform'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),nm),h('label',{class:'fld'},h('span',{text:T('Τηλέφωνο (με κωδικό χώρας)','Phone (with country code)')}),ph,h('small',{class:'sub',text:T('Για να στέλνεις εσύ το πλάνο εξόδου με SMS/WhatsApp από το κινητό σου. Η αυτόματη ειδοποίηση του Alkyon φεύγει μόνο με Telegram ή email (όχι SMS, ακόμα).','For you to send your trip plan by SMS/WhatsApp from your phone. Alkyon’s automatic alert goes only by Telegram or email (no SMS, yet).')})),h('label',{class:'fld'},h('span',{text:T('Email (αυτόματη ειδοποίηση)','Email (automatic alert)')}),em),sv));
  if(Cl()){
    /* ο σύνδεσμος Telegram δίνεται μόνο αφού ο server μάθει τον κωδικό του· χωρίς σήμα δεν θα δούλευε */
    var code=function(k,pre,go){ var x=load(); if(x[k]&&x.cuid&&!(x.cpend&&x.cpend.p&&k in x.cpend.p)){ go(x[k]); return; } var ch={}; ch[k]=x[k]||(pre+newCode());
      cEdit(ch).then(function(r){ paint(false); if(r&&r.st==='ok'&&load()[k]) go(load()[k]); else if(r&&r.st==='pend') B.toast(T('Χρειάζεται σήμα για τον σύνδεσμο Telegram. Δοκίμασε ξανά όταν έχεις.','The Telegram link needs signal. Try again when you have it.'),6000); }); };
    c.append(h('h3',{class:'h3',text:'Telegram'}),tgs,h('button',{class:'btn full',type:'button',text:T('Στείλε σύνδεσμο στην επαφή','Send a link to your contact'),onclick:function(){ code('tgCode','',function(cd){
        var link='https://t.me/'+BOT+'?start='+cd, txt=T('Θέλω να σε έχω επαφή ασφαλείας όταν βγαίνω για ψάρεμα. Πάτα τον σύνδεσμο και μετά Start στο Telegram: ','I would like you to be my safety contact when I go fishing. Tap the link and then Start in Telegram: ')+link;
        if(navigator.share) navigator.share({text:txt}).catch(function(){}); else { try{ navigator.clipboard.writeText(txt); B.toast(T('Αντιγράφηκε ο σύνδεσμος.','Link copied.')); }catch(e){} } setTimeout(poll,20000); setTimeout(poll,90000); }); }}),
      me,h('button',{class:'btn full',type:'button',text:T('Σύνδεση του δικού μου Telegram','Connect my own Telegram'),onclick:function(){ code('selfCode','S',function(cd){ window.open('https://t.me/'+BOT+'?start='+cd,'_blank'); setTimeout(poll,30000); setTimeout(poll,120000); }); }}));
  } else c.append(h('p',{class:'sub',text:T('Για αυτόματη ειδοποίηση της επαφής σου αν δεν γυρίσεις χρειάζεται λογαριασμός.','To alert your contact automatically if you are not back, an account is needed.')}),B.accountBtn?B.accountBtn(T('Η αυτόματη ειδοποίηση ασφαλείας στέλνεται από τον server μέσω του λογαριασμού σου, ακόμα κι αν το κινητό σου κλείσει.','The automatic safety alert is sent by the server through your account, even if your phone is off.')):null);
  function poll(){ return pullContact().then(function(){ if(c.isConnected!==false) paint(true); }); }
  paint(false); if(Cl()) poll();
  return c;
};
/* αποσύνδεση: η επαφή φεύγει από το κινητό ΜΟΝΟ εδώ (ρητή Αποσύνδεση) ή όταν μπει άλλος λογαριασμός· όχι όταν η σύνδεση λήξει μόνη της.
   Με έξοδο σε εξέλιξη ρωτά πρώτα, και τίποτα δεν σβήνεται πριν απαντήσει ο server ότι η έξοδος έκλεισε. run() = η πραγματική αποσύνδεση (store.js, δεν αλλάζει). */
B.tripSignOut=function(run){ var fin=function(){ if(B.tripEndPending&&B.tripEndPending()) B.pushKeep='end'; /* m-push-out: το τέλος εξόδου δεν έφτασε στον server → οι υπενθυμίσεις μένουν */ return Promise.resolve(run()).then(function(r){ try{ cClear(); }catch(e){} return r; }); }, s=load();
  /* ChatGPT P1: αλλαγή επαφής που δεν έχει σταλεί χάνεται με την αποσύνδεση → το λέει πρώτα */
  if((!s.active||!B.sheet)&&s.cpend&&B.ask) return B.ask(T('Η αλλαγή στην επαφή ασφαλείας δεν έχει σταλεί ακόμη και θα χαθεί με την αποσύνδεση. Να γίνει αποσύνδεση;','Your safety-contact change has not been sent yet and will be lost if you sign out. Sign out?'),[T('Αποσύνδεση','Sign out'),T('Πίσω','Back')],true,true).then(function(y){ return y?fin():{cancel:true}; });
  if(!s.active||!B.sheet) return fin();
  return new Promise(function(res){ var done=false, mode=1, sh, cl=Cl(), srvTrip=!!cl&&!(s.noAlert&&!s.sosAt), msg=h('p',{class:'sub sotmsg',role:'status'}),
      tx=h('p',{class:'sub asksub sottx',text:T('Η αποσύνδεση τελειώνει την έξοδο.','Signing out ends the trip.')+(srvTrip&&chanOk(s)?T(' Η επαφή σου μαθαίνει ότι γύρισες.',' Your contact is told you are back.'):'')}),
      b1=h('button',{class:'btn pri full sotgo',type:'button',text:T('Τέλος εξόδου και αποσύνδεση','End trip and sign out')}), b2=h('button',{class:'btn full sotback',type:'button',text:T('Πίσω','Back')});
    var go=function(){ if(done) return; done=true; quietEnd=false; try{ sh.close(); }catch(e){} fin().then(res,function(){ res({}); }); };
    var noSig=function(ended){ mode=2; quietEnd=false; msg.textContent=''; b1.disabled=false; b2.disabled=false; b1.classList.remove('pri'); b1.textContent=T('Αποσύνδεση έτσι κι αλλιώς','Sign out anyway');
      tx.textContent=(ended?T('Η έξοδος τελείωσε στο κινητό, αλλά το κλείσιμο δεν επιβεβαιώθηκε στον server. Η επαφή σου μπορεί να ειδοποιηθεί.','The trip ended on this phone, but the server did not confirm it is closed. Your contact may be alerted.')
        :T('Δεν μπορώ να κλείσω την έξοδο χωρίς σήμα. Η επαφή σου θα ειδοποιηθεί αν δεν κλείσει.','I cannot close the trip without signal. Your contact will be alerted if it is not closed.'))+T(' Για να την κλείσεις, συνδέσου ξανά όταν βρεις σήμα.',' To close it, sign in again when you have signal.'); };
    /* κριτές P1: το synced ήταν ήδη true από την τελευταία «active» αποστολή → μηδενίζεται πριν από το τέλος, και στο τέλος Η ΙΔΙΑ Η ΓΡΑΜΜΗ του server διαβάζεται ξανά: αποσύνδεση μόνο αν δεν είναι πια ανοιχτή */
    var sure=function(){ return cl.rest('safety_trips?id=eq.'+encodeURIComponent(sid(s))+'&select=status').then(function(r){ return r.json(); }).then(function(a){ var st=Array.isArray(a)&&a[0]&&a[0].status; return Array.isArray(a)&&(!a.length||(st!=='active'&&st!=='alerted')); },function(){ return false; }); };
    var endNow=function(){ var z=load(); if(z.active){ z.synced=null; save(z); quietEnd=true; back(); } var n=0, iv=setInterval(function(){ var q=load(); n++;
      if(!q.active&&!srvTrip){ clearInterval(iv); go(); } else if(!q.active&&q.synced===true){ clearInterval(iv); sure().then(function(ok){ if(done) return; if(ok) go(); else noSig(true); }); }
      else if((!q.active&&q.synced===false)||n>=60){ clearInterval(iv); noSig(!q.active); } },350); };
    b1.addEventListener('click',function(){ if(mode===2){ B.pushKeep=srvTrip; /* m-push-out: η έξοδος μένει ανοιχτή στον server → οι υπενθυμίσεις επιστροφής συνεχίζουν σε αυτό το κινητό ώσπου να μπει κάποιος */ go(); return; } b1.disabled=true; b2.disabled=true; msg.textContent=T('Κλείνω την έξοδο…','Closing the trip…');
      if(!srvTrip){ endNow(); return; } if(navigator.onLine===false){ noSig(false); return; }
      Promise.race([cl.rest('safety_trips?id=eq.'+encodeURIComponent(sid(s))+'&select=status').then(function(){ return true; },function(){ return false; }),new Promise(function(r){ setTimeout(function(){ r(false); },6000); })]).then(function(ok){ if(done) return; if(ok) endNow(); else noSig(false); }); });
    b2.addEventListener('click',function(){ if(done) return; done=true; sh.close(); res({cancel:true}); });
    sh=B.sheet({stack:true,cls:'sotsheet',title:T('Έχεις έξοδο σε εξέλιξη','You have a trip in progress'),body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},tx,msg,b1,b2),onclose:function(){ if(!done){ done=true; res({cancel:true}); } }}); }); };
B.tripContact={pull:pullContact,edit:cEdit,flush:cFlush,stat:function(){ return cStat(load()); },clear:cClear,legAsk:cLegAskSheet,seen:function(){ return cSeen; },otherOpen:otherOpen,o2After:o2After,coCheck:coCheck};
/* login / άλλος λογαριασμός / άνοιγμα εφαρμογής / επιστροφή στην εφαρμογή */
/* ChatGPT P0: έξοδος που ξεκίνησε με άλλον λογαριασμό (π.χ. μετά από «Αποσύνδεση έτσι κι αλλιώς») δεν περνά ποτέ στον λογαριασμό που μπήκε μετά: εδώ συνεχίζει χωρίς ειδοποίηση επαφής
   (το pushTrip δεν στέλνει έξοδο με noAlert· το payload και το pushTrip δεν αλλάζουν). Έξοδοι πριν από το 1.14.375 δεν έχουν tuid και μένουν όπως ήταν. */
/* m14: naU = ποιανού είναι η έξοδος που εδώ συνέχισε χωρίς ειδοποίηση. Όταν ξαναμπεί ο ίδιος, η ειδοποίηση (ή το τέλος που δεν στάλθηκε) ξαναρχίζει· πριν, η έξοδός του έμενε ανοιχτή στον server */
/* m14 (DOT-M14-REVIEW-02): μεταφορά παλιών εγγραφών χωρίς σημάδι, ΜΙΑ φορά, στο πρώτο άνοιγμα αυτής της έκδοσης (boot) και μόνο αν το κινητό έχει ιδιοκτήτη γραμμένο από παλιότερη έκδοση (χωρίς at): γράφτηκε πριν, από δικό του συγχρονισμό.
   Ιδιοκτήτης που γράφτηκε τώρα δεν λέει ποιανού ήταν η παλιά έξοδος. Χωρίς τέτοια απόδειξη, ή αν το σημάδι δεν γραφτεί: άγνωστη, μένει στο κινητό, δεν στέλνεται.
   tuid '' = ξεκίνησε χωρίς λογαριασμό (όχι άγνωστη): την παίρνει ο ιδιοκτήτης του κινητού όταν συνδεθεί ο ίδιος. */
var PMIG='alkyon-trip-pendmig';
function tripBind(boot){ var s=load(), o=null, u, m, n=0, L=ls.get(PEND,[])||[]; try{ o=Cl()&&Cl().owner?Cl().owner():B.cloud&&B.cloud.owner&&B.cloud.owner(); }catch(e){} u=o&&!o.del&&o.uid||'';
  if(boot&&!ls.get(PMIG,0)){ if(u&&!o.at){ if(s.id&&s.tuid===undefined){ s.tuid=u; save(s); } if(B.store&&B.store.tripSlot&&!B.store.tripSlot.others().every(function(x){ if(x.s.tuid!==undefined) return true; x.s.tuid=u; try{ localStorage.setItem(x.k,JSON.stringify(x.s)); return true; }catch(e){ return false; } })) return;   /* άνοιξε με συνδεδεμένο άλλον */ m=pendMap(); L.forEach(function(id){ if(!m[id]){ m[id]=u; n++; } }); if(n&&ls.set('alkyon-trip-pendu',m)===false) return; }
    else if(!o&&!Cl()&&L.length){ m=pendMap(); L.forEach(function(id){ if(!m[id]) m[id]='0'; }); if(ls.set('alkyon-trip-pendu',m)===false) return; }   /* '0' = το κινητό δεν είχε ποτέ λογαριασμό: καμία τους δεν έφτασε στον server, άρα καμία επαφή δεν περιμένει */ ls.set(PMIG,1); }
  else { m=pendMap(); L.forEach(function(id){ if(!m[id]&&pendMem[id]){ m[id]=pendMem[id]; n++; } }); if(n) ls.set('alkyon-trip-pendu',m); }   /* σημάδι που δεν είχε χωρέσει */
  if(s.id&&s.tuid===''&&u&&u===cUid()&&(!s.gown||s.gown===u)){ s.tuid=u; save(s); } }
function tripOwner(){ tripBind(); var s=load(), uid=cUid(); if(uid&&s.naU&&s.naU===uid){ delete s.naU; s.noAlert=false; s.synced=false; save(s); pushTrip(); return false; }
  if(!uid||!s.active||tripMine(Object.assign({},s,{sosAt:0}),uid)||s.noAlert) return false; s.noAlert=true; if(s.tuid||s.tuid===undefined) s.naU=s.tuid||'?';   /* '?' = άγνωστου: μένει στην ουρά όταν ξεκινήσει άλλη έξοδος, δεν στέλνεται */
  s.synced=undefined; save(s);
  B.toast(T('Η έξοδος ξεκίνησε με άλλον λογαριασμό: εδώ συνεχίζει μόνο με την υπενθύμιση στο κινητό. Το SOS λειτουργεί.','This trip was started with another account: here it continues with the phone reminder only. SOS still works.'),10000); return true; }
try{ tripBind(true); }catch(e){}   /* πριν αλλάξει ο ιδιοκτήτης του κινητού: παλιές έξοδοι χωρίς σημάδι είναι δικές του */
B.on('store',function(k){ if(k!=='alkyon-sess') return; slotCheck(); setTimeout(endPaint,60); if(!Cl()) return; cGuard(); tripOwner(); setTimeout(pullContact,400); });
setTimeout(function(){ if(Cl()){ cGuard(); tripOwner(); pullContact(); } },3500);
document.addEventListener('visibilitychange',function(){ if(document.hidden||!Cl()) return; var d=load(); if(d.cpend||Date.now()-(cSeen.t||0)>600000) setTimeout(pullContact,1500); if(d.active&&Date.now()-coAt>60000) setTimeout(coCheck,2500); });

/* ---------- συναγερμός άγκυρας ---------- */
function anc(){ var a=ls.get('alkyon-anchor',null); return a&&typeof a.lat==='number'&&typeof a.r==='number'?a:null; }
var over=0, alarmT=null, ac=null, lastAn=0, muted=0, abar=null;
function audio(){ try{ if(!ac){ var A=window.AudioContext||window.webkitAudioContext; if(A) ac=new A(); } if(ac&&ac.state==='suspended') ac.resume(); }catch(e){} }
function beep(){ if(!ac||Date.now()<muted) return; try{ var o=ac.createOscillator(), g=ac.createGain(); o.type='square'; o.frequency.value=(Math.floor(Date.now()/900)%2)?740:988; g.gain.value=.35; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime+.35); }catch(e){} }
function alarm(txt,sub){
  if(!abar){ abar=h('div',{class:'ancalarm',role:'alert'}); document.body.appendChild(abar); }
  abar.replaceChildren(h('div',null,h('b',{text:txt}),h('span',{text:sub||''})),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Σίγαση 2 λεπτά','Mute 2 min'),onclick:function(){ muted=Date.now()+120000; }}),h('button',{class:'btn pri',type:'button',text:T('Τέλος συναγερμού','Stop alarm'),onclick:function(){ silence(); B.anchorOff(); }})));
  abar.hidden=false; if(alarmT) return; alarmT=setInterval(function(){ beep(); if(Date.now()>=muted) vib([350,150,350]); },900); beep();
  try{ if(document.hidden&&'Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker) navigator.serviceWorker.ready.then(function(r){ r.showNotification('⚓ '+txt,{body:sub||'',icon:'../icon-192.png',tag:'alkyon-sea',vibrate:[200,100,200]}); }); }catch(e){}
}
function silence(){ if(alarmT){ clearInterval(alarmT); alarmT=null; } if(abar) abar.hidden=true; over=0; }
function onAnchor(c){ var a=anc(); if(!a) return; lastAn=Date.now(); if(c.accuracy&&c.accuracy>Math.max(30,a.r*0.7)) return;
  var d=dist([a.lat,a.lon],[c.latitude,c.longitude]); a.d=Math.round(d);
  if(d>a.r){ over++; if(over>=2&&B.say) B.say(T('Η άγκυρα σέρνει, ','Anchor dragging, ')+Math.round(d)+T(' μέτρα',' metres'),'anchor','drag',30000); if(over>=2) alarm(T('Η άγκυρα σέρνει!','Anchor dragging!'),T('Απόσταση ','Distance ')+Math.round(d)+' m · '+T('όριο ','limit ')+a.r+' m'); } else { over=0; if(alarmT&&d<a.r*0.85) silence(); }
  B.emit('anchor',a); }
setInterval(function(){ var a=anc(); if(a&&lastAn&&Date.now()-lastAn>120000&&!alarmT) alarm(T('Χάθηκε το GPS','GPS lost'),T('Ο συναγερμός άγκυρας δεν μπορεί να ελέγξει τη θέση.','The anchor alarm cannot check the position.')); },20000);
B.anchor=anc;
B.anchorOn=function(){ audio(); var r=h('input',{type:'number',min:'20',max:'500',step:'5',inputmode:'numeric',value:String(ls.get('alkyon-anr',50))}), sh;
  var go=h('button',{class:'btn pri full',type:'button',text:T('Ενεργοποίηση','Turn on'),onclick:function(){ var rr=Math.max(20,Math.min(500,parseInt(r.value,10)||50)); ls.set('alkyon-anr',rr); sh.close(); audio();
    getPos().then(function(p){ ls.set('alkyon-anchor',{lat:p.lat,lon:p.lon,r:rr,t:Date.now()}); over=0; lastAn=Date.now(); watch(); B.emit('anchor'); B.toast(T('Συναγερμός άγκυρας ενεργός (','Anchor alarm on (')+rr+' m)'); try{ if('Notification' in window&&Notification.permission==='default') Notification.requestPermission(); }catch(e){} },function(){ B.toast(T('Δεν βρέθηκε θέση GPS.','No GPS fix.')); }); }});
  sh=B.sheet({title:T('Συναγερμός άγκυρας','Anchor alarm'),body:h('div',{class:'bform'},h('p',{class:'sub',text:T('Η θέση της άγκυρας σημειώνεται τώρα. Ηχεί αν το σκάφος απομακρυνθεί περισσότερο από την ακτίνα. Η οθόνη μένει αναμμένη.','The anchor position is marked now. It sounds if the boat moves beyond the radius. The screen stays on.')}),h('label',{class:'fld'},h('span',{text:T('Ακτίνα (μέτρα)','Radius (metres)')}),r),go)}); };
B.anchorOff=function(){ ls.set('alkyon-anchor',null); silence(); watch(); B.emit('anchor'); B.toast(T('Ο συναγερμός άγκυρας σταμάτησε.','Anchor alarm off.')); };

/* ---------- MOB ---------- */
/* m-mob-quiet: ώρες των MOB που δεν ακυρώθηκαν, και χωρίς θέση GPS (το contrib.js δεν ρωτά τίποτα πάνω τους) */
function mobAt(t,add){ var a=ls.get('alkyon-mobat',null); a=(Array.isArray(a)?a:[]).filter(function(x){ return x!==t; }); if(add) a.push(t); ls.set('alkyon-mobat',a.slice(-10)); }
B.mobs=function(){ var m=ls.get('alkyon-mob',[]); return Array.isArray(m)?m:[]; };
/* r-sos (15/12/2026): μετά το σημάδι, το ίδιο φύλλο βοήθειας με το SOS (VHF 16 / DSC, θέση MOB με μεγάλα γράμματα, αριθμός της χώρας, «Πήγαινε στο σημείο») */
/* m-topcard-trip (16/12/2026): το MOB ενεργοποιείται ΑΜΕΣΑ με ένα πάτημα (όχι κράτημα, όχι «σίγουρα;»), φανερή επιβεβαίωση
   και μεγάλο «Ακύρωση» για 10″ (σβήνει το σημάδι και κλείνει το φύλλο βοήθειας). */
/* m-map-tripui Α: το MOB πατιέται και με δεύτερο δάχτυλο (ενώ κρατάς το ψάρι): down + up του ίδιου δαχτύλου μέσα στο κουμπί = μία κλήση. Το click της ΙΔΙΑΣ χειρονομίας αγνοείται·
   σκέτο click (TalkBack, πληκτρολόγιο) καλεί κανονικά. */
/* ---------- m-troll-mob (26/12/2026, ⚠ ασφάλεια): MOB μέσα στη συρτή βυθού ----------
   Όσο ψάχνεις τον άνθρωπο («αναζήτηση»): η οθόνη συρτής κρύβεται και δεν μιλά (troll.js), γραμμή / απόσταση / πορεία βγαίνουν χωρίς «Πήγαινε», στόχος μένει το ΠΡΩΤΟ MOB,
   και τελειώνει μόνο με «Τέλος αναζήτησης» ή «Ακύρωση», ποτέ με χρονόμετρο. alkyon-trmob = {ids:[ώρες των MOB],trip,prev:προορισμός πριν,rig}. Κρατιέται σε επανεκκίνηση, όχι σε άλλη έξοδο. */
function mobS(){ var s=ls.get('alkyon-trmob',null), tr=load(); if(!s||!Array.isArray(s.ids)||!s.ids.length) return null; return s.trip&&tr.active&&tr.id===s.trip?s:null; }
B.mobSearch=mobS;
function mobN(t){ var s=mobS(), i=s?s.ids.indexOf(t):-1; return 'MOB'+(i>=0&&s.ids.length>1?' '+(i+1):''); }
B.mobName=mobN;
/* γραμμή προς το MOB χωρίς μήνυμα και χωρίς να κλείσει το φύλλο βοήθειας */
function mobNav(t){ var m=B.mobs().filter(function(x){ return x.t===t; })[0]; if(!m||!B.goTo) return false; if(location.hash!=='#map') location.hash='#map'; B.goTo(m.lat,m.lon,mobN(t)+' · '+hm(t),t,true); return true; }
function mobBegin(t0){ var s=mobS(), tr=load(), K=B.troll, kc=K&&K.cfg?K.cfg():ls.get('alkyon-troll',null)||{} /* το troll.js φορτώνει αργότερα */, on=K&&K.on?!!(K.on()&&kc.mode==='bottom'):!!(kc.on&&kc.mode==='bottom');
  if(K&&K.sim&&K.sim.on&&K.sim.on()){ B.emit('mobon',{t0:t0}); return null; } /* δοκιμή συρτής: σταματά αμέσως, ψεύτικη βάρκα και αληθινό MOB δεν πάνε μαζί */
  if(!s){ if(!on||!tr.active||!tr.id) return null; var d=ls.get('alkyon-direct',null), dp=kc.dep; s={ids:[],trip:tr.id,prev:d&&!d.mob?d:null,rig:dp&&dp.st||''}; }
  s.ids.push(t0); ls.set('alkyon-trmob',s); try{ if(B.closeSheet) B.closeSheet(); if(B.bigTrip&&B.bigTrip.close) B.bigTrip.close(); }catch(e){} if(location.hash!=='#map') location.hash='#map'; B.emit('mobon',{t0:t0}); mobUI(); return s; }
function mobEnd(){ var s=ls.get('alkyon-trmob',null), d=ls.get('alkyon-direct',null); try{ if(s&&Array.isArray(s.ids)) s.ids.forEach(function(t){ mobAt(t,false); }); }catch(e){} ls.set('alkyon-trmob',null); if(!d||d.mob){ if(s&&s.prev&&B.goTo) B.goTo(s.prev.lat,s.prev.lon,s.prev.name,null,true); else if(d&&B.goClear) B.goClear(); } B.emit('moboff',{t0:s&&s.ids&&s.ids[0]}); mobUI(); }
/* κάτω στον χάρτη, μακριά από το MOB και την «Ακύρωση»: αρματωσιά, βοήθεια, τέλος */
var mobBox=null, mobBoxT=0; B.mobRig=function(){ var s=mobS(); return s?rigTxt(s):''; };
function rigTxt(s){ var K=B.troll, dp=K&&K.on&&K.on()&&K.cfg?K.cfg().dep:null; if(!(K&&K.on&&K.on())) return ''; return dp&&(dp.st==='set'||dp.st==='drop')?T('⚠ Αρματωσιά έξω · πρόσεχε προπέλα και αγκίστρια','⚠ Rig is out · mind the propeller and hooks'):T('⚠ Έλεγξε αρματωσιά · προπέλα και αγκίστρια','⚠ Check the rig · propeller and hooks'); }
function mobUI(){ var s=mobS(), show=!!s; if(document.body.classList.contains('mobsearch')!==show){ document.body.classList.toggle('mobsearch',show); setTimeout(function(){ if(B.colPos) B.colPos(); endPaint(); },30); } if(!show){ if(mobBox){ mobBox.remove(); mobBox=null; } clearInterval(mobBoxT); mobBoxT=0; return; }
  if(!mobBox||!mobBox.isConnected){ var w=h('b',{class:'mewarn'}), u=h('span',{class:'meunk'});
    mobBox=h('div',{class:'mobend',role:'region','aria-label':T('Αναζήτηση MOB','MOB search')},w,u,h('div',{class:'merow'},h('button',{type:'button',class:'mehelp',text:T('VHF 16 / 112','VHF 16 / 112'),onclick:mobHelp}),h('button',{type:'button',class:'meend',text:T('Τέλος αναζήτησης','End search'),onclick:mobAsk})));
    mobBox._w=w; mobBox._u=u; document.body.append(mobBox); }
  var wt=rigTxt(s), t=s.ids[0], has=B.mobs().some(function(m){ return m.t===t; }), sec=Math.max(0,Math.round((Date.now()-t)/1000)), ut=has?'':mobN(t)+' · '+hm(t)+T(' · άγνωστη θέση · πριν ',' · unknown position · ')+Math.floor(sec/60)+':'+B.pad(sec%60)+T('',' ago');
  if(mobBox._w.textContent!==wt) mobBox._w.textContent=wt; mobBox._w.hidden=!wt; if(mobBox._u.textContent!==ut) mobBox._u.textContent=ut; mobBox._u.hidden=!ut; document.documentElement.style.setProperty('--mobeh',mobBox.offsetHeight+'px');
  if(!mobBoxT) mobBoxT=setInterval(mobUI,1000); }
function mobHelp(){ var s=mobS(); if(!s) return; var d=ls.get('alkyon-direct',null), t=d&&d.mob&&s.ids.indexOf(d.mob)>=0?d.mob:s.ids[0], m=B.mobs().filter(function(x){ return x.t===t; })[0]; if(B.sosNear&&B.sosNear.helpSheet) B.sosNear.helpSheet(m?{lat:m.lat,lon:m.lon,t:t-(m.age||0)*1000}:null,null,{kind:'mob'}); }
function mobAsk(){ var s=mobS(); if(!s||!B.ask) return; var n=s.ids.length, k=s.ids.join(), names=s.ids.map(function(x,i){ return 'MOB '+(i+1); }).join(', ');
  B.ask((n>1?T('Τέλος αναζήτησης για ','End the search for ')+names+T(';','?'):T('Τέλος αναζήτησης MOB;','End the MOB search?'))+' '+T('Το σημάδι μένει στον χάρτη.','The mark stays on the map.'),[T('Τέλος αναζήτησης','End search'),T('Συνέχισε την αναζήτηση','Keep searching')],true).then(function(y){ if(!y) return; var q=mobS(); if(!q||q.ids.join()!==k) return; /* ήρθε νέο MOB στο μεταξύ */
    rigAsk(mobEnd); }); }
/* η συρτή ξαναμιλά μόνο αφού πεις πού είναι η αρματωσιά· χωρίς απάντηση μετρά ότι είναι ακόμη κάτω */
function rigAsk(end){ var K=B.troll, dp=K&&K.on&&K.on()&&K.cfg?K.cfg().dep:null, s0=mobS(), k=s0?s0.ids.join():''; if(!dp||!K.brought){ if(end) end(); return; } setTimeout(function(){ if((mobS()?mobS().ids.join():'')!==k) return; B.ask(T('Η αρματωσιά είναι ακόμη κάτω;','Is the rig still down?'),[T('Όχι, τη μάζεψα','No, I brought it in'),T('Ναι, είναι κάτω','Yes, it is down')],false).then(function(y){ if((mobS()?mobS().ids.join():'')!==k) return; /* ήρθε νέο MOB */ if(y) K.brought(); if(end) end(); }); },450); }
B.on('trip',function(){ setTimeout(mobUI,0); }); setTimeout(mobUI,1200);
B.mobTap=function(btn,fn){ if(!btn) return btn; var pid=null, eat=0;
  function inside(e){ var r=btn.getBoundingClientRect(); return e.clientX>=r.left-6&&e.clientX<=r.right+6&&e.clientY>=r.top-6&&e.clientY<=r.bottom+6; }
  /* το click της αφής θα έπεφτε στο φύλλο βοήθειας (VHF / 112) που μόλις άνοιξε κάτω από το δάχτυλο και θα το έκλεινε (έλεγχος agent, P0): preventDefault στο touchend,
     και για 700 ms κανένα click ΑΥΤΗΣ της χειρονομίας δεν φτάνει πουθενά· νέο άγγιγμα περνά αμέσως */
  function shield(){ var off=function(){ clearTimeout(tm); document.removeEventListener('click',eatC,true); document.removeEventListener('pointerdown',off,true); }, eatC=function(e){ if(e.detail>0){ e.preventDefault(); e.stopImmediatePropagation(); } off(); }, tm=setTimeout(off,700); document.addEventListener('click',eatC,true); document.addEventListener('pointerdown',off,true); }
  btn.addEventListener('pointerdown',function(e){ eat=0; if(e.button>0) return; pid=e.pointerId; });
  btn.addEventListener('pointerup',function(e){ if(e.pointerId!==pid) return; pid=null; if(!inside(e)) return; eat=Date.now(); shield(); fn(e); });
  btn.addEventListener('pointercancel',function(e){ if(e.pointerId===pid) pid=null; });
  btn.addEventListener('touchend',function(e){ if(eat&&Date.now()-eat<700&&e.cancelable) e.preventDefault(); },{passive:false});
  btn.addEventListener('click',function(e){ var same=eat&&Date.now()-eat<700&&e.detail>0; eat=0; if(!same) fn(e); }); return btn; };
function mobOk(t,pos){ [].forEach.call(document.querySelectorAll(mobS()?'.mobok':'.mobok,.mobundo'),function(x){ x.remove(); }); /* στην αναζήτηση η «Επαναφορά» του προηγούμενου μένει ως τα 60″ */ var left=10, nm=mobN(t), bar=h('div',{class:'mobok',role:'alert'}), pq=h('small',{class:'mobpos',style:'display:block;font:700 13px/1.3 var(--font);opacity:.95',text:pos||''}), txt=h('b',{},nm+T(' σημειώθηκε ',' marked ')+hm(t)+' ✓',pq,h('small',{style:'display:block;font:700 12px/1.3 var(--font);opacity:.95',text:T('Το σημάδι μπήκε στον χάρτη. Δεν στάλθηκε μήνυμα σε κανέναν — κάλεσε ή στείλε από το φύλλο.','The mark is on the map. No message was sent to anyone — call or send from the sheet.')})), cancel=h('button',{type:'button','aria-label':T('Ακύρωση του MOB (λάθος πάτημα)','Cancel the MOB (wrong tap)'),text:T('Ακύρωση','Cancel')+(nm!=='MOB'?' '+nm:'')+' (10)'}); var PN=function(){ return window.performance&&performance.now?performance.now():Date.now(); }, t00=PN(), HOLD=B._mobHold!=null?B._mobHold:3000; /* m-troll-mob: τα πρώτα 3″ η «Ακύρωση» δεν πατιέται: δεύτερο πάτημα πανικού ή βρεγμένο χέρι δεν σβήνει το σημάδι */ if(HOLD){ cancel.setAttribute('aria-disabled','true'); setTimeout(function(){ cancel.removeAttribute('aria-disabled'); },HOLD); }
  var iv=setInterval(function(){ left--; if(left<=0||!bar.isConnected){ clearInterval(iv); bar.remove(); return; } cancel.textContent=T('Ακύρωση','Cancel')+(nm!=='MOB'?' '+nm:'')+' ('+left+')'; },1000);
  /* m-trip-mob-gps (⚠ ασφάλεια, brief §3Δ): δεύτερη ερώτηση. Το «Όχι» πέφτει ακριβώς εκεί που ήταν η «Ακύρωση», το «Ναι» αλλού· αν δεν απαντήσεις, το σημάδι μένει */
  function ask(){ if(bar._ask) return; bar._ask=1; left=Math.max(left,8); own=false; var no=h('button',{type:'button',class:'mobno',text:T('Όχι','No')}), yes=h('button',{type:'button',class:'mobyes',text:T('Ναι, σβήσε','Yes, delete')}), q=h('b',{class:'mobq',text:T('Σβήνω το σημάδι;','Delete the mark?')});
    function back(){ bar._ask=0; bar.classList.remove('ask'); [no,yes,q].forEach(function(x){ x.remove(); }); cancel.style.visibility=''; txt.hidden=false; } no.addEventListener('click',back); yes.addEventListener('click',function(){ bar._yes=true; cancel.click(); });
    var r0=cancel.getBoundingClientRect(), rb=bar.getBoundingClientRect(), th=txt.offsetHeight; bar.classList.add('ask'); q.style.minHeight=th+'px'; txt.after(q); txt.hidden=true; cancel.style.visibility='hidden'; bar.append(yes,no); no.style.cssText='position:absolute;margin:0;left:'+(r0.left-rb.left-bar.clientLeft)+'px;top:'+(r0.top-rb.top-bar.clientTop)+'px;width:'+r0.width+'px;height:'+r0.height+'px'; try{ no.focus({preventScroll:true}); }catch(e){} }
  var own=false; cancel.addEventListener('pointerdown',function(){ own=true; }); /* μόνο πάτημα που ξεκίνησε πάνω της· το σήκωμα του δαχτύλου από το MOB δεν ακυρώνει */
  cancel.addEventListener('click',function(e){ if(!own&&e.detail>0) return; if(PN()-t00<HOLD){ own=false; return; } if(!bar._yes&&B.tripCard&&B.tripCard.want()){ ask(); return; } var rec=B.mobs().filter(function(x){ return x.t===t; })[0]||null, sr=mobS(), was=!!(sr&&sr.ids.indexOf(t)>=0), nm0=mobN(t), keep=was?Object.assign({},sr,{ids:sr.ids.slice()}):null, dN=ls.get('alkyon-direct',null); mobLast=0; bar._nv=!!(dN&&dN.mob===t); bar._cx=true; clearInterval(iv); bar.remove(); B.mobDel(t); try{ var sh=document.querySelector('.sheet.on'); if(sh&&/MOB/.test(sh.textContent)&&B.closeSheet) B.closeSheet(); }catch(e){} mobUndo(t,rec,keep,bar,nm0); });
  try{ var mE=[].filter.call(document.querySelectorAll('.sxmob,.ckmob,.seabar .mobbtn'),function(x){ var q=x.getBoundingClientRect(); return !x.hidden&&q.width>0&&q.height>0; })[0], mR=mE&&mE.getBoundingClientRect(); if(mR?mR.left+mR.width/2<innerWidth/2:document.body.classList.contains('lefty')) bar.classList.add('cr'); }catch(e){}
  bar.append(txt,cancel); document.body.append(bar); try{ cancel.focus(); }catch(e){} bar._pos=function(x){ pq.textContent=x; };
  /* m-mob-clear (βίντεο Dinos 26/12 11:26): μετά το «Πήγαινε στο σημείο MOB» η κάρτα μικραίνει και κάθεται ΚΑΤΩ από την πλοήγηση: απόσταση και κατεύθυνση προς τον άνθρωπο φαίνονται αμέσως, η «Ακύρωση» μένει ως το τέλος των 10″ */
  bar._go=function(q){ if(!bar.isConnected) return; bar.classList.add('mini'); txt.textContent=nm+' '+hm(t); if(q) txt.append(h('small',{style:'display:block;font:700 12px/1.3 var(--font)',text:q?T('Η εφαρμογή δεν κάλεσε βοήθεια','The app has not called for help'):T('Δεν ειδοποιήθηκε κανείς','No one has been notified')})); (function place(){ if(!bar.isConnected) return; var y=0; [].forEach.call(document.querySelectorAll('.wxtop,.mcpanel,.dtbar'),function(x){ var q=x.getBoundingClientRect(); if(q.height>0&&q.width>0&&q.top<innerHeight/2&&getComputedStyle(x).visibility!=='hidden') y=Math.max(y,q.bottom); });
      bar.style.top=y?Math.round(Math.min(y+8,innerHeight-bar.offsetHeight-90))+'px':''; setTimeout(place,200); })(); };
  return bar; }
B.mobOk=mobOk;
/* m-troll-mob: 60″ μετά την «Ακύρωση», «Επαναφορά» με την ΑΡΧΙΚΗ θέση και ώρα (και την αναζήτηση, αν υπήρχε) */
function mobUndo(t,rec,keep,bar,nm0){ var n=60, b=h('button',{type:'button',text:T('Επαναφορά ','Restore ')+(nm0||'MOB')+' (60)'}), el=h('div',{class:'mobundo',role:'status'},h('b',{text:T('Το '+(nm0||'MOB')+' ακυρώθηκε',(nm0||'MOB')+' cancelled')+(mobS()?T(' · η αναζήτηση για το πρώτο συνεχίζει',' · the search for the first one continues'):'')}),b);
  var iv=setInterval(function(){ if(--n<=0||!el.isConnected){ clearInterval(iv); el.remove(); return; } b.textContent=T('Επαναφορά ','Restore ')+(nm0||'MOB')+' ('+n+')'; },1000);
  b.addEventListener('click',function(){ clearInterval(iv); el.remove(); try{ if(keep&&B.closeSheet) B.closeSheet(); }catch(e){} if(rec){ var m=B.mobs().filter(function(x){ return x.t!==t; }); m.push(rec); m.sort(function(a,c){ return a.t-c.t; }); ls.set('alkyon-mob',m.slice(-10)); }
    bar._cx=false; /* αν η θέση δεν είχε έρθει ακόμη, μπορεί να έρθει */ var tr=load();
    if(keep&&tr.active&&tr.id===keep.trip){ var s=mobS()||keep; if(s.ids.indexOf(t)<0) s.ids.push(t); s.ids.sort(function(a,c){ return a-c; }); ls.set('alkyon-trmob',s); B.emit('mobon',{t0:t}); mobUI(); if(!mobNav(s.ids[0])){ var d8=ls.get('alkyon-direct',null); if(d8&&!d8.mob&&B.goClear) B.goClear(); } }
    else if(!keep&&rec&&bar._nv&&!ls.get('alkyon-direct',null)) mobNav(t); /* πήγαινες ήδη προς αυτό: γυρίζουν και απόσταση / πορεία */
    try{ mobAt(t,true); }catch(e){} B.emit('mob',rec||undefined); if(bar._late){ var lt=bar._late; bar._late=null; lt(); } var ok9=B.mobs().some(function(x){ return x.t===t; }); B.toast(T('Το MOB επανήλθε · ','MOB restored · ')+hm(t)+(ok9?'':T(' · άγνωστη θέση',' · unknown position')),4000); });
  document.body.append(el); }
/* m-safety-ui (17/12/2026): το MOB σημειώνεται ΑΜΕΣΩΣ με την τελευταία γνωστή θέση (σημάδι, δόνηση, μπάρα «Ακύρωση»), με την ηλικία της θέσης.
   Μετά ζητά φρέσκια θέση (έως 10″ παλιά, timeout 15″)· όταν έρθει, το σημάδι μετακινείται εκεί. Πριν περίμενε το GPS (έως 15″) χωρίς καμία ένδειξη
   και μπορούσε να κρατήσει θέση 60″ (≈185 m στους 6 κόμβους). Το φύλλο VHF 16 / 112 ανοίγει αμέσως αν η θέση είναι ≤ 60″, αλλιώς με τη φρέσκια (ή χωρίς θέση). */
/* m-mob-clear: τι ξέρουμε για το σημάδι, δίπλα στην πλοήγηση και μετά τα 10″: late = η θέση ήρθε τόσα δευτ. ΜΕΤΑ το πάτημα (το σκάφος είχε προχωρήσει), age = ήταν τόσο παλιά ΠΡΙΝ */
function lateTxt(sec){ return sec<=1?T('θέση τη στιγμή του MOB','position at the MOB moment'):T('θέση ','position ')+sec+T('″ μετά το πάτημα','″ after the tap'); }
B.mobNote=function(t){ var m=B.mobs().filter(function(x){ return x.t===t; })[0], D=T('Το σημάδι δεν κινείται· ο άνθρωπος παρασύρεται.','The mark does not move; the person drifts.'); if(!m) return D;
  function u(s){ return s<120?s+'″':Math.round(s/60)+'′'; }
  return (m.late>=3?T('⚠ Θέση ','⚠ Position ')+u(m.late)+T(' μετά το πάτημα: ο άνθρωπος μπορεί να είναι πιο πίσω. ',' after the tap: the person may be further back. '):m.age>=10?T('⚠ Θέση ','⚠ Position ')+u(m.age)+T(' πριν από το πάτημα: μπορεί να μην είναι εδώ. ',' before the tap: they may not be here. '):'')+D; };
function ageTxt(sec){ return sec<=1?T('θέση τη στιγμή του MOB','position at the MOB moment'):sec<120?T('θέση πριν ','position ')+sec+T('″','″ ago'):T('θέση πριν ','position ')+Math.round(sec/60)+T('′','′ ago'); }
var mobLast=0;
B.mob=function(){ var tN=Date.now(), bk=document.querySelector('.mobok'), hold=B._mobHold!=null?B._mobHold:3000; if(bk&&tN-mobLast<hold&&tN>=mobLast){ bk.classList.add('again'); var bq=bk.querySelector('.mobpos'); if(bq&&!bk._ag){ bk._ag=1; bk.insertBefore(h('span',{class:'mobag',text:T('Ήδη σημειώθηκε','Already marked')}),bk.firstChild); setTimeout(function(){ var a=bk.querySelector('.mobag'); if(a) a.remove(); bk._ag=0; },1500); } return; } mobLast=tN; /* m-troll-mob: ίδιο πάτημα πανικού ως 3″ = ένα σημάδι */
  if(B.toastClear) B.toastClear(); vib([200,100,200]); var t0=Date.now(), p0=null, sheetDone=false, sea=null, away=false; try{ away=document.documentElement.getAttribute('data-view')!=='map'; }catch(e){} try{ mobAt(t0,true); }catch(e){} /* m-mob-quiet: και χωρίς θέση GPS ξέρουμε ότι υπάρχει MOB (contrib.js) */ try{ sea=mobBegin(t0); }catch(e){} /* σφάλμα της συρτής δεν εμποδίζει ποτέ το σημάδι */
  try{ if(fixP) p0={lat:fixP.lat,lon:fixP.lon,t:fixP.t}; else { var lp=ls.get('alkyon-v4-pos',null); if(lp&&typeof lp.lat==='number') p0={lat:lp.lat,lon:lp.lon,t:+lp.t||0}; } }catch(e){}
  var age0=p0&&p0.t?Math.max(0,Math.round((t0-p0.t)/1000)):null;
  if(p0){ var m=B.mobs(); m.push({lat:p0.lat,lon:p0.lon,t:t0,age:age0}); ls.set('alkyon-mob',m.slice(-10)); B.emit('mob',m[m.length-1]); if(sea) try{ var d6=ls.get('alkyon-direct',null); if(sea.ids[0]===t0||!(d6&&d6.mob)) mobNav(t0); }catch(e){} }
  else if(sea){ try{ var d7=ls.get('alkyon-direct',null); if(d7&&!d7.mob&&B.goClear) B.goClear(); }catch(e){} } /* χωρίς θέση: το λιμάνι δεν μένει στη θέση του ανθρώπου */
  var bar=mobOk(t0,p0?ageTxt(age0)+T(' · ψάχνω πιο φρέσκια…',' · getting a fresher one…'):T('Ψάχνω θέση GPS…','Getting a GPS position…'));
  function sheet(p,note){ if(sheetDone) return; if(sea&&away){ /* από άλλη σελίδα: η αλλαγή σελίδας κλείνει ό,τι φύλλο βρει, άρα η βοήθεια ανοίγει αφού φτάσουμε στον Χάρτη */ away=false; setTimeout(function(){ if(!(bar&&bar._cx)) sheet(p,note); },450); return; } sheetDone=true; try{ if(B.sosNear&&B.sosNear.helpSheet) B.sosNear.helpSheet(p,note||null,p?{kind:'mob',go:B.goTo?function(){ if(bar&&bar._go) bar._go(); if(location.hash!=='#map') location.hash='#map'; setTimeout(function(){ if(bar&&bar._cx) return; /* ακυρώθηκε στο μεταξύ */ var q=B.mobs().filter(function(x){ return x.t===t0; })[0]||p; B.goTo(q.lat,q.lon,'MOB · '+hm(t0),t0); },400); }:null}:{kind:'mob'}); }catch(e){} }
  if(sea&&bar&&bar._go) bar._go(true); /* m-troll-mob: απόσταση και πορεία φαίνονται αμέσως, η «Ακύρωση» μένει από κάτω */
  if(p0&&age0!=null&&age0<=60) sheet(p0);
  function fresh(p){ var ft=+p.timestamp||Date.now(); fixP={lat:p.coords.latitude,lon:p.coords.longitude,t:ft}; try{ ls.set('alkyon-v4-pos',{lat:+fixP.lat.toFixed(5),lon:+fixP.lon.toFixed(5),t:fixP.t}); }catch(e){}
    if(bar&&bar._cx){ bar._late=function(){ fresh(p); }; return; } /* η «Επαναφορά» τη χρειάζεται */ /* m-mob-clear: ακυρώθηκε πριν έρθει η θέση. Μόνο η «Ακύρωση» μετρά· η κάρτα φεύγει μόνη της στα 10″ ενώ το GPS έχει ως 15″, και τότε το σημάδι χανόταν */
    /* ChatGPT P0: το σημάδι είναι η θέση τη στιγμή του MOB· κρατά όποια θέση είναι πιο κοντά χρονικά στο πάτημα (όχι όπου πήγε μετά το σκάφος) */
    if(p0&&p0.t&&Math.abs(p0.t-t0)<=Math.abs(ft-t0)){ if(bar&&bar._pos) bar._pos(ageTxt(age0)+' ✓'); sheet(p0); return; }
    var acc=p.coords&&p.coords.accuracy>0?Math.round(p.coords.accuracy):null;
    var m=B.mobs(), x=m.filter(function(q){ return q.t===t0; })[0], late=Math.max(0,Math.round((ft-t0)/1000)), ago=Math.max(0,Math.round((t0-ft)/1000));
    if(!x&&p0) return; /* το σημάδι υπήρχε και το έσβησε ο χρήστης («Διαγραφή»): δεν ξαναγυρίζει */
    if(x){ x.lat=fixP.lat; x.lon=fixP.lon; x.age=ago; x.late=late; ls.set('alkyon-mob',m.slice(-10)); B.emit('mob',x); if(B.goMob) B.goMob(x); /* η πλοήγηση ακολουθεί το σημάδι */ }
    else { m.push({lat:fixP.lat,lon:fixP.lon,t:t0,age:ago,late:late}); ls.set('alkyon-mob',m.slice(-10)); B.emit('mob',m[m.length-1]); var s9=mobS(); if(s9&&s9.ids[0]===t0) try{ mobNav(t0); mobUI(); }catch(e){} }
    if(bar&&bar._pos) bar._pos((ago>1?ageTxt(ago):lateTxt(late))+(acc?' · ±'+acc+' m':'')+' ✓'); sheet(fixP); }
  function none(){ if(bar&&bar._cx) return; if(bar&&bar._pos) bar._pos(p0?ageTxt(Math.round((Date.now()-p0.t)/1000)):T('Δεν βρέθηκε θέση GPS.','No GPS fix.'));
    if(p0) sheet(p0,T('Η θέση είναι πριν ','The position is from ')+Math.max(1,Math.round((Date.now()-p0.t)/60000))+T('′· το σκάφος μπορεί να έχει μετακινηθεί.','′ ago; the boat may have moved.'));
    else { B.toast(T('Δεν βρέθηκε θέση GPS.','No GPS fix.')); sheet(null,T('Δεν βρέθηκε θέση GPS. Δώσε όσο πιο ακριβή περιγραφή μπορείς.','No GPS fix. Give as exact a description as you can.')); } }
  if(age0!=null&&age0<=10){ if(bar&&bar._pos) bar._pos(ageTxt(age0)+' ✓'); return; }
  if(!navigator.geolocation){ none(); return; }
  try{ navigator.geolocation.getCurrentPosition(fresh,none,{enableHighAccuracy:true,timeout:15000,maximumAge:10000}); }catch(e){ none(); } };
/* m-mob-clear: μαζί με το σημάδι φεύγει και η πλοήγηση, ΜΟΝΟ όταν ο προορισμός είναι αυτό το MOB (άλλο MOB ή άλλο σημείο μένει) */
/* ρητό τέλος του περιστατικού: τα σημάδια μένουν στον χάρτη, η αναζήτηση και η πλοήγηση προς MOB κλείνουν */
B.mobOver=function(){ var e=Math.max.apply(null,[Date.now()].concat(ls.get('alkyon-mobat',null)||[])), d; if(ls.set('alkyon-mobend',e)===false){ B.toast(T('⚠ Το τέλος δεν αποθηκεύτηκε. Το MOB μένει ενεργό. Ελευθέρωσε χώρο και δοκίμασε ξανά.','⚠ The end was not saved. MOB stays active. Free up space and try again.'),9000); return false; }   /* πρώτα γράφεται το τέλος· αν δεν γραφτεί, δεν αλλάζει τίποτα */
  if(mobS()) mobEnd(); d=ls.get('alkyon-direct',null); if(d&&d.mob&&B.goClear) B.goClear(); B.emit('mob'); return true; };   /* το alkyon-mobat μένει: το διαβάζει και η συνεισφορά (contrib.js), ώστε έξοδος με MOB να μη στέλνεται ποτέ */
B.mobDel=function(t){ try{ mobAt(t,false); }catch(e){} ls.set('alkyon-mob',B.mobs().filter(function(x){ return x.t!==t; })); var d=ls.get('alkyon-direct',null); if(d&&d.mob===t){ if(B.goClear) B.goClear(); else ls.set('alkyon-direct',null); } B.emit('mob');
  /* m-troll-mob: έσβησε ο στόχος και μένει άλλο MOB → γίνεται αμέσως στόχος· τελευταίο → τέλος αναζήτησης */
  var s=mobS(); if(s&&s.ids.indexOf(t)>=0){ var first=s.ids[0]===t; s.ids=s.ids.filter(function(x){ return x!==t; }); if(!s.ids.length){ ls.set('alkyon-trmob',null); if(s.prev&&(!d||d.mob===t)&&B.goTo) B.goTo(s.prev.lat,s.prev.lon,s.prev.name,null,true); B.emit('moboff',{t0:t}); mobUI(); if(!document.querySelector('.mobok')) rigAsk(); } else { ls.set('alkyon-trmob',s); if(first||(d&&d.mob===t)) mobNav(s.ids[0]); mobUI(); } } };

/* εκκίνηση: αν υπάρχει ενεργή έξοδος ή άγκυρα, συνεχίζει */
slotCheck();
if(load().active){ startTimer(); (function(){ var s0=load(); if(!s0.hbk){ s0.hbk=hexKey(); save(s0); } })(); setTimeout(function(){ mergeQ(); trackPos().then(function(){ nativeStart(load()); }); },2000); }
/* 1.14.95: χωρίς ενεργή έξοδο δεν πρέπει να τρέχει υπηρεσία καταγραφής (π.χ. το «Τέλος εξόδου» δεν έφτασε σε αυτήν):
   κλείνει στο άνοιγμα της εφαρμογής. Ελέγχει ξανά την κατάσταση τη στιγμή που τρέχει, για να μην κλείσει έξοδο που μόλις ξεκίνησε. */
else setTimeout(function(){ if(!load().active) nativeStop(); },2000);
if(anc()) lastAn=Date.now();
setTimeout(function(){ watch(); paintBar(); },300);
setInterval(function(){ slotCheck(); recResume(); if(load().active) watch(); },10000); setTimeout(recResume,2500);
})();
