/* Alkyon 4 · δεδομένα και συγχρονισμός.
   Ίδια μορφή με την κλασική: εγγραφές σε localStorage (alkyon-bites/trips/spots/tackle, με _u = χρόνος αλλαγής),
   διαγραφές στο alkyon-tomb, φωτογραφίες στη βάση IndexedDB «alkyon». Ο συγχρονισμός με το Supabase
   ακολουθεί τον ίδιο κανόνα: κερδίζει η πιο πρόσφατη αλλαγή. Έτσι οι δύο εκδόσεις μπορούν να δουλεύουν μαζί. */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls;
var URL_='https://sgfohmqwdwtkhtrebnix.supabase.co', KEY='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
var KINDS=['spots','trips','bites','tackle','vessels','gear','stock'];
/* m-sync-stock (22/12/2026): + 'stock' (κουτιά / τσάντες / Αγορές του Εξοπλισμού, σχέδιο claude/alkyon-tk-stock-design-2026-12-21.md). Γενική εγγραφή, χωρίς ειδική περίπτωση. Παλιά έκδοση την αγνοεί (tests/unit/m-sync-stock.test.mjs).
   m-fishctx-data: σκάφη (vessels) και ριξιές εργαλείων (gear) ως εγγραφές. Το kind 'gear' ΔΕΝ γράφεται στο alkyon-gear: εκεί είναι το blob
   «αντίγραφο εργασίας» των Εργαλείων (και καθρέφτης για τα παλιά κινητά, μέσα στις ρυθμίσεις). Οι εγγραφές του πάνε στο alkyon-gearrec.
   Τα παλιά κινητά δεν ξέρουν αυτά τα kinds και τα αγνοούν (syncmerge.mergeRow χωρίς cache = καμία αλλαγή). */
function lk(k){ return k==='gear'?'alkyon-gearrec':'alkyon-'+k; }

/* ---------- εγγραφές ---------- */
/* m-tomb (Μ13.36): σε γεμάτο χώρο η διαγραφή γράφεται μέσα στη λίστα ως μικρό σημείωμα {_del}. Εδώ και μόνο εδώ φαίνεται: raw() δεν το δίνει ποτέ, put() δεν το χάνει, tombs() το μετρά ως σημάδι διαγραφής, heal() το μεταφέρει στα σημάδια */
function raw0(k){ var a=ls.get(lk(k),[]); return Array.isArray(a)?a:[]; }
function raw(k){ return raw0(k).filter(function(x){ return !(x&&x._del); }); }
function stubs(k){ var s=''; try{ s=localStorage.getItem(lk(k))||''; }catch(e){} return s.indexOf('"_del":1')<0?[]:raw0(k).filter(function(x){ return x&&x._del; }); } /* από την αποθήκη κάθε φορά: μπορεί να το έγραψε άλλη καρτέλα */
function withS(k,a){ var s=stubs(k); return s.length?a.concat(s.filter(function(x){ return !a.some(function(y){ return y&&y.id===x.id; }); })):a; }
function put(k,a){ return ls.set(lk(k),withS(k,a))!==false; }
function tombs(){ var a=ls.get('alkyon-tomb',[]); a=Array.isArray(a)?a:[]; KINDS.forEach(function(k){ stubs(k).forEach(function(x){ var u=+x._u||0, has=a.some(function(t){ return t&&t.k===k&&t.id===x.id&&(+t.u||0)>=u; }); if(!has) a=a.filter(function(t){ return !(t&&t.k===k&&t.id===x.id); }).concat([{k:k,id:x.id,u:u}]); }); }); return a; }
function newId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
/* 1.14.83: v4/syncmerge.js. Αν για οποιονδήποτε λόγο δεν φορτώθηκε, η αποθήκευση δουλεύει κανονικά και ο συγχρονισμός περιμένει (δεν χάνεται τίποτα). */
var SM=window.AKSync||{nextU:function(p,n){ return Math.max(+n||0,(+p||0)+1); },strip:function(o){ var c=Object.assign({},o); delete c._su; return c; },missing:true};
/* 1.14.83: το _u μιας αλλαγής είναι πάντα μεγαλύτερο από την έκδοση που αλλάζει (και από διαγραφή της), ώστε η σύγκρουση να λύνεται σωστά ακόμα και με λάθος ρολόι */
function prevU(k,id,obj){ var p=id?raw(k).filter(function(x){ return x.id===id; })[0]:null, t=id?tombs().filter(function(x){ return x.k===k&&x.id===id; })[0]:null;
  return Math.max(p?(+p._u||0):0,obj&&+obj._u||0,t?(+t.u||0):0); }
function save(k,obj,opt){
  var id=obj.id||newId(), data=Object.assign({},obj,{id:id,_u:SM.nextU(prevU(k,obj.id,obj),Date.now())});
  if(!obj.id&&!data.prof&&(k==='trips'||k==='bites')) data.prof=B.prof();
  if(k==='bites'&&B.lureSnapFix&&(data.tk||data.tkSp)) B.lureSnapFix(data); /* m-lure-hooks (κριτική #8): αντίγραφο των χαρακτηριστικών του τεχνητού εκείνης της στιγμής */
  /* m-store-guard: αν το κινητό αρνηθεί την εγγραφή, τίποτα δεν αλλάζει και επιστρέφει null (ποτέ ψεύτικο «Αποθηκεύτηκε») */
  if(!canSave(k,[id],[data])||!put(k,raw(k).filter(function(x){ return x.id!==id; }).concat([data]))){ failed(k,Object.assign({},opt||{},{obj:data}),function(){ return save(k,obj,opt); }); return null; }
  ls.set('alkyon-tomb',tombs().filter(function(t){ return !(t.k===k&&t.id===id); }));
  B.emit('store',lk(k)); sched(); return id;
}
/* m14 (Μ13.46): πολλές ΝΕΕΣ εγγραφές ενός είδους με ΜΙΑ εγγραφή στο κινητό: ή όλες ή καμία (χωρίς αναίρεση που μπορεί κι αυτή να αποτύχει). → τα id, ή null */
function saveMany(k,list,opt){
  var now=Date.now(), ids={}, L=list.map(function(o){ var id=o.id||newId(); ids[id]=1; return Object.assign({},o,{id:id,_u:SM.nextU(prevU(k,o.id,o),now)}); });
  if(!L.length) return [];
  if(!canSave(k,Object.keys(ids),L)||!put(k,raw(k).filter(function(x){ return !ids[x.id]; }).concat(L))){ failed(k,opt,function(){ return saveMany(k,list,opt); }); return null; }
  ls.set('alkyon-tomb',tombs().filter(function(t){ return !(t.k===k&&ids[t.id]); }));
  B.emit('store',lk(k)); sched(); return L.map(function(o){ return o.id; });
}
function remove(k,id,opt){
  var u=SM.nextU(prevU(k,id,null),Date.now());
  /* m-tomb (Μ13.36, Dot 30/12): ΜΙΑ εγγραφή αποφασίζει. Στη λίστα, στη θέση του στοιχείου μπαίνει μικρό σημείωμα διαγραφής (_del). Δεν γράφτηκε → false: τίποτα δεν άλλαξε και τίποτα δεν θα σβηστεί αργότερα
     (πριν: πρώτα το σημάδι· αν αποτύγχαναν και η λίστα και η επιστροφή του, έμενε κρυφό σημάδι και το heal() έσβηνε το στοιχείο μετά). Γράφτηκε → true: ισχύει ήδη παντού (raw, tombs, συγχρονισμός), και το unstub() / heal() το μεταφέρει στα σημάδια όποτε χωρέσει. */
  var ok=canSave(k,[id])&&put(k,raw(k).filter(function(x){ return x.id!==id; }).concat([{id:id,_u:u,deleted:true,_del:1}])); if(ok) unstub();
  if(!ok){ failed(k,opt,function(){ return remove(k,id,opt); }); return false; }
  if(k==='bites'&&S()){ storage('DELETE','photos/'+S().uid+'/'+id+'.jpg').catch(function(){}); }
  B.emit('store',lk(k)); sched(); return true;
}
function putT(a){ return ls.set('alkyon-tomb',a)!==false; }
/* μισή δουλειά από κλείσιμο ή αποτυχία εγγραφής: το ίδιο στοιχείο και στη λίστα και στα σημάδια → μένει η νεότερη από τις δύο. Στο άνοιγμα και πριν από κάθε συγχρονισμό */
function unstub(){ var L=KINDS.filter(function(k){ return stubs(k).length; }); if(!L.length) return true; if(!putT(tombs())) return false; L.forEach(function(k){ ls.set(lk(k),raw(k)); }); return true; }
function heal(){ unstub(); var T0=tombs(), drop={}, n=0;
  T0.forEach(function(t){ if(!t||KINDS.indexOf(t.k)<0) return; var a=raw(t.k), r=a.filter(function(x){ return x&&x.id===t.id; })[0]; if(!r) return;
    if((+r._u||0)>(+t.u||0)) drop[t.k+'|'+t.id]=1; else if(put(t.k,a.filter(function(x){ return x!==r; }))) n++; });
  if(Object.keys(drop).length&&putT(T0.filter(function(t){ return !drop[t.k+'|'+t.id]; }))) n++; return n; }
function get(k,id){ return raw(k).filter(function(x){ return x.id===id; })[0]||null; }
/* m-store-guard: μία ορατή ειδοποίηση όταν δεν γράφτηκε κάτι. opt.retry = τι κάνει το «Δοκίμασε ξανά» (π.χ. ξανά «Αποθήκευση» της φόρμας)· αλλιώς ξανά η ίδια εγγραφή.
   opt.quiet = ο καλών δείχνει δικό του μήνυμα. Ένα φύλλο τη φορά. */
var failSh=null;
function failed(k,opt,again){ opt=opt||{}; try{ B.emit('storefail',{k:k}); }catch(e){} if(opt.quiet) return; if(Date.now()-ownNo<1500){ ownTell(); return; } if(failSh) return;
  try{ var h=B.h, body=h('div',{class:'bform sgfail'},
      h('p',{class:'p',text:T('Δεν ήταν δυνατή η αποθήκευση. Συνήθως έχει γεμίσει ο χώρος της εφαρμογής στο κινητό. Ελευθέρωσε λίγο χώρο (π.χ. κάνε αντίγραφο και σβήσε παλιές διαδρομές) και δοκίμασε ξανά. Ό,τι έγραψες είναι ακόμα στη φόρμα.','Could not save. Usually the app storage on your phone is full. Free some space (e.g. back up and delete old tracks) and try again. What you entered is still in the form.')}),
      h('button',{type:'button',class:'btn pri full',text:T('Δοκίμασε ξανά','Try again'),onclick:function(){ var s0=failSh; failSh=null; try{ s0&&s0.close(); }catch(e){} setTimeout(function(){ if(opt.retry) opt.retry(); else { var r=again(); if(r) B.toast(T('Αποθηκεύτηκε.','Saved.')); } },60); }}),
      h('button',{type:'button',class:'btn full',text:T('Αντίγραφο ασφαλείας τώρα','Back up now'),onclick:function(){ try{ B.backup.exportAll(opt.obj?{k:k,obj:opt.obj}:null).catch(function(){ B.toast(T('Το αντίγραφο δεν έγινε. Τα στοιχεία είναι ακόμα στη φόρμα.','The backup failed. Your entries are still in the form.'),6000); }); }catch(e){} /* ChatGPT P0: και η εγγραφή που δεν γράφτηκε */ }}));
    failSh=B.sheet({title:T('Δεν αποθηκεύτηκε','Not saved'),body:body,stack:true,cls:'sgfailsh',onclose:function(){ failSh=null; }}); }catch(e){ try{ B.toast(T('Δεν αποθηκεύτηκε: ο χώρος της εφαρμογής στο κινητό γέμισε.','Not saved: the app storage on your phone is full.'),6000); }catch(x){} } }

/* ---------- φωτογραφίες ---------- */
var dbp=null;
function db(){ if(window.alkyonPhotoDB) return window.alkyonPhotoDB(); return dbp||(dbp=new Promise(function(res,rej){ var r=indexedDB.open('alkyon',1); r.onupgradeneeded=function(){ r.result.createObjectStore('photos'); }; r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; })); }
function tx(mode,fn){ return db().then(function(d){ return new Promise(function(res,rej){ var t=d.transaction('photos',mode), rq=fn(t.objectStore('photos')); t.oncomplete=function(){ res(rq&&rq.result); }; t.onerror=function(){ rej(t.error); }; t.onabort=function(){ rej(t.error); }; }); }); }
/* 1.14.57: μικρογραφία (έως 240 px, ~8 KB) για τις λίστες, φτιάχνεται μία φορά και μένει στο κινητό (κλειδί th~id)· πριν κάθε γραμμή φόρτωνε ολόκληρη τη φωτογραφία */
function mkThumb(bl){ return (window.createImageBitmap?createImageBitmap(bl):Promise.reject()).catch(function(){ return new Promise(function(res,rej){ var im=new Image(); im.onload=function(){ res(im); }; im.onerror=rej; im.src=URL.createObjectURL(bl); }); }).then(function(bmp){
  var w=bmp.width||bmp.naturalWidth, hh=bmp.height||bmp.naturalHeight, k=Math.min(1,240/Math.max(w,hh)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*k)); c.height=Math.max(1,Math.round(hh*k)); c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return new Promise(function(res){ c.toBlob(function(b){ res(b); },'image/jpeg',0.72); }); }); }
var Photos={vk:{},thumb:function(id){ return tx('readonly',function(s){ return s.get('th~'+id); }).then(function(t){ if(t) return t; return Photos.get(id).then(function(bl){ if(!bl) return bl; return mkThumb(bl).then(function(tb){ if(!tb) return bl; return tx('readwrite',function(s){ return s.put(tb,'th~'+id); }).then(function(){ return tb; },function(){ return tb; }); }).catch(function(){ return bl; }); }); }); },
  /* m-ph-cover: μικρογραφία του κομματιού που διάλεξε ο χρήστης· μία ανά φωτογραφία, σβήνεται μαζί με το αρχείο */
  cut:function(id,sig,make){ return tx('readonly',function(s){ return s.get('tc~'+id); }).then(function(t){ if(t&&t.s===sig&&t.b) return t.b; return Photos.get(id).then(function(bl){ if(!bl) return null; return make(bl).then(function(nb){ if(!nb) return bl; return tx('readwrite',function(s){ return s.put({s:sig,b:nb},'tc~'+id); }).then(function(){ return nb; },function(){ return nb; }); }); }); }); },
  put:function(id,b){ Photos.vk[id]=(Photos.vk[id]||0)+1; return tx('readwrite',function(s){ try{ s.delete('th~'+id); s.delete('tc~'+id); }catch(e){} return s.put(b,id); }); },get:function(id){ return tx('readonly',function(s){ return s.get(id); }).then(function(v){ return v!==undefined||!window.alkyonOldPhoto?v:window.alkyonOldPhoto(id); }); },del:function(id){ Photos.vk[id]=(Photos.vk[id]||0)+1; return tx('readwrite',function(s){ try{ s.delete('th~'+id); s.delete('tc~'+id); }catch(e){} return s.delete(id); }); }};
