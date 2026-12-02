/* Alkyon 1.14.118 · B3 · στρώση «Βιότοπος βυθού» (Χάρτης › Στρώσεις, μέσα στην υπάρχουσα ομάδα· καμία νέα κάτω μπάρα).
   1) Κύπρος: χάρτης οικοτόπων του ΤΑΘΕ (EMODnet Seabed Habitats, CY005001, κελιά 100 m, 0–250 m): ποσειδωνία (1120), κυμοδόκεα (1110), ύφαλοι (1170).
      Πάτημα στη θάλασσα → τι βιότοπος είναι (GetFeatureInfo, ελέγχθηκε 2/12/2026). Ποσειδωνία → «μη ρίχνεις άγκυρα».
   2) Ευρώπη / Μεσόγειος: EUSeaMap 2025 (μοντέλο, EUNIS 2019, ~100 m, χωρίς την παράκτια ζώνη): μόνο εικόνα (το GetFeatureInfo του δεν είναι αξιόπιστο).
   Άδειες: CC-BY 4.0 (EMODnet Seabed Habitats). Ο AlkyonScore, ο βαθμός τόπου και τα Καλύτερα σημεία ΔΕΝ διαβάζουν αυτή τη στρώση (unit test). */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls, KEY='alkyon-v4-habitat', on=!!ls.get(KEY,false), map=null, eu=null, cy=null, legEl=null, q=0;
var SB='https://ows.emodnet-seabedhabitats.eu/geoserver/', CYB=[34.4,32.1,35.8,34.7];
var ATTR_CY=T('Χάρτης οικοτόπων των ακτών της Κύπρου, Τμήμα Αλιείας και Θαλάσσιων Ερευνών (ΤΑΘΕ), μέσω EMODnet Seabed Habitats. CC-BY 4.0.','Habitat map of the coastal waters of Cyprus, Department of Fisheries and Marine Research (DFMR), via EMODnet Seabed Habitats. CC-BY 4.0.');
var ATTR_EU=T('EUSeaMap 2025, άδεια CC-BY 4.0, EMODnet Seabed Habitats, με χρηματοδότηση της Ευρωπαϊκής Επιτροπής. Μοντέλο, όχι μέτρηση.','EUSeaMap 2025, licensed under CC-BY 4.0 from the European Marine Observation and Data Network (EMODnet) Seabed Habitats initiative, funded by the European Commission. Model, not a survey.');
var HAB={'1120':[T('Λιβάδι ποσειδωνίας','Posidonia meadow'),T('Προστατεύεται: μη ρίχνεις άγκυρα πάνω του. Καταφύγιο για μικρά ψάρια και σουπιές.','Protected: do not anchor on it. Shelter for small fish and cuttlefish.')],
  '1110':[T('Αμμώδης βυθός με κυμοδόκεα','Sandy seabed with Cymodocea'),T('Αμμώδεις όχθες· συχνά μουρμούρες, σαργοί, καλαμάρια.','Sandbanks; often striped red mullet, sea bream, squid.')],
  '1170':[T('Ύφαλος (βραχώδης βυθός)','Reef (rocky seabed)'),T('Βράχια και ύφαλοι: ροφοί, συναγρίδες, σαργοί. Προσοχή στα αγκίστρια που κολλάνε.','Rocks and reefs: groupers, dentex, sea bream. Watch for snagged hooks.')]};
function inCy(la,lo){ return la>CYB[0]&&la<CYB[2]&&lo>CYB[1]&&lo<CYB[3]; }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function layers(){ if(!eu){ eu=L.tileLayer.wms(SB+'emodnet_view/wms',{layers:'eusm2025_eunis2019_200',format:'image/png',transparent:true,opacity:.45,version:'1.3.0',maxZoom:19,attribution:'EUSeaMap 2025 · EMODnet Seabed Habitats (CC-BY 4.0)'});
    cy=L.tileLayer.wms(SB+'emodnet_view_maplibrary/wms',{layers:'cy005001',format:'image/png',transparent:true,opacity:.65,version:'1.3.0',maxZoom:19,attribution:T('ΤΑΘΕ Κύπρου · EMODnet Seabed Habitats (CC-BY 4.0)','DFMR Cyprus · EMODnet Seabed Habitats (CC-BY 4.0)')}); } }
function legend(show){ if(!show){ if(legEl) legEl.hidden=true; return; } var c=map&&map.getCenter(), cyn=c&&inCy(c.lat,c.lng);
  if(!legEl){ legEl=B.h('div',{class:'sbleg hableg',role:'note'}); document.body.append(legEl); }
  legEl.hidden=false; legEl.replaceChildren(B.h('b',{text:T('Βιότοπος βυθού','Seabed habitat')}),B.h('small',{text:cyn?T('Πάτα στη θάλασσα για να δεις τι βιότοπος είναι. ','Tap the sea to see the habitat. ')+ATTR_CY:ATTR_EU})); }
function tap(e){ if(!on||!e||!e.latlng) return; var la=e.latlng.lat, lo=e.latlng.lng; if(!inCy(la,lo)) return; var my=++q, d=0.0008;
  var u=SB+'emodnet_view_maplibrary/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=cy005001&QUERY_LAYERS=cy005001&STYLES=&CRS=EPSG:4326&BBOX='+[la-d,lo-d,la+d,lo+d].map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH=21&HEIGHT=21&I=10&J=10&INFO_FORMAT=application/json&FEATURE_COUNT=1';
  fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(my!==q) return; var p=j&&j.features&&j.features[0]&&j.features[0].properties, x=p&&HAB[String(p.hab_type||'')];
    B.toast(x?x[0]+'. '+x[1]:T('Εδώ δεν έχει καταγραφεί ποσειδωνία, κυμοδόκεα ή ύφαλος.','No Posidonia, Cymodocea or reef is mapped here.'),7000); }).catch(function(){}); }
function draw(){ var m=M(); if(!m){ return; } if(m!==map){ map=m; map.on('click',tap); map.on('moveend',function(){ if(on) legend(true); }); }
  layers(); var vis=on&&document.body.classList.contains('mapon');
  [eu,cy].forEach(function(l){ if(vis&&!map.hasLayer(l)) l.addTo(map); else if(!vis&&map.hasLayer(l)) map.removeLayer(l); }); legend(vis); }
try{ var wasOn=false; new MutationObserver(function(){ var o=document.body.classList.contains('mapon'); if(o!==wasOn){ wasOn=o; setTimeout(draw,600); } }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
B.habitat={on:function(){ return on; },set:function(v){ on=!!v; ls.set(KEY,on); draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} },label:function(code){ return HAB[String(code)]||null; },attr:[ATTR_CY,ATTR_EU],inCy:inCy};
setTimeout(draw,1500);
})();
