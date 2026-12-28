/* Alkyon 4 · «Πού ψαρεύεις σήμερα;»: ολόκληρη σελίδα που ανοίγει πρώτη (όπως η κλασική startpick.js, ίδια κλειδιά: alkyon-fprof, alkyon-fside, alkyon-askfp).
   Ακτή ή Σκάφος (κάρτες με φωτογραφία), μετά με τι ψαρεύεις. Δεν εμφανίζεται κατά την έξοδο ή αν διάλεξες «Να μη ρωτάει κάθε φορά».
   Νέος χρήστης (χωρίς alkyon-onboard και χωρίς δεδομένα): πρώτα το καλωσόρισμα, με την ίδια επιλογή μέσα. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, ls=B.ls, S=B.s;
function raw(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
var SIDE={shore:{n:T('Στεριά','Shore'),d:T('Παραλία · Βράχια · Μόλος','Beach · Rocks · Pier'),img:'alk-card-shore.jpg'},
  boat:{n:T('Βάρκα','Offshore'),d:T('Ανοιχτή θάλασσα · Βάρκα','Open sea · Boat'),img:'alk-card-boat.jpg'}};
/* εικονίδια γραμμής (ίδιο στυλ με την υπόλοιπη εφαρμογή) */
var IC={rod:'<path d="M4 20L18.5 5.5"/><path d="M18.5 5.5c1.2-1.2 2.5-.4 2.5 1v5"/><circle cx="7.5" cy="16.5" r="2.2"/><path d="M21 11.5v2.5a1.5 1.5 0 0 1-3 0"/>',
  spear:'<path d="M2 14h13"/><path d="M15 12.5h3l4 1.5-4 1.5h-3z"/><path d="M5 14v3.5M8 14v2"/><path d="M2 11.5l2.5 2.5L2 16.5"/>',
  lake:'<path d="M3 18c2 0 2-1.4 4.5-1.4S9.5 18 12 18s2.5-1.4 4.5-1.4S19 18 21 18"/><path d="M4 14l4.5-6 3 4 2.5-3 6 5"/>',
  shore:'<path d="M3 17c2.2 0 2.2-1.5 4.5-1.5S9.8 17 12 17s2.2-1.5 4.5-1.5S19 17 21 17"/><path d="M5 13l5-8"/><path d="M10 5l8 4"/>',
  boat:'<path d="M3 15h18l-2.5 4.5h-13z"/><path d="M7 15V9h7l3 6"/><path d="M10 9V5"/>'};
function svg(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(IC[k]||'')+'</svg>'; }
var METH={shore:[{p:'shore',n:T('Καλάμι','Rod'),d:T('Βυθός · Spinning · Surfcasting','Bottom · Spinning · Surfcasting'),i:'rod',th:'alk-th-shorerod.jpg'},{p:'spear',n:T('Ψαροντούφεκο','Spearfishing'),d:T('Βουτιά · Σημαδούρα · Ασφάλεια','Dive · Float · Safety'),i:'spear',th:'alk-th-spear.jpg'},{p:'lake',n:T('Φράγμα ή λίμνη','Dam or lake'),d:T('Γλυκό νερό · Χωρίς κύμα','Fresh water · No waves'),i:'lake',th:'alk-th-lake.jpg'}],
  boat:[{p:'boat',n:T('Καλάμι','Rod'),d:T('Βυθός · Συρτή · Jigging · Casting','Bottom · Trolling · Jigging · Casting'),i:'rod',th:'alk-th-boatrod.jpg'},{p:'spear',n:T('Ψαροντούφεκο','Spearfishing'),d:T('Βουτιά · Ψαροντούφεκο · Σημαδούρα','Dive · Speargun · Float · Safety'),i:'spear',th:'alk-th-spear.jpg'}]};
function cur(){ return (B.profBase||B.prof)(); }
function side(){ var p=cur(), s=raw('alkyon-fside'); if(p==='boat') return 'boat'; if(p==='shore'||p==='lake') return 'shore'; return s==='boat'?'boat':'shore'; }
function label(p,s){ return s==='boat'?(p==='boat'?T('Βάρκα, καλάμι','Offshore, rod'):T('Βάρκα, ψαροντούφεκο','Offshore, spearfishing')):(p==='lake'?T('Φράγμα ή λίμνη','Dam or lake'):p==='spear'?T('Στεριά, ψαροντούφεκο','Shore, spearfishing'):T('Στεριά, καλάμι','Shore, rod')); }
B.fishSide=side;
var CHK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', CHEV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

/* η επιλογή (κάρτες + τρόποι): χρησιμοποιείται στη σελίδα και στο καλωσόρισμα */
function picker(st,onChange,live){
  var box=h('div',{class:'spk'+(live?' splive2':'')});
  function paint(){ box.replaceChildren();
    if(live){ paintLive(); return; }
    var g=h('div',{class:'spcards',role:'radiogroup','aria-label':T('Περιβάλλον','Environment')});
    ['shore','boat'].forEach(function(k){ var x=SIDE[k], on=st.s===k;
      g.append(h('button',{type:'button',class:'spcard'+(on?' on':''),role:'radio','aria-checked':String(on),onclick:function(){ st.s=k; if(!METH[k].some(function(m){ return m.p===st.p; })) st.p=METH[k][0].p; paint(); onChange&&onChange(); }},
        h('span',{class:'spimg',style:{backgroundImage:'url('+x.img+')'}}),h('span',{class:'spshade'}),on?h('span',{class:'spchk',html:CHK}):null,
        h('span',{class:'spcap'},h('span',{class:'spic',html:svg(k)}),h('b',{text:x.n}),h('small',{text:x.d})))); });
    var l=h('div',{class:'spmeth',role:'radiogroup','aria-label':T('Με τι ψαρεύεις','How you fish')});
    METH[st.s].forEach(function(m){ var on=st.p===m.p;
      l.append(h('button',{type:'button',class:'sprow'+(on?' on':''),role:'radio','aria-checked':String(on),onclick:function(){ st.p=m.p; paint(); onChange&&onChange(); }},
        (m.th?h('span',{class:'spmi sph',style:{backgroundImage:'url('+m.th+')'}}):h('span',{class:'spmi',html:svg(m.i)})),h('span',{class:'tx'},h('b',{text:m.n}),h('small',{text:m.d})),h('span',{class:'sprad',html:on?CHK:''}))); });
    box.append(g,h('h3',{class:'sph3',text:T('Με τι ψαρεύεις;','How are you fishing?')}),l); }
  /* 28/11/2026 (πρωτότυπο): στην καθημερινή Αρχική χωρίς φωτογραφίες: Ακτή | Σκάφος σε διακόπτη και κάθε τρόπος με εικονίδιο
     και ένα στοιχείο της μέρας από την πρόγνωση (χωρίς πρόγνωση: η περιγραφή όπως πριν). Οι φωτογραφίες μένουν στο καλωσόρισμα. */
  function pick(k){ st.s=k; if(!METH[k].some(function(m){ return m.p===st.p; })) st.p=METH[k][0].p; paint(); onChange&&onChange(); }
  function paintLive(){
    var g=h('div',{class:'spseg',role:'radiogroup','aria-label':T('Περιβάλλον','Environment')});
    ['shore','boat'].forEach(function(k){ var on=st.s===k;
      g.append(h('button',{type:'button',class:on?'on':'',role:'radio','aria-checked':String(on),onclick:function(){ pick(k); }},h('span',{class:'spic',html:svg(k)}),h('b',{text:SIDE[k].n}))); });
    var l=h('div',{class:'spmeth',role:'radiogroup','aria-label':T('Με τι ψαρεύεις','How you fish')});
    METH[st.s].forEach(function(m){ var on=st.p===m.p, f=fact(m.p,st.s);
      l.append(h('button',{type:'button',class:'sprow'+(on?' on':''),role:'radio','aria-checked':String(on),onclick:function(){ st.p=m.p; paint(); onChange&&onChange(); }},
        h('span',{class:'spmi',html:svg(m.i)}),h('span',{class:'tx'},h('b',{text:m.n}),f?h('small',{class:'spfact'+(f.bad?' bad':''),text:f.t}):h('small',{text:m.d})),h('span',{class:'sprad',html:on?CHK:''}))); });
    box.append(g,h('h3',{class:'sph3',text:T('Με τι ψαρεύεις;','How are you fishing?')}),l); }
  paint(); return box;
}
function brand(){ return h('div',{class:'spbrand'},h('img',{src:'../icon-192.png',alt:'',width:'44',height:'44'}),h('span',null,h('b',{text:'Alkyon'}),h('small',{text:T('ΨΑΡΕΜΑ ΣΤΗ ΣΩΣΤΗ ΣΤΙΓΜΗ','KNOW THE MOMENT')}))); }
function cover(on){ document.documentElement.classList.toggle('pre-pick',!!on); document.documentElement.classList.toggle('pg-open',!!on); }

