/* Alkyon 4 · «Χάρτης συστήματος» (#sysmap, m-sysmap, 27/12/2026). Μόνο διαχειριστής: τι δουλεύει τώρα, πώς δένουν τα κομμάτια, τι κάνω σε βλάβη.
   Ζωντανά: ρωτά τις σελίδες υγείας των server μας κάθε 1′ όσο η σελίδα είναι ανοιχτή και φαίνεται. Κανόνες και κείμενα: sysmap-data.js.
   Δεν διαβάζει και δεν δείχνει στοιχεία χρηστών. Η τρισδιάστατη θέα (sysmap3d.js + three.js) κατεβαίνει μόνο όταν πατηθεί. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, L=B.EN?0:1, M=window.AlkyonSysmap, EVERY=60e3, HKEY='alkyon-sysmap-seen';
var SITE='https://alkyonfishing.com', SB='https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/';
var SRC={guard:SITE+'/guard/status',watch:SB+'watch?health=1',live:SITE+'/live/health',wx:SITE+'/wx/health',depth:SITE+'/depth/health'};
var by={}; M.NODES.forEach(function(n){ by[n.id]=n; });
var ans={}, S=null, root=null, tm=0, busy=false, first=true, view='list', gl=null, lastAt=0, log=null, logAt=0, sheets=[], gen=0;
function tx(a){ return a[L]; }
function clock(t){ return new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); }
function when(t){ var d=new Date(t), s=clock(t); return d.toDateString()===new Date().toDateString()?s:d.getDate()+'/'+(d.getMonth()+1)+' '+s; }
function offline(){ return navigator.onLine===false; }
function get(url,o){ var ac=new AbortController(), t=setTimeout(function(){ ac.abort(); },12000); return fetch(url+(url.indexOf('?')>0?'&':'?')+'t='+Date.now(),Object.assign({cache:'no-store',signal:ac.signal},o||{})).then(function(r){ return r.json().then(function(j){ clearTimeout(t); if(o&&o.srv) o.srv.t=Date.parse(r.headers.get('date')||''); return j; }); }).catch(function(e){ clearTimeout(t); throw e; }); }
/* κάθε απάντηση είναι JSON αντικείμενο· και με HTTP 503 το σώμα λέει τι φταίει, άρα διαβάζεται */
function ask(k){ var o={srv:{}}; return get(SRC[k],o).then(function(j){ if(!j||typeof j!=='object'||Array.isArray(j)) throw new Error('shape'); ans[k]={at:Date.now(),j:j,srv:typeof j.now==='number'?j.now:o.srv.t}; }).catch(function(){ ans[k]={at:Date.now(),err:'net',n:((ans[k]&&ans[k].n)||0)+1}; }); }
function dams(){ if(ans.dams&&ans.dams.j&&Date.now()-ans.dams.at<36e5) return Promise.resolve(); return get(SITE+'/dams_levels.json').then(function(j){ ans.dams={at:Date.now(),j:{date:j&&j.date}}; }).catch(function(){ if(!ans.dams||!ans.dams.j) ans.dams={at:Date.now(),err:'net',n:1}; }); }
/* κοινό ιστορικό: το κρατά ο φύλακας (από το deploy του και μετά)· μόνο με λογαριασμό διαχειριστή, το πολύ κάθε 5′ */
function logs(){ if(Date.now()-logAt<3e5||!B.cloud||!B.cloud.ensure) return Promise.resolve(); logAt=Date.now(); return B.cloud.ensure().then(function(s){ if(!s||!s.access_token) throw new Error('sess'); return get(SITE+'/guard/log',{headers:{Authorization:'Bearer '+s.access_token}}); }).then(function(j){ log=j&&j.ok===true&&Array.isArray(j.log)?j.log:null; }).catch(function(){ log=null; }); }
function mine(){ return B.ls.get(HKEY,[])||[]; }
function calc(){ S=M.calc(ans,Date.now(),{offline:offline(),ver:window.ALKYON_VERSION}); return S; }
function poll(){ clearTimeout(tm); if(!root||document.hidden) return; if(busy) return; if(offline()){ calc(); paint(); tm=setTimeout(poll,EVERY); return; }
  busy=true; var g=gen, box=root; note(T('Ελέγχω…','Checking…'));
  Promise.all(Object.keys(SRC).map(ask).concat([dams(),logs()])).then(function(){ busy=false; if(g!==gen||root!==box) return; if(offline()){ calc(); paint(); }
    else { first=false; lastAt=Date.now(); calc(); try{ B.ls.set(HKEY,M.seen(mine(),S,Date.now())); }catch(e){} paint(); } tm=setTimeout(poll,EVERY); }); }
