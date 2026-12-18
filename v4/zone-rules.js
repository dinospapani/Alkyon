/* Alkyon 4 · 1.14.115 (Dinos 1/12/2026): κανόνες περιοχών ανά εποχή και τρόπο ψαρέματος.
   Μερικές περιοχές δεν απαγορεύουν τα πάντα, όλο τον χρόνο, σε όλους. Π.χ. Λάρα–Τοξεύτρα (ΚΔΠ 234/2018, Τμήμα Αλιείας):
     - 1/6–30/9: απαγορεύεται κάθε ψάρεμα εκτός από καλάμι από την ακτή· απαγορεύεται η διέλευση/αγκυροβόληση σκάφους·
       απαγορεύεται η παραμονή στην παραλία/ακτή από 1 ώρα πριν τη δύση ως την ανατολή
     - 1/5–31/10: απαγορεύεται η διέλευση και η αγκυροβόληση σκάφους (εξαιρούνται οι επαγγελματίες τον Μάιο και τον Οκτώβριο)
     - Νοέμβριο–Απρίλιο: κανένας περιορισμός ψαρέματος
   B.zoneRule(z, mode, date) → null (καμία ειδική ρύθμιση: ισχύει η περιοχή όπως είναι) ή {k, t}:
     k='ban' απαγορεύεται αυτό που κάνεις · 'info' επιτρέπεται με όρους (υπενθύμιση, όχι «απαγορευμένη») · 'ok' σήμερα δεν ισχύει τίποτα για σένα
   mode: 'boat' (καλάμι από σκάφος), 'shore' (καλάμι από ακτή), 'spear' (ψαροντούφεκο από ακτή), 'spearboat' (ψαροντούφεκο από σκάφος).
   Περιοχές του ProtectedSeas με «Seasonal» χωρίς δομημένες ημερομηνίες: B.zoneSeasonal(z) → λέμε «εποχική, έλεγξε τις ημερομηνίες». */
