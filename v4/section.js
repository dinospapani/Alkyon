/* Alkyon 4 · shore-section 1.14.214 (Κ6.5, Dinos 9/12/2026 00:34 «Ναι υλοποίησε»): «Τομή βυθού».
   Από ένα σημείο (η θέση σου ή ο σταυρός) μια γραμμή ρίψης στον χάρτη, που τη γυρίζεις με τη λαβή ή με το κινητό (πυξίδα),
   και από κάτω η τομή του βυθού κατά μήκος της γραμμής:
   - βάθος από τα δικά σου (βυθόμετρο / «Ο βυθός μου» / «Μέτρησα εδώ») πρώτα, μετά EMODnet (~115 m)· 0 m στην ακτή και ομαλή άνοδος ως το EMODnet
   - «Άγνωστο βάθος» (διαγράμμιση) όπου ο χάρτης βάθους λέει «στεριά» μέσα στη θάλασσα· ζώνη αβεβαιότητας
   - τύπος βυθού για ΟΛΟΥΣ (Κύπρος: ΤΑΘΕ· αλλού EUSeaMap)· ζωγραφίζεται με κώδικα (άμμος από πρόταση του ChatGPT, βράχια/ποσειδωνία δικά μας)·
     το στρώμα χάρτη «Βιότοπος βυθού» μένει μόνο για τον διαχειριστή (hab-admin 1.14.211)
   - σημάδια 30/60/90 m (ή 1/5 της κλίμακας) με βάθος και τύπο· ζώνη βάθους του ψαριού-στόχου· πού σπάει το κύμα
   - στάθμη (Open-Meteo: παλίρροια + πίεση/άνεμος) με μπάρα ώρας· πλημμυρίδα/άμπωτη μόνο όπου το εύρος ≥ 0,5 m
   - κλίμακες: Ρίψη 150 m · Μακρινή 300 m · Drone / σκαφάκι 1000 m
   Πάντα «ενδεικτικό». Δεν αγγίζει AlkyonScore, βάρη, Καλύτερα σημεία, ML. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var SCALES=[[150,T('Ρίψη','Cast')],[300,T('Μακρινή','Long')],[1000,T('Drone / σκαφάκι','Drone / bait boat')]];
var KS='alkyon-v4-sect', CFG=ls.get(KS,null)||{L:150};
var D2R=Math.PI/180, RE=6371000;
var st=null; /* {lat,lon,brg,L,grid,hab,lvl,wave,mine,fish,prof,...} */
var map=null, lay=null, pan=null, cv=null, compass=null, raf=0;
/* sect-aim 1.14.236 (β, 10/12) (Dinos 10/12 00:16–00:30): ⇩ = μεγάλος χάρτης (μικρό φύλλο με μίνι Τομή) · ⇧ = μεγάλη Τομή· θυμάται την επιλογή.
   Όσο σέρνεις τη θέση / τη λαβή ή είναι ανοιχτή η πυξίδα, το φύλλο μικραίνει προσωρινά για να βλέπεις τον χάρτη. */
/* sect-ux3 Β (Dinos 10/12 21:06, mockup v2): 3 επίπεδα φύλλου — s μικρό (μεγάλος χάρτης + μίνι Τομή) · m μεσαίο (προεπιλογή) · l μεγάλο (όλα).
   Το ⇕ και η λαβή πάνε m → s → l → m. Το παλιό «alkyon-sect-mode» (map/sec) μένει: map = s. */
var KMODE='alkyon-sect-mode', KLEV='alkyon-sect-lev', mode=ls.get(KMODE,'sec')==='map'?'map':'sec', lev=mode==='map'?'s':(ls.get(KLEV,'m')==='l'?'l':'m'), mdrag=false;
function isMapMode(){ return !landscape()&&(mode==='map'||mdrag||!!compass); } /* οριζόντια: πάντα χάρτης + Τομή δίπλα-δίπλα */
function landscape(){ return window.innerWidth>window.innerHeight&&window.innerHeight<=560; }
function applyMode(refit){ if(!pan) return; var m=isMapMode(); pan.classList.toggle('mmap',m); pan.classList.toggle('mbig',!m&&lev==='l'&&!landscape());   /* review: όχι στο οριζόντιο */ document.body.classList.toggle('sectmap',m);
  var b=pan.querySelector('.scmx'); if(b){ b.replaceChildren(h('span',{'aria-hidden':'true',text:'⇕'}),h('small',{text:T('Μέγεθος','Size')})); /* sect-p2 15: λέξη κάτω από το εικονίδιο */ b.dataset.lev=lev; b.setAttribute('aria-label',T('Μέγεθος: ','Size: ')+(lev==='s'?T('μικρό','small'):lev==='l'?T('μεγάλο','large'):T('μεσαίο','medium'))+T(' · πάτα για αλλαγή',' · tap to change')); b.removeAttribute('aria-pressed'); }
  if(st&&lay&&B.sectAim) try{ B.sectAim.map(lay); }catch(e){} if(refit&&st) requestAnimationFrame(function(){ req(); fit(); }); }
function setMode(m){ lev=m==='map'||m==='s'?'s':m==='l'?'l':'m'; mode=lev==='s'?'map':'sec'; ls.set(KMODE,mode); ls.set(KLEV,lev); applyMode(true); }
function cycleLev(){ setMode(lev==='m'?'s':lev==='s'?'l':'m'); }
function setDrag(on){ if(mdrag===!!on) return; mdrag=!!on; applyMode(false); }
var wasLand=null; window.addEventListener('resize',function(){ var l=landscape(); if(l===wasLand) return; wasLand=l; if(st&&pan&&!pan.hidden) applyMode(true); });
var SB='https://ows.emodnet-seabedhabitats.eu/geoserver/';
var KN={land:T('στεριά','land'),sand:T('άμμος','sand'),cymo:T('άμμος με κυμοδόκεα','sand with Cymodocea'),posi:T('ποσειδωνία','Posidonia'),rock:T('βράχια / ύφαλος','rock / reef'),other:T('άλλος βυθός','other seabed'),none:T('χωρίς χαρτογράφηση','not mapped')};
var COMP16=EN?['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']:['Β','ΒΒΑ','ΒΑ','ΑΒΑ','Α','ΑΝΑ','ΝΑ','ΝΝΑ','Ν','ΝΝΔ','ΝΔ','ΔΝΔ','Δ','ΔΒΔ','ΒΔ','ΒΒΔ'];
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function fwd(la,lo,brg,m){ var d=m/RE, b=brg*D2R, a1=la*D2R, a2=Math.asin(Math.sin(a1)*Math.cos(d)+Math.cos(a1)*Math.sin(d)*Math.cos(b));
  return [a2/D2R,(lo*D2R+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(a1),Math.cos(d)-Math.sin(a1)*Math.sin(a2)))/D2R]; }
function hav(a,b,c,d){ var x=(c-a)*D2R, y=(d-b)*D2R, s=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*D2R)*Math.cos(c*D2R)*Math.sin(y/2)*Math.sin(y/2); return 2*RE*Math.asin(Math.sqrt(s)); }
function bearing(a,b,c,d){ var y=Math.sin((d-b)*D2R)*Math.cos(c*D2R), x=Math.cos(a*D2R)*Math.sin(c*D2R)-Math.sin(a*D2R)*Math.cos(c*D2R)*Math.cos((d-b)*D2R); return (Math.atan2(y,x)/D2R+360)%360; }
function dirTxt(b){ return COMP16[Math.round(b/22.5)%16]+' '+Math.round(b)+'°'; }
function fmtD(d){ return (Math.round(d*10)/10).toString().replace('.',EN?'.':',')+' m'; }
function ticks(L){ return L<=150?[30,60,90]:L<=300?[60,120,200]:[200,400,700]; }

/* ---------- δεδομένα ---------- */
function loadBathy(){ return window.AlkyonBathy?Promise.resolve():new Promise(function(res){ var s=document.createElement('script'); s.src='../bathy-lines.js'; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
/* section-land 1.14.223: στεριά από το πλέγμα (ΤΚΧ: κενό εικονοστοιχείο κοντά στην ακτή) */
function landAt(g,la,lo){ if(!g||!g.land) return false; var x=Math.floor((lo-g.x0)/g.dx), y=Math.floor((la-g.y0)/g.dy); if(x<0||y<0||x>=g.w||y>=g.h) return false; return g.land[y*g.w+x]===1; }
function gridDepth(g,la,lo){ if(!g) return null; var x=(lo-g.x0)/g.dx-0.5, y=(la-g.y0)/g.dy-0.5, x0=Math.floor(x), y0=Math.floor(y), fx=x-x0, fy=y-y0;
  if(x0<-1||y0<-1||x0>g.w||y0>g.h) return null;
  function v(i,j){ i=Math.max(0,Math.min(g.w-1,i)); j=Math.max(0,Math.min(g.h-1,j)); var q=g.data[j*g.w+i]; return (g.nodata!=null&&q===g.nodata)||!isFinite(q)||Math.abs(q)>15000?0:q; }
  return v(x0,y0)*(1-fx)*(1-fy)+v(x0+1,y0)*fx*(1-fy)+v(x0,y0+1)*(1-fx)*fy+v(x0+1,y0+1)*fx*fy; }
var GC=[]; /* sect-load: [{lat,lon,db,p}] — η Τομή ξανανοίγει κοντά χωρίς νέο αίτημα στο EMODnet */
/* sect-aim 1.14.236 (Dinos 9/12 22:39): στην έναρξη εξόδου από στεριά αποθηκεύεται η Τομή της θέσης (βάθη, κύμα/στάθμη, νερό/ρεύμα)·
   στον βράχο χωρίς σήμα η Τομή τα παίρνει από εδώ (ως 600 m από το σημείο, ως 2 μέρες). */
var KOFF='alkyon-sect-off';
function offGet(s,k){ try{ var o=ls.get(KOFF,null); if(!o||!o[k]||Date.now()-(o.t||0)>2*864e5||hav(o.lat,o.lon,s.lat,s.lon)>600) return null; return k==='g'?des(o[k]):o[k]; }catch(e){ return null; } }
/* JSON: NaN → null· πίσω σε NaN ώστε «χωρίς τιμή» να μη γίνει «στεριά» */
function des(g){ var o={}; Object.keys(g).forEach(function(k){ var v=g[k]; o[k]=Array.isArray(v)&&v.some(function(x){ return x===null; })?Float32Array.from(v,function(x){ return x===null?NaN:x; }):v; }); return o; }
function ser(g){ if(!g) return null; var o={}; Object.keys(g).forEach(function(k){ var v=g[k]; o[k]=v&&v.length!=null&&typeof v!=='string'&&!Array.isArray(v)?Array.prototype.slice.call(v):v; }); return o; }
function prefetch(lat,lon){ var s={lat:lat,lon:lon,L:300}; return Promise.all([loadGrid0(s),loadMarine0(s),loadCop0(s)]).then(function(r){ if(!r[0]&&!r[1]) return false;
  try{ ls.set(KOFF,{lat:lat,lon:lon,t:Date.now(),g:ser(r[0]),m:r[1],cp:r[2]}); return true; }catch(e){ return false; } }).catch(function(){ return false; }); }
function loadGrid(s){ var db=!!(B.depthBest&&B.depthBest.on())+'|'+!!(B.depthBest&&B.depthBest.any&&B.depthBest.any()); for(var gi=0;gi<GC.length;gi++){ var c0=GC[gi]; if(c0.db===db&&hav(c0.lat,c0.lon,s.lat,s.lon)<=500) return c0.p; }
  var p=loadGrid0(s).then(function(g){ return g||offGet(s,'g'); }); GC.unshift({lat:s.lat,lon:s.lon,db:db,p:p}); GC.length=Math.min(GC.length,4); p.then(function(g){ if(!g) GC=GC.filter(function(c1){ return c1.p!==p; }); }); return p; }
function loadGrid0(s){ var R=1500/111320, k=Math.cos(s.lat*D2R), b={w:+(s.lon-R/k).toFixed(5),e:+(s.lon+R/k).toFixed(5),s:+(s.lat-R).toFixed(5),n:+(s.lat+R).toFixed(5)};
  var PG=function(){ return B.depthBest&&B.depthBest.packGrid?B.depthBest.packGrid(b).catch(function(){ return null; }):Promise.resolve(null); }; /* depth 1.14.266: χωρίς EMODnet → μόνο τα πακέτα (Copernicus/δορυφόρος), αν υπάρχουν */
  if(B.inEmod&&!B.inEmod(s.lat,s.lon)) return PG();
  return loadBathy().then(function(){ return window.AlkyonBathy?window.AlkyonBathy.fetchGrid(b,1/960):null; }).then(function(g){ if(!g) return PG(); return B.depthBest&&(B.depthBest.on()||(B.depthBest.any&&B.depthBest.any()))?B.depthBest.improve(b,g):g; }).catch(function(){ return PG(); }); } /* depth 1.14.266: πακέτα (δορυφόρος/Copernicus) για όλους· ΤΚΧ μόνο με την πύλη */ /* dls-data Γ 1.14.222: καλύτερη πηγή ανά ζώνη (admin + testers) */
/* τύπος βυθού: εικόνα του χάρτη (Κύπρος ΤΑΘΕ / αλλού EUSeaMap) στο πλαίσιο της γραμμής, διαβάζουμε το χρώμα σε κάθε σημείο */
/* hab-unified 1.14.225: ίδια συνάρτηση χρώμα → κατηγορία με τη στρώση (B.habCat), μετά σε τύπο σχεδίου της Τομής */
var CK={cy:{posi:'posi',grass:'cymo',rock:'rock',other:'other'},eu:{rock:'rock',grass:'posi',coarse:'other',sand:'sand',mud:'other'},gr:{posi:'posi'}};
function kindOf(src,r,g,b,a){ var c=B.habCat(src,r,g,b,a); return c&&CK[src][c]||'none'; }
function cyKind(r,g,b,a){ if(B.habCat) return kindOf('cy',r,g,b,a); if(a<120) return 'none'; if(r<40&&g>70) return 'posi'; if(Math.abs(r-g)<12&&Math.abs(g-b)<12&&r>100&&r<175) return 'rock'; if(r>200&&g>200&&b<90) return 'cymo'; if(Math.abs(r-0x8D)<14&&Math.abs(g-0xBA)<14&&Math.abs(b-0xC6)<14) return 'none'; if(g>r+30&&b>r+30&&r>100) return 'other'; return 'none'; }
var EUK={'1':'rock','2':'posi','3':'other','4':'other','5':'sand','56':'sand','6':'other','36':'other'};
function euKind(r,g,b,a){ if(B.habCat) return kindOf('eu',r,g,b,a); if(a<60||!B.habitatEuName) return 'none'; var nm=B.habitatEuName(r,g,b); if(!nm) return 'none'; /* ίδιο υπόμνημα με το habitat.js */
  var t=String(nm).toLowerCase(); return /βράχ|rock/.test(t)?'rock':/λιβάδ|seagrass/.test(t)?'posi':/άμμ|sand/.test(t)?'sand':'other'; }
function habBox(s){ var R=(s.L+120)/111320, k=Math.cos(s.lat*D2R); return [s.lat-R,s.lon-R/k,s.lat+R,s.lon+R/k]; }
/* m-sect-habcy: στην Κύπρο ο χάρτης του ΤΑΘΕ είναι δικό μας αντίγραφο (secthab.js), χωρίς κλήση στο EMODnet */
function loadHab(s){ var cy=B.habitat&&B.habitat.inCy?B.habitat.inCy(s.lat,s.lon):(s.lat>34.4&&s.lat<35.8&&s.lon>32.1&&s.lon<34.7), bb=habBox(s), N=64; if(cy) return Promise.resolve(B.sectHab?null:B.loadScripts(['secthab.js'])).then(function(){ return B.sectHab.load({lat:s.lat,lon:s.lon,half:s.L+120}); });
  var u=SB+'emodnet_view/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=eusm2025_eunis2019_200&STYLES=&CRS=EPSG:4326&BBOX='+bb.map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH='+N+'&HEIGHT='+N+'&FORMAT=image/png&TRANSPARENT=true';
  var ac=window.AbortController?new AbortController():null, tm=setTimeout(function(){ if(ac) ac.abort(); },45000);
  function img(url,n,sig){ return fetch(url,sig?{signal:sig}:undefined).then(function(r){ return r.ok?r.blob():null; }).then(function(bl){ return bl&&window.createImageBitmap?createImageBitmap(bl):null; }).then(function(bm){ if(!bm) return null;
    var c=document.createElement('canvas'); c.width=n; c.height=n; var x=c.getContext('2d'); x.drawImage(bm,0,0,n,n); return x.getImageData(0,0,n,n).data; }).catch(function(){ return null; }); }
  /* hab-unified: στην Ελλάδα, λιβάδια από τον χάρτη του ΕΛΚΕΘΕ πάνω από το EUSeaMap (ταχύ, ~8 m/εικονοστοιχείο) */
  var gr=B.habitat&&B.habitat.inGr&&B.habitat.inGr(s.lat,s.lon), NG=256, ug=gr?SB+'emodnet_view/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS='+B.habitat.GRL+'&STYLES=&CRS=EPSG:4326&BBOX='+bb.map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH='+NG+'&HEIGHT='+NG+'&FORMAT=image/png&TRANSPARENT=true':null;
  return Promise.all([img(u,N,ac&&ac.signal),gr?img(ug,NG):Promise.resolve(null)]).then(function(a){ clearTimeout(tm); if(!a[0]&&!a[1]) return null;
    return {cy:false,gr:!!a[1],bb:bb,N:N,px:a[0],NG:NG,pg:a[1]}; }); }
/* Κύπρος: τύπος από το μισό κελί και πάνω· βράχος και από 20 %, γιατί εδώ ο τύπος γίνεται «κίνδυνος να κολλήσει» */
/* καμία ζώνη στη γραμμή: γιατί; λίγα ≠ κανένα ≠ αβέβαιο ≠ έξω από τον χάρτη */
function habNo(P){ var m=B.sectHab.merge(P.map(function(q){ return q.sh; })), n=B.sectHab.parts(m).map(function(x){ return {posi:T('ποσειδωνία','Posidonia'),cymo:T('κυμοδόκεα','Cymodocea'),rock:T('βράχια','rock')}[x[0]]; }); return !m||m.off?T('δεν έχει χαρτογραφηθεί τύπος βυθού εδώ','no seabed type mapped here'):n.length?T('ανάμεικτος ή λίγα: ','mixed or a little: ')+n.join(', '):m.unk?T('ο χάρτης δεν είναι βέβαιος εδώ','the map is not certain here'):T('ο χάρτης δεν γράφει βράχια ή φυτά εδώ','the map lists no rock or seagrass here'); }
function habAt(H,la,lo){ if(!H) return null; if(H.at){ var k9=H.at(la,lo)||'none', c9=k9==='none'&&H.share?H.share(la,lo):null; return c9&&c9.rock>=20?'rock':k9; } var bb=H.bb;
  if(H.pg){ var gx=Math.floor((lo-bb[1])/(bb[3]-bb[1])*H.NG), gy=Math.floor((bb[2]-la)/(bb[2]-bb[0])*H.NG); if(gx>=0&&gy>=0&&gx<H.NG&&gy<H.NG){ var gi=(gy*H.NG+gx)*4; if(H.pg[gi+3]>40) return 'posi'; } }
  if(!H.px) return 'none'; var x=Math.floor((lo-bb[1])/(bb[3]-bb[1])*H.N), y=Math.floor((bb[2]-la)/(bb[2]-bb[0])*H.N); if(x<0||y<0||x>=H.N||y>=H.N) return 'none';
  var i=(y*H.N+x)*4, p=H.px; return (H.cy?cyKind:euKind)(p[i],p[i+1],p[i+2],p[i+3]); }
/* sdb-sect 1.14.217 (Dinos 9/12 08:21 «Ναι προχώρα»): βάθος από δορυφόρο (SDB) Κύπρου — Sentinel-2 (ESA/Copernicus) βαθμονομημένο με λέιζερ ICESat-2 ATL24 (NASA).
   Κελιά που πέρασαν τον έλεγχο ακρίβειας (RMSE ≤ 2 m) στο ../sdb/cy/ (PNG: τιμή = βάθος×10, 0 = όχι). Χρησιμοποιείται μόνο ως SDB_MAX m. */
var SDB_MAX=15, sdbIdx=null;
function sdbIndex(){ if(!sdbIdx) sdbIdx=fetch('../sdb/cy/index.json').then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }); return sdbIdx; }
function loadSdb(s){ var R=(s.L+60)/111320, k=Math.cos(s.lat*D2R), S=s.lat-R, N=s.lat+R, W=s.lon-R/k, E=s.lon+R/k;
  if(!(s.lat>34.3&&s.lat<35.9&&s.lon>32&&s.lon<34.8)) return Promise.resolve(null);
  return sdbIndex().then(function(ix){ var cs=(ix&&ix.cells||[]).filter(function(c){ var cs2=c.n-c.px[1]*c.st, ce=c.w+c.px[0]*c.st; return !(cs2>N||c.n<S||c.w>E||ce<W); });
    return Promise.all(cs.map(function(c){ return new Promise(function(res){ var im=new Image(); im.onload=function(){ try{
        var x0=Math.max(0,Math.floor((W-c.w)/c.st)), y0=Math.max(0,Math.floor((c.n-N)/c.st)), x1=Math.min(c.px[0],Math.ceil((E-c.w)/c.st)), y1=Math.min(c.px[1],Math.ceil((c.n-S)/c.st)), w=x1-x0, hh=y1-y0;
        if(w<=0||hh<=0) return res(null); var cv2=document.createElement('canvas'); cv2.width=w; cv2.height=hh; var x=cv2.getContext('2d',{willReadFrequently:true}); x.drawImage(im,x0,y0,w,hh,0,0,w,hh);
        res({n:c.n-y0*c.st,w:c.w+x0*c.st,st:c.st,W:w,H:hh,px:x.getImageData(0,0,w,hh).data,rmse:c.rmse,id:c.id}); }catch(e){ res(null); } }; im.onerror=function(){ res(null); }; im.src='../sdb/cy/'+c.id+'.png'; }); }));
  }).then(function(a){ a=(a||[]).filter(Boolean); return a.length?a:null; }).catch(function(){ return null; }); }
/* sect-ux3 Α (Dinos 10/12 17:45, «3 διαφορετικά βάθη»): ΙΔΙΟΣ κανόνας πηγής με το γράφημα (profile) για σημείο εκτός γραμμής:
   ΤΚΧ/EMODnet πλέγμα, και ο δορυφόρος από πάνω μόνο ως 10 m με ΤΚΧ (αλλιώς ως SDB_MAX). dis = [min,max] όταν οι πηγές διαφωνούν > 1,5 m. */
function depthPt(s,la,lo){ if(!s) return null; var DL=!!(s.grid&&s.grid.dls); if(DL&&landAt(s.grid,la,lo)) return {z:0};
  var e=gridDepth(s.grid,la,lo), v=s.sdb?sdbAt(s.sdb,la,lo):null, SMX=DL?10:SDB_MAX, z=v&&v.z<=SMX?v.z:(e==null?null:(e<=0.5?0:e)); if(z==null) return null;
  var o={z:z}; if(v&&e!=null&&e>0.5&&Math.abs(v.z-e)>1.5) o.dis=[Math.min(v.z,e),Math.max(v.z,e)]; return o; }
/* βάθος του γραφήματος στην απόσταση d της τρέχουσας γραμμής (ίδιο με ό,τι ζωγραφίζεται) */
function profAt(d){ var P=st&&st.P; if(!P||!P.length) return null; for(var i=1;i<P.length;i++){ if(P[i].d>=d){ var a=P[i-1], b=P[i]; if(a.z==null||b.z==null) return a.z!=null?a.z:b.z; var f=(d-a.d)/Math.max(1e-6,b.d-a.d); return a.z+(b.z-a.z)*f; } } return P[P.length-1].z; }
function sdbAt(S,la,lo){ if(!S) return null; for(var i=0;i<S.length;i++){ var c=S[i], x=Math.floor((lo-c.w)/c.st), y=Math.floor((c.n-la)/c.st); if(x<0||y<0||x>=c.W||y>=c.H) continue;
    var v=c.px[(y*c.W+x)*4]; if(v>0) return {z:v/10,r:c.rmse}; } return null; }
/* στάθμη + κύμα (Open-Meteo Marine, ίδια πηγή με την παλίρροια της Πρόγνωσης) */
function loadMarine(s){ return loadMarine0(s).then(function(m){ return m||offGet(s,'m'); }); }
function loadMarine0(s){ var u='https://marine-api.open-meteo.com/v1/marine?latitude='+s.lat.toFixed(4)+'&longitude='+s.lon.toFixed(4)+'&hourly=sea_level_height_msl,wave_height,wave_direction&timezone=auto&past_days=3&forecast_days=3&cell_selection=sea';
  return fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ var H=j&&j.hourly; if(!H||!H.time) return null; var now=Date.now(), off=(j.utc_offset_seconds||0)*1000, i0=0;
    H.time.forEach(function(t,i){ if(Date.parse(t+'Z')-off<=now) i0=i; });
    /* section-land 1.14.223: το Open-Meteo έχει σταθερή μετατόπιση (Πέγεια: μέσος 10 ημερών −0,42 m)· η στάθμη μετρά από τη μέση στάθμη των ημερών, όπως η Παλίρροια */
    var SL=(H.sea_level_height_msl||[]).filter(function(v){ return typeof v==='number'; }), mean=SL.length?SL.reduce(function(a,b){ return a+b; },0)/SL.length:0;
    var lv=(H.sea_level_height_msl||[]).slice(i0,i0+26).map(function(v){ return typeof v==='number'?v-mean:null; }), wv=(H.wave_height||[])[i0], nn=function(v){ return typeof v==='number'?v:null; }, hsA=(H.wave_height||[]).slice(i0,i0+26).map(nn), wdA=(H.wave_direction||[]).slice(i0,i0+26).map(nn);
    var all=(H.sea_level_height_msl||[]).slice(i0,i0+25).filter(function(v){ return typeof v==='number'; }).map(function(v){ return v-mean; });
    return {lv:lv,hsA:hsA,wdA:wdA,hs:typeof wv==='number'?wv:null,hi:all.length?Math.max.apply(null,all):null,lo:all.length?Math.min.apply(null,all):null,t0:H.time[i0]}; }).catch(function(){ return null; }); }
