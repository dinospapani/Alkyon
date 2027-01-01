/* Alkyon 4 · m-own-zone (Dinos 26/12/2026 18:20 «μπορεί να μπει μια οριοθέτηση στην θάλασσα που να δείχνει το alkyon wave;» · 18:56 «να φαίνεται όπως θα φαίνεται στους users»):
   αραιές τελείες εκεί που τελειώνει ο υπολογισμός «Κύμα Alkyon» (~10 km από ακτή, Κύπρος και Ελλάδα). Δείχνουν ως πού ΥΠΟΛΟΓΙΖΟΥΜΕ, όχι ως πού ελέγχθηκε· όχι σύνορο, όχι ασφαλής ζώνη.
   Μόνο με στρώμα Κύμα, από τώρα ως +72 h, όχι σε έξοδο. m-map-declutter (Dinos 1/1/2027 10:24): χωρίς μόνιμη ετικέτα· μικρή εισαγωγή μία φορά ανά λογαριασμό, και η εξήγηση μένει στην ετικέτα του σταυρού και στα Στρώματα. Αρχείο: tools/own_zone_build.mjs. Διακόπτες: ownzone, coastw2. */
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
function clear(){ if(grp) grp.clearLayers(); VIS=[]; if(shown){ shown=false; try{ B.wxPill.sync(); }catch(e){} } key=''; if(iEl) intro(); }
function draw(){ t0=0; map=M(); if(!map||!window.L) return; hook(); var s=state(); if(!want(s)){ if(shown||key) clear(); return; } if(!DATA){ load(); return; }
  var b=map.getBounds().pad(.15), k=[map.getZoom(),map.getCenter().lat.toFixed(4),map.getCenter().lng.toFixed(4),innerWidth,innerHeight,bc('wxcardopen'),bc('ptopen'),bc('mrot')?map.getContainer().parentNode.style.getPropertyValue('--mc'):''].join('|'); if(k===key) return; key=k;
  if(!grp) grp=L.layerGroup().addTo(map); grp.clearLayers(); var b0=map.getBounds(), vis=DATA.filter(function(l){ return l.some(function(q){ return b.contains(q); }); }), was=shown; shown=vis.some(function(l){ return l.some(function(q){ return b0.contains(q); }); }); VIS=vis;
  if(vis.length){ var pn=map.getPane('ownz'); if(!pn){ pn=map.createPane('ownz'); pn.style.zIndex='399'; pn.style.pointerEvents='none'; } /* πάνω από τα χρώματα του κύματος, κάτω από ζώνες, ονόματα και σημάδια (400+) */
    vis.forEach(function(l){ [['#0B1B24',6.6,.38],['#fff',4.4,.96]].forEach(function(x){ L.polyline(l,{pane:'ownz',color:x[0],weight:x[1],opacity:x[2],dashArray:'0.1 13',lineCap:'round',interactive:false,smoothFactor:1}).addTo(grp); }); }); }
  if(was!==shown) try{ B.wxPill.sync(); }catch(e){} introSoon(); }
