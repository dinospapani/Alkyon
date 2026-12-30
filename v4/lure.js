/* Alkyon 4 · Τεχνητά, Φάση 1 (29/11/2026): μόνο σωστή καταγραφή, μόνο προσωπικά δεδομένα.
   - Πεδία ανά τύπο τεχνητού (καλαμαριέρα, πλάνος, χελάκι/σιλικόνη, σουπιά συρτής, jig) με σταθερή παλέτα χρωμάτων. Το παλιό ελεύθερο «color» μένει συμπληρωμένο.
   - Τρόπος ψαρέματος στην έξοδο, «Κουτί της βραδιάς» (έως 5), ένα ή δύο καλάμια, «Στο νερό τώρα» / «Άλλαξα» με ένα πάτημα.
   - Κάθε τσίμπημα παίρνει μόνο του το τεχνητό που είναι στο νερό· με δύο καλάμια ρωτά «Με ποια;».
   - Αυτόματα στο τσίμπημα: ταχύτητα από το GPS· φως στο βάθος (από ήλιο/φεγγάρι/σύννεφα του bitewx)· στρώμα όταν είναι γνωστά βάθος τεχνητού και βυθός.
   - Σύνοψη στην έξοδο: γραμμή χρόνου, τσιμπήματα ανά ώρα για κάθε τεχνητό, διόρθωση «από τις 21:30 είχα…». Αβέβαια διαστήματα δεν μετρούν.
   Τίποτα δεν πάει στα ανώνυμα δεδομένα (contrib) ή στα στιγμιότυπα πρόγνωσης· οι φίλοι δεν βλέπουν τίποτα από αυτά (friend_view δίνει μόνο είδος/πλήθος/βάρος/μήκος/ημερομηνία/ώρα).
   Ο βαθμός, τα «Καλύτερα σημεία» και οι ειδοποιήσεις δεν αλλάζουν. Ψαροντούφεκο: χωρίς τεχνητά. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
/* ---------- παλέτα ---------- */
var PAL=[['pink',T('ροζ','pink'),'#ff6fae',/ροζ|pink|φούξια|fuchsia|magenta/i],['orange',T('πορτοκαλί','orange'),'#ff8a2b',/πορτοκ|orange/i],['red',T('κόκκινο','red'),'#d6332b',/κόκκιν|κοκκιν|red\b/i],
  ['purple',T('μωβ','purple'),'#7b4bb7',/μωβ|purple|violet/i],['blue',T('μπλε','blue'),'#2f6fd6',/μπλε|γαλάζ|blue/i],['green',T('πράσινο','green'),'#2e9e5b',/πράσιν|green/i],
  ['chart',T('λαχανί','chartreuse'),'#b6e02e',/λαχαν|chartreuse|lime/i],['yellow',T('κίτρινο','yellow'),'#f5d33a',/κίτριν|yellow/i],['white',T('άσπρο','white'),'#f4f4f4',/άσπρ|λευκ|white|pearl|πέρλ/i],
  ['natural',T('φυσικό','natural'),'#b08d5b',/φυσικ|natural|γαρίδ|shrimp|σαρδέλ|sardine/i],['brown',T('καφέ','brown'),'#7a4a2a',/καφ|brown/i],['black',T('μαύρο','black'),'#222222',/μαύρ|black/i],
  ['silver',T('ασημί','silver'),'#c0c6cc',/ασημ|silver/i],['gold',T('χρυσό','gold'),'#d4a62a',/χρυσ|gold/i],['glow',T('φωσφοριζέ','glow'),'#c8ffb0',/φωσφορ|glow|lumi/i],
  ['holo',T('holo / ουράνιο τόξο','holo / rainbow'),'linear-gradient(90deg,#f66,#fd6,#6f6,#6cf,#c6f)',/holo|ουράνι|rainbow|ιριδ/i],['clear',T('διάφανο','clear'),'#e8f4f8',/διάφαν|clear|transparent/i]];
