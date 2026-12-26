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
   m-breakwater (Dinos 26/12/2026 01:20): κυματοθραύστες, μώλοι, πρόβολοι, προβλήτες του ΤΚΧ (coast/bw_cy.json, CC BY 4.0) που λείπουν από το OSM.
   - «αυστηροί» (k=1: κυματοθραύστες που το OSM δεν έχει): κανένα κομμάτι πιο κοντά από BW_M m, ούτε στις άκρες, ούτε σε χοντρό ούτε σε λεπτό πλέγμα
   - «γνωστοί» (k=0: λιμάνια, προβλήτες): το κομμάτι δεν τους κόβει, με το περιθώριο που είχαν ως τώρα τα λιμάνια
   - ό,τι δεν φτάνει καθαρά στον προορισμό κόβεται στο τελευταίο καθαρό σημείο: r.cut={d: μέτρα που λείπουν}, ποτέ ευθεία από μέσα
   - λείπει ή χάλασε το αρχείο: r.bw='fail' → προειδοποίηση, ποτέ κανονική διαδρομή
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
/* m-breakwater: ---------- εμπόδια ΤΚΧ ---------- */
var BW=[{f:'bw_cy',b:[34.45,32.15,35.8,34.75]}], BW_M=25, BW_K=8, BQ=0.004, bwC={}, bwNow=null;
function obIndex(L){ var ix=new Map(), segs=[]; L.forEach(function(ln){ for(var i=1;i<ln.p.length;i++){ var a=ln.p[i-1], b=ln.p[i], sg=[a[0],a[1],b[0],b[1],ln.k]; segs.push(sg);
      for(var y=Math.floor(Math.min(a[0],b[0])/BQ);y<=Math.floor(Math.max(a[0],b[0])/BQ);y++) for(var x=Math.floor(Math.min(a[1],b[1])/BQ);x<=Math.floor(Math.max(a[1],b[1])/BQ);x++){ var k=y*200000+x, c=ix.get(k); if(c) c.push(sg); else ix.set(k,[sg]); } } }); return {ix:ix,segs:segs,n:segs.length}; }
function obParse(j){ if(!j||!Array.isArray(j.l)||!j.l.length) throw new Error('bw'); return obIndex(j.l.map(function(a){ var p=[]; for(var i=1;i+1<a.length;i+=2){ if(!isFinite(a[i])||!isFinite(a[i+1])) throw new Error('bw'); p.push([a[i],a[i+1]]); } return {k:a[0]?1:0,p:p}; })); }
/* → {ix} | null (έξω από περιοχή με αρχείο) | {fail:true} */
function obstacles(bb){ var f=BW.filter(function(x){ return bb.n>=x.b[0]&&bb.s<=x.b[2]&&bb.e>=x.b[1]&&bb.w<=x.b[3]; })[0]; if(!f) return Promise.resolve(null); if(typeof fetch!=='function') return Promise.resolve({fail:true});
  if(!bwC[f.f]){ bwC[f.f]=bwGet(base()+'coast/'+f.f+'.json').then(obParse); bwC[f.f].then(function(o){ bwNow=o; },function(){ delete bwC[f.f]; }); }
  return bwC[f.f].then(null,function(){ return {fail:true}; }); }
