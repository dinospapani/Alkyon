/* Alkyon 4 · Ρολόι: Garmin (v31z552), Apple Watch και Wear OS (Samsung Galaxy Watch, Pixel Watch).
   - Apple Watch / Wear OS: ίδιος κωδικός· μέσα στην εφαρμογή του κινητού στέλνεται μόνος του στο ρολόι (AKN.watch, native.js),
     αλλιώς γράφεται στο ρολόι (Μενού › Ρυθμίσεις › Γράψε τον κωδικό).
   - Προφίλ › Ρολόι Garmin: φτιάχνει κωδικό σύνδεσης (πίνακας watch_links, βλ. watch-link.sql). Τον γράφεις στο Garmin Connect ›
     Alkyon › Ρυθμίσεις, και από εκεί το ρολόι στέλνει τα ψάρια στο Ημερολόγιό σου (συνάρτηση «watch»).
   - Τα ψάρια από το ρολόι (src:'watch') έρχονται με τον συγχρονισμό· εδώ μπαίνουν στην έξοδο που έτρεχε εκείνη την ώρα
     και παίρνουν τις συνθήκες της ώρας (όπως τα ψάρια από το κουμπί του χάρτη). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, K='alkyon-v4-watch';
function C(){ return B.cloud&&B.cloud.session&&B.cloud.session()?B.cloud:null; }
function S(){ return B.store; }
/* m-watch-acct (24/12/2026, Μ10.06, Dinos «Ναι» 06:38): ο κωδικός δένεται με λογαριασμό. Πριν το κινητό κρατούσε ΕΝΑΝ κωδικό χωρίς λογαριασμό και,
   όταν έμπαινε άλλος λογαριασμός, τον ξανάστελνε στο ρολόι: τα ψάρια πήγαιναν στον παλιό λογαριασμό χωρίς ένδειξη.
   - KM {by:{uid:{code,at}}, last:uid που έστειλε τελευταίος κωδικό στο ρολόι, asked:{uid:ώρα}}. Το K μένει ΜΟΝΟ ως η παλιά εγγραφή {code,at} (χωρίς uid).
   - own(): κωδικός ΜΟΝΟ του συνδεδεμένου λογαριασμού. Όλες οι αναγνώσεις (και της οθόνης) περνούν από εδώ.
   - Παλιά εγγραφή χωρίς uid: «check» ώσπου ο server να πει αν είναι δική μου. «Όχι δική μου» μόνο με 200 και άδεια λίστα / άλλο user_id· κάθε σφάλμα = άγνωστο.
   - Ξένος κωδικός δεν σβήνεται ποτέ από εδώ, ούτε τοπικά ούτε στον server. */
var KM='alkyon-v4-watch-u';
function uidNow(){ var cl=C(), s=cl&&cl.session(); return s&&s.uid?String(s.uid):''; }
function M(){ var m=ls.get(KM,null); if(!m||typeof m!=='object') m={}; if(!m.by||typeof m.by!=='object') m.by={}; if(!m.asked||typeof m.asked!=='object') m.asked={}; return m; }
function leg(){ var o=ls.get(K,null); return o&&o.code?o:null; }
function own(){ var u=uidNow(); if(!u) return null; var m=M(), e=m.by[u]; if(e&&e.code) return e;
  var o=leg(); if(o&&o.uid&&String(o.uid)===u){ m.by[u]={code:o.code,at:o.at||Date.now()}; if(!m.last) m.last=u; ls.set(KM,m); ls.set(K,null); return m.by[u]; }
  return null; }
function setOwn(u,e){ if(!u) return; var m=M(); if(e) m.by[u]=e; else delete m.by[u]; ls.set(KM,m); }
/* 'out' χωρίς λογαριασμό · 'own' δικός μου κωδικός · 'check' παλιά εγγραφή που δεν ελέγχθηκε ακόμη · 'none' κανένας δικός μου */
function wstate(){ var u=uidNow(); if(!u) return 'out'; if(own()) return 'own'; var o=leg(); return o&&!o.uid&&!(o.no&&o.no[u])?'check':'none'; }
function foreign(){ var u=uidNow(), m=M(), k; for(k in m.by) if(k!==u&&m.by[k]&&m.by[k].code) return true; var o=leg(); return !!(o&&(o.uid?String(o.uid)!==u:!!(o.no&&o.no[u]))); }
/* το ρολόι αυτού του κινητού πήρε τελευταία κωδικό από άλλον λογαριασμό (ή υπάρχει ξένος κωδικός και δεν ξέρουμε): πριν σταλεί ο δικός μου θέλει επιβεβαίωση */
function needTake(){ var u=uidNow(), m=M(); return !!u&&(m.last?m.last!==u:foreign()); }
function took(u){ if(!u||uidNow()!==u) return; var m=M(); if(m.last!==u){ m.last=u; ls.set(KM,m); } }
function changed(){ try{ if(B.emit) B.emit('store',K); }catch(e){} }
var chkBusy=null, chkU='', chkT=0, chkN=0;
function check(){ var u=uidNow(), o=leg(), cl=C(); if(!u||!cl||!o||o.uid||(o.no&&o.no[u])) return Promise.resolve(wstate()); if(chkBusy&&chkU===u) return chkBusy;   /* η αναμονή άλλου λογαριασμού δεν μετρά για αυτόν */
  var code=o.code, p, me; chkU=u;
  try{ p=cl.rest('watch_links?code=eq.'+encodeURIComponent(code)+'&select=user_id&limit=1'); }catch(e){ return Promise.resolve('check'); }
  me=chkBusy=Promise.resolve(p).then(function(r){ return r&&r.ok?r.json():null; }).then(function(a){ if(chkBusy===me) chkBusy=null;
    var o2=leg(); if(uidNow()!==u||!o2||o2.code!==code||o2.uid) return wstate();   /* άλλαξε λογαριασμός ή εγγραφή όσο περίμενα: δεν γράφω τίποτα */
    if(!Array.isArray(a)) return 'check';
    if(a.length&&a[0]&&String(a[0].user_id)===u){ var m=M(); m.by[u]={code:code,at:o2.at||Date.now()}; if(!m.last) m.last=u; ls.set(KM,m); ls.set(K,null); }
    else { var no=Object.assign({},o2.no||{}); no[u]=1; ls.set(K,Object.assign({},o2,{no:no})); }
    changed(); return wstate(); },function(){ if(chkBusy===me) chkBusy=null; return 'check'; });
  return me; }
