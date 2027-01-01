/* Alkyon 4 · §16 Σύνοψη εξόδου (trip-summary, 2/12/2026).
   Στο «Τέλος εξόδου» και στις λεπτομέρειες της εξόδου: Τι δούλεψε · Τι δεν δούλεψε · Τι να δοκιμάσεις.
   - Τι δούλεψε / Τι δεν δούλεψε: μόνο από τα ψάρια και τα χαμένα της εξόδου (υπολογίζονται κάθε φορά, ώστε μια διόρθωση στο ψάρι να φαίνεται).
   - Τι να δοκιμάσεις: μόνο όταν το προσωπικό μοντέλο (personal.js, B.adv.model) είναι έτοιμο, με τα ίδια φρένα (ready / progress).
     Κρατιέται μέσα στην έξοδο (t.sum) τη στιγμή που τελείωσε, για να ξαναβλέπεται όπως δόθηκε.
   - Ο βαθμός: ΜΟΝΟ ο AlkyonScore που κρατήθηκε στην αρχή της εξόδου (t.scoreH). Δεν υπολογίζεται νέος βαθμός, δεν αλλάζει κανένα βάρος.
   Τα ψάρια από εργαλεία (δίχτυα κ.λπ.) και οι λαγοκέφαλοι μένουν έξω από την ανάλυση του καλαμιού, όπως στα insights/whycatch.
   Μόνο για τον χρήστη: ο φίλος βλέπει μόνο ό,τι επιστρέφει το friend_view (είδος/πλήθος/κιλά/μήκος/ώρα), όχι το t.sum. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN;
var GAP_MIN=60;              /* διάστημα χωρίς τσίμπημα που αξίζει να ειπωθεί */
var SUG_M=1.15, SUG_H=2;  /* ίδιο κατώφλι «πιάνεις πιο συχνά» με το «Γιατί έπιασα εδώ;» (≥ ×1,15, ≥ 2 ώρες) */
/* 3/12 (Dinos): η βεβαιότητα μετρά ΕΞΟΔΟΥΣ, όχι ψάρια — μία έξοδος με πολλά ψάρια (π.χ. 10 kg σαργοί) δεν πρέπει να «φουσκώνει» τη βεβαιότητα */
var OUT_MIN=3, OUT_MID=[4,5], OUT_HI=[6,8];  /* [με ψάρι, σύνολο εξόδων με τη συνθήκη] */
var KEYS=['block','moon','ptrend','wind'];

function pad(n){ return (n<10?'0':'')+n; }
/* tz-history (§25): ώρες στην ώρα του τόπου της εξόδου (TZ ορίζεται ανά έξοδο στο facts/card) */
var TZ=null;
function hmOf(ms){ if(B.tzh) return B.tzh.hm(ms,TZ); var d=new Date(ms); return pad(d.getHours())+':'+pad(d.getMinutes()); }
function hrOf(ms){ return B.tzh?B.tzh.hour(ms,TZ):new Date(ms).getHours(); }
function msOf(b){ try{ if(B.biteMs){ var v=B.biteMs(b); if(isFinite(v)) return v; } }catch(e){}
  if(!b||!b.date||!b.time) return null; var p=b.date.split('-').map(Number), q=b.time.split(':').map(Number); if(p.length<3||q.length<2||isNaN(p[0])||isNaN(q[0])) return null; return new Date(p[0],p[1]-1,p[2],q[0],q[1]).getTime(); }
