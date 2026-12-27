/* Alkyon 4 · m-depth-land (Dinos 26/12/2026 00:02 «Ναι»): ΕΝΑΣ κοινός έλεγχος «στεριά ή θάλασσα» πριν γραφτεί βάθος.
   Αφορμή: σταυρός πάνω στο νησάκι του Αγίου Γεωργίου (Πέγεια) → «βάθος ≈ 0,9 m». Η χοντρή μάσκα (~250 m) δεν το ξέρει.
   Πηγή: η ακριβής ακτογραμμή cx_* (OSM, Κύπρος / Ελλάδα)· δική μας μνήμη πλακιδίων, από το AlkyonSeaCore μόνο η αποκωδικοποίηση.
     land    = μέσα σε πολύγωνο, πάνω από 20 m από την ακτή
     edge    = μέσα σε πολύγωνο, ως 20 m από την ακτή (βράχια, κύμα, μαρίνες: άγνωστο βάθος)
     sea     = νερό (near:true ως 20 m από την ακτή)
     unknown = δεν ξέρουμε (cov:true = υπάρχει ακριβής ακτή για εδώ αλλά δεν έχει φορτώσει)
   m-coast-rocks: και τα βραχάκια που έλειπαν από το land, σχεδόν όλα κάτω από ~200 m² (πεδίο rocks, σαν ξεχωριστά πολύγωνα: αν ακουμπούν στη στεριά δεν την ακυρώνουν). «Χωρίς σημάδι» δεν σημαίνει ποτέ «χωρίς βράχο».
   ΠΟΤΕ «θάλασσα» από αποτυχία. Οι κοπές στα όρια των πλακιδίων 1° (±0,02° έξω από αυτά) δεν ενοχλούν. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK; if(!B) return;
var EDGE=20, WAIT=3000;
function SC(){ return window.AlkyonSeaCore||null; }
function cut(a,b){ return Math.abs(a-b)<1e-6&&Math.abs(a-Math.round(a))<1.5e-5; } /* κομμάτι πάνω σε όριο πλακιδίου */
/* πολύγωνα ενός πλακιδίου: μέσα/έξω (ζυγό-μονό, όπως το landExact) και απόσταση από την πραγματική ακτή ως max m */
function scan(rings,la,lo,max){ var my=111320, mx=my*Math.cos(la*Math.PI/180), py=max/my, px=max/mx, ins=false, best=Infinity;
  for(var q=0;q<rings.length;q++){ var r=rings[q], b=r.b; if(lo<b[0]-px||lo>b[2]+px||la<b[1]-py||la>b[3]+py) continue; var xy=r.xy, n=xy.length>>1, c=false;
    for(var i=0,j=n-1;i<n;j=i++){ var xi=xy[2*i], yi=xy[2*i+1], xj=xy[2*j], yj=xy[2*j+1];
      if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi)) c=!c;
      if((xi<lo-px&&xj<lo-px)||(xi>lo+px&&xj>lo+px)||(yi<la-py&&yj<la-py)||(yi>la+py&&yj>la+py)) continue;
      if(cut(xi,xj)||cut(yi,yj)) continue;
      var ax=(xi-lo)*mx, ay=(yi-la)*my, dx=(xj-xi)*mx, dy=(yj-yi)*my, L=dx*dx+dy*dy, t=L?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L)):0, d=Math.sqrt(Math.pow(ax+t*dx,2)+Math.pow(ay+t*dy,2)); if(d<best) best=d; }
    if(c) ins=!ins; }
  return {ins:ins,d:best}; }
/* Δικά μας πλακίδια, ΧΩΡΙΣΤΑ από του κύματος: αν τα φορτώναμε στο κοινό TL, η Πρόγνωση θα άλλαζε κύμα (εκτίμηση ακτής) χωρίς απόφαση. Διαβάζουμε και όσα έχει ήδη το κύμα */
var TL={}, FAIL=60000; function url(k){ return (window.ALKYON_BASE!=null?window.ALKYON_BASE:'../')+'cx_'+k+'.json'; }
function tile(S,k){ var o=S.TL[k]; if(o&&o.st==='ok'&&o.t) return o.t; o=TL[k]; return o&&o.t||null; }
function load(S,k){ if(tile(S,k)) return Promise.resolve(); var o=TL[k]; if(o&&(!o.bad||Date.now()-o.bad<FAIL)) return o.p; o=TL[k]={};
  o.p=fetch(url(k)).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var t=S.decodeTile(j); if(!t) throw 0; o.t={hasLand:t.hasLand,rings:t.rings,rocks:t.rocks}; }).catch(function(){ o.bad=Date.now(); }); return o.p; }
