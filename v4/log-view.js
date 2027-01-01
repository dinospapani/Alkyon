/* Alkyon 4 · Ημερολόγιο: ψάρια, έξοδοι, στατιστικά */
(function(){
var shortsOpen=false; /* 1.14.42 */
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, U=window.AlkyonUnits;
var st={grid:!!ls.get('alkyon-v4-loggrid',false),tab:ls.get('alkyon-v4-logtab','fish'),range:ls.get('alkyon-v4-logrange','year'),q:''}, root=null;
function S(){ return B.store; }
function bc(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function ms(b){ return Date.parse((b.date||'1970-01-01')+'T'+(b.time||'12:00')+':00'); }
function inRange(dateStr){ if(st.range==='all') return true; if(st.range==='custom'&&st.tab!=='spots'){ var cr=ls.get('alkyon-v4-logcr',{})||{}; return (!cr.a||dateStr>=cr.a)&&(!cr.b||dateStr<=cr.b); } var d=Date.parse(dateStr+'T12:00:00'); if(st.range==='year') return dateStr.slice(0,4)===String(new Date().getFullYear()); return Date.now()-d<=(+st.range)*86400000; }
/* m-log-newyear (Dinos 1/1/2027): την 1/1 το «Φέτος» είναι άδειο και όσα έγραψες φαίνονταν χαμένα. Όσο η καρτέλα δεν έχει τίποτα φετινό και έχει παλιότερα, ανοίγει στο «Όλα».
   Δεν αποθηκεύεται: με την πρώτη φετινή εγγραφή, το επόμενο άνοιγμα είναι πάλι «Φέτος». Αν διαλέξεις εσύ «Φέτος», μένει «Φέτος» */
var yrHand=false;
function autoOff(){ if(st.auto){ st.auto=false; st.range='year'; } }
function tabDates(){ var bd=function(b){ return B.effort?B.effort.dateOf(b):b.date; }, td=function(t){ return t.date; };
  if(st.tab==='fish') return S().raw('bites').filter(function(b){ return !b.gear; }).map(bd);
  if(st.tab==='trips') return S().raw('trips').map(td);
  if(st.tab==='gear') return B.gearDates?B.gearDates():[];
  if(st.tab==='stats') return S().bites().filter(function(b){ return !b.gear; }).map(bd).concat(S().raw('trips').map(td));
  return []; }
function autoRange(){ if(st.range!=='year'||yrHand) return; var y=String(new Date().getFullYear()), old=false, L=tabDates();
  for(var i=0;i<L.length;i++){ var k=String(L[i]||'').slice(0,4); if(k===y) return; if(/^\d{4}$/.test(k)&&k<y) old=true; }
  if(old){ st.range='all'; st.auto=true; } }
function seeAll(){ return st.range==='all'?null:h('button',{class:'btn sm seeall',type:'button',text:T('Δες όλα','Show all'),onclick:function(){ st.auto=false; st.range='all'; ls.set('alkyon-v4-logrange','all'); draw(); }}); } /* 1.9.15 */
var RANGES=[['all',T('Όλα','All')],['7',T('7 μέρες','7 days')],['30',T('30 μέρες','30 days')],['year',T('Φέτος','This year')]];
function nrm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
/* 1.10.6: στα ελληνικά, δεδομένα που γράφτηκαν στα αγγλικά (είδος, δόλωμα, σημείο) φαίνονται με το ελληνικό όνομα */
function DN(x,pf){ return x&&window.dataName?window.dataName(x,pf):x; }
function BN(x){ var m=!EN&&/^live (.+)$/i.exec(x||''), d=m?DN(m[1].charAt(0).toUpperCase()+m[1].slice(1)):''; if(d&&/[α-ω]/i.test(d)) return d+' (ζωντανό δόλωμα)'; /* m-log-stats: «Live cuttlefish» στα ελληνικά, μόνο στην εμφάνιση */ return x&&window.baitName?window.baitName(x):DN(x); } /* nc263: όνομα δολώματος */
function when(b,long){ if(!b.date) return ''; var td=new Date(), t=td.getFullYear()+'-'+B.pad(td.getMonth()+1)+'-'+B.pad(td.getDate()), dn=B.dayName(b.date,t), rel=dn!==B.dayName(b.date);
  return (rel?dn:(long?dn+' ':'')+B.dateShort(b.date)+(long&&b.date.slice(0,4)!==t.slice(0,4)?' '+b.date.slice(0,4):''))+(b.tq&&B.pastFish?', '+B.pastFish.timeTx(b):b.time?', '+b.time:''); }
/* 1.1.1: οι μικρές φωτογραφίες κρατιούνται στη μνήμη, ώστε όταν ξαναζωγραφίζεται η λίστα (π.χ. μετά από διαγραφή) να μην «αναβοσβήνουν» */
var TH={};
/* screens-look 4/12/2026 (δοκιμή): εικόνα ανά είδος (ChatGPT, img/sp/) όταν δεν υπάρχει φωτογραφία */
var SPK=['illex-coindetii','boops-boops','coryphaena-hippurus','dentex-dentex','dicentrarchus-labrax','diplodus-sargus','epinephelus-aeneus','epinephelus-marginatus','euthynnus-alletteratus','lichia-amia','lithognathus-mormyrus','loligo-vulgaris','mullus-surmuletus','oblada-melanura','octopus-vulgaris','pagellus-erythrinus','pagrus-pagrus','pomatomus-saltatrix','sarda-sarda','scomber-colias','scorpaena-scrofa','sepia-officinalis','seriola-dumerili','sparus-aurata','sphyraena-viridensis','thunnus-thynnus','trachurus-trachurus','argyrosomus-regius','auxis-rochei','balistes-capriscus','belone-belone','caranx-crysos','diplodus-annularis','diplodus-puntazzo','diplodus-vulgaris','epinephelus-costae','fistularia-commersonii','lagocephalus-sceleratus','mugil-cephalus','mullus-barbatus','muraena-helena','mycteroperca-rubra','pagellus-acarne','pterois-miles','sargocentron-rubrum','sarpa-salpa','sciaena-umbra','scorpaena-porcus','sepioteuthis-lessoniana','serranus-cabrilla','serranus-scriba','siganus-luridus','siganus-rivulatus','sparisoma-cretense','sphyraena-sphyraena','spicara-maena','spondyliosoma-cantharus','thalassoma-pavo','todarodes-sagittatus','trachinotus-ovatus','umbrina-cirrosa','xiphias-gladius','zeus-faber','chelon-auratus','chelon-labrosus','coris-julis','cyprinus-carpio','dentex-gibbosus','diplodus-cervinus','engraulis-encrasicolus','epinephelus-caninus','labrus-merula','micropterus-salmoides','oncorhynchus-mykiss','pagellus-bogaraveo','sardina-pilchardus','scomber-scombrus','silurus-glanis','spicara-smaris','synodus-saurus','thunnus-alalunga','trachinus-draco','uranoscopus-scaber','atherinomorus-forskalii','bathytoshia-centroura','glaucostegus-cemiculus','phycis-phycis','solea-solea','chlorophthalmus-agassizi','gobius-niger','tetrapturus-belone','chelidonichthys-lastoviza','pseudocaranx-dentex','squalus-acanthias','anthias-anthias','cepola-macrophthalma','apogon-imberbis','scomberomorus-commerson','centracanthus-cirrus','conger-conger','torpedo-marmorata','merluccius-merluccius','brama-brama','macroramphosus-scolopax','dactylopterus-volitans','chromis-chromis','myliobatis-aquila','lophius-budegassa','naucrates-ductor','xyrichthys-novacula','raja-clavata','blennius-ocellaris','helicolenus-dactylopterus','scyliorhinus-canicula','etrumeus-golanii','upeneus-moluccensis','ruvettus-pretiosus','pempheris-rhomboidea','sardinella-aurita','symphodus-tinca','parexocoetus-mento','polyprion-americanus']; /* m-sp-art (1.14.318, Dinos 17/12 22:07): +39 ζωγραφιές για τα είδη του cy100 χωρίς εικόνα */ /* sp-img2 (1.14.182, Dinos 7/12 08:29): +36 είδη */
/* ονόματα που λέγονται στην Ελλάδα/Κύπρο και δεν είναι τα πρώτα του SPECIES_DB */
var SPX={'trachurus sp.':'trachurus-trachurus','σαυρίδι':'trachurus-trachurus','horse mackerel':'trachurus-trachurus','trachurus mediterraneus':'trachurus-trachurus','largemouth bass':'micropterus-salmoides','micropterus nigricans':'micropterus-salmoides','θράψαλο κόκκινο':'illex-coindetii','broadtail shortfin squid':'illex-coindetii','ρίκι':'euthynnus-alletteratus','λαμπούγα':'coryphaena-hippurus','λούτσος':'sphyraena-viridensis','λυθρίνι':'pagellus-erythrinus','λαβράκι':'dicentrarchus-labrax','ροφός':'epinephelus-marginatus','γοφάρι':'pomatomus-saltatrix','λουφάρι':'pomatomus-saltatrix','καλαμάρι':'loligo-vulgaris','σουπιά':'sepia-officinalis','χταπόδι':'octopus-vulgaris'};
var SPI=null;
function spIdx(){ if(SPI) return SPI; SPI={}; var set={}; SPK.forEach(function(k){ set[k]=1; }); Object.keys(SPX).forEach(function(n){ SPI[n]=SPX[n]; });
  (window.SPECIES_DB||[]).forEach(function(r){ var k=r[2]&&String(r[2]).toLowerCase().replace(/ /g,'-'); if(!k||!set[k]) return;
    [r[0],r[1],r[2]].forEach(function(n){ if(n) String(n).split(/\s*[\/(),]\s*/).forEach(function(x){ x=x.trim().toLowerCase(); if(x&&!SPI[x]) SPI[x]=k; }); }); });
  return SPI; }
/* sp-alias (1.14.184, Dinos 7/12 10:00 «πού είναι η φωτογραφία του cuttlefish»): σύντομα αγγλικά ονόματα που δείχνουν ένα είδος χωρίς αμφιβολία,
   και δεύτερη προσπάθεια χωρίς «common/european/atlantic/mediterranean». Γενικά ονόματα (grouper, sea bream) μένουν χωρίς εικόνα. */
var SPA={'cuttlefish':'sepia-officinalis','squid':'loligo-vulgaris','octopus':'octopus-vulgaris','amberjack':'seriola-dumerili','dorado':'coryphaena-hippurus','mahi-mahi':'coryphaena-hippurus','mahi mahi':'coryphaena-hippurus','dolphinfish':'coryphaena-hippurus','bonito':'sarda-sarda','mackerel':'scomber-colias','mullet':'mugil-cephalus','barracuda':'sphyraena-viridensis'};
function spImg(sp){ var x=String(sp||'').toLowerCase().trim(); if(!x) return null; var I=spIdx(), y=x.split(/\s*[\/(×]/)[0].trim(), z=y.replace(/^(common|european|atlantic|mediterranean)\s+/,''), k=I[x]||I[y]||I[z]||SPA[y]||SPA[z]; return k?'../img/sp/'+k+'.webp':null; }
B.spImg=spImg; /* screens-look: εικόνα είδους για όποια οθόνη τη χρειαστεί */
function thumb(b){ var w=h('span',{class:'th'}), k=b.id+':'+(b._u||0); if(b.photo&&B.phc){ var pk=B.phc.cover(b).key; k+=':'+pk+':'+((S().Photos.vk||{})[pk]||0); }
  if(b.miss&&!b.photo){ w.classList.add('thmiss'); w.append(B.icon('fish'),h('i',{class:'thx','aria-hidden':'true',text:'✕'})); return w; } /* lost-show: χαμένο τσίμπημα με κόκκινο ✕ */
  if(!b.photo){ var si=spImg(b.species); if(si){ w.classList.add('thsp'); w.append(h('img',{src:si,alt:'',loading:'lazy',decoding:'async'})); } else w.append(B.icon('fish')); return w; }
  var c=TH[b.id]; if(c&&c.k===k){ if(c.u) w.append(h('img',{src:c.u,alt:'',decoding:'sync'})); else w.append(B.icon('fish')); return w; }
  (B.phc?B.phc.thumb(b):(S().Photos.thumb||S().Photos.get)(b.id)).then(function(bl){ if(TH[b.id]&&TH[b.id].u) try{ URL.revokeObjectURL(TH[b.id].u); }catch(e){} var u=bl?URL.createObjectURL(bl):null; TH[b.id]={k:k,u:u}; w.replaceChildren(u?h('img',{src:u,alt:''}):B.icon('fish')); }).catch(function(){ w.replaceChildren(B.icon('fish')); });
  return w; }
/* πολλές αλλαγές μαζί (διαγραφή + ενημέρωση εξόδου + συγχρονισμός) → μία ζωγραφική, χωρίς να χάνεται η θέση της λίστας */
/* 26/11/2026: ξαναζωγράφισμα (νέα καταγραφή, συγχρονισμός, καρτέλα) χωρίς το «σβήσιμο-άναμμα» της είσοδου σελίδας */
var quiet=0, rdF=0; function redraw(){ if(rdF) return; rdF=requestAnimationFrame(function(){ rdF=0; var y=window.scrollY; quiet=1; try{ draw(); } finally{ quiet=0; } if(Math.abs(window.scrollY-y)>2) window.scrollTo(0,y); }); }
/* ceph-size-fix: και το μέγεθος Μικρό/Μεσαίο/Μεγάλο των κεφαλόποδων (rec.sz, forms-1202) */
function sizeTxt(b){ var n=bc(b), a=[]; if(b.sz&&{s:1,m:1,l:1}[b.sz]) a.push({s:T('Μικρό','Small'),m:T('Μεσαίο','Medium'),l:T('Μεγάλο','Large')}[b.sz]); if(+b.kg) a.push(B.num(b.kg,+b.kg<10?2:1).replace(/([.,]\d)0$/,'$1')+' kg'+(n>1?T(' σύνολο',' total'):'')); if(+b.len) a.push(b.len+' cm'); return a.join(', '); }

function draw(){
  if(!root) return;
  autoRange();
  var page=h('div',{class:'page'+(quiet?' quiet':'')});
  page.append(h('div',{class:'top'},h('h1',{class:'lt',text:T('Ημερολόγιο','Logbook')}),h('div',{class:'topacts'},h('a',{class:'iconbtn',href:'#guide','aria-label':T('Οδηγός: είδη, μεγέθη, νόμοι','Guide: species, sizes, laws'),title:T('Οδηγός','Guide'),html:B.iconSvg('book')}),syncBtn()))); /* 1.14.35: ο Οδηγός εδώ, όπου γράφεις ψάρια */
  page.append(B.seg([['trips',T('Έξοδοι','Trips')],['spots',T('Σημεία','Spots')],['fish',T('Ψάρια','Catches')],['gear',T('Εργαλεία','Gear')],['stats',T('Στατιστικά','Stats')]],st.tab,function(v){ autoOff(); st.tab=v; ls.set('alkyon-v4-logtab',v); draw(); },T('Όψη ημερολογίου','Logbook view'))); page.lastChild.classList.add('lseg'); /* 1.9.15: χωράνε και οι 5 */
  /* στάδιο 8 (#46, 29/11/2026): το διάστημα ως μενού (μία γραμμή σε κάθε οθόνη), όχι 5 κουμπιά που έβγαιναν εκτός οθόνης */
  var rsel=h('select',{class:'select rngsel','aria-label':T('Διάστημα','Period')});
  RANGES.concat([['custom',T('Από–Έως','From–To')]]).forEach(function(r){ rsel.append(h('option',{value:r[0],text:r[1],selected:st.range===r[0]})); });
  rsel.value=st.range; rsel.addEventListener('change',function(){ try{ rsel.blur(); }catch(x){} /* period-focus (Dinos 2/12 20:29): στο Android το select κρατούσε το πορτοκαλί πλαίσιο εστίασης μετά την επιλογή */ st.auto=false; st.range=rsel.value; yrHand=st.range==='year'; ls.set('alkyon-v4-logrange',st.range); draw(); });
  var chips=h('label',{class:'rngrow'},h('span',{class:'rngic','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" class="rngic"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'}),h('span',{class:'rnglab',text:T('Διάστημα','Period')}),rsel); /* 2/12: σε κουτί σαν την αναζήτηση */
  if(st.tab!=='spots') page.append(chips);
  if(st.range==='custom'){ var cr=ls.get('alkyon-v4-logcr',{})||{}, ia=h('input',{type:'date',value:cr.a||'','aria-label':T('Από','From')}), ib=h('input',{type:'date',value:cr.b||'','aria-label':T('Έως','To')});
    function upd(){ ls.set('alkyon-v4-logcr',{a:ia.value||null,b:ib.value||null}); draw(); } ia.addEventListener('change',upd); ib.addEventListener('change',upd);
    page.append(h('div',{class:'g2 crange'},h('label',{class:'fld'},h('span',{text:T('Από','From')}),ia),h('label',{class:'fld'},h('span',{text:T('Έως','To')}),ib))); }
  if(st.tab==='fish') fish(page); else if(st.tab==='trips') trips(page); else if(st.tab==='spots') spots(page); else if(st.tab==='gear'&&B.gearLog) B.gearLog(page,inRange); else stats(page);
  if((st.tab==='trips'||st.tab==='fish')&&B.tzFix){ var tzr=B.tzFix.row(); if(tzr) page.append(tzr); } /* m-tz-repair: «Αναίρεση» */
  root.replaceChildren(page);
}
function syncBtn(){
  var c=B.cloud, s=c&&c.session(); if(!s) return h('a',{class:'iconbtn',href:'#profile','aria-label':T('Σύνδεση για συγχρονισμό','Sign in to sync'),html:B.iconSvg('user')});
  var b=h('button',{class:'iconbtn',type:'button','aria-label':T('Συγχρονισμός τώρα','Sync now'),html:B.iconSvg('refresh'),onclick:function(){ b.classList.add('spin'); c.sync(true).then(function(){ b.classList.remove('spin'); var x=c.state(); B.toast(x.msg); }); }});
  return b;
}

/* ---------- ψάρια ---------- */
function fish(page){
  var q=h('input',{type:'search',placeholder:T('Αναζήτηση','Search'),'aria-label':T('Αναζήτηση','Search'),value:st.q});
  var list=h('div');
  q.addEventListener('input',function(){ st.q=q.value; fill(); });
  var vt=h('button',{class:'iconbtn sm vtog',type:'button','aria-pressed':String(!!st.grid),'aria-label':st.grid?T('Προβολή λίστας','List view'):T('Προβολή φωτογραφιών','Photo view'),html:st.grid?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',onclick:function(){ st.grid=!st.grid; ls.set('alkyon-v4-loggrid',st.grid); draw(); }});
  /* 1.9.41: «+ Ψάρι» εδώ, για να μη χρειάζεται παρατεταμένο πάτημα στο κεντρικό κουμπί */
  var addB=B.biteForm?h('button',{class:'iconbtn sm addfish',type:'button','aria-label':T('Νέο ψάρι','New catch'),title:T('Νέο ψάρι','New catch'),html:B.iconSvg('plus'),onclick:function(){ B.biteForm(); }}):null;
  page.append(h('div',{class:'srow'},h('div',{class:'search'},B.icon('search'),q),vt,addB),list);
  /* log-ux (★★ 19/12, μέτρηση πατημάτων 13/12): μεγάλο «+ Γράψε ψάρι» κάτω, πάντα ορατό πάνω από τη μπάρα (όπως το «+ Log a catch»)· το μικρό + μένει */
  if(B.biteForm) page.append(h('div',{class:'bigaddw'},h('button',{class:'btn pri bigadd',type:'button',onclick:function(){ B.biteForm(); }},'+ '+T('Γράψε ψάρι','Log a catch'))));
  function fill(){
    var qq=nrm(st.q), qk=qq&&window.spLatin?window.spLatin(st.q.trim()):null, a=S().raw('bites').filter(function(b){ return !b.gear&&bIn(b)&&(!qq||nrm([b.species,b.bait,b.tech,b.place,b.notes].join(' ')).indexOf(qq)>=0||(qk&&b.species&&(window.spKeyB?window.spKeyB(b):window.spLatin(b.species))===qk)); }) /* m-sp-names: «Σορκός» βρίσκει και τα ψάρια γραμμένα «Σαργός» (ίδιο είδος, spKey)· το κείμενο μένει όπως είναι */.sort(function(a,b){ return ms(b)-ms(a); });
    if(st.nosp){ st.nosp=false; var nsA=a.filter(function(b){ return !b.species&&!b.miss&&!B.pest(b); }); a=nsA.concat(a.filter(function(b){ return nsA.indexOf(b)<0; })); }
    if(!a.length){ list.replaceChildren(h('div',{class:'card empty'},h('h3',{text:st.q?T('Δεν βρέθηκε ψάρι','No catch found'):T('Κανένα ψάρι σε αυτό το διάστημα','No catches in this period')}),h('p',{text:T('Πάτα το + για να καταγράψεις ψάρι.','Tap + to log a catch.')}),seeAll(),h('button',{class:'btn pri',type:'button',text:T('Νέο ψάρι','New catch'),onclick:function(){ B.biteForm(); }}))); return; }
    var pst=a.filter(function(b){ return B.pest(b); }).length, lost=a.filter(function(b){ return b.miss&&!B.pest(b); }).length, a2=a.filter(function(b){ return !b.miss&&!B.pest(b); }), n=a2.reduce(function(s,b){ return s+bc(b); },0), kg=a2.reduce(function(s,b){ return s+(+b.kg||0); },0);
    var tl=st.q?null:totLine();
    if(st.grid){ var g=h('div',{class:'phgrid'}), ph=a.filter(function(b){ return b.photo&&!b.miss; });
      if(!ph.length) g.append(h('p',{class:'sub',style:{gridColumn:'1/-1',margin:'8px 4px'},text:T('Δεν υπάρχουν ψάρια με φωτογραφία σε αυτό το διάστημα.','No catches with a photo in this period.')}));
      ph.slice(0,300).forEach(function(b){ var c=h('button',{type:'button',class:'phcell','aria-label':(b.species||'')+' '+(b.date||''),onclick:function(){ detail(b); }},h('span',{class:'phcap',text:(DN(b.species,b.prof)||'')+(bc(b)>1?' ×'+bc(b):'')+(+b.kg?' · '+B.num(b.kg,1)+' kg':'')}));
        var cv=B.phc?B.phc.cover(b):{key:b.id}; S().Photos.get(cv.key).then(function(bl){ if(!bl) return; if(cv.cut) c.prepend(B.phc.img(bl,cv.cut,1)); else c.style.backgroundImage='url('+URL.createObjectURL(bl)+')'; }).catch(function(){}); g.append(c); });
      list.replaceChildren(h('p',{class:'sum',text:n+' '+T(n===1?'ψάρι':'ψάρια',n===1?'catch':'catches')+(kg?', '+B.num(kg,1)+' kg':'')+' · '+ph.length+T(' με φωτογραφία',' with a photo')}),tl||'',g); return; }
    var l=h('div',{class:'list'});
    a.slice(0,300).forEach(function(b){
      var sub=[sizeTxt(b),DN(b.place),b.troll&&b.troll.m==='bottom'?T('Συρτή βυθού','Bottom trolling')+(b.troll.leads?' '+b.troll.leads+T(' μολ.',' leads'):''):b.troll?T('Συρτή αφρού','Surface trolling'):''].filter(Boolean).join(' · '); /* 1.8.8 */
      var pz=B.pest(b), row=h('button',{class:'li fishrow'+(b.miss?' miss':'')+(pz?' pest':''),type:'button',onclick:function(){ detail(b); }},thumb(b),h('span',{class:'tx'},h('b',{class:(!pz&&!b.miss&&!b.species)?'nosp':'',text:pz?'🐡 '+(b.pest==='stolen'?T('Έφαγε το δόλωμα / έκοψε','Bait taken / cut'):(DN(b.species,b.prof)||T('Λαγοκέφαλος','Toadfish'))):b.miss?T('Χαμένο τσίμπημα','Lost bite')+((b.species||b.lostSp)?': '+DN(b.species||b.lostSp,b.prof):''):(DN(b.species,b.prof)||T('+ Πρόσθεσε είδος','+ Add species'))+(bc(b)>1?' ×'+bc(b):'')}),h('small',{text:(b.vauto?'🎙 '+T('από φωνή — έλεγξε','from voice — check')+(sub?' · ':''):'')+(sub||(b.vauto?'':' '))})),h('span',{class:'when',text:when(b)}),b.rel?h('span',{class:'relb',title:T('Αφέθηκε ελεύθερο','Released'),text:'↩'}):null,b.vnote&&!b.miss&&!b.species?h('span',{class:'vnb',title:T('Φωνητική σημείωση: θέλει συμπλήρωση','Voice note: needs completing'),'aria-label':T('Φωνητική σημείωση: θέλει συμπλήρωση','Voice note: needs completing'),text:'🎙'}):null /* voice-offline (§18) */); l.append(B.swipeDel(row,function(){ B.biteDel(b); }));
    });
    list.replaceChildren(h('p',{class:'sum',text:[tl?'':n+' '+T(n===1?'ψάρι':'ψάρια',n===1?'catch':'catches'),kg?B.num(kg,1)+' kg'+(tl&&!spear()?T(' με καλάμι',' by rod'):''):''].filter(Boolean).join(', ')+(lost?(tl&&!kg?'':', ')+lost+' '+T(lost===1?'χαμένο':'χαμένα','lost'):'')+(pst?' · 🐡 '+pst+T(' λαγοκέφαλοι',' toadfish'):'')}),tl||'',l);
  }
  fill();
}
/* m-old-cond (Στάδιο Γ): κύμα στο σημείο/ανοιχτά όταν υπάρχει· η ΔΙΚΗ ΣΟΥ απάντηση (seaObs) πάντα πρώτη· και «Διορθώθηκε … · πριν: …» */
function waveRow(b,U){ var c=b.cond||{}, sea=b.seaObs, base=b.wave!=null?U.wave(b.wave):'–';
  if(c.waveSpot!=null&&c.waveOpen!=null&&Math.abs(c.waveSpot-c.waveOpen)>0.2) base=U.wave(c.waveSpot)+T(' στο σημείο · ',' at the spot · ')+B.num(c.waveOpen,1)+T(' ανοιχτά',' offshore');
  if(sea&&sea.cat&&B.seaAsk&&B.seaAsk.cats){ var r=B.seaAsk.cats.filter(function(x){ return x.k===sea.cat; })[0]; if(r) return (B.EN?r.en:r.el)+T(' (δική σου παρατήρηση)',' (your observation)')+(base!=='–'?' · '+T('εκτίμηση μοντέλου ','model estimate ')+base:''); }
  return base; }
function fixRow(b,U){ var f=b.cond&&b.cond.fix; if(!f||!f.at) return null; var p=f.prev||{}, d=new Date(f.at), ds=d.getDate()+'/'+(d.getMonth()+1), bits=[];
  if(p.wave!=null&&b.wave!=null&&Math.abs(p.wave-b.wave)>0.05) bits.push(U.wave(p.wave));
  if(p.wind!=null&&b.wind!=null&&Math.abs(p.wind-b.wind)>=1.5) bits.push(U.wind(p.wind));
  if(p.press!=null&&b.press!=null&&Math.abs(p.press-b.press)>=0.95) bits.push(U.press(p.press));
  /* ChatGPT 15/12: «Ενημερώθηκαν» + «προηγούμενη εκτίμηση»· χωρίς ουσιαστική αλλαγή το λέει ρητά (όχι σιωπή) */
  return [T('Συνθήκες','Conditions'),bits.length?T('Ενημερώθηκαν ','Updated ')+ds+T(' στο σημείο του ψαριού · προηγούμενη εκτίμηση: ',' at the catch spot · previous estimate: ')+bits.join(', ')
    :T('Υπολογίστηκαν ξανά ','Recalculated ')+ds+T(' στο σημείο του ψαριού · χωρίς ουσιαστική αλλαγή',' at the catch spot · no meaningful change')]; }
function moonRow(b){ try{ if(!window.PF||!PF.moonPhase||!B.biteMs) return null; var ms=B.biteMs(b); if(!isFinite(ms)) return null; var ph=PF.moonPhase(ms), i=window.AlkyonMoonIdx?AlkyonMoonIdx(ph.f):Math.floor(ph.f*8+0.5)%8;
  var nm=[T('νέα σελήνη','new moon'),T('αύξουσα ημισέληνος','waxing crescent'),T('πρώτο τέταρτο','first quarter'),T('αύξων αμφίκυρτος','waxing gibbous'),T('πανσέληνος','full moon'),T('φθίνων αμφίκυρτος','waning gibbous'),T('τελευταίο τέταρτο','last quarter'),T('φθίνουσα ημισέληνος','waning crescent')][i];
  var t=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][i]+' '+nm+' · '+Math.round(ph.illum*100)+'%';
  if(typeof b.lat==='number'&&typeof b.lon==='number'&&PF.moonAlt){ var al=PF.moonAlt(ms,b.lat,b.lon); if(isFinite(al)) t+=' · '+(al>0?T('πάνω από τον ορίζοντα','above the horizon'):T('κάτω από τον ορίζοντα','below the horizon')); }
  return [T('Σελήνη','Moon'),t]; }catch(e){ return null; } }
function detail(b){
  var body=h('div',{class:'det'});
  if(B.pest(b)) body.append(h('p',{class:'lawnote warn pestw',text:PEST_W()}));
  var keys=S().phKeys(b); if(B.lureDetailExtras) setTimeout(function(){ B.lureDetailExtras(b,body,S()); },0); /* Φάση 3α: τεχνητό από τη φωτογραφία, με επιβεβαίωση */ if(keys.length) body.append(B.phc.gallery(b));
  var rows=[[T('Πότε','When'),when(b,true)],[T('Μέγεθος','Size'),sizeTxt(b)||'–'],[T('Πού','Where'),DN(b.place)||(typeof b.lat==='number'?(B.coordText?null:b.lat.toFixed(5)+', '+b.lon.toFixed(5)):b.pna?'📍 '+T('Άγνωστη θέση','Unknown position'):'–')]   /* watch-pos-f */,[T('Βάθος','Depth'),b.depth!=null?(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(b.depth):b.depth+' m'):'–'],
    [T('Δόλωμα','Bait'),BN(b.bait)||'–'],[T('Τεχνική','Technique'),DN(b.tech)||'–'],b.rig&&B.rigName?[T('Αρματωσιά','Rig'),B.rigName(b.rig)]:null, /* nc262 */
    /* Φάση 1 τεχνητών: το τεχνητό που ήταν στο νερό, φως στο βάθος, ταχύτητα, στρώμα (μόνο όταν υπάρχουν) */
    [T('Τεχνητό στο νερό','Lure in the water'),b.lure&&b.lure.tk&&B.lure?B.lure.label(S().get('tackle',b.lure.tk))+(b.lure.r===2?T(' (καλάμι 2)',' (rod 2)'):''):(b.lure&&b.lure.u?T('δεν ξέρω','not sure'):'–')],
    [T('Φως στο βάθος','Light at depth'),b.lit&&B.lure?(B.lure.LITN[b.lit.k]||'')+' (~'+b.lit.z+' m)':'–'],
    [T('Ταχύτητα','Speed'),b.spd!=null?B.num(b.spd,1)+' kn':'–'],
    [T('Στρώμα','Layer'),b.lay?({bottom:T('κοντά στον βυθό','near the bottom'),mid:T('μέση','mid-water'),top:T('ψηλά','high')})[b.lay]:'–'],
    b.troll?[T('Συρτή','Trolling'),[b.troll.kn!=null?B.num(b.troll.kn,1)+' kn':'',b.troll.hd!=null?b.troll.hd+'°':'',b.troll.lead?b.troll.lead+' g':'',b.troll.leads?b.troll.leads+T(' μολύβια',' leads')+(b.troll.auto?T(' (αυτόματα)',' (auto)'):'')+(b.troll.dl!=null?' · ~'+Math.round(b.troll.dl/1.83)+T(' οργ.',' fm'):''):'',b.troll.lb!=null?T('δόλωμα ~','lure ~')+b.troll.lb+T(' m πίσω από τη βάρκα',' m behind the boat'):''].filter(Boolean).join(' · ')||'✓']:null,
    [T('Άνεμος','Wind'),b.wind!=null?U.wind(b.wind)+(b.hist?' ('+T('εκτίμηση','estimate')+')':''):'–'],[T('Κύμα','Waves'),waveRow(b,U)],fixRow(b,U),[T('Πίεση','Pressure'),b.press!=null?U.press(b.press):'–'],[T('Θάλασσα','Sea temp'),b.sst!=null?U.temp(b.sst):'–'],
    /* 1.14.64: η νέφωση της ώρας που πιάστηκε το ψάρι (αποθηκεύεται ήδη με κάθε ψάρι) */
    /* Dinos 2/12 19:47: η σελήνη τη στιγμή του ψαριού: φάση, φωτισμός και αν ήταν πάνω ή κάτω από τον ορίζοντα (υπολογισμός, όχι μέτρηση) */
    moonRow(b),
    [T('Νέφωση','Cloud'),b.cloud!=null&&isFinite(+b.cloud)?Math.round(+b.cloud)+'% · '+(+b.cloud<25?T('καθαρός ουρανός','clear sky'):+b.cloud<70?T('λίγα σύννεφα','partly cloudy'):T('συννεφιά','overcast')):'–']];
  body.append(h('div',{class:'card'},h('div',{class:'rows one'},rows.filter(function(r,i){ return r&&r[1]!=null&&(i<3||r[1]!=='–'); }) /* 1.14.114: «Πού» χωρίς όνομα → μόνο η γραμμή «Συντεταγμένες» */.map(function(r){ return h('div',{class:'row'},h('span',{text:r[0]}),h('b',{text:r[1]})); }))));
  /* 1.14.114: συντεταγμένες στη μορφή του χρήστη με 📋 αντιγραφή */
  if(typeof b.lat==='number'&&typeof b.lon==='number'&&B.coordText){ body.lastChild.firstChild.append(h('div',{class:'row cprow'},h('span',{text:T('Συντεταγμένες','Coordinates')}),h('b',{text:B.coordText(b.lat,b.lon)}),B.copyCoordBtn(function(){ return {lat:b.lat,lon:b.lon}; }))); }
  /* trip-pos (1.14.138): το «Ψάρι εδώ» δεν βρήκε φρέσκια θέση (ούτε της εξόδου ούτε της διαδρομής) και κράτησε την τελευταία γνωστή */
  if(b.posq==='trip'&&typeof b.lat==='number') body.lastChild.firstChild.append(h('div',{class:'row posap'},h('span',{class:'wn',text:T('≈ Θέση κατά προσέγγιση, από την έξοδο. Τη διορθώνεις από το «Στον χάρτη».','≈ Approximate position, from the trip. Fix it under “On the map”.')}))); /* m-past-fish */
  if(b.posOld&&typeof b.lat==='number') body.lastChild.firstChild.append(h('div',{class:'row posold'},h('span',{class:'wn',text:T('⚠ Η θέση μπορεί να είναι παλιά (το κινητό δεν είχε νέα θέση τη στιγμή του ψαριού).','⚠ The position may be old (the phone had no fresh position at the moment of the catch).')}),h('button',{type:'button',class:'btn sm',text:T('Διόρθωση','Fix'),onclick:function(){ fixPos(); }})));
  /* στάδιο 7: από πού ήρθαν οι συνθήκες και τι λείπει */
  if(B.whyCatch&&B.whyCatch.qual){ var dqx=B.whyCatch.qual(b); if(dqx) body.lastChild.append(dqx); }
  if(b.tk&&b.tk.length){ var tkn=b.tk.map(function(id){ var x=S().get('tackle',id), sp=b.tkSp&&b.tkSp[id], LH=B.lureHook;
    /* m-lure-hooks (κριτική #8): το τεχνητό όπως ήταν στην ψαριά· αν σβήστηκε μένει το όνομα, αν άλλαξαν τα αγκίστρια φαίνονται τα τότε */
    if((!x||x.deleted)&&sp) return sp.n||null; if(!x) return null; var n=x.name; if(sp&&LH&&sp.hk&&!LH.eq(sp.hk,LH.cur(x))) n+=' ('+T('αγκίστρια τότε: ','hooks then: ')+LH.name(sp.hk)+')'; return n; }).filter(Boolean); if(tkn.length) body.append(h('div',{class:'card'},h('h2',{text:T('Εξοπλισμός','Tackle')}),h('p',{class:'p',text:tkn.join(', ')}))); }
  if(b.notes) body.append(h('div',{class:'card'},h('p',{class:'p',text:b.notes})));
  if(b.win&&B.biteWin){ try{ var wc=B.biteWin.card(b); if(wc) body.append(wc); }catch(e){} } /* 1.11.6 */
  if(window.AlkyonBiteWx&&!b.gear){ var wx=h('div',{class:'card bwxcard'},h('h2',{text:T('Καιρός γύρω από το πιάσιμο','Weather around the catch')})); try{ wx.append(AlkyonBiteWx.slot(b)); body.append(wx); }catch(e){}
    /* 1.13.8: μέτρηση από το βαρόμετρο του κινητού */
    if(b.pb&&b.pb.hpa){ var UP=window.AlkyonUnits, pf=function(v){ return UP&&UP.press?UP.press(v):B.num(v,1)+' hPa'; } /* 1.14.9: όχι «var U» εδώ· έκρυβε το U της αρχής και τα ψάρια με καιρό δεν άνοιγαν */, sg=function(v){ return (v>0?'+':v<0?'−':'±')+B.num(Math.abs(v),1); };
      wx.append(h('p',{class:'foot pbline',text:'📱 '+T('Βαρόμετρο κινητού: ','Phone barometer: ')+pf(b.pb.hpa)+(b.pb.d1!=null?' · '+sg(b.pb.d1)+T(' την 1η ώρα',' in 1 h'):'')+(b.pb.d3!=null?' · '+sg(b.pb.d3)+T(' στις 3 ώρες',' in 3 h'):'')})); } }
  /* στάδιο 6: «Γιατί έπιασα εδώ;» από το προσωπικό μοντέλο, με πλήθος δειγμάτων */
  if(B.whyCatch){ var wcd=B.whyCatch.card(b); if(wcd) body.append(wcd); }
  var acts=h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Επεξεργασία','Edit'),onclick:function(){ sh.close(true); B.biteForm(S().get('bites',b.id)||b); /* m-ph-cover: με το εξώφυλλο που μόλις άλλαξε */ }}));
  /* fixes-1206b (1.14.171, Dinos 21:36): παλιό ψάρι χωρίς έξοδο → «Φτιάξε έξοδο για αυτή τη μέρα» (ίδιο φύλλο με Πρόγνωση › Mine, μόνο αυτή η μέρα) */
  try{ if(B.tripFill&&!b.gear&&b.date&&b.time&&B.tripFill.missing().some(function(o){ return o.date===b.date; })) body.append(h('div',{class:'tfone'},h('button',{class:'btn',type:'button',text:'🕒 '+T('Φτιάξε έξοδο για αυτή τη μέρα','Make a trip for this day'),onclick:function(){ sh.close(true); B.tripFill.open(function(){},b.date); }}),h('small',{class:'sub',text:T('Το ψάρι δεν ανήκει σε έξοδο. Με τις ώρες της εξόδου η προσωπική πρόγνωση μετρά ψάρια ανά ώρα ψαρέματος.','This catch is not in a trip. With the trip times the personal forecast counts catches per fishing hour.')}))); }catch(e){}
  /* Γ+ (26/11/2026): «Στον χάρτη» ανοίγει τις τρεις κινήσεις της θέσης (Δες στον χάρτη, Πήγαινε εκεί, Διόρθωση σημείου)· λιγότερα κουμπιά στο φύλλο, καμία λειτουργία δεν χάνεται */
  var goMap=function(){ sh.close(true); B.mapGo(b.lat,b.lon,15); };
  /* 1.6.1: διόρθωση του σημείου στον χάρτη· στη συρτή η εφαρμογή μαθαίνει πόσο πίσω πάει το δόλωμα */
  var fixPos=function(){ sh.close(true); var back=location.hash||'#log';
    B.mapPick({lat:b.lat,lon:b.lon,z:16,back:back,title:T('Πού ήταν το ψάρι;','Where was the catch?'),saveLabel:T('Αποθήκευση','Save'),onPick:function(la,lo){ var cur=S().get('bites',b.id); if(!cur) return;
      var msg=B.troll&&B.troll.calibrate?B.troll.calibrate(cur,la,lo):null; var nx=Object.assign({},cur,{lat:+la.toFixed(5),lon:+lo.toFixed(5)},cur.troll&&typeof cur.boatLat==='number'?{troll:Object.assign({},cur.troll,{fixed:1})}:{}); delete nx.posOld; if(nx.posq) nx.posq='map'; S().save('bites',nx);   /* trip-pos: διορθωμένη θέση */ B.emit('store','alkyon-bites');
      try{ if(window.AlkyonBiteWx) AlkyonBiteWx.ensure(nx); }catch(e){}   /* watch-pos-f (B): νέα θέση → ξανά οι συνθήκες για εκεί */
      B.toast(msg||T('Το σημείο διορθώθηκε.','Position fixed.')); }}); };
  /* watch-pos-f: ψάρι ρολογιού χωρίς φρέσκο GPS → «Άγνωστη θέση» + «Πρόσθεσε θέση» (όχι πια το παλιό σημείο του ρολογιού) */
  var addPos=function(){ sh.close(true); var back=location.hash||'#log', me=B.lastPos&&B.lastPos();
    B.mapPick({lat:me?me.lat:undefined,lon:me?me.lon:undefined,z:13,back:back,title:T('Πού ήταν το ψάρι;','Where was the catch?'),saveLabel:T('Αποθήκευση','Save'),onPick:function(la,lo){ var cur=S().get('bites',b.id); if(!cur) return;
      var nx=Object.assign({},cur,{lat:+la.toFixed(5),lon:+lo.toFixed(5),posq:'map'}); delete nx.pna; S().save('bites',nx); B.emit('store','alkyon-bites');
      try{ if(window.AlkyonBiteWx) AlkyonBiteWx.ensure(nx); }catch(e){}
      B.toast(T('Η θέση μπήκε. Οι συνθήκες υπολογίζονται για εκεί.','Position added. Conditions are worked out for there.')); }}); };
  if(b.pna&&typeof b.lat!=='number'){ body.append(h('p',{class:'wn pnaline',text:'📍 '+T('Άγνωστη θέση: το ρολόι δεν είχε GPS εκείνη τη στιγμή. Μέχρι να μπει θέση, το ψάρι δεν φαίνεται στον χάρτη και δεν μετρά στα Καλύτερα σημεία και στη μάθηση.','Unknown position: the watch had no GPS at that moment. Until you add one, this catch is not on the map and does not count in Best spots or learning.')}));
    if(B.mapPick) acts.append(h('button',{class:'btn',type:'button',text:'📍 '+T('Πρόσθεσε θέση','Add position'),onclick:addPos})); }
  var goThere=function(){ sh.close(true); B.goTo(b.lat,b.lon,b.species||b.place||''); };
  if(typeof b.lat==='number'){
    var subs=[[T('Δες στον χάρτη','Show on the map'),goMap]];
    if(B.goTo) subs.push([T('Πήγαινε εκεί','Go there'),goThere]);
    if(B.mapPick) subs.push([T('Διόρθωση σημείου','Fix position'),fixPos]);
    if(subs.length<2) acts.append(h('button',{class:'btn',type:'button',text:T('Στον χάρτη','On the map'),onclick:goMap}));
    else { var msub=h('div',{class:'mapsub',role:'group','aria-label':T('Θέση του ψαριού','Catch position'),hidden:true},subs.map(function(x){ return h('button',{class:'btn',type:'button',text:x[0],onclick:x[1]}); }));
      var mbtn=h('button',{class:'btn mapmore',type:'button','aria-expanded':'false',text:T('Στον χάρτη','On the map'),onclick:function(){ var op=msub.hidden; msub.hidden=!op; mbtn.setAttribute('aria-expanded',String(op)); }});
      acts.append(mbtn,msub); }
  }
  /* 1.14.35: το είδος στον Οδηγό (μέγεθος, νόμοι, πού και πώς) */ if(!b.miss&&b.species&&B.guideGo) acts.append(h('button',{class:'btn',type:'button',text:'📖 '+T('Στον Οδηγό','In the Guide'),onclick:function(){ sh.close(true); B.guideGo('species',DN(b.species,b.prof)||b.species); }}));
  /* design-pass-2 (Dinos 2/12/2026): «Κάρτα» και «Κοινότητα» κάτω από ένα «Μοιράσου ▾» (όπως το «Στον χάρτη»)· καμία λειτουργία δεν χάνεται */
  var shs=[]; if(!b.miss&&B.cards) shs.push(h('button',{class:'btn',type:'button',text:T('Κάρτα','Card'),onclick:function(){ B.cards.fish(b); }}));
  if(!b.miss&&B.commShare) shs.push(h('button',{class:'btn',type:'button',disabled:B.commShared(b.id),text:B.commShared(b.id)?T('✓ Στην κοινότητα','✓ Shared'):T('Κοινότητα','Community'),onclick:function(){ sh.close(true); B.commShare(b); }}));
  if(shs.length===1) acts.append(shs[0]);
  else if(shs.length){ var ssub=h('div',{class:'mapsub sharesub',role:'group','aria-label':T('Μοιράσου','Share'),hidden:true},shs);
    var sbtn=h('button',{class:'btn mapmore',type:'button','aria-expanded':'false',text:T('Μοιράσου','Share'),onclick:function(){ var op=ssub.hidden; ssub.hidden=!op; sbtn.setAttribute('aria-expanded',String(op)); }});
    acts.append(sbtn,ssub); }
  /* 1.9.68: φωνητική σημείωση από τη θάλασσα (χωρίς σήμα) */
  if(b.vnote&&B.vnote){ var vb=h('div',{class:'vnplay'}); vb.append(h('button',{class:'btn full',type:'button',text:T('▶ Άκου τη φωνητική σημείωση','▶ Play the voice note'),onclick:function(){ var me=this; B.vnote.get(b.id).then(function(bl){ if(!bl){ B.toast(T('Η ηχογράφηση δεν βρέθηκε σε αυτό το κινητό.','The recording is not on this phone.')); return; }
      var au=h('audio',{controls:true,src:URL.createObjectURL(bl)}); me.replaceWith(au); try{ au.play(); }catch(e){} }); }})); body.append(vb); }
  body.append(acts);
  /* v31z549: διαγραφή και από εδώ (π.χ. πατώντας το ψάρι πάνω στον χάρτη), με «Αναίρεση» */
  body.append(h('div',{class:'acts'},h('button',{class:'btn del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ sh.close(true); B.biteDel(b); }})));
  var sh=B.sheet({title:(DN(b.species,b.prof)||T('Ψάρι','Catch'))+(bc(b)>1?' ×'+bc(b):''),body:body});
}

/* ---------- έξοδοι ---------- */
/* m-log-short: κάτω από 5 λεπτά σε δευτερόλεπτα / λεπτά, αντί για «0,0 h» */
var SHORT=5/60;
function durTxt(d){ if(d==null) return ''; if(d>=SHORT) return B.num(d,1)+' h'; var s=Math.max(0,Math.floor(d*3600+1e-6)), m=Math.floor(s/60); return s<60?s+T(' δευτ.',' sec'):m+(m===1?T(' λεπτό',' min'):T(' λεπτά',' min')); }
function dur(t){ return t.startMs&&t.endMs?(t.endMs-t.startMs-(t.pauseMs||0))/3600000:null; }
/* 1.4.0: παλιά έξοδος (χωρίς καταγραφή GPS): ίδια στοιχεία με την κλασική, για εξόδους που έγιναν χωρίς την εφαρμογή */
function pastTrip(){ var sh, td=new Date(), today=td.getFullYear()+'-'+B.pad(td.getMonth()+1)+'-'+B.pad(td.getDate()), prof=B.prof?B.prof():'boat';
  var dt=h('input',{type:'date',value:today,max:today,'aria-label':T('Ημερομηνία','Date')});
  var sp=h('input',{type:'text',maxlength:'60',list:'ptSpots',placeholder:T('Επίλεξε ή γράψε','Pick or type')});
  var spl=h('datalist',{id:'ptSpots'}); S().raw('spots').concat(S().raw('trips')).forEach(function(x){ var n=(x.name||x.spot||'').trim(); if(n&&!spl.querySelector('option[value="'+n.replace(/"/g,'')+'"]')) spl.append(h('option',{value:n})); });
  var tc=h('input',{type:'text',maxlength:'40',list:'ptTech',placeholder:T('π.χ. Βυθού, Συρτή, Δίχτυ, Παραγάδι','e.g. Bottom, Trolling, Net, Longline')});
  var tcl=h('datalist',{id:'ptTech'}); var seenT={}; [T('Δίχτυ','Net'),T('Παραγάδι','Longline'),T('Κλουβί','Pot')].forEach(function(v){ seenT[v]=1; tcl.append(h('option',{value:v})); }); /* 1.10.2 */ S().raw('trips').concat(S().bites()).forEach(function(x){ var v=(x.tech||'').trim(); if(v&&!seenT[v]){ seenT[v]=1; tcl.append(h('option',{value:v})); } });
  var t0=h('input',{type:'time','aria-label':T('Ώρα έναρξης','Start time')}), t1=h('input',{type:'time','aria-label':T('Ώρα τέλους','End time')});
  var sps=h('input',{type:'text',maxlength:'80',placeholder:T('π.χ. σαργός, λιθρίνι','e.g. white bream, pandora')});
  var cn=h('input',{type:'number',min:'0',step:'1',inputmode:'numeric',value:'0'}), kg=h('input',{type:'number',min:'0',step:'0.1',inputmode:'decimal',value:'0'});
  var nt=h('textarea',{maxlength:'500',rows:'3',placeholder:T('Δόλωμα, άνεμος, τι δούλεψε','Bait, wind, what worked')}), msg=h('p',{class:'err',role:'alert'});
  var pseg=B.seg([['boat',T('Βάρκα','Boat')],['shore',T('Στεριά','Shore')],['spear',T('Τουφέκι','Spear')],['lake',T('Λίμνη','Lake')]],prof,function(v){ prof=v; },T('Τύπος','Type'));
  function f(l,el){ return h('label',{class:'fld'},h('span',{text:l}),el); }
  function save(){ msg.textContent=''; var d=dt.value; if(!/^\d{4}-\d\d-\d\d$/.test(d)){ msg.textContent=T('Διάλεξε ημερομηνία.','Pick a date.'); return; } if(d>today){ msg.textContent=T('Η ημερομηνία είναι στο μέλλον.','The date is in the future.'); return; }
    var rec={date:d,spot:sp.value.trim(),prof:prof,tech:tc.value.trim(),species:sps.value.trim(),count:Math.max(0,Math.round(+cn.value||0)),kg:Math.max(0,+kg.value||0),notes:nt.value.trim(),manual:true};
    if(t0.value&&t1.value){ var a=new Date(d+'T'+t0.value).getTime(), b=new Date(d+'T'+t1.value).getTime(); if(b<=a) b+=86400000; rec.startMs=a; rec.endMs=b; rec.tz=-new Date(a).getTimezoneOffset(); /* tz-history (§25) */ }
    /* 1.14.23: αν το σημείο είναι αποθηκευμένο, κρατάμε και τη θέση του (για τα στοιχεία «πότε τσιμπάνε») */ var pl=(ls.get('alkyon-places',[])||[]).filter(function(x){ return x&&x.name&&x.name===rec.spot&&isFinite(+x.lat); })[0]; if(pl){ rec.lat=+pl.lat; rec.lon=+pl.lon; }
    var nid=S().save('trips',rec), ntr=nid&&S().get('trips',nid); if(!nid) return; /* δεν γράφτηκε: το store το λέει, η φόρμα μένει */ sh.close(); B.toast(T('Η έξοδος αποθηκεύτηκε.','Trip saved.')); if(ntr) setTimeout(function(){ tripDetail(ntr); },250); /* m-past-fish: από εδώ μπαίνουν τα ψάρια */ }
  sh=B.sheet({title:T('Παλιά έξοδος','Past trip'),body:h('div',{class:'bform pasttrip'},
    h('p',{class:'sub',text:T('Για έξοδο που έκανες χωρίς να την καταγράψεις στην εφαρμογή. Μόλις αποθηκευτεί, προσθέτεις τα ψάρια της ένα ένα, χωρίς να ξαναβάλεις ημερομηνία.','For a trip you made without logging it in the app. Once saved, you add its catches one by one without entering the date again.')}),
    pseg,f(T('Ημερομηνία','Date'),dt),f(T('Σημείο','Spot'),sp),spl,h('div',{class:'inrow'},f(T('Από','From'),t0),f(T('Έως','To'),t1)),f(T('Τεχνική','Technique'),tc),tcl,f(T('Είδη','Species'),sps),
    h('div',{class:'inrow'},f(T('Ψάρια (τεμάχια)','Fish (count)'),cn),f(T('Βάρος (kg)','Weight (kg)'),kg)),f(T('Σημειώσεις','Notes'),nt),msg,
    h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση εξόδου','Save trip'),onclick:save}))}); }
B.pastTrip=pastTrip;
/* 1.14.23: «Ψάρεψα, τίποτα»: γρήγορη καταγραφή χωρίς ψάρι (οι ώρες χωρίς τσίμπημα είναι τα πιο πολύτιμα στοιχεία) */
function nothingTrip(pre){ pre=pre&&typeof pre==='object'?pre:null; var sh, now=new Date(), prof=B.prof?B.prof():'boat', todayStr=function(){ return now.getFullYear()+'-'+B.pad(now.getMonth()+1)+'-'+B.pad(now.getDate()); }, p=B.lastPos&&B.lastPos(), pls=(ls.get('alkyon-places',[])||[]).filter(function(x){ return x&&isFinite(+x.lat)&&isFinite(+x.lon); });
  var dt=h('input',{type:'date',value:todayStr(),max:todayStr()}), t1=h('input',{type:'time',value:B.pad(now.getHours())+':'+B.pad(now.getMinutes())}), t0=h('input',{type:'time',value:B.pad((now.getHours()+22)%24)+':'+B.pad(now.getMinutes())});
  var wh=h('select',{class:'select'}); if(p) wh.append(h('option',{value:'gps',text:T('Εδώ (GPS)','Here (GPS)')})); pls.forEach(function(x,i){ wh.append(h('option',{value:String(i),text:x.name||T('Σημείο','Spot')})); });
  /* 1.14.25: από την ερώτηση «Ψάρεψες σήμερα;»: μέρα, ώρες και θέση έτοιμες */
  if(pre){ if(pre.date){ dt.value=pre.date; } if(pre.t0){ var a0=new Date(pre.t0); t0.value=B.pad(a0.getHours())+':'+B.pad(a0.getMinutes()); } if(pre.t1){ var a1=new Date(pre.t1); t1.value=B.pad(a1.getHours())+':'+B.pad(a1.getMinutes()); } if(isFinite(+pre.lat)){ p={lat:+pre.lat,lon:+pre.lon}; if(!wh.querySelector('option[value=gps]')) wh.insertBefore(h('option',{value:'gps',text:T('Εκεί που ήσουν','Where you were')}),wh.firstChild); wh.value='gps'; } }
  var msg=h('p',{class:'err',role:'alert'});
  function f(l,el){ return h('label',{class:'fld'},h('span',{text:l}),el); }
  if(!p&&!pls.length){ B.toast(T('Χρειάζεται θέση (GPS) ή αποθηκευμένο σημείο.','Needs a position (GPS) or a saved spot.')); return; }
  function save(){ var d=dt.value; if(!/^\d{4}-\d\d-\d\d$/.test(d)||!t0.value||!t1.value){ msg.textContent=T('Βάλε μέρα και ώρες.','Set the day and times.'); return; }
    var a=new Date(d+'T'+t0.value).getTime(), b=new Date(d+'T'+t1.value).getTime(); if(b<=a) a-=86400000; if(b>Date.now()+60000){ msg.textContent=T('Η ώρα είναι στο μέλλον.','The time is in the future.'); return; }
    var q=wh.value==='gps'?p:pls[+wh.value]; var nm=wh.value==='gps'?'':(q.name||'');
    S().save('trips',{date:d,spot:nm,prof:prof,tech:'',species:'',count:0,kg:0,notes:T('Χωρίς ψάρι','No fish'),manual:true,nothing:true,startMs:a,endMs:b,tz:-new Date(a).getTimezoneOffset(),lat:+q.lat,lon:+q.lon});
    sh.close(); B.toast(T('Καταγράφηκε · ευχαριστούμε, βοηθά την πρόγνωση','Saved · thanks, it helps the forecast')); }
  sh=B.sheet({title:T('Ψάρεψα, τίποτα','Fished, caught nothing'),body:h('div',{class:'bform'},h('p',{class:'sub',text:T('Οι ώρες που δεν τσίμπησε τίποτα δείχνουν πότε δεν αξίζει να βγεις· μετράνε στα στατιστικά σου και (αν συμμετέχεις) στο «Πότε τσιμπάνε».','Hours with no bites show when it is not worth going out; they count in your stats and (if you take part) in «When they bite».')}),
    f(T('Μέρα','Day'),dt),h('div',{class:'inrow'},f(T('Από','From'),t0),f(T('Έως','To'),t1)),f(T('Πού','Where'),wh),msg,h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση','Save'),onclick:save}))}); }
B.nothingTrip=nothingTrip;
function pastBtn(){ return h('button',{class:'btn',type:'button',text:'+ '+T('Παλιά έξοδος','Past trip'),onclick:pastTrip}); }
/* 1.9.2: μικρός χάρτης εξόδου (διαδρομή + ψάρια), χωρίς πλακίδια: δουλεύει και χωρίς σήμα */
function tripBites(t){ return B.tripFish.fish(t); } /* m-log-short: κοινός κανόνας ψάρι → έξοδος (common.js) */
/* lost-show (2/12/2026): ψάρια + χαμένα της εξόδου (χωρίς λαγοκέφαλους), για χάρτη και χρονολόγιο. Τα «Ψάρια» μετρούν μόνο τα ψάρια. */
function tripAll(t){ return S().bites().concat(S().misses()).filter(function(b){ return !b.deleted&&B.tripFish.has(t,b); }).sort(function(a,b){ return (a.tq==='none')-(b.tq==='none')||ms(a)-ms(b); }); }
function miniMap(t,bs,W,H){ var tr=(t.track||[]).filter(function(p){ return p&&isFinite(p[0])&&isFinite(p[1]); }), pts=tr.slice();
  bs.forEach(function(b){ if(isFinite(+b.lat)&&isFinite(+b.lon)&&b.lat) pts.push([+b.lat,+b.lon]); });
  var cv=h('canvas',{class:'tmap','aria-hidden':'true'}), dpr=Math.min(2,window.devicePixelRatio||1); cv.width=W*dpr; cv.height=H*dpr; cv.style.width=W+'px'; cv.style.height=H+'px';
  var g=cv.getContext('2d'); if(!g) return cv; g.scale(dpr,dpr);
  var dth=document.documentElement.getAttribute('data-theme'), dark=document.documentElement.classList.contains('night')||dth==='dark'||matchMedia('(prefers-color-scheme: dark)').matches&&dth!=='light'&&dth!=='sun';
  var bg=g.createLinearGradient(0,0,W,H); bg.addColorStop(0,dark?'#0c3346':'#1d6a88'); bg.addColorStop(1,dark?'#06202d':'#0b3a52'); g.fillStyle=bg; g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(255,255,255,.07)'; g.lineWidth=1; for(var k=1;k<5;k++){ g.beginPath(); g.moveTo(0,H*k/5+Math.sin(k)*6); g.bezierCurveTo(W*.3,H*k/5-8,W*.6,H*k/5+8,W,H*k/5-4); g.stroke(); }
  if(!pts.length){ g.fillStyle='rgba(255,255,255,.55)'; g.font='600 11px '+getComputedStyle(document.body).fontFamily; g.textAlign='center'; g.fillText(T('χωρίς','no'),W/2,H/2-3); g.fillText(T('διαδρομή','route'),W/2,H/2+11); return cv; }
  var la=pts.map(function(p){ return p[0]; }), lo=pts.map(function(p){ return p[1]; }), a0=Math.min.apply(null,la), a1=Math.max.apply(null,la), o0=Math.min.apply(null,lo), o1=Math.max.apply(null,lo);
  var mn=0.012, mc=(a0+a1)/2, oc=(o0+o1)/2, sa=a1-a0, so=o1-o0, widen=function(m){ a0=mc-Math.max(sa,m)/2; a1=mc+Math.max(sa,m)/2; o0=oc-Math.max(so,m*1.1)/2; o1=oc+Math.max(so,m*1.1)/2; };
  widen(mn);
  /* 1.14.48: χωρίς διαδρομή η μικρογραφία έδειχνε μια τελεία σε άδεια θάλασσα· ανοίγει το πλάνο μέχρι να φανεί η κοντινότερη ακτή (έως ~25 km) */
  if(tr.length<2&&window.AlkyonExposure&&window.AlkyonExposure.isLand){ var XE=window.AlkyonExposure, tries=[0.012,0.03,0.06,0.12,0.22], hit=false;
    for(var ti=0;ti<tries.length&&!hit;ti++){ widen(tries[ti]); var cnt=0; for(var gy=0;gy<9;gy++) for(var gx=0;gx<9;gx++){ try{ if(XE.isLand(a0+(a1-a0)*(gy+.5)/9,o0+(o1-o0)*(gx+.5)/9)===1) cnt++; }catch(e){} } if(cnt>=3) hit=true; }
    if(!hit) widen(mn); }
  var kx=Math.cos((a0+a1)/2*Math.PI/180), sw=Math.max((o1-o0)*kx,1e-3), shh=Math.max(a1-a0,1e-3), pad=12, sc=Math.min((W-2*pad)/sw,(H-2*pad)/shh);
  var X=function(p){ return W/2+((p[1]-(o0+o1)/2)*kx)*sc; }, Y=function(p){ return H/2-(p[0]-(a0+a1)/2)*sc; };
  /* 1.9.3: η στεριά από την ακτογραμμή που έχει ήδη η εφαρμογή (OSM, ~250 m) */
  var XL=window.AlkyonExposure; if(XL&&XL.isLand){ var st=3, cx=(o0+o1)/2, cy=(a0+a1)/2, lw=Math.ceil(W/st), lh=Math.ceil(H/st), lc=document.createElement('canvas'); lc.width=lw; lc.height=lh; var lg=lc.getContext('2d'), any=false;
    if(lg){ var im=lg.createImageData(lw,lh), col=dark?[59,52,38]:[216,201,163];
      for(var yy=0;yy<lh;yy++) for(var xx=0;xx<lw;xx++){ var la2=cy-((yy+.5)*st-H/2)/sc, lo2=cx+((xx+.5)*st-W/2)/sc/kx, v=-1; try{ v=XL.isLand(la2,lo2); }catch(e){} if(v===1){ var o=(yy*lw+xx)*4; im.data[o]=col[0]; im.data[o+1]=col[1]; im.data[o+2]=col[2]; im.data[o+3]=255; any=true; } }
      /* μικρή εικόνα, μεγεθυμένη με εξομάλυνση: η ακτή βγαίνει στρογγυλή, όχι σκαλοπάτια */
      /* 1.9.7: ομαλή ακτή: μεγέθυνση με θόλωμα και μετά «κατώφλι» στη διαφάνεια → στρογγυλές καμπύλες αντί για σκαλοπάτια */
      if(any){ lg.putImageData(im,0,0); var oc=document.createElement('canvas'), Wp=Math.round(W*dpr), Hp=Math.round(H*dpr); oc.width=Wp; oc.height=Hp; var og=oc.getContext('2d'), cp=0.0025*sc*dpr;
        if(og){ og.imageSmoothingEnabled=true; og.imageSmoothingQuality='high'; if('filter' in og) og.filter='blur('+Math.max(1.5,Math.min(14,cp*0.55)).toFixed(1)+'px)'; og.drawImage(lc,0,0,lw*st*dpr,lh*st*dpr); og.filter='none';
          try{ var od=og.getImageData(0,0,Wp,Hp), dd=od.data; for(var q=3;q<dd.length;q+=4){ var al=dd[q]; dd[q]=al>150?255:al>110?Math.round((al-110)*6.4):0; if(dd[q]){ dd[q-3]=col[0]; dd[q-2]=col[1]; dd[q-1]=col[2]; } } og.putImageData(od,0,0); }catch(e){}
          g.save(); g.setTransform(1,0,0,1,0,0); g.drawImage(oc,0,0); g.restore(); } } } }
  if(tr.length>1){ g.lineJoin='round'; g.lineCap='round'; g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=4.5; g.beginPath(); tr.forEach(function(p,i){ i?g.lineTo(X(p),Y(p)):g.moveTo(X(p),Y(p)); }); g.stroke();
    g.strokeStyle='#FFD166'; g.lineWidth=2.4; g.beginPath(); tr.forEach(function(p,i){ i?g.lineTo(X(p),Y(p)):g.moveTo(X(p),Y(p)); }); g.stroke();
    g.fillStyle='#fff'; g.beginPath(); g.arc(X(tr[0]),Y(tr[0]),3.2,0,7); g.fill(); }
  bs.forEach(function(b){ if(!(isFinite(+b.lat)&&b.lat)) return; var p=[+b.lat,+b.lon]; g.fillStyle=b.miss?'#F06A55':b.pest?'#8C7BD9':'#3DBE85'; g.strokeStyle='#fff'; g.lineWidth=1.6; g.beginPath(); g.arc(X(p),Y(p),4.6,0,7); g.fill(); g.stroke(); });
  return cv; }
/* m-log-short: όχι όσες έχουν ΚΑΠΟΙΑ εγγραφή ή αποθηκευμένο πλήθος (ψάρια ρολογιού που δεν ήρθαν), ούτε όσες έχασαν τώρα το τελευταίο τους ψάρι */
function isShort(t){ var d=dur(t); return d!=null&&d<SHORT&&!(+t.count)&&!(t.track&&t.track.length>1)&&!B.tripFish.of(t).length&&!B.tripFish.kept(t); }
/* m-log-short: «Σύντομες έξοδοι (N)» πάνω, κάτω από την κεφαλίδα· ανοίγει επιτόπου. 1.14.42: η λίστα μένει ανοιχτή μετά από κάθε διαγραφή·
   «Διαγραφή όλων» στο τέλος της, με επιβεβαίωση και αναίρεση */
function shortList(page,shorts){ var N=shorts.length, one=N===1, sl=h('div',{class:'list',hidden:!shortsOpen});
  shorts.forEach(function(t){ var r=h('button',{class:'li triprow',type:'button',onclick:function(){ tripDetail(t); }},h('span',{class:'tx'},h('b',{text:DN(t.spot)||B.PROF[t.prof||'boat']||''}),h('small',{text:when(t)+' '+(B.tzh?B.tzh.hm(t.startMs,B.tzh.tripTz(t)):new Date(t.startMs).toTimeString().slice(0,5))+' · '+durTxt(dur(t))})),B.icon('chev')); sl.append(B.swipeDel(r,function(){ S().delUndo('trips',t,T('Η έξοδος διαγράφηκε.','Trip deleted.')); })); });
  function delAll(){ var all=shorts.map(function(t){ return S().get('trips',t.id); }).filter(function(t){ return t&&isShort(t); }); /* ξανά έλεγχος: ίσως ήρθε στο μεταξύ ψάρι ή διαδρομή */ if(!all.length){ B.toast(T('Δεν έμεινε σύντομη έξοδος για διαγραφή.','No short trips left to delete.')); return; } var stop=false; all=all.filter(function(t){ if(stop) return false; if(S().remove('trips',t.id)) return true; stop=true; return false; }); /* Μ13.36: λέει μόνο όσες έσβησαν· στην πρώτη αποτυχία σταματά και το store το γράφει */ if(!all.length) return; one=all.length===1; shortsOpen=stop; B.emit('store','alkyon-trips');
    B.toast(all.length+(one?T(' σύντομη έξοδος διαγράφηκε.',' short trip deleted.'):T(' σύντομες έξοδοι διαγράφηκαν.',' short trips deleted.')),8000,{label:T('Αναίρεση','Undo'),fn:function(){ all.forEach(function(t){ var r=Object.assign({},t); delete r.deleted; S().save('trips',r); }); shortsOpen=true; B.emit('store','alkyon-trips'); B.toast(T('Επαναφέρθηκαν.','Restored.')); }}); }
  sl.append(h('button',{class:'linkbtn danger shortall',type:'button',text:T('Διαγραφή όλων (','Delete all (')+N+')',onclick:function(){
    /* όπως το B.ask, με την εξήγηση πάντα μικρή από κάτω (το B.ask τη βάζει στον τίτλο όταν το κείμενο είναι ως 64 χαρακτήρες) */
    var q=B.sheet({title:one?T('Να διαγραφεί 1 σύντομη έξοδος;','Delete 1 short trip?'):T('Να διαγραφούν '+N+' σύντομες έξοδοι;','Delete '+N+' short trips?'),body:h('div',{class:'shortask'},
      h('p',{class:'sub asksub',text:one?T('Δεν έχει ψάρια ούτε διαδρομή.','It has no fish and no route.'):T('Δεν έχουν ψάρια ούτε διαδρομή.','They have no fish and no route.')}),
      h('button',{class:'btn full shortyes',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ q.close(); delAll(); }}),
      h('button',{class:'btn full',type:'button',text:T('Άκυρο','Cancel'),onclick:function(){ q.close(); }}))}); }}));
  var sb=h('button',{class:'btn full shortbtn',type:'button','aria-expanded':String(!!shortsOpen),onclick:function(){ sl.hidden=!sl.hidden; shortsOpen=!sl.hidden; sb.setAttribute('aria-expanded',String(shortsOpen)); }},
    h('span',{class:'shtx'},h('b',{text:(one?T('Σύντομη έξοδος (','Short trip ('):T('Σύντομες έξοδοι (','Short trips ('))+N+')'}),h('small',{text:T('κάτω από 5 λεπτά, χωρίς ψάρια','under 5 min, no fish')})),B.icon('chev'));
  page.append(sb,sl); }
function trips(page){
  /* ψαροντούφεκο: καταδύσεις από ρολόι (FIT/UDDF), ίδια λειτουργία με την κλασική (divelog.js) */
  if(window.AlkyonDiveLog&&B.prof()==='spear'){ page.append(h('div',{id:'l-trips',class:'dives'},h('div',{id:'tripList'}))); setTimeout(function(){ try{ AlkyonDiveLog.render(); }catch(e){} },0); }
  /* 1.9.42: «+» και εδώ: έξοδος τώρα ή παλιά έξοδος */
  page.append(h('div',{class:'addrow'},h('button',{class:'btn sm addbtn',type:'button',onclick:function(){ var sh=B.sheet({title:T('Νέα έξοδος','New trip'),body:h('div',{class:'list'},
      B.tripStart?h('button',{type:'button',class:'li',onclick:function(){ sh.close(); location.hash='#map'; setTimeout(function(){ B.tripStart(); },400); }},h('span',{class:'ic',html:B.iconSvg('plus')}),h('span',{class:'tx'},h('b',{text:T('Ξεκινώ τώρα','Start now')}),h('small',{text:T('Καταγραφή διαδρομής, ψαριών και ώρας','Records route, catches and time')}))):null,
      B.gearPanel?h('button',{type:'button',class:'li',onclick:function(){ sh.close(); setTimeout(B.gearPanel,200); }},h('span',{class:'ic',html:B.iconSvg('fish')}),h('span',{class:'tx'},h('b',{text:T('Δίχτυ, παραγάδι, κλουβί','Net, longline, pot')}),h('small',{text:T('Ρίψη και ανέβασμα με διαδρομή, και τα αλιεύματα','Set and haul with route, and the catch')}))):null, /* 1.10.2 */
      B.gearPast?h('button',{type:'button',class:'li',onclick:function(){ sh.close(); setTimeout(B.gearPast,200); }},h('span',{class:'ic',html:B.iconSvg('log')}),h('span',{class:'tx'},h('b',{text:T('Παλιά ρίψη εργαλείου','Past gear set')}),h('small',{text:T('Δίχτυ ή παραγάδι που έριξες χωρίς την εφαρμογή','A net or longline you set without the app')}))):null,
      h('button',{type:'button',class:'li nothingli',onclick:function(){ sh.close(); setTimeout(nothingTrip,200); }},h('span',{class:'ic',html:B.iconSvg('fish')}),h('span',{class:'tx'},h('b',{text:T('Ψάρεψα, τίποτα','Fished, caught nothing')}),h('small',{text:T('Γρήγορη καταγραφή ωρών χωρίς ψάρι','Quick log of hours with no fish')}))),
      h('button',{type:'button',class:'li',onclick:function(){ sh.close(); setTimeout(pastTrip,200); }},h('span',{class:'ic',html:B.iconSvg('log')}),h('span',{class:'tx'},h('b',{text:T('Παλιά έξοδος','Past trip')}),h('small',{text:T('Για έξοδο που έκανες χωρίς την εφαρμογή','For a trip you made without the app')}))))}); }},h('i',{class:'ik',html:'<svg viewBox="0 0 24 24">'+'<path d="M12 5v14M5 12h14"/>'+'</svg>'}),T('Νέα έξοδος','New trip'))));
  var a=S().raw('trips').filter(function(t){ return inRange(t.date||''); }).sort(function(x,y){ return (y.startMs||Date.parse(y.date))-(x.startMs||Date.parse(x.date)); });
  if(!a.length){ page.append(h('div',{class:'card empty'},h('h3',{text:T('Καμία έξοδος σε αυτό το διάστημα','No trips in this period')}),h('p',{text:T('Οι έξοδοι ξεκινούν από τον χάρτη με «Έναρξη εξόδου».','Trips start from the map with “Start a trip”.')}),seeAll(),h('div',{class:'inrow'},h('a',{class:'btn pri',href:'#trip',text:T('Έναρξη εξόδου','Start a trip')}),pastBtn()))); return; }
  /* 1.10.6: ψάρια από τις εγγραφές της εξόδου όταν το «count» λείπει ή είναι 0, και ώρες με δεκαδικό κάτω από 10 (έδειχνε «0 ώρες, 0 ψάρια») */
  var tot=a.reduce(function(s,t){ var d0=dur(t); if(d0==null&&t.startMs&&!t.endMs&&Date.now()-t.startMs<86400000) d0=(Date.now()-t.startMs-(t.pauseMs||0))/3600000; return s+(d0>0?d0:0); },0), n=B.tripFish.total(a); /* m-log-short: ίδια πηγή με τις κάρτες, κάθε ψάρι μία φορά */
  /* 1.14.46: η σύνοψη στην ίδια γραμμή με το «Νέα έξοδος» */ var tl=totLine(), sumHost=page.querySelector('.addrow'); if(sumHost) sumHost.classList.add('withsum');
  (sumHost||page)[sumHost?'prepend':'append'](h('p',{class:'sum',text:a.length+' '+T(a.length===1?'έξοδος':'έξοδοι',a.length===1?'trip':'trips')+', '+B.num(tot,tot>0&&tot<10?1:0)+T(' ώρες',' hours')+(tl?'':', '+n+' '+(n===1?T('ψάρι','catch'):T('ψάρια','catches')))}));
  if(tl) page.append(tl);
  var l=h('div',{class:'list'});
  /* 1.9.7: έξοδοι κάτω από 5 λεπτά, χωρίς ψάρια και χωρίς διαδρομή (δοκιμές) μαζεύονται σε ένα κουμπί· δεν σβήνεται τίποτα */
  var shorts=a.filter(isShort); if(shorts.length){ a=a.filter(function(t){ return !isShort(t); }); shortList(page,shorts); }
  a.slice(0,200).forEach(function(t){ var d=dur(t), c=B.tripFish.count(t), kw=B.tripFish.kg(t); /* m-log-qa396: κιλά από τις εγγραφές, όχι από το παλιό t.kg */
    /* 1.9.2: κάρτα εξόδου με μικρό χάρτη και τα είδη */
    var bs=tripAll(t), sp={}; bs.forEach(function(b){ if(b.species&&!b.miss) sp[b.species]=(sp[b.species]||0)+bc(b); });
    var chips=Object.keys(sp).sort(function(x,y){ return sp[y]-sp[x]; }).slice(0,3).map(function(k){ return h('span',{class:'tchip',text:DN(k)+(sp[k]>1?' ×'+sp[k]:'')}); });
    var row=h('button',{class:'li triprow tcard',type:'button',onclick:function(){ tripDetail(t); }},miniMap(t,bs,96,104),h('span',{class:'tx'},h('b',null,h('i',{class:'tpi',html:B.profBadge?B.profBadge(t.prof||'boat'):''}),document.createTextNode((t.spot||B.PROF[t.prof||'boat']||'')+(t.priv?' 🔒':''))),h('small',{text:[when(t),durTxt(d),kw.kg?B.tripFish.kgTx(kw,true):'',+t.km?B.num(t.km,1)+' km':''].filter(Boolean).join(' · ')}),chips.length?h('span',{class:'tchips'},chips):null),h('span',{class:'tc'+(c?'':' z')},h('b',{text:String(c)}),h('small',{text:c===1?T('ψάρι','catch'):T('ψάρια','catches')}))); l.append(B.swipeDel(row,function(){ S().delUndo('trips',t,T('Η έξοδος διαγράφηκε. Τα ψάρια της μένουν.','Trip deleted. Its catches stay.')); }));
  });
  page.append(l);
  page.append(h('div',{class:'inrow pastrow'},pastBtn()));
}

/* ---------- σημεία ---------- */
function spots(page){
  var q=h('input',{type:'search',placeholder:T('Αναζήτηση σημείου','Search spots'),'aria-label':T('Αναζήτηση','Search'),value:st.sq||''}), list=h('div');
  q.addEventListener('input',function(){ st.sq=q.value; fill(); });
  /* species-spots §1: «Σημεία ανά είδος» από τα δικά σου ψάρια και τις ετικέτες των σημείων */
  if(B.speciesSpots&&B.speciesPick) page.append(h('button',{type:'button',class:'btn full spspbtn',text:'🐟 '+T('Σημεία ανά είδος','Spots by species'),onclick:function(){ B.speciesPick(function(nm){ if(nm) B.speciesSpots(nm); }); }}));
  /* 1.9.42: «+» νέο σημείο: διαλέγεις στον χάρτη (ή γράφεις συντεταγμένες) και μετά όνομα, τύπο, βάθος */
  var addS=h('button',{class:'iconbtn sm addfish',type:'button','aria-label':T('Νέο σημείο','New spot'),title:T('Νέο σημείο','New spot'),html:B.iconSvg('plus'),onclick:function(){ var me=B.lastPos&&B.lastPos();
    B.mapPick({lat:me?me.lat:undefined,lon:me?me.lon:undefined,z:13,back:'#log',title:T('Πού είναι το σημείο;','Where is the spot?'),saveLabel:T('Συνέχεια','Continue'),onPick:function(la,lo,nm){ setTimeout(function(){ if(B.spotFormAt) B.spotFormAt(la,lo,nm); },450); }}); }});
  /* auto-spot 1.14.127: «Προτεινόμενα σημεία (N)» από τα παλιά ψάρια */
  var asc=B.autoSpot&&B.autoSpot.card(); if(asc) page.append(asc);
  page.append(h('div',{class:'srow'},h('div',{class:'search'},B.icon('search'),q),addS,B.importSheet?h('button',{class:'iconbtn sm vtog',type:'button','aria-label':T('Εισαγωγή από plotter','Import from plotter'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/></svg>',onclick:function(){ B.importSheet(); }}):null),list);
  function near(sp){ return S().raw('bites').filter(function(b){ return !b.miss&&!B.pest(b)&&(b.place===sp.name||(typeof b.lat==='number'&&Math.abs(b.lat-sp.lat)<0.0025&&Math.abs(b.lon-sp.lon)<0.003)); }).reduce(function(s,b){ return s+bc(b); },0); }
  function fill(){ var qq=nrm(st.sq||''), a=S().raw('spots').filter(function(x){ return !x.deleted&&typeof x.lat==='number'&&(!qq||nrm([x.name,x.type,x.notes].join(' ')).indexOf(qq)>=0); });
    if(!a.length){ list.replaceChildren(h('div',{class:'card empty'},h('h3',{text:qq?T('Δεν βρέθηκε σημείο','No spot found'):T('Δεν έχεις αποθηκεύσει σημεία','No saved spots yet')}),h('p',{text:T('Κράτα πατημένο τον χάρτη και διάλεξε «Σημείο εδώ», ή πάτα το αστέρι στον χάρτη για τη θέση σου.','Long-press the map and choose “Spot here”, or tap the star on the map for your position.')}),h('a',{class:'btn pri',href:'#map',text:T('Στον χάρτη','Open the map')}))); return; }
    var me=B.lastPos(), D=function(x){ if(!me) return null; var R=Math.PI/180, dl=(x.lat-me.lat)*R, dn=(x.lon-me.lon)*R, y=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(me.lat*R)*Math.cos(x.lat*R)*Math.sin(dn/2)*Math.sin(dn/2); return 12742*Math.asin(Math.min(1,Math.sqrt(y))); };
    a=a.map(function(x){ return {x:x,d:D(x),n:near(x)}; }).sort(function(p,r){ return p.d!=null&&r.d!=null?p.d-r.d:String(p.x.name).localeCompare(String(r.x.name)); });
    var l=h('div',{class:'list'});
    a.forEach(function(o){ var x=o.x, row=h('button',{class:'li',type:'button',onclick:function(){ if(B.spotSheet) B.spotSheet(x); else B.mapGo(x.lat,x.lon,15); }},h('span',{class:'ic'},B.icon('pin')),h('span',{class:'tx'},h('b',{text:DN(x.name)||T('Σημείο','Spot')}),h('small',{text:[DN(x.type),x.depth!=null&&x.depth!==''?x.depth+' m':'',o.n?o.n+' '+T(o.n===1?'ψάρι':'ψάρια',o.n===1?'catch':'catches'):''].filter(Boolean).join(' · ')||' '})),o.d!=null?h('span',{class:'when',text:o.d<10?B.num(o.d,1)+' km':Math.round(o.d)+' km'}):null,B.icon('chev'));
      l.append(B.swipeDel(row,function(){ S().delUndo('spots',x,T('Διαγράφηκε το σημείο «','Deleted spot “')+(x.name||'')+T('». Τα ψάρια μένουν.','”. Catches stay.')); })); });
    list.replaceChildren(h('p',{class:'sum',text:a.length+' '+T(a.length===1?'σημείο':'σημεία',a.length===1?'spot':'spots')+' · '+T('σύρε αριστερά για διαγραφή','swipe left to delete')}),l); }
  fill();
}
function tripTimes(t,fresh){ /* m-past-fish: fresh = η έξοδος δεν είχε ώρες· οι έτοιμες είναι μόνο αφετηρία, δεν αποθηκεύονται όπως είναι */ /* tz-history (§25): διόρθωση στην ώρα του τόπου της εξόδου */ var tz=B.tzh?B.tzh.tripTz(t,tripBites(t)):null, loc=function(ms){ return B.tzh?B.tzh.local(ms,tz):new Date(ms).toISOString().slice(0,16); }, P=function(v){ return B.tzh?B.tzh.fromLocal(v,tz):Date.parse(v); };
  var a=h('input',{type:'datetime-local',value:loc(t.startMs)}), b=h('input',{type:'datetime-local',value:loc(t.endMs||t.startMs)}), msg=h('p',{class:'err',role:'alert'}), dur=h('p',{class:'sub'}), sh;
  var f=function(l,i){ return h('label',{class:'field'},h('span',{text:l}),i); };
  var upd=function(){ var x=P(a.value), y=P(b.value); dur.textContent=isFinite(x)&&isFinite(y)&&y>x?T('Διάρκεια: ','Duration: ')+B.num((y-x)/3600000,1)+' h':''; };
  a.addEventListener('input',upd); b.addEventListener('input',upd); upd();
  sh=B.sheet({title:T('Διόρθωση ωρών','Correct times'),body:h('div',{class:'bform'},f(T('Έναρξη','Start')+(B.tzh?B.tzh.label(t.startMs,tz):''),a),f(T('Τέλος','End'),b),dur,msg,
    h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση','Save'),onclick:function(){ var x=P(a.value), y=P(b.value);
      if(fresh&&x===t.startMs&&y===t.endMs){ msg.textContent=T('Βάλε τις δικές σου ώρες.','Enter your own times.'); return; }
      if(!isFinite(x)||!isFinite(y)||y<=x){ msg.textContent=T('Το τέλος πρέπει να είναι μετά την έναρξη.','The end must be after the start.'); return; }
      if(y-x>36*3600000){ msg.textContent=T('Μια έξοδος δεν μπορεί να είναι πάνω από 36 ώρες.','A trip cannot be longer than 36 hours.'); return; }
      if(y>Date.now()+60000){ msg.textContent=T('Το τέλος δεν μπορεί να είναι στο μέλλον.','The end cannot be in the future.'); return; }
      var nt=Object.assign({},t,{startMs:x,endMs:y,date:a.value.slice(0,10)}); if(tz!=null&&typeof nt.tz!=='number') nt.tz=tz; S().save('trips',nt); sh.close(true); B.toast(T('Οι ώρες διορθώθηκαν.','Times corrected.')); tripDetail(S().get('trips',t.id)||nt); }}))}); }
function tripDetail(t){
  /* tz-history (§25): ώρες της εξόδου στην ώρα του τόπου (ετικέτα μόνο όταν διαφέρει από τη ζώνη του κινητού) */
  var TZ=B.tzh?B.tzh.tripTz(t,tripBites(t)):null, HM=function(ms){ return B.tzh?B.tzh.hm(ms,TZ):new Date(ms).toTimeString().slice(0,5); };
  var body=h('div',{class:'det'}), d=dur(t);
  var bs=tripAll(t), bf=bs.filter(function(b){ return !b.miss; });
  var W=B.tripFish.kg(t); /* m-log-qa396: ίδια κιλά με τη λίστα και τη σύνοψη */
  var rows=[[T('Πότε','When'),when(t,true)+(t.startMs?(B.tzh?' '+HM(t.startMs):'')+' – '+HM(t.endMs)+(B.tzh?B.tzh.label(t.startMs,TZ):''):'')],[T('Διάρκεια','Duration'),d!=null?durTxt(d):'–'],[T('Ψάρια','Catches'),String(B.tripFish.count(t))],[T('Κιλά','Kilos'),(B.tripFish.kgTx(W)||'–')+(W.rel?' · '+T('άφησες ','released ')+B.tripFish.kgNum(W.rel):'')],[T('Τύπος','Type'),B.PROF[t.prof||'boat']||'']];
  /* 1.8.8: τεχνική της εξόδου (από την έξοδο ή από τα ψάρια της, π.χ. «Συρτή βυθού») */
  var tks=[]; [t.tech].concat(bf.map(function(b){ return b.tech||(b.troll?(b.troll.m==='bottom'?T('Συρτή βυθού','Deep / bottom trolling'):T('Συρτή αφρού','Surface trolling')):''); })).forEach(function(v){ v=(v||'').trim(); try{ if(v&&window.techCanon) v=window.techCanon(v); }catch(x){} v=DN(v)||v; if(v&&tks.indexOf(v)<0) tks.push(v); }); if(tks.length) rows.splice(5,0,[T('Τεχνική','Technique'),tks.join(', ')]); /* nc263: ίδια τεχνική μία φορά, στη γλώσσα της εφαρμογής */
  if(+t.km) rows.push([T('Απόσταση','Distance'),window.AlkyonUnits?AlkyonUnits.dist(+t.km):B.num(t.km,1)+' km']);
  var cst=B.cards?B.cards.costOf(t):0, nf=B.tripFish.count(t), pk=B.tripFish.perKg(cst,W); if(cst) rows.push([T('Κόστος','Cost'),'€'+B.num(cst,cst%1?2:0)+(nf?' · €'+B.num(cst/nf,2)+T(' ανά ψάρι',' per fish'):'')+(pk?' · '+(pk.max?T('έως ','up to '):'')+'€'+B.num(pk.v,2)+'/kg':'')]);
  if((t.track&&t.track.length>1)||bs.some(function(b){ return b.lat; })){ var mw=Math.min(520,(window.innerWidth||390)-32); body.append(h('div',{class:'tstory'},miniMap(t,bs,mw,Math.round(mw*0.56)),h('div',{class:'tslg'},h('span',null,h('i',{style:{background:'#FFD166'}}),T('διαδρομή','route')),h('span',null,h('i',{style:{background:'#3DBE85'}}),T('ψάρι','fish')),h('span',null,h('i',{style:{background:'#F06A55'}}),T('χαμένο','lost')),h('span',null,h('i',{style:{background:'#8C7BD9'}}),T('λαγοκέφαλος','pufferfish'))))); }
  /* 1.9.50: βαθμός της πρόγνωσης στις ώρες της εξόδου (κρατήθηκε στην αρχή της) */
  if(Array.isArray(t.scoreH)&&t.scoreH.length){ var sv=t.scoreH.map(function(r){ return r[1]; }); rows.push([T('Βαθμός πρόγνωσης','Forecast score'),T('μέσος ','avg ')+Math.round(sv.reduce(function(a,b){ return a+b; },0)/sv.length)+' · '+T('καλύτερος ','best ')+Math.max.apply(null,sv)]); }
  /* effort-zero (1.14.153): δραστηριότητα της εξόδου· έξοδος χωρίς ψάρι = αληθινό μηδέν μόνο με «Δεν έπιασα τίποτα» */
  var EF=B.effort?B.effort.info(t,S().raw('bites')):null;
  if(EF&&EF.h!=null&&(EF.excl||d>=SHORT)){ /* m-log-short: «323 τσιμπήματα/ώρα» σε έξοδο δευτερολέπτων δεν λέει τίποτα */ rows.push([T('Δραστηριότητα','Activity'),EF.excl?(EF.why==='unlogged'?T('δεν μετρά στις ώρες ψαρέματος (έπιασες, δεν τα έγραψες)','not counted in fishing hours (caught, not logged)'):EF.why==='typed'?T('δεν μετρά στα ψάρια ανά ώρα (έχει ψάρια χωρίς καταγραφή)','not counted in catches per hour (has fish not logged one by one)'):T('δεν μετρά στα ψάρια ανά ώρα (έξοδος με εργαλεία)','not counted in catches per hour (gear trip)')):(B.num(EF.bites/EF.h,1)+T(' τσιμπήματα/ώρα',' bites/h')+' ('+EF.fish+T(' ψάρια',' catches')+(EF.lost?' + '+EF.lost+T(' «Χάθηκε»',' “Lost”'):'')+')'+(EF.snag?' · '+EF.snag+T(' χαμένος εξοπλισμός',' lost tackle'):''))]); }
  if(!t.gear&&B.biteForm&&B.pastFish){ if(!t.startMs) body.append(h('div',{class:'card ptno'},h('p',{class:'sub',text:T('Η έξοδος δεν έχει ώρες. Με αυτές βρίσκεται ο καιρός των ψαριών σου.','This trip has no times. They are needed to find the weather of your catches.')}),h('button',{class:'btn full pttime',type:'button',text:T('Βάλε ώρες','Set times'),onclick:function(){ sh.close(true); var a=Date.parse(t.date+'T07:00'); tripTimes(Object.assign({},t,{startMs:a,endMs:a+4*3600000}),true); }})));
    body.append(h('button',{class:'btn pri full ptadd',type:'button',text:'+ '+T('Πρόσθεσε ψάρι','Add a catch'),onclick:function(){ sh.close(true); B.biteForm(null,{past:{id:t.sid||t.id}}); }})); } /* m-past-fish */
  body.append(h('div',{class:'card'},h('div',{class:'rows one'},rows.map(function(r){ return h('div',{class:'row'},h('span',{text:r[0]}),h('b',{text:r[1]})); }))));
  if(EF&&EF.zero&&!EF.ans&&EF.h!=null&&B.tripZero&&!t.gear) body.append(h('div',{class:'card zeroc'},h('h2',{text:T('Έπιασες κάτι σε αυτή την έξοδο;','Did you catch anything on this trip?')}),
    h('p',{class:'sub',text:T('Η έξοδος δεν έχει ψάρι. Αν όντως δεν έπιασες, μετρά ως ώρες χωρίς ψάρι στα στατιστικά (ψάρια ανά ώρα).','This trip has no catch. If you really caught nothing, it counts as hours without fish in the stats (catches per hour).')}),
    h('button',{class:'btn full',type:'button',text:T('Απάντησε','Answer'),onclick:function(){ B.tripZero(t.id,t.sid,null,null,null); }})));
  /* 1.9.50: «Πώς ήταν το ψάρεμα;» (αλλάζει με ένα πάτημα) */
  if(B.RATE&&t.startMs){ var rc=h('div',{class:'chips rng'}); B.RATE.forEach(function(o){ rc.append(h('button',{type:'button',class:'chip','aria-pressed':String(t.rate===o[0]),text:o[1],onclick:function(){ var nx=Object.assign({},t); if(nx.rate===o[0]) delete nx.rate; else nx.rate=o[0]; S().save('trips',nx); t=nx; [].forEach.call(rc.children,function(c,i){ c.setAttribute('aria-pressed',String(t.rate===B.RATE[i][0])); }); }})); });
    body.append(h('div',{class:'fld rate'},h('span',{text:T('Πώς ήταν το ψάρεμα','How was the fishing')}),rc)); }
  /* trip-summary (§16): Τι δούλεψε / Τι δεν δούλεψε / Τι να δοκιμάσεις, με τα ψάρια και τα χαμένα της εξόδου */
  if(B.tripSum&&t.startMs){ var tsb=h('button',{class:'btn full tsumb',type:'button',text:T('Δες τη σύνοψη','See the summary'),onclick:function(){ var tsc=B.tripSum.card(t,{events:bs}); if(tsc) tsb.replaceWith(tsc); }}); body.append(tsb); } /* 3/12: με κουμπί, όχι ανοιχτή */
  if(bs.length){ var l=h('div',{class:'list'}); bs.forEach(function(b){ l.append(h('button',{class:'li fishrow'+(b.miss?' miss':''),type:'button',onclick:function(){ sh.close(true); detail(b); }},thumb(b),h('span',{class:'tx'},h('b',{text:b.miss?T('Χαμένο τσίμπημα','Lost bite')+((b.species||b.lostSp)?': '+DN(b.species||b.lostSp,b.prof):''):(DN(b.species,b.prof)||b.species||T('+ Πρόσθεσε είδος','+ Add species'))+(bc(b)>1?' ×'+bc(b):'')}),h('small',{text:[B.pastFish?B.pastFish.timeTx(b):b.time,sizeTxt(b),(b.tech?DN(window.techCanon?window.techCanon(b.tech):b.tech):'')||(b.troll?(b.troll.m==='bottom'?T('Συρτή βυθού','Bottom trolling'):T('Συρτή αφρού','Surface trolling')):''),b.troll&&b.troll.leads?b.troll.leads+T(' μολύβια',' leads'):'',b.troll&&b.troll.fath?'~'+Math.round(b.troll.fath)+T(' οργ.',' fm'):'',b.troll&&b.troll.kn?B.num(b.troll.kn,1)+' kn':''].filter(Boolean).join(' · ')})))); }); /* 1.9.3: η «ιστορία» της εξόδου σε χρονολόγιο: ξεκίνημα → ψάρια με την ώρα τους → επιστροφή */
    l.classList.add('tline'); [].forEach.call(l.children,function(r){ r.classList.add('tlr'); var b0=bs[[].indexOf.call(l.children,r)]; if(b0) r.classList.add(b0.miss?'tl-miss':b0.pest?'tl-pest':'tl-fish'); });
    if(t.startMs){ l.insertBefore(h('div',{class:'tlx'},h('b',{text:HM(t.startMs)}),h('span',{text:T('Ξεκίνησες','Set out')+(t.spot?' · '+t.spot:'')})),l.firstChild); }
    if(t.endMs){ l.append(h('div',{class:'tlx'},h('b',{text:HM(t.endMs)}),h('span',{text:T('Επιστροφή','Back')+(+t.km?' · '+B.num(t.km,1)+' km':'')}))); }
    body.append(h('h3',{class:'listh',text:T('Ψάρια της εξόδου','Catches on this trip')}),l); }
  else if(t.startMs){ body.append(h('div',{class:'list tline'},h('div',{class:'tlx'},h('b',{text:HM(t.startMs)}),h('span',{text:T('Ξεκίνησες','Set out')+(t.spot?' · '+t.spot:'')})),t.endMs?h('div',{class:'tlx'},h('b',{text:HM(t.endMs)}),h('span',{text:T('Επιστροφή','Back')+(+t.km?' · '+B.num(t.km,1)+' km':'')+' · '+T('χωρίς ψάρια','no catches')})):null)); }
  var pv=h('label',{class:'tg'},h('input',{type:'checkbox',checked:!!t.priv,onchange:function(ev){ var nx=Object.assign({},t); if(ev.target.checked) nx.priv=true; else delete nx.priv; S().save('trips',nx); t=nx; B.toast(nx.priv?T('Η έξοδος είναι κρυφή από τους φίλους.','This trip is hidden from friends.'):T('Οι φίλοι βλέπουν ξανά την έξοδο.','Friends can see this trip again.')); }}),h('span',{text:T('Κρυφή από φίλους','Hidden from friends')}));
  if(B.troll&&B.troll.profileOf&&t.sid&&B.troll.profileOf(t.sid)) body.append(h('button',{class:'btn full',type:'button',text:T('📈 Κατακόρυφο συρτής (βυθός, δόλωμα, ψάρια)','📈 Trolling profile (bottom, lure, catches)'),onclick:function(){ B.troll.showProfile(t.sid); }})); /* 1.8.12 */
  if(B.cards) body.append(h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Κάρτα','Card'),onclick:function(){ B.cards.trip(t); }}),h('button',{class:'btn',type:'button',text:cst?T('Κόστος','Cost'):T('Πρόσθεσε κόστος','Add cost'),onclick:function(){ sh.close(true); B.cards.cost(t,function(nt){ tripDetail(nt); }); }})));
  if(B.lureTripCard){ var ltc=B.lureTripCard(t); if(ltc) body.append(ltc); } /* Φάση 1 τεχνητών */
  if(t.trprof&&t.trprof.length>1&&B.trollProfile) body.append(h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'📈 '+T('Προφίλ βυθού (συρτή)','Seabed profile (trolling)'),onclick:function(){ B.trollProfile(t); }})));
  /* tackle-loss (1.14.150): «Χάθηκαν: …» της εξόδου (χωρίς ψάρι), με διαγραφή (+1 πίσω στην ποσότητα) και «+ Έχασα εξοπλισμό» για όσα δεν δηλώθηκαν */
  if(B.tkLossSheet&&!t.gear&&(Array.isArray(t.tkLoss)&&t.tkLoss.length||t.track||t.lure)){ var lc=h('div',{class:'card tklcard'},h('h2',{text:T('Χαμένος εξοπλισμός','Lost tackle')}));
    (t.tkLoss||[]).forEach(function(e){ var nm=(e.tk||[]).map(function(id){ var x=S().get('tackle',id), mm=e.m&&e.m[id], n=e.n&&+e.n[id]>1?Math.round(+e.n[id]):1, len=x&&(x.type==='line'||x.type==='leader'); return (len?(mm?Math.round(mm)+' m ':''):(n>1?n+' × ':''))+(x?(B.tkLoss&&B.tkLoss.full?B.tkLoss.full(x):x.name):T('(διαγραμμένο)','(deleted)')); }).join(' · '), W={bottom:T('σκάλωσε','snagged'),cut:T('έσπασε','broke'),fish:T('το πήρε ψάρι','taken by a fish'),water:T('έπεσε στο νερό','fell overboard'),other:T('άλλο','other')}; /* m-tk-lossn (δηλωμένη αλλαγή του Εξοπλισμού): πλήθος «3 × …», αιτίες Ε-γ */
      lc.append(h('div',{class:'tklrow'},h('span',null,h('b',{text:T('Χάθηκαν: ','Lost: ')+nm}),h('small',{text:' · '+(e.after?T('μετά την έξοδο','after the trip'):HM(e.t))+(e.why?' · '+W[e.why]:'')})),
        h('button',{class:'iconbtn sm',type:'button','aria-label':T('Διαγραφή απώλειας','Delete loss'),html:B.iconSvg('close'),onclick:function(){ var t2=S().get('trips',t.id), hm=''; if(!t2) return; if(B.tkLoss){ var u=B.tkLoss.undo(e.lid||e,t.id); if(u.err==='sync'){ B.toast(T('Συγχρόνισε και ξαναδοκίμασε.','Sync and try again.'),5000); return; } if(u.err==='fail'){ B.toast(T('Δεν γράφτηκε. Δοκίμασε ξανά.','Not saved. Try again.'),5000); return; } hm=B.tkLoss.held(u); } /* m-tk-lossn: ✕ με lid· παλιά εγγραφή: μόνο αυτή, όχι όσες έχουν την ίδια ώρα (Λ1) */ else { if(B.tkLossAdj) B.tkLossAdj(e.tk||[],1,e.m); S().save('trips',Object.assign({},t2,{tkLoss:(t2.tkLoss||[]).filter(function(z){ return z.t!==e.t; })})); } B.emit('store','alkyon-tackle'); sh.close(true); tripDetail(S().get('trips',t.id)); if(hm) B.toast(hm,9000); }}))); });
    lc.append(h('button',{class:'btn sm',type:'button',text:'+ '+T('Έχασα εξοπλισμό','Lost tackle'),onclick:function(){ sh.close(true); B.tkLossSheet({trip:t.id,onDone:function(){ var t3=S().get('trips',t.id); if(t3) tripDetail(t3); }}); }}));
    body.append(lc); }
  if(t.track&&t.track.length>1) body.append(h('div',{class:'acts'},B.replayTrip?h('button',{class:'btn pri',type:'button',text:'▶ '+T('Επανάληψη εξόδου','Replay trip'),onclick:function(){ sh.close(true); B.replayTrip(t); }}):null,h('button',{class:'btn',type:'button',text:T('Η διαδρομή στον χάρτη','Route on the map'),onclick:function(){ sh.close(true); B.mapGo(t.track[0][0],t.track[0][1],13,t.track); }})));
  /* 1.14.58: διόρθωση ωρών (π.χ. έξοδος που έμεινε ανοιχτή και γράφει 32 ώρες) */
  if(t.startMs) body.append(h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Διόρθωση ωρών','Correct times'),onclick:function(){ sh.close(true); tripTimes(t); }})));
  body.append(pv,h('div',{class:'acts'},h('button',{class:'btn del',type:'button',text:T('Διαγραφή εξόδου','Delete trip'),onclick:function(){ B.ask(T('Να διαγραφεί η έξοδος; Τα ψάρια της μένουν.','Delete this trip? Its catches stay.'),T('Διαγραφή','Delete'),true).then(function(y){ if(y){ if(!S().remove('trips',t.id)) return; /* Μ13.36: το store λέει ότι δεν έγινε */ sh.close(); B.toast(T('Η έξοδος διαγράφηκε.','Trip deleted.')); } }); }})));
  var sh=B.sheet({title:t.spot||T('Έξοδος','Trip'),body:body});
}

/* ---------- στατιστικά ---------- */
/* m-log-stats: ένα ψάρι μπαίνει στο Διάστημα με την ημερομηνία της εξόδου του (effort.js dateOf), για να συμφωνούν Έξοδοι, Ψάρια, Στατιστικά */
function bIn(b){ return inRange(B.effort?B.effort.dateOf(b):(b.date||'')); }
function allB(){ return S().raw('bites').filter(function(b){ return b&&!b.deleted; }); }
function sumNow(){ var ab=allB(); return B.effort.summary(S().raw('trips').filter(function(t){ return inRange(t.date||''); }),ab.filter(bIn),ab); }
function nb(s){ return s.replace(/ /g,'\u00a0'); }
function spear(){ return !!B.prof&&B.prof()==='spear'; }
function nC(n){ return n+(n===1?T(' αλίευμα',' catch'):T(' αλιεύματα',' catches')); }
function nFi(n){ return n+(n===1?T(' ψάρι',' fish'):T(' ψάρια',' fish')); }
function nTr(n){ return n+(n===1?T(' έξοδος',' trip'):T(' έξοδοι',' trips')); }
function rodTx(n){ return n+(spear()?T(' χωρίς εργαλεία',' without gear'):T(' με καλάμι',' by rod')); }
/* ίδια γραμμή σε Έξοδοι και Ψάρια, μόνο όταν τα σύνολα των καρτελών διαφέρουν */
function totLine(){ if(!B.effort) return null; var o=sumNow(); if(!o.gear&&!o.noTrip&&!o.live&&!o.bare) return null;
  function par(a,b){ var q=[]; if(a) q.push(a+T(' χωρίς έξοδο',' without a trip')); if(b) q.push(b+T(' στην έξοδο που τρέχει',' on the current trip')); return q.length?' ('+q.join(', ')+')':''; }
  var p=o.gear?nC(o.all)+': '+[o.rod?nb(rodTx(o.rod)+par(o.noTrip,o.live)):'',nb(o.gear+T(' με εργαλεία',' by gear')+par(o.noTripG,o.liveG))].filter(Boolean).join(', '):nC(o.all)+par(o.noTrip,o.live); if(o.bare) p+=T(', και ',', plus ')+nb(o.bare+T(' χωρίς καταγραφή',' not logged one by one'));
  return h('p',{class:'sum sum2',text:p}); }
function bars(c,items,max,fmt){ items.forEach(function(x){ c.append(h('div',{class:'bar'},h('span',{class:'bl',text:x[0]}),h('span',{class:'bt'},h('i',{style:{width:Math.max(3,Math.round(x[1]/max*100))+'%'}})),h('span',{class:'bv',text:fmt?fmt(x[1],x):String(x[1])}))); }); }
function nums(c,items){ items.forEach(function(x){ c.append(h('div',{class:'nrow'},h('span',{class:'bl',text:x[0]}),h('b',{class:'bv',text:String(x[1])}))); }); }   /* m-log-stats: σκέτα πλήθη, χωρίς μπάρα */
/* 1.9.15: πτυσσόμενη ενότητα στα στατιστικά· το περιεχόμενο φτιάχνεται την πρώτη φορά που ανοίγει */
function sfold(key,title,make){ var o={}; try{ o=JSON.parse(localStorage.getItem('alkyon-v4-stfold')||'{}')||{}; }catch(e){}
  var d=h('details',{class:'sfold','data-k':key},h('summary',{text:title})), built=false;
  function build(){ if(built) return; built=true; var x=make(); if(x) d.append(x); }
  if(o[key]){ d.open=true; build(); }
  d.addEventListener('toggle',function(){ if(d.open) build(); try{ var m=JSON.parse(localStorage.getItem('alkyon-v4-stfold')||'{}')||{}; if(d.open) m[key]=1; else delete m[key]; localStorage.setItem('alkyon-v4-stfold',JSON.stringify(m)); }catch(e){} });
  return d; }
/* 1.9.15: «Πότε πιάνεις»: 24 ώρες σε μία σειρά μικρών στηλών και οι 12 μήνες από κάτω */
/* m-log-stats: το γράφημα μετρά όλα τα αλιεύματα· οι γραμμές ανά δίωρο είναι ψάρια ανά ώρα ψαρέματος (rate.js rateRows), στη ζώνη ώρας της εξόδου.
   Δίωρο ή μήνας ονομάζεται μόνο όταν 2+ περνούν το όριο δείγματος */
function whenCard(page,bs,ts){
  var hr=new Array(24).fill(0), mo=new Array(12).fill(0); bs.forEach(function(b){ var x=parseInt((b.time||'').slice(0,2),10); if(!isNaN(x)&&x>=0&&x<24) hr[x]+=bc(b); if(b.date) mo[+b.date.slice(5,7)-1]+=bc(b); });
  var mh=Math.max.apply(null,hr), mm=Math.max.apply(null,mo), showM=(st.range==='all'||st.range==='year')&&mm; if(!mh&&!showM) return;
  var c=h('section',{class:'card whenc'},h('h2',{text:T('Πότε πιάνεις','When you catch')}));
  function cols(vals,max,labs,cls,pk,full){ return h('div',{class:'wcols '+cls},vals.map(function(v,i){ return h('div',{class:'wc'+((pk?pk(i):v===max)&&v?' pk':''),title:(full||labs)[i]+': '+v},h('i',{style:{height:(v?Math.max(6,Math.round(v/max*100)):0)+'%'}}),h('span',{text:labs[i]})); })); }
  var E=B.effort, raw=allB(), TZs={}, tzOf=function(t){ if(!(t.id in TZs)) TZs[t.id]=B.tzh?B.tzh.tripTz(t,E.own(t,raw)):null; return TZs[t.id]; };
  var P2=function(k){ return B.pad(k)+'–'+B.pad((+k+2)%24); }, byH=B.rateRows?E.by(ts,raw,function(m,t){ return Math.floor((B.tzh?B.tzh.hour(m,tzOf(t)):new Date(m).getHours())/2)*2; }):null, rH=byH?Object.keys(byH.m).map(function(k){ return Object.assign({lab:P2(k),k0:+k},byH.m[k]); }).sort(function(a,b){ return b.fish-a.fish||a.k0-b.k0; }):[], ldH=B.rateLead&&B.rateLead(rH), bi=ldH?ldH[0].k0:-9;
  function hint(L){ return L?T('Ένδειξη: ','Hint: ')+L[0].lab+' · '+B.num(L[0].fish/L[0].h,2)+T(' την ώρα',' per hour'):''; }
  if(mh){
    var HL=hr.map(function(v,i){ return i%6===0?B.pad(i):''; });
    c.append(h('div',{class:'wh'},h('b',{text:T('Ώρα','Hour')}),h('span',{text:hint(ldH)})),cols(hr,mh,HL,'w24',function(i){ return i===bi||i===bi+1; })); }
  if(showM){ var M=(EN?'JFMAMJJASOND':'ΙΦΜΑΜΙΙΑΣΟΝΔ').split('') /* m-log-stats: τα τρίγραμμα κολλούσαν στα 360 px */, MF=EN?['January','February','March','April','May','June','July','August','September','October','November','December']:['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
    var byM=E.by(ts,raw,function(m,t){ var z=tzOf(t); return z==null?new Date(m).getMonth():new Date(m+z*60000).getUTCMonth(); }), ldM=B.rateLead&&B.rateLead(Object.keys(byM.m).map(function(k){ return Object.assign({lab:MF[k],k0:+k},byM.m[k]); }));
    c.append(h('div',{class:'wh'},h('b',{text:T('Μήνας','Month')}),h('span',{text:hint(ldM)})),cols(mo,mm,M,'w12',function(i){ return !!ldM&&i===ldM[0].k0; },MF)); }
  if(byH&&byH.fish){ c.append(h('div',{class:'wh'},h('b',{text:T('Δίωρα με τα περισσότερα ψάρια','Two-hour slots with most fish')})));
    B.rateRows(c,rH,{max:3,more:T('Όλα τα δίωρα','All two-hour slots'),out:byH.out,ceph:B.hasCeph(ts,raw)});
    c.append(h('p',{class:'foot',text:T('Το γράφημα μετρά όλα τα αλιεύματα με καλάμι· τα δίωρα μόνο ψάρια από εξόδους με ώρες.','The chart counts every rod catch; the two-hour rows only fish from trips with hours.')})); }
  page.append(c); }
/* οι φράσεις κάτω από τα πλακίδια, και «Πώς υπολογίζεται»: η λίστα αθροίζει ακριβώς τα αλιεύματα με καλάμι */
function sumText(O){ var box=h('div',{class:'sumtx'}), CE=T('καλαμάρια, θράψαλα, σουπιές, χταπόδια','squid, cuttlefish, octopus');
  if(O.h) box.append(h('p',{text:T('Ο ρυθμός: ','Rate: ')+nFi(O.rFish)+T(' σε ',' in ')+B.num(O.h,1)+T(' ώρες',' hours')+(O.ceph?T(', χωρίς ',', without ')+CE+T(' (οι ώρες τους μετρούν).',' (their hours count).'):'.')}));
  if(O.rTrips) box.append(h('p',{text:T('Αλίευμα σε ','A catch on ')+O.rHit+T(' από ',' of ')+O.rTrips+(O.rTrips===1?T(' έξοδο.',' trip.'):T(' εξόδους.',' trips.'))}));
  var kp=[]; if(O.rel) kp.push(T('Κράτησες ','Kept ')+O.kept+(O.kg?' ('+B.num(O.kg,1)+' kg)':''),T('άφησες ','released ')+O.rel+(O.relKg?' ('+B.num(O.relKg,1)+' kg)':'')); if(O.lost&&O.h) kp.push(O.lost+(O.lost===1?T(' χαμένο τσίμπημα',' lost bite'):T(' χαμένα τσιμπήματα',' lost bites'))); if(kp.length) box.append(h('p',{text:kp.map(nb).join(' · ')}));
  if(!O.h&&!O.rod) return box;
  var d=h('details',{class:'howc'},h('summary',{text:T('Πώς υπολογίζεται','How it is counted')})), ul=h('ul'), W=O.why, li=function(n,t){ if(n) ul.append(h('li',null,h('b',{text:String(n)}),h('span',{text:t}))); };
  if(O.h&&O.rod){ d.append(h('p',{text:T('Από τα ','Of the ')+O.rod+(spear()?T(' αλιεύματα:',' catches:'):T(' με καλάμι:',' by rod:'))}));
    li(W.rate,T('μετρούν στον ρυθμό','count in the rate')); li(W.ceph,CE+(O.cephKg?' · '+B.num(O.cephKg,1)+' kg':'')); li(W.live,T('στην έξοδο που τρέχει','on the current trip')); li(W.none,T('χωρίς έξοδο','without a trip')); li(W.noh,T('σε έξοδο χωρίς ώρες','on a trip without hours')); li(W.unlogged,T('σε έξοδο «δεν τα έγραψα»','on a “not logged” trip')); li(W.typed,T('σε έξοδο με περισσότερα ψάρια από όσα έγραψες ένα ένα','on a trip with more fish than you logged one by one')); li(W.gear,T('σε έξοδο με εργαλεία','on a gear trip')); li(W.out,T('σε έξοδο έξω από το Διάστημα','on a trip outside the period')); d.append(ul); }
  if(O.bare) d.append(h('p',{text:nFi(O.bare)+T(' χωρίς καταγραφή (γραμμένα μόνο ως αριθμός στην έξοδο) δεν είναι στα σύνολα.',' not logged one by one (only a number on the trip) are not in the totals.')}));
  var X=O.tx, ex=[]; if(X.gear) ex.push(X.gear+T(' με εργαλεία',' with gear')); if(X.unlogged) ex.push(X.unlogged+T(' «δεν τα έγραψα»',' “not logged”')); if(X.typed) ex.push(X.typed+T(' με ψάρια χωρίς καταγραφή',' with fish not logged')); if(X.noh) ex.push(X.noh+T(' χωρίς ώρες',' without hours'));
  if(O.trips) d.append(h('p',{text:T('Μετρούν ','Counted: ')+O.rTrips+T(' από ',' of ')+(O.trips===1?T('1 έξοδο','1 trip'):O.trips+T(' εξόδους',' trips'))+(ex.length?T('. Έξω: ','. Left out: ')+ex.join(', '):'')+T('. Οι έξοδοι χωρίς ψάρι μετρούν.','. Trips without a catch count.')}));
  if(O.h&&O.rK) d.append(h('p',{text:T('Κιλά ανά ώρα: από όσα κράτησες, ','Kg per hour: from the fish you kept, ')+O.rW+T(' από ',' of ')+O.rK+T(' έχουν κιλά.',' have a weight.')+(O.kphs?'':T(' Δεν φτάνουν για να βγει αριθμός.',' Not enough for a figure.'))}));
  if(O.h) d.append(h('p',{class:'effln',text:T('Τσιμπήματα ανά ώρα: ','Bites per hour: ')+B.num(O.bph,2)+T(' (όλα τα αλιεύματα και τα χαμένα)',' (all catches and lost bites)')+(O.snag?' · '+T('χαμένος εξοπλισμός: ','lost tackle: ')+O.snag:'')}));
  box.append(d); return box; }
function stats(page){
  /* fc-style 1.14.285: η «προσωπική σου πρόγνωση» (πρώην Πρόγνωση › Δικά μου) */
  if(B.fcMineSheet) page.append(h('button',{type:'button',class:'btn full fcminebtn',text:T('📈 Η προσωπική σου πρόγνωση ›','📈 Your personal forecast ›'),onclick:function(){ B.fcMineSheet(); }}));
  var bs=S().bites().filter(function(b){ return !b.gear&&bIn(b); }), ts=S().raw('trips').filter(function(t){ return inRange(t.date||''); });
  if(!bs.length&&!ts.length){ page.append(h('div',{class:'card empty'},h('h3',{text:T('Δεν υπάρχουν ακόμα στοιχεία','No data yet')}),h('p',{text:T('Τα στατιστικά εμφανίζονται μόλις καταγράψεις ψάρια.','Stats appear once you log catches.')}),seeAll())); pestCard(page); if(B.yearsCard) page.append(B.yearsCard()); return; }
  var n=bs.reduce(function(s,b){ return s+bc(b); },0);
  /* 1.9.15: σύνοψη → ρεκόρ → «Πότε πιάνεις» → είδη/σημεία/δολώματα → πτυσσόμενα */
  /* Φάση 2 τεχνητών: «Τι μου δουλεύει» (ανά είδος, τρόπο, μέρα/νύχτα· μόνο προσωπικά) */
  if(B.lureWorks&&B.prof()!=='spear'&&B.lureSug&&B.lureSug.collect().length) page.append(h('button',{type:'button',class:'btn full lworksbtn',text:T('🎣 Τι μου δουλεύει (τεχνητά)','🎣 What works for me (lures)'),onclick:function(){ B.lureWorks(); }}));
  /* m-log-stats (Dinos 25/12 08:45): Σύνοψη από ΕΝΑΝ υπολογισμό (effort.js summary). Ρυθμός = ψάρια των εξόδων που μετρούν / όλες οι ώρες τους (μαζί οι έξοδοι χωρίς ψάρι,
     όχι οι «δεν τα έγραψα»), χωρίς κεφαλόποδα. Κάθε αριθμός που είναι μικρότερος εξηγείται στο «Πώς υπολογίζεται» */
  var O=sumNow(), sp0=spear(), K=[[String(O.rod),sp0?(O.rod===1?T('αλίευμα','catch'):T('αλιεύματα','catches')):T('αλιεύματα με καλάμι','catches by rod')],[B.num(O.kg+O.relKg,1),O.gear&&!sp0?T('κιλά με καλάμι','kg by rod'):T('κιλά','kilos')]];
  if(O.h){ K.push([B.num(O.h,1),T('ώρες ψαρέματος','fishing hours')],[B.num(O.fph,2),T('ψάρια ανά ώρα','catches per hour')]); if(O.kph!=null) K.push([B.num(O.kph,1),O.kphs==='min'?T('κιλά ανά ώρα, τουλάχιστον','kg per hour, at least'):T('κιλά ανά ώρα','kg per hour')]); }
  else { K.push([String(O.trips),O.trips===1?T('έξοδος','trip'):T('έξοδοι','trips')]); if(O.lost) K.push([String(O.lost),O.lost===1?T('χαμένο τσίμπημα','lost bite'):T('χαμένα τσιμπήματα','lost bites')]); }
  if(B.cards&&n){ var yr0=new Date().getFullYear(); page.append(h('div',{class:'sthd'},h('b',{text:T('Σύνοψη','Summary')+(st.range==='year'?' '+yr0:'')}),h('button',{class:'btn sm stshare',type:'button',html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>'+T('Κάρτα χρονιάς','Year card'),onclick:function(){ B.cards.year(yr0); }}))); }
  page.append(h('p',{class:'sum sttop',text:[nC(O.all),nTr(O.trips)].concat(O.gear?[rodTx(O.rod),O.gear+T(' με εργαλεία',' by gear')]:[]).map(nb).join(' · ')}));
  page.append(h('div',{class:'kpis sumk'+(K.length===5?' k5':K.length===3?' k3':'')},K.map(function(k){ return h('div',{class:'kpi'},h('b',{text:k[0]}),h('span',{text:k[1]})); })));
  page.append(sumText(O));
  var rtmp=h('div'); if(B.recordsCards) B.recordsCards(rtmp); /* v31z545: στόχοι και ρεκόρ */
  var recC=rtmp.querySelector('.recs'), goalC=rtmp.querySelector('.goals'); if(recC) page.append(recC);
  whenCard(page,bs,ts);
  if(B.biteStatsCard) page.append(B.biteStatsCard()); /* 1.14.21: «Πότε τσιμπάνε · από όλους» */
  /* δύο είδη με το ίδιο ελληνικό όνομα (π.χ. Χέλι Ευρώπης και Αμερικής) δεν ενώνονται: το δεύτερο παίρνει και το λατινικό του */
  function spLbl(kk,n){ if(NK[n]&&NK[n]!==kk&&/^[a-z]+ [a-z.]+$/.test(kk)) n+=' ('+kk.charAt(0).toUpperCase()+kk.slice(1)+')'; NK[n]=kk; return n; }
  var NOSP=T('Χωρίς είδος','No species'); var sp={}, spk={}, KN={}, NK={}; bs.forEach(function(b){ var kk=b.species?(window.spKeyB?window.spKeyB(b):b.species):'', k=b.species?(KN[kk]||(KN[kk]=spLbl(kk,window.dataNameB?window.dataNameB(b):DN(b.species,b.prof)))):NOSP; /* m-stat-names: με το νερό όπου πιάστηκε */ /* 1.14.44: δύο γραφές του ίδιου είδους μετρούν μαζί */ sp[k]=(sp[k]||0)+bc(b); if(!b.rel&&+b.kg) spk[k]=(spk[k]||0)+(+b.kg); });
  var top=Object.keys(sp).map(function(k){ return [k,sp[k]]; }).sort(function(a,b){ return b[1]-a[1]; });
  if(top.length){ var c=h('section',{class:'card'},h('h2',{text:T('Είδη','Species')})); bars(c,top,top[0][1],function(v,x){ return spk[x[0]]?v+' · '+B.num(spk[x[0]],1)+' kg':String(v); }); c.classList.add('spkg'); [].forEach.call(c.querySelectorAll('.bl'),function(l){ l.textContent=DN(l.textContent); }); page.append(c); /* 1.9.16: και τα κιλά ανά είδος */
    if(top.length>6){ var spR=[].slice.call(c.querySelectorAll('.bar'),6); spR.forEach(function(x){ x.hidden=true; }); var spB=h('button',{type:'button',class:'btn sm rmore',text:T('Όλα τα είδη','All species')+' ('+top.length+') ›',onclick:function(){ spR.forEach(function(x){ x.hidden=false; }); spB.remove(); }}); c.append(spB); }
    /* 1.9.7: «Χωρίς είδος» πατιέται: πάει στα Ψάρια με τα ψάρια χωρίς είδος πρώτα */
    [].forEach.call(c.querySelectorAll('.bar'),function(r){ var l=r.querySelector('.bl'); if(l&&l.textContent===NOSP){ r.classList.add('nosp'); r.setAttribute('role','button'); r.tabIndex=0; r.onclick=function(){ st.tab='fish'; st.q=''; st.nosp=true; draw(); }; } }); }
  var pl={}; bs.forEach(function(b){ if(!b.place) return; pl[b.place]=(pl[b.place]||0)+bc(b); });
  var tp=Object.keys(pl).map(function(k){ return [k,pl[k]]; }).sort(function(a,b){ return b[1]-a[1]; }).slice(0,6);
  if(tp.length){ var c3=h('section',{class:'card'},h('h2',{text:T('Σημεία','Spots')})); bars(c3,tp,tp[0][1]); [].forEach.call(c3.querySelectorAll('.bl'),function(l){ l.textContent=DN(l.textContent); }); page.append(c3); }
  var bt={}; bs.forEach(function(b){ if(!b.bait) return; var k=BN(window.baitBase?window.baitBase(b.bait):b.bait); bt[k]=(bt[k]||0)+bc(b); });
  var tb=Object.keys(bt).map(function(k){ return [k,bt[k]]; }).sort(function(a,b){ return b[1]-a[1]; }).slice(0,6);
  if(tb.length){ var c4=h('section',{class:'card'},h('h2',{text:T('Δολώματα','Baits')}),h('p',{class:'sub',text:bs.filter(function(b){ return b.bait; }).reduce(function(s,b){ return s+bc(b); },0)+T(' από τα ',' of ')+n+T(' έχουν γραμμένο δόλωμα.',' have a bait recorded.')})); bars(c4,tb,tb[0][1]); [].forEach.call(c4.querySelectorAll('.bl'),function(l){ l.textContent=BN(l.textContent); }); page.append(c4); }
  pestCard(page); /* v31z542 */
  /* 1.9.15: η σελήνη φαίνεται μόνο όταν υπάρχουν αρκετά ψάρια για εικόνα */
  if(B.moonCard){ var mc=B.moonCard(ts); if(mc) page.append(mc); }
  if(B.rateCard){ var rc=B.rateCard(ts,S().raw('bites'),window.spKeyB||null,window.dataNameB||null); if(rc) page.append(rc); }   /* stats-rate */
  var pc=pressCard(bs); if(pc) page.append(pc);   /* catch-baro3 */
  var lc=lostAnalysis(null,bs); if(lc) page.append(sfold('lost',T('Χαμένα σε σχέση με όσα πιάστηκαν','Lost vs caught'),function(){ return lc; }));
  if(B.yearsCard) page.append(sfold('years',T('Σύγκριση χρονιών','Year comparison'),function(){ return B.yearsCard(); }));
  if(goalC) page.append(sfold('goals',T('Στόχοι','Goals'),function(){ return goalC; }));
  if(B.costCard){ var cc=B.costCard(); if(cc) page.append(cc); }
}

/* catch-baro3 (6/12/2026, 1.14.151): «Πίεση στα ψάρια σου». Μορφή της πίεσης «καιρού» (μοντέλο, χωρίς το καθημερινό κύμα) στα ψάρια σου,
   η μετρημένη τάση (κινητό / Garmin) ως η πραγματική εικόνα, και πόσα ψάρια έχουν υπολογιστεί («υπολογίστηκαν N από M»). */
function pressCard(bs){ var PD=B.pdyn, J=B.pdynJob; if(!PD||!J) return null; var pr=J.progress(); if(!pr.total) return null;
  var c=h('section',{class:'card prscard'},h('h2',{text:T('Πίεση στα ψάρια σου','Pressure at your catches')}));
  var fish=bs.filter(function(b){ return !b.miss&&!(B.pest&&B.pest(b)); }), cnt={}, n=0, mc={phone:0,garmin:0}, mt={}, nm=0;
  fish.forEach(function(b){ var f=b.pdyn&&b.pdyn.model&&b.pdyn.model.form, k=bc(b); if(f){ cnt[f]=(cnt[f]||0)+k; n+=k; } if(b.ptm&&b.ptm.src){ mc[b.ptm.src]=(mc[b.ptm.src]||0)+k; mt[b.ptm.v]=(mt[b.ptm.v]||0)+k; nm+=k; } });
  /* stats-rate (1.14.154, Dinos 12:45 (3)): η πίεση καιρού μετρά πλέον ως ψάρια ανά ώρα ψαρέματος (κάρτα «Ψάρια ανά ώρα ψαρέματος»), όχι σκέτο μέτρημα ψαριών */
  c.append(h('p',{class:'sub',text:T('Η σύγκριση με την πίεση καιρού (μοντέλο) είναι στην κάρτα «Ψάρια ανά ώρα ψαρέματος». ','The comparison with the weather pressure (model) is in the “Catches per fishing hour” card. ')+n+T(' από ',' of ')+fish.reduce(function(s,b){ return s+bc(b); },0)+T(' αλιεύματα έχουν υπολογισμένη μορφή πίεσης.',' catches have a computed pressure form.')}));
  if(nm){ var PT={fast:T('Πέφτει απότομα','Falling fast'),slow:T('Πέφτει αργά','Falling slowly'),stable:T('Σταθερή','Steady'),rise:T('Ανεβαίνει','Rising')};
    c.append(h('h3',{class:'h3',text:T('Μετρημένη τάση 3 ωρών','Measured 3-hour trend')+' ('+[mc.phone?'📱 '+mc.phone:'',mc.garmin?'⌚ '+mc.garmin:''].filter(Boolean).join(' · ')+')'}),h('p',{class:'sub',text:T('Πλήθος αλιευμάτων, όχι ρυθμός: δεν ξέρουμε πόσες ώρες ψάρεψες με κάθε τάση.','Number of catches, not a rate: the hours you fished in each trend are not known.')}));
    nums(c,['fast','slow','stable','rise'].filter(function(k){ return mt[k]; }).map(function(k){ return [PT[k],mt[k]]; }));
    /* small2-1208 (Κ1.27δ, Dinos 8/12 20:18): πιο λεπτή κλίμακα από τη μέτρηση (hPa / 3 ώρες) — σταθερή < 0,5 · ελαφρά 0,5–1,5 · μέτρια 1,6–3,5 · απότομη > 3,5· ο Δείκτης δεν αλλάζει */
    var FB=[['fs',T('Πέφτει απότομα (> 3,5)','Falling sharply (> 3.5)')],['fm',T('Πέφτει μέτρια (1,6–3,5)','Falling moderately (1.6–3.5)')],['fl',T('Πέφτει ελαφρά (0,5–1,5)','Falling slightly (0.5–1.5)')],['st',T('Σταθερή (< 0,5)','Steady (< 0.5)')],['rl',T('Ανεβαίνει ελαφρά (0,5–1,5)','Rising slightly (0.5–1.5)')],['rm',T('Ανεβαίνει μέτρια (1,6–3,5)','Rising moderately (1.6–3.5)')],['rs',T('Ανεβαίνει απότομα (> 3,5)','Rising sharply (> 3.5)')]], fc={};
    fish.forEach(function(b){ var d=b.ptm&&typeof b.ptm.d3==='number'?b.ptm.d3:null; if(d==null) return; var a=Math.abs(d), k=a<0.5?'st':(d<0?'f':'r')+(a<=1.5?'l':a<=3.5?'m':'s'); fc[k]=(fc[k]||0)+bc(b); });
    var fk=FB.filter(function(x){ return fc[x[0]]; }); if(fk.length){ c.append(h('h3',{class:'h3 prfine',text:T('Μετρημένη αλλαγή σε 3 ώρες (hPa)','Measured change over 3 hours (hPa)')})); nums(c,fk.map(function(x){ return [x[1],fc[x[0]]]; })); } }
  var left=pr.total-pr.done; c.append(h('p',{class:'foot pdprog',text:T('Υπολογίστηκαν ','Computed ')+pr.done+T(' από ',' of ')+pr.total+T(' καταγραφές με θέση',' entries with a position')+(left?T('· τα υπόλοιπα συμπληρώνονται στο παρασκήνιο όταν έχεις σύνδεση.','; the rest fill in the background when you are online.'):'.')}));
  if(left&&navigator.onLine!==false) c.append(h('button',{type:'button',class:'btn sm pdnow',text:T('Υπολόγισε τώρα','Compute now'),onclick:function(ev){ ev.target.disabled=true; J.step(); B.toast(T('Ξεκίνησε· ανανεώνεται μόλις τελειώσει.','Started; it refreshes when done.')); }}));
  /* pdyn-tune (1.14.160) / s2-model (1.14.168): το καθημερινό κύμα της περιοχής σου και από πού βγήκε (δεδομένα καιρού · μετρήσεις σου/testers πάνω σε αυτά · μέσος τύπος) */
  (function(){ try{ var tn=B.pdynTune?B.pdynTune(false):null, p=B.lastPos&&B.lastPos(); if(!p||!B.pdyn||!B.pdyn.s2P) return; var k=Math.floor(p.lat)+'|'+Math.floor(p.lon), t=tn&&tn[k], n=t?t.n:0, P=B.pdyn.s2P(p.lat,p.lon),
      hm2=function(x){ x=((x%24)+24)%24; var m=Math.round(x*60)%1440, a=Math.floor(m/60), b=m%60; return (a<10?'0':'')+a+':'+(b<10?'0':'')+b; };
    var src=!P.n?T('μέσος τύπος για το γεωγρ. πλάτος (δεν υπάρχουν ακόμα δεδομένα για την περιοχή)','average for your latitude (no data for the area yet)'):P.src==='model'?T('από τα δεδομένα καιρού της περιοχής (60 μέρες)','from the area’s weather data (60 days)')
      :(/comm/.test(P.src)?T('από ','from ')+P.n+T(' μετρήσεις testers',' tester measurements'):T('από ','from ')+P.n+T(' μετρήσεις σου (κινητό/Garmin)',' of your measurements (phone/Garmin)'))+(/model/.test(P.src)?T(' πάνω στα δεδομένα καιρού',' on top of weather data'):'');
    var txt=T('Καθημερινό κύμα στην περιοχή σου: ±','Daily wave in your area: ±')+B.num(P.amp,2)+T(' hPa, κορυφές ~',' hPa, peaks ~')+hm2(P.pk)+T(' και ~',' and ~')+hm2(P.pk+12)+(P.s1?T(' · και κύμα 24 ωρών ±',' · plus 24-hour wave ±')+B.num(P.s1.amp,2)+' hPa':'')+' · '+src+'.'
      +(P.src==='own'||/own/.test(P.src||'')?'':T(' Βελτιώνεται με τις μετρήσεις σου (6+ μετρήσεις 8+ ωρών)· έχεις ',' It improves with your measurements (6+ of 8+ hours); you have ')+n+'.');
    c.append(h('p',{class:'foot s2tune',text:txt})); }catch(e){} })();
  c.append(h('p',{class:'foot',text:T('Μορφή: «πέφτει μετά από κορυφή» = η πίεση καιρού έκανε κορυφή τις 6 ώρες πριν και έπεσε ≥ 0,1 hPa ως το ψάρι. Το καθημερινό κύμα (κορυφές ~10:00/22:00, πάτοι ~04:00/16:00) αφαιρείται: δεν είναι αλλαγή καιρού. Η μετρημένη τάση είναι η πραγματική εικόνα στο σημείο· η σύγκριση με την Πρόγνωση γίνεται με το μοντέλο. Ο Δείκτης δεν αλλάζει.','Form: “falling after a peak” = the weather pressure peaked in the 6 hours before and fell ≥ 0.1 hPa by the catch. The daily wave (peaks ~10:00/22:00, lows ~04:00/16:00) is removed: it is not a weather change. The measured trend is the real picture at the spot; comparisons with the Forecast use the model. The Index does not change.')}));
  return c; }
/* v31z542: λαγοκέφαλοι χωριστά (δεν μετράνε στα ψάρια): πόσοι, πόσα «έφαγε το δόλωμα», πόσα αγκίστρια, και πού σε πειράζουν περισσότερο */
function PEST_W(){ return T('⚠ Τοξικός (τετροδοτοξίνη): δεν τρώγεται, δεν δίνεται, δεν πωλείται. Το μαγείρεμα δεν καταστρέφει την τοξίνη. Ξαγκίστρωνε με πένσα, προσοχή στα δόντια.','⚠ Toxic (tetrodotoxin): not to be eaten, given away or sold. Cooking does not destroy the toxin. Unhook with pliers and mind the teeth.'); }
B.pestWarn=PEST_W;
function pestCard(page){
  var ps=S().pests().filter(function(b){ return !b.gear&&inRange(b.date||''); }); if(!ps.length) return;
  var fish=ps.filter(function(b){ return b.pest!=='stolen'; }).reduce(function(s,b){ return s+bc(b); },0), st2=ps.filter(function(b){ return b.pest==='stolen'; }).length, cut=ps.reduce(function(s,b){ return s+((b.tkLost||[]).length); },0);
  var all=S().raw('bites').filter(function(b){ return !b.deleted&&!b.gear&&inRange(b.date||''); });
  var by={}; all.forEach(function(b){ var k=b.place||null; if(!k) return; var r=by[k]||(by[k]=[0,0]); r[0]++; if(B.pest(b)) r[1]++; });
  var hot=Object.keys(by).filter(function(k){ return by[k][1]>=2; }).map(function(k){ return [k,by[k][1],by[k][0]]; }).sort(function(a,b){ return b[1]/b[2]-a[1]/a[2]; }).slice(0,5);
  var c=h('section',{class:'card pestc'},h('h2',{text:'🐡 '+T('Λαγοκέφαλοι','Toadfish')}),
    h('p',{class:'sub',text:T('Τοξικό χωροκατακτητικό είδος. Καταγράφονται χωριστά και δεν μετράνε στα ψάρια σου.','Toxic invasive species. Logged separately and not counted in your catches.')}),
    h('div',{class:'kpis k6'},[[String(fish),T('έβγαλες','landed')],[String(st2),T('έφαγε δόλωμα / έκοψε','bait taken / cut')],[String(cut),T('χαμένα αγκίστρια / τεχνητά','hooks / lures lost')]].map(function(k){ return h('div',{class:'kpi'},h('b',{text:k[0]}),h('span',{text:k[1]})); })));
  if(hot.length){ c.append(h('h3',{class:'h3',text:T('Πού σε πειράζουν περισσότερο','Where they bother you most')}));
    hot.forEach(function(x){ c.append(h('div',{class:'bar'},h('span',{class:'bl',text:x[0]}),h('span',{class:'bt'},h('i',{style:{width:Math.round(x[1]/x[2]*100)+'%'}})),h('span',{class:'bv',text:x[1]+T(' στα ',' of ')+x[2]}))); }); }
  page.append(c); }
/* χαμένα σε σχέση με όσα πιάστηκαν, ανά συνθήκη (ίδια ανάλυση με την κλασική) */
function lostAnalysis(page,bs){
  var msx=S().misses().filter(function(b){ return !b.deleted&&bIn(b); }); if(!msx.length) return;
  var tk={}; S().raw('tackle').forEach(function(x){ tk[x.id]=x; });
  var COMP=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'], PT={fast:T('Πέφτει γρήγορα','Falling fast'),slow:T('Πέφτει αργά','Falling slowly'),stable:T('Σταθερή','Steady'),rise:T('Ανεβαίνει','Rising')};
  function bft(kn){ var L=[1,4,7,11,17,22,28,34,41,48,56,64]; for(var i=0;i<L.length;i++) if(kn<L[i]) return i; return 12; }
  function hr(b){ var x=parseInt((b.time||'').slice(0,2),10); return isNaN(x)?null:x; }
  var H8=[]; for(var i=0;i<8;i++) H8.push(B.pad(i*3)+'–'+B.pad((i*3+3)%24));
  var dims=[[T('Ώρα ημέρας','Time of day'),function(b){ var x=hr(b); return x==null?null:H8[Math.floor(x/3)]; },H8],
    [T('Άνεμος','Wind'),function(b){ if(b.wind==null) return null; var f=bft(b.wind); return f<=2?'Bft 0–2':f===3?'Bft 3':f===4?'Bft 4':'Bft 5+'; },['Bft 0–2','Bft 3','Bft 4','Bft 5+']],
    [T('Διεύθυνση ανέμου','Wind direction'),function(b){ return b.wdeg==null?null:COMP[Math.round((((b.wdeg%360)+360)%360)/45)%8]; },COMP],
    [T('Κύμα','Waves'),function(b){ return b.wave==null?null:(b.wave<0.3?'< 0.3 m':b.wave<0.6?'0.3–0.6 m':b.wave<1?'0.6–1 m':'≥ 1 m'); },['< 0.3 m','0.3–0.6 m','0.6–1 m','≥ 1 m']],
    [T('Τάση πίεσης','Pressure trend'),function(b){ return b.ptrend&&PT[b.ptrend]?PT[b.ptrend]:null; },Object.keys(PT).map(function(k){ return PT[k]; })],
    [T('Βάθος','Depth'),function(b){ return (b.depth==null||b.depth==='')?null:(b.depth<10?'0–10 m':b.depth<30?'10–30 m':b.depth<60?'30–60 m':'60+ m'); },['0–10 m','10–30 m','30–60 m','60+ m']],
    [T('Δόλωμα','Bait'),function(b){ var v=(b.bait||'').trim(); v=(v&&window.baitBase?window.baitBase(v):v); return v?BN(v):null; },null],[T('Τεχνική','Technique'),function(b){ var v=(b.tech||'').trim(); return v?DN(window.techCanon?window.techCanon(v):v):null; },null],
    [T('Τεχνητό / αγκίστρι','Lure / hook'),function(b){ return (b.tk||[]).map(function(id){ return tk[id]; }).filter(function(x){ return x&&(x.type==='lure'||x.type==='hook'); }).map(function(x){ return x.name; }); },null]];
  /* m-log-stats: μπάρες μόνο με 10 χαμένα από 3+ εξόδους· αλλιώς μόνο αριθμοί. Μονάδα: καταγραφές */
  var lt={}; msx.forEach(function(b){ var t=B.effort&&B.effort.ownerOf(b); if(t) lt[t.id]=1; }); var full=msx.length>=10&&Object.keys(lt).length>=3;
  var total=bs.length+msx.length, c=h('section',{class:'card lost'},h('h2',{text:T('Χαμένα σε σχέση με όσα πιάστηκαν','Lost vs caught')}),
    h('p',{class:'sub',text:T('Πόσα τσιμπήματα κατέληξαν σε ψάρι και πόσα χάθηκαν, ανά συνθήκη. Μετρά καταγραφές.','How many bites ended in a fish and how many were lost, per condition. Counts entries.')+(full?T(' Πράσινο = έπιασα, κόκκινο = χάθηκε.',' Green = caught, red = lost.'):T(' Λίγα στοιχεία ακόμη: για σύγκριση χρειάζονται 10 χαμένα από 3 εξόδους.',' Not enough data yet: a comparison needs 10 lost bites from 3 trips.'))})), shown=0;
  dims.forEach(function(dm){ var m={}, ids={}; function add(b,k){ var ks=Array.isArray(k)?k:[k], seen={}; ks.forEach(function(x){ if(x==null||seen[x]) return; seen[x]=1; var r=m[x]||(m[x]=[0,0]); r[b.miss?1:0]++; ids[b.id]=(ids[b.id]||[]).concat(x); }); }
    bs.forEach(function(b){ add(b,dm[1](b)); }); msx.forEach(function(b){ add(b,dm[1](b)); });
    var rows=dm[2]?dm[2].filter(function(k){ return m[k]; }).map(function(k){ return [k,m[k]]; }):Object.keys(m).map(function(k){ return [k,m[k]]; }).sort(function(a,b){ return (b[1][0]+b[1][1])-(a[1][0]+a[1][1])||b[1][1]-a[1][1]; });
    rows=rows.filter(function(r){ return r[1][0]+r[1][1]>=2; }).slice(0,8); if(!rows.length||!rows.some(function(r){ return r[1][1]>0; })) return;
    var mx=Math.max.apply(null,rows.map(function(r){ return r[1][0]+r[1][1]; })); c.append(h('h3',{class:'h3',text:dm[0]}));
    rows.forEach(function(r){ var cc=r[1][0], l=r[1][1], tx=cc+T(' έπιασα',' caught')+' · '+l+(l===1?T(' χάθηκε',' lost'):T(' χάθηκαν',' lost')); c.append(h('div',{class:'lostrow'},h('span',{class:'bl',text:r[0]}),h('span',{class:'bv',text:tx}),full?h('span',{class:'bt lv'},cc?h('i',{class:'g',style:{flexGrow:cc}}):null,l?h('i',{class:'r',style:{flexGrow:l}}):null,h('i',{class:'e',style:{flexGrow:mx-cc-l}})):null)); });
    var nAll=Object.keys(ids).length, nSh=Object.keys(ids).filter(function(id){ return ids[id].some(function(k){ return rows.some(function(r){ return r[0]===k; }); }); }).length; if(nSh<nAll) c.append(h('p',{class:'foot',text:T('Φαίνονται ','Showing ')+nSh+T(' από ',' of ')+nAll+T(' καταγραφές.',' entries.')}));
    shown++; });
  if(!shown) return null; if(page) page.append(c); return c;
}
B.biteDetail=detail; B.tripDetail=function(t){ tripDetail(t); };   /* tackle-loss: και για τα tests */
B.view('log',{title:T('Ημερολόγιο','Logbook'),mount:function(el){ root=el; st.tab=ls.get('alkyon-v4-logtab',st.tab)||st.tab; autoOff(); st.range=ls.get('alkyon-v4-logrange',st.range)||st.range; draw(); },unmount:function(){ root=null; },resume:function(){ st.tab=ls.get('alkyon-v4-logtab',st.tab)||st.tab; autoOff(); st.range=ls.get('alkyon-v4-logrange',st.range)||st.range; draw(); }});
B.on('store',function(k){ if(root&&/^alkyon-(bites|trips|spots|sess|gear|tackle)$/.test(k)) redraw(); });   /* m-sync-live: + tackle (τα ονόματα τεχνητών στο Ημερολόγιο· πριν ερχόταν μόνο επειδή ο συγχρονισμός εξέπεμπε όλα τα είδη) */
/* 1.10.5: άλλη καρτέλα του Ημερολογίου (π.χ. μετά από «Παλιά ρίψη» → Εργαλεία) */
B.logTab=function(v){ if(v!==st.tab) autoOff(); st.tab=v; ls.set('alkyon-v4-logtab',v); if(root) redraw(); };
})();
