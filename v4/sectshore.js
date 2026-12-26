/* Alkyon · Τομή βυθού v3 · sectshore (m-sect-shore-a, 25/12/2026, brief v3 Δ «Ακτή»): η λογική της ρίψης από ακτή. Χωρίς DOM· χωρίς οθόνη ακόμη, δεν φορτώνεται από την εφαρμογή.
   Στεριά και ακτογραμμή ΜΟΝΟ από το coast/ (OpenStreetMap), ποτέ από το πλέγμα βάθους: μετρήθηκε σε 900 σημεία της Κύπρου ότι το πρώτο νερό του πλέγματος πέφτει πάνω από ένα κελί (46 m)
   έξω από την ακτή, ή λείπει, στο 39 % των σημείων με ΤΚΧ και στο 61 % έξω από αυτό. Η βολή μετριέται οριζόντια από τα ΠΟΔΙΑ του ψαρά.
   Αριθμός βάθους μόνο όταν το σημείο της βολής απέχει από κάθε ακτή όσο ένα κελί (ή όσο το σφάλμα της βολής, αν είναι μεγαλύτερο) ΚΑΙ όλος ο δίσκος σφάλματος έχει τιμές από λεπτή πηγή.
   Κενό του πλέγματος στη διαδρομή δεν κόβει τον αριθμό (κοντά στην ακτή υπάρχει σχεδόν πάντα). ΔΕΝ ξέρει: ύψος βράχου, κύμα, ξέρες, απαγορεύσεις, μόλους που δεν έχει το OSM. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{}, geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo), cast=node?require('./sectcast.js'):(root.AKSectCast||A.sectCast);
  if(!geo||!cast) throw new Error('sectshore: λείπει sectgeo.js ή sectcast.js'); var X=factory(geo,cast); if(node) module.exports=X; else { root.AKSectShore=X; if(root.AK) root.AK.sectShore=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(G,K){
'use strict';
var CFG={fineMin:20,ownM:10,estMax:100,estP:0.3,L:200,near:600,cell:46,backM:30,pierM:50,poorAcc:50,moveM:200,fanDeg:11,fanStep:1,aimN:24,edgeMin:120,edgeMax:375,handMax:100,handAcc:10,handM:40,handK:3,askM:25,askK:2,accCap:30,handHoldMs:30000,handN:10,handMs:10800000,seaIn:60,step:4,min:10,max:200};
function clean(m){ m=Math.round(m/5)*5; return G.num(m)&&m>=CFG.min&&m<=CFG.max?m:null; }

/* ---------- ακτογραμμή ----------
   load(lat, lon, {json(name) → Promise}) → Promise<{tiles} | null>. null = δεν έχουμε ακτογραμμή γι' αυτή την περιοχή. Αποτυχία λήψης = απόρριψη (όχι «δεν υπάρχει»). */
function load(lat,lon,o){ var dy=(CFG.near+200)/111320, dx=dy/Math.max(0.05,Math.cos(lat*Math.PI/180));
  return o.json('index').then(function(ix){ var have=ix&&ix.tiles||[], need=[], la, lo, n; for(la=Math.floor(lat-dy);la<=Math.floor(lat+dy);la++) for(lo=Math.floor(lon-dx);lo<=Math.floor(lon+dx);lo++){ n='c_'+la+'_'+lo; if(have.indexOf(n)>=0) need.push([n,la,lo]); }
    if(have.indexOf('c_'+Math.floor(lat)+'_'+Math.floor(lon))<0) return null;
    return Promise.all(need.map(function(q){ return o.json(q[0]).then(function(j){ if(!j||!Array.isArray(j.l)) throw new Error('coast'); return {la:q[1],lo:q[2],l:j.l}; }); })).then(function(t){ return {tiles:t}; }); }); }
/* build: τα τμήματα ακτής ως CFG.near m γύρω, σε τοπικό επίπεδο. Τα αρχεία είναι ΓΡΑΜΜΕΣ, όχι κλειστά πολύγωνα (tools/coast_tiles_build.py), με τη στεριά ΔΕΞΙΑ της φοράς· τμήμα που περνά σύνορο τετραγώνου
   υπάρχει και στα δύο αρχεία → κρατιέται μία φορά, αλλιώς η ακτίνα θα το μετρούσε διπλό. */
function build(c,lat,lon){ if(!c) return null; var pl=G.plane(lat,lon), S=[], N=CFG.near, seen=Object.create(null);
  c.tiles.forEach(function(t){ t.l.forEach(function(r){ for(var i=0;i+3<r.length;i+=2){ var a=pl.toXY(r[i],r[i+1]), b=pl.toXY(r[i+2],r[i+3]); if(Math.min(a.x,b.x)>N||Math.max(a.x,b.x)<-N||Math.min(a.y,b.y)>N||Math.max(a.y,b.y)<-N) continue; var k=r[i]+','+r[i+1]+','+r[i+2]+','+r[i+3]; if(seen[k]||a.x===b.x&&a.y===b.y) continue; seen[k]=1; S.push([a.x,a.y,b.x-a.x,b.y-a.y,b.x,b.y]); } }); });
  /* στεριά = δεξιά του πιο κοντινού τμήματος. Σε κορυφή δύο τμήματα ισαπέχουν: αποφασίζει εκείνο που βλέπει το σημείο πιο κάθετα. null = καμία ακτή κοντά, δεν ξέρουμε */
  function land(la,lo){ var p=pl.toXY(la,lo), bd=Infinity, bs=0, sg=null; S.forEach(function(s){ var l2=s[2]*s[2]+s[3]*s[3], t=Math.max(0,Math.min(1,((p.x-s[0])*s[2]+(p.y-s[1])*s[3])/l2)), d=Math.hypot(s[0]+t*s[2]-p.x,s[1]+t*s[3]-p.y), z=(s[2]*(p.y-s[1])-s[3]*(p.x-s[0]))/Math.sqrt(l2); if(d<bd-1e-6||d<bd+1e-6&&Math.abs(z)>bs){ bd=Math.min(bd,d); bs=Math.abs(z); sg=z<0; } }); return sg; }
  return {lat:lat,lon:lon,seg:S,land:land,pl:pl}; }
/* αποστάσεις όπου η ακτίνα από το p περνά ακτή, ταξινομημένες */
/* τέμνει όταν οι δύο άκρες είναι σε αντίθετες πλευρές της ακτίνας. Η πλευρά βγαίνει από τις ΙΔΙΕΣ συντεταγμένες και στα δύο τμήματα μιας κορυφής, άρα ακτίνα πάνω σε κορυφή μετρά ακριβώς μία φορά (αλλιώς χανόταν όλη η ακτή) */
function cross(C,p,brg,L){ var v=G.vecOf(brg,1), out=[]; C.seg.forEach(function(s){ var a=v.x*(s[1]-p.y)-v.y*(s[0]-p.x), b=v.x*(s[5]-p.y)-v.y*(s[4]-p.x); if((a>=0)===(b>=0)) return; var u=a/(a-b), t=(s[0]+u*(s[4]-s[0])-p.x)*v.x+(s[1]+u*(s[5]-s[1])-p.y)*v.y; if(t>=0&&t<=L) out.push(t); }); return out.sort(function(x,y){ return x-y; }); }
function coastDist(C,p){ var best=Infinity; C.seg.forEach(function(s){ var l2=s[2]*s[2]+s[3]*s[3]||1e-9, t=Math.max(0,Math.min(1,((p.x-s[0])*s[2]+(p.y-s[1])*s[3])/l2)); best=Math.min(best,Math.hypot(s[0]+t*s[2]-p.x,s[1]+t*s[3]-p.y)); }); return best; }

