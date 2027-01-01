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
/* m-tz-auto (Dinos 1/1/2027 11:01): το Open-Meteo δεν δίνει πια ρεύμα πριν από τις 8/11/2025. Έξοδος που ξαναϋπολογίζεται κρατά το ρεύμα που είχε για την ΙΔΙΑ ώρα (t): παλιό hc, ή το αντίγραφο της διόρθωσης (ms0) */
function keepC(hc,L){ if(!hc||!Array.isArray(hc.h)) return hc; var m={}; L.forEach(function(o){ if(o&&o.v===V&&Array.isArray(o.h)) o.h.forEach(function(x){ if(x.c!=null&&m[x.t]==null) m[x.t]=x.c; }); });
  hc.h.forEach(function(x){ if(x.c==null&&m[x.t]!=null) x.c=m[x.t]; }); return hc; }
/* ---------- πίνακας ψάρια/ώρα ---------- */
function biteMs(b){ try{ return G.AK&&G.AK.biteMs?G.AK.biteMs(b):(G.AlkyonCore&&G.AlkyonCore.biteMs?G.AlkyonCore.biteMs(b):null); }catch(e){ return null; } }
function bc(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
/* m-log-stats: οι ώρες του t.hc πρέπει να είναι οι σημερινές ώρες της εξόδου (αλλάζουν με «Διόρθωση ωρών»)· το μέγεθος κάθε ώρας βγαίνει πάντα από τα slots (παύσεις).
   Έξοδος χωρίς sid, cond0 και διαδρομή έπαιρνε παλιά θέση από άσχετο ψάρι: το hc της ξαναϋπολογίζεται μία φορά (own=1). */
function lost0(t){ var c=t.cond0||{}; return !t.sid&&typeof c.lat!=='number'&&!(Array.isArray(t.track)&&t.track.length); }
/* χωρίς στοιχεία καιρού (na): τελειωμένη για αυτές τις ώρες, αλλιώς θα ξαναζητιόταν συνέχεια· παλιό na χωρίς ώρες μένει τελειωμένο */
function done(t,sl){ var c=t.hc; if(!c||c.v!==V) return false; if(c.na) return (!lost0(t)||!!c.own)&&(c.n==null||(c.n===sl.length&&c.t0===(sl[0]||{}).t)); return fresh(t,sl); }
function fresh(t,sl){ var c=t.hc; if(!c||c.v!==V||!Array.isArray(c.h)||c.h.length!==sl.length||(lost0(t)&&!c.own)) return false; return c.h.every(function(o,i){ return o.t===sl[i].t; }); }
/* trips, bites → {ok, need, all:{h,fish,trips}, dims:{dim:{bin:{h,fish}}}, species:[...]}; sp = είδος ή null */
/* keyOf(b): κλειδί είδους ενός αλιεύματος (window.spKeyB: με το νερό όπου πιάστηκε), αλλιώς το όνομα όπως γράφτηκε. nm: ένα αλίευμα ανά κλειδί, για το όνομα */
function rawKey(b){ return (b.species||'').trim(); }
function table(trips,bites,sp,keyOf,keep){ var E=G.AlkyonEffort; if(!E) return null; var key=keyOf||rawKey;
  var L=(trips||[]).filter(function(t){ return t&&!t.deleted&&t.hc&&t.hc.v===V&&Array.isArray(t.hc.h); }), out={all:{h:0,fish:0,trips:0},dims:{},spc:{},nm:{},out:0};
  DIMS.forEach(function(d){ out.dims[d]={}; });
  L.forEach(function(t){ var x=E.info(t,bites); if(!x.ok) return; var sl=E.slots(x); if(!fresh(t,sl)) return; out.all.trips++; var hit={};
    var bs=E.own(t,bites).filter(function(b){ return !b.miss&&!b.gear&&!(G.AK&&G.AK.pest&&G.AK.pest(b))&&(!keep||keep(b)); });
    bs.forEach(function(b){ var k=key(b); if(k){ out.spc[k]=(out.spc[k]||0)+bc(b); out.nm[k]=out.nm[k]||b; } });
    var at={}; (sp?bs.filter(function(b){ return key(b)===sp; }):bs).forEach(function(b){ var m=E.inHours(x,b); if(m==null){ out.out+=bc(b); return; } var k=Math.floor(m/H)*H; at[k]=(at[k]||0)+bc(b); });
    t.hc.h.forEach(function(c,i){ var dh=sl[i].dh, f=at[c.t]||0; if(dh<=0) return; out.all.h+=dh; out.all.fish+=f;
      DIMS.forEach(function(d){ var k=cls(d,c); if(k==null) return; var o=out.dims[d][k]||(out.dims[d][k]={h:0,fish:0,trips:0}); o.h+=dh; o.fish+=f; if(!hit[d+k]){ hit[d+k]=1; o.trips++; } }); }); });
  /* ψάρια πάνω από 10′ έξω από τις ώρες της εξόδου: out («εκτός ωρών»), σε κανένα κουτί */
  out.rate=out.all.h?out.all.fish/out.all.h:null;
  out.need={hours:Math.round(out.all.h),sessions:out.all.trips,catches:out.all.fish}; out.ok=out.all.h>=NEED.hours&&out.all.trips>=NEED.sessions&&out.all.fish>=NEED.catches;
  out.species=Object.keys(out.spc).filter(function(k){ return out.spc[k]>=SPMIN; }).sort(function(a,b){ return out.spc[b]-out.spc[a]; });
  return out; }
/* τιμή ενός κουτιού με «μάζεμα» προς τον μέσο όρο (K εικονικές ώρες στον μέσο ρυθμό) */
function shr(o,R){ return (o.fish+K*R)/(o.h+K); }
function bins(tb,dim){ var R=tb.rate||0, d=tb.dims[dim]||{}; return Object.keys(d).map(function(k){ var o=d[k]; return {k:k,h:o.h,fish:o.fish,trips:o.trips||0,r:o.h?o.fish/o.h:0,s:shr(o,R),x:R?shr(o,R)/R:null,few:o.fish<5||o.h<5}; }).filter(function(b){ return b.h>=2; }); }
var API={fresh:fresh,done:done,V:V,K:K,NEED:NEED,SPMIN:SPMIN,DIMS:DIMS,cls:cls,hcOf:hcOf,keepC:keepC,table:table,bins:bins,shr:shr,moonQ:moonQ};
G.AlkyonRate=API;
if(!G.document||!G.AK) return;
var B=G.AK; B.rate=API;
/* ---------- ξαναϋπολογισμός ωρών των εξόδων (στο παρασκήνιο, με όριο· ίδια κλήση με τα ψάρια, pdyn.js) ---------- */
var busy=false, tm=0, KD='alkyon-v4-rate-day', MAXDAY=40, PER=3;
function trips(){ return (B.store.raw('trips')||[]).filter(function(t){ return t&&!t.deleted; }); }
function posOf(t,bs){ var c=t.cond0||{}; if(typeof c.lat==='number'&&typeof c.lon==='number') return [c.lat,c.lon]; if(Array.isArray(t.track)&&t.track.length) return [+t.track[0][0],+t.track[0][1]];
  if(typeof t.lat==='number'&&typeof t.lon==='number') return [t.lat,t.lon];
  var b=B.effort.own(t,bs||B.store.raw('bites')||[]).filter(function(x){ return typeof x.lat==='number'&&typeof x.lon==='number'; })[0]; return b?[b.lat,b.lon]:null; }
function todo(){ var E=B.effort, bs=B.store.raw('bites'); if(!E) return []; return trips().filter(function(t){ var x=E.info(t,bs); if(!x.ok||done(t,E.slots(x))) return false; return x.e<Date.now()-H&&!!posOf(t,bs); }); }
function day(){ var d=null; try{ d=JSON.parse(localStorage.getItem(KD)||'null'); }catch(e){} var td=new Date().toISOString().slice(0,10); return d&&d.d===td?d:{d:td,n:0}; }
function bump(){ var d=day(); d.n++; try{ localStorage.setItem(KD,JSON.stringify(d)); }catch(e){} }
function stamp(c,sl){ c.own=1; if(c.na){ c.n=sl.length; c.t0=(sl[0]||{}).t; } return c; }
function one(t){ var J=B.pdynJob, p=posOf(t), x=B.effort.info(t,B.store.raw('bites')); if(!J||!J._fetch||!p) return Promise.resolve(); bump();
  return J._fetch(p[0],p[1],x.a-30*H,x.e+H).then(function(S){ if(S&&S.seaErr) return; /* m-tz-repair: πρόσκαιρη αποτυχία θάλασσας → αργότερα, όχι μισό hc */ var cur=B.store.get('trips',t.id); if(!cur) return; B.store.save('trips',Object.assign({},cur,{hc:stamp(keepC(hcOf(S,B.effort.slots(x),p[0],p[1]),[cur.hc,cur.ms0&&cur.ms0.f&&cur.ms0.f.hc].filter(function(o){ return o&&(o.own||!lost0(cur)); })),B.effort.slots(x))})); }); }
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
API.lab=LBL; API.dimN=function(d){ return T(DIMN[d][0],DIMN[d][1]); }; API.ord=ORD;   /* m-admin-cond: ίδιες λέξεις και σειρά στη σελίδα των διαχειριστών */
var st={dim:'press',sp:null};
/* ---------- m-log-stats (Dinos 25/12 08:45): κοινές γραμμές «συνθήκη → ψάρια ανά ώρα» (Σελήνη, Πότε πιάνεις, Ψάρια ανά ώρα ψαρέματος).
   Τιμή = σκέτη διαίρεση, ποτέ εξομαλυμένη. Μπάρα και «Ένδειξη» μόνο στις συνθήκες με 3 εξόδους ΚΑΙ 6 ώρες ΚΑΙ 10 ψάρια, και μόνο όταν είναι 2+.
   Κάτω από το όριο: μόνο αριθμοί και μία φράση με ό,τι λείπει. Ποτέ «καλύτερο». rows=[{lab,h,fish,trips}] */
function nF(n){ return n+(n===1?T(' ψάρι',' fish'):T(' ψάρια',' fish')); }
function nT(n){ return n+(n===1?T(' έξοδος',' trip'):T(' έξοδοι',' trips')); }
function nH(v,up){ var x=up?Math.ceil(v*10-1e-9)/10:v; return B.num(x,1)+(Math.round(x*10)===10?T(' ώρα',' hour'):T(' ώρες',' hours')); }
B.cephNote=function(){ return T('Χωρίς καλαμάρια, θράψαλα, σουπιές, χταπόδια· οι ώρες τους μετρούν.','Without squid, cuttlefish and octopus; the hours spent on them count.'); };
B.rateLead=function(rows){ var E=B.effort, L=rows.filter(E.enough).sort(function(a,b){ return b.fish/b.h-a.fish/a.h; }); return L.length>1?L:null; };
B.rateRows=function(host,rows,opt){ opt=opt||{}; var E=B.effort, L=opt.plain?null:B.rateLead(rows) /* plain: μόνο αριθμοί, χωρίς μπάρες και «Ένδειξη» (admin-cond.js) */, mx=L?L[0].fish/L[0].h:0, more=[];
  rows.forEach(function(x,i){ var v=x.h?x.fish/x.h:null, bar=!!L&&E.enough(x), hid=opt.max&&i>=opt.max;
    var row=h('div',{class:'rrow'+(bar?' rbar':'')},h('span',{class:'bl',text:x.lab}),h('b',{class:'bv',text:v==null?'–':rnum(v)+T(' την ώρα',' per hour')}),bar?h('span',{class:'bt'},h('i',{style:{width:Math.max(3,Math.round(v/mx*100))+'%'}})):null,
      h('small',{text:nF(x.fish)+T(' σε ',' in ')+nH(x.h)+' · '+nT(x.trips)})); if(hid){ row.hidden=true; more.push(row); } host.append(row); });
  if(more.length){ var mb=h('button',{type:'button',class:'btn sm rmore',text:opt.more+' ('+rows.length+') ›',onclick:function(){ more.forEach(function(m){ m.hidden=false; }); mb.remove(); }}); host.append(mb); }
  if(L){ var a=L[0], z=L[L.length-1]; host.append(h('p',{class:'rhint',text:T('Ένδειξη: ','Hint: ')+rnum(a.fish/a.h)+T(' την ώρα με «',' per hour with “')+a.lab+T('», ','”, ')+rnum(z.fish/z.h)+T(' με «',' with “')+z.lab+T('».','”.')})); }
  else if(rows.length&&!opt.plain){ var C=rows.filter(function(x){ return !E.enough(x); }).map(function(x){ var k=E.lack(x); return {x:x,k:k,s:k.trips/E.LIM.trips+k.h/E.LIM.h+k.fish/E.LIM.fish}; }).sort(function(p,q){ return p.s-q.s; })[0], P=[];
    if(C){ if(C.k.fish) P.push(nF(C.k.fish)); if(C.k.trips) P.push(nT(C.k.trips)); if(C.k.h>1e-9) P.push(nH(C.k.h,true)); }
    var txt=P.length>1?P.slice(0,-1).join(', ')+T(' και ',' and ')+P[P.length-1]:P[0], one=P.length===1&&/^1(,0|\.0)? /.test(P[0]||'');
    host.append(h('p',{class:'fewmsg',text:C?T('Λίγα στοιχεία ακόμη για σύγκριση. Πιο κοντά είναι «'+C.x.lab+'»: '+(one?'λείπει ':'λείπουν ')+txt+'.','Not enough data to compare yet. Closest is “'+C.x.lab+'”: needs '+txt.replace(/^([\d.,]+) /,'$1 more ')+'.'):T('Λίγα στοιχεία ακόμη: για σύγκριση χρειάζεται και δεύτερη συνθήκη.','Not enough data yet: a comparison needs a second condition.')})); }
  if(opt.out) host.append(h('p',{class:'foot',text:nF(opt.out)+T(' εκτός ωρών εξόδου: δεν '+(opt.out===1?'μπαίνει':'μπαίνουν')+' στις γραμμές.',' outside trip hours: not in the rows.')}));
  if(opt.ceph) host.append(h('p',{class:'foot',text:B.cephNote()}));
};
/* έχουν κεφαλόποδα οι έξοδοι που μετρούν; (τότε μόνο λέγεται ότι λείπουν από τον ρυθμό) */
B.hasCeph=function(trs,bites){ var E=B.effort; return trs.some(function(t){ return t&&!t.deleted&&!t.gear&&E.own(t,bites).some(function(b){ return !b.miss&&!b.gear&&E.isCeph(b); }); }); };
B.moonRows=function(trs,bites,keep){ var o=B.effort.by(trs,bites,function(m){ return moonQ(m); },keep?{keep:keep}:null); return {o:o,rows:[0,1,2,3].filter(function(k){ return o.m[k]; }).map(function(k){ return Object.assign({lab:LBL('moon',k)},o.m[k]); })}; };
function rnum(v){ return B.num(v,v<10?2:1); }
B.rateCard=function(trs,bites,keyOf,DN){ var keep=function(b){ return !B.effort.isCeph(b); }, tb=table(trs,bites,null,keyOf,keep); if(!tb) return null;   /* κεφαλόποδα: έξω μόνο εδώ, όχι στο B.rateTip */
  var c=h('section',{class:'card ratecard'},h('h2',{text:T('Ψάρια ανά ώρα ψαρέματος','Catches per fishing hour')}));
  var left=todo().length, all=trips().filter(function(t){ var x=B.effort.info(t,bites); return x.ok; }).length;
  if(!tb.ok){ var N=tb.need; c.append(h('p',{class:'sub',text:T('Χρειάζονται ακόμα δεδομένα για σωστή σύγκριση: ','More data is needed for a fair comparison: ')+Math.min(N.hours,NEED.hours)+'/'+NEED.hours+T(' ώρες · ',' hours · ')+Math.min(N.sessions,NEED.sessions)+'/'+NEED.sessions+T(' έξοδοι · ',' trips · ')+Math.min(N.catches,NEED.catches)+'/'+NEED.catches+T(' ψάρια (μόνο έξοδοι με υπολογισμένες ώρες).',' catches (only trips with computed hours).')})); }
  else { if(st.sp&&tb.species.indexOf(st.sp)<0) st.sp=null; var t2=st.sp?table(trs,bites,st.sp,keyOf,keep):tb;
    var ch=h('div',{class:'chips',role:'group','aria-label':T('Συνθήκη','Condition')}); DIMS.forEach(function(d){ ch.append(h('button',{type:'button',class:'chip','data-d':d,'aria-pressed':String(st.dim===d),text:T(DIMN[d][0],DIMN[d][1]),onclick:function(){ st.dim=d; c.replaceWith(B.rateCard(trs,bites,keyOf,DN)); }})); }); c.append(ch);
    if(tb.species.length){ var cs=h('div',{class:'chips',role:'group','aria-label':T('Είδος','Species')}); [[null,T('Όλα','All')]].concat(tb.species.map(function(k){ return [k,DN?DN(tb.nm[k]):k]; })).forEach(function(o){ cs.append(h('button',{type:'button',class:'chip','aria-pressed':String((st.sp||null)===o[0]),text:o[1],onclick:function(){ st.sp=o[0]; c.replaceWith(B.rateCard(trs,bites,keyOf,DN)); }})); }); c.append(cs); }
    var key=keyOf||rawKey, o=ORD[st.dim]||[], rows, out=t2.out, AV=t2.all, D=t2.dims[st.dim]||{};
    if(st.dim==='moon'){ var mr=B.moonRows(trs,bites,function(b){ return keep(b)&&(!st.sp||key(b)===st.sp); }); rows=mr.rows; out=mr.o.out; AV=mr.o; }   /* ίδιοι αριθμοί με την κάρτα «ανά φάση σελήνης»: όλες οι έξοδοι, δεν χρειάζονται μοντέλο */
    else rows=Object.keys(D).map(function(k){ return isNaN(+k)?k:+k; }).sort(function(a,b){ return o.indexOf(a)-o.indexOf(b); }).map(function(k){ return Object.assign({lab:LBL(st.dim,k)},D[k]); });
    if(!rows.length) c.append(h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα ώρες με αυτή τη συνθήκη.','No hours with this condition yet.')}));
    B.rateRows(c,rows,{out:out,ceph:B.hasCeph(trs,bites)});
    c.append(h('p',{class:'foot',text:T('Μέσος όρος: ','Average: ')+rnum(AV.h?AV.fish/AV.h:0)+T(' ψάρια την ώρα',' catches per hour')+(st.sp?' ('+(DN?DN(tb.nm[st.sp]):st.sp)+')':'')+' · '+nF(AV.fish)+T(' σε ',' in ')+nH(AV.h)+' · '+nT(AV.trips)+'.'})); }
  if(left||!tb.ok) c.append(h('p',{class:'foot rtprog',text:T('Υπολογίστηκαν οι ώρες ','Hours computed for ')+(all-left)+T(' από ',' of ')+all+T(' εξόδους',' trips')+(left?T(' (οι υπόλοιπες στο παρασκήνιο).',' (the rest in the background).'):'.')}));
  c.append(h('p',{class:'foot',text:T('Ψάρια κάθε ώρας ψαρέματος, με τις συνθήκες εκείνης της ώρας από το μοντέλο (όπως η Πρόγνωση). Μετρούν και οι έξοδοι χωρίς ψάρι, όχι οι «δεν τα έγραψα». Ανά είδος: είδη με τουλάχιστον 12 ψάρια. Συσχέτιση, όχι αιτία· ο Δείκτης δεν αλλάζει.','Catches per fishing hour, with that hour’s conditions from the model (as in the Forecast). Trips without a catch count, “not logged” ones do not. Per species: species with at least 12 catches. Correlation, not cause; the Index does not change.')}));
  return c; };
/* Πρόγνωση: μία γραμμή «τα ψάρια σου σε τέτοια συνθήκη» (μοντέλο ↔ μοντέλο), μόνο όταν υπάρχουν αρκετά δεδομένα */
var memo=null; B.on&&B.on('store',function(k){ if(/^alkyon-(bites|trips)$/.test(k)) memo=null; });
B.rateTip=function(dim,k){ try{ if(k==null) return ''; if(!memo) memo=table(B.store.raw('trips'),B.store.raw('bites')); var tb=memo; if(!tb||!tb.ok) return '';
  var b=bins(tb,dim).filter(function(x){ return String(x.k)===String(k); })[0]; if(!b||b.few) return '';
  var cw=dim==='press'?T('/ώρα με τέτοια πίεση (μέσος ','/h with such pressure (avg '):T('/ώρα σε τέτοια συνθήκη (μέσος ','/h in such conditions (avg '); /* m-fc-fix3 A6: αφορά μόνο το μοτίβο της πίεσης */
  return T('τα ψάρια σου: ','your catches: ')+rnum(b.s)+cw+rnum(tb.rate)+')'; }catch(e){ return ''; } };
if(!navigator.webdriver) tm=setTimeout(step,60000);
})(typeof window!=='undefined'?window:globalThis);
