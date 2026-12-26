/* Alkyon · Τομή βυθού v3 · sectjog (m-sect-jog, 25/12/2026, brief v3 Η16, ιδέα Dinos 23/12 15:54): πόσα πατήματα στο χειριστήριο του μοτέρ πλώρης κάνουν μια μικρή μετακίνηση.
   Καθαρή λογική, χωρίς DOM. Η εφαρμογή ΔΕΝ συνδέεται με το μοτέρ. Μοντέλο μπαίνει ΜΟΝΟ με γραπτή πηγή του κατασκευαστή (src, ημερομηνία ελέγχου chk)· τα υπόλοιπα με «Άλλο» και δικό τους βήμα.
   Έξω, γιατί δεν βρέθηκε πηγή κατασκευαστή που να διαβάζεται: Lowrance Ghost (το εγχειρίδιο δεν γράφει jog), Haswing, Watersnake, Power-Pole Move.
   point: η μετακίνηση πάει εκεί που δείχνει το χειριστήριο, άρα δεν υπάρχει «λοξά». Στα άλλα τα βελάκια είναι ως προς την πλώρη, που δεν την ξέρουμε: δίνουμε και τις δύο περιπτώσεις, ποτέ ποιο βελάκι. */
(function(root,factory){ var X=factory(); if(typeof module==='object'&&module.exports) module.exports=X; else { root.AKSectJog=X; if(root.AK) root.AK.sectJog=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
var FT5=1.524, LIST=[
  {k:'mk',n:'Minn Kota Spot-Lock',step:FT5,src:'https://minnkota.johnsonoutdoors.com/us/learn/technology/trolling-motors/spot-lock',chk:'2026-12-25'},
  {k:'gf',n:'Garmin Force',step:1.5,src:'https://www8.garmin.com/manuals/webhelp/forcetrollingmotor/EN-GB/GUID-86396A06-E8A7-4E7B-97F5-A638D9DBAB49.html',chk:'2026-12-25'},
  {k:'mg',n:'MotorGuide Pinpoint',step:FT5,src:'MotorGuide Pinpoint GPS User Manual, σελ. 15 «Adjusting the Anchor Position»',chk:'2026-12-25'},
  {k:'rh',n:'Rhodan HD GPS',step:FT5,src:'Rhodan HD GPS Anchor+ Owner’s Manual, σελ. 8',chk:'2026-12-25'},
  {k:'pn',n:'ProNav Motion',step:3.048,point:true,src:'ProNav Motion manual, σελ. 9 «PointJog»',chk:'2026-12-25'}], LO=0.5, HI=5;
function clean(x){ if(!x||typeof x!=='object') return null; if(x.k==='own'){ var s=+x.step; return s>=LO&&s<=HI?{k:'own',step:Math.round(s*2)/2}:null; } for(var i=0;i<LIST.length;i++) if(LIST[i].k===x.k) return {k:x.k}; return null; }
function get(x){ x=clean(x); if(!x) return null; if(x.k==='own') return {k:'own',n:'',step:x.step,point:false}; return LIST.filter(function(q){ return q.k===x.k; })[0]; }
/* m: μέτρα της ΤΩΡΙΝΗΣ μετακίνησης (ποτέ της συνολικής). n: πατήματα ευθεία· d: σε καθένα από δύο βελάκια όταν το σημείο είναι 45° από την πλώρη (κρύβεται όταν βγαίνει πάνω από 30 % έξω)· go: πόσα μέτρα βγαίνουν στ' αλήθεια, μόνο όταν διαφέρουν πάνω από 20 % */
function press(m,j){ if(!j||!(m>0)) return null; var r=m/j.step, n=Math.round(r); if(r<0.5) return {less:true}; var g=n*j.step, far=Math.abs(g-m)/m>0.2, d=Math.max(1,Math.round(r*Math.SQRT1_2)); if(Math.abs(d*j.step*Math.SQRT2-m)/m>0.3) d=null; return {n:n,d:j.point||far?null:d,go:far&&Math.round(g)!==Math.round(m)?Math.round(g):null}; }
return {LIST:LIST,LO:LO,HI:HI,clean:clean,get:get,press:press};
});