function loadMine(s){ var R=(s.L+60)/111320, k=Math.cos(s.lat*D2R); var p=B.sounder&&B.sounder.cellsIn?B.sounder.cellsIn(s.lat-R,s.lon-R/k,s.lat+R,s.lon+R/k).catch(function(){ return []; }):Promise.resolve([]);
  return p.then(function(cells){ var fish=[]; try{ (B.store.raw('bites')||[]).forEach(function(b){ if(!b.deleted&&typeof b.lat==='number'&&typeof b.lon==='number'&&+b.depth>0&&hav(s.lat,s.lon,b.lat,b.lon)<s.L+60) fish.push(b); }); }catch(e){} return {cells:cells||[],fish:fish}; }); }

/* sect-load (Κ1.65): undefined = φορτώνει, null = τελείωσε χωρίς δεδομένα */
var LOAD_MAX=15000;
function loadingNow(){ return !!st&&!st.slow&&(st.grid===undefined||st.sdb===undefined); }
/* ---------- τομή ---------- */
/* πρώτα το «καθαρό» μοντέλο (EMODnet + ακτή) και μετά τα δικά σου, ώστε να ελέγχεται χωρίς δίκτυο */
/* depth 1.14.266: πηγή/± του κελιού του βελτιωμένου πλέγματος (2 δορυφόρος, 3 Copernicus) */
function gridSrc(g,la,lo){ if(!g||!g.src) return null; var x=Math.floor((lo-g.x0)/g.dx), y=Math.floor((la-g.y0)/g.dy); if(x<0||y<0||x>=g.w||y>=g.h) return null; var k=y*g.w+x, c=g.src[k]; return c>=2?{s:c===2?'sdb':'cop',r:g.err[k]}:null; }
function profile(s){ var L=s.L, N=150, step=L/N, out=[], e0=gridDepth(s.grid,s.lat,s.lon), eE=s.grid&&s.grid.emod?gridDepth({w:s.grid.w,h:s.grid.h,x0:s.grid.x0,y0:s.grid.y0,dx:s.grid.dx,dy:s.grid.dy,data:s.grid.emod},s.lat,s.lon):null, anchor=s.grid?(e0==null||e0<3||(eE!=null&&eE<=0.5)):true, /* dls-data Γ: στην ακτή (κατά το EMODnet) πάντα 0 m στην αρχή */ DL=!!(s.grid&&s.grid.dls), ramp=DL?Math.min(15,L*0.1):Math.min(60,L*0.4);
  for(var i=0;i<=N;i++){ var d=i*step, p=fwd(s.lat,s.lon,s.brg,d), e=gridDepth(s.grid,p[0],p[1]), z=null, unk=false, src=DL?'dls':'emod';
    var gs=d>0&&e!=null&&e>0.2?gridSrc(s.grid,p[0],p[1]):null; /* η αρχή (ακτή) μένει 0 m */
    if(e==null){ unk=d>0; z=null; src='none'; }
    else if(gs){ z=Math.max(0.2,e); src=gs.s; } /* δορυφόρος/Copernicus: πραγματική τιμή κοντά στην ακτή, χωρίς ράμπα */
    else if(anchor){ var k=Math.min(1,d/ramp); z=Math.max(0.2,Math.pow(k,0.8)*Math.max(e,0.5)); if(e<=0.5&&d>10){ unk=true; } }
    else { z=Math.max(0.2,e); if(e<=0.5) unk=true; }
    if(d===0) z=anchor?0:z;
    out.push({d:d,lat:p[0],lon:p[1],z:z,unk:unk,src:src,r:gs?gs.r:undefined,k:s.hab?habAt(s.hab,p[0],p[1]):null,sh:s.hab&&s.hab.share?s.hab.share(p[0],p[1]):null,lc:DL?landAt(s.grid,p[0],p[1]):(e!=null&&e<=-1)}); }
  /* δορυφόρος (SDB) πάνω από το EMODnet ως SDB_MAX m· χωρίς ράμπα ακτής εκεί· ομαλή μετάβαση ~30 m όπου τελειώνει */
  var SMX=DL?10:SDB_MAX; /* dls-data Γ: με ΤΚΧ ο δορυφόρος μόνο ως 10 m (κανόνας ATL24), στα 10 m της ανάλυσής του */
  if(s.sdb){ var V=out.map(function(q){ if(q.d===0&&anchor) return null; var v=sdbAt(s.sdb,q.lat,q.lon); return v&&v.z<=SMX?v:null; });
    /* μεμονωμένα εικονοστοιχεία (κομμάτια < 8 m) αγνοούνται */
    var runs=[], a0=-1; for(var i=0;i<=out.length;i++){ var on=i<out.length&&!!V[i]; if(on&&a0<0) a0=i; if(!on&&a0>=0){ runs.push([a0,i-1]); a0=-1; } }
    runs=runs.filter(function(r){ return out[r[1]].d-out[r[0]].d>=8; });
    runs.forEach(function(r){ for(var k=r[0];k<=r[1];k++){ var q=out[k]; q.z=Math.max(0.2,V[k].z); q.unk=false; q.src='sdb'; q.r=V[k].r; } });
    /* τα εικονοστοιχεία είναι 10 m: εξομάλυνση ±8 m κατά μήκος της γραμμής ώστε να μη βγαίνουν «σκαλοπάτια» */
    var sm=out.map(function(q){ if(q.src!=='sdb') return null; var sw=0, sd=0; out.forEach(function(o2){ if(o2.src!=='sdb'||Math.abs(o2.d-q.d)>8) return; var w=1-Math.abs(o2.d-q.d)/9; sw+=w; sd+=w*o2.z; }); return sw?sd/sw:q.z; });
    out.forEach(function(q,k){ if(sm[k]!=null) q.z=sm[k]; });
    /* κενά ως 40 m ανάμεσα σε δύο κομμάτια SDB: ευθεία γραμμή */
    for(var r=0;r+1<runs.length;r++){ var e1=runs[r][1], s2=runs[r+1][0], za=out[e1].z, zb=out[s2].z, da=out[e1].d, db=out[s2].d;
      if(db-da<=40) for(var k2=e1+1;k2<s2;k2++){ var f=(out[k2].d-da)/(db-da); out[k2].z=za+(zb-za)*f; out[k2].unk=false; out[k2].src='sdbx'; } }
    /* μετά το τελευταίο κομμάτι: ομαλή μετάβαση 30 m προς το EMODnet */
    if(runs.length){ var le=runs[runs.length-1][1], zl=out[le].z, dl=out[le].d;
      for(var k3=le+1;k3<out.length;k3++){ var q3=out[k3]; if(q3.src==='sdbx') continue; if(q3.d-dl>=30) break; if(q3.z!=null&&!q3.unk){ var w3=(q3.d-dl)/30; q3.z=zl*(1-w3)+q3.z*w3; q3.src='sdbx'; } } }
    /* από την ακτή: το βάθος δεν πηδά από 0 — ομαλή άνοδος στα πρώτα 12 m */
    if(anchor) out.forEach(function(q){ if(q.src==='sdb'&&q.d<12) q.z=Math.max(0.2,q.z*Math.pow(q.d/12,0.8)); });
    /* από την ακτή ως το πρώτο κομμάτι: ομαλά από 0 (όχι ράμπα EMODnet· όχι «Άγνωστο») */
    if(anchor&&runs.length){ var f0=runs[0][0], zf=out[f0].z, df=out[f0].d;
      for(var k4=1;k4<f0;k4++){ var q4=out[k4]; q4.z=Math.max(0.2,zf*Math.pow(q4.d/df,0.8)); q4.unk=false; q4.src='sdbx'; } } }
  /* δικά σου βάθη: κελιά «Ο βυθός μου» / «Μέτρησα εδώ» ως 25 m από το σημείο της γραμμής, ζυγισμένα με την απόσταση */
  var pts=(s.mine&&s.mine.cells||[]).map(function(q){ return {lat:q.lat,lon:q.lon,d:q.d}; });
  out.forEach(function(q){ var sw=0, sd=0; pts.forEach(function(m){ var r=hav(q.lat,q.lon,m.lat,m.lon); if(r<=25){ var w=1/(r+4); sw+=w; sd+=w*m.d; } });
    if(sw>0){ var w0=1/60, base=q.z==null||q.unk?null:q.z; q.z=base==null?sd/sw:(base*w0+sd)/(w0+sw); q.unk=false; q.src='mine'; } });
  /* section-land 1.14.223 (Dinos 9/12 13:42 στιγμιότυπα): στεριά ΜΕΤΑ το πρώτο νερό (νησάκι, ρίψη προς την ακτή) φαίνεται ως στεριά, όχι βάθος.
     Κύπρος με ΤΚΧ: κενό του ΤΚΧ κοντά στην ακτή, εκτός αν ο δορυφόρος (10 m) ή τα δικά σου δείχνουν νερό. Αλλού: EMODnet ≤ −1 m για ≥ 50 m. */
  var fw=-1; for(var w1=1;w1<out.length;w1++){ var q1=out[w1]; if(q1.z!=null&&!q1.unk&&q1.z>=0.5&&!q1.lc){ fw=w1; break; } }
  if(fw>=0){ var minRun=DL?1:Math.ceil(50/step), a1=-1;
    for(var w2=fw+1;w2<=out.length;w2++){ var q2=out[w2], cand=!!(q2&&q2.lc&&q2.src!=='sdb'&&q2.src!=='mine');
      if(cand&&a1<0) a1=w2;
      if(!cand&&a1>=0){ if(w2-a1>=minRun) for(var w3=a1;w3<w2;w3++){ var q3=out[w3]; q3.z=-0.5; q3.unk=false; q3.src='land'; q3.k='land'; q3.land=true; } a1=-1; } } }
  osmLand(s,out);
  estShore(s,out);
  slope(out,step);
  return out; }
/* fix4-1209 (ακτογραμμή OSM, πρόταση 14:16 «Οκ» 17:43): εκτός ζώνης ΤΚΧ, η ακτή από το OpenStreetMap (natural=coastline, Overpass, ίδιοι
   διακομιστές με τα σημάδια θάλασσας). Πιάνει μικρά νησάκια και βράχια που το EMODnet (~115 m) δεν βλέπει. Κανόνας OSM: η στεριά είναι ΑΡΙΣΤΕΡΑ
   της κατεύθυνσης της γραμμής ακτής → σε κάθε τομή ξέρουμε αν μπαίνουμε σε στεριά ή σε νερό. Τα δικά σου βάθη και ο δορυφόρος δείχνουν νερό → μένει νερό. */
var OVP2=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'], OSMC={};
function loadOsm(s0){ if(s0.grid&&s0.grid.dls) return Promise.resolve(null); var R=(Math.max(s0.L,150)+60)/111320, k=Math.cos(s0.lat*D2R), b=[s0.lat-R,s0.lon-R/k,s0.lat+R,s0.lon+R/k].map(function(v){ return +v.toFixed(4); }), key=b.map(function(v){ return v.toFixed(3); }).join(',');
  if(OSMC[key]) return OSMC[key]; var q='[out:json][timeout:12];way["natural"="coastline"]('+b.join(',')+');out geom;';
  function ask(i){ if(i>=OVP2.length) return Promise.resolve(null); var ctl=window.AbortController?new AbortController():null, tm=setTimeout(function(){ if(ctl) ctl.abort(); },12000);
    return fetch(OVP2[i],{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl?ctl.signal:undefined}).then(function(r){ clearTimeout(tm); if(!r.ok) throw 0; return r.json(); })
      .then(function(j){ return (j&&j.elements||[]).filter(function(w){ return w.geometry&&w.geometry.length>1; }).map(function(w){ return w.geometry.map(function(g){ return [g.lat,g.lon]; }); }); },function(){ clearTimeout(tm); return ask(i+1); }); }
  /* depth 1.14.266: πρώτα η ακτογραμμή της εφαρμογής (coast/, OSM Κύπρου/Ελλάδας, και χωρίς σύνδεση), μετά Overpass */
  OSMC[key]=coastLocal(b).then(function(v){ return v&&v.length?v:ask(0); }).then(function(v){ if(!v) delete OSMC[key]; return v; }); return OSMC[key]; }
