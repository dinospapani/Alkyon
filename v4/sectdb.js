/* Alkyon · Τομή βυθού v3 · sectdb: προσαρμογέας IndexedDB για την τοπική βάση συμβάντων (sectev). Κλάδος m-sect-drift-b1a (Μ6.24α).
   Δίνει στο sectev τη διεπαφή {get, put, del, keys, all}. Η IndexedDB ΔΙΝΕΤΑΙ απ' έξω (make({idb})): εδώ δεν υπάρχει καθολική μεταβλητή, δίκτυο, DOM ή ρολόι,
   ώστε τα tests να τρέχουν με ψεύτικη (το CI δεν εγκαθιστά πακέτα) και η οθόνη να δίνει την πραγματική.
   Δύο χώροι στην ίδια βάση, πάντα στην ΙΔΙΑ συναλλαγή: «ev» = ολόκληρη η εγγραφή (με ίχνος), «meta» = τα μικρά στοιχεία της. Το άνοιγμα διαβάζει μόνο το «meta»
   (μία ανάγνωση), όχι ως 10.000 ίχνη.
   Επιτυχία εγγραφής / σβησίματος ΜΟΝΟ όταν ολοκληρωθεί η συναλλαγή (oncomplete)· σε ακύρωση (onabort) αποτυχία, με why 'quota' όταν γέμισε ο χώρος.
   Η σύνδεση ξανανοίγει μόνη της αν ο browser την κλείσει (iOS μετά από παρασκήνιο: onclose) ή αν άλλη καρτέλα ζητήσει νέα έκδοση (onversionchange → κλείνουμε).
   Για την οθόνη (όχι εδώ): να πιάνει το throw του make όταν λείπει η IndexedDB, και να ζητά navigator.storage.persist() (το iOS καθαρίζει αποθήκες ιστοσελίδων που δεν ανοίγουν για μέρες).
   Όρια: τίποτα δεν δοκιμάστηκε σε πραγματικό κινητό ή πραγματική IndexedDB (μόνο ψεύτικη στα unit tests)· ιδιωτική περιήγηση και γεμάτος δίσκος όπως τα αναφέρει ο browser. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), api=factory();
  if(node) module.exports=api; else { root.AK=root.AK||{}; root.AK.sectDb=api; }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
var DBV=1, EV='ev', META='meta', MKEYS=['v','id','kind','t','uid','sess','cast','rod'];
function metaOf(r){ var o={}; if(r&&typeof r==='object') MKEYS.forEach(function(k){ if(r[k]!==undefined) o[k]=r[k]; }); return o; }
function err(why,e){ var x=new Error('sectdb: '+why); x.why=why; x.cause=e||null; return x; }
function whyOf(e){ var n=e&&e.name||''; return n==='QuotaExceededError'?'quota':n==='InvalidStateError'||n==='TransactionInactiveError'?'closed':'store'; }

function make(opt){ opt=opt||{}; var idb=opt.idb, name=typeof opt.name==='string'&&opt.name?opt.name:'alkyon-sect', db=null, opening=null, stats={opens:0,reopens:0,aborts:0},
    timer=typeof opt.timer==='function'?opt.timer:null, openMs=typeof opt.openMs==='number'&&opt.openMs>0?opt.openMs:10000;   /* timer: το setTimeout του καλούντος. Χωρίς αυτό δεν υπάρχει όριο χρόνου στο άνοιγμα. */
  if(!idb||typeof idb.open!=='function') throw new Error('sectdb: λείπει η IndexedDB');
  function conn(){ if(db) return Promise.resolve(db); if(opening) return opening;
    opening=new Promise(function(res,rej){ var rq, done=false, blocked=false;
      function fail(e){ if(done) return; done=true; opening=null; rej(e); }
      try{ rq=idb.open(name,DBV); }catch(e){ fail(err(whyOf(e),e)); return; }
      /* άνοιγμα που δεν απαντά ποτέ (ή μένει μπλοκαρισμένο από άλλη καρτέλα) δεν κρεμά την ουρά: απόρριψη στο όριο χρόνου, και η επόμενη κλήση ξαναδοκιμάζει */
      if(timer) timer(function(){ fail(err(blocked?'blocked':'timeout')); },openMs);
      rq.onupgradeneeded=function(){ var d=rq.result, have=d.objectStoreNames; function has(n){ return have&&typeof have.contains==='function'&&have.contains(n); }
        if(!has(EV)) d.createObjectStore(EV); if(!has(META)) d.createObjectStore(META); };
      rq.onblocked=function(){ blocked=true; if(!timer) fail(err('blocked')); };   /* το αίτημα μένει ζωντανό και μπορεί να πετύχει αργότερα: περιμένουμε ως το όριο χρόνου */
      rq.onerror=function(){ fail(err(whyOf(rq.error),rq.error)); };
      rq.onsuccess=function(){ var d=rq.result; if(done){ try{ d.close(); }catch(e){} return; }   /* άργησε, έχουμε ήδη απορρίψει: όχι ορφανή σύνδεση */
        done=true; stats.opens++; if(stats.opens>1) stats.reopens++;
        d.onclose=function(){ if(db===d) db=null; };   /* ο browser έκλεισε τη σύνδεση: η επόμενη κλήση ξανανοίγει */
        d.onversionchange=function(){ try{ d.close(); }catch(e){} if(db===d) db=null; };
        db=d; opening=null; res(d); }; });
    return opening; }
  /* μία συναλλαγή· fn(tx) βάζει τα αιτήματα και γυρίζει συνάρτηση που δίνει το αποτέλεσμα ΟΤΑΝ η συναλλαγή ολοκληρωθεί. Μία επανάληψη αν η σύνδεση είχε κλείσει. */
  function run(mode,stores,fn,again){ return conn().then(function(d){ return new Promise(function(res,rej){ var tx, out;
        try{ tx=mode==='readwrite'?d.transaction(stores,mode,{durability:'strict'}):d.transaction(stores,mode); }catch(e){   /* strict: «ολοκληρώθηκε» = γράφτηκε στον δίσκο, όπου ο browser το υποστηρίζει */ if(db===d) db=null; rej(err('closed',e)); return; }
        tx.oncomplete=function(){ res(out?out():undefined); };
        tx.onabort=function(){ stats.aborts++; rej(err(whyOf(tx.error),tx.error)); };
        tx.onerror=function(){};   /* το σφάλμα αιτήματος φτάνει ως onabort· εδώ μόνο για να μη μείνει αχειρίστο */
        try{ out=fn(tx); }catch(e){ try{ tx.abort(); }catch(e2){} rej(err(whyOf(e),e)); } }); })
      .catch(function(e){ if(!again&&e&&e.why==='closed') return run(mode,stores,fn,true); throw e; }); }
  function get(key){ return run('readonly',[EV],function(tx){ var rq=tx.objectStore(EV).get(key); return function(){ return rq.result===undefined?null:rq.result; }; }); }
  function put(key,rec){ return run('readwrite',[EV,META],function(tx){ tx.objectStore(EV).put(rec,key); tx.objectStore(META).put(metaOf(rec),key); return null; }); }
  function del(key){ return run('readwrite',[EV,META],function(tx){ tx.objectStore(EV).delete(key); tx.objectStore(META).delete(key); return null; }); }
  function keys(){ return run('readonly',[EV],function(tx){ var rq=tx.objectStore(EV).getAllKeys(); return function(){ return rq.result||[]; }; }); }
  /* [[κλειδί, μικρά στοιχεία]] σε ΜΙΑ συναλλαγή· κλειδί του «ev» χωρίς «meta» (παλιά ή μισή εγγραφή) γυρίζει με null: το sectev το διαβάζει τότε ολόκληρο, δεν το χάνει */
  function all(){ return run('readonly',[EV,META],function(tx){ var kq=tx.objectStore(EV).getAllKeys(), mk=tx.objectStore(META).getAllKeys(), mv=tx.objectStore(META).getAll();
      return function(){ var m=Object.create(null), K=mk.result||[], Vs=mv.result||[], i; for(i=0;i<K.length;i++) m[K[i]]=Vs[i]; return (kq.result||[]).map(function(k){ return [k,m[k]===undefined?null:m[k]]; }); }; }); }
  function close(){ if(db){ try{ db.close(); }catch(e){} db=null; } }
  return {get:get,put:put,del:del,keys:keys,all:all,close:close,stats:function(){ return {opens:stats.opens,reopens:stats.reopens,aborts:stats.aborts,open:!!db}; }}; }
