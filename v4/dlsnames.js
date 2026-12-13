/* Alkyon 4 · dls-data 1.14.220 (Dinos 9/12/2026 10:35 «Α. ΝΑΙ στα 1–4»): «Τοπωνύμια θάλασσας» του Τμήματος Κτηματολογίου και Χωρομετρίας (ΤΚΧ).
   803 επίσημα θαλάσσια ονόματα της Κύπρου (Hydrography_Data_EN, layer 43) μέσα στην εφαρμογή (v4/data/cy-sea-names.json, ανανέωση: tools/fetch-sea-names.py).
   ΚΡΥΦΟ μέχρι τη γραπτή άδεια του ΤΚΧ: μόνο ο διαχειριστής και οι λογαριασμοί της λίστας v4/data/dls-testers.json (Dinos 10:39 «β»).
   - πλακίδιο στους «Κανόνες και πλοήγηση» · ετικέτες από ζουμ 12 (νησιά/κόλποι από 10) · ελληνικά στα ΕΛ, επίσημη μεταγραφή στα EN
   - βράχοι / ξέρες με πορτοκαλί περίγραμμα · πάτημα → φύλλο με όνομα, είδος, κοινότητα/επαρχία, φύλλο χάρτη και πηγή
   - όσο είναι ανοιχτό, τα ονόματα OpenStreetMap της Κύπρου κρύβονται (εκτός από τη λίστα KEEP: γνωστά τουριστικά/καταδυτικά ονόματα)
   Δεν αγγίζει AlkyonScore, βάρη, Καλύτερα σημεία, ML. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KEY='alkyon-v4-dlsnames', OKK='alkyon-dls-ok', on=ls.get(KEY,false)===true, okNow=ls.get(OKK,false)===true, DATA=null, DP=null, grp=null, map=null;
var KIND={t:T('τοπωνύμιο','place name'),c:T('όρμος','cove'),p:T('άκρη','point'),r:T('βράχος','rock'),i:T('νησί / νησίδα','island / islet'),k:T('ακρωτήριο','cape'),b:T('κόλπος','bay'),s:T('ξέρα','shoal')};
var DIST={Keryneia:T('Κερύνεια','Kyrenia'),Ammochostos:T('Αμμόχωστος','Famagusta'),Pafos:T('Πάφος','Paphos'),Larnaka:T('Λάρνακα','Larnaca'),Lemesos:T('Λεμεσός','Limassol'),Lefkosia:T('Λευκωσία','Nicosia')};
/* ονόματα OSM της Κύπρου που ΜΕΝΟΥΝ όταν είναι ανοιχτά τα ονόματα ΤΚΧ (δεν έχουν αντίστοιχο στο ΤΚΧ· πρόταση Claude 9/12, απόφαση Dinos) */
var KEEP=['Amphitheatre','Blue Lagoon','Camel Rock','White Rocks','Fig Tree Bay Islet','Νησίδα Παραλίας της Συκιάς','Cape Gata','Κάβο Γάτα','Cape Pyla','Cape Zephyros','Akrotiri Bay','Larnaca Bay','Morphou Bay','Kólpos Ammóchostou'];
function inCy(la,lo){ return la>34.4&&la<35.8&&lo>32.1&&lo<34.7; }
/* πύλη: διαχειριστής ή λογαριασμός της λίστας testers (πρώτοι χαρακτήρες του κωδικού) */
function uid(){ try{ var C=B.cloud; return String((C&&C.session&&C.session()||{}).uid||'').replace(/[^0-9a-f]/gi,'').toLowerCase(); }catch(e){ return ''; } }
/* στους αυτόματους ελέγχους (webdriver): κλειστό, εκτός αν alkyon-dls-test = '1' (ώστε τα παλιά tests να βλέπουν ό,τι ο απλός χρήστης) */
function dTest(){ try{ return navigator.webdriver?(localStorage.getItem('alkyon-dls-test')==='1'):null; }catch(e){ return null; } }
var gateP=null;
function gate(){ var t=dTest(); if(t!=null){ okNow=t; return Promise.resolve(t); } if(gateP) return gateP;
  var u=uid(); if(!u) return Promise.resolve(okNow); /* χωρίς σύνδεση ακόμα: κρατά την τελευταία γνωστή τιμή, ξαναδοκιμάζει αργότερα */
  var list=(B.dlsGet?B.dlsGet('dls-testers.json'):fetch('data/dls-testers.json')).then(function(r){ return r.ok?r.json():{uid:[]}; }).then(function(j){ return (j.uid||[]).some(function(p){ p=String(p).toLowerCase(); return p.length>=4&&u.indexOf(p)===0; }); }).catch(function(){ return false; });
  var adm=(B.loadScripts?B.loadScripts(['portnotes.js']):Promise.resolve()).then(function(){ return B.portNotes&&B.portNotes.isAdmin?B.portNotes.isAdmin():false; }).catch(function(){ return false; });
  gateP=Promise.all([list,adm]).then(function(a){ okNow=!!(a[0]||a[1]); ls.set(OKK,okNow); if(!okNow&&on){ on=false; ls.set(KEY,false); draw(); } return okNow; });
  return gateP; }