function retry(){ if(typeof clearTimeout==='function') clearTimeout(chkT); if(wstate()!=='check') return;
  chkT=setTimeout(function(){ check().then(function(s){ if(s==='check'){ chkN++; retry(); } else { chkN=0; after(); } }); },Math.min(600000,15000*Math.pow(2,chkN))); }
function takeOk(){ if(!needTake()||!W()||!B.ask) return Promise.resolve(true);
  return B.ask(T('Το ρολόι θα γράφει πλέον σε αυτόν τον λογαριασμό και όχι στον άλλον, μαζί με όσα ψάρια δεν έχει στείλει ακόμη. Συνέχεια;','The watch will now save to this account, not the other one, including catches it has not sent yet. Continue?'),[T('Ναι, εδώ','Yes, here'),T('Όχι τώρα','Not now')],0,1); }
/* «Νέος κωδικός» και «Αποσύνδεση» της οθόνης, εδώ για να ελέγχονται: ο νέος κωδικός δεν παίρνει ρολόι άλλου λογαριασμού χωρίς επιβεβαίωση· η αποσύνδεση σβήνει μόνο τον δικό μου */
function newCode(old){ var u=uidNow(); return takeOk().then(function(y){ if(!y||uidNow()!==u) return false; return drop(old).then(create).then(function(){ return true; }); }); }
function discNow(code){ var u=uidNow(); return disconnect(code).then(function(){ if(uidNow()===u){ setOwn(u,null); changed(); } }); }
function mk(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s=''; var r=new Uint8Array(8); try{ crypto.getRandomValues(r); }catch(e){ for(var i=0;i<8;i++) r[i]=Math.random()*256; } for(var j=0;j<8;j++) s+=a[r[j]%a.length]; return s; }
function create(){ var cl=C(); if(!cl) return Promise.reject(new Error('nosess')); var code=mk(), s=cl.session(), u=uidNow();
  return cl.rest('watch_links',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({code:code,user_id:s.uid,lang:B.LANG,name:'Garmin'})}).then(function(r){
    if(r&&r.ok===false) return r.text().then(function(t){ throw new Error(/PGRST205|42P01|not find|relation/i.test(t)||r.status===404?'notable':'http '+r.status); });
    if(uidNow()!==u) throw new Error('acct');   /* m-watch-acct: άλλαξε λογαριασμός όσο περίμενα: ο κωδικός δεν γράφεται και δεν στέλνεται */
    setOwn(u,{code:code,at:Date.now()}); push(code); changed(); return code; },function(e){ var m=String(e&&e.message||e); throw new Error(/404|PGRST205|42P01|relation/.test(m)?'notable':m); }); }
/* Apple Watch / Wear OS: ο κωδικός πηγαίνει στο ρολόι μέσω της εφαρμογής του κινητού (WatchConnectivity / Wearable Data Layer) */
function W(){ return window.AKN&&window.AKN.watch; }
function push(code){ var w=W(), u=uidNow(); if(!w||!code) return Promise.resolve(null); return w.link({code:code,lang:B.LANG}).then(function(r){ if(r&&r.ok) took(u); return r&&r.ok; },function(){ return null; }); }
function wstat(){ var w=W(); if(!w) return Promise.resolve(null); return w.status().catch(function(){ return null; }); }
/* 21/11/2026: «Στείλε στο ρολόι»: πρώτα ποιο ρολόι υπάρχει, μετά το μήνυμα. Στο Android το link() απαντά ok όταν ο κωδικός γραφτεί στο ΚΙΝΗΤΟ
   (Wearable Data Layer), όχι όταν φτάσει στο ρολόι· έτσι έγραφε «Στάλθηκε στο ρολόι» και χωρίς ρολόι. */
function sendMsg(r,ok){ if(r&&r.app>0) return ok!==true?T('Βρέθηκε ρολόι με το Alkyon, αλλά ο κωδικός δεν στάλθηκε. Γράψε τον στο ρολόι: Μενού (≡) › Ρυθμίσεις.','A watch with Alkyon was found, but the code was not sent. Type it on the watch: Menu (≡) › Settings.'):T('Στάλθηκε στο ρολόι.','Sent to the watch.');
  if(r&&r.watches>0) return T('Βρέθηκε ρολόι, αλλά χωρίς το Alkyon. Εγκατέστησέ το και πάτα ξανά «Στείλε στο ρολόι».','A watch was found, but without Alkyon. Install it and tap «Send to watch» again.');
  if(r) return T('Δεν βρέθηκε ρολόι με το Alkyon. Όταν συνδεθεί, πάτα ξανά «Στείλε στο ρολόι» ή γράψε τον κωδικό στο ρολόι.','No watch with Alkyon found. When it is connected, tap «Send to watch» again or type the code on the watch.');
  return ok?T('Στάλθηκε στο ρολόι.','Sent to the watch.'):T('Δεν μπόρεσα να ελέγξω για ρολόι. Γράψε τον κωδικό στο ρολόι: Μενού (≡) › Ρυθμίσεις.','Could not check for a watch. Type the code on the watch: Menu (≡) › Settings.'); }
