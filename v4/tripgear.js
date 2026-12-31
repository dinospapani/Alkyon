/* Alkyon · m-trip-gear (Dinos 26/12 01:33, εικόνες «ναι» 02:36, κώδικας 27/12): εργαλεία μέσα στην έξοδο.
   Κουμπί στον χάρτη, φύλλο «Εργαλεία», μπάρα για ό,τι ρίχνεις ή ανεβάζεις, «Άλλαξε ψάρεμα». Πίσω από την ίδια κλειστή ρύθμιση με τη νέα Έναρξη (B.startNew()).
   Σκάφος, όρια, επιστροφή, επαφή και payload ασφαλείας δεν αλλάζουν ποτέ από εδώ. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, ls=B.ls, HOWS=['rod','net','ll','trap'];
var W={rod:{n:T('Καλάμι','Rod')},net:{n:T('Δίχτυ','Net'),set:T('Ρίξε δίχτυ','Set a net'),oth:T('Άλλο δίχτυ','Another net'),nw:T('+ Νέο δίχτυ','+ New net'),all:T('Όλα τα δίχτυα είναι στη θάλασσα.','All your nets are at sea.'),a:T('Ρίχνεις δίχτυ','Setting a net'),b:T('Ανεβάζεις δίχτυ','Hauling a net'),i:'M3 6h18M5 6v13M10 6v13M14 6v13M19 6v13M5 10h14M5 14.5h14M5 19h14'},
  ll:{n:T('Παραγάδι','Longline'),set:T('Ρίξε παραγάδι','Set a longline'),oth:T('Άλλο παραγάδι','Another longline'),nw:T('+ Νέο παραγάδι','+ New longline'),all:T('Όλα τα παραγάδια είναι στη θάλασσα.','All your longlines are at sea.'),a:T('Ρίχνεις παραγάδι','Setting a longline'),b:T('Ανεβάζεις παραγάδι','Hauling a longline'),i:'M3 6h18M6 6v7a2 2 0 0 0 4 0M12 6v11a2 2 0 0 0 4 0M19 6v5'},
  trap:{n:T('Κλουβί','Pot'),set:T('Ρίξε κλουβί','Set a pot'),oth:T('Άλλο κλουβί','Another pot'),nw:T('+ Νέο κλουβί','+ New pot'),all:T('Όλα τα κλουβιά είναι στη θάλασσα.','All your pots are at sea.'),a:T('Ρίχνεις κλουβί','Setting a pot'),b:T('Ανεβάζεις κλουβί','Hauling a pot'),i:'M4 19V11a8 6 0 0 1 16 0v8zM4 14h16M9 6v13M15 6v13'}};
function svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+W[k].i+'"/></svg>'; }
function D(){ return B.gearDo; }
function trip(){ var s=ls.get('alkyon-safe',null); return s&&s.active?s:null; }
function boat(s){ return !!(s&&s.prof==='boat'&&s.ctx&&(s.ctx.w||'sea')==='sea'); }
function list(){ return D()?D().list():[]; }
function on(){ try{ var s=trip(); return !!(s&&B.startNew&&B.startNew()&&D()&&(boat(s)||list().length)); }catch(e){ return false; } }
function how(s){ var k=s&&s.ctx&&s.ctx.h; return W[k]?k:'rod'; }
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function dayOf(ms){ var a=new Date(ms), b=new Date(), n=Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/864e5); return n<=0?'':n===1?T('χθες ','yesterday '):a.getDate()+'/'+(a.getMonth()+1)+' '; }
function t0(it){ return it.set&&it.set.ta||it.haul&&it.haul.ta||0; }
function when(it,nm){ var t=t0(it); return (nm?W[it.type].n+' ':'')+(t?dayOf(t)+hm(t):''); }
function acts(){ return list().filter(function(i){ return i.state==='setting'||i.state==='hauling'; }).sort(function(a,b){ var f=function(i){ var p=i.state==='setting'?i.set:i.haul; return p&&p.ta||0; }; return f(b)-f(a); }); }
function sea(){ return list().filter(function(i){ return i.state==='out'; }); }
function label(){ var s=trip(), k=how(s), n=list().length; if(k==='rod'&&n) k=list()[0].type; return (k==='rod'?T('Εργαλεία','Gear'):W[k].n)+(n?', '+n+T(' στη θάλασσα',' at sea'):''); }
/* ---------- για το Νέο ψάρι ---------- */
function lastChange(s){ return s.phs&&s.phs.length?s.phs[s.phs.length-1].t:0; }
function recent(){ try{ var s=trip(); if(!s||!B.startNew()||!boat(s)) return null; var r=D().last(s.id,s.phs&&s.phs.length>1?lastChange(s):s.start); return r; }catch(e){ return null; } }
function recentIt(){ var r=recent(); return r&&B.gearOf?B.gearOf(r.id):null; }
function phase(ms){ try{ var s=trip(); if(!s||!B.startNew()||!boat(s)) return null; var p=B.tripPhase(s,ms)||s.ctx; return p&&p.h!=='rod'&&W[p.h]?p.h:null; }catch(e){ return null; } }
function stay(){ var n=list(); if(!n.length) return ''; return (n.length===1?T('Μένει 1 εργαλείο στη θάλασσα: ','1 gear stays at sea: '):T('Μένουν '+n.length+' εργαλεία στη θάλασσα: ',n.length+' gears stay at sea: '))+n.slice(0,3).map(function(i){ return D().name(i); }).join(', ')+(n.length>3?'…':'')+T('. Δεν κλείνουν με την έξοδο.','. They do not close with the trip.'); }
/* ---------- ενέργειες με «Αναίρεση» 10″ ---------- */
function done(r,msg){ if(!r){ B.toast(T('Δεν έγινε. Δες τα εργαλεία ξανά.','Not done. Check the gear again.')); paint(); return; }
  try{ navigator.vibrate&&navigator.vibrate(25); }catch(e){} paint(); B.toast(msg+(r.name?'\n'+r.name:''),10000,{label:T('Αναίρεση','Undo'),fn:function(){ var ok=r.undo(); paint(); B.toast(ok?T('Αναιρέθηκε.','Undone.'):T('Δεν αναιρείται πια: το εργαλείο άλλαξε στο μεταξύ.','Cannot be undone: the gear has changed since.'),3500); }}); }