var FOIL=[['none',T('χωρίς','none')],['silver',T('ασημί','silver')],['gold',T('χρυσό','gold')],['red',T('κόκκινο','red')],['holo',T('holo / ουράνιο τόξο','holo / rainbow')],['glow',T('φωσφοριζέ','glow')],['marble',T('μάρμαρο','marble')]];
function pal(k){ for(var i=0;i<PAL.length;i++) if(PAL[i][0]===k) return PAL[i]; return null; }
function palName(k){ var p=pal(k); if(p) return p[1]; for(var i=0;i<FOIL.length;i++) if(FOIL[i][0]===k) return FOIL[i][1]; return k||''; }
/* παλιό ελεύθερο κείμενο → κλειδιά (π.χ. «ροζ/ασημί» → ['pink','silver']) */
function colorKeys(txt){ var out=[]; String(txt||'').split(/[\/,+&·\-]|\s+και\s+|\s+and\s+/i).forEach(function(part){ for(var i=0;i<PAL.length;i++){ if(PAL[i][3].test(part)&&out.indexOf(PAL[i][0])<0){ out.push(PAL[i][0]); break; } } }); return out; }
/* ---------- ομάδες πεδίων ανά τύπο ---------- */
var GRP={egi:'egi',minnow:'plug',crank:'plug',jerk:'plug',pencil:'plug',popper:'plug',troll:'plug',soft:'soft',head:'soft',trsq:'trsq',skirt:'trsq',feather:'trsq',octo:'soft',jig:'jig',slow:'jig',micro:'jig',inch:'jig',tai:'jig',spoon:'jig'};
var MANAGED=['cloth','foil','sizeEgi','back','belly','len','dive','buoy','cl','tail','kn','glow','cl2','sink','act'];
/* m-lure-more (Dinos 17/12 22:07, κριτική #14): τύπος κίνησης ανά ομάδα. Κλειδιά σταθερά (όχι κείμενο), όλα προαιρετικά. */
var ACT=[['wobble',T('Κούνημα (wobble)','Wobble')],['roll',T('Κύλισμα (roll)','Roll')],['wr',T('Κούνημα + κύλισμα','Wobble + roll')],['wtd',T('Ζιγκ-ζαγκ (walk the dog)','Walk the dog')],['dart',T('Απότομα αριστερά-δεξιά (darting)','Darting')],['pop',T('Popping (πιτσιλιά)','Popping')],['flutter',T('Φτερούγισμα στην πτώση (flutter)','Flutter on the fall')],['vib',T('Δόνηση (vibration)','Vibration')],['spin',T('Περιστροφή (spinner)','Spin')],['swim',T('Κολύμπι ουράς (swimbait)','Tail swim')]];
var ACTG={plug:['wobble','roll','wr','wtd','dart','pop'],jig:['flutter','dart','vib'],soft:['swim','dart','flutter'],trsq:['swim','dart'],col:['vib','spin','flutter','wobble'],egi:['dart']};
B.lureAct=function(k){ for(var i=0;i<ACT.length;i++) if(ACT[i][0]===k) return ACT[i][1]; return ''; };
function grpOf(kind){ return GRP[kind]||null; }
/* ομάδα πεδίων στη φόρμα: όπως το GRP, και spinner / vibration / σαβίκι / άλλο με «Χρώμα» και «Δεύτερο χρώμα» (29/11). Το GRP μένει ίδιο για τις προτάσεις. */
function fgOf(kind){ return GRP[kind]||(kind==='spin'||kind==='vib'||kind==='sabiki'||kind==='other'?'col':null); }
/* πεδία στη φόρμα του εξοπλισμού: επιστρέφει {el, read(o), sync(kind)} */
B.lureFields=function(e,kindSel){ e=e||{}; var box=h('div',{class:'lfx'});
  function palSel(v,lab){ var s=h('select',{class:'select'}); s.append(h('option',{value:'',text:T('— δεν ορίζω —','— not set —')})); PAL.forEach(function(p){ s.append(h('option',{value:p[0],text:p[1],selected:v===p[0]})); }); s.value=v||''; return [lab,s]; }
  function sel(opts,v){ var s=h('select',{class:'select'}); s.append(h('option',{value:'',text:T('— δεν ορίζω —','— not set —')})); opts.forEach(function(o){ s.append(h('option',{value:o[0],text:o[1]})); }); s.value=v||''; return s; }
  function num(v,ph){ var i=h('input',{type:'number',inputmode:'decimal',step:'any',min:'0',value:v==null?'':String(v),placeholder:ph||''}); return i; }
  function fld(lab,el){ return h('label',{class:'fld'},h('span',{text:lab}),el); }
  var old=colorKeys(e.color);
  /* κάθε ομάδα έχει τα δικά της κουτιά: ένα στοιχείο DOM μπαίνει μόνο σε ένα σημείο (πριν, τα κοινά Χρώμα / Δεύτερο χρώμα / Μήκος
     μετακινούνταν στην τελευταία ομάδα και η σιλικόνη, η ζόκα, η σουπιά συρτής και το minnow έμεναν χωρίς κουτί) */
  function inG(g){ return fgOf(e.kind)===g; }
  function lenF(g){ return num(inG(g)?e.len:null,T('cm','cm')); }
  function clF(g,i){ return palSel(inG(g)?(i?e.cl2:e.cl)||old[i]||'':'','')[1]; }
  var F={egi:{glow:h('input',{type:'checkbox',checked:!!(e.glow&&inG('egi'))}),cloth:palSel(e.cloth||(e.kind==='egi'?old[0]:''),T('Πανί','Cloth'))[1],foil:sel(FOIL,e.foil||(e.kind==='egi'&&old[1]&&FOIL.some(function(x){ return x[0]===old[1]; })?old[1]:'')),sizeEgi:sel([['1.8','1.8'],['2.0','2.0'],['2.2','2.2'],['2.5','2.5'],['3.0','3.0'],['3.5','3.5'],['4.0','4.0']],e.sizeEgi),sink:num(inG('egi')?e.sink:null,T('δευτ./m','s/m'))},
    plug:{back:palSel(e.back||(inG('plug')?old[0]:''),'')[1],belly:palSel(e.belly||(inG('plug')?old[1]:''),'')[1],len:lenF('plug'),dive:num(e.dive,T('m','m')),sink:num(inG('plug')?e.sink:null,T('π.χ. 3 (δευτ. για 1 m)','e.g. 3 (s per 1 m)')),
      buoy:sel([['float',T('επιπλέει','floating')],['sink',T('βυθίζεται','sinking')],['susp',T('αιωρείται','suspending')]],e.buoy)},
    soft:{cl:clF('soft',0),cl2:clF('soft',1),len:lenF('soft'),tail:sel([['paddle',T('paddle','paddle')],['curly',T('curly (σπιράλ)','curly')],['straight',T('ίσια','straight')],['split',T('διχαλωτή','split')]],e.tail)},
    trsq:{cl:clF('trsq',0),cl2:clF('trsq',1),len:lenF('trsq'),kn:num(e.kn,T('kn','kn'))},
    col:{cl:clF('col',0),cl2:clF('col',1)},
    jig:{cl:clF('jig',0),cl2:clF('jig',1),glow:h('input',{type:'checkbox',checked:!!e.glow}),sink:num(inG('jig')?e.sink:null,T('δευτ./m','s/m'))}};
  /* m-lure-more: κίνηση ανά ομάδα */
  Object.keys(ACTG).forEach(function(g){ if(F[g]) F[g].act=sel(ACT.filter(function(a){ return ACTG[g].indexOf(a[0])>=0; }),inG(g)?e.act:''); });
  var ACTL=T('Κίνηση','Action'), CL=T('Χρώμα','Colour'), CL2=T('Δεύτερο χρώμα','Second colour'), LEN=T('Μήκος (cm)','Length (cm)'), SNK=T('Βύθιση (δευτ. ανά μέτρο)','Sink rate (seconds per metre)');
  var rows={egi:[fld(T('Πανί','Cloth'),F.egi.cloth),fld(T('Ταινία (foil)','Foil'),F.egi.foil),fld(T('Μέγεθος (#)','Size (#)'),F.egi.sizeEgi),h('label',{class:'tg'},F.egi.glow,h('span',{text:T('Φωσφοριζέ (glow)','Glow')})),fld(SNK,F.egi.sink)], /* nc253: glow και στις καλαμαριέρες */
    plug:[fld(T('Χρώμα πλάτης','Back colour'),F.plug.back),fld(T('Χρώμα κοιλιάς','Belly colour'),F.plug.belly),fld(LEN,F.plug.len),fld(T('Μέγιστο βάθος πλεύσης (m)','Max running depth (m)'),F.plug.dive),fld(T('Επίπλευση','Buoyancy'),F.plug.buoy),fld(SNK,F.plug.sink),fld(ACTL,F.plug.act)],
    soft:[fld(CL,F.soft.cl),fld(CL2,F.soft.cl2),fld(LEN,F.soft.len),fld(T('Ουρά','Tail'),F.soft.tail)],
    trsq:[fld(CL,F.trsq.cl),fld(CL2,F.trsq.cl2),fld(LEN,F.trsq.len),fld(T('Ταχύτητα συρτής (kn)','Trolling speed (kn)'),F.trsq.kn)],
    col:[fld(CL,F.col.cl),fld(CL2,F.col.cl2)],
    jig:[fld(CL,F.jig.cl),fld(CL2,F.jig.cl2),h('label',{class:'tg'},F.jig.glow,h('span',{text:T('Φωσφοριζέ (glow)','Glow')})),fld(SNK,F.jig.sink)]};
  ['jig','soft','trsq','col','egi'].forEach(function(g){ rows[g].push(fld(ACTL,F[g].act)); }); /* m-lure-more */
  var pSink=rows.plug[5]; function pSinkVis(){ pSink.hidden=F.plug.buoy.value!=='sink'&&!F.plug.sink.value; } F.plug.buoy.addEventListener('change',pSinkVis); pSinkVis(); /* βύθιση μόνο για βυθιζόμενα σκληρά */
  var groups={}; Object.keys(rows).forEach(function(g){ groups[g]=h('div',{class:'lfg','data-g':g,hidden:true},rows[g]); box.append(groups[g]); });
  function sync(){ var g=fgOf(kindSel?kindSel.value:e.kind); Object.keys(groups).forEach(function(k){ groups[k].hidden=k!==g; }); }
  if(kindSel) kindSel.addEventListener('change',sync); sync();
  function read(o){ MANAGED.forEach(function(k){ delete o[k]; }); var g=fgOf(o.kind); if(!g) return o; var cols=[];
    var f=F[g];
    function v(k){ var x=f[k]; if(!x) return ''; if(x.type==='checkbox') return x.checked; return x.value; }
    function n(k){ var x=f[k]?parseFloat(String(f[k].value).replace(',','.')):0; return x>0?x:null; }
    if(g==='egi'){ if(v('cloth')){ o.cloth=v('cloth'); cols.push(o.cloth); } if(v('foil')){ o.foil=v('foil'); if(o.foil!=='none') cols.push(o.foil); } if(v('sizeEgi')) o.sizeEgi=v('sizeEgi'); }
    if(g==='plug'){ if(v('back')){ o.back=v('back'); cols.push(o.back); } if(v('belly')){ o.belly=v('belly'); cols.push(o.belly); } if(n('len')) o.len=n('len'); if(n('dive')) o.dive=n('dive'); if(v('buoy')) o.buoy=v('buoy'); }
    if(g==='soft'||g==='trsq'||g==='jig'||g==='col'){ if(v('cl')){ o.cl=v('cl'); cols.push(o.cl); } if(v('cl2')){ o.cl2=v('cl2'); cols.push(o.cl2); } if(n('len')) o.len=n('len'); }
    if(g==='egi'||g==='jig'||g==='plug'){ var sv=n('sink'); if(sv) o.sink=sv; } /* m-lure-more: και στα σκληρά (βυθιζόμενα) */
    if(v('act')) o.act=v('act'); /* Φάση 3α: βύθιση για τη φωνητική αντίστροφη μέτρηση */
    if(g==='soft'&&v('tail')) o.tail=v('tail'); if(g==='trsq'&&n('kn')) o.kn=n('kn'); if((g==='jig'||g==='egi')&&v('glow')) o.glow=true;
    /* συμβατότητα: το παλιό ελεύθερο «color» μένει συμπληρωμένο (το διαβάζουν παλιές εκδόσεις και «Τι δουλεύει τώρα») */
    if(!o.color&&cols.length) o.color=cols.map(palName).join('/');
    return o; }
  return {el:box,read:read,sync:sync}; };