/* στεριά και βραχάκια μαζί. Ο κανόνας ζυγό-μονό ΔΕΝ περνά από το ένα στο άλλο: βράχος που πέφτει πάνω στη στεριά δεν γίνεται «θάλασσα» */
function scanT(t,la,lo,max){ var a=scan(t.rings,la,lo,max), k=t.rocks; if(!k||!k.length) return a; var z=scan(k,la,lo,max); return {ins:a.ins||z.ins,d:Math.min(a.d,z.d)}; }
/* πλακίδια που αφορούν το σημείο: το δικό του και όσα ακουμπούν στα 20 m */
function keys(S,la,lo){ var o={}, y=EDGE/111320, x=y/Math.max(0.2,Math.cos(la*Math.PI/180)); [[0,0],[y,0],[-y,0],[0,x],[0,-x]].forEach(function(q){ o[S.tkey(Math.floor(la+q[0]),Math.floor(lo+q[1]))]=1; }); return Object.keys(o); }
/* σύγχρονα, από ό,τι έχει ήδη φορτωθεί */
function now(la,lo){ var S=SC(); la=+la; lo=+lo; if(!S||!S.hasTile||!isFinite(la)||!isFinite(lo)) return {k:'unknown',near:false,cov:false};
  var own=S.tkey(Math.floor(la),Math.floor(lo)); if(!S.hasTile(own)) return {k:'unknown',near:false,cov:false};
  var t=tile(S,own); if(!t||!t.hasLand) return {k:'unknown',near:false,cov:true};
  var r=scanT(t,la,lo,EDGE), d=r.d; keys(S,la,lo).forEach(function(k){ var o=k!==own&&tile(S,k); if(o&&o.hasLand){ var z=scanT(o,la,lo,EDGE).d; if(z<d) d=z; } });
  return r.ins?{k:d<=EDGE?'edge':'land',near:d<=EDGE,cov:true}:{k:'sea',near:d<=EDGE,cov:true}; }
/* ήρθε πλακίδιο ακτής που έλειπε → ό,τι φαίνεται ξαναελέγχεται (σταυρός, κάρτα πατήματος: alkyon-landpt · κάρτες: alkyon-seareg, το ακούν ήδη) */
var pT=0; function ping(){ if(pT) return; pT=setTimeout(function(){ pT=0; ['alkyon-landpt','alkyon-seareg'].forEach(function(n){ try{ window.dispatchEvent(new Event(n)); }catch(e){} }); },30); }
/* με φόρτωση· ως ms (3 s), μετά απαντά unknown και η φόρτωση συνεχίζει */
function ask(la,lo,ms){ var n=now(la,lo), S=SC(); if(!n.cov) return Promise.resolve(n); var need=keys(S,la,lo).filter(function(k){ return S.hasTile(k)&&!tile(S,k); }); if(!need.length) return Promise.resolve(n);
  var P=Promise.all(need.map(function(k){ return load(S,k); })).then(function(){ var r=now(la,lo); if(r.k!==n.k||r.near!==n.near) ping(); return r; },function(){ return n; });
  return Promise.race([P,new Promise(function(res){ setTimeout(function(){ res(n); },ms||WAIT); })]); }
/* ---------- m-hz-land (⚠ ασφάλεια, Dinos 26/12 00:23): ακριβής ακτή ΜΠΡΟΣΤΑ στην πορεία ----------
   Σύγχρονα, από ό,τι έχει φορτωθεί. o = {la,lo,hd (μοίρες),L (m μπροστά),W (μισό πλάτος διαδρόμου, m),direct (μόνο ευθεία σύγκρουση)}
   → {st:'ok'|'miss'|'none', hit:{d,la,lo,ring,isle}|null, box}. miss = υπάρχει ακριβής ακτή αλλά λείπει πλακίδιο, none = δεν υπάρχει για εδώ. Η απουσία hit ΔΕΝ σημαίνει «καθαρό» όταν st δεν είναι ok.
   Κάθε τμήμα ακτής κρίνεται μόνο του: αγνοείται μόνο όποιο είναι ως 60 m από τη βάρκα ΚΑΙ η πορεία δεν το πλησιάζει (πίσω ή δίπλα). Ακρωτήρι της ίδιας ακτής μπροστά μετρά κανονικά. */
