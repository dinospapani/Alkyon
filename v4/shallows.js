/* Alkyon 4 · Ρηχά νερά και ξέρες (όπως η σκίαση ρηχών στους ναυτικούς χάρτες)
   1.13.4: από το πλέγμα βάθους EMODnet: σκίαση 0–2 / 2–5 / 5–10 m (κουκκίδες κάτω από 5 m) και ⚠ στις ξέρες ≤ 10 m που δεν ακουμπούν στην ακτή.
   1.13.6: σε σταθερά κομμάτια 0,25° που κρατιούνται στο κινητό (Cache Storage): δεν ξαναφορτώνει σε κάθε μετακίνηση και δουλεύει
           και χωρίς σύνδεση όπου έχεις ήδη δει. + ξέρες, βράχοι και ναυάγια από το OpenStreetMap (seamarks, shoals.js), με βάθος όπου υπάρχει.
   Ενδεικτικό: δεν είναι ναυτικός χάρτης και δεν αντικαθιστά βυθόμετρο. */
(function(){
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KEY='alkyon-v4-shallow', on=!!ls.get(KEY,false), map=null, cv=null, grp=null, busy=0, mt=0, legEl=null;
var LIM=10, TS=0.25, RES=1/960, CN='alkyon-shallow-v1', TILES={}, PEND={}, SH=null, shP=null;
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function pane(){ var p=map.getPane('shPane')||map.createPane('shPane'); p.style.zIndex='338'; p.style.pointerEvents='none'; return p; }
function pin(c){ try{ L.DomUtil.setPosition(c,map.containerPointToLayerPoint([0,0])); }catch(e){} }
function loadBathy(){ return window.AlkyonBathy?Promise.resolve():new Promise(function(res){ var s=document.createElement('script'); s.src='../bathy-lines.js'; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
function loadShoals(){ if(SH) return Promise.resolve(SH); if(shP) return shP; shP=(window.ALKYON_SHOALS?Promise.resolve():new Promise(function(res){ var s=document.createElement('script'); s.src='../shoals.js'; s.onload=res; s.onerror=res; document.head.appendChild(s); })).then(function(){ SH=window.ALKYON_SHOALS||[]; return SH; }); return shP; }
function ensure(){ var m=M(); if(!m) return false; if(m!==map){ map=m; cv=null;
    map.on('moveend zoomend',function(){ clearTimeout(mt); mt=setTimeout(refresh,250); }); }
  /* 1.14.5: πλακίδια που κινούνται μαζί με τον χάρτη (όχι ένας καμβάς στο μέγεθος της οθόνης) */
  if(!cv){ pane(); cv=B.ovTiles(map,'shPane',paintTile); }
  if(!grp) grp=L.layerGroup(); return true; }
/* ---------- ξέρες από το πλέγμα: ρηχά κελιά (≤ LIM) που δεν ακουμπούν σε ξηρά ή κενό ---------- */
function analyze(g){
  var w=g.w, hh=g.h, d=g.data, seen=new Uint8Array(w*hh), shoals=[], n=0;
  function sh(i){ var v=d[i]; return v>0&&v<=LIM; }
  for(var s=0;s<w*hh;s++){ if(!sh(s)) continue; n++; if(seen[s]) continue;
    var st=[s], cells=0, coast=false, edge=false, mn=1e9, mi=s; seen[s]=1;
    while(st.length){ var i=st.pop(), x=i%w, y=(i-x)/w; cells++; if(d[i]<mn){ mn=d[i]; mi=i; }
      if(x===0||y===0||x===w-1||y===hh-1) edge=true;
      for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){ if(!dx&&!dy) continue; var xx=x+dx, yy=y+dy; if(xx<0||yy<0||xx>=w||yy>=hh) continue; var j=yy*w+xx, v=d[j];
        if(!(v>0)){ coast=true; continue; } if(v<=LIM&&!seen[j]){ seen[j]=1; st.push(j); } } }
    if(!coast&&!edge&&cells<=400&&mn<=HZD&&farLand(g,mi%w,Math.floor(mi/w))) shoals.push({x:mi%w,y:Math.floor(mi/w),d:mn,c:cells}); }
  shoals.sort(function(a,b){ return a.d-b.d; });
  return {n:n,shoals:shoals.slice(0,40)}; }
/* shoal-calm (Κ1.66, «Better design» εγκρίθηκε 9/12 19:27): οι ναυτικοί χάρτες δείχνουν τα ρηχά με σκίαση/ισοβαθείς και βάζουν σύμβολο κινδύνου
   μόνο σε απομονωμένο κίνδυνο. ⚠ από το πλέγμα μόνο αν το ελάχιστο βάθος ≤ HZD (3 m) και η στεριά απέχει ≥ FAR (300 m)· τα γύρω κελιά είναι ήδη > 10 m
   (αλλιώς θα ανήκαν στο ίδιο ρηχό κομμάτι), άρα «πιο ρηχό από τα γύρω» ισχύει από την κατασκευή. Η προειδοποίηση πορείας ΔΕΝ αλλάζει (όλα τα κελιά). */
var HZD=3, FAR=300;
function farLand(g,x,y){ var la=g.y0+g.dy*(y+0.5), mx=Math.abs(g.dx)*111320*Math.cos(la*Math.PI/180), my=Math.abs(g.dy)*111320, rx=Math.ceil(FAR/mx), ry=Math.ceil(FAR/my);
  for(var j=Math.max(0,y-ry);j<=Math.min(g.h-1,y+ry);j++) for(var i=Math.max(0,x-rx);i<=Math.min(g.w-1,x+rx);i++){ var v=g.data[j*g.w+i]; if(v>0) continue; var ex=(i-x)*mx, ey=(j-y)*my; if(ex*ex+ey*ey<FAR*FAR) return false; }
  return true; }
function ll(g,x,y){ return [g.y0+g.dy*(y+0.5),g.x0+g.dx*(x+0.5)]; }
/* ---------- κομμάτια 0,25° με μνήμη στο κινητό ---------- */
function tkey(i,j){ return i+'_'+j; }
function pack(g){ var q=new Int16Array(g.data.length); for(var i=0;i<q.length;i++){ var v=g.data[i]; q[i]=v>0?Math.min(32000,Math.round(v*10)):(v<0?-1:0); } return {w:g.w,h:g.h,x0:g.x0,y0:g.y0,dx:g.dx,dy:g.dy,q:q}; }
function unpack(o){ var d=new Float32Array(o.q.length); for(var i=0;i<d.length;i++) d[i]=o.q[i]>0?o.q[i]/10:(o.q[i]<0?-1:0); return {w:o.w,h:o.h,x0:o.x0,y0:o.y0,dx:o.dx,dy:o.dy,data:d}; }
/* shoal-calm: με «καλύτερο βάθος» (ΤΚΧ) το βελτιωμένο πλέγμα κρατιέται κι αυτό, μαζί με το «safe» (προειδοποίηση πορείας), σε κλειδί με την έκδοση της εφαρμογής
   (τα δεδομένα ΤΚΧ/δορυφόρου αλλάζουν μόνο με νέα έκδοση). Πριν ξαναϋπολογιζόταν σε κάθε άνοιγμα. Μορφή: κεφαλίδα 6×f64 + data (+ safe) σε Int16 ×10. */
function cacheGet(k){ try{ if(!window.caches) return Promise.resolve(null); return caches.open(CN).then(function(c){ return c.match('/__sh/'+k); }).then(function(r){ if(!r) return null; return r.arrayBuffer().then(function(b){ var hd=new Float64Array(b,0,6), N=hd[0]*hd[1], q=new Int16Array(b.slice(48,48+N*2)), g=unpack({w:hd[0],h:hd[1],x0:hd[2],y0:hd[3],dx:hd[4],dy:hd[5],q:q});
      if(b.byteLength>=48+N*4){ g.safe=unpack({w:hd[0],h:hd[1],x0:0,y0:0,dx:0,dy:0,q:new Int16Array(b.slice(48+N*2,48+N*4))}).data; g.dls=true; } return g; }); }).catch(function(){ return null; }); }catch(e){ return Promise.resolve(null); } }
function cachePut(k,g){ try{ if(!window.caches) return; var p=pack(g), ps=g.safe?pack({data:g.safe}):null, b=new ArrayBuffer(48+p.q.byteLength*(ps?2:1)); new Float64Array(b,0,6).set([p.w,p.h,p.x0,p.y0,p.dx,p.dy]); new Int16Array(b,48).set(p.q); if(ps) new Int16Array(b,48+p.q.byteLength).set(ps.q);
    caches.open(CN).then(function(c){ return c.put('/__sh/'+k,new Response(b,{headers:{'content-type':'application/octet-stream'}})); }).catch(function(){}); }catch(e){} }
function tile(i,j){ var k=tkey(i,j); if(TILES[k]) return Promise.resolve(TILES[k]); if(PEND[k]) return PEND[k];
  var DB=B.depthBest&&(B.depthBest.on()||(B.depthBest.any&&B.depthBest.any()))?B.depthBest:null; /* depth 1.14.266: και τα πακέτα για όλους */ /* dls-data Γ 1.14.222: καλύτερη πηγή ανά ζώνη (admin + testers)· χωρίς την κοινή μνήμη (κρατά και το «safe») */
  var ck=DB?'b'+(window.ALKYON_VERSION||'')+'_'+k:k;
  PEND[k]=cacheGet(ck).then(function(g){ if(g) return g; var b={w:+(i*TS).toFixed(4),s:+(j*TS).toFixed(4),e:+((i+1)*TS).toFixed(4),n:+((j+1)*TS).toFixed(4)};
      return loadBathy().then(function(){ if(!window.AlkyonBathy) throw new Error('nobathy'); return window.AlkyonBathy.fetchGrid(b,RES); }).then(function(gg){ if(DB) return DB.improve(b,gg).then(function(g2){ cachePut(ck,g2||gg); return g2||gg; }); cachePut(k,gg); return gg; }); })
    .then(function(g){ var t={g:g,a:analyze(g),img:null}; TILES[k]=t; delete PEND[k]; return t; },function(e){ delete PEND[k]; throw e; });
  return PEND[k]; }
function need(){ var b=map.getBounds().pad(.35), out=[]; for(var i=Math.floor(b.getWest()/TS);i<=Math.floor(b.getEast()/TS);i++) for(var j=Math.floor(b.getSouth()/TS);j<=Math.floor(b.getNorth()/TS);j++) out.push([i,j]); return out; }
/* ---------- σχεδίαση ---------- */
function sat(){ var v=ls.get('alkyon-v4-map',null); return !v||v.base!=='osm'; }
function band(v){ return v<=2?0:v<=5?1:2; }
/* 1.13.8: με ανοιχτό χρώμα καιρού (κύμα, άνεμος) τα μπλε χάνονται μέσα στα χρώματα· τότε λευκά, πιο έντονα και με περίγραμμα */
function wxOn(){ return [].some.call(document.querySelectorAll('canvas.wxfill'),function(c){ return c.style.opacity!=='0'&&c.width>0; }); }
function tileImg(t,S){ var W=wxOn(), key=S+(W?'w':''); if(t.img&&t.imgS===key) return t.img; var g=t.g, col=W?[[255,255,255,.9],[230,242,255,.7],[205,225,250,.48]]:S?[[170,245,255,.74],[80,200,250,.56],[35,135,225,.40]]:[[20,95,195,.62],[45,125,210,.46],[95,160,225,.30]]; /* 1.14.8: πιο έντονα και πιο διακριτά */
  var pc=document.createElement('canvas'); pc.width=g.w; pc.height=g.h; var px=pc.getContext('2d'), im=px.createImageData(g.w,g.h), dd=im.data;
  for(var i=0;i<g.w*g.h;i++){ var v=g.data[i]; if(!(v>0&&v<=LIM)) continue; var k=col[band(v)], o=i*4; dd[o]=k[0]; dd[o+1]=k[1]; dd[o+2]=k[2]; dd[o+3]=Math.round(255*k[3]); }
  px.putImageData(im,0,0); t.img=pc; t.imgS=key; return pc; }
var KIND={r:T('βράχος κάτω από το νερό','submerged rock'),a:T('βράχος στην επιφάνεια','rock awash'),c:T('βράχος που σκεπάζεται','rock that covers'),R:T('βράχος','rock'),w:T('ναυάγιο','wreck'),o:T('εμπόδιο','obstruction'),f:T('ύφαλος','reef'),s:T('ξέρα','shoal')};
function kind(c){ return KIND[c]||T('ξέρα','shoal'); }
/* wreck-warn 1.14.218 (Dinos 9/12 09:42 «Ναι, σε όλο τον κόσμο»): ⚠ μόνο για πραγματικό κίνδυνο πλοήγησης.
   Ναυάγιο πιο βαθιά από LIM (10 m) → όχι ⚠, όχι συναγερμός (φαίνεται ως ⚓ στη «Δομή βυθού»). Ναυάγιο χωρίς βάθος → μένει ⚠ «άγνωστο βάθος». */
function isHaz(s){ return !(s&&s[3]==='w'&&s[2]!=null&&s[2]>LIM); }
/* dls-data Γ 1.14.222: βράχοι ΤΚΧ (layer 26) πάνω από 30 m από την ακτογραμμή → ⚠ (admin + testers)· διπλοί με OSM (≤ ~50 m) → ένας */
var DR=null, DRP=null;
function dlsRocks(){ if(!(B.depthBest&&B.depthBest.on())) return []; if(DR) return DR; if(!DRP) DRP=(B.dlsGet?B.dlsGet('cy-rocks.json'):fetch('data/cy-rocks.json')).then(function(r){ return r.ok?r.json():null; }).then(function(j){ DR=(j&&j.r||[]).map(function(x){ return [x[0],x[1],null,'R','',1]; }); try{ draw(); }catch(e){} return DR; }).catch(function(){ DRP=null; return []; }); return []; }
/* shoal-calm: υπολογίζεται μία φορά (ξανά μόνο όταν αλλάξουν SH ή οι βράχοι ΤΚΧ)· διπλά ΤΚΧ/OSM σε ~50 m με χωρικό πλέγμα αντί για σάρωση όλης της λίστας */
var ASm={sh:null,r:null,v:null};
function allShoals(){ var R=dlsRocks(), S0=SH||[]; if(!R.length) return S0; if(ASm.sh===S0&&ASm.r===R) return ASm.v; var cell={}, ck=function(a,b){ return Math.floor(a/0.00045)+'_'+Math.floor(b/0.00055); };
  S0.forEach(function(s){ cell[ck(s[0],s[1])]=1; }); function dup(r){ var y=Math.floor(r[0]/0.00045), x=Math.floor(r[1]/0.00055); for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++) if(cell[(y+dy)+'_'+(x+dx)]) return S0.some(function(s){ return Math.abs(s[0]-r[0])<0.00045&&Math.abs(s[1]-r[1])<0.00055; }); return false; }
  ASm={sh:S0,r:R,v:S0.concat(R.filter(function(r){ return !dup(r); }))}; return ASm.v; }
B.shoalIsHazard=isHaz;
/* shoal-calm: ⚠ του πλέγματος χωρίς κόκκινο «x m» (το βάθος στο πάτημα)· ομάδα σημείων (ζουμ < 14) με αριθμό δίπλα στο ⚠ */
function shoalMk(lat,lon,dep,src,nm,wk,more,grp2){ var lbl=src==='emod'?'':dep!=null?((dep<1?'<1':Math.round(dep))+' m'):(wk?'?':'');
  return L.marker([lat,lon],{keyboard:false,title:grp2?T((more+1)+' κίνδυνοι εδώ',(more+1)+' hazards here'):'',icon:L.divIcon({className:'mk shoal'+(src!=='emod'?' osm':'')+(grp2?' grp':''),iconSize:null,html:'<i>⚠</i>'+(grp2?'<em>'+(more+1)+'</em>':'')+(lbl&&!grp2?'<b>'+lbl.replace(/</g,'&lt;')+'</b>':'')})})
    .on('click',function(){ B.toast(src!=='emod'?((src==='dls'?T('Από το ΤΚΧ: ','From DLS: '):T('Από το OpenStreetMap: ','From OpenStreetMap: '))+(nm||T('ξέρα / βράχος','shoal / rock'))+(dep!=null?T(' · βάθος ~',' · depth ~')+dep+' m':(wk?T(' · άγνωστο βάθος',' · depth unknown'):''))+T(' (σήμα χάρτη, ενδεικτικό).',' (chart mark, indicative).')+(more?T(' Και '+more+' ακόμα πολύ κοντά.',' And '+more+' more very close by.'):'')):(T('Ξέρα μακριά από την ακτή: ελάχιστο βάθος ~','Offshore shoal: minimum depth ~')+(dep<1?'<1':Math.round(dep))+T(' m (EMODnet, ενδεικτικό· μπορεί να είναι πιο ρηχή).',' m (EMODnet, indicative; it may be shallower).')),8000); }); }
/* 1.14.8: ισοβαθείς 10 / 5 / 2 m (όπως οι γραμμές στους ναυτικούς χάρτες), από το ίδιο πλέγμα, σε ενιαίο πλέγμα όλου του χάρτη
   ώστε οι γραμμές να συνεχίζουν από πλακίδιο σε πλακίδιο. Στεριά = 0 m, άρα η γραμμή των 10 m κλείνει μέσα της τα ρηχά και τις ξέρες. */
var dI=1e9, dJ=1e9, dT=null; /* 1.14.11: το τελευταίο κομμάτι, για να μη φτιάχνει κλειδί σε κάθε κελί */
function dAt(gx,gy){ var lon=(gx+0.5)*RES, lat=(gy+0.5)*RES, ti=Math.floor(lon/TS), tj=Math.floor(lat/TS), t; if(ti===dI&&tj===dJ) t=dT; else { t=TILES[tkey(ti,tj)]; dI=ti; dJ=tj; dT=t; } if(!t) return NaN; var g=t.g, x=Math.floor((lon-g.x0)/g.dx), y=Math.floor((lat-g.y0)/g.dy); /* 1.14.9: στα όρια των κομματιών το πλέγμα μπορεί να πέφτει μισό κελί έξω· κρατάμε το πιο κοντινό κελί, αλλιώς η γραμμή κοβόταν */ if(x<-1||y<-1||x>g.w||y>g.h) return NaN; x=Math.max(0,Math.min(g.w-1,x)); y=Math.max(0,Math.min(g.h-1,y)); var v=g.data[y*g.w+x]; return v>0?v:0; }
var MS={1:[[3,0]],2:[[0,1]],3:[[3,1]],4:[[1,2]],5:[[3,0],[1,2]],6:[[0,2]],7:[[3,2]],8:[[2,3]],9:[[0,2]],10:[[0,1],[2,3]],11:[[1,2]],12:[[3,1]],13:[[0,1]],14:[[3,0]]};
function contours(c,P,U,N,W,S){ var sw=U(0,N), ne=U(N,0), gx0=Math.floor(sw.lng/RES)-1, gx1=Math.ceil(ne.lng/RES)+1, gy0=Math.floor(sw.lat/RES)-1, gy1=Math.ceil(ne.lat/RES)+1, w=gx1-gx0+1, hh=gy1-gy0+1;
  if(w*hh>120000) return; var V=new Float32Array(w*hh), X=new Float64Array(w), Y=new Float64Array(hh), any=false;
  for(var j=0;j<hh;j++) for(var i=0;i<w;i++){ var v=dAt(gx0+i,gy0+j); V[j*w+i]=v; if(v>0&&v<=LIM) any=true; }
  if(!any) return; var la0=(gy0+0.5)*RES, lo0=(gx0+0.5)*RES;
  for(i=0;i<w;i++) X[i]=P(la0,(gx0+i+0.5)*RES)[0]; for(j=0;j<hh;j++) Y[j]=P((gy0+j+0.5)*RES,lo0)[1];
  var col=W?'10,40,80':S?'255,255,255':'15,60,130';
  var z0=map.getZoom(); [[10,1.7,.95,null],[5,1.15,.8,null],[2,1,.7,[3,3]]].filter(function(LV){ return z0>=13||LV[0]===10||(z0>=12&&LV[0]===5); }).forEach(function(LV){ /* 1.14.11: σε μακρινό ζουμ μόνο 10 m (και 5 m από 12), πιο γρήγορο και πιο καθαρό */ var L0=LV[0]; c.beginPath();
    for(var j2=0;j2<hh-1;j2++) for(var i2=0;i2<w-1;i2++){ var a=V[j2*w+i2], b=V[j2*w+i2+1], cc=V[(j2+1)*w+i2+1], d=V[(j2+1)*w+i2]; if(a!==a||b!==b||cc!==cc||d!==d) continue; if(L0<10&&(!a||!b||!cc||!d)) continue; /* 1.14.9: η γραμμή των 10 m κάνει και το περίγραμμα γύρω από στεριά και νησάκια (απότομες ακτές)· οι 5 / 2 m όχι πάνω στην ακτή, για να μην πέφτουν και οι τρεις μαζί */
      var k=(a<L0?1:0)|(b<L0?2:0)|(cc<L0?4:0)|(d<L0?8:0), sg=MS[k]; if(!sg) continue;
      for(var q=0;q<sg.length;q++){ var e=sg[q];
        for(var r=0;r<2;r++){ var ed=e[r], px, py, t;
          if(ed===0){ t=(L0-a)/(b-a); px=X[i2]+(X[i2+1]-X[i2])*t; py=Y[j2]; }
          else if(ed===1){ t=(L0-b)/(cc-b); px=X[i2+1]; py=Y[j2]+(Y[j2+1]-Y[j2])*t; }
          else if(ed===2){ t=(L0-d)/(cc-d); px=X[i2]+(X[i2+1]-X[i2])*t; py=Y[j2+1]; }
          else { t=(L0-a)/(d-a); px=X[i2]; py=Y[j2]+(Y[j2+1]-Y[j2])*t; }
          if(r===0) c.moveTo(px,py); else c.lineTo(px,py); } } }
    c.setLineDash(LV[3]||[]); c.lineWidth=LV[1]; c.lineJoin='round'; c.lineCap='round'; c.strokeStyle='rgba('+col+','+LV[2]+')';
    if(S&&!W){ c.save(); c.lineWidth=LV[1]+1.6; c.strokeStyle='rgba(0,30,60,.28)'; c.stroke(); c.restore(); }
    c.stroke(); }); c.setLineDash([]); }
var visNow=false;
function paintTile(c,P,U,N,co){
  if(!visNow) return; var S=sat(), sw=U(0,N), ne=U(N,0);
  for(var i=Math.floor(sw.lng/TS);i<=Math.floor(ne.lng/TS);i++) for(var j=Math.floor(sw.lat/TS);j<=Math.floor(ne.lat/TS);j++){ var t=TILES[tkey(i,j)]; if(!t) continue;
    var g=t.g, p0=P(g.y0,g.x0), p1=P(g.y0+g.dy*g.h,g.x0+g.dx*g.w); c.imageSmoothingEnabled=true; c.drawImage(tileImg(t,S),0,0,g.w,g.h,p0[0],p0[1],p1[0]-p0[0],p1[1]-p0[1]); }
  var WX=wxOn(); contours(c,P,U,N,WX,S);
  /* κουκκίδες στα 0–5 m (όπως οι ναυτικοί χάρτες), μία κάθε ~9 px, στοιχισμένες σε όλο τον χάρτη */
  c.fillStyle=WX?'rgba(10,40,80,.8)':S?'rgba(255,255,255,.75)':'rgba(10,50,110,.55)'; var step=9, ox=co.x*N, oy=co.y*N, y0=(step-oy%step)%step;
  for(var yy=y0;yy<N;yy+=step){ var row=Math.round((oy+yy)/step), off=row%2?step/2:0, x0=((off-ox)%step+step)%step;
    for(var xx=x0;xx<N;xx+=step){ var la=U(xx,yy), t2=TILES[tkey(Math.floor(la.lng/TS),Math.floor(la.lat/TS))]; if(!t2) continue; var g2=t2.g, gx=Math.floor((la.lng-g2.x0)/g2.dx), gy=Math.floor((la.lat-g2.y0)/g2.dy); if(gx<0||gy<0||gx>=g2.w||gy>=g2.h) continue; var vv=g2.data[gy*g2.w+gx]; if(vv>0&&vv<=5){ c.beginPath(); c.arc(xx,yy,1.1,0,6.283); c.fill(); } } } }
/* shoal-calm: τα markers ΔΕΝ ξαναχτίζονται σε κάθε μετακίνηση· κρατιούνται ανά κλειδί και προστίθενται/αφαιρούνται μόνο όσα άλλαξαν.
   Οι ομάδες (ζουμ < 14) είναι σε σταθερό πλέγμα 60 px του ζουμ (όχι της οθόνης), άρα ίδιες μετά από σύρσιμο. */
var MKS={}, GPX=60;
/* shoal-calm (Dinos 19:59 «ναι» στην ερώτηση 2): «βράχοι» του OSM πάνω στη στεριά (π.χ. «Alikou», Πέγεια) δεν παίρνουν ⚠ στον χάρτη.
   Μόνο όταν είναι στεριά και το σημείο ΚΑΙ ±300 m γύρω (πλέγμα ακτής 250 m), ώστε βράχος δίπλα στην ακτή να μη χάνεται. Η προειδοποίηση πορείας δεν αλλάζει. */
function inland(s){ if(s._il!==undefined) return s._il; var LA=B.landAt; if(!LA) return false; var d=0.003, P=[[0,0],[d,0],[-d,0],[0,d],[0,-d]], r=true;
  for(var i=0;i<P.length;i++){ var v=LA(s[0]+P[i][0],s[1]+P[i][1]/Math.cos(s[0]*Math.PI/180)); if(v===-1||v==null) return false; if(v!==1) r=false; } s._il=r; return r; }
function sync(want){ for(var k in MKS) if(!want[k]){ grp.removeLayer(MKS[k]); delete MKS[k]; } for(var k2 in want) if(!MKS[k2]){ MKS[k2]=want[k2](); MKS[k2].addTo(grp); } }
function draw(){
  if(!ensure()) return;
  var vis=on&&document.body.classList.contains('mapon')&&map.getZoom()>=11, ts=vis?need().map(function(x){ return TILES[tkey(x[0],x[1])]; }).filter(Boolean):[];
  visNow=vis;
  if(!vis){ cv.show(false); if(map&&map.hasLayer(grp)) map.removeLayer(grp); if(!on||!document.body.classList.contains('mapon')) legend(null); return; }
  var n=0, placed=[], want={}, bd=map.getBounds().pad(.05), z=map.getZoom();
  ts.forEach(function(t){ var g=t.g; n+=t.a.n; t.a.shoals.forEach(function(p){ var q=ll(g,p.x,p.y); placed.push(q); if(!bd.contains(q)) return; want['e'+q[0].toFixed(5)+','+q[1].toFixed(5)]=function(){ return shoalMk(q[0],q[1],p.d,'emod'); }; }); });
  /* ξέρες, βράχοι, ναυάγια από το OpenStreetMap */
  /* section-land 1.14.223 (Dinos 9/12 13:46: ⚠ στοιβαγμένα): όσα πέφτουν σε < 18 px μεταξύ τους γίνονται ΕΝΑ ⚠ (το ρηχότερο / χωρίς βάθος) με «και N ακόμα».
     Μόνο η εικόνα· η προειδοποίηση πορείας (hazardCheck) κρατά όλα τα σημεία. */
  /* shoal-calm: σημειακοί κίνδυνοι χάρτη (βράχοι ΤΚΧ/OSM, ύφαλοι, εμπόδια, ναυάγια ≤ 10 m ή χωρίς βάθος)· ζουμ < 14 → ένα ⚠ ανά ~60 px με αριθμό (το ρηχότερο / χωρίς βάθος)· 14+ → όλα */
  var cl={}, cb={}, one=false, GP=z<14?GPX:18, A=allShoals(); /* 14+: όπως το 1.14.223, μόνο όσα πέφτουν < 18 px το ένα πάνω στο άλλο γίνονται ένα (χωρίς αριθμό, «και N ακόμα» στο πάτημα) */
  for(var ai=0;ai<A.length;ai++){ var s=A[ai]; if(!bd.contains([s[0],s[1]])||!isHaz(s)||inland(s)) continue; if(placed.length&&placed.some(function(q){ return Math.abs(q[0]-s[0])<0.0015&&Math.abs(q[1]-s[1])<0.002; })) continue;
    var gk, g0=null; if(one) gk='p'+s[0]+','+s[1];
    else { var pp=map.project([s[0],s[1]],z), bx=Math.floor(pp.x/GP), by=Math.floor(pp.y/GP); /* ομάδα: το πρώτο σημείο (σταθερή σειρά λίστας) και όσα είναι ως GPX από αυτό */
      for(var dy=-1;dy<=1&&!g0;dy++) for(var dx=-1;dx<=1&&!g0;dx++){ var cc=cb[(bx+dx)+'_'+(by+dy)]; if(cc) for(var ci=0;ci<cc.length;ci++){ if(Math.abs(cc[ci].x-pp.x)<GP&&Math.abs(cc[ci].y-pp.y)<GP){ g0=cc[ci]; break; } } }
      if(!g0){ gk='g'+z+'_'+s[0]+','+s[1]; var nc={s:s,n:0,x:pp.x,y:pp.y}; cl[gk]=nc; (cb[bx+'_'+by]=cb[bx+'_'+by]||[]).push(nc); continue; } }
    if(one){ cl[gk]={s:s,n:0}; continue; }
    g0.n++; var ra=g0.s[2]==null?-1:g0.s[2], rb=s[2]==null?-1:s[2]; if(rb<ra) g0.s=s; }
  Object.keys(cl).forEach(function(gk){ var c2=cl[gk], s=c2.s; want[gk+'|'+s[0]+','+s[1]+'|'+c2.n]=function(){ return shoalMk(s[0],s[1],s[2],s[5]?'dls':'osm',(s[4]?s[4]+' · ':'')+kind(s[3]),s[3]==='w'&&s[2]==null,c2.n,c2.n>0&&z<14); }; });
  names(bd,want); sync(want);
  if(!map.hasLayer(grp)) grp.addTo(map);
  var sig=Object.keys(TILES).length+'|'+sat()+'|'+wxOn(); if(cv.shown()) cv.repaint(sig); else { cv.show(true); cv.repaint(sig); } legend({n:n}); }
/* 1.14.8: ονόματα της θάλασσας (νησάκια, βράχοι, ξέρες, κάβοι, κόλποι) από το OpenStreetMap (../sea-names.js) */
var SN=null, snP=null;
function loadNames(){ if(SN) return Promise.resolve(SN); if(snP) return snP; snP=(window.ALKYON_SEA_NAMES?Promise.resolve():new Promise(function(res){ var s2=document.createElement('script'); s2.src='../sea-names.js'; s2.onload=res; s2.onerror=res; document.head.appendChild(s2); })).then(function(){ SN=window.ALKYON_SEA_NAMES||[]; return SN; }); return snP; }
function nmZoom(k,e){ return k==='i'?(e>0.3?8:e>0.06?10:11):k==='l'?(e>0.01?11:12):k==='r'||k==='s'?13:k==='b'?(e>0.05?10:12):k==='t'?10:11; }
/* section-land 1.14.223: απλή μεταγραφή ελληνικών → λατινικά (ΕΛΟΤ 743, χωρίς τόνους) */
var GL={'α':'a','β':'v','γ':'g','δ':'d','ε':'e','ζ':'z','η':'i','θ':'th','ι':'i','κ':'k','λ':'l','μ':'m','ν':'n','ξ':'x','ο':'o','π':'p','ρ':'r','σ':'s','ς':'s','τ':'t','υ':'y','φ':'f','χ':'ch','ψ':'ps','ω':'o'};
function grLat(t){ if(!/[\u0370-\u03ff\u1f00-\u1fff]/.test(t)) return t; var x=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  var lo=x.toLowerCase().replace(/ου/g,'ou').replace(/αυ/g,'av').replace(/ευ/g,'ev').replace(/γγ/g,'ng').replace(/γκ/g,'gk').replace(/[α-ως]/g,function(c){ return GL[c]||c; });
  /* fix4-1209: άρθρα/προθέσεις με μικρά (εκτός από την πρώτη λέξη): «Nisi ton Agion…», όχι «Nisi Ton…» */
  var SMALL={o:1,i:1,to:1,ta:1,oi:1,tou:1,tis:1,ton:1,tin:1,tous:1,kai:1,sto:1,stin:1,ston:1,stis:1,stous:1,sta:1,apo:1};
  return lo.replace(/(^|[\s\-\/(])([a-z])/g,function(m,a,b){ return a+b.toUpperCase(); }).replace(/(\s)([A-Z][a-z]*)(?=\s)/g,function(m,sp,w){ return SMALL[w.toLowerCase()]?sp+w.toLowerCase():m; }); }
B.grLat=grLat;
function names(bd,want){ if(!SN){ loadNames().then(function(){ if(SN&&SN.length) draw(); }); return; }
  var z=map.getZoom(), used={}, n=0, seenN=[];   /* 1.14.44: το ίδιο όνομα δύο φορές δίπλα δίπλα (π.χ. Moulia rocks) γράφεται μία φορά */
  var hideO=B.dlsNames&&B.dlsNames.hideOsm; /* dls-data 1.14.220: με ανοιχτά τα «Τοπωνύμια θάλασσας» (ΤΚΧ) κρύβονται τα OSM της Κύπρου */
  for(var i=0;i<SN.length&&n<70;i++){ var r=SN[i]; if(z<nmZoom(r[4],r[5])||!bd.contains([r[2],r[3]])) continue; if(hideO&&hideO(r)) continue;
    var cp=map.project([r[2],r[3]],z), key=Math.floor(cp.x/110)+'_'+Math.floor(cp.y/26); if(used[key]) continue; /* shoal-calm: πλέγμα του ζουμ, όχι της οθόνης (ίδια ονόματα μετά από σύρσιμο) */
    var nm=EN?(r[1]||grLat(r[0])):r[0], big=r[4]==='i'&&r[5]>0.05; /* section-land: στα αγγλικά ποτέ ελληνικά γράμματα (213 ονόματα OSM χωρίς αγγλικό) */
    if(seenN.some(function(q){ return q[0]===nm&&Math.abs(q[1]-cp.x)<220&&Math.abs(q[2]-cp.y)<120; })) continue; seenN.push([nm,cp.x,cp.y]); used[key]=1; n++;
    (function(r,nm,big){ want['n'+i+'|'+nm]=function(){ return L.marker([r[2],r[3]],{interactive:false,keyboard:false,icon:L.divIcon({className:'snm k'+r[4]+(big?' big':''),iconSize:null,html:'<span>'+nm.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span>'})}); }; })(r,nm,big); } }
function legend(a){
  if(!a){ if(legEl){ legEl.hidden=true; legShown=0; } return; }
  mkLeg(); legAuto();
  var S=sat(), W=wxOn(); legEl.hidden=false; legEl.replaceChildren(h('b',{text:T('Ρηχά & ξέρες','Shallows & shoals')}),
    h('span',{class:'sbk'},h('i',{style:'background:'+(W?'#fff;outline:1px solid #0a2850':S?'#78dcff':'#1e6ec8')}),'0–2 m'),h('span',{class:'sbk'},h('i',{style:'background:'+(S?'#5abef0':'#3c8cd7')+';opacity:.75'}),'2–5 m'),h('span',{class:'sbk'},h('i',{style:'background:'+(S?'#46a0e6':'#6eafe6')+';opacity:.5'}),'5–10 m'),
    h('span',{class:'sbk'},h('em',{text:'⚠'}),T('κίνδυνος (βράχος, ναυάγιο, ξέρα)','hazard (rock, wreck, shoal)')),
    h('small',{text:busy?T('Φόρτωση βαθών… (μένουν στο κινητό)','Loading depths… (kept on your phone)'):a.n?T('Γραμμές: 10 m (έντονη), 5 m, 2 m (διακεκομμένη). Ενδεικτικά (EMODnet ~115 m, OpenStreetMap)· μικρές ξέρες μπορεί να λείπουν.','Lines: 10 m (bold), 5 m, 2 m (dashed). Indicative (EMODnet ~115 m, OpenStreetMap); small shoals may be missing.'):T('Δεν υπάρχουν ρηχά κάτω από 10 m εδώ.','No water shallower than 10 m here.')})); }
/* 1.14.11: το υπόμνημα είναι μαζεμένο (μόνο ο τίτλος και ⓘ), για να μην πιάνει την οθόνη· πάτα για ανάπτυξη, ξαναμαζεύεται σε 10″ */
var legT=0, legShown=0, legGone=0;
/* 1.14.13: φαίνεται ~6″ όταν ανοίγει το επίπεδο και μετά κρύβεται (καθαρή οθόνη) */
function legAuto(){ if(!legEl) return; if(legEl.hidden||!legShown){ legShown=Date.now(); legEl.classList.remove('gone'); clearTimeout(legGone); legGone=setTimeout(function(){ if(legEl&&legEl.classList.contains('mini')) legEl.classList.add('gone'); },6000); } }
function mkLeg(){ if(legEl) return; legEl=h('div',{class:'sbleg shleg',role:'note'});
  (B.legDock?B.legDock.adopt(legEl,{id:'shallows',title:function(){ return T('Ρηχά & ξέρες','Shallows & shoals'); }}):document.body.append(legEl)); }
function msg(t){ mkLeg(); legEl.hidden=false; legEl.replaceChildren(h('b',{text:T('Ρηχά & ξέρες','Shallows & shoals')}),h('small',{text:t})); }
var fails=0;
function refresh(){
  if(!on||!ensure()){ draw(); return; } if(!document.body.classList.contains('mapon')) return;
  loadShoals().then(function(){ draw(); });
  if(map.getZoom()<11){ draw(); msg(T('Κάνε ζουμ (11+) για να δεις τα ρηχά και τις ξέρες.','Zoom in (11+) to see shallows and shoals.')); return; }
  var miss=need().filter(function(x){ return !TILES[tkey(x[0],x[1])]; }).slice(0,24);
  draw(); if(!miss.length) return;
  busy++; legend({n:1});
  Promise.all(miss.map(function(x){ return tile(x[0],x[1]).then(draw).catch(function(){ fails++; }); })).then(function(){ busy--; draw();
    if(fails&&!Object.keys(TILES).length) msg(T('Τα βάθη δεν φορτώθηκαν. Χρειάζεται σύνδεση την πρώτη φορά.','Depths did not load. A connection is needed the first time.')); fails=0; }); }
/* 1.14.9: προειδοποίηση πορείας σε έξοδο: κοιτάζει μπροστά στην πορεία (~90 δευτ. ή 200–900 m) για στεριά, ρηχά ≤ 3 m και ξέρες/βράχους·
   αν βρει, ζουμάρει τον χάρτη ώστε να φαίνονται βάρκα και κίνδυνος, δείχνει κόκκινη μπάρα, δονεί και το λέει φωνητικά.
   Τα κομμάτια βάθους φορτώνονται γύρω από τη βάρκα ακόμα κι αν το επίπεδο «Ρηχά» είναι κλειστό (και μένουν στο κινητό για χωρίς σήμα). */
var HZ={last:{},prev:null,bar:null,hide:0};
function rawDepth(lat,lon){ var t=TILES[tkey(Math.floor(lon/TS),Math.floor(lat/TS))]; if(!t) return NaN; var g=t.g, x=Math.floor((lon-g.x0)/g.dx), y=Math.floor((lat-g.y0)/g.dy); if(x<-1||y<-1||x>g.w||y>g.h) return NaN; x=Math.max(0,Math.min(g.w-1,x)); y=Math.max(0,Math.min(g.h-1,y)); return (g.safe||g.data)[y*g.w+x]; } /* dls-data Γ: για την προειδοποίηση πορείας το συντηρητικό βάθος */
function hzDist(a,b){ var R=6371000, r=Math.PI/180, dLa=(b.lat-a.lat)*r, dLo=(b.lon-a.lon)*r, x=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLo/2)*Math.sin(dLo/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
function hzBrg(a,b){ var r=Math.PI/180, dLo=(b.lon-a.lon)*r, y=Math.sin(dLo)*Math.cos(b.lat*r), x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos(dLo); return (Math.atan2(y,x)/r+360)%360; }
function hzDest(a,h,d){ var r=Math.PI/180; return {lat:a.lat+d*Math.cos(h*r)/111320,lon:a.lon+d*Math.sin(h*r)/(111320*Math.cos(a.lat*r))}; }
function hzLoad(lat,lon){ var i0=Math.floor(lon/TS), j0=Math.floor(lat/TS); for(var di=-1;di<=1;di++) for(var dj=-1;dj<=1;dj++){ var k=tkey(i0+di,j0+dj); if(!TILES[k]&&!PEND[k]) tile(i0+di,j0+dj).catch(function(){}); } loadShoals(); }
/* βράχια ως 80 m, αλλιώς νησάκι, αλλιώς στεριά: [μπροστά, πολύ κοντά, δεξιά, αριστερά] */
function hzWord(f){ var i=!f.isle?2:f.size<80?0:1; return [[T('Βράχια μπροστά','Rocks ahead'),T('Βράχια, πολύ κοντά.','Rocks, very close.'),T('Βράχια κοντά, δεξιά.','Rocks close, to starboard.'),T('Βράχια κοντά, αριστερά.','Rocks close, to port.')],[T('Νησάκι μπροστά','Islet ahead'),T('Νησάκι, πολύ κοντά.','Islet, very close.'),T('Νησάκι κοντά, δεξιά.','Islet close, to starboard.'),T('Νησάκι κοντά, αριστερά.','Islet close, to port.')],[T('Στεριά μπροστά','Land ahead'),T('Στεριά, πολύ κοντά.','Land, very close.'),T('Στεριά κοντά, δεξιά.','Land close, to starboard.'),T('Στεριά κοντά, αριστερά.','Land close, to port.')]][i]; }
function hzMsg(f){ var m=Math.round(f.d/10)*10;
  if(f.ring){ var w=hzWord(f), p0=f.again?T('Κόψε ταχύτητα! ','Slow down! '):T('Προσοχή! ','Caution! '); return p0+(m<10?w[1]:w[0]+', '+m+T(' μέτρα.',' metres.')); }
  return f.k==='land'?T('Προσοχή! Στεριά μπροστά, σε '+m+' μέτρα.','Caution! Land ahead, '+m+' metres.'):f.k==='shoal'?T('Προσοχή! Ξέρα μπροστά, σε '+m+' μέτρα.','Caution! Shoal ahead, '+m+' metres.'):T('Προσοχή! Ρηχά μπροστά, '+(f.dep<1?'κάτω από ένα μέτρο':Math.round(f.dep)+' μέτρα βάθος')+', σε '+m+' μέτρα.','Caution! Shallow water ahead, '+(f.dep<1?'under one metre':Math.round(f.dep)+' metres deep')+', '+m+' metres.'); }
function hzBar(txt,soft){
  if(!HZ.bar){ HZ.bar=h('div',{class:'hzbar',role:'alert'}); HZ.bar.addEventListener('click',function(){ HZ.bar.hidden=true; }); document.body.append(HZ.bar); }
  HZ.bar.className='hzbar'+(soft?' soft':''); HZ.bar.replaceChildren(h('b',{text:'⚠'}),h('span',{text:txt}),h('small',{text:T('πάτα για κλείσιμο','tap to close')})); HZ.bar.hidden=false; clearTimeout(HZ.hide); HZ.hide=setTimeout(function(){ if(HZ.bar) HZ.bar.hidden=true; },15000); }
function hzShow(f,pos,far){ var txt=hzMsg(f); if(!far){ hzBar(txt,false); HZ.bf=f.ring||null; }
  try{ if(navigator.vibrate) navigator.vibrate([350,150,350,150,350]); }catch(e){}
  try{ if(B.say) B.say(txt,'hz','hz-'+f.k,0); }catch(e){}
  var m=M(); if(m&&!f.again&&!far&&document.body.classList.contains('mapon')){ try{ var bb=L.latLngBounds([[pos.lat,pos.lon],[f.q.lat,f.q.lon]]); if(m.getZoom()<15||!m.getBounds().pad(-0.15).contains(bb)) m.fitBounds(bb.pad(1.2),{maxZoom:16,animate:true}); }catch(e){} }
  try{ B.emit&&B.emit('hazard',f); }catch(e){} }
/* m-hz-land (⚠ ασφάλεια, brief 26/12, Dinos 00:23 «Έχεις Ναι»): μετά τους ελέγχους πλέγματος, η ακριβής ακτή (cx_*) μπροστά. Το πλέγμα βάθους έχει τα νησάκια με 0 («χωρίς τιμή»), ούτε στεριά ούτε ρηχά, άρα δεν τα έβλεπε.
   - Διάδρομος 60 m δεξιά και αριστερά, ως 45 δευτ. μπροστά (200–900 m). Πλήρης προειδοποίηση όταν η πορεία κόβει την ακτή ή περνά ως 25 m (ή όσο η ακρίβεια του GPS)· πιο έξω μόνο «κοντά, δεξιά / αριστερά» (κρίση ψαρά 26/12: αλλιώς ο κόσμος θα την κλείσει).
   - Μέσα σε λιμάνι (κλεισμένο από ακτή: 9 από 12 κατευθύνσεις ως 250 m, ή 6 και κυματοθραύστης ως 150 m· κυματοθραύστης μόνος του δεν φτάνει, ChatGPT 26/12) ΚΑΙ κάτω από 6 kn: μόνο ευθεία σύγκρουση ως 15 δευτ. Σε απλά ρηχά δίπλα σε νησάκι ισχύει το κανονικό.
   - Κάτω από 4 kn: 2 στίγματα στη σειρά. Επανάληψη ανά εμπόδιο: άλλο νησάκι ειδοποιεί και μέσα στο ίδιο λεπτό. */
function hzNo(st){ var id=''; try{ id=(B.trip&&B.trip.state&&B.trip.state().id)||''; }catch(e){} var k=id+'|'+st; if(HZ.no&&HZ.no[k]) return; (HZ.no=HZ.no||{})[k]=1; /* μία φορά ανά έξοδο και αιτία */
  B.toast('⚠ '+(st==='acc'?T('Το GPS δεν είναι ακριβές τώρα: η προειδοποίηση για στεριά και νησάκια μπορεί να μη δουλεύει. Κοίτα μπροστά.','GPS is not accurate now: the warning for land and islets may not work. Keep a lookout.'):T('Εδώ δεν μπορούμε να σε προειδοποιήσουμε για νησάκια και βράχους. Κοίτα μπροστά.','We cannot warn you about islets and rocks here. Keep a lookout.')),9000); }
B.hazardNoFix=function(){ if(ls.get('alkyon-hz',true)!==false){ HZ.bad=(HZ.bad||0)+1; if(HZ.bad>=5) hzNo('acc'); } };
function hzCoast(p,pos,spd,hd,now){ if(!B.landAhead) return null; var kn=spd*1.94384, W=60, L=Math.max(200,Math.min(900,spd*45)), har=false;
  B.landPre(p.lat,p.lon,hd,Math.max(L,900)); var S0=B.landAhead({la:p.lat,lo:p.lon,hd:hd,L:L,W:W,tight:Math.max(25,Math.min(60,+p.acc||0))}), al, far;
  /* μεγάλη ακτή: 30 δευτ. (ή 100 m)· αν ακολουθείς την ακτή (πάνω από 1′ ως 250 m από στεριά) 12 δευτ. (ή 60 m), αλλιώς σε ακανόνιστη ακτή χτυπά κάθε λίγο. Νησάκια πάντα όλο το μήκος */
  if(B.landNear(p.lat,p.lon,250)<=250){ if(!HZ.al) HZ.al=now; } else HZ.al=0; /* στροφή πάνω από 30° από την πορεία του τελευταίου λεπτού (π.χ. προς ακρωτήρι): αμέσως ο πλήρης χρόνος */ HZ.hs=(HZ.hs||[]).filter(function(x){ return now-x[0]<60000&&x[0]<=now; }); var sx=0, sy=0; HZ.hs.forEach(function(x){ sx+=Math.sin(x[1]*Math.PI/180); sy+=Math.cos(x[1]*Math.PI/180); }); var dh=HZ.hs.length?Math.abs(((hd-Math.atan2(sx,sy)*180/Math.PI)%360+540)%360-180):180; HZ.hs.push([now,hd]);
  al=!!HZ.al&&now-HZ.al>60000&&dh<=30; var full=Math.max(100,spd*30), mainD=S0.dirMain&&S0.dirMain.d<=full; if(HZ.lt&&now-HZ.lt>15000){ HZ.al=0; HZ.ps=0; HZ.hs=[]; al=false; } HZ.lt=now; if(mainD) HZ.ps=HZ.ps||now; else HZ.ps=0; if(HZ.ps&&now-HZ.ps>=5000) al=false; /* σταθερά προς τη στεριά 5″: δεν ακολουθείς πια την ακτή, πλήρης χρόνος */ far=al?Math.max(60,spd*12):full;
  if(S0.st==='none'||S0.st==='miss'){ HZ.miss=(HZ.miss||0)+1; if(HZ.miss>=(S0.st==='none'?2:8)) hzNo('coast'); } else HZ.miss=0;
  if(kn<6&&S0.hit){ try{ var cl=B.landClosed(p.lat,p.lon,250); har=cl>=9||(cl>=6&&!!(window.AlkyonRoute&&AlkyonRoute.nearBw&&AlkyonRoute.nearBw([p.lat,p.lon],[p.lat,p.lon],150))); }catch(e){} if(har) S0=B.landAhead({la:p.lat,lo:p.lon,hd:hd,L:Math.max(20,spd*15),W:W,direct:true}); }
  function pick(a,b){ return a&&!a.isle&&a.d>far?b:a; } var f=pick(S0.dir,S0.dirIsle), beside=false, nx=f&&S0.dirIsle&&S0.dirIsle.d>f.d+1?S0.dirIsle:null; if(!f){ f=pick(S0.hit,S0.isle); beside=!!f; } /* η πορεία τον κόβει (ή ως 25 m) → πλήρης προειδοποίηση· αλλιώς «δίπλα» */ if(!f){ HZ.slow=0; return null; }
  if(kn<4){ if(!(HZ.slow&&now-HZ.slow<30000)){ HZ.slow=now; return null; } HZ.slow=now; }
  function mk(f,b){ return {k:'land',d:f.d,q:{lat:f.la,lon:f.lo},ring:f.ring,isle:f.isle,size:f.size,s:f.d/spd,beside:b,side:f.side}; } var r=mk(f,beside); if(nx) r.next=mk(nx,false); /* νησάκι πίσω από την πιο κοντινή ακτή: εξετάζεται όταν εκείνη έχει ήδη ειπωθεί */
  else if(f.isle&&!beside&&S0.dirMain&&S0.dirMain.d<=far){ r.next=mk(S0.dirMain,false); r.next.main=true; } /* m-coast-rocks: στεριά πίσω από βραχάκι δεν σωπαίνει επειδή ειπώθηκε το βραχάκι */ return r; }
/* ίδιο εμπόδιο = σημείο ως 100 m από το προηγούμενο (βραχάκι με βραχάκι, στεριά με στεριά), ή η ίδια μεγάλη ακτή· ξαναχτυπά μετά από 60″, στη μισή απόσταση, ή (μεγάλη ακτή: π.χ. ακρωτήρι πιο πέρα) όταν μένουν < 25″ και η προηγούμενη ήταν πριν από 15″ */
/* «δίπλα» (25–60 m): κίτρινη μπάρα, χωρίς δόνηση και μετακίνηση χάρτη, φωνή ως μία φορά στα 3′ */
function hzBeside(f,now){ var A=HZ.obs||[]; if(A.some(function(x){ return now-x.t<60000&&x.ring===f.ring; })) return; if(HZ.bs&&HZ.bs.ring===f.ring&&now-HZ.bs.t<60000) return; HZ.bs={ring:f.ring,t:now};
  var w=hzWord(f), txt=f.side==='R'?w[2]:w[3]; hzBar(txt,true); HZ.bf=null; if(!HZ.bsv||now-HZ.bsv>180000){ HZ.bsv=now; try{ if(B.say) B.say(txt,'hz','hz-side',0); }catch(e){} } }
function hzSeen(f,now){ var A=HZ.obs=(HZ.obs||[]).filter(function(x){ return now-x.t<60000; }), same=null; A.forEach(function(x){ if(((hzDist(x.q,f.q)<100&&!x.isle===!f.isle)||(x.ring===f.ring&&!f.isle))&&(!same||x.t>same.t)) same=x; });
  if(same&&f.d>same.d*0.5&&!(!f.isle&&f.s<(HZ.al?10:25)&&now-same.t>15000&&hzDist(same.q,f.q)>=100)) return true; if(!same&&A.length&&now-A[A.length-1].t<4000) return true; /* να προλάβει να ακουστεί η προηγούμενη· ο έλεγχος ξανατρέχει στο επόμενο στίγμα */
  if(same) f.again=true; A.push({q:f.q,ring:f.ring,isle:f.isle,d:f.d,t:now}); return false; }
B.hazardCheck=function(p){ if(!p||ls.get('alkyon-hz',true)===false) return null; HZ.bad=0; var now=Date.now(), prev=HZ.prev, pos={lat:p.lat,lon:p.lon};
  HZ.prev={lat:p.lat,lon:p.lon,t:now}; hzLoad(p.lat,p.lon); if(B.landPre) B.landPre(p.lat,p.lon,p.hd,900);
  var spd=p.spd, hd=p.hd;
  if((!(spd>=0)||hd==null||hd!==hd)&&prev&&now>prev.t){ var dd=hzDist(prev,pos); if(dd>6){ spd=dd/((now-prev.t)/1000); hd=hzBrg(prev,pos); } }
  if(!(spd>1)||hd==null||hd!==hd) return null;   /* κάτω από ~2 κόμβους (άγκυρα, ψάρεμα στο σημείο) δεν ενοχλεί */
  var LIMD=+ls.get('alkyon-hz-dep',3)||3, here=rawDepth(p.lat,p.lon), quiet=here<0||(here>0&&here<=LIMD), found=null;   /* ήδη μέσα σε λιμάνι/ρηχά (π.χ. φεύγεις από τη μαρίνα): όχι συνέχεια ειδοποιήσεις — σωπαίνουν μόνο οι έλεγχοι του πλέγματος */
  if(!quiet){ var Lm=Math.max(200,Math.min(900,spd*90)), near=allShoals().filter(function(s2){ return isHaz(s2)&&Math.abs(s2[0]-p.lat)<0.012&&Math.abs(s2[1]-p.lon)<0.015; });
  for(var d=20;d<=Lm&&!found;d+=20){ var q=hzDest(pos,hd,d), v=rawDepth(q.lat,q.lon);
    if(v<0) found={k:'land',d:d,q:q}; else if(v>0&&v<=LIMD) found={k:'shallow',d:d,q:q,dep:v};
    else for(var i=0;i<near.length;i++){ var s3=near[i]; if((s3[2]==null||s3[2]<=LIMD+2)&&hzDist(q,{lat:s3[0],lon:s3[1]})<50){ found={k:'shoal',d:d,q:{lat:s3[0],lon:s3[1]}}; break; } } } }
  var co=null; try{ co=hzCoast(p,pos,spd,hd,now); }catch(e){ if(window.console) console.warn('hz coast',e); }
  if(co&&co.beside){ if(!found){ hzBeside(co,now); return null; } co=null; }
  if(co){ var say=!hzSeen(co,now)?co:co.next&&!hzSeen(co.next,now)?co.next:null; if(say){ hzShow(say,pos,!!(say.main&&HZ.bar&&!HZ.bar.hidden&&HZ.bf&&HZ.bf===co.ring)); /* η μπάρα μένει στο πιο κοντινό βραχάκι ΜΟΝΟ αν γράφει αυτό, η στεριά πιο πέρα με φωνή */ if(!found||say.d<=found.d||hzDist(found.q,say.q)<100) return say; /* ίδιο σημείο από δύο πηγές: μία φορά */ } if(!found) return co; }
  if(!found) return null;
  /* οι παλιοί έλεγχοι κρατούν δική τους μνήμη: ένα βραχάκι που ειπώθηκε δεν σωπαίνει ποτέ τη στεριά πιο πέρα· μόνο το ΙΔΙΟ σημείο ακτής δεν λέγεται διπλά */
  if(found.k==='land'&&(HZ.obs||[]).some(function(x){ return now-x.t<60000&&!x.isle&&found.d>x.d*0.5&&hzDist(x.q,found.q)<250; })) return found;
  var l=HZ.last[found.k]; if(l&&now-l.t<60000&&found.d>l.d*0.5) return found; HZ.last[found.k]={t:now,d:found.d};
  hzShow(found,pos,!!(co&&co.d<found.d)); return found; }; /* πιο κοντινός κίνδυνος στη μπάρα → ο μακρινός μόνο με φωνή και δόνηση */
B.shallows={on:function(){ return on; },set:function(v){ on=!!v; ls.set(KEY,on); if(on) refresh(); else draw(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} },
  analyze:analyze,_tiles:TILES,pack:pack,unpack:unpack,
  /* 1.13.8: για το seafloor.js (ανάγλυφο, ζώνη βάθους): ίδια κομμάτια και ίδια μνήμη */
  tile:tile,need:function(m){ var mm=map; map=m||map; try{ return need(); } finally{ map=mm||map; } }};
new MutationObserver(function(){ if(on) setTimeout(refresh,300); }).observe(document.body,{attributes:true,attributeFilter:['class']});
var wxLast=null; setInterval(function(){ if(!on) return; var w=wxOn(); if(w!==wxLast){ wxLast=w; draw(); } },1500);
setTimeout(function(){ if(on) refresh(); },3500);
})();
