/* Alkyon 1.14.118 · B3 · ναυάγια ως δομή βυθού (έγκριση Dinos 1/12/2026, 20:55: «και ως δομή»).
   Πηγή: EMODnet Human Activities «Worldwide wrecks locations» από δεδομένα του UK Hydrographic Office (12/2024).
   Άδεια: CC-BY 4.0 (EMODnet) · Open Government Licence v3.0 (UKHO). ΟΧΙ για ναυσιπλοΐα.
   Αρχεία: ../seabed/wr_<lat10>_<lon10>.json (tools/seabed_build.py στο GitHub Actions): μόνο ναυάγια πάντα κάτω από το νερό, με γνωστό βάθος ≤ 300 m,
   χωρίς πολεμικούς τάφους / προστατευόμενα. Φορτώνονται μόνο τα κομμάτια 10°×10° που χρειάζονται.
   - Στον χάρτη: μαζί με τη «Δομή βυθού» (ίδια στρώση, καμία νέα κουμπί), χωρίς όσα είναι μέσα σε απαγορευμένη περιοχή.
     wrecks-unified (3/12/2026): νέο σημάδι (όχι ⚓), ομάδες με αριθμό από ζουμ 9, όνομα και βάθος από ζουμ 12, ένα ναυάγιο από πολλές πηγές
     (EMODnet, OpenStreetMap μέσω seamarks.js, shoals.js) = ένα σημάδι, και κρύβεται όπου έχεις δικό σου σημείο «ναυάγιο». Μπαίνουν και όσα έχουν άγνωστο βάθος (d = null).
   - Στα «Καλύτερα σημεία» (σκάφος): ναυάγιο ≤ 1 km από το σημείο, σε βάθος που ταιριάζει στην τεχνική, μετράει ως δομή (bestspot.js).
   [lat, lon, ελάχιστο βάθος (πάνω από το ναυάγιο) | null (άγνωστο), βάθος νερού | null, όνομα, τύπος, έτος | null] */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, tiles={}, wait={}, map=null, grp=null, mt=0;
var BASE='../seabed/';
function key(la,lo){ return (Math.floor(la/10)*10)+'_'+(Math.floor(lo/10)*10); }
function loadKey(k){ if(tiles[k]) return Promise.resolve(tiles[k]); if(wait[k]) return wait[k];
  wait[k]=fetch(BASE+'wr_'+k+'.json').then(function(r){ return r.ok?r.json():{w:[]}; }).then(function(j){ tiles[k]=Array.isArray(j&&j.w)?j.w:[]; delete wait[k]; return tiles[k]; })
    .catch(function(){ delete wait[k]; return []; });   /* χωρίς δίκτυο: ξαναδοκιμάζει την επόμενη φορά */
  return wait[k]; }
function keysAround(la,lo,km){ var dla=km/111, dlo=km/(111*Math.max(0.2,Math.cos(la*Math.PI/180))), out={};
  [la-dla,la+dla].forEach(function(a){ [lo-dlo,lo+dlo].forEach(function(b){ out[key(Math.max(-89.9,Math.min(89.9,a)),((b+180)%360+360)%360-180)]=1; }); }); out[key(la,lo)]=1; return Object.keys(out); }
function dist(a,b,c,d){ var R=Math.PI/180, x=(d-b)*R*Math.cos((a+c)/2*R), y=(c-a)*R; return Math.sqrt(x*x+y*y)*6371; }
function banned(w){ try{ var z=B.zoneCheck&&B.zoneCheck(w[0],w[1]); return !!(z&&z.inside&&!(z.rule&&z.rule.k==='info')); }catch(e){ return false; } }
/* φορτώνει τα κομμάτια γύρω από ένα σημείο (για τα Καλύτερα σημεία, πριν από τη βαθμολογία) */
function load(la,lo,km){ return Promise.all(keysAround(la,lo,km||30).map(loadKey)); }
/* τα ναυάγια που είναι ήδη φορτωμένα, έως km από το σημείο, το κοντινότερο πρώτο. Χωρίς φόρτωμα (σύγχρονο). */
function nearSync(la,lo,km){ var out=[]; keysAround(la,lo,km).forEach(function(k){ (tiles[k]||[]).forEach(function(w){ var d=dist(la,lo,w[0],w[1]); if(d<=km) out.push({lat:w[0],lon:w[1],d:w[2],wd:w[3],name:w[4]||'',type:w[5]||'',yr:w[6]||null,km:d}); }); });
  return out.sort(function(a,b){ return a.km-b.km; }); }