/* stand(): πού στέκεσαι. Μέσος όρος όσο στέκεσαι (ως 300 στίγματα), που ξαναρχίζει όταν ο μέσος των τελευταίων 10 s απομακρυνθεί πάνω από 15 m (περπάτησες). Ένα άλμα δεν τον αδειάζει.
   Προσομοίωση (250 σημεία, αργός θόρυβος σ 4 m, υπόθεση): η απάντηση αλλάζει 0,2 φορές στα 10′ αντί για 11,4. */
function stand(){ var L=[]; function mean(A){ var a=0, b=0; A.forEach(function(q){ a+=q.lat; b+=q.lon; }); return A.length?{lat:a/A.length,lon:b/A.length}:null; }
  return {push:function(f){ var e=L[L.length-1]; if(e&&f.t-e.t>15000) L=[]; L.push({lat:f.lat,lon:f.lon,t:f.t}); if(L.length>300) L.shift(); var R=L.filter(function(q){ return f.t-q.t<=10000; }), m=mean(L), r=mean(R); if(R.length>=3&&G.dist(m.lat,m.lon,r.lat,r.lon)>15) L=R; },get:function(){ return mean(L); },n:function(){ return L.length; }}; }
/* ---------- πού στέκεσαι ----------
   o.pier: ο ψαράς είπε «είμαι σε προβλήτα», άρα το νερό γύρω δεν σημαίνει σκάφος.
   st: shore (on = πάνω στη στεριά) | pier (ο χάρτης σε έχει σε νερό, αλλά κοντά σε ακτή: μόλος, βράχος ή σφάλμα GPS) | afloat (νερό παντού γύρω) | away (καμία ακτή ως 600 m) |
   poor (στίγμα πάνω από ±50 m) | stale (απομακρύνθηκες πάνω από 200 m από εκεί που χτίστηκε το C: ξαναχτίσ' το). Στα δύο τελευταία δεν υπάρχει p. */
var NO={afloat:1,away:1,poor:1,stale:1};
function where(C,o){ if(o.acc>CFG.poorAcc) return {st:'poor'}; if(G.dist(C.lat,C.lon,o.lat,o.lon)>CFG.moveM) return {st:'stale'}; var p=C.pl.toXY(o.lat,o.lon), on=C.land(o.lat,o.lon), dc=coastDist(C,p); if(on==null||dc>CFG.near) return {p:p,on:on===true,dc:dc,st:'away'}; return {p:p,on:on,dc:dc,st:on?'shore':o.pier||dc<=Math.max(CFG.pierM,G.num(o.acc)?o.acc:0)?'pier':'afloat'}; }
/* μία ακτίνα: d0 = πού αρχίζει το νερό (0 όταν στέκεσαι ήδη σε νερό), dl = πού ξαναβρίσκει στεριά (null = όχι ως L) */
function ray(C,w,brg,L){ if(!w.p) return {d0:null,dl:null,x:[]}; var x=cross(C,w.p,brg,L), i=0, d0=0; if(w.on){ if(!x.length) return {d0:null,dl:null,x:x}; d0=x[0]; i=1; } return {d0:d0,dl:i<x.length?x[i]:null,x:x}; }
function backMax(o){ return CFG.backM+(G.num(o.acc)&&o.acc>0?o.acc:10); }

/* ---------- η βολή ----------
   spot({lat, lon, brg, m, acc, C, at}) → st:
   ok {z, lo, hi, elo, ehi, r, wide} (ίδια πεδία με το sectcast, για το rel) | short {d0}: δεν φτάνει στο νερό | nowater | far {d0}: στέκεσαι μακριά από το νερό | afloat | away | poor | stale | nobrg |
   land {d}: η βολή περνά από στεριά (και οπουδήποτε μέσα στις ±11°, side:true) | near: πιο κοντά στην ακτή από όσο ξέρει ο χάρτης | gap | coarse | nocoast.
   near / gap έχουν και known {d, z}: το πρώτο σημείο πιο πέρα στην ίδια κατεύθυνση όπου ο χάρτης ξέρει βάθος. */
/* σφάλμα πυξίδας πάνω από τις ±11° που μετρά ήδη το radius: μεγαλώνει ο δίσκος και η βεντάλια */
function rad(o){ var r=K.radius(o.m,o.acc), b=G.num(o.band)?Math.min(25,o.band):0; if(b<=CFG.fanDeg) return r; var t=Math.tan(b*Math.PI/180), t0=Math.tan(CFG.fanDeg*Math.PI/180); return Math.sqrt(r*r+(t*t-t0*t0)*o.m*o.m); }
function spot(o){ var C=o.C, r=rad(o), fan=Math.max(CFG.fanDeg,G.num(o.band)?Math.min(25,Math.ceil(o.band)):0), out={st:'nocoast',r:r}; if(!C) return out; var w=o.w||where(C,o); if(NO[w.st]){ out.st=w.st; return out; } if(!G.num(o.brg)){ out.st='nobrg'; return out; } var q=ray(C,w,o.brg,CFG.L), k; out.pier=w.st==='pier';
  out.d0=q.d0; if(q.d0==null){ out.st='nowater'; return out; } if(q.d0>backMax(o)){ out.st='far'; return out; } if(o.m<=q.d0){ out.st='short'; return out; }
  if(q.dl!=null&&q.dl<o.m+r){ out.st='land'; out.d=q.dl; out.past=q.dl>=o.m; return out; }
  for(k=-fan;k<=fan;k+=CFG.fanStep){ if(!k) continue; var s=ray(C,w,o.brg+k,CFG.L);   /* κάθε μοίρα: 2 m ανάμεσα στις ακτίνες στα 120 m, για στενό κυματοθραύστη */ if(s.d0!=null&&s.dl!=null&&s.dl<o.m){ out.st='land'; out.d=s.dl; out.side=true; return out; } }
  var c=G.dest(o.lat,o.lon,o.brg,o.m), d=coastDist(C,C.pl.toXY(c.lat,c.lon)), ow=o.near&&o.near(c.lat,c.lon); if(ow&&ow.src==='own'){ out.st='ok'; out.src='own'; out.t=ow.t; out.z=ow.z; ownDisc(o,c,r,out,ow); return out; }
  if(d<Math.max(CFG.cell,r)){ var f1=fineSpot(o,c,r,out); if(f1) return f1; out.st='near'; out.known=known(o,q,w); return out; }
  var pts=[[0,0]], i, lo=Infinity, hi=-Infinity, elo=Infinity, ehi=-Infinity, z0=null, gap=false, coarse=false; for(i=0;i<8;i++){ pts.push([i*45,r/2]); pts.push([i*45,r]); }
  pts.forEach(function(a,n){ var e=a[1]?G.dest(c.lat,c.lon,a[0],a[1]):c, v=o.at(e.lat,e.lon); if(!(v.z>0)){ gap=true; return; } if(!v.fine) coarse=true; if(!n) z0=v.z; var er=v.err>0?v.err:0; lo=Math.min(lo,v.z); hi=Math.max(hi,v.z); elo=Math.min(elo,v.z-er); ehi=Math.max(ehi,v.z+er); });
  if(gap||coarse){ var f2=fineSpot(o,c,r,out); if(f2) return f2; } if(gap){ out.st='gap'; out.known=known(o,q,w); return out; } if(coarse){ out.st='coarse'; return out; } out.st='ok'; out.z=z0; out.lo=lo; out.hi=hi; out.elo=elo; out.ehi=ehi; out.wide=hi-lo>K.CFG.flat; return out; }
