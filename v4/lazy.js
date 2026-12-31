/* Alkyon 1.3.1 · φόρτωση κατά απαίτηση.
   Ο χάρτης (map-view, wxfx, seabed, bestspot) και οι σπάνιες σελίδες (Βοήθεια, Σκάφος, Φίλοι, Έλεγχος, Εξοπλισμός από 1.3.2) δεν φορτώνονται στο άνοιγμα.
   Φορτώνονται την πρώτη φορά που τις ανοίγεις ή που κάποιο κουμπί τις χρειάζεται.
   Οι «γέφυρες» παρακάτω έχουν το ίδιο όνομα με τις πραγματικές συναρτήσεις: φορτώνουν το αρχείο και καλούν την πραγματική,
   που αντικαθιστά τη γέφυρα μόλις φορτωθεί. Όλα τα αρχεία είναι στο cache του service worker, οπότε δουλεύουν και offline. */
(function(){
'use strict';
var B=window.AK, T=B.T;
var MAP=['wxstore.js','legdock.js','troll.js','worldland.js','medland.js','map-view.js','wxfx.js','wxtop.js','wxpill.js','wxcard.js','ownzone.js','seabed.js','wrecks.js','seamarks.js','habitat.js','shallows.js','../spdepth.js','seafloor.js','bestspot.js','seacal.js','seareports.js','portnotes.js','mydepth.js','sphab.js','section.js','castsim.js','sectaim.js','dlsnames.js','dlszones.js','depthbest.js']; /* 1.5.3: medland = στεριά σε όλη τη Μεσόγειο */
/* 1.5.2: το Leaflet κατεβαίνει μαζί με τα αρχεία του χάρτη, όχι μετά */
function loadMap(){ if(B.leaflet) B.leaflet().catch(function(){}); return B.loadScripts(MAP); }
B.loadMap=loadMap;
/* m-map-offwx: αποθήκη καιρού του Χάρτη (wxstore.js). Εκτός Χάρτη φορτώνει μόνο όταν τη χρειαστεί το «Θα βγω» ή το σβήσιμο.
   B.wxForget: Αποσύνδεση / διαγραφή λογαριασμού. Γράφεται πρώτα ως εκκρεμές, ώστε να μη χαθεί αν κλείσει η εφαρμογή· σε ενεργή έξοδο σβήνεται στο τέλος της. */
B.wxDb=function(){ return B.loadScripts(['wxstore.js']).then(function(){ if(!B.wxStore) throw new Error('nowxstore'); return B.wxStore; }); };
var WXD='alkyon-wx-del'; function wxSweep(uid){ var a=B.ls.get(WXD,[]); if((!Array.isArray(a)||!a.length)&&typeof uid!=='string') return; B.wxDb().then(function(S){ return S.sweep(typeof uid==='string'?uid:''); }).catch(function(){}); }
B.wxForget=function(uid){ if(!uid) return; var a=B.ls.get(WXD,[]); a=Array.isArray(a)?a:[]; if(a.indexOf(uid)<0) a.push(uid); var ok=B.ls.set(WXD,a); setTimeout(function(){ wxSweep(ok===false?uid:null); },0); }; /* γεμάτη μνήμη: σβήνεται αμέσως, αφού δεν γράφεται ως εκκρεμές */
setTimeout(wxSweep,6000); if(B.on) B.on('tripend',function(){ setTimeout(wxSweep,1500); });
/* 1.14.62: προφόρτωση. Λίγα δευτερόλεπτα μετά το άνοιγμα της εφαρμογής (με σύνδεση, όχι σε «εξοικονόμηση δεδομένων») φορτώνονται από πριν
   τα αρχεία του Χάρτη και ζεσταίνονται ο άνεμος της Κύπρου και ο κατάλογος ακτής, ώστε ο Χάρτης και τα στρώματα Άνεμος/Κύμα να ανοίγουν αμέσως. */
(function(){ var done=false; function go(){ if(done) return; if(document.hidden){ setTimeout(go,4000); return; } done=true;
  try{ if(navigator.onLine===false||(navigator.connection&&navigator.connection.saveData)) return; }catch(e){}
  loadMap().catch(function(){});
  ['../bathy-lines.js','../windmap.js','../windlocal.js','../seastate-core.js','../seastate.js','../ruler.js','../ports.js','../orient.js','../navigator.js','../route.js','../cx_index.json'].forEach(function(f){ try{ fetch(f).catch(function(){}); }catch(e){} });
  try{ var p=B.lastPos&&B.lastPos(); if(p&&p.lat>=33.4&&p.lat<=36.0&&p.lon>=31.4&&p.lon<=35.4) fetch('https://alkyonfishing.com/live/wind/cy-wind.json?h='+new Date().toISOString().slice(0,13)).catch(function(){});   /* m-protect-data: από το R2 (ο windmap έχει εφεδρεία το GitHub) */ }catch(e){} }
  var idle=window.requestIdleCallback||function(f){ return setTimeout(f,1); }; setTimeout(function(){ idle(go,{timeout:4000}); },4500); })();
function fail(){ B.toast&&B.toast(T('Ο χάρτης δεν φορτώθηκε. Έλεγξε τη σύνδεση και ξαναδοκίμασε.','The map did not load. Check your connection and try again.')); }
/* γέφυρα: φορτώνει τον χάρτη και καλεί την πραγματική συνάρτηση (αν η γέφυρα δεν έχει αντικατασταθεί, δεν καλεί τον εαυτό της) */
function bridge(name){ var self=function(){ var a=arguments; loadMap().then(function(){ var f=B[name]; if(typeof f==='function'&&f!==self) f.apply(null,a); }).catch(fail); }; B[name]=self; }
['mapGo','goTo','replayTrip','spotSheet','spotFormAt','mapPick'].forEach(function(n){ if(!B[n]) bridge(n); });
/* μόνο το Leaflet (για τον μικρό χάρτη στην Πρόγνωση και στην επιλογή σημείου), χωρίς όλο τον χάρτη */
if(!B.leaflet){ var lp=null; B.leaflet=function(){ if(window.L) return Promise.resolve(window.L); if(lp) return lp;
  lp=new Promise(function(res,rej){ var c=document.createElement('link'); c.rel='stylesheet'; c.href='../leaflet.css'; document.head.appendChild(c);
    var s=document.createElement('script'); s.src='../leaflet.js'; s.onload=function(){ res(window.L); }; s.onerror=function(){ lp=null; rej(); }; document.head.appendChild(s); });
  return lp; }; }
/* καλύτερα σημεία: το κουμπί στο «Πού να πάω» */
if(!B.bestSpots){ var bs={ on:function(){ return false; }, go:function(){ var a=arguments; loadMap().then(function(){ if(B.bestSpots&&B.bestSpots!==bs) B.bestSpots.go.apply(null,a); }).catch(fail); } }; B.bestSpots=bs; }
/* ίδια διεύθυνση tiles με τον χάρτη: για το κατέβασμα χαρτών πριν την έξοδο (alerts-view, prefetch) */
if(!B.tileTpl) B.tileTpl={sat:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',sea:'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'};
/* σελίδες */
B.lazyView('map',T('Χάρτης','Map'),MAP);
/* perf-fix 1.14.229 (Πακέτο 6, πρόταση 2 · Dinos 9/12 16:22 «πριν»): εικόνες εξοπλισμού (tackle-art.js) και εργαλεία δεδομένων (datatools.js)
   δεν φορτώνονται στο πρώτο άνοιγμα αλλά ~1,5″ μετά (ή αμέσως όταν ανοίξεις Προφίλ/Εξοπλισμό). Όλες οι χρήσεις τους έξω από τα αρχεία έχουν ήδη έλεγχο ύπαρξης. */
var DEFER=['tackle-art.js','datatools.js']; B.loadDeferred=function(){ return B.loadScripts(DEFER); };
(function(){ var idle=window.requestIdleCallback||function(f){ return setTimeout(f,1); }, go=function(){ setTimeout(function(){ idle(function(){ B.loadDeferred().catch(function(){}); },{timeout:2000}); },1500); };
  if(document.readyState==='complete') go(); else window.addEventListener('load',go,{once:true}); })();
/* στάδιο 8 (29/11/2026, ταχύτητα): Προφίλ και Κοινότητα φορτώνονται όταν τις ανοίξεις (~51 KB gz λιγότερα στην πρώτη φόρτωση).
   Γέφυρες για ό,τι καλούν άλλες σελίδες: ασύγχρονες (φορτώνουν το αρχείο και καλούν την πραγματική) και σύγχρονες με την ίδια λογική με το πραγματικό αρχείο. */
/* συρτή (troll.js, ~57 KB gz): εκτός της πρώτης φόρτωσης. Φορτώνει αμέσως αν υπάρχει ενεργή έξοδος (για τη σωστή θέση του ψαριού στη συρτή),
   αλλιώς λίγο μετά το άνοιγμα (και offline, από τον service worker). Όλες οι χρήσεις του B.troll έξω από το αρχείο έχουν ήδη έλεγχο ύπαρξης. */
(function(){ var go=function(){ B.loadScripts(['troll.js']).catch(function(){}); }; var act=false; try{ var sf=B.ls.get('alkyon-safe',null); act=!!(sf&&sf.active); }catch(e){}
  if(act) go(); else setTimeout(function(){ (window.requestIdleCallback||function(f){ return setTimeout(f,1); })(go,{timeout:2500}); },1200); })();
B.lazyView('profile',T('Προφίλ','Profile'),['datatools.js','profile-view.js']);
B.lazyView('community',T('Κοινότητα','Community'),['community-view.js']);
function lbridge(name,file){ if(B[name]) return; var self=function(){ var a=arguments; B.loadScripts([file]).then(function(){ var f=B[name]; if(typeof f==='function'&&f!==self) f.apply(null,a); }).catch(function(){ B.toast&&B.toast(T('Δεν φορτώθηκε. Έλεγξε τη σύνδεση και ξαναδοκίμασε.','Could not load. Check your connection and try again.')); }); }; B[name]=self; }
['openMessages','msgThread','feedbackSheet'].forEach(function(n){ lbridge(n,'profile-view.js'); });
lbridge('commShare','community-view.js');
if(!B.commShared) B.commShared=function(id){ var s=B.ls.get('alkyon-comm-shared',{})||{}; return !!s[id]; };
if(!B.commFollows) B.commFollows=function(){ var a=B.ls.get('alkyon-comm-follow',[]); return (Array.isArray(a)?a:[]).filter(function(x){ return x&&x.u; }).map(function(x){ return x.u; }); };
if(!B.commSpEnt) B.commSpEnt=function(name,la){ var K=window.SPKB||[]; if(la){ var l=String(la).toLowerCase(), e=K.filter(function(k){ return k.l.toLowerCase()===l; })[0]; if(e) return e; }
  var n=String(name||'').trim().toLowerCase(); if(!n) return null; return K.filter(function(k){ return k.n.toLowerCase()===n||(k.en||'').toLowerCase()===n||(k.a||[]).some(function(a){ return String(a).toLowerCase()===n; }); })[0]||null; };
B.lazyView('help',T('Πώς δουλεύει','How it works'),['help.js']);
B.lazyView('boat',T('Σκάφος','Boat'),['boat-view.js']);
B.lazyView('friends',T('Φίλοι','Friends'),['friends-view.js']);
B.lazyView('tackle',T('Εξοπλισμός','Tackle'),['tackle-art.js','tackle-view.js']); /* 1.3.2: το backup και τα ονόματα/βάρη είναι στο tackle-core.js (φορτώνεται στο άνοιγμα) */
B.lazyView('check',T('Έλεγχος συστήματος','System check'),['syscheck.js']);
B.lazyView('sysmap',T('Χάρτης συστήματος','System map'),['sysmap-data.js','sysmap.js']); /* m-sysmap: μόνο διαχειριστής */
/* εργασίες που έτρεχαν στο άνοιγμα από αυτά τα αρχεία:
   · «Τι νέο υπάρχει» (help.js): φορτώνεται μόνο αν άλλαξε η έκδοση από την τελευταία φορά
   · υπενθυμίσεις συντήρησης σκάφους (boat-view.js): μόνο για το προφίλ «Βάρκα» */
function idle(f,ms){ setTimeout(function(){ (window.requestIdleCallback||function(cb){ cb(); })(f); },ms); }
idle(function(){ var seen=null; try{ seen=JSON.parse(localStorage.getItem('alkyon-v4-news')); }catch(e){}
  if(seen!==window.ALKYON_VERSION) B.loadScripts(['help.js']).catch(function(){}); },1500);
idle(function(){ if(B.prof&&B.prof()==='boat') B.loadScripts(['boat-view.js']).catch(function(){}); },2500);
/* m-tz-repair: διόρθωση ώρας καιρού σε παλιά ψάρια. Κλειστή: φορτώνεται μόνο αν ανοίξει ο διακόπτης για αυτόν τον λογαριασμό, ή αν έχει ήδη γίνει (για την «Αναίρεση») */
(function(){ function go(){ try{ var S=B.store; if((B.flagOn&&B.flagOn('tzrepair'))||S.raw('bites').some(function(b){ return b&&b.tz0&&b.tz0.st==='done'; })||S.raw('trips').some(function(t){ return t&&t.ms0&&t.ms0.st==='done'; })) B.loadScripts(['tzfix.js']).then(function(){ B.tzFix.boot(); }).catch(function(){}); }catch(e){} }
  idle(go,9000); if(B.on) B.on('flags',go); })();
/* ο χάρτης φορτώνεται και μόνος του λίγο μετά το άνοιγμα, όταν η εφαρμογή δεν κάνει τίποτα άλλο: έτσι ανοίγει αμέσως όταν τον πατήσεις,
   χωρίς να καθυστερεί την πρώτη οθόνη. Σε αργή σύνδεση (2g / εξοικονόμηση δεδομένων) περιμένει να τον ανοίξεις. */
idle(function(){ var cn=navigator.connection||{}; if(cn.saveData||/2g/.test(cn.effectiveType||'')) return; loadMap().catch(function(){}); },5000);
})();
