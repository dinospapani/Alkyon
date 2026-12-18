/* Alkyon 1.14.118 · B3 · στρώση «Βιότοπος βυθού» (Χάρτης › Στρώσεις, μέσα στην υπάρχουσα ομάδα· καμία νέα κάτω μπάρα).
   1) Κύπρος: χάρτης οικοτόπων του ΤΑΘΕ (EMODnet Seabed Habitats, CY005001, κελιά 100 m, 0–250 m): ποσειδωνία (1120), κυμοδόκεα (1110), ύφαλοι (1170).
      Πάτημα στη θάλασσα → τι βιότοπος είναι (GetFeatureInfo, ελέγχθηκε 2/12/2026). Ποσειδωνία → «μη ρίχνεις άγκυρα».
   2) Ευρώπη / Μεσόγειος: EUSeaMap 2025 (μοντέλο, EUNIS 2019, ~100 m, χωρίς την παράκτια ζώνη): μόνο εικόνα (το GetFeatureInfo του δεν είναι αξιόπιστο).
   Άδειες: CC-BY 4.0 (EMODnet Seabed Habitats). Ο AlkyonScore, ο βαθμός τόπου και τα Καλύτερα σημεία ΔΕΝ διαβάζουν αυτή τη στρώση (unit test). */
(function(){
'use strict';
/* hab-admin (1.14.211, Dinos 8/12 21:50: «κρύψε από όλους το seabed habitat εκτός από εμένα»): η στρώση φαίνεται και δουλεύει ΜΟΝΟ για τον
   διαχειριστή (portNotes.isAdmin, όπως η φωνή 1.14.187)· για τους άλλους δεν υπάρχει πλακίδιο, δεν φορτώνει, το πάτημα δεν ρωτά τίποτα.
   Για να ανοίξει ξανά σε όλους: ok() → true. Από 1.14.323 και η λίστα hab_viewers (βλ. srvOk). Στους αυτόματους ελέγχους (webdriver) φαίνεται, εκτός αν alkyon-hab-test = '0'. */
var OKK='alkyon-hab-ok';
function hTest(){ try{ return navigator.webdriver?(localStorage.getItem('alkyon-hab-test')!=='0'):null; }catch(e){ return null; } }
function ok(){ var t=hTest(); if(t!==null) return t; return window.AK.ls.get(OKK,false)===true; }
var B=window.AK, T=B.T, ls=B.ls, KEY='alkyon-v4-habitat', on=!!ls.get(KEY,false), map=null, eu=null, cy=null, gr=null, legEl=null, q=0;
var SB='https://ows.emodnet-seabedhabitats.eu/geoserver/', CYB=[34.4,32.1,35.8,34.7], GRB=[34.6,19.2,41.9,30.0], GRL='greek_seagrass_meadows_v0906';
var ATTR_CY=T('Χάρτης οικοτόπων των ακτών της Κύπρου, Τμήμα Αλιείας και Θαλάσσιων Ερευνών (ΤΑΘΕ), μέσω EMODnet Seabed Habitats. CC-BY 4.0.','Habitat map of the coastal waters of Cyprus, Department of Fisheries and Marine Research (DFMR), via EMODnet Seabed Habitats. CC-BY 4.0.');
var ATTR_EU=T('EUSeaMap 2025, άδεια CC-BY 4.0, EMODnet Seabed Habitats, με χρηματοδότηση της Ευρωπαϊκής Επιτροπής. Μοντέλο, όχι μέτρηση.','EUSeaMap 2025, licensed under CC-BY 4.0 from the European Marine Observation and Data Network (EMODnet) Seabed Habitats initiative, funded by the European Commission. Model, not a survey.');
var ATTR_GR=T('Λιβάδια θαλάσσιων φυτών στις ελληνικές θάλασσες (Panayotidis κ.ά., ΕΛΚΕΘΕ, 2022), SEANOE doi:10.17882/87740, μέσω EMODnet Seabed Habitats. CC-BY 4.0.','Seagrass Meadows in the Greek Seas (Panayotidis et al., HCMR, 2022), SEANOE doi:10.17882/87740, via EMODnet Seabed Habitats. CC-BY 4.0.');
/* hab-unified 1.14.225 (Dinos 9/12 12:21–12:25 «γιατί στην Κύπρο είναι διαφορετικός ο συμβολισμός;» / «Η Ελλάδα δεν έχει ακρίβεια;» / «Ναι»):
   ΕΝΙΑΙΟ υπόμνημα Alkyon για όλες τις πηγές. Μία κοινή συνάρτηση χρώμα πηγής → κατηγορία (B.habCat) για τη στρώση ΚΑΙ την Τομή.
   Πίνακας πηγών (επεκτάσιμος σε άλλες χώρες): {πλαίσιο, πηγή, κανόνας χρώμα→κατηγορία, απόδοση}. Τώρα: Κύπρος (ΤΑΘΕ) · Ελλάδα (ΕΛΚΕΘΕ λιβάδια πάνω από EUSeaMap) · αλλού EUSeaMap. */
var CAT={posi:['#1E7B4E',T('Ποσειδωνία','Posidonia')],grass:['#7CC36B',T('Άλλα λιβάδια','Other seagrass')],sand:['#E6CF7A',T('Άμμος','Sand')],mud:['#9C7A55',T('Λάσπη','Mud')],coarse:['#B4A6D6',T('Χαλίκι / μικτός','Gravel / mixed')],rock:['#8C9199',T('Βράχος / ύφαλος','Rock / reef')]};
var CATK=['posi','grass','sand','mud','coarse','rock'];
var EUC={'1':'rock','2':'grass','3':'coarse','4':'coarse','5':'sand','56':'sand','6':'mud','36':'coarse'};
function habCat(src,r,g,b,a){
  if(src==='gr') return a>40?'posi':null; /* ΕΛΚΕΘΕ: λιβάδια (κυρίως ποσειδωνία, κατά την πηγή) — η στρώση δεν ξεχωρίζει είδος */
  if(src==='cy'){ if(a<120) return null; if(r<40&&g>70) return 'posi'; if(Math.abs(r-g)<12&&Math.abs(g-b)<12&&r>100&&r<175) return 'rock'; if(r>200&&g>200&&b<90) return 'grass'; if(Math.abs(r-0x8D)<14&&Math.abs(g-0xBA)<14&&Math.abs(b-0xC6)<14) return null; if(g>r+30&&b>r+30&&r>100) return 'other'; return null; }
  if(a<60) return null; var c=euCode(r,g,b); return c?EUC[c.slice(1)]||null:null; }
var SRC=[{id:'cy',box:CYB,name:T('ΤΑΘΕ Κύπρου (χαρτογράφηση)','DFMR Cyprus (survey)'),attr:function(){ return ATTR_CY; }},
  {id:'gr',box:GRB,name:T('ΕΛΚΕΘΕ λιβάδια (χαρτογράφηση) + EUSeaMap (μοντέλο)','HCMR seagrass (survey) + EUSeaMap (model)'),attr:function(){ return ATTR_GR+' '+ATTR_EU; }},
  {id:'eu',box:null,name:T('EUSeaMap 2025 (μοντέλο)','EUSeaMap 2025 (model)'),attr:function(){ return ATTR_EU; }}];
function inBox(b,la,lo){ return la>b[0]&&la<b[2]&&lo>b[1]&&lo<b[3]; }
function region(la,lo){ return inCy(la,lo)?'cy':inBox(GRB,la,lo)?'gr':'eu'; }
var HAB={'1120':[T('Λιβάδι ποσειδωνίας','Posidonia meadow'),T('Προστατεύεται: μη ρίχνεις άγκυρα πάνω του. Καταφύγιο για μικρά ψάρια και σουπιές.','Protected: do not anchor on it. Shelter for small fish and cuttlefish.')],
  '1110':[T('Αμμώδης βυθός με κυμοδόκεα','Sandy seabed with Cymodocea'),T('Αμμώδεις όχθες· συχνά μουρμούρες, σαργοί, καλαμάρια.','Sandbanks; often striped red mullet, sea bream, squid.')],
  '1170':[T('Ύφαλος (βραχώδης βυθός)','Reef (rocky seabed)'),T('Βράχια και ύφαλοι: ροφοί, συναγρίδες, σαργοί. Προσοχή στα αγκίστρια που κολλάνε.','Rocks and reefs: groupers, dentex, sea bream. Watch for snagged hooks.')]};
function inCy(la,lo){ return la>CYB[0]&&la<CYB[2]&&lo>CYB[1]&&lo<CYB[3]; }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
/* hab-fix: το EUSeaMap το ζωγραφίζει ο server μόνο σε ζουμ ~9–10 (πιο κοντά έβγαινε άδειο)· maxNativeZoom:10 = πιο κοντά μεγεθύνονται τα πλακίδια του 10 (κελιά ~100 m έτσι κι αλλιώς) */
/* hab-unified: τα πλακίδια WMS ξαναχρωματίζονται στο κινητό με τα χρώματα του ενιαίου υπομνήματος (χωρίς χρώμα = χωρίς δεδομένο) */
var HEX={}; CATK.forEach(function(k){ var h2=CAT[k][0]; HEX[k]=[parseInt(h2.slice(1,3),16),parseInt(h2.slice(3,5),16),parseInt(h2.slice(5,7),16)]; });
function recolor(src,d){ var hk=new Uint8Array(d.length>>2), hc=[0,0,0,0,0,0,0]; for(var i=0,p=0;i<d.length;i+=4,p++){ var k=habCat(src,d[i],d[i+1],d[i+2],d[i+3]), c=k&&HEX[k]; if(c){ var ci=CATK.indexOf(k)+1; hk[p]=ci; hc[ci]++; d[i]=c[0]; d[i+1]=c[1]; d[i+2]=c[2]; d[i+3]=255; } else d[i+3]=0; } return {hk:hk,hc:hc}; }
/* leg-dock 1.14.240 (Dinos 15:02 «κάν' τα όλα»): (2) το υπόμνημα δείχνει μόνο τις κατηγορίες που φαίνονται στην οθόνη ·
   (3) πάτημα σε χρώμα → για 3″ φωτίζεται μόνο αυτός ο βυθός (τα άλλα αχνά). Από τον χάρτη κατηγοριών κάθε πλακιδίου (cv._hk). */
function tilesInView(){ var out=[], m=map; if(!m) return out; var vr=m.getContainer().getBoundingClientRect(); [eu,cy,gr].forEach(function(l){ if(!l||!m.hasLayer(l)||!l._tiles) return;
  Object.keys(l._tiles).forEach(function(k){ var t=l._tiles[k], el=t&&t.el; if(!el||!el._hk||!t.current) return; var r=el.getBoundingClientRect(); if(r.right<vr.left||r.left>vr.right||r.bottom<vr.top||r.top>vr.bottom) return; out.push(el); }); }); return out; }
function present(){ var ts=tilesInView(), n=[0,0,0,0,0,0,0], any=false; ts.forEach(function(el){ any=true; for(var i=1;i<7;i++) n[i]+=el._hc[i]; }); if(!any) return null; return CATK.filter(function(k,i){ return n[i+1]>20; }); }
function paint(el,sel){ try{ var x=el.getContext('2d'), w=el.width, hh=el.height, id=x.createImageData(w,hh), d=id.data, hk=el._hk, si=sel?CATK.indexOf(sel)+1:0;
  for(var p=0,i=0;p<hk.length;p++,i+=4){ var c=hk[p]; if(!c) continue; var rgb=HEX[CATK[c-1]]; d[i]=rgb[0]; d[i+1]=rgb[1]; d[i+2]=rgb[2]; d[i+3]=!si||c===si?255:35; } x.putImageData(id,0,0); }catch(e){} }
var hiT=0, hiK=null;
function highlight(k){ clearTimeout(hiT); hiK=k; var ts=tilesInView(); ts.forEach(function(el){ paint(el,k); }); [eu,cy,gr].forEach(function(l){ if(l&&map&&map.hasLayer(l)) l.setOpacity(.95); }); legend(true);
  hiT=setTimeout(function(){ hiK=null; tilesInView().forEach(function(el){ paint(el,null); }); [eu,cy,gr].forEach(function(l){ if(l) l.setOpacity(l===gr?.7:.6); }); legend(true); },3000); }
B.habHighlight=highlight; B.habPresent=present;
var RWMS=null;
function rwms(url,o,src){ if(!RWMS) RWMS=L.TileLayer.WMS.extend({createTile:function(co,done){ var cv=document.createElement('canvas'), sz=this.getTileSize(); cv.width=sz.x; cv.height=sz.y; var im=new Image(), me=this; im.crossOrigin='anonymous';
    im.onload=function(){ try{ var x=cv.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,sz.x,sz.y); var id=x.getImageData(0,0,sz.x,sz.y); var rc=recolor(me.options.hsrc,id.data); cv._hk=rc.hk; cv._hc=rc.hc; x.putImageData(id,0,0); if(hiK) paint(cv,hiK); legSoon(); }catch(e){} done(null,cv); };
    im.onerror=function(){ done(null,cv); }; im.src=this.getTileUrl(co); return cv; }});
  o.hsrc=src; return new RWMS(url,o); }
function layers(){ if(!eu){ eu=rwms(SB+'emodnet_view/wms',{layers:'eusm2025_eunis2019_200',format:'image/png',tiled:true,transparent:true,opacity:.6,version:'1.3.0',maxZoom:19,maxNativeZoom:10,zIndex:3,attribution:'EUSeaMap 2025 · EMODnet Seabed Habitats (CC-BY 4.0)'},'eu');
    cy=rwms(SB+'emodnet_view_maplibrary/wms',{layers:'cy005001',format:'image/png',transparent:true,opacity:.6,version:'1.3.0',maxZoom:19,zIndex:4,attribution:T('ΤΑΘΕ Κύπρου · EMODnet Seabed Habitats (CC-BY 4.0)','DFMR Cyprus · EMODnet Seabed Habitats (CC-BY 4.0)')},'cy');
    gr=rwms(SB+'emodnet_view/wms',{layers:GRL,format:'image/png',transparent:true,opacity:.7,version:'1.3.0',maxZoom:19,zIndex:5,attribution:T('ΕΛΚΕΘΕ λιβάδια · EMODnet Seabed Habitats (CC-BY 4.0)','HCMR seagrass · EMODnet Seabed Habitats (CC-BY 4.0)')},'gr'); } }
/* hab-fix (Dinos 2/12 20:48): υπόμνημα με τα χρώματα (πριν έδειχνε μόνο την πηγή)· η πλήρης απόδοση πίσω από το «ⓘ» (CC-BY: η πηγή μένει πάντα ορατή) */
var LEG=CATK.map(function(k){ return CAT[k]; }); /* hab-unified: ίδιες κατηγορίες παντού */
var attrOpen=false;
function legend(show){ if(!show){ if(legEl) legEl.hidden=true; return; } var c=map&&map.getCenter(), rg=c?region(c.lat,c.lng):'eu', cyn=rg==='cy', SR=SRC.filter(function(x){ return x.id===rg; })[0];
  if(!legEl){ legEl=B.h('div',{class:'sbleg hableg',role:'note'}); (B.legDock?B.legDock.adopt(legEl,{id:'hab',title:function(){ return T('Βιότοπος βυθού','Seabed habitat'); }}):document.body.append(legEl)); }
  var L2=LEG, full=SR.attr();
  var info=B.h('button',{type:'button',class:'habi','aria-label':T('Πηγή και άδεια','Source and licence'),'aria-expanded':String(attrOpen),text:'ⓘ',onclick:function(){ attrOpen=!attrOpen; legend(true); }});
  /* fixes-1206b (1.14.171, Dinos 21:36: το υπόμνημα έπιανε τη μέση της οθόνης): από προεπιλογή μικρή μπάρα «Βιότοπος βυθού ⓘ»· πάτημα → όλο το υπόμνημα· «Μάζεψε» → ξανά μικρό. Η επιλογή μένει. */
  var mini=false;   /* leg-dock 1.14.240: μάζεμα/άνοιγμα από το κοινό dock (κάτω αριστερά) */ legEl.classList.toggle('mini',mini); legEl.hidden=false; legEl.replaceChildren();
  if(mini){ legEl.append(B.h('button',{type:'button',class:'habmini','aria-expanded':'false',onclick:function(){ ls.set('alkyon-v4-hableg-open',true); legend(true); }},B.h('b',{text:T('Βιότοπος βυθού','Seabed habitat')}),B.h('span',{class:'habmi','aria-hidden':'true',text:' ⓘ'}))); return; }
  /* leg-dock: ο τίτλος είναι στο κουμπί του dock */
  var pr=present(), KS=CATK.filter(function(k){ return !pr||pr.indexOf(k)>=0; });
  KS.forEach(function(k){ var x=CAT[k]; legEl.append(B.h('button',{type:'button',class:'sbk habk'+(hiK===k?' on':''),'aria-pressed':String(hiK===k),onclick:function(e){ e.stopPropagation(); highlight(k); }},B.h('i',{style:'background:'+x[0]}),x[1])); });
  if(pr&&!pr.length) legEl.append(B.h('small',{class:'habnone',text:T('Δεν υπάρχει χαρτογραφημένος βυθός σε αυτή την οθόνη.','No mapped seabed on this screen.')}));
  legEl.append(
    B.h('small',{class:'habs nodec'},T('Πάτα ένα χρώμα για να το δεις στον χάρτη, ή τη θάλασσα για να δεις τι είναι. Χωρίς χρώμα = χωρίς δεδομένο. Πηγή εδώ: ','Tap a colour to see it on the map, or the sea to see what it is. No colour = no data. Source here: ')+SR.name+' · CC-BY 4.0 ',info),
    attrOpen?B.h('small',{class:'habfull nodec',text:full}):''); }
function tap(e){ if(!on||!ok()||!e||!e.latlng) return; var la=e.latlng.lat, lo=e.latlng.lng; if(!inCy(la,lo)){ if(inBox(GRB,la,lo)) tapGr(la,lo); else tapEu(la,lo); return; } var my=++q, d=0.0008;
  var u=SB+'emodnet_view_maplibrary/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=cy005001&QUERY_LAYERS=cy005001&STYLES=&CRS=EPSG:4326&BBOX='+[la-d,lo-d,la+d,lo+d].map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH=21&HEIGHT=21&I=10&J=10&INFO_FORMAT=application/json&FEATURE_COUNT=1';
  fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(my!==q) return; var p=j&&j.features&&j.features[0]&&j.features[0].properties, x=p&&HAB[String(p.hab_type||'')];
    B.toast(x?x[0]+'. '+x[1]:T('Εδώ δεν έχει καταγραφεί ποσειδωνία, κυμοδόκεα ή ύφαλος.','No Posidonia, Cymodocea or reef is mapped here.'),7000); }).catch(function(){}); }