function phKeys(b){ var a=[]; if(b&&b.photo){ a.push(b.id); for(var i=1;i<=(+b.xph||0);i++) a.push(b.id+'~'+i); } return a; }
/* m-ph-cover (Μ13.08): το κλειδί id~n είναι ΘΕΣΗ και αλλάζει φωτογραφία όταν σβηστεί μία. Σταθερό id ανά φωτογραφία = b.phi (παράλληλο με τα phKeys)·
   χωρίς phi (παλιό ψάρι) είναι 'o0','o1'… από τη θέση, ίδιο σε κάθε κινητό. Αν το πλήθος δεν ταιριάζει, παλιά έκδοση άλλαξε τις φωτογραφίες: κανένα id δεν ισχύει ('m0'…).
   alkyon-ph-have = ποιο id έχει το αρχείο που είναι ΤΩΡΑ σε κάθε κλειδί αυτού του κινητού (μόνο όπου δεν είναι το αρχικό της θέσης). */
var HAVE='alkyon-ph-have';
function phIds(b){ var n=phKeys(b).length, a=[], p=b&&b.phi, ok=Array.isArray(p)&&p.length===n; for(var i=0;i<n;i++) a.push(ok?String(p[i]):(Array.isArray(p)?'m':'o')+i); return a; }
function phHaveOf(m,k){ var i=k.lastIndexOf('~'); return m[k]||'o'+(i<0?0:+k.slice(i+1)); }
function phHave(ks,ids){ var m=ls.get(HAVE,{})||{}; ks.forEach(function(k,i){ delete m[k]; if(phHaveOf(m,k)!==ids[i]) m[k]=ids[i]; }); ls.set(HAVE,m); }
/* κλειδιά όπου το αρχείο εδώ δεν είναι η φωτογραφία που λέει η εγγραφή (άλλαξε σε άλλο κινητό) */
function phStale(){ var m=ls.get(HAVE,{})||{}, o={}; raw('bites').forEach(function(b){ if(!b||!Array.isArray(b.phi)) return; var ks=phKeys(b); if(b.phi.length!==ks.length) return; ks.forEach(function(k,i){ if(phHaveOf(m,k)!==String(b.phi[i])) o[k]={id:String(b.phi[i]),u:+b.phu||0}; }); }); return o; }
function phSame(a,b){ if(!a||!b||a.size!==b.size) return Promise.resolve(false); return Promise.all([a.arrayBuffer(),b.arrayBuffer()]).then(function(x){ var p=new Uint8Array(x[0]), q=new Uint8Array(x[1]); for(var i=0;i<p.length;i++) if(p[i]!==q[i]) return false; return true; }); }
/* το αρχείο του server γράφτηκε μετά την αλλαγή της φωτογραφίας (10′ περιθώριο για ρολόι); χωρίς κεφαλίδα → ναι */
function phFresh(rs,u){ var t=NaN; try{ t=Date.parse(rs.headers.get('last-modified')||''); }catch(e){} return !isFinite(t)||!u||t>=u-600000; }
var phTry={};
/* μικραίνει τη φωτογραφία στα 1280 px (όπως η κλασική) */
function resize(file,opt){
  return (window.createImageBitmap?createImageBitmap(file,{imageOrientation:'from-image'}):Promise.reject()).catch(function(){
    return new Promise(function(res,rej){ var im=new Image(); im.onload=function(){ res(im); }; im.onerror=rej; im.src=URL.createObjectURL(file); }); }).then(function(bmp){
    var w=bmp.width||bmp.naturalWidth, hh=bmp.height||bmp.naturalHeight, k=Math.min(1,1280/Math.max(w,hh)), c=document.createElement('canvas');
    c.width=Math.round(w*k); c.height=Math.round(hh*k); c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    /* 1.14.57: στόχος 60–80 KB (πριν ~160 KB): η ποιότητα κατεβαίνει σταδιακά μέχρι να χωρέσει· η μεγάλη πλευρά μένει 1280 px. Με opt.keep (σάρωση συντεταγμένων, μέτρηση) μένει η παλιά ποιότητα. */
    var blobAt=function(q){ return new Promise(function(res){ c.toBlob(function(b){ res(b); },'image/jpeg',q); }); };
    if(opt&&opt.keep) return blobAt(0.82);
    var QS=[0.72,0.62,0.54,0.46], i=0, step=function(){ return blobAt(QS[i]).then(function(b){ if(!b||b.size<=82000||i>=QS.length-1) return b; i++; return step(); }); };
    return step().then(function(b){ /* πολύ «φορτωμένη» φωτογραφία που δεν χωρά ούτε έτσι: μία φορά στα 1024 px */ if(!b||b.size<=110000||Math.max(c.width,c.height)<=1024) return b;
      var k2=1024/Math.max(c.width,c.height), c2=document.createElement('canvas'); c2.width=Math.round(c.width*k2); c2.height=Math.round(c.height*k2); c2.getContext('2d').drawImage(c,0,0,c2.width,c2.height);
      return new Promise(function(res){ c2.toBlob(function(x){ res(x&&x.size<b.size?x:b); },'image/jpeg',0.6); }); }); });
}

/* ---------- λογαριασμός ---------- */
function S(){ var s=ls.get('alkyon-sess',null); return s&&s.access_token?s:null; }
var outing=false; /* v31z545: κατά την αποσύνδεση δεν ξαναγράφεται συνεδρία από ανανέωση που ήταν ήδη σε εξέλιξη */
function setSess(j,prev){
  if(outing&&prev) return prev; /* 1.4.5: μπλοκάρει μόνο ανανέωση παλιάς συνεδρίας· νέα σύνδεση αμέσως μετά την αποσύνδεση περνά */
  if(!prev) outing=false;
  var s={access_token:j.access_token,refresh_token:j.refresh_token,exp:Date.now()+((j.expires_in||3600)-60)*1000,uid:(j.user&&j.user.id)||(prev&&prev.uid),email:(j.user&&j.user.email)||(prev&&prev.email),
    name:(j.user&&j.user.user_metadata&&(j.user.user_metadata.name||j.user.user_metadata.full_name))||(prev&&prev.name)||''};
  ls.set('alkyon-sess',s); if(!prev) loginN++; commOwn(s.uid); try{ if(clrFinish()) fMark(s); }catch(e){} /* m14: από την πρώτη στιγμή γραμμένο ποιανού είναι ό,τι ακολουθεί, και χωρίς σήμα */ B.emit('store','alkyon-sess'); return s;
}
function auth(path,body){ return fetch(URL_+'/auth/v1/'+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok) throw new Error(j.msg||j.error_description||j.message||j.error||('HTTP '+r.status)); return j; }); }); }
/* m-sync-fix (Dinos 23/12/2026 22:10, Μ12.17): ΜΙΑ ανανέωση σύνδεσης τη φορά. Πριν, ensure() και ο κλάδος 401 του rest() ζητούσαν νέο token
   ο καθένας μόνος του· δύο μαζί (π.χ. περιοδική ερώτηση + συγχρονισμός τη στιγμή που λήγει) → ο δεύτερος έστελνε ήδη χρησιμοποιημένο refresh token
   → «Η σύνδεση έληξε» χωρίς λόγο. Τώρα: όλοι περιμένουν το ίδιο αίτημα· αν κάποιος άλλος ανανέωσε ήδη, χρησιμοποιείται η νέα συνεδρία χωρίς αίτημα·
   η απάντηση γράφεται μόνο αν η συνεδρία είναι ακόμη αυτή που ρώτησε (όχι μετά από αποσύνδεση ή άλλον λογαριασμό). Όποιος περιμένει σταματά στα 15″,
   αλλά το ίδιο το αίτημα ΔΕΝ ακυρώνεται (αν απαντήσει αργότερα, το νέο token κρατιέται)· μετά από 60″ επιτρέπεται νέα προσπάθεια. */
var refP=null, REF_MS=15000, REF_DROP=60000;
function refresh(from){
  var cur=S(); if(!cur) return Promise.reject(new Error('no session'));
  if(from&&cur.access_token!==from.access_token&&Date.now()<cur.exp) return Promise.resolve(cur);
  if(!refP){
    var sent=cur.refresh_token, uid0=cur.uid, p=auth('token?grant_type=refresh_token',{refresh_token:sent}).then(function(j){
      var now=S(); if(!now||now.uid!==uid0) throw new Error('no session');   /* αποσύνδεση ή άλλος λογαριασμός στο μεταξύ: ποτέ η συνεδρία άλλου σε αίτημα που τρέχει */
      if(now.refresh_token!==sent) return now; return setSess(j,now);
    },function(e){ /* το token απορρίφθηκε, αλλά κάποιος άλλος (άλλη καρτέλα) έχει ήδη γράψει νεότερη συνεδρία του ίδιου λογαριασμού: αυτή ισχύει */
      var now=S(); if(now&&now.uid===uid0&&now.refresh_token!==sent&&Date.now()<now.exp) return now; throw e; });
    refP=p; var clr=function(){ if(refP===p) refP=null; }; p.then(clr,clr); setTimeout(clr,REF_DROP);
  }
  return within(refP,REF_MS);
}
function ensure(){ var s=S(); if(!s) return Promise.reject(new Error('no session')); if(Date.now()<s.exp) return Promise.resolve(s); return refresh(null); }
function H(s,extra){ var h={apikey:KEY,'Content-Type':'application/json',Authorization:'Bearer '+(s?s.access_token:KEY)}; for(var k in (extra||{})) h[k]=extra[k]; return h; }
/* m14 (Μ13.45): opt.as = το αίτημα φεύγει ΜΟΝΟ με αυτόν τον λογαριασμό (διαγραφή λογαριασμού, συμμετοχή, αντίγραφο)· άλλαξε στο μεταξύ → σφάλμα, κανένα αίτημα */
function asOk(s,as){ if(as!==undefined&&(!s||s.uid!==as||(S()||{}).uid!==as)) throw new Error('account changed'); return s; }
function rest(path,opt){ opt=opt||{}; return ensure().then(function(s){ asOk(s,opt.as); var o=Object.assign({},opt,{headers:H(s,opt.headers)}); delete o.as; return fetch(URL_+'/rest/v1/'+path,o).then(function(r){
  if(r.status===401) return refresh(s).then(function(s2){ if(s2&&s2.uid!==s.uid) throw new Error('sync: account changed'); /* m-signout-safe: ποτέ το αίτημα του ενός με τη σύνδεση του άλλου */ asOk(s2,opt.as); o.headers=H(s2,opt.headers); return fetch(URL_+'/rest/v1/'+path,o); });
  return r; }).then(function(r){ if(!r.ok) return r.text().then(function(t){ throw new Error('HTTP '+r.status+' '+t.slice(0,120)); }); return r; }); }); }
function storage(method,path,body,type,as){ return ensure().then(function(s){ asOk(s,as); var h={apikey:KEY,Authorization:'Bearer '+s.access_token}; if(type){ h['Content-Type']=type; h['x-upsert']='true'; } return fetch(URL_+'/storage/v1/object/'+path,{method:method,headers:h,body:body}); }); }
function errText(e){
  var m=String(e&&e.message||e);
  if(/Invalid login/i.test(m)) return T('Λάθος email ή κωδικός.','Wrong email or password.');
  if(/already registered/i.test(m)) return T('Αυτό το email είναι ήδη εγγεγραμμένο. Πάτα «Σύνδεση».','This email is already registered. Tap “Sign in”.');
  if(/Email not confirmed/i.test(m)) return T('Επιβεβαίωσε πρώτα το email σου (δες τα εισερχόμενα).','Confirm your email first (check your inbox).');
  if(/least 6|weak|Password should/i.test(m)) return T('Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.','The password needs at least 6 characters.');
  if(/valid email|invalid format/i.test(m)) return T('Γράψε έγκυρο email.','Enter a valid email.');
  if(/rate limit|too many/i.test(m)) return T('Πολλές προσπάθειες. Δοκίμασε ξανά σε λίγο.','Too many attempts. Try again shortly.');
  if(/Failed to fetch|NetworkError|Load failed/i.test(m)) return T('Δεν υπάρχει σύνδεση στο διαδίκτυο.','No internet connection.');
  return T('Σφάλμα: ','Error: ')+m;
}
function signIn(email,pw){ return auth('token?grant_type=password',{email:email,password:pw}).then(function(j){ setSess(j,null); return sync(true); }); }
/* 1.4.3: η διεύθυνση επιστροφής πάει στο ?redirect_to= (όπως στην κλασική)· μέσα στο σώμα την αγνοεί το Supabase και έστελνε στο Site URL */
function lang(){ return window.LANG==='en'?'en':'el'; }
function signUp(email,pw,name){ var dt={lang:lang()}; if(name) dt.name=String(name).slice(0,40); /* 1.14.13: όνομα από την εγγραφή (το βλέπουν οι φίλοι) */ return auth('signup?redirect_to='+encodeURIComponent(site()),{email:email,password:pw,data:dt}) /* 1.5.1: η γλώσσα για το email επιβεβαίωσης */.then(function(j){ if(j.access_token){ setSess(j,null); return sync(true).then(function(){ return 'in'; }); }
  /* 1.9.60: το email έχει ήδη επιβεβαιωμένο λογαριασμό: το Supabase απαντά «ok» χωρίς identities και ΔΕΝ στέλνει email. Πριν, η εφαρμογή περίμενε κωδικό που δεν θα ερχόταν. */
  var u=j&&(j.user||j); if(u&&Array.isArray(u.identities)&&u.identities.length===0) return 'exists';
  return 'confirm'; }); }
/* 1.4.0: κωδικός από το email, «Ξέχασα τον κωδικό», σύνδεσμος από email, νέος κωδικός (πριν ήταν μόνο στην κλασική) */
function site(){ if(window.AKN) return window.AKN.site; /* 1.12.0: στην εφαρμογή Android οι σύνδεσμοι των email πάνε στο alkyonfishing.com */ return location.origin+location.pathname.replace(/v4\/.*$/,''); }
function verify(type,email,token){ return auth('verify',{type:type,email:email,token:token}).then(function(j){ if(!j.access_token) throw new Error('Invalid token'); setSess(j,null); return sync(true); }); }
function recover(email){ return auth('recover?redirect_to='+encodeURIComponent(site()),{email:email}); }
function resend(email){ return auth('resend?redirect_to='+encodeURIComponent(site()),{type:'signup',email:email}); }
function fromLink(p){ return fetch(URL_+'/auth/v1/user',{headers:{apikey:KEY,Authorization:'Bearer '+p.access_token}}).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(u){
  if(!r.ok) throw new Error(u.msg||u.message||('HTTP '+r.status)); setSess({access_token:p.access_token,refresh_token:p.refresh_token,expires_in:+p.expires_in||3600,user:u},null); return sync(true); }); }); }
/* 1.5.0: σύνδεση με Google (OAuth του Supabase). Το κουμπί φαίνεται μόνο αν ο πάροχος είναι ενεργός στο Supabase (/auth/v1/settings). */
function providers(){ var c=ls.get('alkyon-v4-authprov',null); if(c&&Date.now()-c.t<6*3600e3) return Promise.resolve(c.p);
  return fetch(URL_+'/auth/v1/settings',{headers:{apikey:KEY}}).then(function(r){ return r.ok?r.json():{}; }).then(function(j){ var p=(j&&j.external)||{}; ls.set('alkyon-v4-authprov',{t:Date.now(),p:p}); return p; }).catch(function(){ return (c&&c.p)||{}; }); }
function oauthUrl(pv){ return URL_+'/auth/v1/authorize?provider='+encodeURIComponent(pv)+'&redirect_to='+encodeURIComponent(window.AKN?window.AKN.oauthReturn:site()); /* 1.12.0: στην εφαρμογή γυρίζει με com.alkyonfishing.app://auth/ */ }
function setPassword(pw){ return ensure().then(function(s){ return fetch(URL_+'/auth/v1/user',{method:'PUT',headers:H(s),body:JSON.stringify({password:pw})}).then(function(r){ if(!r.ok) return r.json().catch(function(){ return {}; }).then(function(j){ throw new Error(j.msg||j.message||('HTTP '+r.status)); }); }); }); }
/* v31z545: αποσύνδεση που ολοκληρώνεται πάντα: συγχρονισμός (έως 12″), αποσύνδεση στον server (έως 5″), μετά καθαρισμός.
   opt.wipe: σβήνει και τα δεδομένα από αυτό το κινητό, ΜΟΝΟ αν ο συγχρονισμός πέτυχε (μένουν στον λογαριασμό). Επιστρέφει {wiped, synced, photos: φωτογραφίες που δεν ανέβηκαν}. */
