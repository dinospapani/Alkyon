/* Ενδεικτική διαδρομή γύρω από στεριά: ψάχνει διαδρομή στη θάλασσα με ελάχιστη απόσταση από την ακτή.
   Χρησιμοποιεί το πλέγμα βαθών EMODnet (θάλασσα = θετικό βάθος, στεριά = όχι). ΔΕΝ είναι ναυτικός χάρτης:
   δεν ξέρει ξέρες (βράχια κάτω από το νερό), δίχτυα ή κυκλοφορία. Τα νησάκια και οι βράχοι πάνω από το νερό
   που υπάρχουν στο OpenStreetMap λαμβάνονται υπόψη (v31z390).
   nav-safety (§19, 3/12/2026): προαιρετικά opt = {minDepth (m), shoals ([[lat,lon,βάθος|null,τύπος,όνομα],…])}:
   - αποφεύγει κελιά πιο ρηχά από minDepth (εκτός από ~300 m γύρω από αρχή/τέλος, για λιμάνια και ακτές)
   - αποφεύγει ξέρες, βράχους, ναυάγια, εμπόδια του OSM με άγνωστο βάθος ή βάθος < minDepth (ακτίνα 50 m)
   - αν δεν βρεθεί διαδρομή με αυτούς τους περιορισμούς, δίνει τη διαδρομή μόνο γύρω από στεριά με unsafe:true (για προειδοποίηση)
   route-safe (Dinos 3/12/2026, μετά τον έλεγχο Πάφος → Λατσί): με opt
   - ακτογραμμή OSM (με τους λιμενοβραχίονες που το OSM έχει στην ακτή): πρώτα από τα αρχεία της εφαρμογής coast/ (Κύπρος, Ελλάδα),
     αλλού από το Overpass (και κυματοθραύστες/μώλοι/προβλήτες), κρύβεται στη μνήμη: τα κελιά που τα κόβουν γίνονται στεριά,
     ώστε η απόσταση από την ακτή να μετρά από την πραγματική ακτή (όχι από κελιά EMODnet ~120 m), με περιθώριο μισό κελί
   - μπαινοβγαίνει σε λιμάνι με λεπτό πλέγμα ~8 m γύρω από αρχή/τέλος, που δεν περνά από κυματοθραύστες
   - ξέρες/βράχια/ναυάγια με άγνωστο βάθος: 150 m (200 m όσα σκεπάζονται ή είναι στην επιφάνεια)· ρηχά: και τα γειτονικά κελιά
   - ίδια ανάλυση (1/960°) για διαδρομές έως ~35–40 km (με το περιθώριο +0,6 του bbox· πιο μακριά αραιώνει — η πραγματική λύση, χοντρό+λεπτό A*, στο routeplan) και πλέγμα «κουμπωμένο», ώστε μικρή αλλαγή στον προορισμό να μην αλλάζει όλη τη διαδρομή
   - χωρίς σύνδεση με το Overpass: όπως πριν, με coast:'grid' για προειδοποίηση
   Χωρίς opt η συμπεριφορά είναι ακριβώς η παλιά (κλασική εφαρμογή). */
