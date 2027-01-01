/* Alkyon 4 · trip-one (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ: αλλάζει και τη function «watch» (deploy) και το Garmin 1.12.27).
   Μία έξοδος όταν ψαρεύεις με κινητό και ρολόι:
   1) Το κινητό γράφει στις ρυθμίσεις του λογαριασμού (alkyon-trip-live) την ενεργή του έξοδο. Το ρολόι τη βλέπει στην πρόγνωση (pt) και, όταν ανοίξεις το Alkyon,
      ξεκινά την καταγραφή του με τον ίδιο κωδικό εξόδου. Τα ψάρια του ρολογιού μπαίνουν έτσι κατευθείαν στην έξοδο του κινητού.
   2) Αν ξεκινήσεις από το ρολόι, ο server γράφει ιδιωτική εγγραφή kind 'wlive'. Το κινητό, όταν ανοίξει, ξεκινά την ίδια έξοδο (B.tripJoin), χωρίς ειδοποίηση επαφής.
      watch-sync (1/12/2026): όταν τελειώσει η έξοδος στο ρολόι, τελειώνει και η έξοδος του κινητού με τον ίδιο κωδικό (όπου κι αν ξεκίνησε), με «Αναίρεση» 3′ (1.14.142: 1′ και «Κλείσε τώρα»).
      Όταν τελειώσει στο κινητό, ο server το δίνει στο ρολόι (pe) και το ρολόι σταματά με δόνηση.
   3) Ό,τι κι αν γίνει (ρολόι χωρίς σύνδεση, παλιά έκδοση), η έξοδος του ρολογιού που επικαλύπτεται χρονικά με έξοδο του κινητού ενώνεται μαζί της:
      η διαδρομή του ρολογιού μπαίνει μόνο αν το κινητό δεν έχει δική του, τα ψάρια του ρολογιού δείχνουν την έξοδο του κινητού, η εγγραφή του ρολογιού σβήνεται.
   Τίποτα από αυτά δεν πάει στους φίλους ή στα ανώνυμα δεδομένα (οι φίλοι βλέπουν μόνο bites/spots με τα πεδία της λίστας). */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls, KEY='alkyon-trip-live', DONE='alkyon-trip-wdone';
function safe(){ return ls.get('alkyon-safe',{})||{}; }
function C(){ return B.cloud; }
var kickT=null;
function kick(){ clearTimeout(kickT); kickT=setTimeout(function(){ try{ if(C()&&C().session&&C().session()&&C().sync) C().sync(); }catch(e){} },1500); }

/* 1) η ενεργή έξοδος του κινητού, για το ρολόι */
B.tripLiveSync=function(){ try{ var s=safe(), cur=ls.get(KEY,null);
  if(!s.active||!s.id){ if(cur&&B.store&&B.store.tripSlot&&B.store.tripSlot.others().some(function(o){ return o.s.id===cur.id; })) ls.set(KEY,null); /* m14: έξοδος άλλου λογαριασμού: ούτε ο κωδικός της στον τωρινό */ else if(cur&&cur.on){ ls.set(KEY,{id:cur.id,on:0,t:Date.now()}); kick(); } return null; }
  /* watch-sync: ws:1 = αυτό το κινητό ξέρει να κλείνει την έξοδο όταν τελειώσει στο ρολόι· μόνο τότε ο server κλείνει την ασφάλεια */
  if(!cur||cur.id!==s.id||!cur.on||!cur.ws){ var o={id:String(s.id),s:+s.start||Date.now(),on:1,ws:1,t:Date.now()}; ls.set(KEY,o); kick(); return o; }
  return cur; }catch(e){ return null; } };

