/* Alkyon 1.14.118 · B3 · στρώση «Βιότοπος βυθού» (Χάρτης › Στρώσεις, μέσα στην υπάρχουσα ομάδα· καμία νέα κάτω μπάρα).
   1) Κύπρος: χάρτης οικοτόπων του ΤΑΘΕ (EMODnet Seabed Habitats, CY005001, κελιά 100 m, 0–250 m): ποσειδωνία (1120), κυμοδόκεα (1110), ύφαλοι (1170).
      Πάτημα στη θάλασσα → τι βιότοπος είναι (GetFeatureInfo, ελέγχθηκε 2/12/2026). Ποσειδωνία → «μη ρίχνεις άγκυρα».
   2) Ευρώπη / Μεσόγειος: EUSeaMap 2025 (μοντέλο, EUNIS 2019, ~100 m, χωρίς την παράκτια ζώνη): μόνο εικόνα (το GetFeatureInfo του δεν είναι αξιόπιστο).
   Άδειες: CC-BY 4.0 (EMODnet Seabed Habitats). Ο AlkyonScore, ο βαθμός τόπου και τα Καλύτερα σημεία ΔΕΝ διαβάζουν αυτή τη στρώση (unit test). */
(function(){
'use strict';
/* hab-admin (1.14.211, Dinos 8/12 21:50: «κρύψε από όλους το seabed habitat εκτός από εμένα»): η στρώση φαίνεται και δουλεύει ΜΟΝΟ για τον
   διαχειριστή (portNotes.isAdmin, όπως η φωνή 1.14.187)· για τους άλλους δεν υπάρχει πλακίδιο, δεν φορτώνει, το πάτημα δεν ρωτά τίποτα.
   Για να ανοίξει ξανά σε όλους: ok() → true. Στους αυτόματους ελέγχους (webdriver) φαίνεται, εκτός αν alkyon-hab-test = '0'. */
var OKK='alkyon-hab-ok';
function hTest(){ try{ return navigator.webdriver?(localStorage.getItem('alkyon-hab-test')!=='0'):null; }catch(e){ return null; } }
function ok(){ var t=hTest(); if(t!==null) return t; return window.AK.ls.get(OKK,false)===true; }
var B=window.AK, T=B.T, ls=B.ls, KEY='alkyon-v4-habitat', on=!!ls.get(KEY,false), map=null, eu=null, cy=null, legEl=null, q=0;
var SB='https://ows.emodnet-seabedhabitats.eu/geoserver/', CYB=[34.4,32.1,35.8,34.7];
var ATTR_CY=T('Χάρτης οικοτόπων των ακτών της Κύπρου, Τμήμα Αλιείας και Θαλάσσιων Ερευνών (ΤΑΘΕ), μέσω EMODnet Seabed Habitats. CC-BY 4.0.','Habitat map of the coastal waters of Cyprus, Department of Fisheries and Marine Research (DFMR), via EMODnet Seabed Habitats. CC-BY 4.0.');
var ATTR_EU=T('EUSeaMap 2025, άδεια CC-BY 4.0, EMODnet Seabed Habitats, με χρηματοδότηση της Ευρωπαϊκής Επιτροπής. Μοντέλο, όχι μέτρηση.','EUSeaMap 2025, licensed under CC-BY 4.0 from the European Marine Observation and Data Network (EMODnet) Seabed Habitats initiative, funded by the European Commission. Model, not a survey.');
var HAB={'1120':[T('Λιβάδι ποσειδωνίας','Posidonia meadow'),T('Προστατεύεται: μη ρίχνεις άγκυρα πάνω του. Καταφύγιο για μικρά ψάρια και σουπιές.','Protected: do not anchor on it. Shelter for small fish and cuttlefish.')],
  '1110':[T('Αμμώδης βυθός με κυμοδόκεα','Sandy seabed with Cymodocea'),T('Αμμώδεις όχθες· συχνά μουρμούρες, σαργοί, καλαμάρια.','Sandbanks; often striped red mullet, sea bream, squid.')],
  '1170':[T('Ύφαλος (βραχώδης βυθός)','Reef (rocky seabed)'),T('Βράχια και ύφαλοι: ροφοί, συναγρίδες, σαργοί. Προσοχή στα αγκίστρια που κολλάνε.','Rocks and reefs: groupers, dentex, sea bream. Watch for snagged hooks.')]};
function inCy(la,lo){ return la>CYB[0]&&la<CYB[2]&&lo>CYB[1]&&lo<CYB[3]; }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
/* hab-fix: το EUSeaMap το ζωγραφίζει ο server μόνο σε ζουμ ~9–10 (πιο κοντά έβγαινε άδειο)· maxNativeZoom:10 = πιο κοντά μεγεθύνονται τα πλακίδια του 10 (κελιά ~100 m έτσι κι αλλιώς) */
function layers(){ if(!eu){ eu=L.tileLayer.wms(SB+'emodnet_view/wms',{layers:'eusm2025_eunis2019_200',format:'image/png8',tiled:true,transparent:true,opacity:.45,version:'1.3.0',maxZoom:19,maxNativeZoom:10,attribution:'EUSeaMap 2025 · EMODnet Seabed Habitats (CC-BY 4.0)'});
    cy=L.tileLayer.wms(SB+'emodnet_view_maplibrary/wms',{layers:'cy005001',format:'image/png',transparent:true,opacity:.65,version:'1.3.0',maxZoom:19,attribution:T('ΤΑΘΕ Κύπρου · EMODnet Seabed Habitats (CC-BY 4.0)','DFMR Cyprus · EMODnet Seabed Habitats (CC-BY 4.0)')}); } }
/* hab-fix (Dinos 2/12 20:48): υπόμνημα με τα χρώματα (πριν έδειχνε μόνο την πηγή)· η πλήρης απόδοση πίσω από το «ⓘ» (CC-BY: η πηγή μένει πάντα ορατή) */
var LEG_CY=[['#007926',T('Ποσειδωνία','Posidonia')],['#F2F200',T('Άμμος με κυμοδόκεα','Sand with Cymodocea')],['#919191',T('Ύφαλος, βράχια','Reef, rock')],['#88E3B6',T('Ανοιχτή θάλασσα','Open sea')]];
var LEG_EU=[['#BDBDBD',T('Βράχος','Rock')],['#A1D99B',T('Λιβάδια, βιογενής','Seagrass, biogenic')],['#9ECAE1',T('Χαλίκι, κοχύλι','Coarse (gravel, shell)')],['#BCBDDC',T('Μικτός','Mixed')],['#FC9272',T('Άμμος','Sand')],['#FEC44F',T('Λάσπη','Mud')]];
var attrOpen=false;
function legend(show){ if(!show){ if(legEl) legEl.hidden=true; return; } var c=map&&map.getCenter(), cyn=c&&inCy(c.lat,c.lng);
  if(!legEl){ legEl=B.h('div',{class:'sbleg hableg',role:'note'}); document.body.append(legEl); }
  var L2=cyn?LEG_CY:LEG_EU, full=cyn?ATTR_CY:ATTR_EU;
  var info=B.h('button',{type:'button',class:'habi','aria-label':T('Πηγή και άδεια','Source and licence'),'aria-expanded':String(attrOpen),text:'ⓘ',onclick:function(){ attrOpen=!attrOpen; legend(true); }});
  /* fixes-1206b (1.14.171, Dinos 21:36: το υπόμνημα έπιανε τη μέση της οθόνης): από προεπιλογή μικρή μπάρα «Βιότοπος βυθού ⓘ»· πάτημα → όλο το υπόμνημα· «Μάζεψε» → ξανά μικρό. Η επιλογή μένει. */
  var mini=!ls.get('alkyon-v4-hableg-open',false); legEl.classList.toggle('mini',mini); legEl.hidden=false; legEl.replaceChildren();
  if(mini){ legEl.append(B.h('button',{type:'button',class:'habmini','aria-expanded':'false',onclick:function(){ ls.set('alkyon-v4-hableg-open',true); legend(true); }},B.h('b',{text:T('Βιότοπος βυθού','Seabed habitat')}),B.h('span',{class:'habmi','aria-hidden':'true',text:' ⓘ'}))); return; }
  legEl.append(B.h('b',{text:T('Βιότοπος βυθού','Seabed habitat')}),B.h('button',{type:'button',class:'habx','aria-expanded':'true',text:T('Μάζεψε','Collapse'),onclick:function(){ ls.set('alkyon-v4-hableg-open',false); attrOpen=false; legend(true); }}));
  L2.forEach(function(x){ legEl.append(B.h('span',{class:'sbk'},B.h('i',{style:'background:'+x[0]}),x[1])); });
  legEl.append(
    B.h('small',{class:'habs nodec'},(cyn?T('Πάτα στη θάλασσα για να δεις τι είναι. Πηγή: ΤΑΘΕ Κύπρου · CC-BY 4.0 ','Tap the sea to see what it is. Source: DFMR Cyprus · CC-BY 4.0 '):T('Πάτα στη θάλασσα για να δεις τι είναι. Πιο σκούρο = πιο βαθιά. Πηγή: EUSeaMap 2025 (μοντέλο) · CC-BY 4.0 ','Tap the sea to see what it is. Darker = deeper. Source: EUSeaMap 2025 (model) · CC-BY 4.0 ')),info),
    attrOpen?B.h('small',{class:'habfull nodec',text:full}):''); }
function tap(e){ if(!on||!ok()||!e||!e.latlng) return; var la=e.latlng.lat, lo=e.latlng.lng; if(!inCy(la,lo)){ tapEu(la,lo); return; } var my=++q, d=0.0008;
  var u=SB+'emodnet_view_maplibrary/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=cy005001&QUERY_LAYERS=cy005001&STYLES=&CRS=EPSG:4326&BBOX='+[la-d,lo-d,la+d,lo+d].map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH=21&HEIGHT=21&I=10&J=10&INFO_FORMAT=application/json&FEATURE_COUNT=1';
  fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(my!==q) return; var p=j&&j.features&&j.features[0]&&j.features[0].properties, x=p&&HAB[String(p.hab_type||'')];
    B.toast(x?x[0]+'. '+x[1]:T('Εδώ δεν έχει καταγραφεί ποσειδωνία, κυμοδόκεα ή ύφαλος.','No Posidonia, Cymodocea or reef is mapped here.'),7000); }).catch(function(){}); }
