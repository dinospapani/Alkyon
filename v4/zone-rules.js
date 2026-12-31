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

/* ---------- m-nets-zone (Λ6, Dinos 30/12/2026 23:29, 1/1/2027 00:27): δίχτυα στην Κύπρο ----------
   Πηγές, διαβασμένες 1/1/2027: Καν. 8(2) (ΚΔΠ 416/2019): κανένα δίχτυ από σκάφος από την ακτή ως την ισοβαθή των 5 m, 1/5–31/10 ·
   Καν. 7(1), 7(2) (ΚΔΠ 256/2024) και άρθρο 13(3)(εΓ) του Νόμου: χωρίς σκάφος μόνο με ειδική άδεια · Καν. 17Α(4): εργαλείο που δεν προβλέπεται για ερασιτέχνη απαγορεύεται · όρος 15 των Όρων ΤΑΘΕ 2026: ούτε χρήση ούτε κατοχή διχτυών στο ερασιτεχνικό σκάφος. ⚠ Οι όροι θάλασσας 2027 δεν είχαν βγει 1/1/2027: ξαναελέγχεται.
   Το μέγιστο μήκος ΔΕΝ γράφεται: ο Νόμος (36(Ι)/2026) λέει 40 m, ο Κανονισμός 25 m. Μόνο κείμενο και σχέδιο: ειδοποιήσεις και B.zoneCheck δεν αλλάζουν (NETS5 μένει 'ok'). */
var h=B.h, GK='alkyon-gear';
function cyDay(ms){ if(typeof ms==='string') return ms; try{ return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Nicosia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms)); }catch(e){ var d=new Date(ms); return d.getFullYear()+'-'+md(d); } }
/* πέφτει κάποια μέρα από a ως b στο 1/5–31/10; a, b = ms (γίνονται ημερομηνία Κύπρου) ή έτοιμη ημερομηνία «2026-05-01» από τη φόρμα */
function season(a,b){ if(!a) return false; var x=cyDay(a), y=b?cyDay(b):x; if(y<x) y=x; var i=+x.slice(0,4), n=+y.slice(0,4); for(;i<=n;i++) if(x<=i+'-10-31'&&y>=i+'-05-01') return true; return false; }
/* θέση στην Κύπρο· χωρίς θέση μετρά η χώρα του χρήστη */
function cyAt(p){ var c=null; try{ if(p) c=B.countryAt?B.countryAt(p[0],p[1]):(B.region?B.region(p[0],p[1]):null); if(!p||c==null) c=B.country?B.country():''; }catch(e){} return c==='cy'; }
function dam(p){ try{ return !!(p&&B.damPl&&B.damPl({lat:p[0],lon:p[1]})); }catch(e){ return false; } }
/* μία γραμμή ανά φάση: ρίψη και ανέβασμα δεν ενώνονται μεταξύ τους */
function linesOf(it){ return ['set','haul'].map(function(k){ var s=it&&it[k], o=[]; if(!s) return o; if(s.a) o.push(s.a); ((B.gearPhase&&B.gearPhase(it,k))||s.pts||[]).forEach(function(q){ if(q) o.push(q); }); if(s.b) o.push(s.b); return o; }); }
function ptsOf(it){ return [].concat.apply([],linesOf(it)); }
/* και ανάμεσα στα σημεία, κάθε ~50 m: δίχτυ που περνά μέσα από τη ζώνη με τις άκρες έξω */
function dense(ps){ var o=[]; (ps||[]).forEach(function(q,i){ var p=ps[i-1]; if(p){ var dy=(q[0]-p[0])*111200, dx=(q[1]-p[1])*91000, n=Math.min(400,Math.floor(Math.sqrt(dx*dx+dy*dy)/50)); for(var k=1;k<=n;k++) o.push([p[0]+(q[0]-p[0])*k/(n+1),p[1]+(q[1]-p[1])*k/(n+1)]); } o.push(q); }); return o; }
function live(){ var g=B.ls.get(GK,null); return (g&&Array.isArray(g.items)?g.items:[]).filter(function(i){ return i&&i.type==='net'&&i.state&&i.state!=='done'; }); }
function liveCy(){ return live().filter(function(i){ return cyAt(ptsOf(i)[0]||null); }); }
function tripNet(){ var s=B.ls.get('alkyon-safe',null); return !!(s&&s.active&&s.ctx&&s.ctx.h==='net'); }
/* πάνω στο όριο μετρά ως μέσα (±~30 m): τα πολύγωνα είναι χοντρικά. null = δεν έχουν φορτώσει τα όρια */
function inZone(ps){ var Z=B.dlsZones; if(!Z||!Z.active||!Z.active()||!Z.netAt) return null; return dense(ps).some(function(p){ return [[0,0],[.0003,0],[-.0003,0],[0,.00035],[0,-.00035]].some(function(d){ return Z.netAt(p[0]+d[0],p[1]+d[1]); }); }); }
function warn(ps,a,b){ return season(a,b)&&inZone(ps)===true; }
function warnIt(it){ if(!it||!it.set||it.set.unknown) return false; var hh=it.haul||{}; return linesOf(it).some(function(l){ return warn(l,it.set.ta,hh.tb||it.done||Date.now()); }); }
function need(fn,no){ var Z=B.dlsZones; if(Z&&Z.active&&Z.active()) return false; if(!B.loadScripts) return false; (Z?Promise.resolve():B.loadScripts(['dlsnames.js','dlszones.js'])).then(function(){ return B.dlsZones&&B.dlsZones.load(); }).then(function(){ if(B.dlsZones&&B.dlsZones.active()) fn(); else if(no) no(); }).catch(function(){ if(no) no(); }); return true; }
var WHO=T('Ερασιτέχνες στην Κύπρο: ','Recreational fishers in Cyprus: '), BAN=T('απαγορεύεται να χρησιμοποιείτε ή να έχετε δίχτυα στο σκάφος, όλο τον χρόνο.','you must not use or carry nets on the boat, all year.');
var SHORE=T('Και χωρίς σκάφος απαγορεύονται, εκτός αν έχετε ειδική άδεια του ΤΑΘΕ· η ερασιτεχνική δεν αρκεί.','Without a boat they are also prohibited, unless you hold a special DFMR permit; a recreational licence is not enough.');
function note(w,past){ return h('div',{class:'warnbox netnote'},h('p',null,h('b',{text:WHO}),BAN+' '+SHORE+(past?' '+T('Στα φράγματα τα δίχτυα απαγορεύονται.','Nets are prohibited in reservoirs.'):'')),
  w?h('p',{class:'nz',text:'⚠ '+T('Πιθανή ζώνη απαγόρευσης διχτυών από σκάφος (1/5–31/10). Τα όρια είναι ενδεικτικά.','Possible zone where nets from a boat are prohibited (1 May–31 Oct). Boundaries are approximate.')}):null,
  h('p',{text:T('Η καταγραφή δεν αποτελεί άδεια. Ισχύουν και άλλοι περιορισμοί.','Logging is not permission. Other restrictions apply.')})); }