(function(){
'use strict';
var MINDEPTH=1, MAXC=520, MAXC_SAFE=760, RES0=1/960, R=Math.PI/180, SHOAL_R=50, SHOAL_R2=150, SHOAL_AWASH=200, END_FREE=300, FINE=8;
var last=null;
function hav(a,b,c,d){ var dl=(c-a)*R, dn=(d-b)*R, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a*R)*Math.cos(c*R)*Math.sin(dn/2)*Math.sin(dn/2); return 12742000*Math.asin(Math.min(1,Math.sqrt(x))); }
function bboxFor(a,b,mul){
  var s=Math.min(a.lat,b.lat), n=Math.max(a.lat,b.lat), w=Math.min(a.lon,b.lon), e=Math.max(a.lon,b.lon);
  var m=Math.max(0.05,Math.max(n-s,e-w)*0.6)*(mul||1); return {s:s-m,n:n+m,w:w-m,e:e+m};
}
function snapBB(bb){ var q=0.05; return {s:Math.floor(bb.s/q)*q,n:Math.ceil(bb.n/q)*q,w:Math.floor(bb.w/q)*q,e:Math.ceil(bb.e/q)*q}; }
function getGrid(bb,safe){
  var res=Math.max(RES0,Math.max(bb.n-bb.s,bb.e-bb.w)/(safe?MAXC_SAFE:MAXC));
  /* routefix 4: η cache μόνο με ίδια ανάλυση και ίδιο «safe» → το ίδιο αίτημα δίνει πάντα την ίδια διαδρομή */
  if(last&&last.safe===!!safe&&last.res===res&&bb.s>=last.s&&bb.n<=last.n&&bb.w>=last.w&&bb.e<=last.e&&Date.now()-last.t<600000) return Promise.resolve(last.g);
  if(!window.AlkyonBathy||!window.AlkyonBathy.fetchGrid) return Promise.reject(new Error('nodata'));
  var DB=window.AK&&window.AK.depthBest; /* dls-data Γ 1.14.222: ασφαλής διαδρομή με το συντηρητικό βάθος (ρηχότερο στη διαφωνία) — admin + testers */
  return window.AlkyonBathy.fetchGrid(bb,res).then(function(g){ return DB&&(DB.on()||(DB.any&&DB.any()))?DB.improve(bb,g,true).then(function(g2){ return g2&&g2.safe?{w:g2.w,h:g2.h,data:g2.safe,x0:g2.x0,y0:g2.y0,dx:g2.dx,dy:g2.dy,res:g2.res,nodata:null,dls:g2.dls}:g2; }):g; }).then(function(g){ last={s:bb.s,n:bb.n,w:bb.w,e:bb.e,t:Date.now(),g:g,safe:!!safe,res:res}; return g; });
}
/* route-safe: ακτογραμμή + κυματοθραύστες/μώλοι/προβλήτες από το OpenStreetMap → [[[lat,lon],…],…] (null αν δεν φορτώθηκε) */
var OVP=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'], osmC={};
function osmLines(bb){ var k=[bb.s,bb.w,bb.n,bb.e].map(function(x){ return x.toFixed(2); }).join(',');
  if(osmC[k]&&Date.now()-osmC[k].t<3600000) return osmC[k].p;
  var q='[out:json][timeout:25];(way["natural"="coastline"]('+k+');way["man_made"~"^(breakwater|groyne|pier)$"]('+k+');way["natural"="land"]('+k+'););out geom;';
  function ask(i){ if(i>=OVP.length||typeof fetch!=='function') return Promise.reject(new Error('osm'));
    var ctl=typeof AbortController!=='undefined'?new AbortController():null, tm=setTimeout(function(){ if(ctl) ctl.abort(); },20000);
    return fetch(OVP[i],{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl?ctl.signal:undefined})
      .then(function(r){ clearTimeout(tm); if(!r.ok) throw new Error('http'); return r.json(); }).catch(function(){ clearTimeout(tm); return ask(i+1); }); }
  var p=ask(0).then(function(j){ var L=[]; (j.elements||[]).forEach(function(e){ if(e.geometry&&e.geometry.length>1) L.push(e.geometry.map(function(g){ return [g.lat,g.lon]; })); }); return L; });
  osmC[k]={t:Date.now(),p:p}; p.catch(function(){ delete osmC[k]; }); return p; }
/* route-safe: πρώτα η ακτογραμμή της εφαρμογής (coast/c_<lat>_<lon>.json, Κύπρος/Ελλάδα, με λιμενοβραχίονες όπου το OSM τους έχει στην ακτή,
   δουλεύει και χωρίς σύνδεση αν έχει φορτωθεί), αλλιώς Overpass. → [[[lat,lon],…],…] | null */
var cIdx=null, cTiles={};
function base(){ return (typeof window!=='undefined'&&window.ALKYON_BASE)||''; }
function coastIndex(){ if(!cIdx) cIdx=fetch(base()+'coast/index.json').then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); }).then(function(j){ return j.tiles||[]; }).catch(function(){ cIdx=null; return []; }); return cIdx; }
function coastTile(n){ if(!cTiles[n]) cTiles[n]=fetch(base()+'coast/'+n+'.json').then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
    .then(function(j){ return (j.l||[]).map(function(a){ var o=[]; for(var i=0;i+1<a.length;i+=2) o.push([a[i],a[i+1]]); return o; }); }).catch(function(e){ delete cTiles[n]; throw e; }); return cTiles[n]; }
/* routefix 2: μια γραμμή «αγγίζει» το bbox αν κάποιο ΤΜΗΜΑ της το τέμνει (όχι μόνο αν κάποια κορυφή είναι μέσα) —
   ένας κυματοθραύστης δύο κόμβων με τα άκρα έξω από το bbox δεν πετιέται πια */
function segHit(L,s,n,w,e){ for(var i=0;i<L.length;i++){ var a=L[i]; if(a[0]>=s&&a[0]<=n&&a[1]>=w&&a[1]<=e) return true;
    if(i&&clipSeg(L[i-1],a,s,n,w,e)) return true; } return false; }
function clipSeg(p,q,s,n,w,e){ var t0=0,t1=1,dx=q[1]-p[1],dy=q[0]-p[0], P=[-dx,dx,-dy,dy], Q=[p[1]-w,e-p[1],p[0]-s,n-p[0]];
  for(var k=0;k<4;k++){ if(P[k]===0){ if(Q[k]<0) return false; } else { var r=Q[k]/P[k]; if(P[k]<0){ if(r>t1) return false; if(r>t0) t0=r; } else { if(r<t0) return false; if(r<t1) t1=r; } } } return true; }