function load(){ if(DATA) return Promise.resolve(DATA); if(DP) return DP;
  DP=B.dlsGet('cy-sea-names.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){ DATA=j&&j.n||[]; return DATA; }).catch(function(){ DP=null; return []; }); return DP; }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function zMin(k){ return k==='b'||k==='i'?10:12; }
function draw(){ map=M(); if(!map) return; if(!grp){ grp=L.layerGroup(); map.on('moveend zoomend',function(){ if(on&&okNow) draw(); }); }
  grp.clearLayers(); if(!on||!okNow){ if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  if(!DATA){ load().then(function(){ if(on) draw(); }); return; }
  var z=map.getZoom(), bd=map.getBounds().pad(.05), used={}, n=0;
  if(z<10){ if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  for(var i=0;i<DATA.length&&n<120;i++){ var r=DATA[i]; if(z<zMin(r[4])||!bd.contains([r[2],r[3]])) continue;
    var cp=map.latLngToContainerPoint([r[2],r[3]]), key=Math.floor(cp.x/96)+'_'+Math.floor(cp.y/22); if(used[key]) continue; used[key]=1; n++;
    var nm=EN&&r[1]?r[1]:r[0];
    (function(r){ L.marker([r[2],r[3]],{keyboard:false,icon:L.divIcon({className:'dlsn k'+r[4],iconSize:null,html:'<i></i><span>'+esc(nm)+'</span>'})}).on('click',function(){ sheet(r); }).addTo(grp); })(r); }
  if(!map.hasLayer(grp)) grp.addTo(map); }
function sheet(r){ var body=h('div',{class:'bform dlssheet'},
    h('p',{class:'dlsnm'},h('b',{text:r[0]}),r[1]?h('span',{text:' · '+r[1]}):null),
    h('p',{class:'sub',text:(KIND[r[4]]||'')+(r[5]?' · '+r[5]:'')+(r[6]?' · '+(DIST[r[6]]||r[6]):'')}),
    r[7]?h('p',{class:'sub',text:T('Φύλλο χάρτη ','Map sheet ')+r[7]}):null,
    h('p',{class:'foot',text:T('Θαλάσσια Γεωγραφικά Ονόματα: © Τμήμα Κτηματολογίου και Χωρομετρίας / Μόνιμη Κυπριακή Επιτροπή Τυποποίησης Γεωγραφικών Ονομάτων.','Sea geographical names: © Department of Lands and Surveys / Cyprus Permanent Committee for the Standardization of Geographical Names.')}),
    h('p',{class:'foot',text:T('Δοκιμαστικό: φαίνεται μόνο στον διαχειριστή και στους testers μέχρι την άδεια του ΤΚΧ.','Trial: shown only to the admin and testers until the DLS permission.')}));
  B.sheet({title:T('Τοπωνύμιο θάλασσας','Sea place name'),body:body}); }
/* cyzones 1.14.265 (Dinos 12/12, 2): τα αρχεία ΤΚΧ θα έρχονται από ιδιωτικό χώρο (Supabase Storage «dls», μόνο admin + testers, dls-private.sql).
   Μέχρι να γίνει το deploy (εντολή Dinos) και να φύγουν τα αρχεία από το web, διαβάζονται όπως πριν από το data/. Στους αυτόματους ελέγχους πάντα από το data/. */
var PRIV={};
B.dlsGet=function(path){ var C=B.cloud, s=C&&C.session&&C.session(); var local=function(){ return fetch('data/'+path); };
  if(navigator.webdriver||!s||!s.access_token||PRIV.off) return local();
  /* review Z2: ανανεωμένο token (ensure) · «off» μόνο όταν το bucket δεν υπάρχει, όχι σε λάθος token */
  return (C.ensure?C.ensure().catch(function(){ return s; }):Promise.resolve(s)).then(function(s2){ return fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/storage/v1/object/authenticated/dls/'+path,{headers:{apikey:'sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA',Authorization:'Bearer '+(s2||s).access_token}}); })
    .then(function(r){ if(r.ok) return r; if(r.status===400||r.status===404) return r.text().then(function(t){ if(/bucket/i.test(t||'')) PRIV.off=true; /* δεν υπάρχει ακόμα το bucket */ return local(); },local); return local(); },local); };
B.dlsImg=function(path){ return B.dlsGet(path).then(function(r){ return r.ok?r.blob():null; }).then(function(b){ return b?URL.createObjectURL(b):null; }).catch(function(){ return null; }); };
B.dlsNames={ok:function(){ var t=dTest(); return t!=null?t:okNow; },gate:gate,on:function(){ return on&&B.dlsNames.ok(); },
  set:function(v){ okNow=B.dlsNames.ok(); on=!!v&&okNow; ls.set(KEY,on); draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} try{ B.shallows&&B.shallows.on()&&B.shallows.set(true); }catch(e){} },
  hideOsm:function(r){ return on&&okNow&&inCy(r[2],r[3])&&!(r[4]==='i'&&r[5]>0.5)&&KEEP.indexOf(r[0])<0&&KEEP.indexOf(r[1])<0; },
  _keep:KEEP,_data:function(){ return load(); },draw:draw};
gate().then(function(){ if(on) draw(); });
setTimeout(function(){ gate().then(function(){ if(on) draw(); }); },3000);
})();
