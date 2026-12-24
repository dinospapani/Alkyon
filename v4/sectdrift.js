/* Alkyon · m-sect-drift-core (24/12/2026, brief m-sect-core Βήμα 2, Dinos 23/12 22:10 και 24/12 16:48 «Ναι σε όλα»): εκτίμηση ντριφτ.
   Καθαρή λογική, χωρίς DOM, GPS ή οθόνη. ΔΕΝ φορτώνεται ακόμη από την εφαρμογή. Όλοι οι αριθμοί είναι στο sectcfg.js (υποθέσεις).
   Κανόνες (έλεγχος κανόνα 18, 23–24/12):
   1. Μόνο από ΘΕΣΕΙΣ. Η ταχύτητα και η πορεία που δίνει η συσκευή δεν χρησιμοποιούνται ποτέ (σε 0,3–1 kn είναι θόρυβος).
   2. Το πιο ΜΑΚΡΥ καθαρό παράθυρο (ως maxSec), όχι το πιο κοντό: με το κοντό μια ακίνητη βάρκα έβγαινε «σταθερή» 24–52 % των φορών.
   3. «stable» μόνο όταν η μετατόπιση πάνω στην προσαρμοσμένη ευθεία περνά την πύλη, η ταχύτητα το κατώφλι, τα δύο μισά του παραθύρου
      συμφωνούν και η αβεβαιότητα κατεύθυνσης είναι μικρή· με υστέρηση και χρόνο αναμονής, για να μην τρεμοπαίζει.
   4. Το παράθυρο κόβεται σε: «Έσβησα» (off), ταχύτητα μηχανής, «Μοτέρ πλώρης» ON / OFF, μεγάλο κενό στιγμάτων.
   5. Με μοτέρ πλώρης (σημάδι ή τρόπος «motor») ή μηχανή ρελαντί με ταχύτητα (τρόπος «gear») ποτέ «stable»: αυτό που μετριέται δεν είναι ντριφτ.
      Η πλωτή άγκυρα («drogue») μετριέται κανονικά και η έξοδος γράφει τον τρόπο. Κάθε αλλαγή τρόπου κόβει το παράθυρο.
   6. Όσο είναι «stable», τα τελευταία chgSec συγκρίνονται με το μακρύ παράθυρο· μεγάλη διαφορά = νέο παράθυρο από εκεί.
   ΠΡΟΣΟΧΗ, δεν λύνεται εδώ: βάρκα που γυρίζει στην ΑΓΚΥΡΑ (τόξο 20–50 m, περίοδος 3–5 λεπτά) βγαίνει «stable» 0,4–1 kn στο 10–28 % του χρόνου
   (προσομοίωση ελέγχου 24/12). Όποιος καλεί τον εκτιμητή δηλώνει setMode('anchor') όταν η βάρκα είναι δεμένη· η οθόνη ντριφτ δεν ανοίγει σε άγκυρα.
   Το dirErr είναι περίπου 1 σ (το αληθινό σφάλμα είναι μέσα του στο 63–90 % του χρόνου, μέσα στο διπλάσιο στο 88–98 %)· σε ντριφτ που στρίβει
   αργά (1° / 10 s) το παράθυρο 300 s μένει ~15° πίσω. Κοντά στο κατώφλι η ταχύτητα βγαίνει ψηλή (× 1,1–1,3 στα 0,2–0,3 kn).
   Όρια: η αναίρεση («undo») ισχύει μόνο στην αναπαραγωγή αρχείου (run), όχι ζωντανά· ο τρόπος που δηλώνεται στο τέλος της καταγραφής (info) δεν
   διαβάζεται ακόμη από το run. Το GPS δίνει κίνηση ως προς τον βυθό: πόσο από αυτήν είναι αέρας και πόσο ρεύμα ΔΕΝ το ξέρει (αφορά το «ρίξε εδώ»).
   Καταστάσεις: none (κανένα στίγμα) · settling (η βάρκα ακόμη τσουλά) · estimating («Υπολογίζω ντριφτ…») · stable · lost (χάθηκαν τα στίγματα).
   Γωνίες: ΑΛΗΘΗΣ βορράς, κατεύθυνση ΠΡΟΣ την οποία πάει η βάρκα. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{},
    geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo), trk=node?require('./sectrack.js'):(root.AKSectTrack||A.sectTrack), cfg=node?require('./sectcfg.js'):(root.AKSectCfg||A.sectCfg);
  if(!geo||!trk||!cfg) throw new Error('sectdrift: λείπουν sectgeo.js / sectrack.js / sectcfg.js (φορτώνονται πρώτα)'); var D=factory(geo,trk,cfg);
  if(node) module.exports=D; else { root.AKSectDrift=D; if(root.AK) root.AK.sectDrift=D; } })(this,function(G,T,CFG){
'use strict';
var R2D=180/Math.PI;
/* ελάχιστα τετράγωνα x(s), y(s) → ταχύτητα (m/s) και υπόλοιπα (m). p: [{s,x,y}], s σε δευτερόλεπτα */
function fit(p){ var n=p.length, i, d, st=0, sx=0, sy=0; if(n<3) return null;
  for(i=0;i<n;i++){ st+=p[i].s; sx+=p[i].x; sy+=p[i].y; }
  var tm=st/n, xm=sx/n, ym=sy/n, stt=0, stx=0, sty=0;
  for(i=0;i<n;i++){ d=p[i].s-tm; stt+=d*d; stx+=d*(p[i].x-xm); sty+=d*(p[i].y-ym); }
  if(!(stt>0)) return null;
  var vx=stx/stt, vy=sty/stt, res=new Array(n), ss=0, rx, ry;
  for(i=0;i<n;i++){ d=p[i].s-tm; rx=p[i].x-xm-vx*d; ry=p[i].y-ym-vy*d; res[i]=Math.sqrt(rx*rx+ry*ry); ss+=res[i]*res[i]; }
  return {vx:vx,vy:vy,rms:Math.sqrt(ss/n),n:n,res:res}; }