/* routefix 3: κάλυψη ανά πλακίδιο 1°. Πλακίδιο μέσα στην περιοχή των αρχείων coast/ αλλά χωρίς αρχείο = μόνο θάλασσα·
   έξω από αυτήν = άγνωστο → Overpass για εκείνο το κομμάτι. → {lines, gaps:[ονόματα]} | null (κανένα αρχείο) */
function staticLines(bb){ if(typeof fetch!=='function') return Promise.resolve(null);
  return coastIndex().then(function(ix){ if(!ix.length) return null; var y0=99,y1=-99,x0=999,x1=-999; ix.forEach(function(n){ var m=/^c_(-?\d+)_(-?\d+)$/.exec(n); if(m){ y0=Math.min(y0,+m[1]); y1=Math.max(y1,+m[1]); x0=Math.min(x0,+m[2]); x1=Math.max(x1,+m[2]); } });
    var need=[], gaps=[]; for(var la=Math.floor(bb.s);la<=Math.floor(bb.n);la++) for(var lo=Math.floor(bb.w);lo<=Math.floor(bb.e);lo++){ var n='c_'+la+'_'+lo; if(ix.indexOf(n)>=0) need.push(n); else if(la<y0||la>y1||lo<x0||lo>x1) gaps.push(n); }
    if(!need.length) return null;
    return Promise.all(need.map(coastTile)).then(function(ts){ var out=[]; ts.forEach(function(L){ L.forEach(function(ln){ if(segHit(ln,bb.s-0.01,bb.n+0.01,bb.w-0.01,bb.e+0.01)) out.push(ln); }); }); return {lines:out,gaps:gaps}; }); })
    .catch(function(){ return null; }); }
/* → γραμμές (πίνακας) με .gap = true όταν κάποιο κομμάτι έμεινε χωρίς ακτογραμμή */
function coastLines(bb){ return staticLines(bb).then(function(S){ if(!S) return osmLines(bb);
    if(!S.gaps.length) return S.lines.length?S.lines:osmLines(bb); /* όπως πριν */
    var gb={s:90,n:-90,w:180,e:-180}; S.gaps.forEach(function(n){ var m=/^c_(-?\d+)_(-?\d+)$/.exec(n); gb.s=Math.max(bb.s,Math.min(gb.s,+m[1])); gb.n=Math.min(bb.n,Math.max(gb.n,+m[1]+1)); gb.w=Math.max(bb.w,Math.min(gb.w,+m[2])); gb.e=Math.min(bb.e,Math.max(gb.e,+m[2]+1)); });
    return osmLines(gb).then(function(O){ var L=S.lines.concat(O||[]); if(!O) L.gap=true; return L; },function(){ var L=S.lines.slice(); L.gap=true; return L; }); }); }
/* σημειώνει ως εμπόδιο τα κελιά που κόβει κάθε γραμμή (δείγμα ανά 1/3 κελιού) */
function burn(blk,g,w,h,lines,step){ if(!lines) return; for(var a=0;a<lines.length;a++){ var Ln=lines[a];
  for(var q=1;q<Ln.length;q++){ var y0=Ln[q-1][0],x0=Ln[q-1][1],y1=Ln[q][0],x1=Ln[q][1], n=Math.max(1,Math.ceil(Math.max(Math.abs((x1-x0)/g.dx),Math.abs((y1-y0)/g.dy))*(step||3)));
    for(var s=0;s<=n;s++){ var i=Math.floor((x0+(x1-x0)*s/n-g.x0)/g.dx), j=Math.floor((y0+(y1-y0)*s/n-g.y0)/g.dy); if(i>=0&&j>=0&&i<w&&j<h) blk[j*w+i]=0; } } } }