function sendNow(code){ var u=uidNow(); return takeOk().then(function(y){ if(!y||uidNow()!==u) return null; return wstat().then(function(r){ return push(code).then(function(ok){ var m=sendMsg(r,ok); B.toast(m); return m; }); }); }); }
B.garminSendMsg=sendMsg;
/* 21/11/2026: «Νέος κωδικός» δεν ξαναπατιέται όσο φτιάχνεται ο προηγούμενος (διπλό πάτημα = δύο κωδικοί, ο πρώτος σβήνεται αμέσως). */
var newBusy=false;
function disconnect(code){ var cl=C(); if(!cl||!code) return Promise.reject(new Error('nosess')); return cl.rest('watch_links?code=eq.'+encodeURIComponent(code),{method:'DELETE'}).then(function(r){ if(r&&r.ok===false) throw new Error('http '+r.status); }); }
/* garmin-baro: πότε χρησιμοποίησε ρολόι τον κωδικό (ms), null = ποτέ, undefined = δεν ξέρω (χωρίς δίκτυο / παλιός πίνακας) */
function lastUse(code){ var cl=C(); if(!cl||!code) return Promise.resolve(undefined); return cl.rest('watch_links?code=eq.'+encodeURIComponent(code)+'&select=last_used_at&limit=1').then(function(r){ return r.ok?r.json():null; }).then(function(a){ if(!Array.isArray(a)||!a.length) return undefined; var t=Date.parse(a[0].last_used_at||''); return isFinite(t)?t:null; },function(){ return undefined; }); }
B.garminLastUse=lastUse;
function drop(code){ var cl=C(); if(!cl||!code) return Promise.resolve(); return cl.rest('watch_links?code=eq.'+code,{method:'DELETE'}).catch(function(){}); }
/* 26/11/2026: αναδιάρθρωση της οθόνης. Καρτέλες ανά ρολόι: στο iPhone Apple Watch | Garmin, στο Android Wear OS | Garmin, στο web και τα τρία.
   Πρώτα η κατάσταση του ρολογιού και η αποστολή, μετά ο κωδικός, μετά τα βήματα ΜΟΝΟ του ρολογιού που διάλεξες· «Νέος κωδικός» και «Αποσύνδεση» στο τέλος.
   Οι επιβεβαιώσεις ανοίγουν ΠΑΝΩ από την οθόνη (stack), ώστε μετά το «Νέος κωδικός» να φαίνεται ο νέος κωδικός (πριν η οθόνη έκλεινε). */
var KT='alkyon-v4-watch-tab';
function plat(){ var a=window.AKN; return a&&a.platform||'web'; }
function tabs(){ var p=plat(); return p==='ios'?['apple','garmin']:p==='android'?['wear','garmin']:['apple','wear','garmin']; }
function tabName(k){ return k==='apple'?'Apple Watch':k==='wear'?'Wear OS':'Garmin'; }
function stText(r){ var p=plat();
  if(!r) return T('Δεν μπόρεσα να ελέγξω για ρολόι. Γράψε τον κωδικό στο ρολόι: Μενού (≡) › Ρυθμίσεις › Γράψε τον κωδικό.','Could not check for a watch. Type the code on the watch: Menu (≡) › Settings › Type the code.');
  if(r.app>0) return T('Βρέθηκε ρολόι με το Alkyon ✓ · ο κωδικός στάλθηκε.','Watch with Alkyon found ✓ · code sent.');
  if(r.watches>0) return T('Βρέθηκε ρολόι, αλλά χωρίς το Alkyon. Εγκατέστησέ το και άνοιξε ξανά αυτή την οθόνη.','A watch was found, but without Alkyon. Install it and open this screen again.')+(p==='ios'?T(' Αν το ρολόι είναι κλειστό ή χωρίς μπαταρία, άνοιξέ το πρώτα.',' If the watch is off or out of battery, turn it on first.'):'')   /* 26/11/2026: η διαδρομή εγκατάστασης είναι ήδη στο βήμα 1 */;
  return p==='ios'?T('Δεν βρέθηκε Apple Watch συνδεδεμένο με το iPhone.','No Apple Watch connected to this iPhone.'):p==='android'?T('Δεν βρέθηκε ρολόι Wear OS συνδεδεμένο με το κινητό.','No Wear OS watch connected to this phone.'):T('Δεν βρέθηκε Apple Watch / Wear OS συνδεδεμένο με το κινητό.','No Apple Watch / Wear OS watch connected to this phone.'); }