function label(w){ return (w.name?'«'+w.name+'»':T('Ναυάγιο','Wreck'))+(w.type?' · '+w.type:'')+(w.yr?' · '+w.yr:''); }
var ATTR=T('Θέσεις ναυαγίων: EMODnet Human Activities (CC-BY 4.0), από δεδομένα του UK Hydrographic Office. Περιέχει πληροφορίες του δημόσιου τομέα με άδεια Open Government Licence v3.0. Όχι για ναυσιπλοΐα.',
  'Wreck positions: EMODnet Human Activities (CC-BY 4.0), from UK Hydrographic Office data. Contains public sector information licensed under the Open Government Licence v3.0. Not for navigation.');
var ATTR_OSM=T('Ναυάγια από το OpenStreetMap / OpenSeaMap (© OpenStreetMap contributors, ODbL 1.0), από εθελοντές. Όχι για ναυσιπλοΐα.','Wrecks from OpenStreetMap / OpenSeaMap (© OpenStreetMap contributors, ODbL 1.0), by volunteers. Not for navigation.');
/* wrecks-unified (Dinos 3/12/2026): ένα σημάδι για όλα τα ναυάγια (όχι ⚓, που μπερδευόταν με τα «Λιμάνια»): σκαρί που βυθίζεται σε κύκλο.
   Δημόσια (EMODnet, OpenStreetMap): περίγραμμα. Δικά σου σημεία «ναυάγιο»: γεμάτο (ίδιο σχήμα, map-view.js). */
var GLYPH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.8l12.6-4.5 3.7 2.6-12 5.2z"/><path d="M9.3 10.6L8 4.6l5.4 4.3"/><path d="M2.5 19.6c1.6 1.1 3.2 1.1 4.8 0s3.2-1.1 4.8 0 3.2 1.1 4.8 0 3.2-1.1 4.8 0"/></svg>';
function info(w){ var U=window.AlkyonUnits, dp=function(m){ return U&&U.depth?U.depth(m):Math.round(m)+' m'; }, src=w.src||['e'];
  var dl=w.d!=null?T('Βάθος πάνω από το ναυάγιο: ~','Depth over the wreck: ~')+dp(w.d)+(w.wd?T(' · βυθός γύρω: ~',' · seabed around: ~')+dp(w.wd):''):T('Βάθος: άγνωστο','Depth: unknown')+(w.wd?T(' · βυθός γύρω: ~',' · seabed around: ~')+dp(w.wd):'');
  var extra=[w.type,w.yr].filter(Boolean).join(' · ');
  var body=h('div',{class:'bform'},extra?h('p',{text:extra}):null,h('p',{text:dl}),
    h('p',{class:'sub',text:T('Τα ναυάγια μαζεύουν ψάρια (δομή). Πρόσεχε τα δίχτυα και τα αγκίστρια που μπλέκονται. Έλεγξε τους τοπικούς κανόνες: μερικά ναυάγια προστατεύονται.','Wrecks hold fish (structure). Watch for snagged nets and hooks. Check local rules: some wrecks are protected.')}));
  if(src.indexOf('e')>=0) body.append(h('p',{class:'foot',text:ATTR}));
  if(src.indexOf('o')>=0||src.indexOf('s')>=0) body.append(h('p',{class:'foot',text:ATTR_OSM}));
  if(B.sheet) B.sheet({title:w.name?T('Ναυάγιο · ','Wreck · ')+w.name:T('Ναυάγιο','Wreck'),body:body}); else B.toast(label(w)); }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function want(){ return !!(B.seabed&&B.seabed.on&&B.seabed.on()&&document.body.classList.contains('mapon')); }