/* grid → {w,h,sea,dist,mx,my,cell(lat,lon),pos(i,j)} */
function prep(g,rings,lines){
  var w=g.w,h=g.h, N=w*h, sea=new Uint8Array(N), dist=new Float32Array(N);
  var latc=g.y0+g.dy*(h/2), mx=Math.abs(g.dx)*111320*Math.cos(latc*R), my=Math.abs(g.dy)*111320, md=Math.sqrt(mx*mx+my*my);
  for(var k=0;k<N;k++){ var v=g.data[k]; sea[k]=(v>=MINDEPTH)?1:0; }
  /* v31z390: νησάκια και βράχια από το OSM (ακρίβεια ~5 m) σημειώνονται ως στεριά, ακόμα κι αν είναι μικρότερα από ένα κελί του πλέγματος βαθών */
  if(rings&&rings.length){ var ci=function(lon){ return Math.floor((lon-g.x0)/g.dx); }, cj=function(lat){ return Math.floor((lat-g.y0)/g.dy); };
    rings.forEach(function(rg){ var b=rg.b; if((b[2]-b[0])>0.03||(b[3]-b[1])>0.03) return; /* μόνο μικρά νησιά· η μεγάλη στεριά υπάρχει ήδη στο πλέγμα βαθών */
      var xy=rg.xy, m=xy.length>>1;
      for(var q=0;q<m;q++){ var i0=ci(xy[2*q]), j0=cj(xy[2*q+1]); if(i0>=0&&j0>=0&&i0<w&&j0<h) sea[j0*w+i0]=0; }
      var ia=Math.max(0,Math.min(ci(b[0]),ci(b[2]))), ib=Math.min(w-1,Math.max(ci(b[0]),ci(b[2]))), ja=Math.max(0,Math.min(cj(b[1]),cj(b[3]))), jb=Math.min(h-1,Math.max(cj(b[1]),cj(b[3])));
      for(var jj=ja;jj<=jb;jj++) for(var ii=ia;ii<=ib;ii++){ var px=g.x0+g.dx*(ii+.5), py=g.y0+g.dy*(jj+.5), inn=false;
        for(var a2=0,b2=m-1;a2<m;b2=a2++){ var xa=xy[2*a2],ya=xy[2*a2+1],xb=xy[2*b2],yb=xy[2*b2+1]; if(((ya>py)!==(yb>py))&&(px<(xb-xa)*(py-ya)/(yb-ya)+xa)) inn=!inn; }
        if(inn) sea[jj*w+ii]=0; } }); }
  if(lines) burn(sea,g,w,h,lines);
  for(k=0;k<N;k++) dist[k]=sea[k]?1e9:0;
  for(var j=0;j<h;j++) for(var i=0;i<w;i++){ var k2=j*w+i; if(!sea[k2]) continue; var d=dist[k2];
    if(i>0&&dist[k2-1]+mx<d) d=dist[k2-1]+mx; if(j>0){ if(dist[k2-w]+my<d) d=dist[k2-w]+my; if(i>0&&dist[k2-w-1]+md<d) d=dist[k2-w-1]+md; if(i<w-1&&dist[k2-w+1]+md<d) d=dist[k2-w+1]+md; } dist[k2]=d; }
  for(j=h-1;j>=0;j--) for(i=w-1;i>=0;i--){ k2=j*w+i; if(!sea[k2]) continue; d=dist[k2];
    if(i<w-1&&dist[k2+1]+mx<d) d=dist[k2+1]+mx; if(j<h-1){ if(dist[k2+w]+my<d) d=dist[k2+w]+my; if(i<w-1&&dist[k2+w+1]+md<d) d=dist[k2+w+1]+md; if(i>0&&dist[k2+w-1]+md<d) d=dist[k2+w-1]+md; } dist[k2]=d; }
  return {g:g,w:w,h:h,sea:sea,dist:dist,mx:mx,my:my,md:md};
}
/* nav-safety: κελιά που η διαδρομή αποφεύγει (1 = ρηχό, 2 = ξέρα/βράχος/ναυάγιο OSM) */
function safety(P,opt,bb){ var md=+opt.minDepth||0, sh=opt.shoals||[], N=P.w*P.h, blk=new Uint8Array(N), ns=0, nh=0, g=P.g;
  var wide=!!opt.wide, W=P.w;
  if(md>0) for(var k=0;k<N;k++){ if(!P.sea[k]) continue; var dk=g.data[k];
    if(wide){ var i0=k%W; [k-1,k+1,k-W,k+W].forEach(function(n2,ix){ if(n2<0||n2>=N||(ix<2&&Math.floor(n2/W)!==Math.floor(k/W))) return; if(P.sea[n2]&&g.data[n2]<dk) dk=g.data[n2]; }); }
    if(dk<md){ blk[k]=1; ns++; } }
  var SR=wide?SHOAL_AWASH:SHOAL_R, ri=Math.max(0,Math.ceil(SR/P.mx)), rj=Math.max(0,Math.ceil(SR/P.my));
  for(var q=0;q<sh.length;q++){ var x=sh[q], lat=+x[0], lon=+x[1]; if(!(lat>=bb.s&&lat<=bb.n&&lon>=bb.w&&lon<=bb.e)) continue;
    if(x[2]!=null&&isFinite(+x[2])&&+x[2]>=Math.max(md,MINDEPTH)) continue; /* γνωστό βάθος, αρκετό */
    var c=toIJ(P,lat,lon), rr=wide?(/^[ac]$/.test(x[3]||'')?SHOAL_AWASH:SHOAL_R2):SHOAL_R; nh++;
    for(var dj=-rj;dj<=rj;dj++) for(var di=-ri;di<=ri;di++){ var i=c[0]+di, j=c[1]+dj; if(!inside(P,i,j)) continue; if(Math.hypot(di*P.mx,dj*P.my)>rr+Math.max(P.mx,P.my)*0.5) continue; var kk=j*P.w+i; if(P.sea[kk]) blk[kk]=2; } }
  return {blk:blk,shallow:ns,shoals:nh}; }
