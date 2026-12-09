/* Alkyon 4 · admin-conditions (6/12/2026, 1.14.155, Dinos 12:48 (ε) / 12:51 «Ναι όλα»): μόνιμη σελίδα Admin «Συνθήκες ψαριών (όλοι οι testers)»,
   όπως το dashboard της 6/12. Μόνο για διαχειριστές· διαβάζει από τη συνάρτηση public.admin_conditions (sql/2026-12-06-admin-conditions.sql,
   ΘΕΛΕΙ ΕΓΚΡΙΣΗ/ΕΚΤΕΛΕΣΗ). Μόνο πεδία συνθηκών, χρήστης = 6 χαρακτήρες hash, θέση ~1 km. Ενημερώνεται μόνη κάθε 5′ όσο είναι ανοιχτή.
   Ίδιοι υπολογισμοί με την εφαρμογή (pdyn.js, cdyn.js, effort.js, rate.js) και ίδιο γράφημα ψαριού με τις στρώσεις (bitewx.js). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, MIN=60000, EVERY=5*MIN;
var PH={peak:['κορυφή','peak'],low:['πάτος','low'],fall:['πέφτει','falling'],rise:['ανεβαίνει','rising']};
function load(){ var cl=B.cloud; if(!cl||!cl.rest) return Promise.reject(new Error('nocloud'));
  /* το cloud.rest απορρίπτει κάθε μη-ok απάντηση με «HTTP <κωδικός> …»· 404 / PGRST202 = η συνάρτηση δεν υπάρχει ακόμα (δεν έτρεξε το SQL) */
  return cl.rest('rpc/admin_conditions',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(r){ return r.json(); },function(e){ var m=String(e&&e.message||e); throw new Error(/HTTP 404|PGRST202/.test(m)?'nosql':/HTTP 403|42501|not admin/.test(m)?'noadmin':m); }); }