/* το ίδιο, αφού πεταχτούν τα στίγματα που είναι πολύ μακριά από την ευθεία (ένα πέρασμα· ποτέ πάνω από το 40 % των στιγμάτων) */
function rfit(p,c){ var f=fit(p); if(!f) return null;
  var s=f.res.slice().sort(function(a,b){ return a-b; }), lim=Math.max(c.madMinM,c.madK*1.4826*s[Math.floor(s.length/2)]), q=[], i;
  for(i=0;i<p.length;i++) if(f.res[i]<=lim) q.push(p[i]);
  if(q.length===p.length||q.length<3||q.length<0.6*p.length) return f;
  var g=fit(q); return g||f; }
/* εκτίμηση πάνω στα τελευταία W δευτερόλεπτα των p (s ≤ 0, το νεότερο στίγμα στο 0). null όταν το παράθυρο δεν καλύπτεται. */
function calc(p,W,c){ var i=0, n=p.length; while(i<n&&p[i].s<-W) i++; var w=p.slice(i); if(w.length<c.minFix) return null;
  var span=w[w.length-1].s-w[0].s; if(span<c.cover*W) return null;
  for(i=1;i<w.length;i++) if(w[i].s-w[i-1].s>c.gapFrac*W) return null;   /* μια τρύπα μεγαλύτερη από το gapFrac του παραθύρου: δεν είναι κάλυψη */
  var f=rfit(w,c); if(!f||!isFinite(f.vx)||!isFinite(f.vy)) return null;
  var mid=w[0].s+span/2, a=[], b=[]; for(i=0;i<w.length;i++) (w[i].s<mid?a:b).push(w[i]);
  var fa=rfit(a,c), fb=rfit(b,c), v=Math.sqrt(f.vx*f.vx+f.vy*f.vy), dv=(fa&&fb)?Math.sqrt((fa.vx-fb.vx)*(fa.vx-fb.vx)+(fa.vy-fb.vy)*(fa.vy-fb.vy)):Infinity;
  var ac=[]; for(i=0;i<w.length;i++) if(w[i].a!=null) ac.push(w[i].a); ac.sort(function(u,z){ return u-z; });
  var sv=Math.max(dv/2,c.errK*f.rms/span);   /* εμπειρική αβεβαιότητα του διανύσματος ταχύτητας (m/s) */
  return {winSec:span,n:w.length,vx:f.vx,vy:f.vy,ms:v,kn:G.kn(v),dir:G.vecBearing(f.vx,f.vy),distM:v*span,rel:v>1e-9?dv/v:Infinity,
    dirErr:v>1e-9?Math.atan2(sv,v)*R2D:90,knErr:G.kn(sv),sv:sv,rms:f.rms,acc:ac.length?ac[Math.floor(ac.length/2)]:null}; }
