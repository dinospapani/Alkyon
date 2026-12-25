/* Alkyon · Τομή βυθού v3 · secthab (m-sect-look, 25/12/2026, Dinos 10:50 «Κάν' το όπως είπες»): τύπος βυθού γύρω από τη βάρκα για την εικόνα της τομής.
   Ίδιες πηγές και ίδια αντιστοίχιση χρωμάτων με την παλιά Τομή (section.js loadHab / habAt): Κύπρος = χάρτης του ΤΑΘΕ (cy005001) · Ελλάδα = λιβάδια του ΕΛΚΕΘΕ πάνω από το
   EUSeaMap · αλλού EUSeaMap. Μία εικόνα WMS του EMODnet Seabed Habitats για κουτί ±half m· διαβάζεται το χρώμα στο σημείο.
   at() → 'sand' | 'cymo' | 'posi' | 'rock' | 'other' | 'none' (ο χάρτης δεν λέει τίποτα εδώ) | null (δεν υπάρχει χάρτης). Ποτέ δεν μαντεύει: χωρίς δεδομένο ο βυθός μένει ουδέτερος.
   Η διεύθυνση του αιτήματος έχει το κουτί γύρω από τη βάρκα (όπως και η παλιά Τομή και τα βάθη EMODnet). */
(function(root){ 'use strict';
var B=root.AK; if(!B) return;
var SB='https://ows.emodnet-seabedhabitats.eu/geoserver/', CK={cy:{posi:'posi',grass:'cymo',rock:'rock',other:'other'},eu:{rock:'rock',grass:'posi',coarse:'other',sand:'sand',mud:'other'}};
function cyKind(r,g,b,a){ var c; if(B.habCat){ c=B.habCat('cy',r,g,b,a); return c&&CK.cy[c]||'none'; }
  if(a<120) return 'none'; if(r<40&&g>70) return 'posi'; if(Math.abs(r-g)<12&&Math.abs(g-b)<12&&r>100&&r<175) return 'rock'; if(r>200&&g>200&&b<90) return 'cymo';
  if(Math.abs(r-0x8D)<14&&Math.abs(g-0xBA)<14&&Math.abs(b-0xC6)<14) return 'none'; if(g>r+30&&b>r+30&&r>100) return 'other'; return 'none'; }
function euKind(r,g,b,a){ var c; if(B.habCat){ c=B.habCat('eu',r,g,b,a); return c&&CK.eu[c]||'none'; } return 'none'; }   /* χωρίς το υπόμνημα του habitat.js δεν ξέρουμε τα χρώματα της Ευρώπης */
function inCy(la,lo){ return B.habitat&&B.habitat.inCy?B.habitat.inCy(la,lo):(la>34.4&&la<35.8&&lo>32.1&&lo<34.7); }
function img(url,n,ms){ var ac=root.AbortController?new AbortController():null, tm=setTimeout(function(){ if(ac) ac.abort(); },ms);
  return fetch(url,ac?{signal:ac.signal}:undefined).then(function(r){ return r.ok?r.blob():null; }).then(function(bl){ return bl&&root.createImageBitmap?createImageBitmap(bl):null; }).then(function(bm){ clearTimeout(tm); if(!bm) return null;
    var c=document.createElement('canvas'); c.width=n; c.height=n; var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(bm,0,0,n,n); return x.getImageData(0,0,n,n).data; }).catch(function(){ clearTimeout(tm); return null; }); }
/* έξω από την Κύπρο χρειάζεται το υπόμνημα χρωμάτων του habitat.js: φορτώνεται πρώτα· αν δεν έρθει, ΔΕΝ κατεβαίνει χάρτης που δεν θα διαβαστεί */
function load(s){ if(!inCy(s.lat,s.lon)&&!B.habCat) return (B.loadScripts?Promise.resolve(B.loadScripts(['habitat.js'])):Promise.resolve()).catch(function(){}).then(function(){ return B.habCat?load0(s):null; }); return load0(s); }
function load0(s){ var half=s.half||900, R=half/111320, k=Math.max(0.05,Math.cos(s.lat*Math.PI/180)), bb=[s.lat-R,s.lon-R/k,s.lat+R,s.lon+R/k], cy=inCy(s.lat,s.lon), N=cy?400:96, gr=!cy&&B.habitat&&B.habitat.inGr&&B.habitat.GRL&&B.habitat.inGr(s.lat,s.lon), NG=256;
  function u(ws,ly,n){ return SB+ws+'/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS='+ly+'&STYLES=&CRS=EPSG:4326&BBOX='+bb.map(function(v){ return v.toFixed(5); }).join(',')+'&WIDTH='+n+'&HEIGHT='+n+'&FORMAT=image/png&TRANSPARENT=true'; }
  return Promise.all([img(cy?u('emodnet_view_maplibrary','cy005001',N):u('emodnet_view','eusm2025_eunis2019_200',N),N,cy?20000:45000),gr?img(u('emodnet_view',B.habitat.GRL,NG),NG,20000):Promise.resolve(null)]).then(function(a){
    if(!a[0]&&!a[1]) return null; return {lat:s.lat,lon:s.lon,half:half,part:!!(gr&&(!a[0]||!a[1])),bb:bb,cy:cy,N:N,px:a[0],NG:NG,pg:a[1],src:cy?'ΤΑΘΕ':a[1]?'ΕΛΚΕΘΕ / EUSeaMap':'EUSeaMap',srcEn:cy?'DFMR':a[1]?'HCMR / EUSeaMap':'EUSeaMap'}; }); }
function at(H,la,lo){ if(!H) return null; var b=H.bb, fx=(lo-b[1])/(b[3]-b[1]), fy=(b[2]-la)/(b[2]-b[0]), i, p; if(!(fx>=0&&fx<1&&fy>=0&&fy<1)) return null;
  if(H.pg){ i=(Math.floor(fy*H.NG)*H.NG+Math.floor(fx*H.NG))*4; if(H.pg[i+3]>40) return 'posi'; }
  if(!H.px) return 'none'; i=(Math.floor(fy*H.N)*H.N+Math.floor(fx*H.N))*4; p=H.px; return (H.cy?cyKind:euKind)(p[i],p[i+1],p[i+2],p[i+3]); }
B.sectHab={load:load,at:at};
})(typeof globalThis!=='undefined'?globalThis:this);
