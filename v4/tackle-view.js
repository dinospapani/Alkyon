/* Alkyon 4 · Εξοπλισμός (#tackle) και αντίγραφο ασφαλείας. Ίδια μορφή και ίδια λειτουργία με την κλασική tackle.js (alkyon-tackle):
   στοιχεία ανά είδος (βάρος και PE καλαμιού, drag και χωρητικότητα μουλινέ, βάρη τεχνητών, μεγέθη αγκιστριών…), σετ με έλεγχο
   καλάμι/μουλινέ/νήμα, προτάσεις μοντέλων από τη βιβλιοθήκη (../tackle-lib-<είδος>.js), «Τι να χρησιμοποιήσω για…» (../tackle-guide.js),
   υπενθυμίσεις αλλαγής/συντήρησης, λίστα αγορών (alkyon-tk-shop), μονάδες (alkyon-tk-units), φωτογραφία και αρχείο εξοπλισμού. */
(function(){
'use strict';
/* 1.3.3: αν το κινητό έχει ακόμα παλιό index.html (που δεν φορτώνει το tackle-core.js), το φορτώνει πρώτα και τρέχει ξανά αυτό το αρχείο.
   Έτσι δεν χαλάει ο Εξοπλισμός ούτε το backup όσο γίνεται η ενημέρωση. */
if(!window.AK.tkCore){ if(window.__tkRetry) return; window.__tkRetry=1; var s0=document.createElement('script'); s0.src='tackle-core.js';
  s0.onload=function(){ var s1=document.createElement('script'); s1.src='tackle-view.js'; document.head.appendChild(s1); }; document.head.appendChild(s0); return; }
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, root=null, q='', fType='all', plusAt=0;
/* m-tk-sheets T4/T6 (audit 24/12): μία φόρμα που κλείνει για να ανοίξει αμέσως νέα. Αν έχει γονιό (π.χ. τη λίστα παραλλαγών)
   γυρίζει σε αυτόν, ώστε η νέα φόρμα να έχει ‹ προς τον γονιό· αλλιώς κλείνει οριστικά, ώστε το ‹ να μη φέρνει πίσω την παλιά φόρμα. */
function newForm(o){ var t=Date.now(); if(t-plusAt<800) return; plusAt=t; form(null,o); } /* m-tk-sheets T6: διπλό πάτημα = μία φόρμα (＋, «Νέο κομμάτι») */
function closeNext(sh){ if(!sh) return; sh._go=true; /* m-tk-formsafe: από κώδικα, δεν ρωτά */ if(sh._back&&sh._back()) sh.close(true,'back'); else sh.close(true,'hard'); }
/* m-lure-migrate (Φ2): φίλτρο τεχνικής, αρχείο, επιλογή πολλών (μόνο στα Τεχνητά) */
var lTech='', lArch=false, lPick=null;
var BR=['Major Craft','Shimano','Daiwa','Penn','Okuma','Abu Garcia','Savage Gear','Rapala','Yo-Zuri','Duel','Sunline','Varivas','Seaguar','Ygk','YGK','Jigging Master','Tailwalk','Ripple Fisher','Palms','Smith','Xesta','Williamson','Storm','Berkley','Fiiish','Cressi','Omer','Mares','Salvimar','Pathos','Rob Allen','Epsealon','Sigalsub','Dorado','Ultimate Fishing','Tica','Van Staal','Accurate','Fin-Nor','Stella','PowerPro','Daiwa J-Braid','X-Braid','Varivas'];
function S(){ return B.store; }
var TY=[['rod',T('Καλάμια','Rods'),T('Καλάμι','Rod'),T('Μήκος · δράση (π.χ. 2,7 m · fast)','Length · action (e.g. 9 ft · fast)')],['reel',T('Μουλινέδες','Reels'),T('Μουλινέ','Reel'),T('Μέγεθος · σχέση (π.χ. 4000 · 5.2:1)','Size · ratio (e.g. 4000 · 5.2:1)')],['line',T('Νήματα','Main lines'),T('Νήμα','Main line'),T('Τύπος · πάχος (π.χ. πλεκτό PE 1.5)','Type · size (e.g. braid PE 1.5)')],['leader',T('Πετονιές (leader)','Leaders'),T('Πετονιά (leader)','Leader'),T('Τύπος · πάχος (π.χ. fluorocarbon 0,40 mm)','Type · size (e.g. fluorocarbon 0.40 mm)')],['hook',T('Αγκίστρια','Hooks'),T('Αγκίστρι','Hook'),T('Τύπος (π.χ. circle, assist)','Type (e.g. circle, assist)')],['lure',T('Τεχνητά','Lures'),T('Τεχνητό','Lure'),T('Σχήμα, φινίρισμα','Shape, finish')],['acc',T('Αξεσουάρ','Accessories'),T('Αξεσουάρ','Accessory'),T('π.χ. glow 6×8 mm','e.g. glow 6×8 mm')],
  ['gun',T('Ψαροντούφεκα','Spearguns'),T('Ψαροντούφεκο','Speargun'),T('π.χ. ακόντιο 6,5 mm, μηχανισμός','e.g. 6.5 mm shaft, mechanism')],['shaft',T('Ακόντια','Shafts'),T('Ακόντιο','Shaft'),T('Διάμετρος · μήκος · μύτη','Diameter · length · tip')],['band',T('Λάστιχα','Bands'),T('Λάστιχο','Band'),T('Διάμετρος · μήκος (π.χ. 16 mm · 60 cm)','Diameter · length (e.g. 16 mm · 60 cm)')],['float',T('Σημαδούρες','Floats'),T('Σημαδούρα','Float'),T('Τύπος · πετονιά (π.χ. torpedo · 20 m)','Type · line (e.g. torpedo · 20 m)')],['fins',T('Βατραχοπέδιλα','Fins'),T('Βατραχοπέδιλα','Fins'),T('Υλικό · μέγεθος','Material · size')],['mask',T('Μάσκες','Masks'),T('Μάσκα','Mask'),T('Τύπος (π.χ. χαμηλού όγκου)','Type (e.g. low volume)')],['suit',T('Στολές','Wetsuits'),T('Στολή','Wetsuit'),T('Πάχος · μέγεθος (π.χ. 5 mm · M)','Thickness · size (e.g. 5 mm · M)')],['weights',T('Βάρη','Weights'),T('Βάρη','Weights'),T('Σύνολο kg','Total kg')],['knife',T('Μαχαίρια','Knives'),T('Μαχαίρι','Knife'),T('Τύπος · τοποθέτηση','Type · mounting')],['watch',T('Ρολόγια','Watches'),T('Ρολόι','Watch'),T('Μοντέλο (π.χ. Garmin Descent)','Model (e.g. Garmin Descent)')],['net',T('Δίχτυα','Nets'),T('Δίχτυ','Net'),T('π.χ. πυθμένος, για μπαρμπούνι','e.g. bottom net, for red mullet')],['ll',T('Παραγάδια','Longlines'),T('Παραγάδι','Longline'),T('π.χ. βυθού, για φαγκρί','e.g. bottom, for pagrus')],['trap',T('Κλουβιά','Pots'),T('Κλουβί','Pot'),T('π.χ. για σάλπες ή χταπόδι','e.g. for salema or octopus')],['set',T('Σετ','Sets'),T('Σετ','Set'),''],['other',T('Άλλα','Other'),T('Άλλο','Other'),T('Περιγραφή','Description')]];
function tyN(k,one){ for(var i=0;i<TY.length;i++) if(TY[i][0]===k) return TY[i][one?2:1]; return k; }
function tyPh(k){ for(var i=0;i<TY.length;i++) if(TY[i][0]===k) return TY[i][3]; return ''; }
/* m-tk-fix 2 (brief §1.2): παράδειγμα «Μοντέλο» ανά είδος (το καλάμι δεν γράφει πια μουλινέ) */
var NMPH={rod:['Shimano Zodias 270ML','Shimano Zodias 270ML'],reel:['Shimano Vanquish 4000','Shimano Vanquish 4000'],line:['YGK X-Braid Upgrade X8 PE 1','YGK X-Braid Upgrade X8 PE 1'],leader:['Seaguar Grand Max FX 0,35','Seaguar Grand Max FX 0.35'],hook:['Owner SSW Νο 4','Owner SSW No 4'],lure:['Shimano Exsence Silent Assassin 99F','Shimano Exsence Silent Assassin 99F'],acc:['Στριφτάρι με παραμάνα Νο 6','Snap swivel No 6'],gun:['Omer Cayman 90','Omer Cayman 90'],shaft:['Ακόντιο 6,5 mm','Shaft 6.5 mm'],band:['Λάστιχο 16 mm','Band 16 mm'],float:['Σημαδούρα 12 L','Float 12 L'],fins:['Βατραχοπέδιλα carbon','Carbon fins'],mask:['Μάσκα χαμηλού όγκου','Low-volume mask'],suit:['Στολή 5 mm','5 mm wetsuit'],weights:['Ζώνη βαρών 4 kg','4 kg weight belt'],knife:['Μαχαίρι κατάδυσης','Dive knife'],watch:['Ρολόι κατάδυσης','Dive watch'],other:['Γάντια','Gloves']};
function nmPh(k){ var x=NMPH[k]; return x?T('π.χ. ','e.g. ')+T(x[0],x[1]):''; }
var TKI={rod:'<path d="M3 21L19 5"/><path d="M19 5c1.5 0 2.5 1 2.5 2.5V11"/><circle cx="21.5" cy="13" r="1.3"/>',reel:'<circle cx="11" cy="12" r="6.5"/><circle cx="11" cy="12" r="2"/><path d="M17.5 12H21M11 5.5V3"/>',line:'<path d="M5 4c7 0 7 8 0 8s-2 8 8 8M16 4h3v4"/>',leader:'<path d="M3 8c4-4 6 4 9 0s5-4 9 0M3 16c4-4 6 4 9 0s5-4 9 0"/>',hook:'<path d="M12 3v11a4 4 0 01-8 0M4 14l-1.5-2.5M12 3a1.8 1.8 0 100 .01"/>',lure:'<path d="M2.5 12c2.8-4.2 7-5.5 11-3.2L19 6v12l-5.5-2.8c-4 2.3-8.2 1-11-3.2z"/><circle cx="8" cy="11" r=".7" fill="currentColor"/>',acc:'<path d="M12 3l8 9-8 9-8-9z"/>',set:'<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V8M3 13h18"/>',other:'<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5L12 12l8.5-4.5M12 12v9"/>'};
function tkIco(t){ return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(TKI[t]||TKI.other)+'</svg>'; }
/* m-tk-gear (Dinos 21/12 03:59/04:04): δίχτυ / παραγάδι / κλουβί ως κομμάτια εξοπλισμού («Τα εργαλεία μου»)· ίδια κλειδιά με τα TYPES του gear-view.js· η ρίψη τα δείχνει με tkg (Κύρια) */
var PGT=['net','ll','trap'], PGI={net:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M7.5 5v14M12 5v14M16.5 5v14"/></svg>',ll:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 7h20M5 7v5a2 2 0 1 0 2-2M11 7v5a2 2 0 1 0 2-2M17 7v5a2 2 0 1 0 2-2"/></svg>',trap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/></svg>'};
function isPG(t){ return PGT.indexOf(t)>=0; }
var SPEARTY=['gun','shaft','band','float','fins','mask','suit','weights','knife','watch'];
var GUNK=[['band',T('Λάστιχο','Band gun')],['pneu',T('Αεροβόλο','Pneumatic')],['roller',T('Roller','Roller')],['pole',T('Καμάκι χειρός','Pole spear')]], FLTK=[['buoy',T('Σημαδούρα','Buoy')],['board',T('Σανίδα (board)','Float board')]];
function kn2(L,k){ for(var i=0;i<L.length;i++) if(L[i][0]===k) return L[i][1]; return ''; }
B.gunMeta=function(x){ var m=[]; if(x&&x.glen) m.push(x.glen+' cm'); if(x&&x.gk) m.push(kn2(GUNK,x.gk)); return m.join(' · '); };
/* 29/11/2026 (Dinos): δικά μας σχέδια ανά είδος (tackle-art.js), βαμμένα με τα χρώματα του χρήστη· στη λίστα όπου δεν υπάρχει φωτογραφία
   και στη φόρμα ως πλέγμα επιλογής είδους. Αν λείπει το tackle-art.js (παλιό index), μένει το απλό εικονίδιο. */
function artCols(x){ var L=B.lure; if(!L) return null; if(x&&x.type==='acc'&&(x.cl||x.cl2)){ var ac=acCl(x).slice(0,2).filter(function(k){ return k&&k!=='lead'&&k.charAt(0)!=='='; }); if(ac.length) return ac; } var c=(x.type==='lure'&&L.colors)?L.colors(x):[]; return c&&c.length?c:(L.colorKeys?L.colorKeys(x.color||''):null); }
function artOf(type,kind,cols){ var a3=B.tkArt3d&&B.tkArt3d(type||'other',type==='lure'?(kind||'other'):type==='acc'?(kind||'swivel'):'',cols||null); if(a3) return a3; /* 3/12: εικόνες 3D όπου υπάρχουν (tackle-art.js) */
  return B.tkArt?B.tkArt(type||'other',type==='lure'?(kind||'other'):type==='acc'?(kind||'swivel'):'',cols||null):tkIco(type); }
function artHtml(x){ var sa=x&&x.type==='acc'&&B.tkShpArt?B.tkShpArt(x):null; if(sa) return sa; return artOf(x.type,x.kind,artCols(x)); }
/* 3/12/2026 (Dinos): τα 23 τεχνητά σε ομάδες με τίτλο και αριθμό (μόνο εμφάνιση· ίδια select, ίδια ids, ίδια αποθήκευση) */
var KGROUPS=[[T('Jigs','Jigs'),['jig','slow','micro','inch'],'Jigs'],[T('Τεχνητά πετάγματος','Casting lures'),['minnow','popper','pencil','crank','jerk','vib','spoon','spin'],T('Πετάγματος','Casting')],
  [T('Βυθού & σιλικόνες','Bottom & soft'),['tai','soft','head','sabiki'],T('Βυθού','Bottom')],[T('Συρτή','Trolling'),['troll','trsq','skirt','feather']],[T('Καλαμάρι & χταπόδι','Squid & octopus'),['egi','octo'],T('Καλαμάρι','Squid')],[T('Άλλο','Other'),['other']]];
/* >>> m-tk-onepick (Dinos 26/12 09:50): ένας κανόνας επιλογής. Διάλεξες → μένει μία γραμμή «✓ … Αλλαγή», οι άλλες κρύβονται· ξαναπατάς → ξεδιαλέγεται και φαίνονται πάλι όλες, στη σταθερή σειρά τους. */
function oneRow(o){ /* {label, art (html) ή node, sub, tap}: όλη η γραμμή πατιέται (το κουμπί απλώνεται πάνω της με ::after) */
  return h('div',{class:'tkpsel tkone'+(o.cls?' '+o.cls:'')},h('span',{class:'tkoneck','aria-hidden':'true',text:'✓'}),o.node||(o.art?h('span',{class:'tkpa',html:o.art}):null),h('b',{text:o.label}),h('button',{type:'button',class:'btn sm tkpchg','aria-label':T('Αλλαγή','Change')+' · '+o.label+' '+T('(διαλεγμένο)','(selected)'),text:T('Αλλαγή','Change'),onclick:o.tap})); }
function oneFoc(el){ if(el) try{ el.focus({preventScroll:true}); }catch(x){} }
/* διπλό πάτημα: το δεύτερο άγγιγμα πέφτει πάνω σε ό,τι μόλις πήρε τη θέση του πρώτου· 300 ms στο ίδιο πλέγμα μετρά ως ένα. Μόνο πραγματικά αγγίγματα (detail > 0), όχι πληκτρολόγιο. */
function oneGate(){ var t=0; return {hit:function(ev){ return !!(ev&&ev.detail>0&&Date.now()-t<300); },mark:function(){ t=Date.now(); oneClr(this); }}; }
/* το μήνυμα φεύγει μόλις διαλέξεις κάτι στο ίδιο πεδίο (η «Αναίρεση» δεν ισχύει πια) */
var oneT=null; function oneClr(g){ if(!oneT||oneT.g!==g) return; var t=document.querySelector('.toast.on.act'); if(t&&t.firstChild&&t.firstChild.textContent===oneT.x) t.classList.remove('on'); oneT=null; }
function oneOff(label,undo,g){ oneT={g:g,x:T('Έβγαλες: ','Removed: ')+label}; B.toast(T('Έβγαλες: ','Removed: ')+label,6000,{label:T('Αναίρεση','Undo'),fn:undo}); }
/* μικρές επιλογές με chips (ενέργεια, νερό, αγκίστρια): τα chips μένουν στο DOM, κρύβονται όσα δεν διάλεξες */
function oneChips(el,opts,get,set){ var gate=el._gate||(el._gate=oneGate()), cur=get(), o0=opts.filter(function(o){ return o[0]===cur; })[0];
  function go(v,ev){ if(gate.hit(ev)) return; gate.mark(); set(v); oneFoc(el.querySelector(v?'.tkpchg':'.chip')); }
  function off(ev){ if(gate.hit(ev)) return; go('',null); oneOff(o0[1],function(){ if(document.body.contains(el)&&!get()) set(cur); },gate); }
  el.replaceChildren.apply(el,(o0?[oneRow({label:o0[1],tap:off})]:[]).concat(opts.map(function(o){ var on=o===o0; return h('button',{type:'button',class:'chip',hidden:!!o0,'aria-pressed':String(on),text:o[1],onclick:function(ev){ if(on) off(ev); else go(o[0],ev); }}); }))); }
/* πολλές επιλογές (βάρη, μεγέθη): με την πρώτη κρύβονται οι υπόλοιπες· «＋ Κι άλλο …» τις ανοίγει, ως το «Έτοιμο» ή άλλο πεδίο. one = επεξεργασία με μία τιμή: το πάτημα ανοίγει τη λίστα και η τιμή μένει ώσπου να διαλέξεις άλλη. */
function oneMulti(o){ var open=false, gate=oneGate(), last={};
  var M={g:gate,open:function(){ return open||!o.sel().length; },set:function(v){ open=!!v; },
    skip:function(k,ev){ if(!(ev&&ev.detail>0)) return false; var n=Date.now(), was=last[k]||0; last[k]=n; return n-was<300; },
    fold:function(){ var g=o.grid, sel=o.sel(), op=M.open(), ox=g.querySelector('.tkhzx'), foc=g.contains(document.activeElement);
      [].forEach.call(g.querySelectorAll('.tkhzc:not(.tkhzx)'),function(c){ c.hidden=!op&&c.getAttribute('aria-pressed')!=='true'; }); if(ox) ox.hidden=!op; if(o.orow&&!op) o.orow.hidden=true; if(o.more&&!op) o.more.hidden=true;
      if(!op&&!o.one()) g.append(h('button',{type:'button',class:'chip tkhzp',text:'＋ '+o.add,onclick:function(ev){ if(gate.hit(ev)) return; open=true; o.paint(); oneFoc(g.querySelector('.tkhzc[aria-pressed=false]')); }}));
      if(!op&&o.one()) g.append(h('button',{type:'button',class:'btn sm tkpchg tkhzch',text:T('Αλλαγή','Change'),onclick:function(ev){ if(gate.hit(ev)) return; open=true; o.paint(); oneFoc(g.querySelector('.tkhzc[aria-pressed=true]')); }}));
      if(op&&sel.length&&o.one()) g.append(h('button',{type:'button',class:'chip tkhzp',text:o.none,onclick:function(){ open=false; gate.mark(); o.clear(); }}));
      if(M.dn) M.dn.remove(); M.dn=null; if(op&&sel.length&&open) (o.more||o.orow||g).after(M.dn=h('button',{type:'button',class:'chip tkhzdn',text:T('Έτοιμο','Done'),onclick:function(){ M.close(); oneFoc(g.querySelector('.tkhzp,.tkhzch')); }})); },
    mark:function(){ gate.mark(); },
    close:function(){ if(o.orow&&!o.orow.hidden){ if(o.ok(o.inp.value)){ var b=o.orow.querySelector('button'); if(b) b.click(); } else { o.inp.value=''; o.orow.hidden=true; if(!open) o.paint(); } } /* άκυρη τιμή: κλείνει χωρίς να ξαναπάρει την εστίαση */ if(!open) return; open=false; gate.mark(); o.paint(); }};
  return M; }
/* <<< m-tk-onepick */
function pickGrid(selEl,opts,art,more,groups,coll0,ask,ext){ var one=selEl._one||null; /* m-tk-onepick: _one = {own: όνομα είδους εκτός λίστας, onp: τι κάνει η φόρμα όταν ξεδιαλέγεται}· wrap._pend = «περιμένει επιλογή» (το κρυφό select κρατά την τιμή) */ /* m-tk-form (ChatGPT P1): ask = χωρίς τιμή ξεκινά μαζεμένο σε «Διάλεξε … ›» (όχι ολόκληρο πλέγμα μέσα στη φόρμα) */ /* m-lure-form: coll0 = μαζεύει σε γραμμή «… · Αλλαγή ›» και χωρίς ομάδες (Είδος εξοπλισμού): true/false στο άνοιγμα, μετά από κάθε επιλογή μαζεύει */ var g=h('div',{class:'tkpick',role:'radiogroup'}), pend=false, gate=oneGate(), reP=null, one0=!!(groups||coll0!=null);
  if(one&&one.own) opts=opts.concat([['',one.own,one.own]]);
  function open(G,on){ G.body.hidden=!on; G.hd.setAttribute('aria-expanded',String(!!on)); G.hd.classList.toggle('op',!!on); }
  function paint(){ [].forEach.call(g.querySelectorAll('.tkpk'),function(b){ var on=!pend&&b.getAttribute('data-v')===selEl.value; b.classList.toggle('on',on); b.setAttribute('aria-checked',String(on)); });
    grps.forEach(function(G,i){ var has=G.keys.indexOf(selEl.value)>=0; G.hd.classList.toggle('has',has); if(has&&!g._q&&(flt==='all'||flt===i)) open(G,true); }); } /* agent P2: όχι ενώ ψάχνεις είδος */
  function tile(o){ return h('button',{type:'button',class:'tkpk',role:'radio','data-v':o[0],title:o[2]||o[1],'aria-label':o[2]||o[1],onclick:function(ev){ if(one0&&gate.hit(ev)) return; gate.mark(); if(pend&&selEl.value===o[0]){ reP(true); return; } /* ίδια επιλογή ξανά: τίποτα δεν άλλαξε, γυρίζουν όλα όπως ήταν */ selEl._usr=true; selEl.value=o[0]; try{ selEl.dispatchEvent(new Event('change',{bubbles:true})); }finally{ selEl._usr=false; } paint(); if(selBar&&!selBar.hidden) oneFoc(selBar.querySelector('.tkpchg')); }},h('span',{class:'tkpa',html:art(o[0])}),h('small',{text:o[1]})); }
  /* 4/12/2026 (Dinos): οι ομάδες μαζεύονται· ανοιχτή μένει η ομάδα του επιλεγμένου. Η κεφαλίδα δείχνει μικρές εικόνες και ανοίγει/κλείνει με ένα πάτημα. */
  var grps=[], flt='all', chips=null;
  /* lure-all (1.14.212, Dinos 8/12 20:18 «φίλτρο Όλα στα τεχνητά»): σειρά φίλτρων «Όλα · N» + μία ανά ομάδα. «Όλα» = όλες οι ομάδες ανοιχτές·
     ομάδα = μόνο αυτή. Μόνο εμφάνιση: ίδια select, ίδια ids, ίδια αποθήκευση. */
  function filt(f){ flt=f; if(g._unc) g._unc(); /* fix-1214 9: τα φίλτρα («Όλα», ομάδα) ξανανοίγουν το πλέγμα */ grps.forEach(function(G,i){ var show=f==='all'||f===i; G.hd.hidden=!show; open(G,show); });
    if(chips) [].forEach.call(chips.children,function(c){ var on=c.getAttribute('data-f')===String(f); c.classList.toggle('on',on); c.setAttribute('aria-pressed',String(on)); if(on&&f!=='all'&&c.parentNode){ var P=c.parentNode; P.scrollLeft=Math.max(0,c.offsetLeft-P.clientWidth/2+c.offsetWidth/2); } }); }
  if(groups){ var by={}, used={}; opts.forEach(function(o){ by[o[0]]=o; }); g=h('div',{class:'tkgrp',role:'radiogroup'});
    groups.forEach(function(gr){ var os=gr[1].filter(function(k){ return by[k]&&!used[k]; }); if(!os.length) return; os.forEach(function(k){ used[k]=1; });
      var body=h('div',{class:'tkpick'},os.map(function(k){ return tile(by[k]); })), mini=h('span',{class:'tkgm','aria-hidden':'true'});
      os.slice(0,4).forEach(function(k){ mini.append(h('span',{class:'tkgmi',html:art(k)})); });
      var hd=h('button',{type:'button',class:'tkgh','aria-expanded':'false',onclick:function(){ open(G,body.hidden); }},h('span',{text:gr[0]}),h('i',{text:String(os.length)}),mini,h('b',{class:'tkgc','aria-hidden':'true'}));
      var G={keys:os,hd:hd,body:body,mini:mini,sh:gr[2]||gr[0]}; grps.push(G); g.append(hd,body); });
    var rest=opts.filter(function(o){ return !used[o[0]]; }); if(rest.length) g.append(h('div',{class:'tkpick'},rest.map(tile)));
    if(grps.length>1){ var tot=0; grps.forEach(function(G){ tot+=G.keys.length; });
      chips=h('div',{class:'chips tkchips','aria-label':T('Φίλτρο','Filter')},h('button',{type:'button',class:'chip','data-f':'all',onclick:function(){ filt('all'); }},h('span',{text:T('Όλα','All')}),h('i',{text:String(tot)})));
      grps.forEach(function(G,i){ chips.append(h('button',{type:'button',class:'chip','data-f':String(i),onclick:function(){ filt(i); }},h('span',{text:G.sh}),h('i',{text:String(G.keys.length)}))); });
      g.insertBefore(chips,g.firstChild); }
    /* m-tk-polish Α (v11 #13): αναζήτηση είδους και «Πρόσφατα» πάνω από τις ομάδες (ίδια tiles, ίδιο select) */
    if(ext){ var recBox=h('div',{class:'tkprec'}), resBox=h('div',{class:'tkpick tkpres',hidden:true}), sq=h('input',{type:'search',class:'tkpsq',maxlength:'30',enterkeyhint:'search',placeholder:T('Αναζήτηση είδους','Search kind'),'aria-label':T('Αναζήτηση είδους','Search kind')});
      var recPaint=function(){ var R=(ext.rec?ext.rec():[]).filter(function(k){ return by[k]; }); recBox.replaceChildren(); recBox.hidden=!R.length; if(!R.length) return; recBox.append(h('span',{class:'tkgl',text:T('Πρόσφατα','Recent')}),h('div',{class:'tkpick'},R.map(function(k){ return tile(by[k]); }))); };
      var doQ=function(){ var v=nAcc(sq.value.trim()); var on=!!v; g._q=on; resBox.hidden=!on; recBox.hidden=on||!recBox.firstChild; if(chips) chips.hidden=on; grps.forEach(function(G){ G.hd.hidden=on; if(on) G.body.hidden=true; }); if(!on){ if(chips) filt(flt); else grps.forEach(function(G){ open(G,G.keys.indexOf(selEl.value)>=0); }); return; }
        resBox.replaceChildren.apply(resBox,opts.filter(function(o){ return nAcc(o[1]+' '+(o[2]||'')+' '+o[0]).indexOf(v)>=0; }).map(tile)); if(!resBox.firstChild) resBox.append(h('small',{class:'sub',text:T('Κανένα είδος. Δοκίμασε άλλη λέξη ή «Άλλο».','No kind found. Try another word or «Other».')})); paint(); };
      sq.addEventListener('input',doQ); selEl.addEventListener('change',function(){ if(sq.value){ sq.value=''; doQ(); } }); /* agent P3 */ sq.addEventListener('keydown',function(ev){ if(ev.key==='Enter') ev.preventDefault(); });
      recPaint(); g.insertBefore(resBox,g.firstChild); g.insertBefore(recBox,g.firstChild); g.insertBefore(h('div',{class:'search tkpsqw'},B.icon?B.icon('search'):null,sq),g.firstChild); g._rec=recPaint; g._clrQ=function(){ if(sq.value){ sq.value=''; doQ(); } }; } }
  else opts.forEach(function(o){ g.append(tile(o)); });
  /* m-lure-form (Φ1, απόφαση Dinos 17/12 06:06 + κριτική #11): το «Ψαροντούφεκο» δεν είναι πια πορτοκαλί σύνδεσμος κάτω από το πλέγμα·
     είναι πλακίδιο στο ίδιο πλέγμα, με δικό του σχέδιο και «›». Το πάτημα δείχνει ΜΟΝΟ τα είδη του ψαροντούφεκου, με «‹ Πίσω». */
  var mg=null, mb=null, bk=null, g0=g; if(more&&more.opts.length){ mg=h('div',{class:'tkpick tkpick2',hidden:!more.open}); g0=g;
    mb=h('button',{type:'button',class:'tkpk tkpkmore','aria-expanded':String(!!more.open),onclick:function(){ var on=mg.hidden; mg.hidden=!on; g0.hidden=on; bk.hidden=!on; mb.setAttribute('aria-expanded',String(on)); }},
      h('span',{class:'tkpa',html:more.art||''}),h('small',{},h('span',{text:more.label}),h('b',{class:'tkpkgo','aria-hidden':'true',text:' ›'})));
    bk=h('button',{type:'button',class:'btn sm tkpkback',hidden:!more.open,text:'‹ '+T('Πίσω','Back'),onclick:function(){ mg.hidden=true; g0.hidden=false; bk.hidden=true; mb.setAttribute('aria-expanded','false'); }});
    if(more.open) g0.hidden=true;
    g0.append(mb); more.opts.forEach(function(o){ mg.append(tile(o)); }); g=h('div',{},g0,bk,mg); }
  if(chips) filt('all'); else grps.forEach(function(G,i){ open(G,G.keys.indexOf(selEl.value)>=0); });
  /* fix-1214 9 (Dinos 14/12): σε μεγάλο πλέγμα με ομάδες (π.χ. είδος τεχνητού), μετά την επιλογή μένει μόνο αυτή με «Αλλαγή» (όχι μόνο ξαναπάτημα).
     Μόνο εμφάνιση: ίδιο select, ίδια αποθήκευση. */
  var wrap=h('div',{class:'tkpickw'},selEl,g);
  var selBar=null; if(one0){ selBar=h('div',{class:'tkpsel tkone',hidden:true}); var coll=false;
    var asked=!!ask;
    function selPaint(){ var o=opts.concat(more&&more.opts||[]).filter(function(x){ return x[0]===selEl.value; })[0];
      if(!o&&asked){ selBar.hidden=false; g.hidden=true; selBar.replaceChildren(h('b',{text:ask}),h('button',{type:'button',class:'btn sm tkpchg',text:T('Διάλεξε ›','Choose ›'),onclick:function(){ asked=false; selPaint(); }})); selBar.classList.add('tkpask'); return; }
      if(!o&&one&&one.own&&!selEl.value) o=['',one.own,one.own];
      selBar.classList.remove('tkpask'); coll=coll&&!!o&&!pend; selBar.hidden=!coll; g.hidden=coll; if(!coll) return;
      var lb=o[2]||o[1], R=oneRow({label:lb,art:art(o[0]),tap:function(ev){ if(gate.hit(ev)) return; gate.mark(); coll=false; setP(true); selPaint(); paint(); if(mg&&!mg.hidden){ mg.hidden=true; g0.hidden=false; bk.hidden=true; mb.setAttribute('aria-expanded','false'); } oneFoc(first()); var v0=selEl.value; oneOff(lb,function(){ if(document.body.contains(wrap)&&pend&&selEl.value===v0) reP(false); },gate); }});
      selBar.replaceChildren.apply(selBar,[].slice.call(R.childNodes)); }
    function first(){ return [].filter.call(wrap.querySelectorAll('.tkpk'),function(b){ return b.offsetParent; })[0]; }
    function setP(v){ if(pend===v) return; pend=wrap._pend=v; if(one&&one.onp) one.onp(v); }
    reP=function(foc){ setP(false); coll=true; if(g._clrQ) g._clrQ(); selPaint(); paint(); if(foc) oneFoc(selBar.querySelector('.tkpchg')); }; wrap._reP=reP; wrap._first=function(){ if(asked){ asked=false; selPaint(); } return first(); };
    g._unc=function(){ if(coll){ coll=false; selPaint(); } }; wrap.append(selBar); coll=coll0!=null?!!((coll0||(one&&one.coll))&&(selEl.value||(one&&one.own))):!!(selEl.value||(one&&one.own)); selEl.addEventListener('change',function(){ setP(false); coll=!!selEl.value; selPaint(); }); if(one&&one.none&&selEl.value) pend=wrap._pend=true; setTimeout(selPaint,0); }
  selEl.addEventListener('change',paint); selEl.hidden=true; setTimeout(paint,0); return wrap; }
var KINDS=B.tkCore.KINDS, ACCK=B.tkCore.ACCK; /* 1.3.2: οι πίνακες είναι στο tackle-core.js */
var TECH=[['slow',T('Slow pitch jigging','Slow pitch jigging'),['slow']],['jig',T('Jigging (μεταλλικά jig)','Jigging (metal jigs)'),['jig','slow','inch','micro']],['cast',T('Casting / spinning','Casting / spinning'),['jig','micro','minnow','popper','pencil','crank','jerk','soft','head','spoon','spin','vib']],['pop',T('Popping / επιφάνεια','Popping / surface'),['popper','pencil']],['egi',T('Καλαμαριά (eging)','Squid (eging)'),['egi']],['bottom',T('Βυθός / tai rubber','Bottom / tai rubber'),['tai','inch','sabiki','soft','head','octo']],['troll',T('Συρτή (trolling)','Trolling'),['troll','trsq','skirt','feather','minnow','crank']],['any',T('Γενικό','General'),[]]];

var kname=B.tkCore.kname, b2u=B.tkCore.b2u;
var tech=function(k){ for(var i=0;i<TECH.length;i++) if(TECH[i][0]===k) return TECH[i]; return null; };
var skWarn={}; /* m-tk-stock-b (agent ψαράς P1): κομμάτια με «Έλεγξε» → σημάδι «?» στη λίστα */
function items(){ var L=S().raw('tackle').filter(function(x){ return !x.deleted; }), SK=typeof B!=='undefined'&&B.tkStock; if(!SK) return L;
  /* m-tk-stock-b: η ποσότητα στην οθόνη = σύνολο των γεγονότων (το qty του κομματιού μπορεί να μην έχει γραφτεί ακόμη σε αυτό το κινητό)· όχι όσο εκκρεμεί αλλαγή από άλλο σημείο (qty≠qtyV) */
  var ix=SK.index(); skWarn={}; return L.map(function(x){ var ev=ix[x.id]; if(!ev||x.qty==null||(x.qtyV!=null&&+x.qty!==+x.qtyV)) return x; var t=SK.ledger(x,ev); if(!t.has) return x; if(t.neg||Object.keys(t.chk||{}).length) skWarn[x.id]=1; var q=Math.max(0,t.total); return +x.qty===q&&+x.qtyV===q?x:Object.assign({},x,{qty:q,qtyV:q}); }); }
function byId(){ var m={}; items().forEach(function(x){ m[x.id]=x; }); return m; }
function bites(){ return S().raw('bites').filter(function(b){ return !b.deleted&&!B.pest(b); }); }
function bc(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function today(){ var d=new Date(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function days(a,b){ return Math.round((Date.parse(b)-Date.parse(a))/86400000); }
/* ChatGPT P1 (γύρος 4): αλλαγή κουτιού χωρίς τη φόρμα (Οργάνωσε, Επιλογή → Μετακίνηση) → η ποσότητα του παλιού κουτιού ακολουθεί με γεγονός mv */
function boxMoves(pairs){ var SK=typeof B!=='undefined'&&B.tkStock, ids=[]; if(!SK) return ids; pairs.forEach(function(p){ var a=p[0], c=S().get('tackle',a.id); if(!c||c.type!=='lure'||c.qty==null) return; var b0=SK.boxOf(a), b1=SK.boxOf(c); if(b0===b1) return; var L=SK.state(c), pz=Object.keys(L.box).filter(function(k){ return L.box[k]>0; }), src=(L.box[b0]||0)>0?b0:(pz.length===1?pz[0]:null); /* ChatGPT P1 (γύρος 7): ίδια πραγματική πηγή με τη φόρμα */ if(L.has&&src&&src!==b1){ var id=SK.move(c,src,b1,L.box[src]); if(id) ids.push(id); else ids.fail=true; } }); return ids; }
/* ChatGPT P2 (γύρος 5): αν αποτύχει μια μετακίνηση ποσότητας, τίποτα δεν αλλάζει */
function boxMovesOr(pairs){ var ids=boxMoves(pairs); if(!ids.fail) return ids; var r=B.lureBags.back(pairs,ids); if(r.tk){ bxFail(r); return null; } draw(); B.toast(T('Δεν έγινε: η ποσότητα δεν μετακινήθηκε. Δοκίμασε ξανά.','Not done: the quantity could not be moved. Try again.'),6000); return null; }
/* μηνύματα και Αναίρεση κουτιών: τα μοιράζονται η σελίδα και η φόρμα. after(u) = ό,τι ξαναβάφει η φόρμα */
function bxErr(e){ return {gone:T('Το μεγάλο κουτί σβήστηκε από άλλη συσκευή.','The big box was deleted on another device.'),changed:T('Το κουτί άλλαξε θέση από άλλη συσκευή. Δες πού είναι τώρα.','The box was moved on another device. Check where it is now.'),max:T('Γεμάτο: ένα μεγάλο κουτί χωρά ως 12 μικρά.','Full: a big box holds up to 12 small ones.'),full:T('Δεν διαγράφηκε: το κουτί δεν είναι πια άδειο (μετράει και το Αρχείο).','Not deleted: the box is no longer empty (archived lures count too).'),stale:T('Δεν έγινε: κάτι άλλαξε στο μεταξύ (άλλη συσκευή). Δες τα και δοκίμασε ξανά.','Not done: something changed in the meantime (another device). Check and try again.'),part2:T('Έμεινε στη μέση: αποθηκεύτηκαν μόνο μερικά.','Stopped halfway: only part of it was saved.'),nobox:T('Το κουτί έχει ήδη σβηστεί.','The box is already deleted.'),dup:T('Υπάρχει ήδη κουτί με αυτό το όνομα.','A box with this name already exists.'),name:T('Γράψε όνομα.','Enter a name.'),part:T('Έμεινε στη μέση: δεν αποθηκεύτηκαν όλα. Τα τεχνητά και οι ποσότητες δεν άλλαξαν.','Stopped halfway: not everything was saved. Lures and quantities did not change.'),save:T('Δεν αποθηκεύτηκε, τίποτα δεν άλλαξε. Δοκίμασε ξανά.','Not saved, nothing changed. Try again.')}[e]||T('Δεν έγινε.','Not done.'); }
/* Αναίρεση με το ίδιο εισιτήριο· αν δεν γραφτεί, «Ξανά» συνεχίζει από εκεί που έμεινε */
function bxPart(tk){ return bxErr(tk.steps?'part2':'part'); }
function bxUndo(tk,after){ var u=B.lureBags.undo(tk); if(after) after(u); draw(); if(u===true) return; if(u==='changed'){ B.toast(tk.part?T('Δεν ολοκληρώθηκε: άλλαξε στο μεταξύ από άλλη συσκευή. Δες πού είναι τώρα τα κουτιά.','Not completed: it changed on another device in the meantime. Check where the boxes are now.'):T('Δεν αναιρέθηκε: άλλαξε στο μεταξύ. Τίποτα δεν πειράχτηκε.','Not undone: it changed in the meantime. Nothing was touched.'),7000); return; }
  B.toast(u==='part'?bxPart(tk):bxErr('save'),15000,{label:T('Ξανά','Retry'),fn:function(){ bxUndo(tk,after); }}); }
function bxFail(r,after){ draw(); if(r.tk) B.toast(bxPart(r.tk),15000,{label:T('Γύρνα το πίσω','Put it back'),fn:function(){ bxUndo(r.tk,after); }}); else B.toast(bxErr(r.err),7000); }
function bxDone(r,msg){ draw(); B.toast(msg,10000,r.tk?{label:T('Αναίρεση','Undo'),fn:function(){ bxUndo(r.tk); }}:null); }
function undoMoves(ids){ ids.slice().reverse().forEach(function(i){ B.tkStock.undo(i); }); }
function r2(x){ return Math.round((+x||0)*100)/100; }
function importCount(id,q){ var SK=B.tkStock, c=S().get('tackle',id); if(!c) return; var b=SK.boxOf(c); SK.count(c,b,q); var L=SK.state(S().get('tackle',id)); Object.keys(L.box).forEach(function(k){ if(k!==b&&L.box[k]) SK.count(S().get('tackle',id),k,0); }); }
function put(o,opt){ var SK=typeof B!=='undefined'&&B.tkStock; if(SK&&o&&o.id&&o.qty!=null){ var c=S().get('tackle',o.id); if(c&&c.qty!=null&&o.qtyT===c.qtyT&&+o.qty===+o.qtyV&&+o.qty!==+c.qty&&(SK.index()[o.id]||[]).length){ o=Object.assign({},o,{qty:c.qty,qtyV:c.qtyV}); if(c.qtyV==null) delete o.qtyV; } } /* m-tk-stock-b (agent συγχρονισμού P1): αντίγραφο της οθόνης (ποσότητα από τα γεγονότα) δεν ξαναγράφει την ποσότητα της εγγραφής· οι αλλαγές ποσότητας γίνονται μόνο με γεγονότα */ return S().save('tackle',o,opt); } /* m-store-guard: null = δεν γράφτηκε */
/* m-tk-fix 8 (T3, brief §1.8): η Αναίρεση γυρίζει ΜΟΝΟ ό,τι άλλαξε η ενέργεια, πάνω στην τρέχουσα εγγραφή.
   Ένα πεδίο επιστρέφει μόνο αν έχει ακόμα την τιμή που έβαλε η ενέργεια (αλλιώς το άλλαξε κάτι άλλο στο μεταξύ και μένει).
   pairs = [[πριν, μετά], …]. Πρότυπο: lossAdj στο bite-form.js. */
function tkJ(v){ return v===undefined?'\u0000':JSON.stringify(v); }
function undoDiff(pairs){ return function(){ var m=byId(), n=0; pairs.forEach(function(p){ var b=p[0], a=p[1], c=b&&m[b.id]; if(!c||!a) return; var o=Object.assign({},c), ch=false;
    Object.keys(Object.assign({},b,a)).forEach(function(k){ if(k==='id'||k==='_u') return; if(tkJ(b[k])===tkJ(a[k])||tkJ(c[k])!==tkJ(a[k])) return; if(b[k]===undefined) delete o[k]; else o[k]=b[k]; ch=true; });
    if(ch&&put(o)) n++; }); return n; }; }
/* −1/+1 ως διαφορά: ποσότητα και «χάθηκαν» πάνω στην τρέχουσα τιμή (όχι στην παλιά εγγραφή) */
function qtyAdj(id,d,box){ var c=byId()[id]; if(!c||c.qty==null) return false; if(d<0&&!(+c.qty>0)) return false; /* έλεγχος agent: όχι −1 κάτω από το 0 (αλλιώς η Αναίρεση θα έδινε +1 που δεν είχες) */
  /* m-tk-stock-b: η ποσότητα γράφεται ως γεγονός (δύο κινητά δεν χάνουν −1)· το «χάθηκαν» μένει πεδίο του κομματιού, πάνω στην τρέχουσα εγγραφή */
  var SK=typeof B!=='undefined'&&B.tkStock, ev=SK?SK.adj(c,d,{why:d<0?'lost':'found',box:box}):null; if(SK&&!ev) return false;
  var cur=byId()[id]||c, o=Object.assign({},cur); if(!SK) o.qty=Math.max(0,(+c.qty||0)+d); var l=Math.max(0,(+cur.lost||0)-d); if(l>0) o.lost=l; else delete o.lost;
  if(!SK||(+cur.lost||0)!==l) return !!put(o)&&(ev||true); return ev||true; }
B.tkUndoDiff=undoDiff; B.tkQtyAdj=qtyAdj; B.tkLostOne=function(x,b){ return lostOne(x,b); }; /* για τα tests */
/* T5 (brief §1.9): ίδιος κανόνας «μετρήσιμου» για υπενθύμιση, ένδειξη λίστας και −1 */
function countable(x){ return !!x&&(x.type==='hook'||x.type==='lure'||x.type==='acc'); }
/* 1.14.115 (βήμα 5): «Πρότεινέ το για τη βιβλιοθήκη» σε αποθηκευμένο κομμάτι που δεν είναι από τη βιβλιοθήκη (χωρίς σετ και ψαροντούφεκο).
   Στέλνει μόνο αφού το δει ο χρήστης (v4/tackle-suggest.js)· μετά το κομμάτι κρατά sug = ημερομηνία και το κουμπί γίνεται «Προτάθηκε ✓». */
function sugBtn(e){ if(!e||LIBK.indexOf(e.type)<0||e.img) return null;
  if(e.sug) return h('p',{class:'sub tksugd',text:'✓ '+T('Το πρότεινες για τη βιβλιοθήκη','You suggested it for the library')});
  var b=h('button',{class:'btn full tksugb',type:'button',text:'📚 '+T('Πρότεινέ το για τη βιβλιοθήκη','Suggest it for the library'),onclick:function(){ b.disabled=true;
    Promise.all([B.loadScripts(['tackle-suggest.js']),libK(e.type).catch(function(){ return []; })]).then(function(){ b.disabled=false; var cur=items().filter(function(y){ return y.id===e.id; })[0]||e;
      B.tkSuggest.sheet(cur,function(){ var o=Object.assign({},cur,{sug:new Date().toISOString().slice(0,10)}); put(o); e.sug=o.sug; b.replaceWith(h('p',{class:'sub tksugd',text:'✓ '+T('Το πρότεινες για τη βιβλιοθήκη','You suggested it for the library')})); }); })
    .catch(function(){ b.disabled=false; B.toast(T('Δεν φόρτωσε. Έλεγξε τη σύνδεση.','Couldn’t load. Check your connection.')); }); }});
  return b; }
function load(src){ return new Promise(function(res){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
var libP=null; function lib(){ return libP||(libP=window.TACKLE_GUIDE?Promise.resolve():load('../tackle-guide.js')); }
/* 29/11/2026: η βιβλιοθήκη είναι ένα αρχείο ανά είδος (../tackle-lib-<είδος>.js, χτίζεται από το tools/build-tackle-lib.mjs).
   Η φόρμα φορτώνει μόνο το είδος που διάλεξε ο χρήστης· τα είδη ψαροντούφεκου και «άλλο» δεν έχουν βιβλιοθήκη. */
var LIBK=['rod','reel','line','leader','hook','lure','acc'], libKP={};
function libK(k){ if(LIBK.indexOf(k)<0) return Promise.resolve([]); var K=window.TACKLE_LIB_K||{}; if(K[k]) return Promise.resolve(K[k]);
  return libKP[k]||(libKP[k]=load('../tackle-lib-'+k+'.js').then(function(){ var R=(window.TACKLE_LIB_K||{})[k]; if(!R) delete libKP[k]; return R||[]; })); }
function libRows(k){ return (window.TACKLE_LIB_K||{})[k]||[]; }
/* m-tk-lib: «✓ Έχεις N (●1 ●2) · κουτί» — κομμάτια με το ίδιο πλήρες όνομα (ή το παλιό `was`), μία φορά ανά άνοιγμα της Βιβλιοθήκης */
function libHave(){ var by={}; items().forEach(function(x){ if(x.archived) return; [x.brand,x.name,x.model].forEach(function(v){ v=(x.type||'')+'|'+String(v||'').trim().toLowerCase(); if(/\|$/.test(v)) return; (by[v]=by[v]||[]).indexOf(x)<0&&by[v].push(x); }); }); /* agent P1: ανά είδος (το σετ έχει όνομα καλαμιού) */
  return function(r){ if(!String(r[2]||'').trim()) return null; /* agent P2: γραμμή μόνο με μάρκα δεν ταιριάζει με όλα της μάρκας */ var f=r[0]+'|'+(r[1]+' '+r[2]).trim().toLowerCase(), w=r[3]&&r[3].was?r[0]+'|'+r[3].was:'', L=(by[f]||[]).concat(w&&by[w]?by[w].filter(function(x){ return (by[f]||[]).indexOf(x)<0; }):[]); if(!L.length) return null;
    var n=0, dots=[], bx={}; L.forEach(function(x){ var q=x.qty!=null?+x.qty:1; n+=q>0?q:0; if(x.color) dots.push({n:q,hex:palHex(x)||null}); var b=x.boxId&&B.lureBox?B.lureBox.label(x.boxId,x):(x.box||''); if(b) bx[b]=1; });
    var bk=Object.keys(bx); return {n:n||L.length,dots:dots,box:bk.length===1?bk[0]:bk.length>1?bk.length+' '+T('κουτιά','boxes'):''}; }; }

/* ---------- μονάδες (αποθήκευση πάντα σε g / kg / m) ---------- */
var num=function(s){ var v=parseFloat(String(s).replace(',','.')); return isFinite(v)?v:null; };
function rng(s){ var m=String(s||'').replace(/[–—]/g,'-').match(/(\d+(?:[.,]\d+)?)\s*(?:-\s*(\d+(?:[.,]\d+)?))?/); if(!m) return null; var a=num(m[1]), b=m[2]!=null?num(m[2]):a; if(a==null||b==null) return null; return a<=b?[a,b]:[b,a]; }
function fr(r){ return r?(r[0]===r[1]?''+r[0]:r[0]+'–'+r[1]):''; }
function frd(r){ return r&&r[0]===0&&r[1]>0?T('έως ','max ')+r[1]:fr(r); }
function uget(){ return B.tkUnits.get(); } /* 1.14.114: 5 μονάδες, η καθεμία χωριστά· η χώρα μόνο ως αρχική προεπιλογή (tackle-core.js) */
function rnd(x,n){ var p=Math.pow(10,n); return Math.round(x*p)/p; }
function Wu(){ return uget().w; } function Du(){ return uget().d; } function Lu(){ return uget().l; }
function W(g){ g=+g; return Wu()==='oz'?rnd(g/28.3495,2):rnd(g,1); } function wIn(v){ return rnd(Wu()==='oz'?v*28.3495:v,1); }
function D(k){ k=+k; return Du()==='lb'?rnd(k*2.20462,1):rnd(k,1); } function dIn(v){ return rnd(Du()==='lb'?v/2.20462:v,2); }
function Lm(m){ m=+m; return Lu()==='yd'?Math.round(m*1.09361):Math.round(m); } function lIn(v){ return Math.round(Lu()==='yd'?v/1.09361:v); }
function wr(r){ return r?r.map(W):r; }
function pgMeta(it,nl){ var m=[]; if(it.type==='net'){ if(it.nk) m.push(it.nk==='tram'?T('μανωμένο','trammel'):T('μονό','single')); if(it.len>0&&!nl) m.push(Math.round(it.len)+' m'); if(it.mesh>0) m.push(T('μάτι ','mesh ')+B.tkDec(String(it.mesh))+' mm'); if(it.ht>0) m.push(T('ύψος ','height ')+B.tkDec(String(it.ht))+' m'); }
  if(it.type==='ll'){ if(it.hooks>0) m.push(it.hooks+' '+T('αγκίστρια','hooks')); if(it.hsz) m.push(T('Νο ','No ')+it.hsz); if(it.len>0&&!nl) m.push(Math.round(it.len)+' m'); }
  if(it.type==='trap'){ if(it.n>0) m.push(it.n+' '+(it.n===1?T('κομμάτι','piece'):T('κομμάτια','pieces'))); if(it.tgt) m.push(it.tgt); }
  if(it.spec) m.push(it.spec); return m.join(' · '); }
/* m-tk-polish Α (v11 #5): ελληνικά στα χαρακτηριστικά, ΜΟΝΟ στην οθόνη· το αποθηκευμένο κείμενο δεν αλλάζει */
var SPEL=[[/\bslow[\s-]*sinking\b/gi,'αργή βύθιση'],[/\bfast[\s-]*sinking\b/gi,'γρήγορη βύθιση'],[/\bsinking\b/gi,'βυθίζεται'],[/\bfloating\b/gi,'επιπλέει'],[/\bsuspending\b/gi,'αιωρείται'],[/\bshallow\b/gi,'ρηχό'],[/\brattle\b/gi,'κουδουνάκι']];
function elSpec(t){ t=String(t==null?'':t); if(EN) return t; SPEL.forEach(function(p){ t=t.replace(p[0],p[1]); }); return t; }
/* m-tk-polish Α (v11 #13): «Πρόσφατα» είδη τεχνητού — ρύθμιση της συσκευής, εκτός συγχρονισμού */
var KRECK='alkyon-tk-kindrec', ACTS=['L','ML','M','MH','H']; /* δράση/δύναμη καλαμιού (v11 #15, νέο προαιρετικό πεδίο act) */
function kindRec(){ var a=ls.get(KRECK,[]); return Array.isArray(a)?a.filter(function(k){ return typeof k==='string'; }).slice(0,3):[]; }
function kindRecAdd(k){ if(!k) return; var a=kindRec().filter(function(x){ return x!==k; }); a.unshift(k); ls.set(KRECK,a.slice(0,3)); }
function nAcc(x){ x=String(x||'').toLowerCase(); if(x.normalize) x=x.normalize('NFD'); return x.replace(/[\u0300-\u036f]/g,'').replace(/ς/g,'σ'); }
/* m-tk-form Β: μήκος καλαμιού (αποθήκευση σε m)· `r` = m ή ft (tackle-core.js) */
function Ru(){ return uget().r||'m'; } function Lr(m){ m=+m; return Ru()==='ft'?rnd(m/0.3048,1):rnd(m,2); } function lrIn(v){ return rnd(Ru()==='ft'?v*0.3048:v,3); }
function lenOf(s){ var t=String(s||''); if(/σειρά|series/i.test(t)) return null; var m=/(?:^|[\s·(:])(\d+(?:[.,]\d+)?)\s*m(?![a-zα-ω])/i.exec(t); if(!m) return null; var v=parseFloat(m[1].replace(',','.')); return v>=0.8&&v<=8?v:null; }
/* m-tk-formsafe T11: το κόμμα είναι και δεκαδικό («1,5-200») και χωρίζει ζεύγη («3-400,4-300»)· τα μέτρα είναι ακέραια, άρα το ζεύγος κλείνει εκεί */
function pairs(s){ var o=[], re=/(\d+(?:[.,]\d+)?)\s*[-/@x×]\s*(\d+(?:\.\d+)?)/gi, m; s=String(s||'').replace(/[–—]/g,'-'); while((m=re.exec(s))) o.push([num(m[1]),num(m[2])]); return o.filter(function(p){ return p[0]>0&&p[1]>0; }); }
/* βάρη με το χέρι: «7,5» = 7,5 · «20,30,40» και «2, 3, 5» = χωριστά. Ένα μόνο κόμμα χωρίς κενό είναι δεκαδικό όταν μετά έχει 5, όταν αρχίζει από 0, ή με 25 / 75 κάτω από το 10 («20,25» = δύο βάρη) */
function wList(t){ var o=[]; String(t||'').split(/[;\s]+/).forEach(function(x){ x=x.replace(/[^\d.,]+$/,'').replace(/^,+|,+$/g,''); if(!x) return; if(/^(?:\d+,5|\d,(?:25|75)|0,\d+)$/.test(x)) o.push(parseFloat(x.replace(',','.'))); else x.split(',').forEach(function(y){ o.push(parseFloat(y)); }); }); return o.filter(function(v){ return v>0; }); }
function pairStr(p){ return (p||[]).map(function(x){ return x[0]+'-'+x[1]; }).join(', '); }
function lpe(it){ var m=((it.spec||'')+' '+(it.name||'')+' '+(it.brand||'')).match(/PE\s*(\d+(?:[.,]\d+)?)/i); return m?num(m[1]):null; }
/* έλεγχος καλάμι / μουλινέ / νήμα (ίδιος με την κλασική) */
function compat(rod,reel,line){ var w=[], n=0, p=line?lpe(line):null;
  if(rod&&rod.pe&&p!=null){ if(p<rod.pe[0]-0.001||p>rod.pe[1]+0.001) w.push(T('Το νήμα PE ','Line PE ')+p+T(' είναι εκτός ορίων του καλαμιού (PE ',' is outside the rod range (PE ')+frd(rod.pe)+')'); else n++; }
  if(reel&&reel.cap&&reel.cap.length&&p!=null&&line&&line.qty>0){ var hit=reel.cap.filter(function(c){ return Math.abs(c[0]-p)<0.01; })[0], est=!hit, cm=hit?hit[1]:Math.round(reel.cap[0][1]*reel.cap[0][0]/p);
    if(line.qty>cm*1.05) w.push(T('Στο μουλινέ χωράνε ','The reel holds ')+(est?'~':'')+Lm(cm)+' '+Lu()+' PE '+p+T(', το νήμα έχει ',', the line has ')+Lm(line.qty)+' '+Lu()); else n++; }
  return {w:w,ok:n}; }
/* 30/11/2026 (tackle-match): ο έλεγχος σετ γίνεται στο tackle-match.js (κατασκευαστής + παράθυρα ανά τεχνική, drag, παράμαλλο).
   Αν λείπει το αρχείο (παλιό index), μένει ο απλός έλεγχος compat. */
function fmtU(){ return {Lm:Lm,Lu:Lu(),D:function(k){ return String(D(k)).replace('.',EN?'.':','); },Du:Du(),W:W,Wu:Wu()}; }
function match(rod,reel,line,leader,tk){ if(B.tackleMatch) return B.tackleMatch.check({rod:rod,reel:reel,line:line,leader:leader,tech:tk},fmtU()); var r=compat(rod,reel,line); r.rows=null; return r; }
var STI={ok:'✔',warn:'⚠',info:'ℹ',na:'—'};
function matchBox(r){ var box=h('div',{class:'tkmatch'}); if(!r||!r.rows){ if(r&&(r.w.length||r.ok)) box.append(h('p',{class:r.w.length?'sub bad':'sub',text:r.w.length?'⚠ '+r.w.join(' · '):'✔ '+T('Καλάμι, μουλινέ και νήμα ταιριάζουν','Rod, reel and line match')})); return box; }
  if(!r.rows.length) return box;
  box.append(h('div',{class:'tkmh'},h('b',{text:r.name?T('Έλεγχος για ','Check for ')+r.name:T('Έλεγχος σετ','Set check')}),h('span',{class:'tkmsum '+(r.w.length?'bad':'good'),text:r.w.length?r.w.length+T(' θέμα',' issue')+(r.w.length>1?T('τα','s'):''):T('Όλα ταιριάζουν','All match')})));
  r.rows.forEach(function(x){ box.append(h('div',{class:'tkmr st-'+x.st},h('i',{text:STI[x.st]||'·','aria-hidden':'true'}),h('span',{text:B.tkDec(x.txt)}))); });
  box.append(h('small',{class:'sub',text:r.src?T('Τεχνική: συνήθης πρακτική (','Technique: common practice (')+r.src+T('). Τα όρια καλαμιού και μουλινέ είναι του κατασκευαστή.','). Rod and reel limits are the manufacturer\'s.'):T('Διάλεξε τεχνική για έλεγχο και με τα συνήθη όρια της τεχνικής.','Pick a technique to also check against its usual ranges.')}));
  return box; }
B.tackleCompat=compat; B.tackleMatchBox=matchBox; /* B.tackleKind, B.tackleW: στο tackle-core.js */

/* ---------- υπενθυμίσεις ---------- */
var FISH_LIM={reel:50,leader:10,line:100};
function fishWith(id,since){ return bites().filter(function(b){ return (!since||(b.date||'')>=since)&&b.tk&&b.tk.indexOf(id)>=0; }).reduce(function(n,b){ return n+bc(b); },0); }
function trips(){ return S().raw('trips').filter(function(t){ return !t.deleted; }); }
/* B5 (1.14.118): ώρες εξόδων από μια ημερομηνία (όλες οι έξοδοι, όχι μόνο με αυτό το κομμάτι: δεν γράφεται ποιο μουλινέ ήταν στο νερό) */
function hrsSince(since){ return Math.round(trips().filter(function(t){ return (t.date||'')>=since&&t.startMs&&t.endMs>t.startMs; }).reduce(function(a,t){ return a+Math.min(24,(t.endMs-t.startMs)/3600000); },0)); }
/* B5: δικό σου διάστημα συντήρησης/αλλαγής (mi:{f:ψάρια,h:ώρες}), αλλιώς οι προεπιλογές */
function miOf(it){ var m=it&&it.mi||{}; return {f:+m.f>0?+m.f:null,h:+m.h>0?+m.h:null}; }
B.tkHrsSince=hrsSince;
/* m-tk-form: «Ειδοποίηση όταν μείνουν» ανά κομμάτι (lowAt)· χωρίς τιμή = όπως πριν (≤ 2) */
function lowAt(x){ var n=parseInt(x&&x.lowAt,10); return isNaN(n)?2:n; } /* χωρίς τιμή (παλιά κομμάτια) = 2 · −1 = χωρίς ειδοποίηση (νέα κομμάτια με κενό, ChatGPT P1) */
function isLow(x){ var t=lowAt(x); return !!x&&t>=0&&countable(x)&&x.qty!=null&&+x.qty<=t; }
function remind(){ var out={low:[],svc:[],nodate:[]}, td=today(), tr=trips();
  items().forEach(function(it){
    if(isLow(it)) out.low.push(it);
    if(it.type==='reel'){ if(it.svc){ var sd=days(it.svc,td), fz=fishWith(it.id,it.svc), mi=miOf(it), hz=mi.h?hrsSince(it.svc):0; if(sd>90||fz>=(mi.f||FISH_LIM.reel)||(mi.h&&hz>=mi.h)) out.svc.push({it:it,txt:T('Συντηρήθηκε πριν ','Serviced ')+sd+T(' ημέρες',' days ago')+(fz?' · '+fz+T(' ψάρια από τότε',' fish since'):'')+(mi.h?' · '+hz+T(' ώρες εξόδων',' trip hours'):''),act:'svc'}); } else out.nodate.push(it); }
    if((it.type==='line'||it.type==='leader')&&it.since){ var nd=days(it.since,td), nt=tr.filter(function(x){ return (x.date||'')>=it.since; }).length, f2=fishWith(it.id,it.since), mi2=miOf(it), h2=mi2.h?hrsSince(it.since):0, old=(it.type==='leader'?(nd>60||nt>15||f2>=(mi2.f||FISH_LIM.leader)):(nd>180||f2>=(mi2.f||FISH_LIM.line)))||(mi2.h&&h2>=mi2.h);
      if(old) out.svc.push({it:it,txt:T('Από την αλλαγή: ','Since change: ')+nd+T(' ημέρες · ',' days · ')+nt+T(' έξοδοι',' trips')+(f2?' · '+f2+T(' ψάρια',' fish'):''),act:'chg'}); } });
  return out; }
B.tkRemind=function(){ return remind(); }; /* B5: για τα tests */
function remCount(){ try{ var r=remind(); return r.low.length+r.svc.length; }catch(e){ return 0; } }
B.tackleRemCount=remCount;
/* m-tk-stock-c1: η λίστα αγορών ζει σε εγγραφές stock (B.tkShop στο tackle-core.js)· το alkyon-tk-shop κρατά μόνο αντίγραφο για παλιές εκδόσεις */
var shC=null; /* ένα υπολογισμό ανά σχεδίαση: η κάρτα, το φύλλο και η καρτέλα ρωτούν πολλές φορές */
function shop(){ var SH=B.tkShop; if(!SH) return []; if(shC) return shC; shC=SH.lines().map(function(g){ return {id:g.id,t:g.txt,d:g.closed,g:g}; }); setTimeout(function(){ shC=null; },0); return shC; }

/* ---------- φωτογραφίες ---------- */
var urls={};
/* 30/11/2026: φωτογραφία του κατασκευαστή από τη βιβλιοθήκη, μόνο όπου υπάρχει γραπτή άδεια (σήμερα μόνο DTD).
   Μπαίνει μόνο όταν ο χρήστης δεν έχει δική του φωτογραφία. Αρχεία στο ../img/tackle/, φορτώνουν όταν χρειάζονται. */
function libImg(x){ return x&&typeof x.img==='string'&&(/^dtd\/(c\/)?[a-z0-9-]+\.webp$/.test(x.img)||/^kz\/[a-z0-9-]+\.webp$|^(misaki|fishus)\/(c\/)?[a-z0-9-]+\.webp$|^yuki\/(c\/)?[a-z0-9-]+\.webp$/.test(x.img))?'../img/tackle/'+x.img:null; } /* 2/12/2026: και KZ Lures (άδεια)· και Yuki (ArtFishing 30/11) */
/* 1.14.115 (Dinos 1/12): χρώματα του κατασκευαστή· ονόματα από τα υπομνήματα του DTD_2026.pdf (κωδικοί χωρίς υπόμνημα, π.χ. SM, CR, KI: «χρώμα SM») (πεδίο cols της βιβλιοθήκης, «B*,G,R*»· * = φωτογραφία χρώματος DTD από τον κατάλογο).
   Ονόματα στη γλώσσα της εφαρμογής, ώστε το «Χρώμα» να το καταλαβαίνουν η φωνή και το «Τι μου δουλεύει» (lure.js colorKeys). */
var COLN={B:T('μπλε','blue'),G:T('πράσινο','green'),R:T('κόκκινο','red'),O:T('πορτοκαλί','orange'),P:T('ροζ','pink'),Y:T('κίτρινο','yellow'),BK:T('μαύρο','black'),W:T('άσπρο','white'),
  BN:T('καφέ','brown'),DG:T('σκούρο πράσινο','dark green'),FG:T('λαχανί','fluo green'),GY:T('πράσινο/κίτρινο','green/yellow'),YR:T('κίτρινο/κόκκινο','yellow/red'),RW:T('ουράνιο τόξο','rainbow'),
  RH:T('κόκκινο κεφάλι','red head'),OH:T('πορτοκαλί κεφάλι','orange head'),PH:T('ροζ κεφάλι','pink head'),YH:T('κίτρινο κεφάλι','yellow head'),GH:T('πράσινο κεφάλι','green head'),
  BH:T('μπλε κεφάλι','blue head'),PL:T('μαργαριταρένιο','pearl'),PW:T('άσπρο μαργαριταρένιο','pearl white'),RP:T('κόκκινο μαργαριταρένιο','red pearl'),BP:T('μπλε μαργαριταρένιο','blue pearl'),
  OG:T('πορτοκαλί/χρυσό','orange/gold'),BG:T('μπλε/χρυσό','blue/gold'),RG:T('κόκκινο/χρυσό','red/gold'),FO:T('φλογερό πορτοκαλί','fire orange'),OY:T('πορτοκαλί/κίτρινο','orange/yellow'),
  WR:T('άσπρο/κόκκινο','white/red'),BR:T('μαύρο/κόκκινο','black/red'),BW:T('μαύρο/άσπρο','black/white'),FB:T('ολόμαυρο','full black'),AB:T('γαλάζιο','azure blue'),K:T('χακί','khaki'),
  H:T('μελί','honey'),OL:T('πετρόλ (oil)','oil'),RA:T('κόκκινο βέλος','red arrow'),RS:T('κόκκινες ρίγες','red stripes'),RT:T('κόκκινη ταινία','red tape'),TW:T('διάφανο άσπρο','transparent white'),
  TB:T('διάφανο μπλε','transparent blue'),TM:T('διάφανο (κέφαλος)','transparent mullet'),TS:T('διάφανο (αθερίνα)','transparent smelt'),S:T('φυσικό (σαρδέλα)','natural (sardine)'),
  NP:T('φυσικό (σαρδέλα)','natural (pilchard)'),NS:T('φυσικό (αθερίνα)','natural (smelt)'),ST:T('φυσικό (αθερίνα)','natural (smelt)'),M:T('φυσικό (σκουμπρί)','natural (mackerel)'),
  NM:T('φυσικό (σκουμπρί)','natural (mackerel)'),SR:T('φυσικό (σκουμπρί)','natural (scomber)'),SG:T('φυσικό (σαυρίδι, πράσινο)','natural (scad, green)'),
  SH:T('φυσικό (σαυρίδι, μελί)','natural (scad, honey)'),SO:T('φυσικό (σαργός)','natural (sargo)'),SF:T('φυσικό (σαργός ζωνωτός)','natural (two-banded bream)'),
  OR:T('φυσικό (τσιπούρα)','natural (gilthead bream)'),PO:T('φυσικό (φαγκρί)','natural (pagrus)'),T:T('φυσικό (μπαρμπούνι)','natural (red mullet)'),MT:T('φυσικό (κέφαλος)','natural (mullet)'),
  BO:T('φυσικό (παλαμίδα)','natural (bonito)'),YT:T('φυσικό (τόνος κιτρινοπτερύγιος)','natural (yellowfin tuna)'),BT:T('φυσικό (τόνος)','natural (bluefin tuna)'),
  TU:T('φυσικό (τόνος)','natural (tuna)'),WO:T('φυσικό (wahoo)','natural (wahoo)'),BA:T('φυσικό (λούτσος)','natural (barracuda)'),PC:T('φυσικό (πέρκα)','natural (painted comber)'),
  NC:T('φυσικό (χάνος)','natural (comber)'),C:T('φυσικό (καλογριά)','natural (damselfish)'),OM:T('φυσικό (μελανούρι)','natural (saddled bream)'),DX:T('φυσικό (συναγρίδα)','natural (dentex)'),
  PB:T('φυσικό (μαρίδα, μπλε)','natural (picarel, blue)'),PG:T('φυσικό (μαρίδα, πράσινο)','natural (picarel, green)'),NW:T('φυσικό (δράκαινα)','natural (weever)'),
  KZ:T('φυσικό (γύλος)','natural (rainbow wrasse)'),FP:T('φωσφοριζέ ροζ','fluo pink'),LK:T('φυσικό (χειλού)','natural (peacock wrasse)')};
/* 2/12/2026: ονόματα χρωμάτων Misaki ανά σειρά (οι κωδικοί διαφέρουν από σειρά σε σειρά, π.χ. GS)· μόνο όσα φαίνονται καθαρά στις φωτογραφίες του καταλόγου */
var MG=T('πράσινο','green'), MO=T('πορτοκαλί','orange'), MP=T('ροζ','pink'), MY=T('κίτρινο','yellow'), MB=T('μπλε','blue'), MR=T('κόκκινο','red');
var MSUN={IG:MG,IO:MO,IP:MP,IY:MY,RB:MB,RG:MG,RO:MO,RP:MP}, MKAN={GG:T('πράσινο (glow)','green (glow)'),OG:T('πορτοκαλί-χρυσό','orange-gold'),PG:T('ροζ-χρυσό','pink-gold'),PKS:T('ροζ ριγέ','pink stripes'),PST:T('μωβ ριγέ','purple stripes'),RW:T('ουράνιο τόξο','rainbow')};
var MCOLN={'egi-tune-sunao':MSUN,'egi-tune-shallow-sunao':MSUN,'egi-tune-shallow-sunao-iwashi':MSUN,'egi-tune-shallow-seitaiika':{G:MG,P:MP,R:MR},
  'ebi-kaji-redhead-stripe':{RHB:T('κόκκινο κεφάλι, μπλε','red head, blue'),RHG:T('κόκκινο κεφάλι, πράσινο','red head, green'),RHO:T('κόκκινο κεφάλι, πορτοκαλί','red head, orange'),RHP:T('κόκκινο κεφάλι, ροζ','red head, pink'),RHR:T('κόκκινο κεφάλι, κόκκινο','red head, red'),
    STG:T('τίγρης, πράσινο','tiger stripes, green'),STO:T('τίγρης, πορτοκαλί','tiger stripes, orange'),STP:T('τίγρης, ροζ','tiger stripes, pink'),STY:T('τίγρης, κίτρινο','tiger stripes, yellow')},
  'egi-tune-kaname':MKAN,'ebi-kaji-kaname':MKAN,'ebi-madani':MKAN,'squid-minnow':{LC:T('λάιμ','lime'),MA:T('σκουμπρί','mackerel'),PS:T('ροζ','pink')}};
function colList(d){ var m=d&&typeof d.cols==='string'?d.cols:'', sid=d&&(/^(dtd)\/(\d+|cat-[a-z0-9-]+)\.webp$/.exec(d.img||'')||/^(misaki|fishus|yuki)\/([a-z0-9-]+)\.webp$/.exec(d.img||'')), CN={}; if(d&&typeof d.cn==='string') d.cn.split('|').forEach(function(x){ var p=x.split('='); if(p[1]) CN[p[0]]=p[1]; }); return m?m.split(',').map(function(c){ var ph=/\*$/.test(c); c=c.replace('*','');
  /* 2/12/2026: και Misaki (φωτογραφία ανά χρώμα από τον κατάλογο)· τα ονόματα COLN είναι της DTD, στη Misaki μένει ο κωδικός */
  return {c:c,n:CN[c]||(sid&&sid[1]==='dtd'&&COLN[c])||(sid&&sid[1]==='misaki'&&MCOLN[sid[2]]&&MCOLN[sid[2]][c])||(!sid&&COLN[c])||T('χρώμα ','colour ')+c,img:ph&&sid?sid[1]+'/c/'+sid[2]+'-'+c.toLowerCase()+'.webp':null}; }):[]; }
function libCredit(x){ var i=x&&x.img||''; return /^dtd\//.test(i)?'DTD':/^kz\//.test(i)?'KZ Lures':/^misaki\//.test(i)?'Misaki':/^fishus\//.test(i)?'Fishus':/^yuki\//.test(i)?'Yuki':''; }
function thumb(id){ var k='tk-'+id; if(urls[k]) return Promise.resolve(urls[k]); return S().Photos.get(k).then(function(bl){ if(!bl) return null; urls[k]=URL.createObjectURL(bl); return urls[k]; }).catch(function(){ return null; }); }

/* m-tk-sinker (Dinos 22/12): βάρος g και στο Βαρίδι / Φελλό· «σαλαγκιά» = τριπλό αγκίστρι (treble) */
var WACC={sinker:1,float:1};
function hasW(type,kind){ return type==='lure'||(type==='acc'&&!!WACC[kind]); }
function isTreble(it){ return !!it&&it.type==='hook'&&/treble|triple|τριπλ|σαλαγκ|σαλαγγ|τριαγκ/i.test([it.name,it.brand,it.spec].join(' ')); }
function tkHay(it){ var a=[]; (it.w||[]).forEach(function(g){ var v2=String(Math.round(g*10)/10), v=v2.replace('.',','); [v,v2].forEach(function(x){ a.push(x+'g',x+' g',x+'γρ',x+' γρ',x+'gr'); }); if(Wu()==='oz'){ var o=String(W(g)); a.push(o+'oz',o+' oz',o.replace('.',',')+' oz'); } }); /* agent P2: τα g από τα γραμμάρια, όχι από τη μονάδα οθόνης */
  if(it.kind) a.push(kname(it.kind)); if(it.type==='acc') a=a.concat(acShHay(it)); if(it.type==='acc'&&(it.cl||it.cl2||it.glow)) a.push(acSeg(it,false),acSeg(it,true),acColor(it,false),acColor(it,true)); /* m-tk-acccol: και το 2ο χρώμα, και στις δύο γλώσσες */ if(isTreble(it)) a.push('σαλαγκιά σαλαγκια σαλαγκιές σαλαγκιες σαλαγγιά σαλαγγια σαλαγγιές σαλαγγιες τριπλό τριπλο τριαγκιστρο τριαγκιστρα treble'); return a.join(' '); }
/* m-tk-hooksz (Dinos 23/12 21:09 / 21:12 «Β»): μεγέθη αγκιστριών. «1», «#1», «No.1» = ίδιο (#1)· «1/0» διαφορετικό.
   Σειρά ψαρά: #14 → #1 → 1/0 → 10/0· ό,τι δεν είναι αριθμός (M, L) στο τέλος. */
function hzCanon(z){ z=String(z==null?'':z).trim(); var m=z.match(/^(?:#|no\.?\s*|n[°º]\s*)?\s*(\d{1,2})\s*\/\s*0$/i); if(m) return (+m[1])+'/0'; m=z.match(/^(?:#|no\.?\s*|n[°º]\s*)?\s*(\d{1,2})$/i); if(m) return '#'+(+m[1]); return z.slice(0,12); }
function hzOrd(z){ var c=hzCanon(z), m=c.match(/^(\d+)\/0$/); if(m) return +m[1]; m=c.match(/^#(\d+)$/); if(m) return -(+m[1]); return 1000; }
function hzSort(a){ return a.slice().sort(function(x,y){ return (hzOrd(x)-hzOrd(y))||String(x).localeCompare(String(y)); }); }
var HZ_DEF=['#8','#6','#4','#2','#1','1/0','2/0','3/0','4/0','5/0','6/0','8/0'];
/* «Μοντέλο · 2/0» → «Μοντέλο» (μόνο όταν η κατάληξη είναι μέγεθος αγκιστριού) */
function hzSplit(n){ var t=String(n||''), m=t.match(/^(.*\S)\s*·\s*((?:#|no\.?\s*)?\d{1,2}(?:\s*\/\s*0)?)$/i)||t.match(/^(.*\S)\s+((?:#|no\.?\s*)\d{1,2}|\d{1,2}\s*\/\s*0)$/i); return m?[m[1],hzCanon(m[2])]:[t,'']; } /* agent P1: η Βιβλιοθήκη γράφει «BKK … SS 2/0» χωρίς «·»· σκέτος αριθμός μόνο μετά από «·» */
function hzBase(n){ return hzSplit(n)[0]; }
function hzSuf(n){ return hzSplit(n)[1]; }
function hzName(b,z){ var sf=' · '+z; return String(b||'').slice(0,Math.max(1,120-sf.length))+sf; } /* ChatGPT P2: η κατάληξη μεγέθους δεν κόβεται ποτέ */
function hzRef(id){ try{ if(bites().some(function(b){ return (b.tk||[]).indexOf(id)>=0; })) return true; if(items().some(function(x){ return x.type==='set'&&(x.members||[]).indexOf(id)>=0; })) return true; return S().raw('stock').some(function(x){ return !x.deleted&&(x.ref===id||x.tk===id); }); }catch(e){ return true; } } /* ChatGPT P1: κάτι δείχνει ήδη σε αυτό (ψάρι, σετ, 📌, κίνηση) → η Αναίρεση δεν το σβήνει */
function hzOne(x){ return x&&x.type==='hook'&&Array.isArray(x.sz)&&x.sz.length===1?hzCanon(x.sz[0]):''; }
if(typeof B!=='undefined') B.tkHz={canon:hzCanon,ord:hzOrd,sort:hzSort,base:hzBase,suf:hzSuf,DEF:HZ_DEF}; /* για τα tests */
/* m-tk-lurewt: τεχνητό ανά βάρος («Μοντέλο · Χρώμα · 80 g»)· η κατάληξη βάρους δεν κόβεται ποτέ */
var LW_SUF=/\s·\s\d+(?:[.,]\d+)?\s?(?:g|oz)$/i;
var LW_SUFA=/\s(?:·\s)?\d+(?:[.,]\d+)?\s?(?:g|oz)$/i; /* m-tk-p2fix (agent P0): μόνο για αξεσουάρ· στα τεχνητά το «27 g» είναι μέρος του ονόματος του μοντέλου */
function lwStrip(n){ return String(n||'').replace(LW_SUF,'').trim(); }
function lwName(n,suf){ var b=lwStrip(n); suf=' · '+suf; return (b.slice(0,Math.max(1,120-suf.length))+suf).trim(); }
function lwStripA(n){ return String(n||'').replace(LW_SUFA,'').trim(); }
function lwNameA(n,suf){ var b=lwStripA(n); suf=' · '+suf; return (b.slice(0,Math.max(1,120-suf.length))+suf).trim(); } /* «Οβίδα 80 g» + 100 g → «Οβίδα · 100 g» */
/* m-tk-acccol (Μ7.38 · Dinos 25/12/2026 06:23, brief v3 + v3.1): χρώμα 1 ή 2 και «φωσφοριζέ» στα αξεσουάρ. Δύο ΣΤΑΘΕΡΕΣ θέσεις: cl (φελλός = κορυφή, βαρίδι = χρώμα), cl2 (σώμα / μύτη).
   Τιμές: κλειδί παλέτας, 'lead' (άβαφο μολύβι, μόνο στο cl του βαριδιού), '=κείμενο' («Άλλο…», ως 24 χαρακτήρες), κενό. Το color («κίτρινο/μαύρο») ξαναφτιάχνεται πάντα από αυτά. */
var AC_KIND={float:1,sinker:1,beads:1,led:1,other:1}, AC_GLOW={float:1,sinker:1,beads:1};
var AC_N={pink:['ροζ','pink'],orange:['πορτοκαλί','orange'],red:['κόκκινο','red'],purple:['μωβ','purple'],blue:['μπλε','blue'],green:['πράσινο','green'],chart:['λαχανί','chartreuse'],yellow:['κίτρινο','yellow'],white:['άσπρο','white'],natural:['φυσικό','natural'],brown:['καφέ','brown'],black:['μαύρο','black'],silver:['ασημί','silver'],gold:['χρυσό','gold'],holo:['holo','holo'],clear:['διάφανο','clear'],lead:['άβαφο','unpainted']};
var AC_PAL=['pink','orange','red','purple','blue','green','chart','yellow','white','natural','brown','black','silver','gold','holo','clear']; /* η παλέτα των τεχνητών χωρίς το «φωσφοριζέ» (είναι ο διακόπτης) */
function acOn(type,kind){ return type==='acc'&&!!AC_KIND[kind]; }
function acTxt(t){ return String(t==null?'':t).replace(/[·\/|]/g,' ').replace(/\s+/g,' ').trim().slice(0,24); }
function acNorm(v){ v=String(v==null?'':v); if(v.charAt(0)==='='){ var t=acTxt(v.slice(1)); return t?'='+t:''; } return AC_N[v]?v:''; }
function acLab(v,en){ v=acNorm(v); return !v?'':v.charAt(0)==='='?v.slice(1):AC_N[v][en?1:0]; }
function acPart(kind,en){ return kind==='float'?(en?'body':'σώμα'):kind==='sinker'?(en?'tip':'μύτη'):''; }
function acCl(x){ var k=x&&x.kind, c1=acNorm(x&&x.cl), c2=acNorm(x&&x.cl2); if(!acOn('acc',k)) return ['','',false]; if(c1==='lead'&&k!=='sinker') c1=''; if(c2==='lead') c2=''; return [c1,c2,!!(x.glow&&AC_GLOW[k])]; }
/* το κομμάτι του ονόματος: «κίτρινο/μαύρο», «κίτρινο», «σώμα: μαύρο», «μύτη: κόκκινο» (χάντρες / φωτάκι / άλλο: σκέτο), «· φωσφοριζέ»· το «άβαφο» δεν γράφεται στο όνομα */
function acSeg(x,en){ var c=acCl(x), k=x&&x.kind, l1=c[0]==='lead'?'':acLab(c[0],en), l2=acLab(c[1],en), a=[], pt=acPart(k,en);
  if(l1&&l2) a.push(l1+'/'+l2); else if(l1) a.push(l1); else if(l2) a.push(pt?pt+': '+l2:l2); if(c[2]) a.push(en?'glow':'φωσφοριζέ'); return a.join(' · '); }
function acColor(x,en){ var c=acCl(x), l1=acLab(c[0],en), l2=acLab(c[1],en); return l1&&l2?l1+'/'+l2:(l1||l2); }
function acCut(b,x){ var hit=false; [acSeg(x,false),acSeg(x,true)].some(function(sg){ if(!sg) return false; var t=' · '+sg; if(b.length>t.length&&b.slice(-t.length).toLowerCase()===t.toLowerCase()){ b=b.slice(0,b.length-t.length).trim(); hit=true; } return hit; }); return [b,hit]; }
/* όνομα: αλλάζει μόνο το ΑΚΡΙΒΕΣ παλιό κομμάτι (από τα αποθηκευμένα πεδία, σε όποια γλώσσα γράφτηκε)· αν ο χρήστης το άλλαξε με το χέρι, το όνομα μένει· το βάρος μένει τελευταίο· κόβεται το μοντέλο, όχι το χρώμα */
function acName(n,nw,old,wt){ n=String(n||'').trim(); var m=wt?n.match(LW_SUFA):null, ws=m?m[0]:'', b=m?n.slice(0,n.length-ws.length).trim():n, seg=acSeg(nw,EN), had=!!(old&&acSeg(old,false)), r=had?acCut(b,old):[b,false];
  if(((old&&old.cln)||had)&&!r[1]) return n; b=r[0]; /* m-tk-accsave (agent P1): δικό του όνομα που έχει ακόμη το ΑΚΡΙΒΕΣ παλιό χρώμα («Float · μπλε») παίρνει το νέο */ /* cln: ο χρήστης έγραψε δικό του όνομα· μένει δικό του και μετά από «Κανένα» → νέο χρώμα (ChatGPT P2) */
  if(seg&&!had){ var rest=b.split(' · ').slice(b.indexOf(' · ')<0?0:1).join(' · ').toLowerCase(); if((' · '+rest+' · ').indexOf(' · '+seg.toLowerCase()+' · ')>=0) seg=''; } /* ChatGPT P2: ολόκληρη η περιγραφή ως κομμάτι· «μαύρο» μέσα στο μοντέλο δεν μετρά */
  var tail=(seg?' · '+seg:'')+ws; return (b.slice(0,Math.max(1,120-tail.length-(wt&&!ws?14:0)))+tail).trim(); }
function acMan(n,old,wt){ if(!old) return false; if(old.cln) return true; if(!acSeg(old,false)) return false; n=String(n||'').trim(); var m=wt?n.match(LW_SUFA):null; return !acCut(m?n.slice(0,n.length-m[0].length).trim():n,old)[1]; }
/* agent δεδομένων P1: αν άλλο κινητό άλλαξε χρώμα όσο η φόρμα ήταν ανοιχτή, η συγχώνευση ανά πεδίο έφερνε νέα cl / cl2 με παλιό όνομα· color και κομμάτι ονόματος ξαναφτιάχνονται από τα τελικά πεδία */
function acRe(x,cands){ var wt=hasW('acc',x.kind), n=String(x.name||'').trim(), m=wt?n.match(LW_SUFA):null, ws=m?m[0]:'', b=m?n.slice(0,n.length-ws.length).trim():n, hit=false, any=false; cands.forEach(function(c){ if(!c||hit) return; if(acSeg(c,false)) any=true; var r=acCut(b,c); if(r[1]){ b=r[0]; hit=true; } });
  var cc=acColor(x,EN); if(cc) x.color=cc; else delete x.color; if((x.cln||any)&&!hit) return x; var sg=acSeg(x,EN), tail=(sg?' · '+sg:'')+ws; x.name=(b.slice(0,Math.max(1,120-tail.length))+tail).trim(); return x; }
function acBase(x){ return acCut(lwStripA(x&&x.name),x||{})[0]; }
/* >>> m-tk-accsave (brief v4, Dinos 26/12/2026 01:35): φελλός, βαρίδι, χάντρες, φωτάκι χωρίς μοντέλο. Το όνομα βγαίνει από είδος, χρώμα, βάρος· «αυτόματο» = η βάση είναι κενή ή η λέξη του είδους (ΕΛ ή EN), χωρίς νέα σημαία στα δεδομένα. */
var AC_WORD={float:['Φελλός','Float'],sinker:['Βαρίδι','Sinker'],beads:['Χάντρες','Beads'],led:['Φωτάκι','LED light']};
/* m-tk-accshape (brief v4, ενότητα 7, Dinos 26/12/2026 01:35): προαιρετικό σχήμα. shp = κλειδί (σταθερό, δεν μετονομάζεται), 'other' ή '=περιγραφή'· διαβάζεται ΜΟΝΟ από acShp(x), πάντα είδος + κλειδί (το pear υπάρχει και στα δύο).
   [κλειδί, πλακίδιο ΕΛ, EN, πλήρες όνομα ΕΛ, EN, λέξεις μόνο για την αναζήτηση]· τα πρώτα 6 φαίνονται, τα υπόλοιπα στα «Περισσότερα». */
var AC_SHP={float:[['oval','Οβάλ','Oval','Φελλός οβάλ','Oval float',''],['round','Στρογγυλός','Round','Φελλός στρογγυλός','Round float','μπάλα ball'],['cigar','Μακρόστενος','Cigar','Φελλός μακρόστενος','Cigar float','πούρο'],['pear','Ανάποδη σταγόνα','Pear','Φελλός ανάποδη σταγόνα','Pear float','αχλάδι'],['stick','Stick','Stick','Φελλός stick','Stick float','στικ μολύβι pencil'],['bubble','Μπουλντό','Bubble float','Μπουλντό','Bubble float','buldo μπούλντο φελλός'],
    ['bombarda','Μπομπάρδα','Bombarda','Μπομπάρδα','Bombarda','φελλός float'],['waggler','Εγγλέζικος (waggler)','Waggler','Φελλός εγγλέζικος','Waggler float','εγγλέζικο waggler'],['other','Άλλο','Other','','','']],
  sinker:[['egg','Ελιά (περαστή)','Egg','Βαρίδι ελιά','Egg sinker',''],['split','Σχιστά μολυβάκια','Split shot','Σχιστά μολυβάκια','Split shot','σκάγια βαρίδι sinker'],['bell','Καμπάνα','Bell','Βαρίδι καμπάνα','Bell sinker',''],['pear','Αχλάδι','Pear (bank)','Βαρίδι αχλάδι','Pear sinker','σταγόνα bank'],['pyramid','Πυραμίδα','Pyramid','Βαρίδι πυραμίδα','Pyramid sinker',''],['ball','Σφαιρικό','Ball','Βαρίδι σφαιρικό','Ball sinker','μπίλια'],
    ['bomb','Οβίδα','Bomb','Βαρίδι οβίδα','Bomb sinker',''],['grip','Άγκυρα (με σύρματα)','Grip (sputnik)','Βαρίδι άγκυρα','Grip sinker','sputnik σύρματα'],['hex','Εξάγωνο','Hexagonal','Βαρίδι εξάγωνο','Hexagonal sinker',''],['diamond','Diamond','Diamond','Βαρίδι diamond','Diamond sinker','διαμάντι ρόμβος rhombus'],['torpedo','Τορπίλη','Torpedo','Βαρίδι τορπίλη','Torpedo sinker',''],['flat','Πλακέ','Flat (no-roll)','Βαρίδι πλακέ','Flat sinker','επίπεδο'],['other','Άλλο','Other','','','']]};
function acShR(k,v){ var L=AC_SHP.hasOwnProperty(k)?AC_SHP[k]:[]; for(var i=0;i<L.length;i++) if(L[i][0]===v) return L[i]; return null; }
function acShp(x){ var k=x&&x.kind, v=x&&x.shp; if(!v||!AC_SHP.hasOwnProperty(k)) return ''; v=String(v); if(v.charAt(0)==='='){ var t=acTxt(v.slice(1)); return t?'='+t:'other'; } return acShR(k,v)?v:''; }
function acShL(x,en){ var v=acShp(x), q; if(!v||v==='other') return ''; if(v.charAt(0)==='=') return v.slice(1); q=acShR(x.kind,v); return q[en?2:1]; } /* ετικέτα (πλακίδιο, 2η γραμμή) */
function acFW(x,en){ var w=acWord(x&&x.kind,en), v=acShp(x); if(!w||!v||v==='other') return w; return v.charAt(0)==='='?w+' '+v.slice(1):acShR(x.kind,v)[en?4:3]; } /* η λέξη του αυτόματου ονόματος: «Φελλός μακρόστενος» */
/* δύο κινητά: το σχήμα ανήκει στο είδος για το οποίο διαλέχτηκε («pear» φελλού δεν γίνεται «αχλάδι» βαριδιού) */
function acShOf(x){ var v=acShp(x); if(v||!x||!AC_SHP.hasOwnProperty(x.kind)) return v; var b=acLow(acBase(x)), L=AC_SHP[x.kind]; for(var i=0;i<L.length;i++) if(L[i][3]&&(b===acLow(L[i][3])||b===acLow(L[i][4]))) return L[i][0]; return ''; } /* μόνο για το «Έχεις ήδη»: παλιό «Βαρίδι ελιά · 40 g» χωρίς shp */
function shFin(e,o,m){ if(o.shp&&o.kind!==e.kind&&m.kind===o.kind) m.shp=o.shp; return m; } /* ίδιο κλειδί σε νέο είδος («pear» → «pear») δεν φαίνεται ως αλλαγή στο tkMerge3 */
function shClash(e,o,cur,m){ if(!m||!m.shp) return false; var mine=String(o.shp||'')!==String(e.shp||'')||!!(o.shp&&o.kind!==e.kind), from=mine?o.kind:(cur?cur.kind:o.kind); return String(from||'')!==String(m.kind||''); }
function acShHay(x){ var v=acShp(x), q=v?acShR(x.kind,v):null; return (x.kind==='sinker'?['μολύβι','μολύβια']:[]).concat(q?[q[1],q[2],q[3],q[4],q[5]]:v?[v.slice(1)]:[]); }
function acWord(k,en){ var w=AC_WORD.hasOwnProperty(k)?AC_WORD[k]:null; return w?w[en?1:0]:''; }
function acLow(t){ return String(t||'').trim().toLowerCase(); }
function acWIs(b,x){ b=acLow(b); if(!b||!acWord(x&&x.kind)) return 0; return (b===acLow(acWord(x.kind,false))||b===acLow(acFW(x,false))?1:0)|(b===acLow(acWord(x.kind,true))||b===acLow(acFW(x,true))?2:0); } /* 1 = ελληνική λέξη, 2 = αγγλική· σκέτο είδος ή είδος με το ΔΙΚΟ του σχήμα («Βαρίδι ελιά» χωρίς shp το έγραψε ο χρήστης) */
/* «Βαρίδι 100 g» με w 80: το κείμενο λέει κάτι άλλο από το πεδίο· δεν ξαναχτίζεται, για να μη χαθεί σιωπηλά (agent δεδομένων) */
function acWOff(x){ if(!Array.isArray(x.w)||x.w.length!==1) return false; var m=String(x.name||'').match(LW_SUFA); if(!m) return false; var v=parseFloat(m[0].replace(/^[^\d]*/,'').replace(',','.')), oz=/oz$/i.test(m[0]), g=oz?v*28.3495:v; return Math.abs(g-x.w[0])>Math.max(oz?0.15:0.06,x.w[0]*0.02); }
function acIsAuto(x){ if(!x||!acWord(x.kind)||x.cln||acWOff(x)) return false; var b=acBase(x); return !b||!!acWIs(b,x); }
/* n = ό,τι γράφει το πεδίο, nw = νέο είδος και χρώματα, old = η παλιά εγγραφή. auto: ξαναχτίζεται ολόκληρο· own: ο χρήστης έγραψε ο ίδιος τη λέξη της ΑΛΛΗΣ γλώσσας (ChatGPT P1)· need: το νέο είδος θέλει μοντέλο και το πεδίο έχει ακόμη το παλιό αυτόματο όνομα */
function acPlan(n,nw,old){ n=String(n||'').trim(); var R={auto:false,own:false,need:false,model:false}, w=acWord(nw.kind), oa=!!old&&acIsAuto(old), same=!!old&&n===String(old.name||'').trim(), ob=old?acBase(old):'';
  if(!n){ R.auto=!!w; R.need=!w; return R; }
  var b=lwStripA(n), c=old?acCut(b,old):[b,false]; b=(c[1]?c:acCut(b,nw))[0]; var ko=old?acWIs(b,old):0, kn=acWIs(b,nw);
  if(same||(oa&&(ko||kn)&&acLow(b)===acLow(ob))){ R.auto=oa&&!!w; R.need=oa&&!w; return R; }
  var me=EN?2:1; if((ko|kn)&me){ R.auto=!!w; R.need=!w; } else { if(kn) R.own=true; R.model=oa; } return R; } /* model: δικό του όνομα πάνω σε αυτόματο = σαν νέο κομμάτι, με χρώμα και βάρος */
function acModel(n,nw,old,suf){ n=String(n||'').trim(); var b=acCut(lwStripA(n),old), ow=n.match(LW_SUFA), on=String(old.name||'').match(LW_SUFA), gone=!suf&&ow&&on&&ow[0]===on[0]&&Array.isArray(old.w)&&old.w.length===1, m=b[1]?b[0]+(ow&&!gone?ow[0]:''):gone?lwStripA(n):n; m=acName(m,nw,null,true); /* το βάρος που βγήκε δεν μένει στο όνομα */ return suf?lwNameA(m,suf):m; }
function acBuild(x,suf){ var n=acName(acFW(x,EN),x,null,false); return suf?lwNameA(n,suf):n; }
/* η κατάληξη βάρους: ένα βάρος στα πεδία → αυτό· αλλιώς ό,τι βάρος έγραφε το κείμενο («Βαρίδι 5 g» χωρίς w), εκτός αν ερχόταν από βάρος που βγήκε */
function acSuf(w,n,old,txt,kind){ if(Array.isArray(w)&&w.length===1) return txt(+w[0]); if(old&&((Array.isArray(old.w)&&old.w.length===1)||(old.kind!==kind&&!hasW('acc',kind)))) return ''; var m=String(n||(old&&old.name)||'').match(LW_SUFA); return m?m[0].replace(/^\s(?:·\s)?/,''):''; }
/* <<< m-tk-accsave */
function acSig(x){ var c=acCl(x||{}); if(!acPart(x&&x.kind)&&!c[0]&&c[1]){ c[0]=c[1]; c[1]=''; } /* χάντρες / φωτάκι / άλλο: ένα μόνο χρώμα είναι το ίδιο σε όποια θέση (ChatGPT) */ return [c[0],c[1],c[2]?1:0].join('|').toLowerCase(); }
function acHex(v){ v=acNorm(v); if(v==='lead') return '#8a9097'; var P=(B.lure&&B.lure.PAL)||[]; for(var i=0;i<P.length;i++) if(P[i][0]===v) return P[i][2]; return ''; }
function acDot(x){ var c=acCl(x); if(!c[0]&&!c[1]) return null; var a=acHex(c[0]), b2=acHex(c[1]), d=h('span',{class:'tkacd'+(c[0]&&c[1]?' two':''),title:acColor(x,EN),'aria-hidden':'true'}); if(c[0]&&c[1]){ d.append(h('i',{style:{background:a||'transparent'}}),h('i',{style:{background:b2||'transparent'}})); } else d.append(h('i',{style:{background:(c[0]?a:b2)||'transparent'}})); return d; }
function tkMd(x,mdl){ var b=h('b',{text:mdl,class:'tkmd'}), d=x&&x.type==='acc'?acDot(x):null; if(d) b.prepend(d); return b; }
if(typeof B!=='undefined') B.tkAc={on:acOn,norm:acNorm,seg:acSeg,color:acColor,name:acName,base:acBase,sig:acSig,shp:acShp,shL:acShL,SHP:AC_SHP,fw:acFW,word:acWord,isAuto:acIsAuto,plan:acPlan,build:acBuild,model:acModel,suf:acSuf,PAL:AC_PAL,N:AC_N}; /* για τα tests */
function lwNum(v){ var x=parseFloat(String(v==null?'':v).trim().replace(',','.')); return isFinite(x)?x:NaN; } /* «3,5» = «3.5» (ChatGPT P2) */
if(typeof B!=='undefined') B.tkLw={SUF:LW_SUF,strip:lwStrip,name:lwName,num:lwNum,stripA:lwStripA,nameA:lwNameA}; /* για τα tests */
/* ---------- λίστα ---------- */
function meta(it,mem){ var m=[]; if(isPG(it.type)) return pgMeta(it); if(it.brand) m.push(it.brand); if(it.type==='acc'&&it.shp&&!acIsAuto(it)&&acShL(it,EN)) m.push(acShL(it,EN)); /* m-tk-accshape: με δικό σου μοντέλο το σχήμα φαίνεται στη 2η γραμμή */ if(it.spec) m.push(B.tkDec(elSpec(B.tkUnits.specText(it.spec,it.type)))); /* m-tk-fix 7: δεκαδικό κόμμα στην οθόνη */ if(it.qty!=null&&it.type!=='set') m.push((it.type==='line'||it.type==='leader')?Lm(it.qty)+' '+Lu():'×'+it.qty);
  if(it.type==='rod'){ if(it.len>0&&!(lenOf(it.spec)&&Math.abs(it.len-lenOf(it.spec))<0.01)) m.splice(it.brand?1:0,0,B.tkDec(Lr(it.len)+' '+Ru())); if(it.lw) m.push(frd(wr(it.lw))+' '+Wu()); if(it.pe) m.push(B.tkDec('PE '+frd(it.pe))); if(it.act&&ACTS.indexOf(it.act)>=0) m.push(it.act); if(it.tech&&tech(it.tech)) m.push(tech(it.tech)[1]); }
  if(it.type==='reel'){ if(it.hand) m.push(it.hand==='L'?T('Αριστερό χέρι','Left-hand'):T('Δεξί χέρι','Right-hand')); if(it.drag) m.push('drag '+D(it.drag)+' '+Du()); if(it.cap&&it.cap.length) m.push(it.cap.map(function(c){ return 'PE '+c[0]+' – '+Lm(c[1])+' '+Lu(); }).join(' · ')); }
  if(it.type==='gun'){ if(it.glen) m.push(it.glen+' cm'); if(it.gk) m.push(kn2(GUNK,it.gk)); }
  if(it.type==='float'){ if(it.fk) m.push(kn2(FLTK,it.fk)); if(it.frope) m.push(T('σχοινί ','line ')+it.frope+' m'); }
  if(isTreble(it)&&!EN&&!/σαλαγκ/i.test(it.name||'')) m.push('Σαλαγκιά');
  if(it.w&&it.w.length) m.push(it.w.map(W).join('/')+' '+Wu()); if(it.kind) m.push(kname(it.kind)); if(it.color&&!(it.type==='acc'&&(it.cl||it.cl2))) m.push(it.color); /* m-tk-acccol: το χρώμα του αξεσουάρ είναι ήδη στο όνομα και στην κουκκίδα */ if(it.type==='hook'&&it.sz&&it.sz.length===1) m.unshift(hzCanon(it.sz[0])); else if(it.sz&&it.sz.length) m.push(it.sz.join(', ')); /* m-tk-hooksz (ψαράς P0): το μέγεθος πρώτο στη 2η γραμμή, να φαίνεται και όταν κόβεται το όνομα στα 360 */ if(it.type==='hook'&&it.qty==null) m.push('?'); /* «δεν μετράω» (mockup) */ if(it.cord) m.push(it.cord);
  if(it.water==='sea') m.push(T('θάλασσα','sea')); else if(it.water==='fresh') m.push(T('γλυκό νερό','fresh water'));
  if(it.type==='set') m.unshift(mem.length?mem.map(function(x){ return x.name||'—'; }).join(' + '):T('Κανένα στοιχείο','No items'));
  return m.join(' · '); }
/* m-tk-formsafe T9: μάρκες της Βιβλιοθήκης με πάνω από μία λέξη. Χωρίς αυτές το «KZ Lures BR200» κοβόταν σε «KZ» + «Lures BR200 BR200» (το test ζητά να είναι όλες εδώ) */
var BR2=['Abu Garcia','Savage Gear','Major Craft','13 Fishing','Oceanic Team','Real Fisher','Cb One','Pro Trust','Alpha Tackle','Black Cat','Nomad Design','Black Diamond','Eagle Claw','Jigging World','Seafloor Control','Lucky Craft','The Old Fisherman','KZ Lures','Blue Fox','Soul Lures','Strike Pro','Jack Fin','Little Jack','Fishing Toho','Angel Lures','Rage Tackle','Trigger X','Fish Arrow','N.s Black Hole','Spanish Lures','Sea Falcon','Ocean Seals','Mechanic Lures','Top One','Lucky John','Kali Kunnan','Pro Hunter','Red Gill','Ocean Born','Ocean\'s Legacy','Tackle House','Blue Blue','Jigging Pro','Jigging Master','Hearty Rise','Fish Bite','Studio Ocean Mark','Zoga Eye','By Gp Fishing'];
function brHas(t,b){ t=t.toLowerCase(); b=b.toLowerCase(); return t===b||t.indexOf(b+' ')===0; }
/* μάρκα και τίτλος για εμφάνιση (κοινό για λίστα και σετ) */
function tkTitle(x){
  var nm=String(x.name||''), br=x.brand||'', mdl=nm; if(!br){ 
    BR2.concat(BR).some(function(b2){ if(nm.toLowerCase().indexOf(b2.toLowerCase()+' ')===0){ br=b2; return true; } return false; }); }
  /* v31z530: το πεδίο «μάρκα» από τη βιβλιοθήκη έχει συχνά όλο το μοντέλο (π.χ. «Banax Ionix SW 108HBL»).
     Κρατάμε μόνο τη μάρκα (γνωστή ή η πρώτη λέξη) και ό,τι περισσεύει πάει στον τίτλο αν δεν υπάρχει ήδη εκεί. */
  if(br&&br.indexOf(' ')>0){ var fb=br, kb=''; BR2.some(function(b2){ if(brHas(fb,b2)){ kb=fb.slice(0,b2.length); return true; } return false; }); if(!kb) BR.concat(['Banax','Owner','Gamakatsu','Decoy','Mustad','VMC','Ocean Reef']).some(function(b2){ if(fb.toLowerCase().indexOf(b2.toLowerCase())===0){ kb=b2; return true; } return false; }); if(!kb) kb=fb.split(' ')[0];
    var extra=fb.slice(kb.length).trim(); br=kb; if(nm.toLowerCase().indexOf(br.toLowerCase()+' ')===0) mdl=nm.slice(br.length).trim();
    if(extra){ var ew=extra.split(/\s+/)[0].toLowerCase(); if(mdl.toLowerCase().indexOf(ew)<0&&nm.toLowerCase().indexOf(extra.toLowerCase())<0) mdl=extra.replace(/(^|\s)(fluorocarbon|braid(ed)?)(\s.*)?$/i,'').trim()+' '+mdl; } }
  if(br&&mdl===nm&&nm.toLowerCase().indexOf(br.toLowerCase())===0&&nm.length>br.length+1) mdl=nm.slice(br.length).trim();
  if(!br) mdl=mdl.replace(/^(\S{3,}) \1(?= )/i,'$1'); /* «Molix Molix Shad» της Βιβλιοθήκης */
  if(br&&br.length<=3) br=br.toUpperCase();
  return {br:br,mdl:B.tkEN?B.tkEN(mdl):mdl}; }   /* tackle-en: ελληνικές λέξεις του ονόματος στα αγγλικά */
function setMem(it,m){ return (it.members||[]).map(function(i){ return m[i]; }).filter(Boolean); }
/* v31z530: παρατεταμένο πάτημα σε αγκίστρι/τεχνητό: χάθηκε ένα (−1), με αναίρεση */
/* m-tk-stock-b (ChatGPT P2): τεχνητό σε περισσότερα κουτιά → «Από ποιο κουτί;» πριν από το −1 */
function boxesOf(x){ var SK=typeof B!=='undefined'&&B.tkStock; if(!SK||!x||x.type!=='lure') return []; var L=SK.state(x); return Object.keys(L.box).filter(function(k){ return L.box[k]>0; }).map(function(k){ return {k:k,n:L.box[k]}; }); }
function whichBox(x,fn){ var bs=boxesOf(x); if(bs.length<2){ fn(undefined); return; } var sh, b=h('div',{class:'list'});
  bs.forEach(function(o){ b.append(h('button',{type:'button',class:'li tkwhich',onclick:function(){ sh.close(true); fn(o.k); }},h('span',{class:'tx'},h('b',{text:skLabel(o.k,x)}),h('small',{text:'×'+o.n,'aria-label':o.n+T(' τεμάχια',' pcs')})),B.icon('chev'))); });
  sh=B.sheet({title:'−1 '+(x.name||'')+T(' · από ποιο κουτί;',' · from which box?'),stack:true,body:b}); }
function lostOne(x,box){ if(!(countable(x)&&x.qty>0)) return false; if(box===undefined&&boxesOf(x).length>1){ whichBox(x,function(k){ lostOne(x,k||null); }); return true; }
  var bx=box||undefined; if(!bx&&isPlI(x)) bx=B.tkStock.pickBox(x,B.tkStock.state(x),-1); /* c2d-a (agent P1): −1 και Αναίρεση στο ίδιο μέρος */ if(!qtyAdj(x.id,-1,bx)) return false; draw();
  var cx=byId()[x.id]||x; B.toast('−1 '+(cx.name||'')+(bx?' · '+skLabel(bx,cx):'')+(bx&&cx.type==='lure'&&Object.keys(B.tkStock.byBox(cx).n).length>1?T(' · μένουν ',' · ')+(B.tkStock.byBox(cx).n[bx==='-'?(cx.boxId?'~':B.lureBox.key(cx)||'~'):bx]||0)+T(' εδώ, ',' left here, ')+cx.qty+T(' συνολικά',' in all'):T(' · μένουν ',' · ')+cx.qty+T('',' left')),8000,{label:T('Αναίρεση','Undo'),fn:function(){ qtyAdj(x.id,+1,bx); draw(); }}); /* m-tk-main 6: Αναίρεση 8″ (§3Β) */ try{ navigator.vibrate&&navigator.vibrate(30); }catch(e){} return true; }
function bMs(b){ var t=Date.parse((b.date||'')+'T'+((b.time||'12:00')+':00').slice(0,8)); return isNaN(t)?0:t; }
function catches(it,mem){ var f=0,kg=0,best=null,last=0,sp={},hr={}; bites().forEach(function(b){ if(b.miss||!b.tk) return; var hit=it.type==='set'?(mem.length&&mem.every(function(x){ return b.tk.indexOf(x.id)>=0; })):b.tk.indexOf(it.id)>=0;
    if(hit){ var n=bc(b); f+=n; kg+=b.rel?0:(+b.kg||0); if(+b.kg>0&&(!best||+b.kg>+best.kg)) best=b; var t=bMs(b); if(t>last) last=t; if(b.species) sp[b.species]=(sp[b.species]||0)+n; var hh=parseInt((b.time||'').slice(0,2),10); if(hh>=0) hr[hh]=(hr[hh]||0)+n; } });
  return {f:f,kg:kg,best:best,last:last,sp:Object.keys(sp).sort(function(a,b2){ return sp[b2]-sp[a]; }),hr:hr}; }
/* v31z530: «απόδοση» κομματιού: ψάρια · καλύτερο · πότε χρησιμοποιήθηκε τελευταία */
function spN(n){ return n&&window.spName?window.spName(n):n; }
function ago(t){ if(!t) return ''; var d=Math.floor((Date.now()-t)/86400000); if(d<1) return T('σήμερα','today'); if(d<2) return T('χθες','yesterday'); if(d<14) return d+T(' μέρες πριν',' days ago'); if(d<60) return Math.round(d/7)+T(' εβδ. πριν',' wk ago'); if(d<730) return Math.round(d/30)+T(' μήνες πριν',' mo ago'); return Math.round(d/365)+T(' χρόνια πριν',' yr ago'); }
function perf(c,isSet){ if(!c.f) return ''; var o=[c.f+' '+(c.f===1?T('ψάρι','fish'):T('ψάρια','fish'))];
  if(isSet){ if(c.sp.length) o.push(T('κυρίως ','mostly ')+c.sp.slice(0,2).map(spN).join(', ')); var hk=Object.keys(c.hr).map(Number).sort(function(a,b){ return c.hr[b]-c.hr[a]; }); if(hk.length&&c.f>=3){ var h0=hk[0]; o.push(T('καλύτερα ','best ')+B.pad(h0)+':00–'+B.pad((h0+2)%24)+':00'); } }
  else if(c.best) o.push(T('καλύτερο ','best ')+B.num(+c.best.kg,1)+' kg'+(c.best.species?' '+spN(c.best.species):''));
  if(c.last) o.push(ago(c.last)); return o.join(' · '); }
/* nc255: «Τα δικά σου» (type 'mine'): ★, μετονομασία, διαγραφή· τα ψάρια κρατούν τις δικές τους τιμές */
/* nc256: στατιστικά για όλες τις καλαμαριέρες (όλα τα ψάρια με γραμμή, με ή χωρίς αρματωσιά): ανά θέση ★, χρώμα, glow, βάθος γραμμής */
function jigStats(){ var B2=S().raw('bites').filter(function(b){ return !b.deleted&&!b.miss&&!(B.pest&&B.pest(b))&&b.line&&Array.isArray(b.line.s); }); if(!B2.length) return null; /* nc263: όχι χαμένα τσιμπήματα */
  var it={}; items().forEach(function(x){ it[x.id]=x; }); var ps={}, cs={}, gl={y:0,n:0}, dp={}, unk=0, tot=0;
  var colN=function(x){ try{ var k=(B.lure&&B.lure.colors?B.lure.colors(x):[])[0]; if(!k) return x.color||''; var P=(B.lure.PAL||[]).concat(B.lure.FOIL||[]); for(var i=0;i<P.length;i++) if(P[i][0]===k) return P[i][1]; return k; }catch(z){ return x.color||''; } };
  var dB=function(d){ return d<20?'< 20 m':d<40?'20–40 m':d<80?'40–80 m':'80+ m'; };
  B2.forEach(function(b){ var L=b.line, st=L.st||[], n0=+b.cnt||1; if(b.ldep!=null) dp[dB(+b.ldep)]=(dp[dB(+b.ldep)]||0)+(st.length?st.reduce(function(a,p){ return a+((L.c&&L.c[p])||1); },0):n0);
    if(!st.length){ unk+=n0; return; } st.forEach(function(p){ var n=(L.c&&L.c[p])||1, x=it[(L.s||[])[p-1]]; tot+=n; ps[p]=(ps[p]||0)+n; if(x){ var c=colN(x); if(c) cs[c]=(cs[c]||0)+n; if(x.glow) gl.y+=n; else gl.n+=n; } }); });
  var j=function(o,sortV){ return Object.keys(o).sort(sortV?function(a,c){ return o[c]-o[a]; }:function(a,c){ return a<c?-1:1; }).map(function(k){ return k+': '+o[k]; }).join(' · '); };
  var bx=h('div',{class:'rigst jigst'},h('b',{text:T('Καλαμαριέρες · τι τσίμπησε (όλα τα ψάρια)','Squid jigs · what caught (all catches)')}));
  if(tot) bx.append(h('p',{class:'sub',text:T('Ανά θέση (★): ','By position (★): ')+j(ps)}));
  if(Object.keys(cs).length) bx.append(h('p',{class:'sub',text:T('Ανά χρώμα: ','By colour: ')+j(cs,1)}));
  if(gl.y||gl.n) bx.append(h('p',{class:'sub',text:'Glow: '+gl.y+' · '+T('χωρίς glow: ','no glow: ')+gl.n}));
  if(Object.keys(dp).length) bx.append(h('p',{class:'sub',text:T('Βάθος γραμμής: ','Line depth: ')+j(dp)}));
  if(unk) bx.append(h('p',{class:'sub',text:T('Χωρίς ★ (δεν ξέρω θέση): ','No ★ (position unknown): ')+unk}));
  bx.append(h('small',{class:'sub',text:T('Λίγα ψάρια = μόνο ένδειξη.','Few catches = only a hint.')})); return bx; }
function mineSheet(r){ var sh, nm=h('input',{type:'text',value:r.name||'','aria-label':T('Όνομα','Name')}), st=h('input',{type:'checkbox',checked:!!r.star});
  var DNt=function(x){ return x&&window.dataName?window.dataName(x):x; }, det=[DNt(r.tech),DNt(r.bait),r.rig&&B.rigName?B.rigName(r.rig):r.rig].filter(Boolean).join(' · '), nf=S().raw('bites').filter(function(b){ return !b.deleted&&b.mine===r.id; }).length;
  var b=h('div',{class:'stack'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),nm),h('label',{class:'tg'},st,h('span',{text:T('★ Πάντα πρώτο','★ Always first')})),
    det?h('p',{class:'sub',text:det}):null,h('p',{class:'sub',text:(r.prof==='shore'?T('Στεριά','Shore'):r.prof==='lake'?T('Λίμνη','Lake'):T('Βάρκα','Boat'))+(nf?' · 🐟 '+nf:'')}),
    h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση','Save'),onclick:function(){ var v=nm.value.trim()||r.name; if(!S().get('tackle',r.id)) B.toast(T('Διαγράφηκε από άλλη συσκευή.','Deleted on another device.')); else S().save('tackle',B.tkMerge3(r,Object.assign({},r,{name:v,star:st.checked}),S().get('tackle',r.id))); /* m-tk-stock-a R1 */ sh.close(); draw(); }}),
    h('button',{class:'btn full del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ B.ask(T('Να διαγραφεί «'+(r.name||'')+'»; Τα ψάρια μένουν ίδια.','Delete “'+(r.name||'')+'”? Catches stay the same.'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(y){ if(!S().remove('tackle',r.id)) return; /* Μ13.36: δεν γράφτηκε → το store το λέει, όχι «Διαγράφηκε» */ sh.close(); draw(); B.toast(T('Διαγράφηκε.','Deleted.')); } }); }}));
  sh=B.sheet({title:T('Τα δικά σου','Yours'),body:b}); }
function rigSheet(r){ var sh, nm=h('input',{type:'text',value:r.name||'','aria-label':T('Όνομα αρματωσιάς','Rig name')});
  var names=(r.jigs||[]).map(function(id,i){ var x=id&&items().filter(function(y){ return y.id===id; })[0]; return h('li',{text:(i+1)+'. '+(x?(x.name||''):T('άδεια θέση','empty'))}); });
  /* nc253: πρώτα στατιστικά ανά θέση και ανά χρώμα (μόνο ψάρια με ★· «πόσα» ανά θέση όπου δόθηκαν) */
  var ps={}, cs={}, unk=0, tot=0, colN=function(x){ try{ var k=(B.lure&&B.lure.colors?B.lure.colors(x):[])[0]; if(!k) return x.color||''; var P=(B.lure.PAL||[]).concat(B.lure.FOIL||[]); for(var i=0;i<P.length;i++) if(P[i][0]===k) return P[i][1]; return k; }catch(z){ return x.color||''; } };
  S().raw('bites').forEach(function(b){ if(b.deleted||b.miss||(B.pest&&B.pest(b))||!b.line||b.line.rig!==r.id) return; var L=b.line, st=L.st||[]; if(!st.length){ unk+=(+b.cnt||1); return; }
    st.forEach(function(p){ var n=(L.c&&L.c[p])||1; tot+=n; ps[p]=(ps[p]||0)+n; var id=(L.s||[])[p-1], x=id&&items().filter(function(y){ return y.id===id; })[0], cn=x?colN(x):''; if(cn) cs[cn]=(cs[cn]||0)+n; }); });
  var stx=null; if(tot||unk){ var pl=Object.keys(ps).sort(function(a,c){ return a-c; }).map(function(p){ return p+': '+ps[p]; }).join(' · '), cl=Object.keys(cs).sort(function(a,c){ return cs[c]-cs[a]; }).map(function(k){ return k+' '+cs[k]; }).join(' · ');
    stx=h('div',{class:'rigst'},h('b',{text:T('Τι τσίμπησε','What caught')}),pl?h('p',{class:'sub',text:T('Ανά θέση (★): ','By position (★): ')+pl}):null,cl?h('p',{class:'sub',text:T('Ανά χρώμα: ','By colour: ')+cl}):null,unk?h('p',{class:'sub',text:T('Χωρίς ★ (δεν ξέρω θέση): ','No ★ (position unknown): ')+unk}):null,
      h('small',{class:'sub',text:T('Λίγα ψάρια = μόνο ένδειξη.','Few catches = only a hint.')})); }
  var b=h('div',{class:'stack'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),nm),h('p',{class:'sub',text:T('Από πάνω (σκάφος) προς τα κάτω (βαρίδι)','From top (boat) to bottom (sinker)')+(r.k?' · '+r.k+' g':'')}),h('ol',{class:'rigol'},names),stx,
    h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση','Save'),onclick:function(){ var v=nm.value.trim(); if(!S().get('tackle',r.id)) B.toast(T('Διαγράφηκε από άλλη συσκευή.','Deleted on another device.')); else if(v&&v!==r.name) S().save('tackle',B.tkMerge3(r,Object.assign({},r,{name:v}),S().get('tackle',r.id))); /* m-tk-stock-a R1 */ sh.close(); draw(); }}),
    h('button',{class:'btn full del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ B.ask(T('Να διαγραφεί «'+(r.name||'')+'»; Τα ψάρια μένουν.','Delete “'+(r.name||'')+'”? Catches stay.'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(y){ if(!S().remove('tackle',r.id)) return; /* Μ13.36: δεν γράφτηκε → το store το λέει, όχι «Διαγράφηκε» */ sh.close(); draw(); B.toast(T('Διαγράφηκε.','Deleted.')); } }); }}));
  sh=B.sheet({title:T('Αρματωσιά','Rig'),body:b}); }
/* ===== m-tk-main (Κύμα 1, Dinos 19/12 23:06 «Ναι» Α–Δ · brief claude/alkyon-m-tk-briefs-2026-12-19.md §2 + §3Β · Βήμα 0 claude/alkyon-m-tk-main-step0-2026-12-19.md) =====
   Κύρια οθόνη: κεφαλίδα σε μία σειρά, κάρτα «Χρειάζονται προσοχή», 4 καρτέλες (Όλα · Κουτιά · Εργαλεία · Αγορές), συμπαγείς γραμμές 64 px, «−1» στη γραμμή.
   Μόνο εμφάνιση και υπάρχοντα δεδομένα: καμία αλλαγή αποθηκευμένων τιμών (εκτός από id στις γραμμές της λίστας αγορών, νέο προαιρετικό πεδίο). */
var tab='all', boxSel=null, bagSel=null, bxOpen={}, treeY=0; /* m-tk-listb A+B: bagSel = ανοιχτή σελίδα μεγάλου κουτιού (μένει όσο βλέπεις μικρό που άνοιξες από εκεί) */
function gearAll(){ var g=ls.get('alkyon-gear',null); return g&&Array.isArray(g.items)?g.items.filter(function(i){ return i&&i.id; }):[]; }
var GTN={ll:T('Παραγάδι','Longline'),net:T('Δίχτυ','Net'),trap:T('Κλουβί','Trap')};
function gName(i){ return (i.name&&String(i.name))||GTN[i.type]||T('Εργαλείο','Gear'); }
function gSince(i){ var s=i.set||{}; return +s.tb||+s.ta||0; }
/* συνήθης διάρκεια = διάμεσος των ολοκληρωμένων ριξιών ίδιου τύπου· χωρίς ιστορικό 12 h */
function gUsualH(type,all){ var d=all.filter(function(i){ return i.type===type&&i.state==='done'&&i.set&&i.haul&&+i.set.ta&&+i.haul.ta>+i.set.ta; }).map(function(i){ return (i.haul.ta-(+i.set.tb||+i.set.ta))/3600000; }).filter(function(x){ return x>0&&x<24*14; }).sort(function(a,b){ return a-b; });
  if(!d.length) return 12; var m=Math.floor(d.length/2); return Math.round(d.length%2?d[m]:(d[m-1]+d[m])/2); }
function gearOut(){ var all=gearAll(), now=Date.now(); return all.filter(function(i){ return i.state==='out'||i.state==='hauling'; }).map(function(i){ var t=gSince(i), hh=t?Math.max(0,(now-t)/3600000):0, u=gUsualH(i.type,all); return {it:i,h:hh,usual:u,late:i.state==='out'&&hh>u}; }).sort(function(a,b){ return (b.late?1:0)-(a.late?1:0)||b.h-a.h; }); }
B.tkGearOut=gearOut; /* για τα tests */
function hTxt(x){ return x<1?Math.max(1,Math.round(x*60))+T(' λ.',' min'):Math.round(x)+' h'; }
function shopIds(){ return shop(); } /* m-tk-stock-c1: κάθε γραμμή έχει πάντα id (εγγραφή stock) */
function outOf(){ return items().filter(function(x){ return countable(x)&&x.qty===0&&!x.archived; }); } /* «Τελείωσαν»: υπολογίζεται, δεν αποθηκεύεται (Dinos 23:06 Β) */
function attn(){ var R=remind(), s=shopIds().filter(function(x){ return !x.d; }), pk=0; try{ pk=B.tkPack&&B.tkPack.wants('pl-boat').length?pkCount('pl-boat',pkTech('pl-boat')):0; }catch(e){} var un=[]; try{ un=B.tkPack&&B.tkPack.unload?B.tkPack.unload():[]; }catch(e){} return {gear:gearOut(),low:R.low,svc:R.svc,shop:s.length,pack:pk,unl:un}; } /* c2b: μόνο με 📌 στη Βάρκα · c2c: για ξεφόρτωμα */
function unlTxt(L){ var n=L.length; return L.every(function(w){ return w.why==='old'; })?n+' '+(n===1?T('φορτωμένο από χθες','loaded since yesterday'):T('φορτωμένα από χθες','loaded since yesterday'))+T(' · ξεφόρτωσες;',' · unloaded?'):T('Μετά την έξοδο · ','After the trip · ')+n+T(' για ξεφόρτωμα',' to unload'); }
B.tkAttn=attn;
if(B.tkShop) ['add','done','del','clearDone','buy','resolve'].forEach(function(k){ var f=B.tkShop[k]; B.tkShop[k]=function(){ shC=null; var r=f.apply(B.tkShop,arguments); shC=null; return r; }; }); /* κάθε αλλαγή → νέος υπολογισμός */
function addShop(t){ return B.tkShop?B.tkShop.add(t):null; }
/* m-tk-stock-c1: γραμμή δεμένη με κομμάτι (από «Χρειάζονται» / «Σου τελειώνουν»)· πόσα = η τελευταία αγορά, αλλιώς ως το όριο + 1 */
function shopNeed(it){ var lb=B.tkShop.lastBuy(it.id); if(lb) return +lb.n||1; var t=lowAt(it); return Math.max(1,(t>=0?t+1:1)-Math.max(0,+it.qty||0)); }
function addShopIt(it){ if(!B.tkShop) return null; return qtyTracked(it)?B.tkShop.add(shopTxt(it),{tk:it.id,n:shopNeed(it),box:B.tkStock.boxOf(it)}):B.tkShop.add(shopTxt(it)); }
function qtyTracked(it){ return !!it&&countable(it)&&it.qty!=null&&!!B.tkStock; }
function onList(it){ return shop().some(function(x){ return !x.d&&(x.g.tk===it.id||!x.g.tk&&x.t===shopTxt(it)); }); }
function shopTxt(it){ return (it.name||'—')+(it.brand&&String(it.brand).toLowerCase()!==String(it.name||'').toLowerCase()?' ('+it.brand+')':''); }
/* επιβεβαίωση με ημερομηνία για «Έκανα σέρβις» / «Άλλαξα νήμα» (§3Β) */
function confirmDate(title,lab,fn){ var sh, d=h('input',{type:'date',value:today(),max:today(),'aria-label':lab});
  sh=B.sheet({title:title,stack:true,body:h('div',{class:'bform'},h('label',{class:'fld'},h('span',{text:lab}),d),h('button',{type:'button',class:'btn pri full',text:T('Επιβεβαίωση','Confirm'),onclick:function(){ var v=d.value||today(); sh.close(true); fn(v); }}))}); }
/* m-tk-stock-b: «Μέσα σε κουτί» — ποσότητα ανά κουτί, «Μέτρησα», «Μετακίνηση», «Έλεγξε ποσότητα» (μόνο τεχνητά με ποσότητα) */
function skLabel(k,e){ if(isPlI(e)){ var p=B.tkStock.plOf(k); if(!p) return T('Χωρίς μέρος','No place'); var q=LC()&&LC().places.list().filter(function(x){ return x.id===p; })[0]; return q?q.n:T('Χωρίς μέρος (σβησμένο)','No place (deleted)'); } /* c2d-a */
  return k==='-'||String(k).indexOf('pl:')===0?T('Χωρίς κουτί','No box'):B.lureBox.label(k,e&&e.boxId===k?e:null); }
function isPlI(e){ return !!(e&&B.tkStock&&B.tkStock.isPl&&B.tkStock.isPl(e)); }
function plDest(){ return (LC()?LC().places.list():[]).map(function(p){ return B.tkStock.plKey(p.id); }).concat(['-']); }
function skCount(e,k,after,why){ var SL=B.tkStock.state(byId()[e.id]||e), sh, n=h('input',{type:'number',inputmode:'numeric',min:'0',step:'1',value:String(Math.max(0,SL.box[k]||0)),'aria-label':T('Πόσα έχεις','How many you have')});
  sh=B.sheet({title:T('Μέτρηση · ','Recount · ')+skLabel(k,e),stack:true,body:h('div',{class:'bform'},why?h('p',{class:'sub tkibwhy',text:why}):null,h('label',{class:'fld'},h('span',{text:isPlI(e)?T('Πόσα έχεις τώρα εκεί','How many you have there now'):T('Πόσα έχεις τώρα σε αυτό το κουτί','How many you have in this box now')}),n),
    h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:function(){ var v=parseInt(n.value,10); if(!(v>=0)) return; var id=B.tkStock.count(byId()[e.id]||e,k,v); sh.close(true); draw(); if(id) B.toast(T('Μετρήθηκε: ','Counted: ')+skLabel(k,e)+' ×'+v,6000,{label:T('Αναίρεση','Undo'),fn:function(){ B.tkStock.undo(id); draw(); }}); if(after) after(); }}))}); }
function skMove(e,after,o){ o=o||{}; var cur=byId()[e.id]||e, SL=B.tkStock.state(cur), from=Object.keys(SL.box).filter(function(k){ return SL.box[k]>0; }); if(!from.length) return;
  var all=isPlI(cur)?plDest():B.lureBox.list(items().filter(function(x){ return x.type==='lure'; })).map(function(b){ return b.k; }); if(all.indexOf('-')<0) all.push('-'); /* c2d-a: αγκίστρια / αξεσουάρ: μέρη */
  var sh, fS=h('select',{class:'select','aria-label':T('Από','From')}), tS=h('select',{class:'select','aria-label':T('Σε','To')}), n=h('input',{type:'number',inputmode:'numeric',min:'1',step:'1',value:'1','aria-label':T('Πόσα','How many')}), err=h('small',{class:'err',role:'alert'}), pv=h('p',{class:'sub tkmvpv','aria-live':'polite','aria-atomic':'true'});
  from.forEach(function(k){ fS.append(h('option',{value:k,text:skLabel(k,cur)+' (×'+SL.box[k]+')'})); });
  function mx(){ return SL.box[fS.value]||0; }
  function prev(){ var v=parseInt(n.value,10)||0, a=mx(), b=SL.box[tS.value]||0; pv.textContent=v>0&&v<=a?skLabel(fS.value,cur)+' '+a+' → '+(a-v)+' · '+skLabel(tS.value,cur)+' '+Math.max(0,b)+' → '+(Math.max(0,b)+v):''; }
  function fillTo(){ tS.textContent=''; all.forEach(function(k){ if(k!==fS.value) tS.append(h('option',{value:k,text:skLabel(k,cur)})); }); n.max=String(mx()||1); if((parseInt(n.value,10)||0)>mx()) n.value=String(mx()); prev(); }
  function step(d){ var v=Math.min(mx(),Math.max(1,(parseInt(n.value,10)||0)+d)); n.value=String(v); prev(); }
  fS.addEventListener('change',fillTo); tS.addEventListener('change',prev); n.addEventListener('input',prev); fillTo();
  if(o.from&&from.indexOf(o.from)>=0){ fS.value=o.from; fillTo(); } if(o.to&&o.to!==fS.value&&all.indexOf(o.to)>=0) tS.value=o.to; if(o.n>0) n.value=String(Math.min(mx(),o.n)); prev(); /* c2d-a: «Πήρα n ›» με προεπιλεγμένα Από / Σε */
  var row=h('div',{class:'tkmvn'},h('button',{type:'button',class:'btn sm',text:'−','aria-label':T('Λιγότερα','Fewer'),onclick:function(){ step(-1); }}),n,h('button',{type:'button',class:'btn sm',text:'+','aria-label':T('Περισσότερα','More'),onclick:function(){ step(1); }}),h('button',{type:'button',class:'btn sm tkmvall',text:T('Όλα','All'),onclick:function(){ n.value=String(mx()); prev(); }}));
  sh=B.sheet({title:T('Μετακίνηση','Move'),stack:true,body:h('div',{class:'bform'},h('p',{class:'sub tkmvnm',text:cur.name||''}),h('label',{class:'fld'},h('span',{text:T('Από','From')}),fS),h('label',{class:'fld'},h('span',{text:T('Σε','To')}),tS),h('div',{class:'fld',role:'group','aria-labelledby':'tkmvq'},h('span',{id:'tkmvq',text:T('Πόσα','How many')}),row),pv,err,
    h('button',{type:'button',class:'btn pri full',text:T('Μετακίνηση','Move'),onclick:function(){ var v=parseInt(n.value,10), m=mx(); if(!(v>0)||v>m){ err.textContent=T('Από 1 έως ','From 1 to ')+m+'.'; return; }
      var id=B.tkStock.move(byId()[e.id]||cur,fS.value,tS.value,v); sh.close(true); draw(); if(id) B.toast((v===1?T('Μετακινήθηκε 1','Moved 1'):T('Μετακινήθηκαν ','Moved ')+v)+' · '+skLabel(fS.value,cur)+' → '+skLabel(tS.value,cur),6000,{label:T('Αναίρεση','Undo'),fn:function(){ B.tkStock.undo(id); draw(); }}); if(after) after(); }}))}); }
/* c2d-a: αγκίστρια / αξεσουάρ: «Πόσα και πού» — μία γραμμή ανά μέρος με «Μέτρηση», ένα «Μετακίνηση»· πρώτη φορά «Πού είναι τα n;» */
function plMoveAll(e,pl,after){ var SK=B.tkStock, cur=byId()[e.id]||e, P=SK.plQty(cur), to=SK.plKey(pl), L=Object.keys(P.keys).filter(function(k){ return k!==to&&P.keys[k]>0; }).map(function(k){ return [k,to,P.keys[k]]; });
  if(!L.length){ if(after) after(); return; } var ids=SK.moveMany(cur,L); if(after) after(); draw(); if(!ids){ if(B.storeFail) B.storeFail('adj'); return; }
  var n=L.reduce(function(a,x){ return a+x[2]; },0); B.toast((cur.name||'')+' · '+n+' → '+plNm(pl),8000,{label:T('Αναίρεση','Undo'),fn:function(){ ids.slice().reverse().forEach(function(id){ SK.undo(id); }); if(after) after(); draw(); }}); }
function plBlock(e,close){ var SK=B.tkStock, SL=SK.state(e), P=SK.plQty(e), tot=Math.max(0,SL.total), box=h('div',{class:'tkinbox tkplq'},h('b',{class:'tkibh',text:T('Πόσα και πού','How many, where')+' · '+tot}));
  var ks=Object.keys(P.keys).filter(function(k){ return P.keys[k]!==0||SL.chk&&SL.chk[k]; }), anyPl=Object.keys(P.by).some(function(p){ return P.by[p]!==0; });
  if(tot>0&&!anyPl&&!P.neg&&!P.chk){ box.append(h('p',{class:'sub tkplqask',text:tot===1?T('Πού είναι;','Where is it?'):T('Πού είναι τα ','Where are the ')+tot+T(';','?')}));
    LC().places.list().filter(function(p){ return p.id==='pl-boat'||p.id==='pl-home'; }).forEach(function(p){ box.append(h('button',{type:'button',class:'btn full tkplqall',text:T('Όλα ','All ')+pkAt(p.id).replace(/^./,function(c){ return c.toLowerCase(); }),onclick:function(){ close(); plMoveAll(e,p.id); }})); });
    box.append(h('button',{type:'button',class:'btn full',text:T('Σε πολλά μέρη ›','Split across places ›'),onclick:function(){ close(); skMove(e); }})); return box; }
  if(!ks.length) ks=['-'];
  ks.sort(function(a,b){ var A=SK.plOf(a)&&P.by[SK.plOf(a)]!=null?0:1, Bv=SK.plOf(b)&&P.by[SK.plOf(b)]!=null?0:1; return A-Bv; }).forEach(function(k){ var q=P.keys[k]||0, bad=q<0||SL.chk&&SL.chk[k];
    box.append(h('div',{class:'tkibr'},h('span',{class:'tkibn',text:skLabel(k,e)}),h('span',{class:'tkibq'+(bad?' neg':''),text:'×'+Math.max(0,q)+(bad?T(' · έλεγξε',' · check'):'')}),
      h('button',{type:'button',class:'btn sm',text:T('Μέτρηση','Recount'),'aria-label':T('Μέτρηση: ','Recount: ')+skLabel(k,e),onclick:function(){ close(); skCount(e,k,null,bad&&q<0?T('Βγήκαν περισσότερα απ’ όσα είχες γράψει. Μέτρησε ξανά.','More came out than you had entered. Count again.'):null); }}))); });
  if(tot>0) box.append(h('div',{class:'acts'},h('button',{type:'button',class:'btn sm',text:T('Μετακίνηση','Move'),onclick:function(){ close(); skMove(e); }})));
  return box; }
function skBlock(e,close){ if(!B.tkStock||!e||e.qty==null||!{lure:1,hook:1,acc:1}[e.type]) return null; if(isPlI(e)) return plBlock(e,close); var SL=B.tkStock.state(e), lure=e.type==='lure', ks=Object.keys(SL.box).filter(function(k){ return SL.box[k]!==0; }), chk=Object.keys(SL.chk||{}).length>0;
  if(!ks.length) ks=[B.tkStock.boxOf(e)];
  if(!lure&&!SL.neg&&!chk) return null; /* αγκίστρι / αξεσουάρ: μόνο το «Έλεγξε» όταν χρειάζεται */
  var box=h('div',{class:'tkinbox'},h('b',{class:'tkibh',text:lure?Math.max(0,SL.total)+T(' συνολικά',' in total')+(ks.length>1?T(' · σε ',' · in ')+ks.length+T(' κουτιά',' boxes'):'')+T(' · ανά κουτί',' · by box'):T('Ποσότητα','Quantity')}));
  if(lure) ks.forEach(function(k){ var q=SL.box[k]||0; box.append(h('div',{class:'tkibr'},h('span',{class:'tkibn',text:skLabel(k,e)}),h('span',{class:'tkibq'+(q<0||SL.chk&&SL.chk[k]?' neg':''),text:'×'+Math.max(0,q)+(q<0||SL.chk&&SL.chk[k]?T(' · έλεγξε',' · check'):'')}),
    h('button',{type:'button',class:'btn sm',text:T('Μέτρηση','Recount'),'aria-label':T('Μέτρηση: ','Recount: ')+skLabel(k,e),onclick:function(){ close(); skCount(e,k); }}))); });
  var acts=h('div',{class:'acts'}); if(lure&&SL.total>0) acts.append(h('button',{type:'button',class:'btn sm',text:T('Μετακίνηση σε άλλο κουτί','Move to another box'),onclick:function(){ close(); skMove(e); }}));
  if(SL.neg||chk) acts.append(h('button',{type:'button',class:'btn sm tkibchk',text:T('Έλεγξε ποσότητα ›','Check quantity ›'),onclick:function(){ var bad=ks.filter(function(k){ return (SL.box[k]||0)<0||(SL.chk&&SL.chk[k]); }), k0=bad[0]||B.tkStock.boxOf(e), ng=(SL.box[k0]||0)<0||!bad.length&&SL.neg; close(); skCount(e,k0,null,(ng?T('Βγήκαν περισσότερα απ’ όσα είχες γράψει. Μέτρησε ξανά το κουτί.','More came out than you had entered. Count the box again.'):T('Άλλαξε από άλλο κινητό ενώ μετρούσες. Μέτρησε το κουτί και γράψε πόσα έχει τώρα.','It changed on another phone while you were counting. Count the box and enter how many it has now.'))+(bad.length>1?T(' (1 από ',' (1 of ')+bad.length+T(' κουτιά)',' boxes)'):'')); }}));
  if(acts.childNodes.length) box.append(acts); return box; }
B.tkSkBlock=skBlock; B.tkPut=put; B.tkBoxMoves=boxMoves; B.tkImportCount=importCount; B.tkMoreSheet=moreSheet; /* για τα tests */
function svcDone(o,after){ var it=o.it, isS=o.act==='svc';
  confirmDate(isS?T('Έκανα σέρβις','Serviced'):T('Άλλαξα νήμα','Changed line'),isS?T('Ημερομηνία σέρβις','Service date'):T('Ημερομηνία αλλαγής','Change date'),function(v){ var cur=byId()[it.id]; if(!cur){ draw(); return; } var x=Object.assign({},cur); if(isS) x.svc=v; else x.since=v; if(!put(x)) return;
    var pairs=[[cur,x]]; if(after) after(); draw(); B.toast((isS?T('Σέρβις: ','Serviced: '):T('Νέο νήμα: ','New line: '))+(it.name||''),8000,{label:T('Αναίρεση','Undo'),fn:function(){ undoDiff(pairs)(); if(after) after(); draw(); }}); }); }
function attnSheet(){ var sh, body=h('div',{class:'bform tkattns'});
  function paint(){ var A=attn(); body.replaceChildren();
    if(A.gear.length){ body.append(h('h3',{class:'listh',text:T('Στη θάλασσα','At sea')}));
      A.gear.forEach(function(g){ body.append(h('div',{class:'tkarow'+(g.late?' late':'')},h('span',{class:'tkatx'},h('b',{text:gName(g.it)}),h('small',{text:g.it.state==='hauling'?T('Σε ανέβασμα','Hauling'):hTxt(g.h)+(g.late?T(' (συνήθως ',' (usually ')+g.usual+' h)':'')})),
        h('button',{type:'button',class:'btn sm pri',text:T('Σήκωμα','Haul'),onclick:function(){ sh.close(true); if(B.gearPanel) setTimeout(B.gearPanel,200); }}))); }); }
    var low=A.low.filter(function(it){ return !onList(it); });
    if(low.length||A.shop){ body.append(h('h3',{class:'listh',text:T('Αγορές','Shopping')}));
      low.forEach(function(it){ body.append(h('div',{class:'tkarow'},h('span',{class:'tkatx'},h('b',{text:it.name||'—'}),h('small',{text:it.qty===0?T('Τελείωσαν','Out'):(it.qty===1?T('Μένει ','Left: '):T('Μένουν ','Left: '))+it.qty})),
        h('button',{type:'button',class:'btn sm',text:'＋ '+T('Στη λίστα','To list'),onclick:function(){ var id=addShopIt(it); paint(); draw(); if(id) B.toast(T('Στη λίστα: ','Listed: ')+(it.name||''),8000,{label:T('Αναίρεση','Undo'),fn:function(){ B.tkShop.del(id); paint(); draw(); }}); }}))); });
      if(A.shop) body.append(h('button',{type:'button',class:'li tkarow',onclick:function(){ sh.close(true); tab='shop'; draw(); }},h('span',{class:'tkatx'},h('b',{text:A.shop+' '+T('στη λίστα αγορών','on the shopping list')})),B.icon('chev'))); }
    if(A.svc.length){ body.append(h('h3',{class:'listh',text:T('Σέρβις και νήμα','Service and line')}));
      A.svc.forEach(function(o){ body.append(h('div',{class:'tkarow'},h('span',{class:'tkatx'},h('b',{text:o.it.name||'—'}),h('small',{text:o.txt})),
        h('button',{type:'button',class:'btn sm',text:o.act==='svc'?T('Έκανα σέρβις','Serviced'):T('Άλλαξα νήμα','Changed line'),onclick:function(){ svcDone(o,paint); }}))); }); }
    if(A.unl.length) body.append(h('button',{type:'button',class:'li tkarow tkunattn',onclick:function(){ sh.close(true); unloadSheet(); }},h('span',{class:'tkatx'},h('b',{text:unlTxt(A.unl)})),B.icon('chev')));
    if(A.pack) body.append(h('button',{type:'button',class:'li tkarow tkpgattn',onclick:function(){ sh.close(true); packSheet({pl:'pl-boat'}); }},h('span',{class:'tkatx'},h('b',{text:A.pack+' '+(A.pack===1?T('εκκρεμότητα','to sort'):T('εκκρεμότητες','to sort'))+' · '+plNm('pl-boat')})),B.icon('chev')));
    if(!body.firstChild) body.append(h('p',{class:'sub',text:T('Όλα εντάξει.','All good.')})); }
  paint(); sh=B.sheet({title:T('Χρειάζονται προσοχή','Needs attention'),body:body,onclose:draw}); }
/* κάρτα: πλήρης στα «Όλα», συμπαγής στις άλλες καρτέλες· τα εργαλεία στο νερό παντού */
function attnCard(full){ var A=attn(), parts=[], late=A.gear.some(function(g){ return g.late; });
  if(A.gear.length){ var g0=A.gear[0]; parts.push(A.gear.length===1?gName(g0.it)+' · '+(g0.it.state==='hauling'?T('σε ανέβασμα','hauling'):hTxt(g0.h)+(g0.late?T(' (συνήθως ',' (usually ')+g0.usual+' h)':'')):A.gear.length+T(' εργαλεία στη θάλασσα',' gear at sea')); }
  if(full){ var nl=A.low.filter(function(it){ return !onList(it); }).length; /* ChatGPT P1: ίδιοι αριθμοί με το φύλλο */ if(nl) parts.push(nl+' '+(nl===1?T('έλλειψη','running low'):T('ελλείψεις','running low'))); if(A.shop) parts.push(A.shop+T(' στη λίστα',' on the list')); if(A.svc.length) parts.push(A.svc.length+' '+(A.svc.length===1?T('σέρβις/νήμα','service/line'):T('σέρβις/νήματα','service/lines')));  if(A.pack) parts.push(A.pack+' '+(A.pack===1?T('εκκρεμότητα','to sort'):T('εκκρεμότητες','to sort'))+' · '+plNm('pl-boat')); }
  var ul=A.unl.length?unlTxt(A.unl):''; /* c2c: σε κάθε καρτέλα, σε δική του γραμμή (ChatGPT P2) */
  if(ul&&!parts.length) parts.push(ul), ul='';
  if(!parts.length) return null;
  return h('button',{type:'button',class:'tkattn'+(late?' late':'')+(full?'':' cmp'),onclick:attnSheet,'aria-label':T('Χρειάζονται προσοχή: ','Needs attention: ')+parts.concat(ul?[ul]:[]).join(', ')},h('span',{class:'tkatt',text:T('Χρειάζονται προσοχή','Needs attention')}),h('span',{class:'tkatl',text:parts.join(' · ')+(ul?'\n'+ul:'')}),B.icon('chev')); }
/* καρτέλα «Εργαλεία»: μόνο ριξιές στη θάλασσα (Κ1)· τα αποθηκευμένα εργαλεία είναι §18Β (Κ3) */
function gearTab(){ var G0=gearOut(), out=[]; out.push(h('h3',{class:'listh',text:T('Στο νερό τώρα','In the water now')+(G0.length?' ('+G0.length+')':'')}));
  if(!G0.length) out.push(h('p',{class:'sub',style:{margin:'8px 4px'},text:T('Κανένα εργαλείο στη θάλασσα.','No gear at sea.')}));
  else { var l=h('div',{class:'list'}); G0.forEach(function(g){ l.append(h('div',{class:'tkarow tkgr'+(g.late?' late':'')},h('span',{class:'tkatx'},h('b',{text:gName(g.it)}),h('small',{text:(g.it.state==='hauling'?T('Σε ανέβασμα','Hauling'):T('Στη θάλασσα ','At sea ')+hTxt(g.h))+' · '+T('συνήθως ','usually ')+g.usual+' h'})),
    h('button',{type:'button',class:'btn sm pri',text:T('Σήκωμα','Haul'),onclick:function(){ if(B.gearPanel) B.gearPanel(); }}))); }); out.push(l); }
  out.push(h('button',{type:'button',class:'btn full tkgadd',text:'＋ '+T('Ρίξιμο','Set gear'),onclick:function(){ if(B.gearPanel) B.gearPanel(); }}));
  /* m-tk-gear (mockup v11 #4): «Τα εργαλεία μου» — ★ πρώτα, στοιχεία, «Στο νερό» όταν μια ρίψη έχει tkg = id (Κύρια) */
  var mine=items().filter(function(x){ return isPG(x.type); }).sort(function(a,b){ return (PGT.indexOf(a.type)-PGT.indexOf(b.type))||((b.star?1:0)-(a.star?1:0))||String(a.name||'').localeCompare(String(b.name||'')); });
  var wet={}; gearAll().forEach(function(g){ if(g.tkg&&(g.state==='out'||g.state==='hauling')) wet[g.tkg]=1; /* ίδιο με το gearOut() */ });
  out.push(h('h3',{class:'listh',text:T('Τα εργαλεία μου','My gear')+(mine.length?' ('+mine.length+')':'')}));
  if(mine.length){ var ml=h('div',{class:'list tkmyg'}); mine.forEach(function(x){ var sea=!!wet[x.id];
    ml.append(h('button',{type:'button',class:'li tkarow',onclick:function(){ form(x); }},h('span',{class:'ic lic',html:PGI[x.type]}),h('span',{class:'tx'},h('b',{text:(x.star?'★ ':'')+(x.name||tyN(x.type,true))+(x.len>0?' · '+Math.round(x.len)+' m':'')}),h('small',{text:pgMeta(x,true)||tyN(x.type,true)})),h('span',{class:'tkgst'+(sea?' sea':''),text:sea?T('Στο νερό','In the water'):T('Εκτός νερού','Out of the water')}))); }); out.push(ml); }
  else out.push(h('p',{class:'sub',style:{margin:'8px 4px'},text:T('Γράψε τα δίχτυα, τα παραγάδια και τα κλουβιά σου μία φορά· στη ρίψη διαλέγεις ποιο ρίχνεις.','Add your nets, longlines and pots once; when you set, you pick which one.')}));
  out.push(h('button',{type:'button',class:'btn full',text:'＋ '+T('Νέο εργαλείο','New gear'),onclick:function(){ form(null,{type:'net'}); }}));
  return out; }
/* καρτέλα «Αγορές» (m-tk-stock-c1): «Χρειάζονται» υπολογίζεται από τις ποσότητες (B.tkStock), δεν γράφεται· η λίστα = εγγραφές stock.
   Γραμμή δεμένη με κομμάτι που μετράς → «Αγόρασα ›» (γεμίζει το κουτί)· απλή γραμμή → ☐ όπως πριν. */
function shQty(g){ return g.want!=null?Math.max(0,r1(g.want-g.bought)):null; }
function r1(n){ return Math.round((+n||0)*100)/100; }
function shSub(g){ if(g.pend.length){ var a=Math.max(0,r1(g.want-g.bought)), b=Math.max(0,r1(g.want-g.low)); return g.want!=null&&b>0?T('μένουν ','left ')+(a===b?a:a+'–'+b):T('Διπλή καταχώρηση;','Entered twice?'); }
  if(g.closed) return g.off&&!g.bought?T('Ολοκληρώθηκε','Done'):'✓ '+T('Αγόρασες ','Bought ')+g.bought;
  if(g.want==null) return ''; return g.bought?T('Αγόρασες ','Bought ')+g.bought+T(' από ',' of ')+g.want+' · '+T('μένουν ','left ')+shQty(g):T('Θέλεις ','Need ')+g.want; }
function shopAsk(g,rd){ function pz(e){ var d=new Date(+e.at||0); return '+'+e.n+(it.type==='lure'?' '+T('στο ','in ')+skLabel(e.box||'-',it):'')+' ('+B.pad(d.getDate())+'/'+B.pad(d.getMonth()+1)+' '+B.pad(d.getHours())+':'+B.pad(d.getMinutes())+')'; } var sh, p=g.pend[0], it=byId()[g.tk]||{}, a=p[0], b=p[1], bk=a.box||'-', ev=B.tkStock.index()[g.tk]||[], L0=B.tkStock.ledger(it,ev), L1=B.tkStock.ledger(it,ev.concat([{id:'rev-?',t:'adj',k:'rev',tk:g.tk,of:a.id,pair:b.id}])), q=Math.max(0,L0.box[bk]||0), q1=Math.max(0,L1.box[bk]||0), lab=it.type==='lure'?T('κουτί ','box ')+skLabel(bk,it)+' ':''; /* ChatGPT P1: προεπισκόπηση από το ledger, στο κουτί που αλλάζει */
  sh=B.sheet({title:T('Ήταν μία αγορά ή δύο;','One purchase or two?'),stack:true,body:h('div',{class:'bform tkshq'},h('p',{class:'sub',text:(it.name||g.txt)+': '+T('γράφτηκαν δύο αγορές από δύο κινητά, ','two purchases were entered on two phones, ')+pz(a)+T(' και ',' and ')+pz(b)+T('. Αν ήταν η ίδια αγορά, θα μετρήσει μία φορά.','. If it was the same purchase, it counts once.')}),
    h('button',{type:'button',class:'btn full',text:T('Ήταν μία','It was one')+' · '+lab+q+' → '+q1,onclick:function(){ var ok=B.tkShop.resolve(g.id,true,a.id,b.id); sh.close(true); rd(); B.toast(ok?T('Μετράει μία αγορά.','One purchase counts.'):T('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.','Not saved. Try again.'),5000); }}),
    h('button',{type:'button',class:'btn full',text:T('Ήταν δύο','It was two')+' · '+lab+T('μένει ','stays ')+q,onclick:function(){ var ok=B.tkShop.resolve(g.id,false,a.id,b.id); sh.close(true); rd(); B.toast(ok?T('Μετράνε και οι δύο.','Both count.'):T('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.','Not saved. Try again.'),5000); }}))}); }
function shopBuy(g,rd){ var it=byId()[g.tk]; if(!it||!qtyTracked(it)) return; var lure=it.type==='lure', sh, lb=B.tkShop.lastBuy(it.id);
  var dn=shQty(g)>0?shQty(g):(lb?+lb.n||1:shopNeed(it)), n=h('input',{type:'number',inputmode:'numeric',min:'1',step:'1',value:String(dn),'aria-label':T('Πόσα','How many')}), err=h('small',{class:'err',role:'alert'}), pv=h('p',{class:'sub tkbypv','aria-live':'polite','aria-atomic':'true'});
  var plt=isPlI(it), all=lure?B.lureBox.list(items().filter(function(x){ return x.type==='lure'; })).map(function(b){ return b.k; }):plt?plDest():[]; if(lure&&all.indexOf('-')<0) all.push('-');
  var b0=lb&&all.indexOf(lb.box)>=0?lb.box:(g.box&&all.indexOf(g.box)>=0?g.box:B.tkStock.boxOf(it)), bS=null; /* κουτί της τελευταίας αγοράς· σβησμένο κουτί → του κομματιού */
  if(plt){ var wB=PK()&&PK().wantOf('pl-boat','tk',it.id), hB=PK()?PK().hereOf(it,'pl-boat'):0; b0=wB&&hB<(wB.min>0?wB.min:1)?B.tkStock.plKey('pl-boat'):B.tkStock.plKey('pl-home'); } /* c2d-a (σχεδίαση P3): Βάρκα αν λείπουν εκεί, αλλιώς Σπίτι */
  if(lure||plt){ bS=h('select',{class:'select','aria-label':plt?T('Πού τα βάζεις;','Where do they go?'):T('Σε κουτί','Into box')}); all.forEach(function(k){ bS.append(h('option',{value:k,text:skLabel(k,it),selected:k===b0})); }); bS.value=all.indexOf(b0)>=0?b0:all[0]; bS.addEventListener('change',prev); }
  function bx(){ return bS?bS.value:B.tkStock.boxOf(it); }
  function prev(){ var v=parseInt(n.value,10)||0, SL=B.tkStock.state(byId()[it.id]||it), q=Math.max(0,SL.box[bx()]||0); pv.textContent=v>0?(lure?T('Στο κουτί ','Into box ')+skLabel(bx(),it)+': ':plt?skLabel(bx(),it)+': ':T('Ποσότητα: ','Quantity: '))+q+' → '+(q+v):''; }
  function step(d){ n.value=String(Math.max(1,(parseInt(n.value,10)||0)+d)); prev(); n.dispatchEvent(new Event('input')); } n.addEventListener('input',prev); prev(); /* ChatGPT P2: και το κουμπί «Αγόρασα N» */
  var row=h('div',{class:'tkmvn'},h('button',{type:'button',class:'btn sm',text:'−','aria-label':T('Λιγότερα','Fewer'),onclick:function(){ step(-1); }}),n,h('button',{type:'button',class:'btn sm',text:'+','aria-label':T('Περισσότερα','More'),onclick:function(){ step(1); }}));
  var go=h('button',{type:'button',class:'btn pri full tkbygo',text:T('Αγόρασα ','Bought ')+dn,onclick:function(){ var v=parseInt(n.value,10); if(!(v>0)){ err.textContent=T('Γράψε πόσα αγόρασες.','Enter how many you bought.'); return; }
      var g1=B.tkShop.find(g.id); if(!g1||g1.closed||g1.pend.length||g1.bought!==g.bought){ sh.close(true); rd(); B.toast(T('Η γραμμή άλλαξε από άλλο κινητό. Δες τη λίστα και ξαναπάτα «Αγόρασα».','The line changed on another phone. Check the list and tap «Bought» again.'),8000); return; } /* ChatGPT P1: φύλλο ανοιχτό ενώ ήρθε αγορά από αλλού */
      var id=B.tkShop.buy(g.id,v,bx()); sh.close(true); rd(); if(!id) return; var g2=B.tkShop.find(g.id), left=g2?shQty(g2):null;
      B.toast('+'+v+' '+(it.name||'')+(lure||plt?' → '+skLabel(bx(),it):'')+(left>0&&g2&&!g2.closed?' · '+T('μένουν ','still need ')+left+T(' στη λίστα',' on the list'):''),8000,{label:T('Αναίρεση','Undo'),fn:function(){ B.tkStock.undo(id); rd(); }}); }});
  n.addEventListener('input',function(){ var v=parseInt(n.value,10); go.textContent=T('Αγόρασα ','Bought ')+(v>0?v:''); });
  sh=B.sheet({title:T('Αγόρασες;','Bought it?'),stack:true,body:h('div',{class:'bform tkbuy'},h('p',{class:'tkbynm',text:it.name||g.txt}),h('div',{class:'fld',role:'group','aria-labelledby':'tkbyq'},h('span',{id:'tkbyq',text:T('Πόσα','How many')}),row),
    bS?h('label',{class:'fld'},h('span',{text:plt?T('Πού τα βάζεις;','Where do they go?'):T('Σε κουτί','Into box')}),bS):null,pv,err,go,
    h('button',{type:'button',class:'tkbyoff',text:plt?T('Κλείσε χωρίς να μπει πουθενά','Close without adding anywhere'):T('Κλείσε χωρίς να μπει στο κουτί','Close without adding to box'),onclick:function(){ var okd=B.tkShop.done(g.id,true); sh.close(true); rd(); if(!okd){ B.toast(T('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.','Not saved. Try again.'),5000); return; } B.toast(T('Βγήκε από τη λίστα · ','Off the list · ')+(it.name||g.txt),8000,{label:T('Αναίρεση','Undo'),fn:function(){ B.tkShop.done(g.id,false); rd(); }}); }}))}); }
function shopTab(rd){ var out=[], a=shopIds(), O=items().filter(function(it){ return isLow(it)&&!it.archived&&!onList(it); });
  if(O.length){ var c0=h('section',{class:'card tkshop tkneed'},h('h3',{class:'h3',text:T('Χρειάζονται','Needed')}));
    O.forEach(function(it){ c0.append(h('div',{class:'lyrow tkrow'},h('span',null,h('b',{text:it.name||'—'}),h('small',{text:tyN(it.type,true)+' · '+(+it.qty===0?T('0 έμειναν','none left'):T('έμειναν ','')+it.qty+T('',' left'))})),h('button',{class:'btn sm',type:'button',text:'＋ '+T('Στη λίστα','To list'),onclick:function(){ addShopIt(it); rd(); }}))); }); out.push(c0); }
  var c3=h('section',{class:'card tkshop'},h('h3',{class:'h3',text:T('Λίστα αγορών','Shopping list')}));
  var ni=h('input',{type:'text',maxlength:'80',placeholder:T('π.χ. αγκίστρια 4/0','e.g. 4/0 hooks'),enterkeyhint:'done','aria-label':T('Νέα γραμμή','New item')}), add=function(){ var t=ni.value.trim(); if(!t) return; addShop(t); rd(); };
  ni.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); add(); } });
  c3.append(h('div',{class:'tkshadd'},ni,h('button',{class:'btn pri',type:'button',text:T('Πρόσθεσε','Add'),onclick:add})));
  if(!a.length) c3.append(h('p',{class:'sub',text:T('Η λίστα είναι άδεια.','The list is empty.')}));
  var BI=byId();
  a.forEach(function(x){ var g=x.g, it=g.tk?BI[g.tk]:null, linked=!!(it&&qtyTracked(it)), sub=shSub(g), del=h('button',{class:'iconbtn',type:'button','aria-label':T('Διαγραφή ','Delete ')+x.t,text:'✕',onclick:function(){ var un=B.tkShop.del(x.id); rd();
      if(un) B.toast(T('Διαγράφηκε: ','Deleted: ')+x.t,8000,{label:T('Αναίρεση','Undo'),fn:function(){ un(); rd(); }}); }}), main;
    if(linked&&g.pend.length) main=h('span',{class:'tkshl tkshask'},h('b',{text:x.t}),h('small',{class:'bad',text:sub}));
    else if(linked&&!g.closed) main=h('span',{class:'tkshl'},h('b',{text:x.t}),sub?h('small',{text:sub}):null);
    else if(linked) main=h('span',{class:'tkshl done'},h('b',{text:x.t}),h('small',{text:sub}));
    else { var cb=h('input',{type:'checkbox',checked:!!x.d,'aria-label':x.t}); cb.addEventListener('change',function(){ B.tkShop.done(x.id,cb.checked); rd(); }); main=h('label',{class:'tg'},cb,h('span',{text:x.t,class:x.d?'done':null})); }
    var rw=h('div',{class:'lyrow tkrow tkshr'+(linked?' tkshk':'')},main);
    if(linked&&!g.closed&&!g.pend.length) rw.append(h('button',{type:'button',class:'btn sm tkbyb',text:T('Αγόρασα ›','Bought ›'),'aria-label':T('Αγόρασα: ','Bought: ')+x.t,onclick:function(){ shopBuy(g,rd); }}));
    if(linked&&g.pend.length) rw.append(h('button',{type:'button',class:'btn sm tkbyb tkbychk',text:T('Έλεγξε ›','Check ›'),'aria-label':T('Έλεγξε: ','Check: ')+x.t,onclick:function(){ shopAsk(g,rd); }}));
    rw.append(del); c3.append(rw); });
  if(B.tkShop.lines(true).some(function(g){ return g.closed; })) c3.append(h('button',{class:'btn sm',type:'button',text:T('Καθάρισε τα αγορασμένα','Clear bought items'),onclick:function(){ B.tkShop.clearDone(); rd(); }})); /* και όσες κρύφτηκαν μετά από 24 ώρες */
  out.push(c3); return out; }
B.tkShopIds=shopIds; B.tkOutOf=outOf; B.tkShopBuy=shopBuy; B.tkShopTab=shopTab;
/* μοντέλο τεχνητού σε πολλά χρώματα = μία γραμμή «×2 (●1 ●1)» (§3Β, απόφαση Claude για την Κύρια) */
function modelKey(x){ if(x.type!=='lure') return ''; var n=String(x.name||'').split(' · ')[0].trim().toLowerCase(); return n?(String(x.brand||'').trim().toLowerCase()+'|'+n):''; }
function palHex(x){ var L=B.lure, c=artCols(x), P=L&&L.PAL||[], k=c&&c[0]; for(var i=0;i<P.length;i++) if(P[i][0]===k) return P[i][2]; return ''; }
/* «−1» (απόφαση Dinos 10:24 + §3Β): μόνο όπου μετράς· με πολλά χρώματα/κουτιά ρωτά «ποιο;»· Αναίρεση 8″ */
function minusOne(list,bk){ var SK=B.tkStock, qn=function(x){ return bk?SK.byBox(x).n[bk]:x.qty; }, one=function(x){ if(bk) lostOne(x,SK.realBox(x,bk)); else lostOne(x); }, L=list.filter(function(x){ return countable(x)&&qn(x)>0; }); if(!L.length) return; /* m-tk-listb: bk = το κουτί που βλέπεις */
  if(L.length===1){ one(L[0]); return; }
  var sh, body=h('div',{class:'list'}); L.forEach(function(x){ var b1=bk?(bk==='~'?'':bk):B.lureBox&&B.lureBox.key(x), dot=palHex(x);
    body.append(h('button',{type:'button',class:'li tkwhich',onclick:function(){ sh.close(true); one(x); }},h('span',{class:'tkdot',style:dot?{color:dot}:null,text:'●','aria-hidden':'true'}),h('span',{class:'tx'},h('b',{text:x.name||'—'}),h('small',{text:(b1?B.lureBox.label(b1,x)+' · ':'')+'×'+qn(x)})),h('b',{class:'tkm1x',text:'−1'}))); });
  sh=B.sheet({title:T('Ποιο;','Which one?'),body:body}); }
/* ===== m-tk-stock-c2a (Dinos 23/12 00:46 «Ναι», brief c2 v3): «📍 Πού είναι» =====
   Θέση σε τσάντα, κουτί, μεγάλο κομμάτι (καλάμι, μουλινέ, ψαροντούφεκο, δίχτυ, παραγάδι, κλουβί)· το τεχνητό παίρνει τη θέση του κουτιού του,
   το σετ από καλάμι + μουλινέ. Χωρίς καμία θέση η κύρια οθόνη μένει ίδια (μόνο ⋯ «Πού είναι», φόρμα, τσάντα, κουτί). */
var plF=null; /* φίλτρο: null = Παντού, '-' = χωρίς θέση, αλλιώς id σημείου */
function LC(){ return B.tkLoc; }
function plNm(id){ return (LC()&&LC().places.name(id))||'—'; }
function tripEnd(){ if(B.tkPack&&B.tkPack.tripEnd) return B.tkPack.tripEnd(); var t=0; trips().forEach(function(x){ if(+x.endMs>t) t=+x.endMs; }); return t; } /* c2c: ίδιος κανόνας με το core (μόνο Έναρξη / Τέλος) */
function plAge(at){ if(!at) return ''; var d=new Date(at), n=new Date(), dd=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
  if(dd<=0) return T('σήμερα','today'); if(dd===1) return T('χθες','yesterday'); if(dd<7){ try{ return d.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short'}); }catch(e){} } return d.getDate()+'/'+(d.getMonth()+1); }
/* παλιά: πάνω από 14 μέρες, ή Βάρκα / Αυτοκίνητο πριν από την τελευταία έξοδο (τα καλάμια πάνε σπίτι για ξέβγαλμα) */
function plOld(o,te){ if(!o||!o.pl||!o.at) return false; if(Date.now()-o.at>14*864e5) return true; return (o.pl==='pl-boat'||o.pl==='pl-car')&&te>o.at+30*6e4; }
function locTxt(o,te,full){ if(!o) return ''; if(o.why==='two') return '📍 ? · '+(full?T('σε δύο τσάντες, θέλει επιβεβαίωση','in two bags, needs a check'):T('δύο τσάντες','two bags')); if(o.why==='split') return '📍 ? · '+T('χωριστά','apart'); if(!o.pl) return '';
  return '📍 '+plNm(o.pl)+(o.why==='own'?' · '+(full?T('εκτός τσάντας','out of the bag'):T('εκτός','loose')):'')+(o.at?' · '+plAge(o.at):'')+(plOld(o,te)?' ?':''); } /* fisherman P2: σύντομο στις γραμμές (360 px) */
function itemLoc(x,M){ var LP=LC(); if(!LP||!x) return {pl:null,why:'none'}; if(x.type==='lure'){ var k=B.lureBox.key(x); return k?LP.of('box',k,M):{pl:null,why:'none'}; }
  return LP.BIG[x.type]||x.type==='set'?LP.of('tk',x.id,M):{pl:null,why:'none'}; }
function plTrack(x){ return !!x&&(x.type==='lure'||x.type==='set'||!!(LC()&&LC().BIG[x.type])); }
/* ChatGPT P1: τεχνητό μοιρασμένο σε κουτιά (stock-b) → όλα τα σημεία των κουτιών με θετικό υπόλοιπο */
function itemPls(x,M){ var o=[], m=plPer(x,M); if(m){ Object.keys(m).forEach(function(p){ o.push(p==='-'?null:p); }); if(o.length) return o; } return [itemLoc(x,M).pl]; }
/* ποσότητα ανά μέρος από τα κουτιά του stock-b· «Χωρίς κουτί» = χωρίς θέση (ChatGPT P1) */
function plPer(x,M){ if(x.type!=='lure'||!B.tkStock||x.qty==null) return null; var L=null; try{ L=B.tkStock.state(x); }catch(e){} if(!L||!L.has) return null; var m={};
  Object.keys(L.box).forEach(function(k){ if(L.box[k]>0){ var p=k==='-'?'-':(LC().of('box',k,M).pl||'-'); m[p]=(m[p]||0)+L.box[k]; } }); return m; }
function plMatch(o){ return plF==null||(plF==='-'?!o.pl:o.pl===plF); }
function plMatchIt(x,M,at){ var p=at===undefined?plF:at; if(p==null) return true; if(!plTrack(x)) return false; var ps=itemPls(x,M); return p==='-'?ps.indexOf(null)>=0:ps.indexOf(p)>=0; } /* agent P2: «Χωρίς θέση» μόνο για όσα έχουν θέση (όχι νήματα, αγκίστρια) */
function boxKeys(){ var s={}, o=[]; items().forEach(function(x){ var k=x.type==='lure'&&!x.archived?B.lureBox.key(x):''; if(k&&!s[k]){ s[k]=1; o.push(k); } });
  B.lureBags.list().forEach(function(g){ g.boxes.forEach(function(k){ if(!s[k]){ s[k]=1; o.push(k); } }); }); return o; }
function boxNm(k){ var x=items().filter(function(y){ return y.type==='lure'&&B.lureBox.key(y)===k; })[0]; return B.lureBox.label(k,x); }
/* «Όλα στο Χ»: τσάντες, κουτιά εκτός τσάντας και μεγάλα κομμάτια· ένα toast με Αναίρεση */
function allTo(pl){ var LP=LC(), L=[]; B.lureBags.list().forEach(function(g){ L=L.concat(LP.set('bag',g.id,pl)); });
  var M=LP.map(); boxKeys().forEach(function(k){ var o=LP.of('box',k,M); if(!o.bags||!o.bags.length||o.why==='own') L=L.concat(LP.set('box',k,pl)); });
  items().forEach(function(x){ if(LP.BIG[x.type]&&!x.archived) L=L.concat(LP.set('tk',x.id,pl)); }); return L; }
function locDone(list,msg,after){ list=list||[]; var ok=list.filter(Boolean), bad=list.length-ok.length; if(after) after();
  if(bad&&!ok.some(function(x){ return !x.noop; })){ if(B.storeFail) B.storeFail('loc'); return; }
  if(bad) msg=T('Δεν αποθηκεύτηκαν όλα: ','Not all saved: ')+(list.length-bad)+'/'+list.length; /* ChatGPT P1: μερική αποτυχία → τι έγινε + Αναίρεση γι' αυτά */
  B.toast(msg,8000,{label:T('Αναίρεση','Undo'),fn:function(){ var n=LC().undo(ok); if(after) after(); if(n) B.toast(n+T(' άλλαξαν στο μεταξύ και δεν αναιρέθηκαν.',' changed in the meantime and were not undone.'),6000); }}); }
function nIt(n){ return n+' '+(n===1?T('αντικείμενο','item'):T('αντικείμενα','items')); }
function firstAsk(close,after){ var c=h('div',{class:'card tkplask'},h('b',{text:T('Πού είναι τώρα ο εξοπλισμός σου;','Where is your tackle now?')}),h('small',{class:'sub',text:T('Μία φορά, για να ξεκινήσεις. Μετά αλλάζεις ένα-ένα.','Once, to get started. Then change items one by one.')}));
  var r=h('div',{class:'tkplb'}); [['pl-home',T('Όλα στο σπίτι','All at home')],['pl-boat',T('Όλα στη βάρκα','All on the boat')]].forEach(function(p){ r.append(h('button',{type:'button',class:'btn',text:p[1],onclick:function(){ close(); var L=allTo(p[0]); locDone(L,'📍 '+nIt(L.filter(function(x){ return x&&!x.noop; }).length)+' → '+plNm(p[0]),after); }})); });
  c.append(r,h('button',{type:'button',class:'linkbtn tkpllater',text:T('Αργότερα','Later'),onclick:function(){ ls.set('alkyon-tk-pllater',1); c.remove(); }})); return c; } /* ChatGPT P2: θυμάται το «Αργότερα» (μόνο στο φύλλο ενός πράγματος· στο ⋯ «Πού είναι» μένει) */
function newPlace(cb){ var sh, inp=h('input',{type:'text',maxlength:'40',placeholder:T('π.χ. Αποθήκη μαρίνας','e.g. Marina storage'),'aria-label':T('Όνομα μέρους','Place name')}), err=h('small',{class:'err'});
  sh=B.sheet({title:T('Νέο μέρος','New place'),stack:true,body:h('div',{class:'bform'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),inp),err,
    h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:function(){ var id=LC().places.add(inp.value); if(!id){ err.textContent=inp.value.trim()?T('Υπάρχει ήδη, ή έχεις ήδη 2 δικά σου.','Already exists, or you already have 2 of your own.'):T('Γράψε όνομα.','Enter a name.'); return; } sh.close(true); cb(id); }}))}); }
/* φύλλο «📍 Πού είναι;» για ένα πράγμα: 3 κουμπιά 44 px + δικά σου + «Νέο σημείο» */
function locPick(title,k,ref,after){ var LP=LC(), sh, M=LP.map(), cur=LP.of(k,ref,M), te=tripEnd(), body=h('div',{class:'bform tkpl'});
  if(!M.any&&!ls.get('alkyon-tk-pllater',0)) body.append(firstAsk(function(){ sh.close(true); },after));
  var why=''; if(k==='box'&&cur.bags&&cur.bags.length){ var bn=cur.bags.map(function(b){ return (M.bags[b]&&M.bags[b].n)||''; }).filter(Boolean).join(', ');
    why=cur.why==='own'?T('Εκτός τσάντας («','Out of the bag (“')+bn+T('»).','”).'):cur.why==='two'?T('Σε δύο τσάντες σε άλλο σημείο («','In two bags in different places (“')+bn+T('»). Πού είναι;','”). Where is it?'):T('Στην τσάντα «','In the bag “')+bn+T('».','”.'); }
  var now=locTxt(cur,te,true); if(now||why) body.append(h('p',{class:'sub tkplnow',text:[now,why].filter(Boolean).join(' · ')}));
  function go(id){ sh.close(true); locDone(LP.set(k,ref,id),'📍 '+title+' → '+plNm(id),after); }
  var row=h('div',{class:'tkplb',role:'group','aria-label':T('Μέρη','Places')}); LP.places.list().forEach(function(p){ var on=cur.pl===p.id;
    row.append(h('button',{type:'button',class:'btn tkplbtn'+(on?' on':''),'aria-pressed':String(on),text:(on?'✓ ':'')+p.n,onclick:function(){ go(p.id); }})); });
  body.append(row);
  if(LP.places.list().filter(function(p){ return !p.def; }).length<LP.places.max) body.append(h('button',{type:'button',class:'linkbtn tkplnew',text:'＋ '+T('Νέο μέρος','New place'),onclick:function(){ newPlace(go); }}));
  if(k==='box'&&cur.why==='own') body.append(h('button',{type:'button',class:'btn full',text:'↩ '+T('Ξανά στην τσάντα','Back in the bag'),onclick:function(){ sh.close(true); locDone(LP.clear('box',ref),T('Ξανά στην τσάντα: ','Back in the bag: ')+title,after); }}));
  else if(cur.pl&&cur.why==='self') body.append(h('button',{type:'button',class:'linkbtn tkplclr',text:T('Δεν ξέρω πού είναι','I don\'t know where it is'),onclick:function(){ sh.close(true); locDone(LP.clear(k,ref),'📍 ? · '+title,after); }}));
  sh=B.sheet({title:'📍 '+title,body:body,stack:true}); }
function locBtn(title,k,ref,after){ var o=LC().of(k,ref), t=locTxt(o,tripEnd(),true); return h('button',{type:'button',class:'li tkplrow',onclick:function(){ locPick(title,k,ref,after); }},h('span',{class:'tx'},h('b',{text:'📍 '+T('Πού είναι','Where is it')}),h('small',{text:t?t.replace(/^📍 /,''):T('Δεν το έχεις πει ακόμη','Not set yet')})),B.icon('chev')); }
/* ===== m-tk-stock-c2b (Dinos 23/12 05:56 «Ναι», brief c2 v3 §c2b): «Για τη Βάρκα» =====
   Μία λίστα ετοιμασίας: Να πάρεις · Θέλουν έλεγχο · Για αγορά · Στη Βάρκα ✓. Κάθε γραμμή σε μία ενότητα, με μία ενέργεια.
   «Φόρτωσα (n)» γράφει μόνο θέσεις (c2a) για ό,τι διάλεξες· τα «Θέλουν έλεγχο» δεν μπαίνουν ποτέ στο «Όλα». */
function PK(){ return B.tkPack; }
function pkFrom(pl){ var n=plNm(pl), D={'pl-boat':[['Βάρκα','Boat'],'Από τη Βάρκα','From the boat'],'pl-home':[['Σπίτι','Home'],'Από το Σπίτι','From home'],'pl-car':[['Αυτοκίνητο','Car'],'Από το Αυτοκίνητο','From the car']}[pl];
  if(D&&D[0].indexOf(n)>=0) return T(D[1],D[2]); return T('Από «','From “')+n+T('»','”'); }
function pkSrc(e){ return (e.src||[{pl:e.from,n:e.take}]).map(function(x){ return x.n+' '+pkFrom(x.pl).replace(/^./,function(c){ return c.toLowerCase(); }); }).join(' + '); }
function pkAt(pl){ var n=plNm(pl), D={'pl-boat':[['Βάρκα','Boat'],'Στη Βάρκα','On the boat'],'pl-home':[['Σπίτι','Home'],'Στο Σπίτι','At home'],'pl-car':[['Αυτοκίνητο','Car'],'Στο Αυτοκίνητο','In the car']}[pl]; /* ChatGPT P1: ποτέ «εδώ» */
  if(D&&D[0].indexOf(n)>=0) return T(D[1],D[2]); return T('Στο «','At “')+n+T('»','”'); }
/* c2d-b: τεχνικές = δική σου επιλογή ανά μέρος, αλλιώς αυτόματα (Σχέδιο / τελευταία έξοδος). Η δική σου παύει όταν τελειώσει νέα έξοδος (άλλο sid, endMs μετά από αυτή που ήξερε:
   σύγκριση τέλους εξόδου με τέλος εξόδου, όχι ρολογιών) ή εμφανιστεί σχέδιο για ΑΛΛΗ μέρα. Παλιός πίνακας (πριν το c2d-b) = δική σου για όλα τα μέρη ως την επόμενη έξοδο. */
function pkTechSt(){ var v=ls.get('alkyon-tk-packtech',null); if(Array.isArray(v)) return {legacy:v.filter(function(x){ return typeof x==='string'; }),by:{}}; return v&&typeof v==='object'&&v.by?v:{by:{}}; }
function pkTechMig(){ var st=pkTechSt(); if(!st.legacy) return st; if(!LC()||!PK()) return {by:{},legacy:st.legacy}; /* agent P2: χωρίς σημεία ακόμη, καμία εγγραφή */ var by={}; if(st.legacy.length) LC().places.list().forEach(function(p){ var L=PK().lastTrip(p.id), N=PK().planNow(p.id); by[p.id]={techs:st.legacy.slice(),sid:L?L.sid:'',end:L?L.end:0,plans:PK().plansNow(p.id),ts:Date.now()}; }); ls.set('alkyon-tk-packtech',{v:2,by:by}); return {by:by}; } /* παλιός πίνακας = δική σου επιλογή ως την επόμενη έξοδο */
function pkTechInfo(pl){ pl=pl||'pl-boat'; var P=PK(); if(!P||!P.techAuto) return {techs:[],src:''}; var st=pkTechMig(), A=P.techAuto(pl), m=st.by[pl]||(st.legacy?{techs:st.legacy,sid:'',end:0,plans:P.plansNow(pl),ts:Date.now()}:null), L=P.lastTrip(pl), NP=P.plansNow(pl);
  if(m){ var was=Array.isArray(m.plans)?m.plans:(m.plan?[m.plan]:[]), newTrip=L&&L.sid!==m.sid&&(+m.end>0?L.end>+m.end:L.end>(+m.ts||0)), newPlan=NP.some(function(d){ return was.indexOf(d)<0; }); /* agent P1: όλα τα σχέδια της στιγμής· P2: χωρίς έξοδο αναφοράς μετρά μόνο έξοδος μετά την επιλογή */
    if(!newTrip&&!newPlan) return {techs:(m.techs||[]).slice(),src:'mine',auto:A}; }
  return {techs:A.techs.slice(),src:A.src,at:A.at,date:A.date,day:A.day,auto:A}; }
function pkTech(pl){ return pkTechInfo(pl).techs; }
function pkTechSet(pl,techs){ var st=pkTechMig(), L=PK().lastTrip(pl), by={}; Object.keys(st.by||{}).forEach(function(k){ by[k]=st.by[k]; });
  if(techs==null) delete by[pl]; else by[pl]={techs:techs.slice(),sid:L?L.sid:'',end:L?L.end:0,plans:PK().plansNow(pl),ts:Date.now()};
  ls.set('alkyon-tk-packtech',{v:2,by:by}); }
var WDG=[['Κυριακής','Sunday'],['Δευτέρας','Monday'],['Τρίτης','Tuesday'],['Τετάρτης','Wednesday'],['Πέμπτης','Thursday'],['Παρασκευής','Friday'],['Σαββάτου','Saturday']];
function pkTechSrc(I){ if(I.src==='now') return T('Από την τρέχουσα έξοδο','From the current trip'); if(I.src==='plan') return I.day===0?T('Από το Σχέδιο για σήμερα','From today’s plan'):T('Από το Σχέδιο για αύριο','From tomorrow’s plan');
  if(I.src==='trip'){ var d=new Date(I.at), n=new Date(), dd=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
    if(dd<=0) return T('Από τη σημερινή έξοδο','From today’s trip'); if(dd===1) return T('Από τη χθεσινή έξοδο','From yesterday’s trip');
    if(dd<7) return T('Από την έξοδο της ','From ')+T(WDG[d.getDay()][0],WDG[d.getDay()][1])+T('',"’s trip"); return T('Από την έξοδο της ','From the ')+d.toLocaleDateString(T('el-GR','en-GB'),{day:'numeric',month:'short'})+T('',' trip'); } /* agent P3: χωρίς αμφίσημο d/m */
  return ''; }
function pkFree(pl){ var v=ls.get('alkyon-tk-packfree',null)||{}, o=v[pl]; if(!o||typeof o!=='object') return {}; /* νέα ετοιμασία: μετά από έξοδο ή 12 ώρες */
  if(!(o.ts>0)||Date.now()-o.ts>12*36e5||tripEnd()>o.ts) return {}; return o.ids||{}; }
function pkFreeSet(pl,id,on){ var v=ls.get('alkyon-tk-packfree',null)||{}, cur=pkFree(pl); if(on) cur[id]=1; else delete cur[id]; v[pl]={ts:Date.now(),ids:cur}; ls.set('alkyon-tk-packfree',v); }
function pkCount(pl,tech){ if(!PK()) return 0; var R=PK().missing(pl,{tech:tech}); return R.bring.length+R.check.length+R.buy.length; }
/* c2c Δ (ψαράς P1): «6 στο κουτί «Καλαμάρι» · δεν ξέρεις πού είναι» + «Βάρκα 0/10» */
function bagNm(id){ var g=(B.lureBags&&B.lureBags.list()||[]).filter(function(x){ return x.id===id; })[0]; return g?g.n:'—'; }
function qtyPlSub(e,pl){ var tg=e.boxes[0], w=tg.k==='bag'?T('στην τσάντα «','in the bag “')+bagNm(tg.ref)+T('»','”'):T('στο κουτί «','in the box “')+boxNm(tg.ref)+T('»','”'), more=e.boxes.length>1?' +'+(e.boxes.length-1)+T(' κουτί',' box')+(e.boxes.length>2?T('ά','es'):''):'';
  return e.unk+' '+w+more+T(' · δεν ξέρεις πού είναι',' · location unknown')+'\n'+qn(pl,e); }
/* c2d-a (ψαράς P1): «Βάρκα: 4 από 10», όχι «4/10» (μπερδεύεται με νούμερο αγκιστριού 4/0) */
function qn(pl,e){ return plNm(pl)+': '+e.here+T(' από ',' of ')+e.min; }
/* «Μέτρησα τη Βάρκα» (ψαράς / σχεδίαση P1: όχι «στη βάρκα») */
function pkCnt(pl){ var n=plNm(pl), D={'pl-boat':[['Βάρκα','Boat'],'Μέτρησα τη Βάρκα','Count the boat'],'pl-home':[['Σπίτι','Home'],'Μέτρησα το Σπίτι','Count at home'],'pl-car':[['Αυτοκίνητο','Car'],'Μέτρησα το Αυτοκίνητο','Count the car']}[pl]; if(D&&D[0].indexOf(n)>=0) return T(D[1],D[2]); return T('Μέτρησα «','Count “')+n+T('»','”'); }
function pkNm(e){ return (e.k==='bag'?'👜 ':e.k==='box'?'🗃 ':'')+e.n; }
function pkByIt(e){ return e.k==='tk'?byId()[e.ref]:null; }
var PKWHY={unk:['Άγνωστη θέση','Location unknown'],old:['Θέση παλιά · ','Old location · '],two:['Σε δύο τσάντες','In two bags'],split:['Καλάμι και μουλινέ χωριστά','Rod and reel apart'],qty:['Δεν ξέρεις πόσα έχεις αλλού','Unknown count elsewhere'],cnt:['Η ποσότητα θέλει μέτρηση','Count needs a check'],plUnk:['Δεν ξέρεις πού είναι','Location unknown'],qtyPl:['Δεν ξέρεις πού είναι το κουτί','Box location unknown']};
function packSheet(o){ o=o||{}; if(!PK()||!LC()) return; var pl=o.pl||ls.get('alkyon-tk-packpl','pl-boat'), tech=o.tech?o.tech.slice():pkTech(o.pl||ls.get('alkyon-tk-packpl','pl-boat')), ti=pkTechInfo(o.pl||ls.get('alkyon-tk-packpl','pl-boat')), sel={}, sh, body=h('div',{class:'bform tkpg'}), foot=h('div',{class:'tkpgfoot'});
  if(!LC().places.list().some(function(p){ return p.id===pl; })) pl='pl-boat';
  if(!o.tech){ ti=pkTechInfo(pl); tech=ti.techs; } /* agent P2: τεχνικές μετά τη διόρθωση του μέρους */
  function redo(){ paint(); draw(); }
  /* c2d-a: «Πήρα» — ένα μέρος = ✓ (γίνεται τώρα)· δύο μέρη ή αβέβαιο κουτί = › (ανοίγει φύλλο) */
  function takeBtn(e,it){ var SK=B.tkStock, src=e.src||[{pl:e.from,n:e.take}];
    if(isPlI(it)){ if(src.length===1) return btn(T('Πήρα ','Got ')+e.take+' ✓',function(){ takeDo(it,[[SK.plKey(src[0].pl),SK.plKey(pl),src[0].n]]); }); return btn(T('Πήρα ','Got ')+e.take+' ›',function(){ takeSheet(e,it); }); }
    var to=B.lureBox.key(it), M=LC().map(), SL=SK.state(it), fb=src.length===1?Object.keys(SL.box).filter(function(k){ return SL.box[k]>0&&k!==to&&LC().of('box',k,M).pl===src[0].pl; }):[];
    if(to&&LC().of('box',to,M).pl===pl&&fb.length===1&&SL.box[fb[0]]>=e.take) return btn(T('Πήρα ','Got ')+e.take+' ✓',function(){ takeDo(it,[[fb[0],to,e.take]]); }); /* σχεδίαση P1: σαφές κουτί προορισμού */
    return btn(T('Πήρα ','Got ')+e.take+' ›',function(){ skMove(it,redo,{from:fb[0],to:to&&LC().of('box',to,M).pl===pl?to:null,n:e.take}); }); }
  function takeDo(it,L){ var SK=B.tkStock, cur=byId()[it.id]||it, S0=SK.state(cur); if(L.some(function(x){ return (S0.box[x[0]]||0)<x[2]; })){ B.toast(T('Η λίστα άλλαξε. Έλεγξέ την ξανά.','The list changed. Check it again.'),5000); redo(); return; } /* επανέλεγχος υπολοίπων */
    var ids=SK.moveMany(cur,L); redo(); if(!ids){ B.toast(T('Δεν αποθηκεύτηκε. Τίποτα δεν άλλαξε.','Not saved. Nothing changed.'),6000); return; }
    var n=L.reduce(function(a,x){ return a+x[2]; },0); B.toast((cur.name||'')+' · '+n+' → '+plNm(pl),8000,{label:T('Αναίρεση','Undo'),fn:function(){ ids.slice().reverse().forEach(function(id){ SK.undo(id); }); redo(); }}); }
  function takeSheet(e,it){ var SK=B.tkStock, cur=byId()[it.id]||it, P=SK.plQty(cur), src=(e.src||[{pl:e.from,n:e.take}]).map(function(x){ return {pl:x.pl,n:x.n,mx:Math.max(0,P.by[x.pl]||0)}; }), sh2, b=h('div',{class:'bform tktake'}), tot=h('p',{class:'sub','aria-live':'polite'});
    Object.keys(P.by).forEach(function(p){ if(p!==pl&&P.by[p]>0&&!src.some(function(x){ return x.pl===p; })) src.push({pl:p,n:0,mx:P.by[p]}); });
    var go2=null; function sum(){ var t=src.reduce(function(a,x){ return a+x.n; },0); tot.textContent=plNm(pl)+': '+e.here+' → '+(e.here+t)+T(' από ',' of ')+e.min; if(go2){ go2.textContent=T('Πήρα ','Got ')+t+' ✓'; go2.disabled=!t; } return t; }
    src.forEach(function(x){ var v=h('b',{class:'tktakev',text:String(x.n)}); function st(d){ x.n=Math.max(0,Math.min(x.mx,x.n+d)); v.textContent=String(x.n); sum(); }
      b.append(h('div',{class:'tkarow tktakerow'},h('span',{class:'tkatx'},h('b',{text:pkFrom(x.pl)}),h('small',{text:T('έχει ','has ')+x.mx})),h('span',{class:'tkmvn'},h('button',{type:'button',class:'btn sm',text:'−','aria-label':T('Λιγότερα · ','Fewer · ')+plNm(x.pl),onclick:function(){ st(-1); }}),v,h('button',{type:'button',class:'btn sm',text:'+','aria-label':T('Περισσότερα · ','More · ')+plNm(x.pl),onclick:function(){ st(1); }})))); });
    go2=h('button',{type:'button',class:'btn pri full',text:'',onclick:function(){ var L=src.filter(function(x){ return x.n>0; }).map(function(x){ return [SK.plKey(x.pl),SK.plKey(pl),x.n]; }); sh2.close(true); if(L.length) takeDo(it,L); }}); sum(); b.append(tot,go2); /* σχεδίαση P2: αριθμός στο κουμπί, ανενεργό στο 0 */
    sh2=B.sheet({title:(it.name||'')+' → '+plNm(pl),body:b,stack:true}); }
  /* «χωρίς μέρος» (και κλειδιά μερών που σβήστηκαν) → ένα μέρος· η μετακίνηση αφαιρεί από το πραγματικό κλειδί (ChatGPT P1) */
  function noneKeys(it){ var SK=B.tkStock, P=SK.plQty(byId()[it.id]||it); return Object.keys(P.keys).filter(function(k){ var p=SK.plOf(k); return P.keys[k]>0&&(!p||P.by[p]==null); }).map(function(k){ return [k,P.keys[k]]; }); }
  function noneTo(it,to,n,after){ var SK=B.tkStock, L=[], left=n==null?1e9:n; noneKeys(it).forEach(function(x){ var m=Math.min(left,x[1]); if(m>0){ L.push([x[0],SK.plKey(to),m]); left-=m; } }); if(!L.length){ if(after) after(); return; }
    var cur=byId()[it.id]||it, ids=SK.moveMany(cur,L); if(after) after(); draw(); if(!ids){ B.toast(T('Δεν αποθηκεύτηκε. Τίποτα δεν άλλαξε.','Not saved. Nothing changed.'),6000); return; }
    var c=L.reduce(function(a,x){ return a+x[2]; },0); B.toast((cur.name||'')+' · '+c+' → '+plNm(to),8000,{label:T('Αναίρεση','Undo'),fn:function(){ ids.slice().reverse().forEach(function(id){ SK.undo(id); }); if(after) after(); draw(); }}); }
  function noneSheet(it,after){ var sh2, b=h('div',{class:'bform'}), mx=noneKeys(it).reduce(function(a,x){ return a+x[1]; },0), v=mx, vb=h('b',{class:'tktakev',text:String(mx)});
    function st(d){ v=Math.max(1,Math.min(mx,v+d)); vb.textContent=String(v); }
    b.append(h('div',{class:'fld',role:'group','aria-label':T('Πόσα','How many')},h('span',{text:T('Πόσα','How many')}),h('span',{class:'tkmvn'},h('button',{type:'button',class:'btn sm',text:'−','aria-label':T('Λιγότερα','Fewer'),onclick:function(){ st(-1); }}),vb,h('button',{type:'button',class:'btn sm',text:'+','aria-label':T('Περισσότερα','More'),onclick:function(){ st(1); }}))));
    b.append(h('p',{class:'sub',text:T('Σε ποιο μέρος;','Which place?')})); /* ψαράς / σχεδίαση P1: πρώτα «Πόσα», μετά το μέρος */
    LC().places.list().forEach(function(p){ b.append(h('button',{type:'button',class:'btn full tkplbtn',text:p.n+' ✓',onclick:function(){ sh2.close(true); noneTo(it,p.id,v,after); }})); });
    sh2=B.sheet({title:'📍 '+(it.name||''),body:b,stack:true}); }
  function btn(t,fn,pri){ return h('button',{type:'button',class:'btn sm'+(pri?' pri':''),text:t,onclick:fn}); }
  function paint(){ var R=PK().missing(pl,{tech:tech}), TE=tripEnd(), plS=h('select',{class:'select tkpgpl','aria-label':T('Για','For')}); body.replaceChildren(); foot.replaceChildren();
    LC().places.list().forEach(function(p){ plS.append(h('option',{value:p.id,text:p.n,selected:p.id===pl})); });
    plS.addEventListener('change',function(){ pl=plS.value; ls.set('alkyon-tk-packpl',pl); ti=pkTechInfo(pl); tech=ti.techs; sel={}; paint(); }); /* c2d-b: τεχνικές ανά μέρος */
    body.append(h('label',{class:'tkpgfor'},h('span',{text:T('Για:','For:')}),plS));
    var UL=pl!=='pl-home'&&PK().unload?PK().unload({pl:pl}):[]; if(UL.length) body.append(h('button',{type:'button',class:'li tkarow tkunattn tkuntop',onclick:function(){ unloadSheet({pl:pl,after:redo}); }},h('span',{class:'tkatx'},h('b',{text:unlTxt(UL)}),h('small',{text:T('Πρώτα ό,τι γυρίζει πίσω','First, what goes back')})),B.icon('chev'))); /* σχεδίαση P2 */
    var TS=PK().techs(); if(TS.length){ var cr=h('div',{class:'chips tkpgtc',role:'group','aria-label':T('Τεχνικές','Techniques')});
      TS.forEach(function(k){ var on=tech.indexOf(k)>=0; cr.append(h('button',{type:'button',class:'chip'+(on?' on':''),'aria-pressed':String(on),text:(on?'✓ ':'')+B.lureTech.name(k),onclick:function(){ tech=on?tech.filter(function(x){ return x!==k; }):tech.concat([k]); pkTechSet(pl,tech); ti=pkTechInfo(pl); sel={}; paint(); }})); });
      body.append(cr); var TI=ti, /* ψαράς P2: η πηγή δεν αλλάζει μπροστά σου όσο είναι ανοιχτό το φύλλο */ tsrc=TI.src==='mine'?(TI.auto&&TI.auto.techs.length?h('p',{class:'sub tkpgsrc'},h('span',{text:T('Δική σου επιλογή · ','Your pick · ')}),h('button',{type:'button',class:'linkbtn tkpgauto',text:'↺ '+T('Αυτόματα','Auto'),'aria-label':T('Αυτόματα: ','Auto: ')+pkTechSrc(TI.auto),onclick:function(){ pkTechSet(pl,null); ti=pkTechInfo(pl); tech=ti.techs; sel={}; paint(); }})):null):(TI.src&&!o.tech?h('p',{class:'sub tkpgsrc',text:pkTechSrc(TI)}):null); if(tsrc) body.append(tsrc); } /* c2d-b: από πού ήρθαν οι τεχνικές */
    var nPin=PK().wants(pl).length;
    if(!nPin&&!tech.length){ body.append(h('div',{class:'card tkpgfirst'},h('b',{text:T('Τι μένει πάντα εκεί; · ','What always stays there? · ')+plNm(pl)}),h('small',{class:'sub',text:T('Βάλε 📌 σε τσάντες, κουτιά και καλάμια που θέλεις πάντα εκεί. Ή διάλεξε τεχνική πάνω.','Pin bags, boxes and rods you always want there. Or pick a technique above.')}),
        h('button',{type:'button',class:'btn pri',text:'📌 '+T('Διάλεξε τι μένει','Choose what stays'),onclick:function(){ pinSheet(pl,redo); }}))); }
    function sec(t,n,cls){ var hh=h('h3',{class:'listh tkpgh '+(cls||''),text:t+(n!=null?' ('+n+')':'')}); body.append(hh); }
    function row(e,sub,act,chk){ var r=h(chk?'label':'div',{class:'tkarow tkpgrow'}); /* agent P2: όλη η γραμμή πατιέται */ if(chk) r.append(chk); r.append(h('span',{class:'tkatx'},h('b',{text:pkNm(e)}),sub?h('small',{text:sub}):null)); if(act) r.append(act); body.append(r); return r; }
    var selable=R.bring.filter(function(e){ return e.take==null; }), sk={}; selable.forEach(function(e){ sk[e.k+':'+e.ref]=1; }); Object.keys(sel).forEach(function(k){ if(!sk[k]) delete sel[k]; }); /* agent P3: καμία παλιά επιλογή */
    if(R.bring.length){ sec(T('Να πάρεις','To bring'),R.bring.length);
      var lastF=null; R.bring.slice().sort(function(x,y){ return String(x.from).localeCompare(String(y.from)); }).forEach(function(e){ if(e.from!==lastF){ lastF=e.from; body.append(h('div',{class:'tkpgfrom',text:pkFrom(e.from)})); } if(e.take!=null){ var it=pkByIt(e), rr=row(e,qn(pl,e)+'\n'+T('Πάρε ','Take ')+pkSrc(e)+(e.rest?' · '+T('λείπουν ακόμη ','still short ')+e.rest:'')+(it&&isPlI(it)?'\n'+T('Άλλος αριθμός ›','Other number ›'):''),it?takeBtn(e,it):null); if(it&&isPlI(it)){ var tx=rr.querySelector('.tkatx'); tx.setAttribute('role','button'); tx.tabIndex=0; tx.classList.add('tkpgtx'); tx.addEventListener('click',function(){ takeSheet(e,it); }); } return; } /* c2d-a: «Πήρα n ✓» / «Πήρα n ›»· πάτημα στο κείμενο = άλλος αριθμός */
        var id=e.k+':'+e.ref, cb=h('input',{type:'checkbox',class:'tkpgcb','aria-label':pkNm(e)}); cb.checked=!!sel[id]; cb.addEventListener('change',function(){ if(cb.checked) sel[id]=e; else delete sel[id]; ft(); });
        row(e,(e.k==='bag'?T('τσάντα','bag'):e.k==='box'?T('κουτί','box'):'')+(e.o&&e.o.at?(e.k==='tk'?'':' · ')+T('ενημ. ','seen ')+plAge(e.o.at):''),null,cb); }); }
    if(R.check.length){ sec(T('Θέλουν έλεγχο','To check'),R.check.length,'warn');
      R.check.forEach(function(e){ var w=PKWHY[e.why]||PKWHY.unk, sub=e.why==='plUnk'?e.unk+' '+T('δεν ξέρεις πού είναι','location unknown')+' · '+qn(pl,e):e.why==='qtyPl'?qtyPlSub(e,pl):T(w[0],w[1])+(e.why==='old'&&e.o?plNm(e.o.pl)+' · '+plAge(e.o.at):'')+(e.why==='qty'?' · '+qn(pl,e)+' · ? '+e.unk:''), it=pkByIt(e), a=h('span',{class:'tkpgacts'});
        if(e.why==='unk'||e.why==='old'){ a.append(btn(pkAt(pl)+' ✓',function(){ locDone(PK().load([e],pl,{confirm:1}),'📍 '+e.n+' → '+plNm(pl),redo); }),btn('📍 '+T('Αλλού…','Elsewhere…'),function(){ if(it&&it.type==='set') partsSheet(it,redo); else locPick(e.n,e.k,e.ref,redo); })); } /* agent P1: σετ = καλάμι + μουλινέ */
        else if(e.why==='qtyPl'){ var tg=e.boxes[0], tl=tg.k==='bag'?bagNm(tg.ref):boxNm(tg.ref); a.append(btn((tg.k==='bag'?T('Η τσάντα «','The bag “')+tl+T('» είναι ','” is '):T('Είναι ','It is '))+pkAt(pl).replace(/^./,function(c){ return c.toLowerCase(); })+' ✓',function(){ locDone(LC().set(tg.k,tg.ref,pl),'📍 '+tl+' → '+plNm(pl),redo); }),btn('📍 '+T('Αλλού…','Elsewhere…'),function(){ locPick(tl,tg.k,tg.ref,redo); })); } /* c2c Δ: αβέβαιο μόνο το μέρος → ερώτηση θέσης· redo = ξανά υπολογισμός πριν από την επόμενη */
        else if(e.why==='two') a.append(btn(T('Διάλεξε τσάντα','Pick the bag'),function(){ locPick(e.n,e.k,e.ref,redo); }));
        else if(e.why==='split') a.append(btn(T('Δες τα κομμάτια','See the parts'),function(){ partsSheet(it,redo); }));
        else if(e.why==='plUnk'&&it){ var u0=e.unk; a.append(btn((u0===1?T('Είναι ','It is '):T('Τα ','Those ')+u0+T(' είναι ',' are '))+pkAt(pl).replace(/^./,function(c){ return c.toLowerCase(); })+' ✓',function(){ noneTo(it,pl,null,redo); }),btn('📍 '+T('Αλλού ›','Elsewhere ›'),function(){ noneSheet(it,redo); })); } /* c2d-a */
        else if(it&&B.tkStock) a.append(btn(T('Μέτρηση','Recount'),function(){ var L=B.tkStock.state(it), ng=Object.keys(L.box).filter(function(k){ return L.box[k]<0; })[0], k=Object.keys(L.chk||{})[0]||ng||(L.box['-']>0?'-':B.tkStock.boxOf(it)); skCount(it,k,redo); }));
        row(e,sub,a); }); }
    if(R.buy.length){ sec(T('Για αγορά','To buy'),R.buy.length);
      R.buy.forEach(function(e){ var it=pkByIt(e), a=h('span',{class:'tkpgacts'}), sub='';
        if(e.why==='arch'||e.why==='empty'){ sub=e.why==='arch'?T('Αρχειοθετημένο. Αντικατάσταση ή αφαίρεση από τη λίστα;','Archived. Replace it or remove from the list?'):T('Άδειο κουτί','Empty box');
          if(it) a.append(btn('＋ '+T('Λίστα','List'),function(){ var id=B.tkShop&&B.tkShop.add(shopTxt(it)); redo(); if(id) B.toast(T('Στη λίστα: ','Listed: ')+e.n,6000); }));
          a.append(btn(T('Αφαίρεση','Remove'),function(){ PK().want(pl,e.k,e.ref,false); redo(); })); }
        else { sub=qn(pl,e)+'\n'+T('Αγόρασε ','Buy ')+e.buyN; /* c2d-a: «πάρε … · αγόρασε» δεν υπάρχει πια (πρώτα «Πήρα» στο «Να πάρεις») */
          var on=it&&onList(it); a.append(!it||!B.tkStock?h('span'):on?h('small',{class:'tkpgon',text:'✓ '+T('στη λίστα','listed')}):btn('＋ '+T('Λίστα','List'),function(){ var id=B.tkShop&&B.tkShop.add(shopTxt(it),{tk:it.id,n:e.buyN,box:B.tkStock.boxOf(it)}); redo(); if(id) B.toast(T('Στη λίστα: ','Listed: ')+e.n+' ×'+e.buyN,8000,{label:T('Αναίρεση','Undo'),fn:function(){ B.tkShop.del(id); redo(); }}); })); }
        row(e,sub,a); }); }
    var fr=R.free, done=pkFree(pl); if(fr.length){ sec(T('Πάντα παίρνω','Always bring'),fr.filter(function(f){ return !done[f.id]; }).length);
      fr.forEach(function(f){ var cb=h('input',{type:'checkbox',class:'tkpgcb','aria-label':f.txt}); cb.checked=!!done[f.id]; cb.addEventListener('change',function(){ pkFreeSet(pl,f.id,cb.checked); paint(); });
        body.append(h('label',{class:'tkarow tkpgrow tkpgfree'+(done[f.id]?' done':'')},cb,h('span',{class:'tkatx'},h('b',{text:f.txt})))); }); }
    if(R.ok.length){ var d=h('details',{class:'tkpgok'},h('summary',{text:plNm(pl)+' ✓ ('+R.ok.length+')'})); R.ok.forEach(function(e){ d.append(h('div',{class:'tkpgokr'},h('span',{text:pkNm(e)}),h('small',{text:e.min?e.here+T(' από ',' of ')+e.min:(e.o&&e.o.at?plAge(e.o.at):'')}))); }); body.append(d); }
    var CN=cntItems(pl); if(CN.length) body.append(h('button',{type:'button',class:'li tkarow tkpgcnt',onclick:function(){ cntSheet(pl,redo); }},h('span',{class:'tkatx'},h('b',{text:pkCnt(pl)+' ›'}),h('small',{text:CN.length+' '+T('αναλώσιμα με «τουλάχιστον» εδώ','consumables with a minimum here')})),B.icon('chev'))); /* c2d-a (ψαράς P1): απώλειες που δεν γράφονται */
    if(nPin||tech.length){ if(!R.bring.length&&!R.check.length&&!R.buy.length&&!fr.some(function(f){ return !done[f.id]; })) body.append(h('p',{class:'sub tkpgall',text:T('Όλα έτοιμα για «','All set for “')+plNm(pl)+T('».','”.')}));
      body.append(h('button',{type:'button',class:'btn full tkpgedit',text:'📌 '+T('Τι μένει εκεί · Πάντα παίρνω','What stays there · Always bring'),onclick:function(){ pinSheet(pl,redo); }})); }
    function ft(){ foot.replaceChildren(); if(!selable.length) return; var n=Object.keys(sel).length;
      foot.append(h('button',{type:'button',class:'btn',text:'☑ '+T('Επιλογή όλων','Select all'),onclick:function(){ selable.forEach(function(e){ sel[e.k+':'+e.ref]=e; }); paint(); }}),
        h('button',{type:'button',class:'btn pri tkpgload',disabled:!n,text:T('Φόρτωσα','Loaded')+' ('+n+')',onclick:function(){ var R2=PK().missing(pl,{tech:tech}), ok2={}; R2.bring.forEach(function(e){ if(e.take==null) ok2[e.k+':'+e.ref]=e; }); var ks=Object.keys(sel).filter(function(k){ return ok2[k]; }), L=PK().load(ks.map(function(k){ return ok2[k]; }),pl); n=ks.length; if(!n){ sel={}; paint(); B.toast(T('Η λίστα άλλαξε. Έλεγξέ την ξανά.','The list changed. Check it again.'),5000); return; } /* ChatGPT P1: ξανά missing() πριν από την εγγραφή (συγχρονισμός με ανοιχτό φύλλο) */ sel={}; locDone(L,T('Φόρτωσα ','Loaded ')+n+' → '+plNm(pl),redo); }})); }
    ft(); body.append(foot); }
  paint(); sh=B.sheet({title:T('Ετοιμασία','Packing'),body:body,onclose:draw});
  try{ window.dispatchEvent(new CustomEvent('alkyon:tkpack',{detail:{pl:pl,tech:tech}})); }catch(e){} return sh; }
/* ===== m-tk-stock-c2c: «Ξεφόρτωσα» (μετά από έξοδο) =====
   Ομάδες ανά προορισμό, μόνο τικ· «📍» ανά γραμμή αλλάζει τον προορισμό· επανέλεγχος στο πάτημα· Αναίρεση compare-and-set 10″. */
function pkBack(pl){ var n=plNm(pl), D={'pl-boat':[['Βάρκα','Boat'],'Πίσω στη Βάρκα','Back to the boat'],'pl-home':[['Σπίτι','Home'],'Πίσω στο Σπίτι','Back home'],'pl-car':[['Αυτοκίνητο','Car'],'Πίσω στο Αυτοκίνητο','Back to the car']}[pl];
  if(D&&D[0].indexOf(n)>=0) return T(D[1],D[2]); return T('Πίσω στο «','Back to “')+n+T('»','”'); }
function unloadSheet(o){ o=o||{}; if(!PK()||!PK().unload||!LC()) return; var sh, body=h('div',{class:'bform tkpg tkun'}), foot=h('div',{class:'tkpgfoot tkunfoot'}), over={}, off={}, all='';
  function key(w){ return w.k+':'+w.ref; }
  function dst(w){ var d=over[key(w)]||all||w.dest; return d===w.pl?w.dest:d; }
  function rowsNow(){ return PK().unload(o.pl?{pl:o.pl}:null); }
  function after(){ if(o.after) o.after(); draw(); }
  function pickDest(w){ var s2, b=h('div',{class:'bform'}); LC().places.list().forEach(function(p){ if(p.id===w.pl) return; var on=dst(w)===p.id; b.append(h('button',{type:'button',class:'btn full tkplbtn'+(on?' on':''),'aria-pressed':String(on),text:(on?'✓ ':'')+p.n,onclick:function(){ over[key(w)]=p.id; s2.close(true); paint(); }})); });
    b.prepend(h('p',{class:'sub',text:T('Πού πάει;','Where does it go?')})); s2=B.sheet({title:'📍 '+w.n,body:b,stack:true}); }
  function paint(){ var L=rowsNow(); body.replaceChildren(); foot.replaceChildren();
    if(!L.length){ body.append(h('p',{class:'sub tkpgall',text:T('Τίποτα για ξεφόρτωμα.','Nothing to unload.')})); return; }
    var dS=h('select',{class:'select tkundst','aria-label':T('Προορισμός για όλα','Destination for all')}); var mix=!all&&Object.keys(over).length>0; dS.append(h('option',{value:'',text:mix?T('Διαφορετικοί','Mixed'):T('Από όπου ήρθε','Where it came from'),selected:!all})); /* ChatGPT P2 */
    LC().places.list().forEach(function(p){ dS.append(h('option',{value:p.id,text:p.n,selected:all===p.id})); });
    dS.addEventListener('change',function(){ all=dS.value; over={}; paint(); });
    body.append(h('label',{class:'tkpgfor'},h('span',{text:T('Προορισμός για όλα','Destination for all')}),dS));
    var G={}, order=[]; L.forEach(function(w){ var d=dst(w); if(!G[d]){ G[d]=[]; order.push(d); } G[d].push(w); });
    order.forEach(function(d){ body.append(h('h3',{class:'listh tkpgh',text:pkBack(d)+' ('+G[d].length+')'}));
      G[d].forEach(function(w){ var id=key(w), cb=h('input',{type:'checkbox',class:'tkpgcb'}); cb.checked=!off[id]; cb.addEventListener('change',function(){ if(cb.checked) delete off[id]; else off[id]=1; ft(); });
        var sub=(w.k==='bag'?T('τσάντα','bag'):w.k==='box'?T('κουτί','box'):w.k==='set'?T('σετ','set'):'')+((w.k==='tk')?'':' · ')+plNm(w.pl)+' · '+T('φορτώθηκε ','loaded ')+plAge(+w.r.ldAt)+(w.gone?' · '+T('το μέρος του σβήστηκε','its place was deleted'):'');
        body.append(h('div',{class:'tkarow tkpgrow tkunrow'},h('label',{class:'tkunlb'},cb,h('span',{class:'tkatx'},h('b',{text:pkNm(w.k==='set'?{k:'tk',n:w.n}:w)}),h('small',{text:sub}))),
          h('button',{type:'button',class:'btn sm tkunpl',text:'📍','aria-label':T('Αλλαγή προορισμού: ','Change destination: ')+w.n+' ('+plNm(dst(w))+')',onclick:function(){ pickDest(w); }}))); }); });
    function ft(){ foot.replaceChildren(); var sel=L.filter(function(w){ return !off[key(w)]; }), n=sel.length;
      foot.append(h('button',{type:'button',class:'btn tkunall',text:n?T('Αποεπιλογή όλων','Deselect all'):'☑ '+T('Επιλογή όλων','Select all'),onclick:function(){ if(n) L.forEach(function(w){ off[key(w)]=1; }); else off={}; paint(); }}),
        h('button',{type:'button',class:'btn tkunkeep',disabled:!n,text:keepTxt(sel)+' ('+n+')',onclick:function(){ go('keep'); }}),
        h('button',{type:'button',class:'btn pri tkpgload tkunload',disabled:!n,text:T('Ξεφόρτωσα','Unload')+' ('+n+')',onclick:function(){ go('unload'); }})); }
    function keepTxt(sel){ var ps={}, k; sel.forEach(function(w){ ps[w.pl]=1; }); k=Object.keys(ps); return k.length===1?T('Μένουν ','Stay ')+pkAt(k[0]).replace(/^./,function(c){ return c.toLowerCase(); }):T('Μένουν εκεί που είναι','Stay where they are'); } /* ψαράς P1 */
    function go(mode){ var sel=L.filter(function(w){ return !off[key(w)]; }); if(!sel.length) return;
      var r=mode==='keep'?PK().keepDo(sel):PK().unloadDo(sel,dst), ok=r.list.filter(Boolean), bad=r.list.length-ok.length;
      if(bad&&!ok.length){ if(B.storeFail) B.storeFail('loc'); paint(); return; }
      var msg=mode==='keep'?Object.keys(r.moved).map(function(k){ return r.moved[k]+' '+T('μένουν ','stay ')+pkAt(k).replace(/^./,function(c){ return c.toLowerCase(); }); }).join(' · '):T('Ξεφορτώθηκαν: ','Unloaded: ')+Object.keys(r.moved).map(function(k){ return r.moved[k]+' → '+plNm(k); }).join(' · ');
      if(r.changed) msg+=' · '+r.changed+' '+(r.changed===1?T('άλλαξε στο μεταξύ','changed meanwhile'):T('άλλαξαν στο μεταξύ','changed meanwhile'));
      if(bad) msg=T('Δεν αποθηκεύτηκαν όλα · ','Not all saved · ')+msg;
      over={}; if(!rowsNow().length) sh.close(true); else paint(); after(); /* agent P3: οι αποεπιλεγμένες μένουν αποεπιλεγμένες */
      if(!ok.length){ B.toast(msg,6000); return; }
      B.toast(msg,10000,{label:T('Αναίρεση','Undo'),fn:function(){ var n2=LC().undo(ok); after(); if(top0()) paint(); if(n2) B.toast(n2+T(' δεν αναιρέθηκαν (άλλαξαν αλλού).',' were not undone (changed elsewhere).'),6000); }}); }
    ft(); body.append(foot); }
  function top0(){ return body.isConnected; }
  paint(); sh=B.sheet({title:T('Ξεφόρτωμα','Unloading'),stack:true,body:body,onclose:function(){ after(); }}); return sh; }
if(B.tkPack) B.tkPack.openUnload=function(o){ return unloadSheet(o); };
function partsSheet(set,after){ if(!set) return; var sh, b=h('div',{class:'bform'}), M=LC().map();
  (set.members||[]).forEach(function(id){ var y=M.tk[id]; if(y&&LC().BIG[y.type]) b.append(locBtn(y.name||y.type,'tk',id,function(){ sh.close(true); if(after) after(); })); });
  sh=B.sheet({title:set.name||T('Σετ','Set'),body:b,stack:true}); }
/* c2d-a (ψαράς P1): «Μέτρησα τη Βάρκα» — αγκίστρια / αξεσουάρ με «τουλάχιστον» για το μέρος· μία μέτρηση ανά πεδίο που άλλαξε.
   Ό,τι άλλαξε από άλλο κινητό όσο ήταν ανοιχτό το φύλλο δεν γράφεται και ζητά ξανά έλεγχο (ChatGPT P2). */
function cntItems(pl){ if(!PK()||!B.tkStock) return []; var M=byId(); return PK().wants(pl).filter(function(w){ var x=w.k==='tk'?M[w.ref]:null; return x&&!x.archived&&isPlI(x)&&x.qty!=null; }).map(function(w){ return M[w.ref]; }); }
function cntSheet(pl,after){ var SK=B.tkStock, sh, b=h('div',{class:'bform tkcnt'},h('p',{class:'sub',text:T('Όσα έχουν «τουλάχιστον» εδώ. Γράψε πόσα βρήκες.','Items with a minimum here. Enter how many you found.')})), K=SK.plKey(pl), rows=[];
  cntItems(pl).forEach(function(x){ var v0=Math.max(0,SK.state(x).box[K]||0), n=h('input',{type:'number',inputmode:'numeric',min:'0',step:'1',value:String(v0),class:'tkcntin','aria-label':(x.name||'')+' · '+plNm(pl)}), msg=h('small',{class:'err',role:'alert'});
    rows.push({x:x,v0:SK.state(x).box[K]||0,n:n,msg:msg}); function st(d){ n.value=String(Math.max(0,(parseInt(n.value,10)||0)+d)); }
    b.append(h('div',{class:'tkarow tkpgrow tkcntrow'},h('span',{class:'tkatx'},h('b',{text:x.name||'—'}),msg),h('span',{class:'tkmvn'},h('button',{type:'button',class:'btn sm',text:'−','aria-label':T('Λιγότερα · ','Fewer · ')+(x.name||''),onclick:function(){ st(-1); }}),n,h('button',{type:'button',class:'btn sm',text:'+','aria-label':T('Περισσότερα · ','More · ')+(x.name||''),onclick:function(){ st(1); }})))); }); /* σχεδίαση P3: − / + για βρεγμένα χέρια */
  b.append(h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:function(){ var ids=[], skip=0;
    rows.forEach(function(r){ var v=parseInt(r.n.value,10); r.msg.textContent=''; if(!(v>=0)||v===Math.max(0,r.v0)) return; var cur=byId()[r.x.id]; if(!cur) return; var now=SK.state(cur).box[K]||0;
      if(now!==r.v0){ skip++; r.v0=now; r.n.value=String(Math.max(0,now)); r.msg.textContent=T('Άλλαξε από άλλο κινητό: τώρα ','Changed on another phone: now ')+Math.max(0,now)+T('. Έλεγξε ξανά.','. Check again.'); return; }
      var id=SK.count(cur,K,v); if(id) ids.push([id,cur.name||'',v]); });
    if(after) after(); draw(); if(!skip) sh.close(true);
    if(ids.length) B.toast(plNm(pl)+' · '+(ids.length===1?ids[0][1]+' → '+ids[0][2]:ids.length+T(' κομμάτια μετρήθηκαν',' items counted')),8000,{label:T('Αναίρεση','Undo'),fn:function(){ ids.slice().reverse().forEach(function(x){ SK.undo(x[0]); }); if(after) after(); draw(); }}); }})); /* σχεδίαση P2 */
  sh=B.sheet({title:pkCnt(pl),body:b,stack:true}); }
/* 📌 ανά μέρος: τσάντες, κουτιά, μεγάλα κομμάτια, τεχνητά με «τουλάχιστον» + «Πάντα παίρνω» */
var PKFREE0=[['Πάγος','Ice'],['Δόλωμα','Bait'],['Νερό','Water'],['Γάντζος','Gaff'],['Φακός','Torch'],['VHF','VHF'],['Καύσιμο','Fuel']];
function pinSheet(pl,after){ var sh, b=h('div',{class:'bform tkpgpin'});
  function paint(){ b.replaceChildren(); var W={}; PK().wants(pl).forEach(function(w){ W[w.k+':'+w.ref]=w; });
    function tg(k,ref,nm,sub,minOk){ var w=W[k+':'+ref], on=!!w, r=h(minOk&&on?'div':'label',{class:'tkarow tkpgrow'}), lb=minOk&&on?h('label',{class:'tkpglb'}):r, cb=h('input',{type:'checkbox',class:'tkpgcb','aria-label':'📌 '+nm}); cb.checked=on;
      cb.addEventListener('change',function(){ var d0=0; if(minOk&&cb.checked){ var hx=PK().hereOf(byId()[ref],pl); d0=hx>0?Math.min(10,hx):1; } /* c2d-a (ψαράς P1): όσα είναι εκεί, ως 10· 1 αν δεν υπάρχει κανένα */ if(!PK().want(pl,k,ref,cb.checked,d0)&&B.storeFail) B.storeFail('want'); paint(); });
      lb.append(cb,h('span',{class:'tkatx'},h('b',{text:nm}),sub?h('small',{text:sub}):null)); if(lb!==r) r.append(lb); /* agent P2: τα − / + έξω από το label (όχι ξε-📌 κατά λάθος) */
      if(on&&minOk){ var mi=h('input',{type:'number',inputmode:'numeric',min:'1',max:'999',class:'tkpgmin',value:w.min?String(w.min):'1','aria-label':T('τουλάχιστον · ','at least · ')+nm});
        var svm=function(v){ v=Math.max(1,Math.min(999,v|0)); mi.value=String(v); PK().want(pl,k,ref,true,v); };
        mi.addEventListener('change',function(){ svm(parseInt(mi.value,10)||1); });
        r.append(h('span',{class:'tkpgminl'},h('small',{text:T('τουλάχιστον','at least')}),h('button',{type:'button',class:'btn sm tkpgmm',text:'−','aria-label':T('Λιγότερα · ','Fewer · ')+nm,onclick:function(){ svm((parseInt(mi.value,10)||1)-1); }}),mi,h('button',{type:'button',class:'btn sm tkpgmp',text:'+','aria-label':T('Περισσότερα · ','More · ')+nm,onclick:function(){ svm((parseInt(mi.value,10)||0)+1); }}))); } /* c2d-a (σχεδίαση P2): − / + */
      b.append(r); }
    var bags=B.lureBags.list(), bxs=boxKeys(), big=items().filter(function(x){ return !x.archived&&(LC().BIG[x.type]||x.type==='set'); }), lur=items().filter(function(x){ return !x.archived&&x.type==='lure'&&x.qty!=null; }), hk=items().filter(function(x){ return !x.archived&&x.type==='hook'&&x.qty!=null; }), ac=items().filter(function(x){ return !x.archived&&x.type==='acc'&&x.qty!=null; });
    if(bags.length){ b.append(h('h3',{class:'listh',text:T('Τσάντες','Bags')})); bags.forEach(function(g){ tg('bag',g.id,g.n||'—',g.boxes.length+T(' κουτιά',' boxes')); }); }
    if(bxs.length){ b.append(h('h3',{class:'listh',text:T('Κουτιά','Boxes')})); bxs.forEach(function(k){ tg('box',k,boxNm(k)); }); }
    if(big.length){ b.append(h('h3',{class:'listh',text:T('Σετ και εργαλεία','Sets and gear')})); big.forEach(function(x){ tg('tk',x.id,x.name||tyN(x.type,1),tyN(x.type,1)); }); }
    if(lur.length||hk.length||ac.length){ b.append(h('h3',{class:'listh',text:T('Αναλώσιμα · πόσα τουλάχιστον','Consumables · minimum')})); /* c2d-a: και αγκίστρια / αξεσουάρ */
      [[lur,T('Τεχνητά','Lures')],[hk,T('Αγκίστρια','Hooks')],[ac,T('Αξεσουάρ','Accessories')]].forEach(function(G){ if(!G[0].length) return; b.append(h('div',{class:'tkpgsub',text:G[1]})); G[0].forEach(function(x){ var hx=PK().hereOf(x,pl); tg('tk',x.id,x.name||'—','×'+x.qty+(isPlI(x)?' · '+plNm(pl)+' '+hx:''),true); }); }); }
    b.append(h('h3',{class:'listh',text:T('Πάντα παίρνω','Always bring')}));
    var fr=PK().wants(pl).filter(function(w){ return w.k==='free'; }); fr.forEach(function(w){ b.append(h('div',{class:'tkarow tkpgrow'},h('span',{class:'tkatx'},h('b',{text:w.txt})),h('button',{type:'button',class:'iconbtn','aria-label':T('Αφαίρεση: ','Remove: ')+w.txt,text:'×',onclick:function(){ PK().free.del(w.id); paint(); }}))); });
    var have={}; fr.forEach(function(w){ have[w.txt.toLowerCase()]=1; }); var sg=h('div',{class:'chips tkpgsg'});
    PKFREE0.forEach(function(p){ var t=T(p[0],p[1]); if(!have[t.toLowerCase()]) sg.append(h('button',{type:'button',class:'chip',text:'＋ '+t,onclick:function(){ PK().free.add(pl,t); paint(); }})); });
    var inp=h('input',{type:'text',maxlength:'40',placeholder:T('Άλλο…','Other…'),'aria-label':T('Άλλο','Other')});
    b.append(sg,h('div',{class:'tkpgadd'},inp,h('button',{type:'button',class:'btn sm',text:T('Προσθήκη','Add'),onclick:function(){ if(PK().free.add(pl,inp.value)){ inp.value=''; paint(); } }}))); }
  paint(); sh=B.sheet({title:'📌 '+plNm(pl)+' · '+T('μένει εκεί','stays there'),body:b,stack:true,onclose:after}); }
if(B.tkPack) B.tkPack.open=function(o){ return packSheet(o); };
/* c2d-a: σβήσιμο μέρους με αναλώσιμα → «Πού πάνε;» (άλλο μέρος ή Χωρίς μέρος), μετά το σβήσιμο */
function plDelMove(p,HD,done){ var SK=B.tkStock, LP=LC(), sh, b=h('div',{class:'bform'}), n=HD.reduce(function(a,x){ return a+x.n; },0);
  function go(dest){ var ids=[], bad=false; HD=SK.plHolders(p.id); /* agent P2: τωρινά υπόλοιπα */ HD.forEach(function(x){ if(bad) return; var id=SK.move(byId()[x.it.id]||x.it,SK.plKey(p.id),dest,x.n); if(id) ids.push(id); else bad=true; });
    if(bad||!LP.places.del(p.id)){ ids.reverse().forEach(function(id){ SK.undo(id); }); if(B.storeFail) B.storeFail('adj'); draw(); return; } /* σχεδίαση P2: όλα ή τίποτα */ sh.close(true); draw(); done(); B.toast(T('Διαγράφηκε «','Deleted “')+p.n+T('»','”'),5000); }
  b.append(h('p',{class:'sub',text:T('Στο «','At “')+p.n+T('» υπάρχουν ','” there are ')+HD.length+(HD.length===1?T(' είδος, ',' item, '):T(' είδη, ',' items, '))+n+T(' τεμάχια. Πού πάνε;',' pieces. Where do they go?')}));
  LP.places.list().forEach(function(q){ if(q.id!==p.id) b.append(h('button',{type:'button',class:'btn full tkplbtn',text:q.n,onclick:function(){ go(SK.plKey(q.id)); }})); });
  b.append(h('button',{type:'button',class:'btn full',text:T('Χωρίς μέρος','No place'),onclick:function(){ go('-'); }}));
  sh=B.sheet({title:T('Διαγραφή «','Delete “')+p.n+T('»','”'),body:b,stack:true}); }
/* ⋯ «Πού είναι»: σημεία, μετονομασία, «Θέλουν έλεγχο» */
function placesSheet(after){ var LP=LC(), sh, body=h('div',{class:'bform tkpls'});
  function paint(){ var M=LP.map(), te=tripEnd(), ents=[]; body.replaceChildren();
    B.lureBags.list().forEach(function(g){ ents.push({k:'bag',ref:g.id,n:g.n,o:LP.of('bag',g.id,M)}); });
    boxKeys().forEach(function(k){ ents.push({k:'box',ref:k,n:boxNm(k),o:LP.of('box',k,M)}); });
    items().forEach(function(x){ if(LP.BIG[x.type]&&!x.archived) ents.push({k:'tk',ref:x.id,n:x.name||tyN(x.type,true),o:LP.of('tk',x.id,M)}); });
    if(!M.any) body.append(firstAsk(function(){ sh.close(true); },after));
    var pl=h('div',{class:'list'}); LP.places.list().forEach(function(p){ var n=ents.filter(function(e){ return e.o.pl===p.id; }).length;
      pl.append(h('div',{class:'tkplli'},h('button',{type:'button',class:'li',onclick:function(){ plF=p.id; tab='all'; boxSel=null; bagSel=null; sh.close(true); if(after) after(); }},h('span',{class:'tx'},h('b',{text:'📍 '+p.n}),h('small',{text:nIt(n)})),B.icon('chev')),
        h('button',{type:'button',class:'iconbtn tkplren','aria-label':T('Μετονομασία: ','Rename: ')+p.n,text:'✎',onclick:function(){ ren(p); }}))); });
    body.append(h('h3',{class:'listh',text:T('Μέρη','Places')}),pl);
    if(LP.places.list().filter(function(p){ return !p.def; }).length<LP.places.max) body.append(h('button',{type:'button',class:'btn full',text:'＋ '+T('Νέο μέρος','New place'),onclick:function(){ newPlace(function(){ paint(); }); }}));
    if(!M.any) return;
    var chk=ents.filter(function(e){ return !(e.k==='box'&&e.o.why==='bag')&&(!e.o.pl||plOld(e.o,te)); }); /* ChatGPT P1: κουτί μέσα σε τσάντα το καλύπτει η γραμμή της τσάντας */
    if(chk.length){ body.append(h('h3',{class:'listh',text:T('Θέλουν έλεγχο','Need a check')+' ('+chk.length+')'})); var cl=h('div',{class:'list'});
      chk.forEach(function(e){ var why=e.o.why==='two'?T('σε δύο τσάντες','in two bags'):!e.o.pl?T('δεν ξέρω πού','unknown'):locTxt(e.o,te,true).replace(/^📍 /,'');
        var r=h('div',{class:'tkplli'},h('button',{type:'button',class:'li',onclick:function(){ locPick(e.n,e.k,e.ref,function(){ paint(); if(after) after(); }); }},h('span',{class:'tx'},h('b',{text:e.n}),h('small',{text:why})),B.icon('chev')));
        if(e.o.pl) r.append(h('button',{type:'button',class:'btn sm tkplok',text:T('Είναι εδώ ✓','Still here ✓'),'aria-label':T('Είναι ακόμη: ','Still at: ')+plNm(e.o.pl)+' · '+e.n,onclick:function(){ locDone(LP.set(e.k,e.ref,e.o.pl),'📍 '+e.n+' ✓',function(){ paint(); if(after) after(); }); }}));
        cl.append(r); }); body.append(cl); } }
  function ren(p){ var sh2, inp=h('input',{type:'text',maxlength:'40',value:p.n,'aria-label':T('Όνομα μέρους','Place name')});
    sh2=B.sheet({title:p.n,stack:true,body:h('div',{class:'bform'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),inp),
      h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:function(){ if(!inp.value.trim()) return; if(!LP.places.rename(p.id,inp.value)){ if(B.storeFail) B.storeFail('loc'); return; } sh2.close(true); paint(); if(after) after(); }}),
      p.def?null:h('button',{type:'button',class:'btn full del',text:T('Διαγραφή μέρους','Delete place'),onclick:function(){ var HD=B.tkStock&&B.tkStock.plHolders?B.tkStock.plHolders(p.id):[]; if(HD.length){ plDelMove(p,HD,function(){ if(plF===p.id) plF=null; sh2.close(true); paint(); if(after) after(); }); return; } /* c2d-a (agent P1): αναλώσιμα εκεί → πρώτα πού πάνε */
          B.ask(T('Να διαγραφεί «'+p.n+'»; Ό,τι ήταν εκεί θα θέλει νέα θέση.','Delete “'+p.n+'”? Whatever was there will need a new place.'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(!y) return; if(!LP.places.del(p.id)){ if(B.storeFail) B.storeFail('loc'); return; } if(plF===p.id) plF=null; sh2.close(true); paint(); if(after) after(); }); }}))}); }
  paint(); sh=B.sheet({title:'📍 '+T('Πού είναι','Where is it'),body:body}); }
/* φίλτρο «📍 Παντού ▾» (μόνο όταν υπάρχει έστω μία θέση) */
function plChip(after){ var lab=plF==null?T('Παντού','Everywhere'):plF==='-'?T('Χωρίς θέση','No place'):plNm(plF);
  return h('button',{type:'button',class:'tksort tkplf'+(plF!=null?' on':''),'aria-label':T('Σημείο: ','Place: ')+lab,onclick:function(){ var sh, b=h('div',{class:'list'});
    [[null,T('Παντού','Everywhere')]].concat(LC().places.list().map(function(p){ return [p.id,p.n]; })).concat([['-',T('Χωρίς θέση','No place')]]).forEach(function(o){
      b.append(h('button',{type:'button',class:'li','aria-pressed':String(plF===o[0]),onclick:function(){ plF=o[0]; sh.close(true); after(); }},h('span',{class:'tx'},h('b',{text:(plF===o[0]?'✓ ':'')+o[1]})))); });
    sh=B.sheet({title:'📍 '+T('Σημείο','Place'),body:b}); }},h('span',{text:'📍 '+lab+' ▾'})); }
function draw(){ shC=null; drawnSeq=liveSeq;
  if(!root) return; setTimeout(ncBack,0); /* nc263 */
  var page=h('div',{class:'page'+(liveBusy?' quiet':'')}), all=items().filter(function(x){ return !isPG(x.type); }) /* m-tk-gear: τα εργαλεία μόνο στην καρτέλα «Εργαλεία» */, m=byId(), rc=remCount();
  page.append(h('div',{class:'top'},h('div',{style:{display:'flex',alignItems:'center',gap:'12px'}},h('a',{class:'iconbtn',href:'#profile','aria-label':T('Πίσω στο Προφίλ','Back to Profile'),html:B.iconSvg('back')}),h('h1',{class:'lt',text:T('Εξοπλισμός','Tackle')})),
    h('button',{class:'iconbtn tkplus',type:'button','aria-label':T('Νέο κομμάτι','New item'),html:B.iconSvg('plus'),onclick:function(){ newForm(); }}))); /* m-tk-sheets T6: διπλό πάτημα = μία φόρμα */ /* m-tk-main 1: ＋ με πορτοκαλί περίγραμμα */
  /* v31z525: 4 ίσα εργαλεία με εικονίδιο */
  var TIC={pack:'<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9.5 14l2 2 3.5-4"/>',pin:'<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',view:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><path d="M4 15h16M4 19h16"/>',adv:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',rem:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',shop:'<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'};
  function tool(ic,lab,fn,badge){ return h('button',{type:'button',class:'tkt2',onclick:fn},h('span',{class:'tki2',html:'<svg viewBox="0 0 24 24" aria-hidden="true">'+TIC[ic]+'</svg>'},badge?h('i',{class:'tkbdg',text:String(badge)}):null),h('b',{text:lab})); }
  /* v31z530: τα εργαλεία ως εικονίδια στην κεφαλίδα (μία σειρά λιγότερη)· Μαγαζιά και Ρυθμίσεις στο «⋯» */
  function moreMenu(){ var sh, b=h('div',{class:'list'});
    function it(ic,lab,sub,fn){ b.append(h('button',{class:'li',type:'button',onclick:function(){ sh.close(true); fn(); }},h('span',{class:'ic',html:'<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round">'+TIC[ic]+'</svg>'}),h('span',{class:'tx'},h('b',{text:lab}),h('small',{text:sub})),B.icon('chev'))); }
    it('adv',T('Τι να βάλω;','What to use?'),T('Ποιο σετ για ποιο ψάρι','Which set for which fish'),advisor);
    if(LC()) it('pin',T('Πού είναι','Where is it'),LC().any()?T('Βάρκα, σπίτι, αυτοκίνητο · τι θέλει έλεγχο','Boat, home, car · what needs a check'):T('Βάλε πού είναι οι τσάντες, τα κουτιά, τα καλάμια','Set where your bags, boxes and rods are'),function(){ placesSheet(draw); }); /* m-tk-stock-c2a */
    if(B.tkPack&&LC()) it('pack',T('Ετοιμασία','Packing'),T('Τι να πάρεις για τη Βάρκα','What to take for the boat'),function(){ packSheet(); }); /* m-tk-stock-c2b */
    it('rem',T('Υπενθυμίσεις','Reminders'),rc?rc+T(' εκκρεμούν',' due'):T('Αλλαγή νήματος, service, αγορές','Line change, service, shopping'),listSheet);
    it('view',view==='grid'?T('Προβολή: γραμμές','View: rows'):T('Προβολή: κάρτες','View: cards'),view==='grid'?T('Συμπαγής λίστα, 64 px ανά κομμάτι','Compact list, 64 px per item'):T('Κάρτες σε 2 στήλες','Cards in 2 columns'),function(){ view=view==='grid'?'list':'grid'; ls.set('alkyon-v4-tkview2',view); draw(); }); /* m-tk-main Α: η προβολή στο ⋯ */
    if(B.nearShops) it('shop',T('Κοντινά μαγαζιά','Nearby shops'),T('Google Maps γύρω σου','Google Maps around you'),B.nearShops);
    it('set',T('Ρυθμίσεις εξοπλισμού','Tackle settings'),T('Εισαγωγή, εξαγωγή, βιβλιοθήκη','Import, export, library'),moreSheet);
    sh=B.sheet({title:T('Εξοπλισμός','Tackle'),body:b}); }
  /* m-tk-main 1: κεφαλίδα σε μία σειρά ‹ Εξοπλισμός · ⋯ · ＋ — τα 💡 και 🔔 πάνε στο ⋯ (Τι να βάλω; · Υπενθυμίσεις · Κοντινά μαγαζιά · Ρυθμίσεις) */
  var hd=page.querySelector('.top'); if(hd){ var pl=hd.lastChild; hd.classList.add('tktop2'); hd.insertBefore(h('div',{class:'tkhbs'},h('button',{type:'button',class:'iconbtn tkhb tkmore','aria-label':T('Περισσότερα','More'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',onclick:moreMenu}),pl),null); }
  /* m-tk-listb A+B: σελίδα κουτιού = ίδια κεφαλίδα, με το όνομά του και ‹ ένα επίπεδο πάνω */
  if(bagSel&&!B.lureBags.tree().bags.some(function(g){ return g.id===bagSel; })) bagSel=null; /* σβήστηκε σε άλλο κινητό */
  var subP=tab==='boxes'&&!!(boxSel||bagSel); if(subP&&hd){ hd.querySelector('h1').textContent=boxSel?(boxSel==='~'?T('Χωρίς κουτί','No box'):bxName(boxSel)):bagName(bagSel); hd.querySelector('a.iconbtn').replaceWith(h('button',{type:'button',class:'iconbtn tkback','aria-label':T('Πίσω στα κουτιά','Back to boxes'),html:B.iconSvg('back'),onclick:goUp}));
    hd.querySelector('.tkplus').remove(); var mb=hd.querySelector('.tkmore'), canM=bagSel&&!boxSel||boxSel&&boxSel.indexOf('c:')===0; if(canM) mb.replaceWith(h('button',{type:'button',class:'iconbtn tkhb tkmore','aria-label':T('Επιλογές κουτιού','Box options'),html:mb.innerHTML,onclick:function(){ if(boxSel) boxOpts(boxSel); else bagOpts(bagSel); }})); hd.classList.add('bxhd'); } /* έτοιμο κουτί (Jigging…): το ⋯ μένει το γενικό */
  var used={}; all.forEach(function(x){ used[x.type]=1; });
  var TYO=TY.filter(function(t){ return t[0]==='set'; }).concat(TY.filter(function(t){ return t[0]!=='set'; }));
  if(fType!=='all'&&!used[fType]) fType='all';
  var qi=h('input',{type:'search',value:q,placeholder:T('Αναζήτηση','Search'),'aria-label':T('Αναζήτηση εξοπλισμού','Search tackle')}), box=h('div');
  qi.addEventListener('input',function(){ q=qi.value; fill(); });
  var fbar=h('div',{class:'tkfb'}); /* m-tk-listb: φίλτρα, μετρητής και ταξινόμηση · ζωγραφίζεται στο fill() */
  /* v31z530: προβολή πλέγμα (κάρτες) ή λίστα, θυμάται την επιλογή */
  var view=ls.get('alkyon-v4-tkview2','list')==='grid'?'grid':'list', /* m-tk-main Α (Dinos 23:06): συμπαγείς γραμμές για όλους· οι κάρτες ως επιλογή στο ⋯ (νέο κλειδί, γιατί το παλιό έγραφε «πλέγμα» και σε όσους δεν το διάλεξαν) */ VG='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>', VL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>';
  var SO=[['fish',T('Ψάρια','Fish')],['recent',T('Πρόσφατα','Recent')],['name',T('Όνομα','Name')]], sort=ls.get('alkyon-v4-tksort','fish'); if(!SO.some(function(o){ return o[0]===sort; })) sort='fish';
  var LANY=!!(LC()&&LC().any()); if(!LANY) plF=null; if(plF&&plF!=='-'&&!LC().places.list().some(function(p){ return p.id===plF; })) plF=null; /* agent P1: μέρος που σβήστηκε σε άλλο κινητό */
  /* m-tk-main 2–4: αναζήτηση σε όλο το πλάτος → «Χρειάζονται προσοχή» (μόνο όταν υπάρχει κάτι) → 4 καρτέλες */
  var hasGear=gearAll().length>0||items().some(function(x){ return isPG(x.type); })||(B.prof&&B.prof()==='boat'&&!!B.gearPanel); /* m-tk-polish Α (v11 #4): η καρτέλα από την αρχή για βάρκα */ if(tab==='gear'&&!hasGear) tab='all';
  var TABS=[['all',T('Όλα','All')],['boxes',T('Κουτιά','Boxes')]].concat(hasGear?[['gear',T('Εργαλεία','Gear')]]:[]).concat([['shop',T('Αγορές','Shopping')]]);
  var tabs=h('div',{class:'seg tktabs',role:'tablist','aria-label':T('Εξοπλισμός','Tackle')},TABS.map(function(t){ var on=tab===t[0]; return h('button',{type:'button',role:'tab','aria-selected':String(on),class:on?'on':null,text:t[1],onclick:function(){ if(tab===t[0]) return; tab=t[0]; boxSel=null; bagSel=null; lPick=null; draw(); }}); }));
  var tabsOn=!!(all.length||hasGear||shop().length); if(!tabsOn) tab='all'; /* agent P2: χωρίς καρτέλες, πίσω στα «Όλα» */
  var ac=tabsOn&&tab!=='gear'?attnCard(tab==='all'):null; /* ChatGPT P2: στα Εργαλεία η κάρτα θα επαναλάμβανε τη λίστα */
  if(all.length) page.append(h('div',{class:'tksrow'},h('div',{class:'search'},B.icon('search'),qi)));
  if(ac) page.append(ac);
  if(tabsOn){ page.append(tabs); if(tab==='all'&&all.length) page.append(fbar); }
  if(subP) page.querySelectorAll('.tksrow,.tkattn,.tktabs').forEach(function(e){ e.hidden=true; });
  page.append(box);
  /* ===== m-tk-listb (Dinos 29/12 21:32 «Ναι, υλοποιήστε τη Β+») · η καρτέλα «Όλα»: φίλτρα που φαίνονται, και αριθμοί με μονάδα =====
     Καταχώριση = μία εγγραφή (δύο χρώματα = δύο, κι ας δείχνονται σε μία γραμμή)· τεμάχια και μέτρα δεν προστίθενται ποτέ· το Αρχείο μετρά χωριστά.
     Τεχνική και Αρχείο ισχύουν μόνο με «Τεχνητά» (αλλιώς θα έκρυβαν γραμμές χωρίς να φαίνονται). */
  var KNOWN={mine:1,rig:1}; TY.forEach(function(t){ KNOWN[t[0]]=1; });
  function entN(n){ return n+' '+(n===1?T('καταχώριση','entry'):T('καταχωρίσεις','entries')); }
  function pcsN(n){ return n+' '+(n===1?T('τεμάχιο','piece'):T('τεμάχια','pieces')); }
  function fNow(){ var lu=fType==='lure'; return {c:fType==='all'?'':fType,k:lu?lTech:'',a:lu&&lArch,p:LANY?plF:null,q:q.trim()?q:''}; }
  function hit(x,f,M){ if(!KNOWN[x.type||'other']) return false; if(f.c&&(x.type||'other')!==f.c) return false;
    if(x.type==='lure'){ if(f.a?!x.archived:!!x.archived) return false; if(f.k&&B.lureTech.of(x).indexOf(f.k)<0) return false; }
    if(f.q&&!qHit(x,f.q)) return false; return f.p==null||!M||plMatchIt(x,M,f.p); }
  function qHit(x,v){ return ([x.name,x.brand,x.spec,x.notes,x.color,x.box].join(' ')+' '+tkHay(x)).toLowerCase().indexOf(v.toLowerCase())>=0; }
  function isM(x){ return x.type==='line'||x.type==='leader'; }
  /* πόσα δείχνει η γραμμή: όλα, ή μόνο όσα είναι στο μέρος του φίλτρου */
  function qHere(x,M,inBox){ if(M&&plF!=null&&!inBox){ var pm=plPer(x,M); if(pm) return pm[plF==='-'?'-':plF]||0; } return +x.qty||0; }
  function stockTx(L,M){ var pc=0, mt=0, hp=0, hm=0, un=0, wr=0; L.forEach(function(x){ if(x.type==='set'||x.type==='mine'||x.type==='rig') return; if(x.qty==null){ if(countable(x)||isM(x)) un++; return; } if(skWarn[x.id]) wr=1; if(isM(x)){ hm=1; mt+=Lm(x.qty); } else { hp=1; pc+=qHere(x,M); } });
    return [hp?pcsN(pc)+(wr?' ?':''):'',hm?mt+' '+Lu():'',un?un+T(' χωρίς ποσότητα',' without quantity'):''].filter(Boolean).join(' · '); }
  function shL(t){ return String(t).replace(/ \([^)]*\)$/,''); } /* «Πετονιές (leader)» → «Πετονιές» στο κουμπί· ολόκληρο στο aria-label */
  function setCat(c){ if(fType==='lure'&&c!=='lure'){ lTech=''; lArch=false; } fType=c; }
  function clearAll(){ setCat('all'); lTech=''; lArch=false; plF=null; q=''; qi.value=''; }
  /* αλλαγή φίλτρου: ίδια θέση στη σελίδα, η εστίαση μένει στο ίδιο κουμπί ή στο πρώτο φίλτρο */
  function refilter(fk){ var y=window.scrollY; lPick=null; fill(); var b=fbar.querySelector('[data-fk="'+fk+'"]')||fbar.querySelector('button'); try{ if(b) b.focus({preventScroll:true}); window.scrollTo(0,y); }catch(e){} }
  function placeSheet(){ var sh, b=h('div',{class:'list'}); LC().places.list().map(function(p){ return [p.id,p.n]; }).concat([['-',T('Χωρίς θέση','No place')]]).forEach(function(o){
      b.append(h('button',{type:'button',class:'li',onclick:function(){ plF=o[0]; sh.close(true); refilter('p'); }},h('span',{class:'tx'},h('b',{text:o[1]})))); }); sh=B.sheet({title:'📍 '+T('Σημείο','Place'),body:b}); }
  function sortSheet(){ var sh, b=h('div',{class:'list'}); SO.forEach(function(o){ b.append(h('button',{type:'button',class:'li','aria-pressed':String(sort===o[0]),onclick:function(){ sort=o[0]; ls.set('alkyon-v4-tksort',sort); sh.close(true); refilter('sort'); }},h('span',{class:'tx'},h('b',{text:(sort===o[0]?'✓ ':'')+o[1]})))); }); sh=B.sheet({title:T('Ταξινόμηση','Sort'),body:b}); }
  function paintBar(M,L){ var f=fNow(), w=h('div',{class:'tkfw',role:'group','aria-label':T('Φίλτρα εξοπλισμού','Tackle filters')}), n=(f.c?1:0)+(f.k?1:0)+(f.a?1:0)+(f.p!=null?1:0)+(f.q?1:0);
    function cnt(o){ var g=Object.assign({},f,o); return all.filter(function(x){ return hit(x,g,M); }).length; }
    function chip(fk,cls,lab,num,on,fn){ w.append(h('button',{type:'button',class:'tkf '+cls+(on?' on':''),'data-fk':fk,'aria-pressed':String(!!on),'aria-label':on?lab+T(', ενεργό φίλτρο. Πάτα για να βγει',', active filter. Tap to remove'):lab+(num!=null?', '+entN(num):''),onclick:fn},on?h('u',{'aria-hidden':'true',text:'✓'}):null,h('small',{text:shL(lab)}),on?h('i',{class:'x','aria-hidden':'true',text:'✕'}):num!=null?h('i',{text:String(num)}):null)); }
    if(!f.c) TYO.filter(function(t){ return used[t[0]]; }).forEach(function(t){ chip('c-'+t[0],'tkcat ty-'+t[0],t[1],cnt({c:t[0]}),false,function(){ setCat(t[0]); refilter('c-'+t[0]); }); });
    else { var t0=TY.filter(function(t){ return t[0]===f.c; })[0]; chip('c-'+f.c,'tkcat ty-'+f.c,t0?t0[1]:f.c,null,true,function(){ setCat('all'); refilter('c-'+f.c); }); }
    if(f.c==='lure') B.lureTech.LIST.forEach(function(t){ if(f.k?f.k!==t[0]:!all.some(function(x){ return x.type==='lure'&&!!x.archived===!!f.a&&B.lureTech.of(x).indexOf(t[0])>=0; })) return; chip('k-'+t[0],'tktech',t[1],f.k?null:cnt({k:t[0]}),!!f.k,function(){ lTech=f.k?'':t[0]; refilter('k-'+t[0]); }); });
    if(LANY){ if(f.p!=null) chip('p','tkplc','📍 '+(plF==='-'?T('Χωρίς θέση','No place'):plNm(plF)),null,true,function(){ plF=null; refilter('p'); });
      else w.append(h('button',{type:'button',class:'tkf tkplc','data-fk':'p','aria-haspopup':'dialog','aria-label':T('Σημείο: Παντού','Place: Everywhere'),onclick:placeSheet},h('small',{text:'📍 '+T('Παντού','Everywhere')+' ▾'}))); }
    if(f.c==='lure'){ var ar=all.filter(function(x){ return x.type==='lure'&&x.archived; }).length; if(ar||f.a) chip('a','larchc',T('Αρχείο','Archive'),ar,f.a,function(){ lArch=!lArch; refilter('a'); }); }
    if(n>1) w.append(h('button',{type:'button',class:'tkclr','data-fk':'clr',text:T('Καθάρισε','Clear')+' ('+n+')','aria-label':T('Καθάρισε όλα τα φίλτρα: ','Clear all filters: ')+n,onclick:function(){ clearAll(); refilter('clr'); }}));
    var tot=all.filter(function(x){ return hit(x,f.a?{c:'lure',a:true}:{},null); }).length, st=stockTx(L,M), so=SO.filter(function(o){ return o[0]===sort; })[0][1];
    fbar.replaceChildren(w,h('div',{class:'tksum'},h('div',{class:'tkcnt',role:'status'},h('b',{text:f.a?L.length+T(' από ',' of ')+tot+T(' στο αρχείο',' archived'):n?L.length+T(' από ',' of ')+entN(tot):entN(tot)}),st?h('span',{text:st}):null),
      h('button',{type:'button',class:'tksortb','data-fk':'sort','aria-haspopup':'dialog','aria-label':T('Ταξινόμηση: ','Sort: ')+so,onclick:sortSheet},h('span',{text:T('Ταξινόμηση:','Sort:')}),h('b',{text:so}),h('i',{'aria-hidden':'true',text:'▾'}))));
    return {n:n,cnt:cnt,f:f}; }
  /* κανένα αποτέλεσμα: ποιο φίλτρο να βγει, και πόσες καταχωρίσεις θα φανούν */
  function emptyCard(P){ var f=P.f, o=[], c=h('div',{class:'card tkempty'},h('h3',{text:T('Καμία καταχώριση με αυτά τα φίλτρα','No entries match these filters')}),h('p',{class:'sub',text:T('Βγάλε ένα φίλτρο για να δεις τον εξοπλισμό σου.','Remove a filter to see your tackle.')}));
    function rm(nm){ return T('Βγάλε «','Remove “')+nm+T('»','”'); }
    if(f.q) o.push([T('Σβήσε την αναζήτηση','Clear the search'),P.cnt({q:''}),function(){ q=''; qi.value=''; }]);
    if(f.p!=null) o.push([rm((plF==='-'?T('Χωρίς θέση','No place'):plNm(plF))),P.cnt({p:null}),function(){ plF=null; }]);
    if(f.k) o.push([rm(B.lureTech.name(f.k)),P.cnt({k:''}),function(){ lTech=''; }]);
    if(f.a) o.push([rm(T('Αρχείο','Archive')),P.cnt({a:false}),function(){ lArch=false; }]);
    if(f.c) o.push([rm(shL((TY.filter(function(t){ return t[0]===f.c; })[0]||[])[1]||f.c)),P.cnt({c:'',k:'',a:false}),function(){ setCat('all'); }]);
    o.filter(function(x){ return x[1]>0; }).forEach(function(x,i){ c.append(h('button',{type:'button',class:'btn full'+(i?'':' tkemp1'),text:x[0]+' · '+entN(x[1]),onclick:function(){ x[2](); refilter('p'); }})); });
    if(P.n>1) c.append(h('button',{type:'button',class:'btn full tkempall',text:T('Καθάρισε όλα','Clear all')+' · '+entN(all.filter(function(x){ return hit(x,{},null); }).length),onclick:function(){ clearAll(); refilter('clr'); }}));
    return c; }
  /* ===== m-lure-migrate (Φ2, Dinos 17/12 19:08 «συνέχισε με Φ2») · μόνο στα Τεχνητά =====
     Φίλτρο τεχνικής, «Αρχείο», «Οργάνωσε σε κουτιά» (μία φορά, με προεπισκόπηση), «Επιλογή» → μετακίνηση σε κουτί / αρχειοθέτηση πολλών. */
  function lureBar(L0,onlyActs){ var LBX=B.lureBox, LTC=B.lureTech, live=L0.filter(function(x){ return !x.archived; }), arch=L0.length-live.length, noBox=live.filter(function(x){ return !LBX.key(x); });
    var tc=h('div',{class:'chips lchips ltkf',role:'group','aria-label':T('Τεχνική','Technique')});
    [['',T('Όλες','All')]].concat(LTC.LIST).forEach(function(t){ var n=t[0]?live.filter(function(x){ return LTC.of(x).indexOf(t[0])>=0; }).length:live.length; if(t[0]&&!n) return;
      tc.append(h('button',{type:'button',class:'chip','aria-pressed':String(lTech===t[0]),onclick:function(){ lTech=t[0]; fill(); }},h('span',{text:t[1]}),h('i',{text:' '+n}))); });
    if(arch) tc.append(h('button',{type:'button',class:'chip larchc','aria-pressed':String(lArch),onclick:function(){ lArch=!lArch; lPick=null; fill(); }},h('span',{text:T('Αρχείο','Archive')}),h('i',{text:' '+arch})));
    var acts=h('div',{class:'ltka'});
    if(noBox.length&&!lArch) acts.append(h('button',{type:'button',class:'btn sm',text:T('Οργάνωσε ','Organise ')+noBox.length+T(' χωρίς κουτί',' without a box'),onclick:function(){ organise(noBox); }}));
    acts.append(h('button',{type:'button',class:'btn sm','aria-pressed':String(!!lPick),text:lPick?T('Τέλος επιλογής','Done selecting'):T('Επιλογή','Select'),onclick:function(){ lPick=lPick?null:{}; fill(); }}));
    if(tc.children.length<4&&!lTech&&!lArch&&!arch) onlyActs=true; /* μία τεχνική, κανένα αρχειοθετημένο: τίποτα να φιλτράρεις */
    return h('div',{class:'ltkbar'},onlyActs?null:tc,acts); }
  function organise(list){ var LBX=B.lureBox, LTC=B.lureTech, by={}; list.forEach(function(x){ var k=LBX.auto(x.kind); by[k]=(by[k]||0)+1; }); var sh;
    var pv=LBX.DEF.filter(function(b){ return by[b[0]]; }).map(function(b){ return b[1]+' '+by[b[0]]; }).join(' · ');
    var body=h('div',{class:'bform'},h('p',{text:T('Τα ','The ')+list.length+T(' τεχνητά χωρίς κουτί μπαίνουν στο κουτί του είδους τους:',' lures without a box go into the box of their kind:')}),h('p',{class:'lorgp',text:pv}),
      h('small',{class:'sub',text:T('Όσα δεν έχουν τεχνικές παίρνουν τις προτεινόμενες. Αλλάζουν ένα-ένα μετά, ή με «Επιλογή».','Lures without techniques get the suggested ones. Change them one by one later, or with “Select”.')}),
      h('button',{type:'button',class:'btn pri full',text:T('Οργάνωσε ','Organise ')+list.length+T(' τεχνητά',' lures'),onclick:function(){ var pairs=[];
        list.forEach(function(x){ var o=Object.assign({},x); LBX.set(o,LBX.auto(x.kind)); if(!Array.isArray(o.techs)){ var tt=LTC.auto(x.kind); if(tt.length) o.techs=tt; } if(put(o)) pairs.push([Object.assign({},x),o]); }); var mvI=boxMovesOr(pairs); sh.close(); if(!mvI) return;
        draw(); B.toast(T('Έγινε: ','Done: ')+pv,10000,{label:T('Αναίρεση','Undo'),fn:function(){ undoMoves(mvI); undoDiff(pairs)(); draw(); }}); }}));
    sh=B.sheet({title:T('Οργάνωσε σε κουτιά','Organise into boxes'),body:body}); }
  function pickBar(){ var LBX=B.lureBox, ids=Object.keys(lPick||{}), sel=items().filter(function(x){ return ids.indexOf(x.id)>=0; });
    function apply(fn,msg){ var pairs=[]; sel.forEach(function(x){ var o=Object.assign({},x); fn(o); if(put(o)) pairs.push([Object.assign({},x),o]); }); var mvI=boxMovesOr(pairs); if(!mvI) return; lPick=null; draw(); B.toast(msg,10000,{label:T('Αναίρεση','Undo'),fn:function(){ undoMoves(mvI); undoDiff(pairs)(); draw(); }}); }
    function move(){ var sh, L1=LBX.list(items().filter(function(x){ return x.type==='lure'; })).sort(function(a,b){ return (b.t||0)-(a.t||0); }), nmI=h('input',{type:'text',maxlength:'40',placeholder:T('Νέο κουτί, π.χ. Βαθιά Λάτσι','New box, e.g. Deep reef'),'aria-label':T('Νέο κουτί','New box')});
      var body=h('div',{class:'bform lbx'},h('div',{class:'lbxnew'},nmI,h('button',{type:'button',class:'btn',text:'+ '+T('Νέο κουτί','New box'),onclick:function(){ var n=nmI.value.trim(); if(!n) return; var ex=L1.filter(function(b){ return String(b.n).toLowerCase()===n.toLowerCase(); })[0], k=ex?ex.k:'c:'+Date.now().toString(36); sh.close(); apply(function(o){ LBX.set(o,k,ex?ex.n:n); },T('Μετακινήθηκαν σε «','Moved to “')+(ex?ex.n:n)+T('»: ','”: ')+sel.length); }})),
        h('div',{class:'lbxl'},L1.map(function(b){ return h('div',{class:'lbxr'},h('button',{type:'button',class:'lbxp',onclick:function(){ sh.close(); apply(function(o){ LBX.set(o,b.k,b.n); },T('Μετακινήθηκαν σε «','Moved to “')+b.n+T('»: ','”: ')+sel.length); }},h('b',{text:b.n}),h('small',{text:T('μέσα: ','inside: ')+b.c}))); })));
      sh=B.sheet({title:T('Μετακίνηση σε κουτί','Move to box'),body:body}); }
    return h('div',{class:'lpbar',role:'toolbar','aria-label':T('Επιλεγμένα τεχνητά','Selected lures')},h('b',{text:sel.length+' '+T('επιλεγμένα','selected')}),
      h('button',{type:'button',class:'btn sm',disabled:!sel.length,text:T('Σε κουτί ›','To box ›'),onclick:move}),
      h('button',{type:'button',class:'btn sm',disabled:!sel.length,text:lArch?T('Επαναφορά','Restore'):T('Αρχειοθέτηση','Archive'),onclick:function(){ var ar=!lArch; apply(function(o){ if(ar) o.archived=true; else delete o.archived; },(ar?T('Στο αρχείο: ','Archived: '):T('Επαναφέρθηκαν: ','Restored: '))+sel.length); }})); }
  /* ===== m-tk-listb A+B (Dinos 29/12) · ΚΟΥΤΙΑ: μεγάλα κουτιά / τσάντες με τα μικρά τους, μικρά μόνα τους, χωρίς κουτί =====
     Μοντέλο: B.lureBags (tree / plan / move / undo, tackle-core.js). Τεμάχια: τα πραγματικά κάθε κουτιού (B.tkStock.byBox)· το ίδιο τεχνητό σε δύο κουτιά μετρά μία φορά στο σύνολο. */
  var BQC={}, BIX=null; function BQ(x){ if(!BIX) BIX=B.tkStock.index(); return BQC[x.id]||(BQC[x.id]=B.tkStock.byBox(x,BIX)); }
  function bxName(k){ var x=all.filter(function(y){ return y.type==='lure'&&B.lureBox.key(y)===k; })[0]; return B.lureBox.label(k,x); }
  function bagName(id){ var g=B.lureBags.tree().bags.filter(function(x){ return x.id===id; })[0]; return g?g.n||T('Χωρίς όνομα','No name'):'—'; }
  function smN(n){ return n+' '+(n===1?T('μικρό κουτί','small box'):T('μικρά κουτιά','small boxes')); }
  function sto(n){ return T(/^(τσάντα|θήκη|βαλίτσα|κασέλα|σακούλα|κασετίνα)/i.test(n)?'στην ':'στο ','')+n; } /* «μέσα στην Τσάντα ακτής» */
  function pcS(n){ return n+T(' τεμ.',' pcs'); }
  /* σύνολο για κουτιά ks: μοναδικές καταχωρίσεις, τεμάχια μέσα σε αυτά */
  function boxSum(ks,L){ var e=0, n=0, u=0, w=0; L.forEach(function(x){ var q0=BQ(x), hs=ks.filter(function(k){ return q0.n[k]!==undefined; }); if(!hs.length) return; e++; hs.forEach(function(k){ if(q0.n[k]==null) u++; else n+=q0.n[k]; if(q0.chk[k]) w=1; }); }); return {e:e,n:r2(n),u:u,w:w}; }
  function sumT(o){ return entN(o.e)+(o.e>o.u?' · '+pcS(o.n)+(o.w?' ?':''):'')+(o.u?' · '+o.u+T(' χωρίς ποσότητα',' without quantity'):''); }
  function live0(){ return all.filter(function(x){ return x.type==='lure'&&!x.archived; }); }
  /* όλα τα μικρά κουτιά: με τεχνητά, μέσα σε μεγάλο, ή δικά σου με όνομα (και άδεια) */
  function smallKeys(L,T2){ var s={}; L.forEach(function(x){ Object.keys(BQ(x).n).forEach(function(k){ if(k!=='~') s[k]=1; }); }); Object.keys(T2.of).forEach(function(k){ s[k]=1; }); B.lureBags.named().forEach(function(x){ s[x.k]=1; });
    var tm={}; L.forEach(function(x){ Object.keys(BQ(x).n).forEach(function(k){ tm[k]=Math.max(tm[k]||0,+x._u||+x.ts||0); }); }); return Object.keys(s).sort(function(a,b){ return (tm[b]||0)-(tm[a]||0)||(a<b?-1:1); }); }
  var BIC={big:'<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M8.5 8V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 13h18M8 11.5v3M16 11.5v3"/>',sm:'<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17M9.2 10v8M14.8 10v8"/>',no:'<path d="M4 12c3-5 9-5 12 0-3 5-9 5-12 0zM16 12l4-3v6z"/>',mv:'<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',dn:'<path d="M6 9l6 6 6-6"/>',pin:'<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>'};
  function bic(k){ return '<svg class="bxi" viewBox="0 0 24 24" aria-hidden="true">'+BIC[k]+'</svg>'; }
  function pinT(pl){ return h('small',{class:'bxpin'},h('span',{html:bic('pin')}),pl?plNm(pl):T('Δεν έχεις πει πού είναι','Place not set')); }
  /* γραμμή κουτιού: εικονίδιο, όνομα, λεπτομέρειες· o.fn → πατιέται ολόκληρη */
  function bxRow(o){ var c=[h('span',{class:'bxic',html:bic(o.ic||'sm')}),h('span',{class:'bxtx'},h('b',{text:o.n}),(o.s||[]).map(function(x){ return !x?null:typeof x==='string'?h('small',{text:x}):x; })),o.fn&&o.role!=='radio'?B.icon('chev'):o.on?h('span',{class:'bxck','aria-hidden':'true',text:'✓'}):null];
    return o.fn||o.role?h('button',{type:'button',class:'bxr '+(o.cls||''),role:o.role||null,'aria-checked':o.role?String(!!o.on):null,'aria-label':o.lab||null,disabled:!!o.dis,'data-bk':o.bk||null,onclick:o.fn||null},c):h('div',{class:'bxr '+(o.cls||'')},c); }
  function bxHead(t,n){ return h('h3',{class:'listh bxh'},h('b',{text:t}),n==null?null:h('span',{text:String(n)})); }
  function goBox(k){ if(!bagSel&&!boxSel) treeY=window.scrollY; boxSel=k; lPick=null; lTech=''; lArch=false; draw(); window.scrollTo(0,0); focB(); }
  function goBag(id){ if(!bagSel&&!boxSel) treeY=window.scrollY; bagSel=id; boxSel=null; lPick=null; draw(); window.scrollTo(0,0); focB(); }
  function focB(){ var b=root&&root.querySelector('.tkback'); try{ if(b) b.focus({preventScroll:true}); }catch(e){} }
  function goUp(){ var was=boxSel?'b:'+boxSel:'g:'+bagSel, y; if(boxSel){ boxSel=null; y=bagSel?0:treeY; } else { bagSel=null; y=treeY; } lPick=null; lTech=''; lArch=false; draw(); window.scrollTo(0,y); [].some.call(root.querySelectorAll('[data-bk]'),function(b){ if(b.dataset.bk!==was) return false; try{ b.focus({preventScroll:true}); }catch(e){} return true; }); }
  function doMove(k,from,to,inside,sh){ var r=B.lureBags.move(k,from,to,inside); sh.close(true); if(!r.ok){ bxFail(r); return; } if(!r.noop) bxDone(r,to?T('Το ','')+bxName(k)+T(' μπήκε: ',' is now in: ')+bagName(to):(function(of){ return T('Το ','')+bxName(k)+(of.length?T(' έμεινε μόνο ',' is now only in ')+of.map(bagName).map(sto).join(', '):T(' είναι τώρα μόνο του',' is now on its own')); })(B.lureBags.tree().of[k]||[])); }
  /* πριν / μετά: πού ανήκει, θέση, τι μένει ίδιο */
  function preview(k,from,to,inside,L){ var P=B.lureBags.plan(k,from,to,inside), T2=B.lureBags.tree(), rest=(T2.of[k]||[]).filter(function(b){ return b!==from&&b!==to; }), al=T('Μόνο του','On its own'), nm=function(p){ return p?plNm(p):T('άγνωστη','not set'); }; if(P.err) return h('div',{class:'bxpv',role:'status',text:bxErr(P.err)});
    var out=h('div',{class:'bxpv',role:'status'},h('p',null,(from?bagName(from):al)+' → ',h('b',{text:to?bagName(to):rest.length?rest.map(bagName).join(', '):al}),' · '+sumT(boxSum([k],L))));
    out.append(h('p',null,T('Θέση: ','Place: '),P.pl0===P.pl1?h('b',{text:nm(P.pl1)}):nm(P.pl0)+' → ',P.pl0===P.pl1?T(', μένει',', stays'):h('b',{text:nm(P.pl1)}),P.keepOwn?T(' (εκτός μεγάλου)',' (outside the big box)'):''));
    /* Ετοιμασία: το κουτί ερχόταν στη λίστα επειδή ήταν μέσα σε μεγάλο που «μένει στη Βάρκα» */
    if(from&&B.tkPack){ var W0=B.tkPack.wants('pl-boat'), has=function(kk,ref){ return W0.some(function(w){ return w.k===kk&&String(w.ref)===String(ref); }); }; if(has('bag',from)&&!has('box',k)&&!(to&&has('bag',to))) out.append(h('p',{class:'bxwarn',text:T('Ετοιμασία: δεν θα έρχεται πια στη λίστα μαζί με το «','Packing: it will no longer be listed with “')+bagName(from)+T('».','”.')})); }
    out.append(h('p',{text:T('Ποσότητες και ψάρια δεν αλλάζουν.','Quantities and catches do not change.')})); return out; }
  /* μετακίνηση μικρού κουτιού · from0: από ποιο φεύγει (όταν είναι σε δύο) */
  function moveSheet(k,from0){ var sh, L=live0(), T2=B.lureBags.tree(), of=T2.of[k]||[], from=from0||(of.length===1?of[0]:null), sel, inside=false, body=h('div',{class:'bform bxsh'});
    var own=LC()&&LC().of('box',k).why==='own';
    function paint(){ body.replaceChildren(); if(of.length>1&&!from){ body.append(h('p',{class:'sub',text:T('Είναι σε δύο μεγάλα κουτιά. Από ποιο φεύγει;','It is in two big boxes. Which one does it leave?')}),h('div',{class:'bxc'},of.map(function(id){ return bxRow({ic:'big',n:bagName(id),fn:function(){ from=id; paint(); }}); }))); return; }
      var rest=of.filter(function(b){ return b!==from; }), g=h('div',{class:'bxc',role:'radiogroup','aria-label':T('Πού πάει','Where it goes')});
      T2.bags.forEach(function(b){ var here=b.id===from, inR=rest.indexOf(b.id)>=0, full=b.boxes.length>=12&&!here&&!inR; if(inR) return; g.append(bxRow({ic:'big',n:b.n||'—',role:'radio',on:sel===b.id,dis:here||full,cls:sel===b.id?'on':'',s:[here?T('Είναι εδώ τώρα','It is here now'):full?T('Γεμάτο (12)','Full (12)'):pinT(LC()?LC().of('bag',b.id).pl:null)],fn:function(){ sel=sel===b.id?undefined:b.id; paint(); }})); });
      if(from) g.append(bxRow({n:rest.length?T('Μόνο ','Only in ')+rest.map(bagName).map(sto).join(', '):T('Μόνο του','On its own'),role:'radio',on:sel===null,cls:sel===null?'on':'',s:[rest.length?T('Μένει στο άλλο μεγάλο κουτί','It stays in the other big box'):T('Το παίρνεις χωρίς μεγάλο κουτί','You take it without a big box')],fn:function(){ sel=sel===null?undefined:null; paint(); }}));
      if(!g.firstChild) g.append(h('p',{class:'sub bxno',text:T('Δεν έχεις ακόμη μεγάλο κουτί.','You have no big box yet.')})); body.append(g);
      if(!from&&T2.bags.length<20) body.append(h('button',{type:'button',class:'btn full',text:'＋ '+T('Νέο μεγάλο κουτί ή τσάντα','New big box or bag'),onclick:function(){ nameSheet('big',function(id){ T2=B.lureBags.tree(); sel=id; paint(); }); }}));
      if(sel!==undefined){ if(own&&sel) body.append(h('label',{class:'bxin'},(function(){ var i=h('input',{type:'checkbox'}); i.checked=inside; i.addEventListener('change',function(){ inside=i.checked; paint(); }); return i; })(),h('span',{text:T('Το έβαλα μέσα τώρα (ήταν εκτός)','I put it inside now (it was outside)')})));
        body.append(preview(k,from,sel,inside,L)); }
      body.append(h('button',{type:'button',class:'btn pri full bxgo',disabled:sel===undefined,text:T('Μετακίνηση','Move'),onclick:function(){ doMove(k,from,sel,inside,sh); }})); }
    paint(); sh=B.sheet({title:T('Πού πάει το ','Where does ')+bxName(k)+T(';',' go?'),body:body}); }
  /* πρόσθεσε μικρό κουτί σε μεγάλο: μόνα τους και από άλλα μεγάλα */
  function addSheet(id){ var sh, L=live0(), T2=B.lureBags.tree(), ks=smallKeys(L,T2).filter(function(k){ return (T2.of[k]||[]).indexOf(id)<0; }), sel=null, inside=false, body=h('div',{class:'bform bxsh'});
    ks.sort(function(a,b){ return ((T2.of[a]||[]).length?1:0)-((T2.of[b]||[]).length?1:0); });
    function paint(){ body.replaceChildren(h('p',{class:'sub',text:T('Διάλεξε ποιο μπαίνει ','Choose what goes in ')+sto(bagName(id))+'.'})); if(!ks.length){ body.append(h('p',{class:'bxno',text:T('Δεν έχεις άλλο μικρό κουτί.','You have no other small box.')}),h('button',{type:'button',class:'btn pri full',text:'＋ '+T('Φτιάξε νέο μικρό κουτί','Make a new small box'),onclick:function(){ sh.close(true); nameSheet('sm',null,id); }})); return; }
      body.append(h('div',{class:'bxc',role:'radiogroup','aria-label':T('Μικρά κουτιά','Small boxes')},ks.map(function(k){ var of=T2.of[k]||[], two=of.length>1; return bxRow({n:bxName(k),role:'radio',on:sel===k,cls:sel===k?'on':'',dis:two,s:[T('Τώρα: ','Now: ')+(of.length?of.map(bagName).join(' + '):T('μόνο του','on its own'))+' · '+sumT(boxSum([k],L)),two?T('Είναι σε δύο: άνοιξέ το και διάλεξε','It is in two: open it and choose'):null],fn:function(){ sel=sel===k?null:k; inside=false; paint(); }}); })));
      if(sel){ var from=(T2.of[sel]||[])[0]||null; if(LC()&&LC().of('box',sel).why==='own') body.append(h('label',{class:'bxin'},(function(){ var i=h('input',{type:'checkbox'}); i.checked=inside; i.addEventListener('change',function(){ inside=i.checked; paint(); }); return i; })(),h('span',{text:T('Το έβαλα μέσα τώρα (ήταν εκτός)','I put it inside now (it was outside)')}))); body.append(preview(sel,from,id,inside,L)); }
      body.append(h('button',{type:'button',class:'btn pri full bxgo',disabled:!sel,text:T('Πρόσθεσέ το','Add it'),onclick:function(){ doMove(sel,(T2.of[sel]||[])[0]||null,id,inside,sh); }})); }
    paint(); sh=B.sheet({title:T('Πρόσθεσε μικρό κουτί','Add a small box'),body:body}); }
  function newSheet(){ var sh; sh=B.sheet({title:T('Τι φτιάχνεις;','What are you making?'),body:h('div',{class:'bform bxsh'},h('div',{class:'bxc'},bxRow({n:T('Μικρό κουτί','Small box'),s:[T('Έχει μέσα τεχνητά. Μόνο του ή σε μεγάλο.','Holds lures. On its own or in a big one.')],fn:function(){ sh.close(true); nameSheet('sm'); }}),bxRow({ic:'big',n:T('Μεγάλο κουτί / τσάντα','Big box / bag'),s:[T('Έχει μέσα μικρά κουτιά','Holds small boxes')],fn:function(){ sh.close(true); nameSheet('big'); }})))}); }
  /* όνομα: νέο μικρό (κι αμέσως μέσα στο to), νέο μεγάλο, ή μετονομασία (o.cur) */
  function nameSheet(kind,cb,to,o){ o=o||{}; var sh, big=kind==='big', inp=h('input',{type:'text',maxlength:'40',value:o.cur||'',placeholder:big?T('π.χ. Κουτί βάρκας','e.g. Boat box'):T('π.χ. Ακτή','e.g. Shore')}), err=h('small',{class:'err',role:'alert'});
    function go(){ var n=inp.value.trim(), r; if(!big&&n&&n!==o.cur&&smallKeys(live0(),B.lureBags.tree()).concat(B.lureBox.DEF.map(function(b){ return b[0]; })).some(function(k){ return k!==o.k&&bxName(k).trim().toLowerCase()===n.toLowerCase(); })){ err.textContent=bxErr('dup'); return; }
      if(o.save) r=o.save(n); else r=big?B.lureBags.create(n):B.lureBags.newBox(n,to); if(r.tk&&!r.ok){ sh.close(true); bxFail(r); return; } if(!r.ok){ err.textContent=big&&r.err==='max'?T('Έχεις ήδη 20 μεγάλα κουτιά.','You already have 20 big boxes.'):bxErr(r.err); return; } sh.close(true); if(cb){ draw(); cb(r.id||r.k); return; } if(o.save){ draw(); B.toast(T('Αποθηκεύτηκε.','Saved.')); return; } if(big) goBag(r.id); else goBox(r.k); }
    inp.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); go(); } });
    sh=B.sheet({title:o.title||(big?T('Νέο μεγάλο κουτί / τσάντα','New big box / bag'):T('Νέο μικρό κουτί','New small box')),stack:!!cb,body:h('div',{class:'bform'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),inp),err,h('button',{type:'button',class:'btn pri full',text:o.save?T('Αποθήκευση','Save'):T('Φτιάξε το','Create'),onclick:go}))}); setTimeout(function(){ try{ inp.focus(); }catch(e){} },350); }
  function bagOpts(id){ var sh, g=B.lureBags.tree().bags.filter(function(x){ return x.id===id; })[0]; if(!g) return; sh=B.sheet({title:g.n,body:h('div',{class:'bform'},h('button',{type:'button',class:'btn full',text:T('Μετονομασία','Rename'),onclick:function(){ sh.close(true); nameSheet('big',null,null,{cur:g.n,title:T('Μετονομασία','Rename'),save:function(n){ return B.lureBags.rename(id,n); }}); }}),
      h('button',{type:'button',class:'btn full del',text:T('Διαγραφή μεγάλου κουτιού','Delete big box'),onclick:function(){ sh.close(true); var r=B.lureBags.delU(id); if(!r.ok){ bxFail(r); return; } bagSel=null; bxDone(r,T('Διαγράφηκε: ','Deleted: ')+g.n+(g.boxes.length?T('. Τα μικρά κουτιά μένουν.','. The small boxes stay.'):'')); }}),h('small',{class:'sub',text:T('Τα μικρά κουτιά και τα τεχνητά τους δεν σβήνονται.','The small boxes and their lures are not deleted.')}))}); }
  function boxOpts(k){ var sh, nm=bxName(k), mine=all.filter(function(x){ return x.type==='lure'&&(B.lureBox.key(x)===k||BQ(x).n[k]>0); });
    sh=B.sheet({title:nm,body:h('div',{class:'bform'},h('button',{type:'button',class:'btn full',text:T('Μετονομασία','Rename'),onclick:function(){ sh.close(true); nameSheet('sm',null,null,{cur:nm,k:k,title:T('Μετονομασία','Rename'),save:function(n){ if(!n) return {ok:false,err:'name'}; return B.lureBags.renameBox(k,n); }}); }}),
      h('button',{type:'button',class:'btn full del',disabled:!!mine.length,text:T('Διαγραφή κουτιού','Delete box'),onclick:function(){ sh.close(true); var r=B.lureBags.delBox(k); if(!r.ok){ if(r.err==='nobox') boxSel=null; bxFail(r); return; } boxSel=null; bxDone(r,T('Διαγράφηκε: ','Deleted: ')+nm); }}),mine.length?h('small',{class:'sub',text:T('Διαγράφεται μόνο όταν είναι άδειο (και από το Αρχείο).','It can be deleted only when empty (archived lures included).')}):null)}); }
  /* πρόσθεσε τεχνητά σε κουτί: νέο, ή όσα έχεις ήδη */
  function lureSheet(k){ if(k.indexOf('c:')===0&&bxName(k)===T('Κουτί','Box')&&!B.lureBags.boxName(k)){ nameSheet('sm',function(){ lureSheet(k); },null,{k:k,title:T('Πώς το λες;','What do you call it?'),save:function(n){ return B.lureBags.setBoxName(k,n)?{ok:true}:{ok:false,err:'save'}; }}); return; } /* κουτί χωρίς όνομα: το γενικό «Κουτί» δεν γράφεται ποτέ ως όνομα */
    var sh, busy=false, was=B.lureBags.exists(k), nm=bxName(k), sel={}, L=live0().filter(function(x){ return B.lureBox.key(x)!==k; }), body=h('div',{class:'bform bxsh'}), sq=h('input',{type:'search',placeholder:T('Αναζήτηση','Search'),'aria-label':T('Αναζήτηση τεχνητού','Search lures')}), lst=h('div',{class:'bxc bxll'}), go=h('button',{type:'button',class:'btn pri full bxgo',onclick:function(){ if(busy) return; busy=true; var P=L.filter(function(x){ return sel[x.id]; }), r=B.lureBags.putIn(k,P,nm,was); sh.close(true); if(!r.ok){ if(r.err==='nobox') boxSel=null; bxFail(r); return; } bxDone(r,T('Μπήκαν στο «','Added to “')+bxName(k)+T('»: ','”: ')+P.length); }});
    function cnt(){ var n=Object.keys(sel).length; go.disabled=!n; go.textContent=T('Βάλε μέσα','Put in')+(n?' ('+n+')':''); }
    function paint(){ var v=sq.value.trim(); lst.replaceChildren.apply(lst,L.filter(function(x){ return !v||qHit(x,v); }).slice(0,80).map(function(x){ var b0=B.lureBox.key(x), b=h('button',{type:'button',class:'bxr'+(sel[x.id]?' on':''),role:'checkbox','aria-checked':String(!!sel[x.id]),onclick:function(){ if(sel[x.id]) delete sel[x.id]; else sel[x.id]=1; b.classList.toggle('on',!!sel[x.id]); b.setAttribute('aria-checked',String(!!sel[x.id])); cnt(); }},h('span',{class:'tkth art ty-lure',html:artHtml(x)}),h('span',{class:'bxtx'},h('b',{text:x.name||'—'}),h('small',{text:T('Τώρα: ','Now: ')+(b0?bxName(b0):T('χωρίς κουτί','no box'))+(x.qty!=null?' · '+pcS(x.qty):'')})),h('span',{class:'bxck','aria-hidden':'true',text:'✓'})); return b; })); }
    sq.addEventListener('input',paint); body.append(h('button',{type:'button',class:'btn full',text:'＋ '+T('Νέο τεχνητό','New lure'),onclick:function(){ sh.close(true); newForm({type:'lure',boxId:k,boxN:nm}); }}));
    if(L.length){ if(L.length>8) body.append(h('div',{class:'search'},B.icon('search'),sq)); body.append(h('h3',{class:'listh bxh'},h('b',{text:T('Από όσα έχεις','From what you have')})),lst,go); paint(); cnt(); } sh=B.sheet({title:T('Βάλε στο ','Add to ')+nm,body:body}); }
  /* πρώτη οθόνη: το δέντρο */
  function boxesTab(){ var LBX=B.lureBox, L0=all.filter(function(x){ return x.type==='lure'; }), live=live0(), out=[], T2=B.lureBags.tree(), ks=smallKeys(live,T2), LM=LANY?LC().map():null, ql=q.trim().toLowerCase();
    var nb=live.filter(function(x){ return BQ(x).n['~']!==undefined; }), nbA=live.filter(function(x){ return !LBX.key(x); }), inB=boxSum(ks,live), nw=h('button',{type:'button',class:'btn pri full bxnew',text:'＋ '+T('Νέο κουτί ή τσάντα','New box or bag'),onclick:newSheet});
    if(!L0.length&&!ks.length&&!T2.bags.length){ out.push(h('p',{class:'sub',style:{margin:'8px 4px'},text:T('Δεν έχεις ακόμα τεχνητά σε κουτιά.','No lures in boxes yet.')}),nw); return out; }
    function lk(k){ return live.filter(function(x){ return BQ(x).n[k]!==undefined; }); }
    function qk(k){ return !ql||bxName(k).toLowerCase().indexOf(ql)>=0||lk(k).some(function(x){ return qHit(x,ql); }); }
    function pk(k){ return plF==null||!LM||plMatch(LC().of('box',k,LM)); }
    function smRow(k,par){ var o=LM?LC().of('box',k,LM):null, S0=boxSum([k],live), oth=(T2.of[k]||[]).filter(function(b){ return b!==par; }), sp=lk(k).reduce(function(n,x){ var q0=BQ(x).n; return n+Object.keys(q0).reduce(function(m,b){ return m+(b!==k&&q0[b]>0?q0[b]:0); },0); },0), s=[S0.e?sumT(S0):T('Άδειο · βάλε τεχνητά','Empty · add lures')];
      if(sp) s.push('+'+pcS(r2(sp))+T(' των ίδιων σε άλλο κουτί',' of the same in another box')); if(par&&oth.length) s.push(h('small',{class:'bxwarn',text:'⚠ '+T('Σε 2 μεγάλα: και ','In 2 big ones: also in ')+oth.map(bagName).map(sto).join(', ')}));
      if(LM&&(!par||o.why==='own'||o.why==='two')) s.push(o.why==='own'?h('small',{class:'bxpin'},h('span',{html:bic('pin')}),(o.pl?plNm(o.pl):'?')+T(' · εκτός',' · outside')):o.why==='two'?pinT(null):pinT(o.pl));
      return bxRow({n:bxName(k),s:s,cls:'bxsm',bk:'b:'+k,lab:bxName(k)+(par?T(', μέσα ',', inside ')+sto(bagName(par)):T(', μόνο του',', on its own'))+', '+(S0.e?sumT(S0):T('άδειο','empty')),fn:function(){ goBox(k); }}); }
    var smm=h('p',{class:'bxs'},h('b',{text:(T2.bags.length?T2.bags.length+' '+(T2.bags.length===1?T('μεγάλο','big'):T('μεγάλα','big'))+' · ':'')+ks.length+' '+(ks.length===1?T('μικρό','small'):T('μικρά','small'))}),' · '+pcS(inB.n)+(inB.w?' ?':'')+T(' μέσα σε κουτιά',' in boxes')+(inB.u?' · '+inB.u+T(' χωρίς ποσότητα',' without quantity'):'')); out.push(LM?h('div',{class:'bxsr'},smm,plChip(function(){ draw(); })):smm);
    var alone=ks.filter(function(k){ return !(T2.of[k]||[]).length&&qk(k)&&pk(k); }), shown=0;
    var BG=T2.bags.map(function(g){ var bm=(!ql||g.n.toLowerCase().indexOf(ql)>=0), bp=plF==null||!LM||plMatch(LC().of('bag',g.id,LM)), kids=g.boxes.filter(function(k){ return (bm||qk(k))&&pk(k); }); return {g:g,kids:kids,on:kids.length||bm&&bp}; }).filter(function(x){ return x.on; });
    if(BG.length){ out.push(bxHead(T('Μεγάλα κουτιά / τσάντες','Big boxes / bags'),BG.length)); BG.forEach(function(x){ var g=x.g, op=!!g.boxes.length&&(ql||plF!=null?true:bxOpen[g.id]!==undefined?bxOpen[g.id]:T2.bags.length<=3), S0=boxSum(g.boxes,live), id='bxk-'+String(g.id).replace(/\W/g,'');
        var kd=h('ul',{class:'bxk',id:id,hidden:!op},x.kids.map(function(k){ return h('li',null,smRow(k,g.id)); })), tg=g.boxes.length?h('button',{type:'button',class:'bxtg','aria-expanded':String(op),'aria-controls':id,'aria-label':(g.n||'—')+T(': δείξε ή κρύψε τα μικρά κουτιά',': show or hide small boxes'),html:bic('dn'),onclick:function(){ op=!op; bxOpen[g.id]=op; kd.hidden=!op; tg.setAttribute('aria-expanded',String(op)); }}):null;
        out.push(h('div',{class:'bxc bxbag'},h('div',{class:'bxtop'},tg,bxRow({ic:'big',n:g.n||T('Χωρίς όνομα','No name'),cls:'tkbag',bk:'g:'+g.id,s:[g.boxes.length?smN(g.boxes.length)+' · '+pcS(S0.n)+(S0.w?' ?':''):T('Άδεια · βάλε μικρό κουτί','Empty · add a small box'),g.boxes.length>12?h('small',{class:'bxwarn',text:'⚠ '+T('Πάνω από 12: η Έναρξη δείχνει τα πρώτα 12','Over 12: Trip start shows the first 12')}):null,LM?pinT(LC().of('bag',g.id,LM).pl):null],fn:function(){ goBag(g.id); }})),kd)); }); shown++; }
    if(alone.length){ out.push(bxHead(T2.bags.length?T('Μικρά κουτιά μόνα τους','Small boxes on their own'):T('Μικρά κουτιά','Small boxes'),alone.length),h('div',{class:'bxc'},alone.map(function(k){ return smRow(k,null); }))); shown++; }
    var nq=nb.filter(function(x){ return !ql||qHit(x,ql); }); if(nq.length&&(plF==null||plF==='-')){ out.push(bxHead(T('Χωρίς κουτί','No box')),h('div',{class:'bxc'},bxRow({ic:'no',n:T('Τεχνητά χωρίς κουτί','Lures without a box'),s:[sumT(boxSum(['~'],nb))],cls:'bxsm',bk:'b:~',fn:function(){ goBox('~'); }}))); shown++; }
    if(!shown) out.push(h('p',{class:'sub',style:{margin:'12px 4px'},text:T('Δεν βρέθηκε κάτι.','Nothing found.')}));
    out.push(nw); if(!T2.bags.length&&ks.length) out.push(h('p',{class:'sub bxnote',text:T('Δεν χρειάζεσαι μεγάλο κουτί. Στην Έναρξη εξόδου διαλέγεις μόνο το μικρό που παίρνεις μαζί σου.','You don\'t need a big box. At Trip start you pick just the small one you take with you.')}));
    out.push(lureBar(L0,true)); return out; }
  function crumbs(a){ return h('nav',{class:'bxbc','aria-label':T('Πού είσαι','You are here')},a.map(function(x,i){ return x[1]?h('button',{type:'button',onclick:x[1],text:x[0]+' ›'}):h('span',{'aria-current':'page',text:x[0]}); })); }
  function toTree(){ boxSel=null; bagSel=null; lPick=null; lTech=''; lArch=false; draw(); window.scrollTo(0,treeY); }
  function bagPage(){ var T2=B.lureBags.tree(), g=T2.bags.filter(function(x){ return x.id===bagSel; })[0], live=live0(), out=[crumbs([[T('Κουτιά','Boxes'),toTree],[g.n]])], S0=boxSum(g.boxes,live), full=g.boxes.length>=12;
    out.push(bxHead(T('Μέσα ','Inside ')+sto(g.n),g.boxes.length?smN(g.boxes.length)+' · '+pcS(S0.n):null));
    out.push(g.boxes.length?h('div',{class:'bxc'},g.boxes.map(function(k){ var o=LC()?LC().of('box',k):{}, oth=T2.of[k].filter(function(b){ return b!==g.id; }), s1=boxSum([k],live); return bxRow({n:bxName(k),cls:'bxsm',bk:'b:'+k,s:[s1.e?sumT(s1):T('Άδειο · βάλε τεχνητά','Empty · add lures'),oth.length?h('small',{class:'bxwarn',text:'⚠ '+T('Σε 2 μεγάλα: και ','In 2 big ones: also in ')+oth.map(bagName).map(sto).join(', ')}):null,o.why==='own'?h('small',{class:'bxpin'},h('span',{html:bic('pin')}),(o.pl?plNm(o.pl):'?')+T(' · εκτός',' · outside')):null],fn:function(){ goBox(k); }}); })):h('div',{class:'card bxno',text:T('Άδεια. Βάλε μέσα ένα μικρό κουτί.','Empty. Put a small box in it.')}));
    out.push(h('button',{type:'button',class:'btn pri full bxadd',disabled:full,text:'＋ '+T('Πρόσθεσε μικρό κουτί','Add a small box'),onclick:function(){ addSheet(g.id); }}),h('button',{type:'button',class:'btn full bxmk',disabled:full,text:'＋ '+T('Φτιάξε νέο μικρό κουτί','Make a new small box'),onclick:function(){ nameSheet('sm',null,g.id); }}));
    if(full) out.push(h('p',{class:'sub bxnote',text:bxErr('max')})); if(LC()) out.push(h('div',{class:'list tkplbag'},locBtn(g.n,'bag',g.id,function(){ draw(); }))); return out; }
  function boxTop(k){ var T2=B.lureBags.tree(), of=k==='~'?[]:T2.of[k]||[], up=bagSel&&of.indexOf(bagSel)>=0?bagSel:of[0], nm=k==='~'?T('Χωρίς κουτί','No box'):bxName(k), cr=[[T('Κουτιά','Boxes'),toTree]]; if(up) cr.push([bagName(up),function(){ bagSel=up; boxSel=null; lPick=null; draw(); window.scrollTo(0,0); }]); cr.push([nm]); var out=[crumbs(cr)]; if(k==='~') return out;
    out.push(h('div',{class:'bxc'},of.length?of.map(function(id){ return bxRow({ic:'big',n:T('Μέσα ','Inside ')+sto(bagName(id)),s:[LC()?pinT(LC().of('bag',id).pl):null],fn:function(){ goBag(id); }}); }):bxRow({n:T('Μόνο του','On its own'),s:[T('Το παίρνεις χωρίς μεγάλο κουτί','You take it without a big box')]})));
    if(of.length>1) out.push(h('p',{class:'bxwarn bxnote',text:'⚠ '+T('Είναι σε 2 μεγάλα κουτιά. Πάτα «Μετακίνησε το κουτί» και βγάλ\' το από το ένα.','It is in 2 big boxes. Tap “Move the box” and take it out of one.')}));
    out.push(h('button',{type:'button',class:'btn full bxmv',onclick:function(){ moveSheet(k); }},h('span',{html:bic('mv')}),h('span',{text:of.length?T('Μετακίνησε το κουτί','Move the box'):T('Βάλ\' το σε μεγάλο κουτί','Put it in a big box')})));
    if(LC()) out.push(h('div',{class:'list tkplbox'},locBtn(nm,'box',k,function(){ draw(); }))); return out; }
  var PCU=T(' τεμ.',' pcs');
  function fill(){
    if(tab==='gear'){ box.replaceChildren.apply(box,gearTab()); return; }
    if(tab==='shop'){ box.replaceChildren.apply(box,shopTab(draw)); return; }
    BQC={}; BIX=null; if(tab==='boxes'&&!boxSel&&bagSel){ box.replaceChildren.apply(box,bagPage()); return; }
    if(tab==='boxes'&&!boxSel&&!lPick){ box.replaceChildren.apply(box,boxesTab()); return; }
    var bxMode=tab==='boxes', lm=fType==='lure'||bxMode;
    var LBX=B.lureBox, LTC=B.lureTech, F0=fNow(), LM=LANY?LC().map():null, TE=LANY?tripEnd():0, a=all.filter(function(x){ return bxMode?x.type==='lure'&&(!boxSel||BQ(x).n[boxSel]!==undefined)&&(boxSel||!q||qHit(x,q))&&(lArch?!!x.archived:!x.archived)&&(!lTech||LTC.of(x).indexOf(lTech)>=0):hit(x,F0,LM); }); /* Φ2: τα αρχειοθετημένα τεχνητά μόνο στο «Αρχείο»· φίλτρο τεχνικής · m-tk-listb: στα «Όλα» ο ίδιος έλεγχος δίνει και τη λίστα και τους αριθμούς */
    if(!all.length){ box.replaceChildren(h('div',{class:'card empty'},h('h3',{text:T('Δεν έχεις καταχωρίσει εξοπλισμό','No tackle yet')}),h('p',{text:T('Πρόσθεσε καλάμια, μουλινέ, τεχνητά ή ψαροντούφεκα. Μετά τα διαλέγεις σε κάθε ψάρι και βλέπεις τι πιάνει.','Add rods, reels, lures or spearguns. Then pick them on each catch and see what works.')}),
      h('p',{class:'sub nodec',text:'📚 '+T('Δεν χρειάζεται να τα γράψεις: η βιβλιοθήκη έχει πάνω από 29.000 έτοιμα μοντέλα. Διάλεξε είδος και πάτα «Βιβλιοθήκη».','No need to type them: the library has over 29,000 ready-made models. Pick a kind and tap “Library”.')}),
      h('button',{class:'btn pri',type:'button',text:T('Νέο κομμάτι','New item'),onclick:function(){ newForm(); }}))); return; } /* 4/12/2026 (Dinos): η βιβλιοθήκη να φαίνεται από την αρχή */
    if(bxMode&&LM&&plF!=null&&!boxSel) a=a.filter(function(x){ return plMatchIt(x,LM); }); /* m-tk-stock-c2a · agent P1: μέσα σε κουτί χωρίς φίλτρο (το κουτί διαλέχτηκε ήδη) */
    var groups={}; a.forEach(function(x){ (groups[x.type||'other']=groups[x.type||'other']||[]).push(x); });
    var PB=bxMode?null:paintBar(LM,a), out=[]; if(bxMode&&!boxSel) out.push(h('button',{type:'button',class:'btn sm tkback',text:'‹ '+T('Κουτιά','Boxes'),onclick:function(){ boxSel=null; lPick=null; fill(); }}));
    if(bxMode&&boxSel){ out=out.concat(boxTop(boxSel)); out.push(bxHead(T('Περιεχόμενα','Contents'),a.length?sumT(boxSum([boxSel],a)):null)); }
    if(bxMode) out.push(lureBar(all.filter(function(x){ return x.type==='lure'&&(!bxMode||!boxSel||BQ(x).n[boxSel]!==undefined); })));
    TYO.forEach(function(t){ var g=groups[t[0]]; if(!g) return;
      /* Φ2: στα Τεχνητά, ομάδες ανά κουτί (πρόσφατα πρώτα, «Χωρίς κουτί» στο τέλος) */
      if(t[0]==='lure'&&lm&&!(bxMode&&boxSel)){ var bx={}, ord=[]; g.forEach(function(x){ Object.keys(BQ(x).n).forEach(function(k){ if(!bxMode&&F0.p!=null&&LM&&!plMatch(k==='~'?{pl:null}:LC().of('box',k,LM))) return; if(!bx[k]){ bx[k]=[]; ord.push(k); } bx[k].push(x); }); }); /* m-tk-listb: μοιρασμένο τεχνητό (3 εδώ, 2 εκεί) φαίνεται σε κάθε κουτί με τα δικά του τεμάχια */
        var lst=LBX.list(g); ord.sort(function(a1,b1){ if(a1==='~') return 1; if(b1==='~') return -1; var A1=lst.filter(function(z){ return z.k===a1; })[0], B1=lst.filter(function(z){ return z.k===b1; })[0]; return ((B1&&B1.t)||0)-((A1&&A1.t)||0); });
        ord.forEach(function(k){ var gg=bx[k]; var bl=k==='~'?T('Χωρίς κουτί','No box'):T('Κουτί «','Box “')+bxName(k)+T('»','”'), bs=boxSum([k],gg); out.push(bxMode?h('h3',{class:'listh lbxh',text:(k==='~'?bl:bxName(k))+' ('+gg.length+')'}):h('h3',{class:'listh lbxh bxh'},h('b',{text:bl}),h('span',{text:sumT(bs)}))); /* m-tk-listb: «Jigging (3)» έμοιαζε με την τεχνική Jigging */ listOf(t,gg,k); }); return; }
      if(!(bxMode&&boxSel)&&(bxMode||view!=='list'&&fType==='all')) /* m-tk-listb: με μία κατηγορία, το όνομα και ο αριθμός είναι ήδη στο φίλτρο */ /* m-tk-main 5: στα «Όλα τα είδη» μία συνεχής λίστα (≥ 5 κομμάτια χωρίς κύλιση στα 390×844)· το είδος φαίνεται στην εικόνα */
      out.push(h('h3',{class:'listh',text:(bxMode&&boxSel&&t[0]==='lure'?(boxSel==='~'?T('Χωρίς κουτί','No box'):LBX.label(boxSel,g[0])):t[1])+(bxMode?' ('+g.length+')':' · '+entN(g.length))}));
      /* m-tripstart-gear: υπόδειξη ΜΙΑ φορά, όταν κάποιο σετ δεν έχει τεχνική */
      if(t[0]==='set'&&!B.ls.get('alkyon-hint-settech',0)&&g.some(function(x){ return !(B.setTechs&&B.setTechs(x).length); })){ var hn=h('p',{class:'sub tkhint'},T('Βάλε τεχνική στα σετ σου, για να τα διαλέγει αυτόματα η Έναρξη.','Give your sets a technique, so Trip start can pick them for you.'),' ',h('button',{type:'button',class:'linkbtn',text:T('Εντάξει','OK'),onclick:function(){ B.ls.set('alkyon-hint-settech',1); hn.remove(); }})); out.push(hn); B.ls.set('alkyon-hint-settech',1); }
      listOf(t,g,bxMode&&boxSel?boxSel:undefined); });
    function listOf(t,g,bk){ /* bk: μέσα σε αυτό το κουτί → οι ποσότητες και το «−1» είναι του κουτιού */
      var grid=view==='grid'&&t[0]!=='set', l=h('div',{class:grid?'tkgrid':'list tkrows'}), arr=g.map(function(x){ return {x:x,c:catches(x,x.type==='set'?setMem(x,m):[])}; }).sort(function(A,Bq){ var nm=(A.x.type==='hook'&&Bq.x.type==='hook')?(String(hzBase(tkTitle(A.x).mdl)).localeCompare(String(hzBase(tkTitle(Bq.x).mdl)))||((A.x.sz&&A.x.sz.length?hzOrd(A.x.sz[0]):999)-(Bq.x.sz&&Bq.x.sz.length?hzOrd(Bq.x.sz[0]):999))):((A.x.type==='acc'||A.x.type==='lure')&&A.x.type===Bq.x.type&&(A.x.type==='acc'?lwStripA:lwStrip)(tkTitle(A.x).mdl)===(A.x.type==='acc'?lwStripA:lwStrip)(tkTitle(Bq.x).mdl)&&Array.isArray(A.x.w)&&Array.isArray(Bq.x.w)&&A.x.w.length===1&&Bq.x.w.length===1?(+A.x.w[0])-(+Bq.x.w[0]):String(tkTitle(A.x).mdl).localeCompare(String(tkTitle(Bq.x).mdl))); /* m-tk-leadwt (agent P1): 80 g πριν από 100 g · m-tk-hooksz: τα μεγέθη ενός μοντέλου μαζί, με σειρά νούμερων (2/0 πριν από 10/0) */ return sort==='fish'?((Bq.c.f-A.c.f)||(Bq.c.last-A.c.last)||nm):sort==='recent'?((Bq.c.last-A.c.last)||(Bq.c.f-A.c.f)||nm):nm; }).map(function(o){ return o.x; });
      /* m-tk-main 5 (§3Β): τεχνητό σε πολλά χρώματα = μία γραμμή ανά μοντέλο «×2 (●1 ●1)» */
      if(!grid&&t[0]==='lure'&&!lPick){ var byK={}, units=[]; arr.forEach(function(x){ var k=modelKey(x); if(k&&byK[k]){ byK[k].push(x); return; } var u=[x]; if(k) byK[k]=u; units.push(u); });
        arr=[]; units.forEach(function(u){ if(u.length>1){ var gx={grp:u}; arr.push(gx); } else arr.push(u[0]); }); } /* agent P2: η ομάδα μένει στη θέση της ταξινόμησης */
      arr.forEach(function(x){ if(x.grp){ l.append(groupRow(x.grp,bk)); return; } var mem=x.type==='set'?setMem(x,m):[], c=catches(x,mem), warn='';
        if(x.type==='set'){ var bt={}; mem.forEach(function(y){ if(!bt[y.type]) bt[y.type]=y; }); var cp=match(bt.rod,bt.reel,bt.line,bt.leader,x.tech); if(cp.w.length) warn='⚠ '+((!grid&&cp.ws&&cp.ws[0])||cp.w[0]); else if(cp.ok) warn='✔ '+(cp.name?T('Ταιριάζει για ','Matches for ')+cp.name:T('Καλάμι, μουλινέ και νήμα ταιριάζουν','Rod, reel and line match')); }
        if(isLow(x)) warn='⚠ '+T('Σου τελειώνουν','Running low');
        var ic=h('span',{class:'tkth'+(B.tkArt?' art':''),html:artHtml(x)}); if(x.photo) thumb(x.id).then(function(u){ if(u){ ic.style.backgroundImage='url('+u+')'; ic.innerHTML=''; ic.classList.remove('art','lib'); } }); if(!x.photo&&libImg(x)){ ic.style.backgroundImage='url('+libImg(x)+')'; ic.innerHTML=''; ic.classList.remove('art'); ic.classList.add('lib'); ic.title=T('Φωτογραφία: ','Photo: ')+libCredit(x); }
        /* v31z525: μάρκα μικρή, μοντέλο μεγάλο, μέρη σετ σε κουτάκια, ολόκληρη η προειδοποίηση */
        var tt=tkTitle(x), br=tt.br, mdl=tt.mdl;
        var mt=meta(x,mem); if(x.brand&&mt.indexOf(x.brand)===0) mt=mt.slice(x.brand.length).replace(/^\s*·\s*/,''); if(br&&mt.indexOf(br)===0) mt=mt.slice(br.length).replace(/^\s*·\s*/,'');
        if(EN) mt=mt.replace(/cm\/στροφή/g,'cm/turn').replace(/(\d),(\d)/g,'$1.$2');
        ic.classList.add('ty-'+(x.type||'other'));
        var body=h('span',{class:'tx tkx'},br||c.f?h('span',{class:'tktop'},h('small',{class:'tkbr',text:br||''}),c.f?h('span',{class:'tkc',text:'🐟 '+c.f}):null):null,tkMd(x,mdl),
          /* v31z530: σετ σαν καρτέλα προδιαγραφών (Καλάμι / Μουλινέ / Νήμα / Παράμαλλο), μεμονωμένα με χαρακτηριστικά σε ετικέτες */
          x.type==='set'&&mem.length?h('span',{class:'tkspec'},mem.map(function(y){ var yn=tkTitle(y).mdl, tl=(TY.filter(function(t){ return t[0]===y.type; })[0]||[])[2]||'';
              return h('span',{class:'tksr ty-'+y.type},h('i',{html:tkIco(y.type)}),h('em',{text:tl}),h('span',{text:yn.replace(/^(Major Craft|Shimano|Daiwa|Penn|Okuma|YGK|Ygk|Varivas|Sunline|Seaguar|Banax)\s+/i,'')})); }))
            :(mt?h('span',{class:'tktags'},mt.split(/\s*·\s*/).filter(Boolean).slice(0,5).map(function(t2){ return h('span',{class:'tktag',text:t2}); })):null),
          perf(c,x.type==='set')?h('small',{class:'tkperf',text:perf(c,x.type==='set')}):null,
          warn?h('span',{class:warn.charAt(0)==='⚠'?'tkw2 bad':'tkw2 ok',text:warn.replace(/^[⚠✔]\s*/,'')}):null);
        if(grid){ /* κάρτα: χρωματιστή ζώνη με εικονίδιο ή φωτογραφία, μάρκα, μοντέλο, 2 χαρακτηριστικά */
          var cov=h('span',{class:'tkcov ty-'+(x.type||'other')+(B.tkArt?' art':''),html:artHtml(x)}); if(x.photo) thumb(x.id).then(function(u){ if(u){ cov.style.backgroundImage='url('+u+')'; cov.classList.add('ph'); cov.classList.remove('art','lib'); cov.innerHTML=''; } }); if(!x.photo&&libImg(x)){ cov.style.backgroundImage='url('+libImg(x)+')'; cov.classList.add('ph','lib'); cov.classList.remove('art'); cov.innerHTML=''; cov.title=T('Φωτογραφία: ','Photo: ')+libCredit(x); }
          var ch2=mt?mt.split(/\s*·\s*/).filter(Boolean).slice(0,2):[];
          var card;
          l.append(card=h('button',{class:'tkcard',type:'button',onclick:function(){ if(lPick&&x.type==='lure'){ if(lPick[x.id]) delete lPick[x.id]; else lPick[x.id]=1; fill(); return; } form(x); }},cov,c.f?h('span',{class:'tkcf',text:'🐟 '+c.f}):null,
            h('span',{class:'tkcb'},br?h('small',{class:'tkbr',text:br}):null,tkMd(x,mdl),ch2.length?h('span',{class:'tktags'},ch2.map(function(t2){ return h('span',{class:'tktag',text:t2}); })):null,
              c.f?h('small',{class:'tkperf',text:(c.best?T('καλύτερο ','best ')+B.num(+c.best.kg,1)+' kg':c.f+' '+T('ψάρια','fish'))+(c.last?' · '+ago(c.last):'')}):null,
              warn?h('span',{class:warn.charAt(0)==='⚠'?'tkw2 bad':'tkw2 ok',text:warn.replace(/^[⚠✔]\s*/,'')}):null)));
          if(countable(x)) B.longPress(card,function(){ lostOne(x); }); /* m-tk-fix 9 (T5): και τα αξεσουάρ */
          if(lPick&&x.type==='lure'){ card.classList.add('lmsel'); card.classList.toggle('lon',!!lPick[x.id]); card.setAttribute('role','checkbox'); card.setAttribute('aria-checked',String(!!lPick[x.id])); }
          return; }
        /* m-tk-main 5: συμπαγής γραμμή 64 px — εικόνα 52×44, όνομα, 2η γραμμή με 2 χρήσιμα στοιχεία, ×ποσότητα (κεχριμπαρί όταν τελειώνει), 🐟, «−1» */
        var sub=[]; if(x.type==='set'){ var bt2={}; mem.forEach(function(y){ if(!bt2[y.type]) bt2[y.type]=y; }); if(warn) sub.push(warn); if(bt2.line) sub.push(tkTitle(bt2.line).mdl); if(bt2.leader) sub.push(tkTitle(bt2.leader).mdl); if(!mem.length) sub.push(T('Κανένα στοιχείο','No items')); }
        else { if(br) sub.push(br); (mt?mt.split(/\s*·\s*/).filter(Boolean):[]).forEach(function(t2){ if(sub.length<(br?3:2)&&!/^×\d/.test(t2)) sub.push(t2); }); } /* μάρκα + 2 στοιχεία (π.χ. «110 cm · Αεροβόλο»)· η γραμμή κόβεται με «…» */
        if(LM&&(LC().BIG[x.type]||x.type==='set')){ var lt=locTxt(itemLoc(x,LM),TE); if(lt) sub.splice(x.type==='set'?0:(br?1:0),0,lt); } /* m-tk-stock-c2a: θέση νωρίς στη γραμμή (κόβεται το τέλος) */
        var bq=bk&&x.type==='lure'?BQ(x):null, bn=bq?bq.n[bk]:x.qty, wq=bq?!!bq.chk[bk]:!!skWarn[x.id]; if(bq&&x.qty!=null){ var ot=Object.keys(bq.n).reduce(function(n,k){ return n+(k!==bk?bq.n[k]||0:0); },0); if(ot>0) sub.unshift('+'+pcS(r2(ot))+T(' σε άλλο κουτί',' in another box')); }
        if(c.f) sub.push('🐟 '+c.f);
        var qtx=(x.qty!=null&&x.type!=='set')?((x.type==='line'||x.type==='leader')?Lm(x.qty)+' '+Lu():(bq?bn:x.qty)+PCU):'', low=isLow(x);
        if(qtx&&!bq&&LM&&plF!=null&&!(bxMode&&boxSel)){ var pm=plPer(x,LM); if(pm){ var here=pm[plF==='-'?'-':plF]||0; if(here!==+x.qty) qtx=here+'/'+x.qty+PCU; } } /* ChatGPT P2: «4/7 τεμ.» όταν δεν είναι όλα σε αυτό το μέρος */
        var row=h('button',{class:'li tkli tkc64'+(lPick&&x.type==='lure'?' lmsel'+(lPick[x.id]?' lon':''):''),type:'button',role:lPick&&x.type==='lure'?'checkbox':null,'aria-checked':lPick&&x.type==='lure'?String(!!lPick[x.id]):null,onclick:function(){ if(row.dataset.lp){ delete row.dataset.lp; return; } if(lPick&&x.type==='lure'){ if(lPick[x.id]) delete lPick[x.id]; else lPick[x.id]=1; fill(); return; } form(x); }},
          ic,h('span',{class:'tx tkx'},tkMd(x,mdl),sub.length?h('small',{class:'tksub'+(warn&&warn.charAt(0)==='⚠'?' bad':''),text:sub.join(' · ')}):null),qtx?h('span',{class:'tkq'+(low||wq?' low':''),text:qtx+(wq?' ?':''),'aria-label':wq?qtx+T(', έλεγξε την ποσότητα',', check the quantity'):null}):null);
        if(countable(x)) B.longPress(row,function(){ if(bq){ if(bn>0) lostOne(x,B.tkStock.realBox(x,bk)); } else lostOne(x); });
        var m1=(!lPick&&countable(x)&&x.qty!=null)?h('button',{type:'button',class:'tkm1','aria-label':T('Χάθηκε ένα: ','Lost one: ')+(x.name||''),disabled:!(bn>0),text:'−1',onclick:function(){ minusOne([x],bq?bk:undefined); }}):null;
        l.append(B.swipeDel(h('div',{class:'tkliw'},row,m1),function(){ S().delUndo('tackle',x,T('Διαγράφηκε: ','Deleted: ')+(x.name||'')); })); });
      /* γραμμή μοντέλου με πολλά χρώματα: πάτημα → ποιο χρώμα· −1 → «ποιο;» */
      function groupRow(u,bk){ var QN=function(x){ return bk?BQ(x).n[bk]:x.qty; }, bko=0; if(bk) u.forEach(function(x){ var q0=BQ(x).n; Object.keys(q0).forEach(function(k){ if(k!==bk) bko+=q0[k]||0; }); }); var x0=u[0], nm=String(x0.name||'').split(' · ')[0], qs=u.filter(function(x){ return x.qty!=null; }), tot=qs.reduce(function(n,x){ return n+(+QN(x)||0); },0), here=bk?tot:qs.reduce(function(n,x){ return n+qHere(x,LM,bxMode&&boxSel); },0), qg=(here!==tot?here+'/':'')+tot+PCU, wr=qs.some(function(x){ return bk?BQ(x).chk[bk]:skWarn[x.id]; }), low=qs.some(isLow)||wr, f=0; u.forEach(function(x){ f+=catches(x,[]).f; });
        var ic=h('span',{class:'tkth'+(B.tkArt?' art':'')+' ty-lure',html:artHtml(x0)}), dots=h('span',{class:'tkdots'}); dots.setAttribute('aria-hidden','true'); u.forEach(function(x){ var hx=palHex(x); dots.append(h('span',{class:'tkdot',style:hx?{color:hx}:null,title:x.color||x.name||''},'●',x.qty!=null?h('i',{text:String(QN(x))}):null)); });
        var row=h('button',{type:'button',class:'li tkli tkc64 tkgrp1','aria-label':nm+', '+u.length+T(' καταχωρίσεις',' entries')+(qs.length?', '+T('σύνολο ','total ')+qg+(wr?T(', έλεγξε την ποσότητα',', check the quantity'):''):''),onclick:function(){ var sh, b=h('div',{class:'list'}); u.forEach(function(x){ var hx=palHex(x); b.append(h('button',{type:'button',class:'li tkwhich',onclick:function(){ sh.close(true); form(x); }},h('span',{class:'tkdot',style:hx?{color:hx}:null,text:'●','aria-hidden':'true'}),h('span',{class:'tx'},h('b',{text:x.name||'—'}),h('small',{text:(x.qty!=null?pcS(QN(x)):T('χωρίς ποσότητα','not tracked'))+(B.lureBox.key(x)?' · '+B.lureBox.label(B.lureBox.key(x),x):'')})),B.icon('chev'))); }); sh=B.sheet({title:nm,body:b}); }},
          ic,h('span',{class:'tx tkx'},h('b',{class:'tkmd',text:nm}),h('small',{class:'tksub'},h('span',{class:'tkents',text:entN(u.length)+': '}),dots,(function(){ var gw=[]; u.forEach(function(x){ if(Array.isArray(x.w)) x.w.forEach(function(g){ if(gw.indexOf(+g)<0) gw.push(+g); }); }); gw.sort(function(a,b){ return a-b; }); return gw.length>1?h('span',{class:'tkgw',text:' · '+(gw.length<=3?gw.map(W).join(' · '):W(gw[0])+'–'+W(gw[gw.length-1]))+' '+Wu()}):null; })(),bko>0?h('span',{text:' · +'+pcS(r2(bko))+T(' σε άλλο κουτί',' in another box')}):null,f?h('span',{text:' · 🐟 '+f}):null) /* m-tk-lurewt (ψαράς P1): τα βάρη της ομάδας */),qs.length?h('span',{class:'tkq'+(low?' low':''),text:qg+(wr?' ?':'')}):null);
        var m1=qs.some(function(x){ return countable(x); })?h('button',{type:'button',class:'tkm1','aria-label':T('Χάθηκε ένα: ','Lost one: ')+nm,disabled:!qs.some(function(x){ return QN(x)>0; }),text:'−1',onclick:function(){ minusOne(u,bk); }}):null;
        return h('div',{class:'tkliw'},row,m1); }
      out.push(l); }
    if(bxMode&&boxSel){ if(!a.length) out.push(h('div',{class:'card bxno',text:lArch||lTech?T('Τίποτα με αυτό το φίλτρο.','Nothing with this filter.'):T('Άδειο. Βάλε μέσα τεχνητά.','Empty. Add lures to it.')})); if(boxSel!=='~'&&!lPick&&!lArch) out.push(h('button',{type:'button',class:'btn pri full bxlu',text:'＋ '+T('Πρόσθεσε τεχνητό','Add a lure'),onclick:function(){ lureSheet(boxSel); }})); }
    if(lPick&&lm) out.push(pickBar());
    if(PB&&!a.length) out.push(emptyCard(PB));
    else if(!out.length&&!groups.mine&&!groups.rig) out.push(h('p',{class:'sub',style:{margin:'12px 4px'},text:T('Δεν βρέθηκε κάτι.','Nothing found.')}));
    /* nc252 1.14.252: αποθηκευμένες αρματωσιές (γραμμή με καλαμαριέρες) · μετονομασία και διαγραφή· φτιάχνονται από τη φόρμα ψαριού */
    if(groups.mine&&fType==='all'&&!bxMode){ out.push(h('h3',{class:'listh',text:T('Τα δικά σου','Yours')+' ('+groups.mine.length+')'})); var ml=h('div',{class:'list'});
      groups.mine.slice().sort(function(a,c){ return (c.star?1:0)-(a.star?1:0); }).forEach(function(r){ ml.append(h('button',{type:'button',class:'li',onclick:function(){ mineSheet(r); }},h('span',{class:'tx'},h('b',{text:(r.star?'★ ':'')+(r.name||'')}),h('small',{text:[r.tech,r.bait].filter(Boolean).join(' · ')})))); });
      out.push(ml); }
    var js0=fType==='all'&&!bxMode&&!q?jigStats():null; if(js0) out.push(js0);
    if(groups.rig&&fType==='all'&&!bxMode){ out.push(h('h3',{class:'listh',text:T('Αρματωσιές','Rigs')+' ('+groups.rig.length+')'})); var rl=h('div',{class:'list'});
      groups.rig.forEach(function(r){ var n=(r.jigs||[]).filter(Boolean).length, nf=S().raw('bites').filter(function(b){ return !b.deleted&&b.line&&b.line.rig===r.id; }).length; /* nc262: όχι σβησμένα */
        rl.append(h('button',{type:'button',class:'li',onclick:function(){ rigSheet(r); }},h('span',{class:'tx'},h('b',{text:r.name||T('Αρματωσιά','Rig')}),h('small',{text:n+T(' καλαμαριέρες',' jigs')+(r.k?' · '+r.k+' g':'')+(nf?' · 🐟 '+nf:'')})))); });
      out.push(rl); }
    box.replaceChildren.apply(box,out);
  }
  fill(); root.replaceChildren(page);
}

/* m-tk-stock-c2a: «Πού είναι» στη φόρμα μεγάλου κομματιού (γράφεται αμέσως, ξεχωριστά από την Αποθήκευση)· στο σετ μόνο ένδειξη, από καλάμι + μουλινέ */
function plRow(e){ if(!e||!LC()||!(LC().BIG[e.type]||e.type==='set')) return null; var w=h('div',{class:'list tkplform'});
  function mk(){ if(e.type==='set'){ var o=LC().of('tk',e.id), t=locTxt(o,tripEnd()); return h('div',{class:'li tkplrow ro'},h('span',{class:'tx'},h('b',{text:'📍 '+T('Πού είναι','Where is it')}),h('small',{text:(t?t.replace(/^📍 /,'')+' · ':'')+T('από καλάμι και μουλινέ','from rod and reel')}))); }
    return locBtn(e.name||tyN(e.type,true),'tk',e.id,function(){ w.replaceChildren(mk()); draw(); }); }
  w.append(mk(),e.type==='set'?null:h('small',{class:'sub tkplhint',text:T('Αλλάζει αμέσως, χωρίς Αποθήκευση.','Changes right away, no Save needed.')})); return w; }
/* ---------- φόρμα ---------- */
function fld(label,inp,hint){ return h('label',{class:'fld'},h('span',{text:label}),inp,hint?h('small',{text:hint}):null); }
function sel(opts,v){ var s=h('select',{class:'select'}); opts.forEach(function(o){ s.append(h('option',{value:o[0],text:o[1]})); }); s.value=v||''; return s; }
function form(it,opt){
  var e=it||null, m=byId(), td=today(); opt=opt||{}; var fromLib=false; /* m-tk-lib: το κομμάτι ήρθε από τη Βιβλιοθήκη → «Αποθήκευση & επόμενο» */
  var ty=sel(TY.map(function(t){ return [t[0],t[2]]; }),e?e.type||'other':(opt.type||(fType!=='all'?fType:(B.prof()==='spear'?'gun':'rod'))));
  var inp=function(v,ph,type){ return h('input',{type:type||'text',maxlength:'120',value:v==null?'':String(v),placeholder:ph||''}); };
  var nm=inp(e&&e.name,nmPh(e?e.type:'rod')), br=inp(e&&e.brand&&String(e.brand).trim().toLowerCase()!==String(e.name||'').trim().toLowerCase()?e.brand:''), brOld=!!br.value /* m-tk-fix 1: ένα πεδίο «Μοντέλο»· η μάρκα (από τη Βιβλιοθήκη) φαίνεται χωριστά μόνο σε παλιά κομμάτια με διαφορετικό όνομα και μάρκα */, sp=h('textarea',{rows:'1',class:'tkspt'}), nt=inp(e&&e.notes); /* fix-1214 2: μάρκα ίδια με το όνομα → κενή (όχι διπλό)· Χαρακτηριστικά σε πολλές γραμμές */
  sp.value=(e&&e.spec)||''; function spGrow(){ try{ sp.style.height='auto'; sp.style.height=Math.max(48,sp.scrollHeight+2)+'px'; }catch(x){} } sp.addEventListener('input',spGrow); setTimeout(spGrow,0);
  var qt=inp(e&&e.qty!=null?((e.type==='line'||e.type==='leader')?Lm(e.qty):e.qty):'','', 'number'); qt.min='0'; qt.inputMode='numeric';
  var wt=inp(e&&e.w?e.w.map(W).join(', '):'','20, 30, 40, 60'), co=inp(e&&e.color,T('π.χ. ροζ, μπλε/ασημί','e.g. pink, blue/silver')), hs=inp(e&&e.sz?e.sz.join(', '):'','1/0, 2/0, 4/0'), hc=inp(e&&e.cord,T('π.χ. PE 3 · 4 cm','e.g. PE 3 · 4 cm'));
  var sn=inp(e&&e.since,'','date'), sv=inp(e&&e.svc,'','date');
  /* B5: συντήρηση / αλλαγή ανά αριθμό ψαριών ή ώρες εξόδων (κενό = προεπιλογή: μουλινέ 50 ψάρια ή 90 μέρες, νήμα 100 ψάρια ή 180 μέρες, πετονιά 10 ψάρια ή 60 μέρες) */
  var miF=inp(e&&e.mi&&e.mi.f,T('π.χ. 50','e.g. 50'),'number'), miH=inp(e&&e.mi&&e.mi.h,T('π.χ. 100','e.g. 100'),'number'); miF.min=miH.min='1'; miF.inputMode=miH.inputMode='numeric';
  var kd=sel([['',T('— δεν ορίζω —','— not set —')]].concat(KINDS),e&&e.kind), ak=sel([['',T('— δεν ορίζω —','— not set —')]].concat(ACCK),e&&e.kind&&e.kind.indexOf('c:')!==0?e.kind:'');
  var rw=inp(e&&e.lw?fr(wr(e.lw)):'',T('π.χ. 150-250','e.g. 150-250')), rp=inp(e&&e.pe?fr(e.pe):'',T('π.χ. 2-3','e.g. 2-3')), rt=sel([['',T('— δεν ορίζω —','— not set —')]].concat(TECH.map(function(x){ return [x[0],x[1]]; })),e&&e.tech);
  var ha=sel([['',T('— δεν ορίζω —','— not set —')],['L',T('Αριστερό','Left-hand')],['R',T('Δεξί','Right-hand')]],e&&e.hand), dr=inp(e&&e.drag!=null?D(e.drag):'',T('π.χ. 10','e.g. 10')), cp=inp(e&&e.cap?pairStr(e.cap.map(function(c){ return [c[0],Lm(c[1])]; })):'',T('π.χ. 3-400, 4-300, 5-220','e.g. 3-400, 4-300, 5-220'));
  /* m-tk-form Β (brief §3.3): μήκος καλαμιού `len` (σε m· στην οθόνη m ή ft)· κενό → τίποτα δεν αποθηκεύεται, το placeholder δείχνει το μήκος των χαρακτηριστικών */
  var lenI=inp(e&&e.type==='rod'&&e.len>0?B.tkDec(String(Lr(e.len))):'',''); /* agent P1: μόνο το μήκος καλαμιού */
  function lenPh(){ var x=lenOf(sp.value); lenI.placeholder=x?B.tkDec(String(Lr(x)))+T(' (από τα χαρακτηριστικά)',' (from specs)'):(Ru()==='ft'?T('π.χ. 7','e.g. 7'):T('π.χ. 2,7','e.g. 2.7')); } lenPh(); /* agent P2: και όταν αλλάζει το είδος σε καλάμι */
  [rw,rp,dr,wt,lenI].forEach(function(x){ x.inputMode='decimal'; });
  /* m-tk-polish Α (v11 #15): βάρος ρίψης και PE σε δύο πεδία min–max· γράφουν στα ίδια rw/rp (ίδια αποθήκευση lw/pe). Το rw/rp αλλάζει μόνο όταν γράψεις, άρα παλιό καλάμι μένει ίδιο */
  function mm(src,ph){ var a=inp('',ph[0]), b=inp('',ph[1]); a.inputMode=b.inputMode='decimal'; a.setAttribute('aria-label',T('από','min')); b.setAttribute('aria-label',T('έως','max'));
    function split(){ var r=rng(src.value); a.value=r?B.tkDec(String(r[0])):''; b.value=r&&r[1]!==r[0]?B.tkDec(String(r[1])):''; src._s=src.value; }
    function join(){ var x=a.value.trim(), y=b.value.trim(); src.value=x&&y?x+'-'+y:(x||y); src._s=src.value; }
    a.addEventListener('input',join); b.addEventListener('input',join); split(); return {el:h('div',{class:'tkmm'},a,h('span',{class:'tkmmd','aria-hidden':'true',text:'–'}),b),sync:function(){ if(src.value!==src._s) split(); }}; }
  var rwM=mm(rw,[T('από','min'),T('έως','max')]), rpM=mm(rp,[T('από','min'),T('έως','max')]);
  var actV=e&&ACTS.indexOf(e.act)>=0?e.act:'', actChips=h('div',{class:'chips lchips tkact',role:'group','aria-label':T('Ισχύς καλαμιού','Power')});
  var LCK=['back','belly','cl','cl2','cloth','foil']; function lcGone(){ return !!e&&e.type==='lure'&&!!e.color&&!co.value.trim(); }
  /* m-tk-onepick: επεξεργασία, προαιρετικό που βγήκε χωρίς νέα επιλογή → φαίνεται πριν από την αποθήκευση και γυρίζει με ένα πάτημα */
  function outN(at,was,now,keep){ var n=at._out; if(!was||now||!e){ if(n) n.hidden=true; return; } if(!n){ n=at._out=h('p',{class:'sub tkout'}); } if(n.parentNode!==at.parentNode||n.previousSibling!==at) at.after(n); n.hidden=false; n.replaceChildren(h('span',{text:T('Βγαίνει: ','Will be removed: ')+was}),h('button',{type:'button',class:'linkbtn',text:T('Κράτα το','Keep it'),onclick:keep})); }
  function actPaint(){ oneChips(actChips,ACTS.map(function(a){ return [a,a]; }),function(){ return actV; },function(v){ actV=v; actPaint(); }); outN(actChips,e&&e.type==='rod'&&ACTS.indexOf(e.act)>=0?e.act:'',!!actV,function(){ actV=e.act; actPaint(); }); } actPaint();
  /* spear-f (★★ 19/12, Β7): όπλο = τύπος + μήκος, σημαδούρα = τύπος + σχοινί· κενό = δεν ορίζω */
  var gk=sel([['',T('— δεν ορίζω —','— not set —')]].concat(GUNK),e&&e.gk), gl=inp(e&&e.glen,T('π.χ. 90','e.g. 90'),'number'), fk=sel([['',T('— δεν ορίζω —','— not set —')]].concat(FLTK),e&&e.fk), fr2=inp(e&&e.frope,T('π.χ. 25','e.g. 25'),'number');
  /* m-tk-gear: στοιχεία εργαλείου (κενό = δεν γράφεται τίποτα) */
  var pLen=inp(e&&e.len>0&&isPG(e.type)?String(e.len):'',T('π.χ. 300','e.g. 300'),'number'), pMesh=inp(e&&e.mesh>0?B.tkDec(String(e.mesh)):'',T('π.χ. 22','e.g. 22')), pHt=inp(e&&e.ht>0?B.tkDec(String(e.ht)):'',T('π.χ. 1,8','e.g. 1.8')),
    pNk=sel([['',T('— δεν ορίζω —','— not set —')],['mono',T('Μονό','Single')],['tram',T('Μανωμένο','Trammel')]],e&&e.nk), pHooks=inp(e&&e.hooks>0?String(e.hooks):'',T('π.χ. 150','e.g. 150'),'number'), pHsz=inp(e&&e.hsz,T('π.χ. 7','e.g. 7')),
    pN=inp(e&&e.n>0?String(e.n):'',T('π.χ. 6','e.g. 6'),'number'), pTgt=inp(e&&e.tgt,T('π.χ. χταπόδι, σάλπες','e.g. octopus, salema')), pStar=h('input',{type:'checkbox'}); pStar.checked=!!(e&&e.star);
  [pLen,pHooks,pN].forEach(function(x){ x.min='1'; x.inputMode='numeric'; }); [pMesh,pHt].forEach(function(x){ x.inputMode='decimal'; });
  var i0g={mesh:pMesh.value,ht:pHt.value};
  gl.min='30'; gl.max='200'; fr2.min='1'; fr2.max='100'; gl.inputMode=fr2.inputMode='numeric';
  var wa=sel([['',T('— δεν ορίζω —','— not set —')],['sea',T('Μόνο θάλασσα','Sea only')],['fresh',T('Μόνο γλυκό νερό (λίμνη)','Fresh water only (lake)')]],e&&e.water);
  var i0={dr:dr.value,cp:cp.value,rw:rw.value,wt:wt.value,qt:qt.value,len:lenI.value};
  sp.addEventListener('input',lenPh);
  var lx=B.lureFields?B.lureFields(e,kd):null;
  var lx0=e&&e.type==='lure'&&lx?lx.read({kind:e.kind}):{}; /* m-tk-onepick: ό,τι συμπλήρωσε μόνη της η φόρμα από το χρώμα */
  var colBox=h('div',{class:'tkcols',hidden:true}); /* 1.14.115: χρώματα του μοντέλου της βιβλιοθήκης */ /* Φάση 1 τεχνητών: πεδία ανά τύπο (lure.js) */
  /* σετ */
  var mem={}, memBox=h('div',{class:'bform'}), memObj=e?setMem(e,m):[];
  [['rod',T('Καλάμι','Rod')],['reel',T('Μουλινέ','Reel')],['line',T('Νήμα','Main line')],['leader',T('Πετονιά (leader)','Leader')]].forEach(function(t){
    var o=[['',t[0]==='rod'?T('— διάλεξε —','— choose —'):T('— κανένα —','— none —')]].concat(items().filter(function(x){ return x.type===t[0]; }).sort(function(a,b){ return (a.name||'').localeCompare(b.name||''); }).map(function(x){ return [x.id,x.name||'—']; }));
    var cur=memObj.filter(function(x){ return x.type===t[0]; })[0]; mem[t[0]]=sel(o,cur?cur.id:''); memBox.append(fld(t[1],mem[t[0]])); mem[t[0]].addEventListener('change',chk); });
  var tkSel=sel([['',T('Αυτόματα (από το καλάμι)','Automatic (from the rod)')]].concat(B.tackleMatch?B.tackleMatch.ORDER.map(function(k){ return [k,B.tackleMatch.WIN[k].n]; }):[]),e&&e.type==='set'?e.tech:''); tkSel.addEventListener('change',chk);
  if(B.tackleMatch) memBox.append(fld(T('Τεχνική σετ','Set technique'),tkSel));
  /* m-tripstart-gear (brief c2): τεχνικές της Έναρξης για το σετ (μία ή περισσότερες)· με αυτές η Έναρξη τσεκάρει μόνη της το σετ όταν διαλέγεις ζευγάρι.
     Προαιρετικό· τα αποθηκευμένα σετ δεν παίρνουν τεχνική μαντεύοντας (μόνο η ρητή «Τεχνική σετ» αντιστοιχίζεται, B.setTechs). */
  var tsOn=(e&&e.type==='set'&&Array.isArray(e.techs)?e.techs:(e&&e.type==='set'&&Array.isArray(e.techs0)?e.techs0:[])).slice(), /* ChatGPT 21:42: ξετσεκάρισμα σταματά την αυτόματη επιλογή χωρίς να χάνονται οι τεχνικές (techs0) */ tsRow=h('div',{class:'chips sm tktechs',role:'group','aria-label':T('Τεχνικές στην Έναρξη','Techniques at trip start')});
  var TSO=['troll','vert','deep','jig','squid','cast','bottom','octo'];
  function tsDraw(){ tsRow.replaceChildren.apply(tsRow,TSO.map(function(k){ var on=tsOn.indexOf(k)>=0; return h('button',{type:'button',class:'chip sm','aria-pressed':String(on),text:(on?'✓ ':'')+(B.lureTripTech?B.lureTripTech.name(k):k),onclick:function(){ if(feI===tsAuto) feClr(); tsOn=on?tsOn.filter(function(x){ return x!==k; }):tsOn.concat([k]); tsDraw(); }}); })); }
  /* m-tk-fix 7 (brief §1.7): αντί για το ασαφές κείμενο, ένα «☑ Αυτόματα στην Έναρξη εξόδου»· οι τεχνικές φαίνονται μόνο όταν είναι τσεκαρισμένο.
     Ίδια αποθήκευση (techs)· ξετσεκαρισμένο = χωρίς techs. */
  var tsAuto=h('input',{type:'checkbox',class:'tkauto'}); tsAuto.checked=!!(e&&e.type==='set'&&Array.isArray(e.techs)&&e.techs.length);
  var tsHint=h('small',{class:'sub',text:T('Διάλεξε τις τεχνικές: η Έναρξη τσεκάρει το σετ όταν ψαρεύεις με αυτές.','Pick the techniques: trip start ticks the set when you fish with them.')}), tsWrap=h('div',{class:'tkautow',hidden:!tsAuto.checked},tsRow,tsHint);
  tsAuto.addEventListener('change',function(){ tsWrap.hidden=!tsAuto.checked; });
  tsDraw(); memBox.append(h('div',{class:'fld tkautof'},h('label',{class:'tkautol'},tsAuto,h('span',{text:T('Αυτόματη επιλογή στην έναρξη εξόδου','Pick automatically at trip start')})),tsWrap));
  var chkOut=h('div',{class:'tkmatchw'}); memBox.append(chkOut,h('small',{class:'sub',text:T('Το σετ παίρνει το όνομα του καλαμιού, αν δεν γράψεις άλλο. Πρόσθεσε πρώτα καλάμια, μουλινέδες και νήματα.','The set takes the rod name unless you type another. Add rods, reels and lines first.')}));
  function chk(){ var mm=byId(), cpx=match(mm[mem.rod.value],mm[mem.reel.value],mm[mem.line.value],mm[mem.leader.value],tkSel.value), mb=matchBox(cpx); chkOut.replaceChildren(); if(mb.childNodes.length) chkOut.append(mb); } /* m-tk-fix 4: άδειο = τίποτα */
  /* φωτογραφία */
  var libI=(e&&libImg(e))?e.img:null, libI0=libI; /* φωτογραφία βιβλιοθήκης (DTD) του μοντέλου που διάλεξε ο χρήστης */
  var gBase='', gTxt='', gClean=true, gOn=false, gT=0, gKind=false, gN=0, gSh=null, gPass=false; function gChk(){ if(gOn){ clearTimeout(gT); gT=setTimeout(function(){ gClean=false; gT=0; },0); } } /* m-tk-formsafe */
  var newBlob=null, rmPh=false, pv=h('img',{class:'tkimg',alt:'',hidden:true}), rmB=h('button',{type:'button',class:'btn sm',text:T('Αφαίρεση','Remove'),hidden:true,onclick:function(){ newBlob=null; rmPh=true; pv.hidden=true; rmB.hidden=true; }});
  function picker(label,cap){ var i=h('input',{type:'file',accept:'image/*',hidden:true}); if(cap) i.setAttribute('capture','environment');
    i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f) return; S().resize(f).then(function(bl){ newBlob=bl; rmPh=false; pv.src=URL.createObjectURL(bl); pv.hidden=false; rmB.hidden=false; gChk(); }).catch(function(){ msg.textContent=T('Η φωτογραφία δεν διαβάστηκε.','Could not read the photo.'); }); i.value=''; });
    return h('label',{class:'btn sm'},label,i); }
  if(e&&e.photo) thumb(e.id).then(function(u){ if(u&&!newBlob){ pv.src=u; pv.hidden=false; rmB.hidden=false; } });
  var msg=h('p',{class:'sub',role:'status'}), err=h('p',{class:'err',role:'alert'});
  /* m-tk-accsave: το μήνυμα που σταματά την αποθήκευση φαίνεται πάντα· για πεδίο, ακριβώς από κάτω του (έξω από το label, για να μη γίνει μέρος του ονόματός του)· τα υπόλοιπα (err) στην μπάρα «Αποθήκευση» */
  var feI=null, feD=null, feEl=h('p',{class:'err tkferr',id:'tkferr'});
  function feClr(){ if(feI){ feI.removeAttribute('aria-invalid'); if(feD) feI.setAttribute('aria-describedby',feD); else feI.removeAttribute('aria-describedby'); feI.classList.remove('tkbad'); feI=null; } feEl.remove(); }
  function fieldErr(lab,inp,txt){ feClr(); txt=txt||err.textContent; err.textContent=''; /* χωρίς txt: το μήνυμα του err κατεβαίνει κάτω από το πεδίο */ if(!moreOpen&&lab.closest('.tkfold')){ moreOpen=true; lvis(); } var at=lab.parentNode&&lab.parentNode.classList.contains('row2')?lab.parentNode:lab; feEl.textContent=txt; at.after(feEl);
    feI=inp; feD=inp.getAttribute('aria-describedby'); inp.classList.add('tkbad'); inp.setAttribute('aria-invalid','true'); inp.setAttribute('aria-describedby',(feD?feD+' ':'')+'tkferr'); try{ inp.focus({preventScroll:true}); at.scrollIntoView({block:'center'}); }catch(x){} }
  var feP=null; function pClr(){ if(!feP) return; feP.classList.remove('tkbadw'); feP=null; feClr(); } function pErr(box,pk,txt){ var i=pk._first()||pk; fieldErr(box,i,txt); i.classList.remove('tkbad'); pk.classList.add('tkbadw'); feP=pk; } /* λάθος είναι όλη η ομάδα, όχι το πρώτο πλακίδιο */
  /* 1.14.114: τα χαρακτηριστικά μένουν όπως γράφτηκαν (μετρικά από τη βιβλιοθήκη)· από κάτω, πώς δείχνονται στις μονάδες σου */
  var spU=h('small',{class:'sub tkspu',hidden:true}); function spPaint(){ try{ spGrow(); }catch(x){} var v=sp.value.trim(), c=v?B.tkUnits.specText(v,ty.value):''; spU.hidden=!c||c===v; spU.textContent=c&&c!==v?T('Στις μονάδες σου: ','In your units: ')+c:''; }
  sp.addEventListener('input',spPaint); ty.addEventListener('change',spPaint); setTimeout(spPaint,0);
  /* 29/11/2026 (Dinos): προτάσεις της βιβλιοθήκης σε δική μας λίστα ΚΑΤΩ από το «Όνομα» (το datalist του Android ανοίγει προς τα πάνω, πάνω από τον τίτλο).
     Ψάχνει μέσα στο όνομα (όχι μόνο στην αρχή), χωρίς τόνους· έως 8 προτάσεις· το πάτημα συμπληρώνει όπως πριν (change). */
  var sug=h('div',{class:'tksug',role:'listbox',hidden:true}), dl=null;
  function nS(x){ return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
  function showSug(){ if(pTy()){ sug.hidden=true; return; } var q=nS(nm.value.trim()); if(q.length<2){ sug.hidden=true; return; } var out=[];
    var im={}; libRows(ty.value).forEach(function(r){ if(out.length>=8||r[0]!==ty.value) return; var v=(r[1]+' '+r[2]).trim(); if(nS(v).indexOf(q)>=0&&out.indexOf(v)<0){ out.push(v); if(r[3]&&libImg(r[3])) im[v]=libImg(r[3]); } });
    sug.replaceChildren.apply(sug,out.map(function(v){ return h('button',{type:'button',role:'option',class:'tksgo'+(im[v]?' im':''),onmousedown:function(e){ e.preventDefault(); },onclick:function(){ nm.value=v; sug.hidden=true; nm.dispatchEvent(new Event('change',{bubbles:true})); }},im[v]?h('img',{src:im[v],alt:'',loading:'lazy'}):null,h('span',{text:v})); }));
    sug.hidden=!out.length||(out.length===1&&nS(out[0])===q); }
  function needLib(){ var k=ty.value; libK(k).then(function(){ if(ty.value===k&&document.activeElement===nm) showSug(); }); } needLib();
  nm.setAttribute('autocomplete','off'); nm.addEventListener('input',showSug); nm.addEventListener('focus',showSug); nm.addEventListener('blur',function(){ setTimeout(function(){ sug.hidden=true; },150); }); ty.addEventListener('change',function(){ sug.hidden=true; libI=null; needLib(); });
  /* 2/12/2026 (Dinos): ό,τι συμπλήρωσε η βιβλιοθήκη θυμάται την τιμή του· αν αλλάξεις/σβήσεις το μοντέλο, σβήνει ό,τι έμεινε ίδιο
     (όχι ό,τι διόρθωσες με το χέρι) και μετά μπαίνουν τα στοιχεία του νέου μοντέλου */
  var libRow=null, manual=false, coOther=false, coNone=false, coI=null; /* m-lure-form: η γραμμή της Βιβλιοθήκης που διάλεξες· manual = «Όχι αυτό; Διάλεξε άλλο»· coOther = «Άλλο χρώμα…» */
  var auto=[]; function unAuto(){ setTimeout(function(){ rwM.sync(); rpM.sync(); },0); /* agent P2: τα δύο πεδία min–max ακολουθούν το καθάρισμα */ auto.forEach(function(a){ if(a[0].value===a[1]){ a[0].value=''; if(a[0].tagName==='SELECT') try{ a[0].dispatchEvent(new Event('change',{bubbles:true})); }catch(x){} } }); auto=[]; coNone=false; akS={}; colBox.replaceChildren(); colBox.hidden=true; msg.textContent=''; try{ spPaint(); }catch(x){} }
  nm.addEventListener('input',function(){ if(!nm.value.trim()&&auto.length){ unAuto(); libI=null; } });
  /* fixes-1206b (1.14.171, Dinos 21:36 «νήματα: από–έως lb», «τα στοιχεία δεν περνούν»): η βιβλιοθήκη έχει τη ΣΕΙΡΑ (π.χ. «PowerPro Super 8 Slick», σειρά · 8–80 lb)
     και χωριστά κάθε μέγεθος («… V2 20lb 274m»). Όταν διαλέγεις σειρά, ρωτά «Ποιο μέγεθος;» με τα μεγέθη της· το πάτημα γράφει το συγκεκριμένο (lb/PE/mm, μέτρα). */
  var varBox=h('div',{class:'tkvars',hidden:true});
  function isSeries(d){ return !!(d&&typeof d.spec==='string'&&/^(σειρά|series)(?![a-zα-ω])/i.test(d.spec.trim())); }
  function varsOf(r,rows){ var base=(r[1]+' '+r[2]).trim().toLowerCase()+' '; return rows.filter(function(x){ return x!==r&&x[0]===r[0]&&(x[1]+' '+x[2]).trim().toLowerCase().indexOf(base)===0; }); }
  function varPick(r,rows){ var vs=varsOf(r,rows); varBox.replaceChildren(); varBox.hidden=false;
    if(!vs.length){ /* m-tk-serhint (Dinos 24/12 05:40 «γιατί γράφει για PE στα αγκίστρια;»): το παράδειγμα PE / lb / m μόνο στα νήματα· όπου υπάρχουν κουμπιά μεγεθών / βαρών (αγκίστρι, βαρίδι, φελλός) καμία γραμμή */
      if(r[0]==='hook'||(r[0]==='acc'&&/^(sinker|float)$/.test((r[3]&&r[3].kind)||''))){ varBox.hidden=true; return; }
      varBox.append(h('small',{class:'sub',text:r[0]==='line'?T('Η βιβλιοθήκη έχει μόνο τη σειρά. Γράψε το δικό σου μέγεθος στα Χαρακτηριστικά (π.χ. PE 1,5 · 20 lb · 150 m).','The library only has the series. Type your size in Specs (e.g. PE 1.5 · 20 lb · 150 m).'):r[0]==='leader'?T('Η βιβλιοθήκη έχει μόνο τη σειρά. Γράψε το δικό σου μέγεθος στα Χαρακτηριστικά (π.χ. 0,40 mm · 20 lb · 50 m).','The library only has the series. Type your size in Specs (e.g. 0.40 mm · 20 lb · 50 m).'):T('Η βιβλιοθήκη έχει μόνο τη σειρά. Γράψε το δικό σου μέγεθος στα Χαρακτηριστικά.','The library only has the series. Type your size in Specs.')})); return; }
    varBox.append(h('small',{class:'sub',text:T('Ποιο μέγεθος έχεις; ','Which size do you have? ')+vs.length+T(' στη βιβλιοθήκη',' in the library')}));
    var g=h('div',{class:'tkvarg'}), base=(r[1]+' '+r[2]).trim(); varBox.append(g);
    vs.slice(0,120).forEach(function(x){ var full=(x[1]+' '+x[2]).trim(); g.append(h('button',{type:'button',class:'tkvar',text:full.slice(base.length).trim()||full,onclick:function(){ nm.value=full; nm.dispatchEvent(new Event('change',{bubbles:true})); }})); }); }
  nm.addEventListener('change',function(){ if(pTy()){ pNm=true; return; } /* m-tk-onepick: χωρίς Είδος δεν συμπληρώνει από το παλιό */ var v=nm.value.trim().toLowerCase(), rows=libRows(ty.value); if(auto.length) unAuto(); if(rows.length){ libI=null; libRow=null; } if(ty.value==='hook'&&hzF) hzLib(null); varBox.hidden=true; rows.some(function(r){ if(r[0]!==ty.value||(r[1]+' '+r[2]).trim().toLowerCase()!==v) return false; var d=r[3]||null; libRow=r; manual=false; if(isSeries(d)) varPick(r,rows); libI=d&&libImg(d)?d.img:null; if(!br.value){ br.value=(d&&d.model)||(r[1]+' '+r[2]).trim(); auto.push([br,br.value]); } /* 29/11: το model λείπει όταν είναι «μάρκα + όνομα» */
    if(d){ var did=false, set=function(x,val){ if(val!=null&&val!==''&&(!x.value||(x===ak&&pAk())||(x===kd&&pKd()))){ x.value=val; did=true; auto.push([x,x.value]); if(x.tagName==='SELECT') try{ x.dispatchEvent(new Event('change',{bubbles:true})); }catch(z){} } }; /* m-lure-form: το είδος από τη Βιβλιοθήκη μαζεύει το πλέγμα σε γραμμή (πριν έμενε ανοιχτό στο Jigs) */
      set(sp,d.spec); if(r[0]==='line'||r[0]==='leader') set(qt,d.qty!=null?Lm(d.qty):null); if(r[0]==='acc'){ set(ak,d.kind); if(awF) setTimeout(vis,0); } /* m-tk-leadwt (agent P1): τα κουμπιά βάρους από τη Βιβλιοθήκη και όταν το είδος υπήρχε ήδη */ if(r[0]==='lure'){ set(kd,d.kind); if(d.w) set(wt,d.w.length>1?'':d.w.map(W).join(', ')); /* m-tk-lurewt: πολλά βάρη = κουμπιά «Ποια βάρη έχεις;», όχι όλα στο πεδίο */ colPick(d); specFill(d.spec); }
      if(r[0]==='hook') hzLib(d.sz); /* m-tk-hooksz: τα μεγέθη του μοντέλου γίνονται κουμπιά, κανένα πατημένο (όχι «συμπληρώθηκαν») */ if(r[0]==='rod'){ set(rw,fr(wr(d.lw))); set(rp,fr(d.pe)); set(rt,d.tech); } if(r[0]==='reel'){ set(ha,d.hand); set(dr,d.drag!=null?D(d.drag):null); set(cp,pairStr((d.cap||[]).map(function(c){ return [c[0],Lm(c[1])]; }))); }
      try{ spPaint(); }catch(x){}
      if(did&&r[0]!=='lure') msg.textContent=T('Συμπληρώθηκαν τα στοιχεία του μοντέλου. Έλεγξέ τα πριν την αποθήκευση.','Model details filled in. Check them before saving.'); } /* ChatGPT P2: στο τεχνητό η κάρτα Βιβλιοθήκης το λέει ήδη */
    return true; }); });
  /* m-lure-form (Β): από το κείμενο της Βιβλιοθήκης, μόνο καθαρές τιμές στα πεδία του είδους (επίπλευση, μήκος σε cm)· ό,τι δεν είναι σίγουρο μένει στο κείμενο */
  function specFill(t){ if(!lx||!t) return; var segs=String(t).toLowerCase().split(/\s*·\s*/), g0=lx.el.querySelector('.lfg[data-g="plug"]'); if(!g0) return;
    var by=function(v){ return [].filter.call(g0.querySelectorAll('select'),function(x){ return [].some.call(x.options,function(op){ return op.value===v; }); })[0]; };
    var bu=segs.indexOf('suspending')>=0?'susp':segs.indexOf('floating')>=0?'float':segs.indexOf('sinking')>=0?'sink':'', bs=bu?by(bu):null; if(bs&&!bs.value){ bs.value=bu; auto.push([bs,bu]); }
    var mm=null; segs.forEach(function(x){ var m=/^(\d+(?:[.,]\d+)?)\s*mm$/.exec(x.trim()); if(m&&mm==null) mm=parseFloat(m[1].replace(',','.')); });
    var li=g0.querySelector('input[placeholder="cm"]'); if(li&&mm>0&&!li.value){ li.value=String(rnd(mm/10,1)); auto.push([li,li.value]); } }
  /* m-tk-form (brief §3.3): χωρίς χρώματα μοντέλου → 6 βασικά χρώματα + «Άλλο» σε μία σειρά (όχι σκέτο πεδίο κειμένου) */
  function genCols(){ var P=(B.lure&&B.lure.PAL)||[], c0=co.value.trim().toLowerCase(); colBox.replaceChildren(); var row=h('div',{class:'tkcolg tkcolgen'}), hit=false, cl=[];
    colBox.append(h('small',{class:'sub',text:T('Χρώμα · πάτα ένα','Colour · tap one')}),row);
    var SIX=['pink','orange','red','chart','white','black']; P.filter(function(p){ return SIX.indexOf(p[0])>=0; }).forEach(function(p){ var on=!!c0&&c0===String(p[1]).toLowerCase(); if(on) hit=true; /* agent P2: μόνο ακριβές ταίριασμα· αλλιώς φαίνεται το κείμενο */ var b=h('button',{type:'button',class:'tkcol','aria-pressed':String(on),title:p[1],onclick:function(){ coOther=false; co.value=p[1]; [].forEach.call(row.children,function(y){ y.setAttribute('aria-pressed',String(y===b)); }); try{ co.dispatchEvent(new Event('input',{bubbles:true})); }catch(z){} }},
      h('span',{class:'tkcolsw','aria-hidden':'true',style:{background:p[2]}}),h('small',{text:p[1]})); cl.push(b); });
    var ox=h('button',{type:'button',class:'tkcol tkcolx','aria-pressed':'false',onclick:function(){ coOther=true; [].forEach.call(row.children,function(y){ y.setAttribute('aria-pressed','false'); }); this.setAttribute('aria-pressed','true'); co.value=''; lvis(); try{ co.focus(); }catch(z){} }},h('span',{class:'tkcolsw','aria-hidden':'true',text:'+'}),h('small',{text:T('Άλλο…','Other…')}));
    if(c0&&!hit){ coOther=true; ox.setAttribute('aria-pressed','true'); } row.append(ox,noCol(row)); cl.forEach(function(b){ row.append(b); }); colBox.hidden=false; } /* m-tk-polish-e (agent P3): «Άλλο…»/«Κανένα» πρώτα και στο DOM → το Tab ακολουθεί ό,τι βλέπεις */
  /* m-tk-polish Β (v11 #12): «Χωρίς χρώμα» — καθαρίζει το χρώμα (κενό = όπως πριν) */
  function noCol(row,cb){ var nb=h('button',{type:'button',class:'tkcol tknocol','aria-pressed':String(coNone),title:T('Χωρίς χρώμα','No colour'),onclick:function(){ coOther=false; coNone=true; co.value=''; if(cb) cb(); [].forEach.call(row.children,function(y){ y.setAttribute('aria-pressed','false'); }); this.setAttribute('aria-pressed','true'); try{ co.dispatchEvent(new Event('input',{bubbles:true})); }catch(z){} lvis(); }},h('span',{class:'tkcolsw','aria-hidden':'true',text:'∅'}),h('small',{text:T('Κανένα','None')})); row.addEventListener('click',function(ev){ var c=ev.target.closest&&ev.target.closest('.tkcol'); if(c&&c!==nb) nb.setAttribute('aria-pressed','false'); }); /* m-tk-polish-c (ChatGPT P2): στην ίδια σειρά με τα χρώματα */ co.__nb=nb; if(!co.__nbL){ co.__nbL=1; co.addEventListener('input',function(){ if(co.value.trim()&&co.__nb) co.__nb.setAttribute('aria-pressed','false'); }); } /* agent P3: ένας listener, όχι ένας ανά ξαναχτίσιμο */ return nb; } /* ✓ μόνο σε ένα: χρώμα ή «Χωρίς χρώμα» */
  /* m-tk-onepick: διαλεγμένο χρώμα → μία γραμμή, το πλέγμα κρύβεται· ξανά → κανένα διαλεγμένο, όλα πάλι */
  var coGate=oneGate(); function colFold(){ var g=colBox.querySelector('.tkcolg'), r0=colBox.querySelector('.tkcr'), foc=!!(r0&&r0.contains(document.activeElement))||!!(g&&g.contains(document.activeElement)); [].forEach.call(colBox.querySelectorAll('.tkcr,.tkcrt'),function(x){ x.remove(); }); if(!g) return; if(co.value.trim()||coOther) coNone=false;
    var tl=[].slice.call(g.children), on=coOther?g.querySelector('.tkcolx'):coNone?g.querySelector('.tknocol'):co.value.trim()?tl.filter(function(y){ return y.title===co.value&&!y.classList.contains('tknocol'); })[0]||tl.filter(function(y){ return y.getAttribute('aria-pressed')==='true'&&!y.classList.contains('tknocol'); })[0]:null, sm=colBox.querySelector(':scope > small');
    g.hidden=!!on; if(sm) sm.hidden=!!on; if(!on){ if(e&&e.type==='lure'&&e.color) outN(g,e.color,false,function(){ colBack({v:e.color,o:false,n:false,i:libI0}); }); return; } if(g._out) g._out.hidden=true;
    var lb=coOther?(co.value.trim()||T('Άλλο χρώμα','Other colour')):coNone?T('Χωρίς χρώμα','No colour'):co.value.trim(), ic=on.firstElementChild?on.firstElementChild.cloneNode(true):null, was={v:co.value,o:coOther,n:coNone,i:libI};
    var R=oneRow({label:lb,cls:'tkcr',node:ic?h('span',{class:'tkcri','aria-hidden':'true'},ic):null,tap:function(ev){ if(coGate.hit(ev)) return; coGate.mark(); colBack({v:'',o:false,n:false,i:coI}); oneFoc(g.querySelector('.tkcol')); oneOff(lb,function(){ if(document.body.contains(colBox)&&!co.value.trim()&&!coOther&&!coNone) colBack(was); },coGate); }}); g.before(h('small',{class:'sub tkcrt',text:T('Χρώμα','Colour')}),R); if(foc) oneFoc(R.querySelector('.tkpchg')); }
  function colBack(w){ co.value=w.v; coOther=w.o; coNone=w.n; if(!colBox.querySelector('.tkcolgen')) libI=w.i; [].forEach.call(colBox.querySelectorAll('.tkcolg .tkcol'),function(y){ y.setAttribute('aria-pressed',String(w.o?y.classList.contains('tkcolx'):w.n?y.classList.contains('tknocol'):!!w.v&&y.title===w.v)); }); try{ co.dispatchEvent(new Event('input',{bubbles:true})); }catch(z){} lvis(); upd(); }
  colBox.addEventListener('click',function(ev){ if(ev.target.closest&&ev.target.closest('.tkcol')){ if(coGate.hit(ev)){ ev.stopPropagation(); ev.preventDefault(); } else coGate.mark(); } },true);
  function colMine(d){ var c0=co.value, i0i=libI; colPick(d); libI=i0i; var t=[].filter.call(colBox.querySelectorAll('.tkcol'),function(y){ return !!c0.trim()&&!y.classList.contains('tknocol')&&y.title===c0; })[0]; /* m-tk-polish-d: κενό χρώμα δεν πατά το «Άλλο χρώμα…» (που δεν έχει title) */ if(t) t.setAttribute('aria-pressed','true'); else if(c0.trim()) coOther=true; } /* agent P1: χρώματα μοντέλου + το δικό σου πατημένο, από όπου κι αν φορτωθούν */
  function colPick(d){ var cs=colList(d), mI=d&&libImg(d)?d.img:null; /* agent P2: «Κανένα»/«Άλλο» → φωτογραφία του μοντέλου, όχι ενός χρώματος */ coI=mI; colBox.replaceChildren(); colBox.hidden=!cs.length; if(!cs.length) return;
    colBox.append(h('small',{class:'sub',text:T('Χρώματα του μοντέλου · πάτα το δικό σου','Colours of this model · tap yours')}));
    var row=h('div',{class:'tkcolg'}); colBox.append(row);
    cs.forEach(function(x){ var b=h('button',{type:'button',class:'tkcol','aria-pressed':'false','data-c':x.c,title:x.n,onclick:function(){ co.value=x.n; auto=auto.filter(function(a){ return a[0]!==co; }); auto.push([co,x.n]); if(x.img) libI=x.img; [].forEach.call(row.children,function(y){ y.setAttribute('aria-pressed',String(y===b)); }); try{ co.dispatchEvent(new Event('input',{bubbles:true})); }catch(z){} upd(); }},
      x.img?h('img',{src:'../img/tackle/'+x.img,alt:'',loading:'lazy'}):(function(){ var hx=mcHex(x.n); return hx!=='transparent'?h('span',{class:'tkcolsw tkcolsw-c','aria-hidden':'true',style:{background:hx}}):h('span',{class:'tkcolsw',text:x.c}); })(),h('small',{text:x.n})); row.append(b); }); /* ChatGPT P2 (polish-d): χωρίς φωτογραφία → κύκλος στο χρώμα, όχι γράμμα */
    /* m-lure-form (Γ): μόνο πλακίδια· το πεδίο κειμένου μόνο με «Άλλο χρώμα…» */
    row.append(h('button',{type:'button',class:'tkcol tkcolx','aria-pressed':'false',onclick:function(){ coOther=true; libI=mI; [].forEach.call(row.children,function(y){ y.setAttribute('aria-pressed','false'); }); co.value=''; lvis(); upd(); try{ co.focus(); }catch(z){} }},h('span',{class:'tkcolsw','aria-hidden':'true',text:'+'}),h('small',{text:T('Άλλο χρώμα…','Other colour…')}))); row.append(noCol(row,function(){ libI=mI; upd(); })); } /* m-tk-polish-d: «Κανένα» και στα χρώματα του μοντέλου */
  var L={nm:fld(T('Μοντέλο','Model'),h('div',{class:'tksw'},nm,sug)), /* ChatGPT P2: μία επεξήγηση για τη Βιβλιοθήκη, αυτή κάτω από τα κουμπιά */br:fld(T('Μάρκα / μοντέλο','Brand / model'),br),sp:fld(T('Χαρακτηριστικά','Specs'),h('div',{},sp,spU)),
    rw:fld(T('Βάρος ρίψης (','Casting weight (')+Wu()+')',rwM.el),rp:fld(T('PE καλαμιού','Rod PE rating'),rpM.el),act:h('div',{class:'fld'},h('span',{text:T('Ισχύς καλαμιού','Power')}),actChips),rt:fld(T('Τεχνική','Technique'),rt),len:fld(T('Μήκος (','Length (')+Ru()+')',lenI),
    ha:fld(T('Χέρι μουλινέ','Reel handle'),ha),dr:fld(T('Drag max (','Max drag (')+Du()+')',dr),cp:fld(T('Χωρητικότητα: PE-','Capacity: PE-')+(Lu()==='yd'?T('γιάρδες','yards'):T('μέτρα','metres')),cp),sv:fld(T('Τελευταία συντήρηση','Last service'),sv),mi:fld(T('Υπενθύμιση κάθε (ψάρια / ώρες εξόδων)','Remind every (fish / trip hours)'),h('div',{class:'row2'},miF,miH),T('Κενό: η προεπιλογή. Οι ώρες μετρούν όλες τις εξόδους σου από την ημερομηνία.','Empty: the default. Hours count all your trips since the date.')),
    qt:fld(T('Ποσότητα','Quantity'),qt),kd:fld(T('Είδος τεχνητού','Lure kind'),kd),ak:fld(T('Είδος αξεσουάρ','Accessory kind'),ak),wt:fld(T('Διαθέσιμα βάρη (','Available weights (')+Wu()+T('), με κενό ανάμεσα','), with a space between'),wt),co:fld(T('Χρώμα','Colour'),co),
    hs:fld(T('Διαθέσιμα μεγέθη, με κόμμα','Available sizes, comma separated'),hs),hc:fld(T('Νήμα assist (προαιρετικό)','Assist cord (optional)'),hc),sn:fld(T('Τελευταία αλλαγή','Last changed'),sn),wa:fld(T('Νερό','Water'),wa),gk:fld(T('Τύπος ψαροντουφέκου','Speargun type'),gk),gl:fld(T('Μήκος όπλου (cm)','Gun length (cm)'),gl,T('Το μήκος της κάννης, π.χ. 75, 90, 110.','Barrel length, e.g. 75, 90, 110.')),fk:fld(T('Τύπος σημαδούρας','Float type'),fk),fr:fld(T('Σχοινί σημαδούρας (m)','Float line (m)'),fr2),nt:fld(T('Σημειώσεις','Notes'),nt),
    pl:fld(T('Μήκος (m)','Length (m)'),pLen),pm:fld(T('Μάτι (mm)','Mesh (mm)'),pMesh),ph:fld(T('Ύψος (m)','Height (m)'),pHt),pk:fld(T('Είδος διχτυού','Net type'),pNk),pho:fld(T('Αγκίστρια (πόσα)','Hooks (how many)'),pHooks),phs:fld(T('Νούμερο αγκιστριού','Hook size'),pHsz),pn:fld(T('Πόσα κομμάτια','How many pieces'),pN),pt:fld(T('Για τι ψάρι','For which fish'),pTgt),
    pst:h('label',{class:'fld tkpst'},h('span',{},pStar,' ',h('b',{text:'★ '}),T('Το συνηθισμένο μου (προεπιλογή στη ρίψη)','My usual (default when setting)')))};
  /* 1.14.115 (Dinos 1/12/2026): «Περιήγηση» της βιβλιοθήκης ανά κατηγορία με κάρτες (tackle-browse.js, φορτώνεται μόνο όταν πατηθεί)·
     το «Αυτό είναι» γράφει το όνομα και συμπληρώνει τη φόρμα ακριβώς όπως μια πρόταση κάτω από το Όνομα */
  var brw=h('button',{type:'button',class:'btn sm tkbrbtn',onclick:function(){ var k=ty.value; brw.disabled=true;
    Promise.all([B.tkBrowse?Promise.resolve():load('tackle-browse.js'),libK(k)]).then(function(){ brw.disabled=false; if(!B.tkBrowse||(LIBK.indexOf(k)>=0&&!libRows(k).length)){ B.toast(T('Δεν φόρτωσε. Έλεγξε τη σύνδεση.','Couldn’t load. Check your connection.')); return; } if(ty.value!==k) return; /* m-tk-sheets T6: μήνυμα όταν δεν φορτώνει */
      B.tkBrowse.open({type:k,typeName:tyN(k),rows:libRows(k),img:libImg,credit:libCredit,have:libHave(),resume:brw.__resume,art:function(t,kind,neutral){ return artOf(t,kind,neutral&&t==='lure'?['#8f9ba4','#dfe5e9']:null); } /* 4/12: ουδέτερο ασημί, όχι ψεύτικα χρώματα */,spec:function(v,t){ return elSpec(B.tkUnits.specText(v,t)); },q:brw.__q||'',
        pick:function(r){ if(pTy()) tyPick._reP(false); /* από την πάνω αναζήτηση, ίδιο είδος */ nm.value=(r[1]+' '+r[2]).trim(); sug.hidden=true; nm.dispatchEvent(new Event('change',{bubbles:true})); if(!e){ fromLib=true; nxVis(); } }}); brw.__resume=false; brw.__q=''; }); }},
    B.icon('search'),h('span',{class:'tkbrl',text:T('Βιβλιοθήκη','Library')}),h('span',{class:'tkbrn2 nodec',hidden:true})); /* m-tk-fix 7 (§3Β): κείμενο «Αναζήτηση στη Βιβλιοθήκη» και εικονίδιο αναζήτησης αντί για emoji· ο αριθμός μοντέλων μόνο στο aria-label */
  /* B5 (1.14.118): ανάγνωση ετικέτας/κουτιού με φωτογραφία (tklabel.js, φορτώνεται μόνο όταν πατηθεί· η φωτογραφία δεν ανεβαίνει) */
  var lbl=h('button',{type:'button',class:'btn sm tklblbtn',onclick:function(){ if(pTy()){ B.toast(T('Διάλεξε πρώτα είδος.','Pick a kind first.')); return; } var k=ty.value; lbl.disabled=true;
    Promise.all([B.tkLabel?Promise.resolve():load('tklabel.js'),libK(k)]).then(function(){ lbl.disabled=false; if(!B.tkLabel){ B.toast(T('Δεν φόρτωσε. Έλεγξε τη σύνδεση.','Couldn’t load. Check your connection.')); return; }
      return B.tkLabel.scan(libRows(k)).then(function(o){ if(!o) return; if(o.name){ nm.value=o.name; sug.hidden=true; nm.dispatchEvent(new Event('change',{bubbles:true})); }
        if(o.spec&&(!sp.value.trim()||o.part&&auto.some(function(a){ return a[0]===sp&&a[1]===sp.value; }))){ /* m-tk-formsafe T10: χωρίς ακριβές μοντέλο κερδίζει η ετικέτα ό,τι γέμισε η Βιβλιοθήκη, ποτέ ό,τι έγραψες εσύ */ sp.value=o.spec; try{ spPaint(); }catch(x){} } /* fix-1214 2: όχι το ίδιο κείμενο σε «Όνομα» και «Μάρκα / μοντέλο» */
        msg.textContent=o.part?T('Συμπληρώθηκαν από την ετικέτα, χωρίς ακριβές μοντέλο. Έλεγξε μοντέλο και μέγεθος.','Filled in from the label, without an exact model. Check the model and size.'):T('Συμπληρώθηκαν από την ετικέτα. Έλεγξέ τα πριν την αποθήκευση.','Filled in from the label. Check them before saving.'); }); }).catch(function(){ lbl.disabled=false; B.toast(T('Κάτι πήγε στραβά. Δοκίμασε ξανά.','Something went wrong. Try again.')); }); }},
    '📷 '+T('Ετικέτα','Label'));
  /* 4/12/2026 (Dinos): η βιβλιοθήκη είναι ο κύριος τρόπος· δύο ίσα κουμπιά αμέσως κάτω από το «Είδος», με τον αριθμό μοντέλων του είδους */
  var brwRow=h('div',{class:'tkbrw'},h('div',{class:'tkbrw2'},brw,lbl)); /* m-tk-form Β (ChatGPT P2): χωρίς επεξήγηση κάτω από Βιβλιοθήκη/Ετικέτα (≈40 px)· τα κουμπιά λένε τι κάνουν */
  /* m-tk-polish Α (v11 #8): «Αναζήτηση στη Βιβλιοθήκη» πάνω από τα είδη (νέο κομμάτι). Ψάχνει σε όλα τα είδη, διαλέγει αυτό με τα περισσότερα αποτελέσματα και ανοίγει τη Βιβλιοθήκη με το κείμενο */
  var tsq=h('input',{type:'search',maxlength:'60',enterkeyhint:'search',placeholder:T('π.χ. X-Rap 10, egi 3.0','e.g. X-Rap 10, egi 3.0'),'aria-label':T('Αναζήτηση στη Βιβλιοθήκη','Search the Library')}), tsMsg=h('small',{class:'sub',hidden:true,'aria-live':'polite'});
  function topGo(){ var qq=tsq.value.trim(); if(qq.length<2){ try{ tsq.focus(); }catch(x){} return; } tsq.disabled=true; tsMsg.textContent=T('Αναζήτηση…','Searching…'); tsMsg.hidden=false;
    Promise.all([B.tkBrowse?Promise.resolve():load('tackle-browse.js')].concat(LIBK.map(libK))).then(function(){ tsq.disabled=false; if(!B.tkBrowse) return; var best=null, bn=0;
      var hits=[]; LIBK.forEach(function(k){ var P=B.tkBrowse.parseQ(qq,k), n=0; libRows(k).forEach(function(r){ if(r[0]===k&&B.tkBrowse.matchQ(r,P)) n++; }); if(n) hits.push([k,n]); if(n>bn){ bn=n; best=k; } });
      if(!best){ tsMsg.replaceChildren(T('Δεν βρέθηκε στη Βιβλιοθήκη. Διάλεξε είδος και γράψε το μοντέλο.','Not found in the Library. Pick a kind and type the model.')); tsMsg.hidden=false; return; }
      if(hits.length>1){ hits.sort(function(x,y){ return y[1]-x[1]; }); tsMsg.replaceChildren(h('span',{text:T('Αποτελέσματα ανά είδος:','Results by kind:')}),h('span',{class:'tktsk'},hits.map(function(x){ return h('button',{type:'button',class:'chip tktsc',onclick:function(){ topOpen(x[0],qq); },text:tyName(x[0])+' · '+x[1]}); }))); tsMsg.hidden=false; return; } /* m-tk-polish-c (ChatGPT P2): σε πολλά είδη → διαλέγεις εσύ */
      tsMsg.hidden=true; topOpen(best,qq); },function(){ tsq.disabled=false; tsMsg.textContent=T('Η Βιβλιοθήκη δεν φόρτωσε. Δοκίμασε ξανά.','The Library did not load. Try again.'); tsMsg.hidden=false; }); }
  function topOpen(k,qq){ tsMsg.hidden=true; if(ty.value!==k){ ty.value=k; ty.dispatchEvent(new Event('change',{bubbles:true})); } brw.__q=qq; brw.click(); }
  function tyName(k){ var t=TY.filter(function(x){ return x[0]===k; })[0]; return t?t[1]:k; }
  tsq.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); topGo(); } });
  tsq.addEventListener('input',function(){ if(!tsq.disabled) tsMsg.hidden=true; }); /* agent P2: όχι παλιά chips με παλιό κείμενο */
  var topRow=e?null:h('div',{class:'fld tktop'},h('span',{text:T('Αναζήτηση στη Βιβλιοθήκη','Search the Library')}),h('div',{class:'tkbrw2'},h('div',{class:'search tktopq'},B.icon('search'),tsq),lbl),tsMsg,h('small',{class:'sub tktopor',text:T('ή γράψ\' το εσύ · διάλεξε είδος','or type it yourself · pick a kind')}));
  /* η «Ετικέτα» μετακινείται στο topRow (μία, πάνω) */
  function brwN(){ var k=ty.value, n=brw.querySelector('.tkbrn2'); if(!n) return; var c=libRows(k).length; n.textContent=c?' · '+c.toLocaleString(T('el-GR','en-GB')):''; brw.setAttribute('aria-label',T('Βιβλιοθήκη · αναζήτηση','Library · search')+(c?' · '+c+T(' μοντέλα',' models'):'')); } /* ChatGPT 21:42: σύντομο ορατό κείμενο + εικονίδιο αναζήτησης (όχι 2 γραμμές)· το aria-label ξεκινά με το ορατό κείμενο (WCAG 2.5.3) */
  ty.addEventListener('change',function(){ brwN(); libK(ty.value).then(brwN); fromLib=false; if(nxtB) nxVis(); }); libK(ty.value).then(brwN); /* agent P2: άλλο είδος → όχι «Αποθήκευση & επόμενο» */
  var phRow=h('div',{class:'fld'},h('span',{text:T('Φωτογραφία','Photo')}),pv,h('div',{class:'acts'},picker(T('Κάμερα','Camera'),true),picker(T('Συλλογή','Gallery'),false),rmB));
  /* m-tk-sinker (ChatGPT/agent P2): στο Βαρίδι / Φελλό το βάρος είναι το κύριο στοιχείο → πάνω από την Ποσότητα· αλλού μένει στη θέση του */
  var wtUp=false; function wtPlace(up){ if(up===wtUp||!L.qt.parentNode) return; if(up){ L.qt.parentNode.insertBefore(L.wt,L.qt); } else if(L.hc.parentNode){ L.hc.parentNode.insertBefore(L.wt,L.hc); } wtUp=up; }
  /* m-tk-onepick (Λ9): το «Είδος αξεσουάρ» ακριβώς κάτω από το «Είδος»· σχήμα και χρώμα μένουν στη θέση τους, πάνω από τα βάρη. Για τα άλλα είδη η σειρά δεν αλλάζει */
  function nmEmp(){ nm.placeholder=T('Κενό = «','Empty = “')+(acF&&acAt.parentNode?acAuto(acW()):acWord(ak.value,EN))+T('»','”'); } /* Λ3: ό,τι θα γραφτεί στ' αλήθεια */
  function akPlace(up){ if(!L.ak.parentNode||!tyF||!tyF.parentNode) return; if(up){ if(!acAt.parentNode) L.ak.before(acAt); if(tyF.nextSibling!==L.ak) tyF.after(L.ak); } else if(acAt.parentNode&&acAt.previousSibling!==L.ak) acAt.before(L.ak); }
  function vis(){ var v=ty.value, s=v==='set', ln=v==='line'||v==='leader';
    L.sp.hidden=s; L.br.hidden=s||!brOld; var nmH=L.nm.querySelector(':scope > small'); if(nmH) nmH.hidden=s||v==='set'; sp.placeholder=tyPh(v);
    L.qt.hidden=s||v==='rod'||v==='reel'; /* m-tk-fix 6: καλάμι και μουλινέ χωρίς Ποσότητα (η αποθηκευμένη τιμή μένει) */ qt.placeholder=ln?'':T('Κενό = δεν μετράω','Empty = not tracked') /* ChatGPT Β P2: χωρά στα 360 */; L.qt.firstChild.textContent=ln?(Lu()==='yd'?T('Γιάρδες (yd)','Yards (yd)'):T('Μέτρα (m)','Metres (m)')):T('Ποσότητα','Quantity');
    L.wt.hidden=!hasW(v,ak.value); L.co.hidden=L.kd.hidden=v!=='lure'; akPlace(v==='acc'); wtPlace(v==='acc'&&hasW(v,ak.value)); if(v==='acc') wt.placeholder=ak.value==='float'?'2, 3, 5':'20, 30, 40, 60'; if(v!=='lure') colBox.hidden=true; if(lx){ lx.el.hidden=v!=='lure'; lx.sync(); } L.ak.hidden=v!=='acc'; L.hs.hidden=true; L.hc.hidden=v!=='hook'; if(hzF){ hzF.hidden=v!=='hook'; if(v==='hook') L.qt.hidden=!e&&hzSel.length>0; } /* m-tk-hooksz: κουμπιά αντί για «Διαθέσιμα μεγέθη, με κόμμα» */ if(awF) awPaint(); /* m-tk-leadwt */ if(acF) acPaint(); /* m-tk-acccol */ L.sn.hidden=!ln; L.mi.hidden=!(ln||v==='reel'); L.sv.hidden=L.ha.hidden=L.dr.hidden=L.cp.hidden=v!=='reel'; L.rw.hidden=L.rp.hidden=L.rt.hidden=L.len.hidden=L.act.hidden=v!=='rod'; if(v==='rod'){ lenPh(); rwM.sync(); rpM.sync(); }
    var pg=isPG(v); L.pl.hidden=!(v==='net'||v==='ll'); L.pm.hidden=L.ph.hidden=L.pk.hidden=v!=='net'; L.pho.hidden=L.phs.hidden=v!=='ll'; L.pn.hidden=L.pt.hidden=v!=='trap'; L.pst.hidden=!pg; if(pg) L.qt.hidden=true;
    L.gk.hidden=L.gl.hidden=v!=='gun'; L.fk.hidden=L.fr.hidden=v!=='float';
    L.wa.hidden=s||SPEARTY.indexOf(v)>=0||pg; memBox.hidden=!s; brwRow.hidden=LIBK.indexOf(v)<0; if(s) chk(); nm.placeholder=s?T('Όνομα σετ (προαιρετικό)','Set name (optional)'):nmPh(v); L.nm.firstChild.textContent=s?T('Όνομα σετ','Set name'):pg?T('Όνομα','Name'):T('Μοντέλο','Model'); if(pg) nm.placeholder=T('π.χ. ','e.g. ')+tyN(v,true)+' 1';
    if(v==='acc'){ var aw=pAk()?'':acWord(ak.value,EN), ax={swivel:['Στριφτάρι Νο 6','Swivel No 6'],'snap':['Κλιπ Νο 2','Snap No 2'],ring:['Κρικάκι Νο 4','Split ring No 4']}[ak.value]; L.nm.firstChild.textContent=aw?T('Μοντέλο (προαιρετικό)','Model (optional)'):T('Μοντέλο ή περιγραφή','Model or description'); if(aw) nmEmp(); else if(ax) nm.placeholder=T('π.χ. ','e.g. ')+T(ax[0],ax[1]); } /* m-tk-accsave */ }
  ak.addEventListener('change',function(){ if(ak.value===akP) return; akW=!e&&!!ak._usr&&hasW('acc',akP)&&awSel.length===1; if(ak._usr) akS[akP]={v:shV,raw:shRaw,t:shIn.value,c:acS.c.slice(),g:acS.glow,x:awExtra.slice(),s:awSel.slice(),q:Object.assign({},awQ),m:Object.assign({},awMem),d:awTouched,mw:awMoreW,n:qt.value}; else akS={}; akP=ak.value; akIn=ak._usr?akS[akP]||null:null; }); /* m-tk-onepick: πριν αδειάσει οτιδήποτε */
  ty.addEventListener('change',function(){ vis(); }); ak.addEventListener('change',function(){ vis(); }); ak.addEventListener('change',function(){ if(akIn) akBack(); else if(akW&&!awOn()) qSet(null); akW=false; }); /* m-tk-sinker */ 
  if(e&&B.tkStock&&{lure:1,hook:1,acc:1}[e.type]&&e.qty!=null){ var SLq=B.tkStock.state(e); if(Object.keys(SLq.box).filter(function(k){ return SLq.box[k]>0; }).length>1){ var plq=isPlI(e); qt.readOnly=true; qt.setAttribute('aria-disabled','true'); qt.setAttribute('aria-describedby','tkqh'); L.qt.append(h('small',{class:'tkqhint',id:'tkqh',text:plq?T('Είναι σε περισσότερα μέρη. Άλλαξε την ποσότητα ανά μέρος, στο «Πόσα και πού».','It is in several places. Change the quantity by place, under “How many, where”.'):T('Είναι σε περισσότερα κουτιά. Άλλαξε την ποσότητα πιο κάτω, ανά κουτί.','It is in several boxes. Change the quantity below, by box.')})); } } /* m-tk-stock-b · c2d-a (agent P0): και αγκίστρια / αξεσουάρ σε πολλά μέρη */
  var quick=null; if(e){ var qa=[];
    if(e.type==='reel') qa.push(h('button',{class:'btn sm',type:'button',text:T('✔ Συντηρήθηκε σήμερα','✔ Serviced today'),onclick:function(){ put(Object.assign({},e,{svc:td})); sh.close(); draw(); B.toast(T('Καταγράφηκε.','Recorded.')); }}));
    if(e.type==='line'||e.type==='leader') qa.push(h('button',{class:'btn sm',type:'button',text:T('✔ Το άλλαξα σήμερα','✔ Changed today'),onclick:function(){ put(Object.assign({},e,{since:td})); sh.close(); draw(); B.toast(T('Καταγράφηκε.','Recorded.')); }}));
    if(countable(e)&&e.qty>0) qa.push(h('button',{class:'btn sm',type:'button',text:T('Χάθηκε ένα (−1)','Lost one (−1)'),onclick:function(){ sh.close(); lostOne(byId()[e.id]||e); } /* m-tk-stock-b: ίδια ροή με το −1 της λίστας («Από ποιο κουτί;» όταν χρειάζεται) */})); /* m-tk-fix 8: και εδώ Αναίρεση με διαφορά */
    var c=catches(e,setMem(e,m)), info=[]; if(c.f) info.push(T('Ψάρια με αυτό: ','Catches with it: ')+c.f+(c.kg?' · '+B.num(c.kg,1)+' kg':'')); if(e.lost) info.push(T('Χάθηκαν: ','Lost: ')+e.lost);
    if(e.since&&(e.type==='line'||e.type==='leader')) info.push(T('Από την αλλαγή: ','Since change: ')+days(e.since,td)+T(' ημέρες',' days')); if(e.svc&&e.type==='reel') info.push(T('Συντήρηση πριν ','Serviced ')+days(e.svc,td)+T(' ημέρες',' days ago')+' · '+fishWith(e.id,e.svc)+T(' ψάρια',' fish')+' · '+hrsSince(e.svc)+T(' ώρες εξόδων',' trip hours'));
    var skb=skBlock(e,function(){ sh.close(); }); /* m-tk-stock-b */
    if(qa.length||info.length||skb) quick=h('div',{class:'card',style:{margin:'0'}},info.length?h('p',{class:'sub',style:{margin:'0 0 8px'},text:info.join(' · ')}):null,qa.length?h('div',{class:'acts'},qa):null,skb); }
  /* πλέγματα επιλογής με τα σχέδια (το select μένει κρυφό: ίδια λογική και αποθήκευση) */
  var spearNow=B.prof()==='spear'||SPEARTY.indexOf(ty.value)>=0, TYF=TY.filter(function(t){ return SPEARTY.indexOf(t[0])<0; }), TYS=TY.filter(function(t){ return SPEARTY.indexOf(t[0])>=0; });
  ty._one={onp:pnd,coll:!!opt.type||(!e&&fType!=='all'),none:!e&&!opt.type&&fType==='all'}; /* από «Όλα»: κανένα είδος διαλεγμένο από πριν (ψαράς, ChatGPT P1)· */ /* «＋» μέσα από καρτέλα είδους: το είδος είναι ήδη διαλεγμένο */ kd._one={own:ownK('lure',KINDS),onp:pnd}; ak._one={own:ownK('acc',ACCK),onp:pnd}; /* m-tk-onepick */
  var tyPick=pickGrid(ty,(spearNow?TYS.concat(TYF):TYF).map(function(t){ return [t[0],t[2].replace(/ \(leader\)/,'')]; }),function(k){ return (B.tkKindArt&&B.tkKindArt(k))||PGI[k]||artOf(k,k==='lure'?'minnow':'',null); },spearNow?null:{label:T('Ψαροντούφεκο','Spearfishing'),art:(B.tkKindArt&&B.tkKindArt('gun'))||artOf('gun','',null),opts:TYS.map(function(t){ return [t[0],t[2]]; }),open:SPEARTY.indexOf(ty.value)>=0},null,!!e); /* m-lure-form: σε επεξεργασία το Είδος είναι μία γραμμή «… · Αλλαγή ›»· σε νέο κομμάτι ανοιχτό, και μαζεύει μόλις διαλέξεις */
  /* m-tk-gear: τα πλακίδια Δίχτυ · Παραγάδι · Κλουβί είναι πλέον κανονικά είδη (TY) και ανοίγουν τη φόρμα του εργαλείου, όχι τις ρίψεις */
  /* σύντομα ονόματα στα πλακίδια (το πλήρες όνομα μένει στη λίστα, στις κάρτες και στο title του πλακιδίου): B.tackleKindShort στο tackle-core.js */
  /* 4/12/2026 (Dinos): μέσα στην ομάδα αρκεί σύντομο όνομα σε μία γραμμή (το πλήρες μένει στο title/aria-label) */
  var KSH={jig:T('Μεταλλικό','Metal jig'),slow:'Slow pitch',micro:'Micro jig',troll:T('Πλάνο','Plug'),trsq:T('Σουπιά','Squid'),skirt:T('Χταποδάκι','Skirt'),feather:T('Φτερό','Feather'),egi:T('Καλαμαριέρα','Squid jig'),octo:T('Χταποδιέρα','Octopus jig')};
  var kdPick=pickGrid(kd,KINDS.map(function(k){ return [k[0],KSH[k[0]]||B.tackleKindShort(k[0]),k[1]]; }),function(k){ return artOf('lure',k,kd.value===k?curCols():null); },null,KGROUPS,null,e?null:T('Τι τεχνητό είναι;','What kind of lure?'),{rec:kindRec});
  var AKSH={swivel:T('Στριφτάρι','Swivel'),'snap':T('Κλιπ','Snap'),ring:T('Κρικάκι','Ring'),beads:T('Χάντρες','Beads'),led:T('Φωτάκι LED','LED light'),rig:T('Έτοιμο rig','Ready rig')}; /* m-tk-form Β (ChatGPT P2): σύντομα ονόματα στα πλακίδια· το πλήρες στο title· 'snap' με εισαγωγικά (έλεγχος στιγμιότυπου v1493) */
  var akPick=pickGrid(ak,ACCK.map(function(k){ return [k[0],AKSH[k[0]]||k[1],k[1]]; }),function(k){ return artOf('acc',k,null); },null,null,!!e);
  /* είδος δικό σου («c:…») ή νεότερης έκδοσης: φαίνεται με το όνομά του */
  function ownK(t,A){ if(!e||e.type!==t||!e.kind||A.some(function(k){ return k[0]===e.kind; })) return ''; return kname(e.kind)||String(e.kind); }
  tyPick.classList.add('tkkind'); kdPick.classList.add('tklk'); akPick.classList.add('tklk');
  L.kd.appendChild(kdPick); L.ak.appendChild(akPick);
  /* m-tk-onepick: «περιμένει επιλογή» στο Είδος / Είδος αξεσουάρ / Είδος τεχνητού. Όσα εξαρτώνται κρύβονται (CSS), δεν σβήνονται· η αποθήκευση κοιτά πρώτα τη σημαία */
  var pNm=false; function pTy(){ return !!tyPick._pend; } function pAk(){ return ty.value==='acc'&&!!(akPick&&akPick._pend); } function pKd(){ return ty.value==='lure'&&!!kdPick._pend; }
  function pnd(){ if(!f) return; pClr(); f.classList.toggle('pndty',pTy()); f.classList.toggle('pndak',pAk()); f.classList.toggle('pndkd',pKd()); if(sug) sug.hidden=true; if(!pTy()&&pNm){ pNm=false; nm.dispatchEvent(new Event('change',{bubbles:true})); } vis(); lvis(); upd(); }
  ty.addEventListener('change',function(){ pNm=false; setTimeout(pnd,0); });
  [ty,ak,kd].forEach(function(x){ x.addEventListener('change',function(){ pClr(); }); });
  /* αντίγραφο ανά είδος αξεσουάρ: Φελλός → Βαρίδι → Φελλός τα φέρνει όλα πίσω. Μόνο όταν το είδος το άλλαξες εσύ (όχι νέο μοντέλο Βιβλιοθήκης) */
  var akP=ak.value, akS={}, akIn=null, akW=false;
  function akBack(){ var s0=akIn; akIn=null; if(!s0) return; shV=s0.v; shRaw=s0.raw; shIn.value=s0.t; shOp=false; acS.c=s0.c.slice(); acS.glow=s0.g; acS.act=null; acS.open=false; awExtra=s0.x.slice(); awSel=s0.s.slice(); awQ=Object.assign({},s0.q); awMem=Object.assign({},s0.m); awTouched=s0.d; awMoreW=s0.mw; if(!qt.readOnly) qSet(s0.n===''?null:+s0.n); vis(); }
  /* m-tk-rowart: επεξεργασία με νέο χρώμα → η εικόνα δεν κρατά τα παλιά πεδία (πλάτη / κοιλιά…)· ίδιος κανόνας με την αποθήκευση («ξεδιαλεγμένο χρώμα») */
  function colRead(o){ try{ if(lx) lx.read(o); }catch(x){} if(e&&e.type==='lure'&&e.color&&co.value.trim()!==String(e.color).trim()&&LCK.every(function(k){ return !o[k]||o[k]===(e[k]||lx0[k]); })){ LCK.forEach(function(k){ delete o[k]; }); o.color=co.value.trim(); } return o; }
  function curCols(){ return artCols(colRead({type:'lure',kind:kd.value,color:co.value})); }
  /* προεπισκόπηση: χωρίς φωτογραφία, το σχέδιο με τα χρώματα που γράφει ο χρήστης */
  var prev=h('span',{class:'tkprev art'});
  function upd(){ var v=ty.value, o={type:v,kind:v==='acc'?ak.value:kd.value,color:co.value}; if(v==='lure') colRead(o);
    var li=libImg({img:libI}); if(li&&v!=='set'){ prev.className='tkprev lib'; prev.replaceChildren(h('img',{src:li,alt:''}),h('small',{text:T('Φωτογραφία: ','Photo: ')+libCredit({img:libI})})); } else { prev.className='tkprev art'; prev.innerHTML=artHtml(o); }
    prev.hidden=!pv.hidden||v==='set'||lcOn();
    if(v==='lure'){ var ah=artOf('lure',kd.value,artCols(o)); [].forEach.call(kdPick.querySelectorAll('.tkpk.on .tkpa,.tkpsel .tkpa'),function(t){ if(t._ah!==ah){ t._ah=ah; t.innerHTML=ah; } }); } } /* m-tk-rowart (Dinos 30/12): και η γραμμή «✓ … Αλλαγή» που φαίνεται, όχι μόνο το κρυμμένο πλακίδιο */
  phRow.insertBefore(prev,pv);
  /* ===== m-lure-form (Φ1, Dinos 17/12 19:08 · brief claude/alkyon-m-lure-form-brief-2026-12-17.md + Κ1.204) =====
     Μόνο για «Τεχνητό»: κάρτα (μάρκα, «Μοντέλο · Χρώμα», φωτογραφία, «Όχι αυτό; Διάλεξε άλλο»), γραμμές με «Αλλαγή ›»
     (Είδος τεχνητού, Κουτί, Μέγεθος, Χαρακτηριστικά), Τεχνικές (chips), Πόσα (−/+), χρώματα μόνο πλακίδια. Τίποτα υποχρεωτικό.
     Ίδια πεδία αποθήκευσης με πριν (spec, w, water, qty, kind, color, img): οι 5 που διαβάζουν το spec και όσοι διαβάζουν το w δεν αλλάζουν.
     Νέα πεδία: boxId (+ box με το όνομα, για τις παλιές εκδόσεις) και techs. */
  var LBX=B.lureBox, LTC=B.lureTech;
  function isLure(){ return ty.value==='lure'; }
  function libFull(r){ return r?(r[1]+' '+r[2]).trim():''; }
  function findLibRow(){ if(libRow||manual) return libRow; var want=[br.value,nm.value,e&&e.brand,e&&e.model].map(function(x){ return String(x||'').trim().toLowerCase(); }).filter(Boolean), rows=libRows('lure');
    for(var i=0;i<rows.length;i++){ if(rows[i][0]!=='lure') continue; var f0=libFull(rows[i]).toLowerCase(), w0=rows[i][3]&&rows[i][3].was; if(want.indexOf(f0)>=0||(w0&&want.indexOf(w0)>=0)){ libRow=rows[i]; break; } } /* m-tk-data: `was` = όνομα πριν από την ένωση μαρκών */ return libRow; }
  function lcOn(){ return isLure()&&!!libI&&!manual; }
  function curCo(){ return co.value.trim(); }
  /* όνομα «Μοντέλο · Χρώμα» (απόφαση Dinos 06:06)· μόνο όταν το όνομα είναι ακόμα αυτό της Βιβλιοθήκης ή το αυτόματο (δεν πατά όνομα που έγραψες) */
  function autoName(n){ var r=findLibRow(); if(!r) return null; var t=String(n||'').trim(), lo=t.toLowerCase(), base=String(r[2]).trim(); if(lo&&lo!==libFull(r).toLowerCase()&&lo!==base.toLowerCase()&&lo.indexOf(base.toLowerCase()+' · ')!==0) return null; var wsf=(t.match(LW_SUF)||[''])[0]; return base+(curCo()?' · '+curCo():'')+wsf; } /* m-tk-lurewt (agent P0): η αλλαγή χρώματος κρατά το « · 80 g» */
  function lrow(label,onTap,cls){ var v=h('span',{class:'lrv'}), bd=h('span',{class:'lrb',hidden:true}), b=h('button',{type:'button',class:'lrow'+(cls?' '+cls:''),'aria-expanded':'false',onclick:onTap},h('span',{class:'lrt'},h('span',{class:'lrl'},h('span',{text:label}),bd),v),h('span',{class:'lrc'},T('Αλλαγή','Change'),h('b',{'aria-hidden':'true',text:' ›'}))); b._v=v; b._b=bd; return b; }
  function badge(r,txt,cls){ r._b.textContent=txt||''; r._b.hidden=!txt; r._b.className='lrb'+(cls?' '+cls:''); }
  /* κάρτα */
  var lcImg=h('img',{alt:''}), lcTop=h('div',{class:'lctop'}), lcTi=h('div',{class:'lcti'}), lcSub=h('div',{class:'lcsub'});
  var lcard=h('div',{class:'lcard',hidden:true},h('div',{class:'lchd'},h('span',{class:'lcph'},lcImg),h('div',{class:'lctx'},lcTop,lcTi,lcSub)),
    h('button',{type:'button',class:'linkbtn lcpick',text:T('Όχι αυτό; Διάλεξε άλλο','Not this lure? Pick another'),onclick:function(){ manual=true; libRow=null; libI=null; unAuto(); nm.value=''; br.value=''; sp.value=''; lvis(); try{ upd(); }catch(x){} try{ nm.focus(); }catch(x){} }}));
  /* κουτί */
  var bxNew={}; /* κουτιά που φτιάχτηκαν ΣΕ ΑΥΤΗ τη φόρμα και δεν γράφτηκαν ακόμη (Dot 30/12 13:03): μόνο αυτά επιτρέπεται να λείπουν από τις εγγραφές */
  var bxPicked=e?LBX.key(e):opt.boxId||'', bxNames={}; if(!e&&opt.boxId&&opt.boxId.indexOf('c:')===0) bxNames[opt.boxId]=opt.boxN||''; if(bxPicked&&bxPicked.indexOf('c:')===0) bxNames[bxPicked]=e?e.box||'':opt.boxN||'';
  function bxCur(){ return bxPicked||(kd.value?LBX.auto(kd.value):''); }
  function bxLab(k){ if(!k) return ''; if(bxNames[k]) return bxNames[k]; var x=items().filter(function(y){ return y.type==='lure'&&LBX.key(y)===k; })[0]; return LBX.label(k,x); }
  var bxRow=lrow(T('Κουτί','Box'),function(){ boxSheet(); });
  function boxSheet(){ var sh2, list=h('div',{class:'lbxl',role:'radiogroup','aria-label':T('Κουτί','Box')}), nmI=h('input',{type:'text',maxlength:'40',placeholder:T('π.χ. Βαθιά Λάτσι','e.g. Deep reef'),'aria-label':T('Νέο κουτί','New box')});
    function lures(){ return items().filter(function(x){ return x.type==='lure'&&(!e||x.id!==e.id); }); }
    function paint(){ var cur=bxCur(), L0=LBX.list(lures()); if(cur&&!L0.some(function(b){ return b.k===cur; })) L0.push({k:cur,n:bxLab(cur),c:0,t:Date.now()});
      L0.sort(function(a,b){ return (b.t||0)-(a.t||0); }); /* τα πρόσφατα πρώτα (ψαράς 17/12)· τα έτοιμα χωρίς χρήση με τη σειρά τους */
      list.replaceChildren.apply(list,L0.map(function(b){ var on=b.k===cur, cust=b.k.indexOf('c:')===0, nmB=bxNames[b.k]||b.n;
        var pick=h('button',{type:'button',class:'lbxp',role:'radio','aria-checked':String(on),onclick:function(){ bxPicked=b.k; if(cust) bxNames[b.k]=nmB; sh2.close(); lvis(); }},h('b',{},on?h('span',{class:'lbxok','aria-hidden':'true',text:'✓ '}):null,nmB),h('small',{text:T('μέσα: ','inside: ')+b.c+' '+(b.c===1?T('τεχνητό','lure'):T('τεχνητά','lures'))}));
        var more=cust?h('button',{type:'button',class:'iconbtn lbxm','aria-label':T('Επιλογές κουτιού ','Box options ')+nmB,text:'⋯',onclick:function(){ boxMenu(b,nmB,paint,sh2); }}):null;
        return h('div',{class:'lbxr'+(on?' on':'')},pick,more); })); }
    var add=h('button',{type:'button',class:'btn',text:'+ '+T('Νέο κουτί','New box'),onclick:function(){ var n=nmI.value.trim(); if(!n){ try{ nmI.focus(); }catch(x){} return; }
      var ex=LBX.list(lures()).filter(function(b){ return String(bxNames[b.k]||b.n).trim().toLowerCase()===n.toLowerCase(); })[0]; /* «jigging» και «Jigging» = το ίδιο κουτί (ψαράς) */
      if(ex){ bxPicked=ex.k; } else { bxPicked='c:'+Date.now().toString(36); bxNew[bxPicked]=1; bxNames[bxPicked]=n.slice(0,40); } sh2.close(); lvis(); }});
    nmI.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); add.click(); } });
    var body=h('div',{class:'bform lbx'},h('div',{class:'lbxnew'},nmI,add),h('small',{class:'sub',text:T('Σε ποιο κουτί είναι αυτό το τεχνητό. Τα κουτιά τα διαλέγεις στην έναρξη εξόδου.','Which box this lure is in. You pick boxes when you start a trip.')}),list);
    paint(); sh2=B.sheet({title:T('Κουτί','Box'),body:body,stack:true}); }
  function boxMenu(b,nmB,repaint,sh2){ var body=h('div',{class:'bform'}), sh3, inp=h('input',{type:'text',maxlength:'40',value:nmB,'aria-label':T('Όνομα κουτιού','Box name')});
    function all(){ return items().filter(function(x){ return x.type==='lure'&&LBX.key(x)===b.k; }); }
    function redo(){ repaint(); lvis(); }
    /* σβήστηκε από άλλη συσκευή: φεύγει και από την επιλογή, αλλιώς η «Αποθήκευση» της φόρμας θα το ξανάφτιαχνε */
    function bad(r){ if(r.err==='nobox'){ if(bxPicked===b.k) bxPicked=''; delete bxNames[b.k]; } sh3.close(); redo(); bxFail(r,redo); }
    body.append(h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),inp),
      h('button',{type:'button',class:'btn pri full',text:T('Μετονομασία','Rename'),onclick:function(){ var n=inp.value.trim().slice(0,40), r; if(!n) return; r=B.lureBags.renameBox(b.k,n,{fresh:!!bxNew[b.k]}); if(!r.ok){ bad(r); return; } delete bxNew[b.k]; bxNames[b.k]=n; sh3.close(); redo(); B.toast(T('Το κουτί μετονομάστηκε.','Box renamed.')); }}),
      h('button',{type:'button',class:'btn full del',text:T('Διαγραφή κουτιού','Delete box'),onclick:function(){ var L1=all(); B.ask(T('Να διαγραφεί το κουτί «','Delete the box “')+nmB+T('»; Τα ',' ”? Its ')+L1.length+T(' τεχνητά του μένουν χωρίς κουτί.',' lures will have no box.'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(!y) return;
        var nw=!!bxNew[b.k], r=B.lureBags.dropAll(b.k,L1.map(function(x){ return x.id; }),{fresh:nw}), was=bxPicked===b.k; if(!r.ok){ bad(r); return; } sh3.close(); delete bxNew[b.k]; /* m-tk-stock-b: η ποσότητα του κουτιού βγαίνει «Χωρίς κουτί» · m-tk-fix 11: φεύγει και από τις τσάντες */
        if(was) bxPicked=''; delete bxNames[b.k]; redo(); B.toast(T('Το κουτί διαγράφηκε.','Box deleted.'),5000,{label:T('Αναίρεση','Undo'),fn:function(){ bxUndo(r.tk,function(u){ if(u===true){ if(nw) bxNew[b.k]=1; if(was&&!bxPicked){ bxPicked=b.k; bxNames[b.k]=nmB; } } redo(); }); }}); }); }}));
    sh3=B.sheet({title:nmB,body:body,stack:true}); }
  /* μέγεθος: τα αδέλφια του μοντέλου στη Βιβλιοθήκη (π.χ. Espetit Jerk SP 55 / 85 / 120) και τα βάρη του μοντέλου */
  function famOf(n){ return String(n||'').replace(/\s*\d+(?:[.,]\d+)?\s*(?:mm|cm|g|gr|in)?\s*$/i,'').trim().toLowerCase(); }
  function sibs(){ var r=findLibRow(); if(!r) return []; var f0=famOf(r[2]); if(!f0||f0===String(r[2]).trim().toLowerCase()) return []; return libRows('lure').filter(function(x){ return x[0]==='lure'&&x[1]===r[1]&&famOf(x[2])===f0; }); }
  function sizeTxt(d){ var base=(function(){ var sp0=String(d&&d.spec||sp.value||''); return sp0.split(/\s*·\s*/).filter(function(x){ return /^\d+(?:[.,]\d+)?\s*(mm|cm|g)$/i.test(x.trim()); }).slice(0,2).map(function(x){ return B.tkUnits.specText(x,'lure'); }).join(' · '); })(), pre=d&&d.se!=null?'#'+(+d.se).toFixed(1):'', ln=d&&d.l!=null&&!/mm|cm/.test(base)?B.tkUnits.specText(d.l+' mm','lure'):''; return [pre,base,ln].filter(Boolean).join(' · '); } /* m-tk-form: + #3.0 και μήκος από τη Βιβλιοθήκη (m-tk-data) */
  var szPanel=h('div',{class:'lpan',hidden:true}), szRow=lrow(T('Μέγεθος','Size'),function(){ szPanel.hidden=!szPanel.hidden; szRow.setAttribute('aria-expanded',String(!szPanel.hidden)); szPaint(); });
  function modelW(){ var r=findLibRow(), d=r&&r[3]; return d&&Array.isArray(d.w)?d.w:[]; }
  function szPaint(){ szPanel.replaceChildren(); var S0=sibs(), r=findLibRow(), base=r?famOf(r[2]):'', ws=modelW(); if(S0.length>1) szPanel.append(h('small',{class:'sub',text:T('Άλλο μέγεθος του ίδιου μοντέλου:','Another size of the same model:')}));
    if(S0.length>1){ var g1=h('div',{class:'chips lchips'}); S0.forEach(function(x){ var on=r&&x[2]===r[2], lab=String(x[2]).slice(base.length).trim()||x[2], st=sizeTxt(x[3]);
      g1.append(h('button',{type:'button',class:'chip','aria-pressed':String(!!on),onclick:function(){ if(on) return; var cn=curCo(); nm.value=libFull(x); nm.dispatchEvent(new Event('change',{bubbles:true}));
        if(cn) setTimeout(function(){ var t=[].filter.call(colBox.querySelectorAll('.tkcol'),function(y){ return y.title===cn; })[0]; if(t) t.click(); else msg.textContent=T('Το χρώμα «','The colour “')+cn+T('» δεν υπάρχει σε αυτό το μέγεθος. Διάλεξε άλλο.','” is not made in this size. Pick another.'); },0); setTimeout(lvis,0); }},h('b',{text:lab}),st?h('small',{text:' '+st}):null)); }); szPanel.append(g1); }
    /* m-tk-lurewt: τα βάρη του μοντέλου είναι πλέον στο «Ποια βάρη έχεις;» της φόρμας (ένα σημείο επιλογής) */
    if(!szPanel.firstChild) szPanel.append(h('small',{class:'sub',text:T('Το μοντέλο έχει ένα μέγεθος. Άλλαξέ το στα Χαρακτηριστικά.','This model has one size. Change it in Specs.')})); }
  /* χαρακτηριστικά: μία γραμμή· ανοίγει τα πεδία (κείμενο, πεδία ανά είδος, βάρη, νερό) */
  var spPanel=h('div',{class:'lpan lspp',hidden:true}), spRow=lrow(T('Χαρακτηριστικά','Specs'),function(){ spPanel.hidden=!spPanel.hidden; spRow.setAttribute('aria-expanded',String(!spPanel.hidden)); try{ spGrow(); }catch(x){} });
  var WA=[['sea',T('Θάλασσα','Sea')],['fresh',T('Γλυκό νερό','Fresh water')]], wch=h('div',{class:'chips lchips',role:'group','aria-label':T('Νερό','Water')});
  function wchPaint(){ oneChips(wch,WA,function(){ return wa.value; },function(v){ wa.value=v; wchPaint(); lvis(); }); var w0=WA.filter(function(o){ return e&&e.type==='lure'&&o[0]===e.water; })[0]; outN(wch,w0?w0[1]:'',!!wa.value,function(){ wa.value=e.water; wchPaint(); lvis(); }); } /* m-tk-fix 5: κενό όταν δεν διάλεξες (δεύτερο πάτημα το σβήνει) */
  var wchF=h('div',{class:'fld'},h('span',{text:T('Νερό','Water')}),wch);
  function libChanged(){ return auto.some(function(a){ return a[0].value!==a[1]&&a[0]!==co&&a[0]!==br; }); }
  var spReset=h('button',{type:'button',class:'linkbtn lreset',hidden:true,text:T('Επαναφορά','Reset'),onclick:function(){ auto.forEach(function(a){ if(a[0]===co||a[0]===br) return; a[0].value=a[1]; try{ a[0].dispatchEvent(new Event(a[0].tagName==='SELECT'?'change':'input',{bubbles:true})); }catch(x){} }); try{ spPaint(); }catch(x){} lvis(); }});
  var spHint=h('small',{class:'sub',text:T('Τα πεδία αλλάζουν ανά είδος τεχνητού.','Fields depend on the lure kind.')}); spPanel.append(h('div',{class:'lsph'},spHint,spReset));
  /* m-lure-hooks (Φ3, κριτική #6): αγκίστρια «από το εργοστάσιο» (Βιβλιοθήκη ή το πρώτο που έγραψες) και «τώρα» (αν τα άλλαξες) */
  var LH=B.lureHook, hkSel=e&&LH.clean(e.hk)?LH.clean(e.hk):null, hkB=h('span',{class:'lrb',hidden:true}), hkFac=h('small',{class:'sub lhkf'}), hkTy=h('div',{class:'chips lchips',role:'group','aria-label':T('Τύπος αγκιστριού','Hook type')}),
    hkNo=h('input',{type:'text',inputmode:'text',maxlength:'5',autocomplete:'off',placeholder:T('π.χ. 6 ή 1/0','e.g. 6 or 1/0'),'aria-label':T('Νούμερο αγκιστριού','Hook size')}), hkCn=h('div',{class:'chips lchips',role:'group','aria-label':T('Πόσα αγκίστρια','How many hooks')}), hkMsg=h('small',{class:'wn lhkm',hidden:true});
  function hkLib(){ var r=findLibRow(), p=r&&r[3]&&r[3].spec?LH.parse(r[3].spec):null; return p?p.hk:null; }
  function hkFac0(){ return hkLib()||(e&&LH.clean(e.hk0))||null; }
  function hkNow(){ return hkSel||hkFac0(); }
  function hkEdit(f){ var c=Object.assign({},hkNow()||{}); f(c); hkSel=c; /* m-tk-onepick: το πλήθος και το νούμερο μένουν όσο λείπει ο τύπος· καθαρίζει μόνο η αποθήκευση */ hkPaint(); lvis(); }
  var hkReset=h('button',{type:'button',class:'linkbtn lreset',hidden:true,text:T('Επαναφορά','Reset'),onclick:function(){ hkSel=null; hkMsg.hidden=true; hkPaint(); lvis(); }});
  function hkChanged(){ var f0=hkFac0(); return !!(f0&&hkSel&&!LH.eq(hkSel,f0)); }
  function hkPaint(){ var cur=hkNow()||{}, f0=hkFac0();
    hkFac.textContent=f0?T('Από το εργοστάσιο: ','As shipped: ')+LH.name(f0):T('Γράψε τα αγκίστρια που έχει. Αν τα αλλάξεις αργότερα, θα φαίνονται και τα αρχικά.','Enter the hooks it has. If you change them later, the originals stay visible.');
    oneChips(hkTy,LH.TYPES,function(){ return (hkNow()||{}).t||''; },function(v){ hkEdit(function(c){ if(v) c.t=v; else delete c.t; }); });
    if(document.activeElement!==hkNo) hkNo.value=cur.n||'';
    oneChips(hkCn,[1,2,3,4].map(function(n){ return [n,'× '+n]; }),function(){ return (hkNow()||{}).c||''; },function(v){ hkEdit(function(c){ if(v) c.c=v; else delete c.c; }); });
    var hw=!hkLib()&&e&&(LH.clean(e.hk)||LH.clean(e.hk0))||{}, hl=[]; if(!LH.clean(cur)) hl.push(LH.name(hw)); else { if(hw.t&&!cur.t) hl.push(LH.tName(hw.t)); if(hw.c&&!cur.c) hl.push('× '+hw.c); } outN(hkCn,hl.filter(Boolean).join(' · '),false,function(){ hkEdit(function(c){ ['t','n','c'].forEach(function(k){ if(hw[k]&&!c[k]) c[k]=hw[k]; }); }); });
    var lib=!!hkLib(), ch=hkChanged(); hkB.hidden=!f0; hkB.textContent=ch?T('Το άλλαξες','You changed it'):lib?T('Βιβλιοθήκη','Library'):T('Αρχικά','Original'); hkB.className='lrb'+(ch?' chg':' lib'); hkReset.hidden=!ch; }
  hkNo.addEventListener('input',function(){ var v=hkNo.value.trim(); if(v&&!LH.num(v)){ hkMsg.textContent=T('Νούμερο όπως 6, 2 ή 1/0.','A size like 6, 2 or 1/0.'); hkMsg.hidden=false; return; } hkMsg.hidden=true; hkEdit(function(c){ if(v) c.n=LH.num(v); else delete c.n; }); });
  var hkF=h('div',{class:'fld lhk'},h('span',{class:'lrl'},h('span',{text:T('Αγκίστρια','Hooks')}),hkB,hkReset),hkFac,h('small',{class:'sub',text:T('Τώρα','Now')}),hkTy,h('label',{class:'lhkn'},h('span',{text:T('Νούμερο #','Size #')}),hkNo),hkMsg,h('small',{class:'sub',text:T('Πόσα','How many')}),hkCn);
  /* τεχνικές */
  var tcSel=e&&Array.isArray(e.techs)?e.techs.slice():null, tcB=h('span',{class:'lrb',hidden:true}), tcChips=h('div',{class:'chips lchips',role:'group','aria-label':T('Τεχνικές','Techniques')});
  function tcCur(){ return tcSel||LTC.auto(kd.value); }
  function tcPaint(){ var c=tcCur(); tcChips.replaceChildren.apply(tcChips,LTC.LIST.map(function(t){ var on=c.indexOf(t[0])>=0; return h('button',{type:'button',class:'chip'+(on&&tcSel===null?' lsug':''),'aria-pressed':String(on),text:t[1],onclick:function(){ var a=tcCur().slice(), i=a.indexOf(t[0]); if(i>=0) a.splice(i,1); else a.push(t[0]); tcSel=a; tcPaint(); }}); }));
    tcB.hidden=!(tcSel===null&&c.length); tcB.textContent=T('Πρόταση','Suggested'); }
  var tcF=h('div',{class:'fld ltech'},h('span',{class:'lrl'},h('span',{text:T('Τεχνικές','Techniques')}),tcB),tcChips,h('small',{class:'sub',text:T('Σε τι το χρησιμοποιείς. Στην έναρξη εξόδου βγαίνουν πρώτα όσα ταιριάζουν στην τεχνική.','What you use it for. At trip start the ones that fit the technique come first.')}));
  /* m-lure-more (Dinos 17/12 22:07, κριτική #14): είδη-στόχοι του τεχνητού (έως 6, προαιρετικό)· όνομα + λατινικό */
  var tsp=e&&Array.isArray(e.tsp)?e.tsp.slice(0,6):[], tspChips=h('div',{class:'chips lchips',role:'group','aria-label':T('Είδη-στόχοι','Target species')});
  function tspPaint(){ tspChips.replaceChildren.apply(tspChips,tsp.map(function(x,i){ return h('button',{type:'button',class:'chip','aria-pressed':'true','aria-label':T('Αφαίρεση ','Remove ')+x.n,onclick:function(){ tsp.splice(i,1); tspPaint(); }},h('span',{text:x.n}),h('b',{'aria-hidden':'true',text:' ×'})); }).concat([h('button',{type:'button',class:'chip ltspadd',text:'+ '+T('Είδος','Species'),onclick:function(){
      if(tsp.length>=6){ B.toast(T('Έως 6 είδη.','Up to 6 species.'),2500); return; }
      var go=function(){ if(B.speciesPick) B.speciesPick(function(nm,sp){ var l=(sp&&sp.la)||''; if(tsp.some(function(y){ return (l&&y.l===l)||y.n===nm; })) return; tsp.push({n:String(nm).slice(0,40),l:l}); tspPaint(); }); };
      if(B.speciesPick) go(); else if(B.loadScripts) B.loadScripts(['datatools.js']).then(go,function(){}); }})])); }
  tspPaint();
  var tspF=h('div',{class:'fld ltsp'},h('span',{class:'lrl'},h('span',{text:T('Είδη-στόχοι','Target species')})),tspChips,h('small',{class:'sub',text:T('Προαιρετικό: για ποια ψάρια το χρησιμοποιείς.','Optional: which fish you use it for.')}));
  /* πόσα */
  var qv=h('b',{class:'lqv','aria-live':'polite'});
  /* m-tk-fix 6 (brief §1.6 + §3Β): κενό = «Χωρίς παρακολούθηση ποσότητας ›» (όχι «–» που μοιάζει με το κουμπί −)· πάτημα → 1 και «− n +», με «Χωρίς μέτρηση» για επιστροφή */
  var qOff=h('button',{type:'button',class:'lqoff',onclick:function(){ qSet(1); }},h('span',{text:T('Δεν μετράω ποσότητα','I don’t track quantity')}),h('b',{'aria-hidden':'true',text:' ›'}));
  var qNo=h('button',{type:'button',class:'linkbtn lqno',text:T('Χωρίς μέτρηση','Don’t track'),onclick:function(){ qSet(null); }});
  var qOn=h('div',{class:'lqb'},h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα λιγότερο','One less'),text:'−',onclick:function(){ qSet((+qt.value||0)-1); }}),qv,h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα ακόμα','One more'),text:'+',onclick:function(){ qSet((+qt.value||0)+1); }}));
  function qSet(n){ qt.value=n==null?'':String(Math.max(0,Math.min(999,n))); var off=qt.value===''; qv.textContent=off?'':qt.value; qv.setAttribute('aria-label',off?T('χωρίς παρακολούθηση','not tracked'):qt.value); qOff.hidden=!off; qOn.hidden=qNo.hidden=qLab.hidden=off; }
  var qLab=h('span',{text:T('Πόσα έχεις','How many')}), qtyRow=h('div',{class:'lqty'},qLab,qOff,qOn,qNo);
  /* m-tk-form (brief §3.3): «Ειδοποίηση όταν μείνουν» (lowAt, κενό = όπως πριν ≤ 2) και «Περισσότερα ▾» για το τεχνητό: τεχνικές, είδη-στόχοι, σημειώσεις, φωτογραφία, όριο.
     Νέο τεχνητό: κλειστό (η φόρμα χωρά σε μία οθόνη)· επεξεργασία: ανοιχτό, για να φαίνονται όσα έχεις γράψει. */
  var lowOld=!!e&&e.lowAt==null, lowIn=h('input',{type:'number',inputmode:'numeric',min:'0',max:'99',step:'1',placeholder:lowOld?'2':'—',value:e&&e.lowAt!=null&&+e.lowAt>=0?String(e.lowAt):''}), lowF=fld(T('Ειδοποίηση όταν μείνουν','Warn when down to'),lowIn,lowOld?T('Κενό = 2 (όπως πριν). Η κάρτα «Χρειάζονται προσοχή» το δείχνει όταν φτάσεις εδώ.','Empty = 2 (as before). «Needs attention» shows it when you get there.'):T('Κενό = χωρίς ειδοποίηση.','Empty = no warning.'));
  var moreOpen=!!e, moreB=h('button',{type:'button',class:'btn full tkmoreb','aria-expanded':String(!!e),onclick:function(){ moreOpen=!moreOpen; lvis(); }});
  /* m-tk-form Β (brief §3.3–3.4): τα άλλα είδη δείχνουν 2–4 πεδία· τα υπόλοιπα μετακινούνται στο «Περισσότερα ▾» (mvBox) και γυρίζουν στη θέση τους όταν αλλάξει το είδος */
  var MORE={net:[L.sp,L.nt,phRow],ll:[L.sp,L.nt,phRow],trap:[L.sp,L.nt,phRow],rod:[L.sp,L.wa,L.nt,phRow],reel:[L.ha,L.dr,L.cp,L.sv,L.mi,L.wa,L.nt,phRow],line:[L.sn,L.mi,L.wa,L.nt,phRow],leader:[L.sn,L.mi,L.wa,L.nt,phRow],hook:[L.sp,L.hc,lowF,L.wa,L.nt,phRow],acc:[L.sp,lowF,L.wa,L.nt,phRow]};
  var MORET={rod:T('Χαρακτηριστικά, νερό, σημειώσεις, φωτογραφία','Specs, water, notes, photo'),reel:T('Χέρι, drag, χωρητικότητα, συντήρηση, νερό, σημειώσεις, φωτογραφία','Handle, drag, capacity, service, water, notes, photo'),line:T('Τελευταία αλλαγή, υπενθύμιση, νερό, σημειώσεις, φωτογραφία','Last changed, reminder, water, notes, photo'),hook:T('Χαρακτηριστικά, assist, όριο, νερό, σημειώσεις, φωτογραφία','Specs, assist, limit, water, notes, photo'),acc:T('Χαρακτηριστικά, όριο, σημειώσεις, φωτογραφία','Specs, limit, notes, photo')}; MORET.leader=MORET.line; MORET.net=MORET.ll=MORET.trap=T('Χαρακτηριστικά, σημειώσεις, φωτογραφία','Specs, notes, photo');
  var mvBox=h('div',{class:'tkmvbox'}), mvd=[];
  function mvBack(){ mvd.forEach(function(p){ if(p[0].parentNode) p[0].parentNode.insertBefore(p[1],p[0].nextSibling); if(p[0].parentNode) p[0].parentNode.removeChild(p[0]); }); mvd=[]; }
  function mvIn(list){ (list||[]).forEach(function(x){ if(!x||!x.parentNode||x.parentNode===mvBox) return; var c=document.createComment('mv'); x.parentNode.insertBefore(c,x); mvd.push([c,x]); mvBox.append(x); }); }
  /* m-tk-polish Β (mockup v11 #14): «＋ Ίδιο μοντέλο, άλλο χρώμα ή μέγεθος» → φύλλο «Πολλά χρώματα» με μία γραμμή ανά χρώμα (βάρος, − n +, ✕ με Αναίρεση)·
     «Αποθήκευση · N τεμάχια» γράφει μία εγγραφή ανά χρώμα (όπως πριν το «Αποθήκευση & άλλο χρώμα»), η κύρια λίστα τις ομαδοποιεί «×N» */
  var mcFor=null, mcExtra=[], mcB=h('button',{type:'button',class:'linkbtn tkmcl',hidden:true,text:'＋ '+T('Άλλο χρώμα ή βάρος','Another colour or weight'),onclick:function(){ mcSheet(); }});
  function mcSheet(){ if(mcFor!=null&&mcFor!==nm.value.trim()){ mcExtra=[]; mcFor=null; } /* m-tk-formsafe: χρώματα άλλου μοντέλου δεν περνούν σε αυτό */ var lwS=lwOn(), wL0=wList(wt.value), w0=wL0.length?String(wL0[0]):'', rows=lwS&&lwSel.length>1?lwSel.map(function(g){ var q=lwQ[g]; return {c:co.value.trim(),w:String(W(g)),g:g,n:q===''||q==null?'':Math.max(1,+q||1)}; }):[{c:co.value.trim(),w:w0,g:lwS&&lwSel.length===1?lwSel[0]:null,n:qt.value===''?'':Math.max(1,+qt.value||1)}]; /* m-tk-p2fix (Dinos 24/12 07:03): «?» = δεν μετράω, όχι 1 */ var n0=qt.value===''&&!(lwS&&lwSel.length>1)?'':1; rows=rows.concat(mcExtra.map(function(r){ return Object.assign({},r); })); if(rows.length<2) rows.push(lwS?{c:'',w:'',g:rows[0].g,n:n0}:{c:'',w:w0,n:n0}); /* m-tk-lurewt (ChatGPT P1): μία λίστα· τα πατημένα βάρη γίνονται γραμμές */
    var list=h('div',{class:'tkmc'}), sv, sh4, body=h('div',{class:'bform'});
    function rOk(r){ return !!(r.c.trim()||(lwS&&r.g)); } function tot(){ return rows.reduce(function(a,r){ return a+(rOk(r)?(+r.n||0):0); },0); }
    function paint(){ list.replaceChildren.apply(list,rows.map(function(r,i){ var ci=h('input',{type:'text',maxlength:'40',value:r.c,placeholder:T('Διάλεξε χρώμα','Pick a colour'),'aria-label':T('Χρώμα ','Colour ')+(i+1)}), wi=lwS?h('select',{'aria-label':T('Βάρος ','Weight ')+(i+1)},[h('option',{value:'',text:'—'})].concat(lwOpts().map(function(g){ var op=h('option',{value:String(g),text:lwT(g)}); if(r.g===g) op.selected=true; return op; }))):h('input',{type:'text',inputmode:'decimal',maxlength:'6',value:r.w,placeholder:'—','aria-label':T('Βάρος ','Weight ')+(i+1)+' ('+Wu()+')'}), /* m-tk-lurewt (ψαράς P1): βάρη του μοντέλου, όχι ελεύθερο πεδίο */ nv=h('b',{class:'lqv',text:r.n===''?'?':String(r.n)});
      ci.addEventListener('input',function(){ r.c=ci.value; var sw=ci.parentNode&&ci.parentNode.querySelector('.tkmcsw'); if(sw) sw.style.background=mcHex(r.c); svP(); }); wi.addEventListener('input',function(){ r.w=wi.value.replace(',','.'); }); wi.addEventListener('change',function(){ if(lwS){ r.g=wi.value?+wi.value:null; r.w=r.g?String(W(r.g)):''; svP(); } }); /* agent P1: «7,5» = 7.5 σε όλες τις γραμμές */
      var x=i===0?null:h('button',{type:'button',class:'iconbtn tkmcx','aria-label':T('Αφαίρεση ','Remove ')+(r.c||T('χρώματος','colour')),text:'✕',onclick:function(){ var gone=rows.splice(i,1)[0]; paint(); B.toast(T('Αφαιρέθηκε ','Removed ')+(gone.c||T('γραμμή','row')),6000,{label:T('Αναίρεση','Undo'),fn:function(){ if(!document.body.contains(list)) return; /* agent P3: όχι Αναίρεση μετά το κλείσιμο */ rows.splice(Math.min(i,rows.length),0,gone); paint(); }}); }});
      var pal=h('div',{class:'tkmcpal',hidden:true},((B.lure&&B.lure.PAL)||[]).filter(function(p){ return ['pink','orange','red','chart','white','black'].indexOf(p[0])>=0; }).map(function(p){ return h('button',{type:'button',class:'tkcol','aria-label':p[1],onclick:function(){ ci.value=p[1]; ci.dispatchEvent(new Event('input',{bubbles:true})); pal.hidden=true; sw.setAttribute('aria-expanded','false'); try{ sw.focus(); }catch(z){} }},h('span',{class:'tkcolsw','aria-hidden':'true',style:{background:p[2]}}),h('small',{text:p[1]})); })), sw=h('button',{type:'button',class:'tkmcsw','aria-label':T('Διάλεξε χρώμα · ','Pick a colour · ')+(i+1),'aria-expanded':'false',style:{background:mcHex(r.c)},onclick:function(){ pal.hidden=!pal.hidden; sw.setAttribute('aria-expanded',String(!pal.hidden)); }}); /* m-tk-polish-c (ChatGPT P2): χρώμα από την κουκκίδα */
      return h('div',{class:'tkmcr'},h('div',{class:'tkmcrt'},sw,ci,x),pal,h('div',{class:'tkmcrb'},h('label',{class:'tkmcw'},h('small',{text:T('Βάρος','Weight')}),wi,lwS?null:h('small',{text:Wu()})),
        h('div',{class:'lqb'},h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα λιγότερο · ','One less · ')+(i+1),text:'−',onclick:function(){ r.n=r.n===''||r.n<=1?'':r.n-1; nv.textContent=r.n===''?'?':String(r.n); svP(); }}),nv,h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα ακόμα · ','One more · ')+(i+1),text:'+',onclick:function(){ r.n=r.n===''?1:Math.min(999,r.n+1); nv.textContent=String(r.n); svP(); }})))); })); svP(); }
    function svP(){ if(!sv) return; var nu=rows.filter(function(r){ return rOk(r)&&r.n===''; }).length; sv.textContent=!tot()&&nu?T('Αποθήκευση · ','Save · ')+nu+' '+(nu===1?T('παραλλαγή','variant'):T('παραλλαγές','variants')):T('Αποθήκευση · ','Save · ')+tot()+' '+(tot()===1?T('τεμάχιο','piece'):T('τεμάχια','pieces'))+(nu?' + '+nu+' «?»':''); } /* m-tk-p2fix (agent P2): όχι «0 τεμάχια» όταν όλα είναι «?»· m-tk-p2var (Dinos 24/12 09:08): «παραλλαγές» */
    sv=h('button',{type:'button',class:'btn pri full',onclick:function(){ var ok=[]; rows.forEach(function(r){ if(!rOk(r)) return; var d=ok.filter(function(x){ return x.c.trim().toLowerCase()===r.c.trim().toLowerCase()&&(x.g||x.w)===(r.g||r.w); })[0]; if(d) d.n=d.n===''||r.n===''?'':Math.min(999,d.n+r.n); else ok.push(Object.assign({},r)); }); /* ChatGPT P2: ίδιο χρώμα + βάρος δύο φορές = μία γραμμή */ if(!ok.length){ B.toast(lwS?T('Διάλεξε χρώμα ή βάρος.','Pick a colour or a weight.'):T('Γράψε τουλάχιστον ένα χρώμα.','Enter at least one colour.'),3000); return; } if(!nm.value.trim()){ B.toast(T('Διάλεξε πρώτα μοντέλο.','Pick a model first.'),3000); return; } /* agent P2: όχι εκκρεμή χρώματα αν η αποθήκευση δεν περάσει */
      co.value=ok[0].c.trim(); if(lwS){ lwSel=ok[0].g?[ok[0].g]:[]; lwQ={}; lwTouched=true; } else if(ok[0].w.trim()&&ok[0].w.trim()!==w0) wt.value=ok[0].w.trim(); if(ok[0].n==='') qSet(null); else qSet(ok[0].n); /* m-tk-p2fix (agent P1): με «?» διαθέσιμο, ένα «1» που φαίνεται γράφεται 1 */ var unt=qt.value===''; mcFor=nm.value.trim(); mcExtra=ok.slice(1).map(function(r){ return {c:r.c.trim().slice(0,40),w:String(r.w).replace(',','.').trim(),g:lwS?r.g:null,n:r.n}; }); /* ChatGPT P1: «δεν μετράω» → και τα άλλα χρώματα δεν μετριούνται (όχι ειδοποίηση αποθέματος) */ /* agent P2: η λίστα βαρών μένει αν δεν άλλαξε· «δεν μετράω» μένει */ sh4.close(); try{ co.dispatchEvent(new Event('input',{bubbles:true})); }catch(z){} if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }});
    body.append(h('small',{class:'sub',text:T('Ίδιο μοντέλο, κουτί και τεχνικές. Μία γραμμή για κάθε χρώμα και βάρος που έχεις.','Same model, box and techniques. One row for each colour and weight you have.')}),list,h('button',{type:'button',class:'linkbtn tkmca',text:'＋ '+T('Άλλο χρώμα','Another colour'),onclick:function(){ rows.push(lwS?{c:'',w:'',g:null,n:n0}:{c:'',w:w0,n:n0}); paint(); var l=list.lastChild&&list.lastChild.querySelector('input'); if(l) try{ l.focus(); }catch(z){} }}),h('div',{class:'tksavebar'},sv));
    paint(); sh4=B.sheet({title:(nm.value.trim()||T('Νέο τεχνητό','New lure')),body:body,stack:true}); }
  function mcHex(c){ var t=String(c||'').trim().toLowerCase(), P=(B.lure&&B.lure.PAL)||[]; for(var i=0;i<P.length;i++) if(String(P[i][1]).toLowerCase()===t||P[i][0]===t) return P[i][2]; var k=B.lure&&B.lure.colorKeys?B.lure.colorKeys(t):null; if(k&&k[0]) for(var j=0;j<P.length;j++) if(P[j][0]===k[0]) return P[j][2]; return 'transparent'; } /* και «μπλε», «κόκκινο» μέσω colorKeys */
  var lureEls=[lcard,bxRow,szRow,spRow,tcF,tspF,qtyRow]; /* τα πάνελ (Μέγεθος, Χαρακτηριστικά) ανοίγουν μόνο με «Αλλαγή ›» */
  /* τα κοινά πεδία μπαίνουν στο «Χαρακτηριστικά» μόνο όσο το είδος είναι «Τεχνητό» και γυρίζουν στη θέση τους για τα άλλα είδη */
  var homes=[], mvKey=null;
  /* m-tk-acccol (Μ7.38): κάθε πλήκτρο στα «Χαρακτηριστικά» / βάρος / «Άλλο…» καλεί το lvis· πριν, αυτό έβγαζε και ξανάβαζε το πεδίο που γράφεις (mvBack → homes → mvIn) και το πληκτρολόγιο έκλεινε.
     Τώρα: ίδιο είδος και τα πεδία ήδη στη θέση τους = καμία μετακίνηση. Η ορατότητα ενημερώνεται πάντα. Αν το DOM δεν είναι όπως το άφησε (κάποιο πεδίο εκτός mvBox), γίνεται ο πλήρης κύκλος. */
  function mvSame(lk,mk){ return lk===mvKey&&(!mk||mk.every(function(x){ return !x||!x.parentNode||x.parentNode===mvBox; })); }
  function lvis(){ var on=isLure(), lc=lcOn(), r=on?findLibRow():null, mk0=on?null:MORE[ty.value], lk=(on?'L|':'N|')+ty.value, keep=mvSame(lk,mk0), fa=document.activeElement, fs=null, fe=null; if(fa&&f&&f.contains&&f.contains(fa)&&/^(INPUT|TEXTAREA)$/.test(fa.tagName)){ try{ fs=fa.selectionStart; fe=fa.selectionEnd; }catch(z){ fs=fe=null; } } else fa=null; if(!keep) mvBack(); if(ty.value==='rod'){ rwM.sync(); rpM.sync(); } /* η Βιβλιοθήκη γράφει στο rw/rp */ var mk=on?null:MORE[ty.value];
    lureEls.forEach(function(x){ x.hidden=!on; }); mcB.hidden=!on||!!e||!nm.value.trim(); /* agent P2: μόνο με μοντέλο */ if(lwF) lwPaint(); /* m-tk-lurewt */ if(!on){ szPanel.hidden=spPanel.hidden=true; }
    var fold=on&&!moreOpen; [tcF,tspF,L.nt,phRow,lowF].forEach(function(x){ x.classList.toggle('tkfold',fold); }); spRow.classList.toggle('tkfold',fold&&lc); /* Βιβλιοθήκη: τα χαρακτηριστικά στα «Περισσότερα» */
    if(tyF) tyF.classList.toggle('tkfold',on&&lc&&!e); L.kd.classList.toggle('tkfold',on&&lc&&!!kd.value); /* μία κάρτα: μάρκα · είδος (ChatGPT P1) */ moreB.hidden=!(on||mk); moreB.setAttribute('aria-expanded',String(moreOpen));
    moreB.replaceChildren(h('span',{text:moreOpen?T('Λιγότερα ▴','Less ▴'):T('Περισσότερα ▾','More ▾')}),moreOpen?null:h('small',{text:on?T('Τεχνικές, είδη, όριο, σημειώσεις, φωτογραφία','Techniques, species, limit, notes, photo'):(MORET[ty.value]||'')}));
    lowF.hidden=!countable({type:ty.value});
    lcard.hidden=!lc; if(topRow){ topRow.hidden=lc||fromLib||isPG(ty.value); /* m-tk-gear: τα εργαλεία δεν έχουν Βιβλιοθήκη */ var b2=brwRow.querySelector('.tkbrw2'); if(topRow.hidden&&lbl.parentNode!==b2) b2.append(lbl); } /* agent P3: η «Ετικέτα» μένει διαθέσιμη */ /* m-tk-polish Α: μετά την επιλογή από τη Βιβλιοθήκη η φόρμα ξεκινά από την κάρτα */ L.nm.hidden=lc&&!manual; brwRow.hidden=(lc&&!manual)||LIBK.indexOf(ty.value)<0; if(on) L.br.hidden=lc||!brOld;
    if(!homes.length) [L.sp,lx?lx.el:null,L.wt,wchF].forEach(function(x){ if(x&&x.parentNode){ var c=document.createComment('lf'); x.parentNode.insertBefore(c,x); homes.push([c,x]); } else if(x) homes.push([null,x]); });
    homes.forEach(function(hm){ if(on){ if(hm[1].parentNode!==spPanel) spPanel.append(hm[1]); } else if(hm[0]&&hm[0].parentNode){ if(keep&&hm[1].parentNode===mvBox) return; if(hm[0].nextSibling!==hm[1]) hm[0].parentNode.insertBefore(hm[1],hm[0].nextSibling); } });
    if(mk&&!keep) mvIn(mk); mvKey=lk; mvBox.classList.toggle('tkfold',!!mk&&!moreOpen);
    /* δίχτυ ασφαλείας: μόνο αν το πεδίο είχε την εστίαση, την έχασε μέσα στο lvis και δεν την πήρε κανένα άλλο· όχι κατά τη σύνθεση γράμματος με τόνο */
    if(fa&&!lvComp&&document.activeElement!==fa&&(!document.activeElement||document.activeElement===document.body)&&document.body.contains(fa)&&!fa.hidden&&fa.offsetParent!==null){ try{ fa.focus({preventScroll:true}); if(fs!=null&&fa.type!=='number') fa.setSelectionRange(fs,fe); }catch(z){} }
    if(on){ spPanel.append(hkF); try{ hkPaint(); }catch(x){} } spHint.textContent=r?T('Το κείμενο είναι της Βιβλιοθήκης, όπως ήρθε από το εργοστάσιο. Τα πεδία αλλάζουν ανά είδος τεχνητού.','The text is from the Library, as shipped. Fields depend on the lure kind.'):T('Τα πεδία αλλάζουν ανά είδος τεχνητού.','Fields depend on the lure kind.'); /* ChatGPT Φ3 P1: το «Treble #6» του κειμένου είναι το εργοστασιακό */ /* Φ3: τα αγκίστρια στο τέλος των χαρακτηριστικών */
    wchF.hidden=!on; if(on){ L.wa.hidden=true; L.qt.hidden=true; L.wt.hidden=!!(r&&modelW().length)||lwOn(); /* m-tk-lurewt: ένα σημείο για το βάρος */ wchPaint(); qSet(qt.value===''?null:+qt.value); }
    if(!on) return;
    if(lc){ var li=libImg({img:libI}); if(li&&lcImg.getAttribute('src')!==li) lcImg.src=li; lcTop.textContent=((r&&r[1])||'')+(r?' · ':'')+(kd.value?B.tackleKindShort(kd.value):T('Τεχνητό','Lure')); lcTi.textContent=autoName(r?r[2]:nm.value)||nm.value; lcSub.textContent=T('Από τη Βιβλιοθήκη','From the Library')+(libCredit({img:libI})?' · '+T('φωτογραφία ','photo ')+libCredit({img:libI}):''); }
    if(!(r&&colList(r[3]||{}).length)){ if(!colBox.querySelector('.tkcolgen')) genCols(); } else if(colBox.querySelector('.tkcolgen')) colMine(r[3]||{}); /* agent P1: όχι παλιά πλακίδια άλλου μοντέλου */
    var hasCols=!!colBox.querySelector('.tkcol:not(.tkcolx)'); L.co.hidden=hasCols&&!coOther; colBox.hidden=!hasCols; colFold();
    var bk=bxCur(); bxRow._v.textContent=bk?bxLab(bk):T('Χωρίς κουτί','No box'); badge(bxRow,(!bxPicked&&bk)?T('Πρόταση','Suggested'):'','sug');
    var S0=sibs(), ws=modelW(); szRow.hidden=!r; szRow._v.textContent=sizeTxt(r&&r[3])||'—'; if(S0.length<2){ szRow.classList.add('lrnone'); } else szRow.classList.remove('lrnone');
    var stx=sp.value.trim()?B.tkUnits.specText(sp.value.trim().replace(/\s*\n\s*/g,' · ').split(/\s*·\s*/).filter(function(x){ return !(r&&/^\d+(?:[.,]\d+)?\s*(mm|cm|g)$/i.test(x)); }).join(' · '),'lure'):'', /* μήκος/βάρος φαίνονται στο «Μέγεθος» (κριτική #1) */ wtx=wa.value==='sea'?T('θάλασσα','sea'):wa.value==='fresh'?T('γλυκό νερό','fresh water'):''; /* m-tk-fix 5: όχι «sea & fresh» όταν δεν διάλεξες */
    var hkL=null; try{ var r3=findLibRow(), pz=r3&&r3[3]&&r3[3].spec?LH.parse(r3[3].spec):null; if(pz&&stx) stx=stx.split(/\s*·\s*/).filter(function(x){ return !LH.seg(x); }).join(' · '); var hn=hkNow(); if(hn) hkL=LH.name(hn)+(hkChanged()?T(' (εργοστάσιο: ',' (as shipped: ')+LH.name(hkFac0())+')':''); }catch(x){}
    spRow._v.textContent=B.tkDec([stx,hkL,wtx].filter(Boolean).join(' · '));
    var ch=r&&(libChanged()||hkChanged()); badge(spRow,r?(ch?T('Το άλλαξες','You changed it'):T('Βιβλιοθήκη','Library')):(mig?T('Έλεγξε','Check'):''),r?(ch?'chg':'lib'):'chg'); spReset.hidden=!(r&&libChanged());
    tcPaint(); }
  var lvComp=false; ty.addEventListener('change',function(){ coOther=false; lvis(); }); kd.addEventListener('change',function(){ lvis(); }); co.addEventListener('input',function(){ lvis(); }); sp.addEventListener('input',function(){ lvis(); }); wt.addEventListener('input',function(){ lvis(); });
  nm.addEventListener('change',function(){ lwR0=undefined; setTimeout(lvis,0); });
  [sp,co,wt].forEach(function(x){ x.addEventListener('compositionstart',function(){ lvComp=true; }); x.addEventListener('compositionend',function(){ lvComp=false; }); });
  /* σε επεξεργασία τεχνητού της Βιβλιοθήκης: τα πλακίδια χρωμάτων του μοντέλου, με το δικό σου επιλεγμένο (πριν φαινόταν μόνο το πεδίο κειμένου) */
  /* Φ2 (κριτική #13): παλιό τεχνητό με δικό σου κείμενο χαρακτηριστικών → μόνο καθαρές τιμές στα πεδία (επίπλευση, μήκος), με σήμα «Έλεγξε»· αποθηκεύονται μόνο με «Αποθήκευση» */
  var mig=false;
  libK('lure').then(function(){ libRow=null; var r=findLibRow(); if(e&&!r&&isLure()&&e.spec&&!e.mig){ var n0=auto.length; specFill(e.spec); mig=auto.length>n0; }
    if(e&&r&&isLure()&&(!colBox.querySelector('.tkcol')||colBox.querySelector('.tkcolgen'))) colMine(r[3]||{}); lvis(); });
  /* m-tk-lib (brief §3Α Β8, §3 7): «Αποθήκευση & επόμενο» μόνο για νέο κομμάτι από τη Βιβλιοθήκη· ξανανοίγει τη Βιβλιοθήκη με την ίδια αναζήτηση, φίλτρα και κύλιση */
  var tyF=fld(T('Είδος','Kind'),tyPick); /* m-tk-form: κρύβεται όταν η κάρτα Βιβλιοθήκης δείχνει ήδη το είδος (ChatGPT P1) */
  var goNext=false, nxtB=h('button',{type:'button',class:'btn full tknext',hidden:true,text:T('Αποθήκευση & επόμενο','Save & next'),onclick:function(){ goNext=true; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }});
  /* m-tk-form (brief §3.4, §3.7): «Αποθήκευση & επόμενο» και για χειροκίνητη καταχώριση (κρατά είδος, κουτί, τεχνικές· καθαρίζει μοντέλο, χρώμα, ποσότητα)·
     στο τεχνητό και «＋ Ίδιο μοντέλο, άλλο χρώμα» → μία εγγραφή ανά χρώμα, που η κύρια οθόνη ομαδοποιεί «×N» */
  var goSame=false, samB=h('button',{type:'button',class:'btn full tksame',hidden:true,text:T('Αποθήκευση & άλλο χρώμα','Save & other colour'),onclick /* ChatGPT P1: να λέει ότι αποθηκεύει */:function(){ goSame=true; goNext=true; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }});
  function nxVis(){ nxtB.hidden=!!e||ty.value==='set'; samB.hidden=true; mcB.hidden=!!e||!isLure()||!nm.value.trim(); /* m-tk-polish Β: αντικαταστάθηκε από το φύλλο «Πολλά χρώματα» (v11 #14) */ if(nxtB.parentNode) nxtB.parentNode.hidden=nxtB.hidden&&samB.hidden; }
  /* m-tk-hooksz (Dinos 23/12 21:09 / 21:12 «Β» / 21:35): αγκίστρι = κουμπιά μεγεθών· νέο κομμάτι: ποσότητα ανά μέγεθος, μία εγγραφή ανά μέγεθος («Μοντέλο · 2/0», sz:['2/0']).
     Επεξεργασία με ένα μέγεθος: ένα μέγεθος τη φορά (η ποσότητα μένει στο «Ποσότητα»/γεγονότα)· παλιό με πολλά μαζί: μένει ίδιο, διορθώνεις ποια μεγέθη έχει. */
  var hzE=e&&e.type==='hook'?(e.sz||[]).map(hzCanon).filter(Boolean):[], hzMulti=!e||hzE.length>1, hzRows=!e;
  var hzDirty=false, hzTouched=false, hzLibSz=null, hzSel=hzSort(hzE.filter(function(z,i,a){ return a.indexOf(z)===i; })), hzQ={}, hzMem={}, hzNoOk=false, hzDupOk=false, hzExtra=[];
  var hzHist=!!e&&e.type==='hook'&&(function(){ try{ var SK0=B.tkStock; if(SK0&&(SK0.index()[e.id]||[]).length) return true; return bites().some(function(b){ return (b.tk||[]).indexOf(e.id)>=0; }); }catch(x){ return false; } })();
  function hzOpts(){ var a=(hzLibSz&&hzLibSz.length?hzLibSz.map(hzCanon):HZ_DEF.slice()).concat(hzE,hzSel,hzExtra); return hzSort(a.filter(function(z,i){ return z&&a.indexOf(z)===i; })); }
  var hzCnt=h('small',{class:'sub tkhzcnt','aria-live':'polite'}), hzG=h('div',{class:'tkhzg',role:'group','aria-label':T('Μεγέθη','Sizes')}), hzRowsEl=h('div',{class:'tkhzrows'}), hzAsk=h('div',{class:'tkhzask',role:'alert',hidden:true});
  var hzOin=h('input',{type:'text',maxlength:'8',placeholder:T('π.χ. #12 ή 10/0','e.g. #12 or 10/0'),'aria-label':T('Άλλο μέγεθος','Other size')}), hzOrow=h('div',{class:'tkhzo',hidden:true},hzOin,h('button',{type:'button',class:'btn',text:T('Προσθήκη','Add'),onclick:function(){ var c=hzCanon(hzOin.value); if(!c){ try{ hzOin.focus(); }catch(z){} return; } if(hzExtra.indexOf(c)<0) hzExtra.push(c); hzOin.value=''; hzOrow.hidden=true; if(hzSel.indexOf(c)<0) hzPick(c); else hzPaint(); }}));
  hzOin.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); hzOrow.querySelector('button').click(); } });
  var hzNote=h('p',{class:'sub tkhznote',hidden:true}), hzMore=h('button',{type:'button',class:'btn full tkhzmore',hidden:!e||e.type!=='hook',text:'＋ '+T('Άλλο μέγεθος (νέο κομμάτι) ›','Another size (new item) ›'),onclick:function(){ var go=function(a){ if(a) closeNext(sh); else sh.close(); form(null,{type:'hook',hookFrom:e}); }; if(!hzDirty) return go(); B.ask(T('Κλείνει αυτή η φόρμα χωρίς να αποθηκευτούν οι αλλαγές. Συνέχεια;','This form closes without saving your changes. Continue?'),T('Συνέχεια','Continue'),false,true).then(function(y){ if(y) go(true); }); }}); /* ψαράς P1: όχι σιωπηλή απώλεια αλλαγών */
  var hzF=h('div',{class:'fld tkhz'},h('span',{class:'tkhzh'},h('span',{text:e&&!hzMulti?T('Μέγεθος','Size'):T('Ποια μεγέθη έχεις;','Which sizes do you have?')}),hzCnt),hzG,hzOrow,hzRowsEl,hzAsk,hzNote,hzMore);
  var hzM=oneMulti({grid:hzG,orow:hzOrow,ok:function(v){ return !!hzCanon(v); },inp:hzOin,sel:function(){ return hzSel; },one:function(){ return !hzMulti; },add:T('Κι άλλο μέγεθος','Another size'),none:T('Χωρίς μέγεθος','No size'),paint:function(){ hzPaint(); },clear:function(){ hzDirty=hzTouched=true; hzSel=[]; hzPaint(); }});
  function hzPick(z,ev){ if(hzM.skip(z,ev)) return; if(!hzMulti&&hzSel.indexOf(z)>=0){ hzM.set(!hzM.open()); hzM.mark(); hzPaint(); return; } hzM.mark(); if(!hzMulti) hzM.set(false); else if(!hzM.open()&&hzSel.indexOf(z)>=0) oneOff(z,function(){ if(document.body.contains(hzF)&&hzSel.indexOf(z)<0) hzPick(z); },hzM.g); hzDirty=true; hzTouched=true; hzDupOk=false; hzAsk.hidden=true; hzNoOk=false; var i=hzSel.indexOf(z);
    if(!hzMulti){ if(i>=0) return; hzSel=[z]; } /* ψαράς P2: ένα μέγεθος κάθε φορά, όχι σιωπηλό «κανένα» */ else if(i>=0){ if(hzQ[z]!=null) hzMem[z]=hzQ[z]; delete hzQ[z]; hzSel.splice(i,1); } else { hzSel=hzSort(hzSel.concat([z])); if(hzMem[z]!=null) hzQ[z]=hzMem[z]; } hzPaint(); }
  function hzQSet(z,v){ v=v===''||v==null?'':Math.max(0,Math.min(999,Math.round(+v)||0)); hzQ[z]=v; var n=hzRowsEl.querySelector('input[data-z="'+z.replace(/"/g,'')+'"]'); if(n&&String(n.value)!==String(v)) n.value=v===''?'':String(v); }
  function hzPaint(){ var o=hzOpts();
    hzG.replaceChildren.apply(hzG,o.map(function(z){ var on=hzSel.indexOf(z)>=0; return h('button',{type:'button',class:'chip tkhzc','aria-pressed':String(on),text:z,onclick:function(ev){ hzPick(z,ev); }}); }).concat([h('button',{type:'button',class:'chip tkhzc tkhzx','aria-expanded':String(!hzOrow.hidden),text:T('Άλλο…','Other…'),onclick:function(){ hzOrow.hidden=!hzOrow.hidden; this.setAttribute('aria-expanded',String(!hzOrow.hidden)); if(!hzOrow.hidden) try{ hzOin.focus(); }catch(z){} }})]));
    hzM.fold(); if(!hzMulti) outN(hzF.firstChild,hzE.length===1?hzE[0]:'',!!hzSel.length,function(){ hzSel=hzE.slice(); hzTouched=false; hzPaint(); });
    hzCnt.textContent=hzSel.length?(hzSel.length===1?T('1 επιλεγμένο','1 selected'):hzSel.length+T(' επιλεγμένα',' selected')):T('κανένα επιλεγμένο','none selected');
    hzRowsEl.hidden=!hzRows||!hzSel.length;
    if(hzRows) hzRowsEl.replaceChildren.apply(hzRowsEl,hzSel.length?[h('div',{class:'tkhzrh'},h('span',{text:T('Μέγεθος','Size')}),h('span',{text:T('Πόσα έχεις','How many')}))].concat(hzSel.map(function(z){ var q=hzQ[z]==null?'':hzQ[z];
      var n=h('input',{type:'number',inputmode:'numeric',min:'0',max:'999',step:'1',class:'tkhzn',placeholder:'?',value:q===''?'':String(q),'data-z':z.replace(/"/g,''),'aria-label':T('Πόσα · ','How many · ')+z});
      n.addEventListener('input',function(){ hzQ[z]=n.value===''?'':Math.max(0,Math.min(999,Math.round(+n.value)||0)); }); n.addEventListener('change',function(){ var v=hzQ[z]; n.value=v===''||v==null?'':String(v); }); /* ChatGPT P2: η οθόνη = η τιμή που αποθηκεύεται */
      return h('div',{class:'tkhzrow'},h('b',{class:'tkhzl',text:z}),h('div',{class:'lqb'},h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα λιγότερο · ','One less · ')+z,text:'−',onclick:function(){ var c=hzQ[z]; if(c===''||c==null) return; hzQSet(z,Math.max(0,c-1)); }}),n,h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα ακόμα · ','One more · ')+z,text:'+',onclick:function(){ var c=hzQ[z]; hzQSet(z,c===''||c==null?1:c+1); }}))); }),[h('small',{class:'sub',text:T('? = δεν τα μετράς ακόμη · γράφεις τον αριθμό (π.χ. 25) ή πατάς +','? = not counted yet · type the number (e.g. 25) or tap +')})]):[]);
    var nt2=''; if(e&&e.type==='hook'&&hzE.length>1) nt2=T('Αυτό το κομμάτι έχει ','This item has ')+hzE.length+T(' μεγέθη μαζί, με κοινή ποσότητα. Μπορείς να διορθώσεις ποια μεγέθη έχει. Για να μετράς κάθε μέγεθος χωριστά, πρόσθεσέ το ως νέο κομμάτι και μείωσε αντίστοιχα την ποσότητα εδώ.',' sizes together, with one quantity. You can correct which sizes it has. To count each size separately, add it as a new item and lower the quantity here to match.');
    else if(e&&e.type==='hook'&&hzHist&&hzE.length===1&&hzSel.length===1&&hzSel[0]!==hzE[0]) nt2=T('Τα παλιά ψάρια και οι κινήσεις αυτού του κομματιού θα γράφουν πλέον ','Past catches and moves of this item will now show ')+hzSel[0]+T('. Αν έχεις και τα δύο μεγέθη, πρόσθεσε το νέο ως χωριστό κομμάτι.','. If you have both sizes, add the new one as a separate item.');
    if(e&&e.type==='hook'&&!hzMulti&&hzSel.length===1&&hzSel[0]!==hzE[0]){ var dd2=hzDups(hzBase(nm.value||e.name),hzSel).filter(function(x){ return x.id!==e.id; }); if(dd2.length) nt2=(nt2?nt2+' ':'')+T('Υπάρχει ήδη χωριστό κομμάτι ','There is already a separate item ')+hzSel[0]+T(' αυτού του μοντέλου.',' of this model.'); } /* ChatGPT P2 */
    hzNote.textContent=nt2; hzNote.hidden=!nt2;
    if(typeof L!=='undefined'&&L.qt&&ty.value==='hook') L.qt.hidden=!e&&hzSel.length>0; }
  function hzLib(sz){ var a=Array.isArray(sz)?sz.map(function(z){ var m=String(z==null?'':z).match(/^\s*(?:#|no\.?\s*)?(\d{1,2}\s*\/\s*0|\d{1,2})(?![\d\/])/i); return m?hzCanon(m[1]):''; }).filter(Boolean):[]; hzLibSz=a.length?a.slice(0,30):null; hzPaint(); } /* agent P2: «1/0 (QTY 5)» → 1/0, «4/0-3/8» → 4/0, «2469» → τίποτα */
  function hzAskShow(kind,dups){ hzAsk.replaceChildren(); hzAsk.hidden=false;
    if(kind==='none'){ hzAsk.append(h('p',{text:T('Χωρίς μέγεθος; Για χύμα αγκίστρια.','No size? For loose hooks.')}),h('button',{type:'button',class:'btn full',text:T('Αποθήκευση χωρίς μέγεθος','Save without a size'),onclick:function(){ hzNoOk=true; hzAsk.hidden=true; goNext=hzNx; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }})); }
    else { dups.forEach(function(d){ hzAsk.append(h('p',{},h('b',{text:T('Έχεις ήδη το ','You already have ')+hzOne(d)}),T(' αυτού του μοντέλου',' of this model')+(d.qty!=null?': '+d.qty:'')+'.'),h('button',{type:'button',class:'btn full',text:T('Άνοιξε το ','Open ')+hzOne(d)+' ›',onclick:function(){ var go=function(a){ if(a) closeNext(sh); else sh.close(); form(d); }; if(hzSel.length<2&&!hzMoreTyped()) return gOpen(go); B.ask(T('Κλείνει αυτή η φόρμα χωρίς να αποθηκευτούν τα άλλα μεγέθη. Συνέχεια;','This form closes without saving the other sizes. Continue?'),T('Συνέχεια','Continue'),false,true).then(function(y){ if(y) go(true); }); }})); /* ChatGPT P1: όχι σιωπηλή απώλεια των άλλων μεγεθών */ });
      var dz=dups.map(hzOne), rest=hzSel.filter(function(z){ return dz.indexOf(z)<0; }); if(rest.length) hzAsk.append(h('button',{type:'button',class:'btn full',text:T('Αποθήκευσε μόνο τα ','Save only ')+rest.join(', '),onclick:function(){ hzSel=rest.slice(); hzPaint(); hzDupOk=true; hzAsk.hidden=true; goNext=hzNx; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }})); /* ChatGPT P1: «παράλειψε το 2/0 και αποθήκευσε τα υπόλοιπα» */
      hzAsk.append(h('small',{class:'sub',text:T('Αν αγόρασες κι άλλα, πρόσθεσέ τα εκεί για να μη γίνουν δύο κομμάτια.','If you bought more, add them there so they don’t become two items.')}),h('button',{type:'button',class:'linkbtn',text:T('Θέλω χωριστό κομμάτι','I want a separate item'),onclick:function(){ hzDupOk=true; hzAsk.hidden=true; goNext=hzNx; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }})); }
    setTimeout(function(){ try{ hzAsk.scrollIntoView({block:'center'}); }catch(z){} },30); }
  function hzMoreTyped(){ return Object.keys(hzQ).some(function(k){ return hzQ[k]!==''&&hzQ[k]!=null; }); }
  function hzDups(base,ks){ var b=String(base||'').trim().toLowerCase(); if(!b) return []; return items().filter(function(x){ var br0=String(br.value||'').trim().toLowerCase(); return x.type==='hook'&&!x.archived&&hzOne(x)&&ks.indexOf(hzOne(x))>=0&&String(hzBase(x.name)).trim().toLowerCase()===b&&!(br0&&x.brand&&String(x.brand).trim().toLowerCase()!==br0); }); } /* ChatGPT P2: δύο γνωστές διαφορετικές μάρκες δεν είναι διπλό */
  hzPaint();
  /* m-tk-lurewt (Dinos 23/12 23:07 «Ναι»): τεχνητό με πολλά βάρη στη Βιβλιοθήκη → «Ποια βάρη έχεις;», κανένα πατημένο· νέο: ποσότητα ανά βάρος, μία εγγραφή ανά βάρος.
     Επεξεργασία με ένα βάρος: ένα βάρος τη φορά (μετονομάζει την κατάληξη)· παλιό με πολλά μαζί: μένει ίδιο, διορθώνεις ποια βάρη έχει (κοινή ποσότητα). */
  var lwE=e&&e.type==='lure'&&Array.isArray(e.w)?e.w.map(Number).filter(function(x){ return x>0; }):[], lwMulti=!e||lwE.length>1, lwKey=null, lwSel=lwE.slice(), lwQ={}, lwMem={}, lwNoOk=false, lwDupOk=false, lwTouched=false, lwNx=false, lwKs=[], lwQs={};
  var lwR0; function lwRow(){ var r=findLibRow(); if(r||!e||e.type!=='lure') return r; if(lwR0!==undefined) return lwR0; var rows=libRows('lure'); if(!rows.length) return null; var b0=(String(e.brand||'')+' '+lwStrip(e.name).split(' · ')[0]).trim().toLowerCase(); lwR0=null; for(var i=0;i<rows.length;i++){ if(rows[i][0]==='lure'&&(libFull(rows[i]).toLowerCase()===b0||(rows[i][3]&&rows[i][3].was===b0))){ lwR0=rows[i]; break; } } return lwR0; } /* επεξεργασία: «Saltiga SL Jig · Ροζ · 100 g» + Daiwa → το μοντέλο της Βιβλιοθήκης, μόνο για τα βάρη */
  function lwW(){ var r=lwRow(), d=r&&r[3]; return d&&Array.isArray(d.w)?d.w:[]; }
  function lwOn(){ return isLure()&&!manual&&lwW().length>1; }
  function lwOpts(){ var a=lwW().map(Number).filter(function(x){ return x>0; }).concat(lwE,lwSel); return a.filter(function(x,i){ return a.indexOf(x)===i; }).sort(function(x,y){ return x-y; }); }
  function lwT(g){ return W(g)+' '+Wu(); }
  var lwTi=h('span',{}), lwCnt=h('small',{class:'sub tkhzcnt','aria-live':'polite'}), lwG=h('div',{class:'tkhzg tklwg',role:'group','aria-label':T('Βάρη','Weights')}), lwRowsEl=h('div',{class:'tkhzrows'}), lwSum=h('small',{class:'sub tklwsum',hidden:true}), lwAsk=h('div',{class:'tkhzask',role:'alert',hidden:true}), lwNote=h('p',{class:'sub tkhznote',hidden:true});
  var lwF=h('div',{class:'fld tkhz tklw',hidden:true},h('span',{class:'tkhzh'},lwTi,lwCnt),lwG,lwRowsEl,lwSum,lwAsk,lwNote);
  var lwM=oneMulti({grid:lwG,sel:function(){ return lwSel; },one:function(){ return !lwMulti; },add:T('Κι άλλο βάρος','Another weight'),none:T('Χωρίς βάρος','No weight'),paint:function(){ lwPaint(); },clear:function(){ lwTouched=true; lwSel=[]; lwPaint(); try{ upd(); }catch(x){} }});
  /* ×7 των 15 g δεν περνά στα 20 g: η ποσότητα φεύγει μαζί με το μόνο βάρος και γυρίζει μαζί του */
  function qOut(mem,g){ mem[g]=qt.value===''?'':+qt.value; qSet(null); } function qBack(mem,g){ if(mem[g]!=null) qSet(mem[g]===''?null:+mem[g]); }
  function lwPick(g,ev){ if(lwM.skip(g,ev)) return; if(!lwMulti&&lwSel.indexOf(g)>=0){ lwM.set(!lwM.open()); lwM.mark(); lwPaint(); return; } lwM.mark(); if(!lwMulti) lwM.set(false); else if(!lwM.open()&&lwSel.indexOf(g)>=0) oneOff(lwT(g),function(){ if(document.body.contains(lwF)&&lwSel.indexOf(g)<0) lwPick(g); },lwM.g); var n0=lwSel.length, in0=lwSel.indexOf(g)>=0; lwTouched=true; lwDupOk=false; lwNoOk=false; lwAsk.hidden=true; var i=lwSel.indexOf(g);
    if(!lwMulti){ if(i>=0) return; lwSel=[g]; } else if(i>=0){ if(lwQ[g]!=null) lwMem[g]=lwQ[g]; delete lwQ[g]; lwSel.splice(i,1); } else { lwSel=lwSel.concat([g]).sort(function(x,y){ return x-y; }); if(lwMem[g]!=null) lwQ[g]=lwMem[g]; } /* ChatGPT P1: κάθε βάρος κρατά τη δική του ποσότητα, ποτέ μεταφορά */
    if(!e&&lwSel.length===1&&i>=0){ var q1=lwQ[lwSel[0]]; qSet(q1===''||q1==null?null:+q1); } /* ξανά ένα βάρος → το «Πόσα έχεις» δείχνει τη δική του ποσότητα */
    if(!e&&lwSel.length===2&&i<0) delete lwQ[lwSel[0]===g?lwSel[1]:lwSel[0]]; /* όπως στα αξεσουάρ */
    if(!e&&lwSel.length>1&&i<0&&lwSel.length===2&&qt.value!==''){ var g0=lwSel[0]===g?lwSel[1]:lwSel[0]; if(lwQ[g0]==null||lwQ[g0]==='') lwQ[g0]=+qt.value; } /* από ένα σε πολλά: ό,τι έγραψες στο «Πόσα έχεις» μένει στο πρώτο βάρος */
    if(!e&&n0===1&&in0) qOut(lwMem,g); else if(!e&&!n0) qBack(lwMem,g); if(!n0) delete lwQ[g];
    lwPaint(); try{ upd(); }catch(x){} }
  function lwQSet(g,v){ v=v===''||v==null?'':Math.max(0,Math.min(999,Math.round(+v)||0)); lwQ[g]=v; var n=lwRowsEl.querySelector('input[data-g="'+g+'"]'); if(n&&String(n.value)!==String(v)) n.value=v===''?'':String(v); }
  function lwPaint(){ var on=lwOn(), r=on?lwRow():null, k=r?libFull(r):''; lwF.hidden=!on;
    if(on&&k!==lwKey){ if(lwKey!==null||!e){ lwSel=e?lwSel.filter(function(g){ return lwW().map(Number).indexOf(g)>=0; }):[]; lwQ={}; lwMem={}; lwAsk.hidden=true; if(e) lwTouched=true; } lwKey=k; } /* άλλο μοντέλο: κανένα πατημένο (ChatGPT P2) */
    if(!on){ if(isLure()&&!e) qtyRow.hidden=false; mcB.textContent='＋ '+T('Άλλο χρώμα ή βάρος','Another colour or weight'); return; }
    lwTi.textContent=e&&!lwMulti?T('Βάρος','Weight'):T('Ποια βάρη έχεις;','Which weights do you have?');
    lwG.replaceChildren.apply(lwG,lwOpts().map(function(g){ var on2=lwSel.indexOf(g)>=0; return h('button',{type:'button',class:'chip tkhzc','aria-pressed':String(on2),text:lwT(g),onclick:function(ev){ lwPick(g,ev); }}); }));
    lwM.fold(); if(!lwMulti) outN(lwF.firstChild,lwE.length===1?lwT(lwE[0]):'',!!lwSel.length,function(){ lwSel=lwE.slice(); lwTouched=false; lwPaint(); });
    lwCnt.textContent=lwSel.length?(lwSel.length===1?T('1 επιλεγμένο','1 selected'):lwSel.length+T(' επιλεγμένα',' selected')):T('κανένα επιλεγμένο','none selected');
    var rows=!e&&lwSel.length>1; lwRowsEl.hidden=!rows; qtyRow.hidden=rows;
    lwRowsEl.replaceChildren.apply(lwRowsEl,rows?[h('div',{class:'tkhzrh'},h('span',{text:T('Βάρος','Weight')}),h('span',{text:T('Πόσα έχεις','How many')}))].concat(lwSel.map(function(g){ var q=lwQ[g]==null?'':lwQ[g];
      var n=h('input',{type:'number',inputmode:'numeric',min:'0',max:'999',step:'1',class:'tkhzn',placeholder:'?',value:q===''?'':String(q),'data-g':String(g),'aria-label':T('Πόσα · ','How many · ')+lwT(g)});
      n.addEventListener('input',function(){ lwQ[g]=n.value===''?'':Math.max(0,Math.min(999,Math.round(+n.value)||0)); }); n.addEventListener('change',function(){ var v=lwQ[g]; n.value=v===''||v==null?'':String(v); });
      return h('div',{class:'tkhzrow'},h('b',{class:'tkhzl',text:lwT(g)}),h('div',{class:'lqb'},h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα λιγότερο · ','One less · ')+lwT(g),text:'−',onclick:function(){ var c=lwQ[g]; if(c===''||c==null) return; lwQSet(g,Math.max(0,c-1)); }}),n,h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα ακόμα · ','One more · ')+lwT(g),text:'+',onclick:function(){ var c=lwQ[g]; lwQSet(g,c===''||c==null?1:c+1); }}))); }),[h('small',{class:'sub',text:T('? = δεν τα μετράς ακόμη','? = not counted yet')})]):[]);
    var co0=co.value.trim(); lwSum.textContent=rows?(EN?lwSel.length+' lures will be saved'+(co0?' ('+co0+')':'')+'.':'Θα αποθηκευτούν '+lwSel.length+' τεχνητά'+(co0?' ('+co0+')':'')+'.'):''; lwSum.hidden=!rows;
    var nt3=''; if(e&&lwE.length>1) nt3=lwE.length+T(' βάρη μαζί, κοινή ποσότητα',' weights share one quantity')+(e.qty!=null?' ('+e.qty+')':'')+T('. Αν τα προσθέσεις χωριστά, αφαίρεσέ τα από εδώ.','. If you add them separately, remove them here.'); /* ψαράς P1 */
    lwNote.textContent=nt3; lwNote.hidden=!nt3;
    if(!e){ var wv1=lwSel.length===1?String(W(lwSel[0])):''; wt.value=wv1; auto=auto.filter(function(a){ return a[0]!==wt; }); if(wv1) auto.push([wt,wv1]); } /* agent P1: άλλο μοντέλο → το βάρος σβήνει μαζί με τα άλλα αυτόματα */
    mcB.textContent='＋ '+T('Άλλο χρώμα','Another colour'); }
  var lwMcX=[]; function lwPairs(ks,mx){ var c0=co.value.trim().toLowerCase(); return ks.map(function(g){ return c0+'|'+g; }).concat((mx||[]).filter(function(r){ return r.g>0; }).map(function(r){ return String(r.c||'').trim().toLowerCase()+'|'+(+r.g); })); }
  function lwDups(ks,mx){ var r=findLibRow(), key=modelKey({type:'lure',name:r?String(r[2]):lwStrip(nm.value),brand:br.value}), P=lwPairs(ks,mx); if(!key) return []; return items().filter(function(x){ return x.type==='lure'&&!x.archived&&modelKey(x)===key&&Array.isArray(x.w)&&x.w.length===1&&P.indexOf(String(x.color||'').trim().toLowerCase()+'|'+(+x.w[0]))>=0; }); } /* agent P1: και οι γραμμές του φύλλου */
  function lwGo(){ lwAsk.hidden=true; goNext=lwNx; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }
  function lwAskShow(kind,dups){ lwAsk.replaceChildren(); lwAsk.hidden=false;
    if(kind==='none') lwAsk.append(h('p',{text:T('Χωρίς βάρος; Διάλεξε ποια βάρη έχεις ή αποθήκευσε χωρίς.','No weight? Pick the weights you have, or save without.')}),h('button',{type:'button',class:'btn full',text:T('Αποθήκευση χωρίς βάρος','Save without a weight'),onclick:function(){ lwNoOk=true; lwGo(); }}));
    else { dups.forEach(function(d){ var dw=lwT(+d.w[0])+(d.color?' · '+d.color:''); lwAsk.append(h('p',{},h('b',{text:T('Έχεις ήδη το ','You already have ')+dw}),(d.qty!=null?': '+d.qty:'')+'.'),h('button',{type:'button',class:'btn full',text:T('Άνοιξέ το ','Open ')+dw+' ›',onclick:function(){ var go=function(a){ if(a) closeNext(sh); else sh.close(); form(d); }; if(lwSel.length<2&&!lwMcX.length) return gOpen(go); B.ask(T('Κλείνει αυτή η φόρμα χωρίς να αποθηκευτούν τα άλλα βάρη. Συνέχεια;','This form closes without saving the other weights. Continue?'),T('Συνέχεια','Continue'),false,true).then(function(y){ if(y) go(true); }); }})); });
      var DK=dups.map(function(d){ return String(d.color||'').trim().toLowerCase()+'|'+(+d.w[0]); }), c1=co.value.trim().toLowerCase(), rest=lwSel.filter(function(g){ return DK.indexOf(c1+'|'+g)<0; }), mRest=lwMcX.filter(function(r){ return !(r.g>0)||DK.indexOf(String(r.c||'').trim().toLowerCase()+'|'+(+r.g))<0; }), rl=rest.map(lwT).concat(mRest.map(function(r){ return (r.g>0?lwT(r.g):'')+(r.c?' '+r.c:''); }));
      if(rl.length) lwAsk.append(h('button',{type:'button',class:'btn full',text:T('Αποθήκευσε μόνο τα ','Save only ')+rl.join(', '),onclick:function(){ var mr=mRest.slice(), was=lwSel.slice(), sm=was.length===1&&rest.length===1&&was[0]===rest[0]; /* το μοναδικό βάρος έμεινε: ο αριθμός του είναι στο «Ποσότητα», όχι στο lwQ (ChatGPT P1) */ if(!rest.length&&mr.length){ var f1=mr.shift(); co.value=f1.c||''; rest=f1.g>0?[f1.g]:[]; if(f1.n!=='') lwQ[rest[0]]=f1.n; } lwSel=rest.slice(); if(lwSel.length===1&&!sm){ var q2=lwQ[lwSel[0]]; qSet(q2==null||q2===''?null:+q2); } mcExtra=mr; lwPaint(); lwDupOk=true; lwGo(); }})); /* agent P1: ένα βάρος που μένει κρατά τον αριθμό του· και οι γραμμές του φύλλου */
      lwAsk.append(h('small',{class:'sub',text:T('Αν αγόρασες κι άλλα, πρόσθεσέ τα εκεί για να μη γίνουν δύο τεχνητά.','If you bought more, add them there so they don’t become two lures.')}),h('button',{type:'button',class:'linkbtn',text:T('Θέλω χωριστό','I want a separate one'),onclick:function(){ lwDupOk=true; lwGo(); }})); }
    setTimeout(function(){ try{ lwAsk.scrollIntoView({block:'center'}); }catch(z){} },30); }
  /* m-tk-leadwt (Dinos 24/12 02:24 «Ναι»): βαρίδι / φελλός = κουμπιά «Ποια βάρη έχεις;» αντί για «20, 30, 40» με κόμμα· νέο: ποσότητα ανά βάρος, μία εγγραφή ανά βάρος («Βαρίδι Οβίδα · 80 g»).
     Επεξεργασία με ένα βάρος: ένα τη φορά· παλιό με πολλά μαζί: μένει ίδιο, διορθώνεις ποια βάρη έχει. Πάντα γραμμάρια στο w· ο φελλός πάντα σε g (έτσι γράφεται πάνω του). */
  var awE=e&&e.type==='acc'&&Array.isArray(e.w)?e.w.map(Number).filter(function(x){ return x>0; }):[], awMulti=!e||awE.length>1, awKey=null, awSel=awE.slice(), awQ={}, awMem={}, awNoOk=false, awDupOk=false, awTouched=false, awNx=false, awKs=[], awQs={}, awExtra=[];
  var AW_SK=[10,20,30,40,50,60,80,100,120,140,150,200,250,300,400,500], AW_SKOZ=[1,2,3,4,6,8,12,16], AW_SM=[1,2,3,5,8], AW_SMOZ=[0.125,0.25,0.5,0.75], AW_SHP={split:[0.2,0.5,1,2,3,5],egg:[2,3,5,8,10,15,20,30,40,50,60,80],ball:[2,3,5,8,10,15,20,30,40,50,60,80],torpedo:[1,2,3,5,8,10,15,20,30,40,60,80,100,120,150],bombarda:[5,10,15,20,25,30,35,40,50]}, AW_SHOZ={egg:[0.125,0.25,0.5,0.75,1,2,3,4],ball:[0.125,0.25,0.5,0.75,1,2,3,4],torpedo:[0.125,0.25,0.5,0.75,1,2,3,4,5]}, AW_FL=[0.5,1,2,3,4,5,8,10,15,20,30];
  function awOn(){ return ty.value==='acc'&&hasW('acc',ak.value); }
  function awFl(){ return ak.value==='float'; }
  function awR1(g){ return Math.round(g*10)/10; }
  function awDec(x){ return B.tkDec?B.tkDec(String(x)):String(x); } function awT(g){ return awFl()||awSplit()||(Wu()!=='oz')?awDec(awR1(g))+' g':(awLib().length?awDec(awR1(g))+' g':awDec(W(g))+' oz'); } /* agent P2: «3,5 g»· ψαράς P2: Βιβλιοθήκη σε g και με oz (όχι «2.12 oz») */
  function awLib(){ var r=findLibRow(), d=r&&r[3], sp=d&&d.spec?String(d.spec):''; if(!sp||r[0]!=='acc') return []; var m=sp.match(/([\d][\d.,\/\s]*)\s*g\b/i); if(!m||/\+/.test(sp)) return []; var t=m[1].trim(), a=/\//.test(t)?t.split('/'):t.split(/,\s+/); a=a.map(function(x){ return lwNum(x); }).filter(function(x){ return x>0&&x<5000; }); return a.length>1?a:[]; } /* «60/80/100 g» ή «0,5, 0,75, 1 g» (κόμμα = δεκαδικό χωρίς κενό)· «4+1 g» όχι (agent P1, ChatGPT P1) */
  function awOz(a){ return a.map(function(o){ return awR1(o*28.3495); }); } function awSplit(){ return ak.value==='sinker'&&shV==='split'; }
  /* awPri: όσα ταιριάζουν στο σχήμα (χωρίς σχήμα: όπως πριν)· awAll: όλα, και τα μικρά (m-tk-accshape). Σε oz πραγματικά μεγέθη (ψαράς P1)· τα σχιστά πάντα σε g */
  function awPri(){ return awFl()&&shV==='bombarda'?AW_SHP.bombarda: !awFl()&&awSplit()?AW_SHP.split:awFl()?awDef():Wu()==='oz'?(AW_SHOZ[shV]?awOz(AW_SHOZ[shV]):awDef()):AW_SHP[shV]||awDef(); }
  function awAll(){ var a=awPri().concat(awFl()?AW_FL:awSplit()?AW_SM:Wu()==='oz'?awOz(AW_SMOZ):AW_SM,awFl()?[]:awSplit()?AW_SK:awDef()); return a.filter(function(x,i){ return a.indexOf(x)===i; }); }
  function awDef(){ if(awFl()) return AW_FL; if(Wu()==='oz') return AW_SKOZ.map(function(o){ return awR1(o*28.3495); }); return AW_SK; } /* ψαράς P1: σε oz πραγματικά μεγέθη */
  function awOpts(){ var L0=awLib(), a=(L0.length?L0:awMoreW?awAll():awPri()).concat(awExtra,awE,awSel); a=a.map(Number); return a.filter(function(x,i){ return a.indexOf(x)===i; }).sort(function(x,y){ return x-y; }); }
  var awTi=h('span',{}), awCnt=h('small',{class:'sub tkhzcnt','aria-live':'polite'}), awG=h('div',{class:'tkhzg tklwg',role:'group','aria-label':T('Βάρη','Weights')}), awRowsEl=h('div',{class:'tkhzrows'}), awSum=h('small',{class:'sub tklwsum',hidden:true}), awAsk=h('div',{class:'tkhzask',role:'alert',hidden:true}), awNote=h('p',{class:'sub tkhznote',hidden:true});
  var awOin=h('input',{type:'text',inputmode:'decimal',maxlength:'6',placeholder:T('π.χ. 3,5','e.g. 3.5'),'aria-label':T('Άλλο βάρος','Other weight')}), awOrow=h('div',{class:'tkhzo',hidden:true},awOin,h('button',{type:'button',class:'btn',text:T('Προσθήκη','Add'),onclick:function(){ var g=awVal(awOin.value); if(!(g>0&&g<5000)){ try{ awOin.focus(); }catch(z){} return; } if(awExtra.indexOf(g)<0) awExtra.push(g); awOin.value=''; awOrow.hidden=true; if(awSel.indexOf(g)<0) awPick(g); else vis(); }}));
  function awVal(x){ var v=lwNum(x); return v>0?(awFl()||awSplit()?awR1(v):awR1(wIn(v))):0; }
  var awMoreW=false, awMb=h('button',{type:'button',class:'btn full tkmr tkawm',hidden:true,onclick:function(){ awMoreW=!awMoreW; awPaint(); }}); /* m-tk-accshape: όλα τα βάρη */
  var awF=h('div',{class:'fld tkhz tklw tkaw',hidden:true},h('span',{class:'tkhzh'},awTi,awCnt),awNote,awG,awMb,awOrow,awRowsEl,awSum,awAsk);
  var awM=oneMulti({grid:awG,orow:awOrow,ok:function(v){ var g=awVal(v); return g>0&&g<5000; },inp:awOin,more:awMb,sel:function(){ return awSel; },one:function(){ return !awMulti; },add:T('Κι άλλο βάρος','Another weight'),none:T('Χωρίς βάρος','No weight'),paint:function(){ awPaint(); },clear:function(){ awTouched=true; awSel=[]; vis(); try{ upd(); }catch(x){} }});
  function awPick(g,ev){ if(awM.skip(g,ev)) return; if(!awMulti&&awSel.indexOf(g)>=0){ awM.set(!awM.open()); awM.mark(); awPaint(); return; } awM.mark(); if(!awMulti) awM.set(false); else if(!awM.open()&&awSel.indexOf(g)>=0) oneOff(awT(g),function(){ if(document.body.contains(awF)&&awSel.indexOf(g)<0) awPick(g); },awM.g); var n0=awSel.length, in0=awSel.indexOf(g)>=0; awTouched=true; awDupOk=false; awNoOk=false; awAsk.hidden=true; var i=awSel.indexOf(g);
    if(!awMulti){ if(i>=0) return; awSel=[g]; } else if(i>=0){ if(awQ[g]!=null) awMem[g]=awQ[g]; delete awQ[g]; awSel.splice(i,1); } else { awSel=awSel.concat([g]).sort(function(x,y){ return x-y; }); if(awMem[g]!=null) awQ[g]=awMem[g]; }
    if(!e&&awSel.length===1&&i>=0){ var q1=awQ[awSel[0]]; qSet(q1===''||q1==null?null:+q1); }
    if(!e&&awSel.length===2&&i<0) delete awQ[awSel[0]===g?awSel[1]:awSel[0]]; /* ChatGPT P1: με ένα βάρος ο αριθμός ζει στο «Ποσότητα»· ο παλιός του awQ δεν επιστρέφει */
    if(!e&&awSel.length===2&&i<0&&qt.value!==''){ var g0=awSel[0]===g?awSel[1]:awSel[0]; if(awQ[g0]==null||awQ[g0]==='') awQ[g0]=+qt.value; } /* ChatGPT P2: 150 ×7 → προσθήκη 80 → το 7 μένει στο 150 */
    if(!e&&n0===1&&in0) qOut(awMem,g); else if(!e&&!n0) qBack(awMem,g); if(!n0) delete awQ[g];
    vis(); try{ upd(); }catch(x){} } /* vis(): και το «Ποσότητα» ξαναφαίνεται με ένα βάρος */
  function awQSet(g,v){ v=v===''||v==null?'':Math.max(0,Math.min(999,Math.round(+v)||0)); awQ[g]=v; var n=awRowsEl.querySelector('input[data-g="'+g+'"]'); if(n&&String(n.value)!==String(v)) n.value=v===''?'':String(v); }
  function awPaint(){ var on=awOn(), r=on?findLibRow():null, k=on?ak.value+'|'+(r?libFull(r):''):''; awF.hidden=!on;
    if(on&&k!==awKey){ var kOld=awKey; if(kOld!==null&&kOld.split('|')[0]!==ak.value) awExtra=[]; /* agent P2: τα «Άλλο…» δεν περνούν σε άλλο είδος */
      if(kOld!==null||!e){ if(e&&kOld!==null) awE.forEach(function(g){ if(awSel.indexOf(g)>=0&&awExtra.indexOf(g)<0&&(awLib().length?awLib():awAll()).indexOf(g)<0) awExtra.push(g); }); /* m-tk-p2fix: στην επεξεργασία το βάρος του κομματιού μένει και σε άλλο είδος */ var aw1=awSel.length===1, base=(awLib().length?awLib():awAll()).concat(awExtra); awSel=awSel.filter(function(g){ return base.indexOf(g)>=0; }); if(!e&&aw1&&!awSel.length&&!awLib().length) qSet(null); /* η ποσότητα ανήκε στο βάρος που δεν υπάρχει εδώ */ Object.keys(awQ).forEach(function(g){ if(awSel.indexOf(+g)<0) delete awQ[g]; }); awAsk.hidden=true; if(e&&kOld!==null) awTouched=true; } awKey=k; } /* agent P1/P2: κρατά όσα πατημένα υπάρχουν και στις νέες επιλογές */
    if(!on) return;
    if(awF.parentNode!==L.qt.parentNode&&L.qt.parentNode) L.qt.parentNode.insertBefore(awF,L.qt); L.wt.hidden=true;
    awOin.placeholder=T('π.χ. 3,5','e.g. 3.5')+' '+(awFl()||awSplit()?'g':Wu());
    awTi.textContent=e&&!awMulti?T('Βάρος','Weight'):T('Ποια βάρη έχεις;','Which weights do you have?');
    awG.replaceChildren.apply(awG,awOpts().map(function(g){ return h('button',{type:'button',class:'chip tkhzc','aria-pressed':String(awSel.indexOf(g)>=0),text:awT(g),onclick:function(ev){ awPick(g,ev); }}); }).concat([h('button',{type:'button',class:'chip tkhzc tkhzx','aria-expanded':String(!awOrow.hidden),text:T('Άλλο…','Other…'),onclick:function(){ awOrow.hidden=!awOrow.hidden; this.setAttribute('aria-expanded',String(!awOrow.hidden)); if(!awOrow.hidden) try{ awOin.focus(); }catch(z){} }})]));
    awMb.hidden=!!awLib().length||awPri().length>=awAll().length; awMb.setAttribute('aria-expanded',String(awMoreW)); awMb.textContent=awMoreW?T('Λιγότερα βάρη ▴','Fewer weights ▴'):T('Περισσότερα βάρη ▾','More weights ▾'); awM.fold(); if(!awMulti) outN(awF.firstChild,awE.length===1?awT(awE[0]):'',!!awSel.length,function(){ awSel=awE.slice(); awTouched=false; vis(); });
    awCnt.textContent=awSel.length?(awSel.length===1?T('1 επιλεγμένο','1 selected'):awSel.length+T(' επιλεγμένα',' selected')):T('κανένα επιλεγμένο','none selected');
    var rows=!e&&awSel.length>1; awRowsEl.hidden=!rows; if(rows) L.qt.hidden=true; /* αλλιώς ό,τι έκρινε το vis() */
    awRowsEl.replaceChildren.apply(awRowsEl,rows?[h('div',{class:'tkhzrh'},h('span',{text:T('Βάρος','Weight')}),h('span',{text:T('Πόσα έχεις','How many')}))].concat(awSel.map(function(g){ var q=awQ[g]==null?'':awQ[g];
      var n=h('input',{type:'number',inputmode:'numeric',min:'0',max:'999',step:'1',class:'tkhzn',placeholder:'?',value:q===''?'':String(q),'data-g':String(g),'aria-label':T('Πόσα · ','How many · ')+awT(g)});
      n.addEventListener('input',function(){ awQ[g]=n.value===''?'':Math.max(0,Math.min(999,Math.round(+n.value)||0)); }); n.addEventListener('change',function(){ var v=awQ[g]; n.value=v===''||v==null?'':String(v); });
      return h('div',{class:'tkhzrow'},h('b',{class:'tkhzl',text:awT(g)}),h('div',{class:'lqb'},h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα λιγότερο · ','One less · ')+awT(g),text:'−',onclick:function(){ var c=awQ[g]; if(c===''||c==null) return; awQSet(g,Math.max(0,c-1)); }}),n,h('button',{type:'button',class:'btn lqm','aria-label':T('Ένα ακόμα · ','One more · ')+awT(g),text:'+',onclick:function(){ var c=awQ[g]; awQSet(g,c===''||c==null?1:c+1); }}))); }),[h('small',{class:'sub',text:awFl()?T('? = δεν τα μετράς','? = not counted'):T('? = δεν τα μετράς (π.χ. σκάγια)','? = not counted (e.g. split shot)')})]):[]);
    awSum.textContent=rows?(EN?'Saved as '+awSel.length+' separate items, one per weight. “Alert when left” applies to each weight.':'Θα γραφτούν '+awSel.length+' χωριστά, ένα για κάθε βάρος. Η «Ειδοποίηση όταν μείνουν» ισχύει σε κάθε βάρος.'):''; awSum.hidden=!rows; /* ChatGPT P2 */
    var nt=awFl()?T('Το νούμερο που γράφει πάνω ο φελλός.','The number printed on the float.'):''; if(e&&awE.length>1) nt=awE.length+T(' βάρη μαζί, κοινή ποσότητα',' weights share one quantity')+(e.qty!=null?' ('+e.qty+')':'')+T('. Αν τα προσθέσεις χωριστά, ξεπάτησέ τα εδώ και μείωσε την ποσότητα, για να μη μετρηθούν δύο φορές.','. If you add them separately, unpress them here and lower the quantity, so they aren’t counted twice.');
    awNote.textContent=nt; awNote.hidden=!nt; }
  /* m-tk-acccol: κουτί χρώματος των αξεσουάρ (δικό του· όχι το colBox / genCols των τεχνητών). Δύο σταθερές θέσεις με ✕, πλέγμα 4 στηλών, ⇄, «Κανένα», «Άβαφο (μολύβι)», «Άλλο…», διακόπτης «Φωσφοριζέ», «Θα γραφτεί». */
  var acE=e&&e.type==='acc'?acCl(e):['','',false], acS={c:[acE[0],acE[1]],glow:acE[2],act:null,open:false};
  var acSl=h('div',{class:'tkacs'}), acG=h('div',{class:'tkcolg tkacg'}), acTools=h('div',{class:'tkact'}), acOin=h('input',{type:'text',maxlength:'24',placeholder:T('π.χ. τιρκουάζ','e.g. turquoise'),'aria-label':T('Άλλο χρώμα','Other colour')}), acPv=h('p',{class:'sub tkacpv','aria-live':'polite'}), acNx=h('small',{class:'sub tkacnx','aria-live':'polite'});
  var acOrow=h('div',{class:'tkhzo tkaco',hidden:true},acOin,h('button',{type:'button',class:'btn',text:T('Βάλε','Set'),onclick:function(){ acOset(); }}));
  var acGl=h('button',{type:'button',class:'chip tkacgl',role:'switch','aria-checked':'false',onclick:function(){ acFlush(); acS.glow=!acS.glow; acCh(); }},h('span',{text:T('Φωσφοριζέ','Glow')}));
  /* Dinos 25/12 13:32 «Συμφωνώ»: το πλέγμα κλειστό ώσπου να πατήσεις θέση (γλιτώνει ~400 px πριν από τα βάρη στα 360)· κλείνει με «Έτοιμο» ή με δεύτερο πάτημα στην ίδια θέση. Οι δύο θέσεις, το «Φωσφοριζέ» και το «Θα γραφτεί» μένουν πάντα ορατά. */
  var acDn=h('button',{type:'button',class:'chip tkacdn','data-ack':'dn',text:T('Έτοιμο','Done'),onclick:function(){ acClose(acAct()); }}), acBx=h('div',{class:'tkacbx',id:'tkacbx',hidden:true},acNx,acTools,acG,acOrow);
  /* >>> m-tk-accshape: πλακίδια σχήματος (φελλός, βαρίδι), μάζεμα σε μία γραμμή όταν πιάσεις τα βάρη ή την ποσότητα */
  var shV=e&&e.type==='acc'?acShp(e):'', shRaw=e&&e.type==='acc'&&e.shp&&!shV?{k:e.kind,v:e.shp}:null, shMore=false, shOp=false, shGate=oneGate(); /* m-tk-onepick: το σχήμα έχει δική του γραμμή· shOp = το «Άλλο» μένει ανοιχτό για την περιγραφή */
  var shG=h('div',{class:'tkshg',role:'group','aria-label':T('Σχήμα','Shape')}), shMb=h('button',{type:'button',class:'btn full tkmr tkshm','aria-expanded':'false',onclick:function(){ shMore=!shMore; shPaint(); }});
  var shIn=h('input',{type:'text',maxlength:'24',placeholder:T('π.χ. κουτάλι','e.g. spoon'),'aria-label':T('Περιγραφή σχήματος (προαιρετική)','Shape description (optional)')}), shDr=h('div',{class:'tkshd tkhzo',hidden:true},shIn,h('button',{type:'button',class:'btn tkshdn',text:T('Έτοιμο','Done'),onclick:function(){ shDone(); oneFoc(shSum.querySelector('.tkshsb')); }}));
  if(shV.charAt(0)==='=') shIn.value=shV.slice(1); shIn.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); shDone(); } }); function shDone(){ if(!shOp) return; shOp=false; shPaint(); }
  shIn.addEventListener('input',function(){ var t=acTxt(shIn.value); shRaw=null; shV=t?'='+t:'other'; acCh(); }); /* ίδια βάρη: δεν ξαναζωγραφίζονται */
  var shSum=h('div',{class:'tkshs',hidden:true});
  var shF=h('div',{class:'fld tkshp',hidden:true},h('span',{class:'tkhzh',text:T('Σχήμα (προαιρετικό)','Shape (optional)')}),shSum,shG,shMb,shDr);
  function shOff(ev){ if(shGate.hit(ev)) return; shGate.mark(); var was={v:shV,raw:shRaw}, k0=acKd(), lb=shLb(); shOp=false; shSet(''); oneFoc(shG.querySelector('button')); oneOff(lb,function(){ if(document.body.contains(shF)&&!shV&&acKd()===k0){ shSet(was.v); shRaw=was.raw; } },shGate); }
  function shLb(){ var x=acNow(); return acShL(x,EN)||T('Άλλο σχήμα','Other shape'); }
  function shOn(){ return ty.value==='acc'&&AC_SHP.hasOwnProperty(acKd()); }
  function shSet(v){ awOin.value=''; /* η μονάδα του «Άλλο…» μπορεί να αλλάζει (σχιστά σε g) */ shRaw=null; shV=v; acCh(); awPaint(); }
  function shArt(v,own){ var n=acNow(); return B.tkShpArt?B.tkShpArt({type:'acc',kind:acKd(),shp:v,cl:own?n.cl:'',cl2:own?n.cl2:'',glow:own&&n.glow},true):null; }
  function shPaint(){ var on=shOn(); shF.hidden=!on; if(!on) return; var foc=shSum.contains(document.activeElement);
    shSum.hidden=!shV; shG.hidden=!!shV; if(shV){ var R=oneRow({label:shLb(),art:shArt(shV,true)||'',tap:shOff}); R.querySelector('.tkpchg').classList.add('tkshsb'); shSum.replaceChildren(R); if(foc) oneFoc(R.querySelector('.tkpchg')); }
    var L=AC_SHP[acKd()], cur=shV.charAt(0)==='='?'other':shV, a=shMore?L:L.slice(0,6), fk=shG.contains(document.activeElement)?document.activeElement.getAttribute('data-v'):null; /* σταθερή σειρά: το διαλεγμένο δεν πηδά πρώτο (Λ1) */
    shG.replaceChildren.apply(shG,a.map(function(q){ var s1=q[0]===cur, im=shArt(q[0],s1); return h('button',{type:'button',class:'tkpk tkshk'+(s1?' on':''),'data-v':q[0],'aria-pressed':String(s1),onclick:function(ev){ if(s1){ shOff(ev); return; } if(shGate.hit(ev)) return; shGate.mark(); shOp=q[0]==='other'; shSet(q[0]==='other'&&acTxt(shIn.value)?'='+acTxt(shIn.value):q[0]); if(shOp) try{ shIn.focus({preventScroll:true}); }catch(z){} else oneFoc(shSum.querySelector('.tkshsb')); }},h('span',{class:'tkshi',html:im||'<b>…</b>'}),h('small',{text:q[EN?2:1]})); }));
    shMb.setAttribute('aria-expanded',String(shMore)); shMb.textContent=shMore?T('Λιγότερα σχήματα ▴','Fewer shapes ▴'):T('Περισσότερα σχήματα ▾','More shapes ▾'); shMb.hidden=!!shV||L.length<=6; shDr.hidden=!(cur==='other'&&shOp);
    var w0=e&&e.type==='acc'&&e.kind===acKd()?acShp(e):''; outN(shF.firstChild,w0?acShL({kind:acKd(),shp:w0},EN)||T('Άλλο σχήμα','Other shape'):'',!!shV,function(){ shSet(w0); });
    if(fk){ var fb=shG.querySelector('[data-v="'+fk+'"]'); if(fb) oneFoc(fb); } }
  /* <<< m-tk-accshape */
  function acOclr(){ acOin.value=''; acOrow.hidden=true; }
  /* χρώμα γραμμένο στο «Άλλο…» χωρίς «Βάλε» δεν χάνεται: μπαίνει στη θέση για την οποία άνοιξε το πεδίο (acS.oi), πριν από αλλαγή θέσης, «Έτοιμο», «Φωσφοριζέ» ή αποθήκευση (agent κώδικα, ChatGPT P1) */
  function acFlush(){ var tx=acOrow.hidden?'':acTxt(acOin.value); if(!tx) return; acOclr(); acS.act=acS.oi; acPick('='+tx); }
  /* άλλο πεδίο: κλείνει χωρίς να πάρει την εστίαση */ function acShut(){ if(!acS.open) return; acFlush(); acS.open=false; acS.act=null; acOclr(); acPaint(); }
  function acClose(i){ acFlush(); acS.open=false; acS.act=null; acOclr(); acPaint(); var b=acSl.querySelector('[data-ack="s'+i+'"]'); if(b) try{ b.focus({preventScroll:true}); b.scrollIntoView({block:'nearest'}); }catch(z){} }
  var acGate=oneGate(), acSwR=h('div',{class:'tkact tkacswr',hidden:true}); /* m-tk-onepick: η «Αντιστροφή» μένει και με κλειστό πλέγμα */
  var acF=h('div',{class:'fld tkac',hidden:true},h('span',{class:'tkhzh',text:T('Χρώμα','Colour')}),acSl,acSwR,acBx,acGl,acPv);
  acOin.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); acOset(); } });
  function acKd(){ return ak.value; } function acVis(){ return ty.value==='acc'&&acOn('acc',acKd()); }
  function acNow(){ var k=acKd(), on=acVis(); return {kind:k,shp:shOn()?shV:'',cl:on?acS.c[0]:'',cl2:on?acS.c[1]:'',glow:on&&acS.glow&&!!AC_GLOW[k]}; }
  function acSlotL(i){ var k=acKd(); return k==='float'?(i?T('Σώμα','Body'):T('Κορυφή','Top')):k==='sinker'?(i?T('2ο χρώμα (π.χ. μύτη)','2nd colour (e.g. tip)'):T('Χρώμα','Colour')):k==='led'?(i?T('2ο χρώμα φωτός','2nd light colour'):T('Χρώμα φωτός','Light colour')):(i?T('2ο','2nd'):T('1ο','1st')); }
  function acAct(){ return acS.act!=null?acS.act:(!acS.c[0]?0:1); } /* η 1η άδεια· με γεμάτες και τις δύο, η 2η */
  function acCh(){ awDupOk=false; if(awAsk&&!awAsk.hidden&&awAsk.querySelector('p b')) awAsk.hidden=true; /* agent κώδικα P2: παλιό «Έχεις ήδη» δεν μένει μετά από αλλαγή χρώματος */ acPaint(); try{ f.dispatchEvent(new Event('input',{bubbles:true})); }catch(z){} }
  function acPick(v){ acOclr(); var i=acAct(); if(v==='lead') i=0; acGate.mark(); var at=acS.c.indexOf(v); if(at>=0&&v!=='lead'){ if(v.charAt(0)==='='){ acS.act=i; acPaint(); return; } acS.c[at]=''; acS.act=at; acCh(); oneOff(acLab(v,EN),function(){ if(document.body.contains(acF)&&!acS.c[at]&&acS.c[1-at]!==v){ acS.c[at]=v; acS.act=null; acCh(); } },acGate); return; } /* m-tk-onepick: ίδιο χρώμα ξανά = βγαίνει μόνο από τη δική του θέση */ acS.c[i]=v; acS.act=null; var full=!!(acS.c[0]&&acS.c[1]); if(full&&acS.open) acS.open=false; acCh(); if(full) oneFoc(acSl.querySelector('[data-ack="s'+i+'"]')); }
  function acOset(){ var t=acTxt(acOin.value); if(!t){ try{ acOin.focus(); }catch(z){} return; } acOin.value=''; acOrow.hidden=true; acPick('='+t); }
  function acFull(){ var n=acName(nm.value,acNow(),e&&e.type==='acc'?e:null,awOn()||!!(e&&e.type==='acc'&&hasW('acc',e.kind))); if(awOn()&&awSel.length&&(!e||(awTouched&&!awMulti))) n=lwNameA(n,awT(awSel[0])); if(awGone()) n=lwStripA(n); return acP2(acW())||n; }
  function awGone(){ return awOn()&&!!e&&awTouched&&!awSel.length&&awE.length===1; } /* m-tk-onepick: ρητό «Χωρίς βάρος» → φεύγει και από το όνομα που έγραψες */
  function acOld(){ return e&&e.type==='acc'?e:null; } function acP(){ return acPlan(nm.value,acNow(),acOld()); }
  function acW(){ if(!awOn()) return null; if(!e) return awSel.length?[awSel[0]]:null; return awTouched?(awSel.length?(awMulti?awSel:[awSel[0]]):null):e.w; } /* ίδιο αποτέλεσμα με το o.w της αποθήκευσης */
  function acAuto(w){ return acBuild(acNow(),acSuf(w,nm.value,acOld(),awT,ak.value)); }
  function acP2(w){ var p=acP(); return p.auto?acAuto(w):p.model?acModel(nm.value,acNow(),acOld(),Array.isArray(w)&&w.length===1?awT(+w[0]):''):''; } /* m-tk-accsave: ένα όνομα για «Θα γραφτεί» και αποθήκευση */ /* ίδια συνάρτηση με την αποθήκευση */
  var acAt=document.createComment('ac'), acK0=null; function acPaint(){ var on=acVis(), k=acKd(); if(acK0!==k){ if(acK0!=null){ shV=e&&e.type==='acc'&&e.kind===k?acShp(e):''; shMore=false; shOp=false; awMoreW=false; shIn.value=shV.charAt(0)==='='?shV.slice(1):''; acK0=k; awPaint(); /* τα βάρη ακολουθούν το σχήμα · άλλο είδος: το σχήμα φεύγει */ acS.open=false; acS.act=null; acOclr(); } acK0=k; } /* αλλαγή είδους: ξανά κλειστό */ acF.hidden=!on; if(!acF.parentNode&&acAt.parentNode) acAt.after(shF,acF); shPaint(); if(!on) return;
    if(k!=='sinker'&&acS.c[0]==='lead') acS.c[0]=''; acBx.hidden=!acS.open; var act=acAct(), fk=document.activeElement&&acF.contains(document.activeElement)?document.activeElement.getAttribute('data-ack'):null; /* agent UX P1: το ξαναζωγράφισμα δεν χάνει τη θέση του αναγνώστη οθόνης / πληκτρολογίου */
    acNx.textContent=acS.c[act]?T('Διάλεξε νέο χρώμα · ','Pick a new colour · ')+acSlotL(act):T('Το επόμενο πάτημα σε χρώμα πάει: ','The next colour you tap goes to: ')+acSlotL(act); /* Λ4: με γεμάτη θέση δεν μιλά για «επόμενο» */
    acDn.textContent=!!acS.c[0]!==!!acS.c[1]?T('Μόνο ένα χρώμα','Just one colour'):T('Έτοιμο','Done');
    acSwR.hidden=!(acS.c[0]||acS.c[1])||acS.c[0]==='lead';
    acSl.replaceChildren.apply(acSl,[0,1].map(function(i){ var v=acS.c[i], hx=acHex(v);
      var sel=acS.open&&act===i; return h('div',{class:'tkacsl'+(sel?' on':'')},h('button',{type:'button',class:'tkacsb','data-ack':'s'+i,'aria-expanded':String(sel),'aria-controls':'tkacbx','aria-label':acSlotL(i)+': '+(v?acLab(v,EN):T('Διάλεξε','Choose')),onclick:function(){ if(sel){ acClose(i); return; } acFlush(); acOrow.hidden=true; acS.open=true; acS.act=i; acPaint(); }},h('span',{class:'tkacsw'+(v?'':' no'),style:v?{background:hx||'transparent'}:null,'aria-hidden':'true',text:v&&!hx?'…':''}),h('span',{class:'tkacsx'},h('small',{text:acSlotL(i)}),h('b',{text:v?acLab(v,EN):(acS.open?'—':T('Διάλεξε','Choose'))}))),
        v?h('button',{type:'button',class:'iconbtn tkacx','data-ack':'x'+i,'aria-label':T('Βγάλε: ','Remove: ')+acSlotL(i),text:'✕',onclick:function(){ acS.c[i]=''; acS.act=null; acCh(); }}):null); }));
    acSwR.replaceChildren(h('button',{type:'button',class:'chip tkacsw2','data-ack':'sw',disabled:!(acS.c[0]||acS.c[1])||acS.c[0]==='lead',text:'⇄ '+T('Αντιστροφή','Swap'),onclick:function(){ acFlush(); acS.c=[acS.c[1],acS.c[0]]; acS.act=null; acCh(); }}));
    acTools.replaceChildren(h('button',{type:'button',class:'chip tkacno','data-ack':'no',hidden:!acS.c[0]&&!acS.c[1],text:T('Κανένα','None'),onclick:function(){ acOclr(); /* Λ5: πριν διαλέξεις δεν φαίνεται ως διαλεγμένο */ var was=acS.c.slice(); if(!was[0]&&!was[1]) return; acS.c=['','']; acS.act=null; acCh(); B.toast(T('Τα χρώματα βγήκαν.','Colours removed.'),6000,{label:T('Αναίρεση','Undo'),fn:function(){ if(!document.body.contains(acF)||acS.c[0]||acS.c[1]) return; acS.c=was; acS.act=null; acCh(); }}); }}), /* agent UX P1: ένα λάθος πάτημα δίπλα στο ⇄ δεν χάνει και τα δύο */
      k==='sinker'?h('button',{type:'button',class:'chip tkaclead','data-ack':'ld','aria-pressed':String(acS.c[0]==='lead'),text:T('Άβαφο (μολύβι)','Unpainted (lead)'),onclick:function(){ if(acS.c[0]==='lead'){ acS.c[0]=''; acS.act=null; acCh(); } else acPick('lead'); }}):null,acDn);
    var P=(B.lure&&B.lure.PAL)||[]; acG.replaceChildren.apply(acG,AC_PAL.map(function(key){ var p=P.filter(function(y){ return y[0]===key; })[0], at=acS.c[0]===key?1:acS.c[1]===key?2:0;
      return h('button',{type:'button',class:'tkcol tkacc','data-ack':'c'+key,'aria-pressed':String(!!at),'aria-label':AC_N[key][EN?1:0]+(at?' · '+acSlotL(at-1):''),onclick:function(){ acPick(key); }},h('span',{class:'tkcolsw','aria-hidden':'true',style:{background:p?p[2]:'transparent'}},at?h('b',{class:'tkacn',text:String(at)}):null),h('small',{text:AC_N[key][EN?1:0]})); }).concat([h('button',{type:'button',class:'tkcol tkcolx tkacc','data-ack':'ot','aria-expanded':String(!acOrow.hidden),'aria-pressed':String(acS.c.some(function(v){ return v.charAt(0)==='='; })),onclick:function(){ acOrow.hidden=!acOrow.hidden; acS.oi=acAct(); acPaint(); if(!acOrow.hidden) try{ acOin.focus(); }catch(z){} }},h('span',{class:'tkcolsw','aria-hidden':'true',text:'…'}),h('small',{text:T('Άλλο…','Other…')}))]));
    var c0=e&&e.type==='acc'&&e.kind===k?[acE[0],acE[1]]:['',''], cO=[0,1].filter(function(i){ return c0[i]&&!acS.c[i]&&acS.c.indexOf(c0[i])<0; }); outN(acSwR,cO.map(function(i){ return acLab(c0[i],EN); }).join(' / '),!cO.length,function(){ cO.forEach(function(i){ if(!acS.c[i]) acS.c[i]=c0[i]; }); acS.act=null; acCh(); });
    acGl.hidden=!AC_GLOW[k]; acGl.setAttribute('aria-checked',String(!!acS.glow));
    if(fk&&document.activeElement!==acOin){ var fb=acF.querySelector('[data-ack="'+fk+'"]')||acF.querySelector('[data-ack="s'+act+'"]'); if(fb&&!fb.disabled) try{ fb.focus({preventScroll:true}); }catch(z){} }
    if(acWord(k)&&!pAk()) nmEmp();
    var pvOn=ty.value==='acc'&&!acP().need; acPv.hidden=!pvOn; if(pvOn){ var extra=!e&&awOn()&&awSel.length>1?awSel.length-1:0; acPv.replaceChildren(h('small',{text:T('Θα γραφτεί: ','Will be saved as: ')}),h('b',{text:acFull()}),extra?h('small',{text:' (+'+extra+' '+T(extra===1?'ακόμη βάρος':'ακόμη βάρη',extra===1?'more weight':'more weights')+')'}):null); } }
  nm.addEventListener('input',function(){ if(acF&&(!acF.hidden||acVis())) acPaint(); }); /* και μαζεμένο: το «Θα γραφτεί» είναι τότε στη γραμμή σύνοψης */
  function awKeyOf(x){ return [acBase(x).toLowerCase(),String(x.brand||'').trim().toLowerCase(),String(x.kind||''),acSig(x)].join('|'); } /* m-tk-acccol: όνομα χωρίς βάρος και χωρίς το δικό του κομμάτι χρώματος, συν χρώματα με τη σειρά και φωσφοριζέ */
  function awKeyA(x){ var b=acBase(x), l=acLow(b); return acWord(x.kind)&&((!acShp(x)&&acShOf(x))||!b||acWIs(b,x)||l===acLow(x.brand))?awKeyOf(Object.assign({},x,{name:'@auto'})):awKeyOf(x); } /* m-tk-accsave: «Φελλός» = «Float» = χωρίς μοντέλο */
  function shRel(a,b){ a=acLow(a); b=acLow(b); if(a===b) return a==='other'?2:1; return !a||!b||a==='other'||b==='other'?2:0; } /* 1 = ίδιο, 2 = ίσως (το ένα χωρίς σχήμα) */
  function awDups(ks){ var acX=acNow(), me={name:nm.value,brand:br.value,kind:ak.value,cl:acX.cl,cl2:acX.cl2,glow:acX.glow,shp:acX.shp}, k0=awKeyA(me), sh0=acShOf(me), gT=/\d\s?(?:g|oz|γρ)(?![a-zα-ωά-ώ])/i; if(!ks.length&&gT.test(nm.value)) return [];
    return items().filter(function(x){ if(x.type!=='acc'||x.archived||awKeyA(x)!==k0||!shRel(sh0,acShOf(x))) return false; var w=Array.isArray(x.w)?x.w:[]; return ks.length?w.length===1&&ks.indexOf(awR1(+w[0]))>=0:!w.length&&!gT.test(x.name||'')&&!gT.test(x.spec||'')&&acLow(x.spec)===acLow(sp.value); }); } /* χάντρες 6 mm / 8 mm με το μέγεθος στα Χαρακτηριστικά δεν είναι ίδιες (agent κώδικα) */ /* ψαράς P0: είδος + μάρκα + όνομα (σχήμα) + γραμμάρια */
  function awStale(){ awDupOk=false; if(!awAsk.hidden&&awAsk.querySelector('p b')) awAsk.hidden=true; }
  [nm,br,sp].forEach(function(x){ x.addEventListener('input',awStale); x.addEventListener('change',awStale); }); ak.addEventListener('change',function(){ awStale(); awNoOk=false; awAsk.hidden=true; }); ty.addEventListener('change',function(){ awStale(); awAsk.hidden=true; }); /* m-tk-accsave: το «Θέλω χωριστό» ισχύει μόνο για ό,τι ρωτήθηκε */
  function awGo(){ awAsk.hidden=true; goNext=awNx; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }
  function awAskShow(kind,dups){ awAsk.replaceChildren(); awAsk.hidden=false; if(awF.hidden) acF.after(awAsk); else if(awAsk.parentNode!==awF) awF.append(awAsk); /* m-tk-accsave: χάντρες / φωτάκι δεν έχουν κουτί βάρους· μέσα στο κρυφό awF η ερώτηση δεν θα φαινόταν */
    if(kind==='none') awAsk.append(h('p',{text:T('Χωρίς βάρος; Διάλεξε ποια βάρη έχεις ή αποθήκευσε χωρίς.','No weight? Pick the weights you have, or save without.')}),h('button',{type:'button',class:'btn full',text:T('Αποθήκευση χωρίς βάρος','Save without one'),onclick:function(){ awNoOk=true; awGo(); }}));
    else { dups.forEach(function(d){ var dw=Array.isArray(d.w)&&d.w.length?awT(+d.w[0]):'', dn=acIsAuto(d)?acBuild(d,''):lwStripA(d.name), dq=d.qty!=null?d.qty+T(' τεμ.',' pcs'):T('χωρίς ποσότητα','no quantity'); awAsk.append(h('p',{},h('b',{text:(shRel(acShOf(Object.assign({name:nm.value},acNow())),acShOf(d))===2?T('Ίσως το έχεις ήδη (το σχήμα δεν είναι σίγουρο): ','You may already have it (shape not certain): '):T('Έχεις ήδη ','You already have '))+dn+(dw?' '+dw:'')}),(d.qty!=null||!dw?' ('+dq+')':'')+'.'), /* ψαράς P1 */h('button',{type:'button',class:'btn full','aria-label':T('Άνοιξέ το ','Open ')+(dw?dw+', ':'')+(!dw&&EN?'it: ':'')+dn+', '+dq,text:T('Άνοιξέ το ','Open ')+(dw?dw+' ':EN?'it ':'')+'›',onclick:function(){ var go=function(a){ if(a) closeNext(sh); else sh.close(); form(d); }; if(awSel.length<2) return gOpen(go); B.ask(T('Κλείνει αυτή η φόρμα χωρίς να αποθηκευτούν τα άλλα βάρη. Συνέχεια;','This form closes without saving the other weights. Continue?'),T('Συνέχεια','Continue'),false,true).then(function(y){ if(y) go(true); }); }})); });
      var dg=dups.map(function(d){ return Array.isArray(d.w)&&d.w.length?awR1(+d.w[0]):null; }), rest=awSel.filter(function(g){ return dg.indexOf(g)<0; }); if(rest.length) awAsk.append(h('button',{type:'button',class:'btn full',text:T('Αποθήκευσε μόνο τα ','Save only ')+rest.map(awT).join(', '),onclick:function(){ awSel=rest.slice(); if(awSel.length===1){ var q2=awQ[awSel[0]]; qSet(q2==null||q2===''?null:+q2); } vis(); awDupOk=true; awGo(); }}));
      awAsk.append(h('small',{class:'sub',text:T('Αν αγόρασες κι άλλα, πρόσθεσέ τα εκεί για να μη γραφτούν δύο φορές.','If you bought more, add them there so they aren’t listed twice.')}),h('button',{type:'button',class:'linkbtn',text:T('Θέλω χωριστό','I want a separate one'),onclick:function(){ awDupOk=true; awGo(); }})); }
    setTimeout(function(){ try{ awAsk.scrollIntoView({block:'center'}); }catch(z){} },30); }
  var f=h('form',{class:'bform',novalidate:true},quick,topRow,tyF,lcard,brwRow,L.nm,varBox,dl,memBox,L.br,L.sp,L.gk,L.gl,L.fk,L.fr,h('div',{class:'row2 tkprow'},L.pl,L.ph) /* ChatGPT P2: μήκος και ύψος δίπλα δίπλα */,L.pm,L.pk,L.pho,L.phs,L.pn,L.pt,L.pst,L.len,L.rw,L.rp,L.act,L.rt,L.ha,L.dr,L.cp,hzF,L.sv,L.mi,L.hs,L.kd,L.ak,L.qt,bxRow,szRow,szPanel,spRow,spPanel,lx?lx.el:null,colBox,L.co,lwF,qtyRow,mcB,moreB,mvBox,tcF,tspF,lowF,(e&&e.type==='lure'&&B.lureHistory)?B.lureHistory(e):null /* Φάση 2: ιστορικό ανά τεχνητό */,L.wt,L.hc,L.sn,L.nt,L.wa,wchF,phRow, /* m-tk-fix 6: το Νερό χαμηλότερα */msg,
    plRow(e), /* fisherman P1: πάνω από την Αποθήκευση */
    h('div',{class:'tksavebar'},err,h('div',{class:'tksec'},samB,nxtB),h('button',{class:'btn pri full',type:'submit',text:T('Αποθήκευση','Save')})), /* m-tk-fix 3: αδιαφανής μπάρα (όπως η .bfsavebar της φόρμας ψαριού)· τίποτα δεν φαίνεται από κάτω */
    sugBtn(e),
    (e&&e.type==='lure')?h('button',{class:'btn full larch',type:'button',text:e.archived?T('Επαναφορά από το αρχείο','Restore from archive'):T('Αρχειοθέτηση (δεν το έχω πια)','Archive (no longer have it)'),onclick:function(){ var o2=Object.assign({},e); if(e.archived) delete o2.archived; else o2.archived=true; put(o2); sh.close(); draw(); B.toast(e.archived?T('Επαναφέρθηκε.','Restored.'):T('Στο αρχείο. Τα ψάρια του μένουν.','Archived. Its catches stay.'),5000,{label:T('Αναίρεση','Undo'),fn:function(){ undoDiff([[e,o2]])(); draw(); }}); }}):null,
    e?h('button',{class:'btn full del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ B.ask(T('Να διαγραφεί «'+(e.name||'')+'»; Τα ψάρια μένουν.','Delete “'+(e.name||'')+'”? Catches stay.'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(y){ if(!S().remove('tackle',e.id)) return; /* Μ13.36: δεν γράφτηκε → το store το λέει, όχι «Διαγράφηκε» */ if(e.photo){ try{ S().Photos.del('tk-'+e.id); }catch(x){} } sh.close(); draw(); B.toast(T('Διαγράφηκε.','Deleted.')); } }); }}):null);
  vis(); lvis(); upd(); f.addEventListener('input',upd); f.addEventListener('change',upd); f.addEventListener('input',function(){ hzDirty=true; });
  if(pTy()) f.classList.add('pndty');
  /* m-tk-onepick: τι μένει όσο περιμένει επιλογή το Είδος, και τι κρύβεται με τα άλλα δύο */
  [tyF,topRow,L.nm,L.nt,phRow,mvBox,moreB,msg,feEl,quick].forEach(function(x){ if(x) x.classList.add('pkeep'); }); [].forEach.call(f.children,function(x){ if(x.classList.contains('tksavebar')||x.classList.contains('del')||x.classList.contains('larch')) x.classList.add('pkeep'); });
  [acF,shF,awF,awAsk,L.qt].forEach(function(x){ x.classList.add('pka'); }); [colBox,L.co,lwF,qtyRow,mcB,szRow,szPanel,spRow,spPanel,tcF].forEach(function(x){ if(x) x.classList.add('pkl'); });
  /* η οθόνη δεν πηδά: το πεδίο που πάτησες μένει στο ύψος του ό,τι κι αν κρύφτηκε από πάνω· αν μίκρυνε και βγήκε πάνω από την οθόνη, ξαναφαίνεται. Το πάτημα εκτελείται πρώτα, μετά μαζεύουν τα ανοιχτά πλέγματα των άλλων πεδίων. */
  var kp0=null; function kpAt(x){ while(x&&x.parentNode!==f&&x.parentNode!==mvBox) x=x.parentNode; if(!x) return null; var r=x.getBoundingClientRect(); return {el:x,y:r.top,h:r.height,b:null}; }
  /* ό,τι διάλεξες μένει κάτω από το δάχτυλο: το πλακίδιο που πάτησες και η γραμμή (ή το ✓ βάρος) που το αντικαθιστά έχουν το ίδιο ύψος στην οθόνη */
  function kpRow(c,tx){ if(!c) return null; return [].filter.call(c.querySelectorAll(tx?'.tkhzc[aria-pressed=true]':'.tkpsel.tkone:not(.tkpask)'),function(x){ return x.offsetParent&&(!tx||x.textContent===tx); })[0]||null; }
  function kpBtn(t){ var b=t&&t.closest?t.closest('.tkpk,.tkcol,.tkhzc,.chip'):null; if(!b) return null; var c=b.closest('.tkhzg,.tkpickw,.tkshp,.tkcols,.lchips'), tx=b.classList.contains('tkhzc')?b.textContent:'', q=b.getBoundingClientRect(); return c&&(tx||!kpRow(c))?{c:c,tx:tx,y:q.top+q.height/2}:null; }
  function kpFix(k){ var bd=f.closest('.body'); if(!k||!bd||!k.el.isConnected||k.el.offsetParent===null) return; var r=k.el.getBoundingClientRect(), d=r.top-k.y; if(Math.abs(d)>.5){ bd.style.overflowAnchor='none'; bd.scrollTop+=d; r=k.el.getBoundingClientRect(); } var w=k.b&&kpRow(k.b.c,k.b.tx); if(w){ var q=w.getBoundingClientRect(); bd.style.overflowAnchor='none'; bd.scrollTop+=q.top+q.height/2-k.b.y; return; } var t0=bd.getBoundingClientRect().top+8; if(k.h-r.height>40&&r.top<t0) bd.scrollTop+=r.top-t0; }
  function outside(path){ [[hzF,hzM],[lwF,lwM],[awF,awM],[acF,{close:acShut}],[shF,{close:shDone}]].forEach(function(p){ if(path.indexOf(p[0])<0) p[1].close(); }); }
  f.addEventListener('click',function(ev){ kp0=kpAt(ev.target); if(kp0) kp0.b=kpBtn(ev.target); },true);
  f.addEventListener('click',function(ev){ var k=kp0; outside(ev.composedPath()); kpFix(k); });
  f.addEventListener('focusin',function(ev){ if(!/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return; var k=kpAt(ev.target); outside(ev.composedPath()); kpFix(k); });
  var acFx=false, acBk=false, acPl=null; var busy=false, hzNx=false, hzKs=[], hzQs={};
  f.addEventListener('submit',function(){ if(acVis()) acFlush(); },true); /* m-tk-acccol: γραμμένο «Άλλο…» πριν από την αποθήκευση */
  f.addEventListener('submit',function(ev){ ev.preventDefault(); var nx0=goNext, sm0=goSame, mcX=mcExtra; goNext=goSame=false; mcExtra=[]; if(busy) return; lwKs=[]; if(mcFor!=null&&mcFor!==nm.value.trim()) mcX=[]; mcFor=mcX.length?nm.value.trim():null; feClr(); err.textContent=''; if(document.body.classList.contains('kbon')&&document.activeElement&&f.contains(document.activeElement)) try{ document.activeElement.blur(); }catch(x){} /* m-tk-accsave: το ανοιχτό πληκτρολόγιο κρύβει την μπάρα, άρα και το μήνυμα */ /* m-tk-lurewt: όχι βάρη από προηγούμενο πάτημα */ /* agent P2: τα επιπλέον χρώματα ισχύουν μόνο για αυτή την αποθήκευση */ /* agent P1: η σημαία δεν μένει μετά από αποτυχία· όχι διπλή αποθήκευση */ var v=ty.value, isSet=v==='set', name=nm.value.trim(), mm=byId();
    /* m-tk-onepick: πρώτα η σημαία «περιμένει επιλογή»· ποτέ η παλιά τιμή κρυφά. Παλιά κομμάτια χωρίς είδος αποθηκεύονται όπως πριν */
    outside([]); if(pTy()) return pErr(tyF,tyPick,T('Διάλεξε είδος.','Choose a kind.')); if(v==='acc'&&(pAk()||(!e&&!ak.value))) return pErr(L.ak,akPick,T('Διάλεξε είδος αξεσουάρ.','Choose an accessory kind.')); if(v==='lure'&&(pKd()||(!e&&!kd.value))) return mcExtra=mcX,pErr(L.kd,kdPick,T('Διάλεξε είδος τεχνητού.','Choose a lure kind.'));
    if(isSet){ if(!mem.rod.value){ err.textContent=T('Διάλεξε καλάμι για το σετ.','Choose a rod for the set.'); fieldErr(mem.rod.closest('.fld')||mem.rod,mem.rod); return; } if(tsAuto.checked&&!tsOn.length){ err.textContent=T('Διάλεξε τουλάχιστον μία τεχνική για την Έναρξη εξόδου.','Pick at least one technique for trip start.'); fieldErr(tsAuto.closest('.fld'),tsAuto); return; } if(!name){ var r0=mm[mem.rod.value], r1=mm[mem.reel.value]; name=(r0&&r0.name||T('Σετ','Set'))+(r1?' + '+r1.name:''); } }
    else if(!name&&v==='acc'&&acWord(ak.value)) name=acWord(ak.value,EN); /* m-tk-accsave: το ολόκληρο όνομα μπαίνει πιο κάτω (acAuto) */
    else if(!name){ name=br.value.trim(); if(!name){ err.textContent=T('Γράψε μοντέλο.','Enter a model.'); if(v==='acc') err.textContent=ak.value?T('Γράψε μοντέλο ή περιγραφή.','Enter a model or description.'):T('Διάλεξε είδος αξεσουάρ ή γράψε μοντέλο.','Choose an accessory kind or enter a model.'); else if(isPG(v)) err.textContent=T('Γράψε όνομα.','Enter a name.'); if(L.nm.hidden) fieldErr(L.br,br); else fieldErr(L.nm,nm); return; } }
    if(v==='acc'&&nm.value.trim()&&acP().need){ fieldErr(L.nm,nm,T('Το όνομα είναι του παλιού είδους. Γράψε μοντέλο ή περιγραφή.','The name is from the old kind. Enter a model or description.')); return; } /* m-tk-fix 1: «Γράψε…» μόνο αν λείπουν και μοντέλο και μάρκα */
    /* Φάση 1 τεχνητών (29/11/2026): η αποθήκευση ξεκινά από την υπάρχουσα εγγραφή και κρατά πεδία που δεν ξέρει αυτή η φόρμα (π.χ. από νεότερη έκδοση)·
       σβήνει μόνο όσα διαχειρίζεται η φόρμα, ώστε ένα πεδίο που άδειασες να φεύγει όπως πριν */
    var KEEP=Object.assign({},e||{}); ['type','name','brand','spec','notes','ts','qty','w','color','kind','sz','cord','since','lw','pe','tech','hand','drag','cap','svc','water','members','photo','lost','img','gk','glen','fk','frope','techs','lowAt','len','act','mesh','ht','nk','hooks','hsz','n','tgt','star'].forEach(function(k){ delete KEEP[k]; });
    var o=Object.assign(KEEP,{id:e?e.id:'tk'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type:v,name:name.slice(0,120),brand:isSet?'':(br.value.trim()||(e&&L.br.hidden&&e.type===v?String(e.brand||''):'')),spec:isSet?'':sp.value.replace(/\s*\n\s*/g,' · ').trim(),notes:nt.value.trim(),ts:(e&&e.ts)||Date.now()});
    if(e&&e.spec==null&&o.spec==='') delete o.spec; /* m-tk-form: παλιό κομμάτι χωρίς spec δεν παίρνει κενό spec */
    var lw0=parseInt(lowIn.value,10); if(countable({type:v})&&lowIn.value!==''&&lw0>=0) o.lowAt=Math.min(99,lw0); else if(countable({type:v})&&lowIn.value!==''&&!(lw0>=0)&&e&&e.lowAt!=null) o.lowAt=e.lowAt; else if(countable({type:v})&&lowIn.value===''&&!lowOld) o.lowAt=-1; else if(e&&e.lowAt!=null&&!countable({type:v})) o.lowAt=e.lowAt; /* κενό σε νέο = −1 (χωρίς ειδοποίηση)· παλιό κενό = όπως πριν· άκυρη τιμή κρατά την παλιά (agent P2) */ /* m-tk-form: όριο μόνο όπου υπάρχει ποσότητα· άλλο είδος κρατά το παλιό */
    var qn=parseInt(qt.value,10); if(v==='rod'||v==='reel'){ if(e&&e.qty!=null&&e.type===v) o.qty=e.qty; } /* m-tk-fix 6: καλάμι/μουλινέ χωρίς Ποσότητα· κρατούν μόνο την αποθηκευμένη (έλεγχος agent) */ else if(!isSet&&!isPG(v)&&qt.value!==''&&qn>=0) o.qty=(v==='line'||v==='leader')?((qt.value===i0.qt&&e&&e.qty!=null)?e.qty:lIn(qn)):qn;
    if(v==='acc'){ if(hasW(v,ak.value)){ var wAcc=wList(wt.value).map(wIn).filter(function(x){ return x>0&&x<5000; }); wAcc=wAcc.filter(function(x,i){ return wAcc.indexOf(x)===i; }).sort(function(a,b){ return a-b; }); if(wAcc.length) o.w=(wt.value===i0.wt&&e&&e.w)?e.w:wAcc; else delete o.w; } else delete o.w; } /* m-tk-sinker */
    if(v==='acc'||(e&&e.type==='acc')){ delete o.cl; delete o.cl2; delete o.glow; } if(v==='acc'||(e&&e.type==='acc')) delete o.shp; if(v==='acc'){ if(acNow().shp) o.shp=acNow().shp; else if(shRaw&&ak.value===shRaw.k) o.shp=shRaw.v; } /* m-tk-accshape: άγνωστο σχήμα νεότερης έκδοσης μένει όπως ήταν */ /* m-tk-acccol: άλλος τύπος ή είδος χωρίς χρώμα δεν κουβαλά κρυφά χρώματα (το color το σβήνει ήδη η λίστα πιο πάνω) */
    if(v==='acc'){ var acO=acNow(); if(acO.cl) o.cl=acO.cl; if(acO.cl2) o.cl2=acO.cl2; if(acO.glow) o.glow=true; var acC=acColor(Object.assign({kind:acO.kind},acO),EN); if(acC) o.color=acC; var acW=awOn()||!!(e&&e.type==='acc'&&hasW('acc',e.kind)); if(e&&e.type==='acc'&&acMan(o.name,e,acW)) o.cln=1; o.name=acName(o.name,acO,e&&e.type==='acc'?e:null,awOn()||!!(e&&e.type==='acc'&&hasW('acc',e.kind))); } /* και όταν το νέο είδος δεν έχει βάρος: το παλιό «· 3 g» του ονόματος μένει τελευταίο */
    awKs=[]; if(v==='acc'&&awOn()){ var awK0=awSel.slice(); awKs=awK0.slice(); awQs=Object.assign({},awQ); /* m-tk-leadwt· ό,τι ίσχυε στο πάτημα */
      if(!e&&!awK0.length&&!awNoOk){ awNx=nx0; awAskShow('none'); return; }
      if(!e&&!awDupOk){ var awD=awDups(awK0); if(awD.length){ awNx=nx0; awAskShow('dup',awD); return; } }
      if(!e){ if(awK0.length){ o.w=[awK0[0]]; if(awK0.length>1){ var aq0=awQ[awK0[0]]; if(aq0===''||aq0==null) delete o.qty; else o.qty=aq0; } } else delete o.w; }
      else if(awTouched&&awK0.length) o.w=awMulti?awK0:[awK0[0]]; else if(awTouched&&!awK0.length) delete o.w;
      if(o.w&&o.w.length===1&&(!e||(awTouched&&!awMulti))) o.name=lwNameA(o.name,awT(o.w[0])); } /* «Βαρίδι Οβίδα · 80 g» */
    if(v==='lure'){ var ws=wList(wt.value).map(wIn).filter(function(x){ return x>0&&x<5000; }); ws=ws.filter(function(x,i){ return ws.indexOf(x)===i; }).sort(function(a,b){ return a-b; }); if(ws.length) o.w=(wt.value===i0.wt&&e&&e.w)?e.w:ws; if(co.value.trim()) o.color=co.value.trim(); if(kd.value) o.kind=kd.value; else if(ownK('lure',KINDS)) o.kind=e.kind; if(lx) lx.read(o); if(e&&e.type==='lure'&&e.color&&co.value.trim()!==String(e.color).trim()&&LCK.every(function(k){ return !o[k]||o[k]===(e[k]||lx0[k]); })){ if(lcGone()) delete o.color; LCK.forEach(function(k){ delete o[k]; }); } /* ξεδιαλεγμένο χρώμα: το lx.read δεν το ξαναγεμίζει από τα ίδια παλιά πεδία */
      /* m-lure-form: κουτί (κωδικός + όνομα για τις παλιές εκδόσεις), τεχνικές, όνομα «Μοντέλο · Χρώμα» */
      var bk2=bxCur(); if(bk2) LBX.set(o,bk2,bxNames[bk2]||bxLab(bk2)); else { delete o.boxId; delete o.box; }
      var tc2=tcCur(); if(tc2.length) o.techs=tc2.slice(); else delete o.techs;
      if(tsp.length) o.tsp=tsp.slice(0,6); else delete o.tsp; /* m-lure-more */
      /* Φ3: αγκίστρια· χωρίς εργοστασιακά, τα πρώτα που γράφεις γίνονται τα «αρχικά» */
      var f0=hkFac0(), hs0=hkSel&&LH.clean(hkSel); if(f0){ o.hk0=f0; if(hs0&&!LH.eq(hs0,f0)) o.hk=hs0; else delete o.hk; } else if(hs0){ o.hk0=hs0; delete o.hk; } else { delete o.hk0; delete o.hk; } if(e&&hkSel&&!hs0&&!hkLib()){ delete o.hk0; delete o.hk; }
      if(lwOn()){ var lwK0=lwSel.slice(); lwKs=lwK0.slice(); lwQs=Object.assign({},lwQ); /* m-tk-lurewt· ό,τι ίσχυε στο πάτημα */
        if(!e&&!lwK0.length&&!lwNoOk){ mcExtra=mcX; lwNx=nx0; lwAskShow('none'); return; } /* τα επιπλέον χρώματα μένουν για το δεύτερο πάτημα */
        if(!e&&(lwK0.length||mcX.length)&&!lwDupOk){ var lwD=lwDups(lwK0,mcX); if(lwD.length){ mcExtra=mcX; lwMcX=mcX; lwNx=nx0; lwAskShow('dup',lwD); return; } }
        if(!e){ if(lwK0.length){ o.w=[lwK0[0]]; if(lwK0.length>1){ var lq0=lwQ[lwK0[0]]; if(lq0===''||lq0==null) delete o.qty; else o.qty=lq0; } } else delete o.w; }
        else if(lwTouched&&lwK0.length) o.w=lwMulti?lwK0:[lwK0[0]]; else if(lwTouched&&!lwK0.length) delete o.w; }
      var an=autoName(name); if(an) o.name=an.slice(0,120); if(mig) o.mig=1;
      if(lwOn()&&e&&lwTouched&&!lwSel.length&&lwE.length===1) o.name=lwStrip(o.name); /* ρητό «Χωρίς βάρος» */
      if(lwOn()&&o.w&&o.w.length===1&&(!e||(lwTouched&&!lwMulti))) o.name=lwName(o.name,(+o.w[0])+' g'); /* «Μοντέλο · Χρώμα · 80 g» (3 από 4 ελεγκτές· χωρίς χρώμα δύο βάρη θα είχαν ίδιο όνομα) */ /* η μετατροπή έγινε μία φορά (δεν ξαναγεμίζει όσα έσβησες) */ }
    if(v==='acc'){ if(ak.value) o.kind=ak.value; else if(e&&e.kind&&ownK('acc',ACCK)) o.kind=e.kind; /* «c:…» ή νεότερης έκδοσης */
      if(acWord(ak.value)&&!awOn()&&!e&&!awDupOk){ var acD=awDups([]); if(acD.length){ awNx=nx0; awAskShow('dup',acD); return; } } /* χάντρες, φωτάκι */
      acFx=false; acPl=acP(); if(acPl.auto||acPl.model){ o.name=acP2(o.w); delete o.cln; } if(acPl.own) o.cln=1; } /* m-tk-accsave */
    if(v==='acc'&&awGone()&&!(acPl.auto||acPl.model)) o.name=lwStripA(o.name);
    if(v==='hook'){ var hzK=hzSel.slice(), hzB=hzBase(o.name); hzKs=hzK.slice(); hzQs=Object.assign({},hzQ); /* m-tk-hooksz· agent P2: ό,τι ίσχυε στο πάτημα */
      if(!e&&!hzK.length&&!hzNoOk){ hzNx=nx0; hzAskShow('none'); return; }
      if(!e&&hzK.length&&!hzDupOk){ var hzD=hzDups(hzB,hzK); if(hzD.length){ hzNx=nx0; hzAskShow('dup',hzD); return; } }
      if(!e){ if(hzK.length){ o.sz=[hzK[0]]; o.name=hzName(hzB,hzK[0]); var hq0=hzQ[hzK[0]]; if(hq0===''||hq0==null) delete o.qty; else o.qty=hq0; } }
      else if(hzK.length&&!hzTouched&&Array.isArray(e.sz)&&e.sz.length){ o.sz=e.sz.slice(); } /* agent P2: χωρίς πάτημα τα παλιά μεγέθη μένουν όπως γράφτηκαν */ else if(!hzK.length&&hzTouched){ if(hzE.length===1&&hzSuf(o.name)===hzE[0]) o.name=hzBase(o.name); } /* m-tk-onepick: ρητό «Χωρίς μέγεθος» καθαρίζει και το όνομα */ else if(hzK.length){ o.sz=hzMulti?hzK:[hzK[0]]; if(!hzMulti&&hzE.length===1&&hzK[0]!==hzE[0]&&hzSuf(o.name)===hzE[0]) o.name=hzName(hzBase(o.name),hzK[0]); } /* agent P1: ποτέ «· 2/0 · 4/0» */
      if(hc.value.trim()) o.cord=hc.value.trim(); }
    if((v==='line'||v==='leader')&&sn.value) o.since=sn.value;
    if(v==='reel'||v==='line'||v==='leader'){ var mf=parseInt(miF.value,10), mh=parseInt(miH.value,10); if(mf>0||mh>0) o.mi={f:mf>0?mf:undefined,h:mh>0?mh:undefined}; else delete o.mi; } else delete o.mi;
    if(v==='rod'){ var ln0=num(lenI.value); if(ln0>0){ if(lenI.value===i0.len&&e&&e.type==='rod'&&e.len) o.len=e.len; else { var lm=lrIn(ln0); if(lm<0.8||lm>8){ err.textContent=T('Μήκος καλαμιού από ','Rod length from ')+B.tkDec(String(Lr(0.8)))+T(' έως ',' to ')+B.tkDec(String(Lr(8)))+' '+Ru()+'.'; fieldErr(L.len,lenI); return; } o.len=lm; } } var a1=rng(rw.value), a2=rng(rp.value); if(a1) o.lw=(rw.value===i0.rw&&e&&e.lw)?e.lw:a1.map(wIn); if(a2) o.pe=a2; if(actV) o.act=actV; else if(e&&e.type==='rod'&&e.act&&ACTS.indexOf(e.act)<0) o.act=e.act; /* agent P2: τιμή από νεότερη έκδοση μένει */ if(rt.value) o.tech=rt.value; }
    if(v==='reel'){ if(ha.value) o.hand=ha.value; var dv=num(dr.value); if(dv>0) o.drag=(dr.value===i0.dr&&e&&e.drag)?e.drag:dIn(dv); var cc=pairs(cp.value).map(function(c){ return [c[0],lIn(c[1])]; }); if(cc.length) o.cap=(cp.value===i0.cp&&e&&e.cap)?e.cap:cc; if(sv.value) o.svc=sv.value; }
    if(isPG(v)){ var nl=parseInt(pLen.value,10); if((v==='net'||v==='ll')&&nl>0){ if(nl>20000){ err.textContent=T('Μήκος έως 20.000 m.','Length up to 20,000 m.'); fieldErr(L.pl,pLen); return; } o.len=nl; }
      if(v==='net'){ var nmh=num(pMesh.value), nht=num(pHt.value); if(nmh>0) o.mesh=(pMesh.value===i0g.mesh&&e&&e.mesh)?e.mesh:nmh; if(nht>0) o.ht=(pHt.value===i0g.ht&&e&&e.ht)?e.ht:nht; if(pNk.value) o.nk=pNk.value; }
      if(v==='ll'){ var nh=parseInt(pHooks.value,10); if(nh>0) o.hooks=nh; if(pHsz.value.trim()) o.hsz=pHsz.value.trim().slice(0,12); }
      if(v==='trap'){ var np=parseInt(pN.value,10); if(np>0) o.n=np; if(pTgt.value.trim()) o.tgt=pTgt.value.trim().slice(0,60); }
      if(pStar.checked) o.star=true; }
    if(v==='gun'){ if(gk.value) o.gk=gk.value; var gn=parseInt(gl.value,10); if(gn>=30&&gn<=200) o.glen=gn; }
    if(v==='float'){ if(fk.value) o.fk=fk.value; var fn=parseInt(fr2.value,10); if(fn>=1&&fn<=100) o.frope=fn; }
    if(wa.value&&!isSet&&!isPG(v)&&SPEARTY.indexOf(v)<0) o.water=wa.value;
    if(libI&&!isSet) o.img=libI;
    if(e&&e.lost) o.lost=e.lost; if(isSet){ o.members=['rod','reel','line','leader'].map(function(k){ return mem[k].value; }).filter(Boolean); if(tkSel.value) o.tech=tkSel.value; delete o.techs0; if(tsAuto.checked) o.techs=tsOn.slice(); else if(tsOn.length) o.techs0=tsOn.slice(); }
    var ph=Promise.resolve(); if(newBlob){ o.photo=true; ph=S().Photos.put('tk-'+o.id,newBlob).then(function(){ urls['tk-'+o.id]=null; }); } else if(rmPh){ ph=S().Photos.del('tk-'+o.id).catch(function(){}); } else if(e&&e.photo) o.photo=true;
    var nx=nx0&&!e, keepK={kind:kd.value,bx:bxPicked,bxn:bxNames[bxPicked],techs:tcSel?tcSel.slice():null,lib:fromLib,same:sm0?nm.value.trim():'',wt:sm0?wt.value:'',sp:sm0?sp.value:'',low:sm0?lowIn.value:''}; busy=true; keepK.ak=v==='acc'?ak.value:''; /* m-tk-accsave */ [].forEach.call(f.querySelectorAll('.tksavebar button'),function(x){ x.disabled=true; });
    ph.catch(function(){}).then(function(){ busy=false; mcExtra=mcX; mcFor=nm.value.trim(); /* m-tk-formsafe: αν αποτύχει η εγγραφή, η επόμενη προσπάθεια γράφει πάλι όλα τα χρώματα, μόνο για το ίδιο μοντέλο */ [].forEach.call(f.querySelectorAll('.tksavebar button'),function(x){ x.disabled=false; }); if(e&&!S().get('tackle',e.id)){ err.textContent=T('Το κομμάτι διαγράφηκε από άλλη συσκευή. Κλείσε τη φόρμα· αν το θέλεις, πρόσθεσέ το ξανά.','This item was deleted on another device. Close the form and add it again if you want it.'); return; } /* ChatGPT P1: όχι ανάσταση μέσω R1 */ /* m-tk-stock-b: σε υπάρχον μετρήσιμο κομμάτι η Ποσότητα της φόρμας γίνεται «Μέτρησα» (γεγονός), όχι απευθείας εγγραφή· αλλαγή κουτιού = μετακίνηση */
    var SK=B.tkStock, skOn=!!(e&&SK&&e.qty!=null&&{lure:1,hook:1,acc:1,line:1,leader:1}[v]&&e.type===v), skQ=skOn&&o.qty!=null&&qt.value!==i0.qt?o.qty:null, qOff=skOn&&String(qt.value).trim()===''&&String(i0.qt).trim()!=='', reOn=!!(e&&SK&&e.qty==null&&o.qty!=null&&{lure:1,hook:1,acc:1,line:1,leader:1}[v]&&e.type===v&&(SK.index()[e.id]||[]).length); if(qOff){ delete o.qty; delete o.qtyV; delete o.qtyT; } else if(skOn){ if(e.qty!=null) o.qty=e.qty; else delete o.qty; if(e.qtyV!=null) o.qtyV=e.qtyV; } if(reOn) o.qtyV=o.qty; /* ChatGPT P1 (γύρος 4): άδειο πεδίο = «χωρίς μέτρηση»· ξανά ποσότητα μετά = νέα μέτρηση, όχι διαφορά από τα παλιά γεγονότα */
    /* m-tk-onepick: ό,τι ξεδιάλεξες εδώ σβήνεται μόνο αν η τωρινή εγγραφή έχει ακόμη την παλιά τιμή· αλλιώς μένει ό,τι διάλεξε το άλλο κινητό */
    if(e&&e.type===o.type){ var kR=S().get('tackle',e.id), kJ=function(x){ return x==null||x===''?'':JSON.stringify(x); }; if(kR&&!kR.deleted&&kR.type===e.type) (v==='acc'?['shp','cl','cl2','w']:v==='lure'?['color','water','w','hk','hk0']:v==='hook'?['sz']:['act','water']).forEach(function(k){ if(!kJ(e[k])||kJ(o[k])||!kJ(kR[k])||kJ(kR[k])===kJ(e[k])) return; if(k==='shp'&&(o.kind!==e.kind||kR.kind!==e.kind)) return; o[k]=e[k]; if(k==='color'||k==='w'||k==='sz') if(o.name===e.name||nm.value.trim()===String(e.name||'').trim()) o.name=e.name; }); }
    if(e&&v==='lure'&&lcGone()&&o.color===e.color) LCK.forEach(function(k){ if(e[k]!=null) o[k]=e[k]; else delete o[k]; }); /* το άλλο κινητό έβαλε άλλο χρώμα: μένουν όλα τα δικά του */
    if(e&&(v==='hook'||v==='lure')&&nm.value.trim()===String(e.name||'').trim()){ var nR=S().get('tackle',e.id), nF=v==='hook'?hzBase:lwStrip; if(nR&&nR.name!==e.name&&o.name!==e.name&&o.name===nF(e.name)) o.name=nF(nR.name); } /* το άλλο κινητό άλλαξε το όνομα: κόβεται μόνο η κατάληξη από το δικό του */
    if(e&&e.type==='acc'&&o.type==='acc'){ var sR=S().get('tackle',e.id); if(sR&&shClash(e,o,sR,B.tkMerge3(e,Object.assign({},o),sR))) o.shp=''; } /* m-tk-accshape: πριν από το acRe (αλλάζει το o.kind)· κενό (όχι σβησμένο), ώστε να κερδίσει στη συγχώνευση */
    if(e&&o.type==='acc'){ var acR=S().get('tackle',e.id), acM=acR?B.tkMerge3(e,Object.assign({},o),acR):null; if(acM&&acM.type==='acc'&&(acSig(acM)!==acSig(o)||String(acM.kind||'')!==String(o.kind||''))){ acRe(acM,[o,acR,e]); ['kind','cl','cl2','glow','color','name'].forEach(function(k){ if(acM[k]==null) delete o[k]; else o[k]=acM[k]; }); } } /* m-tk-acccol (agent δεδομένων P1): τα τελικά πεδία χρώματος και το όνομα συμφωνούν και όταν άλλο κινητό άλλαξε χρώμα με τη φόρμα ανοιχτή */
    if(e&&e.type==='acc'&&o.type==='acc'){ var aR=S().get('tackle',e.id); acBk=!!(aR&&acPl&&!acPl.auto&&!acPl.model&&!acPl.own&&!acIsAuto(e)&&(acIsAuto(aR)||aR.name!==e.name)&&nm.value.trim()===String(e.name||'').trim()); /* το άλλο κινητό καθάρισε το όνομα· εδώ δεν το άγγιξες */ var aM=aR?B.tkMerge3(e,Object.assign({},o),aR):null; if(aM) shFin(e,o,aM); if(aM&&aM.type==='acc'&&acPl&&(acPl.auto||acPl.model||acBk)&&(+aR._u||0)!==(+e._u||0)){ acFx=true; var aX={kind:aM.kind,shp:aM.shp,cl:aM.cl,cl2:aM.cl2,glow:aM.glow}, aT=function(g){ return aM.kind==='float'?B.tkDec(String(awR1(g)))+' g':awT(g); };
      if(acPl.model) o.name=acModel(nm.value,aX,acOld(),aM.w&&aM.w.length===1?aT(+aM.w[0]):''); /* εδώ το μοντέλο, στο άλλο κινητό το βάρος ή το χρώμα */
      else if(!acIsAuto(aR)&&aR.name!==e.name){ var aY=acRe(Object.assign({},aM,{name:aR.name,cln:aR.cln}),[aR]); if(!aR.cln&&aM.w&&aM.w.length===1&&JSON.stringify(aM.w)!==JSON.stringify(aR.w)) aY.name=lwNameA(aY.name,aT(+aM.w[0])); o.name=aY.name; if(aR.cln) o.cln=aR.cln; } /* το άλλο κινητό έγραψε μοντέλο: μένει εκείνο, με τα τελικά χρώματα και βάρος */
      else if(acWord(aM.kind)) o.name=acBuild(aX,acSuf(aM.w,aR.name,aR,aT,aM.kind)); } } /* m-tk-accsave: αυτόματο όνομα από τα ΤΕΛΙΚΑ πεδία */
    if(acFx&&awGone()&&!B.tkMerge3(e,o,S().get('tackle',e.id)).w) o.name=lwStripA(o.name);
    var oM=e?B.tkMerge3(e,o,S().get('tackle',e.id)):o; if(oM.type==='acc'){ if(e) shFin(e,o,oM); if(oM.shp==='') delete oM.shp; if(acFx){ oM.name=o.name; if(acBk&&acIsAuto(oM)) delete oM.cln; } } if(!put(oM,{retry:function(){ if(!f.isConnected) return; goNext=nx0; goSame=sm0; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); }})){ if(!e&&newBlob) try{ S().Photos.del('tk-'+o.id).catch(function(){}); }catch(z5){} return; } /* m-tk-formsafe (agent δεδομένων): «Δοκίμασε ξανά» = ξανά όλη η αποθήκευση· πριν έγραφε μόνο το πρώτο, η φόρμα έμενε ανοιχτή και η επόμενη Αποθήκευση το ξανάγραφε */
    if(reOn){ var rr=S().get('tackle',e.id), rb=SK.boxOf(rr); SK.count(rr,rb,o.qty); var Lr=SK.state(S().get('tackle',e.id)); Object.keys(Lr.box).forEach(function(k){ if(k!==rb&&Lr.box[k]) SK.count(S().get('tackle',e.id),k,0); }); }
    if(skOn&&!qOff){ var b0=SK.boxOf(e), b1=SK.boxOf(oM), L0=SK.state(S().get('tackle',e.id)||e); var p0=Object.keys(L0.box).filter(function(k){ return L0.box[k]>0; }), src=(L0.box[b0]||0)>0?b0:(p0.length===1?p0[0]:null); if(b0!==b1&&L0.has&&src&&src!==b1) SK.move(S().get('tackle',e.id),src,b1,L0.box[src]); /* ChatGPT P1 (γύρος 6): πηγή = το πραγματικό κουτί με απόθεμα */ if(skQ!=null){ var Lq=SK.state(S().get('tackle',e.id)), pos=Object.keys(Lq.box).filter(function(k){ return Lq.box[k]>0; }), bq=b0===b1&&pos.length===1?pos[0]:b1; SK.count(S().get('tackle',e.id),bq,skQ); } } /* ChatGPT P1 (γύρος 5): όλα μετακινήθηκαν σε άλλο κουτί → η Ποσότητα της φόρμας μετρά εκείνο το κουτί, όχι το κουτί της εγγραφής */ /* m-store-guard: η φόρμα μένει ανοιχτή · m-tk-stock-a R1: μόνο ό,τι άλλαξε η φόρμα */ if(oM.type==='lure'&&oM.boxId&&String(oM.boxId).indexOf('c:')===0&&oM.box&&(!e||e.boxId!==o.boxId||e.box!==o.box)) B.lureBags.setBoxName(oM.boxId,oM.box); /* m-tk-stock-a: το όνομα του κουτιού ταξιδεύει και άδειο· μόνο όταν το άλλαξε η φόρμα */ if(o.type==='lure'&&o.kind) kindRecAdd(o.kind); /* m-tk-polish Α: «Πρόσφατα» */ var mcN=0, mcIds=[], mcOk=true; if(o.type==='lure'&&!e&&mcX.length){ var oB=lwOn()?lwStrip(o.name):o.name, suf=o.color?' · '+o.color:''; mcX.forEach(function(r,i){ if(!mcOk) return; var c2=Object.assign({},o,{id:'tk'+Date.now().toString(36)+i+Math.random().toString(36).slice(2,5),color:r.c,qty:r.n}); if(r.n==='') delete c2.qty; /* όπως η κύρια εγγραφή */ delete c2.photo; delete c2.img; if(!r.c) delete c2.color; if(suf&&oB.slice(-suf.length)===suf) c2.name=(oB.slice(0,-suf.length)+(r.c?' · '+r.c:'')).slice(0,120); else c2.name=(oB+(r.c&&!suf&&findLibRow()?' · '+r.c:'')).slice(0,120); /* χωρίς χρώμα στην πρώτη: «Μοντέλο · Ροζ» */ var wv=num(r.w); if(r.g>0) c2.w=[+r.g]; else if(!lwOn()&&wv>0&&wv<5000) c2.w=[wIn(wv)]; else if(lwOn()) delete c2.w; /* agent P1: με κουμπιά βάρους μόνο γραμμάρια της Βιβλιοθήκης (όχι 79,9 από oz) */ if(lwOn()&&c2.w&&c2.w.length===1) c2.name=lwName(c2.name,(+c2.w[0])+' g'); if(put(c2,{quiet:true})){ mcN++; mcIds.push(c2.id); } else mcOk=false; }); } /* m-tk-polish Β: μία εγγραφή ανά χρώμα· m-tk-lurewt (agent P1): όνομα με το δικό του βάρος, όλα ή τίποτα */ var hzIds=[]; if(o.type==='hook'&&!e&&hzKs.length>1){ var hzB2=hzBase(o.name), hzOk=true; hzKs.slice(1).forEach(function(z,i){ if(!hzOk) return; var c2=Object.assign({},o,{id:'tk'+Date.now().toString(36)+'h'+i+Math.random().toString(36).slice(2,5),name:hzName(hzB2,z),sz:[z]}), q=hzQs[z]; if(q===''||q==null) delete c2.qty; else c2.qty=q; delete c2.photo; if(newBlob) c2.photo=true; if(put(c2,{quiet:true})){ hzIds.push(c2.id); if(newBlob){ try{ S().Photos.put('tk-'+c2.id,newBlob).catch(function(){}); }catch(z2){} } } else hzOk=false; });
      if(!hzOk){ [o.id].concat(hzIds).forEach(function(id){ S().remove('tackle',id); if(newBlob){ try{ S().Photos.del('tk-'+id); }catch(z3){} } }); /* agent P1: χωρίς «Δοκίμασε ξανά» που γράφει μόνο ένα· P2: και οι φωτογραφίες */ draw(); err.textContent=T('Δεν αποθηκεύτηκαν τα μεγέθη. Δοκίμασε ξανά.','The sizes weren’t saved. Try again.'); return; } } /* m-tk-hooksz (agent P0): όλα ή τίποτα */
      if(o.type==='lure'&&!e&&lwKs.length>1&&mcOk){ lwKs.slice(1).forEach(function(g,i){ if(!mcOk) return; var c2=Object.assign({},o,{id:'tk'+Date.now().toString(36)+'w'+i+Math.random().toString(36).slice(2,5),w:[g],name:lwName(o.name,(+g)+' g')}), q=lwQs[g]; if(q===''||q==null) delete c2.qty; else c2.qty=q; delete c2.photo; if(newBlob) c2.photo=true; if(put(c2,{quiet:true})){ hzIds.push(c2.id); if(newBlob){ try{ S().Photos.put('tk-'+c2.id,newBlob).catch(function(){}); }catch(z2){} } } else mcOk=false; }); } /* m-tk-lurewt: μία εγγραφή ανά βάρος, ίδιο χρώμα / κουτί / τεχνικές / εικόνα */
      if(o.type==='acc'&&!e&&awKs.length>1&&mcOk){ awKs.slice(1).forEach(function(g,i){ if(!mcOk) return; var c2=Object.assign({},o,{id:'tk'+Date.now().toString(36)+'a'+i+Math.random().toString(36).slice(2,5),w:[g],name:lwNameA(o.name,awT(g))}), q=awQs[g]; if(q===''||q==null) delete c2.qty; else c2.qty=q; delete c2.photo; if(newBlob) c2.photo=true; if(put(c2,{quiet:true})){ hzIds.push(c2.id); if(newBlob){ try{ S().Photos.put('tk-'+c2.id,newBlob).catch(function(){}); }catch(z4){} } } else mcOk=false; }); } /* m-tk-leadwt: μία εγγραφή ανά βάρος */
      if(!mcOk){ [o.id].concat(mcIds,hzIds).forEach(function(id){ S().remove('tackle',id); if(newBlob){ try{ S().Photos.del('tk-'+id); }catch(z3){} } }); draw(); err.textContent=o.type==='lure'?T('Δεν αποθηκεύτηκαν όλα τα τεχνητά. Δοκίμασε ξανά.','Not all lures were saved. Try again.'):T('Δεν αποθηκεύτηκαν όλα τα βάρη. Δοκίμασε ξανά.','Not all weights were saved. Try again.'); return; } /* m-tk-lurewt: όλα ή τίποτα, και τα χρώματα */
      if(o.type==='lure'&&(hzIds.length||(mcIds.length&&lwOn()))) hzIds=mcIds.concat(hzIds); /* ψαράς P1: «Αποθηκεύτηκαν N τεχνητά» με Αναίρεση και από το φύλλο */ if(isPG(o.type)&&o.star) items().forEach(function(x){ if(x.id!==o.id&&x.type===o.type&&x.star){ var y=Object.assign({},x); delete y.star; put(y); } }); /* m-tk-gear: μία ★ ανά τύπο */ if(isPG(o.type)) tab='gear'; /* ChatGPT P2: τα εργαλεία δεν είναι στο «Όλα» */ if(nx) closeNext(sh); else sh.close(); draw();
      if(hzIds.length){ var hzAll=[o.id].concat(hzIds), hzW=hzAll.map(function(id){ return S().get('tackle',id); }); B.toast(T('Αποθηκεύτηκαν ','Saved ')+hzAll.length+(o.type==='lure'?T(' τεχνητά.',' lures.'):o.type==='acc'?T(' βάρη.',' weights.'):T(' μεγέθη.',' sizes.')),8000,{label:T('Αναίρεση','Undo'),fn:function(){ var kept=0; hzAll.forEach(function(id,i){ var c=S().get('tackle',id), w=hzW[i]; if(!c) return; if(w&&(c._u!=null&&w._u!=null?c._u===w._u:tkJ(c)===tkJ(w))&&!hzRef(id)){ S().remove('tackle',id); if(c.photo){ try{ S().Photos.del('tk-'+id); }catch(x){} } } else kept++; }); draw(); if(kept) B.toast(kept+T(' άλλαξαν στο μεταξύ και έμειναν.',' changed meanwhile and were kept.'),5000); }}); /* agent P0: Αναίρεση μόνο όσων δεν άλλαξαν */ if(nx) form(null,{type:v,lib:keepK.lib&&!keepK.same,keep:keepK}); return; }
      if(mcN){ B.toast(T('Αποθηκεύτηκαν ','Saved ')+(mcN+1)+T(' χρώματα.',' colours.')); return; }
      if(!nx){ B.toast(T('Αποθηκεύτηκε.','Saved.')); return; }
      /* «Προστέθηκε …» με Αναίρεση 8″ και αμέσως πίσω στη Βιβλιοθήκη */
      B.toast(T('Προστέθηκε: ','Added: ')+(o.name||'')+(o.color&&o.type!=='acc'?' · '+o.color:''),8000,{label:T('Αναίρεση','Undo'),fn:function(){ S().remove('tackle',o.id); draw(); }});
      form(null,{type:v,lib:keepK.lib&&!keepK.same,keep:keepK}); }); });
  [ty,ak,nm].forEach(function(x){ x.addEventListener('change',function(){ if(feI===nm&&(x!==nm||nm.value.trim())) feClr(); }); }); f.addEventListener('change',function(ev){ if(feI&&ev.target===feI&&feI!==nm) feClr(); }); /* άλλο είδος ή μοντέλο από τη Βιβλιοθήκη */
  f.addEventListener('input',function(ev){ if(feI&&ev.target===feI) feClr(); if(err.textContent) err.textContent=''; }); /* m-tk-accsave: το μήνυμα φεύγει μόλις γράψεις */
  var sh=B.sheet({title:e?T('Επεξεργασία','Edit'):T('Νέο κομμάτι','New item'),body:f,cls:'tkform',onclose:function(){ setTimeout(function(){ if(!f.isConnected) gOff(); },900); }}); /* η φόρμα μπορεί να ξαναφανεί με ‹ */
  /* m-tk-formsafe T15 (audit 24/12): ✕, πάτημα έξω, σύρσιμο, Esc, Back και ‹ δεν πετούν πια αλλαγές χωρίς ερώτηση. Συγκρίνει τι έχει η φόρμα με το πώς ήταν πριν αγγίξεις·
     ό,τι συμπληρώνει μόνη της η Βιβλιοθήκη ανάμεσα στα πατήματα δεν μετρά. Σε νέο κομμάτι μόνο το Είδος δεν είναι αλλαγή. Τα κλεισίματα από κώδικα (αποθήκευση, διαγραφή) περνούν. */
  function gSig(){ var a=[nm,br,sp,nt,qt,wt,co,hs,hc,sn,sv,miF,miH,rw,rp,rt,ha,dr,cp,lenI,gk,gl,fk,fr2,pLen,pMesh,pHt,pNk,pHooks,pHsz,pN,pTgt,wa,lowIn,tkSel,mem.rod,mem.reel,mem.line,mem.leader,hzOin,awOin,acOin].map(function(x){ return String(x.value).trim(); }), lxo={}; try{ if(lx&&isLure()) lx.read(lxo); }catch(x){}
    return JSON.stringify([a,pStar.checked,tsAuto.checked,tsOn,actV,bxPicked,bxNames,tcSel,tsp,hkSel,hzSel,hzQ,lwSel,lwQ,awSel,awQ,shV,acS.c,!!acS.glow,lxo,rmPh,newBlob?(newBlob._g=newBlob._g||++gN):0,e?[ty.value,ak.value,kd.value,pTy(),pAk(),pKd()]:0]); }
  function gTx(){ return JSON.stringify([nm.value,br.value,sp.value,nt.value,newBlob?1:0]); } function gSet(){ gBase=gSig(); gTxt=gTx(); }
  /* μόνο άλλαξε είδος = νέα αφετηρία· αν το είδος το έφερε μοντέλο της Βιβλιοθήκης ή η Ετικέτα, είναι αλλαγή (agent κώδικα P1) */
  function gRun(){ clearTimeout(gT); gT=0; if(!gOn) return; var k=gKind&&gTx()===gTxt; gKind=false; if(k){ gSet(); gClean=true; } else gClean=gSig()===gBase; }
  function gPre(){ if(gT) gRun(); if(gOn&&gClean) gSet(); } /* πριν από κάθε πάτημα: ό,τι ήρθε μόνο του ως εδώ είναι η νέα αφετηρία */
  function gEv(ev){ if(!e&&gClean&&ev.type==='change'&&(ev.target===ty||ev.target===ak||ev.target===kd)) gKind=true; clearTimeout(gT); gT=setTimeout(gRun,60); }
  var gL=[['pointerdown',gPre],['keydown',gPre],['click',gEv],['input',gEv],['change',gEv]]; gL.forEach(function(x){ document.addEventListener(x[0],x[1],true); });
  function gOff(){ if(!gOn) return; gOn=false; clearTimeout(gT); gL.forEach(function(x){ document.removeEventListener(x[0],x[1],true); }); }
  function gDirty(){ if(gT) gRun(); return gOn&&!gClean; }
  /* save: με «Αποθήκευση» · go: τι γίνεται αν πεις να χαθούν οι αλλαγές */
  function gOpen(go){ if(nt.value.trim()||newBlob) gAsk(false,function(){ go(true); },T('άνοιξε αυτό που έχεις','open the one you have')); else go(); } /* «Έχεις ήδη… Άνοιξέ το»: σημειώσεις και φωτογραφία δεν χάνονται σιωπηλά */
  function gAsk(save,go,act){ if(gSh) return; try{ var ae=document.activeElement; if(ae&&f.contains(ae)) ae.blur(); }catch(x){}
    var end=function(fn){ return function(){ var s0=gSh; if(!s0) return; s0.close(); if(fn) fn(); }; };
    gSh=B.sheet({title:T('Μη αποθηκευμένες αλλαγές','Unsaved changes'),stack:true,cls:'tkleave',onclose:function(){ gSh=null; },body:h('div',{class:'tkleaveb'},h('p',{class:'sub',id:'tklvp',text:save?(e?T('Έχεις αλλαγές σε αυτό το κομμάτι.','You have changes to this item.'):T('Αυτό το κομμάτι δεν έχει γραφτεί στον Εξοπλισμό σου.','This item is not in your tackle yet.')):T('Έχεις αλλαγές που δεν γράφτηκαν. Αποθήκευσέ τες πρώτα, αλλιώς χάνονται.','You have unsaved changes. Save them first, or they are lost.')}),
      save?h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:end(function(){ goNext=goSame=false; if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true})); })}):null,
      h('button',{type:'button',class:'btn full'+(save?'':' pri'),text:T('Πίσω στη φόρμα','Back to the form'),onclick:end()}),
      h('button',{type:'button',class:'btn full del',text:save?T('Κλείσε χωρίς αποθήκευση','Close without saving'):T('Χωρίς τις αλλαγές: ','Without the changes: ')+act,onclick:end(go)}))});
    /* διπλό πάτημα στο ✕ δεν κλείνει την ερώτηση· ο αναγνώστης οθόνης πάει στον τίτλο της */
    try{ var q0=gSh.el.previousElementSibling, t0=gSh.el.querySelector('header h2'); gSh.el.setAttribute('aria-describedby','tklvp'); if(q0&&q0.classList.contains('scrim')){ q0.style.pointerEvents='none'; setTimeout(function(){ q0.style.pointerEvents=''; },450); } if(t0){ t0.tabIndex=-1; setTimeout(function(){ try{ t0.focus({preventScroll:true}); }catch(x){} },60); } }catch(x){} }
  var gCl=sh.close; sh.close=function(q,how){ var hu=(how==='user'||how==='back')&&!sh._go; if(hu&&busy){ B.toast(T('Αποθηκεύεται…','Saving…'),1500); return; } /* γράφεται τώρα: περιμένει το αποτέλεσμα */ if(hu&&gDirty()){ gAsk(true,function(){ gCl(q,how); }); return; } return gCl(q,how); };
  /* «Χάθηκε ένα», «Μέτρηση», «Μετακίνηση», «Συντηρήθηκε», «Αρχειοθέτηση» μέσα στην Επεξεργασία κλείνουν τη φόρμα: ίδια ερώτηση πριν */
  if(e) f.addEventListener('click',function(ev){ var b=ev.target.closest&&ev.target.closest('button'); if(!b||gPass||!(quick&&quick.contains(b)||b.classList.contains('larch'))||!gDirty()) return; ev.preventDefault(); ev.stopImmediatePropagation(); gAsk(false,function(){ gPass=true; try{ b.click(); } finally{ gPass=false; } },b.textContent.replace(/[✔›]/g,'').trim()); },true);
  try{ var svB=f.querySelector('.tksavebar'), svS=f.closest('.body'); if(svS&&window.ResizeObserver) new ResizeObserver(function(){ svS.style.scrollPaddingBottom=(svB.offsetHeight+8)+'px'; }).observe(svB); }catch(x){} /* m-tk-accsave: το πραγματικό ύψος της μπάρας (με μήνυμα ή μεγάλα γράμματα είναι ψηλότερη) */
  /* m-tk-sheets T6 (agent P2): ένα δεύτερο γρήγορο πάτημα (π.χ. στο ＋) πέφτει στο σκοτεινό φόντο και θα έκλεινε τη νέα φόρμα· για 450 ms το φόντο δεν πιάνει πατήματα */
  try{ var scr=sh.el.previousElementSibling; if(scr&&scr.classList.contains('scrim')){ scr.style.pointerEvents='none'; setTimeout(function(){ scr.style.pointerEvents=''; },450); } }catch(x){}
  if(opt.keep&&!e){ var K=opt.keep, man=!K.lib||!!K.same; /* agent P1: στη ροή Βιβλιοθήκης το επόμενο μοντέλο φέρνει δικό του είδος/κουτί/τεχνικές */
    if(K.ak&&ty.value==='acc'&&!K.lib){ ak.value=K.ak; try{ ak.dispatchEvent(new Event('change',{bubbles:true})); }catch(z){} } /* m-tk-accsave: ίδιο είδος· βάρη, ποσότητα και χρώμα ξεκινούν άδεια */
    if(K.kind&&kd.value!==K.kind){ kd.value=K.kind; try{ kd.dispatchEvent(new Event('change',{bubbles:true})); }catch(z){} if(!man) auto.push([kd,K.kind]); } if(K.bx&&man){ bxPicked=K.bx; if(K.bxn) bxNames[K.bx]=K.bxn; } if(K.techs&&man) tcSel=K.techs.slice();
    if(K.same){ nm.value=K.same; nm.dispatchEvent(new Event('change',{bubbles:true})); if(K.lib) fromLib=true; if(K.wt) wt.value=K.wt; if(K.sp&&!sp.value) sp.value=K.sp; if(K.low) lowIn.value=K.low; setTimeout(function(){ try{ colBox.scrollIntoView({block:'center'}); }catch(z){} },120); } lvis(); nxVis(); } /* ChatGPT: ίδιο μοντέλο, μέγεθος, βάρος, κουτί, τεχνικές· κατευθείαν στο χρώμα */ /* κρατά είδος, κουτί, τεχνικές· «ίδιο μοντέλο» ξαναγράφει και το μοντέλο */
  if(opt.hookFrom&&!e){ var hf=opt.hookFrom; /* m-tk-hooksz: «＋ Άλλο μέγεθος» = νέο κομμάτι με τα ίδια στοιχεία, χωρίς id, απόθεμα, μέρη, 📌 */ nm.value=hzBase(hf.name||''); if(hf.brand&&!br.value) br.value=hf.brand; if(hf.spec&&!sp.value){ sp.value=hf.spec; } if(hf.cord&&!hc.value) hc.value=hf.cord; if(hf.notes&&!nt.value) nt.value=hf.notes; if(hf.water) wa.value=hf.water; if(hf.lowAt!=null&&+hf.lowAt>=0) lowIn.value=String(hf.lowAt); try{ nm.dispatchEvent(new Event('change',{bubbles:true})); }catch(z){} if(hf.img&&!libI) libI=hf.img; if(hf.photo){ try{ S().Photos.get('tk-'+hf.id).then(function(bl){ if(bl&&!newBlob){ newBlob=bl; try{ pv.src=URL.createObjectURL(bl); pv.hidden=false; rmB.hidden=false; }catch(z){} } }).catch(function(){}); }catch(z){} } /* ChatGPT P2: και η φωτογραφία */ vis(); lvis(); hzPaint(); }
  if(e&&e.type==='hook') libK('hook').then(function(){ var b=hzBase(e.name).trim().toLowerCase(); libRows('hook').some(function(r){ if(r&&(r[1]+' '+r[2]).trim().toLowerCase()===b&&r[3]&&r[3].sz){ hzLib(r[3].sz); return true; } return false; }); }).catch(function(){});
  nxVis(); nm.addEventListener('input',nxVis); nm.addEventListener('change',nxVis);
  clearTimeout(gT); gT=0; gKind=false; gClean=true; gSet(); gOn=true; /* m-tk-formsafe: αφετηρία = η φόρμα όπως άνοιξε, μαζί με ό,τι ήρθε έτοιμο («＋ Άλλο μέγεθος», «& επόμενο») */
  if(opt.lib&&!e&&LIBK.indexOf(ty.value)>=0) setTimeout(function(){ brw.__resume=true; brw.click(); },60); /* 2/12/2026 (Dinos): χωρίς αυτόματο focus στο «Όνομα»· το πληκτρολόγιο έσπρωχνε τα εικονίδια «Είδος» προς τα πάνω */
}

/* ---------- «Τι να χρησιμοποιήσω για…» ---------- */
function findSp(q){ q=(q||'').trim().toLowerCase(); if(!q) return null; var db=window.SPECIES_DB||[], r=null;
  var nm=function(s){ return String(s||'').split('/').map(function(x){ return x.trim().toLowerCase(); }); }; /* m-sp-names: κάθε όνομα χωριστά («Σαργός / Σορκός» → «σαργός», «σορκός») */
  db.some(function(d){ if((d[0]&&(d[0].toLowerCase()===q||nm(d[0]).indexOf(q)>=0))||(d[1]&&d[1].toLowerCase()===q)||(d[2]&&d[2].toLowerCase()===q)){ r=d; return true; } return false; });
  if(!r) db.some(function(d){ if((d[0]&&d[0].toLowerCase().indexOf(q)>=0)||(d[1]&&d[1].toLowerCase().indexOf(q)>=0)){ r=d; return true; } return false; }); return r; }
B.tkFindSp=findSp; /* για τα tests (m-sp-names) */
function advise(qs,out){
  out.replaceChildren(); var sp=findSp(qs); if(!sp){ out.append(h('p',{class:'sub',text:T('Δεν βρήκα αυτό το ψάρι. Δοκίμασε το όνομα όπως στη λίστα.','Fish not found. Try the name as in the list.')})); return; }
  var lat=sp[2], G=(window.TACKLE_GUIDE||{})[lat], inv=items(), info=byId(), sec=function(t,lines,note){ var c=h('div',{class:'card advc'},h('h3',{class:'h3',style:{marginTop:'0'},text:t})); lines.forEach(function(l){ c.append(h('div',{class:'lyrow'},h('span',{text:l}))); }); if(note) c.append(h('p',{class:'sub',style:{margin:'6px 0 0'},text:note})); out.append(c); };
  out.append(h('h3',{class:'h3',text:(EN?(sp[1]||sp[0]):(sp[0]||sp[1]))+' · '+lat}));
  var bs=bites().filter(function(b){ return !b.miss&&(b.latin===lat||(b.species&&((sp[0]&&b.species.toLowerCase()===sp[0].toLowerCase())||(sp[1]&&b.species.toLowerCase()===sp[1].toLowerCase())))); });
  var term={}, setup={}, n=0;
  bs.forEach(function(b){ if(!b.tk||!b.tk.length) return; n++; var c=bc(b);
    b.tk.forEach(function(id){ var x=info[id]; if(!x) return;
      if(x.type==='lure'){ var g=b.tkw&&b.tkw[id], hk=b.tkh&&b.tkh[id]&&info[b.tkh[id]], k=x.name+(g?' '+W(g)+' '+Wu():'')+(hk?' + '+hk.name+(b.tks&&b.tks[b.tkh[id]]?' '+b.tks[b.tkh[id]]:''):''); term[k]=(term[k]||0)+c; }
      else if(x.type==='rod'||x.type==='reel'){ var k2=tyN(x.type,true)+': '+x.name; setup[k2]=(setup[k2]||0)+c; } }); });
  var top=function(o){ return Object.keys(o).sort(function(a,b){ return o[b]-o[a]; }).slice(0,3); };
  if(n) sec(T('Από τα δικά σου ψάρια (','From your own catches (')+n+')',top(term).map(function(k){ return k+' · '+term[k]; }).concat(top(setup).map(function(k){ return k+' · '+setup[k]; })));
  else sec(T('Από τα δικά σου ψάρια','From your own catches'),[],T('Δεν έχεις ακόμα ψάρια αυτού του είδους με καταγεγραμμένο εξοπλισμό.','No catches of this fish with recorded tackle yet.'));
  if(G){ var cd=window.AlkyonCore&&AlkyonCore.getCond&&AlkyonCore.getCond(), wave=cd&&cd.wave!=null?+cd.wave:null;
    var lures=inv.filter(function(x){ return x.type==='lure'&&x.kind&&G.k.indexOf(x.kind)>=0; }).sort(function(a,b){ return G.k.indexOf(a.kind)-G.k.indexOf(b.kind); });
    if(lures.length) sec(T('Από τον εξοπλισμό σου','From your tackle'),lures.map(function(x){ var ws=(x.w||[]).map(function(g){ return (G.w[1]>0&&g>=G.w[0]&&g<=G.w[1])?'✔'+W(g):''+W(g); }).join('/'); return x.name+' · '+kname(x.kind)+(ws?' · '+ws+' '+Wu():'')+((x.kind==='popper'||x.kind==='pencil')&&wave!=null&&wave>=0.8?T(' · μεγάλο κύμα σήμερα',' · rough sea today'):''); }));
    else sec(T('Από τον εξοπλισμό σου','From your tackle'),[],T('Δεν έχεις τεχνητό αυτού του είδους. Συνήθως: ','No lure of these kinds yet. Usually: ')+G.k.slice(0,4).map(kname).join(', ')+'.');
    sec(T('Γενικά για αυτό το ψάρι','In general'),[],G.r+(G.w[1]>0?T(' Συνηθισμένο βάρος τεχνητού: ',' Typical lure weight: ')+W(G.w[0])+'–'+W(G.w[1])+' '+Wu()+T(' (✔ στη λίστα).',' (✔ in the list).'):''));
  } else out.append(h('p',{class:'sub',text:T('Δεν υπάρχει γενικός οδηγός για αυτό το είδος, δείχνω μόνο το ιστορικό σου.','No general guide for this species; showing only your history.')}));
  out.append(h('p',{class:'foot',text:T('Ενδεικτικά: γενικές πρακτικές και τα δικά σου δεδομένα, όχι εγγύηση.','Indicative: general practice plus your data, not a guarantee.')}));
}
B.tackleAdvise=advise;
B.tackleNew=function(o){ form(null,o||{}); }; /* m-tk-hooksz: νέο κομμάτι (tests) */
B.tackleEdit=function(id){ var x=items().filter(function(y){ return y.id===id; })[0]; if(x) form(x); }; /* 1.14.115: άνοιγμα της φόρμας ενός κομματιού (tests, συνδέσμοι) */
var advQ='';
function advisor(){ var qi=h('input',{type:'search',list:'tkSpDL',maxlength:'40',value:advQ,placeholder:T('π.χ. Παλαμίδα','e.g. Bonito'),enterkeyhint:'search'}), dl=h('datalist',{id:'tkSpDL'}), out=h('div');
  var seenO={}; (window.SPECIES_DB||[]).forEach(function(r){ var n=EN?(r[1]||r[0]):(r[0]||r[1]); if(!n) return; String(n).split('/').map(function(x){ return x.trim(); }).filter(Boolean).forEach(function(x){ if(!seenO[x]){ seenO[x]=1; dl.append(h('option',{value:x})); } }); }); /* m-sp-names: μία επιλογή ανά όνομα */
  var run=function(){ advQ=qi.value; if(qi.value.trim().length>=2) lib().then(function(){ advise(qi.value,out); }); };
  qi.addEventListener('change',run); qi.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); run(); } });
  B.sheet({title:T('Τι να χρησιμοποιήσω για…','What should I use for…'),body:h('div',{class:'bform'},h('div',{class:'search'},B.icon('search'),qi),dl,h('button',{class:'btn pri full',type:'button',text:T('Πρότεινε','Suggest'),onclick:run}),out),focus:advQ?null:'input'});
  if(advQ) run(); }

/* ---------- υπενθυμίσεις και λίστα αγορών ---------- */
function listSheet(){ var body=h('div',{class:'bform'}), sh;
  function row(txt,sub,btn){ return h('div',{class:'lyrow tkrow'},h('span',null,h('b',{text:txt}),sub?h('small',{text:sub}):null),btn||null); }
  function paint(){ var R=remind(), td=today(); body.replaceChildren();
    var c1=h('section',{class:'card',style:{margin:'0'}},h('h3',{class:'h3',style:{marginTop:'0'},text:T('Σου τελειώνουν','Running low')}));
    if(!R.low.length) c1.append(h('p',{class:'sub',text:T('Τίποτα (δείχνει όσα έφτασαν στο όριό τους).','Nothing (shows items at their limit).')}));
    R.low.forEach(function(it){ c1.append(row(it.name||'—',tyN(it.type,true)+' · ×'+it.qty)); });
    if(R.low.length) c1.append(h('button',{class:'btn sm',type:'button',text:T('+ Στη λίστα αγορών','+ Add to shopping list'),onclick:function(){ R.low.forEach(function(it){ if(!onList(it)) addShopIt(it); }); paint(); }})); /* m-tk-main: ίδια γραμμή με την κάρτα Προσοχής (χωρίς διπλά) */
    var c2=h('section',{class:'card',style:{margin:'0'}},h('h3',{class:'h3',style:{marginTop:'0'},text:T('Συντήρηση και αλλαγή','Service and change')}));
    if(!R.svc.length) c2.append(h('p',{class:'sub',text:T('Όλα εντάξει με βάση τις ημερομηνίες που έχεις βάλει.','All fine based on the dates you entered.')}));
    R.svc.forEach(function(o){ var it=o.it; c2.append(row(it.name||'—',o.txt,h('button',{class:'btn sm',type:'button',text:o.act==='svc'?T('✔ Συντηρήθηκε','✔ Serviced'):T('✔ Άλλαξα','✔ Changed'),onclick:function(){ svcDone(o,paint); }}))); }); /* m-tk-main (agent P1): ίδια ροή με την κάρτα Προσοχής — ημερομηνία + Αναίρεση */
    if(R.nodate.length) c2.append(h('p',{class:'sub',text:T('Χωρίς ημερομηνία συντήρησης: ','No service date: ')+R.nodate.map(function(x){ return x.name||'—'; }).join(', ')}));
    c2.append(h('p',{class:'foot',text:T('Ενδεικτικά όρια: μουλινέ 90 ημέρες ή 50 ψάρια · leader 60 ημέρες, 15 έξοδοι ή 10 ψάρια · νήμα 180 ημέρες ή 100 ψάρια.','Rough limits: reel 90 days or 50 fish · leader 60 days, 15 trips or 10 fish · main line 180 days or 100 fish.')}));
    var a=shopIds().filter(function(x){ return !x.d; }), c3=h('button',{type:'button',class:'li tkarow tkshgo',onclick:function(){ sh.close(true); tab='shop'; draw(); }},h('span',{class:'tkatx'},h('b',{text:T('Λίστα αγορών','Shopping list')}),h('small',{text:a.length?a.length+T(' στη λίστα',' on the list'):T('Η λίστα είναι άδεια.','The list is empty.')})),B.icon('chev')); /* m-tk-stock-c1: μία οθόνη λίστας, η καρτέλα «Αγορές» */
    body.append(c1,c2,c3); }
  paint(); sh=B.sheet({title:T('Υπενθυμίσεις και λίστα','Reminders and list'),body:body,onclose:draw}); }

/* ---------- μονάδες και αρχείο εξοπλισμού ---------- */
function moreSheet(){ var body=h('div',{class:'bform'}), msg=h('p',{class:'sub',role:'status'});
  function seg(label,key,opts){ var U=uget(), s=h('div',{class:'seg'}); opts.forEach(function(o){ s.append(h('button',{type:'button','aria-pressed':String(U[key]===o[0]),text:o[1],onclick:function(){ B.tkUnits.set(key,o[0]); paint(); draw(); }})); }); return h('div',{class:'fld'},h('span',{text:label}),s); }
  function paint(){ body.replaceChildren(
    h('h3',{class:'h3',style:{marginTop:'0'},text:T('Μονάδες μέτρησης','Units')}),
    seg(T('Βάρος (τεχνητά, όρια καλαμιού)','Weight (lures, rod ratings)'),'w',[['g','g'],['oz','oz']]),seg(T('Drag μουλινέ','Reel drag'),'d',[['kg','kg'],['lb','lb']]),seg(T('Μήκος νήματος','Line length'),'l',[['m','m'],['yd','yd']]),
    seg(T('Μήκος καλαμιού','Rod length'),'r',[['m','m'],['ft','ft']]),seg(T('Μήκος τεχνητού','Lure length'),'s',[['mm','mm'],['in','in']]),
    h('p',{class:'foot',text:T('Κάθε μονάδα τη διαλέγεις χωριστά. Στην αρχή ακολουθούν τη χώρα σου· όποια αλλάξεις μένει όπως τη διάλεξες. Τα δεδομένα αποθηκεύονται πάντα σε g, kg, m και mm, οπότε μπορείς να αλλάζεις όποτε θες· τα χαρακτηριστικά της βιβλιοθήκης δείχνονται στις μονάδες σου.','Pick each unit on its own. At first they follow your country; any unit you change stays as you chose it. Data is always stored in g, kg, m and mm, so you can switch any time; library specs are shown in your units.')}),
    B.tkUnits.mine().length?h('button',{class:'btn sm',type:'button',text:T('Προεπιλογές της χώρας μου','My country\'s defaults'),onclick:function(){ B.tkUnits.reset(); paint(); draw(); }}):null,
    h('h3',{class:'h3',text:T('Αρχείο εξοπλισμού','Tackle file')}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Αποθήκευση σε αρχείο','Save to file'),onclick:exp}),h('label',{class:'btn'},T('Επαναφορά από αρχείο','Restore from file'),imp)),msg,
    h('p',{class:'foot',text:T('Ο εξοπλισμός είναι και στο γενικό αντίγραφο ασφαλείας και συγχρονίζεται στον λογαριασμό σου.','Tackle is also in the full backup and syncs to your account.')})); }
  function exp(){ var it=items(), photos={}, p=Promise.resolve();
    it.forEach(function(t){ if(t.photo) p=p.then(function(){ return S().Photos.get('tk-'+t.id).then(function(bl){ if(bl) return b2u(bl).then(function(u){ photos['tk-'+t.id]=u; }); }).catch(function(){}); }); });
    /* native-files (1.14.134): B.saveFile· στην εφαρμογή ανοίγει το μενού αποθήκευσης */
    p.then(function(){ return B.saveFile('alkyon-tackle-'+today()+'.json',JSON.stringify({app:'alkyon',v:2,tackle:it,photos:photos}),'application/json',T('Εξοπλισμός Alkyon','Alkyon tackle')); }).then(function(how){ msg.textContent=how==='cancel'?T('Δεν αποθηκεύτηκε: έκλεισες το μενού.','Not saved: you closed the menu.'):T('Αποθηκεύτηκαν ','Saved ')+it.length+T(' κομμάτια.',' items.'); }).catch(function(){ msg.textContent=T('Η εξαγωγή απέτυχε.','Export failed.'); }); }
  var imp=h('input',{type:'file',accept:'application/json,.json',hidden:true});
  imp.addEventListener('change',function(){ var f=imp.files&&imp.files[0]; if(!f) return; f.text().then(function(t){ var j=JSON.parse(t), arr=Array.isArray(j.tackle)?j.tackle:null; if(!arr) throw 0; var n=0, known={}; TY.forEach(function(x){ known[x[0]]=1; });
      arr.forEach(function(it){ if(it&&typeof it==='object'&&typeof it.id==='string'&&known[it.type]){ var SK=B.tkStock, ev=SK&&it.qty!=null&&(SK.index()[it.id]||[]).length, L=ev&&SK.state(Object.assign({},S().get('tackle',it.id)||it,{qty:it.qty})), dif=ev&&L&&r2(L.total)!==r2(+it.qty); if(dif){ it=Object.assign({},it); it.qtyV=it.qty; } if(put(it)&&dif) importCount(it.id,+it.qty); n++; } }); /* ChatGPT P2 (γύρος 4): ποσότητα από αρχείο = νέα μέτρηση, όχι απευθείας εγγραφή */
      var ph=j.photos&&typeof j.photos==='object'?j.photos:{}, p=Promise.resolve(); Object.keys(ph).forEach(function(k){ if(k.indexOf('tk-')===0&&typeof ph[k]==='string') p=p.then(function(){ return fetch(ph[k]).then(function(r){ return r.blob(); }).then(function(bb){ urls[k]=null; return S().Photos.put(k,bb); }).catch(function(){}); }); });
      return p.then(function(){ msg.textContent=n+T(' κομμάτια επαναφέρθηκαν.',' items restored.'); draw(); }); }).catch(function(){ msg.textContent=T('Το αρχείο δεν διαβάστηκε.','The file could not be read.'); }); imp.value=''; });
  paint(); B.sheet({title:T('Μονάδες και αρχείο','Units and file'),body:body}); }

/* nc263 (6ος έλεγχος): από τη φόρμα «Νέο ψάρι» στον Εξοπλισμό και πίσω, με ό,τι είχες γράψει */
function ncBack(){ if(!root) return; var o=root.querySelector('.ncback'); if(o) o.remove(); var t=+B.ls.get('alkyon-nc-back',0)||0; if(!t||Date.now()-t>3*3600000) return;
  root.prepend(B.h('div',{class:'ncback'},B.h('button',{type:'button',class:'btn pri full',text:T('← Πίσω στο νέο ψάρι','← Back to the new catch'),onclick:function(){ B.ls.set('alkyon-nc-back',0); var d=B.ls.get('alkyon-bf-draft',null); location.hash='#log'; setTimeout(function(){ if(d&&d.t) B.biteForm(null,{resume:d}); else B.biteForm(); },300); }}))); }
/* m-tk-sync-live (Dinos 23/12 07:11 «Ok προχώρα», brief m-sync-live v2 §Α): αλλαγές από άλλο κινητό → νέα σχεδίαση.
   Κρατά καρτέλα / κουτί / φίλτρο (μεταβλητές του αρχείου) και κύλιση. Ποτέ με ανοιχτό φύλλο, εστίαση σε πεδίο, άγγιγμα ή σε κρυφή σελίδα:
   τότε μένει «εκκρεμεί» και ξαναδοκιμάζει όσο είναι ανοιχτή η σελίδα (κρυφή: το resume ζωγραφίζει). Δική μας εγγραφή + draw() πριν από τον χτύπο → τίποτα. */
var liveSeq=0, drawnSeq=0, liveDone=0, liveT=0, liveBusy=0, tDown=0, tLast=0, LIVEK={'alkyon-tackle':1,'alkyon-stock':1,'alkyon-gear':1,'alkyon-lure-bags':1,'alkyon-places':1,'alkyon-trips':1,'alkyon-v4-plans':1}; /* c2d-b: το σήμα ακολουθεί νέα έξοδο / σχέδιο */
/* agents + ChatGPT P1: μετρητής γεγονότων (όχι ώρα)· καμία εγκατάλειψη όσο είναι ανοιχτό φύλλο / εστίαση / άγγιγμα· όχι κάτω από το δάχτυλο (600 ms μετά από άγγιγμα ή κύλιση) */
try{ ['pointerdown','touchstart'].forEach(function(n){ document.addEventListener(n,function(){ tDown=1; tLast=Date.now(); },{passive:true,capture:true}); });
  ['pointerup','pointercancel','touchend','touchcancel'].forEach(function(n){ document.addEventListener(n,function(){ tDown=0; tLast=Date.now(); },{passive:true,capture:true}); });
  window.addEventListener('scroll',function(){ tLast=Date.now(); },{passive:true});
  document.addEventListener('visibilitychange',function(){ tDown=0; }); }catch(e){} /* ChatGPT P2: χαμένο pointerup δεν μπλοκάρει για πάντα */
function liveBlocked(){ if(document.hidden) return 'hidden'; if(document.querySelector('.sheet.on')) return 'sheet';
  var a=document.activeElement; if(a&&root&&root.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return 'focus';
  if(tDown&&Date.now()-tLast>8000) tDown=0; if(tDown||Date.now()-tLast<600) return 'touch'; return ''; }
var liveW=0; /* περιμένει: άνοιξε φύλλο / άγγιγμα */
function liveTick(){ liveT=0; liveW=0; if(!root||drawnSeq===liveSeq) return; var why=liveBlocked();
  if(why==='hidden') return; /* το resume ζωγραφίζει */
  if(why){ liveW=1; liveT=setTimeout(liveTick,why==='touch'?400:1000); return; }
  liveDone++; var y=window.scrollY; liveBusy=1; try{ draw(); } finally{ liveBusy=0; } if(Math.abs(window.scrollY-y)>2) window.scrollTo(0,y); }
try{ if(B.on) B.on('store',function(k){ if(!LIVEK[k]||!root) return; liveSeq++; if(liveBusy){ drawnSeq=liveSeq; return; } if(liveT&&liveW){ clearTimeout(liveT); liveT=0; } /* m-tk-listb: νέα αλλαγή αφού έκλεισε το φύλλο δεν περιμένει το υπόλοιπο του 1″ (CI 52606093577· ίδιο και στην 1.14.395) */ if(!liveT) liveT=setTimeout(liveTick,150); }); }catch(e){}
B.tkLive={pending:function(){ return drawnSeq!==liveSeq; },blocked:liveBlocked,n:function(){ return liveDone; }}; /* για τα tests */
B.view('tackle',{title:T('Εξοπλισμός','Tackle'),mount:function(el){ root=el; draw(); lib(); },unmount:function(){ root=null; drawnSeq=liveSeq; tDown=0; if(liveT){ clearTimeout(liveT); liveT=0; } },resume:function(){ draw(); }});

})();