function gps(ok){ paint(); if(!ok) B.toast(T('Γράφτηκε χωρίς θέση GPS. Άνοιξε τα εργαλεία και βάλε σημείο.','Saved without a GPS position. Open the gear and set a point.'),7000); }
function doSet(k,id){ var r=D().set(k,id||null,gps); done(r,r?(k==='trap'?T('Ρίχτηκε ','Set at '):T('Ρίχνεις από τις ','Setting since '))+hm(r.t):''); }
function doEnd(it){ var r=it.state==='setting'?D().setEnd(it.id,paint):D().haulEnd(it.id); done(r,it.state==='setting'?T('Μένει στη θάλασσα','Stays at sea'):r?T('Ανέβηκε ','Hauled at ')+hm(r.t):''); }
function doHaul(it){ var r=D().haul(it.id,gps); done(r,r?T('Ανεβάζεις από τις ','Hauling since ')+hm(r.t):''); }
function place(it){ if(!B.mapPick) return; B.mapPick({z:14,back:'#map',title:T('Πού είναι το εργαλείο;','Where is the gear?'),saveLabel:T('Αποθήκευση','Save'),onPick:function(la,lo){ B.toast(D().place(it.id,la,lo)?T('Η θέση μπήκε.','Position set.'):T('Δεν έγινε.','Not done.')); paint(); }}); }
function sNm(it){ return D().name(it); }
/* ---------- φύλλο ---------- */
var sh=null, picking=false, mode='', netAsk=false;
function open(){ if(sh) return; picking=false; mode=''; netAsk=false; var box=h('div',{class:'tgb0'}), mob=null, live=document.querySelector('.seabar .mobbtn'), r=live&&getComputedStyle(live).display!=='none'?live.getBoundingClientRect():null;
  sh=B.sheet({title:T('Εργαλεία','Gear'),cls:'tgsh',body:box,onclose:function(){ if(mob) mob.remove(); window.removeEventListener('resize',fit); sh=null; }}); sh._box=box; draw();
  /* ⚠ ασφάλεια: το MOB μένει στη θέση του, φωτεινό και πατιέται πάνω από το φύλλο· το φύλλο σταματά από κάτω του */
  if(r&&r.height>0&&B.mob){ mob=h('button',{type:'button',class:'tgmob','aria-label':'MOB',text:'MOB'}); document.body.append(mob); if(B.mobTap) B.mobTap(mob,function(){ if(sh) sh.close(true,'hard'); B.mob(); }); else mob.onclick=function(){ sh.close(true,'hard'); B.mob(); }; sh.el.removeAttribute('aria-modal'); }
  function fit(){ if(!sh) return; var H=window.innerHeight, sc=document.querySelector('.scrim.tgsh'), top=B.tripTopY||0, q=live&&live.isConnected?live.getBoundingClientRect():r; if(!q||!q.height) q=r; if(!q) return; var mh=H-q.bottom-10; if(mob){ var low=mh<320; mob.style.width=q.width+'px'; mob.style.height=q.height+'px'; mob.style.left=q.left+'px'; mob.style.top=(low?8:q.top)+'px'; if(low) mh=H-q.height-18; } sh.el.style.maxHeight=Math.round(mh)+'px'; if(sc&&top>20&&top<H*.6) sc.style.top=Math.round(top-8)+'px'; }
  window.addEventListener('resize',fit); fit(); }