/* hab-unified: Ελλάδα — πρώτα ο χάρτης λιβαδιών του ΕΛΚΕΘΕ (GetFeatureInfo ~0,1″, ελέγχθηκε 9/12)· αν δεν είναι λιβάδι → EUSeaMap */
function tapGr(la,lo){ var my=++q, d=0.0006, u=SB+'emodnet_view/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS='+GRL+'&QUERY_LAYERS='+GRL+'&STYLES=&CRS=EPSG:4326&BBOX='+[la-d,lo-d,la+d,lo+d].map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH=21&HEIGHT=21&I=10&J=10&INFO_FORMAT=application/json&FEATURE_COUNT=1&propertyName=habitat,methodolog,year';
  fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(my!==q) return; var f=j&&j.features&&j.features[0];
    if(f){ var p=f.properties||{}; B.toast(T('Λιβάδι θαλάσσιων φυτών (κυρίως ποσειδωνία): προστατεύεται, μη ρίχνεις άγκυρα. Πηγή: ΕΛΚΕΘΕ, χαρτογράφηση','Seagrass meadow (mostly Posidonia): protected, do not anchor. Source: HCMR, survey')+(p.year?' '+p.year:'')+'.',7000); }
    else tapEu(la,lo); }).catch(function(){ if(my===q) tapEu(la,lo); }); }