var CIX=null, CT={};
function coastLocal(b){ if(!CIX) CIX=fetch('../coast/index.json').then(function(r){ return r.ok?r.json():{tiles:[]}; }).then(function(j){ return j.tiles||[]; }).catch(function(){ CIX=null; return []; });
  return CIX.then(function(ix){ var need=[]; for(var la=Math.floor(b[0]);la<=Math.floor(b[2]);la++) for(var lo=Math.floor(b[1]);lo<=Math.floor(b[3]);lo++){ var n='c_'+la+'_'+lo; if(ix.indexOf(n)>=0) need.push(n); }
    if(!need.length) return null;
    return Promise.all(need.map(function(n){ if(!CT[n]) CT[n]=fetch('../coast/'+n+'.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){ return (j&&j.l||[]).map(function(a){ var o=[]; for(var i=0;i+1<a.length;i+=2) o.push([a[i],a[i+1]]); return o.reverse(); /* τα coast/ είναι δακτύλιοι πολυγώνων στεριάς (shapefile: στεριά δεξιά) → αντιστροφή, ώστε στεριά αριστερά όπως στο OSM */ }); }).catch(function(){ delete CT[n]; return []; }); return CT[n]; }))
      .then(function(ts){ var out=[]; ts.forEach(function(L){ L.forEach(function(ln){ if(ln.some(function(x){ return x[0]>=b[0]-0.005&&x[0]<=b[2]+0.005&&x[1]>=b[1]-0.005&&x[1]<=b[3]+0.005; })) out.push(ln); }); }); return out; }); }).catch(function(){ return null; }); }
/* τομές της γραμμής (από το σημείο, κατεύθυνση brg, μήκος L) με τις γραμμές ακτής → [{d, land:true|false}] ταξινομημένες */
function osmCross(s0,ways){ var k=Math.cos(s0.lat*D2R), P=function(la,lo){ return [(lo-s0.lon)*k*111320,(la-s0.lat)*111320]; }, br=s0.brg*D2R, vx=Math.sin(br), vy=Math.cos(br), out=[];
  (ways||[]).forEach(function(w){ for(var i=0;i<w.length-1;i++){ var a=P(w[i][0],w[i][1]), c=P(w[i+1][0],w[i+1][1]), ex=c[0]-a[0], ey=c[1]-a[1], den=vx*ey-vy*ex; if(Math.abs(den)<1e-9) continue;
      var t=(a[0]*ey-a[1]*ex)/den, u=(a[0]*vy-a[1]*vx)/den; if(t<0||t>s0.L+1||u<0||u>1) continue;
      out.push({d:t,land:(ex*vy-ey*vx)>0}); } });   /* στεριά αριστερά της ακτής: η γραμμή μπαίνει στα αριστερά της όταν cross(e,v) > 0 */
  return out.sort(function(x,y){ return x.d-y.d; }); }
/* depth 1.14.266 βήμα 1 (Dinos 13/12 10:32 «Ναι»): εκτός ΤΚΧ, όπου το OSM λέει νερό αλλά το πλέγμα (EMODnet ~115 m) λέει στεριά/άγνωστο κοντά στην ακτή,
   «εκτίμηση» από την ακτή (0 m) ως το πρώτο γνωστό βάθος, με φαρδιά ζώνη (±60 %), αντί για «Άγνωστο βάθος». Μόνο ως 300 m από την ακτή.
   Αν δεν υπάρχει γνωστό βάθος κοντά, μένει άγνωστο και η γραμμή πηγής λέει γιατί (s.estWhy). */
/* κανόνας OSM: η στεριά είναι αριστερά της φοράς της ακτογραμμής → νερό αν το σημείο είναι δεξιά του πλησιέστερου τμήματος */
function osmWater(L,la,lo){ var k=Math.cos(la*D2R), best=1e18, sg=0; L.forEach(function(ln){ for(var i=0;i+1<ln.length;i++){ var ax=(ln[i][1]-lo)*k, ay=ln[i][0]-la, bx=(ln[i+1][1]-lo)*k, by=ln[i+1][0]-la, dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/((dx*dx+dy*dy)||1e-18))), px=ax+t*dx, py=ay+t*dy, d2=px*px+py*py; if(d2<best){ best=d2; sg=dx*(-ay)-dy*(-ax); } } }); return best<1e17&&sg<0; }
function estShore(s,out){ s.estWhy=null; if(s.grid&&s.grid.dls) return; var n=out.length, i=0;
  while(i<n){ var q=out[i]; if(!(q.unk||q.z==null)||q.land){ i++; continue; }
    var a=i; while(i<n&&(out[i].unk||out[i].z==null)&&!out[i].land) i++; var b=i; /* [a,b) άγνωστο */
    var sh=a>0?out[a-1]:null, nx=b<n?out[b]:null, shoreBefore=a<=1||(sh&&(sh.land||sh.d<=12)); /* η ράμπα της ακτής φτάνει ως ~10 m */
    if(!shoreBefore) continue;
    if(sh&&!sh.land) sh=null; /* από την ακτή (0 m στην αρχή της γραμμής) */
    if(!nx&&s.grid){ for(var dd=s.L+10;dd<=300;dd+=10){ var pp=fwd(s.lat,s.lon,s.brg,dd), ee=gridDepth(s.grid,pp[0],pp[1]); if(ee!=null&&ee>0.5){ nx={d:dd,z:ee}; break; } } } /* πιο πέρα από τη γραμμή, ως 300 m */
    if(!s.osm||!s.osm.length){ s.estWhy=s.estWhy||'osm'; continue; } /* δεν ξέρουμε από το OSM ότι είναι νερό */
    var mid=out[Math.min(b-1,a+Math.floor((b-a)/2))]; if(!osmWater(s.osm,mid.lat,mid.lon)) continue; /* κατά το OSM στεριά (π.χ. όλη η γραμμή στη στεριά) */
    if(!nx||nx.z==null||nx.unk||nx.land||nx.d-(sh?sh.d:0)>300){ s.estWhy=s.estWhy||'far'; continue; }
    var d0=sh?sh.d:0, z1=Math.max(0.5,nx.z), D=nx.d-d0;
    for(var k=a;k<b;k++){ var f=(out[k].d-d0)/D, z=Math.max(0.2,z1*Math.pow(Math.max(0,f),0.8)); out[k].z=z; out[k].unk=false; out[k].src='est'; out[k].r=Math.max(1,z*0.6); out[k].lc=false; } } }
function osmLand(s0,out){ if(!s0.osm||!s0.osm.length||(s0.grid&&s0.grid.dls)) return; var X=osmCross(s0,s0.osm); if(!X.length) return; s0.osmN=X.length;
  out.forEach(function(q){ var st=null; for(var i=X.length-1;i>=0;i--){ if(X[i].d<=q.d){ st=X[i].land; break; } } if(st===null) st=!X[0].land;   /* πριν την πρώτη τομή: το αντίθετο */
    if(!st||q.src==='mine'||q.src==='sdb'||q.d===0) return; q.z=-0.5; q.unk=false; q.src='land'; q.k='land'; q.land=true; q.osm=1; }); }
/* fix4-1209 (κλίση ακτής, πρόταση 14:16 «Οκ» 17:43): η στεριά ανεβαίνει ομαλά από την άκρη του νερού ως ~0,9 m (όχι ίσιο «μπλοκ»).
   Μόνο σχήμα στο γράφημα (δεν είναι υψόμετρο)· τα βάθη του νερού ΔΕΝ αλλάζουν (ούτε τα 30/60/90 m). */
function slope(out,step){ var W=Math.max(1,Math.round(12/Math.max(1,step))), n=out.length;
  for(var i=0;i<n;i++){ if(!out[i].land) continue; var a=i; while(i<n&&out[i].land) i++; var b=i-1, wl=a>0&&!out[a-1].land, wr=b<n-1&&!out[b+1].land;
    for(var k=a;k<=b;k++){ var e=Math.min(wl?k-a+1:1e9,wr?b-k+1:1e9); if(e>=1e9) e=W; out[k].z=-Math.min(0.9,0.3+0.1*e*Math.max(1,step)); }
 } }
function unc(q){ return q.land?0:q.src==='mine'?0.3:q.src==='sdb'?Math.max(0.5,q.r||1.5):q.src==='cop'?Math.max(0.5,q.r||2.5):q.src==='est'?Math.max(1,q.r||(q.z||0)*0.6):q.src==='dls'?Math.max(0.8,(q.z||0)*0.1):Math.max(0.5,(q.z||0)*0.3); } /* dls: RMSE ΤΚΧ ~1–1,4 m (ATL24) */
function segments(P){ var seg=[], cur=null; P.forEach(function(q){ var k=q.k||'none'; if(q.z==null||q.unk) k='?'; if(!cur||cur.k!==k){ cur={k:k,a:q.d,b:q.d}; seg.push(cur); } else cur.b=q.d; }); return seg; }
function defaultBrg(la,lo,g){ var X=window.AlkyonExposure;
  try{ if(X&&X.compute){ var r=X.compute(la,lo,{shift:false}); if(r&&r.dirs&&r.dirs.length&&r.coastKm<1.5){ var best=null; r.dirs.forEach(function(x){ if(!best||x.km>best.km) best=x; }); if(best&&best.km>0.5) return best.deg; } } }catch(e){}
  if(g){ var bb=0, bd=-1e9; for(var b=0;b<360;b+=15){ var p=fwd(la,lo,b,300), z=gridDepth(g,p[0],p[1]); if(z!=null&&z>bd){ bd=z; bb=b; } } if(bd>0) return bb; }
  return 0; }
function lvlAt(t){ var M2=st&&st.mar; if(!M2||!M2.lv||!M2.lv.length) return 0; var i=Math.floor(t), f=t-i, a=M2.lv[i], b=M2.lv[Math.min(i+1,M2.lv.length-1)]; if(a==null) return 0; if(b==null) return a; return a+(b-a)*f; }
/* ---------- sect-a 1.14.226 (Πακέτο 3, Dinos 9/12 12:26–12:37 / 14:16): ώρα ως +24 h, φως, θολότητα, απαγορεύσεις, ασφάλεια, «Έπιασα εδώ» ---------- */
function arrAt(A,t){ if(!A||!A.length) return null; var i=Math.max(0,Math.min(A.length-1,Math.floor(t))), f=t-i, a=A[i], b=A[Math.min(i+1,A.length-1)]; if(a==null) return b; if(b==null) return a; return a+(b-a)*f; }
function hsAt(t){ var M2=st&&st.mar; if(!M2) return null; var v=arrAt(M2.hsA,t||0); return v!=null?v:(t?null:M2.hs); }
function wdAt(t){ var M2=st&&st.mar; if(!M2||!M2.wdA||!M2.wdA.length) return null; var v=M2.wdA[Math.max(0,Math.min(M2.wdA.length-1,Math.round(t||0)))]; return v; }
/* πρόγνωση της ώρας (σύννεφα, Δείκτης) μόνο αν η αποθηκευμένη πρόγνωση είναι για μέρος ≤ 30 km από τη γραμμή */
function fcNear(){ try{ var c=ls.get('alkyon-fc7',null), fc=c&&c.fc; if(!fc||!fc.days) return null; var pl=(ls.get('alkyon-places',[])||[]).concat([B.lastPos&&B.lastPos()?{id:'gps',lat:B.lastPos().lat,lon:B.lastPos().lon}:null]).filter(Boolean).filter(function(q){ return q.id===c.id; })[0];
  if(pl&&hav(pl.lat,pl.lon,st.lat,st.lon)>30000) return null; return fc; }catch(e){ return null; } }
/* sect-ux3 Α (Dinos 10/12 17:45 «πρέπει αυτόματα να παίρνει τον καιρό αυτού του σημείου»): πρόγνωση για ΤΟ ΣΗΜΕΙΟ της Τομής
   (ίδια πηγή με την Πρόγνωση, μνήμη ανά κελί 0,05° για 1 ώρα). Χωρίς σήμα: η πρόγνωση του μέρους σου (αν είναι ως 30 km). */
var FCP={};
function fcKey(la,lo){ return (Math.round(la*20)/20).toFixed(2)+','+(Math.round(lo*20)/20).toFixed(2); }
function fcPoint(s){ var PF=window.PF; if(!s||!PF||!PF.getForecast) return; var k=fcKey(s.lat,s.lon), c=FCP[k]; if(!c) try{ c=(ls.get('alkyon-sect-fc',{})||{})[k]; if(c) FCP[k]=c; }catch(e){ c=null; }
  if(c&&Date.now()-c.t<3600e3&&c.fc){ s.fcPt=c.fc; s.fcSrc='pt'; s.fcH=null; return; }
  PF.getForecast(s.lat,s.lon,null,{days:2}).then(function(fc){ if(!fc||!fc.days) return; var o={t:Date.now(),fc:fc}; FCP[k]=o; try{ var all=ls.get('alkyon-sect-fc',{})||{}; all[k]=o; var ks=Object.keys(all).sort(function(a,b){ return all[b].t-all[a].t; }); ks.slice(6).forEach(function(x){ delete all[x]; }); ls.set('alkyon-sect-fc',all); }catch(e){}
    if(st!==s) return; s.fcPt=fc; s.fcSrc='pt'; s.fcH=null; recompute(); }).catch(function(){}); }
function hrsOf(fc){ var out=[]; (fc&&fc.days||[]).forEach(function(d){ (d.hours||[]).forEach(function(x){ var ms=Date.parse(x.t+'Z')-((fc.tz||0)*60000); if(isFinite(ms)) out.push({ms:ms,score:x.score,cloud:x.cloud,wind:x.wind,gust:x.gust,dir:x.dir}); }); }); return out; }
/* sect-ux3 Α: ΔΕΙΚΤΗΣ (score) πάντα από τον τόπο της Πρόγνωσης όπως πριν (κανένας βαθμός δεν αλλάζει)· από το σημείο μόνο άνεμος/ριπή/κατεύθυνση/σύννεφα */
function fcHours(){ if(st&&st.fcH) return st.fcH; var pl=fcNear(), pt=st&&st.fcPt; if(st) st.fcSrc=pt?'pt':(pl?'place':null); if(!pt&&!pl){ if(st) st.fcH=[]; return []; }
  var P=hrsOf(pl), out; if(!pt) out=P; else { out=hrsOf(pt).map(function(x){ var q=null, bd=1e15; P.forEach(function(y){ var d=Math.abs(y.ms-x.ms); if(d<bd){ bd=d; q=y; } }); x.score=q&&bd<=90*60000?q.score:null; return x; }); }
  if(st) st.fcH=out; return out; }
function fcAt(ms){ var best=null, bd=1e15; fcHours().forEach(function(x){ var d=Math.abs(x.ms-ms); if(d<bd){ bd=d; best=x; } }); return bd<=90*60000?best:null; }
function msAt(t){ return (st&&st.t0ms||Date.now())+(t||0)*3600000; }
function visAt(t){ var k=Math.round(t||0); if(st){ st.visC=st.visC||{}; if(k in st.visC) return st.visC[k]; } var v=visAt0(k); if(st) st.visC[k]=v; return v; }
function visAt0(t){ try{ if(!B.clarityEst) return null; var d=new Date(msAt(t)); return B.clarityEst(st.lat,st.lon,d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()),B.pad(d.getHours())+':00'); }catch(e){ return null; } }
function kdOf(vis){ return vis>0?Math.min(1,Math.max(0.03,1.5/vis)):0.1; } /* όπως το clarity.js: ορατότητα ≈ 1,5/Kd */
/* ουρανός τη στιγμή της μπάρας: ήλιος/φεγγάρι από το bitewx (ίδιο μοντέλο με το φως του ψαριού) */
function skyAt(t){ var ms=msAt(t), f=fcAt(ms), cl=f&&f.cloud!=null?+f.cloud:null, W=window.AlkyonBiteWx, m=null; try{ if(W&&W.moonLight) m=W.moonLight(ms,st.lat,st.lon,cl!=null?{t:cl}:null); }catch(e){}
  var sun=m?m.sun:null, ph=sun==null?'day':sun>6?(cl!=null&&cl>=70?'cloudy':'day'):sun>-6?'dusk':(m&&m.alt>0&&m.ill>=15?'moon':'dark');
  var vis=visAt(t); return {ms:ms,ph:ph,sun:sun,moonAlt:m?m.alt:null,ill:m?m.ill:null,light:m&&m.light!=null?m.light:(m?m.clear:null),cloud:cl,vis:vis,kd:kdOf(vis),score:f&&f.score!=null?f.score:null}; }
/* ανατολή/δύση ήλιου (−0,83°) και φεγγαριού (0°) στις επόμενες 24 ώρες, ανά 10′ */
function events(){ var W=window.AlkyonBiteWx, out=[]; if(!W||!W.moonLight) return out; var p=null;
  for(var k=0;k<=24*6;k++){ var ms=msAt(k/6), m=W.moonLight(ms,st.lat,st.lon,null), q={s:m.sun>-0.83,m:m.alt>0};
    if(p){ if(q.s!==p.s) out.push({t:k/6,k:q.s?'sr':'ss'}); if(q.m!==p.m) out.push({t:k/6,k:q.m?'mr':'ms',ill:m.ill}); } p=q; }
  return out; }
function zonesOn(){ var zz=[]; if(!B.zoneCheck||!st||!st.zReady) return zz; var n=30, cur=null;
  for(var i=0;i<=n;i++){ var d=st.L*i/n, p=fwd(st.lat,st.lon,st.brg,d), r=null; try{ r=B.zoneCheck(p[0],p[1]); }catch(e){}
    var bad=!!(r&&r.inside&&(!r.rule||r.rule.k==='ban')), key=bad?(r.z.n||'z'):null;
    if(bad&&cur&&cur.key===key){ cur.b=d; } else if(bad){ cur={key:key,a:Math.max(0,d-st.L/n/2),b:d,t:r.rule&&r.rule.t?r.rule.t:(r.z.n||'')}; zz.push(cur); } else cur=null; }
  zz.forEach(function(z){ z.b=Math.min(st.L,z.b+st.L/n/2); }); return zz; }
var SKYN={day:T('Μέρα','Day'),cloudy:T('Μέρα, συννεφιά','Day, cloudy'),dusk:T('Σούρουπο / χάραμα','Twilight'),moon:T('Νύχτα με φεγγάρι','Night with moon'),dark:T('Νύχτα χωρίς φεγγάρι','Night, no moon')};
function skyText(S,zb){ var a=[SKYN[S.ph]];
  if(S.ph==='moon'||S.ph==='dark') a[0]+=S.ill!=null?' · '+T('φεγγάρι ','moon ')+S.ill+'%'+(S.moonAlt!=null&&S.moonAlt<=0?T(' (κάτω από τον ορίζοντα)',' (below the horizon)'):''):'';
  if(S.cloud!=null) a.push(S.cloud<25?T('καθαρός ουρανός','clear sky'):S.cloud<70?T('λίγα σύννεφα','some cloud'):T('συννεφιά','overcast'));
  if(S.vis!=null) a.push(T('ορατότητα ~','visibility ~')+Math.round(S.vis)+' m ('+T('εκτίμηση','estimate')+')');
  if(zb>0&&B.lureLit&&S.sun!=null){ var lt=B.lureLit({sunAlt:S.sun,moonAlt:S.moonAlt,moonIll:S.ill,cloud:S.cloud,depth:zb,kd:S.kd}); if(lt) a.push(T('φως στον βυθό στα ','light on the seabed at ')+Math.round(lt.z)+' m: '+({bright:T('πολύ','plenty'),dim:T('λίγο','some'),dark:T('πολύ λίγο','very little'),vdark:T('σχεδόν καθόλου','almost none')})[lt.k]); }
  return a.join(' · '); }

/* ---------- ζωγραφική ---------- */
function rng(s){ return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
var BASE={land:['#8a7a52','#4f4a33'],sand:['#e2cea2','#9c8661'],cymo:['#dcc79a','#987f5b'],posi:['#a8936b','#5e5038'],rock:['#86826f','#3a403c'],other:['#9a9c92','#5f635c'],none:['#58636a','#3a4449'],'?':['#33414a','#22303a']};
function hx(c){ return [1,3,5].map(function(i){ return parseInt(c.substr(i,2),16); }); }
function mix(a,b,w){ var A=hx(a), Bc=hx(b); return 'rgb('+A.map(function(v,i){ return Math.round(v+(Bc[i]-v)*w); }).join(',')+')'; }
function paint(){ raf=0; if(!st||!cv||!pan||pan.hidden) return; var P=st.P||[]; if(!P.length) return;
  var dpr=Math.min(2,window.devicePixelRatio||1), W=cv.clientWidth||340, H=cv.clientHeight||220; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
  var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); var r=rng(Math.round(st.lat*1e5)^Math.round(st.lon*1e5)^Math.round(st.brg));
  var lvl=lvlAt(st.t||0), zs=P.map(function(q){ return q.z==null?0:q.z+lvl; }), zmax=Math.max(4,Math.max.apply(null,zs)*1.18) /* section-land: κλίμακα από τα γνωστά βάθη (όχι πάντα 10 m όταν υπάρχει «άγνωστο») */, big=st.mar&&st.mar.hi!=null&&st.mar.hi-st.mar.lo>=0.5;
  var pl=34, pr=8, pt=big?22:16, pb=18, top=big?Math.max(0.6,(st.mar.hi||0)+0.3):0.6;
  var X=function(d){ return pl+d/st.L*(W-pl-pr); }, Y=function(z){ return pt+(z+top)/(zmax+top)*(H-pt-pb); }, Hb=H-pb, sc=Y(1)-Y(0);
  c.fillStyle='#0b1c26'; c.fillRect(0,0,W,H);
  /* sect-a: χρώμα νερού από το φως της ώρας της μπάρας· σκουραίνει με το βάθος exp(−Kd·z), Kd από τη θολότητα (1,5/ορατότητα) */
  var S=st.sky||{ph:'day',kd:0.1}, WC={day:['#2b8fae','#16627d','#0a3346'],cloudy:['#4f7f8f','#2c5562','#122c36'],dusk:['#5a5a7a','#2c3550','#0e1626'],moon:['#1c3a5c','#10243c','#060f1c'],dark:['#0e1a26','#08111a','#03070b']}[S.ph]||['#2b8fae','#16627d','#0a3346'];
  var g=c.createLinearGradient(0,Y(-lvl),0,Hb); g.addColorStop(0,WC[0]); g.addColorStop(.5,WC[1]); g.addColorStop(1,WC[2]); c.fillStyle=g; c.fillRect(X(0),Y(-lvl),X(st.L)-X(0),Hb-Y(-lvl));
  var dg=c.createLinearGradient(0,Y(-lvl),0,Hb); [0,.25,.5,.75,1].forEach(function(f){ var z=f*zmax; dg.addColorStop(f,'rgba(2,10,16,'+(0.85*(1-Math.exp(-S.kd*z))).toFixed(3)+')'); }); c.fillStyle=dg; c.fillRect(X(0),Y(-lvl),X(st.L)-X(0),Hb-Y(-lvl));
  if(S.vis!=null&&S.vis<8){ c.fillStyle='rgba(98,112,64,'+Math.min(.35,(8-S.vis)/8*.35).toFixed(3)+')'; c.fillRect(X(0),Y(-lvl),X(st.L)-X(0),Hb-Y(-lvl));
    c.fillStyle='rgba(210,200,160,.28)'; for(var pq=0;pq<Math.round((8-S.vis)*14);pq++){ c.fillRect(X(0)+r()*(X(st.L)-X(0)),Y(-lvl)+r()*(Hb-Y(-lvl)),1.2,1.2); } }
  var RA=S.ph==='day'?.10:S.ph==='cloudy'?.04:S.ph==='dusk'?.03:S.ph==='moon'?Math.min(.09,Math.max(.015,(S.light||0)/300)):0, RC=S.ph==='moon'?'200,210,230':S.ph==='dusk'?'240,190,150':'150,215,240';
  c.save(); c.globalCompositeOperation='lighter'; for(var i=0;i<(RA?6:0);i++){ var x=X(0)+r()*(X(st.L)-X(0)), w=12+r()*30, rg=c.createLinearGradient(0,Y(0),0,Hb); rg.addColorStop(0,'rgba('+RC+','+RA+')'); rg.addColorStop(1,'rgba('+RC+',0)'); c.fillStyle=rg; c.beginPath(); c.moveTo(x,Y(-lvl)); c.lineTo(x+w,Y(-lvl)); c.lineTo(x+w*.4+50,Hb); c.lineTo(x-w*.3+50,Hb); c.closePath(); c.fill(); } c.restore();
  /* ζώνη ψαριού */
  if(st.band){ c.fillStyle='rgba(60,207,142,.15)'; c.fillRect(X(0),Y(st.band.a-lvl),X(st.L)-X(0),Y(st.band.b-lvl)-Y(st.band.a-lvl)); }
  /* πλημμυρίδα / άμπωτη */
  if(big){ c.fillStyle='rgba(127,208,255,.12)'; c.fillRect(X(0),Y(-st.mar.hi),X(st.L)-X(0),Y(-st.mar.lo)-Y(-st.mar.hi)); c.setLineDash([5,4]); c.strokeStyle='#7fd0ff'; c.lineWidth=1;
    [st.mar.hi,st.mar.lo].forEach(function(v){ c.beginPath(); c.moveTo(X(0),Y(-v)); c.lineTo(X(st.L),Y(-v)); c.stroke(); }); c.setLineDash([]); }
  var pts=P.map(function(q){ return {x:X(q.d),y:Y(q.z==null?zmax:q.z)}; });
  /* βυθός: χρώμα ανά τύπο με ομαλή μετάβαση (μέσος όρος γειτόνων) */
  var K=P.map(function(q){ return q.z==null||q.unk?'?':(q.k||(st.hab?'none':'sand0')); });
  for(i=0;i<P.length-1;i++){ var lo=Math.max(0,i-10), hi=Math.min(P.length-1,i+10), acc=[0,0,0,0,0,0], n=0;
    for(var j=lo;j<=hi;j++){ var kk=K[j]==='sand0'?'sand':K[j], b2=BASE[kk]||BASE.none, a1=hx(b2[0]), a2=hx(b2[1]); acc[0]+=a1[0]; acc[1]+=a1[1]; acc[2]+=a1[2]; acc[3]+=a2[0]; acc[4]+=a2[1]; acc[5]+=a2[2]; n++; }
    var yy=pts[i].y, gg=c.createLinearGradient(0,yy,0,Hb); gg.addColorStop(0,'rgb('+[acc[0],acc[1],acc[2]].map(function(v){ return Math.round(v/n); })+')'); gg.addColorStop(1,'rgb('+[acc[3],acc[4],acc[5]].map(function(v){ return Math.round(v/n); })+')');
    c.fillStyle=gg; c.fillRect(pts[i].x,yy,pts[i+1].x-pts[i].x+0.8,Hb-yy); }
  c.save(); c.beginPath(); c.moveTo(pts[0].x,Hb); pts.forEach(function(p){ c.lineTo(p.x,p.y); }); c.lineTo(pts[pts.length-1].x,Hb); c.closePath(); c.clip();
  /* άμμος (πρόταση ChatGPT 9/12: κυματισμοί παράλληλοι στην κλίση, φωτεινές κορυφές, σκιές στα βαθουλώματα) */
  for(var off=3;off<Hb;off+=5){ ['rgba(255,235,190,.22)','rgba(105,79,49,.18)'].forEach(function(col,ci){ c.beginPath(); var on=false;
      for(var q=0;q<pts.length;q++){ var kk2=K[q]; if(kk2!=='sand'&&kk2!=='cymo'&&kk2!=='sand0'&&kk2!=='posi'){ on=false; continue; } var y2=pts[q].y+off+ci*1.4+Math.sin(P[q].d*0.9+off)*1.1; on?c.lineTo(pts[q].x,y2):c.moveTo(pts[q].x,y2); on=true; }
      c.strokeStyle=col; c.lineWidth=1; c.stroke(); }); }
  /* κόκκοι / χαλίκι */
  for(i=0;i<P.length;i++){ var kd=K[i], nn=kd==='other'?4:kd==='?'?0:2; for(j=0;j<nn;j++){ var gx=pts[i].x+r()*3, gy=pts[i].y+3+Math.pow(r(),1.5)*(Hb-pts[i].y); c.fillStyle=kd==='other'?(r()<.5?'rgba(115,124,120,.8)':'rgba(177,176,160,.7)'):(r()<.5?'rgba(91,75,51,.3)':'rgba(255,239,201,.3)'); c.fillRect(gx,gy,kd==='other'&&r()<.1?2.2:1.1,1.1); } }
  /* άγνωστο βάθος: κοραλλί διαγράμμιση · χωρίς χαρτογράφηση: λεπτή γκρι */
  var LD=loadingNow(); (LD?['none']:['?','none']).forEach(function(kk3){ c.save(); c.beginPath(); var any=false; for(var q=0;q<P.length-1;q++){ if(K[q]!==kk3) continue; any=true; c.rect(pts[q].x,kk3==='?'?Y(-lvl):pts[q].y,pts[q+1].x-pts[q].x+0.8,Hb); }
    if(any){ c.clip(); c.strokeStyle=kk3==='?'?'rgba(239,125,87,.75)':'rgba(200,210,215,.25)'; c.lineWidth=kk3==='?'?1.5:1; for(var dd=-Hb;dd<W;dd+=kk3==='?'?8:7){ c.beginPath(); c.moveTo(dd,Hb); c.lineTo(dd+Hb,0); c.stroke(); } } c.restore(); });
  /* Dinos 14/12 03:02: η «εκτίμηση» κοντά στην ακτή δεν μοιάζει με πραγματικό βυθό — αχνή, με λεπτή διαγράμμιση και ετικέτα */
  (function(){ var ei=-1, ee=-1; c.save(); c.beginPath(); var any=false; for(var q=0;q<P.length-1;q++){ if(P[q].src!=='est'||P[q].z==null) continue; any=true; if(ei<0) ei=q; ee=q; c.rect(pts[q].x,pts[q].y,pts[q+1].x-pts[q].x+0.8,Hb); }
    if(any){ c.clip(); c.fillStyle='rgba(6,23,31,.55)'; c.fillRect(0,0,W,Hb); c.strokeStyle='rgba(230,241,242,.35)'; c.lineWidth=1; for(var dd=-Hb;dd<W;dd+=6){ c.beginPath(); c.moveTo(dd,Hb); c.lineTo(dd+Hb,0); c.stroke(); } } c.restore();
    if(any){ var ex=(pts[ei].x+pts[ee+1>pts.length-1?ee:ee+1].x)/2, ey=Hb-8, sp=Math.abs(pts[Math.min(pts.length-1,ee+1)].x-pts[ei].x), tx=T('εκτίμηση, όχι μέτρηση','estimate, not measured'); c.save(); c.font='700 12px system-ui,sans-serif'; if(c.measureText(tx).width+10>sp*1.6) tx=T('εκτίμηση','estimate'); var tw=c.measureText(tx).width+10; c.fillStyle='rgba(6,23,31,.85)'; c.fillRect(Math.max(2,ex-tw/2),ey-12,tw,16); c.fillStyle='#ffd27a'; c.textAlign='center'; c.fillText(tx,Math.max(2+tw/2,ex),ey); c.restore(); } })();
  var vg=c.createLinearGradient(0,0,0,Hb); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(4,16,22,.3)'); c.fillStyle=vg; c.fillRect(0,0,W,Hb); c.restore();
  /* ζώνη αβεβαιότητας */
  c.beginPath(); P.forEach(function(q,i2){ if(q.z==null||q.unk) return; var y3=Y(zs[i2]-lvl-unc(q)); c.lineTo(pts[i2].x,y3); }); for(i=P.length-1;i>=0;i--){ var q4=P[i]; if(q4.z==null||q4.unk) continue; c.lineTo(pts[i].x,Y(zs[i]-lvl+unc(q4))); } c.closePath(); c.fillStyle='rgba(255,255,255,.08)'; c.fill();
  c.beginPath(); pts.forEach(function(p,i5){ if(K[i5]==='?') return; i5?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y); }); c.strokeStyle='rgba(255,240,205,.4)'; c.lineWidth=1.2; c.stroke();
  /* βράχια: ογκόλιθοι πάνω στη γραμμή του βυθού */
  for(i=0;i<P.length;i++){ if(K[i]!=='rock'||r()>.22) continue; var bs=4+r()*7, bx=pts[i].x, by=pts[i].y+1; c.beginPath(); for(var p2=0;p2<9;p2++){ var aa=Math.PI*2*p2/9, rr=bs*(0.78+r()*0.3); c.lineTo(bx+Math.cos(aa)*rr*1.25,by+Math.sin(aa)*rr*0.8); } c.closePath();
    var bg=c.createRadialGradient(bx-bs*.5,by-bs*.55,bs*.1,bx,by,bs*1.4); bg.addColorStop(0,'#b5ae95'); bg.addColorStop(.45,'#77796c'); bg.addColorStop(1,'#2f3835'); c.fillStyle=bg; c.fill(); c.strokeStyle='rgba(25,32,30,.55)'; c.lineWidth=.8; c.stroke();
    if(r()<.5){ c.fillStyle='rgba(112,135,70,.9)'; c.beginPath(); c.ellipse(bx,by-bs*.65,bs*.5,bs*.2,0,0,7); c.fill(); } }
  /* ποσειδωνία (2 στρώσεις, νεκρά φύλλα στη ρίζα) και κυμοδόκεα (τούφες) */
  function blade(x,y,hh,w,lean,col){ c.beginPath(); c.moveTo(x-w/2,y); c.quadraticCurveTo(x-w/2+lean*.35,y-hh*.55,x+lean,y-hh); c.quadraticCurveTo(x+w/2+lean*.4,y-hh*.5,x+w/2,y); c.closePath(); c.fillStyle=col; c.fill(); }
  for(i=0;i<P.length;i++){ if(K[i]!=='posi') continue; if(r()<.4){ c.strokeStyle=r()<.5?'#755a3c':'#8a6c46'; c.lineWidth=1; c.beginPath(); c.moveTo(pts[i].x,pts[i].y+1); c.lineTo(pts[i].x+4+r()*4,pts[i].y+1+r()*2); c.stroke(); } }
  [[['#10302a','#163f32','#1b4a36'],2,1.05],[['#1f563d','#246447','#2d6e49','#397b52'],2,0.85]].forEach(function(Ly){ for(var q=0;q<P.length;q++){ if(K[q]!=='posi') continue; for(var n2=0;n2<Ly[1];n2++){ var hh=Math.max(5,sc*Ly[2])*(0.65+r()*0.55); blade(pts[q].x+r()*2,pts[q].y+1,hh,1.6+r()*1.2,(Math.sin(P[q].d*0.5)*.35+(r()-.2)*.5)*hh*.5,Ly[0][Math.floor(r()*Ly[0].length)]); } } });
  for(i=0;i<P.length;i++){ if(K[i]!=='cymo'||r()>.12) continue; for(var t2=0;t2<4;t2++){ var hc=Math.max(3,sc*0.35)*(0.6+r()*0.7); blade(pts[i].x+(r()-.5)*3,pts[i].y+1,hc,0.9,(r()-.5)*hc*.9,['#789d53','#a4b96a','#557b48'][Math.floor(r()*3)]); } }
  /* σπάει το κύμα */
  var hs=hsAt(st.t||0); if(hs!=null&&hs>0.1){ var lastX=null, sx0=null; for(i=0;i<P.length;i++){ if(P[i].z!=null&&!P[i].unk&&!P[i].land&&P[i].z>0&&zs[i]<1.3*hs&&P[i].d>0){ c.fillStyle='rgba(255,255,255,.7)'; c.fillRect(pts[i].x,Y(-lvl)-1,pts[Math.min(i+1,P.length-1)].x-pts[i].x+.6,3); if(hs>0.5){ c.fillStyle='rgba(150,130,90,.22)'; c.fillRect(pts[i].x,Y(-lvl)+1,pts[Math.min(i+1,P.length-1)].x-pts[i].x+.6,Math.max(4,Y(Math.min(zs[i],1.2*hs)-lvl)-Y(-lvl))); } /* sect-a: πιο θολή λωρίδα όπου σπάει κύμα > 0,5 m (εκτίμηση) */ lastX=pts[i].x; } }
    if(lastX!=null){ c.fillStyle='#fff'; c.font='600 12px system-ui,sans-serif'; c.textAlign='left'; var wbT='← '+T('σπάει το κύμα','waves break'), wbX=Math.min(lastX+4,W-90); c.fillText(wbT,wbX,Y(-lvl)+12); st.wbt={x:wbX,w:c.measureText(wbT).width,y:Y(-lvl)+12}; } else st.wbt=null; } else st.wbt=null;
  /* επιφάνεια */
  c.strokeStyle='#7fd0ff'; c.lineWidth=2.2; c.beginPath(); var sOn=false; for(i=0;i<P.length;i++){ if(P[i].land){ sOn=false; continue; } var sx=pts[i].x, sx2=i+1<P.length?pts[i+1].x:X(st.L); if(!sOn){ c.moveTo(sx,Y(-lvl)); sOn=true; } c.lineTo(i+1<P.length&&P[i+1].land?sx:sx2,Y(-lvl)); } c.stroke();
  /* ψάρια σου με βάθος, κοντά στη γραμμή */
  (st.fishOn||[]).forEach(function(f){ var fx=X(f.d), fy=Y(f.z); c.fillStyle='#ffd23f'; c.beginPath(); c.arc(fx,fy,3.5,0,7); c.fill(); c.strokeStyle='#06171f'; c.lineWidth=1; c.stroke(); });
  /* σημάδια */
  c.font='700 12px system-ui,sans-serif'; c.textAlign='center';
  ticks(st.L).forEach(function(m){ var q=P[Math.round(m/st.L*(P.length-1))]; if(!q) return; var xx=X(m); c.setLineDash([4,3]); c.strokeStyle='#ef7d57'; c.lineWidth=1.4; c.beginPath(); c.moveTo(xx,Y(-lvl)); c.lineTo(xx,q.land?Y(-lvl):q.z==null||q.unk?Y(zmax*0.45):Y(q.z)); c.stroke(); c.setLineDash([]);
    if(q.z==null||q.unk||q.land) return; c.fillStyle='#ef7d57'; c.beginPath(); c.arc(xx,Y(q.z),4.5,0,7); c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.2; c.stroke(); });
  /* section-land: ετικέτα «Στεριά» πάνω σε κάθε κομμάτι στεριάς */
  (function(){ var a2=-1; for(var q=0;q<=P.length;q++){ var on2=q<P.length&&P[q].land; if(on2&&a2<0) a2=q; if(!on2&&a2>=0){ var x1=pts[a2].x, x2=pts[q-1].x; if(x2-x1>28){ c.fillStyle='rgba(255,246,220,.9)'; c.font='700 12px system-ui,sans-serif'; c.textAlign='center'; c.fillText(T('Στεριά','Land'),(x1+x2)/2,Y(-lvl)+(Hb-Y(-lvl))*0.35); } a2=-1; } } })();
  if(K.indexOf('?')>=0){ var ui=K.indexOf('?'), ue=K.lastIndexOf('?'), ux=(pts[ui].x+pts[ue].x)/2; c.font='700 12px system-ui,sans-serif'; var tx=LD?T('Φόρτωση βάθους…','Loading depth…'):T('Άγνωστο βάθος εδώ','Depth unknown here'), tw=c.measureText(tx).width;
    c.fillStyle='rgba(6,23,31,.88)'; c.fillRect(Math.max(2,Math.min(W-tw-14,ux-tw/2-6)),Y(-lvl)+(H-pb-Y(-lvl))*0.4-12,tw+12,18); c.fillStyle='#fff'; c.fillText(tx,Math.max(8+tw/2,Math.min(W-tw/2-8,ux)),Y(-lvl)+(H-pb-Y(-lvl))*0.4+1); }
  /* section-land: η ζώνη του είδους γράφεται μόνο όταν φαίνεται στο γράφημα· αλλιώς «πιο βαθιά» */
  if(st.band&&st.band.a<zmax-0.2){ var bIn=true; c.fillStyle=bIn?'#3ccf8e':'rgba(60,207,142,.75)'; c.font=(bIn?'700 ':'600 ')+'11px system-ui,sans-serif'; c.textAlign='right'; var bnm=B.sectAim&&B.sectAim._nm?B.sectAim._nm(st.band.sp):st.band.sp, byT=Y(st.band.a-lvl);   /* sect-ux3 Β: όνομα στόχου στη γλώσσα σου, πάνω στο όριο της ζώνης */
    c.save(); c.strokeStyle='rgba(199,125,255,.9)'; c.setLineDash([4,3]); c.lineWidth=1.5; c.beginPath(); c.moveTo(pl,byT); c.lineTo(W-pr,byT); c.stroke(); c.restore(); c.fillStyle='#d7b0ff';
    if(Hb-pt>=80) c.fillText(T('ζώνη: ','band: ')+bnm+' '+st.band.a+'–'+st.band.b+' m ↓'+(bIn?'':T(' · πιο βαθιά',' · deeper')),W-pr-2,Math.max(pt+46,Math.min(Hb-6,byT-3))); }   /* fix-1211: κάτω από το «άνεμος ← N kn» (pt+4) — όχι πάνω του */
  /* sect-a: απαγορεύσεις για τον τρόπο/εποχή σου πάνω στη γραμμή (ίδιος έλεγχος με τον χάρτη) */
  (st.zz||[]).forEach(function(z){ c.fillStyle='rgba(230,60,60,.22)'; c.fillRect(X(z.a),pt-2,X(z.b)-X(z.a),Hb-pt+2); c.fillStyle='#ff6b6b'; c.fillRect(X(z.a),pt-2,X(z.b)-X(z.a),3); });
  /* sect-b: κίνδυνος κολλήματος (βράχια / απότομη κλίση) — κόκκινη λωρίδα στον πάτο */
  (st.sn||[]).forEach(function(x){ c.fillStyle='rgba(239,83,80,.85)'; c.fillRect(X(x.a),Hb-4,Math.max(2,X(x.b)-X(x.a)),4); });
  /* sect-b: πού πέφτει το δόλωμα (με τον άνεμο της ώρας) */
  if(st.cast){ var xl=X(Math.min(st.L,st.cast.x)); c.strokeStyle='#7fe3ff'; c.lineWidth=2; c.setLineDash([2,3]); c.beginPath(); c.moveTo(xl,pt); c.lineTo(xl,st.cast.z!=null?Y(st.cast.z-lvl):Y(-lvl)); c.stroke(); c.setLineDash([]);
    c.fillStyle='#7fe3ff'; c.beginPath(); c.moveTo(xl,Y(-lvl)-2); c.lineTo(xl-5,Y(-lvl)-11); c.lineTo(xl+5,Y(-lvl)-11); c.closePath(); c.fill();
    c.font='700 12px system-ui,sans-serif'; c.textAlign=xl>W-70?'right':'left'; c.fillText('~'+Math.round(st.cast.x)+' m',xl+(xl>W-70?-7:7),Y(-lvl)-4); }
  var wd0=window.AlkyonCast&&st.set!==false?windNow():null; if(wd0&&wd0.kn>=1){ var AC=window.AlkyonCast, wr0=AC.windRel(wd0.kn,wd0.dir,st.brg), ww0=AC.windWord?AC.windWord(wd0.dir,st.brg):null, ax=W-pr-44, ay=pt+6, ang=Math.atan2(wr0.cross,wr0.along), L0=13;
    /* sect-p1 P1-11: το βέλος δείχνει από πάνω προς τα πού φυσά ως προς τη ρίψη (→ ούριος, ← κόντρα, ↑/↓ πλάγιος) και γράφει τη λέξη, όχι μόνο το πρόσημο */
    c.save(); c.translate(ax,ay); c.rotate(ang); c.strokeStyle='#e8f4f8'; c.fillStyle='#e8f4f8'; c.lineWidth=2.2; c.beginPath(); c.moveTo(-L0,0); c.lineTo(L0-4,0); c.stroke(); c.beginPath(); c.moveTo(L0+2,0); c.lineTo(L0-6,-5); c.lineTo(L0-6,5); c.closePath(); c.fill(); c.restore();
    c.font='700 12px system-ui,sans-serif'; c.lineWidth=3; c.strokeStyle='rgba(6,23,31,.85)'; c.fillStyle='#e8f4f8'; c.textAlign='right'; var wt=(ww0&&WW[ww0]?WW[ww0]:T('άνεμος','wind'))+' · '+Math.round(wd0.kn)+' kn'; c.strokeText(wt,ax-L0-6,ay+4); c.fillText(wt,ax-L0-6,ay+4); st.windLab=wt; }
  /* sect-a: «Έπιασα εδώ» — επιλεγμένο σημείο */
  if(st.pick!=null){ var qp=P[Math.round(st.pick/st.L*(P.length-1))], xp=X(st.pick); c.strokeStyle='#ffd23f'; c.lineWidth=2; c.setLineDash([3,3]); c.beginPath(); c.moveTo(xp,Y(-lvl)); c.lineTo(xp,qp&&qp.z!=null&&!qp.unk?Y(qp.z):Hb); c.stroke(); c.setLineDash([]); if(qp&&qp.z!=null&&!qp.unk){ c.fillStyle='#ffd23f'; c.beginPath(); c.arc(xp,Y(qp.z),5,0,7); c.fill(); } }
  /* cop-sect: θερμοκλινές (λωρίδα) + θερμοκρασία δίπλα στον άξονα βάθους */
  if(st.cop&&st.cop.P){ var cpP=st.cop.P, th=st.cop.th, Uu=window.AlkyonUnits, ft=function(t){ return Uu&&Uu.temp?Uu.temp(t,1):B.num(t,1)+'°'; };
    if(th&&th.top<zmax){ var y1=Y(th.top-lvl), y2=Y(Math.min(zmax,th.bot)-lvl); c.fillStyle='rgba(239,125,87,.13)'; c.fillRect(pl,y1,W-pl-pr,Math.max(2,y2-y1)); c.strokeStyle='rgba(239,125,87,.55)'; c.lineWidth=1; c.setLineDash([5,4]); c.beginPath(); c.moveTo(pl,y1); c.lineTo(W-pr,y1); c.stroke(); c.setLineDash([]);
      c.fillStyle='#ef9a7a'; c.font='600 12px system-ui,sans-serif'; c.textAlign='left'; c.fillText(T('θερμοκλινές','thermocline'),pl+4,Math.min(Hb-3,y1+11)); }
    /* sect-aim 1.14.236 (Dinos 9/12 22:30): θερμοκλινές πιο βαθιά από τη θάλασσα της εικόνας → όχι ετικέτα πάνω στο γράφημα (μένει στις λεπτομέρειες) */
    c.font='9px system-ui,sans-serif'; c.textAlign='right'; c.fillStyle='#ef9a7a'; var tPrev=null; [0,0.5,1].forEach(function(fz){ var zz=fz*zmax*0.92; if(zz>cpP[cpP.length-1].d) return; var tv=tAtD(cpP,zz); if(tv==null||(tPrev!=null&&Math.abs(tv-tPrev)<0.3)) return; tPrev=tv; c.fillText(ft(tv),W-pr-2,Y(zz-lvl)+(fz===0?24:3)); }); }
  /* άξονες */
  c.fillStyle='#9db3bf'; c.font='10px system-ui,sans-serif'; c.textAlign='right'; var stp=zmax>40?10:zmax>16?5:zmax>8?2:1; for(var dz=0;dz<=zmax;dz+=stp*2) c.fillText(String(dz),pl-4,Y(dz-lvl)+3);
  [0].concat(ticks(st.L)).concat([st.L]).forEach(function(m){ c.textAlign=m===st.L?'right':'center'; c.fillText(m+(m===st.L?' m':''),m===st.L?W-2:X(m),H-5); });
  if(B.sectAim) try{ B.sectAim.chart(c,{X:X,Y:Y,lvl:lvl,pt:pt,Hb:Hb,W:W,H:H,pl:pl,pr:pr,zmax:zmax}); }catch(e){}
}
function req(){ if(!raf) raf=requestAnimationFrame(paint); }

