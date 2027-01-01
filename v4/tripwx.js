/* Alkyon 4 · m-trip-wxcard / m-trip-backby / m-trip-mob-gps (Dinos 1/1/2027 18:44, 18:59 «Ναι»· brief claude/alkyon-m-trip-wxcard-brief-2027-01-01.md §3)
   ΜΟΝΟ οι κανόνες, καθαρές συναρτήσεις χωρίς οθόνη. ⚠ ασφάλεια: όρια, επιστροφή, GPS.
   - Η γραμμή πάνω αφορά ΠΑΝΤΑ τη θέση σου τώρα, ό,τι κι αν δείχνει η κάτω κάρτα.
   - Γνωστή υπέρβαση ή ενεργή προειδοποίηση μένει ακόμη κι αν λείπει άλλο δεδομένο (P0 Dot). Κανένα «✓» όταν λείπει κάτι.
   - Δεν αλλάζει εδώ η ώρα επιστροφής της εξόδου ούτε πότε ειδοποιείται η επαφή. */
(function(G){
'use strict';
var H=3600000, MIN=60000, FIX=60000, BUF=30*MIN;
function floorH(ms){ return Math.floor(ms/H)*H; }
/* στίγμα εξόδου: πάνω από 60″ (ή άγνωστης ώρας, ή πάνω από 5′ στο μέλλον) = χάθηκε. Το MOB κρατά το δικό του, αυστηρότερο όριο (15″, mobStale) */
function gpsLost(t,now){ t=+t; return !(t>0&&t<=now+5*MIN&&now-t<=FIX); }
/* πόσο κρατά η επιστροφή, σε λεπτά, από την πλευρά της προσοχής: μήκος ΘΑΛΑΣΣΙΑΣ διαδρομής ÷ (ταχύτητα σκάφους × συντελεστής κύματος 1 / 0,8 / 0,6 / 0,4).
   Λείπει κάτι → null (ποτέ ευθεία, ποτέ προεπιλεγμένη ταχύτητα, ποτέ «χωρίς κύμα») */
function waveK(m){ return m<0.5?1:m<1?0.8:m<=1.5?0.6:0.4; }
function num(v){ return typeof v==='number'&&isFinite(v); }
function homeMin(o){ if(!o||!num(o.len)||o.len<0||!num(o.kn)||!(o.kn>0)||!num(o.wave)||o.wave<0) return null; return o.len/1852/(o.kn*waveK(o.wave))*60; }
/* Γ · «Ξεκίνα επιστροφή έως»: η νωρίτερη ώρα από (α) χάλασμα − 60′, νύχτα − 90′ (κανόνας της Πρόγνωσης) και (β) χάλασμα − διάρκεια − 30′.
   o = {bad: ms που χαλάει, night, home: λεπτά ή null, boat: επιστροφή με σκάφος, fix: ώρα στίγματος, now}
   → by: «έως» ms · now: η ώρα πέρασε · turn: μόνο η ώρα που χαλάει (σκάφος που δεν ξέρουμε, χωρίς GPS) · leave: ακτή ή όχθη, «να έχεις φύγει πριν» */
function backBy(o){ if(!o||!num(o.bad)) return null; if(o.bad<=o.now) return {k:'now',bad:o.bad}; if(!o.boat) return {k:'leave',bad:o.bad,act:o.bad-(o.night?90:60)*MIN<=o.now}; /* ακτή, καγιάκ, κατάδυση: δεν ξέρουμε πόσο χρόνο θέλουν· ποτέ «φύγε την ώρα που χαλάει». act: μένει κάτω από 60′ / 90′ */
  var a=o.bad-(o.night?90:60)*MIN; if(!num(o.home)||o.home<0||gpsLost(o.fix,o.now)) return {k:'turn',bad:o.bad,act:a<=o.now}; /* act: ακόμη και με τον απλό κανόνα έπρεπε να έχεις ξεκινήσει */
  var t=Math.floor(Math.min(a,o.bad-o.home*MIN-BUF)/MIN)*MIN; return t<=o.now?{k:'now',bad:o.bad}:{k:'by',ms:t,bad:o.bad}; }
/* ποια μέσα γυρίζουν με δική τους ταχύτητα: μόνο το σκάφος (m = medium() του storm-trip.js) */
function isBoat(m){ return !!m&&(m.k==='boat'||(m.sub==='boat'&&(m.k==='spear'||m.k==='bank'))); }
/* Β · μία γραμμή, με σειρά. o = {now, hours:[{ms, lv: 2 εκτός / 1 / 0 / −1 άγνωστο, k: αιτία, miss}], due, fix, home, m, storm: κατάσταση storm-trip (k, stage, at ή ep.at)}
   → {k:'out'|'storm'|'later'|'na'|'near'|'night'|'ok', also:[ό,τι άλλο ισχύει], bad, back, until, tone:'red'|'yellow'|'grey'|'night'|'green'} */
function line(o){ var now=o.now, n0=floorH(now), by={}, hs=(o.hours||[]).filter(function(q){ return q&&num(q.ms)&&q.ms+H>now; }).sort(function(a,b){ return a.ms-b.ms; }); hs.forEach(function(q){ by[q.ms]=q; });
  var due=num(o.due)?o.due:null, end=due!=null&&due>now?due:now+(due!=null?3:24)*H, cur=by[n0]||null, lost=gpsLost(o.fix,now), boat=isBoat(o.m), st=o.storm||{k:'ok'}, c=[];
  /* γνωστή υπέρβαση: μετρά και με στοιχεία που λείπουν */
  var bad=hs.filter(function(q){ return q.ms>n0&&q.ms<=end&&q.lv===2&&q.k!=='storm'; })[0]||null, out=!!(cur&&cur.lv===2&&cur.k!=='storm');
  function leave(ms,night){ var b=backBy({bad:ms,night:night,home:o.home,boat:boat,fix:o.fix,now:now}); return {back:b,at:b.k==='by'?b.ms:b.k==='now'||b.act?now:ms-(night?90:60)*MIN}; }
  var sAt=num(st.at)?st.at:st.ep&&num(st.ep.at)?st.ep.at:null;
  if(out) c.push({k:'out',p:1,at:0}); if(st.k==='storm'&&st.stage===3) c.push({k:'storm',p:1,at:1});
  /* μελλοντικοί κίνδυνοι: πρώτος εκείνος με την πιο επείγουσα ώρα ΑΝΑΧΩΡΗΣΗΣ, όχι σταθερή σειρά */
  if(st.k==='storm'&&st.stage!==3) c.push({k:'storm',p:2,at:st.stage===2||sAt==null?now:leave(sAt,false).at});
  if(bad&&!out){ var L=leave(bad.ms,!!bad.n); c.push({k:'later',p:2,at:L.at,bad:bad.ms,why:bad.k,back:L.back}); }
  /* λείπει κάτι ως την επιστροφή ή ως το γνωστό χάλασμα: καμία ώρα χωρίς στοιχεία δεν μετρά ως καλή */
  var to=bad?bad.ms:end, na=lost?'gps':'', t; for(t=n0;!na&&t<to;t+=H){ var q=by[t]; if(!q) na='gap'; else if(q.lv<0) na='lv'; else if(q.miss&&q.lv<2) na='miss'; } if(!na&&st.k==='gap') na='storm';
  if(na) c.push({k:'na',p:3,at:0,why:na});
  var near=hs.filter(function(q){ return q.ms<to&&q.lv===1&&q.k!=='night'&&!q.miss; })[0]; if(near) c.push({k:'near',p:4,at:near.ms,why:near.k});
  if(cur&&cur.lv===1&&cur.k==='night') c.push({k:'night',p:5,at:0});
  if(!c.length) c.push({k:'ok',p:6,at:0});
  c.sort(function(a,b){ return a.p-b.p||a.at-b.at; });
  var m=c[0], tone={out:'red',storm:'yellow',later:'yellow',na:'grey',near:'yellow',night:'night',ok:'green'}[m.k]; if(m.k==='night'&&na) tone='grey';
  var r={k:m.k,tone:tone,also:c.slice(1).map(function(x){ return x.k; }),why:m.why||'',gps:lost?'lost':'ok',until:end}; c.forEach(function(x){ if(x.k==='later'){ r.bad=x.bad; r.back=x.back; r.badWhy=x.why; } if(x.k==='na') r.na=x.why; }); return r; }
/* ως πού φτάνει το «μέσα στα όρια» (P0 Dot, 1/1/2027 21:55): μόνο ΣΥΝΕΧΟΜΕΝΕΣ ώρες που ελέγχθηκαν, από την τρέχουσα. Σταματά στην πρώτη ώρα που λείπει, δεν έχει κρίση, έχει στοιχεία που λείπουν, ή δεν είναι πράσινη.
   night=false: σταματά και στο σκοτάδι. night=true (είναι ήδη νύχτα): οι νυχτερινές ώρες μέσα στα όρια μετρούν. → {ms: τέλος, k: γιατί σταματά ('night'|'gap'|'na'|'end'|αιτία)} ή null αν ούτε η τρέχουσα ώρα δεν ελέγχθηκε */
function okTo(hours,now,night){ var by={}, t=floorH(now), q; (hours||[]).forEach(function(h){ if(h&&num(h.ms)) by[h.ms]=h; }); function good(h){ return !!h&&!h.miss&&(h.lv===0||(night&&h.lv===1&&h.k==='night')); } if(!good(by[t])) return null;
  var last=t; while(good(by[last+H])) last+=H; q=by[last+H]; var more=false; for(var m in by) if(+m>last+H) more=true; return {ms:last+H,k:!q?(more?'gap':'end'):q.lv<0?'na':q.miss&&q.lv<2?'na':q.k||'lim'}; }
/* Ε · κεντρικό κουμπί: πράσινο μόνο όταν η γραμμή είναι πράσινη ή νύχτα μέσα στα όρια, χωρίς τίποτε άλλο· η καθυστέρηση μένει κόκκινη */
function fab(l,mob,late){ return late?'late':!mob&&l&&(l.k==='ok'||l.k==='night')&&!l.also.length?'go':'neutral'; }
var API={okTo:okTo,gpsLost:gpsLost,homeMin:homeMin,waveK:waveK,backBy:backBy,isBoat:isBoat,line:line,fab:fab,FIX:FIX};
if(typeof module!=='undefined'&&module.exports){ module.exports=API; return; }
G.AlkyonTripWx=API;
})(typeof window!=='undefined'?window:globalThis);
