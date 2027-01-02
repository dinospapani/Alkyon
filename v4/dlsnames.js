/* Alkyon 4 · dls-data 1.14.220 (Dinos 9/12/2026 10:35 «Α. ΝΑΙ στα 1–4»): «Τοπωνύμια θάλασσας» του Τμήματος Κτηματολογίου και Χωρομετρίας (ΤΚΧ).
   803 επίσημα θαλάσσια ονόματα της Κύπρου (Hydrography_Data_EN, layer 43) μέσα στην εφαρμογή (v4/data/cy-sea-names.json, ανανέωση: tools/fetch-sea-names.py).
   m-dls-public (15/12/2026): άδεια ΤΚΧ CC BY 4.0 → για όλους, με το λεκτικό του ΤΚΧ (B.dlsAttr) σε φύλλα, γωνία χάρτη, «Πηγές δεδομένων», privacy.
   - πλακίδιο στους «Κανόνες και πλοήγηση» · ετικέτες από ζουμ 12 (νησιά/κόλποι από 10) · ελληνικά στα ΕΛ, επίσημη μεταγραφή στα EN
   - βράχοι / ξέρες με πορτοκαλί περίγραμμα · πάτημα → φύλλο με όνομα, είδος, κοινότητα/επαρχία, φύλλο χάρτη και πηγή
   - όσο είναι ανοιχτό, τα ονόματα OpenStreetMap της Κύπρου κρύβονται (εκτός από τη λίστα KEEP: γνωστά τουριστικά/καταδυτικά ονόματα)
   Δεν αγγίζει AlkyonScore, βάρη, Καλύτερα σημεία, ML. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
/* m-dls-public (Dinos 15/12 17:17): άδεια ΤΚΧ CC BY 4.0 (email 15/12) → για ΟΛΟΥΣ· τα τοπωνύμια ανοιχτά από προεπιλογή (μέχρι να τα κλείσει ο χρήστης). */
var KEY='alkyon-v4-dlsnames', OKK='alkyon-dls-ok', on=ls.get(KEY,true)!==false, okNow=true, DATA=null, DP=null, grp=null, map=null;
var KIND={t:T('τοπωνύμιο','place name'),c:T('όρμος','cove'),p:T('άκρη','point'),r:T('βράχος','rock'),i:T('νησί / νησίδα','island / islet'),k:T('ακρωτήριο','cape'),b:T('κόλπος','bay'),s:T('ξέρα','shoal')};
var DIST={Keryneia:T('Κερύνεια','Kyrenia'),Ammochostos:T('Αμμόχωστος','Famagusta'),Pafos:T('Πάφος','Paphos'),Larnaka:T('Λάρνακα','Larnaca'),Lemesos:T('Λεμεσός','Limassol'),Lefkosia:T('Λευκωσία','Nicosia')};
/* ονόματα OSM της Κύπρου που ΜΕΝΟΥΝ όταν είναι ανοιχτά τα ονόματα ΤΚΧ (δεν έχουν αντίστοιχο στο ΤΚΧ· πρόταση Claude 9/12, απόφαση Dinos) */
var KEEP=['Amphitheatre','Amphitheatre Bay','Blue Lagoon','Camel Rock','White Rocks','Fig Tree Bay Islet','Νησίδα Παραλίας της Συκιάς','Cape Gata','Κάβο Γάτα','Cape Pyla','Cape Zephyros','Akrotiri Bay','Larnaca Bay','Morphou Bay','Kólpos Ammóchostou'];
function inCy(la,lo){ return la>34.4&&la<35.8&&lo>32.1&&lo<34.7; }
/* πύλη: διαχειριστής ή λογαριασμός της λίστας testers (πρώτοι χαρακτήρες του κωδικού) */
/* στους αυτόματους ελέγχους (webdriver): κλειστό, εκτός αν alkyon-dls-test = '1' (ώστε τα παλιά tests να βλέπουν ό,τι ο απλός χρήστης) */
function dTest(){ try{ return navigator.webdriver?(localStorage.getItem('alkyon-dls-test')==='1'):null; }catch(e){ return null; } }
function gate(){ var t=dTest(); okNow=t!=null?t:true; return Promise.resolve(okNow); }   /* m-dls-public: χωρίς πύλη (η λίστα testers καταργήθηκε· στους αυτόματους ελέγχους μόνο με alkyon-dls-test) */
function load(){ if(DATA) return Promise.resolve(DATA); if(DP) return DP;
  DP=B.dlsGet('cy-sea-names.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){ DATA=j&&j.n||[]; return DATA; }).catch(function(){ DP=null; return []; }); return DP; }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function zMin(k){ return k==='b'||k==='i'?10:12; }
function draw(){ map=M(); if(!map) return; if(!grp){ grp=L.layerGroup(); map.on('moveend zoomend',function(){ if(on&&okNow) draw(); }); window.addEventListener('alkyon-rotend',function(){ if(on&&okNow) draw(); }); /* m-map-labels7: όρθια ονόματα → άλλες επικαλύψεις μετά το γύρισμα */ }
  grp.clearLayers(); if(!on||!okNow){ if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  if(!DATA){ load().then(function(){ if(on) draw(); }); return; }
  var z=map.getZoom(), bd=map.getBounds().pad(.05), used={}, n=0;
  if(z<10){ if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  /* m-fc-fix2 #5β: πραγματικός έλεγχος επικάλυψης (πλαίσιο κάθε ετικέτας), όχι πλέγμα 96×22 που άφηνε ετικέτες πάνω-πάνω στα όρια κελιών.
     Πρώτα οι πιο σημαντικές (κόλποι/νησιά, μετά οι υπόλοιπες, με τη σειρά των δεδομένων)· όποια πέφτει πάνω σε ήδη τοποθετημένη κρύβεται. */
  var cand=[]; for(var i=0;i<DATA.length;i++){ var r0=DATA[i]; if(z<zMin(r0[4])||!bd.contains([r0[2],r0[3]])) continue; cand.push([zMin(r0[4]),i]); }
  cand.sort(function(a,b){ return a[0]-b[0]||a[1]-b[1]; });
  var boxes=[], fb=B.fcpBox&&B.fcpBox(); if(fb) boxes.push(fb); /* m-fcplace-pin: η ετικέτα του τόπου πρόγνωσης κερδίζει */ var hit=function(q){ for(var k=0;k<boxes.length;k++){ var o=boxes[k]; if(q[0]<o[2]&&q[2]>o[0]&&q[1]<o[3]&&q[3]>o[1]) return true; } return false; };
  /* m-map-labels7: με γυρισμένο χάρτη τα πλαίσια μετριούνται στην ΟΘΟΝΗ (ίδιο σύστημα με το fcpBox) */ var mcC=map.getContainer(), rA=-(parseFloat(mcC.style&&mcC.style.getPropertyValue('--mc'))||0)*Math.PI/180, rC=Math.cos(rA), rS=Math.sin(rA), rB=rA?mcC.getBoundingClientRect():null, rZ=rA?map.getSize():null;
  for(var ci=0;ci<cand.length&&n<120;ci++){ var r=DATA[cand[ci][1]];
    var nm=EN&&r[1]?r[1]:r[0], big=r[4]==='b'||r[4]==='i', cp0=map.latLngToContainerPoint([r[2],r[3]]), cp=rA?{x:rB.width/2+(cp0.x-rZ.x/2)*rC-(cp0.y-rZ.y/2)*rS,y:rB.height/2+(cp0.x-rZ.x/2)*rS+(cp0.y-rZ.y/2)*rC}:cp0, wpx=(big?0:11)+String(nm).length*(big?7.6:6.9), bx=[cp.x-5,cp.y-9,cp.x+wpx+4,cp.y+9];
    if(hit(bx)) continue; boxes.push(bx); n++;
    (function(r){ L.marker([r[2],r[3]],{keyboard:false,icon:L.divIcon({className:'dlsn k'+r[4],iconSize:null,html:'<div class="dlsr"><i></i><span>'+esc(nm)+'</span></div>'})}).on('click',function(){ sheet(r); }).addTo(grp); })(r); }
  if(!map.hasLayer(grp)) grp.addTo(map); }
function sheet(r){ var body=h('div',{class:'bform dlssheet'},
    h('p',{class:'dlsnm'},h('b',{text:r[0]}),r[1]?h('span',{text:' · '+r[1]}):null),
    h('p',{class:'sub',text:(KIND[r[4]]||'')+(r[5]?' · '+r[5]:'')+(r[6]?' · '+(DIST[r[6]]||r[6]):'')}),
    r[7]?h('p',{class:'sub',text:T('Φύλλο χάρτη ','Map sheet ')+r[7]}):null,
    h('p',{class:'foot',text:T('Θαλάσσια Γεωγραφικά Ονόματα: © Τμήμα Κτηματολογίου και Χωρομετρίας / Μόνιμη Κυπριακή Επιτροπή Τυποποίησης Γεωγραφικών Ονομάτων.','Sea geographical names: © Department of Lands and Surveys / Cyprus Permanent Committee for the Standardization of Geographical Names.')}),
    h('p',{class:'foot',text:B.dlsAttr()}));
  B.sheet({title:T('Τοπωνύμιο θάλασσας','Sea place name'),body:body}); }
/* cyzones 1.14.265 (Dinos 12/12, 2): τα αρχεία ΤΚΧ θα έρχονται από ιδιωτικό χώρο (Supabase Storage «dls», μόνο admin + testers, dls-private.sql).
   Μέχρι να γίνει το deploy (εντολή Dinos) και να φύγουν τα αρχεία από το web, διαβάζονται όπως πριν από το data/. Στους αυτόματους ελέγχους πάντα από το data/. */
/* m-dls-public: ΤΟ λεκτικό που ζήτησε το ΤΚΧ (email 15/12)· ένα σημείο για φύλλα, «Πηγές δεδομένων», privacy */
B.dlsAttr=function(){ return T('Πηγή: Τμήμα Κτηματολογίου και Χωρομετρίας, Κυπριακή Δημοκρατία. Διατίθεται με άδεια CC BY 4.0.','Source: Department of Lands and Surveys, Republic of Cyprus. Licensed under CC BY 4.0.'); };
B.dlsMods=function(){ return T('Αλλαγές του Alkyon: τα βάθη είναι πλέγμα που φτιάξαμε από τις ισοβαθείς του ΤΚΧ (τριγωνοποίηση) και ως «ασφαλές» δείχνεται το ρηχότερο· οι κυματοθραύστες και οι προβλήτες επιλέχθηκαν και απλοποιήθηκαν (λήψη 26/12/2026, νεότεροι μπορεί να λείπουν)· οι απαγορεύσεις είναι οδηγός, ισχύει το επίσημο κείμενο.','Changes by Alkyon: depths are a grid we built from the DLS depth contours (triangulation) and the shallowest value is shown as «safe»; breakwaters and piers were selected and simplified (downloaded 26/12/2026, newer ones may be missing); restrictions are a guide, the official text applies.'); };
/* αναφορά στη γωνία του χάρτη όταν ο χάρτης δείχνει την Κύπρο (εκεί χρησιμοποιούνται τα δεδομένα ΤΚΧ: ονόματα, βάθη, ξέρες, περιορισμοί) */
var attrOn=false, ATTR=T('Πηγή: ΤΚΧ, Κυπριακή Δημοκρατία · CC BY 4.0','Source: DLS, Republic of Cyprus · CC BY 4.0');
function attrSync(){ var m=M(); if(!m||!m.attributionControl||!m.getCenter) return; var c=m.getCenter(), want=inCy(c.lat,c.lng)&&B.dlsNames.ok();
  if(want!==attrOn){ attrOn=want; try{ if(want) m.attributionControl.addAttribution(ATTR); else m.attributionControl.removeAttribution(ATTR); }catch(e){} } }
var attrHook=false; setInterval(function(){ var m=M(); if(m&&!attrHook&&m.on){ attrHook=true; m.on('moveend',attrSync); } attrSync(); },2000);
var PRIV={};
B.dlsGet=function(path){ var C=B.cloud, s=C&&C.session&&C.session(); var local=function(){ return fetch('data/'+path); };
  if(navigator.webdriver||!s||!s.access_token||PRIV.off) return local();
  /* review Z2: ανανεωμένο token (ensure) · «off» μόνο όταν το bucket δεν υπάρχει, όχι σε λάθος token */
  return (C.ensure?C.ensure().catch(function(){ return s; }):Promise.resolve(s)).then(function(s2){ return fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/storage/v1/object/authenticated/dls/'+path,{headers:{apikey:'sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA',Authorization:'Bearer '+(s2||s).access_token}}); })
    .then(function(r){ if(r.ok) return r; if(r.status===400||r.status===404) return r.text().then(function(t){ if(/bucket/i.test(t||'')) PRIV.off=true; /* δεν υπάρχει ακόμα το bucket */ return local(); },local); return local(); },local); };
B.dlsImg=function(path){ return B.dlsGet(path).then(function(r){ return r.ok?r.blob():null; }).then(function(b){ return b?URL.createObjectURL(b):null; }).catch(function(){ return null; }); };
B.dlsNames={redraw:function(){ if(on&&okNow) draw(); } /* m-fcplace-pin: όταν αλλάζει το σημάδι του τόπου πρόγνωσης */,ok:function(){ var t=dTest(); return t!=null?t:okNow; },gate:gate,on:function(){ return on&&B.dlsNames.ok(); },
  set:function(v){ okNow=B.dlsNames.ok(); on=!!v&&okNow; ls.set(KEY,on); draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} try{ B.shallows&&B.shallows.on()&&B.shallows.set(true); }catch(e){} },
  hideOsm:function(r){ return on&&okNow&&inCy(r[2],r[3])&&!(r[4]==='i'&&r[5]>0.5)&&KEEP.indexOf(r[0])<0&&KEEP.indexOf(r[1])<0; },
  _keep:KEEP,_data:function(){ return load(); },draw:draw,
  /* m-fcpoint: το κοντινότερο επίσημο τοπωνύμιο ΤΚΧ ≤ km (ελληνικά στα ΕΛ, επίσημη μεταγραφή στα EN)· σύγχρονο: πριν φορτωθούν τα δεδομένα → null (και ξεκινά το φόρτωμα) */
  near:function(lat,lon,km){ if(!isFinite(lat)||!isFinite(lon)||!inCy(lat,lon)) return null; if(!DATA){ load().then(function(d){ if(d&&d.length) try{ window.dispatchEvent(new Event('alkyon-dlsnear')); }catch(e){} }); return null; }
    var best=null, bd=1e9, ck=Math.cos(lat*Math.PI/180); for(var i=0;i<DATA.length;i++){ var r=DATA[i], dy=(r[2]-lat)*111.2, dx=(r[3]-lon)*111.2*ck, d=Math.sqrt(dx*dx+dy*dy); if(d<bd){ bd=d; best=r; } }
    return best&&bd<=(km||1)?{name:EN&&best[1]?best[1]:best[0],km:bd}:null; }};
gate().then(function(){ if(on) draw(); });
setTimeout(function(){ gate().then(function(){ if(on) draw(); }); },3000);
})();