(function(){
'use strict';
var B=window.AK; if(!B||B.zoneRule) return;
var T=B.T||function(a){ return a; };

function pad(n){ return (n<10?'0':'')+n; }
function md(d){ return pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function inMd(d,a,b){ var x=md(d); return a<=b?(x>=a&&x<=b):(x>=a||x<=b); }
function isBoat(m){ return m==='boat'||m==='spearboat'; }
function isSpear(m){ return m==='spear'||m==='spearboat'; }

/* ο τρόπος ψαρέματος τώρα: προφίλ (καλάμι / ψαροντούφεκο) και πλευρά (σκάφος / ακτή) από την επιλογή έναρξης */
function mode(){ var p='boat', s=null; try{ p=B.prof?B.prof():'boat'; }catch(e){} try{ s=B.fishSide?B.fishSide():null; }catch(e){}
  if(!s) s=p==='boat'?'boat':'shore';
  if(p==='spear') return s==='boat'?'spearboat':'spear';
  return (p==='boat'||s==='boat')?'boat':'shore'; }

var LARA={
  /* ζώνες του Τμήματος Αλιείας (zones.js) και του ProtectedSeas (navigator-mpa.json) για τη Λάρα */
  is:function(z){ return /Λάρα|Λάρας|\bLara\b/i.test(z.n||'')||/^AICYP1[789]$/.test(z.i||''); },
  at:function(m,d){ var sum=inMd(d,'06-01','09-30'), ves=inMd(d,'05-01','10-31');
    if(isSpear(m)&&sum) return {k:'ban',t:T('Λάρα: απαγορεύεται το ψαροντούφεκο 1/6–30/9.','Lara: spearfishing is prohibited 1/6–30/9.')};
    if(isBoat(m)){
      if(sum) return {k:'ban',t:T('Λάρα: 1/6–30/9 απαγορεύονται η διέλευση, η αγκυροβόληση και το ψάρεμα από σκάφος.','Lara: 1/6–30/9 vessel passage, anchoring and fishing from a boat are prohibited.')};
      if(ves) return {k:'ban',t:T('Λάρα: 1/5–31/10 απαγορεύονται η διέλευση και η αγκυροβόληση σκάφους (εκτός επαγγελματιών τον Μάιο και τον Οκτώβριο).','Lara: 1/5–31/10 vessel passage and anchoring are prohibited (except professionals in May and October).')};
      return {k:'ok',t:T('Λάρα: σήμερα δεν ισχύει απαγόρευση για σκάφη (ισχύει 1/5–31/10).','Lara: no restriction for boats today (applies 1/5–31/10).')}; }
    if(sum) return {k:'info',t:T('Λάρα: επιτρέπεται το καλάμι από την ακτή. Όχι παραμονή στην ακτή από 1 ώρα πριν τη δύση ως την ανατολή (1/6–30/9).','Lara: rod fishing from the shore is allowed. No staying on the shore from 1 hour before sunset until sunrise (1/6–30/9).')};
    return {k:'ok',t:isSpear(m)?T('Λάρα: σήμερα δεν ισχύει απαγόρευση για ψαροντούφεκο από την ακτή (ισχύει 1/6–30/9).','Lara: no restriction for shore spearfishing today (applies 1/6–30/9).'):T('Λάρα: το καλάμι από την ακτή επιτρέπεται όλο τον χρόνο.','Lara: rod fishing from the shore is allowed all year.')}; }
};
/* dls-data Β 1.14.221: κανόνες ΤΚΧ ανά τρόπο (z.rk από το v4/dlszones.js· μόνο admin + testers μέχρι την άδεια ΤΚΧ) */
var SWIM={is:function(z){ return z.rk==='swim'; },
  at:function(m){ if(m==='shore') return {k:'info',t:T('Περιοχή λουομένων: επιτρέπεται μόνο το ψάρεμα από την ακτή.','Bathing area: only fishing from the shore is allowed.')};
    return {k:'ban',t:T('Περιοχή λουομένων: απαγορεύεται κάθε ψάρεμα εκτός από την ακτή (και το ψαροντούφεκο).','Bathing area: all fishing except from the shore is prohibited (spearfishing too).')}; }};
var NETS5={is:function(z){ return z.rk==='nets5'; },
  at:function(m,d){ var s=inMd(d,'05-01','10-31'); return {k:'ok',t:s?T('Ως την ισοβαθή των 5 m: απαγορεύονται τα δίχτυα από σκάφος 1/5–31/10· το καλάμι και το ψαροντούφεκο επιτρέπονται.','To the 5 m depth line: nets from a boat are prohibited 1/5–31/10; rod and spearfishing are allowed.'):T('Ως την ισοβαθή των 5 m: τα δίχτυα από σκάφος απαγορεύονται 1/5–31/10 (σήμερα όχι).','To the 5 m depth line: nets from a boat are prohibited 1/5–31/10 (not today).')}; }};
var PRO={is:function(z){ return z.rk==='pro'; },
  at:function(){ return {k:'ok',t:T('Αφορά μόνο επαγγελματικά εργαλεία (γριγρί, τράτα, δράγα)· όχι το καλάμι, το ψαροντούφεκο ή τη συρτή.','Applies only to commercial gear (purse seine, trawl, dredge); not rod, spearfishing or trolling.')}; }};
/* m-zones-fix: μόνο για τη σχεδίαση (χάρτης/υπόμνημα/φύλλο), όχι για τον έλεγχο της εξόδου: πότε απαγορεύεται και η διέλευση σκαφών.
   Θαλασσινές Σπηλιές Αγίας Νάπας (ΚΔΠ 46/2023): ψάρεμα όλο τον χρόνο· διέλευση/αγκυροβόληση σκαφών 1/11–30/4 */
var BOATWIN=[{is:function(z){ return /Θαλασσινών Σπηλιών Αγίας Νάπας/.test(z.n||''); },boats:function(d){ return inMd(d,'11-01','04-30'); },bwin:'1/11–30/4'}];
LARA.boats=function(d){ return inMd(d,'05-01','10-31'); }; LARA.from='1/5'; LARA.win=[T('Σκάφη 1/5–31/10','Boats 1/5–31/10'),T('ψάρεμα (εκτός ακτής) 1/6–30/9','fishing (except shore) 1/6–30/9')];
var RULES=[SWIM,NETS5,PRO,LARA];
function ruleOf(z){ if(!z) return null; for(var i=0;i<RULES.length;i++) if(RULES[i].is(z)) return RULES[i]; return null; }

B.zoneMode=mode;
B.zoneRule=function(z,m,d){ var r=ruleOf(z); return r?r.at(m||mode(),d||new Date()):null; };
/* για το φύλλο της περιοχής στον χάρτη: σήμερα, για κάθε τρόπο ψαρέματος */
B.zoneToday=function(z,d){ var r=ruleOf(z); if(!r) return null; d=d||new Date();
  var M=[['boat',T('Βάρκα','Boat')],['shore',T('Καλάμι από στεριά','Rod from shore')],['spear',T('Ψαροντούφεκο','Spearfishing')]];
  var rows=M.map(function(x){ var o=r.at(x[0],d); return {m:x[0],n:x[1],k:o.k,t:o.t}; });
  return {rows:rows,off:rows.every(function(x){ return x.k!=='ban'; })}; };
/* m-zones-fix (Dinos 15/12 19:17): μία κατάσταση ανά περιοχή για χάρτη, υπόμνημα και φύλλο.
   'noentry' = ισχύει τώρα και απαγορεύει και τη διέλευση σκαφών · 'nofish' = ισχύει τώρα · 'off' = εποχική, σήμερα δεν ισχύει (from: πότε ξεκινά) */
var NOBOAT=/διέλευση[^.]*σκαφ/i, DATED=/από\s*\d+\/\d+|κατά τους μήνες|μέχρι\s*\d+\/\d+/i;
B.zoneState=function(z,d){ d=d||new Date(); var r=ruleOf(z); for(var bi=0;bi<BOATWIN.length;bi++) if(BOATWIN[bi].is(z||{})) return {k:BOATWIN[bi].boats(d)?'noentry':'nofish',bwin:BOATWIN[bi].bwin};
  if(r&&r.boats){ if(r.boats(d)) return {k:'noentry'}; var td=B.zoneToday(z,d); if(td&&td.off) return {k:'off',from:r.from||null,win:r.win||null}; return {k:'nofish'}; }
  if(r){ var t2=B.zoneToday(z,d); if(t2&&t2.off) return {k:'off',from:r.from||null,win:r.win||null}; }
  var tx=String(z&&z.d||''); if(NOBOAT.test(tx)&&!DATED.test(tx)&&!/διέλευση[^.]*επιτρέπεται/i.test(tx)) return {k:'noentry'}; /* Δασούδι: «Η διέλευση σκαφών επιτρέπεται» */
  return {k:'nofish'}; };
B.zonePeriod=function(z){ var r=ruleOf(z); if(r&&r.win) return r.win.slice(); var b=null; for(var i=0;i<BOATWIN.length;i++) if(BOATWIN[i].is(z||{})) b=BOATWIN[i]; return b?[T('Σκάφη ','Boats ')+b.bwin]:null; }; /* m-zone-details */
B.zoneSeasonal=function(z){ return !!(z&&(z.se===1||z.se==='Seasonal')); };
})();
