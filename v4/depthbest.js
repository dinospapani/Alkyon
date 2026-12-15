/* Alkyon 4 · dls-data Γ 1.14.222 (Dinos 9/12/2026 11:21 «Ναι όπως το προτείνεις» · 11:39 «Κάνε ό,τι νομίζεις είναι σωστό»):
   η καλύτερη πηγή βάθους ανά ζώνη, όπως βγήκε από τον έλεγχο με λέιζερ ICESat-2 ATL24 (claude/alkyon-depth-check-atl24-2026-12-09.md):
     0–10 m  ΤΚΧ + δορυφόρος (SDB μέσα στη ζώνη ανάμεσα στις δύο ισοβαθείς) · 10–260 m ΤΚΧ · αλλιώς EMODnet ·
     όπου δεν υπάρχει ΤΚΧ (βόρεια ακτή): δορυφόρος ως 15 m, μετά EMODnet.
   Πλέγμα ΤΚΧ: τριγωνοποίηση ισοβαθών (layer 53) + ακτογραμμής (51/52) ανά 1/2400° (~46 m) → v4/data/dlsd/*.png (βάθος σε cm = R·256+G).
   ΑΣΦΑΛΕΙΑ: για την προειδοποίηση πορείας και την ασφαλή διαδρομή (g.safe), όπου δύο πηγές διαφωνούν > 2 m σε νερό < 10 m, κρατάμε το ΡΗΧΟΤΕΡΟ
   (και η «στεριά» του EMODnet μετρά ως ρηχότερη) — ποτέ λιγότερη προειδοποίηση λόγω πηγής.
   Χρησιμοποιείται ΜΟΝΟ από: «Βάθη θάλασσας» (γραμμές), «Ρηχά & ξέρες», προειδοποίηση πορείας, ασφαλή διαδρομή, Τομή βυθού.
   ΟΧΙ από Καλύτερα σημεία / Δομή βυθού / Δείκτη (μένουν όπως είναι). ΚΡΥΦΟ: admin + testers μέχρι την άδεια ΤΚΧ. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK;
var LV=[0,5,10,15,20,25,30,35,40,45,50,55,60,80,100,120,140,160,180,200,220,240,260];
var IP=null, SP=null, PP=null, VER='', CELLS={}, FINE=1/2400;
function on(){ return !!(B.dlsNames&&B.dlsNames.ok()); }
function idx(u){ return (B.dlsGet&&/^data\//.test(u)?B.dlsGet(u.slice(5)):fetch(u)).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }); }
/* depth 1.14.266 (Dinos 13/12 15:39 + 15:42, βήματα 4–5 του claude/alkyon-depth-packs-plan-2026-12-13.md):
   πακέτα βάθους για όλο τον κόσμο από το Cloudflare (ΟΧΙ μέσα στην εφαρμογή — ~116 MB): ό,τι υπάρχει το διαβάζουμε από το index.json
   (πλακίδια 0,5°, κελιά δικού μας SDB με RMSE, έλεγχοι με λέιζερ ανά περιοχή) — καμία λίστα χωρών στον κώδικα.
   Σειρά ανά σημείο: δικά σου (Τομή) → ΤΚΧ (Κύπρος, πύλη) → δικός μας δορυφόρος SDB (0–15 m, μικρότερο RMSE κερδίζει) → Copernicus (0–20 m) → EMODnet/GEBCO.
   Σε διαφωνία > 2 m σε νερό < 10 m η «safe» τιμή κρατά το ρηχότερο. */
var BASE=(function(){ try{ var o=localStorage.getItem('alkyon-depth-base'); if(o) return o; }catch(e){} return window.ALKYON_DEPTH_BASE||'https://alkyonfishing.com/depth/'; })();
function any(){ return true; } /* τα πακέτα είναι για όλους· το ΤΚΧ μένει πίσω από την πύλη (on) */
function pIdx(){ if(!PP) PP=idx(BASE+'depthpacks/index.json').then(function(j){ if(!j||!j.tiles){ setTimeout(function(){ PP=null; },60000); return null; } /* review D6: ξαναδοκιμάζει σε 1′ */ VER=encodeURIComponent(j.made||''); /* review D1: έκδοση στα PNG → νέα αρχεία μετά από κάθε ανέβασμα */ var T={}; j.tiles.forEach(function(t){ T[t.id]=t; }); j.T=T; return j; }); return PP; }
function fid(x){ var a=Math.abs(x), i=Math.floor(a+1e-9), d=Math.round((a-i)*10); return (x<0?'m':'p')+('00'+i).slice(-3)+'d'+d; }
function tilesIn(P,b){ if(!P) return []; var st=P.tile_deg||0.5, out=[]; for(var s=Math.floor(b.s/st)*st;s<b.n;s+=st) for(var w=Math.floor(b.w/st)*st;w<b.e;w+=st){ var t=P.T['t'+fid(s)+'_'+fid(w)]; if(t) out.push(t); } return out; }
var BANDS=[[0,2],[2,5],[5,10],[10,20],[20,40]];
/* ± για Copernicus από τον έλεγχο με λέιζερ της περιοχής (αν υπάρχει), αλλιώς από τον μέσο όρο όλων των ελέγχων */
function copErr(P,region,z){ var C=P&&P.checks_vs_laser||{}, bi=0; for(var i=0;i<BANDS.length;i++) if(z>=BANDS[i][0]&&z<BANDS[i][1]){ bi=i; break; } if(z>=40) bi=4;
  var k=BANDS[bi][0]+'-'+BANDS[bi][1], r=C[region]&&C[region].copernicus&&C[region].copernicus[k]&&C[region].copernicus[k].rmse;
  if(r) return r; var n=0, s=0; Object.keys(C).forEach(function(g){ var q=C[g].copernicus&&C[g].copernicus[k]; if(q&&q.rmse){ n++; s+=q.rmse; } }); return n?s/n:3; }
