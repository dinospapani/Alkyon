/* Alkyon 1.3.2 · κοινά του εξοπλισμού που χρειάζονται και έξω από τη σελίδα Εξοπλισμός:
   αντίγραφο ασφαλείας (B.backup: export / import / build / apply), ονόματα ειδών (B.tackleKind) και βάρη στις μονάδες του χρήστη (B.tackleW).
   Φορτώνεται στο άνοιγμα. Η σελίδα Εξοπλισμός (tackle-view.js) φορτώνεται όταν την ανοίξεις και χρησιμοποιεί τους ίδιους πίνακες (B.tkCore). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, ls=B.ls;
function S(){ return B.store; }
var KINDS=[['jig',T('Μεταλλικό jig','Metal jig')],['slow',T('Slow pitch jig','Slow pitch jig')],['micro',T('Casting / micro jig','Casting / micro jig')],['minnow',T('Minnow','Minnow')],['popper',T('Popper (επιφάνειας)','Popper (surface)')],['pencil',T('Stickbait / pencil','Stickbait / pencil')],['crank',T('Crankbait / diving','Crankbait / diving')],['jerk',T('Jerkbait','Jerkbait')],['soft',T('Σιλικόνη (soft plastic)','Soft plastic')],['head',T('Ζόκα / jig head','Jig head')],['spoon',T('Κουτάλι (spoon)','Spoon')],['egi',T('Καλαμαριέρα (egi)','Squid jig (egi)')],['octo',T('Χταποδιέρα','Octopus jig')],['tai',T('Tai rubber / tenya','Tai rubber / tenya')],['inch',T('Inchiku','Inchiku')],['troll',T('Πλάνο συρτής','Trolling plug')],['trsq',T('Σουπιά / καλαμάρι συρτής','Trolling squid / cuttlefish')],['skirt',T('Καλαμαράκι σιλικόνης συρτής','Trolling skirt (octopus)')],['feather',T('Φτερό / πούπουλο συρτής','Trolling feather')],['spin',T('Spinner / spinnerbait','Spinner / spinnerbait')],['vib',T('Vibration / blade','Vibration / blade')],['sabiki',T('Σαβίκι','Sabiki')],['other',T('Άλλο','Other')]];
var ACCK=[['swivel',T('Στριφτάρι (swivel)','Swivel')],['snap',T('Κλιπ / snap','Snap / clip')],['ring',T('Split ring / solid ring','Split / solid ring')],['sinker',T('Βαρίδι','Sinker')],['beads',T('Glow beads / χάντρες','Glow beads')],['float',T('Φελλός','Float')],['led',T('Φωτάκι / λάμπα LED','LED light / lamp')],['rig',T('Έτοιμο rig / σύνδεσμος','Ready rig / connector')],['other',T('Άλλο','Other')]];
var kname=function(k){ if(k&&k.indexOf('c:')===0) return k.slice(2); for(var i=0;i<KINDS.length;i++) if(KINDS[i][0]===k) return KINDS[i][1]; for(var j=0;j<ACCK.length;j++) if(ACCK[j][0]===k) return ACCK[j][1]; return ''; };
/* ---------- μονάδες εξοπλισμού (1.14.114) ----------
   Πέντε μονάδες, η καθεμία επιλέγεται χωριστά από τον χρήστη: w βάρος g/oz · d drag και αντοχή kg/lb · l μήκος νήματος m/yd ·
   r μήκος καλαμιού m/ft · s μήκος τεχνητού mm/in. Τα δεδομένα μένουν ΠΑΝΤΑ σε g / kg / m / mm.
   Η χώρα δίνει μόνο την αρχική προεπιλογή, για όσες μονάδες ο χρήστης δεν έχει αλλάξει ποτέ (alkyon-tk-units-set).
   Μόλις αλλάξει μία, κρατιέται, ακόμη κι αν αλλάξει χώρα ή θέση. ΗΠΑ (και περιοχές της), Λιβερία, Μιανμάρ: oz/lb/yd/ft/in.
   Ηνωμένο Βασίλειο (απόφαση Dinos 1/12/2026): μικτό, g και mm για τεχνητά, ft για καλάμια, lb για drag/αντοχή, m για νήμα. */