function r1(x){ return Math.round(x*10)/10; }
function r2(x){ return Math.round(x*100)/100; }
var ZERO_OK={settleOffSec:1,settleEngSec:1,settleMotorSec:1,holdInSec:1,holdOutSec:1,madMinM:1,chgHoldSec:1};
var MODES={free:1,drogue:1,motor:1,gear:1,anchor:1};   /* ελεύθερο · πλωτή άγκυρα (μετριέται κανονικά, με ετικέτα) · μοτέρ πλώρης · μηχανή ρελαντί με ταχύτητα · αγκυροβολημένη (τα τρία τελευταία: ποτέ «stable») */
function estimator(opt){ var c={}, k; for(k in CFG.drift) c[k]=CFG.drift[k];
  for(k in (opt||{})) if(k in c&&G.num(opt[k])&&(opt[k]>0||(opt[k]===0&&ZERO_OK[k]))) c[k]=opt[k];   /* άκυρη, αρνητική ή άγνωστη ρύθμιση αγνοείται */
  var tr=T.tracker({keepMs:(c.maxSec+60)*1000,maxAcc:c.maxAcc,gapMs:c.gapCutMs});
  var from=-Infinity, settleT=-Infinity, cutWhy='', motor=false, mode='free', st='none', okSince=null, badSince=null, chgSince=null, lastEval=-Infinity, cur=null, why=['nofix'], had=false, pend=null, prev=null, rejT=null, regainT=-Infinity;
  function cut(t,settleSec,w){ from=t+settleSec*1000; settleT=from; cutWhy=w; okSince=null; badSince=null; chgSince=null; cur=null; st=settleSec>0?'settling':'estimating'; why=[w]; lastEval=-Infinity; }
  /* σημάδια του χρήστη, στον χρόνο των στιγμάτων (GPS)· χωρίς t: στο νεότερο στίγμα· ποτέ στο μέλλον. Πριν από το πρώτο στίγμα το σημάδι κρατιέται
     και εφαρμόζεται στο πρώτο στίγμα. Άγνωστο σημάδι, ή «Μοτέρ OFF» με το μοτέρ ήδη σβηστό, αγνοείται (false).
     Οι αναμονές προστίθενται: «Έσβησα» αμέσως μετά από ταχύτητα μηχανής περιμένει όσο η βάρκα ακόμη τρέχει και μετά settleEngSec. */
  function mark(kind,t){ var L=tr.last(), act=null;
    if(kind==='off') act=[c.settleOffSec,'settle-off'];
    else if(kind==='motor_on'||(kind==='motor'&&!motor)){ motor=true; act=[0,'motor']; }
    else if((kind==='motor_off'||kind==='motor')&&motor){ motor=false; act=[c.settleMotorSec,'settle-motor']; }
    if(!act) return false;
    if(!L){ pend=pend&&pend[0]>act[0]?pend:act; return true; }
    cut(G.num(t)?Math.min(t,L.t):L.t,act[0],act[1]); return true; }
  /* αλλαγή τρόπου κόβει πάντα το παράθυρο: στίγματα με πλωτή άγκυρα ή μοτέρ δεν ανακατεύονται με ελεύθερο ντριφτ */
  function setMode(m){ m=MODES[m]?m:'free'; if(m!==mode){ mode=m; var L=tr.last(); if(L) cut(L.t,(m==='free'||m==='drogue')?c.settleMotorSec:0,'mode'); else if(!pend) pend=[0,'mode']; } return mode; }
  function blocked(){ return motor||mode==='motor'||mode==='gear'||mode==='anchor'; }
  /* ταχύτητα μηχανής: το παράθυρο engSec σε δύο χρονικά μισά· η ταχύτητα ΜΕΣΑ σε κάθε μισό (αρχή → τέλος του, μέσος όρος ως 3 στιγμάτων στην κάθε
     άκρη) πρέπει να είναι πάνω από engKn ΚΑΙ στα δύο. Ένα άλμα του GPS (25 m μια φορά) πέφτει μόνο σε ένα μισό και δεν μοιάζει με μηχανή·
     δουλεύει και με ένα στίγμα ανά 5–6 s (2 στίγματα σε κάθε μισό). */
  function legKn(h){ var n=h.length, m=Math.min(3,Math.floor(n/2)), i, a=[0,0,0], b=[0,0,0]; if(n<2) return 0;
    for(i=0;i<m;i++){ a[0]+=h[i].lat; a[1]+=h[i].lon; a[2]+=h[i].t; b[0]+=h[n-1-i].lat; b[1]+=h[n-1-i].lon; b[2]+=h[n-1-i].t; }
    var dt=(b[2]-a[2])/m/1000; return dt>0?G.kn(G.dist(a[0]/m,a[1]/m,b[0]/m,b[1]/m)/dt):0; }
  function engine(now){ var w=tr.window(c.engSec,now), n=w.length, i=0; if(n<4) return false;
    var span=w[n-1].t-w[0].t, mid=w[0].t+span/2; if(span<c.engSec*500) return false;
    while(i<n&&w[i].t<mid) i++;
    return legKn(w.slice(0,i))>c.engKn&&legKn(w.slice(i))>c.engKn; }
  function evaluate(now){ lastEval=now;
    if(engine(now)){ cut(now,c.settleEngSec,'settle-engine'); return; }
    if(now<settleT){ st='settling'; why=[cutWhy]; cur=null; return; }
    var lo=Math.max(from,now-c.maxSec*1000), all=tr.all(), i=0; while(i<all.length&&all[i].t<lo) i++;
    var use=all.slice(i), avail=use.length?(now-use[0].t)/1000:0;
    if(use.length<c.minFix||avail<c.minSec*c.cover){ st='estimating'; why=['short']; cur=null; okSince=null; return; }
    var pl=G.plane(use[use.length-1].lat,use[use.length-1].lon), p=use.map(function(f){ var q=pl.toXY(f.lat,f.lon); return {s:(f.t-now)/1000,x:q.x,y:q.y,a:f.acc}; });
    var stable=st==='stable', relMax=stable?c.halfRelOut:c.halfRelIn, e=null, W, top=Math.min(c.maxSec,avail), x;
    /* από το πιο μακρύ προς το πιο κοντό: το πρώτο παράθυρο που τα δύο μισά του συμφωνούν· αν κανένα, μένει το πιο κοντό (και δεν γίνεται «stable») */
    var Ws=[]; for(W=top;W>c.minSec;W-=c.stepSec) Ws.push(W); Ws.push(Math.min(top,c.minSec));
    for(i=0;i<Ws.length;i++){ x=calc(p,Ws[i],c); if(!x) continue; e=x; if(x.rel<=relMax) break; }
    if(!e){ st='estimating'; why=['short']; cur=null; okSince=null; return; }
    /* αλλαγή: αν τα τελευταία chgSec δείχνουν άλλη ταχύτητα από το μακρύ παράθυρο (η βάρκα σταμάτησε, γύρισε με τη μηχανή κάτω από 3 kn, έπεσε η
       πλωτή άγκυρα), το παράθυρο ξαναρχίζει από εκεί. Χωρίς αυτό ένα «stable» έμενε λάθος για 1,5–4 λεπτά. */
    if(e.winSec>c.chgSec*1.3){ x=calc(p,c.chgSec,c);
      if(x&&Math.sqrt((x.vx-e.vx)*(x.vx-e.vx)+(x.vy-e.vy)*(x.vy-e.vy))>Math.max(G.ms(c.chgKn),c.chgRel*e.ms)){ if(chgSince==null) chgSince=now;
        if(now-chgSince>=c.chgHoldSec*1000){ cut(now-c.chgSec*1000,0,'change'); lastEval=now; return; } }
      else chgSince=null; } else chgSince=null;
    var w=[];
    if(motor) w.push('motor'); if(mode==='motor'||mode==='gear'||mode==='anchor') w.push('mode');
    if(e.kn<(stable?c.knFloorOut:c.knFloorIn)) w.push('slow');
    if(e.kn>c.knMax) w.push('fast');   /* δεύτερο φράγμα: ό,τι κι αν έγινε με τον ανιχνευτή μηχανής, τέτοια ταχύτητα δεν είναι ντριφτ */
    if(e.distM<(stable?c.gateOutM:c.gateInM)) w.push('small');
    if(e.distM<(stable?c.accKOut:c.accKIn)*Math.max(e.acc||0,c.rmsGate*e.rms)) w.push('noise');   /* δεν εμπιστεύεται μόνο την ακρίβεια που δηλώνει το κινητό */
    if(e.rel>relMax) w.push('halves');
    if(e.dirErr>(stable?c.dirErrOut:c.dirErrMax)) w.push('err');
    if(now<regainT) w.push('regain');
    if(!w.length){ badSince=null; cur=e; if(stable){ why=[]; return; }
      if(okSince==null) okSince=now; if(now-okSince>=c.holdInSec*1000){ st='stable'; why=[]; } else { st='estimating'; why=['hold']; } }
    else { okSince=null;
      if(stable&&!blocked()){ if(badSince==null) badSince=now; if(now-badSince<c.holdOutSec*1000){ why=[]; return; } }   /* όσο κρατά η αναμονή εξόδου φαίνεται η τελευταία ΚΑΛΗ εκτίμηση */
      badSince=null; cur=e; st='estimating'; why=w; } }
  function push(f){ var r=tr.push(f); if(r==='acc'&&f&&G.num(f.t)) rejT=f.t; if(r!=='ok') return r; var L=tr.last(), first=!had; had=true;
    if(first&&pend){ cut(L.t,pend[0],pend[1]); pend=null; }
    else if(L.gap){ cut(L.t,0,'gap'); }   /* μεγάλο κενό ή άλμα ρολογιού (η μνήμη άδειασε): όλα ξαναρχίζουν από εδώ, και οι χρόνοι αναμονής */
    else if(prev&&L.t-prev.t>c.engSec*500&&G.kn(G.dist(prev.lat,prev.lon,L.lat,L.lon)/((L.t-prev.t)/1000))>c.engKn) cut(L.t,c.settleEngSec,'settle-engine');   /* μικρότερο κενό, αλλά η βάρκα έφυγε με ταχύτητα μηχανής */
    /* στίγματα που ξαναήρθαν μετά από «lost» (κενό πάνω από staleMs αλλά κάτω από gapCutMs): το παλιό «stable» δεν επιστρέφει αμέσως,
       η κίνηση επιβεβαιώνεται ξανά για regainSec (η βάρκα μπορεί να άλλαξε πορεία μέσα στο κενό) */
    else if(prev&&L.t-prev.t>c.staleMs){ regainT=L.t+c.regainSec*1000; okSince=null; badSince=null; if(st==='stable'){ st='estimating'; why=['regain']; } }
    prev=L; if(L.t<lastEval) lastEval=-Infinity;
    if(L.t-lastEval>=c.evalMs) evaluate(L.t); return r; }
  /* now: στην κλίμακα χρόνου των στιγμάτων (GPS). ΥΠΟΧΡΕΩΤΙΚΟ για οθόνη: χωρίς now δεν φαίνεται ότι τα στίγματα σταμάτησαν («lost»). */
  function get(now){ var L=tr.last(), o={state:st,kn:null,dir:null,dirErr:null,knErr:null,winSec:0,distM:0,n:0,why:why.slice(),raw:null,motor:motor,mode:mode,t:L?L.t:null,ageMs:null,cfgV:CFG.v};
    var rej=rejT!=null&&(!L||rejT>L.t);   /* τα νεότερα στίγματα απορρίφθηκαν για κακή ακρίβεια */
    if(!had||!L){ o.state='none'; o.why=[rej?'acc':'nofix']; return o; }
    if(G.num(now)){ o.ageMs=now-L.t; if(o.ageMs>c.staleMs){ o.state='lost'; o.why=[rej?'acc':'stale']; return o; } }
    if(cur){ o.winSec=Math.round(cur.winSec); o.distM=Math.round(cur.distM); o.n=cur.n; o.raw={kn:r2(cur.kn),dir:cur.dir==null?null:Math.round(cur.dir)%360,dirErr:r1(cur.dirErr),rel:r2(Math.min(99,cur.rel)),rms:r1(cur.rms),acc:cur.acc};
      if(st==='stable'){ o.kn=r2(cur.kn); o.dir=Math.round(cur.dir)%360; o.dirErr=Math.round(cur.dirErr); o.knErr=r2(cur.knErr); } }
    return o; }
  var cc={}; for(k in c) cc[k]=c[k];
  return {push:push,mark:mark,setMode:setMode,get:get,stats:function(){ return tr.stats(); },cfg:cc};
}
/* ένα αρχείο καταγραφής (sect-track) περνά από τον εκτιμητή όπως θα περνούσε ζωντανά· γυρίζει μία γραμμή ανά δευτερόλεπτο στιγμάτων */
function run(file,opt){ var o={lat:0,lon:0,t:0}, fx=T.replay(file,o), raw=(file.marks||[]).filter(function(m){ return Array.isArray(m)&&G.num(m[0]); });
  var mk=(T.marksClean?T.marksClean(raw):raw).map(function(m){ return {t:m[0],kind:String(m[1])}; }).sort(function(a,b){ return a.t-b.t; });
  var E=estimator(opt), line=[], j=0, last=-Infinity, i, g;
  for(i=0;i<fx.length;i++){ while(j<mk.length&&mk[j].t<=fx[i].t){ E.mark(mk[j].kind,mk[j].t); j++; }
    if(E.push(fx[i])!=='ok') continue; if(fx[i].t-last<1000) continue; last=fx[i].t; g=E.get(fx[i].t);
    line.push({t:fx[i].t,state:g.state,kn:g.kn,dir:g.dir,dirErr:g.dirErr,distM:g.distM,winSec:g.winSec,why:g.why}); }
  return {line:line,last:line.length?line[line.length-1]:null,stats:E.stats()}; }
return {STATES:['none','settling','estimating','stable','lost'],fit:fit,calc:calc,estimator:estimator,run:run};
});