/* όριο χρόνου 12″: λήψη που κολλάει δεν παγώνει τη διαδρομή, γράφεται ως αποτυχία */
function bwGet(u){ return new Promise(function(ok,no){ var t=setTimeout(function(){ no(new Error('timeout')); },12000); fetch(u).then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); }).then(function(j){ clearTimeout(t); ok(j); },function(e){ clearTimeout(t); no(e); }); }); }
function obNear(ob,s,w,n,e){ var out=[], seen=ob.seen=(ob.seen||0)+1; for(var y=Math.floor(s/BQ);y<=Math.floor(n/BQ);y++) for(var x=Math.floor(w/BQ);x<=Math.floor(e/BQ);x++){ var c=ob.ix.get(y*200000+x); if(c) for(var i=0;i<c.length;i++) if(c[i][5]!==seen){ c[i][5]=seen; out.push(c[i]); } } return out; }
function ptSeg(px,py,ax,ay,bx,by){ var u=bx-ax, v=by-ay, L2=u*u+v*v, t=L2?Math.max(0,Math.min(1,((px-ax)*u+(py-ay)*v)/L2)):0; return Math.hypot(ax+u*t-px,ay+v*t-py); }
/* κόβει ή πλησιάζει το p→q κάποιο εμπόδιο; αυστηρό: ms m, γνωστό: mk m (0 = μόνο αν το κόβει) */
function obHit(ob,p,q,ms,mk){ if(!ob||!ob.ix) return false; var kx=111320*Math.cos((p[0]+q[0])/2*R), ky=111320, m=Math.max(ms,mk), da=m/ky, dn=m/kx;
  /* μακρύ τμήμα: κομμάτια, ώστε το κουτί αναζήτησης να μένει μικρό */
  var parts=Math.max(1,Math.ceil(Math.max(Math.abs(q[0]-p[0]),Math.abs(q[1]-p[1]))/BQ));
  for(var u=0;u<parts;u++){ var a=[p[0]+(q[0]-p[0])*u/parts,p[1]+(q[1]-p[1])*u/parts], b=[p[0]+(q[0]-p[0])*(u+1)/parts,p[1]+(q[1]-p[1])*(u+1)/parts];
    var c=obNear(ob,Math.min(a[0],b[0])-da,Math.min(a[1],b[1])-dn,Math.max(a[0],b[0])+da,Math.max(a[1],b[1])+dn), bx=(b[1]-a[1])*kx, by=(b[0]-a[0])*ky;
    for(var i=0;i<c.length;i++){ var g=c[i], x0=(g[1]-a[1])*kx, y0=(g[0]-a[0])*ky, x1=(g[3]-a[1])*kx, y1=(g[2]-a[0])*ky, mm=g[4]?ms:mk;
      if(segX(a,b,[g[0],g[1]],[g[2],g[3]])) return true;
      if(mm>0&&Math.min(ptSeg(x0,y0,0,0,bx,by),ptSeg(x1,y1,0,0,bx,by),ptSeg(0,0,x0,y0,x1,y1),ptSeg(bx,by,x0,y0,x1,y1))<mm) return true; } }
  return false; }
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
function fineLeg(p,q,lines,mg,ob){ /* routefix 2: πρώτα περιθώριο ~16 m· αν έτσι κλείνει στενή είσοδος λιμανιού (ή ο δρόμος κόβει γραμμή), όπως πριν ~8 m */
  var r=fineLeg0(p,q,lines,mg,16,ob); if(r&&!r.gap&&!cross(r,lines)) return r; var r8=fineLeg0(p,q,lines,mg,8,ob); if(!ob) return r8||r;
  if(r8&&r&&r8.gap&&r.gap) return r8.gap<r.gap-20?r8:r; return r8||r; }
