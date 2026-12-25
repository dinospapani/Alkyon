/* Alkyon · m-sect-drift-b2c (25/12/2026, Dinos 25/12 08:22 «Οκ κάν' το», 08:46 «προχώρα, μην σταματάς»): ζώνη στόχου βάθους και ακολουθία ρίψης της νέας Τομής.
   Καθαρή λογική: χωρίς DOM, δίκτυο, GPS ή ρολόι. Ο καλών δίνει την τομή βυθού κατά μήκος του ντριφτ (από το πλέγμα του χάρτη) και παίρνει ΤΙ να γράψει η οθόνη.
   plan({zone:{lo,hi}, under, P, kn, sink, coarse, blocked}) → {cue, inM, outM, tIn, tOut, tDrop, sinkSec, more}
     zone    ζώνη βάθους σε m που έβαλε ο ψαράς (lo < hi).
     under   βάθος κάτω από τη βάρκα τώρα (βυθόμετρο αν είναι φρέσκο, αλλιώς χάρτης) ή null.
     P       [{d, z}] δείγματα κατά μήκος του ντριφτ, d σε m (αρνητικό = πίσω), z βάθος ή null όπου ο χάρτης δεν έχει τιμή. null όταν δεν υπάρχει σταθερό ντριφτ.
     kn      ταχύτητα ντριφτ. sink(z) → δευτερόλεπτα βύθισης ως βάθος z, ή null όταν δεν ξέρουμε (χωρίς αρματωσιά, χωρίς πίνακα).
     coarse  true όταν το κελί του χάρτη είναι πάνω από ~60 m: τότε ΔΕΝ βγαίνει αντίστροφη μέτρηση ρίψης (μια ξέρα 50 m δεν φαίνεται), μόνο «περίπου».
   cue: ''        χωρίς ζώνη
        'in'      το βάθος κάτω σου είναι μέσα στη ζώνη (outM / tOut = πότε βγαίνεις· more = η ζώνη συνεχίζει πέρα από όσο βλέπουμε)
        'wait'    έξω από τη ζώνη και δεν υπάρχει σταθερό ντριφτ (ή μοτέρ / άγκυρα): δεν ξέρουμε προς τα πού
        'far'     η ζώνη δεν είναι μέσα στην τομή μπροστά σου
        'dist'    η ζώνη είναι μπροστά σε inM / tIn, αλλά δεν βγαίνει χρόνος ρίψης (αδρός χάρτης ή άγνωστη βύθιση)
        'drop'    ρίξε σε tDrop δευτερόλεπτα (πάνω από readySec)
        'ready'   ετοιμάσου (tDrop ως readySec)
        'now'     ρίξε τώρα (tDrop από 0 ως −nowSec)
        'late'    πέρασες τη στιγμή της ρίψης· η ζώνη έρχεται σε tIn
   Η στιγμή ρίψης είναι ΧΡΟΝΟΣ: tDrop = (χρόνος ώσπου η βάρκα να μπει στη ζώνη) − (χρόνος βύθισης). Δεν λέει ΠΟΥ θα πατώσει το τεχνητό: το GPS δεν ξεχωρίζει αέρα
   από ρεύμα (βλ. sectcalc). Ο βυθός είναι του χάρτη, όχι του βυθομέτρου. Κενό στον χάρτη πριν από τη ζώνη = δεν ξέρουμε τι έχει εκεί, η ζώνη μετά από κενό ΔΕΝ μετρά.
   Όλοι οι αριθμοί είναι υποθέσεις: τίποτα δεν έχει δοκιμαστεί στη θάλασσα. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), X=factory();
  if(node) module.exports=X; else { root.AKSectZone=X; if(root.AK) root.AK.sectZone=X; } })(this,function(){
'use strict';
var KN=0.514444, CFG={readySec:15,nowSec:10,minKn:0.15,zMin:1,zMax:1500,minSpan:2};
function num(x){ return typeof x==='number'&&isFinite(x); }
/* έγκυρη ζώνη ή null: ακέραια μέτρα, lo < hi με ελάχιστο άνοιγμα */
function clean(z){ if(!z||!num(z.lo)||!num(z.hi)) return null; var lo=Math.round(Math.min(z.lo,z.hi)), hi=Math.round(Math.max(z.lo,z.hi));
  lo=Math.max(CFG.zMin,Math.min(CFG.zMax-CFG.minSpan,lo)); hi=Math.max(lo+CFG.minSpan,Math.min(CFG.zMax,hi)); return {lo:lo,hi:hi}; }
function inside(z,zn){ return num(z)&&z>=zn.lo&&z<=zn.hi; }
function plan(o){ o=o||{}; var zn=clean(o.zone), r={cue:'',inM:null,outM:null,tIn:null,tOut:null,tDrop:null,sinkSec:null,more:false,zone:zn}; if(!zn) return r;
  var P=Array.isArray(o.P)&&!o.blocked?o.P.filter(function(p){ return p&&num(p.d); }).sort(function(a,b){ return a.d-b.d; }):null, v=num(o.kn)&&o.kn>=CFG.minKn?o.kn*KN:0, fw=P?P.filter(function(p){ return p.d>1e-6; }):[], i;
  if(inside(o.under,zn)){ r.cue='in'; if(fw.length&&v){ for(i=0;i<fw.length;i++) if(!inside(fw[i].z,zn)){ r.outM=fw[i].d; break; } if(r.outM!=null) r.tOut=r.outM/v; else { r.more=true; r.outM=fw[fw.length-1].d; r.tOut=r.outM/v; } } return r; }
  if(!fw.length||!v){ r.cue='wait'; return r; }
  for(i=0;i<fw.length;i++){ if(!num(fw[i].z)) break; if(inside(fw[i].z,zn)){ r.inM=fw[i].d; break; } }   /* κενό πριν από τη ζώνη: σταματάμε, δεν υποσχόμαστε ό,τι είναι πίσω από άγνωστο βυθό */
  if(r.inM==null){ r.cue='far'; return r; }
  r.tIn=r.inM/v; var s=null; if(!o.coarse&&typeof o.sink==='function'){ try{ s=o.sink(fw[i].z); }catch(e){ s=null; } } if(!num(s)||s<=0){ r.cue='dist'; return r; }
  r.sinkSec=s; r.tDrop=r.tIn-s; r.cue=r.tDrop>CFG.readySec?'drop':r.tDrop>0?'ready':r.tDrop>-CFG.nowSec?'now':'late'; return r; }
/* χρόνος για την οθόνη: πάνω από 90 s σε λεπτά, αλλιώς σε δεκάδες δευτερολέπτων (ποτέ ψεύτικη ακρίβεια δευτερολέπτου) */
function tm(sec){ if(!num(sec)) return ''; sec=Math.max(0,sec); return sec>=90?'~'+Math.round(sec/60)+'′':'~'+Math.max(10,Math.round(sec/10)*10)+'″'; }
return {plan:plan,clean:clean,inside:inside,tm:tm,cfg:CFG};
});