function stCls(r){ return !r?'warn':r.app>0?'ok':r.watches>0?'warn':'bad'; }
function steps(k){
  if(k==='garmin') return [T('Εγκατέστησε το Alkyon στο ρολόι από το Connect IQ Store (ή την εφαρμογή Connect IQ στο κινητό).','Install Alkyon on the watch from the Connect IQ Store (or the Connect IQ app on your phone).'),
    T('Στο κινητό: Garmin Connect › η συσκευή σου › Εφαρμογές Connect IQ › Alkyon › Ρυθμίσεις.','On the phone: Garmin Connect › your device › Connect IQ apps › Alkyon › Settings.'),
    T('Στο «Κωδικός σύνδεσης» γράψε τον κωδικό χωρίς κενό και αποθήκευσε.','In “Link code” type the code without the space and save.')];
  var inst=k==='apple'?T('Εγκατέστησε το Alkyon στο Apple Watch: στο iPhone εφαρμογή Watch › Το ρολόι μου › Alkyon › Εγκατάσταση (ή από το App Store του ρολογιού).','Install Alkyon on the Apple Watch: on the iPhone, Watch app › My Watch › Alkyon › Install (or from the watch’s App Store).')
    :T('Εγκατέστησε το Alkyon στο ρολόι από το Play Store του ρολογιού.','Install Alkyon on the watch from the watch’s Play Store.');
  return [inst,T('Άνοιξε το Alkyon στο ρολόι μία φορά.','Open Alkyon on the watch once.'),
    W()?T('Ο κωδικός πηγαίνει μόνος του στο ρολόι όταν ανοίγεις αυτή την οθόνη. Αλλιώς πάτα «Στείλε στο ρολόι».','The code goes to the watch by itself when you open this screen. Otherwise tap “Send to watch”.')
      :T('Στο ρολόι: Μενού (≡) › Ρυθμίσεις › Γράψε τον κωδικό. Με την εφαρμογή Alkyon στο κινητό ο κωδικός πηγαίνει μόνος του.','On the watch: Menu (≡) › Settings › Type the code. With the Alkyon phone app the code is sent by itself.')]; }