function within(p,ms){ return Promise.race([p,new Promise(function(_,rej){ setTimeout(function(){ rej(new Error('timeout')); },ms); })]); }
/* m-signout-safe (25/12/2026): το σβήσιμο από το κινητό θέλει ΑΠΟΔΕΙΞΗ ότι ανέβηκαν όλα, όχι απλώς «κανένα σφάλμα». Πριν, χωρίς σύνδεση το sync() επέστρεφε χωρίς σφάλμα και
   σβήνονταν και όσα δεν είχαν ανέβει. unsent(): εγγραφές, διαγραφές και ρυθμίσεις (μαζί σχέδια και στόχοι) που δεν ανέβηκαν. */
function unsent(){ if(SM.missing||(S()&&ls.get(ABOX+S().uid,null))) return true;
  if(KINDS.some(function(k){ return raw(k).some(SM.dirtyRec); })||tombs().some(SM.dirtyTomb)) return true;
  var st=ls.get(SETST,{})||{}, bl=setBlob(); return !!st.p||(Object.keys(bl).length>0&&st.h!==setHash(bl)); }
/* φωτογραφία που υπάρχει εδώ αλλά δεν ανέβηκε: μετά το σβήσιμο των εγγραφών θα περνούσε για ανεβασμένη και δεν θα έφτανε ποτέ στον λογαριασμό */
function photosUnsent(){ var pup=ls.get('alkyon-pup',{})||{}, n=0, p=Promise.resolve();   /* → πόσες (−1 = δεν μπόρεσε να ελέγξει) */
  raw('bites').forEach(function(b){ phKeys(b).forEach(function(k){ if(!pup[k]) p=p.then(function(){ return Photos.get(k).then(function(bl){ if(bl) n++; }); }); }); });
  return p.then(function(){ return n; },function(){ return -1; }); }
/* σχέδια και στόχοι: τα διαβάζει από τον λογαριασμό πριν σβηστούν. Το σημάδι των ρυθμίσεων δεν αρκεί: αν ο λογαριασμός δεν τα είχε ποτέ (π.χ. ρυθμίσεις από άλλο κινητό χωρίς σχέδια),
   το κινητό τα θεωρούσε ανεβασμένα. Λείπουν από εκεί → ανεβαίνουν και ξαναδιαβάζονται. Σύγκριση χωρίς σειρά κλειδιών (η βάση την αλλάζει). */
function canon(v){ return Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().filter(function(k){ return v[k]!==undefined; }).map(function(k){ return JSON.stringify(k)+':'+canon(v[k]); }).join(',')+'}':JSON.stringify(v===undefined?null:v); }
/* ό,τι φεύγει μαζί με τις εγγραφές. Σκάφος και Εργαλεία είναι οι καθρέφτες των εγγραφών vessels / gear: αν έμεναν, η επόμενη εκκίνηση τις ξανάφτιαχνε (μισές, με νεότερη ώρα) και πατούσαν
   τις πλήρεις του λογαριασμού ή πήγαιναν στον επόμενο. FRESH: ως τον πρώτο συγχρονισμό δεν φτιάχνονται εγγραφές από ό,τι έμεινε (vessels.js migrate, gear-view.js gearSync) */
var WIPES=['alkyon-v4-plans','alkyon-v4-goals','alkyon-boat','alkyon-gear'], FRESH='alkyon-v4-wiped';
function setsProof(again){ var K=WIPES.filter(function(k){ var v=ls.get(k,null); return v!==null&&canon(v)!=='[]'&&canon(v)!=='{}'; }); if(!K.length) return Promise.resolve(true);
  return rest('records?select=data,deleted&user_id=eq.'+encodeURIComponent(S().uid)+'&kind=eq.settings&id=in.('+encodeURIComponent('"main"')+')').then(function(r){ return r.json(); }).then(function(a){
    var d=a&&a[0]&&!a[0].deleted&&a[0].data||{}, bad=K.filter(function(k){ return canon(d[k])!==canon(ls.get(k,null)); }); if(!bad.length) return true; if(again) return false;
    if(bad.some(function(k){ return d[k]===undefined||d[k]===null; })){ var st=ls.get(SETST,{})||{}; st.h=''; ls.set(SETST,st); }
    return syncAll().then(function(y){ return y?setsProof(true):false; }); }); }
/* ένας ΝΕΟΣ συγχρονισμός που ολοκληρώθηκε (όχι αυτός που έτρεχε ήδη: δεν έχει ό,τι γράφτηκε αφού ξεκίνησε)· αν κάτι γράφτηκε στο μεταξύ, άλλος ένας */
function syncAll(){ var n0=0, ran=function(){ return syncOk>n0&&!state.err; }, go=function(){ n0=syncOk; return sync(true); };
  return Promise.resolve(busy).then(go).then(function(){ return ran()&&unsent()?go():null; }).then(function(){ return ran()&&!unsent(); }); }
function signOut(opt){ opt=opt||{}; var s=S(), ok=false, ph=0;
  var done=function(){ outing=true; clearTimeout(timer);
    var wiped=false; if(opt.wipe&&ok&&!ph&&!busy&&!unsent()){ try{ KINDS.forEach(function(k){ localStorage.removeItem(lk(k)); }); ['alkyon-tomb','alkyon-sync-cur','alkyon-vessels-mir','alkyon-gearrec-mh'].concat(WIPES).forEach(function(k){ localStorage.removeItem(k); }); /* το alkyon-pup μένει: οι φωτογραφίες μένουν στο κινητό, και μόνο αυτό ξέρει ποιες έχουν ανέβει */ ls.set(FRESH,1); setsFresh(); wiped=true; meForget(s&&s.uid); }catch(e){} }
    loginN++; try{ foreignOut(); }catch(e){} /* βγαίνει όποιος έγραψε σε ξένο κινητό: τα δικά του στο κουτί του */ commOwn(''); ls.set('alkyon-sess',null); if(B.wxStore) B.wxStore.out(s&&s.uid); /* m-map-offwx: ο αποθηκευμένος καιρός του Χάρτη φεύγει μόνο με ρητή Αποσύνδεση· σε έξοδο, στο τέλος της */ try{ localStorage.removeItem('alkyon-sess'); localStorage.removeItem('alkyon-last'); }catch(e){}
    state={t:0,msg:'',err:false}; B.emit('store','alkyon-sess'); B.emit('sync',state); setTimeout(function(){ outing=false; },15000); return {wiped:wiped,synced:ok,photos:ph}; };
  return within(syncAll().then(function(y){ return y&&opt.wipe?photosUnsent().then(function(n){ ph=n; return n?y:setsProof(); }):y; }),12000).then(function(y){ ok=!!y; },function(){ ok=false; })
    .then(function(){ if(B.pushDrop) return within(B.pushDrop(),7500).catch(function(){}); })   /* m-push-out: όσο ισχύει ακόμη η σύνδεση */
    .then(function(){ clearTimeout(timer); if(!s) return; return within(fetch(URL_+'/auth/v1/logout',{method:'POST',headers:H(s)}),5000).catch(function(){}); }).then(done,done); }
function setName(n){ return ensure().then(function(s){ return fetch(URL_+'/auth/v1/user',{method:'PUT',headers:H(s),body:JSON.stringify({data:{name:n}})}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); var c=S(); if(!c||c.uid!==s.uid) return; c.name=n; ls.set('alkyon-sess',c); B.emit('store','alkyon-sess'); }); }); }   /* m-sync-fix: πάνω στην ΤΩΡΙΝΗ συνεδρία του ίδιου λογαριασμού· μετά από αποσύνδεση ή άλλον λογαριασμό δεν γράφεται τίποτα */

/* ---------- συγχρονισμός ---------- */
var busy=null, syncOk=0 /* πόσοι συγχρονισμοί ολοκληρώθηκαν */, again=false, timer=0, state={t:ls.get('alkyon-last',0),msg:'',err:false};
function iso(ms){ return new Date(ms).toISOString(); }
/* 1.4.5: σε ποιον λογαριασμό ανήκουν τα δεδομένα του κινητού. Αν συνδεθείς με άλλον λογαριασμό και υπάρχουν δεδομένα του προηγούμενου,
   ο συγχρονισμός σταματά και ρωτά: χωριστά (σβήνονται από το κινητό, μένουν στον παλιό λογαριασμό) ή μαζί (μπαίνουν και στον νέο). */
var OWN='alkyon-owner', CUR='alkyon-sync-cur';
function localCount(){ return KINDS.reduce(function(n,k){ return n+raw(k).filter(function(o){ return !o.deleted; }).length; },0); }
function owner(){ return ls.get(OWN,null); }
/* m14 (Μ13.43, ⚠ απόρρητο): ό,τι υπάρχει στο κινητό ανήκει σε ΕΝΑΝ λογαριασμό. Πριν, μετρούσαν μόνο ψάρια / έξοδοι / σημεία / εξοπλισμός: σκάφη, ριξιές, κουτιά, ρυθμίσεις, τοποθεσίες και σχέδια
   του Α περνούσαν χωρίς ερώτηση στον Β (αμέσως, ή με την πρώτη του αλλαγή). Τώρα: υπάρχει έστω μία εγγραφή → ερώτηση· μόνο ρυθμίσεις → φεύγουν από το κινητό χωρίς ερώτηση.
   Όσα του Α ΔΕΝ είχαν ανέβει φυλάγονται εδώ (alkyon-acct-box~<uid>) και ξαναμπαίνουν μόνο όταν συνδεθεί πάλι ο ίδιος· πριν, το «Κράτα τα χωριστά» τα έσβηνε.
   Κανόνας (Dot, DOT-M14-REVIEW-01): καμία αποστολή και καμία παραχώρηση όσο η ιδιοκτησία δεν είναι ΓΡΑΜΜΕΝΗ. Το σημάδι (OWN) δεν σβήνεται ποτέ όταν αποτύχει η αλλαγή του: μένει ο παλιός ιδιοκτήτης και ο συγχρονισμός περιμένει.
   OCLR = αλλαγή σε εξέλιξη {from,to,…}: γράφεται πριν από το OWN. Το OWN είναι η στιγμή της απόφασης· αν κλείσει η εφαρμογή πριν από αυτό, δεν έγινε τίποτα, αν κλείσει μετά, η αλλαγή τελειώνει στο επόμενο άνοιγμα.
   OFOR = ό,τι γράφει ο συνδεδεμένος όσο το κινητό ανήκει σε άλλον {src,u,ids,set}: δικά του νέα ids και πώς ήταν οι ρυθμίσεις πριν μπει. Έτσι, αν γυρίσει ο Α χωρίς να ξαναμπεί ο Β, τα του Β πάνε στο κουτί του Β, όχι στον Α. */
var OCLR='alkyon-owner-clr', OFOR='alkyon-owner-foreign', askTok=null, loginN=0;
function rmk(k){ try{ localStorage.removeItem(k); }catch(e){} return localStorage.getItem(k)===null; }
function ownerCheck(s){ commOwn(s.uid); if(!clrFinish()) return 'full'; var o=owner(), f=fGet();
  if(o&&o.uid&&o.uid!==s.uid){ if(localCount()||o.del||!takeOver(s,'separate',false)){ fMark(s); return 'ask'; } }   /* del: ο λογαριασμός διαγράφηκε, ό,τι έμεινε υπάρχει μόνο εδώ → ποτέ σιωπηλά */
  else { if(f&&f.u!==s.uid&&!foreignOut()) return 'full'; if(!setOwner(s)) return 'full'; rmk(OFOR); }   /* κινητό χωρίς ιδιοκτήτη: από την πρώτη σύνδεση, όχι από τον πρώτο συγχρονισμό που πέτυχε */
  return acctBack(s.uid)?'ok':'full'; }
/* οι οθόνες το μαθαίνουν αφού τελειώσει η αλλαγή, ποτέ στη μέση της */
function acctTell(){ setTimeout(function(){ setKeys().concat(KINDS.map(lk)).forEach(function(k){ B.emit('store',k); }); },0); }
/* ανήκουν τα δεδομένα του κινητού στον συνδεδεμένο; Όποιος στέλνει κάτι δικό του έξω από τον συγχρονισμό (συμμετοχή, αντίγραφο, ειδοποιήσεις) ρωτά πρώτα εδώ. Χωρίς γραμμένο ιδιοκτήτη: όχι */
function mine(uid){ var s=S(), o=owner(); return !!s&&(uid===undefined||s.uid===uid)&&!!o&&o.uid===s.uid&&!o.del&&ls.get(OCLR,null)===null&&!mixed(s.uid,o.uid); }
/* στο κινητό υπάρχουν ακόμη όσα έγραψε άλλος (δεν χώρεσε το κουτί του ή δεν σβήστηκε το σημάδι): ως τότε τα δεδομένα είναι μικτά και δεν στέλνονται πουθενά */
function mixed(u,src){ var f=ls.get(OFOR,null); return !!f&&f.u!==u&&f.src===src; }
function setOwner(s){ var o=owner(); if(o&&o.uid===s.uid&&!o.del) return true; try{ strictSet(OWN,{uid:s.uid,email:s.email||'',at:Date.now()}); }   /* at: γράφτηκε από αυτή την έκδοση (v4/trip.js tripBind) */
 catch(e){ return false; } o=owner(); return !!o&&o.uid===s.uid&&!o.del; }
/* ο λογαριασμός u δεν υπάρχει πια: ό,τι έμεινε στο κινητό δεν υπάρχει πουθενά αλλού → όλα μετρούν ως «δεν ανέβηκαν», και ο επόμενος λογαριασμός ρωτιέται πάντα */
function ownerGone(u){ var o=owner(); if(!o||o.uid!==u) return; resetSyncMarks(); rmk(SETST); ls.set(OWN,{uid:u,email:o.email||'',at:o.at||Date.now(),del:1}); }
function fGet(){ var f=ls.get(OFOR,null), o=owner(); if(!f) return null; if(f.src!==(o&&o.uid||'')){ rmk(OFOR); return null; } return f; }
function fKeys(){ return setKeys().filter(function(k){ return k!=='alkyon-trip-live'; }).concat(LOCALK); }
function rawSnap(){ var r={}; fKeys().forEach(function(k){ r[k]=localStorage.getItem(k); }); return r; }
/* πριν γραφτεί κάτι με συνδεδεμένο που δεν είναι ο ιδιοκτήτης: μένει γραμμένο ότι είναι δικό του. → false: δεν γράφτηκε, άρα ούτε η εγγραφή πρέπει να γραφτεί */
function fMark(s,k,ids,recs){ if(!s) return true; var o=owner(), f=fGet(); if(o&&o.uid===s.uid) return !f||f.u===s.uid||foreignOut();   /* γύρισε ο ιδιοκτήτης: τα ξένα φεύγουν πριν γράψει ο ίδιος κάτι */
  if(f&&f.u!==s.uid){ if(!foreignOut()) return false; f=null; }
  if(!(o&&o.uid)&&setOwner(s)){ rmk(OFOR); return true; }
  var ch=!f; if(!f) f={src:o&&o.uid||'',u:s.uid,ids:{},set:rawSnap()};
  if(ids){ var a=f.ids[k]=f.ids[k]||[], R=raw(k), D=tombs(), G=k==='stock'?raw('tackle'):[], his=f.ids.tackle||[];
    /* εγγραφή που υπήρχε (ή που έσβησε ο ιδιοκτήτης) είναι του ιδιοκτήτη: δεν αλλάζει, δεν σβήνεται και δεν μετακινείται πριν από ρητή επιλογή */
    if(ids.some(function(id){ return a.indexOf(id)<0&&(R.some(function(x){ return x&&x.id===id; })||D.some(function(t){ return t&&t.k===k&&t.id===id; })); })
      ||(recs||[]).some(function(x){ return G.some(function(y){ return y&&x&&x.tk===y.id&&his.indexOf(y.id)<0; }); })){ if(o&&o.uid) ownNo=Date.now(); return false; }
    ids.forEach(function(id){ if(a.indexOf(id)<0){ a.push(id); ch=true; } }); }
  if(!ch) return true; try{ strictSet(OFOR,f); return true; }catch(e){ return false; } }
