/* Alkyon · Τομή βυθού v3 · sectcast (m-sect-cast, 25/12/2026, Dinos 10:50 / 11:37): η λογική της καρτέλας «Ρίψη» από σκάφος. Καθαρή, χωρίς DOM ή αποθήκευση.
   Δεν ξέρουμε πού θα πέσει ακριβώς η βολή: θέση ±GPS, μήκος ±15 %, κατεύθυνση ±~11° (ο ψαράς δεν ρίχνει με μοιρογνωμόνιο, ο αέρας δεν υπολογίζεται). Γι' αυτό το βάθος διαβάζεται σε
   ΔΙΣΚΟ γύρω από το σημείο (17 σημεία) και βγαίνει ως εύρος όταν ο βυθός αλλάζει. «Πιθανότατα στη ζώνη» μόνο όταν χωρά ολόκληρος ο δίσκος ΜΑΖΙ με το σφάλμα του χάρτη (elo–ehi), «κατά τον χάρτη» όταν χωρά μόνο χωρίς το σφάλμα, αλλιώς «ίσως».
   Στεριά στη διαδρομή ή στον δίσκο, κενό του χάρτη, αδρό κελί → κανένα βάθος. Βράχια που δεν έχει ο χάρτης δεν φαίνονται. Όλα τα ποσοστά είναι υποθέσεις. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{}, geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo);
  if(!geo) throw new Error('sectcast: λείπει sectgeo.js'); var X=factory(geo); if(node) module.exports=X; else { root.AKSectCast=X; if(root.AK) root.AK.sectCast=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
var CFG={min:10,max:150,lenK:0.15,dirK:0.2,flat:4,edgeMin:10,step:4,aimR:200,aimN:24,aimStep:5};
function clean(m){ m=Math.round(m/5)*5; return G.num(m)&&m>=CFG.min&&m<=CFG.max?m:null; }
function radius(m,acc){ var a=G.num(acc)&&acc>0?acc:10; return Math.sqrt(a*a+CFG.lenK*m*CFG.lenK*m+CFG.dirK*m*CFG.dirK*m); }
/* at(la, lo) → {z, land, fine, err}: z null = ο χάρτης δεν έχει τιμή. Γυρίζει {st: ok | land | gap | coarse, z, lo, hi, r} */
function spot(o){ var r=radius(o.m,o.acc), pts=[[0,0]], i, d, p, q, lo=Infinity, hi=-Infinity, z0=null, hole=false, elo=Infinity, ehi=-Infinity, er; for(d=CFG.step;d<o.m;d+=CFG.step){ p=G.dest(o.lat,o.lon,o.brg,d); q=o.at(p.lat,p.lon); if(q.land) return {st:'land',d:d,r:r}; if(!(q.z>0)) hole=true; }
  for(i=0;i<8;i++){ pts.push([i*45,r/2]); pts.push([i*45,r]); } var c=G.dest(o.lat,o.lon,o.brg,o.m), gap=hole, coarse=false;
  for(i=0;i<pts.length;i++){ p=pts[i][1]?G.dest(c.lat,c.lon,pts[i][0],pts[i][1]):c; q=o.at(p.lat,p.lon); if(q.land) return {st:'land',near:true,r:r}; if(!(q.z>0)){ gap=true; continue; } if(!q.fine) coarse=true; if(!i) z0=q.z; er=q.err>0?q.err:0; lo=Math.min(lo,q.z); hi=Math.max(hi,q.z); elo=Math.min(elo,q.z-er); ehi=Math.max(ehi,q.z+er); }
  if(gap||z0==null) return {st:'gap',r:r}; if(coarse) return {st:'coarse',r:r}; return {st:'ok',z:z0,lo:lo,hi:hi,elo:elo,ehi:ehi,r:r,wide:hi-lo>CFG.flat}; }
/* κομμάτια της γραμμής μέσα στη ζώνη, από την τομή P [{d, z}] (μόνο μπροστά). Το κενό κόβει το κομμάτι· gapAt = πρώτο κενό */
function zones(P,zn){ var out=[], cur=null, gapAt=null; P.forEach(function(p){ if(p.d<=0) return; if(p.z==null){ if(gapAt==null) gapAt=p.d; cur=null; return; } if(p.z>=zn.lo&&p.z<=zn.hi){ if(cur) cur[1]=p.d; else out.push(cur=[p.d,p.d]); } else cur=null; }); return {seg:out,gapAt:gapAt}; }
/* πού πέφτει η βολή ως προς τη ζώνη: in | chart | maybe | before {dm, a} | after {dm} | edge | none. Απόσταση μικρότερη από το σφάλμα της βολής δεν γράφεται ποτέ ως μέτρα */
function rel(o){ var s=o.spot, zn=o.zone, Z=zones(o.P,zn), b=null, a=null, e; if(s.soft&&s.hi>=zn.lo&&s.lo<=zn.hi) return {st:'maybe'};   /* δορυφόρος, ή δικό του που δεν ξέρει όλο τον δίσκο της βολής: ποτέ πάνω από «ίσως» */ if(s.elo>=zn.lo&&s.ehi<=zn.hi) return {st:'in'}; if(s.lo>=zn.lo&&s.hi<=zn.hi) return {st:'chart'}; if(s.hi>=zn.lo&&s.lo<=zn.hi) return {st:'maybe'};
  Z.seg.forEach(function(q){ if(q[0]>o.m){ if(!b) b=q; } else if(q[1]<o.m) a=q; }); e=Math.max(CFG.edgeMin,s.r);
  if(b&&(!a||b[0]-o.m<=o.m-a[1])) return b[0]-o.m<e?{st:'edge'}:{st:'before',dm:Math.round((b[0]-o.m)/5)*5,a:b[0]}; if(a) return o.m-a[1]<e?{st:'edge'}:{st:'after',dm:Math.round((o.m-a[1])/5)*5}; return {st:'none',gap:Z.gapAt}; }
return {CFG:CFG,clean:clean,radius:radius,spot:spot,zones:zones,rel:rel};
});
