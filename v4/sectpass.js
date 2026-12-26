/* Alkyon · Τομή βυθού v3 · sectpass (m-sect-pass, 25/12/2026): η λογική του «Πέρασμα από στόχο» (brief v3 Μέρος Ε, Η6–Η10). Καθαρή, χωρίς DOM, αποθήκευση ή ρολόι.
   Στόχος = εκεί που ήταν η ΒΑΡΚΑ, όχι το ψάρι. Φάσεις: go (πήγαινε στην αφετηρία) → run (στο ντριφτ) → done (πέρασες).
   - Στη φάση go ΔΕΝ μετριέται ντριφτ: η επιστροφή με μηχανή μοιάζει με γρήγορο ντριφτ και θα έδινε ανάποδη αφετηρία. Η αφετηρία παγώνει τη στιγμή που ζητήθηκε.
   - «ΡΙΞΕ» (Dinos 25/12 10:50: όταν φτάνει η ΒΑΡΚΑ): μόνο από απόσταση ως τον στόχο (dropR), γιατί σε κοντή αφετηρία το «σταθερό» έρχεται μετά τον στόχο. Μία φορά ανά πέρασμα.
   - «Πέρασες»: η απόσταση μεγάλωσε passM πάνω από το ελάχιστο. Μέτρα και πλευρά μόνο όταν ξεπερνούν το σφάλμα E.
   Όλοι οι αριθμοί είναι υποθέσεις ώσπου να μετρηθούν στη θάλασσα. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{}, geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo);
  if(!geo) throw new Error('sectpass: λείπει sectgeo.js'); var X=factory(geo); if(node) module.exports=X; else { root.AKSectPass=X; if(root.AK) root.AK.sectPass=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
var CFG={dropR:15,passM:15,doneMax:60,nearM:10,accMax:10,offM:10,offSec:30,showSec:15,shallow:3,backMs:3000,sinkPerM:1.6,sinkMin:20,oldMin:20,atM:12,liveMax:2,fastKn:3,lateM:5,errMax:15,lag1:0.25,lag2:0.6,lagMax:40,areaR:15,areaN:3,areaMax:40};
function ll(p){ return !!p&&G.num(p.lat)&&G.num(p.lon); }
/* θέση της βάρκας sec δευτερόλεπτα πριν από το t, από το ίχνος fixes [{t, lat, lon, acc}]· χωρίς στίγμα μέσα σε backMs → null (ποτέ διορθωμένος στόχος από μακρινό στίγμα) */
function back(fixes,t,sec){ var w=t-sec*1000, b=null, d=Infinity; (fixes||[]).forEach(function(f){ var e=Math.abs(f.t-w); if(e<d&&ll(f)){ d=e; b=f; } }); return b&&d<=CFG.backMs?{lat:b.lat,lon:b.lon,acc:G.num(b.acc)?b.acc:null}:null; }
/* βύθιση για το μήκος της αφετηρίας: πίνακας ή, για άγνωστη αρματωσιά, αργή υπόθεση. Χωρίς βάθος δεν βγαίνει */
function sink(sec,z){ return sec>0?sec:z>0?Math.max(CFG.sinkMin,Math.round(z*CFG.sinkPerM)):null; }
/* στεριά / κενό / ρηχά από το a ως το b. at(la, lo) → {z, land} */
function line(at,a,b){ var m=G.dist(a.lat,a.lon,b.lat,b.lon), br=G.bearing(a.lat,a.lon,b.lat,b.lon), n=Math.max(1,Math.ceil(m/5)), i, w='ok'; for(i=0;i<=n;i++){ var p=G.dest(a.lat,a.lon,br,m*i/n), q=at(p.lat,p.lon); if(q.land) return 'land'; if(!(q.z>0)){ if(w==='ok') w='gap'; } else if(q.z<CFG.shallow) w='shallow'; } return w; }
/* E = σφάλμα της απόκλισης: και του στόχου και της βάρκας */
/* διάμεση θέση των τελευταίων sec δευτ.: το «πέρασες» είναι οριστικό, δεν βγαίνει από ένα άλμα στίγματος */
function mid(fixes,t,sec){ var L=(fixes||[]).filter(function(f){ return ll(f)&&t-f.t>=0&&t-f.t<=sec*1000; }), m=function(k){ var a=L.map(function(f){ return f[k]; }).sort(function(x,y){ return x-y; }), n=a.length; return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2; }; return L.length?{lat:m('lat'),lon:m('lon')}:null; }
/* ποιο ντριφτ δίνει την αφετηρία: το ζωντανό μόνο όταν συμφωνεί με το ντριφτ της στιγμής του στόχου (dref)· αλλιώς ίσως κινείσαι ήδη με μηχανή χωρίς να το δήλωσες. Χωρίς dref, ζωντανό ως liveMax kn */
function choose(live,dref,ageMin){ var L=live&&live.ok?live:null, S=dref&&dref.ok?dref:null; if(L&&S&&Math.abs(G.angDiff(L.dir,S.dir))<=45&&Math.max(L.kn,S.kn)/Math.min(L.kn,S.kn)<=1.8) return L; if(S&&ageMin>=0&&ageMin<=40){ var o={}, k; for(k in S) o[k]=S[k]; o.ageMin=Math.round(((S.ageMin||0)+ageMin)*10)/10; o.src='prev'; return o; }
  if(L&&!S&&L.kn<=CFG.liveMax) return L; return {ok:false,why:[!L&&live&&live.why&&live.why[0]||'need-drift']}; }
