/* Alkyon 4 · κατέβασμα χάρτη και πρόγνωσης πριν την έξοδο (v31z550).
   Όταν πατάς «Θα βγω» για μια μέρα, και ξανά όταν ανοίγεις την εφαρμογή την προηγούμενη ή την ίδια μέρα, κατεβαίνουν:
   - ο δορυφορικός χάρτης με τα ναυτικά σήματα γύρω από το σημείο (πιο αναλυτικά κοντά, πιο αραιά μακριά, ~3–6 MB)
   - η πρόγνωση 7 ημερών (καιρός και θάλασσα) για το σημείο
   ώστε να δουλεύουν χωρίς σήμα στη θάλασσα. Με WiFi ή δεδομένα κινητής (4G/5G), εκτός αν διαλέξεις «Μόνο WiFi» ή «Όχι».
   Το ίδιο κάνει και ο service worker όταν έρθει η βραδινή ειδοποίηση του πλάνου, ακόμα και με κλειστή εφαρμογή (sw.js). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, K='alkyon-v4-pf', SK='alkyon-v4-pfst', busy=false;
var ZR=[[9,35],[10,25],[11,15],[12,10],[13,6],[14,3.5],[15,2]];   /* ζουμ → ακτίνα σε km */
function mode(){ var m=ls.get(K,'all'); return m==='wifi'||m==='off'?m:'all'; }
function st(){ return ls.get(SK,{})||{}; }
function tx(lon,z){ return Math.floor((lon+180)/360*Math.pow(2,z)); }
function ty(lat,z){ var r=Math.PI/180, s=Math.sin(Math.max(-85,Math.min(85,lat))*r); return Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*Math.pow(2,z)); }
function urls(lat,lon){ var tp=B.tileTpl||{sat:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',sea:'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'}, out=[];
  ZR.forEach(function(q){ var z=q[0], dLat=q[1]/111, dLon=q[1]/(111*Math.cos(lat*Math.PI/180)), x0=tx(lon-dLon,z), x1=tx(lon+dLon,z), y0=ty(lat+dLat,z), y1=ty(lat-dLat,z);
    for(var x=x0;x<=x1;x++) for(var y=y0;y<=y1;y++){ var f=function(t){ return t.replace('{z}',z).replace('{x}',x).replace('{y}',y); }; out.push(f(tp.sat)); if(z>=11) out.push(f(tp.sea)); } });
  return out; }
/* δίκτυο: «wifi» μόνο αν ο browser λέει ότι είναι WiFi/ethernet· αν δεν το ξέρει (π.χ. iPhone), το επιτρέπει */
function netOk(){ if(navigator.onLine===false) return false; var m=mode(); if(m==='off') return false; var c=navigator.connection; if(c&&c.saveData&&m!=='all') return false;
  if(m==='wifi'&&c&&c.type&&!/wifi|ethernet|wimax/.test(c.type)) return false; return true; }
function lims(){ try{ return JSON.stringify(PF.lims()); }catch(e){ return ''; } }
function today(){ var d=new Date(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function tomorrow(){ var d=new Date(Date.now()+864e5); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
/* m-prefetch-true (review Dot 30/12 04:46): «αποθηκεύτηκε» μόνο ό,τι επιβεβαιώθηκε. Μετράμε ένα πλακίδιο αφού το cache.put πετύχει, και στο τέλος η κρίση βγαίνει από το κοινό assess (offline.js).
   o.map / o.fcs: 'full' | 'partial' | 'none' | 'unknown' · o.full = και τα δύο · o.fc = πρόγνωση πλήρης · o.space = η αποθήκη αρνήθηκε εγγραφές.
   Ό,τι λείπει ξαναδοκιμάζεται (10′, 30′, 2 ώρες, 8 ώρες), όχι μετά από 8 ώρες όπως το πλήρες. */
var RETRY=[10,30,120,480], cur=null, curKey='', rt=0;
function wait(s){ return (s.full?480:RETRY[Math.min((s.tries||1)-1,3)])*60e3; }
/* εφαρμογή ανοιχτή και συνδεδεμένη χωρίς άλλο γεγονός: η επόμενη προσπάθεια έχει δικό της χρονόμετρο (ένα κάθε φορά) */
function arm(o){ clearTimeout(rt); rt=0; if(o&&!o.full) rt=setTimeout(function(){ rt=0; auto(); },wait(o)+1000); }
/* κάτι που δεν απαντά ποτέ δεν κρατά κλειδωμένη τη λήψη */
function limit(p,ms,v){ return new Promise(function(res,rej){ var t=setTimeout(function(){ v===undefined?rej(new Error('timeout')):res(v); },ms); p.then(function(x){ clearTimeout(t); res(x); },function(e){ clearTimeout(t); rej(e); }); }); }
/* τα μηνύματα λήψης δεν σκεπάζουν ποτέ άλλο μήνυμα (π.χ. «η επιστροφή δεν έφτασε στον server»): περιμένουν να φύγει, ως 1′ (το B.toastSoft περιμένει μόνο μηνύματα με κουμπί και μετά τα σκεπάζει), και βγαίνουν μόνο αν ισχύει ακόμη το ok() */
function say(t,ms,act,ok,n){ if(ok&&!ok()) return; if(document.querySelector('.mobok')) return; /* αμέσως μετά το MOB: κανένα μήνυμα λήψης */ if(document.querySelector('.toast.on')){ if((n||0)<30) setTimeout(function(){ say(t,ms,act,ok,(n||0)+1); },2000); return; } B.toast(t,ms,act); }
/* m-map-offwx: χάρτης και πρόγνωση πρώτα, ΜΕΤΑ (χωρίς να κρατά κλειδωμένη τη λήψη) ο καιρός του Χάρτη → o.wx */
function run(pl,force,net){ var x={}, p=run0(pl,force,net,x); if(!x.own) return p; var q=p.then(function(o){ if(!o) return o; return wxDo(pl,x.f,force,net).then(function(w){ if(w) o.wx=w; return o; },function(){ return o; }); }); if(cur===p) cur=q; return q; }
function run0(pl,force,net,X){
  if(!pl||pl.lat==null) return Promise.resolve(null); var key=pl.date+'|'+(+pl.lat).toFixed(3)+','+(+pl.lon).toFixed(3);
  if(busy) return force&&cur&&curKey===key?cur:Promise.resolve(null); if(!force&&!netOk()) return Promise.resolve(null);
  var s=st(), same=s.key===key, age=Date.now()-(s.at||0); if(!force&&same&&s.full!==undefined&&age>=0&&age<(net&&!s.full&&!s.space?60e3:wait(s))) return Promise.resolve(null);
  if(!('caches' in window)) return Promise.resolve(null);
  busy=true; curKey=key; var list=urls(+pl.lat,+pl.lon), ok=0, fail=0, i=0, deny=0, slow=0;
  /* η ίδια κρίση με τον Έλεγχο συστήματος και τον Έλεγχο πριν βγεις· ημερομηνία που πέρασε (έναρξη μετά τα μεσάνυχτα) → σήμερα. pf = υποψήφια πρόγνωση αντί για την αποθηκευμένη */
  function judge(pf,again){ var td=today(), q0=Object.assign({},pl,{lat:+pl.lat,lon:+pl.lon,date:pl.date<td?td:pl.date}), q={lat:q0.lat,lon:q0.lon,name:q0.name||'',plan:q0}; /* η ημέρα διαβάζεται σε ΚΑΘΕ κρίση: η λήψη μπορεί να περάσει τα μεσάνυχτα, ακόμη και μέσα στην ίδια την κρίση (τότε κρίνουμε ξανά, μία φορά) */
    return limit(Promise.resolve().then(function(){ return B.offline.assess(q,!!(B.prof&&B.prof()==='lake'),pf); }),20000).then(function(A){ return again||today()===td?A:judge(pf,true); }); }
  var tiles=limit(caches.open('alkyon-tiles'),20000).then(function(cache){
    function worker(){ if(i>=list.length) return Promise.resolve(); if(deny>=4||slow>=4){ fail+=list.length-i; i=list.length; return Promise.resolve(); } /* γεμάτη αποθήκη: δεν κατεβάζουμε MB που δεν θα μείνουν· δίκτυο που παγώνει: όχι 20′ αναμονή */ var u=list[i++];
      /* το όριο καλύπτει ΚΑΙ το κατέβασμα του σώματος και την εγγραφή· μετράμε από το αποτέλεσμα, άρα κάτι που τελειώνει αργότερα δεν μετρά δύο φορές */
      return limit(cache.match(u).then(function(hit){ return hit?1:fetch(u,{mode:'cors',credentials:'omit'}).then(function(r){ if(!r.ok) return 0; return cache.put(u,r).then(function(){ return 1; },function(){ return -1; }); }); }),30000,-2).catch(function(){ return 0; }).then(function(v){ if(v>0) ok++; else { fail++; if(v===-1) deny++; else if(v===-2) slow++; } }).then(worker); }
    return Promise.all([worker(),worker(),worker(),worker()]); }).catch(function(){ fail=list.length-ok; });
  /* η πρόγνωση περνά από τον service worker και μένει στην αποθήκη alkyon-offdata (ίδια διεύθυνση = διαθέσιμη χωρίς σήμα). Απάντηση από αποθήκη (x-alk-cached) δεν είναι νέα λήψη: δεν παίρνει τωρινή ώρα */
  var tq=Date.now(); X.own=1; X.w=wxWho(); var live=function(u,o){ return fetch(u,o).then(function(r){ if(r.headers&&r.headers.get&&r.headers.get('x-alk-cached')) throw new Error('cached'); return r; }); }, fcDeny=false;
  var fc=limit(Promise.resolve().then(function(){ return window.PF&&PF.getForecast?PF.getForecast(+pl.lat,+pl.lon,live,{days:7}):Promise.reject(new Error('pf')); }),45000).then(function(f){ X.f=[f,ftAt(pl,tq),X.w]; /* m-map-offwx */
    /* η νέα κρίνεται ΠΡΙΝ γραφτεί: με κενά, ενώ η αποθηκευμένη είναι πλήρης και ισχύει, δεν γράφεται ποτέ (ούτε για λίγο, αν κλείσει η εφαρμογή στη μέση) */
    var nw={key:key,lat:+pl.lat,lon:+pl.lon,t:Date.now(),sp:ls.get('alkyon-advsp','')||'',lm:lims(),fc:f}, put=function(){ fcDeny=ls.set('alkyon-v4-planfc',nw)===false; return !fcDeny; };
    return judge(nw).then(function(A){ return !A.fc?put():judge().then(function(P){ return !P.fc?false:put(); }); },function(){ return ls.get('alkyon-v4-planfc',null)?false:put(); }); }).catch(function(){ return false; });
  /* depth 1.14.266: και τα πακέτα βάθους της περιοχής (±35 km) */
  var dp=limit(Promise.resolve().then(function(){ return B.depthBest&&B.depthBest.offline?B.depthBest.offline({s:+pl.lat-35/111,n:+pl.lat+35/111,w:+pl.lon-35/(111*Math.cos(pl.lat*Math.PI/180)),e:+pl.lon+35/(111*Math.cos(pl.lat*Math.PI/180))}):0; }),120000,0).catch(function(){ return 0; });
  /* m-wave-keep: και τα στοιχεία του κύματος ακτής του σημείου */
  var wk=limit(Promise.resolve().then(function(){ return B.waveKeep&&!(B.prof&&B.prof()==='lake')?B.waveKeep(+pl.lat,+pl.lon):'none'; }),45000,'fail').catch(function(){ return 'fail'; });
  cur=Promise.all([tiles,fc,dp,wk]).then(function(r){
    var o={key:key,date:pl.date,name:pl.name||'',at:Date.now(),tiles:ok,fail:fail,depth:r[2]||0,space:deny>0||fcDeny,tries:same&&!s.full?(s.tries||0)+1:1,full:false,fc:false,map:'unknown',fcs:'unknown',wv:r[3]}; ls.set(SK,o);
    if(ok){ var rec=ls.get('alkyon-offl',[])||[]; rec=rec.filter(function(x){ return x.plan!==key; }); var dLat=35/111, dLon=35/(111*Math.cos(pl.lat*Math.PI/180));
      rec.push({t:Date.now(),n:ok,lay:'sat',plan:key,name:pl.name||'',s:+pl.lat-dLat,w:+pl.lon-dLon,nn:+pl.lat+dLat,e:+pl.lon+dLon}); ls.set('alkyon-offl',rec.slice(-20)); }
    return judge().then(function(A){
      o.map=!A.map?'full':A.map.k==='err'?'unknown':ok?'partial':'none'; o.fcs=!A.fc?'full':A.fc.k==='err'?'unknown':r[1]?'partial':'none'; },function(){}).then(function(){
      o.fc=o.fcs==='full'; o.full=o.map==='full'&&o.fc&&o.wv!=='fail'; ls.set(SK,o); return o; }); }).then(function(o){ busy=false; cur=null; arm(o); return o; },function(){ busy=false; cur=null; return null; });
  return cur; }
/* ---------- m-map-offwx Ε8 (Dinos 30/12 18:19): ο καιρός του ΧΑΡΤΗ για το κοντινότερο σχέδιο (σήμερα ή αύριο) → θέση «plan» της αποθήκης (wxstore.js) ----------
   Δική του κατάσταση (WK), χωριστά από χάρτη και πρόγνωση: το o.full μένει όπως ήταν. Ό,τι λείπει ξαναδοκιμάζεται σε 5′, ως 6 φορές· πλήρες ανανεώνεται μετά από 8 ώρες,
   και στο πρώτο άνοιγμα της μέρας του σχεδίου αν είναι πάνω από 1 ώρας. Σέβεται «Μόνο WiFi / Όχι» και την εξοικονόμηση δεδομένων. */
var WK='alkyon-v4-pfwx', wxP=null, wxPk='', wxT=0;
function wst(){ return ls.get(WK,null)||{}; }
function ftAt(pl,t0){ try{ return window.AlkyonWx&&AlkyonWx.ftOf?AlkyonWx.ftOf(+pl.lat,+pl.lon,t0)||0:0; }catch(e){ return 0; } } /* 0 = άγνωστη ώρα → οι ριπές δεν γράφονται ως νέες */
function wxKey(p){ return p.date+'|'+(+p.lat).toFixed(3)+','+(+p.lon).toFixed(3); }
function wxEnd(p){ var a=String(p.date).split('-'), d=new Date(+a[0],a[1]-1,+a[2]+1).getTime(), e=wxDep(p); return Math.max(d,e?e+wxDur(p):0); } /* τέλος της μέρας ή του σχεδίου, όποιο είναι αργότερα (20:00–04:00) */
/* λογαριασμός και γενιά αποθήκης μαζί: αλλάζουν με Αποσύνδεση ή νέα σύνδεση */
function wxWho(){ try{ return B.wxStore?wxUid()+'|'+(B.wxStore.gen?B.wxStore.gen():0):''; }catch(e){ return ''; } }
function wxUid(){ try{ return B.wxStore.who?B.wxStore.who():''; }catch(e){ return ''; } }
function wxNeed(s,k,p){ var n=Date.now(), td=today(); if(s.key!==k||s.u!==wxUid()||!(s.at<=n)) return true; if(s.k==='full') return n-s.at>=5*60e3&& (n-(s.dt||s.at)>8*3600e3||(p.date===td&&s.day!==td&&n-(s.dt||s.at)>3600e3)); return s.tries<6?n-s.at>=5*60e3:n-s.at>=8*3600e3; }
/* το κοντινότερο σχέδιο σήμερα ή αύριο που δεν έχει τελειώσει (04:00–08:00 στις 20:00 → το αυριανό) */
function wxDue(){ var td=today(), tm=tomorrow(), n=Date.now(); return (B.plans?B.plans.list():[]).filter(function(p){ if(p.date!==td&&p.date!==tm) return false; var e=wxDep(p); return !(e&&e+wxDur(p)<n); })[0]||null; }
/* το σχέδιο γράφει την αναχώρηση σε ms (plan.js) */
function wxDur(p){ return (+p.dur>0?+p.dur:4)*3600e3; }
function wxDep(p){ if(typeof p.dep==='number') return p.dep>0?p.dep:0; var m=/^(\d{1,2}):(\d{2})/.exec(p.dep||''), a=String(p.date).split('-'); return m?new Date(+a[0],a[1]-1,+a[2],+m[1],+m[2]).getTime():0; }
function wxDo(pl,f,force,net,re){ var S=B.wxStore, d=S&&wxDue(), k=d&&wxKey(d); if(!S) return Promise.resolve(null);
  if(!d||wxKey(pl)!==k) return Promise.resolve(B.plans&&B.plans.list().some(function(p){ return wxKey(p)===wxKey(pl); })&&(!d||pl.date>d.date)?{k:'later',miss:[]}:null); /* η θέση ανήκει πάντα στο κοντινότερο σχέδιο */
  if(wxP) return wxPk!==k?Promise.resolve({k:'now',miss:[]}):force?wxP:Promise.resolve(null); var c=navigator.connection, s=wst(); try{ if(s.key&&s.key!==k&&B.trip&&B.trip.active&&B.trip.active()) return Promise.resolve({k:'later',miss:[]}); }catch(e){} /* σε έξοδο ο καιρός της δεν αντικαθίσταται από άλλο σχέδιο */ if(!force&&(!netOk()||(c&&c.saveData))) return Promise.resolve(netOk()?{k:'save',miss:[]}:null);
  if(!force&&!wxNeed(s,k,d)&&!(net&&s.k!=='full'&&Date.now()-s.at>60e3)){ if(re||s.k!=='full'||Date.now()-s.at<5*60e3) return Promise.resolve(null); return S.check(k,s.end).then(function(r){ if(r.k==='full'||r.k==='err') return null; ls.set(WK,{}); return wxDo(pl,f,false,net,1); },function(){ return null; }); } /* «πλήρες» μόνο όσο το λέει και η βάση: μπορεί να άδειασε (Αποσύνδεση, άλλος λογαριασμός, το σύστημα) */
  var t0=Date.now(), me=wxWho(), u0=wxUid(), g0=S.gen?S.gen():0; if(f&&f[2]!==me) return Promise.resolve(null); /* αποσύνδεση ή άλλος λογαριασμός όσο κατέβαινε η πρόγνωση: ούτε αυτή ούτε το σχέδιο είναι δικά του */ var pf=f?Promise.resolve(f):window.PF&&PF.getForecast?limit(Promise.resolve().then(function(){ return PF.getForecast(+d.lat,+d.lon,undefined,{days:7}); }),45000).then(function(x){ return [x,ftAt(d,t0)]; },function(){ return null; }):Promise.resolve(null);
  wxPk=k; wxP=pf.then(function(a){ return limit(S.plan(d,k,{fc:a&&a[0],ft:a&&a[1],lake:!!(B.prof&&B.prof()==='lake'),end:wxEnd(d),uid:u0,gen:g0}),90000,null); }).then(function(r){ return r||S.check(k,wxEnd(d)); },function(){ return {k:'none',miss:['wind','wave','gust','code'],at:0}; }).then(function(r){ wxP=null; if(wxWho()!==me) return null; var gone=!same0(k);
    ls.set(WK,{key:k,u:wxUid(),at:Date.now(),dt:r.at,day:today(),k:r.k,miss:r.miss,end:wxEnd(d),tries:r.k==='full'?0:s.key===k&&s.k!=='full'&&s.tries<6?(s.tries||0)+1:1}); clearTimeout(wxT); if(gone){ wxTidy(); wxT=setTimeout(function(){ auto(); },1000); return null; } /* ακυρώθηκε ή άλλαξε όσο κατέβαινε: αμέσως το νέο */ if(r.k!=='full'&&wst().tries<6) wxT=setTimeout(function(){ auto(); },5*60e3+1000); return r; });
  return wxP; }
function same0(k){ var d=wxDue(); return !!d&&wxKey(d)===k; }
/* ελευθερώνει τη θέση: αμέσως με αλλαγή ή ακύρωση· αλλιώς αφού περάσει το τέλος. Ποτέ σε ενεργή έξοδο ή χωρίς σήμα (στη θάλασσα ο μόνος καιρός που υπάρχει) */
function wxTidy(){ var S=B.wxStore, s=wst(), k=s.key; if(!S||!k||!B.plans||navigator.onLine===false) return; try{ if(B.trip&&B.trip.active&&B.trip.active()) return; }catch(e){} /* και με ακύρωση ή αλλαγή: ελευθερώνεται στο επόμενο άνοιγμα με σήμα, έξω από έξοδο */ var past=k.slice(0,10)<today(); if(past){ if(Date.now()<(s.end||0)) return; }
  else if(B.plans.list().some(function(p){ return wxKey(p)===k; })) return; S.free(k); ls.set(WK,{}); }
/* μαζί με τον καιρό του Χάρτη. Το μήνυμα κόβεται πάνω από ~90 χαρακτήρες (.toast.long): αυτό που ΛΕΙΠΕΙ γράφεται πρώτο, το όνομα του σημείου μένει έξω όταν δεν χωρά */
function msg(o,name){ var w=o&&o.wx; if(!w) return msg0(o,name); var ok=T('Χάρτης και πρόγνωση: εντάξει. ','Map and forecast: OK. '), N={wind:T('άνεμος','wind'),wave:T('κύμα','waves'),gust:T('ριπές','gusts'),code:T('καταιγίδες','storms')};
  if(w.k==='full'){ if(!o.full) return msg0(o,name); var f=function(n){ return T('Χάρτης, πρόγνωση και καιρός αποθηκεύτηκαν','Map, forecast and weather saved')+n+T('. Άνοιξέ το με σήμα λίγο πριν φύγεις.','. Open it with signal just before you leave.'); }, t=f(name?T(' για ',' for ')+name:''); return t.length>90?f(''):t; }
  if(w.k==='later') return o.full?ok+T('Καιρός του Χάρτη όχι ακόμη: άνοιξέ το με σήμα πριν φύγεις.','Map weather not yet: open it with signal before you leave.'):T('Ο καιρός του Χάρτη δεν κατέβηκε ακόμη. ','Map weather not downloaded yet. ')+msg0(o,name);
  if(w.k==='now') return (o.full?ok:'')+T('Ο καιρός του Χάρτη κατεβαίνει τώρα.','The Map weather is downloading now.')+(o.full?'':' '+msg0(o,name));
  var m=w.k==='save'?T('Ο καιρός του Χάρτη δεν κατέβηκε (εξοικονόμηση δεδομένων).','Map weather not downloaded (data saver).'):w.k==='err'?T('Ο καιρός του Χάρτη δεν επαληθεύτηκε.','Map weather could not be verified.'):w.miss.length>2?T('Ο καιρός του Χάρτη δεν αποθηκεύτηκε.','Map weather was not saved.'):T('Λείπει καιρός του Χάρτη: ','Map weather missing: ')+w.miss.map(function(x){ return N[x]; }).join(', ')+'.';
  return m+' '+(o.full?ok.trim():msg0(o,name)); }
function msg0(o,name){ var nm=name?T(' για ',' for ')+name:''; if(!o) return T('Δεν κατέβηκαν. Δοκίμασε ξανά με σύνδεση.','Not downloaded. Try again when online.');
  if(o.full) return T('Χάρτης και πρόγνωση αποθηκεύτηκαν','Map and forecast saved')+nm+T(' για χρήση χωρίς σήμα.',' for use without signal.');
  if(o.map==='full'&&o.fcs==='full'&&o.wv==='fail') return T('Χάρτης και πρόγνωση αποθηκεύτηκαν','Map and forecast saved')+nm+T(', όχι όμως το κύμα κοντά στην ακτή. Δοκίμασε ξανά με σύνδεση.',', but not the waves near the shore. Try again when online.');
  if(o.map==='unknown'||o.fcs==='unknown') return T('Δεν μπορέσαμε να επαληθεύσουμε τι αποθηκεύτηκε','We could not verify what was saved')+nm+T('. Δες τον Έλεγχο συστήματος.','. See System check.');
  var M={full:T('Ο χάρτης αποθηκεύτηκε','The map was saved'),partial:T('Ο χάρτης αποθηκεύτηκε μισός','The map was only partly saved'),none:T('Ο χάρτης δεν αποθηκεύτηκε','The map was not saved')}, F={full:T('η πρόγνωση αποθηκεύτηκε','the forecast was saved'),partial:T('η πρόγνωση έχει κενά','the forecast has gaps'),none:T('η πρόγνωση δεν αποθηκεύτηκε','the forecast was not saved')};
  return M[o.map]+nm+', '+F[o.fcs]+'. '+(o.space?T('Ίσως δεν υπάρχει χώρος στο κινητό.','The phone may be out of space.'):T('Δοκίμασε ξανά με σύνδεση.','Try again when online.')); }
function due(){ var td=today(), tm=tomorrow(); return (B.plans?B.plans.list():[]).filter(function(p){ return p.date===td||p.date===tm; })[0]||null; }
function auto(net){ if(document.hidden) return; try{ if(B.trip&&B.trip.active&&B.trip.active()) return; }catch(e){} wxTidy(); var pl=due(), wp=B.wxStore&&wxDue(); if(wp&&(!pl||wxKey(wp)!==wxKey(pl))) wxDo(wp,null,false,net===true); /* το σημερινό τελείωσε: ο καιρός του Χάρτη για το αυριανό */ if(pl) run(pl,false,net===true).then(function(o){ if(!o&&!busy) return wxDo(pl,null,false,net===true); /* χάρτης και πρόγνωση είναι έτοιμα: μόνο ο καιρός του Χάρτη, σιωπηλά */ if(o&&(o.full||o.tries===1)) say(msg(o,o.name||T('την έξοδό σου','your trip'))); }); } /* αποτυχία: το λέει μία φορά, οι επόμενες προσπάθειες σιωπηλά */
/* όταν πατάς «Θα βγω»: αμέσως */
function hook(){ if(!B.plans||B.plans._pf) return; var set0=B.plans.set; B.plans.set=function(date,p){ var r=set0.apply(this,arguments); try{ wxTidy(); }catch(e){} if(p){ var pl={date:date,lat:p.lat,lon:p.lon,name:p.name,dep:p.dep,dur:p.dur}; setTimeout(function(){ run(pl,false).then(function(o){ if(o) say(msg(o)); }); },1500); } return r; }; B.plans._pf=1; }
B.prefetch={run:run,mode:mode,set:function(m){ ls.set(K,m); try{ if(B.pushSync) B.pushSync(); }catch(e){} },status:st,urls:urls,due:due,msg:msg,say:say};
/* επιλογή (στις Ειδοποιήσεις, κάρτα πλάνων, και στον Έλεγχο συστήματος) */
B.prefetchRow=function(){ var sel=h('select',{class:'select','aria-label':T('Κατέβασμα πριν την έξοδο','Download before the trip')});
  [['all',T('Με WiFi ή 4G/5G','On WiFi or 4G/5G')],['wifi',T('Μόνο με WiFi','WiFi only')],['off',T('Όχι','Off')]].forEach(function(o){ sel.append(h('option',{value:o[0],text:o[1]})); }); sel.value=mode();
  sel.addEventListener('change',function(){ B.prefetch.set(sel.value); });
  var s=st(); return h('label',{class:'fld pfrow'},h('span',{text:T('Χάρτης και πρόγνωση πριν την έξοδο','Map and forecast before the trip')}),sel,
    h('small',{class:'sub',text:T('Όταν πατάς «Θα βγω», κατεβαίνουν ο χάρτης (~3–6 MB), η πρόγνωση και ο καιρός του Χάρτη (ως 24 ώρες) για την περιοχή, για χρήση χωρίς σήμα.','When you tap “I’ll go out”, the area’s map (~3–6 MB), forecast and Map weather (up to 24 h) are downloaded for use without signal.')+(s.at?' '+T('Τελευταίο: ','Last: ')+(s.name||'')+' · '+new Date(s.at).toLocaleString(EN?'en-GB':'el-GR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+s.tiles+T(' πλακίδια',' tiles')+(s.full===false?T(' · δεν ολοκληρώθηκε',' · not complete'):''):'')})); };
setTimeout(function(){ hook(); auto(); },12000); setTimeout(hook,0);
document.addEventListener('visibilitychange',function(){ if(!document.hidden) setTimeout(function(){ auto(); },6000); });
window.addEventListener('online',function(){ setTimeout(function(){ auto(true); },5000); });
})();