/* ---------- ένα ναυάγιο από πολλές πηγές = ένα σημάδι ---------- */
var JOIN_KM=0.15;
function nrm(s){ return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(mv|m\/v|ss|s\/s|fv|f\/v|mt|m\/t|hmt|the|wreck|ναυαγιο)\b/g,'').replace(/[^a-z0-9α-ω]+/g,''); }
var STOPW={agios:1,agia:1,agii:1,saint:1,san:1,santa:1,st:1,cape:1,ακρα:1,αγιος:1,αγια:1,new:1,old:1,big:1,little:1,unknown:1,unnamed:1,boat:1,ship:1,barge:1,tug:1,vessel:1};
function toks(s){ return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9α-ω]+/).filter(function(t){ return !STOPW[t]; }).map(function(t){ return t.length>4?t.replace(/s$/,''):t; }).filter(function(t){ return t.length>=3&&!/^(mv|ss|fv|mt|the|wreck|ναυαγιο)$/.test(t); }); }
/* ίδιο όνομα: κενό, ίδιο μετά την κανονικοποίηση, ή κοινή λέξη (π.χ. «White Stars» = «White Star (Ivana Ivanova)») */
function sameName(a,b){ var x=nrm(a), y=nrm(b); if(!x||!y||x===y||x.indexOf(y)>=0||y.indexOf(x)>=0) return true; var A=toks(a), Bt=toks(b); return A.some(function(t){ return Bt.indexOf(t)>=0; }); }
function num(v){ var m=String(v==null?'':v).match(/-?\d+(?:[.,]\d+)?/); return m?Math.abs(parseFloat(m[0].replace(',','.'))):null; }
/* list: [{lat,lon,d,wd,name,type,yr,src:[...]}], με τη σειρά προτεραιότητας (EMODnet πρώτα). own: δικά σου σημεία ναυαγίου [{lat,lon}] */
function merge(list,own){ var out=[];
  list.forEach(function(w){ var hit=null; for(var i=0;i<out.length;i++){ var o=out[i]; if(dist(o.lat,o.lon,w.lat,w.lon)<=JOIN_KM&&sameName(o.name,w.name)){ hit=o; break; } }
    if(!hit){ out.push(Object.assign({},w,{src:(w.src||[]).slice()})); return; }
    if(!hit.name&&w.name) hit.name=w.name; if(hit.d==null&&w.d!=null) hit.d=w.d; if(!hit.wd&&w.wd) hit.wd=w.wd; if(!hit.type&&w.type) hit.type=w.type; if(!hit.yr&&w.yr) hit.yr=w.yr;
    (w.src||[]).forEach(function(s){ if(hit.src.indexOf(s)<0) hit.src.push(s); }); });
  return out.filter(function(w){ return !(own||[]).some(function(o){ return dist(o.lat,o.lon,w.lat,w.lon)<=JOIN_KM; }); }); }
var OWN_RE=/ναυάγ|wreck/i;
function ownWrecks(){ try{ return (B.store&&B.store.raw?B.store.raw('spots'):[]).filter(function(sp){ return !sp.deleted&&typeof sp.lat==='number'&&OWN_RE.test(sp.type||''); }); }catch(e){ return []; } }
function inB(bb,la,lo){ return la>=bb.s&&la<=bb.n&&lo>=bb.w&&lo<=bb.e; }
/* όλα τα γνωστά ναυάγια μέσα στο bb από τα φορτωμένα δεδομένα (EMODnet, OpenStreetMap από seamarks.js, shoals.js) */
function gather(bb){ var la=(bb.s+bb.n)/2, lo=(bb.w+bb.e)/2, rad=dist(la,lo,bb.n,bb.e)+2, L1=[];
  nearSync(la,lo,rad).forEach(function(w){ if(inB(bb,w.lat,w.lon)) L1.push({lat:w.lat,lon:w.lon,d:w.d,wd:w.wd,name:w.name,type:w.type,yr:w.yr,src:['e']}); });
  try{ if(B.seamarks&&B.seamarks._marksIn) B.seamarks._marksIn(bb).list.forEach(function(m){ var t=m[2]||{}; if(t['seamark:type']!=='wreck') return;
    L1.push({lat:m[0],lon:m[1],d:num(t['seamark:wreck:value_of_sounding']||t.depth),name:t['seamark:name']||t.name||'',src:['o']}); }); }catch(e){}
  (window.ALKYON_SHOALS||[]).forEach(function(x){ if(x[3]==='w'&&inB(bb,x[0],x[1])) L1.push({lat:x[0],lon:x[1],d:x[2],name:x[4]||'',src:['s']}); });
  return merge(L1,ownWrecks()).filter(function(w){ return !banned([w.lat,w.lon]); }); }
