/* Alkyon 4 · Περιήγηση βιβλιοθήκης εξοπλισμού (1.14.115, ιδέα Dinos 1/12/2026).
   Στη φόρμα «Νέο κομμάτι»: είδος (το πλέγμα της φόρμας) → υποκατηγορία (chips) → φίλτρα (μάρκα, βάρος/μέγεθος) → πλέγμα καρτών →
   πάτημα δείχνει τα χαρακτηριστικά → «Αυτό είναι» γράφει το όνομα στη φόρμα και τη συμπληρώνει όπως μια πρόταση της βιβλιοθήκης.
   Υποκατηγορίες ανά χρήση/τεχνική (όχι γλυκό/αλμυρό νερό). Μηχανισμοί, νήματα, πετονιές και αγκίστρια δεν έχουν κατηγορία στη βιβλιοθήκη:
   τη βγάζει το cat() από όνομα και χαρακτηριστικά, με κανόνες· ό,τι δεν ταξινομείται με σιγουριά πάει στα «Άλλα».
   Φωτογραφία μόνο όπου υπάρχει άδεια (σήμερα μόνο DTD, όπως στο tackle-view.js)· αλλιώς το σχέδιο του είδους. Τα δεδομένα δεν αλλάζουν. */
(function(){
'use strict';
var B=window.AK; if(!B||B.tkBrowse) return;
var T=B.T||function(a){ return a; };

/* ---------- κατηγορίες ---------- */
/* [κλειδί, ελληνικά, αγγλικά] ανά είδος· η σειρά είναι η σειρά των chips. Το 'other' («Άλλα») είναι πάντα τελευταίο. */
var CATS={
  rod:[['cast','Spinning / casting','Spinning / casting'],['jig','Jigging','Jigging'],['slow','Slow pitch','Slow pitch'],['egi','Eging / καλαμάρι','Eging / squid'],['light','Light game / UL','Light game / UL'],['surf','Surf casting','Surf casting'],['bottom','Βυθού / από βάρκα','Bottom / boat'],['pop','Popping','Popping'],['troll','Συρτή','Trolling'],['any','Γενικής χρήσης','All-round'],['other','Άλλα','Other']],
  reel:[['spin','Spinning','Spinning'],['bait','Baitcasting','Baitcasting'],['conv','Conventional (συρτή, jigging)','Conventional (trolling, jigging)'],['elec','Ηλεκτρικοί','Electric'],['other','Άλλα','Other']],
  line:[['pe','PE (πλεχτό)','PE (braid)'],['mono','Μονόκλωνο (νάιλον)','Monofilament (nylon)'],['fluoro','Fluorocarbon','Fluorocarbon'],['core','Leadcore / σύρμα','Leadcore / wire'],['other','Άλλα','Other']],
  leader:[['fluoro','Fluorocarbon','Fluorocarbon'],['mono','Νάιλον','Nylon'],['wire','Σύρμα / τιτάνιο','Wire / titanium'],['pe','PE / πλεχτό','PE / braid'],['other','Άλλα','Other']],
  hook:[['single','Μονά για δόλωμα','Single bait hooks'],['circle','Circle','Circle'],['treble','Τριπλά','Trebles'],['double','Διπλά','Doubles'],['assist','Assist (jig)','Assist (jig)'],['inline','Μονά για τεχνητά','Inline singles for lures'],['worm','Worm / offset','Worm / offset'],['fly','Μύγας','Fly'],['other','Άλλα','Other']],
  lure:[['jig','Jig','Jigs'],['slow','Slow pitch','Slow pitch jigs'],['micro','Micro jig','Micro jigs'],['minnow','Minnow / jerkbait','Minnows / jerkbaits'],['top','Επιφάνειας (popper, pencil)','Topwater (popper, pencil)'],['crank','Crank / vib','Crank / vib'],['soft','Σιλικόνες','Soft plastics'],['head','Μολυβοκεφαλές','Jig heads'],['egi','Καλαμαριέρες (egi)','Squid jigs (egi)'],['tai','Tai rubber / inchiku','Tai rubber / inchiku'],['spoon','Κουτάλια / spinners','Spoons / spinners'],['troll','Συρτής','Trolling'],['sabiki','Sabiki / τσαπαρί','Sabiki'],['other','Άλλα','Other']],
  acc:[['swivel','Στριφτάρια','Swivels'],['snap','Παραμάνες','Snaps'],['ring','Κρίκοι','Split / solid rings'],['sinker','Μολύβια','Sinkers'],['rig','Αρματωσιές','Rigs'],['beads','Χάντρες','Beads'],['float','Φελλοί','Floats'],['led','Φώτα','Lights'],['other','Άλλα','Other']]
};
var LURE_G={jig:'jig',slow:'slow',micro:'micro',minnow:'minnow',jerk:'minnow',popper:'top',pencil:'top',crank:'crank',vib:'crank',soft:'soft',head:'head',egi:'egi',tai:'tai',inch:'tai',spoon:'spoon',spin:'spoon',troll:'troll',trsq:'troll',skirt:'troll',feather:'troll',octo:'troll',sabiki:'sabiki'};
var ROD_T={cast:'cast',jig:'jig',slow:'slow',egi:'egi',bottom:'bottom',pop:'pop',troll:'troll',any:'any'};

function low(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function has(re,s){ return re.test(s); }

/* καλάμια: πρώτα το όνομα για τις στενές τεχνικές (eging, slow, light game, surf), μετά το «tech» της βιβλιοθήκης */
function rodCat(r,d,s){
  if(has(/\beging|\begi\b|\bsquid|\bsephia\b|emeraldas|καλαμαρ/,s)) return 'egi';
  if(has(/slow\s*(?:pitch|jig|style|blatt)|\bspj\b|\bslow\b/,s)) return 'slow';
  if(has(/\bsurf|σερφ|surfcasting|\bbeach\b|\bmonster\s*surf/,s)) return 'surf';
  if(has(/light\s*game|\bajing|\baji\b|\bmebaru|rock\s*fish|\bul\b|ultra\s*light|\bbfs\b|\barea\b|\btrout/,s)) return 'light';
  if(d&&ROD_T[d.tech]) return ROD_T[d.tech];
  if(has(/jigg(?:ing|er)|\bjig\b|\bocea\s*jigger|offshore\s*jig/,s)) return 'jig';
  if(has(/popping|\bpopper|\bgt\b|tuna\s*cast|\bstickbait/,s)) return 'pop';
  if(has(/dogfight/,s)) return 'pop';
  if(has(/troll|συρτ|stand\s*up|big\s*game|\bboat\s*troll/,s)) return 'troll';
  if(has(/dendoh?|tanacom|seaborg|deep\s*drop/,s)) return 'bottom';
  if(has(/bottom|\bboat\b|\bfeeder|\bbolognese|\bpier\b|\bdown\s*shot|tai\s*rubber|\btenya|inchiku|βυθ|βαρκ/,s)) return 'bottom';
  if(has(/spinning|\bspin\b|casting|\bcast\b|seabass|\bshore\s*(?:jig|game)|\bplug|\bbass\b|swimbait|\bcrank|muskie|inshore|\btravel|salmon|steelhead|freshwater|\bmh\b|\bml\b|lure/,s)) return 'cast';
  return 'other';
}

/* μηχανισμοί: λέξη-κλειδί στο όνομα/χαρακτηριστικά → γνωστές σειρές → μέγεθος στο όνομα (4–5ψήφιο = spinning) */
var R_ELEC=/electric|ηλεκτρικ|\bdendo|tanacom|seaborg|leobritz|\bplays\b|forcemaster|beastmaster|beast\s*master|dendou?maru|\bkaigen|\bkaiden|\bmiya\s*epoch|sea\s*power|fathom\s*electric|\bmarlin\s*electric/;
var R_CONV=/star\s*drag|lever\s*drag|\blever\b|level\s*wind|levelwind|\blw\b|line\s*counter|\d*lc\b|\bld\s*\d|line\s*cnt|trolling|συρτ|conventional|overhead|2-?\s*speed|two\s*speed|\btekota|\bcorvalus|\btr\s*\d{3}|\bconvector|\bcortez|\btenma|\balijos|\btalica|\btyrnos|speedmaster|\btiagra|\btorium|trinidad|\btld\b|charter\s*special|ocea\s*jigger|ocea\s*jigger|20ocea\s*jigger|\bgrappler\b(?!\s*(?:bb|ct|premium))|international|fathom|\bsquall|\btorque|warfare|\bsenator|general\s*purpose|\brival\b|\bmakaira\b(?!\s*spinning)|cavalla|classic\s*pro|\bmagda|coldwater|\bandros|\bsolterra|metaloid|tesoro\s*ldj|accudepth|sealine|saltist\s*(?:lw|levelwind|sd|bg\s*sd)|seagate\s*(?:star|levelwind|lever)|saltiga\s*(?:lever|star|jigging|300|g\b|\(g\))|millionaire\s*(?:classic\s*)?(?:utd|cv)|tatler|\bkuroshio|\belan\s*(?:super|wide|sw)|\bwide\s*basal|\bbig\s*game|trolling\s*reel|\bbluewater|\bpenn\s*(?:senator|squall)|okuma\s*(?:titus|komodo\s*ss\s*4|makaira\s*sea|hawaiian)|\bmulti-?striker|\bchroma\b|\bcoronado\b/;
var R_BAIT=/baitcast|bait\s*cast|low\s*profile|\d*lp\b|\btws?\b|\bsv\b|\bbaygame|\bbasal\b|\blochmor|multiplier|\bcurado|\bslx\b|\bantares|calcutta|aldebaran|metanium|scorpion|bantam|chronarch|exsence\s*dc|\bcaius|bass\s*one|\bengetsu|ocea\s*conquest|grappler\s*(?:bb|ct|premium)|\btranx|\bgenpu|\bbarchetta|\bsephia\s*(?:70|bb)|\btatula\b(?!\s*lt)|\bsteez\b(?!\s*lt)|zillion|\bryoga|\balphas|\bpx\s*bf|\bcoastal|\bkage\s*(?:sv|tw)|\bprorex\s*(?:tw|x\b|mq?\b|lwlc|sv)|\blexa\b|\bfuego\s*ct|\bmillionaire|\bspartan|\bairity\s*tw|\bambassadeur|\brevo\b|\bmax\s*(?:pro|sx|x\b)(?=.*(?:\b(?:sx|lp|hs)\b|bait))|zenon\s*(?:x|cx|lp)|\bkomodo|\bcarbonite\s*(?:bc|xp\s*bc)|\bfreefall|concept\s*a3|\bfullrange|\bvilayer|\bseirens|\btai\s*game|\belan\s*wide\s*power|\bcrosspear|\bfree\s*swimmer|\bemcast\s*br|\bsilver\s*cast/;
var R_SPIN=/spinning|surf\s*casting|surfcasting|baitrunner|bait\s*runner|free\s*spool|freilauf|long\s*cast|\bfeeder|\bstella\b|\bvanquish|\bvanford|\btwin\s*power|\btwinpower|\bsustain|\bstradic|\bsaragosa|\bspheros|\bnasci|\bsienna|\bultegra|\bbiomaster|\bsedona|\bsahara|\bnexave|\bmiravel|\bsoare|\baero\b|power\s*aero|surf\s*leader|socorro|\bcatana|\bfx\b|\bexist|\bcertate|\bballistic|\blegalis|\bexceler|\bemblem|\bfreams|\bluvias|\bairity\b(?!\s*tw)|\bcaldia|\bregal|\bfuego\s*lt|\bninja|\blaguna|\bcrossfire|\brevros|\bkage\s*lt|\biprimi|\bbg\b|black\s*gold|\b(?:lt|fc)\s*\d{3,5}|\beliminator|\bsaltiga\s*spinning|\bspinfisher|\bslammer|\bbattle\b|\bclash|\bauthority|\bconflict|\bpursuit|\bfierce|\bwrath|\bazores|\binspira|\bsafyre|\btomcat|\baria\b|\bavenger|\brevenger|\bcascade|\bsafina|\bcarbonite\b|\bcustom\s*black|\blongbow|\brockaway|\bsalina|\bhelios|\binvicta|\bmakaira\s*spinning|\bcardinal|\bmitchell|\bproskyer|\becusima|\bzauber|\bionix|\bdurize|\bavail\b|\bmax\s*elite|\bmax\s*predator|\bjaxon\b/;
var R_NOSPIN=/jigger|charter|ambassadeur|\bld\b|\d+ld\b|lever|star\s*drag|level\s*wind|levelwind|\d*lc\b|line\s*counter|speedmaster|tiagra|talica|trolling|baitcast|low\s*profile|\d+m\b/;
function reelCat(r,d,s){
  var nm=low((r[1]||'')+' '+(r[2]||''));
  if(/electric\s*reel|ηλεκτρικ/.test(s)) return 'elec';
  if(/spinning\s*reel|surf\s*casting\s*reel|beastmaster\s*(?:xc|xb|xs)|\b1[04]000x[bc]\b/.test(s)) return 'spin';
  if(R_ELEC.test(s)) return 'elec';
  if(/\d{4,5}/.test(nm)&&!R_NOSPIN.test(nm)) return 'spin'; /* μέγεθος 1000–30000 στο όνομα: spinning */
  if(R_CONV.test(s)) return 'conv';
  if(R_BAIT.test(s)) return 'bait';
  if(R_SPIN.test(s)) return 'spin';
  if(/\bokuma\b/.test(nm)&&/\b[a-z]{1,4}-?[12][05][01][a-z]{0,2}-a\b/.test(nm)) return 'bait'; /* Okuma 100/101/150/200-A: low profile */
  if(/\bokuma\b/.test(nm)&&/-(?:[2-9][05]|\d{3}a?|\d+k)\b|\b\d+k\b/.test(nm)) return 'spin'; /* Okuma JAW-40, Azaki-55, CMBF-340, LS-6K: spinning */
  return 'other';
}

/* νήματα και πετονιές */
function lineCat(r,d,s,leader){
  var t=low(d.spec||'').replace(/^σειρά\s*/,'').slice(0,24); /* ο τύπος που γράφει ο κατασκευαστής/κατάστημα στην αρχή των χαρακτηριστικών */
  if(/^\(?(?:braid|πλεχτ)/.test(t)) return 'pe';
  if(/^\(?fluoro/.test(t)) return 'fluoro';
  if(/^\(?(?:mono|nylon)/.test(t)) return 'mono';
  if(leader&&/^shock\s*leader\s*·\s*pe/.test(t)) return 'other'; /* «PE 1» εδώ είναι το αντίστοιχο νούμερο, όχι το υλικό */
  if(/lead\s*core|leadcore|μολυβδ|copper|monel|\bwire\b|σύρμα|συρμα|titan|steel|stainless|49\s*strand|\bsurflon|\bknot\s*2\s*kinot|coated\s*core|\bcable\b/.test(s)) return leader?'wire':'core';
  if(/fluoro|flouro|φθορ|\bfc\b|\bfc\s*sniper|seaguar\s*(?:blue|red|grand|invis|abraz|sts|tatsu|gold|premier|fxr|ace|ex|r18)|\binvizx|\bvanish\b|\bfluoro\s*carbon|carbon\s*leader|\bshock\s*leader\s*fc|\bnitlon\s*dfc|\bbattle\s*leader\s*fc/.test(s)) return 'fluoro';
  if(/\bbraid|πλεχτ|πλεκτ|οκτάκλων|οκτακλων|τετράκλων|τετρακλων|\bpe\b|\bpe\s*#|\bpe\d|#\s*pe|\bx\s*\d{1,2}\b|\b\d{1,2}\s*x\b|\bx\d{1,2}\b|\b\d{1,2}x\b|\b\d{1,2}\s*(?:strands?|carriers?)\b|spectra|dyneema|\bsuperline|fused|fireline|j-?braid|kairiki|\bpowerpro|\bsuper\s*8|\bdepth-?hunter|ice-?tec|maxcuatro|nanobraid|832|siglon\s*pe|pe\s*jigger|x-?braid|avani|\bupgrade\b/.test(s)) return 'pe';
  if(/mono|nylon|νάιλον|ναιλον|πετονι|copolymer|co-?polymer|\bnitlon|trilene|\bx5\b(?!.*braid)|\bsiglon\s*(?:v|fc)?\b(?!\s*pe)|\btritanium|\bstren|\bmaxima\b|\bstroft|\bexage|\btechnium\s*invisitec|\bclassic\s*mono|\bgtm\b|\bsufix\s*(?:siege|elite|superior|promix)\b|\bshiruku|\bnangai|\bfrontier|\bsuper\s*trout|\btrout\s*area|\bigfa|\bvermax|\bisocore|\biso\s*core|\bfukase|\bhard\s*mono|\bbig\s*game\s*mono/.test(s)) return 'mono';
  return 'other';
}

/* αγκίστρια: η σειρά μετρά (π.χ. «Octopus Circle» → circle, «Double Assist» → assist) */
var HOOK_T=[[/^(?:worm|offset)/,'worm'],[/^(?:assist|stinger\s*rig)/,'assist'],[/^circle/,'circle'],[/^treble/,'treble'],[/^fly/,'fly'],[/^double/,'double'],[/^inline\s*single/,'inline'],[/^(?:jig\s*hook|sabiki)/,'other']];
function hookCat(r,d,s){
  var t=low(d.spec||'').replace(/^σειρά\s*/,'').slice(0,24);
  for(var i=0;i<HOOK_T.length;i++) if(HOOK_T[i][0].test(t)) return HOOK_T[i][1]; /* ο τύπος που γράφει η πηγή μετρά πρώτος */
  if(/\bfly\s*hook|\bfly\b|streamer|\bscud\b|\bnymph|\bdry\s*fly|\bwet\s*fly|retainer\s*bend|\bsalmon\s*and\s*steelhead/.test(s)) return 'fly';
  if(/assist|stinger|\bdancing\s*stinger|\bjig\s*(?:single|twin)|\bslow\s*(?:tune|jig)|\bdecoy\s*(?:dj|pike|sv)|\bsj-\d|\bjf-\d|\bjigging\s*hook|\btwin\s*assist|\bkey\s*assist/.test(s)) return 'assist';
  if(/circle|\bmutu\b|reef\s*and\s*rig|\bdemon\b|\bkahle|\bc-?hook|\bkirbed\s*circle|\bthrasher/.test(s)) return 'circle';
  if(/treble|τριπλ|\btriple|\bst-\d|\bstx-\d|\bfangs\b|spear-?21|round\s*bend\s*treble|\bkg\s*treble|\b9650\b|\b8650\b|\b4x\s*treble|\b3x\s*treble|\bcone\s*cut\s*treble|\bowner\s*st/.test(s)) return 'treble';
  if(/double|διπλ|\bdouble\s*hook/.test(s)) return 'double';
  if(/worm|offset|\bewg\b|wide\s*gap\s*(?:worm|offset)|\bwacky|\bneko|tokyo\s*rig|weedless|\bspring\s*lock|\bweighted\b|\bdrop\s*shot|\bbass\s*hook|\bkvd\b|\bswimbait\s*hook|\bbeast\b|\bflipping|\bheavy\s*cover|\btwistlock|softbait|\bfluke|spinner\s*bait\s*trailer|spinnerbait\s*trailer/.test(s)) return 'worm';
  if(/inline|in-?line|\bsingle\s*(?:hook|85|for\s*lures?)|\bsiwash|\bplugg?in|\bsingle\s*(?:barbless)?\s*lure|\bjungle\s*gym|\bsingle\s*ex|\bsp-?\d|\bbkk\s*(?:lone|single)|\bsingle\s*61|\bsingle\s*71|\bfangs-?\d+\s*single|\binline\s*single|\blure\s*single|\bsingle\s*j/.test(s)) return 'inline';
  if(/octopus|chinu|iseama|iseame|\bsode|live\s*bait|\bkirby|\bcarp|aberdeen|\bbeak|baitholder|bait\s*holder|maruseigo|marusode|\bmaru\b|\bsurf\b|\btuna\b|big\s*game|\bj\s*hook|saltwater\s*hook|hoodlum|sea\s*hook|\bmooching|\bsnell|\bgorilla|cutting\s*point|\bssw\b|\bgamakatsu\s*(?:lsl|sl12|lsl)|\bsl12|\bsabiki\b|\bcatfish|\bperch|\bshrimp|\bjig\s*hook|\bkeel|\bsproat|\blimerick|\bo'?shaughnessy|\bshaughnessy|\bkingfish|\bsouthern|\bdorado|\bmagnum|\bchestertown|\bsalmon\b|\bwide\s*gap\s*live|\breaper|\bbarbless\s*no\s*escape|\bno\s*escape|\bmasu|\bseigo|\bhirame|\bkaizu|\bmadai|\bishidai|\bmejina|\bgure|\bkisu|\bnagare|\bhage|\bchinta|\btanago|\bsoi\b|\bkeiryu|παπαγαλ|\bshiner|\bwalleye|big\s*river\s*bait|\bcrappie|\bbead\s*hook|\bantenna\s*hook|upturned\s*eye|turned\s*up\s*eye|\bwide\s*gap|\bperfect\s*gap|\btarpon|\bshark\s*hook|\bskippy|\bbig\s*gun|\bpike\s*hook|\begg\s*hook|\bpinhead|\bdynacut|\bbait\s*hook|\bbait\b|\b(?:chn|ise|soi|bek|sod|kis|mrs)-\d/.test(s)) return 'single';
  return 'other';
}

function catOf(kind,r){
  var d=r[3]||{}, s=low((r[1]||'')+' '+(r[2]||'')+' '+(d.model||'')+' '+(d.spec||''));
  if(kind==='lure') return LURE_G[d.kind]||'other';
  if(kind==='acc'){ var k=d.kind; return k&&CATS.acc.some(function(c){ return c[0]===k; })?k:'other'; }
  if(kind==='rod') return rodCat(r,d,s);
  if(kind==='reel') return reelCat(r,d,s);
  if(kind==='line') return lineCat(r,d,s,false);
  if(kind==='leader') return lineCat(r,d,s,true);
  if(kind==='hook') return hookCat(r,d,s);
  return 'other';
}
function catName(kind,c){ var L=CATS[kind]||[]; for(var i=0;i<L.length;i++) if(L[i][0]===c) return T(L[i][1],L[i][2]); return T('Άλλα','Other'); }

/* ---------- φίλτρα μεγέθους (από τα πεδία της βιβλιοθήκης ή τα χαρακτηριστικά· τα δεδομένα μένουν μετρικά) ---------- */
function nums(s,re){ var out=[], m; re.lastIndex=0; while((m=re.exec(s))) out.push(parseFloat(m[1].replace(',','.'))); return out.filter(function(x){ return isFinite(x); }); }
function rangeAll(s,unit){ /* «3–50 g», «1,85–3,43 m», «20/30/40 g» → όλοι οι αριθμοί πριν από τη μονάδα */
  var out=[], re=new RegExp('((?:\\d+(?:[.,]\\d+)?\\s*[–\\-/]\\s*)*\\d+(?:[.,]\\d+)?)\\s*'+unit+'(?![a-zα-ω])','gi'), m;
  while((m=re.exec(s))) m[1].split(/[–\-/]/).forEach(function(x){ var v=parseFloat(x.trim().replace(',','.')); if(isFinite(v)) out.push(v); });
  return out; }
function hookN(z){ z=String(z||'').trim(); var m=z.match(/^#?\s*(\d+)\s*\/\s*0/); if(m) return +m[1]; m=z.match(/^#?\s*(\d+)$/)||z.match(/^#\s*(\d+)/); return m?-(+m[1]):null; } /* 3/0 → 3, #1 → -1, #12 → -12 */
var BK={
  lure:{lab:T('Βάρος','Weight'),b:[[0,10],[10,30],[30,80],[80,200],[200,1e9]],u:'w',v:function(r,d){ return d.w&&d.w.length?d.w:rangeAll(d.spec||'','g'); }},
  rod:{lab:T('Μήκος','Length'),b:[[0,2],[2,2.5],[2.5,3],[3,1e9]],u:'r',v:function(r,d){ return rangeAll(d.spec||'','m'); }},
  reel:{lab:T('Μέγεθος','Size'),b:[[500,2500],[2501,4500],[4501,8500],[8501,1e9]],u:'',inc:1,v:function(r){ var m=String(r[2]).match(/(?:^|[^\d])(\d{4,5})(?!\d)/); return m?[+m[1]]:[]; },nm:['1000–2500','3000–4000','5000–8000','10000+']},
  line:{lab:'PE',b:[[0,0.9],[0.9,2.1],[2.1,4.1],[4.1,1e9]],u:'',v:function(r,d){ return nums(low((r[2]||'')+' '+(d.spec||'')),/pe\s*#?\s*(\d+(?:[.,]\d+)?)/g); },nm:['≤ 0,8','1–2','2,5–4','5+']},
  hook:{lab:T('Μέγεθος','Size'),b:[[-99,-9],[-8,-2],[-1,2],[3,6],[7,99]],u:'',inc:1,v:function(r,d){ return (d.sz||[]).map(hookN).filter(function(x){ return x!=null; }); },nm:['#10 – #24','#8 – #2','#1 – 2/0','3/0 – 6/0','7/0+']}
};
BK.leader=BK.line;
function inB(vals,b,inc){ return vals.some(function(x){ return x>=b[0]&&(inc?x<=b[1]:x<b[1]); }); } /* inc: κλειστό διάστημα (ακέραια μεγέθη αγκιστριών/μηχανισμών) */
function fmtW(g,u){ return u==='oz'?B.num(g/28.3495,g<40?2:1)+' oz':B.num(g,0)+' g'; }
function fmtL(m,u){ if(u!=='ft') return B.num(m,1)+' m'; var i=Math.round(m/0.0254), f=Math.floor(i/12); return f+'′'+(i%12?(i%12)+'″':''); }
function bkLabel(kind,i){ var K=BK[kind], b=K.b[i]; if(K.nm) return EN()?K.nm[i].replace(',','.'):K.nm[i];
  var U=B.tkUnits?B.tkUnits.get():{w:'g',r:'m'}, f=K.u==='w'?function(x){ return fmtW(x,U.w); }:function(x){ return fmtL(x,U.r); };
  if(b[0]<=0) return '< '+f(b[1]); if(b[1]>1e8) return '≥ '+f(b[0]); return f(b[0])+' – '+f(b[1]); }
function EN(){ return !!B.EN; }

/* ---------- φύλλο περιήγησης ---------- */
/* o = {type, typeName, rows (της βιβλιοθήκης), img(d)→url|null, credit(d), art(type,kind), spec(spec,type), pick(row)} */
var PAGE=40, cache={};
/* 4/12/2026 (Dinos): ίδια δεύτερη γραμμή σε όλες τις κάρτες: είδος · μέγεθος · βάρος, χωρίς ό,τι γράφει ήδη το όνομα.
   Τα πλήρη χαρακτηριστικά μένουν στις λεπτομέρειες. */
function nT(x){ return low(x).replace(/[\s.,]+/g,''); }
function inName(seg,name){ var a=nT(seg); return !!a&&nT(name).indexOf(a)>=0; }
function sub(r,d){ var name=r[1]+' '+r[2], spec=String(d.spec||''), segs=spec.split(/\s*·\s*/).filter(Boolean), out=[];
  var U=B.tkUnits?B.tkUnits.get():{w:'g'};
  if(r[0]==='lure'){ var k=d.kind&&d.kind!=='other'?(B.tackleKindShort?B.tackleKindShort(d.kind):d.kind):''; if(k) out.push(k);
    var mm=/(\d+(?:[.,]\d+)?)\s*(mm|cm)\b/i.exec(spec); if(mm&&!inName(mm[0],name)) out.push(mm[1].replace('.',B.EN?'.':',')+' '+mm[2].toLowerCase());
    if(d.w&&d.w.length){ var ws=d.w.filter(function(g){ return !new RegExp('(^|\\D)'+String(g).replace('.','[.,]')+'\\s*(g|gr)\\b','i').test(name); });
      if(ws.length) out.push(ws.slice(0,4).map(function(g){ return U.w==='oz'?fmtW(g,U.w):B.num(g,g%1?1:0)+' g'; }).join(', ')+(ws.length>4?' …':'')); }
    if(!k&&!out.length) out=segs.filter(function(x){ return !inName(x,name); }).slice(0,2);
    return out.join(' · '); }
  return segs.filter(function(x){ return !inName(x,name); }).map(function(x){ return o_spec?o_spec(x,r[0]):x; }).join(' · '); }
var o_spec=null;
function nCols(d){ if(d.cols) return d.cols.split(',').length; var m=/colou?rs?:\s*([^·]+)/i.exec(d.spec||''); return m?m[1].split(/,\s*/).filter(Boolean).length:0; }
/* ---------- m-tk-lib: μία αναζήτηση (brief §3Α Β1–3, Α7–8) ----------
   Μάρκα + μοντέλο + είδος + βάρος / μέγεθος # / mm μαζί. Κάθε λέξη πρέπει να υπάρχει (πεζά, χωρίς τόνους, κενά, παύλες).
   «40g», «40 gr», «40γρ» → βάρος · «#3», «#3.0» → μέγεθος καλαμαριέρας · «110mm», «11 cm» → μήκος.
   Σκέτος αριθμός ταιριάζει μόνο ως ολόκληρη λέξη του ονόματος και προτείνει «#3.0 καλαμαριέρα / 3 g / 3 mm»· ποτέ αυτόματο φίλτρο. */
function cz(x){ return low(x).replace(/[\s\-–.'’·_\/]+/g,''); }
var KW={jig:'jig τζιγκ μεταλλικο metal',slow:'slow pitch jig τζιγκ',micro:'micro casting jig τζιγκ',minnow:'minnow μινοου',popper:'popper επιφανειας surface',pencil:'pencil stickbait επιφανειας',crank:'crank crankbait',jerk:'jerk jerkbait',
  soft:'σιλικονη soft plastic',head:'ζοκα jig head μολυβοκεφαλη',spoon:'κουταλι κουταλακι spoon',egi:'καλαμαριερα σουπιοκαλαμαριερα καλαμαρι egi squid',octo:'χταποδιερα octopus',tai:'tai rubber tenya',inch:'inchiku',
  troll:'πλανο συρτης trolling plug',trsq:'σουπια καλαμαρι συρτης squid καλαμαριερα',skirt:'χταποδακι skirt συρτη',vib:'vib vibration',spin:'spinner'};
var SYN={'γιαμασιτα':'yamashita','νταιβα':'daiwa','νταιουα':'daiwa','σιμανο':'shimano','sg':'savagegear','σαβατζ':'savagegear','ραπαλα':'rapala','yozuri':'yozuri','zman':'zman','πλανο':'πλανο','σαλαγκια':'treble','σαλαγκιες':'treble','σαλαγκιεσ':'treble','τριπλο':'treble','σαλαγγια':'treble','σαλαγγιες':'treble','σαλαγγιεσ':'treble','τριαγκιστρο':'treble','τριαγκιστρα':'treble'}; /* m-tk-sinker: σαλαγκιά = τριπλό αγκίστρι */
var NUMU=/^(\d+(?:[.,]\d+)?)(g|gr|grs|γρ|γραμ\S*|mm|cm|oz)\.?$/i;
function parseQ(q,type){ var raw=String(q||'').trim().split(/\s+/).filter(Boolean), t=[], out={txt:[],w:null,se:null,l:null,bare:[],hk:[]};
  for(var i=0;i<raw.length;i++){ var a=raw[i], n=raw[i+1]; if(/^\d+(?:[.,]\d+)?$/.test(a)&&n&&/^(g|gr|grs|γρ|γραμ\S*|mm|cm|oz)$/i.test(n)){ t.push(a+n); i++; } else t.push(a); }
  t.forEach(function(a){ var m, la=low(a);
    if(la==='#') return; /* agent P2: σκέτο # όσο γράφεις */
    if(type!=='lure'&&(m=/^#?(\d+)(\/0)?$/.exec(la))&&(la.charAt(0)==='#'||m[2])){ out.hk.push(m[1]+(m[2]||'')); return; } /* agent P1: αγκίστρια «#6», «#2/0», «2/0» = ολόκληρο μέγεθος στο όνομα, όχι μέγεθος καλαμαριέρας */
    if((m=/^#\s?(\d(?:[.,]\d)?)$/.exec(la))){ out.se=parseFloat(m[1].replace(',','.')); return; }
    if((m=NUMU.exec(la))){ var v=parseFloat(m[1].replace(',','.')), u=m[2].toLowerCase(); if(u==='mm') out.l=v; else if(u==='cm') out.l=v*10; else if(u==='oz') out.w=v*28.3495; else out.w=v; return; }
    if(/^\d+(?:[.,]\d+)?$/.test(la)){ out.bare.push(la.replace(',','.')); return; }
    var c=cz(la.replace(/\.$/,'')); if(!c) return; if(SYN[c]){ out.txt.push(SYN[c]); return; }
    if(/[\u0370-\u03ff]/.test(c)&&c.length>=6) c=c.replace(/(ες|ας|ων|ου|ος|α|η|ο|ε)$/,''); /* agent P2: ελαφρύ θέμα για πληθυντικούς («καλαμαριέρες») */
    out.txt.push(c); });
  return out; }
function idxOf(r){ var d=r[3]||{}; if(r.__ix) return r.__ix; var kw=r[0]==='lure'&&d.kind?(KW[d.kind]||d.kind):'';
  var toks=low(r[1]+' '+r[2]).split(/[\s\-\/]+/).filter(Boolean);
  Object.defineProperty(r,'__ix',{value:{hay:cz(r[1]+' '+r[2]+' '+(d.model||'')+' '+(d.ser||''))+'|'+cz(kw).replace(/\s/g,'')+'|'+kw.split(' ').map(cz).join('|'),toks:toks,nm:low(r[1]+' '+r[2])}}); return r.__ix; } /* agent P2: όχι απαριθμήσιμο */
function nearW(ws,v){ return (ws||[]).some(function(g){ return Math.abs(g-v)<=Math.max(0.5,v*0.03); }); }
function matchQ(r,P){ var d=r[3]||{}, ix=idxOf(r);
  for(var i=0;i<P.txt.length;i++) if(ix.hay.indexOf(P.txt[i])<0) return false;
  for(var j=0;j<P.bare.length;j++){ var b=parseFloat(P.bare[j]); if(!ix.toks.some(function(x){ var m=/^#?(\d+(?:\.\d+)?)[a-z]{0,2}$/i.exec(x.replace(',','.')); return !!m&&parseFloat(m[1])===b; })) return false; } /* agent P2: «3» βρίσκει και «3.0» */
  for(var k=0;k<P.hk.length;k++){ var hk=P.hk[k].replace('/','\\/'); if(!new RegExp('(^|[\\s#(])'+hk+'(?![\\d\\/])').test(ix.nm)) return false; }
  if(P.w!=null&&!nearW(d.w,P.w)&&!(d.lw&&P.w>=d.lw[0]&&P.w<=d.lw[1])) return false;
  if(P.se!=null&&!(d.se!=null&&Math.abs(d.se-P.se)<0.05)) return false;
  if(P.l!=null&&!(d.l!=null&&Math.abs(d.l-P.l)<=Math.max(2,P.l*0.03))) return false;
  return true; }
function isSer(r){ var d=r[3]||{}; return r[0]==='lure'&&/^(σειρα|series)(\s|$)/.test(low(d.spec||'')); } /* agent P2: και «Σειρά» με κεφαλαίο */
function cats(type,rows){ var c=cache[type]; if(c&&c.n===rows.length) return c.v; var v=rows.map(function(r){ return catOf(type,r); }); cache[type]={n:rows.length,v:v}; return v; }
var LAST={};
function open(o){
  var h=B.h, type=o.type, rows=o.rows.filter(function(r){ return r[0]===type; }), cv=cats(type,rows); o_spec=o.spec||null;
  var st={cat:'',brand:'',bk:-1,q:'',n:PAGE,ser:null}, sh, top=0; if(o.resume&&LAST[type]){ st=Object.assign({},LAST[type].st); } if(o.q){ st=Object.assign({},st,{q:String(o.q).slice(0,60),ser:null,n:PAGE}); } /* m-tk-polish Α: αναζήτηση από το «Νέο κομμάτι» */ /* m-tk-lib: «Αποθήκευση & επόμενο» ξαναβρίσκει αναζήτηση, φίλτρα, κύλιση */
  var listEl=h('div',{class:'tkbr'}), detEl=h('div',{class:'tkbr tkbrd',hidden:true});
  var qi=h('input',{type:'search',class:'tkbrq','aria-label':T('Αναζήτηση στη Βιβλιοθήκη','Search the Library'),placeholder:type==='lure'?T('Μάρκα, μοντέλο, 40g, #3.0, 110mm…','Brand, model, 40g, #3.0, 110mm…'):T('Μάρκα, μοντέλο…','Brand, model…'),enterkeyhint:'search',maxlength:'60'});
  var chips=h('div',{class:'chips tkbrc',role:'group','aria-label':T('Κατηγορία','Category')}), filt=h('div',{class:'tkbrf'}), cnt=h('p',{class:'sub tkbrn',role:'status'}), grid=h('div',{class:'tkbrg'}), more=h('button',{type:'button',class:'btn full',hidden:true});
  var serBox=h('div',{class:'tkbrsers'}), askBox=h('div',{}), serBar=h('div',{class:'tkbrserbar',hidden:true},h('button',{type:'button',class:'btn sm tkbrall',text:'‹ '+T('Όλα τα αποτελέσματα','All results'),onclick:function(){ st.ser=null; st.n=PAGE; paint(); }}),h('b',{}));
  var qx=h('button',{type:'button',class:'tkbrqx','aria-label':T('Καθαρισμός','Clear'),text:'✕',hidden:true,onclick:function(){ qi.value=''; st.q=''; st.n=PAGE; st.ser=null; paint(); try{ qi.focus(); }catch(z){} }}); /* ChatGPT P2 */
  var serJ=h('button',{type:'button',class:'btn sm tkbrsj',hidden:true,onclick:function(){ try{ serBox.scrollIntoView({block:'start'}); }catch(z){} }}); /* ChatGPT P1: οι Σειρές φαίνονται από πάνω */
  listEl.append(h('div',{class:'search'},B.icon?B.icon('search'):null,qi,qx),askBox,chips,filt,serBar,h('div',{class:'tkbrcnt'},cnt,serJ),grid,more,serBox);
  function nS(x){ return low(x).replace(/\s+/g,' '); }
  /* στο «Όλα» τα «Άλλα» (χωρίς σίγουρη κατηγορία) πάνε στο τέλος· κατά τα άλλα η σειρά της βιβλιοθήκης */
  var ord=rows.filter(function(r,i){ return cv[i]!=='other'; }).concat(rows.filter(function(r,i){ return cv[i]==='other'; }));
  var cOf=new Map(); rows.forEach(function(r,i){ cOf.set(r,cv[i]); });
  /* m-tk-lib: μία αναζήτηση (parseQ/matchQ)· οι σειρές πάνε σε δική τους ενότητα, όχι ανάμεσα στα μοντέλα */
  function base(noCat){ var P=parseQ(st.q,type); return ord.filter(function(r){ if(!noCat&&st.cat&&cOf.get(r)!==st.cat) return false; if(st.ser&&!(r[3]&&r[3].ser===st.ser[1]&&r[1]===st.ser[0])) return false; return matchQ(r,P); }); }
  function paintChips(){ var n={}, P=parseQ(st.q,type); rows.forEach(function(r,i){ if(isSer(r)||!matchQ(r,P)) return; n[cv[i]]=(n[cv[i]]||0)+1; });
    var tot=0; Object.keys(n).forEach(function(k){ tot+=n[k]; });
    chips.replaceChildren(h('button',{type:'button',class:'chip sm','aria-pressed':String(!st.cat),text:T('Όλα','All')+' · '+tot,onclick:function(){ st.cat=''; st.n=PAGE; st.bk=-1; paint(); }}));
    (CATS[type]||[]).forEach(function(c){ if(!n[c[0]]) return; chips.append(h('button',{type:'button',class:'chip sm','aria-pressed':String(st.cat===c[0]),'data-c':c[0],text:T(c[1],c[2])+' · '+n[c[0]],onclick:function(){ st.cat=st.cat===c[0]?'':c[0]; st.n=PAGE; st.bk=-1; st.brand=''; paint(); }})); }); }
  var GENB={'Μεταλλικό':1,'Σιλικόνη':1,'Ψεύτικο':1,'Πλάνο':1,'Ατσαλόσυρμα':1,'Metal':1,'Silicone':1,'Artificial':1,'Plug':1,'Steel wire':1} /* 4/12: και τα αγγλικά τους (αγγλικά ονόματα βιβλιοθήκης) */, COLL=(window.Intl&&Intl.Collator)?new Intl.Collator('en',{numeric:true,sensitivity:'base'}):null;
  function bKey(b){ return GENB[b]?'~gen':(b==='Χειροποίητη'||b==='Handmade')?'~hand':b; }
  function bLab(k){ return k==='~gen'?T('Χωρίς μάρκα','No brand'):k==='~hand'?T('Χειροποίητα','Handmade'):k; }
  function bSort(a,b){ var sa=a.charAt(0)==='~', sb=b.charAt(0)==='~'; if(sa!==sb) return sa?1:-1; return COLL?COLL.compare(a,b):a.localeCompare(b); }
  function paintFilt(list){ filt.replaceChildren();
    /* brand-az (Dinos 2/12 20:36): οι μάρκες με αλφαβητική σειρά (A→Z, αριθμοί πρώτοι)· οι γενικές γραμμές χωρίς μάρκα (Μεταλλικό, Σιλικόνη, Ψεύτικο, Πλάνο,
       Ατσαλόσυρμα) μαζί ως «Χωρίς μάρκα» και τα χειροποίητα ως «Χειροποίητα», στο τέλος, μεταφρασμένα. */
    var bc={}; list.forEach(function(r){ var k=bKey(r[1]); bc[k]=(bc[k]||0)+1; }); var brs=Object.keys(bc).sort(bSort);
    if(st.brand&&!bc[st.brand]) st.brand='';
    var bs=h('select',{class:'select','aria-label':T('Μάρκα','Brand')}); bs.append(h('option',{value:'',text:brs.length===1?bLab(brs[0]):T('Μάρκα','Brand')+' · '+brs.length /* ChatGPT P2: μία μάρκα → το όνομά της */ /* design-pass-2: «Μάρκα: όλες (174)» κοβόταν στα 360 px· ίδια μορφή με «DTD · 538» */})); brs.forEach(function(b){ bs.append(h('option',{value:b,text:bLab(b)+' · '+bc[b]})); }); bs.value=st.brand;
    bs.addEventListener('change',function(){ st.brand=bs.value; st.n=PAGE; paint(); });
    filt.append(bs);
    var K=BK[type]; if(K&&!(type==='line'&&st.cat&&st.cat!=='pe')&&!(type==='leader'&&st.cat!=='pe')&&!(type==='reel'&&st.cat&&st.cat!=='spin')){
      var ks=h('select',{class:'select','aria-label':K.lab}); ks.append(h('option',{value:'-1',text:K.lab+': '+T('όλα','any')})); K.b.forEach(function(b,i){ ks.append(h('option',{value:String(i),text:K.lab+': '+bkLabel(type,i)})); }); ks.value=String(st.bk);
      ks.addEventListener('change',function(){ st.bk=+ks.value; st.n=PAGE; paint(); }); filt.append(ks); } else st.bk=-1; }
  /* m-tk-lib: σκούρες γραμμές (όχι κάρτες)· όνομα με επισήμανση, υπότιτλος ≤ 2 γραμμές με το νούμερο του ερωτήματος έντονο,
     «✓ Έχεις N» για όσα είναι ήδη στον εξοπλισμό, ＋ 44 px που το βάζει κατευθείαν στη φόρμα· πάτημα στη γραμμή = λεπτομέρειες */
  function hl(txt,P){ var el=h('b',{}), t=String(txt); var words=(st.q||'').trim().split(/\s+/).filter(function(w){ return w&&!/^#|^\d/.test(w)&&!/^(g|gr|grs|γρ|γραμ\S*|mm|cm|oz)\.?$/i.test(w); });
    if(!words.length){ el.textContent=t; return el; }
    var re; try{ re=new RegExp('('+words.map(function(w){ return w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }).join('|')+')','ig'); }catch(x){ el.textContent=t; return el; }
    var last=0; t.replace(re,function(m,g,off){ if(off>last) el.append(t.slice(last,off)); el.append(h('mark',{text:m})); last=off+m.length; return m; }); if(last<t.length) el.append(t.slice(last)); return el; }
  function subEl(r,P){ var d=r[3]||{}, sp=sub(r,d); if(sp&&B.tkEN) sp=B.tkEN(sp); var bits=[];
    if(d.se!=null) bits.push(['#'+(+d.se).toFixed(1),P.se!=null]); /* ChatGPT P2: εμπορική γραφή #3.0 */ if(d.l!=null&&!/\d\s*(mm|cm)\b/i.test(sp||'')) bits.push([B.num(d.l,0)+' mm',P.l!=null]);
    var el=h('span',{class:'tkbrs'}); if(sp) el.append(sp); bits.forEach(function(b){ if(el.childNodes.length) el.append(' · '); el.append(b[1]?h('strong',{text:b[0]}):b[0]); });
    if(P.w!=null&&d.w){ var hit=d.w.filter(function(g){ return Math.abs(g-P.w)<=Math.max(0.5,P.w*0.03); })[0]; if(hit!=null) el.append(' · ',h('strong',{text:B.num(hit,hit%1?1:0)+' g'})); }
    return el.childNodes.length?el:null; }
  function haveEl(r){ var hv=o.have?o.have(r):null; if(!hv||!hv.n) return null;
    var el=h('span',{class:'tkbrhave'},'✓ '+T('Έχεις ','You have ')+hv.n); if(hv.dots&&hv.dots.length){ var dd=h('span',{class:'tkbrdots','aria-hidden':'true'}), one=hv.dots.length===1; /* ChatGPT P1: «✓ Έχεις 2 · ● ×2», με ένα χρώμα σκέτο ● */
      hv.dots.slice(0,5).forEach(function(c){ dd.append(h('i',{style:c.hex?{color:c.hex}:null,text:'●'}),one?'':' ×'+c.n+' '); }); el.append(one?' ':' · ',dd); }
    if(hv.box) el.append(' · '+hv.box); return el; }
  function card(r){ var d=r[3]||{}, im=o.img(d), P=parseQ(st.q,type), nc=nCols(d);
    var pic=h('span',{class:'tkbri'+(im?' tkbph':' tkbart art')}); if(im) pic.append(h('img',{src:im,alt:'',loading:'lazy'})); else pic.innerHTML=o.art(type,d.kind,true);
    var nm=B.tkEN?B.tkEN(r[2]):r[2], add=h('button',{type:'button',class:'tkbradd','aria-label':T('Πρόσθεσε ','Add ')+(r[1]+' '+nm).trim(),text:'＋',onclick:function(ev){ ev.stopPropagation(); keep(); sh.close(); o.pick(r); }});
    var main=h('button',{type:'button',class:'tkbrk'+(im?'':' noph'),onclick:function(){ detail(r); }},pic,h('span',{class:'tkbrt'},hl(nm,P),h('span',{class:'tkbrbl'},h('small',{text:bLab(bKey(r[1]))}),nc>1?h('i',{class:'tkbrcn',text:' · '+nc+' '+T('χρώματα','colours')}):null),subEl(r,P),haveEl(r)));
    return h('div',{class:'tkbrrow'},main,add); }
  function serRow(r,n){ var d=r[3]||{};
    return h('button',{type:'button',class:'tkbrsk',onclick:function(){ st.ser=[r[1],r[2]]; st.n=PAGE; paint(); var sc=sh&&sh.el&&sh.el.querySelector('.body'); if(sc) sc.scrollTop=0; }},
      h('span',{class:'tkbrt'},h('b',{text:(r[1]+' '+(B.tkEN?B.tkEN(r[2]):r[2])).trim()}),h('small',{text:T('Σειρά','Series')+(d.kind?' · '+(B.tackleKindShort?B.tackleKindShort(d.kind):d.kind):'')})),h('span',{class:'tkbrsn',text:n+' ›'})); }
  function serManual(r){ var d=r[3]||{};
    return h('div',{class:'tkbrrow'},h('button',{type:'button',class:'tkbrsk',onclick:function(){ detail(r); }},h('span',{class:'tkbrt'},h('b',{text:(r[1]+' '+r[2]).trim()}),h('small',{text:T('Σειρά · γράψε μέγεθος/βάρος στη φόρμα','Series · enter size/weight in the form')}))),
      h('button',{type:'button',class:'tkbradd','aria-label':T('Πρόσθεσε ','Add ')+(r[1]+' '+r[2]).trim(),text:'＋',onclick:function(){ keep(); sh.close(); o.pick(r); }})); }
  /* σκέτος αριθμός: ρωτά τι εννοείς (ποτέ αυτόματο φίλτρο) */
  function askEl(P){ if(!P.bare.length||P.se!=null||P.w!=null||P.l!=null) return null; var b=P.bare[P.bare.length-1], v=parseFloat(b), opts=[];
    if(type==='lure'&&v>=1&&v<=5) opts.push(['#'+v.toFixed(1)+' '+T('καλαμαριέρα','squid jig'),'#'+b]);
    opts.push([B.num(v,v%1?1:0)+' g',b+'g']); if(type==='lure') opts.push([B.num(v,v%1?1:0)+' mm',b+'mm']);
    var el=h('div',{class:'chips tkbrask',role:'group','aria-label':T('Τι εννοείς;','Did you mean?')},h('span',{class:'sub',text:T('Εννοείς ','Do you mean ')}));
    opts.forEach(function(x){ el.append(h('button',{type:'button',class:'chip sm',text:x[0],onclick:function(){ var w=st.q.trim().split(/\s+/); w[w.lastIndexOf(b)>=0?w.lastIndexOf(b):w.length-1]=x[1]; qi.value=w.join(' '); st.q=qi.value; st.n=PAGE; paint(); }})); });
    return el; }
  function paint(){ paintChips(); var all=base(), P=parseQ(st.q,type), list=all.filter(function(r){ return !isSer(r); }), sers=type==='lure'&&!st.ser?all.filter(isSer):[]; paintFilt(list);
    if(st.brand){ list=list.filter(function(r){ return bKey(r[1])===st.brand; }); sers=sers.filter(function(r){ return bKey(r[1])===st.brand; }); }
    if(st.bk>=0&&BK[type]){ var K=BK[type], b=K.b[st.bk]; list=list.filter(function(r){ return inB(K.v(r,r[3]||{}),b,K.inc); }); }
    /* όσα έχεις πρώτα (σταθερή σειρά για τα υπόλοιπα) */
    if(o.have){ var hv=list.map(function(r,i){ var x=o.have(r); return [x&&x.n?0:1,i,r]; }); hv.sort(function(a,b){ return a[0]-b[0]||a[1]-b[1]; }); list=hv.map(function(x){ return x[2]; }); }
    var serN={}; if(type==='lure') rows.forEach(function(r){ var d=r[3]; if(d&&d.ser&&!isSer(r)){ var k=r[1]+'|'+d.ser; serN[k]=(serN[k]||0)+1; } });
    var shown={}; list.slice(0,st.n).forEach(function(r){ var d=r[3]; if(d&&d.ser){ var k=r[1]+'|'+d.ser; shown[k]=(shown[k]||0)+1; } });
    sers=sers.filter(function(r){ var k=r[1]+'|'+r[2]; return !(serN[k]&&shown[k]>=serN[k]); }); /* σειρά κρύβεται μόνο όταν φαίνονται όλα τα μέλη της */
    cnt.textContent=list.length?(T('Μοντέλα','Models')+' · '+list.length+(st.cat?' · '+catName(type,st.cat):'')):(sers.length?'':T('Δεν βρέθηκε κάτι. Άλλαξε φίλτρα ή γράψε το όνομα στη φόρμα.','Nothing found. Change the filters or type the name in the form.'));
    serBar.hidden=!st.ser; if(st.ser) serBar.querySelector('b').textContent=st.ser[0]+' '+st.ser[1];
    askBox.replaceChildren(); var ak=askEl(P); if(ak) askBox.append(ak); qx.hidden=!st.q;
    serJ.hidden=!sers.length||!list.length; serJ.textContent=T('Σειρές','Series')+' · '+sers.length+' ›';
    grid.replaceChildren.apply(grid,list.slice(0,st.n).map(card));
    serBox.replaceChildren(); if(sers.length){ serBox.append(h('p',{class:'sub tkbrn tkbrsh',text:T('Σειρές','Series')+' · '+sers.length}));
      sers.slice(0,20).forEach(function(r){ var n=serN[r[1]+'|'+r[2]]||0; serBox.append(n?serRow(r,n):serManual(r)); }); }
    more.hidden=list.length<=st.n; more.textContent=T('Δείξε περισσότερα','Show more')+' ('+(list.length-st.n)+')'; }
  more.addEventListener('click',function(){ st.n+=PAGE; paint(); });
  var qt=null; qi.addEventListener('input',function(){ clearTimeout(qt); qt=setTimeout(function(){ st.q=qi.value; st.n=PAGE; st.ser=null; paint(); },120); });
  function row(lab,val){ return val?h('div',{class:'tkbrr'},h('span',{text:lab}),h('b',{text:val})):null; }
  function detail(r){ var d=r[3]||{}, im=o.img(d), U=B.tkUnits?B.tkUnits.get():{w:'g',d:'kg',l:'m'}, sc=sh&&sh.el&&sh.el.querySelector('.body'); top=sc?sc.scrollTop:0;
    var pic=h('div',{class:'tkbrbig'+(im?' tkbph':' tkbart art')}); if(im) pic.append(h('img',{src:im,alt:''}),h('small',{text:T('Φωτογραφία: ','Photo: ')+o.credit(d)})); else pic.innerHTML=o.art(type,d.kind);
    var W=function(g){ return fmtW(g,U.w); }, ci=cOf.get(r);
    detEl.replaceChildren(
      h('button',{type:'button',class:'btn sm tkbrback',text:'‹ '+T('Πίσω στη λίστα','Back to the list'),onclick:back}),
      pic, h('h3',{class:'h3',text:B.tkEN?B.tkEN((r[1]+' '+r[2]).trim()):(r[1]+' '+r[2]).trim()}), d.model&&d.model!==(r[1]+' '+r[2]).trim()?h('p',{class:'sub',text:B.tkEN?B.tkEN(d.model):d.model}):null,
      h('div',{class:'tkbrrs'},row(T('Κατηγορία','Category'),catName(type,ci)),row(T('Χαρακτηριστικά','Specs'),d.spec?o.spec(d.spec,type):''),
        row(T('Βάρη','Weights'),d.w?d.w.map(W).join(', '):''),row(T('Βάρος δολώματος','Lure weight'),d.lw?W(d.lw[0])+' – '+W(d.lw[1]):''),row('PE',d.pe?B.num(d.pe[0],1)+' – '+B.num(d.pe[1],1):''),
        row('Drag',d.drag?(U.d==='lb'?B.num(d.drag*2.20462,1)+' lb':B.num(d.drag,1)+' kg'):''),row(T('Χωρητικότητα','Capacity'),d.cap?d.cap.map(function(c){ return 'PE '+B.num(c[0],1)+' – '+(U.l==='yd'?Math.round(c[1]*1.09361)+' yd':c[1]+' m'); }).join(', '):''),
        row(T('Μεγέθη','Sizes'),d.sz?d.sz.join(', '):''),row(T('Ποσότητα','Quantity'),d.qty?((type==='line'||type==='leader')?(U.l==='yd'?Math.round(d.qty*1.09361)+' yd':d.qty+' m'):'×'+d.qty):'')),
      h('p',{class:'sub',text:T('Τα στοιχεία είναι από τον κατασκευαστή ή από κατάστημα. Έλεγξέ τα πριν την αποθήκευση.','Details come from the maker or a shop. Check them before saving.')}),
      h('button',{type:'button',class:'btn pri full tkbrok',text:T('Αυτό είναι','This is it'),onclick:function(){ keep(); sh.close(); o.pick(r); }}));
    listEl.hidden=true; detEl.hidden=false; if(sc) sc.scrollTop=0; }
  function back(){ detEl.hidden=true; listEl.hidden=false; var sc=sh&&sh.el&&sh.el.querySelector('.body'); if(sc) sc.scrollTop=top; }
  function keep(){ var sc=sh&&sh.el&&sh.el.querySelector('.body'); LAST[type]={st:Object.assign({},st),top:!detEl.hidden?top:(sc?sc.scrollTop:0)}; }
  if(st.q) qi.value=st.q;
  paint();
  /* tkback (Dinos 2/12): ✕ ή «Πίσω» στις λεπτομέρειες → πίσω στη λίστα (με τα ίδια φίλτρα και την ίδια θέση), όχι στη «Νέα καταχώριση» */
  sh=B.sheet({title:T('Βιβλιοθήκη: ','Library: ')+(o.typeName||''),body:h('div',{},listEl,detEl),stack:true,inner:function(){ if(!detEl.hidden){ back(); return true; } return false; }});
  if(o.resume&&LAST[type]){ var t0=LAST[type].top; setTimeout(function(){ var sc=sh&&sh.el&&sh.el.querySelector('.body'); if(sc) sc.scrollTop=t0; },30); }
  return sh;
}

B.tkBrowse={CATS:CATS,cat:catOf,catName:catName,buckets:BK,inBucket:inB,open:open,parseQ:parseQ,matchQ:matchQ}; /* m-tk-lib: parseQ/matchQ για tests */
})();
