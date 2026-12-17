/* Alkyon 4 · stats-rate (6/12/2026, 1.14.154, Dinos 12:45 (3) + 12:48 (δ) / 12:51 «Ναι όλα»): ψάρια ανά ώρα ψαρέματος, ανά συνθήκη και ανά είδος.
   Παρονομαστής: οι ώρες των εξόδων (effort.js, μαζί οι έξοδοι χωρίς ψάρι, όχι οι «δεν τα έγραψα»), μοιρασμένες ανά ώρα με τις συνθήκες εκείνης της ώρας.
   Αριθμητής: τα ψάρια κάθε ώρας. Συνθήκες ανά ώρα (μοντέλο, ίδιο με ίδιο με την Πρόγνωση, Β2): πίεση καιρού (μορφή, pdyn.js), άνεμος, νερό (αλλαγή 24 ωρών),
   ρεύμα (cdyn.js), φεγγάρι (φάση, πάνω/κάτω από τον ορίζοντα). Κρατιούνται στην έξοδο ως t.hc (ξαναϋπολογισμός στο παρασκήνιο, ίδια πηγή).
   Φρένα μάθησης όπως στο personal.js: η κάρτα φαίνεται από 15 ώρες, 6 εξόδους, 10 ψάρια· κάθε τιμή «μαζεύεται» προς τον μέσο όρο με 4 εικονικές ώρες·
   κουτί με < 2 ώρες δεν φαίνεται· «λίγα» κάτω από 5 ψάρια ή 5 ώρες. Ανά είδος: μόνο είδη με τουλάχιστον 12 ψάρια. Συσχέτιση, όχι αιτία. Ο Δείκτης δεν αλλάζει. */