/* ---------- κοντά στην ακτή (m-sect-shore-j) ----------
   o.near(lat, lon) → {z, err, src: own | sat} ή null: δικές του μετρήσεις και δορυφόρος στα 10 m. Ο δορυφόρος μετρά ΜΟΝΟ από fineMin m από την ακτογραμμή (όχι μέτρα βολής: λοξή βολή) και πέρα:
   πιο κοντά το κελί έχει μέσα και στεριά ή αφρό (1.500 γραμμές Κύπρου: βαθύτερο προς την ακτή στο 14 % στα 10 m, 8 % στα 20 m). Αριθμός μόνο αν ισχύει για ΟΛΟ τον δίσκο της βολής, πάντα εύρος. */
function nearAt(o,e){ var v=o.near?o.near(e.lat,e.lon):null, d; if(!v||!(v.z>0)) return null; if(v.src==='own') return v; d=coastDist(o.C,o.C.pl.toXY(e.lat,e.lon)); return d>=CFG.fineMin?v:null; }
/* δικό του βάθος στο κέντρο: το εύρος πιάνει και ό,τι ξέρουμε για τον υπόλοιπο δίσκο της βολής (αλλιώς «~2 m» για βολή που πέφτει και στα 5). Άγνωστα σημεία → soft: μόνο «ίσως στη ζώνη» */
function ownDisc(o,c,r,out,ow){ var i, e, v, g, lo=ow.z-ow.err, hi=ow.z+ow.err, miss=false; for(i=0;i<16;i++){ e=G.dest(c.lat,c.lon,(i>>1)*45,i&1?r:r/2); v=nearAt(o,e); if(!v&&coastDist(o.C,o.C.pl.toXY(e.lat,e.lon))>=CFG.cell){ g=o.at(e.lat,e.lon); if(g.z>0&&g.fine) v={z:g.z,err:0}; } if(!v){ miss=true; continue; } if(v.src==='own'){ lo=Math.min(lo,v.z-v.err); hi=Math.max(hi,v.z+v.err); } else { lo=Math.min(lo,v.z); hi=Math.max(hi,v.z); } } out.lo=out.elo=Math.max(0,lo); out.hi=out.ehi=hi; out.wide=hi-lo>1.5; out.soft=miss; }
function fineSpot(o,c,r,out){ if(!o.near) return null; var i, j, e, v, g, z0=null, lo=Infinity, hi=-Infinity, own=0; for(i=-1;i<16;i++){ e=i<0?c:G.dest(c.lat,c.lon,(i>>1)*45,i&1?r:r/2); v=nearAt(o,e); if(!v&&coastDist(o.C,o.C.pl.toXY(e.lat,e.lon))>=CFG.cell){ g=o.at(e.lat,e.lon); if(g.z>0&&g.fine) v={z:g.z,err:Math.max(1,g.err||0)}; } if(!v) return null; if(i<0) z0=v.z; lo=Math.min(lo,v.z-v.err); hi=Math.max(hi,v.z+v.err); }
  var s={}; for(j in out) s[j]=out[j]; s.st='ok'; s.src='sat'; s.soft=true; s.z=z0; s.lo=s.elo=Math.max(0,lo); s.hi=s.ehi=hi; s.wide=true; return s; }
function known(o,q,w){ var L=q.dl==null?CFG.L:q.dl, d, e, v; for(d=Math.ceil(q.d0/CFG.step)*CFG.step;d<=L;d+=CFG.step){ e=G.dest(o.lat,o.lon,o.brg,d); v=nearAt(o,e); if(v) return {d:d,z:v.z,err:v.err,src:v.src}; if(coastDist(o.C,o.C.pl.toXY(e.lat,e.lon))<CFG.cell) continue; v=o.at(e.lat,e.lon); if(v.z>0&&v.fine) return {d:d,z:v.z}; } return null; }
/* τομή για το σχέδιο: [{d, z, why}] από 0 ως L· why: land (πριν από το νερό ή νησάκι) | shal (πιο κοντά από ένα κελί: νερό με άγνωστο βάθος) | gap */
function profile(o){ var w=o.w||where(o.C,o); if(!w.p||!G.num(o.brg)) return []; var q=ray(o.C,w,o.brg,CFG.L), n=o.n||51, out=[], i, j, d, e, on, v; for(i=0;i<n;i++){ d=i*CFG.L/(n-1); on=w.on; for(j=0;j<q.x.length&&q.x[j]<=d;j++) on=!on; e=G.dest(o.lat,o.lon,o.brg,d); if(on){ out.push({d:d,z:null,why:'land'}); continue; }
    var cd=coastDist(o.C,o.C.pl.toXY(e.lat,e.lon)), nv=nearAt(o,e); v=cd<CFG.cell?{}:o.at(e.lat,e.lon); if(nv&&nv.src==='sat'&&v.z>0&&cd<CFG.cell+20){ var kk=(cd-CFG.cell)/20; nv={z:nv.z*(1-kk)+v.z*kk,err:Math.max(nv.err,v.err||0),src:'sat'}; }   /* ομαλό πέρασμα στο πλέγμα, 46–66 m */ else if(nv&&nv.src==='sat'&&v.z>0) nv=null;
    if(nv){ out.push({d:d,z:nv.z,why:'',err:nv.err,src:nv.src}); continue; } out.push(v.z>0?{d:d,z:v.z,why:'',err:v.err}:{d:d,z:null,why:cd<CFG.cell?'shal':'gap'}); }
  /* μεμονωμένα εικονοστοιχεία του δορυφόρου (κομμάτι < 8 m) αγνοούνται· εξομάλυνση ±8 m, μόνο ανάμεσα σε γνωστά */
  for(i=0;i<out.length;i++){ if(out[i].src!=='sat') continue; for(j=i;j+1<out.length&&out[j+1].src==='sat';j++); if(out[j].d-out[i].d<8&&!(out[j+1]&&out[j+1].z!=null)) for(;i<=j;i++) out[i]={d:out[i].d,z:null,why:'shal'}; i=j; }
  var S0=out.map(function(p){ return p.z; }); out.forEach(function(p,n){ if(p.src!=='sat') return; var sw=0, sz=0; for(var m=n-2;m<=n+2;m++) if(out[m]&&out[m].src==='sat'&&Math.abs(out[m].d-p.d)<=8.1){ var k=1-Math.abs(out[m].d-p.d)/9; sw+=k; sz+=k*S0[m]; } if(sw) p.z=sz/sw; });
  return est(o,w,q,out); }
/* εκτίμηση: μόνο ΣΧΗΜΑ (πεδίο e, το z μένει null: κανένας αριθμός, καμία ζώνη στόχου) από το νερό ως το πρώτο γνωστό βάθος, ως 100 m. Όχι από μόλο ή κυματοθραύστη: εκεί δεν ξεκινά ρηχά.
   Καμπύλη z1·(d/D)^0,3: μετρήθηκε στα 20–30 m, μέσα στο ±60 % στο 92–97 % (το 0,8 της παλιάς Τομής 58–88 %, έβγαζε την ακτή πολύ ρηχή). */