/* σύντομη περιγραφή χρώματος για κουμπιά/λίστες */
function lureColors(t){ if(!t) return []; var g=grpOf(t.kind), a=g==='egi'?[t.cloth,t.foil&&t.foil!=='none'?t.foil:null]:g==='plug'?[t.back,t.belly]:[t.cl,t.cl2]; a=a.filter(Boolean); return a.length?a:colorKeys(t.color); }
/* fixes-1206b (1.14.171, screenshot Dinos 18:56: «στο νερό» με άδειο κύκλο): τεχνητό χωρίς χρώματα → το σχέδιο του είδους του (tackle-art) αντί για άδειο κύκλο */
function swatch(t){ var c=lureColors(t), p0=pal(c[0]), p1=pal(c[1]); if(!p0&&t&&B.tkArt){ try{ return h('i',{class:'lsw art','aria-hidden':'true',html:B.tkArt('lure',t.kind||'')}); }catch(e){} } var bg=p0?(p1?'linear-gradient(135deg,'+(p0[2].indexOf('gradient')<0?p0[2]:'#ccc')+' 50%,'+(p1[2].indexOf('gradient')<0?p1[2]:'#ccc')+' 50%)':p0[2]):'var(--surface-2)'; return h('i',{class:'lsw',style:{background:bg},'aria-hidden':'true'}); }
function tk(id){ try{ return B.store.get('tackle',id); }catch(e){ return null; } }
function label(t){ if(!t) return T('άγνωστο','unknown'); var c=lureColors(t).map(palName).join('/'); return (t.name||'')+(c&&(t.name||'').toLowerCase().indexOf(c.toLowerCase())<0?' · '+c:'')+(t.sizeEgi?' #'+t.sizeEgi:t.len?' '+t.len+' cm':''); }
function myLures(){ var pr=B.prof?B.prof():'boat'; try{ return B.store.raw('tackle').filter(function(x){ return x&&!x.deleted&&x.type==='lure'&&!x.archived&&(!x.water||(pr==='lake'?x.water==='fresh':x.water==='sea')); }); }catch(e){ return []; } }
function spear(){ return (B.prof?B.prof():'')==='spear'; }
/* ---------- έξοδος: τρόπος, κουτί, καλάμια ---------- */
var MODES=[['shore',T('Στεριά','Shore')],['drift',T('Κάθετο / drift','Vertical / drift')],['troll',T('Συρτή','Trolling')],['deep',T('Βαθιά','Deep')]];
function safe(){ return ls.get('alkyon-safe',{})||{}; }
function setSafe(patch){ var s=safe(); if(!s.active) return null; var n=Object.assign({},s,patch); ls.set('alkyon-safe',n); return n; }
function usage(k){ var u=ls.get('alkyon-lure-usage',{})||{}; u[k]=(u[k]||0)+1; ls.set('alkyon-lure-usage',u); }
/* m-tripstart β1 (Dinos 18/12 09:18 «Ναι»): «Τεχνική και εξοπλισμός» — μία τεχνική ανά τύπο εξόδου (λεξιλόγιο των τεχνητών, B.lureTech + «Βυθού»),
   σετ από τον Εξοπλισμό (σετ = καλάμια, rods = min(2, σετ)), κουτιά/τσάντες, τεχνητά απόψε 1–5 (το 1 μπαίνει πρώτο), αρματωσιά στη Βαθιά καθετή (lure-adv),
   νύχτα (φως, «χωρίς τσίμπημα») μόνο στο Καλαμάρι ή μετά τη δύση. Μνήμη ανά τύπο (alkyon-trip-last-<τύπος>)· ΠΟΤΕ ασφάλεια (διακόπτης/σήμα/επαφή).
   Ο server δεν παίρνει τίποτα από αυτά (μένουν στο τοπικό lure). Το mode (troll/drift/deep/shore) βγαίνει από την τεχνική, όπως πριν. */
var TOPT={boat:['troll','vert','deep','jig','squid'],shore:['cast','bottom','squid','octo'],lake:['cast','bottom']};
function techName(k){ return k==='bottom'?T('Βυθού (δόλωμα)','Bottom (bait)'):(B.lureTech?B.lureTech.name(k):k); }
function techMode(k,pr){ return {troll:'troll',vert:'drift',deep:'deep',jig:'drift',squid:pr==='boat'?'drift':'shore',octo:pr==='boat'?'drift':'shore',cast:'shore',bottom:'shore'}[k]||null; }
function modeTech(m,pr){ var o=TOPT[pr]||[], k={troll:'troll',deep:'deep',drift:'vert',shore:'cast'}[m]; return o.indexOf(k)>=0?k:''; }
function nightNow(due){ try{ var p=B.lastPos?B.lastPos():null; if(!p||!window.PF||!PF.sunMoon) return true; var d=new Date(), tz=-d.getTimezoneOffset(), sm=PF.sunMoon(d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()),p.lat,p.lon,tz); if(!sm) return true;
  var now=d.getHours()*60+d.getMinutes(), end=due?now+Math.max(0,(due-Date.now())/60000):now; return now<sm.rise||end>=sm.set-30; }catch(e){ return true; } }
B.lureTripTech={OPT:TOPT,name:techName,mode:techMode,night:nightNow};
/* m-tripstart-gear (brief c2): τεχνικές Έναρξης ενός σετ. Πρώτα το ρητό πεδίο techs (φόρμα σετ)· αλλιώς η «Τεχνική σετ» του Εξοπλισμού (ρητή επιλογή, όχι μαντεψιά):
   egi→Καλαμάρι, troll→Συρτή, slow/tai→Κάθετο, slj→Jigging, lrf/shoreL/shoreH→Πέταγμα. Σετ χωρίς τεχνική = καμία (δεν τσεκάρεται ποτέ αυτόματα). */
