/* Alkyon 4 · m-own-zone (Dinos 26/12/2026 18:20 «μπορεί να μπει μια οριοθέτηση στην θάλασσα που να δείχνει το alkyon wave;» · 18:56 «να φαίνεται όπως θα φαίνεται στους users»):
   αραιές τελείες εκεί που τελειώνει ο υπολογισμός «Κύμα Alkyon» (~10 km από ακτή, Κύπρος και Ελλάδα). Δείχνουν ως πού ΥΠΟΛΟΓΙΖΟΥΜΕ, όχι ως πού ελέγχθηκε· όχι σύνορο, όχι ασφαλής ζώνη.
   Μόνο με στρώμα Κύμα, από τώρα ως +72 h, όχι σε έξοδο. ΠΟΤΕ τελείες χωρίς ετικέτα στην οθόνη. Αρχείο: tools/own_zone_build.mjs. Διακόπτες: ownzone, coastw2. */
(function(){
'use strict';
var B=window.AK, T=B.T, HR=3600000, DATA=null, P=null, grp=null, map=null, key='', t0=0, shown=false, failT=0;
function bc(c){ return document.body.classList.contains(c); }
function M(){ try{ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }catch(e){ return null; } }
function decode(j){ return (j&&j.v===1&&Array.isArray(j.l)?j.l:[]).map(function(f){ var a=f[0], o=f[1], r=[[a/1000,o/1000]]; for(var i=2;i+1<f.length;i+=2){ a+=f[i]; o+=f[i+1]; r.push([a/1000,o/1000]); } return r; }); }
function load(){ if(DATA||P||Date.now()<failT) return P; P=fetch('data/own-zone.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ DATA=decode(j); P=null; ask(); }).catch(function(){ P=null; failT=Date.now()+60000; }); return P; }
/* πότε φαίνεται (καθαρή συνάρτηση): o = {sea,trip,flag,w2,ms,now,z} */
function want(o){ return !!(o.flag&&o.w2&&o.sea&&!o.trip&&o.z>=8&&o.z<=13&&o.ms!=null&&(o.at||o.ms>=Math.floor(o.now/HR)*HR)&&o.ms<=o.now+72*HR); }
/* στην αλλαγή της ώρας ο Χάρτης μένει λίγο στο προηγούμενο «τώρα»: δεν είναι παρελθόν */
function nowOn(W){ try{ return !!(W&&W.atNow&&W.atNow()); }catch(e){ return false; } }
function state(){ var W=B.wxTop, c=null, S=window.AlkyonSeaCore; try{ c=W&&W.cur&&W.cur(); }catch(e){}
  return {sea:bc('ndsea')&&bc('mapon'),trip:bc('ontrip')||bc('maptrip')||bc('replaying')||bc('ruling')||bc('secton')||bc('mappick'),flag:!B.flag||B.flag('ownzone'),w2:!!(S&&S.ALG==='w2a'),ms:c?c.ms:null,at:nowOn(W),now:Date.now(),z:map?map.getZoom():0}; }
/* ορθογώνια της οθόνης που η ετικέτα δεν σκεπάζει: κουμπιά, κάρτες, σταυρός και οι ετικέτες του */
function busy(){ var r=[]; [].forEach.call(document.querySelectorAll('.gpsb,.mclay,.mapbar button,.mo-btn,.wxcard,div.wxtop,.wxpill,.wxdep,.ptcard,.hzbar,.toast,.mobb,.colb,.omcred'),function(e){ var b=e.getBoundingClientRect(); if(b.width&&b.height&&getComputedStyle(e).visibility!=='hidden') r.push([b.left-6,b.top-6,b.right+6,b.bottom+6]); });
  var x=B.crossXY, m=map.getContainer().getBoundingClientRect(); if(x) r.push([m.left+x.x-34,m.top+x.y-34,m.left+x.x+34,m.top+x.y+34]); return r; }
function hits(a,rs){ return rs.some(function(b){ return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]; }); }
function inZone(p,w,hh){ if(!B.zoneCheck) return false; for(var i=-1;i<2;i++) for(var j=-1;j<2;j++){ try{ var q=map.containerPointToLatLng([p.x+i*w/2,p.y+j*hh/2]), z=B.zoneCheck(q.lat,q.lng); if(z&&z.inside) return true; }catch(e){} } return false; }
/* σημείο του χάρτη → οθόνη· με γυρισμένο χάρτη το αντίστροφο του AlkyonOrient.local (στροφή και μετατόπιση) */
function scr(c,box,O){ if(!O) return {x:box.left+c.x,y:box.top+c.y}; var a=O.local(0,0), b=O.local(100,0), d=O.local(0,100); if(!a||!b||!d) return null; var ux=(b.x-a.x)/100, uy=(b.y-a.y)/100, vx=(d.x-a.x)/100, vy=(d.y-a.y)/100, D=ux*vy-uy*vx, X=c.x-a.x, Y=c.y-a.y; return D?{x:(X*vy-Y*vx)/D,y:(Y*ux-X*uy)/D}:null; }
function place(lines){ var W=212, H=42, vw=innerWidth, rs=busy(), box=map.getContainer().getBoundingClientRect(), O=window.AlkyonOrient, rot=!!(O&&O.on&&O.on()), best=null, n=0;
  lines.forEach(function(l){ l.forEach(function(q,i){ if(i%2) return; var c=map.latLngToContainerPoint(q), s=scr(c,box,rot?O:null); if(!s) return; var x=s.x, y=s.y;
    if(x-W/2<8||x+W/2>vw-8||y<96||y>innerHeight-150) return; var d=Math.abs(x-vw/2)*.4+Math.abs(y-innerHeight*.3); if(!best||d<best.d){ if(hits([x-W/2,y-H/2,x+W/2,y+H/2],rs)||(++n<40&&inZone(c,W,H))) return; best={d:d,q:q}; } }); }); return best&&best.q; }
function clear(){ if(grp) grp.clearLayers(); if(shown){ shown=false; try{ B.wxPill.sync(); }catch(e){} } key=''; }
function draw(){ t0=0; map=M(); if(!map||!window.L) return; hook(); var s=state(); if(!want(s)){ if(shown||key) clear(); return; } if(!DATA){ load(); return; }
  var b=map.getBounds().pad(.15), k=[map.getZoom(),map.getCenter().lat.toFixed(4),map.getCenter().lng.toFixed(4),innerWidth,innerHeight,bc('wxcardopen'),bc('ptopen'),bc('mrot')?map.getContainer().parentNode.style.getPropertyValue('--mc'):''].join('|'); if(k===key) return; key=k;
  if(!grp) grp=L.layerGroup().addTo(map); grp.clearLayers(); var vis=DATA.filter(function(l){ return l.some(function(q){ return b.contains(q); }); }), at=vis.length?place(vis):null, was=shown; shown=!!at;
  if(at){ var pn=map.getPane('ownz'); if(!pn){ pn=map.createPane('ownz'); pn.style.zIndex='399'; pn.style.pointerEvents='none'; } /* πάνω από τα χρώματα του κύματος, κάτω από ζώνες, ονόματα και σημάδια (400+) */
    vis.forEach(function(l){ [['#0B1B24',6.6,.38],['#fff',4.4,.96]].forEach(function(x){ L.polyline(l,{pane:'ownz',color:x[0],weight:x[1],opacity:x[2],dashArray:'0.1 13',lineCap:'round',interactive:false,smoothFactor:1}).addTo(grp); }); });
    var m=L.marker(at,{zIndexOffset:700,keyboard:true,title:'',icon:L.divIcon({className:'ozmk',iconSize:[0,0],html:'<div class="ozl"><span><b>'+T('Κύμα Alkyon: υπολογίζουμε ως εδώ','Alkyon waves: calculated up to here')+'</b><i>'+T('δοκιμή · όχι όριο ασφαλείας ›','trial · not a safety limit ›')+'</i></span></div>'})}); m.on('click',function(e){ try{ L.DomEvent.stop(e); }catch(x){} sheet(); }); m.addTo(grp); var el=m.getElement(); if(el){ el.setAttribute('role','button'); el.setAttribute('aria-label',T('Κύμα Alkyon: υπολογίζουμε ως εδώ, όχι όριο ασφαλείας. Τι σημαίνει','Alkyon waves: calculated up to here, not a safety limit. What it means')); } }
  if(was!==shown) try{ B.wxPill.sync(); }catch(e){} }
function sheet(){ var h=B.h, P1=function(t){ return h('p',{class:'wnp',text:t}); }; return B.sheet({stack:true,title:T('Ως πού φτάνει το «Κύμα Alkyon»','How far “Alkyon waves” reach'),body:h('div',null,
  P1(T('Από την ακτή ως τις τελείες (περίπου 10 km) υπολογίζουμε τη δική μας εκτίμηση κύματος. Βάλε τον σταυρό μέσα για να τη δεις. Έξω από τις τελείες υπάρχει μόνο το κύμα ανοιχτά.','From the shore to the dots (about 10 km) we calculate our own wave estimate. Put the crosshair inside to see it. Beyond the dots there is only the open-sea forecast.')),
  P1(T('Δεν είναι σύνορο ούτε ασφαλής ζώνη. Το πραγματικό κύμα μπορεί να είναι ψηλότερο, και μέσα και έξω.','It is not a border or a safe zone. The real waves may be higher, both inside and outside.')),
  P1(T('Είναι δοκιμή: για την Κύπρο και την Ελλάδα δεν έχουμε αρκετές μετρήσεις, και σε σημαδούρες της δυτικής Μεσογείου έβγαινε συχνά χαμηλή. Προς τις τελείες, όταν ο καιρός έρχεται από ανοιχτή θάλασσα, γίνεται σχεδόν ίδια με τα ανοιχτά. Τα όριά σου κρίνονται από τα ανοιχτά· η εκτίμηση μπορεί μόνο να κάνει το «✓» πιο αυστηρό («!»), ποτέ το αντίθετο.','It is a trial: we do not have enough measurements for Cyprus and Greece, and at buoys in the western Mediterranean it often read low. Towards the dots, when the weather comes from the open sea, it becomes almost the same as the open sea. Your limits are judged by the open sea; the estimate can only make a “✓” stricter (“!”), never the opposite.')))}); }
function ask(){ if(t0) return; t0=setTimeout(draw,220); }
var hooked=false; function hook(){ if(hooked||!map) return; hooked=true; map.on('moveend zoomend resize',ask); map.on('zoomstart',function(){ if(shown){ clear(); } }); }
['alkyon-windhour','alkyon-wxcard','alkyon-rotend','alkyon-rot','alkyon-seareg','resize'].forEach(function(n){ window.addEventListener(n,function(){ if(n==='alkyon-rot'){ if(shown) clear(); return; } /* όσο γυρίζει ο χάρτης σβηστές· ξαναβγαίνουν στο alkyon-rotend */ ask(); }); });
try{ new MutationObserver(ask).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
try{ if(B.on) B.on('flags',function(){ key=''; ask(); }); }catch(e){}
setInterval(function(){ if(!document.hidden&&(shown||bc('ndsea'))) ask(); },4000);
B.ownZone={shown:function(){ return shown; },sync:ask,sheet:sheet,_want:want,_decode:decode,_scr:scr,_data:function(){ return DATA; }}; ask();
})();