/* hab-fix: στην Ευρώπη το GetFeatureInfo του EUSeaMap δεν είναι αξιόπιστο (B3)· διαβάζουμε το ΧΡΩΜΑ της εικόνας στο σημείο και το αντιστοιχίζουμε στο υπόμνημα του EMODnet (EUNIS 2019).
   Μόνο περιγραφή του βυθού, καμία συμβουλή ψαρέματος (μοντέλο, όχι μέτρηση). */
var EZ={B:T('ρηχά με φως (~0–30 m)','shallow, with light (~0–30 m)'),C:T('παράκτια ζώνη (~30–80 m)','circalittoral (~30–80 m)'),D:T('ανοιχτή υφαλοκρηπίδα (~80–200 m)','offshore shelf (~80–200 m)'),E:T('βαθιά (> 200 m)','deep (> 200 m)'),F:T('πολύ βαθιά','very deep')};
var ES={1:T('Βράχος','Rock'),2:T('Λιβάδια / βιογενής βυθός','Seagrass / biogenic seabed'),3:T('Χαλίκι, κοχύλι (χοντρό ίζημα)','Gravel, shell (coarse sediment)'),4:T('Μικτός βυθός','Mixed sediment'),5:T('Άμμος','Sand'),6:T('Λάσπη','Mud'),56:T('Άμμος ή λάσπη','Sand or mud'),36:T('Χαλίκι ή λάσπη','Coarse sediment or mud')};
var EC={D9D9D9:'B1',C7E9C0:'B2',C6DBEF:'B3',DADAEB:'B4',FCBBA1:'B56',FEE391:'B6',BDBDBD:'C1',A1D99B:'C2','9ECAE1':'C36',BCBDDC:'C4',FC9272:'C56',FEC44F:'C6','969696':'D1','74C476':'D2','6BAED6':'D3','9E9AC8':'D4',FB6A4A:'D56',FE9929:'D6','737373':'E1','41AB5D':'E2','4292C6':'E3','807DBA':'E4',EF3B2C:'E56',E98136:'E6','525252':'F1','238B45':'F2','2171B5':'F3','6A51A3':'F4',CB181D:'F5',D2662B:'F6'};
var ECL=Object.keys(EC).map(function(hx){ return [parseInt(hx.slice(0,2),16),parseInt(hx.slice(2,4),16),parseInt(hx.slice(4,6),16),EC[hx]]; });
function euCode(r,g,b){ var best=null, bd=1e9; for(var i=0;i<ECL.length;i++){ var q=ECL[i], dd=(q[0]-r)*(q[0]-r)+(q[1]-g)*(q[1]-g)+(q[2]-b)*(q[2]-b); if(dd<bd){ bd=dd; best=q[3]; } } return best&&bd<=900?best:null; }
function euName(r,g,b){ var c=euCode(r,g,b); if(!c) return null; return ES[+c.slice(1)]+' · '+EZ[c.charAt(0)]; }
B.habitatEuName=euName;
function tapEu(la,lo){ var my=++q, d=0.1, u=SB+'emodnet_view/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=eusm2025_eunis2019_200&STYLES=&CRS=EPSG:4326&BBOX='+[la-d,lo-d,la+d,lo+d].map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH=101&HEIGHT=101&FORMAT=image/png&TRANSPARENT=true'; /* ο server ζωγραφίζει το EUSeaMap μόνο σε ~70–200 m/εικονοστοιχείο (ζουμ 9–10): ζητάμε ~110 m/px και διαβάζουμε το κέντρο */
  B.toast(T('Βιότοπος: ψάχνω… (ο server της ΕΕ αργεί)','Habitat: looking… (the EU server is slow)'),20000);
  fetch(u).then(function(r){ return r.ok?r.blob():null; }).then(function(bl){ return bl&&window.createImageBitmap?createImageBitmap(bl):null; }).then(function(bm){ if(my!==q||!bm) return;
    var cv=document.createElement('canvas'); cv.width=101; cv.height=101; var x=cv.getContext('2d'); x.drawImage(bm,0,0); var p=x.getImageData(50,50,1,1).data;
    var nm=p[3]>0?euName(p[0],p[1],p[2]):null;
    B.toast(nm?nm+'. '+T('Μοντέλο EUSeaMap, όχι μέτρηση.','EUSeaMap model, not a survey.'):T('Δεν υπάρχει βιότοπος στον χάρτη εδώ.','No habitat mapped here.'),7000); }).catch(function(){ if(my===q) B.toast(T('Ο βιότοπος δεν απάντησε. Δοκίμασε ξανά σε λίγο.','The habitat service did not answer. Try again shortly.'),4000); }); }