function rowBtn(t,sub,cls,fn,al){ return h('button',{type:'button',class:'btn '+(cls||''),'aria-label':al||null,onclick:fn},h('span',{text:t}),sub?h('small',{text:sub}):null); }
function close(){ if(sh) sh.close(true,'user'); }
function pickRow(k,go,all){ var L=D().mine(k).filter(function(x){ return !x.busy; }), w=h('div',{class:'tgpk'}); L.forEach(function(x){ w.append(rowBtn((x.star?'★ ':'')+x.name,x.sub,'tgp',function(){ go(x.id); })); }); if(all) w.append(rowBtn(W[k].nw,'','tgp dash',function(){ close(); newTk(k); })); w.append(rowBtn(T('Χωρίς όνομα','Unnamed'),'','tgp dash',function(){ go(null); })); return w; }
function newTk(k){ (B.tackleNew?Promise.resolve():B.loadScripts(['tackle-view.js'])).then(function(){ if(B.tackleNew) B.tackleNew({type:k}); else throw 0; }).catch(function(){ location.hash='#tackle'; }); }
function draw(){ if(!sh||!sh._box) return; var s=trip(), b=sh._box, k=how(s), bt=boat(s), A=acts(), O=sea(), p=B.lastPos?B.lastPos():null, U=window.AlkyonUnits; if(p&&!(p.t>0&&Date.now()-p.t<=120000)) p=null; b.replaceChildren(); if(!s){ close(); return; }
  /* m-nets-zone: δίχτυα στην Κύπρο. Πρώτο στο φύλλο, στη θέση της γενικής γραμμής· το κουμπί γράφει μόνο ό,τι έγινε, σε ουδέτερο χρώμα */
  var N=B.nets, pp=p?[p.lat,p.lon]:null, nl=N?N.live():[], nCy=!!N&&bt&&k==='net'&&N.cy(pp), nn=nCy||nl.length>0, pr=nCy?'':'pri ';
  if(nn){ b.append(N.note(nl.some(N.warnIt))); if(nl.length&&!netAsk){ netAsk=true; N.need(draw,function(){ netAsk=false; }); } }
  if(bt&&k!=='rod'&&!(k==='net'&&N&&N.noNet(pp))){ var L=D().mine(k), F=L.filter(function(x){ return !x.busy; }), w=W[k];
    if(!L.length) b.append(rowBtn(nCy?N.log:w.set,'',pr+'full tgbig',function(){ close(); doSet(k,null); }));
    else if(F.length){ b.append(rowBtn(nCy?N.log:w.set,F[0].name,pr+'full tgbig',function(){ close(); doSet(k,F[0].id); }),h('div',{class:'tgst'},h('span',{text:(F[0].star?'★ ':'')+F[0].name}),h('button',{type:'button',class:'btn','aria-expanded':String(picking),text:w.oth,onclick:function(){ picking=!picking; draw(); }}))); if(picking) b.append(pickRow(k,function(id){ close(); doSet(k,id); },true)); }
    else b.append(h('p',{class:'tgall',text:w.all}),h('div',{class:'tg2'},rowBtn(w.nw,'',nCy?'':'pri',function(){ close(); newTk(k); }),rowBtn(T('Χωρίς όνομα','Unnamed'),'','',function(){ close(); doSet(k,null); }))); }
  if(A.length||O.length){ b.append(h('h3',{class:'tgh',text:T('Στη θάλασσα','At sea')})); var l=h('div',{class:'tgl'}); A.concat(O.sort(function(x,y){ return t0(y)-t0(x); })).forEach(function(it){ var st=it.state, np=D().noPos(it), d=p&&!np?D().dist(it,p):null, sub=st==='setting'?T('Ρίχνεις από ','Setting since ')+when(it):st==='hauling'?T('Ανεβάζεις','Hauling')+(it.set&&it.set.ta?T(' · ρίχτηκε ',' · set ')+when(it):''):T('Ρίχτηκε ','Set ')+when(it); if(d!=null) sub+=' · '+(d<950?Math.round(d/10)*10+' m':U&&U.dist?U.dist(d/1000):B.num(d/1000,1)+' km');
      var nm=sNm(it), v=st==='setting'?T('Τέλος ρίψης','End set'):st==='hauling'?T('Τέλος ανεβάσματος','End haul'):T('Ανέβασμα','Haul');
      l.append(h('div',{class:'tgi'},h('span',{class:'tx'},h('b',{text:(nm.indexOf(W[it.type].n)===0?'':W[it.type].n+' · ')+nm}),h('small',{text:sub}),np?h('button',{type:'button',class:'tgnp',text:T('Χωρίς θέση · βάλε σημείο','No position · set a point'),onclick:function(){ close(); place(it); }}):null),rowBtn(v,nm,st==='out'?'':'pri',function(){ close(); if(st==='out') doHaul(it); else doEnd(it); },v+': '+nm))); }); b.append(l); }
  if(bt){ b.append(h('div',{class:'tghd'},h('h3',{class:'tgh',text:T('Άλλαξε ψάρεμα','Change fishing')}),h('small',{text:T('Ισχύει από τώρα','From now on')})),h('div',{class:'tg2',role:'group','aria-label':T('Άλλαξε ψάρεμα','Change fishing')},HOWS.filter(function(x){ return x!=='net'||x===k||!N||!N.noNet(pp); }).map(function(x){ return h('button',{type:'button',class:'btn tghow'+(x===k?' on':''),'aria-pressed':String(x===k),text:(x===k?'✓ ':'')+W[x].n,onclick:function(){ if(x===k) return; var r=B.tripHow(x); picking=false; draw(); paint(); if(r) B.toast(T('Τώρα: ','Now: ')+W[x].n+'\n'+T('Σκάφος, όρια και επιστροφή δεν αλλάζουν.','Boat, limits and return do not change.'),10000,{label:T('Αναίρεση','Undo'),fn:function(){ r.undo(); paint(); draw(); }}); }}); })));
    b.append(h('h3',{class:'tgh',text:T('Δεν το έγραψα','I did not log it')}),h('div',{class:'tg2'},h('button',{type:'button',class:'btn','aria-expanded':String(mode!==''),text:T('Το ανεβάζω τώρα','Hauling it now'),onclick:function(){ mode=mode?'':(k==='rod'?'?':k); draw(); }}),h('button',{type:'button',class:'btn',text:T('Παλιά ρίψη','Past set'),onclick:function(){ close(); setTimeout(B.gearPast,200); }})));
    if(mode==='?') b.append(h('div',{class:'tg2'},HOWS.slice(1).filter(function(x){ return x!=='net'||!N||!N.noNet(pp); }).map(function(x){ return h('button',{type:'button',class:'btn',text:W[x].n,onclick:function(){ mode=x; draw(); }}); }))); else if(mode) b.append(pickRow(mode,function(id){ var m=mode; close(); var r=D().haulNew(m,id,gps); done(r,r?T('Ανεβάζεις από τις ','Hauling since ')+hm(r.t):''); })); }
  if(nn&&A.length){ var ah=b.querySelector('.tgl'); if(ah) b.prepend(ah.previousElementSibling,ah); }   /* «Τέλος ρίψης» πάντα πρώτο και ολόκληρο, πάνω από τη γραμμή για τα δίχτυα */
  if(!nn) b.append(h('p',{class:'warnbox tgw',text:T('Η καταγραφή δεν νομιμοποιεί το εργαλείο. Έλεγξε τη νομοθεσία.','Logging does not make the gear legal. Check the regulations.')})); }
