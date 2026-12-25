/* Alkyon · Τομή βυθού v3 · sectanchor (m-sect-anchor, 25/12/2026, Dinos 10:50): η λογική της καρτέλας «Άγκυρα». Καθαρή, χωρίς DOM, ρολόι ή αποθήκευση.
   1. target(): απόσταση από τον στόχο ΤΟΥ ΚΙΝΗΤΟΥ. Και ο στόχος και η τωρινή θέση έχουν σφάλμα GPS, άρα e = √(σφάλμα στόχου² + τωρινό²). Μέσα στο e δεν βγαίνει ούτε απόσταση ούτε κατεύθυνση.
      Καταστάσεις: none (χωρίς στόχο) · nofix (στίγμα > 10 s ή κανένα) · poor (GPS χειρότερο από ±10 m, ίδιο όριο με τον εκτιμητή: δεν λέμε τίποτα για τον στόχο) · near · off {m (βήματα 5 m), brg}.
      ΔΕΝ είναι συναγερμός ξεσυρσίματος και δεν λέει ποτέ ότι η άγκυρα κρατά.
   2. aim(): προς τα πού κοιτάζει η τομή, αφού την πλώρη δεν την ξέρουμε: κοντινότερη είσοδος στη ζώνη στόχου, αλλιώς προς τα βαθιά. Μένει ίδια ώσπου να μετακινηθεί η βάρκα.
   3. rope(): (βάθος + ύψος πλώρης) × αναλογία, προς τα πάνω στα 5 m. Μόνο από βάθος που έβαλε ή επιβεβαίωσε ο ψαράς. Μόνο υπολογισμός μήκους, όχι σύσταση σημείου.
   Όλα τα κατώφλια είναι υποθέσεις (προσομοίωση, όχι θάλασσα). */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{}, geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo);
  if(!geo) throw new Error('sectanchor: λείπει sectgeo.js'); var X=factory(geo); if(node) module.exports=X; else { root.AKSectAnchor=X; if(root.AK) root.AK.sectAnchor=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
var CFG={winMs:10000,staleMs:10000,poorAcc:10,outK:2.5,outMin:20,inF:0.6,holdOut:5000,holdIn:10000,keepM:15,stepM:5,aimR:130,aimN:16,aimStep:5,moveM:20,ropeStep:5,ropeMax:900};
function med(a){ a=a.slice().sort(function(x,y){ return x-y; }); var n=a.length; return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2; }
/* διάμεσος θέσης των τελευταίων winMs· ένα άλμα στίγματος δεν μετακινεί την ένδειξη */
function make(cfg){ var c={}, k; for(k in CFG) c[k]=cfg&&cfg[k]!=null?cfg[k]:CFG[k]; var F=[], bad=0, tg=null, st='near', since=null;
  function push(f){ if(!f||!G.num(f.t)||!G.num(f.lat)||!G.num(f.lon)) return; if(F.length&&f.t<=F[F.length-1].t){ if(++bad<5) return; F=[]; }   /* 5 συνεχόμενα «εκτός σειράς» = ένα παλιό στίγμα είχε μελλοντική ώρα: ξεκινάμε από την αρχή, αλλιώς η θέση παγώνει */ bad=0; F.push({t:f.t,lat:f.lat,lon:f.lon,acc:G.num(f.acc)&&f.acc>0?f.acc:30}); while(F.length&&F[0].t<f.t-c.winMs) F.shift(); }
  function here(){ if(!F.length) return null; return {t:F[F.length-1].t,lat:med(F.map(function(p){ return p.lat; })),lon:med(F.map(function(p){ return p.lon; })),acc:med(F.map(function(p){ return p.acc; }))}; }
  function why(now){ var h=here(); return !h||!G.num(now)||now-h.t>c.staleMs||h.t-now>3000?'nofix':h.acc>c.poorAcc?'poor':''; }
  function set(now){ if(why(now)) return null; var h=here(); tg={lat:h.lat,lon:h.lon,acc:h.acc,t:now}; st='near'; since=null; return tg; }
  function get(now){ if(!tg) return {st:'none',can:!why(now),why:why(now)}; var w=why(now), h=here(); if(w) since=null;   /* η αναμονή δεν μετρά μέσα σε κενό στιγμάτων */ if(w) return {st:w,acc:h?h.acc:null,age:now-tg.t};
    var d=G.dist(h.lat,h.lon,tg.lat,tg.lon), e=Math.sqrt(tg.acc*tg.acc+h.acc*h.acc), out=Math.max(c.outMin,c.outK*e), lim=st==='near'?out:out*c.inF, want=d>lim?'off':'near';
    if(want===st) since=null; else if(since==null) since=now; else if(now-since>=(want==='off'?c.holdOut:c.holdIn)){ st=want; since=null; }
    if(st==='off'&&d<=e) return {st:'near',lim:out,e:e,acc:h.acc,age:now-tg.t};   /* μέσα στο σφάλμα δεν γράφεται ποτέ αριθμός ή κατεύθυνση, ούτε στα δευτερόλεπτα της υστέρησης */
    return st==='near'?{st:'near',lim:out,e:e,acc:h.acc,age:now-tg.t}:{st:'off',m:Math.max(c.stepM,Math.round(d/c.stepM)*c.stepM),brg:G.bearing(tg.lat,tg.lon,h.lat,h.lon),e:e,acc:h.acc,age:now-tg.t}; }   /* brg: πού είναι η ΒΑΡΚΑ ως προς τον στόχο («25 m ΒΔ του στόχου») */
  return {push:push,here:here,set:set,get:get,clear:function(){ tg=null; st='near'; since=null; },target:function(){ return tg; },restore:function(t){ tg=t||null; st='near'; since=null; },cfg:c}; }
/* zAt(la, lo) → βάθος ή null. {brg, why:'zone'|'deep'|'inside'|'none', inM}. Κενό ή στεριά σταματά την ακτίνα: πίσω από το άγνωστο δεν ψάχνουμε. */
function aim(o,cfg){ var c=cfg||CFG, z0=o.zAt(o.lat,o.lon), zn=o.zone, best=null, deep=null, prev=null, free=null, i, r, inside=zn&&z0!=null&&z0>=zn.lo&&z0<=zn.hi;
  function clear(b){ for(var d=c.aimStep;d<=o.reach;d+=c.aimStep){ var e=G.dest(o.lat,o.lon,b,d), y=o.zAt(e.lat,e.lon); if(y==null||y<=0) return false; } return true; }   /* o.reach (m): κατεύθυνση με στεριά ή κενό πριν από εκεί δεν προτείνεται, εκτός αν δεν υπάρχει άλλη */
  for(i=0;i<c.aimN;i++){ var b=i*360/c.aimN, last=null; if(o.reach>0){ if(!clear(b)) continue; if(free==null) free=b; } for(r=c.aimStep;r<=c.aimR;r+=c.aimStep){ var p=G.dest(o.lat,o.lon,b,r), z=o.zAt(p.lat,p.lon); if(z==null||z<=0) break; last=z; if(zn&&!inside&&z>=zn.lo&&z<=zn.hi){ var q={brg:b,why:'zone',inM:r}; if(!best||r<best.inM) best=q; if(o.prev!=null&&Math.abs(o.prev-b)<0.01) prev=q; break; } }
    if(last!=null&&z0!=null&&(!deep||last-z0>deep.dz)) deep={brg:b,dz:last-z0}; }
  if(best) return prev&&prev.inM<best.inM+CFG.keepM?prev:best;   /* η παλιά κατεύθυνση μένει αν η νέα κερδίζει λιγότερο από 15 m: η εικόνα δεν γυρίζει για θόρυβο */ if(deep&&deep.dz>=1) return {brg:deep.brg,why:inside?'inside':'deep',inM:null}; if(free!=null) return {brg:o.prev!=null&&clear(o.prev)?o.prev:free,why:inside?'inside':'none',inM:null}; if(o.reach>0){ var o2={}; for(var kk in o) o2[kk]=o[kk]; o2.reach=0; return aim(o2,cfg); } return {brg:o.prev!=null?o.prev:0,why:inside?'inside':'none',inM:null}; }
/* πότε ξαναδιαλέγεται μόνη της η κατεύθυνση: ποτέ μετά από «Γύρνα», αλλιώς με μετακίνηση ή αλλαγή ζώνης / πλέγματος */
function aimDue(a,o){ if(!a) return true; if(a.manual) return false; return a.key!==o.key||G.dist(a.lat,a.lon,o.lat,o.lon)>CFG.moveM; }
var RATIOS=[3,5,7];
function rope(o){ var z=o&&o.z, b=o&&o.bow, q=o&&o.ratio; if(!G.num(z)||z<=0||z>1000||!G.num(b)||b<0||b>6||RATIOS.indexOf(q)<0) return {ok:false}; var m=Math.ceil((z+b)*q/CFG.ropeStep-1e-9)*CFG.ropeStep; return {ok:true,m:m,big:m>CFG.ropeMax||z>50}; }
return {CFG:CFG,make:make,aim:aim,aimDue:aimDue,rope:rope,RATIOS:RATIOS,med:med};
});