var shL=null;
function loadShoals(la,lo){ if(window.ALKYON_SHOALS||shL||!(la>33&&la<42&&lo>19&&lo<36)) return shL||Promise.resolve();
  shL=new Promise(function(res){ var s=document.createElement('script'); s.src='../shoals.js'; s.onload=res; s.onerror=function(){ shL=null; res(); }; document.head.appendChild(s); }); return shL; }
/* ---------- στον χάρτη: ομάδες με αριθμό ως ζουμ 11, όνομα από ζουμ 12 ---------- */
var MINZ=9, NAMEZ=12;
function mk(w,named){ var dep=w.d!=null?Math.round(w.d)+' m':''; var lab=named?(w.name||'')+(w.name&&dep?' · ':'')+(named&&dep?dep:''):'';
  return L.divIcon({className:'mk wrk',iconSize:null,html:'<i>'+GLYPH+'</i>'+(lab?'<b>'+String(lab).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; })+'</b>':'')}); }
function paint(list){ grp.clearLayers(); var z=map.getZoom(), R=z<NAMEZ?40:22, cl=[];
  list.forEach(function(w){ var p=map.project([w.lat,w.lon],z), hit=null; for(var i=0;i<cl.length;i++){ var c=cl[i]; if(Math.abs(c.x-p.x)<R&&Math.abs(c.y-p.y)<R){ hit=c; break; } }
    if(hit) hit.a.push(w); else cl.push({x:p.x,y:p.y,a:[w]}); });
  var n=0; cl.forEach(function(c){ if(n++>=300) return; if(c.a.length===1){ var w=c.a[0];
      L.marker([w.lat,w.lon],{keyboard:false,zIndexOffset:-200,title:label(w),icon:mk(w,z>=NAMEZ)}).on('click',function(){ info(w); }).addTo(grp); return; }
    var w0=c.a[0], b=L.latLngBounds(c.a.map(function(x){ return [x.lat,x.lon]; }));
    L.marker([w0.lat,w0.lon],{keyboard:false,zIndexOffset:-200,title:c.a.length+T(' ναυάγια',' wrecks'),icon:L.divIcon({className:'mk wrk grp',iconSize:null,html:'<i>'+GLYPH+'</i><em>'+c.a.length+'</em>'})})
      .on('click',function(){ if(b.getNorthEast().distanceTo(b.getSouthWest())<60||map.getZoom()>=17) info(c.a[0]); else map.fitBounds(b.pad(0.4),{maxZoom:Math.max(NAMEZ,map.getZoom()+2)}); }).addTo(grp); });
  if(!map.hasLayer(grp)) grp.addTo(map); }
function draw(){ var m=M(); if(!m) return; if(m!==map){ map=m; map.on('moveend zoomend',function(){ clearTimeout(mt); mt=setTimeout(draw,350); }); }
  if(!grp) grp=L.layerGroup();
  if(!want()||map.getZoom()<MINZ){ grp.clearLayers(); if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  var c=map.getCenter(), b=map.getBounds();
  Promise.all([load(c.lat,c.lng,Math.min(400,dist(b.getSouth(),b.getWest(),b.getNorth(),b.getEast())/2+20)),loadShoals(c.lat,c.lng)]).then(function(){ if(!want()||map.getZoom()<MINZ) return;
    var b2=map.getBounds().pad(0.05); paint(gather({s:b2.getSouth(),n:b2.getNorth(),w:b2.getWest(),e:b2.getEast()})); }); }
window.addEventListener('alkyon-seamarks-data',function(){ clearTimeout(mt); mt=setTimeout(draw,200); });
window.addEventListener('alkyon-wxchange',function(){ setTimeout(draw,50); });
try{ var wasOn=false; new MutationObserver(function(){ var o=document.body.classList.contains('mapon'); if(o!==wasOn){ wasOn=o; setTimeout(draw,600); } }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
B.wrecks={load:load,nearSync:nearSync,label:label,attr:ATTR,attrOsm:ATTR_OSM,draw:draw,glyph:GLYPH,info:info,_merge:merge,_gather:gather,_tiles:tiles,_put:function(k,w){ tiles[k]=w; }};
setTimeout(draw,1500);
})();