function sheet(){ var body=h('div',{class:'bform gmn'}), sh=B.sheet({title:T('Ρολόι','Watch'),body:body});
  function paint(err){ var st=own(), ws=wstate(); body.replaceChildren();
    var tl=tabs(), tab=ls.get(KT,null); if(tl.indexOf(tab)<0) tab=tl[0];
    if(!C()){ body.append(h('p',{class:'sub',text:T('Με την εφαρμογή Alkyon στο ρολόι: πρόγνωση και βαθμός της ημέρας, ειδοποίηση όταν αλλάζει η πίεση, καταγραφή ψαριού με ώρα και θέση, και έξοδος με διαδρομή GPS.','With the Alkyon app on your watch: the day’s forecast and score, a pressure-change alert, catch logging with time and position, and trips with a GPS track.')}),
      h('p',{class:'wn',text:T('Το ρολόι παίρνει την πρόγνωση και στέλνει τα ψάρια μέσω του λογαριασμού σου.','The watch gets the forecast and sends catches through your account.')}),B.accountBtn?B.accountBtn(T('Για το ρολόι Garmin χρειάζεται λογαριασμός.','The Garmin watch needs an account.')):null); return; }
    if(err) body.append(h('p',{class:'wn',text:err==='notable'?T('Η σύνδεση ρολογιού δεν είναι διαθέσιμη ακόμα.','Watch linking is not available yet.'):T('Δεν έγινε. Έλεγξε τη σύνδεση και ξαναδοκίμασε.','Failed. Check your connection and try again.')}));
    /* m-watch-acct: παλιά εγγραφή που δεν ελέγχθηκε ακόμη: ο κωδικός δεν φαίνεται, δεν αντιγράφεται, δεν στέλνεται, και δεν φτιάχνεται νέος */
    if(ws==='check'){ var u0=uidNow();
      body.append(h('p',{class:'note gmchk',text:T('Ελέγχω τη σύνδεση του ρολογιού… Χρειάζεται ίντερνετ. Το ρολόι σου δουλεύει κανονικά στο μεταξύ.','Checking the watch link… This needs internet. Your watch keeps working in the meantime.')}),
        h('button',{class:'btn full',type:'button',text:T('Δοκίμασε ξανά','Try again'),onclick:function(ev){ ev.currentTarget.disabled=true; check().then(function(){ if(body.isConnected) paint(); }); }}));
      check().then(function(s){ if(s!=='check'&&body.isConnected&&uidNow()===u0) paint(); }); return; }
    if(!(st&&st.code)){
      body.append(h('p',{class:'sub',text:T('Με την εφαρμογή Alkyon στο ρολόι: πρόγνωση και βαθμός της ημέρας, ειδοποίηση όταν αλλάζει η πίεση, καταγραφή ψαριού με ώρα και θέση, και έξοδος με διαδρομή GPS. Όλα έρχονται στο Ημερολόγιο.','With the Alkyon app on your watch: the day’s forecast and score, a pressure-change alert, catch logging with time and position, and trips with a GPS track. Everything arrives in your Logbook.')}),
        foreign()?h('p',{class:'wn gmforeign',text:T('Το ρολόι ίσως γράφει τα ψάρια σου σε άλλον λογαριασμό. Φτιάξε κωδικό σύνδεσης για να έρχονται εδώ.','Your watch may be saving catches to another account. Create a link code so they come here.')}):null,
        h('button',{class:'btn pri full',type:'button',text:T('Φτιάξε κωδικό σύνδεσης','Create a link code'),onclick:function(ev){ var bt=ev.currentTarget; bt.disabled=true; takeOk().then(function(y){ if(!y){ bt.disabled=false; return; } return create().then(function(){ paint(); },function(e){ paint(String(e.message)); }); }); }}));
      return; }
    if(tl.length>1) body.append(B.seg(tl.map(function(k){ return [k,tabName(k)]; }),tab,function(k){ ls.set(KT,k); paint(); },T('Τύπος ρολογιού','Watch type')));
    var native=tab!=='garmin'&&W();
    /* 1. κατάσταση και αποστολή (Apple Watch / Wear OS μέσα στην εφαρμογή του κινητού) */
    if(native) body.append(h('div',{class:'gmst'},
      h('div',{class:'gmstl'},h('span',{class:'sdot warn',id:'gmdot'}),h('p',{class:'note',id:'gmwst',text:T('Ψάχνω ρολόι…','Looking for a watch…')})),
      h('button',{class:'btn pri full',type:'button',text:T('Στείλε στο ρολόι','Send to watch'),onclick:function(){ sendNow(st.code); }})));
    /* 2. κωδικός. m-watch-acct: πάνω του, πάντα ορατός, ο λογαριασμός όπου γράφει: email με αστερίσκους + τα 4 ψηφία που δείχνει και το ρολόι */
    var ss=C().session()||{}, ua=String(ss.uid||'').replace(/[^0-9a-f]/gi,'').slice(0,4), em=String(ss.email||''), ei=em.indexOf('@'), al=(ei>0?em.slice(0,Math.min(2,ei))+'***'+em.slice(ei)+' · ':T('Λογαριασμός ','Account '))+ua;
    body.append(h('div',{class:'gmcode'},h('small',{class:'gmacl',text:T('Κωδικός σύνδεσης','Link code')+' · '+al}),h('b',{text:st.code.slice(0,4)+' '+st.code.slice(4)}),
      h('button',{class:'btn sm',type:'button',text:T('Αντιγραφή','Copy'),onclick:function(){ try{ navigator.clipboard.writeText(st.code).then(function(){ B.toast(T('Αντιγράφηκε.','Copied.')); }); }catch(e){} }})));
    /* 2β. 26/11/2026: «Νέος κωδικός» και «Αποσύνδεση» αμέσως κάτω από τον κωδικό (χωρίς επικεφαλίδα), ώστε η οθόνη να χωρά χωρίς κύλιση */
    body.append(h('div',{class:'acts gmman'},
          h('button',{class:'btn',type:'button',text:T('Νέος κωδικός','New code'),onclick:function(ev){ var btn=ev&&ev.currentTarget; if(newBusy) return; newBusy=true; if(btn) btn.disabled=true; var done=function(){ newBusy=false; if(btn) btn.disabled=false; };
            B.ask(T('Ο παλιός κωδικός θα σταματήσει να δουλεύει. Συνέχεια;','The old code will stop working. Continue?'),T('Νέος κωδικός','New code'),0,1).then(function(y){ if(!y){ done(); return; } newCode(st.code).then(function(){ done(); paint(); },function(e){ done(); paint(String(e.message)); }); },done); }}),
          /* 1.14.83 (P0.5): αποσύνδεση ρολογιού: ο κωδικός σβήνει από τον server και το ρολόι σταματά να γράφει στο ημερολόγιο (μέσα σε ~1 λεπτό) */
          h('button',{class:'btn',type:'button',style:{color:'var(--poor)'},text:T('Αποσύνδεση ρολογιού','Disconnect watch'),onclick:function(){ B.ask(T('Το ρολόι θα σταματήσει να στέλνει ψάρια και να παίρνει πρόγνωση από τον λογαριασμό σου. Συνέχεια;','The watch will stop sending catches and getting the forecast from your account. Continue?'),T('Αποσύνδεση','Disconnect'),1,1).then(function(y){ if(!y) return;
            discNow(st.code).then(function(){ B.toast(T('Το ρολόι αποσυνδέθηκε.','The watch was disconnected.')); paint(); },function(){ paint('net'); }); }); }})));
    /* 3. βήματα (μετά τα κουμπιά) μόνο για το ρολόι που διάλεξες */
    body.append(h('h3',{text:T('Πώς συνδέεται','How to link')}),h('ol',{class:'gmsteps'},steps(tab).map(function(x){ return h('li',{text:x}); })));
    /* 26/11/2026: «Σε δοκιμαστική φάση» και πώς έρχονται τα ψάρια, σε πτυσσόμενο «Περισσότερα», για να χωρά η οθόνη χωρίς κύλιση */
    body.append(h('details',{class:'gmmore'},h('summary',{text:T('Περισσότερα','More')}),tab!=='garmin'?h('p',{class:'note',text:T('Σε δοκιμαστική φάση: αν δεν βρίσκεις το Alkyon στο store του ρολογιού, δεν έχει εγκριθεί ακόμα.','In testing: if you cannot find Alkyon in the watch’s store, it has not been approved yet.')}):null,h('p',{class:'note',text:T('Τα ψάρια από το ρολόι στέλνονται μέσω του κινητού (ή με WiFi/LTE στο Apple Watch και στο Wear OS)· αν δεν υπάρχει σύνδεση, το ρολόι τα κρατά και τα στέλνει αργότερα. Είδος, βάρος και φωτογραφία τα συμπληρώνεις μετά στο Ημερολόγιο.','Catches from the watch go through your phone (or WiFi/LTE on Apple Watch and Wear OS); without a connection the watch keeps them and sends them later. Add species, weight and photo in the Logbook afterwards.')})));
    /* 2α. garmin-baro (6/12/2026, στο τέλος, μέσα στα «Περισσότερα»· η προειδοποίηση κάτω από τα κουμπιά): σε ποιον λογαριασμό γράφει το ρολόι. Ο server γράφει πότε χρησιμοποιήθηκε ο κωδικός (last_used_at, ανά ώρα).
       Αν ο κωδικός αυτού του λογαριασμού δεν χρησιμοποιήθηκε τις τελευταίες 24 ώρες, το ρολόι μάλλον έχει κωδικό άλλου λογαριασμού
       (5/12: κινητό στον dc58…, Garmin με κωδικό του 104a… → τα ψάρια πήγαιναν στον άλλο λογαριασμό χωρίς καμία ένδειξη). */
    var acc=h('p',{class:'note gmacct',text:al});
    var gmm=body.querySelector('details.gmmore'); if(gmm) gmm.append(acc); else body.append(acc);   /* στα «Περισσότερα»: η οθόνη χωρά χωρίς κύλιση (1.14.99)· ο λογαριασμός φαίνεται πάντα πάνω από τον κωδικό (m-watch-acct) */
    lastUse(st.code).then(function(lu){ if(lu===undefined||!acc.isConnected) return; var ok=lu&&Date.now()-lu<=24*3600000;
      acc.textContent=al+' · '+(ok?T('το ρολόι συνδέθηκε τις τελευταίες 24 ώρες ✓','the watch connected in the last 24 hours ✓'):lu?T('το ρολόι δεν έχει συνδεθεί τις τελευταίες 24 ώρες','the watch has not connected in the last 24 hours'):T('κανένα ρολόι δεν έχει χρησιμοποιήσει ακόμα αυτόν τον κωδικό','no watch has used this code yet'));
      if(!ok&&!body.querySelector('.gmforeign')){ var mn=body.querySelector('.gmman'); (mn||acc).after(h('p',{class:'wn gmwarn',text:T('Αν το ρολόι σου στέλνει ψάρια αλλά δεν φτάνουν εδώ, έχει κωδικό άλλου λογαριασμού. Γράψε στο ρολόι αυτόν τον κωδικό. Στο Garmin, μετά από κάθε ψάρι φαίνεται ο λογαριασμός («Καταγράφηκε · ','If your watch sends catches but they do not arrive here, it has the code of another account. Put this code on the watch. On Garmin, after each catch the account is shown («Saved · ')+ua+T('»).','»).')})); } });
    var hold=needTake(); if(hold){ var ow=body.querySelector('.gmwarn'); if(ow) ow.remove(); }   /* m-watch-acct: το ρολόι το είχε άλλος λογαριασμός: ο κωδικός ΔΕΝ στέλνεται μόνος του, μόνο με «Στείλε στο ρολόι» και επιβεβαίωση */
    if(hold&&native){ var gst=body.querySelector('.gmst'); if(gst) gst.after(h('p',{class:'wn gmforeign',text:T('Το ρολόι ήταν συνδεδεμένο με άλλον λογαριασμό. Πάτα «Στείλε στο ρολόι» για να γράφει σε αυτόν.','The watch was linked to another account. Tap «Send to watch» so it saves to this one.')})); }
    if(st&&st.code&&W()){ if(!hold) push(st.code); if(native) wstat().then(function(r){ var el=body.querySelector('#gmwst'); if(!el) return;
      /* 1.14.96: αν η σύνδεση με το ρολόι δεν απαντήσει, η οθόνη δεν μένει στο «Ψάχνω ρολόι…» */
      var d=body.querySelector('#gmdot'); if(d) d.className='sdot '+stCls(r);
      if(!r){ el.textContent=T('Δεν μπόρεσα να ελέγξω για ρολόι. Γράψε τον κωδικό στο ρολόι: Μενού (≡) › Ρυθμίσεις › Γράψε τον κωδικό.','Could not check for a watch. Type the code on the watch: Menu (≡) › Settings › Type the code.'); return; }
      el.textContent=hold&&r.app>0?T('Βρέθηκε ρολόι με το Alkyon. Ο κωδικός δεν έχει σταλεί ακόμη.','Watch with Alkyon found. The code has not been sent yet.'):stText(r); }); } }
  paint(); }