function dest(la,lo,hd,m){ var r=hd*Math.PI/180; return [la+m*Math.cos(r)/111320,lo+m*Math.sin(r)/(111320*Math.cos(la*Math.PI/180))]; }
function corr(S,la,lo,hd,L,pad){ var e=dest(la,lo,hd,L), y=pad/111320, x=y/Math.max(0.2,Math.cos(la*Math.PI/180)), o={}; for(var a=Math.floor(Math.min(la,e[0])-y);a<=Math.floor(Math.max(la,e[0])+y);a++) for(var b=Math.floor(Math.min(lo,e[1])-x);b<=Math.floor(Math.max(lo,e[1])+x);b++) o[S.tkey(a,b)]=1; return Object.keys(o); }
function ahead(o){ var S=SC(), la=+o.la, lo=+o.lo; if(!S||!S.hasTile||!isFinite(la)||!isFinite(lo)||!isFinite(o.hd)) return {st:'none',hit:null};
  var K=corr(S,la,lo,o.hd,o.L,o.W), own=S.tkey(Math.floor(la),Math.floor(lo)), miss=false, my=111320, mx=my*Math.cos(la*Math.PI/180), r=o.hd*Math.PI/180, ux=Math.sin(r), uy=Math.cos(r), best=null, L=o.L, W=o.direct?3:o.W, ins=false, insR=false, exit=Infinity, H=[], isl=null, dir=null, disl=null, dmain=null;
  var none=!S.hasTile(own); /* κοντά σε όριο 1° το διπλανό πλακίδιο μπορεί να έχει ακτή */
  var e=dest(la,lo,o.hd,L), px=W/mx, py=W/my, bx0=Math.min(lo,e[1])-px, bx1=Math.max(lo,e[1])+px, by0=Math.min(la,e[0])-py, by1=Math.max(la,e[0])+py;
  K.forEach(function(k){ if(!S.hasTile(k)) return; var t=tile(S,k); if(!t){ miss=true; return; } if(!t.hasLand) return;
    var nr=t.rings.length; t.rings.concat(t.rocks||[]).forEach(function(q,qi){ var b=q.b; if(b[0]>bx1||b[2]<bx0||b[1]>by1||b[3]<by0) return; var xy=q.xy, n=xy.length>>1, c=false, sz0=Math.max((b[2]-b[0])*mx,(b[3]-b[1])*my), isle=sz0<400;
      for(var i=0,j=n-1;i<n;j=i++){ var xi=xy[2*i], yi=xy[2*i+1], xj=xy[2*j], yj=xy[2*j+1];
        if(k===own&&((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi)) c=!c;
        if((xi<bx0&&xj<bx0)||(xi>bx1&&xj>bx1)||(yi<by0&&yj<by0)||(yi>by1&&yj>by1)) continue; if(cut(xi,xj)||cut(yi,yj)) continue;
        var ax=(xi-lo)*mx, ay=(yi-la)*my, cx=(xj-lo)*mx, cy=(yj-la)*my, s0=ax*ux+ay*uy, t0=ax*uy-ay*ux, s1=cx*ux+cy*uy, t1=cx*uy-cy*ux; /* s = μπροστά, t = πλάι */
        var a=0, z=1, dt=t1-t0, ds=s1-s0, f; if(Math.abs(dt)<1e-9){ if(Math.abs(t0)>W) continue; } else { f=(-W-t0)/dt; var g=(W-t0)/dt; a=Math.max(a,Math.min(f,g)); z=Math.min(z,Math.max(f,g)); }
        if(Math.abs(ds)<1e-9){ if(s0<0||s0>L) continue; } else { f=(0-s0)/ds; g=(L-s0)/ds; a=Math.max(a,Math.min(f,g)); z=Math.min(z,Math.max(f,g)); } if(a>z) continue;
        var sa=s0+a*ds, ta=t0+a*dt, sz=s0+z*ds, tz=t0+z*dt, cross=(ta<=0&&tz>=0)||(ta>=0&&tz<=0), sc=cross&&Math.abs(tz-ta)>1e-9?sa+(sz-sa)*(-ta)/(tz-ta):null, dmin=cross?0:Math.min(Math.abs(ta),Math.abs(tz)), en=Math.min(sa,sz), et=sa<=sz?ta:tz;
        var l2=dt*dt+ds*ds, u=l2?Math.max(0,Math.min(1,-(s0*ds+t0*dt)/l2)):0, d0=Math.sqrt(Math.pow(s0+u*ds,2)+Math.pow(t0+u*dt,2)); /* απόσταση τώρα */
        if(sc!=null&&sc<exit) exit=sc; /* πριν από το continue: η άκρη από όπου βγαίνεις μετρά ως έξοδος και όταν είναι ως 1 m, αλλιώς σώπαινε η επόμενη ακτή */
        if(d0<=60&&dmin>=d0-1) continue; if(en<5&&!cross){ en=Math.abs(ta)<=Math.abs(tz)?sa:sz; et=Math.abs(ta)<=Math.abs(tz)?ta:tz; }
        H.push({s:en,t:et,sc:sc,m:dmin,sz:sz0,ring:k+':'+b[0].toFixed(5)+','+b[1].toFixed(5),isle:isle}); }
      if(c){ if(qi<nr) ins=!ins; else insR=true; } }); });
  if(insR) ins=true; /* μέσα σε βραχάκι = σφάλμα GPS, όπως μέσα σε στεριά */
  H.forEach(function(h){ if(ins&&(!isFinite(exit)||(h.sc!=null?h.sc<=exit+0.01:h.s<=exit+W))) return; /* το GPS δείχνει μέσα στη στεριά (προβλήτα, σφάλμα): η ακτή από όπου βγαίνεις δεν είναι εμπόδιο */ if(!best||h.s<best.s) best=h; if(h.isle&&(!isl||h.s<isl.s)) isl=h; if(h.m<=(o.tight||25)){ if(!dir||h.s<dir.s) dir=h; if(h.isle&&(!disl||h.s<disl.s)) disl=h; if(!h.isle&&(!dmain||h.s<dmain.s)) dmain=h; } });
  function out(h){ if(!h) return null; var q=dest(la,lo,o.hd,h.s), p2=dest(q[0],q[1],o.hd+90,h.t); return {d:Math.max(0,h.s),la:p2[0],lo:p2[1],ring:h.ring,isle:h.isle,size:h.sz,m:h.m,side:h.t>0?'R':'L'}; }
  return {st:none?'none':miss?'miss':'ok',hit:out(best),isle:out(isl),dir:out(dir),dirIsle:out(disl),dirMain:out(dmain),ins:ins}; } /* hit = το πιο κοντινό, isle = το πιο κοντινό νησάκι / βράχος (< 400 m)· dir / dirIsle / dirMain (μεγάλη στεριά) = όσα η πορεία κόβει ή περνά ως 25 m (o.tight) δίπλα τους */
/* μόνο το land: βραχάκια τριγύρω δεν είναι λιμάνι (θα σώπαινε η προειδοποίηση). Πόσο κλεισμένο από ακτή είναι το σημείο: από 12 ακτίνες των R m πόσες βρίσκουν ακτή (λιμάνι / μαρίνα ≥ 9) */
function closed(la,lo,R){ var n=0; for(var i=0;i<12;i++){ var S=SC(), a=i*30, e=dest(la,lo,a,R), k=S&&S.tkey(Math.floor(la),Math.floor(lo)), t=k&&S.hasTile(k)&&tile(S,k), f=false; if(!t||!t.hasLand) return 0;
    for(var q=0;q<t.rings.length&&!f;q++){ var b=t.rings[q].b, xy=t.rings[q].xy, m=xy.length>>1; if(b[0]>Math.max(lo,e[1])||b[2]<Math.min(lo,e[1])||b[1]>Math.max(la,e[0])||b[3]<Math.min(la,e[0])) continue;
      for(var u=0,v=m-1;u<m&&!f;v=u++){ var x1=xy[2*v]-lo, y1=xy[2*v+1]-la, x2=xy[2*u]-lo, y2=xy[2*u+1]-la, dx=e[1]-lo, dy=e[0]-la, D=dx*(y2-y1)-dy*(x2-x1); if(!D) continue; var tt=(x1*(y2-y1)-y1*(x2-x1))/D, ss=(x1*dy-y1*dx)/D; if(tt>0&&tt<=1&&ss>=0&&ss<=1) f=true; } }
    if(f) n++; } return n; }
/* προφόρτωση για την πορεία: 2 km γύρω και όλο το μήκος μπροστά */
function pre(la,lo,hd,L){ var S=SC(); if(!S||!S.hasTile) return; corr(S,la,lo,isFinite(hd)?hd:0,L||0,2000).forEach(function(k){ if(S.hasTile(k)&&!tile(S,k)) load(S,k); }); }
function near(la,lo,R){ var S=SC(), k=S&&S.tkey(Math.floor(la),Math.floor(lo)), t=k&&S.hasTile(k)&&tile(S,k); return t&&t.hasLand?scan(t.rings,la,lo,R).d:Infinity; } /* απόσταση από ακτή (όχι από βραχάκι: αλλιώς ένας βράχος θα μετρούσε ως «ακολουθείς την ακτή» και θα κόντευε ο χρόνος) ως R m, αλλιώς Infinity */
B.landNear=near; B.landAhead=ahead; B.landClosed=closed; B.landPre=pre;
B.landPt=ask; B.landPtNow=now; B._landScan=scan; B._landTL=TL;
/* στεριά για κάρτες και σταυρό: η ακριβής ακτή όπου υπάρχει (στεριά = land), αλλιώς η χοντρή μάσκα. edge = βράχια: δεν λέγεται «Στεριά» */
B.landIs=function(la,lo){ var n=now(la,lo); if(n.k==='land') return true; if(n.k==='edge'||n.k==='sea') return false; if(n.cov) ask(la,lo); var ld=null; try{ ld=B.landAt?B.landAt(la,lo):null; }catch(e){} return ld===1||ld===true; };
})();