var SETMAP={egi:['squid'],troll:['troll'],slow:['vert'],tai:['vert'],slj:['jig'],lrf:['cast'],shoreL:['cast'],shoreH:['cast']};
B.setTechs=function(x){ if(!x) return []; if(Array.isArray(x.techs)&&x.techs.length) return x.techs.slice(); return (SETMAP[x.tech]||[]).slice(); };
B.lureStartBlock=function(init){ if(spear()) return null; /* m-plan-a: init = ο εξοπλισμός ενός σχεδίου (αλλιώς η μνήμη του τύπου) */
  var pr=(B.prof&&B.prof())||'boat', last=ls.get('alkyon-lure-last',{})||{}, lp=(init&&typeof init==='object'?init:null)||ls.get('alkyon-trip-last-'+pr,null)||{}, OPT=TOPT[pr]||TOPT.boat;
  var tech=OPT.indexOf(lp.tech)>=0?lp.tech:(lp.tech===undefined?modeTech(last.mode,pr):''), mode=tech?techMode(tech,pr):(last.mode||(pr==='shore'?'shore':''));
  var box=((lp.box||last.box)||[]).filter(function(id){ return !!tk(id); }), rods=last.rods===2?2:1, lures=myLures();
  var SETS=[]; try{ SETS=B.store.raw('tackle').filter(function(x){ return x&&!x.deleted&&x.type==='set'&&!x.archived; }); }catch(e){}
  var sets=(lp.sets||[]).filter(function(id){ return SETS.some(function(x){ return x.id===id; }); });
  var BX=(B.lureBox?B.lureBox.list(lures):[]).filter(function(x){ return x.c>0; }), boxes=(lp.boxes||[]).filter(function(k){ return BX.some(function(x){ return x.k===k; }); });
  var BG=B.lureBags?B.lureBags.list():[], bag=BG.filter(function(g){ return g.id===(lp.bag!==undefined?lp.bag:last.bag); })[0]||null; if(bag&&!boxes.length) boxes=bag.boxes.filter(function(k){ return BX.some(function(x){ return x.k===k; }); });
  var wrap=h('div',{class:'fld lstart'}), hs=[], tests={}, dueF=null;
  function ch(){ hs.forEach(function(f){ try{ f(); }catch(e){} }); }
  function sh(t,small){ return h('span',{class:'lsh'},t,small?h('small',{text:' · '+small}):null); }
  /* τεχνική · m-tripstart-gear (brief c2): έως 2 τεχνικές (από τα ζευγάρια «είδος · τεχνική»)· tech = η πρώτη, για ό,τι υπήρχε */
  var techs=(Array.isArray(lp.techs)?lp.techs:[]).filter(function(k,i,a){ return OPT.indexOf(k)>=0&&a.indexOf(k)===i; }).slice(0,2); if(!techs.length&&tech) techs=[tech]; else if(techs.length) tech=techs[0];
  var autoB={}, autoS={}, manB={}, manS={}; /* ό,τι μπήκε αυτόματα από τα ζευγάρια· ό,τι άγγιξες με το χέρι δεν αλλάζει ποτέ αυτόματα */
  var techRow=h('div',{class:'chips ltech',role:'group','aria-label':T('Τεχνική (έως 2)','Technique (up to 2)')});
  function techSet(list){ techs=(list||[]).filter(function(k,i,a){ return k&&OPT.indexOf(k)>=0&&a.indexOf(k)===i; }).slice(0,2); tech=techs[0]||''; mode=tech?techMode(tech,pr):(pr==='shore'?'shore':''); }
  function techDraw(){ techRow.replaceChildren.apply(techRow,OPT.map(function(k){ var on=techs.indexOf(k)>=0, dim=!on&&techs.length>=2; return h('button',{type:'button',class:'chip'+(dim?' ldim':''),'aria-pressed':String(on),text:techName(k),onclick:function(){ if(on) techSet(techs.filter(function(x){ return x!==k; })); else if(techs.length>=2){ B.toast(T('Έως 2 τεχνικές.','Up to 2 techniques.')); return; } else techSet(techs.concat([k])); autoApply(); ordB=ordS=null; techDraw(); setDraw(); boxDraw(); draw(); nightDraw(); ch(); }}); })); }
  /* ποιο κουτί/σετ ταιριάζει στις τεχνικές: κουτί = τουλάχιστον τα μισά τεχνητά του κάνουν για μία τεχνική· σετ = ρητή τεχνική (B.setTechs) */
  function boxFits(k){ if(!techs.length||!B.lureTech||!B.lureBox) return false; var L=lures.filter(function(t){ return B.lureBox.key(t)===k; }); if(!L.length) return false; var n=L.filter(function(t){ var a=B.lureTech.of(t); return techs.some(function(x){ return a.indexOf(x)>=0; }); }).length; return n>0&&n*2>=L.length; }
  function setFits(x){ if(!techs.length) return false; var a=B.setTechs?B.setTechs(x):[]; return techs.some(function(k){ return a.indexOf(k)>=0; }); }
  function autoApply(){ BX.forEach(function(x){ if(manB[x.k]) return; var f=boxFits(x.k), on=boxes.indexOf(x.k)>=0; if(f&&!on){ boxes.push(x.k); autoB[x.k]=1; } else if(!f&&on&&autoB[x.k]){ boxes=boxes.filter(function(y){ return y!==x.k; }); delete autoB[x.k]; } });
    SETS.forEach(function(x){ if(manS[x.id]) return; var f=setFits(x), on=sets.indexOf(x.id)>=0; if(f&&!on){ sets.push(x.id); autoS[x.id]=1; } else if(!f&&on&&autoS[x.id]){ sets=sets.filter(function(y){ return y!==x.id; }); delete autoS[x.id]; } });
    bag=bagOf(); }
  function bagOf(){ return BG.filter(function(g){ var gb=g.boxes.filter(function(k){ return BX.some(function(x){ return x.k===k; }); }); return gb.length&&gb.length===boxes.length&&gb.every(function(k){ return boxes.indexOf(k)>=0; }); })[0]||null; }
  /* chips: έως 4 (πρώτα τα επιλεγμένα, μετά όσα ταιριάζουν στις τεχνικές, μετά της προηγούμενης φοράς) + «Όλα (N) ›» */
  /* η σειρά υπολογίζεται μία φορά (και όταν αλλάζουν οι τεχνικές)· όσο πατάς chips δεν αλλάζει, ώστε ό,τι βγάζεις να μένει εκεί για να το ξαναβάλεις */
  var ordB=null, ordS=null;
  function top4(all,isOn,fits,was,ord,key){ if(!ord){ var on0=all.filter(isOn), rest0=all.filter(function(x){ return !isOn(x); }).sort(function(a,b){ return (fits(b)-fits(a))||(was(b)-was(a)); }); ord=on0.concat(rest0).map(key); }
    var byK={}; all.forEach(function(x){ byK[key(x)]=x; }); var L=ord.map(function(k){ return byK[k]; }).filter(Boolean), on=L.filter(isOn), shown=L.slice(0,4), hid=on.filter(function(x){ return shown.indexOf(x)<0; }).length; return {shown:shown,more:hid,ord:ord}; }
  function autoNote(el,names){ el.textContent=names.length?(names.length>2?names.length+T(' επιλογές',' picks'):names.join(T(' και ',' and ')))+T(': μπήκαν αυτόματα από τα ζευγάρια',': added automatically from the pairs'):''; el.hidden=!names.length; }
  function chipOf(on,label,count,fn){ return h('button',{type:'button',class:'chip sm'+(on?' lon':''),'aria-pressed':String(on),onclick:fn},on?h('span',{class:'lck','aria-hidden':'true',text:'✓ '}):null,h('span',{text:label}),count!=null?h('b',{class:'lbxn',text:String(count),'aria-label':count+(count===1?T(' τεχνητό',' lure'):T(' τεχνητά',' lures'))}):null); }
  /* σετ */
  var setHead=h('span',{class:'lsh lhd'}), boxHead=h('span',{class:'lsh lhd'}); /* mockup v12 «Fishing»: «ΣΕΤ · k ΕΠΙΛΕΓΜΕΝΑ», «ΚΟΥΤΙΑ · k ΕΠΙΛΕΓΜΕΝΑ · n ΤΕΧΝΗΤΑ» */
  var setRow=SETS.length?h('div',{class:'chips sm lsets',role:'group','aria-label':T('Σετ','Sets')}):null, setNote=h('small',{class:'sub lsetn'}), setAuto=h('small',{class:'sub lauto',hidden:true});
  function setDraw(){ if(!setRow) return; var wasS=(lp.sets||[]), r=top4(SETS,function(x){ return sets.indexOf(x.id)>=0; },setFits,function(x){ return wasS.indexOf(x.id)>=0; },ordS,function(x){ return x.id; }); ordS=r.ord;
    setRow.replaceChildren.apply(setRow,r.shown.map(function(x){ var on=sets.indexOf(x.id)>=0; return chipOf(on,x.name||T('Σετ','Set'),null,function(){ sets=on?sets.filter(function(y){ return y!==x.id; }):sets.concat([x.id]); manS[x.id]=1; delete autoS[x.id]; setDraw(); ch(); }); })
      .concat(r.more?[h('small',{class:'sub lmore',text:'+'+r.more+T(' επιλεγμένα',' selected')})]:[]).concat(SETS.length>4?[h('button',{type:'button',class:'chip sm lall',text:T('Όλα (','All (')+SETS.length+') ›',onclick:function(){ allSheet('sets'); }})]:[]));
    setNote.textContent=sets.length?sets.length+(sets.length===1?T(' σετ = 1 καλάμι.',' set = 1 rod.'):T(' σετ = 2 καλάμια.',' sets = 2 rods.'))+T(' Μπαίνουν στο ψάρι που γράφεις.',' They go on the catch you log.'):T('Πάτα τα σετ που παίρνεις.','Tap the sets you take.');
    setHead.textContent=T('ΣΕΤ · ','SETS · ')+sets.length+T(' ΕΠΙΛΕΓΜΕΝΑ',' SELECTED');
    autoNote(setAuto,SETS.filter(function(x){ return autoS[x.id]&&sets.indexOf(x.id)>=0; }).map(function(x){ return x.name||''; })); }
  /* κουτιά (οι τσάντες ζουν στη λίστα «Όλα») */
  var boxRow=BX.length?h('div',{class:'chips sm lboxes',role:'group','aria-label':T('Κουτιά','Boxes')}):null, bagRow=null, boxAuto=h('small',{class:'sub lauto',hidden:true});
  function bagDraw(){}
  function boxDraw(){ if(!boxRow) return; var wasB=(lp.boxes||[]), r=top4(BX,function(x){ return boxes.indexOf(x.k)>=0; },function(x){ return boxFits(x.k); },function(x){ return wasB.indexOf(x.k)>=0; },ordB,function(x){ return x.k; }); ordB=r.ord;
    boxRow.replaceChildren.apply(boxRow,r.shown.map(function(x){ var on=boxes.indexOf(x.k)>=0; return chipOf(on,x.n,x.c,function(){ boxes=on?boxes.filter(function(y){ return y!==x.k; }):boxes.concat([x.k]); manB[x.k]=1; delete autoB[x.k]; bag=bagOf(); boxDraw(); draw(); ch(); }); })
      .concat(r.more?[h('small',{class:'sub lmore',text:'+'+r.more+T(' επιλεγμένα',' selected')})]:[]).concat((BX.length>4||BG.length)?[h('button',{type:'button',class:'chip sm lall',text:T('Όλα (','All (')+BX.length+') ›',onclick:function(){ allSheet('boxes'); }})]:[]));
    boxHead.textContent=T('ΚΟΥΤΙΑ · ','BOXES · ')+boxes.length+T(' ΕΠΙΛΕΓΜΕΝΑ · ',' SELECTED · ')+lures.filter(function(t){ return boxes.indexOf(B.lureBox?B.lureBox.key(t):'')>=0; }).length+T(' ΤΕΧΝΗΤΑ',' LURES');
    autoNote(boxAuto,BX.filter(function(x){ return autoB[x.k]&&boxes.indexOf(x.k)>=0; }).map(function(x){ return x.n; })); }
  /* λίστα «Όλα»: τσάντες πρώτες (− = μερικά κουτιά, πάτημα = όλα), γραμμές 54 px, η σειρά μένει σταθερή όσο τσεκάρεις, «Έτοιμο» σταθερό */
  function allSheet(kind){ var isB=kind==='boxes', items=isB?BX.slice():SETS.slice(), key=function(x){ return isB?x.k:x.id; }, sel=function(){ return isB?boxes:sets; };
    var cur=sel(); items.sort(function(a,b){ return (cur.indexOf(key(b))>=0)-(cur.indexOf(key(a))>=0); }); /* επιλεγμένα πρώτα μόνο στο άνοιγμα */
    var head=h('p',{class:'sub lallh'}), q=items.length>=8?h('input',{type:'search',class:'input lallq',placeholder:T('Αναζήτηση','Search'),'aria-label':T('Αναζήτηση','Search')}):null, lst=h('div',{class:'lalll'}), done=h('button',{type:'button',class:'btn full lalld'});
    function nL(){ return isB?lures.filter(function(t){ return boxes.indexOf(B.lureBox?B.lureBox.key(t):'')>=0; }).length:0; }
    function tog(k,on){ if(isB){ boxes=on?boxes.concat(boxes.indexOf(k)<0?[k]:[]):boxes.filter(function(y){ return y!==k; }); manB[k]=1; delete autoB[k]; } else { sets=on?sets.concat(sets.indexOf(k)<0?[k]:[]):sets.filter(function(y){ return y!==k; }); manS[k]=1; delete autoS[k]; } }
    function row(on,part,label,right,fn){ return h('button',{type:'button',class:'lrow','aria-pressed':part?'mixed':String(on),onclick:fn},h('i',{class:'lrck'+(on?' on':part?' part':''),'aria-hidden':'true',text:on?'✓':part?'−':''}),h('span',{class:'lrn',text:label}),right!=null?h('small',{class:'lrr',text:right}):null); }
    function paint(){ var f=q&&q.value.trim().toLowerCase(), c=sel(); lst.replaceChildren();
      if(isB&&BG.length&&!f){ lst.append(h('p',{class:'lsh lrh',text:T('ΤΣΑΝΤΕΣ · − = ΜΕΡΙΚΑ ΚΟΥΤΙΑ','BAGS · − = SOME BOXES')}));
        BG.forEach(function(g){ var gb=g.boxes.filter(function(k){ return BX.some(function(x){ return x.k===k; }); }), k=gb.filter(function(x){ return c.indexOf(x)>=0; }).length, all=gb.length&&k===gb.length;
          lst.append(row(all,k>0&&!all,'👜 '+g.n,k+'/'+gb.length,function(){ gb.forEach(function(x){ tog(x,!all); }); bag=bagOf(); paint(); })); });
        lst.append(h('p',{class:'lsh lrh',text:T('ΚΟΥΤΙΑ','BOXES')})); }
      items.filter(function(x){ return !f||String(isB?x.n:x.name||'').toLowerCase().indexOf(f)>=0; }).forEach(function(x){ var k=key(x), on=c.indexOf(k)>=0;
        lst.append(row(on,false,isB?x.n:(x.name||T('Σετ','Set')),isB?String(x.c):null,function(){ tog(k,!on); if(isB) bag=bagOf(); paint(); })); });
      var n=c.length; head.textContent=n+T(' επιλεγμένα',' selected')+(isB?' · '+nL()+T(' τεχνητά',' lures'):'');
      done.textContent=T('Έτοιμο · ','Done · ')+n+(isB?(n===1?T(' κουτί',' box'):T(' κουτιά',' boxes')):T(' σετ',' sets')); }
    if(q) q.addEventListener('input',paint); paint();
    var s2=B.sheet({stack:true,title:isB?T('Κουτιά','Boxes'):T('Σετ','Sets'),cls:'lallsh',body:h('div',{class:'lall'},head,q,lst,h('div',{class:'lallf'},done)),onclose:function(){ ordB=ordS=null; setDraw(); boxDraw(); draw(); ch(); }});
    done.addEventListener('click',function(){ s2.close(); }); }
  /* τεχνητά απόψε: αριθμημένη λίστα (το 1 στο νερό) + επιλογή από τα κουτιά */
  var list=h('ol',{class:'lnight'}), chips=h('div',{class:'chips sm lbox'});
  function inBoxes(t){ return boxes.length>0&&boxes.indexOf(B.lureBox?B.lureBox.key(t):'')>=0; } /* c3 (Dinos 19/12): χωρίς κουτί δεν εμφανίζονται τεχνητά */
  function fits(t){ return !!tech&&B.lureTech&&B.lureTech.of(t).indexOf(tech)>=0; }
  function draw(){ box=box.filter(function(id){ var t=tk(id); return t&&inBoxes(t); }); /* c2: τεχνητά μόνο από κουτιά που παίρνεις */
    list.replaceChildren.apply(list,box.map(function(id,i){ var t=tk(id); return h('li',null,h('b',{class:'lnn',text:String(i+1)}),swatch(t),h('span',{class:'lnl',text:label(t)}),
      i?h('button',{type:'button',class:'linkbtn lup','aria-label':T('Πρώτο','First'),text:'↑',onclick:function(){ box=[id].concat(box.filter(function(x){ return x!==id; })); draw(); ch(); }}):null,
      h('button',{type:'button',class:'linkbtn lrm','aria-label':T('Βγάλε','Remove'),text:'✕',onclick:function(){ box=box.filter(function(x){ return x!==id; }); draw(); ch(); }})); })); list.hidden=!box.length;
    chips.replaceChildren(); if(!lures.length){ chips.append(h('small',{class:'sub',text:T('Πρόσθεσε τεχνητά στον Εξοπλισμό για να τα διαλέγεις εδώ.','Add lures in Tackle to pick them here.')})); return; }
    var L=lures.filter(function(t){ return box.indexOf(t.id)>=0||inBoxes(t); });
    if(!L.length){ chips.append(h('small',{class:'sub',text:T('Κανένα τεχνητό σε αυτά τα κουτιά. Πάτα «Όλα».','No lures in these boxes. Tap “All”.')})); return; }
    L.sort(function(a,b){ return (box.indexOf(b.id)>=0)-(box.indexOf(a.id)>=0)||fits(b)-fits(a)||(a.name||'').localeCompare(b.name||''); }).forEach(function(t){ var on=box.indexOf(t.id)>=0;
      chips.append(h('button',{type:'button',class:'chip sm'+(fits(t)?' lfit':''),'aria-pressed':String(on),onclick:function(){ if(on) box=box.filter(function(x){ return x!==t.id; }); else { if(box.length>=5){ B.toast(T('Έως 5 τεχνητά.','Up to 5 lures.'),2500); return; } box.push(t.id); } draw(); ch(); }},swatch(t),h('span',{text:label(t)}))); }); }
  var two=h('input',{type:'checkbox',checked:rods===2}), twoL=h('label',{class:'tg ltwo'},two,h('span',{text:T('Δύο καλάμια','Two rods')})); twoL.hidden=!!SETS.length;
  /* νύχτα: φως βάρκας/λιμανιού, υπενθύμιση χωρίς τσίμπημα, αλλαγή φωτός — μόνο Καλαμάρι ή μετά τη δύση */
  var lt=h('select',{class:'select'},[['',T('Χωρίς φως','No light')],['white',T('Λευκό LED','White LED')],['green',T('Πράσινο φως','Green light')],['other',T('Άλλο φως','Other light')]].map(function(o){ return h('option',{value:o[0],text:o[1]}); })); lt.value=last.light||'';
  var nc=B.lureNtCfg?B.lureNtCfg():{nobite:25,light:true}, nb=h('select',{class:'select'},[[0,T('Όχι','Off')],[15,'15′'],[25,'25′'],[40,'40′']].map(function(o){ return h('option',{value:String(o[0]),text:o[1]}); })); nb.value=String(nc.nobite);
  var nl=h('input',{type:'checkbox',checked:nc.light!==false});
  lt.addEventListener('change',ch);
  var nightW=h('div',{class:'lnightw'},sh(T('ΝΥΧΤΑ','NIGHT'),T('μόνο για καλαμάρι ή μετά τη δύση','only for squid or after sunset')),h('label',{class:'fld'},h('span',{text:T('Φως βάρκας / λιμανιού','Boat / harbour light')}),lt),
    h('label',{class:'fld'},h('span',{text:T('Υπενθύμιση χωρίς τσίμπημα','Reminder with no bite')}),nb),h('label',{class:'tg'},nl,h('span',{text:T('Ειδοποίηση όταν αλλάζει το φως (φεγγάρι, σύννεφα)','Alert when the light changes (moon, cloud)')})));
  var ltTouched=false; lt.addEventListener('change',function(){ ltTouched=true; });
  function nightOn(){ return techs.indexOf('squid')>=0||nightNow(dueF?dueF():0); }
  /* m-tripstart-gear: με καλαμάρι, προεπιλογή η τελευταία επιλογή φωτός, αλλιώς «Λευκό LED» (όχι «Χωρίς φως») */
  var autoLt=false; function nightDraw(){ nightW.hidden=!nightOn(); if(techs.indexOf('squid')>=0){ if(!ltTouched&&!lt.value&&!last.light){ lt.value='white'; autoLt=true; } } else if(autoLt&&!ltTouched){ lt.value=last.light||''; autoLt=false; } }
  autoApply(); /* m-fish-v12: οι τεχνικές της τελευταίας εξόδου τσεκάρουν και τα σετ/κουτιά τους στο άνοιγμα (ποτέ αφαίρεση) */
  techDraw(); setDraw(); bagDraw(); boxDraw(); draw(); nightDraw();
  /* m-fish-v12 (Dinos 19/12 01:48, mockup v12 «Fishing»): πρώτα κουτιά και σετ, μετά η νύχτα· τεχνική και «τεχνητά απόψε» μέσα στο «Περισσότερα» */
  var more=h('details',{class:'lmore'},h('summary',null,h('span',{text:T('Τεχνική και τεχνητά απόψε','Technique and lures today')})),
    sh(T('ΤΕΧΝΙΚΗ · ΕΩΣ 2','TECHNIQUE · UP TO 2')),techRow,
    sh(T('ΤΕΧΝΗΤΑ ΑΠΟΨΕ','LURES TODAY'),T('ως 5 · το 1 μπαίνει πρώτο','up to 5 · no. 1 goes in first')),list,h('small',{class:'lpick',text:T('+ Από τα κουτιά (πάτα για να μπει ή να βγει)','+ From the boxes (tap to add or remove)')}),chips,twoL);
  wrap.append(boxRow?boxHead:null,boxRow,boxRow?boxAuto:null,
    setRow?setHead:null,setRow,setRow?setAuto:null,setRow?setNote:null,
    nightW,more);
  function nRods(){ return SETS.length?(sets.length>=2?2:1):(two.checked?2:1); }
  function sum(){ var b=[]; if(techs.length) b.push(techs.map(techName).join(' + ')); if(sets.length) b.push(sets.length+T(' σετ',' sets')); if(boxes.length) b.push(boxes.length+(boxes.length===1?T(' κουτί',' box'):T(' κουτιά',' boxes'))); if(box.length) b.push(box.length+(box.length===1?T(' τεχνητό',' lure'):T(' τεχνητά',' lures'))); return b.join(' · '); }
  /* c3 (mockup v12 «Fishing»/«Boxes»): το φύλλο της Έναρξης ζωγραφίζεται στο trip.js από αυτά τα δεδομένα· το παλιό UI (wrap) μένει μόνο για το Σχέδιο */
  function lureN(keys){ return lures.filter(function(t){ return (keys||boxes).indexOf(B.lureBox?B.lureBox.key(t):'')>=0; }).length; }
  function boxRows(){ return BX.map(function(x){ return {k:x.k,n:x.n,c:x.c,on:boxes.indexOf(x.k)>=0,auto:!!autoB[x.k]&&boxes.indexOf(x.k)>=0,fits:boxFits(x.k),was:(lp.boxes||[]).indexOf(x.k)>=0}; }); }
  function setRows(){ return SETS.map(function(x){ return {id:x.id,n:x.name||T('Σετ','Set'),techs:B.setTechs?B.setTechs(x):[],on:sets.indexOf(x.id)>=0,auto:!!autoS[x.id]&&sets.indexOf(x.id)>=0,fits:setFits(x),was:(lp.sets||[]).indexOf(x.id)>=0}; }); }
  function bagRows(){ return BG.map(function(g){ var gb=g.boxes.filter(function(k){ return BX.some(function(x){ return x.k===k; }); }); return {id:g.id,n:g.n,boxes:gb}; }).filter(function(g){ return g.boxes.length; }); }
  function setBoxOn(k,on){ boxes=on?boxes.concat(boxes.indexOf(k)<0?[k]:[]):boxes.filter(function(y){ return y!==k; }); manB[k]=1; delete autoB[k]; bag=bagOf(); boxDraw(); draw(); ch(); }
  function setSetOn(id,on){ sets=on?sets.concat(sets.indexOf(id)<0?[id]:[]):sets.filter(function(y){ return y!==id; }); manS[id]=1; delete autoS[id]; setDraw(); ch(); }
  var LTO=[['',T('Χωρίς φως','No light')],['white',T('Λευκό LED','White LED')],['green',T('Πράσινο φως','Green light')],['other',T('Άλλο φως','Other light')]], NBO=[[0,T('Όχι','Off')],[15,T('15 λεπτά','15 min')],[25,T('25 λεπτά','25 min')],[40,T('40 λεπτά','40 min')]];
  return {el:wrap,techs:function(){ return techs.slice(); },
    boxRows:boxRows,setRows:setRows,bagRows:bagRows,setBoxOn:setBoxOn,setSetOn:setSetOn,lureN:lureN,
    hasSets:function(){ return SETS.length>0; },rods:function(){ return nRods(); },twoRods:function(v){ if(v!==undefined){ two.checked=!!v; ch(); } return two.checked; },
    nightInfo:function(){ return {on:nightOn(),light:lt.value,lights:LTO,nobite:+nb.value||0,nobites:NBO,alert:nl.checked}; },
    setLight:function(v){ lt.value=v; ltTouched=true; ch(); },setNobite:function(v){ nb.value=String(v); ch(); },setNightAlert:function(v){ nl.checked=!!v; ch(); },
    /* m-tripstart-gear: τα ζευγάρια δίνουν έως 2 τεχνικές· τσεκάρουν μόνα τους κουτιά/σετ (ποτέ ό,τι άγγιξες με το χέρι) */
    setTechs:function(list){ techSet(list); autoApply(); ordB=ordS=null; techDraw(); setDraw(); boxDraw(); draw(); nightDraw(); try{ wrap.dispatchEvent(new Event('click')); }catch(e){} ch(); },
    /* τεχνητά που επιτρέπονται: μόνο από τα επιλεγμένα κουτιά (null = όλα, όταν δεν διάλεξες κουτί) */
    allowed:function(){ if(!B.lureBox) return null; if(!boxes.length) return []; return lures.filter(function(t){ return boxes.indexOf(B.lureBox.key(t))>=0; }).map(function(t){ return t.id; }).concat(box); },
    mode:function(){ return mode||null; },tech:function(){ return tech||null; },setTech:function(k){ if(k&&OPT.indexOf(k)<0) return; techSet(k?[k]:[]); autoApply(); techDraw(); setDraw(); boxDraw(); draw(); nightDraw(); try{ wrap.dispatchEvent(new Event('click')); }catch(e){} ch(); },box:function(){ return box.slice(); },sum:sum,peek:function(){ return {tech:tech||'',techs:techs.slice(),sets:sets.slice(),boxes:boxes.slice(),box:box.slice(),bag:bag?bag.id:'',mode:mode||'',rods:nRods()}; },setNames:function(){ return SETS.filter(function(x){ return sets.indexOf(x.id)>=0; }).map(function(x){ return x.name||''; }); },boxNames:function(){ return BX.filter(function(x){ return boxes.indexOf(x.k)>=0; }).map(function(x){ return x.n; }); },due:function(f){ dueF=f; nightDraw(); },night:nightDraw,
    /* small-1208 (Κ1.32): όταν αλλάζεις τύπο εξόδου, τα τεχνητά που είχες διαλέξει μένουν (όσα υπάρχουν και στον νέο τύπο) */
    keep:function(ids){ if(!ids) return; box=ids.filter(function(id){ return lures.some(function(l){ return l.id===id; }); }).slice(0,5); draw(); },light:function(){ return nightOn()?(lt.value||null):null; },onChange:function(f){ if(f) hs.push(f); },
    /* «Ξεκίνα με αυτό» από την πρόταση: μπαίνει πρώτο στο κουτί (στο νερό)· η δοκιμή σημειώνεται */
    first:function(id,test){ box=[id].concat(box.filter(function(x){ return x!==id; })).slice(0,5); if(test){ tests={}; tests[id]=1; } else delete tests[id]; /* το πολύ μία δοκιμή ανά έξοδο */ draw(); ch(); },
    get:function(){ if(!box.length&&boxes.length){ box=lures.filter(inBoxes).sort(function(a,b){ return (fits(b)-fits(a))||((+b._u||+b.ts||0)-(+a._u||+a.ts||0))||(lures.indexOf(b)-lures.indexOf(a)); }) /* c3b: ίδια ώρα αποθήκευσης (ίδιο ms) → πιο πρόσφατο = όποιο γράφτηκε τελευταίο· πριν η σειρά άλλαζε τυχαία (lock-actions/watch-lure έπεφταν ανάλογα με το ms) */.slice(0,5).map(function(t){ return t.id; }); } /* c3: χωρίς «τεχνητά απόψε» στην Έναρξη· τα τεχνητά της εξόδου = των κουτιών, πρώτα όσα ταιριάζουν στην τεχνική, μετά τα πιο πρόσφατα (η σειρά αλλάζει στην έξοδο / στο 1ο ψάρι) */
    var r=nRods(), now=Date.now(), lit=nightOn()?(lt.value||''):'';
    ls.set('alkyon-lure-last',{mode:mode,box:box,rods:r,light:(ltTouched||nightOn())?(lt.value||''):(last.light||''),bag:bag?bag.id:''}); /* κριτική: η αυτόματη προεπιλογή «Λευκό LED» δεν γίνεται «τελευταία επιλογή» αν το μπλοκ νύχτας ήταν κρυφό */ ls.set('alkyon-trip-last-'+pr,{tech:tech||'',techs:techs.slice(),sets:sets,boxes:boxes,box:box,bag:bag?bag.id:''}); /* ποτέ ρυθμίσεις ασφάλειας εδώ */
    if(B.lureNtCfg&&nightOn()) B.lureNtCfg({nobite:+nb.value||0,light:nl.checked});
    var seg=box.length?[{r:1,tk:box[0],t:now}].concat(r===2&&box[1]?[{r:2,tk:box[1],t:now}]:[]):[]; seg.forEach(function(x){ if(tests[x.tk]) x.test=1; });
    usage('trips'); if(box.length) usage('tripsLure');
    var o={mode:mode||null,box:box.slice(),rods:r,seg:seg}; if(lit) o.light=lit; if(tech) o.tech=tech; if(techs.length>1) o.techs=techs.slice(); if(sets.length) o.sets=sets.slice(); if(boxes.length) o.boxes=boxes.slice();
    try{ var p=B.lastPos?B.lastPos():null, d=new Date(); if(p&&B.lureClr){ var c=B.lureClr(p.lat,p.lon,d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()),B.pad(d.getHours())+':00'); if(c) o.clr=c; } }catch(e){}
    return o; }}; };