/* ---------- χάρτης ---------- */
function drawMap(){ if(!st||!map||!window.L) return; if(!lay) lay=L.layerGroup().addTo(map); lay.clearLayers(); mk={};
  var end=fwd(st.lat,st.lon,st.brg,st.L);
  /* βεντάλια: κάθε 15°, πόσο μακριά φτάνει το βάθος 10 m (γαλάζιο = κοντά) */
  if(st.grid&&!(B.sectAim&&B.sectAim.dim&&B.sectAim.dim())){ /* sect-ui: χωρίς βεντάλια όταν δείχνει τη βολή (ChatGPT 10/12: λιγότερα στον χάρτη) */ for(var b=0;b<360;b+=15){ var reach=null; for(var d=10;d<=st.L;d+=st.L/30){ var p=fwd(st.lat,st.lon,b,d), z=gridDepth(st.grid,p[0],p[1]); if(z!=null&&z>=10){ reach=d; break; } }
      var dim=B.sectAim&&B.sectAim.dim&&B.sectAim.dim(), col=dim?'rgba(150,170,180,.14)':reach==null?'rgba(150,160,170,.35)':reach<st.L*0.55?'rgba(90,210,235,.8)':'rgba(90,210,235,.35)', q=fwd(st.lat,st.lon,b,st.L*0.75);
      L.polyline([[st.lat,st.lon],q],{color:col,weight:reach!=null&&reach<st.L*0.55?2.5:1.5,interactive:false}).addTo(lay); } }
  var aimOn=!!(B.sectAim&&B.sectAim.dim&&B.sectAim.dim()); mk.line=L.polyline([[st.lat,st.lon],end],{color:'#ef7d57',weight:aimOn?3:5,opacity:aimOn?.8:.95,interactive:false}).addTo(lay); mk.ticks=[];
  ticks(st.L).forEach(function(m){ var p=fwd(st.lat,st.lon,st.brg,m); mk.ticks.push([m,L.marker(p,{interactive:false,icon:L.divIcon({className:'sctk',html:'<i></i><b>'+m+' m</b>',iconSize:[10,10],iconAnchor:[5,5]})}).addTo(lay)]); });
  /* sect-aim 1.14.236 (Dinos 9/12 22:30): η θέση σου σέρνεται με την Τομή ανοιχτή (ίδιος κοινός κώδικας B.touchDrag)· η Τομή ξαναϋπολογίζεται στο άφημα */
  var me=mk.me=L.marker([st.lat,st.lon],{keyboard:false,bubblingMouseEvents:false,title:T('Σύρε για να μετακινήσεις τη θέση σου','Drag to move your position'),icon:L.divIcon({className:'scme scmed',html:'<i></i>',iconSize:[44,44],iconAnchor:[22,22]})}).addTo(lay); meBind(me.getElement());
  var hd=mk.hd=L.marker(end,{draggable:false,keyboard:false,bubblingMouseEvents:false,title:T('Σύρε για να γυρίσεις τη γραμμή','Drag to turn the line'),icon:L.divIcon({className:'schd',iconSize:[34,34],iconAnchor:[17,17]})}).addTo(lay);
  hdBind(hd.getElement()); landMk(); if(B.sectAim) try{ B.sectAim.map(lay); }catch(e){} }