B.garmin={sheet:sheet,code:function(){ var s=own(); return s&&s.code; }};
B.garminAcct={state:wstate,check:check,foreign:foreign,needTake:needTake,boot:function(){ return boot(); },newCode:newCode,disc:discNow,send:sendNow};
/* watch-pos-f 1.14.235 (F + C, Dinos 9/12 17:43 σειρά «J → 4 διορθώσεις → F», 19:33 «Γ»): ψάρι ρολογιού ΧΩΡΙΣ θέση (το ρολόι δεν είχε φρέσκο GPS, pna:1)
   → θέση από (1) τη διαδρομή της εξόδου του κινητού ±5′, (2) το GPS του κινητού αν η ώρα του είναι ως 10′ από το ψάρι· αλλιώς «Άγνωστη θέση» (pna)
   και το ψάρι μένει έξω από χάρτη / Καλύτερα σημεία / μάθηση μέχρι να μπει θέση (κάρτα ψαριού › «Πρόσθεσε θέση»). Πριν το ρολόι έγραφε το τελευταίο παλιό fix του. */
var FIVE=5*60000, TEN=10*60000;
function posFill(ms,trips){ var best=null, bd=FIVE+1;
  try{ var t=ls.get('alkyon-track',null); if(t&&Array.isArray(t.pts)) t.pts.forEach(function(q){ var d=Math.abs((+q[2]||0)-ms); if(d<bd&&typeof q[0]==='number'){ bd=d; best={lat:q[0],lon:q[1],src:'track'}; } }); }catch(e){}
  (trips||[]).forEach(function(x){ if(!Array.isArray(x.track)||!Array.isArray(x.trackT)||!(x.startMs>0)||ms<x.startMs-FIVE||ms>(x.endMs||x.startMs)+FIVE) return;
    for(var i=0;i<x.track.length&&i<x.trackT.length;i++){ var d=Math.abs(x.startMs+x.trackT[i]*1000-ms), q=x.track[i]; if(d<bd&&q&&typeof q[0]==='number'){ bd=d; best={lat:q[0],lon:q[1],src:'track'}; } } });
  if(best) return {lat:+(+best.lat).toFixed(5),lon:+(+best.lon).toFixed(5),src:best.src};
  var p=B.lastPos&&B.lastPos(); if(p&&typeof p.lat==='number'&&p.t>0&&Math.abs(p.t-ms)<=TEN) return {lat:p.lat,lon:p.lon,src:'phone'};
  return null; }