function est(o,w,q,P){ if(o.pier||w.st==='pier'||q.d0==null) return P; var i, k=-1, a=-1; for(i=0;i<P.length;i++){ if(P[i].d<q.d0) continue; if(P[i].why==='land') return P; if(P[i].z!=null){ k=i; break; } if(a<0) a=i; } if(k<0||a<0||P[k].d-q.d0>CFG.estMax) return P;
  for(i=a;i<k;i++){ P[i].e=Math.max(0.2,P[k].z*Math.pow(Math.max(0.02,(P[i].d-q.d0)/(P[k].d-q.d0)),CFG.estP)); P[i].why='est'; } return P; }

/* ---------- αρχική κατεύθυνση ----------
   Η μέση του πιο ανοιχτού τόξου προς το νερό (σε ίσια παραλία = κάθετα στην ακτή). Με ζώνη: η ανοιχτή κατεύθυνση που τη βρίσκει πιο κοντά.
   Ποτέ «προς τα βαθιά»: το πλέγμα έχει τιμές όπου τύχει, άρα θα διάλεγε τυχαία. → {brg, why: open | zone, open: μέτρα ανοιχτά} ή null */
function face(o){ var a=face0(o), i, k, b; if(!a||!(o.m>0)) return a; function bad(g){ return /^(land|far|short|nowater)$/.test(spot({lat:o.lat,lon:o.lon,brg:g,m:o.m,acc:o.acc,C:o.C,at:o.at}).st); }
  if(!bad(a.brg)) return a; for(i=1;i<=18;i++) for(k=-1;k<2;k+=2){ b=G.norm360(a.brg+k*i*5); if(!bad(b)) return {brg:b,why:a.why,open:a.open}; } return a; }   /* με γνωστή βολή: ποτέ πρόταση που η spot απορρίπτει, αν υπάρχει άλλη ως 90° */
function face0(o){ var C=o.C; if(!C) return null; var w=o.w||where(C,o); if(NO[w.st]) return null; var n=CFG.aimN, stp=360/n, R=[], T=[CFG.L,120,60], i, k, t; for(i=0;i<n;i++) R.push(ray(C,w,i*stp,CFG.L));
  for(t=0;t<T.length;t++){ var ok=R.map(function(q){ return q.d0!=null&&q.d0<=backMax(o)&&(q.dl==null||q.dl-q.d0>=T[t]); }); if(ok.indexOf(true)<0) continue;
    if(o.zone){ var bz=null; for(i=0;i<n;i++) if(ok[i]) for(var d=CFG.step;d<=T[t];d+=CFG.step){ var e=G.dest(o.lat,o.lon,i*stp,d), v=o.at(e.lat,e.lon); if(v.z>=o.zone.lo&&v.z<=o.zone.hi){ if(!bz||d<bz.inM) bz={brg:i*stp,why:'zone',open:T[t],inM:d}; break; } } if(bz) return bz; }
    if(ok.indexOf(false)<0){ var far=0; for(i=1;i<n;i++) if(coastSide(C,w,i*stp)>coastSide(C,w,far*stp)) far=i; return {brg:far*stp,why:'open',open:T[t]}; }   /* νερό παντού (άκρη μόλου): μακριά από την ακτή */
    var best=null; for(i=0;i<n;i++) if(ok[i]&&!ok[(i+n-1)%n]){ for(k=1;k<n&&ok[(i+k)%n];k++); if(!best||k>best.k) best={i:i,k:k}; } return {brg:((best.i+(best.k-1)/2)*stp)%360,why:'open',open:T[t]}; }
  return null; }
/* ---------- έλεγχος πυξίδας από την ακτή ----------
   edges(o) → {m, edges, near} ίδιο σχήμα με το sectpoint.coast. Άκρη = κατεύθυνση όπου, μετά το νερό μπροστά σου, η στεριά ΑΠΕΝΑΝΤΙ αρχίζει απότομα: η διπλανή μοίρα δεν τη βρίσκει ως 600 m ή τη βρίσκει 1,6 × πιο μακριά.
   Μόνο 120–375 m (600 / 1,6: πιο πέρα το όριο της ακτογραμμής έφτιαχνε ψεύτικες άκρες) και πάνω από 6 × το σφάλμα του GPS (αλλιώς η θέση μόνη της δίνει ~10° λάθος). Ίσια παραλία: καμία άκρη. */
function edges(o){ var C=o.C, w=o.w||where(C,o), L=[], E=[], best=null, N=360, i, k, lo=Math.max(CFG.edgeMin,6*(G.num(o.acc)&&o.acc>0?o.acc:10)); if(!w.p||NO[w.st]) return {m:null,edges:E,near:false};
  for(i=0;i<N;i++){ var q=ray(C,w,i,CFG.near); L.push(q.d0==null||q.d0>backMax(o)?-1:q.dl==null?Infinity:q.dl); }
  for(i=0;i<N;i++) for(k=-1;k<2;k+=2){ var a=L[i], b=L[(i+k+N)%N], c=L[(i-k+N)%N]; if(!(a>=lo&&a<=CFG.edgeMax)||b<0||b<a*1.6||!(c>0&&c<a*1.6)) continue; E.push(G.norm360(i+k*0.5)); if(best==null||a<best) best=a; }
  return {m:best,edges:E,near:false}; }
/* ---------- θέση με το χέρι (m-sect-shore-d) ----------
   axis(C, {lat, lon, brg?}): η γραμμή «εσύ → νερό» που μετρά το «Ως το νερό»: προς τη βολή αν τη διάλεξε ο ψαράς και βρίσκει νερό ως 60 m, αλλιώς κάθετα στην πιο κοντινή ακτή.
   → {q: σημείο της ακτής (lat, lon), brg: προς τη θάλασσα, d: μέτρα ως το νερό· αρνητικά = μέσα στο νερό} ή null. Μένει ίδια όσο πατιέται − / +, αλλιώς σε κάβο θα πηδούσε σε άλλη ακτή. */
function axis(C,o){ var p=C.pl.toXY(o.lat,o.lon), on=C.land(o.lat,o.lon), best=null; if(on==null) return null;
  if(on&&G.num(o.brg)){ var x=cross(C,p,o.brg,CFG.seaIn); if(x.length){ var e=G.dest(o.lat,o.lon,o.brg,x[0]); return {q:e,brg:G.norm360(o.brg),d:x[0],cast:true}; } }
  C.seg.forEach(function(s){ var l2=s[2]*s[2]+s[3]*s[3]||1e-9, t=Math.max(0,Math.min(1,((p.x-s[0])*s[2]+(p.y-s[1])*s[3])/l2)), x=s[0]+t*s[2], y=s[1]+t*s[3], d=Math.hypot(x-p.x,y-p.y); if(!best||d<best.d) best={d:d,x:x,y:y,s:s}; }); if(!best||best.d>CFG.near) return null;
  var ux=best.x-p.x, uy=best.y-p.y, n=Math.hypot(ux,uy); if(n<0.05){ n=Math.hypot(best.s[2],best.s[3]); ux=-best.s[3]; uy=best.s[2]; }   /* ακριβώς πάνω στη γραμμή: αριστερά της φοράς = θάλασσα */ else if(!on){ ux=-ux; uy=-uy; }
  var q=C.pl.toLL(best.x,best.y); return {q:q,brg:G.norm360(Math.atan2(ux,uy)*180/Math.PI),d:on?best.d:-best.d}; }