/* hab-fix (Dinos 2/12 20:48, Android): στην Κύπρο ΜΟΝΟ ο χάρτης του ΤΑΘΕ. Οι εικόνες του EUSeaMap αργούν (έως ~80″ η καθεμία) και, από τον ίδιο server,
   κρατούσαν τις συνδέσεις του κινητού: ο χάρτης της Κύπρου δεν φόρτωνε ποτέ. Έξω από την Κύπρο μόνο το EUSeaMap. */
function want(l){ var c=map&&map.getCenter(), rg=c?region(c.lat,c.lng):'eu'; return l===cy?rg==='cy':l===gr?rg==='gr':rg!=='cy'; }
var lgT=0; function legSoon(){ clearTimeout(lgT); lgT=setTimeout(function(){ if(on&&legEl&&!legEl.hidden) legend(true); },250); }
function draw(){ var m=M(); if(!m){ return; } if(m!==map){ map=m; map.on('click',tap); map.on('moveend',function(){ if(on) draw(); }); }
  layers(); var vis=on&&ok()&&document.body.classList.contains('mapon');
  [eu,cy,gr].forEach(function(l){ var w=vis&&want(l); if(w&&!map.hasLayer(l)) l.addTo(map); else if(!w&&map.hasLayer(l)) map.removeLayer(l); }); legend(vis); }