/* hab-fix: στην Ευρώπη το GetFeatureInfo του EUSeaMap δεν είναι αξιόπιστο (B3)· διαβάζουμε το ΧΡΩΜΑ της εικόνας στο σημείο και το αντιστοιχίζουμε στο υπόμνημα του EMODnet (EUNIS 2019).
   Μόνο περιγραφή του βυθού, καμία συμβουλή ψαρέματος (μοντέλο, όχι μέτρηση). */
var EZ={B:T('ρηχά με φως (~0–30 m)','shallow, with light (~0–30 m)'),C:T('παράκτια ζώνη (~30–80 m)','circalittoral (~30–80 m)'),D:T('ανοιχτή υφαλοκρηπίδα (~80–200 m)','offshore shelf (~80–200 m)'),E:T('βαθιά (> 200 m)','deep (> 200 m)'),F:T('πολύ βαθιά','very deep')};
var ES={1:T('Βράχος','Rock'),2:T('Λιβάδια / βιογενής βυθός','Seagrass / biogenic seabed'),3:T('Χαλίκι, κοχύλι (χοντρό ίζημα)','Gravel, shell (coarse sediment)'),4:T('Μικτός βυθός','Mixed sediment'),5:T('Άμμος','Sand'),6:T('Λάσπη','Mud'),56:T('Άμμος ή λάσπη','Sand or mud'),36:T('Χαλίκι ή λάσπη','Coarse sediment or mud')};
var EC={D9D9D9:'B1',C7E9C0:'B2',C6DBEF:'B3',DADAEB:'B4',FCBBA1:'B56',FEE391:'B6',BDBDBD:'C1',A1D99B:'C2','9ECAE1':'C36',BCBDDC:'C4',FC9272:'C56',FEC44F:'C6','969696':'D1','74C476':'D2','6BAED6':'D3','9E9AC8':'D4',FB6A4A:'D56',FE9929:'D6','737373':'E1','41AB5D':'E2','4292C6':'E3','807DBA':'E4',EF3B2C:'E56',E98136:'E6','525252':'F1','238B45':'F2','2171B5':'F3','6A51A3':'F4',CB181D:'F5',D2662B:'F6'};
function euName(r,g,b){ var best=null, bd=1e9; Object.keys(EC).forEach(function(hx){ var R=parseInt(hx.slice(0,2),16), G=parseInt(hx.slice(2,4),16), Bb=parseInt(hx.slice(4,6),16), dd=(R-r)*(R-r)+(G-g)*(G-g)+(Bb-b)*(Bb-b); if(dd<bd){ bd=dd; best=hx; } });
  if(!best||bd>900) return null; var c=EC[best]; return ES[+c.slice(1)]+' · '+EZ[c.charAt(0)]; }