/* ανάμεσα στους ελέγχους οι ηλικίες μεγαλώνουν: ξανακρίνουμε κάθε 20″ χωρίς δίκτυο */
var tick=0, said=false;   /* said: μετά από πάτημα «Έλεγξε τώρα» το αποτέλεσμα ακούγεται, και όταν δεν άλλαξε τίποτα */
function note(t){ var e=root&&root.querySelector('.smup'); if(e) e.textContent=t; }
var SEA=['If you are at sea, tell your contact now when you will be back and what to do if you are late. In danger: 112 or VHF channel 16. Do not wait for the app.','Αν είσαι στη θάλασσα, πες τώρα στην επαφή σου πότε γυρίζεις και τι να κάνει αν αργήσεις. Σε κίνδυνο: 112 ή VHF κανάλι 16. Μην περιμένεις την εφαρμογή.'];
function rest(){ var c=function(st){ return M.NODES.filter(function(x){ return S[x.id].st===st; }).length; }, n=c('off'), x=c('ext'); return T('Δεν ελέγχονται αυτόματα '+(n+x)+': '+n+' δικά μας, μαζί και οι ειδοποιήσεις, και '+x+' ξένες πηγές.',(n+x)+' are not checked automatically: '+n+' of ours, including notifications, and '+x+' outside sources.'); }
function sign(st){ return h('i',{class:'smsg '+st,'aria-hidden':'true',text:M.SIGN[st]}); }
function item(n){ var s=S[n.id]; return h('button',{type:'button',class:'smrow','data-id':n.id,onclick:function(){ open(n.id); }},sign(s.st),h('span',{class:'tx'},h('b',{text:tx(n.full)}),h('small',{text:tx(M.WORD[s.st])+(['off','ext'].indexOf(s.st)<0?' · '+tx(s.text):'')}))); }
function report(id){ var s=S[id], a=ans, g=a.guard&&a.guard.j, w=a.watch&&a.watch.j, l=a.live&&a.live.j; return ['Alkyon · '+T('Χάρτης συστήματος','System map'),tx(by[id].full)+' ('+id+'): '+tx(M.WORD[s.st])+'. '+tx(s.text),T('Ώρα ελέγχου: ','Checked at: ')+(lastAt?new Date(lastAt).toISOString():'-')+' · Alkyon '+(window.ALKYON_VERSION||''),
  'guard '+(g?g.checked+' ['+(g.down||[]).join(',')+']':'-')+' · hb '+(w?w.hb:'-')+' · safeFails '+(w?w.safeFails:'-')+' · radar '+(l?l.radarMin:'-')+' · wind '+(l?l.windMin:'-')].join('\n'); }
function copy(id,btn){ var t=report(id), done=function(){ btn.textContent=T('Αντιγράφηκε ✓','Copied ✓'); }, no=function(){ var b=btn.nextElementSibling; if(b&&b.classList.contains('smraw')) return; btn.after(h('textarea',{class:'smraw',readonly:true,rows:6,'aria-label':T('Μήνυμα για αντιγραφή','Message to copy')},t)); };
  try{ navigator.clipboard.writeText(t).then(done,no); }catch(e){ no(); } }
function chips(ids){ return h('div',{class:'smchips'},ids.map(function(i){ return h('button',{type:'button',class:'chip',text:tx(by[i].full),onclick:function(){ open(i); }}); })); }
/* κάθε φύλλο που άνοιξε και υπάρχει ακόμη στη σελίδα (και όσα κρατά το B.sheet για το «πίσω»): ανανεώνονται ΟΛΑ, ώστε κανένα να μη δείχνει παλιό ✓ */
function open(id){ var n=by[id], body=h('div',{class:'smsheet'}); if(!n) return; fill(id,body); var me={id:id,body:body,k:JSON.stringify(S[id])}; sheets=sheets.filter(function(x){ return x.body.isConnected; }).concat(me);
  B.sheet({title:tx(n.full),body:body,onclose:function(){ if(gl) gl.select(null); }}); if(gl) gl.select(id); }