function sheetBody(){ return h('div',{class:'netsheet'},
  h('p',{class:'p'},h('b',{text:WHO}),BAN+' '+SHORE+' '+T('Σε περιοχές λουομένων απαγορεύονται ακόμη και με την ειδική άδεια.','In bathing areas they are prohibited even with the special permit.')),
  h('p',{class:'p'},h('b',{text:T('Για όλους, και με επαγγελματική άδεια: ','For everyone, including licensed professionals: ')}),T('από την ακτή ως τα 5 m βάθος, τα δίχτυα από σκάφος απαγορεύονται 1/5–31/10. Τους άλλους μήνες η απαγόρευση για τους ερασιτέχνες παραμένει· για τους επαγγελματίες ισχύουν η άδεια και οι κανόνες τους.','from the shore to the 5 m depth line, nets from a boat are prohibited 1 May–31 Oct. In the other months the ban for recreational fishers remains; professionals follow their licence and rules.')),
  h('p',{class:'p',text:T('Αυτός ο περιορισμός αφορά μόνο δίχτυα. Μπορεί να ισχύουν άλλες απαγορεύσεις.','This restriction is only about nets. Other restrictions may apply.')}),
  !tripNet()&&liveCy().length?h('p',{class:'sub',text:T('Φαίνεται επειδή έχεις δίχτυ σε εξέλιξη.','Shown because you have a net in progress.')}):null); }
B.nets={on:function(){ return tripNet()||liveCy().length>0; },cy:cyAt,noNet:function(p){ return cyAt(p)&&dam(p); },live:liveCy,season:season,warn:warn,warnIt:warnIt,need:need,note:note,sheetBody:sheetBody,
  title:T('Δίχτυα: ζώνη ως 5 m βάθος','Nets: shore to 5 m depth line'),log:T('Κατέγραψε ρίψη','Log a set')};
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