function rpc(name,body){ var cl=B.cloud; if(!cl||!cl.rest) return Promise.reject(new Error('nocloud'));
  return cl.rest('rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})}).then(function(r){ return r.json(); },function(e){ var m=String(e&&e.message||e); throw new Error(/HTTP 404|PGRST202/.test(m)?'nosql':/HTTP 403|42501|not admin/.test(m)?'noadmin':m); }); }
/* ανά κελί 1°: learnS2 όλων των σειρών + πόσοι διαφορετικοί testers· δημοσιεύονται μόνο κελιά με ≥ 3 testers (και ≥ 6 μετρήσεις, εντός ορίων) */
function s2Cells(rows){ var PD=B.pdyn, by={}, us={}; (rows||[]).forEach(function(x){ var k=Math.floor(+x.lat)+'|'+Math.floor(+x.lon); (by[k]=by[k]||[]).push({lat:+x.lat,lon:+x.lon,pts:x.pts}); (us[k]=us[k]||{})[x.u]=1; });
  var out=[]; Object.keys(by).forEach(function(k){ var t=PD.learnS2(by[k])[k]; if(!t) return; out.push({cell:k,n:t.n,users:Object.keys(us[k]).length,amp:t.amp,pk:t.pk,base:t.base,ok:t.ok,raw:t.raw}); });
  return out.sort(function(a,b){ return b.n-a.n; }); }
/* s2-model (1.14.168): το ίδιο χωρίς οθόνη, μία φορά τη μέρα από το κινητό του διαχειριστή (pdyn.js adminDaily) */
function s2Publish(){ return rpc('admin_s2_series').then(function(rows){ var pub=s2Cells(rows).filter(function(x){ return x.ok&&x.users>=3&&x.n>=6; });
  return rpc('admin_s2_publish',{p_cells:pub.map(pubRow)}); }).catch(function(){ return null; }); }
/* s2-model: δημοσιεύεται ο μέσος όρος των ΜΕΤΡΗΣΕΩΝ (raw)· κάθε εφαρμογή τον ενώνει με το κύμα του μοντέλου της (Bayes, K = 6) */
function pubRow(x){ return {cell:x.cell,n:x.n,users:x.users,amp:x.raw&&x.raw.amp>0?x.raw.amp:x.amp,pk:x.raw&&x.raw.amp>0?x.raw.pk:x.pk,base:x.base}; }
function s2Card(){ var c=h('section',{class:'card s2all'},h('h2',{text:T('Καθημερινό κύμα πίεσης (όλοι οι testers)','Daily pressure wave (all testers)')}),
    h('p',{class:'sub',text:T('Υπολογίζεται από τις σειρές 📱/⌚ όλων των ψαριών, ανά κελί 1°. Δημοσιεύονται μόνο κελιά με ≥ 3 testers και ≥ 6 μετρήσεις· οι εφαρμογές τα παίρνουν μία φορά τη μέρα.','Computed from all catches’ 📱/⌚ series, per 1° cell. Only cells with ≥ 3 testers and ≥ 6 measurements are published; apps pick them up once a day.')}));
  var out=h('div',{class:'s2res'}), btn=h('button',{type:'button',class:'btn pri s2go',text:T('Υπολόγισε και δημοσίευσε','Compute and publish'),onclick:function(){ btn.disabled=true; out.replaceChildren(h('p',{class:'sub',text:T('Υπολογισμός…','Working…')}));
    rpc('admin_s2_series').then(function(rows){ var cs=s2Cells(rows), pub=cs.filter(function(x){ return x.ok&&x.users>=3&&x.n>=6; });
      out.replaceChildren(); if(!cs.length) out.append(h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα σειρές μετρήσεων 12+ σημείων.','No measurement series of 12+ points yet.')}));
      cs.forEach(function(x){ out.append(h('div',{class:'row'},h('b',{text:x.cell.replace('|',' · ')+'°'}),h('span',{text:' '+x.n+T(' μετρήσεις · ',' measurements · ')+x.users+' testers · '+(x.ok?'±'+B.num(x.amp,2)+T(' hPa, κορυφή ~',' hPa, peak ~')+B.num(x.pk,1):T('εκτός ορίων / λίγα','outside limits / too few'))+(x.ok&&x.users>=3?' ✓':'')}))); });
      return rpc('admin_s2_publish',{p_cells:pub.map(pubRow)}).then(function(n){ out.append(h('p',{class:'foot',text:T('Δημοσιεύτηκαν ','Published ')+n+T(' κελιά.',' cells.')})); }); })
    .catch(function(e){ out.replaceChildren(h('p',{class:'sub',text:e&&e.message==='nosql'?T('Δεν είναι ακόμα ενεργό στον server: χρειάζεται η ενημέρωση της βάσης «s2-cells».','Not active on the server yet: the «s2-cells» database update is needed.'):e&&e.message==='noadmin'?T('Μόνο για διαχειριστές.','Admins only.'):T('Σφάλμα: ','Error: ')+(e&&e.message||e)})); })
    .then(function(){ btn.disabled=false; }); }});
  c.append(btn,out); return c; }
function bms(b){ try{ return B.biteMs(b); }catch(e){ return null; } }
function cnt(o,k,n){ o[k]=(o[k]||0)+(n||1); }
function bars(c,rows,fmt){ var mx=Math.max.apply(null,rows.map(function(r){ return r[1]; }).concat([1])); rows.forEach(function(r){ c.append(h('div',{class:'bar'},h('span',{class:'bl',text:r[0]}),h('span',{class:'bt'},h('i',{style:{width:Math.max(3,Math.round(r[1]/mx*100))+'%'}})),h('span',{class:'bv',text:fmt?fmt(r):String(r[1])}))); }); }
/* προβλήματα δεδομένων: μελλοντική ημερομηνία, χωρίς θέση, πιθανό λάθος πρόσημο (μακριά από τα άλλα ψάρια του ίδιου χρήστη, κοντά με αλλαγμένο «−») */
function problems(bs){ var now=Date.now(), out={future:[],nopos:[],sign:[],winv:[],wcut:[]}, byU={}, PD=window.AlkyonPdyn;
  bs.forEach(function(b){ (byU[b.u]=byU[b.u]||[]).push(b); });
  bs.forEach(function(b){ var w=b.wbaro; if(w&&(w.inv||(w.old&&w.old.inv))) out.winv.push(b); if(PD&&PD.wOk&&PD.wOk(w)&&PD.wSegs(w.pts).length>4) out.wcut.push(b); });   /* watch-baro-j: έλεγχος ποιότητας σειρών ρολογιού */
  bs.forEach(function(b){ var m=bms(b); if(m!=null&&m>now+10*MIN) out.future.push(b); if(typeof b.lat!=='number'||typeof b.lon!=='number'){ out.nopos.push(b); return; }
    var mine=byU[b.u].filter(function(x){ return x!==b&&typeof x.lat==='number'; }), near=function(a,o){ return mine.some(function(x){ return Math.abs(x.lat-a)<0.6&&Math.abs(x.lon-o)<0.6; }); };
    if(mine.length>=3&&!near(b.lat,b.lon)&&(near(b.lat,-b.lon)||near(-b.lat,b.lon))) out.sign.push(b); });
  return out; }
function view(d,box,at){ box.replaceChildren(); var PD=window.AlkyonPdyn, RT=window.AlkyonRate, bs=(d.bites||[]).filter(function(b){ return !b.gear; }), ts=d.trips||[];
  var fish=bs.filter(function(b){ return !b.miss; }), withP=bs.filter(function(b){ return b.pdyn&&b.pdyn.model; }), withC=bs.filter(function(b){ return b.cdyn&&b.cdyn.v; }), withM=bs.filter(function(b){ return b.ptm&&b.ptm.src; });
  box.append(h('p',{class:'sub adcsum',text:fish.length+T(' ψάρια · ',' catches · ')+(bs.length-fish.length)+T(' «Χάθηκε» · ',' “Lost” · ')+ts.length+T(' έξοδοι · ',' trips · ')+(d.users||0)+T(' testers · ενημέρωση ',' testers · updated ')+new Date(at).toTimeString().slice(0,5)}));
  box.append(h('p',{class:'foot',text:T('Υπολογισμένα στις εφαρμογές των testers: πίεση ','Computed in the testers’ apps: pressure ')+withP.length+'/'+bs.length+T(' · άνεμος/νερό/ρεύμα ',' · wind/water/current ')+withC.length+'/'+bs.length+T(' · μετρημένη τάση ',' · measured trend ')+withM.length+T(' (τα υπόλοιπα όταν ανοίξουν οι testers τη νέα έκδοση).',' (the rest when the testers open the new version).')}));
  /* ψάρια ανά ώρα ψαρέματος (όλοι) */
  if(RT){ var tb=RT.table(ts,bs); var c=h('section',{class:'card'},h('h2',{text:T('Ψάρια ανά ώρα ψαρέματος (όλοι)','Catches per fishing hour (all)')})); box.append(c);
    if(!tb||!tb.all.h) c.append(h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα έξοδοι με υπολογισμένες ώρες.','No trips with computed hours yet.')}));
    else ['press','wind','sst','cur','moon'].forEach(function(dim){ var bb=RT.bins(tb,dim); if(!bb.length) return; c.append(h('h3',{class:'h3',text:{press:T('Πίεση καιρού','Weather pressure'),wind:T('Άνεμος','Wind'),sst:T('Νερό (24 ώρες)','Water (24 h)'),cur:T('Ρεύμα','Current'),moon:T('Φεγγάρι','Moon')}[dim]}));
      bars(c,bb.map(function(x){ return [dim==='press'&&PD?PD.formTxt(x.k):String(x.k),x.s,x]; }),function(r){ var x=r[2]; return B.num(x.s,2)+T('/ώρα','/h')+' ('+x.fish+T(' σε ',' in ')+B.num(x.h,1)+T(' ώρες)',' h)')+(x.few?T(' · λίγα',' · few'):''); }); });
    if(tb&&tb.all.h) c.append(h('p',{class:'foot',text:T('Μέσος: ','Average: ')+B.num(tb.rate||0,2)+T(' ψάρια/ώρα σε ',' catches/h in ')+B.num(tb.all.h,1)+T(' ώρες. Τιμές για: πίεση καιρού = μορφή, άνεμος 0 < 8 · 1 8–14 · 2 > 14 kn, νερό 0 πέφτει · 1 σταθερό · 2 ανεβαίνει, ρεύμα 0 < 0,2 · 1 0,2–0,5 · 2 > 0,5 kn, φεγγάρι 0 νέα · 1 α΄ · 2 πανσέληνος · 3 δ΄.',' hours. Values: weather pressure = form, wind 0 < 8 · 1 8–14 · 2 > 14 kn, water 0 falling · 1 steady · 2 rising, current 0 < 0.2 · 1 0.2–0.5 · 2 > 0.5 kn, moon 0 new · 1 first · 2 full · 3 last.')})); }
  /* πίεση: καιρός ↔ καθημερινό κύμα (όπως το dashboard 6/12) */
  var c2=h('section',{class:'card'},h('h2',{text:T('Πίεση: καιρός και καθημερινό κύμα','Pressure: weather and daily wave')})); box.append(c2);
  var F={}, DI={}, HR={}; fish.forEach(function(b){ var m=b.pdyn&&b.pdyn.model, k=Math.max(1,Math.floor(+b.cnt)||1); if(m&&m.form) cnt(F,m.form,k); if(m&&m.di) cnt(DI,m.di.ph,k); if(b.time) cnt(HR,b.time.slice(0,2),k); });
  if(PD&&Object.keys(F).length){ c2.append(h('h3',{class:'h3',text:T('Μορφή πίεσης καιρού (ψάρια, μοντέλο)','Weather-pressure form (catches, model)')})); bars(c2,PD.FORMS.filter(function(f){ return F[f]; }).map(function(f){ return [PD.formTxt(f),F[f]]; })); }
  if(Object.keys(DI).length){ c2.append(h('h3',{class:'h3',text:T('Φάση καθημερινού κύματος στο ψάρι','Daily-wave phase at the catch')})); bars(c2,['peak','fall','low','rise'].filter(function(k){ return DI[k]; }).map(function(k){ return [T(PH[k][0],PH[k][1]),DI[k]]; })); }
  if(Object.keys(HR).length){ c2.append(h('h3',{class:'h3',text:T('Ώρα της ημέρας (ψάρια)','Time of day (catches)')})); bars(c2,Object.keys(HR).sort().map(function(k){ return [k+':00',HR[k]]; })); }
  c2.append(h('p',{class:'foot',text:T('Το καθημερινό κύμα έχει πάτους ~04:00/16:00 και κορυφές ~10:00/22:00· αν τα ψάρια μαζεύονται εκεί, είναι η ώρα (αυγή), όχι ο καιρός.','The daily wave has lows ~04:00/16:00 and peaks ~10:00/22:00; if catches gather there, it is the time of day (dawn), not the weather.')}));
  /* μετρημένη τάση */
  if(withM.length){ var c3=h('section',{class:'card'},h('h2',{text:T('Μετρημένη τάση (κινητό / Garmin)','Measured trend (phone / Garmin)')})), S={}; withM.forEach(function(b){ cnt(S,(b.ptm.src==='garmin'?'⌚ ':'📱 ')+b.ptm.v); }); bars(c3,Object.keys(S).sort().map(function(k){ return [k,S[k]]; })); box.append(c3); }
  /* s2-all (1.14.166, Dinos 17:26 «(β)»): καθημερινό κύμα από τις μετρήσεις ΟΛΩΝ των testers → δημοσίευση στο s2_cells (ό,τι διαβάζουν όλες οι εφαρμογές) */
  box.append(s2Card());
  /* προβλήματα δεδομένων */
  var P=problems(bs), c4=h('section',{class:'card'},h('h2',{text:T('Προβλήματα δεδομένων','Data problems')})); box.append(c4);
  [[P.future,T('Ημερομηνία στο μέλλον','Date in the future')],[P.sign,T('Πιθανό λάθος πρόσημο συντεταγμένων','Likely wrong coordinate sign')],[P.nopos,T('Χωρίς θέση','No position')],[P.winv,T('⌚ Σειρά ρολογιού άκυρη (διπλό υψόμετρο, 6/12→)','⌚ Watch series invalid (double altitude, 6/12→)')],[P.wcut,T('⌚ Σειρά ρολογιού με πολλά άλματα (> 4 κομμάτια)','⌚ Watch series with many jumps (> 4 segments)')]].forEach(function(x){ c4.append(h('div',{class:'row'},h('span',{text:x[1]}),h('b',{text:String(x[0].length)+(x[0].length?' · '+x[0].slice(0,4).map(function(b){ return b.u+' '+(b.date||''); }).join(', '):'')}))); });
  /* καταγραφές με το γράφημα */
  var c5=h('section',{class:'card'},h('h2',{text:T('Τελευταίες καταγραφές (γράφημα)','Latest catches (chart)')})), list=bs.filter(function(b){ return typeof b.lat==='number'; }).slice(-40).reverse(); box.append(c5);
  list.forEach(function(b){ var slot=h('div',{class:'adcch'}), bt=h('button',{type:'button',class:'li adcli',onclick:function(){ if(slot.childNodes.length){ slot.replaceChildren(); return; } var W=window.AlkyonBiteWx; if(!W||!W.chart) return;
      var ev=b.trip?bs.filter(function(x){ return x.u===b.u&&x.trip===b.trip; }).map(function(x){ return {t:bms(x),k:x.miss?'lost':'catch'}; }).filter(function(e){ return e.t>0; }):null;
      W.chart(Object.assign({},b,{id:'adm-'+b.u+'-'+b.id,trip:null}),slot,{events:ev}); }},h('b',{text:(b.date||'')+' '+(b.time||'')+' · '+(b.species||'?')+(b.miss?T(' (χάθηκε)',' (lost)'):'')}),h('small',{text:b.u+(b.pdyn&&b.pdyn.model&&PD?' · '+PD.formTxt(b.pdyn.model.form):'')+(b.ptm?' · '+(b.ptm.src==='garmin'?'⌚':'📱'):'')}));
    c5.append(bt,slot); }); }
B.adminCond={open:function(){ var box=h('div',{class:'adc'},h('p',{class:'sub',text:T('Φόρτωση…','Loading…')})), tm=0, alive=true;
  var sh=B.sheet({title:T('Συνθήκες ψαριών (όλοι οι testers)','Catch conditions (all testers)'),body:box,onclose:function(){ alive=false; clearTimeout(tm); }});
  function go(){ if(!alive) return; load().then(function(d){ if(alive) view(d||{},box,Date.now()); }).catch(function(e){ if(!alive) return;
      box.replaceChildren(h('p',{class:'sub',text:e&&e.message==='noadmin'?T('Μόνο για διαχειριστές.','Admins only.'):e&&e.message==='nosql'?T('Η σελίδα δεν είναι ακόμα ενεργή στον server: χρειάζεται η ενημέρωση της βάσης «admin-conditions» (μόνο ανάγνωση, μόνο για διαχειριστές).','This page is not active on the server yet: it needs the “admin-conditions” database update (read-only, admins only).'):T('Δεν φορτώθηκε. Δοκίμασε ξανά.','Could not load. Try again.')})); });
    tm=setTimeout(go,EVERY); }
  go(); return sh; },_view:view,_problems:problems,s2Publish:s2Publish};
})();