/* 3) ένωση: η έξοδος του ρολογιού μέσα στην έξοδο του κινητού */
function span(t){ var a=+t.startMs||0, b=+t.endMs||a; return [a,b]; }
function overlap(w,p){ var x=span(w), y=span(p); return x[0]&&y[0]&&x[0]<=y[1]+5*60000&&y[0]<=x[1]+5*60000; }
B.tripWatchMerge=function(){ try{ var st=B.store; if(!st||!st.raw) return 0; var s=safe(), trips=st.raw('trips').filter(function(t){ return t&&!t.deleted; }), n=0;
  var phone=trips.filter(function(t){ return t.src!=='watch'&&t.startMs; }), watch=trips.filter(function(t){ return t.src==='watch'&&t.startMs; });
  watch.forEach(function(w){ var wid=w.sid||w.id;
    /* η έξοδος του κινητού τρέχει ακόμη και είναι η ίδια (ίδιος κωδικός ή επικάλυψη): περιμένει το τέλος της */
    if(s.active&&(wid===s.id||overlap(w,{startMs:s.start,endMs:Date.now()}))) return;
    var p=phone.filter(function(x){ return (x.sid||x.id)===wid; })[0]||phone.filter(function(x){ return overlap(w,x); }).sort(function(a,b){ return Math.abs(a.startMs-w.startMs)-Math.abs(b.startMs-w.startMs); })[0];
    if(!p) return;
    var pid=p.sid||p.id, np=Object.assign({},p,{garmin:1});
    if(!(p.track&&p.track.length>1)&&w.track&&w.track.length>1){ np.track=w.track; if(w.km!=null) np.km=w.km; }
    if(np.lat==null&&w.lat!=null){ np.lat=w.lat; np.lon=w.lon; }
    if(w.startMs<np.startMs) np.startMs=w.startMs; if((w.endMs||0)>(np.endMs||0)) np.endMs=w.endMs;
    st.save('trips',np);
    st.raw('bites').forEach(function(b){ if(b&&!b.deleted&&b.trip===wid) st.save('bites',Object.assign({},b,{trip:pid})); });
    st.remove('trips',w.id); n++; });
  if(n){ B.emit('store','alkyon-trips'); B.toast(n===1?T('⌚ Η έξοδος του ρολογιού ενώθηκε με την έξοδο του κινητού.','⌚ The watch trip was merged into the phone trip.'):n+T(' έξοδοι του ρολογιού ενώθηκαν με τις εξόδους του κινητού.',' watch trips were merged into the phone trips.')); }
  return n; }catch(e){ return 0; } };

/* 2) έξοδος που ξεκίνησε από το ρολόι */
var busy=false;
B.tripWatchPoll=function(){ var cl=C(); if(busy||!cl||!cl.session||!cl.session()||!B.garmin||!B.garmin.code||!B.garmin.code()) return Promise.resolve(null); busy=true;
  return cl.rest('records?kind=eq.wlive&id=eq.main&deleted=eq.false&select=data&limit=1').then(function(r){ return r.json(); }).then(function(rows){
    var d=rows&&rows[0]&&rows[0].data, s=safe(), now=Date.now(); if(!d||!d.tid) return null;
    var done=ls.get(DONE,[])||[];
    if(d.on&&now-(+d.s||0)<12*3600e3&&!s.active&&done.indexOf(d.tid)<0){ ls.set(DONE,done.concat([d.tid]).slice(-20)); if(B.tripJoin&&B.tripJoin(d.tid,+d.s||now)) return 'join'; }
    /* watch-sync (1/12/2026, απόφαση Dinos): τέλος στο ρολόι → τέλος και εδώ, για ΚΑΘΕ έξοδο με τον ίδιο κωδικό (και αν ξεκίνησε στο κινητό),
       με «Αναίρεση» για λίγα λεπτά. Μία φορά ανά έξοδο (μετά την αναίρεση δεν ξαναρωτά). */
    if(!d.on&&s.active&&s.id===d.tid&&done.indexOf('e:'+d.tid)<0){ ls.set(DONE,done.concat(['e:'+d.tid]).slice(-20)); B.tripWatchEnd(+d.e>s.start?+d.e:Date.now()); return 'end'; }
    return null; }).catch(function(){ return null; }).then(function(x){ busy=false; return x; }); };

