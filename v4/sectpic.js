/* Alkyon · Τομή βυθού v3 · sectpic (m-sect-look, 25/12/2026, Dinos 10:50 «Κάν' το όπως είπες»): ο ΖΩΓΡΑΦΟΣ της Τομής στην εμφάνιση του mockup v21 (οθόνες 2–3, 13).
   Χάρτης-λωρίδα από πάνω και τομή από το πλάι σε ΕΝΑΝ καμβά με κοινό οριζόντιο άξονα. Δεν ξέρει GPS, ντριφτ, DOM ή δίκτυο: παίρνει ένα έτοιμο μοντέλο και το ζωγραφίζει, ώστε
   Ντριφτ, Άγκυρα, Ρίψη και Πέρασμα να δείχνουν το ίδιο (brief v3, P0-1: μία πηγή υπολογισμών). Γυρίζει τι ζωγράφισε, για τα tests.
   Κανόνες: φωτογραφική υφή βυθού ΜΟΝΟ όπου ο χάρτης βυθού λέει τι έχει (άμμος, ποσειδωνία, βράχια)· αλλιώς ουδέτερο γκρι και «άγνωστος τύπος βυθού». Κενό του χάρτη βάθους = κενό στην
   εικόνα, ποτέ παρεμβολή. Σκιά γύρω από τον βυθό = αβεβαιότητα του βάθους. Μόνιμη γραμμή «όχι για ναυσιπλοΐα».
   m: {sun, T, strip:{nx,ny,v:[z | −1 στεριά | null],x0,x1,y1 (m),turn (μοίρες: βορράς ως προς το πάνω)}, boatX (m), dir (μοίρες ως προς τον άξονα x, + δεξιόστροφα) ή null, cone, path:[{x,y}],
       marks:[{x,y,d,z}], zone:{lo,hi}|null, sec:{P:[{d,z,err,k}], d0,d1, under:{z,txt,own}, kn, inM, lab, from, to, bed}|null, dim:{t1,t2}|null, safe} */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), X=factory(root); if(node) module.exports=X; else { root.AKSectPic=X; if(root.AK) root.AK.sectPic=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
var FONT="'Commissioner',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif", IMG={}, AX=36, SRC={sea:'img/sect/sea.webp',sand:'img/sect/sand.webp',posi:'img/sect/posidonia.webp',reef:'img/sect/reef.webp'};
var C={dark:{bg:'#06171F',sky0:'#0A2029',sky1:'#0E2A36',ink:'#FFFFFF',ink2:'#A9C0C8',pill:'#06171F',pillInk:'#FFFFFF',line:'#FFFFFF',bed0:'#59646A',bed1:'#333D43',shal:[52,132,158],deep:[8,38,66],land:'#4A4F58',water0:'#14708F',water1:'#082A5C',tint:'rgba(214,230,235,.34)'},
       sun:{bg:'#FFFFFF',sky0:'#E4F3FA',sky1:'#FFFFFF',ink:'#000000',ink2:'#1A1A1A',pill:'#FFFFFF',pillInk:'#000000',line:'#000000',bed0:'#9AA3AC',bed1:'#C3CAD1',shal:[214,238,247],deep:[84,160,190],land:'#8C8C8C',water0:'#F4FBFE',water1:'#D7EDF6',tint:'rgba(0,0,0,.26)'}};
function loadImgs(done){ if(!root.Image) return; Object.keys(SRC).forEach(function(k){ if(IMG[k]) return; var im=new root.Image(); IMG[k]={im:im,ok:false}; im.onload=function(){ IMG[k].ok=true; if(done) done(k); }; im.onerror=function(){ setTimeout(function(){ delete IMG[k]; },30000); }; im.src=SRC[k]; }); }
function ok(k){ return IMG[k]&&IMG[k].ok?IMG[k].im:null; }
/* βήμα για άξονα: το μικρότερο «στρογγυλό» που αφήνει τουλάχιστον minPx ανάμεσα στις ετικέτες */
function step(perPx,minPx,list){ for(var i=0;i<list.length;i++) if(list[i]/perPx>=minPx) return list[i]; return list[list.length-1]; }
/* διγραμμική τιμή του πλέγματος της λωρίδας στη θέση (fx, fy) 0..1· κενό ή στεριά ανάμεσα στα τέσσερα → η τιμή του πλησιέστερου */
function bil(S,fx,fy){ var x=fx*S.nx-0.5, y=fy*S.ny-0.5, i=Math.max(0,Math.min(S.nx-2,Math.floor(x))), j=Math.max(0,Math.min(S.ny-2,Math.floor(y))), u=Math.max(0,Math.min(1,x-i)), w=Math.max(0,Math.min(1,y-j)), a=S.v[j*S.nx+i], b=S.v[j*S.nx+i+1], c=S.v[(j+1)*S.nx+i], d=S.v[(j+1)*S.nx+i+1];
  if(a==null||b==null||c==null||d==null||a<0||b<0||c<0||d<0) return w<0.5?(u<0.5?a:b):(u<0.5?c:d); return (a*(1-u)+b*u)*(1-w)+(c*(1-u)+d*u)*w; }
function stripImg(S,zone,Q,sun,w,h){ var cv=document.createElement('canvas'); cv.width=w; cv.height=h; var x=cv.getContext('2d'), im=x.createImageData(w,h), D=im.data, V=new Float32Array(w*h), i, j, lo=Infinity, hi=0, n=0, nz=0, v, q, p, k;
  for(j=0;j<h;j++) for(i=0;i<w;i++){ v=bil(S,(i+0.5)/w,(j+0.5)/h); V[j*w+i]=v==null?NaN:v; if(v>0){ n++; if(v<lo) lo=v; if(v>hi) hi=v; } }
  var inz=function(t){ return zone&&t>0&&t>=zone.lo&&t<=zone.hi; }, sp=Math.max(8,hi-lo);
  for(j=0;j<h;j++) for(i=0;i<w;i++){ q=(j*w+i)*4; v=V[j*w+i]; if(!(v===v)){ var hz=((i+j)%8)<1; D[q]=D[q+1]=D[q+2]=sun?170:120; D[q+3]=hz?120:0; continue; }
    if(v<0){ p=Q.land; D[q]=parseInt(p.slice(1,3),16); D[q+1]=parseInt(p.slice(3,5),16); D[q+2]=parseInt(p.slice(5,7),16); D[q+3]=255; continue; }
    k=Math.floor(Math.min(0.999,(v-lo)/sp)*10)/9.9; for(var c=0;c<3;c++) D[q+c]=Q.shal[c]+(Q.deep[c]-Q.shal[c])*k; D[q+3]=255;
    if(zone){ var z0=inz(v), r=i+1<w?V[j*w+i+1]:v, b=j+1<h?V[(j+1)*w+i]:v, r2=i+2<w?V[j*w+i+2]:r, b2=j+2<h?V[(j+2)*w+i]:b, l1=i?V[j*w+i-1]:v, t1=j?V[(j-1)*w+i]:v; if(z0){ nz++; for(c=0;c<3;c++) D[q+c]=sun?D[q+c]*0.72:D[q+c]*0.66+0.34*225; } if((r>0&&inz(r)!==z0)||(b>0&&inz(b)!==z0)) for(c=0;c<3;c++) D[q+c]=sun?0:255; else if((r2>0&&inz(r2)!==z0)||(b2>0&&inz(b2)!==z0)||(l1>0&&inz(l1)!==z0)||(t1>0&&inz(t1)!==z0)) for(c=0;c<3;c++) D[q+c]=sun?255:14; } }   /* γραμμή με αντίθετο περίγραμμα: φαίνεται και πάνω στα ανοιχτά νερά */
  x.putImageData(im,0,0); return {cv:cv,lo:n?lo:null,hi:n?hi:null,n:n,nz:nz}; }
function draw(c,W,H,m){ var sun=!!m.sun, Q=C[sun?'sun':'dark'], T=m.T||function(a){ return a; }, out={strip:null,sec:null,dim:!!m.dim}, pw=W-AX, sh=Math.round(Math.max(76,Math.min(128,H*0.33))), i;
  function f(px,w){ c.font=(w||700)+' '+px+'px '+FONT; }
  function halo(t,x,y,al){ c.textAlign=al||'left'; c.lineJoin='round'; c.lineWidth=3.5; c.strokeStyle=sun?'#fff':'rgba(4,16,24,.85)'; c.strokeText(t,x,y); c.fillStyle=Q.ink; c.fillText(t,x,y); }
  function pill(t,x,y,al){ f(13); var w=c.measureText(t).width+20, h=24, x0=al==='right'?x-w:al==='center'?x-w/2:x; x0=Math.max(4,Math.min(pw-w-4,x0)); c.beginPath(); if(c.roundRect) c.roundRect(x0,y-h/2,w,h,12); else c.rect(x0,y-h/2,w,h); c.fillStyle=Q.pill; c.fill(); c.strokeStyle=Q.line; c.lineWidth=1.5; c.stroke(); c.fillStyle=Q.pillInk; c.textAlign='left'; c.textBaseline='middle'; c.fillText(t,x0+10,y+0.5); c.textBaseline='alphabetic'; return {x0:x0,x1:x0+w,y:y}; }
  function ring(x,y,r){ c.beginPath(); c.arc(x,y,r,0,7); c.fillStyle=sun?'#fff':'#06171F'; c.fill(); c.lineWidth=3.5; c.strokeStyle=Q.line; c.stroke(); c.beginPath(); c.arc(x,y,r*0.33,0,7); c.fillStyle=Q.line; c.fill(); }
  function dot(x,y){ c.beginPath(); c.arc(x,y,5.5,0,7); c.fillStyle=sun?'#000':'#fff'; c.fill(); c.lineWidth=2; c.strokeStyle=sun?'#fff':'#06171F'; c.stroke(); }
  var out0=null; function plus(x,y){ [[7,sun?'#fff':'#06171F'],[3.5,Q.line]].forEach(function(s){ c.lineWidth=s[0]; c.strokeStyle=s[1]; c.lineCap='round'; c.beginPath(); c.moveTo(x-8,y); c.lineTo(x+8,y); c.moveTo(x,y-8); c.lineTo(x,y+8); c.stroke(); }); c.lineCap='butt'; }
  function dia(x,y,r){ c.beginPath(); c.moveTo(x,y-r); c.lineTo(x+r,y); c.lineTo(x,y+r); c.lineTo(x-r,y); c.closePath(); c.fillStyle=sun?'#fff':'#06171F'; c.fill(); c.lineWidth=2; c.strokeStyle=Q.line; c.stroke(); }
  c.textBaseline='alphabetic'; c.fillStyle=Q.bg; c.fillRect(0,0,W,H);

  /* ---- 1. χάρτης από πάνω ---- */
  var S=m.strip; if(S){ var sx=pw/(S.vx1-S.vx0), SX=function(x){ return (x-S.vx0)*sx; }, SY=function(y){ return sh/2-(y-S.yc)*sx; }, iw=Math.round((S.x1-S.x0)*sx), ih=Math.round(2*S.hM*sx), key=[S.key,m.zone?m.zone.lo+'-'+m.zone.hi:'',sun,pw,sh].join('|'); if(!draw._k||draw._k!==key){ draw._k=key; draw._i=stripImg(S,m.zone,Q,sun,iw,ih); } var I=draw._i;
    c.save(); c.beginPath(); c.rect(0,0,pw,sh); c.clip(); c.fillStyle=sun?'#F0F0F0':'#0D2A36'; c.fillRect(0,0,pw,sh); c.imageSmoothingEnabled=true; c.drawImage(I.cv,SX(S.x0+S.ax),SY(S.yc+S.hM+S.ay),iw,ih);
    var bx=SX(m.boatX||0), by=SY(0); if(m.path&&m.path.length>1){ c.setLineDash([1,6]); c.lineCap='round'; c.lineWidth=3.5; c.strokeStyle=Q.line; c.beginPath(); m.path.forEach(function(p,q){ q&&!p.brk?c.lineTo(SX(p.x),SY(p.y)):c.moveTo(SX(p.x),SY(p.y)); }); c.stroke(); c.setLineDash([]); c.lineCap='butt'; }
    if(m.dir!=null){ var a=m.dir*Math.PI/180, ux=Math.cos(a), uy=-Math.sin(a), L=Math.min(Math.abs(ux)>0.03?(ux>0?S.vx1:S.vx0)/ux:1e9,Math.abs(uy)>0.03?(uy>0?S.yc+S.vh:S.yc-S.vh)/uy:1e9)*sx*0.97, cw=Math.max(5,Math.min(40,m.cone||8))*Math.PI/180;
      c.beginPath(); c.moveTo(bx,by); c.arc(bx,by,L,a-cw,a+cw); c.closePath(); c.fillStyle=sun?'rgba(0,0,0,.12)':'rgba(225,238,242,.16)'; c.fill(); c.setLineDash([4,4]); c.lineWidth=1.5; c.strokeStyle=Q.line; c.stroke(); c.setLineDash([]);
      c.lineWidth=3; c.beginPath(); c.moveTo(bx,by); c.lineTo(bx+Math.cos(a)*(L-6),by+Math.sin(a)*(L-6)); c.stroke(); c.save(); c.translate(bx+Math.cos(a)*L,by+Math.sin(a)*L); c.rotate(a); c.beginPath(); c.moveTo(0,0); c.lineTo(-12,-7); c.lineTo(-12,7); c.closePath(); c.fillStyle=Q.line; c.fill(); c.restore(); }
    /* άγκυρα: γραμμή της τομής (και με βορρά πάνω φαίνεται ποιο κομμάτι κόβει), κύκλος σφάλματος GPS, στόχος του κινητού ＋ */
    if(m.cut!=null){ var ka=m.cut*Math.PI/180, kx=Math.cos(ka), ky=Math.sin(ka), lim=function(s){ var X2=kx*s, Y2=-ky*s; return Math.min(Math.abs(X2)>0.03?(X2>0?S.vx1:S.vx0)/X2:1e9,Math.abs(Y2)>0.03?(Y2>0?S.yc+S.vh:S.yc-S.vh)/Y2:1e9)*sx*0.96; }, k1=lim(1), k0=lim(-1); c.setLineDash([7,5]); c.lineWidth=2.5; c.strokeStyle=Q.line; c.beginPath(); c.moveTo(bx-kx*k0,by-ky*k0); c.lineTo(bx+kx*(k1-8),by+ky*(k1-8)); c.stroke(); c.setLineDash([]); c.save(); c.translate(bx+kx*k1,by+ky*k1); c.rotate(ka); c.beginPath(); c.moveTo(0,0); c.lineTo(-12,-7); c.lineTo(-12,7); c.closePath(); c.fillStyle=Q.line; c.fill(); c.restore(); }
    if(m.errM>0&&m.errM*sx>8){ c.beginPath(); c.arc(bx,by,m.errM*sx,0,7); c.fillStyle=sun?'rgba(0,0,0,.10)':'rgba(255,255,255,.16)'; c.fill(); c.setLineDash([3,3]); c.lineWidth=1.5; c.strokeStyle=Q.line; c.stroke(); c.setLineDash([]); }
    (m.marks||[]).forEach(function(k){ dia(SX(k.x),SY(k.y),7); }); ring(bx,by,m.errM>0?7:9);
    if(m.target){ var gx=SX(m.target.x), gy=SY(m.target.y), inn=gx>10&&gx<pw-10&&gy>10&&gy<sh-10; out0=inn?'in':'edge'; if(inn) plus(gx,gy); else { var ga=Math.atan2(gy-by,gx-bx), gk=Math.min(Math.abs(Math.cos(ga))>0.03?((Math.cos(ga)>0?pw-12:12)-bx)/Math.cos(ga):1e9,Math.abs(Math.sin(ga))>0.03?((Math.sin(ga)>0?sh-12:12)-by)/Math.sin(ga):1e9), ex=bx+Math.cos(ga)*gk, ey=by+Math.sin(ga)*gk; c.save(); c.translate(ex,ey); c.rotate(ga); c.beginPath(); c.moveTo(9,0); c.lineTo(-7,-8); c.lineTo(-7,8); c.closePath(); c.fillStyle=Q.line; c.fill(); c.lineWidth=2; c.strokeStyle=sun?'#fff':'#06171F'; c.stroke(); c.restore(); f(13); halo(m.target.txt||T('στόχος','target'),Math.max(40,Math.min(pw-60,ex)),ey<sh/2?ey+26:ey-14,'center'); } }
    f(13); if(I.n){ var zt=m.zone?(I.nz?T('ζώνη ','zone ')+m.zone.lo+'–'+m.zone.hi+' m':T('ζώνη: όχι εδώ','zone: not here')):Math.round(I.lo)+'–'+Math.round(I.hi)+' m'; halo(zt,8,sh-9); } else halo(m.loading?T('Φορτώνω βάθη…','Loading depths…'):T('Δεν υπάρχει κάλυψη βυθού εδώ','No seabed cover here'),pw/2,sh/2+30,'center');
    if(m.old){ c.fillStyle=sun?'rgba(255,255,255,.6)':'rgba(6,23,31,.62)'; c.fillRect(0,0,pw,sh); f(13,800); halo(T('παλιά θέση','old position'),8,20); }   /* χωρίς φρέσκο στίγμα ούτε ο χάρτης δείχνει ζωντανός */
    c.restore(); out.strip={n:I.n,zone:m.zone?I.nz:null,lo:I.lo,hi:I.hi,turn:S.turn}; if(m.cut!=null||m.target){ out.strip.target=out0; out.strip.cut=m.cut; }
    /* βελόνα βορρά κάτω από το κουμπί προσανατολισμού */
    { c.save(); c.translate(W-AX/2,Math.max(70,sh-22)); c.rotate(-(S.turn||0)*Math.PI/180); c.beginPath(); c.moveTo(0,-13); c.lineTo(6,5); c.lineTo(0,1); c.lineTo(-6,5); c.closePath(); c.fillStyle=Q.line; c.fill(); f(12,800); c.textAlign='center'; c.textBaseline='middle'; c.translate(0,13); c.rotate((S.turn||0)*Math.PI/180); c.fillText(T('Β','N'),0,0); c.restore(); c.textBaseline='alphabetic'; } }

  /* ---- 2. τομή από το πλάι ---- */
  var top=S?sh:0, y0=top+44, yb=H-36, E=m.sec, g=c.createLinearGradient(0,top,0,y0); g.addColorStop(0,Q.sky0); g.addColorStop(1,Q.sky1); c.fillStyle=g; c.fillRect(0,top,pw,y0-top);
  function water(){ var im=ok('sea'); if(im&&!sun){ c.drawImage(im,0,0,im.width,im.height,0,y0,pw,yb-y0); } else { var w=c.createLinearGradient(0,y0,0,yb); w.addColorStop(0,Q.water0); w.addColorStop(1,Q.water1); c.fillStyle=w; c.fillRect(0,y0,pw,yb-y0); } }
  water(); c.save(); c.beginPath(); c.rect(0,top,pw,yb-top+0.5); c.clip();   /* τίποτα της τομής δεν βγαίνει πάνω στους άξονες */
  if(E&&E.P&&E.P.length){ var P=E.P, px=pw/(E.d1-E.d0), X=function(d){ return (d-E.d0)*px; }, zs=[], zq=0; P.forEach(function(p){ if(p.z!=null){ zs.push(p.z); zq=Math.max(zq,p.z+(p.err||0)); } });
    if(m.zone&&zq&&m.zone.hi<zq*1.6) zq=Math.max(zq,m.zone.hi); if(E.under&&E.under.z) zq=Math.max(zq,E.under.z); var zM=Math.max(6,zq*1.22), Y=function(z){ return y0+(yb-y0)*Math.min(1,z/zM); }, runs=[], r=[];
    P.forEach(function(p){ if(p.z!=null) r.push(p); else { if(r.length>1) runs.push(r); r=[]; } }); if(r.length>1) runs.push(r);
    function poly(R){ c.beginPath(); c.moveTo(X(R[0].d),yb); R.forEach(function(p){ c.lineTo(X(p.d),Y(p.z)); }); c.lineTo(X(R[R.length-1].d),yb); c.closePath(); }
    var kinds={};
    runs.forEach(function(R){ c.save(); poly(R); c.clip(); var gb=c.createLinearGradient(0,y0,0,yb); gb.addColorStop(0,Q.bed0); gb.addColorStop(1,Q.bed1); c.fillStyle=gb; c.fillRect(0,y0,pw,yb-y0);
      var sand=ok('sand'), pt=sand&&!sun?c.createPattern(sand,'repeat'):null; if(pt&&pt.setTransform&&root.DOMMatrix) pt.setTransform(new root.DOMMatrix().scale(0.5));
      R.forEach(function(p,q){ var k=p.k; if(k) kinds[k]=(kinds[k]||0)+1; if(q+1>=R.length||sun) return; var xa=X(p.d), wd=X(R[q+1].d)-xa+0.7; if(pt&&(k==='sand'||k==='cymo'||k==='posi')){ c.fillStyle=pt; c.fillRect(xa,y0,wd,yb-y0); } else if(k==='rock'){ c.fillStyle='rgba(20,26,28,.45)'; c.fillRect(xa,y0,wd,yb-y0); } });
      var sg=c.createLinearGradient(0,y0,0,yb); sg.addColorStop(0,'rgba(4,16,24,0)'); sg.addColorStop(1,sun?'rgba(4,16,24,0)':'rgba(4,16,24,.5)'); c.fillStyle=sg; c.fillRect(0,y0,pw,yb-y0); c.restore();
      /* σκιά αβεβαιότητας πάνω και κάτω από τη γραμμή */
      c.beginPath(); R.forEach(function(p,q){ var yy=Y(Math.max(0,p.z-(p.err||0))); q?c.lineTo(X(p.d),yy):c.moveTo(X(p.d),yy); }); for(var q2=R.length-1;q2>=0;q2--) c.lineTo(X(R[q2].d),Y(R[q2].z+(R[q2].err||0))); c.closePath(); c.fillStyle=sun?'rgba(0,0,0,.18)':'rgba(190,210,235,.22)'; c.fill();
      c.lineWidth=sun?2:1.2; c.strokeStyle=sun?'#000':'rgba(255,255,255,.55)'; c.beginPath(); R.forEach(function(p,q){ q?c.lineTo(X(p.d),Y(p.z)):c.moveTo(X(p.d),Y(p.z)); }); c.stroke();
      if(!sun){ var po=ok('posi'), re=ok('reef'), lastP=-99, lastR=-99; R.forEach(function(p){ var x=X(p.d); if(p.k==='posi'&&po&&x-lastP>=15){ lastP=x; c.drawImage(po,x-17,Y(p.z)-15,34,17); } if(p.k==='rock'&&re&&x-lastR>=34){ lastR=x; c.drawImage(re,x-23,Y(p.z)-20,46,26); } }); } });
    /* κενό του χάρτη: διαγράμμιση, όχι βυθός */
    var gap=false; c.save(); c.beginPath(); P.forEach(function(p,q){ if(p.z==null&&q+1<P.length){ gap=true; c.rect(X(p.d),y0,X(P[q+1].d)-X(p.d)+0.7,yb-y0); } }); if(gap){ c.clip(); c.fillStyle=sun?'rgba(255,255,255,.7)':'rgba(6,23,31,.62)'; c.fillRect(0,y0,pw,yb-y0); c.strokeStyle=sun?'rgba(0,0,0,.3)':'rgba(200,215,222,.28)'; c.lineWidth=1; for(i=-H;i<pw;i+=9){ c.beginPath(); c.moveTo(i,yb); c.lineTo(i+(yb-y0),y0); c.stroke(); } } c.restore();
    /* πίσω από τη βάρκα: πιο σκούρο, είναι από εκεί που ήρθες */
    if(E.d0<0&&!E.center){ c.fillStyle=sun?'rgba(255,255,255,.35)':'rgba(4,16,24,.34)'; c.fillRect(0,y0,X(0),yb-y0); }
    /* ζώνη: δύο διακεκομμένες και ο βυθός μέσα της τονισμένος */
    var nz=0; if(m.zone&&m.zone.lo<zM){ c.setLineDash([7,5]); c.lineWidth=2; c.strokeStyle=Q.line; [m.zone.lo,m.zone.hi].forEach(function(z){ if(z<zM){ c.beginPath(); c.moveTo(0,Y(z)); c.lineTo(pw,Y(z)); c.stroke(); } }); c.setLineDash([]); c.lineCap='round';
      [[8,sun?'#fff':'rgba(4,16,24,.7)'],[5,Q.line]].forEach(function(st,si){ c.lineWidth=st[0]; c.strokeStyle=st[1]; for(var q=1;q<P.length;q++){ var A=P[q-1], Bq=P[q]; if(A.z!=null&&Bq.z!=null&&A.z>=m.zone.lo&&A.z<=m.zone.hi&&Bq.z>=m.zone.lo&&Bq.z<=m.zone.hi){ c.beginPath(); c.moveTo(X(A.d),Y(A.z)); c.lineTo(X(Bq.d),Y(Bq.z)); c.stroke(); if(si) nz++; } } }); c.lineCap='butt'; }
    /* επιφάνεια, κατεύθυνση, χρόνοι */
    c.lineWidth=2; c.strokeStyle=Q.line; c.beginPath(); c.moveTo(0,y0); c.lineTo(pw,y0); c.stroke(); f(13); c.fillStyle=Q.ink; if(E.from){ c.textAlign='left'; c.fillText('◀ '+E.from,8,top+17); } if(E.to){ c.textAlign='right'; c.fillText(E.to+' ▶',pw-8,top+17); }
    var tk=[]; if(E.kn>0.05){ var ms=E.kn*0.514444, st=step(1/(ms*60*px),58,[1,2,3,5,10,15,20,30,60]); f(12); for(i=1;i*st*60*ms<=E.d1-6;i++){ var tx=X(i*st*60*ms); if(tx>pw-24) break; c.lineWidth=2; c.beginPath(); c.moveTo(tx,y0-5); c.lineTo(tx,y0+5); c.stroke(); c.textAlign='center'; c.fillStyle=Q.ink; c.fillText('+'+i*st+T(' λεπ.',' min'),tx,y0-9); tk.push(i*st); } }
    /* ρίξε εδώ = εκεί που η βάρκα μπαίνει στη ζώνη (όχι νωρίτερα) */
    var bxs=X(0), zu=null, best=1e9; P.forEach(function(p){ if(p.z!=null&&Math.abs(p.d)<best){ best=Math.abs(p.d); zu=p.z; } }); if(best>6) zu=null;
    if(E.inM!=null&&E.inM>0&&E.inM<E.d1&&m.zone){ var xi=X(E.inM), zi=null; P.forEach(function(p){ if(zi==null&&p.z!=null&&p.d>=E.inM) zi=p.z; }); c.setLineDash([6,5]); c.lineWidth=2.5; c.strokeStyle=Q.line; c.beginPath(); c.moveTo(xi,y0); c.lineTo(xi,zi!=null?Y(zi):yb); c.stroke(); c.setLineDash([]); if(zi!=null) dot(xi,Y(zi)); pill(E.lab||T('ζώνη από εδώ','zone from here'),xi+8,y0+(Math.min(yb,Y(zi||zM))-y0)*0.42); }
    (m.marks||[]).forEach(function(k){ if(k.d==null||k.d<E.d0||k.d>E.d1||Math.abs(k.cr||0)>30) return; var z=k.z; if(z==null) P.forEach(function(p){ if(z==null&&p.z!=null&&p.d>=k.d) z=p.z; }); if(z!=null) dia(X(k.d),Math.max(y0+10,Y(z)-9),7); });
    /* εσύ και το βάθος κάτω σου: η τομή μένει του χάρτη, η ένδειξη του βυθομέτρου είναι χωριστό σημάδι */
    if(zu!=null){ c.lineWidth=2.5; c.strokeStyle=Q.line; c.beginPath(); c.moveTo(bxs,y0); c.lineTo(bxs,Y(zu)); c.stroke(); dot(bxs,Y(zu)); } if(E.under&&E.under.own&&E.under.z) dia(bxs,Y(E.under.z),7);
    if(m.target&&m.target.d!=null&&m.target.d>E.d0&&m.target.d<E.d1) plus(X(m.target.d),y0);
    ring(bxs,y0,11); f(13,800); halo(T('ΕΣΥ','YOU'),bxs+15,y0+19); if(E.under&&E.under.txt) pill(E.under.txt,8,Math.min(yb-40,Math.max(y0+52,(zu!=null?Y(zu):(y0+yb)/2)+20)));
    /* τι δείχνει η εικόνα */
    f(12,700); var bt=E.bed||T('Ενδεικτική απεικόνιση · άγνωστος τύπος βυθού','Illustration · seabed type unknown'), bw=c.measureText(bt).width+12; c.fillStyle=sun?'rgba(255,255,255,.88)':'rgba(6,23,31,.72)'; c.fillRect(4,yb-21,Math.min(bw,pw-8),18); c.fillStyle=Q.ink; c.textAlign='left'; c.fillText(bt,10,yb-8,pw-20);
    /* άξονες */ c.restore();
    f(12,700); c.fillStyle=Q.ink; c.strokeStyle=Q.ink2; c.lineWidth=1.5; var zst=step(zM/(yb-y0),23,[1,2,5,10,20,25,50,100,200,500]); for(i=0;i*zst<zM*0.97;i++){ var yy=Y(i*zst); c.beginPath(); c.moveTo(pw,yy); c.lineTo(pw+5,yy); c.stroke(); c.textAlign='left'; c.textBaseline='middle'; c.fillText(String(i*zst),pw+8,yy); } c.textBaseline='alphabetic';
    var dst=step(1/px,52,[10,20,25,50,100,200]), dn=Math.ceil(E.d0/dst); for(i=dn;i*dst<=E.d1;i++){ var dx=X(i*dst); if(dx<14||dx>pw-12) continue; c.beginPath(); c.moveTo(dx,yb); c.lineTo(dx,yb+4); c.stroke(); c.textAlign='center'; c.fillStyle=i?Q.ink2:Q.ink; c.fillText(i<0?(E.center?'':T('πίσω ','back '))+Math.abs(i*dst):String(i*dst),dx,yb+15); } c.fillStyle=Q.ink2; c.textAlign='left'; c.fillText('m',pw+8,yb+15);
    out.sec={n:zs.length,zmin:zs.length?Math.min.apply(null,zs):null,zmax:zs.length?Math.max.apply(null,zs):null,under:zu,zone:m.zone?nz:null,ticks:tk,kinds:kinds,gap:gap,y0:y0,yb:yb,x0:bxs,yUnder:zu!=null?Y(zu):null,xIn:E.inM!=null?X(E.inM):null}; }
  if(!(E&&E.P&&E.P.length)) c.restore();
  if(m.dim){ c.fillStyle=sun?'rgba(255,255,255,.96)':'rgba(6,23,31,.96)'; c.fillRect(0,top,W,yb-top+18); c.fillStyle=Q.ink; c.textAlign='center'; f(18,800); var dyy=wrap(m.dim.t1,pw/2,(top+yb)/2-(m.dim.t2?16:4),pw-28,22); if(m.dim.t2){ f(14,600); wrap(m.dim.t2,pw/2,dyy+22,pw-40,18); } }
  function wrap(t,x,y,mw,lh){ var ws=t.split(' '), ln=''; ws.forEach(function(w){ var tt=ln?ln+' '+w:w; if(c.measureText(tt).width>mw&&ln){ c.fillText(ln,x,y); y+=lh; ln=w; } else ln=tt; }); if(ln) c.fillText(ln,x,y); return y; }
  f(12,700); c.fillStyle=Q.ink; c.textAlign='left'; if(m.safe) c.fillText(m.safe,8,H-6,W-16);
  return out; }
return {draw:draw,loadImgs:loadImgs,step:step,bil:bil,AX:AX,ready:function(){ return Object.keys(SRC).every(function(k){ return !!ok(k); }); }};
});
