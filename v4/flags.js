/* Alkyon 4 · m-flags (Dinos 15/12/2026 18:47 «Ναι»): διακόπτες από απόσταση (kill switch) χωρίς νέα έκδοση στα stores.
   Αρχείο https://alkyonfishing.com/flags.json (στο web: ../flags.json), π.χ.
     {"v":1,"off":{"oldcond":{"to":"1.14.295","why":"λάθος υπολογισμός"},"seaask":{}}}
   - Λειτουργία που ΔΕΝ γράφεται στο "off" είναι ανοιχτή. Χωρίς αρχείο / χωρίς σήμα / χαλασμένο αρχείο: όλα ανοιχτά (ή η τελευταία
     καλή λίστα που κρατήθηκε στο κινητό, για 7 μέρες).
   - "from"/"to" (προαιρετικά): ισχύει μόνο για τις εκδόσεις από…έως (π.χ. κλείνει μόνο στις εκδόσεις που έχουν το πρόβλημα).
   - ΠΟΤΕ δεν κλείνουν από εδώ: SOS, MOB, έξοδος, ειδοποίηση επαφής, ημερολόγιο (λίστα NEVER).
   Δεν στέλνει τίποτα για τον χρήστη (μόνο κατεβάζει το αρχείο). NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, ls=B.ls, KEY='alkyon-flags', TTL=7*86400000;
var NEVER={sos:1,mob:1,trip:1,safety:1,contact:1,log:1};
/* γνωστοί διακόπτες (για τον «Έλεγχο» και τα tests): ό,τι άλλο γραφτεί στο αρχείο απλώς αγνοείται από τον κώδικα που δεν το ρωτά */
var KNOWN={sect3:'Τομή βυθού · δοκιμή (γραμμή στο Προφίλ, νέο άνοιγμα)',tripcard:'Χάρτης σε έξοδο: ο καιρός στην κάτω κάρτα (κλειστό = η παλιά πάνω κάρτα)',ownzone:'Τελείες στον Χάρτη: ως πού φτάνει το «Κύμα Alkyon»',coastw2:'Κύμα κοντά στην ακτή: νέος υπολογισμός w2a (κλειστό = ο παλιός)',oldcond:'Συνθήκες παλιών ψαριών (επανυπολογισμός)',snaps:'Πρόγνωση εξόδου στον λογαριασμό (ακρίβεια)',seaask:'«Πώς είναι το κύμα;»',wavesend:'Αποστολή αναφοράς κύματος στο Alkyon (m-wave-tell)',nearlim:'«! Κοντά στο όριό σου» πάνω από το 80 % του ορίου',windnote:'«κράτα περιθώριο στον άνεμο ›» δίπλα στο «μέσα στα όριά σου»',fishzone:'Έναρξη εξόδου: ζώνη «Πού · Πώς · Από πού» (m-fishctx-start β1)',fishstart:'Έναρξη εξόδου: «Με ποιο σκάφος;» (m-fishctx-start α)',start2:'Νέα Έναρξη εξόδου για θάλασσα, και «Εργαλεία» στον Χάρτη (κλειστό = η προηγούμενη Έναρξη)',tzrepair:'Διόρθωση ώρας καιρού σε παλιά ψάρια (m-tz-repair, ανοίγει μόνο από το "on")',tzauto:'Η ίδια διόρθωση χωρίς ερώτηση (m-tz-auto· κλειστό, ανοίγει μόνο από το "on", μαζί με το tzrepair)'};
function vnum(v){ var m=/^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(v||''); return m?(+m[1])*1e6+(+m[2])*1e3+(+(m[3]||0)):0; }
function cur(){ return vnum(window.ALKYON_VERSION); }
var off={}, onL={};
/* m-tz-repair: διακόπτες ΚΛΕΙΣΤΟΙ από την αρχή. Ανοίγουν μόνο με "on":{"tzrepair":{"from":"1.14.x","who":["…"]}}: who = αποτυπώματα λογαριασμών (B.flagId), ή "*" για όλους.
   'tzauto' (m-tz-auto): μαζί με το tzrepair, η διόρθωση γίνεται χωρίς ερώτηση και χωρίς μήνυμα.
   Χωρίς αρχείο, χωρίς who ή με παλιό αρχείο (> 7 μέρες): κλειστό. */
function fid(t){ t='tzfix1|'+t; var a=0xdeadbeef, b=0x41c6ce57, i, c; for(i=0;i<t.length;i++){ c=t.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); }
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909); b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909); return (4294967296*(2097151&b)+(a>>>0)).toString(36); }
function cleanOn(j){ var o={}, x=j&&j.on; if(!x||typeof x!=='object') return o; Object.keys(x).forEach(function(k){ var e=x[k]; if(e&&typeof e==='object'&&Array.isArray(e.who)) o[k]={from:e.from||'',to:e.to||'',who:e.who.map(String)}; }); return o; }
function flagOn(k){ var e=onL[k]; if(!e||!flag(k)) return false; var v=cur(); if((e.from||e.to)&&!v) return false; if(e.from&&v<vnum(e.from)) return false; if(e.to&&v>vnum(e.to)) return false;
  if(e.who.indexOf('*')>=0) return true; var s=ls.get('alkyon-sess',null); return !!(s&&s.uid)&&e.who.indexOf(fid(s.uid))>=0; }
function clean(j){ var o={}; if(!j||typeof j!=='object'||!j.off||typeof j.off!=='object') return null;
  Object.keys(j.off).forEach(function(k){ if(NEVER[k]) return; var e=j.off[k]; o[k]=(e&&typeof e==='object')?{from:e.from||'',to:e.to||''}:{}; }); return o; }
function load(){ var c=ls.get(KEY,null); var ok=c&&c.off&&Date.now()-(+c.t||0)<TTL; off=ok?c.off:{}; onL=ok?cleanOn(c):{}; }
function flag(k){ if(NEVER[k]) return true; var e=off[k]; if(!e) return true; var v=cur();
  if(e.from&&v&&v<vnum(e.from)) return true; if(e.to&&v&&v>vnum(e.to)) return true; return false; }
function url(){ var s=window.AKN&&window.AKN.site; return (s||'../')+'flags.json?_='+Date.now(); }
var busy=false;
function refresh(){ if(busy||navigator.onLine===false) return Promise.resolve(false); busy=true;
  return fetch(url(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }).then(function(j){ busy=false;
    var o=clean(j); if(!o) return false;                          /* χωρίς αρχείο / χαλασμένο: κρατά ό,τι είχε (ή όλα ανοιχτά) */
    var was=JSON.stringify([off,onL]); off=o; onL=cleanOn(j); ls.set(KEY,Object.keys(onL).length?{t:Date.now(),off:o,on:onL}:{t:Date.now(),off:o}); if(was!==JSON.stringify([o,onL])) try{ B.emit('flags',o); }catch(e){} return true; }); }
load();
B.flag=flag; B.flagOn=flagOn; B.flagId=fid; B.flags={_on:function(o){ onL=cleanOn({on:o}); },refresh:refresh,known:KNOWN,never:NEVER,_set:function(o){ off=clean({off:o})||{}; },_vnum:vnum};
setTimeout(refresh,6000);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') refresh(); });
setInterval(refresh,30*60000);
})();