/* τι είναι στο νερό τώρα: {1:seg, 2:seg} */
/* 30/11/2026 (A3): x.sup = διάστημα που αντικαταστάθηκε από «Διόρθωση» στο ίδιο λεπτό· δεν μετρά πουθενά (μένει στην εγγραφή ως ιστορικό) */
function active(s){ s=s||safe(); var L=s.lure, out={}; if(!s.active||!L||!L.seg) return out; L.seg.forEach(function(x){ if(x.sup) return; if(!out[x.r]||x.t>=out[x.r].t) out[x.r]=x; }); return out; }
function activeAt(L,ms){ var out={}; ((L&&L.seg)||[]).forEach(function(x){ if(x.sup) return; if(x.t<=ms&&(!out[x.r]||x.t>=out[x.r].t)) out[x.r]=x; }); return out; }
B.lureNow=function(){ return active(); };
B.lureChange=function(rod,tkid){ var s=safe(); if(!s.active||!s.lure) return; var L=Object.assign({},s.lure); L.seg=(L.seg||[]).concat([{r:rod||1,tk:tkid,t:Date.now()}]); setSafe({lure:L}); usage('changes'); B.emit&&B.emit('trip'); };
/* «Στο νερό τώρα» + «Άλλαξα» για την οθόνη με τα μεγάλα κουμπιά */
B.lureStrip=function(onChange){ if(spear()) return null; var s=safe(); if(!s.active||!s.lure||!(s.lure.box||[]).length) return null;
  var el=h('div',{class:'lstrip'});
  function paint(){ var a=active(), rods=s.lure.rods===2?[1,2]:[1]; el.replaceChildren();
    rods.forEach(function(r){ var t=a[r]?tk(a[r].tk):null;
      el.append(h('button',{type:'button',class:'btb btm lnow',onclick:function(){ pick(r); }},t?swatch(t):h('i',{class:'lsw'}),h('span',{class:'lnt'},h('small',{text:(rods.length>1?T('Καλάμι ','Rod ')+r+' · ':'')+T('στο νερό','in the water')}),h('b',{text:t?label(t):T('κανένα','none')})),h('em',{text:T('Άλλαξα','Changed')}))); }); }
  function pick(r){ s=safe(); var box=(s.lure.box||[]).map(tk).filter(Boolean), cur=active()[r];
    var grid=h('div',{class:'lpick'}); box.forEach(function(t){ grid.append(h('button',{type:'button',class:'btb lpb'+(cur&&cur.tk===t.id?' on':''),onclick:function(){ B.lureChange(r,t.id); s=safe(); sh.close(); paint(); onChange&&onChange(); B.toast(T('Στο νερό: ','In the water: ')+label(t),2500); }},swatch(t),h('span',{text:label(t)}))); });
    var sh=B.sheet({title:(s.lure.rods===2?T('Καλάμι ','Rod ')+r+' · ':'')+T('Τι έβαλες;','What did you put on?'),body:grid,cls:'onbt'}); }
  paint(); el._paint=paint; return el; };
