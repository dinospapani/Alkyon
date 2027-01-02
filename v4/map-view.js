/* Alkyon 4 · Χάρτης: η θέση σου, τα σημεία σου, τα ψάρια σου, νέο σημείο, πρόγνωση εδώ, πλοήγηση.
   Η έξοδος (ίχνος, ασφάλεια, άγκυρα, MOB) μένει σε μία μόνο υλοποίηση, της κλασικής, γιατί αφορά την ασφάλεια στη θάλασσα. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var root=null, map=null, layers={}, base=null, sea=null, me=null, meAcc=null, watch=null, gSpots=null, gFish=null;
var TILES={night:'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',sat:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',osm:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',sea:'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'};
B.tileTpl={sat:TILES.sat,sea:TILES.sea}; /* v31z550: για το κατέβασμα πριν την έξοδο (prefetch.js, sw.js) */
var cfg=Object.assign({base:'sat',sea:true,spots:true,fish:true,zones:true,depth:false,mpa:false,dams:B.prof()==='lake',wind:false},ls.get('alkyon-v4-map',{})); if(cfg.lost===undefined) cfg.lost=!!cfg.fish&&cfg.miss!==false; /* 1.14.59: «Χαμένα» ανεξάρτητα από τα «Ψάρια» */
var DAMS=[
['Κούρης','Kouris',34.7278,32.9178,'open',110],['Ασπρόκρεμμος','Asprokremmos',34.7259,32.5543,'open',53],['Εύρετου','Evretou',34.9757,32.4727,'open',70],
['Κανναβιού','Kannaviou',34.9277,32.5878,'open',75],['Καλαβασός','Kalavasos',34.803972,33.260517,'open',60],['Λεύκαρα','Lefkara',34.8944,33.2956,'open',71],
['Διπόταμος','Dipotamos',34.851618,33.359274,'open',60],['Γερμασόγεια','Germasogeia',34.7439,33.0843,'open',49],['Άχνα','Achna',35.055321,33.814307,'seasonal',16],
['Κούκλια','Kouklia',35.1207,33.7606,'check',6],['Αρμίνου','Arminou',34.8752,32.7371,'open',45],['Πολεμίδια','Polemidia',34.7187,32.9888,'cr',45],
['Ταμασός','Tamasos',35.0167,33.2479,'open',34],['Μαυροκόλυμπος','Mavrokolympos',34.8565,32.4058,'closed',45],['Αργάκα','Argaka',35.0486,32.5022,'closed',41],
['Πώμος','Pomos',35.1449,32.5762,'open',38],['Αγία Μαρίνα','Agia Marina',35.1170,32.5410,'open',33],['Βυζακιά','Vyzakia',35.0615,33.0272,'closed',37],
['Ξυλιάτος','Xyliatos',35.0089,33.0372,'closed',42],['Καλοπαναγιώτης','Kalopanagiotis',35.0061,32.8254,'closed',40],['Λύμπια','Lympia',34.97518,33.41907,'closed',12],['Κλήρου-Μαλούντα','Klirou-Malounta',35.0318,33.1727,'open',38],
['Σολέα','Solea',35.06836,32.90120,'closed',0]
,['Καφιζής','Kafizes',35.0497,32.7890,'open',0],['Λεύκα','Lefka',35.0657,32.8374,'open',0],['Πρόδρομος','Prodromos',34.9488,32.8450,'open',0],['Αραδίππου','Aradippou',34.9821,33.5369,'open',0],['Παλαιχώρι','Palaichori',34.9278,33.1290,'closed',0]
];
var DAMSP={"Καφιζής": "Πέστροφα, κυπρίνος, κουνουπιέρης, κοκκινοφτέρα|Rainbow trout, carp, mosquito fish, roach", "Λεύκα": "Πέστροφα, κουνουπιέρης, κυπρίνος, κοκκινοφτέρα|Rainbow trout, mosquito fish, carp, roach", "Ταμασός": "Λαυράκι, κυπρίνος, ηλιόψαρο, κοκκινοφτέρα, κουνουπιέρης|Bass, carp, pumpkinseed, roach, mosquito fish", "Κλήρου-Μαλούντα": "Πέστροφα, κυπρίνος, κουνουπιέρης, αλβούρνος, ηλιόψαρο, λαυράκι, γατόψαρο|Rainbow trout, carp, mosquito fish, bleak, pumpkinseed, bass, catfish", "Γερμασόγεια": "Κυπρίνος, κοκκινοφτέρα, αλβούρνος, λαυράκι, ηλιόψαρο, κουνουπιέρης, γατόψαρο, τιλάπια, λουτσιοπέρκα, τούρνα|Carp, roach, bleak, bass, pumpkinseed, mosquito fish, catfish, tilapia, pikeperch, pike", "Πολεμίδια": "Γατόψαρο, κυπρίνος, κοκκινοφτέρα, κουνουπιέρης, τιλάπια|Catfish, carp, roach, mosquito fish, tilapia", "Πρόδρομος": "Πέστροφα, κυπρίνος, κουνουπιέρης, κοκκινοφτέρα|Rainbow trout, carp, mosquito fish, roach", "Κούρης": "Λουτσιοπέρκα, κυπρίνος, κοκκινοφτέρα, κουνουπιέρης, λαυράκι, βλίκα, γατόψαρο, πέρκα, αλβούρνος, ηλιόψαρο, τούρνα, οξύρρυγχος|Pikeperch, carp, roach, mosquito fish, bass, silver bream, catfish, perch, bleak, pumpkinseed, pike, sturgeon", "Ασπρόκρεμμος": "Λαυράκι, κυπρίνος, κουνουπιέρης, κοκκινοφτέρα, βλίκα, γατόψαρο, τιλάπια, ηλιόψαρο|Bass, carp, mosquito fish, roach, silver bream, catfish, tilapia, pumpkinseed", "Αγία Μαρίνα": "Κυπρίνος, κουνουπιέρης, λαυράκι, κοκκινοφτέρα, γατόψαρο, αλβούρνος|Carp, mosquito fish, bass, roach, catfish, bleak", "Πώμος": "Κυπρίνος, λαυράκι, κοκκινοφτέρα, κουνουπιέρης, αλβούρνος|Carp, bass, roach, mosquito fish, bleak", "Εύρετου": "Κουνουπιέρης, λουτσιοπέρκα, κοκκινοφτέρα, γατόψαρο, κυπρίνος, λαυράκι, ηλιόψαρο, καραβίδα|Mosquito fish, pikeperch, roach, catfish, carp, bass, pumpkinseed, crayfish", "Αρμίνου": "Κυπρίνος, πέστροφα (ιριδίζουσα και καφετιά), κοκκινοφτέρα, κουνουπιέρης, λαυράκι|Carp, rainbow and brown trout, roach, mosquito fish, bass", "Κανναβιού": "Αλβούρνος, πέστροφα, κουνουπιέρης, ηλιόψαρο, λαυράκι, κυπρίνος, γατόψαρο|Bleak, rainbow trout, mosquito fish, pumpkinseed, bass, carp, catfish", "Άχνα": "Καραβίδα, κυπρίνος, κουνουπιέρης, κοκκινοφτέρα, γατόψαρο, τιλάπια, λαυράκι, ηλιόψαρο|Crayfish, carp, mosquito fish, roach, catfish, tilapia, bass, pumpkinseed", "Διπόταμος": "Ηλιόψαρο, κουνουπιέρης, λουτσιοπέρκα, κοκκινοφτέρα, λαυράκι, γατόψαρο, κυπρίνος, τιλάπια|Pumpkinseed, mosquito fish, pikeperch, roach, bass, catfish, carp, tilapia", "Αραδίππου": "Κυπρίνος, κοκκινοφτέρα, κουνουπιέρης, λαυράκι, τιλάπια|Carp, roach, mosquito fish, bass, tilapia", "Καλαβασός": "Κουνουπιέρης, κυπρίνος, κοκκινοφτέρα, λαυράκι, γατόψαρο, τιλάπια, ηλιόψαρο|Mosquito fish, carp, roach, bass, catfish, tilapia, pumpkinseed", "Λεύκαρα": "Πέστροφα, κυπρίνος, αλβούρνος, κοκκινοφτέρα, λουτσιοπέρκα, λαυράκι, τιλάπια, τούρνα|Rainbow trout, carp, bleak, roach, pikeperch, bass, tilapia, pike"}; /* 1.12.8: είδη ανά υδατοφράκτη, «Ψάρεμα στους υδατοφράκτες 2027» (Τμήμα Αλιείας) */
var DST={open:['','good'],closed:[T('Κλειστό για ψάρεμα','Closed to fishing'),'poor'],seasonal:['','fair'],cr:[T('Ανοιχτό, όλα τα ψάρια επιστρέφονται ζωντανά.','Open, every fish goes back alive.'),'fair'],check:[T('Η άδεια ισχύει μόνο αν το φράγμα έχει δηλωθεί ανοιχτό. Επιβεβαίωσε.','Valid only if the reservoir is declared open. Please confirm.'),'fair']};
/* r-cy-2027: κατάσταση τη στιγμή που ανοίγει (όχι στη φόρτωση), ώστε να αλλάζει μόνη της την 1/1 και την 1/7 */
function damSt(k,day){ var R=B.damRules(day), y=R.y, chk=T(' Έλεγξε πριν πας.',' Check before you go.');
  if(R.ask) return DST.check;
  if(k==='open') return [T('Ανοιχτό το '+y+', κατά τον κατάλογο του Τμήματος Αλιείας (με άδεια υδατοφρακτών).','Open in '+y+', per the Department of Fisheries list (reservoir licence).')+chk,'good'];
  if(k==='seasonal') return R.achnaShut?[T('Κλειστό τώρα, έως και 30 Ιουνίου.','Closed now, until 30 June inclusive.'),'poor']:[T('Ανοιχτό έως 31 Δεκεμβρίου, όλα τα ψάρια επιστρέφονται ζωντανά.','Open until 31 December, every fish goes back alive.')+chk,'fair'];
  return DST[k]||DST.check; }
function damLaw(k,day){ var R=B.damRules(day), shut=k==='closed'||(k==='seasonal'&&R.achnaShut), o=[];
  if(R.ask) return [T('Δεν έχουμε ακόμη τους όρους του '+R.ask+'. Έλεγξέ τους στο Τμήμα Αλιείας.','We do not have the '+R.ask+' terms yet. Check with the Department of Fisheries.')];
  if(shut) return o;
  o.push(R.rods>1?T('Μόνο από την όχθη · έως 2 καλάμια ανά άτομο · 1 αγκίστρι ανά καλάμι (το τριπλό μετρά ένα)','Shore only · up to 2 rods per person · 1 hook per rod (a treble counts as one)'):T('Μόνο από την όχθη · 1 καλάμι ανά άτομο · 1 αγκίστρι (το τριπλό μετρά ένα)','Shore only · 1 rod per person · 1 hook (a treble counts as one)'));
  if(k!=='seasonal'&&k!=='cr') { /* εκεί το λέει η ετικέτα: όλα πίσω */ o.push(T('Κρατάς ανά άτομο και ημέρα (όριο αλίευσης και κατοχής): έως 5 πέστροφες ≥ 20 cm, έως 2 λουτσιοπέρκες'+(R.zander?' ≥ 30 cm':'')+', έως 1 οξύρρυγχο ≥ 70 cm. Όχι πάνω από 5 συνολικά από τα τρία είδη. Μήκος από το ρύγχος ως την άκρη της ουράς· τα μικρότερα επιστρέφονται. Για άλλα είδη δες τους όρους της άδειας.','You may keep, per person per day (catch and possession limit): up to 5 trout ≥ 20 cm, up to 2 pikeperch'+(R.zander?' ≥ 30 cm':'')+', up to 1 sturgeon ≥ 70 cm. No more than 5 in total of the three. Length from snout to tail tip; release anything smaller. For other species see the licence terms.'));
    o.push(T('Επιστρέφονται υποχρεωτικά ζωντανά: κυπρίνος, λαυράκι (black bass), χέλι, κοκκινοφτέρα.','Must be released alive: carp, black bass, eel, roach.'),T('Τούρνα: απαγορεύεται να επιστραφεί στο νερό.','Pike: must not be returned to the water.')); }
  o.push(T('Στη συρτή με καλάμι για αρπακτικά επιτρέπονται εργοστασιακά τεχνητά με πολλά αγκίστρια.','Factory lures with several hooks are allowed for predators with the method the terms call “trolling with a rod”.'));
  return o.map(function(x){ return x.replace(/≥ (\d+) cm/g,'≥\u00a0$1\u00a0cm').replace(/(\d) (αγκίστρι|καλάμι|hook|rod)/g,'$1\u00a0$2'); }); }
/* m-dams-look (Dinos 27/12/2026): ψαρεύεται εκείνη τη μέρα; 'open' | 'shut' | 'ask' (άγνωστο: ποτέ «Ανοιχτό»). ΕΝΑ σημείο για χάρτη, λίστα, κάρτα. */
function damOn(k,day){ var R=B.damRules(day); if(R.ask) return k==='closed'?'shut':'ask'; return k==='closed'||(k==='seasonal'&&R.achnaShut)?'shut':k==='check'?'ask':'open'; }
/* θέση και πρόσβαση που δεν επιβεβαιώσαμε: το λέμε, και δεν προτείνονται ως «κοντινό ανοιχτό» */
var DAMACC={'Καφιζής':1,'Λεύκα':1};
/* απαγορευμένο τμήμα κοντά στο φράγμα (ΤΑΘΕ, ίδια λίστα με laws-local.js και zones.js) */
var DAMZN={'Ασπρόκρεμμος':/Ασπρόκρεμμου$/,'Κανναβιού':/Κανναβιού$/,'Λεύκα':/Υδατοφράκτης Λεύκας$/,'Κλήρου-Μαλούντα':/Κλήρου$/,'Άχνα':/Άχνας$/,'Ξυλιάτος':/Ξυλιάτου$/};
/* εδώ το σημείο του χάρτη (και των «Οδηγιών») πέφτει ΜΕΣΑ στο απαγορευμένο τμήμα */
var DAMIN={'Λεύκα':1,'Κλήρου-Μαλούντα':1};
function damZone(d){ cfg.zones=true; saveCfg(); zones(); drawOverlays(); if(!map) return; map.setView([d[2],d[3]],15,{animate:false}); var mv=0; map.once('dragstart',function(){ mv=1; }); B.toast(T('Άνοιξε το στρώμα «Απαγόρευση».','The “No fishing” layer is now on.')); var n=0, go=function(){ if(!map||!root||mv) return; if(!window.ZONES){ if(n++<20) setTimeout(go,250); return; }
  var P=[], fl=function(a){ if(typeof a[0]==='number') P.push(a); else a.forEach(fl); }; window.ZONES.forEach(function(z){ if(DAMZN[d[0]].test(z.n)) fl(z.p); }); if(P.length) map.fitBounds(L.latLngBounds(P).extend([d[2],d[3]]),{padding:[50,90],maxZoom:16,animate:false}); }; go(); }
/* η επόμενη φορά που ψαρεύεται από τη μέρα i και μετά: [μέρα 0–6, αρχή, τέλος, ανοιχτό τώρα;] ή null */
var damDayM=[0,''], damHrM={};
function damToday(){ var m=Math.floor(Date.now()/6e4); if(damDayM[0]!==m) damDayM=[m,B.damRules().day]; return damDayM[1]; } /* ακρίβεια λεπτού· το toLocale είναι ακριβό σε κάθε ζουμ */
function damHr(d,y){ var k=d[1]+y; if(!(k in damHrM)){ if(Object.keys(damHrM).length>400) damHrM={}; damHrM[k]=B.damHours(d[2],d[3],Date.parse(y+'T10:00:00Z')); } return damHrM[k]; }
function damNext(d,i){ var d0=damToday(), now=Date.now(); for(var n=i||0;n<7;n++){ var y=damDay(d0,n); if(damOn(d[4],y)!=='open') continue; var w=damHr(d,y); if(w&&now<=w.b) return [n,w.a,w.b,now>=w.a]; } return null; }
/* κατάσταση ΤΩΡΑ για χάρτη και λίστα: 'open' | 'late' (ανοιχτό σήμερα, εκτός ωρών) | 'shut' | 'ask' */
function damNow(d){ var o=damOn(d[4],damToday()); if(o!=='open') return o; var x=damNext(d,0); return x&&!x[0]&&x[3]?'open':'late'; }
/* ημέρες ως κείμενο ΕΕΕΕ-ΜΜ-ΗΗ, χωρίς ώρα συσκευής */
function damDay(d,n){ return new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10); }
function damDM(d,y){ return +d.slice(8)+'/'+(+d.slice(5,7))+(y?'/'+d.slice(0,4):''); }
function damDt(){ return LV&&/^\d{4}-\d\d-\d\d$/.test(LV.date||'')?LV.date:''; }
function damAge(){ return damDt()?Math.round((Date.parse(B.damRules().day)-Date.parse(LV.date))/864e5):null; }
var ov={}, LV=null, LVE='';
function nrm(x){ return String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-zα-ω]/g,''); }
function saveCfg(){ ls.set('alkyon-v4-map',cfg); }
/* m-layers-menu (16/12/2026): κανείς δεν χάνει στρώμα — «Τροφή (NASA)» → «Τροφή», «Σύννεφα (πρόγνωση)» → «Σύννεφα (δορυφόρος)» (ο «Νερό vs κανονικό» μένει ως «Νερό › Απόκλιση») */
(function(){ var ch=[]; if(cfg.gchl){ cfg.gchl=false; cfg.chl=true; ch.push(T('«Τροφή (NASA)» → «Τροφή»','“Food (NASA)” → “Food”')); } if(cfg.cloudfc){ cfg.cloudfc=false; cfg.cloudsat=true; ch.push(T('«Σύννεφα (πρόγνωση)» → «Σύννεφα (δορυφόρος)»','“Clouds (forecast)” → “Clouds (satellite)”')); }
  if(ch.length){ saveCfg(); setTimeout(function(){ try{ B.toast(T('Στρώματα: ','Layers: ')+ch.join(' · ')+T('. Η πρόγνωση σύννεφων μένει στη σελίδα Πρόγνωση.','. The cloud forecast stays on the Forecast page.'),8000); }catch(e){} },2500); } })(); /* ChatGPT: όχι σιωπηλή αλλαγή */
B.mapSet=function(k,v){ cfg[k]=v; saveCfg(); if(k==='cross'){ try{ crossShow(); crossSync(); }catch(e){} } };
B.mapCfgMigrate=function(c){ c=Object.assign({},c); if(c.gchl){ c.gchl=false; c.chl=true; } if(c.cloudfc){ c.cloudfc=false; c.cloudsat=true; } return c; };
function S(){ return B.store; }
var SPT=EN?['Rocks / reef','Sand','Wreck','Ledge / drop-off','Current / open water','Harbour / pier','Other']:['Βράχια / ύφαλος','Άμμος','Ναυάγιο','Ταμπλά / κατωφλι','Ρεύμα / ανοιχτά','Λιμάνι / μώλος','Άλλο'];

/* Leaflet φορτώνεται μόνο όταν ανοίξει ο χάρτης */
var nref=null; /* fix-1214 1: ονόματα στον νυχτερινό χάρτη */
var lp=null, zl=false, lzLeaf=B.leaflet; /* 1.5.2: αν το lazy.js έχει ήδη αρχίσει να φορτώνει το Leaflet, το ίδιο φόρτωμα (όχι δεύτερο) */
function zones(){ if(zl) return; zl=true; if(!window.ZONES&&window.AlkyonPacks) window.AlkyonPacks.need(['region-cy']).then(function(){ if(map) drawOverlays(); try{ if(window.AlkyonNav&&AlkyonNav.on&&AlkyonNav.on()) AlkyonNav.rebuild(); }catch(x){} /* cyz-p2 Z3: το PS ξαναζωγραφίζεται με τα χρώματα της Κύπρου μόλις έρθουν οι ζώνες */ },function(){});   /* 1.14.133: ζώνες Κύπρου από το pack (εφεδρεία zones.js) */
  if(window.AlkyonPacks&&!(window.ZONES_GR&&window.GR_LOCAL)) window.AlkyonPacks.need(['region-gr','region-gr-local']).then(function(){ if(map) drawOverlays(); },function(){});   /* 1.14.140: Ελλάδα από τα packs (εφεδρεία zones-gr.js / gr-local.js) */
  (window.AlkyonPacks?[]:[['ZONES_GR','../zones-gr.js'],['GR_LOCAL','../gr-local.js'],['ZONES','../zones.js']]).forEach(function(x){ if(window[x[0]]) return; var z=document.createElement('script'); z.src=x[1]; z.onload=function(){ if(map) drawOverlays(); if(x[0]==='ZONES') try{ if(window.AlkyonNav&&AlkyonNav.on&&AlkyonNav.on()) AlkyonNav.rebuild(); }catch(e2){} /* cyz-p2 Z3 */ }; document.head.appendChild(z); }); }
/* 1.11.3: η χώρα που δείχνει ο χάρτης (για τον τίτλο της «Απαγόρευσης» και το EMODnet, που καλύπτει μόνο την Ευρώπη) */
function viewReg(){ try{ var c=map.getCenter(); return B.region?B.region(c.lat,c.lng):null; }catch(e){ return null; } }
function inEurope(){ try{ var c=map.getCenter(); return c.lat>26&&c.lat<72&&c.lng>-32&&c.lng<45; }catch(e){ return true; } }
var zwT=0, zwKey='';
/* 1.14.115: περιοχές με κανόνα εποχής/τρόπου (zone-rules.js): γραμμή «Σήμερα» στο φύλλο και πιο αχνές όταν σήμερα δεν απαγορεύεται τίποτα */
function zoneToday(z){ var td=B.zoneToday?B.zoneToday(z):null, sea=B.zoneSeasonal&&B.zoneSeasonal(z); if(!td&&!sea) return null;
  var box=h('div',{class:'ztoday'},h('b',{text:T('Σήμερα','Today')+' ('+new Date().getDate()+'/'+(new Date().getMonth()+1)+')'}));
  if(td) td.rows.forEach(function(r){ box.append(h('p',{class:'zt '+r.k},h('span',{text:(r.k==='ban'?'⛔ ':r.k==='info'?'ℹ️ ':'✅ ')+r.n+': '}),r.t.replace(/^[^:]*:\s*/,''))); });
  if(sea) box.append(h('p',{class:'zt info',text:'ℹ️ '+T('Εποχική απαγόρευση: έλεγξε τις ημερομηνίες στους κανόνες της περιοχής.','Seasonal restriction: check the dates in the area rules.')}));
  return box; }
/* m-zones-fix (Dinos 15/12 19:17): ίδια σύμβολα σε χάρτη, υπόμνημα και φύλλο.
   Ισχύει τώρα → συνεχές περίγραμμα + γέμισμα (σκούρο κόκκινο όταν απαγορεύεται και η διέλευση σκαφών)·
   εποχική που σήμερα δεν ισχύει → πορτοκαλί διακεκομμένο, χωρίς γέμισμα, ετικέτα «Από 1/5»·
   πυρήνας + ουδέτερη ζώνη (z.g) → ένα περίγραμμα (z.u, από tools/zones-outline.py), ο πυρήνας μόνο πιο πυκνό γέμισμα. */
var ZC=function(){ return window.AlkyonZoneCols||{noentry:'#9f1239',nofish:'#e02020',season:'#e8890c'}; };
function zState(z){ try{ if(B.zoneState) return B.zoneState(z); }catch(e){} var td=B.zoneToday?B.zoneToday(z):null; return {k:td&&td.off?'off':'nofish'}; }
function zStyle(k){ var C=ZC(); return k==='off'?{color:C.season,weight:2.2,dashArray:'7 6',opacity:1,fill:true,fillColor:C.season,fillOpacity:.03}:
  k==='noentry'?{color:C.noentry,weight:2.4,dashArray:null,opacity:1,fill:true,fillColor:C.noentry,fillOpacity:.22}:{color:C.nofish,weight:2,dashArray:null,opacity:1,fill:true,fillColor:C.nofish,fillOpacity:.13}; }
function zDate(dm){ if(!dm||!EN) return dm; var M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], q=dm.split('/'); return (+q[0])+' '+M[(+q[1])-1]; }
function zStatus(z,st){ var C=ZC(), r=[];
  if(st.k==='off') r.push(h('p',{class:'zst off',style:'--c:'+C.season},h('b',{text:'🟠 '+T('Όχι σήμερα','Not today')+' '}),' · '+T('εποχική','seasonal')+(st.win?': '+st.win.join(' · '):'')));
  else { var yr=!B.zoneRule||!B.zoneRule(z); r.push(h('p',{class:'zst on',style:'--c:'+(st.k==='noentry'?C.noentry:C.nofish)},h('b',{text:'⛔ '+T('Ισχύει τώρα','In force now')}),yr?' · '+T('όλο τον χρόνο','all year'):''));
    if(st.k==='noentry') r.push(h('p',{class:'zst boat'},h('b',{text:'🚫 '+T('Απαγορεύεται η διέλευση σκαφών','No boats allowed through')+(st.bwin?' ('+st.bwin+')':'')}))); }
  return r; }
function zonePoly(z,src){ var st=zState(z), sty=zStyle(st.k), grp=!!z.g, core=grp&&/πυρήνας$/.test(z.n||''), out=L.featureGroup();
  var opt=Object.assign({},sty,{bubblingMouseEvents:false}); if(grp){ opt.stroke=false; opt.fillOpacity=core?sty.fillOpacity+.14:sty.fillOpacity; }
  var pg=L.polygon(z.p,opt).addTo(out);
  if(grp&&z.u) L.polygon(z.u,Object.assign({},sty,{fill:false,interactive:false})).addTo(out);
  /* m-zone-details (Dinos 17/12 20:07): καμία ετικέτα ημερομηνίας πάνω στον χάρτη· οι ημερομηνίες είναι στο φύλλο της ζώνης */
  pg.on('click',function(){ zoneSheet(z,src); });
  return out; }
/* m-map-tapcard: το φύλλο της ζώνης χωριστά, για να ανοίγει και από την κάρτα σημείου («Κανόνες ζώνης ›») */
function zoneSheet(z,src){ var st=zState(z), grp=!!z.g; var mates=grp?((src==='cy'?window.ZONES:window.ZONES_GR)||[]).filter(function(o){ return o!==z&&o.g===z.g; }):[];
    var part=function(o){ return /πυρήνας$/.test(o.n)?T('Πυρήνας','Core zone'):T('Ουδέτερη ζώνη','Buffer zone'); };
    var per=B.zonePeriod&&st.k!=='off'?B.zonePeriod(z):null; /* στο «Όχι σήμερα» η περίοδος γράφεται ήδη */ /* m-zone-details: από–έως μόνο όταν το έχουν τα δεδομένα */
    var shz=B.sheet({title:grp?z.g:z.n,body:h('div',null,zStatus(z,st),per&&per.length?h('p',{class:'zst per'},h('b',{text:'📅 '+T('Περίοδος: ','Period: ')}),per.join(' · ')):null,
      grp?h('p',{class:'p'},h('b',{text:'📍 '+part(z)+': '}),z.d||''):h('p',{class:'p',text:z.d||''}),
      mates.map(function(o){ var so=zState(o); return h('div',null,h('p',{class:'p'},h('b',{text:part(o)+': '}),o.d||''),so.k==='noentry'&&st.k!=='noentry'?h('p',{class:'zst boat'},h('b',{text:'🚫 '+part(o)+': '+T('απαγορεύεται η διέλευση σκαφών','no boats allowed through')})):null); }),
      (function(){ var x=src==='cy'&&B.dlsZones&&B.dlsZones.extra?B.dlsZones.extra(z):''; if(!x) return null; /* Dinos 14/12 03:02: σύντομα και καθαρά «Σκάφη: όχι πιο κοντά από N m»· το πλήρες κείμενο του ΤΚΧ από κάτω (μόνο στα ελληνικά) */ var LB=[]; x.split(' · ').forEach(function(xx){ var mm=/(\d+)\s*m\b/.exec(xx), bt=/διέλευση σκαφών/i.test(xx), lb=bt?(mm?T('Σκάφη: όχι πιο κοντά από '+mm[1]+' m','Boats: no closer than '+mm[1]+' m'):T('Σκάφη: απαγορεύεται η διέλευση στην περιοχή','Boats: no transit through the area')):(mm?T('Ψάρεμα: όχι πιο κοντά από '+mm[1]+' m','Fishing: no closer than '+mm[1]+' m'):null); if(lb&&LB.indexOf(lb)<0) LB.push(lb); }); /* cyz-p2 Z4: μία γραμμή ⚠ ανά κείμενο */ return h('div',{class:'zdls'},LB.map(function(lb){ return h('p',{class:'p',style:'font-weight:700',text:'⚠ '+lb}); }),EN?null:h('p',{class:'sub',text:'ΤΚΧ: '+x})); })(),zoneToday(z),B.guideGo?h('button',{class:'linkbtn',type:'button',text:'📖 '+T('Κανόνες στον Οδηγό ›','Rules in the Guide ›'),onclick:function(){ if(shz&&shz.close) shz.close(true); B.guideGo('law'); }}):null,
      h('p',{class:'foot',text:src==='cy'?T('Πηγή: Τμήμα Αλιείας. Επιβεβαίωνε πάντα την ισχύουσα νομοθεσία.','Source: Department of Fisheries. Always check the current regulations.'):T('Περιοχή όπου απαγορεύεται το ψάρεμα αναψυχής ή με καλάμι. Πηγή: ProtectedSeas Navigator (CC BY 4.0), ενδεικτικά. Επιβεβαίωνε πάντα την ισχύουσα νομοθεσία.','Area where recreational or rod fishing is prohibited. Source: ProtectedSeas Navigator (CC BY 4.0), indicative. Always check the current regulations.')}),
      src==='cy'&&/Λάρα|Λάρας/.test(z.n||'')?h('p',{class:'foot zland',text:T('Το όριο της ζώνης περιλαμβάνει και την παραλία (ωοτοκία χελωνών), γι\'αυτό περνά πάνω από στεριά.','The zone boundary includes the beach (turtle nesting), so it runs over land.')}):null,
      src!=='cy'?h('a',{class:'zsrc',href:'https://map.navigatormap.org/',target:'_blank',rel:'noopener',text:'ProtectedSeas Navigator ›'}):null)}); }
/* απαγορεύσεις εκτός Κύπρου και Ελλάδας: από τα κομμάτια του Navigator γύρω από το κέντρο του χάρτη */
function drawWorldZones(){ if(!map||!cfg.zones||!B.navWorldZonesFor) return; var c=map.getCenter(), key=Math.floor(c.lat/5)+'_'+Math.floor(c.lng/5)+'_'+(viewReg()||'w');
  if(key===zwKey&&ov.zonesW) return; zwKey=key;
  B.navWorldZonesFor(c.lat,c.lng).then(function(zs){ if(!map||!cfg.zones) return; if(ov.zonesW){ map.removeLayer(ov.zonesW); ov.zonesW=null; } if(!zs||!zs.length) return;
    ov.zonesW=L.layerGroup(); zs.forEach(function(z){ zonePoly(z,'w').addTo(ov.zonesW); }); ov.zonesW.addTo(map); }).catch(function(){}); }
function leaflet(){ zones(); if(window.L) return Promise.resolve(window.L); if(lp) return lp;
  if(lzLeaf){ lp=lzLeaf().catch(function(e){ lp=null; throw e; }); return lp; }
  lp=new Promise(function(res,rej){ var c=document.createElement('link'); c.rel='stylesheet'; c.href='../leaflet.css'; document.head.appendChild(c);
    var s=document.createElement('script'); s.src='../leaflet.js'; s.onload=function(){ res(window.L); }; s.onerror=function(e){ lp=null; rej(e); }; document.head.appendChild(s); }); return lp; }

B.leaflet=leaflet; /* v31z532: και για τον μικρό χάρτη επιλογής σημείου (coordpick) */
function icon(cls,html){ return L.divIcon({className:'mk '+cls,html:html||'',iconSize:null}); }
/* 1.7.7: πίσω στο σίγουρο (η 1.7.6 με blankTile=false έδειξε μαύρο χάρτη στο κινητό) */
/* m-up-tile (Μ13.33, κινητό Dinos 30/12 02:26): χωρίς σήμα σε κοντινό ζουμ ο χάρτης έμενε άδειος. Όταν δεν έρχεται το πλακίδιο, μένει μεγεθυμένη η πιο κοντινή εικόνα που έχουμε κατεβάσει (ως 6 ζουμ πιο πάνω) και το λέει μία φορά */
var upSaid=0, upMiss=0;
function upSay(ok){ var n=Date.now(); if(n-(ok?upSaid:upMiss)<120e3||document.body.classList.contains('ontrip')) return; if(ok) upSaid=n; else upMiss=n; var t=ok?T('Δεν υπάρχει πιο κοντινή εικόνα χωρίς σήμα.','No closer image without signal.'):T('Δεν υπάρχει αποθηκευμένη εικόνα εδώ.','No saved image here.'); if(B.prefetch&&B.prefetch.say) B.prefetch.say(t,3500,null,function(){ return /^#map/.test(location.hash||''); }); else B.toast(t,3500); }
function upTile(e){ var im=e.tile, c=e.coords; if(!im||im._up||!window.caches||!c) return; im._up=1; var z=c.z; caches.open('alkyon-tiles').then(function(C){ var k=1;
    return (function next(){ if(k>6||z-k<1) return null; var s=Math.pow(2,k), x=Math.floor(c.x/s), y=Math.floor(c.y/s); return C.match(TILES.sat.replace('{z}',z-k).replace('{x}',x).replace('{y}',y),{ignoreVary:true}).then(function(r){ if(!r){ k++; return next(); } return r.blob().then(function(b){ return createImageBitmap(b); }).then(function(bm){
        var w=bm.width/s, hh=bm.height/s, cv=document.createElement('canvas'); cv.width=cv.height=256; cv.getContext('2d').drawImage(bm,(c.x-x*s)*w,(c.y-y*s)*hh,w,hh,0,0,256,256); return cv.toDataURL('image/jpeg',.8); }); }); })(); }).then(function(u){ if(u){ im.src=u; im.classList.add('uptile'); if(navigator.onLine===false) upSay(true); } else if(navigator.onLine===false) upSay(false); }).catch(function(){}); }
B._upTile=upTile; /* για τα tests */
function drawBase(){ setTimeout(function(){ try{ if(window.AlkyonDense&&AlkyonDense.on()) AlkyonDense.update(); }catch(e){} },60); if(base) map.removeLayer(base); /* 1.14.1: τη νύχτα σκούρος χάρτης (θάλασσα σκούρα, στεριά πιο ανοιχτή, καθαρή ακτογραμμή) αντί για δορυφόρο που γίνεται «θόρυβος» στο κόκκινο */ var NB=document.documentElement.classList.contains('night'); base=L.tileLayer(NB?TILES.night:TILES[cfg.base],{maxZoom:19,maxNativeZoom:NB?16:cfg.base==='sat'?18:19,attribution:NB||cfg.base==='sat'?'Esri':'© OpenStreetMap',className:NB?'nighttile':''}); if(!NB&&cfg.base==='sat') base.on('tileerror',upTile); base.addTo(map); base.bringToBack(); drawBase.night=NB;
  /* fix-1214 1 (Dinos 14/12): ο νυχτερινός χάρτης δεν είχε ονόματα → ονόματα πόλεων/περιοχών από το ίδιο Esri (Dark Gray Reference) πάνω από τη βάση */
  if(nref){ map.removeLayer(nref); nref=null; } if(NB) nref=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:16,className:'nightref',attribution:'Esri'}).addTo(map);
  /* seamarks-info (Dinos 3/12/2026, «δεν φαίνεται όταν είναι σε satellite»): τα σύμβολα και τα ονόματα του OpenSeaMap είναι μαύρα· σε δορυφόρο/νύχτα
     παίρνουν λευκό περίγραμμα (CSS .seatl.seadk). Πάτημα σε σύμβολο → «τι είναι» (seamarks.js). */
  var DK=NB||cfg.base==='sat';
  if(sea){ map.removeLayer(sea); sea=null; } if(cfg.sea) sea=L.tileLayer(TILES.sea,{maxZoom:19,maxNativeZoom:18,opacity:DK?1:.9,className:'seatl'+(DK?' seadk':''),attribution:'OpenSeaMap'}).addTo(map);
  try{ window.dispatchEvent(new Event('alkyon-seamarks')); }catch(e){} }
/* ---------- «Πού πιάνω»: πυκνότητα των δικών σου ψαριών, με φίλτρο μήνα και είδους ---------- */
var gHeat=null, heatPill=null;
function hf(){ var f=ls.get('alkyon-v4-heatf',{})||{}; return {m:f.m==null?'all':f.m,sp:f.sp||''}; }
function heatList(){ var f=hf(), cm=new Date().getMonth()+1;
  return S().raw('bites').filter(function(b){ if(b.deleted||b.miss||B.pest(b)||typeof b.lat!=='number'||!b.date) return false; var m=+b.date.slice(5,7);
    if(f.m==='near'){ var d=Math.abs(m-cm); if(Math.min(d,12-d)>1) return false; } else if(f.m!=='all'&&+f.m!==m) return false;
    if(f.sp&&(b.species||'')!==f.sp) return false; return true; }); }
var MONS=EN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μάρ','Απρ','Μάι','Ιούν','Ιούλ','Αύγ','Σεπ','Οκτ','Νοέ','Δεκ'];
function heatLabel(){ var f=hf(); return (f.m==='all'?T('Όλοι οι μήνες','All months'):f.m==='near'?T('Αυτή την εποχή','This season'):MONS[+f.m-1])+(f.sp?' · '+f.sp:''); }
function drawHeat(){ if(gHeat&&map){ map.removeLayer(gHeat); gHeat=null; } if(heatPill){ heatPill.hidden=!cfg.heat; } if(!map||!cfg.heat) return;
  var a=heatList(), cells={}, mx=1; a.forEach(function(b){ var k=Math.round(b.lat*220)+'_'+Math.round(b.lon*180); var c=cells[k]||(cells[k]={la:0,lo:0,n:0}); var w=Math.max(1,Math.floor(+b.cnt)||1); c.la+=b.lat*w; c.lo+=b.lon*w; c.n+=w; if(c.n>mx) mx=c.n; });
  gHeat=L.layerGroup(); Object.keys(cells).forEach(function(k){ var c=cells[k], r=c.n/mx, col=r>.66?'#e53935':r>.33?'#fb8c00':'#fdd835';
    L.circle([c.la/c.n,c.lo/c.n],{radius:260+340*r,stroke:false,fillColor:col,fillOpacity:.22+.38*r,interactive:false}).addTo(gHeat);
    L.circle([c.la/c.n,c.lo/c.n],{radius:90+110*r,stroke:false,fillColor:col,fillOpacity:.45+.3*r,interactive:false}).addTo(gHeat); });
  gHeat.addTo(map); try{ gHeat.eachLayer(function(l){ l.bringToBack&&l.bringToBack(); }); }catch(e){}
  if(heatPill){ heatPill.querySelector('b').textContent=heatLabel(); heatPill.querySelector('small').textContent=a.length+' '+T(a.length===1?'ψάρι':'ψάρια',a.length===1?'catch':'catches'); } }
function heatSheet(){ var f=hf(), body=h('div',{class:'bform'});
  var ms=h('select',{class:'select'}); [['all',T('Όλοι οι μήνες','All months')],['near',T('Αυτή την εποχή (±1 μήνας)','This season (±1 month)')]].concat(MONS.map(function(m,i){ return [String(i+1),m]; })).forEach(function(o){ ms.append(h('option',{value:o[0],text:o[1]})); }); ms.value=String(f.m);
  var cnt={}; S().raw('bites').forEach(function(b){ if(!b.deleted&&!b.miss&&!B.pest(b)&&b.species&&typeof b.lat==='number') cnt[b.species]=(cnt[b.species]||0)+1; });
  var ss=h('select',{class:'select'}); ss.append(h('option',{value:'',text:T('Όλα τα είδη','All species')})); Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a]; }).forEach(function(k){ ss.append(h('option',{value:k,text:k+' ('+cnt[k]+')'})); }); ss.value=f.sp;
  function upd(){ ls.set('alkyon-v4-heatf',{m:ms.value,sp:ss.value}); drawHeat(); } ms.addEventListener('change',upd); ss.addEventListener('change',upd);
  body.append(h('p',{class:'sub',text:T('Χρώμα από τα δικά σου ψάρια: κίτρινο λίγα, πορτοκαλί αρκετά, κόκκινο τα περισσότερα.','Coloured from your own catches: yellow few, orange more, red the most.')}),h('label',{class:'fld'},h('span',{text:T('Μήνας','Month')}),ms),h('label',{class:'fld'},h('span',{text:T('Είδος','Species')}),ss),
    h('button',{class:'btn full',type:'button',text:T('Απόκρυψη','Hide'),onclick:function(){ cfg.heat=false; saveCfg(); drawHeat(); B.closeSheet(); }}));
  B.sheet({title:T('Πού πιάνω','Where I catch'),body:body}); }
/* χρώμα ανά είδος και τύπος σημείου (ίδια λογική με την κλασική app.js: FISH_GROUPS, spotKind) */
var FISH_GROUPS=[['ceph',/^(loligo|sepia|octopus|sepioteuthis|illex|todarodes|ommastrephidae|alloteuthis|eledone)\b/i,/καλαμ|σουπι|χταπ|θράψαλ|squid|cuttle|octopus/i],
  ['grouper',/^(epinephelus|mycteroperca|cephalopholis|polyprion)\b/i,/σφυρίδ|ροφ|στήρα|βλάχ|grouper|wreckfish/i],['bass',/^(dicentrarchus)\b/i,/λαβρ|seabass|sea bass/i],
  ['pelagic',/^(thunnus|euthynnus|sarda|seriola|lichia|coryphaena|scomber|auxis|pomatomus|sphyraena|trachinotus|scomberomorus|katsuwonus|xiphias)\b/i,/τόνο|παλαμ|μαγιάτικ|λίτσα|λύτσα|κυνηγ|σκουμπρ|κολι|γοφάρ|λούτζ|ξιφί|tuna|bonito|amberjack|leerfish|dolphinfish|mackerel|bluefish|barracuda|swordfish/i],
  ['sparid',/^(diplodus|sparus|pagrus|pagellus|dentex|oblada|lithognathus|spondyliosoma|sarpa|boops|crenidens)\b/i,/σαργ|τσιπούρ|φαγκρ|λυθρίν|μουρμ|συναγρίδ|μελανούρ|σκαθάρ|σάλπα|γόπα|bream|dentex|pandora|porgy/i],['mullet',/^(mullus)\b/i,/μπαρμπούν|κουτσομούρ|red mullet|goatfish/i]];
function fishGroup(b){ var la=(b.latin||'').trim(), nm=(b.species||'').trim(); for(var i=0;i<FISH_GROUPS.length;i++){ var g=FISH_GROUPS[i]; if((la&&g[1].test(la))||(nm&&g[2].test(nm))) return g[0]; } return 'other'; }
/* wrecks-unified (3/12/2026): ίδιο σχήμα με τα δημόσια ναυάγια (wrecks.js GLYPH): δικό σου = γεμάτο, δημόσιο = περίγραμμα */
var WGLYPH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.8l12.6-4.5 3.7 2.6-12 5.2z"/><path d="M9.3 10.6L8 4.6l5.4 4.3"/><path d="M2.5 19.6c1.6 1.1 3.2 1.1 4.8 0s3.2-1.1 4.8 0 3.2 1.1 4.8 0 3.2-1.1 4.8 0"/></svg>';
function spotKind(sp){ var t=(sp.type||''); return /ναυάγ|wreck/i.test(t)?'wreck':/άμμο|sand/i.test(t)?'sand':/ταμπλ|κατωφλ|drop|ledge|step/i.test(t)?'ledge':/ρεύμ|ανοιχτ|current|open/i.test(t)?'current':/λιμάν|μώλ|port|jetty|pier|harbo/i.test(t)?'port':/βράχ|ύφαλ|rock|reef/i.test(t)?'reef':'other'; }
var FSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12c3-5 10-5.5 13.5-1.2L21 7v10l-5-3.8C12.5 17.5 5.5 17 2.5 12z"/><circle cx="7.2" cy="11" r="1.1" fill="currentColor" stroke="none"/></svg>', CSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 0 5 2.4 5 5.5V13H7V8.5C7 5.4 9 3 12 3z"/><path d="M8 13c0 3-1.5 5-3 7M10.5 13c0 3-.5 5.5-1.5 7.5M13.5 13c0 3 .5 5.5 1.5 7.5M16 13c0 3 1.5 5 3 7"/></svg>';
B.fishGroup=fishGroup;
function drawData(){
  if(!map) return;
  if(gSpots) map.removeLayer(gSpots); if(gFish) map.removeLayer(gFish);
  gSpots=L.layerGroup(); gFish=L.layerGroup(); cullPool=[];
  /* perf-apps (§22): η ομαδοποίηση γίνεται όπως πριν για όλα τα σημάδια (ίδιες ομάδες, ίδιοι αριθμοί)· στον χάρτη μπαίνουν μόνο όσα είναι στην οθόνη
     και μισή οθόνη γύρω της, και ανανεώνονται όταν σταματά η μετακίνηση. Με εκατοντάδες ψάρια ο χάρτης σέρνεται πιο ομαλά. */
  function into(g){ return {addLayer:function(m){ cullPool.push([g,m]); }}; }
  /* ομαδοποίηση: ό,τι πέφτει πιο κοντά από ~36 pixel στην οθόνη γίνεται ένας δείκτης με αριθμό (αλλάζει με το ζουμ) */
  var z=map.getZoom(), R=36;
  function cluster(items,ll){ var out=[]; items.forEach(function(it){ var p=map.project(ll(it),z), hit=null;
      for(var i=0;i<out.length;i++){ var c=out[i]; if(Math.abs(c.x-p.x)<R&&Math.abs(c.y-p.y)<R){ hit=c; break; } }
      if(hit){ hit.a.push(it); hit.x=(hit.x*(hit.a.length-1)+p.x)/hit.a.length; hit.y=(hit.y*(hit.a.length-1)+p.y)/hit.a.length; } else out.push({x:p.x,y:p.y,a:[it]}); });
    /* 1.6.6: ο δείκτης μπαίνει πάνω στο πραγματικό σημείο που είναι πιο κοντά στο κέντρο της ομάδας (όχι στον μέσο όρο, που σε κάβο έπεφτε στη στεριά) */
    return out.map(function(c){ var best=null, bd=1e18, pool=c.a.filter(function(it){ return !it.miss; }); if(!pool.length) pool=c.a;
      pool.forEach(function(it){ var p=map.project(ll(it),z), d=(p.x-c.x)*(p.x-c.x)+(p.y-c.y)*(p.y-c.y); if(d<bd){ bd=d; best=it; } });
      return {ll:best?ll(best):map.unproject(L.point(c.x,c.y),z),a:c.a}; }); }
  function spread(a,ll){ var b=L.latLngBounds(a.map(ll)); return b.getNorthEast().distanceTo(b.getSouthWest()); }
  if(cfg.spots){ var sps=S().raw('spots').filter(function(sp){ return !sp.deleted&&typeof sp.lat==='number'; }), sll=function(sp){ return L.latLng(sp.lat,sp.lon); };
    cluster(sps,sll).forEach(function(c){ if(c.a.length===1){ var sp=c.a[0]; L.marker([sp.lat,sp.lon],{icon:icon('spot k-'+spotKind(sp),'<i>'+(spotKind(sp)==='wreck'?WGLYPH:'')+'</i><b>'+esc(sp.name||'')+'</b>'),keyboard:true,title:sp.name||''}).on('click',function(){ spotSheet(sp); }).addTo(into(gSpots)); return; }
      L.marker(c.ll,{icon:icon('spot grp','<i>'+c.a.length+'</i>'),title:c.a.map(function(x){ return x.name; }).join(', ')}).on('click',function(){ if(spread(c.a,sll)<120||map.getZoom()>=17) spotList(c.a); else map.fitBounds(L.latLngBounds(c.a.map(sll)).pad(0.5),{maxZoom:17}); }).addTo(into(gSpots)); }); }
  if(cfg.fish||cfg.lost){ var fs=S().raw('bites').filter(function(b){ return !b.deleted&&typeof b.lat==='number'&&(b.miss?cfg.lost:cfg.fish); }), fll=function(b){ return L.latLng(b.lat,b.lon); };
    cluster(fs,fll).forEach(function(c){ var a=c.a, caught=a.filter(function(b){ return !b.miss; }), n=caught.reduce(function(s,b){ return s+Math.max(1,Math.floor(+b.cnt)||1); },0), cls, html;
      if(!caught.length){ cls='fish miss'; html=a.length>1?'<b>'+a.length+'</b>':'✕'; }
      else { var gc={}; caught.forEach(function(b){ var g=fishGroup(b); gc[g]=(gc[g]||0)+1; }); var g=Object.keys(gc).sort(function(x,y){ return gc[y]-gc[x]; })[0];
        if(n>1){ cls='fish many g-'+g; html='<b>'+n+'</b>'; } else { var b0=caught[0]; cls='fish sym g-'+g+(b0.photo?' ph':'')+(b0.rel?' rel':'')+(b0.prof==='spear'?' sp':b0.prof==='lake'?' lk':''); html=g==='ceph'?CSVG:FSVG; } }
      L.marker(c.ll,{icon:icon(cls,html),title:a.map(function(b){ return b.miss?T('Χαμένο','Lost'):b.species; }).join(', ')}).on('click',function(){ if(a.length===1||spread(a,fll)<150||map.getZoom()>=17) fishSheet(a); else map.fitBounds(L.latLngBounds(a.map(fll)).pad(0.5),{maxZoom:17}); }).addTo(into(gFish)); }); }
  /* 1.6.0: συρτή: λεπτή γραμμή από τη θέση της βάρκας ως το σημείο του ψαριού (εκεί που ήταν το δόλωμα), με την ταχύτητα */
  if(cfg.fish&&z>=12) S().raw('bites').forEach(function(b){ if(b.deleted||typeof b.boatLat!=='number'||typeof b.lat!=='number') return;
    L.polyline([[b.boatLat,b.boatLon],[b.lat,b.lon]],{color:'#ffd166',weight:2,opacity:.85,dashArray:'3 5',interactive:false}).addTo(gFish);
    L.circleMarker([b.boatLat,b.boatLon],{radius:3,color:'#ffd166',weight:1,fillColor:'#ffd166',fillOpacity:1,interactive:false}).addTo(gFish);
    if(b.troll&&b.troll.kn!=null&&z>=14) L.marker([b.boatLat,b.boatLon],{interactive:false,keyboard:false,icon:L.divIcon({className:'mk trlab',iconSize:null,html:'<b>'+B.num(b.troll.kn,1)+' kn'+(b.depth!=null?' · '+b.depth+' m':'')+'</b>'})}).addTo(gFish); });
  cull(); gFish.addTo(map); gSpots.addTo(map);
  drawGear(); drawSea(); drawHeat();
  if(typeof declutterSoon==='function') declutterSoon();
}
var cullPool=[];
function cull(){ if(!map||!cullPool.length) return; var bb; try{ bb=map.getBounds().pad(0.5); }catch(e){ bb=null; }
  cullPool.forEach(function(x){ var g=x[0], m=x[1], on=!bb||bb.contains(m.getLatLng()); if(on&&!g.hasLayer(m)) g.addLayer(m); else if(!on&&g.hasLayer(m)) g.removeLayer(m); }); }
B._mapCull=function(){ cull(); return {pool:cullPool.length,on:cullPool.filter(function(x){ return x[0].hasLayer(x[1]); }).length}; };
/* έξοδος: διαδρομή, άγκυρα, MOB */
var gSea=null;
function drawSea(){ if(!map) return; if(gSea) map.removeLayer(gSea); gSea=L.layerGroup().addTo(map);
  var t=B.trip&&B.trip.track(); if(t&&t.pts.length>1) L.polyline(t.pts.map(function(p){ return [p[0],p[1]]; }),{color:'#ff8a50',weight:4,opacity:.9}).addTo(gSea);
  var a=B.anchor&&B.anchor(); if(a){ L.circle([a.lat,a.lon],{radius:a.r,color:'#ffb020',weight:2,fillColor:'#ffb020',fillOpacity:.12,dashArray:'6 6'}).addTo(gSea); L.circleMarker([a.lat,a.lon],{radius:6,color:'#fff',weight:2,fillColor:'#ffb020',fillOpacity:1}).addTo(gSea); }
  var fx=(B.trip&&B.trip.fix())||B.lastPos();
  (B.mobs?B.mobs():[]).forEach(function(m){ L.marker([m.lat,m.lon],{icon:icon('mob','<b>MOB</b>')}).on('click',function(){ mobSheet(m); }).addTo(gSea); if(fx) L.polyline([[fx.lat,fx.lon],[m.lat,m.lon]],{color:'#ff3b30',weight:3,dashArray:'6 6'}).addTo(gSea); });
  var on=B.trip&&B.trip.active(); document.body.classList.toggle('maptrip',!!on); if(on){ var dcq=document.querySelector('.daycard'); if(dcq) dcq.remove(); } /* quicklog: η κάρτα της μέρας σκέπαζε το 🐟· ξαναφαίνεται μετά την έξοδο */ if(on) document.body.setAttribute('data-tprof',B.prof()); else document.body.removeAttribute('data-tprof'); var tb=root&&root.querySelector('.tripbtn'); if(tb) tb.hidden=!!on; }
function mobSheet(m){ var fx=(B.trip&&B.trip.fix())||B.lastPos(), rows=[[T('Ώρα','Time'),new Date(m.t).toTimeString().slice(0,5)],[T('Συντεταγμένες','Coordinates'),m.lat.toFixed(5)+', '+m.lon.toFixed(5)]];
  if(fx){ var R=6371000, r=Math.PI/180, dLa=(m.lat-fx.lat)*r, dLo=(m.lon-fx.lon)*r, x=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(fx.lat*r)*Math.cos(m.lat*r)*Math.sin(dLo/2)*Math.sin(dLo/2), d=2*R*Math.asin(Math.min(1,Math.sqrt(x)));
    var y=Math.sin(dLo)*Math.cos(m.lat*r), xx=Math.cos(fx.lat*r)*Math.sin(m.lat*r)-Math.sin(fx.lat*r)*Math.cos(m.lat*r)*Math.cos(dLo), br=(Math.atan2(y,xx)/r+360)%360; rows.push([T('Απόσταση','Distance'),d<1000?Math.round(d)+' m':B.num(d/1852,2)+' nm'],[T('Πορεία','Bearing'),Math.round(br)+'°']); }
  var sh=B.sheet({title:'MOB',body:h('div',null,h('div',{class:'card'},h('div',{class:'rows one'},rows.map(function(q){ return h('div',{class:'row'},h('span',{text:q[0]}),h('b',{text:q[1]})); }))),h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Πήγαινε εκεί','Go there'),onclick:function(){ B.goTo(m.lat,m.lon,'MOB',m.t); }}),h('button',{class:'btn del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ B.mobDel(m.t); sh.close(); }})))}); }
var gGear=null, gShow=null;
/* v31z549: το εργαλείο από «Στον χάρτη» μένει ορατό (και αν έχει ανέβει) μέχρι να το κλείσεις από το ✕ */
function drawGear(){ if(!map||!B.gearLayers) return; if(gGear) map.removeLayer(gGear); var show=ls.get('alkyon-v4-gearshow',null), fit=false;
  if(show){ ls.set('alkyon-v4-gearshow',null); gShow=show; fit=true; }
  var lys=B.gearLayers(L,null); if(gShow) lys=lys.concat(B.gearLayers(L,[gShow]));
  gGear=L.layerGroup(lys).addTo(map);
  if(fit){ var g=B.gearFind?B.gearFind(gShow):B.gearOf(gShow), pts=B.gearPts?B.gearPts(g):[];
    if(pts.length){ setFollow(false); followPause=Date.now()+60000; map.fitBounds(L.latLngBounds(pts),{padding:[60,60],maxZoom:16});
      var id=gShow; revShow((g&&(g.name||''))||T('Εργαλείο','Gear'),null); revOnClear=function(){ if(gShow===id){ gShow=null; drawGear(); } }; }
    else { gShow=null; B.toast(T('Αυτό το εργαλείο δεν έχει θέση στον χάρτη.','This gear has no position on the map.')); } } }
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

/* ---------- επιπλέον στρώματα ---------- */
/* 1.1.0: δορυφορικές στρώσεις Copernicus (χλωροφύλλη = τροφή, θερμοκρασία επιφάνειας 1 km). Η συνάρτηση water-clarity (mode=layers)
   δίνει τις διευθύνσεις των πλακιδίων με την πιο πρόσφατη μέρα· τα πλακίδια φορτώνονται απευθείας από τον Copernicus. */
var SATK='alkyon-v4-ovl';
function satInfo(){ var c=ls.get(SATK,null); if(c&&c.v&&Date.now()-c.at<6*3600000) return Promise.resolve(c.v);
  return fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/water-clarity?mode=layers',{headers:{apikey:'sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA',Authorization:'Bearer sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA'}})
    .then(function(r){ return r.ok?r.json():null; }).then(function(v){ if(v&&(v.chl||v.sst)) ls.set(SATK,{at:Date.now(),v:v}); return v; }).catch(function(){ return c&&c.v||null; }); }
function drawSat(){ if(cfg.sats){ cfg.sats=false; saveCfg(); ls.set('alkyon-v4-sstsrc','sat'); if(B.sst&&!B.sst.on()) setTimeout(function(){ B.sst&&B.sst.set(true); },500); } /* 1.9.12: το παλιό «Νερό δορυφόρου» μπήκε μέσα στο «Νερό» */
  ['chl','sats'].forEach(function(k){ if(ov[k]){ map.removeLayer(ov[k]); ov[k]=null; } });
  if(!cfg.chl&&!cfg.sats) return;
  satInfo().then(function(v){ if(!map) return;
    var add=function(k,d){ if(!d||!d.url||ov[k]) return;
      /* 1.2.2: στενή κλίμακα χρωμάτων (url2) για να φαίνονται οι διαφορές στη Μεσόγειο· αν δεν φορτώνει, γυρίζει στην προεπιλεγμένη */
      var u=d.url2||d.url, bad=0, ly=k==='chl'?new (satGL())({url:u,opacity:.75,maxZoom:19,maxNativeZoom:10,attribution:'Copernicus Marine',zIndex:250,className:'sattile'}):L.tileLayer(u,{opacity:.65,maxZoom:19,maxNativeZoom:10,attribution:'Copernicus Marine',zIndex:250,className:'sattile'});
      /* 1.12.7: η χλωροφύλλη με μάσκα στεριάς ανά pixel (όπως το νερό από δορυφόρο), για να μη βάφει πράσινη τη στεριά */
      ly.on('tileerror',function(){ if(u!==d.url&&++bad>=3){ u=d.url; if(ly.setUrl) ly.setUrl(d.url); else { ly.options.url=d.url; ly.redraw(); } } }); ov[k]=ly.addTo(map); };
    if(cfg.chl) add('chl',v&&v.chl); if(cfg.sats) add('sats',v&&v.sst);
    if((cfg.chl&&!(v&&v.chl))||(cfg.sats&&!(v&&v.sst))) B.toast(T('Η δορυφορική στρώση δεν είναι διαθέσιμη τώρα. Δοκίμασε αργότερα.','The satellite layer isn’t available right now. Try later.')); }); }
/* 1.9.12: «Νερό» από δορυφόρο (χθες, 1 km) ως επιλογή μέσα στο «Νερό»· χωρίς να βάφει τη στεριά (μάσκα στεριάς ανά pixel) */
var satW=null;
/* 1.14.5: επίπεδα πάνω στον χάρτη σε πλακίδια (όπως το Windy): κάθε πλακίδιο 256 px είναι δικός του καμβάς μέσα στο pane,
   οπότε κινείται μαζί με τον χάρτη στο σύρσιμο χωρίς κενά· τα καινούργια πλακίδια στην άκρη ζωγραφίζονται όσο σέρνεις.
   paint(ctx, P(lat,lon)→[x,y], U(x,y)→latlng, 256, coords) */
/* pin-drag 1.14.233 (Κ1.65, Dinos 9/12 19:59 «Προχώρα»): ΕΝΑ κοινό σύρσιμο για ό,τι σέρνεται πάνω στον χάρτη (σημάδι «Σε αυτό το σημείο», σημεία Χάρακα,
   λαβή Τομής). Το Leaflet {draggable:true} στο Android WebView «τσακωνόταν» με το σύρσιμο του χάρτη σε νέο άγγιγμα (κινούνταν και τα δύο).
   Εδώ: στο άγγιγμα πάνω στο στοιχείο κλειδώνει ο χάρτης αμέσως, κινείται μόνο το στοιχείο, και ο χάρτης ξεκλειδώνει ΠΑΝΤΑ στο τέλος / ακύρωση (B.touchDrag.cancel).
   o.move(dx,dy,{x,y}) σε pixel οθόνης · o.end() αφού κινήθηκε · o.tap() χωρίς κίνηση (< 4 px) · o.start(). Touch, pointer και ποντίκι, χωρίς διπλά. */
B.touchDrag=function(map,el,o){ if(!el||el._alkTd) return; el._alkTd=1; el.style.touchAction='none'; o=o||{}; var on=null;
  var MV=['pointermove','touchmove','mousemove'], EN=['pointerup','pointercancel','touchend','touchcancel','mouseup'];
  function pt(e){ var t=e.touches&&e.touches[0]||e.changedTouches&&e.changedTouches[0]||e; return {x:t.clientX,y:t.clientY}; }
  function mv(e){ if(!on) return; if(e.touches&&e.touches.length>1) return; if(e.cancelable) e.preventDefault(); e.stopPropagation(); var p=pt(e);
    if(!on.mv&&Math.abs(p.x-on.x0)+Math.abs(p.y-on.y0)<4) return; var dx=p.x-on.x, dy=p.y-on.y; on.x=p.x; on.y=p.y; on.mv=true; if(!dx&&!dy) return; try{ o.move&&o.move(dx,dy,p,e); }catch(x){} }
  function end(e){ if(!on) return; var s=on; on=null; MV.forEach(function(k){ document.removeEventListener(k,mv,{capture:true}); }); EN.forEach(function(k){ document.removeEventListener(k,end,{capture:true}); });
    if(B.touchDrag._cur===end) B.touchDrag._cur=null; try{ map&&map.dragging&&map.dragging.enable(); }catch(x){} try{ if(s.mv){ if(o.end) o.end(); } else if(o.tap&&e&&e.type!=='cancel') o.tap(e); }catch(x){} }
  function down(e){ if(e.touches&&e.touches.length>1) return; if(e.type==='mousedown'&&e.button) return; if(e.cancelable) e.preventDefault(); e.stopPropagation(); if(on) return;
    if(B.touchDrag._cur) B.touchDrag._cur({type:'cancel'}); var p=pt(e); on={x:p.x,y:p.y,x0:p.x,y0:p.y,mv:false}; B.touchDrag._cur=end; try{ map.dragging.disable(); }catch(x){}
    MV.forEach(function(k){ document.addEventListener(k,mv,{passive:false,capture:true}); }); EN.forEach(function(k){ document.addEventListener(k,end,{capture:true}); }); try{ o.start&&o.start(); }catch(x){} }
  ['pointerdown','touchstart','mousedown'].forEach(function(k){ el.addEventListener(k,down,{passive:false}); }); };
/* κλείσιμο φύλλου / Τομής στη μέση του συρσίματος: ο χάρτης ξεκλειδώνει */
B.touchDrag.cancel=function(){ if(B.touchDrag._cur) B.touchDrag._cur({type:'cancel'}); };
B.ovTiles=function(map,paneName,paint){
  var GL=L.GridLayer.extend({createTile:function(c){ var t=document.createElement('canvas'); pt(t,c); return t; }});
  var lastSig, lay=new GL({pane:paneName,tileSize:256,updateWhenIdle:false,updateWhenZooming:false,updateInterval:120,keepBuffer:3,noWrap:false});
  function pt(t,c){ var dpr=Math.min(window.devicePixelRatio||1,1.5), N=256; if(t.width!==Math.round(N*dpr)){ t.width=t.height=Math.round(N*dpr); }
    var x=t.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,N,N); var ox=c.x*N, oy=c.y*N, z=c.z;
    function P(la,lo){ var q=map.project([la,lo],z); return [q.x-ox,q.y-oy]; }
    function U(px,py){ return map.unproject([px+ox,py+oy],z); }
    try{ paint(x,P,U,N,c); }catch(e){ if(window.console) console.warn('ovTiles',e); } }
  return {layer:lay,
    /* 1.14.11: ξαναζωγραφίζει μόνο όταν άλλαξαν τα δεδομένα (sig)· πριν ξαναζωγραφίζονταν όλα σε κάθε μετακίνηση και ο χάρτης κολλούσε */
    repaint:function(sig){ if(sig!==undefined&&sig===lastSig) return; lastSig=sig; var ts=lay._tiles||{}; for(var k in ts){ var q=ts[k]; if(q&&q.el&&q.coords) pt(q.el,q.coords); } },
    show:function(v){ if(v){ if(!map.hasLayer(lay)) lay.addTo(map); } else { lastSig=undefined; if(map.hasLayer(lay)) map.removeLayer(lay); } },
    shown:function(){ return map.hasLayer(lay); }}; };
/* 1.14.7: καμβάς επιπέδου (χρώμα κύματος/ανέμου, θερμοκρασία, κύμα ακτής) που στο ζουμ (δύο δάχτυλα ή διπλό άγγιγμα) μεγαλώνει/μικραίνει
   μαζί με τον χάρτη, όπως τα πλακίδια, αντί να σβήνει μέχρι να ξαναζωγραφιστεί. ovMark: πού ζωγραφίστηκε (πάνω-αριστερή γωνία, ζουμ). */
B.ovMark=function(map,c,ox,oy){ try{ c._ovS={z:map.getZoom(),tl:map.containerPointToLatLng([-(ox||0),-(oy||0)])}; }catch(e){} };
B.ovZoom=function(map,c){ if(!c||c._ovz) return; c._ovz=1; c.classList.add('leaflet-zoom-animated');
  function upd(z,ctr){ var s=c._ovS; if(!s) return; try{ var sc=map.getZoomScale(z,s.z), p=ctr?map._latLngToNewLayerPoint(s.tl,z,ctr):map.latLngToLayerPoint(s.tl); L.DomUtil.setTransform(c,p,sc); }catch(e){} }
  map.on('zoomanim',function(e){ upd(e.zoom,e.center); }); map.on('zoom',function(){ upd(map.getZoom()); }); };
var SatGL=null; function satGL(){ if(SatGL) return SatGL; SatGL=L.GridLayer.extend({ createTile:function(c,done){ var t=document.createElement('canvas'); t.width=t.height=256; var u=this.options.url.replace('{z}',c.z).replace('{x}',c.x).replace('{y}',c.y), img=new Image(), tried=false;
  function mask(){ var x=t.getContext('2d'); x.drawImage(img,0,0,256,256); var LA=B.landAt; if(!LA) return; try{ var id=x.getImageData(0,0,256,256), d=id.data, n=256*Math.pow(2,c.z), land=new Uint8Array(16384);
      for(var py=0;py<256;py+=2){ var Y=c.y*256+py+1, la=Math.atan(Math.sinh(Math.PI*(1-2*Y/n)))*180/Math.PI;
        for(var px=0;px<256;px+=2){ var lo=(c.x*256+px+1)/n*360-180; if(LA(la,lo)===1){ land[(py>>1)*128+(px>>1)]=1; for(var dy=0;dy<2;dy++) for(var dx=0;dx<2;dx++) d[((py+dy)*256+px+dx)*4+3]=0; } } }
      /* 1.14.60: τα κενά του δορυφόρου δίπλα στην ακτή (κελιά που το προϊόν τα μετρά ως στεριά) παίρνουν το χρώμα του διπλανού κελιού θάλασσας,
         έως ~1,5 κελί· μισή ανάλυση (128×128) για ταχύτητα */
      var has=new Uint8Array(16384), fr=[], R=Math.max(2,Math.round(20/Math.pow(2,Math.max(0,10-c.z)))), i, k;
      /* 1.14.61: ένα τετράγωνο 2×2 μετρά ως «έχει τιμή» αν έχει έστω ένα αδιαφανές pixel, και τα υπόλοιπα pixel του γεμίζουν από αυτό
         (πριν έμεναν λεπτές σκούρες γραμμές στην άκρη των παλιών κενών) */
      for(i=0;i<16384;i++){ if(land[i]) continue; k=(((i>>7)<<1)*256+((i&127)<<1))*4; var o4=[k,k+4,k+1024,k+1028], src=-1, m4; for(m4=0;m4<4;m4++) if(d[o4[m4]+3]>200){ src=o4[m4]; break; }
        if(src<0) continue; has[i]=1; fr.push(i); for(m4=0;m4<4;m4++){ var t4=o4[m4]; if(t4!==src&&d[t4+3]<=200){ d[t4]=d[src]; d[t4+1]=d[src+1]; d[t4+2]=d[src+2]; d[t4+3]=d[src+3]; } }
        if(src!==k){ d[k]=d[src]; d[k+1]=d[src+1]; d[k+2]=d[src+2]; d[k+3]=d[src+3]; } }
      if(fr.length&&fr.length<16384) for(var pass=0;pass<R&&fr.length;pass++){ var nx=[]; for(var f=0;f<fr.length;f++){ var s0=fr[f], sy=s0>>7, sx=s0&127, ks=((sy<<1)*256+(sx<<1))*4;
          for(var q=0;q<4;q++){ var ty=sy+(q===0?-1:q===1?1:0), tx=sx+(q===2?-1:q===3?1:0); if(ty<0||tx<0||ty>127||tx>127) continue; var ti=ty*128+tx; if(has[ti]||land[ti]) continue; has[ti]=1; nx.push(ti);
            for(var ey=0;ey<2;ey++) for(var ex=0;ex<2;ex++){ var kt=(((ty<<1)+ey)*256+(tx<<1)+ex)*4; d[kt]=d[ks]; d[kt+1]=d[ks+1]; d[kt+2]=d[ks+2]; d[kt+3]=d[ks+3]; } } }
        fr=nx; }
      x.putImageData(id,0,0); }catch(e){} }
  img.crossOrigin='anonymous'; img.onload=function(){ mask(); done(null,t); };
  img.onerror=function(){ if(!tried){ tried=true; img=new Image(); img.onload=function(){ t.getContext('2d').drawImage(img,0,0,256,256); done(null,t); }; img.onerror=function(){ done(new Error('tile'),t); }; img.src=u; } else done(new Error('tile'),t); };
  img.src=u; return t; } }); return SatGL; }
/* gibs 1.14.219 (Κ1.48β, Dinos 9/12 10:41 «Ναι ξεκίνα κάν' τα όλα»): πλακίδια NASA GIBS (WMTS, χωρίς λογαριασμό, παγκόσμια).
   Δορυφόρος (φυσικό χρώμα VIIRS, χθες) · Νερό πάνω/κάτω από το κανονικό (ανωμαλία MUR) · Τροφή (χλωροφύλλη VIIRS NOAA-20, ημερήσια) ·
   και η θερμοκρασία νερού MUR για το «Νερό › Δορυφόρος» εκτός Μεσογείου. Μόνο στρώσεις· ο Δείκτης δεν αλλάζει.
   Ημερομηνία = πριν από `lag` μέρες (UTC)· αν λείπουν πλακίδια, μία μέρα πίσω. */
var GIBS={gsat:{id:'VIIRS_NOAA20_CorrectedReflectance_TrueColor',tms:'GoogleMapsCompatible_Level9',ext:'jpg',z:9,lag:1,op:.9},
  ganom:{id:'GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies',tms:'GoogleMapsCompatible_Level7',ext:'png',z:7,lag:2,op:.75},
  gchl:{id:'VIIRS_NOAA20_Chlorophyll_a',tms:'GoogleMapsCompatible_Level7',ext:'png',z:7,lag:1,op:.8},
  gmur:{id:'GHRSST_L4_MUR_Sea_Surface_Temperature',tms:'GoogleMapsCompatible_Level7',ext:'png',z:7,lag:2,op:.8}};
function gibsDay(lag){ var d=new Date(Date.now()-lag*86400000); return d.toISOString().slice(0,10); }
function gibsUrl(g,day){ return 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'+g.id+'/default/'+day+'/'+g.tms+'/{z}/{y}/{x}.'+g.ext; }
B.gibsUrl=function(k,lag){ var g=GIBS[k]; return g?gibsUrl(g,gibsDay(lag==null?g.lag:lag)):null; };
function gibsLayer(k){ var g=GIBS[k], lag=g.lag, bad=0, ly=L.tileLayer(gibsUrl(g,gibsDay(lag)),{opacity:g.op,maxZoom:19,maxNativeZoom:g.z,zIndex:k==='gsat'?240:251,className:'gibstile',attribution:'NASA GIBS / EOSDIS'});
  ly._gday=gibsDay(lag);
  ly.on('tileerror',function(){ if(++bad===4&&lag<g.lag+2){ lag++; bad=0; ly._gday=gibsDay(lag); ly.setUrl(gibsUrl(g,ly._gday)); } }); return ly; }
function gibsMed(){ if(!map) return true; var c=map.getCenter(); return c.lat>30&&c.lat<46.5&&c.lng>-6&&c.lng<37; }
var gLeg=null;
function drawGibs(){ ['gsat','ganom','gchl'].forEach(function(k){ if(ov[k]){ map.removeLayer(ov[k]); ov[k]=null; } if(cfg[k]) ov[k]=gibsLayer(k).addTo(map); }); gibsLeg(); }
/* μικρό υπόμνημα για «Νερό vs κανονικό» (χρώματα του GIBS: −3 … +3 °C) */
function gibsLeg(){ var on=!!(cfg.ganom&&ov.ganom); if(!on){ if(gLeg) gLeg.hidden=true; return; }
  if(!gLeg){ gLeg=h('div',{class:'gibsleg',role:'note'}); (B.legDock?B.legDock.adopt(gLeg,{id:'ganom',title:function(){ return T('Νερό vs κανονικό','Water vs normal'); }}):document.body.append(gLeg)); }
  var C=['rgb(116,0,214)','rgb(0,148,255)','rgb(136,255,132)','rgb(202,202,183)','rgb(255,182,1)','rgb(249,1,19)','rgb(136,0,15)'];
  gLeg.replaceChildren(h('div',{class:'glt'},h('b',{text:'−3°'}),h('span',{class:'glb',style:'background:linear-gradient(90deg,'+C.join(',')+')'}),h('b',{text:'+3°'})),
    h('small',{text:T('Νερό σε σχέση με το κανονικό','Water vs normal')+(ov.ganom._gday?' · '+ov.ganom._gday.slice(8,10)+'/'+ov.ganom._gday.slice(5,7):'')+' · NASA/JPL MUR'}));
  gLeg.hidden=false; }
function gibsNote(k){ var d=ov[k]&&ov[k]._gday, dd=d?' · '+d.slice(8,10)+'/'+d.slice(5,7):'';
  B.toast(k==='gsat'?T('Φωτογραφία δορυφόρου (VIIRS NOAA-20, NASA)','Satellite photo (VIIRS NOAA-20, NASA)')+dd+': '+T('φαίνονται θολά νερά, σύννεφα και ρεύματα με χρώμα. Κενά ή λωρίδες = δεν πέρασε δορυφόρος ή είχε σύννεφα.','muddy water, clouds and colour-marked currents show. Gaps or stripes = no pass or clouds.')
    :k==='ganom'?T('Νερό σε σχέση με το κανονικό (MUR, NASA/JPL)','Water vs normal (MUR, NASA/JPL)')+dd+': '+T('μπλε = πιο κρύο από το συνηθισμένο για την εποχή, κόκκινο = πιο ζεστό.','blue = colder than usual for the season, red = warmer.')
    :T('Χλωροφύλλη (VIIRS NOAA-20, NASA)','Chlorophyll (VIIRS NOAA-20, NASA)')+dd+': '+T('μπλε = λίγη τροφή, πράσινο/κίτρινο/κόκκινο = πολλή. Όπου έχει σύννεφα δεν υπάρχει τιμή.','blue = little food, green/yellow/red = a lot. No value under clouds.'),9000); }
var gmurL=null;
B.satWater=function(on){ if(!map) return; if(!on){ if(satW){ map.removeLayer(satW); satW=null; } if(gmurL){ map.removeLayer(gmurL); gmurL=null; } return; }
  /* εκτός Μεσογείου: MUR (NASA/JPL, ~1 km, χθες/προχθές) αντί για τον Copernicus Μεσογείου */
  if(!gibsMed()){ if(satW){ map.removeLayer(satW); satW=null; } if(!gmurL){ gmurL=gibsLayer('gmur').addTo(map); try{ window.dispatchEvent(new Event('alkyon-satwater')); }catch(e){} } return; }
  if(gmurL){ map.removeLayer(gmurL); gmurL=null; }
  if(satW) return;
  satInfo().then(function(v){ var d=v&&v.sst; if(!d||!d.url){ B.toast(T('Το νερό από δορυφόρο δεν είναι διαθέσιμο τώρα. Δοκίμασε αργότερα.','Satellite water isn’t available right now. Try later.')); return; }
    if(satW||!(B.sst&&B.sst.on())) return; satW=new (satGL())({url:d.url2||d.url,opacity:.8,maxZoom:19,maxNativeZoom:10,zIndex:250,className:'sattile',attribution:'Copernicus Marine'}).addTo(map);
    try{ window.dispatchEvent(new Event('alkyon-satwater')); }catch(e){} }); };
window.addEventListener('alkyon-dlszones',function(){ try{ drawOverlays(); if(window.AlkyonNav&&AlkyonNav.rebuild) AlkyonNav.rebuild(); }catch(e){} });
window.addEventListener('alkyon-worldland',function(){ try{ if(ov.chl&&ov.chl.redraw) ov.chl.redraw(); if(satW) satW.redraw(); }catch(e){} });
B.satWaterInfo=function(){ if(gmurL) return {mur:true,day:gmurL._gday,range:[0,32]}; var c=ls.get(SATK,null); return c&&c.v&&c.v.sst||null; };
function satNote(k){ var c=ls.get(SATK,null), d=c&&c.v&&c.v[k]; var day=d&&d.day?' · '+d.day.slice(8,10)+'/'+d.day.slice(5,7):'';
  B.toast(k==='chl'?T('Χλωροφύλλη (πλαγκτόν)','Chlorophyll (plankton)')+day+': '+T('ανοιχτό = λίγη τροφή, σκούρο πράσινο = πολλή. Εκεί που αλλάζει απότομα το χρώμα (μέτωπο) μαζεύεται η τροφή και τα ψάρια.','light = little food, dark green = a lot. Where the colour changes sharply (a front), food and fish gather.'):T('Θερμοκρασία νερού από δορυφόρο','Satellite water temperature')+day+': '+T('σκούρο = πιο κρύο, κίτρινο = πιο ζεστό','dark = colder, yellow = warmer')+(d&&d.range?' ('+d.range[0]+'–'+d.range[1]+'°C)':'')+T('. Ψάξε τα σημεία όπου αλλάζει απότομα το χρώμα (θερμικό μέτωπο).','. Look for places where the colour changes sharply (a thermal front).'),7000); }
/* 1.9.8: ραντάρ βροχής · παίζει σαν ταινία, μπάρα με ώρα και ▶/❚❚. 1.14.118: μόνο ραντάρ ΤΜ Κύπρου (το RainViewer αφαιρέθηκε, άδεια χρήσης) */
var rainL=[], rainT=null, rainI=0, rainBar=null, rainPlay=true, rainHost='', rainFr=[];
/* 1.14.88: στην αλλαγή πηγής («⇄») η μπάρα μένει στη θέση της μέχρι να έρθει η νέα (keep): αλλιώς για ένα-δυο δευτερόλεπτα δεν υπήρχε μπάρα χρόνου
   και το κύριο μενού (που μαζεύεται όσο είναι ανοιχτό το ραντάρ) εμφανιζόταν και ξαναμαζευόταν. */
function rainStop(keep){ clearInterval(rainT); rainT=null; rainL.forEach(function(l){ try{ map.removeLayer(l); }catch(e){} }); rainL=[];
  if(rainBar){ if(keep){ rainBar.classList.add('rbwait'); rainBar.setAttribute('aria-busy','true'); } else { rainBar.remove(); rainBar=null; } } if(!keep) tlPing(); }
function rainBarDrop(){ if(rainBar&&!rainL.length){ rainBar.remove(); rainBar=null; } }
function rainShow(i){ rainI=i; var tv=!(tlClean()&&tl.ms!=null&&!tl.obs); /* m-timeline: στον καθαρό χάρτη το ραντάρ φαίνεται μόνο όταν η ταινία είναι στο «πραγματικό» κομμάτι */ rainL.forEach(function(l,j){ l.setOpacity(tv&&j===i?.75:0); }); if(rainBar){ var f=rainFr[i], d=new Date(f.time*1000), ago=Math.round((Date.now()-d)/60000); rainBar.querySelector('b').textContent=B.pad(d.getHours())+':'+B.pad(d.getMinutes()); rainBar.querySelector('small').textContent=ago<=12?T('τώρα','now'):T('πριν ','')+ago+T('′','′ ago'); var r=rainBar.querySelector('input'); if(r) r.value=String(i); } }
/* 1.9.20: στην Κύπρο πρώτα το ραντάρ του Τμήματος Μετεωρολογίας (2 ραντάρ, ανά ~10′, ανάλυση ~0,6 km· radar_build.py → κλαδί radar-data).
   Αλλού δεν υπάρχει ραντάρ (1.14.118). */
/* m-protect-data (Dinos 19/12): το ραντάρ έρχεται πρώτα από το alkyonfishing.com/live/radar/ (R2) και, αν αποτύχει, από το GitHub όπως πριν */
var DOMRS=window.ALKYON_RADAR_URL?[window.ALKYON_RADAR_URL]:['https://alkyonfishing.com/live/radar/','https://raw.githubusercontent.com/dinospapani/alkyon/radar-data/'], DOMR=DOMRS[0], DOMBOX=[33.6,30.9,36.15,35.25], rainSrc='rv';
/* 1.13.8: και όταν η Κύπρος απλώς φαίνεται στον χάρτη (π.χ. ζουμ έξω με κέντρο στην Τουρκία), όχι μόνο όταν είναι στο κέντρο */
function inCyR(){ var c=map.getCenter(); if(c.lat>DOMBOX[0]&&c.lat<DOMBOX[2]&&c.lng>DOMBOX[1]&&c.lng<DOMBOX[3]) return true; try{ return map.getZoom()>=6&&map.getBounds().contains([35.05,33.2]); }catch(e){ return false; } }
function rainBarMake(){ var oldBar=rainBar;
  rainBar=h('div',{class:'rainbar',role:'group','aria-label':T('Ραντάρ βροχής','Rain radar')},
    h('button',{type:'button',class:'rbp','aria-label':T('Αναπαραγωγή/παύση','Play/pause'),text:'❚❚',onclick:function(){ rainPlay=!rainPlay; this.textContent=rainPlay?'❚❚':'▶'; }}),
    h('span',{class:'rbt'},h('i',{text:rainSrc==='dom'?T('Ραντάρ ΤΜ Κύπρου','DoM Cyprus radar'):T('Ραντάρ βροχής','Rain radar')}),h('b',{text:''}),h('small',{text:''})),
    h('input',{type:'range',min:'0',max:String(rainFr.length-1),value:String(rainFr.length-1),'aria-label':T('Ώρα ραντάρ','Radar time'),oninput:function(){ rainPlay=false; rainBar.querySelector('.rbp').textContent='▶'; rainShow(+this.value); }}),
    h('button',{type:'button',class:'rbfc',text:T('Πρόγνωση ›','Forecast ›'),'aria-label':T('Πρόγνωση βροχής 3 ημερών','3-day rain forecast'),onclick:function(){ cfg.rain=false; cfg.rainfc=true; barOnly('rainfc'); saveCfg(); rainStop(); drawRainFc(); }}), /* m-layers-menu: ένα «Βροχή» — από το ραντάρ στην πρόγνωση */
    h('button',{type:'button',class:'rbx','aria-label':T('Κλείσιμο ραντάρ','Close radar'),text:'✕',onclick:function(){ cfg.rain=false; saveCfg(); rainStop(); }}));
  document.body.append(rainBar); if(oldBar&&oldBar!==rainBar) oldBar.remove(); rainShow(rainFr.length-1);
  rainT=setInterval(function(){ if(!rainPlay||!rainL.length||tlClean()) return; rainShow((rainI+1)%rainL.length); },700); tlPing(); }
/* worldwide (1.14.118, απόφαση Dinos 1/12, audit §2.7): το δωρεάν API του RainViewer είναι πλέον μόνο για προσωπική/εκπαιδευτική χρήση.
   Το ραντάρ φαίνεται ΜΟΝΟ στην Κύπρο (ραντάρ ΤΜ). Αλλού (και ως εφεδρεία στην Κύπρο) δεν υπάρχει ραντάρ: μένει η «Βροχή, καταιγίδες» (πρόγνωση Open-Meteo). */
function rainNone(msg){ rainStop(); rainBarDrop(); if(msg&&!tlClean()) B.toast(msg,7000); } /* m-timeline: στον καθαρό χάρτη το λέει η πάνω κάρτα («ραντάρ μόνο στην Κύπρο»), όχι μήνυμα */
function rainDom(force){
  var dget=function(i){ var base=DOMRS[i]; return fetch(base+'radar.json?t='+Math.floor(Date.now()/120000),{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ if(!j||!(j.frames||[]).length) throw 0; var lt=String(j.frames[j.frames.length-1].t||''), la=Date.now()-Date.UTC(+lt.slice(0,4),+lt.slice(4,6)-1,+lt.slice(6,8),+lt.slice(8,10),+lt.slice(10,12));
      if(j.tz==='utc'&&la>45*60000&&i+1<DOMRS.length) return dget(i+1).catch(function(){ DOMR=base; return j; });   /* παλιό στο R2 (π.χ. δεν ανέβηκε): δοκιμάζει την εφεδρεία */
      DOMR=base; return j; },function(e){ if(i+1<DOMRS.length) return dget(i+1); throw e; }); };
  return dget(0).then(function(j){
    var fr=(j.frames||[]).slice(-12); if(!fr.length) throw 0;
    var tm=function(t){ return Date.UTC(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8),+t.slice(8,10),+t.slice(10,12))/1000; };
    if(j.tz!=='utc'){ var tm0=tm, lead=tm0(fr[fr.length-1].t)-Date.now()/1000, sh=lead>300?Math.ceil(lead/3600)*3600:0; tm=function(t){ return tm0(t)-sh; }; } /* 1.14.59: τα παλιά αρχεία είχαν ώρα Κύπρου αντί για UTC (έδειχνε 08:33 στις 07:21) */
    var age=Math.round((Date.now()/1000-tm(fr[fr.length-1].t))/60);
    if(age>360) throw 0;   /* πάνω από 6 ώρες: όχι ραντάρ */
    if(age>100&&!rainDom.told){ rainDom.told=1; B.toast(T('Το ραντάρ ΤΜ Κύπρου δεν έχει πρόσφατη εικόνα (τελευταία πριν ','The DoM Cyprus radar has no recent image (last one ')+(age>=120?Math.floor(age/60)+T(' ώρ.',' h'):age+'′')+T('). Δείχνω την τελευταία.',' ago). Showing the latest one.')); } /* 1.9.23 / 1.14.118: χωρίς RainViewer δείχνει την τελευταία του ΤΜ ως 6 ώρες */
    if(!tlRainW()||!map){ rainBarDrop(); return true; } rainStop(true); rainSrc='dom';
    rainFr=fr.map(function(f){ return {time:tm(f.t)}; });
    rainL=fr.map(function(f){ return L.imageOverlay(DOMR+f.img,j.bounds,{opacity:0,interactive:false,className:'raintile domradar',attribution:T('Ραντάρ: Τμήμα Μετεωρολογίας Κύπρου','Radar: Cyprus Department of Meteorology')}).addTo(map); });
    rainBarMake(); return true; }); }
/* ===== 1.14.62: Βροχή και καταιγίδες, πρόγνωση (όπως το «Rain, thunder» του Windy) =====
   Ξεχωριστό από το ραντάρ: το ραντάρ δείχνει τι έπεσε τις τελευταίες 2 ώρες, αυτό τι προβλέπεται τις επόμενες 72.
   Πλέγμα 11×11 από το Open-Meteo (βροχή mm/ώρα και κωδικός καιρού), χρώμα με παρεμβολή, ⚡ όπου ο κωδικός είναι καταιγίδα (95–99).
   Ραντάρ και πρόγνωση δεν δείχνονται μαζί (ίδια θέση μπάρας): όποιο ανάψει, σβήνει το άλλο. */
var rfc={bar:null,ov:null,mk:null,data:null,i:0,t:null,play:false,url:{},req:0,T:0,kind:null,reqKey:'',wait:0,hold:0,fail:'',tries:0,alt:0,tk:0,vl:null}, RFN=17; /* 1.14.63: 17×17 (ήταν 11×11): με τον χάρτη μακριά τα σημεία απείχαν ~240 km και οι μπόρες έπεφταν ανάμεσα */
var RFSTOPS=[[0.15,[120,170,235],0],[0.5,[105,160,235],.45],[1.5,[62,120,220],.62],[2,[52,150,205],.68],[3,[52,170,150],.72],[7,[110,190,70],.76],[10,[222,196,58],.8],[20,[226,110,50],.84],[30,[190,60,160],.88]];
function rfcCol(mm){ if(!(mm>=0.15)) return null; var S=RFSTOPS, k=S.length-1; if(mm>=S[k][0]) return [S[k][1][0],S[k][1][1],S[k][1][2],S[k][2]];
  for(var i=1;i<S.length;i++){ if(mm<S[i][0]){ var a=S[i-1], b=S[i], t=(mm-a[0])/(b[0]-a[0]); return [a[1][0]+(b[1][0]-a[1][0])*t,a[1][1]+(b[1][1]-a[1][1])*t,a[1][2]+(b[1][2]-a[1][2])*t,a[2]+(b[2]-a[2])*t]; } } return null; }
/* 1.14.64: σύννεφα (πρόγνωση): λευκό-γκρι, τόσο πιο αδιαφανές όσο περισσότερη η νέφωση· κάτω από 15% τίποτα */
function cldCol(pc){ if(!(pc>=15)) return null; var t=Math.min(1,(pc-15)/85), g=Math.round(250-60*t*t); return [g,g,Math.min(255,g+6),0.12+0.72*t]; }
function rfcVal(i){ var D=rfc.data; return rfc.kind==='cloud'?D.k[i]:D.p[i]; }
function rfcWind(){ var W=window.AlkyonWindMap; return !!(W&&W.shown&&W.shown()); }
function rfcStop(){ clearInterval(rfc.t); rfc.t=null; clearTimeout(rfc.T); if(rfc.ov){ try{ map.removeLayer(rfc.ov); }catch(e){} rfc.ov=null; } if(rfc.mk){ try{ map.removeLayer(rfc.mk); }catch(e){} rfc.mk=null; } if(rfc.bar){ rfc.bar.remove(); rfc.bar=null; } rfc.url={}; rfc.wait=0; rfc.fail=''; rfc.tries=0; rfcVeil(); if(B.wxRedraw) B.wxRedraw(); tlPing(); }
var RING=0.37; /* 40 km σε μοίρες πλάτους */ var RINGM=0.55; /* περιθώριο φόρτωσης 60 km: ~20 km μετακίνηση χωρίς νέα φόρτωση */ function rfcRing(lat,r){ return (r||RING)/Math.max(0.2,Math.cos(lat*Math.PI/180)); }
function rfcBounds(){ var v=map.getBounds(), b=v.pad(0.2), rl=rfcRing(Math.max(Math.abs(v.getSouth()),Math.abs(v.getNorth())),RINGM), s=Math.min(b.getSouth(),v.getSouth()-RINGM), n=Math.max(b.getNorth(),v.getNorth()+RINGM), w=Math.min(b.getWest(),v.getWest()-rl), e=Math.max(b.getEast(),v.getEast()+rl), /* train-386: και με μεγάλο ζουμ το πλέγμα πιάνει 40 km γύρω, αλλιώς η «καταιγίδα κοντά» χανόταν */ qd=Math.max(0.25,Math.pow(2,Math.ceil(Math.log(Math.max(n-s,e-w)/16)/Math.LN2))); /* 1.14.63: πιο σφιχτά όρια (ήταν /4 και περιθώριο 0.35) */
  return {s:Math.max(-80,Math.floor(s/qd)*qd),n:Math.min(80,Math.ceil(n/qd)*qd),w:Math.floor(w/qd)*qd,e:Math.ceil(e/qd)*qd}; }
function rfcAt(h,lat,lon){ return rfc.data?rfcAtA(rfcVal(h),lat,lon):null; }
function rfcAtA(P,lat,lon){ var D=rfc.data; if(!D) return null; var fy=(lat-D.s)/(D.n-D.s)*(RFN-1), fx=(lon-D.w)/(D.e-D.w)*(RFN-1); if(fy<0||fx<0||fy>RFN-1||fx>RFN-1) return null;
  var j=Math.min(RFN-2,Math.floor(fy)), i=Math.min(RFN-2,Math.floor(fx)), ty=fy-j, tx=fx-i, q=j*RFN+i, W=[(1-tx)*(1-ty),tx*(1-ty),(1-tx)*ty,tx*ty], Q=[q,q+1,q+RFN,q+RFN+1], v=0;
  for(var k=0;k<4;k++) if(W[k]>1e-6){ if(!(P[Q[k]]>=0)) return null; v+=P[Q[k]]*W[k]; } return v; } /* m-map-storm-edge: τιμή που λείπει (NaN) → null = άγνωστο, ποτέ 0 */
/* ===== m-map-storm-edge (26/12/2026, ασφάλεια, Dinos 13:45): όπου ΔΕΝ υπάρχει πρόγνωση βροχής / καταιγίδας, ο χάρτης το δείχνει =====
   Το πλέγμα καλύπτει μόνο ό,τι έβλεπες όταν φόρτωσε. Μετά από μετακίνηση ή γύρισμα οι κεραυνοί κόβονταν σε ευθεία και δίπλα έμοιαζε καθαρά, ως 61″.
   Τώρα: πέπλο με κουκκίδες (όχι ρίγες: σημαίνουν αβέβαιο κύμα) έξω από το πλέγμα και όπου λείπει τιμή, με διακεκομμένο όριο. Ένα στρώμα πλακιδίων, δεν ζωγραφίζεται ανά ώρα. */
function rfcBadQ(D,h,q){ if(rfc.kind==='cloud') return !(D.k[h][q]>=0); return !(D.p[h][q]>=0)||!!D.cu[h][q]; } /* κόμβος με άγνωστη τιμή στην ώρα h */
function rfcHid(){ var D=rfc.data; return tlClean()&&tl.ms!=null&&(tl.obs||!!(D&&(tl.ms>D.t[D.t.length-1]+3600e3||tl.ms<D.t[0]))); } /* φαίνεται ραντάρ / δορυφόρος, ή ώρα έξω από την πρόγνωση */
function rfcTile(cv,co){ var D=rfc.data, S=256, r=Math.min(window.devicePixelRatio||1,2); if(cv.width!==S*r){ cv.width=cv.height=S*r; } var g=cv.getContext('2d'), ox=co.x*S, oy=co.y*S, z=co.z, a=null, b=null; g.setTransform(r,0,0,r,0,0); g.clearRect(0,0,S,S);
  var cl=function(v){ return Math.max(0,Math.min(S,v)); }, box=function(x0,y0,x1,y1){ x0=cl(x0); y0=cl(y0); x1=cl(x1); y1=cl(y1); if(x1>x0&&y1>y0) g.rect(x0,y0,x1-x0,y1-y0); };
  g.save(); g.beginPath(); g.rect(0,0,S,S);
  if(D){ a=map.project([D.n,D.w],z); b=map.project([D.s,D.e],z); a={x:a.x-ox,y:a.y-oy}; b={x:b.x-ox,y:b.y-oy}; box(a.x,a.y,b.x,b.y);
    var h=rfc.i; if(b.x>0&&a.x<S&&b.y>0&&a.y<S&&D.u[rfc.kind][h]){ var ys=[], dx=(b.x-a.x)/(RFN-1); for(var j=0;j<RFN;j++) ys.push(map.project([D.s+(D.n-D.s)*j/(RFN-1),D.w],z).y-oy);
      for(j=0;j<RFN-1;j++) for(var i=0;i<RFN-1;i++){ var q=j*RFN+i; if(rfcBadQ(D,h,q)||rfcBadQ(D,h,q+1)||rfcBadQ(D,h,q+RFN)||rfcBadQ(D,h,q+RFN+1)) box(a.x+dx*i,ys[j+1],a.x+dx*(i+1),ys[j]); } } }
  g.clip('evenodd'); g.fillStyle='rgba(112,122,130,.42)'; g.fillRect(0,0,S,S);
  for(var y=8;y<S;y+=16) for(var x=8;x<S;x+=16){ g.beginPath(); g.arc(x,y,2.4,0,6.3); g.fillStyle='rgba(11,27,36,.62)'; g.fill(); g.beginPath(); g.arc(x,y,1.3,0,6.3); g.fillStyle='#fff'; g.fill(); }
  g.restore();
  if(D){ var ln=function(x0,y0,x1,y1,o){ if(Math.max(x0,x1)<-3||Math.min(x0,x1)>S+3||Math.max(y0,y1)<-3||Math.min(y0,y1)>S+3) return; [['rgba(11,27,36,.8)',4],['#fff',2]].forEach(function(c){ g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.setLineDash([9,7]); g.lineDashOffset=o; g.strokeStyle=c[0]; g.lineWidth=c[1]; g.stroke(); }); };
    var X0=Math.max(a.x,-16), X1=Math.min(b.x,S+16), Y0=Math.max(a.y,-16), Y1=Math.min(b.y,S+16); if(X1>X0){ ln(X0,a.y,X1,a.y,(ox+X0)%16); ln(X0,b.y,X1,b.y,(ox+X0)%16); } if(Y1>Y0){ ln(a.x,Y0,a.x,Y1,(oy+Y0)%16); ln(b.x,Y0,b.x,Y1,(oy+Y0)%16); } } }
var RfcVeil=null;
function rfcVeil(){ var on=!!(map&&rfc.kind&&!rfc.pre&&!rfcHid()), v=rfc.vl; if(!on){ if(v){ rfc.vl=null; try{ map.removeLayer(v); }catch(e){} } return; }
  var D=rfc.data, k=(D?D.at+(D.u[rfc.kind][rfc.i]?'|'+rfc.i:''):'0')+rfc.kind;
  if(!RfcVeil) RfcVeil=L.GridLayer.extend({_wrapCoords:function(c){ return c; },createTile:function(c){ var cv=document.createElement('canvas'); rfcTile(cv,c); return cv; }}); /* χωρίς αναδίπλωση: το πλέγμα μπορεί να περνά τις 180° */
  if(!v||v._map!==map){ var pn=map.getPane('rfcVeil')||map.createPane('rfcVeil'); pn.style.zIndex='345'; pn.style.pointerEvents='none'; /* πάνω από δορυφόρο και χρώμα κύματος, κάτω από άνεμο, ζώνες, σταθμούς, πινέζες */ pn.classList.add('rfcveil');
    v=rfc.vl=new RfcVeil({pane:'rfcVeil',updateWhenIdle:false,updateInterval:60,keepBuffer:3}); v._k=k; v.addTo(map); }
  else if(v._k!==k){ v._k=k; Object.keys(v._tiles||{}).forEach(function(t){ rfcTile(v._tiles[t].el,v._tiles[t].coords); }); } /* στα ίδια πλακίδια, χωρίς αναβόσβημα */
  map.getPane('rfcVeil').classList.toggle('nod',!D); }
/* υπάρχει άγνωστο κομμάτι στην οθόνη αυτή την ώρα; */
function rfcGap(){ if(!map||!rfc.kind||rfc.pre||rfcHid()) return false; var D=rfc.data; if(!D) return true; var b=map.getBounds(), s=b.getSouth(), n=b.getNorth(), w=b.getWest(), e=b.getEast(); if(s<D.s||n>D.n||w<D.w||e>D.e) return true;
  if(!D.u[rfc.kind][rfc.i]) return false; var j0=Math.floor((s-D.s)/(D.n-D.s)*(RFN-1)), j1=Math.ceil((n-D.s)/(D.n-D.s)*(RFN-1)), i0=Math.floor((w-D.w)/(D.e-D.w)*(RFN-1)), i1=Math.ceil((e-D.w)/(D.e-D.w)*(RFN-1));
  for(var j=j0;j<=j1;j++) for(var i=i0;i<=i1;i++) if(rfcBadQ(D,rfc.i,j*RFN+i)) return true; return false; }
function rfcImg(h){ var ck=rfc.kind+h; if(rfc.url[ck]) return rfc.url[ck]; var D=rfc.data, W=176, c=document.createElement('canvas'); c.width=W; c.height=W; var x=c.getContext('2d'), im=x.createImageData(W,W), d=im.data, CF=rfc.kind==='cloud'?cldCol:rfcCol, cu=rfc.kind==='rain'&&D.u.st[h]?D.cu[h]:null;
  var my=function(la){ return Math.log(Math.tan(Math.PI/4+la*Math.PI/360)); }, y1=my(D.n), y0=my(D.s);
  for(var py=0;py<W;py++){ var la=(2*Math.atan(Math.exp(y1+(y0-y1)*(py+.5)/W))-Math.PI/2)*180/Math.PI; /* γραμμές ίσες σε Mercator, ώστε η εικόνα να κάθεται σωστά στον χάρτη */
    for(var px=0;px<W;px++){ var v=rfcAt(h,la,D.w+(D.e-D.w)*(px+.5)/W), col=CF(v); if(!col) continue; var o=(py*W+px)*4; d[o]=col[0]; d[o+1]=col[1]; d[o+2]=col[2]; d[o+3]=Math.round(col[3]*255*(cu&&cu[Math.round((la-D.s)/(D.n-D.s)*(RFN-1))*RFN+Math.round((px+.5)/W*(RFN-1))]?.45:1)); } } /* m-map-storm-edge: κοφτό όριο (το απαλό σβήσιμο έμοιαζε με τέλος της βροχής)· με άγνωστη καταιγίδα πιο αχνό, για να φαίνονται οι κουκκίδες */
  x.putImageData(im,0,0); return (rfc.url[ck]=c.toDataURL('image/png')); }
function rfcShow(i){ var D=rfc.data; if(!D||!map) return; rfc.i=i=Math.max(0,Math.min(D.t.length-1,i));
  var bb=[[D.s,D.w],[D.n,D.e]], u=rfcImg(i); if(!rfc.ov) rfc.ov=L.imageOverlay(u,bb,{opacity:.9,interactive:false,className:'rfcimg',attribution:'Open-Meteo'}).addTo(map); else { rfc.ov.setBounds(bb); rfc.ov.setUrl(u); }
  var hid=rfcHid(); rfc.ov.setOpacity(hid?0:.9); rfcVeil(); /* m-timeline: στο «πραγματικό» κομμάτι της ταινίας (ή μετά το τέλος) η πρόγνωση δεν φαίνεται */
  if(rfc.mk) rfc.mk.clearLayers(); else rfc.mk=L.layerGroup().addTo(map);
  var th=D.c[i], n=0, UQ=B.wxUnc?B.wxUnc.at(D.t[i]):{}; /* m-wx-7days-2: βροχή «λιγότερο βέβαιο» από τη μέρα 3· καταιγίδα μετά τη μέρα 4 = αχνός κεραυνός με «?» */
  if(rfc.kind==='rain'&&!hid){ var tix=[]; for(var q0=0;q0<RFN*RFN;q0++) if(th[q0]>=95) tix.push(q0); var tst=Math.max(1,Math.ceil(tix.length/70)); /* m-wx-7days-3 (ChatGPT P1): ως 70 κεραυνοί ΜΟΙΡΑΣΜΕΝΟΙ σε όλο το πλέγμα· πριν έμπαιναν οι πρώτοι 70 από τον νότο και ο βορράς έμοιαζε καθαρός */
    for(var tk=0;tk<tix.length;tk+=tst){ var q=tix[tk]; n++; L.marker([D.s+(D.n-D.s)*Math.floor(q/RFN)/(RFN-1),D.w+(D.e-D.w)*(q%RFN)/(RFN-1)],{interactive:false,keyboard:false,icon:L.divIcon({className:'rfcth'+(UQ.stormDay?' q':''),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>',iconSize:[18,18],iconAnchor:[9,9]})}).addTo(rfc.mk); } }
  if(rfc.bar){ var d=new Date(D.t[i]), dn=EN?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'], c=crossLLNow()||map.getCenter(), v=rfcAt(i,c.lat,c.lng), cq=Math.round((c.lat-D.s)/(D.n-D.s)*(RFN-1))*RFN+Math.round((c.lng-D.w)/(D.e-D.w)*(RFN-1));
    rfc.bar.classList.toggle('sync',rfcWind()); /* 1.14.64: με τον άνεμο ανοιχτό η ώρα ακολουθεί τη μπάρα του ανέμου */
    rfc.bar.querySelector('b').textContent=dn[d.getDay()]+' '+B.pad(d.getHours())+':00';
    rfc.bar.querySelector('small').textContent=(v==null?'':T('στο κέντρο: ','at the centre: ')+(rfc.kind==='cloud'?Math.round(v)+'%':(v<0.05?T('χωρίς βροχή','no rain'):B.num(v,1)+' mm/'+T('3ώρο','3 h'))+(th[cq]>=95?(UQ.stormDay?T(' · ⚡ πιθανή καταιγίδα',' · ⚡ possible thunderstorm'):T(' · καταιγίδα',' · thunderstorm')):'')+(rfc.kind!=='cloud'&&UQ.rain?T(' · λιγότερο βέβαιη',' · less certain'):'')))+(rfc.busy?(v==null?'':' · ')+T('φόρτωση…','loading…'):'');
    var r=rfc.bar.querySelector('input'); if(r) r.value=String(i); } }
function rfcIdxOf(ms){ var D=rfc.data, k=0; if(!D) return 0; D.t.forEach(function(t,j){ if(t<=ms) k=j; }); return k; }
function rfcBarMake(){ var D=rfc.data, W0=window.AlkyonWindMap, wh=rfcWind()&&W0.hour&&W0.hour(), i0=tlClean()&&tl.ms!=null?rfcIdxOf(tl.ms):rfcIdxOf(wh?Date.parse(wh+(/Z$/.test(wh)?'':':00Z')):Date.now()), cl=rfc.kind==='cloud';
  rfc.play=false;
  rfc.bar=h('div',{class:'rainbar rfcbar',role:'group','aria-label':cl?T('Πρόγνωση νέφωσης','Cloud forecast'):T('Πρόγνωση βροχής','Rain forecast')},
    h('button',{type:'button',class:'rbp','aria-label':T('Αναπαραγωγή/παύση','Play/pause'),text:'▶',onclick:function(){ rfc.play=!rfc.play; this.textContent=rfc.play?'❚❚':'▶'; }}),
    h('span',{class:'rbt'},h('i',{text:cl?T('Σύννεφα · πρόγνωση','Clouds · forecast'):T('Βροχή · πρόγνωση','Rain · forecast')}),h('b',{text:''}),h('small',{text:''})),
    h('input',{type:'range',min:'0',max:String(D.t.length-1),value:String(i0),'aria-label':T('Ώρα πρόγνωσης','Forecast time'),oninput:function(){ rfc.play=false; rfc.bar.querySelector('.rbp').textContent='▶'; rfcShow(+this.value); }}),
    h('button',{type:'button',class:'rbx','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:function(){ cfg.rainfc=false; cfg.cloudfc=false; saveCfg(); drawRainFc(); }}),
    h('div',{class:'rfcleg','aria-hidden':'true',html:cl?'<span>'+T('νέφωση','cloud')+'</span>'+[25,50,75,100].map(function(m){ var c=cldCol(m); return '<i class="cl" style="background:rgba('+c.slice(0,3).join(',')+','+(0.25+0.75*c[3]).toFixed(2)+')">'+m+'%</i>'; }).join('')
      :'<span>mm/'+T('3ώρο','3 h')+'</span>'+[0.5,1.5,3,7,10,20,30].map(function(m){ var c=rfcCol(m); return '<i style="background:rgb('+c.slice(0,3).map(Math.round).join(',')+')">'+m+'</i>'; }).join('')+'<em><svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>'+T('καταιγίδα','thunder')+'</em>'}));
  document.body.append(rfc.bar); rfcShow(i0); if(B.wxRedraw) B.wxRedraw();
  rfc.t=setInterval(function(){ if(!rfc.play||!rfc.data||rfcWind()) return; rfcShow((rfc.i+1)%rfc.data.t.length); },650); }
/* καλύπτει το πλέγμα που έχουμε αυτό που βλέπεις; 1.14.63: νέο αίτημα μόνο όταν η θέα βγει από το πλέγμα, όταν ζουμάρεις πολύ μέσα του, ή μετά από 45′ */
function rfcRound(D,lat,lon){ var rl=rfcRing(lat); return lat-RING>=D.s-0.01&&lat+RING<=D.n+0.01&&lon-rl>=D.w-0.01&&lon+rl<=D.e+0.01; } /* τα 40 km γύρω από το σημείο είναι μέσα στο πλέγμα */
function rfcCov(key){ var D0=rfc.data; if(!D0||Date.now()-D0.at>=45*60e3) return false; if(D0.key===key) return true; if(rfc.kind==='rain'){ var cq=B.crossLL||map.getCenter(); if(!rfcRound(D0,cq.lat,cq.lng)) return false; } /* train-386: αλλιώς το «✓» χανόταν μετά από μικρή μετακίνηση και δεν ξαναφόρτωνε */ var vb=map.getBounds(); return vb.getSouth()>=D0.s&&vb.getNorth()<=D0.n&&vb.getWest()>=D0.w&&vb.getEast()<=D0.e&&((vb.getNorth()-vb.getSouth())>=0.4*(D0.n-D0.s)||(D0.n-D0.s)<=4.2); }
function rfcWait(ms,why){ rfc.wait=Date.now()+ms; rfc.fail=why; clearTimeout(rfc.T); rfc.T=setTimeout(function re(){ if(document.hidden||!document.body.classList.contains('mapon')){ rfc.T=setTimeout(re,15000); return; } /* με κρυμμένο Χάρτη δεν ξαναζητά */ rfcLoad(); },ms+50); clearInterval(rfc.tk); rfc.tk=setInterval(function(){ if(!rfc.kind||!(rfc.wait>Date.now())) clearInterval(rfc.tk); try{ window.dispatchEvent(new Event('alkyon-tlc')); }catch(e){} },1000); tlPing(); } /* αντίστροφη μέτρηση στην κάρτα */
function rfcLoad(){ if(!rfc.kind||!map) return; clearTimeout(rfc.T); var q=rfcBounds(), key=[q.s,q.n,q.w,q.e].join(',');
  if(rfcCov(key)){ if(rfc.busy&&rfc.reqKey!==key){ rfc.req++; rfc.busy=false; rfc.reqKey=''; } /* γύρισες εκεί που έχουμε δεδομένα: η παλιά αργή απάντηση δεν πρέπει να τα αντικαταστήσει */ rfc.wait=0; rfc.fail=''; rfc.tries=0; if(!rfc.bar) rfcBarMake(); tlPing(); return; }
  if(rfc.busy&&rfc.reqKey===key){ tlPing(); return; } /* το ίδιο αίτημα τρέχει ήδη: ούτε νέο ούτε χρέωση στο όριο */
  /* 1.14.68: έως 2 φορτώσεις το λεπτό (όριο Open-Meteo: 600 σημεία το λεπτό, μία φόρτωση = 289). Το αίτημα που τρέχει μένει ενεργό: η περιοχή του είναι πιο κοντά από την παλιά */
  var now=Date.now(); if(now<rfc.hold){ rfcWait(rfc.hold-now,'lim'); return; } /* μετά από 429 περιμένει και όταν μετακινηθείς */ rfc.hist=(rfc.hist||[]).filter(function(t){ return now-t<61000; }); if(rfc.hist.length>=2){ rfcWait(61000-(now-rfc.hist[0])+200,navigator.onLine===false?'off':'lim'); return; } rfc.hist.push(now);
  var dp=3+rfc.alt, la=[], lo=[]; for(var j=0;j<RFN;j++) for(var i=0;i<RFN;i++){ la.push((q.s+(q.n-q.s)*j/(RFN-1)).toFixed(dp)); lo.push((q.w+(q.e-q.w)*i/(RFN-1)).toFixed(dp)); }
  var id=++rfc.req, keepT=rfc.data?rfc.data.t[rfc.i]:null, slow=false, ac=window.AbortController?new AbortController():null, tm=setTimeout(function(){ slow=true; if(ac) ac.abort(); },45000); /* 45″: με αργό σήμα η απάντηση έρχεται και μετά τα 20″· αν κοβόταν, ξανάρχιζε από την αρχή */
  rfc.busy=true; rfc.reqKey=key; rfc.wait=0; if(rfc.bar&&rfc.data) rfcShow(rfc.i); else rfcVeil(); tlPing();
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+la.join(',')+'&longitude='+lo.join(',')+'&hourly=precipitation,weather_code,cloud_cover&past_hours=1&forecast_hours=168&timezone=UTC',ac?{signal:ac.signal}:undefined).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); try{ if(r.headers.get('x-alkyon-wx')==='mem'){ var hi=rfc.hist.indexOf(now); if(hi>=0) rfc.hist.splice(hi,1); } }catch(e){} /* από τη μνήμη του κινητού: δεν μετρά στο όριο */ return r.json(); }).then(function(arr){
    clearTimeout(tm); if(id!==rfc.req||!map) return; arr=Array.isArray(arr)?arr:[arr]; if(arr.length<RFN*RFN||!arr[0].hourly) throw new Error('short');
    var tt=arr[0].hourly.time.map(function(t){ return Date.parse(t+':00Z'); }), P=[], C=[], K=[], CU=[], U={rain:[],cloud:[],st:[]}, num=function(A,x){ var v=A?A[x]:null; return v==null||v===''||!isFinite(+v)?NaN:+v; };
    /* 1.14.63: άθροισμα 3 ωρών (η ώρα που δείχνει και οι δύο επόμενες), όπως το «Rain (3h)» του Windy· καταιγίδα αν υπάρχει σε κάποια από τις τρεις.
       m-map-storm-edge: λείπει μία από τις 3 → άγνωστο (NaN στη βροχή, CU=1 στην καταιγίδα), εκτός αν άλλη έχει ήδη καταιγίδα */
    var nh=tt.length-2; if(nh<1) throw new Error('short'); tt=tt.slice(0,nh);
    for(var hh=0;hh<nh;hh++){ var pp=new Float32Array(RFN*RFN), cc=new Uint8Array(RFN*RFN), cu=new Uint8Array(RFN*RFN), kk=new Float32Array(RFN*RFN), uP=false, uC=false, uK=false;
      for(var k=0;k<RFN*RFN;k++){ var H=arr[k].hourly||{}, sm=0, mc=0, mis=false; for(var d3=0;d3<3;d3++){ sm+=num(H.precipitation,hh+d3); var wc=num(H.weather_code,hh+d3); if(isNaN(wc)) mis=true; else if(wc>mc) mc=wc; } pp[k]=sm; cc[k]=mc; if(mis&&mc<95){ cu[k]=1; uC=true; } if(isNaN(sm)) uP=true; kk[k]=num(H.cloud_cover,hh); if(isNaN(kk[k])) uK=true; }
      P.push(pp); C.push(cc); CU.push(cu); K.push(kk); U.rain.push(uP||uC); U.st.push(uC); U.cloud.push(uK); }
    var had=!!rfc.bar; rfc.url={}; rfc.data={key:key,at:Date.now(),s:q.s,n:q.n,w:q.w,e:q.e,t:tt,p:P,c:C,cu:CU,k:K,u:U}; rfc.busy=false; rfc.reqKey=''; rfc.wait=0; rfc.fail=''; rfc.tries=0; rfc.alt=0;
    if(rfc.pre){ rfc.pre=false; rfc.kind=null; return; } /* προφόρτωση: μόνο στη μνήμη, χωρίς να ανοίξει το στρώμα */
    if(!rfc.kind) return; /* έκλεισε το στρώμα όσο φόρτωνε */
    if(!had) rfcBarMake(); else { var ki=keepT?tt.indexOf(keepT):-1; rfcShow(ki>=0?ki:Math.min(rfc.i,tt.length-1)); } rfcLoad(); /* μετακινήθηκες όσο φόρτωνε → έλεγχος κάλυψης, και η τωρινή περιοχή */ tlPing();
  }).catch(function(e){ clearTimeout(tm); if(id!==rfc.req) return; rfc.busy=false; rfc.reqKey=''; if(rfc.pre){ rfc.pre=false; rfc.kind=null; return; } if(!rfc.kind) return;
    var lim=/429/.test(String(e&&e.message)), off=navigator.onLine===false; if(off){ var hj=rfc.hist.indexOf(now); if(hj>=0) rfc.hist.splice(hj,1); } /* χωρίς σήμα δεν έφυγε κλήση: δεν μετρά στο όριο, άρα μόλις έρθει σήμα φορτώνει αμέσως */ if(lim) rfc.hold=Date.now()+61000; if(slow) rfc.alt=1-rfc.alt; /* αργό αίτημα που έμεινε ανοιχτό: άλλη γραφή των ίδιων σημείων, αλλιώς η πύλη (wxsrc.js) θα περίμενε πάλι το ίδιο */
    if(rfc.bar&&rfc.data) rfcShow(rfc.i);
    if(!tlClean()){ if(rfc.data&&lim) B.toast(T('Πολλά αιτήματα πρόγνωσης· δείχνω την προηγούμενη περιοχή. Δοκίμασε σε ένα λεπτό.','Too many forecast requests; showing the previous area. Try again in a minute.')); if(!rfc.data){ B.toast(T('Η πρόγνωση βροχής/νέφωσης δεν είναι διαθέσιμη τώρα (χρειάζεται σύνδεση).','The rain/cloud forecast isn’t available right now (needs a connection).')); cfg.rainfc=false; cfg.cloudfc=false; saveCfg(); rfc.kind=null; rfcStop(); return; } }
    rfcWait(lim?61000:[15000,30000,60000][Math.min(2,rfc.tries++)],lim?'lim':off?'off':'err'); }); } /* ξαναδοκιμάζει μόνη της· στον καθαρό χάρτη το λέει η κάρτα */
B.rfcRetry=function(){ if(rfc.kind) rfcLoad(); }; /* κουμπί «Ξανά»: ίδιο όριο κλήσεων */
window.addEventListener('online',function(){ if(rfc.kind&&(rfc.fail||!rfc.data)) rfcLoad(); });
function rfcMoved(){ if(!rfc.kind||!map) return; clearTimeout(rfc.T); rfc.T=setTimeout(function(){ rfcLoad(); if(rfc.data&&rfc.bar) rfcShow(rfc.i); },700); tlPing(); }
/* 1.14.64: με τον άνεμο ανοιχτό, η βροχή/νέφωση δείχνει την ίδια ώρα με τη μπάρα του ανέμου (όπως στο Windy: χρώμα = βροχή, λευκές γραμμές = άνεμος) */
window.addEventListener('alkyon-windhour',function(e){ if(!rfc.data||!rfc.bar) return; if(tlClean()&&B.wxTop&&B.wxTop.active()) return; /* m-timeline: την ώρα την ορίζει η πάνω ταινία */ var t=e.detail&&e.detail.t; if(!t) return; var ms=Date.parse(t+(/Z$/.test(t)?'':':00Z')); if(isNaN(ms)) return; rfcShow(rfcIdxOf(ms)); });
window.addEventListener('alkyon-windstop',function(){ if(rfc.bar) rfc.bar.classList.remove('sync'); if(B.wxRedraw) B.wxRedraw(); });
B.fcLayerOn=function(){ return !!(rfc.kind&&rfc.bar&&rfc.data); };
window.addEventListener('alkyon-wxchange',function(){ if(rfc.bar) rfc.bar.classList.toggle('sync',rfcWind()); });
function drawRainFc(){ var kind=!map?null:cfg.cloudfc?'cloud':cfg.rainfc?'rain':tlClean()?(cfg.rain?'rain':cfg.cloudsat?'cloud':null):null; /* m-timeline: στον καθαρό χάρτη η «Βροχή» φέρνει ραντάρ (πίσω) + πρόγνωση (μπροστά), τα «Σύννεφα» δορυφόρο + πρόγνωση νέφωσης */ if(!kind){ rfc.kind=null; rfc.pre=false; rfcStop(); return; } /* 1.14.65: τα δεδομένα μένουν στη μνήμη 45′ και όταν κλείσεις το στρώμα */
  ls.set('alkyon-v4-fcused',Date.now());
  if(rfc.kind===kind&&rfc.bar&&rfc.data) return; rfc.kind=kind; rfc.pre=false; rfcStop(); rfcLoad(); }
/* 1.14.65: προφόρτωση. Αν χρησιμοποίησες βροχή ή σύννεφα τις τελευταίες 7 μέρες, η πρόγνωση της περιοχής ζητιέται μόλις ανοίξει ο Χάρτης,
   ώστε το στρώμα να ανοίγει αμέσως. Ένα αίτημα, όχι σε «εξοικονόμηση δεδομένων». */
function rfcPre(){ try{ if(!map||rfc.kind||rfc.data||cfg.rainfc||cfg.cloudfc) return; if(navigator.onLine===false||(navigator.connection&&navigator.connection.saveData)) return;
  var u=+ls.get('alkyon-v4-fcused',0)||0; if(!u||Date.now()-u>7*864e5) return; rfc.kind='rain'; rfc.pre=true; rfcLoad(); }catch(e){} }
/* ===== 1.14.67: Σύννεφα από δορυφόρο (πραγματικά) =====
   EUMETSAT EUMETView (WMS, ελεύθερη πρόσβαση). Ευρώπη, Αφρική, Μέση Ανατολή: «Geo Colour» του Meteosat ανά 10′ (μέρα πραγματικό χρώμα, νύχτα υπέρυθρο).
   Αλλού (Αμερική, Ασία, Ειρηνικός): παγκόσμιο υπέρυθρο από όλους τους γεωστατικούς δορυφόρους, ανά 3 ώρες. Η εικόνα βγαίνει με καθυστέρηση ~30′ (3ωρο: έως ~3 ώρες). */
/* 1.14.89: ΜΙΑ εικόνα ανά ώρα αντί για πλακίδια. Πριν κάθε ώρα ζητούσε 8–15 πλακίδια PNG (~27 KB το καθένα, 0,5–1,3″) και, αν δεν προλάβαιναν σε 6″,
   η προηγούμενη εικόνα έβγαινε και ο χάρτης έμενε άδειος. Τώρα: μία εικόνα JPEG για την περιοχή που βλέπεις (με περιθώριο), ~90 KB και ~1,2″ η καθεμία·
   οι υπόλοιπες ώρες φορτώνουν στο παρασκήνιο (3 μαζί, από τη νεότερη), η αναπαραγωγή δείχνει μόνο όσες έχουν έρθει, και η εικόνα που βλέπεις
   δεν φεύγει ποτέ πριν είναι έτοιμη η επόμενη. Η ώρα στη μπάρα αλλάζει μόνο όταν αλλάξει και η εικόνα. */
var csat={ov:null,bar:null,fr:[],st:[],img:[],cb:[],i:0,want:0,reg:null,box:null,z:0,gen:0,T:0,P:0,play:false,told:0};
var CSAT_WMS='https://view.eumetsat.int/geoserver/ows';
function csatStop(){ clearTimeout(csat.T); clearTimeout(csat.P); csat.play=false; csat.gen++; csatDrop(); if(csat.ov){ try{ map.removeLayer(csat.ov); }catch(e){} csat.ov=null; } if(csat.bar){ csat.bar.remove(); csat.bar=null; } csat.reg=null; csat.box=null; tlPing(); }
function csatDrop(){ var vis=csat.ov&&csat.ov.getElement?csat.ov.getElement():null; (csat.img||[]).forEach(function(im){ if(im&&im!==vis){ im.onload=im.onerror=null; try{ im.src=''; }catch(e){} } }); /* η εικόνα που φαίνεται τώρα μένει ως έχει */ csat.img=[]; csat.st=csat.fr.map(function(){ return 0; }); csat.cb=[]; }
function csatReg(){ var c=map.getCenter(); return Math.abs(c.lng)<=62&&Math.abs(c.lat)<=68?'eu':'world'; }
function csatFrames(reg){ var st=reg==='eu'?10*60e3:3*3600e3, last=Math.floor((Date.now()-(reg==='eu'?28*60e3:2.6*3600e3))/st)*st, n=reg==='eu'?19:9, o=[]; for(var k=n-1;k>=0;k--) o.push(last-k*st); return o; }
function csatIso(ms){ return new Date(ms).toISOString().slice(0,19)+'Z'; }
function csatOp(){ if(tlClean()&&tl.ms!=null&&!tl.obs) return 0; /* m-timeline: στην πρόγνωση φαίνεται η νέφωση του μοντέλου */ return csat.reg==='eu'?.92:.7; }
/* η περιοχή της εικόνας: ό,τι βλέπεις συν 30% γύρω γύρω (μικρές μετακινήσεις δεν ξαναφορτώνουν), σε 3/4 της ανάλυσης της οθόνης, έως 1024×1280 */
function csatBox(){ var vb=map.getBounds().pad(0.3), s=Math.max(-82,vb.getSouth()), n=Math.min(82,vb.getNorth()), w=Math.max(-180,vb.getWest()), e=Math.min(180,vb.getEast());
  if(!(e>w)){ w=-180; e=180; } var P=L.Projection.SphericalMercator, a=P.project(L.latLng(s,w)), c=P.project(L.latLng(n,e)), sz=map.getSize();
  var W=Math.round(sz.x*1.6*0.75), H=Math.round(W*(c.y-a.y)/Math.max(1,c.x-a.x)), m=Math.max(W/1024,H/1280,1); W=Math.max(64,Math.round(W/m)); H=Math.max(64,Math.round(H/m));
  return {b:L.latLngBounds([s,w],[n,e]),w:W,h:H,bbox:[a.x,a.y,c.x,c.y].map(function(v){ return v.toFixed(0); }).join(',')}; }
function csatUrl(ms){ var B0=csat.box; return CSAT_WMS+'?service=WMS&request=GetMap&version=1.3.0&layers='+encodeURIComponent(csat.reg==='eu'?'mtg_fd:rgb_geocolour':'mumi:worldcloudmap_ir108')+'&styles=&format=image%2Fjpeg&crs=EPSG%3A3857&width='+B0.w+'&height='+B0.h+'&bbox='+B0.bbox+'&time='+encodeURIComponent(csatIso(ms)); }
function csatPane(){ var pn=map.getPane('csat'); if(!pn){ pn=map.createPane('csat',map.getPane('tilePane')); pn.classList.add('csattile'); pn.style.zIndex='255'; pn.style.pointerEvents='none'; } return pn; }
/* φόρτωση μιας ώρας: 0 όχι ακόμα · 1 έρχεται · 2 ήρθε · 3 απέτυχε (20″ ή σφάλμα). Η πρώτη εικόνα μπαίνει κατευθείαν στον χάρτη, οι άλλες στη μνήμη του browser. */
function csatLoad(i,cb){ if(csat.st[i]===2){ if(cb) cb(true); return; } if(cb) (csat.cb[i]=csat.cb[i]||[]).push(cb); if(csat.st[i]===1) return;
  var g=csat.gen, done=false, tm=0, url=csatUrl(csat.fr[i]), fin=function(ok){ if(done||g!==csat.gen) return; done=true; clearTimeout(tm); csat.st[i]=ok?2:3; if(!ok) tlPing(); var q=csat.cb[i]||[]; csat.cb[i]=null; q.forEach(function(f){ try{ f(ok); }catch(e){} }); csatNote(); csatPump(); };
  csat.st[i]=1; tm=setTimeout(function(){ fin(false); },20000);
  if(!csat.ov){ csatPane(); csat.ov=L.imageOverlay(url,csat.box.b,{pane:'csat',opacity:csatOp(),interactive:false,attribution:'Contains modified EUMETSAT Meteosat data '+new Date().getFullYear()}); var ov0=csat.ov; ov0.once('load',function(){ if(g===csat.gen) csat.img[i]=ov0.getElement(); fin(true); }); ov0.once('error',function(){ fin(false); }); ov0.addTo(map); return; }
  var im=new Image(); csat.img[i]=im; im.onload=function(){ fin(true); }; im.onerror=function(){ fin(false); }; im.src=url; }
/* οι υπόλοιπες ώρες στο παρασκήνιο: από τη νεότερη, έως 3 μαζί· όχι σε «εξοικονόμηση δεδομένων» (εκεί φορτώνει μόνο ό,τι ζητήσεις) */
function csatPump(){ if(!csat.bar||!csat.box) return; try{ if(navigator.connection&&navigator.connection.saveData&&!csat.play) return; }catch(e){}
  /* χωρίς αναπαραγωγή φορτώνει μόνο την τελευταία ώρα (7 εικόνες)· οι παλιότερες έρχονται όταν πατήσεις ▶ ή σύρεις τη μπάρα (λιγότερα δεδομένα κινητού) */
  var lo=csat.all?0:Math.max(0,csat.fr.length-7), busy=csat.st.filter(function(x){ return x===1; }).length; for(var i=csat.fr.length-1;i>=lo&&busy<3;i--) if(csat.st[i]===0){ csatLoad(i); busy++; } }
function csatAgo(ms){ var ago=Math.round((Date.now()-ms)/60000); return (ago>=120?T('πριν ','')+Math.round(ago/60)+T(' ώρες',' h ago'):T('πριν ','')+ago+T('′','′ ago'))+(csat.reg==='world'?T(' · υπέρυθρο, ανά 3 ώρες',' · infrared, every 3 h'):''); }
function csatNote(){ if(!csat.bar) return; var ok=csat.st.filter(function(x){ return x===2; }).length, pend=csat.st.filter(function(x){ return x<2; }).length, sm=csat.bar.querySelector('small');
  if(sm) sm.textContent=csatAgo(csat.fr[csat.i])+(pend&&csat.st.some(function(x){ return x===1; })?T(' · φόρτωση ',' · loading ')+ok+'/'+csat.fr.length:''); csat.bar.classList.toggle('csload',csat.st[csat.want]===1); }
/* δείχνει την ώρα i ΜΟΝΟ αν έχει έρθει η εικόνα της· ως τότε μένει η προηγούμενη */
/* Η αλλαγή γίνεται με το ίδιο το στοιχείο εικόνας που έχει ήδη φορτώσει (όχι με νέο αίτημα στη διεύθυνση): η νέα εικόνα μπαίνει στον χάρτη έτοιμη
   και μετά βγαίνει η παλιά. Έτσι δεν εξαρτάται από το αν ο browser κράτησε την εικόνα στην προσωρινή του μνήμη. */
function csatPut(i){ if(!map||!csat.ov||csat.st[i]!==2) return; var im=csat.img[i]; if(!im) return; csat.i=i; csat.auto=false;
  if(csat.ov.getElement()!==im){ var nov=L.imageOverlay(im,csat.box.b,{pane:'csat',opacity:csatOp(),interactive:false,attribution:'Contains modified EUMETSAT Meteosat data '+new Date().getFullYear()}), old=csat.ov; nov.addTo(map); csat.ov=nov; try{ map.removeLayer(old); }catch(e){} }
  if(csat.bar){ var d=new Date(csat.fr[i]); csat.bar.querySelector('b').textContent=B.pad(d.getHours())+':'+B.pad(d.getMinutes()); var r=csat.bar.querySelector('input'); if(r) r.value=String(i); } csatNote(); }
function csatShow(i){ i=Math.max(0,Math.min(csat.fr.length-1,i)); csat.want=i; if(!map||!csat.box) return; if(csat.st[i]===3) csat.st[i]=0; csatNote();
  csatLoad(i,function(ok){ if(csat.want!==i) return; if(ok){ csatPut(i); if(csat.play) csatNext(); } else { csatNote(); if(csat.play) csatNext(); else if(csat.auto&&i>0&&i>csat.fr.length-4){ csatShow(i-1); } /* 1.14.89: αν η πιο πρόσφατη εικόνα δεν έχει βγει ακόμα ή δεν απαντά, δείχνει την αμέσως προηγούμενη (έως 3 πίσω) αντί για άδειο χάρτη */ else if(Date.now()-csat.told>30000){ csat.told=Date.now(); B.toast(T('Η εικόνα του δορυφόρου δεν φόρτωσε (αργή σύνδεση ή δεν απαντά η EUMETSAT). Δοκίμασε ξανά.','The satellite image did not load (slow connection or EUMETSAT is not responding). Try again.')); } } }); }
/* αναπαραγωγή: επόμενη ώρα που έχει έρθει ή έρχεται· όσες απέτυχαν προσπερνιούνται· αν δεν υπάρχει καμία άλλη, σταματά */
function csatNext(){ clearTimeout(csat.P); if(!csat.play) return; var n=csat.fr.length, k, j=-1; for(k=1;k<=n;k++){ var c=(csat.i+k)%n; if(csat.st[c]!==3){ j=c; break; } }
  if(j<0||(j===csat.i&&n>1)){ csatPlay(false); return; } var end=csat.i>=n-1||j<csat.i; csat.P=setTimeout(function(){ if(csat.play) csatShow(j); },end?1800:650); }
function csatPlay(on){ csat.play=!!on; csat.auto=false; if(on) csat.all=true; clearTimeout(csat.P); var b=csat.bar&&csat.bar.querySelector('.rbp'); if(b) b.textContent=csat.play?'❚❚':'▶'; if(csat.play){ csatPump(); var n=csat.fr.length, j=(csat.i+1)%n; csat.st.forEach(function(x,q){ if(x===3) csat.st[q]=0; }); csatShow(j); } }
function csatMake(){ csatStop(); if(!cfg.cloudsat||!map) return; var reg=csatReg(); csat.reg=reg; csat.fr=csatFrames(reg); csat.box=csatBox(); csat.z=map.getZoom(); csat.st=csat.fr.map(function(){ return 0; }); csat.img=[]; csat.cb=[]; csat.i=csat.want=csat.fr.length-1; csat.all=false;
  csat.bar=h('div',{class:'rainbar csatbar',role:'group','aria-label':T('Σύννεφα από δορυφόρο','Satellite clouds')},
    h('button',{type:'button',class:'rbp','aria-label':T('Αναπαραγωγή/παύση','Play/pause'),text:'▶',onclick:function(){ csatPlay(!csat.play); }}),
    h('span',{class:'rbt'},h('i',{text:T('Σύννεφα · δορυφόρος','Clouds · satellite')}),h('b',{text:''}),h('small',{text:''})),
    h('input',{type:'range',min:'0',max:String(csat.fr.length-1),value:String(csat.fr.length-1),'aria-label':T('Ώρα εικόνας','Image time'),onchange:function(){ csatPlay(false); csat.auto=false; csat.all=true; csatShow(+this.value); csatPump(); },oninput:function(){ var ms=csat.fr[+this.value], d=new Date(ms); csat.bar.querySelector('b').textContent=B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }}),
    h('button',{type:'button',class:'rbx','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:function(){ cfg.cloudsat=false; saveCfg(); csatStop(); }}));
  document.body.append(csat.bar); csat.bar.querySelector('b').textContent='…'; csat.auto=true; csatShow(csat.fr.length-1); tlPing(); }
/* μετακίνηση χάρτη: νέα εικόνα μόνο αν βγήκες από την περιοχή της (ή έκανες ζουμ 2 επίπεδα μέσα)· η παλιά μένει μέχρι να έρθει η νέα */
function csatMoved(){ if(!cfg.cloudsat||!map||!csat.bar) return; clearTimeout(csat.T); csat.T=setTimeout(function(){ if(!csat.bar||!map) return; if(csatReg()!==csat.reg){ csatMake(); return; }
  var out=!csat.box||!csat.box.b.contains(map.getBounds()), zin=map.getZoom()-csat.z>=2; if(!out&&!zin) return;
  var was=csat.play, i=csat.want; csat.gen++; csatDrop(); csat.box=csatBox(); csat.z=map.getZoom(); clearTimeout(csat.P); csatShow(i); if(was) csatPump(); },900); }
/* ραντάρ, πρόγνωση βροχής, πρόγνωση νέφωσης και δορυφόρος έχουν την ίδια θέση μπάρας: όποιο ανάψει, σβήνει τα άλλα */
function barOnly(k){ ['rain','rainfc','cloudfc','cloudsat'].forEach(function(x){ if(x!==k) cfg[x]=false; }); if(k!=='rain') rainStop(); if(k!=='rainfc'&&k!=='cloudfc') drawRainFc(); if(k!=='cloudsat') csatStop(); }
function drawCloudSat(){ if(!cfg.cloudsat||!map){ csatStop(); return; } if(csat.ov&&csat.bar) return; csatMake(); }
/* 1.12.11: η πηγή ραντάρ αλλάζει όταν μετακινείς τον χάρτη μέσα ή έξω από την Κύπρο (πριν έμενε αυτή που διαλέχτηκε στο άνοιγμα) */
/* 1.14.118: όταν φεύγεις από την Κύπρο το ραντάρ κρύβεται (η ρύθμιση μένει)· όταν γυρνάς, ξαναφαίνεται */
var rainSrcT=0; function rainAuto(){ if(!tlRainW()||!map) return; clearTimeout(rainSrcT); rainSrcT=setTimeout(function(){ var inCy=inCyR(); if(inCy&&!rainL.length&&!(rainDom.stale&&Date.now()-rainDom.stale<600000)) drawRain(); else if(!inCy&&rainL.length) rainNone(T('Το ραντάρ βροχής υπάρχει μόνο για την Κύπρο. Αλλού: «Βροχή, καταιγίδες» (πρόγνωση).','Rain radar is available for Cyprus only. Elsewhere: “Rain, thunder” (forecast).')); },800); }
function drawRain(sw){ rainStop(sw===true); if(!tlRainW()||!map){ rainBarDrop(); return; }
  if(!inCyR()){ rainNone(T('Το ραντάρ βροχής υπάρχει μόνο για την Κύπρο. Αλλού: «Βροχή, καταιγίδες» (πρόγνωση).','Rain radar is available for Cyprus only. Elsewhere: “Rain, thunder” (forecast).')); return; }
  rainDom(true).catch(function(){ rainDom.stale=Date.now(); rainBarDrop(); rainNone(T('Το ραντάρ ΤΜ Κύπρου δεν έχει εικόνα τις τελευταίες 6 ώρες. Δες «Βροχή, καταιγίδες» (πρόγνωση).','The DoM Cyprus radar has no image in the last 6 hours. See “Rain, thunder” (forecast).')); }); }
/* ===== m-timeline (16/12/2026): ενιαία ταινία ώρας στον καθαρό χάρτη =====
   Βροχή: πίσω από το «τώρα» οι εικόνες του ραντάρ ΤΜ Κύπρου (ανά ~10′), μπροστά η πρόγνωση Open-Meteo ανά ώρα (3 μέρες).
   Σύννεφα: πίσω ο δορυφόρος EUMETSAT (ανά 10′, αλλού ανά 3 ώρες), μπροστά η πρόγνωση νέφωσης (ίδια κλήση με τη βροχή, κανένα νέο αίτημα).
   Οι κάτω μπάρες (ραντάρ/πρόγνωση/δορυφόρος) μένουν μόνο στον κλασικό χάρτη· εδώ την ώρα την ορίζει η πάνω κάρτα (wxtop.js) με B.tlShow. */
var tl={ms:null,obs:false};
function tlClean(){ return document.body.classList.contains('mapclean'); }
function tlRainW(){ return !!(cfg.rain||(tlClean()&&cfg.rainfc)); }
function tlPing(){ clearTimeout(tlPing.t); tlPing.t=setTimeout(function(){ try{ window.dispatchEvent(new Event('alkyon-tl')); }catch(e){} },40); }
function rfcHide(){ if(rfc.ov) rfc.ov.setOpacity(0); if(rfc.mk) rfc.mk.clearLayers(); rfcVeil(); }
B.tlExt=function(){ if(!map||!tlClean()) return null; var kind=(cfg.rain||cfg.rainfc)?'rain':(cfg.cloudsat||cfg.cloudfc)?'cloud':null; if(!kind) return null;
  var obs=[], src=null, D=rfc.data, cy=false; try{ cy=inCyR(); }catch(e){}
  if(kind==='rain'&&rainL.length&&rainFr.length){ obs=rainFr.map(function(f){ return f.time*1000; }); src='radar'; }
  if(kind==='cloud'&&csat.box&&csat.fr.length){ obs=csat.fr.filter(function(m,i){ return csat.st[i]!==3; }); src=csat.reg==='eu'?'sat':'sat3'; }
  return {kind:kind,obs:obs,src:src,fcT:D?D.t.slice():[],at:D?D.at:0,busy:!!rfc.busy||rfc.wait>Date.now()||(!D&&!!rfc.kind),cy:cy,
    st:{k:rfc.busy?'load':rfc.fail&&rfc.wait>Date.now()?rfc.fail:!D?'load':'',s:Math.max(0,Math.ceil((rfc.wait-Date.now())/1000))},gap:rfcGap(),old:D&&rfc.fail&&Date.now()-D.at>=45*60e3?D.at:0}; }; /* m-map-storm-edge: τι κάνει η φόρτωση (load / lim / err / off) και αν φαίνεται άγνωστο κομμάτι */
/* τιμές πρόγνωσης στο σημείο (σταυρός): βροχή mm/3ώρο (ίδια με το χρώμα του χάρτη), νέφωση %, κωδικός καιρού (καταιγίδα ≥ 95) */
B.tlAt=function(lat,lon){ var D=rfc.data; if(!D) return null; var o={t:D.t,p:[],k:[],c:[],n:[],r:!rfcRound(D,lat,lon)}, /* r = το πλέγμα δεν καλύπτει τα 40 km γύρω */ gy=(lat-D.s)/(D.n-D.s)*(RFN-1), gx=(lon-D.w)/(D.e-D.w)*(RFN-1), inn=gy>=0&&gx>=0&&gy<=RFN-1&&gx<=RFN-1, q=inn?Math.round(gy)*RFN+Math.round(gx):-1, j=Math.min(RFN-2,Math.floor(gy)), g=Math.min(RFN-2,Math.floor(gx)), Q=inn?[j*RFN+g,j*RFN+g+1,(j+1)*RFN+g,(j+1)*RFN+g+1]:[];
  /* «κοντά» = οι 4 γύρω κόμβοι και όσοι είναι ως 40 km (όχι «2 κόμβοι»: με ζουμ θα ήταν λίγα km, από μακριά πάνω από 100) */
  var NR=Q.slice(); if(inn) for(var y0=0;y0<RFN;y0++) for(var x0=0;x0<RFN;x0++) if(hav({lat:lat,lon:lon},{lat:D.s+(D.n-D.s)*y0/(RFN-1),lon:D.w+(D.e-D.w)*x0/(RFN-1)})<=40000) NR.push(y0*RFN+x0);
  for(var i=0;i<D.t.length;i++){ o.p.push(rfcAtA(D.p[i],lat,lon)); o.k.push(rfcAtA(D.k[i],lat,lon)); var un=false, ns=false; Q.forEach(function(x){ if(D.cu[i][x]) un=true; });
    for(var y=0;y<NR.length&&!ns;y++) if(D.c[i][NR[y]]>=95) ns=true;
    o.c.push(q<0||(un&&D.c[i][q]<95)?null:D.c[i][q]); o.n.push(ns); } return o; }; /* m-map-storm-edge: c null = καταιγίδα άγνωστη εδώ (έξω από το πλέγμα ή λείπει κωδικός γύρω)· n = κεραυνός κοντά */
B.tlShow=function(ms,obs){ if(!map) return; tl.ms=ms; tl.obs=!!obs; var x=B.tlExt(); if(!x) return;
  if(x.kind==='rain'&&rainL.length){ if(obs){ var j=0; rainFr.forEach(function(f,q){ if(f.time*1000<=ms+1000) j=q; }); rainShow(j); } else rainShow(rainI); }
  if(x.kind==='cloud'&&csat.box){ if(obs){ var k=csat.fr.indexOf(ms); csatShow(k<0?csat.fr.length-1:k); } if(csat.ov) csat.ov.setOpacity(csatOp()); }
  if(rfc.data&&rfc.kind){ var D=rfc.data; if(!obs&&ms>=D.t[0]&&ms<=D.t[D.t.length-1]+3600e3) rfcShow(rfcIdxOf(ms)); else rfcHide(); } else rfcVeil(); }; /* και χωρίς καθόλου δεδομένα: οι κουκκίδες ακολουθούν την ώρα (ραντάρ → πρόγνωση) */
B.tlCol={rain:function(v){ return rfcCol(v); },cloud:function(v){ return cldCol(v); }};
function drawOverlays(){ try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} /* ήρθαν ή άλλαξαν ζώνες → η ετικέτα του σταυρού ξανακρίνει */
  if(!map) return;
  Object.keys(ov).forEach(function(k){ if(ov[k]){ map.removeLayer(ov[k]); ov[k]=null; } });
  drawSat(); drawGibs(); drawRain(); drawRainFc(); drawCloudSat(); if(B.seaRep) B.seaRep.draw(map); /* 1.9.17 */
  if(damZ!==map){ damZ=map; map.on('zoomend',function(){ if(cfg.dams&&ov.dams&&damPut) damPut(); }); }
  /* 1.11.4: το επίπεδο EMODnet «Προστατευόμενες» αφαιρέθηκε */
  /* cyzones 1.14.265: η «Απαγόρευση» της Κύπρου είναι πάντα του Τμήματος Αλιείας (με τα 7 φράγματα)· το ΤΚΧ δίνει μόνο κείμενα διέλευσης στο φύλλο */
  if(cfg.zones&&(window.ZONES||window.ZONES_GR)){ ov.zones=L.layerGroup(); (window.ZONES||[]).forEach(function(z){ zonePoly(z,'cy').addTo(ov.zones); }); (window.ZONES_GR||[]).forEach(function(z){ zonePoly(z,'gr').addTo(ov.zones); }); ov.zones.addTo(map); }
  if(cfg.zones){ zwKey=''; drawWorldZones(); }
  if(cfg.zones&&window.GR_LOCAL&&B.grLocal) drawGrLocal(); /* 1.13.3: τοπικές απαγορεύσεις Λιμενικών Αρχών */
  damBar(); if(cfg.dams){ ov.dams=L.layerGroup().addTo(map); damPut=damDrawAll; damPut(); damTick();
    if(!LV) fetch('../dams_levels.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ if(!j||!j.dams) throw 0; LV=j; LVE=''; damRe(); }).catch(function(){ LVE='err'; damRe(); }); }
}
/* 1.13.3: Λιμενικές Αρχές (σήμα ⚓, πατάς για τους κανόνες) και οι περιοχές τους με συντεταγμένες */
/* 1.14.0: ενεργά SOS άλλων χρηστών (sosnear.js): κόκκινο σημάδι που πάλλεται· πάτημα → απόσταση και «Πήγαινε εκεί» */
var sosL=null;
/* r-sos: ο αριθμός έκτακτης ανάγκης της χώρας (όχι σταθερά 112) */
function SOSN(){ try{ if(B.sosNear&&B.sosNear.primary) return B.sosNear.primary(fixNow||B.lastPos()); }catch(e){} return '112'; }
function drawSos(){ if(!map||!B.sosNear) return; if(!sosL) sosL=L.layerGroup().addTo(map); sosL.clearLayers();
  B.sosNear.active().forEach(function(x){ var mins=Math.round((Date.now()-Date.parse(x.created_at||x.at))/60000);
    L.marker([x.lat,x.lon],{zIndexOffset:2000,keyboard:false,icon:L.divIcon({className:'mk sosmk',iconSize:null,html:'<i>SOS</i>'})}).addTo(sosL)
      .on('click',function(){ var f=fixNow||B.lastPos(), km=f?hav(f,{lat:x.lat,lon:x.lon})/1000:null;
        B.sheet({title:'🆘 SOS',body:h('div',{class:'bform sosh'},h('p',{class:'sosbig',text:(x.name||T('Ένας ψαράς','An angler'))+T(' ζήτησε βοήθεια πριν από ',' asked for help ')+(mins<1?T('λίγο',''):mins+'′')+(B.EN?' ago':'')+(km!=null?' · '+B.num(km/1.852,1)+T(' ν.μ. από σένα',' nm from you'):'')+'.'}),
          h('p',{class:'sub',text:T('Αν μπορείς με ασφάλεια, πήγαινε. Ειδοποίησε και το ','If you can do so safely, go. Also tell ')+SOSN()+T(' / VHF 16 με τη θέση.',' / VHF 16 the position.')}),
          h('button',{class:'btn pri full',type:'button',text:'➜ '+T('Πήγαινε εκεί','Go there'),onclick:function(){ B.closeSheet(); B.goTo(x.lat,x.lon,'SOS · '+(x.name||'')); }}),
          h('a',{class:'btn full',href:'tel:'+SOSN(),text:'📞 '+SOSN()}))}); }); }); }
function drawGrLocal(){ var G=window.GR_LOCAL; ov.grl=L.layerGroup();
  G.a.forEach(function(a){ L.marker(a.c,{icon:icon('grl','<b>⚓</b>'),title:T('Τοπικοί κανόνες: ','Local rules: ')+(EN?a.e:a.n)}).on('click',function(){ B.grLocal.sheet(a); }).addTo(ov.grl);
    (a.g||[]).forEach(function(g){ var on=B.grLocal.inWin(g.w), col=g.s===0?'#34c759':g.s===1?'#af52de':(g.w?'#ff9500':'#ff3b30'), st={color:col,weight:g.t==='line'?(g.s===0?7:3):1.6,dashArray:g.s===0?null:'6 5',opacity:on?.9:.45,fillColor:col,fillOpacity:on?.12:.04,bubblingMouseEvents:false};
      var ly=g.t==='circle'?L.circle(g.p[0],Object.assign({radius:g.m||100},st)):g.t==='line'?L.polyline(g.p,st):L.polygon(g.p,st);
      ly.on('click',function(){ B.sheet({title:B.grLocal.gn(g),body:h('div',null,h('p',{class:'p',text:B.grLocal.gd(g)}),g.w?h('p',{class:'tag '+(on?'poor':'good'),text:(on?T('Ισχύει τώρα · ','In force now · '):T('Δεν ισχύει τώρα · ','Not in force now · '))+g.w.map(function(x){ return x.split('-').reverse().join('/'); }).join('–')}):null,
        g.t==='line'&&g.m?h('p',{class:'sub',text:T('Η λωρίδα των '+g.m+' m γύρω από τη γραμμή είναι ενδεικτική.','The '+g.m+' m strip around the line is indicative.')}):null,
        g.osm?h('p',{class:'sub',text:T('Το περίγραμμα είναι από το OpenStreetMap (© συντελεστές OSM)· ο κανόνας από την απόφαση του Λιμενικού.','Outline from OpenStreetMap (© OSM contributors); the rule from the Coast Guard decision.')}):null,
        h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Όλοι οι κανόνες της περιοχής','All local rules'),onclick:function(){ B.grLocal.sheet(a); }})))}); }).addTo(ov.grl); }); });
  ov.grl.addTo(map); }
var damPut=null, damZ=0, damKey='', damTm=0, damShs=[], damBarEl=null;
/* ---------- m-dams-look (Dinos 27/12/2026 09:10 «Ναι», εκδοχή 4): φράγματα στον Χάρτη ----------
   Μπλε = νερό, ποτέ καλό / κακό. Η στάθμη δεν αλλάζει τον Δείκτη (Dinos 19/12). Κατάσταση και όροι πάντα από damOn / damSt / damLaw για τη μέρα που κοιτάς. */
var DIC={open:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#1E8449" stroke="#fff" stroke-width="1.6"/><path d="M4.8 8.3l2.2 2.2 4.2-4.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  shut:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#B42318" stroke="#fff" stroke-width="1.6"/><path d="M4.4 8h7.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',
  ask:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#F5C542" stroke="#0D2A36" stroke-width="1.4"/><path d="M6 6.3c0-2.6 4.1-2.5 4.1 0 0 1.5-2 1.6-2 3.1M8.1 11.6v.2" fill="none" stroke="#0D2A36" stroke-width="1.7" stroke-linecap="round"/></svg>'};
DIC.late=DIC.ask.replace(/<path.*?\/>/,'<path d="M8 4.4V8l2.4 1.6" fill="none" stroke="#0D2A36" stroke-width="1.7" stroke-linecap="round"/>');
var DWORD={late:T('Εκτός ωρών','Outside hours'),open:T('Ανοιχτό','Open'),shut:T('Κλειστό','Closed'),ask:T('Ρώτησε','Ask')};
function damLv(d){ if(LV&&LV.dams) for(var n in LV.dams) if(nrm(n)===nrm(d[0])) return LV.dams[n]; return null; }
function damNm(d){ return EN?d[1]:d[0]; }
function damKm(a,b){ return hav({lat:a[0],lon:a[1]},{lat:b[0],lon:b[1]})/1000; }
function damTank(lv){ return '<span class="dmt'+((damAge()==null||damAge()>10)?' old':'')+'"><i style="height:'+Math.max(0,Math.min(100,lv.pct)).toFixed(1)+'%"></i><b>'+Math.round(lv.pct)+'%</b></span>'; }
/* οι ώρες περνούν με ανοιχτό χάρτη: ξαναγράφεται μόνο όταν αλλάξει κάτι */
function damStale(){ return damToday()+DAMS.map(damNow).join(); }
function damTick(){ if(damTm) return; var f=function(){ if(document.hidden||!map||!cfg.dams||!ov.dams) return; if(damStale()!==damKey) damRe(); }; damTm=setInterval(f,30000); document.addEventListener('visibilitychange',f); window.addEventListener('alkyon-rotend',function(){ if(map&&cfg.dams&&ov.dams) damPut(); }); }
function damOff(f){ damShs=damShs.filter(function(x){ return x!==f; }); }
function damHide(){ return ls.get('alkyon-dam-open',false)===true; }
/* ό,τι δείχνει στάθμη ξαναγράφεται όταν έρθει (ή αποτύχει) το αρχείο */
function damRe(){ if(damPut) damPut(); damShs.slice().forEach(function(f){ f(); }); }
function damDrawAll(){ if(!cfg.dams||!ov.dams||!map){ damBar(); return; } ov.dams.clearLayers(); damBar();
  var far=map.getZoom()<10, hide=damHide(), RK={open:0,ask:1,shut:2}, box=[];
  var hit=function(x,y,w,q){ return box.some(function(o){ return Math.abs(o.x-x)<(o.w+w)/2&&Math.abs(o.y-y)<(o.h+q)/2; }); };
  damKey=damStale(); var an=-(B.mapRot?+B.mapRot(map)||0:0)*Math.PI/180, C0=map.getSize().divideBy(2), RP=function(p){ if(!an) return p; var x=p.x-C0.x, y=p.y-C0.y; return {x:C0.x+x*Math.cos(an)-y*Math.sin(an),y:C0.y+x*Math.sin(an)+y*Math.cos(an)}; }; /* πλαίσια στην οθόνη, όπως φαίνονται */ var A=DAMS.map(function(d){ return {d:d,on:damOn(d[4]),st:damNow(d),p:RP(map.latLngToContainerPoint([d[2],d[3]]))}; }).filter(function(o){ return !hide||o.on==='open'; }).sort(function(a,b){ return RK[a.on]-RK[b.on]; });
  /* από μακριά: σύμβολο· όσα ακουμπούν γίνονται ομάδα, πάτημα → πιο κοντά */
  if(far){ var G=[]; A.forEach(function(o){ var g=G.filter(function(q){ return Math.abs(q.p.x-o.p.x)<44&&Math.abs(q.p.y-o.p.y)<44; })[0]; if(g) g.a.push(o); else G.push({p:o.p,a:[o]}); });
    G.forEach(function(g){ if(g.a.length===1){ damMk(g.a[0],'<span class="dmx"><span class="dms">'+DIC[g.a[0].st]+'</span></span>'); return; }
      var n=g.a.filter(function(o){ return o.on==='open'; }).length, la=0, lo=0; g.a.forEach(function(o){ la+=o.d[2]/g.a.length; lo+=o.d[3]/g.a.length; });
      var t=g.a.length+T(' φράγματα, ',' reservoirs, ')+(n===1?T('1 ανοιχτό σήμερα','1 open today'):n+T(' ανοιχτά σήμερα',' open today'))+T('. Πάτα για πιο κοντά.','. Tap to zoom in.');
      damAdd([la,lo],'<span class="dmx">'+(n?'<span class="dmg'+(g.a.some(function(o){ return o.st==='open'; })?'':' late')+'">'+n+'</span>':'<span class="dms">'+DIC[g.a[0].st]+'</span>')+'</span>',t,'dgrp',function(){ map.fitBounds(L.latLngBounds(g.a.map(function(o){ return [o.d[2],o.d[3]]; })).pad(.6),{maxZoom:12}); }); }); return; }
  /* από κοντά: δεξαμενή ή «Κλειστό»· αν πέφτει πάνω σε άλλο, μόνο το σύμβολο. Όνομα κάτω, αλλιώς πάνω, αλλιώς καθόλου (το λέει το πάτημα). */
  A.forEach(function(o){ var lv=damLv(o.d), tk=o.on==='open'&&lv, w=tk?54:o.st==='late'?116:84, q=tk?36:30; o.sm=hit(o.p.x,o.p.y,w,q); if(o.sm){ w=24; q=24; box.forEach(function(k){ if(Math.abs(k.x-o.p.x)<(k.w+w)/2&&Math.abs(k.y-o.p.y)<(k.h+q)/2){ k.o.sm=true; k.o.w=k.o.q=k.w=k.h=24; } }); /* και ο διπλανός μικραίνει, αλλιώς σκεπάζει το σύμβολο */ } o.w=w; o.q=q; o.tk=tk; o.lv=lv; box.push({x:o.p.x,y:o.p.y,w:w,h:q,o:o}); });
  A.forEach(function(o){ var lv=o.lv, tk=o.tk;
    o.html=o.sm?'<span class="dms">'+DIC[o.st]+'</span>':tk?damTank(lv)+'<span class="dmk">'+DIC[o.st]+'</span>':'<span class="dmp">'+DIC[o.st]+'<b>'+DWORD[o.st]+'</b></span>'; });
  A.forEach(function(o){ var nm=damNm(o.d), w=nm.length*7.6+14, c='', dy=o.q/2+12; if(!hit(o.p.x,o.p.y+dy,w,20)){ c='dn'; box.push({x:o.p.x,y:o.p.y+dy,w:w,h:20}); } else if(!hit(o.p.x,o.p.y-dy,w,20)){ c='up'; box.push({x:o.p.x,y:o.p.y-dy,w:w,h:20}); }
    damMk(o,'<span class="dmx">'+o.html+(c?'<i class="dmn '+c+'">'+esc(nm)+'</i>':'')+'</span>'); }); }
function damAdd(ll,html,t,cls,fn){ var m=L.marker(ll,{icon:icon('dam '+cls,html),title:t}).on('click',fn).addTo(ov.dams), e=m.getElement&&m.getElement(); if(e){ e.setAttribute('aria-label',t); e.addEventListener('keydown',function(v){ if(v.key==='Enter'||v.key===' '){ v.preventDefault(); fn(); } }); } return e; }
function damMk(o,html){ var d=o.d, lv=damLv(d), e=damAdd([d[2],d[3]],html,damNm(d),o.on,function(){ damSheet(d); });
  if(e) e.setAttribute('aria-label',damNm(d)+', '+(o.on==='open'?(o.st==='late'?T('Ανοιχτό σήμερα, τώρα εκτός ωρών','Open today, outside hours now'):DWORD.open):o.on==='shut'?T('Κλειστό για ψάρεμα','Closed to fishing'):T('Άγνωστο αν είναι ανοιχτό','Not known if open'))+(o.on==='open'?', '+(lv?Math.round(lv.pct)+T('% γεμάτο','% full'):T('χωρίς στάθμη','no level')):'')); }
/* δύο κουμπιά πάνω στον χάρτη, μόνο με ανοιχτά τα Φράγματα· μπαίνουν κάτω από ό,τι υπάρχει πάνω */
function damBar(){ if(!root||!cfg.dams){ if(damBarEl) damBarEl.hidden=true; return; }
  if(!damBarEl){ var hb=h('button',{type:'button',class:'dbtn dopen',onclick:function(){ ls.set('alkyon-dam-open',!damHide()); damRe(); }},h('span',{text:T('Ανοιχτά σήμερα','Open today')})), lb=h('button',{type:'button',class:'dbtn dlist',text:T('Φράγματα ›','Reservoirs ›'),onclick:function(){ damList(); }});
    damBarEl=h('div',{class:'dambar'},hb,lb,h('div',{class:'dleg','aria-hidden':'true',html:'<span>'+DIC.open+DWORD.open+'</span><span>'+DIC.late+DWORD.late+'</span><span>'+DIC.shut+DWORD.shut+'</span><span>'+DIC.ask+DWORD.ask+'</span><span><i>2</i>'+T('πόσα ανοιχτά σήμερα','how many open today')+'</span>'}));
    window.addEventListener('resize',damBarPos); ['alkyon-wxchange','alkyon-windstop'].forEach(function(e){ window.addEventListener(e,function(){ setTimeout(damBarPos,200); setTimeout(damBarPos,900); }); }); }
  if(damBarEl.parentNode!==root) root.append(damBarEl); damBarEl.hidden=false; damBarEl.classList.toggle('far',!!map&&map.getZoom()<10); damBarEl.classList.toggle('late',!DAMS.some(function(d){ return damNow(d)==='open'; })); damBarEl.firstChild.setAttribute('aria-pressed',String(damHide())); damBarPos(); setTimeout(damBarPos,600); if(!damBarEl._mo&&window.MutationObserver){ damBarEl._mo=new MutationObserver(function(){ clearTimeout(damBarEl._t); damBarEl._t=setTimeout(damBarPos,250); }); damBarEl._mo.observe(document.body,{attributes:true,attributeFilter:['class']}); } } /* έξοδος, lefty, ανοιχτή κάρτα καιρού = κλάσεις στο body */
function damBarPos(){ if(!damBarEl||damBarEl.hidden||!damBarEl.isConnected) return; var W=innerWidth, y=0, x=12;
  [].forEach.call(document.querySelectorAll('.wxtop,.mchips,.dtbar'),function(e){ var r=e.getBoundingClientRect(); if(r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&r.top<innerHeight*.3) y=Math.max(y,r.bottom); });
  var st=damBarEl.style; st.top=(y?Math.round(y+8)+'px':''); st.setProperty('--dbx','12px');
  /* κουμπιά στα αριστερά (MOB, ⚓, «Έπιασα ψάρι», «Κουμπιά αριστερά»): δίπλα τους, ποτέ πάνω ή κάτω από αυτά· δύο φορές, γιατί το υπόμνημα διπλώνει */
  for(var n=0;n<2;n++){ var t=damBarEl.getBoundingClientRect(); [].forEach.call(document.querySelectorAll('.seabar button,.mobbtn,.gpsb,.mclay,.mo-btn,.fishbtns button,.mapbar>.bellb.has'),function(b){ var r=b.getBoundingClientRect(); if(r.width&&getComputedStyle(b).visibility!=='hidden'&&r.left<W/3&&r.top<t.bottom&&r.bottom>t.top) x=Math.max(x,r.right+8); }); st.setProperty('--dbx',Math.round(x)+'px'); } }
/* λίστα κατά απόσταση από τον σταυρό */
function damList(){ var only=true, fb=h('button',{type:'button',class:'dbtn dopen in',onclick:function(){ only=!only; draw(); }},h('span',{text:T('Ανοιχτά σήμερα','Open today')})), rs=h('div'), bd=h('div',{class:'damsh'},fb,rs), c=crossLLNow()||{lat:35,lng:33}, at=[c.lat,c.lng];
  var draw=function(){ var A=DAMS.map(function(d){ return {d:d,on:damOn(d[4]),st:damNow(d),lv:damLv(d),x:damNext(d,0),km:damKm(at,[d[2],d[3]])}; }).filter(function(o){ return !only||o.on==='open'; }).sort(function(a,b){ return a.km-b.km; });
    var ae=document.activeElement, fk=ae&&rs.contains(ae)?ae.getAttribute('data-fk'):''; fb.setAttribute('aria-pressed',String(only)); rs.replaceChildren(
      h('p',{class:'dms1',text:T('Απόσταση σε ευθεία από τον σταυρό του χάρτη.','Straight-line distance from the map crosshair.')}),
      h('div',{class:'damrows'},A.map(function(o){ var s=o.on==='shut'?T('Κλειστό για ψάρεμα','Closed to fishing'):o.on==='ask'?T('Άγνωστο αν είναι ανοιχτό','Not known if open'):(o.st==='open'?T('Ανοιχτό τώρα','Open now'):o.x&&!o.x[0]?T('Εκτός ωρών, ανοίγει στις ','Outside hours, opens at ')+B.damHM(o.x[1]):(o.x&&o.x[0]===1?T('Εκτός ωρών, ανοίγει αύριο ','Outside hours, opens tomorrow ')+B.damHM(o.x[1]):damOn(o.d[4],damDay(damToday(),1))==='shut'?T('Εκτός ωρών, κλειστό από 1/1 έως και 30/6','Outside hours, closed from 1 Jan to 30 June inclusive'):T('Εκτός ωρών','Outside hours')))+(o.d[4]==='cr'||o.d[4]==='seasonal'?T(', όλα τα ψάρια πίσω',', every fish goes back'):DAMACC[o.d[0]]?T(', έλεγξε πρόσβαση',', check access'):'')+(o.on==='open'&&!o.lv&&LV?T(', χωρίς στοιχεία στάθμης',', no level data'):'')+(o.on==='open'&&DAMZN[o.d[0]]?T(', όχι κοντά στο φράγμα',', not near the dam wall'):'');
        return h('button',{type:'button',class:'damrow','data-fk':o.d[1],'aria-label':damNm(o.d)+', '+s+(o.on==='open'&&o.lv?', '+Math.round(o.lv.pct)+T('% γεμάτο','% full'):'')+', '+Math.round(o.km)+' km',onclick:function(){ damSheet(o.d); }},h('span',{class:'dmx in',html:o.on==='open'&&o.lv?damTank(o.lv):'<span class="dms">'+DIC[o.st]+'</span>'}),h('span',{class:'dmw'},h('b',{text:damNm(o.d)}),h('small',{text:s})),h('span',{class:'dkm',text:Math.round(o.km)+' km'})); })),
      h('p',{class:'foot',text:LV?T('Στάθμη ','Level ')+(damDt()?damDM(LV.date,1):T('χωρίς ημερομηνία','undated'))+T(', Τμήμα Αναπτύξεως Υδάτων.',', Water Development Department.'):LVE?T('Η στάθμη δεν φορτώθηκε.','The level did not load.'):T('Η στάθμη φορτώνει…','Loading levels…')})); if(fk){ var fe=rs.querySelector('[data-fk="'+fk+'"]'); if(fe) fe.focus({preventScroll:true}); } };
  damShs.push(draw); draw(); B.sheet({title:T('Φράγματα','Reservoirs'),body:bd,cls:'damsheet',onclose:function(){ damOff(draw); }}); }
/* καιρός στις ώρες ψαρέματος της μέρας, από την ίδια πρόγνωση με τη σελίδα Πρόγνωση */
var damFc={};
function damWx(d,cb){ var k=d[1], c=damFc[k]; if(c&&(c.busy||(c.fc&&Date.now()-c.t<25*60000))){ if(c.busy) c.cb=cb; return; }
  if(c&&c.err&&Date.now()-c.t<60000) return; /* αποτυχία: ξανά το πολύ μία φορά το λεπτό (η επανασχεδίαση ζητούσε αμέσως νέο, χωρίς τέλος) */
  if(!window.PF||!PF.getForecast||navigator.onLine===false){ if(!c||!c.fc) damFc[k]={err:1,t:Date.now()}; return; }
  c=damFc[k]={busy:1,cb:cb}; var end=function(fc){ damFc[k]=fc&&fc.days&&fc.days.length?{fc:fc,t:Date.now()}:{err:1,t:Date.now()}; if(c.cb) c.cb(); }; PF.getForecast(d[2],d[3],undefined,{days:7}).then(end,function(){ end(null); }); }
function damWxTxt(d,day,w){ var c=damFc[d[1]]; if(Date.now()>w.b) return T('οι ώρες για σήμερα πέρασαν','today’s hours are over'); if(!c||c.busy) return c?T('φορτώνει…','loading…'):''; if(!c.fc) return T('δεν φορτώθηκε','did not load');
  var q=(c.fc.days||[]).filter(function(x){ return x.date===day; })[0], tz=isFinite(+c.fc.tz)?+c.fc.tz:120, now=Date.now(), hs=q?(q.hours||[]).filter(function(z){ var m=Date.parse(z.t.slice(0,13)+':00:00Z')-tz*60000; return m+36e5>w.a&&m<w.b&&m+36e5>now; }):[]; if(!hs.length) return T('χωρίς πρόγνωση','no forecast');
  var mx=function(f){ var v=hs.map(function(z){ return z[f]; }).filter(function(v){ return v!=null&&isFinite(v); }); return v.length?Math.max.apply(null,v):null; }, U=window.AlkyonUnits, W=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; }, te=mx('temp'), g=mx('gust'), wi=mx('wind'), cd=mx('code'), mm=0, cs=hs.map(function(z){ if(z.mm>0) mm+=z.mm; return z.code; }).filter(function(v){ return v!=null; }).sort(function(a,b){ return a-b; }), md=cs[cs.length>>1];
  return [cd==null?null:cd>=95?T('⚡ πιθανή καταιγίδα','⚡ possible thunderstorm'):mm>=1?T('βροχή','rain'):mm>0||cd>=51?T('ψιλόβροχο','light rain'):md>=45?T('ομίχλη','fog'):md===3?T('συννεφιά','cloudy'):md===2?T('λίγα σύννεφα','some cloud'):T('καθαρός','clear'),te!=null?T('ως ','up to ')+(U&&U.temp?U.temp(te):Math.round(te)+'°'):null,g!=null?T('ριπές ως ','gusts to ')+W(g):wi!=null?T('άνεμος ως ','wind to ')+W(wi):null].filter(Boolean).join(', '); }
/* ψάρια του χρήστη από το Ημερολόγιο: τύπος «Λίμνη», ως 2,5 km και πιο κοντά σε αυτό το φράγμα (η Πόμος και ο Μαυροκόλυμπος είναι δίπλα στη θάλασσα) */
function damMine(d){ var A=[]; try{ A=S().raw('bites').filter(function(b){ if(b.deleted||b.miss||B.pest(b)||b.prof!=='lake'||typeof b.lat!=='number'||typeof b.lon!=='number') return false; var k=damKm([b.lat,b.lon],[d[2],d[3]]); return k<=2.5&&!DAMS.some(function(o){ return o!==d&&damKm([b.lat,b.lon],[o[2],o[3]])<k; }); }); }catch(e){}
  if(!A.length) return T('κανένα ακόμη','none yet'); var n=0, l=''; A.forEach(function(b){ n+=Math.max(1,+b.count||1); if(b.date&&b.date>l) l=b.date; }); return n+(l?T(', τελευταίο ',', last ')+damDM(l,l.slice(0,4)!==B.damRules().day.slice(0,4)):''); }
var DWD=EN?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'], DMO=EN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μαρ','Απρ','Μαΐ','Ιουν','Ιουλ','Αυγ','Σεπ','Οκτ','Νοε','Δεκ'];
function damWd(day){ return DWD[new Date(day+'T12:00:00Z').getUTCDay()]; }
function damHead(d,day,i){ /* κατάσταση της μέρας: [on, τίτλος, γραμμή, εκτός ωρών τώρα;] */
  var k=d[4], on=damOn(k,day), ms=Date.parse(day+'T10:00:00Z'), w=B.damHours(d[2],d[3],ms), hm=B.damHM, now=Date.now(), dl=damWd(day)+' '+damDM(day);
  if(on==='shut') return [on,k==='seasonal'?T('Κλειστό έως και 30/6','Closed until 30 June inclusive'):T('Κλειστό για ψάρεμα','Closed to fishing')]; if(on==='ask'||!w) return ['ask',T('Άγνωστο αν είναι ανοιχτό','Not known if open')];
  if(i) return [on,T('Ανοιχτό ','Open ')+dl+', '+hm(w.a)+'–'+hm(w.b),'']; if(now<w.a) return [on,T('Εκτός ωρών, ανοίγει στις ','Outside hours, opens at ')+hm(w.a),T('Σήμερα ','Today ')+hm(w.a)+'–'+hm(w.b),1];
  if(now>w.b){ var t=damDay(day,1), o2=damOn(k,t), w2=B.damHours(d[2],d[3],Date.parse(t+'T10:00:00Z')); return [on,T('Εκτός ωρών, έκλεισε στις ','Outside hours, closed at ')+hm(w.b),o2==='open'&&w2?T('Αύριο ','Tomorrow ')+hm(w2.a)+'–'+hm(w2.b):'',1]; }
  var m=Math.floor((w.b-now)/60000), H=Math.floor(m/60), M=B.pad(m%60); return [on,T('Ανοιχτό τώρα, ως ','Open now, until ')+hm(w.b),T('Σήμερα ','Today ')+hm(w.a)+'–'+hm(w.b)+', '+(H?(H===1?T('μένει 1 ώρα ','1 h '):T('μένουν '+H+' ώρες ',H+' h '))+M+T('′',' min left'):T('μένουν '+m+'′',m+' min left'))]; }
function damSheet(d,i0){ var i=i0||0, open=false, live=h('div',{class:'vh',role:'status'}), bd=h('div',{class:'damsh'}), sh=null, tm=0, d0=B.damRules().day, stEl=null, k=d[4], back=k==='cr'||k==='seasonal';
  var stat=function(){ var day=damDay(d0,i), H=damHead(d,day,i), on=H[0], st=damSt(k,day), R=B.damRules(day), soon='';
    if(k==='seasonal'&&on==='open'){ for(var n=1;n<=7;n++){ var q=damOn(k,damDay(day,n)); if(q==='open') continue; soon=q==='ask'?T('Από 1/1 δεν ξέρουμε αν είναι ανοιχτό. Το '+R.y+' ήταν κλειστό 1/1–30/6.','From 1 Jan we do not know if it is open. In '+R.y+' it was closed 1 Jan–30 Jun.'):(n===1?T('Τελευταία μέρα. ','Last day. '):'')+T('Κλειστό από 1/1 έως και 30/6','Closed from 1 Jan to 30 June inclusive'); break; } }
    return h('div',{class:'tag dmst '+(on==='shut'?'poor':on==='ask'||H[3]?'fair':'good')},h('span',{class:'dms',html:on==='open'&&H[3]?DIC.late:DIC[on]}),h('div',null,h('b',{class:'dmh',text:H[1]}),
      on==='open'?h('p',{class:'dm2 damhint',text:(H[2]?H[2]+'. ':'')+T('Από 1 ώρα πριν την ανατολή ως 1 ώρα μετά τη δύση.','From 1 hour before sunrise to 1 hour after sunset.')}):null,soon?h('p',{class:'dmwr',text:'! '+soon}):null,on==='open'&&back?h('p',{class:'dmwr ink',text:T('Επιστρέφονται όλα τα ψάρια, ζωντανά','Return every fish, alive')}):null,
      on==='open'&&DAMACC[d[0]]?h('p',{class:'dmwr',text:T('Δεν έχουμε επιβεβαιώσει τη θέση και τον δρόμο ως την όχθη. Ρώτησε το Τμήμα Αλιείας πριν ξεκινήσεις.','We have not confirmed the location or the road to the shore. Ask the Department of Fisheries before you go.')}):null,
      on==='open'&&DAMZN[d[0]]?h('div',{class:'dmwr'},T('Απαγορεύεται το ψάρεμα στο τμήμα κοντά στο φράγμα.','No fishing in the section near the dam wall.')+(DAMIN[d[0]]?T(' Οι οδηγίες καταλήγουν εκεί: μην ψαρέψεις σε εκείνο το σημείο.',' Directions end there: do not fish at that spot.'):''),h('button',{type:'button',class:'dmzn','data-fk':'z',text:T('Δες το στον χάρτη ›','See it on the map ›'),onclick:function(){ AK.closeSheet(); damZone(d); }})):null,
      h('p',{class:'dms1',text:R.ask&&on==='shut'?T('Κλειστό στον κατάλογο του '+R.y+'. Δεν έχουμε ακόμη τους όρους του '+R.ask+'. Ρώτησε το Τμήμα Αλιείας.','Closed in the '+R.y+' list. We do not have the '+R.ask+' terms yet. Ask the Department of Fisheries.'):R.ask?damLaw(k,day)[0]:on==='ask'?T('Δεν είναι στον κατάλογο με τα ανοιχτά ή τα κλειστά. Μην ψαρέψεις αν δεν σου επιβεβαιώσει το Τμήμα Αλιείας ότι είναι ανοιχτό.','Not on the open or the closed list. Do not fish unless the Department of Fisheries confirms it is open.'):T('Κατάλογος Τμήματος Αλιείας '+R.y+'.','Department of Fisheries list '+R.y+'.')+(on==='open'?T(' Θέλει άδεια υδατοφρακτών. Έλεγξε πριν πας.',' Needs a reservoir licence. Check before you go.'):'')}))); };
  var draw=function(){ var day=damDay(d0,i), on=damOn(k,day), lv=damLv(d), R=B.damRules(day), w=B.damHours(d[2],d[3],Date.parse(day+'T10:00:00Z')), kids=[], ft=document.activeElement&&bd.contains(document.activeElement)?document.activeElement.getAttribute('data-fk'):'';
    if(k!=='closed'&&k!=='check'){ var dys=[]; for(var n=0;n<7;n++) (function(n){ var dd=damDay(d0,n), s=damOn(k,dd); dys.push(h('button',{type:'button','data-fk':'d'+n,class:s==='shut'?'off':'','aria-pressed':String(n===i),'aria-label':(n?damWd(dd):T('Σήμερα','Today'))+' '+damDM(dd)+', '+DWORD[s],onclick:function(){ i=n; draw(); live.textContent=dd.length?damWd(dd)+' '+damDM(dd)+': '+damHead(d,dd,n)[1]:''; }},h('span',{text:n?damWd(dd):T('Σήμ','Tod')}),h('b',{text:+dd.slice(8)===1||(n&&dd.slice(5,7)!==d0.slice(5,7))?damDM(dd):String(+dd.slice(8))}))); })(n); kids.push(h('div',{class:'damdays',role:'group','aria-label':T('Μέρα','Day')},dys)); }
    stEl=stat(); kids.push(stEl);
    if(on==='open'){ damWx(d,function(){ if(bd.isConnected) draw(); }); kids.push(h('div',{class:'damcard rows2'},h('div',null,h('b',{text:T('Καιρός','Weather')}),h('span',{text:damWxTxt(d,day,w)})),h('div',null,h('b',{text:T('Τα ψάρια σου εδώ','Your catches here')}),h('span',{text:damMine(d)})))); }
    kids.push(damLevel(d,lv,i,on==='open'));
    if(on==='open'){ var L1=damLaw(k,day); kids.push(h('div',{class:'damcard'},h('p',{class:'damlaw',text:L1[0]}),h('details',{open:open,ontoggle:function(){ open=this.open; }},h('summary',{'data-fk':'r',text:back||L1.length<2?T('Είδη εδώ','Species here'):T('Είδη, τι κρατάς, τι αφήνεις','Species, what you keep, what goes back')}),DAMSP[d[0]]?h('p',null,h('b',{text:T('Είδη: ','Species: ')}),EN?DAMSP[d[0]].split('|')[1].replace(/\bbass\b/i,function(x){ return x[0]==='B'?'Black bass':'black bass'; }):DAMSP[d[0]].split('|')[0].replace(/λαυράκι/i,'$& (black bass)')):null,L1.slice(1).map(function(x){ return h('p',{class:'damlaw',text:x}); })))); }
    kids.push(h('p',{class:'foot',text:(lv?T('Στάθμη: Τμήμα Αναπτύξεως Υδάτων. Δείχνει πόσο νερό έχει, όχι βάθος, και δεν αλλάζει τον Δείκτη. ','Level: Water Development Department. It shows how much water there is, not depth, and does not change the Index. '):'')+T('Η κατάσταση ανοιχτό/κλειστό αλλάζει· επιβεβαίωσε στο Τμήμα Αλιείας.','Open/closed status changes; confirm with the Department of Fisheries.')+(on==='open'?T(' Οι οδηγίες πάνε στο φράγμα, όχι σε σημείο ψαρέματος.',' Directions lead to the dam, not to a fishing spot.'):'')}),h('a',{class:'dmlk',href:'https://www.gov.cy/moa-dfmr/documents/oroi-erasitechnikon-adeion-alieias-ydatofraktes/',target:'_blank',rel:'noopener',text:T('Όροι και κατάλογος, Τμήμα Αλιείας ›','Terms and list, Department of Fisheries ›')}));
    var ac=h('div',{class:'damacts'}); if(on==='open') ac.append(h('button',{class:'btn pri',type:'button','data-fk':'f',text:T('Πρόγνωση εδώ','Forecast here'),onclick:function(){ fcHere(damNm(d),d[2],d[3]); }}),h('a',{class:'btn','data-fk':'g',href:'https://www.google.com/maps/dir/?api=1&destination='+d[2]+','+d[3],target:'_blank',rel:'noopener',text:T('Οδηγίες','Directions')}));
    else { var N=DAMS.map(function(o){ var x=o===d||DAMACC[o[0]]?null:damNext(o,i); return x&&[x[0],damKm([d[2],d[3]],[o[2],o[3]]),o,x]; }).filter(Boolean).sort(function(a,b){ return a[0]-b[0]||a[1]-b[1]; })[0];
      if(N){ var nx=N[3], nm=damNm(N[2])+', '+Math.round(N[1])+'\u00a0km'; ac.append(h('button',{class:'btn pri',type:'button','data-fk':'n',text:nx[3]?T('Κοντινό ανοιχτό: ','Nearest open: ')+nm:T('Κοντινό: ','Nearest: ')+nm+T(', ανοίγει ',', opens ')+(nx[0]===0?T('σήμερα','today'):nx[0]===1?T('αύριο','tomorrow'):damWd(damDay(d0,nx[0]))+' '+damDM(damDay(d0,nx[0])))+' '+B.damHM(nx[1]),onclick:function(){ damSheet(N[2],nx[0]); }})); } }
    if(ac.firstChild) kids.push(ac); bd.replaceChildren.apply(bd,kids); if(ft){ var f=bd.querySelector('[data-fk="'+ft+'"]'); if(f) try{ f.focus({preventScroll:true}); }catch(e){} } };
  draw(); damShs.push(draw); sh=B.sheet({title:damNm(d),body:h('div',null,live,bd),cls:'damsheet',onclose:function(){ clearInterval(tm); damOff(draw); }});
  /* ζωντανά: τα λεπτά κάθε 20″· αν άλλαξε η μέρα, όλη η κάρτα και ο χάρτης */
  tm=setInterval(function(){ if(!bd.isConnected){ clearInterval(tm); return; } var t=B.damRules().day; if(t!==d0){ d0=t; i=0; draw(); if(damPut) damPut(); return; } if(!i&&stEl){ var n=stat(); if(n.textContent!==stEl.textContent){ var fz=stEl.contains(document.activeElement); stEl.replaceWith(n); stEl=n; if(fz){ var z=n.querySelector('.dmzn'); if(z) z.focus({preventScroll:true}); } } } },20000); }
function damLevel(d,lv,i,chart){ if(!lv) return h('div',{class:'damcard nolv'},h('span',{class:'dmx in',html:'<span class="dmt none"><b>–</b></span>'}),h('p',{text:LV?T('Δεν ξέρουμε πόσο νερό έχει. Το Τμήμα Αναπτύξεως Υδάτων δεν δημοσιεύει στάθμη για αυτό.','We do not know how much water there is. The Water Development Department does not publish a level for it.'):LVE?T('Η στάθμη δεν φορτώθηκε. Έλεγξε τη σύνδεση και άνοιξε ξανά τον χάρτη.','The level did not load. Check your connection and reopen the map.'):T('Η στάθμη φορτώνει…','Loading the level…')}));
  var ag=damAge(), old=ag==null||ag>10, y=ag==null?T('χωρίς ημερομηνία','undated'):damDM(LV.date,LV.date.slice(0,4)!==B.damRules().day.slice(0,4)||old||i>0), p=Math.round(lv.pct), out=[], c7='';
  if(!old&&typeof lv.d7==='number'){ var a=Math.round(lv.pct-lv.d7), n=Math.round((Date.parse(LV.date)-Date.parse(lv.d7f))/864e5); c7=lv.d7>=2?'▲ '+T('Ανέβηκε από '+a+'% σε '+p+'% σε '+n+' μέρες','Up from '+a+'% to '+p+'% in '+n+' days'):lv.d7<=-2?'▼ '+T('Έπεσε από '+a+'% σε '+p+'% σε '+n+' μέρες','Down from '+a+'% to '+p+'% in '+n+' days'):T('Σχεδόν ίδια στάθμη','Almost the same level'); c7+=' ('+damDM(lv.d7f)+'–'+damDM(LV.date)+')'; }
  out.push(h('div',{class:'lvtop'},h('span',{class:'dmx in',html:damTank(lv).replace(/<b>.*<\/b>/,'')}),h('div',{class:'lvn'},h('p',null,h('b',{text:p+'%'}),T(' γεμάτο',' full')),h('small',{class:old?'old':'',text:(i?T('Τελευταία μέτρηση ','Last measured '):old?T('Παλιά μέτρηση ','Old measurement '):T('Μέτρηση ','Measured '))+y})),lv.lyPct!=null&&!old?h('div',{class:'lvl'},h('p',{text:Math.round(lv.lyPct)+'%'}),h('small',{text:T('πέρσι, ','last year, ')+damDM((+LV.date.slice(0,4)-1)+LV.date.slice(4),1)})):null));
  if(c7) out.push(h('p',{class:'lv7',text:c7}));
  if(chart&&ag!=null&&Array.isArray(lv.yr)){ var V=lv.yr.concat([lv.pct]), n0=V.findIndex(function(v){ return v!=null; }), X=function(q){ return 4+q*(318/12); }, Y=function(v){ return 54-48*Math.min(100,v)/100; }, seg='', gap='', pr=null; V.forEach(function(v,q){ if(v==null) return; var pt=X(q).toFixed(1)+' '+Y(v).toFixed(1); if(pr){ if(q-pr[0]===1) seg+='M'+pr[1]+'L'+pt; else gap+='M'+pr[1]+'L'+pt; } pr=[q,pt]; });
    if(n0<11){ var m0=new Date(Date.UTC(+LV.date.slice(0,4),+LV.date.slice(5,7)-1-12+n0,1)), ml=DMO[m0.getUTCMonth()]+' '+m0.getUTCFullYear(), me=+LV.date.slice(8)+' '+DMO[+LV.date.slice(5,7)-1];
      out.push(h('div',{class:'lvch',html:'<div class="ax"><span>100%</span><span>0%</span></div><svg role="img" aria-label="'+T('Πληρότητα στο τέλος κάθε μήνα, ','Fullness at the end of each month, ')+ml+' '+Math.round(V[n0])+'%, '+me+' '+p+'%, '+T('από ','lowest ')+Math.round(Math.min.apply(null,V.filter(function(v){ return v!=null; })))+T('% ως ','%, highest ')+Math.round(Math.max.apply(null,V))+'%" viewBox="0 0 326 58" preserveAspectRatio="none"><path class="g" d="M4 6h318M4 54h318"/><path class="gp" d="'+gap+'"/><path class="ln" d="'+seg+'"/></svg>'}),h('div',{class:'lvx'},h('span',{text:T('τέλος ','end of ')+ml}),h('span',{text:me}))); } }
  return h('div',{class:'damcard'},out); }
/* ---------- βάθη: ίδιες καταστάσεις με την κλασική (alkyon-depth 0 κλειστά / 1 χρώματα / 2 γραμμές, alkyon-dl πυκνότητα) ---------- */
var depthC=null, depthK=null, depthG=null;
/* worldwide (1.14.118, audit §2.6): έξω από τις ευρωπαϊκές θάλασσες (όπου το EMODnet είναι κενό) τα χρώματα βάθους από το GEBCO (παγκόσμιο, ~450 m,
   χαμηλότερη ανάλυση). Μόνο όταν το κέντρο του χάρτη είναι εκτός EMODnet· στην Ευρώπη δεν αλλάζει τίποτα. */
function depthGeb(){ if(!map) return; try{ var c=map.getCenter(), want=dmode()===1&&B.inEmod&&!B.inEmod(c.lat,c.lng);
  if(want&&!depthG) depthG=L.tileLayer.wms('https://wms.gebco.net/mapserv',{layers:'GEBCO_LATEST_2',format:'image/png',transparent:true,opacity:.45,version:'1.3.0',maxZoom:19,attribution:T('GEBCO (χαμηλότερη ανάλυση)','GEBCO (lower resolution)')});
  if(want&&!map.hasLayer(depthG)) depthG.addTo(map); else if(!want&&depthG&&map.hasLayer(depthG)) map.removeLayer(depthG);
  if(!depthGeb._on){ depthGeb._on=1; map.on('moveend',depthGeb); } }catch(e){} }
function dmode(){ var v=+ls.get('alkyon-depth',0)||0; return v>=0&&v<=2?v:0; }
function applyDepth(){
  if(!map) return; var WM='https://ows.emodnet-bathymetry.eu/wms';
  /* 1.14.115 (Dinos 1/12: «γιατί αργεί να φορτώσει»): τα χρώματα βάθους από τα έτοιμα πλακίδια WMTS της EMODnet (ίδιο στυλ, ~0,2 s ανά πλακίδιο
     και μνήμη 10 ετών), όχι από το WMS που ζωγραφίζει κάθε πλακίδιο επί τόπου (1–3 s, γέμιζε τετράγωνο-τετράγωνο). Πάνω από το ζουμ 12 μεγαλώνει το 12
     (το πλέγμα είναι ~115 m). Αν ένα πλακίδιο αποτύχει, το ίδιο κομμάτι από το WMS. Οι γραμμές μένουν WMS (δεν υπάρχουν σε WMTS), σε πλακίδια 512 = ¼ των αιτημάτων. */
  if(!depthC){ depthC=L.tileLayer('https://tiles.emodnet-bathymetry.eu/latest/mean_multicolour/web_mercator/{z}/{x}/{y}.png',{maxNativeZoom:12,maxZoom:19,opacity:.6,keepBuffer:4,attribution:'EMODnet Bathymetry'});
    depthC.on('tileerror',function(e){ var t=e.tile, c=e.coords; if(!t||t._wms) return; t._wms=1; var E=40075016.686, n=Math.pow(2,c.z), sz=E/n, x0=-E/2+c.x*sz, y1=E/2-c.y*sz;
      t.src=WM+'?service=WMS&request=GetMap&version=1.3.0&layers=emodnet:mean_multicolour&styles=&format=image/png&transparent=true&width=256&height=256&crs=EPSG:3857&bbox='+[x0,y1-sz,x0+sz,y1].map(function(v){ return v.toFixed(1); }).join(','); });
    depthK=L.tileLayer.wms(WM,{layers:'emodnet:contours',format:'image/png',transparent:true,opacity:.7,version:'1.3.0',tileSize:512,zoomOffset:-1,attribution:'EMODnet Bathymetry'}); }
  var dm=dmode(); [depthC,depthK].forEach(function(l){ if(map.hasLayer(l)) map.removeLayer(l); });
  if(dm===1) depthC.addTo(map); depthGeb(); if(dm===2&&!(window.AlkyonDense&&AlkyonDense.on())) depthK.addTo(map); if(sea) sea.bringToFront(); depthFade();
  try{ window.dispatchEvent(new CustomEvent('alkyon-depthmode',{detail:{dm:dm}})); }catch(e){}
}
/* 1.5.3: από μακριά οι γραμμές βάθους γίνονταν λευκό «κουβάρι» πάνω στο κύμα· τώρα είναι αχνές και δυναμώνουν με το ζουμ */
function depthFade(){ if(!map||!depthK) return; var z=map.getZoom(); depthK.setOpacity(z<8?0.3:z<10?0.5:0.75); } /* 1.8.6: λίγο πιο διάφανες */
function setDepth(dm,dl){ ls.set('alkyon-depth',dm); if(dl&&window.AlkyonDense&&AlkyonDense.setMode){ applyDepth(); AlkyonDense.setMode(dl); } else applyDepth(); }

/* ---------- άνεμος (κινούμενος, 48 ώρες), σταθμοί ανέμου, κατάσταση θάλασσας, πυκνές γραμμές βάθους ----------
   Είναι οι ίδιες μονάδες με την κλασική (windmap.js, seastate.js, bathy-lines.js), ώστε να δουλεύουν ακριβώς όπως εκεί.
   Φορτώνονται μία φορά, όταν ανοίξει πρώτη φορά ο χάρτης, γιατί ο χάρτης μένει ζωντανός σε όλη την εφαρμογή. */
var mods=null, mbtns=null;
function loadScript(src){ return new Promise(function(res){ var s=document.createElement('script'); s.async=false; s.src=src; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
function classicMods(){
  if(mods) return mods;
  try{ map.on('move moveend zoomend',curClearSoon); }catch(e){} /* m-map-wxcard-c Β15 */
  window.AlkyonCore=Object.assign(window.AlkyonCore||{},{map:function(){ return map; },toast:B.toast,lsGet:ls.get,lsSet:ls.set});
  window.AlkyonDepthRefresh=applyDepth; window.AlkyonDepthMode=dmode;
  window.ALKYON_BASE='../'; if(mbtns&&!document.getElementById('bZones')) mbtns.append(h('span',{id:'bZones',hidden:true}));
  Object.defineProperty(window,'AlkyonDepthLayers',{configurable:true,get:function(){ applyDepthInit(); return {c:depthC,k:depthK}; }});
  /* 1.5.2: κατεβαίνουν όλα μαζί και εκτελούνται με τη σειρά (async=false) */
  var list=['../bathy-lines.js','../windmap.js','../windlocal.js','../seastate-core.js','../seastate.js','../ruler.js','../ports.js','../orient.js','../navigator.js','../route.js'];
  mods=Promise.all(list.map(loadScript)).then(function(){ restoreWx(); placeOrient(); }); return mods;
}
function applyDepthInit(){ if(!depthC&&map) applyDepth(); }
function cbtn(id){ return document.getElementById(id); }
function gearAtSea(){ var g=ls.get('alkyon-gear',null); return !!(g&&Array.isArray(g.items)&&g.items.some(function(i){ return i.state&&i.state!=='done'; })); }
function pressed(id){ var b=cbtn(id); return !!(b&&b.getAttribute('aria-pressed')==='true'); }
function windOn(){ var W=window.AlkyonWindMap; return !!(W&&W.shown&&W.shown()); }
function seaOn(){ return document.body.classList.contains('ndsea'); }
function setWind(v){ var W=window.AlkyonWindMap; if(!W) return; if(v){ if(!W.on()) W.start(); else W.show(true); } else if(W.on()){ if(seaOn()) W.show(false); else W.stop(); } saveWx(); }
function setSeaSt(v){ var S2=window.AlkyonSeaState; if(!S2||!S2.start) return; if(v&&!seaOn()) S2.start(); else if(!v&&seaOn()) S2.stop(); saveWx(); }
function setStations(v){ if(pressed('bWindSt')!==!!v){ var b=cbtn('bWindSt'); if(b) b.click(); } }
function saveWx(){ setTimeout(function(){ cfg.wind=windOn(); cfg.seast=seaOn(); saveCfg(); },50); }
/* v31z522: ένα χρωματιστό στρώμα τη φορά· αν είχαν μείνει και τα δύο, κρατάμε το κύμα */
function restoreWx(){ if(!map) return; var w=cfg.wind; if(cfg.seast) setSeaSt(true); if(w) setTimeout(function(){ setWind(true); },cfg.seast?900:0); setTimeout(function(){ if(window._qpaint) window._qpaint(); },1500); }
/* τα κουμπιά των μονάδων της κλασικής μπαίνουν στη δεξιά στήλη του χάρτη· η αλλαγή τους θυμάται */
function hookBtns(){ document.addEventListener('click',function(e){ var t=e.target; if(t&&t.closest&&t.closest('#bWind,#bSeaState,#ndMapDock')) saveWx(); }); }

/* η θέση μου */
/* map-pin (Dinos 2/12/2026): κατάσταση θέσης: άδεια (permissions) και τελευταίο σφάλμα GPS (1 = άρνηση). m-crossbar: δεν αλλάζει πια τη μπάρα· το κουμπί θέσης ανοίγει την οδηγία */
var geoPerm=null, geoErr=null;
try{ if(navigator.permissions&&navigator.permissions.query) navigator.permissions.query({name:'geolocation'}).then(function(p){ geoPerm=p.state; try{ p.onchange=function(){ geoPerm=p.state; if(p.state==='granted'){ geoErr=null; locate(false); } setTimeout(function(){ try{ mcPaint(); }catch(e){} },0); }; }catch(e){} setTimeout(function(){ try{ mcPaint(); }catch(e){} },0); },function(){}); }catch(e){}
try{ ['online','offline'].forEach(function(ev){ window.addEventListener(ev,function(){ setTimeout(function(){ try{ mcPaint(); }catch(e){} },0); }); }); }catch(e){}
function locate(fly){
  if(!navigator.geolocation){ geoErr=2; return; }
  if(watch==null) watch=navigator.geolocation.watchPosition(function(p){ var ll=[p.coords.latitude,p.coords.longitude];
    ls.set('alkyon-v4-pos',{lat:+ll[0].toFixed(5),lon:+ll[1].toFixed(5),t:Date.now()});
    fixNow={lat:ll[0],lon:ll[1],t:Date.now(),spd:p.coords.speed,acc:p.coords.accuracy}; drawDirect(); modeTick();
    headFix(ll[0],ll[1],p.coords.heading,p.coords.speed); followMe(ll[0],ll[1]); if(geoErr!=null){ geoErr=null; setTimeout(function(){ try{ mcPaint(); }catch(e){} },0); } try{ window.dispatchEvent(new CustomEvent('alkyon-pos',{detail:{lat:ll[0],lon:ll[1]}})); }catch(e){}
    if(!me){ me=L.marker(ll,{icon:icon('me','<i></i>'),interactive:false,zIndexOffset:1000}).addTo(map); meAcc=L.circle(ll,{radius:p.coords.accuracy,className:'meacc',interactive:false}).addTo(map); }
    else { me.setLatLng(ll); meAcc.setLatLng(ll).setRadius(p.coords.accuracy); }
    if(fly){ flyMe(ll); fly=false; } },function(er){ geoErr=er&&er.code||2; if(er&&er.code===1){ try{ navigator.geolocation.clearWatch(watch); }catch(x){} watch=null; } setTimeout(function(){ try{ mcPaint(); }catch(e){} },0); if(fly){ if(er&&er.code===1) askLoc(); else B.toast(T('Δεν βρέθηκε η θέση σου.','Your position was not found.')); } /* m-crossbar: η οδηγία «Η θέση σου είναι κλειστή» (map-pin 2/12) από το κουμπί θέσης, αφού η μπάρα δείχνει πλέον τον σταυρό */ },{enableHighAccuracy:true,maximumAge:15000,timeout:20000});
  else { var p=B.lastPos(); if(p&&fly) flyMe([p.lat,p.lon]); }
}
/* m-map-wxcard-c: με την κάτω κάρτα ο σταυρός ΔΕΝ είναι στο κέντρο του χάρτη → η θέση σου πάει κάτω από τον σταυρό (αλλιώς η κάρτα θα έδειχνε τον καιρό αλλού) */
var toolBack=null;
/* το κέντρο που φέρνει το ll ΑΚΡΙΒΩΣ κάτω από τον σταυρό (και με γυρισμένο χάρτη) */
function underCross(ll,z){ try{ var o=B.crossXY; if(!document.body.classList.contains('wxcardon')||!o) return ll; var s=map.getSize(), q=map.latLngToContainerPoint(B.crossToLL(o.x,o.y,o.rot)), p=map.project(ll,z); return map.unproject([p.x+s.x/2-q.x,p.y+s.y/2-q.y],z); }catch(e){ return ll; } }
function flyMe(ll){ ckStop(); var z=Math.max(map.getZoom(),14); map.setView(underCross(ll,z),z);
  if(toolBack&&Date.now()-toolBack.t<25000){ var b=toolBack; toolBack=null; B.toast(T('Ο χάρτης δείχνει τη θέση σου.','The map shows your position.'),8000,{label:T('Πίσω στο σημείο','Back to the point'),fn:function(){ try{ map.setView(b.c,b.z); }catch(e){} }}); } }
/* τα τρία κουμπιά της ανοιχτής κάρτας καιρού (wxcard.js) πατάνε τα ΙΔΙΑ κουμπιά του χάρτη */
B.mapTool={loc:function(){ if(!map||!gpsBtn) return; toolBack={c:map.getCenter(),z:map.getZoom(),t:Date.now()}; gpsBtn.click(); },lay:function(){ mcOpen(); },bell:function(){ if(mapBell) mapBell.click(); }};
B.atMe=function(c){ return !!(c&&fixNow&&Date.now()-fixNow.t<300000&&hav({lat:c.lat,lon:c.lng},fixNow)<Math.max(60,Math.min(200,fixNow.acc||0))); }; /* ο σταυρός είναι στη θέση σου (φρέσκο GPS) */

/* ---------- «Πήγαινε εκεί»: γραμμή, απόσταση, πορεία, ταχύτητα και ώρα άφιξης προς ένα σημείο (ίδιο κλειδί με την κλασική: alkyon-direct) ---------- */
var dtPlan={}, fixNow=null, gDt=null, dtBar=null, dtPrev=null, dtSpd=null, dtArr=false, dtDev=false, dtNS=null; /* dtNS: ό,τι δείχνει η μπάρα (διόρθωση, προειδοποίηση) και για το πάνελ της εξόδου */
/* nav-safety (§19): ξέρες/βράχοι/ναυάγια OSM για τη διαδρομή (φορτώνεται μία φορά) */
var shP=null; function shoalsP(){ if(!shP) shP=(window.ALKYON_SHOALS?Promise.resolve():B.loadScripts(['../shoals.js'])).then(function(){ return window.ALKYON_SHOALS||[]; },function(){ return []; }); return shP; }
var COMP=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function hav(a,b){ var R=6371000, r=Math.PI/180, dl=(b.lat-a.lat)*r, dn=(b.lon-a.lon)*r, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)*Math.sin(dn/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
function brg(a,b){ var r=Math.PI/180, y=Math.sin((b.lon-a.lon)*r)*Math.cos(b.lat*r), x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lon-a.lon)*r); return (Math.atan2(y,x)/r+360)%360; }
function dtFmt(m){ var U=window.AlkyonUnits; if(U&&U.cfg&&U.cfg.dist&&U.cfg.dist!=='km'&&U.dist) try{ return U.dist(m/1000); }catch(e){} return m<1000?Math.round(m)+' m':B.num(m/1000,m<10000?2:1)+' km'; }
/* m-mob-clear: προς MOB κάτω από 1 km πάντα μέτρα, και με μονάδα nm / mi («0,0 nm» κοντά στον άνθρωπο)· κάτω από 10 m καμία κατεύθυνση */
function dtDist(d,t){ return t&&t.mob&&d<1000?Math.round(d)+' m':dtFmt(d); }
function mobHere(d,t){ return !!(t&&t.mob&&d<10); }
/* m-troll-mob: προς MOB πάντα ΕΥΘΕΙΑ απόσταση και πορεία, χρόνος από την πτώση· στίγμα σκάφους παλιότερο από 15″ → κανένας αριθμός (παγωμένη απόσταση παραπλανά) */
function mobStale(f){ return !f||!f.t||Math.abs(Date.now()-f.t)>15000; }
/* το πιο φρέσκο στίγμα: το fixNow του χάρτη μένει παλιό όταν έλειπες από τη σελίδα */
function dtFix(){ var b=B.trip&&B.trip.fix?B.trip.fix():null; return fixNow&&b&&b.t>fixNow.t?b:fixNow||b||B.lastPos(); }
function mobInfo(t,f){ var s=Math.max(0,Math.round((Date.now()-t.mob)/1000)), el=s<60?s+'″':s<3600?Math.floor(s/60)+'′':Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+'′', ag=f&&f.t?Math.max(0,Math.round((Date.now()-f.t)/1000)):null;
  if(mobStale(f)) return T('Χάθηκε το GPS · απόσταση και πορεία άγνωστες','GPS lost · distance and course unknown')+(ag!=null?T(' · στίγμα πριν ',' · fix ')+(ag<120?ag+'″':Math.round(ag/60)+'′')+T('',' ago'):'')+mobSep()+el;
  var d=hav(f,t), b=Math.round(brg(f,t)), ac=f.acc>30?' ± '+Math.round(f.acc)+' m':''; return (mobHere(d,t)?T('Στο σημάδι · κοίτα γύρω','At the mark · look around'):dtDist(d,t)+ac+' · '+b+'° '+COMP[Math.round(b/45)%8])+mobSep()+el; }
function mobSep(){ return B.mobSearch&&B.mobSearch()?'\n'+T('Πέρασαν ','Elapsed '):' · '; } /* στην αναζήτηση ο χρόνος σε δική του σειρά */
setInterval(function(){ var t=dtTarget(); if(!t||!t.mob||!map) return; var f=dtFix(), x=mobInfo(t,f), st=mobStale(f); if(!st&&dtNS&&dtNS.noDir) return; /* m-breakwater: καμία κατεύθυνση μέσα από κυματοθραύστη */ [].forEach.call(document.querySelectorAll('.dtbar .dtinfo,.mcpanel .mpnav .mpin,.tcnav .mpnav .mpin'),function(e){ if(e.textContent!==x) e.textContent=x; }); [].forEach.call(document.querySelectorAll('.dtbar .dtic,.mcpanel .mpnav .mpar,.tcnav .mpnav .mpar'),function(e){ e.style.visibility=st||mobHere(f?hav(f,t):99,t)?'hidden':''; }); },1000);
var dtFar=false;
function dtTarget(){ return ls.get('alkyon-direct',null); }
/* m-mob-endpend (⚠ ασφάλεια, Μ1.56): όσο η πλοήγηση πάει σε MOB, με ή χωρίς συρτή, η ένδειξη «Η επιστροφή δεν επιβεβαιώθηκε» δεν σκεπάζει απόσταση και πορεία (map.css). Στην αλλαγή ξαναμετριέται το ύψος της και η στήλη με το MOB */
function mobNavOn(t){ var on=!!(t&&t.mob), c=document.body.classList; if(c.contains('mobnav')===on) return; c.toggle('mobnav',on); setTimeout(function(){ try{ if(on&&B.wxCard&&B.wxCard.open&&B.wxCard.open()) B.wxCard.setOpen(false); /* ανοιχτή κρύβει στόχευση και στρώματα */ if(B.tripEndPaint) B.tripEndPaint(); if(B.colPos) B.colPos(); }catch(e){} },30); }
function drawDirect(){
  var t=dtTarget(); mobNavOn(t); if(!map) return;
  if(gDt){ map.removeLayer(gDt); gDt=null; }
  if(!dtBar) return;
  if(!t){ dtBar.hidden=true; document.body.classList.remove('hasdt'); return; }
  dtBar.hidden=false; document.body.classList.add('hasdt');
  var f=dtFix(); gDt=L.layerGroup().addTo(map);
  L.marker([t.lat,t.lon],{icon:icon('dtgt','<i></i>'),interactive:false,zIndexOffset:900}).addTo(gDt);
  var nm=dtBar.querySelector('.dtname'), inf=dtBar.querySelector('.dtinfo');
  nm.textContent=(t.name||T('Σημείο','Point'));
  if(!f){ inf.textContent=T('Περιμένω θέση GPS…','Waiting for a GPS fix…'); return; }
  /* διαδρομή γύρω από στεριά (route.js της κλασικής, απόσταση από ακτή alkyon-route-clr, προεπιλογή 200 m) */
  /* nav-safety (§19): + ελάχιστο βάθος (alkyon-route-md, προεπιλογή 3 m) και ξέρες OSM· αποτέλεσμα (και σφάλμα) στο dtPlan.res για την προειδοποίηση */
  var NS=B.navSafe, cf=NS?NS.cfg():{md:0,dev:0}, clr=+ls.get('alkyon-route-clr',200), key=t.lat+','+t.lon+'|'+cf.md+'|'+clr;
  /* routefix 6: η διαδρομή κρατιέται· νέος υπολογισμός μόνο όταν βγεις από αυτήν (dtDev → from=null), αλλάξει στόχος/ρυθμίσεις, ή κάθε 10′ */
  if(clr&&window.AlkyonRoute&&!dtPlan.busy&&(dtPlan.key!==key||!dtPlan.from||Date.now()-(dtPlan.at||0)>600000)){ dtPlan.busy=true; if(dtPlan.key!==key){ dtPlan.r=null; dtPlan.res=null; dtPlan.ack=false; } dtPlan.key=key; dtPlan.from={lat:f.lat,lon:f.lon}; dtPlan.at=Date.now();
    var fr={lat:f.lat,lon:f.lon};
    (NS?shoalsP():Promise.resolve([])).then(function(sh){ return AlkyonRoute.plan(fr,{lat:t.lat,lon:t.lon},clr,1,NS?{minDepth:cf.md,shoals:sh}:undefined); })
      .then(function(r){ return !NS||(r&&r.pts)||!AlkyonRoute.loadBw?r:AlkyonRoute.loadBw([fr.lat,fr.lon],[t.lat,t.lon]).then(function(o){ if(r&&o===false) r.bw='fail'; return r; }); }) /* m-breakwater: χωρίς διαδρομή, η ευθεία ελέγχεται με τους κυματοθραύστες */
      .then(function(r){ if(!r||r.err||r.bw==='fail') dtPlan.at=Date.now()-540000; /* review R3 */ dtPlan.res=r||{err:'none'}; dtPlan.r=(r&&r.pts)?r:null; dtPlan.base=r&&r.pts?r.pts:(r&&r.straight?[[fr.lat,fr.lon],[t.lat,t.lon]]:null); })
      .catch(function(){ dtPlan.r=null; dtPlan.res={err:'fetch'}; dtPlan.base=null; dtPlan.at=Date.now()-540000; /* review R3: νέα προσπάθεια σε 1′ */ }).then(function(){ dtPlan.busy=false; drawDirect(); }); }
  if(clr&&!window.AlkyonRoute&&!dtPlan.wait) dtPlan.wait=setTimeout(function(){ dtPlan.wait=0; drawDirect(); },1500); /* nav-safety: το route.js φορτώνει αργότερα από την πρώτη θέση GPS → ξαναδοκίμασε, μην περιμένεις νέα θέση */
  if(!clr){ dtPlan.res=null; dtPlan.base=null; if(NS&&window.AlkyonRoute&&AlkyonRoute.loadBw&&dtPlan.bwK!==key){ dtPlan.bwK=key; AlkyonRoute.loadBw([f.lat,f.lon],[t.lat,t.lon]).then(function(o){ dtPlan.bw0=o===false; if(o===false) setTimeout(function(){ if(dtPlan.bwK===key) dtPlan.bwK=''; },60000); /* νέα προσπάθεια σε 1′ */ if(o!=null) drawDirect(); }); } if(dtPlan.bw0) dtPlan.res={bw:'fail'}; }
  var rp=dtPlan.key===key&&dtPlan.r?dtPlan.r:null;
  if(rp){ /* routefix 7: σύνδεση βάρκας → κοντινότερο σημείο της διαδρομής (όχι αντικατάσταση της αρχής)· διακεκομμένη αν περνά από στεριά */
    var NSx=B.navSafe, xx=NSx?NSx.xte(rp.pts,f):null, pts=rp.pts, prj=null, rest=pts;
    if(xx&&xx.seg!=null){ var A0=pts[xx.seg], A1=pts[xx.seg+1]||A0; prj=[A0[0]+(A1[0]-A0[0])*xx.t,A0[1]+(A1[1]-A0[1])*xx.t]; rest=[prj].concat(pts.slice(xx.seg+1)); }
    /* routefix 5: χωρίς τα όρια (unsafe): κόκκινη διακεκομμένη, με τα κομμάτια που περνούν ρηχά/εμπόδια πιο έντονα */
    var uns=!!rp.unsafe; L.polyline(rest,uns?{color:'#D4453F',weight:4,opacity:.95,dashArray:'10 8',interactive:false}:{color:'#E4572E',weight:4,opacity:.95,interactive:false}).addTo(gDt);
    if(uns&&rp.bad) rp.bad.forEach(function(bd){ var q0=pts[bd[0]], q1=pts[bd[0]+1]; if(!q0||!q1) return; L.polyline([q0,q1],{color:bd[1]===2?'#8B1A1A':'#D4453F',weight:7,opacity:.85,interactive:false}).addTo(gDt);
      L.marker([(q0[0]+q1[0])/2,(q0[1]+q1[1])/2],{icon:L.divIcon({className:'dthaz',html:'⚠',iconSize:[22,22]}),interactive:false}).addTo(gDt); });
    if(prj&&hav(f,{lat:prj[0],lon:prj[1]})>5){ var ol=window.AlkyonRoute&&AlkyonRoute.overLand?AlkyonRoute.overLand([f.lat,f.lon],prj):null; if(!ol&&window.AlkyonRoute&&AlkyonRoute.nearBw&&AlkyonRoute.nearBw([f.lat,f.lon],prj)) ol=true; /* m-breakwater */ L.polyline([[f.lat,f.lon],prj],{color:ol?'#D4453F':'#E4572E',weight:3,opacity:.9,dashArray:ol!==false?'4 6':null,interactive:false}).addTo(gDt); }
    /* routefix 1: ξέρες/βράχια κοντά στην αρχή/τέλος → ⚠ */
    (rp.endHaz||[]).forEach(function(hz){ L.marker(hz,{icon:L.divIcon({className:'dthaz',html:'⚠',iconSize:[22,22]}),interactive:false}).addTo(gDt); }); }
  var bwLn=!!(!rp&&NS&&window.AlkyonRoute&&AlkyonRoute.nearBw&&AlkyonRoute.nearBw([f.lat,f.lon],[t.lat,t.lon])); /* m-breakwater: η ευθεία περνά από κυματοθραύστη → δεν σχεδιάζεται, μήνυμα */
  if(!rp&&!bwLn) L.polyline([[f.lat,f.lon],[t.lat,t.lon]],{color:'#E4572E',weight:3,dashArray:'8 8',interactive:false}).addTo(gDt);
  if(rp&&rp.cut){ var ce=rp.pts[rp.pts.length-1]; L.marker(ce,{icon:L.divIcon({className:'dthaz dtend',html:'⚠',iconSize:[22,22],iconAnchor:[24,-2]}),interactive:false,zIndexOffset:950}).addTo(gDt); } /* ο δρόμος σταματά εδώ· τίποτα σχεδιασμένο πιο πέρα */
  var d=rp?rp.len*Math.max(0.2,hav(f,t)/Math.max(1,rp.direct)):hav(f,t), b=brg(f,t), sp=null;
  if(rp&&rp.cut) d=Math.max(d,hav(f,t)); /* κομμένη: η απόσταση είναι ως το σημείο, όχι ως το τέλος της γραμμής */
  if(fixNow&&fixNow.spd!=null&&fixNow.spd>=0) sp=fixNow.spd; else if(dtPrev&&fixNow&&fixNow.t>dtPrev.t){ var dt=(fixNow.t-dtPrev.t)/1000; if(dt>=5) sp=hav(dtPrev,fixNow)/dt; }
  if(fixNow&&(!dtPrev||fixNow.t-dtPrev.t>=5000)) dtPrev=fixNow;
  if(sp!=null) dtSpd=dtSpd==null?sp:dtSpd*0.6+sp*0.4;
  var kn=dtSpd!=null?dtSpd*1.94384:null, eta='';
  if(kn!=null&&kn>=1){ var sec=d/dtSpd, at=new Date(Date.now()+sec*1000); eta=T(' · άφιξη ',' · ETA ')+B.pad(at.getHours())+':'+B.pad(at.getMinutes()); }
  /* m-breakwater: στο τέλος κομμένης διαδρομής, ή όταν η ευθεία περνά από κυματοθραύστη, καμία κατεύθυνση προς τον στόχο */
  var pE=rp&&rp.cut?rp.pts[rp.pts.length-1]:null, endC=!!(pE&&(hav(f,t)<=rp.cut.d+40||hav(f,{lat:pE[0],lon:pE[1]})<=50)), bwF=!!(NS&&dtPlan.key===key&&dtPlan.res&&dtPlan.res.bw==='fail'),
    /* αρχή που δεν ελέγχθηκε: καμία οδηγία ώσπου να μπεις στο ελεγμένο κομμάτι */ gapZ=!!(rp&&rp.startGap&&NS&&hav(f,{lat:rp.pts[0][0],lon:rp.pts[0][1]})<=rp.startGap+30&&(NS.xte(rp.pts,f)||{d:0}).d>20), noDir=endC||bwLn||bwF||gapZ;
  inf.textContent=t.mob&&!noDir?mobInfo(t,f):mobHere(hav(f,t),t)?T('Στο σημάδι · κοίτα γύρω','At the mark · look around'):(rp?T('γύρω από τη στεριά ','around land ')+'· ':'')+dtDist(d,t)+(noDir?'':' · '+Math.round(b)+'° '+COMP[Math.round(b/45)%8])+(kn!=null&&kn>=1?' · '+B.num(kn,1)+' kn':'')+(noDir?'':eta);
  var nt0=dtBar.querySelector('.dtnote'); if(nt0){ var ntx=t.mob&&B.mobNote?B.mobNote(t.mob):(B.navSafe?B.navSafe.NOTE:''); if(nt0.textContent!==ntx) nt0.textContent=ntx; nt0.classList.toggle('mobw',/^⚠/.test(ntx)); }
  /* nav-safety (§19): κατάσταση ασφάλειας, απόκλιση, διόρθωση πορείας, μόνιμη σημείωση */
  if(NS){ var st=dtPlan.key===key||!clr||bwLn?NS.status(dtPlan.key===key||!clr?dtPlan.res:null,clr,cf.md,bwLn,endC):null, wEl=dtBar.querySelector('.dtwarn'), cEl=dtBar.querySelector('.dtcue');
    wEl.hidden=!st; if(st){ wEl.className='dtwarn '+st.lvl; wEl.replaceChildren(h('span',{text:st.txt})); if(st.more.length){ if(dtPlan.more) st.more.forEach(function(x){ wEl.append(h('span',{text:x})); });
      wEl.append(h('button',{class:'dtmore',type:'button','aria-expanded':dtPlan.more?'true':'false',text:dtPlan.more?T('Λιγότερα','Less'):T('+'+st.more.length+' ακόμη ›','+'+st.more.length+' more ›'),onclick:function(){ dtPlan.more=!dtPlan.more; drawDirect(); }})); } }
    var needAck=!!(dtPlan.key===key&&dtPlan.r&&dtPlan.r.unsafe&&!dtPlan.ack), aEl=dtBar.querySelector('.dtack'); if(aEl) aEl.hidden=!needAck; /* routefix 5: πριν το «Το κατάλαβα» καμία οδηγία πάνω στη διαδρομή χωρίς όρια */
    var base=dtPlan.key===key&&!(dtPlan.r&&dtPlan.r.unsafe)?dtPlan.base:null, /* Dinos 14/12 03:02: σε διαδρομή χωρίς τα όρια ΠΟΤΕ οδηγίες πορείας — μόνο η κόκκινη γραμμή με ⚠ */ x=base?NS.xte(base,f):null, cu=null, devM=cf.dev; /* m-breakwater: μετά το σημείο όπου σταματά ο δρόμος καμία οδηγία και κανένα «Εκτός διαδρομής» */
    if(noDir) x=null; dtBar.querySelector('.dtic').classList.toggle('nodir',noDir); dtBar.querySelector('.dtic').style.visibility=mobHere(hav(f,t),t)?'hidden':'';
    /* η διαδρομή περνά ως 25 m από κυματοθραύστη: κοντά του η ειδοποίηση έρχεται στα 20 m (ή στην ακρίβεια του GPS), όχι στα 100 */
    if(x&&devM>20&&AlkyonRoute.nearBw&&AlkyonRoute.nearBw([f.lat,f.lon],[f.lat,f.lon],150)) devM=Math.min(devM,Math.max(20,Math.min(60,fixNow&&fixNow.acc||0)));
    if(endC&&dtPlan.end!==key){ dtPlan.end=key; if(B.say) B.say(rp.cut.bw?T('Η διαδρομή τελειώνει εδώ. Κυματοθραύστης, μη συνεχίσεις ευθεία.','The route ends here. Breakwater, do not go straight on.'):T('Η διαδρομή τελειώνει εδώ','The route ends here'),'nav','end'+key,600000); try{ navigator.vibrate&&navigator.vibrate([300,150,300]); }catch(e){} }
    if(x&&devM>0&&x.d>devM&&d>devM){ if(!dtDev&&Date.now()-(dtPlan.devAt||0)>30000){ dtDev=true; dtPlan.devAt=Date.now(); B.toast(T('⚠ Εκτός διαδρομής: ','⚠ Off route: ')+dtFmt(x.d)+T('. Ξαναϋπολογίζω τη διαδρομή.','. Recalculating the route.'),6000);
        try{ navigator.vibrate&&navigator.vibrate([300,150,300]); }catch(e){} if(B.say) B.say(T('Εκτός διαδρομής','Off route'),'nav','dev'+key,120000); dtPlan.from=null; setTimeout(drawDirect,0); /* routefix 6: νέος υπολογισμός αμέσως μόλις βγεις από τη διαδρομή */ } }
    else if(!x||x.d<devM*0.6) dtDev=false;
    if(base&&d>40&&x) cu=NS.cue(base,f,youHead,dtSpd);
    cEl.hidden=!cu&&!dtDev; cEl.textContent=dtDev&&x?T('Εκτός διαδρομής ','Off route ')+dtFmt(x.d)+(cu?' · '+cu.txt:''):(cu?cu.txt:''); cEl.classList.toggle('off',!!dtDev);
    dtNS={cue:cEl.hidden?'':cEl.textContent,off:dtDev,warn:st?st.txt:'',lvl:st?st.lvl:'',more:st?st.more:[],noDir:noDir,want:x&&x.next?brg(f,{lat:x.next[0],lon:x.next[1]}):null}; } else dtNS=null;
  /* m-breakwater: ανεξάρτητα από τη διαδρομή, κυματοθραύστης στην πορεία των επόμενων 15″ (ως 150 m) ή πιο κοντά από 12 m */
  if(NS&&dtSpd>=1&&fixNow&&window.AlkyonRoute&&AlkyonRoute.nearBw&&(Date.now()-(dtPlan.bwAt||0)>45000||(dtPlan.bwP&&hav(f,dtPlan.bwP)>150&&Date.now()-dtPlan.bwAt>8000))){ /* σιωπή 45″ μόνο όσο είσαι στο ίδιο μέρος· 150 m πιο πέρα είναι άλλος κυματοθραύστης */ var la2=f.lat,lo2=f.lon; if(youHead!=null&&isFinite(youHead)){ var dA=Math.min(150,dtSpd*15), rA=youHead*Math.PI/180; la2=f.lat+dA*Math.cos(rA)/111320; lo2=f.lon+dA*Math.sin(rA)/(111320*Math.cos(f.lat*Math.PI/180)); }
    if(AlkyonRoute.nearBw([f.lat,f.lon],[la2,lo2],12)){ dtPlan.bwAt=Date.now(); dtPlan.bwP={lat:f.lat,lon:f.lon}; B.toast(T('⚠ Κυματοθραύστης μπροστά ή δίπλα σου','⚠ Breakwater ahead or beside you'),6000); try{ navigator.vibrate&&navigator.vibrate([400,150,400,150,400]); }catch(e){} if(B.say) B.say(T('Κυματοθραύστης κοντά','Breakwater close'),'nav','bw'+Date.now(),1000); } }
  if(kn!=null&&kn>=2&&d>80&&d/dtSpd<=130&&B.say&&!noDir&&!pE) B.say(T('Φτάνεις σε δύο λεπτά','Arriving in two minutes'),'nav','eta'+key,600000);
  /* m-mob-clear: προς άνθρωπο στη θάλασσα ποτέ «Έφτασες»· μόνο όταν απομακρύνθηκες και ξαναγυρίζεις, «ψάξε γύρω» */
  if(t.mob){ var dM=hav(f,t); if(dM>60) dtFar=true; else if(dM<40&&dtFar&&!(dtPlan.bwAt&&Date.now()-dtPlan.bwAt<6000)){ dtFar=false; var nM=T('Κοντά στο σημείο MOB. Κόψε ταχύτητα, ψάξε γύρω.','Near the MOB point. Slow down, search around.'); if(B.say) B.say(nM,'nav','mob'+t.mob+Date.now(),1000); B.toast(nM,6000); try{ navigator.vibrate&&navigator.vibrate([200,100,200]); }catch(e){} } }
  else if(hav(f,t)<40&&!dtArr){ dtArr=true; if(B.say) B.say(T('Έφτασες','Arrived')+(t.name?', '+t.name:''),'nav','arr'+key,600000); B.toast(T('Έφτασες: ','Arrived: ')+(t.name||'')); try{ navigator.vibrate&&navigator.vibrate([200,100,200]); }catch(e){} }
}
B.goTo=function(lat,lon,name,mob,quiet){ if(B.mobSearch&&B.mobSearch()&&B.mobSearch().ids.indexOf(mob)<0){ B.toast(T('Ψάχνεις άνθρωπο στη θάλασσα: ο προορισμός δεν αλλάζει. Πρώτα «Τέλος αναζήτησης».','You are searching for a person: the destination stays. Tap “End search” first.'),6000); return; } /* quiet (m-troll-mob): χωρίς μήνυμα και χωρίς να κλείσει φύλλο */ var o={lat:+lat,lon:+lon,name:String(name||'').slice(0,40)}; if(mob) o.mob=mob; /* m-mob-clear: ποιο MOB είναι ο προορισμός (ώρα του) */ ls.set('alkyon-direct',o); dtArr=false; dtFar=false; dtSpd=null; dtPrev=null; dtDev=false; if(!dtPlan.busy){ dtPlan.key=null; dtPlan.from=null; } /* nav-safety: νέο «Πήγαινε εκεί» = νέος υπολογισμός διαδρομής */ if(!quiet&&B.closeSheet) B.closeSheet();
  if(!map||!root){ location.hash='#map'; } else drawDirect(); setTimeout(function(){ if(map){ var f=fixNow||B.lastPos(); if(f) map.fitBounds(L.latLngBounds([[f.lat,f.lon],[+lat,+lon]]),{padding:[70,70],maxZoom:15}); else map.setView([+lat,+lon],14); } },400);
  if(quiet){ try{ if(map&&root) setFollow(false); }catch(e){} modeTick(); return; } B.toast(T('Πλοήγηση προς: ','Navigating to: ')+(name||T('σημείο','point'))); };
B.goClear=function(){ ls.set('alkyon-direct',null); drawDirect(); modeTick(); /* m-mob-clear: και η γραμμή στο πάνελ φεύγει αμέσως, όχι ως 5″ μετά */ };
/* m-mob-clear: ήρθε πιο ακριβής θέση για το MOB που πλοηγείς → αλλάζει μόνο το σημείο, χωρίς νέο μήνυμα ή μετακίνηση του χάρτη */
B.goMob=function(m){ var d=dtTarget(); if(!d||!m||d.mob!==m.t) return; d.lat=m.lat; d.lon=m.lon; ls.set('alkyon-direct',d); if(!dtPlan.busy){ dtPlan.key=null; dtPlan.from=null; } dtArr=false; drawDirect(); modeTick(); };
function dtBarEl(){ dtBar=h('div',{class:'dtbar',hidden:true,role:'status'},h('span',{class:'dtic',html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 19-7-4-7 4z"/></svg>'}),h('div',{class:'dtmain'},h('b',{class:'dtname'}),h('span',{class:'dtinfo'}),h('span',{class:'dtcue',hidden:true}),h('span',{class:'dtwarn',hidden:true}),h('button',{class:'btn sm dtack',type:'button',hidden:true,text:T('Δείξε τη χωρίς οδηγίες','Show it without cues'),onclick:function(){ dtPlan.ack=true; drawDirect(); }}),h('small',{class:'dtnote',text:B.navSafe?B.navSafe.NOTE:''})),
  h('button',{class:'dtx',type:'button','aria-label':T('Τέλος πλοήγησης','Stop navigating'),text:'✕',onclick:function(){ B.goClear(); }})); return dtBar; }
function goBtn(lat,lon,name){ return h('button',{class:'btn',type:'button',text:T('Πήγαινε εκεί','Go there'),onclick:function(){ B.goTo(lat,lon,name); }}); }
B.goBtn=goBtn;

/* πορεία από το GPS (για το βέλος της θέσης σου και τον προσανατολισμό του χάρτη) και ακολουθία της θέσης κατά την έξοδο, όπως η κλασική */
var youHead=null, youPrev=null, followPause=0;
window.AlkyonFollowReset=function(){ followPause=0; };
/* v31z536: όταν μετακινείς τον χάρτη με το δάχτυλο, σταματά να σε ακολουθεί μέχρι να πατήσεις το κουμπί θέσης (όπως το Google Maps) */
var follow=true, gpsBtn=null;
/* ---------- 1.14.115 (Dinos 1/12): μόνιμος σταυρός ----------
   Η θέση του είναι το κέντρο του ελεύθερου χάρτη χωρίς τις μπάρες (B.crossAt στο wxfx.js, ίδιο με τον σταυρό του καιρού)· ό,τι λέει «στον σταυρό»
   χρησιμοποιεί αυτό το σημείο και όχι το κέντρο του πλαισίου. Κρύβεται με τον διακόπτη «Σταυρός» και στο follow της εξόδου (map.css). */
var crossBtn=null;
function crossLLNow(){ var o=B.crossXY; if(!map) return null; if(!o) return map.getCenter(); return B.crossToLL?B.crossToLL(o.x,o.y,o.rot):map.getCenter(); }
window.addEventListener('alkyon-rot',function(){ crossSync(); curClearSoon(); try{ if(B.wxPill) B.wxPill.sync(); if(B.wxCard) B.wxCard.sync(); }catch(e){} }); /* m-map-wxcard-d */
/* m-cross-keep (P0, βίντεο Dinos 27/12): άλλαζαν στρώματα → άλλαζε κάρτα → ο σταυρός ανέβαινε ή κατέβαινε στην οθόνη με τον χάρτη ακίνητο, άρα έδειχνε ΑΛΛΟ μέρος (260 m → «Στεριά»).
   Τώρα ο χάρτης πάει όσο και ο σταυρός: μένει το ίδιο σημείο. Μία διόρθωση όταν ηρεμήσει η διάταξη. Όχι σε έξοδο (ακολουθεί το σκάφος), γυρισμένο χάρτη, επιλογή σημείου, αλλαγή μεγέθους οθόνης, ούτε πριν από το πρώτο άγγιγμα (στο άνοιγμα θα έφευγε λίγο κάθε φορά). */
var ckR=0, ckRun=0, ckY=null, ckSz='', ckT=0, ckUser=false, ckDown=0, ckN=0;
document.addEventListener('pointerdown',function(){ ckUser=true; ckDown=Date.now(); ckRun=0; },true); ['pointerup','pointercancel'].forEach(function(n){ document.addEventListener(n,function(){ ckDown=0; },true); });
function ckOff(){ var c=document.body.classList; return !map||!root||pk||!ckUser||!c.contains('mapon')||!c.contains('mapclean')||c.contains('ontrip')||c.contains('maptrip')||c.contains('nocross')||c.contains('mappick')||c.contains('replaying')||c.contains('secton')||!!(B.crossXY&&B.crossXY.rot); }
B.crossKeep=function(y0,y,sz){ if(y0==null||sz!==ckSz||ckOff()){ ckSz=sz; ckY=null; clearTimeout(ckT); ckT=0; return; } if(Math.abs(y-y0)<=1) return; if(ckY==null){ if(ckRun>=6) return; /* κάρτα που ανοιγοκλείνει μόνη της: όχι πέρα δώθε */ ckY=y0; ckN=0; } clearTimeout(ckT); ckT=setTimeout(ckGo,160); };
function ckStop(){ clearTimeout(ckT); ckT=0; ckY=null; } /* ο χρήστης πάει αλλού: η εκκρεμής διόρθωση δεν ισχύει */
function crossCen(ll,z){ try{ B.crossAt&&B.crossAt(); ckStop(); /* η μέτρηση μπορεί να όρισε νέα διόρθωση· εδώ ο χάρτης πάει ήδη στη σωστή θέση (ChatGPT P1: δεύτερο πήδημα 80 px) */ var o=B.crossXY, s=map.getSize(), q=o&&map.latLngToContainerPoint(B.crossToLL(o.x,o.y,o.rot)), p=map.project(ll,z); return q?map.unproject([p.x+s.x/2-q.x,p.y+s.y/2-q.y],z):ll; }catch(e){ return ll; } }
function ckGo(){ ckT=0; if(ckY==null) return; if(ckOff()){ ckY=null; return; } /* δάχτυλο κάτω, ζουμ ή κίνηση σε εξέλιξη: η μετακίνηση θα χανόταν → λίγο μετά */
  if(ckDown||map._animatingZoom||(map._panAnim&&map._panAnim._inProgress)){ if(ckN++<150) ckT=setTimeout(ckGo,120); else ckStop(); return; }
  try{ B.crossAt&&B.crossAt(); }catch(e){} clearTimeout(ckT); ckT=0; if(ckY==null||!B.crossXY) return; var e=ckY-B.crossXY.y+ckR, d=Math.round(e); ckR=e-d; ckY=null; if(!d) return; ckRun++; try{ map.panBy([0,d],{animate:false}); }catch(e){} crossSync(); }
B.crossDraw=function(){ crossSync(); }; /* train-387: ο σταυρός που φαίνεται ακολουθεί πάντα το σημείο που μετριέται */
function crossSync(){ if(!map||!root||pk) return; try{ if(B.crossAt) B.crossAt(); }catch(e){} var o=B.crossXY, cr=document.querySelector('.cross'); if(!o||!cr) return;
  var mc=map.getContainer(); mc=mc.parentNode&&mc.parentNode.classList.contains('mapbox')?mc.parentNode:mc; var R=mc.getBoundingClientRect(), x=Math.round(R.left+o.x), y=Math.round(R.top+o.y);
  cr.style.left=x+'px'; cr.style.top=y+'px'; if(crossBtn){ crossBtn.style.left=x+'px'; crossBtn.style.top=(y+24)+'px'; } }
/* map-menu 1.14.216 (Κ1.49): όσο είναι ανοιχτό το μενού (και λίγο μετά το κλείσιμο, όσο ο χάρτης γυρίζει πίσω) ο σταυρός «παγώνει»
   στο σημείο που είχε ΠΡΙΝ ανοίξει το μενού· έτσι «Τομή βυθού» και «Σημείο στον σταυρό» παίρνουν το σωστό σημείο */
var mcFrozen=null, mcFrozenT=0;
function crossNow(){ if(mcFrozen&&(mcDr||Date.now()-mcFrozenT<1500)) return mcFrozen; crossSync(); var ll=crossLLNow()||map.getCenter(); B.crossLL=ll; return ll; } /* φρέσκο τη στιγμή της αποθήκευσης */
/* m-map-wxcard-c: το μενού «Στρώματα» σπρώχνει τον χάρτη· οι τιμές της κάρτας μένουν στο σημείο που είχες, εκτός αν σύρεις εσύ τον χάρτη */
var mcMoved=false; B.crossFrozen=function(){ return mcFrozen&&!mcMoved&&document.body.classList.contains('wxcardon')&&(mcDr||Date.now()-mcFrozenT<1500)?mcFrozen:null; };
B.crossNow=function(){ return map?crossNow():null; };
function crossShow(){ document.body.classList.toggle('nocross',cfg.cross===false); }
function setFollow(v){ follow=!!v; document.body.classList.toggle('mapfol',follow); /* 1.14.115: στο follow (με έξοδο) ο σταυρός κρύβεται (map.css) */ if(gpsBtn){ gpsBtn.classList.toggle('fol',follow&&document.body.classList.contains('ontrip')); gpsBtn.setAttribute('aria-pressed',String(follow)); } }
window.AlkyonFollowStop=function(){ setFollow(false); };
/* fixes-1206 (Dinos 6/12 14:32, 5): σε έξοδο το «ακολούθα» ξαναμπαίνει μόνο του 30″ μετά το τελευταίο άγγιγμα του χάρτη (όπως στα plotter),
   όχι όταν είναι ανοιχτό φύλλο ή όταν έχει ζητηθεί παύση (π.χ. «Δες στον χάρτη»)· και όταν επιστρέφεις στην εφαρμογή, κεντράρει αμέσως. */
var fTouch=0;
function followBack(force){ try{ if(!map||!root||!document.body.classList.contains('ontrip')||document.body.classList.contains('trsim')) return; if(document.querySelector('.sheet.on')) return;
    if(!follow&&!force&&(Date.now()-fTouch<30000||Date.now()<followPause)) return; if(!follow&&force&&Date.now()<followPause) return;
    if(!follow) setFollow(true); if(fixNow&&Date.now()-fixNow.t<120000) map.panTo([fixNow.lat,fixNow.lon],{animate:false}); }catch(e){} }
setInterval(function(){ if(!follow) followBack(false); },5000);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible'){ setTimeout(function(){ if(follow) followBack(true); mapWatch(); },400); } });
/* fixes-1206 (2): στην αρχή εξόδου / επιστροφή στην εφαρμογή, αν ο χάρτης μείνει άδειος (κανένα πλακίδιο σε 5″, π.χ. μέγεθος 0 μετά από αλλαγή οθόνης),
   ξαναϋπολογίζεται το μέγεθος και ξαναφορτώνονται τα πλακίδια, χωρίς να χρειάζεται να κλείσεις την εφαρμογή. */
var mwT=0;
function mapWatch(){ clearTimeout(mwT); mwT=setTimeout(function(){ try{ if(!map||!root||!root.isConnected||navigator.onLine===false) return; var c=map.getContainer(); if(!c||!c.offsetWidth) return;
    if(c.querySelector('img.leaflet-tile-loaded')) return; map.invalidateSize(); map.eachLayer(function(l){ if(l&&l.redraw&&l._url) l.redraw(); }); B.mapReloads=(B.mapReloads||0)+1; }catch(e){} },5000); }
B.mapWatch=mapWatch;
try{ var wasTrip=document.body.classList.contains('ontrip'); new MutationObserver(function(){ var t=document.body.classList.contains('ontrip'); if(t&&!wasTrip){ setFollow(true); mapWatch(); } if(t!==wasTrip) setTimeout(function(){ try{ mcPaint(); }catch(e){} },0); /* design-pass-2: η πάνω μπάρα ξαναγράφεται (χωρίς «Η θέση μου» σε έξοδο) */ wasTrip=t; setFollow(follow); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
function headFix(lat,lon,gh,gs){
  if(gh!=null&&isFinite(gh)&&gs!=null&&isFinite(gs)&&gs>0.8) youHead=gh;
  else if(youPrev){ var R6=6371000, dy=(lat-youPrev[0])*Math.PI/180*R6, dx=(lon-youPrev[1])*Math.PI/180*R6*Math.cos(lat*Math.PI/180), d=Math.hypot(dx,dy); if(d>15){ youHead=(Math.atan2(dx,dy)*180/Math.PI+360)%360; youPrev=[lat,lon]; } }
  if(!youPrev) youPrev=[lat,lon];
  if(youHead!=null){ try{ window.dispatchEvent(new CustomEvent('alkyon-head',{detail:{head:youHead}})); }catch(e){} var el=me&&me.getElement&&me.getElement(); if(el){ el.classList.add('hd'); el.style.setProperty('--hd',Math.round(youHead)+'deg'); } }
}
function followMe(lat,lon){ if(document.body.classList.contains('trsim')) return; /* 1.8.10: στη δοκιμή συρτής ο χάρτης ακολουθεί τη ψεύτικη βάρκα */ if(!map||!root||!follow||!document.body.classList.contains('ontrip')||Date.now()<followPause) return; try{ map.panTo([lat,lon],{animate:true,duration:.6}); }catch(e){} }

/* ---------- κάρτα καιρού πάνω στον χάρτη (ίδια στοιχεία με την κλασική mapwx.js, επιλογή στο alkyon-mapwx-items) ---------- */
var MWK='alkyon-mapwx-items', MWDEF=['wind','press','sst'], mwEl=null, mwEdit=false;
function nowCond(){ var fc=ls.get('alkyon-fc7',null); try{ var hr=new Date().getHours(), d=fc.fc.days.filter(function(x){ var t=new Date(); return x.date===t.getFullYear()+'-'+B.pad(t.getMonth()+1)+'-'+B.pad(t.getDate()); })[0]; var q=d&&d.hours.filter(function(x){ return x.hr===hr; })[0]; return q||null; }catch(e){ return null; } }
var MWI=[['wind',T('Άνεμος','Wind'),function(c){ if(c.wind==null) return null; var U=window.AlkyonUnits; return [(c.dir!=null?COMP[Math.round((((c.dir%360)+360)%360)/45)%8]+' ':'')+(U?U.wind(c.wind):Math.round(c.wind)+' kn'),c.gust!=null&&c.gust>=c.wind+5?T('ριπές ','gusts ')+(U?U.wind(c.gust):Math.round(c.gust)):T('άνεμος','wind')]; }],
  ['press',T('Πίεση','Pressure'),function(c){ if(c.pres==null) return null; var TR={fast:'↓↓',slow:'↓',stable:'→',rise:'↑'}, U=window.AlkyonUnits; return [(U?U.press(c.pres):Math.round(c.pres))+(c.ptrend?' '+TR[c.ptrend]:''),T('πίεση','pressure')]; }],
  ['sst',T('Θερμ. νερού','Water temp'),function(c){ if(c.sst==null) return null; var U=window.AlkyonUnits; return [U?U.temp(c.sst):Math.round(c.sst)+'°',T('νερό','water')]; }],
  ['air',T('Θερμ. αέρα','Air temp'),function(c){ if(c.temp==null) return null; var U=window.AlkyonUnits; return [U?U.temp(c.temp):Math.round(c.temp)+'°',T('αέρας','air')]; }],
  ['wave',T('Κύμα','Waves'),function(c){ if(c.wave==null) return null; var U=window.AlkyonUnits; return [U?U.wave(c.wave):B.num(c.wave,1)+' m',T('κύμα','waves')]; }],
  ['period',T('Περίοδος κύματος','Wave period'),function(c){ return c.period?[Math.round(c.period)+' s',T('περίοδος','period')]:null; }]];
function drawMw(){ if(!mwEl) return; var on=ls.get('alkyon-v4-mapwx',true)!==false, c=nowCond(); mwEl.hidden=!on||!c||B.prof()==='spear'&&false; if(mwEl.hidden) return; mwEl.replaceChildren();
  var sel=ls.get(MWK,null); if(!Array.isArray(sel)) sel=MWDEF.slice();
  if(mwEdit){ MWI.forEach(function(it){ mwEl.append(h('button',{type:'button',class:'mwopt','aria-pressed':String(sel.indexOf(it[0])>=0),text:it[1],onclick:function(ev){ ev.stopPropagation(); var i=sel.indexOf(it[0]); if(i>=0) sel.splice(i,1); else sel.push(it[0]); ls.set(MWK,sel); drawMw(); }})); }); mwEl.append(h('button',{type:'button',class:'mwopt ok',text:'✓',onclick:function(ev){ ev.stopPropagation(); mwEdit=false; drawMw(); }})); return; }
  /* data-quality (§21): ένδειξη στις εξαιρέσεις· η κάρτα έρχεται από την αποθηκευμένη πρόγνωση (alkyon-fc7) → παλιό αν πέρασαν > 3 ώρες */
  var fct=(ls.get('alkyon-fc7',null)||{}).t||null, DQ=B.dq, DK={wind:'wind',press:'pres',sst:'sst',air:'air',wave:'wave',period:'period'};
  MWI.forEach(function(it){ if(sel.indexOf(it[0])<0) return; var v=it[2](c), q=DQ?DQ.of(DK[it[0]],c,{t:fct}):null; mwEl.append(h('div',{class:'mw'},h('b',null,v?v[0]:'–',q?DQ.badge(q):null),h('span',{text:v?v[1]:it[1]}))); });
  if(!mwEl.children.length) mwEl.append(h('span',{class:'mwempty',text:T('Πάτα για να διαλέξεις στοιχεία','Tap to choose items')})); }
function mwBox(){ mwEl=h('div',{class:'mapwx',role:'button','aria-label':T('Καιρός τώρα. Πάτα για να διαλέξεις τι φαίνεται.','Weather now. Tap to choose what is shown.'),onclick:function(){ mwEdit=!mwEdit; drawMw(); }}); setTimeout(drawMw,0); return mwEl; }

/* ---------- θαλάσσια ρεύματα (Open-Meteo Marine, μοντέλο ~8 km· ενδεικτικό, όχι μέτρηση) ---------- */
var curT=0, curKey='', curData=[];
/* spot-drive: «σίγουρα θάλασσα» μόνο όταν το λέει ρητά ο χάρτης ξηράς (άγνωστο → όχι) */
function seaSure(lat,lng){ if(typeof lat!=='number'||typeof lng!=='number') return false; if(B.landPtNow){ var n0=B.landPtNow(lat,lng); if(n0.k!=='unknown') return n0.k==='sea'; } var ex=B.landExact?B.landExact(lat,lng):null; if(ex!=null) return ex===false; var X=window.AlkyonExposure; try{ return !!(X&&X.isLand&&X.isLand(lat,lng)===0); }catch(e){ return false; } }
function isLandAt(lat,lng){ if(B.landPtNow){ var n0=B.landPtNow(lat,lng); if(n0.k!=='unknown') return n0.k==='land'; if(n0.cov) B.landPt(lat,lng); } /* m-depth-land */ var ex=B.landExact?B.landExact(lat,lng):null; if(ex!=null) return ex; var X=window.AlkyonExposure; try{ return !!(X&&X.isLand&&X.isLand(lat,lng)===1); }catch(e){ return false; } }
/* 1.8.3: ρεύμα για την ώρα της μπάρας ώρας: «τώρα» από Copernicus (ή Open-Meteo), άλλες ώρες από την ωριαία πρόγνωση του Open-Meteo (έως 5 μέρες) */
function curHourSel(){ var wm=window.AlkyonWindMap, hr=null; try{ hr=wm&&wm.shown&&wm.shown()&&wm.hour?wm.hour():null; }catch(e){} if(!hr) return null; var ms=Date.parse(hr+(hr.length<=16?':00Z':'Z')); return isFinite(ms)&&Math.abs(ms-Date.now())>90*60e3?ms:null; }
function curEff(q){ if(!q) return null; var sel=curHourSel(); if(sel==null) return q.current||null; var hh=q.hourly; if(!hh||!hh.time) return null;
  var best=-1, bd=1e15; for(var i=0;i<hh.time.length;i++){ var d=Math.abs(Date.parse(hh.time[i]+':00Z')-sel); if(d<bd){ bd=d; best=i; } }
  if(best<0||bd>90*60e3) return null; var v=hh.ocean_current_velocity&&hh.ocean_current_velocity[best], dr=hh.ocean_current_direction&&hh.ocean_current_direction[best];
  return v==null||dr==null?null:{ocean_current_velocity:v,ocean_current_direction:dr}; }
/* 1.8.1: το κοντινότερο ρεύμα (μέχρι ~12 km) για τη μπάρα: {kn, dir (προς τα πού πάει)} */
B.curOn=function(){ return !!cfg.cur; }; /* m-wx-7days-2: η ταινία ώρας γράφει «ρεύματα · λιγότερο βέβαια» από τη μέρα 4 */
function curUnc(){ var sel=curHourSel(); return !!(sel!=null&&B.wxUnc&&B.wxUnc.at(sel).cur); }
B.curNear=function(lat,lon){ if(!cfg.cur||!curData||!curData.length) return null; var best=null, bd=1e9;
  curData.forEach(function(q){ var c=curEff(q); if(!c||c.ocean_current_velocity==null||c.ocean_current_direction==null||q.latitude==null) return; var d=hav({lat:lat,lon:lon},{lat:q.latitude,lon:q.longitude}); if(d<bd){ bd=d; best={kn:c.ocean_current_velocity/1.852,dir:c.ocean_current_direction}; } });
  return bd<12000?best:null; };
function currents(force){
  clearTimeout(curT); if(!map) return;
  if(!cfg.cur){ if(ov.cur){ map.removeLayer(ov.cur); ov.cur=null; try{ window.dispatchEvent(new Event('alkyon-curs')); }catch(e){} } curKey=''; return; }
  curT=setTimeout(function(){ if(!map||!cfg.cur) return; var b=map.getBounds(), z=map.getZoom(), la=[], lo=[], NY=document.body.classList.contains('mapclean')?3:4, NX=3; /* 1.6.1: 12 βέλη αντί για 20 · 1.8.6: 9 στον καθαρό χάρτη */
    var key=b.getSouth().toFixed(2)+b.getWest().toFixed(2)+b.getNorth().toFixed(2)+b.getEast().toFixed(2)+new Date().getHours(); if(key===curKey&&!force) return; curKey=key;
    /* v31z526: σημεία μόνο στον ελεύθερο χώρο του χάρτη (όχι κάτω από τα κουμπιά πάνω, τη στήλη δεξιά, τη μπάρα ώρας κάτω) */
    var sz=map.getSize(), dk=document.getElementById('ndMapDock'), x0=70, x1=sz.x-78, y0=Math.min(sz.y*0.3,175), y1=sz.y-((dk&&!dk.hidden&&dk.offsetHeight)?dk.offsetHeight+110:150);
    if(y1-y0<120){ y0=sz.y*0.2; y1=sz.y*0.8; }
    /* 1.6.9: όχι βέλος ρεύματος πάνω σε ψάρι/σημείο: μετακινείται λίγο, αλλιώς παραλείπεται */
    var mcR=lmEl.getBoundingClientRect(), occ=[].map.call(lmEl.querySelectorAll('.mk.fish,.mk.spot i,.dlbl'),function(e){ var r=e.getBoundingClientRect(); return [r.left-mcR.left,r.top-mcR.top,r.right-mcR.left,r.bottom-mcR.top]; });
    try{ var cl0=window.AK&&window.AK.crossLL; if(cl0){ var cp0=map.latLngToContainerPoint(cl0); occ.push([cp0.x-34,cp0.y-34,cp0.x+34,cp0.y+34]); } }catch(e){} /* 1.14.60: ούτε πάνω στον σταυρό ή στους αριθμούς βάθους */
    function hit(px,py){ return occ.some(function(o){ return px+28>o[0]-4&&px-28<o[2]+4&&py+26>o[1]-4&&py-22<o[3]+4; }); }
    for(var i=0;i<NY;i++) for(var j=0;j<NX;j++){ var cx0=x0+(x1-x0)*(j+0.5)/NX, cy0=y0+(y1-y0)*(i+0.5)/NY;
      if(hit(cx0,cy0)){ var mv=[[0,-50],[0,50],[-55,0],[55,0]].filter(function(d){ return !hit(cx0+d[0],cy0+d[1]); })[0]; if(!mv) continue; cx0+=mv[0]; cy0+=mv[1]; }
      var q=map.containerPointToLatLng([cx0,cy0]);
      /* 1.2.2: όχι βέλη πάνω στη στεριά: παραλείπονται τα σημεία της στεριάς, και το μοντέλο ρωτιέται για το κελί θάλασσας */
      var X=window.AlkyonExposure, ld=-1; try{ ld=X&&X.isLand?X.isLand(q.lat,q.lng):-1; }catch(e){} if(ld===1) continue; la.push(q.lat.toFixed(3)); lo.push(q.lng.toFixed(3)); }
    if(!la.length){ if(ov.cur){ map.removeLayer(ov.cur); ov.cur=null; } return; }
    /* 1.2.2: δύο μοντέλα: στη Μεσόγειο προτιμάται το Copernicus Μεσογείου (~4 km, με αφομοίωση μετρήσεων, πιο ακριβές εδώ)· όπου δεν έχει τιμή, το Open-Meteo (παγκόσμιο, ~8 km) */
    var med=la.some(function(x,i){ return +x>30&&+x<46.5&&+lo[i]>-6&&+lo[i]<37; }), SK='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
    var cmP=med?fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/water-clarity?mode=curgrid&pts='+la.map(function(x,i){ return x+','+lo[i]; }).join(';'),{headers:{apikey:SK,Authorization:'Bearer '+SK}}).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }):Promise.resolve(null);
    cmP=Promise.race([cmP,new Promise(function(res){ setTimeout(function(){ res(null); },7000); })]);   /* αν αργεί το Copernicus, δείχνει το Open-Meteo */
    var omP=fetch('https://marine-api.open-meteo.com/v1/marine?latitude='+la.join(',')+'&longitude='+lo.join(',')+'&current=ocean_current_velocity,ocean_current_direction&hourly=ocean_current_velocity,ocean_current_direction&forecast_days=7&timezone=GMT&cell_selection=sea').then(function(r){ if(!r.ok) throw 0; return r.json(); }).catch(function(){ return null; });
    Promise.all([omP,cmP]).then(function(rr){ var j=rr[0], cm=rr[1]; if(!j&&!(cm&&cm.pts)) throw 0;
      if(!map||!cfg.cur) return; var a=j?(Array.isArray(j)?j:[j]):la.map(function(x,i){ return {latitude:+x,longitude:+lo[i]}; });
      a.forEach(function(q,qi){ var c2=cm&&cm.pts&&cm.pts[qi]; if(!q) return; if(c2&&c2.kn!=null){ q.current={ocean_current_velocity:c2.kn*1.852,ocean_current_direction:c2.dir}; q.src='cmems'; } else q.src='om'; if(la[qi]!=null){ q.latitude=+la[qi]; q.longitude=+lo[qi]; } }); curData=a; var n=curRender();
      if(!n&&force&&curHourSel()==null) B.toast(T('Δεν υπάρχουν δεδομένα ρευμάτων εδώ (μόνο ανοιχτή θάλασσα).','No current data here (open sea only).'));
    }).catch(function(){ curKey=''; if(force) B.toast(T('Τα ρεύματα δεν φορτώθηκαν. Χρειάζεται σύνδεση.','Currents did not load. Needs a connection.')); }); },force?0:500);
}
function curRender(){ if(!map||!cfg.cur) return 0; if(ov.cur) map.removeLayer(ov.cur); ov.cur=L.layerGroup().addTo(map); var n=0, a=curData||[], cu4=curUnc();
      a.forEach(function(q,qi){ var c=curEff(q); if(!c||c.ocean_current_velocity==null||c.ocean_current_direction==null) return; var kn=c.ocean_current_velocity/1.852; if(kn<0.05) return; n++;
        /* το βέλος στο σημείο της θάλασσας που ζητήθηκε, όχι στο κέντρο του κελιού του μοντέλου (~8 km, μπορεί να πέφτει στη στεριά) */
        var cls=kn>=1?'strong':kn>=0.4?'mid':'weak';
        L.marker([q.latitude,q.longitude],{interactive:false,keyboard:false,icon:L.divIcon({className:'mk cur '+cls+(cu4?' unc':''),iconSize:null,html:'<div class="cw"><i style="transform:rotate('+Math.round(c.ocean_current_direction)+'deg)"><svg viewBox="0 0 24 24"><path d="M12 20V5M6 10l6-6 6 6"/></svg></i><b>'+(cu4?'≈ ':'')+B.num(kn,kn<1?1:0)+'<small> kn</small></b></div>'})}).addTo(ov.cur); });
      try{ window.dispatchEvent(new Event('alkyon-curs')); }catch(e){}
  curClear(); return n; }
/* m-map-wxcard-c Β15: βέλος ρεύματος κάτω από τον σταυρό ή τις ετικέτες του κρύβεται, και όσο κινείται ο χάρτης. Το curData δεν αλλάζει (το διαβάζει το curNear) */
var ccT=0; function curClear(){ ccT=0; if(!map||!ov.cur) return; var o=document.body.classList.contains('wxcardon')&&!document.body.classList.contains('nocross')?B.crossXY:null; if(o&&o.rot) o=map.latLngToContainerPoint(crossLLNow()); try{ ov.cur.eachLayer(function(m){ var e=m.getElement&&m.getElement(); if(!e) return; var p=map.latLngToContainerPoint(m.getLatLng()); e.style.visibility=o&&Math.abs(p.x-o.x)<62&&Math.abs(p.y-o.y)<66?'hidden':''; }); }catch(e){} }
function curClearSoon(){ if(!ccT&&ov.cur) ccT=setTimeout(curClear,90); } window.addEventListener('alkyon-wxcard',curClearSoon);
var curHrT=null; window.addEventListener('alkyon-windhour',function(){ if(!cfg.cur||!curData.length) return; clearTimeout(curHrT); curHrT=setTimeout(curRender,60); });


/* ---------- κάρτα σημείου: πατάς στον χάρτη με άνεμο ή κύμα ανοιχτό → άνεμος · κύμα · βάθος σε μία καθαρή κάρτα (v31z519) ---------- */
window.ALKYON_TAPCARD=true;
var wcLL=null, wcEl=null, wcHr=null, wcDep={};
function wcHour(){ var W=window.AlkyonWindMap, t=wcHr||(W&&W.hour&&W.hour()); if(!t) return T('τώρα','now'); try{ return new Date(Date.parse(t+(t.length<=16?':00Z':'Z'))).toLocaleString(EN?'en-GB':'el-GR',{weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}); }catch(e){ return ''; } }
var wcMk=null;
function wcClose(){ if(wcMk&&map){ map.removeLayer(wcMk); wcMk=null; } wcLL=null; if(wcEl){ wcEl.remove(); wcEl=null; } var W=window.AlkyonWindMap, S2=window.AlkyonSeaState; try{ W&&W.clearTap&&W.clearTap(); }catch(e){} try{ S2&&S2.clearTap&&S2.clearTap(); }catch(e){} var D=document.getElementById('ndMapDock'); if(D&&D._sync) D._sync(); }
var wcAny=false; function wcSea(){ var S2=window.AlkyonSeaState; if(!wcLL||(!seaOn()&&!wcAny)||!S2||!S2.pointInfo) return null; var r=null; try{ r=S2.pointInfo(wcLL.lat,wcLL.lng); }catch(e){ r=null; }
  /* m-topcard-fix #6 (επιλογή Α): κύριος αριθμός = ίδια πηγή και ώρα με την πάνω κάρτα (μοντέλο, seriesAt στην ώρα του χάρτη)· η εκτίμηση ακτής μένει ως δεύτερη γραμμή */
  try{ var sw=S2.seriesAt?S2.seriesAt(wcLL.lat,wcLL.lng):null, W=window.AlkyonWindMap, hr=W&&W.hour?W.hour():null, k=-1;
    if(sw&&sw.t){ var key=hr?String(hr).slice(0,13):''; for(var i=0;i<sw.t.length;i++){ if(String(sw.t[i]).slice(0,13)===key){ k=i; break; } } }
    if(k>=0&&sw.h[k]!=null){ var o={}; for(var q in (r||{})) o[q]=r[q]; if(r&&r.hs>=0&&Math.abs(r.hs-sw.h[k])>=0.05) o.coastHs=r.hs; o.hs=sw.h[k]; if(sw.tp&&sw.tp[k]>0) o.period=sw.tp[k]; if(sw.dir&&sw.dir[k]!=null) o.wdir=sw.dir[k]; var SC=window.AlkyonSeaCore; if(SC&&SC.levelOf) o.level=SC.levelOf(o.hs); else if(r&&r.level!=null&&o.coastHs==null) o.level=r.level; else { var lim=[0.1,0.5,1.25,2.5,4,6,9,14]; o.level=lim.filter(function(x){ return x<o.hs; }).length; } o.model=true; return o; } }catch(e){}
  return r; }
function wcCur(){ if(!cfg.cur||!curData||!curData.length||!wcLL) return null; var best=null, bd=1e9; if(isLandAt(wcLL.lat,wcLL.lng)) return null; curData.forEach(function(q){ var c=curEff(q); if(!c||c.ocean_current_velocity==null) return; var d=hav({lat:wcLL.lat,lon:wcLL.lng},{lat:q.latitude,lon:q.longitude}); if(d<bd){ bd=d; best=c; } }); return best&&bd<15000?best:null; }
function wcArrow(dir,color){ return '<svg viewBox="0 0 24 24" class="wcar" style="transform:rotate('+Math.round(dir)+'deg)"><path d="M12 3v16M6 13l6 6 6-6" stroke="'+color+'" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
function wcDraw(){
  if(!wcLL){ if(wcEl){ wcEl.remove(); wcEl=null; } return; }
  if(!windOn()&&!seaOn()&&!(B.sst&&B.sst.on())){ wcClose(); return; }
  var D=window.AlkyonMapDock&&window.AlkyonMapDock(); if(!D) return;
  if(!wcEl||!wcEl.isConnected){ wcEl=h('div',{id:'wxCard',role:'region','aria-label':T('Καιρός στο σημείο','Weather at this point'),'aria-live':'polite'}); D.insertBefore(wcEl,D.firstChild); }
  var W=window.AlkyonWindMap, U=window.AlkyonUnits, v=W&&W.sample?W.sample(wcLL.lat,wcLL.lng):null, r=wcSea(), cur=wcCur();
  function cell(lab,ic,big,sub,sub2,color,sub3){ return h('div',{class:'wcc'},h('small',{text:lab}),h('div',{class:'wcv'},ic?h('span',{html:ic}):null,h('b',{text:big,style:color?'color:'+color:''})),sub?h('span',{class:'wcs',text:sub}):null,sub2?h('span',{class:'wcs',text:sub2}):null,sub3?h('span',{class:'wcs wcs3',text:sub3}):null); }
  var cw;
  if(v){ var kn=v.sp, bf=U&&U.bft?U.bft(kn):null, main=U?U.wind(kn):Math.round(kn)+' kn', alt=(U&&U.cfg&&U.cfg.wind==='kn')?(bf!=null?bf+' Bft':''):Math.round(kn)+' kn', c=W.col?W.col(kn):'#4f9fd8';
    cw=cell(T('Άνεμος','Wind'),wcArrow(v.dir,c),main,COMP[Math.round((((v.dir%360)+360)%360)/45)%8]+' '+Math.round(v.dir)+'°'+(alt?' · '+alt:'')); }
  else cw=cell(T('Άνεμος','Wind'),'',' –',windOn()?T('εκτός περιοχής','outside the area'):'',null);
  if(!windOn()&&!v) cw=h('button',{type:'button',class:'wcc wcoff',onclick:function(){ setWind(true); setTimeout(wcDraw,1500); }},h('small',{text:T('Άνεμος','Wind')}),h('b',{text:'+'}),h('span',{class:'wcs',text:T('Άνοιξε τον άνεμο','Turn wind on')}));
  var cs;
  if(r&&r.hs>=0){ var LV=window.AlkyonSeaState.levels||[], lv=LV[r.level]||{}, g=window.AlkyonSeaState.grad?window.AlkyonSeaState.grad(r.hs):null, gc=g?'rgb('+g.map(Math.round).join(',')+')':'';
    cs=cell(T('Κύμα','Waves'),r.wdir!=null?wcArrow(r.wdir,'#4aa8e0'):'',(U&&U.wave?U.wave(r.hs):B.num(r.hs,1)+' m'),(EN?(lv.en||'').split(' /')[0]:(lv.el||'').split(' ')[0])||'',(r.period>0?Math.round(r.period)+' s':'')+(r.wdir!=null?(r.period>0?' · ':'')+T('από ','from ')+COMP[Math.round((((r.wdir%360)+360)%360)/45)%8]:''),null); /* m-map-wxcard-d (Dinos 25/12 18:05): η εκτίμηση ακτής έγραφε 0,0 m με 2,3 m ανοιχτά → κρυφή ώσπου να διορθωθεί ο υπολογισμός (θέμα 8) */
    var ln=cs.querySelector('.wcs'); if(ln&&gc){ ln.classList.add('wclv'); ln.style.setProperty('--lv',gc); }
    /* wave-one (Στάδιο Β): η ίδια «ανοιχτά» τιμή με την Πρόγνωση (best_match στο σημείο), όταν διαφέρει > 0,2 m από την εκτίμηση ακτής */
    try{ var wo=B.waveNow?B.waveNow(wcLL.lat,wcLL.lng,Date.now()):null; if(B.waveDay&&!wo){ var ll0=wcLL; B.waveDay(ll0.lat,ll0.lng).then(function(m){ if(m&&wcEl&&wcLL===ll0) wcDraw(); }); } if(wo&&Math.abs(r.hs-wo.open)>0.2&&ln) ln.textContent+=' · '+T('ανοιχτά ','offshore ')+B.num(wo.open,1)+' m'; }catch(e){} }
  else if(seaOn()){ var S3=window.AlkyonSeaState, mm=S3&&S3.modelAt?S3.modelAt(wcLL.lat,wcLL.lng):null;
    if(mm&&mm.h>=0){ var LV3=S3.levels||[], li=0; for(var q=0;q<LV3.length;q++){ if(mm.h<LV3[q].max){ li=q; break; } } var lv3=LV3[li]||{}, g3=S3.grad?S3.grad(mm.h):null;
      cs=cell(T('Κύμα','Waves'),mm.dir!=null?wcArrow(mm.dir,'#4aa8e0'):'',(U&&U.wave?U.wave(mm.h):B.num(mm.h,1)+' m'),(EN?(lv3.en||'').split(' /')[0]:(lv3.el||'').split(' ')[0])||'',(mm.tp>0?Math.round(mm.tp)+' s · ':'')+T('ανοιχτά','offshore'));
      var ln3=cs.querySelector('.wcs'); if(ln3&&g3){ ln3.classList.add('wclv'); ln3.style.setProperty('--lv','rgb('+g3.map(Math.round).join(',')+')'); } }
    else cs=cell(T('Κύμα','Waves'),'','–',T('χωρίς δεδομένα εδώ','no data here'),null); }
  else cs=h('button',{type:'button',class:'wcc wcoff',onclick:function(){ setSeaSt(true); setTimeout(wcDraw,2500); }},h('small',{text:T('Κύμα','Waves')}),h('b',{text:'+'}),h('span',{class:'wcs',text:T('Άνοιξε το κύμα','Turn waves on')}));
  var key=wcLL.lat.toFixed(4)+','+wcLL.lng.toFixed(4), dep=r&&isFinite(r.depth)&&!(B.landPtNow&&B.landPtNow(wcLL.lat,wcLL.lng).k==='edge')?Math.round(r.depth):wcDep[key];
  if(dep===undefined&&B.depthAt){ wcDep[key]=null; B.depthAt(wcLL.lat,wcLL.lng).then(function(x){ wcDep[key]=x!=null?Math.round(x):'none'; if(wcLL&&wcLL.lat.toFixed(4)+','+wcLL.lng.toFixed(4)===key) wcDraw(); }).catch(function(){}); }
  var me=fixNow||B.lastPos(), fromMe=me?dtFmt(hav(me,{lat:wcLL.lat,lon:wcLL.lng})):'';
  var cd=cell(T('Βάθος','Depth'),'',dep==null?'…':dep==='none'?'–':'~'+dep+' m',r&&isFinite(r.distKm)?T('ακτή ','shore ')+(r.distKm<1?Math.round(r.distKm*1000)+' m':B.num(r.distKm,1)+' km'):'',fromMe?T('από εσένα ','from you ')+fromMe:'');
  /* 1.8.3: πάνω στη στεριά δεν υπάρχει βάθος, κύμα ούτε ρεύμα */
  var onLand=isLandAt(wcLL.lat,wcLL.lng); if(onLand){ cs=cell(T('Κύμα','Waves'),'','–',T('στεριά','land'),null); cd=cell(T('Βάθος','Depth'),'','–',T('στεριά','land'),fromMe?T('από εσένα ','from you ')+fromMe:''); }
  var foot=h('div',{class:'wcf'});
  var sbd=!onLand&&B.seabedAt?B.seabedAt(wcLL.lat,wcLL.lng):null; if(sbd) foot.append(h('span',{class:'wcsst',html:'<i style="background:'+(sbd.slope>=25?'#d63a3a':sbd.slope>=12?'#f08c30':sbd.slope>=5?'#ffd23f':'#8a96a3')+'"></i><span>'+(sbd.slope>=5?T('Drop-off · ','Drop-off · '):T('Βυθός · ','Seabed · '))+Math.round(sbd.slope)+T(' m/100 m',' m/100 m')+'</span>'}));
  var sv=!onLand&&B.sstAt?B.sstAt(wcLL.lat,wcLL.lng):null; if(sv!=null){ var U2=window.AlkyonUnits; foot.append(h('span',{class:'wcsst',html:'<i style="background:rgb('+(B.sst.color?B.sst.color(0.5).map(Math.round).join(','):'64,182,180')+')"></i><span>'+T('Νερό ','Water ')+(U2&&U2.temp?U2.temp(sv,1):B.num(sv,1)+'°C')+'</span>'})); }
  if(cur){ var ck=cur.ocean_current_velocity/1.852; foot.append(h('span',{class:'wccur',html:wcArrow((cur.ocean_current_direction+180)%360,'#5bc0de')+'<span>'+T('Ρεύμα ','Current ')+B.num(ck,1)+' kn '+T('προς ','to ')+COMP[Math.round(cur.ocean_current_direction/45)%8]+'</span>'})); }
  wcEl.replaceChildren(
    h('div',{class:'wch'},h('b',{text:T('Σημείο','Point')}),h('span',{text:wcHour()}),h('button',{type:'button',class:'wcmore',text:T('Λεπτομέρειες ›','Details ›'),onclick:function(){ wcSheet(); }}),h('button',{type:'button',class:'wcx','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:wcClose})),
    h('div',{class:'wcg'},cw,cs,cd)); if(foot.children.length) wcEl.append(foot);
  if(B.section){ var sLL=wcLL; wcEl.append(h('button',{type:'button',class:'wcsect',text:T('Τομή βυθού από εδώ ›','Seabed section from here ›'),onclick:function(){ wcClose(); B.section.open(sLL.lat,sLL.lng); }})); } /* shore-section 1.14.214 */
  if(D._sync) D._sync();
}
function wcSheet(P,into){ /* P = ptRead() της κάρτας σημείου (m-map-tapcard)· χωρίς P μένει όπως ήταν */
  if(!wcLL) return; var W=window.AlkyonWindMap, U=window.AlkyonUnits, v=W&&W.sample?W.sample(wcLL.lat,wcLL.lng):null, r=wcSea(), rows=[], f1=function(x){ return B.num(x,1); }, Wd=function(k){ return U?U.wind(k):Math.round(k)+' kn'; }, dn=function(d){ return COMP[Math.round((((d%360)+360)%360)/45)%8]; };
  function row(a,b){ rows.push(h('div',{class:'wcr'},h('span',{text:a}),h('b',{text:b}))); }
  row(T('Ώρα','Time'),wcHour()); row(T('Θέση','Position'),wcLL.lat.toFixed(5)+', '+wcLL.lng.toFixed(5));
  var PF2=P&&P.s&&B.wxTop?B.wxTop.fmt:null, lim=function(v,l,f){ return v==null?'–':f(v)+' · '+T('όριο ','limit ')+f(l)+(v>l?' ✕':''); }; if(P&&P.dist) row(T('Από εσένα','From you'),P.dist); if(P&&P.land) r=null;
  if(v){ row(T('Άνεμος','Wind'),dn(v.dir)+' '+Math.round(v.dir)+'° · '+Wd(v.sp)+(U&&U.cfg&&U.cfg.wind!=='kn'?' ('+Math.round(v.sp)+' kn)':'')+(PF2?' · '+T('όριο ','limit ')+PF2.wind(P.L.wind)+(P.w>P.L.wind?' ✕':''):''));
    var oH=W&&W.hour&&W.hour(), oN=oH&&Date.parse(oH+(oH.length<17?':00Z':'Z'))===Math.floor(Date.now()/3600000)*3600000, ob=oN&&W.obsNear?W.obsNear(wcLL.lat,wcLL.lng,P&&P.L||(B.limits?B.limits():null)):null; if(ob){ var ot=new Date(ob.t); row(T('Σταθμός, μέτρηση ','Station, observed ')+B.pad(ot.getHours())+':'+B.pad(ot.getMinutes()),ob.name.split(',')[0]+' ('+Math.round(ob.dist)+' km) · '+(ob.dir!=null?dn(ob.dir)+' ':'')+Wd(ob.sp)+(ob.gust!=null?' · '+T('ριπές ','gusts ')+Wd(ob.gust):'')+(ob.over?' · '+T('πάνω από το όριό σου','over your limit')+' ✕':'')); } /* m-map-obs-verdict: χωριστή γραμμή· δεν αλλάζει την πρόγνωση */
    if(PF2) row(T('Ριπές','Gusts'),lim(P.g,P.L.gust,PF2.wind));
    var all=W.sampleAll?W.sampleAll(wcLL.lat,wcLL.lng):[]; if(all.length>1) row(T('Μοντέλα ανέμου','Wind models'),all.map(function(a){ return a.name+' '+Wd(a.sp!=null?a.sp:(a.v&&a.v.sp)||0); }).join(' · ')); }
  if(PF2&&!P.land) row(T('Κύμα ανοιχτά','Offshore waves'),lim(P.h,P.L.wave,PF2.wave));
  if(r&&r.hs>=0){ var lv=(window.AlkyonSeaState.levels||[])[r.level]||{};
    if(PF2) row(T('Θάλασσα','Sea'),((EN?lv.en:lv.el)||'–')+(r.unc?T(' · αβέβαιο',' · uncertain'):'')); else row(T('Κύμα','Waves'),'≈ '+f1(r.hs)+' m'+(r.model!==true&&r.hi-r.lo>=0.1?' ('+f1(r.lo)+'–'+f1(r.hi)+')':'')+' · '+((EN?lv.en:lv.el)||'')+(r.unc?T(' · αβέβαιο',' · uncertain'):''));
    if(r.period>0) row(T('Περίοδος','Period'),'~'+Math.round(r.period)+' s');
    if(r.wdir!=null) row(T('Κατεύθυνση κύματος','Wave direction'),T('από ','from ')+dn(r.wdir));
    if(isFinite(r.windSea)) row(T('Κύμα ανέμου','Wind sea'),f1(r.windSea)+' m'+(r.tWind>0?' / '+Math.round(r.tWind)+' s':'')+(isFinite(r.fetchKm)?' · fetch '+(r.fetchKm<10?f1(r.fetchKm):Math.round(r.fetchKm))+' km':'')+(isFinite(r.dur)?' · '+(r.dur>=24?'24+':Math.round(r.dur))+' h':''));
    if(r.swell) row('Swell',f1(r.swellEff)+' m'+(r.tSwell>0?' / '+Math.round(r.tSwell)+' s':'')+' · '+T('από ','from ')+dn(r.swell.dir)+(r.swell.h>r.swellEff+0.05?T(' (ανοιχτά ',' (offshore ')+f1(r.swell.h)+' m)':'')); else if(r.noSwell) row('Swell',T('λείπουν στοιχεία. Δείχνει το κύμα ανοιχτά, εδώ μπορεί να διαφέρει','no data. Showing the offshore waves, conditions here may differ')); /* m-map-swell */
    if(r.byModel&&!PF2) row(T('Το ύψος βγήκε','Height taken'),T('από το κύμα ανοιχτά','from the offshore waves')); /* m-coastwave-2: αλλιώς «κύμα ανέμου + swell» δεν βγάζουν τον αριθμό */
    if(r.model&&r.model.length) row(T('Μοντέλα κύματος','Wave models'),r.model.map(function(m){ return f1(m.h); }).join(' / ')+' m · '+T('βάρος ','weight ')+Math.round(100*r.wModel)+'%');
    if(isFinite(r.depth)&&!(P&&pt&&pt.dep!=null)) row(T('Βάθος','Depth'),'~'+Math.round(r.depth)+' m'+(r.capped?T(' (περιορίζει το κύμα)',' (limits the waves)'):''));
    if(isFinite(r.distKm)) row(T('Απόσταση από ακτή','Distance to shore'),r.distKm<1?Math.round(r.distKm*1000)+' m':f1(r.distKm)+' km'); }
  if(P&&!P.land&&!P.nod&&pt&&pt.dep!=null) row(T('Βάθος χάρτη','Chart depth'),'≈ '+(U&&U.depth?U.depth(Math.round(pt.dep*10)/10):B.num(pt.dep,1)+' m'));
  var sb2=!isLandAt(wcLL.lat,wcLL.lng)&&B.seabedAt?B.seabedAt(wcLL.lat,wcLL.lng):null; if(sb2) row(T('Κλίση βυθού','Seabed slope'),Math.round(sb2.slope)+T(' m/100 m',' m/100 m'));
  var sv2=B.sstAt?B.sstAt(wcLL.lat,wcLL.lng):null; if(sv2!=null) row(T('Θερμοκρασία νερού','Water temperature'),B.num(sv2,1)+' °C'+T(' (μοντέλο, επιφάνεια)',' (model, surface)'));
  var cur=wcCur(); if(cur) row(T('Ρεύμα','Current'),f1(cur.ocean_current_velocity/1.852)+' kn '+T('προς ','to ')+dn(cur.ocean_current_direction)+(cur.src==='cmems'?T(' (Copernicus Μεσογείου, ~4 km)',' (Copernicus Mediterranean, ~4 km)'):T(' (Open-Meteo, ~8 km)',' (Open-Meteo, ~8 km)'))+(curUnc()?T(' · λιγότερο βέβαιο',' · less certain'):''));
  var LV=(window.AlkyonSeaState&&window.AlkyonSeaState.levels)||[], G=window.AlkyonSeaState&&window.AlkyonSeaState.grad;
  var leg=h('div',{class:'wcleg'},LV.map(function(l){ var hh=l.max>100?3:l.max*0.75, g=G?G(hh):[128,128,128]; return h('span',{},h('i',{style:'background:rgb('+g.map(Math.round).join(',')+')'}),h('b',{text:EN?l.en.split(' /')[0]:l.el.split(' ')[0]}),h('small',{text:EN?l.ren:l.r})); }));
  var bd=h('div',null,P?h('p',{class:'ptsv v-'+P.cl},P.ic?h('span',{class:'ptst '+P.cl,'aria-hidden':'true',text:P.ic}):null,h('span',{},h('b',{text:P.t}),h('small',{text:(P.zone&&P.cl!=='zo'?'⚠ '+T('Ζώνη περιορισμού','Restricted zone')+' · ':'')+P.sub}))):null,h('div',{class:'wcrows'},rows));
  if(P&&!P.land){ if(P.zone) bd.append(h('button',{type:'button',class:'btn full ptsz',text:T('Κανόνες ζώνης ›','Zone rules ›'),onclick:function(){ B.closeSheet(); setTimeout(function(){ P.zone.open(); },260); }})); if(B.section) bd.append(h('button',{type:'button',class:'btn full',text:T('Τομή βυθού από εδώ ›','Seabed section from here ›'),onclick:function(){ B.closeSheet(); setTimeout(ptSect,260); }})); } if(LV.length) bd.append(h('h4',{class:'wcsh',text:T('Κατηγορίες θάλασσας (WMO)','Sea categories (WMO)')}),leg);
  if(!into) B.sheet({title:P?T('Επιλεγμένο σημείο','Selected point'):T('Καιρός στο σημείο','Weather at this point'),body:bd}); bd.append(
    h('p',{class:'note',text:P?T('Εκτίμηση από μοντέλα (Open-Meteo) και βάθη EMODnet, έως 10 km από την ακτή. Ενδεικτικό, δεν είναι ναυτικό όργανο.','Estimate from models (Open-Meteo) and EMODnet depths, up to 10 km offshore. Indicative, not a navigation instrument.'):T('Εκτίμηση από μοντέλα (Open-Meteo) και βάθη EMODnet, έως 10 km από την ακτή. Κοντά στην ακτή το πραγματικό κύμα μπορεί να είναι ψηλότερο: δες και το κύμα ανοιχτά και το επίσημο δελτίο. Ενδεικτικό, δεν είναι ναυτικό όργανο.','Estimate from models (Open-Meteo) and EMODnet depths, up to 10 km offshore. Near the shore the real waves may be higher: also check the offshore waves and the official forecast. Indicative, not a navigation instrument.')}));
  if(P&&!P.land) bd.append(h('p',{class:'note',text:T('Κοντά στην ακτή ίσως πιο ψηλό κύμα από το «Κύμα ανοιχτά».','Near the shore, waves may be higher than “Offshore waves”.')}));
  if(into){ into.replaceChildren.apply(into,[].slice.call(bd.childNodes)); return into; } return bd;
}
/* m-map-wxcard-d (Dinos 25/12 17:52 «όταν πατάς σε σημείο η κάρτα κρύβει τον καιρό»· Ε5.7): με τη νέα κάτω κάρτα το πάτημα φέρνει το σημείο κάτω από τον σταυρό, ίδια ώρα και ζουμ, και η ΙΔΙΑ κάρτα δείχνει τον καιρό του. «Πίσω» για 8″ */
var tcT=0; function tapCross(ll){ if(!map||Date.now()-tcT<500) return; tcT=Date.now(); mcFrozen=null; /* το ίδιο πάτημα έρχεται και από τον άνεμο και από το κύμα */ ckStop(); var z=map.getZoom(), was=crossLLNow()||map.getCenter(); wcClose(); setFollow(false); map.panTo(underCross(ll,z),{animate:true,duration:.25});
  B.toast(T('Ο καιρός στο σημείο που πάτησες.','Weather at the point you tapped.'),8000,{label:T('Πίσω','Back'),fn:function(){ try{ ckStop(); map.panTo(crossCen(was,map.getZoom()),{animate:true,duration:.25}); }catch(e){} }}); }
/* ---------- m-map-tapcard (Dinos 26/12 03:32, mockup και κώδικας «Ναι» 04:12) ----------
   Πάτημα στον χάρτη (καθαρός χάρτης με την κάτω κάρτα, ΟΧΙ σε έξοδο) → μικρή κάρτα δίπλα στο σημείο. Ο χάρτης μένει ακίνητος, η κάτω κάρτα μένει στον σταυρό.
   Η κρίση βγαίνει μόνο από το B.wxTop.seriesFor (ίδιοι κανόνες με τον σταυρό)· «✓» ποτέ όσο κάτι φορτώνει, λείπει, είναι παλιό, στεριά, ζώνη ή ρηχά κάτω από 5 m. */
var pt=null, ptEl=null, ptN=0, ptLast=null, ptRaf=0, ptShallow=5;
function ptTrip(){ var c=document.body.classList; return c.contains('ontrip')||c.contains('maptrip'); }
B.tapCardOn=function(){ return document.body.classList.contains('wxcardon')&&!ptTrip(); };
B.ptOpen=function(){ return !!pt; };
function ptOk(){ var c=document.body.classList; return c.contains('mapon')&&c.contains('wxcardon')&&!ptTrip()&&!c.contains('mappick')&&!c.contains('replaying')&&!c.contains('ruling')&&!c.contains('secton'); }
function ptIn(p,r){ var x=p[0], y=p[1], c=false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var a=r[i], b=r[j]; if((a[0]>x)!==(b[0]>x)&&y<(b[1]-a[1])*(x-a[0])/(b[0]-a[0])+a[1]) c=!c; } return c; }
function ptRings(p){ if(!p||!p.length) return []; if(typeof p[0][0]==='number') return [p]; if(typeof p[0][0][0]==='number') return p; var o=[]; p.forEach(function(q){ o=o.concat(ptRings(q)); }); return o; }
/* όλες οι πηγές ζωνών στο σημείο· η πιο αυστηρή πρώτη. Ό,τι σήμερα δεν ισχύει (zone-rules.js) δεν μετρά. Γυρίζει {z,ok}: ok=false όταν κάποια πηγή ΔΕΝ φορτώθηκε → ποτέ «✓» */
function ptZones(ll){ var L0=function(p){ return Promise.resolve().then(p).catch(function(){}); }, reg=B.region?B.region(ll.lat,ll.lng):null;
  return Promise.all([L0(function(){ return B.loadZones&&B.loadZones(); }),L0(function(){ return B.navWorldZonesFor&&B.navWorldZonesFor(ll.lat,ll.lng); }),L0(function(){ return B.grLocal&&B.grLocal.load(); }),L0(function(){ if(reg!=='cy'||ls.get('alkyon-dls-ok',false)!==true) return; return (B.dlsZones||!B.loadScripts?Promise.resolve():B.loadScripts(['dlsnames.js','dlszones.js'])).then(function(){ return B.dlsZones&&B.dlsZones.ok()?B.dlsZones.load():null; }); })]).then(function(r){
    var ok=reg==='cy'?!!window.ZONES&&(ls.get('alkyon-dls-ok',false)!==true||!!(B.dlsZones&&(!B.dlsZones.ok()||B.dlsZones.active()))):reg==='gr'?!!window.ZONES_GR&&!!window.GR_LOCAL:!!(B.navWorldOk&&B.navWorldOk(ll.lat,ll.lng));
    var q=[ll.lat,ll.lng], md=B.zoneMode?B.zoneMode():null, out=[];
    function add(a,src){ (a||[]).forEach(function(z){ var ru=B.zoneRule?B.zoneRule(z,md):null; if(ru&&ru.k==='ok') return; var st=zState(z); if(st.k==='off') return; if(!ptRings(z.p).some(function(g){ return ptIn(q,g); })) return; out.push({r:src==='dls'||(ru&&ru.k==='info')?1:st.k==='noentry'?3:2,n:z.g||z.n,open:function(){ if(src==='dls') B.dlsZones.sheet(z); else zoneSheet(z,src); }}); }); }
    add(window.ZONES,'cy'); add(window.ZONES_GR,'gr'); add(r[1],'w'); add(B.dlsZones&&B.dlsZones.restr?B.dlsZones.restr():[],'dls');
    try{ var g=B.grLocal&&B.grLocal.check(ll.lat,ll.lng); ((g&&g.hits)||[]).forEach(function(x){ if(x.d>0||x.g.s===0||(x.g.s===1&&!/^spear/.test(md||''))) return; out.push({r:2,n:B.grLocal.gn(x.g),open:function(){ B.grLocal.sheet(x.a); }}); }); }catch(e){}
    try{ var N=window.AlkyonNav; if(N&&N.on()&&N.hits(ll.lat,ll.lng).some(function(f){ return f._s>0; })) out.push({r:1.5,n:'',open:function(){ N.tap(ll.lat,ll.lng); }}); }catch(e){} /* μόνο με ανοιχτούς «Περιορισμούς» */
    return {z:out.sort(function(a,b){ return b.r-a.r; })[0]||null,ok:ok}; }); }
function ptDist(){ var me=fixNow||(B.lastPos&&B.lastPos()), b=pt.ll; if(!me) return ''; var d=hav(me,{lat:b.lat,lon:b.lng}); if(d<30) return T('εδώ είσαι','you are here'); var r=Math.PI/180, y=Math.sin((b.lng-me.lon)*r)*Math.cos(b.lat*r), x=Math.cos(me.lat*r)*Math.sin(b.lat*r)-Math.sin(me.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lng-me.lon)*r);
  return dtFmt(d)+' '+COMP[Math.round(((Math.atan2(y,x)/r+360)%360)/45)%8]; }
/* η κρίση του σημείου για την ώρα του χάρτη → {cl,ic,t,sub,bad,warn, s,i, …} */
function ptRead(){ var X=B.wxTop, o={cl:'na',ic:'…',t:T('Φορτώνει τον καιρό…','Loading the weather…'),sub:'',hot:'',lv:-1}; if(!X||!X.seriesFor) return o;
  var c=pt.ll, off=navigator.onLine===false, s=null, i=-1; try{ s=X.seriesFor(c); i=X.idx(); }catch(e){} var F=X.fmt, dist=ptDist(), dot=function(){ return [].filter.call(arguments,Boolean).join(' · '); };
  o.land=!!((s&&s.land)||isLandAt(c.lat,c.lng)); if(!s||i<0||!(i<s.ms.length)){ o.sub=dist; if(off){ o.ic='–'; o.t=T('Χωρίς σύνδεση','No connection'); } return o; }
  var ms=s.ms[i], hr=F.hour(ms,true), hs=ptHm(ms), U=B.wxUnc&&B.wxUnc.at(ms), ind=!!(U&&U.ind), past=ms<Math.floor(Date.now()/3600000)*3600000, st=null; try{ st=B.crossFc?B.crossFc(c.lat,c.lng,2):null; }catch(e){}
  var cz=X.cause(s,i), lv=X.lvOf?X.lvOf(s,i,cz):s.lv[i]>=0?Math.max(s.lv[i],cz.lv):s.lv[i], k=cz.lv===lv?cz.k:'', L=X.limOf(s,i), ld=!off&&(s.wst==='load'||!!(st&&st.loading)), stale=!!(X.stale&&X.stale())||(s.miss&&s.miss[i]==='o')||!!(s.aged&&s.aged[i]), pAge=st&&st.e?Date.now()-(st.e.ft>0?Math.min(st.e.ft,st.e.at):st.e.at):0; if(st&&st.e&&B.crossFc.old&&B.crossFc.old(st.e)) stale=true; /* ριπές και καταιγίδα από πρόγνωση σημείου άνω των 6 ωρών: ποτέ «✓» */
  o.s=s; o.i=i; o.L=L; o.ms=ms; o.hr=hr; o.w=s.w[i]; o.d=s.d[i]; o.g=s.g[i]; o.h=o.land?null:s.h[i]; o.hd=s.hd[i]; o.tp=s.tp[i]; o.dist=dist; o.ld=ld;
  /* καταιγίδα σε άλλη ώρα της ίδιας μέρας: καμία ώρα της μέρας δεν γράφει σκέτο «✓» (ίδια με την κάτω κάρτα) */
  if(lv===0||k==='night'||(s.aged&&s.aged[i]&&lv<0)){ var dk=B.wxUnc.dayKey(ms), n3=Date.now()-3*3600000; for(var j=0;j<s.ms.length;j++) if(s.ms[j]>n3&&s.code[j]!=null&&s.code[j]>=95&&B.wxUnc.dayKey(s.ms[j])===dk){ lv=1; k='sday'; break; } }
  if((lv===0||k==='night')&&X.sdUnk&&X.sdUnk(s,ms)){ lv=-1; k=''; var sdu=true; } /* m-map-storm-edge: μέρες 5–7, Βροχή ανοιχτή, σημείο χωρίς πρόγνωση καταιγίδας */
  var W={wave:T('κύμα','waves'),wind:T('άνεμος','wind'),gust:T('ριπές','gusts')}, V={wave:[o.h,L.wave,F.wave],wind:[o.w,L.wind,F.wind],gust:[o.g,L.gust,F.wind]}, i2=ind?T('ενδεικτικό','indicative'):'', z=pt.zone;
  function near(){ var v=V[k]; if(k==='obs'&&s.obs&&X.obsMsg) return X.obsMsg(s.obs); if(!v) return k==='steep'?T('Κοντό απότομο κύμα','Short steep sea'):k==='cap'?T('Πιθανή καταιγίδα','Thunderstorm possible'):k==='sday'?T('Καταιγίδα αυτή τη μέρα','Thunderstorm on this day'):k==='obs'?T('Σταθμός κοντά: πάνω από το όριό σου','Nearby station: over your limit'):T('Προσοχή','Caution'); return (v[2](v[0])===v[2](v[1])?T('Στο όριο: ','At your limit: '):T('Κοντά στο όριο: ','Close to your limit: '))+W[k]; }
  function wx(){ return lv===1?(k==='night'?T('Νύχτα, εντός ορίων','Night, within limits'):near()):T('Καιρός εντός ορίων','Weather within limits'); }
  var age=X.offTxt&&X.offTxt(s)?T('καιρός ','weather ')+(X.atTxt(s)||T('παλιός','old')):''; /* m-map-offwx: από το κινητό → γράφεται από πότε είναι, στη θέση της απόστασης */
  if(!age&&stale) age=T('μη πρόσφατα δεδομένα','old data'); hs=age||hs; o.sub=dot(hr,i2,age||dist); o.zone=z||null; o.lv=lv;
  if(o.land){ o.ic='–'; o.t=T('Στεριά','Land'); o.lv=-1; return o; }
  var ed=s.edge?T('ακτή ή βράχια','shore or rocks'):''; o.nod=!!(s.edge||s.unk); /* m-depth-land: κανένα βάθος χάρτη στα βράχια ή χωρίς ακριβή ακτή· το «✕» και το «!» μένουν */
  if(past){ o.ic='–'; o.t=T('Ώρα που πέρασε','Past hour'); o.lv=-1; return o; }
  if(lv===2){ o.cl='bad'; o.ic=''; o.hot=k; var v2=V[k]; o.t=k==='storm'?T('Εκτός: καταιγίδα','Over: thunderstorm'):v2?T('Εκτός: ','Over: ')+W[k]+' '+v2[2](v2[0])+(v2[2](v2[0])===v2[2](v2[1])?T(' · λίγο πάνω από το όριο',' · just over your limit'):T(' · όριο ',' · limit ')+v2[2](v2[1])):T('Εκτός ορίων','Over your limits');
    if(stale) o.sub=dot(T('μη πρόσφατα δεδομένα','old data'),hr,dist); else if(ed) o.sub=dot(ed,hr,dist); return o; } /* το κόκκινο φαίνεται αμέσως και δεν το σκεπάζει τίποτα */
  if(ld) return o;
  if(ed&&!z&&(lv<1||k==='night')){ o.ic='–'; o.t=T('Ακτή ή βράχια · βάθος άγνωστο','Shore or rocks · depth unknown'); o.lv=-1; return o; }
  if(stale&&!(lv===1&&((k&&k!=='night'&&k!=='miss')||(s.miss[i]||'').charAt(0)==='d'))){ /* m-map-offwx Ε6: πραγματικό «!» και «⚡» δεν κρύβονται πίσω από την ηλικία */ var at=X.updAt&&X.updAt(), od=X.oldest?X.oldest(s):0, ho=Math.round(Math.max(at?Date.now()-at:0,od?Date.now()-od:0,pAge)/3600000); o.cl='wa'; o.ic='⚠'; o.t=T('Μη πρόσφατα δεδομένα','Old data'); o.sub=dot(hr,ho>=1?T('πριν '+ho+(ho===1?' ώρα':' ώρες'),ho+' h ago'):'',dist); return o; }
  if(lv<0||k==='miss'){ var mi=s.miss[i]||B.wxUnc.miss(s.w[i],s.g[i],s.h[i],true,s.code[i]), mt=sdu?T('καταιγίδα άγνωστη εδώ','storms unknown here'):mi?X.missTxt(mi):''; o.cl='wa'; o.ic='⚠'; o.t=mi.charAt(0)==='d'?T('Τα μοντέλα διαφωνούν','The models disagree'):off?T('Χωρίς σύνδεση · ελλιπή δεδομένα','No connection · incomplete data'):T('Ελλιπή δεδομένα','Incomplete data'); o.sub=dot(mt,hr,i2,age); return o; }
  if(z){ o.cl='zo'; o.ic='⚠'; o.t=T('Ζώνη περιορισμού','Restricted zone'); o.hot=lv===1?k:''; o.sub=dot(wx(),pt.dep!=null&&pt.dep<ptShallow?T('ρηχά','shallow'):'',ind?i2:'',hs); return o; }
  if(pt.dep!=null&&pt.dep<ptShallow){ o.cl='wa'; o.ic='⚠'; o.hot=lv===1?k:''; o.t=T('Εκτίμηση κοντά στην ακτή','Estimate near the shore'); o.sub=lv===1&&k!=='night'?dot(near(),hs):dot(T('Ίσως πιο ψηλό κύμα','Waves may be higher'),hs); return o; }
  /* βάθος ή ζώνες: φορτώνουν ακόμη ή δεν ελέγχθηκαν → ο καιρός γράφεται, αλλά όχι «✓» */
  if(lv===0||k==='night'){ if(pt.depSt==='load'||pt.zoneSt==='load'){ o.t=T('Ελέγχει βάθος και ζώνες…','Checking depth and zones…'); o.sub=dot(wx(),i2,hs); return o; }
    if(pt.zoneSt==='ok'&&s.unk){ o.cl='wa'; o.ic='⚠'; o.t=T('Άγνωστο βάθος','Depth unknown'); o.sub=dot(wx(),i2,hs); return o; } /* m-depth-land: ακτή κοντά, η ακριβής γραμμή δεν ήρθε */ if(pt.zoneSt!=='ok'||pt.depSt!=='ok'){ o.cl='wa'; o.ic='⚠'; o.t=pt.zoneSt!=='ok'?(pt.depSt!=='ok'?T('Χωρίς έλεγχο βάθους και ζωνών','Depth and zones not checked'):T('Δεν ελέγχθηκαν οι ζώνες','Zones not checked')):T('Άγνωστο βάθος','Depth unknown'); o.sub=dot(wx(),i2,hs); return o; } }
  if(lv===1){ if(k==='night'){ o.cl='ni'; o.ic='☾'; o.t=T('Νύχτα · μέσα στα όριά σου','Night · within your limits'); } else { o.cl='nr'; o.ic=k==='cap'||k==='sday'?'⚡':'!'; o.hot=k; o.t=near(); var m1=s.miss[i]; if(m1&&k!=='sday') o.sub=dot(X.missTxt(m1),age||hr); else if(/fail|slow/.test(pt.zoneSt)) o.sub=dot(T('ζώνες δεν ελέγχθηκαν','zones not checked'),hr); else if(ed) o.sub=dot(ed,hr); } return o; } /* κοντά στο όριο ΚΑΙ λείπει κάτι ή ένα μοντέλο δίνει περισσότερο: γράφεται */
  o.cl=ind?'na':'ok'; o.ic=ind?'✓?':'✓'; o.t=T('Μέσα στα όριά σου','Within your limits'); return o; } /* μέρες 5–7: «✓» σε ουδέτερο χρώμα, όπως στις μέρες της κάτω κάρτας */
function ptHm(ms){ var d=new Date(ms); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function ptVU(t){ var m=/^([≈~\s]*[\d.,]+)\s*(.*)$/.exec(t||''); return m?[m[1],m[2]]:[t||'–','']; }
function ptCell(lab,val,dir,cls){ var v=val==null?['–','']:ptVU(val); return h('span',{class:'ptc'+(cls?' '+cls:'')},h('small',{text:lab}),h('b',{html:(val!=null&&dir!=null&&B.arrowSvg?'<i aria-hidden="true">'+B.arrowSvg((dir+180)%360,'currentColor',15)+'</i>':'')+'<span></span><u></u>'},null)); }
/* m-coast-num: η δική μας εκτίμηση κύματος στο σημείο που πάτησες (B.waveOwn). Μία φόρτωση ανά σημείο */
function ptOwn(o){ if(!B.waveOwn||!o.s||o.land||(o.s&&o.s.edge)||o.h==null||o.ms<Math.floor(Date.now()/3600000)*3600000) return null; if(!pt.own){ pt.own=1; var n=pt.n; B.waveOwnLoad(pt.ll.lat,pt.ll.lng).then(function(k){ if(!pt||pt.n!==n) return; if(k) ptPaint(); else if(k===null) setTimeout(function(){ if(pt&&pt.n===n) pt.own=0; },60000); }); } return B.waveOwn(pt.ll.lat,pt.ll.lng,o.ms,o.h,o.L&&o.L.wave); }
function ptPaint(){ if(!pt||!ptEl) return; var o=ptRead(), own=ptOwn(o), dep0=pt.dep; if(own&&own.warn&&(o.cl==='ok'||o.cl==='ni')){ o.t=(o.cl==='ni'?T('Νύχτα · ','Night · '):'')+B.waveOwnMsg(); o.cl='nr'; o.ic='!'; } if(o.nod) dep0=null; var F=B.wxTop&&B.wxTop.fmt, U=window.AlkyonUnits, sh=dep0!=null&&dep0<ptShallow, dv=dep0==null?null:dep0<10?Math.round(dep0*10)/10:Math.round(dep0), dt=dv==null?null:U&&U.depth?U.depth(dv):B.num(dv,dv<10?1:0)+' m';
  var cells=o.s?[[T('Άνεμος','Wind'),o.w==null?null:F.wind(o.w),o.d,'wind'],[T('Ριπές','Gusts'),o.g==null?null:F.wind(o.g),null,'gust']]:[[T('Άνεμος','Wind'),null],[T('Ριπές','Gusts'),null]]; if(!o.land) cells.push([T('Κύμα ανοιχτά','Offshore waves'),o.h==null?null:F.wave(o.h),o.hd,'wave'],[sh?T('Ρηχά','Shallow'):T('Βάθος','Depth'),dt==null?null:'≈ '+dt,null,'dep']);
  var over=function(k,v,l){ return o.L&&v!=null&&v>l?'bad':o.hot===k||(o.hot==='steep'&&k==='wave')?'warn':''; }, key=JSON.stringify([o.cl,o.ic,o.t,o.sub,cells,o.zone&&1,o.land,o.ld,sh,o.L,pt.depSt,o.nod,own&&own.t]); pt.o=o; if(key===pt.key){ ptPlace(); return; } pt.key=key;
  ptEl.className='ptcard v-'+o.cl; var hd=ptEl._h; hd.ic.textContent=o.ic; hd.ic.hidden=!o.ic; hd.ic.className='ptst '+o.cl; hd.t.textContent=o.t; hd.s.textContent=o.sub; hd.s._full=o.sub; var sy=o.t+(o.zone&&o.cl!=='zo'?', '+T('ζώνη περιορισμού','restricted zone'):'')+', '+(o.s?ptHm(o.ms):''); if(pt.said&&hd.say.textContent!==sy) hd.say.textContent=sy; pt.said=1; /* το πρώτο το διαβάζει η εστίαση στον τίτλο */
  hd.v.replaceChildren(); cells.forEach(function(q){ var c=q[3]==='wind'?over('wind',o.w,o.L.wind):q[3]==='gust'?over('gust',o.g,o.L.gust):q[3]==='wave'?over('wave',o.h,o.L.wave):q[3]==='dep'&&sh?'warn':'', wait=q[1]==null&&(q[3]==='dep'?pt.depSt==='load':o.ld||!o.s), e=ptCell(q[0],q[1],q[2],(c||'')+(wait?' ptw':'')), v=q[1]==null?[wait?'':'–','']:ptVU(q[1]); e.querySelector('b>span').textContent=v[0]; e.querySelector('u').textContent=v[1]; hd.v.append(e,' '); }); hd.v.append(h('i',{class:'ptgo','aria-hidden':'true',text:'›'}));
  hd.v.setAttribute('aria-label',cells.map(function(q){ return q[0]+' '+(q[1]||T('χωρίς τιμή','no value')); }).join(', ')+'. '+T('Λεπτομέρειες','Details'));
  hd.w.hidden=!own; hd.w.textContent=own?(own.warn?'⚠ ':'')+own.t:''; hd.w.className='ptw2'+(own&&own.warn?' warn':'');
  hd.a.replaceChildren(); if(!o.land){ if(o.zone) hd.a.append(h('button',{type:'button',class:'ptz',text:(o.cl==='bad'?T('Ζώνη περιορισμού','Restricted zone'):T('Κανόνες ζώνης','Zone rules'))+' ›',onclick:function(){ o.zone.open(); }}));
    hd.a.append(h('button',{type:'button',text:T('Λεπτομέρειες','Details'),onclick:ptSheet})); if(!o.zone&&B.section) hd.a.append(h('button',{type:'button',class:'pts',text:T('Τομή βυθού','Seabed section'),onclick:ptSect})); }
  hd.tiny=[o.zone&&o.cl!=='zo'?'⚠ '+T('Ζώνη','Zone'):'',o.w==null?'':F.wind(o.w),o.land?'':o.h==null?'–':F.wave(o.h),o.s?ptHm(o.ms):''].filter(Boolean).join(' · ');
  ptMeas(); ptPlace(); if(pt.sheet&&pt.sheet.isConnected) ptSheet(1); else pt.sheet=null; } /* ανοιχτές Λεπτομέρειες: ποτέ παλιά κρίση στο φύλλο */
/* ύψη στις τρεις μορφές: ολόκληρη · χωρίς κουμπιά (mini) · μόνο κρίση (tiny). Μετριούνται όταν αλλάζει το περιεχόμενο, όχι σε κάθε καρέ */
function ptForm(k){ var hd=ptEl._h, zn=pt.o&&pt.o.zone&&pt.o.cl!=='zo'?'⚠ '+T('Ζώνη','Zone')+' · ':''; ptEl.classList.toggle('mini',k===1); ptEl.classList.toggle('tiny',k===2); var tx=k===2&&pt.o&&pt.o.s&&!pt.o.ld?hd.tiny:zn+hd.s._full; if(hd.s.textContent!==tx) hd.s.textContent=tx;
  if(k===2){ hd.b.setAttribute('role','button'); hd.b.tabIndex=0; } else { hd.b.removeAttribute('role'); hd.b.tabIndex=-1; } pt.form=k; }
function ptMeas(){ var H=[], cs=ptEl._h.v.querySelectorAll('.ptc'); ptEl.classList.remove('ptg2'); ptForm(1); if(cs.length===4&&cs[3].offsetTop>cs[0].offsetTop+4) ptEl.classList.add('ptg2'); /* μεγάλα γράμματα: 2×2, όχι ένα μόνο του */ for(var k=0;k<3;k++){ ptForm(k); H.push(ptEl.offsetHeight); } pt.H=H; pt.W=ptEl.offsetWidth; pt.vw=window.innerWidth; ptForm(0); }
function ptObs(){ var a=[]; [].forEach.call(document.querySelectorAll('.gpsb,.mclay,.mapbar>.bellb,.mo-btn,.mo-n'),function(e){ var r=e.getBoundingClientRect(); if(!r.width||!r.height) return; var c=getComputedStyle(e); if(c.visibility==='hidden'||c.display==='none'||+c.opacity<0.1) return; a.push(r); }); return a; }
function ptPlace(){ if(!pt||!ptEl||!pt.mk||pt.zooming) return; var me=pt.mk.getElement(); if(!me) return; var q=(me.firstElementChild||me).getBoundingClientRect(), x=q.left+q.width/2, y=q.top+q.height/2, vw=window.innerWidth, st=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0, top=st+8, bot=window.innerHeight-8, G=17;
  if(pt.vw!==vw) ptMeas(); ['.wxcard','.omcred'].forEach(function(s){ var e=document.querySelector(s); if(!e||e.hidden) return; var r=e.getBoundingClientRect(); if(r.height>0&&getComputedStyle(e).display!=='none') bot=Math.min(bot,r.top-8); });
  if(x<0||x>vw||y<top-8||y>bot+8){ if(Date.now()-pt.t>400){ ptClose(); return; } } /* το σημείο βγήκε από την οθόνη */
  var ob=ptObs(), W=pt.W, best=null;
  function fit(k,up,loose){ var H=pt.H[k], Y=up?y-G-H:y+G; if(Y<top||Y+H>bot) return null; var Lx=8, Rx=vw-8; ob.forEach(function(r){ if(r.bottom+8<=Y||r.top-8>=Y+H) return; if((r.left+r.right)/2>vw/2) Rx=Math.min(Rx,r.left-8); else Lx=Math.max(Lx,r.right+8); }); if(Rx-Lx<W) return null; var X=Math.max(Lx,Math.min(Rx-W,x-W/2)); if(!loose&&(x<X-2||x>X+W+2)) return null; return {k:k,up:up,X:X,Y:Y}; }
  for(var k=0;k<3&&!best;k++) best=fit(k,true)||fit(k,false);
  for(k=0;k<3&&!best;k++) best=fit(k,true,1)||fit(k,false,1); /* σημείο κάτω από τη στήλη των κουμπιών: η κάρτα δίπλα στη στήλη, ποτέ πάνω της */
  if(!best){ var up=y-top>bot-y, H2=pt.H[2]; best={k:2,up:up,X:Math.max(8,Math.min(vw-8-W,x-W/2)),Y:up?Math.max(top,y-G-H2):Math.min(bot-H2,y+G)}; }
  if(pt.form!==best.k) ptForm(best.k); ptEl.classList.toggle('up',best.up); ptEl.classList.toggle('dn',!best.up); ptEl.style.left=Math.round(best.X)+'px'; ptEl.style.top=Math.round(best.Y)+'px'; ptEl.style.setProperty('--tip',Math.round(Math.max(18,Math.min(W-18,x-best.X)))+'px'); ptEl.style.visibility=''; }
function ptMove(){ if(!pt||ptRaf) return; ptRaf=requestAnimationFrame(function(){ ptRaf=0; ptPlace(); }); }
function ptBuild(){ var t=h('span'), s=h('small'), b=h('b',{class:'ptt',tabindex:'-1'},t,s), ic=h('span',{class:'ptst','aria-hidden':'true'}), v=h('button',{type:'button',class:'ptv',onclick:ptSheet}), w=h('p',{class:'ptw2',hidden:true}), a=h('div',{class:'pta'}), say=h('span',{class:'ptsay',role:'status'});
  ptEl=h('div',{class:'ptcard',role:'dialog','aria-label':T('Επιλεγμένο σημείο','Selected point')},h('div',{class:'pthd'},ic,b,h('button',{type:'button',class:'ptx','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:function(){ ptClose(); }})),v,w,a,say); ptEl.style.visibility='hidden'; ptEl._h={t:t,s:s,b:b,ic:ic,v:v,w:w,a:a,say:say};
  b.addEventListener('click',function(){ if(pt&&pt.form===2) ptSheet(); }); b.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&pt&&pt.form===2){ e.preventDefault(); ptSheet(); } }); ptEl.addEventListener('keydown',function(e){ if(e.key==='Escape') ptClose(); });
  document.body.append(ptEl); }
/* ίδιο πάτημα από άνεμο ΚΑΙ κύμα = ίδιος χρόνος και ίδιες συντεταγμένες· δύο γρήγορα πατήματα σε άλλα σημεία μετρούν και τα δύο */
function tapCard(ll){ if(!map) return; var now=Date.now(); if(ptLast&&now-ptLast.t<500&&ptLast.lat===ll.lat&&ptLast.lng===ll.lng) return; ptLast={t:now,lat:ll.lat,lng:ll.lng}; wcClose(); if(!ptPaint.on&&B.crossFc){ ptPaint.on=1; B.crossFc.on(ptSoon); }
  if(pt){ var a=map.latLngToContainerPoint(pt.ll), b=map.latLngToContainerPoint(ll); if(a.distanceTo(b)<22){ ptClose(); return; } if(pt.mk) map.removeLayer(pt.mk); } else { ptLast.f=document.activeElement; try{ if(!(history.state&&history.state.ptc)) history.pushState({ptc:1},''); }catch(e){} }
  var n=++ptN, back=pt?pt.back:ptLast.f; if(ptEl){ ptEl.remove(); ptEl=null; } /* νέο πάτημα: η παλιά κρίση φεύγει αμέσως, οι απαντήσεις του παλιού σημείου απορρίπτονται (n) */
  pt={ll:ll,n:n,t:now,back:back,dep:null,depSt:'load',zone:null,zoneSt:'load',key:''}; pt.mk=L.marker([ll.lat,ll.lng],{icon:icon('tapdot ptdot','<i></i>'),interactive:false,keyboard:false,zIndexOffset:3000}).addTo(map); document.body.classList.add('ptopen'); ptBuild();
  var live=function(){ return pt&&pt.n===n; }, dep=function(d,ok){ if(live()&&pt.depSt!=='ok'){ pt.dep=d>0?d:null; pt.depSt=ok&&d>0?'ok':'fail'; ptPaint(); } };
  pt.ask=function(){ if(!live()) return; if(isLandAt(ll.lat,ll.lng)||!B.depthAt){ pt.dep=null; pt.depSt='fail'; return; } if(pt.depSt!=='load'&&pt.depSt!=='slow') pt.depSt='load'; pt.dep=null; Promise.resolve().then(function(){ return B.depthAt(ll.lat,ll.lng); }).then(function(d){ dep(d,true); },function(){ dep(null); }); }; pt.ask();
  ptZones(ll).then(function(r){ if(live()){ pt.zone=r.z; pt.zoneSt=r.ok?'ok':'fail'; ptPaint(); } },function(){ if(live()){ pt.zoneSt='fail'; ptPaint(); } });
  setTimeout(function(){ if(!live()) return; if(pt.depSt==='load') pt.depSt='slow'; if(pt.zoneSt==='load') pt.zoneSt='slow'; ptPaint(); },12000); /* μετά τα 12″: «δεν ελέγχθηκε»· αν έρθει αργότερα, διορθώνεται */
  ptPaint(); try{ ptEl._h.b.focus({preventScroll:true}); }catch(e){} ptOut(); }
function ptOut(){ try{ if(B.wxCard) B.wxCard.sync(); if(B.wxPill) B.wxPill.sync(); }catch(e){} }
/* how: κενό = ο χρήστης (✕, ίδιο σημείο) → φεύγει και η εγγραφή του «πίσω» · 'nav' = ανοίγει κάτι άλλο από πάνω → η εγγραφή γίνεται «νεκρή» (το ui.js την προσπερνά) · 'pop' = ήρθαμε από το «πίσω» */
function ptClose(how){ if(!pt) return; var p=pt; pt=null; if(p.mk&&map) try{ map.removeLayer(p.mk); }catch(e){} var foc=ptEl&&ptEl.contains(document.activeElement); if(ptEl){ ptEl.remove(); ptEl=null; } document.body.classList.remove('ptopen'); try{ B.crossFc.drop(); }catch(e){}
  if(foc&&how!=='nav') try{ (p.back&&p.back.isConnected&&p.back!==document.body?p.back:document.querySelector('.wxcard .wchand')).focus({preventScroll:true}); }catch(e){}
  try{ if(how!=='pop'&&history.state&&history.state.ptc){ if(how==='nav') history.replaceState({alks:1},''); else { ptBk=Date.now(); history.back(); } } }catch(e){} ptOut(); }
B.ptClose=ptClose;
function ptSect(){ if(!pt||!B.section) return; var c=pt.ll; ptClose('nav'); B.section.open(c.lat,c.lng); }
/* «Λεπτομέρειες»: το ίδιο φύλλο με την παλιά κάρτα, με ριπές, όρια, Τομή και κανόνες ζώνης. Η κάρτα μένει από κάτω και ξαναφαίνεται στο κλείσιμο */
function ptSheet(re){ if(!pt) return; re=re===1; var o=pt.o||ptRead(), keep=wcLL, a0=wcAny; if(!re) try{ B.wxTop.stop(); }catch(e){} wcLL=pt.ll; wcAny=true; try{ var bd=wcSheet(o,re?pt.sheet:null); if(pt) pt.sheet=bd; }finally{ wcLL=keep; wcAny=a0; } }
var ptBk=0; /* δικό μας history.back() που δεν έχει έρθει ακόμη: ✕ και αμέσως νέο πάτημα δεν κλείνει τη νέα κάρτα */
window.addEventListener('popstate',function(ev){ var mine=ptBk&&Date.now()-ptBk<1500; ptBk=0; if(mine){ if(pt&&!(ev.state&&ev.state.ptc)) try{ history.pushState({ptc:1},''); }catch(e){} return; } var on=!!(ev.state&&ev.state.ptc); if(pt&&!on) ptClose('pop'); else if(!pt&&on) try{ history.back(); }catch(e){} }); /* γύρισες στον Χάρτη σε εγγραφή κάρτας που έχει κλείσει: την προσπερνά */
try{ if(history.state&&history.state.ptc) history.replaceState(null,''); }catch(e){}
new MutationObserver(function(){ if(pt&&!ptOk()) ptClose('nav'); }).observe(document.body,{attributes:true,attributeFilter:['class']}); /* έξοδος, Τομή, χάρακας, άλλη σελίδα, σβηστός καιρός → η κάρτα κλείνει */
var ptU=0; function ptSoon(){ if(!pt||ptU) return; ptU=setTimeout(function(){ ptU=0; ptPaint(); },80); }
window.addEventListener('alkyon-landpt',function(){ wcDep={}; if(pt&&pt.ask){ pt.ask(); ptSoon(); } }); /* m-depth-land: ήρθε η ακριβής ακτή → το βάθος ξαναζητείται */
['alkyon-windhour','alkyon-seareg','alkyon-limits','alkyon-units','online','offline'].forEach(function(e){ window.addEventListener(e,ptSoon); }); window.addEventListener('alkyon-rot',ptMove); window.addEventListener('resize',function(){ if(pt){ pt.vw=0; ptMove(); setTimeout(ptMove,350); } });
setInterval(function(){ if(pt) ptPaint(); },1500);
function ptHook(m){ m.on('dragstart zoomstart',ckStop); m.on('move',ptMove); m.on('moveend',ptMove); m.on('zoomstart',function(){ if(pt&&ptEl){ pt.zooming=1; ptEl.style.visibility='hidden'; } }); m.on('zoomend',function(){ if(pt){ pt.zooming=0; ptMove(); setTimeout(ptMove,60); } }); }
var pinBack=null; /* το «Σημείο» ανεβάζει τον χάρτη για να φανεί το σημάδι πάνω από το φύλλο· στο κλείσιμο ο χάρτης γυρίζει, αλλιώς η κάρτα θα έδειχνε σιωπηλά άλλο σημείο */
B.pointHere=function(){ if(!map) return; var c=crossNow(); mcFrozen=null; pinBack=c; map.once('dragstart zoomstart',function(){ pinBack=null; }); pointMenu(c); };
function pinReturn(){ var c=pinBack; pinBack=null; if(c&&map) try{ map.stop&&map.stop(); ckStop(); map.setView(crossCen(c,map.getZoom()),map.getZoom(),{animate:false}); crossSync(); }catch(e){} } /* κουμπί «Σημείο» της κάρτας */
window.addEventListener('alkyon-wxtap',function(e){ var d=e.detail||{}; if(d.clear){ setTimeout(wcDraw,60); return; } if(d.lat==null) return; if(document.body.classList.contains('wxcardon')){ setTimeout(function(){ if(B.tapCardOn()) tapCard({lat:d.lat,lng:d.lng}); else tapCross({lat:d.lat,lng:d.lng}); },0); return; } var same=wcLL&&Math.abs(wcLL.lat-d.lat)<1e-9&&Math.abs(wcLL.lng-d.lng)<1e-9; wcLL={lat:d.lat,lng:d.lng}; if(wcMk&&map){ map.removeLayer(wcMk); wcMk=null; } if(!windOn()&&!seaOn()&&map) wcMk=L.marker([d.lat,d.lng],{icon:icon('tapdot','<i></i>'),interactive:false,keyboard:false,zIndexOffset:1500}).addTo(map); clearTimeout(wcDraw._t); wcDraw._t=setTimeout(wcDraw,same?120:30); });
window.addEventListener('alkyon-windhour',function(e){ wcHr=e.detail&&e.detail.t||null; if(wcLL){ clearTimeout(wcDraw._t); wcDraw._t=setTimeout(wcDraw,150); } });
window.addEventListener('alkyon-windstop',function(){ setTimeout(wcDraw,80); });

/* ---------- παρατεταμένο πάτημα στον χάρτη: ενέργειες για εκείνο το σημείο (όπως η κλασική) ---------- */
var tapMk=null, pinSh=null, pinKeep=false, pinLyr=null;
/* map-pin (Dinos 2/12/2026): παρατεταμένο πάτημα = ΣΗΜΑΔΙ που σέρνεται (όπως Apple Maps / Navionics), αντί για την ετικέτα «Εδώ ›» στον σταυρό.
   Το σημάδι έχει λαβή ~40 px ΚΑΤΩ από τη μύτη, ώστε όσο το σέρνεις το δάχτυλο να μην κρύβει το σημείο. Όσο σέρνεις: συντεταγμένες ζωντανά.
   Όταν το αφήνεις: δόνηση και το φύλλο ξαναγράφεται για το νέο σημείο. «Ρύθμιση θέσης»: το σημάδι σταθερό στον σταυρό και κινείς τον χάρτη (B.mapPick).
   Το φύλλο δεν σκοτεινιάζει τον χάρτη (pmsheet): πάτημα στον χάρτη ή ✕ = κλείσιμο, και το σημάδι φεύγει. */
function pinIcon(){ return L.divIcon({className:'mk mpin',html:'<i class="mpdot"></i><i class="mpstem"></i><i class="mpgrab" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg></i><b class="mpll" hidden></b>',iconSize:[0,0],iconAnchor:[0,0]}); }
/* pin-drag: η ΙΔΙΑ κίνηση για «κράτα και σύρε» (pin-hold) και για σύρσιμο του σημαδιού αργότερα (νέο άγγιγμα, B.touchDrag) */
function pinMove(dx,dy){ if(!tapMk||!map) return; var PC=window.AlkyonCoord, p0=map.latLngToContainerPoint(tapMk.getLatLng()), ll=map.containerPointToLatLng([p0.x+dx,p0.y+dy]); tapMk.setLatLng(ll);
  var el=tapMk.getElement(), q=el&&el.querySelector('.mpll'); if(el) el.classList.add('drag'); if(q){ q.hidden=false; q.textContent=PC&&PC.fmt?PC.fmt(ll.lat,ll.lng):ll.lat.toFixed(5)+', '+ll.lng.toFixed(5); } }
function pinDragEnd(moved){ var e=tapMk&&tapMk.getElement(); if(e){ e.classList.remove('drag'); var q=e.querySelector('.mpll'); if(q) q.hidden=true; }
  if(moved&&tapMk){ try{ localStorage.setItem('alkyon-pin-dragged','1'); }catch(x){} pinRender(tapMk.getLatLng()); } }
function pinGone(){ try{ B.touchDrag.cancel(); }catch(e){} if(tapMk&&map){ map.removeLayer(tapMk); } tapMk=null; pinSh=null; pinLyr=null; document.body.classList.remove('haspin'); }
function pinClose(){ var s0=pinSh; pinKeep=false; if(s0) s0.close(true); pinGone(); }
B.pinClose=pinClose;
function pointMenu(ll){
  if(!map) return; ptClose('nav'); var lat=+ll.lat.toFixed(5), lon=+ll.lng.toFixed(5), PC=window.AlkyonCoord; try{ navigator.vibrate&&navigator.vibrate(25); }catch(e){}
  if(!tapMk){ tapMk=L.marker([lat,lon],{icon:pinIcon(),draggable:false,autoPan:false,keyboard:false,zIndexOffset:1500,title:T('Σύρε το σημάδι','Drag the marker')}).addTo(map);
    B.touchDrag(map,tapMk.getElement(),{move:pinMove,end:function(){ pinDragEnd(true); }}); }
  else tapMk.setLatLng([lat,lon]);
  document.body.classList.add('haspin');
  /* το σημάδι πάνω από το φύλλο: στο πάνω ~30% της οθόνης */
  try{ var H=map.getSize().y, pt=map.latLngToContainerPoint([lat,lon]), want=Math.round(H*0.3), O=window.AlkyonOrient; if(O&&O.on&&O.on()){ var bx=map.getContainer().parentNode.getBoundingClientRect(), q=O.local(bx.left+bx.width/2,bx.top+bx.height*0.3); if(pt.distanceTo([q.x,q.y])>30) map.panBy([pt.x-q.x,pt.y-q.y],{animate:true,duration:.3}); } else if(Math.abs(pt.y-want)>30) map.panBy([0,pt.y-want],{animate:true,duration:.3}); /* m-map-wxcard-d: και με γυρισμένο χάρτη */ }catch(e){}
  if(pinSh&&pinLyr&&document.body.contains(pinLyr)){ pinRender({lat:lat,lng:lon},true); return; }
  pinLyr=h('div',{class:'lyr'}); pinKeep=true;
  pinSh=B.sheet({title:T('Σε αυτό το σημείο','At this point'),body:pinLyr,cls:'pmsheet',onclose:function(){ pinReturn(); if(pinKeep) pinGone(); else { pinSh=null; pinLyr=null; if(tapMk&&map){ map.removeLayer(tapMk); tapMk=null; } document.body.classList.remove('haspin'); } }});
  pinRender({lat:lat,lng:lon},true);
}
function pinRender(ll,quiet){ if(!pinLyr) return; var lat=+ll.lat.toFixed(5), lon=+ll.lng.toFixed(5), PC=window.AlkyonCoord, sh=pinSh;
  if(!quiet){ try{ navigator.vibrate&&navigator.vibrate(15); }catch(e){} }
  var me=fixNow||B.lastPos(), info=h('small',{class:'pmsub'}), dep=h('small',{class:'pmsub'});
  if(me){ var d=hav(me,{lat:lat,lon:lon}), bb=brg(me,{lat:lat,lon:lon}); info.textContent=T('Από εσένα: ','From you: ')+dtFmt(d)+' · '+Math.round(bb)+'° '+COMP[Math.round(bb/45)%8]; }
  if(B.depthAt){ dep.textContent=T('Βάθος: …','Depth: …'); B.depthAt(lat,lon).then(function(v){ var sr=B.lastDepthSrc; if(sr==='land'||sr==='edge') return [null,sr]; /* m-depth-land: στεριά → καμία άλλη πηγή */ if((sr==='chart'||(v==null&&B.inEmod&&!B.inEmod(lat,lon)))&&B.depthBest&&B.depthBest.at) /* review D3: στη στεριά (EMODnet) όχι βάθος από Copernicus */{ return B.depthBest.at(lat,lon).then(function(bx){ if(!bx) return [v,sr]; return [bx.v,bx.src,bx.err]; },function(){ return [v,sr]; }); } return [v,sr]; }).then(function(vs){ var v=vs[0], sr=vs[1], er=vs[2]; /* depth 1.14.266: και εκτός EMODnet (πακέτα Copernicus) · ± από τον έλεγχο */ /* fix4-1209: καλύτερο βάθος (ΤΚΧ/δορυφόρος) όπως η Τομή */ /* 1.10.12 */ dep.textContent=v!=null&&(sr==='sounder'||sr==='mine')?(sr==='sounder'?T('Βάθος βυθομέτρου: ','Sounder depth: '):T('Ο βυθός μου: ','My depths: '))+(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(v):v+' m'):v!=null?T('Βάθος χάρτη: ~','Chart depth: ~')+(window.AlkyonUnits&&AlkyonUnits.depth&&AlkyonUnits.cfg.depth!=='m'?AlkyonUnits.depth(v)+' · ':'')+v+' m'+(er?' ±'+String(er).replace('.',T(',','.'))+' m':'')+(B.landPtNow&&(function(n){ return n.k==='unknown'&&n.cov; })(B.landPtNow(lat,lon))?T(' · ανεπιβεβαίωτο',' · unconfirmed'):'')+' ('+(sr==='dls'?T('ΤΚΧ','DLS'):sr==='dls+sdb'?T('ΤΚΧ + δορυφόρος','DLS + satellite'):sr==='sdb'?T('δορυφόρος Sentinel-2','Sentinel-2 satellite'):sr==='cop'?'Copernicus':'EMODnet')+')':sr==='land'?T('Στεριά','Land'):sr==='edge'?T('Ακτή ή βράχια · βάθος άγνωστο','Shore or rocks · depth unknown'):(B.inEmod&&!B.inEmod(lat,lon)?T('Βάθος: δεν υπάρχουν δεδομένα για αυτή την περιοχή (το EMODnet καλύπτει μόνο τις ευρωπαϊκές θάλασσες)','Depth: no data for this area (EMODnet covers European seas only)'):T('Βάθος: δεν βρέθηκε (ξηρά ή χωρίς δεδομένα)','Depth: not found (land or no data)'));
      /* στάδιο 4 (28/11/2026): ερμηνεία μόνο όπου υπάρχει κανόνας της εφαρμογής: η «Ζώνη βάθους» του είδους/τρόπου σου και τα «Ρηχά» (< 10 m) */
      if(v!=null&&v>0){ var nt=[]; try{ var R=B.seafloor&&B.seafloor.range&&B.seafloor.range(); if(R&&R.a!=null&&R.b!=null) nt.push(v>=R.a&&v<=R.b?T('μέσα στη ζώνη βάθους ','inside the depth band ')+R.a+'–'+R.b+' m'+(R.sp?' ('+R.sp+')':''):T('έξω από τη ζώνη βάθους ','outside the depth band ')+R.a+'–'+R.b+' m'+(R.sp?' ('+R.sp+')':'')); }catch(e){}
        if(v<10&&(B.prof?B.prof():'boat')==='boat') nt.push(T('ρηχά: προσοχή στην πλοήγηση','shallow: navigate with care'));
        if(nt.length) dep.append(h('span',{class:'pmnote',text:' · '+nt.join(' · ')})); } }); }
  var at={lat:lat,lon:lon};
  function a(ic,lab,fn,cls){ return h('button',{type:'button',class:'ltile'+(cls?' '+cls:''),onclick:function(){ pinKeep=false; if(sh) sh.close(true); fn(); }},h('span',{class:'lic',html:ic}),h('b',{text:lab})); }
  var FI='<svg viewBox="0 0 32 24"><path d="M3 12C8 4.5 17 4 22 12c-5 8-14 7.5-19 0z"/><path d="M22 12l7-6.5v13z"/></svg>', MI='<svg viewBox="0 0 32 24"><path d="M3 12C8 4.5 17 4 22 12c-5 8-14 7.5-19 0z"/><path d="M22 12l7-6.5v13z"/><path d="M5 22L27 2"/></svg>';
  /* pin-fit (Dinos 2/12 20:23): «Ρύθμιση θέσης» ως πλακίδιο του πλέγματος (όχι κουμπί δίπλα στις συντεταγμένες), για να χωρά το μενού χωρίς κύλιση */
  function adjFn(){ pinGone(); B.mapPick({lat:lat,lon:lon,z:Math.max(map.getZoom(),15),back:'#map',noName:true,title:T('Ρύθμιση θέσης','Adjust position'),saveLabel:T('Εδώ','Here'),onPick:function(la,lo){ setTimeout(function(){ pointMenu({lat:la,lng:lo}); },120); },onCancel:function(){ setTimeout(function(){ pointMenu({lat:lat,lng:lon}); },120); }}); }
  var ADJ='<svg viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/></svg>';
  var grid=h('div',{class:'lgrid pmgrid'},
    a(FI,T('Ψάρι εδώ','Catch here'),function(){ B.quickRec(false,at); },'go'),
    a(MI,T('Χαμένο εδώ','Lost here'),function(){ B.quickRec(true,at); },'bad'),
    a('<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',T('Πλήρης καταγραφή','Full catch form'),function(){ B.biteForm(null,{at:at}); }),
    a(LIC.spot,T('Σημείο εδώ','Spot here'),function(){ spotForm(null,{lat:lat,lng:lon}); }),
    a(ADJ,T('Ρύθμιση θέσης','Adjust position'),adjFn,'pmadj'),
    B.seaRep?a(LIC.srep,T('Πώς είναι η θάλασσα','How is the sea'),function(){ B.seaRep.form(at); }):null, /* 1.9.17 */
    a('<svg viewBox="0 0 24 24"><path d="M12 2l7 19-7-4-7 4z"/></svg>',T('Πήγαινε εκεί','Go there'),function(){ B.goTo(lat,lon,PC?PC.fmt(lat,lon):''); }),
    a('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',T('Πρόγνωση εδώ','Forecast here'),function(){ fcHere('Σημείο πρόγνωσης',lat,lon); }),
    window.AlkyonRuler?a('<svg viewBox="0 0 24 24"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>',T('Μέτρηση από εδώ','Measure from here'),function(){ map.setView([lat,lon],map.getZoom(),{animate:false}); if(!pressed('bRuler')) cbtn('bRuler').click(); setTimeout(function(){ var b=document.getElementById('ndRulAdd'); if(b) b.click(); },150); }):null,
    document.body.classList.contains('wxcardon')?a('<svg viewBox="0 0 24 24"><path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3"/></svg>',T('Καιρός αναλυτικά','Weather in detail'),function(){ wcLL={lat:lat,lng:lon}; wcAny=true; try{ wcSheet(); }catch(e){} wcAny=false; wcLL=null; }):null, /* m-map-wxcard-d: ό,τι έδειχνε η παλιά κάρτα σημείου (νερό, απόσταση ακτής, κλίση) */
    B.section?a(LIC.sect,T('Τομή βυθού','Seabed section'),function(){ B.section.open(lat,lon); }):null, /* wreck-warn 1.14.218 (Dinos 9/12 10:41): και στο «Σε αυτό το σημείο» */
    a('<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',T('Αντιγραφή θέσης','Copy position'),function(){ var t=(PC?PC.fmt(lat,lon):lat+', '+lon); try{ navigator.clipboard.writeText(t).then(function(){ B.toast(T('Αντιγράφηκε: ','Copied: ')+t); }); }catch(e){ B.toast(t); } }),
    B.gearPanel?a('<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18M7 4v16M12 4v16M17 4v16"/></svg>',T('Εργαλείο','Gear'),function(){ B.gearPanel(); }):null);
  var head=h('div',{class:'pmhead'},h('div',{class:'pmcrow'},h('b',{class:'pmc',text:PC?PC.fmt(lat,lon):lat.toFixed(5)+', '+lon.toFixed(5)})),info,dep,dragged()?null:h('small',{class:'pmhint',text:T('Σύρε το σημάδι για να το βάλεις ακριβώς στο σημείο.','Drag the marker to place it exactly.')}),window.AlkyonNavInfo?window.AlkyonNavInfo(lat,lon):null); /* 1.11.4: και οι περιοχές του Navigator εδώ */
  pinLyr.replaceChildren(head,grid);
}
function dragged(){ try{ return localStorage.getItem('alkyon-pin-dragged')==='1'; }catch(e){ return false; } }

/* ---------- φύλλα ---------- */
function fishSheet(a){
  if(a.length===1&&B.biteDetail){ B.biteDetail(a[0]); return; }
  var l=h('div',{class:'list'}); a.sort(function(x,y){ return (y.date+y.time).localeCompare(x.date+x.time); }).forEach(function(b){
    var row=h('button',{class:'li',type:'button',onclick:function(){ sh.close(true); if(B.biteDetail) B.biteDetail(b); }},h('span',{class:'ic'},B.icon('fish')),h('span',{class:'tx'},h('b',{text:b.miss?T('Χαμένο','Lost'):((window.dataName?window.dataName(b.species,b.prof):b.species)||'')+(+b.cnt>1?' ×'+b.cnt:'')}),h('small',{text:[B.dateShort(b.date)+(b.time?', '+b.time:''),+b.kg?b.kg+' kg':''].filter(Boolean).join(' · ')})));
    l.append(B.swipeDel?B.swipeDel(row,function(){ B.biteDel(b); if(!l.children.length) sh.close(true); }):row); });
  var sh=B.sheet({title:a.length+' '+T('ψάρια σε αυτό το σημείο','catches at this spot'),body:h('div',null,h('p',{class:'sum',text:T('Πάτα για λεπτομέρειες · σύρε αριστερά για διαγραφή','Tap for details · swipe left to delete')}),l)});
}
function spotList(a){ var l=h('div',{class:'list'}), sh; a.forEach(function(sp){ l.append(h('button',{class:'li',type:'button',onclick:function(){ sh.close(true); spotSheet(sp); }},h('span',{class:'ic'},B.icon('pin')),h('span',{class:'tx'},h('b',{text:sp.name||T('Σημείο','Spot')}),h('small',{text:[sp.type,sp.depth!=null&&sp.depth!==''?sp.depth+' m':''].filter(Boolean).join(' · ')||' '})),B.icon('chev'))); });
  sh=B.sheet({title:a.length+' '+T('σημεία εδώ','spots here'),body:l}); }
function spotSheet(sp){
  var n=S().raw('bites').filter(function(b){ return !b.miss&&!B.pest(b)&&typeof b.lat==='number'&&Math.abs(b.lat-sp.lat)<0.0008&&Math.abs(b.lon-sp.lon)<0.001; }).length;
  var body=h('div',{class:'det'},h('div',{class:'card'},h('div',{class:'rows one'},[[T('Τύπος','Type'),sp.type||'–'],[T('Βάθος','Depth'),sp.depth!=null&&sp.depth!==''?(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(sp.depth):sp.depth+' m'):'–'],(B.spotSummary&&B.spotSummary(sp))?null:[T('Ψάρια εδώ','Catches here'),String(n)],[T('Συντεταγμένες','Coordinates'),window.AlkyonCoord?AlkyonCoord.fmt(sp.lat,sp.lon):sp.lat.toFixed(5)+', '+sp.lon.toFixed(5)]].filter(Boolean).map(function(r){ return h('div',{class:'row'},h('span',{text:r[0]}),h('b',{text:r[1]})); }))));
  if(sp.notes) body.append(h('div',{class:'card'},h('p',{class:'p',text:sp.notes})));
  var sum=B.spotSummary&&B.spotSummary(sp); if(sum) body.append(h('div',{class:'card'},h('h2',{text:T('Τι έπιασες εδώ','What you caught here')}),h('div',{class:'rows one'},sum.map(function(r){ return h('div',{class:'row'},h('span',{text:r[0]}),h('b',{text:r[1]})); }))));
  body.append(h('div',{class:'acts'},
    h('button',{class:'btn pri',type:'button',text:T('Πρόγνωση εδώ','Forecast here'),onclick:function(){ sh.close(true); fcHere(sp.name||T('Σημείο','Spot'),sp.lat,sp.lon); }}),
    goBtn(sp.lat,sp.lon,sp.name)),
    /* spot-drive (1.14.181, Dinos 7/12 08:25/08:29): σημείο σίγουρα στη θάλασσα → χωρίς «Οδηγίες με αυτοκίνητο» (ο χρήστης ξέρει σε ποιο λιμάνι πάει) */
    seaSure(sp.lat,sp.lon)?document.createDocumentFragment():h('div',{class:'acts'},h('a',{class:'btn',href:'https://www.google.com/maps/dir/?api=1&destination='+sp.lat+','+sp.lon,target:'_blank',rel:'noopener',text:T('Οδηγίες με αυτοκίνητο','Driving directions')})),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Επεξεργασία','Edit'),onclick:function(){ sh.close(true); spotForm(sp); }}),B.shareSpots?h('button',{class:'btn',type:'button',text:T('Στείλε σε φίλο','Send to a friend'),onclick:function(){ B.shareSpots([sp]); }}):null),
    /* v31z549: διαγραφή σημείου από τον χάρτη (τα ψάρια μένουν), με «Αναίρεση» */
    h('div',{class:'acts'},h('button',{class:'btn del',type:'button',text:T('Διαγραφή σημείου','Delete spot'),onclick:function(){ sh.close(true); S().delUndo('spots',sp,T('Διαγράφηκε το σημείο «','Deleted spot “')+(sp.name||'')+T('». Τα ψάρια μένουν.','”. Catches stay.')); }})));
  var sh=B.sheet({title:(sp.name||T('Σημείο','Spot'))+(sp.priv?' 🔒':''),body:body});
}
function fcHere(name,lat,lon){ var a=ls.get('alkyon-places',[])||[], id='p'+Math.round(lat*100)+'_'+Math.round(lon*100);
  if(!a.some(function(p){ return p.id===id; })){ var o0={id:id,name:name,lat:+lat.toFixed(4),lon:+lon.toFixed(4),watch:false,map:1}; if(B.fcpIs&&B.fcpIs(o0)){ o0.kind='fcpoint'; o0.name='Σημείο πρόγνωσης'; } a.unshift(o0);   /* 1.2.2: χωρίς ειδοποιήσεις, εκτός αν τις ανοίξεις στις Ειδοποιήσεις */ ls.set('alkyon-places',a.slice(0,10)); }
  ls.set('alkyon-fcsel',id); location.hash='#forecast'; }
/* m-fcplace-pin (Dinos 17/12 05:27 «δεν έπρεπε να δείχνει στον χάρτη το σημείο που κάνει forecast;», «ναι» 05:29 και 15:42):
   μόνιμο σημάδι του τόπου της Πρόγνωσης όταν ΔΕΝ είναι «Η θέση μου» (τότε ο τόπος είναι η κουκκίδα GPS). Στόχος (δαχτυλίδι + κέντρο) με το χρώμα του Δείκτη
   και ετικέτα με το όνομα· δεν σέρνεται· πάτημα → φύλλο χωρίς σκοτεινό φόντο. Η ετικέτα κερδίζει στα τοπωνύμια και στα ονόματα σημείων.
   Μετά από αλλαγή τόπου ο Χάρτης κεντράρει ΜΙΑ φορά στο σημάδι (όχι σε κάθε άνοιγμα). Ο Δείκτης και η πάνω μπάρα (σταυρός) δεν αλλάζουν. */
var gFcp=null, fcpMk=null;
function fcpPlace(){ var id=ls.get('alkyon-fcsel','gps'); if(!id||id==='gps') return null; var a=ls.get('alkyon-places',[]); a=Array.isArray(a)?a:[];
  var p=a.filter(function(x){ return x&&x.id===id; })[0]; return p&&isFinite(+p.lat)&&isFinite(+p.lon)?p:null; }
B.fcpPlace=fcpPlace;
function fcpIdxNow(p){ var c=ls.get('alkyon-fc7',null), fc=c&&c.fc; if(!fc||c.id!==p.id||(B.damFcOk&&!B.damFcOk(c))||(c.sp||'')!==(ls.get('alkyon-advsp','')||'')||!fc.days||Date.now()-(c.t||0)>3*3600000) return null; /* m-fcpin: και ίδιο είδος (έδειχνε αριθμό άλλου είδους) */ /* ίδια πρόγνωση με την Πρόγνωση, όχι παλιότερη από 3 ώρες */
  var lt=new Date(Date.now()+(fc.tz||0)*60000).toISOString(), d=lt.slice(0,10), hr=+lt.slice(11,13), q=null;
  fc.days.forEach(function(dy){ if(dy.date===d) (dy.hours||[]).forEach(function(x){ if(x.hr===hr) q=x; }); }); return q&&q.score!=null?Math.round(q.score):null; }
/* m-fcpoint (Dinos 17/12 20:07 «Ναι»): «Σημείο πρόγνωσης». Ο αριθμός του Δείκτη μέσα στην πινέζα (κύκλος 32 px, αφή 44 px), ώστε να μη μοιάζει με το ◎ / GPS·
   μόνο από πρόγνωση του ίδιου σημείου ≤ 3 ωρών, αλλιώς «–» (ποτέ παλιός αριθμός). Ετικέτα «Πρόγνωση · <τοπωνύμιο ≤ 1 km>» (B.fcpTitle).
   Πάτημα = φύλλο· ΠΑΡΑΤΕΤΑΜΕΝΟ πάτημα (0,45″, χωρίς κίνηση) = σηκώνεται (δόνηση) και σύρεται· ο χάρτης δεν κινείται όσο σέρνεται· άφημα → αποθήκευση,
   νέα πρόγνωση (B.fcBg), «Η πρόγνωση μετακινήθηκε · Αναίρεση». Το απλό πάτημα δεν μετακινεί ποτέ. */
function fcpLv(sc){ if(sc==null) return 'nd'; var A=window.AlkyonScore, L=A&&A.levels?A.levels():{good:56,fair:50}; return sc>=L.good?'hi':sc>=L.fair?'mid':'lo'; }
/* m-fcpin: τι δείχνει η πινέζα. '' = αριθμός ή «–» · 'upd' = αριθμός 1–3 ωρών που ανανεώνεται · 'load' · 'off' = χωρίς σήμα · 'err' = δεν φορτώθηκε */
function fcpSt(sc){ var q=null; try{ q=B.fcState?B.fcState():null; }catch(e){} if(!q) return ''; if(q.busy) return sc!=null?'upd':'load'; if(sc!=null) return ''; if(navigator.onLine===false) return 'off'; return q.fail?'err':''; }
function fcpHtml(p,sc,busy,st){ var nm=esc(B.fcpTitle?B.fcpTitle(p):(p.name||'')), sub=st==='load'?T('φορτώνει…','loading…'):st==='off'?T('χωρίς σήμα','no signal'):'';
  return '<i class="fcpt fcp-'+(busy?'nd':fcpLv(sc))+(st==='load'?' fcp-load':'')+'" aria-hidden="true"><span>'+(busy?'…':sc!=null?String(sc):st==='load'?'':'–')+'</span>'+(st==='upd'?'<svg class="fcpspin" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2M20 3v5h-5"/></svg>':'')+'</i><b class="'+(st==='off'||st==='err'?'fcpw':'')+'">'+(st==='err'?T('Πρόγνωση · πάτα','Forecast · tap')+'<br>'+T('για επανάληψη','to retry'):nm+(sub?'<br>'+sub:''))+'</b>'; }
function fcpTtl(p,sc,st){ return T('Σημείο πρόγνωσης: ','Forecast point: ')+(B.fcpTitle?B.fcpTitle(p):(p.name||''))+(sc!=null?' · '+T('Δείκτης ','Index ')+sc:'')+(st==='upd'?' · '+T('ανανεώνεται','refreshing'):st==='load'?' · '+T('φορτώνει','loading'):st==='off'?' · '+T('χωρίς σήμα','no signal'):st==='err'?' · '+T('δεν φορτώθηκε','not loaded'):sc!=null&&fcpLate()?' · '+T('δεν ανανεώθηκε','not refreshed'):''); }
function fcpLate(){ var q=null; try{ q=B.fcState?B.fcState():null; }catch(e){} return !!(q&&!q.busy&&(!q.t||Date.now()-q.t>3600e3)&&(q.fail||navigator.onLine===false)); } /* αριθμός 1–3 ωρών (ή με παλιά όρια) που δεν ανανεώθηκε */
var fcpDrag=null, fcpNoClick=0, fcpHold=false, fcpDirty=false, fcpHt='';
function drawFcp(){ if(!map) return; if(fcpHold||fcpDrag){ fcpDirty=true; return; } /* m-fcpin: όσο το δάχτυλο είναι πάνω στην πινέζα δεν αλλάζει τίποτα */
  var p=fcpPlace(), sc=p?fcpIdxNow(p):null, st=p?fcpSt(sc):'', ttl=p?fcpTtl(p,sc,st):'', ht=p?fcpHtml(p,sc,false,st):'';
  if(p&&gFcp&&fcpMk&&fcpMk._icon&&fcpMk._fid===p.id){ var l0=fcpMk.getLatLng(); if(Math.abs(l0.lat-p.lat)<1e-7&&Math.abs(l0.lng-p.lon)<1e-7){ if(ht!==fcpHt){ fcpHt=ht; fcpMk._icon.innerHTML=ht; fcpMk._icon.title=ttl; fcpMk._icon.setAttribute('aria-label',ttl); fcpFit(); if(typeof declutterSoon==='function') declutterSoon(); if(B.dlsNames&&B.dlsNames.redraw) B.dlsNames.redraw(); } return; } } /* ίδια θέση: αλλάζει μόνο ό,τι γράφει */
  if(gFcp){ map.removeLayer(gFcp); gFcp=null; fcpMk=null; } if(!p) return;
  gFcp=L.layerGroup().addTo(map); fcpHt=ht;
  fcpMk=L.marker([+p.lat,+p.lon],{zIndexOffset:950,keyboard:true,title:ttl,alt:T('Σημείο πρόγνωσης','Forecast point'),
    icon:L.divIcon({className:'mk fcpmk',iconSize:null,html:ht})})
    .on('click',function(e){ try{ L.DomEvent.stop(e); }catch(x){} if(Date.now()-fcpNoClick<600) return; if(fcpSt(fcpIdxNow(p))==='err') fcpWant('retry'); fcpSheet(); }) /* «πάτα για επανάληψη»: το πάτημα ξαναδοκιμάζει */.on('contextmenu',function(e){ try{ L.DomEvent.stop(e); e.originalEvent&&e.originalEvent.preventDefault(); }catch(x){} }).addTo(gFcp);
  fcpMk._fid=p.id; if(fcpMk._icon) fcpMk._icon.setAttribute('aria-label',ttl); fcpLong(fcpMk,p); fcpFit(); /* ο αναγνώστης οθόνης ακούει και τον Δείκτη ή την κατάσταση */
  if(typeof declutterSoon==='function') declutterSoon(); if(B.dlsNames&&B.dlsNames.redraw) B.dlsNames.redraw(); }
/* m-map-overlap (Μ5.38, Dinos 26/12 13:45): η ετικέτα της πινέζας δεν πέφτει κάτω από κουμπί, κάρτα, σταυρό, βάθος ή σταθμό, ούτε έξω από την οθόνη: δεξιά → αριστερά → πάνω → κάτω → μόνο ο κύκλος.
   Όλα μετριούνται στην οθόνη (και με γυρισμένο χάρτη). «Χωρίς σήμα» / «πάτα για επανάληψη»: πριν χαθεί, επιτρέπεται πάνω από σταθμό ή σταυρό. */
var OV_BTN='.gpsb,.mclay,.mapbar>.bellb,.mo-btn,.mo-n,.mobbtn,.fishbtns button,.trbtn,.ancbtn,.mapbtns .mbtn', OV_CARD='.wxtop,.wxcard,.mcbar,.mcpanel,.dtbar,.nav,.mchips .mchip,.omcred,.stl.mp,.ancalarm,.zonewarn.navwarn,.tripal,.hzbar,.sosbar,.endpend,.trside', OV_SOFT='.wxpill,.wxdep';
function ovRects(q){ var a=[]; [].forEach.call(document.querySelectorAll(q),function(e){ if(e.hidden) return; var r=e.getBoundingClientRect(); if(!(r.width>0&&r.height>0)) return; var c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden'||+c.opacity<0.1) return; a.push({left:r.left,top:r.top,right:r.right,bottom:r.bottom}); }); return a; }
B.mapObs=function(){ return ovRects(OV_BTN+','+OV_CARD); };
function ovCross(){ var o=B.crossXY, bc=document.body.classList; if(!o||bc.contains('nocross')||(bc.contains('ontrip')&&bc.contains('mapfol'))) return []; var m=map.getContainer().parentNode.getBoundingClientRect(); return [{left:m.left+o.x-22,top:m.top+o.y-22,right:m.left+o.x+22,bottom:m.top+o.y+22}]; }
B.mapPins=function(){ var a=ovCross().concat(ovRects(OV_SOFT)); if(fcpMk&&fcpMk._icon) [].forEach.call(fcpMk._icon.querySelectorAll('.fcpt'),function(e){ a.push(e.getBoundingClientRect()); }); return a; }; /* ό,τι σκεπάζει το πλαίσιο ενός σταθμού: σταυρός, οι ετικέτες του, ο κύκλος της πινέζας */
function fcpPick(x,y,w,h,vw,top,bot,obs){ var C=[[21,-12],[-21-w,-12],[-w/2,-22-h],[-w/2,22]]; for(var i=0;i<4;i++){ var l=x+C[i][0], t=y+C[i][1], r=l+w, b=t+h; if(l<4||r>vw-4||t<top||b>bot) continue; if(!obs.some(function(o){ return l<o.right+4&&r>o.left-4&&t<o.bottom+4&&b>o.top-4; })) return C[i]; } return null; }
function fcpFit(){ if(!fcpMk||!fcpMk._icon||fcpDrag||fcpHold||!root) return; if(!map._ovM){ map._ovM=1; map.on('moveend',B.ovSoon); } var ic=fcpMk._icon, b=ic.querySelector('b'), c=ic.querySelector('.fcpt'); if(!b||!c) return; var q=c.getBoundingClientRect(), w=b.offsetWidth, h0=b.offsetHeight; if(!q.width||!w) return;
  var x=q.left+q.width/2, y=q.top+q.height/2, st=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0, hard=B.mapObs(), soft=ovRects(OV_SOFT).concat(ovCross());
  try{ var W=window.AlkyonWindMap; if(W&&W.stBoxes) soft=soft.concat(W.stBoxes()); }catch(e){}
  var P=function(a){ return fcpPick(x,y,w,h0,window.innerWidth,st+4,window.innerHeight-4,a); }, p=P(hard.concat(soft))||(b.classList.contains('fcpw')?P(hard):null), k=p?p.map(Math.round).join():'-';
  if(b.getAttribute('data-ov')===k) return; b.setAttribute('data-ov',k); if(p){ var L=Math.round(p[0]), Tp=Math.round(p[1]); b.style.left=L+'px'; b.style.top=Tp+'px'; b.style.transformOrigin=(-L)+'px '+(-Tp)+'px'; } b.style.visibility=p?'':'hidden'; /* περιστροφή γύρω από το σημείο της πινέζας */
  if(typeof declutterSoon==='function') declutterSoon(); if(B.dlsNames&&B.dlsNames.redraw) B.dlsNames.redraw(); }
var ovT=0, ovK=''; function ovRun(){ ovT=0; if(!map||!root||document.hidden) return; try{ if(window.AlkyonWindMap&&AlkyonWindMap.stFit) AlkyonWindMap.stFit(); }catch(e){} fcpFit(); }
B.ovSoon=function(){ if(!ovT) ovT=setTimeout(ovRun,60); };
window.addEventListener('alkyon-rotend',B.ovSoon); window.addEventListener('resize',B.ovSoon);
setInterval(function(){ if(!map||!root||document.hidden||!document.body.classList.contains('mapon')) return; var k=B.mapObs().concat(ovRects(OV_SOFT)).map(function(r){ return [r.left,r.top,r.right,r.bottom].map(Math.round).join(); }).join('|'); if(k!==ovK){ ovK=k; ovRun(); } },1200); /* κουμπί ή κάρτα που εμφανίστηκε ή μετακινήθηκε */
function fcpLong(mk,p){ var el=mk.getElement&&mk.getElement(); if(!el) return; var tm=null, x0=0, y0=0, live=false, pid0=null;
  function off(){ clearTimeout(tm); tm=null; }
  function up(ev){ document.removeEventListener('pointermove',mv,true); document.removeEventListener('pointerup',up,true); document.removeEventListener('pointercancel',up,true); off(); fcpHold=false;
    if(!live){ if(fcpDirty) setTimeout(function(){ if(fcpDirty&&!fcpHold){ fcpDirty=false; drawFcp(); } },400); return; } fcpDirty=false; /* μετά το click */ live=false; fcpNoClick=Date.now(); el.classList.remove('lift'); try{ map.dragging.enable(); }catch(x){} try{ ev.preventDefault(); ev.stopPropagation(); }catch(x){} fcpDrop(p,mk.getLatLng()); }
  function mv(ev){ if(!live){ if(Math.abs(ev.clientX-x0)>8||Math.abs(ev.clientY-y0)>8) off(); return; } try{ ev.preventDefault(); ev.stopPropagation(); }catch(x){}
    var ll=map.mouseEventToLatLng(ev); mk.setLatLng(ll); fcpDrag={lat:ll.lat,lon:ll.lng}; var q=Object.assign({},p,{lat:ll.lat,lon:ll.lng}); var ic=mk.getElement&&mk.getElement(); if(ic) ic.innerHTML=fcpHtml(q,null,true); }
  el.addEventListener('pointerdown',function(ev){ if(ev.button>0) return; x0=ev.clientX; y0=ev.clientY; pid0=ev.pointerId; off(); fcpHold=true;
    document.addEventListener('pointermove',mv,true); document.addEventListener('pointerup',up,true); document.addEventListener('pointercancel',up,true);
    tm=setTimeout(function(){ tm=null; live=true; el.classList.add('lift'); try{ map.dragging.disable(); }catch(x){} try{ if(navigator.vibrate) navigator.vibrate(25); }catch(x){} try{ var H=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Haptics; if(H&&H.impact) H.impact({style:'MEDIUM'}); }catch(x){} },450); },{passive:true});
  el.addEventListener('touchmove',function(ev){ if(live) ev.preventDefault(); },{passive:false}); }
/* m-fcpin: ο Χάρτης ζητά μόνος του πρόγνωση για την πινέζα: στο άνοιγμα, στην επιστροφή, όταν γυρίσει το σήμα, μετά από αλλαγή σημείου / είδους / ορίων, και έλεγχος κάθε 10′.
   Μόνο με ορατό Χάρτη και αποθηκευμένη πάνω από 1 ώρας (ή καμία, το κρίνει το B.fcBg). Αποτυχία: παύση 5′ για ΑΥΤΟ το σημείο και είδος· την παρακάμπτουν το «Δοκίμασε ξανά» και η επιστροφή του σήματος.
   Στους αυτόματους ελέγχους (webdriver) κλειστό, εκτός αν alkyon-fcpin-test = '1'. */
function fcpAuto(){ try{ return !navigator.webdriver||localStorage.getItem('alkyon-fcpin-test')==='1'; }catch(e){ return true; } }
function fcpWant(why){ if(!map||!root||document.hidden||!fcpPlace()||!B.fcBg||!B.fcState) return; if(why!=='retry'&&!fcpAuto()) return; if(why!=='retry'&&navigator.onLine===false){ drawFcp(); return; }
  var q=B.fcState(); if(q.busy||(q.t&&Date.now()-q.t<3600e3)) return; if(q.fail&&Date.now()-q.fail<5*60e3&&why!=='retry'&&why!=='online') return;
  try{ B.fcBg({retry:why==='retry'}); }catch(e){} drawFcp(); }
var fcpMin=0; setInterval(function(){ if(!map||!root||document.hidden) return; drawFcp(); if(fcpRow) fcpRow(); if(++fcpMin%10===0) fcpWant('tick'); },60e3); /* ο αριθμός αλλάζει και με την ώρα */
window.addEventListener('online',function(){ fcpWant('online'); if(map&&root) drawFcp(); if(fcpRow) fcpRow(); }); window.addEventListener('offline',function(){ if(map&&root) drawFcp(); if(fcpRow) fcpRow(); }); window.addEventListener('alkyon-limits',function(){ setTimeout(function(){ fcpWant('limits'); },50); });
B.on('fcst',function(){ if(map&&root) drawFcp(); if(fcpRow) fcpRow(); });
var fcpRow=null; /* ανοιχτό φύλλο της πινέζας: ξαναγράφει τη γραμμή του Δείκτη */
function fcpIdxFill(o,p){ var sc=fcpIdxNow(p), st=fcpSt(sc), c7=ls.get('alkyon-fc7',null), own=c7&&c7.id===p.id&&c7.t&&(c7.sp||'')===(ls.get('alkyon-advsp','')||'')?c7.t:0, age=own?Date.now()-own:0, at=own?new Date(own):null, tm=at?(at.toDateString()===new Date().toDateString()?'':at.getDate()+'/'+(at.getMonth()+1)+' ')+B.hm(at.getHours()*60+at.getMinutes()):'';
  var off=navigator.onLine===false, late=sc!=null&&!st&&fcpLate(), re=st==='off'||st==='err'||late; /* αριθμός 1–3 ωρών που δεν ανανεώθηκε: μένει, αλλά το λέει */
  var up=T('ενημ. ','upd. ')+tm, sm=st==='upd'?up+' · '+T('ανανεώνεται…','refreshing…'):sc!=null?up+(re?' · '+(off?T('χωρίς σήμα','no signal'):T('δεν ανανεώθηκε','not refreshed')):''):st==='load'?'':(own&&age>3*3600e3?T('Παλιά πρόγνωση · ενημ. ','Old forecast · upd. ')+tm+'. ':own&&sc==null&&st===''?T('Δεν υπάρχει Δείκτης για αυτή την ώρα','No Index for this hour'):'')+(st==='off'?T('Χωρίς σήμα. Θα φορτώσει μόνο του μόλις γυρίσει.','No signal. It will load by itself when it returns.'):st==='err'?T('Η πρόγνωση δεν φορτώθηκε.','The forecast did not load.'):own?'':T('Δεν έχει φορτωθεί πρόγνωση εδώ ακόμα','No forecast loaded here yet'));
  var b=o.querySelector('.fcpsc'), m=o.querySelector('.fcpold'), a=o.querySelector('.acts'), v=sc!=null?String(sc):st==='load'?T('φορτώνει…','loading…'):'–'; if(b.textContent!==v) b.textContent=v; b.className='fcpsc fcpsc-'+fcpLv(sc); if(m.textContent!==sm) m.textContent=sm; m.hidden=!sm; a.hidden=!re; }
/* η γραμμή μένει το ίδιο στοιχείο (role=status) και αλλάζει μόνο το κείμενό της, για να ανακοινώνεται */
function fcpIdxRow(p){ var o=h('div',{class:'fcprow'},h('p',{class:'fcpidx',role:'status'},h('span',{text:T('Δείκτης τώρα ','Index now ')}),h('b',{class:'fcpsc'}),h('small',{class:'fcpold'})),h('div',{class:'acts',hidden:true},h('button',{class:'btn fcpre',type:'button',text:T('Δοκίμασε ξανά','Try again'),onclick:function(){ fcpWant('retry'); }}))); fcpIdxFill(o,p); return o; }
function fcpDrop(p0,ll){ fcpDrag=null; var a=ls.get('alkyon-places',[]); a=Array.isArray(a)?a:[]; var prevA=JSON.parse(JSON.stringify(a)), prevSel=ls.get('alkyon-fcsel','gps');
  var lat=+ll.lat.toFixed(4), lon=+ll.lng.toFixed(4), nid='p'+Math.round(lat*100)+'_'+Math.round(lon*100), cur=a.filter(function(x){ return x&&x.id===p0.id; })[0]; if(!cur){ drawFcp(); return; }
  var o=Object.assign({},cur,{id:nid,lat:lat,lon:lon}); a=a.filter(function(x){ return x&&x.id!==p0.id&&x.id!==nid; }); a.unshift(o); ls.set('alkyon-places',a.slice(0,10)); ls.set('alkyon-fcsel',nid); ls.set('alkyon-v4-fcpseen',fcpSig(o));
  drawFcp(); var land=isLandAt(lat,lon);
  B.toast(T('Η πρόγνωση μετακινήθηκε','Forecast moved')+(land?' · '+T('⚠ στη στεριά','⚠ on land'):''),6000,{label:T('Αναίρεση','Undo'),fn:function(){ ls.set('alkyon-places',prevA); ls.set('alkyon-fcsel',prevSel); var pp=fcpPlace(); ls.set('alkyon-v4-fcpseen',fcpSig(pp)); drawFcp(); if(B.fcBg) B.fcBg().then(function(){ drawFcp(); }); }});
  try{ B.emit('store','alkyon-fcsel'); }catch(e){} fcpWant('move'); if(B.fcBg) B.fcBg().then(function(){ drawFcp(); },function(){}); }
B.fcpDrop=function(lat,lon){ var p=fcpPlace(); if(p) fcpDrop(p,{lat:lat,lng:lon}); }; /* για τα tests (ίδιος δρόμος με το άφημα) */
/* πλαίσιο της ετικέτας σε συντεταγμένες χάρτη (για τον έλεγχο επικάλυψης των τοπωνυμίων) */
B.fcpBox=function(){ try{ if(!fcpMk||!fcpMk._icon||!map) return null; var r=null, b=map.getContainer().getBoundingClientRect(); [].forEach.call(fcpMk._icon.querySelectorAll('.fcpt,b'),function(e){ if(e.style.visibility==='hidden') return; var q=e.getBoundingClientRect(); if(!q.width) return; r=r?{left:Math.min(r.left,q.left),top:Math.min(r.top,q.top),right:Math.max(r.right,q.right),bottom:Math.max(r.bottom,q.bottom)}:q; }); if(!r) return null; /* m-map-overlap: το ίδιο το στοιχείο έχει πλάτος 0, άρα γύριζε πάντα null */ return [r.left-b.left-4,r.top-b.top-2,r.right-b.left+4,r.bottom-b.top+2]; }catch(e){ return null; } };
/* κεντράρισμα ΜΙΑ φορά: όταν ο τόπος (id + θέση) διαφέρει από αυτόν που είδε τελευταία φορά ο Χάρτης (alkyon-v4-fcpseen). Το ls.set δεν στέλνει «store»,
   άρα ο έλεγχος γίνεται σε κάθε άνοιγμα του Χάρτη. Πρώτη φορά μετά την ενημέρωση (χωρίς αποθηκευμένο): μόνο σημειώνεται, χωρίς άλμα. */
function fcpSig(p){ return p?p.id+'@'+(+p.lat).toFixed(4)+','+(+p.lon).toFixed(4):'gps'; }
function fcpCenter(){ if(!map) return; var p=fcpPlace(), sg=fcpSig(p), seen=ls.get('alkyon-v4-fcpseen',null); if(seen===sg) return; ls.set('alkyon-v4-fcpseen',sg);
  if(seen==null||!p||pend) return; try{ map.setView([+p.lat,+p.lon],Math.max(map.getZoom(),11),{animate:false}); setFollow(false); }catch(e){} }
function fcpSheet(){ var p=fcpPlace(); if(!p) return; var lat=+p.lat, lon=+p.lon, PC=window.AlkyonCoord, land=isLandAt(lat,lon), sh, isK=B.fcpIs&&B.fcpIs(p);
  var nr=B.dlsNames&&B.dlsNames.near?B.dlsNames.near(lat,lon,1.852):null, nm=nr?nr.km/1.852:null; /* m-fcpoint: κοντινότερο τοπωνύμιο ≤ 1 ν.μ. */
  var body=h('div',{class:'fcpbody'},
    nr?h('p',{class:'sub fcpnear',text:(nm<0.1?'':B.num(nm,1)+T(' ν.μ. από ',' nm from '))+nr.name} /* χωρίς πρόθεση/άρθρο */):null,
    h('p',{class:'sub fcpll',text:(PC&&PC.fmt?PC.fmt(lat,lon):lat.toFixed(4)+', '+lon.toFixed(4))}),
    fcpIdxRow(p), /* m-fcpin: ενημερώνεται μόνη της όσο το φύλλο είναι ανοιχτό */
    h('p',{class:'sub fcpfor',text:T('Ο Δείκτης και ο καιρός είναι για αυτό το σημείο. Κράτα πατημένη την πινέζα για να τη μετακινήσεις.','The Index and weather are for this point. Press and hold the pin to move it.')}),
    land?h('p',{class:'fcpland',role:'note',text:T('⚠ Το σημείο είναι στη στεριά · η πρόγνωση θάλασσας ίσως δεν ταιριάζει.','⚠ This point is on land · the sea forecast may not fit.')}):null,
    h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Άνοιγμα Πρόγνωσης ›','Open Forecast ›'),onclick:function(){ sh.close(true); location.hash='#forecast'; }})),
    h('div',{class:'acts'},B.fcMapPick?h('button',{class:'btn',type:'button',text:T('Αλλαγή σημείου','Change point'),onclick:function(){ sh.close(true); setTimeout(function(){ B.fcMapPick(); },120); }}):null,
      h('button',{class:'btn',type:'button',text:T('Χρήση της θέσης μου','Use my location'),onclick:function(){ sh.close(true); ls.set('alkyon-fcsel','gps'); drawFcp(); ls.set('alkyon-v4-fcpseen',fcpSig(null)); B.toast&&B.toast(T('Η Πρόγνωση δείχνει πάλι τη θέση σου','The Forecast shows your location again')); }})));
  sh=B.sheet({title:isK?T('Σημείο πρόγνωσης','Forecast point'):T('Σημείο πρόγνωσης · ','Forecast point · ')+(p.name||''),cls:'pmsheet fcpsheet',body:body});
  fcpRow=function(){ var o=body.querySelector('.fcprow'); if(!o||!document.body.contains(body)){ fcpRow=null; return; } var fb=document.activeElement&&document.activeElement.classList.contains('fcpre')&&o.contains(document.activeElement); fcpIdxFill(o,p); if(fb&&o.querySelector('.acts').hidden){ var b2=body.querySelector('.btn.pri'); if(b2) b2.focus({preventScroll:true}); } }; }
B.fcpSheet=fcpSheet;
B.on('store',function(k){ if((k==='alkyon-fcsel'||k==='alkyon-places')&&map){ drawFcp(); if(root) fcpCenter(); } if(k==='alkyon-fc7'&&map&&!fcpDrag) drawFcp(); if(k==='alkyon-fcsel'||k==='alkyon-places'||k==='alkyon-advsp') fcpWant('store'); if(k==='alkyon-fc7'&&fcpRow) fcpRow(); }); window.addEventListener('alkyon-dlsnear',function(){ if(map&&!fcpDrag) drawFcp(); }); /* m-fcpoint: αριθμός/τοπωνύμιο όταν έρθουν */ /* αλλαγή από άλλη καρτέλα */
B.spotFormAt=function(lat,lon,name){ spotForm(null,{lat:lat,lng:lon,name:name||''}); }; /* forms-1202: και το όνομα από το «Πού είναι το σημείο;» */
function spotForm(sp,ll){
  var e=sp||null, nm=h('input',{type:'text',maxlength:'60',value:e?e.name||'':(ll&&ll.name)||'',placeholder:T('π.χ. Ύφαλος Πωμού','e.g. Pomos reef')});
  var ty=h('select',{class:'select'}); SPT.forEach(function(t){ ty.append(h('option',{value:t,text:t})); }); if(e&&e.type) { if(SPT.indexOf(e.type)<0) ty.append(h('option',{value:e.type,text:e.type})); ty.value=e.type; }
  var dp=h('input',{type:'number',min:'0',max:'2000',step:'1',inputmode:'numeric',value:e&&e.depth!=null?e.depth:''}), nt=h('textarea',{rows:'2',maxlength:'400'}); nt.value=e?e.notes||'':'';
  var pv=h('input',{type:'checkbox',checked:!!(e&&e.priv)}), la=e?e.lat:ll.lat, lo=e?e.lon:ll.lng, stg=B.spotTagField?B.spotTagField(e):null; /* species-spots §1: ετικέτες ειδών */
  var err=h('p',{class:'err',role:'alert'});
  /* συντεταγμένες: μοίρες και λεπτά όπως στο πλότερ (δέχεται και δεκαδικές, DMS, «35 03.602 N»…), ίδιο με την κλασική (coords.js) */
  var PC=window.AlkyonCoord, cLa=h('input',{type:'text',autocomplete:'off',autocapitalize:'characters',spellcheck:'false',value:PC?PC.fmtOne(+la,'lat'):(+la).toFixed(5),'aria-label':T('Γεωγραφικό πλάτος','Latitude')}), cLo=h('input',{type:'text',autocomplete:'off',autocapitalize:'characters',spellcheck:'false',value:PC?PC.fmtOne(+lo,'lon'):(+lo).toFixed(5),'aria-label':T('Γεωγραφικό μήκος','Longitude')});
  cLa.addEventListener('input',function(){ if(PC&&/[EW]/i.test(cLa.value)&&/[NS]/i.test(cLa.value)){ var pr=PC.parsePair(cLa.value); if(pr){ cLa.value=PC.fmtOne(pr[0],'lat'); cLo.value=PC.fmtOne(pr[1],'lon'); } } });
  var cbx=B.coordBox?B.coordBox(+la,+lo):null, cRow=cbx?h('div',{class:'fld'},h('span',{text:T('Θέση','Position')}),cbx.el):h('div',{class:'g2'},h('label',{class:'fld'},h('span',{text:T('Πλάτος','Latitude')}),cLa),h('label',{class:'fld'},h('span',{text:T('Μήκος','Longitude')}),cLo));
  var f=h('form',{class:'bform',novalidate:true},!e&&B.plotterScan&&B.aiOn&&B.aiOn()?h('button',{class:'btn full',type:'button',text:'📷 '+T('Συντεταγμένες από φωτογραφία plotter','Coordinates from a plotter photo'),onclick:function(){ sh.close(true); B.plotterScan(); }}):null,h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),nm),h('label',{class:'fld'},h('span',{text:T('Τύπος','Type')}),ty),h('label',{class:'fld'},h('span',{text:T('Βάθος (m)','Depth (m)')}),dp),
    stg?stg.el:null,h('label',{class:'fld'},h('span',{text:T('Σημειώσεις','Notes')}),nt),h('label',{class:'tg'},pv,h('span',{text:T('Ιδιωτικό: δεν το βλέπουν οι φίλοι','Private: friends cannot see it')})),
    cRow,err,h('button',{class:'btn pri full',type:'submit',text:T('Αποθήκευση σημείου','Save spot')}),
    e?h('button',{class:'btn full del',type:'button',text:T('Διαγραφή σημείου','Delete spot'),onclick:function(){ B.ask(T('Να διαγραφεί το σημείο «'+(e.name||'')+'»; Τα ψάρια μένουν.','Delete the spot “'+(e.name||'')+'”? Catches stay.'),T('Διαγραφή','Delete'),true).then(function(y){ if(y){ if(!S().remove('spots',e.id)) return; sh.close(); B.toast(T('Το σημείο διαγράφηκε.','Spot deleted.')); drawData(); } }); }}):null);
  f.addEventListener('submit',function(ev){ ev.preventDefault(); var name=nm.value.trim(); if(!name){ err.textContent=T('Γράψε όνομα.','Enter a name.'); nm.focus(); return; }
    if(cbx){ var gg=cbx.get(); if(!gg){ err.textContent=T('Οι συντεταγμένες δεν διαβάζονται. Π.χ. N 35°03.602′ και E 32°23.856′.','The coordinates cannot be read. E.g. N 35°03.602′ and E 32°23.856′.'); return; } la=gg.lat; lo=gg.lon; }
    else if(PC){ var pa=PC.parse(cLa.value,'lat'), po=PC.parse(cLo.value,'lon'); if(isNaN(pa)||isNaN(po)||Math.abs(pa)>90||Math.abs(po)>180){ err.textContent=T('Οι συντεταγμένες δεν διαβάζονται. Π.χ. N 35°03.602′ και E 32°23.856′.','The coordinates cannot be read. E.g. N 35°03.602′ and E 32°23.856′.'); return; } la=pa; lo=po; }
    var rec=Object.assign({},e||{},{name:name,type:ty.value,lat:+(+la).toFixed(6),lon:+(+lo).toFixed(6),depth:dp.value===''?null:+dp.value,notes:nt.value.trim()}); if(pv.checked) rec.priv=true; else delete rec.priv; if(stg) stg.apply(rec);
    if(!S().save('spots',rec)) return; /* m-store-guard: το φύλλο μένει ανοιχτό */ sh.close(); drawData(); B.toast(e?T('Το σημείο ενημερώθηκε.','Spot updated.'):T('Το σημείο αποθηκεύτηκε.','Spot saved.')); });
  var sh=B.sheet({title:e?T('Επεξεργασία σημείου','Edit spot'):T('Νέο σημείο','New spot'),body:f,focus:e?null:'input'});
}
/* ---------- χάρτης εκτός σύνδεσης (ίδια μέθοδος και ίδια αποθήκη με την κλασική: cache alkyon-tiles, λίστα alkyon-offl) ---------- */
var R_=Math.PI/180, dl={run:false,cancel:false,done:0,total:0,fail:0}, dlBox=null;
function otx(lon,z){ return Math.floor((lon+180)/360*Math.pow(2,z)); }
function oty(lat,z){ var s2=Math.sin(Math.max(-85.05,Math.min(85.05,lat))*R_); return Math.floor((.5-Math.log((1+s2)/(1-s2))/(4*Math.PI))*Math.pow(2,z)); }
function ocnt(b,z){ return (otx(b.getEast(),z)-otx(b.getWest(),z)+1)*(oty(b.getSouth(),z)-oty(b.getNorth(),z)+1); }
function oplan(){ if(!map) return {ok:false}; var b=map.getBounds(), zc=Math.floor(map.getZoom()), z0=Math.max(6,zc-2), lay=cfg.base, seaOn=!!cfg.sea, cap=lay==='osm'?400:900, mul=seaOn?2:1, z1=Math.min(16,Math.max(z0,zc+3));
  for(;z1>=z0;z1--){ var n=0; for(var z=z0;z<=z1;z++) n+=ocnt(b,z)*mul; if(n<=cap) return {ok:true,b:b,z0:z0,z1:z1,n:n,lay:lay,sea:seaOn}; } return {ok:false,cap:cap}; }
/* v31z521: μαζί με τον χάρτη κατεβαίνουν και τα πλακίδια βάθους (χρώματα ή ισοβαθείς) που έχεις ανοιχτά */
function depthUrls(p){ var dm=dmode(), lay=dm===1?depthC:dm===2?depthK:null, out=[]; if(!lay||!map) return out; var was=map.hasLayer(lay);
  try{ if(!was){ lay.setOpacity(0); lay.addTo(map); }
    for(var z=p.z0;z<=p.z1;z++){ var x0=otx(p.b.getWest(),z), x1=otx(p.b.getEast(),z), y0=oty(p.b.getNorth(),z), y1=oty(p.b.getSouth(),z);
      for(var x=x0;x<=x1;x++) for(var y=y0;y<=y1;y++) out.push(lay.getTileUrl({x:x,y:y,z:z})); } }catch(e){}
  if(!was){ try{ map.removeLayer(lay); lay.setOpacity(.6); }catch(e){} } return out; }
function ourls(p){ var out=[], tpl=[TILES[p.lay]]; if(p.sea) tpl.push(TILES.sea);
  for(var z=p.z0;z<=p.z1;z++){ var x0=otx(p.b.getWest(),z), x1=otx(p.b.getEast(),z), y0=oty(p.b.getNorth(),z), y1=oty(p.b.getSouth(),z);
    for(var x=x0;x<=x1;x++) for(var y=y0;y<=y1;y++) for(var a=0;a<tpl.length;a++) out.push(tpl[a].replace('{z}',z).replace('{x}',x).replace('{y}',y)); } return out; }
function startDl(){
  if(!('caches' in window)){ B.toast(T('Ο browser δεν υποστηρίζει αποθήκευση χαρτών.','This browser cannot store maps.')); return; }
  var p=oplan(); if(!p.ok){ B.toast(T('Η περιοχή είναι πολύ μεγάλη. Κάνε μεγέθυνση στον χάρτη και ξαναδοκίμασε.','Area too large. Zoom in and try again.')); return; }
  var list=ourls(p).concat(depthUrls(p));
  /* offline-areas (§20): πριν το κατέβασμα, έλεγχος ορίου χώρου (ρωτά· δεν σβήνει τίποτα μόνο του) */
  (B.offline?B.offline.capCheck(list.length):Promise.resolve(true)).then(function(go){ if(!go) return;
  dl={run:true,cancel:false,done:0,total:list.length,fail:0}; paintDl();
  caches.open('alkyon-tiles').then(function(cache){ var i=0;
    function worker(){ if(dl.cancel||i>=list.length) return Promise.resolve(); var u=list[i++];
      return cache.match(u).then(function(hit){ if(hit) return; return fetch(u,{mode:'cors',credentials:'omit'}).then(function(r){ if(!r.ok) throw 0; return cache.put(u,r); }); }).catch(function(){ dl.fail++; }).then(function(){ dl.done++; if(dl.done%10===0||dl.done===dl.total) paintDl(); return worker(); }); }
    return Promise.all([worker(),worker(),worker(),worker()]);
  }).then(function(){ dl.run=false;
    var rec=ls.get('alkyon-offl',[])||[]; if(!dl.cancel&&dl.done-dl.fail>0){ rec.push({t:Date.now(),n:dl.done-dl.fail,lay:p.lay,s:p.b.getSouth(),w:p.b.getWest(),nn:p.b.getNorth(),e:p.b.getEast()}); ls.set('alkyon-offl',rec.slice(-20)); }
    paintDl(); B.toast(dl.cancel?T('Το κατέβασμα σταμάτησε.','Download stopped.'):(T('Ο χάρτης αποθηκεύτηκε: ','Map saved: ')+(dl.done-dl.fail)+T(' πλακίδια',' tiles')+(dl.fail?T(' · αποτυχίες: ',' · failed: ')+dl.fail:'')));
  }).catch(function(){ dl.run=false; paintDl(); B.toast(T('Το κατέβασμα απέτυχε.','Download failed.')); });
  }); }
function clearDl(){ B.ask(T('Να διαγραφούν όλοι οι χάρτες που κατέβασες;','Delete all downloaded maps?'),T('Διαγραφή','Delete'),true).then(function(y){ if(!y) return; ls.set('alkyon-offl',[]); (window.caches?caches.delete('alkyon-tiles'):Promise.resolve()).then(function(){ paintDl(); B.toast(T('Διαγράφηκαν.','Deleted.')); }); }); }
function paintDl(){ if(!dlBox||!dlBox.isConnected) return; var rec=ls.get('alkyon-offl',[])||[], tiles=rec.reduce(function(a,r){ return a+(r.n||0); },0), p=oplan(); dlBox.replaceChildren();
  dlBox.append(h('p',{class:'sub',text:dl.run?T('Κατεβαίνει… ','Downloading… ')+dl.done+'/'+dl.total:(rec.length?rec.length+T(' περιοχές · ',' areas · ')+tiles+T(' πλακίδια',' tiles'):T('Κατέβασε την περιοχή που βλέπεις για να δουλεύει χωρίς σήμα.','Download the area you see so it works without signal.'))}));
  if(dl.run){ dlBox.append(h('div',{class:'dlpb'},h('i',{style:{width:Math.round(dl.done/Math.max(1,dl.total)*100)+'%'}})),h('div',{class:'acts'},h('button',{class:'btn del',type:'button',text:T('Ακύρωση','Cancel'),onclick:function(){ dl.cancel=true; }}))); return; }
  dlBox.append(h('small',{class:'wn',text:p.ok?T('Τώρα: ~','Now: ~')+p.n+T(' πλακίδια, ζουμ ',' tiles, zoom ')+p.z0+'–'+p.z1+' ('+(p.lay==='osm'?T('οδικός','street'):T('δορυφορικός','satellite'))+(p.sea?' + '+T('σήματα','marks'):'')+')':T('Η περιοχή είναι πολύ μεγάλη. Κάνε μεγέθυνση.','Area too large. Zoom in.')}),
    h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Κατέβασμα','Download'),disabled:!p.ok,onclick:startDl}),rec.length?h('button',{class:'btn',type:'button',text:T('Διαγραφή','Clear'),onclick:clearDl}):null),
    B.offline?h('button',{class:'btn full offlbtn',type:'button',text:T('Χάρτες offline: λίστα, χώρος, διαγραφή ανά περιοχή ›','Offline maps: list, space, delete per area ›'),onclick:function(){ B.offline.open(); }}):null); /* offline-areas (§20) */ }
function offlineSection(body){ dlBox=h('div',{class:'dlbox'}); body.append(h('h3',{class:'h3',text:T('Χάρτης εκτός σύνδεσης','Offline map')}),dlBox,h('p',{class:'note',text:T('Αποθηκεύονται ο χάρτης και τα βάθη που βλέπεις. Η πρόγνωση, τα σημεία, τα ψάρια και ό,τι καιρό είδες τελευταία (άνεμος, κύμα, θερμοκρασία νερού) μένουν και χωρίς σήμα. Για νέα δεδομένα καιρού χρειάζεται σύνδεση.','The map and depths you see are saved. The forecast, spots, catches and the last weather you viewed (wind, waves, water temperature) stay available without signal. New weather data needs a connection.')})); paintDl(); }

/* 1.13.8: ζουμ με το δάχτυλο όπως στο Google Maps: διπλό πάτημα = ζουμ μέσα εκεί που πάτησες, διπλό πάτημα και σύρσιμο πάνω/κάτω = ζουμ με ένα δάχτυλο,
   πάτημα με δύο δάχτυλα = ζουμ έξω. Στο ποντίκι, το διπλό κλικ μένει όπως ήταν. */
function tapZoom(m,el){
  m.doubleClickZoom.disable();
  var last=0, lx=0, ly=0, st=null, two=null, done=0;
  function rot(){ try{ return window.AlkyonOrient&&AlkyonOrient.mode()!=='NU'; }catch(e){ return false; } }
  function pt(t){ var r=el.getBoundingClientRect(); return rot()?m.getSize().divideBy(2):L.point(t.clientX-r.left,t.clientY-r.top); }
  el.addEventListener('touchstart',function(e){ var t=e.touches;
    if(t.length===2){ st=null; two={t:Date.now(),x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2,mv:false}; return; }
    two=null; if(t.length!==1) { st=null; return; } var x=t[0].clientX, y=t[0].clientY, now=Date.now();
    if(now-last<300&&Math.hypot(x-lx,y-ly)<40){ st={y:y,z:m.getZoom(),p:pt(t[0]),drag:false,snap:m.options.zoomSnap}; try{ m.dragging.disable(); }catch(x2){} e.preventDefault(); }
    else st={first:true,x:x,y:y,t:now}; },{passive:false});
  el.addEventListener('touchmove',function(e){ var t=e.touches;
    if(two){ if(t.length!==2||Math.hypot((t[0].clientX+t[1].clientX)/2-two.x,(t[0].clientY+t[1].clientY)/2-two.y)>12) two.mv=true; return; }
    if(!st||t.length!==1) return;
    if(st.first){ if(Math.hypot(t[0].clientX-st.x,t[0].clientY-st.y)>12) st=null; return; }
    var dy=t[0].clientY-st.y; if(!st.drag&&Math.abs(dy)<8) return; st.drag=true; e.preventDefault();
    /* 1.14.7: όπως το τσίμπημα με δύο δάχτυλα του Leaflet (_move με pinch): ο χάρτης και τα επίπεδα απλώς μεγαλώνουν όσο σέρνεις,
       χωρίς να ξαναφορτώνονται/ξαναζωγραφίζονται σε κάθε βήμα· στο τέλος ένα κανονικό ζουμ */
    if(!st.mv){ st.mv=1; st.ll=m.containerPointToLatLng(st.p); try{ m._stop(); m._moveStart(true,false); }catch(x3){} }
    var z=Math.max(m.getMinZoom(),Math.min(m.getMaxZoom(),st.z+dy/90)); st.zz=z;
    try{ m._move(ctrFor(st.ll,st.p,z),z,{pinch:true,round:false}); }catch(x4){ m.options.zoomSnap=0; m.setZoomAround(st.p,z,{animate:false}); } },{passive:false});
  function ctrFor(ll,p,z){ var h=m.getSize().divideBy(2); return m.unproject(m.project(ll,z).subtract(p.subtract(h)),z); }
  el.addEventListener('touchend',function(e){ var now=Date.now();
    if(two){ var tw=two; if(e.touches.length===0){ two=null; if(!tw.mv&&now-tw.t<300){ done=now; m.setZoom(Math.round(m.getZoom())-1); } } return; }
    if(!st) return; var s0=st; st=null;
    if(s0.first){ if(now-s0.t<300){ last=now; lx=s0.x; ly=s0.y; } return; }
    last=0; try{ m.dragging.enable(); }catch(x){} m.options.zoomSnap=s0.snap==null?1:s0.snap; done=now; e.preventDefault();
    if(s0.drag&&s0.mv&&m._animateZoom){ var zr=m._limitZoom(Math.round(s0.zz==null?m.getZoom():s0.zz)); try{ m._animateZoom(ctrFor(s0.ll,s0.p,zr),zr,true); }catch(x5){ m.setZoomAround(s0.p,zr,{animate:true}); } }
    else if(s0.drag) m.setZoomAround(s0.p,Math.round(m.getZoom()),{animate:true}); else m.setZoomAround(s0.p,Math.min(m.getMaxZoom(),Math.round(m.getZoom())+1)); },{passive:false});
  m.on('dblclick',function(e){ if(Date.now()-done<900) return; var oe=e.originalEvent; if(oe&&oe.sourceCapabilities&&oe.sourceCapabilities.firesTouchEvents) return; m.setZoomAround(e.containerPoint,m.getZoom()+(oe&&oe.shiftKey?-1:1)); });
}
var LIC={lefty:'<svg viewBox="0 0 24 24"><path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v6M15 10V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.5 13a1.5 1.5 0 0 1 2.5-1.6L9 14"/></svg>',dlsn:'<svg viewBox="0 0 24 24"><path d="M4 19c3-2 5-2 8 0s5 2 8 0"/><path d="M7 14V5h7l-2 3 2 3H7"/></svg>',gsat:'<svg viewBox="0 0 24 24"><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M3 12h5M16 12h5M12 3v5M12 16v5"/><path d="M4 4l3 3M17 17l3 3"/></svg>',ganom:'<svg viewBox="0 0 24 24"><path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M18 6h3M19.5 4.5v3M18 11h3"/></svg>',gchl:'<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2.5"/><circle cx="16" cy="7" r="2"/><circle cx="12" cy="14" r="3"/><circle cx="18" cy="16" r="1.6"/><circle cx="6" cy="17" r="1.6"/></svg>',sect:'<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M3 9c3 0 4 2 6 4s4 5 12 5"/><path d="M3 21h18"/><circle cx="5" cy="6" r="1.5"/></svg>',cloudsat:'<svg viewBox="0 0 24 24"><path d="M7 19a4.5 4.5 0 1 1 1.4-8.8A5.5 5.5 0 0 1 19 12a3.5 3.5 0 0 1-1 7H7z"/><path d="M4 4l3 3M9 3v3M3 9h3"/></svg>',cloudfc:'<svg viewBox="0 0 24 24"><path d="M7 18a5 5 0 1 1 1.6-9.7A6 6 0 0 1 20 11a4 4 0 0 1-1 7H7z"/></svg>',rainfc:'<svg viewBox="0 0 24 24"><path d="M7 14a5 5 0 1 1 1.6-9.7A6 6 0 0 1 20 8a4 4 0 0 1-2 7.5"/><path d="M12.5 11l-3 5h3l-1.5 5"/></svg>',relief:'<svg viewBox="0 0 24 24"><path d="M2 18l5-7 4 4 3-5 8 8z"/><path d="M7 11l2 5M14 10l-1 6"/></svg>',band:'<svg viewBox="0 0 24 24"><path d="M3 6c3 2 6 2 9 0s6-2 9 0"/><path d="M3 11c3 2 6 2 9 0s6-2 9 0"/><path d="M3 16c3 2 6 2 9 0s6-2 9 0"/><path d="M3 8.5h18v5H3z" fill="currentColor" opacity=".25" stroke="none"/></svg>',shoal:'<svg viewBox="0 0 24 24"><path d="M2 8c2-1.3 4-1.3 6 0s4 1.3 6 0 4-1.3 6 0"/><path d="M5 19l4-6 3 3 2-3 5 6z"/><path d="M12 2v3"/></svg>',mydepth:'<svg viewBox="0 0 24 24"><path d="M3 5h18"/><path d="M4 9l3 3 3-2 4 4 3-3 3 2"/><path d="M5 16h2M10 18h2M15 17h2M19 19h1"/></svg>',srep:'<svg viewBox="0 0 24 24"><path d="M2 10c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 16c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><circle cx="19" cy="4.5" r="2.2"/></svg>',rain:'<svg viewBox="0 0 24 24"><path d="M7 15a5 5 0 1 1 1.6-9.7A6 6 0 0 1 20 9a4 4 0 0 1-2 7.5"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>',best:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/></svg>',chl:'<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2.2"/><circle cx="15" cy="6" r="1.6"/><circle cx="12" cy="13" r="2.6"/><circle cx="18" cy="14" r="1.8"/><circle cx="8" cy="17" r="1.6"/></svg>',sats:'<svg viewBox="0 0 24 24"><path d="M4 18l4-4M10 8l6 6M7 11l6-6 6 6-6 6z"/><path d="M3 21c2 0 3-1 3-3"/></svg>',sst:'<svg viewBox="0 0 24 24"><path d="M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M17 7h3M17 11h3"/></svg>',heat:'<svg viewBox="0 0 24 24"><path d="M12 3c2 3.5 6 6.2 6 11a6 6 0 0 1-12 0c0-3 1.6-4.9 3-6.5.3 2 1.4 3.2 2.7 3.6C11.3 8.6 11 5.7 12 3z"/></svg>',gear:'<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18M7 4v16M12 4v16M17 4v16"/></svg>',
  sat:'<svg viewBox="0 0 24 24"><path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z"/><path d="M9 4v13M15 7v13"/></svg>',
  wind:'<svg viewBox="0 0 24 24"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8a3 3 0 1 1-3 3"/></svg>',
  wave:'<svg viewBox="0 0 24 24"><path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/></svg>',
  cur:'<svg viewBox="0 0 24 24"><path d="M4 17c4-1 6-5 9-9"/><path d="M9 7h4v4"/><path d="M11 20c4-1 6-4 8-8"/><path d="M15 12h4v4"/></svg>',
  st:'<svg viewBox="0 0 24 24"><path d="M6 21V4"/><path d="M6 4h11l-3 3.5 3 3.5H6"/><path d="M3 21h6"/></svg>',
  card:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10h4M7 14h7M15 10h2"/></svg>',
  hab:'<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M7 20c0-5 2-8 2-12M12 20c0-6-2-9 0-14M17 20c0-4-2-7-1-10"/></svg>',
  depth:'<svg viewBox="0 0 24 24"><path d="M3 6c3 0 3 2 6 2s3-2 6-2 3 2 6 2"/><path d="M12 11v9M8 16l4 4 4-4"/></svg>',
  marks:'<svg viewBox="0 0 24 24"><path d="M12 3v14"/><path d="M8 7h8l-2 4h-4z"/><path d="M5 21h14"/></svg>',
  zone:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>',
  mpa:'<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z"/></svg>',
  nav:'<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  port:'<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V21M8 11h8"/><path d="M4 14c0 4 3.6 7 8 7s8-3 8-7"/></svg>',
  cross:'<svg viewBox="0 0 24 24"><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/><circle cx="12" cy="12" r="1.2"/></svg>',
  spot:'<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  fish:'<svg viewBox="0 0 32 24"><path d="M3 12C8 4.5 17 4 22 12c-5 8-14 7.5-19 0z"/><path d="M22 12l7-6.5v13z"/></svg>',
  dam:'<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M6 20V9l6-4 6 4v11"/><path d="M9 14c1 1 2 1 3 0s2-1 3 0"/></svg>',
  miss:'<svg viewBox="0 0 32 24"><path d="M3 12C8 4.5 17 4 22 12c-5 8-14 7.5-19 0z"/><path d="M22 12l7-6.5v13z"/><path d="M4 21L26 3"/></svg>',
  shop:'<svg viewBox="0 0 24 24"><path d="M4 9h16l-1.2 10.5a1.5 1.5 0 0 1-1.5 1.5H6.7a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/></svg>',
  imp:'<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9 14l3 3 3-3"/></svg>',
  off:'<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 18z"/><path d="M12 9.5v6M9.5 13l2.5 2.5 2.5-2.5"/></svg>',
  dl:'<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 20h16"/></svg>',
  share:'<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'};
function layersSheet(o){ o=o&&o.into?o:{}; /* 1.7.4: o.into = μέσα στο μενού του καθαρού χάρτη (ίδιο περιεχόμενο, χωρίς τα 4 γρήγορα στρώματα) */
  var body=h('div',{class:'lyr'}), ready=!!window.AlkyonWindMap, tiles=[];
  /* πλακίδιο: icon, τίτλος, υπότιτλος, get() → ενεργό, set(v) */
  function tile(ic,lab,sub,get,set,dis){ var b=h('button',{type:'button',class:'ltile','data-fk':'l:'+ic,disabled:!!dis,onclick:function(){ set(!get()); setTimeout(paint,60); setTimeout(paint,600); }},h('span',{class:'lic',html:LIC[ic]}),h('b',{text:lab}),sub?h('small',{text:sub}):null);
    var t={b:b,get:get,set:set,k:ic,dis:!!dis}; tiles.push(t); return b; }
  function paint(){ tiles.forEach(function(t){ var on=false; try{ on=!!t.get(); }catch(e){} t.b.setAttribute('aria-pressed',String(on)); }); prePaint(); if(B.qpaint) B.qpaint(); }
  /* στάδιο 4 (28/11/2026): έτοιμοι συνδυασμοί στρωμάτων ανά τρόπο ψαρέματος. Ανοίγουν ό,τι χρειάζεται και κλείνουν τα υπόλοιπα στρώματα καιρού/θάλασσας·
     δεν αγγίζουν τον χάρτη βάσης, τα βάθη, τα «Δικά μου» και την «Απαγόρευση». */
  var PREM=['best','wind','wave','cur','sst','chl','gsat','depth','relief','band','shoal','rain','cloudsat','srep','st','nav'];
  var PRE=[['troll',T('Συρτή','Trolling'),['sst','chl','cur']],['bottom',T('Βυθός, καθετή','Bottom, jigging'),['depth','relief','cur']],['shore',T('Στεριά','Shore'),['wave','wind','shoal']],
    ['safe',T('Ασφάλεια','Safety'),['wind','wave','rain','nav','shoal']],['clean',T('Καθαρός','Clean'),[]]];
  var pre=h('div',{class:'lpre',role:'group','aria-label':T('Έτοιμοι συνδυασμοί','Presets')});
  function preOn(keys){ return tiles.filter(function(t){ return PREM.indexOf(t.k)>=0&&!t.dis; }).every(function(t){ var on=false; try{ on=!!t.get(); }catch(e){} return on===(keys.indexOf(t.k)>=0); }); }
  function prePaint(){ if(!pre) return; [].forEach.call(pre.children,function(b){ b.setAttribute('aria-pressed',String(preOn(b._keys))); }); }
  function preSet(keys){ tiles.forEach(function(t){ if(PREM.indexOf(t.k)<0||t.dis) return; var want=keys.indexOf(t.k)>=0, on=false; try{ on=!!t.get(); }catch(e){} if(on!==want){ try{ t.set(want); }catch(e){} } });
    setTimeout(paint,80); setTimeout(paint,700); }
  PRE.forEach(function(x){ var b=h('button',{type:'button',class:'chip lprb','data-pre':x[0],text:x[1],onclick:function(){ preSet(x[2]); }}); b._keys=x[2]; pre.append(b); });
  function grid(title,items){ body.append(h('h3',{class:'lyh',text:title}),h('div',{class:'lgrid'},items.filter(Boolean))); }
  /* χάρτης βάσης: δύο μεγάλα πλακίδια με προεπισκόπηση */
  var bases=h('div',{class:'lbase'});
  [['sat',T('Δορυφόρος','Satellite')],['osm',T('Δρόμοι','Streets')]].forEach(function(o){ bases.append(h('button',{type:'button',class:'lbt '+o[0],'aria-pressed':String(cfg.base===o[0]),onclick:function(){ cfg.base=o[0]; saveCfg(); drawBase(); applyDepth(); [].forEach.call(bases.children,function(x){ x.setAttribute('aria-pressed',String(x.classList.contains(o[0]))); }); }},h('span',{class:'lprev'}),h('b',{text:o[1]}))); });
  try{ var cc=map.getCenter(), zz=Math.max(3,Math.min(14,Math.round(map.getZoom())-1)), nz=Math.pow(2,zz), tx=Math.floor((cc.lng+180)/360*nz), lr=cc.lat*Math.PI/180, ty=Math.floor((1-Math.log(Math.tan(lr)+1/Math.cos(lr))/Math.PI)/2*nz);
    [].forEach.call(bases.children,function(bt){ var k=bt.classList.contains('sat')?'sat':'osm', u=TILES[k].replace('{z}',zz).replace('{x}',tx).replace('{y}',ty).replace('{s}','a'), pv=bt.querySelector('.lprev'), im=new Image();
      im.onload=function(){ pv.style.backgroundImage='url("'+u+'")'; pv.classList.add('real'); }; im.src=u; }); }catch(e){}
  /* map-menu 1.14.216 (Κ1.49, Dinos 9/12 08:08): νέα σειρά ομάδων — Έτοιμα · Πού να πάω · Καιρός · Θάλασσα · Βυθός και βάθη ·
     Κανόνες και πλοήγηση · Τα δικά μου · (Εργαλεία, Ενέργειες) · Χάρτης · Υπόμνημα. Ίδια στο μενού του χάρτη και στο φύλλο «Στρώματα χάρτη». */
  body.append(h('h3',{class:'lyh',text:T('Έτοιμα','Presets')}),pre);
  if(B.bestSpots) grid(T('Πού να πάω','Where to go'),[tile('best',T('Καλύτερα σημεία','Best spots'),T('καιρός, τροφή, νερό, βυθός','weather, food, water, seabed'),function(){ return B.bestSpots.on(); },function(v){ B.bestSpots.set(v); })]);
  /* m-layers-menu (16/12/2026, Dinos 08:34): ένα «Βροχή» (Κύπρος: ραντάρ τώρα, κουμπί για την πρόγνωση· αλλού: πρόγνωση)· βγαίνει «Σύννεφα (πρόγνωση)»·
     «Σύννεφα (δορυφόρος)» τελευταίο· η «Κάρτα καιρού» (κλασικός) στο Προφίλ › Ρυθμίσεις › Χάρτης. Η ενιαία ταινία ώρας: επόμενο branch m-timeline. */
  var cyR=(function(){ try{ return map&&inCyR(); }catch(e){ return false; } })();
  grid(T('Καιρός','Weather'),[
    tile('wind',T('Άνεμος','Wind'),T('ροή, 7 μέρες','flow, 7 days'),windOn,setWind,!ready),
    tile('rain',T('Βροχή, καταιγίδες','Rain, thunder'),cyR?T('τώρα: ραντάρ · μετά: πρόγνωση','now: radar · later: forecast'):T('πρόγνωση 7 ημερών','7-day forecast'),function(){ return !!(cfg.rain||cfg.rainfc); },function(v){ if(!v){ cfg.rain=false; cfg.rainfc=false; saveCfg(); rainStop(); drawRainFc(); return; } if(cyR){ cfg.rain=true; barOnly('rain'); saveCfg(); drawRain(); drawRainFc(); } else { cfg.rainfc=true; barOnly('rainfc'); saveCfg(); drawRainFc(); drawRain(); } }),
    tile('st',T('Σταθμοί','Stations'),T('πραγματικές μετρήσεις','measured'),function(){ return pressed('bWindSt'); },setStations,!ready),
    tile('cloudsat',T('Σύννεφα (δορυφόρος)','Clouds (satellite)'),mapUI()==='clean'?T('τώρα: δορυφόρος · μετά: πρόγνωση','now: satellite · later: forecast'):T('πραγματικά, ανά 10′','actual, every 10 min'),function(){ return !!cfg.cloudsat; },function(v){ cfg.cloudsat=v; if(v) barOnly('cloudsat'); saveCfg(); drawCloudSat(); drawRainFc(); })]);
  grid(T('Θάλασσα','Sea'),[
    tile('wave',T('Κύμα','Waves'),T('ύψος, 7 μέρες','height, 7 days'),seaOn,setSeaSt,!ready),
    tile('cur',T('Ρεύματα','Currents'),T('τώρα, σε kn','now, in kn'),function(){ return !!cfg.cur; },function(v){ cfg.cur=v; saveCfg(); currents(true); }),
    /* m-layers-menu: «Νερό» + «Νερό vs κανονικό» → ένα «Νερό» με διακόπτη Πραγματική / Απόκλιση από κάτω */
    tile('sst',T('Νερό','Water'),cfg.ganom?T('°C πάνω/κάτω από το κανονικό της εποχής','°C above/below the seasonal normal'):T('θερμοκρ., μέτωπα','temp., fronts'),function(){ return !!((B.sst&&B.sst.on())||cfg.ganom); },function(v){ if(v){ if(cfg.ganom){ drawGibs(); } else if(B.sst) B.sst.set(true); } else { if(B.sst) B.sst.set(false); if(cfg.ganom){ cfg.ganom=false; saveCfg(); drawGibs(); } } setTimeout(sstSeg,80); }),
    tile('chl',T('Τροφή','Food'),T('χλωροφύλλη: δείκτης τροφής, όχι ψάρια','chlorophyll: a food indicator, not fish'),function(){ return !!cfg.chl; },function(v){ cfg.chl=v; saveCfg(); drawSat(); if(v) setTimeout(function(){ satNote('chl'); },900); }),
    B.seaRep?tile('srep',T('Αναφορές θάλασσας','Sea reports'),T('από ψαράδες, 6 ώρες','from anglers, 6 hours'),function(){ return B.seaRep.on(); },function(v){ B.seaRep.set(v); }):null, /* 1.9.17 */]);
  var sstBox=h('div',{class:'ldepth lsst'}); function sstSeg(){ var on=!!((B.sst&&B.sst.on())||cfg.ganom); sstBox.hidden=!on; sstBox.replaceChildren(B.seg([['real',T('Πραγματική','Actual')],['anom',T('Απόκλιση','Difference')]],cfg.ganom?'anom':'real',function(v){
      if(v==='anom'){ if(B.sst) B.sst.set(false); cfg.ganom=true; saveCfg(); drawGibs(); setTimeout(function(){ gibsNote('ganom'); },700); } else { cfg.ganom=false; saveCfg(); drawGibs(); if(B.sst) B.sst.set(true); } setTimeout(paint,80); setTimeout(sstSeg,90); },T('Νερό','Water'))); }
  sstSeg(); body.append(sstBox);
  /* m-map-declutter: οι τελείες δεν έχουν πια μόνιμη ετικέτα πάνω στον χάρτη· η εξήγηση μένει εδώ και στην ετικέτα του σταυρού */
  if(B.ownZone&&B.ownZone.can()) body.append(h('button',{type:'button',class:'linkbtn lozq',onclick:function(){ B.ownZone.sheet(); }},h('span',{'aria-hidden':'true',text:'ⓘ '}),T('Κύμα: τι είναι οι τελείες στη θάλασσα; ›','Waves: what are the dots on the sea? ›')));
  /* m-zones-fix: τα φράγματα έξω από τη «Θάλασσα»· ομάδα «Γλυκά νερά» μόνο όταν ο χάρτης είναι στην Κύπρο (μόνο εκεί υπάρχουν δεδομένα) */
  if((function(){ try{ return map&&inCyR(); }catch(e){ return false; } })()) grid(T('Γλυκά νερά','Freshwater'),[
    tile('dam',T('Φράγματα','Reservoirs'),T('πληρότητα','levels'),function(){ return !!cfg.dams; },function(v){ cfg.dams=v; saveCfg(); drawOverlays(); })]);
  /* βάθη: πλακίδιο + επιλογή τρόπου */
  var dm=dmode(), dl=(window.AlkyonDense&&AlkyonDense.mode())||ls.get('alkyon-dl','std'), dbox=h('div',{class:'ldepth'});
  function dpaint(){ dbox.replaceChildren(B.seg([['0',T('Κλειστά','Off')],['1',T('Χρώματα','Colours')],['2',T('Γραμμές','Lines')]],String(dm),function(v){ dm=+v; setDepth(dm,dm===2?dl:null); dpaint(); paint(); },T('Βάθη θάλασσας','Sea depths')));
    if(dm===2) dbox.append(B.seg([['std',T('Στάνταρ','Standard')],['5','5 m'],['10','10 m'],['20','20 m']],dl,function(v){ dl=v; setDepth(2,v); },T('Πυκνότητα γραμμών','Line density')),h('small',{class:'wn',text:T('Οι γραμμές 5, 10 και 20 m φαίνονται από ζουμ 11 και πάνω.','The 5, 10 and 20 m lines show from zoom 11 up.')})); }
  dpaint();
  body.append(h('h3',{class:'lyh',text:T('Βυθός και βάθη','Seabed and depths')}),h('div',{class:'mcsub',text:T('Βάθη θάλασσας','Sea depths')}),dbox,h('div',{class:'lgrid'},[
    B.shallows?tile('shoal',T('Ρηχά & ξέρες','Shallows & shoals'),T('κάτω από 10 m','under 10 m'),function(){ return B.shallows.on(); },function(v){ B.shallows.set(v); }):null, /* 1.13.4 */,
    B.seafloor?tile('relief',T('Σκιές βυθού','Seabed shading'),T('το σχήμα του βυθού σε σκιές','the seabed shape as shading'),function(){ return B.seafloor.relief(); },function(v){ B.seafloor.setRelief(v); }):null, /* 1.13.8 */,
    tile('depth',T('Σημεία βυθού','Seabed features'),T('σημάδια: drop-offs, ξέρες, ναυάγια','marks: drop-offs, shoals, wrecks'),function(){ return !!(B.seabed&&B.seabed.on()); },function(v){ if(B.seabed) B.seabed.set(v); }),
    B.seafloor?tile('band',T('Ζώνη βάθους','Depth band'),(function(){ var r=B.seafloor.range(); return (r.sp?r.sp+' ':'')+r.a+'–'+r.b+' m'; })(),function(){ return B.seafloor.band(); },function(v){ B.seafloor.setBand(v); }):null,
    B.mydepth||B.sounder?tile('mydepth',T('Ο βυθός μου','My depths'),T('από το βυθόμετρό σου','from your sounder'),function(){ return !!(B.mydepth&&B.mydepth.on()); },function(v){ if(B.mydepth) B.mydepth.set(v); }):null, /* 1.10.12 */,
    B.habitat&&(!B.habitat.ok||B.habitat.ok())?tile('hab',T('Βιότοπος βυθού','Seabed habitat'),T('ποσειδωνία, ύφαλοι, άμμος','Posidonia, reef, sand'),function(){ return !!B.habitat.on(); },function(v){ B.habitat.set(v); }):null].filter(Boolean)));
  grid(T('Κανόνες και πλοήγηση','Rules and navigation'),[
    tile('zone',T('Απαγόρευση','No fishing'),viewReg()==='cy'?T('Τμήμα Αλιείας','Fisheries Dept'):'ProtectedSeas',function(){ return !!cfg.zones; },function(v){ cfg.zones=v; saveCfg(); drawOverlays(); }),
    cbtn('bNav')?tile('nav',T('Περιορισμοί','Restrictions'),'ProtectedSeas',function(){ return pressed('bNav'); },function(v){ if(pressed('bNav')!==v){ var b=cbtn('bNav'); if(b) b.click(); } }):null,
    (function(){ var tb=tile('marks',T('Ναυτικά σήματα','Sea marks'),'OpenSeaMap',function(){ return !!cfg.sea; },function(v){ cfg.sea=v; saveCfg(); drawBase(); applyDepth(); });
      return h('div',{class:'ltw'},tb,h('button',{type:'button',class:'ltinfo','aria-label':T('Τι σημαίνουν τα σύμβολα','What the symbols mean'),title:T('Τι σημαίνουν τα σύμβολα','What the symbols mean'),text:'i',
        onclick:function(ev){ ev.stopPropagation(); if(B.seamarks) B.seamarks.legend(); else if(B.loadScripts) B.loadScripts(['seamarks.js']).then(function(){ if(B.seamarks) B.seamarks.legend(); }); }})); })(),
    B.dlsNames&&B.dlsNames.ok()?tile('dlsn',T('Τοπωνύμια θάλασσας','Sea place names'),T('ΤΚΧ · CC BY 4.0','DLS · CC BY 4.0'),function(){ return B.dlsNames.on(); },function(v){ B.dlsNames.set(v); }):null, /* dls-data 1.14.220: μόνο admin + testers */
    cbtn('bPorts')?tile('port',T('Λιμάνια','Ports'),T('και ράμπες','and ramps'),function(){ return pressed('bPorts'); },function(v){ if(pressed('bPorts')!==v){ var b=cbtn('bPorts'); if(b) b.click(); } }):null]);
  grid(T('Τα δικά μου','My data'),[
    tile('spot',T('Σημεία','Spots'),T('τα σημεία σου','your spots'),function(){ return !!cfg.spots; },function(v){ cfg.spots=v; saveCfg(); drawData(); }),
    tile('fish',T('Ψάρια','Catches'),T('ανά είδος','by species'),function(){ return !!cfg.fish; },function(v){ cfg.fish=v; saveCfg(); drawData(); }),
    tile('heat',T('Πού πιάνω','Where I catch'),T('ανά μήνα, είδος','by month, species'),function(){ return !!cfg.heat; },function(v){ cfg.heat=v; saveCfg(); drawHeat(); if(v) setTimeout(heatSheet,250); }),
    tile('miss',T('Χαμένα','Lost bites'),T('τσιμπήματα','missed fish'),function(){ return !!cfg.lost; },function(v){ cfg.lost=v; saveCfg(); drawData(); })]);
  /* Χάρτης: τύπος, άνεμος στη στεριά, σταυρός (στο τέλος, πριν από το υπόμνημα) */
  var mapEls=[h('h3',{class:'lyh',text:T('Χάρτης','Map')}),h('div',{class:'mcsub',text:T('Τύπος χάρτη','Map type')}),bases];
  /* m-layers-menu: «Δορυφόρος (χθες)» στην ομάδα Χάρτης· ρυθμίσεις (άνεμος στη στεριά, σταυρός, κουμπιά αριστερά) στο Προφίλ › Ρυθμίσεις › Χάρτης */
  mapEls.push(h('div',{class:'lgrid'},[tile('gsat',T('Δορυφόρος (χθες)','Satellite (yesterday)'),T('φωτογραφία, NASA','photo, NASA'),function(){ return !!cfg.gsat; },function(v){ cfg.gsat=!!v; saveCfg(); drawGibs(); if(v) setTimeout(function(){ gibsNote('gsat'); },700); })]));
  mapEls.push(h('button',{type:'button',class:'li lmset',onclick:function(){ B.closeSheet&&B.closeSheet(); try{ if(mcDr) mcClose(); }catch(e){} ls.set('alkyon-v4-ptab','set'); location.hash='#profile'; setTimeout(function(){ if(B.mapSettings) B.mapSettings(); },600); }},h('span',{class:'tx'},h('b',{text:T('Ρυθμίσεις χάρτη ›','Map settings ›')}),h('small',{text:T('Άνεμος στη στεριά, σταυρός, κουμπιά αριστερά: Προφίλ › Ρυθμίσεις › Χάρτης','Wind over land, crosshair, buttons on the left: Profile › Settings › Map')}))));
  if(false&&B.landWx){ var lwb=h('div',{class:'ldepth'}); lwb.append(B.seg([['faint',T('Αχνός','Faint')],['mid',T('Κανονικός','Normal')],['full',T('Πλήρης','Full')]],B.landWx(),function(v){ B.landWx(v); },T('Άνεμος πάνω από τη στεριά','Wind over land')),h('small',{class:'wn',text:T('Πόσο φαίνεται το χρώμα του ανέμου πάνω από τη στεριά. «Πλήρης» = όπως το Windy.','How much wind colour shows over land. “Full” = like Windy.')}));
    mapEls.push(h('div',{class:'mcsub',text:T('Άνεμος πάνω από τη στεριά','Wind over land')}),lwb); }
  if(false) mapEls.push(h('div',{class:'lgrid'},[tile('cross',T('Σταυρός','Crosshair'),T('στο κέντρο του χάρτη','in the map centre'),function(){ return cfg.cross!==false; },function(v){ cfg.cross=!!v; saveCfg(); crossShow(); crossSync(); }),
    /* m-topcard: αριστερόχειρες · η στήλη κουμπιών (στόχευση, στρώματα) στην αριστερή άκρη */
    tile('lefty',T('Κουμπιά αριστερά','Buttons on the left'),T('για αριστερόχειρες','for left-handers'),function(){ return ls.get('alkyon-v4-lefty',false)===true; },function(v){ ls.set('alkyon-v4-lefty',!!v); if(B.colPos) B.colPos(); })]));
  /* ενέργειες */
  var acts=h('div',{class:'list lacts'});
  function act(ic,lab,sub,fn){ acts.append(h('button',{class:'li',type:'button','data-fk':'a:'+ic,onclick:fn},h('span',{class:'ic lic',html:LIC[ic]}),h('span',{class:'tx'},h('b',{text:lab}),sub?h('small',{text:sub}):null),B.icon('chev'))); }
  if(B.nearShops) act('shop',T('Κοντινά μαγαζιά ψαρικής','Nearby tackle shops'),T('Ανοίγει το Google Maps γύρω από τη θέση σου','Opens Google Maps around your position'),function(){ B.closeSheet(); B.nearShops(); });
  if(B.importSheet) act('imp',T('Εισαγωγή από plotter ή ρολόι','Import from plotter or watch'),'GPX · KML · CSV · FIT',function(){ B.closeSheet(); B.importSheet(); });
  if(B.section&&!o.into) act('sect',T('Τομή βυθού','Seabed section'),T('Από τον σταυρό: βάθος και τύπος βυθού εκεί που ρίχνεις','From the crosshair: depth and seabed type where you cast'),function(){ B.closeSheet(); var c=crossNow(); B.section.open(c.lat,c.lng); }); /* map-menu 1.14.216: στο πλαϊνό μενού είναι πλακίδιο στα Εργαλεία */
  act('spot',T('Σημείο στον σταυρό','Spot at the crosshair'),T('Ή κράτα πατημένο τον χάρτη','Or long-press the map'),function(){ B.closeSheet(); spotForm(null,crossNow()); });
  if(B.gearPanel&&!o.into) act('gear',T('Παραγάδι, δίχτυ, ζεμπίλι','Longline, net, pot'),T('Ρίψη και ανέβασμα εργαλείων','Set and haul gear'),function(){ B.closeSheet(); B.gearPanel(); });
  act('off',T('Χάρτης εκτός σύνδεσης','Offline map'),T('Κατέβασε την περιοχή που βλέπεις','Download the area you see'),function(){ var bx=h('div',{class:'bform'}); offlineSection(bx); B.sheet({title:T('Χάρτης εκτός σύνδεσης','Offline map'),body:bx,stack:true}); });
  if(window.AlkyonPorts) act('plus',T('Πρόσθεσε λιμάνι ή ράμπα','Add a port or ramp'),T('Πάτα μετά στον χάρτη','Then tap the map'),function(){ B.closeSheet(); B.closeSheet(); AlkyonPorts.startAdd(); });
  if(B.shareSpots) act('share',T('Στείλε τα σημεία μου','Send my spots'),T('Σύνδεσμος για φίλο','A link for a friend'),function(){ B.shareSpots(S().raw('spots').filter(function(x){ return !x.deleted&&typeof x.lat==='number'; })); });
  body.append(h('h3',{class:'lyh',text:o.into?T('Ενέργειες','Actions'):T('Εργαλεία','Tools')}),acts);
  /* υπόμνημα: σύμβολα και χρώματα περιοχών (όπως η κλασική) */
  var Z=window.AlkyonZoneCols||{noentry:'#9f1239',nofish:'#e02020',season:'#e8890c'}, leg=h('div',{class:'legend'});
  [['<span class="lg me"></span>',T('Η θέση σου','Your position')],['<span class="lg fish many">3</span>',T('Πολλά ψάρια μαζί','Several catches')],['<span class="lg fmiss">✕</span>',T('Χαμένο τσίμπημα','Lost bite')],
    ['<span class="lg fg" style="--g:#8d5a2b"></span>',T('Σφυρίδες, ροφοί','Groupers')],['<span class="lg fg" style="--g:#3f78a8"></span>',T('Λαβράκια','Sea bass')],['<span class="lg fg" style="--g:#c59a12"></span>',T('Σαργοί, φαγκριά, συναγρίδες','Breams, dentex')],
    ['<span class="lg fg" style="--g:#1d55c4"></span>',T('Πελαγικά (τόνος, μαγιάτικο)','Pelagics (tuna, amberjack)')],['<span class="lg fg" style="--g:#d9472b"></span>',T('Μπαρμπούνια','Red mullet')],['<span class="lg fg" style="--g:#8e44ad"></span>',T('Καλαμάρια, σουπιές, χταπόδια','Squid, cuttlefish, octopus')],['<span class="lg fg" style="--g:#2b8c7a"></span>',T('Άλλα ψάρια','Other fish')],
    ['<span class="lg spot" style="background:#b5532c"></span>',T('Σημείο: βράχια / ύφαλος','Spot: rocks / reef')],['<span class="lg spot" style="background:#d9b44a"></span>',T('Σημείο: άμμος','Spot: sand')],['<span class="lg wrk mine">'+WGLYPH+'</span>',T('Σημείο: ναυάγιο (δικό σου)','Spot: wreck (yours)')],['<span class="lg wrk">'+WGLYPH+'</span>',T('Ναυάγιο (δημόσια δεδομένα)','Wreck (public data)')],['<span class="lg spot" style="background:#6d4c9f"></span>',T('Σημείο: ταμπλάς','Spot: ledge')],['<span class="lg spot" style="background:#1e88c9"></span>',T('Σημείο: ρεύμα / ανοιχτά','Spot: current / open')],['<span class="lg spot" style="background:#2e7d4f"></span>',T('Σημείο: λιμάνι / μόλος','Spot: port / jetty')],['<span class="lg spot"></span>',T('Σημείο: άλλο','Spot: other')],
    ['<span class="lg mob">MOB</span>',T('Άνθρωπος στη θάλασσα','Man overboard')],['<span class="lg zn" style="--c:'+Z.nofish+'"></span>',T('Απαγόρευση αλιείας · ισχύει τώρα','No fishing · in force now')],['<span class="lg zn ne" style="--c:'+Z.noentry+'"></span>',T('Ούτε διέλευση σκαφών · ισχύει τώρα','No boats allowed · in force now')],['<span class="lg zn off" style="--c:'+Z.season+'"></span>',T('Εποχική · σήμερα δεν ισχύει','Seasonal · not today')]]
    .filter(function(r,i){ /* m-layers-menu: μόνο ό,τι είναι ανοιχτό (θέση πάντα· ψάρια με «Ψάρια»· σημεία/ναυάγια με «Σημεία»· MOB σε έξοδο ή αν υπάρχει· ζώνες με «Απαγόρευση») */
      if(i===0) return true; if(i<=2) return !!(cfg.fish||cfg.lost); if(i<=9) return !!cfg.fish; if(r[0].indexOf('lg mob')>=0) return document.body.classList.contains('ontrip')||(B.mobs&&B.mobs().length>0); if(r[0].indexOf('lg zn')>=0) return !!cfg.zones; return !!cfg.spots; })
    .forEach(function(r){ leg.append(h('div',{class:'lgrow'},h('span',{class:'lgs',html:r[0]}),h('span',{text:r[1]}))); });
  /* seamarks-info: τα σύμβολα του ναυτικού χάρτη (OpenSeaMap) σε δικό τους φύλλο */
  leg.append(h('button',{type:'button',class:'lgrow lgsm',onclick:function(){ if(B.seamarks) B.seamarks.legend(); }},h('span',{class:'lgs',html:B.seamarks?B.seamarks.icon('anch'):'⚓'}),h('span',{text:T('Ναυτικά σήματα: τι σημαίνουν ›','Sea marks: what they mean ›')})));
  mapEls.forEach(function(el){ body.append(el); });
  body.append(h('h3',{class:'lyh',text:T('Υπόμνημα','Legend')}),leg);
  if(!ready) body.append(h('p',{class:'sub',text:T('Τα στρώματα καιρού φορτώνουν…','Weather layers are loading…')}));
  body.append(h('p',{class:'foot',text:T('Κράτα πατημένο τον χάρτη για ψάρι, σημείο, πρόγνωση ή πλοήγηση σε εκείνο το σημείο. Βάθη, άνεμος, κύμα και ρεύματα είναι ενδεικτικά (μοντέλα και EMODnet), όχι ναυτικός χάρτης ή όργανο.','Long-press the map for a catch, spot, forecast or navigation at that point. Depths, wind, waves and currents are indicative (models and EMODnet), not a nautical chart or instrument.')}));
  paint();
  if(o.into){ o.into.append(body); return {body:body,paint:paint}; }
  B.sheet({title:T('Στρώματα χάρτη','Map layers'),body:body});
}

/* ---------- σελίδα ---------- */
var box=null, lmEl=null, fishb=null, mapBell=null;
function fishCounts(){ if(!fishb||!B.tripCounts) return; var c=B.tripCounts(), b=fishb.querySelectorAll('b'); b[0].textContent=c.pest||0; b[1].textContent=c.miss; b[2].textContent=c.n; [].forEach.call(b,function(x){ x.classList.toggle('z',x.textContent==='0'); }); /* 1.8.6: το «0» δεν φαίνεται */ }
var moreBtn=null, unread=0;
/* 1.6.1: το κουμπί προσανατολισμού (orient.js) μπαίνει στην αριστερή στήλη, κάτω από την άγκυρα */
/* ---------- 1.7.2: «Καθαρός» χάρτης: μία λεπτή μπάρα πάνω, όλα τα στρώματα και εργαλεία σε μενού που σέρνεις κάτω ----------
   alkyon-v4-mapui: 'classic' (όλα τα κουμπιά, όπως πριν) ή 'clean'. Την πρώτη φορά ρωτάει. Το μενού δεν φτιάχνει δικά του κουμπιά:
   «πατάει» τα κανονικά (στρώματα, χάρακας, νυχτερινή, συρτή, άγκυρα…), οπότε όλα δουλεύουν όπως πριν. */
var mcBar=null, mcDr=null, mcRefs=null, mcBuilding=false, mcRT=null;
/* ---------- 1.7.3: η οθόνη αλλάζει μόνη της (μόνο στον «Καθαρό» χάρτη· alkyon-v4-automode, προεπιλογή ναι) ----------
   ΠΗΓΑΙΝΩ: σε έξοδο, πάνω από 6 kn για 20″ (έξοδος κάτω από 4 kn για 30″) → μεγάλη κάρτα ταχύτητα/πορεία/απόσταση/άφιξη, χωρίς κουμπιά ψαριού.
   ΨΑΡΕΥΩ: σε έξοδο, αργά ή με συρτή → ταχύτητα + βάθος κάτω από τη βάρκα (η συρτή έχει τη δική της ένδειξη). ΑΓΚΥΡΑ: απόσταση από την άγκυρα.
   Πάτημα στην ετικέτα: αυτόματα → ΠΗΓΑΙΝΩ → ΨΑΡΕΥΩ → αυτόματα. */
var md={m:'',over:null,fast:0,slow:0,kn:null,dep:null,depAt:0,depPos:null,anc:null,el:null,chip:null};
function autoOn(){ return mapUI()==='clean'&&ls.get('alkyon-v4-automode',true)!==false; }
function knNow(){ var f=fixNow; if(!f||Date.now()-f.t>20000) return null; if(f.spd!=null&&f.spd>=0) return f.spd*1.94384; return dtSpd!=null?dtSpd*1.94384:null; }
function modeTick(){ var on=autoOn()&&document.body.classList.contains('ontrip')&&!!root, now=Date.now(), kn=knNow(), m='';
  if(on){ var a=ls.get('alkyon-anchor',null), trol=!!(B.troll&&B.troll.on&&B.troll.on());
    if(kn!=null){ if(kn>6){ md.fast=md.fast||now; md.slow=0; } else if(kn<4){ md.slow=md.slow||now; md.fast=0; } else { md.fast=0; md.slow=0; } }
    var run=md.m==='run'?!(md.slow&&now-md.slow>30000):!!(md.fast&&now-md.fast>20000);
    m=md.over||(a&&a.lat!=null?'anchor':(run&&!trol?'run':'fish')); }
  md.kn=kn; if(m!==md.m){ ['run','fish','anchor'].forEach(function(x){ document.body.classList.toggle('mode-'+x,m===x); }); md.m=m; }
  if(m==='fish'&&fixNow&&B.depthAt&&now-md.depAt>20000&&!(B.troll&&B.troll.on&&B.troll.on())){ md.depAt=now; var q={lat:fixNow.lat,lon:fixNow.lon}; B.depthAt(q.lat,q.lon).then(function(v){ md.dep=v==null?false:v; md.depPos=q; modePaint(); }).catch(function(){ md.dep=false; modePaint(); }); }
  modePaint(); }
setInterval(modeTick,5000);
B.on&&B.on('anchor',function(a){ md.anc=a||null; modeTick(); });
function modePaint(){ if(!root) return; var m=md.m;
  if(!md.chip){ md.chip=h('button',{class:'mcmode',type:'button',onclick:function(){ var seq=[null,'run','fish']; md.over=seq[(seq.indexOf(md.over)+1)%seq.length]; B.toast(md.over?T('Οθόνη: ','Screen: ')+(md.over==='run'?T('ΠΗΓΑΙΝΩ','UNDERWAY'):T('ΨΑΡΕΥΩ','FISHING'))+T(' (πάτα ξανά για αυτόματα)',' (tap again for auto)'):T('Οθόνη: αυτόματα','Screen: automatic')); md.m=''; modeTick(); }}); }
  if(!md.el) md.el=h('div',{class:'mcpanel',role:'status','aria-live':'polite'});
  if(!m){ md.chip.remove(); md.el.remove(); if(md.nb){ md.nb.remove(); md.nb=null; } document.body.classList.remove('tcnavon'); return; }
  if(!md.chip.parentNode) root.append(md.chip); if(!md.el.parentNode) root.append(md.el);
  md.chip.textContent=(m==='run'?T('ΠΗΓΑΙΝΩ','UNDERWAY'):m==='anchor'?T('ΑΓΚΥΡΑ','ANCHORED'):(B.troll&&B.troll.on&&B.troll.on()?T('ΨΑΡΕΥΩ · ΣΥΡΤΗ','FISHING · TROLLING'):T('ΨΑΡΕΥΩ','FISHING')))+(md.over?' ✋':'');
  var TC=B.tripCard&&B.tripCard.on()?B.tripCard:null, lost=!!TC&&TC.lost(), U=window.AlkyonUnits, kn=lost?null:md.kn; md.el.replaceChildren(); md.el.append(h('button',{type:'button',class:'mph',text:md.chip.textContent,onclick:function(){ md.chip.click(); }}));
  function cell(lab,val,unit,cls){ return h('div',{class:'mpc'+(cls?' '+cls:'')},h('i',{text:lab}),h('b',{text:val}),unit?h('small',{text:unit}):null); }
  /* 1.13.6: γραμμή πλοήγησης μέσα στο πάνελ της εξόδου (αντί για ξεχωριστή μπάρα): βέλος προς τα πού στρίβεις, όνομα, απόσταση · άφιξη, ✕. Πάτημα = δείξε βάρκα και προορισμό */
  function navRow(t,f,showD){ var d=hav(f,t), b=brg(f,t), ns=dtNS, bw=ns&&ns.want!=null?ns.want:b /* nav-safety: βέλος προς το επόμενο σημείο της διαδρομής */, rel=youHead!=null?((bw-youHead)%360+360)%360:bw, kn=md.kn, eta='';
    if(kn!=null&&kn>=1){ var sec=d/(kn/1.94384), at=new Date(Date.now()+sec*1000); eta=B.pad(at.getHours())+':'+B.pad(at.getMinutes()); }
    var nm=t.name&&!/°/.test(t.name)?t.name:T('Σημείο','Point');
    var nD=!!(ns&&ns.noDir), hr0=mobHere(d,t), info=t.mob&&!nD?mobInfo(t,f):hr0?T('Στο σημάδι · κοίτα γύρω','At the mark · look around'):(showD||nD?dtDist(d,t):'')+(nD?'':(showD?' · ':'')+Math.round(b)+'°')+(eta&&!nD?T(' · άφιξη ',' · ETA ')+eta:'');
    return h('div',{class:'mpto mpnav',role:'button',tabindex:'0',onclick:function(ev){ if(ev.target.closest('.mpstop')) return; try{ map.fitBounds(L.latLngBounds([[f.lat,f.lon],[t.lat,t.lon]]),{padding:[90,90],maxZoom:15}); setFollow(false); }catch(e){} }},
      nD&&!hr0?h('span',{class:'mpar',text:'⚠'}):hr0?null:h('span',{class:'mpar',style:'transform:rotate('+Math.round(rel)+'deg)',html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 19-7-4-7 4z"/></svg>'}),
      h('span',{class:'mpnm',text:nm}),h('span',{class:'mpin',text:info}),
      h('button',{class:'mpstop',type:'button','aria-label':T('Τέλος πλοήγησης','Stop navigating'),text:'✕',onclick:function(ev){ ev.stopPropagation(); B.goClear(); md.m=''; modeTick(); }})); }
  /* nav-safety (§19): διόρθωση πορείας / εκτός διαδρομής / προειδοποίηση και η σημείωση, κάτω από τη γραμμή πλοήγησης του πάνελ */
  function navSafeRow(){ var ns=dtNS; if(!B.navSafe) return null; return h('div',{class:'mpns'},ns&&ns.cue?h('b',{class:ns.off?'off':'',text:ns.cue}):null,ns&&ns.warn?h('span',{class:'w '+ns.lvl,text:ns.warn}):null,ns&&ns.more&&ns.more.length?h('button',{class:'dtmore',type:'button','aria-expanded':dtPlan.more?'true':'false',text:dtPlan.more?T('Λιγότερα','Less'):T('+'+ns.more.length+' ακόμη ›','+'+ns.more.length+' more ›'),onclick:function(ev){ ev.stopPropagation(); dtPlan.more=!dtPlan.more; drawDirect(); modeTick(); }}):null,ns&&dtPlan.more?ns.more.map(function(x){ return h('span',{class:'w '+ns.lvl,text:x}); }):null,(function(){ var t=dtTarget(), x=t&&t.mob&&B.mobNote?B.mobNote(t.mob):B.navSafe.NOTE; return h('small',{class:/^⚠/.test(x)?'mobw':'','data-s':T('⚠ Παλιό στίγμα, ίσως δεν είναι εκεί','⚠ Old fix, may not be there'),text:x}); })()); }
  /* m-trip-mob-gps: με την κάτω κάρτα η γραμμή πλοήγησης / MOB έχει δική της μπάρα πάνω από την κάρτα, ώστε η πάνω γραμμή και το MOB να μη μετακινούνται ποτέ */
  var nb=md.nb; if(TC){ if(!nb){ nb=md.nb=h('div',{class:'tcnav'}); } if(nb.parentNode!==root) root.append(nb); nb.replaceChildren(); nb.hidden=true; } else if(nb){ nb.remove(); md.nb=null; }
  document.body.classList.remove('tcnavon');
  function putNav(t,a,b){ if(!TC){ md.el.append(a,b); return; } nb.append(a); if(b) nb.append(b); nb.hidden=false; nb.classList.toggle('mob',!!(t&&t.mob)); document.body.classList.add('tcnavon'); }
  if(TC&&TC.mobRow){ var mr=TC.mobRow(); if(mr){ nb.append(mr); nb.hidden=false; nb.classList.add('mob'); document.body.classList.add('tcnavon'); } }
  function tgt(){ var t=dtTarget(), f=fixNow; if(!t||!f) return; if(lost&&!t.mob) return; putNav(t,navRow(t,f,true),navSafeRow()); }
  if(m==='run'){ var t=dtTarget(), f=fixNow, hd=lost?null:youHead;
    md.el.className='mcpanel run'; md.el.append(cell(T('ΤΑΧΥΤΗΤΑ','SPEED'),kn!=null?B.num(kn,1):'–','kn'),cell(T('ΠΟΡΕΙΑ','HEADING'),hd!=null?Math.round(hd)+'°':'–',hd!=null?COMP[Math.round(hd/45)%8]:''));
    if(t&&f&&!lost){ var d=hav(f,t), nmv=d/1852; md.el.append(cell(T('ΑΠΟΣΤΑΣΗ','DISTANCE'),nmv<10?B.num(nmv,1):String(Math.round(nmv)),'nm')); if(t.mob&&d<1000){ var mcL=md.el.lastChild; md.el.replaceChild(cell(T('ΑΠΟΣΤΑΣΗ','DISTANCE'),String(Math.round(d)),'m'),mcL); } /* m-mob-clear: και ο μεγάλος αριθμός σε μέτρα */
      putNav(t,navRow(t,f,!!t.mob),navSafeRow()); } /* προς MOB η απόσταση και σε μέτρα: «0,0 nm» δεν βοηθά κοντά στον άνθρωπο */
    else if(t&&t.mob&&f&&lost) putNav(t,navRow(t,f,true),navSafeRow()); else if(!lost) md.el.append(cell(T('ΠΡΟΣ','TO'),'—',T('κράτα πατημένο στον χάρτη › Πήγαινε εκεί','long-press the map › Go there'),'wide')); }
  else if(m==='anchor'){ var a=md.anc||ls.get('alkyon-anchor',null)||{}, dd=a.d!=null?a.d:null, bad=dd!=null&&a.r&&dd>a.r;
    md.el.className='mcpanel anc'+(bad?' bad':''); md.el.append(cell(T('ΑΠΟ ΤΗΝ ΑΓΚΥΡΑ','FROM ANCHOR'),dd!=null?String(dd):'…','m · '+T('όριο ','limit ')+(a.r||'–')+' m'+(dd!=null?(bad?T(' · ΣΕΡΝΕΙ',' · DRAGGING'):T(' · δεν σέρνει',' · holding')):''),'wide')); tgt(); }
  else { if(B.troll&&B.troll.on&&B.troll.on()){ md.el.className='mcpanel off'; md.chip.hidden=false; return; }
    /* 1.9.11: όπως στη v2: ΤΑΧΥΤΗΤΑ · ΒΥΘΟΣ · ΕΠΙΣΤΡΟΦΗ, και από κάτω ρεύμα και ψάρια της εξόδου */
    var cuF=fixNow&&B.curNear?B.curNear(fixNow.lat,fixNow.lon):null;
    var hasDep=!!md.dep||(md.dep!==false&&!!fixNow&&navigator.onLine!==false);
    var ts=null; try{ ts=B.trip&&B.trip.state&&B.trip.state(); }catch(e){} var due=ts&&ts.active&&ts.due&&!(ts.fromWatch&&ts.noAlert)?ts.due:null;
    if(lost) hasDep=false; var cells=TC&&TC.foot()?[]:[cell(T('ΤΑΧΥΤΗΤΑ','SPEED'),kn!=null?B.num(kn,1):'–','kn')];
    if(hasDep) cells.push(cell(T('ΒΥΘΟΣ','DEPTH'),md.dep?(U&&U.depthP?U.depthP(md.dep)[0]:String(Math.round(md.dep))):'…',md.dep?(U&&U.depthP?U.depthP(md.dep)[1]:'m'):'','dep'));
    if(due){ var left=Math.round((due-Date.now())/60000), dt=new Date(due), late=left<0;
      var soon=!late&&left<=30; /* m-topcard-trip: πορτοκαλί 30′ πριν + «+1 ώρα» (ίδια παράταση με το r-overdue: ενημερώνει και την επαφή) */
      var bk=TC?TC.cell(due):null; if(bk) cells.push(cell(bk.lab,bk.val,bk.sub,bk.cls)); else cells.push(cell(B.stormTrip&&B.stormTrip.back()?T('ΑΡΧΙΚΟ ΠΛΑΝΟ','ORIGINAL PLAN'):T('ΕΠΙΣΤΡΟΦΗ','BACK BY'),B.pad(dt.getHours())+':'+B.pad(dt.getMinutes()),late?T('αργείς ','late ')+(-left<60?(-left)+'′':Math.floor(-left/60)+T('ω','h')):(left<60?left+'′':Math.floor(left/60)+T('ω ','h ')+B.pad(left%60)+'′'),late?'late':soon?'soon':''));
      if((soon||late)&&B.trip&&B.trip.extTo) cells.push(h('button',{type:'button',class:'mpc mpext','aria-label':T('Παράταση επιστροφής κατά 1 ώρα','Extend the return time by 1 hour'),onclick:function(){ var me=this, L0=B.meLimits?B.meLimits():null, nd=(due<Date.now()?Date.now():due)+3600000; /* ChatGPT: η παράταση δεν «εγκρίνει» κακό καιρό — προειδοποίηση πριν, δεύτερο πάτημα για παράταση */
          if(L0&&L0.ms&&L0.ms<=nd&&!(B._extOk&&Date.now()-B._extOk<6000)){ B._extOk=Date.now(); /* το κουμπί ξαναζωγραφίζεται· η επιβεβαίωση κρατιέται 6″ */ B.toast('⚠ '+T('Με +1 ώρα θα είσαι έξω όταν χαλάει (','With +1 hour you would be out when it turns bad (')+L0.at+' · '+L0.what+T('). Πάτα ξανά για παράταση.','). Tap again to extend.'),6000); return; }
          B._extOk=0; B.trip.extTo(60); setTimeout(function(){ try{ modeTick(); }catch(e){} },400); }},h('b',{text:'+1'}),h('small',{text:T('ώρα','hour')}))); }
    if(TC) cells.unshift(h('span',{class:'mpkind',text:TC.kind()})); md.el.className='mcpanel fish c'+cells.length+(TC?' tcp':''); cells.forEach(function(c0){ md.el.append(c0); });
    var c=B.tripCounts?B.tripCounts():null, row=[];
    if(cuF&&cuF.kn>=0.05) row.push(h('span',{class:'mpr',html:T('ρεύμα ','current ')+B.num(cuF.kn,1)+' kn '+(B.arrowSvg?B.arrowSvg(cuF.dir,'#f0a640',15):COMP[Math.round(cuF.dir/45)%8])}));
    if(c&&(c.n||c.miss)) row.push(h('span',{class:'mpr mpf',text:'🐟 '+c.n+(c.miss?' · ✕ '+c.miss:'')}));
    if(row.length) md.el.append(h('div',{class:'mprow'},row));
    tgt(); }
  md.chip.hidden=!md.el.classList.contains('off')&&!!md.el.className.match(/run|fish|anc/); }
B.mapMode=function(){ return md.m; }; B.mcPanelNow=function(){ modeTick(); };
/* 1.12.2: ο «Κλασικός» χάρτης αφαιρέθηκε από τις επιλογές (ζήτημα του Dinos): όλοι έχουν τον «Καθαρό». Όσοι είχαν «classic» περνούν στον καθαρό.
   Ο κλασικός μένει ΜΟΝΟ για τα αυτόματα tests (alkyon-v4-mapui-test), που πατάνε τα κουμπιά του απευθείας. */
function mapUI(){ var v=ls.get('alkyon-v4-mapui',''); if(v==='classic'&&ls.get('alkyon-v4-mapui-test',false)) return 'classic'; if(v!=='clean') ls.set('alkyon-v4-mapui','clean'); return 'clean'; }
B.setMapUI=function(v){ v=(v==='classic'&&ls.get('alkyon-v4-mapui-test',false))?'classic':'clean'; ls.set('alkyon-v4-mapui',v); document.body.classList.toggle('mapclean',v==='clean'); try{ if(map){ if(tlRainW()!==!!rainL.length) drawRain(); drawRainFc(); } }catch(e){} /* m-timeline: ραντάρ + πρόγνωση μαζί μόνο στον καθαρό */ if(mcBar) mcBar.hidden=v!=='clean'; mcPaint(); };
/* m-crossbar (Dinos 17/12/2026 07:00): η πάνω μπάρα δείχνει ΠΑΝΤΑ τον καιρό κάτω από τον σταυρό. Ο κανόνας της 2/12 (χωρίς στρώμα = τόπος της Πρόγνωσης,
   με το όνομά του) καταργήθηκε: τιμές που δεν αλλάζουν όταν κουνάς τον χάρτη είναι επικίνδυνες. Το όνομα του τόπου της Πρόγνωσης δεν γράφεται στη μπάρα.
   Χωρίς στρώμα: B.crossFc (wxfx.js, κελί 0,05°, ίδιο μοντέλο με την Πρόγνωση). Με στρώμα: B.wxAt, όπως πριν. */
function crossLabel(){ if(!crossBtn) return; var b=crossBtn.querySelector('.crossbt'), t=T('Εδώ','Here'); if(b&&b.textContent!==t) b.textContent=t; } /* m-crossbar: χωρίς τιμές δίπλα στον σταυρό (οι τιμές είναι στη μπάρα) */
var cxMode=false, cxLast=null, CXD=EN?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Κυρ','Δευ','Τρι','Τετ','Πεμ','Παρ','Σαβ'];
function cxNowMs(){ try{ var c=B.wxTop&&B.wxTop.active&&B.wxTop.active()&&B.wxTop.cur?B.wxTop.cur():null; if(c&&!c.obs&&c.ms) return c.ms; }catch(e){} return Date.now(); }
function cxWhen(ms){ var d=new Date(ms); return CXD[d.getDay()]+' '+B.pad(d.getHours())+':00'; }
function cxAge(ms){ var m=Math.max(1,Math.round((Date.now()-ms)/60000)); return m<60?T('πριν '+m+'′',m+' min ago'):T('πριν '+Math.round(m/60)+' ω',Math.round(m/60)+' h ago'); }
function cxWind(kn){ var U=window.AlkyonUnits, p=U&&U.windP?U.windP(kn):null; return p?p[0]+' '+p[1]:Math.round(kn)+' kn'; }
function cxNum(kn){ var U=window.AlkyonUnits, p=U&&U.windP?U.windP(kn):null; return p?p[0]:String(Math.round(kn)); }
function cxWave(m){ var U=window.AlkyonUnits; return U&&U.wave?U.wave(m):B.num(m,1)+' m'; }
/* οι γραμμές της μπάρας για ένα κελί και μία ώρα: [γραμμή 1, γραμμή 2] */
function cxLines(r,land,ms,extra){ var A=B.arrowSvg, hd='⊕ '+T('Εδώ','Here')+(land?' '+T('(στεριά)','(land)'):''), l1=hd, l2=[];
  if(r[1]!=null) l1+=' · '+(r[3]!=null&&A?A((r[3]+180)%360,'currentColor',15):'')+'<b>'+(r[3]!=null?COMP[Math.round((((r[3]%360)+360)%360)/45)%8]+' ':'')+cxWind(r[1])+'</b>'+(r[2]!=null?' ('+T('ριπές ','gusts ')+cxWind(r[2])+')':''); /* m-fcpoint: «ριπές 1 Bft» */
  if(!land&&r[4]!=null) l2.push(T('κύμα ','waves ')+cxWave(r[4])+(r[5]>=2?' · '+Math.round(r[5])+' s':''));
  if(Math.abs(ms-Date.now())>=3600000) l2.push(cxWhen(ms)); if(extra) l2.unshift('<b class="cxage">⏱ '+extra+'</b>'); return [l1,l2.join(' · ')]; } /* ChatGPT P0: η ηλικία μπροστά και έντονη, να μη μοιάζει με τωρινή τιμή */
function cxWrap(l1,l2,cls,k){ return '<span class="mbme mbcx'+(cls?' '+cls:'')+(l2?'':' one')+'" data-k="'+(k||'')+'" title="'+T('Στον σταυρό στο κέντρο','At the centre cross')+'"><span class="mbl1">'+l1+'</span>'+(l2?'<span class="mbl2">'+l2+'</span>':'')+'</span>'; }
function cxOn(){ if(cxOn.on||!B.crossFc) return; cxOn.on=1; B.crossFc.on(function(){ if(document.body.classList.contains('mapon')){ if(B.mcBarNow) B.mcBarNow(); if(B.wxTop&&B.wxTop.active&&B.wxTop.active()&&B.wxTopPaint) B.wxTopPaint(); } }); }
function cxBarHTML(c){ if(!c||!B.crossFc) return ''; cxOn(); var s=B.crossFc(c.lat,c.lng); if(!s) return ''; var land=isLandAt(c.lat,c.lng), ms=cxNowMs(), r=s.e?B.crossFc.hour(s.e,ms):null;
  if(r&&r[1]!=null){ var old=s.offline||(!s.fresh&&s.err), ln=cxLines(r,land,ms,old?cxAge(s.e.at):''), dim=!s.fresh&&!old; /* παλιό κελί που ανανεώνεται: αχνό με «…» */
    if(!dim) cxLast={k:s.k,r:r}; return cxWrap(ln[0]+(dim?' …':''),dim?'<em class="cxupd">'+T('ενημέρωση για εδώ…','updating for here…')+'</em>':ln[1],dim?'dim':'',s.k); }
  if(s.e&&s.fresh) return cxWrap('⊕ '+T('Εδώ','Here')+(land?' '+T('(στεριά)','(land)'):''),'<em class="cxupd">'+T('δεν υπάρχει τιμή για αυτή την ώρα','no value for this hour')+'</em>','cxmsg',s.k); /* review: ποτέ αχνές τιμές άλλου κελιού όταν δεν περιμένουμε τίποτα */
  if(!s.offline&&!s.err&&cxLast) return cxWrap(cxLines(cxLast.r,land,ms)[0]+' …','<em class="cxupd">'+T('ενημέρωση για εδώ…','updating for here…')+'</em>','dim',cxLast.k); /* ChatGPT P0: ποτέ να μοιάζουν οι παλιές τιμές με τις τιμές του νέου σημείου */ /* σέρνεις ή φορτώνει: οι προηγούμενες τιμές αχνές, ποτέ φωτεινές τιμές άλλου σημείου */
  var hd='⊕ '+T('Εδώ','Here')+(land?' '+T('(στεριά)','(land)'):'');
  return cxWrap(hd,'<em class="cxupd">'+(s.offline?T('Χωρίς σύνδεση — δεν υπάρχει πρόγνωση εδώ','Offline — no forecast for this spot'):s.err?T('Η πρόγνωση δεν ήρθε · ξανά σε λίγο','No forecast yet · retrying shortly'):T('φορτώνει…','loading…'))+'</em>','cxmsg',s.k); } /* το μήνυμα στη 2η γραμμή: χωρά ολόκληρο στα 360 px */
B.cxBarHTML=function(){ try{ return cxBarHTML(crossLLNow()); }catch(e){ return ''; } };
/* πάτημα στη μπάρα → «Σε αυτό το σημείο»: οι επόμενες 6 ώρες στο κελί του σταυρού, ώρα ενημέρωσης, «Πρόγνωση εδώ» (αποθήκευση τόπου + Πρόγνωση) */
function cxSheet(){ var c=crossLLNow(); if(!c||!B.crossFc) return false; var s=B.crossFc(c.lat,c.lng), e=s&&s.e; if(!e) return false; var A=B.arrowSvg, land=isLandAt(c.lat,c.lng), L=(window.PF&&PF.lims)?PF.lims():{wind:14,wave:0.9,gust:24};
  var t0=Math.floor(cxNowMs()/3600000)*3600000, rows=e.h.filter(function(r){ return r[0]>=t0; }).slice(0,6); if(!rows.length) return false;
  var lat=+c.lat.toFixed(5), lon=+c.lng.toFixed(5), tb=h('div',{class:'mefc'},h('div',{class:'mer meh'},h('span',{text:T('Ώρα','Time')}),h('span',{text:T('Άνεμος','Wind')}),h('span',{text:T('Ριπές','Gusts')}),h('span',{text:land?'':T('Κύμα','Waves')})));
  rows.forEach(function(r,i){ var bad=(r[1]!=null&&r[1]>L.wind)||(r[2]!=null&&r[2]>L.gust)||(!land&&r[4]!=null&&r[4]>L.wave)||(r[6]!=null&&r[6]>=95), d=new Date(r[0]);
    tb.append(h('div',{class:'mer'+(bad?' bad':'')},h('span',{html:(i===0&&Math.abs(r[0]-Date.now())<3600000?T('Τώρα','Now'):(d.getDate()!==new Date().getDate()?CXD[d.getDay()]+' ':'')+B.pad(d.getHours())+':00')+(bad?' <b class="cxbad" title="'+T('πάνω από τα όριά σου','over your limits')+'">!</b>':'')}),
      h('span',{html:(r[3]!=null&&A?A((r[3]+180)%360,'currentColor',15)+' ':'')+'<b>'+String((r[3]!=null?COMP[Math.round((((r[3]%360)+360)%360)/45)%8]+' ':'')+(r[1]!=null?cxWind(r[1]):'–')).replace(/[<>&]/g,'')+'</b>'}),
      h('span',{text:r[2]!=null?cxWind(r[2]):'–'}),h('span',{text:land?'':r[4]!=null?cxWave(r[4])+(r[5]>=2?' · '+Math.round(r[5])+' s':''):'–'}))); });
  var at=new Date(e.at), sh, PC=window.AlkyonCoord;
  sh=B.sheet({title:T('Σε αυτό το σημείο','At this point'),cls:'cxsheet',body:h('div',{},
    h('p',{class:'sub cxll',text:(PC&&PC.fmt?PC.fmt(lat,lon):lat.toFixed(4)+', '+lon.toFixed(4))+(land?T(' · στεριά',' · land'):'')}),tb,
    h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Πρόγνωση εδώ ›','Forecast here ›'),onclick:function(){ sh.close(true); fcHere('Σημείο πρόγνωσης',lat,lon); }}), /* m-fcpoint: κλειδί */
      h('button',{class:'btn',type:'button',text:T('Περισσότερα εδώ ›','More here ›'),onclick:function(){ sh.close(true); setTimeout(function(){ pointMenu({lat:lat,lng:lon}); },150); }})),
    h('p',{class:'foot',text:T('Πρόγνωση μοντέλου (ίδια με την Πρόγνωση) για το κελί ~5 km γύρω από τον σταυρό · Open-Meteo · ενημ. ','Model forecast (same as Forecast) for the ~5 km cell around the cross · Open-Meteo · updated ')+B.pad(at.getHours())+':'+B.pad(at.getMinutes())+(s.fresh?'':' ('+cxAge(e.at)+')')+T('. «!» και κόκκινη γραμμή = πάνω από τα όριά σου (Πρόγνωση › όρια).','. «!» and red line = over your limits (Forecast › limits).')}))});
  return true; }
B.cxSheet=function(){ try{ return cxSheet(); }catch(e){ return false; } };
/* 1.14.79: σε έξοδο η πάνω μπάρα κλειδώνει στη θέση του σκάφους και στην τρέχουσα ώρα (όχι στον σταυρό και στη μπάρα χρόνου):
   κατεύθυνση με βέλος, ένταση, ριπές, κύμα, και η πρώτη ώρα που ο καιρός περνά τα όριά σου. Πάτημα = πρόγνωση 6 ωρών για το σημείο.
   Πρόγνωση σημείου από το ίδιο μοντέλο με την Πρόγνωση (PF.getForecast), ξανά κάθε 25′ ή όταν μετακινηθείς ~5 km. */
var meWx={fc:null,lat:0,lon:0,t:0,busy:false,fail:0}, meMode=false;
function meWxFc(){ if(!fixNow||!window.PF||!PF.getForecast) return null; var now=Date.now(), far=!meWx.fc||Math.abs(meWx.lat-fixNow.lat)>0.045||Math.abs(meWx.lon-fixNow.lon)>0.055, old=now-meWx.t>25*60000;
  if((far||old)&&!meWx.busy&&now-meWx.fail>60000&&navigator.onLine!==false){ meWx.busy=true; var la=fixNow.lat, lo=fixNow.lon;
    PF.getForecast(la,lo,undefined,{days:2}).then(function(fc){ meWx.busy=false; if(fc&&fc.days){ meWx.fc=fc; meWx.lat=la; meWx.lon=lo; meWx.t=Date.now(); if(B.mcBarNow) B.mcBarNow(); } else meWx.fail=Date.now(); }).catch(function(){ meWx.busy=false; meWx.fail=Date.now(); });
    meWaveDir(la,lo); }
  return meWx.fc&&now-meWx.t<3*3600000&&Math.abs(meWx.lat-fixNow.lat)<0.2&&Math.abs(meWx.lon-fixNow.lon)<0.25?meWx.fc:null; }
/* fixes-1206 (Dinos 6/12 14:32, 1): κατεύθυνση κύματος (από πού έρχεται) στο «Καιρός στη θέση σου». Η Πρόγνωση δεν τη φέρνει,
   άρα μία μικρή κλήση Open-Meteo Marine (wave_direction, ωριαία) για τη θέση του σκάφους, μαζί με την πρόγνωση· ώρα UTC → ίδιο κλειδί με τις ώρες της πρόγνωσης. */
var meWd={t:0,lat:null,lon:null,h:{}};
function meWaveDir(la,lo){ if(navigator.onLine===false) return; var u='https://marine-api.open-meteo.com/v1/marine?latitude='+la.toFixed(3)+'&longitude='+lo.toFixed(3)+'&hourly=wave_direction&timezone=GMT&forecast_days=2&cell_selection=sea';
  fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ var hh=j&&j.hourly; if(!hh||!hh.time) return; var o={}; hh.time.forEach(function(t,i){ var v=hh.wave_direction&&hh.wave_direction[i]; if(typeof v==='number') o[Date.parse(t+'Z')]=v; }); meWd={t:Date.now(),lat:la,lon:lo,h:o}; if(B.mcBarNow) B.mcBarNow(); }).catch(function(){}); }
function meWdAt(q,fc){ if(!q||!q.t||!meWd.t) return null; var tz=Number.isFinite(+fc.tz)?+fc.tz:0, ms=Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000, v=meWd.h[ms]; return typeof v==='number'?v:null; }
function meHours(fc){ var out=[], tz=Number.isFinite(+fc.tz)?+fc.tz:0, nowK=new Date(Date.now()+tz*60000).toISOString().slice(0,13); (fc.days||[]).forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q&&q.t&&q.t.slice(0,13)>=nowK) out.push(q); }); }); return out; }
function meBad(q){ return B.limBad(q,(window.PF&&PF.lims)?PF.lims():null,B.fromBoat()); } /* m-open-wave */
/* sea=true: ΟΛΑ όσα περνούν το όριο (άνεμος, ριπές, κύμα· '' = τίποτα), χωρίς τον κωδικό καταιγίδας */
function meOver(q,sea){ var L=(window.PF&&PF.lims)?PF.lims():{wind:14,wave:0.9,gust:24}, U=window.AlkyonUnits, w=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; }, o=[];
  if(!sea&&q.code!=null&&q.code>=95) return T('καταιγίδα','thunderstorm'); if(q.wind!=null&&q.wind>L.wind) o.push(w(q.wind)); if(q.gust!=null&&q.gust>L.gust) o.push(T('ριπές ','gusts ')+w(q.gust));
  var mv=B.limWave(q,B.fromBoat()); if(mv!=null&&mv>L.wave) o.push(T('κύμα ','waves ')+(U&&U.wave?U.wave(mv):B.num(mv,1)+' m')); return sea?o.join(' · ').replace(/(\d) (?=\S)/g,'$1\u00a0').replace(/\u00a0·/g,' ·'):o[0]||T('εκτός ορίων','over limits'); }
function meDirName(deg){ var X=window.AlkyonExposure, n=X&&X.names?X.names():null; if(n&&n.length===16) return n[Math.round(deg/22.5)%16]; var e=B.EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ']; return e[Math.round(deg/45)%8]; }
/* 1.14.80: εκτός από την κατεύθυνση και την ένταση (πάντα), ο χρήστης διαλέγει έως 3 στοιχεία για τη μπάρα, μέσα από το φύλλο των 6 ωρών */
var MEK='alkyon-v4-mebar', MEDEF=['gust','wave','lim'];
function meItems(){ return [['gust',T('Ριπές','Gusts')],['wave',T('Κύμα','Waves')],['lim',T('Προειδοποίηση ορίων','Limits warning')],['pres',T('Πίεση','Pressure')],['sst',T('Θερμοκρασία νερού','Water temperature')],['temp',T('Θερμοκρασία αέρα','Air temperature')],['cur',T('Ρεύμα','Current')]].concat(B.fishLive?[['score',T('Βαθμός ώρας','Hour score')],['port',T('Απόσταση από λιμάνι','Distance from port')],['prot',T('Προστασία εξόδου','Trip protection')]]:[]); } /* fishing-live (§17): ό,τι έλειπε, ως επιλογή στη μπάρα */
function meSel(){ var v=B.ls.get(MEK,null), ok={}; meItems().forEach(function(x){ ok[x[0]]=1; }); return Array.isArray(v)?v.filter(function(k){ return ok[k]; }).slice(0,3):MEDEF.slice(); }
function meBarHTML(){ var fc=meWxFc(); if(!fc) return ''; var hs=meHours(fc), q=hs[0]; if(!q||q.wind==null) return ''; var U=window.AlkyonUnits, A=B.arrowSvg, w=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; }, num=function(v){ return String(w(v)).replace(/\s*[^\d.,]+$/,''); };
  var head='<span class="mbboat">⛵ '+T('Σκάφος','Boat')+' · </span>'+(q.dir!=null&&A?A((q.dir+180)%360,'currentColor',15):'')+'<b>'+(q.dir!=null?meDirName(q.dir)+' ':'')+w(q.wind)+'</b>', parts=[]; /* m-crossbar: φανερό ότι είναι το σκάφος, όχι ο σταυρός */
  meSel().forEach(function(k){ var t='';
    if(k==='gust'){ if(q.gust!=null) t=T('ριπές ','gusts ')+num(q.gust); }
    else if(k==='wave'){ var bw0=B.limWave(q,B.fromBoat()); if(bw0!=null){ var wd0=meWdAt(q,fc); t=T('κύμα ','waves ')+(wd0!=null?meDirName(wd0)+' ':'')+(U&&U.wave?U.wave(bw0):B.num(bw0,1)+' m'); } }
    else if(k==='lim'){ var ov=null; for(var i2=0;i2<hs.length&&i2<24;i2++){ if(meBad(hs[i2])){ ov=hs[i2]; break; } } if(ov) t='<em>↑ '+meOver(ov)+(ov===q?T(' τώρα',' now'):' '+ov.t.slice(11,13)+':00')+'</em>'; }
    else if(k==='pres'){ if(q.pres!=null) t=Math.round(q.pres)+' hPa'+(/rise/.test(q.ptrend||'')?' ↑':/fall|drop/.test(q.ptrend||'')?' ↓':''); }
    else if(k==='sst'){ if(q.sst!=null) t=T('νερό ','water ')+(U&&U.temp?U.temp(q.sst):Math.round(q.sst)+'°'); }
    else if(k==='temp'){ if(q.temp!=null) t=T('αέρας ','air ')+(U&&U.temp?U.temp(q.temp):Math.round(q.temp)+'°'); }
    else if(k==='cur'){ var cu=fixNow&&B.curNear?B.curNear(fixNow.lat,fixNow.lon):null; if(cu&&cu.kn>=0.05) t=T('ρεύμα ','current ')+B.num(cu.kn,1)+' kn'+(A?' '+A(cu.dir,'#f0a640',13):''); }
    else if((k==='score'||k==='port'||k==='prot')&&B.fishLive) t=B.fishLive.bar(k,fixNow);
    if(t) parts.push(t); });
  /* m-crossbar: αν ο σταυρός είναι > 2 km από το σκάφος, μικρό chip με τον καιρό εκεί (ίδιο κελί/μοντέλο με τη μπάρα εκτός εξόδου) */
  try{ var cc=crossLLNow(); if(cc&&B.crossFc&&hav(fixNow,{lat:cc.lat,lon:cc.lng})>2000){ cxOn(); var cs=B.crossFc(cc.lat,cc.lng), cr=cs&&cs.e&&cs.fresh?B.crossFc.hour(cs.e,Date.now()):null; /* review: ποτέ παλιά τιμή χωρίς ηλικία */ if(cr&&cr[1]!=null) parts.push('<span class="mbxc">⊕ '+T('Εδώ','Here')+': '+(cr[3]!=null?COMP[Math.round((((cr[3]%360)+360)%360)/45)%8]+' ':'')+cxWind(cr[1])+'</span>'); } }catch(e){}
  var l1=head+(parts.length?'<i> · '+parts[0]+'</i>':''), l2=parts.slice(1).join(' · ');
  return '<span class="mbme'+(l2?'':' one')+'" title="'+T('Στη θέση του σκάφους, τώρα','At the boat, now')+'"><span class="mbl1">'+l1+'</span>'+(l2?'<span class="mbl2">'+l2+'</span>':'')+'</span>'; }
function meSheet(){ var fc=meWxFc(); if(!fc) return false; var hs=meHours(fc).slice(0,6); if(!hs.length) return false; var U=window.AlkyonUnits, A=B.arrowSvg, w=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; };
  var tb=h('div',{class:'mefc'},h('div',{class:'mer meh'},h('span',{text:T('Ώρα','Time')}),h('span',{text:T('Άνεμος','Wind')}),h('span',{text:T('Ριπές','Gusts')}),h('span',{text:T('Κύμα','Waves')})));
  hs.forEach(function(q,i){ var bad=meBad(q); tb.append(h('div',{class:'mer'+(bad?' bad':'')},h('span',{text:i===0?T('Τώρα','Now'):q.t.slice(11,13)+':00'}),
      h('span',{html:(q.dir!=null&&A?A((q.dir+180)%360,'currentColor',15)+' ':'')+'<b>'+String((q.dir!=null?meDirName(q.dir)+' ':'')+w(q.wind)).replace(/[<>&]/g,'')+'</b>'}),h('span',{text:q.gust!=null?w(q.gust):'–'}),h('span',{html:(function(){ var wd=meWdAt(q,fc); var ww=B.limWave(q,B.fromBoat()); return ww!=null?(wd!=null&&A?A((wd+180)%360,'currentColor',13)+' ':'')+String((wd!=null?meDirName(wd)+' ':'')+(U&&U.wave?U.wave(ww):B.num(ww,1)+' m')).replace(/[<>&]/g,''):'–'; })()})));
    if(bad) tb.append(h('div',{class:'mew',text:'↑ '+T('πάνω από τα όριά σου: ','over your limits: ')+meOver(q)})); });
  var pick=h('div',{class:'chips sm mepick'}), pn=h('em',{class:'tgn',text:''});
  function drawPick(){ var sel=meSel(); pick.replaceChildren(); meItems().forEach(function(x){ var on=sel.indexOf(x[0])>=0; pick.append(h('button',{type:'button',class:'chip sm','aria-pressed':String(on),text:x[1],onclick:function(){ var v=meSel(), k=v.indexOf(x[0]); if(k>=0) v.splice(k,1); else { if(v.length>=3){ B.toast(T('Έως 3 στοιχεία, όσα χωράει η μπάρα.','Up to 3 items, as many as the bar fits.'),3000); return; } v.push(x[0]); } B.ls.set(MEK,v); drawPick(); if(B.mcBarNow) B.mcBarNow(); }})); }); pn.textContent=' · '+sel.length+'/3'; }
  drawPick();
  var d=new Date(meWx.t); B.sheet({title:T('Καιρός στη θέση σου','Weather at your position'),body:h('div',{},tb,h('div',{class:'fld mepf'},h('span',{},T('Στη μπάρα, δίπλα στον άνεμο','On the bar, next to the wind'),pn),pick),h('p',{class:'foot',text:T('Πρόγνωση μοντέλου για το σημείο του σκάφους (','Model forecast for the boat’s position (')+meWx.lat.toFixed(3)+', '+meWx.lon.toFixed(3)+T('), ενημέρωση ','), updated ')+B.pad(d.getHours())+':'+B.pad(d.getMinutes())+T('. Τα όρια είναι αυτά που έχεις ορίσει στην Πρόγνωση.','. The limits are the ones you set in Forecast.')}))}); return true; }
setInterval(function(){ if(document.body.classList.contains('ontrip')&&document.body.classList.contains('mapon')&&B.mcBarNow) B.mcBarNow(); },60000);
function mcBarHTML(){ cxMode=false; if(!map) return ''; meMode=false;
  if(fixNow&&Date.now()-fixNow.t<5*60000&&document.body.classList.contains('ontrip')){ var mh=meBarHTML(); if(mh){ meMode=true; return mh; } }
  if(!B.wxAt) return ''; var U=window.AlkyonUnits, me=fixNow&&Date.now()-fixNow.t<120000&&document.body.classList.contains('ontrip');
  /* 1.8.5: στη θέση σου μόνο όταν ο χάρτης σε ακολουθεί (ή ο σταυρός είναι πάνω σου)· μόλις κουνήσεις τον χάρτη αλλού, οι τιμές είναι για τον σταυρό */
  if(me&&!follow){ try{ var p1=map.latLngToContainerPoint([fixNow.lat,fixNow.lon]), p2=map.latLngToContainerPoint(crossLLNow()); if(Math.abs(p1.x-p2.x)>40||Math.abs(p1.y-p2.y)>40) me=false; }catch(e){ me=false; } }
  var c=me?{lat:fixNow.lat,lng:fixNow.lon}:crossLLNow(), v=B.wxAt(c.lat,c.lng), out=[], A=B.arrowSvg;
  /* 1.8.4: αν η θέση σου είναι έξω από την περιοχή που φαίνεται (δεν υπάρχουν τιμές εκεί), δείχνει τον σταυρό */ if(me&&v.wsp==null&&v.hs==null){ me=false; c=crossLLNow(); v=B.wxAt(c.lat,c.lng); }
  var onLand=isLandAt(c.lat,c.lng);
  function it(deg,col,val){ var m=/^(.*?)\s*([^\d\s.,]+)$/.exec(String(val)); return '<span class="mbi">'+(deg!=null&&A?A(deg,col,17):'')+'<b>'+(m?m[1]+'<small>'+m[2]+'</small>':val)+'</b></span>'; }
  /* data-quality (§21): στον καθαρό χάρτη ⏱ όταν τα δεδομένα ανέμου είναι πάνω από ~3 ώρες παλιά, ≈ όταν το κύμα είναι τοπικός υπολογισμός */
  var dqh=function(s,tx){ return '<span class="dqb '+s+'" role="img" aria-label="'+tx.replace(/"/g,'')+'" title="'+tx.replace(/"/g,'')+'">'+(B.dq?B.dq.SYM[s]:'')+'</span>'; }, WM=window.AlkyonWindMap, h0=WM&&WM.hours?WM.hours()[0]:null, wOld=!!(h0&&Date.now()-Date.parse(String(h0).slice(0,16)+'Z')>4*3600e3);
  if(v.wsp!=null) out.push(it(v.wdir!=null?(v.wdir+180)%360:null,'currentColor',U&&U.wind?U.wind(v.wsp):Math.round(v.wsp)+' kn')+(wOld?dqh('old',T('Άνεμος: Παλιό · δεδομένα πάνω από 3 ώρες','Wind: Old · data over 3 hours old')):''));
  if(v.hs!=null&&!onLand) out.push(it(v.hdir!=null?(v.hdir+180)%360:null,'#2a8fd0',U&&U.wave?U.wave(v.hs):B.num(v.hs,1)+' m')+(v.hsSrc==='local'?dqh('est',T('Κύμα: Εκτίμηση · τοπικός υπολογισμός από άνεμο και ακτή','Waves: Estimate · local calculation from wind and coast')):wOld?dqh('old',T('Κύμα: Παλιό','Waves: Old')):''));
  var cu=!onLand&&B.curNear?B.curNear(c.lat,c.lng):null; if(cu&&cu.kn>=0.05) out.push(it(cu.dir,'#e0890f',B.num(cu.kn,1)+' kn'));
  if(onLand&&out.length) out.push('<span class="mbi"><b style="font-weight:700;opacity:.65">'+T('στεριά','land')+'</b></span>');
  if(!out.length){ if(document.body.classList.contains('ontrip')&&fixNow&&Date.now()-fixNow.t<5*60000) return ''; /* σε έξοδο η μπάρα μένει στο σκάφος («φορτώνει…»), ποτέ σιωπηλά άλλο σημείο */
    cxMode=true; return cxBarHTML(crossLLNow()); } /* m-crossbar: χωρίς στρώμα ανέμου/κύματος → πρόγνωση στον σταυρό (όχι πια ο τόπος της Πρόγνωσης) */
  return '<span class="mbw" title="'+(me?T('Στη θέση σου','At your position'):T('Στον σταυρό στο κέντρο','At the centre cross'))+'">'+(me?'📍':'✛')+'</span>'+out.join(''); }
/* m-topcard-trip (16/12/2026): η πάνω κάρτα (wxtop.js) σε έξοδο δείχνει τον καιρό στη θέση του σκάφους και μία γραμμή ορίων:
   «✓ Μέσα στα όριά σου ως 13:00 · μετά 5 Bft» ή «⚠ Χαλάει 09:00 — πριν το Back by». Ίδια πρόγνωση σημείου με το φύλλο των 6 ωρών (meWxFc). */
B.meWxPeek=function(){ try{ return meWx.fc&&Date.now()-meWx.t<3*3600000?{fc:meWx.fc,at:meWx.t}:null; }catch(e){ return null; } }; /* m-tripstart β2: χωρίς νέα κλήση */
B.mcBarHTML=function(){ try{ return mcBarHTML(); }catch(e){ return ''; } };
B.meSheet=function(){ try{ return meSheet(); }catch(e){ return false; } };
B.meLimits=function(){ var fc=meWxFc(); if(!fc) return null; var hs=meHours(fc), nAll=hs.length; hs=hs.slice(0,24); if(!hs.length) return null; var tz=Number.isFinite(+fc.tz)?+fc.tz:0, ts=null; try{ ts=B.trip&&B.trip.state&&B.trip.state(); }catch(e){}
  var due=ts&&ts.active&&ts.due&&!(ts.fromWatch&&ts.noAlert)?ts.due:null, bad=null; for(var i=0;i<hs.length;i++){ if(meBad(hs[i])){ bad=hs[i]; break; } }
  var ms=function(q){ return Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000; };
  /* m-safety-ui (17/12/2026, οθόνη 09: «Χαλάει 19:00 — γύρνα ως 18:30» στις 20:57): ώρες που πέρασαν δεν μετρούν· η τρέχουσα ώρα είναι το «τώρα» */
  var nw=Date.now(); hs=hs.filter(function(q){ return ms(q)+3600000>nw; }); if(!hs.length) return null; bad=null; for(var j=0;j<hs.length;j++){ if(meBad(hs[j])){ bad=hs[j]; break; } }
  /* m-miss-verdict: λείπει κύμα ή ριπές ως την επιστροφή (ή ως την ώρα που χαλάει) → η πάνω κάρτα δεν γράφει «✓» */
  var lk=false; try{ lk=B.prof()==='lake'; }catch(e){} var mEnd=bad?ms(bad):due||Infinity, miss=B.limMiss?B.limMiss(hs.filter(function(q,i){ return i===0||ms(q)<mEnd; }),lk,null,{ms:ms,from:nw,to:mEnd===Infinity?nw:nAll>24?Math.min(mEnd,ms(hs[hs.length-1])+3600000):mEnd}):null; if(bad===hs[0]) miss=null;
  var near=!miss&&bad!==hs[0]&&B.limNear?B.limNear(hs.filter(function(q,i){ return i===0||ms(q)<mEnd; }),function(q){ return q._lim||(window.PF&&PF.lims?PF.lims():null); },lk,function(q){ return B.nearWv(q.wave,q.waveOff,B.fromBoat()); }):null; /* m-near-lim: ως την επιστροφή */
  /* m-storm-limline (Dinos 28/12 10:50, εικόνα: όριο 2,5 m, κύμα 3,1 m, μόνο καταιγίδα): η καταιγίδα δεν κρύβει ότι περνάς ΚΑΙ το όριό σου. Πρώτη ώρα με άνεμο / ριπές / κύμα πάνω από το όριο */
  var sq=hs.filter(function(q){ return !!meOver(lk?Object.assign({},q,{wave:null,waveOff:null}):q,true); })[0]||null, sm=sq?ms(sq):0, sea=sq?{now:sq===hs[0],at:sq.t.slice(11,13)+':00',beforeDue:!!(due&&sm<=due),what:meOver(lk?Object.assign({},sq,{wave:null,waveOff:null}):sq,true)}:null;
  if(!bad) return {ok:true,until:null,hrs:hs.length,miss:miss,near:near,sea:sea};
  var bms=ms(bad); return {ok:bad!==hs[0]&&!(due&&bms<=due)?true:false,now:bad===hs[0],at:bad.t.slice(11,13)+':00',beforeDue:!!(due&&bms<=due),what:meOver(bad),ms:bms,miss:miss,near:near,sea:sea}; };
var mcBarT=null, mcBarRaf=0;
B.mcBarNow=function(){ if(mcBarRaf||!mcBar||!document.body.classList.contains('mapclean')) return; mcBarRaf=requestAnimationFrame(function(){ mcBarRaf=0; var tx=mcBar&&mcBar.querySelector('.mct'); if(!tx) return; var bh=mcBarHTML(); mcBar.classList.toggle('mcme',meMode); mcBar.classList.toggle('mccx',!!bh&&cxMode); if(secTop()){ mcBar.classList.remove('mcme','mccx'); return; } if(bh&&tx.innerHTML!==bh) tx.innerHTML=bh; }); };
function askLoc(){ var den=geoPerm==='denied'||geoErr===1, sh;
  var again=function(){ if(sh) sh.close(true); geoErr=null; if(watch!=null){ try{ navigator.geolocation.clearWatch(watch); }catch(e){} watch=null; } locate(true); setTimeout(function(){ try{ mcPaint(); }catch(e){} },300); };
  if(!den&&navigator.geolocation){ again(); return; }
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent||''), nat=!!window.AKN;
  var how=nat?(ios?T('Ρυθμίσεις του iPhone › Alkyon › Τοποθεσία › «Κατά τη χρήση της εφαρμογής».','iPhone Settings › Alkyon › Location › “While Using the App”.'):T('Ρυθμίσεις του κινητού › Εφαρμογές › Alkyon › Άδειες › Τοποθεσία › «Να επιτρέπεται μόνο όσο χρησιμοποιείται η εφαρμογή».','Phone Settings › Apps › Alkyon › Permissions › Location › “Allow only while using the app”.'))
    :T('Ρυθμίσεις του browser › Ιστότοποι › Τοποθεσία › επίτρεψε για αυτή τη σελίδα.','Browser settings › Site settings › Location › allow for this site.');
  /* map-pin (Dinos 2/12/2026): στις εφαρμογές κουμπί «Άνοιγμα ρυθμίσεων» (AlkTrip.appSettings, νέο build)· παλιό build χωρίς τη μέθοδο → μένουν οι οδηγίες.
     Όταν γυρίσεις από τις ρυθμίσεις, ξαναδοκιμάζει μόνο του. */
  var tp=nat&&window.AKN.trip, ovis=function(){ if(document.hidden) return; document.removeEventListener('visibilitychange',ovis); if(sh&&sh.el&&document.body.contains(sh.el)) again(); };
  var setB=tp?h('button',{class:'btn pri',type:'button',text:T('Άνοιγμα ρυθμίσεων','Open settings'),onclick:function(){ var me=this;
      Promise.resolve().then(function(){ return tp.appSettings(); }).then(function(r){ if(r&&r.ok===false) throw 0; document.addEventListener('visibilitychange',ovis); },function(){ throw 0; })
        .catch(function(){ me.hidden=true; B.toast(how,7000); }); }}):null;
  sh=B.sheet({title:T('Η θέση σου είναι κλειστή','Your location is off'),onclose:function(){ document.removeEventListener('visibilitychange',ovis); },body:h('div',{class:'bform locask'},
    h('p',{class:'sub',text:T('Με τη θέση σου βλέπεις την πρόγνωση εκεί που είσαι, την απόσταση ως κάθε σημείο, και η έξοδος έχει ασφάλεια με διαδρομή. Η θέση μένει στο κινητό σου· δεν τη βλέπει κανείς αν δεν τη μοιραστείς.','With your location you see the forecast where you are and the distance to every point, and trips get safety tracking. Your location stays on your phone; nobody sees it unless you share it.')}),
    h('p',{class:'note',text:how}),
    h('div',{class:'acts'},setB,h('button',{class:'btn'+(setB?'':' pri'),type:'button',text:T('Δοκίμασε ξανά','Try again'),onclick:again}),
      B.fcMapPick?h('button',{class:'btn',type:'button',text:T('Διάλεξε τόπο στον χάρτη','Pick a place on the map'),onclick:function(){ sh.close(true); location.hash='#forecast'; setTimeout(function(){ if(B.fcMapPick) B.fcMapPick(); },400); }}):null))}); }
B.askLoc=askLoc;
/* fix-1211 (Dinos 11/12 00:41 «γιατί ακόμα δείχνει λάθος τοποθεσία»): με ανοιχτή Τομή η μπάρα γράφει το ΣΗΜΕΙΟ της Τομής και τον ίδιο άνεμο/κύμα με το πλαίσιο (όχι τον τόπο της Πρόγνωσης) */
function secTop(){ try{ var S=B.section&&B.section.state&&B.section.state(), X=B.section&&B.section._h; if(!S||!X||!document.body.classList.contains('secton')) return null; var t=S.t||0, wd=X.windNow?X.windNow():null, hs=X.hsAt?X.hsAt(t):null, U=window.AlkyonUnits, out=['📍 '+T('Τομή','Section')];
  if(wd&&wd.kn!=null){ var bf=U&&U.bft?U.bft(wd.kn):null; out.push(X.COMP16[Math.round(((wd.dir%360)+360)%360/22.5)%16]+' '+(bf!=null?bf+' Bft':Math.round(wd.kn)+' kn')); }
  if(hs!=null) out.push((Math.round(hs*10)/10).toString().replace('.',window.LANG==='en'?'.':',')+' m'); if(t>=0.25) out.push('+'+(Math.round(t*4)/4).toString().replace('.',window.LANG==='en'?'.':',')+' h'); return out.join(' · '); }catch(e){ return null; } }
var lastSecT=null; B.mcPaint=function(){ try{ var t=secTop(); if(t&&t===lastSecT) return; lastSecT=t; mcPaint(); }catch(e){} };   /* review: όχι σε κάθε καρέ του ▶ */
function mcPaint(){ if(!mcBar||!mcRefs) return; var ic=mcBar.querySelector('.mci'), tx=mcBar.querySelector('.mct'); ic.replaceChildren(); var sT=secTop(); mcBar.classList.toggle('mcsec',!!sT);
  [].forEach.call(mcRefs.qc.children,function(b){ var on=false; try{ on=!!b._g(); }catch(e){} if(on){ var sp=b.querySelector('span'); if(sp) ic.append(h('span',{html:sp.innerHTML})); } });
  if(!ic.children.length) ic.append(h('span',{class:'mcl',text:T('Στρώματα','Layers')})); var bh=sT?'':(document.body.classList.contains('mapclean')?mcBarHTML():''); mcBar.classList.toggle('mcme',!!bh&&meMode); mcBar.classList.toggle('mccx',!!bh&&cxMode&&!sT); var al=mcBar.classList.contains('mccx')?T('Καιρός στον σταυρό · πάτα για τις επόμενες 6 ώρες εδώ','Weather at the crosshair · tap for the next 6 hours here'):T('Στρώματα και εργαλεία (πάτα ή σύρε αριστερά)','Layers and tools (tap or swipe left)'); if(mcBar.getAttribute('aria-label')!==al) mcBar.setAttribute('aria-label',al); crossLabel(); if(sT){ if(tx.textContent!==sT) tx.textContent=sT; } else if(bh){ if(tx.innerHTML!==bh) tx.innerHTML=bh; } else if(tx.textContent) tx.textContent=''; /* m-crossbar: ποτέ ο τόπος της Πρόγνωσης στη μπάρα */ if(mcDr&&!mcBuilding){ var sg=mcSigNow(); if(sg!==mcSig){ mcSig=sg; clearTimeout(mcRT); mcRT=setTimeout(mcDrFill,120); } } }
/* 1.9.6: το μενού ξαναχτίζεται μόνο αν άλλαξε κάποιο στρώμα (όχι σε κάθε μετακίνηση του χάρτη) */
var mcSig='';
function mcSigNow(){ try{ return [].map.call(mcRefs.qc.children,function(b){ var on=false; try{ on=!!b._g(); }catch(e){} return on?1:0; }).join('')+'|'+(B.night&&B.night.active&&B.night.active()?1:0)+'|'+(B.troll&&B.troll.on&&B.troll.on()?1:0)+'|'+JSON.stringify(cfg); }catch(e){ return String(Math.random()); } }
function cleanSetup(el,qc,seab,bar){ mcRefs={qc:qc,seab:seab,bar:bar}; document.body.classList.toggle('mapclean',mapUI()==='clean');
  mcBar=h('button',{class:'mcbar',type:'button',hidden:mapUI()!=='clean','aria-label':T('Στρώματα και εργαλεία (πάτα ή σύρε αριστερά)','Layers and tools (tap or swipe left)'),onclick:function(){ if(!mcBar._sw){ if(!(mcBar.classList.contains('mcme')&&meSheet())&&!(mcBar.classList.contains('mccx')&&cxSheet())) mcOpen(); } mcBar._sw=false; }},
    h('span',{class:'mci'}),h('span',{class:'mct'}),h('span',{class:'mcv',html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>'}));
  var y0=null, x0=null; mcBar.addEventListener('pointerdown',function(e){ y0=e.clientY; x0=e.clientX; try{ mcBar.setPointerCapture(e.pointerId); }catch(x){} });
  mcBar.addEventListener('pointermove',function(e){ if(y0!=null&&(e.clientY-y0>24||x0-e.clientX>24)){ y0=null; mcBar._sw=true; mcOpen(); } });
  ['pointerup','pointercancel'].forEach(function(ev){ mcBar.addEventListener(ev,function(){ y0=null; }); });
  /* 1.7.9: λαβή στη δεξιά άκρη (όπως το Edge panel της Samsung): πάτα την ή σύρε την αριστερά για το μενού */
  var edge=h('button',{class:'mcedge',type:'button','aria-label':T('Στρώματα και εργαλεία','Layers and tools'),onclick:function(){ if(!edge._sw) mcOpen(); edge._sw=false; }},h('span',{html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>'}));
  var ex=null; edge.addEventListener('pointerdown',function(e){ ex=e.clientX; try{ edge.setPointerCapture(e.pointerId); }catch(x){} });
  edge.addEventListener('pointermove',function(e){ if(ex!=null&&ex-e.clientX>16){ ex=null; edge._sw=true; if(!mcDr) mcOpen(); } });
  ['pointerup','pointercancel'].forEach(function(ev){ edge.addEventListener(ev,function(){ ex=null; }); });
  /* 1.9.7: η λαβή στη δεξιά άκρη έφυγε· το μενού ανοίγει από το κουμπί «Στρώματα» ή τη μπάρα πάνω */
  /* 1.9.6: ορατό κουμπί «Στρώματα» στη δεξιά στήλη (ανοίγει το ίδιο πλαϊνό μενού) */
  var lay=h('button',{class:'mclay',type:'button','aria-label':T('Στρώματα και εργαλεία','Layers and tools'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="m2 13 10 5 10-5"/><path d="m2 17.5 10 5 10-5"/></svg>',onclick:function(){ mcOpen(); }}); el.append(lay);
  /* 1.9.11: το κουμπί Μέρα/Νύχτα έφυγε από τον χάρτη· είναι στο μενού › Εργαλεία (πρώτο) */
  /* m-topcard (16/12/2026): στον καθαρό χάρτη (όχι σε έξοδο) στόχευση + στρώματα σε στήλη στη δεξιά άκρη, κάθετα στη μέση του ελεύθερου χάρτη
     (κάτω από την πάνω κάρτα/μπάρα, πάνω από το μενού), 16 px από την άκρη· «Κουμπιά αριστερά» (αριστερόχειρες) → στη αριστερή άκρη. */
  function colPos(){ var cl=document.body.classList; cl.toggle('lefty',ls.get('alkyon-v4-lefty',false)===true); if(!cl.contains('mapclean')) return false; var trip=cl.contains('maptrip')||cl.contains('ontrip'); if(trip) return colTrip(); ['colt1','colt2','colt3','colt4','colt5','colover','colopp'].forEach(function(k){ if(cl.contains(k)) cl.remove(k); }); /* train-387 (βίντεο Dinos 27/12): αν σε έξοδο δεν χώρεσαν, «Στρώματα» και καμπανάκι έμεναν κρυμμένα και ΜΕΤΑ το τέλος της */
    /* m-topcard-fix #9 (Dinos 12:17): η στήλη ΔΕΝ μετακινείται. Θέση σταθερή, ακριβώς κάτω από το ΜΕΓΙΣΤΟ ύψος της πάνω κάρτας (ανοιχτή ταινία),
       ίδια με κάρτα ανοιχτή, μαζεμένη ή χωρίς κάρτα (πριν κεντραριζόταν ανάμεσα σε κάρτα και μενού και πηδούσε με άνεμο/κύμα/μάζεμα). */
    var st=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0, mh=B.wxTop&&B.wxTop.maxH?B.wxTop.maxH():193, y=Math.round(st+mh+12);
    var bl=document.querySelector('.mapbar>.bellb'), bh=bl&&bl.classList.contains('has')?60:0; /* ειδοποιήσεις (καμπανάκι, όταν υπάρχουν αδιάβαστες) τρίτο στη στήλη */
    document.documentElement.style.setProperty('--colY',y+'px'); lay.style.top=(y+60)+'px'; if(bl) bl.style.top=bh?(y+120)+'px':''; colHide(y+110+bh); return true; }
  /* φύλλο από κάτω (κάρτα «Σημείο» κ.λπ.) που φτάνει ως τη στήλη: τα κουμπιά δεν μετακινούνται, σβήνουν απαλά και ξαναφαίνονται στο κλείσιμο (ποτέ μισοκομμένα)· σε έξοδο το MOB μένει */
  function colHide(yb){ var top=1e9; ['#wxCard','.sheet.on'].forEach(function(q){ [].forEach.call(document.querySelectorAll(q),function(e){ var r=e.getBoundingClientRect(); if(r.height>0&&getComputedStyle(e).display!=='none') top=Math.min(top,r.top); }); });
    document.body.classList.toggle('colhide',top<yb+8||document.body.classList.contains('wxcardopen')); } /* m-map-wxcard-c Β1: με ανοιχτή κάτω κάρτα η στήλη κρύβεται· τα κουμπιά της είναι στην κάρτα */
  /* m-topcard-trip: σε έξοδο η στήλη είναι MOB (62 px, πρώτο, κενό 18 px από κάτω) · πυξίδα · στόχευση · στρώματα (· καμπανάκι), στη μέση του ελεύθερου χάρτη */
  var BARS='.ancalarm,.zonewarn.navwarn,.tripal,.hzbar,.sosbar,.endpend,.trside', barQ=0;
  try{ if(B._barMO) B._barMO.disconnect(); B._barMO=new MutationObserver(function(l){ if(barQ||!document.body.classList.contains('maptrip')||!l.some(function(m){ return [].concat([].slice.call(m.addedNodes),[].slice.call(m.removedNodes)).some(function(n){ return n.matches&&n.matches(BARS+',.sheet'); }); })) return; barQ=requestAnimationFrame(function(){ barQ=0; if(lay.isConnected) colPos(); }); }); B._barMO.observe(document.body,{childList:true}); }catch(e){}
  function colTrip(){ var bs=document.body.classList, stln=bs.contains('stormline'); ['stcmp1','stcmp2'].forEach(function(k){ if(bs.contains(k)) bs.remove(k); }); var y=colTrip2(stln); /* m-storm-trip: αν δεν χωρά η στήλη, με τη σειρά: κλείνει η ταινία, (στρώματα, πυξίδα μέσα στο colTrip2), φεύγει το «Δεν προλαβαίνεις;», μία γραμμή ταχύτητα / επιστροφή */
    if(stln&&colTrip2.tight){ if(B.wxTop&&B.wxTop.stripOff&&B.wxTop.stripOff()) return true; bs.add('stcmp1'); y=colTrip2(stln); if(colTrip2.tight){ bs.add('stcmp2'); y=colTrip2(stln); } } return y; }
  function bs3(){ var g=document.querySelector('.mapbar>.gearbtn.tgb'); return !!(g&&!g.hidden); }
  function colTrip2(stln){ var st=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0, top=st+12, bot=window.innerHeight;
    ['.wxtop','.mcbar','.mcpanel'].forEach(function(q){ var e=document.querySelector(q); if(!e||e.hidden) return; var r=e.getBoundingClientRect(), cs=getComputedStyle(e); if(cs.display!=='none'&&r.height>0&&(r.bottom<window.innerHeight*0.6||(stln&&q==='.wxtop'))) top=Math.max(top,r.bottom+10); });
    var sp=document.querySelector('.stl.mp'); if(sp){ var sr=sp.getBoundingClientRect(); if(sr.height>0) top=Math.max(top,sr.bottom+10); } /* γραμμή καταιγίδας χωρίς πάνω κάρτα */
    /* m-map-tripui Α (⚠ ασφάλεια): κάθε ορατή μπάρα (συναγερμός άγκυρας, πλοήγηση, έξοδος, ρηχά, SOS, εκκρεμής επιστροφή) και η μικρή κάρτα συρτής· χωρίς το όριο του 60% */
    if(!document.body.classList.contains('trck')) [].forEach.call(document.querySelectorAll(BARS),function(e){ if(e.hidden) return; var cs=getComputedStyle(e), r=e.getBoundingClientRect(); if(cs.display!=='none'&&cs.visibility!=='hidden'&&r.height>0&&r.top<window.innerHeight*0.5) top=Math.max(top,r.bottom+10); });
    if(document.body.classList.contains('mobsearch')) top=st+12; /* m-troll-mob: οι κάρτες της αναζήτησης είναι στην απέναντι πλευρά */
    B.tripTopY=top;
    var fb=document.querySelector('.fishbtns'), nv=document.querySelector('.nav'), fr=fb&&getComputedStyle(fb).display!=='none'?fb.getBoundingClientRect():null, nr=nv?nv.getBoundingClientRect():null;
    /* m-maprail 1Β (P0 ασφάλεια): η στήλη στήνεται πάντα πάνω από την ΠΡΟΕΠΙΛΕΓΜΕΝΗ θέση του ψαριού (κάτω άκρη). Ό,τι βάζει το fishAvoid στο style.bottom δεν μετρά. */
    if(fb&&fr&&fb.style.bottom){ var sb0=fb.style.bottom; fb.style.bottom=''; fr=fb.getBoundingClientRect(); fb.style.bottom=sb0; }
    if(fr&&fr.height>0) bot=Math.min(bot,fr.top-24); else if(nr&&nr.height>0) bot=Math.min(bot,nr.top-24);
    var sb=document.querySelector('.seabar'), mo=sb&&sb.querySelector('.mo-btn'), moH=mo&&getComputedStyle(mo).display!=='none'?60:0, mobH=sb&&sb.querySelector('.mobbtn')&&getComputedStyle(sb.querySelector('.mobbtn')).display!=='none'?80:0, bl=document.querySelector('.mapbar>.bellb'), bh=bl&&bl.classList.contains('has')?60:0;
    /* m-trip-gear: το κουμπί εργαλείων είναι κάτω από τη «Θέση μου»· αν δεν χωρά, φεύγουν πρώτα καμπανάκι, στρώματα, πυξίδα, στόχευση και τελευταίο αυτό. Το MOB ποτέ */
    var gH=bs3()?62:0, t5=false; var H=mobH+moH+110+bh+gH, y=Math.round(bot-H); /* m-topcard-fix #9: σε έξοδο η στήλη στέκεται πάνω από το κουμπί ψαριού (σταθερή, δεν ακολουθεί την κάρτα) */ var d=document.documentElement.style;
    /* m-maprail 1Β: αν δεν χωρά κάτω από την πάνω κάρτα, φεύγουν ΠΡΩΤΑ το καμπανάκι και μετά τα στρώματα· το MOB δεν κρύβεται ποτέ και δεν ανεβαίνει κάτω από την κάρτα (y ≥ top) */
    var bc=document.body.classList, t1=false, t2=false, t3=false, t4=false, tgH=50, over=false; if(y<top&&bh){ t1=true; y+=bh; bh=0; } if(y<top){ t2=true; y+=60; } H=mobH+moH+(t2?50:110)+bh+gH;
    /* πολύ χαμηλή οθόνη (οριζόντια): η στήλη φτάνει ως το ψάρι → το ψάρι πάει στην απέναντι πλευρά, ώστε να μη σκεπάζει ποτέ το MOB, και η στήλη κατεβαίνει ως το μενού */
    /* m-trip-gear: το νέο κουμπί δεν διώχνει ποτέ το ψάρι από τη θέση του· φεύγει πρώτα η πυξίδα, μετά η «Θέση μου», μετά το ίδιο */
    if(gH&&fr&&Math.max(y,top)+H>fr.top&&Math.max(y+gH,top)+H-gH<=fr.top){ if(moH){ t3=true; y+=moH; H-=moH; moH=0; } if(Math.max(y,top)+H>fr.top&&mobH){ t4=true; y+=60; H-=60; } if(Math.max(y,top)+H>fr.top){ t5=true; y+=gH; H-=gH; gH=0; } }
    /* m-trip-wxcard (⚠ ασφάλεια): με την κάτω κάρτα το MOB στέκεται ΠΑΝΩ, σε μία σταθερή θέση κάτω από την ψηλότερη μορφή της πάνω γραμμής· τα στρώματα είναι μέσα στην κάρτα. Από κάτω του μένουν όσα χωρούν ως το ψάρι */
    var tcC=!!(B.tripCard&&B.tripCard.on()); if(tcC){ var wk=window.innerWidth+'x'+window.innerHeight; if(colTrip2.wk!==wk){ colTrip2.wk=wk; colTrip2.mt=0; colTrip2.lim=0; }
      var tp=document.querySelector('.wxtop.trip'), co=!!(B.wxCard&&B.wxCard.open()), wcE=document.querySelector('.wxcard'), lvl=0, tl, tlr, lh, rsv, lim=0;
      if(!co&&fr&&fr.height>0) colTrip2.lim=Math.round(fr.top-24-62); lim=colTrip2.lim||Math.round(bot-62);
      var topNow=function(){ var q=st+12; ['.wxtop','.mcbar'].forEach(function(c9){ var e=document.querySelector(c9); if(e&&!e.hidden){ var r9=e.getBoundingClientRect(); if(r9.height>0&&getComputedStyle(e).display!=='none') q=Math.max(q,r9.bottom+10); } }); [].forEach.call(document.querySelectorAll(BARS),function(e){ if(e.hidden) return; var c8=getComputedStyle(e), r8=e.getBoundingClientRect(); if(c8.display!=='none'&&c8.visibility!=='hidden'&&r8.height>0&&r8.top<window.innerHeight*0.5) q=Math.max(q,r8.bottom+10); }); return q; };
      if(tp){ for(lvl=0;lvl<4;lvl++){ [1,2,3].forEach(function(n9){ tp.classList.toggle('tcz'+n9,lvl>=n9); }); top=topNow(); if(top<=lim) break; } }
      tl=document.querySelector('.wtlim.tcl'); tlr=tl&&!tl.hidden?tl.getBoundingClientRect().height:0; lh=tl?parseFloat(getComputedStyle(tl).lineHeight)||19:19; rsv=Math.max(0,Math.round(lh*(window.innerWidth<350?6:5)+12-tlr)); /* χώρος για όλες τις σειρές της γραμμής: όταν αλλάζει κείμενο, το MOB δεν κουνιέται */
      B.tripTopY=top; colTrip2.mt=Math.max(colTrip2.mt||0,Math.round(top)+(tlr?rsv:0)); /* αλλά ποτέ τόσο χαμηλά που να μη χωρά πάνω από το ψάρι· αν ούτε έτσι χωρά, το ψάρι πάει απέναντι */ colTrip2.mt=Math.max(Math.round(top),Math.min(colTrip2.mt,lim)); var opC=top>lim; y=colTrip2.mt; t1=true; t2=true; t3=t4=t5=false; bh=0; bc.remove('colt3'); /* αλλιώς η κρυμμένη πυξίδα μετρά ως ανύπαρκτη και ξαναβγαίνει στον επόμενο υπολογισμό */ moH=mo&&getComputedStyle(mo).display!=='none'?60:0; gH=bs3()?62:0; var fits=function(h0){ return y+h0<=(fr?fr.top:bot)-24; }; if(!fits(mobH+moH+50+gH)&&moH){ t3=true; moH=0; } if(!fits(mobH+50+gH)){ t4=true; } if(gH&&!fits(mobH+(t4?0:60)+50)){ t5=true; gH=0; } H=mobH+moH+(t4?0:50)+gH; if(!opC&&!fits(mobH-18)&&co||opC&&co&&wcE&&y+62>wcE.getBoundingClientRect().top-8) setTimeout(function(){ try{ B.wxCard.setOpen(false); }catch(e){} },0); } else colTrip2.mt=0;
    var opp=tcC?opC:!!(fr&&Math.max(y,top)+H>fr.top); if(fb) fb.classList.toggle('fopp',opp); bc.toggle('colopp',opp);
    var end=opp?(nr&&nr.height>0&&nr.width>window.innerWidth*0.5?nr.top:window.innerHeight)-8:bot;
    /* m-map-tripui: αν ούτε έτσι χωρά, φεύγουν με τη σειρά πυξίδα και στόχευση· αν ούτε το MOB μόνο του, μπαίνει ΠΑΝΩ από τις μπάρες */
    var sl=opp?0:24; if(!tcC&&Math.max(y,top)+H>end+sl){ if(moH){ t3=true; y+=moH; H-=moH; moH=0; } if(Math.max(y,top)+H>end+sl&&mobH&&!t4){ t4=true; H-=tgH+18; } if(gH&&mobH&&Math.max(y,top)+H>end+sl){ t5=true; H-=gH; gH=0; } }
    colTrip2.tight=!tcC&&(t3||t4||(stln&&t2&&y<top)); y=Math.max(y,top); if(bc.contains('mobsearch')&&mobH) y=Math.max(top,Math.min(y,Math.round(window.innerHeight*0.54-76))); /* πάνω από το μισό φύλλο βοήθειας */ if(mobH&&y+62>end){ y=Math.max(st+8,Math.round(end-62)); over=true; }
    bc.toggle('colt1',t1); bc.toggle('colt2',t2); bc.toggle('colt3',t3); bc.toggle('colt4',t4); bc.toggle('colt5',t5); bc.toggle('colover',over);
    if(tcC&&md.nb&&!md.nb.hidden){ md.nb.classList.remove('min','min2'); var nbT=function(){ return md.nb.getBoundingClientRect().top<topNow()-9; }; /* πρώτα μαζεύεται η πάνω κάρτα (είδος, ταχύτητα), μετά η γενική σημείωση, και η προειδοποίηση «παλιό στίγμα» μένει σύντομη, ποτέ δεν χάνεται */ for(var lv8=lvl+1;lv8<3&&tp&&nbT();lv8++) tp.classList.add('tcz'+lv8); if(nbT()) md.nb.classList.add('min'); if(nbT()) md.nb.classList.add('min2'); }
    d.setProperty('--colT',y+'px'); d.setProperty('--colY',(y+mobH+moH)+'px'); var gy=y+mobH+moH+(t4?0:60); if(gH) d.setProperty('--colG',gy+'px'); lay.style.top=(y+mobH+moH+60+gH)+'px'; if(bl) bl.style.top=bh?(y+mobH+moH+120+gH)+'px':'';
    /* m-map-tripui Γ: ψάρι αριστερά → 🏠 και μπάρα συρτής ξεκινούν δεξιά του (κλάση στο body, γιατί το .trwrap είναι έξω από τον χάρτη) */
    var f2=fr&&fr.height>0?fb.getBoundingClientRect():null, fl=!!(f2&&f2.left+f2.width/2<window.innerWidth/2); bc.toggle('fishl',fl); if(fl){ d.setProperty('--fishR',Math.round(f2.right+10)+'px'); d.setProperty('--fishB',Math.round(window.innerHeight-f2.bottom)+'px'); d.setProperty('--fishT',Math.round(window.innerHeight-f2.top+8)+'px'); }
    if(B.toastPos) B.toastPos(); return true; }
  B.colPos=colPos;
  function layPos(){ if(!lay.isConnected) return; if(colPos()) return; var p=document.querySelector('.mcpanel'), pb=0; if(p){ var cs=getComputedStyle(p), r=p.getBoundingClientRect(); if(cs.display!=='none'&&r.height>0) pb=Math.round(r.bottom); } var st=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0; var lt=Math.max(st+72,pb?pb+12:0); lay.style.top=lt+'px'; /* 1.12.8: 72 = 12 + 48 (κουμπί θέσης) + 12 */ /* 1.9.84: και το καμπανάκι ακριβώς κάτω από τα «Στρώματα» (έπεφτε πάνω στην κάρτα της εξόδου) */ var bl=document.querySelector('.mapbar>.bellb'); if(bl) bl.style.top=document.body.classList.contains('mapclean')?(lt+60)+'px':''; var rc=document.querySelector('.revchip'); if(rc){ rc.style.top=''; if(pb){ var rr=rc.getBoundingClientRect(); if(rr.top<pb+6) rc.style.top=(pb+10)+'px'; } } }
  setInterval(layPos,700); setTimeout(layPos,300);
  function barLater(){ clearTimeout(mcBarT); mcBarT=setTimeout(mcPaint,250); }
  var mvT=0; function barMove(){ if(mvT||!document.body.classList.contains('mapclean')||!mcBar||!mcBar.classList.contains('mccx')) return; mvT=setTimeout(function(){ mvT=0; if(B.mcBarNow) B.mcBarNow(); },140); } /* m-crossbar: όσο σέρνεις, οι τιμές ακολουθούν τον σταυρό (ή αχνές με «…» μέχρι να έρθει το κελί) */
  (function hk(n){ if(map){ try{ map.on('moveend',barLater); map.on('move',barMove); }catch(e){} } else if(n<40) setTimeout(function(){ hk(n+1); },500); })(0); window.addEventListener('alkyon-wxchange',barLater); window.addEventListener('alkyon-curs',barLater); window.addEventListener('alkyon-windhour',function(){ B.mcBarNow(); }); setInterval(function(){ if(document.body.classList.contains('mapclean')&&root) mcPaint(); },15000);
  el.append(mcBar); var oq=B.qpaint; B.qpaint=function(){ oq&&oq(); mcPaint(); }; setTimeout(mcPaint,500); setTimeout(mcPaint,2600);
  /* 1.12.2: δεν ρωτάει πια «Καθαρός ή Κλασικός» */ }
/* 1.7.8: πλαϊνό μενού από δεξιά (όπως το Windy): ο χάρτης μένει ζωντανός αριστερά και μετακινείται ώστε το κέντρο του να πέφτει στη λωρίδα
   που φαίνεται· κάθε διακόπτης αλλάζει τον χάρτη αμέσως. Κλείνει: σύρσιμο δεξιά, πάτημα στη λωρίδα, «πίσω» του κινητού, Esc. */
var mcShift=0;
/* 1.13.7: το μενού ξανανοίγει εκεί που το άφησες (για να κλείσεις αυτό που μόλις άναψες) */
var mcScroll=0;
function mcClose(fromPop){ if(!mcDr) return; mcFrozenT=Date.now(); var d=mcDr; try{ var pp=d.querySelector('.mcpan'); if(pp) mcScroll=pp.scrollTop; }catch(e){} mcDr=null; d.classList.remove('open'); setTimeout(function(){ d.remove(); },240);
  if(mcShift&&map){ try{ map.panBy([-mcShift,0],{animate:true,duration:.25}); }catch(e){} } mcShift=0;
  if(!fromPop&&history.state&&history.state.mcd){ try{ history.back(); }catch(e){} } }
window.addEventListener('popstate',function(){ if(mcDr&&!(history.state&&history.state.mcd)) mcClose(true); }); /* 1.9.12: όταν κλείνει φύλλο πάνω από το μενού, το μενού μένει */
/* 1.9.8: με ανοιχτό το μενού, ένα πάτημα στον χάρτη ΜΟΝΟ κλείνει το μενού· δεν φτάνει στον χάρτη (π.χ. δεν βάζει «Σημείο» με τον αέρα ανοιχτό) */
var mcTapOn=false;
function mcTapHook(){ if(mcTapOn||!map) return; mcTapOn=true;
  var dn=null; document.addEventListener('pointerdown',function(e){ dn=[e.clientX,e.clientY]; },true);
  document.addEventListener('click',function(e){ if(!mcDr||!map) return; if(dn&&Math.abs(e.clientX-dn[0])+Math.abs(e.clientY-dn[1])>10) return; /* σύρσιμο, όχι πάτημα */ var c=map.getContainer(), t=e.target; if(!c||!t||!c.contains(t)||(t.closest&&t.closest('.mcdrw'))) return;
    e.stopPropagation(); e.preventDefault(); mcClose(); },true); }
/* m-map-wxcard-d (Dinos 25/12 17:52 «όταν ανοίγεις τα layers χάνεται το κύριο μενού»): το μενού μένει ορατό. Κάθε πάτημά του κλείνει ΠΡΩΤΑ τα Στρώματα (βγαίνει η δική τους εγγραφή από το ιστορικό) και μετά πάει στη σελίδα.
   «Χάρτης»: μόνο κλείνει. Πορτοκαλί κουμπί: χωρίς έξοδο μόνο κλείνει (να μην ξεκινά έξοδο κατά λάθος), σε έξοδο δουλεύει με το πρώτο πάτημα */
document.addEventListener('click',function(e){ if(!mcDr||!map) return; var t=e.target, nv=t&&t.closest?t.closest('.nav'):null; if(!nv) return; var a=t.closest('a'), fb=t.closest('.fab'); if(!a&&!fb) return; e.preventDefault(); e.stopPropagation();
  var trip=document.body.classList.contains('ontrip'), go=a&&a.getAttribute('href')!=='#map'?function(){ location.hash=a.getAttribute('href'); }:fb&&trip?function(){ fb.click(); }:null, st=!!(history.state&&history.state.mcd), done=false;
  function run(){ if(done) return; done=true; window.removeEventListener('popstate',pop); if(go) go(); } function pop(){ setTimeout(run,0); }
  if(go&&st) window.addEventListener('popstate',pop); if(go&&mcShift){ try{ map.panBy([-mcShift,0],{animate:false}); }catch(e){} mcShift=0; } /* φεύγουμε από τον Χάρτη: η επιστροφή του χάρτη στη θέση του όχι με κίνηση (θα κοβόταν στη μέση) */ mcClose(); if(go) setTimeout(run,st?400:0); },true);
document.addEventListener('pointerdown',function(e){ if(mcDr&&e.target&&e.target.closest&&e.target.closest('.nav .fab')) e.stopPropagation(); },true); /* ούτε το παρατεταμένο πάτημα */
function mcOpen(){ if(mcDr) return mcClose(); ptClose('nav'); mcFrozen=null; mcMoved=false; try{ mcFrozen=crossNow(); }catch(e){} mcDr=h('div',{class:'mcdrw'}); var dim=h('div',{class:'mcdim',onclick:mcClose}), pan=h('div',{class:'mcpan',role:'dialog','aria-label':T('Στρώματα και εργαλεία','Layers and tools')});
  mcDr.append(dim,pan); document.body.append(mcDr); mcDrFill(); mcSig=mcSigNow(); if(mcScroll>0){ pan.scrollTop=mcScroll; requestAnimationFrame(function(){ if(pan.scrollTop<mcScroll-5) pan.scrollTop=mcScroll; }); } requestAnimationFrame(function(){ if(!mcDr) return; mcDr.classList.add('open');
    var w=pan.getBoundingClientRect().width||0; if(map&&w>0&&w<window.innerWidth){ mcShift=Math.round(w/2); try{ map.panBy([mcShift,0],{animate:true,duration:.25}); }catch(e){ mcShift=0; } }
    /* 1.9.6: ο χάρτης αριστερά σέρνεται/ζουμάρει με ανοιχτό το μενού· ένα σκέτο πάτημα κλείνει το μενού */
    if(map){ try{ map.once('dragstart zoomstart',function(){ mcShift=0; mcMoved=true; }); mcTapHook(); }catch(e){} } });
  try{ history.pushState({mcd:1},''); }catch(e){}
  var p0=null; pan.addEventListener('pointerdown',function(e){ p0={x:e.clientX,y:e.clientY}; });
  pan.addEventListener('pointermove',function(e){ if(!p0) return; var dx=e.clientX-p0.x, dy=e.clientY-p0.y; if(dx>60&&Math.abs(dx)>Math.abs(dy)*1.5){ p0=null; mcClose(); } });
  ['pointerup','pointercancel'].forEach(function(ev){ pan.addEventListener(ev,function(){ p0=null; }); });
  var esc=function(e){ if(e.key==='Escape'){ mcClose(); document.removeEventListener('keydown',esc); } }; document.addEventListener('keydown',esc); }
function mcAcc(t,OPEN){ var g=h('details',{class:'mcacc'}); if(OPEN&&OPEN[t]) g.open=true; g.append(h('summary',null,h('span',{class:'mcst',text:t}),h('i',{class:'mcon'})));
  g.addEventListener('toggle',function(){ var o=ls.get('alkyon-v4-mcopen',{}); o[t]=g.open?1:0; ls.set('alkyon-v4-mcopen',o); }); return g; }
function mcCounts(pan){ [].forEach.call(pan.querySelectorAll('details.mcacc'),function(d){ var n=d.querySelectorAll('.ltile[aria-pressed="true"],.mctile[aria-pressed="true"]').length, b=d.querySelector('summary .mcon'); if(b){ b.textContent=n?n+(n===1?T(' ενεργό',' on'):T(' ενεργά',' on')):''; b.hidden=!n; } }); }
function mcDrFill(){ if(!mcDr||!mcRefs) return; mcBuilding=true; try{ mcDrFill2(); }catch(e){ try{ console.warn('mcDrFill',e); }catch(x){} } mcBuilding=false; }
function mcDrFill2(){ var pan=mcDr.querySelector('.mcpan'), keep=pan.scrollTop; pan.replaceChildren();
  /* 1.7.4: δομημένο μενού. Πάνω τα συχνά (στρώματα, έτοιμα, εργαλεία), από κάτω οι ομάδες σε «ακορντεόν» (θυμάται ποιες άνοιξες). */
  function tile(html,lab,on,fn,cls){ return h('button',{type:'button',class:'mctile'+(cls?' '+cls:''),'aria-pressed':on==null?null:String(!!on),onclick:fn},h('span',{class:'mcti',html:html}),h('b',{text:lab})); }
  function sec(t,el){ pan.append(h('h4',{text:t}),el); }
  var chips=[].slice.call(mcRefs.qc.children);
  /* 1.9.12: «Αγαπημένα»: ο χρήστης διαλέγει από ΟΛΟ το μενού (στρώματα, εργαλεία, ενέργειες) έως 10, με τη σειρά που θέλει */
  var FAV=[], QN=['wind','wave','cur','sst','depth'];
  function reg(k,lab,ic,get,run,kind){ if(!k||FAV.some(function(x){ return x.k===k; })) return; FAV.push({k:k,lab:lab,ic:ic,get:get,run:run,kind:kind}); }
  chips.forEach(function(b,i){ var sp=b.querySelector('span'), lb=b.querySelector('b');
    reg('q:'+(QN[i]||i),b._lab?function(){ try{ return b._lab(); }catch(e){ return lb?lb.textContent:''; } }:(lb?lb.textContent:''),sp?sp.innerHTML:'',function(){ try{ return !!b._g(); }catch(e){ return false; } },function(){ b.click(); setTimeout(mcPaint,150); setTimeout(mcPaint,1000); },'layer'); });
  var favHead=h('div',{class:'mcfh'},h('h4',{text:T('Αγαπημένα','Favourites')}),h('button',{type:'button',class:'mcfe',text:T('Επεξεργασία','Edit'),onclick:function(){ favEdit(FAV); }})), L1=h('div',{class:'mcg5 mcfav'});
  pan.append(favHead,L1);
  function preset(want){ /* σειρά: άνεμος, κύμα, ρεύματα, νερό, βάθη */ want.forEach(function(w,i){ var b=chips[i]; if(!b||w==null) return; var on=false; try{ on=!!b._g(); }catch(e){} if(on!==w) b.click(); }); setTimeout(mcPaint,200); setTimeout(mcPaint,1200); }
  var cur=chips.map(function(b){ try{ return !!b._g(); }catch(e){ return false; } }), is=function(w){ return w.every(function(x,i){ return x==null||x===cur[i]; }); };
  /* map-menu 1.14.216: ένα μόνο «Έτοιμα» — τα έτοιμα του φύλλου στρωμάτων (Συρτή, Βυθός, Ακτή, Ασφάλεια, Καθαρός), πιο κάτω */
  /* εργαλεία: μόνο όσα «κάνουν» κάτι (τα στρώματα είναι πιο κάτω) */
  var seab=mcRefs.seab, bar=mcRefs.bar, q=function(sel){ return seab.querySelector(sel)||bar.querySelector(sel)||document.querySelector(sel); };
  var ico=function(el,fb){ var v=el&&el.querySelector('svg'); return v?v.outerHTML:fb; };
  var IC={night:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',voice:'<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    anc:'<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0 0 14 0M8 10h8"/></svg>',info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    bell:'<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>'};
  var TL=[];
  function tool(el,lab,fb,fn,on,key){ if(el===false) return; var run=function(){ mcClose(); setTimeout(fn,250); }; TL.push(tile(ico(el,fb),lab,on==null?null:on,run)); reg('t:'+(key||lab),lab,ico(el,fb),on==null?null:function(){ return !!on; },run,'tool'); }
  var ni=q('.nightb'); if(ni||B.night) tool(ni,(B.night&&B.night.active&&B.night.active()?T('Μέρα','Day'):T('Νυχτερινή','Night')),IC.night,function(){ if(ni) ni.click(); else if(B.night.toggle) B.night.toggle(); else B.night.set(B.night.active()?'off':'on'); },!!(B.night&&B.night.active&&B.night.active()),'night');
  var tr=q('.trbtn'); if(tr||B.troll) tool(tr,T('Συρτή','Trolling'),'',function(){ if(tr) tr.click(); else B.troll.sheet(); },!!(B.troll&&B.troll.on&&B.troll.on()),'troll');
  var an=q('.ancbtn'); if(an) tool(an,T('Άγκυρα','Anchor'),IC.anc,function(){ an.click(); },!!ls.get('alkyon-anchor',null),'anchor');
  var ru=document.getElementById('bRuler'); if(ru) tool(ru,T('Χάρακας','Ruler'),'',function(){ ru.click(); },null,'ruler');
  var mi=q('.micmap'); if(mi) tool(mi,T('Φωνητική καταγραφή','Voice log'),'',function(){ mi.click(); },null,'voicelog');
  var orb=document.getElementById('bOrient'); if(orb) tool(orb,T('Πυξίδα','Compass'),'',function(){ orb.click(); },null,'compass');
  /* 1.9.7: «Παραγάδι, δίχτυ, ζεμπίλι» πάντα στα Εργαλεία (έφυγε από τις Ενέργειες) */
  var gb=q('.gearbtn'); if(B.gearPanel) tool(gb||null,T('Παραγάδι, δίχτυ','Longline, net'),'<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18M7 4v16M12 4v16M17 4v16"/></svg>',function(){ B.gearPanel(); },null,'gear');
  if(B.saySheet) tool(null,T('Φωνή εφαρμογής','App voice'),IC.voice,function(){ B.saySheet(); },!!(B.sayCfg&&B.sayCfg().on),'say');
  if(B.section) tool(null,T('Τομή βυθού','Seabed section'),LIC.sect,function(){ var c=crossNow(); B.section.open(c.lat,c.lng); },null,'section'); /* map-menu 1.14.216: από τα Εργαλεία (σταυρός πριν ανοίξει το μενού) */
  var ab=document.querySelector('.attrbtn');
  var toolsEl=mcAcc(T('Εργαλεία','Tools'),ls.get('alkyon-v4-mcopen',{})); toolsEl.append(h('div',{class:'mcg3'},TL)); /* 1.7.9: μπαίνει στη σειρά πιο κάτω */
  /* όλα τα υπόλοιπα: ίδιο περιεχόμενο με «Στρώματα χάρτη», σε ομάδες που ανοιγοκλείνουν */
  var tmp=h('div'), r=layersSheet({into:tmp}), OPEN=ls.get('alkyon-v4-mcopen',{}), grp=null, groups={}, pend=[];
  /* 1.7.9: χωρίς ακορντεόν: όλα φαίνονται, σε σειρά σημαντικότητας. Μόνο το Υπόμνημα (μεγάλο) ανοιγοκλείνει. */
  var LEG=T('Υπόμνημα','Legend'), MERGE={};
  function group(t){ if(groups[t]) return groups[t]; var g;
    /* 1.9.7: όλες οι ομάδες ανοιγοκλείνουν (όπως το Υπόμνημα)· θυμάται ποιες άνοιξες */
    g=mcAcc(t,OPEN); groups[t]=g; return g; }
  [].slice.call(r.body.children).forEach(function(el){
    if(el.classList&&el.classList.contains('lyh')){ var t=el.textContent, gt=MERGE[t]||t; var had=!!groups[gt]; grp=group(gt);
      if(gt!==t&&(had||(t!==T('Χάρτης','Map type')&&t!==T('Πού να πάω','Where to go')))) grp.append(h('div',{class:'mcsub',text:t})); return; }
    if(el.classList&&el.classList.contains('foot')) return;
    (grp||pan).append(el); });
  var ORDER=[T('Έτοιμα','Presets'),T('Πού να πάω','Where to go'),T('Καιρός','Weather'),T('Θάλασσα','Sea'),T('Γλυκά νερά','Freshwater'),T('Βυθός και βάθη','Seabed and depths'),T('Κανόνες και πλοήγηση','Rules and navigation'),T('Τα δικά μου','My data'),'@tools',T('Ενέργειες','Actions'),T('Χάρτης','Map'),LEG];
  /* «Πηγές χάρτη» μέσα στο Υπόμνημα (έφυγε από τα Εργαλεία) */
  if(groups[LEG]&&ab){ groups[LEG].insertBefore(h('button',{type:'button',class:'btn ghost mcsrc',text:T('Πηγές χάρτη','Map sources'),onclick:function(){ mcClose(); setTimeout(function(){ ab.click(); },250); }}),groups[LEG].children[1]||null); }
  var legEl=groups[LEG]||null;
  ORDER.forEach(function(k){ if(k==='@tools') pan.append(toolsEl); else if(groups[k]){ pan.append(groups[k]); delete groups[k]; } });
  /* m-layers-menu: οι «Ενέργειες» μέσα στα «Εργαλεία» (μία ομάδα λιγότερη) */
  (function(){ var ac=pan.querySelector('.lacts'), g=ac&&ac.closest('details.mcacc'); if(ac&&g&&g!==toolsEl){ toolsEl.append(ac); g.remove(); } })();
  Object.keys(groups).forEach(function(k){ if(legEl&&legEl.parentNode===pan) pan.insertBefore(groups[k],legEl); else pan.append(groups[k]); });
  /* ενέργειες (μαγαζιά, εισαγωγή, νέο σημείο…): κλείνουν το μενού */
  [].forEach.call(pan.querySelectorAll('.lacts .li'),function(b){ b.addEventListener('click',function(){ mcClose(); },true); });
  pan.append(h('div',{class:'mcfoot'},h('span',{class:'mchd'})));
  [].forEach.call(pan.querySelectorAll('.ltile[data-fk]'),function(el){ var k=el.getAttribute('data-fk'); if(/^l:(wind|wave|cur|sst)$/.test(k)) return; var lb=el.querySelector('b'), ic=el.querySelector('.lic');
    reg(k,lb?lb.textContent:'',ic?ic.innerHTML:'',function(){ return el.getAttribute('aria-pressed')==='true'; },function(){ el.click(); setTimeout(paintFav,120); setTimeout(paintFav,800); },'layer'); });
  [].forEach.call(pan.querySelectorAll('.lacts .li[data-fk]'),function(el){ var lb=el.querySelector('b'), ic=el.querySelector('.lic'); reg(el.getAttribute('data-fk'),lb?lb.textContent:'',ic?ic.innerHTML:'',null,function(){ el.click(); },'action'); });
  function paintFav(){ var ks=favKeys(), byK={}; FAV.forEach(function(x){ byK[x.k]=x; }); L1.replaceChildren();
    ks.forEach(function(k){ var x=byK[k]; if(!x) return; var on=null; try{ on=x.get?!!x.get():null; }catch(e){}
      L1.append(tile(x.ic,typeof x.lab==='function'?x.lab():x.lab,on,function(){ x.run(); if(x.kind==='layer'){ setTimeout(paintFav,150); setTimeout(paintFav,900); } },x.kind!=='layer'?'mcfa':'')); });
    if(!L1.children.length) L1.append(h('button',{type:'button',class:'mctile mcfadd',onclick:function(){ favEdit(FAV); }},h('span',{class:'mcti',text:'＋'}),h('b',{text:T('Πρόσθεσε','Add')}))); }
  paintFav();
  mcCounts(pan); pan.addEventListener('click',function(){ setTimeout(function(){ mcCounts(pan); },400); });
  pan.scrollTop=keep; }
var FAVK='alkyon-v4-favs', FAVD=['q:wind','q:wave','q:cur','q:sst','q:depth','t:troll','t:anchor','t:ruler','t:night'];
var FAVMAP={'a:sect':'t:section','l:rainfc':'l:rain','l:cloudfc':'l:cloudsat','l:gchl':'l:chl','l:ganom':'q:sst'}; /* m-layers-menu: παλιά κλειδιά → νέα πλακίδια */
function favKeys(){ var v=ls.get(FAVK,null), out=[]; if(!Array.isArray(v)) return FAVD.slice(); v.forEach(function(k){ k=FAVMAP[k]||k; if(out.indexOf(k)<0) out.push(k); }); return out.slice(0,10); } /* map-menu 1.14.216: η Τομή από Ενέργεια έγινε Εργαλείο· κρατά το αγαπημένο */
/* επεξεργασία αγαπημένων: ★ για προσθήκη/αφαίρεση, ↑↓ για σειρά (έως 10) */
function favEdit(ALL){ var sel=favKeys(), sh, box=h('div',{class:'fved'}), byK={}; ALL.forEach(function(x){ byK[x.k]=x; });
  function save(){ ls.set(FAVK,sel); }
  function row(x,inSel,i){ var star=h('button',{type:'button',class:'fvst'+(inSel?' on':''),'aria-label':inSel?T('Αφαίρεση από τα αγαπημένα','Remove from favourites'):T('Προσθήκη στα αγαπημένα','Add to favourites'),text:inSel?'★':'☆',onclick:function(){
      if(inSel) sel.splice(sel.indexOf(x.k),1); else { if(sel.length>=10){ B.toast(T('Έως 10 αγαπημένα. Βγάλε πρώτα ένα.','Up to 10 favourites. Remove one first.')); return; } sel.push(x.k); } save(); draw(); }});
    var r=h('div',{class:'fvr'},h('span',{class:'fvi',html:x.ic||''}),h('b',{text:typeof x.lab==='function'?T('Βάθη','Depths'):x.lab}),inSel?h('span',{class:'fvmv'},h('button',{type:'button','aria-label':T('Πάνω','Up'),text:'↑',disabled:i===0,onclick:function(){ sel.splice(i-1,0,sel.splice(i,1)[0]); save(); draw(); }}),h('button',{type:'button','aria-label':T('Κάτω','Down'),text:'↓',disabled:i===sel.length-1,onclick:function(){ sel.splice(i+1,0,sel.splice(i,1)[0]); save(); draw(); }})):null,star);
    return r; }
  function draw(){ box.replaceChildren(); sel=sel.filter(function(k){ return byK[k]; });
    box.append(h('h3',{class:'h3',text:T('Αγαπημένα','Favourites')+' ('+sel.length+'/10)'}));
    sel.forEach(function(k,i){ box.append(row(byK[k],true,i)); });
    [['layer',T('Στρώματα','Layers')],['tool',T('Εργαλεία','Tools')],['action',T('Ενέργειες','Actions')]].forEach(function(g){ var rest=ALL.filter(function(x){ return x.kind===g[0]&&sel.indexOf(x.k)<0; }); if(!rest.length) return;
      box.append(h('h3',{class:'h3',text:g[1]})); rest.forEach(function(x){ box.append(row(x,false,-1)); }); });
    box.append(h('button',{type:'button',class:'btn full',text:T('Αρχικά αγαπημένα','Reset to default'),onclick:function(){ sel=FAVD.slice(); save(); draw(); }})); }
  draw(); sh=B.sheet({title:T('Αγαπημένα στο μενού','Menu favourites'),body:box,stack:true,onclose:function(){ setTimeout(function(){ if(mcDr) mcDrFill(); else mcOpen(); },80); }}); }
/* 1.8.2: κρατάμε το κουμπί: όταν ξαναμπαίνεις στον χάρτη, η στήλη (seabar) φτιάχνεται από την αρχή και το κουμπί έμενε στην παλιά (χανόταν το NU/CU/HU) */
var oBtn=null;
function placeOrient(){ var o=document.getElementById('bOrient')||oBtn, sb=root&&root.querySelector('.seabar'); if(o) oBtn=o; if(o&&sb&&o.parentNode!==sb) sb.append(o); }
function moreSheet(){ var sh, rb=document.getElementById('bRuler'), ab=document.querySelector('.attrbtn'), ron=rb&&rb.getAttribute('aria-pressed')==='true';
  var it=function(ic,t,s,fn){ return h('button',{class:'li',type:'button',onclick:function(){ sh.close(); setTimeout(fn,120); }},h('span',{class:'ic',html:ic}),h('span',{class:'tx'},h('b',{text:t}),s?h('small',{text:s}):null),B.icon('chev')); };
  var RU='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="8" width="20" height="8" rx="1.5" transform="rotate(-35 12 12)"/><path d="M8 9l1.5 2M11 7l1.5 2M14 5l1.5 2" transform="rotate(0)"/></svg>';
  sh=B.sheet({title:T('Περισσότερα','More'),body:h('div',{class:'list'},
    rb?it(RU,ron?T('Κλείσιμο χάρακα','Close the ruler'):T('Χάρακας','Ruler'),T('Απόσταση και πορεία ανάμεσα σε σημεία','Distance and bearing between points'),function(){ rb.click(); }):null,
    it(B.iconSvg('bell'),T('Ειδοποιήσεις','Notifications'),unread>0?unread+T(' αδιάβαστες',' unread'):T('Καλές μέρες, πίεση, καιρός στην έξοδο','Good days, pressure, trip weather'),function(){ location.hash='#inbox'; }),
    ab?it('<span style="font:800 18px var(--font)">ⓘ</span>',T('Πηγές χάρτη','Map sources'),T('Από πού έρχονται ο χάρτης, τα βάθη και ο καιρός','Where the map, depths and weather come from'),function(){ ab.click(); }):null)}); }
/* map-credits (1.14.194): οι αποδόσεις των στρωμάτων που φαίνονται τώρα, σε μία σύντομη γραμμή (χωρίς HTML) */
var credT=0;
function credPaint(){ var b=box&&box.querySelector('.mapcred'); if(!b||!map) return; var A=(map.attributionControl&&map.attributionControl._attributions)||{}, seen={}, out=[];
  Object.keys(A).forEach(function(k){ if(!A[k]) return; var t=String(k).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim(); if(t&&t!=='Open-Meteo'&&!seen[t]){ seen[t]=1; out.push(t); } });
  b.textContent=out.length?out.join(' · '):''; b.hidden=!out.length; }
function mount(el){
  root=el; document.body.classList.add('mapon'); cfg=Object.assign({base:'sat',sea:true,spots:true,fish:true,zones:true,mpa:false,dams:B.prof()==='lake',wind:false,seast:false},ls.get('alkyon-v4-map',{})); if(cfg.lost===undefined) cfg.lost=!!cfg.fish&&cfg.miss!==false; /* 1.14.59: «Χαμένα» ανεξάρτητα από τα «Ψάρια» */
  /* resume-view (1.14.180, Dinos 7/12 07:33): νέο ξεκίνημα μετά από > 30′ → ο Χάρτης ανοίγει χωρίς καιρό (άνεμος/κύμα/βροχή/σύννεφα/ρεύματα)· μία φορά ανά άνοιγμα της εφαρμογής */
  if(B.freshStart&&!B._wxFresh){ B._wxFresh=true; ['wind','seast','rain','rainfc','cloudsat','cloudfc','cur'].forEach(function(k){ cfg[k]=false; }); saveCfg(); }
  if(!box){ lmEl=h('div',{class:'lmap',id:'lmap'}); box=h('div',{class:'mapbox',id:'v4map'},lmEl,
    /* wx-proxy-app (1.14.190, Κ5.1): αναφορά πηγής δίπλα στα δεδομένα καιρού του χάρτη (όρος CC BY 4.0 του Open-Meteo) */
    h('div',{class:'omcred'},h('a',{class:'omlink',href:'https://open-meteo.com/',target:'_blank',rel:'noopener',text:'Weather data by Open-Meteo.com',onclick:function(e){ if(window.AKN&&window.AKN.openExternal){ e.preventDefault(); try{ window.AKN.openExternal('https://open-meteo.com/'); }catch(x){} } }}),
      /* map-credits (1.14.194, Dinos 7/12 19:09 «Όλα»): και οι πηγές του χάρτη που φαίνεται (© OpenStreetMap / Esri, OpenSeaMap, EMODnet…), ορατές· πάτημα → «Πηγές χάρτη» */
      h('button',{type:'button',class:'mapcred','aria-label':T('Πηγές χάρτη','Map sources'),onclick:function(){ var ab=document.querySelector('.attrbtn'); if(ab) ab.click(); }}))); }
  if(!mbtns){ mbtns=h('div',{class:'mapbtns'}); hookBtns(); }
  var bar=h('div',{class:'mapbar'},
    h('button',{class:'iconbtn',type:'button','aria-label':T('Στρώματα','Layers'),html:B.iconSvg('map'),onclick:layersSheet}),
    (gpsBtn=h('button',{class:'iconbtn gpsb',type:'button','aria-label':T('Η θέση μου','My position'),html:B.iconSvg('gps'),onclick:function(){ var sf=B.troll&&B.troll.sim&&B.troll.sim.on()&&B.troll.sim.fix(); if(sf){ B.troll.sim.follow(); try{ map.setView([sf.lat,sf.lon],Math.max(map.getZoom(),14)); }catch(e){} return; } followPause=0; if(geoPerm==='denied'||geoErr===1||geoErr===2||!navigator.geolocation){ askLoc(); return; } setFollow(true); locate(true); }})),
    h('button',{class:'iconbtn gearbtn',hidden:!gearAtSea(),type:'button','aria-label':T('Εργαλεία: παραγάδι, δίχτυ, ζεμπίλι','Gear: longline, net, pot'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18M7 4v16M12 4v16M17 4v16"/></svg>',onclick:function(){ if(B.gearPanel) B.gearPanel(); }}),
    mbtns,
    /* v31z531: ειδοποιήσεις και από τον χάρτη (κόκκινος αριθμός = αδιάβαστες) */
    (mapBell=h('a',{class:'iconbtn bellb',href:'#inbox','aria-label':T('Ειδοποιήσεις','Notifications'),html:B.iconSvg('bell')})),
    /* 1.6.1: τα σπάνια κουμπιά (χάρακας, ειδοποιήσεις, πηγές χάρτη) σε ένα «⋯» */
    (moreBtn=h('button',{class:'iconbtn morebtn',type:'button','aria-label':T('Περισσότερα','More'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',onclick:moreSheet})));
  setFollow(follow);
  if(B.inboxUnread) B.inboxUnread().then(function(n){ unread=n; [mapBell,moreBtn].forEach(function(x){ var o=x.querySelector('.bdg'); if(o) o.remove(); if(n>0) x.append(h('i',{class:'bdg',text:n>9?'9+':String(n)})); }); if(mapBell){ mapBell.classList.toggle('has',n>0); mapBell.setAttribute('aria-label',n>0?T('Ειδοποιήσεις, ','Notifications, ')+n+(n===1?T(' αδιάβαστη',' unread'):T(' αδιάβαστες',' unread')):T('Ειδοποιήσεις','Notifications')); /* m-maprail 1Α */ if(B.colPos) try{ B.colPos(); }catch(e){} } /* 1.9.39: και στον καθαρό χάρτη, όταν υπάρχουν αδιάβαστες */ });
  /* γρήγορα στρώματα: άνεμος, κύμα, ρεύματα, βάθη (τα υπόλοιπα στο μενού «Στρώματα») */
  var qc=h('div',{class:'mchips',role:'group','aria-label':T('Γρήγορα στρώματα','Quick layers')});
  function qchip(ic,lab,get,set){ var b=h('button',{type:'button',class:'mchip',onclick:function(){ set(!get()); setTimeout(qpaint,80); setTimeout(qpaint,900); }},h('span',{html:LIC[ic]}),h('b',{text:lab})); b._g=get; qc.append(b); }
  function qpaint(){ [].forEach.call(qc.children,function(b){ var on=false; try{ on=!!b._g(); }catch(e){} b.setAttribute('aria-pressed',String(on)); if(b._lab){ var t=b.querySelector('b'); if(t) t.textContent=b._lab(); } }); }
  if(!window._qpL){ window._qpL=1; ['alkyon-wxchange','alkyon-windstop'].forEach(function(ev){ window.addEventListener(ev,function(){ setTimeout(function(){ if(window._qpaint) window._qpaint(); },120); }); }); }
  window._qpaint=qpaint;
  /* v31z521: σαν το Windy, ένα χρωματιστό στρώμα τη φορά: Άνεμος ή Κύμα */
  /* v31z524: άνεμος και κύμα μαζί· χρώμα = κύμα (αν είναι ανοιχτό) αλλιώς άνεμος, σωματίδια = άνεμος, τιμές πάνω στον χάρτη */
  qchip('wind',T('Άνεμος','Wind'),windOn,setWind); qchip('wave',T('Κύμα','Waves'),seaOn,setSeaSt);
  qchip('cur',T('Ρεύματα','Currents'),function(){ return !!cfg.cur; },function(v){ cfg.cur=v; saveCfg(); currents(true); });
  qchip('sst',T('Νερό','Water'),function(){ return !!(B.sst&&B.sst.on()); },function(v){ if(B.sst) B.sst.set(v); });
  /* βάθη: κάθε πάτημα αλλάζει πυκνότητα γραμμών: Στάνταρ → 5 m → 10 m → 20 m → κλειστά (χρώματα από το μενού Στρωμάτων) */
  var DSEQ=['off','std','5','10','20'];
  function dcur(){ var m=dmode(); if(m===0) return 'off'; if(m===1) return 'col'; return String((window.AlkyonDense&&AlkyonDense.mode())||ls.get('alkyon-dl','std')); }
  var dchip=h('button',{type:'button',class:'mchip',onclick:function(){ var c=dcur(), i=DSEQ.indexOf(c), nx=DSEQ[(i<0?0:i+1)%DSEQ.length]; if(nx==='off') setDepth(0); else { ls.set('alkyon-dl',nx); setDepth(2,nx); }
      /* 1.12.24: κάθε πάτημα λέει τι διάλεξες (πριν δεν φαινόταν η αλλαγή 5 / 10 / 20 m) */
      B.toast(nx==='off'?T('Βάθη: κλειστά','Depths: off'):nx==='std'?T('Βάθη: κύριες ισοβαθείς (50, 100, 200 m…)','Depths: main contours (50, 100, 200 m…)'):(T('Γραμμές βάθους κάθε ','Depth lines every ')+nx+' m'+(map&&map.getZoom()<11?T(' · ζούμαρε πιο κοντά για να φανούν',' · zoom in closer to see them'):'')));
      setTimeout(qpaint,80); setTimeout(qpaint,900); }},h('span',{html:LIC.depth}),h('b',{text:T('Βάθη','Depths')}));
  dchip._g=function(){ return dmode()>0; }; dchip._lab=function(){ var c=dcur(); return c==='off'?T('Βάθη','Depths'):c==='col'?T('Χρώματα','Colours'):c==='std'?T('Βάθη','Depths'):c+' m'; }; qc.append(dchip);
  B.qpaint=qpaint; setTimeout(qpaint,400); setTimeout(qpaint,2500);
  heatPill=h('button',{class:'heatpill',type:'button',hidden:!cfg.heat,onclick:heatSheet},h('span',{class:'hpd'}),h('span',{class:'tx'},h('b',{text:''}),h('small',{text:''})));
  var trip=h('button',{class:'tripbtn',type:'button',onclick:function(){ B.tripStart(); }},h('span',{class:'tbic',html:B.profBadge?B.profBadge(B.prof()):'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15h18l-2.5 4.5h-13z"/><path d="M12 3v12"/><path d="M12 4l6 9h-6"/></svg>'}),h('span',{text:B.prof()==='boat'||(B.fishSide&&B.fishSide()==='boat')?T('Έναρξη εξόδου','Start a trip'):T('Ξεκινάω ψάρεμα','Start fishing')}));
  var seab=h('div',{class:'seabar'},h('button',{class:'mobbtn',type:'button','aria-label':'MOB',text:'MOB'}),B.voice&&B.voice.ok?h('button',{class:'iconbtn micmap',type:'button','aria-label':T('Φωνητική καταγραφή ψαριού','Voice catch log'),html:B.voice.MIC,onclick:function(){ B.voice.log(); }}):null,B.trollBtn?B.trollBtn():null,h('button',{class:'iconbtn ancbtn',type:'button','aria-label':T('Συναγερμός άγκυρας','Anchor alarm'),text:'⚓',onclick:function(){ if(B.anchor()) B.ask(T('Να σταματήσει ο συναγερμός άγκυρας;','Turn off the anchor alarm?'),T('Σταμάτημα','Turn off')).then(function(y){ if(y) B.anchorOff(); }); else B.anchorOn(); }}));
  if(B.mobTap) B.mobTap(seab.querySelector('.mobbtn'),function(){ B.mob(); });
  var cross=h('div',{class:'cross','aria-hidden':'true'});
  /* map-pin (Dinos 2/12/2026): η ετικέτα «Εδώ ›» κάτω από τον σταυρό ΦΕΥΓΕΙ (έκλεβε το διπλό πάτημα/ζουμ και τα πατήματα σε ζώνες στο κέντρο).
     Το «Σε αυτό το σημείο» ανοίγει με παρατεταμένο πάτημα, με σημάδι που σέρνεται (pointMenu). crossBtn μένει null. */
  /* κατά την έξοδο: πράσινο ψάρι = έπιασα (φόρμα), κόκκινο = τσίμπησε και χάθηκε (καταγράφεται αμέσως). Κράτα πατημένο = διαγραφή του τελευταίου. */
  var FB='<path d="M3 12C8 4.5 17 4 22 12c-5 8-14 7.5-19 0z"/><path d="M22 12l7-6.5v13z"/>';
  var bCatch=h('button',{class:'fb fbc',type:'button','aria-label':T('Έπιασα ψάρι (κράτα για περισσότερα)','Caught a fish (hold for more)'),html:'<svg viewBox="0 0 32 24" aria-hidden="true" fill="currentColor">'+FB+'</svg><b>0</b>'});
  var bMiss=h('button',{class:'fb fbm',type:'button','aria-label':T('Τσίμπησε αλλά χάθηκε (κράτα για διαγραφή του τελευταίου)','Bite but lost (hold to delete the last one)'),html:'<svg viewBox="0 0 32 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+FB+'<path d="M5 22L27 2" stroke-width="2.6" stroke-linecap="round"/></svg><b>0</b>'});
  /* 1.14.77: το πράσινο «ψάρι» σέρνεται όπου βολεύει (πάτημα και σύρσιμο)· η θέση θυμάται. Πάτημα = φόρμα, κράτημα ακίνητο = κουμπιά, σύρσιμο = μετακίνηση. */
  /* m-maprail 1Β: το ψάρι δεν σέρνεται πια ελεύθερα (η στήλη το ακολουθούσε και το MOB χανόταν). Κουμπώνει ΜΟΝΟ δεξιά (προεπιλογή) ή αριστερά, πάντα στην κάτω άκρη, ποτέ μέσα στη στήλη.
     Παλιά αποθηκευμένη θέση {r,b} διορθώνεται μία φορά: αριστερό μισό → «αριστερά», αλλιώς προεπιλογή. */
  function fishSide(){ var p=B.ls.get('alkyon-v4-fishpos',null); if(p&&typeof p.r==='number'){ var w=fishb&&fishb.offsetWidth||64, l=(p.r+w/2)>window.innerWidth/2; if(l) B.ls.set('alkyon-v4-fishpos',{s:'l'}); else { try{ localStorage.removeItem('alkyon-v4-fishpos'); }catch(e){} } return l?'l':'r'; } return p&&p.s==='l'?'l':'r'; }
  function fishPos(){ if(!fishb) return; fishb.style.right=''; fishb.style.bottom=''; fishb.classList.toggle('fleft',fishSide()==='l'); fishAvoid(); if(B.colPos) try{ B.colPos(); }catch(e){} }
  B.fishBtnSide=function(v){ if(v==='l') B.ls.set('alkyon-v4-fishpos',{s:'l'}); else if(v==='r'){ try{ localStorage.removeItem('alkyon-v4-fishpos'); }catch(e){} } fishPos(); return fishSide(); };
  B.mapBtnReset=function(){ try{ localStorage.removeItem('alkyon-v4-fishpos'); }catch(e){} fishPos(); };
  /* quicklog (κριτική §7): ένα συρμένο 🐟 δεν μένει κάτω από το #ndMapDock ή το .bsPill· ανεβαίνει πάνω τους (η αποθηκευμένη θέση δεν αλλάζει) */
  function fishAvoid(){ if(!fishb) return; try{ fishb.style.bottom=''; var fr=fishb.getBoundingClientRect(); if(!fr.height) return; var ob=[].slice.call(document.querySelectorAll('#ndMapDock,.bsPill')).filter(function(x){ return !x.hidden&&getComputedStyle(x).display!=='none'; }).map(function(x){ return x.getBoundingClientRect(); }).filter(function(q){ return q.height&&q.left<fr.right&&q.right>fr.left&&q.top<fr.bottom&&q.bottom>fr.top; });
    if(!ob.length) return; var top=Math.min.apply(null,ob.map(function(q){ return q.top; })); fishb.style.bottom=Math.min(window.innerHeight-fr.height-8,Math.round(window.innerHeight-top+8))+'px'; }catch(e){} }
  if(!B._fishAv){ B._fishAv=1; setInterval(function(){ if(fishb&&fishb.isConnected&&document.body.classList.contains('maptrip')) fishAvoid(); },2000); } /* ένα χρονόμετρο, όσες φορές κι αν ανοίξει ο Χάρτης */
  function hold(btn,miss){ var t=null, held=false, hx=0, hy=0, drag=null; btn.addEventListener('pointerdown',function(e){ held=false; drag=null; hx=e.clientX; hy=e.clientY; clearTimeout(t); t=setTimeout(function(){ held=true; try{ navigator.vibrate&&navigator.vibrate(25); }catch(e){} if(!miss) fishMenu(); else B.quickUndo(miss); },550); }); /* quicklog §8: κράτημα στο πράσινο = κουμπιά (μέσα και «Διαγραφή του τελευταίου», με επιβεβαίωση)· όχι διαγραφή κατευθείαν */
    /* 1.14.76: το παρατεταμένο πάτημα χανόταν όταν το δάχτυλο κουνιόταν λίγο (το κινητό το έπαιρνε για σύρσιμο και ακύρωνε το πάτημα). Τώρα ακυρώνεται μόνο αν το δάχτυλο φύγει πάνω από 22 px. */
    ['pointerup','pointercancel'].forEach(function(ev){ btn.addEventListener(ev,function(){ clearTimeout(t); }); }); btn.addEventListener('pointermove',function(e){ /* m-maprail 1Β: το σύρσιμο δεν μετακινεί πια το κουμπί· απλώς ακυρώνει το κράτημα και το πάτημα (μετακίνηση: κράτημα → «Μετακίνηση αριστερά / δεξιά») */ if(!drag&&Math.hypot(e.clientX-hx,e.clientY-hy)>22&&e.buttons!==0){ clearTimeout(t); drag=1; held=true; setTimeout(function(){ held=false; drag=null; },350); } });
    btn.addEventListener('contextmenu',function(e){ e.preventDefault(); });
    btn.addEventListener('click',function(){ if(held){ held=false; return; } if(miss) B.quickRec(true); else if(B.troll&&B.troll.on&&B.troll.on()) catchNow(); else if(B.quickFish) B.quickFish(); else B.biteForm(); }); } /* quicklog 2α: «Ποιο ψάρι;» */
  /* 1.8.7: σε συρτή, ένα πάτημα = το ψάρι γράφεται αμέσως εκεί που είναι το δόλωμα (λεπτομέρειες μετά) */
  function catchNow(){ B.quickRec(false,null,null,true); var bs=B.store?B.store.raw('bites'):[], last=bs[bs.length-1]; B.toast(T('🐟 Το ψάρι γράφτηκε στη θέση του δολώματος','🐟 Catch logged where the lure is')+(last&&last.troll&&last.troll.lb?' (~'+last.troll.lb+T(' m πίσω)',' m back)'):''),6000); }
  hold(bCatch,false); hold(bMiss,true);
  /* v31z542: λαγοκέφαλος / έφαγε το δόλωμα (δεν μετράει στα ψάρια) */
  var bPest=h('button',{class:'fb fbp',type:'button','aria-label':T('Λαγοκέφαλος ή έφαγε το δόλωμα','Toadfish or bait taken'),onclick:function(){ if(B.pestSheet) B.pestSheet(); }},h('span',{class:'fbpi',text:'🐡'}),h('b',{text:'0'}));
  /* v31z545: μεγάλα κουμπιά (βρεγμένα χέρια, γάντια, κύμα) */
  var bBig=h('button',{class:'fb fbx',type:'button','aria-label':T('Μεγάλα κουμπιά','Big buttons'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',onclick:function(){ if(B.bigTrip) B.bigTrip.open(); }});
  /* 1.8.6: στον καθαρό χάρτη ένα κουμπί «ψάρι»: πάτημα = ψάρι, κράτημα = χαμένο, λαγοκέφαλος, μεγάλα κουμπιά, διαγραφή τελευταίου */
  /* 1.9.9: κράτημα στο «ψάρι» = κουμπιά που ανοίγουν πάνω από το ψάρι (όπως στην πρόταση v2), αντί για φύλλο «Καταγραφή» */
  function fishMenu(){ var c=B.tripCounts?B.tripCounts():{n:0,miss:0,pest:0}; var old=document.querySelector('.fdial'); if(old){ old.remove(); return; }
    var fb=document.querySelector('.fb.fbc'), r=fb?fb.getBoundingClientRect():null;
    var ov=h('div',{class:'fdial',role:'dialog','aria-label':T('Καταγραφή','Log')}), col=h('div',{class:'fdcol'});
    function close(){ ov.classList.remove('on'); setTimeout(function(){ ov.remove(); },160); document.removeEventListener('keydown',key); }
    function key(e){ if(e.key==='Escape') close(); }
    function it(ic,t,n,fn,cls){ col.append(h('button',{type:'button',class:'fdi'+(cls?' '+cls:''),onclick:function(e){ e.stopPropagation(); close(); setTimeout(fn,120); }},h('span',{class:'fdic',html:ic}),h('b',{text:t}),n?h('i',{class:'fdn',text:String(n)}):null)); }
    var MISS='<svg viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">'+FB+'<path d="M5 22L27 2" stroke-width="2.8" stroke-linecap="round"/></svg>', CATCH='<svg viewBox="0 0 32 24" fill="currentColor">'+FB+'</svg>';
    /* m-maprail (έλεγχος ChatGPT P1): το μενού σκεπάζει το κουμπί MOB της στήλης → το MOB υπάρχει και μέσα στο μενού, σταθερό στην κορυφή της οθόνης (όχι μέσα στη λίστα, που σε μικρή οθόνη φτάνει ως πάνω), ένα πάτημα */
    if(document.querySelector('.seabar .mobbtn')&&B.mob){ ov.append(h('button',{type:'button',class:'fdi fdmob','aria-label':T('MOB: άνθρωπος στη θάλασσα','MOB: man overboard'),onclick:function(e){ e.stopPropagation(); close(); B.mob(); }},h('span',{class:'fdic','aria-hidden':'true',text:'MOB'}),h('b',{text:T('Άνθρωπος στη θάλασσα','Man overboard')}))); }
    if(c.n||c.miss) it('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',T('Διαγραφή του τελευταίου','Delete the last one'),0,function(){ B.quickUndo(false); },'undo');
    var sd9=fishSide(); it('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16"/><path d="'+(sd9==='l'?'M14 6l6 6-6 6':'M10 6l-6 6 6 6')+'"/></svg>',sd9==='l'?T('Μετακίνηση δεξιά','Move to the right'):T('Μετακίνηση αριστερά','Move to the left'),0,function(){ B.fishBtnSide(sd9==='l'?'r':'l'); },'mv');
    if(B.voiceCmd&&B.voiceCmd.ok) it('🎤',B.voiceCmd.wanted()?T('Φωνή: ανοιχτή (πες «ψάρι»)','Voice: on (say “fish”)'):T('Πες το: «ψάρι» / «τσίμπησε»','Say it: “fish” / “bite”'),0,function(){ B.voiceCmd.set(!B.voiceCmd.wanted()); B.toast(B.voiceCmd.wanted()?T('🎤 Ακούω: «ψάρι» / «τσίμπησε»','🎤 Listening: “fish” / “bite”'):T('🎤 Κλειστό','🎤 Off'),4000); });
    it('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',T('Μεγάλα κουμπιά','Big buttons'),0,function(){ if(B.bigTrip) B.bigTrip.open(); });
    if(B.seaRep) it('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 10c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 16c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/></svg>',T('Πώς είναι η θάλασσα εδώ','How is the sea here'),0,function(){ B.seaRep.form(fixNow?{lat:fixNow.lat,lon:fixNow.lon,gps:true}:null); }); /* 1.9.17 */
    it('🐡',T('Λαγοκέφαλος / έφαγε το δόλωμα','Toadfish / bait taken'),c.pest,function(){ if(B.pestSheet) B.pestSheet(); });
    /* tackle-loss (1.14.150): «Έχασα εξοπλισμό» χωρίς ψάρι (κόλλημα στον βυθό, κόψιμο) — μόνο σε έξοδο· κρατιέται στην έξοδο, όχι ως ψάρι */
    if(B.tkLossSheet&&B.trip&&B.trip.active&&B.trip.active()){ var nl=B.trip.loss?B.trip.loss.list().length:0; it('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9a4 4 0 1 1-4-4"/><circle cx="12" cy="3" r="1.2"/><path d="M15 15l6 6M21 15l-6 6"/></svg>',T('Έχασα εξοπλισμό','Lost tackle'),nl,function(){ B.tkLossSheet(); },'tkl'); }
    it(MISS,T('Χάθηκε','Lost'),c.miss,function(){ B.quickRec(true); },'miss');
    it(CATCH,T('Έπιασα ψάρι','Caught a fish'),c.n,function(){ if(B.troll&&B.troll.on&&B.troll.on()) catchNow(); else if(B.quickFish) B.quickFish(); else B.biteForm(); },'catch');
    ov.append(col); ov.addEventListener('click',close); document.addEventListener('keydown',key);
    if(r){ var up=r.top>window.innerHeight*0.5, lf=r.left+r.width/2<window.innerWidth/2; /* 1.14.77: το κουμπί μπορεί να είναι οπουδήποτε· τα κουμπιά ανοίγουν προς την πλευρά που έχει χώρο */
      if(up){ col.style.bottom=Math.max(90,window.innerHeight-r.top+12)+'px'; } else { col.style.bottom='auto'; col.style.top=(r.bottom+12)+'px'; col.style.flexDirection='column-reverse'; }
      if(lf){ col.style.right='auto'; col.style.left=Math.max(12,r.left)+'px'; col.style.alignItems='flex-start'; } else col.style.right=Math.max(12,window.innerWidth-r.right)+'px'; }
    document.body.append(ov); requestAnimationFrame(function(){ ov.classList.add('on'); }); }
  fishb=h('div',{class:'fishbtns'},bPest,bMiss,bCatch,bBig); fishCounts(); setTimeout(function(){ fishPos(); },0); window.addEventListener('resize',function(){ if(fishb&&fishb.isConnected) fishPos(); });
  el.replaceChildren(box,cross,bar,qc,heatPill,trip,seab,dtBarEl(),fishb,mwBox()); crossShow(); placeOrient(); setTimeout(placeOrient,1500); cleanSetup(el,qc,seab,bar);
  if(B.smartChip){ var rc=h('div',{class:'rtwrap'}); B.smartChip().forEach(function(n){ rc.append(n); }); el.append(rc); }
  if(map){ setTimeout(function(){ if(!map) return; map.invalidateSize(); drawData(); damDrawAll(); applyPend(); drawDirect(); pickUI(); drawFcp(); fcpCenter(); fcpWant('mount'); },30); locate(false); return; }
  leaflet().then(function(){
    if(!root||map) return;
    var p=B.lastPos(), v=ls.get('alkyon-v4-mapview',null);
    /* 1.14.115: το iOS δεν στέλνει contextmenu στο παρατεταμένο πάτημα· ο tapHold του Leaflet 1.9 ανοίγει μόνο αν το userAgent λέει «Safari», που δεν το λέει
       το WKWebView της εφαρμογής ούτε η PWA. Μόνο σε iPhone/iPad, αλλιώς στο Android θα άνοιγε δύο φορές (εκεί έρχεται και το εγγενές contextmenu). */
    var iosT=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    map=L.map(lmEl,{zoomControl:false,attributionControl:true,tapHold:iosT,tapTolerance:15}).setView(v?[v.lat,v.lon]:(p?[p.lat,p.lon]:[35.0,33.2]),v?v.z:(p?12:9)); ptHook(map); map.on('layeradd layerremove',function(){ clearTimeout(credT); credT=setTimeout(credPaint,120); }); setTimeout(credPaint,300);
    drawBase(); drawData(); drawOverlays(); applyDepth(); applyPend(); locate(false); drawDirect(); if(cfg.cur) currents(true); drawFcp(); fcpCenter(); fcpWant('mount');
    map.on('moveend zoomend resize',crossSync); setTimeout(crossSync,120); setTimeout(crossSync,900);
    map.on('zoomend',function(){ drawData(); depthFade(); }); map.on('moveend',function(){ cull(); if(typeof declutterSoon==='function') declutterSoon(); }); map.on('zoomend moveend',posCheckSoon); map.on('moveend',rainAuto); map.on('moveend',rfcMoved); map.on('moveend',csatMoved); setTimeout(rfcPre,2500); map.on('moveend',function(){ declutterSoon(); if(cfg.zones){ clearTimeout(zwT); zwT=setTimeout(drawWorldZones,400); } if(cfg.cur) currents(false); var c=map.getCenter(); ls.set('alkyon-v4-mapview',{lat:+c.lat.toFixed(5),lon:+c.lng.toFixed(5),z:map.getZoom()}); });
    map.on('click',function(){ if(pinSh) pinClose(); });
    /* map-pin: μία φορά, για όσους δεν ξέρουν το παρατεταμένο πάτημα (όχι στα αυτόματα tests, όχι σε έξοδο) */
    setTimeout(function(){ try{ if(ls.get('alkyon-pin-hint',false)||ls.get('alkyon-v4-mapui-test',false)||!localStorage.getItem('alkyon-onboard')||document.body.classList.contains('ontrip')||document.querySelector('.sheet.on')||!/^#map|^$/.test(location.hash||'')) return; ls.set('alkyon-pin-hint',true); /* newcatch-a: όχι πάνω από ανοιχτή φόρμα */ B.toast(T('Συμβουλή: κράτα πατημένο στον χάρτη για σημάδι. Σύρε το σημάδι για να το βάλεις ακριβώς στο σημείο.','Tip: press and hold on the map for a marker. Drag the marker to place it exactly.'),6000); }catch(e){} },5000); /* map-pin: πάτημα αλλού στον χάρτη κλείνει το σημάδι */
    map.on('contextmenu',function(e){ try{ e.originalEvent&&e.originalEvent.preventDefault(); }catch(x){} pointMenu(e.latlng); holdStart(); });
    /* pin-hold (Dinos 2/12 21:00, Android): «κράτα και σύρε» χωρίς να σηκώσεις το δάχτυλο: μετά το παρατεταμένο πάτημα το δάχτυλο σέρνει το ΣΗΜΑΔΙ, όχι τον χάρτη
       (πριν, η κίνηση πήγαινε στον χάρτη και έμοιαζε σαν να κινούνται μαζί). Το σημάδι ακολουθεί την κίνηση του δαχτύλου (η μύτη μένει ορατή). */
    var fing=0, fx=0, fy=0, hold=null;
    function holdStart(){ if(!fing||!tapMk) return; hold={x:fx,y:fy}; try{ map.dragging.disable(); }catch(x){} }
    function holdEnd(){ if(!hold) return; var moved=hold.mv; hold=null; try{ map.dragging.enable(); }catch(x){} pinDragEnd(moved); }
    lmEl.addEventListener('touchstart',function(e){ fing=e.touches.length; if(e.touches[0]){ fx=e.touches[0].clientX; fy=e.touches[0].clientY; } if(fing>1) holdEnd(); },{passive:true});
    lmEl.addEventListener('touchmove',function(e){ var t=e.touches[0]; if(!t) return; if(hold&&tapMk&&e.touches.length===1){ e.preventDefault(); e.stopPropagation();
        var dx=t.clientX-hold.x, dy=t.clientY-hold.y; hold.x=t.clientX; hold.y=t.clientY; if(!hold.mv&&Math.abs(dx)+Math.abs(dy)<1) return; hold.mv=true; pinMove(dx,dy); }
      fx=t.clientX; fy=t.clientY; },{passive:false,capture:true});
    ['touchend','touchcancel'].forEach(function(k){ lmEl.addEventListener(k,function(e){ fing=e.touches.length; if(!fing) holdEnd(); },{passive:true}); });
    try{ tapZoom(map,lmEl); }catch(e){}
    try{ new MutationObserver(function(){ var n=document.documentElement.classList.contains('night'); if(n!==!!drawBase.night) drawBase(); }).observe(document.documentElement,{attributes:true,attributeFilter:['class']}); }catch(e){}
    try{ drawSos(); window.addEventListener('alkyon-sos',drawSos); if(B.sosNear) B.sosNear.poll(); }catch(e){}
    map.on('dragstart',function(){ setFollow(false); fTouch=Date.now(); }); map.on('zoomstart',function(){ fTouch=Date.now(); }); map.on('popupopen',function(){ followPause=Date.now()+20000; });
    map.on('popupopen',function(e){ var c=e.popup.getContent(); if(c&&c.classList&&c.classList.contains('portpop')&&!c.querySelector('.pgo')){ var ll=e.popup.getLatLng(), nm=(c.querySelector('b')||{}).textContent||''; var r=c.querySelector('.pbtns')||c; var g=h('button',{class:'pb pgo',type:'button',text:T('Πήγαινε εκεί','Go there'),onclick:function(){ map.closePopup(); B.goTo(ll.lat,ll.lng,nm); }}); r.insertBefore(g,r.firstChild); e.popup.update(); } });
    setTimeout(function(){ map.invalidateSize(); pickUI(); },60);
    classicMods();
  }).catch(function(){ box.replaceChildren(h('div',{class:'card empty',style:{margin:'80px 16px'}},h('h3',{text:T('Ο χάρτης δεν φορτώθηκε','The map did not load')}),h('p',{text:T('Έλεγξε τη σύνδεση.','Check your connection.')}))); });
}
/* ο χάρτης δεν καταστρέφεται: μένει έτοιμος με τα στρώματά του για την επόμενη φορά· σταματά μόνο το GPS της σελίδας */
function unmount(){ if(pk){ pk.nav=false; pickEnd(false); } replayStop(); gShow=null; revOnClear=null; document.body.classList.remove('mapon'); if(watch!=null){ try{ navigator.geolocation.clearWatch(watch); }catch(e){} watch=null; } document.body.classList.remove('maptrip'); root=null; }
/* μετάβαση στον χάρτη σε ένα σημείο (ψάρι, σημείο από φίλο) ή με μια διαδρομή εξόδου */
var pend=null, gRev=null;
/* ---------- επανάληψη εξόδου: η διαδρομή «παίζει» και τα ψάρια εμφανίζονται τη στιγμή που πιάστηκαν ---------- */
var rp=null;
function replayStop(){ if(!rp) return; clearInterval(rp.iv); if(rp.g&&map) map.removeLayer(rp.g); if(rp.bar) rp.bar.remove(); document.body.classList.remove('replaying'); rp=null; }
function bmsOf(b){ if(!b.date||!b.time) return null; var p=b.date.split('-').map(Number), q=b.time.split(':').map(Number); return new Date(p[0],p[1]-1,p[2],q[0],q[1]).getTime(); }
/* replay-time: κόμβοι (ώρα σε ms → μέτρα από την αρχή) από τις ώρες της διαδρομής· null αν η έξοδος δεν τις έχει (παλιές, ρολόι, εισαγωγές) */
function rpKnots(t,seg,t0,t1){ var TT=t&&t.trackT, W=(t&&t.trackW)||{}; if(!(t0>0&&t1>t0)||!Array.isArray(TT)||TT.length!==seg.length) return null; var K=[];
  for(var i=0;i<TT.length;i++){ var a=+TT[i]; if(!isFinite(a)||(K.length&&t0+a*1000<K[K.length-1][0])) return null; K.push([t0+a*1000,seg[i]]); var w=+W[i]; if(isFinite(w)&&w>a) K.push([t0+w*1000,seg[i]]); }
  return K; }
function rpDist(K,ms){ if(ms<=K[0][0]) return K[0][1]; for(var i=1;i<K.length;i++){ if(ms<=K[i][0]){ var a=K[i-1], b=K[i], k=b[0]>a[0]?(ms-a[0])/(b[0]-a[0]):1; return a[1]+(b[1]-a[1])*k; } } return K[K.length-1][1]; }
function rpFrac(K,d,t0,t1){ for(var i=0;i<K.length;i++){ if(K[i][1]>=d-1e-6) return Math.max(0,Math.min(1,(K[i][0]-t0)/(t1-t0))); } return 1; }
B.rpTools={knots:rpKnots,dist:rpDist,frac:rpFrac};
function replay(t){ replayStop(); if(!map||!t||!t.track||t.track.length<2) return;
  var pts=t.track.map(function(p){ return L.latLng(p[0],p[1]); }), t0=t.startMs||null, t1=t.endMs||null, seg=[0], tot=0;
  for(var i=1;i<pts.length;i++){ tot+=pts[i-1].distanceTo(pts[i]); seg.push(tot); }
  /* replay-time (1.14.143, Dinos 6/12): βάρκα και ψάρια στον ΙΔΙΟ άξονα χρόνου. Πριν η βάρκα πήγαινε με την απόσταση και τα ψάρια με την ώρα,
     κι έτσι μετά από μια μεγάλη στάση ένα ψάρι εμφανιζόταν μακριά από τη βάρκα. Τώρα: η ώρα κάθε σημείου της διαδρομής (trackT, + trackW για τις στάσεις)
     δίνει κόμβους (ώρα → μέτρα)· η θέση της βάρκας βγαίνει με παρεμβολή στον χρόνο. Παλιές έξοδοι χωρίς ώρες: κάθε ψάρι εμφανίζεται όταν η βάρκα
     φτάσει στο κοντινότερο σημείο της διαδρομής (πάλι μαζί με τη βάρκα). */
  var K=rpKnots(t,seg,t0,t1);
  var fish=S().raw('bites').filter(function(b){ if(b.deleted||typeof b.lat!=='number') return false; if(t.sid&&b.trip===t.sid||b.trip&&b.trip===t.id) return true; var m=bmsOf(b); return t0&&t1&&m!=null&&m>=t0-60000&&m<=t1+60000; })
    .map(function(b){ var m=bmsOf(b); return {b:b,f:K&&m!=null?Math.max(0,Math.min(1,(m-t0)/(t1-t0))):null}; });
  /* ψάρια χωρίς ώρα (ή έξοδος χωρίς ώρες διαδρομής): όταν η βάρκα περνά από το πιο κοντινό σημείο της διαδρομής */
  fish.forEach(function(x){ if(x.f!=null) return; var bi=0, bd=1e12, ll=L.latLng(x.b.lat,x.b.lon); pts.forEach(function(p,i){ var d=p.distanceTo(ll); if(d<bd){ bd=d; bi=i; } }); x.f=K?rpFrac(K,seg[bi],t0,t1):(tot?seg[bi]/tot:0); });
  var g=L.layerGroup().addTo(map), full=L.polyline(pts,{color:'#ffffff',weight:3,opacity:.35,dashArray:'4 6'}).addTo(g), done=L.polyline([pts[0]],{color:'#ff8a50',weight:5,opacity:.95}).addTo(g);
  var boat=L.marker(pts[0],{icon:icon('rpboat','<i></i>'),interactive:false,zIndexOffset:1000}).addTo(g), fm={};
  map.fitBounds(L.latLngBounds(pts),{padding:[50,50]});
  var sl=h('input',{type:'range',min:'0',max:'1000',value:'0','aria-label':T('Χρόνος εξόδου','Trip time')}), lab=h('b',{class:'rptime'}), cnt=h('span',{class:'rpcnt'}), play=h('button',{class:'iconbtn',type:'button','aria-label':T('Αναπαραγωγή / παύση','Play / pause')});
  function setPlay(on){ play.innerHTML=on?'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>'; }
  function dOf(f){ return K?rpDist(K,t0+(t1-t0)*f):f*tot; }
  function at(d){ var i=1; while(i<seg.length-1&&seg[i]<d) i++; var a=seg[i-1], b=seg[i], k=b>a?(d-a)/(b-a):0, p=L.latLng(pts[i-1].lat+(pts[i].lat-pts[i-1].lat)*k,pts[i-1].lng+(pts[i].lng-pts[i-1].lng)*k);
    var hd=Math.atan2(pts[i].lng-pts[i-1].lng,pts[i].lat-pts[i-1].lat)*180/Math.PI; return {p:p,i:i,hd:hd}; }
  function show(f){ var dd=dOf(f), q=at(dd); boat.setLatLng(q.p); var el=boat.getElement(); if(el) el.style.setProperty('--hd',q.hd+'deg'); done.setLatLngs(pts.slice(0,q.i).concat([q.p]));
    var n=0; fish.forEach(function(x,j){ var vis=x.f<=f+1e-6; if(vis&&!fm[j]){ fm[j]=L.marker([x.b.lat,x.b.lon],{icon:icon(x.b.miss?'fish miss':'fish sym g-'+fishGroup(x.b)+' pop',x.b.miss?'✕':(fishGroup(x.b)==='ceph'?CSVG:FSVG)),title:x.b.species||''}).on('click',function(){ fishSheet([x.b]); }).addTo(g); }
      else if(!vis&&fm[j]){ g.removeLayer(fm[j]); delete fm[j]; } if(vis&&!x.b.miss) n+=Math.max(1,Math.floor(+x.b.cnt)||1); });
    var ms=K?t0+(t1-t0)*f:null; lab.textContent=ms?B.pad(new Date(ms).getHours())+':'+B.pad(new Date(ms).getMinutes()):Math.round(f*100)+'%'; cnt.textContent=n+' '+T(n===1?'ψάρι':'ψάρια',n===1?'catch':'catches')+' · '+B.num(dd/1000,1)+' km'; }
  var running=false, f=0, iv=null, DUR=15000, STEP=60;
  function tick(){ f=Math.min(1,f+STEP/DUR); sl.value=String(Math.round(f*1000)); show(f); if(f>=1){ running=false; clearInterval(iv); iv=null; setPlay(false); } }
  function start(){ if(f>=1) f=0; running=true; setPlay(true); clearInterval(iv); iv=setInterval(tick,STEP); rp.iv=iv; }
  play.addEventListener('click',function(){ if(running){ running=false; clearInterval(iv); iv=null; setPlay(false); } else start(); });
  sl.addEventListener('input',function(){ f=(+sl.value)/1000; show(f); });
  var bar=h('div',{class:'rpbar'},h('div',{class:'rph'},h('span',null,h('b',{text:(t.spot||T('Έξοδος','Trip'))}),h('small',{text:' · '+(t.date||'').split('-').reverse().join('/')})),h('button',{class:'iconbtn sm',type:'button','aria-label':T('Κλείσιμο','Close'),html:B.iconSvg('close'),onclick:function(){ replayStop(); revClear(); }})),
    h('div',{class:'rpc'},play,sl,lab),cnt);
  document.body.append(bar); document.body.classList.add('replaying'); rp={g:g,bar:bar,iv:null}; setPlay(false); show(0); setTimeout(start,700); }
B.replayTrip=function(t){ if(!t||!t.track||t.track.length<2) return; pend={lat:t.track[0][0],lon:t.track[0][1],z:13,tr:t.track,replay:t,back:from()}; if(!/^#map/.test(location.hash||'')) location.hash='#map'; else if(map&&root) applyPend(); };
/* v31z520: η διαδρομή ή το σημείο που άνοιξες από το Ημερολόγιο μένει στον χάρτη με ένα κουμπί «✕» για να φύγει */
var revChip=null;
var revOnClear=null;
var revBack=null;
function revClear(){ if(gRev&&map){ map.removeLayer(gRev); } gRev=null; if(revChip){ revChip.remove(); revChip=null; } var f=revOnClear; revOnClear=null; if(f) f(); }
B.mapRevClear=revClear;
function revShow(lab,trip){ if(revChip) revChip.remove();
  revChip=h('div',{class:'revchip',role:'group'},h('span',{class:'rvt',text:lab}),
    trip?h('button',{type:'button',class:'rvp','aria-label':T('Επανάληψη εξόδου','Replay trip'),text:'▶',onclick:function(){ replay(trip); }}):null,
    h('button',{type:'button',class:'rvx','aria-label':T('Απόκρυψη από τον χάρτη','Hide from the map'),text:'✕',onclick:function(){ var b=revBack; revBack=null; revClear(); if(b&&/^#map/.test(location.hash||'')){ if(B.goBack) B.goBack(b,true); else location.hash=b; } }}));
  document.body.append(revChip); }
/* m-sel (Μ13.26): ώρα που ήρθε μαζί με το σημείο (πρόταση, Πρόγνωση). Μπαίνει μόλις φορτώσουν οι ώρες του Χάρτη, μία φορά· όχι σε έξοδο, όχι ώρα που πέρασε, όχι έξω από την πρόγνωση */
var hmT=0; function hmOff(){ clearInterval(hmT); hmT=0; } function holdMs(ms){ hmOff(); if(ms==null||ms<Date.now()-3600e3) return; var n=0; hmT=setInterval(function(){ var W=B.wxTop, a; if(++n>80||document.body.classList.contains('ontrip')||(n>4&&!/^#map/.test(location.hash||''))) return hmOff();
    try{ if(!W||!W.active()||!W.series()) return; a=W.axis().st; if(!a.length) return; hmOff(); if(a[a.length-1].ms<ms-1800e3) return; W.to(ms); if(B.wxCard&&B.wxCard.sync) B.wxCard.sync(); }catch(e){} },300); }
document.addEventListener('click',function(e){ if(hmT&&e.isTrusted&&e.target.closest&&e.target.closest('.wxtop,.wxcard')) hmOff(); },true); /* διάλεξε ώρα μόνος του */
function applyPend(){ if(!pend||!map) return false; var q=pend; pend=null;
  revClear(); revBack=q.back||null; holdMs(q.ms);
  if(q.replay&&q.tr&&q.tr.length>1){ setTimeout(function(){ replay(q.replay); },300); }
  if(q.tr&&q.tr.length>1){ gRev=L.layerGroup([L.polyline(q.tr.map(function(p){ return [p[0],p[1]]; }),{color:'#ff8a50',weight:5,opacity:.95}),L.circleMarker(q.tr[0],{radius:7,color:'#fff',weight:3,fillColor:'#3ddc97',fillOpacity:1}),L.circleMarker(q.tr[q.tr.length-1],{radius:7,color:'#fff',weight:3,fillColor:'#ff4d4d',fillOpacity:1})]).addTo(map); /* 1.9.5: δεν γυρνά στη θέση σου όσο βλέπεις τη διαδρομή (το κουμπί θέσης την ξανανοίγει) */ try{ setFollow(false); }catch(e){} map.fitBounds(L.latLngBounds(q.tr.map(function(p){ return [p[0],p[1]]; })),{padding:[40,40]}); revShow(q.lab||T('Διαδρομή εξόδου','Trip route'),q.trip||q.replay||null); }
  else { var lab=q.lab||T('Σημείο από το Ημερολόγιο','Point from the logbook');
    /* 1.2.4: τοποθεσίες πρόγνωσης / ευκαιρίες: αν το σημείο είναι στη στεριά (π.χ. το κέντρο μιας πόλης), δείχνει την κοντινότερη θάλασσα (έως 3 km), εκεί που ισχύει η πρόγνωση */
    if(q.sea){ try{ var X=window.AlkyonExposure, sp=X&&X.seaPoint?X.seaPoint(q.lat,q.lon):null; if(sp&&sp.moved){ q.lat=sp.lat; q.lon=sp.lon; lab+=T(' · κοντινότερη θάλασσα',' · nearest sea'); } }catch(e){} }
    map.setView([q.lat,q.lon],q.z||15); gRev=L.layerGroup([L.circleMarker([q.lat,q.lon],{radius:11,color:'#E4572E',weight:3,fillOpacity:.15})]).addTo(map); revShow(lab,null); }
  return true; }
B.spotSheet=function(sp){ spotSheet(sp); };
/* 1.5.3: «Διάλεξε στον χάρτη»: ανοίγει τον κανονικό Χάρτη (με τα σημεία, τα βάθη και τα στρώματά σου)· το σημείο είναι στον σταυρό του κέντρου.
   o: {lat,lon,z, title, saveLabel, back:'#forecast', onPick(lat,lon,name)} */
var pk=null;
/* 1.9.84: ένας σταυρός μόνο, στη μέση του χάρτη που φαίνεται πάνω από την κάρτα· το σημείο που αποθηκεύεται είναι ακριβώς κάτω του */
function pickPt(q){ var mc=map.getContainer(), R=mc.getBoundingClientRect(), bt=q&&q.bar?q.bar.getBoundingClientRect().top:R.bottom, top=R.top+60, bot=Math.min(R.bottom,bt-8);
  var x=R.left+R.width/2, y=bot-top>140?(top+bot)/2:R.top+R.height/2; if(mc.classList.contains('mrot')){ x=R.left+R.width/2; y=R.top+R.height/2; }
  var cp=[x-R.left,y-R.top], ll; try{ ll=mc.classList.contains('mrot')?map.getCenter():map.containerPointToLatLng(cp); }catch(e){ ll=map.getCenter(); }
  var cr=document.querySelector('.cross'); if(cr){ cr.style.left=Math.round(x)+'px'; cr.style.top=Math.round(y)+'px'; } return {ll:ll,cp:cp,c:[R.width/2,R.height/2]}; }
function pickGo(q,la,lo,z){ map.setView([la,lo],z,{animate:false}); var p=pickPt(q); if(Math.abs(p.c[1]-p.cp[1])>2||Math.abs(p.c[0]-p.cp[0])>2) map.panBy([p.c[0]-p.cp[0],p.c[1]-p.cp[1]],{animate:false}); }
function pickEnd(ok){ if(!pk) return; var q=pk; pk=null; var pp=ok&&map?pickPt(q):null; document.body.classList.remove('mappick'); var cr=document.querySelector('.cross'); if(cr){ cr.style.left=''; cr.style.top=''; } setTimeout(crossSync,0); if(q.bar) q.bar.remove(); if(map&&q.mv) map.off('move',q.mv);
  if(q.lay&&map){ map.removeLayer(q.lay); q.lay=null; }
  if(ok&&map&&q.o.line){ var lp=q.pts.slice(); if(!lp.length&&pp) lp=[[+pp.ll.lat.toFixed(5),+pp.ll.lng.toFixed(5)]]; try{ if(q.o.onLine) q.o.onLine(lp); }catch(e){} }
  else if(ok&&map){ var g=q.det&&q.det.open&&q.cb?q.cb.get():null, c=pp?pp.ll:map.getCenter(); var la=g?g.lat:+c.lat.toFixed(5), lo=g?g.lon:+c.lng.toFixed(5); try{ if(q.o.onPick) q.o.onPick(la,lo,q.nm.value.trim()); }catch(e){} }
  if(!ok&&q.o.onCancel){ try{ q.o.onCancel(); }catch(e){} }   /* 1.10.5: π.χ. ξανανοίγει τη φόρμα από όπου ήρθες */
  if(q.o.back&&q.nav!==false) setTimeout(function(){ if(!/^#map/.test(location.hash||'')) return; if(B.goBack) B.goBack(q.o.back,true); else location.hash=q.o.back; },0); }   /* 1.12.13: πίσω στο ιστορικό, όχι νέα σελίδα */
function pickUI(){ if(!pk||pk.bar||!map||!root) return; var q=pk, o=q.o, PC=window.AlkyonCoord;
  var rd=h('b',{class:'mpcoord'}), show=function(){ var c=pickPt(q).ll; rd.textContent=PC&&PC.fmt?PC.fmt(c.lat,c.lng):c.lat.toFixed(5)+', '+c.lng.toFixed(5); };
  q.cb=B.coordBox?B.coordBox(null,null,{noMap:true,onChange:function(la,lo){ if(map) pickGo(q,la,lo,Math.max(map.getZoom(),12)); }}):null;
  q.det=q.cb?h('details',{class:'mpdet'},h('summary',{text:T('Γράψε ή επικόλλησε συντεταγμένες','Type or paste coordinates')}),q.cb.el):null;
  q.nm=h('input',{type:'text',maxlength:'40',placeholder:T('Όνομα (προαιρετικό), π.χ. Ξέρα Λατσιού','Name (optional), e.g. Latchi reef'),autocomplete:'off',enterkeyhint:'done'});
  q.bar=h('div',{class:'mpkbar',role:'dialog','aria-label':o.title||T('Διάλεξε σημείο','Pick a point')},
    h('div',{class:'mpkh'},h('b',{text:o.title||T('Διάλεξε σημείο','Pick a point')}),h('small',{text:T('Μετακίνησε τον χάρτη· το σημείο είναι στον σταυρό.','Move the map; the point is under the crosshair.')})),
    h('div',{class:'mprow'},h('small',{text:T('Κέντρο','Centre')}),rd),q.det,q.nm,
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Άκυρο','Cancel'),onclick:function(){ pickEnd(false); }}),h('button',{class:'btn pri',type:'button',text:o.saveLabel||T('Επιλογή','Choose'),onclick:function(){ pickEnd(true); }})));
  /* 1.10.6: διαδρομή με σημεία (π.χ. παραγάδι, δίχτυ): «+ Σημείο» βάζει σημείο στον σταυρό, «Αναίρεση» βγάζει το τελευταίο */
  if(o.line){ q.pts=(o.pts||[]).filter(function(p){ return p&&typeof p[0]==='number'; }).map(function(p){ return [p[0],p[1]]; });
    var cnt=h('small',{class:'mplcnt'}), drawL=function(){ if(q.lay) map.removeLayer(q.lay); var L0=[]; if(q.pts.length>1) L0.push(L.polyline(q.pts,{color:'#ff8a50',weight:5,opacity:.95}));
      q.pts.forEach(function(p,i){ L0.push(L.circleMarker(p,{radius:i===0||i===q.pts.length-1?7:5,color:'#fff',weight:2,fillColor:i===0?'#3ddc97':(i===q.pts.length-1?'#ff4d4d':'#ff8a50'),fillOpacity:1})); });
      q.lay=L.layerGroup(L0).addTo(map); cnt.textContent=q.pts.length?q.pts.length+' '+T('σημεία','points'):T('Κανένα σημείο ακόμα','No points yet'); un.disabled=!q.pts.length; };
    var un=h('button',{class:'btn',type:'button',text:T('Αναίρεση','Undo'),onclick:function(){ q.pts.pop(); drawL(); }});
    var add=h('button',{class:'btn',type:'button',text:T('+ Σημείο','+ Point'),onclick:function(){ var c=pickPt(q).ll; q.pts.push([+c.lat.toFixed(5),+c.lng.toFixed(5)]); drawL(); }});
    q.nm.hidden=true; if(q.det) q.det.hidden=true;
    q.bar.querySelector('.mpkh small').textContent=T('Μετακίνησε τον χάρτη και πάτα «+ Σημείο» σε κάθε σημείο της διαδρομής, από την αρχή ως το τέλος.','Move the map and tap «+ Point» at each point of the line, from start to end.');
    q.bar.insertBefore(h('div',{class:'acts mplrow'},un,add,cnt),q.bar.querySelector('.acts')); drawL();
    if(typeof o.lat!=='number'&&q.pts.length){ o.lat=q.pts[q.pts.length-1][0]; o.lon=q.pts[q.pts.length-1][1]; } }
  if(o.noName) q.nm.hidden=true; /* map-pin: «Ρύθμιση θέσης» χωρίς όνομα */
  document.body.append(q.bar); document.body.classList.add('mappick');
  if(typeof o.lat==='number'&&typeof o.lon==='number'){ setFollow(false); followPause=Date.now()+600000; var z0=Math.max(map.getZoom(),o.z||12); pickGo(q,o.lat,o.lon,z0);
    /* η κάρτα παίρνει το τελικό της ύψος λίγο μετά: ξανά, ώστε το σημείο να είναι ακριβώς κάτω από τον σταυρό (αν δεν έχεις κουνήσει τον χάρτη) */
    var tch=false; map.once('dragstart zoomstart',function(){ tch=true; }); [60,350].forEach(function(ms){ setTimeout(function(){ if(pk===q&&!tch) pickGo(q,o.lat,o.lon,z0); },ms); }); }
  if(q.det) q.det.addEventListener('toggle',function(){ requestAnimationFrame(show); });
  if(window.ResizeObserver){ try{ new ResizeObserver(function(){ if(pk===q) show(); }).observe(q.bar); }catch(e){} }
  q.mv=show; map.on('move',show); show(); }
B.mapPick=function(o){ if(pk){ pk.nav=false; pickEnd(false); } pk={o:o||{}}; if(!/^#map/.test(location.hash||'')) location.hash='#map'; else pickUI(); };
/* ονόματα σημείων που πέφτουν το ένα πάνω στο άλλο: φαίνεται μόνο το πρώτο (τα υπόλοιπα με πάτημα στο σημείο) */
function declutter(){ var kept=[]; var fb=B.fcpBox&&B.fcpBox(); if(fb){ var mr=map.getContainer().getBoundingClientRect(); kept.push({left:fb[0]+mr.left,top:fb[1]+mr.top,right:fb[2]+mr.left,bottom:fb[3]+mr.top}); } /* m-fcplace-pin: η ετικέτα του τόπου πρόγνωσης κερδίζει */ [].forEach.call(document.querySelectorAll('#lmap .mk.spot b'),function(b){ b.style.visibility=''; var r=b.getBoundingClientRect(); if(!r.width) return;
  var hit=kept.some(function(k){ return !(r.right<k.left-4||r.left>k.right+4||r.bottom<k.top-2||r.top>k.bottom+2); }); if(hit) b.style.visibility='hidden'; else kept.push(r); }); }
/* 1.6.7: έλεγχος θέσης: συγκρίνει πού ζωγραφίστηκαν τα σημάδια ψαριών και τα πλακίδια του χάρτη με το πού έπρεπε.
   Αν διαφέρουν πάνω από 8 px, στέλνει τα στοιχεία στο app_errors (msg «mapdiag») και δοκιμάζει διόρθωση. Μία φορά ανά 10 λεπτά. */
var pcT=null, pcLast=0; function posCheckSoon(){ clearTimeout(pcT); pcT=setTimeout(posCheck,1500); }
function posMeasure(){
  var box=lmEl.getBoundingClientRect(), out={mk:[],tl:null};
  if(gFish) gFish.eachLayer(function(l){ if(out.mk.length>=3||!l.getLatLng||!l._icon||!/\bfish\b/.test(l._icon.className)) return; var r=l._icon.getBoundingClientRect(); if(!r.width) return;
    var e=map.latLngToContainerPoint(l.getLatLng()); out.mk.push([Math.round(r.left+r.width/2-box.left-e.x),Math.round(r.top+r.height/2-box.top-e.y)]); });
  try{ var tz=base&&base._tiles, k=tz&&Object.keys(tz).filter(function(k){ return tz[k].current&&tz[k].el&&tz[k].el.complete; })[0];
    if(k){ var t=tz[k], c=t.coords, ts=base.getTileSize(), ll=map.unproject(L.point(c.x*ts.x,c.y*ts.y),c.z), e2=map.latLngToContainerPoint(ll), r2=t.el.getBoundingClientRect();
      out.tl=c.z===map.getZoom()?[Math.round(r2.left-box.left-e2.x),Math.round(r2.top-box.top-e2.y)]:'z'+c.z; } }catch(x){ out.tl='err'; }
  return out; }
function posBad(m){ var bad=false; m.mk.forEach(function(d){ if(Math.abs(d[0])>8||Math.abs(d[1])>8) bad=true; }); if(m.tl&&m.tl.length===2&&(Math.abs(m.tl[0])>8||Math.abs(m.tl[1])>8)) bad=true; return bad; }
function posCheck(){
  if(!map||!lmEl||!lmEl.offsetWidth||!/^#map/.test(location.hash||'')) return; var m=posMeasure(); if(!posBad(m)) return;
  var now=Date.now(); if(now-pcLast<600000) return; pcLast=now;
  var box=lmEl.getBoundingClientRect(), sz=map.getSize(), mp=map.getPane('mapPane'), pane=function(n){ var e=map.getPane(n); if(!e) return ''; var cs=getComputedStyle(e); return (e.style.transform||'')+'|'+cs.transform+'|'+cs.top+','+cs.left+'|'+cs.translate; }, ic=null; if(gFish) gFish.eachLayer(function(l){ if(!ic&&l._icon&&/\bfish\b/.test(l._icon.className)){ var cs=getComputedStyle(l._icon); ic=[l._icon.style.transform,cs.translate,cs.marginLeft,cs.marginTop,cs.width,cs.position,l._icon.className]; } });
  var info={v:window.ALKYON_VERSION,z:map.getZoom(),c:[+map.getCenter().lat.toFixed(4),+map.getCenter().lng.toFixed(4)],m:m,box:[Math.round(box.left),Math.round(box.top),Math.round(box.width),Math.round(box.height)],sz:[sz.x,sz.y],
    scr:[lmEl.scrollLeft,lmEl.scrollTop,lmEl.parentNode&&lmEl.parentNode.scrollTop||0,document.scrollingElement?document.scrollingElement.scrollTop:0],vv:window.visualViewport?[Math.round(visualViewport.offsetLeft),Math.round(visualViewport.offsetTop),+visualViewport.scale.toFixed(2)]:null,
    dpr:window.devicePixelRatio,iw:[innerWidth,innerHeight],map:pane('mapPane'),mk:pane('markerPane'),tile:pane('tilePane'),cls:(mp&&mp.className)||'',zs:map.options.zoomSnap,ic:ic,cfg:Object.keys(cfg).filter(function(k){ return cfg[k]===true; }).join(',')};
  try{ lmEl.scrollTop=0; lmEl.scrollLeft=0; map.invalidateSize({pan:false}); drawData(); }catch(x){}
  setTimeout(function(){ info.after=posMeasure(); try{ window.AlkyonErr&&AlkyonErr.report('mapdiag',{src:'map-view.js',stack:JSON.stringify(info)}); }catch(x){} },400); }
var dcT=null; function declutterSoon(){ clearTimeout(dcT); dcT=setTimeout(declutter,120); }
/* 1.2.2: πάντα μεταφέρει στον Χάρτη (πριν, αν ο χάρτης είχε ανοίξει μία φορά, μετακινούνταν μόνο ο κρυφός χάρτης και έμενες στην ίδια σελίδα) */
/* 1.10.6: το ✕ του σημείου/διαδρομής γυρίζει εκεί που ήσουν (Ειδοποιήσεις, Ημερολόγιο…) */
function from(){ var hs=location.hash||''; return /^#map/.test(hs)?null:(hs||null); }
B.mapGo=function(lat,lon,z,tr,o){ o=o||{}; pend={lat:lat,lon:lon,z:z,tr:tr,lab:o.lab||null,sea:!!o.sea,ms:o.ms!=null&&isFinite(o.ms)?+o.ms:null,back:o.back||from()}; if(!/^#map/.test(location.hash||'')) location.hash='#map'; else if(map&&root) applyPend(); };

B.view('map',{title:T('Χάρτης','Map'),mount:mount,unmount:unmount,resume:function(){ if(map&&root){ map.invalidateSize(); drawData(); damDrawAll(); applyPend(); pickUI(); drawFcp(); fcpCenter(); fcpWant('resume'); } }});
var ddF=0; B.on('store',function(k){ if(map&&/^alkyon-(bites|spots|gear)$/.test(k)&&!ddF) ddF=requestAnimationFrame(function(){ ddF=0; if(map) drawData(); }); });
B.on('gear-pos',function(){ if(map) drawGear(); });
['track','anchor','mob','trip'].forEach(function(n){ B.on(n,function(){ if(map) drawSea(); fishCounts(); }); });
B.on('store',function(k){ if(k==='alkyon-bites') fishCounts(); if(k==='alkyon-fc7'||k==='alkyon-units') drawMw();  });
setInterval(function(){ if(root) drawMw(); },10*60000);
})();