function along(a,d){ return G.dest(a.q.lat,a.q.lon,d>=0?(a.brg+180)%360:a.brg,Math.abs(d)); }
/* επόμενη τιμή του «Ως το νερό»: ανά 1 m ως τα 10, μετά ανά 5 */
function stepD(d,k){ var r=Math.round(d), s=Math.abs(r)<10||Math.abs(r)===10&&r*k<0?1:5; r=s===5?(k>0?Math.floor(r/5)*5+5:Math.ceil(r/5)*5-5):r+k; return Math.max(-CFG.seaIn,Math.min(CFG.seaIn,r)); }
/* hand(): ζει ως 3 ώρες και όσο το GPS μένει εκεί που ήταν. ΠΟΤΕ σύγκριση με τη θέση που έβαλε ο ψαράς: μόνο GPS με GPS. g = μέσος όρος στάσης τη στιγμή της διόρθωσης */
function hand(o){ var t0=null, t1=null; return {lat:o.lat,lon:o.lon,g:o.g,at:o.now,pier:!!o.pier,acc:o.pier?Math.max(CFG.handAcc,G.num(o.acc)?Math.min(CFG.poorAcc,o.acc):0):CFG.handAcc,ask:false,askAt:null,
  /* → ok | ask («ακόμη εδώ;», η θέση μένει) | moved | old. Προσομοίωση μηχανικού (3 ώρες ακίνητος, αργός θόρυβος): με max(25, 2 × ακρίβεια) έσβηνε ψεύτικα ως το 67 %, με max(40, 3 ×) ως το 5 % */
  check:function(x){ if(x.now-o.now>CFG.handMs) return 'old'; if(!x.g||!(x.n>=CFG.handN)){ t0=t1=null; return this.ask?'ask':'ok'; } var a=Math.min(CFG.accCap,G.num(x.acc)?x.acc:0), d=G.dist(o.g.lat,o.g.lon,x.g.lat,x.g.lon);
    if(d<=Math.max(CFG.handM,CFG.handK*a)) t0=null; else { if(t0==null) t0=x.now; if(x.now-t0>=CFG.handHoldMs) return 'moved'; }
    if(d<=Math.max(CFG.askM,CFG.askK*a)){ t1=null; this.ask=false; this.askAt=null; } else { if(t1==null) t1=x.now; if(x.now-t1>=CFG.handHoldMs&&!this.ask){ this.ask=true; this.askAt=x.now; } } return this.ask?'ask':'ok'; }}; }
/* όσο πιο κοντά γίνεται στο p χωρίς να ξεπερνά το handMax από το GPS → {lat, lon, cut} */
function limit(g,p){ var d=G.dist(g.lat,g.lon,p.lat,p.lon); if(d<=CFG.handMax) return {lat:p.lat,lon:p.lon,cut:false}; var e=G.dest(g.lat,g.lon,G.bearing(g.lat,g.lon,p.lat,p.lon),CFG.handMax); return {lat:e.lat,lon:e.lon,cut:true}; }
/* ---------- απαγορεύσεις (m-sect-shore-e) ----------
   ΠΟΤΕ δεν λέει «επιτρέπεται»: μόνο τι υπάρχει στις λίστες της εφαρμογής. Στοιχείο λίστας: {k, n, d, src, t: poly | circle | line, p, m}, k:
   ban (επίσημη, κάθε ψάρεμα) | cond (επίσημη, με όρους ή εξαιρέσεις στο κείμενο) | maybe (ενδεικτικά όρια, ProtectedSeas) | info (όροι, λουόμενοι, σημείο εξαίρεσης).
   bans({list, me, gps?, acc, brg, m, r}) → {hit: {k, w: me | cast, z} | null, near: [{z, d, w}], info: [z], iv: [{a, b, z}] μέτρα πάνω στη βολή}. */
var KR={ban:3,cond:2,maybe:1};
function ringsOf(p){ if(!p||!p.length) return []; if(typeof p[0][0]==='number') return [p]; return [].concat.apply([],p.map(ringsOf)); }
function prepBan(z,pl){ var R=ringsOf(z.p).map(function(r){ return r.map(function(q){ return pl.toXY(q[0],q[1]); }); }), b=[1e9,1e9,-1e9,-1e9]; R.forEach(function(r){ r.forEach(function(q){ b[0]=Math.min(b[0],q.x); b[1]=Math.min(b[1],q.y); b[2]=Math.max(b[2],q.x); b[3]=Math.max(b[3],q.y); }); }); return {z:z,R:R,b:b,m:z.t==='poly'?0:z.m||0,poly:!z.t||z.t==='poly',open:z.t==='line'}; }
function pip(p,r){ var c=false, i, j; for(i=0,j=r.length-1;i<r.length;j=i++) if((r[i].y>p.y)!==(r[j].y>p.y)&&p.x<(r[j].x-r[i].x)*(p.y-r[i].y)/(r[j].y-r[i].y)+r[i].x) c=!c; return c; }
function sd(p,a,b){ var x=b.x-a.x, y=b.y-a.y, l=x*x+y*y, t=l?Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/l)):0; return Math.hypot(a.x+t*x-p.x,a.y+t*y-p.y); }
/* απόσταση σημείου από τη ζώνη, 0 = μέσα. Πολλοί δακτύλιοι: άρτιος-περιττός, άρα τρύπα μένει τρύπα */
function banDist(B,p){ var c=false, d=1e9, i; if(B.poly) B.R.forEach(function(r){ if(pip(p,r)) c=!c; }); if(c) return 0; B.R.forEach(function(r){ if(r.length===1) d=Math.min(d,Math.hypot(r[0].x-p.x,r[0].y-p.y)); for(i=0;i<r.length-(B.open?1:0)&&r.length>1;i++) d=Math.min(d,sd(p,r[i],r[(i+1)%r.length])); }); return Math.max(0,d-B.m); }
/* πού περνά η βολή από τη ζώνη: ακριβείς τομές για πολύγωνο, ανά 1 m για κύκλο ή λωρίδα */
function banIv(B,p,v,L){ var out=[], X=[0,L], i; if(B.poly){ B.R.forEach(function(r){ for(i=0;i<r.length;i++){ var a=r[i], b=r[(i+1)%r.length], ca=v.x*(a.y-p.y)-v.y*(a.x-p.x), cb=v.x*(b.y-p.y)-v.y*(b.x-p.x); if((ca>=0)===(cb>=0)) continue; var u=ca/(ca-cb), t=(a.x+u*(b.x-a.x)-p.x)*v.x+(a.y+u*(b.y-a.y)-p.y)*v.y; if(t>0&&t<L) X.push(t); } }); X.sort(function(x,y){ return x-y; }); } else for(i=1;i<L;i++) X.push(i); if(!B.poly) X.sort(function(x,y){ return x-y; });
  for(i=0;i+1<X.length;i++){ var q=(X[i]+X[i+1])/2; if(X[i+1]-X[i]<1e-6||banDist(B,{x:p.x+v.x*q,y:p.y+v.y*q})>0) continue; var l=out[out.length-1]; if(l&&Math.abs(l.b-X[i])<1e-6) l.b=X[i+1]; else out.push({a:X[i],b:X[i+1],z:B.z}); } return out; }