var ownNo=0;   /* πότε αρνήθηκε αλλαγή σε στοιχείο του ιδιοκτήτη */
function canSave(k,ids,recs){ ownNo=0; return clrFinish()&&fMark(S(),k,ids,recs); }
function ownTell(){ setTimeout(function(){ try{ B.toast(T('Δεν άλλαξε: ανήκει στον προηγούμενο λογαριασμό.','Not changed: it belongs to the previous account.'),7000,{label:T('Διάλεξε','Choose'),fn:function(){ sync(true); }}); }catch(e){} },60); }   /* μετά το μήνυμα της οθόνης που το ζήτησε */
/* ρυθμίσεις, όσο το κινητό ανήκει σε άλλον: ό,τι προσθέτει ή ορίζει ο συνδεδεμένος κρατιέται για τον ίδιο· αλλαγή ή σβήσιμο σε στοιχείο λίστας του ιδιοκτήτη θα χανόταν στην επιστροφή του → δεν γράφεται, και το λέει */
function loses(a,b){ if(a===null||a===undefined) return false; if(b===null||b===undefined) return true; if(Array.isArray(a)) return a.some(function(x){ return !(Array.isArray(b)&&b.some(function(y){ return canon(y)===canon(x); })); });
  return typeof a==='object'&&typeof b==='object'?Object.keys(a).some(function(k){ return loses(a[k],b[k]); }):false; }
var fSet=null;
function setOK(k,v){ if(!fSet){ if(!SETS||!COMMK||!LOCALK) return true; fSet={}; fKeys().forEach(function(x){ fSet[x]=1; }); } if(!fSet[k]) return true; var s=S(), o=owner(); if(!s||!(o&&o.uid!==s.uid||mixed(s.uid,o&&o.uid||''))) return true; var tap=!navigator.userActivation||navigator.userActivation.isActive, f, a=null;
  if(!clrFinish()||!fMark(s)){ if(tap) setTimeout(function(){ try{ B.toast(T('Δεν αποθηκεύτηκε: ο χώρος της εφαρμογής στο κινητό γέμισε.','Not saved: the app storage on your phone is full.'),6000); }catch(e){} },60); return false; }
  f=fGet(); if(!f||f.u!==s.uid||k==='alkyon-limits') return true; try{ a=JSON.parse(f.set[k]===undefined?null:f.set[k]); }catch(e){} if(!loses(a,v)) return true; if(tap) ownTell(); return false; }
var set0=ls.set; ls.set=function(k,v){ return setOK(k,v)?set0.call(ls,k,v):false; };
/* m14 (DOT-M14-FINAL3 / CLOSE3, ⚠ ασφάλεια / απόρρητο): κάθε λογαριασμός έχει ΔΙΚΗ ΤΟΥ θέση στο κινητό για την έξοδο και ό,τι δείχνει πού ήταν. Τα σκέτα κλειδιά ανήκουν σε ΕΝΑΝ (TSB), οι άλλοι έχουν «κλειδί~uid», είτε τρέχει έξοδος είτε έχει τελειώσει:
   τίποτα του Α δεν αντιγράφεται, δεν μετακινείται και δεν το βλέπει οθόνη, αντίγραφο ή αίτημα του Β. MOB και συναγερμός άγκυρας μένουν κοινά (ασφάλεια).
   Αποσυνδεδεμένος = ο τελευταίος που ήταν μέσα (TSW): συνεδρία που έληξε συνεχίζει τη δική του έξοδο. Αν δεν γράφτηκε ποιος ήταν, το παλιό όνομα σβήνεται: άγνωστος ('-'), βλέπει μόνο κενή θέση */
var TSK={}, TSC=['alkyon-v4-pos','alkyon-v4-mapview','alkyon-fc7','alkyon-direct'] /* θέσεις χωρίς όνομα */, TSW='alkyon-trip-who', TSB='alkyon-trip-base', tsU='', tsP={r:null,v:null};
['alkyon-safe','alkyon-track','alkyon-trprof','alkyon-tscore','alkyon-limits-hold','alkyon-trip-wend','alkyon-trip-live' /* ανεβαίνει στις ρυθμίσεις του λογαριασμού για το ρολόι */].concat(TSC).forEach(function(k){ TSK[k]=1; });
function tsSes(){ return B.cloud&&B.cloud.session?B.cloud.session():S(); }   /* ίδια πηγή με το v4/trip.js */
function tsPut(k,v){ try{ localStorage.setItem(k,v); if(localStorage.getItem(k)===v) return true; }catch(e){} try{ localStorage.removeItem(k); }catch(e){} return false; }
function tsSafe(){ var r=localStorage.getItem('alkyon-safe'); if(r!==tsP.r){ tsP.r=r; tsP.v=null; try{ tsP.v=JSON.parse(r); }catch(e){} } return tsP.v||{}; }
/* ποιανού είναι η έξοδος s: '' = ξεκίνησε χωρίς λογαριασμό σε κινητό χωρίς ιδιοκτήτη · '?' = άγνωστου */
function tsOwn(s){ if(s.tuid) return s.tuid; if(s.tuid==='') return s.gown||''; if(s.naU) return s.naU; var o=owner(); return o&&!o.at&&!o.del&&o.uid&&!ls.get('alkyon-trip-pendmig',0)?o.uid:'?'; }
/* ονόματα που γράφει το ίδιο το περιεχόμενο των σκέτων κλειδιών, με σειρά βεβαιότητας (άγνωστη έξοδος → ο ιδιοκτήτης του κινητού· δεν στέλνεται ούτε δένεται με κανέναν, v4/trip.js) */
function tsSeen(){ var s=tsSafe(), o=(owner()||{}).uid||'', w=s.id?tsOwn(s):''; return [w==='?'?'':w,s.cuid||'',o].filter(Boolean); }
function tsMe(){ var u=(tsSes()||{}).uid||'', w; if(u){ tsU=u; if(localStorage.getItem(TSW)!==u) tsPut(TSW,u); return u; } if(tsU) return tsU; w=localStorage.getItem(TSW); if(w) return w;
  if(localStorage.getItem(TSB)!==null) return '-'; return tsSeen()[0]?'-':''; }   /* DOT-398-FINAL-1: χωρίς συνεδρία και χωρίς γραμμένο «ποιος ήταν μέσα» δεν μαντεύουμε ποτέ από την έξοδο που έμεινε (ίσως το κινητό αρνήθηκε να γράψει τον Β): κενή θέση· ο ιδιοκτήτης τη βρίσκει με σύνδεση */
function tsBase(me){ var b=localStorage.getItem(TSB), a; if(b) return b; a=tsSeen(); b=a[0]||(me==='-'?'':me); if(!b) return '';
  if(tsPut(TSB,b)&&a.some(function(x){ return x!==b; })) tsClean();   /* παλιά έκδοση με δύο λογαριασμούς: δεν ξέρουμε ποιανού είναι οι σκέτες θέσεις */ return b; }
function tsClean(){ TSC.forEach(function(k){ try{ if(k==='alkyon-direct'&&tsMob()) return; localStorage.removeItem(k); }catch(e){} }); }
function tsMob(){ try{ return !!(JSON.parse(localStorage.getItem('alkyon-direct'))||{}).mob; }catch(e){ return false; } }
function tsSlot(){ var me='-'; try{ me=tsMe(); return !me||tsBase(me)===me?'':'~'+me; }catch(e){ return '~'+me; } }
function tsKey(k){ if(!TSK[k]) return k; var x=tsSlot(); return x&&k==='alkyon-direct'&&tsMob()?k:k+x; }   /* πλοήγηση προς MOB: κοινή */
/* ο λογαριασμός u διαγράφηκε: φεύγει η θέση του, εκτός από έξοδο που τρέχει ή δεν έχει γραφτεί ακόμη */
function tsDrop(u){ var b=localStorage.getItem(TSB)===u, x=b?'':'~'+u, s=null; try{ s=JSON.parse(localStorage.getItem('alkyon-safe'+x)); }catch(e){} if(s&&(s.active||s.recw)) return; if(b) tsClean(); Object.keys(TSK).forEach(function(k){ if(!b||TSC.indexOf(k)<0) rmk(k+x); }); if(b) rmk(TSB); }
/* τα σκέτα κλειδιά αλλάζουν ιδιοκτήτη, μόνο αφού ο server έδειξε ότι η άγνωστη έξοδος που έχουν είναι του u (v4/trip.js claimLive) */
function tsTake(u){ if(!tsPut(TSB,u)) return false; tsClean(); Object.keys(TSK).forEach(function(k){ rmk(k+'~'+u); }); return true; }
function tsOthers(){ var cur='alkyon-safe'+tsSlot(), a=[], i, k, s; try{ for(i=0;i<localStorage.length;i++){ k=localStorage.key(i); if(k===cur||!/^alkyon-safe(~|$)/.test(k)) continue; s=null; try{ s=JSON.parse(localStorage.getItem(k)); }catch(e){} if(s&&s.id) a.push({k:k,s:s}); } }catch(e){} return a; }
(function(){ var g=ls.get, r=ls.raw, w=ls.set; ls.get=function(k,d){ return g.call(ls,tsKey(k),d); }; if(r) ls.raw=function(k){ return r.call(ls,tsKey(k)); }; ls.key=tsKey;
  ls.set=function(k,v){ if(k==='alkyon-safe'&&v&&v.id&&tsSes()){ var o=tsOwn(v); if(o&&o!=='?'&&o!==tsMe()) return false; } return w.call(ls,tsKey(k),v); }; })();   /* έξοδος του Α δεν γράφεται ποτέ στη θέση του Β (αργή απάντηση μετά την αλλαγή λογαριασμού) */
/* τι πρόσθεσε ο b πάνω στο a (ποτέ στοιχεία που είχε ήδη ο ιδιοκτήτης) */
function added(a,b){ if(Array.isArray(b)){ var A=Array.isArray(a)?a:[], r=b.filter(function(x){ return !A.some(function(y){ return canon(y)===canon(x)||(x&&y&&x.id!=null&&x.id===y.id); }); }); return r.length?r:undefined; }
  if(b&&typeof b==='object'){ var P=a&&typeof a==='object'&&!Array.isArray(a)?a:{}, o={}, n=0; Object.keys(b).forEach(function(k){ if(canon(b[k])===canon(P[k])) return; var v=added(P[k],b[k]); if(v!==undefined){ o[k]=v; n++; } }); return n?o:undefined; }
  return b===null||b===undefined||canon(a)===canon(b)?undefined:b; }
function joinV(a,b){ if(Array.isArray(a)&&Array.isArray(b)) return a.filter(function(x){ return !b.some(function(y){ return canon(y)===canon(x)||(x&&y&&x.id!=null&&x.id===y.id); }); }).concat(b); if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){ var o=Object.assign({},a); Object.keys(b).forEach(function(k){ o[k]=joinV(a[k],b[k]); }); return o; } return b; }
function addedKey(k,was,now){ if(now===null||now===was) return undefined; if(RAWS[k]) return now; var a=null,b=null; try{ b=JSON.parse(now); a=was===null?null:JSON.parse(was); }catch(e){} return k==='alkyon-limits'?(b||undefined):added(a,b); }   /* όρια: ολόκληρα, ποτέ μισά */
/* φεύγει από το κινητό ό,τι έγραψε άλλος όσο ήταν συνδεδεμένος: πρώτα γράφεται το κουτί του, μετά αλλάζει το κινητό. false → τίποτα δεν χάθηκε, ξαναγίνεται */
function foreignOut(){ var f=fGet(); if(!f) return true; var u=f.u, old=ls.get(ABOX+u,null)||{}, box={v:1,t:Date.now(),recs:Object.assign({},old.recs),tombs:old.tombs||[],loc:Object.assign({},old.loc)}, any=false, now=rawSnap(), ch=[], sets={}, has=function(k,id){ return (f.ids[k]||[]).indexOf(id)>=0; };
  if(old.sets){ box.sets=old.sets; box.st=old.st; if(old.add) box.add=1; }
  KINDS.forEach(function(k){ var a=raw(k).filter(function(x){ return x&&has(k,x.id); }).map(SM.strip); if(!a.length) return; any=true; box.recs[k]=(box.recs[k]||[]).filter(function(x){ return !a.some(function(y){ return y.id===x.id; }); }).concat(a); });
  fKeys().forEach(function(k){ if(now[k]===f.set[k]||(now[k]===null&&f.set[k]===undefined)) return; ch.push(k); var v=addedKey(k,f.set[k]===undefined?null:f.set[k],now[k]); if(v===undefined) return; any=true; if(LOCALK.indexOf(k)>=0) box.loc[k]=joinV(box.loc[k],v); else sets[k]=joinV((box.sets||{})[k],v); });
  if(Object.keys(sets).length){ box.sets=Object.assign({},box.sets,sets); if(!old.sets) box.add=1; }
  try{ if(any) strictSet(ABOX+u,box);
    KINDS.forEach(function(k){ var a=raw(k), b=a.filter(function(x){ return !(x&&has(k,x.id)); }); if(b.length!==a.length) strictSet(lk(k),withS(k,b)); });
    var tb=tombs(), t2=tb.filter(function(t){ return !has(t.k,t.id); }); if(t2.length!==tb.length) strictSet('alkyon-tomb',t2);
    ch.forEach(function(k){ var v=f.set[k]; if(v===null||v===undefined) localStorage.removeItem(k); else localStorage.setItem(k,v); });
  }catch(e){ return false; }
  if(!rmk(OFOR)) return false; acctTell(); return true; }
/* ο s γίνεται ιδιοκτήτης: 'separate' (του προηγούμενου φεύγουν, ό,τι δεν ανέβηκε στο κουτί του) ή 'merge'. false → ΤΙΠΟΤΑ δεν άλλαξε από όσα είχε ο προηγούμενος */
function takeOver(s,mode,all){ var o=owner(), from=o&&o.uid||'', f=fGet(), c;
  if((mode==='separate'||(f&&f.u!==s.uid))&&!foreignOut()) return false;
  c=mode==='merge'?{m:'merge'}:acctLeave(from,all); if(!c) return false; c.from=from; c.to=s.uid;
  try{ strictSet(OCLR,c); }catch(e){ return false; }
  if(!setOwner(s)){ rmk(OCLR); return false; }
  rmk(OFOR); return clrFinish(); }