B.watchPosFill=posFill;
/* watch-pos-f: η τελευταία θέση του κινητού για την πρόγνωση του ρολογιού όταν το ρολόι δεν έχει φρέσκο GPS. Ιδιωτική εγγραφή kind 'ppos' (μόνο ο ίδιος·
   οι φίλοι δεν διαβάζουν εγγραφές, μόνο friend_view με είδος/ώρα). Ανά ~10′, μόνο όταν υπάρχει συνδεδεμένο ρολόι, θέση ~100 m. */
var pposLast=0;
function ppos(){ try{ var cl=C(), p=B.lastPos&&B.lastPos(); if(!cl||!B.garmin.code()||!p||typeof p.lat!=='number'||!(p.t>0)||Date.now()-p.t>2*3600000) return; if(Date.now()-pposLast<9*60000) return; pposLast=Date.now();
  cl.rest('records',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{user_id:cl.session().uid,kind:'ppos',id:'main',data:{lat:+p.lat.toFixed(3),lon:+p.lon.toFixed(3),t:p.t},deleted:false,updated_at:new Date().toISOString()}])}).catch(function(){}); }catch(e){} }
B.watchPpos=ppos;
/* ψάρια από το ρολόι: έξοδος και συνθήκες (μία φορά για το καθένα) */
function fix(){ try{
  var st=S(); if(!st||!st.raw) return;
  /* 1.1.0: έξοδοι από το ρολόι (δραστηριότητα «Ψάρεμα»): προφίλ ψαρέματος και μήνυμα, μία φορά */
  var wt=st.raw('trips').filter(function(t){ return t&&t.src==='watch'&&!t.deleted&&!t._wfix; });
  wt.forEach(function(t){ st.save('trips',Object.assign({},t,{_wfix:1,prof:(t.pf&&t.prof)||B.prof()})); });   /* watch-pos-f C: ποτέ «σκάφος» από μαντεψιά του server */
  if(wt.length){ B.emit('store','alkyon-trips'); B.toast(wt.length===1?T('1 έξοδος από το ρολόι, με διαδρομή.','1 trip from the watch, with track.'):wt.length+T(' έξοδοι από το ρολόι.',' trips from the watch.')); }
  var bs=st.raw('bites').filter(function(b){ return b&&b.src==='watch'&&!b.deleted&&!b._wfix; }); if(!bs.length) return;
  var trips=st.raw('trips').filter(function(t){ return !t.deleted&&t.startMs; }), act=ls.get('alkyon-safe',{})||{};
  bs.forEach(function(b){ var p=b.date.split('-').map(Number), q=(b.time||'00:00').split(':').map(Number), ms=new Date(p[0],p[1]-1,p[2],q[0],q[1]).getTime(), o=Object.assign({},b,{_wfix:1});
    if(!o.trip){ if(act.active&&act.id&&act.start&&ms>=act.start-600000) o.trip=act.id; else { var t=trips.filter(function(x){ return ms>=x.startMs-600000&&ms<=(x.endMs||x.startMs)+600000; })[0]; if(t) o.trip=t.sid||t.id; } }
    /* watch-pos-f C: προφίλ = της εξόδου, αλλιώς της εφαρμογής (pf: ο server το πήρε από τις ρυθμίσεις σου)· ποτέ «σκάφος» από μόνο του */
    var tp=null; if(o.trip){ var tt=trips.filter(function(x){ return (x.sid||x.id)===o.trip; })[0]; if(tt&&tt.prof) tp=tt.prof; else if(act.active&&act.id===o.trip) tp=B.prof(); }
    o.prof=tp||(o.pf?o.prof:null)||B.prof();
    if(typeof o.lat!=='number'||typeof o.lon!=='number'){ var fp=posFill(ms,trips); if(fp){ o.lat=fp.lat; o.lon=fp.lon; o.posq=fp.src; delete o.pna; } else { o.lat=null; o.lon=null; o.pna=1; } }
    st.save('bites',o); try{ if(window.AlkyonBiteWx) AlkyonBiteWx.ensure(o); }catch(e){}
    /* 1.6.4: συρτή από το ρολόι: το ψάρι πηγαίνει εκεί που ήταν το δόλωμα */
    if(o.wtr&&B.troll&&B.troll.fromWatch) B.troll.fromWatch(o,ms).then(function(x){ if(!x) return; var cur=st.get('bites',o.id); if(!cur||cur.troll) return; st.save('bites',Object.assign({},cur,{lat:x.lat,lon:x.lon,boatLat:x.boatLat,boatLon:x.boatLon,troll:x.troll,tech:cur.tech||x.tech},cur.depth==null&&x.depth!=null?{depth:x.depth,depthSrc:x.depthSrc}:{})); B.emit('store','alkyon-bites'); }); });
  B.emit('store','alkyon-bites'); B.emit('trip');
  if(bs.length) B.toast((bs.length===1?T('1 ψάρι από το ρολόι','1 catch from the watch'):bs.length+T(' ψάρια από το ρολόι',' catches from the watch'))+T(' · συμπλήρωσε είδος στο Ημερολόγιο.',' · add the species in the Logbook.'));
}catch(e){} }
B.on&&B.on('sync',function(s){ if(s&&!/…$/.test(s.msg||'')) setTimeout(fix,300); });
/* κατά την έξοδο: συχνότερος συγχρονισμός για να φαίνονται γρήγορα τα ψάρια του ρολογιού */
/* watch-sync (1/12/2026): και με κλειδωμένη οθόνη όσο τρέχει έξοδος, ώστε να φτάνουν στο ρολόι η έξοδος (alkyon-trip-live) και το τεχνητό στο νερό (alkyon-lure-watch).
   Πριν σταματούσε με σβηστή οθόνη (!document.hidden) και το «Άλλαξα τεχνητό» δεν εμφανιζόταν στο ρολόι. */