/* quick-1209 (Dinos 9/12 12:14, βίντεο Android): η λαβή κινούσε και τον χάρτη στο Android WebView. Μοτίβο pin-hold (map-view.js 2/12):
   δικό μας σύρσιμο (pointer events), map.dragging.disable() στην αρχή και ΠΑΝΤΑ enable() στο τέλος / ακύρωση / κλείσιμο της Τομής. */
function meBind(el){ if(!el||!B.touchDrag) return;
  B.touchDrag(map,el,{start:function(){ mk.meOff=B.touchDrag.cancel; el.classList.add('dr'); setDrag(true); },
    move:function(dx,dy,p){ if(!st||!map||!mk.me) return; var ll=map.containerPointToLatLng(scr2cp(p.x,p.y));   /* sect-rot */ mk.me.setLatLng(ll); mk.meLL=ll; },
    end:function(){ mk.meOff=null; el.classList.remove('dr'); setDrag(false); var ll=mk.meLL; mk.meLL=null; if(!st||!ll) return; if(hav(st.lat,st.lon,ll.lat,ll.lng)<3){ drawMap(); return; } moveTo(ll.lat,ll.lng); }, tap:function(){ mk.meOff=null; el.classList.remove('dr'); setDrag(false); }}); }
/* νέα θέση με την Τομή ανοιχτή: ίδια κατεύθυνση, κλίμακα, στόχοι και ώρα */
function moveTo(lat,lon){ if(!st) return; var o={brg:st.brg,keepT:st.t||0,tg:st.tg}; open(lat,lon,o); }
function hdBind(el){ if(!el||!B.touchDrag) return; /* pin-drag 1.14.233: ίδιος κοινός κώδικας με το σημάδι του χάρτη και τον Χάρακα (B.touchDrag) */
  B.touchDrag(map,el,{start:function(){ mk.hdOff=B.touchDrag.cancel; }, /* sect-ui2: η λαβή γυρίζει γύρω από σένα — το φύλλο μένει ίδιο (βίντεο 0:44) */
    move:function(dx,dy,p){ if(!st||!map) return; var ll=map.containerPointToLatLng(scr2cp(p.x,p.y));   /* sect-rot */ setBrg(bearing(st.lat,st.lon,ll.lat,ll.lng),true); },
    end:function(){ mk.hdOff=null; place(); }, tap:function(){ mk.hdOff=null; }}); }
/* 1.14.215 (Dinos 9/12 08:21: καθυστέρηση στο γύρισμα, τα 30/60/90 δεν ακολουθούσαν): γραμμή, σημάδια και λαβή μετακινούνται αμέσως·
   η τομή ξαναϋπολογίζεται μία φορά ανά καρέ (requestAnimationFrame), όχι σε κάθε κίνηση */
var mk={}, rcf=0;
function landMk(){ if(!st||!lay||!window.L) return; if(mk.land){ try{ lay.removeLayer(mk.land); }catch(e){} mk.land=null; } var cr=st.cast; if(!cr) return; var p=fwd(st.lat,st.lon,st.brg,Math.min(st.L,cr.x)); if(Math.abs(cr.y)>=1) p=fwd(p[0],p[1],(st.brg+(cr.y>0?90:270))%360,Math.abs(cr.y));
  mk.land=L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'scland',html:'<i></i><b>~'+Math.round(cr.x)+' m</b>',iconSize:[12,12],iconAnchor:[6,6]})}).addTo(lay); }
function place(){ if(!st||!mk.line) return; landMk(); var end=fwd(st.lat,st.lon,st.brg,st.L); mk.line.setLatLngs([[st.lat,st.lon],end]);
  (mk.ticks||[]).forEach(function(t){ t[1].setLatLng(fwd(st.lat,st.lon,st.brg,t[0])); }); if(mk.hd&&!mk.drag) mk.hd.setLatLng(end); if(B.sectAim) try{ B.sectAim.map(lay); }catch(e){} }
function setBrg(b,live){ if(!st) return; st.brg=(b+360)%360; if(!mk.line) drawMap(); else place();
  if(live){ var dh=pan&&pan.querySelector('.scdir'); if(dh) dh.textContent=dirTxt(st.brg); if(!rcf) rcf=requestAnimationFrame(function(){ rcf=0; recompute(); }); } else recompute(); }
function recompute(){ if(!st) return; st.P=profile(st); var P=st.P; st.zz=zonesOn();
  st.sky=skyAt(st.t||0);
  st.fishOn=(st.mine&&st.mine.fish||[]).map(function(f){ var best=null; P.forEach(function(q){ var r=hav(q.lat,q.lon,f.lat,f.lon); if(r<=20&&(!best||r<best.r)) best={r:r,d:q.d}; }); return best?{d:best.d,z:+f.depth,sp:f.species}:null; }).filter(Boolean);
  info(); req(); if(lay&&B.sectAim) try{ B.sectAim.map(lay); }catch(e){} }   /* sect-turn 1.14.241 (βίντεο 10/12 16:44): η καρφίτσα/ετικέτα του χάρτη με τη ΝΕΑ γραμμή (πριν έμενε η παλιά θέση/βάθος μετά το «Γύρνα εκεί») */

/* ---------- πάνελ ---------- */
function bandOf(){ try{ var R=B.seafloor&&B.seafloor.range&&B.seafloor.range(); if(R&&R.sp&&R.b>R.a) return {a:R.a,b:R.b,sp:R.sp}; }catch(e){} return null; }
function info(){ if(!pan||!st) return; info0(); if(B.sectAim) try{ B.sectAim.info(pan); }catch(e){} if(B.polishWalk) try{ B.polishWalk(pan); }catch(e){} }
function info0(){ if(!pan||!st) return; var P=st.P||[], hd=pan.querySelector('.scdir'), ls2=pan.querySelector('.scsegs'), mk=pan.querySelector('.scmk'), src=pan.querySelector('.scsrc'), lv=pan.querySelector('.sclv');
  if(hd) hd.textContent=dirTxt(st.brg);
  var lvl=lvlAt(st.t||0);
  if(mk) mk.replaceChildren.apply(mk,ticks(st.L).map(function(m){ var q=P[Math.round(m/st.L*(P.length-1))]; return h('span',{class:'scm'},h('b',{text:m+' m →'}),' ',q&&q.land?T('στεριά','land'):q&&q.z!=null&&!q.unk?fmtD(q.z+lvl)+(q.k&&q.k!=='none'?' · '+KN[q.k]:''):loadingNow()?'…':T('άγνωστο','unknown')); }));
  if(ls2){ var sg=zonesOf(P).filter(function(x){ return x.k!=='none'; });   /* sect-ux3 Α: ίδια όρια με «Συνήθως συχνάζουν» και τα ⚠ */
    ls2.replaceChildren(h('b',{text:T('Τι υπάρχει στη γραμμή','What is on the line')}),
      st.hab===undefined?h('small',{text:T('τύπος βυθού: φορτώνει…','seabed type: loading…')}):!sg.length?h('small',{text:st.hab?st.hab.share?habNo(P):T('δεν έχει χαρτογραφηθεί τύπος βυθού εδώ','no seabed type mapped here'):T('είδος βυθού: ο χάρτης δεν απαντά, ξαναδοκιμάζω','seabed type: map not answering, retrying')}):null);
    sg.slice(0,4).forEach(function(x){ ls2.append(h('span',{class:'scs'},h('i',{class:'sck k-'+x.k}),KN[x.k]+' '+Math.round(x.a)+'–'+Math.round(x.b)+' m')); }); }
  if(src){ var nm=P.filter(function(q){ return q.src==='mine'; }).length, unk=P.some(function(q){ return q.unk; });
    src.textContent=T('Ενδεικτικό · βάθος: ','Indicative · depth: ')+(nm?T('τα δικά σου μαζί με ','yours together with '):'')+(st.grid&&st.grid.dls?T('ΤΚΧ (ισοβαθείς) + δορυφόρος ως 10 m, μετά EMODnet · δοκιμαστικό','DLS (isobaths) + satellite to 10 m, then EMODnet · trial'):(P.some(function(q){ return q.src==='sdb'; })||(st.grid&&st.grid.sdb)?T('δορυφόρος (10 m, Sentinel-2 + ICESat-2) ως '+SDB_MAX+' m, μετά ','satellite (10 m, Sentinel-2 + ICESat-2) to '+SDB_MAX+' m, then '):'')+(function(){ var C=P.filter(function(q){ return q.src==='cop'; }); if(!C.length) return ''; var e=Math.round(C.reduce(function(a,q){ return a+(q.r||2.5); },0)/C.length*10)/10; return T('Copernicus (100 m) ως 20 m, ±'+String(e).replace('.',',')+' m, μετά ','Copernicus (100 m) to 20 m, ±'+e+' m, then '); })()+(st.grid&&!st.grid.blank?'EMODnet (~115 m)':st.grid?T('πιο βαθιά: χωρίς χάρτη βάθους εδώ','deeper: no depth chart here'):T('χωρίς χάρτη βάθους εδώ','no depth chart here')))+(P.some(function(q){ return q.src==='est'; })?T(' · κοντά στην ακτή: εκτίμηση (±60 %)',' · near the shore: estimate (±60%)'):st.estWhy==='far'?T(' · κοντά στην ακτή άγνωστο: κανένα γνωστό βάθος ως 300 m',' · near the shore unknown: no known depth within 300 m'):st.estWhy==='osm'?T(' · κοντά στην ακτή άγνωστο: δεν φόρτωσε η ακτογραμμή',' · near the shore unknown: coastline did not load'):'')+(P.some(function(q){ return q.src==='cop'; })?' · Generated using E.U. Copernicus Marine Service Information':'')+(st.hab?' · '+T('τύπος: ','type: ')+(st.hab.cy?T('ΤΑΘΕ Κύπρου (100 m, EMODnet Seabed Habitats, CC BY 4.0, επεξεργασία Alkyon)','DFMR Cyprus (100 m, EMODnet Seabed Habitats, CC BY 4.0, modified by Alkyon)'):st.hab.gr?T('λιβάδια ΕΛΚΕΘΕ + EUSeaMap','HCMR seagrass + EUSeaMap'):'EUSeaMap'):'')+(st.osmN&&P.some(function(q){ return q.osm; })?T(' · ακτή: © OpenStreetMap',' · coastline: © OpenStreetMap'):'')+(unk?T(' · διαγράμμιση = άγνωστο βάθος',' · hatching = depth unknown'):'')+(st.L>300?T(' · μακριά από την ακτή μόνο χοντρικά',' · far out only rough'):''); }
  if(lv){ var lm0=lv.querySelector('.sclvm'); if(lm0) lm0.textContent=''; st.sky=skyAt(st.t||0);   /* review: όχι στάθμη/κύμα από προηγούμενο σημείο */ var M2=st.mar, tt=st.t||0, hsT=hsAt(tt), when=tt?T('σε +','at +')+(Math.round(tt*4)/4).toString().replace('.',EN?'.':',')+' h':T('τώρα','now');
    var txt=T('Ώρα ','Time ')+when+' ('+new Date(tt?msAt(tt):Date.now()).toTimeString().slice(0,5)+')';   /* sect-ux3 Α: «τώρα» = η πραγματική ώρα */
    if(M2&&M2.lv&&M2.lv.length>=2){ var nxt=lvlAt(Math.min(tt+1,M2.lv.length-1)), tr=nxt>lvl+0.005?T('ανεβαίνει','rising'):nxt<lvl-0.005?T('πέφτει','falling'):T('σταθερή','steady');
      var lvx=T('στάθμη ','level ')+(lvl>=0?'+':'')+(Math.round(lvl*100)/100).toString().replace('.',EN?'.':',')+' m'+T(' (από τη μέση)',' (from mean)')+' · '+tr+(hsT!=null?' · '+T('κύμα ','waves ')+(Math.round(hsT*10)/10).toString().replace('.',EN?'.':',')+' m':''); var lm=lv.querySelector('.sclvm'); if(lm) lm.textContent=lvx; }   /* fix-1211: στάθμη/κύμα κάτω από τη μπάρα, ώστε η ώρα + Δείκτης να είναι κολλητά στο γράφημα */
    var ix=idxInfo(tt); txt=txt.replace(')',')'+' · '+(ix?T('Δείκτης ','Index ')+ix.now+(ix.best?' · '+T('καλύτερη ','best ')+ix.best.hm+' ('+ix.best.v+')':''):(fcNear()?T('Δείκτης: φορτώνει…','Index: loading…'):T('Δείκτης: μόνο ως 30 km από τον τόπο της Πρόγνωσης','Index: only within 30 km of your Forecast place'))));   /* fix-1211: όχι σιωπηλό κενό */
    lv.querySelector('.sclvt').textContent=txt;
    var deep=0; P.forEach(function(q){ if(q.z!=null&&!q.unk&&!q.land&&q.z>deep) deep=q.z; });
    var sk=pan.querySelector('.scsky'); if(sk) sk.textContent=skyText(st.sky,Math.round(deep));
    var ev=lv.querySelector('.scev'); if(ev&&ev.dataset.k!==String(st.t0ms)){ ev.dataset.k=String(st.t0ms); ev.replaceChildren(); var EVN={sr:['☀↑',T('ανατολή ηλίου','sunrise')],ss:['☀↓',T('δύση ηλίου','sunset')],mr:['☾↑',T('ανατολή φεγγαριού','moonrise')],ms:['☾↓',T('δύση φεγγαριού','moonset')]};
      var lastT=-9, row=0; events().forEach(function(x){ var e2=EVN[x.k], hm=new Date(msAt(x.t)).toTimeString().slice(0,5); row=x.t-lastT<2.2?1-row:0; lastT=x.t; ev.append(h('span',{class:'sce '+x.k+(row?' r2':''),style:'left:'+(x.t/24*100).toFixed(1)+'%',title:e2[1]+' '+hm,'aria-label':e2[1]+' '+hm},h('i',{'aria-hidden':'true'}),h('b',{text:(x.k==='sr'||x.k==='mr'?'↑':'↓')+hm}))); }); }
    var ic=lv.querySelector('.scidx'); if(ic) idxCurve(ic); }
  /* sect-ux3 Β: υπόμνημα κάτω από το γράφημα — μόνο ό,τι φαίνεται (τύποι βυθού της γραμμής, ζώνη στόχου, πτώση) */
  var lg=pan.querySelector('.scleg'); if(lg){ var ks=[]; try{ zonesOf(P).forEach(function(z){ if(z.k&&ks.indexOf(z.k)<0) ks.push(z.k); }); }catch(e){}
    var it=ks.slice(0,5).map(function(k){ return h('span',null,h('i',{class:'sck k-'+k}),cap1(KN[k]||KN.none)); });
    if(st.band) it.push(h('span',null,h('i',{class:'sclg-band'}),T('ζώνη στόχου','target band')));
    if(B.sectAim&&B.sectAim.dim&&B.sectAim.dim()) it.push(h('span',null,h('i',{class:'sclg-land'}),T('πέφτει','lands')));
    lg.hidden=!it.length; lg.replaceChildren.apply(lg,it); }
  var wn=pan.querySelector('.scwarn'); if(wn){ var W2=[], lim=B.limits?B.limits():null, hsN=hsAt(st.t||0), wdN=wdAt(st.t||0);
    (st.zz||[]).forEach(function(z){ W2.push('⛔ '+Math.round(z.a)+'–'+Math.round(z.b)+' m: '+(z.t||T('απαγόρευση για τον τρόπο ψαρέματός σου','restricted for your way of fishing'))); });
    /* sect-a: ασφάλεια βράχου — μόνο σύγκριση με τα ΔΙΚΑ ΣΟΥ όρια (B.limits), χωρίς αυτόματο κόφτη */
    if(!loadingNow()&&lim&&hsN!=null&&wdN!=null&&P.length&&P[0].z===0&&hsN>(+lim.wave||0)){ var df=Math.abs(((wdN-st.brg)+540)%360-180); if(df<=70) W2.push('⚠ '+T('κύματα ~','waves ~')+(Math.round(hsN*10)/10).toString().replace('.',EN?'.':',')+' m '+T('από ','from ')+COMP16[Math.round(wdN/22.5)%16]+T(' (πάνω από το όριό σου ',' (above your limit ')+lim.wave+' m) · '+T('ο βράχος βρέχεται','the rock gets wet')); }
    wn.hidden=!W2.length; wn.replaceChildren.apply(wn,W2.map(function(t2){ return h('p',{text:t2}); })); }
  var cpEl=pan.querySelector('.sccop'); if(cpEl){ var ct=copText(); cpEl.hidden=!ct; cpEl.textContent=ct||''; }
  zonesBox(); castBox(); st.sn=loadingNow()?[]:snags(); /* sect-load: κόλλημα/κλίση όχι πριν φορτώσει το βάθος */ var sn=pan.querySelector('.scsnag'); if(sn){ sn.hidden=!st.sn.length; sn.replaceChildren.apply(sn,st.sn.slice(0,3).map(function(x){ return h('p',{text:'⚠ '+(x.rock?T('βράχια ','rocks '):x.some?T('ίσως βράχια ','maybe rocks '):T('απότομη κλίση ','steep slope '))+Math.round(x.a)+'–'+Math.round(x.b)+' m: '+T('κίνδυνος να κολλήσει · στο μάζεμα κράτα ψηλά','snag risk · keep it high on the retrieve')}); })); }
  var cb2=pan.querySelector('.sccaught'); if(cb2) cb2.textContent=T('Έπιασα εδώ','I caught here')+(st.pick!=null?' · '+st.pick+' m':'');
  var bd=pan.querySelector('.scband'); if(bd) bd.textContent=st.band?(B.sectAim&&B.sectAim._nm?B.sectAim._nm(st.band.sp):st.band.sp)+' '+st.band.a+'–'+st.band.b+' m':T('+ ψάρι-στόχος','+ target fish');
  var scb=pan.querySelector('.scscb'); if(scb) scb.textContent=st.L+' m ▾';
  pan.querySelectorAll('.scsc .chip').forEach(function(x){ x.classList.toggle('on',+x.dataset.l===st.L); x.setAttribute('aria-pressed',String(+x.dataset.l===st.L)); });
  var cb=pan.querySelector('.sccomp'); if(cb){ cb.classList.toggle('on',!!compass); cb.setAttribute('aria-pressed',String(!!compass)); } }