/* ---------- κουμπί και μπάρα στον χάρτη ---------- */
var wrap=null, sig='';
function paint(){ try{ var ok=on(), g=document.querySelector('.mapbar>.gearbtn'), A=ok?acts():[], n=ok?list().length:0; if(g){ var s=trip(), k=how(s), was=g.classList.contains('tgb')&&!g.hidden; if(ok){ if(k==='rod') k=n?list()[0].type:'net'; g.hidden=false; g.classList.add('tgb'); g.setAttribute('aria-label',label()); var q=k+n; if(g.getAttribute('data-q')!==q){ g.setAttribute('data-q',q); g.innerHTML=svg(k)+(n?'<i class="tgn">'+n+'</i>':''); } } else if(g.classList.contains('tgb')){ g.classList.remove('tgb'); g.hidden=!list().length; g.removeAttribute('data-q'); } if(was!==ok&&B.colPos) B.colPos(); }
    bar(A); }catch(e){} }
function bar(A){ if(!A.length){ if(wrap){ wrap.remove(); wrap=null; sig=''; if(B.toastPos) B.toastPos(); } return; }
  if(!wrap){ wrap=h('div',{class:'tgwrap',role:'group','aria-label':T('Εργαλεία σε εξέλιξη','Gear in progress')}); document.body.append(wrap); } var m=A.length>2?1:2, q=A.map(function(i){ return i.id+i.state+sNm(i); }).join('|');
  if(q!==sig){ sig=q; wrap.replaceChildren.apply(wrap,A.slice(0,m).map(function(it){ var nm=sNm(it), st=it.state==='setting', v=st?T('Τέλος ρίψης','End set'):T('Τέλος ανεβάσματος','End haul'); return h('div',{class:'tgbar'},h('span',{class:'tx'},h('b',{text:st?W[it.type].a:W[it.type].b}),h('small',{text:nm})),rowBtn(v,nm,'pri',function(){ doEnd(it); },v+': '+nm)); }).concat(A.length>2?[h('button',{type:'button',class:'btn tgmore',text:'+'+(A.length-1)+T(' ακόμα · άνοιξε τα εργαλεία',' more · open gear'),onclick:open})]:[])); }
  pos(); }
