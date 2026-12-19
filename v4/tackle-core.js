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
   Κρατιούνται στο κινητό (alkyon-lure-bags) και μπαίνουν στο αντίγραφο ασφαλείας. Δεν αλλάζει τίποτα στα τεχνητά. [{id,n,boxes:[κλειδιά κουτιών]}] */
function bagsGet(){ var a=ls.get('alkyon-lure-bags',[]); return Array.isArray(a)?a.filter(function(b){ return b&&b.id&&Array.isArray(b.boxes); }):[]; }
function bagsSet(a){ return ls.set('alkyon-lure-bags',(a||[]).slice(0,20)); }
/* m-tk-fix 11 (T4 προσωρινά, ως το Κύμα 2): η τσάντα κρατά και τα ΟΝΟΜΑΤΑ των δικών σου κουτιών (nm: {κλειδί: όνομα}, νέο προαιρετικό πεδίο),
   ώστε ένα κουτί που άδειασε να μη χάνει το όνομά του. Οι παλιές εκδόσεις αγνοούν το nm. */
function bagBoxName(k){ var a=bagsGet(); for(var i=0;i<a.length;i++){ var m=a[i].nm; if(m&&typeof m==='object'&&typeof m[k]==='string'&&m[k].trim()) return m[k].trim(); } return ''; }
function bagNm(boxes,nm){ var o={}, n=0; (boxes||[]).forEach(function(k){ if(String(k).indexOf('c:')===0&&nm&&typeof nm[k]==='string'&&nm[k].trim()){ o[k]=nm[k].trim().slice(0,40); n++; } }); return n?o:null; }
B.lureBags={list:bagsGet,save:function(b){ var a=bagsGet().filter(function(x){ return x.id!==b.id; }), bx=(b.boxes||[]).filter(Boolean).slice(0,12), g={id:b.id||('g'+Date.now().toString(36)),n:String(b.n||'').trim().slice(0,40),boxes:bx}, nm=bagNm(bx,b.nm); if(nm) g.nm=nm; a.push(g); return bagsSet(a); },
  boxName:bagBoxName,
  /* η «Διαγραφή κουτιού» το βγάζει από κάθε τσάντα· επιστρέφει την Αναίρεση (το ξαναβάζει μόνο σε τσάντες που υπάρχουν ακόμα και δεν το έχουν) */
  dropBox:function(k){ var a=bagsGet(), hit=[]; a.forEach(function(g){ var i=g.boxes.indexOf(k); if(i<0) return; hit.push({id:g.id,i:i,n:g.nm&&g.nm[k]}); g.boxes=g.boxes.filter(function(x){ return x!==k; }); if(g.nm){ delete g.nm[k]; if(!Object.keys(g.nm).length) delete g.nm; } });
    if(!hit.length) return null; bagsSet(a);
    return function(){ var b2=bagsGet(); hit.forEach(function(hh){ var g=b2.filter(function(x){ return x.id===hh.id; })[0]; if(!g||g.boxes.indexOf(k)>=0) return; g.boxes.splice(Math.min(hh.i,g.boxes.length),0,k); if(hh.n){ g.nm=g.nm||{}; g.nm[k]=hh.n; } }); bagsSet(b2); }; },
  del:function(id){ return bagsSet(bagsGet().filter(function(x){ return x.id!==id; })); },
  has:function(bag,lure){ return !!(bag&&lure&&bag.boxes.indexOf(bxKey(lure))>=0); }};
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
var SAFE_KEEP=['name','phone','email','tgCode','tgLinked','tgName','selfCode','selfLinked'];
function safeMerge(bk){ if(!bk||typeof bk!=='object') return false; var cur=ls.get('alkyon-safe',null)||{}, out=Object.assign({},cur), ch=false;
  SAFE_KEEP.forEach(function(f){ if(bk[f]!==undefined&&bk[f]!==null&&bk[f]!==''){ out[f]=bk[f]; ch=true; } }); if(ch) ls.set('alkyon-safe',out); return ch; }