/* σωσμένη βολή (m-sect-shore-f): ως πού ισχύει η ίδια κατεύθυνση. Δύο στίγματα ±15 m διαφέρουν ως ~20 m στο ίδιο σημείο· πάνω από 25 m το σημάδι αστοχεί (προσομοίωση μηχανικού 26/12) */
function lineLim(a,b){ return Math.min(25,Math.max(15,(+a||0)+(+b||0))); }
function lineNear(list,p,acc){ return (list||[]).map(function(L){ var d=G.dist(p.lat,p.lon,L.me.lat,L.me.lon); return {L:L,d:d,use:d<=lineLim(L.acc,acc)}; }).filter(function(q){ return q.d<=60; }).sort(function(a,b){ return a.d-b.d||b.L.at-a.L.at; }); }
function lineR(L){ return Math.min(60,Math.max(10,L.m*0.2)); }   /* δίσκος για τον έλεγχο απαγόρευσης πριν από τη χρήση */
/* ελληνικές αποφάσεις για καλάμι ΑΠΟ ΑΚΤΗ. cond = το κείμενο αφήνει κάτι (θέσεις, ώρες, ημέρες). Οι παραλίες της 09/2022 Κορίνθου: η ίδια απόφαση αφήνει καλάμι από ξηρά τη νύχτα (κείμενο της Αρχής στο gr-local.js) */
function grKind(g){ return g.s===0?'info':/μόνο|εξαίρεσ|εξαιρ|09\/2022 Λ\/Χ Κορίνθου/i.test(g.d||'')?'cond':'ban'; }
/* Κατάπολα: το αρχείο έχει μόνο το ΟΡΙΟ (γραμμή Α–Β), η απαγόρευση είναι όλος ο όρμος από μέσα. Κύκλος κατά προσέγγιση, γι' αυτό «πιθανή» */
function grFix(g){ return g.t==='line'&&/Κατάπολα/.test(g.n||'')?{k:'maybe',t:'circle',p:[[36.8275,25.857]],m:1700}:null; }
function bans(o){ var pl=G.plane(o.me.lat,o.me.lon), p={x:0,y:0}, g=o.gps?pl.toXY(o.gps.lat,o.gps.lon):null, acc=G.num(o.acc)&&o.acc>0?o.acc:10, has=G.num(o.brg)&&o.m>0, v=has?G.vecOf(o.brg,1):null, c=has?{x:v.x*o.m,y:v.y*o.m}:null, r=o.r||0, out={hit:null,near:[],info:[],iv:[]}, S=350+(o.m||0);
  (o.list||[]).forEach(function(z){ var B=z.R&&z.b?z:prepBan(z,pl); z=B.z; if(!B.R.length||B.b[0]-B.m>S||B.b[2]+B.m<-S||B.b[1]-B.m>S||B.b[3]+B.m<-S) return; var dm=banDist(B,p), dc=c?banDist(B,c):1e9, dg=g?banDist(B,g):1e9, iv=has?banIv(B,p,v,o.m):[];
    if(z.k==='info'){ if(dm<=acc||dc===0||dg===0) out.info.push(z); return; } iv.forEach(function(q){ out.iv.push(q); });
    if(dm===0||dc===0){ var w=dm===0?'me':'cast'; if(!out.hit||KR[z.k]>KR[out.hit.k]||KR[z.k]===KR[out.hit.k]&&w==='me'&&out.hit.w!=='me') out.hit={k:z.k,w:w,z:z}; }
    else if(iv.length) out.near.push({z:z,d:0,w:'line'}); else if(dg===0) out.near.push({z:z,d:dm,w:'gps'}); else if(dm<=acc) out.near.push({z:z,d:dm,w:'me'}); else if(dc<=r) out.near.push({z:z,d:dc,w:'cast'}); });
  out.near.sort(function(x,y){ return x.d-y.d; }); return out; }
/* ---------- άλλη βολή από το ΙΔΙΟ σημείο (m-sect-shore-g) ----------
   Ποτέ «έχει ψάρι», ποτέ πιο μακριά από όσο δήλωσε ο ψαράς, ποτέ μετακίνηση.
   need({spot, bn, zone}) → 'clear' (η τωρινή έχει πρόβλημα: στεριά, χωρίς νερό, δεν φτάνει, απαγόρευση στη βολή ή στη γραμμή) | 'zone' (καθαρή αλλά έξω από τη ζώνη στόχου) | '' (τίποτα να προτείνει).
   Χωρίς ζώνη και χωρίς πρόβλημα δεν ξέρουμε τι είναι καλύτερο: σιωπή. */
function zoneFit(s,zn){ return !zn||!s||s.st!=='ok'?0:s.soft?s.hi>=zn.lo&&s.lo<=zn.hi?0.5:0:s.elo>=zn.lo&&s.ehi<=zn.hi?2:s.lo>=zn.lo&&s.hi<=zn.hi?1:s.hi>=zn.lo&&s.lo<=zn.hi?0.5:0; }   /* 2 = και με το σφάλμα του χάρτη, 1 = κατά τον χάρτη, 0,5 = ίσως (ένα μέρος της περιοχής) */
function need(o){ var s=o.spot, b=o.bn||{near:[]}; if(!s||b.hit&&b.hit.w==='me'||b.near.some(function(x){ return x.w!=='line'&&x.w!=='cast'; })) return ''; if(/^(land|nowater|short)$/.test(s.st)||b.hit||b.near.length) return 'clear'; return o.zone&&/^(ok|near|gap|coarse)$/.test(s.st)&&zoneFit(s,o.zone)<1?'zone':''; }
/* better(o) → αναζήτηση σε κομμάτια: {step(ms) → true όταν τελείωσε, res: {brg, m, turn, why: zone | clear, fit, spot} | null}. o: {lat, lon, acc, pier, C, at, zone, m, brg, why: από το need, list, gps}
   Κάθε 5° σε όλο τον κύκλο. Δεκτή μόνο αν και ±5°, ±10° δίπλα δεν έχουν στεριά ή απαγόρευση, πάνω από τη βεντάλια ±11° και τον δίσκο σφάλματος που ελέγχει ήδη η spot: θα ρίξει με το μάτι. Στη ζώνη πρέπει να πέφτουν και οι ±5°.
   Σειρά: «στη ζώνη» πριν από «ίσως»· λιγότερη στροφή ανά 15°· μεγαλύτερη βολή. Χωρίς ζώνη προτιμά κατεύθυνση με γνωστό βυθό, ως 45° πιο μακριά (μέτρηση μηχανικού σε 200 ακτές: αλλιώς το 94 % πέφτει ξυστά στην ακτή, χωρίς αριθμό).
   o.keep {brg, m}: η προηγούμενη πρόταση, μένει όσο ισχύει, για να μην πηδά με τον θόρυβο του GPS */