function clrFinish(){ var c=ls.get(OCLR,null); if(!c) return true; var o=owner(); if(!o||o.uid!==c.to) return rmk(OCLR);
  if(c.m==='merge'){ if(!resetSyncMarks()||!rmk(SETST)) return false; }
  else { var K=(c.K||[]).concat(KINDS.map(lk),['alkyon-tomb'],LOCALK,HOLDK); K.forEach(rmk); if(K.some(function(k){ return localStorage.getItem(k)!==null; })) return false;
    if(c.all) wipeLocal(c.from); else { var st=ls.get(SETST,{})||{}, h=hashAt(st.h); if(h){ SETS.forEach(function(k){ if(c.K.indexOf(k)>=0) h[k]='null'; }); st.h='['+SETS.map(function(k){ return h[k]; }).join(',')+']'; if(ls.set(SETST,st)===false) rmk(SETST); } } }
  if(!rmk(OCLR)) return false; acctTell(); return true; }
var ABOX='alkyon-acct-box~', LOCALK=['alkyon-lure-bags','alkyon-tk-shop','alkyon-customtech','alkyon-mine-no','alkyon-plan-scen'] /* δικά του, δεν ανεβαίνουν ποτέ */, HOLDK=['alkyon-limits-hold','alkyon-vessels-pend','alkyon-trip-vessel-last'];
function setKeys(){ return SETS.filter(function(k){ return COMMK.indexOf(k)<0; }); }   /* της Κοινότητας τα χειρίζεται το commOwn */
function hashAt(h){ var a=null, o={}; try{ a=JSON.parse(h); }catch(e){} if(!Array.isArray(a)||a.length!==SETS.length) return null; SETS.forEach(function(k,i){ o[k]=JSON.stringify(a[i]); }); return o; }
/* ό,τι δεν έχει ανέβει: εγγραφές, διαγραφές, ρυθμίσεις (με το σημάδι τους, ώστε στην επιστροφή να ανέβουν όπως αν δεν είχε φύγει), και τα τοπικά του */
function acctPack(u){ var old=ls.get(ABOX+u,null)||{}, box={v:1,t:Date.now(),recs:old.recs||{},tombs:old.tombs||[],loc:old.loc||{}}, any=!!old.v;
  KINDS.forEach(function(k){ var a=raw(k).filter(function(x){ return x&&x.id!=null&&(SM.missing||SM.dirtyRec(x)); }).map(SM.strip); if(!a.length) return; any=true; box.recs[k]=(box.recs[k]||[]).filter(function(x){ return !a.some(function(y){ return y.id===x.id; }); }).concat(a); });
  var tb=tombs().filter(function(t){ return SM.missing||SM.dirtyTomb(t); }); if(tb.length){ any=true; box.tombs=box.tombs.filter(function(x){ return !tb.some(function(y){ return y.k===x.k&&y.id===x.id; }); }).concat(tb.map(function(t){ return {k:t.k,id:t.id,u:t.u}; })); }
  LOCALK.forEach(function(k){ var v=ls.get(k,null); if(v!==null){ any=true; box.loc[k]=v; } });
  if(old.sets){ box.sets=old.sets; box.st=old.st; }
  if(!wiped()){ var st=ls.get(SETST,{})||{}, bl=setBlob(), h=hashAt(st.h); COMMK.forEach(function(k){ delete bl[k]; });
    if(Object.keys(bl).length&&(st.p||!h||setKeys().some(function(k){ return h[k]!==JSON.stringify(bl[k]===undefined?null:bl[k]); }))){ any=true; delete st.w; box.sets=bl; box.st=st; } }
  return any?box:null; }
/* φεύγει ο προηγούμενος, πρώτο βήμα: γράφεται το κουτί του και γυρίζει τι θα σβηστεί (το σβήνει το clrFinish, μόνο αφού γραφτεί και ο νέος ιδιοκτήτης). Δεν χώρεσε → null, και τίποτα δεν έχει αγγιχτεί:
   ποτέ «σβήνω για να χωρέσει και το ξαναβάζω», γιατί μπορεί να αποτύχει και η επιστροφή. all: και ό,τι έγραψε κάποιος αποσυνδεδεμένος μετά από σβήσιμο */
function acctLeave(u,all){ var w=wiped(), st=ls.get(SETST,{})||{}, h=w&&!all?hashAt(st.h):null, bl=h?setBlob():null, box=null;
  if(!all&&w&&!h) all=true;
  var K=all||!w?setKeys():setKeys().filter(function(k){ return bl[k]!==undefined&&h[k]===JSON.stringify(bl[k]); });   /* μετά από «Σβήσε τα» μένουν μόνο όσα άλλαξαν από τότε: είναι του επόμενου */
  try{ box=acctPack(u); if(box) strictSet(ABOX+u,box); }catch(e){ return null; }
  return {K:K,all:all||!w?1:0}; }
/* γύρισε ο ίδιος: ξαναμπαίνουν όσα δεν είχαν ανέβει (νεότερη έκδοση στο κινητό ή στον server κερδίζει, όπως πάντα). Το κουτί φεύγει μόνο αφού γραφτούν όλα· δεν χώρεσαν → false και ο συγχρονισμός περιμένει */
function acctBack(u){ var box=ls.get(ABOX+u,null); if(!box||!box.v||SM.missing) return true; try{
  var st=loadSt(); KINDS.forEach(function(k){ (box.recs[k]||[]).forEach(function(r){ SM.restoreRec(st,k,r); }); });
  (box.tombs||[]).forEach(function(t){ var a=st.cache[t.k]; if(!a) return; var r=a.filter(function(x){ return x.id===t.id; })[0], o=st.tombs.filter(function(x){ return x.k===t.k&&x.id===t.id; })[0]; if((r&&(+r._u||0)>(+t.u||0))||(o&&(+o.u||0)>=(+t.u||0))) return;
    st.cache[t.k]=a.filter(function(x){ return x!==r; }); st.tombs=st.tombs.filter(function(x){ return x!==o; }).concat([{k:t.k,id:t.id,u:t.u}]); });
  storeSt(st);
  Object.keys(box.loc||{}).forEach(function(k){ if(LOCALK.indexOf(k)>=0&&ls.get(k,null)===null) strictSet(k,box.loc[k]); });
  if(box.sets&&box.add) setKeys().forEach(function(k){ var v=box.sets[k]; if(v===undefined||v===null||setGet(k)!==undefined) return; if(RAWS[k]) localStorage.setItem(k,v); else strictSet(k,v); });   /* γράφτηκαν σε ξένο κινητό: συμπληρώνουν, δεν πατούν ό,τι έχει ο λογαριασμός του */
  else if(box.sets){ setKeys().forEach(function(k){ var v=box.sets[k]; if(v===undefined||v===null) return; if(RAWS[k]) localStorage.setItem(k,v); else strictSet(k,v); }); strictSet(SETST,box.st||{}); }
  localStorage.removeItem(ABOX+u); acctTell(); return true;
  }catch(e){ return false; } }
/* m-comm-uid (Dinos 26/12/2026 11:04, Μ13.23, απόρρητο): όσα κρατά η Κοινότητα στο κινητό (αποκλεισμένοι, όσους ακολουθείς, σωσμένα, τι μοιράστηκες, τι είδες) ανήκουν σε ΕΝΑΝ λογαριασμό.
   Στην αποσύνδεση ή με άλλο λογαριασμό φυλάγονται χωριστά (alkyon-comm-box~<uid>) και ξαναβγαίνουν μόνο όταν μπει πάλι ο ίδιος.
   Ό,τι έκανες χωρίς λογαριασμό περνά στον πρώτο που συνδέεται. Συνεδρία που απλώς έληξε δεν αλλάζει τίποτα. Χωρίς σημάδι (παλιά έκδοση): ανήκουν στον λογαριασμό του κινητού (alkyon-owner). */
var COMMK=['alkyon-comm-block','alkyon-comm-blockn','alkyon-comm-follow','alkyon-comm-saved','alkyon-comm-shared','alkyon-comm-seen','alkyon-comm-ok'], COWN='alkyon-comm-own', CBOX='alkyon-comm-box~';
function commJoin(a,b){ if(a===undefined||a===null) return b; if(b===undefined||b===null) return a; if(Array.isArray(a)&&Array.isArray(b)){ var id=function(x){ return x&&x.u?x.u:x; }, h={}; return a.concat(b).filter(function(x){ var k=String(id(x)); if(h[k]) return false; h[k]=1; return true; }); }
  if(typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)) return Object.assign({},b,a); return a; }
function commLost(u,on){ var a=ls.get('alkyon-comm-lost',[]); a=Array.isArray(a)?a:[]; var i=a.indexOf(u); if(on===undefined) return i>=0; if(on&&i<0) a.push(u); if(!on&&i>=0) a.splice(i,1); try{ if(a.length) strictSet('alkyon-comm-lost',a); else localStorage.removeItem('alkyon-comm-lost'); }catch(e){} }
function commOwn(u){ try{ u=u||''; var o=ls.get(COWN,null), ow=owner(), from=o&&typeof o.u==='string'?(o.p&&o.p!==u?o.p:o.u):(ow&&ow.uid)||u; if(from===u){ if(!o) ls.set(COWN,{u:u}); return; }
  var st=ls.get(SETST,null), was=st&&st.h!==undefined&&st.h===setHash(setBlob()), now={}, box=u?ls.get(CBOX+u,null)||{}:{};
  COMMK.forEach(function(k){ var v=ls.get(k,undefined); if(v!==undefined&&v!==null) now[k]=v; });
  var drop=function(){ COMMK.forEach(function(k){ localStorage.removeItem(k); }); }, fit=function(f){ try{ f(); return true; }catch(e){ try{ localStorage.removeItem('alkyon-comm-cache'); f(); return true; }catch(x){ return false; } } }, was2=now;
  drop(); if(from){ if(Object.keys(now).length){ var ob=ls.get(CBOX+from,null)||{}; Object.keys(ob).forEach(function(k){ was2[k]=commJoin(now[k],ob[k]); }); if(!fit(function(){ strictSet(CBOX+from,was2); })) commLost(from,1); } now={}; }   /* πρώτα αδειάζουν: ο χώρος τους φτάνει για το κουτί. Αν ούτε έτσι χωρά, προηγείται το απόρρητο */
  var nx={}; COMMK.forEach(function(k){ var v=commJoin(box[k],now[k]); if(v!==undefined&&v!==null) nx[k]=v; }); if(u) localStorage.removeItem(CBOX+u);
  if(fit(function(){ Object.keys(nx).forEach(function(k){ strictSet(k,nx[k]); }); })) ls.set(COWN,{u:u});
  else { drop(); fit(function(){ strictSet(CBOX+u,nx); }); ls.set(COWN,{u:'',p:u}); }   /* δεν χώρεσαν στην επιστροφή: μένουν στο κουτί και ξαναδοκιμάζει στον επόμενο συγχρονισμό (setBlob: δεν ανεβαίνουν κενά) */
  if(u&&commLost(u)){ commLost(u,0); setsFresh(); localStorage.removeItem(CUR); localStorage.removeItem('alkyon-sync-full'); return; }   /* το κουτί του δεν είχε χωρέσει: οι λίστες ξανάρχονται από τον λογαριασμό, ποτέ δεν ανεβαίνουν κενές */
  if(was){ st.h=setHash(setBlob()); ls.set(SETST,st); }   /* η αλλαγή δεν είναι δική του: δεν ανεβαίνει μόνη της ούτε πατά ό,τι έχει ο λογαριασμός */ }catch(e){} }
/* m14: καλείται μόνο μετά τη διαγραφή του λογαριασμού u. Αν στο μεταξύ μπήκε άλλος, οι λίστες του κινητού είναι δικές του και δεν αγγίζονται */
function commForget(u){ if(B.wxStore) B.wxStore.out(u); /* m-map-offwx: διαγραφή λογαριασμού */ var c=ls.get(COWN,null), cur=(S()||{}).uid||'', his=c&&typeof c.u==='string'?c.u===u||c.p===u||(!c.u&&!c.p&&!cur):!cur||cur===u; (his?COMMK.concat([COWN]):[]).concat([CBOX+u,ABOX+u]).forEach(rmk); tsDrop(u); ownerGone(u); }
function meForget(u){ if(!u) return; try{ localStorage.removeItem('alkyon-me-crop~'+u); }catch(e){} ['me-orig~','me-prev~'].forEach(function(k){ Photos.del(k+u).catch(function(){}); }); }   /* m-ph-cover: η αρχική φωτογραφία προφίλ ζει μόνο εδώ */
function wipeLocal(u){ try{ meForget(u||(owner()||{}).uid); KINDS.forEach(function(k){ localStorage.removeItem(lk(k)); }); ['alkyon-tomb','alkyon-pup','alkyon-last',CUR,'alkyon-sync-full','alkyon-vessels-mir','alkyon-gearrec-mh',SETST].concat(WIPES).forEach(function(k){ localStorage.removeItem(k); }); ls.set(FRESH,1); setsFresh(); }catch(e){} }
/* 1.14.83: τα δεδομένα του κινητού πάνε σε άλλον λογαριασμό: ξεχνά τι ήταν συγχρονισμένο (θα ανέβουν όλα) και ξεκινά πλήρη λήψη */
function resetSyncMarks(){ var ok=true; try{ KINDS.forEach(function(k){ if(!raw0(k).length) return; if(!put(k,raw(k).map(function(o){ var c=SM.strip(o); return c; }))) ok=false; });
  var tb=tombs(); if(tb.length&&!putT(tb.map(function(t){ return {k:t.k,id:t.id,u:t.u}; }))) ok=false; localStorage.removeItem(CUR); localStorage.removeItem('alkyon-sync-full'); return ok; }catch(e){ return false; } }
function fullMsg(){ state.err=true; state.msg=T('Ο συγχρονισμός περιμένει: δεν χωρούν στο κινητό όσα δεν είχαν ανέβει. Ελευθέρωσε χώρο και δοκίμασε ξανά.','Sync is waiting: there is no room on the phone for what had not been uploaded. Free some space and try again.'); B.emit('sync',state); }
/* m14: η απάντηση ισχύει μόνο για την ερώτηση που έγινε (tok: ποιανού τα δεδομένα, ποιος ήταν συνδεδεμένος, ποια σύνδεση). Παλιό φύλλο ή παλιό «ξανά» μετά από άλλη σύνδεση → 'stale', τίποτα δεν αλλάζει, ρωτιέται ο τωρινός.
   Δεν χώρεσε → 'full', τίποτα δεν αλλάζει, το μήνυμα μένει στην κατάσταση συγχρονισμού και στο φύλλο, ο συγχρονισμός περιμένει. */
function ownerChoice(ch,tok){ var s=S(), o=owner(); if(!s) return Promise.resolve(); tok=tok||askTok;
  if(!tok&&o&&o.uid===s.uid&&!o.del) return sync(true);
  if(tok&&(tok.dst!==s.uid||tok.n!==loginN||!o||o.uid!==tok.src)) return Promise.resolve(busy).then(function(){ return sync(true); }).then(function(){ throw new Error('stale'); });
  if(!takeOver(s,ch==='separate'?'separate':'merge',true)){ state.ask=true; fullMsg(); return Promise.reject(new Error('full')); }   /* «μαζί»: κερδίζουν οι ρυθμίσεις του νέου λογαριασμού, αν έχει */
  askTok=null; state.ask=false; KINDS.forEach(function(k){ B.emit('store',lk(k)); }); return sync(true); }
/* 1.5.1: η γλώσσα της εφαρμογής γράφεται στον λογαριασμό (user_metadata.lang), ώστε τα email (π.χ. «Ξέχασα τον κωδικό») να έρχονται σε αυτήν. Μία φορά ανά λογαριασμό και γλώσσα. */
function langMeta(s){ var k=s.uid+':'+lang(); if(ls.get('alkyon-v4-langmeta','')===k) return;
  fetch(URL_+'/auth/v1/user',{method:'PUT',headers:H(s),body:JSON.stringify({data:{lang:lang()}})}).then(function(r){ if(r.ok) ls.set('alkyon-v4-langmeta',k); }).catch(function(){}); }
