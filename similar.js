/* Alkyon · στάδιο 4 (28/11/2026): ΕΝΑΣ τρόπος για το «πόσο μοιάζουν δύο στιγμές» (πριν: δύο χωριστά simScore, σε smart.js και insights.js).
   Ομοιότητα = σταθμισμένος μέσος όρος ομοιοτήτων ανά μεταβλητή (0…1), μόνο από τις μεταβλητές που υπάρχουν και στις δύο πλευρές.
   Αν οι μεταβλητές που υπάρχουν δεν φτάνουν το ελάχιστο (βάρος ή πλήθος), δεν βγάζει αποτέλεσμα (null): ποτέ «άγνωστο = ίδιο».
   Οι δύο οθόνες κρατούν τους δικούς τους κανόνες (ποιες μεταβλητές, βάρη, κλίμακες) ακριβώς όπως πριν· αλλάζει μόνο ότι υπολογίζονται εδώ. */
(function(g){
'use strict';
function cl(v){ return Math.max(0,Math.min(1,v)); }
function ok(v){ return v!=null&&!(typeof v==='number'&&isNaN(v)); }
/* γραμμική: 1 όταν ίσα, 0 όταν η διαφορά φτάνει την κλίμακα */
function lin(a,b,scale){ return ok(a)&&ok(b)?cl(1-Math.abs(a-b)/scale):null; }
/* κυκλική (π.χ. κατεύθυνση ανέμου 360°, φάση σελήνης 1): 1 όταν ίσα, 0 όταν η κυκλική διαφορά φτάνει το span */
function circ(a,b,period,span){ if(!ok(a)||!ok(b)) return null; var d=Math.abs(a-b)%period; d=Math.min(d,period-d); return cl(1-d/span); }
/* parts: [[βάρος, ομοιότητα 0…1 ή null], …] · opt.minW: ελάχιστο άθροισμα βαρών · opt.minN: ελάχιστο πλήθος μεταβλητών
   → {p: 0…1, n, w} ή null */
function combine(parts,opt){ opt=opt||{}; var W=0,S=0,n=0;
  (parts||[]).forEach(function(q){ if(!q||!ok(q[1])) return; W+=q[0]; S+=q[0]*cl(q[1]); n++; });
  if(!n||W<=0) return null; if(opt.minW!=null&&W<opt.minW) return null; if(opt.minN!=null&&n<opt.minN) return null;
  return {p:S/W,n:n,w:W}; }
g.AlkyonSim={lin:lin,circ:circ,combine:combine};
})(typeof self!=='undefined'?self:this);