/* πόσο πίσω ίσως ήταν το δόλωμα στην τσιμπιά (m-sect-tilt, brief Ε3): ΜΟΝΟ για σχέδιο, ποτέ για «ΡΙΞΕ», αφετηρία ή «πέρασες» (brief Ζ). lt: 1 λίγο (~14°), 2 πολύ (~31°)· κάθετα και «αλλού» δεν σχεδιάζονται.
   at: {dir, z} της στιγμής της τσιμπιάς, ποτέ τα τωρινά. Πίσω = προς τα εκεί από όπου ήρθε η βάρκα */
function lag(lt,at){ var k=lt===1?CFG.lag1:lt===2?CFG.lag2:0; if(!k||!at||!G.num(at.dir)||!(at.z>0)) return null; var m=Math.round(Math.min(CFG.lagMax,k*at.z)); return m<2?null:{m:m,brg:(at.dir+180)%360}; }
/* η φορά ισχύει μόνο με ντριφτ μετρημένο ζωντανά τότε (όχι του προηγούμενου περάσματος), χωρίς μοτέρ */
function lagAt(d,z,quiet){ return !quiet&&d&&d.ok&&G.num(d.dir)&&z>0&&d.src==='live'?{dir:d.dir,z:z}:null; }
/* «Παραγωγική περιοχή» (m-sect-area, brief Ε9, Dinos 23/12 12:09): 3+ τσιμπιές που χωρούν σε κύκλο 15 m, από 2+ διαφορετικά ντριφτ (τρία καλάμια μαζί δεν είναι περιοχή), μία ανά ριξιά.
   M: [{id, lat, lon, z, t, acc, cast, nd, dref, ok}]· ok = έγινε σε ντριφτ, χωρίς μοτέρ, με φρέσκο στίγμα. Στόχος = κέντρο του μικρότερου κύκλου: για κύκλο, η ευθεία από το κέντρο δίνει τον περισσότερο χρόνο μέσα, με όποιο ντριφτ.
   Σε πολλές ομάδες: περισσότερα μέλη, μετά αυτή με την τελευταία τσιμπιά, μετά η πιο σφιχτή. acc = η ΧΕΙΡΟΤΕΡΗ των μελών: τρεις τσιμπιές δεν κάνουν το GPS ακριβέστερο */