B.habitatEuName=euName;
function tapEu(la,lo){ var my=++q, d=0.1, u=SB+'emodnet_view/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=eusm2025_eunis2019_200&STYLES=&CRS=EPSG:4326&BBOX='+[la-d,lo-d,la+d,lo+d].map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH=101&HEIGHT=101&FORMAT=image/png&TRANSPARENT=true'; /* ο server ζωγραφίζει το EUSeaMap μόνο σε ~70–200 m/εικονοστοιχείο (ζουμ 9–10): ζητάμε ~110 m/px και διαβάζουμε το κέντρο */
  B.toast(T('Βιότοπος: ψάχνω… (ο server της ΕΕ αργεί)','Habitat: looking… (the EU server is slow)'),20000);
  fetch(u).then(function(r){ return r.ok?r.blob():null; }).then(function(bl){ return bl&&window.createImageBitmap?createImageBitmap(bl):null; }).then(function(bm){ if(my!==q||!bm) return;
    var cv=document.createElement('canvas'); cv.width=101; cv.height=101; var x=cv.getContext('2d'); x.drawImage(bm,0,0); var p=x.getImageData(50,50,1,1).data;
    var nm=p[3]>0?euName(p[0],p[1],p[2]):null;
    B.toast(nm?nm+'. '+T('Μοντέλο EUSeaMap, όχι μέτρηση.','EUSeaMap model, not a survey.'):T('Δεν υπάρχει βιότοπος στον χάρτη εδώ.','No habitat mapped here.'),7000); }).catch(function(){ if(my===q) B.toast(T('Ο βιότοπος δεν απάντησε. Δοκίμασε ξανά σε λίγο.','The habitat service did not answer. Try again shortly.'),4000); }); }