/* ---------- sect-b 1.14.227 (Πακέτο 4): σετ, άνεμος, ρίψη, βάρος, βύθισμα, κόλλημα, αποθήκευση ---------- */
function tk(){ try{ return B.store.raw('tackle').filter(function(x){ return x&&!x.deleted; }); }catch(e){ return []; } }
function sets(){ return tk().filter(function(x){ return x.type==='set'; }); }
function memOf(set){ var all=tk(), o={}; (set&&set.members||[]).forEach(function(id){ var x=all.filter(function(y){ return y.id===id; })[0]; if(x&&!o[x.type]) o[x.type]=x; }); return o; }
function rodLen(rod){ if(!rod) return null; if(rod.len>0) return +rod.len; var t=[rod.spec,rod.name].join(' '), m=/(\d[.,]\d{1,2})\s*m\b/.exec(t)||/(\d{3})\s*cm/.exec(t); if(!m) return null; var v=parseFloat(m[1].replace(',','.')); return v>100?v/100:v; }
function lastShoreSet(){ var S=sets(), ids={}; S.forEach(function(x){ ids[x.id]=x; }); var best=null;
  try{ B.store.raw('bites').forEach(function(b){ if(b.deleted||b.prof!=='shore'||!b.tk) return; b.tk.forEach(function(id){ if(ids[id]&&(!best||(b.date+b.time)>(best.k))) best={k:b.date+b.time,s:ids[id]}; }); }); }catch(e){}
  return best?best.s:null; }
/* sect-fix 19: χωρίς επιλογή → το σετ της τελευταίας ψαριάς από ακτή, αλλιώς ένα σετ που μοιάζει ακτής (καλάμι ≥ 3,3 m ή ≥ 60 g), αλλιώς ΚΑΝΕΝΑ + «διάλεξε σετ» (όχι το πρώτο της λίστας, που μπορεί να είναι σετ βάρκας) */
function shoreLikeSet(){ var S=sets(); return S.filter(function(x){ var r=memOf(x).rod, L=rodLen(r); return (L&&L>=3.3)||(r&&r.lw&&+r.lw[1]>=60); })[0]||null; }
function curSet(){ var S=sets(), id=st&&st.setId||ls.get('alkyon-v4-sect-set',null); return S.filter(function(x){ return x.id===id; })[0]||lastShoreSet()||shoreLikeSet()||null; }
function wOf(x){ if(x.type==='lure') return (x.w||[]).map(function(w){ return {w:+w,k:x.kind||'other',n:x.name||'',id:x.id}; });
  if(x.type==='acc'&&x.kind==='sinker'){ var m=/(\d{1,3})\s*g\b/i.exec([x.name,x.spec].join(' ')); return m?[{w:+m[1],k:'sinker',n:x.name||'',id:x.id}]:[]; } return []; }
/* 2–3 επιλογές από τον Εξοπλισμό σου, ΜΟΝΟ μέσα στο εύρος του καλαμιού (ποτέ πάνω από το όριο) */
function weightOpts(rod){ if(!rod||!rod.lw) return []; var a=+rod.lw[0], b=+rod.lw[1], all=[]; tk().forEach(function(x){ wOf(x).forEach(function(o){ if(o.w>=a&&o.w<=b&&!all.some(function(q){ return q.w===o.w&&q.k===o.k; })) all.push(o); }); });
  all.sort(function(p,q){ return p.w-q.w; }); if(all.length<=3) return all; return [all[0],all[Math.floor(all.length/2)],all[all.length-1]]; }
/* sect-ux3 Α: τώρα = ό,τι δείχνει ο χάρτης στο σημείο (σταθμοί/τοπικός άνεμος, ίδιο με την πάνω μπάρα)· τις επόμενες ώρες η πρόγνωση του σημείου
   διορθωμένη με αυτή τη διαφορά (το πολύ ±4 kn, σβήνει σε 6 ώρες). */
/* review: ΠΑΝΤΑ η τρέχουσα ώρα (όχι η ώρα του ρυθμιστή του χάρτη ανέμου) και μόνο όταν υπάρχει πραγματικά διόρθωση από σταθμό κοντά (αλλιώς είναι απλώς μοντέλο) */
function liveWind(){ try{ var W=window.AlkyonWindMap; if(!W||!W.sample||!W.hours) return null; var hs=W.hours()||[], nk=new Date().toISOString().slice(0,13), i=-1; for(var z=0;z<hs.length;z++){ if(String(hs[z]).slice(0,13)<=nk) i=z; } if(i<0) return null;
  var v=W.sample(st.lat,st.lon,i); return v&&v.obs&&v.sp!=null&&v.dir!=null?{kn:+v.sp,dir:+v.dir}:null; }catch(e){ return null; } }
function windNow(){ var t=st.t||0, f=fcAt(msAt(t)), lv=liveWind(); if(!f||f.wind==null||f.dir==null) return lv&&t<1?{kn:lv.kn,gust:null,dir:lv.dir,src:'live'}:null;
  var o={kn:+f.wind,gust:f.gust,dir:+f.dir,src:st.fcSrc||'place'}; if(lv){ var f0=fcAt(msAt(0)); if(f0&&f0.wind!=null){ var bias=Math.max(-4,Math.min(4,lv.kn-f0.wind)), k=Math.max(0,1-t/6); o.kn=Math.max(0,Math.round((o.kn+bias*k)*10)/10); if(t<1) o.dir=lv.dir; var cr=Math.round(bias*k*10)/10; if(Math.abs(cr)>=0.5||t<1) o.cor=cr; } }
  return o; }
function castRes(o){ var C=window.AlkyonCast, set=curSet(); if(!C||!set||!set.cal) return null; var wd=windNow(), v0=C.v0For(set.cal,o.w,set.cal.k||'sinker');
  var calm=C.fly(o.w,o.k,v0,null), wr=wd?C.windRel(wd.kn,wd.dir,st.brg):null, r=wr?C.fly(o.w,o.k,v0,wr):calm, d=Math.max(0,Math.min(st.L,r.x)), P=st.P||[], q=P[Math.round(d/st.L*(P.length-1))]||{};
  var z=q.z!=null&&!q.unk&&!q.land&&q.z>0?q.z+lvlAt(st.t||0):null; return {o:o,x:r.x,y:r.y,calm:calm.x,z:z,land:!!q.land,sink:z!=null?C.sinkTime(o.k,z):null}; }
function snags(){ var P=st.P||[], out=[], cur=null; for(var i=1;i<P.length;i++){ var q=P[i], p0=P[i-1], steep=q.z!=null&&p0.z!=null&&!q.unk&&!p0.unk&&!q.land&&!p0.land&&Math.abs(q.z-p0.z)/Math.max(0.5,q.d-p0.d)>0.35, rs=!!(q.sh&&q.k!=='rock'&&q.sh.rock>=20), bad=!q.land&&(q.k==='rock'||rs||steep);   /* rs: βράχος στο 20 % του κελιού και πάνω, κάτω από άλλον κύριο τύπο */
    if(bad){ if(cur&&q.d-cur.b<=6) cur.b=q.d; else { cur={a:q.d,b:q.d,rock:q.k==='rock'}; out.push(cur); } if(q.k==='rock') cur.rock=true; if(rs) cur.some=true; if(steep) cur.steep=true; } }
  out=out.filter(function(x){ return x.b-x.a>=4; });
  /* sect-ux3 Α: τα όρια βράχων ίδια με τα τμήματα (zonesOf): το ⚠ «rocks 0–35 m» = «rock / reef 0–35 m» */
  var Z=zonesOf(P).filter(function(z){ return z.k==='rock'; }); out.forEach(function(x){ if(!x.rock) return; var hit=false; Z.forEach(function(z){ if(z.a<=x.b&&z.b>=x.a){ hit=true; x.a=Math.min(x.a,z.a); x.b=Math.max(x.b,z.b); } }); if(!hit) x.rock=false; }); /* sect-p1 P0-4β: «⚠ βράχια» μόνο όπου και η λίστα λέει βράχια (ίδιος κανόνας με τις ζώνες)· αλλιώς μένει μόνο η απότομη κλίση */
  out=out.filter(function(x){ return x.rock||x.steep||x.some&&x.b-x.a>=10; });
  out=out.filter(function(x,i){ return !out.some(function(y,j){ return j<i&&y.rock&&x.rock&&y.a<=x.a&&y.b>=x.b; }); });
  return out; }
var WW={head:T('κόντρα','headwind'),tail:T('ούριος','tailwind'),left:T('πλάγιος από αριστερά','crosswind from the left'),right:T('πλάγιος από δεξιά','crosswind from the right')};
function castBox(){ var bx=pan&&pan.querySelector('.sccast'); if(!bx||!st) return; bx.replaceChildren(); var S=sets(), set=curSet(), C=window.AlkyonCast;
  if(!S.length){ bx.append(h('small',{class:'scc0',text:T('Φτιάξε ένα σετ στον Εξοπλισμό (καλάμι + νήμα) για να δεις πού πέφτει το δόλωμα.','Create a set in Gear (rod + line) to see where your bait lands.')})); return; }
  var m=memOf(set), rod=m.rod, sel=h('select',{class:'scset','aria-label':T('Σετ','Set'),onchange:function(){ st.setId=sel.value; ls.set('alkyon-v4-sect-set',sel.value); st.w=null; castBox(); req(); drawMap(); }}, (set?[]:[h('option',{value:'',selected:true,disabled:true,text:T('— διάλεξε σετ —','— choose a set —')})]).concat(S.map(function(x){ return h('option',{value:x.id,selected:set&&x.id===set.id,text:x.name||T('Σετ','Set')}); })));
  var spec=[rodLen(rod)?B.num(rodLen(rod),1)+' m':null,rod&&rod.lw?rod.lw[0]+'–'+rod.lw[1]+' g':null,m.line&&(m.line.pe||m.line.spec)?(m.line.pe?'PE '+m.line.pe:m.line.spec):null,set&&set.tech?set.tech:null].filter(Boolean).join(' · ');
  bx.append(h('div',{class:'scch'},h('b',{text:T('Ρίψη','Cast')}),sel,h('button',{type:'button',class:'chip sm sccal',onclick:calibrate,text:set&&set.cal?T('Βαθμονόμηση','Calibration')+': '+set.cal.d+' m / '+set.cal.w+' g':T('Βαθμονόμηση ρίψης','Calibrate cast')})),spec?h('small',{class:'scspec',text:spec}):null);
  var wd=windNow(); if(wd){ var ww=C?C.windWord(wd.dir,st.brg):null; bx.append(h('small',{class:'scwind',text:T('Άνεμος στην ώρα της μπάρας: ','Wind at the bar time: ')+(ww?WW[ww]+' · ':'')+Math.round(wd.kn)+' kn'+(wd.gust!=null?T(', ριπές ',', gusts ')+Math.round(wd.gust):'')+T(' (στο ύψος της ρίψης λιγότερος)',' (less at cast height)')})); }
  if(!set||!set.cal){ bx.append(h('small',{class:'scc0',text:T('Πες μας μία φορά πόσο ρίχνεις χωρίς αέρα, για να υπολογίσουμε πού πέφτει το δόλωμα.','Tell us once how far you cast with no wind, so we can estimate where the bait lands.')})); return; }
  if(!rod||!rod.lw){ bx.append(h('small',{class:'scc0',text:T('Λείπει το εύρος βάρους του καλαμιού: πάτα «Βαθμονόμηση» για να το γράψεις.','The rod weight range is missing: tap “Calibration” to add it.')})); return; }
  var opts=weightOpts(rod); if(!opts.length){ bx.append(h('small',{class:'scc0',text:T('Στον Εξοπλισμό σου δεν βρέθηκαν βαρίδια ή τεχνητά μέσα στο εύρος του καλαμιού ('+rod.lw[0]+'–'+rod.lw[1]+' g).','No sinkers or lures within the rod range ('+rod.lw[0]+'–'+rod.lw[1]+' g) were found in your Gear.')})); return; }
  var R2=opts.map(castRes).filter(Boolean), tgt=st.pick, best=null; if(tgt!=null) R2.forEach(function(r){ if(!best||Math.abs(r.x-tgt)<Math.abs(best.x-tgt)) best=r; });
  if(st.w==null||!R2.some(function(r){ return r.o.w===st.w&&r.o.k===st.wk; })){ var df=best||R2[Math.floor(R2.length/2)]; st.w=df.o.w; st.wk=df.o.k; }
  st.cast=R2.filter(function(r){ return r.o.w===st.w&&r.o.k===st.wk; })[0]||null;
  bx.append(h('div',{class:'scwts'},R2.map(function(r){ var on=r.o.w===st.w&&r.o.k===st.wk;
    return h('button',{type:'button',class:'scwt'+(on?' on':'')+(best===r?' tgt':''),'aria-pressed':String(on),onclick:function(){ st.w=r.o.w; st.wk=r.o.k; castBox(); req(); drawMap(); }},
      h('b',{text:r.o.w+' g'}),h('span',{text:(r.o.n||'')}),h('small',{text:'~'+Math.round(r.x)+' m'+(Math.abs(r.x-r.calm)>=3?T(' (χωρίς αέρα ~',' (no wind ~')+Math.round(r.calm)+' m)':'')+(r.land?T(' · στεριά',' · land'):r.z!=null?' · '+B.num(r.z,1)+' m':'')+(r.sink!=null?' · '+T('βύθιση ~','sinks ~')+Math.round(r.sink)+'″':'')})); })));
  if(best) bx.append(h('small',{class:'sctgt',text:T('Τονίζεται όποιο φτάνει πιο κοντά στο σημείο που διάλεξες (','Highlighted: the one that lands closest to your chosen point (')+tgt+' m).'}));
  try{ landMk(); }catch(e){}
  bx.append(h('small',{class:'scind',text:T('Ενδεικτικό ±15%: απλό μοντέλο βολής με αντίσταση αέρα και άνεμο, χωρίς την αντίσταση του νήματος.','Indicative ±15%: simple ballistic model with air drag and wind, without line drag.')})); }
/* βαθμονόμηση μία φορά ανά σετ: απόσταση χωρίς αέρα με ένα βάρος + (αν λείπουν) μήκος και εύρος καλαμιού */
function calibrate(){ var set=curSet(); if(!set) return; var m=memOf(set), rod=m.rod, cal=set.cal||{};
  var dd=h('input',{type:'number',min:'10',max:'250',step:'5',inputmode:'numeric',value:cal.d||'','aria-label':T('Απόσταση (m)','Distance (m)')}), ww=h('input',{type:'number',min:'5',max:'400',step:'5',inputmode:'numeric',value:cal.w||'','aria-label':T('Βάρος (g)','Weight (g)')});
  var lw=h('input',{type:'text',placeholder:T('π.χ. 60-150','e.g. 60-150'),value:rod&&rod.lw?rod.lw.join('-'):''}), rl=h('input',{type:'number',min:'1',max:'7',step:'0.1',inputmode:'decimal',value:rodLen(rod)||''});
  var err=h('small',{class:'wn'});
  B.sheet({title:T('Βαθμονόμηση ρίψης','Cast calibration'),body:h('div',{class:'bform'},h('p',{class:'foot',text:T('Μία φορά για αυτό το σετ: χωρίς αέρα, πόσο μακριά ρίχνεις με ποιο βάρος;','Once for this set: with no wind, how far do you cast with which weight?')}),
    h('label',{class:'fld'},h('span',{text:T('Απόσταση χωρίς αέρα (m)','Distance with no wind (m)')}),dd),h('label',{class:'fld'},h('span',{text:T('Με βάρος (g)','With weight (g)')}),ww),
    rod?h('label',{class:'fld'},h('span',{text:T('Εύρος βάρους καλαμιού (g)','Rod weight range (g)')}),lw):null,rod?h('label',{class:'fld'},h('span',{text:T('Μήκος καλαμιού (m)','Rod length (m)')}),rl):null,err,
    h('button',{type:'button',class:'btn',text:T('Αποθήκευση','Save'),onclick:function(){ var d=+dd.value, w=+ww.value; if(!(d>=10&&d<=250&&w>=5&&w<=400)){ err.textContent=T('Γράψε απόσταση 10–250 m και βάρος 5–400 g.','Enter a distance of 10–250 m and a weight of 5–400 g.'); return; }
      if(rod){ var mm=/^\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\s*$/.exec(lw.value||''); if(mm&&+mm[1]<+mm[2]){ if(w>+mm[2]){ err.textContent=T('Το βάρος της βαθμονόμησης είναι πάνω από το όριο του καλαμιού.','The calibration weight is above the rod limit.'); return; } rod.lw=[+mm[1],+mm[2]]; }
        if(+rl.value>=1&&+rl.value<=7) rod.len=+rl.value; B.store.save('tackle',rod); }
      set.cal={d:d,w:w,k:'sinker',t:Date.now()}; B.store.save('tackle',set); B.closeSheet(); castBox(); req(); drawMap(); }}))}); }