var spClose=null; /* 29/11/2026: το «κλείσιμο» της ανοιχτής αρχικής ερώτησης, για το φύλλο «Γιατί» */
B.startPick=function(){ try{ sessionStorage.setItem('alkyon-sp-seen','1'); }catch(e){}
  if(document.querySelector('.sppage')) return;
  var st={s:side(),p:cur()}, prev=document.activeElement;
  var ask=h('input',{type:'checkbox',checked:raw('alkyon-askfp')==='0'}), go=h('button',{class:'spgo',type:'button'});
  /* 1.12.15: η φωτογραφία ακολουθεί την επιλογή (ακτή / σκάφος / ψαροντούφεκο) */
  function heroImg(){ return st.p==='spear'?'alk-hero-spear.jpg':st.s==='shore'?'alk-card-shore.jpg':'alk-hero-boat.jpg'; }
  /* home-action (1.14.185, §9, Dinos 7/12 10:48): το κύριο κουμπί είναι η μία κύρια ενέργεια της Αρχικής (homeAct): «Άνοιξε σημείο» αν υπάρχει σημείο της μέρας,
     «Βρες σημείο» αν η μέρα είναι μέσα στα όρια χωρίς σημείο, αλλιώς «Συνέχεια» όπως πριν. Πάντα αποθηκεύει και την επιλογή Ακτή/Σκάφος/τρόπου. */
  var act=null;
  function lab(){ act=homeAct(st.p); var tx=!act?T('Συνέχεια · ','Continue · ')+label(st.p,st.s):act.k==='find'?(act.tom?T('Βρες σημείο για αύριο','Find a spot for tomorrow'):T('Βρες σημείο για σήμερα','Find a spot for today')):act.k==='bs'?T('Άνοιξε σημείο ','Open spot ')+act.n:T('Άνοιξε σημείο · ','Open spot · ')+act.n;
    go.replaceChildren(h('span',{text:tx}),h('i',{html:CHEV})); go.classList.toggle('act',!!act); go.setAttribute('data-act',act?act.k:'go'); try{ var hi=pg&&pg.querySelector('.sphero'); if(hi&&!hi.classList.contains('day')) hi.style.backgroundImage='url('+heroImg()+')'; }catch(e){} }
  /* 1.12.22: το «πίσω» του κινητού κλείνει τη σελίδα χωρίς αλλαγή (όπως το «Παράλειψη»), αντί να βγάζει από την εφαρμογή ή τη σελίδα.
     Μπαίνει μία εγγραφή στο ιστορικό· αν κλείσει με κουμπί, την αφαιρούμε εμείς (δεν αλλάζει η διεύθυνση, άρα δεν μπλέκει με την πλοήγηση). */
  function title(){ return h('div',{class:'sptitle'},h('p',{class:'sphi',text:hello()}),(function(){ var c=todayChip(); return c?[c,h('h1',{text:T('Πού ψαρεύεις σήμερα;','Where are you fishing today?')})]:[h('h1',{text:T('Πού ψαρεύεις σήμερα;','Where are you fishing today?')}),h('p',{text:T('Διάλεξε πού και πώς ψαρεύεις','Choose where and how you fish')})]; })()); }
  var hist=false, gone=false;
  function onPop(){ if(!hist) return; hist=false; close(true); }
  function close(fromPop){ if(gone) return; gone=true; if(spClose===close) spClose=null; pg.classList.add('out'); cover(false); document.removeEventListener('keydown',key); setTimeout(function(){ pg.remove(); window.removeEventListener('popstate',onPop); },260); try{ prev&&prev.focus&&prev.focus(); }catch(e){}
    if(fromPop!==true&&hist){ hist=false; try{ if(history.state&&history.state.spk) history.back(); }catch(e){} } }
  function key(e){ if(e.key==='Escape') close(); }
  spClose=close;
  go.addEventListener('click',function(){ var a=act; put('alkyon-fside',st.s); put('alkyon-fprof',st.p); put('alkyon-fprof-done','1'); put('alkyon-askfp',ask.checked?'0':'1'); B.emit('store','alkyon-fprof'); close();
    if(a) setTimeout(function(){ try{ if(a.k==='find'){ if(B.bestSpots&&B.bestSpots.go){ if(a.pt) B.bestSpots.go(+a.pt.lat,+a.pt.lon); else B.bestSpots.go(); } else location.hash='#map'; }
      else if(B.mapGo) B.mapGo(a.lat,a.lon,14,null,{lab:a.n,sea:true}); else location.hash='#map'; }catch(e){} },300); });
  var pg=h('div',{class:'sppage',role:'dialog','aria-modal':'true','aria-label':T('Πού ψαρεύεις σήμερα;','Where are you fishing today?')},
    h('div',{class:'sphero',style:{backgroundImage:'url('+heroImg()+')'}},h('span',{class:'spheroshade'}),
      h('button',{class:'spskip',type:'button',text:T('Παράλειψη','Skip'),title:T('Κλείσιμο χωρίς αλλαγή: θα ξαναρωτήσει την επόμενη φορά','Close without changes: it will ask again next time'),onclick:close}),brand(),
      title()),
    h('div',{class:'spbody'},picker(st,lab,false),
      h('label',{class:'spask'},ask,h('span',{class:'spbox',html:CHK}),h('span',{text:T('Να μη ρωτάει κάθε φορά','Don’t ask every time')})),
      /* 28/11/2026: «Συνέχεια» και «Αλλαγή αργότερα» σε μία κάτω μπάρα με φόντο, μέσα στην ασφαλή ζώνη· τίποτα δεν κρύβεται πίσω από το κουμπί */
      h('div',{class:'spbar'},go,h('p',{class:'spfoot',text:T('Αλλαγή αργότερα: Προφίλ › Τύπος ψαρέματος','Change later: Profile › Fishing type')}))));
  /* 1.12.20: με φωτεινό θέμα η είσοδος ταιριάζει με την εφαρμογή: η φωτογραφία μένει πάνω, από κάτω ανοιχτό φόντο και λευκές κάρτες */
  if(isLight()) pg.classList.add('splight');
  /* «η μέρα σου» πάνω (αν υπάρχει πρόγνωση): ο τίτλος πάει κάτω και στο σκοτεινό θέμα, η επιλογή χωρίς φωτογραφίες */
  function upgrade(){ try{ if(pg.classList.contains('spdayon')) return true; var dh=dayHero(); if(!dh) return false;
      var he=pg.querySelector('.sphero'), body=pg.querySelector('.spbody'), old=pg.querySelector('.sptitle'), k=pg.querySelector('.spk');
      he.classList.add('day'); he.style.backgroundImage='none'; he.insertBefore(dh,he.firstChild); pg.classList.add('spdayon');
      if(old) old.remove(); body.insertBefore(title(),body.firstChild); if(k) k.replaceWith(picker(st,lab,true)); lab(); return true; }catch(e){ return false; } }
  if(isLight()){ var ttl=pg.querySelector('.sptitle'), bd=pg.querySelector('.spbody'); if(ttl&&bd) bd.insertBefore(ttl,bd.firstChild); }
  if(!upgrade()&&B.fcBg){ /* παλιά ή καθόλου πρόγνωση: φέρνει νέα στο παρασκήνιο· όταν έρθει, η σελίδα γίνεται «η μέρα σου» */
    B.fcBg().then(function(c){ if(c&&!gone) upgrade(); }); }
  lab(); cover(true); document.body.append(pg); document.addEventListener('keydown',key);
  /* 1.12.28: η εγγραφή στο ιστορικό μπαίνει στο πρώτο άγγιγμα της σελίδας, όχι με το άνοιγμα.
     Το Chrome σημαδεύει ως «παρακάμψιμη» μια σελίδα που προσθέτει εγγραφή χωρίς άγγιγμα του χρήστη, και το history.back()
     την προσπερνά: με «Συνέχεια» χωρίς άλλο πάτημα (π.χ. Σκάφος, καλάμι που είναι ήδη επιλεγμένα) έβγαινε στην αρχική του Chrome. */
  function arm(){ if(hist||gone) return; try{ history.pushState({spk:1},''); hist=true; window.addEventListener('popstate',onPop); }catch(e){} }
  pg.addEventListener('pointerdown',arm,true); pg.addEventListener('keydown',arm,true);
};
function isLight(){ var r=document.documentElement, t=r.getAttribute('data-theme'); if(r.classList.contains('night')) return false; if(t==='light'||t==='sun') return true; if(t==='dark') return false; try{ return !matchMedia('(prefers-color-scheme: dark)').matches; }catch(e){ return false; } }
/* 1.12.15: χαιρετισμός και «σήμερα» από την τελευταία πρόγνωση (χωρίς δίκτυο, από το κινητό) */
function hello(){ var hr=new Date().getHours(), g=hr<5?T('Καλή νύχτα','Good night'):hr<12?T('Καλημέρα','Good morning'):hr<18?T('Καλησπέρα','Good afternoon'):T('Καλό βράδυ','Good evening');
  var nm=''; try{ var s=B.cloud&&B.cloud.session&&B.cloud.session(); nm=s&&(s.name||'').trim().split(/\s+/)[0]||''; }catch(e){} return nm?g+', '+nm:g; }
/* 28/11/2026 (πρωτότυπο): η πάνω εικόνα = η μέρα σου. Ο βαθμός ψαρέματος ώρα-ώρα για το σημείο της πρόγνωσης, με τη νύχτα,
   την καλύτερη ώρα (πορτοκαλί), τις ώρες εκτός ορίων ασφαλείας (κόκκινη βάση) και το «τώρα». Από την πρόγνωση που είναι ήδη στο κινητό:
   χωρίς δίκτυο, παντού (ακτή ή ανοιχτά). Χωρίς πρόσφατη πρόγνωση (12 ώρες): μένει η φωτογραφία. */
