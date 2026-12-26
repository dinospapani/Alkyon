/* Alkyon 4 · m-depth-land (Dinos 26/12/2026 00:02 «Ναι»): ΕΝΑΣ κοινός έλεγχος «στεριά ή θάλασσα» πριν γραφτεί βάθος.
   Αφορμή: σταυρός πάνω στο νησάκι του Αγίου Γεωργίου (Πέγεια) → «βάθος ≈ 0,9 m». Η χοντρή μάσκα (~250 m) δεν το ξέρει.
   Πηγή: η ακριβής ακτογραμμή cx_* (OSM, Κύπρος / Ελλάδα)· δική μας μνήμη πλακιδίων, από το AlkyonSeaCore μόνο η αποκωδικοποίηση.
     land    = μέσα σε πολύγωνο, πάνω από 20 m από την ακτή
     edge    = μέσα σε πολύγωνο, ως 20 m από την ακτή (βράχια, κύμα, μαρίνες: άγνωστο βάθος)
     sea     = νερό (near:true ως 20 m από την ακτή)
     unknown = δεν ξέρουμε (cov:true = υπάρχει ακριβής ακτή για εδώ αλλά δεν έχει φορτώσει)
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
  o.p=fetch(url(k)).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var t=S.decodeTile(j); if(!t) throw 0; o.t={hasLand:t.hasLand,rings:t.rings}; }).catch(function(){ o.bad=Date.now(); }); return o.p; }
/* πλακίδια που αφορούν το σημείο: το δικό του και όσα ακουμπούν στα 20 m */
function keys(S,la,lo){ var o={}, y=EDGE/111320, x=y/Math.max(0.2,Math.cos(la*Math.PI/180)); [[0,0],[y,0],[-y,0],[0,x],[0,-x]].forEach(function(q){ o[S.tkey(Math.floor(la+q[0]),Math.floor(lo+q[1]))]=1; }); return Object.keys(o); }
/* σύγχρονα, από ό,τι έχει ήδη φορτωθεί */
function now(la,lo){ var S=SC(); la=+la; lo=+lo; if(!S||!S.hasTile||!isFinite(la)||!isFinite(lo)) return {k:'unknown',near:false,cov:false};
  var own=S.tkey(Math.floor(la),Math.floor(lo)); if(!S.hasTile(own)) return {k:'unknown',near:false,cov:false};
  var t=tile(S,own); if(!t||!t.hasLand) return {k:'unknown',near:false,cov:true};
  var r=scan(t.rings,la,lo,EDGE), d=r.d; keys(S,la,lo).forEach(function(k){ var o=k!==own&&tile(S,k); if(o&&o.hasLand){ var z=scan(o.rings,la,lo,EDGE).d; if(z<d) d=z; } });
  return r.ins?{k:d<=EDGE?'edge':'land',near:d<=EDGE,cov:true}:{k:'sea',near:d<=EDGE,cov:true}; }
/* ήρθε πλακίδιο ακτής που έλειπε → ό,τι φαίνεται ξαναελέγχεται (σταυρός, κάρτα πατήματος: alkyon-landpt · κάρτες: alkyon-seareg, το ακούν ήδη) */
var pT=0; function ping(){ if(pT) return; pT=setTimeout(function(){ pT=0; ['alkyon-landpt','alkyon-seareg'].forEach(function(n){ try{ window.dispatchEvent(new Event(n)); }catch(e){} }); },30); }
/* με φόρτωση· ως ms (3 s), μετά απαντά unknown και η φόρτωση συνεχίζει */
function ask(la,lo,ms){ var n=now(la,lo), S=SC(); if(!n.cov) return Promise.resolve(n); var need=keys(S,la,lo).filter(function(k){ return S.hasTile(k)&&!tile(S,k); }); if(!need.length) return Promise.resolve(n);
  var P=Promise.all(need.map(function(k){ return load(S,k); })).then(function(){ var r=now(la,lo); if(r.k!==n.k||r.near!==n.near) ping(); return r; },function(){ return n; });
  return Promise.race([P,new Promise(function(res){ setTimeout(function(){ res(n); },ms||WAIT); })]); }
B.landPt=ask; B.landPtNow=now; B._landScan=scan; B._landTL=TL;
/* στεριά για κάρτες και σταυρό: η ακριβής ακτή όπου υπάρχει (στεριά = land), αλλιώς η χοντρή μάσκα. edge = βράχια: δεν λέγεται «Στεριά» */
B.landIs=function(la,lo){ var n=now(la,lo); if(n.k==='land') return true; if(n.k==='edge'||n.k==='sea') return false; if(n.cov) ask(la,lo); var ld=null; try{ ld=B.landAt?B.landAt(la,lo):null; }catch(e){} return ld===1||ld===true; };
})();