function cnt(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function DN(x){ try{ return window.dataName?window.dataName(x):x; }catch(e){ return x; } }
function BN(x){ try{ return window.baitName?window.baitName(x):DN(x); }catch(e){ return x; } } /* nc263: όνομα δολώματος */
function isPest(b){ try{ return !!(B.pest&&B.pest(b)); }catch(e){ return false; } }
function techOf(b){ var v=(b.tech||'').trim(); try{ if(v&&window.techCanon) v=window.techCanon(v); }catch(e){} return v||(b.troll?(b.troll.m==='bottom'?T('Συρτή βυθού','Deep / bottom trolling'):T('Συρτή αφρού','Surface trolling')):''); }
function lureName(tk){ try{ if(!tk||!B.lure||!B.lure.label) return ''; var x=B.store.get('tackle',tk); return x?B.lure.label(x):''; }catch(e){ return ''; } }
function inc(m,k,n){ if(!k) return; m[k]=(m[k]||0)+(n||1); }
function top(m,n){ return Object.keys(m).sort(function(a,b){ return m[b]-m[a]||(a<b?-1:1); }).slice(0,n).map(function(k){ return [k,m[k]]; }); }
function eventsOf(t){ try{ var S=B.store; return S.raw('bites').filter(function(b){ var m; return b&&!b.deleted&&((t.sid&&b.trip===t.sid)||(b.trip&&b.trip===t.id)||(!t.sid&&!b.trip&&t.startMs&&(m=msOf(b))!=null&&m>=t.startMs-600000&&m<=t.endMs+600000)); }); }catch(e){ return []; } }

/* ---------- Τι δούλεψε / Τι δεν δούλεψε (από τα δεδομένα της εξόδου) ---------- */
function facts(t,evs){
  TZ=B.tzh?B.tzh.tripTz(t,evs):null;
  evs=(evs||[]).map(function(b){ return {b:b,ms:msOf(b)}; }).filter(function(x){ return x.ms!=null; }).sort(function(a,b){ return a.ms-b.ms; });
  var rod=evs.filter(function(x){ return !x.b.gear&&!isPest(x.b); }), fish=rod.filter(function(x){ return !x.b.miss; }), lost=rod.filter(function(x){ return x.b.miss; });
  var gear=evs.filter(function(x){ return x.b.gear&&!x.b.miss&&!isPest(x.b); }).reduce(function(s,x){ return s+cnt(x.b); },0);
  var W={n:0,kg:0,nokg:0,sp:{},hr:{},place:{},tech:{},bait:{},lure:{},wind:[],wave:[],depth:[],moon:{}};
  fish.forEach(function(x){ var b=x.b, n=cnt(b); W.n+=n; W.kg+=b.rel?0:(+b.kg||0); if(!b.rel&&!(+b.kg>0)) W.nokg+=n; inc(W.sp,b.species?DN(b.species):'',n); inc(W.hr,hrOf(x.ms),n);
    inc(W.place,(b.place||'').trim(),n); inc(W.tech,techOf(b)?DN(techOf(b)):'',n); inc(W.bait,(b.bait||'').trim()?BN(window.baitBase?window.baitBase(b.bait.trim()):b.bait.trim()):'',n); inc(W.lure,b.lure&&b.lure.tk?lureName(b.lure.tk):'',n);
    if(b.wind!=null&&b.wind!==''&&!isNaN(+b.wind)) W.wind.push(+b.wind); if(b.wave!=null&&b.wave!==''&&!isNaN(+b.wave)) W.wave.push(+b.wave); if(b.depth!=null&&b.depth!==''&&!isNaN(+b.depth)) W.depth.push(+b.depth);
    try{ if(window.PF&&PF.moonPhase){ var f=PF.moonPhase(x.ms).f; inc(W.moon,Math.round(f*8)%8,n); } }catch(e){} });
  var hb=top(W.hr,1)[0], rng=function(a){ return a.length?[Math.min.apply(null,a),Math.max.apply(null,a)]:null; };
  var worked=W.n?{n:W.n,kg:Math.round(W.kg*10)/10,nokg:W.nokg,species:top(W.sp,3),first:fish[0].ms,last:fish[fish.length-1].ms,bestHour:hb?{h:+hb[0],n:hb[1]}:null,
    places:top(W.place,2),tech:top(W.tech,2),bait:top(W.bait,2),lures:top(W.lure,2),wind:rng(W.wind),wave:rng(W.wave),depth:rng(W.depth),moon:top(W.moon,1).map(function(x){ return +x[0]; })[0]}:null;
  if(worked&&worked.moon==null) delete worked.moon;
  /* διαστήματα χωρίς κανένα τσίμπημα (ψάρι ή χαμένο), από την αρχή ως το τέλος */
  var gaps=[], a=t.startMs, end=t.endMs;
  if(a&&end&&end>a){ rod.filter(function(x){ return x.ms>=a&&x.ms<=end; }).map(function(x){ return x.ms; }).concat([end]).forEach(function(m){ if(m-a>=GAP_MIN*60000) gaps.push([a,m]); a=Math.max(a,m); });
    gaps.sort(function(p,q){ return (q[1]-q[0])-(p[1]-p[0]); }); gaps=gaps.slice(0,2).sort(function(p,q){ return p[0]-q[0]; }); }
  /* τεχνικές / δολώματα / τεχνητά που δοκιμάστηκαν χωρίς ψάρι: όσα εμφανίζονται μόνο σε χαμένα, και τα τεχνητά της εξόδου με ≥ 15′ χωρίς ψάρι */
  var tried=[], okT={}, okB={}; var BB=function(v){ v=String(v||'').trim(); return window.baitBase?window.baitBase(v):v; }; /* nc263: «Σαρδέλα (κομμάτι)» = Σαρδέλα */ fish.forEach(function(x){ okT[techOf(x.b)]=1; okB[BB(x.b.bait)]=1; });
  lost.forEach(function(x){ var tt=techOf(x.b), bb=BB(x.b.bait); if(tt&&!okT[tt]&&tried.indexOf(DN(tt))<0) tried.push(DN(tt)); if(bb&&!okB[bb]&&tried.indexOf(BN(bb))<0) tried.push(BN(bb)); });
  if(!fish.length&&(t.tech||'').trim()&&tried.indexOf(DN(t.tech.trim()))<0) tried.push(DN(t.tech.trim()));
  try{ if(t.lure&&B.lure&&B.lure.stats) B.lure.stats(t).forEach(function(o){ if(!o.n&&o.h>=0.25){ var nm=lureName(o.tk); if(nm&&tried.indexOf(nm)<0) tried.push(nm); } }); }catch(e){}
  return {worked:worked,gear:gear,lost:lost.map(function(x){ return {ms:x.ms,sp:x.b.species?DN(x.b.species):''}; }),gaps:gaps,tried:tried.slice(0,4)};
}

/* ---------- Τι να δοκιμάσεις (προσωπικό μοντέλο, με τα φρένα του) ---------- */
/* Βεβαιότητα ανά ΕΞΟΔΟΥΣ (3/12): w = έξοδοι όπου έπιασες ψάρι σε αυτή τη συνθήκη, n = έξοδοι όπου υπήρξε η συνθήκη.
   Υψηλή = το μοντέλο έχει αποδειχθεί καλύτερο από τον μέσο όρο (valid.gain > 0,05) ΚΑΙ w ≥ 6 σε n ≥ 8 ·
   Μέση = w ≥ 4 σε n ≥ 5 · Χαμηλή = w ≥ 3 · κάτω από 3 εξόδους με ψάρι δεν εμφανίζεται καθόλου. */
function confOf(o,M){ var ok=!!(M.valid&&M.valid.gain>0.05); return ok&&o.w>=OUT_HI[0]&&o.n>=OUT_HI[1]?'hi':o.w>=OUT_MID[0]&&o.n>=OUT_MID[1]?'mid':'lo'; }
function windCls(w){ if(w==null||w===''||isNaN(+w)) return null; w=+w; return w<8?0:w<=14?1:2; }
function biteIdx(b,utc){ var o={}; try{ var ms=window.PP&&PP.biteMs?PP.biteMs(b,utc):msOf(b);
  if(ms!=null&&typeof b.lat==='number') o.block=PP.phaseAt(ms,b.lat,b.lon,typeof b.tz==='number'?b.tz:utc); /* tz-history (§25) */ if(ms!=null) o.moon=PP.moonOf(ms);
  var pi=['fast','slow','stable','rise'].indexOf(b.ptrend); if(pi>=0) o.ptrend=pi; var wi=windCls(b.wind); if(wi!=null) o.wind=wi; }catch(e){} return o; }
function has(ix,k,i){ var v=ix[k]; return Array.isArray(v)?v.indexOf(i)>=0:v===i; }
/* μετρά εξόδους (όχι ψάρια) από το ιστορικό: σε πόσες υπήρχε η συνθήκη k=i και σε πόσες από αυτές πιάστηκε ψάρι με καλάμι σε αυτή */
function outings(k,i,hist,utc){ var n=0,w=0; (hist||[]).forEach(function(x){ var fish=x.fish.some(function(b){ return has(biteIdx(b,utc),k,i); }); if(fish||has(tripIdx(x.t,utc),k,i)) n++; if(fish) w++; }); return {n:n,w:w}; }
function history(cur){ try{ var S=B.store, by={}; S.raw('bites').forEach(function(b){ if(b&&!b.deleted&&b.trip&&!b.miss&&!b.gear&&!isPest(b)) (by[b.trip]=by[b.trip]||[]).push(b); });
  return S.raw('trips').filter(function(t){ return t&&!t.deleted&&t.startMs&&t.endMs&&!(cur&&t.id===cur.id&&!cur.endMs); }).map(function(t){ return {t:t,fish:t.sid&&by[t.sid]||[]}; }); }catch(e){ return []; } }
function tripIdx(t,utc){ var o={block:[]}; try{ if(!window.PP) return o; var a=t.startMs, e=t.endMs||a, lat=typeof t.lat==='number'?t.lat:(t.cond0&&t.cond0.lat), lon=typeof t.lon==='number'?t.lon:(t.cond0&&t.cond0.lon);
  if(a&&typeof lat==='number'){ for(var m=a;m<=e;m+=30*60000){ var p=PP.phaseAt(m,lat,lon,typeof t.tz==='number'?t.tz:utc); if(o.block.indexOf(p)<0) o.block.push(p); } }
  if(a) o.moon=PP.moonOf(a+(e-a)/2);
  var c=t.cond0||{}, pi=['fast','slow','stable','rise'].indexOf(c.ptrend); if(pi>=0) o.ptrend=pi;
  if(c.wind!=null&&!isNaN(+c.wind)){ var w=+c.wind; o.wind=w<8?0:w<=14?1:2; } }catch(e){} return o; }
function advice(t,M,hist){
  if(!M) return {ready:false};
  if(!M.ready){ var P=M.progress, N=P&&P.need; return {ready:false,progress:P&&N?{s:P.sessions,ns:N.sessions,h:Math.round(P.hours),nh:N.hours,c:P.catches,nc:N.catches}:null}; }
  var utc=0; try{ utc=B.adv&&B.adv.utcMin?B.adv.utcMin():0; }catch(e){}
  var ix=tripIdx(t,utc), items=[], had=0; if(hist===undefined) hist=history(t);
  KEYS.forEach(function(k){ var F=M.factors&&M.factors[k]; if(!Array.isArray(F)) return; var bi=-1, bo=null;
    F.forEach(function(fx,i){ if(!(fx&&fx.m>=SUG_M&&fx.h>=SUG_H)) return; var o=outings(k,i,hist,utc); if(o.w<OUT_MIN) return; if(bi<0||fx.m>F[bi].m){ bi=i; bo=o; } }); if(bi<0) return;
    if(has(ix,k,bi)){ had++; return; }
    var fx=F[bi]; items.push({k:k,i:bi,m:Math.round(fx.m*100)/100,w:bo.w,n:bo.n,conf:confOf(bo,M)}); });
  items.sort(function(a,b){ return b.m-a.m; });
  return {ready:true,items:items.slice(0,3),had:had,S:M.S,H:Math.round(M.H),C:M.C,proved:!!(M.valid&&M.valid.gain>0.05)};
}
function scoreOf(t){ if(!Array.isArray(t.scoreH)||!t.scoreH.length) return null; var v=t.scoreH.map(function(r){ return +r[1]; }).filter(function(x){ return isFinite(x); }); if(!v.length) return null;
  return {avg:Math.round(v.reduce(function(a,b){ return a+b; },0)/v.length),best:Math.max.apply(null,v)}; }

/* Τι κρατιέται μέσα στην έξοδο στο τέλος της (μόνο η συμβουλή όπως δόθηκε· τα υπόλοιπα βγαίνουν πάντα από τα ψάρια) */
function snapshot(t){ var M=null; try{ M=B.adv&&B.adv.model?B.adv.model():null; }catch(e){} return {v:1,at:Date.now(),try:advice(t,M)}; }
function compute(t,evs,M,hist){ return Object.assign({score:scoreOf(t)},facts(t,evs),{try:M===undefined?null:advice(t,M,hist)}); }

/* ---------- εμφάνιση ---------- */
var MOONS=EN?['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']:['Νέα σελήνη','Αύξων μηνίσκος','Πρώτο τέταρτο','Αύξουσα','Πανσέληνος','Φθίνουσα','Τελευταίο τέταρτο','Φθίνων μηνίσκος'];
var LB={block:function(i){ try{ return (EN?PP.LIGHT_EN:PP.LIGHT_EL)[i]; }catch(e){ return ''; } },
  moon:function(i){ return [T('νέα σελήνη','new moon'),T('α΄ τέταρτο','first quarter'),T('πανσέληνος','full moon'),T('δ΄ τέταρτο','last quarter')][i]; },
  ptrend:function(i){ return [T('πίεση που πέφτει απότομα','pressure falling fast'),T('πίεση που πέφτει αργά','pressure falling slowly'),T('σταθερή πίεση','steady pressure'),T('πίεση που ανεβαίνει','rising pressure')][i]; },
  wind:function(i){ return [T('ήπιος άνεμος','light wind'),T('μέτριος άνεμος','moderate wind'),T('δυνατός άνεμος','strong wind')][i]; }};
var CONF={hi:T('Υψηλή','High'),mid:T('Μέση','Medium'),lo:T('Χαμηλή','Low')};
function num(v,d){ return B.num?B.num(v,d):String(v); }
function list(a){ return a.map(function(x){ return x[0]+(x[1]>1?' ×'+x[1]:''); }).join(', '); }
function rngTxt(r,f){ if(!r) return ''; return r[0]===r[1]?f(r[0]):f(r[0])+'–'+f(r[1]); }
function windTxt(k){ return window.AlkyonUnits&&AlkyonUnits.wind?AlkyonUnits.wind(k):Math.round(k)+' kn'; }
function waveTxt(m){ return window.AlkyonUnits&&AlkyonUnits.wave?AlkyonUnits.wave(m):num(m,1)+' m'; }
function durTxt(ms){ var m=Math.round(ms/60000), hh=Math.floor(m/60), mm=m%60; return hh?hh+T(' ώρ. ',' h ')+(mm?mm+'′':''):mm+'′'; }
function sec(cls,title,lines){ var ul=h('ul',{class:'tsl'}); lines.forEach(function(l){ if(l) ul.append(h('li',null,typeof l==='string'?document.createTextNode(l):l)); }); return h('div',{class:'tss '+cls},h('h3',{text:title}),ul); }
function row(lbl,val){ return val?h('span',null,h('b',{text:lbl+': '}),document.createTextNode(val)):null; }

function card(t,opt){ try{
  opt=opt||{}; if(!t||!t.startMs) return null;
  var F=facts(t,opt.events||eventsOf(t)), W=F.worked, sc=scoreOf(t), c=h('section',{class:'card tsum'},h('h2',{text:T('Σύνοψη εξόδου','Trip summary')}));
  /* Τι δούλεψε */
  var wl=[];
  if(W){ wl.push(row(T('Ψάρια','Catches'),W.n+(W.kg?' · '+num(W.kg,1)+' kg'+(W.nokg?' + '+W.nokg+T(' χωρίς βάρος',' without a weight'):''):'')+(W.species.length?' · '+list(W.species):'')));
    wl.push(row(T('Ώρα','Time'),(W.first===W.last?hmOf(W.first):hmOf(W.first)+'–'+hmOf(W.last))+(W.bestHour&&W.n>1?' · '+T('τα περισσότερα ','most ')+pad(W.bestHour.h)+':00–'+pad((W.bestHour.h+1)%24)+':00 ('+W.bestHour.n+')':'')));
    if(W.places.length) wl.push(row(T('Σημείο','Spot'),list(W.places))); else if(t.spot) wl.push(row(T('Σημείο','Spot'),t.spot));
    if(W.tech.length) wl.push(row(T('Τεχνική','Technique'),list(W.tech)));
    if(W.lures.length) wl.push(row(T('Τεχνητό','Lure'),list(W.lures)));
    if(W.bait.length) wl.push(row(T('Δόλωμα','Bait'),list(W.bait)));
    var cd=[]; if(W.wind) cd.push(T('άνεμος ','wind ')+rngTxt(W.wind,windTxt)); if(W.wave) cd.push(T('κύμα ','waves ')+rngTxt(W.wave,waveTxt));
    if(W.depth) cd.push(T('βάθος ','depth ')+(window.AlkyonUnits&&AlkyonUnits.depthRange?AlkyonUnits.depthRange(W.depth[0],W.depth[1]):rngTxt(W.depth,function(x){ return num(x,0)+' m'; })));
    if(W.moon!=null) cd.push(MOONS[W.moon]); if(cd.length) wl.push(row(T('Συνθήκες','Conditions'),cd.join(' · ')));
  } else wl.push(T('Δεν καταγράφηκε ψάρι με καλάμι σε αυτή την έξοδο.','No rod catch was logged on this trip.'));
  if(F.gear) wl.push(T('Από εργαλεία (δίχτυα κ.λπ.): ','From gear (nets etc.): ')+F.gear+T(' ψάρια, χωριστά από το καλάμι.',' fish, kept apart from the rod.'));
  if(sc) wl.push(row(T('AlkyonScore της εξόδου','Trip AlkyonScore'),T('μέσος ','avg ')+sc.avg+' · '+T('καλύτερος ','best ')+sc.best+T(' (όπως ίσχυε στην αρχή)',' (as it was at the start)')));
  c.append(sec('ok',T('Τι δούλεψε','What worked'),wl));
  /* Τι δεν δούλεψε */
  var nl=[];
  F.gaps.forEach(function(g){ nl.push(hmOf(g[0])+'–'+hmOf(g[1])+': '+durTxt(g[1]-g[0])+T(' χωρίς τσίμπημα',' with no bite')); });
  if(F.lost.length) nl.push(F.lost.length+(F.lost.length===1?T(' χαμένο ψάρι',' lost fish'):T(' χαμένα ψάρια',' lost fish'))+' ('+F.lost.slice(0,4).map(function(x){ return hmOf(x.ms)+(x.sp?' '+x.sp:''); }).join(', ')+')');
  if(F.tried.length) nl.push(T('Χωρίς ψάρι: ','No fish with: ')+F.tried.join(', '));
  if(!nl.length) nl.push(T('Τίποτα αξιοσημείωτο: χωρίς μεγάλα κενά και χωρίς χαμένα.','Nothing notable: no long gaps and no lost fish.'));
  c.append(sec('no',T('Τι δεν δούλεψε','What did not work'),nl));
  /* Τι να δοκιμάσεις: η συμβουλή όπως δόθηκε στο τέλος (t.sum), αλλιώς τωρινή */
  var A=t.sum&&t.sum.try?t.sum.try:null, live=false; if(!A){ live=true; var M=null; try{ M=B.adv&&B.adv.model?B.adv.model():null; }catch(e){} A=advice(t,M); }
  var tl=[];
  if(!A.ready){ tl.push(T('Δεν υπάρχουν ακόμα αρκετά δεδομένα για προσωπική συμβουλή.','There is not enough data yet for personal advice.'));
    var P=A.progress; if(P) tl.push(T('Χρειάζονται: ','Needed: ')+Math.min(P.s,P.ns)+'/'+P.ns+T(' έξοδοι · ',' trips · ')+Math.min(P.h,P.nh)+'/'+P.nh+T(' ώρες · ',' hours · ')+Math.min(P.c,P.nc)+'/'+P.nc+T(' ψάρια',' catches')); }
  else { if(!A.items.length) tl.push(A.had?T('Η έξοδος είχε ήδη τις συνθήκες όπου πιάνεις πιο συχνά.','This trip already had the conditions where you catch most often.'):T('Δεν ξεχωρίζει ακόμα κάποια συνθήκη όπου πιάνεις πιο συχνά.','No condition stands out yet where you catch more often.'));
    A.items.forEach(function(it){ tl.push(h('span',null,h('b',{text:T('Δοκίμασε: ','Try: ')+LB[it.k](it.i)}),document.createTextNode(' · '+T('πιάνεις ','you catch ')+'×'+num(it.m,1)+T(' πιο συχνά · έπιασες σε ',' more often · you caught fish on ')+(it.w!=null?it.w+T(' από ',' of ')+it.n+T(' εξόδους',' trips'):'')),h('span',{class:'conf '+it.conf,text:T('Βεβαιότητα: ','Confidence: ')+CONF[it.conf]}))); });
    tl.push(h('small',{text:(A.proved?'':T('Το προσωπικό μοντέλο δεν έχει αποδειχθεί ακόμα καλύτερο από τον μέσο όρο: δες τα ως ένδειξη. ','Your personal model has not yet proved better than average: treat this as a hint. '))+T('Από ','From ')+A.S+T(' εξόδους, ',' trips, ')+A.H+T(' ώρες, ',' hours, ')+A.C+T(' ψάρια. Συσχέτιση, όχι αιτία.',' catches. Correlation, not cause.')})); }
  if(!live&&t.sum.at&&!opt.atEnd) tl.push(h('small',{text:T('Όπως δόθηκε στο τέλος της εξόδου.','As given at the end of the trip.')}));
  c.append(sec('try',T('Τι να δοκιμάσεις','What to try'),tl));
  return c; }catch(e){ return null; } }

/* Στο «Τέλος εξόδου», μετά τις ερωτήσεις: κρατά τη συμβουλή μέσα στην έξοδο και δείχνει τη σύνοψη */
function show(id){ try{ var t=B.store.get('trips',id); if(!t||t.deleted||!t.startMs) return;
  if(!t.sum){ t=Object.assign({},t,{sum:snapshot(t)}); B.store.save('trips',t); }
  /* 3/12 (Dinos): όχι αυτόματο φύλλο· μήνυμα με κουμπί «Δες τη σύνοψη» (αφού φύγει το «Ευχαριστώ» της ερώτησης θάλασσας) */
  var go=function(){ B.toast(T('Η έξοδος αποθηκεύτηκε.','Trip saved.'),12000,{label:T('Δες τη σύνοψη','See the summary'),fn:function(){ open(id,true); }}); };
  if(document.querySelector('.toast.on')) setTimeout(go,2700); else go(); }catch(e){} }
function open(id,atEnd){ try{ var t=B.store.get('trips',id); if(!t) return; var c=card(t,{atEnd:atEnd}); if(!c) return; var body=h('div',{class:'bform tsumf'},c), sh;
  body.append(h('button',{class:'btn pri full',type:'button',text:T('Εντάξει','OK'),onclick:function(){ sh.close(); }}));
  sh=B.sheet({title:T('Σύνοψη εξόδου','Trip summary'),body:body}); }catch(e){} }

B.tripSum={card:card,show:show,open:open,compute:compute,snapshot:snapshot,_facts:facts,_advice:advice,_score:scoreOf,_outings:outings};
})();
