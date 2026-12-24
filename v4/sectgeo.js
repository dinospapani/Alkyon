/* Alkyon · m-sect-rec (24/12/2026, Dinos 23/12 22:10 «Ναι»): κοινή γεωμετρία της νέας Τομής βυθού (brief m-sect-core, Βήμα 1).
   Καθαρή λογική, χωρίς DOM και χωρίς window: φορτώνεται στον browser (AK.sectGeo) και στα unit tests (module.exports).
   ΔΕΝ φορτώνεται ακόμη από την εφαρμογή. Όλες οι γωνίες είναι ΑΛΗΘΗΣ βορράς, μοίρες 0–360, δεξιόστροφα. Αποστάσεις σε μέτρα.
   Μαγνητική απόκλιση: δεν υπάρχει εδώ (ούτε αλλού στον κώδικα)· όποιος δίνει γωνία πυξίδας τη σημειώνει ο ίδιος ως μαγνητική. */
(function(root,factory){ var G=factory(); if(typeof module==='object'&&module.exports) module.exports=G; else { root.AKSectGeo=G; if(root.AK) root.AK.sectGeo=G; } })(this,function(){
'use strict';
var R=6371008.8, D2R=Math.PI/180, R2D=180/Math.PI, KN=1.9438444924;   /* m/s → kn */
function num(x){ return typeof x==='number'&&isFinite(x); }
function norm360(a){ a=((a%360)+360)%360; return a>=360?0:a; }   /* ποτέ 360, ούτε για πολύ μικρό αρνητικό */
/* διαφορά b−a στο (−180, 180]: θετική = ο b είναι δεξιά του a. Περνά σωστά το 359 → 0. */
function angDiff(a,b){ var d=norm360(b-a); return d>180?d-360:d; }
function dist(la1,lo1,la2,lo2){ var p1=la1*D2R, p2=la2*D2R, dp=p2-p1, dl=(lo2-lo1)*D2R, s=Math.sin(dp/2), t=Math.sin(dl/2), a=s*s+Math.cos(p1)*Math.cos(p2)*t*t; return 2*R*Math.asin(Math.min(1,Math.sqrt(a))); }
function bearing(la1,lo1,la2,lo2){ var p1=la1*D2R, p2=la2*D2R, dl=(lo2-lo1)*D2R; return norm360(Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))*R2D); }
function dest(la,lo,brg,d){ var p1=la*D2R, l1=lo*D2R, t=brg*D2R, a=d/R, p2=Math.asin(Math.sin(p1)*Math.cos(a)+Math.cos(p1)*Math.sin(a)*Math.cos(t)), l2=l1+Math.atan2(Math.sin(t)*Math.sin(a)*Math.cos(p1),Math.cos(a)-Math.sin(p1)*Math.sin(p2)); return {lat:p2*R2D,lon:((l2*R2D+540)%360)-180}; }
/* τοπικό επίπεδο γύρω από ένα σημείο: x = μέτρα ανατολικά, y = μέτρα βόρεια. Σωστό σε λίγα χιλιόμετρα (σφάλμα < 0,1 % ως ~5 km, για πλάτη ως 80°·
   όχι για τους πόλους). Σφαίρα, όχι WGS84: ~±0,2 % στην απόσταση, αμελητέο για ντριφτ. */
function plane(la0,lo0){ var k=Math.max(1e-6,Math.cos(la0*D2R)), m=R*D2R;
  return { toXY:function(la,lo){ var dl=((lo-lo0+540)%360)-180; return {x:dl*m*k,y:(la-la0)*m}; }, toLL:function(x,y){ return {lat:la0+y/m,lon:((lo0+x/(m*k)+540)%360)-180}; } }; }
/* διάνυσμα (x ανατολικά, y βόρεια) → κατεύθυνση ΠΡΟΣ την οποία δείχνει· μηδενικό διάνυσμα → null («άγνωστη», όχι Βορράς) */
function vecBearing(x,y){ if(!x&&!y) return null; return norm360(Math.atan2(x,y)*R2D); }
function vecOf(brg,len){ var t=brg*D2R; return {x:Math.sin(t)*len,y:Math.cos(t)*len}; }
/* θέση σημείου p ως προς τη γραμμή που περνά από το a με κατεύθυνση brg: along = μέτρα μπροστά, cross = μέτρα ΔΕΞΙΑ (αρνητικό = αριστερά) */
function offLine(ax,ay,brg,px,py){ var u=vecOf(brg,1), dx=px-ax, dy=py-ay; return {along:dx*u.x+dy*u.y,cross:dx*u.y-dy*u.x}; }
var S8={el:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'],en:['N','NE','E','SE','S','SW','W','NW']};
function sector8(brg,en){ if(!num(brg)) return ''; return (en?S8.en:S8.el)[Math.round(norm360(brg)/45)%8]; }
function kn(ms){ return ms*KN; }
function ms(k){ return k/KN; }
return {R:R,KN:KN,num:num,norm360:norm360,angDiff:angDiff,dist:dist,bearing:bearing,dest:dest,plane:plane,vecBearing:vecBearing,vecOf:vecOf,offLine:offLine,sector8:sector8,kn:kn,ms:ms};
});