function better(o){ var S=5, N=72, w=where(o.C,o), pl=G.plane(o.lat,o.lon), near=(o.list||[]).filter(function(z){ return z.k!=='info'; }).map(function(z){ return prepBan(z,pl); }).filter(function(B){ var q=o.m+350; return B.R.length&&B.b[0]-B.m<q&&B.b[2]+B.m>-q&&B.b[1]-B.m<q&&B.b[3]+B.m>-q; }), M=[o.m], memo={}, cand=[], i, k, r={res:null,done:false}, best=null, at=0, d, now=0, NF=0.5;
  if(o.why==='zone'||o.zone) for(d=clean(o.m)-10;d>=Math.max(20,o.m/2);d-=10) M.push(d);
  for(i=0;i<=N/2;i++) for(k=i&&i<N/2?-1:1;k<2;k+=2) cand.push(k*i*S);
  var B0=o.brg, f0=o.why==='clear'&&spot({lat:o.lat,lon:o.lon,brg:o.brg,m:o.m,acc:o.acc,pier:o.pier,C:o.C,at:o.at,w:w}).st==='nowater'?face0({lat:o.lat,lon:o.lon,acc:o.acc,pier:o.pier,C:o.C,at:o.at,w:w}):null; if(f0) B0=f0.brg;   /* κοιτά στεριά: η «λιγότερη στροφή» θα έδινε βολή ξυστά στην ακτή, γι' αυτό μετρά από την ανοιχτή θάλασσα */
  function rel180(a){ return ((a%360)+540)%360-180; }
  function ev(t,m){ var g=G.norm360(B0+t), key=Math.round(G.norm360(t)/S)%N+'|'+m, e=memo[key]; if(e) return e; var s=spot({lat:o.lat,lon:o.lon,brg:g,m:m,acc:o.acc,pier:o.pier,C:o.C,at:o.at,w:w}), ok=/^(ok|near|gap|coarse)$/.test(s.st); if(ok&&near.length){ var b=bans({list:near,me:o,gps:o.gps,acc:Math.max(15,o.acc||10),brg:g,m:m,r:s.r}); ok=!b.hit&&!b.near.length; } return memo[key]={ok:ok,s:s,fit:zoneFit(s,o.zone)}; }
  function test(t,m,zone){ var e=ev(t,m), j; if(!e.ok||zone&&!(e.fit>now&&e.fit>=NF)) return null; for(j=-2;j<3;j++) if(j){ var q=ev(t+j*S,m); if(!q.ok||zone&&Math.abs(j)===1&&!(q.fit>=Math.min(1,e.fit))) return null; } return {brg:G.norm360(B0+t),m:m,t:t,turn:rel180(B0+t-o.brg),sea:!!f0,why:zone?'zone':'clear',fit:e.fit,spot:e.s}; }
  function bk(t){ return Math.max(0,Math.floor((Math.abs(t)-1e-9)/15)); } function key(c){ var z=c.why==='zone'; return [z?c.fit>=1?0:1:2,bk(c.t)+(z||c.spot.st==='ok'?0:3),-c.fit,-c.m,Math.abs(c.t)]; } function less(a,b){ var x=key(a), y=key(b), n; for(n=0;n<x.length;n++) if(x[n]!==y[n]) return x[n]<y[n]; return false; }
  r.step=function(ms){ var t0=Date.now(); if(NO[w.st]||!w.p) r.done=true; if(!r.done&&!at&&o.zone) now=zoneFit(spot({lat:o.lat,lon:o.lon,brg:o.brg,m:o.m,acc:o.acc,pier:o.pier,C:o.C,at:o.at,w:w}),o.zone); if(!r.done&&!at&&o.keep){ var kt=rel180(o.keep.brg-B0), kc=test(kt,o.keep.m,o.keep.why==='zone'); if(kc){ best=kc; r.done=true; } else memo={}; } while(!r.done){ if(at>=cand.length){ r.done=true; break; } var t=cand[at++]; if(best&&best.why==='zone'&&best.fit>=1&&bk(t)>bk(best.t)){ r.done=true; break; }
      if(o.zone) M.forEach(function(m){ var c=test(t,m,true); if(c&&(t||m!==o.m||f0)&&(!best||less(c,best))) best=c; }); if(o.why==='clear'&&(t||f0)&&(!best||best.why==='clear')){ var c0=test(t,o.m,false); if(c0&&(!best||less(c0,best))) best=c0; } if(!o.zone&&best&&bk(t)>key(best)[1]) r.done=true; if(Date.now()-t0>=ms) break; } if(r.done) r.res=best; return r.done; };
  return r; }
/* ---------- θάλασσα και καιρός (m-sect-shore-h) ----------
   ΠΟΤΕ «ασφαλές»: μόνο τι λέει η πρόγνωση και τι ξεπερνά όριο. Το κύμα είναι ΑΝΟΙΧΤΑ (σημαντικό ύψος του μοντέλου)· στην ακτή δεν βγαίνει αριθμός: η τοπική εκτίμηση έχει βγει χαμηλή, και το σπάσιμο στα βράχια δεν είναι ύψος κύματος.
   o: {hours: [{ms, wave, per, wind, gust, dir, code}] ανά ώρα, t: πότε ήρθε, now, lim: {wave, wind, gust} της κάρτας «Ακτή» ή null, sea: κατεύθυνση προς την ανοιχτή θάλασσα ή null}
   → {st: ok | old (πάνω από 6 ώρες: δεν κρίνει) | none, age ms, rows (τώρα, +3 … +12 και η κορυφή), top {ms, wave}, rise, storm {ms, now}, wave {ms, now, v, lim, own}, wind {ms, now, gust, v, on}, gap: λείπει κύμα στις επόμενες 6 ώρες, codeGap}
   Κοιτά ΚΑΘΕ ώρα, όχι μόνο όσες δείχνει ο πίνακας. Προειδοποίηση κύματος και ανέμου στις επόμενες 6 ώρες, καταιγίδα και άνοδος στις 12. */
/* κύμα, άνεμος, καταιγίδα κρίνονται σε όλο το 12ωρο και γράφουν την ώρα τους· το near (6 h) για «λείπουν ώρες» και για τον μέτριο άνεμο προς την ακτή, αλλιώς θα ήταν κίτρινο κάθε μέρα */
var SEA={H:3600000,near:6,far:12,old:21600000,rock:0.8,long:0.5,per:8,wind:18,gust:28,on:15,rise:0.2,storm:95};
function seaLim(h,lim){ var ind=h.per==null||h.per>=SEA.per?SEA.long:SEA.rock, own=lim&&lim.wave>0?+lim.wave:null; return own!=null&&own<=ind?{v:own,own:true}:{v:ind,own:false}; }   /* πάντα το μικρότερο από το δικό του και το ενδεικτικό· άγνωστη περίοδος = σαν μακρύ κύμα. Όριο Dinos 19/12: φουσκοθαλασσιά ≥ 10″. Η πρόγνωση δίνει τη ΜΕΣΗ περίοδο, περίπου 0,8 της κορυφής, άρα εδώ 8″ */
function sea(o){ var n=function(v){ return typeof v==='number'&&isFinite(v)?v:null; }, h0=Math.floor(o.now/SEA.H)*SEA.H, M={}, i, r={st:'none',age:null,rows:[],top:null,rise:false,storm:null,wave:null,wind:null,gap:false,codeGap:false}, L=o.lim||{}; if(!o.hours||!o.hours.length||!(o.t>0)) return r; r.age=Math.max(0,o.now-o.t); if(r.age>SEA.old){ r.st='old'; return r; } r.st='ok';
  o.hours.forEach(function(h){ M[Math.round(h.ms/SEA.H)*SEA.H]=h; });
  for(i=0;i<=SEA.far;i++){ var ms=h0+i*SEA.H, h=M[ms]||{}, q={ms:ms,i:i,wave:n(h.wave),per:n(h.per),wind:n(h.wind),gust:n(h.gust),dir:n(h.dir),code:n(h.code)}, l=seaLim(q,L), on=q.dir!=null&&n(o.sea)!=null&&Math.abs(((q.dir-o.sea)%360+540)%360-180)<=70; q.on=on; q.over=q.wave!=null&&Math.round(q.wave*10)/10>=l.v-1e-9;   /* με τον αριθμό που φαίνεται: «0,8 m» δίπλα σε όριο 0,8 χωρίς ⚠ μοιάζει με λάθος */ q.storm=q.code!=null&&q.code>=SEA.storm;
    if(q.storm&&!r.storm) r.storm={ms:ms,now:i===0,i:i}; if(q.code==null) r.codeGap=true; if(q.wave==null&&i<=SEA.near) r.gap=true; if(q.wave!=null&&(!r.top||q.wave>r.top.wave)) r.top={ms:ms,wave:q.wave,i:i};
    if(q.over&&!r.wave) r.wave={ms:ms,now:i===0,v:q.wave,lim:l.v,own:l.own,per:q.per};
    var gl=n(L.gust)>0?Math.min(+L.gust,SEA.gust):SEA.gust, wl=n(L.wind)>0?Math.min(+L.wind,SEA.wind):SEA.wind, g=q.gust!=null&&q.gust>=gl, w=q.wind!=null&&(q.wind>=wl||on&&i<=SEA.near&&q.wind>SEA.on); q.blow=g||w; if((g||w)&&r.wind){ var wv=r.wind.gust?q.gust:q.wind; if(wv!=null&&wv>=(r.wind.top?r.wind.top.v+1:r.wind.v+4)) r.wind.top={ms:ms,v:wv}; } if((g||w)&&!r.wind) r.wind={ms:ms,now:i===0,i:i,gust:g,v:g?q.gust:q.wind,on:on};
    r.rows.push(q); }
  var a=r.rows[0].wave; r.rise=!!(r.top&&r.top.i>0&&(a==null||r.top.wave>=a+SEA.rise)); r.now=r.rows[0]; r.show=r.rows.filter(function(q){ return q.i%3===0||r.top&&q.i===r.top.i||[r.storm,r.wave,r.wind].some(function(z){ return z&&z.ms===q.ms; }); }); r.hot=!!(r.storm&&r.storm.i<=2||r.wave&&r.wave.now||r.wind&&r.wind.now); return r; }
