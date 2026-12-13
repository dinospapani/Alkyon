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
var IP=null, SP=null, CELLS={}, FINE=1/2400;
function on(){ return !!(B.dlsNames&&B.dlsNames.ok()); }
function idx(u){ return (B.dlsGet&&/^data\//.test(u)?B.dlsGet(u.slice(5)):fetch(u)).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }); }
function dIdx(){ if(!IP) IP=idx('data/dlsd/index.json'); return IP; }
function sIdx(){ if(!SP) SP=idx('../sdb/cy/index.json'); return SP; }
function img(url,dec){ if(CELLS[url]) return CELLS[url];
  CELLS[url]=new Promise(function(res){ var im=new Image(); im.onload=function(){ try{ var c=document.createElement('canvas'); c.width=im.width; c.height=im.height; var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0);
      var d=x.getImageData(0,0,im.width,im.height).data, n=im.width*im.height, out=new Float32Array(n); for(var i=0;i<n;i++){ var o=i*4; out[i]=d[o+3]>0?dec(d[o],d[o+1]):NaN; } res({W:im.width,H:im.height,v:out}); }catch(e){ res(null); } };
    im.onerror=function(){ res(null); }; if(B.dlsImg&&/^data\//.test(url)) B.dlsImg(url.slice(5)).then(function(u){ if(u) im.src=u; else res(null); }); else im.src=url; }); /* cyzones: και από ιδιωτικό χώρο */
  return CELLS[url]; }
function hit(c,b){ var s=c.n-c.px[1]*c.st, e=c.w+c.px[0]*c.st; return !(s>b.n||c.n<b.s||c.w>b.e||e<b.w); }
/* section-land 1.14.223 (Dinos 9/12 13:56): ΑΦΑΙΡΕΘΗΚΕ η «ρηχότερη γειτονική τιμή» του 1.14.222 — γέμιζε τα νησάκια με νερό.
   Επιστρέφει: βάθος (> 0) · -1 = μέσα σε κελί αλλά χωρίς τιμή (στεριά ή έξω από τη ζώνη του ΤΚΧ) · NaN = κανένα κελί. */
function sample(L,la,lo){ var r=NaN;
  for(var i=0;i<L.length;i++){ var c=L[i], m=c.m; if(!m) continue; var x=Math.floor((lo-c.w)/c.st), y=Math.floor((c.n-la)/c.st); if(x<0||y<0||x>=m.W||y>=m.H) continue;
    var v=m.v[y*m.W+x]; if(v===v&&v>0) return v; r=-1; }
  return r; }
function band(t){ for(var i=0;i<LV.length-1;i++) if(t>=LV[i]&&t<LV[i+1]) return [LV[i],LV[i+1]]; return [t,t]; }
/* g: πλέγμα EMODnet (θάλασσα θετική). Επιστρέφει νέο πλέγμα (λεπτότερο όπου υπάρχει ΤΚΧ) με data = καλύτερο βάθος, safe = συντηρητικό, emod = EMODnet. */
function improve(b,g,keep){ if(!on()||!g) return Promise.resolve(g);
  return Promise.all([dIdx(),sIdx()]).then(function(a){ var DI=a[0], SI=a[1];
    var dc=(DI&&DI.cells||[]).filter(function(c){ return hit(c,b); }), sc=(SI&&SI.cells||[]).filter(function(c){ return hit(c,b); });
    if(!dc.length&&!sc.length) return g;
    return Promise.all(dc.map(function(c){ return img('data/dlsd/'+c.id+'.png',function(r,gg){ return (r*256+gg)/100; }).then(function(m){ c.m=m; return c; }); })
      .concat(sc.map(function(c){ return img('../sdb/cy/'+c.id+'.png',function(r){ return r/10; }).then(function(m){ c.m=m; return c; }); }))).then(function(){
      var X0=g.x0, Y0=g.y0, ax=Math.abs(g.dx), ay=Math.abs(g.dy), r=dc.length&&!keep?Math.max(Math.min(ax,FINE),ax/3):ax, /* λεπτότερο ως 3× (όχι βαρύ σε μεγάλη περιοχή)· η διαδρομή κρατά την ανάλυσή της */ W=Math.max(1,Math.round(g.w*ax/r)), H=Math.max(1,Math.round(g.h*ay/r));
      var dx=g.dx>0?ax*g.w/W:-ax*g.w/W, dy=g.dy>0?ay*g.h/H:-ay*g.h/H, N=W*H, data=new Float32Array(N), safe=new Float32Array(N), em=new Float32Array(N), land=new Uint8Array(N), nd=0, ns=0, nl=0;
      for(var j=0;j<H;j++){ var la=Y0+(j+.5)*dy; for(var i=0;i<W;i++){ var lo=X0+(i+.5)*dx, k=j*W+i;
        var gi=Math.min(g.w-1,Math.max(0,Math.floor((lo-g.x0)/g.dx))), gj=Math.min(g.h-1,Math.max(0,Math.floor((la-g.y0)/g.dy))), e=g.data[gj*g.w+gi];
        if(g.nodata!=null&&e===g.nodata) e=NaN; if(!(e===e)||Math.abs(e)>15000) e=0;
        var t=dc.length?sample(dc,la,lo):NaN, s=sc.length?sample(sc,la,lo):NaN, v=e, ld=0; if(!(s>0)) s=NaN;
        if(t>0){ v=t; nd++; if(t<=10&&s===s){ var bb=band(t); v=Math.min(bb[1],Math.max(bb[0],s)); ns++; } }
        else if(s===s&&s<=15){ v=s; ns++; }
        else if(t===-1&&e<20){ v=0; ld=1; nl++; } /* κενό ΤΚΧ κοντά στην ακτή (EMODnet < 20 m) = στεριά· πιο έξω = εκτός ζώνης ΤΚΧ → EMODnet */
        data[k]=v; em[k]=e; land[k]=ld;
        /* συντηρητικό: διαφωνία > 2 m σε νερό < 10 m → το ρηχότερο (η στεριά του EMODnet = 0 m) */
        safe[k]=((v<10||e<10)&&Math.abs(v-e)>2)?Math.min(v,e):v; } }
      return {w:W,h:H,data:data,safe:safe,emod:em,land:nl?land:null,x0:X0,y0:Y0,dx:dx,dy:dy,res:r,nodata:null,dls:nd>0,sdb:ns>0}; });
  }).catch(function(){ return g; }); }
/* fix4-1209 (κάρτα σημείου, πρόταση 14:16 «Οκ» 17:43): βάθος ενός σημείου με τον ίδιο κανόνα με την Τομή/Βάθη.
   ΤΚΧ μόνο όταν περνά η πύλη (admin + testers)· ο δορυφόρος (SDB, ως 15 m) για όλους, όπως στην Τομή. → {v, src:'dls'|'dls+sdb'|'sdb'} ή null (τότε EMODnet). */
function at(la,lo){ var b={s:la-1e-4,n:la+1e-4,w:lo-1e-4,e:lo+1e-4};
  return Promise.all([on()?dIdx():Promise.resolve(null),sIdx()]).then(function(a){ var dc=(a[0]&&a[0].cells||[]).filter(function(c){ return hit(c,b); }), sc=(a[1]&&a[1].cells||[]).filter(function(c){ return hit(c,b); });
    if(!dc.length&&!sc.length) return null;
    return Promise.all(dc.map(function(c){ return img('data/dlsd/'+c.id+'.png',function(r,gg){ return (r*256+gg)/100; }).then(function(m){ c.m=m; return c; }); })
      .concat(sc.map(function(c){ return img('../sdb/cy/'+c.id+'.png',function(r){ return r/10; }).then(function(m){ c.m=m; return c; }); }))).then(function(){
      var t=dc.length?sample(dc,la,lo):NaN, s=sc.length?sample(sc,la,lo):NaN; if(!(s>0)) s=NaN;
      if(t>0){ if(t<=10&&s===s){ var bb=band(t); return {v:Math.round(Math.min(bb[1],Math.max(bb[0],s))*10)/10,src:'dls+sdb'}; } return {v:Math.round(t*10)/10,src:'dls'}; }
      if(s===s&&s<=15) return {v:Math.round(s*10)/10,src:'sdb'};
      return null; }); }).catch(function(){ return null; }); }
B.depthBest={on:on,improve:improve,at:at,_band:band};
})();