/* hab-fix (Dinos 2/12 20:48, Android): στην Κύπρο ΜΟΝΟ ο χάρτης του ΤΑΘΕ. Οι εικόνες του EUSeaMap αργούν (έως ~80″ η καθεμία) και, από τον ίδιο server,
   κρατούσαν τις συνδέσεις του κινητού: ο χάρτης της Κύπρου δεν φόρτωνε ποτέ. Έξω από την Κύπρο μόνο το EUSeaMap. */
function want(l){ var c=map&&map.getCenter(), cyn=!!c&&inCy(c.lat,c.lng); return l===cy?cyn:!cyn; }
function draw(){ var m=M(); if(!m){ return; } if(m!==map){ map=m; map.on('click',tap); map.on('moveend',function(){ if(on) draw(); }); }
  layers(); var vis=on&&ok()&&document.body.classList.contains('mapon');
  [eu,cy].forEach(function(l){ var w=vis&&want(l); if(w&&!map.hasLayer(l)) l.addTo(map); else if(!w&&map.hasLayer(l)) map.removeLayer(l); }); legend(vis); }
try{ var wasOn=false; new MutationObserver(function(){ var o=document.body.classList.contains('mapon'); if(o!==wasOn){ wasOn=o; setTimeout(draw,600); } }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
B.habitat={ok:ok,on:function(){ return on&&ok(); },set:function(v){ if(v&&!ok()) return; on=!!v; ls.set(KEY,on); draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} },label:function(code){ return HAB[String(code)]||null; },attr:[ATTR_CY,ATTR_EU],inCy:inCy};
setTimeout(draw,1500);
/* hab-admin: έλεγχος διαχειριστή (μία φορά ανά άνοιγμα, αποθηκεύεται)· αν αλλάξει, ξαναζωγραφίζει χάρτη και μενού */
function gate(){ if(hTest()!==null||!B.loadScripts) return; var was=ok();
  B.loadScripts(['portnotes.js']).then(function(){ return B.portNotes&&B.portNotes.isAdmin?B.portNotes.isAdmin():false; })
    .then(function(y){ y=!!y; ls.set(OKK,y); if(y!==was){ draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} } },function(){}); }
setTimeout(gate,2500);
})();