/* ---------- στο τσίμπημα ---------- */
function speed(ms){ try{ var t=ls.get('alkyon-track',null), p=t&&Array.isArray(t.pts)?t.pts:[]; var a=null,b=null; for(var i=0;i<p.length;i++){ var q=p[i]; if(q[2]>=ms-150000&&q[2]<=ms+30000){ if(!a) a=q; b=q; } }
  if(!a||!b||b[2]-a[2]<60000) return null; var r=Math.PI/180, x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r), y=(b[0]-a[0])*r, km=Math.sqrt(x*x+y*y)*6371; return Math.round(km/((b[2]-a[2])/3600000)/1.852*10)/10; }catch(e){ return null; } }
/* καλείται από το quickRec πριν την αποθήκευση: γεμίζει το τεχνητό, την ταχύτητα και το στρώμα */
B.lureAssign=function(rec,miss,ms){ try{ var s=safe(); if(!s.active||spear()) return null; ms=ms||Date.now(); var a=activeAt(s.lure,ms), rods=Object.keys(a);
  var sp=speed(ms); if(sp!=null) rec.spd=sp;
  try{ if(B.lureClr){ var pp=rec.lat!=null?rec:(B.lastPos?B.lastPos():null); if(pp&&pp.lat!=null){ var cl=B.lureClr(pp.lat,pp.lon,rec.date,rec.time); if(cl) rec.clr=cl; } } }catch(e){} /* Φάση 2: καθαρότητα στο τσίμπημα */
  if(!rods.length) return null;
  if(rods.length===1){ var x=a[rods[0]]; rec.lure={tk:x.tk,r:+rods[0]}; if(!miss) rec.tk=[x.tk]; layer(rec); return null; }
  return {ask:rods.map(function(r){ return {r:+r,tk:a[r].tk}; })}; }catch(e){ return null; } };