/* watch-sync: λήξη από το ρολόι με «Αναίρεση». Η έξοδος κλείνει οριστικά μετά από UNDO_MS (ή με το επόμενο άνοιγμα της εφαρμογής, αν έχει περάσει).
   Ο server έκλεισε ήδη την ασφάλεια της εξόδου· η αναίρεση την ξανανοίγει (B.trip.reopen → safety_trips 'active'). */
/* watch-undo (6/12/2026, 1.14.142, απόφαση Dinos 06:25): περιθώριο 1′ αντί για 3′ και κουμπί «Κλείσε τώρα» δίπλα στην «Αναίρεση» */
var WEND='alkyon-trip-wend', UNDO_MS=60000, wT=null;
function pend(){ var p=ls.get(WEND,null), s=safe(); if(p&&(!s.active||s.id!==p.id)){ ls.set(WEND,null); return null; } return p; }
function finish(){ clearTimeout(wT); wT=null; var p=pend(); if(!p) return false; ls.set(WEND,null); if(B.trip&&B.trip.back) B.trip.back(p.e); return true; }
function undo(){ clearTimeout(wT); wT=null; var p=pend(); if(!p) return; ls.set(WEND,null); try{ if(B.trip&&B.trip.reopen) B.trip.reopen(); }catch(e){}
  ls.set(KEY,null); B.tripLiveSync(); B.toast(T('Η έξοδος συνεχίζει στο κινητό. Το ρολόι έχει σταματήσει την καταγραφή του.','The trip continues on the phone. The watch has stopped its own recording.'),6000); }
function nag(){ var p=pend(); if(!p) return; var left=Math.max(0,p.until-Date.now()); if(!left){ finish(); return; }
  var tl=left>=60000?Math.ceil(left/60000)+'′':Math.max(1,Math.ceil(left/1000))+'″';
  B.toast(T('⌚ Η έξοδος τελείωσε από το ρολόι. Κλείνει και εδώ σε ','⌚ The trip ended on the watch. It closes here too in ')+tl+'.',Math.min(left,60000),
    [{label:T('Κλείσε τώρα','Close now'),fn:finish},{label:T('Αναίρεση','Undo'),fn:undo}]);
  clearTimeout(wT); wT=setTimeout(finish,left); }
B.tripWatchEnd=function(endAt){ var s=safe(); if(!s.active||!s.id) return false; ls.set(WEND,{id:s.id,e:endAt||Date.now(),until:Date.now()+UNDO_MS}); nag(); return true; };
B.tripWatchPending=function(){ return pend(); };
B.tripWatchUndo=undo; B.tripWatchFinish=finish;

B.on&&B.on('trip',function(){ setTimeout(B.tripLiveSync,300); });
B.on&&B.on('tripend',function(){ clearTimeout(wT); wT=null; ls.set(WEND,null); setTimeout(B.tripLiveSync,300); setTimeout(B.tripWatchMerge,1500); });
B.on&&B.on('sync',function(x){ if(x&&!/…$/.test(x.msg||'')) setTimeout(B.tripWatchMerge,800); });
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible'){ setTimeout(nag,800); setTimeout(B.tripWatchPoll,1200); } });
/* watch-sync: σε έξοδο ο έλεγχος τρέχει και με κλειδωμένη οθόνη (όσο το σύστημα αφήνει την εφαρμογή να τρέχει, foreground service της εξόδου) */
setInterval(function(){ if(document.visibilityState==='visible'||safe().active) B.tripWatchPoll(); B.tripLiveSync(); },60000);
setTimeout(function(){ B.tripLiveSync(); nag(); B.tripWatchPoll(); B.tripWatchMerge(); },5000);
})();
