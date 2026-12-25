/* Alkyon · Τομή βυθού v3 · sectpoint (m-sect-aim, 25/12/2026, Dinos 23/12 και 25/12 10:50): η λογική της «Σκόπευσης» με το κινητό. Καθαρή, χωρίς DOM ή ρολόι.
   1. read(e, γωνία οθόνης): μία ένδειξη από event προσανατολισμού → {mag, acc, tilt} ή null. Μόνο απόλυτη πηγή (webkitCompassHeading ή absolute + alpha)· σχετικό alpha = άγνωστος βορράς → null.
      360 − alpha είναι η κατεύθυνση της ΚΟΡΥΦΗΣ του κινητού όσο δεν είναι όρθιο. Και οι δύο πηγές δίνουν ΜΑΓΝΗΤΙΚΟ βορρά· ο αληθινός βγαίνει με το sectmag.
   2. make(): φίλτρο και έλεγχος αξιοπιστίας. Από το γυροσκόπιο μόνο το μέτρο |ω|: οι άξονες δεν ορίζονται ίδια σε όλα τα κινητά. Αν η πυξίδα γύρισε περισσότερο απ' όσο στράφηκε το κινητό = παρεμβολή.
      ΔΕΝ πιάνει σταθερή απόκλιση (μέταλλο, μαγνητική θήκη): αυτό το ελέγχει μόνο ο ψαράς με τη στεριά.
   3. sweep(): 72 κατευθύνσεις, πού συναντά η καθεμία πρώτη φορά τη ζώνη. Καλή = υπάρχει ζώνη και στις ±band μοίρες (σφάλμα πυξίδας) και αρχίζει ως 1,25 × την ελάχιστη + 10 m. Κενό, στεριά ή αδρό κελί σταματά την ακτίνα.
   4. judge(): κατάσταση για μία κατεύθυνση, με υστέρηση 5° ώστε να μη χτυπά στο όριο. Όλα τα κατώφλια είναι υποθέσεις. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{}, geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo);
  if(!geo) throw new Error('sectpoint: λείπει sectgeo.js'); var X=factory(geo); if(node) module.exports=X; else { root.AKSectPoint=X; if(root.AK) root.AK.sectPoint=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
var CFG={tau:300,deadMs:2500,tiltMax:50,tiltBack:40,accMax:25,jump:15,jumpMs:1000,noise:12,noiseMs:1500,stillDeg:10,backMs:1500,lockFrom:700,lockTo:200,lockSpan:30,lagMs:600,okMs:900000,edge:12,edgeM:700,edgeMin:120,edgeK:1.25,band:10,R:200,step:5,N:72,holdDeg:5,checkM:15};
var D=Math.PI/180;
function n360(a){ return ((a%360)+360)%360; }
function diff(a,b){ return ((a-b+540)%360+360)%360-180; }   /* a ως προς b: θετικό = δεξιά */
function read(e,so){ if(!e) return null; var b=G.num(e.beta)?e.beta:0, g=G.num(e.gamma)?e.gamma:0, tilt=Math.acos(Math.max(-1,Math.min(1,Math.cos(b*D)*Math.cos(g*D))))/D, m, acc=null;
  if(G.num(e.webkitCompassHeading)){ m=e.webkitCompassHeading; acc=G.num(e.webkitCompassAccuracy)?e.webkitCompassAccuracy:null; } else if(e.absolute===true&&G.num(e.alpha)) m=360-e.alpha; else return null;
  return {mag:n360(m+(G.num(so)?so:0)),acc:acc,tilt:tilt}; }