/* ---------- εισαγωγή, μία φορά ανά λογαριασμό. Άλλαξε η σημασία των τελειών; ανέβασε το VER και ξαναβγαίνει ---------- */
var SEEN='alkyon-v4-ozseen', VER=1, VIS=[], iEl=null, iOff=false, iT=0;
function who(){ var s=null; try{ s=B.cloud&&B.cloud.session?B.cloud.session():null; }catch(e){} return (s&&s.uid)||'-'; }
function seen(){ var o=null; try{ o=B.ls.get(SEEN,null); }catch(e){} return !!(o&&typeof o==='object'&&o[who()]>=VER); }
function iGone(){ if(iEl){ iEl.remove(); iEl=null; } }
var iTap=0; ['pointerdown','wheel','keydown'].forEach(function(n){ window.addEventListener(n,function(){ iTap=Date.now(); },{capture:true,passive:true}); });
function iLeave(u){ if(iEl){ iGone(); if(u||Date.now()-iTap<4000) iOff=true; } } /* έφυγε από κίνηση του χρήστη χωρίς «Κατάλαβα»: ξανά στην επόμενη συνεδρία, όχι σε κάθε μετακίνηση ή ζουμ. Αν μετακινήθηκε μόνος του ο χάρτης (άνοιγμα, «Πήγαινε στο σημείο»), απλώς περιμένει */
function iOk(){ var o=null; try{ o=B.ls.get(SEEN,null); }catch(e){} o=Object.assign({},o&&typeof o==='object'?o:{}); o[who()]=VER; try{ B.ls.set(SEEN,o); }catch(e){} iOff=true; iGone(); }
function iBlock(){ return !bc('mapon')||bc('ontrip')||bc('maptrip')||bc('mobnav')||bc('ptopen')||bc('replaying')||bc('ruling')||bc('secton')||bc('mappick')||!!document.querySelector('.sheet.on,.mobok')||!!(B.mobSearch&&B.mobSearch()); }
function introSoon(){ iUser(); if(iOff||iT) return; iT=setTimeout(function(){ iT=0; intro(); },iEl?60:900); }
function intro(){ iUser(); if(iOff) return; if(iEl&&(iBlock()||!shown)){ iLeave(); return; } if(!shown||!map||iBlock()||seen()||(!iEl&&document.querySelector('.toast.on'))) return; var G=B.wxPill&&B.wxPill.geo; if(!G) return;
  var nw=!iEl, el=iEl; if(nw){ el=document.createElement('div'); el.className='ozin'; el.setAttribute('role','region'); el.setAttribute('aria-label',T('Κύμα Alkyon','Alkyon waves')); var hd=document.createElement('div'), b=document.createElement('b'), k=document.createElement('button'), p=document.createElement('p'), a=document.createElement('i'); hd.className='ozih'; b.textContent=T('Κύμα Alkyon','Alkyon waves'); k.type='button'; k.textContent=T('Κατάλαβα','Got it'); k.addEventListener('click',iOk); hd.append(b,k); a.className='ozia'; a.setAttribute('aria-hidden','true');
    p.textContent=T('Η δική μας εκτίμηση κύματος, από την ακτή ως τις τελείες. Δοκιμή, όχι όριο ασφαλείας. Το πραγματικό κύμα μπορεί να είναι ψηλότερο.','Our own wave estimate, from the shore to these dots. A trial, not a safety limit. Real waves may be higher.'); el.append(a,hd,p); el.style.visibility='hidden'; document.body.append(el); }
  var w=el.offsetWidth, hh=el.offsetHeight, vw=window.innerWidth, vh=window.innerHeight, P=26, top=G.safeTop(), box=map.getContainer().getBoundingClientRect(), O=window.AlkyonOrient, rot=!!(O&&O.on&&O.on()), obs=G.hard().concat(G.marks()), Z=G.zones(), best=null, n=0;
  [].forEach.call(document.querySelectorAll('.wxpill,.wxdep'),function(e){ var r=e.getBoundingClientRect(); if(!e.hidden&&r.width) obs.push(r); }); var x0=B.crossXY; if(x0) obs.push({left:box.left+x0.x-16,top:box.top+x0.y-16,right:box.left+x0.x+16,bottom:box.top+x0.y+16});
  function free(r){ return r.left>=8&&r.right<=vw-8&&r.top>=top&&r.bottom<=vh-4&&!obs.some(function(o){ return G.hit(r,o,4); })&&!Z.some(function(p){ return G.polyHit(r,p); }); }
  function tryAt(s){ if(s.x<20||s.x>vw-20||s.y<top||s.y>vh-20||n>600) return; [1,-1].forEach(function(dir){ var d=Math.abs(s.x-vw/2)+Math.abs(s.y-vh*.5)+(dir<0?30:0), y=dir>0?s.y+P:s.y-P-hh; [s.x-w/2,8,vw-8-w].forEach(function(x,k){ var e=d+k*8; if(best&&e>=best.d) return; x=Math.min(Math.max(x,8),vw-8-w); var ax=s.x-x; if(ax<18||ax>w-18) return; n++; var r={left:x,top:y,right:x+w,bottom:y+hh}, t={left:s.x-7,right:s.x+7,top:Math.min(s.y-7,y),bottom:Math.max(s.y+7,y+2)}; if(free(r)&&!obs.some(function(o){ return G.hit(t,o); })) best={d:e,x:x,y:y,ax:ax,dir:dir}; }); }); }
  VIS.forEach(function(l){ var p=null; l.forEach(function(q){ var s=G.scr(map.latLngToContainerPoint(q),box,rot?O:null); if(s&&p){ var m=Math.min(60,Math.ceil(Math.max(Math.abs(s.x-p.x),Math.abs(s.y-p.y))/26)); for(var i=1;i<=m;i++) tryAt({x:p.x+(s.x-p.x)*i/m,y:p.y+(s.y-p.y)*i/m}); } p=s; }); }); /* οι κορυφές της γραμμής είναι αραιές: δοκιμάζονται και σημεία ανάμεσα */
  if(!best){ if(nw) el.remove(); else { iGone(); } return; } /* καμία ελεύθερη θέση: περιμένει, δεν μετρά ως διαβασμένη */
  iEl=el; el.classList.toggle('up',best.dir<0); el.style.left=Math.round(best.x)+'px'; el.style.top=Math.round(best.y)+'px'; el.style.setProperty('--ax',Math.round(best.ax)+'px'); el.style.visibility=''; }