function fresh(){ sheets=sheets.filter(function(x){ return x.body.isConnected; }); sheets.forEach(function(x){ var s=S[x.id], k=JSON.stringify(s); if(x.k===k) return; x.k=k;
  if(x.body.dataset.st!==s.st){ var had=x.body.contains(document.activeElement); fill(x.id,x.body); if(had){ var f=x.body.querySelector('button,summary'); if(f) f.focus({preventScroll:true}); } }
  else { var p=x.body.querySelector('.smnow span'); if(p) p.replaceChildren(h('b',{text:tx(M.WORD[s.st])}),' · '+tx(s.text)); } }); }
function fill(id,b){ var n=by[id], s=S[id], sick=['bad','warn','unk'].indexOf(s.st)>=0&&!offline()&&!first; b.dataset.st=s.st;
  var from=M.EDGES.filter(function(e){ return e[1]===id; }).map(function(e){ return e[0]; }), to=M.EDGES.filter(function(e){ return e[0]===id&&e[1]!=='guard'; }).map(function(e){ return e[1]; }), hit=M.after(id).ids;
  b.replaceChildren(h('p',{class:'smnow'},sign(s.st),h('span',null,h('b',{text:tx(M.WORD[s.st])}),' · '+tx(s.text))));
  if(id==='safe'&&(s.st==='bad'||s.st==='unk')) b.append(h('p',{class:'smsea',text:SEA[L]}));
  if(sick){ var cb=h('button',{type:'button',class:'btn full',text:T('Αντιγραφή μηνύματος','Copy message'),onclick:function(){ copy(id,cb); }}); b.append(h('h3',{class:'h3',text:T('Τι κάνεις','What you do')}),h('ol',{class:'smfix'},M.fix(id,s.st).map(function(x){ return h('li',{text:tx(x)}); })),cb); }
  b.append(h('h3',{class:'h3',text:T('Τι κάνει','What it does')}),h('p',{text:tx(n.what)}),h('h3',{class:'h3',text:T('Αν σταματήσει','If it stops')}),h('p',{text:tx(n.fall)}));
  if(hit.length&&n.st!=='ext') b.append(h('details',{class:'smmore'},h('summary',{text:T('Τι μπορεί να επηρεάσει','What it could affect')+' ('+hit.length+')'}),h('p',{class:'sub',text:T('Από τις συνδέσεις του χάρτη, όχι από δοκιμή. Πολλά έχουν άλλο δρόμο.','From the connections on this map, not from a test. Many have a fallback.')}),chips(hit)));
  if(from.length) b.append(h('h3',{class:'h3',text:id==='guard'?T('Τι κοιτά','What it watches'):T('Παίρνει από','Takes from')}),chips(from));
  if(to.length) b.append(h('h3',{class:'h3',text:T('Δίνει σε','Gives to')}),chips(to));
  b.append(h('p',{class:'foot',text:T('Πώς το ξέρουμε: ','How we know: ')+tx(n.src)})); }
function hist(){ var sec=h('section',{class:'card smhist'},h('h2',{text:T('Ιστορικό βλαβών','Fault history')})), row=function(x){ return h('div',{class:'row'},h('b',{text:by[x.id]?tx(by[x.id].full):x.id}),h('span',{text:when(x.from)+(x.to?' – '+when(x.to)+' ('+tx(M.ago((x.to-x.from)/6e4))+')':T(' – ακόμη',' – still open'))})); };
  if(log){ var f=M.faults(log).slice(0,20); sec.append(h('p',{class:'sub',text:T('Μήνυμα έρχεται μόνο για ασφάλεια, ρολόγια και σύγκριση πρόγνωσης. Για τα υπόλοιπα κοίτα εδώ.','A message comes only for safety, watches and the forecast comparison. For the rest, look here.')}),h('h3',{class:'h3',text:T('Από τον φύλακα, όλο το 24ωρο','From the guard, around the clock')})); if(!f.length) sec.append(h('p',{class:'sub',text:T('Καμία βλάβη από τότε που κρατά ιστορικό.','No fault since it started keeping history.')})); f.forEach(function(x){ sec.append(row(x)); }); }
  else sec.append(h('p',{class:'sub',text:T('Το ιστορικό του φύλακα δεν είναι διαθέσιμο εδώ.','The guard’s history is not available here.')}));
  var m=mine().filter(function(x){ return x&&x.from; }).slice(0,10); sec.append(h('h3',{class:'h3',text:T('Ό,τι είδε αυτό το κινητό','What this phone saw')}));
  if(!m.length) sec.append(h('p',{class:'sub',text:T('Τίποτα ακόμη. Γράφει μόνο όσο είναι ανοιχτή αυτή η σελίδα.','Nothing yet. It records only while this page is open.')})); m.forEach(function(x){ sec.append(row(x)); }); return sec; }
