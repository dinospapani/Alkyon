/* Alkyon 4 · Πρόγνωση: «Τι ψαρεύω» και «Δικά μου» */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, PP=window.PP, U=window.AlkyonUnits;
var A=function(){ return B.adv; };
var sel={di:0,hr:null};
/* m-sel (Μ13.26): ίδια μέρα και ώρα με τις «Ημέρες» (forecast-view.js viewTo) */
function advDays(fc){ var td=String(fc&&fc.nowLocal||'').slice(0,10), a=(fc&&fc.days||[]); return td?a.filter(function(x){ return x.date>=td; }):a; } /* μετά τα μεσάνυχτα η χθεσινή δεν είναι «Σήμερα» */
B.fcAdvSet=function(fc,s){ sel={di:0,hr:null}; if(!fc||!s) return; var i=advDays(fc).findIndex(function(x){ return x.date===s.d; }); if(i>=0) sel={di:i,hr:s.h,d:s.d}; };
/* η επιλογή είναι ΗΜΕΡΟΜΗΝΙΑ, όχι θέση στη λίστα: στα μεσάνυχτα η λίστα μετακινείται */
function selFix(days){ if(sel.d){ var k=days.findIndex(function(x){ return x.date===sel.d; }); if(k<0) sel={di:0,hr:null}; else sel.di=k; } if(sel.di>=days.length) sel.di=0; sel.d=days[sel.di]&&days[sel.di].date; }
B.fcAdvSel=function(fc){ var L=advDays(fc); selFix(L); var d=L[sel.di]; return d&&sel.hr!=null?{d:d.date,h:sel.hr}:null; };

function bar(label,v,max,right,cls){ return h('div',{class:'bar'+(cls?' '+cls:'')},h('span',{class:'bl',text:label}),h('span',{class:'bt'},h('i',{style:{width:Math.max(2,Math.min(100,Math.round(v/(max||1)*100)))+'%'}})),h('span',{class:'bv',text:right})); }
/* 1.14.37: η επεξήγηση κάθε κάρτας ανοίγει με το (i) δίπλα στον τίτλο */
function card(title,sub){ var t=h('h2',{text:title}), c=h('section',{class:'card'},t); if(sub){ if(B.infoAdd) B.infoAdd(t,sub); else c.append(h('p',{class:'sub',style:{margin:'-4px 0 12px'},text:sub})); } return c; }
function lvlTxt(r){ return r>=0.75?T('Καλές πιθανότητες','Good chance'):r>=0.45?T('Μέτριες','Fair'):T('Λιγότερες','Lower'); }
/* m-fcd-species (C3, 1.14.304): μία λέξη στην κάρτα (χωρά σε μία γραμμή), ίδια χρώματα με τον Δείκτη (--idx-high/mid/low), πάντα με λέξη */
function lvlK(r){ return r>=0.75?2:r>=0.45?1:0; }
function lvlShort(r){ return [T('Λίγες','Low'),T('Μέτριες','Fair'),T('Καλές','Good')][lvlK(r)]; }
/* «Βυθού…» → «Πάτου…» (η λέξη του ψαρά· το «Βυθός» μένει για βάθος/πυθμένα): σύντομο στην κάρτα, πλήρες στο άνοιγμα */
function techShort(x){ if(EN) return x; return x==='Βυθού με δόλωμα'?'Πάτου (δόλωμα)':String(x).replace(/^Βυθού/,'Πάτου'); }
function techLong(x){ if(EN) return x; return x==='Βυθού με δόλωμα'?'Ψάρεμα πάτου (με δόλωμα)':String(x).replace(/^Βυθού/,'Ψάρεμα πάτου'); }
B.fcTechShort=techShort; B.fcTechLong=techLong; B.fcLvlShort=lvlShort;
function rerender(){ B.emit('fc-redraw'); }
function moonTxt(f){ var i=window.AlkyonMoonIdx?AlkyonMoonIdx(f):Math.floor(f*8+0.5)%8; return (EN?['new moon','waxing crescent','first quarter','waxing gibbous','full moon','waning gibbous','last quarter','waning crescent']:['νέα σελήνη','αύξουσα ημισέληνος','πρώτο τέταρτο','αύξων αμφίκυρτος','πανσέληνος','φθίνων αμφίκυρτος','τελευταίο τέταρτο','φθίνουσα ημισέληνος'])[i]; }
function ptTxt(t){ return {fast:T('πίεση πέφτει απότομα','pressure falling fast'),slow:T('πίεση πέφτει αργά','pressure falling slowly'),stable:T('σταθερή πίεση','steady pressure'),rise:T('πίεση ανεβαίνει','pressure rising')}[t]||''; }