/* 28/11/2026: πρόγνωση έως 24 ωρών (ήταν 12)· έχει 7 μέρες, άρα και η χθεσινή έχει τη σημερινή μέρα ώρα-ώρα */
var FC_MAX=24*3600e3;
/* στάδιο 8 (ζώνες ώρας): «τώρα» στην ώρα του σημείου της πρόγνωσης (fc.tz, λεπτά από UTC), όχι της συσκευής. Οι ώρες d.hours[].hr είναι τοπικές του σημείου·
   αν το κινητό είναι σε άλλη ζώνη (ταξίδι, σημείο σε άλλη χώρα), το «τώρα», οι περασμένες ώρες και το «σήμερα» μένουν σωστά. Χωρίς fc.tz: η ώρα της συσκευής, όπως πριν. */
function pNow(){ try{ var c=ls.get('alkyon-fc7',null), tz=c&&c.fc&&c.fc.tz; if(typeof tz==='number'&&isFinite(tz)) return new Date(Date.now()+(tz+new Date().getTimezoneOffset())*60000); }catch(e){} return new Date(); }
function fcPt(c){ try{ if(!c) return null; if(c.id==='gps'){ var q=B.lastPos&&B.lastPos(); return q&&typeof q.lat==='number'?{lat:q.lat,lon:q.lon,name:''}:null; }
  var pl=(ls.get('alkyon-places',[])||[]).filter(function(x){ return x&&x.id===c.id; })[0]; return pl&&typeof pl.lat==='number'?pl:null; }catch(e){ return null; } }
/* m-dam-fc: πρόγνωση φράγματος (χωρίς κύμα) δεν προτείνει ώρα ή «καλή θάλασσα» για σκάφος, ακτή, ψαροντούφεκο· μόνο για λίμνη */
function C7(p){ var c=ls.get('alkyon-fc7',null), lk=(p||(B.prof&&B.prof()))==='lake'; if(!c||!c.fc||!B.damFcOk) return c; if(!B.damFcOk(c,!lk)) return null; if(!c.fc.dam) return c;
  var pl=fcPt(c), dm=pl&&B.damPl(pl); return dm&&B.fcDamReady&&B.fcDamReady(c.fc,dm)?c:null; } /* και στη λίμνη: ώρες μόνο μέσα στο ωράριο */
function dayData(p){ var c=C7(p); if(!c||!c.fc||!c.fc.days||Date.now()-(c.t||0)>FC_MAX) return null;
  var d0=pNow(), td=d0.getFullYear()+'-'+B.pad(d0.getMonth()+1)+'-'+B.pad(d0.getDate()), d=c.fc.days.filter(function(x){ return x.date===td; })[0], tom=false; if(!d) return null;
  if(!d.safe&&d.why==='night'){ var d2=c.fc.days[c.fc.days.indexOf(d)+1]; if(!d2) return null; d=d2; tom=true; }
  if(!d.hours||d.hours.length<12) return null; return {d:d,tom:tom,t:c.t||0}; }
/* ένα στοιχείο της μέρας για κάθε τρόπο ψαρέματος (από την πρόγνωση στο κινητό· τίποτα αν λείπει) */
function fact(p,side){ try{ var dd=dayData(p); if(!dd) return null; var d=dd.d, U=window.AlkyonUnits, now=pNow(), nh=dd.tom?(d.win?d.win.s:10):now.getHours();
  var wind=d.avgWind!=null?(U&&U.windP?U.windP(d.avgWind).join(' '):Math.round(d.avgWind)+' kn'):null, wave=d.avgWave!=null?B.num(d.avgWave,1)+' m':null;
  var L=B.limits?B.limits():null, ow=false, oi=false; if(L) d.hours.forEach(function(q){ if(q.hr<nh) return; if(q.wave!=null&&q.wave>L.wave) ow=true; if(q.wind!=null&&q.wind>L.wind) oi=true; });
  var over=ow||oi, overT=(ow&&oi?T('Κύμα και άνεμος','Waves and wind'):ow?T('Κύμα','Waves'):T('Άνεμος','Wind'))+T(' πάνω από τα όριά σου',' above your limits')+(dd.tom?T(' αύριο',' tomorrow'):'');
  /* 28/11/2026: ο άνεμος είναι του σημείου της πρόγνωσης (συνήθως θάλασσα), όχι της λίμνης· το γράφει ρητά */
  if(p==='lake') return wind?{t:T('Άνεμος σημείου πρόγνωσης ','Wind at forecast point ')+wind+(dd.tom?T(' αύριο',' tomorrow'):'')}:null;
  if(p==='spear'){ var pl=fcPt(ls.get('alkyon-fc7',null));
    var v=pl&&B.clarityEst?B.clarityEst(pl.lat,pl.lon,d.date,B.pad(nh)+':00'):null;
    var lv=v==null?null:v>=15?T('πολύ καλή','very good'):v>=10?T('καλή','good'):v>=6?T('μέτρια','fair'):T('κακή','poor'), /* ίδια όρια με την κάρτα διαύγειας (clarity.js) */ t=[lv?T('Διαύγεια ','Visibility ')+lv:null,wave?T('κύμα ','waves ')+wave:null].filter(Boolean).join(' · '); if(!t) return null; t=t.charAt(0).toUpperCase()+t.slice(1);
    return over?{t:overT,bad:true}:{t:t}; }
  if(!d.safe||!d.win) return {t:dd.tom?T('Αύριο εκτός ορίων ασφαλείας σου','Tomorrow outside your safety limits'):T('Εκτός ορίων ασφαλείας σου','Outside your safety limits'),bad:true};
  var past=!dd.tom&&d.win.e<now.getHours(), t2=past?T('Η καλύτερη ώρα πέρασε','Best time has passed'):(dd.tom?T('Αύριο: καλύτερη ώρα ','Tomorrow: best time '):T('Καλύτερη ώρα ','Best time '))+B.pad(d.win.s)+':00–'+B.pad((d.win.e+1)%24)+':00';
  if(side==='boat') return over?{t:overT,bad:true}:{t:t2+(wave?T(' · κύμα ',' · waves ')+wave:'')};
  return {t:t2+(wave?T(' · κύμα ',' · waves '):'')+(wave||'')}; }catch(e){ return null; } } /* 28/11/2026: και στην ακτή το κύμα (όπως στο σκάφος), χωρίς σήμανση ορίων σκάφους */
/* διάρκεια πολιτικού λυκόφωτος σε λεπτά (από την ανατολή/δύση του ηλίου, 90,833°, ως τις 96°)· ίδιοι τύποι με το sunMoon του forecast.js */
function civilMin(date,lat){ return sunMin(date,lat,96); }
/* λεπτά από την ανατολή/δύση (90,833°) ως το ύψος z (96 = −6° λυκόφως, 84 = +6° τέλος χρυσής ώρας) */
function sunMin(date,lat,z0){ try{ var a=date.split('-').map(Number), n=Math.floor((Date.UTC(a[0],a[1]-1,a[2],12)-Date.UTC(a[0],0,0))/864e5), g=2*Math.PI/365*(n-1), la=lat*Math.PI/180;
  var dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  var Hh=function(z){ var c=Math.cos(z*Math.PI/180)/(Math.cos(la)*Math.cos(dec))-Math.tan(la)*Math.tan(dec); return Math.acos(Math.max(-1,Math.min(1,c)))*180/Math.PI; };
  var v=4*Math.abs(Hh(z0)-Hh(90.833)); return isFinite(v)&&v>0&&v<120?v:0; }catch(e){ return 0; } }