/* διάμεσος γωνιών γύρω από τον κυκλικό μέσο */
function cmed(a){ if(!a.length) return null; var s=0, c=0; a.forEach(function(x){ s+=Math.sin(x*D); c+=Math.cos(x*D); }); var m=Math.atan2(s,c)/D, d=a.map(function(x){ return diff(x,m); }).sort(function(x,y){ return x-y; }), k=d.length>>1; return n360(m+(d.length%2?d[k]:(d[k-1]+d[k])/2)); }
function make(){ var S=[], W=[], f=null, lastW=null, badT=null, why='', tilted=false, t0=null;
  function turned(a,b){ var q=0, n=0, z=true; W.forEach(function(w){ if(w.w) z=false; if(w.t>a&&w.t<=b){ q+=w.w*w.dt; n++; } }); return n&&!z?q:null; }   /* ∫|ω|dt σε μοίρες· null = δεν υπάρχει γυροσκόπιο (ή δίνει πάντα ακριβώς 0) */
  function push(r,t){ if(!r) return; if(S.length&&t<=S[S.length-1].t) return; if(t0==null) t0=t; if(S.length&&t-S[S.length-1].t>CFG.deadMs){ S=[]; f=null; }
    var last=S[S.length-1]; S.push({t:t,h:r.mag,acc:r.acc,tilt:r.tilt}); while(S.length&&S[0].t<t-2500) S.shift(); if(f==null) f=r.mag; else f=n360(f+diff(r.mag,f)*(1-Math.exp(-(t-last.t)/CFG.tau)));
    tilted=r.tilt>(tilted?CFG.tiltBack:CFG.tiltMax); if(r.acc!=null&&(r.acc<0||r.acc>CFG.accMax)) bad('acc',t);
    /* πυξίδα που γύρισε χωρίς να στραφεί το κινητό */
    var A=null, i; for(i=S.length-1;i>=0;i--){ if(t-S[i].t>CFG.jumpMs) break; A=S[i]; } if(A&&A.t<t){ var tr=turned(A.t-CFG.lagMs,t)   /* η πυξίδα καθυστερεί ως ~0,3 s πίσω από το γυροσκόπιο: χωρίς αυτό κάθε γρήγορη στροφή έβγαινε «Παρεμβολές» */, lim=tr==null?null:tr/Math.max(0.5,Math.cos(Math.min(60,r.tilt)*D))+CFG.jump; if(lim!=null&&Math.abs(diff(r.mag,A.h))>lim) bad('mag',t); }
    var Q=S.filter(function(q){ return q.t>=t-CFG.noiseMs; }); if(Q.length>=8&&t-Q[0].t>CFG.noiseMs*0.7){ var tn=turned(t-CFG.noiseMs-CFG.lagMs,t); if(tn!=null&&tn<CFG.stillDeg){ var md=cmed(Q.map(function(q){ return q.h; })), v=0; Q.forEach(function(q){ var x=diff(q.h,md); v+=x*x; }); if(Math.sqrt(v/Q.length)>CFG.noise) bad('mag',t); } } }
  function bad(w,t){ badT=t; why=w; }
  function gyro(w,t){ if(!G.num(w)) return; var dt=lastW!=null?Math.min(0.25,Math.max(0,(t-lastW)/1000)):0; lastW=t; W.push({t:t,w:Math.abs(w),dt:dt}); while(W.length&&W[0].t<t-2500) W.shift(); }
  function get(t){ var L=S[S.length-1]; if(!L) return {st:t0==null?'wait':'dead'}; if(t-L.t>CFG.deadMs) return {st:'dead'}; if(tilted) return {st:'tilt',tilt:L.tilt}; if(badT!=null&&t-badT<CFG.backMs) return {st:'bad',why:why}; return {st:'ok',mag:f,band:Math.max(CFG.band,Math.min(CFG.accMax,L.acc>0?L.acc:0)),gyro:W.length>0}; }
  /* κλείδωμα: η διάμεσος 0,2–0,7 s ΠΡΙΝ από την αφή (το πάτημα κουνά το κινητό)· null αν εκείνη την ώρα γυρνούσε γρήγορα */
  function lock(t){ var Q=S.filter(function(q){ return q.t>=t-CFG.lockFrom&&q.t<=t-CFG.lockTo; }); if(Q.length<2) return null; for(var g=1;g<Q.length;g++) if(Q[g].t-Q[g-1].t>300) return null; var m=cmed(Q.map(function(q){ return q.h; })), mx=0; Q.forEach(function(q){ mx=Math.max(mx,Math.abs(diff(q.h,m))); }); return mx*2>CFG.lockSpan?null:m; }
  return {push:push,gyro:gyro,get:get,lock:lock,reset:function(){ S=[]; W=[]; f=null; lastW=null; badT=null; tilted=false; t0=null; }}; }
/* o: lat, lon, zone, at(la,lo) → {z, land, fine}, band. ent[i] = μέτρα ως τη ζώνη ή null, end[i] = 'land' | 'gap' | 'coarse' | '' και endM */
function sweep(o){ var N=CFG.N, ent=[], end=[], endM=[], good=[], i, d, k, q0=o.at(o.lat,o.lon), zn=o.zone, inz=function(z){ return z>=zn.lo&&z<=zn.hi; }, inside=!!(zn&&q0.z>0&&inz(q0.z)), b=Math.max(1,Math.round((o.band||CFG.band)*N/360)), min=Infinity, any=false, land=null;
  for(i=0;i<N;i++){ ent[i]=null; end[i]=''; endM[i]=null; good[i]=false; for(d=CFG.step;d<=CFG.R;d+=CFG.step){ var p=G.dest(o.lat,o.lon,i*360/N,d), q=o.at(p.lat,p.lon); if(q.land||!(q.z>0)||!q.fine){ end[i]=q.land?'land':!(q.z>0)?'gap':'coarse'; endM[i]=d; if(q.land&&(land==null||d<land)) land=d; break; } if(zn&&ent[i]==null&&inz(q.z)){ ent[i]=d; any=true; } } }
  if(zn&&!inside&&any){ var ok=[]; for(i=0;i<N;i++){ ok[i]=ent[i]!=null; for(k=-b;ok[i]&&k<=b;k++) if(ent[(i+k+N)%N]==null) ok[i]=false; if(ok[i]) min=Math.min(min,ent[i]); } for(i=0;i<N;i++) good[i]=ok[i]&&ent[i]<=1.25*min+10; }
  return {ent:ent,end:end,endM:endM,good:good,inside:inside,any:any,arc:good.indexOf(true)>=0,zone:!!zn,land:land,lat:o.lat,lon:o.lon,fine:!!q0.fine&&q0.z>0}; }