/* αποθήκευση της γραμμής ως σημείο (θέση, κατεύθυνση, κλίμακα, σετ, βάρος) — ανοίγει έτοιμη την επόμενη φορά */
function saveLine(){ if(!st) return; var set=curSet(), nm=T('Τομή ','Section ')+dirTxt(st.brg);
  var id=B.store.save('spots',{name:nm,type:'',lat:+st.lat.toFixed(6),lon:+st.lon.toFixed(6),depth:null,notes:'',sect:{brg:Math.round(st.brg),L:st.L,set:set?set.id:null,w:st.w||null,k:st.wk||null}}); if(!id) return; /* m-store-guard */
  B.toast(T('Αποθηκεύτηκε ως σημείο: ','Saved as a spot: ')+nm+'. '+T('Ανοίγει έτοιμη όταν ανοίξεις Τομή εδώ.','It opens ready when you open a section here.'),4500); return id; }
function savedLine(la,lo){ try{ var best=null; B.store.raw('spots').forEach(function(s){ if(s.deleted||!s.sect||typeof s.lat!=='number') return; var d=hav(la,lo,s.lat,s.lon); if(d<=15&&(!best||d<best.d)) best={d:d,s:s}; }); return best&&best.s; }catch(e){ return null; } }
/* μικρή καμπύλη του Δείκτη ώρα-ώρα (ίδια τιμή με την Πρόγνωση· μόνο αν η πρόγνωση είναι για αυτό το μέρος) */
function cap1(t){ t=String(t||''); return t.charAt(0).toUpperCase()+t.slice(1); }
function idxHrs(){ return fcHours().filter(function(x){ return x.score!=null&&x.ms>=msAt(-0.5)&&x.ms<=msAt(24.5); }); }
/* sect-ux3 Β: ο Δείκτης τώρα + η καλύτερη ώρα των επόμενων 24 (ίδιες τιμές με την Πρόγνωση) */
function idxInfo(t){ var H=idxHrs(); if(H.length<4) return null; var ms=msAt(t||0), cur=H.reduce(function(a,x){ return !a||Math.abs(x.ms-ms)<Math.abs(a.ms-ms)?x:a; },null), b=H.filter(function(x){ return x.ms>=msAt(0)-1800000; }).reduce(function(a,x){ return !a||x.score>a.score?x:a; },null);
  return {now:Math.round(cur.score),best:b?{v:Math.round(b.score),hm:new Date(b.ms).toTimeString().slice(0,5),ms:b.ms}:null}; }
function idxCol(v){ return v>=65?'#3ccf8e':v>=58?'#8fd16a':v>=52?'#e6b84a':'#d0703a'; }
/* sect-ux3 Β (mockup v2): λωρίδα με χρώμα από τον Δείκτη κάθε ώρας, πλαίσιο στην καλύτερη, νύχτα πιο σκούρα */
function idxCurve(c2){ var H=idxHrs(); c2.hidden=H.length<4; if(c2.hidden) return;
  var W=c2.clientWidth||300, Hh=14, dpr=Math.min(2,window.devicePixelRatio||1); c2.width=Math.round(W*dpr); c2.height=Math.round(Hh*dpr); var x=c2.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,Hh);
  var ix=idxInfo(0), cw=W/24;
  H.forEach(function(q){ var px=(q.ms-msAt(0))/(24*3600000)*W; if(px<-cw||px>W) return; var sk=null; try{ sk=skyAt((q.ms-msAt(0))/3600000); }catch(e){} x.globalAlpha=sk&&sk.sun!=null&&sk.sun<0?0.7:1; x.fillStyle=idxCol(+q.score); x.fillRect(Math.max(0,px),2,Math.min(cw-1,W-px),Hh-4); });
  x.globalAlpha=1; if(ix&&ix.best){ var bx=(ix.best.ms-msAt(0))/(24*3600000)*W; x.strokeStyle='#fff'; x.lineWidth=2; var bw=Math.min(cw-1,W-bx-1); if(bw>2) x.strokeRect(Math.max(1,bx),1,bw,Hh-2); }
  var px2=(st.t||0)/24*W; x.fillStyle='#ffd23f'; x.fillRect(px2-2,0,4,Hh); }
/* «Έπιασα εδώ»: η φόρμα ψαριού με θέση το σημείο της γραμμής (όχι το κινητό), βάθος από την τομή και απόσταση από εσένα */
function caught(){ if(!st||!B.biteForm) return; var d=st.pick!=null?st.pick:(ticks(st.L)[0]||60), P=st.P||[], q=P[Math.round(d/st.L*(P.length-1))]||{}, p=fwd(st.lat,st.lon,st.brg,d);
  var z=q.z!=null&&!q.unk&&!q.land&&q.z>0?Math.round((q.z+lvlAt(st.t||0))*10)/10:null, srcN={sdb:T('δορυφόρος','satellite'),sdbx:T('δορυφόρος','satellite'),dls:T('ΤΚΧ','DLS'),emod:'EMODnet',cop:'Copernicus',est:T('εκτίμηση','estimate'),mine:T('τα δικά σου βάθη','your depths')}[q.src]||'';
  B.biteForm(null,{at:{lat:p[0],lon:p[1]},from:{lat:st.lat,lon:st.lon},dist:Math.round(d),depth:z,depthNote:z!=null?'≈ '+T('βάθος από την Τομή βυθού','depth from the Seabed section')+(srcN?' ('+srcN+')':'')+' · ~'+Math.round(d)+T(' m από εσένα',' m from you'):null}); }
