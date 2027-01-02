/* Alkyon 4 · κέλυφος: καρτέλες, πλοήγηση με #, κάτω μπάρα. Κάθε σελίδα δηλώνεται με AK.view(όνομα,{mount,unmount,resume}). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T;
var VIEWS={}, cur=null, main=null;
B.view=function(name,def){ VIEWS[name]=def; };
/* v31z550: φόρτωση κατά απαίτηση για σπάνια κομμάτια (γρηγορότερο άνοιγμα). Τα αρχεία είναι στο cache του service worker, οπότε δουλεύουν και χωρίς σήμα. */
var LZ={};
/* 1.5.2: τα αρχεία κατεβαίνουν όλα μαζί (παράλληλα) και εκτελούνται με τη σειρά τους (async=false). Πριν κατέβαινε το ένα μετά το άλλο:
   με αδύναμο σήμα κάθε αρχείο περίμενε το προηγούμενο. */
B.loadScripts=function(files){ return Promise.all(files.map(function(f){ if(LZ[f]) return LZ[f]; LZ[f]=new Promise(function(res,rej){ var s=document.createElement('script'); s.async=false; s.src=f; s.onload=function(){ res(); }; s.onerror=function(){ delete LZ[f]; s.remove(); rej(new Error('load '+f)); }; document.head.appendChild(s); }); return LZ[f]; })).then(function(){}); };
B.lazyView=function(name,title,files){ if(VIEWS[name]) return; var stub={title:title,mount:function(el){ el.append(h('div',{class:'card empty lzload'},h('p',{class:'sub',text:T('Φόρτωση…','Loading…')})));
    B.loadScripts(files).then(function(){ if(cur!==name||VIEWS[name]===stub) return; el.replaceChildren(); VIEWS[name].mount(el); document.title=(VIEWS[name].title||'Alkyon')+' · Alkyon'; })
    .catch(function(){ if(cur!==name) return; el.replaceChildren(h('div',{class:'card empty iserr'},h('p',{text:T('Δεν φορτώθηκε. Έλεγξε τη σύνδεση και ξαναδοκίμασε.','Could not load. Check your connection and try again.')}),h('button',{class:'btn',type:'button',text:T('Ξανά','Retry'),onclick:function(){ el.replaceChildren(); stub.mount(el); }}))); }); }};
  VIEWS[name]=stub; };
B.lazyView('guide',T('Οδηγός','Guide'),['guide-core.js','guide-view.js']); /* 1.14.131: οι νόμοι φορτώνονται από τα packs όταν ανοίξουν (guide-core.js lawsLoad) */
/* σύγκριση χρονιών: κάρτα που φορτώνει το years.js όταν φανεί */
if(!B.yearsCard) B.yearsCard=function(){ var box=h('div',{class:'lzyears'}); B.loadScripts(['years.js']).then(function(){ if(B.yearsCard&&!B.yearsCard._stub&&box.isConnected) box.replaceWith(B.yearsCard()); }).catch(function(){}); return box; }; B.yearsCard._stub=1;
/* εισαγωγή από plotter/ρολόι: φορτώνει το import-view.js όταν το ζητήσεις */
if(!B.importSheet) B.importSheet=function(){ var a=arguments; B.loadScripts(['import-view.js']).then(function(){ if(!B.importSheet._stub) B.importSheet.apply(null,a); }).catch(function(){ B.toast(T('Δεν φορτώθηκε. Έλεγξε τη σύνδεση.','Could not load. Check your connection.')); }); }; B.importSheet._stub=1;