function area(M){ var seen={}, L=(M||[]).filter(function(m){ if(!m||!m.ok||!m.cast||!ll(m)||!(m.acc>0&&m.acc<=CFG.accMax)||seen[m.cast]) return false; seen[m.cast]=1; return true; }).slice(-CFG.areaMax); if(L.length<CFG.areaN) return null;
  var pl=G.plane(L[0].lat,L[0].lon), P=L.map(function(m){ return pl.toXY(m.lat,m.lon); }), n=P.length, C=[], i, j, k, best=null, late=L.reduce(function(a,m){ return m.t>=a.t?m:a; },L[0]);
  function d(a,b){ return Math.sqrt((a.x-b.x)*(a.x-b.x)+(a.y-b.y)*(a.y-b.y)); }
  function circ(a,b,c){ var q=2*(a.x*(b.y-c.y)+b.x*(c.y-a.y)+c.x*(a.y-b.y)); if(Math.abs(q)<1e-6) return null; var A=a.x*a.x+a.y*a.y, Bq=b.x*b.x+b.y*b.y, Cq=c.x*c.x+c.y*c.y; return {x:(A*(b.y-c.y)+Bq*(c.y-a.y)+Cq*(a.y-b.y))/q,y:(A*(c.x-b.x)+Bq*(a.x-c.x)+Cq*(b.x-a.x))/q}; }
  for(i=0;i<n;i++) for(j=i+1;j<n;j++){ if(d(P[i],P[j])>2*CFG.areaR) continue; C.push({x:(P[i].x+P[j].x)/2,y:(P[i].y+P[j].y)/2}); for(k=j+1;k<n;k++){ if(d(P[i],P[k])>2*CFG.areaR||d(P[j],P[k])>2*CFG.areaR) continue; var c3=circ(P[i],P[j],P[k]); if(c3) C.push(c3); } }
  C.forEach(function(c){ var r=0, S=L.filter(function(m,q){ var e=d(c,P[q]); if(e<=CFG.areaR+1e-6){ r=Math.max(r,e); return true; } return false; }), nds={}; if(S.length<CFG.areaN) return; S.forEach(function(m){ nds[m.nd]=1; }); if(Object.keys(nds).length<2) return;
    var has=S.indexOf(late)>=0?1:0; if(!best||S.length>best.S.length||S.length===best.S.length&&(has>best.has||has===best.has&&r<best.r-1e-6)) best={S:S,r:r,c:c,has:has}; });
  if(!best) return null; var S=best.S, ce=pl.toLL(best.c.x,best.c.y), zs=S.map(function(m){ return m.z; }).filter(function(z){ return z>0; }).sort(function(a,b){ return a-b; }), last=S.reduce(function(a,m){ return m.t>=a.t?m:a; },S[0]);
  return {lat:ce.lat,lon:ce.lon,n:S.length,ids:S.map(function(m){ return m.id; }),acc:Math.max.apply(null,S.map(function(m){ return m.acc; })),z:zs.length?zs[Math.floor((zs.length-1)/2)]:null,last:last,nd0:Math.min.apply(null,S.map(function(m){ return m.nd; }))}; }