/* 1.9.50: και οι ρυθμίσεις στον λογαριασμό (σκάφος, όρια, τοποθεσίες, πλάνα, στόχοι, συντήρηση, μονάδες, παραγάδια/δίχτυα),
   ώστε να μη χάνονται αν το κινητό σβήσει τα δεδομένα της εφαρμογής ή αν αλλάξεις κινητό. Μία εγγραφή kind 'settings', id 'main'.
   Όχι ό,τι αφορά μόνο τη συσκευή (ενεργή έξοδος, ειδοποιήσεις, νυχτερινή, γλώσσα). Κανόνας: αν άλλαξαν εδώ από τον τελευταίο συγχρονισμό, ανεβαίνουν·
   αλλιώς, αν ο server έχει νεότερες, έρχονται. Νέο κινητό (ποτέ συγχρονισμένο): παίρνει ό,τι έχει ο server. */
var SETS=['alkyon-boat','alkyon-limits','alkyon-places','alkyon-v4-plans','alkyon-v4-goals','alkyon-maint','alkyon-units','alkyon-fprof','alkyon-gear','alkyon-smart','alkyon-advsp','alkyon-comm-follow','alkyon-dcorr','alkyon-comm-block','alkyon-comm-blockn','alkyon-lure-watch','alkyon-trip-live','alkyon-mybaits','alkyon-gd'];  /* m-notif-d2 Ζ (Dinos 22/12 05:03): «Η καλή μου μέρα» σε όλες τις συσκευές */  /* newcatch-a2b: τα δικά σου δολώματα */  /* trip-one (1/12/2026): η ενεργή έξοδος του κινητού για το ρολόι */  /* watch-lure (θέλει έγκριση): τεχνητό στο νερό/πρόταση για το ρολόι */  /* 1.12.15: και οι αποκλεισμένοι χρήστες */
/* m-signout-safe: μετά το σβήσιμο σχεδίων και στόχων το κινητό είναι «καινούργιο» για τις ρυθμίσεις (w): στην επόμενη σύνδεση κερδίζει ό,τι έχει ο λογαριασμός. Πριν, έβλεπε «άλλαξαν εδώ»
   και έγραφε ρυθμίσεις ΧΩΡΙΣ αυτά πάνω στον λογαριασμό. h = ό,τι έμεινε εδώ, ώστε να μην ανέβει μόνο του σε ΑΛΛΟΝ λογαριασμό που δεν έχει ρυθμίσεις («χωριστά»).
   p = στάλθηκαν αλλά ο server δεν απάντησε ακόμη· μετά από αποτυχία ξαναστέλνονται (πριν θεωρούνταν ανεβασμένες), εκτός αν στο μεταξύ ο λογαριασμός πήρε νεότερες
   από άλλο κινητό: τότε κερδίζουν εκείνες (το p μόνο του δεν είναι «αλλαγή εδώ»). */
var SETST='alkyon-v4-setsync';
/* 1.14.88: ο τρόπος ψαρέματος (alkyon-fprof) αποθηκεύεται ως σκέτο κείμενο, όχι JSON: διαβαζόταν ως «άκυρο» και δεν ανέβαινε ποτέ στον λογαριασμό.
   Τα κλειδιά του RAWS διαβάζονται και γράφονται σκέτα (ο server και το ρολόι βλέπουν πια το προφίλ από τις ρυθμίσεις). */
var RAWS={'alkyon-fprof':1};
function setGet(k){ if(RAWS[k]){ var r=null; try{ r=ls.raw?ls.raw(k):localStorage.getItem(k); }catch(e){ r=null; } if(r==null||r==='') return undefined; if(r.charAt(0)==='"'){ try{ r=JSON.parse(r); }catch(e){} } return typeof r==='string'?r:undefined; } return ls.get(k,undefined); }
function setPut(k,v){ if(RAWS[k]){ if(typeof v!=='string'||!v) return false; localStorage.setItem(k,v); return true; } /* m-start-noboat: έξοδος χωρίς σκάφος → οι ρυθμίσεις του λογαριασμού πάνε στα κανονικά όρια, όχι στα όρια της εξόδου (αν δεν χωρέσουν, σφάλμα → οι ρυθμίσεις ξαναδιαβάζονται στον επόμενο συγχρονισμό) */ if(k==='alkyon-limits'&&B.vessels&&B.vessels.heldLimits&&B.vessels.heldLimits(v)) return true; if(ls.set(k,v)===false) throw new Error('hold-full'); return true; }
function setBlob(){ var o={}, cs=S(), cb=cs?ls.get(CBOX+cs.uid,null):null; SETS.forEach(function(k){ var v=setGet(k); if(v===undefined&&cb&&cb[k]!==undefined&&COMMK.indexOf(k)>=0) v=cb[k]; /* m-fishctx-start α: σε έξοδο το alkyon-limits κρατά τα όρια της εξόδου· ανεβαίνουν πάντα τα όρια του ★ */ try{ if(k==='alkyon-limits'&&v&&B.vessels&&B.vessels.blobLimits) v=B.vessels.blobLimits(v); }catch(e){} if(v!==undefined&&v!==null) o[k]=v; }); return o; }
function setHash(o){ return JSON.stringify(SETS.map(function(k){ return o[k]===undefined?null:o[k]; })); }
function wiped(){ return !!ls.get(FRESH,0); }
/* μετά από σβήσιμο κερδίζει ο λογαριασμός, αλλά ό,τι έγραψες αποσυνδεδεμένος στο μεταξύ (σχέδιο, στόχος, εργαλείο) προστίθεται, δεν χάνεται. → true αν προστέθηκε κάτι που πρέπει να ανέβει */
function setsKeep(rd){ var add=false, key=function(x){ return x&&x.id!=null?'#'+x.id:canon(x); };
  var date=function(x){ return x&&x.date?'@'+x.date:key(x); };   /* σχέδιο: ένα ανά ημερομηνία (το id του είναι του σημείου)· στην ίδια μέρα κερδίζει το νεότερο (t) */
  var join=function(a,b,kf){ kf=kf||key; var h={}, o=(Array.isArray(a)?a:[]).slice(); o.forEach(function(x,i){ h[kf(x)]=i; }); (Array.isArray(b)?b:[]).forEach(function(x){ var i=h[kf(x)]; if(i===undefined){ h[kf(x)]=o.length; o.push(x); add=true; } else if(kf===date&&(+x.t||0)>(+o[i].t||0)){ o[i]=x; add=true; } }); return o; };
  ['alkyon-v4-plans','alkyon-v4-goals'].forEach(function(k){ var l=ls.get(k,null); if(Array.isArray(l)&&l.length&&Array.isArray(rd[k])) rd[k]=join(rd[k],l,k==='alkyon-v4-plans'?date:key); else if(Array.isArray(l)&&l.length&&rd[k]==null) add=true; });
  var g=ls.get('alkyon-gear',null), G='alkyon-gear'; if(g&&Array.isArray(g.items)&&g.items.length){ if(rd[G]==null) add=true; else if(typeof rd[G]==='object') rd[G]=Object.assign({},rd[G],{items:join(rd[G].items,g.items)}); }
  return add; }
function setsFresh(){ ls.set(SETST,{h:setHash(setBlob()),u:0,w:1}); }
var setsHold=false; /* m14 (Μ13.46): σε αυτόν τον συγχρονισμό οι ρυθμίσεις του λογαριασμού δεν χώρεσαν → δεν ανεβαίνουν οι παλιές από πάνω τους */
var heldRetry=false; /* m-start-noboat: δεν χώρεσαν τα όρια του λογαριασμού → ο επόμενος συγχρονισμός τα ξαναδιαβάζει */
function setsSync(rows,out){ try{
  var st=ls.get(SETST,{})||{}, rm=rows.filter(function(x){ return x.kind==='settings'&&x.id==='main'&&!x.deleted; })[0], rd=rm&&rm.data||null, ru=rd?(rd._u||0):0;
  var loc=setBlob(), lh=setHash(loc), changed=st.h!==lh;
  if(st.p&&rd&&ru===st.u){ delete st.p; ls.set(SETST,st); }   /* είχαν φτάσει· χάθηκε μόνο η απάντηση */
  if(rd&&ru>(st.u||0)&&(!changed||st.h===undefined||st.w)){ var got={}, more=wiped()?setsKeep(rd):false;   /* μόνο μετά από πραγματικό σβήσιμο: αλλιώς ό,τι υπάρχει εδώ είναι του προηγούμενου λογαριασμού */ var full=false; try{ SETS.forEach(function(k){ if(rd[k]!==undefined){ if(setPut(k,rd[k])) got[k]=1; } }); }catch(e){ full=true; }
    if(full){ /* m14 (Μ13.46): πριν, άρνηση εγγραφής σημειωνόταν «πάρθηκε» (και τα αυστηρότερα όρια χάνονταν). Μένει η παλιά έκδοση (u), ό,τι έχει το κινητό ΔΕΝ μετρά ως αλλαγή εδώ, και ξαναδιαβάζονται */
      heldRetry=setsHold=true; var s1=Object.assign({},st,{h:setHash(setBlob())}); if(ls.set(SETST,s1)===false) localStorage.removeItem(SETST); Object.keys(got).forEach(function(k){ B.emit('store',k); }); return 0; }
    ls.set(SETST,{h:more?'':setHash(setBlob()),u:ru}); Object.keys(got).forEach(function(k){ B.emit('store',k); }); return 1; }
  if(!setsHold&&(changed||st.p)&&Object.keys(loc).length&&!out.some(function(o){ return o.kind==='settings'; })){ var u=Math.max(Date.now(),ru+1,(+st.u||0)+1);   /* m-fishctx-data: πάντα νεότερο από τις ρυθμίσεις που ξέρουμε (και χωρίς γραμμή στη σελίδα), ώστε να μη «χάνεται» αλλαγή στο ίδιο ms */ out.push({kind:'settings',id:'main',data:Object.assign({},loc,{_u:u}),deleted:false,updated_at:iso(u)}); ls.set(SETST,{h:lh,u:u,p:1}); }
  }catch(e){ if(e&&e.message==='hold-full') heldRetry=setsHold=true; } return 0; }
/* 1.10.4: δίχτυα/παραγάδια/κλουβιά από το ρολόι Garmin: ο server τα γράφει ως kind 'gear'· μπαίνουν στα Εργαλεία (alkyon-gear) αν είναι νέα ή νεότερα,
   και από εκεί ανεβαίνουν με τις ρυθμίσεις όπως όλα τα εργαλεία. Αν το ίδιο εργαλείο το έχεις αλλάξει στο κινητό αργότερα, μένει η δική σου αλλαγή· αν το έσβησες, δεν ξαναέρχεται. */
function gearMerge(rows){ try{
  var dead={}; tombs().forEach(function(t){ if(t.k==='gear') dead[t.id]=1; });
  var w=rows.filter(function(x){ return x.kind==='gear'&&!x.deleted&&x.data&&x.data.id&&!dead[x.data.id]; }); if(!w.length) return 0;
  var g=ls.get('alkyon-gear',null); if(!g||!Array.isArray(g.items)) g={items:[],seq:{}};
  var n=0; w.forEach(function(x){ var d=x.data, cur=g.items.filter(function(i){ return i.id===d.id; })[0];
    if(!cur){ g.items.push(d); n++; } else if((cur._u||0)<(d._u||0)&&cur.src==='watch'&&!cur.edited){ g.items=g.items.map(function(i){ return i.id===d.id?d:i; }); n++; } });
  if(n){ ls.set('alkyon-gear',g); B.emit('store','alkyon-gear'); } return n; }catch(e){ return 0; } }
/* 1.9.50: ζήτα από τον browser να μη σβήνει τα δεδομένα της εφαρμογής (Chrome/Android: χωρίς ερώτηση όταν είναι εγκατεστημένη· Safari 17+) */
function persistOnce(){ try{ if(ls.get('alkyon-v4-persist',0)||!navigator.storage||!navigator.storage.persist) return; if(/firefox/i.test(navigator.userAgent)) return;
  navigator.storage.persisted().then(function(p){ if(p){ ls.set('alkyon-v4-persist',1); return; } return navigator.storage.persist().then(function(ok){ if(ok) ls.set('alkyon-v4-persist',1); }); }).catch(function(){}); }catch(e){} }
function sched(){ if(!S()) return; clearTimeout(timer); timer=setTimeout(function(){ sync(false); },2500); }
/* 1.14.83 (P0.1): σταδιακός συγχρονισμός. Λήψη μόνο όσων άλλαξαν στον server από τον τελευταίο δείκτη (updated_at του server), σε σελίδες των 1000,
   με σειρά (updated_at, kind, id). Κάθε σελίδα μπαίνει στο κινητό αμέσως και ο δείκτης προχωρά, οπότε μια διακοπή συνεχίζει από εκεί που έμεινε.
   Αποστολή μόνο των «βρώμικων» (άλλαξαν εδώ από τον τελευταίο συγχρονισμό). Ό,τι απορρίψει ο server (έχει νεότερη έκδοση) ξαναδιαβάζεται και κερδίζει ο server.
   Κάθε διάβασμα-συγχώνευση-γράψιμο γίνεται σε ένα σύγχρονο βήμα, ώστε μια αλλαγή του χρήστη στο μεταξύ να μη χάνεται. */
function loadSt(){ var st={cache:{},tombs:tombs()}; KINDS.forEach(function(k){ st.cache[k]=raw(k); }); return st; }
/* γράψιμο που ΔΕΝ «καταπίνει» σφάλμα (π.χ. γεμάτος χώρος): αν αποτύχει, ο δείκτης του συγχρονισμού δεν προχωρά και η σελίδα ξαναέρχεται */
function strictSet(k,v){ localStorage.setItem(k,JSON.stringify(v)); }
function storeSt(st){ KINDS.forEach(function(k){ strictSet(lk(k),withS(k,st.cache[k])); }); strictSet('alkyon-tomb',st.tombs); }
function withSt(fn){ var st=loadSt(), r=fn(st); if(r&&r.changed) storeSt(st); return r; }
var retryN=0, retryT=0;
/* 1.14.83: η σταδιακή λήψη χρειάζεται τον trigger records_touch στον server (updated_at από το ρολόι του server).
   Μέχρι να υπάρχει (sql/2026-11-18-p0-trust.sql), κάθε συγχρονισμός κάνει πλήρη λήψη σε σελίδες, όπως πριν. */
var SRV='alkyon-sync-srv', FULL='alkyon-sync-full', FULL_EVERY=7*864e5;
/* m-sync-fix: ένα αποτυχημένο αίτημα έγραφε «v 0» για 1 ώρα (χωρίς ζωντανή λήψη, με πλήρεις λήψεις). Τώρα «δεν υπάρχει» γράφεται μόνο όταν ο server
   το λέει ρητά (HTTP 404 + PGRST202)· σε κάθε άλλο σφάλμα μένει η γνωστή τιμή ΧΩΡΙΣ να ανανεωθεί η ώρα της, και ξαναρωτά σε 5′ (πεδίο r).
   Χωρίς γνωστή τιμή: 0 για αυτόν τον συγχρονισμό, τίποτα γραμμένο. */