/* πλακίδιο Copernicus: PNG L 8-bit, βάθος σε dm 1–254 · 255 = βαθύτερο από 25,4 m · 0 = χωρίς τιμή/στεριά */
function copImg(t){ return img(BASE+t.cop.file+'?v='+VER,function(r){ return r; }).then(function(m){ t.cm=m; return t; }); }
function copAt(ts,la,lo){ for(var i=0;i<ts.length;i++){ var t=ts[i], c=t.cop, m=t.cm; if(!c||!m) continue; var x=Math.floor((lo-c.w)/c.stx), y=Math.floor((c.n-la)/c.sty); if(x<0||y<0||x>=m.W||y>=m.H) continue;
    var v=m.v[y*m.W+x]; if(!(v===v)||v===0) return NaN; if(v>=255) return 99; return v/10; } return NaN; }
function packCells(ts,b){ var out=[]; ts.forEach(function(t){ (t.sdb||[]).forEach(function(c){ if(hit(c,b)&&!out.some(function(o){ return o.id===c.id; })) out.push(c); }); }); return out.sort(function(a,c){ return (a.rmse||9)-(c.rmse||9); }); }
function sdbImg(c){ return img(BASE+c.file+'?v='+VER,function(r){ return r/10; }).then(function(m){ c.m=m; return c; }); }
function dIdx(){ if(!IP) IP=idx('data/dlsd/index.json'); return IP; }
function sIdx(){ if(!SP) SP=idx('../sdb/cy/index.json'); return SP; }
function img(url,dec){ if(CELLS[url]) return CELLS[url];
  CELLS[url]=new Promise(function(res){ var im=new Image(); im.onload=function(){ try{ var c=document.createElement('canvas'); c.width=im.width; c.height=im.height; var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0);
      var d=x.getImageData(0,0,im.width,im.height).data, n=im.width*im.height, out=new Float32Array(n); for(var i=0;i<n;i++){ var o=i*4; out[i]=d[o+3]>0?dec(d[o],d[o+1]):NaN; } res({W:im.width,H:im.height,v:out}); }catch(e){ res(null); } };
    im.onerror=function(){ res(null); }; if(/^https?:/.test(url)) im.crossOrigin='anonymous'; /* depth 1.14.266: πακέτα από άλλο origin → CORS */ if(B.dlsImg&&/^data\//.test(url)) B.dlsImg(url.slice(5)).then(function(u){ if(u){ var fr=function(){ try{ URL.revokeObjectURL(u); }catch(x){} }; im.addEventListener('load',fr); im.addEventListener('error',fr); im.src=u; } else res(null); }); else im.src=url; }); /* cyz-p2 Z5: το blob URL ελευθερώνεται μετά τη φόρτωση */ /* cyzones: και από ιδιωτικό χώρο */
  return CELLS[url]; }
function hit(c,b){ var s=c.n-c.px[1]*c.st, e=c.w+c.px[0]*c.st; return !(s>b.n||c.n<b.s||c.w>b.e||e<b.w); }
/* section-land 1.14.223 (Dinos 9/12 13:56): ΑΦΑΙΡΕΘΗΚΕ η «ρηχότερη γειτονική τιμή» του 1.14.222 — γέμιζε τα νησάκια με νερό.
   Επιστρέφει: βάθος (> 0) · -1 = μέσα σε κελί αλλά χωρίς τιμή (στεριά ή έξω από τη ζώνη του ΤΚΧ) · NaN = κανένα κελί. */
function sample(L,la,lo){ var r=NaN;
  for(var i=0;i<L.length;i++){ var c=L[i], m=c.m; if(!m) continue; var x=Math.floor((lo-c.w)/c.st), y=Math.floor((c.n-la)/c.st); if(x<0||y<0||x>=m.W||y>=m.H) continue;
    var v=m.v[y*m.W+x]; if(v===v&&v>0) return v; r=-1; }
  return r; }
function band(t){ for(var i=0;i<LV.length-1;i++) if(t>=LV[i]&&t<LV[i+1]) return [LV[i],LV[i+1]]; return [t,t]; }
/* g: πλέγμα EMODnet/GEBCO (θάλασσα θετική). Επιστρέφει νέο πλέγμα με data = καλύτερο βάθος, safe = συντηρητικό, emod = αρχικό,
   err = ± m ανά κελί, src = 0 EMODnet/GEBCO · 1 ΤΚΧ · 2 δορυφόρος SDB · 3 Copernicus. */
function load(b){ var D=on();
  return Promise.all([D?dIdx():Promise.resolve(null),sIdx(),pIdx()]).then(function(a){ var DI=a[0], SI=a[1], P=a[2];
    var dc=(DI&&DI.cells||[]).filter(function(c){ return hit(c,b); }), ts=tilesIn(P,b), pc=packCells(ts,b),
      sc=(SI&&SI.cells||[]).filter(function(c){ return hit(c,b); }); pc=pc.filter(function(o){ return !sc.some(function(c){ return c.id===o.id; }); }); /* τα κελιά Κύπρου που υπάρχουν ήδη στην εφαρμογή (../sdb/cy) από εκεί — χωρίς δεύτερο κατέβασμα */
    var cps=ts.filter(function(t){ return t.cop&&t.cop.file; });
    return Promise.all(dc.map(function(c){ return img('data/dlsd/'+c.id+'.png',function(r,gg){ return (r*256+gg)/100; }).then(function(m){ c.m=m; return c; }); })
      .concat(sc.map(function(c){ return img('../sdb/cy/'+c.id+'.png',function(r){ return r/10; }).then(function(m){ c.m=m; return c; }); }))
      .concat(pc.map(sdbImg)).concat(cps.map(copImg))).then(function(){
        var S=sc.concat(pc).filter(function(c){ return c.m; }).sort(function(x,y){ return (x.rmse||9)-(y.rmse||9); });
        return {dc:dc.filter(function(c){ return c.m; }),S:S,cp:cps.filter(function(t){ return t.cm; }),P:P}; }); }); }
/* ένα σημείο: {v,src,err} ή null. e = EMODnet/GEBCO στο σημείο (για το safe και τη στεριά του ΤΚΧ) */
function pick(L,la,lo,e){ var t=L.dc.length?sample(L.dc,la,lo):NaN, s=NaN, sr=0;
  for(var i=0;i<L.S.length;i++){ var c=L.S[i], m=c.m, x=Math.floor((lo-c.w)/c.st), y=Math.floor((c.n-la)/c.st); if(x<0||y<0||x>=m.W||y>=m.H) continue; var q=m.v[y*m.W+x]; if(q===q&&q>0){ s=q; sr=c.rmse||1.5; break; } }
  if(t>0){ if(t<=10&&s===s&&s<=15){ var bb=band(t); return {v:Math.min(bb[1],Math.max(bb[0],s)),src:1,err:Math.max(0.5,sr),sdb:1}; } return {v:t,src:1,err:Math.max(0.8,t*0.1)}; }
  if(s===s&&s<=15) return {v:s,src:2,err:Math.max(0.5,sr)};
  if(t===-1&&e!=null&&e<20) return {v:0,src:1,err:0,land:1}; /* review D4: ο κανόνας «στεριά» του ΤΚΧ πριν από το Copernicus (όχι γέμισμα νησίδων) */
  var cv=L.cp.length?copAt(L.cp,la,lo):NaN; if(cv===cv&&cv<=20){ var tt=null; for(var k=0;k<L.cp.length;k++){ var T0=L.cp[k]; if(la>=T0.s&&la<T0.n&&lo>=T0.w&&lo<T0.e){ tt=T0; break; } } return {v:cv,src:3,err:copErr(L.P,tt&&tt.region,cv)}; }
  return null; }
function improve(b,g,keep){ if(!g) return Promise.resolve(g);
  return load(b).then(function(L){
    if(!L.dc.length&&!L.S.length&&!L.cp.length) return g;
    var dc=L.dc, ax=Math.abs(g.dx), ay=Math.abs(g.dy), fine=dc.length||L.S.length, /* review D2: το Copernicus (100 m) δεν χρειάζεται λεπτότερο πλέγμα */ r=fine&&!keep?Math.max(Math.min(ax,FINE),ax/3):ax, /* λεπτότερο ως 3× · η διαδρομή κρατά την ανάλυσή της */ W=Math.max(1,Math.round(g.w*ax/r)), H=Math.max(1,Math.round(g.h*ay/r));
    var X0=g.x0, Y0=g.y0, dx=g.dx>0?ax*g.w/W:-ax*g.w/W, dy=g.dy>0?ay*g.h/H:-ay*g.h/H, N=W*H, data=new Float32Array(N), safe=new Float32Array(N), em=new Float32Array(N), err=new Float32Array(N), src=new Uint8Array(N), land=new Uint8Array(N), nd=0, ns=0, nc=0, nl=0;
    for(var j=0;j<H;j++){ var la=Y0+(j+.5)*dy; for(var i=0;i<W;i++){ var lo=X0+(i+.5)*dx, k=j*W+i;
      var gi=Math.min(g.w-1,Math.max(0,Math.floor((lo-g.x0)/g.dx))), gj=Math.min(g.h-1,Math.max(0,Math.floor((la-g.y0)/g.dy))), e=g.data[gj*g.w+gi];
      if(g.nodata!=null&&e===g.nodata) e=NaN; if(!(e===e)||Math.abs(e)>15000) e=0;
      var q=pick(L,la,lo,e), v=e;
      if(q){ v=q.v; src[k]=q.src; err[k]=q.err; if(q.land){ land[k]=1; nl++; } else if(q.src===1){ nd++; if(q.sdb) ns++; } else if(q.src===2) ns++; else nc++; }
      data[k]=v; em[k]=e;
      safe[k]=((v<10||e<10)&&Math.abs(v-e)>2)?Math.min(v,e):v; } }
    return {w:W,h:H,data:data,safe:safe,emod:em,err:err,src:src,land:nl?land:null,x0:X0,y0:Y0,dx:dx,dy:dy,res:r,nodata:null,dls:nd>0,sdb:ns>0,cop:nc>0,blank:!!g.blank}; }).catch(function(){ return g; }); }
/* χωρίς EMODnet (εκτός Ευρώπης ή χωρίς απάντηση): κενό πλέγμα για να μπουν μόνο τα πακέτα· null αν δεν υπάρχει πακέτο εκεί */
function packGrid(b){ var r=1/960, W=Math.max(1,Math.ceil((b.e-b.w)/r)), H=Math.max(1,Math.ceil((b.n-b.s)/r)), g={w:W,h:H,data:new Float32Array(W*H),x0:b.w,y0:b.n,dx:r,dy:-r,res:r,nodata:null,blank:true};
  return improve(b,g).then(function(g2){ return g2&&(g2.cop||g2.sdb||g2.dls)?g2:null; }); }
/* κάρτα σημείου: {v, src:'dls'|'dls+sdb'|'sdb'|'cop', err} ή null (τότε EMODnet/GEBCO) */
function at(la,lo){ var b={s:la-1e-4,n:la+1e-4,w:lo-1e-4,e:lo+1e-4};
  return load(b).then(function(L){ var q=pick(L,la,lo,null); if(!q||q.land) return null;
    return {v:Math.round(q.v*10)/10,src:q.src===1?(q.sdb?'dls+sdb':'dls'):q.src===2?'sdb':'cop',err:Math.round(q.err*10)/10}; }).catch(function(){ return null; }); }
/* «Θα βγω» / χάρτης εκτός σύνδεσης: κατεβάζει τα πακέτα της περιοχής (ο service worker τα κρατά στο alkyon-depth) → πλήθος αρχείων */
function offline(b){ return pIdx().then(function(P){ var ts=tilesIn(P,b), U=[]; ts.forEach(function(t){ if(t.cop&&t.cop.file) U.push(BASE+t.cop.file+'?v='+VER); (t.sdb||[]).forEach(function(c){ var u=BASE+c.file+'?v='+VER; if(hit(c,b)&&U.indexOf(u)<0) U.push(u); }); });
    return Promise.all(U.map(function(u){ return fetch(u,{mode:'cors',credentials:'omit'}).then(function(r){ return r.ok?1:0; },function(){ return 0; }); })).then(function(a){ return a.reduce(function(x,y){ return x+y; },0); }); }).catch(function(){ return 0; }); }
/* πηγές για τη γραμμή «Πηγή βάθους» (από το index.json) */
function credits(){ return pIdx().then(function(P){ var S=P&&P.sources||{}; return Object.keys(S).map(function(k){ return S[k].attribution; }).filter(Boolean); }); }
B.depthBest={on:on,any:any,improve:improve,packGrid:packGrid,at:at,credits:credits,offline:offline,base:function(){ return BASE; },_band:band,_fid:fid};
})();