var playT=0, nowT=0;
function stopPlay(){ if(playT) cancelAnimationFrame(playT); playT=0; var b=pan&&pan.querySelector('.scplay'); if(b) b.textContent='▶'; }
function panel(){ if(pan) return pan; var tl=h('input',{type:'range',class:'sctl',min:'0',max:'24',step:'0.25',value:'0','aria-label':T('Ώρα','Time')});
  tl.addEventListener('input',function(){ if(st){ stopPlay(); st.t=+tl.value; info(); req(); } });
  /* ▶: «παίζει» τη βραδιά (φως / στάθμη / κύμα) από την τρέχουσα θέση ως +24 h σε ~10″ */
  var play=h('button',{type:'button',class:'scplay','aria-label':T('Παίξε τις επόμενες 24 ώρες','Play the next 24 hours'),text:'▶',onclick:function(){ if(playT){ stopPlay(); return; } if(!st) return; if((st.t||0)>=24) st.t=0; play.textContent='❚❚'; var t0=performance.now(), s0=st.t||0;
    function step(){ if(!st||!playT) return; st.t=Math.min(24,s0+(performance.now()-t0)/1000*2.4); tl.value=String(st.t); info(); req(); if(st.t>=24){ stopPlay(); var s1=st; clearTimeout(nowT); nowT=setTimeout(function(){ nowT=0; if(st!==s1||playT||st.t<24) return; st.t=0; tl.value='0'; info(); req(); },1200); return; }   /* fix-1211: μετά το ▶ πίσω στο «τώρα» (αλλιώς η κάρτα μιλά για αύριο) */ playT=requestAnimationFrame(step); }
    playT=requestAnimationFrame(step); }});
  cv=h('canvas',{class:'sccv',role:'img','aria-label':T('Τομή του βυθού κατά μήκος της γραμμής','Seabed section along the line')});
  pan=h('section',{class:'sectp',role:'region','aria-label':T('Τομή βυθού','Seabed section')},
    h('button',{type:'button',class:'scgrab','aria-hidden':'true',tabindex:'-1',onclick:cycleLev}),
    h('div',{class:'sch'},h('b',{text:T('Τομή','Section'),'aria-label':T('Τομή βυθού','Seabed section')}),h('span',{class:'scdir'}),
      h('button',{type:'button',class:'scscb','aria-haspopup':'true','aria-label':T('Μήκος γραμμής','Line length'),onclick:function(){ var c=pan.querySelector('.scsc'); c.classList.toggle('open'); }}),
      h('button',{type:'button',class:'sccomp schcmp','aria-label':T('Στόχευσε με το κινητό','Aim with your phone'),title:T('Στόχευσε με το κινητό','Aim with your phone'),onclick:toggleCompass},h('span',{'aria-hidden':'true',text:'🧭'}),h('small',{text:T('Στόχευσε','Aim')})), /* sect-p2 15: λέξη κάτω από το εικονίδιο */
      h('button',{type:'button',class:'scmx',onclick:cycleLev}),
      h('button',{type:'button',class:'scx','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:close})),
    h('div',{class:'chips scsc'},SCALES.map(function(s){ return h('button',{type:'button',class:'chip sm','data-l':String(s[0]),'aria-label':s[1]+' '+s[0]+' m',onclick:function(){ pan.querySelector('.scsc').classList.remove('open'); setL(s[0]); }},h('span',{text:s[1]}),h('small',{text:s[0]+' m'})); })),
    h('div',{class:'scmini',hidden:true}),
    h('div',{class:'scsum',hidden:true}),
    h('div',{class:'sctg'}),
    h('div',{class:'scaim',hidden:true}),
    cv,
    h('div',{class:'sclv'},h('small',{class:'sclvt'}),h('canvas',{class:'scidx','aria-hidden':'true'}),h('div',{class:'sctlr'},play,tl),h('small',{class:'sclvm'}),h('div',{class:'scev'}),h('div',{class:'sclvx'},h('small',{text:T('τώρα','now')}),h('small',{text:'+12 h'}),h('small',{text:'+24 h'}))),
    h('div',{class:'scleg'}),   /* sect-ux3 Β: ώρα κολλητά κάτω από το γράφημα + υπόμνημα */
    /* sect-ui2 (Dinos 10/12 09:44 «πρέπει να φαίνεται η Τομή»): το γράφημα αμέσως μετά την κάρτα «Ρίξε», χωρίς κύλιση */
    h('div',{class:'sclure',hidden:true}),
    h('div',{class:'sctiles',hidden:true}),
    h('div',{class:'scwarn',hidden:true}),
    h('details',{class:'scdet'},h('summary',{text:T('Λεπτομέρειες: φως, νερό, ρεύμα, σετ','Details: light, water, current, set')}),h('small',{class:'scsky'}),h('small',{class:'sccop',hidden:true}),h('div',{class:'sccast'})),
    h('div',{class:'scsnag',hidden:true}),
    h('div',{class:'scmk'}),
    h('div',{class:'scsegs'}),
    h('div',{class:'sczones',hidden:true}),
    h('div',{class:'scrow',hidden:true},h('button',{type:'button',class:'chip sm scband',onclick:pickBand})),
    h('small',{class:'scsrc'}),
    h('div',{class:'scbtns'},h('button',{type:'button',class:'btn ghost scmeas',onclick:measure},T('Μέτρησα εδώ','I measured here')),h('button',{type:'button',class:'btn sccaught',onclick:caught},T('Έπιασα εδώ','I caught here')),h('button',{type:'button',class:'btn ghost scsave',onclick:saveLine},T('Αποθήκευση γραμμής','Save this line'))));
  cv.addEventListener('click',function(e){ if(!st) return; var r=cv.getBoundingClientRect(), W=cv.clientWidth||340, d=(e.clientX-r.left-34)/(W-34-8)*st.L; if(d<0||d>st.L) return; st.pick=Math.round(d/5)*5; info(); req(); });
  document.body.append(pan); try{ new ResizeObserver(req).observe(cv); }catch(e){} return pan; }
function pickBand(){ if(!B.speciesPick) return; B.speciesPick(function(nm){ if(!nm) return; var R=B.habRange?B.habRange([nm]):null; if(R&&R.b>R.a){ st.band={a:R.a,b:R.b,sp:nm}; info(); req(); } else B.toast(T('Δεν ξέρω το βάθος αυτού του είδους.','I do not know the depth of this species.'),3500); }); }
/* είδος βυθού: αν ο χάρτης του EMODnet δεν απαντήσει, νέα δοκιμή κάθε 60″ όσο η Τομή είναι ανοιχτή (Μ6.33) */
function habGo(s){ var n=s.habN=(s.habN||0)+1, again=function(){ setTimeout(function(){ if(st===s&&s.habN===n) habGo(s); },60000); }; loadHab(s).then(function(H){ if(st!==s||s.habN!==n) return; s.hab=H; recompute(); if(!H) again(); },function(){ if(st!==s||s.habN!==n) return; s.hab=null; recompute(); again(); }); }
function setL(L){ if(!st) return; CFG.L=L; ls.set(KS,CFG); var need=L>st.L+1; st.L=L; if(need){ st.hab=undefined; habGo(st); loadMine(st).then(function(m){ if(st){ st.mine=m; recompute(); } }); loadSdb(st).then(function(S){ if(st){ st.sdb=S; recompute(); } }); var s1=st; loadOsm(s1).then(function(w){ if(st===s1&&w){ s1.osm=w; recompute(); } }); } recompute(); drawMap(); fit(); }
/* sect-rot 1.14.240 (βίντεο 10/12 13:12): ο χάρτης σε «πορεία/κατεύθυνση πάνω» είναι περιστραμμένος (orient.js: rotate γύρω από το κέντρο του #lmap).
   Οθόνη → σημείο του χάρτη: αντίστροφη περιστροφή γύρω από το κέντρο. rot() = γωνία σε μοίρες (0 χωρίς περιστροφή). */
function rot(){ try{ var m=/rotate\((-?[\d.]+)deg\)/.exec(map.getContainer().style.transform||''); return m?+m[1]:0; }catch(e){ return 0; } }
function scr2cp(x,y){ var c=map.getContainer(), a=rot(); if(!a){ var r=c.getBoundingClientRect(); return [x-r.left,y-r.top]; }
  var pr=c.parentNode.getBoundingClientRect(), cx=pr.left+c.offsetLeft+c.offsetWidth/2, cy=pr.top+c.offsetTop+c.offsetHeight/2, t=-a*D2R, dx=x-cx, dy=y-cy;
  return [c.offsetWidth/2+dx*Math.cos(t)-dy*Math.sin(t),c.offsetHeight/2+dx*Math.sin(t)+dy*Math.cos(t)]; }
function fit(){ if(!map||!st) return; try{ var pTL=[30,Math.max(70,B.sectAim&&B.sectAim.topPad?B.sectAim.topPad():0,B.sectAim&&!landscape()?120:0)], pBR=landscape()&&pan?[Math.round(pan.offsetWidth+20),20]:[30,Math.round((pan?pan.offsetHeight:300)+20)];
  /* sect-rot: περιστραμμένος χάρτης → η τομή μέσα σε τετράγωνο που φαίνεται σε κάθε γωνία (εγγεγραμμένο στον κύκλο του ελεύθερου χώρου) */
  if(rot()){ var c=map.getContainer(), pr=c.parentNode.getBoundingClientRect(), fw=pr.width-pTL[0]-pBR[0], fh=pr.height-pTL[1]-pBR[1], sd=Math.max(80,Math.min(fw,fh)/Math.SQRT2), q=scr2cp(pr.left+pTL[0]+fw/2,pr.top+pTL[1]+fh/2);
    pTL=[Math.round(q[0]-sd/2),Math.round(q[1]-sd/2)]; pBR=[Math.round(c.offsetWidth-q[0]-sd/2),Math.round(c.offsetHeight-q[1]-sd/2)]; }
  var e=fwd(st.lat,st.lon,st.brg,st.L), w=fwd(st.lat,st.lon,(st.brg+180)%360,st.L*0.25); map.fitBounds([[Math.min(e[0],w[0],st.lat),Math.min(e[1],w[1],st.lon)],[Math.max(e[0],w[0],st.lat),Math.max(e[1],w[1],st.lon)]],{paddingTopLeft:pTL,paddingBottomRight:pBR,maxZoom:17,animate:false}); }catch(e2){} }
/* πυξίδα: Android deviceorientationabsolute, iPhone webkitCompassHeading (ζητά άδεια) */
function onOri(e){ var hd=e.webkitCompassHeading!=null?e.webkitCompassHeading:(e.absolute&&e.alpha!=null?360-e.alpha:null); if(hd==null||!st) return; var so=(screen.orientation&&screen.orientation.angle)||window.orientation||0; hd=(hd+so+360)%360;
  if(B.sectAim) try{ B.sectAim.ori(hd); }catch(e){} if(Math.abs(((hd-st.brg+540)%360)-180)<2) return; setBrg(hd,true); }
function toggleCompass(){ if(compass){ stopCompass(); info(); return; }
  var go=function(){ compass='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation'; window.addEventListener(compass,onOri,true); applyMode(false); info(); B.toast(T('Κράτα το κινητό οριζόντια και στρίψε προς τα εκεί που ρίχνεις.','Hold the phone flat and turn to where you cast.'),4000); };
  try{ if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function'){ DeviceOrientationEvent.requestPermission().then(function(r){ if(r==='granted') go(); else B.toast(T('Χωρίς άδεια για την πυξίδα. Σύρε τη λαβή στον χάρτη.','No compass permission. Drag the handle on the map.'),4500); }).catch(function(){}); return; } }catch(e){}
  if(!window.DeviceOrientationEvent){ B.toast(T('Αυτή η συσκευή δεν έχει πυξίδα. Σύρε τη λαβή στον χάρτη.','This device has no compass. Drag the handle on the map.'),4500); return; } go(); }
function stopCompass(){ if(compass){ window.removeEventListener(compass,onOri,true); compass=null; applyMode(false); } }
/* «Μέτρησα εδώ»: βάθος σε ένα σημείο της γραμμής → «Ο βυθός μου» (στο κινητό)· διορθώνει την τομή εκεί */
function measure(){ if(!st) return; var dist=h('input',{type:'range',min:'5',max:String(st.L),step:'5',value:String(Math.min(st.L,60))}), dl=h('b',{text:Math.min(st.L,60)+' m'}), dep=h('input',{type:'number',min:'0.2',max:'300',step:'0.1',inputmode:'decimal',placeholder:T('π.χ. 7,5','e.g. 7.5'),'aria-label':T('Βάθος (m)','Depth (m)')});
  dist.addEventListener('input',function(){ dl.textContent=dist.value+' m'; });
  var body=h('div',{class:'bform'},h('p',{class:'foot',text:T('Μέτρησες το βάθος με βυθόμετρο ή με το βαρίδι; Γράψ\' το εδώ και η τομή θα διορθωθεί σε εκείνο το σημείο. Μένει στο κινητό σου, στον «Βυθό μου».','Did you measure the depth with a sounder or your sinker? Enter it here and the section is corrected at that point. It stays on your phone, in “My depths”.')}),
    h('label',{class:'fld'},h('span',null,T('Απόσταση από εσένα: ','Distance from you: '),dl),dist),h('label',{class:'fld'},h('span',{text:T('Βάθος (m)','Depth (m)')}),dep),
    h('button',{type:'button',class:'btn',text:T('Αποθήκευση','Save'),onclick:function(){ var d=parseFloat(String(dep.value).replace(',','.')); if(!(d>0&&d<400)){ B.toast(T('Γράψε βάθος σε μέτρα.','Enter a depth in metres.'),3000); return; }
      var p=fwd(st.lat,st.lon,st.brg,+dist.value); if(!B.sounder||!B.sounder.add){ B.toast(T('Δεν αποθηκεύτηκε.','Not saved.'),3000); return; }
      B.sounder.add([{lat:p[0],lon:p[1],d:d,t:Date.now()}]).then(function(){ B.closeSheet(); B.toast(T('Αποθηκεύτηκε στον «Βυθό μου».','Saved to “My depths”.'),3000); return loadMine(st); }).then(function(m){ if(st&&m){ st.mine=m; recompute(); } }).catch(function(){}); }}));
  B.sheet({title:T('Μέτρησα εδώ','I measured here'),body:body}); }

/* ---------- άνοιγμα / κλείσιμο ---------- */
/* ---------- cop-sect 1.14.228 (Dinos 9/12 16:22 «α»): θερμοκλινές + ρεύμα Copernicus Marine στην Τομή.
   Καμία νέα πηγή: ίδιες κλήσεις με τις κάρτες της Πρόγνωσης (water-clarity mode=profile / mode=current, μοντέλο Μεσογείου ~4 km).
   Μόνο ένδειξη· κανένας βαθμός δεν αλλάζει. Εκτός Μεσογείου η συνάρτηση δεν απαντά → δεν εμφανίζεται τίποτα. */
function loadCop(s0){ return loadCop0(s0).then(function(c){ return c||offGet(s0,'cp'); }); }
function loadCop0(s0){ var C=B.clarity, out={th:null,P:null,cur:null};
  var a=C&&C.prof?C.prof(s0.lat,s0.lon).then(function(v){ if(v&&v.prof&&v.prof.length>=3){ out.P=v.prof.filter(function(x){ return x.d<=150; }); out.th=C.thermo(out.P); } }).catch(function(){}):Promise.resolve();
  var b=B.currentGet?B.currentGet(s0.lat,s0.lon).then(function(v){ if(v&&v.now) out.cur=v; }).catch(function(){}):Promise.resolve();
  return Promise.all([a,b]).then(function(){ return out.P||out.cur?out:null; }); }
function curAt(t){ var v=st&&st.cop&&st.cop.cur; if(!v) return null; var ms=msAt(t||0), best=null;
  (v.hrs||[]).forEach(function(x){ var d=Math.abs(Date.parse(x.t)-ms); if(isFinite(d)&&d<=90*60000&&(!best||d<best.d)) best={d:d,kn:x.kn,dir:x.dir}; });
  return best||(t<=1.5?{kn:v.now.kn,dir:v.now.dir}:null); }
function tAtD(P,d){ if(!P||!P.length) return null; if(d<=P[0].d) return P[0].t; for(var i=0;i<P.length-1;i++) if(d<=P[i+1].d){ var f=(d-P[i].d)/Math.max(0.1,P[i+1].d-P[i].d); return P[i].t+(P[i+1].t-P[i].t)*f; } return P[P.length-1].t; }
function relCur(c){ var df=((c.dir-st.brg)+540)%360-180, a=Math.abs(df); return a<=35?T('προς τα έξω, κατά μήκος της γραμμής','outwards, along the line'):a>=145?T('προς την ακτή, κατά μήκος της γραμμής','towards the shore, along the line'):(df>0?T('πλάγια προς τα δεξιά της γραμμής','across the line, to the right'):T('πλάγια προς τα αριστερά της γραμμής','across the line, to the left')); }
function copText(){ var cp=st&&st.cop; if(!cp) return null; var U=window.AlkyonUnits, f=function(t){ return U&&U.temp?U.temp(t,1):B.num(t,1)+'°'; }, L=[];
  if(cp.P){ var th=cp.th; L.push(th?T('Θερμοκλινές ~','Thermocline ~')+Math.round(th.top)+'–'+Math.round(th.bot)+' m ('+f(th.t1)+' → '+f(th.t2)+')':T('Χωρίς έντονο θερμοκλινές ως τα ','No strong thermocline down to ')+Math.round(cp.P[cp.P.length-1].d)+' m'+' · '+T('νερό ','water ')+f(cp.P[0].t)); }
  var c=curAt(st.t||0); if(c){ var kk=B.num(c.kn,c.kn<1?2:1); L.push(T('Ρεύμα ','Current ')+kk+' kn '+T('προς ','towards ')+COMP16[Math.round(((c.dir%360)+360)%360/22.5)%16]+' · '+relCur(c)); var dz=(cp.cur.deep||[]).filter(function(z){ return z.d>=20&&z.d<=40; })[0]; if(dz) L.push(T('στα ','at ')+dz.d+' m: '+B.num(dz.kn,dz.kn<1?2:1)+' kn '+T('προς ','towards ')+COMP16[Math.round(((dz.dir%360)+360)%360/22.5)%16]); }
  if(!L.length) return null; return L.join(' · ')+' — '+T('Copernicus Marine, μοντέλο ~4 km, ενδεικτικό','Copernicus Marine, ~4 km model, indicative'); }
/* ---------- sect-c 1.14.230 (Πακέτο 5β): «Συνήθως συχνάζουν» ανά ζώνη της γραμμής.
   Βυθός από SPHAB (FishBase/SeaLifeBase, εγκρίθηκε 9/12 16:26)· βάθος, εποχή, ώρα, θερμοκρασία από το SPKB της εφαρμογής (ενδεικτικό).
   Πρώτα τα δικά σου ψάρια στη ζώνη. Ποτέ «εδώ θα βρεις ψάρι» και ποτέ ψάρια άλλων χρηστών. Κανένας βαθμός δεν αλλάζει. */
var HK={rock:['rock'],sand:['sand','cymo'],posi:['posi','cymo'],mud:[]};
var HN={rock:T('βράχος','rock'),sand:T('άμμος','sand'),posi:T('λιβάδι','seagrass'),mud:T('λάσπη','mud'),open:T('ανοιχτό νερό','open water'),surf:T('ζώνη κύματος','surf zone')};
var MON=EN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μάρ','Απρ','Μάι','Ιούν','Ιούλ','Αύγ','Σεπ','Οκτ','Νοέ','Δεκ'];
function spList(){ var H=window.SPHAB||{}, K=window.SPKB||[], out=[], seen={};
  K.forEach(function(k){ var hb=H[k.l]; if(!hb||!k.d) return; seen[k.l]=1; out.push({l:k.l,n:EN&&k.en?k.en:k.n,el:k.n,hab:hb.hab,src:hb.src,d:k.d,m:k.m,tod:k.tod,sst:k.sst,t:k.t,b:k.b,c:k.c||1,warn:k.warn}); });
  Object.keys(H).forEach(function(l){ var hb=H[l]; if(seen[l]||!hb.d) return; out.push({l:l,n:EN?hb.en:hb.n,el:hb.n,hab:hb.hab,src:hb.src,d:hb.d,c:1}); });
  return out; }
function zonesOf(P){ var segs=segments(P).filter(function(x){ return x.k!=='land'&&x.k!=='?'; }), min=Math.max(10,st.L*0.08), out=[];
  segs.forEach(function(x){ var last=out[out.length-1], ln=x.b-x.a; if(last&&(last.k===x.k||ln<min)&&x.a-last.b<=st.L*0.03){ last.b=x.b; last.n[x.k]=(last.n[x.k]||0)+ln; } else if(last&&last.b-last.a<min&&x.a-last.b<=st.L*0.03){ last.b=x.b; last.n[x.k]=(last.n[x.k]||0)+ln; } else { var o={k:x.k,a:x.a,b:x.b,n:{}}; o.n[x.k]=ln; out.push(o); } });
  out.forEach(function(z){ var bk=z.k, bl=-1; Object.keys(z.n).forEach(function(k){ if(z.n[k]>bl){ bl=z.n[k]; bk=k; } }); z.k=bk; }); /* sect-fix P0-4: τύπος ζώνης = ο τύπος με το μεγαλύτερο μήκος (όχι ένα εικονοστοιχείο βράχου στα 0 m) */
  out.forEach(function(z){ var lo=1e9, hi=-1; P.forEach(function(q){ if(q.d>=z.a&&q.d<=z.b&&q.z!=null&&!q.unk&&!q.land){ if(q.z<lo) lo=q.z; if(q.z>hi) hi=q.z; } }); z.lo=hi<0?null:Math.max(0,lo); z.hi=hi<0?null:hi; });
  return out.filter(function(z){ return z.hi!=null&&z.hi>=0.5; }).slice(0,4); }
function fitsZone(sp,z,mi,hr,tw){ var why=[], ok=true, ng=null; try{ var sk=skyAt(st.t||0); if(sk&&sk.sun!=null) ng=sk.sun<=-6; }catch(e){} var R=B.habRange&&sp.n?B.habRange([sp.n],ng!=null?{night:ng}:{}):null, sd=R&&R.b>R.a?[R.a,R.b]:sp.d;   /* sect-ux3 Α: ΙΔΙΑ ζώνη με το γράφημα (π.χ. καλαμάρι τη νύχτα από 0 m) */
  var ov=Math.min(z.hi,sd[1])-Math.max(z.lo,sd[0]), need=Math.max(0.5,0.3*Math.max(0.1,z.hi-z.lo)), /* sect-fix P0-4: ✓ μόνο με ουσιαστική επικάλυψη (όχι 1 m) */ dOk=ov>=need, dPart=!dOk&&ov>0;   /* ✓ μόνο αν ουσιαστικό κομμάτι πέφτει μέσα· στην άκρη = «~» */
  var inc=z.lo<=sp.d[1]&&z.hi>=sp.d[0]; if(inc&&!dOk) dPart=true;   /* review: ποια είδη εμφανίζονται = όπως πριν (sp.d)· αλλάζει μόνο η σήμανση ✓/~ */
  why.push((dOk?'✓ ':dPart?'~ ':'✗ ')+T('βάθος ','depth ')+sd[0]+'–'+sd[1]+' m'+(dPart?T(' (μόνο στην άκρη)',' (only at the edge)'):'')); if(!inc) ok=false;
  var hm=null; Object.keys(HK).some(function(c){ if(sp.hab.indexOf(c)>=0&&HK[c].indexOf(z.k)>=0){ hm=c; return true; } }); if(!hm&&sp.hab.indexOf('surf')>=0&&z.a<=2&&z.lo<=2) hm='surf'; if(!hm&&sp.hab.indexOf('open')>=0&&z.hi>=3) hm='open';
  var known=HK.rock.concat(HK.sand,HK.posi).indexOf(z.k)>=0;
  if(hm) why.push('✓ '+HN[hm]); else if(known){ ok=false; why.push('✗ '+T('βυθός','seabed')); } else why.push('? '+T('βυθός άγνωστος','seabed unknown'));
  var sc=hm?2:known?0:1;
  if(sp.m){ var mv=sp.m[mi]; if(mv>=2) why.push('✓ '+MON[mi]+T(': καλή εποχή',': good season')); else if(mv===0){ ok=false; why.push('✗ '+MON[mi]+T(': εκτός εποχής',': out of season')); } sc+=mv; }
  if(sp.tod){ var tv=sp.tod[Math.floor(hr/3)%8]; if(tv>=0.6) why.push('✓ '+T('ώρα','time of day')); sc+=tv; }
  if(sp.sst&&tw!=null){ var tOk=tw>=sp.sst[0]-0.5&&tw<=sp.sst[1]+0.5; why.push((tOk?'✓ ':'✗ ')+T('νερό ','water ')+Math.round(tw)+'°'); if(!tOk) sc-=1; }
  return ok?{sc:sc+sp.c*0.3,why:why}:null; }
function zonesFit(){ if(!st||!st.P) return []; var P=st.P, Z=zonesOf(P), L=spList(), d=new Date(msAt(st.t||0)), mi=d.getMonth(), hr=d.getHours(), cp=st.cop&&st.cop.P;
  return Z.map(function(z){ var mine={}; (st.fishOn||[]).forEach(function(f){ if(f.d>=z.a&&f.d<=z.b&&f.sp) mine[f.sp]=(mine[f.sp]||0)+1; });
    var tw=cp?tAtD(cp,(z.lo+z.hi)/2):null, picks=[];
    Object.keys(mine).forEach(function(nm){ var sp=L.filter(function(x){ return x.el===nm||x.n===nm; })[0]; picks.push({sp:sp||{n:nm,el:nm},mine:mine[nm],sc:100+mine[nm],why:[T('εδώ έπιασες ','you caught here ')+mine[nm]]}); });
    L.forEach(function(sp){ if(mine[sp.el]) return; var f=fitsZone(sp,z,mi,hr,tw); if(f) picks.push({sp:sp,sc:f.sc,why:f.why}); });
    picks.sort(function(a,b){ return b.sc-a.sc; }); z.sp=picks.slice(0,4); return z; }); }
function zonePick(x){ if(!st||!x||!x.sp||!x.sp.d) return; st.band={a:x.sp.d[0],b:x.sp.d[1],sp:x.sp.n}; st.zsel=x.sp.l||x.sp.n; info(); req(); }
function zonesBox(){ var box=pan&&pan.querySelector('.sczones'); if(!box) return; var ZZ=zonesFit(); if(!ZZ.length||!ZZ.some(function(z){ return z.sp.length; })){ box.hidden=true; return; } box.hidden=false;
  box.replaceChildren(h('b',{text:T('Συνήθως συχνάζουν','Usually found')}));
  ZZ.forEach(function(z){ if(!z.sp.length) return; var row=h('div',{class:'sczn'},h('div',{class:'scznh'},h('i',{class:'sck k-'+z.k}),h('span',{text:Math.round(z.a)+'–'+Math.round(z.b)+' m · '+(KN[z.k]||KN.none)+' · '+fmtD(z.lo).replace(' m','')+'–'+fmtD(z.hi)})));
    z.sp.forEach(function(x){ var ms=B.minSize&&x.sp.el?B.minSize(x.sp.el):null, sel=st.zsel&&st.zsel===(x.sp.l||x.sp.n);
      var b=h('button',{type:'button',class:'sczsp'+(x.mine?' mine':'')+(sel?' on':''),onclick:function(){ zonePick(x); }},h('b',{text:x.sp.n}),h('small',{text:x.why.join(' · ')+(ms&&ms.min?' · '+T('ελάχ. ','min ')+ms.min+' cm':'')}));
      if(x.sp.warn) b.append(h('small',{class:'scwarnsp',text:'☠ '+(EN?x.sp.warn[1]:x.sp.warn[0])}));
      if(sel&&(x.sp.t||x.sp.b)){ var tr=function(a){ return (a||[]).map(function(v){ return EN&&B.ktr?B.ktr(v):v; }).filter(function(v){ return !EN||!/[\u0370-\u03ff]/.test(v); }); }, tt=tr(x.sp.t).slice(0,2), bb=tr(x.sp.b).slice(0,3);
        if(tt.length||bb.length) b.append(h('small',{class:'sczt',text:[tt.length?T('Τεχνική: ','Technique: ')+tt.join(', '):'',bb.length?T('δόλωμα: ','bait: ')+bb.join(', '):''].filter(Boolean).join(' · ')+T(' (γνώση εφαρμογής)',' (app knowledge)')})); }
      row.append(b); }); box.append(row); });
  box.append(h('small',{class:'scznf',text:T('Συνήθης βιότοπος, όχι «εδώ θα βρεις ψάρι». Βυθός: FishBase/SeaLifeBase · βάθος/εποχή/ώρα: γνώση της εφαρμογής · ενδεικτικό. Πάτα ένα είδος για τη ζώνη βάθους του.','Usual habitat, not "you will find fish here". Seabed: FishBase/SeaLifeBase · depth/season/time: app knowledge · indicative. Tap a species for its depth band.')})); }
function open(lat,lon,o){ o=o||{}; map=M(); if(!map||!window.L){ B.toast(T('Άνοιξε τον Χάρτη για την τομή.','Open the Map for the section.'),3000); return; }
  close(true); var sv=o.brg==null?savedLine(lat,lon):null; if(sv&&sv.sect){ o.brg=sv.sect.brg; if(sv.sect.L) CFG.L=sv.sect.L; if(sv.sect.set) ls.set('alkyon-v4-sect-set',sv.sect.set); }
  st={lat:lat,lon:lon,brg:o.brg!=null?o.brg:null,L:CFG.L||150,t:o.keepT||0,tg:o.tg||null,t0ms:Math.floor(Date.now()/600000)*600000,band:bandOf(),hab:undefined,mar:null,mine:null,grid:undefined,sdb:undefined,pick:null,w:sv&&sv.sect?sv.sect.w:null,wk:sv&&sv.sect?sv.sect.k:null};
  if(B.loadZones){ var sz=st; B.loadZones().then(function(){ if(st!==sz) return; st.zReady=true; recompute(); }).catch(function(){}); }
  var tlr=panel().querySelector('.sctl'); if(tlr) tlr.value=String(st.t||0); if(B.sectAim) try{ B.sectAim.open(st); }catch(e){}
  panel(); pan.hidden=false; document.body.classList.add('secton'); applyMode(false); info();
  var s0=st;
  /* sect-load (Κ1.65): όσο φορτώνουν πλέγμα/δορυφόρος → «Φόρτωση βάθους…»· «Άγνωστο» μόνο όταν τελείωσαν χωρίς βάθος ή μετά από 15″ (τότε και το μήνυμα).
     Ο δορυφόρος (μέσα στην εφαρμογή) ζητείται πρώτος· το πλέγμα EMODnet ξαναχρησιμοποιείται αν ξανανοίξεις την Τομή ως 500 m πιο πέρα. */
  loadSdb(s0).then(function(S){ if(st!==s0) return; s0.sdb=S; recompute(); });
  fcPoint(s0);
  var noGrid=function(){ B.toast(T('Δεν φορτώθηκε ο χάρτης βάθους εδώ. Η τομή δείχνει μόνο τα δικά σου.','The depth chart did not load here. The section shows only your own data.'),4500); };
  s0.slowT=setTimeout(function(){ if(st!==s0||!loadingNow()) return; s0.slow=true; if(s0.grid===undefined) noGrid(); recompute(); },LOAD_MAX);
  loadGrid(s0).then(function(g){ if(st!==s0) return; var late=s0.grid===undefined&&s0.slow; s0.grid=g; if(s0.brg==null) s0.brg=defaultBrg(lat,lon,g); recompute(); drawMap(); fit();
    if(!g&&!late) noGrid(); });
  if(s0.brg==null){ try{ var b0=defaultBrg(lat,lon,null); if(b0) s0.brg=b0; }catch(e){} }
  habGo(s0);
  loadMarine(s0).then(function(m){ if(st!==s0) return; s0.mar=m; info(); req(); });
  loadMine(s0).then(function(m){ if(st!==s0) return; s0.mine=m; recompute(); });
  loadOsm(s0).then(function(w){ if(st!==s0||!w) return; s0.osm=w; recompute(); });
  loadCop(s0).then(function(cp){ if(st!==s0) return; s0.cop=cp; info(); req(); });
  if(s0.brg==null) s0.brg=0; recompute(); drawMap(); fit(); }
function close(silent){ if(st&&st.slowT) clearTimeout(st.slowT); stopCompass(); stopPlay(); if(mk.hdOff) try{ mk.hdOff(); }catch(e){} if(mk.meOff) try{ mk.meOff(); }catch(e){} if(lay&&map){ try{ map.removeLayer(lay); }catch(e){} } lay=null; mk={}; if(pan) pan.hidden=true; mdrag=false; document.body.classList.remove('secton','sectmap','scaim'); st=null; if(B.sectAim) try{ B.sectAim.close(); }catch(e){} if(B.mcPaint) B.mcPaint(); }
window.addEventListener('hashchange',function(){ if(!/^#map/.test(location.hash||'')&&st) close(); });
B.section={_habNo:habNo,_zonesOf:function(P){ return zonesOf(P); },_snagsOf:function(P){ var o=st.P; st.P=P; try{ return snags(); } finally{ st.P=o; } },_windLab:function(){ return st&&st.windLab||''; },_curSet:function(){ return curSet(); },_estShore:estShore,_osmWater:osmWater,_coastLocal:coastLocal,_loading:function(){ return loadingNow(); },_cast:function(){ return st&&st.cast; },_snags:function(){ return snags(); },_weightOpts:function(){ var m=memOf(curSet()); return weightOpts(m.rod); },_saveLine:saveLine,_skyAt:function(t){ return skyAt(t); },_kdOf:kdOf,_events:function(){ return events(); },_zones:function(){ return zonesOn(); },_hsAt:hsAt,_zonesFit:zonesFit,_cop:function(){ return st&&st.cop; },_copText:copText,_curAt:curAt,_sdbAt:sdbAt,open:open,close:close,state:function(){ return st; },_profile:profile,_grid:gridDepth,_cyKind:cyKind,_segments:segments,_setBrg:setBrg,_fwd:fwd,_rot:function(){ return rot(); },_fit:function(){ if(st&&map) fit(); },_turn:function(b){ setBrg(b); if(map) fit(); },_setL:setL,_moveTo:moveTo,_scr2cp:function(x,y){ return scr2cp(x,y); },_mode:function(){ return isMapMode()?'map':'sec'; },_setMode:setMode,_req:function(){ req(); },_info:function(){ if(st) info(); },_draw:function(){ if(st) drawMap(); },_pickBand:pickBand,prefetch:prefetch,
  _h:{depthPt:function(la,lo){ return depthPt(st,la,lo); },profAt:profAt,windNow:function(){ return st?windNow():null; },lvlAt:lvlAt,hsAt:hsAt,wdAt:wdAt,curAt:curAt,msAt:msAt,fcHours:fcHours,skyAt:skyAt,curSet:curSet,memOf:memOf,sets:sets,snags:function(){ return st?snags():[]; },gridDepth:gridDepth,landAt:landAt,sdbAt:sdbAt,habAt:habAt,profile:profile,fwd:fwd,bearing:bearing,hav:hav,KN:KN,dirTxt:dirTxt,COMP16:COMP16,fmtD:fmtD,ticks:ticks,zonesOn:function(){ return st?zonesOn():[]; }}};
})();