function paint(){ if(!root||!S) return; var hd=M.head(S,{offline:offline(),first:first}), say=root.querySelector('.smsay'), k=hd.st+hd.t[L]+hd.sea; if(said&&!busy){ said=false; say.dataset.k=''; }
  if(say.dataset.k!==k){ say.dataset.k=k; say.className='card smsay '+hd.st; say.replaceChildren(sign(hd.st),h('div',null,h('b',{text:tx(hd.t)}),hd.sea?h('p',{text:SEA[L]}):null,hd.st==='ok'?h('p',{class:'sub',text:rest()}):null)); }
  note(offline()?T('Χωρίς σύνδεση','No connection')+(lastAt?T(' · τελευταίος έλεγχος ',' · last check ')+clock(lastAt):''):first?T('Ελέγχω…','Checking…'):T('Ζωντανά · έλεγχος ','Live · checked ')+clock(lastAt)+T(' · ξανά κάθε 1′',' · again every min'));
  var sig=JSON.stringify([S,log,mine().length,offline()]), list=root.querySelector('.smlist');
  if(list.dataset.k!==sig){ list.dataset.k=sig; var act=document.activeElement, keep=act&&list.contains(act)?(act.dataset.id?'[data-id="'+act.dataset.id+'"]':act.closest('.smrest>summary')?'.smrest>summary':null):null, op=list.querySelector('.smrest'), wasOpen=op&&op.open;
    var all=M.NODES.slice().sort(function(a,b){ return M.RANK[S[a.id].st]-M.RANK[S[b.id].st]; }), pick=function(q){ return all.filter(function(n){ return q.indexOf(S[n.id].st)>=0; }); }, A=pick(['bad','unk','warn']), G=pick(['ok','ans','note']), R=pick(['off','ext']);
    list.replaceChildren(); if(A.length) list.append(h('section',{class:'card'},h('h2',{text:T('Κοίτα πρώτα','Look at these first')}),A.map(item)));
    if(G.length) list.append(h('section',{class:'card'},h('h2',{text:T('Απαντούν','Answering')}),G.map(item)));
    list.append(h('details',{class:'card smrest',open:!!wasOpen},h('summary',{text:T('Δεν ελέγχονται αυτόματα','Not checked automatically')+' ('+R.length+')'}),R.map(item)),hist());
    if(keep){ var f=list.querySelector(keep); if(f) f.focus({preventScroll:true}); } }
  fit(); if(gl) gl.paint(); fresh(); }
/* m-sysmap-fix: το 3D τελειώνει πάνω από την κάτω μπάρα (και το κεντρικό κουμπί της), όσο ψηλή κι αν είναι η κεφαλίδα. Πλάγια οθόνη: ύψος από το CSS */
function fit(){ var st=root&&root.querySelector('.sm3d'); if(!st||st.hidden) return; if(innerHeight<=520){ st.style.height=''; return; }
  var end=innerHeight-84; document.querySelectorAll('.nav,.nav .fab').forEach(function(e){ var r=e.getBoundingClientRect(); if(r.height&&r.top>innerHeight/2&&r.top<innerHeight) end=Math.min(end,r.top); });
  var y=Math.max(320,Math.floor(end-10-(st.getBoundingClientRect().top+(window.scrollY||0))))+'px'; if(st.style.height!==y) st.style.height=y; }