function vis(e){ if(!e) return null; var c=getComputedStyle(e), r=e.getBoundingClientRect(); return c.display!=='none'&&c.visibility!=='hidden'&&r.height>0?r:null; }
function pos(){ if(!wrap||!document.body.classList.contains('maptrip')) return; var H=window.innerHeight, t=H, r, lefty=document.body.classList.contains('lefty'); ['.nav','.rtwrap .rtchip','.trwrap'].forEach(function(q){ if(r=vis(document.querySelector(q))) if(q!=='.nav'||r.width>window.innerWidth/2) t=Math.min(t,r.top); }); if(r=vis(document.querySelector('.nav .fab'))) t=Math.min(t,r.top-6); if(document.body.classList.contains('fishl')&&(r=vis(document.querySelector('.fishbtns')))) t=Math.min(t,r.top);
  wrap.style.bottom=Math.round(H-t+10)+'px'; wrap.style.left=(lefty?90:12)+'px'; wrap.style.right=(lefty?12:90)+'px'; wrap.classList.toggle('none',t-10-wrap.offsetHeight<(B.tripTopY||0)); if(B.toastPos) B.toastPos(); }
B.tripGear={on:on,open:open,paint:paint,when:when,recent:recent,recentIt:recentIt,phase:phase,priv:function(){ return !!(recent()||phase(Date.now())); },stay:stay,W:W};
B.on('store',function(k){ if(k==='alkyon-gear'||k==='alkyon-tackle'){ paint(); draw(); } }); ['trip','tripstart','tripend'].forEach(function(n){ B.on(n,function(){ setTimeout(paint,0); }); });
window.addEventListener('resize',function(){ setTimeout(pos,60); }); setInterval(function(){ if(document.hidden) return; if(document.body.classList.contains('maptrip')||wrap) paint(); },1500);
})();
