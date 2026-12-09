/* Alkyon 4 · dls-data Β 1.14.221 (Dinos 9/12/2026 10:35 «Β ΝΑΙ, χωρίς νέο κουμπί» · 11:39 «Κάνε ό,τι νομίζεις είναι σωστό» στον πίνακα):
   Απαγορεύσεις αλιείας Κύπρου από το ΤΚΧ (Hydrography_Data_EN, layer 64: 210 πολύγωνα, 36 κανόνες) — v4/data/cy-fish-rules.json.
   ΚΡΥΦΟ μέχρι τη γραπτή άδεια του ΤΚΧ: μόνο admin + λίστα testers (ίδια πύλη με τα «Τοπωνύμια θάλασσας», B.dlsNames.ok()).
   Χωρίς νέο κουμπί:
   - «Απαγόρευση»: στην Κύπρο οι περιοχές του ΤΚΧ (rk ban / neut / lara / aqua) αντί για το αρχείο του Τμήματος Αλιείας (zones.js)
   - «Περιορισμοί»: οι περιοχές του ΤΚΧ ανά τρόπο / εποχή / επαγγελματικά (rk swim / nets5 / pro), πορτοκαλί· οι περιοχές ProtectedSeas που
     βρίσκονται μέσα στην Κύπρο κρύβονται (όχι διπλά περιγράμματα)
   - ειδοποιήσεις / Καλύτερα σημεία (B.zoneCheck + zone-rules.js): ο κανόνας μετρά μόνο αν αφορά τον τρόπο ψαρέματος της μέρας
   Πίνακας (εγκρίθηκε 11:39): λουόμενοι = μόνο από ακτή, όλο τον χρόνο (ψαροντούφεκο όχι) · δίχτυα ως 5 m 1/5–31/10 (δεν αφορά καλάμι/ψαροντούφεκο) ·
   επαγγελματικά εργαλεία (γριγρί, τράτα, δράγα) φαίνονται χωρίς ειδοποίηση · ουδέτερες ζώνες: απαγόρευση για ερασιτέχνες.
   Δεν αγγίζει AlkyonScore, βάρη, Καλύτερα σημεία (βαθμό), ML. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN;
var DATA=null, DP=null, grpR=null, map=null;
var BANK={ban:1,neut:1,lara:1,aqua:1}, RK={swim:1,nets5:1,pro:1};
function ok(){ return !!(B.dlsNames&&B.dlsNames.ok()); }
function load(){ if(DATA) return Promise.resolve(DATA); if(DP) return DP;
  DP=fetch('data/cy-fish-rules.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){ DATA=(j&&j.z||[]).map(function(z){ z.src='dls'; return z; }); return DATA; }).catch(function(){ DP=null; return []; }); return DP; }
function active(){ return ok()&&!!DATA; }
function inCy(la,lo){ return la>34.4&&la<35.8&&lo>32.1&&lo<34.7; }
/* «Απαγόρευση» στην Κύπρο */
function bans(){ return active()?DATA.filter(function(z){ return BANK[z.rk]; }):null; }
/* «Περιορισμοί» στην Κύπρο */
function restr(){ return active()?DATA.filter(function(z){ return RK[z.rk]; }):[]; }
/* ProtectedSeas: κρύβεται ό,τι έχει κέντρο μέσα στην Κύπρο όταν δείχνουμε τα ΤΚΧ */
function hidePS(f){ if(!active()||!f||!f.b) return false; var b=f.b; return inCy((b[0]+b[2])/2,(b[1]+b[3])/2); }
var COL={swim:'#e8890c',nets5:'#c98a1a',pro:'#8a7a5c'};
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function sheet(z){ var ru=B.zoneToday?B.zoneToday(z):null;
  var body=h('div',null,h('p',{class:'p',text:z.d}),
    ru?h('div',{class:'ztoday'},ru.rows.map(function(x){ return h('p',{class:'sub',text:(x.k==='ban'?'⛔ ':x.k==='info'?'ℹ️ ':'✅ ')+x.n+': '+x.t}); })):null,
    h('p',{class:'foot',text:T('Πηγή: Τμήμα Κτηματολογίου και Χωρομετρίας (Spatial Fishery Restrictions). Έλεγξε την ισχύουσα νομοθεσία. Δοκιμαστικό: μόνο admin και testers.','Source: Department of Lands and Surveys (Spatial Fishery Restrictions). Check the law in force. Trial: admin and testers only.')}));
  B.sheet({title:z.n,body:body}); }
function drawR(on){ map=M(); if(!map) return; if(grpR){ map.removeLayer(grpR); grpR=null; } if(!on||!active()) return;
  grpR=L.layerGroup(); restr().forEach(function(z){ var c=COL[z.rk]||'#e8890c';
    L.polygon(z.p,{color:c,weight:1.3,dashArray:z.rk==='pro'?'2 6':'5 4',opacity:.85,fillColor:c,fillOpacity:z.rk==='pro'?0:.08,bubblingMouseEvents:false}).on('click',function(){ sheet(z); }).addTo(grpR); });
  grpR.addTo(map); }
B.dlsZones={ok:ok,load:load,active:active,bans:bans,restr:restr,hidePS:hidePS,drawR:drawR,sheet:sheet,_data:function(){ return DATA; }};
/* φορτώνει μόνο για όσους περνούν την πύλη */
function boot(){ if(ok()) load().then(function(){ try{ window.dispatchEvent(new Event('alkyon-dlszones')); }catch(e){} }); }
boot(); setTimeout(boot,3500);
})();