B.backupSafeMerge=safeMerge;
var SETK=['alkyon-plan-scen','alkyon-lure-bags','alkyon-boat','alkyon-smart','alkyon-maint','alkyon-limits','alkyon-v4-plans','alkyon-v4-goals','alkyon-places','alkyon-notify','alkyon-safe','alkyon-units','alkyon-fprof','alkyon-lang','alkyon-v4-autostart','alkyon-v4-night','alkyon-mapwx-items','alkyon-gear','alkyon-mybaits','alkyon-customtech','alkyon-mine-no','alkyon-tk-shop','alkyon-tk-units','alkyon-tk-units-set']; /* m-tk-fix 10: + λίστα αγορών και μονάδες εξοπλισμού (ΟΧΙ στο SETS του store.js: εκεί γράφονται όλα μαζί) · nc262: δικά σου δολώματα/τεχνικές στο αντίγραφο · m-plan-b: σενάρια σχεδίου (alkyon-plan-scen) */
function settingsOf(){ var o={}; SETK.forEach(function(k){ var v=ls.get(k,undefined); if(v!==undefined&&v!==null) o[k]=v; }); return o; }
B.backup={
  build:function(withPhotos){
    var bites=S().raw('bites'), photos={}, keys=[]; if(withPhotos){ bites.forEach(function(b){ S().phKeys(b).forEach(function(k){ keys.push(k); }); }); S().raw('tackle').forEach(function(t){ if(t.photo) keys.push('tk-'+t.id); }); }
    var p=Promise.resolve(); keys.forEach(function(k){ p=p.then(function(){ return S().Photos.get(k).then(function(bl){ if(bl) return b2u(bl).then(function(u){ photos[k]=u; }); }).catch(function(){}); }); });
    return p.then(function(){ var g=ls.get('alkyon-gear',null);
      return {app:'alkyon',v:3,at:new Date().toISOString(),ver:window.ALKYON_VERSION||'',spots:S().raw('spots'),trips:S().raw('trips'),bites:bites,tackle:S().raw('tackle'),gear:g&&g.items?g.items:[],vessels:S().raw('vessels').filter(function(v){ return v&&!v.deleted; }) /* m-fishctx-data Σ4β */,boat:ls.get('alkyon-boat',null),settings:settingsOf(),photos:photos,nphotos:keys.length}; }); },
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
      if(d.settings&&typeof d.settings==='object') Object.keys(d.settings).forEach(function(k0){ var k=k0.replace(/^psaro-/,'alkyon-'); d.settings[k]=d.settings[k0]; if(SETK.indexOf(k)>=0&&k!=='alkyon-gear'&&k!=='alkyon-boat'){ if(k==='alkyon-safe'){ if(safeMerge(d.settings[k])) n++; return; } ls.set(k,d.settings[k]); n++; } });
      var ph=d.photos&&typeof d.photos==='object'?d.photos:{}, p=Promise.resolve();
      var pup=ls.get('alkyon-pup',{})||{};
      Object.keys(ph).forEach(function(id){ var base=id.replace(/^tk-/,'').replace(/~\d+$/,''); if(!keep[base]) return; delete pup[id];
        p=p.then(function(){ return fetch(ph[id]).then(function(r){ return r.blob(); }).then(function(bl){ return S().Photos.put(id,bl); }).catch(function(){}); }); });
      ls.set('alkyon-pup',pup);
      /* m-fishctx-data Σ4β: νέο αντίγραφο → τα σκάφη επιστρέφουν· παλιό (χωρίς σκάφη) → μετάβαση / τα όρια του ★ μόνο αυστηρότερα. Εργαλεία: blob → εγγραφές. */
      try{ if(B.vessels) n+=B.vessels.restore(d.vessels); }catch(e){}
      try{ if(B.gearSync) B.gearSync(); }catch(e){}
      return p.then(function(){ return n; }); });
  }
};
/* import-registry: αντίγραφο ασφαλείας του Alkyon (JSON) → B.backup.apply, όπως πριν */
if(window.AlkImport) AlkImport.add({id:'alkyon-backup',area:'backup',label:'Alkyon JSON',needsText:true,match:function(){ return true; },read:function(t){ return B.backup.apply(JSON.parse(t)); },provides:['position','time','depth','temp','catches','route','meta']});
})();