var SUNI={rise:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M6.3 14.5a5.8 5.8 0 0 1 11.4 0"/><path d="M12 3v5M9.5 5.5 12 3l2.5 2.5"/></svg>',
  set:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M6.3 14.5a5.8 5.8 0 0 1 11.4 0"/><path d="M12 8V3M9.5 5.5 12 8l2.5-2.5"/></svg>'};
function dayHero(){ var dd=dayData(); if(!dd) return null; var d=dd.d, hs=d.hours, W=400, H=100;
  /* κλίμακα από τη μέρα (όχι 0–100), για να φαίνεται πού ανεβαίνει· όπως η καμπύλη της Πρόγνωσης */
  var sc=hs.map(function(q){ return q.score||0; }), lo=Math.max(0,Math.min.apply(null,sc)-10), hi=Math.min(100,Math.max.apply(null,sc)+6); if(hi-lo<30) hi=Math.min(100,lo+30);
  var x=function(hr){ return W*(hr+0.5)/24; }, y=function(v){ return H-6-(H-30)*Math.max(0,Math.min(1,((v||0)-lo)/(hi-lo))); };
  var pts=hs.map(function(q){ return [x(q.hr),y(q.score)]; }), p='M0,'+pts[0][1]+' L'+pts[0][0]+','+pts[0][1];
  for(var i=0;i<pts.length-1;i++){ var a=pts[i-1]||pts[i], b=pts[i], c=pts[i+1], e=pts[i+2]||c;
    p+=' C'+(b[0]+(c[0]-a[0])/6).toFixed(1)+','+(b[1]+(c[1]-a[1])/6).toFixed(1)+' '+(c[0]-(e[0]-b[0])/6).toFixed(1)+','+(c[1]-(e[1]-b[1])/6).toFixed(1)+' '+c[0].toFixed(1)+','+c[1].toFixed(1); }
  p+=' L'+W+','+pts[pts.length-1][1];
  var svg=S('svg',{viewBox:'0 0 '+W+' '+H,preserveAspectRatio:'none',class:'spdayc'}), r=(d.rise||360)/60, sn=(d.set||1080)/60;
  /* 28/11/2026: πολιτικό λυκόφως (ήλιος 6° κάτω από τον ορίζοντα) πριν την ανατολή και μετά τη δύση, ως πιο ανοιχτή ζώνη· χωρίς γεωγρ. πλάτος μόνο νύχτα όπως πριν */
  var pt=fcPt(ls.get('alkyon-fc7',null)), tw=pt&&d.rise!=null&&d.set!=null?civilMin(d.date,pt.lat)/60:0, r0=Math.max(0,r-tw), s1=Math.min(24,sn+tw);
  svg.append(S('rect',{x:0,y:0,width:W*r0/24,height:H,class:'n'}),S('rect',{x:W*s1/24,y:0,width:W*(24-s1)/24,height:H,class:'n'}));
  /* πρωτότυπο: χρώματα αυγής/σούρουπου. «Μπλε ώρα» = πολιτικό λυκόφως (−6° ως ανατολή/δύση), «χρυσή ώρα» = ήλιος ως +6°.
     Το πλάτος κάθε χρώματος = πόση ώρα κρατά εκείνη τη μέρα σε εκείνο το σημείο */
  var gd=pt&&tw>0?sunMin(d.date,pt.lat,84)/60:0;
  if(tw>0){ var gid='spg'+Math.random().toString(36).slice(2,7), tot=tw+gd, f=tw/tot;
    var mk=function(id,rev){ var g=S('linearGradient',{id:id,x1:rev?1:0,y1:0,x2:rev?0:1,y2:0});
      [[0,'#1b1d4a',.0],[f*.45,'#4a3f8f',.42],[f*.85,'#c85a86',.5],[f,'#ff7a50',.55],[f+(1-f)*.45,'#ffab4a',.42],[1,'#ffd27a',0]].forEach(function(q){ g.appendChild(S('stop',{offset:q[0].toFixed(3),'stop-color':q[1],'stop-opacity':q[2]})); }); return g; };
    svg.append(S('defs',null,mk(gid+'a',false),mk(gid+'b',true)),
      S('rect',{x:W*r0/24,y:0,width:W*tot/24,height:H,fill:'url(#'+gid+'a)'}),
      S('rect',{x:W*(sn-gd)/24,y:0,width:W*tot/24,height:H,fill:'url(#'+gid+'b)'})); }
  /* καλύτερη ώρα: πράσινη ζώνη με έντονο περίγραμμα (όχι πορτοκαλί γέμισμα), ώστε να μη μπερδεύεται με τα χρώματα του σούρουπου */
  svg.append(S('path',{d:p+' L'+W+','+H+' L0,'+H+' Z',class:'a'}),S('path',{d:p,class:'l'}));
  /* 28/11/2026: ώρες εκτός ορίων ασφαλείας: αχνή κόκκινη σκίαση σε όλο το ύψος + η κόκκινη βάση */
  var ru=[]; hs.forEach(function(q){ if(q.safe!==false) return; var l=ru[ru.length-1]; if(l&&l[1]===q.hr) l[1]=q.hr+1; else ru.push([q.hr,q.hr+1]); }); /* συνεχόμενες ώρες = ένα κομμάτι (χωρίς γραμμές ανάμεσα) */
  ru.forEach(function(g){ svg.append(S('rect',{x:W*g[0]/24,y:0,width:W*(g[1]-g[0])/24,height:H,class:'ub'}),S('rect',{x:W*g[0]/24,y:H-3,width:W*(g[1]-g[0])/24,height:3,class:'u'})); });
  /* 28/11/2026: οι ώρες που πέρασαν πιο αχνές (σήμερα), για να πηγαίνει το μάτι σε όσα έρχονται */
  if(!dd.tom){ var n0=pNow(), nx=W*(n0.getHours()+n0.getMinutes()/60)/24; if(nx>0) svg.appendChild(S('rect',{x:0,y:0,width:nx,height:H,class:'past'})); }
  /* 28/11/2026: για αναγνώστη οθόνης το γράφημα είναι μία εικόνα με περίληψη (αντί για κρυφό) */
  var hm=function(v){ var m=Math.round(v*60); return B.pad(Math.floor(m/60)%24)+':'+B.pad(m%60); }, nq=dd.tom?null:hs.filter(function(q){ return q.hr===pNow().getHours(); })[0];
  var sum=[(dd.tom?T('Βαθμός ψαρέματος ώρα-ώρα, αύριο','Hourly fishing score, tomorrow'):T('Βαθμός ψαρέματος ώρα-ώρα, σήμερα','Hourly fishing score, today')),
    d.safe&&d.win?T('καλύτερη ώρα ','best time ')+B.pad(d.win.s)+':00–'+B.pad((d.win.e+1)%24)+':00'+(d.best!=null?T(', βαθμός ',', score ')+d.best:''):null,
    nq?(nq.safe===false?T('τώρα εκτός ορίων ασφαλείας','now outside safety limits'):T('τώρα ','now ')+Math.round(nq.score||0)):null,
    d.rise!=null&&d.set!=null?T('ανατολή ','sunrise ')+hm(r)+T(', δύση ',', sunset ')+hm(sn):null].filter(Boolean).join('. ')+'.';
  var box=h('div',{class:'spday',role:'img','aria-label':sum},svg), pc=function(v){ return (v*100).toFixed(2)+'%'; };
  /* 28/11/2026: πότε ήρθε η πρόγνωση, πάνω αριστερά· πορτοκαλί όταν είναι πάνω από 6 ώρες παλιά (η Αρχική τη δέχεται έως 24 ώρες) */
  if(dd.t){ var ag=(Date.now()-dd.t)/36e5, tt=new Date(dd.t), old=ag>6;
    box.appendChild(h('span',{class:'spdayage'+(old?' old':''),text:old?T('Πρόγνωση πριν ','Forecast ')+Math.floor(ag)+T(' ώρες',' h ago'):T('Πρόγνωση ','Forecast ')+B.pad(tt.getHours())+':'+B.pad(tt.getMinutes())})); }
  /* 28/11/2026: στον άξονα η ώρα ανατολής και δύσης (με εικονίδιο)· οι 06/18 φεύγουν όταν είναι κοντά τους (< 2,5 ώρες) */
  var sunT=d.rise!=null&&d.set!=null?[[r,'rise'],[sn,'set']]:[];
  [6,12,18].forEach(function(t){ if(sunT.some(function(q){ return Math.abs(q[0]-t)<2.5; })) return; box.appendChild(h('span',{class:'spdayt',style:{left:pc(t/24)},text:B.pad(t)})); });
  sunT.forEach(function(q){ var m=Math.round(q[0]*60); box.appendChild(h('span',{class:'spdayt sun '+q[1],style:{left:pc(q[0]/24)}},h('i',{html:SUNI[q[1]]}),h('span',{text:B.pad(Math.floor(m/60)%24)+':'+B.pad(m%60)}))); });
  /* 28/11/2026: χωρίς ετικέτα ωρών στο γράφημα: η καλύτερη ώρα γράφεται ακριβώς από κάτω (βαθμός, τρόποι) */
  /* 28/11/2026: καλύτερη ώρα = πράσινη κουκκίδα πάνω στην κορυφή της καμπύλης (χωρίς ζώνη) */
  if(d.safe&&d.win){ var qb=null; hs.forEach(function(q){ if(q.hr>=d.win.s&&q.hr<=d.win.e&&(!qb||(q.score||0)>(qb.score||0))) qb=q; });
    if(qb) box.appendChild(h('span',{class:'spdayb',style:{left:pc((qb.hr+0.5)/24),top:pc(y(qb.score)/H)}})); }
  if(!dd.tom){ var n=pNow(), nh=n.getHours()+n.getMinutes()/60, q0=hs.filter(function(q){ return q.hr===n.getHours(); })[0];
    if(q0){ box.append(h('span',{class:'spdayn',style:{left:pc(nh/24)}}),h('span',{class:'spdayd',style:{left:pc(nh/24),top:pc(y(q0.score)/H)}}),h('span',{class:'spdaynl'+(nh>19?' r':''),style:{left:pc(nh/24),top:pc(y(q0.score)/H)},text:q0.safe===false?T('τώρα · εκτός ορίων','now · outside limits'):T('τώρα ','now ')+Math.round(q0.score||0)})); } }
  else box.appendChild(h('span',{class:'spdaytag',text:T('Αύριο','Tomorrow')}));
  return box; }
function todayChip(){ try{ var c=C7(); if(!c||!c.fc||!c.fc.days||Date.now()-(c.t||0)>FC_MAX) return null;
  var d0=pNow(), td=d0.getFullYear()+'-'+B.pad(d0.getMonth()+1)+'-'+B.pad(d0.getDate()), d=c.fc.days.filter(function(x){ return x.date===td; })[0]; if(!d) return null;
  /* 1.14.19: το βράδυ δεν μένουν ώρες φωτός σήμερα (why='night'): δεν είναι «εκτός ορίων», δείχνει το αύριο */
  var lab=T('Σήμερα','Today'); if(!d.safe&&d.why==='night'){ var i0=c.fc.days.indexOf(d), d2=c.fc.days[i0+1]; if(!d2) return null; d=d2; lab=T('Αύριο','Tomorrow'); }
  /* 28/11/2026: ο αριθμός είναι ο καλύτερος βαθμός της μέρας (το «τώρα» είναι στο γράφημα): το λέει ρητά */
  var lab2=lab===T('Σήμερα','Today')?T('Καλύτερο σήμερα','Today’s best'):T('Αύριο: καλύτερο','Tomorrow’s best');
  var pl=(ls.get('alkyon-places',[])||[]).filter(function(x){ return x&&x.id===c.id; })[0], nm=pl&&B.fcpIs&&B.fcpIs(pl)?B.fcpLabel(pl):pl&&pl.name?pl.name:'', U=window.AlkyonUnits; if(B.EN){ /* m-fcpoint */ nm=({'Σημείο χάρτη':'Map point','Η θέση μου':'My location','Έξοδος τώρα':'Trip now'})[nm]||nm; } /* 1.14.17: όχι «Spot χάρτη» */
  var wx=[d.avgWind!=null?(U&&U.windP?U.windP(d.avgWind).join(' '):Math.round(d.avgWind)+' kn'):'',d.avgWave!=null?B.num(d.avgWave,1)+' m':''].filter(Boolean).join(' · ');
  var an=d.safe?dayAnswer():null;
  var past=lab===T('Σήμερα','Today')&&d.win&&d.win.e<d0.getHours(), ch=h('div',{class:'sptoday'+(d.safe?'':' bad')},
    h('span',{class:'stsc',text:d.safe&&d.best!=null?String(d.best):'!'}),
    h('span',{class:'sttx'},h('i',{class:'stlab',text:T('Βαθμός','Fishing score')}) /* 28/11/2026: «Βαθμός» στα ελληνικά, για να χωρά «Καλύτερο σήμερα · σημείο» σε μία γραμμή */,h('b',{text:(d.safe&&d.best!=null?lab2:lab)+(nm?' · '+nm:'')}),h('small',{text:d.safe&&d.win?(past?T('η καλύτερη ώρα πέρασε','the best time has passed'):T('καλύτερη ώρα ','best time ')+B.pad(d.win.s)+':00–'+B.pad((d.win.e+1)%24)+':00')+(an&&an.lv?' · '+T('βεβαιότητα ','confidence ')+an.lvn:(wx?' · '+wx:'')):T('εκτός ορίων ασφαλείας σου','outside your safety limits')+(wx?' · '+wx:'')})));
  /* στάδιο 3: η Αρχική χωρά ακριβώς στην οθόνη (360×640, 390×844), οπότε η «απάντηση» δεν προσθέτει γραμμές: η βεβαιότητα μπαίνει στη γραμμή του βαθμού
     (στη θέση ανέμου/κύματος, που φαίνονται ήδη στους τρόπους ψαρέματος) και το «Γιατί» με το σημείο σου ανοίγουν με πάτημα στον βαθμό. */
  /* phase-i-home 1.14.198 (Φάση I, Dinos 8/12 07:23 «Ναι σε όλα»): το «Γιατί» φαίνεται χωρίς πάτημα, σε μία γραμμή κάτω από τον βαθμό (▲/▼ οι μεγαλύτεροι παράγοντες)·
     το πάτημα ανοίγει όπως πριν βεβαιότητα, γιατί και σημείο */
  var wr=an&&an.rows.filter(function(r){ return /\bwhy\b/.test(r.className); })[0];
  if(wr){ var wl=h('span',{class:'stwhy'}); wr.childNodes.forEach(function(n,i){ var x=n.cloneNode(true); if(i===0&&x.tagName==='I') x.textContent=T('Γιατί: ','Why: '); wl.append(x); }); ch.querySelector('.sttx').append(wl); }
  if(an&&an.rows.length){ ch.classList.add('tap'); ch.setAttribute('role','button'); ch.setAttribute('tabindex','0'); ch.setAttribute('aria-label',T('Γιατί αυτός ο βαθμός','Why this score'));
    ch.append(h('i',{class:'stgo','aria-hidden':'true',text:'›'}));
    var op=function(e){ if(e&&e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ') return; if(e) e.preventDefault(); answerSheet(an); }; ch.addEventListener('click',op); ch.addEventListener('keydown',op); }
  return ch; }catch(e){ return null; } }
function answerSheet(an){ var body=h('div',{class:'spans sheet-ans'},an.rows.map(function(r){ return r.cloneNode(true); }),
    h('p',{class:'sub',text:T('Βεβαιότητα: από την πληρότητα των δεδομένων, πόσο μακριά είναι η μέρα και αν συμφωνούν τα μοντέλα καιρού. Γιατί: οι μεγαλύτεροι παράγοντες στην καλύτερη ώρα. Σημείο: από τα δικά σου ψάρια με παρόμοιο άνεμο, στη συσκευή σου· αλλιώς το κορυφαίο κοντινό από τα «Καλύτερα σημεία» της μέρας (βαθμός τόπου, όχι από τα ψάρια σου).','Confidence: from data completeness, how far ahead the day is and whether the weather models agree. Why: the biggest factors at the best time. Spot: from your own catches in similar wind, on your device; otherwise the top nearby «Best spots» result for the day (place score, not from your catches).')}));
  /* 29/11/2026 (Dinos): μετά το «Γιατί» η αρχική ερώτηση δεν μένει ανοιχτή: κλείνει όπως το «Παράλειψη» (χωρίς να αποθηκεύσει επιλογή) και ανοίγει η Πρόγνωση */
  B.sheet({title:T('Γιατί αυτός ο βαθμός','Why this score'),body:body,cls:'onsp',onclose:function(){ var c=spClose; if(!c) return; c(); setTimeout(function(){ location.hash='#forecast'; },320); }}); }
/* στάδιο 3 (28/11/2026): «απάντηση πρώτα» κάτω από τον βαθμό: πόσο σίγουρη είναι η πρόγνωση, γιατί, και το καλύτερο σημείο σου για αυτόν τον άνεμο.
   Βεβαιότητα: ο ίδιος κανόνας του πυρήνα (score-core confidence: πληρότητα δεδομένων, ορίζοντας, διαφωνία μοντέλων), στην καλύτερη ώρα.
   Γιατί: οι 3 μεγαλύτεροι παράγοντες της καλύτερης ώρας (PF.explainHour, όπως στο «Γιατί;» της Πρόγνωσης), μόνο με κατεύθυνση ▲/▼.
   Σημείο: μόνο από τα δικά σου ψάρια με παρόμοιο άνεμο (B.mySpots, στη συσκευή). Δεν αλλάζει κανέναν βαθμό. */
/* §0.4: το κορυφαίο κοντινό από τα αποθηκευμένα «Καλύτερα σημεία» (alkyon-bs-top, γράφεται από το bestspot.js με την ίδια σειρά).
   Μόνο αν είναι της ίδιας μέρας, για τον ίδιο τρόπο ψαρέματος, όχι παλιότερα από 12 ώρες, και μέσα στην απόσταση που πας (ρύθμιση των Καλύτερων σημείων). */
var BS_MAX=12*3600e3;
function bsKm(a,b,c,d){ var r=Math.PI/180, x=Math.sin((c-a)*r/2), y=Math.sin((d-b)*r/2), q=x*x+Math.cos(a*r)*Math.cos(c*r)*y*y; return 12742*Math.asin(Math.min(1,Math.sqrt(q))); }
function bsNear(pt,date,prof){ var c=ls.get('alkyon-bs-top',null); if(!pt||!c||!Array.isArray(c.top)||c.date!==date||(c.prof&&prof&&c.prof!==prof)||!(Date.now()-(c.at||0)<BS_MAX)) return null;
  var rg=+c.rg>0?+c.rg:30;
  for(var i=0;i<c.top.length;i++){ var a=c.top[i]; if(!a||a.ban||!isFinite(a.la)||!isFinite(a.lo)||!isFinite(a.s)) continue; var k=bsKm(+pt.lat,+pt.lon,a.la,a.lo); if(k<=rg) return {a:a,i:i+1,km:k}; }
  return null; }
/* home-action (1.14.185): η μία κύρια ενέργεια της Αρχικής, από τα ίδια δεδομένα με το φύλλο «Γιατί» (κανένας βαθμός δεν αλλάζει).
   null = εκτός ορίων / χωρίς πρόγνωση («Συνέχεια») · {k:'my'} δικό σου σημείο με παρόμοιο άνεμο · {k:'bs'} το κορυφαίο κοντινό των «Καλύτερων σημείων» για τον τρόπο που διάλεξες ·
   {k:'find'} μέρα μέσα στα όρια χωρίς σημείο → Χάρτης › Καλύτερα σημεία. Το βράδυ (όχι άλλες ώρες φωτός σήμερα) για το αύριο, όπως ο βαθμός. */
function homeAct(prof){ try{ var c=C7(); if(!c||!c.fc||!c.fc.days||Date.now()-(c.t||0)>FC_MAX) return null;
  var d0=pNow(), td=d0.getFullYear()+'-'+B.pad(d0.getMonth()+1)+'-'+B.pad(d0.getDate()), days=c.fc.days, d=days.filter(function(x){ return x.date===td; })[0]; if(!d) return null;
  var tom=false; if(!d.safe&&d.why==='night'){ d=days[days.indexOf(d)+1]; tom=true; if(!d) return null; }
  if(!d.safe) return null;
  var pt=fcPt(c);
  if(B.mySpots&&d.win&&d.hours){ try{ var wh=d.hours.filter(function(q){ return q.hr>=d.win.s&&q.hr<=d.win.e; }), mw=B.mySpots.meanWind(wh), s1=mw?B.mySpots.find(mw.dir,mw.kn)[0]:null;
    if(s1&&isFinite(s1.lat)&&isFinite(s1.lon)) return {k:'my',lat:s1.lat,lon:s1.lon,n:s1.name||T('το σημείο σου','your spot'),tom:tom}; }catch(e){} }
  var bn=bsNear(pt,d.date,prof); if(bn) return {k:'bs',lat:bn.a.la,lon:bn.a.lo,n:'#'+bn.i+' · '+B.num(bn.km,1)+' km',tom:tom};
  return {k:'find',pt:pt,tom:tom}; }catch(e){ return null; } }
B._homeAct=homeAct;
function dayAnswer(){ try{ var c=C7(); if(!c||!c.fc||!c.fc.days||Date.now()-(c.t||0)>FC_MAX) return null;
  var d0=pNow(), td=d0.getFullYear()+'-'+B.pad(d0.getMonth()+1)+'-'+B.pad(d0.getDate()), days=c.fc.days, d=days.filter(function(x){ return x.date===td; })[0]; if(!d) return null;
  var tom=false; if(!d.safe&&d.why==='night'){ d=days[days.indexOf(d)+1]; tom=true; if(!d) return null; }
  if(!d.safe||!d.win||!d.hours||!window.PF) return null;
  var pt=fcPt(c), nh=tom?-1:d0.getHours(), pk=null;
  d.hours.forEach(function(q){ if(q.hr>=d.win.s&&q.hr<=d.win.e&&(!pk||(q.score||0)>(pk.score||0))) pk=q; });
  if(!pk) return null;
  var lvS=null, LVN={high:T('υψηλή','high'),medium:T('μέτρια','medium'),low:T('χαμηλή','low')};
  var rows=[], sm=null, tz=c.fc.tz!=null?c.fc.tz:-d0.getTimezoneOffset();
  try{ if(pt) sm=PF.sunMoon(d.date,+pt.lat,+pt.lon,tz); }catch(e){}
  if(sm&&PF.scoreHour){ try{ var e=PF.scoreHour(sm,pk,{dayOffset:tom?1:0,unc:d.unc,prof:cur()}), lv=e&&e.confidence&&e.confidence.level;
    var LV={high:T('Υψηλή','High'),medium:T('Μέτρια','Medium'),low:T('Χαμηλή','Low')}; if(LV[lv]) lvS=lv;
    if(LV[lv]) rows.push(h('p',{class:'spa conf '+lv},h('i',{text:T('Βεβαιότητα','Confidence')}),h('b',{text:LV[lv]}),d.unc&&d.unc.bad?h('span',{text:T(' · τα μοντέλα διαφωνούν',' · models disagree')}):null)); }catch(e){} }
  if(sm&&PF.explainHour&&pk.hr>=nh){ try{ var ex=PF.explainHour(sm,pk), LB={pt:T('πίεση','pressure'),wind:T('άνεμος','wind'),wave:T('κύμα','waves'),sky:T('ουρανός','sky'),water:T('νερό','water'),time:T('ώρα & σελήνη','time & moon'),learn:T('ευρήματα','findings')};
    var pp=(ex&&ex.parts||[]).filter(function(x){ return LB[x.k]&&Math.abs(x.d)>=2; }).slice(0,3);
    if(pp.length) rows.push(h('p',{class:'spa why'},h('i',{text:T('Γιατί','Why')}),pp.map(function(x,i){ return h('span',{class:x.d>0?'up':'dn',text:(i?' · ':'')+(x.d>0?'▲ ':'▼ ')+LB[x.k]}); }))); }catch(e){} }
  if(B.mySpots){ try{ var wh=d.hours.filter(function(q){ return q.hr>=d.win.s&&q.hr<=d.win.e; }), mw=B.mySpots.meanWind(wh), s1=mw?B.mySpots.find(mw.dir,mw.kn)[0]:null;
    if(s1) rows.push(h('p',{class:'spa spot'},h('i',{text:T('Σημείο','Spot')}),h('b',{text:s1.name||T('το σημείο σου','your spot')}),h('span',{text:' · '+s1.n+T(' ψάρια με ',' fish with ')+B.mySpots.dirName(mw.dir)+' '+mw.kn+' kn'}))); }catch(e){} }
  /* §0.4 (29/11/2026): χωρίς δικό σου σημείο (≥ 3 ψάρια σε 2 μέρες με παρόμοιο άνεμο), το κορυφαίο κοντινό από τα «Καλύτερα σημεία» που υπολογίστηκαν
     για αυτή τη μέρα: ίδια σειρά, ίδιος βαθμός τόπου, χωρίς σημεία όπου απαγορεύεται το ψάρεμά σου, με ετικέτα ότι δεν είναι από τα ψάρια σου. Κανένας βαθμός δεν αλλάζει. */
  if(!rows.some(function(r){ return /\bspot\b/.test(r.className); })){ try{ var bn=bsNear(pt,d.date,cur());
    if(bn) rows.push(h('p',{class:'spa spot bsn'},h('i',{text:T('Σημείο','Spot')}),h('b',{text:T('Καλύτερα σημεία #','Best spots #')+bn.i}),h('span',{text:' · '+T('βαθμός τόπου ','place score ')+(bn.a.cf==='low'?'~':'')+bn.a.s+' · '+B.num(bn.km,1)+' km'+(bn.a.rs?' · ⚠ '+T('περιορισμοί','restrictions'):'')}),
      h('small',{class:'bsnote',text:T('Όχι από τα δικά σου ψάρια: από τον βυθό, την τροφή και τη θάλασσα (Χάρτης › Καλύτερα σημεία).','Not from your own catches: from seabed, food and sea (Map › Best spots).')}))); }catch(e){} }
  return {rows:rows,lv:lvS,lvn:lvS?LVN[lvS]:''}; }catch(e){ return null; } }
function wanted(){ if(!raw('alkyon-onboard')) return false; try{ if(sessionStorage.getItem('alkyon-sp-seen')) return false; }catch(e){} /* 1.14.17: όχι ξανά στην ίδια καρτέλα (π.χ. όταν η κάμερα του κινητού ξαναφόρτωσε τη σελίδα) */ if(raw('alkyon-askfp')==='0'&&raw('alkyon-fprof-done')) return false; var s=ls.get('alkyon-safe',null); if(s&&s.active) return false; if(/#(new|trip|addfriend)/.test(location.hash)) return false; return true; }

/* ---------- καλωσόρισμα πρώτου ανοίγματος (όπως η κλασική: alkyon-onboard). Δεν εμφανίζεται αν υπάρχουν ήδη δεδομένα. ---------- */
function hasData(){ try{ return ['bites','trips','spots','tackle'].some(function(k){ return B.store.raw(k).length>0; }); }catch(e){ return false; } }
/* 1.11.3/1.11.4: η χώρα στο καλωσόρισμα, χωρίς να μοιάζει η εφαρμογή «μόνο για Κύπρο και Ελλάδα».
   Αν η εφαρμογή ξέρει πού είσαι: «Χώρα: … (από τη θέση σου) · Αλλαγή». Αλλιώς: κουμπί «Χρήση της θέσης μου» ή λίστα με όλες τις χώρες.
   Η χώρα χρειάζεται μόνο για τους νόμους στον Οδηγό· οι ζώνες απαγόρευσης στον χάρτη ακολουθούν πάντα το μέρος που βλέπεις. */
/* 1.12.3: γλώσσα στην πρώτη οθόνη (η προεπιλογή για νέους είναι Αγγλικά)· η σελίδα ξαναφορτώνει και η υποδοχή ξεκινά στη νέα γλώσσα */
function langRow(){ var cur=B.LANG==='en'?'en':'el', box=h('div',{class:'splang',style:'margin:6px 4px 4px;color:rgba(255,255,255,.88);font:550 14.5px var(--font);display:flex;align-items:center;gap:6px;flex-wrap:wrap'});
  function b(v,t){ return h('button',{type:'button',class:'lnk','aria-pressed':String(cur===v),style:cur===v?'font-weight:700;text-decoration:none':null,text:t,onclick:function(){ if(v===cur) return; try{ localStorage.setItem('alkyon-lang',v); }catch(e){} location.reload(); }}); }
  /* 1.14.62: φαίνεται μόνο για Κύπρο/Ελλάδα (χώρα ή θέση)· ξαναελέγχεται όταν αλλάξει η χώρα ή βρεθεί η θέση */
  function paint(){ box.replaceChildren(); var ok=!B.langChoice||B.langChoice(); box.hidden=!ok; box.style.display=ok?'flex':'none'; if(!ok) return;
    box.append(h('span',{text:T('Γλώσσα: ','Language: ')}),b('en','English'),h('span',{text:' · '}),b('el','Ελληνικά')); }
  paint(); langRow.paint=paint; return box; }
function country(){
  var box=h('div',{class:'spctry'}), open=false, busy=false, failed=false;
  /* 1.13.8: όταν γυρνάς από τις ρυθμίσεις του κινητού (π.χ. άνοιξες την τοποθεσία), ξαναδοκιμάζει μόνο του και μένεις στο ίδιο σημείο */
  document.addEventListener('visibilitychange',function(){ if(document.hidden||!failed||!box.isConnected) return; var p0=ls.get('alkyon-v4-pos',null); if(p0&&typeof p0.lat==='number') return; busy=true; paint(); B.locate(9000).then(function(p){ busy=false; if(p){ failed=false; open=false; ls.set('alkyon-country','auto'); } paint(); }); });
  function paint(){ var set=ls.get('alkyon-country','auto'), p=ls.get('alkyon-v4-pos',null), known=p&&typeof p.lat==='number', reg=known&&B.region?((B.countryAt&&B.countryAt(p.lat,p.lon))||B.region(p.lat,p.lon)||'xx'):null;   /* 1.14.118: και οι άλλες χώρες από τη θέση */
    box.replaceChildren(); if(langRow.paint) langRow.paint();
    if(!open&&(set!=='auto'||known)){ var nm=set!=='auto'?B.countryName(set):reg==='xx'?T('αυτόματα, από τη θέση σου','automatic, from your location'):B.countryName(reg)+T(' (από τη θέση σου)',' (from your location)');
      box.append(h('span',{text:T('Χώρα: ','Country: ')+nm+' '}),h('button',{type:'button',class:'lnk',text:T('Αλλαγή','Change'),onclick:function(){ open=true; paint(); }})); return; }
    var row=h('div',{class:'row'});
    if(!known) row.append(h('button',{type:'button',class:'loc',disabled:busy,text:busy?T('Αναζήτηση θέσης…','Finding location…'):T('Χρήση της θέσης μου','Use my location'),onclick:function(){ busy=true; paint(); B.locate(9000).then(function(p){ busy=false; if(p){ open=false; failed=false; ls.set('alkyon-country','auto'); } else failed=true; paint(); }); }}));
    row.append(B.countrySelect(set,function(v){ ls.set('alkyon-country',v); if(langRow.paint) langRow.paint(); }));
    if(failed&&!busy) row.append(h('small',{class:'wn',text:T('Δεν βρέθηκε η θέση. Άνοιξε την Τοποθεσία στο κινητό και δώσε άδεια στο Alkyon (Ρυθμίσεις › Εφαρμογές › Alkyon › Άδειες), μετά γύρνα εδώ: συνεχίζεις από το ίδιο σημείο. Ή διάλεξε χώρα από τη λίστα.','Location not found. Turn on Location on your phone and allow Alkyon (Settings › Apps › Alkyon › Permissions), then come back: you continue from the same place. Or pick a country from the list.')}));
    box.append(h('span',{text:T('Σε ποια χώρα ψαρεύεις;','Which country do you fish in?')}),row,h('small',{text:T('Για τους νόμους στον Οδηγό. Οι ζώνες απαγόρευσης στον χάρτη ακολουθούν πάντα το μέρος που βλέπεις. Αλλαγή: Προφίλ › Ρυθμίσεις › Χώρα.','For the laws in the Guide. No-fishing zones on the map always follow the place you look at. Change: Profile › Settings › Country.')})); }
  paint(); return box; }
B.tour=function(){
  if(document.querySelector('.sppage')) return;
  var st={s:side(),p:cur()}, step=0, pg, prev=document.activeElement;
  /* 1.13.8: αν το κινητό κλείσει την εφαρμογή όσο είσαι στις ρυθμίσεις (π.χ. για να ανοίξεις την τοποθεσία), συνεχίζεις από το ίδιο βήμα */
  var RK='alkyon-tour-at'; try{ var rs=JSON.parse(localStorage.getItem(RK)||'null'); if(rs&&Date.now()-rs.t<60*60000){ step=rs.step|0; if(rs.s) st.s=rs.s; if(rs.p) st.p=rs.p; } }catch(e){}
  function mark(){ try{ localStorage.setItem(RK,JSON.stringify({step:step,s:st.s,p:st.p,t:Date.now()})); }catch(e){} }
  var STEPS=[{img:'alk-hero.jpg',t:T('Καλώς ήρθες στο Alkyon','Welcome to Alkyon'),b:T('Πρόγνωση, χάρτης και ημερολόγιο ψαρέματος. Σε ένα λεπτό είσαι έτοιμος.','Forecast, map and fishing logbook. You will be ready in a minute.')},
    {img:'alk-hero-boat.jpg',pick:true,t:T('Πού ψαρεύεις συνήθως;','Where do you usually fish?'),b:T('Η εφαρμογή προσαρμόζει τις τεχνικές, τον εξοπλισμό και τα κουμπιά ασφαλείας σε αυτό που κάνεις. Μπορείς να το αλλάξεις όποτε θέλεις από το Προφίλ.','The app adapts techniques, tackle and safety buttons to how you fish. You can change it any time in Profile.')},
    {img:'alk-card-boat.jpg',t:T('Δες τη θάλασσα πριν φύγεις','Check the sea before you leave'),b:T('Στην Πρόγνωση βλέπεις πόσο καλή είναι η μέρα για ψάρεμα (από 0 έως 100), τις καλύτερες ώρες, τον άνεμο, το κύμα και την πίεση εκεί που θα πας. Πάτα «Θα βγω αυτή τη μέρα» και θα σου το θυμίσει. Στον Χάρτη βλέπεις κύμα, άνεμο, ρεύματα και βάθη.','Forecast shows a 0–100 score, the best hours, wind, waves and pressure for the place you choose. Tap “I’ll go out this day” for reminders. The map shows waves, wind, currents and depths.')},
    {img:'alk-hero-spear.jpg',t:T('Γράψε κάθε έξοδο','Log every outing'),b:T('Πάτα το κεντρικό κουμπί όταν ξεκινάς να ψαρεύεις. Κάθε ψάρι το γράφεις με ένα πάτημα ή με τη φωνή σου, π.χ. «τρία λαβράκια, ενάμισι κιλό». Αν ορίσεις επαφή ασφαλείας, θα ειδοποιηθεί αυτόματα αν δεν γυρίσεις στην ώρα σου.','Tap the centre button when you start fishing. Log each catch with one tap or by voice, e.g. “three sea bass, one and a half kilos”. If you set a safety contact, they are alerted automatically if you are not back on time.')},
    {img:'alk-card-boat.jpg',t:T('Ειδοποιήσεις και ασφάλεια','Alerts and safety'),b:T('Άνοιξε τις ειδοποιήσεις για να μαθαίνεις πότε έρχεται καλή μέρα, να έχεις υπενθυμίσεις και να σε προειδοποιεί αν χαλάσει ο καιρός ενώ είσαι έξω. Αν έχεις σκάφος, βάλε το μέγεθός του και το λιμάνι σου, για να ξέρει η εφαρμογή τα όρια ασφαλείας και πότε πρέπει να γυρίσεις.','Turn on alerts for good days, reminders and weather warnings on trips. With a boat, set its size and your home port for the right limits and “time to head back”.'),alerts:true},
    /* 1.4.0: τελευταίο βήμα: λογαριασμός (μόνο αν δεν είσαι ήδη συνδεδεμένος) */
    {img:'alk-hero.jpg',t:T('Μη χάσεις ποτέ τα ψάρια σου','Never lose your catches'),b:T('Με δωρεάν λογαριασμό τα ψάρια, οι έξοδοι και οι φωτογραφίες σου φυλάγονται με ασφάλεια και τα βλέπεις από κάθε κινητό. Ο λογαριασμός χρειάζεται επίσης για φίλους, κοινότητα, αυτόματη ειδοποίηση ασφαλείας και το ρολόι Garmin.','With a free account your catches, trips and photos are kept in the cloud and on any phone. It is also needed for friends, community, automatic safety alerts and the Garmin watch.'),last:true,acct:true}];
  if(B.cloud&&B.cloud.session()) STEPS=STEPS.filter(function(x){ return !x.acct; }).map(function(x){ return x.alerts?Object.assign({},x,{last:true}):x; });
  function save(){ put('alkyon-fside',st.s); put('alkyon-fprof',st.p); put('alkyon-fprof-done','1'); B.emit('store','alkyon-fprof'); }
  function finish(){ try{ localStorage.removeItem(RK); }catch(e){} put('alkyon-onboard','1'); try{ var sm=ls.get('alkyon-smart',{})||{}; if(!sm.weekly){ sm.weekly=Date.now(); ls.set('alkyon-smart',sm); B.emit('store','alkyon-smart'); } }catch(e){} if(!raw('alkyon-fprof-done')) save();
    pg.classList.add('out'); cover(false); setTimeout(function(){ pg.remove(); },260); document.removeEventListener('keydown',key); try{ prev&&prev.focus&&prev.focus(); }catch(e){} }
  function key(e){ if(e.key==='Escape') finish(); else if(e.key==='ArrowLeft'&&step>0){ step--; paint(); } }
  function paint(){ if(step>=STEPS.length) step=STEPS.length-1; mark(); var x=STEPS[step]; pg.replaceChildren();
    var dots=h('div',{class:'obd','aria-hidden':'true'}); STEPS.forEach(function(_,i){ dots.append(h('i',{class:i===step?'on':null})); });
    var hero=h('div',{class:'sphero'+(x.pick?'':' tall'),style:{backgroundImage:'url('+x.img+')'}},h('span',{class:'spheroshade'}),x.last?null:h('button',{class:'spskip',type:'button',text:T('Παράλειψη','Skip'),onclick:function(){ try{ ls.set('alkyon-acct-no',Date.now()); }catch(e){} finish(); }}),brand(),
      h('div',{class:'sptitle'},h('h1',{text:x.t}),h('p',{text:x.b})));
    var body=h('div',{class:'spbody'}); if(x.pick) body.append(picker(st,null)); if(step===0) body.append(langRow(),country());
    /* 1.9.38: και «Πίσω», όχι μόνο «Επόμενο» */
    var back=step>0?h('button',{class:'spback',type:'button','aria-label':T('Πίσω','Back'),onclick:function(){ step--; paint(); pg.scrollTop=0; }},h('i',{html:CHEV}),h('span',{text:T('Πίσω','Back')})):null;
    body.append(dots,h('div',{class:'spnav'},back,h('button',{class:'spgo',type:'button',onclick:function(){ if(x.pick) save(); if(x.acct){ finish(); setTimeout(function(){ B.authSheet&&B.authSheet({mode:'up'}); },300); return; } if(x.last) finish(); else { step++; paint(); pg.scrollTop=0; } }},h('span',{text:x.acct?T('Δημιουργία λογαριασμού','Create account'):x.last?T('Ξεκινάμε','Get started'):T('Επόμενο','Next')}),h('i',{html:CHEV}))));
    if(x.alerts){ body.append(h('button',{class:'spsec',type:'button',text:'🔔 '+T('Άνοιγμα ειδοποιήσεων','Turn on alerts'),onclick:function(){ finish(); location.hash='#alerts'; }}));
      if((B.fishSide?B.fishSide():side())==='boat') body.append(h('button',{class:'spsec',type:'button',text:'⚓ '+T('Στοιχεία σκάφους και λιμάνι','Boat details and port'),onclick:function(){ finish(); location.hash='#boat'; }})); }
    if(x.acct) body.append(h('button',{class:'spsec',type:'button',text:T('Συνέχεια χωρίς λογαριασμό','Continue without an account'),onclick:function(){ try{ ls.set('alkyon-acct-no',Date.now()); }catch(e){} finish(); }}) /* nc265: όχι δεύτερη προτροπή αμέσως μετά */,h('button',{class:'spsec',type:'button',text:T('Έχω ήδη λογαριασμό · Σύνδεση','I already have an account · Sign in'),onclick:function(){ finish(); setTimeout(function(){ B.authSheet&&B.authSheet({mode:'in'}); },300); }}));
    if(x.alerts) body.append(h('button',{class:'spsec',type:'button',text:T('Ορισμός επαφής ασφαλείας','Set a safety contact'),onclick:function(){ finish(); location.hash='#profile'; setTimeout(function(){ var c=[].slice.call(document.querySelectorAll('section.card')).filter(function(n){ return /Επαφή ασφαλείας|Safety contact/.test(n.textContent); }); if(c[0]) c[0].scrollIntoView({block:'start',behavior:'smooth'}); },500); }}));
    pg.append(hero,body); }
  /* 1.12.22: στην εφαρμογή Android το «πίσω» πηγαίνει ένα βήμα πίσω στο καλωσόρισμα· στο πρώτο βήμα βγάζει την εφαρμογή στο παρασκήνιο, όπως πριν */
  B.backHook=function(){ if(!pg||!pg.isConnected||pg.classList.contains('out')) return false; if(step>0){ step--; paint(); pg.scrollTop=0; return true; } return false; };
  pg=h('div',{class:'sppage tour',role:'dialog','aria-modal':'true','aria-label':T('Καλωσόρισμα','Welcome')}); cover(true); document.body.append(pg); document.addEventListener('keydown',key); paint();
};

/* phase-i-home 1.14.198 (Φάση I, Dinos 8/12 07:23): όσοι έχουν «Να μη ρωτάει κάθε φορά» πάνε κατευθείαν στον Χάρτη· εκεί μια ΜΙΚΡΗ κάρτα
   με τον βαθμό της μέρας, το «Γιατί» και την ίδια μία κύρια ενέργεια της Αρχικής (homeAct). ✕ = κρύβεται ως αύριο. Τίποτα δεν αλλάζει σε βαθμούς. */
function hcDay(){ var d=pNow(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function hcWanted(){ if(raw('alkyon-askfp')!=='0'||!raw('alkyon-fprof-done')||!raw('alkyon-onboard')) return false; if(raw('alkyon-hc-off')===hcDay()) return false;
  var s=ls.get('alkyon-safe',null); if(s&&s.active) return false; if(document.querySelector('.sppage,.daycard')) return false; return !/#(new|trip|addfriend)/.test(location.hash); }
B.homeCard=function(){ if(!hcWanted()) return false; var ch=todayChip(); if(!ch) return false;
  var p=cur(), a=homeAct(p), cd;
  function off(){ put('alkyon-hc-off',hcDay()); cd.classList.add('out'); setTimeout(function(){ cd.remove(); },220); }
  var go=a?h('button',{class:'hcgo',type:'button',onclick:function(){ off(); try{ if(a.k==='find'){ if(B.bestSpots&&B.bestSpots.go){ if(a.pt) B.bestSpots.go(+a.pt.lat,+a.pt.lon); else B.bestSpots.go(); } else location.hash='#map'; }
      else if(B.mapGo) B.mapGo(a.lat,a.lon,14,null,{lab:a.n,sea:true}); }catch(e){} }},h('span',{text:a.k==='find'?(a.tom?T('Βρες σημείο για αύριο','Find a spot for tomorrow'):T('Βρες σημείο για σήμερα','Find a spot for today')):a.k==='bs'?T('Άνοιξε σημείο ','Open spot ')+a.n:T('Άνοιξε σημείο · ','Open spot · ')+a.n}),h('i',{html:CHEV})):null;
  cd=h('div',{class:'daycard',role:'region','aria-label':T('Η μέρα σου','Your day')},
    h('button',{class:'hcx',type:'button','aria-label':T('Κλείσιμο ως αύριο','Close until tomorrow'),title:T('Κλείσιμο ως αύριο','Close until tomorrow'),text:'✕',onclick:off}),ch,go);
  document.body.append(cd); return true; };
/* χωρίς φρέσκια πρόγνωση: τη φέρνει στο παρασκήνιο (όπως η Αρχική). Στα αυτόματα tests (webdriver) όχι, γιατί θα έγραφε από πάνω τις δοκιμαστικές προγνώσεις άλλων ελέγχων (CI 8/12 08:00) */
function recentCold(){ var L=B.lastOpen; if(!L||!L.t) return false; var n=Date.now(); return n-L.t>=0&&n-L.t<3*3600e3&&new Date(L.t).toDateString()===new Date(n).toDateString(); }
function hcTry(){ if(!hcWanted()) return; if(B.homeCard()) return; if(B.fcBg&&!navigator.webdriver) B.fcBg().then(function(c){ if(c) B.homeCard(); }); }
/* ανοίγει αμέσως, πριν φανεί η εφαρμογή από πίσω (η κλάση pre-pick μπαίνει ήδη από το index.html) */
(function(){ var go=null;
  if(!raw('alkyon-onboard')){ if(hasData()) put('alkyon-onboard','1'); else go=B.tour; }
  /* quick-1209 (Dinos 9/12 12:00): το Android κλείνει την εφαρμογή στο παρασκήνιο → στην επιστροφή ψυχρή εκκίνηση που ρωτούσε πάντα.
     Τώρα όπως η ζεστή επιστροφή: < 3 ώρες από το τελευταίο άνοιγμα και ίδια μέρα → χωρίς ερώτηση. */
  if(!go&&wanted()&&!recentCold()) go=B.startPick;
  if(go) go(); else { cover(false); setTimeout(hcTry,1200); }
})();
/* v31z531: στο κινητό η εφαρμογή συνήθως «ξυπνά» από το παρασκήνιο χωρίς να ξαναφορτώσει, οπότε η ερώτηση δεν έβγαινε.
   Τώρα βγαίνει και όταν επιστρέφεις μετά από 3+ ώρες ή σε νέα μέρα (εκτός αν είναι επιλεγμένο «Να μη ρωτάει κάθε φορά»). */
(function(){ var away=0;
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){ away=Date.now(); return; }
    if(!away) return; var was=away; away=0;
    var newDay=new Date(was).toDateString()!==new Date().toDateString();
    if(!(newDay||Date.now()-was>=3*3600e3)) return;
    if(!wanted()){ if(newDay) setTimeout(hcTry,600); return; }
    if(document.querySelector('.sppage,.sheet')) return; var a=document.activeElement; if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    B.startPick();
  });
})();
})();