(function(G){
'use strict';
var H=3600000, MIN=60000, V=1, K=4, NEED={hours:15,sessions:6,catches:10}, SPMIN=12;
var SYN=29.530588853, REF=Date.UTC(2000,0,6,18,14);
function num(v){ return (typeof v==='number'&&isFinite(v))?v:null; }
function moonQ(ms){ var a=((ms-REF)/86400000)%SYN; if(a<0) a+=SYN; return Math.floor(a/SYN*4+0.5)%4; }
/* ---------- συνθήκες μιας ώρας ---------- */
function cls(dim,c){ if(!c) return null; switch(dim){
  case 'press': return c.f||null;
  case 'wind': return c.w==null?null:c.w<8?0:c.w<=14?1:2;
  case 'sst': return c.s24==null?null:c.s24<=-0.3?0:c.s24>=0.3?2:1;
  case 'cur': return c.c==null?null:c.c<0.2?0:c.c<=0.5?1:2;
  case 'moon': return c.mq==null?null:c.mq;
  case 'mup': return c.mu==null?null:c.mu?1:0;
  case 'wshift': return c.ws==null?null:c.ws?1:0; } return null; }
var DIMS=['press','wind','wshift','sst','cur','moon','mup'];
/* S = ωριαία σειρά (pdyn.js fetch), slots = effort.slots → t.hc */
function hcOf(S,slots,lat,lon){ var PD=G.AlkyonPdyn, CD=G.AlkyonCdyn, PF=G.PF, ser=[]; if(!S) return {v:V,na:1};
  S.t.forEach(function(t,i){ var v=S.pressure_msl&&S.pressure_msl[i]; if(v!=null) ser.push([t,v]); }); ser.sort(function(a,b){ return a[0]-b[0]; });
  var h=slots.map(function(sl){ var m=sl.t+Math.round(sl.dh*H/2), o={t:sl.t,dh:Math.round(sl.dh*100)/100};
    try{ var a=PD?PD.analyze(ser,m,{lat:lat,lon:lon}):null; if(a&&a.form) o.f=a.form; }catch(e){}
    try{ if(CD){ var w=CD.wind(S,m); if(w){ o.w=w.w; o.ws=w.shift?1:0; } var s=CD.sst(S,m); if(s&&s.d24!=null) o.s24=s.d24; var c=CD.cur(S,m); if(c&&c.kn!=null) o.c=c.kn; } }catch(e){}
    o.mq=moonQ(m); try{ if(PF&&PF.moonAlt) o.mu=PF.moonAlt(m,lat,lon)>0?1:0; }catch(e){}
    return o; });
  return {v:V,h:h,at:Date.now()}; }
/* ---------- πίνακας ψάρια/ώρα ---------- */
function biteMs(b){ try{ return G.AK&&G.AK.biteMs?G.AK.biteMs(b):(G.AlkyonCore&&G.AlkyonCore.biteMs?G.AlkyonCore.biteMs(b):null); }catch(e){ return null; } }
function bc(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
/* trips, bites → {ok, need, all:{h,fish,trips}, dims:{dim:{bin:{h,fish}}}, species:[...]}; sp = είδος ή null */
function table(trips,bites,sp,spKey){ var E=G.AlkyonEffort; if(!E) return null; var key=spKey||function(x){ return (x||'').trim(); };
  var L=(trips||[]).filter(function(t){ return t&&!t.deleted&&t.hc&&t.hc.v===V&&Array.isArray(t.hc.h); }), out={all:{h:0,fish:0,trips:0},dims:{},spc:{}};
  DIMS.forEach(function(d){ out.dims[d]={}; });
  L.forEach(function(t){ var x=E.info(t,bites); if(!x.ok) return; out.all.trips++;
    var bs=(bites||[]).filter(function(b){ return b&&!b.deleted&&b.trip===t.sid&&!b.miss&&!b.gear&&!(G.AK&&G.AK.pest&&G.AK.pest(b)); });
    bs.forEach(function(b){ var k=key(b.species); if(k) out.spc[k]=(out.spc[k]||0)+bc(b); });
    var mine=sp?bs.filter(function(b){ return key(b.species)===sp; }):bs;
    t.hc.h.forEach(function(c){ var dh=+c.dh||0; if(dh<=0) return; out.all.h+=dh; var f=mine.filter(function(b){ var m=biteMs(b); return m!=null&&m>=c.t&&m<c.t+H; }).reduce(function(s,b){ return s+bc(b); },0); out.all.fish+=f;
      DIMS.forEach(function(d){ var k=cls(d,c); if(k==null) return; var o=out.dims[d][k]||(out.dims[d][k]={h:0,fish:0}); o.h+=dh; o.fish+=f; }); }); });
  /* ψάρια έξω από τις ώρες της εξόδου (π.χ. γράφτηκαν λίγο μετά) μετρούν στο σύνολο της εξόδου αλλά όχι σε κουτί */
  out.rate=out.all.h?out.all.fish/out.all.h:null;
  out.need={hours:Math.round(out.all.h),sessions:out.all.trips,catches:out.all.fish}; out.ok=out.all.h>=NEED.hours&&out.all.trips>=NEED.sessions&&out.all.fish>=NEED.catches;
  out.species=Object.keys(out.spc).filter(function(k){ return out.spc[k]>=SPMIN; }).sort(function(a,b){ return out.spc[b]-out.spc[a]; });
  return out; }
/* τιμή ενός κουτιού με «μάζεμα» προς τον μέσο όρο (K εικονικές ώρες στον μέσο ρυθμό) */
function shr(o,R){ return (o.fish+K*R)/(o.h+K); }
function bins(tb,dim){ var R=tb.rate||0, d=tb.dims[dim]||{}; return Object.keys(d).map(function(k){ var o=d[k]; return {k:k,h:o.h,fish:o.fish,r:o.h?o.fish/o.h:0,s:shr(o,R),x:R?shr(o,R)/R:null,few:o.fish<5||o.h<5}; }).filter(function(b){ return b.h>=2; }); }
var API={V:V,K:K,NEED:NEED,SPMIN:SPMIN,DIMS:DIMS,cls:cls,hcOf:hcOf,table:table,bins:bins,shr:shr,moonQ:moonQ};
G.AlkyonRate=API;
if(!G.document||!G.AK) return;
var B=G.AK; B.rate=API;
/* ---------- ξαναϋπολογισμός ωρών των εξόδων (στο παρασκήνιο, με όριο· ίδια κλήση με τα ψάρια, pdyn.js) ---------- */
var busy=false, tm=0, KD='alkyon-v4-rate-day', MAXDAY=40, PER=3;
function trips(){ return (B.store.raw('trips')||[]).filter(function(t){ return t&&!t.deleted; }); }
function posOf(t){ var c=t.cond0||{}; if(typeof c.lat==='number'&&typeof c.lon==='number') return [c.lat,c.lon]; if(Array.isArray(t.track)&&t.track.length) return [+t.track[0][0],+t.track[0][1]];
  var b=(B.store.raw('bites')||[]).filter(function(x){ return !x.deleted&&x.trip===t.sid&&typeof x.lat==='number'; })[0]; return b?[b.lat,b.lon]:null; }
function todo(){ var E=B.effort, bs=B.store.raw('bites'); if(!E) return []; return trips().filter(function(t){ if(t.hc&&t.hc.v===V) return false; var x=E.info(t,bs); return x.ok&&x.e<Date.now()-H&&!!posOf(t); }); }
function day(){ var d=null; try{ d=JSON.parse(localStorage.getItem(KD)||'null'); }catch(e){} var td=new Date().toISOString().slice(0,10); return d&&d.d===td?d:{d:td,n:0}; }
function bump(){ var d=day(); d.n++; try{ localStorage.setItem(KD,JSON.stringify(d)); }catch(e){} }
function one(t){ var J=B.pdynJob, p=posOf(t), x=B.effort.info(t,B.store.raw('bites')); if(!J||!J._fetch||!p) return Promise.resolve(); bump();
  return J._fetch(p[0],p[1],x.a-30*H,x.e+H).then(function(S){ var cur=B.store.get('trips',t.id); if(!cur) return; B.store.save('trips',Object.assign({},cur,{hc:hcOf(S,B.effort.slots(x),p[0],p[1])})); }); }
function step(){ clearTimeout(tm); if(busy||navigator.onLine===false) return; var L=todo().slice(0,PER); if(!L.length||day().n>=MAXDAY) return; busy=true; var i=0;
  (function next(){ if(i>=L.length){ busy=false; tm=setTimeout(step,10*MIN); return; } one(L[i++]).catch(function(){}).then(function(){ setTimeout(next,2500); }); })(); }
B.rateJob={todo:todo,step:step,one:one};
/* ---------- κάρτα «Ψάρια ανά ώρα ψαρέματος» (Ημερολόγιο › Στατιστικά) ---------- */
var h=B.h, T=B.T;
function LBL(dim,k){ k=+k===+k&&dim!=='press'?+k:k; var PD=G.AlkyonPdyn; switch(dim){
  case 'press': return PD?PD.formTxt(k):k;
  case 'wind': return [T('ήπιος (< 8 kn)','light (< 8 kn)'),T('μέτριος (8–14 kn)','moderate (8–14 kn)'),T('δυνατός (> 14 kn)','strong (> 14 kn)')][k];
  case 'wshift': return [T('χωρίς γύρισμα','no shift'),T('γύρισμα ≥ 45° τις 3 ώρες πριν','shift ≥ 45° in the 3 h before')][k];
  case 'sst': return [T('πέφτει (24 ώρες ≤ −0,3 °C)','falling (24 h ≤ −0.3 °C)'),T('σταθερό','steady'),T('ανεβαίνει (24 ώρες ≥ +0,3 °C)','rising (24 h ≥ +0.3 °C)')][k];
  case 'cur': return [T('ασθενές (< 0,2 kn)','weak (< 0.2 kn)'),T('μέτριο (0,2–0,5 kn)','moderate (0.2–0.5 kn)'),T('δυνατό (> 0,5 kn)','strong (> 0.5 kn)')][k];
  case 'moon': return [T('νέα σελήνη','new moon'),T('α΄ τέταρτο','first quarter'),T('πανσέληνος','full moon'),T('δ΄ τέταρτο','last quarter')][k];
  case 'mup': return [T('φεγγάρι κάτω από τον ορίζοντα','moon below the horizon'),T('φεγγάρι πάνω από τον ορίζοντα','moon above the horizon')][k]; } return String(k); }
var DIMN={press:['Πίεση καιρού','Weather pressure'],wind:['Άνεμος','Wind'],wshift:['Γύρισμα ανέμου','Wind shift'],sst:['Νερό','Water'],cur:['Ρεύμα','Current'],moon:['Φεγγάρι','Moon'],mup:['Φεγγάρι στον ουρανό','Moon in the sky']};
var ORD={press:['fallPeak','riseLow','fall','rise','steady'],wind:[0,1,2],wshift:[0,1],sst:[0,1,2],cur:[0,1,2],moon:[0,1,2,3],mup:[1,0]};
var st={dim:'press',sp:null};
function rnum(v){ return B.num(v,v<10?2:1); }
B.rateCard=function(trs,bites,spKey,DN){ var tb=table(trs,bites,null,spKey); if(!tb) return null;
  var c=h('section',{class:'card ratecard'},h('h2',{text:T('Ψάρια ανά ώρα ψαρέματος','Catches per fishing hour')}));
  var left=todo().length, all=trips().filter(function(t){ var x=B.effort.info(t,bites); return x.ok; }).length;
  if(!tb.ok){ var N=tb.need; c.append(h('p',{class:'sub',text:T('Χρειάζονται ακόμα δεδομένα για σωστή σύγκριση: ','More data is needed for a fair comparison: ')+Math.min(N.hours,NEED.hours)+'/'+NEED.hours+T(' ώρες · ',' hours · ')+Math.min(N.sessions,NEED.sessions)+'/'+NEED.sessions+T(' έξοδοι · ',' trips · ')+Math.min(N.catches,NEED.catches)+'/'+NEED.catches+T(' ψάρια (μόνο έξοδοι με υπολογισμένες ώρες).',' catches (only trips with computed hours).')})); }
  else { if(st.sp&&tb.species.indexOf(st.sp)<0) st.sp=null; var t2=st.sp?table(trs,bites,st.sp,spKey):tb;
    var ch=h('div',{class:'chips',role:'group','aria-label':T('Συνθήκη','Condition')}); DIMS.forEach(function(d){ ch.append(h('button',{type:'button',class:'chip','data-d':d,'aria-pressed':String(st.dim===d),text:T(DIMN[d][0],DIMN[d][1]),onclick:function(){ st.dim=d; c.replaceWith(B.rateCard(trs,bites,spKey,DN)); }})); }); c.append(ch);
    if(tb.species.length){ var cs=h('div',{class:'chips',role:'group','aria-label':T('Είδος','Species')}); [[null,T('Όλα','All')]].concat(tb.species.map(function(k){ return [k,DN?DN(k):k]; })).forEach(function(o){ cs.append(h('button',{type:'button',class:'chip','aria-pressed':String((st.sp||null)===o[0]),text:o[1],onclick:function(){ st.sp=o[0]; c.replaceWith(B.rateCard(trs,bites,spKey,DN)); }})); }); c.append(cs); }
    var bb=bins(t2,st.dim), mx=Math.max.apply(null,bb.map(function(x){ return x.s; }).concat([1e-9])), o=ORD[st.dim]||[];
    bb.sort(function(a,b){ return o.indexOf(isNaN(+a.k)?a.k:+a.k)-o.indexOf(isNaN(+b.k)?b.k:+b.k); });
    if(!bb.length) c.append(h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα αρκετές ώρες με αυτή τη συνθήκη.','Not enough hours with this condition yet.')}));
    bb.forEach(function(x){ var up=x.x!=null&&x.x>=1.15, dn=x.x!=null&&x.x<=0.87; c.append(h('div',{class:'bar rbar'+(x.few?' few':'')},h('span',{class:'bl',text:LBL(st.dim,x.k)}),h('span',{class:'bt'},h('i',{style:{width:Math.max(3,Math.round(x.s/mx*100))+'%'}})),
      h('span',{class:'bv',text:rnum(x.s)+T('/ώρα','/h')+(x.x!=null?' · '+(up?'▲ ':dn?'▼ ':'')+'×'+B.num(x.x,1):'')+' ('+x.fish+T(' σε ',' in ')+B.num(x.h,1)+T(' ώρες',' h')+(x.few?T(' · λίγα',' · few'):'')+')'}))); });
    c.append(h('p',{class:'foot',text:T('Μέσος όρος: ','Average: ')+rnum(t2.rate||0)+T(' ψάρια/ώρα','catches/h')+(st.sp?' ('+(DN?DN(st.sp):st.sp)+')':'')+' · '+B.num(t2.all.h,1)+T(' ώρες σε ',' hours in ')+t2.all.trips+T(' εξόδους.',' trips.')})); }
  c.append(h('p',{class:'foot rtprog',text:T('Υπολογίστηκαν οι ώρες ','Hours computed for ')+(all-left)+T(' από ',' of ')+all+T(' εξόδους',' trips')+(left?T(' (οι υπόλοιπες στο παρασκήνιο).',' (the rest in the background).'):'.')}));
  c.append(h('p',{class:'foot',text:T('Ψάρια κάθε ώρας ψαρέματος, με τις συνθήκες εκείνης της ώρας από το μοντέλο (όπως η Πρόγνωση). Μετρούν και οι έξοδοι χωρίς ψάρι, όχι οι «δεν τα έγραψα». Κάθε τιμή «μαζεύεται» προς τον μέσο όρο σου όσο οι ώρες είναι λίγες (όπως στα Προσωπικά μοτίβα). Ανά είδος: είδη με τουλάχιστον 12 ψάρια. Συσχέτιση, όχι αιτία· ο Δείκτης δεν αλλάζει.','Catches per fishing hour, with that hour’s conditions from the model (as in the Forecast). Trips without a catch count, “not logged” ones do not. Each value is pulled towards your average while hours are few (as in Personal patterns). Per species: species with at least 12 catches. Correlation, not cause; the Index does not change.')}));
  return c; };
/* Πρόγνωση: μία γραμμή «τα ψάρια σου σε τέτοια συνθήκη» (μοντέλο ↔ μοντέλο), μόνο όταν υπάρχουν αρκετά δεδομένα */
var memo=null; B.on&&B.on('store',function(k){ if(/^alkyon-(bites|trips)$/.test(k)) memo=null; });
B.rateTip=function(dim,k){ try{ if(k==null) return ''; if(!memo) memo=table(B.store.raw('trips'),B.store.raw('bites')); var tb=memo; if(!tb||!tb.ok) return '';
  var b=bins(tb,dim).filter(function(x){ return String(x.k)===String(k); })[0]; if(!b||b.few) return '';
  var cw=dim==='press'?T('/ώρα με τέτοια πίεση (μέσος ','/h with such pressure (avg '):T('/ώρα σε τέτοια συνθήκη (μέσος ','/h in such conditions (avg '); /* m-fc-fix3 A6: αφορά μόνο το μοτίβο της πίεσης */
  return T('τα ψάρια σου: ','your catches: ')+rnum(b.s)+cw+rnum(tb.rate)+')'; }catch(e){ return ''; } };
if(!navigator.webdriver) tm=setTimeout(step,60000);
})(typeof window!=='undefined'?window:globalThis);
