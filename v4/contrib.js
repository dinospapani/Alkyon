/* Alkyon 1.14.21 · «Βοήθησε να γίνει πιο σωστή η πρόγνωση»
   Με τη συγκατάθεση του χρήστη (alkyon-contrib = true), στέλνει ανώνυμα στον πίνακα catch_obs:
   - κάθε ψάρι / χαμένο ψάρι: είδος, ώρα, περιοχή στρογγυλεμένη στο 0,1° (~10 km), τεχνική, πόσα, συνθήκες (άνεμος, κύμα, πίεση, τάση, νέφωση, θερμοκρασία, νερό, παλίρροια)
   - κάθε έξοδο: αρχή–τέλος, περιοχή, πόσα ψάρια (για να φαίνεται πότε ΔΕΝ τσιμπάνε)
   Ποτέ όνομα, σημειώσεις, φωτογραφίες ή ακριβές σημείο. Κλείνοντας τον διακόπτη σβήνονται όλα από τον server.
   Τα συγκεντρωτικά (bite_stats) τα φτιάχνει ο server κάθε βράδυ και τα δείχνει το B.biteStatsCard. */
(function(){ var B=window.AK, h=B.h, T=B.T, ls=B.ls;
var K='alkyon-contrib', SENT='alkyon-contrib-sent', ASKED='alkyon-contrib-asked';
function C(){ return B.cloud; }
function sess(){ try{ return C()&&C().session&&C().session(); }catch(e){ return null; } }
function on(){ return v2()?on2():ls.get(K,null)===true; }
var CK=['wind','wdeg','gust','wave','wavePeriod','press','ptrend','cloud','temp','sst','tide']; /* 1.14.22: και ριπές, περίοδος κύματος, βαρόμετρο κινητού· ο server συμπληρώνει τα υπόλοιπα από το ιστορικό καιρού */
function r1(x){ return typeof x==='number'&&isFinite(x)?Math.round(x*10)/10:null; }
function msOf(date,time,tz){ if(!date) return null; var t=String(time||'12:00').slice(0,5), ms=Date.parse(date+'T'+t+':00Z'); if(!isFinite(ms)) return null; return ms-(typeof tz==='number'?tz:-new Date().getTimezoneOffset())*60000; }
function rowOf(kind,x){
  if(kind==='trip'){ if(!x.startMs||!x.endMs||x.endMs-x.startMs<20*60000) return null; var la=r1(x.lat), lo=r1(x.lon); if(la==null) return null;
    /* 1.14.78: όλοι οι στόχοι της εξόδου (έως 4) στο cond.tg· το sp μένει ο πρώτος, για συμβατότητα */
    var tgA=(Array.isArray(x.targets)?x.targets:[]).map(function(o){ return String((o&&(o.latin||o.name))||'').toLowerCase().slice(0,80); }).filter(Boolean).slice(0,4), cd=(x.rate===0||x.rate===1||x.rate===2)?{rt:x.rate}:null; if(tgA.length>1){ cd=cd||{}; cd.tg=tgA; }
    /* 1.14.86 (P1.2): τι είδους έξοδος είναι (cond.k), με τον ΕΝΑ κανόνα του AlkyonScore.session: 'l' καταγράφηκε ζωντανά · 'n' «Ψάρεψα, τίποτα» · 'm' με το χέρι ·
       'c' «από τα ψάρια της ημέρας» · 'x' άκυρη. Ο έλεγχος «πόσο έπεσε μέσα» στον server αφήνει έξω τις 'c' (έχουν πάντα ψάρια) και τις 'x'. */
    try{ var se=window.PF&&PF.session?PF.session(x):null; if(se&&se.k){ cd=cd||{}; cd.k=se.k; } }catch(e){}
    return {cond:cd,ref:'t:'+x.id,kind:'trip',sp:x.target?String(x.target.latin||x.target.name||'').toLowerCase().slice(0,80)||null:null,day:x.date||new Date(x.startMs).toISOString().slice(0,10),ms:x.startMs,ms2:x.endMs,lat:la,lon:lo,cnt:Math.min(999,(x.count|0)),tech:x.tech?String(x.tech).slice(0,40):null,prof:x.prof||null}; } /* 1.14.28: cond.rt = «Πώς ήταν το ψάρεμα;» */
  if(!x.date||x.priv) return null; /* nc262: «Ιδιωτικό» ψάρι δεν πάει ούτε ανώνυμα στην κοινότητα */ var gF=!!x.gear, la2=gF?null:r1(x.lat), lo2=gF?null:r1(x.lon); if(la2==null&&!gF) return null; /* m-fishctx-data (§18Β 18): ψάρι από εργαλείο φεύγει ΧΩΡΙΣ θέση (το εργαλείο δείχνει πού το έχεις) */
  var c={}; CK.forEach(function(k){ var v=x[k]; if(typeof v==='number'&&isFinite(v)) c[k]=Math.round(v*10)/10; else if(typeof v==='string'&&v.length<=12) c[k]=v; });
  if(x.cond&&x.cond.v===2){ c.wv=x.cond.wv||'open'; if(x.cond.src) c.csrc=String(x.cond.src).slice(0,6); } /* cond-v2: σε ποια κλίμακα είναι το κύμα και από πού ήρθαν οι συνθήκες */
  if(x.species) c.nm=String(x.species).trim().slice(0,40); /* 1.14.28: όνομα είδους για το «Τι πιάνεται τώρα» */
  /* m-contrib-min (Dinos 23/12/2026, Ε7.1): τεχνητό (χρώμα, βάρος, είδος), δόλωμα, βάθος και μήκος ΔΕΝ στέλνονται, ώσπου να εγκριθεί νέο κείμενο συναίνεσης που να τα γράφει.
     Μένουν στο ψάρι του χρήστη, στον δικό του λογαριασμό. Όσα είχαν σταλεί: μόλις ανοίξει η νέα έκδοση, με σύνδεση και ανοιχτό διακόπτη, η γραμμή ξαναστέλνεται χωρίς αυτά. */
  if(x.pb&&typeof x.pb.hpa==='number'){ c.pb=x.pb.hpa; if(typeof x.pb.d3==='number') c.pbd3=Math.round(x.pb.d3*10)/10; }
  var sp=String(x.latin||x.species||'').trim().toLowerCase().slice(0,80)||null;
  if(!x.miss&&!sp) return null;
  /* 21/11/2026 (φάση 1β): ψάρι από ανέβασμα εργαλείου → ως τεχνική το είδος του εργαλείου (δίχτυ / παραγάδι / ζεμπίλι), όχι ό,τι έγραψε ο χρήστης.
     Η ώρα του είναι η ώρα ανάσυρσης· ο server το αναγνωρίζει από την τεχνική και το κρατά έξω από τα «πότε τσιμπάνε». Η εγγραφή του χρήστη δεν αλλάζει. */
  var tech=x.tech?String(x.tech).slice(0,40):null;
  try{ var gt=B.gearTypeOf&&B.gearTypeOf(x), gn=gt&&B.gearTn&&B.gearTn(gt); if(gn) tech=gn; }catch(e){}
  return {ref:'b:'+x.id,kind:x.miss?'miss':'catch',sp:sp,day:x.date,ms:msOf(x.date,x.time,x.tz),ms2:null,lat:la2,lon:lo2,cnt:x.miss?0:Math.min(999,x.cnt>1?x.cnt:1),tech:tech,prof:x.prof||null,cond:Object.keys(c).length?c:null}; }
function sig(r){ return JSON.stringify(r); }
var busy=false;
function sync(){ if(v2()) return sync2(); if(busy||!on()) return Promise.resolve(); var s=sess(); if(!s) return Promise.resolve(); busy=true;
  var sent=ls.get(SENT,{})||{}, ups=[], dels=[], seen={};
  B.store.raw('bites').forEach(function(b){ if(!b||!b.id) return; var r=b.deleted?null:rowOf('b',b), k='b:'+b.id; if(r){ seen[k]=1; var g=sig(r); if(sent[k]!==g){ r._g=g; ups.push(r); } } });
  B.store.raw('trips').forEach(function(t){ if(!t||!t.id) return; var r=t.deleted?null:rowOf('trip',t), k='t:'+t.id; if(r){ seen[k]=1; var g=sig(r); if(sent[k]!==g){ r._g=g; ups.push(r); } } });
  Object.keys(sent).forEach(function(k){ if(!seen[k]) dels.push(k); });
  ups=ups.slice(0,300);
  var body=ups.map(function(r){ var o=Object.assign({},r); delete o._g; o.user_id=s.uid; o.updated_at=new Date().toISOString(); return o; });
  var p=body.length?C().rest('catch_obs?on_conflict=user_id,ref',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(body)}).then(function(r){ if(!r.ok) throw new Error('catch_obs '+r.status); ups.forEach(function(x){ sent[x.ref]=x._g; }); }):Promise.resolve();
  return p.then(function(){ if(!dels.length) return; var q=dels.slice(0,100).map(function(k){ return '"'+k.replace(/"/g,'')+'"'; }).join(',');
      return C().rest('catch_obs?ref=in.('+encodeURIComponent(q)+')',{method:'DELETE',headers:{Prefer:'return=minimal'}}).then(function(r){ if(r.ok) dels.slice(0,100).forEach(function(k){ delete sent[k]; }); }); })
    .then(function(){ ls.set(SENT,sent); }).catch(function(){}).then(function(){ busy=false; }); }
function wipe(){ var s=sess(); ls.set(SENT,{}); if(!s) return Promise.resolve(); return C().rest('catch_obs?user_id=eq.'+encodeURIComponent(s.uid),{method:'DELETE',headers:{Prefer:'return=minimal'}}).catch(function(){}); }
function set(v){ if(v2()) return answer2(!!v); ls.set(K,!!v); ls.set(ASKED,1); if(v) sync(); else wipe(); }
function explain(){ return h('div',null,
  h('p',{text:T('Τα ψάρια σου (και οι έξοδοι χωρίς ψάρι) βοηθούν να μάθει η εφαρμογή πότε τσιμπάνε πραγματικά, ανά είδος και περιοχή. Όσο περισσότεροι συμμετέχουν, τόσο πιο σωστή γίνεται η πρόγνωση για όλους.','Your catches (and trips with no fish) help the app learn when fish really bite, by species and area. The more people take part, the better the forecast gets for everyone.')}),
  h('ul',{class:'sub',style:'margin:6px 0 0;padding-left:18px'},
    h('li',{text:T('Στέλνεται: είδος, ώρα, καιρός εκείνη την ώρα, τεχνική, πόσα ψάρια, και περιοχή στρογγυλεμένη στα ~10 km.','Sent: species, time, the weather at that time, technique, how many fish, and an area rounded to ~10 km.')}),
    h('li',{text:T('Ποτέ: όνομα, ακριβές σημείο, σημειώσεις, φωτογραφίες. Κανείς άλλος δεν βλέπει τα δικά σου.','Never: your name, exact spot, notes or photos. Nobody else sees yours.')}),
    h('li',{text:T('Το κλείνεις όποτε θέλεις από Προφίλ › Ρυθμίσεις· τότε σβήνονται όλα από τον server.','Turn it off any time in Profile › Settings; everything is then deleted from the server.')}))); }
/* 1.14.29: αν είπες «Όχι τώρα», ξαναρωτά ΜΙΑ φορά, όταν έχεις ≥ 5 ψάρια και έχει περάσει μήνας */
function again(){ var a=ls.get(ASKED,0); if(ls.get(K,null)!==false||ls.get(ASKED+'2',0)||!(a>1)||Date.now()-a<30*864e5) return false; var n=0; try{ n=B.store.raw('bites').filter(function(b){ return !b.deleted; }).length; }catch(e){} return n>=5; }
function ask(){ if(v2()){ ask2(); return; } var re=again(); if(!re&&(ls.get(ASKED,0)||ls.get(K,null)!==null||!sess())) return; if(re&&!sess()) return; if(document.querySelector('.sheet.on,.sppage,.camov')||document.hidden){ setTimeout(ask,60000); return; } /* όχι πάνω σε άλλο φύλλο */ var n=0; try{ n=B.store.raw('bites').filter(function(b){ return !b.deleted; }).length; }catch(e){} if(n<1) return;
  if(re) ls.set(ASKED+'2',Date.now()); else ls.set(ASKED,Date.now());
  var imp=h('p',{class:'sub'}); try{ stats().then(function(S){ var a=S&&S.all; if(a&&a.n) imp.textContent=T('Τώρα ο δείκτης μαθαίνει από ','Right now the score learns from ')+a.n+T(' ψάρια',' catches')+(a.users>=3?T(' από ',' from ')+a.users+T(' ψαράδες',' anglers'):'')+T('· κάθε ψάρι σου μετρά.','; every catch of yours counts.'); }).catch(function(){}); }catch(e){}
  var sh=B.sheet({title:'🎣 '+T('Βοήθησε να γίνει πιο σωστή η πρόγνωση','Help make the forecast better'),body:h('div',{class:'bform'},explain(),imp,
    h('button',{class:'btn pri full',type:'button',text:T('Ναι, συμμετέχω','Yes, count me in'),onclick:function(){ set(true); sh.close(); B.toast(T('Ευχαριστούμε! 🐟','Thank you! 🐟')); }}),
    h('button',{class:'btn full',type:'button',text:T('Όχι τώρα','Not now'),onclick:function(){ set(false); sh.close(); }}))}); }
function sheet(){ if(v2()){ var u0=uid(); if(u0&&!st2(u0).t&&!q2(u0)) cap2(pull2(u0),3000).then(function(){ if(uid()===u0) sheet2(); }); else sheet2(); return; }   /* πρώτη φορά σε αυτό το κινητό: πρώτα τι ξέρει ο server */ var cb=h('input',{type:'checkbox',checked:on()}); cb.addEventListener('change',function(){ set(cb.checked); B.toast(cb.checked?T('Συμμετέχεις · ευχαριστούμε','You are taking part · thank you'):T('Σβήστηκαν τα στοιχεία σου από τον server','Your data was deleted from the server')); });
  B.sheet({title:T('Βοήθησε την πρόγνωση','Help the forecast'),body:h('div',{class:'bform'},explain(),h('label',{class:'tg',style:'padding:10px 4px'},cb,h('span',null,h('b',{text:T('Ανώνυμη συμμετοχή','Anonymous participation')}))))}); }

/* ---------- m-contrib-consent (Dinos 26/12/2026 09:29 «Ναι»): νέα συναίνεση, έκδοση κειμένου 2 ----------
   Brief: claude/alkyon-m-contrib-consent-brief-2026-12-26.md. ΚΛΕΙΣΤΗ για όλους ώσπου να μπουν SQL, server και privacy.html (OPEN2=false).
   Ανοιχτή: η απάντηση ανήκει στον λογαριασμό (πίνακας contrib_consent), όχι στο κινητό. Χωρίς «Ναι» στην έκδοση 2 δεν φεύγει τίποτα.
   Διακόπτης από απόσταση: «contrib2» στο flags.json → ούτε ρωτά ούτε στέλνει· το «Όχι» δουλεύει πάντα, και ΠΟΤΕ δεν γυρίζει στην παλιά άδεια.
   Από τον server (rpc): contrib_seen(p_ver) και contrib_answer(p_yes,p_ver,p_lang,p_rev) → η γραμμή {ver,yes,rev,seen_at,asks,clash}. */
var OPEN2=false, V2=2, S2='alkyon-contrib2', Q2='alkyon-contrib2-q', SE2='alkyon-contrib2-sent', DAY=864e5, KEEPD=60;
function v2(){ if(OPEN2) return true; try{ return !!navigator.webdriver&&localStorage.getItem('alkyon-contrib2-test')==='1'; }catch(e){ return false; } }
function paused(){ return !!(B.flag&&!B.flag('contrib2')); }
function uid(){ var s=sess(); return s&&s.uid||null; }
function st2(u){ return (ls.get(S2,{})||{})[u]||{}; }
function put2(u,p){ var a=ls.get(S2,{})||{}; a[u]=Object.assign({},a[u],p); ls.set(S2,a); try{ B.emit('contrib'); }catch(e){} return a[u]; }
/* «Όχι» που δεν έφτασε ακόμη: και στη μνήμη, ώστε γεμάτο κινητό να μην το χάσει σιωπηλά. setQ2 → true αν γράφτηκε και στο κινητό */
var qM={}, gen={};   /* gen: κάθε απάντηση ανεβάζει τον μετρητή· απάντηση του server που ζητήθηκε πριν από αυτήν πετιέται */
function q2(u){ return qM[u]||(ls.get(Q2,{})||{})[u]||null; }
function setQ2(u,v){ if(v) qM[u]=v; else delete qM[u]; try{ var a=ls.get(Q2,{})||{}; if(v) a[u]=v; else delete a[u]; ls.set(Q2,a); }catch(e){} var b=(ls.get(Q2,{})||{})[u]; return v?!!b&&b.t===v.t:!b; }
function cap2(p,ms){ return Promise.race([Promise.resolve(p).catch(function(){}),new Promise(function(z){ setTimeout(z,ms); })]); }
function on2(){ var u=uid(), s=u?st2(u):{}; return s.yes===true&&s.ver>=V2&&!q2(u); }
function lang2(){ return B.EN?'en':'el'; }
/* η γραμμή του server → τοπική κατάσταση. «Ναι» σε παλιότερη έκδοση κειμένου δεν είναι «Ναι». Το asks δεν πέφτει ποτέ (εμφάνιση χωρίς ίντερνετ) */
function take2(u,r){ var o=st2(u), yes=r&&r.yes===true?(r.ver>=V2?true:null):r&&r.yes===false?false:null;
  return put2(u,{yes:yes,ver:r&&r.ver||0,rev:r&&r.rev||0,seen:r&&r.seen_at?Date.parse(r.seen_at)||0:0,asks:Math.max(o.asks|0,r&&r.asks|0),clash:!!(r&&r.clash&&yes===null),t:Date.now()}); }
function rpc2(n,b){ return C().rest('rpc/'+n,{method:'POST',body:JSON.stringify(b)}).then(function(r){ return r.json(); }).then(function(a){ var x=Array.isArray(a)?a[0]:a; if(!x||typeof x!=='object') throw new Error('contrib2: '+n); return x; }); }
/* «Όχι» που περιμένει ίντερνετ. Φεύγει από την ουρά μόνο όταν απαντήσει ο server. → true αν δεν εκκρεμεί τίποτα */
var flP={}, rtT=0;
function flush2(u,now){ var q=q2(u); if(!q) return Promise.resolve(true); if(uid()!==u) return Promise.resolve(false); if(flP[u]) return flP[u];
  return flP[u]=(syP&&syU===u?cap2(syP,15000):Promise.resolve()).then(function(){ return rpc2('contrib_answer',{p_yes:false,p_ver:V2,p_lang:q.lang||'el',p_rev:now?null:q.rev|0}); })   /* p_rev null = «ισχύει τώρα»· rev μόνο για «Όχι» που περίμενε στην ουρά */
    .then(function(r){ var c=q2(u); if(c&&c.t===q.t) setQ2(u,null); take2(u,r); return !q2(u); }).catch(function(){ return false; }).then(function(y){ delete flP[u]; if(!y&&q2(u)){ clearTimeout(rtT); rtT=setTimeout(function(){ flush2(u); },180000); } return y; }); }   /* server που απέτυχε με ίντερνετ: ξανά σε 3′ */
/* τι ξέρει ο server για αυτόν τον λογαριασμό· had = έχει ήδη γραμμές από την παλιά άδεια */
function pull2(u){ return flush2(u).then(function(y){ if(!y||uid()!==u) return null; var g=gen[u]|0;
  return C().rest('contrib_consent?select=ver,yes,rev,seen_at,asks,clash&user_id=eq.'+encodeURIComponent(u)).then(function(r){ return r.json(); }).then(function(a){ if(uid()!==u||q2(u)||(gen[u]|0)!==g) return null; var s=take2(u,(a||[])[0]||null);
    if(s.yes!==null) return s; return C().rest('catch_obs?select=ref&limit=1&user_id=eq.'+encodeURIComponent(u)).then(function(r){ return r.json(); }).then(function(b){ return uid()===u&&!q2(u)&&(gen[u]|0)===g?put2(u,{had:!!(b&&b.length)}):null; }); }); }).catch(function(){ return null; }); }
/* → {ok, stale}: ok = ο server το κατέγραψε (στο «Όχι»: και τα έσβησε) */
function answer2(yes){ var u=uid(), lg=lang2(); if(!u) return Promise.resolve({ok:false,login:true}); gen[u]=(gen[u]|0)+1;
  if(!yes){ var s=st2(u); MY=null; put2(u,{yes:false,clash:false}); var kept=setQ2(u,{rev:s.rev|0,lang:lg,t:Date.now()}); ls.set(SE2,null); return flush2(u,true).then(function(y){ return y?{ok:true}:kept?{ok:false}:{ok:false,lost:true}; }); }
  return flush2(u).then(function(y){ if(!y||uid()!==u) return {ok:false};
    return rpc2('contrib_answer',{p_yes:true,p_ver:V2,p_lang:lg,p_rev:st2(u).rev|0}).then(function(r){ if(uid()!==u) return {ok:false}; var n=take2(u,r); if(n.yes!==true) return {ok:false,stale:true}; put2(u,{had:true}); sync2(); return {ok:true}; }); }).catch(function(){ return {ok:false}; }); }
/* η οθόνη φάνηκε: από εδώ μετρούν οι 60 μέρες, με ώρα server */
function seen2(u){ var s=st2(u), g=gen[u]|0; put2(u,{asks:(s.asks|0)+1,seenL:s.seenL||Date.now()}); return rpc2('contrib_seen',{p_ver:V2}).then(function(r){ return uid()===u&&!q2(u)&&(gen[u]|0)===g&&st2(u).yes==null?take2(u,r):null; }).catch(function(){ return null; }); }
function fishN(){ var n=0; try{ n=B.store.raw('bites').filter(function(b){ return b&&!b.deleted&&!b.miss; }).length; }catch(e){} return n; }
/* πότε ρωτά μόνη της: νέος με 3 ψάρια, ξανά 7 και 14 μέρες μετά την πρώτη φορά· όποιος είχε πει «Ναι» παλιά, αμέσως και στις 14 και 45. Μετά από «Όχι» ποτέ */
function due2(u,n,now){ var s=st2(u); if(!s.t||s.yes===true||s.yes===false||q2(u)) return false; if(s.clash) return s.clashS!==s.rev;   /* κάθε σύγκρουση ρωτιέται μία φορά */ if(!s.had&&n<3) return false;
  var a=s.asks|0, S=s.had?[14,45]:[7,14], t0=s.seen||s.seenL||0; if(!a||!t0) return true; return a<=S.length&&now>=t0+S[a-1]*DAY; }
function free2(){ return !document.hidden&&!document.querySelector('.sheet.on,.sppage,.spk,.camov,.onb,.mcdrw.open,.mobov')&&!(B.trip&&B.trip.active&&B.trip.active()); }
var tr2=0;
function ask2(){ var u=uid(); if(!v2()||paused()||!u||tr2) return Promise.resolve(false); tr2=1; return pull2(u).then(function(s){ tr2=0; if(!s||uid()!==u||!due2(u,fishN(),Date.now())||!free2()) return false; if(s.clash) put2(u,{clashS:s.rev}); sheet2({auto:true}); return true; }); }

/* ---- αποστολή με «Ναι» έκδοσης 2 ---- */
function hid2(b){ try{ return B.tripFish.trips(b).some(function(t){ return !!t.priv; }); }catch(e){ return true; } }   /* δεν ξέρω = δεν φεύγει */
function row2(kind,x){ if(!x||x.deleted||x.priv) return null; if(kind==='b'&&hid2(x)) return null; var r=rowOf(kind,x); if(!r) return null; r.cv=V2;
  if(kind==='trip'){ try{ var pn=0; B.tripFish.fish(x).forEach(function(b){ if(b.priv) pn+=Math.max(1,b.cnt|0); }); if(pn){ r.cnt=Math.max(0,r.cnt-pn); if(!r.cnt) return null; } }catch(e){ return null; } return r; }   /* μόνο ιδιωτικά ψάρια: όχι ψευδές «δεν έπιασε τίποτα» */   /* ιδιωτικό ψάρι: ούτε στο πλήθος της εξόδου */
  var c=r.cond||{};
  if(typeof x.len==='number'&&x.len>0) c.len=Math.round(x.len);
  if(x.tk&&x.tk.length){ try{ var TK=B.store.raw('tackle'), lu=null; x.tk.some(function(id){ var it=TK.filter(function(y){ return y.id===id; })[0]; if(it&&it.type==='lure'){ lu=it; return true; } return false; });
    if(lu){ if(lu.color) c.lc=String(lu.color).trim().toLowerCase().slice(0,24); var lw=x.tkw&&x.tkw[lu.id]!=null?x.tkw[lu.id]:(lu.w&&lu.w.length===1?lu.w[0]:null); if(lw!=null) c.lw=lw; if(lu.kind) c.lk=String(lu.kind).slice(0,12); } }catch(e){} }
  if(x.bait) c.bait=String(window.baitBase?window.baitBase(x.bait):x.bait).trim().slice(0,40); if(typeof x.depth==='number'&&isFinite(x.depth)) c.depth=Math.round(x.depth);
  if(Object.keys(c).length) r.cond=c; return r; }
var syP=null, syU=null;   /* αποστολή που τρέχει, και ποιου λογαριασμού */
/* ο συγχρονισμός του Ημερολογίου τελείωσε για ΑΥΤΟΝ τον λογαριασμό; Αλλιώς ένα νέο κινητό θα έσβηνε γραμμές ψαριών που δεν κατέβηκαν ακόμη */
function own2(u){ var o=ls.get('alkyon-owner',null); return !!(o&&o.uid===u); }
/* μετά από αποσύνδεση που καθάρισε το κινητό το Ημερολόγιο είναι άδειο ώσπου να ξανακατέβει: ως τότε τίποτα δεν θεωρείται «σβησμένο» */
function here2(u){ try{ return own2(u)&&C().state().t>0&&!(C().wiped&&C().wiped()); }catch(e){ return false; } }
function full2(u){ var t0=C().state?C().state().t:0; return Promise.resolve(C().sync(true)).then(function(){ var s=C().state(); return !s.err&&s.t>t0&&own2(u); }); }
function refs2(u){ var out={}; function page(off){ return C().rest('catch_obs?select=ref&order=ref.asc&limit=1000&offset='+off+'&user_id=eq.'+encodeURIComponent(u)).then(function(r){ return r.json(); }).then(function(a){ (a||[]).forEach(function(x){ out[x.ref]=''; }); return a&&a.length===1000&&off<50000?page(off+1000):out; }); } return page(0); }
function sync2(){ var u=uid(); if(syP) return syU===u?syP:syP.then(sync2); if(!v2()||paused()||!u||!on2()) return Promise.resolve(false);
  var rev=st2(u).rev, key=u+'|'+rev, ok=function(){ return uid()===u&&on2()&&st2(u).rev===rev&&!paused(); }, SE=ls.get(SE2,null), rounds=0;
  function save(){ if(ok()) ls.set(SE2,SE); }
  function plan(){ var L=[], live={}; B.store.raw('bites').forEach(function(b){ if(!b||!b.id) return; var r=row2('b',b); if(r) L.push(r); }); B.store.raw('trips').forEach(function(t){ if(!t||!t.id) return; var r=row2('trip',t); if(r) L.push(r); });
    L.forEach(function(r){ live[r.ref]=1; }); return {ups:L.filter(function(r){ return SE.s[r.ref]!==sig(r); }).sort(function(a,b){ return (b.ms||0)-(a.ms||0); }),dels:Object.keys(SE.s).filter(function(k){ return !live[k]; })}; }
  function step(){ if(!ok()||++rounds>300) return false; var p=plan();
    if(p.dels.length){ var d=p.dels.slice(0,100); return C().rest('catch_obs?user_id=eq.'+encodeURIComponent(u)+'&ref=in.('+encodeURIComponent(d.map(function(k){ return '"'+k.replace(/"/g,'')+'"'; }).join(','))+')',{method:'DELETE',headers:{Prefer:'return=minimal'}}).then(function(){ d.forEach(function(k){ delete SE.s[k]; }); save(); return step(); }); }
    if(!p.ups.length) return true; var b=p.ups.slice(0,300), now=new Date().toISOString();
    return C().rest('catch_obs?on_conflict=user_id,ref',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(b.map(function(r){ return Object.assign({},r,{user_id:u,updated_at:now}); }))}).then(function(){ b.forEach(function(r){ SE.s[r.ref]=sig(r); }); save(); return step(); }); }
  var p0=SE&&SE.k===key?(here2(u)?Promise.resolve(true):full2(u)):refs2(u).then(function(s){ return full2(u).then(function(y){ if(!y||!ok()) return false; SE={k:key,s:s}; save(); return true; }); });   /* πρώτα τι έχει ο server, μετά το Ημερολόγιο: ψάρι που στέλνει στο μεταξύ άλλο κινητό δεν σβήνεται */
  syU=u; return syP=p0.then(function(y){ return y?step():false; }).catch(function(e){ if(uid()===u&&/HTTP 40[13]|contrib2/.test(String(e&&e.message||e))) setTimeout(function(){ if(uid()===u) pull2(u); },0); return false; }).then(function(y){ syP=null; syU=null; return y; }); }   /* άρνηση του server: η απάντηση άλλαξε αλλού, ξαναρωτά */
/* παλιά άδεια, χωρίς νέα απάντηση: δεν στέλνεται τίποτα, αλλά ό,τι σβήνεις ή κάνεις ιδιωτικό σβήνεται και από όσα είχες στείλει */
function oldDel2(){ var u=uid(), o=ls.get(SENT,{})||{}, k0=Object.keys(o); if(!u||!here2(u)||st2(u).yes!=null||q2(u)||!k0.length) return Promise.resolve(false); var live={};
  B.store.raw('bites').forEach(function(b){ if(b&&b.id&&row2('b',b)) live['b:'+b.id]=1; }); B.store.raw('trips').forEach(function(t){ if(t&&t.id&&row2('trip',t)) live['t:'+t.id]=1; });
  var d=k0.filter(function(k){ return !live[k]; }).slice(0,100); if(!d.length) return Promise.resolve(false);
  return C().rest('catch_obs?user_id=eq.'+encodeURIComponent(u)+'&ref=in.('+encodeURIComponent(d.map(function(k){ return '"'+k.replace(/"/g,'')+'"'; }).join(','))+')',{method:'DELETE',headers:{Prefer:'return=minimal'}}).then(function(){ d.forEach(function(k){ delete o[k]; }); ls.set(SENT,o); return true; }).catch(function(){ return false; }); }

/* ---- οθόνη: πρώτο επίπεδο (κείμενο v8) και «Δες τα όλα αναλυτικά» (κείμενο v4) ---- */
function date2(ms){ var d=new Date(ms); return B.EN?d.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]+' '+d.getFullYear():d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear(); }
/* η ημερομηνία μόνο από τον server (ίδια σε κάθε κινητό και σε κάθε επανάληψη) */
function again2(s){ return T('Ρωτάμε ξανά, γιατί το παλιό κείμενο δεν έγραφε όλα όσα στέλνονταν, όπως δόλωμα, τεχνητό, βάθος και μήκος. Ώσπου να πεις «Ναι», το «Βοήθησε την πρόγνωση» δεν στέλνει ούτε χρησιμοποιεί τίποτα δικό σου.','We’re asking again because the old text left out some of what was sent, such as bait, lure, depth and length. Until you say “Yes”, Help the forecast sends and uses nothing of yours.')+' '+(s.seen?T('Αν δεν απαντήσεις ως τις ','If you don’t answer by ')+date2(s.seen+KEEPD*DAY)+T(', όσα έστειλες σβήνονται.',', what you sent is deleted.'):T('Αν δεν απαντήσεις μέσα σε 60 μέρες, όσα έστειλες σβήνονται.','If you don’t answer within 60 days, what you sent is deleted.')); }
var PP=((window.AKN&&window.AKN.site)||'../')+'privacy.html';
function who2(){ return h('p',{class:'cnswho'},T('Υπεύθυνος: Alkyon · info@alkyonfishing.com · ','Controller: Alkyon · info@alkyonfishing.com · '),h('a',{href:PP,target:'_blank',rel:'noopener',text:T('Πολιτική απορρήτου','Privacy policy')})); }
function more2(){ function li(b,t){ return h('p',null,h('b',{text:b+' '}),t); }
  B.sheet({stack:true,title:T('Βοήθησε την πρόγνωση','Help the forecast'),body:h('div',{class:'cns'},
    h('p',{text:T('Αν πεις «Ναι», τα ψάρια και οι έξοδοί σου, μαζί με όσα έχεις ήδη στο Ημερολόγιο, μας βοηθούν να βρούμε πότε και με τι τσιμπάνε. Από αυτά βγαίνει και το «Για σένα».','If you say “Yes”, your catches and trips, including those already in your Logbook, help us find when fish bite and on what. “For you” is built from them too.')}),
    li(T('Το σημείο σου δεν στέλνεται εδώ.','Your spot is not sent here.'),T('Στέλνεται μόνο η περιοχή, περίπου 10 km.','Only the area is, to about 10 km.')+' '+T('Το ακριβές σημείο αποθηκεύεται χωριστά, στο Ημερολόγιο του λογαριασμού σου.','The exact spot is saved separately, in your account’s Logbook.')),
    h('p',null,h('b',{text:T('Τι στέλνεται:','What is sent:')})),
    h('ul',null,h('li',{text:T('Ψάρια, και όσα έφυγαν: είδος, πόσα, μήκος, βάθος, μέρα, ώρα, καιρός και, αν υπάρχει, πίεση από το κινητό.','Catches, and fish that got away: species, how many, length, depth, day, time, weather and, if available, air pressure from your phone.')}),
      h('li',{text:T('Πώς ψάρευες: από σκάφος, ακτή ή αλλού, τεχνική, δόλωμα, τεχνητό (είδος, χρώμα, βάρος).','How you fished: from a boat, the shore or elsewhere, technique, bait, lure (type, colour, weight).')}),
      h('li',{text:T('Έξοδοι: αρχή, τέλος, στόχοι, πόσα ψάρια, πώς γράφτηκε η έξοδος και «Πώς ήταν το ψάρεμα;».','Trips: start, end, targets, how many fish, how the trip was logged and “How was the fishing?”.')}),
      h('li',{text:T('Περιοχή: περίπου 10 km.','Area: about 10 km.')})),
    li(T('Δεν στέλνονται για την πρόγνωση:','Not sent for the forecast:'),T('το σημείο που τσίμπησε, το όνομά σου, σημειώσεις, φωτογραφίες, «Ιδιωτικά» ψάρια και έξοδοι κρυφές από φίλους.','the spot where it bit, your name, notes, photos, “Private” catches and trips hidden from friends.')),
    li(T('Ποιος τα βλέπει:','Who sees it:'),T('εμείς, και τα κρατάμε μαζί με τον λογαριασμό σου όσο συμμετέχεις. Δημόσια φαίνονται μόνο σύνολα από 3 ψαράδες και πάνω, χωρίς ονόματα. Εξαίρεση η «Παρέα»: μπορεί να είστε μόνο εσύ και ένας φίλος, άρα ίσως καταλάβει ποια είναι δικά σου.','we do, and we keep it with your account for as long as you take part. The public sees only totals from 3 or more anglers, without names. “Crew” is the exception: it may be just you and one friend, so they may work out which are yours.')),
    li(T('Αν αλλάξεις γνώμη:','If you change your mind:'),T('το κλείνεις από το Προφίλ, για όλα τα κινητά σου. Σβήνονται όσα έστειλες και το «Για σένα». Χωρίς ίντερνετ, σβήνονται μόλις ξαναβρείς.','turn it off in Profile, for all your phones. What you sent and “For you” are deleted. With no internet, they are deleted once you are online.')),
    who2())}); }
function tick2(){ return h('span',{class:'cnst','aria-hidden':'true',text:'✓'}); }
var open2=false;
function sheet2(o){ o=o||{}; var u=uid(); if(open2) return; if(!u){ B.toast(T('Συνδέσου πρώτα: η απάντηση μένει στον λογαριασμό σου.','Sign in first: your answer is kept with your account.')); if(B.authSheet) B.authSheet({mode:'in'}); return; }
  var s=st2(u), yes=on2(), had=!!s.had||yes, sh, busy2=false, note=h('p',{class:'cnsnote',role:'status','aria-live':'polite',hidden:true}), ch=null, what;
  if(!yes&&s.clash) ch=h('p',{class:'cnsch',text:T('Έδωσες δύο διαφορετικές απαντήσεις. Τι ισχύει;','You gave two different answers. Which one stands?')});
  else if(yes) ch=h('p',{class:'cnsch',text:T('Συμμετέχεις · ευχαριστούμε','Taking part · thank you')});
  else if(s.had&&s.yes==null) ch=h('p',{class:'cnsch',text:again2(s)});
  what=h('p',{class:'cnsw',tabindex:'-1'},h('b',{text:T('Τι στέλνεται:','What is sent:')+' '}),T('ψάρια, και όσα έφυγαν: είδος, πόσα, μήκος, βάθος, μέρα, ώρα, καιρός, πίεση, σκάφος ή ακτή, τεχνική, δόλωμα, τεχνητό. Έξοδοι: αρχή, τέλος, στόχοι, πόσα ψάρια, πώς γράφτηκαν και πώς ήταν το ψάρεμα. Τα κρατάμε με τον λογαριασμό σου όσο συμμετέχεις.','catches, and fish that got away: species, how many, length, depth, day, time, weather, pressure, boat or shore, technique, bait, lure. Trips: start, end, targets, how many fish, how they were logged and how the fishing was. We keep it with your account for as long as you take part.'));
  var bY=h('button',{class:'btn',type:'button',text:yes?T('Συνεχίζω','Keep going'):T('Ναι, συμμετέχω','Yes, count me in'),onclick:function(){ if(yes){ sh.close(); return; } go(true); }}), bN=h('button',{class:'btn',type:'button',text:had?T('Όχι, σβήσε όσα έστειλα','No, delete what I sent'):T('Όχι','No'),onclick:function(){ go(false); }});
  var see=h('button',{class:'linkbtn cnssee',type:'button',text:T('Δες τι στέλνεται ↓','See what is sent ↓'),onclick:function(){ what.scrollIntoView({block:'start',behavior:'smooth'}); try{ what.focus({preventScroll:true}); }catch(e){} }});
  function msg(t){ note.textContent=t; note.hidden=false; }
  function go(v){ if(busy2) return; busy2=true; bY.disabled=bN.disabled=true; if(v) msg(T('Ένα λεπτό…','One moment…'));
    if(!v){ if(!uid()){ busy2=false; bY.disabled=bN.disabled=false; msg(T('Δεν γράφτηκε. Συνδέσου και δοκίμασε ξανά.','Not saved. Sign in and try again.')); return; }
      answer2(false).then(function(r){ var h0=u&&st2(u).had===false; B.toast(r.ok?(had?T('Εντάξει. Σβήστηκαν όσα είχες στείλει.','OK. What you had sent was deleted.'):T('Εντάξει, δεν στέλνεται τίποτα.','OK, nothing is sent.')):r.lost?T('Δεν γράφτηκε: το κινητό είναι γεμάτο και δεν απάντησε ο server. Δοκίμασε ξανά.','Not saved: the phone is full and the server did not answer. Try again.'):h0?T('Εντάξει, δεν στέλνεται τίποτα.','OK, nothing is sent.'):T('Εντάξει, αυτό το κινητό δεν στέλνει πια. Μόλις συνδεθούμε, ισχύει σε όλα και σβήνεται ό,τι είχες στείλει.','OK, this phone no longer sends. Once we connect, it applies to all your phones and anything you had sent is deleted.'),7000); }); sh.close(); return; }
    answer2(true).then(function(r){ busy2=false; bY.disabled=bN.disabled=false; if(r.ok){ sh.close(); B.toast(T('Ευχαριστούμε! 🐟','Thank you! 🐟')); return; }
      msg(r.stale?T('Η απάντηση άλλαξε από άλλο κινητό. Διάλεξε ξανά.','The answer changed on another phone. Choose again.'):T('Δεν γράφτηκε. Θέλει ίντερνετ, δοκίμασε ξανά.','Not saved. It needs internet, try again.')); }); }
  var body=h('div',{class:'cns'},ch,h('p',{class:'cnsl',text:T('Τα ψάρια που γράφεις δείχνουν πότε και με τι τσιμπάνε. Όσο περισσότεροι συμμετέχουμε, τόσο καλύτερη μπορεί να γίνει η πρόγνωση, για όλους και για σένα. Στέλνονται και όσα έχεις ήδη στο Ημερολόγιο, όχι τα ιδιωτικά.','The catches you log show when fish bite, and on what. The more of us take part, the better the forecast can get, for everyone and for you. Catches already in your Logbook are sent too, but not private ones.')}),
    [[T('Το σημείο σου δεν στέλνεται εδώ.','Your spot is not sent here.'),T('Στέλνεται μόνο η περιοχή, περίπου 10 km.','Only the area is, to about 10 km.')],[T('Βλέπεις πότε πιάνεις εσύ.','See what works for you.'),T('Από περίπου 10 ψάρια με θέση, το «Για σένα» ψάχνει πότε πιάνεις πιο συχνά απ’ ό,τι συνήθως.','From about 10 catches with a location, “For you” looks for when you catch more often than usual.')],[T('Ούτε όνομα ούτε φωτογραφίες.','No name, no photos.'),T('Δημόσια βγαίνουν μόνο σύνολα από 3 ψαράδες και πάνω. Στην «Παρέα» μπορεί να είστε δύο, και ο φίλος σου ίσως καταλάβει ποια είναι δικά σου.','Only totals from 3 or more anglers are public. “Crew” may be just two of you, so your friend might work out which are yours.')],[T('Αλλάζεις γνώμη όποτε θέλεις.','Change your mind any time.'),T('Το κλείνεις από το Προφίλ, και σβήνονται όσα έστειλες και το «Για σένα».','Turn it off in Profile, and what you sent and “For you” are deleted.')]].map(function(x){ return h('div',{class:'cnsp'},tick2(),h('div',null,h('b',{text:x[0]}),h('span',{text:x[1]}))); }),
    what,h('button',{class:'linkbtn cnsmore',type:'button',text:T('Δες τα όλα αναλυτικά ›','See everything in detail ›'),onclick:more2}),who2());
  var foot=h('div',{class:'cnsf'},see,note,h('p',{text:T('Ό,τι κι αν πεις, το Ημερολόγιό σου δεν αλλάζει.','Your Logbook stays the same either way.')}),h('div',{class:'cnsb'},bY,bN));
  open2=true; sh=B.sheet({title:T('Βοήθησε την πρόγνωση','Help the forecast'),cls:'cnssh',body:body,onclose:function(){ open2=false; }}); sh.el.append(foot);
  /* «Δες τι στέλνεται ↓» φεύγει μόλις φανεί το τμήμα */
  try{ new IntersectionObserver(function(E){ if(E[E.length-1].isIntersecting) see.hidden=true; },{root:sh.el.querySelector('.body'),threshold:.35}).observe(what); }catch(e){}
  if(s.yes==null&&!q2(u)) seen2(u).then(function(n){ if(n&&ch&&n.had&&!n.clash) ch.textContent=again2(n); });
}
function sub2(){ var u=uid(), s=u?st2(u):{}; return on2()?T('Συμμετέχεις · ευχαριστούμε','Taking part · thank you'):u&&q2(u)&&s.had!==false?T('Κλειστό · ό,τι έστειλες σβήνεται μόλις συνδεθούμε','Off · anything you sent is deleted once we connect'):s.yes==null&&(s.had||s.asks)?T('Περιμένει απάντηση','Waiting for your answer'):T('Κλειστό','Off'); }
function start2(){ var u=uid(); if(!u) return; pull2(u).then(function(s){ if(!s) return; if(on2()) sync2(); else { oldDel2(); ask2(); } }); }
B.contrib={on:on,set:set,sync:sync,ask:ask,sheet:sheet,sub:function(){ return v2()?sub2():''; },_rowOf:rowOf,_v2:{answer:answer2,pull:pull2,flush:flush2,due:due2,st:st2,put:put2,q:q2,row:row2,sync:sync2,oldDel:oldDel2,seen:seen2,sheet:sheet2,sub:sub2,on:v2}};
/* 1.14.60: ο σύνδεσμος της πρόσκλησης (?join=1) ανοίγει κατευθείαν το «Βοήθησε την πρόγνωση», μόλις τελειώσει η πρώτη ρύθμιση και δεν υπάρχει άλλο φύλλο ανοιχτό */
(function(){ var JK='alkyon-v4-joinlink'; try{ if(/[?&]join=1(&|$)/.test(location.search)){ ls.set(JK,Date.now()); history.replaceState(history.state,'',location.pathname+location.search.replace(/([?&])join=1(&|$)/,function(m,a,b){ return b?a:''; })+location.hash); } }catch(e){}
  var at=ls.get(JK,0); if(!at||Date.now()-at>864e5){ if(at) ls.set(JK,0); return; }
  var tries=0, iv=setInterval(function(){ if(++tries>400){ clearInterval(iv); return; }
    if(document.hidden||document.querySelector('.sheet.on,.sppage,.spk,.camov,.onb,.mcdrw.open')) return;
    clearInterval(iv); ls.set(JK,0); if(on()){ B.toast(T('Συμμετέχεις ήδη στο «Βοήθησε την πρόγνωση» · ευχαριστούμε','You already take part in “Help the forecast” · thank you')); return; }
    sheet(); if(!sess()&&!v2()) setTimeout(function(){ B.toast(T('Για να μετρήσουν τα ψάρια σου χρειάζεται δωρεάν λογαριασμός (Προφίλ).','A free account (Profile) is needed for your catches to count.')); },900); },1500); })();

/* ---------- «Πότε τσιμπάνε · από όλους» (bite_stats) ---------- */
var ST=null, stAt=0;
function stats(){ if(ST&&Date.now()-stAt<6*3600e3) return Promise.resolve(ST); return stats0().then(function(S){ setLearn(S); keepWorks(S); return S; }); }
/* 1.14.30: «Δοκίμασε»: ό,τι δουλεύει τώρα στην περιοχή σου (κρατιέται τοπικά για τη σύνοψη της πρόγνωσης) */
function keepWorks(S){ try{ var p=B.lastPos&&B.lastPos(); if(!p) return; var tr=S['trend:'+Math.floor(p.lat)+'_'+Math.floor(p.lon)], w=tr&&tr.data&&tr.data.works; ls.set('alkyon-works',w?{day:tr.data.day,w:w}:null); }catch(e){} }
function tryNow(){ try{ var o=ls.get('alkyon-works',null); if(o&&o.w&&o.day&&Date.now()-Date.parse(o.day)<=3*864e5){ var w=o.w, a=[].concat((w.lure||[]).map(function(x){ return x.v; }),(w.tech||[]).map(function(x){ return x.v; }),(w.bait||[]).map(function(x){ return x.v; })); if(a.length) return a.slice(0,2).join(', '); } }catch(e){}
  try{ var L=window.AlkyonLearn, ins=[]; if(L&&L.by) Object.keys(L.by).forEach(function(k){ ins=ins.concat((L.by[k]&&L.by[k].ins)||[]); }); else if(L&&L.ins) ins=L.ins; var x=ins.filter(function(i){ return i.w&&i.lift>1; }).sort(function(a,b){ return b.lift-a.lift; })[0]; if(x){ var b=[].concat(x.w.lure||[],x.w.tech||[],x.w.bait||[]); if(b.length) return b.slice(0,2).join(', '); } }catch(e){}
  return ''; }
function stats0(){
  var q='bite_stats?select=key,n,users,data,updated_at', p=sess()?C().rest(q):(C()&&C().pub?C().pub(q):Promise.reject());
  return p.then(function(r){ return r.ok?r.json():[]; }).then(function(a){ ST={}; a.forEach(function(x){ ST[x.key]=x; }); stAt=Date.now(); return ST; }).catch(function(){ return ST||{}; }); }
var MIN=20;
function bars(title,lab,vals,fmt){ var mx=Math.max.apply(null,vals.map(function(v){ return v||0; }))||1;
  return h('div',{class:'bsg'},h('b',{class:'bsgt',text:title}),h('div',{class:'bsrow'},vals.map(function(v,i){ return h('div',{class:'bsc'},h('i',{style:'height:'+Math.max(3,Math.round((v||0)/mx*56))+'px'+((v||0)===mx&&v?';background:var(--accent)':'')}),h('small',{text:lab[i]})); }))); }
var FL={
  sun:[T('Ώρα της μέρας','Time of day'),[T('νύχτα','night'),T('αυγή','dawn'),T('πρωί','morning'),T('μεσημ.','midday'),T('απόγ.','p.m.'),T('σούρουπο','dusk')]],
  pt:[T('Πίεση (3 ώρες)','Pressure (3 h)'),[T('πέφτει','falling'),T('σταθερή','steady'),T('ανεβαίνει','rising')]],
  sol:[T('Σεληνιακές περίοδοι','Solunar periods'),[T('κύρια','major'),T('δευτερεύουσα','minor'),T('εκτός','none')]],
  wind:[T('Άνεμος (kn)','Wind (kn)'),['0–4','5–9','10–14','15+']],
  moon:[T('Φάση σελήνης','Moon phase'),['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘']],
  tide:[T('Στάθμη θάλασσας','Sea level'),[T('ανεβαίνει','rising'),T('κατεβαίνει','falling'),T('στάσιμη','slack')]],
  wave:[T('Κύμα (m)','Waves (m)'),['<0,3','0,3–0,6','0,6–1','>1']],
  pl:[T('Πίεση (hPa)','Pressure (hPa)'),['<1010','1010–15','1015–20','>1020']],
  cloud:[T('Νέφωση','Cloud'),[T('καθαρός','clear'),T('λίγα','some'),T('συννεφιά','overcast')]],
  rain:[T('Βροχή','Rain'),[T('όχι','no'),T('ναι','yes')]],
  cur:[T('Ρεύμα (km/h)','Current (km/h)'),['<0,4','0,4–1','>1']],
  sstd:[T('Νερό (3 μέρες)','Water (3 days)'),[T('κρυώνει','cooling'),T('σταθερό','steady'),T('ζεσταίνει','warming')]],
  wv48:[T('Θάλασσα 2 προηγ. μέρες (θολούρα)','Sea, previous 2 days (murk)'),[T('ήρεμη','calm'),T('μέτρια','moderate'),T('φουρτούνα','rough')]],
  dark:[T('Σκοτάδι (σελήνη × σύννεφα)','Darkness (moon × cloud)'),[T('μέρα','day'),T('πολύ σκοτεινά','very dark'),T('μισοσκόταδο','dim'),T('φεγγαρόφωτο','moonlit')]],
  aft:[T('Ώρες μετά τη δύση','Hours after sunset'),[T('μέρα','day'),'0–1 h','1–3 h','3–6 h',T('αργά','late'),T('πριν την αυγή','pre-dawn')]],
  season:[T('Εποχή','Season'),[T('χειμώνας','winter'),T('άνοιξη','spring'),T('καλοκαίρι','summer'),T('φθινόπωρο','autumn')]],
  sstb:[T('Θερμοκρασία νερού','Water temperature'),['<16°','16–19°','19–22°','22–25°','>25°']],
  thc:[T('Θερμοκλινές (βάθος που αρχίζει)','Thermocline (depth where it starts)'),[T('ανακατεμένο νερό','mixed water'),'<20 m','20–50 m','>50 m']],
  chl:[T('Χλωροφύλλη νερού (δορυφόρος)','Water chlorophyll (satellite)'),['<0,04','0,04–0,07','0,07–0,12','>0,12 mg/m³']]};
var MAIN=['sun','pt','sol','wind'];
function mainF(g){ return g==='ceph'?['dark','aft','moon','wv48']:g==='spear'?['sun','wv48','wave','cur']:g==='lake'?['sun','pt','wind','cloud']:MAIN; }
/* 1.14.24: είδος ψαρέματος → ομάδα στατιστικών: θάλασσα με καλάμι (σκάφος/ακτή), ψαροντούφεκο, λίμνη/φράγμα */
function grp(){ var p=B.prof?B.prof():'boat'; return p==='spear'?'spear':p==='lake'?'lake':'sea'; }
function gkey(g,rest){ return g==='sea'?(rest||'all'):'g:'+g+(rest?'|'+rest:''); }
var GLAB={ceph:T('Κεφαλόποδα (καλαμάρι, θράψαλο, σουπιά…)','Cephalopods (squid, flying squid, cuttlefish…)'),sea:T('Θάλασσα με καλάμι','Sea, rod'),spear:T('Ψαροντούφεκο','Spearfishing'),lake:T('Λίμνη / φράγμα','Lake / reservoir')};
B.learnLabel=function(f,b){ var L=FL[f]; return L?L[0].replace(/ \(.*\)$/,'')+': '+L[1][b]:''; };
/* 1.14.23: τα ευρήματα πάνε στον δείκτη (forecast.js learnAdj) μέσω window.AlkyonLearn· κρατιούνται και τοπικά για να ισχύουν από την αρχή */
try{ var LR=ls.get('alkyon-learn',null); if(LR&&LR.ins) window.AlkyonLearn=LR; }catch(e){}
function setLearn(S){ try{ var by={}, any=false, spm={}; Object.keys(S).forEach(function(k){ var m=/(^|\|)sp:(.+)$/.exec(k), st=S[k]; if(m&&st&&st.n>=10&&st.data&&!st.data.learnOff&&st.data.ins&&st.data.ins.length){ spm[m[2]]={ins:st.data.ins,n:st.n}; any=true; } });
  ['sea','spear','lake','ceph'].forEach(function(g){ var rk=cellKey(), rkg=rk?gkey(g,rk):null, st=(rkg&&S[rkg]&&S[rkg].n>=MIN)?S[rkg]:S[gkey(g)]; if(st&&st.n>=MIN&&st.data&&!st.data.learnOff&&st.data.ins&&st.data.ins.length){ by[g]={ins:st.data.ins,n:st.n}; any=true; } });
  var L=any?{by:by,sp:spm,t:Date.now()}:null; window.AlkyonLearn=L; ls.set('alkyon-learn',L); }catch(e){} } /* 1.14.24: ανά είδος ψαρέματος· το forecast.js διαλέγει με το προφίλ */
function spLabel(sp){ var kb=(window.SPKB||[]).filter(function(k){ return String(k.l||'').toLowerCase()===sp; })[0]; return kb?(B.EN?(kb.en||kb.n):kb.n):sp.charAt(0).toUpperCase()+sp.slice(1); }
function fx(v,d){ return B.num?B.num(v,d):String(v); }
var MY=null, myAt=0;
function mine(){ if(MY&&Date.now()-myAt<6*3600e3) return Promise.resolve(MY); var se=sess(); if(!se) return Promise.resolve(null);
  return C().rest('user_bite_stats?select=n,data,updated_at&user_id=eq.'+encodeURIComponent(se.uid)).then(function(r){ return r.ok?r.json():[]; }).then(function(a){ MY=a[0]||null; myAt=Date.now(); return MY; }).catch(function(){ return null; }); }
function cellKey(){ var p=B.lastPos&&B.lastPos(); if(!p) return null; return 'r:'+(Math.floor(p.lat/2)*2)+'_'+(Math.floor(p.lon/2)*2); }
/* 21/11/2026 (φάση 1β): οι ίδιες τεχνικές παθητικών εργαλείων με το PASSIVE του server (safety-job.mjs). Πριν έλειπαν «Ζεμπίλι / παγίδα» και «Trap / pot». */
var PASSIVE_RE=/^(δίχτυ|παραγάδι|ζεμπίλι \/ παγίδα|κλουβί|net|longline|trap \/ pot|trap|pot)$/i;
var INS_OK=false;
function insList(ins){ var ul=h('ul',{class:'bsins'}); (ins||[]).forEach(function(x){ var L=FL[x.f]; if(!L) return; var up=x.lift>=1;
    var src=x.src==='fit'?(x.n+T(' ώρες εξόδων (μοντέλο από τα στοιχεία)',' trip hours (model fitted from the data)')):x.src==='blend'?(Math.round(x.n)+T(' τσιμπήματα του είδους + ευρήματα της ομάδας του',' bites of the species + findings of its group')):x.src==='both'?T('ψάρια και ώρες εξόδων','catches and trip hours'):x.src==='trip'?(x.h?x.h+T(' ώρες εξόδων',' trip hours'):T('ώρες εξόδων','trip hours')):Math.round(x.n)+T(' τσιμπήματα, σε σύγκριση με τις ώρες της ίδιας μέρας',' bites vs the hours of the same day');
    var li=h('li',{class:(up?'up':'down')+(x.src==='both'?' strong':'')},h('b',{text:(up?'▲ ':'▼ ')+L[0]+': '+L[1][x.b]}),h('span',{text:' · ×'+fx(x.lift,1)+(up?T(' πιο συχνά ψάρια',' more fish'):T(' (λιγότερα)',' (fewer)'))}),h('small',{class:'bssrc',text:(x.src==='both'?'✓✓ ':'')+T('από ','from ')+src}));
    if(x.w){ var wk=[].concat(x.w.lure||[],(x.w.tech||[]).filter(function(t){ return !PASSIVE_RE.test(String(t).trim()); }),x.w.bait||[],x.w.dep||[]);   /* 1.14.44: δίχτυ και παραγάδι δεν είναι τεχνική καλαμιού· 21/11/2026: και το ζεμπίλι (PASSIVE_RE) */ if(wk.length) li.append(h('small',{class:'bswk',text:T('Δούλεψε: ','Worked: ')+wk.join(' · ')})); }
    ul.append(li); }); return ul; }
function card(sp0){ var box=h('section',{class:'card bscard'},h('h3',{text:T('Πότε τσιμπάνε','When they bite')})), who=h('div',{class:'seg bswho'}), chips=h('div',{class:'chips bschips'}), body=h('div',null,h('p',{class:'sub',text:T('Φόρτωση…','Loading…')}));
  box.append(who,chips,body);
  var cur=sp0||'all', mode='all';
  Promise.all([stats(),mine()]).then(function(r){ var S=r[0]||{}, M=r[1];
    function seg(){ who.replaceChildren(); [['all',T('Όλοι','Everyone')],['crew',T('Παρέα','Crew')],['me',T('Για σένα','For you')]].forEach(function(x){ who.append(h('button',{type:'button','aria-pressed':String(mode===x[0]),text:x[1],onclick:function(){ mode=x[0]; seg(); draw(); }})); }); }
    function draw(){ body.replaceChildren(); chips.replaceChildren();
      if(mode==='crew'){ var cr=M&&M.data&&M.data.crew; if(!cr){ body.append(h('p',{class:'sub',text:T('«Η παρέα μου»: εσύ και οι φίλοι που μοιράζονται τα ψάρια τους μαζί σου (και συμμετέχουν). Θα φανεί όταν υπάρχουν τουλάχιστον 20 ψάρια από 2+ άτομα.','«My crew»: you and the friends who share their catches with you (and take part). Shows once there are at least 20 catches from 2+ people.')})); return; }
        render(cr.data,cr.n,cr.users,false); return; }
      if(mode==='me'){ if(!M||!M.data){ body.append(h('p',{class:'sub',text:on()?T('Θα φανεί όταν έχεις τουλάχιστον 10 ψάρια με θέση (ενημερώνεται κάθε βράδυ).','Shows once you have at least 10 catches with a position (updated every night).'):v2()?T('Τα προσωπικά ευρήματα βγαίνουν από τα στοιχεία που στέλνεις.','Personal findings come from the data you share.'):T('Τα προσωπικά ευρήματα βγαίνουν από τα στοιχεία που στέλνεις ανώνυμα.','Personal findings come from the data you share anonymously.')}));
          if(!on()) body.append(h('button',{class:'linkbtn',type:'button',text:T('Ενεργοποίηση ›','Turn on ›'),onclick:sheet})); return; }
        var g2=grp(), md=(M.data.by&&M.data.by[g2])?M.data.by[g2]:(!M.data.by||M.data.grp===g2||(!M.data.grp&&g2==='sea')?{n:M.n,data:M.data}:null);
        if(!md){ body.append(h('p',{class:'sub',text:T('Δεν έχεις ακόμα 10 ψάρια σε «','You do not have 10 catches yet in «')+GLAB[g2]+T('».','».')})); return; }
        render(md.data,md.n,0,true); return; }
      var g=grp(), base=gkey(g), spp=gkey(g,'sp:'), rk0=cellKey(), rk=rk0?gkey(g,rk0):null, useR=rk&&S[rk]&&S[rk].n>=MIN&&cur==='all';
      var sps=Object.keys(S).filter(function(k){ return k.indexOf(spp)===0&&S[k].n>=MIN; }).sort(function(a,b){ return S[b].n-S[a].n; }).slice(0,8);
      var szs=[['big',T('Μεγάλα','Big fish')],['small',T('Μικρά (γόπα, μαρίδα…)','Small (bogue, picarel…)')]].filter(function(x){ var k=gkey(g,x[0]); return S[k]&&S[k].n>=MIN; }).map(function(x){ return [gkey(g,x[0]),x[1]]; });
      /* 1.14.26: κεφαλόποδα: χωριστή ομάδα, με τα δικά τους είδη */ if(g!=='lake'&&S['g:ceph']&&S['g:ceph'].n>=MIN){ szs.push(['g:ceph','🦑 '+T('Κεφαλόποδα','Cephalopods')]); Object.keys(S).filter(function(k){ return k.indexOf('g:ceph|sp:')===0&&S[k].n>=MIN; }).forEach(function(k){ sps.push(k); }); }
      if(sps.length||szs.length){ [['all',T('Όλα','All')]].concat(szs,sps.map(function(k){ return [k,spLabel(k.indexOf('g:ceph|sp:')===0?k.slice(10):k.slice(spp.length))]; })).forEach(function(x){ chips.append(h('button',{type:'button',class:'chip sm'+(x[0]===cur?' on':''),text:x[1],onclick:function(){ cur=x[0]; draw(); }})); }); }
      var st=useR?S[rk]:(cur!=='all'&&S[cur])||S[base];
      if(!st||st.n<MIN){ body.append(h('p',{class:'sub',text:T('Μαζεύονται ακόμα στοιχεία','Still collecting data')+(st&&st.n?' · '+st.n+T(' ψάρια μέχρι τώρα',' fish so far'):'')+T('. Θα φανεί όταν υπάρχουν τουλάχιστον ','. It will show once there are at least ')+MIN+T(' ψάρια.',' fish.')}));
        if(!on()) body.append(h('button',{class:'linkbtn',type:'button',text:T('Βοήθησε με τα δικά σου ψάρια ›','Help with your own catches ›'),onclick:sheet})); return; }
      render(st.data||{},st.n,st.users,false,useR); }
    function trendBox(){ var p=B.lastPos&&B.lastPos(); if(!p) return null; var tk='trend:'+Math.floor(p.lat)+'_'+Math.floor(p.lon), tr=S[tk]; if(!tr||!tr.data||(tr.data.day&&Date.now()-Date.parse(tr.data.day)>3*864e5)) return null; var wk=tr.data.works; if(!(tr.data.items&&tr.data.items.length)&&!wk) return null;
      var ul=h('ul',{class:'bstr'}); (tr.data.items||[]).slice(0,5).forEach(function(x){ ul.append(h('li',{class:x.up?'up':''},h('b',{text:(x.g==='ceph'?'🦑 ':'🐟 ')+spLabel(x.sp||x.nm||'')}),h('span',{text:' · '+x.n7+T(' τσιμπήματα την εβδομάδα',' bites this week')+(x.fresh?T(' · νέο',' · new'):x.up?' · ▲ ×'+fx(x.ratio,1):'')}))); });
      /* 1.14.29: «Τι δουλεύει τώρα»: τεχνική, δόλωμα, τεχνητό της εβδομάδας (μόνο ό,τι έγραψαν 2+ ψαράδες) */
      var wl=null; if(wk){ var row=function(lab,a){ return a&&a.length?h('li',null,h('b',{text:lab+': '}),h('span',{text:a.map(function(x){ return x.v; }).join(' · ')})):null; };
        wl=h('ul',{class:'bstr bswork'},row(T('Τεχνική','Technique'),wk.tech),row(T('Δόλωμα','Bait'),wk.bait),row(T('Τεχνητό','Lure'),wk.lure)); }
      return h('div',{class:'bstrend'},(tr.data.items&&tr.data.items.length)?h('b',{class:'bsgt',text:T('Τι πιάνεται τώρα κοντά σου','What is biting near you now')}):null,(tr.data.items&&tr.data.items.length)?ul:null,wl?h('b',{class:'bsgt',text:T('Τι δουλεύει τώρα','What is working now')}):null,wl,h('small',{class:'sub',text:T('Τελευταίες 7 μέρες, από ','Last 7 days, from ')+tr.users+T('+ ψαράδες','+ anglers')})); }
    function render(d,n,users,me,reg){ if(!me){ var tb=trendBox(); if(tb) body.append(tb); }
      body.append(h('p',{class:'sub',text:n+(n===1?T(' ψάρι',' fish'):T(' ψάρια',' fish'))+(users>=3?T(' από ',' from ')+users+T(' ψαράδες',' anglers'):'')+' · '+GLAB[d.grp||grp()]+(d.size==='small'?T(' · μικρά',' · small fish'):d.size==='big'?T(' · μεγάλα',' · big fish'):'')+(reg?T(' · στην περιοχή σου',' · in your area'):'')+(d.tgt?T(' · έξοδοι με αυτόν τον στόχο',' · trips targeting it'):'')}));
      /* m-log-stats (Dinos 25/12 08:45): τα «×2,4 πιο συχνά» κρύβονται ώσπου να διορθωθεί ο υπολογισμός στον server· το insList μένει έτοιμο. Ο Δείκτης δεν αλλάζει */
      if(d.ins&&d.ins.length) body.append(INS_OK?insList(d.ins):h('p',{class:'sub bsoff',text:T('Τα ευρήματα ξαναβγαίνουν μετά από διόρθωση του υπολογισμού.','Findings will return once the calculation is corrected.')})); else body.append(h('p',{class:'sub',text:T('Κανένα δυνατό εύρημα ακόμα.','No strong findings yet.')}));
      if(d.fitted) body.append(h('p',{class:'bsbt',text:'⚖ '+T('Ο δείκτης ξαναζυγίστηκε από τα στοιχεία (','The score was re-weighted from the data (')+(d.trips||0)+T(' έξοδοι).',' trips).')}));
      else if(d.fitMin&&!me) body.append(h('small',{class:'sub bsfit',text:'⚖ '+T('Ο δείκτης θα ξαναζυγιστεί ολόκληρος από τα στοιχεία όταν υπάρξουν ','The whole score will be re-weighted from the data once there are ')+d.fitMin+T(' έξοδοι (τώρα ',' trips (now ')+(d.trips||0)+').'}));
      var ac=accBox(d.acc,me); if(ac) body.append(ac);
      var gd0=(S[gkey(d.grp||grp())]||{}).data; if(gd0&&gd0.mon===d.mon) gd0=(S.all||{}).data; var se=seasonBox(d.mon,gd0,cur); if(se&&!me) body.append(se);
      /* 1.14.86 (P1.2): οι αριθμοί του ελέγχου βγαίνουν από τις ΕΓΚΥΡΕΣ εξόδους (d.btv, κανόνας AlkyonScore.session)· αν δεν φτάνουν, το λέει αντί να δείξει αριθμό.
         Το αν η μάθηση είναι ενεργή (d.bt.on) κρίνεται ακόμα όπως πριν, ώστε να μην αλλάξει κανένας βαθμός. Χωρίς d.ses (παλιά στοιχεία server) όλα όπως ήταν. */
      if(d.bt){ var bv=d.ses?d.btv:d.bt, okN=d.ses?((d.ses.live||0)+(d.ses.nofish||0)+(d.ses.manual||0)):0;
        if(!d.bt.on) body.append(h('p',{class:'bsbt off',text:T('Η μάθηση δεν βελτίωσε ακόμα τον δείκτη (έλεγχος σε ','Learning has not improved the score yet (checked on ')+d.bt.n+T(' εξόδους), γι\'αυτό δεν εφαρμόζεται.',' trips), so it is not applied.')}));
        else if(bv) body.append(h('p',{class:'bsbt',text:'✓ '+T('Έλεγχος σε ','Checked on ')+bv.n+T(' εξόδους: ο δείκτης με τη μάθηση ξεχώρισε σωστά τις εξόδους με ψάρια στο ',' trips: with learning the score picked the trips with fish correctly ')+Math.round(bv.adj*100)+'%'+T(' (χωρίς μάθηση: ',' of the time (without: ')+Math.round(bv.base*100)+'%).'}));
        else body.append(h('small',{class:'sub bsfit',text:T('Ο έλεγχος της μάθησης χρειάζεται τουλάχιστον 8 εξόδους που καταγράφηκαν ανεξάρτητα από το αν είχαν ψάρια (τώρα ','The check of the learning needs at least 8 trips recorded regardless of whether they had fish (now ')+okN+').'})); }
      if(d.f){ mainF(d.grp||grp()).forEach(function(k){ var g=factor(k,d.f[k]); if(g) body.append(g); });
        var MF=mainF(d.grp||grp()), rest=Object.keys(FL).filter(function(k){ return MF.indexOf(k)<0&&d.f[k]; }); if(rest.length){ var det=h('details',{class:'bsmore'},h('summary',{text:T('Όλες οι συνθήκες','All conditions')})); rest.forEach(function(k){ var g=factor(k,d.f[k]); if(g) det.append(g); }); body.append(det); } }
      body.append(h('small',{class:'sub',text:me?T('Μόνο από τα δικά σου ψάρια. Τα βλέπεις μόνο εσύ.','Only from your own catches. Only you can see them.'):T('Ανώνυμα, από όσους συμμετέχουν. Καιρός κάθε ώρας από το ιστορικό του Open-Meteo· κάθε ψάρι συγκρίνεται με τις ώρες της ίδιας μέρας, και οι έξοδοι μετρούν και τις ώρες χωρίς ψάρι.'+(INS_OK?' ✓✓ = συμφωνούν και οι δύο μέθοδοι.':''),'Anonymous, from those who take part. Hourly weather from Open-Meteo history; each catch is compared with the hours of the same day, and trips also count hours with no fish.'+(INS_OK?' ✓✓ = both methods agree.':''))})); }
    seg(); draw();
    /* 1.14.29: περισσότεροι ψαράδες = πιο σωστά στατιστικά */
    box.append(h('div',{class:'bsinv'},h('small',{class:'sub',text:T('Όσο περισσότεροι συμμετέχουν, τόσο πιο σωστή γίνεται η πρόγνωση για όλους.','The more people take part, the better the forecast gets for everyone.')}),
      /* m-log-stats: το «Κάλεσε φίλους» μένει στο Προφίλ */ on()?null:h('button',{class:'btn sm pri',type:'button',text:T('Συμμετέχω','Take part'),onclick:sheet}))); });
  return box; }
/* 1.14.29: «Πόσο έπεσε μέσα η πρόγνωση»: ψάρια ανά ώρα ανά ζώνη βαθμού τσιμπήματος (με τον καιρό που έγινε) */
function accBox(a,me){ if(!a||!a.n||a.trips<5) return null; var lab=['<'+a.b[0],a.b[0]+'–'+(a.b[1]-1),a.b[1]+'–'+(a.b[2]-1),a.b[2]+'+'], ul=h('ul',{class:'bstr bsacc'}), ok=[];
  a.n.forEach(function(n,i){ if(!n) return; ok.push(i); ul.append(h('li',null,h('b',{text:T('Δείκτης ','Score ')+lab[i]+': '}),h('span',{text:(a.r[i]!=null?fx(a.r[i],2)+T(' ψάρια/ώρα',' fish/hour')+' · ':'')+a.hit[i]+'%'+T(' έξοδοι με ψάρι',' trips with fish')+' ('+n+')'}))); });
  if(!ok.length) return null; var lo=ok[0], hi=ok[ok.length-1], ratio=(ok.length>1&&a.r[lo]>0&&a.r[hi]!=null)?a.r[hi]/a.r[lo]:null;
  return h('div',{class:'bstrend bsaccb'},h('b',{class:'bsgt',text:T('Πόσο έπεσε μέσα η πρόγνωση','How right the forecast was')}),ul,h('small',{class:'sub',text:(ratio?(ratio>=1.2?T('Στις ώρες με ψηλό δείκτη πιάστηκαν ×','In high-score hours there were ×')+fx(ratio,1)+T(' περισσότερα ψάρια. ',' more fish. '):T('Ακόμα δεν φαίνεται διαφορά ανάμεσα σε ψηλό και χαμηλό δείκτη. ','No difference yet between high and low scores. ')):'')+(me?T('Από τις δικές σου εξόδους ','From your own trips ')+a.trips+'.':a.trips+T(' έξοδοι, με τον καιρό που έγινε.',' trips, with the weather that happened.'))})); }
/* 1.14.29: ημερολόγιο εποχής από τα στοιχεία: πόσο συχνό είναι το είδος κάθε μήνα (σε σχέση με όλα τα ψάρια του μήνα) */
var MON=B.EN?['J','F','M','A','M','J','J','A','S','O','N','D']:['Ι','Φ','Μ','Α','Μ','Ι','Ι','Α','Σ','Ο','Ν','Δ'];
function seasonBox(m,gd,cur){ if(!m||cur==='all') return null; var all=gd&&gd.mon, tot=m.reduce(function(a,b){ return a+b; },0); if(tot<5) return null;
  var share=m.map(function(v,i){ return all&&all[i]>0?v/all[i]:v/tot; }), mx=Math.max.apply(null,share)||1, now=new Date().getMonth(), months=m.filter(function(v){ return v>0; }).length;
  var row=h('div',{class:'bsmon'}); share.forEach(function(v,i){ row.append(h('div',{class:'bsm'+(i===now?' now':''),title:Math.round(m[i])+''},h('i',{style:'height:'+Math.max(2,Math.round(v/mx*36))+'px'+(m[i]?'':';opacity:.25')}),h('span',{text:MON[i]}))); });
  return h('div',{class:'bstrend'},h('b',{class:'bsgt',text:T('Εποχή από τα στοιχεία','Season from the data')}),row,h('small',{class:'sub',text:(months<4?T('Λίγοι μήνες με στοιχεία ακόμα· ','Only a few months of data so far; '):'')+T('ύψος = πόσο συχνό είναι το είδος εκείνο τον μήνα σε σχέση με όλα τα ψάρια.','height = how common the species is that month compared with all catches.')})); }
function factor(k,o){ var L=FL[k]; if(!L||!o) return null; var useR=!!(o.r&&o.r.filter(function(x){ return x!=null; }).length>=2), useC=!useR&&!!(o.cc&&o.cc.filter(function(x){ return x!=null; }).length>=2);
  var vals=useR?o.r.map(function(x){ return x||0; }):useC?o.cc.map(function(x){ return x||0; }):o.c;
  return bars(L[0]+(useR?T(' · ψάρια ανά ώρα',' · fish per hour'):useC?T(' · ×συχνότητα ψαριών',' · ×fish rate'):T(' · ψάρια',' · fish')),L[1],vals); }
B.biteStatsCard=card;

/* 1.14.25: «Ψάρεψες σήμερα; Τίποτα;»: αν ήσουν κοντά σε σημείο σου (≤ 1 km) και δεν έγραψες ψάρι ή έξοδο εκείνη τη μέρα,
   το βράδυ (μετά τις 18:00) ή το επόμενο πρωί ρωτά μία φορά. */
var NK='alkyon-nearspot';
function dstr(t){ var d=new Date(t); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function nearSpot(){ var p=B.lastPos&&B.lastPos(); if(!p) return; /* 1.14.26: και για νυχτερινό ψάρεμα (καλαμάρι) */
  var pts=(ls.get('alkyon-places',[])||[]).map(function(x){ return [+x.lat,+x.lon]; }); try{ B.store.raw('bites').slice(-300).forEach(function(b){ if(!b.deleted&&isFinite(+b.lat)&&b.lat) pts.push([+b.lat,+b.lon]); }); }catch(e){}
  var R=Math.PI/180, near=pts.some(function(q){ if(!isFinite(q[0])) return false; var dx=(q[1]-p.lon)*Math.cos(p.lat*R)*111.32, dy=(q[0]-p.lat)*110.57; return dx*dx+dy*dy<1; });
  if(!near) return; var n=ls.get(NK,null)||{}, td=dstr(Date.now()); if(n.d!==td) n={d:td,t0:Date.now(),lat:p.lat,lon:p.lon}; n.t1=Date.now(); ls.set(NK,n); }
function askNothing(){ var n=ls.get(NK,null); if(!n||n.asked||!n.d) return; var td=dstr(Date.now()), hr=new Date().getHours(); if(!(n.d<td||hr>=18)) return;
  if(document.querySelector('.sheet.on,.sppage,.camov')||document.hidden) return;
  var any=false; try{ any=B.store.raw('bites').some(function(b){ return !b.deleted&&b.date===n.d; })||B.store.raw('trips').some(function(t){ return !t.deleted&&t.date===n.d; }); }catch(e){}
  n.asked=1; ls.set(NK,n); if(any||(B.trip&&B.trip.active&&B.trip.active())) return;
  var sh=B.sheet({title:T('Ψάρεψες ','Did you fish ')+(n.d===td?T('σήμερα;','today?'):T('χθες;','yesterday?')),body:h('div',{class:'bform'},
    h('p',{class:'sub',text:T('Ήσουν κοντά σε σημείο σου. Αν ψάρεψες χωρίς να πιάσεις, γράψ\'το με ένα πάτημα: οι ώρες χωρίς τσίμπημα βοηθούν πολύ τα στατιστικά.','You were near one of your spots. If you fished and caught nothing, log it in one tap: hours with no bites help the stats a lot.')}),
    h('button',{class:'btn pri full',type:'button',text:T('Ψάρεψα, τίποτα','Fished, caught nothing'),onclick:function(){ sh.close(); setTimeout(function(){ B.nothingTrip&&B.nothingTrip({date:n.d,t0:n.t0,t1:Math.max(n.t1,n.t0+3600e3),lat:n.lat,lon:n.lon}); },200); }}),
    h('button',{class:'btn full',type:'button',text:T('Έπιασα, θα το γράψω','I caught, I will log it'),onclick:function(){ sh.close(); setTimeout(function(){ B.biteForm&&B.biteForm(); },200); }}),
    h('button',{class:'btn full',type:'button',text:T('Δεν ψάρεψα','I did not fish'),onclick:function(){ sh.close(); }}))}); }
B.contrib.tryNow=tryNow; B.contrib.nearSpot=nearSpot; B.contrib.askNothing=askNothing;
setTimeout(function(){ if(v2()) start2(); else if(on()) sync(); else ask(); stats(); nearSpot(); askNothing(); },8000);
/* 1.14.29: ρωτά και αμέσως μετά από καταχώρηση ψαριού (όχι μόνο στην εκκίνηση) */
try{ B.on('store',function(e){ var k=e&&e.detail!=null?e.detail:e; if(k==='alkyon-bites'&&!v2()&&!on()) setTimeout(ask,2500);
  if(k==='alkyon-sess'&&v2()){ MY=null; setTimeout(start2,4000); } }); }catch(e){}   /* άλλος λογαριασμός: η δική του απάντηση, και όχι το «Για σένα» του προηγούμενου */
/* m-contrib-consent: στο τέλος της εξόδου, αφού κλείσουν οι ερωτήσεις και η σύνοψη (δύο έλεγχοι στη σειρά χωρίς ανοιχτό φύλλο)· αλλιώς στο επόμενο άνοιγμα */
try{ B.on('tripend',function(){ if(!v2()) return; var n=0, ok=0, iv=setInterval(function(){ if(++n>150){ clearInterval(iv); return; } ok=free2()?ok+1:0; if(ok<2) return; clearInterval(iv); ask2(); },2000); }); }catch(e){}
/* η ουρά του «Όχι» φεύγει μόλις γυρίσει το ίντερνετ */
window.addEventListener&&window.addEventListener('online',function(){ var u=v2()&&uid(); if(u&&q2(u)) flush2(u); });
setInterval(nearSpot,10*60000);
document.addEventListener('visibilitychange',function(){ if(!document.hidden){ nearSpot(); setTimeout(askNothing,3000); if(v2()){ var u=uid(); if(u&&q2(u)) flush2(u); setTimeout(ask2,5000); } } });
B.on&&B.on('store',function(k){ if(k==='alkyon-fprof') return; clearTimeout(sync._t); sync._t=setTimeout(sync,4000); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&on()) sync(); });
})();