function setView(v){ if(!root) return; view=v; root.querySelectorAll('.smseg button').forEach(function(b){ b.setAttribute('aria-pressed',String(b.dataset.v===v)); }); root.querySelector('.smlist').hidden=v!=='list'; var st=root.querySelector('.sm3d'); st.hidden=v!=='3d'; if(v==='3d'){ fit(); start3d(st); } else stop3d(); }
function stop3d(){ if(gl){ gl.stop(); gl=null; } }
/* ---- 3D: ετικέτες HTML πάνω από τον καμβά. Χωρίς WebGL ή χωρίς σήμα γυρίζει στη λίστα. ---- */
function start3d(box){ if(gl) return; var g=gen, fail=function(){ stop3d(); if(root){ setView('list'); B.toast(T('Το 3D δεν άνοιξε εδώ. Η λίστα δείχνει τα ίδια.','3D did not open here. The list shows the same.')); } };
  box.replaceChildren(h('p',{class:'smwait',text:T('Φορτώνει…','Loading…')})); var token=gl={stop:function(){},paint:function(){},select:function(){}};
  import('./sysmap3d.js').then(function(mod){ if(gl!==token||g!==gen||!root) return;
    var cv=h('canvas'), labs={}, fls=M.LAYERS.map(function(l){ return h('div',{class:'smfl',text:tx(l)}); }), sel=null, all=false, wide=innerWidth>innerHeight*1.05&&innerWidth>700;
    M.NODES.forEach(function(n){ labs[n.id]=h('div',{class:'smlab'},h('i'),' '+tx(n.name)); });
    var more=h('button',{type:'button',class:'btn sm','aria-pressed':'false',text:T('Και οι 7 όροφοι','All 7 floors'),onclick:function(){ all=!all; more.setAttribute('aria-pressed',String(all)); push(); }});
    var hint=h('div',{class:'smhint',text:T('Κάποια ονόματα λείπουν. Όλα στη Λίστα.','Some names are hidden. See all in List.')});
    var stage=h('div',{class:'smstage','aria-hidden':'true'},cv,fls,Object.keys(labs).map(function(k){ return labs[k]; }),hint); box.replaceChildren(stage);
    box.append(h('div',{class:'smzoom'},h('button',{type:'button',class:'iconbtn','aria-label':T('Μεγέθυνση','Zoom in'),text:'+',onclick:function(){ sc.zoom(.8); }}),h('button',{type:'button',class:'iconbtn','aria-label':T('Σμίκρυνση','Zoom out'),text:'−',onclick:function(){ sc.zoom(1.25); }})),
      h('div',{class:'smbar'},wide?null:more,h('button',{type:'button',class:'btn sm',text:T('Αρχική θέα','Reset view'),onclick:function(){ sc.home(); }})));
    var sc=mod.makeScene(cv,{wide:wide,onPick:function(id){ if(id) open(id); },onFrame:function(pos,fl){ var W=stage.clientWidth, put=[];
      /* m-sysmap-fix: κάθε όνομα ως 2 σειρές πάνω ή κάτω από τη θέση του· όποιο δεν χωρά κρύβεται αντί να πέσει πάνω σε άλλο. Πρώτα το επιλεγμένο και οι βλάβες */
      var H=stage.clientHeight, miss=0, rank=function(id){ var st=S[id].st; return id===sel?0:st==='bad'?1:st==='unk'?2:st==='warn'?3:4; };
      /* κρατημένος χώρος: κουμπιά + / − πάνω δεξιά, υπόδειξη πάνω αριστερά */
      var keep=[[W-58,0,W,112],[0,0,hint.offsetWidth+14,hint.offsetHeight+12]];
      Object.keys(pos).sort(function(a,b){ return rank(a)-rank(b)||pos[a][1]-pos[b][1]; }).forEach(function(id){ var e=labs[id], p=pos[id], o=p[3]; if(!e) return; var hide=!o||p[2]>1||(o<1&&sel); if(hide){ e.style.visibility='hidden'; return; } if(!e._w){ e._w=e.offsetWidth; e._h=e.offsetHeight-4; }
        var half=e._w/2, x=p[0], inW=x>-half&&x<W+half, cx=inW?Math.min(W-half-2,Math.max(half+2,x)):x, y0=p[1], ok=null, seen=inW&&y0>-e._h&&y0<H;
        if(seen) [0,.5,1,-.5,-1,1.5,2,-1.5].some(function(k){ var ty=y0+k*e._h; if(ty<0||ty+e._h+4>H) return false; if(keep.some(function(b){ return cx+half>b[0]&&cx-half<b[2]&&ty+e._h>b[1]&&ty<b[3]; })) return false; if(put.some(function(q){ return Math.abs(q.x-cx)<q.h+half-5&&Math.abs(q.y-ty)<e._h; })) return false; ok=ty; return true; });
        e.style.visibility=ok==null?'hidden':'visible'; if(ok==null){ if(seen&&o===1) miss++; return; } put.push({x:cx,y:ok,h:half}); e.style.transform='translate('+cx.toFixed(1)+'px,'+ok.toFixed(1)+'px) translate(-50%,0)'; });
      hint.style.visibility=miss?'visible':'hidden';
      fl.forEach(function(q,i){ var e=fls[i]; e.style.visibility=q[3]&&q[2]<1?'visible':'hidden'; e.style.transform='translate('+Math.max(8,q[0]).toFixed(1)+'px,'+q[1].toFixed(1)+'px) translate(0,6px)'; }); }});
    function push(){ var st={}; M.NODES.forEach(function(n){ var s=S[n.id].st, i=labs[n.id].firstChild; st[n.id]=s; i.className=s; i.textContent=M.SIGN[s]; labs[n.id].classList.toggle('on',n.id===sel); labs[n.id]._w=0; }); var near=null; if(sel){ near=new Set([sel]); M.EDGES.forEach(function(e){ if(e[0]===sel) near.add(e[1]); if(e[1]===sel) near.add(e[0]); }); }
      sc.set({status:st,sel:sel,near:near,all:all||wide||!!(sel&&by[sel].layer>4)}); }
    gl={stop:function(){ sc.stop(); box.replaceChildren(); },paint:push,select:function(id){ sel=id; push(); },sc:sc}; cv.addEventListener('webglcontextlost',function(){ if(gl&&gl.sc===sc) fail(); }); push();
  }).catch(function(){ if(g===gen&&root&&gl===token) fail(); }); }