function layer(rec){ var t=rec.lure&&tk(rec.lure.tk), z=rec.lz>0?rec.lz:(t&&t.dive>0?t.dive:0); if(!z||!(rec.depth>0)) return; var f=z/rec.depth; /* Φάση 3α: βάθος αρματωσιάς στο τσίμπημα (lz) πρώτα */ rec.lay=f>=0.8?'bottom':f>=0.35?'mid':'top'; }
/* δύο καλάμια: «Με ποια;» */
B.lureAsk=function(id,opts,miss){ var grid=h('div',{class:'lpick'}), sh;
  opts.forEach(function(o){ var t=tk(o.tk); grid.append(h('button',{type:'button',class:'btb lpb',onclick:function(){ var cur=B.store.get('bites',id); if(cur){ var n=Object.assign({},cur,{lure:{tk:o.tk,r:o.r}}); if(!miss) n.tk=[o.tk]; layer(n); B.store.save('bites',n); } sh.close(); }},t?swatch(t):null,h('span',{text:T('Καλάμι ','Rod ')+o.r+' · '+label(t)}))); });
  grid.append(h('button',{type:'button',class:'btn full',text:T('Δεν ξέρω','Not sure'),onclick:function(){ var cur=B.store.get('bites',id); if(cur) B.store.save('bites',Object.assign({},cur,{lure:{u:1}})); sh.close(); }}));
  sh=B.sheet({title:T('Με ποια;','With which one?'),body:grid,cls:'onbt'}); };
/* φως στο βάθος: σχετική στάθμη (log10 lux) από ήλιο, φεγγάρι, σύννεφα και βάθος. Αποθηκεύεται με το ψάρι (δεν ξαναϋπολογίζεται αργότερα). */
B.lureLit=function(b){ try{ if(b.sunAlt==null&&b.moonAlt==null) return null; /* m-tz-repair: το cloud είναι λέξη από το cond-v2 (NaN → «πολύ σκοτάδι» μέρα μεσημέρι)· πρώτα ο αριθμός */ var cl=typeof b.cloud==='number'?b.cloud:typeof b.cloudPct==='number'?b.cloudPct:{clear:10,part:45,over:90}[b.cloud]; if(cl==null&&b.cloud!=null&&isFinite(+b.cloud)&&b.cloud!=='') cl=+b.cloud; var cf=cl!=null?1-0.75*Math.pow(Math.min(100,Math.max(0,cl))/100,3.4):1, sun=+b.sunAlt, lux;
  if(sun>0) lux=100000*Math.sin(sun*Math.PI/180)*cf; else if(sun>-6) lux=Math.max(0.3,400*(sun+6)/6)*cf; else lux=0.25*((+b.moonIll||0)/100)*Math.max(0,Math.sin((+b.moonAlt||0)*Math.PI/180))*cf+0.001;
  var z=+b.depth>0?Math.min(+b.depth,60):3, kd=+b.kd>0?Math.min(1,Math.max(0.03,+b.kd)):0.08; /* sect-a 1.14.226: Kd από την πραγματική θολότητα (1,5/ορατότητα) όταν υπάρχει· αλλιώς 0,08 όπως πριν */ lux=lux*Math.exp(-kd*z); var v=Math.round(Math.log10(Math.max(lux,1e-4))*10)/10;
  return {v:v,z:z,k:v>=3?'bright':v>=0?'dim':v>=-2?'dark':'vdark'}; }catch(e){ return null; } };