/* ---------- Τι ψαρεύω ---------- */
B.fcAdv=function(page,fc,ctx){
  var D=A().collect(), days=advDays(fc); if(!days.length) return;
  selFix(days);
  var d=days[sel.di], nh=+fc.nowLocal.slice(11,13);
  if(sel.hr==null) sel.hr=sel.di===0?Math.min(23,nh+1):(d.win?d.win.s:17);
  var q=(d.hours||[]).filter(function(x){ return x.hr===sel.hr; })[0]||d.hours[0];

  var c=card(T('Τι να ψαρέψω','What to fish for'));
  /* επιλογή ημέρας και ώρας */
  var chips=h('div',{class:'chips spdays',role:'group','aria-label':T('Ημέρα','Day')});
  days.forEach(function(x,i){ chips.append(h('button',{type:'button',class:'chip','aria-pressed':String(i===sel.di),text:B.dayName(x.date,ctx.today),onclick:function(){ sel={di:i,hr:null,d:x.date}; rerender(); }})); });
  var step=function(dv){ return function(){ sel.hr=(sel.hr+dv+24)%24; rerender(); }; };
  var hp=h('div',{class:'hrpick'},h('button',{type:'button',class:'iconbtn sm','aria-label':T('Μία ώρα νωρίτερα','One hour earlier'),text:'−',onclick:step(-1)}),h('b',{'aria-live':'polite',text:B.pad(sel.hr)+':00'}),h('button',{type:'button',class:'iconbtn sm','aria-label':T('Μία ώρα αργότερα','One hour later'),text:'+',onclick:step(1)}));
  c.append(chips,hp);
  if(q){ var bits=[]; if(q.wind!=null) bits.push(T('άνεμος ','wind ')+U.wind(q.wind)); if(q.wave!=null&&B.prof()!=='lake') bits.push(T('κύμα ','waves ')+(B.fcWaveTxt?B.fcWaveTxt(q,false):U.wave(q.wave))); /* m-fc-fix #1: ίδιο κύμα με τις Ημέρες */ if(q.ptrend) bits.push(ptTxt(q.ptrend)); if(window.PFwx&&window.PFwx.isFog(q)&&B.prof()!=='lake') bits.push(T('πιθανή ομίχλη','possible fog')); bits.push(moonTxt(d.f));
    c.append(h('p',{class:'sub',style:{margin:'10px 0 4px'},text:bits.join(', ')+'.'})); }
  var sea=B.fcSpSea?B.fcSpSea(q,fc,sel.hr):null; if(sea){ c.append(sea.el); c.classList.add('seaoff'); } /* m-sp-sea: θάλασσα πρώτα· το «Καλές» παύει να έχει χρώμα «καλού» και γράφει «Ψάρι:» */
  var fishW=function(w){ return sea?T('Ψάρι: ','Fish: ')+w:w; };
  var S=q?A().suggest(D,A().slot(d,q)):{species:[],tech:[]};
  if(!S.species.length) c.append(h('p',{class:'sub',text:B.prof()==='lake'?T('Για λίμνη οι προτάσεις έρχονται από τα δικά σου ψάρια. Καταγράψε μερικά για να εμφανιστούν.','For lakes the suggestions come from your own catches. Log a few to see them.'):T('Δεν υπάρχουν ακόμα προτάσεις για αυτό το προφίλ.','No suggestions for this profile yet.')}));
  else {
    /* m-fc-fish: κάθε είδος με το καλύτερο διάστημά του εκείνη τη μέρα (σήμερα από τώρα)· στο καλαμάρι και η δύση της σελήνης ως πληροφορία, χωρίς βάρος */
    var fromH=sel.di===0?nh:null, msetTxt=''; try{ var pl=ctx.place, sm=pl&&window.PF&&PF.sunMoon?PF.sunMoon(d.date,+pl.lat,+pl.lon,Number.isFinite(+fc.tz)?+fc.tz:0):null; if(sm&&sm.mset!=null) msetTxt=T('δύση σελήνης ','moonset ')+B.hm(Math.round(sm.mset)); }catch(e){}
    var spSpan=function(r){ if(r._spo!==undefined) return r._spo; r._spo=r.key&&A().spanFor?A().spanFor(D,r.key,d,fromH):null; return r._spo; };
    var spSea=function(r){ var s=spSpan(r); return s&&B.fcSpRange?B.fcSpRange(d.hours,fc,s.s,s.e):null; }; /* m-sp-span: και με λέξεις, δίπλα στο διάστημα */
    var spSpanTxt=function(r){ if(r._sp!==undefined) return r._sp; var sp=spSpan(r), sk=spSea(r); r._sp=sp?T('πιθανότερα ','likeliest ')+B.pad(sp.s)+'–'+B.pad((sp.e+1)%24)+(sk==='no'?T(' (εκτός ορίων)',' (over your limits)'):sk?T(' (άγνωστα στοιχεία)',' (data missing)'):'')+(/loligo/i.test(r.key)||/Καλαμάρι|Squid/.test(r.name)?(msetTxt?' · '+msetTxt:''):''):''; return r._sp; };
    var mx=S.species[0].p, l=h('div',{class:'spl spc'}), l0=l, rest=null;
    /* υπόμνημα: χρώμα + λέξη + άξονας της μπάρας χρόνου (κοινός για όλα τα είδη) */
    var leg=h('div',{class:'spleg','aria-hidden':'true'},h('span',{class:'k lv2',text:lvlShort(1)}),h('span',{class:'k lv1',text:lvlShort(0.5)}),h('span',{class:'k lv0',text:lvlShort(0)})), ax=h('div',{class:'spax','aria-hidden':'true'},h('i',{text:'00'}),h('i',{text:'06'}),h('i',{text:'12'}),h('i',{text:'18'}),h('i',{text:'24'}));
    c.append(h('p',{class:'sub splegt',text:T('Σχετική δραστηριότητα ανάμεσα στα είδη, όχι βέβαιο ψάρι · η μπάρα = πότε μέσα στη μέρα είναι πιθανότερα.','Relative activity between species, not a sure catch · the bar = when in the day they are likeliest.')}),leg,ax);
    S.species.forEach(function(r,ri){ /* 1.14.42: τα 5 πρώτα· τα υπόλοιπα ανοίγουν με «Περισσότερα είδη» */ if(ri===5){ rest=h('div',{class:'spl spc'}); l=rest; }
      /* 1.14.43: «Άλλο» δεν λέει τίποτα· από το δόλωμα βγαίνει η πραγματική τεχνική (καλαμαριέρα, σαμπίκι) */
      var bj=(r.bait||[]).join(' ').toLowerCase(), oth=/καλαμαρι[έε]ρ|squid jig|egi/.test(bj)?T('Καλαμαριέρα (eging)','Squid jigging (eging)'):/σαμπ[ίι]κι|sabiki/.test(bj)?'Sabiki':null;
      var tk=r.tech.map(function(x){ return (x==='Άλλο'||x==='Other')&&oth?oth:x; });
      var det=[tk.length?T('Τεχνική: ','Technique: ')+tk.map(techLong).join(', '):'',r.bait.length?T('Δόλωμα: ','Bait: ')+r.bait.join(', '):'',r.depth?T('Βάθος: ','Depth: ')+r.depth:''].filter(Boolean);
      /* 27/11/2026: η γραμμή τεχνικής/δολώματος/βάθους ανοίγει με πάτημα (λιγότερο κείμενο με την πρώτη ματιά)· οι προειδοποιήσεις μένουν πάντα ορατές */
      /* m-fcd-species: κάρτα ~64 px — όνομα + λέξη βαθμού · μπάρα χρόνου 00–24 (ίδιος άξονας για όλα) με «πιθανότερα HH–HH» · τεχνική σε μία γραμμή */
      var k=lvlK(r.p/mx), sp=spSpan(r), tl=h('span',{class:'sptl','aria-hidden':'true'});
      if(sp){ var a=sp.s, b2=sp.e+1; if(b2<=a) b2+=24; [[a,Math.min(24,b2)],b2>24?[0,b2-24]:null].forEach(function(z){ if(z) tl.append(h('i',{class:'lv'+k+(spSea(r)?' sx':''),style:{left:(z[0]/24*100)+'%',width:Math.max(2,(z[1]-z[0])/24*100)+'%'}})); }); }
      if(sel.di===0) tl.append(h('b',{class:'now',style:{left:(nh/24*100)+'%'}}));
      var tline=[tk.length?techShort(tk[0]):'',r.bait&&r.bait.length?r.bait[0]:''].filter(Boolean).join(' · ');
      var aria=r.name+', '+T('σχετική δραστηριότητα: ','relative activity: ')+lvlTxt(r.p/mx)+(spSpanTxt(r)?', '+spSpanTxt(r):'')+(tline?', '+tline:''); if(sea) aria+=T(', μόνο για το ψάρι: η θάλασσα είναι εκτός ορίων ή άγνωστη',', fish only: the sea is over your limits or unknown');
      l.append(h('div',{class:'sp spx spc2',role:'button',tabindex:'0','aria-expanded':'false','aria-label':aria,onclick:function(){ var o=this.classList.toggle('open'); this.setAttribute('aria-expanded',String(o)); },onkeydown:function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); this.click(); } }},
        h('div',{class:'sph'},h('b',{text:r.name}),h('span',{class:'splv lv'+k,text:fishW(lvlShort(r.p/mx))})),
        h('div',{class:'sptr'},tl),
        h('p',{class:'sptk'},h('span',{class:'spspan',text:spSpanTxt(r)||T('χωρίς σαφές διάστημα','no clear time')}),tline?' · '+tline:''),
        h('p',{class:'spd',text:det.join('. ')+(det.length?'. ':'')+(r.n?T('Από ','From ')+r.n+T(' δικά σου ψάρια.',' of your catches.'):T('Από γενική γνώση.','From general knowledge.'))}),
        r.warn?h('p',{class:'spw',text:r.warn}):null));
    });
    c.append(l0); if(rest) c.append(h('details',{class:'spmore'},h('summary',{text:T('Περισσότερα είδη (','More species (')+(S.species.length-5)+')'}),rest));
    if(S.tech.length){ c.append(h('h3',{class:'h3',text:T('Προτεινόμενη τεχνική','Suggested technique')})); S.tech.forEach(function(t){ c.append(bar((t.name==='Άλλο'||t.name==='Other')?T('Καλαμαριέρα, σαμπίκι','Squid jig, sabiki'):techLong(t.name),t.p,S.tech[0].p,fishW(lvlShort(t.p/S.tech[0].p)),'tq lv'+lvlK(t.p/S.tech[0].p)+' '+(t.p/S.tech[0].p>=0.75?'up':t.p/S.tech[0].p>=0.45?'mid':'low'))); }); } /* m-fc-fix3 D5: tq = σταθερές στήλες */
  }
  if(B.infoAdd) B.infoAdd(c.querySelector('h2'),T('Τα είδη ταξινομημένα από το πιο πιθανό για αυτή την ώρα, από τα δικά σου ψάρια και τη γενική γνώση για κάθε είδος. Σχετική σύγκριση ανάμεσα στα είδη, όχι σίγουρο αποτέλεσμα.','Species ordered from most likely at this hour, from your own catches and general knowledge of each species. A relative comparison between species, not a certain result.'));
  page.append(c);

  if(B.damPl&&ctx&&B.damPl(ctx.place)) return; /* m-dam-fc: τα είδη του «Πότε και πού» είναι της θάλασσας */
  /* πότε και πού για ένα είδος */
  /* m-fc-fix3 A1 (Dinos 17/12 05:15, επιλογή Α): το «Πότε και πού» έχει δικό του κλειδί — δεν αλλάζει το είδος όλης της Πρόγνωσης (αυτό το κάνουν μόνο τα chips πάνω) */
  var key=B.ls.get('alkyon-ww-sp',null); if(key==null) key=B.ls.get('alkyon-advsp','')||'';
  var c2=card(T('Πότε και πού','When and where'),T('Διάλεξε είδος για να δεις τις καλύτερες ώρες, τα βάθη και τα σημεία σου. Δεν αλλάζει το είδος της υπόλοιπης Πρόγνωσης, εκτός αν πατήσεις μια μέρα: τότε ανοίγει η μέρα με αυτό το είδος.','Choose a species to see its best times, depths and your spots. It does not change the species of the rest of the Forecast, unless you tap a day: the day then opens with this species.'));
  var opts=A().speciesList(D), ss=h('select',{class:'select','aria-label':T('Είδος','Species')},h('option',{value:'',text:T('Όλα τα είδη','All species')}));
  opts.forEach(function(o){ ss.append(h('option',{value:o.v,text:o.t+(o.n?' ('+o.n+')':'')})); });
  if(key&&!opts.some(function(o){ return o.v===key; })) key=''; /* m-fc-spchip #3: παλιό κλειδί είδους που δεν υπάρχει πια (άλλαξε η ομαδοποίηση) */
  ss.value=key; ss.addEventListener('change',function(){ B.ls.set('alkyon-ww-sp',ss.value); rerender(); });
  c2.append(ss);
  if(key){
    /* m-fc-spchip #2 (Dinos 22/12 11:07): οι ώρες βγαίνουν από τον Δείκτη του είδους που διάλεξες ΕΔΩ, όχι του είδους της Πρόγνωσης.
       Είδος χωρίς δικό του Δείκτη (εκτός SPKB) → γενικός Δείκτης, και το λέει. Όσο υπολογίζεται ή αν αποτύχει: καμία λίστα ωρών (ποτέ ώρες άλλου είδους). */
    var isKb=(window.SPKB||[]).some(function(k){ return k.n===key; }), want=isKb?key:'', curSp=B.ls.get('alkyon-advsp','')||'';
    var X=want===curSp?{fc:fc}:(B.fcForSp?B.fcForSp(want,rerender):{fc:fc});
    var R=A().species(D,key,X.fc||null);
    /* «1 ψάρι» / «3 ψάρια»· καταγραφή με πολλά τεμάχια: «1 καταγραφή (20 τεμ.)» */
    var fishTxt=function(n,pcs){ return pcs>n?n+(n===1?T(' καταγραφή',' record'):T(' καταγραφές',' records'))+' ('+pcs+T(' τεμ.',' pcs')+')':n+(n===1?T(' ψάρι',' fish'):T(' ψάρια',' fish')); };
    c2.append(h('p',{class:'sub wwfrom',style:{margin:'10px 0 0'},text:R.n?(T('Από ','From ')+fishTxt(R.n,R.pcs)+(EN?' of yours and general knowledge.':(R.n===1&&!(R.pcs>1)?' δικό σου και γενική γνώση.':R.pcs>R.n&&R.n===1?' δική σου και γενική γνώση.':R.pcs>R.n?' δικές σου και γενική γνώση.':' δικά σου και γενική γνώση.'))):T('Από γενική γνώση. Θα γίνει πιο προσωπικό όσο καταγράφεις αυτό το είδος.','From general knowledge. It becomes more personal as you log this species.')}));
    if(R.warn) c2.append(h('p',{class:'spw',text:R.warn}));
    if(X.loading) c2.append(h('p',{class:'sub wwload',role:'status',text:T('Υπολογίζω τις ώρες για ','Working out the times for ')+R.name+'…'}));
    else if(X.err) c2.append(h('p',{class:'sub wwerr',role:'status'},T('Δεν φορτώθηκαν οι ώρες για αυτό το είδος. ','The times for this species did not load. '),h('button',{type:'button',class:'btn sm',text:T('Δοκίμασε ξανά','Try again'),onclick:function(){ if(B.fcForSpRetry) B.fcForSpRetry(); rerender(); }})));
    else if(R.days.length){ c2.append(h('h3',{class:'h3',text:T('Καλύτερες ώρες αυτή την εβδομάδα','Best times this week')}));
      /* ★ μόνο όταν ΜΙΑ μέρα είναι καθαρά η ψηλότερη (ισοβαθμία → χωρίς αστέρι) */
      var uniq=R.days.length>1&&R.days[1].best<R.days[0].best;
      c2.append(h('p',{class:'sub wwidx',style:{margin:'-4px 0 6px'},text:(isKb?T('Δείκτης για ','Index for ')+R.name+'.':T('Χωρίς δικό του Δείκτη · ώρες από τον γενικό (όλα τα ψάρια).','No Index of its own · times from the general Index (all fish).'))+(uniq?T(' ★ = καλύτερη μέρα.',' ★ = best day.'):'')}));
      var l2=h('div',{class:'mini-list'});
      /* πάτημα σε μέρα → ανοίγει η μέρα στην Πρόγνωση ΜΕ ΤΟ ΙΔΙΟ είδος (ChatGPT 22/12, P1: αλλιώς η μέρα άνοιγε με άλλον Δείκτη και άλλες ώρες) */
      var go=function(r){ return function(){ var ch=want!==curSp; if(ch) B.ls.set('alkyon-advsp',want); ctx.open(r.date,r.bh!=null?r.bh:(r.win?r.win.s:null)); if(ch&&ctx.reload) ctx.reload(); }; };
      /* agents 22/12 (ψαράς): σειρά ημερολογίου (όχι βαθμού) με ★ στην καλύτερη, και βελάκι γιατί η γραμμή πατιέται */
      var bestD=R.days[0], dl=R.days.slice().sort(function(a,b){ return a.date<b.date?-1:a.date>b.date?1:0; });
      dl.forEach(function(r){ var top=uniq&&r===bestD; l2.append(h('button',{type:'button',class:'mrow mrowc'+(top?' wwtop':''),'aria-label':B.dayName(r.date,ctx.today)+(top?T(', η καλύτερη',', the best'):'')+(r.win?', '+B.pad(r.win.s)+':00–'+B.pad((r.win.e+1)%24)+':00':'')+', '+T('Δείκτης ','Index ')+r.best,onclick:go(r)},h('span',{text:B.dayName(r.date,ctx.today)+(top?' ★':'')}),h('b',{text:r.win?B.pad(r.win.s)+':00–'+B.pad((r.win.e+1)%24)+':00':''}),h('i',{class:'sc',text:String(r.best)}),B.icon('chev'))); });
      c2.append(l2); }
    if(R.works.length){ c2.append(h('h3',{class:'h3',text:T('Οι συνθήκες που σου δουλεύουν','Conditions that work for you')}),h('p',{class:'p',text:R.works.join(', ')+'.'})); }
    if(R.depth) c2.append(h('h3',{class:'h3',text:T('Βάθη όπου το πιάνεις','Depths where you catch it')}),h('p',{class:'p',text:R.depth.lo+'–'+R.depth.hi+' m, '+T('συνήθως ','typically ')+R.depth.md+' m ('+fishTxt(R.depth.n,0)+').'}));
    c2.append(h('h3',{class:'h3',text:T('Τα σημεία σου','Your spots')}));
    if(!R.spots.length) c2.append(h('p',{class:'sub',text:T('Δεν έχεις ακόμα ψάρι αυτού του είδους με θέση.','No catch of this species with a position yet.')}));
    else { var l3=h('div',{class:'mini-list'}); R.spots.forEach(function(z){
      /* όνομα σημείου (δικό σου σημείο ≤ 1,5 km, αλλιώς γνωστό μέρος κοντά)· συντεταγμένες μόνο όταν δεν υπάρχει όνομα */
      var nm=''; try{ nm=B.placeName?B.placeName({name:'',lat:z.lat,lon:z.lon}):''; }catch(e){} if(!nm) nm=z.lat.toFixed(4)+', '+z.lon.toFixed(4);
      l3.append(h('a',{class:'mrow',href:'#map',onclick:function(ev){ ev.preventDefault(); B.mapGo(z.lat,z.lon,15,null,{lab:fishTxt(z.n,z.pcs)}); }},h('span',{text:nm}),h('b',{text:fishTxt(z.n,z.pcs)+(z.kg?', '+B.num(z.kg,1)+' kg':'')}),B.icon('chev'))); }); c2.append(l3); }
  }
  page.append(c2);
  if(false) page.append(h('p',{class:'foot',text:T('Τρέχει μόνο στο κινητό σου. Ξεκινά από γενική γνώση για τα είδη και περνά στα δικά σου ψάρια όσο τα καταγράφεις.','Runs only on your phone. It starts from general knowledge about the species and moves to your own catches as you log them.')}));
  /* 1.14.37: «Ψάρια φίλου» (CSV) πήγε στον Λογαριασμό › Δεδομένα */
};