function cross(pts,lines){ for(var i=1;i<pts.length;i++){ var a=pts[i-1], b=pts[i]; for(var k=0;k<lines.length;k++){ var L=lines[k]; for(var j=1;j<L.length;j++) if(segX(a,b,L[j-1],L[j])) return true; } } return false; }
function segX(a,b,c,d){ function o(p,q,r){ var v=(q[1]-p[1])*(r[0]-p[0])-(q[0]-p[0])*(r[1]-p[1]); return v>0?1:v<0?-1:0; } return o(a,b,c)!==o(a,b,d)&&o(c,d,a)!==o(c,d,b); }
function fineLeg0(p,q,lines,mg,marg,ob){ var lat0=(p[0]+q[0])/2, kx=111320*Math.cos(lat0*R), ky=111320;
  var s=Math.min(p[0],q[0])-mg/ky, n=Math.max(p[0],q[0])+mg/ky, w=Math.min(p[1],q[1])-mg/kx, e=Math.max(p[1],q[1])+mg/kx;
  var res=Math.max(FINE,Math.max((n-s)*ky,(e-w)*kx)/420), dx=res/kx, dy=res/ky, W=Math.ceil((e-w)/dx), H=Math.ceil((n-s)/dy), N=W*H;
  var g={x0:w,y0:s,dx:dx,dy:dy}, free=new Uint8Array(N).fill(1);
  burn(free,g,W,H,lines.filter(function(L){ return segHit(L,s,n,w,e); }),4);
  /* routefix 2: περιθώριο ~16 m (15–20 m) γύρω από ακτή/κυματοθραύστη, όχι ~8 m */
  for(var it0=0,nIt=Math.max(1,Math.round(marg/res));it0<nIt;it0++){ var fr2=free.slice(); for(var jj0=0;jj0<H;jj0++) for(var ii0=0;ii0<W;ii0++){ var k0=jj0*W+ii0; if(free[k0]) continue; if(ii0>0) fr2[k0-1]=0; if(ii0<W-1) fr2[k0+1]=0; if(jj0>0) fr2[k0-W]=0; if(jj0<H-1) fr2[k0+W]=0; } free=fr2; }
  if(ob&&ob.ix) obBlock(ob,free,W,H,s,w,dy,dx,kx,ky,BW_M+res*0.1,marg);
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
  var P0=ij(p), A=null, sk=-1, clean=!ob;
  /* m-breakwater: το πλησιέστερο νερό που ενώνεται ΚΑΘΑΡΑ με το p (χωρίς να κόψει ακτή ή εμπόδιο)· αλλιώς το πλησιέστερο, και ο δρόμος σταματά εκεί (.gap) */
  if(ob){ var near=lines.filter(function(L){ return segHit(L,p[0]-300/ky,p[0]+300/ky,p[1]-300/kx,p[1]+300/kx); }), cand=[], rm=Math.ceil(300/res);
    for(var jc=Math.max(0,P0[1]-rm);jc<=Math.min(H-1,P0[1]+rm);jc++) for(var ic=Math.max(0,P0[0]-rm);ic<=Math.min(W-1,P0[0]+rm);ic++){ var kc=jc*W+ic; if(came[kc]===-2) continue; var dc=Math.hypot((ic-P0[0])*res,(jc-P0[1])*res); if(dc<=300) cand.push([dc,ic,jc,kc]); }
    cand.sort(function(a,b){ return a[0]-b[0]; }); if(!cand.length) return null;
    for(var c0=0;c0<cand.length&&c0<900&&cand[c0][0]<=60;c0++){ var cl=[s+dy*(cand[c0][2]+.5),w+dx*(cand[c0][1]+.5)]; if(!cross([p,cl],near)&&!obHit(ob,p,cl,BW_M,0)){ A=[cand[c0][1],cand[c0][2]]; sk=cand[c0][3]; clean=true; break; } }
    if(!A){ A=[cand[0][1],cand[0][2]]; sk=cand[0][3]; } }
  for(var r=0;r<=Math.ceil(300/res)&&!A;r++) for(var dj=-r;dj<=r&&!A;dj++) for(var di=-r;di<=r;di++){ if(Math.max(Math.abs(di),Math.abs(dj))!==r) continue; var ii=P0[0]+di, jj=P0[1]+dj; if(ii<0||jj<0||ii>=W||jj>=H) continue; var kk=jj*W+ii; if(came[kk]!==-2){ A=[ii,jj]; sk=kk; break; } }
  if(!A) return null;
  var cells=[], k=sk; while(k>=0){ var xi=k%W; cells.push([xi,(k-xi)/W]); k=came[k]; }   /* από το A (κοντά στο p) ως το q */
  function los(a,b){ var m=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))*2)); for(var t=0;t<=m;t++){ if(!ok(Math.round(a[0]+(b[0]-a[0])*t/m),Math.round(a[1]+(b[1]-a[1])*t/m))) return false; } return !ob||!obHit(ob,[s+dy*(a[1]+.5),w+dx*(a[0]+.5)],[s+dy*(b[1]+.5),w+dx*(b[0]+.5)],BW_M,0); }
  var out=[cells[0]], an=0; for(var u=1;u<cells.length;u++){ if(!los(cells[an],cells[u])){ out.push(cells[u-1]); an=u-1; } } out.push(cells[cells.length-1]);
  var pts=clean?[p]:[]; out.forEach(function(c,ix){ if(clean&&ix===0&&c[0]===ij(p)[0]&&c[1]===ij(p)[1]) return; pts.push([s+dy*(c[1]+.5),w+dx*(c[0]+.5)]); });
  if(clean||pts.length>1) pts[pts.length-1]=q; else pts.push(q);
  if(!clean) pts.gap=Math.max(1,hav(p[0],p[1],pts[0][0],pts[0][1])); return pts; }