/* «Ανοιχτή αλλού»: ένα μόνο στιγμιότυπο της οθόνης γράφει στη βάση (δύο καρτέλες δεν συντονίζονται). lock({locks: navigator.locks}) →
   {ok:true, release} αν πήραμε το κλείδωμα· {ok:false} αν το κρατά άλλη καρτέλα (η οθόνη γράφει «ανοιχτή αλλού» και δεν γράφει συμβάντα)·
   {ok:true, weak:true} όταν ο browser δεν έχει κλειδώματα ή αποτύχει το αίτημα: προχωράμε χωρίς προστασία, και η οθόνη το ξέρει.
   Το κλείδωμα φεύγει με release() ή όταν κλείσει η καρτέλα. Για την οθόνη: release() στο κλείσιμο της Τομής και στο pagehide (παγωμένη καρτέλα το κρατά όσο ζει),
   νέα προσπάθεια όταν η καρτέλα ξαναφανεί (το {ok:false} δεν ειδοποιεί όταν ελευθερωθεί), και το weak να φαίνεται. Δεν υπάρχει όριο χρόνου αν ο browser δεν απαντήσει. */
function lock(opt){ opt=opt||{}; var L=opt.locks, name=typeof opt.name==='string'&&opt.name?opt.name:'alkyon-sect-ui', none=function(){};
  if(!L||typeof L.request!=='function') return Promise.resolve({ok:true,weak:true,release:none});
  return new Promise(function(res){ var rel, held=new Promise(function(r){ rel=r; });
    try{ Promise.resolve(L.request(name,{ifAvailable:true},function(lk){ if(!lk){ res({ok:false,weak:false,release:none}); return undefined; } res({ok:true,weak:false,release:function(){ rel(); }}); return held; }))
        .catch(function(){ res({ok:true,weak:true,release:none}); }); }
    catch(e){ res({ok:true,weak:true,release:none}); } }); }
return {DBV:DBV,make:make,metaOf:metaOf,lock:lock};
});