function toIJ(P,lat,lon){ var g=P.g; return [Math.floor((lon-g.x0)/g.dx),Math.floor((lat-g.y0)/g.dy)]; }
function toLL(P,i,j){ var g=P.g; return [g.y0+g.dy*(j+.5),g.x0+g.dx*(i+.5)]; }
function inside(P,i,j){ return i>=0&&j>=0&&i<P.w&&j<P.h; }
/* route-safe: από p=[lat,lon] (π.χ. θέση μέσα σε λιμάνι) ως q=[lat,lon] (κελί θάλασσας του χοντρού πλέγματος), σε πλέγμα ~FINE m
   με εμπόδια τις γραμμές του OSM (ακτή, κυματοθραύστες, μώλοι, προβλήτες). → [[lat,lon],…] από p ως q, ή null */
function fineLeg(p,q,lines,mg){ /* routefix 2: πρώτα περιθώριο ~16 m· αν έτσι κλείνει στενή είσοδος λιμανιού (ή ο δρόμος κόβει γραμμή), όπως πριν ~8 m */
  var r=fineLeg0(p,q,lines,mg,16); if(r&&!cross(r,lines)) return r; var r8=fineLeg0(p,q,lines,mg,8); return r8||r; }
function cross(pts,lines){ for(var i=1;i<pts.length;i++){ var a=pts[i-1], b=pts[i]; for(var k=0;k<lines.length;k++){ var L=lines[k]; for(var j=1;j<L.length;j++) if(segX(a,b,L[j-1],L[j])) return true; } } return false; }
function segX(a,b,c,d){ function o(p,q,r){ var v=(q[1]-p[1])*(r[0]-p[0])-(q[0]-p[0])*(r[1]-p[1]); return v>0?1:v<0?-1:0; } return o(a,b,c)!==o(a,b,d)&&o(c,d,a)!==o(c,d,b); }
function fineLeg0(p,q,lines,mg,marg){ var lat0=(p[0]+q[0])/2, kx=111320*Math.cos(lat0*R), ky=111320;
  var s=Math.min(p[0],q[0])-mg/ky, n=Math.max(p[0],q[0])+mg/ky, w=Math.min(p[1],q[1])-mg/kx, e=Math.max(p[1],q[1])+mg/kx;
  var res=Math.max(FINE,Math.max((n-s)*ky,(e-w)*kx)/420), dx=res/kx, dy=res/ky, W=Math.ceil((e-w)/dx), H=Math.ceil((n-s)/dy), N=W*H;
  var g={x0:w,y0:s,dx:dx,dy:dy}, free=new Uint8Array(N).fill(1);
  burn(free,g,W,H,lines.filter(function(L){ return segHit(L,s,n,w,e); }),4);
  /* routefix 2: περιθώριο ~16 m (15–20 m) γύρω από ακτή/κυματοθραύστη, όχι ~8 m */
  for(var it0=0,nIt=Math.max(1,Math.round(marg/res));it0<nIt;it0++){ var fr2=free.slice(); for(var jj0=0;jj0<H;jj0++) for(var ii0=0;ii0<W;ii0++){ var k0=jj0*W+ii0; if(free[k0]) continue; if(ii0>0) fr2[k0-1]=0; if(ii0<W-1) fr2[k0+1]=0; if(jj0>0) fr2[k0-W]=0; if(jj0<H-1) fr2[k0+W]=0; } free=fr2; }
  function ij(ll){ return [Math.floor((ll[1]-w)/dx),Math.floor((ll[0]-s)/dy)]; }
  function ok(i,j){ return i>=0&&j>=0&&i<W&&j<H&&free[j*W+i]===1; }
  /* η θάλασσα = ό,τι φτάνει κανείς από το q (κελί θάλασσας) χωρίς να κόψει γραμμή· έτσι το εσωτερικό της στεριάς δεν μετρά ποτέ ως θάλασσα,
     και μια αφετηρία πάνω στην προβλήτα (στεριά) πάει στο κοντινότερο νερό που ενώνεται με τη θάλασσα (έως ~300 m) */
  function nearOk(c){ if(ok(c[0],c[1])) return c; for(var r=1;r<=Math.ceil(60/res);r++) for(var dj=-r;dj<=r;dj++) for(var di=-r;di<=r;di++){ if(Math.max(Math.abs(di),Math.abs(dj))!==r) continue; if(ok(c[0]+di,c[1]+dj)) return [c[0]+di,c[1]+dj]; } return null; }
  var Bq=nearOk(ij(q)); if(!Bq) return null;
  var came=new Int32Array(N).fill(-2), qu=new Int32Array(N), qh=0, qt=0, tk=Bq[1]*W+Bq[0], NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  came[tk]=-1; qu[qt++]=tk;
  while(qh<qt){ var cur=qu[qh++], ci=cur%W, cj=(cur-ci)/W;
    for(var z=0;z<8;z++){ var ni=ci+NB[z][0], nj=cj+NB[z][1]; if(!ok(ni,nj)) continue; if(NB[z][0]&&NB[z][1]&&(!ok(ci+NB[z][0],cj)||!ok(ci,cj+NB[z][1]))) continue;
      var nk=nj*W+ni; if(came[nk]!==-2) continue; came[nk]=cur; qu[qt++]=nk; } }
  var P0=ij(p), A=null, sk=-1;
  for(var r=0;r<=Math.ceil(300/res)&&!A;r++) for(var dj=-r;dj<=r&&!A;dj++) for(var di=-r;di<=r;di++){ if(Math.max(Math.abs(di),Math.abs(dj))!==r) continue; var ii=P0[0]+di, jj=P0[1]+dj; if(ii<0||jj<0||ii>=W||jj>=H) continue; var kk=jj*W+ii; if(came[kk]!==-2){ A=[ii,jj]; sk=kk; break; } }
  if(!A) return null;
  var cells=[], k=sk; while(k>=0){ var xi=k%W; cells.push([xi,(k-xi)/W]); k=came[k]; }   /* από το A (κοντά στο p) ως το q */
  function los(a,b){ var m=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))*2)); for(var t=0;t<=m;t++){ if(!ok(Math.round(a[0]+(b[0]-a[0])*t/m),Math.round(a[1]+(b[1]-a[1])*t/m))) return false; } return true; }
  var out=[cells[0]], an=0; for(var u=1;u<cells.length;u++){ if(!los(cells[an],cells[u])){ out.push(cells[u-1]); an=u-1; } } out.push(cells[cells.length-1]);
  var pts=[p]; out.forEach(function(c,ix){ if(ix===0&&c[0]===ij(p)[0]&&c[1]===ij(p)[1]) return; pts.push([s+dy*(c[1]+.5),w+dx*(c[0]+.5)]); });
  pts[pts.length-1]=q; return pts; }