var UK=['w','d','l','r','s'], UOPT={w:['g','oz'],d:['kg','lb'],l:['m','yd'],r:['m','ft'],s:['mm','in']};
var IMP=['us','lr','mm','pr','vi','gu','as','mp','um'];
function ctryNow(){ var c=''; try{ c=B.country?B.country():''; }catch(e){}
  /* «άλλη χώρα» (θέση έξω από Κύπρο/Ελλάδα): η γλώσσα της συσκευής (en-US → ΗΠΑ). Χωρίς καμία θέση ακόμα: μετρικά */
  if(c==='xx'){ c=''; try{ var L=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']); for(var i=0;i<L.length;i++){ var m=/[-_]([A-Za-z]{2})\b/.exec(L[i]||''); if(m){ c=m[1].toLowerCase(); break; } } }catch(e){} }
  return c||''; }
function udef(c){ if(IMP.indexOf(c)>=0) return {w:'oz',d:'lb',l:'yd',r:'ft',s:'in'}; if(c==='gb') return {w:'g',d:'lb',l:'m',r:'ft',s:'mm'}; return {w:'g',d:'kg',l:'m',r:'m',s:'mm'}; }
function uraw(){ var v=String(ls.get('alkyon-tk-units','')||'').split('|'), o={}; UK.forEach(function(k,i){ if(UOPT[k].indexOf(v[i])>=0) o[k]=v[i]; }); return o; }
function uset(){ var st=ls.get('alkyon-tk-units-set',null);
  /* παλιά έκδοση: το alkyon-tk-units γραφόταν μόνο όταν ο χρήστης πατούσε μονάδα (και τις τρεις μαζί) → τις κρατάμε ως δικές του */
  if(st==null){ var r=uraw(); st=Object.keys(r).join(','); if(st) ls.set('alkyon-tk-units-set',st); }
  return String(st||'').split(',').filter(function(k){ return UK.indexOf(k)>=0; }); }
function uget(c){ var r=uraw(), mine=uset(), d=udef(c!=null?c:ctryNow()), o={}; UK.forEach(function(k){ o[k]=mine.indexOf(k)>=0&&r[k]?r[k]:d[k]; }); return o; }
function uput(k,v){ if(UK.indexOf(k)<0||UOPT[k].indexOf(v)<0) return; var cur=uget(), mine=uset(); cur[k]=v; if(mine.indexOf(k)<0) mine.push(k);
  ls.set('alkyon-tk-units',UK.map(function(x){ return cur[x]; }).join('|')); ls.set('alkyon-tk-units-set',mine.join(',')); }
function ureset(){ ls.set('alkyon-tk-units',''); ls.set('alkyon-tk-units-set',''); }
function rnd(x,n){ var p=Math.pow(10,n); return Math.round(x*p)/p; }
/* κείμενο χαρακτηριστικών (βιβλιοθήκη ή του χρήστη) στις μονάδες του χρήστη, ΜΟΝΟ για την οθόνη.
   Αλλάζει μόνο μετρικές μονάδες· ό,τι είναι ήδη σε oz/lb/ft/in μένει όπως είναι. Κρατά το δεκαδικό κόμμα αν το έχει το κείμενο.
   Λίστες και εύρη: «1,85–3,43 m», «7/10/14 g», «10-30g», «7, 10, 14 g». Όχι «PE2-200m» ως εύρος (μόνο το 200 m). */
var NUM='\\d+(?:[.,]\\d+)?', SEP='(?:\\s*[-–—~～/]\\s*|,\\s+)';
function grpRe(unit){ return new RegExp('(?<![\\w#.,])('+NUM+'(?:'+SEP+NUM+')*)\\s*('+unit+')(?![A-Za-z\\u0370-\\u03ff\\u0400-\\u04ff])','g'); }
function fnum(x,dec,comma){ var t=String(rnd(x,dec)); return comma?t.replace('.',','):t; }
function ftin(m){ var tin=Math.round(m/0.0254), f=Math.floor(tin/12), i=tin-f*12; return f+"'"+i+'"'; }
var CMA=false; /* δεκαδικό κόμμα αν το έχει όλο το κείμενο */
function conv(grp,fn){ var comma=CMA||/\d,\d/.test(grp); return grp.replace(new RegExp(NUM,'g'),function(n){ return fn(parseFloat(n.replace(',','.')),comma); }); }
/* tackle-en 1.14.240 (Dinos 10/12 13:22 «Γιατί βγάζει ελληνικά στις παραμάνες;»): η βιβλιοθήκη είναι από ελληνικά καταστήματα·
   στα αγγλικά οι ελληνικές λέξεις ονόματος/χαρακτηριστικών αλλάζουν με λεξικό (λέξη προς λέξη, χωρίς τόνους). Ό,τι δεν είναι στο λεξικό μένει όπως είναι. */
var TKG={"με":"with","σειρα":"series","στροφη":"turn","στριφταρι":"swivel","χειροποιητη":"handmade","χειροποιητες":"handmade","χειροποιητοι":"handmade","χειροποιητα":"handmade","παραμανες":"snaps","παραμανα":"snap","παραμανας":"snap","τεμ":"pcs","τμχ":"pcs","μοντελα":"models","συσκευασια":"pack","φωσφορου":"glow","φωσφορουχα":"glow","φωσφορο":"glow","φωσφοριζε":"glow","για":"for","κρικοι":"rings","κρικο":"ring","κρικακια":"small rings","κρικακι":"small ring","ζοκα":"squid jig","ζοκες":"squid jigs","ζογκα":"squid jig","κεφαλες":"heads","κεφαλη":"head","ματι":"eye","πετονια":"line","θραψαλιερες":"flying-squid jigs","θραψαλιερα":"flying-squid jig","θραψαλα":"flying squid","χαντρες":"beads","χαντρα":"bead","μολυβοκεφαλες":"jig heads","πολυαγκιστρα":"multi-hook rigs","μοναγκιστρα":"single-hook rigs","στριφταρια":"swivels","παραμαλλο":"leader","παραμαλο":"leader","κοντοφυλακες":"stoppers","κοντοφυλακας":"stopper","φυλακας":"stopper","αρματωσια":"rig","ρματωσια":"rig","αρματωμενη":"rigged","αγκιστρια":"hooks","αγκιστρι":"hook","τσαπαρι":"sabiki","ρουλεμαν":"ball-bearing","κλεφτη":"drop-arm","παπαγαλε":"parrot","οβαλ":"oval","μολυβι":"sinker","μολυβια":"sinkers","μολυβακια":"small sinkers","μολυβιου":"sinker","συρομενο":"sliding","συρομενοι":"sliding","σιλικονης":"silicone","σιλικονη":"silicone","σιλικονουχα":"silicone","σιλικονουχες":"silicone","σιλικονακια":"silicone baits","στριφταροπαραμανες":"snap swivels","στριφταροπαραμανα":"snap swivel","βαριδι":"weight","βαρυδι":"weight","βαριδια":"weights","βαρυδια":"weights","γαριδα":"shrimp","σωμα":"body","σωματα":"bodies","σταυρος":"cross","αορατη":"invisible","οκτακλωνο":"8-strand","κλωνο":"strand","μεγεθη":"sizes","διπλο":"double","διπλα":"double","σφυρηλατο":"forged","βν":"BN","κοχυλι":"shell","κλειστο":"closed","κλειστοι":"closed","βιοδιασπωμενα":"biodegradable","βιοδιασπωμενο":"biodegradable","εως":"up to","οδηγοι":"guides","σχιστα":"split","σταθεροι":"fixed","τριπλο":"triple","τριπλη":"triple","καλαμαριερας":"squid jig","καλαμαριερες":"squid jigs","καλαμαριερα":"squid jig","καλαμαριερ":"squid jig","πορφυρα":"purple","συρτης":"trolling","μαυρο":"black","μαυρα":"black","χρυσο":"gold","ανοξειδωτοι":"stainless","ανοξειδωτο":"stainless","ανοξειδωτα":"stainless","ανοξειδωτες":"stainless","σετ":"set","απικο":"Apiko","νο":"No.","τριαγκιστρο":"treble hook","ανταλλακτικες":"spare","ανταλλακτικη":"spare","ανταλλακτικο":"spare","ανταλλακτικα":"spare parts","τεχνητα":"artificial baits","τεχνητο":"artificial bait","εχνητο":"artificial bait","καφτερο":"sinker cutter","εκ":"cm","συρμα":"wire","συρματινο":"wire","νικελ":"nickel","καφε":"brown","τρεσες":"braid","τρεσσες":"braid","τρεσσα":"braid","τρεσσας":"braid","τρεσα":"braid","τρεσας":"braid","πλεξουδα":"braid","αποσταση":"spacing","ψαρεματος":"fishing","χταποδιερα":"octopus jig","χταποδακι":"small octopus","χταποδακια":"small octopus","μαλακες":"soft","μαλακη":"soft","σπιθα":"spark","βελονα":"needle","χωρις":"without","ουρες":"tails","καβουρι":"crab","καλαμι":"rod","απο":"from","τον":"the","κωδικο":"code","και":"and","μονο":"only","κοκκινα":"red","πλεκτο":"braided","κλωστες":"threads","ευκαμπτο":"flexible","ψαρακι":"small fish","ζαργανα":"garfish","προστατευτικα":"protectors","καλαμαρι":"squid","καλαμαρια":"squid","ροζ":"pink","στρας":"rhinestone","ηλεκτρικος":"electric","μηχανισμος":"mechanism","πολυγωνικες":"polygonal","οπτικος":"visual","ειδοποιητης":"bite alarm","ελατηριο":"spring","σπαστο":"split","σπαστη":"split","χελακια":"small eels","χρωματα":"colours","υφασματινες":"fabric","υφασμα":"fabric","πανι":"cloth","στοπερ":"stopper","διαμετρος":"diameter","μακροστενη":"long","ενισχυμενη":"reinforced","δεμενα":"tied","σχοινακι":"cord","σημανση":"marking","ανα":"per","δολωμα":"bait","ρητινης":"resin","τυπου":"type","φυσικη":"natural","μηχανακι":"reel","τηλεσκοπικο":"telescopic","καθετης":"vertical","βυθου":"bottom","πλαστικοποιηση":"coating","ετοιμη":"ready","βαθος":"depth","μαγνητικο":"magnetic","κλιπ":"clip","συγκρατησης":"holding","ταχειας":"quick","απελευθερωσης":"release","βαση":"base","μηκος":"length","δεσιμο":"tying","μεταλλικο":"metal","ψευτικο":"fake","λαστιχακια":"rubber bands","τμηματα":"sections","καμπια":"caterpillar","βαθια":"deep","νωπο":"fresh","χημικες":"chemical","σουπια":"cuttlefish","σωληνακι":"tube","σαλαγκιες":"salangies","μεσογειακα":"Mediterranean","βιβλιοθηκη":"library","εξοπλισμου":"gear","εγγραφες":"entries","λαμψη":"glow","φωσφορουχο":"glow","φωσφορουχες":"glow","πρασινο":"green","κιτρινο":"yellow","λευκο":"white","ασημι":"silver","μπλε":"blue","πορτοκαλι":"orange","κοκκινο":"red","διαφανες":"clear","μπακακακι":"small frog","κτιστακης":"Ktistakis","μαλαγρωτης":"Malagrotis","ζωχες":"zoches","ηοοκ":"hook","τραινα":"train","μ":"m","κ":"k","ν":"N","α":"A","τ":"T","η":"the","το":"the","κατασκευης":"build","κατασκευη":"build","αργης":"slow","βυθισης":"sinking","βυθιζομενη":"sinking","πλανος":"glider","πλανο":"glider","ναυτιλος":"Nautilus","ηπα":"USA","τμ":"pcs","παραμαλλα":"leaders","κουταλι":"spoon","κουταλακι":"spoon","κουταλακια":"spoons","συνηθως":"usually","νερο":"water","κορυφες":"tips","κλωστη":"thread","μεγαλα":"large","μεγαλη":"large","ψαρια":"fish","ψαρακια":"small fish","σιλικονουχων":"silicone","δολωματων":"baits","γαντζος":"gaff","σιλικονες":"silicones","αυγα":"eggs","νημα":"line","συνδεση":"connection","ουρας":"tail","ουρα":"tail","γραβατες":"skirts","φτερα":"feathers","σκετα":"plain","συστημα":"system","ζωντανο":"live","ενσωματωμενο":"built-in","συρματινες":"wire","διπλων":"double","ορατοτητα":"visibility","καραβιδα":"crayfish","καραβιδακι":"small crayfish","ταποδιερα":"octopus jig","κοκκαλινη":"bone","σαλαγκια":"salangia","θερμοσυστελλομενο":"heat-shrink","συρτη":"trolling","λουτσου":"barracuda","υφασματινη":"fabric","πλοκαμια":"tentacles","χταποδιου":"octopus","λευκη":"white","βελονες":"needles","ακιδες":"barbs","σειρες":"series","αξονας":"shaft","φυσικα":"natural","φυσικες":"natural","οκκινο":"red","εργαλειο":"tool","γαριδακι":"small shrimp","ενισχυμενες":"reinforced","σαλλαγκιες":"salangies","σπαστα":"split","αιωρουμενα":"suspending","χιλ":"mm","γρ":"g","κατανεμητη":"line guide","μηχανακια":"reels","μεγεθος":"size","συρομενη":"sliding","κλεφτες":"drop-arms","μολυβωμενα":"weighted","αρματωματος":"rigging","εγγλεζικου":"English-style","εσωτ":"inner","οβιδα":"bullet","πυραμιδα":"pyramid","χορευτης":"dancer","σφαιρικο":"round","ελια":"olive","ελατηριου":"spring","τσαπαριου":"sabiki","εξαγωνο":"hexagonal","παραγαδιου":"longline","φουνταγιο":"fountagio","αναβει":"lights","στο":"in","στη":"in","φως":"light","νερου":"water"};
function tkEN(s){ if(!B.EN||s==null) return s; return String(s).replace(/κ\.\s?[αά]\./g,'etc.').replace(/[\u0370-\u03FF\u1F00-\u1FFF]+/g,function(w){ var k=w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(), t=TKG[k]; if(t==null) return w; return w.charAt(0)!==w.charAt(0).toLowerCase()&&w.length>1?t.charAt(0).toUpperCase()+t.slice(1):t; }); }
B.tkEN=tkEN;
function specText(s,type,U){ if(!s) return s||''; U=U||uget(); var t=String(s), lu=type==='line'||type==='leader'||type==='reel'; CMA=/\d,\d/.test(t);
  if(U.d==='lb') t=t.replace(new RegExp('(?<![\\w#.,])('+NUM+'(?:'+SEP+NUM+')*)\\s*kg\\s*(?:\\(\\s*|/\\s*)('+NUM+'(?:'+SEP+NUM+')*)\\s*lbs?\\)?','gi'),function(a,k,l){ return l+' lb'; });
  if(U.d==='lb') t=t.replace(grpRe('kg'),function(a,g){ return conv(g,function(v,c){ return fnum(v*2.20462,v*2.20462>=100?0:1,c); })+' lb'; });
  if(type==='lure'&&U.s==='in'){ t=t.replace(grpRe('mm'),function(a,g){ return conv(g,function(v,c){ var i=v/25.4; return fnum(i,i<1?2:1,c); })+' in'; });
    t=t.replace(grpRe('cm'),function(a,g){ return conv(g,function(v,c){ var i=v/2.54; return fnum(i,i<1?2:1,c); })+' in'; }); }
  if(type==='rod'&&U.r==='ft') t=t.replace(grpRe('m'),function(a,g){ return g.replace(new RegExp(NUM,'g'),function(n){ return ftin(parseFloat(n.replace(',','.'))); }); });
  else if(lu&&U.l==='yd') t=t.replace(grpRe('m'),function(a,g){ return conv(g,function(v){ return String(Math.round(v*1.09361)); })+' yd'; });
  if(U.w==='oz') t=t.replace(grpRe('gr?'),function(a,g){ return conv(g,function(v,c){ var o=v/28.3495; return fnum(o,o<10?2:1,c); })+' oz'; });
  return tkEN(t); }
/* m-tk-fix 7 (§3Β, formatter δεκαδικών): στην οθόνη, στα ελληνικά, δεκαδικό κόμμα (PE 0,8 · FC 0,35 · 1,93 m · 5,2:1).
   Όχι στο «#3.0» της καλαμαριέρας, όχι σε ημερομηνίες/εκδόσεις (1.2.3) και όχι μέσα σε λέξεις (V2.0), εκτός από «PE1.5». Μόνο για εμφάνιση· τίποτα δεν αποθηκεύεται. */
function decTxt(t){ if(t==null) return t; t=String(t); if(B.EN) return t; if(/\d\.\d+,\s?\d/.test(t)) return t; /* λίστα «0.35,0.4»: μένει όπως είναι (αλλιώς «0,35,0,4») */ return t.replace(/(^|PE|[^\w#.,\/]|(?<!#\d+(?:\.\d+)?)\/)(\d+)\.(\d+)(?![\d.]|[A-Za-z\u0370-\u03ff]*\.\d)/g,'$1$2,$3'); }
B.tkDec=decTxt;
B.tkUnits={keys:UK,opts:UOPT,get:uget,set:uput,reset:ureset,mine:uset,defaults:udef,country:ctryNow,specText:specText};
function Wu(){ return uget().w; } function W(g){ g=+g; return Wu()==='oz'?rnd(g/28.3495,2):rnd(g,1); }
B.tkCore={KINDS:KINDS,ACCK:ACCK,kname:kname,b2u:function(bl){ return b2u(bl); }};
/* m-lure-form (Φ1, Dinos 17/12 19:08, Κ1.204): ΚΟΥΤΙΑ και ΤΕΧΝΙΚΕΣ τεχνητού.
   Κουτί: ένα ανά τεχνητό. Σταθερός κωδικός (boxId) για τα έτοιμα (squid/jig/troll/cast/loose) και 'c:…' για τα δικά σου.
   Το όνομα γράφεται ΚΑΙ στο παλιό πεδίο box, ώστε οι παλιές εκδόσεις (φόρμα ψαριού, ρολόι) να δουλεύουν όπως πριν.
   Παλιά τεχνητά: ο κωδικός βγαίνει από το όνομα (ΕΛ ή EN) μόνο στην ανάγνωση· τίποτα δεν ξαναγράφεται μαζικά.
   Τεχνικές: πολλές ανά τεχνητό (techs), πρόταση από το είδος (ψαράς, 17/12). Καμία δεν είναι υποχρεωτική. */
var BOXD=[['squid',T('Καλαμάρι','Squid')],['jig',T('Jigging','Jigging')],['troll',T('Συρτή','Trolling')],['cast',T('Ρίψεις','Casting')],['loose',T('Χύμα / τσάντα','Loose / bag')]];
var BOXAL={'καλαμάρι':'squid','squid':'squid','jigging':'jig','συρτή':'troll','trolling':'troll','ρίψεις / ακτή':'cast','casting / shore':'cast','ρίψεις':'cast','casting':'cast','χύμα / τσάντα':'loose','loose / bag':'loose','χύμα':'loose'};
var BOXK={egi:'squid',trsq:'squid',octo:'loose',jig:'jig',slow:'jig',micro:'jig',inch:'jig',tai:'jig',head:'jig',sabiki:'jig',troll:'troll',skirt:'troll',feather:'troll'};
var TECHL=[['troll',T('Συρτή','Trolling')],['cast',T('Ρίψεις','Casting')],['jig',T('Jigging','Jigging')],['vert',T('Καθετή','Vertical')],['deep',T('Βαθιά καθετή','Deep vertical')],['squid',T('Καλαμάρι','Squid')],['octo',T('Χταπόδι','Octopus')]];
var TECHK={minnow:['troll','cast'],jerk:['troll','cast'],crank:['troll','cast'],spoon:['troll','cast'],popper:['cast'],pencil:['cast'],vib:['cast'],spin:['cast'],
  jig:['jig'],slow:['jig','deep'],micro:['jig','cast'],inch:['jig','vert'],tai:['jig','vert'],sabiki:['vert'],soft:['cast','vert'],head:['cast','vert'],
  egi:['squid'],trsq:['squid','troll'],octo:['octo'],troll:['troll'],skirt:['troll'],feather:['troll']};
function bxName(k){ for(var i=0;i<BOXD.length;i++) if(BOXD[i][0]===k) return BOXD[i][1]; return ''; }
/* ο κωδικός κουτιού ενός τεχνητού: boxId, αλλιώς από το όνομα (παλιά/άλλη γλώσσα), αλλιώς προσαρμοσμένο κουτί με το όνομα· '' = χωρίς κουτί */
function bxKey(x){ if(!x) return ''; if(x.boxId) return String(x.boxId); var n=String(x.box||'').trim(); if(!n) return ''; return BOXAL[n.toLowerCase()]||('c:'+n.toLowerCase()); }
/* m-tk-fix 11 (T4): κουτί χωρίς τεχνητά → όνομα από τις τσάντες (nm)· κωδικός «c:<χρόνος>» χωρίς όνομα → «Κουτί» (όχι ακατανόητο κείμενο) */
function bxLabel(k,x){ if(!k) return ''; if(k.indexOf('c:')!==0) return bxName(k)||k; if(x&&x.box) return x.box; var n=bagBoxName(k); if(n) return n; var r=k.slice(2); return /^[0-9a-z]{8}$/.test(r)&&/\d/.test(r)&&parseInt(r,36)>1.6e12&&parseInt(r,36)<4.1e12?T('Κουτί','Box'):r; } /* κωδικός = Date.now().toString(36) (2020–2099) */
function bxAuto(kind){ return BOXK[kind]||'cast'; }
function bxList(lures){ var o=BOXD.map(function(b){ return {k:b[0],n:b[1],c:0,t:0,def:1}; }), by={}; o.forEach(function(b){ by[b.k]=b; });
  (lures||[]).forEach(function(x){ var k=bxKey(x); if(!k) return; var b=by[k]; if(!b){ b=by[k]={k:k,n:bxLabel(k,x),c:0,t:0}; o.push(b); } b.c++; b.t=Math.max(b.t,+x._u||+x.ts||0); if(k.indexOf('c:')===0&&x.box&&(+x._u||0)>=b.t) b.n=x.box; });
  return o; }
function bxSet(o,k,name){ if(!k){ delete o.boxId; delete o.box; return o; } o.boxId=k; o.box=k.indexOf('c:')===0?String(name||k.slice(2)).trim().slice(0,40):bxName(k); return o; }
function tcAuto(kind){ return (TECHK[kind]||[]).slice(); }
function tcName(k){ for(var i=0;i<TECHL.length;i++) if(TECHL[i][0]===k) return TECHL[i][1]; return k; }
B.lureBox={DEF:BOXD,key:bxKey,label:bxLabel,name:bxName,auto:bxAuto,list:bxList,set:bxSet};
B.lureTech={LIST:TECHL,auto:tcAuto,name:tcName,of:function(x){ return x&&Array.isArray(x.techs)?x.techs.slice():tcAuto(x&&x.kind); }};
/* m-lure-hooks (Φ3, κριτική #6/#8, Dinos 17/12 21:57): ΑΓΚΙΣΤΡΙΑ τεχνητού «από το εργοστάσιο» (hk0) και «τώρα» (hk).
   {t:τύπος, n:νούμερο χωρίς «#» (π.χ. '6', '1/0'), c:πόσα}. Από τη Βιβλιοθήκη διαβάζεται μόνο καθαρό κείμενο (π.χ. «Treble #6», «2 × Treble #6»)·
   ό,τι δεν είναι σίγουρο μένει στο κείμενο των χαρακτηριστικών. hk λείπει = ίδια με το εργοστάσιο. */
var HKT=[['treble',T('Τριπλό','Treble')],['single',T('Μονό','Single')],['inline',T('Inline μονό','Inline single')],['assist',T('Assist','Assist')],['crown',T('Στεφάνι','Crown')]];
function hkTName(t){ for(var i=0;i<HKT.length;i++) if(HKT[i][0]===t) return HKT[i][1]; return ''; }
function hkNum(v){ var m=/^#?\s*(\d{1,2}(?:\/0)?)$/.exec(String(v==null?'':v).trim()); return m?m[1]:''; }
function hkClean(o){ if(!o||typeof o!=='object') return null; var t=HKT.some(function(x){ return x[0]===o.t; })?o.t:'', n=hkNum(o.n), c=+o.c>0&&+o.c<10?Math.round(+o.c):0; if(!t&&!n) return null; var r={}; if(t) r.t=t; if(n) r.n=n; if(c) r.c=c; return r; }
function hkParseSeg(s){ s=String(s||'').trim(); var m;
  if((m=/^(?:(\d)\s*(?:×|x)?\s*)?(treble|single|inline|assist)(?:\s+hooks?)?\s*#\s*(\d{1,2}(?:\/0)?)(?:\s+\d?x)?$/i.exec(s))) return hkClean({t:m[2].toLowerCase(),n:m[3],c:m[1]});
  if((m=/^(\d)\s+hooks?\s*#\s*(\d{1,2}(?:\/0)?)$/i.exec(s))) return hkClean({n:m[2],c:m[1]});
  if(/^assist hooks?$/i.test(s)) return {t:'assist'};
  return null; }
function hkParse(spec){ var out=null, seg=''; String(spec||'').split(/\s*·\s*/).some(function(x){ var r=hkParseSeg(x); if(r){ out=r; seg=x.trim(); return true; } return false; }); return out?{hk:out,seg:seg}:null; }
function hkName(o){ o=hkClean(o); if(!o) return ''; return [o.c>1?o.c+' × ':'',hkTName(o.t),o.n?(o.t?' ':'')+'#'+o.n:''].join('').trim(); }
function hkEq(a,b){ a=hkClean(a); b=hkClean(b); return JSON.stringify(a)===JSON.stringify(b); }
function hkCur(x){ return x?(hkClean(x.hk)||hkClean(x.hk0)):null; }
B.lureHook={TYPES:HKT,tName:hkTName,num:hkNum,clean:hkClean,parse:hkParse,seg:hkParseSeg,name:hkName,eq:hkEq,cur:hkCur};
/* κριτική #8: η ψαριά κρατά αντίγραφο των χαρακτηριστικών κάθε τεχνητού της (tkSp) όπως ήταν εκείνη τη στιγμή.
   Καλείται από το store.save('bites'): ό,τι υπάρχει ήδη στην εγγραφή μένει (το «τότε»), μπαίνουν μόνο τα τεχνητά που προστέθηκαν, φεύγουν όσα αφαιρέθηκαν. */
function lureSnap(x,rec){ var o={n:String(x.name||'').slice(0,120)}; if(x.brand) o.b=String(x.brand).slice(0,60); if(x.kind) o.k=x.kind; if(x.len) o.len=x.len; if(x.buoy) o.buoy=x.buoy; if(x.dive) o.dive=x.dive;
  var w=rec&&rec.tkw&&rec.tkw[x.id]!=null?rec.tkw[x.id]:(Array.isArray(x.w)&&x.w.length===1?x.w[0]:null); if(w!=null) o.w=w; if(x.color) o.c=String(x.color).slice(0,60); if(x.sizeEgi) o.se=x.sizeEgi; var hk=hkCur(x); if(hk) o.hk=hk; return o; }
B.lureSnapFix=function(rec){ try{ if(!rec) return rec; var ids=Array.isArray(rec.tk)?rec.tk:[], old=rec.tkSp&&typeof rec.tkSp==='object'?rec.tkSp:{}, out={}, TK=null;
    ids.forEach(function(id){ if(old[id]){ out[id]=old[id]; return; } if(!TK){ TK={}; B.store.raw('tackle').forEach(function(y){ if(y&&y.id) TK[y.id]=y; }); } var x=TK[id]; if(x&&!x.deleted&&x.type==='lure') out[id]=lureSnap(x,rec); });
    if(Object.keys(out).length) rec.tkSp=out; else delete rec.tkSp; }catch(e){} return rec; };
/* m-lure-bag (Dinos 17/12 22:07, «Δ αργότερα»): ΤΣΑΝΤΕΣ = ονομασμένες ομάδες κουτιών (π.χ. «Βαθιά Λάτσι» = Jigging + Χύμα).
   Από το m-tk-stock-a συγχρονίζονται (εγγραφές stock, πιο κάτω) και μπαίνουν στο αντίγραφο ασφαλείας. Δεν αλλάζει τίποτα στα τεχνητά. [{id,n,boxes:[κλειδιά κουτιών]}] */
/* m-tk-stock-a (Dinos 22/12 11:19 «Ναι σε όλα», σχέδιο `alkyon-tk-stock-design-2026-12-21.md` v3): ΤΣΑΝΤΕΣ και ονόματα ΔΙΚΩΝ ΣΟΥ ΚΟΥΤΙΩΝ
   ως εγγραφές `stock` που συγχρονίζονται (πριν: μόνο στο κινητό, alkyon-lure-bags). Το API B.lureBags μένει ίδιο ({id,n,boxes,nm}).
   Εγγραφές (μία ανά πράγμα, ώστε δύο κινητά να μη χάνουν ταυτόχρονες αλλαγές):
     {t:'bag', id:<id τσάντας>, n}            τσάντα
     {t:'bb',  id:'bb-<τσάντα>-<κουτί>', bag, box, o}   κουτί μέσα σε τσάντα (o = σειρά)· σβήνεται με tombstone
     {t:'box', id:'bx-<κουτί>', k, n}         όνομα δικού σου κουτιού ('c:…'), ώστε κουτί που άδειασε να μη χάνει το όνομά του (T4)
   Μεταφορά: μία φορά ανά κινητό (alkyon-stock-mig) από το alkyon-lure-bags, με τα ίδια id → καμία διπλή εγγραφή, ούτε σε δύο κινητά.
   Ό,τι έχει tombstone (σβήστηκε αλλού) δεν ξαναγράφεται. Το παλιό κλειδί δεν σβήνεται (αντίγραφο ασφαλείας, ≥30 μέρες). */
var STK='stock', MIGK='alkyon-stock-mig';
function stAll(){ try{ return S().raw(STK).filter(function(x){ return x&&!x.deleted&&x.id!=null; }); }catch(e){ return []; } }
function stGet(id){ var a=stAll(); for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return null; }
function stTomb(id){ try{ return (S().tombs()||[]).some(function(t){ return t&&t.k===STK&&t.id===id; }); }catch(e){ return false; } }
function stPut(o){ try{ return !!S().save(STK,o,{quiet:true}); }catch(e){ return false; } }
function stDel(id){ try{ return S().remove(STK,id,{quiet:true})!==false; }catch(e){ return false; } }
function bbId(bag,box){ return 'bb-'+bag+'-'+box; }
function bxRid(k){ return 'bx-'+k; }
function cleanN(s){ return String(s==null?'':s).trim().slice(0,40); }
/* μεταφορά παλιών τσαντών (πίνακας {id,n,boxes,nm}) → εγγραφές· ίδια id = ίδια εγγραφή· true αν γράφτηκαν όλες.
   Γράφονται με ΠΑΛΙΟ _u (1, μέσω restoreRec): ό,τι υπάρχει ήδη στον server (νεότερη εγγραφή ή σβήσιμο από άλλο κινητό, ακόμη κι αν
   δεν έχει έρθει εδώ) κερδίζει πάντα, άρα μια μεταφορά δεν ξαναζωντανεύει ποτέ κάτι σβησμένο (agent P1/P2).
   Τσάντα με ίδιο όνομα και ίδια κουτιά που υπάρχει ήδη (μεταφορά από δεύτερο κινητό) δεν γράφεται δεύτερη φορά (agent P2). */
function stOld(o){ try{ var r=S().restoreRec(STK,Object.assign({},o,{_u:1})); return r!=='skip'; }catch(e){ return false; } }
function bagKey(n,boxes){ return String(n||'').trim().toLowerCase()+'|'+(boxes||[]).filter(Boolean).slice().sort().join('+'); }
function bagMig(arr){ var ok=true; if(!Array.isArray(arr)) return ok; var have={};
  stAll().forEach(function(x){ if(x.t==='bag') have[x.id]=1; }); bagsRaw().forEach(function(g){ have['k:'+bagKey(g.n,g.boxes)]=g.id; });
  arr.forEach(function(g){ if(!g||!g.id||!Array.isArray(g.boxes)) return; var id=String(g.id), bk='k:'+bagKey(g.n,g.boxes);
    if(!have[id]&&have[bk]&&have[bk]!==id) return; /* ίδια τσάντα από άλλο κινητό */
    if(!stGet(id)&&!stTomb(id)) ok=stOld({id:id,t:'bag',n:cleanN(g.n)})&&ok;
    g.boxes.filter(Boolean).slice(0,12).forEach(function(k,i){ var bid=bbId(id,k); if(!stGet(bid)&&!stTomb(bid)&&!stTomb(id)) ok=stOld({id:bid,t:'bb',bag:id,box:String(k),o:i})&&ok; });
    var nm=g.nm&&typeof g.nm==='object'?g.nm:{}; Object.keys(nm).forEach(function(k){ var n=cleanN(nm[k]), rid=bxRid(k); if(k.indexOf('c:')===0&&n&&!stGet(rid)&&!stTomb(rid)) ok=stOld({id:rid,t:'box',k:k,n:n})&&ok; });
    have[id]=1; have[bk]=id; });
  return ok; }
function migOnce(){ try{ if(ls.get(MIGK,null)||!S()||!S().raw) return; var old=ls.get('alkyon-lure-bags',[]);
  if(bagMig(old)) ls.set(MIGK,{v:1,at:Date.now(),n:Array.isArray(old)?old.length:0}); }catch(e){} }
function bagsGet(){ migOnce(); return bagsRaw(); }
function bagsRaw(){ var all=stAll(), bb={}, nm={};
  all.forEach(function(x){ if(x.t==='bb'&&x.bag&&x.box) (bb[x.bag]=bb[x.bag]||[]).push(x); else if(x.t==='box'&&x.k&&x.n) nm[x.k]=x.n; });
  return all.filter(function(x){ return x.t==='bag'; }).sort(function(a,b){ return String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0; }).map(function(x){
    var L=(bb[x.id]||[]).sort(function(a,b){ return ((+a.o||0)-(+b.o||0))||(a.box<b.box?-1:1); }), seen={}, ks=[];
    L.forEach(function(r){ if(!seen[r.box]){ seen[r.box]=1; ks.push(r.box); } });
    var g={id:x.id,n:String(x.n||''),boxes:ks.slice(0,12)}, m=bagNm(g.boxes,nm); if(m) g.nm=m; return g; }).filter(function(g){ return g.boxes.length>0; }).slice(0,20); } /* agent P3: τσάντα χωρίς κουτιά (σβήστηκε σε άλλο κινητό ενώ μετονομαζόταν) δεν φαίνεται */
/* m-tk-fix 11 (T4): όνομα δικού σου κουτιού που άδειασε (εγγραφή 'box'· πριν: nm της τσάντας) */
function bagBoxName(k){ migOnce(); var r=stGet(bxRid(k)); return r&&typeof r.n==='string'?r.n.trim():''; }
function bagNm(boxes,nm){ var o={}, n=0; (boxes||[]).forEach(function(k){ if(String(k).indexOf('c:')===0&&nm&&typeof nm[k]==='string'&&nm[k].trim()){ o[k]=nm[k].trim().slice(0,40); n++; } }); return n?o:null; }
/* γράφει μόνο ό,τι άλλαξε (όχι όλη την τσάντα): ταυτόχρονες αλλαγές σε άλλα κουτιά από άλλο κινητό μένουν */
/* ChatGPT P1 (R1 και στις τσάντες): με b.boxes0 / b.n0 (ό,τι έδειχνε η φόρμα όταν άνοιξε) γράφονται μόνο οι αλλαγές του χρήστη:
   κουτί που πρόσθεσε άλλο κινητό στο μεταξύ μένει, όνομα που δεν άγγιξες δεν πατά νεότερο. Χωρίς boxes0 (Αναίρεση, νέα τσάντα) = ακριβώς αυτά τα κουτιά. */
function uniqK(a){ var o=[]; (a||[]).forEach(function(k){ k=String(k||''); if(k&&o.indexOf(k)<0) o.push(k); }); return o; }
function bagSave(b){ migOnce(); var id=String(b.id||('g'+Date.now().toString(36)+Math.random().toString(36).slice(2,5))), ok=true, cur=stGet(id);
  if(Array.isArray(b.boxes0)&&(!cur||cur.t!=='bag')) return 'gone'; /* ChatGPT P1: η τσάντα σβήστηκε αλλού ενώ ήταν ανοιχτή η φόρμα · δεν ξαναζωντανεύει */
  var n=cleanN(b.n); if(cur&&cur.t==='bag'&&b.n0!==undefined&&n===cleanN(b.n0)) n=cur.n;
  var want=uniqK(b.boxes), bx;
  if(Array.isArray(b.boxes0)){ var b0=uniqK(b.boxes0), now=stAll().filter(function(x){ return x.t==='bb'&&x.bag===id; }).sort(function(x,y){ return (+x.o||0)-(+y.o||0); }).map(function(x){ return x.box; });
    bx=uniqK(now.filter(function(k){ return !(b0.indexOf(k)>=0&&want.indexOf(k)<0); }).concat(want.filter(function(k){ return b0.indexOf(k)<0; })));
    bx=want.filter(function(k){ return bx.indexOf(k)>=0; }).concat(bx.filter(function(k){ return want.indexOf(k)<0; })); } /* σειρά της φόρμας, μετά όσα ήρθαν από αλλού */
  else bx=want;
  if(!cur||cur.n!==n||cur.t!=='bag') ok=stPut(Object.assign({},cur||{},{id:id,t:'bag',n:n}))&&ok;
  stAll().forEach(function(x){ if(x.t==='bb'&&x.bag===id&&bx.indexOf(x.box)<0) ok=stDel(x.id)&&ok; });
  bx.forEach(function(k,i){ var bid=bbId(id,k), c=stGet(bid); if(!c||+c.o!==i) ok=stPut(Object.assign({},c||{},{id:bid,t:'bb',bag:id,box:k,o:i}))&&ok; });
  var m=bagNm(want,b.nm)||{}, b0n=Array.isArray(b.boxes0)?uniqK(b.boxes0):null;
  Object.keys(m).forEach(function(k){ if(b0n&&(b0n.indexOf(k)>=0||stGet(bxRid(k)))) return; ok=boxNameSet(k,m[k])&&ok; }); /* ChatGPT P2: από φόρμα, όνομα μόνο για κουτί που πρόσθεσες και δεν έχει όνομα (δεν πατά μετονομασία από άλλο κινητό) */
  return ok; }
/* όνομα δικού σου κουτιού (μετονομασία, νέο κουτί σε τσάντα) */
function boxNameSet(k,n){ n=cleanN(n); if(String(k).indexOf('c:')!==0||!n) return true; var rid=bxRid(k), c=stGet(rid); if(c&&c.n===n) return true; return stPut(Object.assign({},c||{},{id:rid,t:'box',k:String(k),n:n})); }
B.lureBags={list:bagsGet,save:function(b){ var r=bagSave(b); return r==='gone'?'gone':!!r; }, /* 'gone' = σβήστηκε από άλλη συσκευή */
  boxName:bagBoxName, setBoxName:boxNameSet,
  /* η «Διαγραφή κουτιού» το βγάζει από κάθε τσάντα και σβήνει το όνομά του· επιστρέφει την Αναίρεση (μόνο σε τσάντες που υπάρχουν ακόμα) */
  dropBox:function(k){ migOnce(); var hit=stAll().filter(function(x){ return (x.t==='bb'&&x.box===k)||(x.t==='box'&&x.id===bxRid(k))||(x.t==='loc'&&x.id===locId('box',k)); /* m-tk-stock-c2a: νέο κουτί με ίδιο όνομα δεν κληρονομεί θέση */ }).map(function(x){ return Object.assign({},x); });
    if(!hit.length) return null; hit.forEach(function(x){ stDel(x.id); });
    return function(){ hit.forEach(function(x){ if(x.t==='bb'&&!stGet(x.bag)) return; if(stGet(x.id)) return; var r=Object.assign({},x); delete r._u; delete r._su; stPut(r); }); }; },
  del:function(id){ migOnce(); var ok=true; stAll().forEach(function(x){ if(x.t==='bb'&&x.bag===id||x.t==='loc'&&x.id===locId('bag',id)) ok=stDel(x.id)&&ok; }); if(stGet(id)) ok=stDel(id)&&ok; return ok; },
  mig:bagMig, MAXB:12, MAXG:20, tree:bagTree, create:bagNew, rename:bagRen, newBox:boxNew, named:function(){ return stAll().filter(function(x){ return x.t==='box'&&x.k&&cleanN(x.n); }).map(function(x){ return {k:String(x.k),n:cleanN(x.n)}; }); },
  plan:mvPlan, move:mvBox, delU:bagDelU, delBox:boxDelU, renameBox:lxRen, putIn:lxPut, dropAll:lxDrop, back:lxOf, exists:lxHas, undo:function(tk){ return tk&&tk.steps?lxBack(tk):txUndo(tk); },
  has:function(bag,lure){ return !!(bag&&lure&&bag.boxes.indexOf(bxKey(lure))>=0); }};
/* ===== m-tk-listb A+B (Dinos 29/12/2026 «Ναι, υλοποιήστε το Α+Β») · ΜΙΚΡΟ ΚΟΥΤΙ ΜΕΣΑ ΣΕ ΜΕΓΑΛΟ, Ή ΜΟΝΟ ΤΟΥ =====
   Κανένα νέο είδος εγγραφής: μεγάλο κουτί / τσάντα = 'bag', «μέσα σε» = 'bb', όνομα μικρού = 'box', θέση = 'loc'. Τεχνητά, ποσότητες (adj) και ψάρια δεν αγγίζονται.
   Μετακίνηση Α → Β = νέο bb-Β, θέση, και ΤΕΛΕΥΤΑΙΟ το σβήσιμο του bb-Α. Αν κοπεί στη μέση, το κουτί φαίνεται και στα δύο (⚠), ποτέ πουθενά· η ίδια κίνηση ξανά = ίδια εγγραφή (σταθερά id).
   Δύο κινητά: κάθε εγγραφή λύνεται μόνη της (νεότερο _u), άρα η σειρά του συγχρονισμού δεν αλλάζει το αποτέλεσμα. Α → Β και Α → Γ χωρίς σύνδεση = «Σε 2 μεγάλα»,
   που το λύνει ο χρήστης· τίποτα δεν διαλέγεται σιωπηλά. Παλιές διπλές εντάξεις μένουν όπως είναι.
   Α → Β στο ένα κινητό και Α → «μόνο του» στο άλλο: ΚΕΡΔΙΖΕΙ ΤΟ Β, συνειδητά. Το «μόνο του» = καμία ένταξη, δηλαδή δεν γράφει κάτι που να συγκρούεται· το Β είναι η μόνη θετική δήλωση
   «το έβαλα εκεί», φαίνεται στην οθόνη και βγαίνει με ένα πάτημα. Θέση: του Β αν έχει, αλλιώς μένει αυτή που είχε το κουτί. Απόθεμα: καμία εγγραφή. (tests: m-tk-boxes)
   Αναίρεση: μόνο αν καμία από τις εγγραφές της, ούτε το «πού ανήκει» του κουτιού, δεν άλλαξε στο μεταξύ. */
function bagTree(){ migOnce(); var all=stAll(), by={}, of={}, L=[];
  all.forEach(function(x){ if(x.t==='bag') by[x.id]=1; });
  all.filter(function(x){ return x.t==='bb'&&x.bag&&x.box&&by[x.bag]; }).sort(function(a,b){ return ((+a.o||0)-(+b.o||0))||(a.box<b.box?-1:1); }).forEach(function(x){ var k=String(x.box), a=of[k]=of[k]||[]; if(a.indexOf(x.bag)<0) a.push(x.bag); });
  all.filter(function(x){ return x.t==='bag'; }).sort(function(a,b){ return String(a.id)<String(b.id)?-1:1; }).forEach(function(x){ L.push({id:x.id,n:String(x.n||''),boxes:Object.keys(of).filter(function(k){ return of[k].indexOf(x.id)>=0; })}); });
  Object.keys(of).forEach(function(k){ of[k].sort(); }); return {bags:L,of:of}; } /* και άδειες, και πάνω από τα όρια (δύο κινητά): τίποτα κρυφό */
/* μία ομάδα εγγραφών: [{put:rec}|{del:id}] με τη σειρά· αποτυχία → ό,τι γράφτηκε γυρίζει πίσω και null */
function uOf(id){ var r=stGet(id); if(r) return 'r'+(+r._u||0); var t=(S().tombs()||[]).filter(function(x){ return x&&x.k===STK&&x.id===id; })[0]; return t?'t'+(+t.u||0):''; }
function cp(r){ return r?Object.assign({},r):null; }
function setRec(id,rec){ if(!rec) return stGet(id)?stDel(id):true; var r=cp(rec); delete r._u; delete r._su; return stPut(r); }
/* φέρνει τις εγγραφές στο 'prev' (πριν) ή στο 'next' (μετά)· πρώτα ό,τι γράφεται, μετά ό,τι σβήνεται: ποτέ κουτί πουθενά. Το c.u ακολουθεί κάθε δική μας εγγραφή, άρα το ίδιο
   εισιτήριο συνεχίζει από εκεί που έμεινε. true = όλα· αλλιώς όσες πρόλαβαν */
function txTo(ch,side){ var L=ch.filter(function(c){ return c.at!==side; }).sort(function(a,b){ return (b[side]?1:0)-(a[side]?1:0); }), done=[];
  for(var i=0;i<L.length;i++){ if(!setRec(L[i].id,L[i][side])) return done; L[i].at=side; L[i].u=uOf(L[i].id); done.push(L[i]); } return true; }
function memb(ks){ var a={}, T2=bagTree(); ks.forEach(function(k){ a[k]=(T2.of[k]||[]).join(); }); return a; }
/* {ch} ή, αν αποτύχει, {bad:true} = όλα γύρισαν πίσω, {bad:true,part:ch} = ούτε η επιστροφή ολοκληρώθηκε: το λέμε, και το ίδιο εισιτήριο την τελειώνει */
function txRun(ops){ var ch=[]; for(var i=0;i<ops.length;i++){ var o=ops[i], id=o.put?o.put.id:o.del, prev=cp(stGet(id)); if(o.del&&!prev) continue;
    if(!(o.put?stPut(o.put):stDel(id))) return txTo(ch,'prev')===true?{bad:true}:{bad:true,part:ch}; ch.push({id:id,prev:prev,next:cp(stGet(id)),u:uOf(id),at:'next'}); } return {ch:ch}; }
function txFail(r,ks){ return r.part?{ok:false,err:'part',tk:{ch:r.part,after:memb(ks),part:1}}:{ok:false,err:'save'}; }
/* true · 'changed' = άλλαξε στο μεταξύ, δεν αγγίξαμε τίποτα · false = δεν γράφτηκε, όλα όπως πριν από το πάτημα · 'part' = στη μέση (το κουτί φαίνεται και στα δύο).
   Μετά από false / 'part' το ΙΔΙΟ εισιτήριο ξαναδοκιμάζεται */
function txUndo(tk){ if(!tk||!tk.ch||!tk.ch.length||tk.end) return 'changed'; var ks=Object.keys(tk.after||{}), T2=memb(ks);
  if(tk.ch.some(function(c){ return uOf(c.id)!==c.u; })||ks.some(function(k){ return T2[k]!==tk.after[k]; })) return 'changed';
  if(tk.ch.some(function(c){ return c.at!=='prev'&&c.prev&&c.prev.t==='bb'&&!stGet(c.prev.bag)&&!tk.ch.some(function(d){ return d.id===c.prev.bag&&d.prev; }); })) return 'changed'; /* το μεγάλο σβήστηκε στο μεταξύ */
  var r=txTo(tk.ch,'prev'); if(r===true){ tk.end=1; return true; }
  var back=!r.length||txTo(tk.rev?r.slice().reverse():r,'next')===true; tk.after=memb(ks); if(!(back&&tk.ch.every(function(c){ return c.at==='next'; }))) tk.part=1; return tk.part?'part':false; } /* tk.part: ήταν ήδη στη μέση → ποτέ «τίποτα δεν άλλαξε» */
/* τι θα γίνει (μόνο ανάγνωση) · from / to = id μεγάλου ή null (μόνο του) · inside: κουτί που ήταν «εκτός» μπήκε στ' αλήθεια μέσα */
function mvPlan(k,from,to,inside){ k=String(k); from=from||null; to=to||null; var T2=bagTree(), M=locMap(), cur=locOf('box',k,M), raw=stGet(locId('box',k)), of=T2.of[k]||[], rest=of.filter(function(b){ return b!==from&&b!==to; }), g=to?T2.bags.filter(function(x){ return x.id===to; })[0]:null, P={pl0:cur.pl,pl1:cur.pl,own:cur.why==='own',loc:null};
  if(to&&!g) return {err:'gone'}; if(from===to) return {err:'same'};
  if(from&&of.indexOf(from)<0) return to&&of.indexOf(to)>=0||!to&&!of.length?{err:'done'}:{err:'changed'}; /* ξανά η ίδια κίνηση, ή το μετακίνησε άλλο κινητό */
  if(!from&&of.length&&of.indexOf(to)<0) return {err:'changed'}; if(!from&&of.indexOf(to)>=0) return {err:'done'};
  if(g&&g.boxes.indexOf(k)<0&&g.boxes.length>=12) return {err:'max'};
  if(P.own&&!(inside&&to)){ P.keepOwn=!!(to||rest.length); if(to||rest.length) return P; } /* μένει «εκτός», όπου κι αν ανήκει */
  if(rest.length){ if(!to){ var M2={L:M.L,bagOf:Object.assign({},M.bagOf),bags:M.bags,pls:M.pls,tk:M.tk}; M2.bagOf[k]=rest; P.pl1=locOf('box',k,M2).pl; } else P.pl1=cur.pl; return P; } /* παλιά διπλή ένταξη: η θέση δεν αλλάζει από εμάς */
  var tr=to?locR(M,'bag:'+to):null;
  if(tr){ P.pl1=tr.pl; if(raw) P.loc={del:raw.id}; return P; } /* ακολουθεί το μεγάλο */
  if(cur.pl){ var src=cur.why==='bag'?locR(M,'bag:'+cur.bag):raw, r=Object.assign({},raw||{},{id:locId('box',k),t:'loc',k:'box',ref:k,pl:cur.pl,at:src?+src.at||0:Date.now()}); delete r.own; delete r.ldAt; delete r.fr; delete r.le; /* κρατά τη θέση που είχε, με την ηλικία της, και το «φορτωμένο» */
    if(src&&src.ldAt&&src.ldAt===src.at){ r.ldAt=src.ldAt; if(src.fr) r.fr=src.fr; r.le=+src.le||0; } P.loc={put:r}; }
  return P; }
function mvTok(ks,ch){ return {ch:ch,after:memb(ks)}; }
function mvBox(k,from,to,inside){ k=String(k); from=from||null; to=to||null; var P=mvPlan(k,from,to,inside), ops=[]; if(P.err) return P.err==='done'?{ok:true,noop:true}:{ok:false,err:P.err};
  if(to&&!stGet(bbId(to,k))){ var mx=-1; stAll().forEach(function(x){ if(x.t==='bb'&&x.bag===to) mx=Math.max(mx,+x.o||0); }); ops.push({put:{id:bbId(to,k),t:'bb',bag:to,box:k,o:mx+1}}); }
  if(P.loc&&P.loc.put) ops.push(P.loc); /* η θέση που κρατάμε γράφεται ΠΡΙΝ φύγει από το παλιό, η περιττή σβήνεται ΤΕΛΕΥΤΑΙΑ: διακοπή δεν χάνει θέση */
  if(from) stAll().forEach(function(x){ if(x.t==='bb'&&x.bag===from&&String(x.box)===k) ops.push({del:x.id}); });
  if(P.loc&&P.loc.del) ops.push(P.loc); var r=txRun(ops); return r.bad?txFail(r,[k]):{ok:true,tk:mvTok([k],r.ch)}; }
function bagNew(n){ n=cleanN(n); if(!n) return {ok:false,err:'name'}; var L=bagTree().bags; if(L.some(function(g){ return g.n.trim().toLowerCase()===n.toLowerCase(); })) return {ok:false,err:'dup'}; if(L.length>=20) return {ok:false,err:'max'};
  var id='g'+Date.now().toString(36)+Math.random().toString(36).slice(2,5); return stPut({id:id,t:'bag',n:n})?{ok:true,id:id}:{ok:false,err:'save'}; }
function bagRen(id,n){ n=cleanN(n); var c=stGet(id); if(!n) return {ok:false,err:'name'}; if(!c||c.t!=='bag') return {ok:false,err:'gone'}; if(bagTree().bags.some(function(g){ return g.id!==id&&g.n.trim().toLowerCase()===n.toLowerCase(); })) return {ok:false,err:'dup'}; return stPut(Object.assign({},c,{n:n}))?{ok:true}:{ok:false,err:'save'}; }
/* νέο μικρό κουτί, μόνο του ή κατευθείαν μέσα σε μεγάλο (to) */
function boxNew(n,to){ n=cleanN(n); if(!n) return {ok:false,err:'name'}; var k='c:'+Date.now().toString(36), g=to?bagTree().bags.filter(function(x){ return x.id===to; })[0]:null; if(to&&!g) return {ok:false,err:'gone'}; if(g&&g.boxes.length>=12) return {ok:false,err:'max'};
  while(stGet(bxRid(k))) k='c:'+(parseInt(k.slice(2),36)+1).toString(36); var ops=[{put:{id:bxRid(k),t:'box',k:k,n:n}}]; if(g) ops.push({put:{id:bbId(to,k),t:'bb',bag:to,box:k,o:g.boxes.length}}); var r=txRun(ops); return r.bad?txFail(r,[k]):{ok:true,k:k}; }
/* διαγραφή μεγάλου: τα μικρά μένουν μόνα τους, με τη θέση που είχαν */
function bagDelU(id){ var g=bagTree().bags.filter(function(x){ return x.id===id; })[0], ops=[], del=[]; if(!g) return {ok:false,err:'gone'};
  g.boxes.forEach(function(k){ var P=mvPlan(k,id,null); if(P.loc) ops.push(P.loc); }); stAll().forEach(function(x){ if(x.t==='bb'&&x.bag===id||x.t==='loc'&&x.id===locId('bag',id)) del.push({del:x.id}); });
  var r=txRun(ops.concat(del,[{del:id}])); return r.bad?txFail(r,g.boxes):{ok:true,tk:mvTok(g.boxes,r.ch)}; }
/* διαγραφή ΑΔΕΙΟΥ μικρού κουτιού (Dot 30/12 08:33): ό,τι και το dropBox, αλλά κάθε εγγραφή ελέγχεται. Το «άδειο» ελέγχεται ΤΩΡΑ, με το Αρχείο και το μοιρασμένο απόθεμα: το φύλλο
   μπορεί να άνοιξε πριν από συγχρονισμό. Το όνομα σβήνεται τελευταίο και γυρίζει πρώτο (rev): όπου κι αν κοπεί, δεν μένει ένταξη ή θέση χωρίς όνομα */
function boxFull(k){ var ix=evIndex(); return S().raw('tackle').some(function(x){ return x&&!x.deleted&&x.type==='lure'&&(bxKey(x)===k||B.tkStock.byBox(x,ix).n[k]>0); }); }
function boxDelU(k){ k=String(k); migOnce(); if(boxFull(k)) return {ok:false,err:'full'}; var bb=[], lc=[], nm=[]; stAll().forEach(function(x){ if(x.t==='bb'&&String(x.box)===k) bb.push({del:x.id}); else if(x.t==='loc'&&x.id===locId('box',k)) lc.push({del:x.id}); else if(x.t==='box'&&x.id===bxRid(k)) nm.push({del:x.id}); });
  var ops=bb.concat(lc,nm), r, o; if(!ops.length) return {ok:false,err:'nobox'}; r=txRun(ops); if(r.part) r.part.reverse(); o=r.bad?txFail(r,[k]):{ok:true,tk:mvTok([k],r.ch.reverse())}; if(o.tk) o.tk.rev=1; return o; }
/* ===== M13.35 (Dinos 30/12 11:08 «Ναι, Α+Β+Γ»): μετονομασία κουτιού, «Πρόσθεσε τεχνητό», διαγραφή κουτιού με τα τεχνητά του. Βήματα σε tackle ΚΑΙ stock με έλεγχο κάθε εγγραφής.
   Βήμα: f = πεδία τεχνητού (πάνω στην ΤΡΕΧΟΥΣΑ εγγραφή) · m = μετακίνηση ποσότητας · r = όνομα κουτιού · b = το κουτί (boxDelU).
   Αποτυχία → γυρίζουν όλα· αν ούτε αυτό γραφτεί, 'part' και το ίδιο εισιτήριο συνεχίζει από εκεί που έμεινε. Ψάρια δεν αγγίζονται ποτέ. */
function lxSet(id,f){ var c=stIt(id), o; if(!c) return false; o=Object.assign({},c); Object.keys(f).forEach(function(k){ if(f[k]===undefined) delete o[k]; else o[k]=f[k]; }); try{ return !!S().save('tackle',o,{quiet:true}); }catch(e){ return false; } }
function lxSig(id){ return (evIndex()[id]||[]).map(function(e){ return e.id+'@'+(+e.n||0); }).sort().join(); }
function lxF(st,id,next,nm){ var c=stIt(id), prev={}; if(!c) return false; Object.keys(next).forEach(function(k){ prev[k]=c[k]; }); if(!lxSet(id,next)) return false; st.push({t:'f',id:id,prev:prev,next:next,nm:nm}); return true; }
function lxM(st,id,from,to){ var L=ledger(stIt(id)), ev=B.tkStock.move(id,from,to,L.box[from]); if(!ev) return false; st.push({t:'m',id:id,ev:ev,from:from,to:to,p:L.box[to]||0,sig:lxSig(id)}); return true; }
/* άλλο κινητό άλλαξε το ίδιο πράγμα στο μεταξύ; (ποσότητες, σημειώσεις κλπ. είναι ανεξάρτητες και μένουν) */
function lxHit(s){ if(s.t==='r') return s.ch.some(function(c){ return uOf(c.id)!==c.u; }); if(s.t!=='f'||!('boxId' in s.next)) return false; var c=stIt(s.id); return !!c&&(bxKey(c)!==bxKey(s.next)||!!s.nm&&c.box!==s.next.box); }
function lxOne(s){ if(s.t==='r') return txTo(s.ch,'prev')===true; if(s.t==='b') return txUndo(s.tk); var c=stIt(s.id), f={}; if(!c) return true; /* το τεχνητό σβήστηκε αλλού */
  if(s.t==='f'){ Object.keys(s.prev).forEach(function(k){ if(k==='boxId'||k==='box'||JSON.stringify(c[k])===JSON.stringify(s.next[k])) f[k]=s.prev[k]; }); return lxSet(s.id,f); }
  /* ποσότητα: τίποτα νεότερο → αναίρεση του ίδιου γεγονότος· αλλιώς γυρίζει ό,τι είναι ΤΩΡΑ εκεί πέρα από όσα υπήρχαν πριν (−1, +5 από άλλο κινητό δεν χάνονται, κανένα αρνητικό) */
  if(lxSig(s.id)===s.sig) return !!B.tkStock.undo(s.ev); reconcileOne(c); var n=r1((ledger(stIt(s.id)).box[s.to]||0)-Math.max(0,s.p)); return !(n>0)||!!B.tkStock.move(s.id,s.to,s.from,n); }
/* true · 'changed' = τίποτα δεν αγγίχτηκε · false = τίποτα δεν γράφτηκε · 'part' (όπως το txUndo) */
function lxBack(tk){ var L=tk.steps.filter(function(s){ return !s.done; }).reverse(); if(tk.end) return 'changed'; if(!L.length){ tk.end=1; return true; } /* νέο κουτί της φόρμας: δεν είχε γραφτεί τίποτα */ if(L.some(lxHit)) return 'changed';
  for(var i=0;i<L.length;i++){ var u=lxOne(L[i]); if(u!==true){ if(u==='part') tk.part=1; return u==='changed'?u:tk.part?'part':false; } L[i].done=1; tk.part=1; } tk.end=1; return true; }
function lxFail(st,err){ if(!st.length) return {ok:false,err:err||'save'}; var tk={steps:st,part:1}; return lxBack(tk)===true?{ok:false,err:err||'save'}:{ok:false,err:'part',tk:tk}; }
function lxLures(){ return S().raw('tackle').filter(function(x){ return x&&!x.deleted&&x.type==='lure'; }); }
function lxIn(k){ return lxLures().filter(function(x){ return bxKey(x)===k; }); }
function lxHas(k){ return k.indexOf('c:')!==0||!!stGet(bxRid(k))||stAll().some(function(x){ return x.t==='bb'&&String(x.box)===k||x.id===locId('box',k); })||lxIn(k).length>0; }
/* μετονομασία: όνομα κουτιού και κάθε τεχνητό του, και του Αρχείου, όπως είναι ΤΩΡΑ. fresh = ΜΟΝΟ κουτί που φτιάχτηκε τώρα στη φόρμα και δεν γράφτηκε ακόμη· αλλιώς ό,τι λείπει σβήστηκε αλλού και δεν ανασταίνεται */
function lxRen(k,n,o){ k=String(k); n=cleanN(n); migOnce(); if(!n) return {ok:false,err:'name'}; if(!(o&&o.fresh)&&!lxHas(k)) return {ok:false,err:'nobox'}; var st=[], c=stGet(bxRid(k)), r;
  if(k.indexOf('c:')===0&&!(c&&c.n===n)){ r=txRun([{put:Object.assign({},c||{},{id:bxRid(k),t:'box',k:k,n:n})}]); if(r.bad) return {ok:false,err:'save'}; st.push({t:'r',ch:r.ch}); }
  var L=lxIn(k).filter(function(x){ return x.boxId!==k||x.box!==n; }); for(var i=0;i<L.length;i++) if(!lxF(st,L[i].id,{boxId:k,box:n},1)) return lxFail(st); return {ok:true,tk:{steps:st}}; }
/* βάλε υπάρχοντα τεχνητά στο κουτί. list = οι εγγραφές όπως τις έδειχνε το φύλλο· αν έστω μία σβήστηκε, αρχειοθετήθηκε ή άλλαξε κουτί στο μεταξύ → 'stale', καμία εγγραφή. was = το κουτί υπήρχε όταν άνοιξε */
function lxPut(k,list,nm,was){ k=String(k); migOnce(); if(was&&!lxHas(k)) return {ok:false,err:'nobox'}; if(!list.length||list.some(function(x){ var c=stIt(x.id); return !c||c.type!=='lure'||!!c.archived||bxKey(c)!==bxKey(x)||bxKey(c)===k; })) return {ok:false,err:'stale'};
  var st=[]; nm=bagBoxName(k)||nm; for(var i=0;i<list.length;i++){ var id=list[i].id, c, b0, L, pz, src; reconcileOne(stIt(id)); c=stIt(id); b0=boxOf(c); if(!lxF(st,id,(function(o){ return {boxId:o.boxId,box:o.box}; })(bxSet({},k,nm)))) return lxFail(st);
    if(c.qty==null) continue; L=ledger(stIt(id)); pz=Object.keys(L.box).filter(function(b){ return L.box[b]>0; }); src=(L.box[b0]||0)>0?b0:pz.length===1?pz[0]:null; if(L.has&&src&&src!==k&&!lxM(st,id,src,k)) return lxFail(st); } /* ίδια πηγή με το boxMoves */
  return {ok:true,tk:{steps:st}}; }
/* διαγραφή κουτιού από τη φόρμα: ποσότητες και τεχνητά → «Χωρίς κουτί», μετά το κουτί. ids = όσα τεχνητά έγραφε η ερώτηση */
function lxDrop(k,ids,o){ k=String(k); migOnce(); if(!(o&&o.fresh)&&!lxHas(k)) return {ok:false,err:'nobox'}; var L=lxIn(k), st=[], i, r; if(ids&&L.map(function(x){ return x.id; }).sort().join()!==ids.slice().sort().join()) return {ok:false,err:'stale'};
  var Q=lxLures().filter(function(x){ return x.qty!=null; }); for(i=0;i<Q.length;i++){ reconcileOne(stIt(Q[i].id)); if((ledger(stIt(Q[i].id)).box[k]||0)>0&&!lxM(st,Q[i].id,k,'-')) return lxFail(st); }
  for(i=0;i<L.length;i++) if(!lxF(st,L[i].id,{boxId:undefined,box:undefined})) return lxFail(st);
  r=boxDelU(k); if(r.tk) st.push({t:'b',tk:r.tk}); if(!r.ok&&r.err!=='nobox') return lxFail(st,r.err==='part'?'save':r.err); return {ok:true,tk:{steps:st}}; }
/* Οργάνωσε / Επιλογή: απέτυχε μετακίνηση ποσότητας → πίσω, με έλεγχο. pairs = [[πριν, μετά]], ids = όσα mv γράφτηκαν */
function lxOf(pairs,ids){ var st=pairs.map(function(p){ var a={}, b={}; ['boxId','box','techs'].forEach(function(k){ if(JSON.stringify(p[0][k])!==JSON.stringify(p[1][k])){ a[k]=p[0][k]; b[k]=p[1][k]; } }); if('box' in a||'boxId' in a) ['boxId','box'].forEach(function(k){ a[k]=p[0][k]; b[k]=p[1][k]; }); return {t:'f',id:p[0].id,prev:a,next:b}; });
  ids.forEach(function(i){ var e=stGet(i); if(e) st.push({t:'m',id:e.tk,ev:i,from:e.from,to:e.to,p:r1((ledger(stIt(e.tk)).box[e.to]||0)-e.n),sig:lxSig(e.tk)}); }); return lxFail(st); }
/* m-tk-stock-b (Dinos 22/12 16:11 «Ναι», σχέδιο stock v3): ΠΟΣΟΤΗΤΑ ΩΣ ΓΕΓΟΝΟΤΑ, ανά κουτί.
   Κάθε αλλαγή = νέα εγγραφή stock {t:'adj'} → δύο κινητά δεν χάνουν αλλαγές (T2).
     k:'init' {box,n,src}   αρχική ποσότητα· id = init-<κομμάτι>-<_u της εγγραφής του κομματιού> → δύο κινητά από την ίδια
                            έκδοση γράφουν την ίδια εγγραφή· από διαφορετική έκδοση: μετρά η νεότερη (src) και σημειώνεται «Έλεγξε»
     k:'d'    {box,n±,why}  −1 / +1 (why: lost / found / used / ext)
     k:'cnt'  {box,n,seen}  «Μέτρησα: έχω n» σε ένα κουτί. seen = τα γεγονότα του κουτιού που ήξερε το κινητό τη στιγμή της μέτρησης:
                            αυτά απορροφώνται· όσα ΔΕΝ ήξερε μετρούν (ChatGPT P1: όχι κατά ώρα). Αν κάποιο από αυτά έγινε πριν από
                            τη μέτρηση (at), το κουτί σημειώνεται «Έλεγξε» (δεν ξέρουμε αν η μέτρηση το περιείχε ήδη).
     k:'mv'   {from,to,n}   μετακίνηση: −n στο from, +n στο to
     k:'rev'  {of}          Αναίρεση γεγονότος
   Το κομμάτι κρατά qty = σύνολο (το διαβάζουν τα άλλα αρχεία και οι παλιές εκδόσεις), qtyV = ό,τι έγραψε η νέα έκδοση και qtyT = σημάδι
   αυτής της εγγραφής. qty ≠ qtyV → άλλαξε από άλλο σημείο (καταγραφή ψαριού, παλιά έκδοση): γεγονός d why:'ext' με id ext-<κομμάτι>-<qtyT>
   και n = qty − qtyV, που ΕΝΗΜΕΡΩΝΕΤΑΙ αν η ίδια παλιά εγγραφή αλλάξει ξανά (agent P1: όχι διπλομέτρημα 30→29→28 = −2, όχι −3).
   Το qty το ξαναγράφει μόνο το κινητό που έκανε την αλλαγή (agent / ChatGPT P1: όχι «παθητικό» γράψιμο που πατά ξένες αλλαγές)·
   ο Εξοπλισμός δείχνει πάντα το σύνολο των γεγονότων. */
var QTYT={lure:1,hook:1,acc:1,line:1,leader:1};
function r1(n){ return Math.round((+n||0)*100)/100; }
function nid(p,tk){ return p+'-'+tk+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function boxOf(it){ return it&&it.type==='lure'&&it.boxId?String(it.boxId):'-'; }
function evIndex(){ var m={}; stAll().forEach(function(x){ if(x.t==='adj'&&x.tk) (m[x.tk]=m[x.tk]||[]).push(x); }); return m; }
function later(a,b){ return ((+a.at||0)-(+b.at||0))||(String(a.id)>String(b.id)?1:String(a.id)<String(b.id)?-1:0); }
function touches(e,b){ return (e.k==='d'&&(e.box||'-')===b)||(e.k==='mv'&&(e.from===b||e.to===b)); }
function effect(e,b){ if(e.k==='d') return +e.n||0; if(e.k==='mv') return (e.to===b?(+e.n||0):0)-(e.from===b?(+e.n||0):0); return 0; }
/* υπολογισμός: {has, box:{κουτί:n}, total, neg, chk:{κουτί:true}} · χωρίς γεγονότα = ό,τι λέει το κομμάτι */
function ledger(it,ev){ ev=ev||(evIndex()[it.id]||[]); if(!ev.length){ var o={}; if(it&&it.qty!=null) o[boxOf(it)]=+it.qty||0; return {has:false,box:o,total:it&&it.qty!=null?+it.qty:null,neg:false,chk:{}}; }
  var rv={}; ev.forEach(function(e){ if(e.k==='rev'&&e.of) rv[e.of]=1; }); var L=ev.filter(function(e){ return e.k!=='rev'&&!rv[e.id]; }), chk={}, bx={};
  var ini=null; L.forEach(function(e){ if(e.k==='init'&&(!ini||(+e.src||0)>(+ini.src||0)||((+e.src||0)===(+ini.src||0)&&String(e.id)>String(ini.id)))) ini=e; });
  if(ini&&L.some(function(e){ return e.k==='init'&&(r1(e.n)!==r1(ini.n)||(e.box||'-')!==(ini.box||'-')); })) chk[ini.box||'-']=true;
  var cnt={}; L.forEach(function(e){ if(e.k!=='cnt') return; var b=e.box||'-', c=cnt[b]; if(!c){ cnt[b]=e; return; }
    var eSc=(e.seen||[]).indexOf(c.id)>=0, cSe=(c.seen||[]).indexOf(e.id)>=0; if(eSc&&!cSe){ cnt[b]=e; return; } if(cSe&&!eSc) return;
    chk[b]=true; if(later(e,c)>0) cnt[b]=e; }); /* δύο μετρήσεις που δεν ήξερε η μία την άλλη: κρατιέται η νεότερη και «Έλεγξε» */
  ev.forEach(function(r){ if(r.k!=='rev'||!r.pair) return; var a=null, c=null; ev.forEach(function(e){ if(e.id===r.of) a=e; if(e.id===r.pair) c=e; }); var b=(a||c||{}).box||'-', m=cnt[b], same=!c||(c.box||'-')===b; if(!m) return; /* agent P1: κουτί της αναιρεμένης */ /* m-tk-stock-c1: «ήταν μία» ενώ η μέτρηση είχε δει μόνο τη μία από τις δύο → «Έλεγξε» ως τη νέα μέτρηση */
    var sn={}; (m.seen||[]).forEach(function(x){ var i=String(x).lastIndexOf('@'); sn[i>0?String(x).slice(0,i):x]=1; }); if(same?!!sn[r.of]!==!!sn[r.pair]:!!sn[r.of]&&!sn[r.id]) chk[b]=true; }); /* δύο κουτιά: η μέτρηση του κουτιού της αναιρεμένης την είχε μετρήσει χωρίς να ξέρει την απάντηση (ChatGPT P1: γνώση, όχι ρολόι) */
  var boxes={}; if(ini) boxes[ini.box||'-']=1; L.forEach(function(e){ if(e.k==='d'||e.k==='cnt') boxes[e.box||'-']=1; if(e.k==='mv'){ boxes[e.from]=1; boxes[e.to]=1; } });
  Object.keys(boxes).forEach(function(b){ var c=cnt[b], seen={}, n=0;
    if(c){ (c.seen||[]).forEach(function(x){ var i=String(x).lastIndexOf('@'); if(i>0) seen[String(x).slice(0,i)]=+String(x).slice(i+1); else seen[x]=true; }); n=+c.n||0; } else if(ini&&(ini.box||'-')===b) n=+ini.n||0;
    L.forEach(function(e){ if(!touches(e,b)) return; var sv=seen[e.id];
      if(sv===true) return; if(typeof sv==='number'){ if(r1(e.n)!==r1(sv)) n+=r1((+e.n||0)-sv); return; } /* ext που άλλαξε μετά τη μέτρηση: μετρά μόνο η διαφορά (ChatGPT P1) */
      n+=effect(e,b); if(c&&e.at<c.at&&e.id!==c.id) chk[b]=true; });
    bx[b]=r1(n); });
  var t=0, neg=false; Object.keys(bx).forEach(function(b){ if(bx[b]<0) neg=true; t+=bx[b]; }); return {has:true,box:bx,total:r1(t),neg:neg||t<0,chk:chk}; }
function stIt(id){ try{ var r=S().get('tackle',id); return r&&!r.deleted?r:null; }catch(e){ return null; } }
var lastAt=0; function nowAt(){ var t=Date.now(); lastAt=t>lastAt?t:lastAt+1; return lastAt; } /* αύξον ανά κινητό */
function evRec(o){ o.t='adj'; o.at=o.at||nowAt(); return o; }
function addEv(o){ evRec(o); return stPut(o)?o.id:null; }
function tok(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
/* το κομμάτι = σύνολο των γεγονότων· μόνο από το κινητό που μόλις έγραψε γεγονός */
function mirror(id){ var it=stIt(id); if(!it) return; var L=ledger(it); if(!L.has) return; var q=Math.max(0,L.total);
  if(+it.qty!==q||+it.qtyV!==q||!it.qtyT){ try{ S().save('tackle',Object.assign({},it,{qty:q,qtyV:q,qtyT:tok()}),{quiet:true}); }catch(e){} } }
/* πριν από το πρώτο γεγονός: η ποσότητα της τωρινής έκδοσης του κομματιού γίνεται init */
function ensureInit(it,ev){ ev=ev||evIndex()[it.id]||[]; if(ev.some(function(e){ return e.k==='init'; })) return true; if(it.qty==null) return false;
  var iid='init-'+it.id+'-'+(it._u||0); if(stTomb(iid)) return false; if(stGet(iid)) return true;
  return !!addEv({id:iid,k:'init',tk:it.id,box:boxOf(it),n:r1(it.qty),src:+it._u||0,at:1}); }
/* κουτί για −1 χωρίς κουτί: του κομματιού αν έχει, αλλιώς το πρώτο που έχει */
function pickBox(it,L,d){ if(isPlT(it)){ if(!(d<0)) return '-'; var o=plExt(it,L,d); return o.length?o[0][0]:'-'; } /* c2d-a: αγκίστρια / αξεσουάρ ανά μέρος */ var b=boxOf(it); if((L.box[b]||0)>0) return b; var ks=Object.keys(L.box).filter(function(k){ return L.box[k]>0; }); return ks[0]||b; }
function reconcileOne(it,ix){ if(!it||!QTYT[it.type]||it.qty==null) return false; var ev=(ix||evIndex())[it.id]||[]; if(!ev.length) return false;
  var base=it.qtyV, tk2=it.qtyT;
  if(base==null){ var ini=ev.filter(function(e){ return e.k==='init'; }).sort(function(a,b){ return (+b.src||0)-(+a.src||0); })[0]; if(!ini) return false; base=ini.n; tk2='n'+(it._u||0); } /* agent P2: αλλαγή πριν από το πρώτο γεγονός σε αυτό το κινητό */
  else if(r1(it.qty)===r1(base)) return false;
  var dn=r1(+it.qty-(+base)); if(!dn) return false;
  var local=it._su!=null&&+it._su!==+it._u; /* agent P2: εγγραφή χωρίς _su (επαναφορά αντιγράφου, ποτέ συγχρονισμένη) → κοινό id, όχι δεύτερο γεγονός */ /* αλλαγή που έγινε ΣΕ ΑΥΤΟ το κινητό (π.χ. καταγραφή ψαριού): δικό της γεγονός, όχι κοινό με άλλο κινητό (ChatGPT P1) */
  var id=local?nid('x',it.id):'ext-'+it.id+'-'+(tk2||('u'+(it._u||0)))+'-'+r1(base) /* agent P1: και η βάση στο id, ώστε παλιό qtyT με νέα βάση να μη συγκρούεται */, cur=local?null:stGet(id), src=+it._u||0;
  if(stTomb(id)) return false;
  if(!cur){ var L=ledger(it,ev); if(isPlT(it)&&local&&dn<0) plExt(it,L,dn).forEach(function(o,i){ addEv({id:i?nid('x',it.id):id,k:'d',tk:it.id,box:o[0],n:-o[1],why:'ext',src:src,at:nowAt()}); }); /* c2d-a (ChatGPT P1): τοπικό −n από το μέρος της εξόδου, αλλιώς από το μόνο μέρος με απόθεμα, αλλιώς «Χωρίς μέρος» */
    else addEv({id:id,k:'d',tk:it.id,box:isPlT(it)?'-':pickBox(it,L),n:dn,why:'ext',src:src,at:local?nowAt():(src||nowAt())}); } /* c2d-a (agent P1): κοινό ext- πάντα «Χωρίς μέρος» = ίδιο κουτί σε κάθε κινητό */
  else if(r1(cur.n)!==dn&&src>=(+cur.src||0)) stPut(Object.assign({},cur,{n:dn,src:src})); /* ίδια παλιά εγγραφή άλλαξε ξανά → ενημέρωση, όχι νέο −1 */
  mirror(it.id); return true; }
var recBusy=false;
function reconcile(){ if(recBusy) return 0; recBusy=true; var n=0; try{ var ix=evIndex(); (S().raw('tackle')||[]).forEach(function(x){ if(!x.deleted&&reconcileOne(x,ix)) n++; }); }catch(e){} recBusy=false; return n; }
function seenOf(tk,b){ return (evIndex()[tk]||[]).filter(function(e){ return e.k==='init'||e.k==='cnt'&&(e.box||'-')===b||touches(e,b)||e.k==='rev'&&e.pair; }).map(function(e){ return e.why==='ext'&&e.k==='d'&&/^ext-/.test(e.id)?e.id+'@'+r1(e.n):e.id; }); } /* ext μεταβλητό: κρατά και την τιμή που ήξερε η μέτρηση */
/* m-tk-lossn (Dinos 25/12/2026 07:16 «Ναι», brief v3 σημείο 11): −n με all:true = ΟΛΑ τα id των γεγονότων ή null.
   Μοιράζει σε μέρη / κουτιά χωρίς κανένα να βγει αρνητικό (πρώτα το μέρος της εξόδου ή το κουτί του κομματιού, μετά «χωρίς μέρος», μετά τα υπόλοιπα με σταθερή σειρά)·
   αν δεν φτάνει το απόθεμα ή ένα γεγονός δεν γραφτεί, αναιρούνται τα προηγούμενα και γυρίζει null. Κάθε γεγονός κρατά το lid της απώλειας. Χωρίς all: όπως πριν. */
function allSplit(it,L,need){ var bx=L.box||{}, ks=Object.keys(bx).filter(function(k){ return bx[k]>0; }), first=isPlT(it)?(tripPl()?plKey(tripPl()):null):boxOf(it), out=[];
  ks.sort(function(a,b){ var ra=a===first?0:a==='-'?1:2, rb=b===first?0:b==='-'?1:2; return ra-rb||(a<b?-1:a>b?1:0); });
  ks.forEach(function(k){ if(!(need>0)) return; var n=Math.min(need,bx[k]); if(n>0){ out.push([k,r1(n)]); need=r1(need-n); } }); return need>0?null:out; }
/* m-tk-fishloss: o.eid = σταθερό id (eid-0, eid-1 …), ίδιο σε κάθε κινητό· o.parts = [[κουτί, n]] όταν ξέρουμε από πού (επαναφορά ψαριού)· αν δεν φτάνει εκεί, null */
function adjAll(it,d,o){ if(!(d<0)) return null; var L0=ledger(it), parts=o.parts?(o.parts.every(function(p){ return p[1]>0&&(L0.box[p[0]]||0)>=p[1]; })?o.parts:null):allSplit(it,L0,r1(-d)); if(!parts||!parts.length) return null; var ids=[], bad=false;
  parts.forEach(function(x,i){ if(bad) return; var e={id:o.eid?o.eid+'-'+i:nid('d',it.id),k:'d',tk:it.id,box:x[0],n:-x[1],why:o.why||'used'}; if(o.lid) e.lid=String(o.lid); var j=addEv(e); if(j) ids.push(j); else bad=true; });
  if(bad){ ids.forEach(function(j){ addEv({id:nid('r',it.id),k:'rev',tk:it.id,of:j}); }); mirror(it.id); return null; }
  mirror(it.id); return ids; }
B.tkStock={
  state:function(it){ return ledger(it); },
  adj:function(it,d,o){ o=o||{}; it=stIt(it.id||it)||it; if(!it||it.qty==null) return null; reconcileOne(it); it=stIt(it.id)||it; if(!ensureInit(it)) return null;
    if(o.all) return adjAll(it,d,o); /* m-tk-lossn */
    if(isPlT(it)&&!o.box&&d<0){ var parts=plExt(it,ledger(it),d), first=null; parts.forEach(function(x){ var j=addEv({id:nid('d',it.id),k:'d',tk:it.id,box:x[0],n:-x[1],why:o.why||'used'}); if(!first) first=j; }); if(first) mirror(it.id); return first; } /* c2d-a (agent P1): −n σε δύο μέρη = δύο γεγονότα (η οθόνη δίνει μόνο −1) */
    var b=o.box||pickBox(it,ledger(it),d), id=addEv({id:nid('d',it.id),k:'d',tk:it.id,box:b,n:r1(d),why:o.why||(d<0?'used':'found')}); if(id) mirror(it.id); return id; },
  count:function(it,box,n){ it=stIt(it.id||it)||it; if(!it) return null; reconcileOne(it); it=stIt(it.id)||it; if(it.qty==null) it=Object.assign({},it,{qty:0}); if(!ensureInit(it)) return null;
    var b=box||boxOf(it), id=addEv({id:nid('c',it.id),k:'cnt',tk:it.id,box:b,n:Math.max(0,r1(n)),seen:seenOf(it.id,b)}); if(id) mirror(it.id); return id; },
  move:function(it,from,to,n){ it=stIt(it.id||it)||it; n=r1(n); if(!it||!(n>0)||!from||!to||from===to) return null; reconcileOne(it); it=stIt(it.id)||it; if(!ensureInit(it)) return null;
    var id=addEv({id:nid('m',it.id),k:'mv',tk:it.id,from:String(from),to:String(to),n:n}); if(id) mirror(it.id); return id; },
  undo:function(evId,fix){ var e=stGet(evId); if(!e||e.t!=='adj') return null; var id=addEv({id:fix?'rev-'+evId:nid('r',e.tk),k:'rev',tk:e.tk,of:evId}); /* fix (m-tk-fishloss): δύο κινητά που επιστρέφουν το ίδιο γράφουν την ίδια εγγραφή */ if(id) mirror(e.tk); return id; },
  /* για την οθόνη: ποσότητα του κομματιού όπως τη δίνουν τα γεγονότα (χωρίς γράψιμο) */
  qty:function(it){ if(!it||it.qty==null) return it?it.qty:null; var L=ledger(it); return L.has?Math.max(0,L.total):it.qty; },
  reversed:function(evId){ return stAll().some(function(x){ return x.t==='adj'&&x.k==='rev'&&x.of===evId; }); }, has:function(evId){ return !!stGet(evId); }, byLid:function(lid){ return stAll().filter(function(x){ return x.t==='adj'&&x.k==='d'&&x.lid===lid; }).map(function(x){ return x.id; }); }, /* m-tk-lossn */
  /* m-tk-listb: πόσα είναι σε ΚΑΘΕ κουτί (3 εδώ, 2 εκεί) · {κουτί:n} · null = χωρίς ποσότητα · '~' = χωρίς κουτί. Παλιό τεχνητό με όνομα κουτιού χωρίς boxId: τα «-» του είναι στο κουτί του */
  byBox:function(it,ix){ var pk=bxKey(it)||'~', o={}, chk={}; if(it.qty==null){ o[pk]=null; return {n:o,chk:chk}; } var L=ledger(it,ix?(ix[it.id]||[]):undefined);
    Object.keys(L.box).forEach(function(k){ var b=k==='-'||k.indexOf('pl:')===0?(it.boxId?'~':pk):k, n=L.box[k]; if(L.chk&&L.chk[k]||n<0) chk[b]=1; if(n>0||b===pk||chk[b]) o[b]=r1((o[b]||0)+Math.max(0,n)); }); if(o[pk]===undefined) o[pk]=0; return {n:o,chk:chk}; },
  /* το κλειδί των γεγονότων για το «−1» σε αυτό το κουτί */
  realBox:function(it,b){ var L=ledger(it); if(b==='~') return '-'; return !(L.box[b]>0)&&!it.boxId&&b===bxKey(it)?'-':b; },
  reconcile:reconcile, boxOf:boxOf, index:evIndex, ledger:ledger, pickBox:pickBox,
  /* c2d-a: πολλές μετακινήσεις ως μία κίνηση· αν μία αποτύχει, αναιρούνται όσες γράφτηκαν (ChatGPT P1) */
  /* m14 (Μ13.46): όλα τα γεγονότα με ΜΙΑ εγγραφή. Πριν γράφονταν ένα ένα και, σε γεμάτο κινητό, αποτύγχανε και η αναίρεση: «τίποτα δεν άλλαξε» ενώ τα μισά είχαν μετακινηθεί */
  moveMany:function(it,list){ it=stIt(it.id||it)||it; var L=(list||[]).map(function(x){ return [x[0],x[1],r1(x[2])]; }); if(!it||!L.length||L.some(function(x){ return !x[0]||!x[1]||x[0]===x[1]||!(x[2]>0); })) return null; reconcileOne(it); it=stIt(it.id)||it; if(!ensureInit(it)) return null;
    var ids=null; try{ ids=S().saveMany(STK,L.map(function(x){ return evRec({id:nid('m',it.id),k:'mv',tk:it.id,from:String(x[0]),to:String(x[1]),n:x[2]}); }),{quiet:true}); }catch(e){} if(!ids) return null; mirror(it.id); return ids; },
  isPl:function(x){ return isPlT(x); }, plKey:plKey, plOf:plOfKey, plQty:function(it){ return plQty(it); }, plHolders:plHolders
};
/* αλλαγή ποσότητας από άλλο σημείο (καταγραφή ψαριού, παλιά έκδοση από τον συγχρονισμό) → γεγονός ext, αμέσως μετά */
try{ if(B.on) B.on('store',function(k){ if(k!=='alkyon-tackle'||recBusy) return; setTimeout(reconcile,0); }); }catch(e){}
/* m-tk-stock-c1 (Dinos 22/12 22:20 «Ναι», brief `alkyon-m-tk-stock-c1-brief-2026-12-22.md` v7): ΛΙΣΤΑ ΑΓΟΡΩΝ ως εγγραφές stock.
     {t:'shop', id, txt, tk?, n?, box?, off?, offAt?, at}   γραμμή (tk = κομμάτι εξοπλισμού, n = πόσα θέλεις)· σβήσιμο = tombstone
   «Αγόρασα» = γεγονός stock-b {t:'adj', k:'d', why:'buy', n>0, box, shop:<γραμμή>, pb:[όλες οι γνωστές αγορές του κομματιού]}·
   κάθε αγορά μετρά (και σε παλιά έκδοση: d +n), μόνο ένα rev την αναιρεί. Δύο αγορές που δεν ήξερε η μία την άλλη (καμία στο pb της άλλης)
   → ερώτηση «ήταν μία ή δύο;»: «μία» = rev της μικρότερης, id rev-<αυτής> (ίδιο σε δύο κινητά), «δύο» = {k:'ack'} id ack-<a>-<b>.
   Η κατάσταση της γραμμής (αγόρασες / μένουν / κλειστή) ΥΠΟΛΟΓΙΖΕΤΑΙ, δεν γράφεται. Γραμμές του ίδιου κομματιού που ήταν ανοιχτές μαζί
   (από δύο κινητά) φαίνονται ως μία: θέλεις = το μεγαλύτερο n, το «Αγόρασα» πάει στη νεότερη.
   Μεταφορά από το alkyon-tk-shop ({id,t,d}) με τα ίδια id, _u=1 (ό,τι υπάρχει ή σβήστηκε αλλού κερδίζει), χωρίς διπλές ανοιχτές ίδιου κειμένου.
   Το παλιό κλειδί κρατά πάντα τις τωρινές γραμμές (αντίγραφο ασφαλείας, παλιά έκδοση)· αν αλλάξει από αλλού (επαναφορά), ξαναδιαβάζεται. */
var SHK0='alkyon-tk-shop', SHMIG='alkyon-shop-mig', SHDAY=864e5;
function normT(s){ return String(s==null?'':s).trim().toLowerCase().replace(/\s+/g,' '); }
function hsh(s){ var x=0; s=String(s); for(var i=0;i<s.length;i++) x=(x*31+s.charCodeAt(i))|0; return (x>>>0).toString(36); }
function shRecs(){ return stAll().filter(function(x){ return x.t==='shop'&&typeof x.txt==='string'; }); }
function shOld(){ var a=ls.get(SHK0,[]); return Array.isArray(a)?a.filter(function(x){ return x&&typeof x.t==='string'&&x.t.trim(); }):[]; }
function shImport(arr){ var ok=true, open={}; shRecs().forEach(function(x){ if(!x.off) open[normT(x.txt)]=x.id; });
  arr.forEach(function(x,i){ var k=normT(x.t), id=String(x.id||('s0-'+hsh(k))); if(stGet(id)||stTomb(id)) return; if(!x.d&&open[k]) return; /* ίδια ανοιχτή γραμμή (άλλο κινητό) */
    ok=stOld(Object.assign({id:id,t:'shop',txt:String(x.t).trim().slice(0,80),off:!!x.d,offAt:x.d?Date.now():0,at:i+1},x.d?{old:1}:{})) /* σειρά της παλιάς λίστας */&&ok; if(!x.d) open[k]=id; });
  return ok; }
function shMig(force){ try{ if(!S()||!S().raw) return; var a=shOld(), hh=hsh(JSON.stringify(a)), f=ls.get(SHMIG,null); if(!force&&f&&f.h===hh) return;
  if(shImport(a)) ls.set(SHMIG,{v:1,at:Date.now(),h:hh}); else ls.set(SHMIG,null); /* ChatGPT P1: χωρίς σημαία → καμία αντιγραφή πάνω στο παλιό κλειδί, νέα προσπάθεια */ }catch(e){} }
function buysOf(tk,ix){ return ((ix||evIndex())[tk]||[]).filter(function(e){ return e.k==='d'&&e.why==='buy'; }); }
function revSet(ev){ var r={}; (ev||[]).forEach(function(e){ if(e.k==='rev'&&e.of) r[e.of]=1; }); return r; }
function ackId(a,b){ var p=[String(a),String(b)].sort(); return 'ack-'+p[0]+'-'+p[1]; }
/* κατάσταση ομάδας γραμμών: αγορές, ερωτήσεις, κλειστή */
function grpState(G,ix,orph){ var ids={}; G.forEach(function(r){ if(!r.v) ids[r.id]=1; }); if(G[0].v&&orph) Object.keys(orph).forEach(function(k){ ids[k]=1; }); /* γραμμή «φάντασμα»: αγορές με γραμμή που σβήστηκε */ var tk=G[0].tk, ev=tk?((ix||evIndex())[tk]||[]):[], rv=revSet(ev), ack={};
  ev.forEach(function(e){ if(e.k==='ack') ack[e.id]=1; });
  var all=ev.filter(function(e){ return e.k==='d'&&e.why==='buy'&&!rv[e.id]; }).sort(later), bu=all.filter(function(e){ return ids[e.shop]; }), pend=[];
  for(var i=0;i<all.length;i++) for(var j=i+1;j<all.length;j++){ var a=all[i], b=all[j]; if(!ids[a.shop]&&!ids[b.shop]) continue; /* agent P2: και αγορά σε άλλη γραμμή του ίδιου κομματιού */
    if((a.pb||[]).indexOf(b.id)<0&&(b.pb||[]).indexOf(a.id)<0&&!ack[ackId(a.id,b.id)]) pend.push(String(a.id)<String(b.id)?[a,b]:[b,a]); }
  var hi=0, lo=0, sub={}; bu.forEach(function(e){ hi+=+e.n||0; }); lo=hi; pend.forEach(function(p){ if(ids[p[0].shop]&&!sub[p[0].id]){ sub[p[0].id]=1; lo-=+p[0].n||0; } }); /* agent P3: κάθε αγορά αφαιρείται μία φορά */
  var want=null; G.forEach(function(r){ if(+r.n>0) want=Math.max(want||0,+r.n); });
  var newest=G[G.length-1], lastAt=0; G.forEach(function(r){ lastAt=Math.max(lastAt,+r.at||0); });
  var offR=G.filter(function(r){ return r.off&&(+r.offAt||0)>=lastAt; })[0]||(G.every(function(r){ return r.off; })?G[0]:null);
  var reach=null, s=0; if(!pend.length) for(var k=0;k<bu.length;k++){ s+=+bu[k].n||0; if(want!=null?s>=want:s>0){ reach=bu[k]; break; } }
  var closed=!pend.length&&(!!offR||!!reach), cAt=closed?Math.max(offR?+offR.offAt||0:0,reach?+reach.at||0:0):0;
  return {id:newest.id,ids:Object.keys(ids),txt:newest.txt,tk:tk||null,box:newest.box||null,want:want,bought:r1(hi),low:r1(lo),pend:pend,buys:bu,off:!!offR,closed:closed,closeAt:cAt,at:+newest.at||0}; }
function shGroups(){ shMig(); var ix=evIndex(), recs=shRecs().sort(function(a,b){ return ((+a.at||0)-(+b.at||0))||(String(a.id)<String(b.id)?-1:1); }), byTk={}, out=[];
  recs.forEach(function(r){ if(r.old){ out.push(grpState([r],ix)); return; } /* agent P1: γραμμή που μεταφέρθηκε ήδη αγορασμένη δεν παίρνει μαζί της ανοιχτές */ var k=r.tk?'tk:'+r.tk:'tx:'+normT(r.txt); (byTk[k]=byTk[k]||[]).push(r); }); /* και γραμμές χωρίς κομμάτι, ίδιου κειμένου, από δύο κινητά */
  Object.keys(byTk).forEach(function(k){ var G=null; byTk[k].forEach(function(r){ /* ίδια ομάδα όσο η προηγούμενη ήταν ανοιχτή όταν γράφτηκε αυτή */
      if(G){ var st=grpState(G,ix); if(!st.closed||st.closeAt>(+r.at||0)){ G.push(r); return; } out.push(st); } G=[r]; });
    if(G) out.push(grpState(G,ix)); });
  /* ChatGPT P1: «Καθάρισε» σε ένα κινητό ενώ υπάρχει αγορά από άλλο που δεν ήξερε → η ερώτηση μένει, σε γραμμή χωρίς εγγραφή */
  var have={}; recs.forEach(function(r){ have[r.id]=1; }); Object.keys(ix).forEach(function(tk){ var orph={}, n=0; (ix[tk]||[]).forEach(function(e){ if(e.k==='d'&&e.why==='buy'&&e.shop&&!have[e.shop]){ orph[e.shop]=1; n++; } }); if(!n) return;
    var it=stIt(tk), st=grpState([{id:'v-'+tk,v:1,tk:tk,txt:it&&it.name||'—',at:0}],ix,orph); if(st.pend.length&&!out.some(function(g){ return g.tk===tk&&g.pend.length; })){ st.ids=[st.id]; out.push(st); } });
  return out.sort(function(a,b){ return (a.at-b.at)||(a.id<b.id?-1:1); }); }
function shLines(all){ var now=Date.now(), L=shGroups(); shMirror(L); return all?L:L.filter(function(g){ return !(g.closed&&now-g.closeAt>SHDAY); }); } /* αγορασμένες κρύβονται μετά από 24 ώρες */
function shMirror(L){ try{ if(!ls.get(SHMIG,null)) return; /* agent P2: πριν πετύχει η μεταφορά, το παλιό κλειδί μένει */ var o=L.filter(function(g){ return !/^v-/.test(g.id)&&!(g.closed&&Date.now()-g.closeAt>SHDAY); }).map(function(g){ return {id:g.id,t:g.txt,d:g.closed}; }), j=JSON.stringify(o);
  if(JSON.stringify(shOld())!==j) ls.set(SHK0,o); var f=ls.get(SHMIG,null), hh=hsh(j); if(!f||f.h!==hh) ls.set(SHMIG,{v:1,at:Date.now(),h:hh}); }catch(e){} }
function shFind(id){ var L=shGroups(); for(var i=0;i<L.length;i++) if(L[i].ids.indexOf(id)>=0) return L[i]; return null; }
B.tkShop={
  lines:shLines, find:shFind,
  /* νέα γραμμή· null αν υπάρχει ήδη ανοιχτή (ίδιο κομμάτι, ή ίδιο κείμενο χωρίς κομμάτι) */
  add:function(txt,o){ o=o||{}; txt=String(txt||'').trim().slice(0,80); if(!txt) return null; var L=shGroups().filter(function(g){ return !g.closed; });
    if(L.some(function(g){ return o.tk&&g.tk===o.tk||!g.tk&&normT(g.txt)===normT(txt); })) return null; /* και παλιά γραμμή κειμένου ίδιου ονόματος (agent P2) */
    var r={id:'s'+tok(),t:'shop',txt:txt,at:nowAt()}; if(o.tk){ r.tk=String(o.tk); if(+o.n>0) r.n=r1(o.n); if(o.box) r.box=String(o.box); }
    return stPut(r)?r.id:null; },
  /* ☐ / «Ολοκλήρωση χωρίς αναπλήρωση»: σε όλες τις γραμμές της ομάδας, πάνω στην τρέχουσα εγγραφή */
  done:function(id,on){ var g=shFind(id); if(!g) return false; var ok=true, t=nowAt(); g.ids.forEach(function(x){ var c=stGet(x); if(c&&!!c.off!==!!on) ok=stPut(Object.assign({},c,on?{off:true,offAt:t}:{off:false,offAt:0}))&&ok; }); return ok; },
  del:function(id){ var g=shFind(id); if(!g) return null; var keep=g.ids.map(function(x){ return stGet(x); }).filter(Boolean).map(function(x){ return Object.assign({},x); }); keep.forEach(function(x){ stDel(x.id); });
    return function(){ keep.forEach(function(x){ if(stGet(x.id)) return; var r=Object.assign({},x); delete r._u; delete r._su; stPut(r); }); }; },
  clearDone:function(){ shGroups().forEach(function(g){ if(g.closed) g.ids.forEach(stDel); }); },
  /* «Αγόρασα n» στο κουτί box: γεγονός αγοράς, μετά το κομμάτι = σύνολο */
  buy:function(id,n,box){ var g=shFind(id); n=r1(n); if(!g||!g.tk||!(n>0)) return null; var it=stIt(g.tk); if(!it||it.qty==null) return null; reconcileOne(it); it=stIt(it.id)||it; if(!ensureInit(it)) return null;
    var pb=buysOf(it.id).map(function(e){ return e.id; }), b=box||boxOf(it), ev=addEv({id:nid('b',it.id),k:'d',tk:it.id,box:String(b),n:n,why:'buy',shop:g.id,pb:pb}); if(ev) mirror(it.id); return ev; },
  /* απάντηση στο «ήταν μία ή δύο;» — ίδιο id σε κάθε κινητό */
  resolve:function(id,one,pa,pbid){ var g=shFind(id); if(!g||!g.pend.length) return false; var ok=true;
    var P=g.pend.filter(function(p){ return !pa||p[0].id===pa&&p[1].id===pbid||p[0].id===pbid&&p[1].id===pa; }); if(!P.length) return false; P.forEach(function(p){ var a=p[0], b=p[1]; /* ChatGPT P1: μόνο το ζεύγος που είδε ο χρήστης */
      if(one){ var rid='rev-'+a.id; if(!stGet(rid)&&!stTomb(rid)) ok=!!addEv({id:rid,k:'rev',tk:a.tk,of:a.id,pair:b.id})&&ok; }
      else { var k=ackId(a.id,b.id); if(!stGet(k)&&!stTomb(k)) ok=!!addEv({id:k,k:'ack',tk:a.tk,a:a.id,b:b.id})&&ok; } });
    if(g.tk) mirror(g.tk); return ok; },
  lastBuy:function(tk){ var ev=evIndex()[tk]||[], rv=revSet(ev), L=ev.filter(function(e){ return e.k==='d'&&e.why==='buy'&&!rv[e.id]; }).sort(later); return L[L.length-1]||null; },
  mig:shMig, norm:normT
};
/* m-tk-stock-c2a (Dinos 23/12 00:46 «Ναι», brief `alkyon-m-tk-stock-c2-brief-2026-12-23.md` v3): «📍 ΠΟΥ ΕΙΝΑΙ».
   Σημεία: Βάρκα / Σπίτι / Αυτοκίνητο είναι εικονικά (δεν γράφονται ποτέ στην ανάγνωση)· μετονομασία = {t:'place',id:'pl-boat',n} με κανονικό _u·
   δικά σου {t:'place',id:'pl-<τυχαίο>',n} (όριο 2 μόνο στην οθόνη). Σβήσιμο σημείου = tombstone, καμία αλυσίδα: θέσεις προς αυτό γίνονται «άγνωστη».
   Θέση = τρέχουσα κατάσταση, LWW ανά εγγραφή: {t:'loc', id:'loc-<bag|box|tk>-<ref>', k, ref, pl, at, own?}. Το at μόνο για την ηλικία («σήμερα»),
   ΠΟΤΕ για σύγκριση ανάμεσα σε διαφορετικές εγγραφές (ρολόγια κινητών). Κουτί: δική του θέση με own:true («εκτός τσάντας») κερδίζει·
   αλλιώς η θέση της τσάντας του· δύο τσάντες με άλλη θέση → «δύο»· χωρίς τσάντα → δική του. Σετ: από καλάμι + μουλινέ (διαφορά → «χωριστά»). */
var PL0=[['pl-boat',T('Βάρκα','Boat')],['pl-home',T('Σπίτι','Home')],['pl-car',T('Αυτοκίνητο','Car')]], PLMAX=2, BIGT={rod:1,reel:1,gun:1,net:1,ll:1,trap:1};
function isDefPl(id){ return PL0.some(function(p){ return p[0]===id; }); }
function plList(){ var by={}, all=stAll(); all.forEach(function(x){ if(x.t==='place') by[x.id]=x; });
  var out=PL0.map(function(p){ var r=by[p[0]], n=r&&cleanN(r.n); return {id:p[0],n:n||p[1],def:true}; });
  all.filter(function(x){ return x.t==='place'&&!isDefPl(x.id)&&cleanN(x.n); }).sort(function(a,b){ return ((+a.at||0)-(+b.at||0))||(String(a.id)<String(b.id)?-1:1); }).forEach(function(x){ out.push({id:x.id,n:cleanN(x.n)}); });
  return out; }
function locId(k,ref){ return 'loc-'+k+'-'+ref; }
/* ένας πίνακας ανά σχεδίαση (όχι αναζήτηση ανά γραμμή) */
function locMap(){ var L={}, bagOf={}, bags={}, pls={}, tk={}; stAll().forEach(function(x){
    if(x.t==='loc'&&x.k&&x.ref!=null&&x.pl) L[x.k+':'+x.ref]=x; else if(x.t==='bb'&&x.bag&&x.box) (bagOf[x.box]=bagOf[x.box]||[]).push(x.bag); else if(x.t==='bag') bags[x.id]=x; });
  try{ (S().raw('tackle')||[]).forEach(function(x){ if(x&&!x.deleted&&x.id!=null) tk[x.id]=x; }); }catch(e){} /* agent P1: μία ανάγνωση ανά σχεδίαση */
  plList().forEach(function(p){ pls[p.id]=p; });
  var any=Object.keys(L).some(function(key){ var r=L[key]; return r.k==='bag'?!!bags[r.ref]:r.k==='tk'?!!tk[r.ref]:true; }); /* agent P2: ορφανές θέσεις (σβησμένο κομμάτι / τσάντα) δεν μετράνε */
  return {L:L,bagOf:bagOf,bags:bags,pls:pls,tk:tk,any:any}; }
function locR(M,key){ var r=M.L[key]; return r&&M.pls[r.pl]?r:null; } /* σημείο που σβήστηκε → άγνωστη */
function bagsOfBox(M,k){ var s={}; return (M.bagOf[k]||[]).filter(function(b){ if(!M.bags[b]||s[b]) return false; s[b]=1; return true; }); }
/* {pl,at,why} · why: self | own (εκτός τσάντας) | bag | set | two (δύο τσάντες) | split (σετ) | none */
function locOf(k,ref,M){ M=M||locMap(); ref=String(ref); var r;
  if(k==='bag'){ if(!M.bags[ref]) return {pl:null,why:'none'}; r=locR(M,'bag:'+ref); return r?{pl:r.pl,at:+r.at||0,why:'self'}:{pl:null,why:'none'}; }
  if(k==='box'){ var raw=M.L['box:'+ref], bl=bagsOfBox(M,ref);
    if(raw&&raw.own&&bl.length){ r=locR(M,'box:'+ref); return r?{pl:r.pl,at:+r.at||0,why:'own',bags:bl}:{pl:null,why:'none',bags:bl}; }
    var bs=bl.map(function(b){ return {b:b,r:locR(M,'bag:'+b)}; }).filter(function(o){ return o.r; });
    if(bs.length){ var ps={}; bs.forEach(function(o){ ps[o.r.pl]=1; }); if(Object.keys(ps).length>1||bs.length<bl.length) return {pl:null,why:'two',bags:bl}; /* ChatGPT P2: δύο τσάντες, η μία άγνωστη → θέλει επιβεβαίωση */
      var at=Math.max.apply(null,bs.map(function(o){ return +o.r.at||0; })); return {pl:bs[0].r.pl,at:at,why:'bag',bag:bs[0].b,bags:bl}; }
    r=locR(M,'box:'+ref); return r?{pl:r.pl,at:+r.at||0,why:'self',bags:bl}:{pl:null,why:'none',bags:bl}; }
  var it=M.tk[ref]; if(!it) return {pl:null,why:'none'}; if(it.type==='set'){ var ms=(it.members||[]).map(function(i){ return M.tk[i]; }).filter(function(y){ return y&&BIGT[y.type]; }); if(!ms.length) return {pl:null,why:'none'};
    var os=ms.map(function(y){ return locOf('tk',y.id,M); }), known=os.filter(function(o){ return o.pl; }), p2={}; known.forEach(function(o){ p2[o.pl]=1; });
    if(Object.keys(p2).length>1) return {pl:null,why:'split'}; if(known.length<os.length) return {pl:null,why:'none'}; /* agent P2: «χωριστά» μόνο όταν δύο γνωστά σημεία διαφέρουν */
    return {pl:known[0].pl,at:Math.min.apply(null,known.map(function(o){ return o.at||0; })),why:'set'}; }
  r=locR(M,'tk:'+ref); return r?{pl:r.pl,at:+r.at||0,why:'self'}:{pl:null,why:'none'}; }
/* εγγραφή θέσης· επιστρέφει {id,u,prev} για Αναίρεση (compare-and-set) ή null */
/* m-tk-stock-c2c: ld = {fr, le} μόνο από το «Φόρτωσα» → ldAt = at (φορτωμένο μόνο όσο ldAt === at)· κάθε άλλη εγγραφή σβήνει ldAt / fr / le.
   Παλιό κινητό κρατά τα πεδία αλλά γράφει νέο at, άρα ακυρώνει μόνο του τη φόρτωση. */
function locPut(k,ref,pl,own,ld){ var id=locId(k,ref), cur=stGet(id), prev=cur?Object.assign({},cur):null, r=Object.assign({},cur||{},{id:id,t:'loc',k:k,ref:String(ref),pl:String(pl),at:Date.now()});
  if(own) r.own=true; else delete r.own; if(ld){ r.ldAt=r.at; if(ld.fr) r.fr=String(ld.fr); else delete r.fr; r.le=+ld.le||0; } else { delete r.ldAt; delete r.fr; delete r.le; } if(!stPut(r)) return null; var now=stGet(id); return {id:id,u:now?now._u:null,prev:prev}; }
function locDel(k,ref){ var id=locId(k,ref), cur=stGet(id); if(!cur) return {id:id,u:null,prev:null,noop:true}; var prev=Object.assign({},cur); if(!stDel(id)) return null; return {id:id,u:null,prev:prev}; }
/* κουτί: ίδιο σημείο με την τσάντα → ακολουθεί την τσάντα (σβήνει το «εκτός»)· άλλο σημείο → own:true · χωρίς τσάντα → δική του */
/* ChatGPT P1: το «εκτός» φεύγει ΜΟΝΟ με ρητό «Ξανά στην τσάντα»· επιβεβαίωση κουτιού δεν ανανεώνει την τσάντα (τα άλλα κουτιά της δεν ελέγχθηκαν) */
function locBox(k,pl,M,ld){ M=M||locMap(); var bl=bagsOfBox(M,k), raw=M.L['box:'+k];
  if(!bl.length) return [locPut('box',k,pl,false,ld)];
  if(raw&&raw.own) return [locPut('box',k,pl,true,ld)];
  var bp=bl.map(function(b){ var r=locR(M,'bag:'+b); return r?r.pl:null; }).filter(Boolean);
  if(!bp.length) return [locPut('box',k,pl,false,ld)]; /* τσάντα χωρίς θέση: θέση του κουτιού χωρίς «εκτός» (ακολουθεί την τσάντα μόλις αποκτήσει) */
  if(bp.length===bl.length&&bp.every(function(p){ return p===pl; })) return [{id:locId('box',k),u:null,prev:null,noop:true}]; /* ήδη εκεί, με την τσάντα */
  return [locPut('box',k,pl,true,ld)]; }
function locUndo(list){ var skip=0; (list||[]).slice().reverse().forEach(function(c){ if(!c||c.noop) return; var now=stGet(c.id);
    if((now?now._u:null)!==c.u){ skip++; return; } /* άλλαξε από άλλο κινητό στο μεταξύ: δεν το πατάμε */
    var ok=true; if(c.prev){ var r=Object.assign({},c.prev); delete r._u; delete r._su; ok=stPut(r); } else if(now) ok=stDel(c.id); if(!ok) skip++; }); /* ChatGPT P2: αποτυχία αποθήκευσης μετρά */
  return skip; }
function plAdd(n){ n=cleanN(n); if(!n) return null; var mine=plList().filter(function(p){ return !p.def; }); if(mine.length>=PLMAX) return null;
  if(plList().some(function(p){ return p.n.toLowerCase()===n.toLowerCase(); })) return null; var r={id:'pl-'+tok(),t:'place',n:n,at:nowAt()}; return stPut(r)?r.id:null; }
function plRen(id,n){ n=cleanN(n); if(!n) return false; var c=stGet(id); if(!c&&!isDefPl(id)) return false; return stPut(Object.assign({},c||{},{id:id,t:'place',n:n})); }
function plDel(id){ if(isDefPl(id)) return false; return !!stGet(id)&&stDel(id); }
/* m-tk-stock-c2d-a (Dinos 23/12 15:13 «Ναι», brief c2d v3): αγκίστρια / αξεσουάρ: το «κουτί» της ποσότητας είναι το ΜΕΡΟΣ.
   Ίδια γεγονότα adj με κλειδί pl:<μέρος>· «-» = χωρίς μέρος. Κλειδί για μέρος που σβήστηκε / δεν έφτασε ακόμη: μετρά (μόνο στην οθόνη) στο «Χωρίς μέρος»,
   αλλά οι μετακινήσεις αφαιρούν από το πραγματικό κλειδί (ChatGPT P1). Ποτέ loc → τα αναλώσιμα δεν μπαίνουν στο Ξεφόρτωμα. */
var PLT={hook:1,acc:1};
function isPlT(x){ return !!x&&!!PLT[x.type]; }
function plKey(pl){ return 'pl:'+pl; }
function plOfKey(k){ return k&&String(k).indexOf('pl:')===0?String(k).slice(3):null; }
function plQty(it,L){ L=L||ledger(it); var pls={}, o={by:{},none:0,keys:{},neg:false,chk:false}; plList().forEach(function(p){ pls[p.id]=1; });
  Object.keys(L.box).forEach(function(k){ var n=+L.box[k]||0, p=plOfKey(k); o.keys[k]=n; if(L.chk&&L.chk[k]) o.chk=true; if(n<0) o.neg=true; if(p&&pls[p]) o.by[p]=(o.by[p]||0)+n; else o.none+=n; });
  return o; }
/* μέρος της εξόδου: ενεργή, ή που τελείωσε ως 12 ώρες πριν· βάρκα → Βάρκα, ακτή / λίμνη → Αυτοκίνητο (προτίμηση, ChatGPT P2) */
function tripPl(){ var pr=null; try{ var s=B.trip&&B.trip.state?B.trip.state():null; if(s&&s.active) pr=s.prof; }catch(e){}
  if(!pr){ var t=null; tripList().forEach(function(x){ if(!t||+x.endMs>+t.endMs) t=x; }); if(t&&Date.now()-(+t.endMs)<12*36e5) pr=t.prof; }
  return pr==='boat'?'pl-boat':(pr==='shore'||pr==='lake')?'pl-car':null; }
/* −n τοπικά: [[κλειδί, n], …] · ποτέ «από το μεγαλύτερο». Το μέρος της εξόδου είναι προτίμηση: αν εκεί είχε απόθεμα, το υπόλοιπο πάει «Χωρίς μέρος»
   (η Βάρκα είχε λάθος μέτρηση, όχι το Σπίτι)· αν εκεί δεν είχε τίποτα, ισχύει το βήμα 2 (agent P1: όπως το brief) */
function plExt(it,L,dn){ var need=r1(-dn), P=plQty(it,L), out=[], used={}, tp=tripPl();
  function take(k){ var n=Math.min(need,Math.max(0,P.keys[k]||0)); if(n>0){ out.push([k,n]); used[k]=1; need=r1(need-n); } }
  if(tp) take(plKey(tp));
  if(need>0&&(!tp||!(P.keys[plKey(tp)]>0))){ var pos=Object.keys(P.keys).filter(function(k){ return k!=='-'&&!used[k]&&P.keys[k]>0; }); if(pos.length===1) take(pos[0]); }
  if(need>0) out.push(['-',need]);
  return out; }
/* κομμάτια με απόθεμα σε ένα μέρος (για το σβήσιμο μέρους) */
function plHolders(pl){ var k=plKey(pl), out=[]; try{ (S().raw('tackle')||[]).forEach(function(x){ if(!x||x.deleted||!isPlT(x)||x.qty==null) return; var n=ledger(x).box[k]; if(n>0) out.push({it:x,n:n}); }); }catch(e){} return out; }
B.tkLoc={BIG:BIGT,map:locMap,of:locOf,set:function(k,ref,pl,own){ return k==='box'?locBox(ref,pl):[locPut(k,ref,pl,own)]; },clear:function(k,ref){ return [locDel(k,ref)]; },undo:locUndo,
  any:function(){ return locMap().any; },
  places:{list:plList,add:plAdd,rename:plRen,del:plDel,max:PLMAX,isDef:isDefPl,name:function(id){ var p=plList().filter(function(x){ return x.id===id; })[0]; return p?p.n:''; }}};
/* m-tk-stock-c2b (Dinos 23/12 05:56 «Ναι», brief c2 v3 §c2b): «Για τη Βάρκα».
   Ανάγκη = 📌 «Μένει στη Βάρκα» {t:'want', id:'want-<pl>-<bag|box|tk>-<ref>', pl, k, ref, min?} + σετ / κουτιά των τεχνικών + «Πάντα παίρνω» {t:'want', id:'want-free-<τυχαίο>', pl, txt}.
   Κάθε γραμμή σε ΜΙΑ ενότητα: ok (εδώ, πρόσφατα) · bring (ξέρω πού είναι και είναι αλλού) · check (άγνωστη / παλιά / δύο τσάντες / σετ χωριστά / «Έλεγξε» του stock-b) · buy (δεν καλύπτεται από πουθενά).
   Μόνο ανάγνωση: κανένα missing() δεν γράφει. «Φόρτωσα» = θέσεις του c2a (LWW) με Αναίρεση compare-and-set. */
function wantId(pl,k,ref){ return 'want-'+pl+'-'+k+'-'+ref; }
function wantsOf(pl){ return stAll().filter(function(x){ return x.t==='want'&&x.pl===pl; }); }
function wantSet(pl,k,ref,on,min){ var id=wantId(pl,k,ref), cur=stGet(id);
  if(!on){ return cur?stDel(id):true; }
  var r=Object.assign({},cur||{},{id:id,t:'want',pl:String(pl),k:k,ref:String(ref)}); if(min>0) r.min=Math.round(min); else delete r.min; return stPut(r); }
function freeAdd(pl,txt){ txt=cleanN(txt); if(!txt) return null; if(wantsOf(pl).some(function(x){ return x.k==='free'&&String(x.txt||'').toLowerCase()===txt.toLowerCase(); })) return null;
  var nk=txt.toLowerCase().replace(/[^0-9a-zα-ωάέήίόύώϊϋΐΰ]+/g,'-').slice(0,24)||tok(), r={id:'want-free-'+pl+'-'+nk,t:'want',pl:String(pl),k:'free',txt:txt,at:nowAt()}; return stPut(r)?r.id:null; } /* agent P3: ίδιο κείμενο από δύο κινητά = μία εγγραφή */
/* m-tk-stock-c2c (agent P1): μόνο έξοδοι με Έναρξη / Τέλος (sid), όχι χειροκίνητες· τέλος όχι στο μέλλον (+10′) */
function tripList(){ var now=Date.now(), out=[]; try{ (S().raw('trips')||[]).forEach(function(x){ if(x&&!x.deleted&&x.sid&&!x.manual&&+x.endMs>0&&+x.endMs<=now+6e5) out.push(x); /* agent P2: «Παλιά ρίψη» (manual) δεν είναι έξοδος */ }); }catch(e){} return out; }
function lastTripEnd(L){ var t=0; (L||tripList()).forEach(function(x){ if(+x.endMs>t) t=+x.endMs; }); return t; }
function isOld(o,te){ if(!o||!o.pl||!o.at) return false; if(Date.now()-o.at>14*864e5) return true; return (o.pl==='pl-boat'||o.pl==='pl-car')&&te>o.at+30*6e4; } /* agent P2: ρολόγια δύο κινητών → περιθώριο 30′ */
function lureBoxesOf(M){ var by={}; Object.keys(M.tk).forEach(function(id){ var x=M.tk[id]; if(x.type!=='lure'||x.archived) return; var ks={}, k=bxKey(x), L=null;
  try{ L=B.tkStock&&x.qty!=null?B.tkStock.state(x):null; }catch(e){}
  if(L&&L.has) Object.keys(L.box).forEach(function(b){ if(b!=='-'&&b.indexOf('pl:')!==0&&(L.box[b]>0||L.chk&&L.chk[b])) ks[b]=1; }); else if(k) ks[k]=1; /* agent P1 + ChatGPT P1: με γεγονότα μόνο κουτιά με υπόλοιπο (ή «Έλεγξε») */
  Object.keys(ks).forEach(function(b){ (by[b]=by[b]||[]).push(x); }); }); return by; }
function boxFitsT(L,techs){ if(!L||!L.length||!techs.length) return false; var n=L.filter(function(t){ var a=B.lureTech.of(t); return techs.some(function(x){ return a.indexOf(x)>=0; }); }).length; return n>0&&n*2>=L.length; }
function setTechsOf(x){ return B.setTechs?B.setTechs(x):(Array.isArray(x.techs)?x.techs.slice():[]); }
/* τεχνικές που έχουν έστω ένα σετ ή κουτί */
function packTechs(){ var M=locMap(), have={}; Object.keys(M.tk).forEach(function(id){ var x=M.tk[id]; if(x.type==='set'&&!x.archived) setTechsOf(x).forEach(function(t){ have[t]=1; }); });
  var LB=lureBoxesOf(M); Object.keys(LB).forEach(function(k){ (B.lureTech.LIST||[]).forEach(function(T0){ if(boxFitsT(LB[k],[T0[0]])) have[T0[0]]=1; }); });
  return (B.lureTech.LIST||[]).filter(function(T0){ return have[T0[0]]; }).map(function(T0){ return T0[0]; }); }
/* ποσότητα τεχνητού ανά μέρος (κουτιά του stock-b + θέση του κουτιού)· '?' = άγνωστο μέρος, ή «Έλεγξε» */
function qtyByPl(x,M,te){ var m={}, add=function(p,n){ m[p]=(m[p]||0)+n; };
  if(isPlT(x)){ var P=plQty(x); Object.keys(P.by).forEach(function(p){ if(P.by[p]>0) add(p,P.by[p]); }); if(P.none>0){ add('?',P.none); m.__nop=1; } if(P.neg||P.chk) m.__unk=1; m.__P=P; return m; } /* c2d-a: αγκίστρια / αξεσουάρ: ποσότητα ανά μέρος */
  var L=null; try{ L=B.tkStock&&B.tkStock.state(x); }catch(e){} if(L&&L.has){ Object.keys(L.box).forEach(function(k){ var n=L.box[k]; if(L.chk&&L.chk[k]){ add('?',Math.max(0,n)); m.__unk=1; return; } if(!(n>0)) return; if(k==='-'||k.indexOf('pl:')===0){ add('?',n); m.__nb=1; return; } /* c2d-a: κλειδί μέρους σε τεχνητό (αλλαγή τύπου) = χωρίς κουτί */ /* ChatGPT P1: πρώτα η αβεβαιότητα, και με 0 / αρνητικό */ var o=locOf('box',k,M); if(o.pl&&!isOld(o,te)) add(o.pl,n); else { add('?',n); (m.__plbx=m.__plbx||[]).push(plTgt(k,o)); } }); return m; } /* c2c Δ: '?' μόνο από θέση κουτιού → ερώτηση θέσης, όχι Μέτρηση */ /* agent P2: παλιά θέση = άγνωστο */
  var k=bxKey(x), n=Math.max(0,+x.qty||0); if(!n) return m; var o=k?locOf('box',k,M):{pl:null}; if(o.pl&&!isOld(o,te)) add(o.pl,n); else { add('?',n); if(k) m.__plbx=[plTgt(k,o)]; else m.__nb=1; } return m; }
/* c2c Δ (agent P1): κουτί που ακολουθεί τσάντα → η ερώτηση είναι για την τσάντα (αλλιώς το ✓ θα ήταν noop) */
function plTgt(k,o){ return o&&o.why==='bag'&&o.bag?{k:'bag',ref:String(o.bag),box:k}:{k:'box',ref:String(k),box:k}; }
function nmOf(k,ref,M,LB){ if(k==='bag') return (M.bags[ref]&&M.bags[ref].n)||'—'; if(k==='box'){ var L=LB[ref]; return bxLabel(ref,L&&L[0]); } var x=M.tk[ref]; return x?(x.name||x.type):'—'; }
function packMissing(pl,o){ o=o||{}; pl=pl||'pl-boat'; var M=locMap(); o.trips=o.trips||tripList(); var te=o.te!=null?o.te:lastTripEnd(o.trips), LB=lureBoxesOf(M), techs=(o.tech||[]).slice(), R={bring:[],check:[],buy:[],ok:[],free:[],unl:[],pl:pl}, seen={}, ws=wantsOf(pl), UK=unloadKeys(unloadRows({M:M,pl:pl,trips:o.trips}));
  var need=[]; function push(k,ref,src,w){ var key=k+':'+ref; if(seen[key]) return; seen[key]=1; need.push({k:k,ref:String(ref),src:src,w:w}); }
  ws.forEach(function(w){ if(w.k==='free'){ R.free.push({id:w.id,txt:w.txt}); return; } var lx=w.k==='tk'?M.tk[w.ref]:null; if(lx&&lx.type==='lure'&&!lx.archived&&!(w.min>0)){ var lk=bxKey(lx); if(lk) push('box',lk,'pin'); return; } /* agent P1: τεχνητό χωρίς «τουλάχιστον» = το κουτί του */
  if(w.k==='bag'?M.bags[w.ref]:w.k==='box'?(LB[w.ref]||bagsOfBox(M,w.ref).length||M.L['box:'+w.ref]):M.tk[w.ref]) push(w.k,w.ref,'pin',w); });
  if(techs.length){ Object.keys(M.tk).forEach(function(id){ var x=M.tk[id]; if(x.type==='set'&&!x.archived&&setTechsOf(x).some(function(t){ return techs.indexOf(t)>=0; })) push('tk',id,'tech'); });
    Object.keys(LB).forEach(function(k){ if(boxFitsT(LB[k],techs)) push('box',k,'tech'); }); }
  /* τσάντα και κουτιά της μετρούν μία φορά: κουτί που ακολουθεί τσάντα της λίστας παραλείπεται */
  var bagNeed={}; need.forEach(function(n){ if(n.k==='bag') bagNeed[n.ref]=1; });
  var inSet={}; need.forEach(function(n){ var x=n.k==='tk'?M.tk[n.ref]:null; if(x&&x.type==='set') (x.members||[]).forEach(function(id){ inSet[id]=1; }); }); need=need.filter(function(n){ return !(n.k==='tk'&&inSet[n.ref]&&!(n.w&&n.w.min>0)); }); /* agent P2: σετ στη λίστα → όχι και τα κομμάτια του */
  need.forEach(function(n){ var it=n.k==='tk'?M.tk[n.ref]:null, nm=nmOf(n.k,n.ref,M,LB), e={k:n.k,ref:n.ref,n:nm,src:n.src};
    if(it&&it.archived){ e.why='arch'; R.buy.push(e); return; }
    /* αναλώσιμο τεχνητό με ελάχιστο: ποσότητα ανά μέρος */
    if(it&&n.w&&(it.type==='lure'&&n.w.min>0||isPlT(it)&&it.qty!=null)){ var q=qtyByPl(it,M,te), here=q[pl]||0, unk=q['?']||0, need0=n.w.min>0?n.w.min:1; e.min=need0; e.here=here; if(isPlT(it)) e.plt=1; /* c2d-a: αγκίστρια / αξεσουάρ */
      if(here>=need0){ R.ok.push(e); return; }
      if(e.plt&&q.__unk){ e.why='cnt'; e.unk=unk; R.check.push(e); return; } /* c2d-a: αρνητικό / «Έλεγξε» → πρώτα Μέτρηση */
      var short=need0-here, from=Object.keys(q).filter(function(p){ return p!==pl&&p!=='?'&&p.slice(0,2)!=='__'&&q[p]>0; }).sort(function(a,b){ return q[b]-q[a]; }), else0=from.reduce(function(s,p){ return s+q[p]; },0), take=Math.min(short,else0), rest=short-take;
      if(take>0){ e.take=take; e.from=from[0]; var left=take; e.src=[]; from.forEach(function(p){ if(left<=0) return; var n=Math.min(left,q[p]); e.src.push({pl:p,n:n}); left-=n; }); } /* ChatGPT P1: κατανομή ανά μέρος */
      if(rest>0&&(unk>0||q.__unk)){ e.why='qty'; e.unk=unk; if(e.plt) e.why=unk>0?'plUnk':'cnt'; else if(!q.__unk&&!q.__nb&&q.__plbx&&q.__plbx.length) { e.why='qtyPl'; e.boxes=q.__plbx.slice(); } R.check.push(e); return; } /* c2c Δ · c2d-a: «δεν ξέρεις πού είναι» / αρνητικό → Μέτρηση */
      if(rest>0&&take>0){ e.rest=rest; R.bring.push(e); return; } /* c2d-a (σχεδίαση P1): πρώτα «Πήρα», μετά η αγορά· ποτέ δύο κουμπιά σε μία γραμμή */
      if(rest>0){ e.buyN=rest; e.why='short'; R.buy.push(e); } else R.bring.push(e); return; } /* μία γραμμή, μία ενότητα: «πάρε 4 · αγόρασε 3» είναι αγορά */
    if(n.k==='box'){ var L=LB[n.ref]||[]; if(!L.length&&!bagsOfBox(M,n.ref).length&&n.src==='pin'){ e.why='empty'; R.buy.push(e); return; } }
    var lo=it&&it.type==='lure'?(bxKey(it)?locOf('box',bxKey(it),M):{pl:null,why:'none'}):locOf(n.k,n.ref,M); e.o=lo; /* τεχνητό: η θέση του κουτιού του */
    if(UK[n.k+':'+n.ref]&&lo.pl===pl){ R.unl.push(e); return; } /* c2c: ήδη στη γραμμή «Μετά την έξοδο», όχι και στο «Θέλουν έλεγχο» */
    if(n.k==='box'&&lo.why==='bag'&&bagNeed[lo.bag]) return;
    if(n.k==='box'&&lo.why==='bag'&&(lo.bags||[]).some(function(b){ return bagNeed[b]; })) return;
    if(lo.why==='two'){ e.why='two'; R.check.push(e); return; }
    if(lo.why==='split'){ e.why='split'; R.check.push(e); return; }
    if(!lo.pl){ e.why='unk'; R.check.push(e); return; }
    if(isOld(lo,te)){ e.why='old'; R.check.push(e); return; }
    if(it&&it.type==='lure'){ var L2=null; try{ L2=B.tkStock&&B.tkStock.state(it); }catch(z){} if(L2&&L2.chk&&Object.keys(L2.chk).length){ e.why='cnt'; R.check.push(e); return; } }
    if(lo.pl===pl) R.ok.push(e); else { e.from=lo.pl; R.bring.push(e); } });
  return R; }
/* «Φόρτωσα»: μόνο γραμμές bring χωρίς ποσότητα (τσάντα / κουτί / μεγάλο κομμάτι / σετ = καλάμι + μουλινέ) */
function packLoad(list,pl,o){ var M=locMap(), le=lastTripEnd(), out=[], cf=!!(o&&o.confirm); function ld(fr){ return cf?null:{fr:fr||'',le:le}; } /* confirm: «Στη Βάρκα ✓» = επιβεβαίωση, όχι φόρτωση */ /* c2c: από πού ήρθε + τελευταία έξοδος πριν από τη φόρτωση */
  (list||[]).forEach(function(e){ if(e.take!=null||e.k==='free') return; /* ποσότητα: με «Μετακίνηση», όχι με «Φόρτωσα» */
    if(e.k==='tk'){ var x=M.tk[e.ref]; if(x&&x.type==='lure'){ var lk=bxKey(x); if(lk) out=out.concat(locBox(lk,pl,locMap(),ld(e.from))); return; } if(x&&x.type==='set'){ (x.members||[]).forEach(function(id){ var y=M.tk[id]; if(y&&BIGT[y.type]) out.push(locPut('tk',id,pl,false,ld(locOf('tk',id,M).pl||e.from))); }); return; } out.push(locPut('tk',e.ref,pl,false,ld(e.from))); return; }
    if(e.k==='box'){ out=out.concat(locBox(e.ref,pl,locMap(),ld(e.from))); return; }
    out.push(locPut(e.k,e.ref,pl,false,ld(e.from))); });
  return out; }
/* m-tk-stock-c2c (Dinos 23/12 08:28 «Ναι», brief c2c v3): «Ξεφόρτωσα».
   Φορτωμένο = loc με ldAt === at (μόνο το «Φόρτωσα» το γράφει). Για ξεφόρτωμα όταν: δεν είναι στο Σπίτι, δεν έχει 📌 εκεί, είναι ακόμη εκεί, και
   (α) έγινε έξοδος με Έναρξη / Τέλος μετά: endMs > le (τέλος με τέλος, ίδια πηγή) ΚΑΙ startMs > ldAt − 30′ (ChatGPT P1: έξοδος offline πριν από τη φόρτωση δεν μετρά), ή
   (β) πέρασαν 18 ώρες χωρίς καταγεγραμμένη έξοδο. Όσο τρέχει έξοδος: τίποτα. Εκκρεμότητα ανά κομμάτι (ChatGPT P1). */
var UNL_H=18*36e5, UNL_M=30*6e4;
/* 📌 για ένα μέρος: ίδια εγγραφή, κουτί τεχνητού με 📌, κομμάτι σετ με 📌, σετ με 📌 (agent P2: ίδιος κανόνας στη λίστα και στο πάτημα) */
function pinIdx(pl,M){ var P={}; wantsOf(pl).forEach(function(w){ P[w.k+':'+w.ref]=1; var x=w.k==='tk'?M.tk[w.ref]:null; if(!x) return; if(x.type==='lure'){ var bk=bxKey(x); if(bk) P['box:'+bk]=1; } if(x.type==='set') (x.members||[]).forEach(function(m){ P['tk:'+m]=1; }); }); return P; }
function tripActive(){ try{ return !!(B.trip&&B.trip.active&&B.trip.active()); }catch(e){ return false; } }
function unloadRows(o){ o=o||{}; if(tripActive()) return []; var M=o.M||locMap(), TL=o.trips||tripList(), now=Date.now(), LB=null, rows=[], lost=null;
  function lostSet(){ if(lost) return lost; lost={}; TL.forEach(function(t){ (t.tkLoss||[]).forEach(function(e){ (e&&e.tk||[]).forEach(function(id){ var at=+e.t||+t.endMs||0; if(!lost[id]||lost[id]<at) lost[id]=at; }); }); }); return lost; }
  var PIN={}; function pinIn(pl){ return PIN[pl]||(PIN[pl]=pinIdx(pl,M)); }
  Object.keys(M.L).forEach(function(key){ var r=M.L[key]; if(r.ldAt==null||+r.ldAt!==+r.at) return; var pl=r.pl, k=r.k, ref=String(r.ref);
    if(pl==='pl-home'||!M.pls[pl]||(o.pl&&pl!==o.pl)) return;
    if(k==='bag'&&!M.bags[ref]) return; if(k==='tk'){ var x=M.tk[ref]; if(!x||x.archived) return; }
    if(pinIn(pl)[k+':'+ref]) return; /* 📌 για εκεί (και κουτί τεχνητού με 📌, κομμάτι σετ με 📌) */
    if(locOf(k,ref,M).pl!==pl) return; /* π.χ. κουτί που πλέον ακολουθεί τσάντα αλλού */
    var trip=TL.some(function(t){ return +t.endMs>(+r.le||0)&&+t.startMs>+r.ldAt-UNL_M; }), old=now-(+r.ldAt)>UNL_H;
    if(!trip&&!old) return;
    if(k==='tk'&&lostSet()[ref]>+r.ldAt-UNL_M) return; /* χάθηκε στην έξοδο */
    rows.push({k:k,ref:ref,pl:pl,r:r,why:trip?'trip':'old'}); });
  /* σετ: μία γραμμή όταν όλα τα μεγάλα κομμάτια του είναι φορτωμένα στο ίδιο μέρος */
  var byTk={}, used={}; rows.forEach(function(w){ if(w.k==='tk') byTk[w.ref]=w; });
  Object.keys(M.tk).forEach(function(id){ var st=M.tk[id]; if(st.type!=='set'||st.archived) return; var ms=(st.members||[]).filter(function(m){ var y=M.tk[m]; return y&&BIGT[y.type]; }); if(!ms.length) return;
    var ws=ms.map(function(m){ return byTk[m]; }); if(ws.some(function(w){ return !w||used[w.ref]; })) return; if(pinIn(ws[0].pl)['tk:'+id]) return; if(ws.some(function(w){ return w.pl!==ws[0].pl; })) return;
    ws.forEach(function(w){ used[w.ref]=1; }); rows.push({k:'set',ref:String(id),pl:ws[0].pl,members:ws,r:ws[0].r,why:ws.some(function(w){ return w.why==='trip'; })?'trip':'old'}); });
  rows=rows.filter(function(w){ return !(w.k==='tk'&&used[w.ref]); });
  rows.forEach(function(w){ var fr=w.r.fr||''; if(!LB&&w.k==='box') LB=lureBoxesOf(M); w.n=w.k==='set'?(M.tk[w.ref].name||'—'):nmOf(w.k,w.ref,M,LB||{}); w.fr=fr;
    w.dest=fr&&fr!==w.pl&&fr!=='pl-car'&&M.pls[fr]?fr:'pl-home'; /* ψαράς P2: το Αυτοκίνητο είναι πέρασμα */ w.gone=!!fr&&fr!=='pl-car'&&!M.pls[fr]; });
  var ord={bag:0,box:1,set:2,tk:3}; rows.sort(function(a,b){ return (ord[a.k]-ord[b.k])||String(a.n).localeCompare(String(b.n)); });
  return rows; }
function unloadKeys(rows){ var K={}; rows.forEach(function(w){ K[(w.k==='set'?'tk':w.k)+':'+w.ref]=1; (w.members||[]).forEach(function(m){ K['tk:'+m.ref]=1; }); }); return K; }
/* επανέλεγχος στο πάτημα (ChatGPT P1): ό,τι άλλαξε αλλού (θέση, φόρτωση, 📌) από τότε που σχεδιάστηκε η γραμμή παραλείπεται */
function unloadFresh(w,M){ var P=pinIdx(w.pl,M); if(w.k==='set'&&P['tk:'+w.ref]) return false; return (w.members||[w]).every(function(m){ var cur=stGet(locId(m.k,m.ref)); return cur&&cur._u===m.r._u&&cur.ldAt!=null&&+cur.ldAt===+cur.at&&cur.pl===m.pl&&!P[m.k+':'+m.ref]; }); }
function unloadDo(rows,mode,destOf){ var out=[], changed=0, moved={}; rows=(rows||[]).slice().sort(function(a,b){ return (a.k==='bag'?0:1)-(b.k==='bag'?0:1); }); /* πρώτα οι τσάντες: τα κουτιά τους ακολουθούν */
  var M0=locMap(); rows.forEach(function(w){ if(!unloadFresh(w,M0)){ changed++; return; } var dest=mode==='keep'?w.pl:(destOf&&destOf(w))||w.dest||'pl-home'; if(mode!=='keep'&&dest===w.pl) dest=w.dest||'pl-home'; /* agent P3 */ moved[dest]=(moved[dest]||0)+1;
    (w.members||[w]).forEach(function(m){ var cur=stGet(locId(m.k,m.ref));
      if(mode==='keep'){ out.push(locPut(m.k,m.ref,m.pl,!!cur.own)); return; }
      if(m.k==='box'){ out.push(locPut('box',m.ref,dest,!!cur.own)); return; } /* ChatGPT P1 (κανόνας c2a): το «εκτός τσάντας» φεύγει ΜΟΝΟ με ρητό «Ξανά στην τσάντα» */
      out.push(locPut(m.k,m.ref,dest)); }); });
  return {list:out,changed:changed,moved:moved}; }
/* m-tk-stock-c2d-b (Dinos 23/12 15:13 «Ναι», brief c2d v3 §Β): τεχνικές της Ετοιμασίας από (1) Σχέδιο για σήμερα / αύριο που δεν ξεκίνησε ούτε έληξε και η αναχώρησή του
   δεν πέρασε, (2) την τελευταία έξοδο με Έναρξη / Τέλος ως 14 ημέρες πριν (lure.techs αν δεν είναι άδειο, αλλιώς lure.tech). Βάρκα: μόνο έξοδοι / σχέδια βάρκας.
   Μόνο τεχνικές με σετ ή κουτί, έως 2. Μόνο ανάγνωση. */
var TA_DAYS=14;
function dstr(ms){ var d=new Date(ms); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function techOk(a,have){ var H={}; (have||packTechs()).forEach(function(k){ H[k]=1; }); return (Array.isArray(a)?a:[]).filter(function(k,i,x){ return typeof k==='string'&&k!=='bottom'&&H[k]&&x.indexOf(k)===i; }).slice(0,2); }
/* σχέδιο σε ισχύ για σήμερα ή αύριο (με ή χωρίς τεχνική) */
function plansNow(pl){ if(!B.plans||!B.plans.get) return []; var now=Date.now(), out=[];
  [dstr(now),dstr(now+864e5)].forEach(function(d,i){ var p=null; try{ p=B.plans.get(d); }catch(e){} if(!p||p.st==='started'||p.st==='cancelled'||p.st==='expired') return;
    if(p.dep&&now>+p.dep) return; if(pl==='pl-boat'&&p.prof&&p.prof!=='boat') return; out.push({p:p,date:d,day:i}); }); return out; } /* έξοδοι / σχέδια χωρίς prof = βάρκα, όπως στο plan.js */
function planNow(pl){ return plansNow(pl)[0]||null; }
function lastTrip(pl){ var t=null; tripList().forEach(function(x){ if(pl==='pl-boat'&&x.prof&&x.prof!=='boat') return; if(!t||+x.endMs>+t.endMs) t=x; }); return t?{sid:String(t.sid),end:+t.endMs,t:t}:null; }
function techAuto(pl){ pl=pl||'pl-boat'; var have=packTechs();
  try{ var ST=B.trip&&B.trip.state?B.trip.state():null; if(ST&&ST.active&&ST.lure&&!(pl==='pl-boat'&&ST.prof&&ST.prof!=='boat')){ var c=techOk(Array.isArray(ST.lure.techs)&&ST.lure.techs.length?ST.lure.techs:(ST.lure.tech?[ST.lure.tech]:[]),have); if(c.length) return {techs:c,src:'now'}; } }catch(e){} /* ψαράς P2: στη θάλασσα, η τρέχουσα έξοδος */
  var PS=plansNow(pl); for(var i=0;i<PS.length;i++){ var g=PS[i].p.gear; if(!g) continue; var a=techOk(Array.isArray(g.techs)&&g.techs.length?g.techs:(g.tech?[g.tech]:[]),have); if(a.length) return {techs:a,src:'plan',date:PS[i].date,day:PS[i].day}; } /* agent P2: σημερινό σχέδιο χωρίς τεχνική δεν κρύβει το αυριανό */
  var L=lastTrip(pl), t=L&&L.t; if(t&&t.lure&&Date.now()-(+t.endMs)<=TA_DAYS*864e5){ var lu=t.lure, b=techOk(Array.isArray(lu.techs)&&lu.techs.length?lu.techs:(lu.tech?[lu.tech]:[]),have); if(b.length) return {techs:b,src:'trip',at:+t.endMs,sid:String(t.sid)}; }
  return {techs:[],src:''}; }
B.tkPack={techAuto:techAuto,lastTrip:function(pl){ var L=lastTrip(pl); return L?{sid:L.sid,end:L.end}:null; },planNow:function(pl){ var P=planNow(pl); return P?{date:P.date,day:P.day}:null; },plansNow:function(pl){ return plansNow(pl).map(function(x){ return x.date; }); },unload:function(o){ return unloadRows(o); },unloadDo:function(rows,destOf){ return unloadDo(rows,'unload',destOf); },keepDo:function(rows){ return unloadDo(rows,'keep'); },tripEnd:function(){ return lastTripEnd(); },missing:packMissing,load:packLoad,techs:packTechs,wants:wantsOf,want:wantSet,wantOf:function(pl,k,ref){ return stGet(wantId(pl,k,ref)); },free:{add:freeAdd,del:function(id){ return !!stGet(id)&&stDel(id); }},
  /* c2d-a: πόσα έχει ένα αναλώσιμο σε ένα μέρος (για την προεπιλογή του «τουλάχιστον») */ hereOf:function(it,pl){ try{ var q=qtyByPl(it,locMap(),lastTripEnd()); return Math.max(0,q[pl]||0); }catch(e){ return 0; } }};
/* m-tk-stock-a · R1: φόρμα ανοιχτή ενώ άλλο κινητό (ή η καταγραφή ψαριού) αλλάζει το ίδιο κομμάτι. Η Αποθήκευση γράφει πάνω στην ΤΡΕΧΟΥΣΑ εγγραφή
   μόνο τα πεδία που άλλαξε η φόρμα (σε σχέση με ό,τι έδειξε όταν άνοιξε)· τα υπόλοιπα (π.χ. ποσότητα που έγινε −1 στο μεταξύ) μένουν.
   e = εγγραφή όταν άνοιξε η φόρμα, o = ό,τι θέλει να γράψει η φόρμα, cur = εγγραφή τώρα. Χωρίς αλλαγή στο μεταξύ → o όπως πριν. */
function merge3(e,o,cur){ if(!e||!o||!cur||cur.deleted||cur.id!==o.id||(+cur._u||0)===(+e._u||0)) return o;
  var r=Object.assign({},cur), ks={}; Object.keys(e).concat(Object.keys(o)).forEach(function(k){ ks[k]=1; });
  Object.keys(ks).forEach(function(k){ if(k==='_u'||k==='_su'||k==='id') return; var a=JSON.stringify(e[k]), b=JSON.stringify(o[k]); if(a===b) return; if(o[k]===undefined) delete r[k]; else r[k]=o[k]; });
  return r; }
B.tkMerge3=merge3;
B.tackleKind=function(k){ return kname(k)||k; };
/* σύντομο όνομα είδους (πλακίδια της φόρμας, ρολόι): χωρίς παρενθέσεις και δεύτερα ονόματα (29/11) */
var SHK={micro:'Micro jig',pencil:'Stickbait',crank:'Crankbait',tai:'Tai rubber',spin:'Spinner',vib:'Vibration',head:T('Ζόκα','Jig head'),trsq:T('Σουπιά συρτής','Trolling squid'),skirt:T('Καλαμαράκι συρτής','Trolling skirt'),feather:T('Φτερό συρτής','Trolling feather'),egi:T('Καλαμαριέρα','Squid jig'),octo:T('Χταποδιέρα','Octopus jig')};
B.tackleKindShort=function(k){ return SHK[k]||String(kname(k)||k||'').replace(/\s*\([^)]*\)/g,'').trim(); }; B.tackleW=function(g){ return W(g)+' '+Wu(); };
/* ---------- αντίγραφο ασφαλείας (ίδια μορφή αρχείου με την κλασική) ---------- */
function b2u(bl){ return new Promise(function(res){ var r=new FileReader(); r.onload=function(){ res(r.result); }; r.readAsDataURL(bl); }); }
/* v31z550: και οι ρυθμίσεις (σκάφος, όρια, πλάνα, στόχοι, συντήρηση, τοποθεσίες, ειδοποιήσεις, ασφάλεια) */
/* 21/11/2026: το «alkyon-safe» κρατά ΚΑΙ την επαφή ασφαλείας ΚΑΙ την τρέχουσα έξοδο (active, id, κλειδί παλμού, ώρα επιστροφής…).
   Η επαναφορά αντιγράφου έγραφε όλο το αντικείμενο από πάνω: χανόταν η έξοδος που έτρεχε, ή ξαναζωντάνευε μια παλιά έξοδος του αντιγράφου.
   Τώρα επανέρχονται ΜΟΝΟ τα στοιχεία της επαφής (όσα γράφει η οθόνη «Επαφή ασφαλείας» στο trip.js)· η κατάσταση της εξόδου μένει όπως είναι. */
var SAFE_KEEP=['name','phone','email','tgCode','selfCode'];   /* m-safety-contact-app: οι ενδείξεις «συνδεδεμένο Telegram» έρχονται μόνο από τον server, όχι από αντίγραφο */
/* m-safety-contact-app (24/12/2026): η επαφή ανήκει στον λογαριασμό. Αν το κινητό έχει ήδη την επαφή του λογαριασμού, το αντίγραφο δεν τη γράφει από πάνω.
   Αλλιώς μπαίνει ΧΩΡΙΣ σημάδι λογαριασμού (cuid) και χωρίς τις ενδείξεις Telegram: στο επόμενο διάβασμα το trip.js ρωτά «Να γίνει επαφή του λογαριασμού σου;». */
function safeMerge(bk){ if(!bk||typeof bk!=='object') return false; var cur=ls.get('alkyon-safe',null)||{}, out=Object.assign({},cur), ch=false; if(cur.cuid&&(cur.name||cur.phone||cur.email||cur.tgLinked||cur.cpend)) return false;
  SAFE_KEEP.forEach(function(f){ if(bk[f]!==undefined&&bk[f]!==null&&bk[f]!==''){ out[f]=bk[f]; ch=true; } }); if(ch){ ['cuid','crev','cAt','cpend','cleg','tgLinked','tgName','selfLinked'].forEach(function(f){ delete out[f]; }); ls.set('alkyon-safe',out); } return ch; }
B.backupSafeMerge=safeMerge;
var SETK=['alkyon-plan-scen','alkyon-lure-bags','alkyon-boat','alkyon-smart','alkyon-maint','alkyon-limits','alkyon-v4-plans','alkyon-v4-goals','alkyon-places','alkyon-notify','alkyon-safe','alkyon-units','alkyon-fprof','alkyon-lang','alkyon-v4-autostart','alkyon-v4-night','alkyon-mapwx-items','alkyon-gear','alkyon-mybaits','alkyon-customtech','alkyon-mine-no','alkyon-tk-shop','alkyon-tk-units','alkyon-tk-units-set']; /* m-tk-fix 10: + λίστα αγορών και μονάδες εξοπλισμού (ΟΧΙ στο SETS του store.js: εκεί γράφονται όλα μαζί) · nc262: δικά σου δολώματα/τεχνικές στο αντίγραφο · m-plan-b: σενάρια σχεδίου (alkyon-plan-scen) */
function settingsOf(){ var o={}; SETK.forEach(function(k){ var v=ls.get(k,undefined); if(v!==undefined&&v!==null) o[k]=v; });
  try{ if(o['alkyon-limits']&&B.vessels&&B.vessels.blobLimits){ var bl9=B.vessels.blobLimits(o['alkyon-limits']); if(bl9) o['alkyon-limits']=bl9; else delete o['alkyon-limits']; } }catch(e){} /* m-start-noboat: ποτέ τα προσωρινά όρια εξόδου στο αντίγραφο */
  if(o['alkyon-safe']){ var sk=o['alkyon-safe']; o['alkyon-safe']={}; SAFE_KEEP.forEach(function(f){ if(sk[f]!==undefined) o['alkyon-safe'][f]=sk[f]; }); }   /* m14: μόνο η επαφή (ό,τι διαβάζει και η επαναφορά)· η έξοδος, η θέση και η διαδρομή της μπορεί να είναι άλλου λογαριασμού */
  try{ o['alkyon-lure-bags']=bagsGet(); }catch(e){} try{ shLines(); o['alkyon-tk-shop']=shOld(); }catch(e){} /* m-tk-stock-c1: οι ΤΩΡΙΝΕΣ γραμμές στο παλιό κλειδί (παλιά έκδοση) */ /* m-tk-stock-a (agent P1): οι ΤΩΡΙΝΕΣ τσάντες, όχι το παγωμένο παλιό κλειδί· τις διαβάζει και μια παλιά έκδοση */
  return o; }
B.backup={
  build:function(withPhotos){
    migOnce(); /* ChatGPT P1: η μεταφορά γίνεται πριν από το στιγμιότυπο (αλλιώς stock:[] με τσάντες μόνο στα settings) */
    var bites=S().raw('bites'), photos={}, keys=[]; if(withPhotos){ bites.forEach(function(b){ S().phKeys(b).forEach(function(k){ keys.push(k); }); }); S().raw('tackle').forEach(function(t){ if(t.photo) keys.push('tk-'+t.id); }); }
    var p=Promise.resolve(); keys.forEach(function(k){ p=p.then(function(){ return S().Photos.get(k).then(function(bl){ if(bl) return b2u(bl).then(function(u){ photos[k]=u; }); }).catch(function(){}); }); });
    return p.then(function(){ var g=ls.get('alkyon-gear',null);
      return {app:'alkyon',v:3,at:new Date().toISOString(),ver:window.ALKYON_VERSION||'',spots:S().raw('spots'),trips:S().raw('trips'),bites:bites,tackle:S().raw('tackle'),gear:g&&g.items?g.items:[],vessels:S().raw('vessels').filter(function(v){ return v&&!v.deleted; }) /* m-fishctx-data Σ4β */,stock:stAll() /* m-tk-stock-a */,shopSchema:1 /* m-tk-stock-c1 */,boat:ls.get('alkyon-boat',null),settings:settingsOf(),photos:photos,nphotos:keys.length}; }); },
  exportAll:function(extra){ /* m-store-guard: extra = εγγραφή που δεν χώρεσε στο κινητό· μπαίνει στο αρχείο */
    return B.backup.build(true).then(function(data){ var keys={length:data.nphotos}; try{ if(extra&&extra.obj&&Array.isArray(data[extra.k])) data[extra.k]=data[extra.k].filter(function(x){ return x.id!==extra.obj.id; }).concat([extra.obj]); }catch(e){}
      var d=new Date(), name='alkyon-'+d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())+'.json';
      /* native-files (1.14.134): μέσω B.saveFile· στην εφαρμογή ανοίγει το μενού αποθήκευσης. Αν ο χρήστης το κλείσει, δεν γράφεται «Τελευταίο αντίγραφο». */
      return B.saveFile(name,JSON.stringify(data),'application/json',T('Αντίγραφο ασφαλείας Alkyon','Alkyon backup')).then(function(how){
        if(how!=='cancel') ls.set('alkyon-lastbackup',Date.now()); return how; }); });
  },
  /* import-registry (5/12/2026): το αντίγραφο ασφαλείας είναι κι αυτό parser στο μητρώο (περιοχή «backup») */
  importFile:function(file){ return file.text().then(function(t){ var R=window.AlkImport, p=R&&R.pick('backup',file.name||'',t); return p?p.read(t):B.backup.apply(JSON.parse(t)); }); },
  apply:function(d){
    return Promise.resolve().then(function(){ var n=0, keep={};
      /* 1.14.83 (P0.2): επαναφορά χωρίς να ξαναζωντανεύει ό,τι σβήστηκε μετά το αντίγραφο και χωρίς να πατά νεότερες αλλαγές (κρατά το _u του αντιγράφου) */
      ['spots','trips','bites','tackle'].forEach(function(k){ (Array.isArray(d[k])?d[k]:[]).forEach(function(it){ if(it&&typeof it==='object'){ var r=S().restoreRec(k,it); if(r==='restored'||r==='new'){ n++; if(it.id!=null) keep[it.id]=1; } } }); });
      if(Array.isArray(d.gear)&&d.gear.length){ var g=ls.get('alkyon-gear',{})||{}, ex={}; g.items=Array.isArray(g.items)?g.items:[]; g.items.forEach(function(x){ ex[x.id]=1; }); d.gear.forEach(function(x){ if(x&&x.id&&!ex[x.id]){ g.items.push(x); n++; } }); ls.set('alkyon-gear',g); }
      if(d.boat&&typeof d.boat==='object'){ ls.set('alkyon-boat',d.boat); n++; }
      /* v31z550: ρυθμίσεις (αν υπάρχουν στο αντίγραφο) */
      if(d.settings&&typeof d.settings==='object') Object.keys(d.settings).forEach(function(k0){ var k=k0.replace(/^psaro-/,'alkyon-'); d.settings[k]=d.settings[k0]; if(SETK.indexOf(k)>=0&&k!=='alkyon-gear'&&k!=='alkyon-boat'){ if(k==='alkyon-safe'){ if(safeMerge(d.settings[k])) n++; return; } if(k==='alkyon-limits'&&B.vessels&&B.vessels.heldLimits){ try{ if(B.vessels.heldLimits(d.settings[k])){ n++; return; } }catch(e){ try{ B.toast(T('Τα όρια του αντιγράφου δεν χώρεσαν στο κινητό.','The backup’s limits did not fit on the phone.'),6000); }catch(x){} return; } } ls.set(k,d.settings[k]); n++; } });
      var ph=d.photos&&typeof d.photos==='object'?d.photos:{}, p=Promise.resolve();
      var pup=ls.get('alkyon-pup',{})||{};
      Object.keys(ph).forEach(function(id){ var base=id.replace(/^tk-/,'').replace(/~\d+$/,''); if(!keep[base]) return; delete pup[id];
        p=p.then(function(){ return fetch(ph[id]).then(function(r){ return r.blob(); }).then(function(bl){ return S().Photos.put(id,bl); }).catch(function(){}); }); });
      ls.set('alkyon-pup',pup);
      /* m-fishctx-data Σ4β: νέο αντίγραφο → τα σκάφη επιστρέφουν· παλιό (χωρίς σκάφη) → μετάβαση / τα όρια του ★ μόνο αυστηρότερα. Εργαλεία: blob → εγγραφές. */
      /* m-tk-stock-a: τσάντες / κουτιά. Νέο αντίγραφο → εγγραφές stock (ίδιοι κανόνες: ό,τι σβήστηκε μετά δεν ξαναζωντανεύει).
         Παλιό αντίγραφο (χωρίς stock) → οι τσάντες του alkyon-lure-bags μεταφέρονται με τα ίδια id (καμία διπλή). */
      try{ if(Array.isArray(d.stock)){ ls.set(MIGK,ls.get(MIGK,null)||{v:1,at:Date.now(),bk:1}); } if(Array.isArray(d.stock)) d.stock.forEach(function(it){ if(it&&typeof it==='object'){ var r=S().restoreRec(STK,it); if(r==='restored'||r==='new') n++; } });
        else if(d.settings&&Array.isArray(d.settings['alkyon-lure-bags'])) bagMig(d.settings['alkyon-lure-bags']); }catch(e){} /* τα psaro-… έγιναν ήδη alkyon-… πιο πάνω */
      try{ shMig(true); }catch(e){} /* m-tk-stock-c1: γραμμές του αντιγράφου (stock ή παλιό κλειδί)· ίδια id, ό,τι σβήστηκε μετά δεν ξαναζωντανεύει */
      try{ if(B.vessels) n+=B.vessels.restore(d.vessels); }catch(e){}
      try{ if(B.gearSync) B.gearSync(); }catch(e){}
      return p.then(function(){ return n; }); });
  }
};
/* import-registry: αντίγραφο ασφαλείας του Alkyon (JSON) → B.backup.apply, όπως πριν */
if(window.AlkImport) AlkImport.add({id:'alkyon-backup',area:'backup',label:'Alkyon JSON',needsText:true,match:function(){ return true; },read:function(t){ return B.backup.apply(JSON.parse(t)); },provides:['position','time','depth','temp','catches','route','meta']});
})();