function errOf(errM,accT,acc){ var a=accT>0?accT:10, b=acc>0?acc:10; return Math.max(G.num(errM)?errM:0,Math.sqrt(a*a+b*b)); }
function make(tg){ var s={tg:tg,ph:'go',start:null,why:'',from:null,at0:null,min:null,said:0,offT:null,off:false,show:null,showT:null,miss:null,done:null};
  function rel(p){ return {m:G.dist(p.lat,p.lon,s.tg.lat,s.tg.lon),brg:G.bearing(p.lat,p.lon,s.tg.lat,s.tg.lon)}; }
  function reset(){ s.min=null; s.said=0; s.offT=null; s.off=false; s.show=null; s.showT=null; s.miss=null; s.done=null; }
  /* αφετηρία: st = sectcalc.start(...), at = βάθος χάρτη. Παγώνει ως το επόμενο go() */
  function go(st,at){ reset(); s.ph='go'; s.start=null; s.from=null; s.why=''; if(!st||!st.ok){ s.why=st&&st.why&&st.why[0]||'need-drift'; return s; }
    var a=G.dest(s.tg.lat,s.tg.lon,st.brg,st.m), w=line(at,a,s.tg); if(w!=='ok'){ s.why=w; return s; } s.start=st; s.from={lat:a.lat,lon:a.lon}; return s; }
  function run(){ reset(); s.ph='run'; return s; }
  /* φάση go: {st: 'start' | 'at' | 'far' | λόγος, m, brg} */
  function goView(p,acc){ if(!ll(p)) return {st:'nofix'}; var r=rel(p), q; if(!s.from) return {st:s.why||'need-drift',m:r.m,brg:r.brg}; q=G.dist(p.lat,p.lon,s.from.lat,s.from.lon); return {st:q<=Math.max(CFG.atM,acc||0)?'at':'start',m:q,brg:G.bearing(p.lat,p.lon,s.from.lat,s.from.lon)}; }
  /* φάση run, σε κάθε χτύπο. o: {p, acc, fresh, quiet (μοτέρ / άγκυρα / άλλη καρτέλα), pc (passCheck), next, now (ms GPS)} →
     {st: nofix | calc | near | maybe | miss | drop | on | done, m, missM, side, eta, off, ring (χτύπα ΤΩΡΑ, μία φορά)} */
  function tick(o){ if(s.ph==='done') return s.done; if(!o.fresh||!ll(o.p)||o.quiet){ s.offT=null; return {st:o.quiet?'quiet':'nofix'}; } var r=rel(o.p), acc=G.num(o.acc)?o.acc:99, pc=o.pc&&o.pc.ok?o.pc:null, E=errOf(pc&&pc.errM,s.tg.acc,o.acc), v={st:'calc',m:r.m,off:false,ring:false,E:E};
    var rm=ll(o.mid)?rel(o.mid):r; if(s.min==null||rm.m<s.min.m) s.min={m:rm.m};
    if((s.min.m<=CFG.doneMax||pc&&pc.passed)&&rm.m>s.min.m+Math.max(CFG.passM,2*errOf(null,s.tg.acc,o.acc))){ var sd=null; if(s.min.m>Math.max(CFG.nearM,E)&&pc&&G.num(pc.missM)) sd=pc.side; s.ph='done'; s.done={st:'done',missM:s.min.m,near:s.min.m<=Math.max(CFG.nearM,E),side:sd,E:E}; return s.done; }
    if(o.kn>CFG.fastKn){ v.st='fast'; return v; }   /* η μηχανή δουλεύει χωρίς να δηλώθηκε: ούτε «ΡΙΞΕ» ούτε πρόβλεψη */
    if(r.m<=CFG.dropR&&acc<=CFG.accMax&&errOf(null,s.tg.acc,o.acc)<=CFG.errMax){ if(!s.said&&o.next==='drop'&&rm.m<=s.min.m+CFG.lateM){   /* μόνο όσο πλησιάζεις (ή ως 5 m μετά το πιο κοντινό σημείο) */ s.said=1; s.saidT=o.now; v.ring=true; } v.st=s.said&&o.next==='drop'&&rm.m<=s.min.m+CFG.lateM?'drop':'on'; return v; }   /* περνώντας το πιο κοντινό σημείο ο τίτλος παύει να λέει «ΡΙΞΕ» */
    if(s.said){ v.st='on'; if(r.m>CFG.dropR+10) v.st='calc'; else return v; }
    if(!pc||pc.passed) return v; v.eta=pc.etaSec;
    /* η ένδειξη αλλάζει το πολύ κάθε showSec· η απώλεια στίγματος και το «ΡΙΞΕ» όχι */
    var k=E>25?'maybe':pc.missM<=CFG.nearM?'near':pc.missM>E?'miss':'maybe', mm=Math.round(pc.missM/5)*5, id=k+(k==='miss'?mm+pc.side:''); if(!s.show||(s.show.id!==id&&!(o.now-s.showT<CFG.showSec*1000&&o.now>=s.showT))){ s.show={id:id,k:k,mm:mm,side:pc.side}; s.showT=o.now; }
    if(!pc.early&&pc.missM-E>CFG.offM){ if(s.offT==null||o.now<s.offT) s.offT=o.now; if(o.now-s.offT>=CFG.offSec*1000) s.off=true; } else { s.offT=null; s.off=false; }
    v.st=s.show.k; v.missM=s.show.mm; v.side=s.show.side; v.off=s.off; s.miss={m:pc.missM,err:Math.round(E),side:pc.side}; return v; }
  return {s:s,go:go,run:run,goView:goView,tick:tick,rel:rel}; }
return {CFG:CFG,make:make,back:back,sink:sink,line:line,errOf:errOf,choose:choose,mid:mid,lag:lag,lagAt:lagAt,area:area};
});