function sheet(){ var h=B.h, P1=function(t){ return h('p',{class:'wnp',text:t}); }; return B.sheet({stack:true,title:T('Ως πού φτάνει το «Κύμα Alkyon»','How far “Alkyon waves” reach'),body:h('div',null,
  P1(T('Από την ακτή ως τις τελείες (περίπου 10 km) υπολογίζουμε τη δική μας εκτίμηση κύματος. Βάλε τον σταυρό μέσα για να τη δεις. Έξω από τις τελείες υπάρχει μόνο το κύμα ανοιχτά.','From the shore to the dots (about 10 km) we calculate our own wave estimate. Put the crosshair inside to see it. Beyond the dots there is only the open-sea forecast.')),
  P1(T('Δεν είναι σύνορο ούτε ασφαλής ζώνη. Το πραγματικό κύμα μπορεί να είναι ψηλότερο, και μέσα και έξω.','It is not a border or a safe zone. The real waves may be higher, both inside and outside.')),
  P1(T('Είναι δοκιμή: για την Κύπρο και την Ελλάδα δεν έχουμε αρκετές μετρήσεις, και σε σημαδούρες της δυτικής Μεσογείου έβγαινε συχνά χαμηλή. Προς τις τελείες, όταν ο καιρός έρχεται από ανοιχτή θάλασσα, γίνεται σχεδόν ίδια με τα ανοιχτά. Τα όριά σου κρίνονται από τα ανοιχτά· η εκτίμηση μπορεί μόνο να κάνει το «✓» πιο αυστηρό («!»), ποτέ το αντίθετο.','It is a trial: we do not have enough measurements for Cyprus and Greece, and at buoys in the western Mediterranean it often read low. Towards the dots, when the weather comes from the open sea, it becomes almost the same as the open sea. Your limits are judged by the open sea; the estimate can only make a “✓” stricter (“!”), never the opposite.')))}); }
function ask(){ if(t0) return; t0=setTimeout(draw,220); }
var hooked=false; function hook(){ if(hooked||!map) return; hooked=true; map.on('moveend zoomend resize',ask); map.on('dragstart',function(){ iLeave(true); }); map.on('zoomstart',function(){ if(shown){ clear(); } }); }
['alkyon-windhour','alkyon-wxcard','alkyon-rotend','alkyon-rot','alkyon-seareg','resize'].forEach(function(n){ window.addEventListener(n,function(){ if(n==='alkyon-rot'){ if(shown) clear(); return; } /* όσο γυρίζει ο χάρτης σβηστές· ξαναβγαίνουν στο alkyon-rotend */ ask(); }); });
try{ new MutationObserver(ask).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
try{ if(B.on) B.on('flags',function(){ key=''; ask(); }); }catch(e){}
setInterval(function(){ if(!document.hidden&&(shown||bc('ndsea'))) ask(); },4000);
var iWho=null; function iUser(){ var w=who(); if(iWho!==null&&iWho!==w){ iGone(); iOff=false; } iWho=w; } /* άλλος λογαριασμός: δική του εισαγωγή */
B.ownZone={shown:function(){ return shown; },can:function(){ var S=window.AlkyonSeaCore; return (!B.flag||B.flag('ownzone'))&&!!(S&&S.ALG==='w2a')&&bc('ndsea'); },intro:introSoon,sync:ask,sheet:sheet,_want:want,_decode:decode,_data:function(){ return DATA; }}; ask();
})();