/* ---------- Δικά μου ---------- */
var LAB={
  block:function(i){ return (EN?PP.LIGHT_EN:PP.LIGHT_EL)[i]; },
  moon:function(i){ return [T('Νέα σελήνη','New moon'),T('Α΄ τέταρτο','First quarter'),T('Πανσέληνος','Full moon'),T('Δ΄ τέταρτο','Last quarter')][i]; },
  ptrend:function(i){ return [T('Πέφτει απότομα','Falling fast'),T('Πέφτει αργά','Falling slowly'),T('Σταθερή','Steady'),T('Ανεβαίνει','Rising')][i]; },
  wind:function(i){ return [T('Ήπιος, έως 3 Bft','Light, up to 3 Bft'),T('Μέτριος, 3–4 Bft','Moderate, 3–4 Bft'),T('Δυνατός, 5+ Bft','Strong, 5+ Bft')][i]; }
};
var TITLE={block:T('Φως','Light'),moon:T('Σελήνη','Moon'),ptrend:T('Πίεση','Pressure'),wind:T('Άνεμος','Wind')};
/* fc-style 1.14.285 (Πρόγνωση Δ, Dinos 11/12 09:36): η «Η προσωπική σου πρόγνωση» (πρώην «Δικά μου») ανοίγει ως σελίδα από το Ημερολόγιο › Στατιστικά και από το «Για σένα» */
B.fcMineSheet=function(){ var c7=null; try{ c7=JSON.parse(localStorage.getItem('alkyon-fc7')||'null'); }catch(e){}
  var fc=c7&&c7.fc&&c7.fc.days?c7.fc:null, body=h('div',{class:'fcmine'}), td=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  if(B.oppsCard) body.append(B.oppsCard(5));
  if(fc&&fc.nowLocal) B.fcMine(body,fc,{place:null,today:td}); else body.append(h('p',{class:'sub',text:T('Άνοιξε μία φορά την Πρόγνωση για να φανεί η σύγκριση με τη δική σου πρόγνωση.','Open the Forecast once to see the comparison with your own forecast.')}));
  return B.sheet({page:true,title:T('Η προσωπική σου πρόγνωση','Your personal forecast'),body:body}); };