var LITN={bright:T('φωτεινά','bright'),dim:T('λίγο φως','dim'),dark:T('σκοτάδι','dark'),vdark:T('πολύ σκοτάδι','very dark')};
/* ---------- σύνοψη εξόδου ---------- */
function bitesOf(t){ try{ return B.store.raw('bites').filter(function(b){ return !b.deleted&&b.trip===t.sid; }); }catch(e){ return []; } }
function bMs(b){ var a=(b.date||'').split('-').map(Number), m=/^(\d{1,2}):(\d{2})/.exec(b.time||''); if(!m||a.length<3) return null; return new Date(a[0],a[1]-1,a[2],+m[1],+m[2]).getTime()-((b.tz!=null?b.tz:-new Date().getTimezoneOffset())-(-new Date().getTimezoneOffset()))*60000; }
function stats(t){ var L=t.lure, segs=(L&&L.seg||[]).filter(function(s){ return !s.sup; }).sort(function(a,b){ return a.t-b.t; }), end=t.endMs||Date.now(), per={};
  segs.forEach(function(s,i){ var nx=segs.slice(i+1).filter(function(q){ return q.r===s.r; })[0], e=nx?nx.t:end; if(s.u) return; var k=s.tk, o=per[k]||(per[k]={tk:k,ms:0,n:0,miss:0}); o.ms+=Math.max(0,e-s.t); });
  bitesOf(t).forEach(function(b){ var l=b.lure; if(!l||l.u||!l.tk) return; var o=per[l.tk]||(per[l.tk]={tk:l.tk,ms:0,n:0,miss:0}); if(b.miss) o.miss++; else o.n+=Math.max(1,+b.cnt||1); });
  return Object.keys(per).map(function(k){ var o=per[k]; o.h=o.ms/3600000; o.rate=o.h>=0.25?o.n/o.h:null; return o; }).sort(function(a,b){ return (b.rate||0)-(a.rate||0)||b.n-a.n; }); }
B.lureTripCard=function(t){ try{ if(!t||!t.lure||!(t.lure.seg||[]).length) return null; var L=t.lure, c=h('div',{class:'card ltrip'},h('h2',{text:T('Τεχνητά σε αυτή την έξοδο','Lures on this trip')}));
  var mode=MODES.filter(function(m){ return m[0]===L.mode; })[0]; if(L.tech) mode=[L.mode,techName(L.tech)]; /* m-tripstart β1: η τεχνική της εξόδου */ if(mode) c.append(h('p',{class:'sub',text:(L.tech?T('Τεχνική: ','Technique: '):T('Τρόπος: ','Mode: '))+mode[1]+(L.sets&&L.sets.length?' · '+L.sets.length+T(' σετ',' sets'):'')+(L.rods===2?T(' · δύο καλάμια',' · two rods'):'')+(L.light?T(' · με φως',' · with a light'):'')}));
  if(L.rig&&B.lureRigText) c.append(h('p',{class:'sub',text:T('Αρματωσιά: ','Rig: ')+B.lureRigText(L.rig)}));
  var ul=h('ul',{class:'lstat'}); stats(t).forEach(function(o){ var x=tk(o.tk); ul.append(h('li',null,x?swatch(x):null,h('b',{text:label(x)}),h('span',{text:' · '+o.n+T(' ψάρια',' fish')+(o.miss?' + '+o.miss+T(' χαμένα',' lost'):'')+' · '+B.num(o.h,1)+T(' ώρες',' h')+(o.rate!=null?' · '+B.num(o.rate,1)+T(' ανά ώρα',' per hour'):'')}))); });
  c.append(ul);
  var tl=h('ol',{class:'ltl'}); (L.seg||[]).filter(function(s){ return !s.sup; }).sort(function(a,b){ return a.t-b.t; }).forEach(function(s){ var x=tk(s.tk), d=new Date(s.t); tl.append(h('li',null,h('time',{text:B.pad(d.getHours())+':'+B.pad(d.getMinutes())}),(L.rods===2?' '+T('καλάμι ','rod ')+s.r+' · ':' ')+label(x)+(s.fix?T(' (διόρθωση)',' (fixed)'):'')+(s.test?T(' (δοκιμή)',' (test)'):''))); });
  c.append(h('details',{class:'ltld'},h('summary',{text:T('Γραμμή χρόνου','Timeline')}),tl));
  c.append(h('button',{type:'button',class:'btn full',text:T('Διόρθωση: «από τις … είχα …»','Fix: “from … I had …”'),onclick:function(){ fixSheet(t); }}));
  c.append(h('p',{class:'foot',text:T('Τα διαστήματα που δεν ήταν σίγουρα δεν μετρούν στα «ανά ώρα». Μόνο για σένα· δεν τα βλέπουν φίλοι ούτε η κοινότητα.','Uncertain stretches do not count in “per hour”. Only for you; not seen by friends or the community.')}));
  return c; }catch(e){ return null; } };
function fixSheet(t){ var box=((t.lure&&t.lure.box)||[]).map(tk).filter(Boolean); if(!box.length) box=myLures();
  var d0=new Date(t.startMs), tm=h('input',{type:'time',value:B.pad(d0.getHours())+':'+B.pad(d0.getMinutes())}), rod=h('select',{class:'select'},[1,2].slice(0,t.lure.rods===2?2:1).map(function(r){ return h('option',{value:String(r),text:T('Καλάμι ','Rod ')+r}); }));
  var lsel=h('select',{class:'select'},box.map(function(x){ return h('option',{value:x.id,text:label(x)}); }));
  var sh=B.sheet({title:T('Διόρθωση τεχνητού','Fix lure'),body:h('div',{class:'bform'},h('label',{class:'fld'},h('span',{text:T('Από τις','From')}),tm),t.lure.rods===2?h('label',{class:'fld'},h('span',{text:T('Καλάμι','Rod')}),rod):null,h('label',{class:'fld'},h('span',{text:T('Είχα','I had')}),lsel),
    h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:function(){ var cur=B.store.get('trips',t.id); if(!cur||!tm.value) return; var p=tm.value.split(':'), dd=new Date(cur.startMs); dd.setHours(+p[0],+p[1],0,0); var ms=dd.getTime(); if(ms<cur.startMs-43200000) ms+=86400000;
      /* 30/11/2026 (A3): η ώρα της διόρθωσης και των τσιμπημάτων έχει ακρίβεια λεπτού, ενώ τα διαστήματα έχουν ακρίβεια ms.
         Πριν, ένα διάστημα που ξεκίνησε μέσα στο ίδιο λεπτό (π.χ. το αυτόματο της έναρξης στις 10:00:58) νικούσε τη διόρθωση «από τις 10:00»,
         και τα τσιμπήματα του επόμενου λεπτού έμεναν στο παλιό τεχνητό. Τώρα: η διόρθωση αντικαθιστά τα διαστήματα του ίδιου καλαμιού στο ίδιο λεπτό (sup),
         και ένα τσίμπημα στο ίδιο λεπτό με μια μεταγενέστερη αλλαγή κρατά την αρχική απόδοση (έγινε με ακρίβεια δευτερολέπτου). */
      var rr=+rod.value||1, L=Object.assign({},cur.lure);
      L.seg=(L.seg||[]).map(function(s){ return (!s.fix&&!s.sup&&s.r===rr&&Math.floor(s.t/60000)===Math.floor(ms/60000))?Object.assign({},s,{sup:1}):s; }).concat([{r:rr,tk:lsel.value,t:ms,fix:1}]);
      B.store.save('trips',Object.assign({},cur,{lure:L}));
      /* τα τσιμπήματα από εκείνη την ώρα παίρνουν το σωστό τεχνητό */
      bitesOf(cur).forEach(function(b){ var bm=bMs(b); if(bm==null||bm<ms) return; if(L.rods===2&&b.lure&&b.lure.r&&b.lure.r!==rr) return;
        if(b.lure&&b.lure.tk&&L.seg.some(function(s){ return !s.sup&&!s.fix&&s.r===rr&&s.tk===b.lure.tk&&s.t>=bm&&s.t<bm+60000; })) return;
        var x=activeAt(L,bm)[rr]; if(!x) return; var n=Object.assign({},b,{lure:{tk:x.tk,r:x.r}}); if(!b.miss) n.tk=[x.tk]; layer(n); B.store.save('bites',n); });
      usage('fixes'); sh.close(); B.toast(T('Διορθώθηκε.','Fixed.')); }}))}); }
B.lure={PAL:PAL,FOIL:FOIL,colorKeys:colorKeys,colors:lureColors,label:label,swatch:swatch,stats:stats,active:active,activeAt:activeAt,lit:B.lureLit,LITN:LITN,grpOf:grpOf};
})();