try{ var wasOn=false; new MutationObserver(function(){ var o=document.body.classList.contains('mapon'); if(o!==wasOn){ wasOn=o; setTimeout(draw,600); } }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
B.habitat={ok:ok,on:function(){ return on&&ok(); },set:function(v){ if(v&&!ok()) return; on=!!v; ls.set(KEY,on); draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} },label:function(code){ return HAB[String(code)]||null; },attr:[ATTR_CY,ATTR_EU,ATTR_GR],inCy:inCy,inGr:function(la,lo){ return !inCy(la,lo)&&inBox(GRB,la,lo); },cat:CAT,region:region,GRL:GRL};
B.habCat=habCat;
setTimeout(draw,1500);
/* hab-admin: έλεγχος διαχειριστή (μία φορά ανά άνοιγμα, αποθηκεύεται)· αν αλλάξει, ξαναζωγραφίζει χάρτη και μενού */
/* hab-viewers 1.14.323 (Dinos 18/12 16:35 «Το 2ο»): η στρώση φαίνεται στον διαχειριστή ΚΑΙ σε όσους είναι στη λίστα hab_viewers (βάση).
   rpc hab_ok() = διαχειριστής ή στη λίστα. Αν ο server δεν απαντήσει (π.χ. χωρίς δίκτυο) → null → ο παλιός έλεγχος διαχειριστή. */
function srvOk(){ var C=B.cloud; if(!C||!C.session||!C.session()||!C.rest) return Promise.resolve(false);
  return C.rest('rpc/hab_ok',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(r){ return r.ok?r.json():null; }).then(function(v){ return v===true?true:v===false?false:null; },function(){ return null; }); }
function gate(){ if(hTest()!==null||!B.loadScripts) return; var was=ok();
  srvOk().then(function(y){ if(y===true||y===false) return y;
    return B.loadScripts(['portnotes.js']).then(function(){ return B.portNotes&&B.portNotes.isAdmin?B.portNotes.isAdmin():false; }); })
    .then(function(y){ y=!!y; ls.set(OKK,y); if(y!==was){ draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} } },function(){}); }
setTimeout(gate,2500);
})();