setInterval(function(){ try{ var a=ls.get('alkyon-safe',{})||{}; if(a.active&&B.garmin.code()&&C()&&C().sync) C().sync(); }catch(e){} },120000);
setTimeout(fix,4000);
setInterval(ppos,60000); setTimeout(ppos,8000);
/* Apple Watch / Wear OS: σε κάθε άνοιγμα της εφαρμογής του κινητού ο κωδικός ξαναστέλνεται (π.χ. νέο ή επανεγκατεστημένο ρολόι) */
/* m-watch-acct: μόνο ο κωδικός του συνδεδεμένου λογαριασμού, και μόνο αν αυτός έστειλε τελευταίος κωδικό στο ρολόι. Μία ερώτηση ανά λογαριασμό όταν δεν έχει κωδικό
   και (υπάρχει στο κινητό κωδικός άλλου λογαριασμού ή βρέθηκε ρολόι με το Alkyon). */
function busyUi(){ try{ return typeof document!=='undefined'&&(document.hidden||!!document.querySelector('.sheet.on')); }catch(e){ return false; } }
function ask1(){ var u=uidNow(); if(!u||wstate()!=='none'||!B.ask||M().asked[u]) return;
  var go=function(txt){ if(uidNow()!==u||wstate()!=='none') return; var m=M(); if(m.asked[u]) return;
    if(busyUi()){ setTimeout(ask1,30000); return; }   /* όχι πάνω από ανοιχτό φύλλο ή με κρυμμένη εφαρμογή: ξανά σε 30″· «ρωτήθηκε» γράφεται μόνο όταν φανεί */
    m.asked[u]=Date.now(); ls.set(KM,m);
    B.ask(txt,[T('Ναι, εδώ','Yes, here'),T('Όχι τώρα','Not now')],0,1).then(function(y){ if(!y||uidNow()!==u) return;
      /* το μήνυμα δεν λέει «το ρολόι γράφει εδώ»: στο Android η αποστολή πετυχαίνει όταν ο κωδικός γραφτεί στο κινητό, και το Garmin θέλει τον κωδικό με το χέρι */
      create().then(function(){ B.toast(T('Ο κωδικός φτιάχτηκε. Δες στο Προφίλ › Ρολόι αν το ρολόι τον πήρε.','Code created. Check Profile › Watch to see if the watch got it.')); },function(){ B.toast(T('Δεν έγινε. Άνοιξε Προφίλ › Ρολόι και ξαναδοκίμασε.','Failed. Open Profile › Watch and try again.')); }); }); };
  if(foreign()){ go(T('Τώρα ίσως γράφει σε άλλον λογαριασμό. Αν πεις ναι, τα νέα ψάρια και όσα δεν έχει στείλει ακόμη θα έρχονται εδώ, όχι εκεί. Το ρολόι να γράφει σε αυτόν τον λογαριασμό;','It may be saving to another account now. If you say yes, new catches and any not yet sent will come here, not there. Save watch catches to this account?')); return; }
  wstat().then(function(r){ if(r&&r.app>0) go(T('Βρέθηκε ρολόι με το Alkyon. Να στέλνει τα ψάρια του σε αυτόν τον λογαριασμό;','Found a watch with Alkyon. Send its catches to this account?')); }); }
function after(){ var e=own(); if(e&&W()&&!needTake()) push(e.code); ask1(); }
function boot(){ if(wstate()==='check') return check().then(function(s){ if(s==='check') retry(); else after(); return s; }); after(); return Promise.resolve(wstate()); }
setTimeout(boot,6000);
/* όσο η παλιά εγγραφή είναι ανέλεγκτη, το ρολόι δεν παίρνει θέση κινητού ούτε γρήγορο συγχρονισμό: ξαναδοκιμάζω μόλις γυρίσει το δίκτυο */
try{ if(typeof window.addEventListener==='function') window.addEventListener('online',function(){ if(wstate()==='check'){ chkN=0; boot(); } }); }catch(e){}
B.on&&B.on('store',function(k){ if(k!=='alkyon-sess') return; chkN=0; if(typeof clearTimeout==='function') clearTimeout(chkT); setTimeout(boot,1500); });
})();