var TABS=[['forecast',T('Πρόγνωση','Forecast'),'forecast'],['map',T('Χάρτης','Map'),'map'],null,['log',T('Ημερολόγιο','Logbook'),'log'],['profile',T('Προφίλ','Profile'),'user']];
function nav(){
  var bar=h('div'); TABS.forEach(function(t){
    if(!t){ /* v31z525: το κεντρικό κουμπί ξεκινά έξοδο (με το εικονίδιο του τύπου σου)· κατά την έξοδο γίνεται «+» για νέο ψάρι.
               Παρατεταμένο πάτημα: νέο ψάρι χωρίς έξοδο ή καταγραφή με φωνή. */
      var lp=null, lpDone=false, fab=h('button',{class:'fab',type:'button',onclick:function(ev){ if(lpDone){ lpDone=false; ev.preventDefault(); return; }
        if(onTrip()){ if(B.tripSheet) B.tripSheet(); } else if(B.tripStart){ if((location.hash||'')!=='#map') location.hash='#map'; setTimeout(function(){ B.tripStart(); },location.hash==='#map'?0:350); } }});
      function onTrip(){ return !!(B.trip&&B.trip.active&&B.trip.active()); }
      /* 1.7.6: σε έξοδο το κεντρικό κουμπί γίνεται πράσινο «σε έξοδο» με τον χρόνο που μένει (κόκκινο αν πέρασε η ώρα)· πάτημα: η έξοδος (τέλος, +30′, SOS, νέο ψάρι). Η πράσινη μπάρα έφυγε. */
      function left(){ try{ var s=B.trip.state(); if(!s||!s.due||(s.fromWatch&&s.noAlert)) return ['',false]; /* m-watch-return α: έξοδος από το ρολόι δεν έχει ώρα επιστροφής */ var ms=s.due-Date.now(), lt=ms<0, m=Math.round(Math.abs(ms)/60000), hh=Math.floor(m/60); return [(lt?'+':'')+(hh?hh+':'+B.pad(m%60):m+'′'),lt]; }catch(e){ return ['',false]; } }
      function paint(){ var tr=onTrip(), L=tr?left():null; fab.classList.toggle('fabtrip',true); fab.classList.toggle('fabon',tr); fab.classList.toggle('late',!!(L&&L[1])); fab.classList.toggle('neu',!!(tr&&B.tripCard&&B.tripCard.fab(!!(L&&L[1]))==='neutral')); /* m-trip-wxcard Ε: γκρι σε προειδοποίηση, MOB ή άγνωστο */
        fab.innerHTML=(B.profIcon?B.profIcon(B.prof()):B.iconSvg('plus'))+(tr&&L[0]&&(L[1]||!(B.tripCard&&B.tripCard.want()&&B.tripCard.mob()))?'<i class="fabt">'+L[0]+'</i>':'');
        fab.setAttribute('aria-label',tr?(L[1]?T('Πέρασε η ώρα επιστροφής. Πάτα για την έξοδο.','Past return time. Tap for the trip.'):!L[0]?T('Σε έξοδο, χωρίς ώρα επιστροφής. Πάτα για την έξοδο· κράτα πατημένο για φωνή.','On a trip, no return time. Tap for the trip; long-press for voice.'):T('Σε έξοδο, μένουν ','On a trip, left ')+L[0]+T('. Πάτα για την έξοδο· κράτα πατημένο για φωνή.','. Tap for the trip; long-press for voice.')):T('Έναρξη εξόδου. Κράτα πατημένο για νέο ψάρι ή φωνή.','Start a trip. Long-press for a new catch or voice.')); }
      B.fabPaint=paint; paint(); setInterval(function(){ if(onTrip()) paint(); },30000); B.on('trip',function(){ setTimeout(paint,50); }); B.on('store',function(k){ if(k==='alkyon-fprof') paint(); }); window.addEventListener('focus',paint);
      function menu(){ var body=h('div',{class:'fabmenu'},
          h('button',{type:'button',class:'li',onclick:function(){ B.closeSheet(); if(B.biteForm) B.biteForm(); }},h('span',{class:'ic',html:B.iconSvg('plus')}),h('span',{class:'tx'},h('b',{text:T('Νέο ψάρι','New catch')}),h('small',{text:T('Καταγραφή χωρίς έξοδο (ή για παλιό ψάρι)','Log without a trip (or a past catch)')}))),
          B.voice&&B.voice.ok?h('button',{type:'button',class:'li',onclick:function(){ B.closeSheet(); B.voice.log(); }},h('span',{class:'ic',html:B.voice.MIC}),h('span',{class:'tx'},h('b',{text:T('Πες το','Say it')}),h('small',{text:T('«λαβράκι δύο κιλά»','“sea bass two kilos”')}))):null,
          !onTrip()&&B.tripStart?h('button',{type:'button',class:'li',onclick:function(){ B.closeSheet(); fab.click(); }},h('span',{class:'ic',html:B.profIcon?B.profIcon(B.prof()):''}),h('span',{class:'tx'},h('b',{text:T('Έναρξη εξόδου','Start a trip')}))):null);
        B.sheet({title:T('Γρήγορες ενέργειες','Quick actions'),body:body}); }
      fab.addEventListener('pointerdown',function(){ lpDone=false; clearTimeout(lp); lp=setTimeout(function(){ lpDone=true; try{ navigator.vibrate&&navigator.vibrate(30); }catch(e){} if(onTrip()&&B.voice&&B.voice.ok) B.voice.log(); else menu(); },550); });
      ['pointerup','pointerleave','pointercancel'].forEach(function(n){ fab.addEventListener(n,function(){ clearTimeout(lp); }); });
      fab.addEventListener('contextmenu',function(ev){ ev.preventDefault(); });
      bar.append(fab); return; }
    var a=h('a',{href:'#'+t[0],data:{v:t[0]}}); a.innerHTML=B.iconSvg?B.iconSvg(t[2]):''; a.append(h('span',{text:t[1]})); bar.append(a); });
  var nv=h('nav',{class:'nav','aria-label':T('Κύρια πλοήγηση','Main navigation')},bar); try{ navSlide(nv,bar); }catch(e){} return nv;
}
/* 1.14.71–72: στον Χάρτη η κάτω μπάρα μαζεύεται προς τα αριστερά, για να μένει όλο το ύψος στον χάρτη και στον καιρό.
   1.14.73: μαζεύεται προς τα δεξιά και το βελάκι είναι στη δεξιά άκρη, στο ύψος της μπάρας (πάτημα ή σύρσιμο προς τα αριστερά: επιστρέφει).
   Χωρίς κανένα κουμπί εξόδου όσο είναι μαζεμένη (ο χρόνος της εξόδου φαίνεται στο πάνω πλαίσιο)· για τέλος εξόδου ανοίγεις τη μπάρα.
   Μαζεύεται με σύρσιμο προς τα δεξιά, και μόνη της όσο είναι ανοιχτό στρώμα καιρού με μπάρα χρόνου (αν την ανοίξεις με το βελάκι, μένει ανοιχτή μέχρι να κλείσει το στρώμα ή να φύγεις από τον Χάρτη)·
   όταν κλείσει το στρώμα ή φύγεις από τον Χάρτη, επιστρέφει. */