var SRV_RETRY=5*60000;
function srvCaps(){ var c=ls.get(SRV,null), now=Date.now();
  if(c&&c.t&&((now-c.t<(c.v>=2?24:1)*3600e3)||(c.r&&now<c.r&&c.r-now<=SRV_RETRY))) return Promise.resolve(c.v||0);
  return rest('rpc/alkyon_sync_version',{method:'POST',body:'{}'}).then(function(r){ return r.json(); }).then(function(v){ v=+v||0; ls.set(SRV,{v:v,t:Date.now()}); return v; },
    function(e){ var m=String(e&&e.message||e);
      if(/^HTTP 404/.test(m)&&/PGRST202/.test(m)){ ls.set(SRV,{v:0,t:Date.now()}); return 0; }
      if(c&&c.t){ ls.set(SRV,{v:c.v||0,t:c.t,r:Date.now()+SRV_RETRY}); return c.v||0; }
      return 0; }); }
function retryLater(){ clearTimeout(retryT); var ms=Math.min(5*60000,30000*Math.pow(2,retryN++)); retryT=setTimeout(function(){ if(S()) sync(false); },ms); }
function sync(manual){
  if(!S()) return Promise.resolve();
  if(busy){ again=true; return busy; }
  try{ heal(); }catch(e){}
  try{ if(clrFinish()) fMark(S()); }catch(e){}   /* m14: και χωρίς σήμα μένει γραμμένο ποιανού είναι ό,τι γράφεται */
  if(navigator.onLine===false){ state.msg=T('Χωρίς σύνδεση. Θα γίνει όταν συνδεθείς.','Offline. It will run when you are online.'); B.emit('sync',state); return Promise.resolve(); }
  var oc=ownerCheck(S()); if(oc==='full'){ fullMsg(); return Promise.resolve(); }
  if(oc==='ask'){ var ow=owner(); state.ask=true; state.err=true; state.msg=T('Ο συγχρονισμός περιμένει: στο κινητό υπάρχουν δεδομένα του λογαριασμού ','Sync is waiting: this phone has data from the account ')+((ow&&ow.email)||T('άλλου λογαριασμού','another account'))+'.'; askTok={src:ow.uid,dst:S().uid,n:loginN}; B.emit('sync',state); B.emit('owner-ask',ow); return Promise.resolve(); }
  if(SM.missing){ state.err=true; state.msg=T('Ο συγχρονισμός θα γίνει μετά την επόμενη ενημέρωση της εφαρμογής.','Sync will run after the next app update.'); B.emit('sync',state); return Promise.resolve(); }
  setsHold=false; state.msg=T('Συγχρονισμός…','Syncing…'); state.err=false; B.emit('sync',state);
  try{ if(B.vessels&&B.vessels.fromLocal) B.vessels.fromLocal(); }catch(e){}   /* m-fishctx-data Σ4: αλλαγές σκάφους/ορίων σε ΑΥΤΟ το κινητό περνούν στο ★ πριν έρθουν οι ρυθμίσεις του server */
  var s0=S(), uid=s0.uid, got=0, sent=0, needPh=[], pup=ls.get('alkyon-pup',{})||{};
  var cur=null, pages=0, srvDate='', full=true, incr=false, seen={}, other=[], done=false, chK={}, allK=false;   /* m-sync-live: chK = είδη που άλλαξαν· allK = άλλαξαν ρυθμίσεις → όλα, όπως πριν */
  /* m-signout-safe: αργός συγχρονισμός που τελειώνει αφού βγήκες ή μπήκε άλλος λογαριασμός: σταματά, δεν στέλνει και δεν γράφει τίποτα στον νέο */
  function same(){ var c=S(); if(!c||c.uid!==uid) throw new Error('sync: account changed'); }
  function rq(p,o){ same(); return rest(p,o).then(function(r){ same(); return r; }); }
  function took(m){ for(var k in (m.kinds||{})) chK[k]=1; }
  function tell(){ if(!got) return; if(chK.stock) chK.tackle=1;   /* ο Εξοπλισμός συμφιλιώνει ποσότητες στο «alkyon-tackle» και διαβάζει γεγονότα stock */
    KINDS.forEach(function(k){ if(allK||chK[k]) B.emit('store',lk(k)); }); }
  function page(){
    return rq(SM.pagePath(uid,cur,SM.PAGE)).then(function(r){ try{ srvDate=r.headers&&r.headers.get&&r.headers.get('date')||''; }catch(e){ srvDate=''; } return r.json(); }).then(function(rows){
      same(); if(!Array.isArray(rows)) throw new Error('sync: bad page');
      if(!rows.length){ done=true; if(incr&&cur&&cur.id!=null) ls.set(CUR,{uid:uid,ts:cur.ts,kind:cur.kind,id:cur.id,safe:SM.safeCursor(cur.ts,srvDate)}); return; }
      var m=withSt(function(st){ return SM.mergePage(st,rows); }); got+=m.got; took(m); needPh=needPh.concat(m.photos);
      var ex=rows.filter(function(x){ return KINDS.indexOf(x.kind)<0; }); if(ex.some(function(x){ return x.kind==='settings'&&x.id==='main'; })){ /* m-signout-safe: μόνο στη σελίδα που τις έχει· αλλιώς ανέβαιναν του κινητού πριν διαβαστούν του λογαριασμού */ var sg=setsSync(ex,other); got+=sg; if(sg) allK=true; }   /* ρυθμίσεις ανά σελίδα· m-fishctx-data: οι γραμμές 'gear' (και του ρολογιού) μπαίνουν πια ως εγγραφές (mergePage) */
      if(full) rows.forEach(function(x){ seen[x.kind+'/'+x.id]=1; });
      var nx=SM.lastOf(rows); if(cur&&cur.id!=null&&nx.ts===cur.ts&&nx.kind===cur.kind&&nx.id===cur.id){ done=true; return; } /* ο server δεν προχώρησε: σταματά */
      cur=nx; if(incr) ls.set(CUR,{uid:uid,ts:cur.ts,kind:cur.kind,id:cur.id});   /* μόνο αφού γράφτηκε η σελίδα (storeSt πετά σφάλμα αλλιώς) */
      if(++pages>=500) return; return page(); }); }
  busy=srvCaps().then(function(v){
    incr=v>=2; var saved=ls.get(CUR,null), lf=ls.get(FULL,null);
    /* σταδιακή λήψη αν ο server την υποστηρίζει και υπάρχει δείκτης· πλήρης στην αρχή, χωρίς τον trigger, και μία φορά την εβδομάδα (επιδιόρθωση) */
    full=!incr||!(saved&&saved.uid===uid)||!(lf&&lf.uid===uid&&Date.now()-lf.t<FULL_EVERY);
    cur=full?null:SM.startCursor(saved,uid);
    return page();
  }).then(function(){ same();
    if(done&&wiped()) localStorage.removeItem(FRESH);   /* ήρθαν όλα από τον λογαριασμό: από εδώ και πέρα οι εγγραφές φτιάχνονται κανονικά */
    if(full&&done){ withSt(function(st){ return SM.markMissing(st,seen); }); ls.set(FULL,{uid:uid,t:Date.now()}); } if(heldRetry){ heldRetry=false; localStorage.removeItem(FULL); }
    /* m-fishctx-data: πριν την αποστολή — εγγραφές εργαλείων ↔ blob Εργαλείων (ό,τι άλλαξε παλιό κινητό γίνεται εγγραφή) και σκάφη ↔ παλιά κλειδιά
       (Σ4/Σ6: ό,τι ήρθε από παλιό κινητό στα alkyon-boat/limits/smart → ★, τα όρια μόνο αυστηρότερα). Έτσι ανεβαίνουν στον ΙΔΙΟ συγχρονισμό. */
    try{ if(B.gearSync) B.gearSync(); }catch(e){}
    try{ if(B.vessels&&B.vessels.afterSync) B.vessels.afterSync(); }catch(e){}
    var sg2=setsSync([],other); got+=sg2; if(sg2) allK=true;   /* ρυθμίσεις που άλλαξαν εδώ ανεβαίνουν ακόμα κι αν δεν ήρθε τίποτα από τον server */
    /* 2) αποστολή: μόνο ό,τι άλλαξε εδώ */
    var out=[]; withSt(function(st){ out=SM.collectOut(st,iso); return {changed:false}; });
    sent=out.length+other.length; var p=Promise.resolve(), rejected=[];
    /* απάντηση με τις γραμμές που δέχτηκε ο server· κενή απάντηση (π.χ. 204) = όλες δεκτές, όπως πριν */
    var post=function(rows){ return rq('records?select=kind,id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(rows.map(SM.wire))}).then(function(r){ return r.text(); })
      .then(function(t){ if(!t||!t.trim()) return rows; var j=JSON.parse(t); return Array.isArray(j)?j:rows; }); };
    for(var i=0;i<out.length;i+=200)(function(ch){ p=p.then(function(){ return post(ch).then(function(echo){ withSt(function(st){ rejected=rejected.concat(SM.markPushed(st,ch,Array.isArray(echo)?echo:[])); return {changed:true}; }); }); }); })(out.slice(i,i+200));
    for(var j=0;j<other.length;j+=200)(function(ch){ p=p.then(function(){ return post(ch); }).then(function(echo){ var w=ch.filter(function(o){ return o.kind==='settings'; })[0], st=ls.get(SETST,null); if(!w||!st||!st.p||st.u!==w.data._u) return; delete st.p; if(!(Array.isArray(echo)?echo:[]).some(function(o){ return o&&o.kind==='settings'; })) st.h='';   /* ο server είχε νεότερες: μένουν «άλλαξαν εδώ» και ξαναπάνε */ ls.set(SETST,st); }); })(other.slice(j,j+200));
    /* ό,τι απέρριψε ο server (έχει νεότερη έκδοση): το ξαναδιαβάζουμε και κερδίζει ο server */
    p=p.then(function(){ if(!rejected.length) return; var by={}, expect={}, q2=Promise.resolve(); rejected.forEach(function(r){ (by[r.kind]=by[r.kind]||[]).push(r.id); expect[r.kind+'/'+r.id]=r._pu; });
      Object.keys(by).forEach(function(k){ for(var a=0;a<by[k].length;a+=50)(function(ids){ q2=q2.then(function(){
        return rq('records?select=kind,id,data,deleted,updated_at&user_id=eq.'+encodeURIComponent(uid)+'&kind=eq.'+encodeURIComponent(k)+'&id=in.('+ids.map(function(x){ return encodeURIComponent('"'+String(x).replace(/"/g,'')+'"'); }).join(',')+')')
          .then(function(r){ return r.json(); }).then(function(rows){ var m=withSt(function(st){ return SM.mergePage(st,Array.isArray(rows)?rows:[],{force:true,expect:expect}); }); got+=m.got; took(m); needPh=needPh.concat(m.photos); }); }); })(by[k].slice(a,a+50)); });
      return q2; });
    return p.then(function(){
      /* 3) φωτογραφίες: ανέβασμα όσων λείπουν, κατέβασμα όσων ήρθαν */
      var pl=[]; raw('bites').forEach(function(b){ phKeys(b).forEach(function(k){ pl.push(k); }); });
      var q=Promise.resolve();
      var stale=phStale(), phGot=0;   /* m-ph-cover: ό,τι άλλαξε σε άλλο κινητό δεν ξανανεβαίνει από εδώ, κατεβαίνει */
      pl.forEach(function(pk){ if(pup[pk]||stale[pk]) return; q=q.then(function(){ return Photos.get(pk).then(function(bl){ if(!bl) return; same(); return storage('POST','photos/'+s0.uid+'/'+pk+'.jpg',bl,'image/jpeg').then(function(rr){ if(rr.ok) pup[pk]=1; }); }).catch(function(){}); }); });
      needPh.forEach(function(id){ if(stale[id]) return; q=q.then(function(){ return Photos.get(id).then(function(have){ if(have) return; /* m-signout-safe: δεν σημειώνεται «ανέβηκε» επειδή υπάρχει εδώ· την ανεβάζει ο κύκλος από πάνω (πριν, αποτυχημένη φωτογραφία περνούσε για ανεβασμένη) */ return storage('GET','authenticated/photos/'+s0.uid+'/'+id+'.jpg').then(function(rs){ if(rs.ok) return rs.blob().then(function(b){ pup[id]=1; return Photos.put(id,b); }); }); }).catch(function(){}); }); });
      /* m-ph-cover: το ίδιο κλειδί έχει πια άλλη φωτογραφία. Σημειώνεται «την έχω» μόνο αν το αρχείο του server είναι νεότερο από την αλλαγή· αλλιώς ξαναδοκιμάζει (2′, 4′… ως 6 ώρες).
         404 για πάνω από μία μέρα: κανείς άλλος δεν την ανέβασε, μένει και ανεβαίνει το αρχείο που υπάρχει εδώ. */
      Object.keys(stale).forEach(function(k){ var w=stale[k], t=phTry[k], now=Date.now(); if(t&&t.id===w.id&&now<t.at) return; var n=t&&t.id===w.id?t.n+1:1; phTry[k]={id:w.id,n:n,at:now+Math.min(21600000,Math.pow(2,n)*60000)};
        q=q.then(function(){ return storage('GET','authenticated/photos/'+s0.uid+'/'+k+'.jpg?v='+encodeURIComponent(w.id)+'-'+n).then(function(rs){
          if(!rs.ok){ if((rs.status===404||rs.status===400)&&w.u&&Date.now()-w.u>86400000) return Photos.get(k).then(function(bl){ if(bl){ phHave([k],[w.id]); delete pup[k]; } }); return; }
          var ok=phFresh(rs,w.u); return rs.blob().then(function(b){ if(!b||!b.size) return; return Photos.get(k).then(function(my){ return phSame(my,b); }).then(function(eq){ same(); if(eq){ if(ok) phHave([k],[w.id]); return; } return Photos.put(k,b).then(function(){ pup[k]=1; phGot++; if(ok) phHave([k],[w.id]); }); }); }); }).catch(function(){}); }); });
      return q.then(function(){ if(phGot) setTimeout(function(){ B.emit('store',lk('bites')); },0); });
    });
  }).then(function(){ same();
    retryN=0; syncOk++; clearTimeout(retryT);
    ls.set('alkyon-pup',pup); state.t=Date.now(); ls.set('alkyon-last',state.t); state.err=false; langMeta(s0);   /* m14: το σημάδι ιδιοκτήτη έχει γραφτεί πριν ξεκινήσει ο συγχρονισμός (ownerCheck) */
    state.msg=T('Συγχρονίστηκε ','Synced ')+new Date().toLocaleTimeString(B.EN?'en-GB':'el-GR',{hour:'2-digit',minute:'2-digit'})+(got?T(', ήρθαν ',', received ')+got:'')+(sent?T(', στάλθηκαν ',', sent ')+sent:'');
    tell(); if(got&&!liveKey) liveGot();
  }).catch(function(e){
    var m=String(e&&e.message||e), c0=S(); if(/^sync: account changed/.test(m)||(c0&&c0.uid!==uid)){ state.msg=''; if(S()) again=true; return; } state.err=true;
    tell(); /* ό,τι ήρθε πριν τη διακοπή έχει ήδη μπει στο κινητό */
    /* 1.4.5: ο χρήστης δεν υπάρχει πια στον server (π.χ. διαγράφηκε από το Supabase): αποσύνδεση αντί για ακατανόητο σφάλμα */
    if(/23503|not present in table|User from sub claim|user_not_found/i.test(m)){ ls.set('alkyon-sess',null); try{ localStorage.removeItem('alkyon-sess'); }catch(x){} ownerGone(uid); /* m14: όχι «χωρίς ιδιοκτήτη», αλλιώς ο επόμενος θα τα έπαιρνε χωρίς ερώτηση */ state.msg=T('Ο λογαριασμός δεν βρέθηκε στον server (ίσως διαγράφηκε). Συνδέσου ξανά ή φτιάξε νέο λογαριασμό. Τα δεδομένα σου έμειναν στο κινητό.','The account was not found on the server (it may have been deleted). Sign in again or create a new account. Your data stayed on this phone.'); B.emit('store','alkyon-sess'); }
    else if(/HTTP 4(01|03)|JWT|refresh_token|Refresh Token|invalid_grant/i.test(m)){ ls.set('alkyon-sess',null); try{ localStorage.removeItem('alkyon-sess'); }catch(x){} state.msg=T('Η σύνδεση έληξε. Συνδέσου ξανά.','Your session expired. Sign in again.'); B.emit('store','alkyon-sess'); }
    else { state.msg=errText(e); retryLater(); } /* 1.14.83: δίκτυο/server: ξαναδοκιμάζει μόνος του (30″, 1′, 2′ … έως 5′) */
  }).then(function(){ B.emit('sync',state); busy=null; if(again){ again=false; sched(); } });
  return busy;
}
/* m-sync-live (Dinos 23/12 05:50, brief v2 §Β): όσο η εφαρμογή μένει ανοιχτή, ρωτά κάθε λίγο τον server «άλλαξε κάτι μετά τον δείκτη μου;»
   (1 μικρό αίτημα, 1 γραμμή, ΔΕΝ γράφει τίποτα). Μόνο αν υπάρχει κάτι τρέχει ο κανονικός συγχρονισμός. Έτσι αλλαγή από άλλο κινητό φαίνεται σε ~1′.
   Διάστημα 60″ → 2′ → 5′ όσο δεν έρχεται τίποτα (±10″), πίσω στα 60″ με την πρώτη αλλαγή· σε ενεργή έξοδο 10′· κρυφή σελίδα / offline: καθόλου. */
var LIVE=[60000,120000,300000], LIVE_TRIP=600000, LIVE_NAV=30000, LIVE_MS=12000, liveI=0, liveT=0, liveAt=0, liveBusy=false, liveN=0, liveKey=null;
function liveTrip(){ try{ return !!(B.trip&&B.trip.active&&B.trip.active()); }catch(e){ return false; } }
function liveGap(){ return liveTrip()?LIVE_TRIP:LIVE[Math.min(liveI,LIVE.length-1)]; }
function liveOk(){
  var s=S(); if(!s||busy||liveBusy||retryN>0||SM.missing||state.ask) return false;
  if(navigator.onLine===false||document.hidden) return false;
  try{ if(B.tripEndPending&&B.tripEndPending()) return false; }catch(e){ return false; }   /* εκκρεμεί τέλος εξόδου: προηγείται, δεν του παίρνουμε το δίκτυο */
  var c=ls.get(SRV,null); return !!(c&&c.v>=2);   /* χωρίς σταδιακή λήψη στον server κάθε αλλαγή θα έφερνε πλήρη λήψη */
}
function liveArm(){ clearTimeout(liveT); if(document.hidden) return; liveT=setTimeout(liveTick,liveGap()+Math.round((Math.random()*2-1)*10000)); }
function liveGot(){ if(liveI){ liveI=0; liveArm(); } }
function livePeek(){
  if(!liveOk()) return Promise.resolve(false);
  var s=S(), sv=ls.get(CUR,null), c0=(sv&&sv.uid===s.uid&&sv.ts&&sv.id!=null)?{ts:sv.ts,kind:sv.kind,id:sv.id}:null; liveBusy=true; liveAt=Date.now(); liveN++;
  /* ακριβώς μετά τον δείκτη (χωρίς την επικάλυψη των 2′: εκείνη είναι δουλειά του κανονικού συγχρονισμού), μόνο 1 γραμμή, μόνο kind,id.
     Χωρίς δείκτη (άδειος λογαριασμός: ο συγχρονισμός δεν έχει ακόμη τίποτα να δείξει) ρωτά «υπάρχει έστω μία γραμμή;» */
  var path=SM.pagePath(s.uid,c0,1).replace('select=kind,id,data,deleted,updated_at','select=kind,id');
  /* m-sync-fix: στα 12″ το αίτημα κόβεται πραγματικά (πριν έμενε ανοιχτό στο δίκτυο)· το signal πάει μόνο στο αίτημα δεδομένων, ποτέ στην ανανέωση σύνδεσης */
  var ac=null; try{ ac=typeof AbortController==='function'?new AbortController():null; }catch(e){ ac=null; }
  return within(rest(path,ac?{signal:ac.signal}:{}).then(function(r){ return r.json(); }),LIVE_MS).then(function(rows){
    liveBusy=false; var any=Array.isArray(rows)&&rows.length>0;
    if(any){
      /* ο δείκτης δεν κουνήθηκε από την προηγούμενη φορά που βρήκαμε κάτι (π.χ. γεμάτος χώρος: ο δείκτης δεν αποθηκεύεται): όχι πλήρης λήψη κάθε λεπτό, μία ανά 5′ */
      var key=c0?c0.ts+'|'+c0.kind+'|'+c0.id:'-'; if(key===liveKey) liveI=LIVE.length-1; else liveI=0; liveKey=key;
      if(!busy) sync(false);
    } else { liveKey=null; liveI=Math.min(liveI+1,LIVE.length-1); }
    return any;
  },function(){ liveBusy=false; try{ if(ac) ac.abort(); }catch(e){} liveI=Math.min(liveI+1,LIVE.length-1); return false; });   /* σιωπηλά: το σφάλμα θα το δείξει ο κανονικός συγχρονισμός */
}
function liveTick(){ liveArm(); return livePeek(); }
/* αλλαγή σελίδας: μία ερώτηση, το πολύ 1 ανά 30″ (σε έξοδο 1 ανά 10′) */
function liveNav(){ if(Date.now()-liveAt<(liveTrip()?LIVE_TRIP:LIVE_NAV)) return; livePeek(); }
window.addEventListener('hashchange',liveNav);
liveArm();
window.addEventListener('online',sched);
document.addEventListener('visibilitychange',function(){ if(!document.hidden){ sched(); liveI=0; liveArm(); } else clearTimeout(liveT); });
setTimeout(function(){ if(S()) sync(false); },1500);
setTimeout(function(){ if(localCount()) persistOnce(); },4000);

/* 1.14.83 (P0.2): μία εγγραφή από αντίγραφο ασφαλείας. 'restored' | 'new' | 'skip-deleted' | 'skip-newer' | 'skip' */
function restoreRec(k,it){ var st=loadSt(), r=SM.restoreRec(st,k,it);
  if(r==='restored'){ if(!canSave(k,[it.id],[it])) return 'fail'; storeSt(st); B.emit('store',lk(k)); sched(); }
  else if(r==='new'&&!save(k,it)) return 'fail';   /* m14 (Μ13.46): δεν γράφτηκε → δεν μετρά ως επαναφορά */
  return r; }
B.storeFail=function(k,opt){ failed(k,opt||{},function(){ return null; }); };
/* m-store-guard: κάθε άρνηση εγγραφής στο app_errors (μόνο κλειδί + μέγεθος, όχι περιεχόμενο/θέση)· το errlog κόβει τα ίδια μηνύματα */
B._lsFail=function(k,n,e){ try{ if(window.AlkyonErr&&AlkyonErr.report&&!/^alkyon-v4-err/.test(k)) AlkyonErr.report('storage write refused '+String(k).replace(/[^a-z0-9-]/gi,'').slice(0,40),{src:'store.js',stack:'bytes '+(n|0)+' · '+((e&&e.name)||'')+' · used '+lsUsed()}); }catch(x){} };
function lsUsed(){ var n=0; try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i), v=localStorage.getItem(k)||''; n+=(k.length+v.length)*2; } }catch(e){} return n; }
B.lsUsed=lsUsed;
/* m-store-guard: ζητά από το κινητό να μη σβήσει τα δεδομένα της εφαρμογής όταν γεμίσει (μία φορά ανά εκκίνηση, μόνο αν δεν είναι ήδη προστατευμένα) */
setTimeout(function(){ try{ var S0=navigator.storage; if(S0&&S0.persisted&&S0.persist) S0.persisted().then(function(p){ if(!p) return S0.persist(); }).catch(function(){}); }catch(e){} },4000);
try{ heal(); }catch(e){}
B.store={heal:heal,newId:newId,lk:lk,KINDS:KINDS.slice(),shrinkOld:function(){ return shrinkOld(); },recountTrip:recountTrip,setsSync:setsSync,raw:raw,get:get,save:save,saveMany:saveMany,remove:remove,restoreRec:restoreRec,tombs:tombs,Photos:Photos,phKeys:phKeys,phIds:phIds,phHave:phHave,resize:resize,

  /* v31z542: τα ψάρια χωρίς τους λαγοκέφαλους· αυτοί χωριστά στο pests() */
  bites:function(){ return raw('bites').filter(function(b){ return !b.miss&&!B.pest(b); }); }, misses:function(){ return raw('bites').filter(function(b){ return b.miss&&!B.pest(b); }); },
  pests:function(){ return raw('bites').filter(function(b){ return !b.deleted&&B.pest(b); }); }};
/* διαγραφή με «Αναίρεση» (σύρσιμο στις λίστες): οι φωτογραφίες στο κινητό σβήνουν μόνο αφού περάσει η ευκαιρία αναίρεσης */
/* m-log-short: η έξοδος βρίσκεται με sid ή id (έξοδοι χωρίς sid: garmin.js)· πληκτρολογημένο πλήθος («Παλιά έξοδος») δεν αγγίζεται ποτέ */
function recountTrip(sid){ if(!sid) return; var A=raw('trips'), W=A.filter(function(x){ return x.sid===sid; }), t=W.filter(function(x){ return x.src!=='watch'; })[0]||W[0]||A.filter(function(x){ return x.id===sid; })[0]; if(!t||(t.manual&&!t.gear)) return;
  /* τα ψάρια της από τον κοινό κανόνα (common.js), μαζί με τα παλιά χωρίς b.trip· αλλιώς θα χάνονταν τα δικά τους από πλήθος και κιλά */
  var bs=B.tripFish?B.tripFish.fish(t):raw('bites').filter(function(b){ return b.trip&&(b.trip===t.sid||b.trip===t.id)&&!b.miss&&!B.pest(b); }); save('trips',Object.assign({},t,{count:bs.reduce(function(s,b){ return s+Math.max(1,Math.floor(+b.cnt)||1); },0),kg:Math.round(bs.reduce(function(s,b){ return s+(b.rel?0:(+b.kg||0)); },0)*10)/10})); }
B.store.tripSlot={slot:tsSlot,me:tsMe,own:tsOwn,others:tsOthers,drop:tsDrop,take:tsTake};
B.store.delUndo=function(k,rec,msg,onUndo){
  if(!rec||!rec.id) return; var undone=false, keys=k==='bites'?phKeys(rec):k==='tackle'&&rec.photo?['tk-'+rec.id]:[];
  /* nc262: ο χαμένος εξοπλισμός επιστρέφει στο απόθεμα · m-tk-fishloss: ακριβώς ό,τι αφαίρεσε αυτό το ψάρι, με μία γραμμή στο μήνυμα· αν η διαγραφή δεν γραφτεί, τίποτα δεν αλλάζει */
  var F=k==='bites'?B.tkFish:null, D=null, tx='', again=function(){ B.store.delUndo(k,rec,msg,onUndo); };
  if(F){ D=F.del(rec,{retry:again}); if(!D.ok) return; tx=F.txt(D.info); if(tx) msg=(msg||T('Διαγράφηκε.','Deleted.'))+'\n'+tx; } else if(remove(k,rec.id,{retry:again})===false) return;
  if(k==='bites') recountTrip(rec.trip);
  var t=setTimeout(function(){ if(!undone) keys.forEach(function(x){ Photos.del(x).catch(function(){}); }); },9000);
  B.toast(msg||T('Διαγράφηκε.','Deleted.'),7000,{label:T('Αναίρεση','Undo'),fn:function back(){ undone=true; clearTimeout(t); var r=Object.assign({},rec); delete r.deleted; if(F?!(D.rec?F.back(D,{retry:back}).ok:F.put(r,r.tkLost||[],r.tkLost||[],{retry:back})):!save(k,r,{retry:back})) return; /* δεν γράφτηκε → όχι «Επαναφέρθηκε» */
    if(k==='bites'){ var pup=ls.get('alkyon-pup',{})||{}; keys.forEach(function(x){ delete pup[x]; }); ls.set('alkyon-pup',pup); recountTrip(rec.trip); } if(onUndo) onUndo(); B.toast(T('Επαναφέρθηκε.','Restored.')); }});
  if(tx&&F.full) F.full();
};
/* 1.14.58: οι παλιές φωτογραφίες (~160 KB) ξανασυμπιέζονται σιγά σιγά στο κινητό με τη νέα ρύθμιση (στόχος 60–80 KB) και ξανανεβαίνουν στο cloud
   στον επόμενο συγχρονισμό. Έως 4 ανά άνοιγμα της εφαρμογής, μόνο όσες είναι πάνω από 110 KB, και η νέα αντικαθιστά την παλιά μόνο αν είναι
   πραγματική εικόνα και τουλάχιστον 25% μικρότερη. Κάθε φωτογραφία δοκιμάζεται μία φορά (alkyon-v4-phz). */
function shrinkOld(){ try{
  var done=ls.get('alkyon-v4-phz',{})||{}, keys=[]; raw('bites').forEach(function(b){ if(b&&!b.deleted) phKeys(b).forEach(function(k){ if(!done[k]) keys.push(k); }); });
  var n=0, q=Promise.resolve(); keys.slice(0,40).forEach(function(k){ q=q.then(function(){ if(n>=4) return; return Photos.get(k).then(function(bl){ done[k]=1;
      if(!bl||!bl.size||bl.size<=110000) return; n++;
      return resize(bl).then(function(nb){ if(!nb||!nb.size||nb.size<5000||nb.size>bl.size*0.75) return;
        return (window.createImageBitmap?createImageBitmap(nb):Promise.resolve(true)).then(function(){ return Photos.put(k,nb); }).then(function(){ var pup=ls.get('alkyon-pup',{})||{}; delete pup[k]; ls.set('alkyon-pup',pup); }); }); }).catch(function(){}); }); });
  return q.then(function(){ ls.set('alkyon-v4-phz',done); return n; });
}catch(e){ return Promise.resolve(0); } }
setTimeout(function(){ if(!document.hidden) shrinkOld(); },25000);
if(!S()&&!ls.get(COWN,null)) commOwn(''); /* m-comm-uid: κινητό που ενημερώθηκε ενώ ήταν ήδη αποσυνδεδεμένο */
try{ if(S()&&clrFinish()) fMark(S()); }catch(e){}   /* m14: αλλαγή λογαριασμού που έμεινε στη μέση τελειώνει πριν διαβάσει κανείς τα δεδομένα */
B.cloud={live:{peek:livePeek,tick:liveTick,nav:liveNav,gap:liveGap,ok:liveOk,n:function(){ return liveN; }},ensure:ensure,resetSyncMarks:function(){ resetSyncMarks(); },pub:function(path){ return fetch(URL_+'/rest/v1/'+path,{headers:H(null)}); }, /* 1.14.21: ανάγνωση δημόσιων πινάκων χωρίς λογαριασμό */ providers:providers,oauthUrl:oauthUrl,owner:owner,mine:mine,ownerChoice:ownerChoice,askTok:function(){ return askTok; },localCount:localCount,rest:rest,storage:storage,session:S,signIn:signIn,signUp:signUp,signOut:signOut,commForget:commForget,wiped:wiped,setName:setName,sync:sync,verify:verify,recover:recover,resend:resend,fromLink:fromLink,setPassword:setPassword,state:function(){ return state; },errText:errText};
})();