/* μια διαδρομή: from,to = {lat,lon}; clr σε μέτρα. Επιστρέφει {straight:true} | {pts:[[lat,lon],…],len(m)} | {err} */
function plan(from,to,clr,mul,opt){
  clr=Math.max(0,+clr||0); mul=mul||1;
  var SAFE=!!opt, bb0=SAFE?snapBB(bboxFor(from,to,mul)):bboxFor(from,to,mul);
  if(SAFE&&opt.wide==null) opt=Object.assign({},opt,{wide:true});
  return getGrid(bb0,SAFE).then(function(g){
    var SS=window.AlkyonSeaState, rp=(!SS||!SS.landRings)?Promise.resolve([]):SS.landRings(bb0).then(null,function(){ return []; });
    var lp=SAFE&&opt.osm!==false?(opt.lines?Promise.resolve(opt.lines):coastLines(bb0).then(null,function(){ return null; })):Promise.resolve(null);
    return Promise.all([g,rp,lp]);
  }).then(function(gr){ var g=gr[0], lines=gr[2];
    var P=prep(g,gr[1],lines), cell=Math.max(P.mx,P.my), minClr=SAFE?Math.max(clr+cell*0.5,Math.min(P.mx,P.my)*1.2):Math.max(clr,Math.min(P.mx,P.my)*1.2), SF=opt?safety(P,opt,bb0):null, useSF=!!SF;
    var free=SAFE&&lines?Math.max(clr*2,400):Math.min(3000,Math.max(clr*3,800)), A=toIJ(P,from.lat,from.lon), B=toIJ(P,to.lat,to.lon);  /* route-safe: με ακριβή ακτή το λιμάνι το κάνει το λεπτό σκέλος */
    if(!inside(P,A[0],A[1])||!inside(P,B[0],B[1])) return {err:'outside'};
    function nearSea(c){ /* πλησιέστερο κελί θάλασσας μέσα σε ~2 km */
      var rad=Math.ceil(2000/Math.min(P.mx,P.my)), best=null, bd=1e18;
      for(var dj=-rad;dj<=rad;dj++) for(var di=-rad;di<=rad;di++){ var i=c[0]+di,j=c[1]+dj; if(!inside(P,i,j)||!P.sea[j*P.w+i]) continue; var d=di*di*P.mx*P.mx+dj*dj*P.my*P.my; if(d<bd){ bd=d; best=[i,j]; } }
      return best; }
    var a=nearSea(A), b=nearSea(B); if(!a||!b) return {err:'nosea',which:a?'end':'start'};
    /* review R1: αφετηρία/προορισμός ΠΑΝΩ σε ξέρα/ναυάγιο (≤ 1 κελί) → επιτρέπεται η ζώνη του γύρω από εκείνο το άκρο */
    var onSh=function(pt){ var cm=Math.max(P.mx,P.my); return !!(SF&&opt&&(opt.shoals||[]).some(function(x){ return hav(pt.lat,pt.lon,+x[0],+x[1])<=cm; })); }, aIn=onSh(from), bIn=onSh(to);
    function ok(i,j){ if(!inside(P,i,j)) return false; var k=j*P.w+i; if(!P.sea[k]) return false;
      var dA, dB;
      if(useSF&&SF.blk[k]){ dA=Math.hypot((i-a[0])*P.mx,(j-a[1])*P.my); dB=Math.hypot((i-b[0])*P.mx,(j-b[1])*P.my);
        /* routefix 1: κοντά στα άκρα επιτρέπονται μόνο τα ρηχά (blk 1)· ξέρες/βράχια/ναυάγια (blk 2) ποτέ, εκτός από το ίδιο το κελί αφετηρίας/τέλους */
        if(SF.blk[k]===2){ if(!((aIn&&dA<=END_FREE)||(bIn&&dB<=END_FREE)||(i===a[0]&&j===a[1])||(i===b[0]&&j===b[1]))) return false; } else if(dA>END_FREE&&dB>END_FREE) return false; } /* review R1: προορισμός/αφετηρία πάνω σε ξέρα ή ναυάγιο → επιτρέπεται η δική του ζώνη */
      if(P.dist[k]>=minClr) return true;
      if(dA==null){ dA=Math.hypot((i-a[0])*P.mx,(j-a[1])*P.my); dB=Math.hypot((i-b[0])*P.mx,(j-b[1])*P.my); } return dA<=free||dB<=free; }
    function los(p,q){ var n=Math.max(1,Math.ceil(Math.max(Math.abs(q[0]-p[0]),Math.abs(q[1]-p[1]))*2));
      for(var s=0;s<=n;s++){ var i=Math.round(p[0]+(q[0]-p[0])*s/n), j=Math.round(p[1]+(q[1]-p[1])*s/n); if(!ok(i,j)) return false; } return true; }
    var info=SF?{shallow:SF.shallow,shoals:SF.shoals}:null;
    /* route-safe: σκέλος μέσα/έξω από λιμάνι σε λεπτό πλέγμα (~8 m) που δεν περνά από ακτή, κυματοθραύστη, μώλο */
    function leg(pt,c){ if(!lines) return null; var tg=toLL(P,c[0],c[1]); return fineLeg([pt.lat,pt.lon],tg,lines,250)||fineLeg([pt.lat,pt.lon],tg,lines,700); }
    function build(cells){ var LA=leg(from,cells[0]), LB=leg(to,cells[cells.length-1]), pts=[];
      if(LA) pts=LA.slice(); else pts.push([from.lat,from.lon]);
      for(var q=LA?1:0;q<cells.length-(LB?1:0);q++) pts.push(toLL(P,cells[q][0],cells[q][1]));
      if(LB){ for(var z2=LB.length-1;z2>=0;z2--) pts.push(LB[z2]); } else pts.push([to.lat,to.lon]);
      var len=0; for(var z=1;z<pts.length;z++) len+=hav(pts[z-1][0],pts[z-1][1],pts[z][0],pts[z][1]);
      var r={pts:pts,len:len,direct:hav(from.lat,from.lon,to.lat,to.lon)}; if(SAFE){ r.coast=lines?(lines.gap?'partial':'osm'):'grid'; if(lines&&(!LA||!LB)) r.harbour='fail'; } return r; }
    function search(){
    if(los(a,b)) return SAFE&&lines?build([a,b]):{straight:true};
    /* A* */
    var W=P.w, H=P.h, N=W*H, gs=new Float32Array(N).fill(1e30), came=new Int32Array(N).fill(-1), closed=new Uint8Array(N);
    var heap=[], hk=[]; function push(k,f){ heap.push(k); hk.push(f); var c=heap.length-1; while(c>0){ var p=(c-1)>>1; if(hk[p]<=hk[c]) break; var t=heap[p]; heap[p]=heap[c]; heap[c]=t; t=hk[p]; hk[p]=hk[c]; hk[c]=t; c=p; } }
    function pop(){ var top=heap[0], lk=heap.pop(), lf=hk.pop(); if(heap.length){ heap[0]=lk; hk[0]=lf; var c=0; for(;;){ var l=c*2+1,r=l+1,m=c; if(l<heap.length&&hk[l]<hk[m]) m=l; if(r<heap.length&&hk[r]<hk[m]) m=r; if(m===c) break; var t=heap[m]; heap[m]=heap[c]; heap[c]=t; t=hk[m]; hk[m]=hk[c]; hk[c]=t; c=m; } } return top; }
    function hh(i,j){ return Math.hypot((i-b[0])*P.mx,(j-b[1])*P.my); }
    var sk=a[1]*W+a[0], tk=b[1]*W+b[0]; gs[sk]=0; push(sk,hh(a[0],a[1]));
    var NB=[[1,0,P.mx],[-1,0,P.mx],[0,1,P.my],[0,-1,P.my],[1,1,P.md],[1,-1,P.md],[-1,1,P.md],[-1,-1,P.md]], found=false, iter=0;
    while(heap.length&&iter++<(SAFE?1500000:600000)){ var cur=pop(); if(closed[cur]) continue; closed[cur]=1; if(cur===tk){ found=true; break; }
      var ci=cur%W, cj=(cur-ci)/W;
      for(var n=0;n<8;n++){ var ni=ci+NB[n][0], nj=cj+NB[n][1]; if(!ok(ni,nj)) continue;
        if(NB[n][0]&&NB[n][1]&&(!ok(ci+NB[n][0],cj)||!ok(ci,cj+NB[n][1]))) continue;
        var nk=nj*W+ni; if(closed[nk]) continue; var pen=P.dist[nk]<clr*2?1.25:1, ng=gs[cur]+NB[n][2]*pen;
        if(ng<gs[nk]){ gs[nk]=ng; came[nk]=cur; push(nk,ng+hh(ni,nj)); } } }
    if(!found) return null;
    var cells=[], k3=tk; while(k3>=0){ var xi=k3%W; cells.push([xi,(k3-xi)/W]); k3=came[k3]; } cells.reverse();
    /* απλοποίηση με οπτική επαφή */
    var out=[cells[0]], anchor=0; for(var q=1;q<cells.length;q++){ if(!los(cells[anchor],cells[q])){ out.push(cells[q-1]); anchor=q-1; } } out.push(cells[cells.length-1]);
    if(SAFE) return build(out);
    var pts=[[from.lat,from.lon]]; out.forEach(function(c){ pts.push(toLL(P,c[0],c[1])); }); pts.push([to.lat,to.lon]);
    var len=0; for(var z=1;z<pts.length;z++) len+=hav(pts[z-1][0],pts[z-1][1],pts[z][0],pts[z][1]);
    return {pts:pts,len:len,direct:hav(from.lat,from.lon,to.lat,to.lon)};
    }
    var r=search();
    if(!r&&mul<3) return plan(from,to,clr,mul*2.5,opt);   /* πρώτα μεγαλύτερη περιοχή, με τους ίδιους περιορισμούς */
    if(!r&&useSF){ useSF=false; r=search(); if(r){ r.unsafe=true; if(r.pts){
        /* routefix 5: ποια κομμάτια περνούν ρηχά (1) ή εμπόδια (2) → r.bad=[[δείκτης τμήματος, είδος],…] */
        var bad=[]; for(var z=1;z<r.pts.length;z++){ var p0=r.pts[z-1], p1=r.pts[z], ns=Math.max(2,Math.ceil(hav(p0[0],p0[1],p1[0],p1[1])/Math.max(20,Math.min(P.mx,P.my)/2))), kind=0;
          for(var u=0;u<=ns;u++){ var c=toIJ(P,p0[0]+(p1[0]-p0[0])*u/ns,p0[1]+(p1[1]-p0[1])*u/ns); if(inside(P,c[0],c[1])){ var bk=SF.blk[c[1]*P.w+c[0]]; if(bk>kind) kind=bk; } }
          if(kind) bad.push([z-1,kind]); }
        r.bad=bad; } } } /* δεν βρέθηκε διαδρομή με τα όρια: μόνο γύρω από στεριά, με προειδοποίηση */
    if(!r) return {err:'nopath'};
    if(info) r.safety=info;
    /* routefix 1: ξέρες/βράχια/ναυάγια κοντά στην αρχή ή στο τέλος → σημάδια ⚠ στον χάρτη */
    if(SAFE&&opt&&opt.shoals){ var eh=[]; opt.shoals.forEach(function(x){ var la=+x[0], lo=+x[1]; if(x[2]!=null&&isFinite(+x[2])&&+x[2]>=Math.max(+opt.minDepth||0,MINDEPTH)) return; if(hav(from.lat,from.lon,la,lo)<=END_FREE+SHOAL_AWASH||hav(to.lat,to.lon,la,lo)<=END_FREE+SHOAL_AWASH) eh.push([la,lo]); }); if(eh.length) r.endHaz=eh.slice(0,30); }
    return r;
  });
}
/* routefix 7: περνά η ευθεία p→q από στεριά (κατά το τελευταίο πλέγμα βάθους); null αν δεν ξέρουμε */
function overLand(p,q){ if(!last||!last.g) return null; var g=last.g, n=Math.max(2,Math.ceil(hav(p[0],p[1],q[0],q[1])/20));
  for(var u=0;u<=n;u++){ var la=p[0]+(q[0]-p[0])*u/n, lo=p[1]+(q[1]-p[1])*u/n, i=Math.floor((lo-g.x0)/g.dx), j=Math.floor((la-g.y0)/g.dy); if(i<0||j<0||i>=g.w||j>=g.h) return null; var v=g.data[j*g.w+i]; if(!(v>0)) return true; }
  return false; }
window.AlkyonRoute={overLand:overLand,_segHit:segHit,plan:plan,_prep:prep,_safety:safety,_fineLeg:fineLeg,_osmLines:osmLines,_coastLines:coastLines};
})();
