/* Alkyon 4 · φόρμα ψαριού (νέο ή επεξεργασία). Γράφει στην ίδια μορφή με την κλασική και συγχρονίζεται. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
function st(){ return B.store; }
function pad(n){ return B.pad(n); }
function nowLocal(){ var d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes()); }
function km(a,b,c,d){ var dy=(a-c)*111.2, dx=(b-d)*111.2*Math.cos(a*Math.PI/180); return Math.sqrt(dx*dx+dy*dy); }
function nearSpot(lat,lon){ var best=null; st().raw('spots').forEach(function(s){ if(typeof s.lat!=='number') return; var k=km(lat,lon,s.lat,s.lon); if(k<=0.3&&(!best||k<best.k)) best={s:s,k:k}; }); return best&&best.s; }
/* nc263: εκτός της φόρμας, για να το χρησιμοποιεί και το speciesFill */
function latinOfG(name,pf){ var n=String(name||'').trim().toLowerCase(); if(!n) return ''; try{ var sl=window.spLatin&&window.spLatin(n,pf); if(sl) return sl.charAt(0).toUpperCase()+sl.slice(1); }catch(x){} var kb=(window.SPKB||[]).filter(function(k){ return k.n.toLowerCase()===n||(k.en||'').toLowerCase()===n; })[0]; if(kb) return kb.l;
    var r=(window.SPECIES_DB||[]).filter(function(x){ return (x[0]&&String(x[0]).toLowerCase().split(/\s*\/\s*/).indexOf(n)>=0)||(x[1]&&x[1].toLowerCase()===n); })[0]; return r?r[2]:''; }
function uniq(a){ var m={}, o=[]; a.forEach(function(x){ x=String(x||'').trim(); if(!x) return; var k=x.toLowerCase(); if(m[k]) { m[k].n++; return; } m[k]={v:x,n:1}; o.push(m[k]); }); return o.sort(function(a,b){ return b.n-a.n; }).map(function(x){ return x.v; }); }
/* τεχνικές: ίδια λίστα με την κλασική (techs.js) ανά τύπο ψαρέματος, και οι δικές σου (alkyon-customtech). Αποθηκεύεται η ελληνική τιμή, όπως στην κλασική. */
var TECH={boat:[['Καθετή με καλαμαριέρες','Vertical with squid jigs'],['Συρτή καλαμαριών','Squid trolling'],['Tip run','Tip run'],['Θραψαλιέρες βαθιά','Deep flying-squid jigs'],['Βυθού','Bottom fishing'],['Καθετή ρηχή','Shallow vertical'],['Καθετή βαθιά','Deep vertical'],['Τρόλινγκ','Trolling'],['Συρτή αφρού','Surface trolling'],['Συρτή βυθού','Deep / bottom trolling'],['Jigging','Jigging'],['Slow jigging','Slow jigging'],['Tai Rubber','Tai Rubber'],['Tenya','Tenya'],['Ika Metal','Ika Metal'],['Καλαμαριέρα','Eging (squid jig)'],['Spinning','Spinning'],['Ζωντανό δόλωμα','Live bait'],['Drifting','Drifting'],['Με πλωτήρα','Float fishing'],['Light / ultralight','Light / ultralight'],['Ζόκα','Baited jig head'],['Κοντοφύλακας','Short-leader sinker rig'],['Μολύβι φύλακας','Live-bait sinker rig (long leader)'],['Βελόνα θράψαλου','Squid needle'],['Κλέφτες','Thieves (2–3 hooks)'],['Σαλαγκιά','Octopus drag lure'],['Σαγλαντζιά','Octopus drag lure'],['Πρακαρόλα','Octopus drag-line'],['Συρτή με φύλακα','Slow live-bait trolling with sinker'],['Συρτή με downrigger','Downrigger trolling'],['Inchiku','Inchiku'],['Micro jigging','Micro jigging']] /* nc264: από την έρευνα */, /* newcatch-a2a: αρματωσιές/μέθοδοι του mockup με αγγλική απόδοση */
  shore:[['Surf casting','Surf casting'],['Spinning από στεριά','Shore spinning'],['Βυθού από στεριά','Shore bottom fishing'],['Με πλωτήρα από στεριά','Shore float fishing'],['Καλαμαριέρα','Eging (squid jig)'],['Light / ultralight','Light / ultralight'],['Jigging','Jigging'],['Βυθού','Bottom fishing'],['Ζωντανό δόλωμα','Live bait'],['Απίκο','Pole, no reel'],['Πεταχτάρι (πετονιά χειρός)','Hand line'],['Εγγλέζικο (waggler)','Waggler / match float'],['Μπολονέζ','Bolognese float'],['Feeder','Feeder'],['Drop shot','Drop shot'],['Texas / Carolina','Texas / Carolina rig'],['Χταποδόσχοινο','Octopus line']],
  lake:[['Με πλωτήρα','Float fishing'],['Βυθού με δόλωμα','Bottom with bait'],['Feeder / κυπρίνος','Feeder / carp'],['Spinning','Spinning'],['Soft plastic (black bass)','Soft plastic (black bass)'],['Μικρό spinner (πέρκα)','Spinner (perch, trout)'],['Fly fishing','Fly fishing'],['Method feeder','Method feeder'],['Hair rig','Hair rig'],['Waggler','Waggler'],['Drop shot','Drop shot'],['Texas / Carolina / Ned','Texas / Carolina / Ned rig'],['Επιφάνειας (topwater)','Topwater'],['Ψωμί στην επιφάνεια (κυπρίνος)','Surface bread (carp)'],['Ζωντανό δόλωμα','Live bait']],
  spear:[['Αναμονή','Ambush (aspetto)'],['Περιπλάνηση','Stalking (agguato)'],['Τρύπες και φωλιές','Hole hunting (tana)'],['Βαθιά κατάδυση','Blue water (pelagics)'],['Στην επιφάνεια','Surface hunting'],['Βουτιά από πάνω (πτώση)','Drop / descent attack'],['Στον κυματισμό','Surf-zone hunting'],['Χταπόδι με το χέρι','Octopus by hand']]};
function techList(prof,used){ var d=h('datalist',{id:'bfTech'}), seen={}; function add(v,l){ if(!v||seen[v]) return; seen[v]=1; d.append(h('option',{value:v,label:l&&l!==v?l:null})); }
  (TECH[prof]||TECH.boat).forEach(function(x){ if(TCAN0[x[0]]||THIDE[x[0]]||THIDE[x[0]+'@'+prof]) return; add(EN?x[1]:x[0],null); }); /* nc258: όχι πια «… από στεριά» στις προτάσεις */ (ls.get('alkyon-customtech',[])||[]).forEach(function(x){ add(x); }); used.slice(0,30).forEach(function(x){ add(x); }); return d; }
/* 1.9.58: στα αγγλικά το πεδίο δείχνει την αγγλική ονομασία (π.χ. «Bottom fishing» αντί «Βυθού»)· αποθηκεύεται πάντα η ελληνική, όπως πριν, για να μη χωρίζονται τα στατιστικά */
function techShow(v){ v=String(v||''); if(!EN||!v) return v; for(var k in TECH){ for(var i=0;i<TECH[k].length;i++){ if(TECH[k][i][0]===v) return TECH[k][i][1]; } } return TECHX[v]||v; }
/* nc258: το TECHN του common.js είναι μέσα σε δικό του closure — οι τεχνικές καλαμαριών/σουπιάς (1.14.254) και τα νέα στυλ (1.14.257) έμεναν ελληνικά στα αγγλικά */
var TECHX={'Παραγάδι':'Longline','Δίχτυ':'Net','Ζεμπίλι / παγίδα':'Trap / pot','Κλουβί':'Pot','Light jigging (LJ)':'Light jigging (LJ)','Καθετή με ζωντανό':'Live-bait drop','Τσαπαρί':'Sabiki','Συρτή με ζωντανό':'Live-bait trolling','Popping / stickbait':'Popping / stickbait','Καλαμαριέρα με φελλό':'Squid jig under a float','Χταποδιέρα από ακτή':'Octopus jig from shore','Ρηχά':'Shallow','Πεταχτάρι με ψωμί':'Bread on a bombarda','Φελλός με ψωμί / ζύμη':'Bread / dough under a float','Feeder / κυπρίνος':'Feeder / carp','Μικρό spinner (πέρκα)':'Small spinner (perch)','Ζωντανό ψαράκι με φελλό':'Live baitfish under a float','Καλαμαριέρα αργά στον βυθό':'Squid jig slow on the bottom','Καθετή σε ποσειδωνία':'Vertical over seagrass','Αργή συρτή σουπιάς':'Slow cuttlefish trolling','Ζωντανή γαρίδα ή ψαράκι':'Live shrimp or baitfish'};
/* m-methods: όνομα μεθόδου ανά τύπο, κοινό για τη φόρμα και την Έναρξη */
var SPL={'Αναμονή':['Καρτέρι','Ambush (aspetto)'],'Περιπλάνηση':['Αγκουάτο / ψάξιμο','Stalking (agguato)'],'Τρύπες και φωλιές':['Τρύπες / φωλιές','Hole hunting (tana)'],'Ρηχά':['Ρηχά','Shallow'],'Βαθιά κατάδυση':['Στο μπλε (πελαγικά)','Blue water (pelagics)']}; /* nc263: «στο μπλε» ≠ «βαθιά» (κυνήγι πελαγικών)· ίδιες λέξεις στη φόρμα και στο Ημερολόγιο */
function methName(v,pr){ if(pr==='spear'&&SPL[v]) return T(SPL[v][0],SPL[v][1]); if(v==='Drifting') return T('Ντρίφτινγκ (παράσυρση)','Drifting'); if(v==='Καλαμαριέρα') return pr==='shore'?T('Καλαμαριέρα από ακτή (eging)','Shore eging (squid jig)'):T('Καλαμαριέρα (eging)','Eging (squid jig)'); if(v==='Πεταχτάρι με ψωμί') return T('Μπομπάρδα με ψωμί','Bread on a bombarda'); if(v==='Μικρό spinner (πέρκα)') return T('Spinner / κουταλάκι (πέρκα, πέστροφα)','Spinner (perch, trout)'); if(v==='Τσαπαρί'&&pr==='shore') return T('Τσαπαρί από ακτή','Sabiki from shore'); /* nc263: ονόματα από την έρευνα (μπομπάρδα ≠ πεταχτάρι) */ if(pr==='shore'&&v==='Jigging') return T('Jigging από ακτή','Shore jigging'); if(pr==='shore'&&v==='Light / ultralight') return T('LRF / ελαφρύ','LRF / light'); if(v==='Soft plastic (black bass)') return T('Σιλικόνη (black bass)','Soft plastic (black bass)'); return techShow(v); }
B.methName=methName;
function techStore(v){ v=String(v||'').trim(); if(TCAN0[v]) return TCAN0[v]; for(var k in TECH){ for(var i=0;i<TECH[k].length;i++){ if(TECH[k][i][1]===v||TECH[k][i][0]===v) return TCAN0[TECH[k][i][0]]||TECH[k][i][0]; } } for(var g in TECHX){ if(TECHX[g]===v) return g; } return TALIAS[v]||v; }
var TCAN0={'Spinning από στεριά':'Spinning','Βυθού από στεριά':'Βυθού','Με πλωτήρα από στεριά':'Με πλωτήρα','Σαγλαντζιά':'Σαλαγκιά'}; /* nc263 (Dinos 13/12 09:43): «Σαλαγκιά», το επίσημο όνομα */
var THIDE={'Τρόλινγκ':1,'Ζωντανό δόλωμα@lake':1}; /* nc263: «Τρόλινγκ» = «Συρτή»· όχι ζωντανό δόλωμα στη λίμνη (μένουν μόνο για τα παλιά ψάρια) */
var TALIAS={'Squid jigging':'Καλαμαριέρα','Shore jigging':'Jigging','LRF / light':'Light / ultralight','LRF':'Light / ultralight','Shore spinning':'Spinning','Shore bottom fishing':'Βυθού','Shore float fishing':'Με πλωτήρα'};
function rememberTech(v){ v=String(v||'').trim(); if(!v) return; var known=!!(TECHX[v]||TALIAS[v]||TCAN0[v]); /* nc262: τα στυλ των καρτών δεν γίνονται «δικές σου» τεχνικές */ Object.keys(TECH).forEach(function(k){ TECH[k].forEach(function(x){ if(x[0]===v||x[1]===v) known=true; }); }); if(known) return;
  var a=ls.get('alkyon-customtech',[])||[]; if(a.map(function(x){ return x.toLowerCase(); }).indexOf(v.toLowerCase())<0){ a.push(v.slice(0,40)); ls.set('alkyon-customtech',a); } }
/* nc262 (5ος έλεγχος): στα αγγλικά οι τεχνικές και τα δολώματα της φόρμας (και με μορφή/κατάσταση) φαίνονται αγγλικά στο Ημερολόγιο, στην κοινοποίηση, στο CSV και στη σύνοψη */
var BAITEN={'Καλαμάρι':'Squid','Σουπιά':'Cuttlefish','Σαρδέλα':'Sardine','Γόπα':'Bogue','Χταπόδι':'Octopus','Χταποδάκι':'Small octopus','Γαρίδα':'Prawn','Κορεάτικο':'Korean worm','Μύδι':'Mussel','Γαύρος':'Anchovy','Φιλέτο σκουμπρί':'Mackerel strip','Ζαργάνα':'Garfish','Σαφρίδι':'Horse mackerel','Κεφαλόπουλο':'Small mullet','Σκουμπρί':'Mackerel','Σκουμπράκι':'Small mackerel','Κολιός':'Chub mackerel','Καβουράκι':'Small crab','Πεταλίδα':'Limpet','Σκουλήκι τρίχα':'Bloodworm / ragworm','Ερημίτης':'Hermit crab','Ψωμί / ζύμη':'Bread / dough','Σουπιοκαλάμαρο':'Bigfin reef squid','Θράψαλο':'Flying squid','Μαρίδα':'Picarel','Μελανούρι':'Saddled seabream','Σκουλήκι':'Worm','Καλαμπόκι':'Corn','Ψωμί':'Bread','Σκουληκάκια':'Maggots','Κουταλάκι':'Spinner','Σιλικόνη':'Soft plastic','Φαραώ':'Ragworm','Αμερικάνικο':'American worm','Φιλέτο σαρδέλας':'Sardine fillet','Ψωμί πλωτό (κόρα)':'Floating bread crust','Ζύμη με τυρί':'Cheese paste','Κοτοπόδαρο':'Chicken leg','Πάστα πέστροφας (PowerBait)':'Trout paste (PowerBait)','Κάνναβη / tiger nuts':'Hemp / tiger nuts','Ακρίδα / έντομα':'Grasshopper / insects','Τυρί / λουκάνικο':'Cheese / luncheon meat','Νεκρό ψαράκι':'Dead baitfish'},
    BPART={'ολόκληρο':'whole','κομμάτι':'piece','λωρίδα':'strip','νωπό':'fresh','κατεψυγμένο':'frozen','ζωντανό':'live'};
function baitEN(v,d0){ var m=String(v||'').trim().match(/^(.*?)\s*\(([^)]*)\)\s*$/), b=m?m[1]:String(v||'').trim(), p=m?m[2].split(/\s*,\s*/):[]; if(!BAITEN[b]&&!(p.length&&p.every(function(x){ return BPART[x]; }))) return null; return (BAITEN[b]||(d0?d0(b):b))+(p.length?' ('+p.map(function(x){ return BPART[x]||x; }).join(', ')+')':''); }
function baitBase(v){ return String(v||'').trim().replace(/\s*\((ολόκληρο|κομμάτι|λωρίδα|νωπό|κατεψυγμένο|whole|piece|strip|fresh|frozen)(\s*,\s*(ολόκληρο|κομμάτι|λωρίδα|νωπό|κατεψυγμένο|whole|piece|strip|fresh|frozen))*\)\s*$/i,''); }
var SPLG={'Soft plastic (black bass)':'Σιλικόνη (black bass)','Shore jigging':'Jigging από ακτή','LRF / light':'LRF / ελαφρύ','Αναμονή':'Καρτέρι','Περιπλάνηση':'Αγκουάτο / ψάξιμο','Τρύπες και φωλιές':'Τρύπες / φωλιές','Βαθιά κατάδυση':'Στο μπλε (πελαγικά)','Πεταχτάρι με ψωμί':'Μπομπάρδα με ψωμί','Σαγλαντζιά':'Σαλαγκιά','Μολύβι φύλακας':'Φύλακας'}; /* nc264 (Dinos 13/12 10:51): φύλακας = βαρύ μολύβι, μακρύ παράμαλλο, ζωντανό */ /* nc262: ίδια ονόματα ψαροντουφέκου στη φόρμα και στο Ημερολόγιο */
if(!EN){ (function(){ var d0=window.dataName; window.dataName=function(n,pf){ var k=String(n==null?'':n).trim(); if(SPLG[k]) return SPLG[k]; return d0?d0(n,pf):n; }; })(); }
/* nc263 (6ος έλεγχος): το δόλωμα δείχνεται με όνομα δολώματος (Sardine), όχι είδους (European pilchard) — και με ή χωρίς μορφή */
window.baitName=function(v){ var k=String(v==null?'':v).trim(); if(!k) return v; if(!EN) return window.dataName?window.dataName(k):k; try{ var be=baitEN(k,window.dataName); if(be) return be; }catch(e){} return window.dataName?window.dataName(k):k; };
var OLDEN={'Weak-link sinker rig':'Sinker rig (heavy sinker, long leader)','Short weak-link sinker rig':'Short-leader sinker rig (light sinker)','Lead keeper':'Sinker rig (heavy sinker, long leader)','Short keeper':'Short-leader sinker rig (light sinker)','Thieves':'Stinger rig (hooks behind the bait)','Squid needle':'Flying-squid bait needle','Jig head':'Baited jig head','Cast with bait':'Baited casting rig','Stinger hooks':'Stinger rig (hooks behind the bait)','Weak-link sinker':'Weak-link sinker rig'}; /* nc262: παλιά αγγλικά ονόματα αρματωσιών */
if(EN){ (function(){ var d0=window.dataName; window.dataName=function(n,pf){ var k=String(n==null?'':n).trim(); if(!k) return n; try{ if(window.spLatin&&window.spLatin(k)) return d0?d0(n,pf):n; /* nc262: ονόματα ειδών μένουν στο λεξικό ειδών */ var c=window.techCanon?window.techCanon(k):k, t=techShow(c); if(t&&t!==c) return t; var be=baitEN(k,d0); if(be) return be; if(OLDEN[k]) return OLDEN[k]; }catch(e){} return d0?d0(n,pf):n; }; })(); }
var RIGN={multi:['Πολυάγκιστρο','Multi-hook rig'],single:['Μονό αγκίστρι','Single hook'],zoka:['Ζόκα','Baited jig head'],tenya:['Tenya','Tenya'],needle:['Βελόνα θράψαλου','Flying-squid bait needle'],float:['Φελλός','Float'],bcast:['Ρίψη με δόλωμα','Baited casting rig'],thieves:['Κλέφτες','Stinger rig (hooks behind the bait)'],keeper:['Φύλακας','Sinker rig (heavy sinker, long leader)'],short:['Κοντοφύλακας','Short-leader sinker rig (light sinker)'],surf:['Αρματωσιά surf','Surf rig'],apiko:['Απίκο','Pole, no reel'],bomb:['Μπομπάρδα','Bombarda (casting float)'],feeder:['Feeder / hair rig','Feeder / hair rig'],sinker:['Με μολύβι','Running sinker'],free:['Ελεύθερο','Free-line (no weight)']};
B.rigName=function(id){ var r=RIGN[id]; return r?T(r[0],r[1]):(id||''); }; /* nc262: όνομα αρματωσιάς για Ημερολόγιο, μήνυμα, «Τα δικά σου», CSV */
window.baitBase=baitBase; B.adjLost=function(ids,d){ return adjLost(ids,d,null); }; /* για τα στατιστικά: «Σαρδέλα (κομμάτι)» μετρά μαζί με «Σαρδέλα» */
function datalist(id,items){ var d=h('datalist',{id:id}); items.slice(0,80).forEach(function(v){ d.append(h('option',{value:v})); }); return d; }
function field(label,input,hint){ return h('label',{class:'fld'},h('span',{text:label}),input,hint?h('small',{text:hint}):null); }

/* συνθήκες της ώρας (για ψάρι που καταγράφεται τώρα ή πριν λίγο). cond-v2 (1.14.282, Στάδιο Α): ΣΤΟ ΣΗΜΕΙΟ του ψαριού (condat.js).
   Πριν: από την πρόγνωση του τόπου της Πρόγνωσης (alkyon-fc7) έως 30 km μακριά, ή χωρίς έλεγχο απόστασης αν ο τόπος δεν βρισκόταν. */
function condFor(lat,lon,date,time,ms){
  if(!B.condNow) return {}; if(!(ms>0)){ var p=String(date||'').split('-').map(Number), q=String(time||'').split(':').map(Number); ms=new Date(p[0],p[1]-1,p[2],q[0],q[1]).getTime(); }
  return B.condNow(lat,lon,ms);
}

/* εξοπλισμός: ίδιοι τύποι και ίδιο φιλτράρισμα με την κλασική (ψαροντούφεκο / καλάμι, θάλασσα / λίμνη) */
var SPEARTY=['gun','shaft','band','float','fins','mask','suit','weights','knife','watch','set','other'], ANGTY=['rod','reel','line','leader','lure','hook','acc','set','other'];
var TYN={rod:T('Καλάμι','Rod'),reel:T('Μηχανή (μουλινέ)','Reel'),line:T('Νήμα','Line'),leader:'Leader',lure:T('Τεχνητό','Lure'),hook:T('Αγκίστρι','Hook'),acc:T('Αξεσουάρ','Accessory'),gun:T('Ψαροντούφεκο','Speargun'),shaft:T('Ακόντιο','Shaft'),band:T('Λάστιχο','Band'),float:T('Σημαδούρα','Float'),fins:T('Πέδιλα','Fins'),mask:T('Μάσκα','Mask'),suit:T('Στολή','Wetsuit'),weights:T('Βάρη','Weights'),knife:T('Μαχαίρι','Knife'),watch:T('Ρολόι','Watch'),set:T('Σετ','Set'),other:T('Άλλο','Other')};
function famOf(p){ return p==='spear'?'spear':p==='lake'?'lake':'sea'; }
B.latinOfG=latinOfG; /* quicklog: ίδια αναζήτηση λατινικού και για το φύλλο «Ποιο ψάρι;» */
/* 1.12.14: συνηθισμένα δολώματα (σειρά: πιο συχνά πρώτα) */
function commonBaits(fm){ return fm==='lake'?(EN?['Worm','Corn','Bread','Maggots','Boilie','Spinner','Soft plastic','Trout paste (PowerBait)','Bloodworm','Hemp / tiger nuts','Grasshopper / insects','Cheese / luncheon meat','Pop-up / wafter']:['Σκουλήκι','Καλαμπόκι','Ψωμί','Σκουληκάκια','Boilie','Κουταλάκι','Σιλικόνη','Πάστα πέστροφας (PowerBait)','Bloodworm','Κάνναβη / tiger nuts','Ακρίδα / έντομα','Τυρί / λουκάνικο','Pop-up / wafter'])
  :(EN?['Sardine','Squid','Shrimp','Worm','Live bait fish','Crab','Jig','Squid jig','Soft plastic','Popper','Bread','Ragworm','American worm','Sardine fillet','Floating bread crust','Cheese paste','Chicken leg']:['Σαρδέλα','Καλαμάρι','Γαρίδα','Σκουλήκι','Ζωντανό ψαράκι','Καβουράκι','Jig','Καλαμαριέρα','Σιλικόνη','Popper','Ψωμί','Φαραώ','Αμερικάνικο','Φιλέτο σαρδέλας','Ψωμί πλωτό (κόρα)','Ζύμη με τυρί','Κοτοπόδαρο']); } /* nc264: δολώματα από την έρευνα (προτάσεις, όχι νέα πλακίδια) */
/* nc249 1.14.249 (Dinos 11/12 22:04 «Οκ»): σετ ψαροντούφεκου (με όπλο/βέργα/λάστιχο κ.λπ.) μόνο στο ψαροντούφεκο· σετ καλαμιού ποτέ στο ψαροντούφεκο. Ίδια δεδομένα. */
var SPEARONLY=['gun','shaft','band','float','fins','mask','suit','weights','knife','watch'];
function spearSet(x,all){ var ty={}; all.forEach(function(y){ ty[y.id]=y.type; }); return (x.members||[]).some(function(id){ return SPEARONLY.indexOf(ty[id])>=0; }); }
var SEAK=['egi','octo','trsq','skirt','feather','sabiki','tai','inch','slow'];
function tackleFor(prof){ var sp=prof==='spear', ty=sp?SPEARTY:ANGTY, all=st().raw('tackle');
  return all.filter(function(x){ if(x.deleted||ty.indexOf(x.type||'other')<0) return false; if(x.type==='set'&&spearSet(x,all)!==sp) return false; if(prof==='lake'&&x.water==='sea') return false; if(prof==='lake'&&!x.water&&(x.type==='lure'&&SEAK.indexOf(x.kind)>=0||x.type==='set'&&(x.members||[]).some(function(id){ var m=all.filter(function(y){ return y.id===id; })[0]; return m&&(m.water==='sea'||(m.type==='lure'&&SEAK.indexOf(m.kind)>=0)); }))) return false; /* nc262: στη λίμνη όχι καλαμαριέρες/jig θάλασσας ούτε σετ με αυτά */ if((prof==='boat'||prof==='shore')&&x.water==='fresh') return false; return true; })
    .sort(function(a,b){ return ty.indexOf(a.type)-ty.indexOf(b.type)||String(a.name).localeCompare(String(b.name)); }); }
function grpOf(la){ la=String(la||''); if(!la) return ''; return /^(Loligo|Todarodes|Illex|Sepioteuthis|Alloteuthis|Ommastrephes|Ommastrephidae|Sepia|Sepiola|Sepietta|Rossia|Octopus|Eledone)\b/.test(la)?'c':'f'; }
function lastTkG(prof,g,lf){ var fm=famOf(prof), bs=st().raw('bites').filter(function(b){ return !b.deleted&&b.tk&&b.tk.length&&famOf(b.prof||'boat')===fm&&(prof==='spear'||prof==='lake'||(b.prof||'boat')===prof)&&grpOf(b.latin||(lf?lf(b.species||''):''))===g; }).sort(function(a,b){ return ((b.prof||'boat')===prof?1:0)-((a.prof||'boat')===prof?1:0)||(b._u||0)-(a._u||0); }); /* nc262: πρώτα από το ίδιο ψάρεμα (όχι καλάμι σκάφους σε ακτή) */ return bs[0]?bs[0].tk.slice():[]; } /* nc260: «όπως το προηγούμενο» από ψάρι της ίδιας ομάδας (ψάρι ή κεφαλόποδο) */
function lastTk(prof){ var fm=famOf(prof), bs=st().raw('bites').filter(function(b){ return !b.deleted&&b.tk&&b.tk.length&&famOf(b.prof||'boat')===fm&&(prof==='spear'||prof==='lake'||(b.prof||'boat')===prof); }).sort(function(a,b){ return ((b.prof||'boat')===prof?1:0)-((a.prof||'boat')===prof?1:0)||(b._u||0)-(a._u||0); }); return bs[0]?bs[0].tk.slice():[]; }

/* ποσότητα και μετρητής «χάθηκαν» στον εξοπλισμό: d=−1 χάθηκε, +1 επιστροφή (αναίρεση/διαγραφή ψαριού) */
function adjLost(ids,d,msg){ if(!ids||!ids.length) return; var S=st(); ids.forEach(function(id){ var x=S.raw('tackle').filter(function(y){ return y.id===id&&!y.deleted; })[0]; if(!x) return; var o=Object.assign({},x);
    if(o.qty!=null) o.qty=Math.max(0,(+o.qty||0)+d); o.lost=Math.max(0,(+o.lost||0)-d); S.save('tackle',o);
    if(msg) msg.push('−1 '+(x.name||'')+(o.qty!=null?T(' (μένουν ',' (')+o.qty+T(')',' left)'):'')); }); }
B.tackleLost=adjLost;
/* tackle-loss (1.14.150, brief claude/alkyon-tackle-loss-brief-2026-12-06.md, Dinos 6/12 10:15): «Έχασα εξοπλισμό» ΧΩΡΙΣ ψάρι.
   o.trip = id εγγραφής εξόδου που τελείωσε (ερώτηση στο «Τέλος εξόδου» / Ημερολόγιο)· χωρίς o.trip → η έξοδος που τρέχει (θέση + ώρα τώρα).
   Πρώτα τα κομμάτια του κουτιού της εξόδου, μετά όλος ο εξοπλισμός που χάνεται (τεχνητά, αγκίστρια, αξεσουάρ/μολύβια, παράμαλλα).
   −1 από την ποσότητα όπου υπάρχει (όχι στα παράμαλλα: εκεί μόνο ο μετρητής «χάθηκαν»)· Αναίρεση στο μήνυμα. Δεν γράφεται ψάρι. */
var LOSST=['lure','hook','acc','line','leader'];   /* 10:32 (Dinos): και το κύριο νήμα, σε μέτρα */
/* νήμα / παράμαλλο (Dinos 10:32): m = {id: μέτρα} → αφαιρούνται από τα μέτρα (qty) και μένει «σου έμειναν N m». Χωρίς μέτρα: μόνο ο μετρητής «χάθηκαν». */
var isLen=function(x){ return x&&(x.type==='line'||x.type==='leader'); };
function lenU(){ try{ return B.tkUnits.get().l==='yd'?'yd':'m'; }catch(e){ return 'm'; } }
function lenShow(m){ return lenU()==='yd'?Math.round(m*1.09361):Math.round(m); }
function lossAdj(ids,d,m){ var S=st(), out=[], warn=[]; m=m||{}; ids.forEach(function(id){ var x=S.raw('tackle').filter(function(y){ return y.id===id&&!y.deleted; })[0]; if(!x) return; var o=Object.assign({},x), len=isLen(x), mm=+m[id]>0?+m[id]:0;
    if(len){ if(mm&&o.qty!=null) o.qty=Math.max(0,Math.round(((+o.qty||0)+d*mm)*10)/10); }
    else if(o.qty!=null) o.qty=Math.max(0,(+o.qty||0)+d);
    o.lost=Math.max(0,(+o.lost||0)-d); S.save('tackle',o);
    if(len) { out.push((d<0?'−':'+')+(mm?lenShow(mm)+' '+lenU()+' ':'1 ')+(x.name||'')); if(d<0&&mm&&o.qty!=null) warn.push('⚠ '+T('Σου έμειναν ','You have ')+lenShow(o.qty)+' '+lenU()+T(' στο ',' left on ')+(x.name||'')); }
    else out.push((d<0?'−1 ':'+1 ')+(x.name||'')+(o.qty!=null?T(' (μένουν ',' (')+o.qty+T(')',' left)'):'')); });
  out.warn=warn; return out; }
B.tkLossAdj=lossAdj;
/* m-tk-lossn (Dinos 25/12/2026 07:16 «Ναι», brief claude/alkyon-m-tk-lossn-brief-2026-12-25.md v3, σημεία 10–13): η απώλεια με πλήθος, μέσω του καθολικού.
   Εγγραφή απώλειας: {t, lid, tk:[id], n:{id:πλήθος>1}, m:{id:μέτρα}, ev:{id:[id γεγονότων]}, why, lat, lon, after}. ev[id]=[] = σκόπιμα χωρίς αλλαγή αποθέματος (×0, άγνωστη ποσότητα, «Δεν ξέρω»).
   Σειρά: εκκρεμής (τοπικά, εκτός συγχρονισμού) → γεγονότα → μετρητής «Χάθηκαν» → έξοδος → σβήσιμο εκκρεμούς. Αν η εφαρμογή κλείσει στη μέση, το recover() αναιρεί ό,τι έμεινε μισό· ποτέ δεύτερη αφαίρεση.
   Οι παλιές εγγραφές χωρίς lid πάνε από τον παλιό δρόμο (lossAdj), αλλά σβήνεται η συγκεκριμένη εγγραφή και όχι όσες έχουν την ίδια ώρα (Λ1). */
var LPK='alkyon-tkloss-pend';
function lpGet(){ try{ return JSON.parse(localStorage.getItem(LPK)||'null'); }catch(e){ return null; } }
function lpSet(v){ try{ if(v) localStorage.setItem(LPK,JSON.stringify(v)); else localStorage.removeItem(LPK); return true; }catch(e){ return false; } } /* false = το κινητό αρνήθηκε την εγγραφή */
function lossN(e,id){ var n=e&&e.n&&+e.n[id]; return n>1?Math.round(n):1; }
function tkRec(id){ return st().raw('tackle').filter(function(y){ return y.id===id&&!y.deleted; })[0]||null; }
function lostBump(id,d){ var x=tkRec(id); if(!x||!d) return true; return !!st().save('tackle',Object.assign({},x,{lost:Math.max(0,(+x.lost||0)+d)}),{quiet:true}); } /* φρέσκια ανάγνωση, μετά το mirror */
function lossFind(lid,tripId){ var L=B.trip&&B.trip.loss?B.trip.loss.list():[], i; for(i=0;i<L.length;i++) if(L[i].lid===lid) return {live:true,e:L[i]};
  var S=st(), ts=tripId?[S.get('trips',tripId)]:S.raw('trips'); for(i=0;i<ts.length;i++){ var t=ts[i]; if(!t||t.deleted||!Array.isArray(t.tkLoss)) continue; for(var j=0;j<t.tkLoss.length;j++) if(t.tkLoss[j].lid===lid) return {live:false,trip:t,e:t.tkLoss[j]}; } return null; }
function lossRoll(evs,lostD,base){ var K=B.tkStock, ok=true; Object.keys(evs||{}).forEach(function(id){ (evs[id]||[]).forEach(function(j){ if(K&&K.has(j)&&!K.reversed(j)&&!K.undo(j)) ok=false; }); });
  /* ο μετρητής «Χάθηκαν» κατεβαίνει μόνο όσο πράγματι ανέβηκε: base = η τιμή πριν από την απώλεια (ChatGPT P1: διακοπή ανάμεσα σε δύο αυξήσεις) */
  Object.keys(lostD||{}).forEach(function(id){ var x=tkRec(id); if(!x) return; var cur=+x.lost||0, d=+lostD[id]||0; if(base&&base[id]!=null) d=Math.max(0,Math.min(d,cur-(+base[id]||0))); if(d&&!lostBump(id,-d)) ok=false; });
  return ok; } /* false = κάτι δεν γύρισε: ο καλών ΚΡΑΤΑ την εκκρεμή, η ανάκαμψη ξαναδοκιμάζει στο επόμενο άνοιγμα (ChatGPT P1) */
/* items: [{id, n}] για τεμάχια, [{id, m}] για μέτρα (m=0 ή χωρίς m = «Δεν ξέρω»)· o: {trip, why, pos:{lat,lon,old}} · γυρίζει {ok,e,left:{id:ποσότητα}} ή {err:'changed',id,want,have} / {err:'fail'} / {err:'notrip'} */
function lossDo(items,o){ o=o||{}; var S=st(), K=B.tkStock, live=!o.trip&&B.trip&&B.trip.active&&B.trip.active(), tr=o.trip?S.get('trips',o.trip):null; if(!live&&!tr) return {err:'notrip'};
  if(lpGet()){ try{ lossRecover(); }catch(z){} if(lpGet()) return {err:'fail'}; } /* ChatGPT P1: όσο μένει ανεπίλυτη εκκρεμής, καμία νέα απώλεια δεν τη σκεπάζει */
  items=(items||[]).filter(function(x){ return x&&x.id&&tkRec(x.id); }); if(!items.length) return {err:'fail'};
  var i, x, it, have; for(i=0;i<items.length;i++){ x=items[i]; it=tkRec(x.id); if(isLen(it)){ x.len=true; x.m=+x.m>0?+x.m:0; have=it.qty!=null&&K?K.qty(it):null; if(x.m&&have!=null&&x.m>have) x.m=have; x.have=have; continue; }
    x.n=Math.max(1,Math.round(+x.n||1)); have=it.qty!=null?(K?K.qty(it):+it.qty):null; if(have==null||have<=0) x.n=Math.min(99,x.n); /* ως 99 μόνο όταν δεν μετριέται απόθεμα */ x.have=have; if(have!=null&&have>0&&x.n>have) return {err:'changed',id:x.id,want:x.n,have:have}; }
  var now=Date.now(), lid='L'+now.toString(36)+Math.random().toString(36).slice(2,7), e={t:now,lid:lid,tk:items.map(function(z){ return z.id; }),ev:{}}, nn={}, mm={}, lostD={}, base={};
  if(o.why) e.why=o.why; items.forEach(function(z){ if(z.len){ if(z.m) mm[z.id]=z.m; } else if(z.n>1) nn[z.id]=z.n; }); if(Object.keys(nn).length) e.n=nn; if(Object.keys(mm).length) e.m=mm;
  if(live){ if(o.pos&&o.pos.lat!=null){ e.lat=+(+o.pos.lat).toFixed(5); e.lon=+(+o.pos.lon).toFixed(5); if(o.pos.old) e.posOld=1; } }
  else { var used={}; (tr.tkLoss||[]).forEach(function(z){ used[z.t]=1; }); var t0=+tr.endMs||now, k=0; while(used[t0+k]) k++; e.t=t0+k; e.after=1; } /* Λ1: μοναδική ώρα, ώστε και οι παλιές εκδόσεις να σβήνουν μία */
  items.forEach(function(z){ lostD[z.id]=z.len?1:z.n; var y=tkRec(z.id); base[z.id]=+(y&&y.lost)||0; });
  if(!lpSet({lid:lid,trip:o.trip||null,ev:{},lost:lostD,base:base})) return {err:'fail'}; /* χωρίς εκκρεμή δεν αφαιρείται τίποτα (ChatGPT P1) */
  /* αναίρεση μισής απώλειας: και ό,τι γεγονός έχει αυτό το lid στο καθολικό (ChatGPT P1: μερική αφαίρεση του ίδιου κομματιού που δεν γύρισε)· η εκκρεμής σβήνεται μόνο αν γύρισαν όλα */
  var back=function(ld){ var ev2=Object.assign({},e.ev); try{ ev2._x=K?K.byLid(lid):[]; }catch(z){} if(lossRoll(ev2,ld,ld?base:null)) lpSet(null); };
  for(i=0;i<items.length;i++){ x=items[i]; it=tkRec(x.id); var amt=x.len?x.m:x.n, ids=[];
    if(K&&amt>0&&x.have!=null&&x.have>0){ ids=K.adj(it,-amt,{why:'lost',all:true,lid:lid}); if(!ids){ back(null); return {err:'fail'}; } }
    e.ev[x.id]=ids; var P=lpGet()||{lid:lid,trip:o.trip||null,ev:{},lost:lostD,base:base}; P.ev[x.id]=ids; if(!lpSet(P)){ back(null); return {err:'fail'}; } }
  for(i=0;i<items.length;i++){ if(!lostBump(items[i].id,lostD[items[i].id])){ back(lostD); return {err:'fail'}; } }
  var ok=false; try{ if(live) ok=!!B.trip.loss.add(e); else { var tr2=S.get('trips',o.trip); if(tr2&&!(tr2.tkLoss||[]).some(function(z){ return z.lid===lid; })) ok=!!S.save('trips',Object.assign({},tr2,{tkLoss:(tr2.tkLoss||[]).concat([e])}),{quiet:true}); } }catch(z){ ok=false; }
  if(!ok){ back(lostD); return {err:'fail'}; }
  lpSet(null); var left={}; items.forEach(function(z){ var y=tkRec(z.id); left[z.id]=y&&y.qty!=null?(K?K.qty(y):+y.qty):null; }); return {ok:true,e:e,left:left,live:live}; }
/* ✕ / Αναίρεση: με lid ή με την ίδια την παλιά εγγραφή (tripId + αντικείμενο)· γυρίζει {ok} / {err:'sync'} (γεγονός που δεν έφτασε ακόμη από το άλλο κινητό: τίποτα δεν αλλάζει) / {err:'gone'} */
function lossUndo(ref,tripId){ var S=st(), K=B.tkStock, f=null, old=null;
  if(typeof ref==='string') f=lossFind(ref,tripId); else if(ref&&ref.lid) f=lossFind(ref.lid,tripId); else if(ref){ old=ref; var L=B.trip&&B.trip.loss?B.trip.loss.list():[], same=function(z){ return z.t===old.t&&!z.lid&&JSON.stringify(z.tk||[])===JSON.stringify(old.tk||[])&&z.lat===old.lat&&z.lon===old.lon; };
    if(!tripId&&L.some(same)) f={live:true,e:L.filter(same)[0]}; else { var t=tripId?S.get('trips',tripId):null; if(t&&Array.isArray(t.tkLoss)){ var ix=-1; t.tkLoss.forEach(function(z,i){ if(ix<0&&same(z)) ix=i; }); if(ix>=0) f={live:false,trip:t,e:t.tkLoss[ix],ix:ix}; } } }
  if(!f) return {err:'gone'}; var e=f.e;
  if(e.lid){ var miss=false; (e.tk||[]).forEach(function(id){ (e.ev&&e.ev[id]||[]).forEach(function(j){ if(K&&!K.has(j)) miss=true; }); }); if(miss) return {err:'sync'};
    /* ChatGPT P1: αν μια επιστροφή δεν γραφτεί, η απώλεια ΜΕΝΕΙ για να ξαναδοκιμάσεις· ό,τι γύρισε ήδη δεν ξαναγυρίζει (K.reversed) και ο μετρητής του κατέβηκε μία φορά */
    /* πρώτα ο μετρητής, μετά τα γεγονότα: ο μετρητής κατεβαίνει μόνο στην πρώτη προσπάθεια (κανένα γεγονός γυρισμένο ακόμη)· αν δεν γραφτεί, τίποτα δεν αλλάζει. Αν μετά δεν γυρίσει ΚΑΝΕΝΑ γεγονός, ο μετρητής ξανανεβαίνει. */
    var bad=false, held=[], noev=(e.tk||[]).filter(function(id){ return !(e.ev&&e.ev[id]||[]).length; }), bump=function(ids,sg){ var dn=[]; for(var q=0;q<ids.length;q++){ var y=tkRec(ids[q]); if(!lostBump(ids[q],sg*(y&&isLen(y)?1:lossN(e,ids[q])))){ dn.forEach(function(z){ var w=tkRec(z); lostBump(z,-sg*(w&&isLen(w)?1:lossN(e,z))); }); return false; } dn.push(ids[q]); } return true; }; (e.tk||[]).forEach(function(id){ var evs=e.ev&&e.ev[id]||[]; if(!evs.length||bad) return; var todo=evs.filter(function(j){ return !K||!K.reversed(j); }); if(!todo.length) return; var first=todo.length===evs.length, y=tkRec(id), dn=y&&isLen(y)?1:lossN(e,id);
      if(first&&!lostBump(id,-dn)){ bad=true; return; } var did=false; todo.forEach(function(j){ if(K.undo(j)) did=true; else bad=true; }); if(first&&!did) lostBump(id,dn); });
    if(bad) return {err:'fail'};
    /* Dinos 25/12 13:32 «Συμφωνώ»: μέτρησες μετά την απώλεια → η μέτρηση κερδίζει, το κομμάτι δεν επιστρέφει (ή επιστρέφει μόνο ό,τι δεν μετρήθηκε)· το λέμε στον χρήστη.
       Πόσα γύρισαν = σύνολο του καθολικού με και χωρίς τις επιστροφές αυτής της απώλειας: δεν εξαρτάται από την ώρα, και βγαίνει ίδιο σε δεύτερη προσπάθεια. */
    if(K) (e.tk||[]).forEach(function(id){ var evs=e.ev&&e.ev[id]||[], y=tkRec(id); if(!evs.length||!y||y.qty==null) return; var ix=K.index()[id]||[], want=0; ix.forEach(function(z){ if(evs.indexOf(z.id)>=0) want-=+z.n||0; });
      var t1=+K.ledger(y,ix).total||0, t0=+K.ledger(y,ix.filter(function(z){ return !(z.k==='rev'&&evs.indexOf(z.of)>=0); })).total||0, back=Math.round((t1-t0)*100)/100; want=Math.round(want*100)/100; if(back<want) held.push({id:id,qty:Math.max(0,t1),back:Math.max(0,back),want:want}); });
    if(!bump(noev,-1)) return {err:'fail'}; } /* κομμάτια χωρίς γεγονότα (×0, άγνωστο, «Δεν ξέρω»): μόνο ο μετρητής· αν η γραμμή δεν σβηστεί, ξανανεβαίνει */
  var gone=false;
  if(f.live) gone=!!B.trip.loss.del(e.lid||e.t);
  else { var t2=S.get('trips',f.trip.id); if(t2){ var done=false, L2=(t2.tkLoss||[]).filter(function(z){ if(done) return true; if(e.lid?z.lid===e.lid:(z.t===e.t&&!z.lid&&JSON.stringify(z.tk||[])===JSON.stringify(e.tk||[]))){ done=true; return false; } return true; }); gone=done&&!!S.save('trips',Object.assign({},t2,{tkLoss:L2}),{quiet:true}); } }
  if(!gone){ if(e.lid) bump(noev,1); return {err:'fail'}; } /* η γραμμή δεν σβήστηκε: τα γεγονότα έχουν γυρίσει, η επόμενη προσπάθεια σβήνει μόνο τη γραμμή */
  if(!e.lid) lossAdj(e.tk||[],1,e.m); /* παλιές χωρίς lid: ο σημερινός δρόμος, ΑΦΟΥ σβηστεί η γραμμή (ChatGPT P1: ποτέ δεύτερη επιστροφή) */
  return {ok:true,e:e,held:held||[]}; }
/* μήνυμα για κομμάτια που μετρήθηκαν μετά την απώλεια ('' = τίποτα να ειπωθεί) */
function lossHeld(u){ var H=u&&u.held||[]; if(!H.length) return '';
  return T('Η απώλεια σβήστηκε. ','Loss deleted. ')+H.map(function(h){ var x=tkRec(h.id), n=lossFull(x)+': ', w=function(v){ return isLen(x)?lenShow(v)+' '+lenU():String(v); };
    return n+(h.back>0?T('προστέθηκαν '+w(h.back)+' από '+w(h.want)+', τα άλλα τα είχες ήδη μετρήσει',w(h.back)+' of '+w(h.want)+' added back, you had already counted the rest'):T('η ποσότητα μένει '+w(h.qty)+', γιατί μέτρησες μετά','the quantity stays '+w(h.qty)+' because you counted afterwards')); }).join(' · ')+'. '+T('Αν βρήκες κι άλλα μετά τη μέτρηση, πρόσθεσέ τα από τον Εξοπλισμό.','If you found more after counting, add them from Tackle.'); }
/* ανάκαμψη στο άνοιγμα: μισή απώλεια → αν η έξοδος την έχει, τίποτα· αλλιώς αναίρεση των γεγονότων με αυτό το lid (και του μετρητή) */
function lossRecover(){ var P=lpGet(); if(!P||!P.lid) return 0; try{ if(lossFind(P.lid,P.trip||null)){ lpSet(null); return 0; } var K=B.tkStock, evs=P.ev||{}, extra=K?K.byLid(P.lid):[], seen={}; Object.keys(evs).forEach(function(id){ (evs[id]||[]).forEach(function(j){ seen[j]=1; }); }); if(extra.some(function(j){ return !seen[j]; })) evs=Object.assign({},evs,{_x:extra.filter(function(j){ return !seen[j]; })});
    if(lossRoll(evs,P.lost||null,P.base||null)) lpSet(null); return 1; }catch(e){ return 0; } }
/* m-tk-lossn (οθόνη): το διακριτικό του κομματιού (μέγεθος · χρώμα · βάρος / διάμετρος) και το πλήρες όνομα «Decoy Pike 2/0» για μηνύματα, Ημερολόγιο και αναγνώστη οθόνης */
function lossDet(x){ var a=[]; if(!x) return ''; try{ if(Array.isArray(x.sz)&&x.sz.length) a.push(x.sz.join(', ')); if(x.color&&!isLen(x)) a.push(String(x.color)); if(x.spec) a.push(B.tkDec?B.tkDec(B.tkUnits.specText(x.spec,x.type)):String(x.spec)); }catch(e){} return a.filter(Boolean).join(' · '); }
function lossFull(x){ if(!x) return T('(διαγραμμένο)','(deleted)'); var d=lossDet(x), n=x.name||''; return d&&n.toLowerCase().indexOf(d.toLowerCase())<0?(n+' '+d).trim():n; }
/* «Έχασες 3 × Decoy Pike 2/0 · μένουν 3» · νήμα «20 m Ionix · μένουν 280 m» */
function lossMsg(e,left){ var parts=(e.tk||[]).map(function(id){ var x=tkRec(id), nm=lossFull(x), l=left?left[id]:null;
    if(x&&isLen(x)){ var m=e.m&&e.m[id]; return (m?lenShow(m)+' '+lenU()+' ':'')+nm+(l!=null&&m?T(' · μένουν ',' · ')+lenShow(l)+' '+lenU()+T('',' left'):''); }
    var n=lossN(e,id), z=e.ev&&e.ev[id]&&!e.ev[id].length; return n+' × '+nm+(z?T(' · μόνο καταγραφή',' · record only'):l!=null?T(' · μένουν ',' · ')+l+T('',' left'):''); });
  return {parts:parts,text:parts.length>1?T('Έχασες:','Lost:')+'\n'+parts.join('\n'):T('Έχασες ','Lost ')+parts.join('')}; }
B.tkLoss={held:lossHeld,det:lossDet,full:lossFull,msg:lossMsg,add:lossDo,undo:lossUndo,recover:lossRecover,nOf:lossN,find:lossFind,PEND:LPK};
try{ setTimeout(function(){ try{ if(lossRecover()){ B.emit('store','alkyon-tackle'); } }catch(e){} },1500); }catch(e){}
/* >>> m-tk-fishloss (Dinos 26/12/2026 00:08 «Ναι και στα 3», brief claude/alkyon-m-tk-fishloss-brief-2026-12-26.md v4): εξοπλισμός που χάθηκε ΜΑΖΙ με ψάρι, μέσω του καθολικού.
   Ψάρι: tkLost:[id] όπως πάντα + tkLostEv:{id:[γεγονότα]} ([] = μόνο καταγραφή: ×0, άγνωστη ποσότητα) + tkLostG:{id:γενιά} (μένει και μετά την επιστροφή). Χωρίς tkLostEv[id] = παλιό ψάρι → ο παλιός δρόμος (adjLost).
   Γεγονός: bl-<ψάρι>-<κομμάτι>-<γενιά>-<α/α>, αναίρεσή του: rev-<id>. Ίδια σε κάθε κινητό: μία απώλεια = μία αφαίρεση, μία επιστροφή, όσα κινητά κι αν τη γράψουν.
   Ουρά (τοπική, εκτός συγχρονισμού): {ψάρι:{add:{κομμάτι:{g,base}}, ret:{κομμάτι:{ev,un}}}}. Γράφεται ΠΡΙΝ από κάθε αλλαγή. fqRun: ό,τι έμεινε μισό τελειώνει ή αναιρείται, με μάρτυρα το ίδιο το ψάρι. */
var FQK='alkyon-tkfish-pend';
function fqAll(){ try{ var o=JSON.parse(localStorage.getItem(FQK)||'null'); return o&&typeof o==='object'?o:{}; }catch(e){ return {}; } }
function fqPut(id,P){ try{ var o=fqAll(); if(P&&(Object.keys(P.add).length||Object.keys(P.ret).length)) o[id]=P; else delete o[id]; if(Object.keys(o).length) localStorage.setItem(FQK,JSON.stringify(o)); else localStorage.removeItem(FQK); return true; }catch(e){ return false; } }
function flIds(id,tk,g){ var p='bl-'+id+'-'+tk+'-'+g+'-', K=B.tkStock; return K?(K.index()[tk]||[]).filter(function(e){ return e.k==='d'&&String(e.id).indexOf(p)===0; }).map(function(e){ return e.id; }):[]; }
/* επόμενη γενιά· adopt = γεγονότα του ίδιου ψαριού που ήρθαν από άλλο κινητό και το ψάρι εδώ δεν τα ξέρει ακόμη: δεν αφαιρείται δεύτερη φορά */
function flGen(id,tk,cur){ var K=B.tkStock, p='bl-'+id+'-'+tk+'-', known=+(cur&&cur.tkLostG&&cur.tkLostG[tk])||0, max=known; if(K) (K.index()[tk]||[]).forEach(function(e){ [e.id,e.of].forEach(function(j){ j=String(j||''); if(j.indexOf(p)===0) max=Math.max(max,parseInt(j.slice(p.length),10)||0); }); });
  if(max>known){ var L=flIds(id,tk,max); if(L.length&&!L.some(function(j){ return K.reversed(j); })) return {g:max,adopt:L}; } return {g:max+1}; }
function flHas(cur,tk,g){ return !!(cur&&(cur.tkLost||[]).indexOf(tk)>=0&&cur.tkLostG&&+cur.tkLostG[tk]===+g); }
function flNew(cur,tk){ return !!(cur&&cur.tkLostEv&&Array.isArray(cur.tkLostEv[tk])); }
/* πόσα γύρισαν πράγματι, ανά κουτί / μέρος: το καθολικό με και χωρίς τις αναιρέσεις αυτών των γεγονότων (μέτρηση μετά την απώλεια → 0) */
function flBack(tk,evs){ var K=B.tkStock, y=tkRec(tk), ix=K.index()[tk]||[], want=0, parts=[], back=0; ix.forEach(function(z){ if(evs.indexOf(z.id)>=0) want-=+z.n||0; }); if(!y||y.qty==null) return {want:0,back:0,parts:[]};
  var a=K.ledger(y,ix).box, b=K.ledger(y,ix.filter(function(z){ return !(z.k==='rev'&&evs.indexOf(z.of)>=0); })).box; Object.keys(a).forEach(function(k){ var d=Math.round(((a[k]||0)-(b[k]||0))*100)/100; if(d>0){ parts.push([k,d]); back+=d; } });
  return {want:Math.round(want*100)/100,back:Math.round(back*100)/100,parts:parts,qty:K.qty(y)}; }
/* τελειώνει ό,τι εκκρεμεί για ένα ψάρι. Γυρίζει {ok:τίποτα δεν έμεινε, info:[{tk, want, back, parts, qty, wait}]} */
function fqRun(id,P){ var K=B.tkStock, info=[], cur=st().get('bites',id); P=P||fqAll()[id]; if(!P) return {ok:true,info:info}; P={add:Object.assign({},P.add),ret:Object.assign({},P.ret)};
  Object.keys(P.add).forEach(function(tk){ var a=P.add[tk]; if(flHas(cur,tk,a.g)){ delete P.add[tk]; return; } /* το ψάρι την έχει: γράφτηκε */
    var bad=false; if(!a.own) flIds(id,tk,a.g).forEach(function(j){ if(!K.reversed(j)&&!K.undo(j,true)) bad=true; }); var x=tkRec(tk), d=x&&a.base!=null?Math.max(0,Math.min(1,(+x.lost||0)-a.base)):0; if(!bad&&d&&!lostBump(tk,-d)) bad=true; if(!bad) delete P.add[tk]; });
  Object.keys(P.ret).forEach(function(tk){ var r=P.ret[tk], evs=r.ev||[]; if(cur&&(cur.tkLost||[]).indexOf(tk)>=0&&(evs.length?((cur.tkLostEv||{})[tk]||[]).some(function(j){ return evs.indexOf(j)>=0; }):flHas(cur,tk,r.g))){ delete P.ret[tk]; return; } /* το ψάρι δεν άλλαξε (ή γύρισε με «Αναίρεση»): καμία επιστροφή */
    if(evs.some(function(j){ return !K||!K.has(j); })){ info.push({tk:tk,wait:true}); return; } /* τα γεγονότα δεν ήρθαν ακόμη από το άλλο κινητό */
    var todo=evs.filter(function(j){ return !K.reversed(j); }), bad=false, did=false, first=!r.dn&&(!evs.length||todo.length===evs.length);
    if(first){ var x0=tkRec(tk), l0=x0?+x0.lost||0:0; if(r.b==null){ r=P.ret[tk]=Object.assign({},r,{b:l0}); if(!fqPut(id,P)){ info.push({tk:tk,fail:true}); return; } } /* b = «Χάθηκαν» πριν από τη μείωση, γραμμένο πρώτα: διακοπή εδώ δεν το κατεβάζει δεύτερη φορά (ChatGPT P2) */
      if(x0&&l0>=r.b&&l0>0&&!lostBump(tk,-1)){ info.push({tk:tk,fail:true}); return; } r=P.ret[tk]=Object.assign({},r,{dn:1}); fqPut(id,P); }
    todo.forEach(function(j){ if(K.undo(j,true)) did=true; else bad=true; }); if(bad){ info.push({tk:tk,fail:true}); return; }
    delete P.ret[tk]; info.push(Object.assign({tk:tk},evs.length?flBack(tk,evs):{want:0,back:0,parts:[]})); });
  fqPut(id,P); return {ok:!Object.keys(P.add).length&&!Object.keys(P.ret).length,info:info}; }
function fqSweep(){ var n=0; Object.keys(fqAll()).forEach(function(id){ try{ var r=fqRun(id); if(r.ok||r.info.some(function(z){ return !z.wait&&!z.fail; })) n++; }catch(e){} }); return n; }
/* Γράφει ψάρι μαζί με τις απώλειές του. rec = το ψάρι όπως θα γραφτεί, was = tkLost όπως ήταν όταν άνοιξε η φόρμα, now = όπως το θέλεις τώρα.
   o.parts = {κομμάτι:[[κουτί,n]] | []} μόνο για επαναφορά. Γυρίζει {id, lost:[μηνύματα], info, wait} ή null (δεν γράφτηκε: απόθεμα και μετρητές όπως πριν). */
function fishPut(rec,was,now,o){ o=o||{}; var S=st(), K=B.tkStock, id=rec.id||o.id||S.newId(), cur=S.get('bites',id), src=cur||(rec.id?rec:null), have=(src&&src.tkLost||[]).slice(), ev=Object.assign({},src&&src.tkLostEv), G=Object.assign({},src&&src.tkLostG), out={id:id,lost:[],info:[],wait:false};
  var add=now.filter(function(x){ return was.indexOf(x)<0&&have.indexOf(x)<0; }), rem=was.filter(function(x){ return now.indexOf(x)<0&&have.indexOf(x)>=0; });
  if(!cur&&src) have.forEach(function(tk){ if(now.indexOf(tk)>=0&&flNew(src,tk)&&ev[tk].length&&ev[tk].every(function(j){ return K&&K.reversed(j); })){ add.push(tk); have=have.filter(function(z){ return z!==tk; }); } }); /* σβήστηκε από άλλο κινητό όσο ήταν ανοιχτή η φόρμα */
  if(!o.parts&&(add.length||rem.length)&&!fqRun(id).ok){ if(Object.keys((fqAll()[id]||{add:{}}).add).length){ if(B.storeFail) B.storeFail('bites',{retry:o.retry}); return null; } /* μισή αφαίρεση που δεν αναιρείται ακόμη: γεμάτος χώρος */ out.wait=true; add=[]; rem=[]; } /* μένει εκκρεμότητα: το ψάρι γράφεται, η αλλαγή της απώλειας όχι */
  var P=fqAll()[id]||{add:{},ret:{}}, take={}, legacy=[]; P={add:Object.assign({},P.add),ret:Object.assign({},P.ret)};
  add.forEach(function(tk){ var x=tkRec(tk), g=flGen(id,tk,src); take[tk]=g; P.add[tk]={g:g.g,base:x?+x.lost||0:null}; if(g.adopt) P.add[tk].own=1; /* γεγονότα άλλου κινητού: δεν τα αναιρούμε */ });
  rem.forEach(function(tk){ if(flNew(src,tk)) P.ret[tk]={ev:ev[tk].slice(),g:G[tk]}; else legacy.push(tk); });
  var fail=function(quiet){ fqRun(id); if(!quiet&&B.storeFail) B.storeFail('bites',{retry:o.retry,obj:Object.assign({},rec,{id:id})}); return null; };
  if((add.length||rem.length)&&!fqPut(id,P)) return fail();
  for(var i=0;i<add.length;i++){ var tk=add[i], x=tkRec(tk), q=x&&x.qty!=null?(K?K.qty(x):+x.qty):null, ids=[], pr=o.parts?o.parts[tk]:null, g=take[tk];
    if(g.adopt) ids=g.adopt; else if(x&&K&&q>0&&!(pr&&!pr.length)){ ids=K.adj(x,-(pr?pr.reduce(function(s,p){ return s+p[1]; },0):Math.min(1,q)),{why:'lost',all:true,lid:'b-'+id,eid:'bl-'+id+'-'+tk+'-'+g.g,parts:pr||null}); if(!ids&&pr) ids=K.adj(x,-Math.min(pr.reduce(function(s,p){ return s+p[1]; },0),q),{why:'lost',all:true,lid:'b-'+id,eid:'bl-'+id+'-'+tk+'-'+g.g}); /* το κουτί άδειασε με μετακίνηση: από όπου έχει */ if(!ids) return fail(); }
    if(x&&!g.adopt&&!lostBump(tk,1)) return fail();
    ev[tk]=ids; G[tk]=g.g; if(x){ var y=tkRec(tk), l=y.qty==null?null:K?K.qty(y):+y.qty; out.lost.push(lossFull(x)+(ids.length?': −1'+T(l===1?' (μένει ':' (μένουν ',' (')+l+T(')',' left)'):q===0?T(': μόνο καταγραφή, είχες 0',': record only, you had 0'):T(': καταγράφηκε η απώλεια',': loss recorded'))); } }
  var L=have.filter(function(z){ return rem.indexOf(z)<0; }).concat(add), r=Object.assign({},rec,{id:id}); Object.keys(ev).forEach(function(k){ if(L.indexOf(k)<0) delete ev[k]; });
  ['tkLost','tkLostEv','tkLostG'].forEach(function(k){ delete r[k]; }); if(L.length) r.tkLost=L; if(Object.keys(ev).length) r.tkLostEv=ev; if(Object.keys(G).length) r.tkLostG=G; if(!rec.id&&!add.length) delete r.id; /* χωρίς απώλεια: όπως πάντα */
  var ok=S.save('bites',r,{retry:o.retry}); if(!ok) return fail(true);
  out.id=ok; out.rec=S.get('bites',ok); if(add.length||rem.length) out.info=fqRun(id).info; if(legacy.length) out.info=out.info.concat(flOld(legacy)); return out; }
function flOld(ids){ var L=ids.filter(function(k){ return tkRec(k); }); adjLost(L,1,null); return L.map(function(k){ var y=tkRec(k); return {tk:k,want:y.qty!=null?1:0,back:y.qty!=null?1:0,parts:[]}; }); }
/* Σβήνει ψάρι και επιστρέφει τον εξοπλισμό του. {ok:false} = δεν σβήστηκε (τίποτα άλλο δεν άλλαξε) */
function fishDel(b,o){ o=o||{}; if(!o.retry) o.retry=function(){ fishDel(b,o); }; var S=st(), K=B.tkStock, id=b.id, cur=S.get('bites',id); if(!cur) return {ok:true,info:[],gone:true}; fqRun(id); var P=fqAll()[id]||{add:{},ret:{}}, legacy=[], n=0, cn={}; P={add:P.add,ret:Object.assign({},P.ret)};
  (cur.tkLost||[]).forEach(function(tk){ if(flNew(cur,tk)){ n++; P.ret[tk]={ev:(P.ret[tk]&&P.ret[tk].ev||[]).concat(cur.tkLostEv[tk]),g:cur.tkLostG&&cur.tkLostG[tk]}; } else legacy.push(tk); });
  if(n&&!fqPut(id,P)){ fqRun(id); if(B.storeFail) B.storeFail('bites',{retry:o.retry}); return {ok:false,info:[]}; } /* χωρίς γραμμένη εκκρεμή δεν σβήνεται: αλλιώς ένα κλείσιμο εκείνη τη στιγμή θα έχανε την επιστροφή (ChatGPT P1) */
  if(S.remove('bites',id,{retry:o.retry})===false){ if(n) fqRun(id); return {ok:false,info:[]}; }
  var info=n||Object.keys(P.ret).length?fqRun(id,P).info:[]; info.forEach(function(z){ cn[z.tk]=flCnt(z.tk); }); if(legacy.length) info=info.concat(flOld(legacy)); return {ok:true,info:info,rec:cur,legacy:legacy,cn:cn}; }
function flCnt(tk){ var m={}; if(B.tkStock) (B.tkStock.index()[tk]||[]).forEach(function(e){ if(e.k==='cnt') m[e.id]=e.box||'-'; }); return m; }
/* «Αναίρεση» μετά τη διαγραφή: ξανααφαιρεί μόνο όσα πρόσθεσε η διαγραφή, από το ίδιο κουτί / μέρος, και τίποτα από κουτί που μετρήθηκε στο μεταξύ. Επιστροφή που περιμένει ακόμη ακυρώνεται: το ψάρι κρατά τα αρχικά γεγονότα. */
function fishBack(D,o){ o=o||{}; var S=st(), cur=D.rec, r=Object.assign({},cur), parts={}, again=[], keep=[], up=[]; delete r.deleted; if(S.get('bites',cur.id)) return {ok:true};
  (cur.tkLost||[]).forEach(function(tk){ if(D.legacy.indexOf(tk)>=0){ keep.push(tk); return; } var z=D.info.filter(function(q){ return q.tk===tk; })[0], w=fqAll()[cur.id]; if(!z||z.wait||z.fail){ if(w&&w.ret[tk]){ keep.push(tk); if(w.ret[tk].dn) up.push(tk); return; } z={parts:flBack(tk,(cur.tkLostEv||{})[tk]||[]).parts}; } /* η επιστροφή τελείωσε στο μεταξύ (συγχρονισμός, δεύτερη προσπάθεια): ό,τι γύρισε ξαναφεύγει (agent δεδομένων P1) */
    var c0=D.cn[tk]||{}, c1=flCnt(tk), nb={}; Object.keys(c1).forEach(function(j){ if(!c0[j]) nb[c1[j]]=1; }); parts[tk]=(z.parts||[]).filter(function(p){ return !nb[p[0]]; }); again.push(tk); });
  if(keep.length) r.tkLost=keep; else delete r.tkLost; var E=Object.assign({},r.tkLostEv); again.forEach(function(tk){ delete E[tk]; }); r.tkLostEv=E;
  var u=fishPut(r,keep,keep.concat(again),{parts:parts,retry:o.retry}); if(!u) return {ok:false}; if(D.legacy.length) adjLost(D.legacy,-1,null); up.forEach(function(tk){ lostBump(tk,1); }); fqRun(cur.id); return {ok:true}; }
/* μία γραμμή ανά κομμάτι: «Rapala: +1 στον Εξοπλισμό» · μέτρησες μετά → «η ποσότητα μένει 5» · περιμένει συγχρονισμό. ×0 → τίποτα */
function fishTxt(info,quiet){ return (info||[]).map(function(z){ var x=tkRec(z.tk), n=x?lossFull(x)+': ':''; if(!x) return ''; if(z.wait||z.fail) return n+(z.wait?T('θα γυρίσει στον Εξοπλισμό μετά τον συγχρονισμό.','goes back to Tackle after the next sync.'):T('δεν γύρισε ακόμη στον Εξοπλισμό. Θα ξαναδοκιμαστεί.','not back in Tackle yet. It will be retried.'));
  if(!(z.want>0)) return ''; if(z.back>=z.want) return quiet?'':n+'+'+z.back+T(' στον Εξοπλισμό.',' back in Tackle.'); return n+T('η ποσότητα μένει '+z.qty+', γιατί μέτρησες μετά.','the quantity stays '+z.qty+' because you counted afterwards.'); }).filter(Boolean).join('\n'); }
var FQWAIT=T('Αποθηκεύτηκαν όλα εκτός από τον χαμένο εξοπλισμό. Δοκίμασε ξανά σε λίγο.','All saved except the lost tackle. Try again shortly.');
/* μήνυμα με γραμμές εξοπλισμού: φαίνεται ολόκληρο, όχι κομμένο στις 2 γραμμές */
function flToast(m,x,ms){ B.toast(m+(x?'\n'+x:''),x?(ms||6000):0); if(x) flFull(); }
function flFull(){ try{ var L=document.querySelectorAll('.toast.long'); if(L.length){ var t=L[L.length-1], q=t.querySelector('.tmore'); t.classList.add('full'); if(q) q.remove(); } }catch(e){} }
function tkNow(x){ return B.tkStock?+B.tkStock.qty(x)||0:+x.qty||0; }
B.tkFish={full:flFull,put:fishPut,del:fishDel,back:fishBack,txt:fishTxt,run:fqRun,sweep:fqSweep,all:fqAll,PEND:FQK};
/* στο άνοιγμα, και κάθε φορά που έρχονται γεγονότα αποθέματος (συγχρονισμός) */
try{ var fqT=0; var fqLater=function(ms){ if(fqT||!Object.keys(fqAll()).length) return; fqT=setTimeout(function(){ fqT=0; try{ fqSweep(); }catch(e){} },ms); }; setTimeout(function(){ fqLater(0); },1600); if(B.on) B.on('store',function(k){ if(k==='alkyon-stock') fqLater(300); }); }catch(e){}
/* <<< m-tk-fishloss */
B.tkLossSheet=function(o){ o=o||{}; try{ lossRecover(); }catch(z){} var S=st(), tripRec=o.trip?S.get('trips',o.trip):null, live=!o.trip&&B.trip&&B.trip.active&&B.trip.active();
  if(!live&&!tripRec){ B.toast(T('Δεν υπάρχει έξοδος σε εξέλιξη.','No trip in progress.')); return; }
  var box=live?B.trip.loss.box():(tripRec&&tripRec.lure&&Array.isArray(tripRec.lure.box)?tripRec.lure.box:[]);
  /* Dinos 10:40: ποιο νήμα κόπηκε. Κάθε νήμα/παράμαλλο είναι μέλος ενός σετ (members: καλάμι, μουλινέ, νήμα, παράμαλλο).
     Σετ της εξόδου = όσα έχουν τα ψάρια της εξόδου (b.tk), αλλιώς το τελευταίο σετ που χρησιμοποίησες. Τα νήματα/παράμαλλα αυτών των σετ μπαίνουν στο «Στην έξοδο».
     m-tk-lossn (Dinos 25/12/2026 07:16 «Ναι», 07:22 «Είναι εντάξει» στο mockup· brief v3 σημεία 1–9): μία στήλη με τίτλο ανά είδος, διακριτικό έντονο, «Πόσα έχασες; − n +» από το καθολικό,
     μέτρα ή «Δεν ξέρω» μέσα στη γραμμή, κανένα νήμα προεπιλεγμένο (Λ3), κανένα αυτόματο πληκτρολόγιο, κάτω μπάρα με πάντα ορατή «Αποθήκευση». Φεύγουν τα «#1 #2» (το διακριτικό ξεχωρίζει τα ίδια ονόματα). */
  var K=B.tkStock, allTk=S.raw('tackle').filter(function(x){ return !x.deleted; }), byId={}; allTk.forEach(function(x){ byId[x.id]=x; });
  var sets=allTk.filter(function(x){ return x.type==='set'&&Array.isArray(x.members); });
  var sid=live?(B.trip.state().id||''):(tripRec&&(tripRec.sid||tripRec.id))||'', tkUsed=[];
  S.raw('bites').forEach(function(b){ if(!b.deleted&&sid&&b.trip===sid&&Array.isArray(b.tk)) tkUsed=tkUsed.concat(b.tk); });
  if(!tkUsed.length&&live) tkUsed=lastTk(B.prof());
  var usedSets=sets.filter(function(x){ return tkUsed.indexOf(x.id)>=0; }), usedIds={};
  usedSets.forEach(function(x){ x.members.forEach(function(m){ usedIds[m]=1; }); }); tkUsed.forEach(function(id){ usedIds[id]=1; });
  var where=function(x){ return sets.filter(function(z){ return z.members.indexOf(x.id)>=0; }).map(function(z){ var rl=z.members.map(function(m){ return byId[m]; }).filter(function(m){ return m&&m.type==='reel'; })[0]; return rl?rl.name:(z.name||''); }).filter(Boolean).join(', '); };
  var haveOf=function(x){ return x.qty!=null?(K?K.qty(x):+x.qty):null; }, maxOf=function(x){ var q=haveOf(x); return q==null?99:Math.max(1,q); }; /* Λ5: η ποσότητα από το καθολικό, όχι το x.qty */
  var all=allTk.filter(function(x){ return LOSST.indexOf(x.type)>=0; }), inBox=function(x){ return box.indexOf(x.id)>=0||!!usedIds[x.id]; }, last=function(x){ return (x.archived?2:0)+(haveOf(x)===0?1:0); };
  all.sort(function(a,b){ return (inBox(b)?1:0)-(inBox(a)?1:0)||(inBox(a)?(usedIds[b.id]?1:0)-(usedIds[a.id]?1:0):0)||LOSST.indexOf(a.type)-LOSST.indexOf(b.type)||last(a)-last(b)||String(a.name||'').localeCompare(String(b.name||''))||lossDet(a).localeCompare(lossDet(b),undefined,{numeric:true}); });
  var sel={}, why='', only=false, sh, rows={}, heads=[], body=h('div',{class:'bform tkloss'}), fin=false, done=function(){ if(fin) return; fin=true; if(o.onDone) setTimeout(o.onDone,300); };
  if(!all.length){ body.append(h('p',{class:'sub',text:T('Δεν έχεις τεχνητά, αγκίστρια ή αξεσουάρ στον Εξοπλισμό. Πρόσθεσέ τα εκεί για να μετράνε οι απώλειες.','You have no lures, hooks or accessories in Tackle. Add them there so losses are counted.')}),h('a',{class:'btn full',href:'#tackle',text:T('Εξοπλισμός','Tackle'),onclick:function(){ try{ sh.close(true); }catch(e){} }})); sh=B.sheet({title:T('Έχασα εξοπλισμό','Lost tackle'),body:body,onclose:done}); return; }
  var art=function(x){ try{ if(!B.tkArt3d) return null; var c=x.type==='lure'&&B.lure&&B.lure.colors?B.lure.colors(x):null, a=(x.type==='acc'&&B.tkShpArt&&B.tkShpArt(x))||B.tkArt3d(x.type,x.type==='lure'?(x.kind||'other'):x.type==='acc'?(x.kind||'swivel'):'',c&&c.length?c:null); return a?h('span',{class:'tklart',html:a}):null; }catch(e){ return null; } };
  var GT={lure:T('Τεχνητά','Lures'),hook:T('Αγκίστρια','Hooks'),acc:T('Αξεσουάρ','Accessories'),line:T('Νήματα','Lines'),leader:T('Παράμαλλα','Leaders')}, yd=function(){ return lenU()==='yd'; };
  var list=h('ul',{class:'tkl2','aria-label':T('Τι χάθηκε','What was lost')});
  function subEl(x){ var R=rows[x.id], q=haveOf(x), d=lossDet(x), sm=h('small',null), bits=[]; if(R) R.hv=q;
    if(isLen(x)){ if(q!=null) bits.push(lenShow(q)+' '+lenU()); var w=where(x); if(w) bits.push(w); } else bits.push(q==null?T('ποσότητα άγνωστη','quantity unknown'):'×'+q);
    if(d) sm.append(h('strong',{text:d})); sm.append(document.createTextNode((d&&bits.length?' · ':'')+bits.join(' · ')));
    if(!isLen(x)&&q===0) sm.append(h('span',{class:'tkz',text:T('Μόνο καταγραφή · απόθεμα 0','Record only · stock 0')})); return sm; }
  function lab(x){ var s=sel[x.id]; return isLen(x)?(s.m?lenShow(s.m)+' '+lenU()+' ':'')+lossFull(x):s.n+' × '+lossFull(x); }
  function aria(x){ var R=rows[x.id], s=sel[x.id], q=haveOf(x), t=lossFull(x);
    if(!s) t+=q!=null?', '+(isLen(x)?lenShow(q)+' '+lenU():'×'+q):''; else { t+=', '+T('επιλεγμένο','selected'); if(isLen(x)) t+=s.m?', '+lenShow(s.m)+' '+lenU():s.dk?', '+T('μέτρα άγνωστα','metres unknown'):''; else t+=', '+s.n+(q!=null&&q>0?T(' από ',' of ')+q:''); }
    R.btn.setAttribute('aria-label',t); R.btn.setAttribute('aria-pressed',String(!!s)); R.li.classList.toggle('on',!!s); }
  function upd(x){ var R=rows[x.id], s=sel[x.id], q=haveOf(x), nm=lossFull(x); if(!s||!R.q){ aria(x); return; }
    if(isLen(x)){ R.dk.setAttribute('aria-pressed',String(!!s.dk)); var mxm=q!=null?lenShow(q):null; R.qof.textContent=s.cut&&mxm!=null?T('έχεις γραμμένα ','you have ')+mxm+' '+lenU():x.type==='line'?'':T('προαιρετικά','optional'); R.qof.classList.toggle('max',!!s.cut); R.qof.hidden=!R.qof.textContent; }
    else { var at=q!=null&&s.n>=maxOf(x); if(document.activeElement!==R.num||String(R.num.value)!==String(s.n)) R.num.value=String(s.n);
      R.bm.setAttribute('aria-label',s.n<=1?T('Αφαίρεση από τα χαμένα','Remove from lost')+': '+nm:T('Λιγότερα ','Fewer ')+nm); R.bp.setAttribute('aria-label',T('Περισσότερα ','More ')+nm); R.bp.setAttribute('aria-disabled',String(at));
      R.qof.textContent=q==null?(s.cut?T('ως 99','up to 99'):T('δεν μετράς ποσότητα','quantity not tracked')):at?T('έχεις γραμμένα ','you have ')+q:T('από ','of ')+q; R.qof.classList.toggle('max',at); }
    aria(x); }
  function off(x){ delete sel[x.id]; paint(x); filt(); foot(); try{ rows[x.id].btn.focus({preventScroll:true}); }catch(e){} }
  function paint(x){ var R=rows[x.id], s=sel[x.id], q=haveOf(x), nm=lossFull(x); if(!s){ if(R.q){ R.q.remove(); R.q=null; } aria(x); return; } if(R.q){ upd(x); return; }
    R.qof=h('span',{class:'qof','aria-live':'polite'});
    if(isLen(x)){ /* μόνο μέτρα, ποτέ πλήθος· το πληκτρολόγιο ανοίγει μόνο αν πατήσεις το πεδίο */
      var rd=function(end){ var s2=sel[x.id]; if(!s2) return; var raw=String(R.inp.value).trim().replace(',','.'), v=/^\d+(\.\d+)?$/.test(raw)?parseFloat(raw):0, q2=haveOf(x), mx=q2!=null?lenShow(q2):null; if(!(v>0)) v=0; s2.cut=false;
        if(v&&mx!=null&&mx>0&&v>mx){ s2.cut=true; s2.m=q2; if(end) R.inp.value=String(mx); } else s2.m=v?(yd()?Math.round(v/1.09361*10)/10:v):0; if(v) s2.dk=false; upd(x); foot(); };
      R.inp=h('input',{type:'text',inputMode:'decimal',autocomplete:'off',placeholder:lenU(),'aria-label':(yd()?T('Γιάρδες που χάθηκαν από ','Yards lost from '):T('Μέτρα που χάθηκαν από ','Metres lost from '))+nm,oninput:function(){ rd(false); },onchange:function(){ rd(true); }});
      R.dk=h('button',{type:'button',class:'chip sm tkdk','aria-pressed':'false',text:T('Δεν ξέρω','Don’t know'),onclick:function(){ var s2=sel[x.id]; s2.dk=!s2.dk; s2.cut=false; if(s2.dk){ s2.m=0; R.inp.value=''; } upd(x); foot(); }});
      R.q=h('div',{class:'tkq len'},h('span',{text:yd()?T('Πόσες γιάρδες;','How many yards?'):T('Πόσα μέτρα;','How many metres?')}),R.inp,R.dk,R.qof); }
    else { if(!(q==null||q>=2)){ aria(x); return; } /* ×1 και ×0: μόνο ✓ */
      R.num=h('input',{type:'text',inputMode:'numeric',autocomplete:'off',value:'1','aria-label':T('Πόσα ','How many ')+nm+T(' χάθηκαν',' were lost'),onfocus:function(){ try{ R.num.select(); }catch(e){} },
        oninput:function(){ var s2=sel[x.id], n=parseInt(R.num.value,10); if(s2&&n>0){ s2.n=Math.min(maxOf(x),n); upd(x); foot(); } },
        onchange:function(){ var s2=sel[x.id]; if(!s2) return; var raw=String(R.num.value).trim(), n=parseInt(raw,10); if(raw==='') n=1; if(n===0){ off(x); return; } if(!(n>0)) n=1; s2.cut=n>maxOf(x); s2.n=Math.min(maxOf(x),n); R.num.value=String(s2.n); upd(x); foot(); }});
      R.bm=h('button',{type:'button',class:'qb',text:'−',onclick:function(){ var s2=sel[x.id]; if(s2.n<=1){ off(x); return; } s2.cut=false; s2.n--; R.num.value=String(s2.n); upd(x); foot(); }});
      R.bp=h('button',{type:'button',class:'qb',text:'+',onclick:function(){ var s2=sel[x.id]; if(s2.n>=maxOf(x)) return; s2.n++; R.num.value=String(s2.n); upd(x); foot(); }});
      R.q=h('div',{class:'tkq'},h('span',{text:T('Πόσα έχασες;','How many lost?')}),R.bm,R.num,R.bp,R.qof); }
    R.li.append(R.q); upd(x); }
  function fresh(x){ var y=tkRec(x.id), R=rows[x.id]; if(y) Object.keys(y).forEach(function(k){ x[k]=y[k]; }); R.tx.replaceChild(subEl(x),R.tx.lastChild); if(R.q){ R.q.remove(); R.q=null; } var s=sel[x.id]; if(s&&!isLen(x)) s.n=Math.max(1,Math.min(maxOf(x),s.n)); paint(x); }
  function filt(){ heads.forEach(function(g){ var n=0; g.ids.forEach(function(id){ var hid=only&&!sel[id]; rows[id].li.hidden=hid; if(!hid) n++; }); g.el.hidden=!n; }); }
  var cur=null; all.forEach(function(x){ var key=inBox(x)?'box':x.type; if(!cur||cur.key!==key){ cur={key:key,ids:[],el:h('li',{class:'tkl2h',role:'presentation',text:key==='box'?T('Στην έξοδο','On this trip'):GT[x.type]})}; heads.push(cur); list.append(cur.el); } cur.ids.push(x.id);
    var li=h('li',{class:'tkr'+(inBox(x)?' inbox':'')}), R=rows[x.id]={li:li,x:x,q:null}, tx=h('span',{class:'tkrt'},h('b',{text:x.name||''})); tx.append(subEl(x)); R.tx=tx;
    R.btn=h('button',{type:'button',class:'tkrb','aria-pressed':'false',onclick:function(){ if(sel[x.id]){ off(x); return; } sel[x.id]=isLen(x)?{m:0,dk:false}:{n:1}; paint(x); foot(); }},art(x),tx,h('span',{class:'tkck','aria-hidden':'true',text:'✓'}));
    li.append(R.btn); list.append(li); aria(x); });
  /* κάτω μπάρα: σύνοψη · αιτία (μία σειρά που κυλά) · υπόδειξη · «Αποθήκευση» πάντα ορατή */
  var sumT=h('span',null), sumE=h('em',null), sum=h('button',{class:'tklsum',type:'button',hidden:true,onclick:function(){ only=!only; filt(); foot(); try{ sh.el.querySelector('.body').scrollTop=0; }catch(e){} }},sumT,sumE);
  var WHY=[['bottom',T('Σκάλωσε','Snagged')],['cut',T('Έσπασε','Broke off')],['fish',T('Το πήρε ψάρι','Fish took it')],['water',T('Έπεσε στο νερό','Fell overboard')],['other',T('Άλλο','Other')]], wb=h('div',{class:'tklwhy',role:'group','aria-label':T('Αιτία (προαιρετικά)','Reason (optional)'),hidden:true});
  WHY.forEach(function(w){ var c=h('button',{type:'button',class:'chip sm','aria-pressed':'false',text:w[1],onclick:function(){ why=why===w[0]?'':w[0]; [].forEach.call(wb.children,function(z,j){ z.setAttribute('aria-pressed',String(WHY[j][0]===why)); }); }}); wb.append(c); });
  var hint=h('p',{class:'hint',role:'status',text:T('Πάτησε ό,τι έχασες','Tap what you lost')}), sv=h('button',{class:'btn pri full tklsv',type:'button',text:T('Αποθήκευση','Save'),disabled:true}), footEl=h('div',{class:'tklfoot'},sum,wb,hint,sv);
  function picked(){ return all.filter(function(x){ return sel[x.id]; }); }
  function foot(warn){ var a=picked(); sum.hidden=wb.hidden=!a.length; hint.classList.toggle('warn',!!warn);
    if(!a.length){ if(only){ only=false; filt(); } sv.disabled=true; hint.hidden=false; hint.textContent=T('Πάτησε ό,τι έχασες','Tap what you lost'); return; }
    sumT.textContent=lab(a[0])+(a.length>1?' · +'+(a.length-1)+T(' ακόμη',' more'):''); sumE.textContent=only?T('Δείξε όλα','Show all'):T('Μόνο αυτά','Only these');
    var need=a.filter(function(x){ return x.type==='line'&&!sel[x.id].m&&!sel[x.id].dk; }); sv.disabled=!!need.length; /* Ε-β: κύριο νήμα = μέτρα ή «Δεν ξέρω» */
    if(warn){ hint.hidden=false; hint.textContent=warn; } else { hint.hidden=!need.length; if(need.length) hint.textContent=T('Γράψε μέτρα ή πάτα «Δεν ξέρω» για το ','Enter metres or tap «Don’t know» for ')+lossFull(need[0]); } }
  /* με ανοιχτό πληκτρολόγιο μένει μόνο η «Αποθήκευση» και η γραμμή έρχεται στην οθόνη */
  var kbT=null; list.addEventListener('focusin',function(e){ if(!e.target||e.target.tagName!=='INPUT') return; clearTimeout(kbT); footEl.classList.add('kb'); var li=e.target.closest('.tkr'); setTimeout(function(){ try{ li.scrollIntoView({block:'center'}); }catch(z){} },300); });
  list.addEventListener('focusout',function(e){ if(!e.target||e.target.tagName!=='INPUT') return; clearTimeout(kbT); kbT=setTimeout(function(){ footEl.classList.remove('kb'); },250); });
  var saving=false; sv.addEventListener('click',function(){ var a=picked(); if(!a.length||saving||sv.disabled) return;
    /* σημείο 9: αν το απόθεμα άλλαξε όσο ήταν ανοιχτό το φύλλο, όχι σιωπηλό κόψιμο· το φύλλο μένει για διόρθωση */
    var chg=function(x,want,have){ fresh(x); filt(); foot(T('Δήλωσες ','You entered ')+want+T(' · έχεις ',' · you have ')+have+' · '+lossFull(x)); try{ rows[x.id].li.scrollIntoView({block:'center'}); }catch(z){} };
    for(var i=0;i<a.length;i++){ var x0=a[i], y0=tkRec(x0.id), hv=y0?haveOf(y0):null, was=rows[x0.id].hv; if(!y0){ foot(lossFull(x0)+T(': διαγράφηκε από άλλη συσκευή. Ξεπάτησέ το.',': deleted on another device. Deselect it.')); return; } if(isLen(x0)){ var sm=sel[x0.id].m; if(y0&&sm&&hv!=null&&was!=null&&hv!==was&&sm>hv){ sel[x0.id].m=0; chg(x0,lenShow(sm)+' '+lenU(),lenShow(hv)+' '+lenU()); return; } continue; } if(y0&&hv!=null&&was!=null&&hv!==was&&sel[x0.id].n>hv){ chg(x0,sel[x0.id].n,hv); return; } }
    saving=true; /* διπλό πάτημα = μία εγγραφή */
    var pos=null; if(live){ var f=B.trip.fix&&B.trip.fix(), pf=posFor(null,null,f); if(pf.p) pos={lat:pf.p.lat,lon:pf.p.lon,old:pf.q==='old'}; }
    var r=lossDo(a.map(function(x){ var s=sel[x.id]; return isLen(x)?{id:x.id,m:s.dk?0:s.m}:{id:x.id,n:s.n}; }),{trip:o.trip||null,why:why,pos:pos});
    if(!r.ok){ saving=false; if(r.err==='changed'&&byId[r.id]) chg(byId[r.id],r.want,r.have); else B.toast(r.err==='notrip'?T('Η έξοδος τελείωσε. Γράψ’ το από το Ημερολόγιο › έξοδος › «+ Έχασα εξοπλισμό».','The trip has ended. Add it from Logbook › trip › «+ Lost tackle».'):T('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.','Not saved. Try again.'),7000); return; }
    var e=r.e, msg=lossMsg(e,r.left); try{ sh.close(true); }catch(x){} B.emit('store','alkyon-tackle'); B.emit('trip');
    try{ navigator.vibrate&&navigator.vibrate(25); }catch(x){}
    B.toast(msg.text,9000,{label:T('Αναίρεση','Undo'),fn:function(){ var u=lossUndo(e.lid,o.trip||null); if(u.err==='sync') B.toast(T('Συγχρόνισε και ξαναδοκίμασε.','Sync and try again.'),5000); else if(u.err==='fail') B.toast(T('Η αναίρεση δεν γράφτηκε. Ξαναδοκίμασε από το Ημερολόγιο › έξοδος › ✕.','The undo was not saved. Try again from Logbook › trip › ✕.'),7000); else { var hm=lossHeld(u); if(hm) B.toast(hm,9000); } B.emit('store','alkyon-tackle'); B.emit('trip'); }});
    try{ var ts=document.querySelector('.toast>span'); if(ts&&msg.parts.length>1){ ts.style.whiteSpace='pre-line'; ts.style.display='block'; } }catch(x){} /* ένα κομμάτι ανά γραμμή */
    done(); });
  body.append(h('p',{class:'sub tklintro',text:T('Αφαιρείται από την ποσότητα. Δεν μετρά ως ψάρι.','It comes off the count. It does not count as a catch.')}),list);
  try{ Promise.resolve().then(function(){ if(sh&&sh.el){ sh.el.classList.add('tklsheet'); sh.el.append(footEl); } }); }catch(e){}
  sh=B.sheet({title:T('Έχασα εξοπλισμό','Lost tackle'),body:body,onclose:done}); };
B.biteForm=function(edit,opt){
  try{ var oT=document.querySelector('.ncsaved'); if(oT) oT.remove(); }catch(x){} /* nc261: το μήνυμα της προηγούμενης αποθήκευσης δεν μένει πάνω από νέα φόρμα */
  if(opt&&!edit&&!opt.trip&&!opt.past){ var otr=(opt.resume&&opt.resume.trip)||(opt.same&&opt.same.trip)||null; if(otr) opt=Object.assign({},opt,{trip:otr}); } /* nc261: ίδια έξοδος για «+ Ίδιο», «Αναίρεση» και επαναφορά */
  try{ var dO=ls.get('alkyon-bf-draft',null); if(dO&&dO.open){ dO.open=0; ls.set('alkyon-bf-draft',dO); } }catch(x){} var formT=Date.now(), saving=false, failOnce=false, lossId=null;
  var dep0=null;
  /* m-past-fish: ψάρι σε έξοδο που τελείωσε. PT = η έξοδος, pM = '' δεν διάλεξες ακόμη · 'h' περίπου · 'none' άγνωστη · 'exact' */
  if(!edit&&opt&&!opt.past&&opt.resume&&opt.resume.past) opt=Object.assign({},opt,{past:opt.resume.past});
  var PF1=B.pastFish, PT=!PF1?null:!edit&&opt&&opt.past?B.tripFish.find(opt.past.id):edit&&edit.tq?B.tripFish.find(edit.trip):null, pM=edit?edit.tq||'':'', pSet=false, pAp=false, pHm='';
  if(PT&&!edit){ var pa0=PF1.posAt(PT,PT.startMs,'exact')||{}; opt=Object.assign({},opt,{trip:null,at:opt.past.at||opt.at||(typeof pa0.lat==='number'?{lat:pa0.lat,lon:pa0.lon}:undefined)}); }
  var trip0=null; if(!PT) try{ var sf00=ls.get('alkyon-safe',{})||{}; if(!edit&&sf00.active&&sf00.id) trip0=sf00.id; }catch(x){}
  var S=st(), all=S.bites(), e=edit||null, photos=[], phId=new Map(), phDirty=false, prof=e?(e.prof||'boat'):PT?(PT.prof||'boat'):B.prof(), gearIt=opt&&opt.gear||(e&&e.gear&&B.gearOf?B.gearOf(e.gear):null);
  var miss=h('input',{type:'checkbox',checked:!!(e?e.miss:opt&&opt.miss)});
  /* εξοπλισμός */
  var tkItems=tackleFor(prof), tkSel=e?(e.tk||[]).slice():lastTk(prof), tkBox=h('div',{class:'tkchips nosub'}), tkDet=h('div',{class:'tkdet nosub'}), tkSug=h('small',{class:'wn tksug nosub'}); /* nc263: τα ονόματα του εξοπλισμού σου δεν μεταφράζονται κομμάτι-κομμάτι */
  /* with-what 1.14.206 (Κ1.23, Dinos 8/12 15:42 «Β»): «Με τι» = καρτέλες «Τεχνητό | Δόλωμα» με πλέγμα των δικών σου τεχνητών (εικόνες 3D)· η Τεχνική συμπληρώνεται από το είδος τεχνητού. Ίδια δεδομένα (rec.tk, bait, tech) */
  var wiLures=tkItems.filter(function(x){ return x.type==='lure'&&(!x.archived||!!(e&&e.tk&&e.tk.indexOf(x.id)>=0)); }), /* Φ2: τα αρχειοθετημένα τεχνητά όχι στο πλέγμα (μόνο αν τα έχει ήδη αυτό το ψάρι) */ wiOn=wiLures.length>0&&prof!=='spear', wiGrid=null;
  var tkw=Object.assign({},e&&e.tkw||{}), tks=Object.assign({},e&&e.tks||{});
  /* v31z530: χαμένος εξοπλισμός (αγκίστρι, τεχνητό) στο ίδιο ψάρι, είτε το έπιασες είτε το έχασες: −1 από την ποσότητα */
  var tkLost=(e&&e.tkLost||[]).slice(), tkLostBox=h('div',{class:'tklost'});
  function drawLost(){ var sel={}; tkSel.forEach(function(id){ sel[id]=1; var x=tkItems.filter(function(y){ return y.id===id; })[0]; if(x&&x.type==='set') (x.members||[]).forEach(function(m){ sel[m]=1; }); });
    var c=tkItems.filter(function(x){ return (x.type==='hook'||x.type==='lure')&&(sel[x.id]||tkLost.indexOf(x.id)>=0)&&(x.qty!=null||tkLost.indexOf(x.id)>=0); });
    tkLost=tkLost.filter(function(id){ return c.some(function(x){ return x.id===id; })||!tkItems.some(function(y){ return y.id===id; }); }); /* nc251: χαμένο από άλλο ψάρεμα (π.χ. αλλαγή σε ψαροντούφεκο) μένει χαμένο */
    tkLostBox.replaceChildren(); tkLostBox.hidden=!c.length; if(!c.length) return;
    var cs=h('div',{class:'chips'}); c.forEach(function(x){ var on=tkLost.indexOf(x.id)>=0;
      cs.append(h('button',{type:'button',class:'chip sm tklchip','aria-pressed':String(on),text:(on?'✕ ':'')+(x.name||'')+(x.qty!=null?' · ×'+Math.max(0,tkNow(x)-(on&&!(e&&(e.tkLost||[]).indexOf(x.id)>=0)?1:0)):''),onclick:function(){ var i=tkLost.indexOf(x.id); if(i<0) tkLost.push(x.id); else tkLost.splice(i,1); drawLost(); }})); });
    tkLostBox.append(h('small',{class:'tklh',text:T('Έχασες κάτι; Πάτα ό,τι χάθηκε (−1 από την ποσότητα).','Lost any tackle? Tap what was lost (−1 from the count).')}),cs); }
  /* βάρος του τεχνητού και μέγεθος αγκιστριού που χρησιμοποίησες (ίδια πεδία με την κλασική: tkw, tks, tkh) */
  function drawDet(){ tkDet.replaceChildren(); var W=B.tackleW||function(g){ return g+' g'; };
    tkItems.forEach(function(x){ if(tkSel.indexOf(x.id)<0) return; var opts=x.type==='lure'&&x.w&&x.w.length>1?x.w:x.type==='hook'&&x.sz&&x.sz.length>1?x.sz:null; if(!opts) return; var map=x.type==='lure'?tkw:tks;
      var row=h('div',{class:'tkchips'},h('small',{class:'tkdl',text:x.name+':'})); opts.forEach(function(v){ row.append(h('button',{type:'button',class:'chip sm','aria-pressed':String(map[x.id]===v),text:x.type==='lure'?W(v):String(v),onclick:function(){ if(map[x.id]===v) delete map[x.id]; else map[x.id]=v; drawDet(); }})); }); tkDet.append(row); }); }
  function sugTk(){ var G=window.TACKLE_GUIDE, la=(typeof latinOf==='function')?latinOf(sp.value):null, g=G&&la&&G[la]; tkSug.textContent=''; if(!g||prof==='spear') return;
    var wOk=function(x){ if(!(g.w&&g.w[1]>0)||!(x.w&&x.w.length)) return true; return x.w.some(function(v){ return +v>=g.w[0]*0.8&&+v<=g.w[1]*1.2; }); }; /* nc262: όχι τεχνητό εκτός βάρους */
    var hits=tkItems.filter(function(x){ return x.type==='lure'&&x.kind&&g.k.indexOf(x.kind)>=0&&wOk(x); }).slice(0,3).map(function(x){ return x.name; });
    tkSug.textContent='💡 '+(hits.length?T('Από τα δικά σου ταιριάζουν: ','From your tackle: ')+hits.join(', '):T('Συνήθως: ','Usually: ')+g.k.slice(0,3).map(B.tackleKind||String).join(', '))+(g.w&&g.w[1]>0?' · '+T('βάρος συνήθως ','usual weight ')+(B.tackleW?B.tackleW(g.w[0]).split(' ')[0]+'\u2060–\u2060'+B.tackleW(g.w[1]).replace(' ','\u00a0'):g.w[0]+'\u2060–\u2060'+g.w[1]+'\u00a0g'):''); }
  /* σετ πρώτα (συνήθως ψαρεύεις με σετ), τα υπόλοιπα ομαδοποιημένα σε «Άλλος εξοπλισμός» */
  var tkOpen=false;
  function memOf(x){ return (x.members||[]).filter(function(id){ return tkItems.some(function(y){ return y.id===id; }); }); }
  /* m-nc-sheet (Dinos 26/12 01:55): σετ με καλάμι ή μηχανή βγάζει κάθε άλλο καλάμι / μηχανή που ήταν σκέτο· το λέει, με «Αναίρεση» 10″ μέσα στο φύλλο (όχι toast: δεν σκεπάζει γραμμή, δεν παίρνει την εστίαση) */
  var tkOut=null, tkOutT=0;
  function tkOutNote(){ if(!tkOut||tkSel.join('|')!==tkOut.after){ tkOut=null; return null; } return h('div',{class:'tkout',role:'status'},h('span',{text:T('Βγήκε: ','Removed: ')+tkOut.names.join(', ')}),h('button',{type:'button',class:'btn sm',text:T('Αναίρεση','Undo'),onclick:function(){ if(tkOut&&tkSel.join('|')===tkOut.after) tkSel=tkOut.before.slice(); tkOut=null; clearTimeout(tkOutT); drawTk(); try{ if(hpNow) hpNow(); }catch(z){} var f0=tkBox.querySelector('.tkset'); if(f0) f0.focus({preventScroll:true}); }})); }
  function tkRodSwap(before,mem){ var own={}; tkItems.forEach(function(x){ if(mem.indexOf(x.id)>=0) own[x.type]=1; }); var RR=function(x){ return (x.type==='rod'&&own.rod)||(x.type==='reel'&&own.reel); }; /* ανά είδος: σετ μόνο με καλάμι δεν βγάζει τη μηχανή */
    var out=tkItems.filter(function(x){ return RR(x)&&mem.indexOf(x.id)<0&&tkSel.indexOf(x.id)>=0; }); if(!out.length) return; tkSel=tkSel.filter(function(id){ return !out.some(function(x){ return x.id===id; }); });
    tkOut={before:before,after:tkSel.join('|'),names:out.map(function(x){ return x.name||TYN[x.type]; })}; clearTimeout(tkOutT); tkOutT=setTimeout(function(){ tkOut=null; var n=tkBox.querySelector('.tkout'); if(n) n.remove(); },10000); }
  /* γκρι γραμμή: μόνο ό,τι δεν λέει ήδη ο τίτλος του σετ */
  function setSub(x,mem,byId){ var wd=function(t){ return ' '+nrmS(t).replace(/[^0-9a-zα-ω]+/g,' ').trim()+' '; }, ti=wd(x.name||''), nm=mem.map(function(id){ return byId[id]; }).filter(Boolean), pick=nm.filter(function(y){ return y.type!=='lure'; }); if(!pick.length) pick=nm;
    var tx=pick.map(function(y){ return y.name; }).filter(function(n){ return n&&ti.indexOf(wd(n))<0; }).join(' + ')||(nm.length?'':T('Χωρίς κομμάτια','No items')); return tx?h('small',{text:tx}):null; }
  function drawTk(){ drawDet(); if(wiGrid) wiDraw(); tkBox.replaceChildren(); if(!tkItems.length){ tkBox.append(h('small',{class:'wn',text:T('Δεν έχεις καταχωρίσει εξοπλισμό. Τον προσθέτεις στο Προφίλ › Εξοπλισμός.','You have not added any tackle. Add it in Profile › Tackle.')})); return; }
    var sets=tkItems.filter(function(x){ return x.type==='set'; }), rest=tkItems.filter(function(x){ return x.type!=='set'&&!(wiOn&&x.type==='lure'); }), byId={}; tkItems.forEach(function(x){ byId[x.id]=x; });
    function tog(id,on){ var i=tkSel.indexOf(id); if(on&&i<0) tkSel.push(id); if(!on&&i>=0) tkSel.splice(i,1); }
    if(sets.length){ var sg=h('div',{class:'tksets'}); sets.forEach(function(x){ var on=tkSel.indexOf(x.id)>=0, mem=memOf(x);
        sg.append(h('button',{type:'button',class:'tkset'+(on?' on':''),'aria-pressed':String(on),onclick:function(){ var v=!on, bef=tkSel.slice(); if(v) sets.forEach(function(o){ if(o.id===x.id||tkSel.indexOf(o.id)<0) return; tog(o.id,false); memOf(o).forEach(function(id){ if(mem.indexOf(id)<0) tog(id,false); }); }); /* nc261 (Dinos 12/12 20:26): ένα σετ τη φορά */ tog(x.id,v); mem.forEach(function(id){ tog(id,v); }); if(v) tkRodSwap(bef,mem); drawTk(); try{ if(hpNow) hpNow(); }catch(z){} }},
          h('span',{class:'tkck',html:on?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''}),h('span',{class:'tx'},h('b',{text:x.name||T('Σετ','Set')}),setSub(x,mem,byId)))); });
      tkBox.append(sg); var on1=tkOutNote(); if(on1) tkBox.append(on1); }
    if(rest.length){ var nSel=rest.filter(function(x){ return tkSel.indexOf(x.id)>=0; }).length, more=h('details',{class:'tkmore',open:tkOpen||!sets.length});
      more.addEventListener('toggle',function(){ tkOpen=more.open; });
      more.append(h('summary',{text:(sets.length?T('Άλλος εξοπλισμός','Other tackle'):T('Εξοπλισμός','Tackle'))+(nSel?' · '+nSel+(nSel===1?T(' επιλεγμένο',' selected'):T(' επιλεγμένα',' selected')):'')}));
      var groups={}, order=[]; rest.forEach(function(x){ if(!groups[x.type]){ groups[x.type]=[]; order.push(x.type); } groups[x.type].push(x); });
      order.forEach(function(t){ var row=h('div',{class:'tkgrp'},h('small',{class:'tkgl',text:TYN[t]||t})), cs=h('div',{class:'chips'});
        groups[t].forEach(function(x){ var on=tkSel.indexOf(x.id)>=0; cs.append(h('button',{type:'button',class:'chip sm','aria-pressed':String(on),text:x.name||'',onclick:function(){ tog(x.id,!on); tkOpen=true; drawTk(); }})); });
        row.append(cs); more.append(row); });
      tkBox.append(more); } drawLost(); }
  drawTk();
  var sp=h('input',{type:'text',required:true,autocomplete:'off',autocapitalize:'sentences',enterkeyhint:'next',placeholder:T('π.χ. Λαβράκι','e.g. Sea bass')}), pickLa='';
  /* είδος: τα πιο πρόσφατα δικά σου ως κουμπιά, και προτάσεις καθώς γράφεις (όπως η κλασική) */
  var spSug=h('div',{class:'spsug',hidden:true}), spChips=h('div',{class:'chips qchips'}), baitChips=h('div',{class:'chips qchips'});
  function nrmS(x){ return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ς/g,'σ'); }
  /* όνομα είδους στη γλώσσα της εφαρμογής (τα αποθηκευμένα ονόματα μπορεί να είναι ελληνικά) */
  function dispSp(v,la){ if(!EN) return v; /* 1.14.49: πρώτα το ενιαίο όνομα (στη θάλασσα «Πέρκα» = Painted comber, όχι European perch από παλιό αποθηκευμένο λατινικό) */ try{ if(window.spLatin&&window.spLatin(v)) return window.spName(v); }catch(x){} var lw=(la||'').toLowerCase(), q=v.toLowerCase(), hit=null;
    (window.SPKB||[]).some(function(k){ if((lw&&(k.l||'').toLowerCase()===lw)||(k.n||'').toLowerCase()===q){ hit=k.en||null; return !!hit; } return false; });
    if(!hit) (window.SPECIES_DB||[]).some(function(r){ var el=String(r[0]||''); if((lw&&String(r[2]||'').toLowerCase()===lw)||el.toLowerCase().split('/').map(function(x){ return x.trim(); }).indexOf(q)>=0){ hit=r[1]||null; return !!hit; } return false; });
    return hit||(window.spName?window.spName(v):v); }
  var cyLoc=false; try{ cyLoc=!!(B.country&&B.country()==='cy'); }catch(x){} var SPI=null; function spIndex(){ if(SPI) return SPI; var seen={}; SPI=[];
    var ALS={'loligo vulgaris':'common squid calamari calamaro','dicentrarchus labrax':'sea bass seabass','sparus aurata':'sea bream seabream','octopus vulgaris':'common octopus','sepia officinalis':'common cuttlefish','epinephelus marginatus':'ορφος orfos'}; /* score-gate: ο ροφός μπήκε στο SPKB· το κυπριακό «ορφός» να βρίσκεται ακόμα */ /* nc263: λέξεις που λένε οι ψαράδες */
    (window.SPKB||[]).forEach(function(k){ var la=(k.l||'').toLowerCase(); if(!la||seen[la]) return; seen[la]=1; SPI.push({n:EN&&k.en?k.en:(cyLoc&&la==='epinephelus marginatus'?'Ορφός':k.n),alt:EN?k.n:(k.en||''),la:k.l,all:ALS[la]||'',med:1}); }); /* 1.13.7: ροφός = «ορφός» στην Κύπρο */
    var byLa={}; SPI.forEach(function(x){ byLa[String(x.la).toLowerCase()]=x; }); (window.SPECIES_DB||[]).forEach(function(r){ var la=(r[2]||'').toLowerCase(); if(la&&seen[la]&&byLa[la]&&r[0]){ byLa[la].all=(byLa[la].all||'')+' '+String(r[0]).split('/').map(function(x){ return x.trim(); }).join(' '); } }); /* m-sp-names: είδη του SPKB βρίσκονται και με τα άλλα ονόματά τους («Σορκός» → Σαργός) */
    (window.SPECIES_DB||[]).forEach(function(r){ var la=(r[2]||'').toLowerCase(); if(!la||seen[la]) return; seen[la]=1; var parts=r[0]?String(r[0]).split('/').map(function(x){ return x.trim(); }):[], el=parts[0]||''; /* 1.13.7: ροφός = «ορφός» στην Κύπρο */ if(cyLoc&&parts.length>1&&/^Ορφ/.test(parts[1])) el=parts[1]; SPI.push({n:EN?(r[1]||el):(el||r[1]),alt:EN?el:(r[1]||''),la:r[2],all:parts.join(' ')+' '+({'illex coindetii':'flying squid','ommastrephidae':'flying squid'}[la]||'')+' '+(ALS[la]||'')}); }); /* nc256: λέξεις αναζήτησης */
    return SPI; }
  /* nc251 (Dinos 12/12): στην αναζήτηση, πριν γράψεις, λίστα με τα είδη σου (πιο συχνά πρώτα) και κοινά είδη, αντί για κενή οθόνη */
  var COMMONL=['Cyprinus carpio','Micropterus nigricans','Perca fluviatilis','Oncorhynchus mykiss','Salmo trutta','Silurus glanis','Oreochromis niloticus','Carassius carassius']; /* nc260: λίμνη */
  var COMMON=['Loligo vulgaris','Sparus aurata','Diplodus sargus','Dentex dentex','Sepia officinalis','Octopus vulgaris','Epinephelus marginatus','Dicentrarchus labrax','Todarodes sagittatus','Seriola dumerili','Siganus rivulatus','Pagrus pagrus'];
  function medHere(){ try{ var p=pos||B.lastPos(); if(!p) return true; if(window.regionAt) return window.regionAt(p.lat,p.lon)==='m'; return p.lat>30&&p.lat<46&&p.lon>-6&&p.lon<36.5; }catch(x){ return true; } } /* nc262: «Συχνά είδη» της Μεσογείου μόνο στη Μεσόγειο */
  function topSug(){ var cnt={}, out=[], seen={}; all.forEach(function(b){ if(famOf(b.prof||'boat')!==famOf(prof)) return; var la=b.latin||latinOf(b.species||'')||''; if(la) cnt[la]=(cnt[la]||0)+(+b.cnt||1); }); /* nc260: μόνο από το ίδιο ψάρεμα */
    var idx=spIndex(), byLa={}; idx.forEach(function(x){ if(x.la&&!byLa[x.la]) byLa[x.la]=x; });
    Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a]; }).concat(prof==='lake'?COMMONL:medHere()?COMMON:[]).forEach(function(la){ if(out.length>=10||seen[la]||!byLa[la]) return; seen[la]=1; out.push(byLa[la]); });
    spSug.replaceChildren(h('p',{class:'sughd',text:T('Συχνά είδη · ή γράψε 2 γράμματα','Frequent species · or type 2 letters')}));
    out.forEach(function(x){ var img=window.spImg?window.spImg(x.la):''; spSug.append(h('button',{type:'button',class:'sugi',onmousedown:function(ev){ ev.preventDefault(); },onclick:function(){ sp.value=x.n; pickLa=x.la; spSug.hidden=true; law(); sugTk(); }},h('b',{text:x.n}),h('small',{text:(cnt[x.la]?T('έπιασες ','you caught ')+cnt[x.la]+' · ':'')+x.la}))); });
    spSug.hidden=!out.length; }
  function showSug(){ var q=nrmS(sp.value.trim()); spSug.replaceChildren(); if(q.length<2){ if(form&&form.classList.contains('ncsrch')) topSug(); else spSug.hidden=true; return; }
    var q0=q.replace(/\s+/g,''), ws=function(t){ t=nrmS(t); return (' '+t).indexOf(' '+q)>=0||(' '+t.replace(/[-\/(),]/g,' ')).indexOf(' '+q)>=0; }, has=function(t){ t=nrmS(t); return q.length<=3?ws(t):(t.indexOf(q)>=0||t.replace(/\s+/g,'').indexOf(q0)>=0); };
    var a=spIndex().filter(function(x){ return has(x.n)||has(x.alt)||has(x.all)||has(x.la); }).sort(function(x,y){ var rk=function(z){ return nrmS(z.n).indexOf(q)===0?0:(ws(z.n)||ws(z.all||''))?1:2; }, md=medHere(); return (rk(x)-rk(y))||(md?(y.med||0)-(x.med||0):0); }).slice(0,7); /* nc263: στη Μεσόγειο πρώτα τα δικά της είδη (sea b → λαβράκι) */ /* nc262: «sea bass» με κενό, «cod» μόνο από αρχή λέξης */
    a.forEach(function(x){ spSug.append(h('button',{type:'button',class:'sugi',onmousedown:function(ev){ ev.preventDefault(); },onclick:function(){ sp.value=x.n; pickLa=x.la; spSug.hidden=true; law(); sugTk(); }},h('b',{text:x.n}),h('small',{text:(x.alt&&!EN?x.alt+' · ':'')+x.la}))); });
    spSug.hidden=!a.length; } /* nc262: στα αγγλικά χωρίς ελληνικό δεύτερο όνομα */
  /* v31z521: όταν γράφεις, το πεδίο ανεβαίνει στην κορυφή, ώστε οι προτάσεις να μην κρύβονται πίσω από το πληκτρολόγιο */
  function lift(){ if(form&&form.classList.contains('ncsrch')){ try{ var bdy=sp.closest('.sheet>.body'); if(bdy) bdy.scrollTop=0; }catch(x){} return; } var sc=sp.closest('.sheet .sbody, .sheet .body, .sheet')||null; try{ var fld=sp.closest('.fld')||sp; var box=fld.closest('.sbody,.shb,.sheet-body')||fld.parentNode; var r=fld.getBoundingClientRect(), vv=window.visualViewport, vh=vv?vv.height:window.innerHeight; if(r.top>110||r.bottom+180>vh) fld.scrollIntoView({block:'start',behavior:'smooth'}); }catch(e){} }
  sp.addEventListener('focus',function(){ setTimeout(lift,300); });
  sp.addEventListener('input',function(){ pickLa=''; showSug(); if(!spSug.hidden) lift(); }); sp.addEventListener('blur',function(){ setTimeout(function(){ spSug.hidden=true; },150); });
  function chipsDraw(){ spChips.replaceChildren(); baitChips.replaceChildren(); var fm=famOf(prof), mine=all.filter(function(b){ return famOf(b.prof||'boat')===fm; }).sort(function(a,b){ return (String(b.date||'')+String(b.time||'')).localeCompare(String(a.date||'')+String(a.time||'')); }), seen={}, n=0, sb={}, nb=0;
    /* quicklog 2γ: σε νέο ψάρι, πρώτα οι στόχοι της εξόδου και ο στόχος της Πρόγνωσης (και για νέο χρήστη χωρίς ιστορικό) */
    if(!e&&B.qlFirst) B.qlFirst(prof).forEach(function(x){ var vk=window.spKey?window.spKey(x.n):x.n; if(seen[vk]||n>=6) return; seen[vk]=1; n++; var dv=dispSp(x.n,x.la); spChips.append(h('button',{type:'button',class:'chip sm qltg',text:dv,onclick:function(){ sp.value=dv; pickLa=x.la||latinOf(x.n)||''; spSug.hidden=true; law(); sugTk(); }})); });
    mine.forEach(function(b){ var v=(b.species||'').trim(), vk=v&&window.spKey?window.spKey(v):v; if(v&&!seen[vk]&&n<6){ seen[vk]=1; n++; var dv=dispSp(v,b.latin); spChips.append(h('button',{type:'button',class:'chip sm',text:dv,onclick:function(){ sp.value=dv; pickLa=b.latin||latinOf(v)||''; spSug.hidden=true; law(); sugTk(); }})); }
      var w=(b.bait||'').trim(); if(w&&!sb[w]&&nb<6){ sb[w]=1; nb++; baitChips.append(h('button',{type:'button',class:'chip sm',data:{v:w},text:w,onclick:function(){ bait.value=w; }})); } });
    /* 1.12.14: και τα συνηθισμένα δολώματα (θάλασσα / λίμνη), ώστε να μη γράφεις κάθε φορά: πρώτα τα δικά σου, μετά αυτά, ως 8 */
    if(fm!=='spear') commonBaits(fm).forEach(function(w){ if(nb>=8||sb[w]||Object.keys(sb).some(function(k){ return k.toLowerCase()===w.toLowerCase(); })) return; sb[w]=1; nb++; baitChips.append(h('button',{type:'button',class:'chip sm cb',data:{v:w},text:w,onclick:function(){ bait.value=w; }})); });
    spChips.hidden=!n; baitChips.hidden=!nb; } chipsDraw(); /* nc260: ξαναφτιάχνεται όταν αλλάζει θάλασσα↔λίμνη↔ψαροντούφεκο */
  var many=h('input',{type:'checkbox'}), cnt=h('input',{type:'number',min:'2',max:'999',inputmode:'numeric',placeholder:'2'});
  var techCol=null, lenFld=null, baitCol=null, depFld=null, visFld=null; /* forms-1202 */
  var kg=h('input',{type:'number',step:'0.01',min:'0',inputmode:'decimal',placeholder:'0,0'}), len=h('input',{type:'number',step:'0.5',min:'0',inputmode:'decimal',placeholder:'cm'}), dep=h('input',{type:'number',step:'0.5',min:'0',inputmode:'decimal',placeholder:window.AlkyonUnits&&AlkyonUnits.depthUnit?AlkyonUnits.depthUnit():'m'});
  /* ψαροντούφεκο: ορατότητα που είδες (μαθαίνει την εκτίμηση της Πρόγνωσης) */
  var vis=h('input',{type:'number',step:'1',min:'0',max:'60',inputmode:'numeric',placeholder:'m'});
  var snk=h('input',{type:'number',step:'5',min:'0',inputmode:'numeric',placeholder:'g'}), snkFld=null; /* nc250: βαρίδι (g), νέο ΠΡΟΑΙΡΕΤΙΚΟ πεδίο rec.snk */
  var when=h('input',{type:'datetime-local',value:nowLocal()});
  var bait=h('input',{type:'text',list:'bfBait',autocomplete:'off'}), tech=h('input',{type:'text',list:'bfTech',autocomplete:'off'});
  var notes=h('textarea',{rows:'2'}), rel=h('input',{type:'checkbox'}), priv=h('input',{type:'checkbox'});
  /* m-fishctx-data: νέο ψάρι από εργαλείο (ή ενώ ανεβαίνει εργαλείο) → «Ιδιωτικό» τσεκαρισμένο από προεπιλογή· ό,τι αλλάξεις εσύ μένει */
  var privTouched=false, privAuto=false; priv.addEventListener('change',function(){ privTouched=true; });
  function privDef(){ if(edit) return; privTouched=false; privAuto=!!((opt&&opt.gear)||(B.gearHauling&&B.gearHauling())||(B.tripGear&&B.tripGear.priv&&!(opt&&opt.at)&&B.tripGear.priv())); priv.checked=privAuto; }
  privDef();
  var where=h('select',{class:'select'}), whereNote=h('small',{class:'wn'});
  var pos=null;
  where.append(h('option',{value:'gps',text:T('Η θέση μου τώρα (GPS)','My position now (GPS)')}));
  if(e&&typeof e.lat==='number') where.append(h('option',{value:'keep',text:T('Όπως ήταν','As it was')+(e.place?': '+e.place:'')}));
  if(!e&&opt&&opt.at) where.append(h('option',{value:'at',text:T('Το σημείο που διάλεξες στον χάρτη','The point you picked on the map')}));
  where.append(h('option',{value:'coord',text:'📍 '+T('Συντεταγμένες ή στον χάρτη…','Coordinates or on the map…')}));
  where.append(h('option',{value:'none',text:T('Χωρίς θέση','No position')}));
  S.raw('spots').filter(function(x){ return typeof x.lat==='number'; }).forEach(function(x){ where.append(h('option',{value:'s:'+x.id,text:'★ '+(x.name||T('Σημείο','Spot'))})); });
  if(e) where.value=typeof e.lat==='number'?'keep':'none';
  function locNow(){ locP=locNow0(); return locP; } /* nc263: κάθε νέα αναζήτηση θέσης είναι αυτή που περιμένει η αποθήκευση */
  function locNow0(){ whereNote.textContent=T('Βρίσκω τη θέση σου…','Finding your position…'); return B.locate(8000).then(function(p){ pos=p; if(!p){ whereNote.textContent=T('Δεν βρέθηκε θέση. Διάλεξε σημείο ή «Να μη γραφτεί θέση».','No position found. Pick a spot or “Don’t save location”.'); return; }
    var ns=nearSpot(p.lat,p.lon); whereNote.textContent=ns?T('Κοντά στο σημείο σου «','Near your spot “')+ns.name+T('». Θα αποθηκευτεί εκεί.','”. It will be saved there.'):fmtLL(p.lat,p.lon); try{ paintW(); }catch(x){} }); }
  /* v31z521: θέση με συντεταγμένες ή διαλέγοντας στον χάρτη, όπως στην κλασική */
  var cwrap=h('div',{class:'cpwrap',hidden:true}), cbx=null; var cwT=0; cwrap.addEventListener('input',function(){ clearTimeout(cwT); cwT=setTimeout(function(){ try{ paintW(); }catch(x){} },500); }); cwrap.addEventListener('change',function(){ try{ paintW(); }catch(x){} });
  function showCoord(pp){ if(!cbx&&B.coordBox){ var p0=pp||((e&&typeof e.lat==='number')?{lat:e.lat,lon:e.lon}:(opt&&opt.at)||pos||B.lastPos()); cbx=B.coordBox(p0?p0.lat:undefined,p0?p0.lon:undefined,{noPos:true}); /* nc251: το «Η θέση μου» είναι ίδιο με το «Εδώ» */ cwrap.append(cbx.el); } cwrap.hidden=false; }
  where.addEventListener('change',function(){ cwrap.hidden=where.value!=='coord'; if(where.value==='gps') locNow(); else if(where.value==='coord'){ whereNote.textContent=''; showCoord(); } else whereNote.textContent=''; });
  if(!e&&opt&&opt.at){ where.value='at'; whereNote.textContent=window.AlkyonCoord?AlkyonCoord.fmt(opt.at.lat,opt.at.lon):opt.at.lat.toFixed(5)+', '+opt.at.lon.toFixed(5); }
  /* 1.9.43: «Πού» πιο εύκολο: τρία μεγάλα κουμπιά (Εδώ / Στον χάρτη / Σημείο μου), μεγάλος χάρτης σε όλη την οθόνη για να το διαλέξεις,
     και οι συντεταγμένες μόνο αν τις ζητήσεις. Ο αποθηκευμένος τρόπος (where.value) μένει ο ίδιος. */
  var wSum=h('div',{class:'wps'}), wBtns={};
  function curLL(){ var v=where.value, g=null;
    if(v==='gps') g=pos; else if(v==='coord') g=cbx&&cbx.get(); else if(v.slice(0,2)==='s:') g=S.get('spots',v.slice(2)); else if(v==='keep') g=e; else if(v==='at') g=opt&&opt.at;
    return g&&typeof g.lat==='number'&&typeof g.lon==='number'&&isFinite(g.lat)&&isFinite(g.lon)?{lat:g.lat,lon:g.lon}:null; }
  function fmtLL(a,b){ return window.AlkyonCoord&&AlkyonCoord.fmt?AlkyonCoord.fmt(a,b):a.toFixed(5)+', '+b.toFixed(5); }
  function setW(v,fromMap){ where.value=v; where.dispatchEvent(new Event('change')); if(fromMap) cwrap.hidden=true; paintW(); try{ wwPaint(); }catch(x){} }
  function paintW(){ var v=where.value, t='', sub='';
    if(v==='gps'){ t=T('Η θέση μου τώρα','My position now'); sub=whereNote.textContent; }
    else if(v==='coord'){ var g=cbx&&cbx.get(); t=g?fmtLL(g.lat,g.lon):T('Γράψε συντεταγμένες','Type coordinates'); var ns=g?nearSpot(g.lat,g.lon):null; sub=ns?T('Κοντά στο σημείο σου «','Near your spot “')+ns.name+'»':''; }
    else if(v.slice(0,2)==='s:'){ var sp0=S.get('spots',v.slice(2)); t='★ '+(sp0&&sp0.name||T('Σημείο','Spot')); sub=sp0?fmtLL(sp0.lat,sp0.lon):''; }
    else if(v==='keep'){ t=T('Όπως ήταν','As it was'); sub=e&&typeof e.lat==='number'?fmtLL(e.lat,e.lon):''; }
    else if(v==='at'){ t=PT&&!e?(pAp?T('≈ Σημείο εξόδου, κατά προσέγγιση','≈ Trip spot, approximate'):T('Από τη διαδρομή της εξόδου','From the trip track')):T('Το σημείο που διάλεξες στον χάρτη','The point you picked on the map'); sub=opt&&opt.at?fmtLL(opt.at.lat,opt.at.lon):''; }
    else { t=T('Χωρίς θέση','No position'); }
    /* 1.14.114: 📋 αντιγραφή των συντεταγμένων στη μορφή του χρήστη */
    var ll=curLL();
    wSum.replaceChildren(h('b',{text:t}),sub?h('small',{text:sub}):null,ll&&B.copyCoordBtn?B.copyCoordBtn(curLL):null);
    var k=v==='gps'?'gps':(v==='coord'&&cwrap.hidden)||v==='at'?'map':v.slice(0,2)==='s:'?'spot':v==='coord'?'type':v;
    Object.keys(wBtns).forEach(function(n){ wBtns[n].setAttribute('aria-pressed',String(n===k)); }); try{ depFollow(); }catch(x){} }
  var mapOv=null, phURLs=[]; function phFree(){ phURLs.forEach(function(u){ try{ URL.revokeObjectURL(u); }catch(x){} }); phURLs=[]; } /* nc263: απελευθέρωση των φωτογραφιών */
  function bigMap(){ var g0=(cbx&&cbx.get())||(where.value.slice(0,2)==='s:'&&S.get('spots',where.value.slice(2)))||pos||(e&&typeof e.lat==='number'?{lat:e.lat,lon:e.lon}:null)||(opt&&opt.at)||B.lastPos()||{lat:35.0,lon:33.2};
    var el=h('div',{class:'bpm'}), rd=h('b',{class:'bprd'}), ov, mm=null;
    function close(){ try{ mm&&mm.remove(); }catch(x){} ov.remove(); }
    ov=h('div',{class:'bpov',role:'dialog','aria-modal':'true','aria-label':T('Πού ήταν το ψάρι;','Where was the catch?')},el,h('i',{class:'bpx','aria-hidden':'true'}),
      h('div',{class:'bptop'},h('button',{type:'button',class:'iconbtn',html:B.iconSvg('close'),'aria-label':T('Κλείσιμο','Close'),onclick:close}),h('span',{text:T('Μετακίνησε τον χάρτη στο σημείο','Move the map to the spot')}),h('button',{type:'button',class:'iconbtn',html:B.iconSvg('gps'),'aria-label':T('Η θέση μου','My position'),onclick:function(){ B.locate(8000).then(function(p){ if(p&&mm) mm.setView([p.lat,p.lon],15); }); }})),
      h('div',{class:'bpbot'},rd,h('button',{type:'button',class:'btn pri full',text:T('Εδώ ήταν','It was here'),onclick:function(){ var c=mm&&mm.getCenter(); if(!c) return; var la=+c.lat.toFixed(5), lo=+c.lng.toFixed(5); if(!cbx){ showCoord({lat:la,lon:lo}); } cbx.set(la,lo); close(); setW('coord',true); }})));
    document.body.append(ov); mapOv=ov;
    (window.L?Promise.resolve():(B.leaflet?B.leaflet():Promise.resolve())).catch(function(){}).then(function(){ if(!window.L){ rd.textContent=T('Ο χάρτης δεν φόρτωσε.','The map did not load.'); return; }
      mm=L.map(el,{zoomControl:false,attributionControl:false}).setView([g0.lat,g0.lon],14);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19}).addTo(mm);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,opacity:.8}).addTo(mm);
      /* τα σημεία σου και τα προηγούμενα ψάρια, για να βρίσκεις γρήγορα πού ήσουν */
      S.raw('spots').forEach(function(x){ if(x.deleted||typeof x.lat!=='number') return; L.marker([x.lat,x.lon],{icon:L.divIcon({className:'bpspot',html:'<span>★ '+String(x.name||'').replace(/[<>&]/g,'')+'</span>',iconSize:null})}).on('click',function(){ mm.setView([x.lat,x.lon],Math.max(mm.getZoom(),15)); }).addTo(mm); });
      S.raw('bites').forEach(function(b){ if(b.deleted||typeof b.lat!=='number'||(e&&b.id===e.id)) return; L.circleMarker([b.lat,b.lon],{radius:4,color:'#fff',weight:1.5,fillColor:'#d4502b',fillOpacity:.9}).addTo(mm); });
      var upd=function(){ var c=mm.getCenter(); rd.textContent=fmtLL(c.lat,c.lng); }; mm.on('move',upd); upd(); setTimeout(function(){ mm.invalidateSize(); },120); }); }
  function spotPick(){ var me=pos||B.lastPos(), L0=S.raw('spots').filter(function(x){ return !x.deleted&&typeof x.lat==='number'; });
    if(!L0.length){ B.toast(T('Δεν έχεις αποθηκευμένα σημεία ακόμα. Διάλεξε «Στον χάρτη».','No saved spots yet. Choose “On the map”.')); return; }
    var D=function(x){ if(!me) return null; var R=Math.PI/180, dl=(x.lat-me.lat)*R, dn=(x.lon-me.lon)*R, y=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(me.lat*R)*Math.cos(x.lat*R)*Math.sin(dn/2)*Math.sin(dn/2); return 12742*Math.asin(Math.min(1,Math.sqrt(y))); };
    L0=L0.map(function(x){ return {x:x,d:D(x)}; }).sort(function(a,b){ return a.d!=null&&b.d!=null?a.d-b.d:String(a.x.name).localeCompare(String(b.x.name)); });
    var sh=B.sheet({title:T('Σημείο μου','My spot'),body:h('div',{class:'list'},L0.map(function(o){ return h('button',{type:'button',class:'li',onclick:function(){ sh.close(); setW('s:'+o.x.id); }},h('span',{class:'ic'},B.icon('pin')),h('span',{class:'tx'},h('b',{text:o.x.name||T('Σημείο','Spot')}),h('small',{text:(o.x.type||'')+(o.d!=null?(o.x.type?' · ':'')+(o.d<10?B.num(o.d,1):Math.round(o.d))+' km':'')})),B.icon('chev')); })),stack:true /* forms-1202 (Dinos 2/12): πάνω από τη φόρμα· πριν, το κλείσιμο από κώδικα έχανε τη φόρμα του ψαριού */}); }
  function wb(k,ic,t,fn){ return (wBtns[k]=h('button',{type:'button',class:'wpb','aria-pressed':'false',onclick:fn},h('i',{html:B.iconSvg(ic)}),h('span',{text:t}))); }
  var wPick=h('div',{class:'wpk'},
    h('div',{class:'wpbs'},wb('gps','gps',T('Εδώ','Here'),function(){ setW('gps'); }),wb('map','map',T('Στον χάρτη','On the map'),bigMap),wb('spot','pin',T('Σημείο μου','My spot'),spotPick)),
    wSum,
    h('div',{class:'wplinks'},h('button',{type:'button',class:'linkbtn',text:T('Γράψε συντεταγμένες','Type coordinates'),onclick:function(){ setW('coord'); showCoord(); cwrap.hidden=false; paintW(); }}),h('button',{type:'button',class:'linkbtn ncnopos',text:T('Να μη γραφτεί θέση','Don’t save location'),onclick:function(){ noPosU=true; setW('none'); }})));
  where.addEventListener('change',function(){ setTimeout(paintW,0); });
  var _ln=locNow; locNow=function(){ return _ln().then(function(){ paintW(); }); };
  setTimeout(paintW,0);
  var locP=!e&&!(opt&&opt.at)?locNow():Promise.resolve();
  /* φωτογραφίες */
  var phBox=h('div',{class:'phs'}), file=h('input',{type:'file',accept:'image/*',multiple:true,class:'vh'});
  var addPh=h('button',{type:'button',class:'phadd','aria-label':T('Προσθήκη φωτογραφίας','Add photo'),html:B.iconSvg('plus'),onclick:function(){ file.click(); }});
  function drawPh(){ phFree(); phBox.replaceChildren(); photos.forEach(function(b,i){ var u=URL.createObjectURL(b); phURLs.push(u); phBox.append(h('div',{class:'ph'},h('img',{src:u,alt:''}),h('button',{type:'button',class:'phx','aria-label':T('Αφαίρεση φωτογραφίας','Remove photo'),text:'✕',onclick:function(){ photos.splice(i,1); phDirty=true; drawPh(); }}))); }); phBox.append(addPh); }
  /* 1.14.16: το 📷 πάνω ανοίγει κατευθείαν την κάμερα· το «+» στις Φωτογραφίες ανοίγει τη συλλογή */
  var camTop=h('input',{type:'file',accept:'image/*',capture:'environment',class:'vh'});
  camTop.addEventListener('change',function(){ var fs=[].slice.call(camTop.files||[]); camTop.value=''; addFiles(fs); });
  file.addEventListener('change',function(){ var fs=[].slice.call(file.files||[]); file.value=''; addFiles(fs); });
  function addFiles(fs){ if(!fs.length) return; Promise.all(fs.map(function(f){ return S.resize(f).catch(function(){ return null; }); })).then(function(bl){ bl.filter(Boolean).forEach(function(b){ photos.push(b); }); phDirty=true; drawPh(); if(measNext&&photos.length){ measNext=false; setTimeout(function(){ measure(photos[photos.length-1]); },200); return; } if(aiBox&&aiBox.run&&!sp.value.trim()&&photos.length) setTimeout(function(){ aiBox.run(); },150); }); }
  drawPh();
  /* επεξεργασία: γέμισμα */
  if(e&&e.snk>0) snk.value=String(e.snk);
  setTimeout(function(){ dep0=String(dep.value); },0); /* nc251: τιμή βάθους όπως άνοιξε η επεξεργασία */
  if(e){ sp.value=e.species||''; if(+e.cnt>1){ many.checked=true; cnt.value=e.cnt; } kg.value=e.kg!=null?e.kg:''; len.value=e.len!=null?e.len:''; dep.value=e.depth!=null?(window.AlkyonUnits&&AlkyonUnits.depthOut?AlkyonUnits.depthOut(e.depth):e.depth):''; dep0=dep.value; vis.value=e.vis!=null?e.vis:'';
    when.value=(e.date||'')+'T'+(e.time||'12:00'); bait.value=e.bait||''; tech.value=techShow(e.tech||''); notes.value=e.notes||''; rel.checked=!!e.rel; priv.checked=!!e.priv;
    Promise.all(S.phKeys(e).map(function(k){ return S.Photos.get(k).catch(function(){ return null; }); })).then(function(bl){ var ids=S.phIds?S.phIds(e):[]; bl.forEach(function(b,i){ if(b&&ids[i]&&ids[i].charAt(0)!=='m') phId.set(b,ids[i]); }); /* m-ph-cover */ photos=bl.filter(Boolean).concat(photos); drawPh(); }); }
  var cntL0=e&&+e.cnt>1?+e.cnt:1; /* nc260: η εκτίμηση βάρους μένει εκτίμηση στην επεξεργασία */
  var cntRow=h('div',{class:'inl',hidden:!many.checked},field(T('Πόσα ψάρια','How many'),cnt));
  many.addEventListener('change',function(){ cntRow.hidden=!many.checked; if(many.checked) cnt.focus(); });
  var sizeRow=null, manyRow=null; miss.addEventListener('change',function(){ if(sizeRow) sizeRow.hidden=miss.checked; if(manyRow) manyRow.hidden=miss.checked; });
  /* σε ποια έξοδο ανήκει (αλλαγή εκ των υστέρων, όπως στην κλασική) */
  var tripSel=null, tsel=null;
  if(e){ var tk1=function(t){ return e.trip&&(t.sid===e.trip||t.id===e.trip)?e.trip:t.sid||t.id; }; /* m-past-fish: και οι παλιές έξοδοι, που δεν έχουν sid */ var trs=S.raw('trips').filter(function(t){ return !t.deleted&&!t.gear||t.sid&&!t.deleted; }).sort(function(a,b){ return (b.startMs||0)-(a.startMs||0); }).slice(0,40);
    tsel=h('select',{class:'select'}); tsel.append(h('option',{value:'',text:T('Καμία έξοδος','No trip')}));
    trs.forEach(function(t){ var d=t.startMs?(B.tzh?B.tzh.hm(t.startMs,B.tzh.tripTz(t,[])):B.pad(new Date(t.startMs).getHours())+':'+B.pad(new Date(t.startMs).getMinutes())):null; tsel.append(h('option',{value:tk1(t),text:(t.date||'')+(d?' '+d:'')+(t.spot?' · '+t.spot:'')})); });
    if(e.trip&&!trs.some(function(t){ return t.sid===e.trip||t.id===e.trip; })) tsel.append(h('option',{value:e.trip,text:T('Τρέχουσα / άλλη έξοδος','Current / other trip')}));
    tsel.value=e.trip||''; tripSel=field(T('Έξοδος','Trip'),tsel); }
  /* ελάχιστο νόμιμο μέγεθος και προειδοποιήσεις (ίδιοι κανόνες με την κλασική: rules.js, Τμήμα Αλιείας) */
  var lawNote=h('p',{class:'lawnote',hidden:true,role:'status'});
  /* 1.14.13: μήκος από φωτογραφία: πατάς τις δύο άκρες ενός γνωστού αντικειμένου (κάρτα, κουτάκι, χάρακας) και μετά μύτη–ουρά του ψαριού */
  var measNext=false, measBtn=h('button',{type:'button',class:'linkbtn measbtn',text:'📏 '+T('Μέτρηση μήκους με φωτογραφία','Measure length with a photo'),onclick:function(){ measGo(); }});
  function measGo(){ if(photos.length) measure(photos[photos.length-1]); else measCam(); }
  function measCam(){ B.camera({multiple:false,hint:T('Βάλε δίπλα στο ψάρι μια κάρτα (ή κουτάκι, χάρακα) και φωτογράφισε από πάνω','Put a card (or can, ruler) next to the fish and shoot from above'),onPhotos:measFiles,fallback:function(){ camIn.click(); }}); } /* 1.14.15: φαίνεται πάντα· χωρίς φωτογραφία ανοίγει κατευθείαν την κάμερα */
  var measBtn2=h('button',{type:'button',class:'linkbtn measbtn',text:measBtn.textContent,onclick:measGo}); /* 1.14.16: και στο τέλος, κάτω από τις φωτογραφίες */
  var camIn=h('input',{type:'file',accept:'image/*',capture:'environment',class:'vh'}), measSh=null;
  camIn.addEventListener('change',function(){ var fs=[].slice.call(camIn.files||[]); camIn.value=''; measFiles(fs); });
  function measFiles(fs){ var f=fs&&fs[0]; if(!f) return; S.resize(f).catch(function(){ return null; }).then(function(b){ if(!b) return; photos.push(b); phDirty=true; drawPh(); if(measSh){ try{ measSh.close(true); }catch(e){} measSh=null; } setTimeout(function(){ measure(b); },150); }); }
  function measure(blob){ if(!blob) return; var REFS=[[8.56,T('Κάρτα (τράπεζας / ταυτότητα), μακριά πλευρά','Card (bank / ID), long side')],[12.2,T('Κουτάκι αναψυκτικού 330 ml, ύψος','Soft-drink can 330 ml, height')],[30,T('Χάρακας 30 cm','30 cm ruler')],[0,T('Άλλο (γράψε cm)','Other (enter cm)')]];
    var ref=REFS[0][0], pts=[], img=new Image(), cv=h('canvas',{class:'meascv'}), info=h('p',{class:'sub meas-i'}), res=h('p',{class:'lawnote ok',hidden:true}), oth=h('input',{type:'number',class:'input',min:'1',step:'0.1',placeholder:'cm',hidden:true,style:'max-width:120px'});
    var sel=h('select',{class:'select'}); REFS.forEach(function(r,i){ sel.append(h('option',{value:String(i),text:r[1]})); });
    sel.addEventListener('change',function(){ var r=REFS[+sel.value]; ref=r[0]; oth.hidden=!!ref; pts=[]; paint(); }); oth.addEventListener('input',function(){ ref=+oth.value||0; paint(); });
    var use=h('button',{class:'btn pri full',type:'button',hidden:true,text:''}), again=h('button',{class:'btn',type:'button',text:T('Από την αρχή','Start over'),onclick:function(){ pts=[]; paint(); }});
    function d(a,b){ return Math.hypot(a[0]-b[0],a[1]-b[1]); }
    function paint(){ var c=cv.getContext('2d'); c.drawImage(img,0,0,cv.width,cv.height); var col=['#ffd23f','#ffd23f','#3ad17a','#3ad17a'];
      pts.forEach(function(p,i){ c.fillStyle=col[i]; c.strokeStyle='#000'; c.lineWidth=2; c.beginPath(); c.arc(p[0],p[1],Math.max(6,cv.width/90),0,6.283); c.fill(); c.stroke(); });
      [[0,1,'#ffd23f'],[2,3,'#3ad17a']].forEach(function(l){ if(pts[l[1]]){ c.strokeStyle=l[2]; c.lineWidth=Math.max(3,cv.width/250); c.beginPath(); c.moveTo(pts[l[0]][0],pts[l[0]][1]); c.lineTo(pts[l[1]][0],pts[l[1]][1]); c.stroke(); } });
      info.textContent=pts.length<2?T('1) Πάτα τις δύο άκρες του αντικειμένου αναφοράς (κίτρινο).','1) Tap both ends of the reference object (yellow).'):pts.length<4?T('2) Πάτα τη μύτη και την άκρη της ουράς του ψαριού (πράσινο).','2) Tap the nose and the tail tip of the fish (green).'):T('Έτοιμο. Για πιο σωστό αποτέλεσμα, το αντικείμενο να είναι δίπλα στο ψάρι και η φωτογραφία από πάνω.','Done. For best results the object should lie next to the fish, photo taken from above.');
      if(pts.length===4&&ref>0){ var L=Math.round(d(pts[2],pts[3])/d(pts[0],pts[1])*ref*10)/10; res.hidden=false; res.textContent='≈ '+B.num(L,1)+' cm'; use.hidden=false; use.textContent=T('Χρήση: ','Use: ')+B.num(L,1)+' cm'; use.onclick=function(){ len.value=String(Math.round(L)); try{ len.dispatchEvent(new Event('input')); }catch(e){} sh.close(); }; }
      else { res.hidden=true; use.hidden=true; } }
    cv.addEventListener('click',function(e){ if(pts.length>=4) return; var r=cv.getBoundingClientRect(); pts.push([(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]); paint(); });
    function load(b){ pts=[]; var u=URL.createObjectURL(b); img.onload=function(){ var W=Math.min(1200,img.naturalWidth), k=W/img.naturalWidth; cv.width=W; cv.height=Math.round(img.naturalHeight*k); paint(); URL.revokeObjectURL(u); }; img.src=u;
      [].forEach.call(strip.children,function(e){ e.classList.toggle('on',e._b===b); }); }
    /* 1.14.20: με πολλές φωτογραφίες διαλέγεις ποια θα μετρήσεις */
    var strip=h('div',{class:'measstrip',hidden:photos.length<2});
    photos.forEach(function(b){ var u2=URL.createObjectURL(b); phURLs.push(u2); var t=h('button',{type:'button',class:'measth','aria-label':T('Μέτρηση σε αυτή τη φωτογραφία','Measure on this photo')},h('img',{src:u2,alt:''})); t._b=b; t.addEventListener('click',function(){ load(b); }); strip.append(t); });
    load(blob);
    var cam=h('button',{class:'btn',type:'button',text:'📷 '+T('Νέα φωτογραφία','New photo'),onclick:function(){ measCam(); }});
    /* 1.14.15: stack: η φόρμα του ψαριού μένει από κάτω· πριν το κλείσιμο της μέτρησης έκλεινε και τη φόρμα και δεν αποθηκευόταν τίποτα */
    var sh=measSh=B.sheet({stack:true,title:T('Μήκος από φωτογραφία','Length from a photo'),onclose:function(){ if(measSh===sh) measSh=null; },body:h('div',{class:'bform'},strip,h('label',{class:'fld'},h('span',{text:T('Αντικείμενο αναφοράς στη φωτογραφία','Reference object in the photo')}),sel),oth,info,cv,res,use,h('div',{class:'row2'},again,cam))}); }
  var laMemo={}; function latinOf(name){ var k=String(name||'').trim().toLowerCase(); if(!k) return ''; var mk=prof+'|'+k; if(laMemo[mk]) return laMemo[mk]; var r=latinOfG(name,prof); if(r) laMemo[mk]=r; return r; } /* nc263: μία αναζήτηση ανά όνομα (ταχύτητα με πολλά ψάρια) */
  function minOf(la){ var M=window.MIN_SIZES||{}; if(!la) return 0; if(M[la]) return M[la]; var g=la.split(' ')[0]; if(g==='Chelon'||g==='Liza'||g==='Oedalechilus') return M['Mugil spp.']||0; return M[g+' spp.']||M[g+' sp.']||0; }
  /* worldwide (1.14.118, audit §2.1): οι κανόνες της φόρμας ισχύουν μόνο εκεί που τους ξέρουμε. Από τη θέση του ψαριού (αλλιώς τη χώρα του χρήστη):
     Κύπρος: ελάχιστα μεγέθη, τόνος/ξιφίας, καρχαρίες/σαλάχια. Ελλάδα: μόνο τα ελάχιστα μεγέθη της ΕΕ (Μεσόγειος). Αλλού: μόνο «έλεγξε τους τοπικούς κανόνες»,
     χωρίς προειδοποίηση και χωρίς αυτόματο «Το άφησα ελεύθερο». Ο τοξικός λαγοκέφαλος μένει παντού. */
  function lobR(la){ try{ var g=null; try{ g=curLL(); }catch(x){} var cc=g&&B.countryAt?B.countryAt(g.lat,g.lon):(B.country?B.country():''); return B.lobsterLaw?B.lobsterLaw(la,cc,g&&g.lat,g&&g.lon):null; }catch(x){ return null; } } /* r-a1 Α */
  /* r-a2 (Dinos 15/12/2026 22:20): ψαροντούφεκο στην ΕΕ μόνο χωρίς φιάλη και από την αυγή ως το σούρουπο (Καν. (ΕΕ) 2019/1241, άρθ. 7(1)(g))·
     Ελλάδα επιπλέον όχι τον Μάιο (ΠΔ 373/1985, άρθ. 3(1)). «Δεν επιτρέπεται αυτή την ώρα», όχι «εδώ». Ώρα = του ψαριού, ήλιος = της θέσης του. */
  var EU27=/^(at|be|bg|hr|cy|cz|dk|ee|fi|fr|de|gr|hu|ie|it|lv|lt|lu|mt|nl|pl|pt|ro|sk|si|es|se)$/;
  function spearWhen(){ try{ var g=curLL(); if(!g) return ''; var cc=B.countryAt?B.countryAt(g.lat,g.lon):''; if(!cc||!EU27.test(cc)) return '';
      var dt=when.value||nowLocal(), mo=+dt.slice(5,7), mi=(+dt.slice(11,13))*60+(+dt.slice(14,16));
      if(cc==='gr'&&mo===5) return T('⚠ Ελλάδα: το ψαροντούφεκο δεν επιτρέπεται τον Μάιο (ΠΔ 373/1985, άρθ. 3).','⚠ Greece: spearfishing is not allowed in May (PD 373/1985, art. 3).');
      var tz=-new Date(Date.parse(dt)||Date.now()).getTimezoneOffset(), sm=window.PF&&window.PF.sunMoon?window.PF.sunMoon(dt.slice(0,10),g.lat,g.lon,tz):null;
      if(sm&&isFinite(sm.rise)&&isFinite(sm.set)&&(mi<sm.rise-30||mi>sm.set+30)) return T('⚠ Δεν επιτρέπεται αυτή την ώρα: στην ΕΕ το ψαροντούφεκο επιτρέπεται μόνο από την αυγή ως το σούρουπο και χωρίς φιάλη (Καν. (ΕΕ) 2019/1241, άρθ. 7).','⚠ Not allowed at this time: in the EU spearfishing is allowed only from dawn to dusk and without breathing apparatus (Reg. (EU) 2019/1241, art. 7).');
    }catch(x){} return ''; }
  /* r-eu-2027: ποιο από τα δύο είδη είναι. Με λατινικό: μόνο το ακριβές. Χωρίς λατινικό (όνομα εκτός λίστας, π.χ. «Λαμπούκα», «Dolphinfish», άτονο «Χελι»): από το όνομα. */
  function euSp(la,nm){ if(la) return la==='Anguilla anguilla'?'eel':la==='Coryphaena hippurus'?'dol':''; var x=nrmS(nm||'').replace(/[\s-]+/g,' ').trim();
    return /^(χελι|ευρωπαικο χελι|eel|european eel)$/.test(x)?'eel':/^(κυνηγοσ|λαμπουκα|λαμπουγα|μαναλι|ακκανομουττασ|dolphinfish|common dolphinfish|dolphin fish|mahi mahi|mahi|dorado)$/.test(x)?'dol':''; }
  var EUMED_Y=2026; /* r-eu-2027: ο κανονισμός Μεσογείου του 2027 δεν έχει δημοσιευτεί ακόμη (23/12/2026)· γίνεται 2027 μόλις βγει στην ΕΕ */
  function lawReg(){ var g=null; try{ g=curLL(); }catch(x){} if(g&&B.region) return B.region(g.lat,g.lon)||'other'; var c=''; try{ c=B.country?B.country():''; }catch(x){} return c==='cy'||c==='gr'?c:'other'; }
  /* ceph-size-fix (Dinos 2/12 19:38, iPhone): όταν το είδος μπαίνει από «Λίστα ειδών», προτάσεις, κουμπάκια, φωτογραφία ή φωνή, η τιμή γράφεται
     χωρίς συμβάν input, οπότε το «Μέγεθος» των κεφαλόποδων δεν εμφανιζόταν. Όλοι αυτοί οι δρόμοι καλούν law(), άρα και το cephSync. */
  function law(){ if(typeof cephSync==='function') setTimeout(function(){ try{ cephSync(); autoSp(); }catch(x){} },0); var la=pickLa||latinOf(sp.value), L=+len.value||0, rg=lawReg(), mn=rg==='other'?0:minOf(la), t='', warn=false, ok=false;
    var spr=prof==='spear', LKREL=/^(Cyprinus|Micropterus|Anguilla|Rutilus|Scardinius)\b/, LKMIN={'Oncorhynchus':20,'Salmo':20,'Acipenser':70}; /* nc263 (Dinos 13/12 09:34): φράγματα Κύπρου όπως η θάλασσα· ψαροντούφεκο χωρίς «Αφέθηκε» */
    if(prof==='lake'){ var dR=B.damRules(when.value), dP=null; try{ dP=curLL(); }catch(x){} var dB=rg==='cy'?B.damBack(dP&&dP.lat,dP&&dP.lon):'', named=!!String(sp.value||'').trim();
      if(rg==='cy'&&/^Dicentrarchus\b/.test(la||'')) la='Micropterus nigricans'; /* r-cy-2027: «Λαυράκι» στα φράγματα = black bass (πίνακας ΤΑΘΕ)· μόνο για τον κανόνα, η εγγραφή δεν αλλάζει */
      var lg=String(la||'').split(' ')[0], lm=lg==='Sander'?dR.zander:LKMIN[lg]||0;
      if(rg==='cy'&&dR.ask){ if(named) t=T('Δεν έχουμε ακόμη τους όρους φραγμάτων του '+dR.ask+'. Έλεγξέ τους στο Τμήμα Αλιείας.','We do not have the '+dR.ask+' reservoir terms yet. Check with the Department of Fisheries.')+(lg==='Esox'?(dB?'':T(' Στους όρους του 2027 απαγορευόταν να επιστραφεί.',' Under the 2027 terms it could not be returned.')):dB||LKREL.test(la||'')?T(' Στους όρους του 2027 επιστρεφόταν υποχρεωτικά.',' Under the 2027 terms it had to be released.'):''); }
      else if(dB==='achna'&&dR.achnaShut){ t=T('⚠ Η Άχνα είναι κλειστή για ψάρεμα από 1/1 έως και 30/6.','⚠ Achna is closed to fishing from 1 Jan to 30 Jun inclusive.')+(lg==='Esox'?T(' Για την τούρνα οι όροι συγκρούονται: ζήτησε διευκρίνιση από το Τμήμα Αλιείας.',' For pike the terms conflict: ask the Department of Fisheries.'):T(' Εδώ όλα τα ψάρια επιστρέφονται ζωντανά στο νερό.',' Every fish here goes back into the water alive.')); warn=named&&lg!=='Esox'; }
      else if(dB&&named&&lg==='Esox'){ t=T('Τούρνα εδώ: οι όροι του Τμήματος Αλιείας συγκρούονται (όλα τα ψάρια επιστρέφονται, η τούρνα όχι). Ζήτησε διευκρίνιση.','Pike here: the Department of Fisheries terms conflict (every fish goes back, pike must not). Ask them which applies.'); }
      else if(dB&&named){ t='⚠ '+T('Εδώ όλα τα ψάρια επιστρέφονται ζωντανά στο νερό.','Every fish here goes back into the water alive.'); warn=true; }
      else if(rg==='cy'&&LKREL.test(la||'')){ t=T('⚠ Στα φράγματα της Κύπρου ο κυπρίνος, το λαυράκι (black bass), το χέλι και η κοκκινοφτέρα επιστρέφονται υποχρεωτικά.','⚠ In Cyprus reservoirs carp, black bass, eel and roach (some call it rudd) must be released.'); warn=true; }
      else if(rg==='cy'&&lg==='Esox'){ t=T('Φράγματα Κύπρου: η τούρνα απαγορεύεται να επιστραφεί στο νερό.','Cyprus reservoirs: pike must not be returned to the water.'); }
      else if(rg==='cy'&&lg==='Sander'&&lm){ t=T('Λουτσιοπέρκα: από 30 cm (ρύγχος ως άκρη ουράς), έως 2 τη μέρα ανά άτομο (αλίευση και κατοχή).','Pikeperch: from 30 cm (snout to tail tip), up to 2 a day per person (catch and possession).'); if(L&&L<lm){ t=T('⚠ Λουτσιοπέρκα κάτω από 30 cm: ελευθέρωσέ την.','⚠ Pikeperch under 30 cm: release it.'); warn=true; } else if(L){ t='✓ '+t; ok=true; } else t+=T(' Μέτρησέ την.',' Measure it.'); }
      else if(rg==='gr'&&/^Anguilla\b/.test(la||'')){ t=T('⚠ Χέλι: απαγορεύεται η ερασιτεχνική αλιεία του όλο τον χρόνο, σε όλη την Ελλάδα (ΥΑ 643/39462/2013). Ελευθέρωσέ το αμέσως.','⚠ European eel: recreational fishing for it is banned all year throughout Greece (Ministerial Decision 643/39462/2013). Release it immediately.'); warn=true; } /* r-a2 */
      else if(rg==='gr'&&String(sp.value||'').trim()){ t=T('Ελλάδα, γλυκά νερά (ΠΔ 373/1985): μόνο από την ακτή, χωρίς σκάφος· έως 2 kg ή έως 3 ψάρια ανά 24 ώρες, ανεξαρτήτως βάρους. Άδεια και απαγόρευση πέστροφας: έλεγξε την περιφέρειά σου.','Greece, fresh water (PD 373/1985): from the shore only, no boat; up to 2 kg or up to 3 fish per 24 hours, regardless of weight. Licence and trout closed season: check your region.'); } /* r-a2 */
      else if(rg==='cy'&&lm){ t=T('Ελάχιστο νόμιμο μήκος: ','Minimum legal length: ')+lm+' cm'; if(L&&L<lm){ t='⚠ '+t+T(' · κάτω από το όριο, ελευθέρωσέ το.',' · under the limit, release it.'); warn=true; } else if(L){ t='✓ '+t+T(' · εντάξει, πάνω από το όριο.',' · OK, at or above the limit.'); ok=true; } else t+=T('. Μέτρησέ το.','. Measure it.'); }
      else if(String(sp.value||'').trim()) t=rg==='cy'&&wk==='river'?T('Ποτάμι: έλεγξε αν επιτρέπεται το ψάρεμα εδώ.','River: check whether fishing is allowed here.'):rg==='cy'?(dR.rods>1?T('Φράγματα: μόνο από την όχθη, έως 2 καλάμια ανά άτομο, 1 αγκίστρι ανά καλάμι.','Reservoirs: shore only, up to 2 rods per person, 1 hook per rod.'):T('Φράγματα: μόνο από την όχθη, ένα καλάμι με ένα αγκίστρι.','Reservoirs: shore only, one rod with one hook.'))+T(' Έλεγξε τους όρους της άδειας υδατοφρακτών.',' Check the reservoir licence terms.'):T('Γλυκά νερά: έλεγξε την τοπική απαγόρευση και τα όρια της περιοχής σου.','Fresh water: check the local closed season and limits where you fish.'); }
    else if(rg==='other'&&!lobR(la)&&(B.PEST_L||[]).indexOf(la)<0&&!B.pest({species:sp.value})){ if(String(sp.value||'').trim()) t=T('Μέγεθος, ποσότητα και προστατευόμενα είδη: έλεγξε τους επίσημους κανόνες της περιοχής σου.','Size, bag limits and protected species: check the official rules where you fish.'); }
    else if((rg==='cy'&&(la==='Thunnus thynnus'||la==='Xiphias gladius'))||(rg==='gr'&&(la==='Thunnus thynnus'||la==='Xiphias gladius'||la==='Thunnus alalunga'))){ t=T('Απαγορεύεται η κράτηση (ερασιτεχνική αλιεία).','Not allowed to keep (recreational).'); warn=true; } /* nc263: και Ελλάδα (τόνος, μακρύπτερος, ξιφίας μόνο για επαγγελματίες) */
    /* r-eu-2027 (Dinos 23/12/2026 11:15 «ναι σε όλα», brief Α–Γ): χέλι και σε θάλασσα / ακτή / ψαροντούφεκο· κυνηγός με την ημερομηνία του ψαριού.
       Ελλάδα χέλι: ΥΑ 643/39462/2013. Κύπρος χέλι: δεν κρατιέται (Καν. (ΕΕ) 2023/2124 όπως ισχύει, είδος CITES II· και ο ετήσιος κανονισμός Μεσογείου).
       Κυνηγός: ετήσιος κανονισμός Μεσογείου (2026/266 άρθ. 6(5)): 15/8–31/12, 10 kg ή 5 ψάρια ανά άτομο/ημέρα. EUMED_Y = τελευταίο έτος με δημοσιευμένο κανονισμό. */
    else if((rg==='cy'||rg==='gr')&&euSp(la,sp.value)==='eel'){ var ey=+(when.value||nowLocal()).slice(0,4);
      t=rg==='gr'?T('⚠ Χέλι (όχι μουγγρί ή σμέρνα): απαγορεύεται η ερασιτεχνική αλιεία του όλο τον χρόνο, σε όλη την Ελλάδα (ΥΑ 643/39462/2013).','⚠ European eel (not conger or moray): recreational fishing for it is banned all year throughout Greece (Ministerial Decision 643/39462/2013).')
        :ey>EUMED_Y?T('⚠ Χέλι (όχι μουγγρί ή σμέρνα): δεν κρατιέται (κανόνας ΕΕ για τη Μεσόγειο).','⚠ European eel (not conger or moray): it may not be kept (EU rule for the Mediterranean).')   /* ώσπου να δημοσιευτεί ο ετήσιος κανονισμός: μόνο η μόνιμη απαγόρευση διατήρησης */
        :T('⚠ Χέλι (όχι μουγγρί ή σμέρνα): απαγορεύεται η ερασιτεχνική αλιεία του και δεν κρατιέται (κανόνες ΕΕ για τη Μεσόγειο).','⚠ European eel (not conger or moray): recreational fishing for it is prohibited and it may not be kept (EU rules for the Mediterranean).');
      t+=spr?(rg==='cy'&&ey>EUMED_Y?T(' Να μη χτυπηθεί.',' Better not to shoot it.'):T(' Δεν επιτρέπεται να χτυπηθεί.',' It may not be shot.')):T(' Αφήνεται αμέσως.',' It is released at once.'); warn=true; }
    else if((rg==='cy'||rg==='gr')&&euSp(la,sp.value)==='dol'){ var dd=when.value||nowLocal(), dy=+dd.slice(0,4), dm=dd.slice(5,10);
      if(dy>=2026&&dm&&dm<'08-15'){
        if(dy<=EUMED_Y) t=T('⚠ Κυνηγός: κλειστός για ερασιτέχνες ως 14/8 (κανόνας ΕΕ, Μεσόγειος). Δεν κρατιέται','⚠ Dolphinfish (mahi-mahi): closed to recreational fishing until 14 Aug (EU rule, Mediterranean). It may not be kept')+(spr?T(' και δεν επιτρέπεται να χτυπηθεί.',' or shot.'):T('· αν πιάστηκε, αφήνεται αμέσως.','; if caught, it is released at once.'));
        else t=T('⚠ Κυνηγός: για το '+dy+' αναμένεται ξανά κλειστός για ερασιτέχνες ως 14/8 (εκκρεμεί η δημοσίευση του κανονισμού της ΕΕ). Να μην κρατηθεί.','⚠ Dolphinfish (mahi-mahi): for '+dy+' it is again expected to be closed to recreational fishing until 14 Aug (the EU regulation is not published yet). Better not to keep it.');
        warn=true; }
      else if(dy>=2026&&dm) t=T('Κυνηγός, 15/8–31/12: ως 10 kg ή 5 ψάρια ανά άτομο την ημέρα (κανόνας ΕΕ, Μεσόγειος). Αν εκεί που ψαρεύεις ισχύει αυστηρότερο όριο (π.χ. ανά σκάφος), ισχύει το αυστηρότερο.','Dolphinfish (mahi-mahi), 15 Aug–31 Dec: up to 10 kg or 5 fish per person per day (EU rule, Mediterranean). If a stricter limit applies where you fish (e.g. per boat), the stricter one applies.')
          +(dy>EUMED_Y?T(' Έλεγξε τον κανονισμό της ΕΕ για το '+dy+'.',' Check the EU regulation for '+dy+'.'):''); }
    else if((B.PEST_L||[]).indexOf(la)>=0||B.pest({species:sp.value})){ t=(B.pestWarn?B.pestWarn():T('⚠ Τοξικός. Μην τον φας και μην τον δώσεις.','⚠ Toxic. Do not eat it or give it away.'))+' '+T('Δεν μετράει στα ψάρια σου. Αν έκοψε αγκίστρι ή τεχνητό, σημείωσέ το στην καρτέλα Εξοπλισμός.','It does not count in your catches. If it cut a hook or lure, mark it on the Gear tab.'); warn=true; }
    else if(rg==='gr'&&/^Octopus vulgaris$/i.test(la||'')){ var okg=parseFloat(String(kg.value||'').replace(',','.'))||0; t=T('Ελλάδα: ελάχιστο βάρος χταποδιού 750 g (ΠΔ 62/2024).','Greece: minimum octopus weight 750 g (PD 62/2024).'); if(okg&&okg<0.75){ t='⚠ '+t+(spr?T(' · Κάτω από το όριο: δεν επιτρέπεται.',' · Under the limit: not allowed.'):T(' · κάτω από το όριο, ελευθέρωσέ το.',' · under the limit, release it.')); warn=true; } else if(okg){ t='✓ '+t+T(' · εντάξει.',' · OK.'); ok=true; } } /* octo-gr (Dinos 14/12 17:11 «και με το χταπόδι»): ΠΔ 144/1986 όπως ισχύει με το ΠΔ 62/2024 */
    else if(lobR(la)){ var lb=lobR(la), lt=lb.k==='pal'?T('Αστακός: ελάχιστο μήκος κελύφους 9 cm (από την κόγχη του ματιού ως την άκρη του κελύφους) · Καν. (ΕΕ) 2019/1241.','Spiny lobster: minimum carapace length 9 cm (from the eye socket to the end of the carapace) · Reg. (EU) 2019/1241.'):T('Ευρωπαϊκός αστακός: ελάχιστο ολικό μήκος 30 cm ή μήκος κελύφους 10,5 cm · Καν. (ΕΕ) 2019/1241.','European lobster: minimum total length 30 cm or carapace length 10.5 cm · Reg. (EU) 2019/1241.'); t=lt;
      if(L&&L<lb.tl){ t='⚠ '+lt+(lb.est?T(' Με ολικό μήκος '+L+' cm μάλλον είναι κάτω από το όριο (εκτίμηση ~24 cm): μέτρησε το κέλυφος.',' At '+L+' cm total length it is probably under the limit (estimate ~24 cm): measure the carapace.'):(spr?T(' Κάτω από το όριο: δεν επιτρέπεται.',' Under the limit: not allowed.'):T(' Κάτω από το όριο, ελευθέρωσέ το.',' Under the limit, release it.'))); warn=true; }
      else if(L){ t='✓ '+lt+(lb.est?T(' Με ολικό μήκος '+L+' cm μάλλον εντάξει (εκτίμηση)· μέτρησε το κέλυφος για σιγουριά.',' At '+L+' cm total length probably OK (estimate); measure the carapace to be sure.'):T(' Εντάξει, πάνω από το όριο.',' OK, at or above the limit.')); ok=true; } }
    else if(mn){ t=T('Ελάχιστο νόμιμο μήκος: ','Minimum legal length: ')+mn+' cm'; if(L&&L<mn){ t='⚠ '+t+(spr?T(' · Κάτω από το όριο: δεν επιτρέπεται να χτυπηθεί.',' · Under the limit: it may not be shot.'):T(' · κάτω από το όριο, ελευθέρωσέ το.',' · under the limit, release it.')); warn=true; } else if(L){ t='✓ '+t+T(' · εντάξει, πάνω από το όριο.',' · OK, at or above the limit.'); ok=true; } } /* 1.14.12: πράσινο ≥ όριο, κόκκινο κάτω */
    if(spr){ var sw=spearWhen(); if(sw){ t=(t?t+' ':'')+sw; warn=true; } } /* r-a2 */
    if(rg==='cy'&&prof!=='lake'&&/καρχαρ|γαλεο|σκυλοψαρ|σαλαχ|τρυγον|βατοσ|βατος|shark|\bray\b|skate|stingray/i.test(nrmS(sp.value||''))){ /* nc263: και με τόνους (Σαλάχι, Τρυγόνα) */ t=T('⚠ Καρχαρίες και σαλάχια δεν επιτρέπονται ως ερασιτεχνικό αλίευμα: ελευθέρωσέ τα.','⚠ Sharks and rays are not allowed as a recreational catch: release them.'); warn=true; }
    /* 1.14.31: κάτω από το όριο / δεν κρατιέται → σημειώνει «Το άφησα ελεύθερο» (αν δεν το άλλαξες εσύ)· δεν μετρά στο όριο ποσότητας */
    if(spr){ if(relAuto&&!relTouched){ rel.checked=false; relAuto=false; } } /* nc263: ψάρι από ψαροντούφεκο δεν «αφήνεται» */
    else if(warn&&!miss.checked&&!relTouched&&!rel.checked){ rel.checked=true; relAuto=true; } else if(!warn&&relAuto&&!relTouched){ rel.checked=false; relAuto=false; }
    if(relAuto&&rel.checked&&warn) t+=T(' Σημειώθηκε «Αφέθηκε».',' Marked «Released».');
    /* 1.14.31: όριο ποσότητας της εξόδου (Κύπρος) */
    try{ var sf0=ls.get('alkyon-safe',{})||{}, tid=(e&&e.trip)||(sf0.active?sf0.id:null);
      if(B.bag&&tid&&!miss.checked){ var br=B.bag.of(tid,{kg:+kg.value||0,latin:la,species:sp.value,rel:rel.checked},e&&e.id,prof), bt=B.bag.text(br); if(bt&&(br.over||br.near||br.oneOver.length)){ t=t?t+'\n'+bt:bt; warn=true; } } }catch(er){} /* newcatch-a: το κανονικό «Κρατημένα σε αυτή την έξοδο» το δείχνει η μπάρα ορίου· εδώ μόνο οι προειδοποιήσεις */
    /* nc265 (Part K 110 Α1): φράγματα Κύπρου εκτός ωρών (1 ώρα πριν την ανατολή – 1 ώρα μετά τη δύση) → προειδοποίηση· δεν σημειώνει «Αφέθηκε» */
    if(prof==='lake'&&rg==='cy'&&wk!=='river'&&B.damText){ try{ var dg=null; try{ dg=curLL(); }catch(x){} var dms=Date.parse(when.value||'')||Date.now(), dh=B.damText(dg&&dg.lat,dg&&dg.lon,dms);
      if(dh&&!dh.w.ok){ t=(t?t+'\n':'')+'⚠ '+T('Εκτός ωρών. ','Outside the hours. ')+dh.t; warn=true; } }catch(x){} }
    lawNote.textContent=t; lawNote.hidden=!t||miss.checked; lawNote.classList.toggle('warn',warn); lawNote.classList.toggle('ok',ok&&!warn); try{ ncPaint(); }catch(x){} }
  var relTouched=!!e, relAuto=false; rel.addEventListener('change',function(){ relTouched=true; relAuto=false; law(); }); kg.addEventListener('input',law);
  sp.addEventListener('input',law); sp.addEventListener('change',sugTk); if(!window.TACKLE_GUIDE&&prof!=='spear'){ var gs=document.createElement('script'); gs.src='../tackle-guide.js'; gs.onload=sugTk; document.head.appendChild(gs); } len.addEventListener('input',law); miss.addEventListener('change',law); where.addEventListener('change',function(){ try{ law(); }catch(x){} }); when.addEventListener('change',function(){ try{ law(); }catch(x){} }); /* nc265: ώρες φραγμάτων */
  /* v31z521: αναγνώριση από φωτογραφία. Με κλειδί AI τρέχει μόνη της μόλις βάλεις φωτογραφία (αν δεν έχεις γράψει είδος)· χωρίς κλειδί, σύνδεσμος για ρύθμιση */
  var aiSlot=h('div',{class:'aislot'}), aiBox=null;
  function aiPaint(){ aiSlot.replaceChildren(); aiBox=null; if(prof==='lake'&&false) return;
    if(B.aiButton&&B.aiOn()){ aiBox=B.aiButton(function(){ return photos[0]||null; },function(nm,la){ sp.value=nm; pickLa=la||''; law(); sugTk(); }); aiSlot.append(aiBox); }
    else if(B.aiSetup) aiSlot.append(h('button',{class:'linkbtn',type:'button',text:'🔍 '+T('Αναγνώριση είδους από φωτογραφία (ρύθμιση AI)','Identify species from a photo (set up AI)'),onclick:function(){ B.aiSetup(aiPaint,aiSlot); }})); }
  aiPaint();
  /* v31z525: βάρος από το μήκος (εκτίμηση ανά είδος) όταν δεν έχεις ζυγίσει */
  var kgEst=h('small',{class:'wn kgest',hidden:true}), kgAuto=false;
  function estKg(){ var la=pickLa||latinOf(sp.value), L=+len.value||0, w=B.weightFromLen?B.weightFromLen(la,L):null;
    if(!w||w<0.01){ kgEst.hidden=true; if(kgAuto&&!e){ kg.value=''; kgAuto=false; } return; } /* nc260: στην επεξεργασία δεν σβήνει το αποθηκευμένο βάρος */
    var nF=(typeof cntGet==='function')?Math.max(1,cntGet()):1; w=w*nF; var v=w>=10?Math.round(w*10)/10:Math.round(w*100)/100; /* nc260: με πολλά ψάρια, το σύνολο */
    if(!kg.value||kgAuto){ kg.value=String(v); kgAuto=true; kgEst.hidden=false; kgEst.textContent='≈ '+B.num(v,v>=10?1:2)+T(' kg: εκτίμηση από το μήκος. Αν το ζύγισες, γράψε το πραγματικό.',' kg: estimated from the length. If you weighed it, enter the real weight.'); }
    else kgEst.hidden=true; }
  len.addEventListener('input',estKg); sp.addEventListener('change',estKg); kg.addEventListener('input',function(){ kgAuto=false; kgEst.hidden=true; });
  if(e&&e.kgEst&&e.kg!=null) kgAuto=true; /* nc260: η εκτίμηση βάρους μένει εκτίμηση στην επεξεργασία */
  var err=h('p',{class:'err',role:'alert'});
  var save=h('button',{class:'btn full bfsave pri',type:'submit',text:e?T('Αποθήκευση αλλαγών','Save changes'):T('Αποθήκευση','Save')}); /* nc261 (Dinos 12/12 20:37 + 3 εξωτερικοί): ένα μεγάλο «Αποθήκευση» που κλείνει· «+ Ίδιο» στο μήνυμα μετά */ /* newcatch-a: το «Αποθήκευση · ίδιος εξοπλ.» είναι το κύριο κουμπί (νέο ψάρι)· αυτό κλείνει τη φόρμα όπως πριν */
  save.addEventListener('click',function(){ nextMode=false; });
  /* 1.9.15: νέα φόρμα: τα βασικά σε μία οθόνη (είδος → κιλά → Αποθήκευση), ό,τι συμπληρώνεται μόνο του ή χρειάζεται σπάνια σε μία γραμμή ή στις «Λεπτομέρειες» */
  var segF=h('button',{type:'button',class:'bfseg-b','aria-pressed':String(!miss.checked),text:'🐟 '+T('Ψάρι','Fish'),onclick:function(){ setMiss(false); }}),
      segM=h('button',{type:'button',class:'bfseg-b miss','aria-pressed':String(miss.checked),text:'✕ '+T('Χάθηκε','Lost'),onclick:function(){ setMiss(true); }});
  function setMiss(v){ if(miss.checked===v) return; miss.checked=v; segF.setAttribute('aria-pressed',String(!v)); segM.setAttribute('aria-pressed',String(v)); try{ miss.dispatchEvent(new Event('change')); }catch(x){} law(); }
  var micB=(!e||e.vnote&&!e.species)&&B.voice&&B.voice.ok? /* voice-offline (§18): και στη συμπλήρωση ψαριού με φωνητική σημείωση */ h('button',{class:'bfic',type:'button','aria-label':T('Πες το','Say it'),title:T('Πες το','Say it'),html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',onclick:function(){ B.voice.fill(applyVoice); }}):null;
  var camB=h('button',{class:'bfic',type:'button','aria-label':T('Φωτογραφία','Photo'),title:T('Φωτογραφία','Photo'),html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',onclick:function(){ more.open=true; B.camera({onPhotos:addFiles,fallback:function(){ camTop.click(); }}); }});
  var top=h('div',{class:'bftop'},h('div',{class:'bfseg',role:'group','aria-label':T('Ψάρι ή χαμένο','Fish or lost')},segF,segM,h('label',{class:'vh'},miss,T('Χάθηκε','Lost'))),micB,camB);
  /* forms-1202 (Dinos 2/12/2026 13:38): τα πεδία ακολουθούν το ψάρεμα που διάλεξες (είσοδος ή Προφίλ)· το ψάρι το κρατά (rec.prof).
     Αν ξέχασες να αλλάξεις, το «Ψάρεμα» εδώ αλλάζει μόνο αυτό το ψάρι. Παλιό ψάρι: φορτώνει με το ψάρεμα που είχε. */
  var PFN={boat:T('Βάρκα','Boat'),shore:T('Στεριά','Shore'),lake:T('Λίμνη / φράγμα','Lake / dam'),spear:T('Ψαροντούφεκο','Spearfishing')};
  /* m-fishctx-catch (Dinos 20/12 06:00): «Ποτάμι» = prof 'lake' (Σ1, ίδιες μέθοδοι/όρια/Δείκτης) + water:'river' στο ψάρι. wk = το νερό που διάλεξες ('river' ή ''). */
  var PFO={boat:PFN.boat,shore:PFN.shore,lake:PFN.lake,river:T('Ποτάμι','River'),spear:PFN.spear}, wk=(prof==='lake'&&((e&&AKWhere.isFlow(e.water))||(!e&&opt&&opt.same&&AKWhere.isFlow(opt.same.water))))?'river':'';
  var pfSel=h('select',{class:'select bfpfs','aria-label':T('Ψάρεμα για αυτό το ψάρι','Fishing type for this catch')},['boat','shore','lake','river','spear'].map(function(k){ return h('option',{value:k,text:PFO[k]}); }));
  pfSel.value=wk==='river'?'river':(PFN[prof]?prof:'boat'); var pfRow=h('label',{class:'bfpf vh'},h('span',{text:T('Ψάρεμα','Fishing')}),pfSel); /* m-fishctx-catch β: το select μένει (δεδομένα/tests), κρυφό· η επιλογή γίνεται στο «Ψάρι» */
  /* m-fishctx-catch β (Step 0 §1–2): γραμμή «Ψάρεμα» στο «Ψάρι» κάτω από το «Πότε · Πού» + επιλογή εδώ· στο «Εξοπλισμός» μόνο ανάγνωση. */
  /* m-fishctx-catch2 (Dinos 26/12, εικόνες 5–9): φύλλο «Πού ψάρεψες;» (wheresheet.js). ctxU = ό,τι διάλεξε ο χρήστης εκεί (null = δεν άγγιξε τίποτα, ισχύει ό,τι και πριν). */
  var ctxU=null, ctxOn=false, ctxW=false, fsTx=h('span',{class:'bflt wsr'}), fsPriv=h('p',{class:'wspriv',hidden:true,text:'🔒 '+T('Μόνο εσύ το βλέπεις, γιατί είναι από εργαλείο.','Only you see it, because it is from fishing gear.')});
  var sfT=(function(){ try{ var x=ls.get('alkyon-safe',{})||{}; return trip0&&!e&&x.id===trip0&&x.ctx?x:null; }catch(x){ return null; } })();
  if(sfT&&sfT.ctx.w==='river'&&pfSel.value==='lake'){ pfSel.value='river'; wk='river'; } /* έξοδος σε ποτάμι */
  var tPF=function(f){ return f==='mboat'||f==='oboat'?'boat':f||''; };
  /* μέθοδος από την έξοδο: τελευταία, μόνο αν δεν έχει μπει τίποτα άλλο */
  function fsMeth(){ try{ if(!sfT||!sfT.ctx.m||String(tech.value||'').trim()||gUser.meth) return; var d=fsCur(); if(d.h==='rod'&&AKWhere.methOk(d,sfT.ctx.m)){ setTech(sfT.ctx.m); fsPaint(); } }catch(x){} }
  function fsBoats(){ try{ return B.vessels?B.vessels.list().filter(function(v){ return v.kind!=='shore'; }).map(function(v){ return {id:v.id,name:v.name||'',main:!!v.main,kind:v.kind}; }):[]; }catch(x){ return []; } }
  function fsBoatsT(){ var L=fsBoats(), sn=sfT&&sfT.vesselSnap; if(sn&&sn.id&&sn.kind!=='shore'&&!L.some(function(b){ return b.id===sn.id; })) L.push({id:sn.id,name:sn.name||'',main:false,kind:sn.kind}); return L; } /* το σκάφος της εξόδου φαίνεται και αν σβήστηκε */
  /* χώρα για γλυκό νερό: πρώτα το πλέγμα χωρών (το B.region δίνει Ελλάδα σε Οχρίδα, Πρέσπα)· χωρίς απάντηση = '' (ουδέτερο κείμενο) */
  function fsCc(){ var g=null, v=''; try{ g=curLL(); }catch(x){} if(g&&g.lat!=null){ try{ v=window.AlkyonCountry&&AlkyonCountry.at(g.lat,g.lon)||''; }catch(x){} v=String(v).toLowerCase(); return v||(B.region&&B.region(g.lat,g.lon)==='cy'?'cy':''); } try{ v=B.country?B.country():''; }catch(x){} return v||''; }
  function fsEnv(){ var c=fsCc(); return {boats:fsBoatsT(),hauls:hauls,cy:c==='cy',lockHow:!!(e&&e.gear&&String(e.gear).indexOf('none:')!==0),note:c==='cy'?'':T('Έλεγξε τους τοπικούς κανόνες.','Check the local rules.'),mLabel:function(v,p){ return techLbl(v,p); }}; }
  /* το πρόχειρο που δείχνει η γραμμή. _s: 'trip' = από την έξοδο, 'own' = άλλαξε μόνο εδώ */
  function fsCur(){ if(ctxU) return Object.assign({_s:trip0&&!e?'own':''},ctxU); var env=fsEnv(), m=tcan(tech.value); if(e){ var c0=AKWhere.fromRec(e,B.fishCtx?B.fishCtx.resolve(e):{},env); if(AKWhere.pfOf(c0)===pfSel.value){ c0.m=c0.h==='rod'?m:''; return c0; } }
    var pf=pfSel.value, g=null; try{ g=howEff(); }catch(x){} var d={w:pf==='lake'||pf==='river'?pf:'sea',k:pf==='river'?'river':'',h:pf==='spear'?'spear':g?g.type:'rod',f:pf==='shore'?'shore':'',g:g?g.id:'',m:pf==='spear'||g?'':m,_s:trip0&&!e?'trip':''};
    if(pf==='boat'){ try{ var v=B.vessels?B.vessels.forTime(Date.parse(when&&when.value)||Date.now()):null; if(v&&v.kind!=='shore') d.f='v:'+v.id; }catch(x){} } if(AKWhere.bankOnly(d,env)) d.f='bank';
    if(sfT){ var cx=sfT.ctx; try{ var ph0=B.tripPhase&&B.tripPhase(sfT,Date.parse(when.value)||Date.now()); if(ph0) cx=Object.assign({},cx,{h:ph0.h,m:ph0.m||''}); }catch(x){} /* m-trip-gear: η φάση στην ώρα του ψαριού */ var sn=sfT.vesselSnap, tf=cx.p==='shore'?'shore':cx.p==='other'?'other':sn&&sn.kind!=='shore'?'v:'+sn.id:''; if(d.w==='sea'&&cx.w==='sea'){ if(pf==='spear'||(pf==='boat'&&tf!=='shore')) d.f=tf||d.f; if(pf==='boat'&&AKWhere.gear(cx.h)&&!g&&howSel!=='rod'&&!gUser.pick&&!gUser.set){ d.h=cx.h; d.g='none'; d.m=''; } } else if(d.w===cx.w&&d.w!=='sea'){ if(cx.pf) d.f=tPF(cx.pf); if(d.w==='river'&&cx.k) d.k=cx.k; } }
    return d; }
  function fsPaint(){ var d=fsCur(), t=B.whereRow(d,fsEnv(),d._s); [fsTx,gfsTx].forEach(function(x){ x.replaceChildren(h('b',{text:t.a}),t.b?h('small',{text:t.b}):''); }); fsPriv.hidden=!(d.w==='sea'&&AKWhere.gear(d.h))||!!(e&&!e.priv)||(privTouched&&!priv.checked); }
  /* m-fishctx-catch γ (Step 0 §3): «Πώς» μέσα στο «Ψάρεμα» όταν ανεβαίνει εργαλείο (δίχτυ/παραγάδι/κλουβί): Καλάμι ή η ριξιά.
     Χωρίς επιλογή (null) ισχύει ό,τι πριν: το ψάρι πάει αυτόματα στην τελευταία ριξιά μόνο αν δεν διάλεξες εξοπλισμό καλαμιού (B.gearTag). */
  var howSel=null, hauls=(!e&&!(opt&&opt.gear)&&B.gearHaulingAll)?(function(){ try{ var hl=B.gearHaulingAll()||[], rc=B.tripGear&&B.tripGear.recent?B.tripGear.recent():null; return rc&&!hl.length?[rc]:hl; }catch(x){ return []; } })():[]; /* m-trip-gear: και αυτή που μόλις ανέβηκε (ως 30′) */
  function howEff(){ if(!hauls.length||pfSel.value==='spear') return null; if(howSel==='rod') return null; if(howSel) return hauls.filter(function(g){ return g.id===howSel; })[0]||null; return (tkSel&&tkSel.length)?null:hauls[0]; }
  var fsSh=null;
  function fsOpen(on,near){ if(!on){ if(fsSh) fsSh.close(false,'user'); return; } if(fsSh) return; var d=fsCur(); delete d._s; fsLine.setAttribute('aria-expanded','true');
    fsSh=B.whereSheet({d:d,env:fsEnv(),trip:!!(trip0&&!e),near:near||fsNearTx(),onDone:fsApply,onclose:function(){ fsSh=null; fsLine.setAttribute('aria-expanded','false'); try{ fsPaint(); fsNear(); fsLine.focus({preventScroll:true}); }catch(x){} }}); }
  /* «Έτοιμο»: ΕΝΑ change στο κρυφό select και μετά η μέθοδος */
  function fsApply(d){ var pf=AKWhere.pfOf(d), t=''; ctxU=d; howSel=AKWhere.gear(d.h)&&d.g&&d.g!=='none'?d.g:'rod'; if(pfSel.value!==pf){ ctxOn=true; pfSel.value=pf; pfSel.dispatchEvent(new Event('change')); ctxOn=false; }
    if(d.w!=='sea'||d.h==='rod'){ t=tcan(tech.value); if(d.m&&t!==d.m){ setTech(d.m); gUser.meth=true; } else if(!d.m&&t){ tech.value=''; wiAutoT=false; rigAuto=false; gUser.meth=true; try{ syncTech(); }catch(x){} } }
    try{ gPaint(); law(); }catch(x){} fsPaint(); fsNear(); }
  /* κοντά σε γνωστό φράγμα: μόνο πρόταση, μόνο για νέο ψάρι «τώρα» και «εδώ» */
  var fsNo=false, fsNb=h('div',{class:'wsnb',hidden:true,role:'status'});
  function fsNearTx(){ if(e||fsNo||pfSel.value==='lake'||!B.damNear) return ''; try{ if(Math.abs(Date.now()-(Date.parse(when.value)||Date.now()))>15*60000) return ''; var p=B.lastPos?B.lastPos():null, g=curLL(); if(!p||!g||(p.t&&Date.now()-p.t>30*60000)||Math.abs(p.lat-g.lat)>0.01||Math.abs(p.lon-g.lon)>0.01) return ''; var n=B.damNear(g.lat,g.lon); return n?T('Είσαι στο φράγμα; · ','At the reservoir? · ')+n:''; }catch(x){ return ''; } }
  function fsNear(){ var t=fsNearTx(); fsNb.hidden=!t; fsNb.replaceChildren(); if(t) fsNb.append(h('span',{text:t}),h('button',{type:'button',class:'wslk',text:T('Βάλε λίμνη','Set lake'),onclick:function(){ fsOpen(true,t); }}),h('button',{type:'button',class:'wslk x','aria-label':T('Όχι, άφησέ το','No, leave it'),text:'✕',onclick:function(){ fsNo=true; fsNear(); }})); }
  var fsLine=h('button',{type:'button',class:'bfline ncwhen ncfs','aria-expanded':'false',onclick:function(){ fsOpen(true); }},h('span',{class:'ncwi','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 15c2 2 4 2 6 0s4-2 6 0 4 2 6 0"/><path d="M3 19c2 2 4 2 6 0s4-2 6 0 4 2 6 0"/><path d="M12 3v8"/><path d="M9 8l3 3 3-3"/></svg>'}),h('span',{class:'bfll',text:T('Ψάρεμα','Fishing')}),fsTx,h('i',{text:'›'}));
  var gfsTx=h('span',{class:'bflt wsr'}), gfsLine=h('button',{type:'button',class:'bfline ncwhen ncfs ncfsro',onclick:function(){ fsOpen(true); }},h('span',{class:'bfll',text:T('Ψάρεμα','Fishing')}),gfsTx,h('small',{class:'ncfsh',text:T('Αλλαγή ›','Change ›')}));
  pfSel.addEventListener('change',function(){ if(!ctxOn) ctxU=null; setTimeout(fsPaint,0); });
  /* nc249: αλλαγή ψαρέματος από/προς ψαροντούφεκο → καθαρίζουν μέθοδος, αρματωσιά, δόλωμα, τεχνητό και σετ· ο εξοπλισμός ξαναδιαβάζεται για το νέο ψάρεμα
     (ψαροντούφεκο: μόνο όπλα και σετ ψαροντούφεκου). Πριν, το ψαροντούφεκο κρατούσε «Jigging», καλάμι και ζόκα από το σκάφος. */
  var pfPrev=prof;
  pfSel.addEventListener('change',function(){ var was=pfPrev; wk=pfSel.value==='river'?'river':''; prof=pfPrev=(pfSel.value==='river'?'lake':pfSel.value); if(was!==prof&&!e&&!lnTouched){ try{ ln=null; ldep=null; anch=''; light=''; reel=''; lnAuto=false; }catch(x){} } /* nc258 γ3: η γραμμή/φως/μηχανάκι του προηγούμενου ψαριού άλλου «Ψάρεμα» δεν περνούν κρυφά */ if(famOf(was)!==famOf(prof)){ try{ pfReset(); }catch(x){} try{ chipsDraw(); }catch(x){} } else { try{ if(rigSel&&!rigList('B').concat(rigList('V')).some(function(r){ return r[0]===rigSel; })){ rigSel=''; if(rigAuto){ tech.value=''; rigAuto=false; } } }catch(x){}
      try{ var tv0=tcan(techStore(tech.value)); if(tv0&&!techAuto()&&!methOf(tv0)){ var oth=[]; (METH[was]||[]).forEach(function(m){ oth=oth.concat(m[6]); }); Object.keys(SQM).forEach(function(g){ if(SQM[g][was]) oth=oth.concat(SQM[g][was][6]); }); if(oth.indexOf(tv0)>=0){ tech.value=''; gUser.meth=false; try{ syncTech(); }catch(x){} } } }catch(x){} } /* nc263: μέθοδος μόνο του σκάφους (π.χ. Συρτή αφρού) δεν μένει στην ακτή */ applyProf(true); }); /* nc258 (έλεγχος γ2): σε κάθε αλλαγή θάλασσα↔λίμνη↔ψαροντούφεκο ξαναφιλτράρονται τεχνητά/σετ/αρματωσιά/δόλωμα (πριν μόνο για ψαροντούφεκο) */
  /* πότε / πού σε μία γραμμή */
  /* 1.11.7: με «Ώρες που τσιμπούσαν» η ώρα του ψαριού = «Από» (δεν γράφεται δεύτερη ώρα)· μένει μόνο η ημερομηνία */
  var whenDate=h('input',{type:'date','aria-label':T('Ημερομηνία','Date')}), whenFld=field(T('Πότε','When'),when), dateFld=field(T('Ημερομηνία','Date'),whenDate,T('Η ώρα παίρνεται από τις «Ώρες που τσιμπούσαν».','The time comes from “Hours they were biting”.')); dateFld.hidden=true;
  var wwBox=h('div',{class:'bfww',hidden:true},whenFld,dateFld,h('div',{class:'fld'},h('span',{text:T('Πού','Where')}),wPick,h('span',{class:'vh'},where,whereNote)),cwrap);
  /* nc250 1.14.250 (Dinos 11/12 22:50): γρήγορη ώρα όπως το mockup: Τώρα / 15′ / 1 ώρα, Σήμερα / Χθες / Προχθές, −5′ / +5′. Η ακριβής ώρα μένει από κάτω. Ίδιο πεδίο (when). */
  function locStr(d){ return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())+'T'+B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
  function curWhen(){ var d=when.value?new Date(when.value):null; return d&&!isNaN(d)?d:new Date(); }
  var wcK='', wcFut=h('p',{class:'wn ncwfut',hidden:true,role:'status',text:T('Η ώρα είναι στο μέλλον. Έλεγξέ την.','The time is in the future. Check it.')});
  function setWhen(d,k){ when.value=locStr(d); wcK=k||''; ['input','change'].forEach(function(t){ try{ when.dispatchEvent(new Event(t,{bubbles:true})); }catch(x){} }); wcK=k||''; wcPaint(); }
  function wcBtn(k,lb,fn){ return h('button',{type:'button',class:'chip ncwc',data:{k:k},text:lb,onclick:function(){ fn(); }}); }
  var wcQuick=h('div',{class:'chips ncwcq',role:'group','aria-label':T('Πότε','When')},
      wcBtn('now',T('Τώρα','Now'),function(){ setWhen(new Date(),'now'); }),
      wcBtn('m15',T('15′ πριν','15′ ago'),function(){ setWhen(new Date(Date.now()-15*60000),'m15'); }),
      wcBtn('h1',T('1 ώρα πριν','1 h ago'),function(){ setWhen(new Date(Date.now()-3600000),'h1'); }));
  function dayAgo(n){ var d=curWhen(), t=new Date(); t.setDate(t.getDate()-n); t.setHours(d.getHours(),d.getMinutes(),0,0); if(n===0&&t.getTime()>Date.now()+60000) t=new Date(); return t; }
  var wcDay=h('div',{class:'chips ncwcd',role:'group','aria-label':T('Μέρα','Day')},
      wcBtn('d0',T('Σήμερα','Today'),function(){ wcDayGo(0); }),
      wcBtn('d1',T('Χθες','Yesterday'),function(){ wcDayGo(1); }),
      wcBtn('d2',T('Προχθές','2 days ago'),function(){ wcDayGo(2); }));
  /* nc251: με «Ώρες που τσιμπούσαν» η ώρα έρχεται από το «από»· τα κουμπιά μέρας αλλάζουν μόνο την ημερομηνία, τα κουμπιά ώρας κρύβονται */
  function wcWin(){ try{ return !dateFld.hidden; }catch(x){ return false; } }
  function wcDayGo(n){ if(wcWin()){ var t=new Date(); t.setDate(t.getDate()-n); whenDate.value=t.getFullYear()+'-'+B.pad(t.getMonth()+1)+'-'+B.pad(t.getDate()); try{ winSync(); }catch(x){} wcK=''; wcPaint(); return; } setWhen(dayAgo(n),n?'':wcK); }
  var wcT=h('b',{class:'ncwct'}), wcStep=h('div',{class:'ncwcs'},
      h('button',{type:'button',class:'chip ncwcm','aria-label':T('5 λεπτά νωρίτερα','5 minutes earlier'),text:'−5′',onclick:function(){ setWhen(new Date(curWhen().getTime()-5*60000),''); }}),wcT,
      h('button',{type:'button',class:'chip ncwcp','aria-label':T('5 λεπτά αργότερα','5 minutes later'),text:'+5′',onclick:function(){ setWhen(new Date(curWhen().getTime()+5*60000),''); }}));
  function wcPaint(){ try{ var d=curWhen(), dd=Math.round((Date.now()-d.getTime())/60000), t0=new Date(); t0.setHours(0,0,0,0); var days=Math.round((t0.getTime()-new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime())/864e5);
      if(!wcK){ wcK=Math.abs(dd)<6?'now':''; }
      [].forEach.call(wcQuick.children,function(c){ c.setAttribute('aria-pressed',String(c.dataset.k===wcK)); });
      [].forEach.call(wcDay.children,function(c){ c.setAttribute('aria-pressed',String(c.dataset.k==='d'+days)); });
      wcT.textContent=d.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short',day:'numeric',month:'short'})+' · '+B.pad(d.getHours())+':'+B.pad(d.getMinutes());
      var wo=wcWin(); wcQuick.hidden=wo; wcStep.hidden=wo;
      wcFut.hidden=!(d.getTime()>Date.now()+60000); }catch(x){} }
  when.addEventListener('input',function(ev){ if(ev.isTrusted) wcK=''; wcPaint(); }); when.addEventListener('change',function(ev){ if(ev.isTrusted) wcK=''; wcPaint(); });
  /* nc253 1.14.253 (spec §1b «On the track»): μπάρα πάνω στη διαδρομή της εξόδου που τρέχει· σύρεις → ώρα και θέση από το ίδιο σημείο της διαδρομής.
     Μόνο σε νέο ψάρι με ενεργή έξοδο και ≥ 2 σημεία. Η θέση μπαίνει ως «Γράψε συντεταγμένες». */
  var trkBox=null; (function(){ try{ var P=[];
    if(e){ /* nc256: παλιό ψάρι → η διαδρομή που κράτησε η έξοδός του (track + trackT από την έναρξη) */ var tr=e.trip&&S.raw('trips').filter(function(x){ return !x.deleted&&(x.id===e.trip||x.sid===e.trip); })[0];
      if(!tr||!Array.isArray(tr.track)||!Array.isArray(tr.trackT)||!(tr.startMs>0)) return; for(var i=0;i<tr.track.length&&i<tr.trackT.length;i++){ var q=tr.track[i]; if(q&&typeof q[0]==='number'&&typeof q[1]==='number') P.push([q[0],q[1],tr.startMs+tr.trackT[i]*1000]); } }
    else if(PT){ P=PF1.track(PT); }
    else { var a2=B.trip&&B.trip.active&&B.trip.active(); if(!a2) return; var t=ls.get('alkyon-track',null); P=t&&Array.isArray(t.pts)?t.pts.filter(function(q){ return typeof q[0]==='number'&&typeof q[1]==='number'&&q[2]; }):[]; }
    if(P.length<2) return;
    if(P.length>400){ var st2=Math.ceil(P.length/400); P=P.filter(function(q,i){ return i%st2===0||i===P.length-1; }); }
    var v0=PT&&!e?0:P.length-1; if(e){ try{ var em=new Date(e.date+'T'+(e.time||'00:00')).getTime(), bd=1e15; P.forEach(function(q,i){ var d=Math.abs(q[2]-em); if(d<bd){ bd=d; v0=i; } }); }catch(x){} }
    var rg=h('input',{type:'range',min:'0',max:String(P.length-1),step:'1',value:String(v0),class:'nctrk','aria-label':T('Στη διαδρομή','On the track')}), lb=h('small',{class:'nctrkl',text:''});
    function hm(ms){ if(PT&&!e) return PF1.wall(ms,PF1.tz(PT)).slice(11); var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
    function show(){ var q=P[+rg.value]; lb.textContent=hm(q[2])+' · '+q[0].toFixed(4)+', '+q[1].toFixed(4)+(!e&&!PT&&+rg.value===P.length-1?T(' · τώρα',' · now'):''); }
    function go(){ var q=P[+rg.value]; show(); try{ if(PT&&!e) pPick('exact',q[2],true); else setWhen(new Date(q[2]),'trk'); }catch(x){} try{ where.value='coord'; wTouched=true; pAp=false; showCoord({lat:q[0],lon:q[1]}); if(cbx) cbx.set(q[0],q[1]); cwrap.hidden=false; trkUsed=true; trkLL={lat:q[0],lon:q[1]}; paintW(); }catch(x){} }
    rg.addEventListener('input',go); show();
    trkBox=h('div',{class:'fld nctrkbox'},h('span',{text:T('Στη διαδρομή','On the track')}),rg,lb,h('small',{class:'sub',text:T('Σύρε στο σημείο της διαδρομής που τσίμπησε: αλλάζουν ώρα και θέση μαζί.','Slide to where it bit on your track: time and position change together.')})); }catch(x){} })();
  var trkUsed=false, trkLL=null;
  var wcBox=h('div',{class:'fld ncwcbox'},h('span',{text:T('Πότε','When')}),wcQuick,wcDay,wcStep,wcFut,trkBox);
  wwBox.insertBefore(wcBox,wwBox.firstChild); try{ whenFld.firstChild.textContent=T('Ακριβής ώρα','Exact time'); }catch(x){} wcPaint();
  var wwTx=h('span',{class:'bflt'});
  function wwPaint(){ var v=when.value||'', d=v?new Date(v):null, now=Math.abs(Date.now()-(d?d.getTime():0))<6*60000;
    var wt=now?T('Τώρα','Now')+' '+B.pad(d.getHours())+':'+B.pad(d.getMinutes()):(d?d.toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'short'})+' '+B.pad(d.getHours())+':'+B.pad(d.getMinutes()):'–');
    if(wA&&wA.value&&wB&&wB.value&&d) wt=d.toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'short'})+' '+wA.value+'–'+wB.value; /* 1.11.7 */
    var o=where.options[where.selectedIndex], cg0=where.value==='coord'&&cbx&&cbx.get(), wh=where.value==='gps'?(pos?fmtLL(pos.lat,pos.lon):T('Η θέση μου (GPS)','My position (GPS)')):cg0?fmtLL(cg0.lat,cg0.lon):(o?o.text.replace(/^★ |^📍 /,''):'');
    var ns=where.value==='gps'&&pos?nearSpot(pos.lat,pos.lon):null; if(PT||pM){ var pd=v?new Date(v.slice(0,10)+'T12:00').toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'short'}):'–'; wt=pd+' · '+(pM==='none'?T('άγνωστη ώρα','unknown time'):!pM?T('διάλεξε ώρα','pick a time'):(pM==='h'?'~':'')+(wA&&wA.value&&wB&&wB.value?wA.value+'–'+wB.value:v.slice(11,16))); if(PT&&!e&&where.value==='at') wh=pAp?T('≈ θέση','≈ spot'):T('διαδρομή','track'); }
    wwTx.textContent=wt+' · '+(ns?'★ '+ns.name:wh);
    try{ wwLine.classList.toggle('ncamber',!(now&&where.value==='gps')&&!(e&&where.value==='keep')); }catch(x){} } /* newcatch-a: πορτοκαλί όταν δεν είναι «τώρα · εδώ», ώστε παλιό ψάρι να μη γραφτεί κατά λάθος ως τώρα */
  var wwLine=h('button',{type:'button',class:'bfline ncwhen',onclick:function(){ wwOpen(wwBox.hidden); }},h('span',{class:'ncwi','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/></svg>'}),h('span',{class:'bfll',text:T('Πότε · Πού','When · Where')}),wwTx,h('i',{text:'›'})); /* newcatch-a: ανοίγει το «Πότε & πού» μέσα στη φόρμα */
  when.addEventListener('change',function(){ /* m-past-fish: ό,τι άλλο αλλάξει την ώρα = ακριβής· αλλαγή μόνο μέρας δεν επινοεί ώρα */ if(!pSet&&(PT||pM)){ var hm1=(when.value||'').slice(11,16); if(hm1!==pHm){ pM='exact'; pHm=hm1; pMarks(); } } });
  when.addEventListener('change',wwPaint); where.addEventListener('change',wwPaint);
  /* 1.9.54: παλιό ψάρι (ώρα πάνω από 3 ώρες πριν) και «Πού» = η θέση μου τώρα, χωρίς να το διάλεξες: η θέση σου τώρα (π.χ. σπίτι) δεν είναι εκεί που πιάστηκε.
     Γίνεται «Χωρίς θέση», ανοίγει το «Πού» και λέει να διαλέξεις στον χάρτη ή σημείο. */
  var wTouched=false, oldHint=h('p',{class:'wn oldhint',hidden:true,role:'status',text:T('Παλιό ψάρι: η θέση σου τώρα δεν είναι εκεί που το έπιασες. Πάτα «Στον χάρτη» ή «Σημείο μου».','Older catch: where you are now is not where you caught it. Tap “On the map” or “My spot”.')});
  wPick.insertBefore(oldHint,wPick.children[1]||null);
  wPick.addEventListener('click',function(){ wTouched=true; oldHint.hidden=true; },true);
  function oldCheck(){ if(e||PT||wTouched||where.value!=='gps') return; var d=when.value?new Date(when.value):null; if(!d||isNaN(d)||Date.now()-d.getTime()<3*3600000) return;
    setW('none'); oldHint.hidden=false; wwOpen(true); }
  when.addEventListener('change',oldCheck); when.addEventListener('input',oldCheck); locP.then(function(){ wwPaint(); depFollow(); }); wwPaint();
  /* βάθος από τον χάρτη βυθού όταν δεν το έγραψες (εκτίμηση, σημειώνεται) */
  var depNote=h('small',{class:'wn depnote',hidden:true}), depAuto=false, depSrc=null; /* m-fc-fix3 E2: η πηγή του αυτόματου βάθους αποθηκεύεται (depthSrc) */
  /* sect-a 1.14.226: «Έπιασα εδώ» από την Τομή βυθού → βάθος από την τομή (με την πηγή του) */
  if(!e&&opt&&opt.depth!=null){ var U0=window.AlkyonUnits, dv=U0&&U0.depthOut?U0.depthOut(opt.depth):opt.depth; dep.value=String(Math.round(dv*10)/10); depNote.hidden=!opt.depthNote; depNote.textContent=opt.depthNote||''; }
  /* 1.13.7: το βάθος ακολουθεί τη θέση που διάλεξες (GPS, χάρτης, συντεταγμένες, σημείο), όχι μόνο το GPS */
  function effPos(){ var v=where.value, g; if(v==='gps') return pos; if(v==='coord'){ g=cbx&&cbx.get(); return g&&isFinite(g.lat)&&isFinite(g.lon)?g:null; }
    if(v.slice(0,2)==='s:'){ g=S.get('spots',v.slice(2)); return g&&typeof g.lat==='number'?g:null; } if(v==='at') return opt&&opt.at||null; if(v==='keep') return e&&typeof e.lat==='number'?{lat:e.lat,lon:e.lon}:null; return null; }
  var depKey='';
  function depFollow(){ var p=effPos(), k=p?p.lat.toFixed(4)+','+p.lon.toFixed(4):''; if(k===depKey) return; var first=!depKey; depKey=k; if(e&&where.value==='keep') return;
    if(depAuto||(!first&&!dep.value)){ dep.value=''; depAuto=false; depNote.hidden=true; } if(p) autoDepth(); }
  function autoDepth(){ var p=effPos(); if((e&&where.value==='keep')||dep.value||!p||!B.depthAt||prof!=='boat') return; /* forms-1202: αυτόματο βάθος μόνο για σκάφος (όχι ακτή, λίμνη, ψαροντούφεκο) */ var k=depKey; B.depthAt(p.lat,p.lon).then(function(v){ if(v==null||v<1||dep.value||k!==depKey) return; var Lp=B.landPtNow?B.landPtNow(p.lat,p.lon):null; if(Lp&&(/^(land|edge)$/.test(Lp.k)||(Lp.k==='unknown'&&Lp.cov&&!/^(sounder|mine)$/.test(B.lastDepthSrc)))) return; /* m-depth-land: πάνω σε στεριά / βράχια ούτε μέτρηση δίπλα γεμίζει μόνη της */ var U=window.AlkyonUnits, o=U&&U.depthOut?U.depthOut(v):Math.round(v);
      dep.value=String(Math.round(o)); depAuto=true; depNote.hidden=false; var src=B.lastDepthSrc; /* 1.10.12: από το βυθόμετρο ή τον «Βυθό μου» όταν υπάρχουν */
      depSrc=src||'chart'; depNote.textContent=src==='sounder'?T('βάθος από το βυθόμετρο','depth from the sounder'):src==='mine'?T('βάθος από τον «Βυθό μου» (το βυθόμετρό σου)','depth from “My depths” (your sounder)'):'≈ '+T('βάθος από ','depth from ')+(B.depthSrcTxt?B.depthSrcTxt(src):T('τον χάρτη','the chart'))+T('· άλλαξέ το αν ξέρεις το πραγματικό','; change it if you know the real one'); }).catch(function(){}); }
  dep.addEventListener('input',function(){ depAuto=false; depNote.hidden=true; });
  /* εξοπλισμός σε μία γραμμή (τα επιλεγμένα· πάτα για αλλαγή) */
  var lbf=B.lureBiteFields?B.lureBiteFields(e):null;
  var tkWrap=h('div',{class:'bftk',hidden:true},tkBox,tkDet,tkLostBox,tkSug), tkTx=h('span',{class:'bflt'});
  function tkPaint(){ var nm=tkSel.map(function(id){ var x=tkItems.filter(function(y){ return y.id===id; })[0]; return x&&x.type==='set'?x.name:null; }).filter(Boolean);
    var other=tkSel.filter(function(id){ var x=tkItems.filter(function(y){ return y.id===id; })[0]; return x&&x.type!=='set'&&!(wiOn&&x.type==='lure'); }).length;
    tkTx.textContent=nm.length?nm.join(', '):(other?other+T(' επιλεγμένα',' selected'):T('κανένας','none')); try{ askPaint(); }catch(x){} }
  /* 1.12.8: η γραμμή «Εξοπλισμός» φαίνεται πάντα· χωρίς καταχωρισμένο εξοπλισμό πάει στη σελίδα για να τον προσθέσεις */
  var tkLine=tkItems.length?h('button',{type:'button',class:'bfline',onclick:function(){ tkWrap.hidden=!tkWrap.hidden; tkLine.classList.toggle('open',!tkWrap.hidden); }},h('span',{class:'bfll',text:T('Εξοπλισμός','Tackle')}),tkTx,h('i',{text:'✎'}))
    :h('button',{type:'button',class:'bfline',onclick:function(){ goTackle(''); }},h('span',{class:'bfll',text:T('Εξοπλισμός','Tackle')}),h('span',{class:'bflt mut',text:T('Πρόσθεσε τον εξοπλισμό σου','Add your tackle')}),h('i',{text:'＋'}));
  tkBox.addEventListener('click',function(){ setTimeout(tkPaint,30); }); tkPaint();
  /* τεχνική: στη συρτή συμπληρώνεται μόνη της· κουμπιά δολωμάτων από το ιστορικό */
  try{ if(!e&&!tech.value&&prof==='boat'&&B.troll&&B.troll.on&&B.troll.on()){ /* nc262: όχι συρτή σε ακτή/λίμνη */ var tc=B.troll.cfg?B.troll.cfg():null; tech.value=techShow(tc&&tc.mode==='bottom'?'Συρτή βυθού':'Συρτή αφρού'); } }catch(x){}
  var techChips=h('div',{class:'chips qchips'}); (function(){ var tseen={}, u=uniq(all.map(function(b){ return b.tech; })).filter(function(v){ var k=techShow(window.techCanon?window.techCanon(v):v).toLowerCase(); if(tseen[k]||/^(δίχτυ|δίχτυα|παραγάδι|κιούρτος|κλουβί|net|nets|longline|pot|trap)$/i.test(v.trim())||/^(net|longline|pot|trap)$/.test(k)) return false; tseen[k]=1; return true; }).slice(0,4);   /* 1.14.49: χωρίς διπλά και χωρίς εργαλεία (δίχτυ, παραγάδι) στις τεχνικές καλαμιού */ u.forEach(function(v){ techChips.append(h('button',{type:'button',class:'chip sm',data:{v:v},text:techShow(v),onclick:function(){ tech.value=techShow(v); syncTech(); }})); }); techChips.hidden=!u.length; })();
  /* 1.9.59: το chip που ταιριάζει με το πεδίο φαίνεται επιλεγμένο (και στην τεχνική, και όταν ανοίγεις παλιό ψάρι ή γράφεις με το χέρι). Πριν, η τεχνική σύγκρινε το μεταφρασμένο κείμενο και δεν άναβε ποτέ. */
  function syncTech(){ var cur=techStore(tech.value); [].forEach.call(techChips.children,function(c){ c.setAttribute('aria-pressed',String(!!cur&&(c.dataset.v===cur||techStore(c.dataset.v)===cur))); }); }
  function syncBait(){ var cur=String(bait.value||'').trim().toLowerCase(); [].forEach.call(baitChips.children,function(c){ c.setAttribute('aria-pressed',String(!!cur&&String(c.dataset.v||c.textContent).trim().toLowerCase()===cur)); }); }
  [].forEach.call(baitChips.children,function(c){ c.addEventListener('click',function(){ setTimeout(syncBait,0); }); });
  tech.addEventListener('input',syncTech); bait.addEventListener('input',syncBait); setTimeout(function(){ syncTech(); syncBait(); },0);
  /* 1.12.7: δόλωμα και τεχνική σε ένα σημείο: πεδίο και από κάτω τα πρόσφατα (πριν ήταν δύο φορές, κουμπιά εδώ και πεδία στις «Λεπτομέρειες») */
  var btRow=h('div',{class:'g2 bfbt2'},(baitCol=h('div',{class:'bfbtc'},field(T('Δόλωμα','Bait'),bait),baitChips)),(techCol=h('div',{class:'bfbtc'},field(T('Τεχνική','Technique'),tech),techChips)));
  /* forms-1202 (Dinos 2/12/2026): καλαμάρι, σουπιά, χταπόδι κ.λπ.: η φόρμα κρατά ό,τι χρειάζεται (τεχνητό, φως, βάθος, πόσα) και κρύβει το δόλωμα
     (μένει αν το ψάρι έχει ήδη δόλωμα). Μέγεθος με ένα πάτημα: Μικρό / Μεσαίο / Μεγάλο· αν γράψεις εκατοστά/κιλά διαλέγεται μόνο του.
     Όρια: καλαμάρι μήκος σώματος < 15 / 15–25 / > 25 cm· σουπιά < 0,3 / 0,3–1 / > 1 kg· χταπόδι < 0,5 / 0,5–1,5 / > 1,5 kg. */
  var CEPH_LA=window.AlkyonSpGroup.CEPH_LA, CEPH_NM=window.AlkyonSpGroup.CEPH_NM; /* κοινός κανόνας, spgroup.js */
  function cephKind(){ var la=String(pickLa||latinOf(sp.value)||''), nm=String(sp.value||''); if(!CEPH_LA.test(la)&&!CEPH_NM.test(nm)) return '';
    if(/^(sepioteuthis|loligo|alloteuthis|todarodes|illex|ommastrephes)/i.test(la)) return 'squid'; /* nc263: το σουπιοκαλάμαρο είναι καλαμάρι (μήκος μανδύα) */
    if(/^(sepia|sepiola|rossia)/i.test(la)||/σουπι|cuttle/i.test(nm)) return 'cuttle'; if(/^(octopus|eledone)/i.test(la)||/χταπ|μοσχι|octop/i.test(nm)) return 'octo'; return 'squid'; }
  var SZN={s:T('Μικρό','Small'),m:T('Μεσαίο','Medium'),l:T('Μεγάλο','Large')}, szV=e&&e.sz||'', szManual=!!(e&&e.sz);
  var szChips=h('div',{class:'chips sm bfszc',role:'group','aria-label':T('Μέγεθος','Size')},['s','m','l'].map(function(k){ return h('button',{type:'button',class:'chip',data:{v:k},'aria-pressed':String(szV===k),text:SZN[k],onclick:function(){ if(szBox.classList.contains('ncszmin')){ szOpen=true; szPaint(); return; } szV=szV===k?'':k; szManual=!!szV; szPaint(); }}); }));
  var szHint=h('small',{class:'bfszh'}), szBox=h('div',{class:'fld bfsz',hidden:true},h('span',{class:'ncszl'},h('span',{text:T('Μέγεθος','Size')}),szHint),szChips);
  var szOpen=false, szHome=null, szNext=null; /* newcatch-a: όταν το μέγεθος βγήκε μόνο του από μήκος/βάρος, μένει μία μικρή γραμμή· πάτημα = ανοίγει */
  function szPaint(){ var mn0=szBox&&szBox.classList.contains('ncszmin'); [].forEach.call(szChips.children,function(c){ c.setAttribute('aria-pressed',String(c.dataset.v===szV)); c.removeAttribute('aria-expanded'); c.removeAttribute('aria-label'); }); try{ var mn=!!(form&&form.classList.contains('bf3')&&szV&&!szManual&&!szOpen&&(+len.value||+kg.value)); szBox.classList.toggle('ncszmin',mn);
      var lf=((cephKind()==='squid'&&+len.value)?len:kg).closest('.fld'); if(mn&&lf&&szBox.parentNode!==lf){ if(!szHome){ szHome=szBox.parentNode; szNext=szBox.nextSibling; } lf.append(szBox); } else if(!mn&&szHome&&szBox.parentNode!==szHome){ szHome.insertBefore(szBox,szNext&&szNext.parentNode===szHome?szNext:null); }
      if(mn){ var cc=szChips.querySelector('[aria-pressed=true]'); if(cc){ cc.setAttribute('aria-expanded','false'); cc.setAttribute('aria-label',T('Μέγεθος: ','Size: ')+SZN[szV]+T(', αλλαγή',', change')); } }
      else if(mn0&&szOpen){ var c2=szChips.querySelector('[aria-pressed=true]'); if(c2) setTimeout(function(){ try{ c2.focus(); }catch(x){} },0); } }catch(x){} } /* μικρό: μέσα στην κάρτα του μήκους, χωρίς δική του γραμμή */
  function szAuto(){ if(szManual) return; var k=cephKind(), L=+len.value||0, W=+kg.value||0, v='';
    if(k==='squid'&&L>0) v=L<15?'s':L<=25?'m':'l'; else if(k==='cuttle'&&W>0) v=W<0.3?'s':W<=1?'m':'l'; else if(k==='octo'&&W>0) v=W<0.5?'s':W<=1.5?'m':'l';
    else if(k==='squid'&&W>0) v=W<0.1?'s':W<=0.3?'m':'l';
    szV=v; szPaint(); } /* εξωτερικός έλεγχος: χωρίς τιμή → και χωρίς αυτόματο μέγεθος (όχι παλιό «Μεσαίο») */
  function cephSync(){ if(!szBox) return; var k=cephKind(), on=!!k&&!miss.checked; szBox.hidden=!on; form.classList.toggle('bfceph',on);
    if(baitCol) baitCol.hidden=prof==='spear'&&!(e&&e.bait)&&!bait.value.trim(); /* ψαροντούφεκο: χωρίς δόλωμα · nc260: τα κεφαλόποδα έχουν πάλι Δόλωμα/Ζωντανό (ζωντανή γαρίδα, ψαράκι με φελλό, βελόνα θράψαλου) */
    /* Dinos 2/12 13:30: η ετικέτα μένει «Μήκος (cm)» για να είναι στην ίδια ευθεία με Βάρος/Βάθος· το «μήκος σώματος» το λέει η γραμμή κάτω από το Μέγεθος */
    szHint.textContent=on?(k==='squid'?T('Μικρό < 15 cm · Μεσαίο 15–25 · Μεγάλο > 25 (μήκος σώματος)','Small < 15 cm · Medium 15–25 · Large > 25 (body length)'):k==='cuttle'?T('Μικρό < 0,3 kg · Μεσαίο 0,3–1 · Μεγάλο > 1','Small < 0.3 kg · Medium 0.3–1 · Large > 1'):T('Μικρό < 0,5 kg · Μεσαίο 0,5–1,5 · Μεγάλο > 1,5','Small < 0.5 kg · Medium 0.5–1.5 · Large > 1.5')):'';
    try{ var RG={squid:['<15','15–25','>25'],cuttle:['<0,3','0,3–1','>1'],octo:['<0,5','0,5–1,5','>1,5']}[k]; if(form&&form.classList.contains('bf3')&&RG){ [].forEach.call(szChips.children,function(c,i){ c.replaceChildren(h('b',{text:SZN[c.dataset.v]}),h('small',{text:RG[i]})); }); szHint.textContent=k==='squid'?T('cm μανδύα','cm mantle'):'kg'; } }catch(x){} /* newcatch-a: τα όρια μέσα στα κουμπιά, σε μία γραμμή */
    if(on) szAuto(); wiPaint(); }
  /* with-what 1.14.206: πλέγμα τεχνητών + καρτέλες. Ένα τεχνητό ανά ψάρι (πάτημα σε άλλο αλλάζει την επιλογή)· τα παλιά ψάρια με πολλά τα δείχνουν όλα επιλεγμένα. */
  var KTECH={jig:'Jigging',micro:'Jigging',inch:'Jigging',slow:'Slow jigging',tai:'Tai Rubber',egi:'Καλαμαριέρα',troll:'Συρτή αφρού',trsq:'Συρτή καλαμαριών',skirt:'Συρτή αφρού',feather:'Συρτή αφρού',
    minnow:'Spinning',popper:'Spinning',pencil:'Spinning',crank:'Spinning',jerk:'Spinning',soft:'Spinning',head:'Spinning',spoon:'Spinning',spin:'Spinning',vib:'Spinning',octo:'Σαλαγκιά',sabiki:'Τσαπαρί'};
  function wiTech(k){ var v=KTECH[k]; if(!v||prof==='spear') return ''; if(prof==='lake'){ if(v!=='Spinning') return ''; return k==='soft'?'Soft plastic (black bass)':k==='spin'?'Μικρό spinner (πέρκα)':v; } if(prof==='shore'){ if(v==='Σαλαγκιά') return 'Χταποδιέρα από ακτή'; if(k==='popper'||k==='pencil') return 'Popping / stickbait'; if(!(v==='Spinning'||v==='Jigging'||v==='Καλαμαριέρα'||v==='Τσαπαρί')) return ''; } else if(k==='popper'||k==='pencil') v='Popping / stickbait'; else if(k==='head'&&String(bait.value||'').trim()) v='Ζόκα'; /* nc263: κεφάλι με δόλωμα στο σκάφος = ζόκα */ return autoMap(v); }
  /* nc258 (εξωτερικός έλεγχος): το AUTO πέφτει πάντα σε στυλ μιας κάρτας — του είδους (σουπιά/θράψαλο/καλαμάρι) πρώτα· αρματωσιές που δεν είναι μέθοδος → «Βυθού» κ.λπ. */
  function autoMap(v,live){ if(!v) return ''; var g=''; try{ g=cephGrp(); }catch(x){}
    try{ if(cephKind()==='octo'&&/^(Καλαμαριέρα|Σαλαγκιά|Χταποδιέρα από ακτή)$/.test(v)) return prof==='shore'?'Χταποδιέρα από ακτή':prof==='boat'?'Σαλαγκιά':v; }catch(x){} /* nc263: χταπόδι σε καλαμαριέρα → η μέθοδος του χταποδιού */
    if(prof==='boat'&&live&&/^(Βυθού|Ζόκα|Κλέφτες|Μολύβι φύλακας|Κοντοφύλακας|Ζωντανό δόλωμα)$/.test(v)) return g==='cut'?'Ζωντανή γαρίδα ή ψαράκι':g==='sq'?'Ζωντανό ψαράκι με φελλό':'Καθετή με ζωντανό'; /* nc258 γ2: με ζωντανό δόλωμα */
    if(g==='cut'){ if(v==='Καλαμαριέρα') return 'Καλαμαριέρα αργά στον βυθό'; if(v==='Ζωντανό δόλωμα'||v==='Καθετή με ζωντανό') return 'Ζωντανή γαρίδα ή ψαράκι'; }
    if(g==='thr'&&(v==='Καλαμαριέρα'||v==='Βελόνα θράψαλου')&&prof==='boat') return 'Θραψαλιέρες βαθιά';
    if(g==='sq'&&(v==='Ζωντανό δόλωμα'||v==='Καθετή με ζωντανό'||(live&&v==='Με πλωτήρα'))) return 'Ζωντανό ψαράκι με φελλό';
    if(prof==='boat'){ if(v==='Ζωντανό δόλωμα') return 'Καθετή με ζωντανό'; if(v==='Βελόνα θράψαλου') return 'Θραψαλιέρες βαθιά'; if(/^(Ζόκα|Κλέφτες|Μολύβι φύλακας|Κοντοφύλακας)$/.test(v)) return 'Βυθού'; }
    if(prof==='shore'){ if(v==='Ζόκα') return 'Light / ultralight'; if(/^(Κλέφτες|Μολύβι φύλακας|Κοντοφύλακας)$/.test(v)) return 'Βυθού'; }
    return v; }
  var wiTab='lure', wiAutoT=false, wiNote=h('small',{class:'wn winote',hidden:true,text:T('από το τεχνητό','from the lure')}), wiSeg=null, wiBaitP=null, wiBox=null;
  function wiSel(){ return wiLures.filter(function(x){ return tkSel.indexOf(x.id)>=0; }); }
  var spG0=null; function autoSp(){ if(e||!gUser||gUser.pick||gUser.set) return; var g=grpOf(pickLa||latinOf(sp.value)||''); if(!g) return; if(spG0===null){ var lb=st().raw('bites').filter(function(b){ return !b.deleted&&b.tk&&b.tk.length&&famOf(b.prof||'boat')===famOf(prof); }).sort(function(a,b){ return (b._u||0)-(a._u||0); })[0]; spG0=lb?grpOf(lb.latin||latinOf(lb.species||'')||''):g; if(!spG0){ spG0=g; return; } } if(g===spG0) return; spG0=g;
    var ok={}; tkItems.forEach(function(x){ ok[x.id]=1; }); var lt=lastTkG(prof,g,latinOf).filter(function(id){ return ok[id]; }); if(lt.length) tkSel=lt; else { var lw={}; wiLures.forEach(function(y){ lw[y.id]=1; }); tkSel=tkSel.filter(function(id){ return !lw[id]; }); } /* χωρίς ιστορικό της ομάδας: φεύγει μόνο το τεχνητό, μένει το καλάμι */ if(!lnTouched&&g!=='c'){ ln=null; ldep=null; light=''; reel=''; lnAuto=false; } try{ drawTk(); tkPaint(); gPaint(); }catch(x){} } /* nc260: μετά από καλαμάρι, ψάρι δεν ανοίγει με καλαμαριέρα (και ανάποδα) */
  function lnSq(){ try{ var g=cephGrp(); return g==='sq'||g==='thr'||(!sp.value.trim()&&!pickLa); }catch(x){ return false; } }
  function wiPick(x){ if(lpDone){ lpDone=false; return; } if(ln&&(lnTouched||lnSq())){ lnFill(x); return; } if(ln&&!lnTouched) ln=null; /* nc252 · nc260: γραμμή από προηγούμενο ψάρι μόνο για καλαμάρια/θράψαλα */ gUser.pick=true; var on=tkSel.indexOf(x.id)>=0, prev=wiSel()[0]; wiLures.forEach(function(y){ var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); if(!on) tkSel.push(x.id); lkSel='';
    var rgHead=rigSel==='zoka'||rigSel==='tenya';
    if(bol==='set'&&(!prev||prev.id!==x.id||on)){ bol=''; if(!rgHead){ bait.value=''; bTouch=true; bSrc=null; try{ syncBait(); }catch(z){} } } else if(bol==='none'&&(on||!prev||prev.id!==x.id)) bol=''; /* nc263: ζόκα/tenya: το δόλωμα μένει όταν βγάζεις το κεφάλι */
    if(!on){ if(TIPK.indexOf(x.kind||'')<0){ if(String(bait.value||'').trim()) clearBait(); if(rigSel){ rigSel=''; if(rigAuto){ rigAuto=false; tech.value=''; } } bol=''; } else if(String(bait.value||'').trim()&&!rgHead){ bol='set'; } } /* nc263: τεχνητό ΧΩΡΙΣ δόλωμα βγάζει αρματωσιά και δόλωμα· κεφάλι με δόλωμα = «το όρισες» */ /* a2b: το δόλωμα στο τεχνητό μένει μόνο όσο μένει το ίδιο τεχνητό */
    var tv=on?'':wiTech(x.kind||''); if(tv&&(!tech.value.trim()||wiAutoT||rigAuto)){ var tPrev=techStore(tech.value); tech.value=techShow(tv); wiAutoT=true; rigAuto=false; if(tPrev&&tPrev!==tv) methNote=techShow(tv); } else if(on&&wiAutoT){ tech.value=''; wiAutoT=false; }
    wiNote.hidden=!wiAutoT; try{ syncTech(); }catch(z){} drawTk(); tkPaint(); }
  function wiArt(x){ try{ var c=B.lure&&B.lure.colors?B.lure.colors(x):null, a=B.tkArt3d&&B.tkArt3d('lure',x.kind||'other',c&&c.length?c:null); return a?h('span',{class:'wiart',html:a}):h('span',{class:'wiart'}); }catch(z){ return h('span',{class:'wiart'}); } }
  var lpDone=false, lpT=null, wiUse=null;
  function wiOrder(){ if(!wiUse){ wiUse={}; st().raw('bites').forEach(function(b){ if(b.deleted) return; (b.tk||[]).forEach(function(id){ var t=(b._u||0); if(!wiUse[id]||wiUse[id]<t) wiUse[id]=t; }); }); }
    return wiLures.slice().sort(function(a,b){ return (wiUse[b.id]||0)-(wiUse[a.id]||0); }); } /* a2b: πρόσφατα πρώτα (η σειρά δεν αλλάζει όταν πατάς) */
  function wiLost(x){ var i=tkLost.indexOf(x.id), was=i>=0; if(was) tkLost.splice(i,1); else tkLost.push(x.id); drawLost(); wiDraw(); gPaint();
    B.toast(was?T('Δεν χάθηκε: ','Not lost: ')+lossFull(x):T('Το έχασες: ','Lost: ')+lossFull(x)+(x.qty!=null&&!(tkNow(x)>0)?T(' (μόνο καταγραφή, είχες 0)',' (record only, you had 0)'):T(' (−1 στην αποθήκευση)',' (−1 when saved)')),4000,{label:T('Αναίρεση','Undo'),fn:function(){ var j=tkLost.indexOf(x.id); if(was&&j<0) tkLost.push(x.id); if(!was&&j>=0) tkLost.splice(j,1); drawLost(); wiDraw(); gPaint(); }}); }
  function wiDraw(){ wiGrid.replaceChildren(); wiOrder().forEach(function(x){ var on=tkSel.indexOf(x.id)>=0;
      var bt=h('button',{type:'button',class:'wic'+(tkLost.indexOf(x.id)>=0?' wilost':''),data:{id:x.id},'aria-pressed':String(on),title:x.name||'',onclick:function(){ wiPick(x); }},wiArt(x),h('b',{text:x.name||''}),h('small',{text:B.tackleKindShort?B.tackleKindShort(x.kind||'other'):(x.kind||'')}));
      var lpX=0,lpY=0; bt.addEventListener('pointerdown',function(ev){ lpDone=false; lpX=ev.clientX; lpY=ev.clientY; clearTimeout(lpT); lpT=setTimeout(function(){ lpDone=true; setTimeout(function(){ lpDone=false; },700); wiLost(x); },650); });
      bt.addEventListener('pointermove',function(ev){ if(Math.abs(ev.clientX-lpX)+Math.abs(ev.clientY-lpY)>10) clearTimeout(lpT); }); ['pointerup','pointerleave','pointercancel'].forEach(function(ev){ bt.addEventListener(ev,function(){ clearTimeout(lpT); }); }); bt.addEventListener('contextmenu',function(ev){ ev.preventDefault(); });
      wiGrid.append(bt); }); if(typeof lureFilter==='function') try{ lureFilter(); }catch(z){}
    wiGrid.append(h('button',{type:'button',class:'wic wiadd','aria-label':T('Πρόσθεσε τεχνητό','Add a lure'),onclick:function(){ goTackle(''); }},h('span',{class:'wiart',text:'＋'}),h('b',{text:T('Νέο τεχνητό','New lure')}))); }
  function wiPaint(){ if(!wiBox) return; var noBait=!!baitCol.hidden; wiSeg.hidden=noBait; if(noBait) wiTab='lure';
    wiGrid.hidden=wiTab!=='lure'; tkDet.hidden=wiTab!=='lure'; wiBaitP.hidden=wiTab!=='bait';
    [].forEach.call(wiSeg.children,function(b){ b.setAttribute('aria-pressed',String(b.dataset.v===wiTab)); }); }
  if(wiOn){ wiGrid=h('div',{class:'wig nosub',role:'group','aria-label':T('Τα τεχνητά σου','Your lures')});
    wiTab=(e&&e.bait&&!wiSel().length)?'bait':'lure';
    wiSeg=h('div',{class:'seg wiseg',role:'group'},[['lure',T('Τεχνητό','Lure')],['bait',T('Δόλωμα','Bait')]].map(function(k){ return h('button',{type:'button',data:{v:k[0]},text:k[1],onclick:function(){ wiTab=k[0]; wiPaint(); }}); }));
    wiBaitP=h('div',{class:'wibait'},baitCol); tkWrap.removeChild(tkDet);
    wiBox=h('div',{class:'wibox'},wiSeg,wiGrid,tkDet,wiBaitP,h('div',{class:'witech'},techCol,wiNote));
    tech.addEventListener('input',function(){ wiAutoT=false; wiNote.hidden=true; });
    if(!e&&!tech.value.trim()){ var w0=wiSel()[0], t0=w0?wiTech(w0.kind||''):''; if(t0){ tech.value=techShow(t0); wiAutoT=true; wiNote.hidden=false; } } /* νέο ψάρι με το τεχνητό του προηγούμενου: και η τεχνική του */
    wiDraw(); wiPaint(); }
  ['input','change'].forEach(function(ev){ sp.addEventListener(ev,function(){ setTimeout(cephSync,0); }); len.addEventListener(ev,function(){ szAuto(); }); kg.addEventListener(ev,function(){ szAuto(); }); });
  function applyProf(changed){ var boat=prof==='boat', U=window.AlkyonUnits, du=' ('+(U&&U.depthUnit?U.depthUnit():'m')+')';
    /* η ετικέτα μένει «Βάθος (m)» (ίδια ευθεία με Βάρος/Μήκος, Dinos 2/12)· το «αν το ξέρεις» / «κατάδυσης» μπαίνει μέσα στο πεδίο */
    dep.placeholder=prof==='spear'?T('π.χ. 12','e.g. 12'):(prof==='shore'||prof==='lake')?T('αν ξέρεις','if known'):(U&&U.depthUnit?U.depthUnit():'m');
    if(!boat&&depAuto){ dep.value=''; depAuto=false; depNote.hidden=true; }   /* βάθος από χάρτη μόνο για σκάφος */
    if(boat&&changed) autoDepth();
    if(visFld) visFld.hidden=prof!=='spear';
    if(changed){ try{ var o1=form.querySelector('#bfTech'), o2=form.querySelector('#bfBait');
      if(o1) o1.replaceWith(techList(prof,uniq(all.map(function(b){ return b.tech; }))));
      if(o2) o2.replaceWith(datalist('bfBait',uniq(all.map(function(b){ return b.bait; }).concat(commonBaits(famOf(prof)))))); }catch(x){} }
    cephSync(); }
  var spLbl=h('div',{class:'bfspl'},h('span',{text:T('Είδος','Species')}),B.speciesPick||B.loadDeferred?h('button',{class:'linkbtn sm',type:'button',text:'📖 '+T('Λίστα ειδών','Species list'),onclick:function(){ var go=function(){ if(B.speciesPick) B.speciesPick(function(nm){ sp.value=nm; law(); }); }; if(B.speciesPick) go(); else B.loadDeferred().then(go).catch(function(){}); }}):null); /* perf-fix: το datatools.js φορτώνεται λίγο μετά το άνοιγμα */
  /* 1.11.6: παράθυρο τσιμπήματος: από–έως ποια ώρα τσιμπούσαν. Στη σελίδα του ψαριού: «Τι άλλαξε όταν σταμάτησαν;» */
  var wA=h('input',{type:'time','aria-label':T('Τσιμπούσαν από','Biting from'),value:e&&e.win?e.win.a:''}), wB=h('input',{type:'time','aria-label':T('Τσιμπούσαν έως','Biting until'),value:e&&e.win?e.win.b:''}), wErr=h('small',{class:'wn'});
  var winBox=h('details',{class:'bfmore bfwin',open:(e&&e.win)?true:null},h('summary',{text:'⏱ '+T('Ώρες που τσιμπούσαν','Hours they were biting')}),
    h('p',{class:'sub',text:T('Π.χ. 19:00–21:00 αν τσιμπούσαν συνέχεια και μετά σταμάτησαν. Η εφαρμογή βρίσκει τι άλλαξε (άνεμος, πίεση, παλίρροια, ρεύμα, ήλιος, σελήνη).','E.g. 19:00–21:00 if they bit steadily and then stopped. The app finds what changed (wind, pressure, tide, current, sun, moon).')}),
    h('div',{class:'inrow'},field(T('Από','From'),wA),field(T('Έως','To'),wB)),wErr);
  /* εξωτερικοί testers: πάντα 24ωρο (το type=time δείχνει «--:-- --» 12ωρο σε κινητά με αγγλικές ρυθμίσεις). Πεδίο κειμένου με αριθμητικό πληκτρολόγιο: 1730 → 17:30. */
  [wA,wB].forEach(function(x){ x.type='text'; x.setAttribute('inputmode','numeric'); x.setAttribute('placeholder','—'); x.setAttribute('maxlength','5'); x.setAttribute('autocomplete','off'); x.classList.add('nctime');
    x.addEventListener('input',function(ev){ if(ev&&ev.inputType&&/^delete/.test(ev.inputType)) return; var d=x.value.replace(/\D/g,'').slice(0,4); var v=d.length>2?d.slice(0,2)+':'+d.slice(2):d; if(v!==x.value) x.value=v; });
    x.addEventListener('blur',function(){ var d=x.value.replace(/\D/g,''), v=''; if(d.length===1||d.length===2) v=('0'+d).slice(-2)+':00'; else if(d.length===3) v='0'+d[0]+':'+d.slice(1); else if(d.length>=4) v=d.slice(0,2)+':'+d.slice(2,4);
      if(v&&(+v.slice(0,2)>23||+v.slice(3)>59)) v=''; if(v!==x.value){ x.value=v; try{ x.dispatchEvent(new Event('change',{bubbles:true})); }catch(e2){} } }); });
  wA.addEventListener('focus',function(){ if(!wA.value&&when.value) wA.value=when.value.slice(11,16); winSync(); try{ wA.select(); }catch(x){} });
  var winU=false; [wA,wB,whenDate].forEach(function(x){ x.addEventListener('input',function(ev){ if(ev&&ev.isTrusted!==false) winU=true; }); }); /* nc261: στην επεξεργασία η ώρα του ψαριού δεν γίνεται η αρχή του διαστήματος αν δεν αγγίξεις τις ώρες */
  function winSync(){ var on=/^\d\d:\d\d$/.test(wA.value); whenFld.hidden=on; dateFld.hidden=!on;
    if(on){ if(!whenDate.value) whenDate.value=(when.value||nowLocal()).slice(0,10); var nv=whenDate.value+'T'+wA.value;
      if(!dateU&&!e&&new Date().getHours()<6&&+wA.value.slice(0,2)>=18&&new Date(nv).getTime()>Date.now()+60000){ var dy=new Date(whenDate.value+'T12:00'); dy.setDate(dy.getDate()-1); whenDate.value=dy.getFullYear()+'-'+B.pad(dy.getMonth()+1)+'-'+B.pad(dy.getDate()); nv=whenDate.value+'T'+wA.value; } /* nc263: «από 23:00» στις 00:30 = χθες */ if(when.value!==nv&&(winU||!e)){ when.value=nv; try{ when.dispatchEvent(new Event('change')); }catch(x){} } } }
  [wA,wB,whenDate].forEach(function(x){ x.addEventListener('input',winSync); x.addEventListener('change',winSync); x.addEventListener('input',function(){ try{ wcPaint(); }catch(e2){} }); x.addEventListener('change',function(){ try{ wcPaint(); }catch(e2){} }); }); wB.addEventListener('change',wwPaint);
  var dateU=false; whenDate.addEventListener('input',function(ev){ if(ev.isTrusted) dateU=true; });
  setTimeout(winSync,0);
  /* 1.12.7: οι «Ώρες που τσιμπούσαν» μέσα στο «Πότε · Πού», αμέσως κάτω από την ώρα */
  /* newcatch-a (spec v23): οι «Ώρες που τσιμπούσαν» βγήκαν από το «Πότε & πού»· μπαίνουν κάτω από το «Πόσα ψάρια» όταν είναι 2 ή περισσότερα */
  var hasMore=!!(e&&(e.notes||e.rel||e.priv||S.phKeys(e).length));
  var more=h('details',{class:'bfmore',open:hasMore||null},h('summary',{text:T('Λεπτομέρειες: φωτογραφίες, σημειώσεις…','Details: photos, notes…')}),
      h('div',{class:'fld'},h('span',{text:T('Φωτογραφίες','Photos')}),phBox,file,camTop),measBtn2,aiSlot,
      field(T('Σημειώσεις','Notes'),notes),tripSel,
      h('label',{class:'tg'},priv,h('span',{text:T('Ιδιωτικό: δεν το βλέπουν οι φίλοι','Private: friends cannot see it')})));
  /* newcatch-a 1.14.245 (Dinos 11/12 08:48–08:49 «ναι σε όλα», spec «New catch» v23, κομμάτι Α1): νέα εμφάνιση, ΙΔΙΑ δεδομένα.
     Τρεις καρτέλες: Ψάρι · Εξοπλισμός · Λοιπά. Κάθε νέο κοντρόλ γράφει στα ίδια πεδία με πριν: Κρατήθηκε/Αφέθηκε/Χάθηκε → miss/rel,
     −1+ → many/cnt, δικό του πληκτρολόγιο → kg/len (τα ίδια πεδία, χωρίς το πληκτρολόγιο του κινητού). Ο εξοπλισμός μένει όπως ήταν μέχρι το Α2. */
  kg.setAttribute('inputmode','none'); len.setAttribute('inputmode','none');
  try{ if(window.matchMedia&&matchMedia('(pointer:coarse)').matches){ kg.readOnly=true; len.readOnly=true; } }catch(x){} /* nc263 (Dinos 13/12, Samsung): το inputmode=none δεν αρκεί σε πεδίο αριθμού· στο κινητό γράφει μόνο το πληκτρολόγιο της εφαρμογής */
  /* κατάσταση του ψαριού (ένα κοντρόλ τριών θέσεων) */
  function stGet(){ return miss.checked?'lost':rel.checked?'rel':'kept'; }
  var stBtns={}, stSeg=h('div',{class:'bfseg ncst',role:'radiogroup','aria-label':T('Τι έγινε το ψάρι','What happened to the fish')},[['kept',T('Κρατήθηκε','Kept')],['rel',T('Αφέθηκε','Released')],['lost',T('Χάθηκε','Lost')]].map(function(k){ return (stBtns[k[0]]=h('button',{type:'button',role:'radio',class:'bfseg-b'+(k[0]==='lost'?' miss':''),data:{v:k[0]},text:k[1],onclick:function(){ stSet(k[0]); }})); }));
  function stSet(v,auto){ padClose(); if(!auto){ relTouched=true; relAuto=false; } if(v==='lost'){ setMiss(true); } else { if(miss.checked) setMiss(false); var r=v==='rel'; if(rel.checked!==r){ rel.checked=r; try{ rel.dispatchEvent(new Event('change')); }catch(x){} } } ncPaint(); }
  /* πλήθος: το μόνο σημείο για το πλήθος (ίδια πεδία many/cnt) */
  function cntGet(){ return many.checked?Math.max(2,Math.floor(+cnt.value)||2):1; }
  var cntN=h('b',{class:'nccn','aria-live':'polite'});
  function cntSet(n){ n=Math.max(1,Math.min(999,Math.floor(n)||1)); if(n>=2){ many.checked=true; cnt.value=String(n); } else { many.checked=false; cnt.value=''; } cntRow.hidden=!many.checked; ncPaint(); }
  var cntLbl=h('div',{class:'ncclbl'},h('span',{text:T('Πόσα ψάρια','How many fish')})), cntBox=h('div',{class:'nccnt'},cntLbl,
    h('button',{type:'button',class:'ncstp','aria-label':T('Λιγότερα','Fewer'),text:'−',onclick:function(){ padClose(); cntSet(cntGet()-1); }}),cntN,
    h('button',{type:'button',class:'ncstp','aria-label':T('Περισσότερα','More'),text:'+',onclick:function(){ padClose(); cntSet(cntGet()+1); }}));
  /* μπάρα ορίου: μόνο τα κρατημένα (ίδιοι κανόνες με το B.bag, Κύπρος) */
  var barI1=h('i'), barI2=h('i',{class:'b2'}), barTx=h('b'), barLb=h('span',{class:'nclb'}), barK3=h('span',{class:'k3'});
  var barBox=h('div',{class:'ncbar',hidden:true},h('div',{class:'ncbr'},barLb,h('span',{class:'ncbt'},barI1,barI2),barTx),h('div',{class:'ncbl'},h('span',{class:'k1',text:T('Μέχρι τώρα','Trip so far')}),h('span',{class:'k2',text:T('Αυτό το ψάρι','This fish')}),barK3));
  function barPaint(){ var br=null, b0=null; try{ var sf0=ls.get('alkyon-safe',{})||{}, tid=(e&&e.trip)||(sf0.active?sf0.id:null);
      if(B.bag&&tid&&stGet()==='kept'){ var la=pickLa||latinOf(sp.value); br=B.bag.of(tid,{kg:+kg.value||0,latin:la,species:sp.value,rel:false},e&&e.id,prof); b0=B.bag.of(tid,null,e&&e.id,prof); } }catch(x){ br=null; }
    barBox.hidden=!br; if(!br) return; var cap=br.cap||10, t0=b0?b0.kg:0, t1=Math.max(0,br.kg-t0), p0=Math.min(100,t0/cap*100), p1=Math.max(0,Math.min(100-p0,t1/cap*100));
    barI1.style.width=p0+'%'; barI2.style.left=p0+'%'; barI2.style.width=p1+'%'; barBox.classList.toggle('over',!!(br.over||br.near));
    barTx.textContent=br.plus1?B.num(br.rest,1)+' kg + 1 ✓':B.num(br.kg,1)+' / '+cap+' kg'; barBox.classList.toggle('plus1',!!br.plus1); /* 5 kg + 1 μεγάλο ψάρι: νόμιμο, όχι «12 / 10» */ barTx.title=br.spear?T('όριο 5 kg + 1 ψάρι ανά ψαρά','limit 5 kg + 1 fish per angler'):br.shore?T('όριο 10 kg, ή 5 kg + 1 ψάρι','limit 10 kg, or 5 kg + 1 fish'):T('όριο 10 kg, ή 5 kg + 1 ψάρι, ανά σκάφος','limit 10 kg, or 5 kg + 1 fish, per boat'); barLb.replaceChildren(br.plus1?T('Με το +1 ψάρι ('+B.num(br.big,1)+' kg)','With the +1 fish ('+B.num(br.big,1)+' kg)'):t1>0?h('span',{},B.num(t0,1)+' + ',h('em',{text:T('αυτό ','this ')+B.num(t1,1)})):T('Σήμερα','Today')); /* newcatch-a: η επεξήγηση μέσα στη γραμμή, χωρίς υπόμνημα από κάτω */
    barK3.textContent=br.spear?T('+ 1 ψάρι · ανά ψαρά','+ 1 fish · per angler'):br.shore?T('ή 5 kg + 1 · ανά ψαρά','or 5 kg + 1 · per angler'):T('ή 5 kg + 1 · ανά σκάφος','or 5 kg + 1 · per boat'); }
  /* κάρτα είδους: εικόνα, όνομα (το ίδιο πεδίο αναζήτησης), λατινικό, 📷 */
  var heroImg=h('img',{class:'ncspi',alt:'',hidden:true}), heroLat=h('small',{class:'nclat'});
  heroImg.addEventListener('error',function(){ heroImg.hidden=true; });
  function spU(nm,la){ var u=null; try{ if(B.spImg) u=(la&&B.spImg(la))||(nm&&B.spImg(nm))||null; }catch(x){ u=null; } return u; }
  function heroPaint(){ var nm=sp.value.trim(), la=pickLa||(nm?latinOf(nm):''), u=spU(nm,la); if(u){ if(heroImg.getAttribute('src')!==u) heroImg.src=u; heroImg.hidden=false; } else heroImg.hidden=true; heroLat.textContent=la||''; try{ var L=nm.length; sp.classList.toggle('nclong',L>15&&L<=20); sp.classList.toggle('nclong2',L>20); }catch(x){} } /* nc262: μεγάλο όνομα → μικρότερα γράμματα */
  function allSp(){ var go=function(){ if(B.speciesPick) B.speciesPick(function(nm){ sp.value=nm; pickLa=''; law(); sugTk(); }); }; if(B.speciesPick) go(); else if(B.loadDeferred) B.loadDeferred().then(go).catch(function(){}); }
  var tiles=h('div',{class:'nctiles'});
  function tilesDraw(){ tiles.replaceChildren(); [].slice.call(spChips.children,0,2).forEach(function(c){ var nm=c.textContent, u=spU(nm,latinOf(nm));
      tiles.append(h('button',{type:'button',class:'nctile',onclick:function(){ padClose(); tilesOpen=false; c.click(); }},u?h('img',{src:u,alt:''}):h('span',{class:'ncti0',text:'🐟'}),h('span',{class:'nctn',text:nm}))); });
    tiles.append(h('button',{type:'button',class:'nctile ncall',onclick:function(){ padClose(); tilesOpen=false; allSp(); }},h('span',{class:'ncti0',html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/></svg>'}),h('span',{class:'nctn',text:T('Λίστα ειδών','Species list')}))); }
  /* επιλογή B (εξωτερικοί testers 11/12): με διαλεγμένο είδος τα πρόσφατα κλείνουν σε «Αλλαγή είδους ›» μέσα στην κάρτα.
     Η κατάσταση βγαίνει από το sp.value (χωρίς είδος = πάντα ανοιχτά)· κλείνουν με μικρή καθυστέρηση για να μην πέσει το επόμενο πάτημα σε λάθος κουμπί. */
  var tilesOpen=false, tilesTm=null, chgB=h('button',{type:'button',class:'ncchg',hidden:true,'aria-label':T('Αλλαγή είδους','Change species'),html:'<span class="ncchf">'+T('Αλλαγή είδους ›','Change species ›')+'</span><span class="ncchs">'+T('Αλλαγή ›','Change ›')+'</span>',onclick:function(){ padClose(); tilesOpen=true; tilesSet(true); setTimeout(function(){ try{ tiles.querySelector('button').focus(); }catch(x){} },0); }});
  function tilesSet(now){ var has=!!sp.value.trim(); if(!has) tilesOpen=false; var fold=has&&!tilesOpen;
    if(fold&&!now&&!tiles.hidden){ clearTimeout(tilesTm); tilesTm=setTimeout(function(){ tilesSet(true); },350); return; }
    clearTimeout(tilesTm); if(form&&!form.classList.contains('bf3')) fold=false; tiles.hidden=fold; chgB.hidden=!fold; }
  var hero=h('div',{class:'nchero'},heroImg,h('div',{class:'nchn'},h('div',{class:'spwrap'},sp,spSug),h('div',{class:'ncln'},heroLat,chgB)),camB);
  /* εικόνα του τεχνητού πάνω στην καρτέλα «Εξοπλισμός» (πρόταση 1, Dinos 08:49) και πορτοκαλί ερώτηση όταν λείπει η μέθοδος (Ερ. 6) */
  var gearArt=h('span',{class:'ncart','aria-hidden':'true',hidden:true}), gearDot=h('i',{class:'ncdot',hidden:true});
  var askLine=h('button',{type:'button',class:'ncask',hidden:true,onclick:function(){ tabGo('gear'); }});
  function askPaint(){ var l=wiOn?wiSel()[0]:null, bt=String(bait.value||'').trim(), need=prof!=='spear'&&!miss.checked&&!!(l||bt||lkSel)&&!String(tech.value||'').trim();
    askLine.hidden=!need; gearDot.hidden=!need; if(need) askLine.textContent=T('Πώς ψάρευες με ','How did you fish with ')+(l?l.name:bt||kindName(lkSel))+T('; →','? →'); /* nc262: ελληνικό ερωτηματικό */
    gearArt.replaceChildren(); if(l){ var a=wiArt(l); if(a) gearArt.append(a); } gearArt.hidden=!l; try{ gPaint(); }catch(x){} }
  tech.addEventListener('input',askPaint); bait.addEventListener('input',askPaint); tech.addEventListener('change',askPaint); bait.addEventListener('change',askPaint);
  /* καρτέλες */
  var tab='catch', tabBtns={}, panes={};
  var tabsEl=h('div',{class:'nctabs',role:'tablist'},[['catch',T('Ψάρι','Catch')],['gear',T('Εξοπλισμός','Gear')],['more',T('Λοιπά','Details')]].map(function(k){ return (tabBtns[k[0]]=h('button',{type:'button',role:'tab',class:'nctab',data:{v:k[0]},onclick:function(){ tabGo(k[0]); }},h('span',{text:k[1]}),k[0]==='gear'?gearArt:null,k[0]==='gear'?gearDot:null)); }));
  function bodyTop(){ try{ var bd=form&&form.closest('.body'); if(bd) bd.scrollTop=0; }catch(x){} }
  function tabGo(t){ if(!panes[t]) t='catch'; tab=t; padClose(); wwOpen(false); Object.keys(panes).forEach(function(k){ panes[k].hidden=k!==t; tabBtns[k].setAttribute('aria-selected',String(k===t)); }); bodyTop(); }
  /* «Πότε & πού»: τα ίδια κοντρόλ με πριν, σε δική τους σελίδα μέσα στη φόρμα (Ερ. 4) */
  function wwOpen(on){ if(on===undefined) on=wwBox.hidden; wwBox.hidden=!on; try{ wwLine.classList.toggle('open',!!on); }catch(x){} if(!form) return; form.classList.toggle('ncwwon',!!on); if(on){ padClose(); bodyTop(); } }
  wwBox.insertBefore(h('div',{class:'ncwwh'},h('button',{type:'button',class:'iconbtn','aria-label':T('Πίσω','Back'),html:B.iconSvg('back'),onclick:function(){ wwOpen(false); }}),h('b',{text:T('Πότε & πού','When & where')})),wwBox.firstChild);
  wwBox.append(h('button',{type:'button',class:'btn pri full ncwwok',text:T('Έτοιμο','Done'),onclick:function(){ wwOpen(false); }}));
  /* πληκτρολόγιο βάρους/μήκους: Βάρος → «Επόμενο: μήκος →» → OK */
  var pad=null, padFresh=false, padBuf='', padTl=h('span'), padVl=h('b'), padKeys=h('div',{class:'nckeys'});
  var padBox=h('div',{class:'ncpad',hidden:true},h('div',{class:'ncpadh'},padTl,padVl),padKeys);
  function padInp(){ return pad==='w'?kg:len; }
  function padShow(){ padTl.textContent=pad==='w'?T('Βάρος','Weight'):T('Μήκος','Length'); padVl.textContent=(padBuf||'—')+' '+(pad==='w'?'kg':'cm'); }
  function padDraw(){ padKeys.replaceChildren(); ['1','2','3','del','4','5','6',',','7','8','9','0'].forEach(function(k){ padKeys.append(h('button',{type:'button','aria-label':k==='del'?T('Σβήσιμο','Delete'):k===','?T('Υποδιαστολή','Decimal point'):k,text:k==='del'?'⌫':(k===','&&EN?'.':k),onclick:function(){ padPress(k); }})); });
    padKeys.append(pad==='w'?h('button',{type:'button',class:'ncgo',text:T('Μήκος →','Length →'),onclick:function(){ padOpen('l'); }}):h('button',{type:'button',class:'ncgo',text:'OK',onclick:function(){ padClose(); }}),
      /* nc265 (Part K 110 Α2): το πληκτρολόγιο σκέπαζε την «Αποθήκευση» → αποθήκευση και μέσα στο πληκτρολόγιο (ίδιο κουμπί, ίδιοι έλεγχοι) */
      h('button',{type:'button',class:'ncsv',text:e?T('Αποθήκευση αλλαγών','Save changes'):T('Αποθήκευση','Save'),onclick:function(){ padClose(); try{ save.click(); }catch(x){} }})); }
  function padOpen(k){ if(miss.checked||!form) return; pad=k; padFresh=true; padBuf=String(padInp().value||'').replace('.',','); padBox.hidden=false; form.classList.add('ncpadon'); try{ if(document.activeElement!==padInp()) padInp().focus({preventScroll:true}); }catch(x){}
    [kg,len].forEach(function(i){ var f=i.closest('.fld'); if(f) f.classList.toggle('ncact',i===padInp()); }); padDraw(); padShow(); }
  function padClose(){ if(!pad) return; pad=null; padBox.hidden=true; if(form) form.classList.remove('ncpadon'); [kg,len].forEach(function(i){ var f=i.closest('.fld'); if(f) f.classList.remove('ncact'); if(document.activeElement===i) try{ i.blur(); }catch(x){} }); }
  function padPress(k){ var s=padFresh?'':padBuf, dec=pad==='w'?2:1; padFresh=false;
    if(k==='del') s=s.slice(0,-1);
    else if(k===','){ if(s.indexOf(',')<0) s=(s||'0')+','; }
    else { var m=/,(\d*)$/.exec(s); if(m&&m[1].length>=dec){ padShow(); return; } if(s.replace(',','').length>=5){ padShow(); return; } s=(s==='0'?'':s)+k; }
    padBuf=s; var i=padInp(); i.value=s?s.replace(',','.').replace(/\.$/,''):''; try{ i.dispatchEvent(new Event('input',{bubbles:true})); }catch(x){} padShow(); }
  [['w',kg],['l',len]].forEach(function(p){ var i=p[1];
    i.addEventListener('focus',function(){ if(pad!==p[0]) padOpen(p[0]); }); i.addEventListener('click',function(){ if(pad!==p[0]) padOpen(p[0]); });
    i.addEventListener('input',function(ev){ if(pad===p[0]&&ev.isTrusted){ padBuf=String(i.value||'').replace('.',','); padFresh=false; padShow(); } });
    i.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); if(p[0]==='w') padOpen('l'); else padClose(); } }); });
  /* πρόχειρο αν κλείσει κατά λάθος (πρόταση 2): μόνο στη συσκευή, κανένα νέο πεδίο στο ψάρι */
  var dropOk=false, askSh=null, lvBase='', lvClean=true, lvHold=false, lvSeen=false, lvOn=true, lvT=0, autoW=!!(opt&&opt.auto);   /* m-log-qa396: φύλακας μη αποθηκευμένων αλλαγών, πιο κάτω */
  var DRAFT='alkyon-bf-draft', TOUR='alkyon-bf-tour', nextMode=false, saved=false, snap=null;
  var draftBox=h('div',{class:'ncdraft',hidden:true});
  function draftNow(){ var wt=new Date(when.value||0).getTime(); return {t:Date.now(),wk:wk,cx:ctxU,sp:sp.value.trim(),la:pickLa,kg:kgAuto?'':kg.value,len:len.value,cnt:cntGet(),st:stGet(),notes:notes.value.trim(),when:when.value,now:!(wt>0)||Math.abs(Date.now()-wt)<6*60000,v:2,prof:prof,g:gearNow(),priv:priv.checked,sz:szManual?szV:'',wa:wA.value,wb:wB.value,where:where.value,np:noPosU&&where.value==='none',ll:curLL(),trip:PT?PT.sid||PT.id:trip0||(opt&&opt.trip)||null,past:PT&&!e?{id:PT.sid||PT.id,m:pM,w:when.value,ap:pAp,tc:wTouched}:undefined,dep:dep.value,tkLost:tkLost.slice()}; } /* nc261: το πρόχειρο κρατά και εξοπλισμό, θέση, ώρες */
  function onClose(){ try{ document.removeEventListener('visibilitychange',bgSave); }catch(x){} try{ if(mapOv&&mapOv.parentNode) mapOv.remove(); phFree(); }catch(x){} setTimeout(function(){ if(!form.isConnected) lvOff(); },900); /* η φόρμα μπορεί να ξαναφανεί με ‹ */ if(dropOk){ try{ var dx=ls.get(DRAFT,null); if(!e&&dx&&dx.t>=formT) ls.set(DRAFT,null); }catch(x){} return; } /* m-log-qa396: «Κλείσε χωρίς αποθήκευση» = ούτε πρόχειρο */ if(saved||saving||save.disabled||e||(opt&&(opt.gear||opt.voice||opt.auto))) return; /* nc263: όχι πρόχειρο όταν η αποθήκευση τρέχει (διπλό ψάρι) ή από παραγάδι/φωνή */ try{ var d=draftNow(); if(hasDraft(d)) ls.set(DRAFT,d); else { var d1=ls.get(DRAFT,null); if(d1&&d1.t>=formT) ls.set(DRAFT,null); } }catch(x){} }
  function hasDraft(d){ return !!(d.sp||d.kg||d.len||d.notes||d.cnt>1||d.np||(!(opt&&(opt.same||opt.resume))&&(gUser.pick||gUser.meth||bTouch))); }
  /* nc261 (Dinos 12/12 20:26 #5): όταν φεύγεις από την εφαρμογή με ανοιχτή φόρμα, κρατιέται όλη· αν το Android κλείσει την εφαρμογή, ξανανοίγει όπως ήταν */
  function bgSave(ev){ if(e||saved||(opt&&(opt.voice||opt.auto))) return; if(ev&&ev.type==='visibilitychange'&&!document.hidden){ try{ var d0=ls.get(DRAFT,null); if(d0&&d0.open){ d0.open=0; ls.set(DRAFT,d0); } }catch(x){} return; } if(saving||(opt&&opt.gear)||!(form&&document.body.contains(form))) return; try{ var d=draftNow(); if(!hasDraft(d)&&!(opt&&opt.resume)) return; d.open=1; ls.set(DRAFT,d); }catch(x){} }
  document.addEventListener('visibilitychange',bgSave);
  function draftOffer(){ if(e||(opt&&(opt.voice||opt.auto||opt.gear))) return; var d=ls.get(DRAFT,null); if(!d||!d.t||Date.now()-d.t>3*3600000) return;
    var dt=new Date(d.t), tx=T('Πρόχειρο από ','Draft from ')+B.pad(dt.getHours())+':'+B.pad(dt.getMinutes())+': '+[d.sp?d.sp+(d.cnt>1?' ×'+d.cnt:''):d.cnt>1?'×'+d.cnt:'',d.kg?String(d.kg).replace('.',EN?'.':',')+' kg':'',d.len?d.len+' cm':'',d.notes?'✎':'',d.g&&!d.sp?(d.g.bait||(d.g.tech?techShow(d.g.tech):'')):''].filter(Boolean).join(' · ');
    draftBox.replaceChildren(h('span',{text:tx}),h('button',{type:'button',class:'chip sm',text:T('Όχι','No'),onclick:function(){ ls.set(DRAFT,null); draftBox.hidden=true; }}),h('button',{type:'button',class:'chip sm on',text:T('Συνέχεια','Continue'),onclick:function(){ if(d.past){ dropOk=true; ls.set(DRAFT,null); sh.close(true); B.biteForm(null,{resume:d}); return; } draftUse(d); }})); draftBox.hidden=false; }
  function draftUse(d,full){ lvHold=true; ls.set(DRAFT,null); draftBox.hidden=true; try{ if(!e&&d.trip&&!trip0&&Date.now()-(d.t||0)<6*3600000) trip0=d.trip; }catch(x){} /* nc263: η «Συνέχεια» κρατά την έξοδο */ try{ var dv=d.prof==='lake'&&d.wk==='river'?'river':d.prof; if(d.v===2&&d.prof&&dv!==pfSel.value&&pfSel&&!e){ pfSel.value=dv; pfSel.dispatchEvent(new Event('change')); } if(d.cx&&!e&&AKWhere.pfOf(d.cx)===pfSel.value){ ctxU=d.cx; howSel=AKWhere.gear(d.cx.h)&&hauls.some(function(g){ return g.id===d.cx.g; })?d.cx.g:'rod'; if(howSel==='rod'&&d.cx.g) ctxU=Object.assign({},d.cx,{g:'none'}); setTimeout(fsPaint,0); } }catch(x){} /* m-fishctx-catch: και το Ποτάμι */ if(d.v===2&&d.g&&d.prof===prof) gearApply(d.g,true); if(d.sp){ sp.value=d.sp; pickLa=d.la||''; } if(d.kg) kg.value=d.kg; if(d.len){ len.value=d.len; try{ estKg(); }catch(x){} } cntSet(d.cnt||1); if(d.notes) notes.value=d.notes;
    if(d.v===2&&d.np){ noPosU=true; setW('none'); } /* m-log-qa396: το «Να μη γραφτεί θέση» γυρίζει και με τη «Συνέχεια»· πριν από την ώρα, αλλιώς η παλιά μέρα ανοίγει το «Πού;» */
    if((full||!d.now)&&d.when){ when.value=d.when; try{ when.dispatchEvent(new Event('change')); }catch(x){} } if(d.st&&d.st!=='kept') stSet(d.st); law(); sugTk();
    if(d.v===2){ try{ if(d.dep&&!dep.value){ dep.value=d.dep; depAuto=false; } if(d.tkLost&&d.tkLost.length){ var okL={}; tkItems.forEach(function(x){ okL[x.id]=1; }); tkLost=d.tkLost.filter(function(id){ return okL[id]; }); drawLost(); } }catch(x){} try{ priv.checked=!!d.priv; if(d.sz){ szV=d.sz; szManual=true; szPaint(); } if(d.wa){ wA.value=d.wa; wB.value=d.wb||''; winU=true; winSync(); } }catch(x){}
      if(full||(d.where&&d.where!=='gps'&&d.where!=='none')){ /* και το σημείο που διάλεξες με το χέρι */ try{ var wv=String(d.spot||d.where||''); if(wv.slice(0,2)==='s:'&&S.get('spots',wv.slice(2))) setW(wv); else if(d.ll&&typeof d.ll.lat==='number'){ showCoord(d.ll); if(cbx) cbx.set(d.ll.lat,d.ll.lon); setW('coord',true); } else if(wv==='none') setW('none'); }catch(x){} } }
    try{ ncPaint(); gPaint(); }catch(x){} }
  function gearNow(){ var g={tk:tkSel.slice(),bait:String(bait.value||'').trim(),tech:techStore(tech.value),rig:rigSel,bol:bol,lk:lkSel,bf:bForm,bst:bState};
    try{ if(ln&&ln.s.some(Boolean)) g.line={s:ln.s.slice(),st:ln.st.slice(),k:ln.k,rig:ln.rig||'',rv:ln.rv||0,mod:!!ln.mod,c:Object.assign({},ln.c||{})}; }catch(x){}
    if(Object.keys(tkw).length) g.tkw=Object.assign({},tkw); if(Object.keys(tks).length) g.tks=Object.assign({},tks); if(ldep!=null) g.ldep=ldep; if(anch) g.anch=anch; if(light) g.light=light; if(reel) g.reel=reel; return g; }
  /* nc261: εξοπλισμός από ψάρι/πρόχειρο (ίδια πεδία με το ψάρι: tk, bait, tech, rig, bol, lk, bf, bst, line, ldep, anch, light, reel) */
  function gearApply(g,keepStar){ if(!g) return; try{ var ok={}; tkItems.forEach(function(x){ ok[x.id]=1; }); tkSel=(g.tk||[]).filter(function(id){ return ok[id]; });
      bait.value=g.bait||''; bTouch=!!g.bait; bSrc=null; bForm=g.bf||''; bState=g.bst||''; fPick=sPick=!!g.bait; rigSel=g.rig||''; bol=g.bol||''; lkSel=g.lk||''; tech.value=g.tech?techShow(g.tech):''; wiAutoT=false; rigAuto=false; liveAuto=false;
      if(prof!=='lake'&&prof!=='spear'){ if(g.line&&(g.line.s||[]).some(Boolean)){ ln={s:g.line.s.slice(),st:keepStar?(g.line.st||[]).slice():[],k:g.line.k!=null?g.line.k:null,rig:g.line.rig||'',rv:g.line.rv||0,mod:!!g.line.mod,c:keepStar?Object.assign({},g.line.c||{}):{}}; lnTouched=true; } else { ln=null; lnTouched=false; } ldep=g.ldep!=null?g.ldep:null; anch=g.anch||''; light=g.light||''; reel=g.reel||''; }
      ['tkw','tks','tkh'].forEach(function(k){ if(g[k]) Object.assign({tkw:tkw,tks:tks,tkh:{}}[k],g[k]); }); gUser.pick=gUser.meth=gUser.set=true; }catch(x){}
    try{ syncTech(); }catch(x){} try{ syncBait(); }catch(x){} try{ drawTk(); tkPaint(); if(wiGrid) wiDraw(); }catch(x){} try{ lnDraw(); }catch(x){} try{ gPaint(); }catch(x){} }
  /* «Αναίρεση» αφού έκλεισε η φόρμα: το ψάρι φεύγει και η φόρμα ξανανοίγει με ό,τι είχες γράψει */
  function recDraft(x){ return {t:Date.now(),v:2,prof:x.prof||'boat',sp:x.species||'',la:x.latin||'',kg:x.kgEst||x.kg==null?'':String(x.kg),len:x.len==null?'':String(x.len),cnt:+x.cnt||1,st:x.miss?'lost':x.rel?'rel':'kept',notes:x.notes||'',when:(x.date||'')+'T'+(x.time||'12:00'),now:false,g:x,priv:!!x.priv,sz:x.sz||'',wa:x.win?x.win.a:'',wb:x.win?x.win.b:'',where:typeof x.lat==='number'?'coord':'none',ll:typeof x.lat==='number'?{lat:x.lat,lon:x.lon}:null,trip:x.trip||null,past:PT&&!e?{id:PT.sid||PT.id,m:x.tq||'exact',w:x.date+'T'+(x.time||'12:00'),ap:x.posq==='trip',tc:true}:undefined,dep:x.depth!=null?(window.AlkyonUnits&&AlkyonUnits.depthOut?AlkyonUnits.depthOut(x.depth):String(x.depth)):'',tkLost:(x.tkLost||[]).slice(),spot:(function(){ try{ var m=S.raw('spots').filter(function(p){ return !p.deleted&&typeof p.lat==='number'&&p.lat===x.lat&&p.lon===x.lon; })[0]; return m?'s:'+m.id:''; }catch(z){ return ''; } })()}; } /* nc262: βάθος, χαμένος εξοπλισμός, ★ σημείο */
  /* σύντομη ξενάγηση μία φορά (πρόταση 3): μόνο σε όσους έχουν ήδη ψάρια (ξέρουν την παλιά φόρμα), το πολύ 3 ανοίγματα */
  var tourBox=h('div',{class:'nctour',hidden:true});
  function tourStart(){ var n=+ls.get(TOUR,0)||0; if(e||n>=3||!all.some(function(b){ return (b._u||b.t||0)&&(b._u||b.t)<1796947200000; })||!draftBox.hidden||(opt&&(opt.auto||opt.voice))) return; ls.set(TOUR,n+1); /* nc263: μόνο σε όσους είχαν ψάρια πριν τη νέα φόρμα (11/12/2026) */
    var steps=[[stSeg,T('«Αφέθηκε» είναι πια εδώ. Πριν ήταν κρυμμένο στις Λεπτομέρειες, και το ψάρι μετρούσε στο όριο.','“Released” is now here. It used to be hidden in Details, and the fish counted towards the limit.')],
      [tabBtns.gear,T('Ο εξοπλισμός είναι στην καρτέλα «Εξοπλισμός». Η μικρή εικόνα δείχνει με τι ψαρεύεις.','Your gear is in the “Gear” tab. The small picture shows what you are fishing with.')],
      [save,T('Μετά την «Αποθήκευση», το «+ Ίδιο» ανοίγει το επόμενο ψάρι με τον ίδιο εξοπλισμό.','After “Save”, “+ Same” opens the next catch with the same gear.')]], i=0; /* nc263: ένα κουμπί αποθήκευσης (1.14.261) */
    function show(){ steps.forEach(function(s){ if(s[0]) s[0].classList.remove('nchl'); }); if(i>=steps.length){ tourBox.hidden=true; ls.set(TOUR,3); return; } var s=steps[i]; if(s[0]) s[0].classList.add('nchl');
      tourBox.replaceChildren(h('b',{text:T('Νέα φόρμα · ','New form · ')+(i+1)+'/'+steps.length}),h('span',{text:s[1]}),h('div',{class:'nctr'},h('button',{type:'button',class:'chip sm',text:T('Τέλος','Skip'),onclick:function(){ i=steps.length; show(); }}),h('button',{type:'button',class:'chip sm on',text:i<steps.length-1?T('Επόμενο','Next'):T('Εντάξει','Got it'),onclick:function(){ i++; show(); }}))); tourBox.hidden=false; }
    show(); }
  /* μετά την αποθήκευση: μήνυμα 5″ με εικόνα και ολόκληρο τον εξοπλισμό, «Αλλαγή» (ανοίγει τον Εξοπλισμό του ψαριού) και «Αναίρεση» */
  function gearTxt(r){ var parts=[], l=wiOn?wiSel()[0]:null; if(l) parts.push(l.name); else { var ss=tkSel.map(function(id){ var x=tkItems.filter(function(y){ return y.id===id; })[0]; return x&&x.type==='set'?x.name:null; }).filter(Boolean); if(ss.length) parts.push(ss.join(', ')); }
    if(r.rig) parts.push(B.rigName(r.rig)); if(r.bait) parts.push(window.dataName?window.dataName(r.bait):r.bait); if(r.tech) parts.push(techShow(r.tech)); return parts.filter(Boolean).join(' · '); } /* nc262: και η αρματωσιά */
  /* m-past-fish: «Στην έξοδο …»: ημερομηνία έτοιμη, διαλέγεις περίπου ώρα, ακριβή ή «Δεν θυμάμαι» */
  var pBox=null, pRow=null, pHint=null;
  function pMarks(){ if(!pRow) return; var z=PF1.tz(PT); [].forEach.call(pRow.children,function(c){ var k=c.dataset.k; c.setAttribute('aria-pressed',String(k==='none'?pM==='none':k==='exact'?pM==='exact':pM==='h'&&when.value===PF1.wall(+k,z))); });
    if(pHint){ var x=[]; if(!e&&where.value==='none') x.push(T('Η θέση δεν είναι γνωστή. Τη βάζεις από το «Πότε · Πού».','The position is not known. Set it under “When · Where”.')); if(pM==='none') x.push(T('Χωρίς ώρα δεν γράφεται καιρός στο ψάρι.','With no time, no weather is saved with the catch.'));
      if(pM==='exact'&&PF1.timed(PT)){ var m=PF1.toMs(when.value,z); if(m<PT.startMs-600000||m>PT.endMs+600000) x.push(T('Η ώρα είναι έξω από τις ώρες της εξόδου.','The time is outside the trip times.')); } pHint.textContent=x.join(' '); pHint.hidden=!x.length; } }
  function pPlace(ms){ if(e||wTouched) return; var q=PF1.posAt(PT,ms,pM||'exact'); if(q){ opt.at={lat:q.lat,lon:q.lon}; pAp=q.ap; trkLL=q.ap||!PF1.track(PT).length?null:{lat:+q.lat.toFixed(5),lon:+q.lon.toFixed(5)}; if(!where.querySelector('option[value=at]')) where.append(h('option',{value:'at',text:T('Σημείο εξόδου','Trip spot')})); setW('at'); whereNote.textContent=fmtLL(q.lat,q.lon); } else { pAp=false; trkLL=null; setW('none'); } }
  function pPick(m,ms,keepPos){ pM=m; pSet=true; try{ when.value=m==='none'?(PT.date||PF1.wall(PT.startMs,PF1.tz(PT)).slice(0,10))+'T12:00':PF1.wall(ms,PF1.tz(PT)); when.dispatchEvent(new Event('change')); }finally{ pSet=false; } pHm=when.value.slice(11,16); if(!keepPos) pPlace(ms); wwPaint(); pMarks(); if(err.textContent) err.textContent=''; }
  function pastUI(){ if(e) pHm=when.value.slice(11,16); if(!PT) return; var z=PF1.tz(PT), P0=!e&&opt.past||{}, H1=PF1.hours(PT), chip=function(k,tx,al,fn){ return h('button',{type:'button',class:'chip ptc',data:{k:k},'aria-pressed':'false','aria-label':al||tx,text:tx,onclick:fn}); };
    pRow=h('div',{class:'chips ptchips',role:'group','aria-label':T('Τι ώρα περίπου;','Roughly what time?')},H1.map(function(x){ var w=PF1.wall(x,z).slice(11); return chip(String(x),w.slice(3)==='00'?w.slice(0,2):w,w,function(){ pPick('h',x); }); }),
      chip('exact',T('Ακριβής ώρα','Exact time'),'',function(){ wwOpen(true); }),chip('none',T('Δεν θυμάμαι','I don’t remember'),'',function(){ pPick('none',PT.startMs); }));
    var dt1=new Date((PT.date||PF1.wall(PT.startMs,z).slice(0,10))+'T12:00').toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric',month:'long'}); pHint=h('p',{class:'sub pthint',role:'status',hidden:true});
    pBox=h('div',{class:'card ptbox'},h('b',{text:T('Στην έξοδο: ','In trip: ')+(window.dataName&&PT.spot?window.dataName(PT.spot):PT.spot||B.PROF[PT.prof||'boat']||'')}),h('small',{text:dt1+' · '+T('τι ώρα περίπου;','roughly what time?')}),pRow,pHint);
    catchP.insertBefore(pBox,catchP.firstChild);
    if(!e){ [wcQuick,wcDay].forEach(function(x){ x.style.display='none'; }); if(P0.tc){ wTouched=true; pAp=!!P0.ap; if(P0.at&&!opt.resume){ opt.at=P0.at; setW('at'); } }
      if(P0.m==='none') pPick('none',PT.startMs); else if(P0.m&&P0.w) pPick(P0.m,PF1.toMs(P0.w,z)); else { pSet=true; when.value=PF1.timed(PT)?PF1.wall(PT.startMs,z):PT.date+'T12:00'; when.dispatchEvent(new Event('change')); pSet=false; pHm=when.value.slice(11,16); pPlace(PT.startMs); if(PF1.track(PT).length>1) pAp=true; } }
    else pHm=when.value.slice(11,16);
    wwPaint(); pMarks(); where.addEventListener('change',pMarks); wPick.addEventListener('click',function(){ pAp=false; },true); try{ lvSet(); }catch(x){} }
  function savedToast(r,id,lostMsg,sq){ try{ var o=document.querySelector('.ncsaved'); if(o) o.remove(); }catch(x){}
    var g=gearTxt(r), l=wiOn?wiSel()[0]:null, art=l?wiArt(l):null, tail=false, open=function(){ return !!(form&&document.body.contains(form)&&!saved); }, unLimbo=function(){ try{ if(!open()&&B.dropLimbo) B.dropLimbo(); }catch(x){} }; /* nc261: «Αλλαγή» αμέσως μετά το κλείσιμο δεν ξαναφέρνει την κλειδωμένη φόρμα */
    try{ if(!r.miss&&!r.rel&&r.trip&&typeof r.lat==='number'&&B.region&&B.region(r.lat,r.lon)==='cy'){ var tc=ls.get('alkyon-tailcut',{})||{}; if(!tc[r.trip]){ tc[r.trip]=Date.now(); ls.set('alkyon-tailcut',tc); tail=true; } } }catch(x){} var tailTrip=tail?r.trip:null;
    var el, tm, kill=function(){ clearTimeout(tm); if(el&&el.parentNode) el.remove(); };
    el=h('div',{class:'ncsaved',role:'status','aria-live':'polite',data:{id:String(id)}},art?h('span',{class:'ncsa'},art):null,
      h('span',{class:'tx'},h('b',{text:'✓ '+(r.miss?T('Το χαμένο τσίμπημα καταγράφηκε','Lost bite logged'):T('Αποθηκεύτηκε','Saved'))}),h('small',{text:g?T('με ','with ')+g:T('χωρίς εξοπλισμό','no gear set')}),
        tail?h('small',{class:'tail',text:T('Κύπρος: κόψε τον πάνω λοβό της ουράς (μία φορά ανά έξοδο)','Cyprus: cut the upper tail-fin lobe (once per trip)')}):null,lostMsg&&lostMsg.length?h('small',{style:{whiteSpace:'pre-line'},text:lostMsg.join('\n')}):null),
      sq?h('div',{class:'ncsea'},h('b',{class:'ncsea-h',text:T('Πώς είναι το κύμα τώρα;','How are the waves right now?')}),B.seaAsk.row(function(i){ if(i==null) return; clearTimeout(tm); var t1=Date.now(), ot=0, HR1=3600000; try{ var rr=S.get('bites',id); if(rr){ rr.seaObs=B.seaAsk.rec(i,{lat:sq.lat,lon:sq.lon,trip:sq.trip,kind:'catch',hr:new Date(sq.ms).getHours(),ms:sq.ms}); ot=B.seaAsk.last(); S.save('bites',rr); } }catch(x){}
        var w=el.querySelector('.ncsea'); if(w) w.replaceChildren(h('small',{text:T('✓ Ευχαριστούμε. Κρατήσαμε την απάντησή σου.','✓ Thanks. Your answer is saved.')}),
          B.waveTell?h('button',{type:'button',class:'ncsb wtmore',text:T('Πες και το ύψος ›','Add the height ›'),onclick:function(){ kill(); B.waveTell.sheet({lat:sq.lat,lon:sq.lon,ms:sq.ms,now:Math.abs(t1-sq.ms)<HR1,t0:t1,pic:i,obT:ot,trip:sq.trip,from:'fish',shore:r.prof==='shore'}); }}):null); tm=setTimeout(kill,B.waveTell?8000:3000); })):null,
      h('div',{class:'ncsbs'},h('button',{type:'button',class:'ncsb',text:T('Αλλαγή','Change'),onclick:function(){ kill(); unLimbo(); var rr=S.get('bites',id); if(rr) B.biteForm(rr,{tab:'gear',stack:open()}); }}),
      e||open()?null:h('button',{type:'button',class:'ncsb ncsame',text:T('+ Ίδιο','+ Same'),'aria-label':T('Νέο ψάρι με τον ίδιο εξοπλισμό','New catch with the same gear'),onclick:function(){ kill(); unLimbo(); var rr=S.get('bites',id); var b2=rr||r; B.biteForm(null,{same:b2,past:PT&&!e?{id:PT.sid||PT.id,m:b2.tq||'exact',w:b2.date+'T'+(b2.time||'12:00'),ap:b2.posq==='trip',tc:wTouched,at:wTouched&&typeof b2.lat==='number'?{lat:b2.lat,lon:b2.lon}:undefined}:undefined}); }}),
      h('button',{type:'button',class:'ncsb pri',text:T('Αναίρεση','Undo'),onclick:function(){ kill(); unLimbo(); undoSave(id); if(tailTrip){ try{ var tc2=ls.get('alkyon-tailcut',{})||{}; delete tc2[tailTrip]; ls.set('alkyon-tailcut',tc2); }catch(x){} } }})));
    document.body.append(el);
    try{ var bar=open()?form.querySelector('.bfsavebar'):null, rb=bar?bar.getBoundingClientRect():null; if(rb&&rb.height) el.style.bottom=Math.round(window.innerHeight-rb.top+10)+'px'; }catch(x){}
    tm=setTimeout(kill,sq?15000:8000); } /* nc261: 8″ ώστε να προλαβαίνεις το «+ Ίδιο» · sea-ask: 15″ όταν ρωτά για το κύμα */
  function undoSave(id){ var x=S.get('bites',id); if(!x) return; var D=fishDel(x,{retry:function(){ undoSave(id); }}), hm; if(!D.ok) return; hm=fishTxt(D.info,true); hm=hm?'\n'+hm:''; try{ S.phKeys(x).forEach(function(k){ S.Photos.del(k).catch(function(){}); }); }catch(z){}
    recount(x.trip); B.emit('store','alkyon-bites'); if(B.cloud&&B.cloud.session()) B.cloud.sync(false);
    if(snap&&form&&document.body.contains(form)&&!sp.value.trim()&&!kg.value&&!len.value){ var q=snap; snap=null; sp.value=q.sp; pickLa=q.la; kg.value=q.kg; len.value=q.len; cntSet(q.cnt); notes.value=q.notes; priv.checked=!!q.priv; try{ if(ln&&q.lst){ ln.st=q.lst.slice(); lnDraw(); } }catch(z){} /* nc260: η Αναίρεση φέρνει πίσω Ιδιωτικό και ★ */ if(q.st!=='kept') stSet(q.st); law(); try{ if(q.szM){ szV=q.szV; szManual=true; szPaint(); } }catch(x){} } /* η Αναίρεση κρατά και το μέγεθος που διάλεξες με το χέρι */
    else if(!(form&&document.body.contains(form)&&!saved)&&!e&&!(opt&&(opt.voice||opt.auto||opt.gear))&&!document.querySelector('.sheet.on form.bf3')){ try{ var hadPh=S.phKeys(x).length>0; B.biteForm(null,{resume:recDraft(x)}); B.toast(T('Αναιρέθηκε. Η φόρμα ξανάνοιξε με ό,τι είχες γράψει','Undone. The form reopened with what you entered')+(hadPh?T(' (χωρίς τις φωτογραφίες).',' (without the photos).'):'.')+hm); if(hm) flFull(); return; }catch(z){} } /* nc261: η «Αναίρεση» μετά το κλείσιμο δεν χάνει όσα έγραψες */
    B.toast(T('Αναιρέθηκε: το ψάρι δεν αποθηκεύτηκε.','Undone: the catch was not saved.')+hm); if(hm) flFull(); }
  /* «Αποθήκευση · ίδιος εξοπλ.»: μηδενίζουν είδος, βάρος, μήκος, πλήθος και κατάσταση· ο εξοπλισμός και το σημείο μένουν */
  function resetNext(){ gpsWait=false; snap={sp:sp.value,la:pickLa,kg:kg.value,len:len.value,cnt:cntGet(),st:stGet(),notes:notes.value,szV:szV,szM:szManual,priv:priv.checked,lst:ln?ln.st.slice():null};
    var wt=new Date(when.value||0).getTime(), wasNow=!(wt>0)||Math.abs(Date.now()-wt)<6*60000;
    saved=false; nextMode=false; rec=null; sure=false; lvHold=false; lvSet(); err.textContent=''; setTimeout(function(){ try{ wcK=''; wcPaint(); }catch(x){} },0); /* nc251 */
    sp.value=''; pickLa=''; spSug.hidden=true; kg.value=''; kgAuto=false; kgEst.hidden=true; len.value=''; cntSet(1); wA.value=''; wB.value=''; wErr.textContent='';
    if(miss.checked) setMiss(false); rel.checked=false; relAuto=false; relTouched=false;
    tkLost=[]; drawLost(); photos=[]; phDirty=false; drawPh(); notes.value=''; priv.checked=false; privDef(); try{ if(ln){ ln.st=[]; ln.c={}; } lnTouched=false; }catch(x){} /* nc260: το ★ θέσης και το «Ιδιωτικό» δεν περνούν στο επόμενο ψάρι */ szV=''; szManual=false; szOpen=false; szPaint(); vis.value='';
    if(depAuto){ dep.value=''; depAuto=false; depNote.hidden=true; } depKey='';
    if(wasNow) when.value=nowLocal(); winSync(); if(where.value==='gps') locNow().then(function(){ try{ depFollow(); }catch(x){} }); else { try{ depFollow(); }catch(x){} }
    save.disabled=false; save.textContent=T('Αποθήκευση','Save'); if(nextB) nextB.disabled=false;
    tabGo('catch'); law(); try{ cephSync(); }catch(x){} wwPaint(); }
  var nextB=null; /* nc261: το «Αποθήκευση · ίδιος εξοπλ.» έφυγε (μπέρδευε: δεν έκλεινε)· στη θέση του το «+ Ίδιο» στο μήνυμα μετά την αποθήκευση */
  function ncPaint(){ try{ Object.keys(stBtns).forEach(function(k){ var on=k===stGet(); stBtns[k].setAttribute('aria-checked',String(on)); }); stBtns.rel.hidden=prof==='spear'&&!rel.checked; /* nc263: όχι «Αφέθηκε» στο ψαροντούφεκο */
    if(kgAuto&&cntGet()!==cntL0){ cntL0=cntGet(); try{ estKg(); }catch(x){} } /* nc260: η εκτίμηση ακολουθεί το πλήθος */ cntN.textContent=String(cntGet()); var hasW=!!(wA.value&&wB.value); biteLink.hidden=!(cntGet()>=2||schoolSp()||wA.value||wB.value); biteLink.textContent=hasW?'⏱ '+wA.value+'–'+wB.value+' ›':T('+ ώρες τσιμπήματος','+ bite times'); biteLink.classList.toggle('on',hasW); try{ var kl=kg.closest('.fld'), ks=kl&&kl.firstElementChild; if(ks&&ks.tagName==='SPAN') ks.textContent=cntGet()>=2?T('Σύνολο (kg)','Total (kg)'):T('Βάρος (kg)','Weight (kg)'); [kg,len].forEach(function(i){ var f=i.closest('.fld'), s=f&&f.firstElementChild, m=s&&s.tagName==='SPAN'&&/^(.*?)( \((?:kg|cm)\))$/.exec(s.textContent); if(m) s.replaceChildren(m[1],h('i',{class:'ncu',text:m[2]})); }); /* nc263: «kg/cm» με μικρά */ }catch(x){} /* nc249: με 2+ ψάρια το βάρος είναι το σύνολο (όπως αποθηκευόταν πάντα) */ try{ cntLbl.firstChild.textContent=cephKind()?T('Πόσα','How many'):T('Πόσα ψάρια','How many fish'); }catch(x){} /* nc263: όχι «ψάρια» για καλαμάρια */ barPaint(); heroPaint(); askPaint(); tilesSet(false); }catch(x){} }
  /* «+ από–έως» στην καρτέλα Ψάρι: από 2 ψάρια (mockup) ή για είδη κοπαδιού και για ένα (Dinos 11:06) → πάει στις ώρες στα Λοιπά */
  var SCHOOL_LA=/^(loligo|alloteuthis|todarodes|ommastrephidae|illex|sepia|sepioteuthis|boops|scomber|trachurus|spicara|engraulis|sardina|sardinella|belone|oblada|sarpa|atherina|auxis|siganus|sphyraena|sarda|euthynnus|pomatomus|mugil|chelon|liza)\b/i, SCHOOL_NM=/καλαμ|θράψαλ|θραψαλ|σουπι|γόπ|γοπ|σκουμπρ|κολιό|κολιο|σαυρίδ|σαυριδ|μαρίδ|μαριδ|γαύρ|γαυρ|σαρδέλ|σαρδελ|ζαργάν|ζαργαν|μελανούρ|μελανουρ|squid|cuttle|bogue|mackerel|picarel|anchov|sardine|garfish|saddled|σάλπ|σαλπ|λούτσ|λουτσ|παλαμίδ|παλαμιδ|γοφάρ|γοφαρ|κέφαλ|κεφαλ|γερμαν|rabbitfish|barracuda|bonito|bluefish|mullet|salema/i;
  function schoolSp(){ var la=String(pickLa||latinOf(sp.value)||''), nm=String(sp.value||''); return SCHOOL_LA.test(la)||SCHOOL_NM.test(nm); }
  [wA,wB].forEach(function(x){ x.addEventListener('input',function(){ ncPaint(); }); x.addEventListener('change',function(){ ncPaint(); }); });
  var biteLink=h('button',{type:'button',class:'ncblink',onclick:function(){ tabGo('more'); setTimeout(function(){ try{ winBox.scrollIntoView({block:'center'}); wA.focus(); }catch(x){} },60); }});
  cntLbl.append(biteLink); /* «+ από–έως» κάτω από το «Πόσα ψάρια», στην ίδια γραμμή με το −1+ (χωρίς νέα γραμμή) */
  var nchold=h('div',{class:'nchold',hidden:true},spLbl,spChips,h('small',{class:'spopt',text:T('Για χαμένο ψάρι είναι προαιρετικό.','Optional for a lost fish.')}),h('label',{class:'tg'},many,h('span',{text:T('Πολλά ψάρια μαζί (μία εγγραφή)','Several fish together (one entry)')})),cntRow,h('label',{class:'tg'},rel,h('span',{text:T('Το άφησα ελεύθερο','I released it')})));
  depFld=field(T('Βάθος','Depth')+' ('+(window.AlkyonUnits&&AlkyonUnits.depthUnit?AlkyonUnits.depthUnit():'m')+')',dep); depFld.classList.add('ncdepf'); snkFld=field(T('Βαρίδι (g)','Sinker (g)'),snk); snkFld.classList.add('ncsnkf');
  visFld=h('label',{class:'fld',hidden:prof!=='spear'},h('span',{text:T('Ορατότητα νερού (m)','Water visibility (m)')}),vis,h('small',{text:T('Πόσα μέτρα έβλεπες. Έτσι η Πρόγνωση μαθαίνει τα νερά σου.','How many metres you could see. This teaches the Forecast your waters.')}));
  /* sea-ask Ε (1.14.288): «Πώς είναι το κύμα τώρα;» — ΜΕΤΑ την αποθήκευση, στο μήνυμα «✓ Αποθηκεύτηκε» (η καρτέλα «Ψάρι» πρέπει να χωρά χωρίς κύλιση, newcatch-a).
     Προαιρετικό, ένα πάτημα. Μόνο σε ΝΕΟ ψάρι της στιγμής (όχι επεξεργασία, όχι λίμνη, όχι ρολόι/γρήγορη καταγραφή), όταν αξίζει (B.seaAsk.worth), ≤ 1 φορά / 2 ώρες / έξοδο.
     Ο αριθμός κύματος της εφαρμογής δεν φαίνεται εκεί (anchoring). */
  var seaAsk=false;
  var catchP=h('div',{class:'ncpane',data:{p:'catch'}},
    /* voice-offline (§18): ψάρι από τη θάλασσα χωρίς σήμα: άκου τη σημείωση και συμπλήρωσε (🎤 ή με το χέρι) */
    e&&e.vnote&&B.vnote?h('div',{class:'vnplay'},h('button',{class:'btn full',type:'button',text:T('▶ Άκου τη φωνητική σημείωση','▶ Play the voice note'),onclick:function(){ var me=this; B.vnote.get(e.id).then(function(bl){ if(!bl){ B.toast(T('Η ηχογράφηση δεν βρέθηκε σε αυτό το κινητό.','The recording is not on this phone.')); return; } var au=h('audio',{controls:true,src:URL.createObjectURL(bl)}); me.replaceWith(au); try{ var pr=au.play(); if(pr&&pr.catch) pr.catch(function(){}); }catch(x){} }); }}),!e.species?h('small',{class:'wn',text:T('Άκου τη σημείωση και συμπλήρωσε είδος, βάρος, μήκος (ή πάτα το μικρόφωνο πάνω δεξιά και πες τα ξανά). Τίποτα δεν αποθηκεύεται χωρίς «Αποθήκευση».','Play the note and fill in species, weight, length (or tap the microphone at the top right and say them again). Nothing is saved without “Save”.')}):null):null,
    /* voice-auto (1.14.186): τι ακούστηκε στη φωνητική σημείωση (και αν συμπληρώθηκε αυτόματα) */
    e&&e.vtext?h('p',{class:'vnheard'+(e.vauto?' auto':''),text:(e.vauto?'🎙 '+T('Από τη φωνητική σημείωση — έλεγξε και πάτα Αποθήκευση: «','From the voice note — check and press Save: “'):T('Άκουσα: «','Heard: “'))+e.vtext+T('»','”')}):null,
    draftBox,tourBox,hero,tiles,
    (sizeRow=h('div',{class:'g3 ncwl',hidden:miss.checked},field(T('Βάρος (kg)','Weight (kg)'),kg),(lenFld=field(T('Μήκος (cm)','Length (cm)'),len)))),
    h('div',{class:'ncsub'},kgEst),szBox,
    h('section',{class:'bfcard ncstc'},stSeg,(manyRow=h('div',{class:'bfmany ncmany',hidden:miss.checked},cntBox)),barBox,lawNote),
    h('section',{class:'bfcard bflist ncwhenc'},wwLine,fsLine),fsNb,fsPriv,camIn,nchold); try{ setTimeout(function(){ fsMeth(); fsPaint(); },0); /* το TCAN ορίζεται πιο κάτω */ setTimeout(fsNear,300); [when,where].forEach(function(x){ x.addEventListener('change',function(){ fsPaint(); fsNear(); }); }); priv.addEventListener('change',fsPaint); }catch(x){}
  /* newcatch-a2a 1.14.246 (Dinos 11/12 13:41 «ναι», spec §2–§4, mockup v23): η καρτέλα «Εξοπλισμός» = 4 γραμμές σύνοψης, κάθε γραμμή ανοίγει φύλλο από κάτω.
     ΙΔΙΑ δεδομένα με πριν (κανένα νέο πεδίο): τεχνητό → tk, δόλωμα → bait (κείμενο), μέθοδος / στυλ / αρματωσιά → tech (κείμενο, όπως η «Τεχνική»), σετ → tk/tks, βάθη/ορατότητα → depth/lz/vis.
     Τα σημερινά κοντρόλ (πλέγμα τεχνητών, πεδία, σετ) μπαίνουν μέσα στα φύλλα και γυρίζουν στη φόρμα όταν κλείσουν. */
  var GI='img/gear/', gHold=h('div',{class:'ncghold',hidden:true}), gUser={pick:false,meth:false,set:false}, rigSel=e&&e.rig||'', rigAuto=false, liveAuto=false, rigOpen=false, gTab='', rigLive=false; /* nc258 γ3: αρματωσιά από την καρτέλα «Ζωντανό» πριν διαλέξεις δόλωμα */
  function rigImg(r){ try{ if(r[0]==='zoka'&&/^(σουπιά|σουπιοκαλάμαρο|cuttlefish|bigfin)/i.test(String(bait.value||'').trim())) return 'r-zoka-cut'; }catch(x){} return r[1]; } /* nc259: ζόκα με σουπιά ή σουπιοκαλάμαρο → τα 2 αγκίστρια δίπλα δίπλα στο κεφάλι (Dinos 12/12 15:55, 16:25) */
  function gImg(f,cls){ return h('img',{src:GI+f+'.webp',alt:'',loading:'lazy',class:cls||'',onerror:function(){ this.hidden=true; }}); }
  /* αρματωσιές: [κλειδί, εικόνα, ΕΛ, EN, τεχνική σκάφους, τεχνική ακτής, 'b' σκάφος / 's' ακτή / 'a' παντού] */
  var RIGS={B:[['multi','r-multi','Πολυάγκιστρο','Multi-hook rig','Βυθού','Βυθού από στεριά','m'],['single','r-single','Μονό αγκίστρι','Single hook','Βυθού','Βυθού από στεριά','a'],
      ['zoka','r-zoka','Ζόκα','Baited jig head','Ζόκα','Ζόκα','m'],['tenya','r-tenya','Tenya','Tenya','Tenya','Tenya','b'],['needle','r-needle','Βελόνα θράψαλου','Flying-squid bait needle','Βελόνα θράψαλου','Βελόνα θράψαλου','b'],
      ['float','r-float','Φελλός','Float','Με πλωτήρα','Με πλωτήρα από στεριά','a'],['bcast','r-bcast','Ρίψη με δόλωμα','Baited casting rig','Βυθού','Βυθού από στεριά','a'],
      ['thieves','r-thieves','Κλέφτες','Stinger rig (hooks behind the bait)','Κλέφτες','Κλέφτες','b'],['keeper','r-keeper','Φύλακας','Sinker rig (heavy sinker, long leader)','Μολύβι φύλακας','Μολύβι φύλακας','b'],
      ['short','r-short','Κοντοφύλακας','Short-leader sinker rig (light sinker)','Κοντοφύλακας','Κοντοφύλακας','b'],
      ['surf','r-surf','Αρματωσιά surf','Surf rig','Surf casting','Surf casting','s'],['apiko','r-apiko','Απίκο','Pole, no reel','Απίκο','Απίκο','sl'],['bomb','r-bomb','Μπομπάρδα','Bombarda (casting float)','Με πλωτήρα','Με πλωτήρα','sl'],
      ['feeder','r-feeder','Feeder / hair rig','Feeder / hair rig','Feeder','Feeder','sl']], /* nc264: απίκο, μπομπάρδα και feeder και σε λίμνη/ακτή */
    V:[['keeper','r-keeper','Φύλακας','Sinker rig (heavy sinker, long leader)','Μολύβι φύλακας','Μολύβι φύλακας','b'],['short','r-short','Κοντοφύλακας','Short-leader sinker rig (light sinker)','Κοντοφύλακας','Κοντοφύλακας','b'],
      ['zoka','r-zoka','Ζόκα','Baited jig head','Ζόκα','Ζόκα','b'],['thieves','r-thieves','Κλέφτες','Stinger rig (hooks behind the bait)','Κλέφτες','Κλέφτες','b'],
      ['sinker','r-sinker','Με μολύβι','Running sinker','Ζωντανό δόλωμα','Ζωντανό δόλωμα','a'],['float','r-float','Φελλός','Float','Με πλωτήρα','Με πλωτήρα από στεριά','a'],['free','r-free','Ελεύθερο','Free-line (no weight)','Ζωντανό δόλωμα','Ζωντανό δόλωμα','a']]};
  var BAITS={B:[['b-squid','Καλαμάρι','Squid'],['b-cuttle','Σουπιά','Cuttlefish'],['b-sardine','Σαρδέλα','Sardine'],['b-bogue','Γόπα','Bogue'],['b-octopus','Χταπόδι','Octopus'],['b-prawn','Γαρίδα','Prawn'],
      ['b-worm','Κορεάτικο','Korean worm'],['b-mussel','Μύδι','Mussel'],['b-anchovy','Γαύρος','Anchovy'],['b-mackstrip','Φιλέτο σκουμπρί','Mackerel strip'],['b-garfish','Ζαργάνα','Garfish'],['b-horsemack','Σαφρίδι','Horse mackerel'],
      ['b-mullet','Κεφαλόπουλο','Small mullet'],['b-flying','Θράψαλο','Flying squid'],['b-bigfin','Σουπιοκαλάμαρο','Bigfin reef squid'],['b-mackerel','Σκουμπρί','Mackerel'],['b-chub','Κολιός','Chub mackerel'],['b-crab','Καβουράκι','Small crab'],['b-limpet','Πεταλίδα','Limpet'],['b-bloodworm','Σκουλήκι τρίχα','Bloodworm / ragworm'],['b-hermit','Ερημίτης','Hermit crab'],['b-bread','Ψωμί / ζύμη','Bread / dough']],
    V:[['b-squid','Καλαμάρι','Squid'],['b-cuttle','Σουπιά','Cuttlefish'],['b-bigfin','Σουπιοκαλάμαρο','Bigfin reef squid'],['b-flying','Θράψαλο','Flying squid'],['b-bogue','Γόπα','Bogue'],['b-horsemack','Σαφρίδι','Horse mackerel'],
      ['b-garfish','Ζαργάνα','Garfish'],['b-sardine','Σαρδέλα','Sardine'],['b-prawn','Γαρίδα','Prawn'],['b-mullet','Κεφαλόπουλο','Small mullet'],['b-octopus','Χταποδάκι','Small octopus'],['b-picarel','Μαρίδα','Picarel'],['b-mackerel','Σκουμπράκι','Small mackerel'],['b-chub','Κολιός','Chub mackerel'],['b-crab','Καβουράκι','Small crab'],['b-saddled','Μελανούρι','Saddled seabream']],
    L:[['b-corn','Καλαμπόκι','Sweetcorn'],['b-worm','Σκουλήκι','Worm'],['b-maggot','Σκουληκάκια','Maggots'],['b-bread','Ψωμί / ζύμη','Bread / dough'],['b-boilie','Boilies','Boilies'],['b-pellet','Pellets','Pellets'],['b-sardine','Νεκρό ψαράκι','Dead baitfish']]}; /* nc258 γ2: δολώματα λίμνης */
  var LIVE=T(' (ζωντανό)',' (live)');
  /* μέθοδοι: [κλειδί, εικόνα, ΕΛ, EN, υπότιτλος ΕΛ, EN, στυλ = τιμές της σημερινής «Τεχνικής»] */
  var METH=window.AKMethods.METH, SQM=window.AKMethods.SQM; /* m-methods (27/12/2026): η λίστα είναι στο methods.js, κοινή με την Έναρξη εξόδου */
  var TCAN={'Spinning από στεριά':'Spinning','Βυθού από στεριά':'Βυθού','Με πλωτήρα από στεριά':'Με πλωτήρα','Σαγλαντζιά':'Σαλαγκιά'};
  function tcan(v){ v=techStore(v||''); return TCAN[v]||v; }   /* παλιές τιμές «… από στεριά» = ίδια τεχνική (μόνο στην ανάγνωση· τα παλιά ψάρια δεν αλλάζουν) */
  function techLbl(v,pp){ return methName(v,typeof pp==='string'&&pp?pp:prof); }
  /* nc251 (Dinos 12/12): για καλαμάρι / θράψαλο πρώτα οι μέθοδοί τους (καθετή με καλαμαριέρες, συρτή, eging, tip run, θραψαλιέρες) */
  var SQLA=/^(Loligo|Todarodes|Illex|Sepioteuthis|Alloteuthis|Ommastrephes|Ommastrephidae)\b/;
  function isSquid(){ var la=pickLa||latinOf(sp.value)||''; return SQLA.test(la); }
  /* nc254 (Dinos 12/12 + εξωτερικοί): τρεις κάρτες ανά ομάδα· καμία μέθοδος με φως ή ψαροντούφεκο τη νύχτα (απαγορεύονται σε Κύπρο/Ελλάδα) */
  var THLA=/^(Todarodes|Illex|Ommastrephes|Ommastrephidae)\b/, CTLA=/^(Sepia|Sepiola)\b/;
  function cephGrp(){ var la=pickLa||latinOf(sp.value)||''; return THLA.test(la)?'thr':CTLA.test(la)?'cut':SQLA.test(la)?'sq':''; }
  /* r-a2 (Dinos 15/12/2026 22:20 «Ναι»): σειρά καρτών ανά χώρα, ίδια με τα πακέτα περιοχής (packs/region/CY.json, GR.json · test region-cards).
     Ακτή ΚΥ/ΕΛ: Βυθού/surf → Απίκο/πλωτήρας → Ρίψεις → Χταπόδι. Σκάφος ΚΥ: Καθετή → Συρτή → Χταπόδι → Ρίψεις → Πλωτήρας. Σκάφος ΕΛ και αλλού: όπως πριν.
     Αλλάζει μόνο η θέση της κάρτας· οι τιμές που αποθηκεύονται μένουν ίδιες. */
  var MORD={cy:{boat:['vert','troll','octo','cast','float'],shore:['surf','apiko','cast','octo']},gr:{shore:['surf','apiko','cast','octo']}};
  function methOrd(L){ var o=null; try{ o=(MORD[lawReg()]||{})[prof]; }catch(x){} if(!o) return L; return L.slice().sort(function(a,b){ var i=o.indexOf(a[0]), j=o.indexOf(b[0]); return (i<0?99:i)-(j<0?99:j); }); }
  function methList(){ var L=methOrd(METH[prof]||METH.boat); try{ var g=cephGrp(), c=g&&SQM[g]&&SQM[g][prof]; if(c) return [c].concat(L); }catch(x){} return L; }
  function methOf(v){ v=tcan(v); if(!v) return null; var L=methList(); for(var i=0;i<L.length;i++) if(L[i][6].indexOf(v)>=0) return L[i]; return null; }
  function shoreLike(){ return prof==='shore'; }
  var LAKET={feeder:'Feeder / κυπρίνος',apiko:'Με πλωτήρα',bomb:'Με πλωτήρα',single:'Βυθού με δόλωμα',bcast:'Βυθού με δόλωμα',float:'Με πλωτήρα',sinker:'Βυθού με δόλωμα',free:'Βυθού με δόλωμα'}; /* nc258: όχι ζωντανό δόλωμα στη λίμνη (Dinos 12:54) */
  function rigTech(r){ return prof==='lake'?tcan(LAKET[r[0]]||r[5]):autoMap(tcan(shoreLike()?r[5]:r[4]),liveNow()); } function liveNow(){ return String(bait.value||'').trim()?bState==='live':rigLive; } /* nc258 γ3: «ζωντανό» από το δόλωμα, όχι από την καρτέλα που κοιτάς */ /* nc258: νέα ψάρια με τις ίδιες τιμές (όχι «… από στεριά») */
  function rigList(c){ return RIGS[c].filter(function(r){ if(r[0]==='needle'&&rigSel!=='needle'&&cephGrp()!=='thr') return false; /* nc263: η βελόνα μόνο για θράψαλο */ var cd=r[6]==='a'?'bsl':r[6]==='m'?'bs':r[6]; return cd.indexOf(prof==='lake'?'l':shoreLike()?'s':'b')>=0; }); } /* nc264: κωδικός = σε ποια ψαρέματα (b σκάφος, s ακτή, l λίμνη) */ /* nc263 (Dinos 13/12 09:34): ζόκα και πολυάγκιστρο ('m') μόνο σε σκάφος/ακτή· στα φράγματα της Κύπρου 1 αγκίστρι */ /* λίμνη: μόνο αρματωσιές για παντού, με τεχνικές λίμνης */
  function baitImg(){ var v=String(bait.value||'').trim(); if(!v) return ''; var hit=null; ['B','V','L'].some(function(c){ return BAITS[c].some(function(b){ if(baitIs(b,c==='V')||baitIs(b,c!=='V')){ hit=b[0]; return true; } return false; }); }); return hit; }
  var lnAutoT=false; /* nc263: AUTO από τη γραμμή (όχι «από την αρματωσιά») */
  function setTech(v,auto){ tech.value=techShow(v); wiAutoT=false; rigAuto=!!auto; liveAuto=false; lnAutoT=false; /* nc258: πρώτα οι σημαίες — το input ξαναζωγραφίζει (autoNow) */ try{ tech.dispatchEvent(new Event('input',{bubbles:true})); }catch(x){} wiAutoT=false; wiNote.hidden=true; rigAuto=!!auto; try{ syncTech(); }catch(x){} }
  function techAuto(){ return !String(tech.value||'').trim()||wiAutoT||rigAuto; }
  /* —— φύλλα —— */
  var gSh=null;
  function gSheet(title,fill){ if(gSh||saving||save.disabled) return; /* nc262: όχι φύλλο πάνω από φόρμα που αποθηκεύεται */ var body=h('div',{class:'ncgs'}), moved=[];
    function mv(el,into){ if(!el) return null; if(moved.indexOf(el)<0) moved.push(el); (into||body).append(el); if([visFld,depNote,tkLostBox,wiNote,baitCol].indexOf(el)<0) el.hidden=false; return el; }
    fill(body,mv); if(wiNote) wiNote.hidden=!wiAutoT;
    body.append(h('button',{type:'button',class:'btn pri full ncgok',text:T('Έτοιμο','Done'),onclick:function(){ if(gSh) gSh.close(false,'user'); }}));
    gSh=B.sheet({title:title,body:body,stack:true,cls:'ncgsheet',onclose:function(){ moved.forEach(function(el){ gHold.append(el); }); gSh=null; gPaint(); try{ askPaint(); }catch(x){} }}); }
  function gGrid(items){ return h('div',{class:'ncgg'},items); }
  function gTile(img,name,sub,on,fn,cls){ return h('button',{type:'button',class:'ncgt'+(cls?' '+cls:''),'aria-pressed':String(!!on),onclick:fn},img?gImg(img):h('span',{class:'ncgt0'}),h('b',{text:name}),sub?h('small',{text:sub}):null); }
  /* newcatch-a2b 1.14.247 (Dinos 11/12 16:56 «ναι», spec §4): μορφή/κατάσταση δολώματος, αρματωσιά ως πεδίο, δόλωμα από την έξοδο, δόλωμα στο τεχνητό,
     «Η ζόκα σου», «+ Πρόσθεσε δόλωμα», κουτιά/αναζήτηση/«Οποιοσδήποτε τύπος», «Το έχασα» με παρατεταμένο πάτημα.
     Νέα ΠΡΟΑΙΡΕΤΙΚΑ πεδία στο ψάρι: rig, bf (whole/piece/strip), bst (fresh/frozen/live), bol (none/set· χωρίς = δεν δηλώθηκε), bsrc/bids (από την έξοδο), lk (τύπος τεχνητού χωρίς μάρκα).
     Γράφονται μόνο όταν τα αγγίξεις· το «bait» μένει το κείμενο που διαβάζουν όλα τα άλλα. */
  var bForm=e&&e.bf||'', bState=e&&e.bst||'', bTouch=false, bSrc=e&&e.bsrc==='trip'?{ids:(e.bids||[]).slice(),orig:e.bait||''}:null, bol=e&&e.bol||'', lkSel=e&&e.lk||'';
  var TIPK=['head','tai','inch','sabiki'], FRM={whole:[T('ολόκληρο','whole')],piece:[T('κομμάτι','piece')],strip:[T('λωρίδα','strip')]}, STN={fresh:T('νωπό','fresh'),frozen:T('κατεψυγμένο','frozen'),live:T('ζωντανό','live')};
  /* a2b (αξιολόγηση): το κείμενο του δολώματος είναι η αλήθεια· η παρένθεση αφαιρείται μόνο αν έχει δικές μας λέξεις (π.χ. «(λωρίδα, κατεψυγμένο)»), ποτέ κείμενο του χρήστη */
  function bParse(v){ var FW={'ολόκληρο':'whole','whole':'whole','κομμάτι':'piece','piece':'piece','λωρίδα':'strip','strip':'strip'}, SW={'νωπό':'fresh','fresh':'fresh','κατεψυγμένο':'frozen','frozen':'frozen','ζωντανό':'live','live':'live'};
    v=String(v||'').trim(); var m=v.match(/^(.*?)\s*\(([^()]*)\)\s*$/), r={base:v,f:'',s:''}; if(!m) return r; var ps=m[2].split(',').map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean);
    if(!ps.length||!ps.every(function(x){ return FW[x]||SW[x]; })) return r; ps.forEach(function(x){ if(FW[x]) r.f=FW[x]==='whole'?'':FW[x]; else r.s=SW[x]==='fresh'?'':SW[x]; }); r.base=m[1]; return r; }
  function baitBase(v){ return bParse(v).base; }
  function bSync(){ if(!String(bait.value||'').trim()) return; var p=bParse(bait.value); bForm=p.f; bState=p.s; } /* nc249: χωρίς δόλωμα ακόμα, η μορφή/κατάσταση που πάτησες μένει (μπαίνει όταν διαλέξεις δόλωμα) */
  function srcName(){ return bSrc?(bSrc.name!=null?bSrc.name:baitBase(bSrc.orig)):null; }
  function baitCompose(base){ if(!base) return ''; var p=[]; if(bForm&&bForm!=='whole') p.push(FRM[bForm][0]); if(bState==='frozen'||bState==='live') p.push(STN[bState]); return base+(p.length?' ('+p.join(', ')+')':''); }
  function baitIs(b,live){ var v=String(bait.value||'').trim(); if(!v) return false; var pp=bParse(v), lv=pp.s==='live', core=pp.base.toLowerCase(); return !!live===lv&&(core===b[1].toLowerCase()||core===b[2].toLowerCase()); }
  function myBaits(){ var a=ls.get('alkyon-mybaits',[]); return Array.isArray(a)?a:[]; }
  /* είδη της εξόδου που γίνονται δόλωμα (speciesToBait) */
  var S2B=[[/^loligo|^alloteuthis/i,/καλαμ|squid/i,'b-squid','Καλαμάρι','Squid'],[/^sepioteuthis/i,/σουπιοκαλ|bigfin/i,'b-bigfin','Σουπιοκαλάμαρο','Bigfin reef squid'],[/^sepia/i,/σουπι|cuttle/i,'b-cuttle','Σουπιά','Cuttlefish'],
    [/^todarodes|^illex|^ommastreph/i,/θράψαλ|θραψαλ|flying squid/i,'b-flying','Θράψαλο','Flying squid'],[/^octopus|^eledone/i,/χταπ|octop/i,'b-octopus','Χταπόδι','Octopus'],[/^boops/i,/γόπ|γοπ|bogue/i,'b-bogue','Γόπα','Bogue'],
    [/^trachurus/i,/σαφρίδ|σαφριδ|σαυρίδ|σαυριδ|horse mackerel/i,'b-horsemack','Σαφρίδι','Horse mackerel'],[/^spicara/i,/μαρίδ|μαριδ|picarel/i,'b-picarel','Μαρίδα','Picarel'],[/^scomber/i,/σκουμπρ|κολιό|κολιο|mackerel/i,'b-mackerel','Σκουμπρί','Mackerel'],
    [/^belone/i,/ζαργάν|ζαργαν|garfish/i,'b-garfish','Ζαργάνα','Garfish'],[/^sardina/i,/σαρδέλ|σαρδελ|sardine/i,'b-sardine','Σαρδέλα','Sardine'],[/^engraulis/i,/γαύρ|γαυρ|anchov/i,'b-anchovy','Γαύρος','Anchovy'],
    [/^mugil|^chelon|^liza/i,/κέφαλ|κεφαλ|mullet/i,'b-mullet','Κεφαλόπουλο','Small mullet'],[/^oblada/i,/μελανούρ|μελανουρ|saddled/i,'b-saddled','Μελανούρι','Saddled seabream']];
  function tripBaits(){ var tid=null; try{ var sf=ls.get('alkyon-safe',{})||{}; tid=(e&&e.trip)||(sf.active?sf.id:null)||(opt&&opt.trip)||null; }catch(x){} if(!tid) return []; var m={}, out=[];
    st().raw('bites').forEach(function(b){ if(b.trip!==tid||b.miss||b.rel||b.deleted||b.gear||(e&&b.id===e.id)) return; var la=String(b.latin||''), nm=String(b.species||'');
      S2B.some(function(r){ if(r[0].test(la)||r[1].test(nm)){ var k=r[2]; if(!m[k]){ m[k]={r:r,n:0,ids:[]}; out.push(m[k]); } m[k].n+=Math.max(1,+b.cnt||1); m[k].ids.push(b.id); return true; } return false; }); });
    return out; }
  function lureKind(){ var l=wiOn?wiSel()[0]:null; return l?(l.kind||''):lkSel; }
  function tipOn(){ return prof!=='spear'&&TIPK.indexOf(lureKind())>=0; }
  function pickBait(name,c,trip){ baitOpen=false; bSync(); if(c==='V'){ bState='live'; bForm=''; } else if(bState==='live') bState=''; bait.value=baitCompose(name); bTouch=true; bSrc=trip?{ids:trip.ids.slice(),name:name}:null;
    try{ bait.dispatchEvent(new Event('input',{bubbles:true})); }catch(x){}
    if(!tipOn()&&ln&&!lnTouched) ln=null; /* nc260 */ if(tipOn()){ bol='set'; } else { if(wiOn) wiLures.forEach(function(y){ var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); lkSel=''; } /* ένα «σε τι τσίμπησε»· με ζόκα/tenya/inchiku το δόλωμα μπαίνει ΠΑΝΩ στο τεχνητό */
    if(wiAutoT&&!tipOn()){ tech.value=''; wiAutoT=false; wiNote.hidden=true; }
    if(c!=='V'&&liveAuto&&rigAuto&&!rigSel){ tech.value=''; rigAuto=false; liveAuto=false; } if(c!=='V') liveAuto=false; /* nc258 γ3: νεκρό δόλωμα → όχι «με ζωντανό» */ if(c==='V'&&techAuto()&&!rigSel&&!tipOn()){ setTech(autoMap('Ζωντανό δόλωμα',true),true); liveAuto=true; try{ gPaint(); }catch(x){} }
    gUser.pick=true; try{ syncBait(); }catch(x){} try{ drawTk(); tkPaint(); }catch(x){} }
  bait.addEventListener('input',function(ev){ if(!ev.isTrusted) return; bTouch=true; if(bSrc&&baitBase(bait.value)!==srcName()) bSrc=null; });
  function clearBait(){ bait.value=''; bTouch=true; bSrc=null; try{ bait.dispatchEvent(new Event('input',{bubbles:true})); }catch(x){} try{ syncBait(); }catch(x){} }
  /* nc249: «ολόκληρο/νωπό» δεν φαίνονται επιλεγμένα πριν τα πατήσεις (στα δεδομένα δεν αλλάζει τίποτα: κενό = ολόκληρο/νωπό, όπως πριν) */
  var fPick=!!(e&&e.bait), sPick=!!(e&&e.bait);
  function formSeg(withLive,redraw){ bSync(); var w=h('div',{class:'ncgfm'});
    var f=h('div',{class:'chips ncgch',role:'group','aria-label':T('Μορφή','Form')},(prof==='lake'?['whole','piece']:['whole','piece','strip']).map(function(k){ return h('button',{type:'button',class:'chip sm','aria-pressed':String(bForm?bForm===k:(fPick&&k==='whole')),text:FRM[k][0],onclick:function(){ bSync(); bForm=k==='whole'?'':k; fPick=true; bTouch=true; var bs=baitBase(bait.value); if(bs) bait.value=baitCompose(bs); redraw(); gPaint(); }}); }));
    var sl=withLive?['fresh','frozen','live']:['fresh','frozen'];
    var s=h('div',{class:'chips ncgch',role:'group','aria-label':T('Κατάσταση','State')},sl.map(function(k){ return h('button',{type:'button',class:'chip sm','aria-pressed':String(bState?bState===k:(sPick&&k==='fresh')),text:STN[k],onclick:function(){ bSync(); bState=k==='fresh'?'':k; sPick=true; bTouch=true; var bs=baitBase(bait.value); if(bs) bait.value=baitCompose(bs); redraw(); gPaint(); }}); }));
    w.append(h('small',{class:'ncgfl',text:T('Μορφή','Cut')}),f,h('small',{class:'ncgfl',text:T('Κατάσταση','State')}),s); return w; }
  function addBaitFlow(redraw,live){ var go=function(){ B.speciesPick(function(nm){ var la=''; try{ la=latinOf(nm)||''; }catch(x){} var box=h('div',{class:'ncgadd'},h('b',{text:nm}),h('div',{class:'chips'},[['live',T('Ζωντανό','Live')],['fresh',T('Νωπό','Fresh')],['both',T('Και τα δύο','Both')]].map(function(k){
        return h('button',{type:'button',class:'chip',text:k[1],onclick:function(){ var a=myBaits().filter(function(x){ return String(x.name).toLowerCase()!==nm.toLowerCase(); }); a.unshift({name:nm,latin:la,live:k[0]!=='fresh',fresh:k[0]!=='live'}); ls.set('alkyon-mybaits',a.slice(0,30)); try{ B.emit('store','alkyon-mybaits'); }catch(x){} redraw(); }}); })));
        try{ document.querySelector('.ncgsheet.on .ncgp').prepend(box); }catch(x){} }); };
    if(B.speciesPick) go(); else if(B.loadDeferred) B.loadDeferred().then(go).catch(function(){}); }
  function myTiles(c,redraw){ return myBaits().filter(function(x){ return c==='V'?x.live:x.fresh!==false; }).map(function(x){ var u=spU(x.name,x.latin), b=['',x.name,x.name];
      return h('button',{type:'button',class:'ncgt ncgmy','aria-pressed':String(baitIs(b,c==='V')),onclick:function(){ var on=baitIs(b,c==='V'); if(on){ clearBait(); bol=tipOn()?'':bol; } else pickBait(x.name,c,null); redraw(); gPaint(); }},
        u?h('img',{src:u,alt:'',loading:'lazy'}):h('span',{class:'ncgt0'}),h('b',{text:x.name}),h('small',{text:T('δικό σου','yours')})); }); }
  /* nc261 (Dinos 12/12 20:26): μόλις διαλέξεις δόλωμα, το πλέγμα μαζεύεται σε μία γραμμή με «Αλλαγή» (όπως η αρματωσιά) */
  var baitOpen=false;
  function baitPick(c,redraw){ var g=baitGrid(c,redraw), on=baitOpen?null:g.querySelector('.ncgt[aria-pressed=true]'); if(!on) return g;
    var im=on.firstElementChild?on.firstElementChild.cloneNode(true):null, nb=on.querySelector('b');
    return h('button',{type:'button',class:'ncgrigsel ncgbaitsel',onclick:function(){ baitOpen=true; redraw(); }},im,h('b',{text:nb?nb.textContent:String(bait.value||'')}),h('span',{class:'ncgchg',text:T('Αλλαγή','Change')})); }
  function baitGrid(c,redraw){ var items=[];
    tripBaits().forEach(function(t){ var r=t.r, nm=EN?r[4]:r[3], b=['',r[3],r[4]]; items.push(gTile(r[2],nm,(c==='V'?T('πιάστηκε σήμερα','caught today'):T('πιάστηκε σήμερα','caught today'))+' · '+t.n,baitIs(b,c==='V')&&!!bSrc,function(){ if(baitIs(b,c==='V')&&bSrc){ clearBait(); } else pickBait(nm,c,t); redraw(); gPaint(); },'ncgtrip')); });
    items=items.concat(myTiles(c,redraw));
    (c==='B'&&prof==='lake'?BAITS.L:BAITS[c]).filter(function(b){ return medHere()||['b-bogue','b-picarel','b-saddled','b-limpet'].indexOf(b[0])<0; }).forEach(function(b){ /* nc262: εκτός Μεσογείου χωρίς γόπα/μαρίδα/μελανούρι/πεταλίδα */ items.push(gTile(b[0],EN?b[2]:b[1],'',baitIs(b,c==='V')&&!bSrc,function(){ if(baitIs(b,c==='V')&&!bSrc){ clearBait(); } else pickBait(EN?b[2]:b[1],c,null); redraw(); gPaint(); })); });
    items.push(h('button',{type:'button',class:'ncgt ncgplus',onclick:function(){ addBaitFlow(redraw,c==='V'); }},h('span',{class:'ncgt0',text:'＋'}),h('b',{text:T('Πρόσθεσε δόλωμα','Add bait')})));
    return gGrid(items); }
  /* κουτιά: μόνο με «ναι» του χρήστη· φίλτρο + αναζήτηση στο πλέγμα των τεχνητών */
  var BOXOF={egi:'sq',octo:'sq',trsq:'sq',jig:'jg',slow:'jg',micro:'jg',inch:'jg',tai:'jg',head:'jg',sabiki:'jg',troll:'tr',skirt:'tr',feather:'tr'}, BOXN={sq:T('Καλαμάρι','Squid'),jg:'Jigging',tr:T('Συρτή','Trolling'),sh:T('Ρίψεις / ακτή','Casting / shore')};
  var boxF='', lureQ='';
  /* nc253 1.14.253 (spec §4 «Boxes this trip»): τα τεχνητά που διάλεξες στην έναρξη της εξόδου = πρώτο φίλτρο, ανοιχτό από προεπιλογή σε νέο ψάρι */
  var tripBox=[]; try{ if(!e&&B.trip&&B.trip.loss) tripBox=B.trip.loss.box()||[]; }catch(x){} if(tripBox.length) boxF='@trip';
  /* m-lure-form (Φ1): τα κουτιά με σταθερό κωδικό (B.lureBox, tackle-core.js) και όχι με το όνομα, ώστε ελληνικά/αγγλικά και μετονομασίες να δίνουν το ίδιο κουτί.
     Οι κωδικοί εδώ είναι οι κωδικοί κουτιού· το κείμενο του chip είναι το όνομα. Χωρίς B.lureBox (παλιό tackle-core στη μνήμη), όπως πριν με το όνομα. */
  var LB=B.lureBox||null; function bxK(x){ return LB?LB.key(x):(x.box||''); }
  function boxes(){ var o=[]; wiLures.forEach(function(x){ var k=bxK(x); if(k&&o.indexOf(k)<0) o.push(k); }); return o; }
  function bxLab(k){ if(!LB) return k; var x=wiLures.filter(function(y){ return bxK(y)===k; })[0]; return LB.label(k,x); }
  function makeBoxes(){ wiLures.forEach(function(x){ if(bxK(x)) return; var o={}; if(LB) LB.set(o,LB.auto(x.kind)); else o.box=BOXN[BOXOF[x.kind]||'sh']; Object.assign(x,o); try{ var raw=st().raw('tackle').filter(function(y){ return y.id===x.id; })[0]; if(raw) st().save('tackle',Object.assign({},raw,o)); }catch(z){} }); ls.set('alkyon-box-offer',1); }
  function lureFilter(){ if(!wiGrid) return; var q=lureQ.trim().toLowerCase(); [].forEach.call(wiGrid.children,function(c){ var id=c.dataset.id; if(!id) return; var x=wiLures.filter(function(y){ return y.id===id; })[0]; if(!x) return;
      var on=tkSel.indexOf(id)>=0, ok=(!boxF||(boxF==='@trip'?tripBox.indexOf(id)>=0:bxK(x)===boxF))&&(!q||[x.name,x.brand,x.model,x.color,x.col,x.colour,x.size,(x.w||[]).join(' '),x.notes,x.kind,B.tackleKindShort?B.tackleKindShort(x.kind||'other'):''].filter(Boolean).join(' ').toLowerCase().indexOf(q)>=0); c.hidden=!(ok||on); }); }
  var LKG=[[T('Jig','Jigs'),['jig','slow','micro','inch','tai']],[T('Καλαμάρι & χταπόδι','Squid & octopus'),['egi','octo','trsq']],[T('Σκληρά','Hard baits'),['minnow','popper','pencil','crank','jerk','spoon','spin','vib']],[T('Σιλικόνες & ζόκες','Soft & jig heads'),['soft','head']],[T('Συρτή','Trolling'),['troll','skirt','feather']],[T('Άλλα','Other'),['sabiki','other']]];
  function kindName(k){ return B.tackleKind?B.tackleKind(k):k; }
  /* ===== nc252 1.14.252 (Dinos 12/12 05:44): πολλές καλαμαριέρες στη γραμμή ===========================================
     Γραμμή με θέσεις (1 = επάνω/σκάφος … n = κοντά στο βαρίδι, έως 10), ★ «τσίμπησε εδώ» (πολλά επιτρέπονται), βάθος που σταμάτησε η γραμμή,
     παράσυρση/άγκυρα, φως, μηχανάκι, αποθηκευμένες αρματωσιές (tackle type 'rig'). Νέα ΠΡΟΑΙΡΕΤΙΚΑ πεδία ψαριού: line, ldep, anch, light, reel, lcred.
     Το υπάρχον πεδίο τεχνητού (tk) παίρνει την καλαμαριέρα ΜΟΝΟ με ένα ★ (αλλιώς τίποτα), ώστε τα παλιά στατιστικά να μένουν σωστά. */
  var ln=null, lnAct=0, lnTouched=false, ldep=null, anch='', light='', reel='', lnAuto=false;
  function lnNew(n){ ln={s:new Array(n||4).fill(null),st:[],k:null,rig:'',rv:0,mod:false}; lnAct=0; }
  function lnRigs(){ var sq=false; try{ sq=isSquid(); }catch(x){} var la=pickLa||latinOf(sp.value)||''; var thr=/^(Todarodes|Illex|Ommastrephes|Ommastrephidae)/.test(la);
    return st().raw('tackle').filter(function(x){ return x.type==='rig'&&!x.deleted; }).sort(function(a,b){ var ra=(thr&&a.sp==='thr')||(!thr&&sq&&a.sp==='squid')?0:1, rb=(thr&&b.sp==='thr')||(!thr&&sq&&b.sp==='squid')?0:1; return ra-rb||((b._u||0)-(a._u||0)); }); }
  function lnFromRig(r){ ln={s:(r.jigs||[]).slice(0,10).map(function(id){ return id||null; }),st:[],k:r.k!=null?r.k:null,rig:r.id,rv:r.v||1,mod:false}; if(!ln.s.length) ln.s=[null,null,null,null]; lnAct=ln.s.indexOf(null); if(lnAct<0) lnAct=0; }
  function lnName(id){ var x=id&&st().raw('tackle').filter(function(y){ return y.id===id; })[0]; return x?(x.name||''):''; }
  function lnUnmod(){ if(!ln||!ln.rig) return; var r=st().raw('tackle').filter(function(y){ return y.id===ln.rig; })[0]; ln.mod=!r||JSON.stringify((r.jigs||[]).slice(0,10))!==JSON.stringify(ln.s)||(r.k!=null?r.k:null)!==ln.k; }
  function lnToast(){ if(!ln||!ln.rig||!ln.mod) return; var r=st().raw('tackle').filter(function(y){ return y.id===ln.rig; })[0]; if(!r) return;
    B.toast(T('Άλλαξε για σήμερα','Changed for today'),5000,{label:T('Ενημέρωση «','Update “')+(r.name||'')+T('»','”'),fn:function(){ var o=Object.assign({},r,{jigs:ln.s.slice(),k:ln.k,v:(r.v||1)+1}); st().save('tackle',o); ln.rv=o.v; ln.mod=false; B.emit('store','alkyon-tackle'); B.toast(T('Η αρματωσιά ενημερώθηκε.','Rig updated.')); try{ lnDraw(); gPaint(); }catch(x){} }}); }
  function lnFill(x){ if(!ln) lnNew(4); lnTouched=true; gUser.pick=true; var i=lnAct; if(i<0||i>=ln.s.length) i=ln.s.indexOf(null); if(i<0) i=ln.s.length-1;
    ln.s[i]=x.id; var nx=ln.s.indexOf(null); lnAct=nx>=0?nx:-1; var was=ln.mod; lnUnmod(); if(ln.mod&&!was) lnToast(); lnDraw(); gPaint(); }
  function lnKeep(){ if(!ln||!ln.s.some(Boolean)) return; var d=new Date(), lb=(isSquid()&&/^(Todarodes|Illex)/.test(pickLa||latinOf(sp.value)||''))?T('Θραψάλια','Flying squid'):T('Καθετή','Vertical');
    var r={type:'rig',name:lb+' '+ln.s.filter(Boolean).length+' · '+d.getDate()+'/'+(d.getMonth()+1),jigs:ln.s.slice(),k:ln.k,sp:/^(Todarodes|Illex)/.test(pickLa||'')?'thr':isSquid()?'squid':'other',v:1};
    var id=st().save('tackle',r); ln.rig=id||r.id||''; ln.rv=1; ln.mod=false; B.emit('store','alkyon-tackle'); B.toast(T('Κρατήθηκε ως αρματωσιά: ','Kept as a rig: ')+r.name+T(' (αλλάζεις όνομα στο Προφίλ › Εξοπλισμός)',' (rename in Profile › Tackle)'),4000); lnDraw(); }
  var lnBox=h('div',{class:'lnbox'});
  function chip(lb,on,fn,cls){ return h('button',{type:'button',class:'chip'+(cls?' '+cls:''),'aria-pressed':String(!!on),text:lb,onclick:fn}); }
  function lnDraw(){ lnBox.replaceChildren(); var rigs=lnRigs();
    var sqOn=false; try{ sqOn=isSquid(); }catch(x){} if(!ln&&!rigs.length&&!sqOn&&!wiLures.some(function(y){ return /^(egi|trsq)$/.test(y.kind||''); })) return; /* μόνο όπου έχει νόημα (καλαμάρια/θράψαλα ή καλαμαριέρες στο κουτί) */
    var top=h('div',{class:'chips lnrigs',role:'group','aria-label':T('Οι αρματωσιές μου','My rigs')});
    rigs.slice(0,4).forEach(function(r){ top.append(chip(r.name||T('Αρματωσιά','Rig'),!!(ln&&ln.rig===r.id),function(){ lnFromRig(r); lnTouched=true; gUser.pick=true; wiLures.forEach(function(y){ var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); lnDraw(); gPaint(); try{ drawTk(); }catch(x){} })); });
    top.append(chip(T('Πολλές στη γραμμή','Several on the line'),!!(ln&&!ln.rig),function(){ if(!ln||ln.rig) lnNew(4); lnTouched=true; wiLures.forEach(function(y){ var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); try{ if(prof==='boat'&&!String(tech.value||'').trim()){ setTech('Καθετή με καλαμαριέρες',true); lnAutoT=true; } }catch(x){} /* nc262: σκάφος χωρίς μέθοδο → «Καθετή με καλαμαριέρες» AUTO (μια μέθοδος που υπάρχει μένει, nc258d) */ lnDraw(); gPaint(); try{ wiDraw(); }catch(x){} }));
    top.append(chip(T('Μία καλαμαριέρα','One jig'),!ln,function(){ ln=null; lnTouched=true; lnDraw(); gPaint(); try{ wiDraw(); }catch(x){} }));
    lnBox.append(h('p',{class:'ncgq lnh',text:rigs.length?T('Οι αρματωσιές μου','My rigs'):T('Γραμμή με καλαμαριέρες','Line of jigs')}),top);
    if(!ln) return;
    var n=ln.s.length, list=h('ol',{class:'lnline','aria-label':T('Η γραμμή από πάνω (σκάφος) προς τα κάτω (βαρίδι)','The line from top (boat) to bottom (sinker)')});
    lnBox.append(h('p',{class:'lnend',text:'▲ '+T('επάνω (σκάφος)','top (boat)')}));
    ln.s.forEach(function(id,i){ var on=ln.st.indexOf(i+1)>=0, x=id&&wiLures.filter(function(y){ return y.id===id; })[0];
      var row=h('li',{class:'lnrow'+(i===lnAct?' lnact':'')+(on?' lnstar':'')});
      var slot=h('button',{type:'button',class:'lnslot','aria-label':T('Θέση ','Position ')+(i+1)+(id?': '+lnName(id):T(': άδεια',': empty')),onclick:function(){ lnAct=i; lnDraw(); }},h('b',{class:'lnn',text:String(i+1)}),x?wiArt(x):null,h('span',{class:'lnnm',text:id?lnName(id):(i===lnAct?T('διάλεξε από κάτω ↓','pick below ↓'):T('άδεια θέση','empty'))}));
      var star=h('button',{type:'button',class:'lnst','aria-pressed':String(on),'aria-label':T('Τσίμπησε στη θέση ','Caught at position ')+(i+1),text:on?'★':'☆',onclick:function(){ var j=ln.st.indexOf(i+1); if(j>=0) ln.st.splice(j,1); else ln.st.push(i+1); lnTouched=true; gUser.pick=true; lnDraw(); gPaint(); }});
      row.append(slot,star);
      if(on&&ln.st.length>1){ ln.c=ln.c||{}; var ci=h('input',{type:'number',inputmode:'numeric',min:'1',max:'20',class:'lnc',value:String(ln.c[i+1]||1),'aria-label':T('Πόσα στη θέση ','How many at position ')+(i+1)}); ci.addEventListener('input',function(){ var v=parseInt(ci.value,10); if(v>0&&v<=20) ln.c[i+1]=v; else delete ln.c[i+1]; }); row.append(ci); }
      list.append(row); });
    lnBox.append(list);
    var nRow=h('div',{class:'lnn2'},h('button',{type:'button',class:'chip sm',text:'− '+T('θέση','slot'),disabled:n<=1,onclick:function(){ if(ln.s.length>1){ ln.s.pop(); ln.st=ln.st.filter(function(p){ return p<=ln.s.length; }); if(lnAct>=ln.s.length) lnAct=ln.s.length-1; lnUnmod(); lnDraw(); gPaint(); } }}),
      h('span',{text:n+T(' θέσεις',' slots')}),h('button',{type:'button',class:'chip sm',text:'+ '+T('θέση','slot'),disabled:n>=10,onclick:function(){ if(ln.s.length<10){ ln.s.push(null); lnAct=ln.s.length-1; lnUnmod(); lnDraw(); } }}));
    var kIn=h('input',{type:'number',inputmode:'numeric',min:'0',step:'10',value:ln.k!=null?String(ln.k):'',placeholder:'g','aria-label':T('Βαρίδι (g)','Sinker (g)')});
    kIn.addEventListener('input',function(){ var v=parseFloat(kIn.value); ln.k=isFinite(v)&&v>0?v:null; lnUnmod(); });
    var kRow=h('label',{class:'fld lnk'},h('span',{text:'▼ '+T('βαρίδι (g)','sinker (g)')}),kIn);
    lnBox.append(nRow,kRow); try{ stepify(kIn,10,T('βαρίδι','sinker')); }catch(x){}
    var UU=window.AlkyonUnits, du=UU&&UU.depthUnit?UU.depthUnit():'m', dOut=function(m){ return m==null?'':(UU&&UU.depthOut?UU.depthOut(m):String(m)); }, dInU=function(v){ return UU&&UU.depthIn?UU.depthIn(v):v; }; /* nc262: βάθος γραμμής στη μονάδα βάθους του χρήστη (αποθηκεύεται σε m) */
    var dIn=h('input',{type:'number',inputmode:'decimal',min:'0',step:'1',value:dOut(ldep),placeholder:du,'aria-label':T('Σταμάτησε η γραμμή στα','Line stopped at')+' ('+du+')'});
    dIn.addEventListener('input',function(){ var v=parseFloat(String(dIn.value).replace(',','.')); ldep=isFinite(v)&&v>0?dInU(v):null; lnAuto=false; lnTouched=true; gPaint(); });
    var sb=num(dep); lnBox.append(h('label',{class:'fld lnd'},h('span',{text:T('Σταμάτησε η γραμμή στα','Line stopped at')+' ('+du+')'+(sb?T(' · βυθός ',' · seabed ')+sb+' '+du:'')+(lnAuto?' · AUTO':'')}),dIn)); try{ stepify(dIn,1,T('βάθος γραμμής','line depth')); }catch(x){}
    function seg3(lb,vals,cur,set){ return h('div',{class:'lnseg'},h('small',{text:lb}),h('div',{class:'chips'},vals.map(function(v){ return chip(v[1],cur===v[0],function(){ set(cur===v[0]?'':v[0]); lnTouched=true; lnDraw(); }); }))); }
    lnBox.append.apply(lnBox,[prof==='boat'?seg3(T('Βάρκα','Boat'),[['drift',T('Παράσυρση','Drifting')],['anch',T('Άγκυρα','Anchored')]],anch,function(v){ anch=v; }):null,
      seg3(T('Φως','Light'),[['none',T('Κανένα','None')],['lamp',T('Προβολέας','Lamp')],['stick',T('Starlight στη γραμμή / τζιγκ','Light stick on line / jig')],['rodstick',T('Starlight στο καλάμι (δείκτης)','Light stick on rod (bite indicator)')]],light,function(v){ light=v; }),
      lightNote(),
      seg3(T('Μηχανάκι','Reel'),[['hand',T('Χέρι','Hand line')],['rod',T('Καλάμι','Rod')],['elec',T('Ηλεκτρικό','Electric')]],reel,function(v){ reel=v; })].filter(Boolean));
    if(ln.s.some(Boolean)&&!ln.rig) lnBox.append(h('button',{type:'button',class:'linkbtn lnkeep',text:T('Κράτα ως αρματωσιά','Keep as a rig'),onclick:lnKeep}));
    if(ln.rig&&ln.mod) lnBox.append(h('small',{class:'lnmod',text:T('Άλλαξε για σήμερα (η αποθηκευμένη αρματωσιά έμεινε ίδια).','Changed for today (the saved rig is unchanged).')}));
  }
  /* προεπιλογή: η γραμμή/βάθος/σκάφος/φως/μηχανάκι του προηγούμενου ψαριού της ίδιας μέρας και ίδιου ψαρέματος (όχι τα ★) */
  (function(){ try{ if(e){ if(e.line){ ln={s:(e.line.s||[]).slice(),st:(e.line.st||[]).slice(),k:e.line.k!=null?e.line.k:null,rig:e.line.rig||'',rv:e.line.rv||0,mod:!!e.line.mod,c:Object.assign({},e.line.c||{})}; } /* nc263: τα ★ ανά θέση (c) δεν χάνονται */ ldep=e.ldep!=null?e.ldep:null; anch=e.anch||''; light=e.light||''; reel=e.reel||''; return; }
    var td=new Date(); td=td.getFullYear()+'-'+B.pad(td.getMonth()+1)+'-'+B.pad(td.getDate()); var last=st().raw('bites').filter(function(b){ return !b.deleted&&b.date===td&&(b.prof||'boat')===prof&&(b.line||b.ldep!=null||b.anch||b.light||b.reel); }).sort(function(a,b){ return (String(b.date||'')+String(b.time||'')).localeCompare(String(a.date||'')+String(a.time||'')); })[0];
    if(last){ if(last.line) ln={s:(last.line.s||[]).slice(),st:[],k:last.line.k!=null?last.line.k:null,rig:last.line.rig||'',rv:last.line.rv||0,mod:!!last.line.mod}; ldep=last.ldep!=null?last.ldep:null; anch=last.anch||''; light=last.light||''; reel=last.reel||''; lnAuto=ldep!=null; } }catch(x){} })();
  /* nc254 (Dinos 12/12 08:46 + εξωτερικοί, όλοι «B»): το «Φως» μένει (καταγραφή, όχι πρόταση)· όπου ο νόμος το απαγορεύει, ήπια γραμμή με τον νόμο.
     Starlight στο καλάμι = δείκτης τσιμπήματος, όχι προσέλκυση → χωρίς σημείωση. Ποτέ στο μοίρασμα (δεν περνά στην κάρτα). */
  /* nc258: νόμοι κάτω από τα στυλ (Κύπρος: σαγλαντζιά μόνο ορισμένες μέρες· Κύπρος/Ελλάδα: ψαροντούφεκο όχι νύχτα, φακό, φιάλη· Ελλάδα όχι τον Μάιο) */
  function methLaw(key){ var c=lightCountry();
    if(key==='octo'&&c==='cy'&&prof==='boat') return T('Κύπρος: σαγλαντζιά/χταπόδι από σκάφος μόνο με μέρα, Δευτέρα, Τετάρτη, Σάββατο, Κυριακή και αργίες (Ιούλιο–Αύγουστο κάθε μέρα).','Cyprus: octopus grapnel / octopus from a boat only by day, on Mon, Wed, Sat, Sun and holidays (July–August any day).');
    if(key==='spear'&&c==='cy') return T('Κύπρος: όχι από τη δύση ως την ανατολή, όχι με φιάλη, όχι με φως.','Cyprus: not from sunset to sunrise, no scuba, no lights.');
    if(key==='spear'&&c&&c!=='cy'&&c!=='gr'&&EU27.test(c)) return T('ΕΕ: μόνο χωρίς φιάλη, από την αυγή ως το σούρουπο (Καν. (ΕΕ) 2019/1241, άρθ. 7). Έλεγξε και τους εθνικούς κανόνες.','EU: only without breathing apparatus, from dawn to dusk (Reg. (EU) 2019/1241, art. 7). Check national rules too.'); /* r-a2 */
    if(key==='spear'&&c==='gr') return T('Ελλάδα: όχι τον Μάιο, όχι από τη δύση ως την ανατολή, όχι με φιάλη ή φως.','Greece: not in May, not from sunset to sunrise, no scuba or lights.');
    return ''; }
  function lightCountry(){ try{ var g=curLL(); var c=g&&B.countryAt?B.countryAt(g.lat,g.lon):null; return c||(B.country?B.country():''); }catch(x){ return ''; } }
  function lightNote(){ if(light!=='lamp'&&light!=='stick') return null; var c=lightCountry(), t;
    if(c==='cy') t=T('Στην Κύπρο οι όροι της ερασιτεχνικής άδειας (ΤΑΘΕ 2026) απαγορεύουν τις φωτεινές πηγές στο ψάρεμα. Το ψάρι αποθηκεύεται κανονικά.','In Cyprus the recreational licence terms (DFMR 2026) do not allow light sources for fishing. The catch is saved as usual.');
    else if(c==='gr') t=T('Στην Ελλάδα απαγορεύεται το φως για προσέλκυση ψαριών (Π.Δ. 373/85). Το ψάρι αποθηκεύεται κανονικά.','In Greece light to attract fish is not allowed (P.D. 373/85). The catch is saved as usual.');
    else if(c==='es') t=T('Στην Ισπανία απαγορεύεται κάθε μέσο προσέλκυσης, ρητά και το φως, στην ερασιτεχνική αλιεία από σκάφος (R.D. 347/2011· τα εσωτερικά ύδατα έχουν και τοπικούς κανόνες). Το ψάρι αποθηκεύεται κανονικά.','In Spain any means of attraction, expressly including lights, is not allowed in recreational boat fishing (R.D. 347/2011; inner waters also have regional rules). The catch is saved as usual.');
    else if(c==='it') t=T('Στην Ιταλία οι κανόνες της ερασιτεχνικής αλιείας συνήθως δεν επιτρέπουν φωτεινές πηγές (εκτός από φακό στο καμάκι). Έλεγξε τον τοπικό νόμο.','In Italy recreational fishing rules usually do not allow light sources (except a torch for spearing by hand). Check the local law.');
    else t=T('Το φως δεν επιτρέπεται παντού. Έλεγξε τον τοπικό νόμο.','Light is not allowed everywhere. Check the local law.');
    return h('p',{class:'lnlaw',role:'note',text:t}); }
  function lnRecord(rec){ try{ if(prof==='lake'||prof==='spear'){ ['line','lcred','ldep','anch','light','reel'].forEach(function(k){ delete rec[k]; }); return; } /* nc258: γραμμή καλαμαριέρων/φως όχι σε λίμνη/ψαροντούφεκο· «άγκυρα/παράσυρση» μόνο σκάφος */ if(ln&&ln.s.some(Boolean)){ var L={s:ln.s.slice(),st:ln.st.slice().sort(function(a,b){ return a-b; })}; if(ln.k!=null) L.k=ln.k; if(ln.rig){ L.rig=ln.rig; L.rv=ln.rv||1; if(ln.mod) L.mod=true; } if(ln.c&&L.st.length>1){ var cc={}; L.st.forEach(function(p){ if(ln.c[p]>1) cc[p]=ln.c[p]; }); if(Object.keys(cc).length) L.c=cc; } rec.line=L;
        rec.lcred=L.st.length===1?'star':L.st.length?'multi':'all'; } else { delete rec.line; delete rec.lcred; }
      if(ldep!=null) rec.ldep=ldep; else delete rec.ldep; ['anch','light','reel'].forEach(function(k){ var v={anch:prof==='boat'?anch:'',light:light,reel:reel}[k]; if(v) rec[k]=v; else delete rec[k]; }); }catch(x){} }
  function lnLures(){ if(!ln) return null; if(ln.st.length===1){ var id=ln.s[ln.st[0]-1]; return id?[id]:[]; } return []; }
  function openPick(){ rigOpen=false; gSheet(T('Σε τι τσίμπησε;','What did it bite on?'),function(body,mv){
      var noBait=!!(baitCol&&baitCol.hidden), tabs=[['lure',T('Τεχνητό','Lure')]].concat(noBait?[]:[['bait',T('Δόλωμα','Bait')]].concat(prof==='lake'?[]:[['live',T('Ζωντανό','Live bait')]]));
      if(!gTab) gTab=((wiOn&&wiSel().length)||lkSel)&&bol!=='set'?'lure':/(ζωντανό|live)\)\s*$/i.test(String(bait.value||''))?'live':String(bait.value||'').trim()?'bait':((wiOn||noBait)?'lure':'bait');
      if(noBait) gTab='lure'; if(gTab==='live'&&prof==='lake') gTab='bait'; /* nc258: όχι «Ζωντανό» στη λίμνη */
      var seg=h('div',{class:'seg ncgseg',role:'tablist'}), pane=h('div',{class:'ncgp'});
      function draw(){ var st0=pane.scrollTop; [].forEach.call(seg.children,function(b){ b.setAttribute('aria-selected',String(b.dataset.v===gTab)); });
        if(baitCol&&baitCol.parentNode===pane) gHold.append(baitCol); if(wiGrid&&wiGrid.parentNode===pane) gHold.append(wiGrid); if(tkDet.parentNode===pane) gHold.append(tkDet); if(tkSug.parentNode===pane) gHold.append(tkSug);
        pane.replaceChildren();
        if(gTab==='lure'){
          if(wiOn){ var bx=boxes();
            if(!bx.length&&wiLures.length>=8&&!ls.get('alkyon-box-offer',0)) pane.append(h('div',{class:'ncgoffer'},h('p',{text:T('Έχεις ','You have ')+wiLures.length+T(' τεχνητά. Να γίνουν κουτιά από τους τύπους τους (Καλαμάρι, Jigging, Συρτή, Ρίψεις); Τα αλλάζεις μετά.',' lures. Make boxes from their types (Squid, Jigging, Trolling, Casting)? You can change them later.')}),
              h('div',{class:'ncgofb'},h('button',{type:'button',class:'btn pri',text:T('Φτιάξε κουτιά','Make boxes'),onclick:function(){ makeBoxes(); draw(); }}),h('button',{type:'button',class:'btn',text:T('Όχι τώρα','Not now'),onclick:function(){ ls.set('alkyon-box-offer',1); draw(); }}))));
            var tbN=wiLures.filter(function(y){ return tripBox.indexOf(y.id)>=0; }).length; if(!tbN&&boxF==='@trip') boxF='';
            if(bx.length||tbN) pane.append(h('div',{class:'chips ncgbox',role:'group','aria-label':T('Κουτιά','Boxes')},(tbN?['@trip']:[]).concat([''],bx).map(function(k){ return h('button',{type:'button',class:'chip sm'+(k==='@trip'?' nctrip':''),'aria-pressed':String(boxF===k),text:k==='@trip'?T('Αυτής της εξόδου · ','This trip · ')+tbN:(k?bxLab(k):T('Όλα','All')),onclick:function(){ boxF=k; draw(); }}); })));
            if(wiLures.length>6){ var qi=h('input',{type:'search',class:'ncgq2',placeholder:T('Αναζήτηση (μάρκα, χρώμα, μέγεθος)','Search (brand, colour, size)'),value:lureQ,oninput:function(){ lureQ=qi.value; lureFilter(); }}); pane.append(qi); }
            if(prof!=='lake'&&(lnSq()||((lnTouched||(e&&e.line))&&ln&&ln.s.some(Boolean)))){ lnDraw(); pane.append(lnBox); } /* nc262: «Γραμμή με καλαμαριέρες» μόνο για καλαμάρια/θράψαλα */ mv(wiGrid,pane); mv(tkDet,pane); lureFilter(); if(tkSug.textContent) mv(tkSug,pane); /* nc263: η συμβουλή τεχνητών στα τεχνητά, όχι στο «Καλάμι» */
            pane.append(h('small',{class:'ncghint',text:T('Κράτα πατημένο ένα τεχνητό αν το έχασες.','Press and hold a lure if you lost it.')})); }
          else pane.append(h('p',{class:'sub',text:T('Δεν έχεις καταχωρίσει τεχνητά. Τα προσθέτεις στο Προφίλ › Εξοπλισμός, ή διάλεξε τύπο παρακάτω.','You have not added any lures. Add them in Profile › Tackle, or pick a type below.')}),
            h('button',{type:'button',class:'btn full',text:T('Πρόσθεσε τεχνητό','Add a lure'),onclick:function(){ goTackle(''); }}));
          /* «Οποιοσδήποτε τύπος · χωρίς μάρκα»: lk (χωρίς δικό σου τεχνητό) */
          var any=h('details',{class:'ncgany',open:!!lkSel||!wiOn},/* nc263: χωρίς δικά σου τεχνητά η λίστα τύπων είναι ανοιχτή */h('summary',{text:T('Οποιοσδήποτε τύπος · χωρίς μάρκα','Any type · no brand')+(lkSel?' · '+kindName(lkSel):'')}));
          /* nc253 (spec §4): «Πιο συχνοί τύποι» ανοιχτή πρώτη (από τα ψάρια σου) · κλειστή ομάδα δείχνει 3 μικρές εικόνες */
          var kc={}; try{ B.store.raw('bites').forEach(function(b){ if(b.deleted) return; if(b.lk) kc[b.lk]=(kc[b.lk]||0)+1; (b.tk||[]).forEach(function(id){ var y=wiLures.filter(function(z){ return z.id===id; })[0]; if(y&&y.kind) kc[y.kind]=(kc[y.kind]||0)+1; }); }); }catch(x){}
          var kOk=function(k){ return prof==='lake'?['egi','octo','trsq','troll','skirt','feather','sabiki','tai','inch','slow','micro'].indexOf(k)<0:prof==='shore'?['troll','skirt','feather','trsq'].indexOf(k)<0:true; }, LKG2=LKG.map(function(g){ return [g[0],g[1].filter(kOk)]; }).filter(function(g){ return g[1].length; }); /* nc260: τύποι ανά ψάρεμα */
          var ALLK=[].concat.apply([],LKG2.map(function(g){ return g[1]; })), top=ALLK.filter(function(k){ return kc[k]; }).sort(function(a,b){ return kc[b]-kc[a]; }).slice(0,4);
          (top.length?[[T('Πιο συχνοί τύποι','Most used types'),top,1]]:[]).concat(LKG2).forEach(function(g){ var peek=h('span',{class:'ncglkp'}); if(!g[2]) g[1].slice(0,3).forEach(function(k){ try{ var a3=B.tkArt3d?B.tkArt3d('lure',k,null):''; if(a3) peek.append(h('span',{class:'wiart',html:a3})); }catch(x){} });
            var gd=h('details',{class:'ncglk',open:!!g[2]||g[1].indexOf(lkSel)>=0},h('summary',{},h('span',{text:g[0]}),peek)), gr=h('div',{class:'ncglkg'});
            g[1].forEach(function(k){ var art=''; try{ art=B.tkArt3d?B.tkArt3d('lure',k,null):''; }catch(x){}
              gr.append(h('button',{type:'button',class:'ncgt ncglt','aria-pressed':String(lkSel===k&&!(wiOn&&wiSel().length)),onclick:function(){ var on=lkSel===k; lkSel=on?'':k; if(on&&wiAutoT){ tech.value=''; wiAutoT=false; try{ syncTech(); }catch(x){} }
                  if(!on){ if(wiOn) wiLures.forEach(function(y){ var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); if(bol==='set'){ bol=''; clearBait(); } var tv=wiTech(k); if(tv&&(techAuto())){ tech.value=techShow(tv); wiAutoT=true; rigAuto=false; try{ syncTech(); }catch(x){} } }
                  gUser.pick=true; try{ drawTk(); tkPaint(); }catch(x){} draw(); gPaint(); }},art?h('span',{class:'wiart',html:art}):h('span',{class:'ncgt0'}),h('b',{text:kindName(k)}))); });
            gd.append(gr); any.append(gd); });
          pane.append(any); pane.scrollTop=st0; return; }
        var c=gTab==='live'?'V':'B';
        /* nc258 γ2: η αρματωσιά μαζεύεται σε μία γραμμή μόλις επιλεγεί, για να φαίνεται το «2 · Δόλωμα» */
        var rSelR=rigList(c).filter(function(r){ return r[0]===rigSel; })[0];
        if(rSelR&&!rigOpen) pane.append(h('h4',{class:'ncgh',text:T('1 · Αρματωσιά','1 · Rig')}),h('button',{type:'button',class:'ncgrigsel',onclick:function(){ rigOpen=true; draw(); }},gImg(rigImg(rSelR)),h('b',{text:EN?rSelR[3]:rSelR[2]}),h('span',{class:'ncgchg',text:T('Αλλαγή','Change')})));
        else pane.append(h('h4',{class:'ncgh',text:T('1 · Αρματωσιά','1 · Rig')}),gGrid(rigList(c).map(function(r){ return gTile(rigImg(r),EN?r[3]:r[2],'',rigSel===r[0],function(){
            var wasR=rigSel===r[0]; rigSel=wasR?'':r[0]; rigLive=gTab==='live'; if(!wasR&&rigSel!=='zoka'&&rigSel!=='tenya') bol=''; if(rigSel&&!gUser.pick&&wiOn){ wiLures.forEach(function(y){ if((rigSel==='zoka'&&y.kind==='head')||(rigSel==='tenya'&&(y.kind==='tai'||y.kind==='head'))) return; var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); lkSel=''; if(wiAutoT){ tech.value=''; wiAutoT=false; if(wiNote) wiNote.hidden=true; } try{ drawTk(); }catch(x){} } /* nc260: η αρματωσιά δεν κρατά το τεχνητό του προηγούμενου ψαριού */ bTouch=true; rigOpen=!rigSel; if(rigSel&&(techAuto()||rigAuto)) setTech(rigTech(r),true); else if(wasR&&rigAuto&&techStore(tech.value)===rigTech(r)){ tech.value=''; rigAuto=false; try{ syncTech(); }catch(x){} } gUser.pick=true; draw(); gPaint(); }); })));
        /* «Η ζόκα σου»: ζόκα/tenya από τα δικά σου → ίδια εγγραφή με τεχνητό + δόλωμα */
        if(rigSel==='zoka'||rigSel==='tenya'){ var heads=wiLures.filter(function(x){ return x.kind==='head'||(rigSel==='tenya'&&x.kind==='tai'); });
          pane.append(h('h4',{class:'ncgh',text:rigSel==='zoka'?T('Η ζόκα σου','Your jig head'):T('Το tenya σου','Your tenya')}),
            heads.length?h('div',{class:'chips ncgheads'},heads.map(function(x){ var on=tkSel.indexOf(x.id)>=0, w=(x.w&&x.w.length?' · '+(B.tackleW?B.tackleW(x.w[0]):x.w[0]+' g'):'');
              return h('button',{type:'button',class:'chip','aria-pressed':String(on),text:(x.name||'')+w,onclick:function(){ if(!on){ wiLures.forEach(function(y){ var i=tkSel.indexOf(y.id); if(i>=0) tkSel.splice(i,1); }); tkSel.push(x.id); lkSel=''; if(String(bait.value||'').trim()) bol='set'; } else { var i=tkSel.indexOf(x.id); if(i>=0) tkSel.splice(i,1); } gUser.pick=true; try{ drawTk(); tkPaint(); }catch(z){} draw(); gPaint(); }}); }))
            :h('small',{class:'ncghint',text:T('Δεν έχεις ζόκα στα τεχνητά σου.','No jig heads in your lures.')})); }
        pane.append(h('h4',{class:'ncgh',text:gTab==='live'?T('2 · Ζωντανό δόλωμα','2 · Live bait'):T('2 · Δόλωμα','2 · Bait')})); pane.append(baitPick(c,draw)); if(c==='B') pane.append(formSeg(false,draw)); /* nc258 γ2: κομμάτι/κατάσταση μετά το δόλωμα */ /* nc249: πρώτα αρματωσιά, μετά δόλωμα (όπως το mockup) */
        pane.append(h('h4',{class:'ncgh',text:T('Άλλο δόλωμα','Other bait')})); mv(baitCol,pane); pane.scrollTop=st0; }
      tabs.forEach(function(k){ seg.append(h('button',{type:'button',role:'tab',data:{v:k[0]},text:k[1],onclick:function(){ gTab=k[0]; baitOpen=false; draw(); /* nc258 γ3: η αλλαγή καρτέλας δεν αλλάζει αρματωσιά ούτε μέθοδο */ }})); });
      if(tabs.length>1) body.append(seg); body.append(pane); draw(); }); }
  /* «Δόλωμα στο τεχνητό» (ζόκα, tai rubber, inchiku, τσαπαρί): μορφή · κατάσταση · ποιο δόλωμα · «Χωρίς δόλωμα» */
  function openTip(){ gSheet(T('Δόλωμα στο τεχνητό','Bait on the lure'),function(body){ var pane=h('div',{class:'ncgp'});
      function draw(){ pane.replaceChildren(String(bait.value||'').trim()?formSeg(false,draw):null, /* nc263: μορφή/κατάσταση μόνο αφού διαλέξεις δόλωμα */ /* nc261 (Dinos 12/12 20:26): χωρίς «ζωντανό» στο δόλωμα του τεχνητού· το ζωντανό έχει δική του καρτέλα */
          h('button',{type:'button',class:'btn full ncgnone','aria-pressed':String(bol==='none'),text:T('Χωρίς δόλωμα','No bait'),onclick:function(){ bol='none'; clearBait(); gUser.pick=true; draw(); gPaint(); }}),
          baitPick('B',draw)); }
      body.append(pane); draw(); }); }

  function openMeth(){ gSheet(prof==='spear'?T('Πώς ψάρεψες;','How did you fish?'):T('Μέθοδος','Method'),function(body,mv){
      var L=methList(), cur=methOf(tech.value), step=prof==='spear'?L[0]:null, wrap=h('div'), prevT=null; /* nc261: «‹» μετά από κάρτα χωρίς στυλ γυρνά την προηγούμενη μέθοδο */
      function draw(){ wrap.replaceChildren();
        if(!step){ wrap.append(h('p',{class:'ncgq',text:T('Πώς ψάρεψες;','How did you fish?')}),h('div',{class:'ncgm'},L.map(function(m){ return h('button',{type:'button',class:'ncgmc','aria-pressed':String(!!cur&&cur[0]===m[0]),onclick:function(){
              if(m[6].length===1&&!methLaw(m[0])){ setTech(m[6][0]); gUser.meth=true; if(gSh) gSh.close(false,'user'); return; } if(m[6].indexOf(tcan(tech.value))<0){ prevT={v:tech.value,a:rigAuto,w:wiAutoT,m:gUser.meth}; setTech(m[6][0]); gUser.meth=true; } else prevT=null; step=m; draw(); }} /* nc261: η κάρτα μόνη της αποθηκεύει μέθοδο (το πρώτο στυλ)· το στυλ το αλλάζεις από κάτω */,m[1]?gImg(m[1]):null,h('span',{class:'ncgmt'},h('b',{text:EN?m[3]:m[2]}),h('small',{text:EN?m[5]:m[4]}))); }))); }
        else { if(prof!=='spear') wrap.append(h('button',{type:'button',class:'ncgback',text:'‹ '+(EN?step[3]:step[2]),onclick:function(){ if(prevT){ tech.value=prevT.v; rigAuto=prevT.a; wiAutoT=prevT.w; gUser.meth=prevT.m; prevT=null; try{ syncTech(); }catch(x){} } step=null; draw(); }}));
          wrap.append(h('p',{class:'ncgq',text:T('Στυλ','Style')}),h('div',{class:'chips ncgst'},step[6].map(function(v){ return h('button',{type:'button',class:'chip','aria-pressed':String(tcan(tech.value)===v),text:techLbl(v),onclick:function(){ prevT=null; setTech(v); gUser.meth=true; if(gSh) gSh.close(false,'user'); }}); })));
          var lw=methLaw(step[0]); if(lw) wrap.append(h('p',{class:'lnlaw',text:lw})); } }
      body.append(wrap); draw();
      /* nc257: το «Ή γράψε άλλη τεχνική» μένει κενό όταν η τεχνική είναι από τις κάρτες· η επιλογή φαίνεται σε chip με ✕ (το AUTO δεν χάνεται αν γράψεις) */
      var curBox=h('div',{class:'ncmcur'}), oIn=h('input',{type:'text',class:'ncmoth',autocomplete:'off',enterkeyhint:'done',placeholder:prof==='spear'?T('π.χ. καρτέρι σε πέτρα στα 8 m','e.g. ambush on a rock at 8 m'):prof==='lake'?T('π.χ. κυπρίνος με καλαμπόκι','e.g. carp on sweetcorn'):T('π.χ. καθετή κοντά στα βράχια','e.g. vertical near the rocks')});
      function inCards(){ var v=tcan(tech.value); return !!v&&methList().some(function(m){ return m[6].indexOf(v)>=0; }); }
      function paintCur(){ curBox.replaceChildren(); var v=String(tech.value||'').trim(); if(!v) return;
        curBox.append(h('span',{class:'chip sm','aria-pressed':'true'},h('span',{text:techLbl(tcan(v))+(wiAutoT?T(' · AUTO από το τεχνητό',' · AUTO from the lure'):rigAuto?(lnAutoT&&!rigSel?T(' · AUTO από τη γραμμή',' · AUTO from the jig line'):liveAuto&&!rigSel?T(' · AUTO από το ζωντανό δόλωμα',' · AUTO from the live bait'):T(' · AUTO από την αρματωσιά',' · AUTO from the rig')):'')}),
          h('button',{type:'button',class:'ncmx','aria-label':T('Καθάρισμα μεθόδου','Clear method'),text:'✕',onclick:function(){ tech.value=''; wiAutoT=false; rigAuto=false; try{ syncTech(); }catch(x){} gUser.meth=true; oIn.value=''; paintCur(); step=prof==='spear'?L[0]:null; cur=null; draw(); }}))); }
      oIn.value=(inCards()||wiAutoT||rigAuto)?'':String(tech.value||'');   /* AUTO = μόνο στο chip, όχι διπλό στο πεδίο */
      oIn.addEventListener('input',function(){ tech.value=oIn.value; wiAutoT=false; rigAuto=false; gUser.meth=true; try{ tech.dispatchEvent(new Event('input',{bubbles:true})); syncTech(); }catch(x){} paintCur(); cur=methOf(tech.value); });
      var other=h('div',{class:'ncgother'},curBox,h('p',{class:'ncgq',text:T('Ή γράψε άλλη τεχνική','Or type another technique')}),oIn); body.append(other); paintCur(); /* nc257: το «από το τεχνητό» το λέει πια το chip */
      }); }
  function openDet(){ gSheet(prof==='spear'?T('Βουτιά','Dive'):T('Βάθος, βαρίδι','Depth & setup'),function(body,mv){ mv(depFld); mv(depNote); if(lbf) mv(lbf.el); if(prof==='spear') mv(visFld); else if(!(ln&&ln.s.some(Boolean)&&lnSq())) mv(snkFld); /* nc262: με γραμμή καλαμαριέρων το βαρίδι είναι μόνο στη γραμμή (όχι δύο πεδία) */ depNote.hidden=!depAuto; }); } /* η ορατότητα αποθηκεύεται μόνο στο ψαροντούφεκο (όπως πριν) */
  function openSet(){ gSheet(prof==='spear'?T('Ψαροντούφεκο','Speargun'):T('Καλάμι & μηχανή','Rod & reel'),function(body,mv){
      var setIds=tkItems.filter(function(x){ return x.type==='set'||x.type==='rod'||x.type==='reel'; }).map(function(x){ return x.id; }); /* nc263: η «Πετονιά» και με καλάμι/μηχανή χωρίς σετ */
      if(prof!=='spear'&&setIds.length){ var hl=h('button',{type:'button',class:'tkset nchand'},h('span',{class:'tkck'}),h('span',{class:'tx'},h('b',{text:T('Πετονιά','Hand line')}),h('small',{text:T('χωρίς καλάμι','no rod')})));
        var hp=function(){ var none=!tkSel.some(function(id){ return setIds.indexOf(id)>=0; })&&!!(gUser.set||(e&&(e.tk||[]).length)); /* nc262: η «Πετονιά» δεν φαίνεται επιλεγμένη πριν την πατήσεις */ hl.classList.toggle('on',none); hl.setAttribute('aria-pressed',String(none)); hl.firstChild.innerHTML=none?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''; };
        hl.addEventListener('click',function(){ tkItems.forEach(function(x){ if(setIds.indexOf(x.id)<0||tkSel.indexOf(x.id)<0) return; [x.id].concat(memOf(x).filter(function(id){ var y=tkItems.filter(function(z){ return z.id===id; })[0]; return !(y&&y.type==='lure'); })).forEach(function(id){ /* nc262: η «Πετονιά» δεν βγάζει τεχνητό */ var i=tkSel.indexOf(id); if(i>=0) tkSel.splice(i,1); }); }); gUser.set=true; drawTk(); tkPaint(); hp(); });
        hpNow=hp; body.append(hl); hp(); } if(prof==='spear'&&!tkItems.some(function(x){ return x.type==='gun'||x.type==='set'; })) body.append(h('button',{type:'button',class:'btn full',text:T('Πρόσθεσε ψαροντούφεκο','Add a speargun'),onclick:function(){ goTackle(''); }})); /* nc262: ψαροντούφεκο χωρίς όπλο → κουμπί */ /* «Πετονιά» = κανένα σετ (χωρίς νέο πεδίο) */
      mv(tkBox); mv(tkLostBox); drawLost(); }); }
  function pfReset(){ try{ mineAp=null; setTimeout(mineDraw,0); }catch(x){} var isSp=prof==='spear'; tkItems=tackleFor(prof); wiLures=tkItems.filter(function(x){ return x.type==='lure'&&(!x.archived||!!(e&&e.tk&&e.tk.indexOf(x.id)>=0)); }); wiOn=wiLures.length>0&&!isSp; /* nc263: όχι «sp» (κρύβει το πεδίο είδους) */
    if(wiOn&&!wiGrid) wiGrid=h('div',{class:'wig nosub',role:'group','aria-label':T('Τα τεχνητά σου','Your lures')});
    var ok={}; tkItems.forEach(function(x){ ok[x.id]=1; }); tkSel=(e?(e.tk||[]).slice():lastTk(prof)).filter(function(id){ return ok[id]; }); /* nc251: στην επεξεργασία ξεκινά από τα αρχικά του ψαριού· τα χαμένα μένουν χαμένα */ bForm=''; bState=''; fPick=false; sPick=false;
    tech.value=''; wiAutoT=false; rigAuto=false; rigSel=''; lkSel=''; bol=''; gTab=''; gUser.pick=gUser.meth=gUser.set=false; if(wiNote) wiNote.hidden=true;
    if(String(bait.value||'').trim()) clearBait(); try{ syncTech(); }catch(x){} try{ drawTk(); drawLost(); tkPaint(); }catch(x){} try{ gPaint(); }catch(x){} }
  /* —— 4 γραμμές —— */
  function goTackle(q){ B.ask((q?q+' ':'')+(e?T('Για να πας στον Εξοπλισμό, η φόρμα κλείνει και οι αλλαγές δεν αποθηκεύονται. Να πάμε;','To go to Tackle, this form closes and the changes are not saved. Go there?'):T('Για να πας στον Εξοπλισμό, η φόρμα κλείνει. Ό,τι έγραψες κρατιέται ως πρόχειρο για όταν ξανανοίξεις «Νέο ψάρι». Να πάμε;','To go to Tackle, this form closes. What you entered is kept as a draft for the next “New catch”. Go there?')),[T('Ναι, Εξοπλισμός','Yes, Tackle'),T('Όχι τώρα','Not now')],false,true).then(function(y){ if(!y) return; if(gSh){ try{ gSh.close(true,'user'); }catch(x){} } setTimeout(function(){ sh.close(); if(!e) try{ ls.set('alkyon-nc-back',Date.now()); }catch(x){} setTimeout(function(){ location.hash='#tackle'; },250); },30); }); } /* nc263: στον Εξοπλισμό φαίνεται «← Πίσω στο νέο ψάρι» */ /* nc261: κάθε δρόμος προς τον Εξοπλισμό ρωτά πριν κλείσει τη φόρμα */
  function gRow(k,label,fn){ var ic=h('span',{class:'ncgi'}), v=h('b',{class:'ncgv'}), s=h('small',{class:'ncgs2'}), r=h('button',{type:'button',class:'ncgr',data:{k:k},onclick:function(){ padClose(); fn(); }},ic,h('span',{class:'ncgtx'},h('small',{class:'ncgl',text:label}),v,s),h('i',{class:'ncgc','aria-hidden':'true',text:'›'}));
    return {el:r,ic:ic,v:v,s:s}; }
  /* ===== nc255 1.14.255 (Dinos 12/12 08:22 + εξωτερικοί): «Τα δικά σου» =====================================================
     Συνδυασμοί εξοπλισμού (μέθοδος + αρματωσιά + δόλωμα με μορφή/κατάσταση + τεχνητό/τύπος + σετ) με ένα πάτημα.
     Αποθήκευση: κομμάτι εξοπλισμού type 'mine' (συγχρονίζεται όπως τα άλλα)· ★ = καρφιτσωμένο, πάντα πρώτο, ίδια θέση.
     Προτάσεις: ίδιος συνδυασμός ≥ 3 ψάρια σε ≥ 2 εξόδους/μέρες, ίδιο προφίλ. Το ψάρι γράφει ΡΗΤΑ τις τιμές + rec.mine (πηγή)· αν σβηστεί το preset, το ψάρι δεν αλλάζει. */
  var mineAp=null, methNote='';
  function mineSig(o){ return [o.prof||'boat',techStore(o.tech||''),o.rig||'',String(o.bait||'').trim().toLowerCase(),o.bol||'',o.lk||'',(o.tk||[]).slice().sort().join(',')].join('|'); }
  function mineCur(){ var o={prof:prof,tech:techStore(tech.value),rig:rigSel,bait:String(bait.value||'').trim(),bol:bol,lk:(lkSel&&!(wiOn&&wiSel().length))?lkSel:'',tk:tkSel.slice()}; if(ln&&ln.s.some(Boolean)){ var wl={}; wiLures.forEach(function(y){ wl[y.id]=1; }); o.tk=o.tk.filter(function(id){ return !wl[id]; }); } return o; }
  function mineSaved(){ return st().raw('tackle').filter(function(x){ return x.type==='mine'&&!x.deleted&&(x.prof||'boat')===prof; }); }
  function mineEmpty(o){ return !o.tech&&!o.rig&&!o.bait&&!o.lk&&!(o.tk||[]).length; }
  function mineName(o){ var a=[]; if(o.rig){ var r=(rigList('B').concat(rigList('V'))).filter(function(q){ return q[0]===o.rig; })[0]; if(r) a.push(EN?r[3]:r[2]); }
    if(o.bait) a.push(String(o.bait).replace(/\s*\(.*\)\s*$/,'')); if(!a.length&&o.lk) a.push(kindName(o.lk)); if(!a.length){ var l=(o.tk||[]).map(function(id){ return wiLures.filter(function(y){ return y.id===id; })[0]; }).filter(Boolean)[0]; if(l) a.push(l.name||''); }
    if(o.tech) a.push(techShow(o.tech)); return a.filter(Boolean).slice(0,2).join(T(' με ',' with ')).replace(/^(.)/,function(c){ return c.toUpperCase(); })||T('Συνδυασμός','Combo'); }
  function mineSuggest(){ var cnt={}, days={}, ex={}, saved={}; mineSaved().forEach(function(x){ saved[mineSig(x)]=1; }); var dis=ls.get('alkyon-mine-no',[])||[];
    st().raw('bites').forEach(function(b){ if(b.deleted||b.miss||(b.prof||'boat')!==prof||(e&&b.id===e.id)) return; var o={prof:b.prof||'boat',tech:b.tech||'',rig:b.rig||'',bait:b.bait||'',bol:b.bol||'',lk:b.lk||'',tk:(b.tk||[]).filter(function(id){ return !(b.line&&(b.line.s||[]).indexOf(id)>=0); })}; if(mineEmpty(o)) return;
      var k=mineSig(o); cnt[k]=(cnt[k]||0)+1; (days[k]=days[k]||{})[b.trip||b.date]=1; if(!ex[k]) ex[k]=o; });
    return Object.keys(cnt).filter(function(k){ return cnt[k]>=3&&Object.keys(days[k]).length>=2&&!saved[k]&&dis.indexOf(k)<0; }).sort(function(a,b){ return cnt[b]-cnt[a]; }).map(function(k){ return Object.assign({sug:true,n:cnt[k],name:mineName(ex[k])},ex[k]); }); }
  function mineApply(p){ var prev={tech:tech.value,rig:rigSel,bait:bait.value,bol:bol,lk:lkSel,tk:tkSel.slice(),bt:bTouch,gp:gUser.pick,gm:gUser.meth,wa:wiAutoT,ra:rigAuto,lv:liveAuto,la:lnAutoT,ln:ln?JSON.parse(JSON.stringify(ln)):null,bs:bSrc,bf:bForm,bst:bState}; /* nc263: η Αναίρεση επαναφέρει και τις σημαίες AUTO */
    var ok={}; tkItems.forEach(function(x){ ok[x.id]=1; }); var lt=(p.tk||[]).filter(function(id){ return ok[id]; });
    if(lt.length) tkSel=lt.slice(); else if(p.bait||p.lk){ var wl2={}; wiLures.forEach(function(y){ wl2[y.id]=1; }); tkSel=tkSel.filter(function(id){ return !wl2[id]; }); } /* χωρίς αποθηκευμένο εξοπλισμό: κρατά σετ/καλάμι, βγάζει μόνο το τεχνητό */ lkSel=p.lk||''; rigSel=p.rig||''; bait.value=p.bait||''; bTouch=true; bSrc=null; bol=p.bol||''; if(p.tech) setTech(p.tech,false); else { tech.value=''; try{ syncTech(); }catch(x){} }
    try{ bait.dispatchEvent(new Event('input',{bubbles:true})); }catch(x){} if(ln&&!(p.line)){ ln=null; } gUser.pick=true; gUser.meth=true; mineAp={id:p.id||'',name:p.name||mineName(p),sig:mineSig(Object.assign({},p,{tk:lt})),tkLess:!lt.length};
    try{ syncBait(); }catch(x){} try{ drawTk(); tkPaint(); wiDraw(); }catch(x){} try{ gPaint(); }catch(x){} mineDraw();
    B.toast(T('Συμπληρώθηκε: ','Filled in: ')+mineAp.name,5000,{label:T('Αναίρεση','Undo'),fn:function(){ wiAutoT=prev.wa; rigAuto=prev.ra; liveAuto=prev.lv; lnAutoT=prev.la; ln=prev.ln; bSrc=prev.bs; bForm=prev.bf; bState=prev.bst; tech.value=prev.tech; rigSel=prev.rig; bait.value=prev.bait; bol=prev.bol; lkSel=prev.lk; tkSel=prev.tk; bTouch=prev.bt; gUser.pick=prev.gp; gUser.meth=prev.gm; mineAp=null; try{ wiNote.hidden=!wiAutoT; }catch(x){} try{ syncTech(); syncBait(); drawTk(); tkPaint(); wiDraw(); gPaint(); }catch(x){} mineDraw(); }}); }
  function mineKeep(p,silent){ var o={type:'mine',name:p.name||mineName(p),prof:prof,tech:p.tech||'',rig:p.rig||'',bait:p.bait||'',bol:p.bol||'',lk:p.lk||'',tk:(p.tk||[]).slice(),star:true};
    var id=st().save('tackle',o); B.emit('store','alkyon-tackle'); if(!silent) B.toast(T('Κρατήθηκε στα «Τα δικά σου»: ','Kept in “Yours”: ')+o.name,3000); mineDraw(); return id; }
  var mineBox=h('div',{class:'ncmine'});
  function mineDraw(){ mineBox.replaceChildren(); if(prof==='spear') return; var sv=mineSaved().sort(function(a,b){ return (b.star?1:0)-(a.star?1:0)||String(a.name).localeCompare(String(b.name)); }), sg=mineSuggest().slice(0,2), all=sv.concat(sg);
    if(!all.length) return; var row=h('div',{class:'chips ncminer',role:'group','aria-label':T('Τα δικά σου','Yours')});
    all.forEach(function(p){ var on=!!(mineAp&&((p.id&&mineAp.id===p.id)||(!p.id&&mineAp.name===p.name)));
      row.append(h('button',{type:'button',class:'chip'+(p.sug?' ncmsug':''),'aria-pressed':String(on),title:p.sug?T('Το κάνεις συχνά (','You do this often (')+p.n+')':'',onclick:function(){ mineApply(p); }},(p.star&&!p.sug?'★ ':'')+(p.name||mineName(p))+(p.sug?' ·  '+p.n+'×':''))); });
    mineBox.append(h('p',{class:'ncgq ncmineh',text:T('Τα δικά σου','Yours')}),row);
    if(mineAp) mineBox.append(h('small',{class:'ncmineap',text:'AUTO · '+T('από «','from “')+mineAp.name+T('» · αλλάζεις οποιοδήποτε πεδίο από κάτω','” · change any field below')})); }
  /* «Να το κρατήσω;» μετά την αποθήκευση: όταν ο συνδυασμός του ψαριού φτάνει για πρόταση (≥3 σε ≥2 εξόδους) και δεν είναι ήδη στα δικά σου */
  function mineAsk(rec){ try{ if(e||prof==='spear') return; var k=mineSig({prof:prof,tech:rec.tech||'',rig:rec.rig||'',bait:rec.bait||'',bol:rec.bol||'',lk:rec.lk||'',tk:(rec.tk||[])}); var s2=mineSuggest().filter(function(p){ return mineSig(p)===k; })[0]; if(!s2) return;
    setTimeout(function(){ B.toast(T('Ψαρεύεις συχνά «','You often fish “')+s2.name+T('». Να το κρατήσω στα δικά σου;','”. Keep it in Yours?'),7000,[{label:T('Κράτα','Keep'),fn:function(){ mineKeep(s2); }},{label:T('Όχι','No'),fn:function(){ var d=ls.get('alkyon-mine-no',[])||[]; d.push(k); ls.set('alkyon-mine-no',d.slice(-50)); }}]); },1200); }catch(x){} }
  var rPick=gRow('pick',T('Τσίμπησε σε','Caught on'),openPick), rMeth=gRow('meth',prof==='spear'?T('Πώς ψάρεψες','How did you fish'):T('Μέθοδος','Method'),openMeth),
      rDet=gRow('det',prof==='spear'?T('Βουτιά','Dive'):T('Βάθος, βαρίδι…','Depth & setup'),openDet), rSet=gRow('set',prof==='spear'?T('Ψαροντούφεκο','Speargun'):T('Καλάμι & μηχανή','Rod & reel'),function(){ if(tkItems.length) return openSet(); goTackle(T('Δεν έχεις ακόμα εξοπλισμό για αυτό το ψάρεμα.','You have no tackle for this kind of fishing yet.')); }); /* nc260: αποφασίζει τη στιγμή του πατήματος και ρωτά πριν κλείσει */
  tech.addEventListener('input',function(ev){ if(ev.isTrusted) gUser.meth=true; });
  var rTip=gRow('tip',T('Δόλωμα στο τεχνητό','Bait on the lure'),function(){ openTip(); }); rTip.el.hidden=true;
  function src(r,txt,kind){ r.s.textContent=txt||''; r.s.className='ncgs2'+(kind?' '+kind:''); r.s.hidden=!txt; }
  function autoNow(){ /* nc258: όταν αλλάζει «Ψάρεμα» ή είδος, το AUTO ξαναϋπολογίζεται (π.χ. όχι «eging» στη λίμνη) */
    try{ var cur=tcan(techStore(tech.value)), v=null;
      if(wiAutoT){ var w=wiSel()[0], k=w?w.kind:lkSel; v=k?wiTech(k):(ln?null:''); } /* nc258 γ3: «Πολλές στη γραμμή» δεν σβήνει τη μέθοδο */
      else if(rigAuto&&lnAutoT&&!rigSel){ v=prof==='boat'&&ln&&lnSq()?autoMap('Καθετή με καλαμαριέρες'):''; } /* nc263: όχι «Καθετή με καλαμαριέρες» για φαγκρί */
      else if(rigAuto&&rigSel){ var r=null; (liveNow()?['V','B']:['B','V']).forEach(function(c){ RIGS[c].forEach(function(x){ if(!r&&x[0]===rigSel) r=x; }); }); v=r?rigTech(r):cur; }
      else if(rigAuto&&liveAuto){ v=prof==='lake'||prof==='spear'?'':autoMap('Ζωντανό δόλωμα',true); }
      if(v===null||v===cur) return; if(!v){ tech.value=''; if(wiNote) wiNote.hidden=true; } else tech.value=techShow(v); /* nc263: οι σημαίες AUTO μένουν (σκάφος → ακτή → σκάφος ξαναβάζει τη μέθοδο) */ try{ syncTech(); }catch(x){} }catch(x){} }
  function gPaint(){ autoNow(); try{
    var l=wiOn?wiSel()[0]:null, bt=String(bait.value||'').trim(), rg=rigSel?(rigList('B').concat(rigList('V')).filter(function(r){ return r[0]===rigSel; })[0]):null;
    rPick.el.hidden=prof==='spear'; rPick.ic.replaceChildren();
    if(l){ var a=wiArt(l); if(a) rPick.ic.append(a); rPick.v.textContent=l.name+(bt&&!tipOn()?' + '+bt:''); } /* a2b: με ζόκα/tenya το δόλωμα φαίνεται στη δική του γραμμή */
    else if(lkSel){ try{ var la2=B.tkArt3d?B.tkArt3d('lure',lkSel,null):''; if(la2) rPick.ic.append(h('span',{class:'wiart',html:la2})); }catch(x){} rPick.v.textContent=kindName(lkSel)+(bt&&!tipOn()?' + '+bt:''); }
    else if(bt){ var bi=baitImg(); if(bi) rPick.ic.append(gImg(bi)); rPick.v.textContent=(rg?(EN?rg[3]:rg[2])+' · ':'')+bt; }
    else { rPick.v.textContent=T('Διάλεξε τεχνητό ή δόλωμα','Pick a lure or bait'); }
    src(rPick,(l||bt||lkSel)?(gUser.pick?T('το διάλεξες','you picked it'):e?'':T('AUTO · όπως το προηγούμενο','AUTO · same as last catch')):'',(l||bt)&&!gUser.pick&&!e?'auto':''); /* επεξεργασία: αποθηκευμένη τιμή, χωρίς ετικέτα */
    if(ln&&ln.s.some(Boolean)){ rPick.el.hidden=prof==='spear'; rPick.ic.replaceChildren(); var f1=ln.s.filter(Boolean)[0], fx=f1&&wiLures.filter(function(y){ return y.id===f1; })[0]; if(fx){ var a0=wiArt(fx); if(a0) rPick.ic.append(a0); }
      rPick.v.textContent=(ln.rig&&lnName(ln.rig)?lnName(ln.rig)+(ln.mod?' •':''):T('Γραμμή ','Line ')+ln.s.filter(Boolean).length)+(ln.st.length?' · ★ '+ln.st.join(', ')+(ln.st.length===1&&ln.s[ln.st[0]-1]?' '+lnName(ln.s[ln.st[0]-1]):''):T(' · ★ δεν ξέρω',' · ★ unknown'))+(ldep!=null?' · '+ldep+' m':'');
      src(rPick,lnTouched||e?T('το διάλεξες','you picked it'):T('AUTO · όπως το προηγούμενο','AUTO · same as last catch'),lnTouched||e?'':'auto'); }
    rTip.el.hidden=!tipOn(); if(tipOn()){ rTip.ic.replaceChildren(); var tbi=bol!=='none'&&bt?baitImg():''; if(tbi) rTip.ic.append(gImg(tbi)); else rTip.ic.append(h('span',{class:'ncgg0',text:'+'}));
      rTip.v.textContent=bol!=='none'&&bt?bt:bol==='none'?T('Χωρίς δόλωμα','No bait'):T('+ Πρόσθεσε δόλωμα · ή «χωρίς»','+ Add bait · or “none”');
      src(rTip,bol||bt?T('το όρισες','you set it'):T('δεν δηλώθηκε · μετρά χωριστά στα στατιστικά','not stated · counted apart in stats'),bol?'':'auto'); }
    var tv=String(tech.value||'').trim(), m=methOf(tv); rMeth.ic.replaceChildren(); if(m&&m[1]) rMeth.ic.append(gImg(m[1]));
    rMeth.v.textContent=tv?((m&&techStore(tv)!==m[6][0]||m&&m[6].length>1)?(EN?m[3]:m[2])+' · '+techLbl(tcan(techStore(tv))):(methOf(tv)?techLbl(tcan(techStore(tv))):techShow(tv))):T('Διάλεξε μέθοδο','Pick a method'); /* nc258: ίδιο όνομα με το φύλλο */ rMeth.v.classList.toggle('ncgph',!tv);
    var need=prof!=='spear'&&!miss.checked&&!!(l||bt||lkSel)&&!tv;
    src(rMeth,need?T('δεν είμαι σίγουρο · διάλεξε','not sure · pick one'):!tv?'':wiAutoT?(methNote?T('AUTO · άλλαξε από το νέο τεχνητό','AUTO · changed by the new lure'):T('AUTO · από το τεχνητό','AUTO · from the lure')):rigAuto?(lnAutoT&&!rigSel?T('AUTO · από τη γραμμή','AUTO · from the jig line'):liveAuto&&!rigSel?T('AUTO · από το ζωντανό δόλωμα','AUTO · from the live bait'):T('AUTO · από την αρματωσιά','AUTO · from the rig')):gUser.meth?T('το διάλεξες','you picked it'):e?'':T('AUTO · όπως το προηγούμενο','AUTO · same as last catch'),need?'amb':(!tv||gUser.meth&&!wiAutoT&&!rigAuto)?'':'auto');
    var U=window.AlkyonUnits, du=U&&U.depthUnit?U.depthUnit():'m', dp=[]; if(dep.value) dp.push(T('Βάθος ','Depth ')+dep.value+' '+du); if(vis.value) dp.push(T('ορατότητα ','visibility ')+vis.value+' m'); if(snk.value&&prof!=='spear') dp.push(T('βαρίδι ','sinker ')+snk.value+' g');
    try{ if(lbf&&lbf.el){ var lz=lbf.el.querySelector('input'); if(lz&&lz.value) dp.push(T('τεχνητό ','lure ')+lz.value+' '+du); } }catch(x){}
    rDet.ic.replaceChildren(h('span',{class:'ncgg0',text:'≡'})); rDet.v.textContent=dp.length?dp.join(' · '):prof==='spear'?T('Βάθος, ορατότητα','Depth, visibility'):T('Βάθος, βαρίδι','Depth, sinker'); rDet.v.classList.toggle('ncgph',!dp.length);
    src(rDet,dep.value&&depAuto?T('AUTO · ','AUTO · ')+(depNote.textContent||'').replace(/^≈\s*/,'').split(';')[0]:dp.length?'':T('Προαιρετικό','Optional'),dep.value&&depAuto?'auto':'');
    var sets=tkSel.map(function(id){ var x=tkItems.filter(function(y){ return y.id===id; })[0]; return x&&(x.type==='set'||x.type==='rod'||x.type==='reel'||(prof==='spear'&&x.type==='gun'))?x:null; }).filter(Boolean); if(sets.some(function(x){ return x.type==='set'; })) sets=sets.filter(function(x){ return x.type==='set'||x.type==='gun'; }); /* nc263: με καλάμι/μηχανή χωρίς σετ δεν λέει «Πετονιά» */ /* nc258: και το όπλο */
    rSet.ic.replaceChildren(prof==='spear'?h('span',{class:'ncgg0 ncrod',html:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 13h15"/><path d="M17 13l5-1"/><path d="M20 10.5l2 1.5-2 1.5"/><path d="M6 13v4h3l1-4"/><path d="M4 11h9"/></svg>'}):h('span',{class:'ncgg0 ncrod',html:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21L19 5"/><path d="M19 5c1.5 0 2.5 1 2.5 2.5V11"/><circle cx="21.5" cy="13" r="1.3"/><circle cx="7.5" cy="16.5" r="2.2"/></svg>'}));
    if(!tkItems.length){ rSet.v.textContent=T('Πρόσθεσε τον εξοπλισμό σου','Add your tackle'); src(rSet,''); }
    else { rSet.v.textContent=sets.length?sets.map(function(x){ var gm=x.type==='gun'?[x.glen?x.glen+' cm':'',x.gk?({band:T('λάστιχο','band'),pneu:T('αεροβόλο','pneumatic'),roller:'roller',pole:T('καμάκι','pole')})[x.gk]||'':''].filter(Boolean).join(' '):''; /* spear-f: μήκος + τύπος όπλου */ return x.name+(gm&&String(x.name).indexOf(String(x.glen||'§'))<0?' · '+gm:''); }).join(', '):prof==='spear'?(tkItems.some(function(x){ return x.type==='gun'||x.type==='set'; })?T('Διάλεξε ψαροντούφεκο','Pick a speargun'):T('Πρόσθεσε ψαροντούφεκο','Add speargun')):(gUser.set?T('Πετονιά · χωρίς καλάμι','Hand line · no rod'):e&&!(e.tk||[]).length?'—':T('Διάλεξε σετ ή «Πετονιά»','Pick a set or “Hand line”')) ; /* nc258: παλιό ψάρι χωρίς εξοπλισμό = «—», όχι «Πετονιά» */ rSet.v.classList.toggle('ncgph',!sets.length&&!gUser.set); /* nc249 · nc257: «Πετονιά» μόνο αν το διάλεξες */ src(rSet,sets.length?(gUser.set?T('το διάλεξες','you picked it'):e?'':T('AUTO · το συνηθισμένο σου','AUTO · your usual')):'',sets.length&&!gUser.set&&!e?'auto':''); }
    var spr=prof==='spear'; rMeth.el.querySelector('.ncgl').textContent=spr?T('Πώς ψάρεψες','How did you fish'):T('Μέθοδος','Method'); rDet.el.querySelector('.ncgl').textContent=spr?T('Βουτιά','Dive'):T('Βάθος, βαρίδι…','Depth & setup'); rSet.el.querySelector('.ncgl').textContent=spr?T('Ψαροντούφεκο','Speargun'):T('Καλάμι & μηχανή','Rod & reel');
  }catch(x){} }
  /* τα κοντρόλ περιμένουν κρυμμένα μέσα στη φόρμα (τα ίδια πεδία, ίδιες τιμές) */
  [wiGrid,tkDet,baitCol,techCol,wiNote,depFld,depNote,lbf?lbf.el:null,visFld,snkFld,tkBox,tkLostBox,tkSug].forEach(function(el){ if(el) gHold.append(el); });
  /* nc250: −/+ στα αριθμητικά πεδία των «Στοιχείων» (ίδια πεδία· γράφεις και με το χέρι) */
  function stepify(inp,st,lbl){ if(!inp||!inp.parentNode||inp.parentNode.classList.contains('ncstw')) return; var w=h('div',{class:'ncstw'}), par=inp.parentNode;
    function go(d){ var v=parseFloat(String(inp.value||'').replace(',','.')); v=isFinite(v)?v:0; v=Math.max(0,Math.round((v+d*st)*10)/10); var mx=parseFloat(inp.max); if(isFinite(mx)) v=Math.min(mx,v); inp.value=v?String(v):''; try{ inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true})); }catch(x){} try{ gPaint(); }catch(x){} }
    if(par.tagName==='LABEL'){ if(!inp.id) inp.id='ncst'+Math.random().toString(36).slice(2,8); par.setAttribute('for',inp.id); } /* nc251: η λέξη του πεδίου εστιάζει στο πεδίο, όχι στο «−» */
    par.insertBefore(w,inp); w.append(h('button',{type:'button',class:'ncstb','aria-label':T('Λιγότερο: ','Less: ')+lbl,text:'−',onclick:function(){ go(-1); }}),inp,h('button',{type:'button',class:'ncstb','aria-label':T('Περισσότερο: ','More: ')+lbl,text:'+',onclick:function(){ go(1); }})); }
  stepify(dep,1,T('βάθος','depth')); stepify(vis,1,T('ορατότητα','visibility')); stepify(snk,10,T('βαρίδι','sinker')); try{ if(lbf) stepify(lbf.el.querySelector('input'),1,T('βάθος τεχνητού','lure depth')); }catch(x){}
  snk.addEventListener('input',function(){ try{ gPaint(); }catch(x){} });
  var gOpen={pick:openPick,meth:openMeth,det:openDet,set:openSet}, hpNow=null;
  tech.addEventListener('input',function(ev){ if(ev&&ev.isTrusted){ rigAuto=false; gUser.meth=true; } }); /* γραμμένη από τον χρήστη: όχι πια αυτόματη */
  tkBox.addEventListener('click',function(){ gUser.set=true; if(hpNow&&gSh) setTimeout(hpNow,40); });
  askLine.onclick=function(){ tabGo('gear'); setTimeout(openMeth,60); };
  var gearP=h('div',{class:'ncpane',data:{p:'gear'},hidden:true},pfRow,h('section',{class:'bfcard bflist ncwhenc'},gfsLine),
    gearIt?h('p',{class:'gearnote',text:T('Εργαλείο: ','Gear: ')+(gearIt.name||'')}):null,
    mineBox,h('section',{class:'bfcard ncgrows'},rPick.el,rTip.el,rMeth.el,rSet.el,rDet.el),gHold); /* gear-order (Dinos 12/12 09:59 + 4 εξωτερικοί): συχνά → σταθερά → προαιρετικά */ try{ mineDraw(); }catch(x){}
  /* newcatch-a (Dinos 11:17–11:19, mockup v23 «Λοιπά»): 3 πλακίδια · «Ώρες που τσιμπούσαν» πάντα (και για ένα ψάρι) · Σημειώσεις · Ιδιωτικό. Ίδια στοιχεία/δεδομένα με πριν. */
  function dtile(cls,ic,tx,fn){ return h('button',{type:'button',class:'ncdt '+cls,onclick:fn},h('span',{class:'ncdi','aria-hidden':'true',html:ic}),h('span',{text:tx})); }
  var dTiles=h('div',{class:'ncdts'},
    dtile('ncdtph','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',T('Φωτογραφία','Add photo'),function(){ camB.click(); }),
    dtile('ac','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 15L15 3l6 6L9 21z"/><path d="M7 11l2 2M10 8l2 2M13 5l2 2"/></svg>',T('Μέτρηση από φωτογραφία','Measure from photo'),function(){ measGo(); }),
    dtile('ac','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/></svg>',T('Αναγνώριση είδους','Identify species'),function(){ if(aiBox&&aiBox.run) aiBox.run(); else { var l=aiSlot.querySelector('button'); if(l) l.click(); } }));
  winBox.open=true; winBox.classList.add('ncbite');
  more.replaceChildren(h('summary',{text:T('Λοιπά','Details')}),dTiles,h('div',{class:'ncphs'},phBox,file,camTop),aiSlot,winBox,field(T('Σημειώσεις','Notes'),notes),h('label',{class:'tg ncpriv'},priv,h('span',{text:T('Ιδιωτικό: δεν το βλέπουν οι φίλοι','Private: hide from friends')})),measBtn2,tripSel);
  notes.placeholder=T('Ό,τι άλλο θες να θυμάσαι…','Anything else to remember…');
  more.open=true; lenFld.appendChild(measBtn); measBtn.setAttribute('aria-label',measBtn.textContent); measBtn.title=measBtn.textContent; /* 📏 μέσα στην κάρτα του μήκους */
  var moreP=h('div',{class:'ncpane',data:{p:'more'},hidden:true},h('section',{class:'bfcard bfmorec'},more),
    e?h('button',{class:'btn full del',type:'button',text:T('Διαγραφή ψαριού','Delete catch'),onclick:function(){ B.ask(T('Να διαγραφεί αυτό το ψάρι;','Delete this catch?'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(!y) return;
      delNow(); }); }}):null);
  function delNow(){ B.biteDel(e,function(m){ var D=fishDel(e,{retry:delNow}), x; if(!D.ok) return; S.phKeys(e).forEach(function(k){ S.Photos.del(k).catch(function(){}); }); recount(e.trip); sh.close(); x=fishTxt(D.info); flToast(m,x); }); }
  panes={catch:catchP,gear:gearP,more:moreP}; Object.keys(panes).forEach(function(k){ var pid='ncp'+k+Math.random().toString(36).slice(2,7); panes[k].id=pid; panes[k].setAttribute('role','tabpanel'); tabBtns[k].setAttribute('aria-controls',pid); });
  var form=h('form',{class:'bform bf2 bf3',novalidate:true},
    datalist('bfBait',uniq(all.map(function(b){ return b.bait; }).concat(commonBaits(famOf(prof))))),techList(prof,uniq(all.map(function(b){ return b.tech; }))),
    tabsEl,catchP,gearP,moreP,h('div',{class:'ncwwp'},wwBox),
    err,padBox,h('div',{class:'bfsavebar'},save,nextB,askLine)); /* σειρά DOM: πρώτο το «Αποθήκευση & κλείσιμο» (όπως πριν το μόνο κουμπί)· η θέση στην οθόνη από CSS order */
  /* forms-kb 1.14.248 (Dinos 11/12 21:09 «ναι»): αναζήτηση είδους σε όλη την οθόνη. Όταν πατάς στο είδος (ή γράφεις), κρύβονται καρτέλες,
     άλλα πεδία και κουμπιά αποθήκευσης· μένουν το πεδίο (με ←), οι προτάσεις σε όλο το πλάτος και τα πρόσφατα. Διαλέγεις → πίσω στη φόρμα. Ίδια δεδομένα. */
  var srB=h('button',{type:'button',class:'iconbtn ncsrb','aria-label':T('Πίσω στη φόρμα','Back to the form'),html:B.iconSvg?B.iconSvg('back'):'‹',onmousedown:function(ev){ ev.preventDefault(); },onclick:function(){ srch(false); try{ sp.blur(); }catch(x){} }});
  var srHint=h('p',{class:'ncsrh',text:T('Γράψε 2 γράμματα ή διάλεξε από τα πρόσφατα.','Type 2 letters or pick a recent one.')});
  try{ var spw=hero.querySelector('.spwrap'); spw.insertBefore(srB,sp); spw.append(srHint); }catch(x){}
  function srch(on){ if(!form||form.classList.contains('ncsrch')===!!on) return; if(on){ try{ padClose(); }catch(x){} try{ tabGo('catch'); }catch(x){} }
    form.classList.toggle('ncsrch',!!on); try{ var bdy=form.closest('.sheet>.body'); if(bdy&&on) bdy.scrollTop=0; }catch(x){} if(on){ try{ showSug(); }catch(x){} }
    if(!on){ spSug.hidden=true; try{ tilesSet(true); heroPaint(); }catch(x){} } else { tiles.hidden=false; } }
    /* (αξιολόγηση) όχι στο pointerdown: η διάταξη αλλάζει μόνο αφού το πάτημα έχει φτάσει στο πεδίο, ώστε να μη «πέσει» σε άλλο κουμπί */
  var srT=null, spTap=0; ['pointerdown','touchstart','keydown'].forEach(function(t){ sp.addEventListener(t,function(){ spTap=Date.now(); },{passive:true}); }); /* nc251: όχι αναζήτηση όταν η εστίαση μπαίνει μόνη της (υπολογιστής) */
  sp.addEventListener('focus',function(){ clearTimeout(srT); srT=setTimeout(function(){ if(document.activeElement===sp&&Date.now()-spTap<1500) srch(true); },250); });
  /* χωρίς είσοδο σε αναζήτηση όταν απλώς γράφεις χωρίς πάτημα (υπολογιστής με αυτόματη εστίαση): εκεί δεν υπάρχει πληκτρολόγιο που κρύβει */
  form.addEventListener('focusin',function(ev){ if(!hero.contains(ev.target)&&!tiles.contains(ev.target)) srch(false); });
  sp.addEventListener('keydown',function(ev){ if(!form.classList.contains('ncsrch')) return; if(ev.key==='Enter'){ ev.preventDefault(); srch(false); try{ sp.blur(); }catch(x){} } if(ev.key==='Escape'){ ev.stopPropagation(); srch(false); } });
  sp.addEventListener('blur',function(){ setTimeout(function(){ if(document.activeElement!==sp&&!(document.activeElement&&hero.contains(document.activeElement))) srch(false); },220); });
  spSug.addEventListener('click',function(){ setTimeout(function(){ srch(false); try{ sp.blur(); }catch(x){} },0); });
  tiles.addEventListener('click',function(){ setTimeout(function(){ srch(false); },0); });
  /* εξωτερικός έλεγχος: ίδια υποδιαστολή παντού (το πεδίο number δείχνει «0.4», η μπάρα «0,4»). Μόνο η εμφάνιση· η τιμή μένει ίδια. */
  try{ if(String(B.num?B.num(1.5,1):'').indexOf(',')>=0){ var VD=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value'); form.classList.add('ncdec');
    [kg,len].forEach(function(i){ var dv=h('span',{class:'ncdv','aria-hidden':'true'}), up=function(){ dv.textContent=String(VD.get.call(i)||'').replace('.',','); };
      i.parentNode.insertBefore(dv,i.nextSibling); Object.defineProperty(i,'value',{configurable:true,get:function(){ return VD.get.call(i); },set:function(v){ VD.set.call(i,v); up(); }}); i.addEventListener('input',up); up(); }); } }catch(x){}
  kg.setAttribute('aria-label',T('Βάρος (kg)','Weight (kg)')); len.setAttribute('aria-label',T('Μήκος (cm)','Length (cm)')); /* το κουμπάκι μεγέθους μέσα στο label δεν μπαίνει στο όνομα του πεδίου */
  form.addEventListener('click',function(ev){ if(pad&&ev.target.isConnected&&!ev.target.closest('.ncpad')&&!ev.target.closest('.ncwl')) padClose(); }); /* isConnected: τα πλήκτρα ξαναφτιάχνονται στο «Επόμενο: μήκος»· το πάτημα δεν κλείνει το πληκτρολόγιο */
  pfSel.addEventListener('change',function(){ setTimeout(ncPaint,0); });
  form.addEventListener('submit',function(ev){ ev.preventDefault(); submit(); });
  setTimeout(function(){ applyProf(false); },0); miss.addEventListener('change',function(){ setTimeout(cephSync,0); }); /* forms-1202 */
  function recount(sid){ S.recountTrip(sid); }   /* m-log-short: ένας κανόνας (store.js) */
  function num(i){ return i.value===''?null:+i.value; }
  var rec=null, sure=false;
  /* catch-baro3: ερώτηση πριν την αποθήκευση όταν η θέση μοιάζει λάθος (null = όλα καλά) */
  var dupDone=false; function hvM(a,b,c,d){ var R=6371000,r=Math.PI/180,x=Math.sin((c-a)*r/2),y=Math.sin((d-b)*r/2),q=x*x+Math.cos(a*r)*Math.cos(c*r)*y*y; return 2*R*Math.asin(Math.sqrt(q)); }
  function dupOf(name,lat,lon,dt,techV){ try{ if(num(len)!=null) return null; if(notes.value.trim()||(priv.checked&&!(privAuto&&!privTouched))||photos.length||tkLost.length||szManual||wA.value||wB.value) return null; /* nc260: ό,τι άλλο έγραψες δεν χάνεται στο «+1» */ /* μετρημένο ψάρι = ξεχωριστό (CI weight-sure) */ var k=window.spKey?window.spKey(name):name, t0=new Date(dt).getTime(), mine=tkSel.slice().sort().join(','), bv=String(bait.value||'').trim(), stv=stGet();
    return st().bites().filter(function(b){ if(b.deleted||b.miss||b.len) return false; var kb2=window.spKey?window.spKey(b.species||''):b.species; if(kb2!==k) return false; var tb=new Date(b.date+'T'+(b.time||'00:00')).getTime(); if(!(Math.abs(tb-t0)<=2*60000)) return false;
      if(typeof lat==='number'&&typeof b.lat==='number'&&hvM(lat,lon,b.lat,b.lon)>150) return false; if((b.tk||[]).slice().sort().join(',')!==mine) return false; if(String(b.tech||'')!==String(techV||'')) return false; if(String(b.bait||'')!==bv) return false;
      var lk=function(L){ return L&&L.s?JSON.stringify([L.s,(L.st||[]).slice().sort()]):''; }; if(lk(b.line)!==lk(ln&&ln.s.some(Boolean)?ln:null)) return false; /* nc252: ίδια γραμμή και ίδια ★ */
      if(!!b.rel!==(stv==='rel')) return false; return true; }).sort(function(a,b){ return (b._u||0)-(a._u||0); })[0]||null; }catch(x){ return null; } }
  function addTo(pv){ var o=Object.assign({},pv), n=cntGet(), k1=num(kg); o.cnt=(+pv.cnt||1)+n; if(k1!=null&&k1>0) o.kg=Math.round(((+pv.kg||0)+k1)*100)/100; delete o.kgEst; if(!st().save('bites',o,{retry:function(){ addTo(pv); }})) return; /* m-store-guard */ saved=true; try{ ls.set('alkyon-nc-back',0); }catch(x){} if(!nextMode) ls.set(DRAFT,null);
    B.toast(T('Έγινε '+o.cnt+' ψάρια στο ίδιο ('+(o.time||'')+').','Now '+o.cnt+' fish in that catch ('+(o.time||'')+').'),0); B.emit('store','alkyon-bites'); try{ recount(o.trip); }catch(x){} if(B.cloud&&B.cloud.session()) B.cloud.sync(false);
    if(nextMode) resetNext(); else sh.close(); }
  function lakeLa(n){ if(prof!=='lake') return ''; n=String(n||'').trim().toLowerCase(); return {'πέρκα':'Perca fluviatilis','perch':'Perca fluviatilis','λούτσος':'Esox lucius','τούρνα':'Esox lucius','pike':'Esox lucius'}[n]||''; } /* nc260: στη λίμνη τα ψάρια του γλυκού νερού */
  var gpsWait=false, noPosU=false; /* nc263: «Να μη γραφτεί θέση» πατημένο από σένα */
  function sureQ(lat,lon,w,isMiss,e){ try{
    if(lat==null||lon==null){ if((w==='none'&&noPosU)||(e&&e.lat==null)) return null; return {pos:1,q:T('Το ψάρι δεν έχει θέση. Χωρίς θέση δεν μπαίνει στον χάρτη ούτε στα στατιστικά συνθηκών (πίεση, άνεμος, νερό). Να αποθηκευτεί έτσι;','This catch has no position. Without one it is not on the map or in the condition stats (pressure, wind, water). Save it like this?')}; }
    if(e&&e.lat===lat&&e.lon===lon) return null;
    var mine=S.raw('bites').filter(function(b){ return !b.deleted&&typeof b.lat==='number'&&typeof b.lon==='number'&&(!e||b.id!==e.id); });
    var near=function(a,o){ return mine.some(function(b){ return Math.abs(b.lat-a)<0.6&&Math.abs(b.lon-o)<0.6; }); };
    if(mine.length>=3&&!near(lat,lon)){ var alt=[[lat,-lon],[-lat,lon],[-lat,-lon]].filter(function(x){ return near(x[0],x[1]); })[0];
      if(alt) return {q:T('Η θέση ','The position ')+lat.toFixed(4)+', '+lon.toFixed(4)+T(' είναι πολύ μακριά από τα ψάρια σου. Μήπως λείπει ή περισσεύει ένα «−» (π.χ. ',' is very far from your catches. Is a “−” missing or extra (e.g. ')+alt[0].toFixed(4)+', '+alt[1].toFixed(4)+T(');',')?')}; }
    if(prof==='lake') return null; /* nc260: λίμνη = στη στεριά */
    if(w==='gps') return null;   /* από το GPS εκείνη τη στιγμή: δεν ρωτάμε για στεριά */
    var X=window.AlkyonExposure, ML=window.AlkyonMedLand, land=function(a,o){ var r=-1; try{ if(X&&X.isLand) r=X.isLand(a,o); }catch(x){} if(r!==0&&r!==1){ try{ r=ML&&ML.isLand?ML.isLand(a,o):-1; }catch(x){ r=-1; } } return r; };
    if(land(lat,lon)!==1) return null; var R=0.015, dirs=[[R,0],[-R,0],[0,R/Math.cos(lat*Math.PI/180)],[0,-R/Math.cos(lat*Math.PI/180)],[R*0.7,R*0.7],[-R*0.7,R*0.7],[R*0.7,-R*0.7],[-R*0.7,-R*0.7]];
    if(dirs.every(function(d){ return land(lat+d[0],lon+d[1])===1; })) return {q:T('Η θέση είναι στη στεριά, πάνω από 1,5 km από τη θάλασσα. Σίγουρα σωστή;','The position is on land, more than 1.5 km from the sea. Are you sure it is right?')};
    return null; }catch(x){ return null; } }
  /* weight-sure 1.14.195 (Κ1.7): «Σίγουρα;» για βάρος/μήκος πολύ πάνω από το συνηθισμένο του είδους ή βάρος που δεν ταιριάζει με το μήκος (ποτέ μπλοκάρισμα) */
  function sizeQ(name,k,c,auto,e){ try{ if(miss.checked||!B.sizeOdd||(!(k>0)&&!(c>0))) return null;
    if(e&&e.kg===k&&e.len===c) return null;   /* παλιό ψάρι, ίδιες τιμές: δεν ξαναρωτάμε */
    var kb=(window.SPKB||[]).filter(function(x){ return x.n.toLowerCase()===name.toLowerCase()||(x.en||'').toLowerCase()===name.toLowerCase(); })[0];
    var la=kb?kb.l:(pickLa||latinOf(name)||(e&&e.latin)||''); if(!la) return null;
    var n=many.checked?Math.max(1,Math.floor(+cnt.value)||1):1, per=k>0?k/n:null, o=B.sizeOdd(la,auto?null:per,c); if(!o) return null;
    var f=function(v){ return B.num(v,v>=10?0:v>=1?1:2).replace(/([.,]\d*?)0+$/,'$1').replace(/[.,]$/,''); };
    if(o.kg) return {q:f(per)+T(' kg για «',' kg for “')+name+T('» είναι πολύ πάνω από το συνηθισμένο (έως ~','” is far above the usual (up to ~')+f(o.max.kg)+T(' kg). Σίγουρα σωστό;',' kg). Are you sure it is right?')};
    if(o.cm) return {q:f(c)+T(' εκ. για «',' cm for “')+name+T('» είναι πολύ πάνω από το συνηθισμένο (έως ~','” is far above the usual (up to ~')+f(o.max.cm)+T(' εκ.). Σίγουρα σωστό;',' cm). Are you sure it is right?')};
    return {q:f(per)+T(' kg δεν ταιριάζει με ',' kg does not match ')+f(c)+T(' εκ. για «',' cm for “')+name+T('» (συνήθως ~','” (usually ~')+f(o.est>=0.1&&o.est<10?Math.round(o.est*10)/10:o.est)+T(' kg). Σίγουρα σωστό;',' kg). Are you sure it is right?')};
  }catch(x){ return null; } }
  var submitT=0;
  function submit(inner){ /* nc260: οι επιβεβαιώσεις μένουν μέσα στην ίδια αποθήκευση (πριν: ατελείωτες ερωτήσεις) */
    if(!inner){ if(saving||save.disabled||(Date.now()-(submitT||0)<700&&!err.textContent)) return; /* μετά από μήνυμα λάθους ξαναπατιέται αμέσως */ submitT=Date.now(); sure=false; dupDone=false; gpsWait=false; } /* nc262: διπλό πάτημα = μία αποθήκευση/μία ερώτηση */
    if(e&&e.id&&B.tzh&&B.tzh.carry) e=B.tzh.carry(e,S.get('bites',e.id)); /* m-tz-repair */
    if(!e){ try{ autoSp(); if(ln&&!lnTouched&&!lnSq()){ ln=null; ldep=null; light=''; reel=''; lnAuto=false; } }catch(x){} } /* nc260: και στη φωνή· γραμμή/φως/μηχανάκι προηγούμενου μόνο για καλαμάρια */
    err.textContent='';
    var name=sp.value.trim(); if(!name&&!miss.checked){ err.textContent=T('Γράψε το είδος.','Enter the species.'); try{ tabGo('catch'); }catch(x){} sp.focus(); return; } /* nc262: πάει στην καρτέλα Ψάρι */
    if(many.checked&&!(Math.floor(+cnt.value)>=2)){ err.textContent=T('Γράψε πόσα ψάρια (2 ή περισσότερα).','Enter how many fish (2 or more).'); cnt.focus(); return; }
    [wA,wB].forEach(function(x){ try{ x.dispatchEvent(new Event('blur')); }catch(e3){} }); try{ winSync(); }catch(e3){} /* 24ωρο: «1730» → «17:30» πριν διαβαστεί η ώρα (nc263: αλλιώς έμενε η παλιά ώρα) */
    var dt=when.value||nowLocal(), date=dt.slice(0,10), time=dt.slice(11,16);
    /* 27/11/2026: όπως οι άλλες φόρμες, ψάρι με ώρα στο μέλλον δεν αποθηκεύεται (π.χ. λάθος μήνας στο ημερολόγιο του κινητού) */
    if(PT&&!e&&!pM){ err.textContent=T('Διάλεξε περίπου τι ώρα το έπιασες, ή «Δεν θυμάμαι».','Pick roughly what time you caught it, or “I don’t remember”.'); try{ tabGo('catch'); }catch(x){} return; }
    if(pM==='none') time='';   /* m-past-fish: κενή ώρα, όχι 12:00 */
    var dtMs=pM==='none'?NaN:PT&&!e?PF1.toMs(dt,PF1.tz(PT)):new Date(dt).getTime(); if(!isNaN(dtMs)&&dtMs>Date.now()+60000){ err.textContent=T('Η ώρα είναι στο μέλλον.','The time is in the future.'); try{ when.focus(); }catch(x){} return; }
    var lat=null, lon=null, place='', w=where.value;
    if(w==='gps'&&!pos&&!gpsWait&&!e){ gpsWait=true; save.disabled=true; save.classList.add('busy'); locP.then(function(){ save.disabled=false; save.classList.remove('busy'); if(document.body.contains(form)){ submit(true); return; } sure=true; dupDone=true; submit(true); if(!saved&&!saving&&!save.disabled){ try{ var dd=draftNow(); if(hasDraft(dd)) ls.set(DRAFT,dd); }catch(x){} } }); return; } /* κλειστή φόρμα: χωρίς ερωτήσεις· αν δεν αποθηκευτεί, μένει πρόχειρο */ /* nc263: πρώτα η θέση του GPS, μετά η αποθήκευση */
    if(w==='gps'&&pos){ lat=pos.lat; lon=pos.lon; var ns=nearSpot(lat,lon); if(ns){ lat=ns.lat; lon=ns.lon; place=ns.name||''; } }
    else if(w==='at'&&opt&&opt.at){ lat=+opt.at.lat.toFixed(5); lon=+opt.at.lon.toFixed(5); var ns2=opt.from?null:nearSpot(lat,lon); if(ns2){ lat=ns2.lat; lon=ns2.lon; place=ns2.name||''; } } /* sect-a: το σημείο της γραμμής μένει όπως είναι */
    else if(w==='keep'&&e){ lat=e.lat; lon=e.lon; place=e.place||''; }
    else if(w==='coord'){ var cg=cbx&&cbx.get(); if(!cg){ err.textContent=T('Οι συντεταγμένες δεν διαβάζονται. Π.χ. 34.7433 και 32.3602, ή N 34°44.6′.','The coordinates cannot be read. E.g. 34.7433 and 32.3602, or N 34°44.6′.'); return; } lat=+cg.lat.toFixed(5); lon=+cg.lon.toFixed(5); var ns3=nearSpot(lat,lon); if(ns3&&false){ place=ns3.name||''; } }
    else if(w.slice(0,2)==='s:'){ var spt=S.get('spots',w.slice(2)); if(spt){ lat=spt.lat; lon=spt.lon; place=spt.name||''; } }
    var kb=(window.SPKB||[]).filter(function(k){ return k.n.toLowerCase()===name.toLowerCase()||(k.en||'').toLowerCase()===name.toLowerCase(); })[0];
    var techV=techStore(tech.value); if(e&&e.tech&&techV&&tcan(e.tech)===tcan(techV)) techV=e.tech; /* nc262: παλιά τιμή («… από στεριά») μένει όπως ήταν αν δεν άλλαξε η τεχνική */ rememberTech(techV);
    /* nc263: το blur των ωρών έγινε νωρίτερα (πριν διαβαστεί η ώρα) */
    if((wA.value&&!wB.value)||(!wA.value&&wB.value)){ wErr.textContent=T('Βάλε και τις δύο ώρες (από και έως), ή καμία.','Enter both times (from and to), or neither.'); winBox.open=true; err.textContent=wErr.textContent; return; }
    if(wA.value&&wB.value&&wA.value===wB.value){ wErr.textContent=T('Οι δύο ώρες είναι ίδιες.','The two times are the same.'); winBox.open=true; err.textContent=wErr.textContent; return; }
    wErr.textContent='';
    /* catch-baro3 (Dinos 6/12 12:45, 4): μετά τους άλλους ελέγχους της φόρμας· θέση στη στεριά / λάθος πρόσημο / χωρίς θέση → «Σίγουρα;» (όχι μπλοκάρισμα· το «μέλλον» μπλοκάρεται ήδη πιο πάνω) */
    if(!sure){ var sq=sureQ(lat,lon,w,miss.checked,e), zq=sizeQ(name,num(kg),num(len),kgAuto,e); if(zq) sq=sq?{q:sq.q+'\n\n'+zq.q}:zq; if(sq){ B.ask(sq.q,[T('Ναι, αποθήκευση','Yes, save'),T('Διόρθωση','Fix it')],false,true).then(function(y){ if(y){ sure=true; submit(true); } else if(sq.pos){ try{ tabGo('catch'); wwOpen(true); }catch(x){} } }); return; } } /* nc263: όχι «Χωρίς θέση;» μετά το «Να μη γραφτεί θέση»· «Διόρθωση» ανοίγει το «Πότε & πού» */
    /* nc251 (Dinos 12/12): ίδιο είδος, ίδιος εξοπλισμός, ίδιο σημείο μέσα σε 2′ → «+1 στο προηγούμενο;» (ένα ψάρι με πλήθος αντί για δύο εγγραφές). Δεν μπλοκάρει ποτέ. */
    if(!e&&!dupDone&&!miss.checked&&pM!=='none'){ var pv=dupOf(name,lat,lon,dt,techV); if(pv){ B.ask(T('Ίδιο με πριν από λίγο ('+(pv.time||'')+'). Να γίνει +'+cntGet()+' στο προηγούμενο;','Same as a moment ago ('+(pv.time||'')+'). Add +'+cntGet()+' to that catch?'),[T('+'+cntGet()+' στο προηγούμενο','+'+cntGet()+' to previous'),T('Νέα ψαριά','New catch')],false,true).then(function(y){ if(y) addTo(pv); else { dupDone=true; submit(true); } }); return; } }
    var keepT=e&&e.date===date&&e.time===time&&e.tz!=null, sameSp=e&&e.species===name&&e.latin&&!pickLa; rec=Object.assign({},e||{},{date:date,time:time,tz:-new Date().getTimezoneOffset(),tzn:B.tzh?B.tzh.zone().tzn:'',species:name,latin:sameSp?e.latin:(kb&&!lakeLa(name)?kb.l:(pickLa||lakeLa(name)||latinOf(name)||(e&&e.latin)||'')),bait:bait.value.trim(),tech:techV,
      depth:(e&&dep0!==null&&dep.value===dep0)?(e.depth!=null?e.depth:null):(window.AlkyonUnits&&AlkyonUnits.depthIn?AlkyonUnits.depthIn(num(dep)):num(dep)), /* nc262: βάθος που δεν άγγιξες μένει ακριβώς όπως ήταν */kg:num(kg),len:num(len),notes:notes.value.trim(),place:place,lat:lat,lon:lon,src:e?(e.src||'app'):'v4'}); if(kgAuto&&rec.kg!=null) rec.kgEst=true; else delete rec.kgEst; if(keepT){ rec.tz=e.tz; rec.tzn=e.tzn||''; } else { try{ var tzo=-new Date((date||'')+'T'+(time||'12:00')).getTimezoneOffset(); if(isFinite(tzo)) rec.tz=tzo; }catch(x){} } /* nc261: ζώνη ώρας της μέρας του ψαριού (θερινή/χειμερινή) */ if(rec.kg!=null&&!(rec.kg>0)) rec.kg=null; if(rec.len!=null&&!(rec.len>0)) rec.len=null; if(rec.kg==null) delete rec.kgEst; /* nc261: βάρος/μήκος 0 ή αρνητικό = κενό */ /* nc260: επεξεργασία χωρίς αλλαγή ώρας → ίδια ζώνη ώρας */
    /* 1.13.8: βαρόμετρο κινητού τη στιγμή του ψαριού (μόνο στις εφαρμογές, αν υπάρχει μέτρηση < 20′) */
    try{ if(B.baro&&B.baro.ok()&&!(e&&e.pb)){ var pbm=new Date(date+'T'+(time||'12:00')).getTime(), pbv=B.baro.forCatch(pbm); if(pbv) rec.pb=pbv; } }catch(x){}
    if(many.checked) rec.cnt=Math.floor(+cnt.value); else delete rec.cnt;
    if(cephKind()&&szV&&!miss.checked&&!(e&&!e.sz&&!szManual&&String(e.len==null?'':e.len)===String(num(len)==null?'':num(len))&&String(e.kg==null?'':e.kg)===String(num(kg)==null?'':num(kg)))) rec.sz=szV; else if(!(e&&e.sz&&!miss.checked&&cephKind()&&!(szManual&&!szV))) delete rec.sz; /* nc262: στην επεξεργασία δεν μπαίνει μέγεθος μόνο του αν δεν άλλαξε μήκος/βάρος */
    /* newcatch-a2b: νέα προαιρετικά πεδία, μόνο όταν τα άγγιξες (αλλιώς μένουν όπως ήταν στο ψάρι) */
    if(bTouch||rigSel!==((e&&e.rig)||'')||rec.bait!==String((e&&e.bait)||'').trim()){ var hasB=!!rec.bait, bp=bParse(rec.bait); if(rigSel&&(hasB||rigSel==='tenya'||bol==='none')&&!(bState==='live'&&!rigList('V').some(function(r){ return r[0]===rigSel; }))) rec.rig=rigSel; else delete rec.rig; /* nc263: ζωντανό δόλωμα δεν αποθηκεύει αρματωσιά δολώματος που δεν φαίνεται στο «Ζωντανό» */ /* nc260: tenya / ζόκα χωρίς δόλωμα κρατούν την αρματωσιά */
      if(hasB&&bp.f) rec.bf=bp.f; else delete rec.bf; if(hasB&&bp.s) rec.bst=bp.s; else delete rec.bst;
      if(hasB&&bSrc&&bSrc.ids&&bSrc.ids.length&&bp.base===srcName()){ rec.bsrc='trip'; rec.bids=bSrc.ids.slice(0,50); } else { delete rec.bsrc; delete rec.bids; } }
    if(tipOn()&&(bol==='none'||(bol==='set'&&rec.bait))) rec.bol=bol; else delete rec.bol;
    if(lkSel&&!(wiOn&&wiSel().length)) rec.lk=lkSel; else delete rec.lk;
    rec.prof=PFN[prof]?prof:'boat'; if(rec.prof==='lake'&&wk==='river'){ if(!AKWhere.isFlow(rec.water)){ rec.water='river'; rec.env='fresh'; rec.ctxSource='user'; } } else if(AKWhere.isFlow(rec.water)){ delete rec.water; delete rec.env; if(rec.ctxSource==='user') delete rec.ctxSource; } /* m-fishctx-catch: Ποτάμι */ /* forms-1202: ο τρόπος ψαρέματος μένει πάνω στο ψάρι (πριν: μόνο η γρήγορη καταγραφή) */
    if(!e&&opt&&opt.from&&w==='at'){ rec.from={lat:+(+opt.from.lat).toFixed(5),lon:+(+opt.from.lon).toFixed(5)}; if(opt.dist>0) rec.dist=Math.round(opt.dist); } /* sect-a: θέση του ψαρά χωριστά (μόνο στα δικά σου δεδομένα· όχι σε φίλους/κοινότητα) */
    if(depAuto&&dep.value&&rec.depth!=null){ rec.depthSrc=depSrc==='sounder'||depSrc==='mine'?depSrc:'chart'; if(depSrc&&depSrc!=='chart'&&depSrc!=='sounder'&&depSrc!=='mine') rec.depthBy=depSrc; } else if(!depAuto&&dep.value&&e&&dep0!==null&&dep.value!==dep0){ delete rec.depthSrc; delete rec.depthBy; } /* m-fc-fix3 E2 */
    if(rec.prof!=='boat'&&rec.depthSrc==='chart'){ delete rec.depthSrc; } /* forms-1202: μέγεθος κεφαλόποδου s/m/l */
    if(PT&&!e){ rec.tz=PF1.tz(PT); if(rec.tz!==-new Date(date+'T12:00').getTimezoneOffset()) rec.tzn=PT.tzn||''; }
    if(pM==='h'||pM==='none') rec.tq=pM; else delete rec.tq; if(rec.posq==='trip'&&w!=='keep') delete rec.posq; if(!e&&PT&&pAp&&w==='at'&&lat!=null) rec.posq='trip';
    var vv=num(vis); if(prof==='spear'&&vv!=null&&vv>0){ rec.vis=vv; if(!(e&&e.vis===vv&&e.visEst)){ var ve=B.clarityEst&&lat!=null&&time?B.clarityEst(lat,lon,date,time):null; if(ve) rec.visEst=ve; else delete rec.visEst; } } else { delete rec.vis; delete rec.visEst; }
    var sk=num(snk); if(prof!=='spear'&&sk>0) rec.snk=sk; else delete rec.snk; /* nc250 */
    if(miss.checked){ rec.miss=true; if(!e) rec.src='miss'; } else delete rec.miss;
    /* m-fishctx-data (§18Β 8): ψάρι από εργαλείο (διαδρομή opt.gear) → πάντα gt, ΜΙΑ τιμή tech (Δίχτυ / Παραγάδι / Κλουβί, ίδια σε όλες τις γλώσσες), χωρίς εξοπλισμό καλαμιού (πιο κάτω) */
    if(!e&&!(opt&&opt.gear)&&!howSel&&hauls.length&&hauls[0].recent&&!miss.checked){ var hr=howEff(); if(hr) howSel=hr.id; } /* m-trip-gear */
    var hg=(!e&&!(opt&&opt.gear)&&howSel&&howSel!=='rod'&&!miss.checked)?howEff():null; /* m-fishctx-catch γ: η ριξιά που διάλεξες στο «Πώς» */
    if(hg){ rec.gear=hg.id; rec.gearName=hg.name||''; rec.gt=hg.type; rec.tech={ll:'Παραγάδι',net:'Δίχτυ',trap:'Κλουβί'}[hg.type]||rec.tech||''; rec.how=hg.type; rec.ctxSource='user'; }
    /* m-fishctx-catch2: ό,τι διάλεξες στο «Πού ψάρεψες;» γράφεται όλο μαζί· χωρίς επιλογή, σε έξοδο, ό,τι έφερε η έξοδος. Χαμένο ψάρι: χωρίς εργαλείο, όπως πριν */
    if(!(opt&&opt.gear)){ try{ var cu=ctxU||(sfT?fsCur():null); if(cu&&AKWhere.profOf(cu)===rec.prof){ if(miss.checked&&AKWhere.gear(cu.h)) cu=Object.assign({},cu,{h:'rod',g:''}); var kv={}; fsBoats().forEach(function(v){ kv[v.id]=v.kind; }); if(sfT&&sfT.vesselSnap&&!kv[sfT.vesselSnap.id]) kv[sfT.vesselSnap.id]=sfT.vesselSnap.kind;
      ctxW=true; var nm=AKWhere.norm(cu,fsEnv(),ctxU?'user':'trip'); AKWhere.apply(rec,nm.d,{kinds:kv,src:nm.src}); if(e&&rec.gear&&B.gearStrip) B.gearStrip(rec); if(e&&!e.gear&&rec.gear&&!privTouched) priv.checked=true; } }catch(x){} }
    if(!e&&opt&&opt.gear){ rec.gear=opt.gear.id; rec.gearName=opt.gear.name||''; if(opt.gear.type) rec.gt=opt.gear.type; if(!rec.tech) rec.tech={ll:'Παραγάδι',net:'Δίχτυ',trap:'Κλουβί'}[opt.gear.type]||''; } /* nc262: ίδια τιμή σε όλες τις γλώσσες· φαίνεται «Longline/Net/Pot» στα αγγλικά */
    if(!e&&B.troll) B.troll.adjust(rec); /* 1.6.0: συρτή: θέση του δολώματος πίσω από τη βάρκα, ταχύτητα, τεχνητά */
    var ex={}, allT={}; tkItems.forEach(function(x){ ex[x.id]=1; }); st().raw('tackle').forEach(function(x){ if(!x.deleted) allT[x.id]=1; }); var keepOther=(e&&e.tk||[]).filter(function(id){ return !ex[id]&&(!allT[id]||(e.prof||'boat')===prof); }); /* nc262: εξοπλισμός που δεν φαίνεται εδώ (π.χ. φίλτρο λίμνης) δεν χάνεται στην επεξεργασία */ /* nc251: κρατά μόνο ό,τι δεν υπάρχει πια στον εξοπλισμό (σβησμένο)· όχι καλάμι/τεχνητό από άλλο ψάρεμα */
    var tk=keepOther.concat(tkSel.filter(function(id){ return ex[id]; })); if(ln&&ln.s.some(Boolean)){ var wl={}; wiLures.forEach(function(y){ wl[y.id]=1; }); var tb=tk.filter(function(id){ return !wl[id]; }); tk=tb.concat(lnLures().filter(function(id){ return tb.indexOf(id)<0; })); } /* nc261: η καλαμαριέρα με ★ δεν χάνεται στην επεξεργασία */ /* nc252: γραμμή → στο tk μόνο η καλαμαριέρα με ένα ★ */ if(e&&e.tk&&e.tk.length){ var eo=e.tk; tk=tk.map(function(id,i){ return [id,eo.indexOf(id)<0?1e3+i:eo.indexOf(id)]; }).sort(function(a,b){ return a[1]-b[1]; }).map(function(x){ return x[0]; }); } /* nc263: ίδια σειρά με πριν στην επεξεργασία */
    var tkSame=!!(e&&(e.tk||[]).length===tk.length&&tk.every(function(id){ return (e.tk||[]).indexOf(id)>=0; })); /* nc263: χωρίς αλλαγή εξοπλισμού δεν «εφευρίσκονται» βάρος/νούμερο/σύνδεση */
    if(tk.length){ rec.tk=tk; var w2={},s2={},h2={}, lures=[], hooks=[]; keepOther.forEach(function(id){ if(e.tkw&&e.tkw[id]!=null) w2[id]=e.tkw[id]; if(e.tks&&e.tks[id]!=null) s2[id]=e.tks[id]; if(e.tkh&&e.tkh[id]!=null) h2[id]=e.tkh[id]; }); tk.forEach(function(id){ var x=tkItems.filter(function(y){ return y.id===id; })[0]; if(!x) return; if(x.type==='lure'){ lures.push(id); if(tkw[id]!=null) w2[id]=tkw[id]; else if(!tkSame&&x.w&&x.w.length===1) w2[id]=x.w[0]; } if(x.type==='hook'){ hooks.push(id); if(tks[id]!=null) s2[id]=tks[id]; else if(!tkSame&&x.sz&&x.sz.length===1) s2[id]=x.sz[0]; } });
      if(lures.length&&hooks.length) lures.forEach(function(l){ if(e&&e.tkh&&e.tkh[l]&&hooks.indexOf(e.tkh[l])>=0) h2[l]=e.tkh[l]; else if(!(tkSame&&!(e.tkh&&e.tkh[l]))) h2[l]=hooks[0]; });
      if(Object.keys(w2).length) rec.tkw=w2; else delete rec.tkw; if(Object.keys(s2).length) rec.tks=s2; else delete rec.tks; if(Object.keys(h2).length) rec.tkh=h2; else delete rec.tkh; }
    else { delete rec.tk; delete rec.tkw; delete rec.tkh; delete rec.tks; }
    /* Φάση 1 τεχνητών: νέο ψάρι σε έξοδο: αν διάλεξες τεχνητό, αυτό· αλλιώς όποιο είναι στο νερό (ένα καλάμι) */
    if(lbf) lbf.apply(rec);
    /* m-fishctx-data: το εργαλείο που ανεβαίνει δένει το ψάρι ΜΟΝΟ αν δεν διάλεξες εξοπλισμό καλαμιού (η πλήρης λύση με το «Πώς» έρχεται στο catch) */
    if(!e&&!(opt&&opt.gear)&&!rec.gear&&howSel!=='rod'&&B.gearTag&&!(rec.tk&&rec.tk.length)) B.gearTag(rec,{keepPriv:true}); /* γ: «Καλάμι» στο «Πώς» → όχι αυτόματη σύνδεση */
    if(!e&&rec.gear&&B.gearStrip) B.gearStrip(rec);   /* ψάρι από εργαλείο: χωρίς tk/tkw/tks/tkh/τεχνητό */
    if(!e&&!rec.gear&&!rec.lure&&!rec.lk&&B.lureNow){ try{ var an=B.lureNow(), ar=Object.keys(an), pick=(rec.tk||[]).filter(function(id){ return ar.some(function(r){ return an[r].tk===id; }); })[0];
      if(pick){ var rr=ar.filter(function(r){ return an[r].tk===pick; })[0]; rec.lure={tk:pick,r:+rr}; } else if(ar.length===1){ rec.lure={tk:an[ar[0]].tk,r:+ar[0]}; if(!miss.checked&&!(rec.tk&&rec.tk.length)) rec.tk=[an[ar[0]].tk]; } }catch(x){} }
    if(rel.checked) rec.rel=true; else delete rec.rel;
    delete rec.vauto;   /* voice-auto: το «από φωνή — έλεγξε» φεύγει όταν το αποθηκεύσεις εσύ */
    if(!e&&B.fishCtx&&!ctxW){ try{ var vb=rec.prof==='boat'&&B.vessels?B.vessels.forTime(Date.parse(dt)||Date.now()):null; if(vb&&vb.kind==='shore') vb=null; B.fishCtx.stamp(rec,{vesselId:vb?vb.id:null}); }catch(x){} }   /* m-fishctx-data: πλαίσιο δίπλα στο prof (μόνο νέα ψάρια) */
    if(!e&&rec.gear&&!privTouched) priv.checked=true;   /* m-fishctx-data: ψάρι από εργαλείο = «Ιδιωτικό» από προεπιλογή (αλλάζει ανά ψάρι) */
    if(!e&&!rec.gear&&privAuto&&!privTouched) priv.checked=false;
    if(priv.checked) rec.priv=true; else delete rec.priv;
    /* sea-ask Ε: η απάντηση στο ψάρι και στις παρατηρήσεις θάλασσας (μόνο στο κινητό)· «ερωτήθηκε» μετρά για το όριο των 2 ωρών */
    seaAsk=false; try{ if(!e&&!PT&&B.seaAsk&&lat!=null&&rec.prof!=='lake'&&Math.abs(Date.now()-Date.parse(dt))<=90*60000&&B.seaAsk.worth(lat,lon,trip0||'')){ seaAsk={lat:lat,lon:lon,trip:trip0||'',ms:Date.parse(dt)}; B.seaAsk.asked(trip0||''); } }catch(x){}
    if(rec.miss){ delete rec.rel; delete rec.cnt; rec.kg=null; rec.len=null; delete rec.kgEst; } /* nc261: «Χάθηκε» δεν κρατά κρυφά βάρος/μήκος/πλήθος/«αφέθηκε» */
    /* συνθήκες: για νέο ψάρι κοντά στην τρέχουσα ώρα */
    var ms=PT&&!e?PF1.toMs(dt,PF1.tz(PT)):Date.parse(dt), recent=pM!=='none'&&Math.abs(Date.now()-ms)<=90*60000, needHist=false;
    var HK=(window.AlkyonHist&&window.AlkyonHist.keys)||['wind','wdeg','wave','press','ptrend','cloud','temp','sst','tide'];
    if(wA.value&&wB.value){ var nw={a:wA.value,b:wB.value}; if(!(e&&e.win&&e.win.a===nw.a&&e.win.b===nw.b&&e.date===date)) delete rec.winx; rec.win=nw; } else { delete rec.win; delete rec.winx; }
    var moved=e&&(e.date!==date||e.time!==time||e.lat!==lat||e.lon!==lon);
    if(moved) delete rec.winx;
    /* cond-v2 (Στάδιο Α): συνθήκες ΣΤΟ ΣΗΜΕΙΟ του ψαριού (B.condNow/condAt)· το fc7 μόνο προσωρινά, με condNeed, και ξαναζητιέται με σήμα */
    if(pM==='none'){ HK.concat(['wavePeriod','hist','cond','condNeed','wx','wxNA','pdyn','cdyn','winx','pb','pbaro','wbaro','ptm','lit','clr','visEst']).forEach(function(k){ delete rec[k]; }); } /* άγνωστη ώρα: κανένας καιρός */
    else if(!e&&recent){ var c=condFor(lat,lon,date,time,ms); Object.keys(c).forEach(function(k){ rec[k]=c[k]; }); if((!Object.keys(c).length||c.condNeed)&&lat!=null&&navigator.onLine!==false) needHist=true; }
    else if(lat!=null&&(!e||moved||HK.every(function(k){ return e[k]==null||e[k]===''; }))) needHist=true;
    if(moved){ HK.forEach(function(k){ rec[k]=null; }); delete rec.wavePeriod; delete rec.hist; if(rec.cond&&rec.cond.v!==2) rec.cond1=rec.cond; delete rec.cond; delete rec.condNeed; delete rec.cdyn; delete rec.pdyn; /* m-tz-auto: άλλη στιγμή ή θέση → ξαναϋπολογίζονται (pdyn.js). Το ρεύμα που κρατά το keepCur ισχύει μόνο για την ίδια στιγμή */ }
    /* ενεργή έξοδος (από την κλασική): σύνδεση με την έξοδο */
    if(!e){ var sf=ls.get('alkyon-safe',{})||{}, tid=PT?PT.sid||PT.id:(sf.active&&sf.id)?sf.id:(opt&&opt.trip)||null; if(!tid&&trip0){ try{ var t0=S.raw('trips').filter(function(t){ return t.sid===trip0||t.id===trip0; })[0]; if(t0&&!t0.deleted) tid=trip0; }catch(x){} } /* nc262: όχι σε έξοδο που σβήστηκε */ /* nc261: έξοδος που τελείωσε όσο ήταν ανοιχτή η φόρμα */ /* 1.14.88: opt.trip = ψάρι που γράφεται αμέσως μετά το τέλος της εξόδου («Έπιασα, θα τα γράψω τώρα») */ if(tid){ rec.trip=tid; rec.n=S.raw('bites').filter(function(b){ return b.trip===tid&&!!b.miss===!!rec.miss; }).reduce(function(m,b){ return Math.max(m,+b.n||0); },0)+1; } }
    if(e&&tsel){ if(tsel.value&&tsel.value!==e.trip){ rec.trip=tsel.value; rec.n=S.raw('bites').filter(function(b){ return b.trip===tsel.value&&!!b.miss===!!rec.miss; }).reduce(function(m,b){ return Math.max(m,+b.n||0); },0)+1; } else if(!tsel.value){ delete rec.trip; delete rec.n; } }
    if(phDirty||!e){ rec.photo=photos.length>0; if(photos.length>1) rec.xph=photos.length-1; else delete rec.xph; if(e&&B.phc) B.phc.rekey(rec,photos.map(function(b){ return phId.get(b)||null; })); /* m-ph-cover: σταθερά id, εξώφυλλο και περικοπές ακολουθούν τη φωτογραφία */ }
    save.disabled=true; if(nextB) nextB.disabled=true;
    /* ιστορικός καιρός (ίδια πηγή με την κλασική: Open-Meteo, εκτίμηση μοντέλου ~25 km) */
    if(needHist&&window.AlkyonHist&&navigator.onLine!==false){ save.textContent=T('Αναζήτηση καιρού…','Looking up weather…');
      (B.condAt?B.condAt(lat,lon,ms):window.AlkyonHist.fetch(lat,lon,ms)).then(function(hc){ if(hc){ HK.forEach(function(k){ if(hc[k]!=null) rec[k]=hc[k]; }); if(hc.wavePeriod!=null) rec.wavePeriod=hc.wavePeriod; if(hc.cond){ rec.cond=hc.cond; delete rec.condNeed; } if(!recent) rec.hist=true; }
        else if(!recent) B.toast(T('Δεν βρέθηκε καιρός για εκείνη την ώρα. Έμεινε κενό.','No weather found for that time. Left blank.')); }).catch(function(){}).then(store); return; }
    store();
  }
  function store(){ try{ if(!e) ls.set('alkyon-nc-back',0); }catch(x){} /* nc263 */
    if(rec&&rec.prof==='lake'){ ['wave','sst','wavePeriod','tide'].forEach(function(k){ delete rec[k]; }); } /* nc260: όχι συνθήκες θάλασσας σε ψάρι λίμνης */
    var prevL=e&&e.tkLost||[], lostMsg=[]; /* m-tk-fishloss: η απώλεια γράφεται μαζί με το ψάρι (fishPut), πιο κάτω */
    lnRecord(rec); /* nc252 */
    try{ if(trkLL&&typeof rec.lat==='number'&&Math.abs(rec.lat-trkLL.lat)<1e-4&&Math.abs(rec.lon-trkLL.lon)<1e-4){ rec.posq='track'; delete rec.posOld; delete rec.pna; } }catch(x){} /* nc256: η θέση ήρθε από τη διαδρομή */
    try{ if(mineAp&&mineAp.sig===mineSig(Object.assign(mineCur(),{tech:techStore(tech.value)},mineAp.tkLess?{tk:[]}:{}))) rec.mine=mineAp.id||'sug'; else if(!e||gUser.pick||gUser.meth||gUser.set||bTouch||rigSel!==(e.rig||'')) delete rec.mine; }catch(x){} /* nc263: «Τα δικά σου» μένει αν δεν άλλαξες εξοπλισμό */ /* nc255: πηγή των τιμών εξοπλισμού */
    /* nc250: ποια τιμή συμπλήρωσε η εφαρμογή (AUTO) και δεν την άλλαξες: rec.auto = ['tk','tech','depth']. Προαιρετικό· χωρίς πεδίο = όλα δικά σου (και τα παλιά ψάρια). */
    try{ var au=e&&Array.isArray(e.auto)?e.auto.slice():[]; function aSet(k,on){ var i=au.indexOf(k); if(on&&i<0) au.push(k); if(!on&&i>=0) au.splice(i,1); }
      if(!e){ aSet('tk',!!(rec.tk&&rec.tk.length)&&!gUser.pick&&!gUser.set); aSet('tech',!!rec.tech&&!gUser.meth); aSet('depth',rec.depth!=null&&depAuto); }
      else { if(gUser.pick||gUser.set) aSet('tk',false); if(gUser.meth) aSet('tech',false); if(String(dep.value)!==dep0) aSet('depth',false); }
      if(!rec.tech) aSet('tech',false); if(!(rec.tk&&rec.tk.length)) aSet('tk',false); if(rec.depth==null) aSet('depth',false); /* nc251 */
      if(au.length) rec.auto=au; else delete rec.auto; }catch(x){}
    saving=true; var was=e&&B.tripFish?B.tripFish.trips(e):[] /* m-log-short */, oldKeys=e?S.phKeys(e):[], fp=fishPut(rec,prevL,tkLost.slice(),{id:lossId||(lossId=S.newId()),retry:function(){ store(); }}), id=fp&&fp.id; if(!id){ saving=false; save.disabled=false; if(nextB) nextB.disabled=false; /* m-log-qa396: το κουμπί έμενε κλειδωμένο μετά την αποτυχία */ failOnce=true; lvHold=true; try{ if(!e&&!(opt&&(opt.gear||opt.voice||opt.auto))) ls.set(DRAFT,draftNow()); }catch(x){} /* m-log-qa396: και πρόχειρο, αν χωρά */ return; } lossId=null; lostMsg=fp.lost; { var bk=fishTxt(fp.info); if(bk) lostMsg.push(bk); } /* m-store-guard: δεν γράφτηκε → η φόρμα μένει ανοιχτή με ό,τι έγραψες, όχι «Αποθηκεύτηκε» */ if(!e) mineAsk(rec);
    try{ if(window.AlkyonBiteWx&&!rec.gear) AlkyonBiteWx.ensure(Object.assign({},rec,{id:id})); }catch(e2){}
    var p=Promise.resolve();
    if(phDirty){ photos.forEach(function(b,i){ p=p.then(function(){ return S.Photos.put(i===0?id:id+'~'+i,b); }); }); oldKeys.forEach(function(k){ var m=k.indexOf('~'), ix=m<0?0:+k.slice(m+1); if(ix>=photos.length) p=p.then(function(){ return S.Photos.del(k); }); });
      /* αλλαγμένες φωτογραφίες: να ξανανέβουν */
      var pup=ls.get('alkyon-pup',{})||{}; photos.map(function(_,i){ return i===0?id:id+'~'+i; }).forEach(function(k){ delete pup[k]; }); ls.set('alkyon-pup',pup); if(rec.phi&&S.phHave) p=p.then(function(){ S.phHave(photos.map(function(_,i){ return i===0?id:id+'~'+i; }),rec.phi); }); }
    if(PT&&!e&&!rec.miss) try{ var t9=S.get('trips',PT.id); if(t9&&(t9.nothing||t9.fish0==='none')){ t9=Object.assign({},t9); delete t9.nothing; delete t9.fish0; if(t9.notes===T('Χωρίς ψάρι','No fish')) t9.notes=''; S.save('trips',t9); } }catch(x){} /* m-past-fish: δεν είναι πια «τίποτα» */
    p.catch(function(){}).then(function(){ recount(rec.trip); if(e&&e.trip!==rec.trip) recount(e.trip); was.forEach(function(t){ if(!B.tripFish.has(t,{id:id})) recount(B.tripFish.key(t)); }); /* παλιό ψάρι χωρίς δεσμό που πήγε σε άλλη έξοδο ή ώρα */ saved=true; if(!e) ls.set(DRAFT,null); var nx=nextMode&&!e; if(!nx){ try{ if(gSh) gSh.close(true,'user'); if(measSh) measSh.close(true,'user'); if(askSh) askSh.close(true,'user'); }catch(x){} sh.close(); } B.emit('store','alkyon-bites');
      /* newcatch-a: νέο ψάρι → μήνυμα 5″ με τον εξοπλισμό, «Αλλαγή» και «Αναίρεση»· «ίδιος εξοπλ.» → η φόρμα μένει ανοιχτή για το επόμενο */
      if(e) fp.wait?B.toast(FQWAIT,7000):flToast(T('Οι αλλαγές αποθηκεύτηκαν.','Changes saved.'),lostMsg.join('\n')); else savedToast(rec,id,lostMsg,seaAsk);
      if(B.cloud&&B.cloud.session()) B.cloud.sync(false);
      if(!e&&!rec.miss&&B.autoSpot) B.autoSpot.offer(id); /* auto-spot 1.14.127: «Να γίνει σημείο;» όταν το ψάρι κλείνει τον κανόνα */
      if(nx) resetNext(); /* newcatch-a: μετά το auto-spot (χρειάζεται το rec) */ });
  }
  /* φωνή: συμπληρώνει είδος, κιλά, εκατοστά και την ώρα που πάτησες το μικρόφωνο */
  function applyVoice(r){ lvHold=true; if(r.species){ var chg=String(sp.value||'').trim()&&sp.value!==r.species.disp; sp.value=r.species.disp; pickLa=r.species.la||''; if(chg){ if(r.kg==null) kg.value=''; if(r.len==null) len.value=''; if(!(r.cnt>1)) try{ cntSet(1); }catch(x){} if(!r.bait&&!bTouch) bait.value=''; } setTimeout(function(){ try{ cephSync(); }catch(x){} },0); } /* nc263: φωνή με άλλο είδος αντικαθιστά, δεν ανακατεύει */ if(r.kg!=null) kg.value=r.kg; if(r.len!=null) len.value=r.len;
    /* v31z550: πόσα, δόλωμα, απελευθέρωση */ if(r.cnt>1){ many.checked=true; cnt.value=r.cnt; try{ many.dispatchEvent(new Event('change')); }catch(x){} try{ cntSet(r.cnt); }catch(x){} } if(r.bait) bait.value=r.bait; if(r.rel){ rel.checked=true; try{ rel.dispatchEvent(new Event('change')); }catch(x){} } law();
    if(r.t0&&Date.now()-r.t0<30*60000){ var d=new Date(r.t0); when.value=d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())+'T'+B.pad(d.getHours())+':'+B.pad(d.getMinutes()); } }
  var sh=B.sheet({title:e?T('Επεξεργασία ψαριού','Edit catch'):T('Νέο ψάρι','New catch'),body:form,focus:e||(opt&&opt.auto)?null:'input[list=bfSp]',cls:'bfsheet',stack:!!(opt&&opt.stack),onclose:onClose,
    inner:function(){ if(form.classList.contains('ncsrch')){ srch(false); try{ sp.blur(); }catch(x){} return true; } if(pad){ padClose(); return true; } if(!wwBox.hidden){ wwOpen(false); return true; }
      if(mapOv&&mapOv.parentNode){ try{ mapOv.remove(); }catch(x){} return true; } /* nc263: το «Πίσω» κλείνει πρώτα τον χάρτη */
      return false; }});
  function fSnap(){ try{ return JSON.stringify([sp.value,kg.value,len.value,notes.value,tech.value,bait.value,rel.checked,miss.checked,priv.checked,cntGet(),when.value,where.value,dep.value,wA.value,wB.value,snk.value,szV,tkSel.slice().sort().join(','),tkLost.join(','),rigSel,bol,lkSel,bForm,bState,ctxU,vis.value,ldep,anch,light,reel,ln&&[ln.s,ln.st,ln.rig,ln.c],tkw,tks,where.value==='coord'?curLL():0]); }catch(x){ return ''; } } /* τιμές με όνομα (όχι σειρά στο DOM) */
  /* m-log-qa396 (Dinos 30/12 08:41): ✕, πάτημα έξω, σύρσιμο, Esc και «Πίσω» δεν κλείνουν πια αλλαγμένη φόρμα χωρίς ερώτηση, σε νέο ψάρι και σε επεξεργασία.
     Ίδιος τρόπος με τον Εξοπλισμό (m-tk-formsafe): συγκρίνει με το πώς ήταν η φόρμα πριν αγγίξεις· ό,τι συμπληρώνει μόνη της (βάθος, θέση, εξοπλισμός) δεν μετρά.
     Τα κλεισίματα από κώδικα (αποθήκευση, αλλαγή σελίδας, MOB) περνούν χωρίς ερώτηση και κρατούν πρόχειρο, όπως πριν. */
  function lvSet(){ lvBase=fSnap(); lvClean=true; }
  function lvRun(){ clearTimeout(lvT); lvT=0; if(lvOn) lvClean=fSnap()===lvBase; }
  function lvPre(){ lvSeen=true; if(lvT) lvRun(); if(lvOn&&lvClean) lvSet(); }   /* πριν από κάθε πάτημα: ό,τι ήρθε μόνο του ως εδώ είναι η νέα αφετηρία */
  function lvEv(){ lvSeen=true; clearTimeout(lvT); lvT=setTimeout(lvRun,60); }
  var lvL=[['pointerdown',lvPre],['keydown',lvPre],['click',lvEv],['input',lvEv],['change',lvEv]]; lvL.forEach(function(x){ document.addEventListener(x[0],x[1],true); });
  function lvOff(){ if(!lvOn) return; lvOn=false; clearTimeout(lvT); lvL.forEach(function(x){ document.removeEventListener(x[0],x[1],true); }); }
  function lvDirty(){ if(lvT) lvRun(); return lvOn&&(lvHold||phDirty||!lvClean); }
  lvSet(); setTimeout(function(){ if(lvOn&&lvClean&&!lvT&&!lvSeen) lvSet(); },900);
  function lvAsk(go){ if(askSh) return; try{ var ae=document.activeElement; if(ae&&form.contains(ae)) ae.blur(); }catch(x){}
    var end=function(fn){ return function(){ var s0=askSh; if(!s0) return; s0.close(); if(fn) fn(); }; };
    askSh=B.sheet({title:T('Μη αποθηκευμένες αλλαγές','Unsaved changes'),stack:true,cls:'tkleave',onclose:function(){ askSh=null; },body:h('div',{class:'tkleaveb'},
      h('p',{class:'sub',id:'nclvp',text:failOnce?T('Το ψάρι δεν αποθηκεύτηκε. Ό,τι έγραψες είναι ακόμη στη φόρμα.','This catch was not saved. What you entered is still in the form.'):e?T('Έχεις αλλαγές σε αυτό το ψάρι.','You have changes to this catch.'):T('Αυτό το ψάρι δεν έχει γραφτεί στο Ημερολόγιο.','This catch is not in your Logbook yet.')}),
      h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:end(function(){ submitT=0; submit(); })}),
      h('button',{type:'button',class:'btn full',text:T('Πίσω στη φόρμα','Back to the form'),onclick:end()}),
      h('button',{type:'button',class:'btn full del',text:T('Κλείσε χωρίς αποθήκευση','Close without saving'),onclick:end(go)}))});
    var aCl=askSh.close; askSh.close=function(q,how){ aCl(q,how); if(how==='hard') lvCl(q,how); };   /* MOB / B.closeSheet() με ανοιχτή την ερώτηση: φεύγει και η φόρμα */
    /* διπλό πάτημα στο ✕ δεν κλείνει την ερώτηση· ο αναγνώστης οθόνης πάει στον τίτλο της */
    try{ var q0=askSh.el.previousElementSibling, t0=askSh.el.querySelector('header h2'); askSh.el.setAttribute('aria-describedby','nclvp'); if(q0&&q0.classList.contains('scrim')){ q0.style.pointerEvents='none'; setTimeout(function(){ q0.style.pointerEvents=''; },450); } if(t0){ t0.tabIndex=-1; setTimeout(function(){ try{ t0.focus({preventScroll:true}); }catch(x){} },60); } }catch(x){} }
  /* όσο γράφεται ή περιμένει το GPS (save.disabled) δεν ρωτά: η αποθήκευση τελειώνει μόνη της, όπως πριν */
  function lvTop(){ return [].slice.call(document.querySelectorAll('.sheet.on')).pop()===sh.el; }   /* Esc με άλλο φύλλο από πάνω: κλείνει εκείνο */
  /* αλλαγή σελίδας (σύνδεσμος, MOB, ειδοποίηση) στέλνει κι αυτή popstate, άρα έρχεται ως «user»: αν άλλαξε το #, η φόρμα κλείνει αμέσως και μένει πρόχειρο */
  var lvHash=location.hash, lvCl=sh.close; sh.close=function(q,how){ if((how==='user'||how==='back')&&location.hash===lvHash&&!saved&&!saving&&!save.disabled&&!dropOk&&!autoW&&lvTop()&&lvDirty()){ lvAsk(function(){ dropOk=true; lvCl(q,how); }); return; } return lvCl(q,how); };
  try{ var shh=sh.el.querySelector('header'), shx=shh&&shh.querySelector('.iconbtn:last-child'); if(micB&&shh){ micB.classList.add('ncmic'); shh.insertBefore(micB,shx||null); } }catch(x){} /* 🎤 στην κεφαλίδα, όπως στο σχέδιο */
  law();
  tilesDraw(); tabGo(opt&&opt.tab||'catch'); ncPaint(); tilesSet(true); if(!e&&opt&&opt.resume){ try{ draftUse(opt.resume,true); }catch(x){} } else if(!e&&opt&&opt.same){ try{ var sv=opt.same.prof==='lake'&&AKWhere.isFlow(opt.same.water)?'river':opt.same.prof; if(opt.same.prof&&sv!==pfSel.value&&pfSel){ pfSel.value=sv; pfSel.dispatchEvent(new Event('change')); } gearApply(opt.same,false); B.toast(T('Νέο ψάρι με τον ίδιο εξοπλισμό.','New catch with the same gear.'),2500); }catch(x){} } else if(!PT||e) draftOffer(); tourStart(); /* nc261 */ try{ pastUI(); }catch(x){ console.error(x); }
  if(!e&&opt&&opt.voice){ applyVoice(opt.voice); if(opt.auto) locP.then(function(){ if(document.body.contains(form)&&!saved&&!sh.el.classList.contains('shhid')) submit(); autoW=false; }); } /* nc263: όχι αποθήκευση μετά το ✕ */
};
/* γρήγορη καταγραφή κατά την έξοδο (κουμπιά στον χάρτη, όπως η κλασική): χωρίς φόρμα, με θέση, ώρα, συνθήκες και εξοπλισμό του τελευταίου ψαριού.
   Το είδος συμπληρώνεται αργότερα από το Ημερολόγιο. */
/* v31z521: tms = ώρα της καταγραφής (π.χ. από το κουμπί στο ρολόι)· η θέση βγαίνει από το πιο κοντινό σημείο της διαδρομής */
function trackAt(tms,win){ var t=ls.get('alkyon-track',null); if(!t||!Array.isArray(t.pts)||!t.pts.length) return null; var best=null, bd=1e15; t.pts.forEach(function(q){ var d=Math.abs((q[2]||0)-tms); if(d<bd){ bd=d; best=q; } }); return best&&bd<(win||15*60000)?{lat:best[0],lon:best[1],t:best[2]}:null; }
/* trip-pos (1.14.138): θέση του «Ψάρι εδώ» (και από την κλειδωμένη οθόνη / ειδοποίηση).
   Πριν: θέση της εξόδου έως 3′ παλιά, αλλιώς η τελευταία γνωστή θέση της εφαρμογής, που μπορούσε να είναι το σπίτι (Galaxy A56, 5/12).
   Τώρα, με τη σειρά: 1) θέση της εξόδου ≤ 5″ (live) · 2) σημείο της διαδρομής κοντά στην ώρα του ψαριού: ≤ 2′ για «τώρα», ≤ 15′ για ψάρι
   με δική του ώρα (π.χ. από το ρολόι) (track) · 3) θέση της εξόδου ≤ 3′, όπως πριν (ακίνητο σκάφος: το GPS δεν δίνει νέα θέση) (live) ·
   4) η τελευταία γνωστή θέση, με σημάδι posOld (old). Αν η θέση δεν είναι live και τρέχει έξοδος, ενώνονται αμέσως τα σημεία της υπηρεσίας
   παρασκηνίου (B.trip.mergeNow) και η θέση διορθώνεται από τη διαδρομή. */
var POS_LIVE=5000, POS_NOW=120000, POS_OLD=180000;
function posFor(at,tms,f){ if(at) return {p:at,q:'map'};
  var now=Date.now(), want=tms||now, isNow=Math.abs(now-want)<60000, ft=f?Math.abs(want-(+f.t||0)):1e15;
  if(f&&ft<=POS_LIVE) return {p:f,q:'live'};
  var tp=trackAt(want,isNow?POS_NOW:15*60000); if(tp) return {p:tp,q:'track'};
  if(f&&ft<POS_OLD) return {p:f,q:'live'};
  var lp=B.lastPos(); return lp?{p:lp,q:'old'}:{p:null,q:'none'}; }
B.posFor=posFor;
function posRefine(id,tms){ if(!(B.trip&&B.trip.mergeNow&&B.trip.active&&B.trip.active())) return;
  B.trip.mergeNow().then(function(){ var S=st(), r=S.get('bites',id); if(!r||(r.posq!=='old'&&r.posq!=='track'&&r.posq!=='none')) return;
    var want=tms||(Date.parse(r.date+'T'+r.time)||Date.now()), isNow=!tms||Math.abs(Date.now()-tms)<60000, tp=trackAt(want,isNow?POS_NOW:15*60000); if(!tp) return;
    if(r.posq==='track'&&r.lat===+(+tp.lat).toFixed(5)&&r.lon===+(+tp.lon).toFixed(5)) return;
    var nx=Object.assign({},r,{lat:+(+tp.lat).toFixed(5),lon:+(+tp.lon).toFixed(5),posq:'track'}); delete nx.posOld; S.save('bites',nx); B.emit('store','alkyon-bites'); }).catch(function(){}); }
function localAt(ms){ var d=new Date(ms); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate())+'T'+B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
B.quickRec=function(miss,at,tms,quiet,extra){ /* quicklog: extra = {species, latin, rel, spq} πριν την αποθήκευση (μία εγγραφή, ένας συγχρονισμός) */
  var S=st(), f=(B.troll&&B.troll.sim&&B.troll.sim.on()&&B.troll.sim.fix())||(B.trip&&B.trip.fix&&B.trip.fix())||null, pf=posFor(at,tms,f), p=pf.p, dt=tms?localAt(tms):nowLocal(), date=dt.slice(0,10), time=dt.slice(11,16);
  var rec={date:date,time:time,tz:-new Date().getTimezoneOffset(),tzn:B.tzh?B.tzh.zone().tzn:'',species:'',latin:'',bait:'',tech:'',depth:null,kg:null,len:null,notes:'',place:'',lat:null,lon:null,photo:false,src:at?(miss?'miss-map':'map'):(miss?'miss':'quick'),prof:B.prof()}; try{ if(B.baro&&B.baro.ok()){ var pbq=B.baro.forCatch(Date.now()); if(pbq) rec.pb=pbq; } }catch(x){} /* 1.13.8 */
  if(miss) rec.miss=true; /* 1.8.23: πριν το adjust, για το σημάδι «χαμένο» στο διάγραμμα συρτής */ var tr=false; if(p){ rec.lat=+(+p.lat).toFixed(5); rec.lon=+(+p.lon).toFixed(5); tr=!at&&B.troll&&B.troll.adjust(rec); /* 1.8.7: και το τσίμπημα στη συρτή μπαίνει εκεί που είναι το δόλωμα */ if(!tr){ var ns=nearSpot(rec.lat,rec.lon); if(ns){ rec.lat=ns.lat; rec.lon=ns.lon; rec.place=ns.name||''; } } }
  if(miss) rec.miss=true;
  if(extra&&!miss) ['species','latin','rel','spq'].forEach(function(k){ if(extra[k]!=null&&extra[k]!=='') rec[k]=extra[k]; });
  if(extra&&extra.pest&&!miss) rec.pest=extra.pest; /* m-tk-fishloss */
  /* m-maprail 3: χαμένο ψάρι που το είδες. Το είδος γράφεται σε ΧΩΡΙΣΤΑ πεδία (lostSp / lostLa), όχι στο species, ώστε κανένας μετρητής ειδών, ορίου kg ή σημείων να μην το δει ποτέ ως ψάρι. */
  if(extra&&miss) ['lostSp','lostLa'].forEach(function(k){ if(extra[k]!=null&&extra[k]!=='') rec[k]=extra[k]; });
  if(!miss&&B.gearTag) B.gearTag(rec,{force:true});   /* m-fishctx-data: γρήγορη καταγραφή όσο ανεβαίνει εργαλείο → στο εργαλείο, ΧΩΡΙΣ εξοπλισμό καλαμιού (ούτε lastTk ούτε τεχνητό στο νερό) */
  try{ var pq=!miss&&!rec.gear&&B.tripGear&&B.tripGear.phase?B.tripGear.phase(tms||Date.now()):null; if(pq){ rec.gear='none:'+pq; rec.gt=pq; rec.how=pq; rec.gearName=rec.tech={net:'Δίχτυ',ll:'Παραγάδι',trap:'Κλουβί'}[pq]; rec.priv=true; } }catch(x){} /* m-trip-gear: δίχτυ χωρίς ριξιά = ούτε εξοπλισμός καλαμιού ούτε κοινότητα */
  var tk=rec.gear?[]:lastTk(B.prof()); if(tk.length&&!miss&&!rec.tk) rec.tk=tk;
  var c=condFor(rec.lat,rec.lon,date,time,tms||Date.now()); Object.keys(c).forEach(function(k){ rec[k]=c[k]; });
  var sf=ls.get('alkyon-safe',{})||{}; if(sf.active&&sf.id){ rec.trip=sf.id; rec.n=S.raw('bites').filter(function(b){ return b.trip===sf.id&&!!b.miss===!!miss; }).reduce(function(m,b){ return Math.max(m,+b.n||0); },0)+1; }
  var lask=!rec.gear&&B.lureAssign?B.lureAssign(rec,miss,tms||null):null;
  try{ var sq=ls.get('alkyon-safe',{})||{}, cq=sq.active&&sq.ctx||null; if(cq&&!rec.gear){ if(rec.prof==='lake'&&cq.w==='river'){ rec.water=cq.k||'river'; rec.env='fresh'; } if(rec.prof==='lake'&&cq.pf) rec.platform=cq.pf==='mboat'||cq.pf==='oboat'?'boat':cq.pf; if(cq.m&&!rec.tech&&!miss&&rec.prof!=='spear'&&(!cq.h||cq.h==='rod')) rec.tech=cq.m; } }catch(x){} /* m-fishctx-start2: γρήγορη καταγραφή = ό,τι διάλεξες στην Έναρξη */
  try{ if(B.fishCtx){ var vq=rec.prof==='boat'&&B.vessels?B.vessels.forTime(tms||Date.now()):null; if(vq&&vq.kind==='shore') vq=null; B.fishCtx.stamp(rec,{vesselId:vq?vq.id:null,src:'quick'}); } }catch(x){} /* Φάση 1 τεχνητών: το τεχνητό που είναι στο νερό, ταχύτητα GPS, στρώμα */
  if(!at&&pf.q!=='map'){ rec.posq=pf.q; if(pf.q==='old') rec.posOld=1; }   /* trip-pos (1.14.138): πόσο φρέσκια ήταν η θέση */
  var id=S.save('bites',rec); if(!id) return null; /* m-store-guard: φαίνεται το «Δεν αποθηκεύτηκε», όχι το «✓» */ rec.id=id;
  if(pf.q!=='live'&&pf.q!=='map') posRefine(id,tms);
  if(lask&&lask.ask&&B.lureAsk) setTimeout(function(){ B.lureAsk(id,lask.ask,miss); },quiet?150:900); /* δύο καλάμια: «Με ποια;» */
  try{ if(window.AlkyonBiteWx) AlkyonBiteWx.ensure(Object.assign({},rec,{id:id})); }catch(e){}
  if(rec.trip){ var t=S.raw('trips').filter(function(x){ return x.sid===rec.trip; })[0]; if(t){ var bs=S.raw('bites').filter(function(b){ return b.trip===rec.trip&&!b.miss&&!b.deleted&&!B.pest(b); }); S.save('trips',Object.assign({},t,{count:bs.reduce(function(s2,b){ return s2+Math.max(1,Math.floor(+b.cnt)||1); },0)})); } }
  B.emit('store','alkyon-bites'); B.emit('trip');
  try{ navigator.vibrate&&navigator.vibrate(25); }catch(e){}
  if(!quiet) B.toast(miss?T('Καταγράφηκε χαμένο τσίμπημα ✕','Miss logged ✕'):T('Το ψάρι καταγράφηκε 🐟 Πρόσθεσε το είδος αργότερα από το Ημερολόγιο.','Catch logged 🐟 Add the species later from the Logbook.'));
  /* χωρίς συνθήκες από την πρόγνωση: ιστορικός καιρός στο παρασκήνιο */
  /* cond-v2: χωρίς συνθήκες στο σημείο (ή με προσωρινές από το fc7) → πρόγνωση στο σημείο του ψαριού, στο παρασκήνιο· χωρίς σήμα, όταν επανέλθει */
  if((!c.cond||c.condNeed)&&rec.lat!=null){ if(!c.cond){ var cur0=S.get('bites',id); if(cur0){ S.save('bites',Object.assign({},cur0,{condNeed:1})); } } if(B.condFill&&navigator.onLine!==false) B.condFill(id); }
  if(B.cloud&&B.cloud.session()) B.cloud.sync(false);
  if(!miss&&!quiet&&B.autoSpot) B.autoSpot.offer(id); /* auto-spot: σε ενεργή έξοδο δεν ρωτά (μένει στο Ημερολόγιο › Σημεία) */
  return id;
};
/* v31z542: λαγοκέφαλος με ένα πάτημα: kind 'fish' = τον έβγαλα, 'stolen' = έφαγε το δόλωμα / έκοψε (δεν τον είδα). cut = έκοψε αγκίστρι/τεχνητό (−1). */
B.quickPest=function(kind,cutId){
  var x=kind==='stolen'?{species:T('Έφαγε το δόλωμα / έκοψε','Bait taken / cut'),pest:'stolen'}:{species:T('Λαγοκέφαλος','Silver-cheeked toadfish'),latin:'Lagocephalus sceleratus',pest:true}, msg=[];
  var S=st(), id=B.quickRec(false,null,null,true,x), r=id&&S.get('bites',id); if(!r) return; /* m-tk-fishloss: λαγοκέφαλος από την πρώτη εγγραφή, ποτέ σκέτο ψάρι που θα μετρούσε στα αλιεύματα (ChatGPT P1) */
  (function fin(){ var q=cutId?fishPut(S.get('bites',id)||r,[],[cutId],{retry:fin}):{lost:[]}; if(!q) return; /* η καταγραφή μένει, το «Δοκίμασε ξανά» προσθέτει τον χαμένο εξοπλισμό */ msg=q.lost; B.emit('store','alkyon-bites'); B.emit('trip');
  B.toast('🐡 '+(kind==='stolen'?T('Καταγράφηκε: έφαγε το δόλωμα','Logged: bait taken'):T('Ο λαγοκέφαλος καταγράφηκε (δεν μετράει στα ψάρια)','Toadfish logged (not counted as a catch)'))+(msg.length?' · '+msg.join(', '):''),5000); })();
  return id; };
/* αγκίστρια και τεχνητά που έχεις (για «έκοψε»): πρώτα όσα χρησιμοποίησες τελευταία */
function cutChoices(){ var S=st(), tk=S.raw('tackle').filter(function(x){ return !x.deleted; }), byId={}, last=[], out=[]; tk.forEach(function(x){ byId[x.id]=x; });
  lastTk(B.prof()).forEach(function(i){ var x=byId[i]; if(!x) return; (x.type==='set'?(x.members||[]):[i]).forEach(function(m){ var y=byId[m]; if(y&&(y.type==='hook'||y.type==='lure')&&last.indexOf(m)<0) last.push(m); }); });
  last.forEach(function(i){ out.push(byId[i]); }); tk.forEach(function(x){ if((x.type==='hook'||x.type==='lure')&&last.indexOf(x.id)<0) out.push(x); }); return out; }
/* συχνότητα λαγοκέφαλων γύρω από ένα σημείο: [λαγοκέφαλοι, όλα τα τσιμπήματα] αν είναι ≥3 και ≥30% */
B.pestHere=function(lat,lon){ var n=0, p=0; st().raw('bites').forEach(function(b){ if(b.deleted||b.gear||typeof b.lat!=='number') return; var dy=(b.lat-lat)*111000, dx=(b.lon-lon)*111000*Math.cos(lat*Math.PI/180); if(dx*dx+dy*dy>400*400) return; n++; if(B.pest(b)) p++; });
  return p>=3&&p/n>=0.3?[p,n]:null; };
B.pestSheet=function(){ var nt=h('small',{class:'sub',hidden:true,text:T('Γράφει 1 κομμάτι. Τα υπόλοιπα από το «Έχασα εξοπλισμό».','Records 1 item. Add the rest from “Lost tackle”.')}), cut=h('input',{type:'checkbox'}), ch=cutChoices(), sel=h('select',{class:'select',hidden:true,'aria-label':T('Τι έκοψε','What was cut')}), sh;
  ch.forEach(function(x){ sel.append(h('option',{value:x.id,text:(x.name||'')+(x.qty!=null?' ('+tkNow(x)+')':'')})); });
  cut.addEventListener('change',function(){ sel.hidden=nt.hidden=!cut.checked||!ch.length; });
  var b=function(k,t,sub){ return h('button',{class:'li',type:'button',onclick:function(){ sh.close(); B.quickPest(k,cut.checked&&ch.length?sel.value:null); }},h('span',{class:'ic',text:'🐡'}),h('span',{class:'tx'},h('b',{text:t}),h('small',{text:sub}))); };
  sh=B.sheet({title:T('Λαγοκέφαλος','Toadfish'),body:h('div',null,
    h('label',{class:'tg',style:{margin:'0 0 8px'}},cut,h('span',{text:T('Έκοψε αγκίστρι ή τεχνητό (−1 από τον εξοπλισμό)','It cut a hook or lure (−1 from your tackle)')})),sel,nt,
    h('div',{class:'list',style:{marginTop:'10px'}},b('fish',T('Τον έβγαλα','I landed one'),T('Τοξικός: πένσα, προσοχή στα δόντια','Toxic: use pliers, mind the teeth')),b('stolen',T('Έφαγε το δόλωμα / έκοψε','Bait taken / cut'),T('Δεν τον είδα, αλλά το αράθι γύρισε άδειο ή κομμένο','Did not see it, but the rig came back empty or cut'))),
    h('p',{class:'foot',text:T('Δεν μετράνε στα ψάρια σου. Φαίνονται χωριστά στα Στατιστικά.','Not counted in your catches. Shown separately in Stats.')}))}); };
/* η τελευταία καταγραφή αυτής της εξόδου (για διαγραφή με παρατεταμένο πάτημα) */
B.quickUndo=function(miss){
  var S=st(), sf=ls.get('alkyon-safe',{})||{}; if(!sf.active) return;
  var b=S.raw('bites').filter(function(x){ return !x.deleted&&!!x.miss===!!miss&&(sf.id?x.trip===sf.id:(x._u||0)>=(sf.start||0)); }).sort(function(a,c){ return (c._u||0)-(a._u||0); })[0];
  if(!b){ B.toast(T('Δεν υπάρχει καταγραφή σε αυτή την έξοδο.','Nothing logged on this trip yet.')); return; }
  B.ask(miss?T('Να διαγραφεί το τελευταίο χαμένο τσίμπημα;','Delete the last miss?'):T('Να διαγραφεί το τελευταίο ψάρι','Delete the last catch')+(b.species?' ('+(window.dataName?window.dataName(b.species,b.prof):b.species)+(b.kg?' '+b.kg+' kg':'')+')':'')+'?',T('Διαγραφή','Delete'),true).then(function(y){ if(!y) return;
    (function go(){ B.biteDel(b,function(m){ var D=fishDel(b,{retry:go}), x; if(!D.ok) return; x=fishTxt(D.info); S.phKeys(b).forEach(function(k){ S.Photos.del(k).catch(function(){}); }); try{ if(S.recountTrip) S.recountTrip(b.trip); }catch(x){} /* nc263: σωστό πλήθος/κιλά της εξόδου */ B.emit('store','alkyon-bites'); B.emit('trip'); flToast(m,x); }); })(); });
};
/* 1.6.1: στο τέλος της εξόδου: τα ψάρια χωρίς είδος, με τα είδη που πιάνεις συχνότερα σαν κουμπιά.
   quicklog (1.14.271): και τα κρατημένα ψάρια χωρίς βάρος, με πεδίο «kg». Τα κουμπιά ειδών: πρώτα αυτά του φύλλου «Ποιο ψάρι;» (στόχοι, Πρόγνωση, συχνά). Κενό βάρος μένει κενό, ποτέ 0. */
B.speciesFill=function(sid,done){ var S=st(), fin=function(){ if(done){ var d=done; done=null; d(); } };
  var noSp=function(b){ return !b.species; }, noKg=function(b){ return !b.rel&&!b.gear&&(b.kg==null||b.kg==='')&&!(Math.floor(+b.cnt)>1); };
  var list=S.raw('bites').filter(function(b){ return !b.deleted&&!b.miss&&!B.pest(b)&&(sid?b.trip===sid:!b.species)&&(noSp(b)||(sid&&noKg(b))); });
  if(!list.length){ fin(); return; }
  var cnt={}; S.raw('bites').forEach(function(b){ if(!b.deleted&&b.species&&!B.pest(b)) cnt[b.species]=(cnt[b.species]||0)+1; });
  var top=[], seen={}; function addTop(n){ var k=window.spKey?window.spKey(n):n; if(!n||seen[k]||top.length>=6) return; seen[k]=1; top.push(n); }
  try{ if(B.qlList) B.qlList(B.prof()).forEach(function(x){ addTop(x.n); }); }catch(x){}
  Object.keys(cnt).sort(function(a,c){ return cnt[c]-cnt[a]; }).forEach(addTop);
  var leftSp=list.filter(noSp).length, leftKg=list.filter(noKg).length, sub=h('p',{class:'sub'});
  function upd(){ var p=[]; if(leftSp) p.push(leftSp+T(leftSp===1?' ψάρι χωρίς είδος':' ψάρια χωρίς είδος',leftSp===1?' catch without a species':' catches without a species')); if(leftKg) p.push(leftKg+T(' χωρίς βάρος',' without a weight'));
    sub.textContent=p.length?p.join(' · '):T('Όλα έχουν είδος ✓','All have a species ✓'); }
  var rows=h('div',{class:'spfill'});
  list.forEach(function(b){ var spOk=!noSp(b), kgOk=!noKg(b), row=h('div',{class:'spf'}), lab=h('b',{text:(b.time||'')+(b.species?' · '+b.species:'')+(b.troll&&b.troll.kn!=null?' · '+B.num(b.troll.kn,1)+' kn':'')+(b.depth!=null?' · '+(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(b.depth):b.depth+' m'):'')});
    row.append(lab);
    if(!spOk){ var ch=h('div',{class:'chips'});
      var set=function(name){ var cur=S.get('bites',b.id); if(!cur) return; var la=latinOfG(name); /* nc263: πριν ήταν πάντα κενό */ S.save('bites',Object.assign({},cur,{species:name,latin:la||cur.latin||'',spq:cur.spq||'fill'})); B.emit('store','alkyon-bites');
        if(!spOk){ spOk=true; leftSp--; } row.classList.add('ok'); lab.textContent=lab.textContent.split(' ✓')[0]+' ✓ '+name; upd(); };
      top.forEach(function(sp){ ch.append(h('button',{type:'button',class:'chip sm',text:EN&&window.spName?window.spName(sp):sp,onclick:function(){ set(EN&&window.spName?window.spName(sp):sp); }})); });
      ch.append(h('button',{type:'button',class:'chip sm',text:T('Άλλο…','Other…'),onclick:function(){ sh.close(); B.biteForm(S.get('bites',b.id)); }}));
      row.append(ch); }
    if(!kgOk){ var kgi=h('input',{type:'number',class:'spfkg',step:'0.01',min:'0',inputmode:'decimal',placeholder:'kg','aria-label':T('Βάρος (kg)','Weight (kg)')});
      kgi.addEventListener('change',function(){ var v=parseFloat(String(kgi.value).replace(',','.')), cur=S.get('bites',b.id); if(!cur) return; if(!(v>0)){ return; } S.save('bites',Object.assign({},cur,{kg:Math.round(v*100)/100})); B.emit('store','alkyon-bites'); try{ if(S.recountTrip) S.recountTrip(cur.trip); }catch(x){} if(!kgOk){ kgOk=true; leftKg--; } upd(); });
      row.append(h('label',{class:'spfw'},h('span',{text:T('Κρατήθηκε · βάρος','Kept · weight')}),kgi,h('small',{text:'kg'}))); }
    rows.append(row); });
  upd();
  var sh=B.sheet({title:T('Τι έπιασες;','What did you catch?'),onclose:fin,body:h('div',{class:'bform'},sub,rows,h('button',{class:'btn pri full',type:'button',text:T('Τέλος','Done'),onclick:function(){ sh.close(); }}),h('p',{class:'foot',text:T('Τα υπόλοιπα συμπληρώνονται και αργότερα από το Ημερολόγιο.','You can also fill these in later from the Logbook.')}))}); };
B.tripCounts=function(){ var sf=ls.get('alkyon-safe',{})||{}, n=0, m=0, pc=0; if(!sf.active) return {n:0,miss:0}; st().raw('bites').forEach(function(b){ if(b.deleted||!(sf.id&&b.trip===sf.id)) return; if(B.pest(b)) pc++; else if(b.miss) m++; else n+=Math.max(1,Math.floor(+b.cnt)||1); }); return {n:n,miss:m,pest:pc}; };
/* nc261 (Dinos 12/12 20:26 #5): αν το Android έκλεισε την εφαρμογή με ανοιχτή τη φόρμα «Νέο ψάρι», όταν ξανανοίξει η φόρμα ξανανοίγει όπως ήταν (έως 3 ώρες) */
setTimeout(function(){ try{ var d=ls.get('alkyon-bf-draft',null); if(!d||!d.open||!d.t||Date.now()-d.t>3*3600000) return; d.open=0; ls.set('alkyon-bf-draft',d); if(document.querySelector('.sheet.on,form.bf3')) return; /* άλλο φύλλο ανοιχτό: το πρόχειρο το προτείνει η επόμενη φόρμα */ B.biteForm(null,{resume:d}); B.toast(T('Η φόρμα «Νέο ψάρι» ξανάνοιξε όπως την άφησες.','The “New catch” form reopened as you left it.'),4000); }catch(x){} },1800);
})();