function css(){ if(!document.getElementById('sysmapcss')) document.head.append(h('link',{id:'sysmapcss',rel:'stylesheet',href:'sysmap.css'})); }
function build(el){ root=h('div',{class:'page sm'},h('section',{class:'card smsay unk','aria-live':'polite'}),
    h('div',{class:'smtop'},h('span',{class:'smup sub'}),h('button',{type:'button',class:'btn sm',text:T('Έλεγξε τώρα','Check now'),onclick:function(){ logAt=0; said=true; poll(); }})),
    h('div',{class:'seg smseg'},['list','3d'].map(function(v){ return h('button',{type:'button','data-v':v,'aria-pressed':'false',text:v==='list'?T('Λίστα','List'):'3D',onclick:function(){ setView(v); }}); })),
    h('div',{class:'smlist'}),h('div',{class:'sm3d',hidden:true}));
  el.append(root); calc(); paint(); setView('list'); tick=setInterval(function(){ if(!document.hidden&&root){ calc(); paint(); } },20000); poll(); }
function net(){ if(root){ calc(); paint(); if(!offline()) poll(); } }
B.view('sysmap',{title:T('Χάρτης συστήματος','System map'),mount:function(el){ var g=++gen; first=!lastAt; css(); var wait=h('div',{class:'card empty'},h('p',{class:'sub',text:T('Φόρτωση…','Loading…')})); el.append(wait);
    B.loadScripts(['portnotes.js']).then(function(){ return B.portNotes.isAdmin(); }).then(function(y){ if(g!==gen) return; wait.remove(); if(!y){ el.append(h('div',{class:'card empty'},h('p',{text:T('Μόνο για διαχειριστές, με σύνδεση.','Admins only, signed in and online.')}))); return; } build(el); window.addEventListener('online',net); window.addEventListener('offline',net); window.addEventListener('resize',fit); }).catch(function(){ if(g===gen) wait.querySelector('p').textContent=T('Δεν φορτώθηκε.','Could not load.'); }); },
  unmount:function(){ gen++; busy=false; clearTimeout(tm); clearInterval(tick); stop3d(); root=null; sheets=[]; window.removeEventListener('online',net); window.removeEventListener('offline',net); window.removeEventListener('resize',fit); },
  resume:function(){ if(root){ calc(); paint(); poll(); } }});
B.sysmap={_open:open,_view:setView,_state:function(){ return {S:S,ans:ans,gl:gl,first:first}; }};
})();
