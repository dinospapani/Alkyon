/* Alkyon · m-sect-drift-b2c (25/12/2026, Dinos 25/12 08:22 «Οκ κάν' το», 08:46 «προχώρα, μην σταματάς»): ζώνη στόχου βάθους και πότε να ρίξεις, για τη νέα Τομή.
   Καθαρή λογική: χωρίς DOM, δίκτυο, GPS ή ρολόι. v2 μετά τον κανόνα 5 (καπετάνιος 6,5 · UX 6 · ChatGPT 7,8):
   ΡΙΧΝΕΙΣ ΟΤΑΝ Η ΒΑΡΚΑ ΜΠΑΙΝΕΙ ΣΤΗ ΖΩΝΗ. Το τεχνητό πατώνει περίπου εκεί που το ρίχνεις· δεν υπάρχει προπορεία (απόφαση 24/12 16:48: προπορεία σε μέτρα μόνο πίσω από διακόπτη).
   Ο χρόνος βύθισης ΔΕΝ μετακινεί τη στιγμή της ρίψης· χρησιμεύει μόνο για το «μη ρίξεις, βγαίνεις».
   plan({zone:{lo,hi}, under, P, kn, sink, coarse, blocked, mismatch, prev}) → {cue, inM, outM, tIn, tOut, sinkSec, more, unk}
     under    βάθος κάτω από τη βάρκα τώρα (φρέσκο βυθόμετρο, αλλιώς χάρτης) ή null. P: [{d, z}] τομή του χάρτη κατά μήκος του ντριφτ (d < 0 πίσω), null χωρίς σταθερό ντριφτ.
     sink(z)  δευτερόλεπτα βύθισης ή null. coarse: κελί χάρτη πάνω από ~60 m. mismatch: βυθόμετρο και χάρτης διαφωνούν κάτω από τη βάρκα. prev: το προηγούμενο cue (υστέρηση). hold: μόλις δόθηκε «ρίξε» (φαρδύτερο περιθώριο).
   cue: ''         χωρίς ζώνη
        'in'       το βάθος κάτω σου είναι μέσα στη ζώνη → ρίξε. tOut / outM = πότε βγαίνεις (more: συνεχίζει πέρα από την τομή· unk: μετά έχει κενό του χάρτη, δεν ξέρουμε)
        'leave'    μέσα στη ζώνη, αλλά βγαίνεις πριν προλάβει να πατώσει (tOut < βύθιση × leaveK)
        'wait'     έξω από τη ζώνη και χωρίς σταθερό ντριφτ (ή μοτέρ / άγκυρα)
        'mismatch' έξω από τη ζώνη και ο χάρτης διαφωνεί με το βυθόμετρο: καμία πρόβλεψη από τον χάρτη
        'unknown'  κενό του χάρτη μπροστά πριν βρεθεί ζώνη: δεν υποσχόμαστε ό,τι είναι πίσω από άγνωστο βυθό
        'far'      έγκυρος βυθός σε όλη την τομή μπροστά και καμία ζώνη
        'dist'     ζώνη μπροστά σε inM, χωρίς αντίστροφη μέτρηση (αδρός χάρτης ή ντριφτ κάτω από cueKn)
        'drop'     ζώνη σε tIn (πάνω από reelSec) · 'reel' μάζεψε (ως reelSec) · 'ready' ετοιμάσου (ως readySec)
   Το σημείο εισόδου / εξόδου βγαίνει με γραμμική παρεμβολή ανάμεσα σε δύο έγκυρα δείγματα. Υστέρηση: μόλις γίνει 'ready' ή 'reel' δεν γυρίζει πίσω για μικρή αλλαγή του ντριφτ·
   το 'in' κρατά ως inSlackM έξω από το όριο. Ο βυθός μπροστά είναι του ΧΑΡΤΗ. Όλοι οι αριθμοί είναι υποθέσεις: τίποτα δεν έχει δοκιμαστεί στη θάλασσα. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), X=factory();
  if(node) module.exports=X; else { root.AKSectZone=X; if(root.AK) root.AK.sectZone=X; } })(this,function(){
'use strict';
var KN=0.514444, CFG={readySec:30,reelSec:90,readyHold:45,reelHold:110,minKn:0.15,cueKn:0.3,cueKnHold:0.85,leaveK:1.4,leaveHold:1.5,inSlackM:2.5,holdK:2,zMin:1,zMax:1500,minSpan:2};
function num(x){ return typeof x==='number'&&isFinite(x); }
function clean(z){ if(!z||!num(z.lo)||!num(z.hi)) return null; var lo=Math.round(Math.min(z.lo,z.hi)), hi=Math.round(Math.max(z.lo,z.hi));
  lo=Math.max(CFG.zMin,Math.min(CFG.zMax-CFG.minSpan,lo)); hi=Math.max(lo+CFG.minSpan,Math.min(CFG.zMax,hi)); return {lo:lo,hi:hi}; }
function inside(z,zn){ return num(z)&&z>=zn.lo&&z<=zn.hi; }
/* πού ανάμεσα στα δείγματα a και b το βάθος περνά το όριο lim· χωρίς έγκυρο a, η θέση του b */
function cross(a,b,lim){ if(!a||!num(a.z)||a.z===b.z) return b.d; var t=(lim-a.z)/(b.z-a.z); return t>=0&&t<=1?a.d+t*(b.d-a.d):b.d; }
function plan(o){ o=o||{}; var zn=clean(o.zone), r={cue:'',inM:null,outM:null,tIn:null,tOut:null,sinkSec:null,more:false,unk:false,zone:zn}; if(!zn) return r;
  var P=Array.isArray(o.P)&&!o.blocked?o.P.filter(function(p){ return p&&num(p.d); }).sort(function(a,b){ return a.d-b.d; }):null, v=num(o.kn)&&o.kn>=CFG.minKn?o.kn*KN:0, fw=P?P.filter(function(p){ return p.d>1e-6; }):[], i, pv,
      at0=P?P.filter(function(p){ return Math.abs(p.d)<=1e-6; })[0]:null, real=inside(o.under,zn), cueOk=num(o.kn)&&o.kn>=CFG.cueKn*(o.prev&&o.prev!=='dist'&&o.prev!=='far'?CFG.cueKnHold:1),   /* υστέρηση στο ελάχιστο ντριφτ: γύρω από τα 0,3 kn η ένδειξη δεν τρεμοπαίζει */ sl=Math.min(CFG.inSlackM,(zn.hi-zn.lo)/4)*(o.hold?CFG.holdK:1), held=(o.prev==='in'||o.prev==='leave')&&num(o.under)&&o.under>=zn.lo-sl&&o.under<=zn.hi+sl;   /* hold: τα πρώτα δευτερόλεπτα μετά το «ρίξε» (ο καλών το ορίζει) το περιθώριο είναι φαρδύτερο */
  if(real||held){ r.cue='in'; if(real&&fw.length&&v&&!o.mismatch&&!o.coarse&&cueOk){   /* έξοδος και «βγαίνεις» μόνο όταν είσαι ΠΡΑΓΜΑΤΙΚΑ μέσα (όχι στο περιθώριο της υστέρησης), σε λεπτό χάρτη και με αρκετό ντριφτ */ pv=at0&&inside(at0.z,zn)?at0:null;
      for(i=0;i<fw.length;i++){ if(!num(fw[i].z)){ r.unk=true; break; } if(!inside(fw[i].z,zn)){ r.outM=cross(pv,fw[i],fw[i].z>zn.hi?zn.hi:zn.lo); break; } pv=fw[i]; }
      if(i===fw.length){ r.more=true; r.outM=fw[fw.length-1].d; } if(r.outM!=null) r.tOut=r.outM/v;
      var s=null; if(typeof o.sink==='function'){ try{ s=o.sink(o.under); }catch(e){ s=null; } } if(num(s)&&s>0){ r.sinkSec=s; if(r.tOut!=null&&!r.more&&r.tOut<s*CFG.leaveK*(o.prev==='leave'?CFG.leaveHold:1)) r.cue='leave';   /* μόλις πει «βγαίνεις» δεν το παίρνει πίσω όσο η έξοδος φαίνεται μπροστά: η βάρκα μόνο πλησιάζει */ } }
    return r; }
  if(o.mismatch){ r.cue='mismatch'; return r; }
  if(!fw.length||!v){ r.cue='wait'; return r; }
  pv=at0&&num(at0.z)?at0:null;
  for(i=0;i<fw.length;i++){ if(!num(fw[i].z)){ r.cue='unknown'; return r; } if(inside(fw[i].z,zn)||(pv&&((pv.z<zn.lo&&fw[i].z>zn.hi)||(pv.z>zn.hi&&fw[i].z<zn.lo)))){ r.inM=pv?cross(pv,fw[i],pv.z<zn.lo?zn.lo:zn.hi):fw[i].d; break; } pv=fw[i]; }   /* και στενή ζώνη που πέφτει ανάμεσα σε δύο δείγματα */
  if(r.inM==null){ r.cue='far'; return r; }
  r.tIn=r.inM/v; if(o.coarse||!cueOk){ r.cue='dist'; return r; }
  r.cue=r.tIn>CFG.reelSec?'drop':r.tIn>CFG.readySec?'reel':'ready';
  if(o.prev==='ready'&&r.tIn<=CFG.readyHold) r.cue='ready'; else if(o.prev==='reel'&&r.cue==='drop'&&r.tIn<=CFG.reelHold) r.cue='reel';
  return r; }
/* χρόνος για την οθόνη, με λέξεις (τα ′ και ″ δεν ξεχωρίζουν στον ήλιο): 3 λεπτά και πάνω σε ακέραια λεπτά, 90 s–3 λεπτά σε μισά, κάτω από 90 s σε δεκάδες δευτερολέπτων.
   u = {min, sec, dec}: οι λέξεις και το δεκαδικό σημάδι της γλώσσας */
function tm(sec,u){ if(!num(sec)) return ''; u=u||{min:' min',sec:' s',dec:'.'}; sec=Math.max(0,sec);
  if(sec>=180) return '~'+Math.round(sec/60)+u.min; if(sec>=90) return '~'+String(Math.round(sec/30)/2).replace('.',u.dec)+u.min; return '~'+Math.max(10,Math.round(sec/10)*10)+u.sec; }
return {plan:plan,clean:clean,inside:inside,tm:tm,cfg:CFG};
});