function idx(b){ return Math.round(n360(b)/360*CFG.N)%CFG.N; }
/* κοντινότερη κατεύθυνση του συνόλου T· προτίμηση στην πιο κοντινή ΣΤΡΟΦΗ */
function near(T,b){ var best=null, i; for(i=0;i<T.length;i++){ if(!T[i]) continue; var d=diff(i*360/T.length,b); if(best==null||Math.abs(d)<Math.abs(best)) best=d; } return best; }
/* st: free (χωρίς ζώνη) · inside · none · good · see {m, turn} · narrow {m} · turn {turn} · land {m}. was = η προηγούμενη κατάσταση (υστέρηση) */
function judge(S,b,was){ var i=idx(b), m=S.ent[i], land=S.end[i]==='land'?S.endM[i]:null; if(!S.zone) return {st:land!=null?'land':'free',land:land}; if(S.inside) return {st:'inside',land:land}; if(!S.any) return {st:'none',land:land,end:S.end[i],endM:S.endM[i]};
  if(S.arc){ var g=near(S.good,b), lim=180/CFG.N+(was==='good'?CFG.holdDeg:0); if(Math.abs(g)<=lim) return {st:'good',m:m!=null?m:S.ent[idx(b+g)],land:land}; g+=g>0?5:-5; if(m!=null) return {st:'see',m:m,turn:g,land:land}; return {st:'turn',turn:g,land:land}; }
  if(m!=null) return {st:'narrow',m:m,land:land}; return {st:'turn',turn:near(S.ent.map(function(x){ return x!=null; }),b),narrow:true,land:land}; }
/* στεριά ως max μέτρα για τον έλεγχο της πυξίδας: {m (πιο κοντινή), edges:[μοίρες όπου υπάρχει ΑΛΗΘΙΝΗ άκρη]}. Χωρίς άκρη δεν ελέγχεται τίποτα.
   Ίσια ακτή δεν έχει άκρη: εκεί που την κόβει το όριο του 1 km η απόσταση διπλασιάζεται από ακτίνα σε ακτίνα. Σε κάβο ή μύτη μένει περίπου ίδια → αυτό ξεχωρίζει το ένα από το άλλο */
function coast(at,lat,lon,max){ var L=[], best=null, E=[], N=CFG.N, i, d; for(i=0;i<N;i++){ L[i]=null; for(d=10;d<=max;d+=d<300?10:25){ var p=G.dest(lat,lon,i*360/CFG.N,d); if(at(p.lat,p.lon).land){ L[i]=d; if(best==null||d<best) best=d; break; } } } for(i=0;i<N;i++){ var a=L[i], b=L[(i+1)%N]; if(a==null&&b==null) continue; if(a!=null&&b!=null&&Math.max(a,b)<2*Math.min(a,b)+20) continue;   /* κοντινός κάβος μπροστά από μακρινή στεριά είναι κι αυτός άκρη */ var s=b==null||a!=null&&a<b?-1:1, i0=a!=null?i:i+1, at2=function(k){ return L[((i0+s*k)%N+N)%N]; }, fit=function(k){ var q=at2(k), r=at2(k+1); return q!=null&&q<=CFG.edgeM&&(r==null||q<=r*CFG.edgeK+10); }; if(fit(0)) E.push(n360((i+0.5)*360/N)); else if(at2(1)!=null&&at2(0)>1.8*at2(1)&&fit(1)) E.push(n360((i+0.5+s)*360/N)); }   /* μία ακτίνα που ξύνει το πλάι του κάβου βρίσκει στεριά αργά: κοιτάμε και την επόμενη. Γεωμετρία ίσιας ακτής: για άκρη ως 700 m ο λόγος δύο διπλανών ακτίνων είναι πάντα πάνω από 1,29 */ var near=best!=null&&best<CFG.edgeMin; if(near) E=[]; return {m:E.length?best:null,edges:E,near:near}; }   /* πιο κοντά από 120 m τα κελιά του χάρτη (~22 m) φτιάχνουν ψεύτικες άκρες σε ίσια ακτή (28–98 % σε προσομοίωση) */
function onEdge(C,b){ return C.edges.some(function(e){ return Math.abs(diff(e,b))<=CFG.edge; }); }
function sweepDue(S,o){ return !S||S.key!==o.key||G.dist(S.lat,S.lon,o.lat,o.lon)>CFG.checkM; }
return {CFG:CFG,read:read,make:make,sweep:sweep,sweepDue:sweepDue,coast:coast,onEdge:onEdge,judge:judge,diff:diff,cmed:cmed,n360:n360};
});