function navSlide(nv,bar){
  var fab=bar.querySelector('.fab'), x0=0, y0=0, dx=0, drag=false, moved=false, pid=null, had=false, auto=false, mapAt=0;
  var tab=h('button',{type:'button',class:'navtab','aria-label':T('Εμφάνιση μπάρας πλοήγησης','Show the navigation bar'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',onclick:function(){ set(false); }});
  nv.append(tab);
  function onMap(){ return document.body.classList.contains('mapon'); }
  function slid(){ return document.body.classList.contains('navslid'); }
  function set(on,byAuto){ on=!!on&&onMap(); bar.style.transform=''; bar.style.transition=''; if(on===slid()) return; document.body.classList.toggle('navslid',on); auto=!!(on&&byAuto);
    if(on&&!B.ls.get('alkyon-v4-navslid-tip',0)){ B.ls.set('alkyon-v4-navslid-tip',1); B.toast(T('Η μπάρα μαζεύτηκε. Πάτα το βελάκι κάτω δεξιά για να επιστρέψει.','The bar is tucked away. Tap the arrow at the bottom right to bring it back.'),5000); }
    try{ window.dispatchEvent(new Event('resize')); }catch(e){} }
  B.navSlide=set;
  bar.addEventListener('pointerdown',function(e){ if(!onMap()||slid()) return; pid=e.pointerId; x0=e.clientX; y0=e.clientY; dx=0; drag=true; moved=false; });
  bar.addEventListener('pointermove',function(e){ if(!drag||e.pointerId!==pid) return; var ddx=e.clientX-x0, ddy=e.clientY-y0; if(!moved){ if(Math.abs(ddx)<12||Math.abs(ddx)<Math.abs(ddy)*1.4) return; moved=true; bar.style.transition='none'; try{ bar.setPointerCapture(pid); }catch(e2){} }
    dx=Math.max(0,ddx); bar.style.transform='translateX('+dx+'px)'; });
  function end(e){ if(!drag||(e&&e.pointerId!==pid)) return; drag=false; if(!moved){ return; } var go=dx>Math.min(90,bar.offsetWidth*0.22); if(go) set(true); else { bar.style.transform=''; bar.style.transition=''; } }
  bar.addEventListener('pointerup',end); bar.addEventListener('pointercancel',end);
  /* το σύρσιμο δεν πρέπει να ανοίξει σελίδα ή έξοδο */
  bar.addEventListener('click',function(e){ if(moved){ moved=false; e.preventDefault(); e.stopPropagation(); } },true);
  /* βελάκι: και με σύρσιμο προς τα αριστερά */
  var tx=0; tab.addEventListener('pointerdown',function(e){ tx=e.clientX; }); tab.addEventListener('pointermove',function(e){ if(tx&&tx-e.clientX>24){ tx=0; set(false); } }); tab.addEventListener('pointerup',function(){ tx=0; });
  window.addEventListener('hashchange',function(){ if(!/^#map/.test(location.hash||'')) set(false); });
  /* στρώμα καιρού με μπάρα χρόνου (ραντάρ, βροχή, σύννεφα, δορυφόρος, άνεμος/κύμα): άνοιξε → μαζεύεται, έκλεισε → επιστρέφει */
  var dock=null, dockObs=null;
  function bars(){ var d=document.getElementById('ndMapDock'); if(d&&d!==dock){ dock=d; try{ dockObs=new MutationObserver(check); dockObs.observe(d,{attributes:true,attributeFilter:['hidden']}); }catch(e){} } var cl=document.body.classList; return !!((!cl.contains('mapclean')&&document.querySelector('.rainbar'))||(d&&!d.hidden&&!cl.contains('mapclean'))); /* m-timeline: στον καθαρό χάρτη ραντάρ/πρόγνωση/δορυφόρος είναι στην πάνω ταινία· το κάτω μενού δεν μαζεύεται ποτέ */ } /* m-topcard: στον καθαρό χάρτη ο άνεμος/κύμα είναι στην πάνω κάρτα· το κάτω μενού δεν μαζεύεται */
  function check(){ var m=onMap(); if(!m){ mapAt=0; had=false; if(slid()) set(false); return; } if(!mapAt) mapAt=Date.now();
    var now=bars(); if(now&&!had){ if(!slid()) set(true,true); } /* 1.14.75: και όταν μπαίνεις στον Χάρτη με στρώμα καιρού ήδη ανοιχτό */ else if(!now&&had){ if(auto&&slid()) set(false); auto=false; } had=now; }
  try{ new MutationObserver(check).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']}); }catch(e){}
  setInterval(check,1200); /* δίχτυ ασφαλείας, αν κάποια αλλαγή δεν πιαστεί */
}
var HS=[];
/* 1.13.7: αλλαγή γλώσσας χωρίς να γυρνάς στην αρχή: κρατά σελίδα και σημείο κύλισης */
B.relang=function(v){ try{ localStorage.setItem('alkyon-lang',v); sessionStorage.setItem('alkyon-relang',JSON.stringify({h:location.hash||'',y:window.scrollY||0,t:Date.now()})); }catch(e){} location.reload(); };
var RL=null; try{ RL=JSON.parse(sessionStorage.getItem('alkyon-relang')||'null'); sessionStorage.removeItem('alkyon-relang'); if(RL&&Date.now()-RL.t>30000) RL=null; }catch(e){ RL=null; }
var HOME='map';
/* resume-view (1.14.180, Dinos 7/12 07:26/07:33): όταν το Android κλείνει την εφαρμογή στο παρασκήνιο, το άνοιγμα ήταν πάντα στον Χάρτη.
   Τώρα κρατάμε την τελευταία σελίδα + κύλιση (alkyon-v4-last). Νέο ξεκίνημα χωρίς # : ≤ 30′ → η ίδια σελίδα στο ίδιο ύψος· > 30′ → Χάρτης
   χωρίς καιρό (B.freshStart, map-view.js)· με ενεργή έξοδο πάντα Χάρτης. Ειδοποιήσεις/σύνδεσμοι με # όπως πριν. Φύλλα δεν ξανανοίγουν. */
var LASTK='alkyon-v4-last', LASTMS=30*60*1000, lastY=0, lastT=0;
function onTripNow(){ try{ if(B.trip&&B.trip.active) return !!B.trip.active(); }catch(e){} var s=B.ls.get('alkyon-safe',null); return !!(s&&s.active); }
function lastSave(){ if(!cur) return; try{ B.ls.set(LASTK,{h:'#'+cur,y:Math.round(window.scrollY||0),t:Date.now()}); }catch(e){} }
(function(){ var last=null; try{ last=B.ls.get(LASTK,null); }catch(e){} B.lastOpen=last&&last.t?{t:last.t,h:last.h}:null; /* quick-1209: για το start-pick (ψυχρή επιστροφή < 3 ώρες χωρίς ερώτηση) */ var now=Date.now(), recent=!!(last&&last.t&&now-last.t>=0&&now-last.t<=LASTMS);
  B.freshStart=!!(last&&last.t)&&!recent;   /* μόνο όταν υπήρξε προηγούμενο άνοιγμα πριν από > 30′ (όχι στην πρώτη φορά / χωρίς ιστορικό) */
  if(recent&&!location.hash&&last.h&&/^#[a-z]+$/.test(last.h)&&last.h!=='#'+HOME&&!(function(){ try{ return !!(B.ls.get('alkyon-safe',null)||{}).active; }catch(e){ return false; } })()){
    B.resumeTo={h:last.h,y:last.y||0}; } })();
document.addEventListener('visibilitychange',function(){ if(document.hidden) lastSave(); });
window.addEventListener('pagehide',lastSave);
window.addEventListener('scroll',function(){ var n=Date.now(); if(n-lastT>1500){ lastT=n; lastSave(); } },{passive:true});
/* scroll-fix (1.14.189, Dinos 7/12 15:21 «μαγκώνει η οθόνη, δεν μπορούσα να κάνω scroll up»): η επαναφορά ύψους στο άνοιγμα (resume-view 1.14.180)
   και μετά από reload ξανάβαζε το ύψος στα 0,3/0,9/1,8″ ακόμα κι αν είχες ήδη αγγίξει/κυλήσει ή αλλάξει σελίδα → σε τραβούσε πίσω κάτω ή
   άλλαζε το ύψος άλλης σελίδας. Τώρα σταματά με το πρώτο άγγιγμα/τροχό/πλήκτρο ή όταν η σελίδα δεν είναι πια η ίδια. */
function yBack(y,nm){ if(!(y>0)) return; var stop=false, f=function(){ stop=true; };
  ['touchstart','wheel','keydown','pointerdown'].forEach(function(ev){ window.addEventListener(ev,f,{once:true,passive:true,capture:true}); });
  [300,900,1800].forEach(function(ms){ setTimeout(function(){ if(stop||cur!==nm) return; if(Math.abs((window.scrollY||0)-y)>40) try{ window.scrollTo(0,y); }catch(e){} },ms); }); }
function route(){
  if(B.resumeTo){ var rt=B.resumeTo; B.resumeTo=null; if(!location.hash&&!onTripNow()&&VIEWS[rt.h.slice(1)]){ try{ history.replaceState(history.state,'',location.pathname+location.search+rt.h); }catch(e){} yBack(rt.y,rt.h.slice(1)); } }
  if(RL){ var rl=RL; RL=null; if(!location.hash&&rl.h){ try{ history.replaceState(history.state,'',location.pathname+location.search+rl.h); }catch(e){} } yBack(rl.y,(location.hash||'').slice(1)); }
  /* 1.14.89: αρχική σελίδα ο Χάρτης (ήταν η Πρόγνωση): ό,τι ανοίγει χωρίς συγκεκριμένη σελίδα πάει στον Χάρτη */
  var name=(location.hash||'').slice(1)||HOME;
  /* συντομεύσεις: #new = νέο ψάρι, #trip = έναρξη εξόδου */
  if(name==='new'||name==='trip'){ var act=name; history.replaceState(null,'',location.pathname+(act==='new'?'#log':'#map')); name=act==='new'?'log':'map'; setTimeout(function(){ if(act==='new'&&B.biteForm) B.biteForm(); else if(B.tripStart) B.tripStart(); },500); }
  if(/^share=/.test(name)) name='map';
  if(/^forecast\//.test(name)) name='forecast'; /* m-fcd-analysis: #forecast/analysis?d=…&t=… = σελίδα μέσα στην Πρόγνωση */
  /* v31z537: σύνδεσμος πρόσκλησης φίλου (#addfriend=ΚΩΔΙΚΟΣ): κρατά τον κωδικό και ανοίγει τους Φίλους με τον κωδικό συμπληρωμένο */
  if(/^addfriend=/.test(name)){ var fcd=decodeURIComponent(name.slice(10)).replace(/[^A-Za-z0-9]/g,'').toUpperCase(); try{ if(fcd.length>=6) localStorage.setItem('alk-friend-code',JSON.stringify({c:fcd,t:Date.now()})); }catch(e){} history.replaceState(null,'',location.pathname+'#friends'); name='friends'; }
  if(!VIEWS[name]) name=VIEWS[HOME]?HOME:'forecast';
  try{ document.documentElement.setAttribute('data-view',name); }catch(e){}   /* 1.14.45: για το σβήσιμο πάνω από την κάτω μπάρα (όχι στον χάρτη) */
  [].forEach.call(document.querySelectorAll('.nav a[data-v]'),function(a){ if(a.dataset.v===name) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  if(cur===name) return;
  if(B.closeSheet) B.closeSheet();
  if(cur&&VIEWS[cur].unmount) VIEWS[cur].unmount();
  /* 1.8.32: όταν γυρίζεις πίσω (‹ ή κουμπί πίσω του κινητού) στη σελίδα που ήσουν, γυρίζεις στο ίδιο ύψος, όχι στην κορυφή */
  var ry=0; if(cur){ if(HS.length&&HS[HS.length-1].n===cur) HS[HS.length-1].y=window.scrollY; else HS.push({n:cur,y:window.scrollY}); }
  if(HS.length>=2&&HS[HS.length-2].n===name){ HS.pop(); ry=HS[HS.length-1].y||0; } else if(cur) HS.push({n:name,y:0}); else HS=[{n:name,y:0}];
  if(HS.length>12) HS=HS.slice(-12);
  cur=name; settle(false); main.replaceChildren(); window.scrollTo(0,0);
  VIEWS[name].mount(main); lastSave();
  if(ry>0){ var rok=false, uT=function(){ rok=true; }; window.addEventListener('touchstart',uT,{once:true,passive:true}); [0,80,250,600,1200].forEach(function(ms){ setTimeout(function(){ if(rok||cur!==name) return; if(document.documentElement.scrollHeight>=ry+window.innerHeight*0.5){ try{ window.scrollTo(0,ry); }catch(e){} if(Math.abs(window.scrollY-ry)<=4) rok=true; } },ms); }); }
  document.title=(VIEWS[name].title||'Alkyon')+' · Alkyon';
}
/* 1.12.13: τα ‹ στην κορυφή των σελίδων (Εξοπλισμός, Σκάφος, Φίλοι, Οδηγός…) γυρίζουν στη σελίδα που ήσουν, όπως το «πίσω» του κινητού.
   Πριν πρόσθεταν νέα σελίδα στο ιστορικό (href="#profile"), οπότε το «πίσω» του κινητού σε ξανάβαζε στη σελίδα που μόλις άφησες.
   Αν δεν υπάρχει προηγούμενη σελίδα μέσα στην εφαρμογή (άνοιξες απευθείας από σύνδεσμο), πάει στη «γονική» χωρίς νέα εγγραφή. */
B.goBack=function(fb,strict){ var nm=(fb||'').replace(/^#/,'')||'forecast', prev=HS.length>=2?HS[HS.length-2].n:null;
  if(prev&&history.length>1&&(!strict||prev===nm)){ history.back(); return; } var u=location.pathname+location.search+(fb||'#forecast'); try{ history.replaceState(history.state,'',u); }catch(e){ location.hash=fb||''; return; } route(); };
/* 1.12.13: πάτημα σε σύνδεσμο για τη σελίδα που ήδη είσαι (π.χ. «Πρόγνωση» όταν η διεύθυνση δεν έχει #) δεν γράφει νέα εγγραφή στο ιστορικό
   (αλλιώς το «πίσω» του κινητού χρειαζόταν ένα πάτημα παραπάνω που δεν έκανε τίποτα): απλώς πάει στην κορυφή. */
/* 1.12.15: ΟΛΟΙ οι σύνδεσμοι «#σελίδα» αλλάζουν μόνο το # της τωρινής διεύθυνσης. Από την 1.12.9 η διεύθυνση είναι alkyonfishing.com/ ενώ το <base> είναι /v4/,
   οπότε ένα <a href="#map"> πήγαινε στο /v4/#map: ολόκληρη νέα φόρτωση της εφαρμογής (αργό, και ξανάβγαινε το «Πού ψαρεύεις σήμερα;»). */
document.addEventListener('click',function(ev){ var a=ev.target&&ev.target.closest&&ev.target.closest('a[href^="#"]'); if(!a||ev.defaultPrevented||ev.button||ev.ctrlKey||ev.metaKey||ev.shiftKey||a.target||a.hasAttribute('download')) return;
  var href=a.getAttribute('href')||''; if(href==='#'){ ev.preventDefault(); return; }
  var nm=href.slice(1)||'forecast'; ev.preventDefault();
  if(VIEWS[nm]&&nm===cur&&(location.hash||'').slice(1)!==nm&&!/^#forecast\//.test(location.hash||'')){ try{ window.scrollTo({top:0,behavior:'smooth'}); }catch(e){} return; }
  if(location.hash!==href) location.hash=href; else if(VIEWS[nm]&&nm===cur){ try{ window.scrollTo({top:0,behavior:'smooth'}); }catch(e){} } });
document.addEventListener('click',function(ev){ var a=ev.target&&ev.target.closest&&ev.target.closest('.top a.iconbtn[href^="#"]'); if(!a||!/^(Πίσω|Back)/.test(a.getAttribute('aria-label')||'')) return;
  if(ev.button||ev.ctrlKey||ev.metaKey||ev.shiftKey) return; ev.preventDefault(); B.goBack(a.getAttribute('href')); },true);
/* 1.14.13: ειδοποίηση ενώ είσαι ήδη στη σελίδα (π.χ. χάρτης): ανανέωση χωρίς να χρειάζεται να πας αλλού και να γυρίσεις */
/* no-blink (1.14.176, Dinos 7/12 01:32 «η σελίδα κάνει blink όταν αλλάζεις μια ρύθμιση»): πολλές σελίδες ξαναχτίζονται όλες σε κάθε αλλαγή
   (π.χ. Ειδοποιήσεις: κάθε διακόπτης → draw() δύο φορές) και η κίνηση εισόδου (.page/.card/.hero, fade + 6 px) ξανάπαιζε = «αναβόσβημα».
   Τώρα η κίνηση παίζει ΜΟΝΟ την πρώτη φορά που ανοίγει μια σελίδα: 450 ms μετά την πρώτη .page, το main παίρνει την κλάση «settled»
   και ό,τι ξαναχτιστεί μέσα του εμφανίζεται αμέσως (refine.css). Ίδιο με το «quiet» που είχαν Πρόγνωση/Ημερολόγιο/Προφίλ, για όλες τις σελίδες. */
var stlT=0, stlMo=null;
function settle(on){ clearTimeout(stlT); stlT=0; if(!main) return; main.classList.toggle('settled',!!on);
  if(!on&&!stlMo&&window.MutationObserver){ stlMo=new MutationObserver(function(rs){ if(stlT||main.classList.contains('settled')) return;
    for(var i=0;i<rs.length;i++) for(var j=0;j<rs[i].addedNodes.length;j++){ var n=rs[i].addedNodes[j]; if(n.nodeType===1&&(n.classList.contains('page')||(n.querySelector&&n.querySelector('.page')))){ stlT=setTimeout(function(){ stlT=0; main.classList.add('settled'); },450); return; } } });
    stlMo.observe(main,{childList:true,subtree:true}); } }
B.settle=settle;
B.refreshView=function(){ if(cur&&VIEWS[cur]&&VIEWS[cur].resume) try{ VIEWS[cur].resume(); }catch(e){} };
var pushT=0; window.addEventListener('alkyon-push',function(){ clearTimeout(pushT); pushT=setTimeout(function(){ B.refreshView(); try{ B.sosNear&&B.sosNear.poll&&B.sosNear.poll(); }catch(e){} try{ B.inboxBadge&&B.inboxBadge(); }catch(e){} },400); });
B.remount=function(){ if(!cur||!main) return; if(VIEWS[cur].unmount) VIEWS[cur].unmount(); cur=null; route(); };
function start(){
  main=h('main',{class:'app',id:'main'});
  document.body.append(main,nav());
  /* v31z520: στα αγγλικά, ό,τι έμεινε ελληνικό (ονόματα ειδών, τεχνικές, δολώματα, συμβουλές της γνώσης) μεταφράζεται με το λεξικό της κλασικής */
  if(window.LANG==='en'&&window.AlkyonTrWatch){ window.ALKYON_TRBODY=true; try{ AlkyonTrWatch(document.body); }catch(e){} }
  /* στα αγγλικά: και η πλήρης λίστα ειδών Κύπρου (cy100), ώστε να μεταφράζονται και ονόματα όπως «Στήρα», «Πίγγα» */
  if(window.LANG==='en'&&!window.CY100) setTimeout(function(){ var sc={}, go=function(f){ if(window.AlkyonPacks) window.AlkyonPacks.need(['species-cy100']).then(f,function(){}); else { var s=document.createElement('script'); s.src='../cy100.js'; s.onload=f; document.head.appendChild(s); } }; /* 1.14.133: από το pack species-cy100 */ sc.onload=function(){ try{ var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT), n, G=/[\u0370-\u03FF]/; while((n=w.nextNode())){ if(G.test(n.nodeValue)&&window.AlkyonTr){ var v=window.spName?window.spName(n.nodeValue):n.nodeValue; if(v!==n.nodeValue) n.nodeValue=v; } } }catch(e){} }; go(sc.onload); },1500);
  window.addEventListener('hashchange',route);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden&&cur&&VIEWS[cur].resume) VIEWS[cur].resume(); });
  route();
  if('serviceWorker' in navigator) autoUpdate();
}
/* v31z530: η νέα έκδοση μπαίνει μόνη της. Έλεγχος όταν επιστρέφεις στην εφαρμογή και κάθε 30′· μόλις ο νέος service worker πάρει τον έλεγχο,
   ανανέωση της σελίδας, εκτός αν είναι ανοιχτό παράθυρο ή γράφεις κάτι: τότε μήνυμα με κουμπί «Ανανέωση» (για να μη χαθεί ό,τι έγραφες). */
function autoUpdate(){ var SW=navigator.serviceWorker, had=!!SW.controller, done=false, lastChk=0;
  function busy(){ var a=document.activeElement; return !!document.querySelector('.sheet.on')||!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function reload(){ if(done) return; done=true; try{ sessionStorage.setItem('alk-updated','1'); }catch(e){} location.reload(); }
  SW.addEventListener('controllerchange',function(){ if(!had){ had=true; return; } if(busy()){ B.toast(T('Νέα έκδοση της εφαρμογής.','New app version.'),12000,{label:T('Ανανέωση','Refresh'),fn:reload}); var w=setInterval(function(){ if(!busy()){ clearInterval(w); reload(); } },4000); } else reload(); });
  SW.register('sw.js',{scope:'./'}).then(function(reg){
    function chk(){ if(Date.now()-lastChk<60000) return; lastChk=Date.now(); try{ reg.update(); }catch(e){} }
    document.addEventListener('visibilitychange',function(){ if(!document.hidden) chk(); });
    setInterval(function(){ if(!document.hidden) chk(); },30*60000);
  }).catch(function(){});
  try{ if(sessionStorage.getItem('alk-updated')){ sessionStorage.removeItem('alk-updated'); setTimeout(function(){ B.toast(T('Ενημερώθηκε στην ','Updated to ')+(window.ALKYON_VERSION||''),3500); },1200); } }catch(e){} }
B.start=start;
})();
/* «Νέα έκδοση διαθέσιμη» (όπως η κλασική): ελέγχει το ../version.js και ανανεώνει όταν το πατήσεις, ποτέ μέσα σε έξοδο */
(function(){ var B=window.AK, T=B.T, bar=null, dis='', err=false, prog=false, manual=false, inflight=null, gen=0, via=false; /* gen = αριθμός ελέγχου: απάντηση που έρχεται μετά το όριο των 15″ αγνοείται · via = απάντησε το ίδιο το Google Play */ /* m-update-check: err = ο έλεγχος δεν πήρε απάντηση · prog = το Play συνεχίζει ενημέρωση που είχε ξεκινήσει · manual = ο χρήστης πάτησε «Έλεγχος για ενημέρωση» (παρακάμπτει το «Αργότερα» χωρίς να το σβήνει) · inflight = ένας έλεγχος τη φορά */
  /* 1.14.102: major·1.000.000 + minor·1.000 + patch (όπως το versionCode του Android). Πριν: minor·100 + patch, οπότε το 1.14.101 μετρούσε
     μεγαλύτερο από το 1.15.0 και η μπάρα δεν θα έβγαινε ποτέ για την 1.15.x. */
  function num(v){ var s=/^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(v||''); if(s) return 1e7+(+s[1])*1e6+(+s[2])*1e3+(+(s[3]||0)); var m=/v(\d+)z(\d+)/.exec(v||''); return m?+m[1]*1000+(+m[2]):0; }
  /* versionCode του Play → όνομα έκδοσης (1014101 → 1.14.101) */
  function vname(c){ c=+c||0; return Math.floor(c/1e6)+'.'+Math.floor(c%1e6/1e3)+'.'+(c%1e3); }
  /* 1.14.10: μέσα στην εφαρμογή Android/iPhone τα αρχεία είναι μέσα στο κινητό· η νέα έκδοση έρχεται μόνο από το store.
     Το https://alkyonfishing.com/app-version.json λέει ποια έκδοση υπάρχει στο store (ενημερώνεται ΜΟΝΟ όταν εγκριθεί)·
     αν είναι νεότερη, η μπάρα ανοίγει το store. «Αργότερα»: δεν ξαναρωτά για την ίδια έκδοση για 3 μέρες.
     1.14.102:
     - «min» (προαιρετικό) ανά πλατφόρμα: κάτω από αυτή την έκδοση η μπάρα λέει «Απαιτείται ενημέρωση» και δεν κλείνει (χωρίς ✕, χωρίς «Αργότερα»).
       Δεν μπλοκάρει την εφαρμογή και, όπως όλες οι μπάρες ενημέρωσης, δεν εμφανίζεται ποτέ μέσα σε έξοδο.
     - Android: πρώτα ρωτά το ίδιο το Google Play (AlkUpdate, Play In-App Updates). Το Play ξέρει ποια έκδοση δικαιούται ο συγκεκριμένος χρήστης
       (internal / closed / production), άρα ο tester δεν βλέπει μπάρα για έκδοση που δεν μπορεί να πάρει. Το «Ενημέρωση» ανοίγει την οθόνη
       ενημέρωσης του Play μέσα στην εφαρμογή. Αν το Play δεν απαντά (π.χ. APK δοκιμής, παλιό build χωρίς AlkUpdate), ισχύει το app-version.json. */
  var NK='alkyon-store-upd', PLAY='market://details?id=com.alkyonfishing.app';
  function nat(){ return window.AKN&&window.AKN.site; }
  function cur(){ return num(window.ALKYON_VERSION); }
  function openUrl(url){ if(!/^https?:/.test(url)){ location.href=url; return; } try{ window.AKN.openExternal(url); }catch(e){ location.href=url; } } /* market:// και itms-beta:// / itms-apps:// ανοίγουν κατευθείαν το store */
  function showStore(v,url,notes,forced,play){ if(bar||document.body.classList.contains('ontrip')) return; /* η έξοδος μπορεί να ξεκίνησε όσο περίμενε η απάντηση */
    if(!forced&&!manual){ try{ var d=B.ls.get(NK,null); if(d&&d.v===v&&Date.now()-d.t<3*86400000) return; }catch(e){} }
    bar=B.h('div',{class:'updbar'+(forced?' must':''),role:'status'},B.h('span',null,B.h('b',{text:(forced?T('Απαιτείται ενημέρωση · ','Update required · '):T('Νέα έκδοση ','New version '))+v}),notes?B.h('small',{text:' · '+notes}):null),
      B.h('button',{type:'button',class:'btn sm pri',text:T('Ενημέρωση','Update'),onclick:function(){
        if(play&&window.AKN.upd){ window.AKN.upd.start().catch(function(){ openUrl(url||PLAY); }); return; }
        openUrl(url||PLAY); }}),
      forced?null:B.h('button',{type:'button',class:'x','aria-label':T('Αργότερα','Later'),text:'✕',onclick:function(){ B.ls.set(NK,{v:v,t:Date.now()}); bar.remove(); bar=null; }}));
    document.body.append(bar); }
  function fromJson(p){ if(!p||!p.v) return; if(!p.url){ if(num(p.v)>cur()) err=true; return; } /* νεότερη χωρίς σύνδεσμο: δεν λέμε «έχεις την τελευταία» */ var forced=!!(p.min&&num(p.min)>cur());
    if(num(p.v)>cur()) showStore(p.v,p.url,(window.LANG==='en'?p.en:p.el)||'',forced,false); }
  function checkNative(g){ var plat=window.AKN.platform, U=window.AKN.upd;
    return fetch(nat()+'app-version.json?_='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }).then(function(j){ if(g!==gen) return;
      var p=j&&j[plat]||null; if(!j) err=true; /* χωρίς το app-version.json δεν λέμε ποτέ «έχεις την τελευταία» (το Play μπορεί να απαντά από μνήμη) */
      var noP=function(){ if(!p||!p.v) err=true; }; /* λείπει το κλειδί της πλατφόρμας: δεν ξέρουμε */
      if(plat!=='android'||!U||typeof U.info!=='function') noP();
      if(plat!=='android'||!U||typeof U.info!=='function'){ fromJson(p); return; }
      return U.info().then(function(i){ if(g!==gen) return; via=true; i=i||{};
        if(i.inProgress){ prog=true; if(!document.body.classList.contains('ontrip')) U.start().catch(function(){}); return; } /* όχι μέσα σε έξοδο που ξεκίνησε όσο περίμενε η απάντηση */          /* ενημέρωση που είχε ξεκινήσει και διακόπηκε: τη συνεχίζει το Play */
        if(!i.available||!i.code) return;                                   /* το Play λέει «τίποτα νεότερο για σένα»: καμία μπάρα */
        var v=vname(i.code); if(num(v)<=cur()) return;
        showStore(v,(p&&p.url)||PLAY,(p&&(window.LANG==='en'?p.en:p.el))||T('από το Google Play','from Google Play'),!!(p&&p.min&&num(p.min)>cur()),true);
      },function(){ if(g!==gen) return; noP(); fromJson(p); });
    }).catch(function(){ if(g===gen) err=true; }); }
  function show(v){ if(bar||(dis===v&&!manual)||document.body.classList.contains('ontrip')) return; bar=B.h('div',{class:'updbar',role:'status'},B.h('span',{text:T('Νέα έκδοση διαθέσιμη','A new version is available')}),
      B.h('button',{type:'button',class:'btn sm pri',text:T('Ανανέωση','Update'),onclick:function(){ var go=function(){ location.reload(); };
        try{ navigator.serviceWorker.getRegistration().then(function(r){ return r?r.update():0; }).catch(function(){}).then(go); }catch(e){ go(); } }}),
      B.h('button',{type:'button',class:'x','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:function(){ dis=v; bar.remove(); bar=null; }}));
    document.body.append(bar); }
  function check(){ if(inflight) return inflight; /* αυτόματος και χειροκίνητος έλεγχος δεν τρέχουν ποτέ μαζί: ο δεύτερος περιμένει τον πρώτο */
    if(navigator.onLine===false||!window.ALKYON_VERSION||document.body.classList.contains('ontrip')) return Promise.resolve();
    err=false; prog=false; via=false; var g=++gen, p=nat()?checkNative(g):checkWeb(g), q, done=function(){ if(inflight===q){ inflight=null; manual=false; } };
    /* όριο 15″ ΜΕΣΑ στον έλεγχο: αίτημα που δεν απαντά ποτέ δεν κρατά το inflight για πάντα (αλλιώς δεν θα ξανάτρεχε κανένας έλεγχος ως την επανεκκίνηση)· η αργή απάντηση αγνοείται (gen) */
    var to=new Promise(function(res){ setTimeout(function(){ if(g===gen&&inflight===q){ if(manual) gen++; err=true; } res(); },15000); }); /* ο ΑΥΤΟΜΑΤΟΣ έλεγχος μένει όπως ήταν: η αργή απάντησή του (αργό δίκτυο στη θάλασσα) βγάζει ακόμα μπάρα· ο επόμενος έλεγχος κάνει ++gen, άρα δεν τρέχουν ποτέ δύο μαζί */
    q=Promise.race([Promise.resolve(p),to]).then(done,done); inflight=q; return q; }
  function checkWeb(g){
    return fetch('../version.js?_='+Date.now(),{cache:'no-store'}).then(function(r){ if(g!==gen) return ''; if(!r.ok) err=true; /* ο service worker, όταν το δίκτυο αποτύχει, δίνει το ΑΠΟΘΗΚΕΥΜΕΝΟ version.js με 200: η κεφαλίδα Date του είναι παλιά → δεν είναι απάντηση του server */
      try{ var dh=r.headers&&r.headers.get?r.headers.get('date'):null, dt=dh?Date.parse(dh):NaN; if(manual&&(!isFinite(dt)||Math.abs(Date.now()-dt)>10*60000)) err=true; }catch(e){ if(manual) err=true; } return r.ok?r.text():''; }).then(function(t){ if(g!==gen) return; var m=/ALKYON_VERSION\s*=\s*'([^']+)'/.exec(t||''); if(!m) err=true; if(m&&num(m[1])>num(window.ALKYON_VERSION)) show(m[1]); }).catch(function(){ if(g===gen) err=true; }); }
  /* m-update-check (Μ13.07, Dinos 25/12/2026 06:24 «Ναι σε όλα»): Προφίλ › Σχετικά › «Έλεγχος για ενημέρωση». Ξεχνά το «Αργότερα» / ✕ και ελέγχει ΤΩΡΑ.
     Δίνει 'bar' (βγήκε η μπάρα) · 'latest' · 'offline' · 'trip' (σε έξοδο δεν γίνεται ποτέ) · 'fail' (ο έλεγχος δεν ολοκληρώθηκε: ΠΟΤΕ «έχεις την τελευταία» χωρίς απάντηση). */
  B.updCheck=function(){ if(document.body.classList.contains('ontrip')) return Promise.resolve('trip'); if(navigator.onLine===false) return Promise.resolve('offline'); if(!window.ALKYON_VERSION) return Promise.resolve('fail');
    if(bar) return Promise.resolve('bar');
    var wait=inflight||Promise.resolve(); /* αν τρέχει ήδη ο αυτόματος, περίμενέ τον και ξανάτρεξε ως χειροκίνητο (εκείνος σεβόταν το «Αργότερα») */
    var run=wait.then(function(){ if(bar) return 'bar'; if(document.body.classList.contains('ontrip')) return 'trip'; if(navigator.onLine===false) return 'offline'; manual=true; var p; try{ p=check(); }catch(e){ manual=false; return 'fail'; }
      return Promise.resolve(p).then(function(){ manual=false; if(bar) return 'bar'; if(document.body.classList.contains('ontrip')) return 'trip'; /* ξεκίνησε έξοδος μέσα στον έλεγχο: η μπάρα δεν βγήκε, άρα όχι «τελευταία» */ return prog?'updating':err?'fail':'latest'; },function(){ manual=false; return 'fail'; }); });
    var to=new Promise(function(res){ setTimeout(function(){ res('fail'); },32000); }); /* δίχτυ ασφαλείας (15″ ο αυτόματος που τρέχει ήδη + 15″ ο δικός μας): «δεν ολοκληρώθηκε», ποτέ «έχεις την τελευταία» */
    return Promise.race([run,to]); };
  B.updCheck.viaPlay=function(){ return via; }; /* true μόνο όταν απάντησε το ίδιο το Google Play στον τελευταίο έλεγχο */
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') check(); });
  setTimeout(check,8000); setInterval(check,15*60000); B.on('tripend',function(){ setTimeout(check,3000); });
  B._updNum=num; /* για τα tests */
})();
/* perf-apps (§22, 3/12/2026): χρόνος εκκίνησης σε πραγματική συσκευή, για τον «Έλεγχο» (#check › Ταχύτητα εκκίνησης).
   Μετρά από τη στιγμή που ξεκινά να φορτώνει η σελίδα της εφαρμογής (performance.now, μετά το splash του κινητού) ως:
   «πρώτο περιεχόμενο» = η σελίδα έχει περιεχόμενο και όχι «Φόρτωση…», «χάρτης» = ο χάρτης ζωγραφίστηκε. Κρατά τις 10 τελευταίες. Δεν στέλνεται πουθενά. */
(function(){
  var B=window.AK; if(!B||!B.ls||!window.performance||!performance.now) return;
  var first=null, mapT=null, page=(location.hash||'#map').replace(/[=?].*$/,'').slice(0,12), n=0;
  var iv=setInterval(function(){ n++; var m=document.getElementById('main'), t=Math.round(performance.now());
    if(first==null&&m&&m.querySelectorAll('*').length>15&&!m.querySelector('.lzload')) first=t;
    if(mapT==null&&document.querySelector('.leaflet-container .leaflet-pane')) mapT=t;
    if((first!=null&&(mapT!=null||!/^#map/.test(page)))||n>400){ clearInterval(iv); if(first==null) return;
      var C=window.Capacitor, plat=C&&C.isNativePlatform&&C.isNativePlatform()?(C.getPlatform?C.getPlatform():'app'):'web';
      var a=B.ls.get('alkyon-perf',[]); if(!Array.isArray(a)) a=[];
      a.push({at:Date.now(),v:window.ALKYON_VERSION||'',pl:plat,pg:page,first:first,map:mapT}); B.ls.set('alkyon-perf',a.slice(-10)); } },50);
})();