B.fcMine=function(page,fc,ctx){
  /* 1.9.34: ψάρια χωρίς έξοδο → πρόσκληση να μπουν οι ώρες */
  if(B.tripFill){ var tf=B.tripFill.card(function(){ rerender(); }); if(tf) page.append(tf); }
  /* 1.9.59: τι κοινό είχαν οι μέρες που έπιασες */
  var F=function(k,card,hint){ return B.fcFoldCard?B.fcFoldCard(k,card,hint):card; };
  var ccLater=null; if(B.commonCard){ try{ ccLater=B.commonCard(); }catch(e){} } /* 1.14.42: πρώτα η κατάσταση της προσωπικής πρόγνωσης· οι αναλύσεις πτυσσόμενες από κάτω */
  var m=A().model(), p=m.progress, N=p.need;
  /* κατάσταση */
  var c=card(T('Η προσωπική σου πρόγνωση','Your personal forecast'),T('Μαθαίνει από τις εξόδους σου (πόσες ώρες ψάρευες) και από όσα έπιασες.','It learns from your trips (how long you fished) and what you caught.'));
  /* 1.14.37: «52 ✓» όταν έχει συμπληρωθεί, αλλιώς «3 από 15» */
  var need=function(v,n,dec){ var x=B.num(Math.min(v,999),dec||0); return v>=n?x+' ✓':x+T(' από ',' of ')+n; };
  /* 1.14.56: η γραμμή «Χρειάζονται τουλάχιστον…» έφυγε· οι μπάρες δείχνουν ήδη «5 από 10» */
  /* 27/11/2026: χωρίς καθόλου δεδομένα, μία πρόταση αντί για τρεις μπάρες με «0 από …» */
  if(!p.hours&&!p.sessions&&!p.catches) c.append(h('p',{class:'p',style:{margin:'8px 0 0'},text:T('Δεν έχει ακόμα δεδομένα. Χρειάζονται ','No data yet. It needs ')+N.hours+T(' ώρες ψαρέματος, ',' fishing hours, ')+N.sessions+T(' έξοδοι και ',' trips and ')+N.catches+T(' ψάρια.',' catches.')}));
  else c.append(bar(T('Ώρες','Hours'),Math.min(p.hours,N.hours),N.hours,need(p.hours,N.hours,p.hours<10?1:0),p.hours>=N.hours?'up':''),bar(T('Έξοδοι','Trips'),Math.min(p.sessions,N.sessions),N.sessions,need(p.sessions,N.sessions),p.sessions>=N.sessions?'up':''),bar(T('Ψάρια','Catches'),Math.min(p.catches,N.catches),N.catches,need(p.catches,N.catches),p.catches>=N.catches?'up':''));
  var v=m.valid, msg=!m.ready?T('Ανοίγει όταν γεμίσουν και οι τρεις.','Unlocks when all three are full.')
    :!v?T('Έτοιμη. Για να ελεγχθεί αν προβλέπει καλύτερα από τον μέσο όρο σου χρειάζονται 10 έξοδοι.','Ready. To check whether it predicts better than your average, 10 trips are needed.')
    :v.gain>0?T('Ελέγχθηκε σε ','Checked on ')+v.n+T(' εξόδους που δεν είδε: προβλέπει ',' trips it had not seen: it predicts ')+Math.round(v.gain*100)+T('% καλύτερα από τον μέσο όρο σου.','% better than your average.')
    :T('Ελέγχθηκε σε ','Checked on ')+v.n+T(' εξόδους: δεν προβλέπει ακόμα καλύτερα από τον μέσο όρο σου. Συνέχισε να καταγράφεις.',' trips: it does not yet predict better than your average. Keep logging.');
  c.append(h('p',{class:'p',style:{margin:'10px 0 0',fontWeight:'600'},text:msg}));
  page.append(c);

  /* σύγκριση γενικής και προσωπικής */
  var c3=card(T('Γενική και προσωπική','General and personal'),m.ready?null:T('Η προσωπική στήλη ανοίγει όταν υπάρχουν αρκετά δεδομένα.','The personal column unlocks when there is enough data.'));
  var pTrial=m.ready&&!(m.valid&&m.valid.gain>0); /* 1.14.37: σε δοκιμή μέχρι να αποδειχτεί καλύτερη από τον μέσο όρο */
  var tb=h('div',{class:'cmp'+(pTrial?' trial':'')},h('span'),h('span',{class:'ch',text:T('Γενική','General')}),h('span',{class:'ch',text:pTrial?T('Προσωπική · σε δοκιμή','Personal · in trial'):T('Προσωπική','Personal')}));
  var nk=fc.nowLocal.slice(0,13)+':00', ag=0, tot=0;
  (fc.days||[]).forEach(function(d){
    var pd=m.ready?PP.day(m,d,d.date===ctx.today?nk:null):null, g=d.safe?d.best:null, pe=pd&&pd.safe?pd.best:null;
    if(d.win&&pd&&pd.win){ tot++; if(d.win.s<=pd.win.e&&pd.win.s<=d.win.e) ag++; }
    var cell=function(val,w){ return h('span',{class:'cc'},h('b',{text:val==null?'–':String(val)}),h('small',{text:w?B.pad(w.s)+':00–'+B.pad((w.e+1)%24)+':00':''})); };
    if(g==null&&pe==null) return;   /* 1.14.43: μέρα χωρίς βαθμό και στις δύο (π.χ. σήμερα το βράδυ) δεν πιάνει γραμμή με δύο παύλες */
    tb.append(h('span',{class:'cd',text:B.dayName(d.date,ctx.today)}),cell(g,d.win),m.ready?cell(pe,pd&&pd.win):h('span',{class:'cc lock',text:'—'}));
  });
  c3.append(tb);
  if(m.ready&&tot) c3.append(h('p',{class:'sub',style:{margin:'10px 0 0'},text:T('Συμφωνούν στην ώρα ','They agree on the time ')+ag+T(' από ',' of ')+tot+T(' μέρες.',' days.')+(pTrial?T(' Η προσωπική είναι ακόμα σε δοκιμή: εμπιστέψου τη γενική.',' The personal one is still in trial: trust the general one.'):'')}));
  /* 1.14.56: όσο η προσωπική δεν έχει ανοίξει, ο πίνακας είχε μια στήλη με παύλες και επαναλάμβανε τους βαθμούς της λωρίδας ημερών· δεν εμφανίζεται */
  if(m.ready) page.append(F('mgp',c3,m.ready?T('βαθμός και ώρα ανά μέρα','score and time per day'):T('ανοίγει με αρκετά δεδομένα','unlocks with enough data')));
  if(ccLater) page.append(F('mcommon',ccLater,T('συνθήκες, δόλωμα, τεχνική, βάθος','conditions, bait, technique, depth')));

  /* μοτίβα */
  if(m.ready){ var c4=card(T('Τα μοτίβα σου','Your patterns'),T('Πόσο πάνω ή κάτω από τον μέσο όρο σου πιάνεις σε κάθε συνθήκη.','How far above or below your average you catch in each condition.'));
    var patD=h('div'), patUp=[], patDn=[];
    Object.keys(TITLE).forEach(function(k){ var F=m.factors[k], mx=Math.max.apply(null,F.map(function(x){ return x.m; }));
      patD.append(h('h3',{class:'h3',text:TITLE[k]}));
      F.forEach(function(x,i){ if(!x.h) return; if(x.m>=1.15) patUp.push([x.m,LAB[k](i)]); else if(x.m<=0.85) patDn.push([x.m,LAB[k](i)]); patD.append(bar(LAB[k](i),x.m,mx,'×'+B.num(x.m,1),x.m>=1.15?'up':x.m<=0.85?'down':'')); }); });
    /* 1.14.45: πρώτα το συμπέρασμα, οι μπάρες στις «Λεπτομέρειες» */
    patUp.sort(function(a,b){ return b[0]-a[0]; }); patDn.sort(function(a,b){ return a[0]-b[0]; });
    var chips=function(a,cls){ return h('div',{class:'patchips'},a.slice(0,4).map(function(x){ return h('span',{class:'patchip '+cls},h('b',{text:x[1]}),h('i',{text:'×'+B.num(x[0],1)})); })); };
    if(patUp.length) c4.append(h('p',{class:'patl',text:T('Πιάνεις περισσότερο με:','You catch more with:')}),chips(patUp,'up'));
    if(patDn.length) c4.append(h('p',{class:'patl',text:T('Πιάνεις λιγότερο με:','You catch less with:')}),chips(patDn,'down'));
    if(!patUp.length&&!patDn.length) c4.append(h('p',{class:'sub',text:T('Καμία συνθήκη δεν ξεχωρίζει ακόμα.','No condition stands out yet.')}));
    c4.append(h('details',{class:'spmore patmore'},h('summary',{text:T('Λεπτομέρειες','Details')}),patD));
    page.append(F('mpat',c4,T('φως, σελήνη, πίεση, άνεμος','light, moon, pressure, wind'))); }

  /* ο βαθμός στην πράξη */
  var cb=A().calib(), c5=card(T('Ο βαθμός στην πράξη','The score in practice'),T('Ψάρια ανά ώρα ψαρέματος, ανάλογα με τον βαθμό που έδινε η εφαρμογή εκείνη την ώρα.','Catches per fishing hour, by the score the app gave at that hour.'));
  var cmx=Math.max.apply(null,cb.bins.map(function(b){ return b.rate||0; }).concat([0.01]));
  cb.bins.forEach(function(b,i){ c5.append(bar([T('Κάτω από 60','Below 60'),'60–79','80+'][i],b.rate||0,cmx,b.h>0?B.num(b.rate,2)+T(' /ώρα',' /h'):'—')); });
  c5.append(h('p',{class:'p',style:{margin:'10px 0 0',fontWeight:'600'},text:!cb.ok?T('Χρειάζονται τουλάχιστον 6 έξοδοι με καταγεγραμμένο βαθμό (τώρα ','Needs at least 6 trips with the score recorded (now ')+cb.n+').'
    :cb.ratio===Infinity||cb.ratio>=1.3?T('Ο βαθμός βοηθά: στις ώρες με υψηλό βαθμό πιάνεις περισσότερα.','The score helps: you catch more at well-scored hours.')
    :T('Δεν φαίνεται ακόμα διαφορά ανάμεσα σε υψηλό και χαμηλό βαθμό στα δικά σου νερά.','No clear difference between high and low scores in your waters yet.')}));
  /* 1.14.37: κάρτες ελέγχου μόνο όταν έχουν στοιχεία· αλλιώς μία κάρτα προόδου στο τέλος */ var pend=[];
  if(cb.ok) page.append(c5); else pend.push([T('Με βαθμό ανά ώρα','With hourly score'),cb.n,6]);

  /* 1.9.33: Alkyon ή «μόνο σελήνη»; με τα δικά σου ψάρια */
  var vm=A().vsMoon?A().vsMoon():null;
  if(vm){ var c7=card(T('Alkyon ή μόνο σελήνη;','Alkyon or moon only?'),T('Πόσο πιο πολλά ψάρια πιάνεις στις «καλές» ώρες κάθε μεθόδου σε σχέση με τις υπόλοιπες. Μόνο σελήνη = όπως οι σελίδες ηλιοσεληνιακών ωρών (κύρια/δευτερεύουσα ±1 ώρα, νέα σελήνη/πανσέληνος).','How many more fish you catch in each method’s “good” hours than in the rest. Moon only = like solunar-time sites (major/minor ±1 hour, new/full moon).'));
    var R=function(G){ var r=vm.rate; return [r(G.hi),r(G.lo)]; }, rows=[['Alkyon',vm.A,vm.rA],[T('Σελήνη','Moon'),vm.M,vm.rM]];
    var mxr=Math.max.apply(null,[vm.rA,vm.rM].map(function(x){ return x==null||x===Infinity?0:x; }).concat([1.01]));
    rows.forEach(function(r){ var G=r[1], q=R(G), lab=r[2]==null?'—':r[2]===Infinity?'∞':'×'+B.num(r[2],1);
      c7.append(bar(r[0],r[2]==null?0:r[2]===Infinity?mxr:r[2],mxr,lab,r[2]!=null&&r[2]>=1.3?'up':r[2]!=null&&r[2]<=0.9?'down':''));
      c7.append(h('p',{class:'sub',style:{margin:'0 0 8px'},text:T('καλές ώρες: ','good hours: ')+(q[0]==null?'—':B.num(q[0],2)+T(' ψάρια/ώρα',' fish/h'))+' ('+B.num(G.hi.h,1)+T(' ώρ.',' h')+') · '+T('υπόλοιπες: ','others: ')+(q[1]==null?'—':B.num(q[1],2)+T(' ψάρια/ώρα',' fish/h'))+' ('+B.num(G.lo.h,1)+T(' ώρ.',' h')+')'})); });
    var verdict=!vm.ok?T('Χρειάζονται τουλάχιστον 6 έξοδοι με «Ξεκινώ» και «Τέλος» και αρκετές ώρες σε κάθε ομάδα (τώρα ','Needs at least 6 trips with Start and End and enough hours in each group (now ')+vm.n+T(' έξοδοι).',' trips).')
      :(vm.rA||0)>=(vm.rM||0)*1.15?T('Στα δικά σου νερά το Alkyon προβλέπει καλύτερα από τη σελήνη μόνο.','In your waters Alkyon predicts better than the moon alone.')
      :(vm.rM||0)>=(vm.rA||0)*1.15?T('Στα δικά σου νερά η σελήνη μόνη της προβλέπει καλύτερα. Πες μας το και θα το διορθώσουμε.','In your waters the moon alone predicts better. Tell us and we will adjust the weights.')
      :T('Μέχρι τώρα προβλέπουν περίπου το ίδιο.','So far they predict about the same.');
    c7.append(h('p',{class:'p',style:{margin:'6px 0 0',fontWeight:'600'},text:verdict}));
    c7.append(h('p',{class:'foot',text:T('×1 = καμία διαφορά. Όσο μεγαλύτερο, τόσο καλύτερα ξεχωρίζει η μέθοδος τις ώρες που πιάνεις. Μετρούν μόνο οι έξοδοι όπου η εφαρμογή κράτησε τον βαθμό κάθε ώρας.','×1 = no difference. The bigger, the better the method picks the hours you catch. Only trips where the app kept the hourly score count.')}));
    if(vm.ok) page.append(c7); else pend.push([T('Με Έναρξη και Τέλος','With Start and End'),vm.n,6]); }

  /* 1.9.50: πρόγνωση και «Πώς ήταν»: μέσος βαθμός της πρόγνωσης στις εξόδους που σημείωσες καλές / μέτριες / τίποτα */
  (function(){ if(!B.RATE) return; var tr=B.store.raw('trips').filter(function(t){ return !t.deleted&&t.rate!=null&&Array.isArray(t.scoreH)&&t.scoreH.length; });
    var c8=card(T('Πρόγνωση και πώς ήταν','Forecast vs how it went'),T('Ο μέσος βαθμός της πρόγνωσης στις εξόδους που σημείωσες «Καλό», «Μέτριο» ή «Τίποτα». Αν η πρόγνωση δουλεύει, το «Καλό» έχει τον μεγαλύτερο βαθμό.','The average forecast score on trips you marked “Good”, “So-so” or “Nothing”. If the forecast works, “Good” has the highest score.'));
    var g={}; tr.forEach(function(t){ var sv=t.scoreH.map(function(r){ return r[1]; }), m=sv.reduce(function(a,b){ return a+b; },0)/sv.length; (g[t.rate]=g[t.rate]||[]).push(m); });
    var av=function(a){ return a&&a.length?a.reduce(function(x,y){ return x+y; },0)/a.length:null; };
    B.RATE.forEach(function(o){ var a=g[o[0]], v=av(a); c8.append(bar(o[1],v||0,100,v==null?'—':Math.round(v)+' ('+a.length+T(' έξ.',' trips')+')',o[0]===2?'up':o[0]===0?'down':'')); });
    var vG=av(g[2]), vN=av(g[0]);
    c8.append(h('p',{class:'p',style:{margin:'6px 0 0',fontWeight:'600'},text:tr.length<5?T('Χρειάζονται τουλάχιστον 5 έξοδοι με «Πώς ήταν» (τώρα ','Needs at least 5 trips with “How was it” (now ')+tr.length+T('). Η ερώτηση βγαίνει στο τέλος κάθε εξόδου.','). The question appears at the end of each trip.')
      :vG!=null&&vN!=null?(vG-vN>=5?T('Η πρόγνωση συμφωνεί: οι καλές σου έξοδοι είχαν υψηλότερο βαθμό.','The forecast agrees: your good trips had a higher score.'):vN-vG>=5?T('Η πρόγνωση δεν συμφωνεί ακόμα: οι έξοδοι χωρίς ψάρι είχαν υψηλότερο βαθμό.','The forecast does not agree yet: trips with nothing had a higher score.'):T('Μέχρι τώρα δεν φαίνεται διαφορά.','No clear difference so far.'))
      :T('Χρειάζονται έξοδοι και «Καλό» και «Τίποτα» για σύγκριση.','Needs both “Good” and “Nothing” trips to compare.')}));
    if(tr.length>=5) page.append(c8); else pend.push([T('Με «Πώς ήταν;»','With «How was it?»'),tr.length,5]); })();
  if(pend.length&&pend.some(function(x){ return x[1]>0; })){ var cp=card(T('Έλεγχος της πρόγνωσης','Checking the forecast'),T('Όταν μαζευτούν αρκετές έξοδοι, εδώ θα φαίνεται πόσο έπεσε μέσα η πρόγνωση στα δικά σου νερά: ψάρια ανά ώρα ανάλογα με τον βαθμό, Alkyon ή μόνο σελήνη, και πρόγνωση σε σχέση με το «Πώς ήταν».','Once there are enough trips, this shows how right the forecast was in your waters: fish per hour by score, Alkyon vs moon only, and forecast vs «How was it».'));
    cp.append(h('p',{class:'patl',text:T('Έξοδοι που μετράνε ως τώρα:','Trips that count so far:')}));
    pend.forEach(function(x){ cp.append(bar(x[0],Math.min(x[1],x[2]),x[2],x[1]+T(' από ',' of ')+x[2])); });
    cp.append(h('p',{class:'sub',style:{margin:'8px 0 0'},text:T('Πάτα Έναρξη και Τέλος σε κάθε έξοδο και απάντα στο «Πώς ήταν;».','Tap Start and End on each trip and answer «How was it?».')})); page.append(cp); }

  /* πρόσφατες έξοδοι */
  var S=PP.sessionsOf(A().trips()).sort(function(a,b){ return b.startMs-a.startMs; }).slice(0,6);
  if(S.length){ var bites=A().act(), utc=A().utcMin(), c6=card(T('Πρόσφατες έξοδοι','Recent trips')), l=h('div',{class:'mini-list'});
    S.forEach(function(s){ var hrs=(s.endMs-s.startMs)/3600000, n=s.manual?(+s.count||0):bites.filter(function(b){ var ms=PP.biteMs(b,utc); return ms!=null&&ms>=s.startMs-600000&&ms<=s.endMs+600000; }).length;
      l.append(h('div',{class:'mrow'},h('span',{text:s.date?B.dayName(s.date)+' '+B.dateShort(s.date):''}),h('b',{text:B.num(hrs,1)+' h, '+n+' '+T(n===1?'ψάρι':'ψάρια',n===1?'catch':'catches')}))); });
    c6.append(l); page.append(F('mrecent',c6,S.length+T(' τελευταίες',' most recent'))); }
  page.append(h('p',{class:'foot'},T('Έξοδος χωρίς καταγραφή; ','A trip you did not log? '),h('button',{type:'button',class:'linkbtn',text:T('Πρόσθεσε παλιά έξοδο','Add a past trip'),onclick:function(){ if(B.pastTrip) B.pastTrip(); else location.hash='#log'; }}),'.')); /* 1.4.0: όχι πια στην κλασική */
};
})();
