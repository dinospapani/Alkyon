/* Alkyon 1.14.118 · B3 · ναυάγια ως δομή βυθού (έγκριση Dinos 1/12/2026, 20:55: «και ως δομή»).
   Πηγή: EMODnet Human Activities «Worldwide wrecks locations» από δεδομένα του UK Hydrographic Office (12/2024).
   Άδεια: CC-BY 4.0 (EMODnet) · Open Government Licence v3.0 (UKHO). ΟΧΙ για ναυσιπλοΐα.
   Αρχεία: ../seabed/wr_<lat10>_<lon10>.json (tools/seabed_build.py στο GitHub Actions): μόνο ναυάγια πάντα κάτω από το νερό, με γνωστό βάθος ≤ 300 m,
   χωρίς πολεμικούς τάφους / προστατευόμενα. Φορτώνονται μόνο τα κομμάτια 10°×10° που χρειάζονται.
   - Στον χάρτη: μαζί με τη «Δομή βυθού» (ίδια στρώση, καμία νέα κουμπί), από ζουμ 10, χωρίς όσα είναι μέσα σε απαγορευμένη περιοχή.
   - Στα «Καλύτερα σημεία» (σκάφος): ναυάγιο ≤ 1 km από το σημείο, σε βάθος που ταιριάζει στην τεχνική, μετράει ως δομή (bestspot.js).
   [lat, lon, ελάχιστο βάθος (πάνω από το ναυάγιο), βάθος νερού | null, όνομα, τύπος, έτος | null] */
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
function info(w){ var U=window.AlkyonUnits, dp=function(m){ return U&&U.depth?U.depth(m):Math.round(m)+' m'; };
  var body=h('div',{class:'bform'},h('p',{text:label(w)}),
    h('p',{text:T('Βάθος πάνω από το ναυάγιο: ~','Depth over the wreck: ~')+dp(w.d)+(w.wd?T(' · βυθός γύρω: ~',' · seabed around: ~')+dp(w.wd):'')}),
    h('p',{class:'sub',text:T('Τα ναυάγια μαζεύουν ψάρια (δομή). Πρόσεχε τα δίχτυα και τα αγκίστρια που μπλέκονται. Έλεγξε τους τοπικούς κανόνες: μερικά ναυάγια προστατεύονται.','Wrecks hold fish (structure). Watch for snagged nets and hooks. Check local rules: some wrecks are protected.')}),
    h('p',{class:'foot',text:ATTR}));
  if(B.sheet) B.sheet({title:T('Ναυάγιο','Wreck'),body:body}); else B.toast(label(w)); }
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function want(){ return !!(B.seabed&&B.seabed.on&&B.seabed.on()&&document.body.classList.contains('mapon')); }
function draw(){ var m=M(); if(!m) return; if(m!==map){ map=m; map.on('moveend zoomend',function(){ clearTimeout(mt); mt=setTimeout(draw,350); }); }
  if(!grp) grp=L.layerGroup();
  if(!want()||map.getZoom()<10){ grp.clearLayers(); if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  var c=map.getCenter(), b=map.getBounds();
  load(c.lat,c.lng,Math.min(400,dist(b.getSouth(),b.getWest(),b.getNorth(),b.getEast())/2+20)).then(function(){ if(!want()) return; grp.clearLayers(); var n=0;
    nearSync(c.lat,c.lng,dist(c.lat,c.lng,b.getNorth(),b.getEast())+5).forEach(function(w){ if(n>=300||!b.contains([w.lat,w.lon])||banned([w.lat,w.lon])) return; n++;
      L.marker([w.lat,w.lon],{keyboard:false,title:label(w),icon:L.divIcon({className:'mk wreck',iconSize:null,html:'<i>⚓</i><b>'+Math.round(w.d)+' m</b>'})}).on('click',function(){ info(w); }).addTo(grp); });
    if(!map.hasLayer(grp)) grp.addTo(map); }); }
window.addEventListener('alkyon-wxchange',function(){ setTimeout(draw,50); });
try{ var wasOn=false; new MutationObserver(function(){ var o=document.body.classList.contains('mapon'); if(o!==wasOn){ wasOn=o; setTimeout(draw,600); } }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
B.wrecks={load:load,nearSync:nearSync,label:label,attr:ATTR,draw:draw,_tiles:tiles,_put:function(k,w){ tiles[k]=w; }};
setTimeout(draw,1500);
})();