/* ---------- φως και στάθμη (m-sect-shore-i) · όλα σε ms UTC, χωρίς σήμα το φως ---------- */
var LT={set:-0.833,dark:-6,soon:90}, LV={warn:0.5,note:0.3,sec:1,wig:0.05,old:12*3600000,need:6};
function sunAlt(ms,lat,lon){ var d=ms/86400000+2440587.5-2451545, r=Math.PI/180, g=(357.529+0.98560028*d)*r, L=(280.459+0.98564736*d+1.915*Math.sin(g)+0.02*Math.sin(2*g))*r, e=(23.439-3.6e-7*d)*r, ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)), dec=Math.asin(Math.sin(e)*Math.sin(L)), H=(280.46061837+360.98564736629*d+lon)*r-ra; return Math.asin(Math.sin(lat*r)*Math.sin(dec)+Math.cos(lat*r)*Math.cos(dec)*Math.cos(H))/r; }
/* επόμενα 24ωρα περάσματα: set (δύση), dark (−6°), dawn (−6° ανεβαίνει), rise. ph: day / dusk (και χάραμα) / night. null = δεν γίνεται (βόρεια πλάτη) */
function light(now,lat,lon){ var r={ph:null,set:null,dark:null,dawn:null,rise:null}, st=300000, a=sunAlt(now,lat,lon), t, b, x=function(h){ return now+(t-now)-st+st*(h-a)/(b-a); }; r.ph=a>LT.set?'day':a>LT.dark?'dusk':'night'; for(t=now+st;t<=now+86400000;t+=st){ b=sunAlt(t,lat,lon); [['set',LT.set,-1],['dark',LT.dark,-1],['dawn',LT.dark,1],['rise',LT.set,1]].forEach(function(q){ if(r[q[0]]==null&&(q[2]<0?a>q[1]&&b<=q[1]:a<=q[1]&&b>q[1])) r[q[0]]=x(q[1]); }); a=b; } r.left=r.dark!=null&&(r.ph==='day'||r.ph==='dusk'&&(r.rise==null||r.dark<r.rise))?(r.dark-now)/60000:null; r.soon=r.left!=null&&r.left<=LT.soon; return r; }
/* στάθμη. Κάθε άνοδος (χαμηλό → επόμενο ψηλό) που ΑΡΧΙΖΕΙ μέσα στις 12 ώρες, ως το πραγματικό ψηλό της (δεδομένα ως 24 ώρες). up / lo / hi = η ΠΡΩΤΗ από 0,5 m και πάνω, ώστε να μην κρύβεται αυτή που γίνεται τώρα· big = η μεγαλύτερη. Κενό στα δεδομένα: ως εκεί */
function level(o){ var r={st:'none',up:0,lo:null,hi:null,big:null,dn:0,dnT:null,rng:null}, H=SEA.H, M={}, P=[], i, f=function(v){ return typeof v==='number'&&isFinite(v); }; if(!o.hours||!o.hours.length||!(o.t>0)||o.now-o.t>LV.old||o.t-o.now>LV.old) return r; o.hours.forEach(function(h){ if(f(h.v)) M[Math.round(h.ms/H)*H]=h.v; });
  var h0=Math.floor(o.now/H)*H, k=(o.now-h0)/H; if(!f(M[h0])||!f(M[h0+H])) return r; P.push({ms:o.now,v:M[h0]+(M[h0+H]-M[h0])*k}); for(i=1;i<=24;i++){ var t=h0+i*H, b=M[t], a=M[t-H], c=M[t+H]; if(!f(b)) break; var q={ms:t,v:b}; if(f(a)&&f(c)&&(b>a&&b>=c||b<a&&b<=c)){ var den=a-2*b+c, off=den?Math.max(-0.5,Math.min(0.5,0.5*(a-c)/den)):0; q={ms:Math.max(o.now,t+off*H),v:b-0.25*(a-c)*off}; } P.push(q); } if(P.length<=LV.need) return r;
  r.st='ok'; r.end=P[P.length-1].ms; r.short=r.end<o.now+(SEA.far-1)*H; var F=o.now+SEA.far*H, L=[], lo=P[0], hi=P[0], mn=P[0].v, mx=mn, put=function(){ if(hi.v>lo.v&&lo.ms<=F) L.push({lo:lo,hi:hi,up:hi.v-lo.v,open:hi===P[P.length-1]}); };   /* open: τα στοιχεία τελειώνουν ενώ ακόμη ανεβαίνει, δεν είναι ψηλό */ P.slice(1).forEach(function(q){ if(q.v>=hi.v) hi=q; else if(hi.v-q.v>LV.wig||q.v<lo.v){ put(); lo=hi=q; } if(q.ms<=F&&P[0].v-q.v>r.dn){ r.dn=P[0].v-q.v; r.dnT=q.ms; } mn=Math.min(mn,q.v); mx=Math.max(mx,q.v); }); put();
  var big=null, one=null; L.forEach(function(x){ if(!big||x.up>big.up) big=x; if(!one&&x.up>=LV.warn-1e-9) one=x; }); one=one||big; if(one){ r.up=one.up; r.lo=one.lo; r.hi=one.hi; r.open=one.open; } r.big=big&&one&&big.up>one.up+0.2?big:null; r.rng=mx-mn; r.warn=r.up>=LV.warn-1e-9; return r; }
function coastSide(C,w,b){ var v=G.vecOf(b,60); return coastDist(C,{x:w.p.x+v.x,y:w.p.y+v.y}); }
return {CFG:CFG,stand:stand,clean:clean,load:load,build:build,where:where,ray:ray,spot:spot,profile:profile,face:face,edges:edges,axis:axis,along:along,stepD:stepD,hand:hand,limit:limit,lineLim:lineLim,lineNear:lineNear,lineR:lineR,bans:bans,SEA:SEA,seaLim:seaLim,sea:sea,LT:LT,LV:LV,sunAlt:sunAlt,light:light,level:level,zoneFit:zoneFit,need:need,better:better,grKind:grKind,grFix:grFix,coastDist:coastDist};
});
