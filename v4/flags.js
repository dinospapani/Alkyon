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
var KNOWN={sect3:'Τομή βυθού · δοκιμή (γραμμή στο Προφίλ, νέο άνοιγμα)',ownzone:'Τελείες στον Χάρτη: ως πού φτάνει το «Κύμα Alkyon»',coastw2:'Κύμα κοντά στην ακτή: νέος υπολογισμός w2a (κλειστό = ο παλιός)',oldcond:'Συνθήκες παλιών ψαριών (επανυπολογισμός)',snaps:'Πρόγνωση εξόδου στον λογαριασμό (ακρίβεια)',seaask:'«Πώς είναι το κύμα;»',wavesend:'Αποστολή αναφοράς κύματος στο Alkyon (m-wave-tell)',nearlim:'«! Κοντά στο όριό σου» πάνω από το 80 % του ορίου',windnote:'«κράτα περιθώριο στον άνεμο ›» δίπλα στο «μέσα στα όριά σου»',fishzone:'Έναρξη εξόδου: ζώνη «Πού · Πώς · Από πού» (m-fishctx-start β1)',fishstart:'Έναρξη εξόδου: «Με ποιο σκάφος;» (m-fishctx-start α)',start2:'Νέα Έναρξη εξόδου για θάλασσα, και «Εργαλεία» στον Χάρτη (κλειστό = η προηγούμενη Έναρξη)'};
function vnum(v){ var m=/^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(v||''); return m?(+m[1])*1e6+(+m[2])*1e3+(+(m[3]||0)):0; }
function cur(){ return vnum(window.ALKYON_VERSION); }
var off={};
function clean(j){ var o={}; if(!j||typeof j!=='object'||!j.off||typeof j.off!=='object') return null;
  Object.keys(j.off).forEach(function(k){ if(NEVER[k]) return; var e=j.off[k]; o[k]=(e&&typeof e==='object')?{from:e.from||'',to:e.to||''}:{}; }); return o; }
function load(){ var c=ls.get(KEY,null); off=(c&&c.off&&Date.now()-(+c.t||0)<TTL)?c.off:{}; }
function flag(k){ if(NEVER[k]) return true; var e=off[k]; if(!e) return true; var v=cur();
  if(e.from&&v&&v<vnum(e.from)) return true; if(e.to&&v&&v>vnum(e.to)) return true; return false; }
function url(){ var s=window.AKN&&window.AKN.site; return (s||'../')+'flags.json?_='+Date.now(); }
var busy=false;
function refresh(){ if(busy||navigator.onLine===false) return Promise.resolve(false); busy=true;
  return fetch(url(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }).then(function(j){ busy=false;
    var o=clean(j); if(!o) return false;                          /* χωρίς αρχείο / χαλασμένο: κρατά ό,τι είχε (ή όλα ανοιχτά) */
    var was=JSON.stringify(off); off=o; ls.set(KEY,{t:Date.now(),off:o}); if(was!==JSON.stringify(o)) try{ B.emit('flags',o); }catch(e){} return true; }); }
load();
B.flag=flag; B.flags={refresh:refresh,known:KNOWN,never:NEVER,_set:function(o){ off=clean({off:o})||{}; },_vnum:vnum};
setTimeout(refresh,6000);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') refresh(); });
setInterval(refresh,30*60000);
})();