/* κλείνει τα λεπτά κελιά που είναι πιο κοντά από ms (αυστηρά) / mk (γνωστά) σε εμπόδιο· πραγματική απόσταση, όχι πάχυνση κατά κελί */
function obBlock(ob,free,W,H,s,w,dy,dx,kx,ky,ms,mk){ obNear(ob,s-ms/ky,w-ms/kx,s+H*dy+ms/ky,w+W*dx+ms/kx).forEach(function(g){ var m=g[4]?ms:mk, i0=Math.max(0,Math.floor((Math.min(g[1],g[3])-m/kx-w)/dx)), i1=Math.min(W-1,Math.floor((Math.max(g[1],g[3])+m/kx-w)/dx)), j0=Math.max(0,Math.floor((Math.min(g[0],g[2])-m/ky-s)/dy)), j1=Math.min(H-1,Math.floor((Math.max(g[0],g[2])+m/ky-s)/dy));
    for(var j=j0;j<=j1;j++) for(var i=i0;i<=i1;i++) if(free[j*W+i]&&ptSeg((w+dx*(i+.5))*kx,(s+dy*(j+.5))*ky,g[1]*kx,g[0]*ky,g[3]*kx,g[2]*ky)<m) free[j*W+i]=0; }); }
/* μια διαδρομή: from,to = {lat,lon}; clr σε μέτρα. Επιστρέφει {straight:true} | {pts:[[lat,lon],…],len(m)} | {err} */
function plan(from,to,clr,mul,opt){
  clr=Math.max(0,+clr||0); mul=mul||1;
  var SAFE=!!opt, bb0=SAFE?snapBB(bboxFor(from,to,mul)):bboxFor(from,to,mul);
  if(SAFE&&opt.wide==null) opt=Object.assign({},opt,{wide:true});
  return getGrid(bb0,SAFE).then(function(g){
    var SS=window.AlkyonSeaState, rp=(!SS||!SS.landRings)?Promise.resolve([]):SS.landRings(bb0).then(null,function(){ return []; });
    var lp=SAFE&&opt.osm!==false?(opt.lines?Promise.resolve(opt.lines):coastLines(bb0).then(null,function(){ return null; })):Promise.resolve(null);
    var op=SAFE&&opt.osm!==false?(opt.ob?Promise.resolve(opt.ob):obstacles(bb0)):Promise.resolve(null);
    return Promise.all([g,rp,lp,op]);
  }).then(function(gr){ var g=gr[0], lines=gr[2], ob=gr[3], bwFail=!!(ob&&ob.fail); if(!ob||!ob.ix) ob=null; var LN=lines||(ob?[]:null);
    var P=prep(g,gr[1],lines), cell=Math.max(P.mx,P.my), minClr=SAFE?Math.max(clr+cell*0.5,Math.min(P.mx,P.my)*1.2):Math.max(clr,Math.min(P.mx,P.my)*1.2), SF=opt?safety(P,opt,bb0):null, useSF=!!SF;
    var free=SAFE&&lines?Math.max(clr*2,400):Math.min(3000,Math.max(clr*3,800)), A=toIJ(P,from.lat,from.lon), B=toIJ(P,to.lat,to.lon);  /* route-safe: με ακριβή ακτή το λιμάνι το κάνει το λεπτό σκέλος */
    if(!inside(P,A[0],A[1])||!inside(P,B[0],B[1])) return {err:'outside'};
    /* m-breakwater: κέντρο κελιού πιο κοντά από το περιθώριο = όχι κόμβος διαδρομής· nb = κελιά κοντά σε εμπόδιο, μόνο εκεί γίνεται ο ακριβής έλεγχος */
    function obCell(i,j){ var c=toLL(P,i,j); return obHit(ob,c,c,BW_M,BW_K); }
    var nb=null; if(ob){ nb=new Uint8Array(P.w*P.h); var rr=P.md+BW_M, seg=ob.segs; seg.forEach(function(s0){ if(Math.max(s0[0],s0[2])<bb0.s||Math.min(s0[0],s0[2])>bb0.n||Math.max(s0[1],s0[3])<bb0.w||Math.min(s0[1],s0[3])>bb0.e) return; var c0=toIJ(P,s0[0],s0[1]), c1=toIJ(P,s0[2],s0[3]), ex=Math.ceil(rr/P.mx), ey=Math.ceil(rr/P.my);
      for(var j=Math.min(c0[1],c1[1])-ey;j<=Math.max(c0[1],c1[1])+ey;j++) for(var i=Math.min(c0[0],c1[0])-ex;i<=Math.max(c0[0],c1[0])+ex;i++) if(inside(P,i,j)) nb[j*P.w+i]=1; }); }
    var obOn=true;
    function obEdge(i0,j0,i1,j1){ return !!(obOn&&nb&&(nb[j0*P.w+i0]||nb[j1*P.w+i1])&&obHit(ob,toLL(P,i0,j0),toLL(P,i1,j1),BW_M,BW_K)); }
    function nearSea(c){ /* πλησιέστερο κελί θάλασσας μέσα σε ~2 km */
      var rad=Math.ceil(2000/Math.min(P.mx,P.my)), best=null, bd=1e18;
      for(var dj=-rad;dj<=rad;dj++) for(var di=-rad;di<=rad;di++){ var i=c[0]+di,j=c[1]+dj; if(!inside(P,i,j)||!P.sea[j*P.w+i]) continue; var d=di*di*P.mx*P.mx+dj*dj*P.my*P.my; if(d<bd&&!(ob&&obCell(i,j))){ bd=d; best=[i,j]; } }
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
      for(var s=0;s<=n;s++){ var i=Math.round(p[0]+(q[0]-p[0])*s/n), j=Math.round(p[1]+(q[1]-p[1])*s/n); if(!ok(i,j)) return false; } return !(ob&&obHit(ob,toLL(P,p[0],p[1]),toLL(P,q[0],q[1]),BW_M,BW_K)); }
    var info=SF?{shallow:SF.shallow,shoals:SF.shoals}:null;
    /* route-safe: σκέλος μέσα/έξω από λιμάνι σε λεπτό πλέγμα (~8 m) που δεν περνά από ακτή, κυματοθραύστη, μώλο */
    function leg(pt,c){ if(!LN) return null; var tg=toLL(P,c[0],c[1]), r1=fineLeg([pt.lat,pt.lon],tg,LN,250,ob); if(r1&&!r1.gap) return r1; var r2=fineLeg([pt.lat,pt.lon],tg,LN,700,ob), r=r1&&r2?(r2.gap&&r2.gap>=r1.gap-20?r1:r2):(r1||r2); return r; }
    function build(cells){ var LA=leg(from,cells[0]), LB=leg(to,cells[cells.length-1]), pts=[], cutA=0, cutB=0;
      if(LA) pts=LA.slice(); else if(!ob) pts.push([from.lat,from.lon]);
      for(var q=LA?1:0;q<cells.length-(LB?1:0);q++) pts.push(toLL(P,cells[q][0],cells[q][1]));
      if(LB){ for(var z2=LB.length-1;z2>=0;z2--) pts.push(LB[z2]); } else if(!ob) pts.push([to.lat,to.lon]);
      if(ob){ /* τελικός έλεγχος σε ΟΛΟ τον δρόμο: κρατιέται το κομμάτι από την αρχή ως το τελευταίο καθαρό σημείο */
        var nA=LA?LA.length-1:0, st=0, en=pts.length-1; for(var y=1;y<pts.length;y++) if(!clear(pts[y-1],pts[y])){ if(y<=nA) st=y; else { en=y-1; break; } }
        pts=pts.slice(st,en+1); if(pts.length<2) return null; var p9=pts[pts.length-1]; cutA=hav(from.lat,from.lon,pts[0][0],pts[0][1]); cutB=hav(to.lat,to.lon,p9[0],p9[1]); }
      var len=0; for(var z=1;z<pts.length;z++) len+=hav(pts[z-1][0],pts[z-1][1],pts[z][0],pts[z][1]);
      if(ob&&len<15&&cutB>60) return null; /* δρόμος λίγων μέτρων που δεν πάει πουθενά = δεν βρέθηκε */
      var r={pts:pts,len:len,direct:hav(from.lat,from.lon,to.lat,to.lon)}; if(SAFE){ r.coast=lines?(lines.gap?'partial':'osm'):'grid'; if(LN&&!ob&&(!LA||!LB)) r.harbour='fail'; if(cutA>40||(cutA>1&&!clear([from.lat,from.lon],pts[0]))) r.startGap=cutA; /* πίσω από κατασκευή το λέει και για λίγα μέτρα */ if(cutB>1) r.cut={d:cutB,bw:cutBw(p9)}; if(ob&&obHit(ob,[to.lat,to.lon],[to.lat,to.lon],150,0)) r.nearBw=true; } return r; }
    function clear(p,q){ return !obHit(ob,p,q,BW_M-0.5,0)&&!(LN.length&&cross([p,q],LN)); }
    function cutBw(p){ return obHit(ob,p,[to.lat,to.lon],BW_M,0); }
    /* m-breakwater: όσα κελιά φτάνει κανείς από το c με τους ίδιους περιορισμούς → {m, n} */
    function reach(c){ var W=P.w, N=W*P.h, m=new Uint8Array(N), qu=new Int32Array(N), h0=0, t0=0, D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]; m[c[1]*W+c[0]]=1; qu[t0++]=c[1]*W+c[0];
      while(h0<t0){ var u=qu[h0++], ci=u%W, cj=(u-ci)/W; for(var z=0;z<8;z++){ var ni=ci+D[z][0], nj=cj+D[z][1]; if(!ok(ni,nj)||m[nj*W+ni]) continue; if(z>3&&(!ok(ni,cj)||!ok(ci,nj))) continue; if(obEdge(ci,cj,ni,nj)) continue; m[nj*W+ni]=1; qu[t0++]=nj*W+ni; } } return {m:m,n:t0}; }
    function nearIn(S,c){ var best=null, bd=2000; for(var k=0;k<S.m.length;k++) if(S.m[k]){ var i=k%P.w, d=Math.hypot((i-c[0])*P.mx,((k-i)/P.w-c[1])*P.my); if(d<bd){ bd=d; best=[i,(k-i)/P.w]; } } return best; }
    /* αν ΜΟΝΟ τα εμπόδια κλείνουν τον δρόμο (αρχή ή τέλος πίσω από κυματοθραύστες): διαδρομή ως το πιο κοντινό σημείο της ανοιχτής θάλασσας·
       το λεπτό σκέλος βρίσκει μετά το πέρασμα, αλλιώς ο δρόμος κόβεται εκεί */
    function searchOb(){ var a0=a, b0=b, r=search(); if(r||!ob) return r; obOn=false; var S0=reach(a), can=S0.m[b[1]*P.w+b[0]]; obOn=true; if(!can) return null;
      var Sa=reach(a), Sb=reach(b); if(Sa.n>=Sb.n) b=nearIn(Sa,B); else a=nearIn(Sb,A); r=a&&b?search():null; a=a0; b=b0; return r; }
    function search(){
    if(los(a,b)) return SAFE&&LN?build([a,b]):{straight:true};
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
        var nk=nj*W+ni; if(closed[nk]||obEdge(ci,cj,ni,nj)) continue; var pen=P.dist[nk]<clr*2?1.25:1, ng=gs[cur]+NB[n][2]*pen;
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
    var r=searchOb();
    if(!r&&mul<3) return plan(from,to,clr,mul*2.5,opt);   /* πρώτα μεγαλύτερη περιοχή, με τους ίδιους περιορισμούς */
    if(!r&&useSF){ useSF=false; r=searchOb(); if(r){ r.unsafe=true; if(r.pts){
        /* routefix 5: ποια κομμάτια περνούν ρηχά (1) ή εμπόδια (2) → r.bad=[[δείκτης τμήματος, είδος],…] */
        var bad=[]; for(var z=1;z<r.pts.length;z++){ var p0=r.pts[z-1], p1=r.pts[z], ns=Math.max(2,Math.ceil(hav(p0[0],p0[1],p1[0],p1[1])/Math.max(20,Math.min(P.mx,P.my)/2))), kind=0;
          for(var u=0;u<=ns;u++){ var c=toIJ(P,p0[0]+(p1[0]-p0[0])*u/ns,p0[1]+(p1[1]-p0[1])*u/ns); if(inside(P,c[0],c[1])){ var bk=SF.blk[c[1]*P.w+c[0]]; if(bk>kind) kind=bk; } }
          if(kind) bad.push([z-1,kind]); }
        r.bad=bad; } } } /* δεν βρέθηκε διαδρομή με τα όρια: μόνο γύρω από στεριά, με προειδοποίηση */
    if(!r) return {err:'nopath',bw:bwFail?'fail':undefined};
    if(bwFail) r.bw='fail'; else if(ob) r.bw='ok';
    if(info) r.safety=info;
    if(SAFE&&r.pts&&lines&&Math.min(P.dist[b[1]*P.w+b[0]],P.dist[a[1]*P.w+a[0]])<=400) r.nearCoast=true;
    /* routefix 1: ξέρες/βράχια/ναυάγια κοντά στην αρχή ή στο τέλος → σημάδια ⚠ στον χάρτη */
    if(SAFE&&opt&&opt.shoals){ var eh=[]; opt.shoals.forEach(function(x){ var la=+x[0], lo=+x[1]; if(x[2]!=null&&isFinite(+x[2])&&+x[2]>=Math.max(+opt.minDepth||0,MINDEPTH)) return; if(hav(from.lat,from.lon,la,lo)<=END_FREE+SHOAL_AWASH||hav(to.lat,to.lon,la,lo)<=END_FREE+SHOAL_AWASH) eh.push([la,lo]); }); if(eh.length) r.endHaz=eh.slice(0,30); }
    return r;
  });
}
/* routefix 7: περνά η ευθεία p→q από στεριά (κατά το τελευταίο πλέγμα βάθους); null αν δεν ξέρουμε */
function overLand(p,q){ if(!last||!last.g) return null; var g=last.g, n=Math.max(2,Math.ceil(hav(p[0],p[1],q[0],q[1])/20));
  for(var u=0;u<=n;u++){ var la=p[0]+(q[0]-p[0])*u/n, lo=p[1]+(q[1]-p[1])*u/n, i=Math.floor((lo-g.x0)/g.dx), j=Math.floor((la-g.y0)/g.dy); if(i<0||j<0||i>=g.w||j>=g.h) return null; var v=g.data[j*g.w+i]; if(!(v>0)) return true; }
  return false; }
/* m-breakwater: κόβει ή πλησιάζει η ευθεία p→q γνωστό κυματοθραύστη; null αν δεν ξέρουμε (δεν φορτώθηκε) */
function nearBw(p,q,m){ return bwNow?obHit(bwNow,p,q,m||BW_M,0):null; }
/* φορτώνει τα εμπόδια για την ευθεία p→q (όταν δεν υπάρχει διαδρομή) → true όταν υπάρχουν, false όταν απέτυχε, null έξω από περιοχή με αρχείο */
function loadBw(p,q){ return obstacles({s:Math.min(p[0],q[0]),n:Math.max(p[0],q[0]),w:Math.min(p[1],q[1]),e:Math.max(p[1],q[1])}).then(function(o){ return o?!o.fail:null; }); }
window.AlkyonRoute={nearBw:nearBw,loadBw:loadBw,_ob:obParse,_obHit:obHit,overLand:overLand,_segHit:segHit,plan:plan,_prep:prep,_safety:safety,_fineLeg:fineLeg,_osmLines:osmLines,_coastLines:coastLines};
})();
