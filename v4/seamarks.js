/* Alkyon 1.14.120 · «Τι σημαίνουν τα ναυτικά σήματα» (Dinos 3/12/2026: «Πώς μπορεί να δει κάποιος τι συμβολίζει;» → «Ναι, προχώρα»).
   Το στρώμα «Ναυτικά σήματα» (OpenSeaMap) είναι έτοιμες εικόνες: πάτημα πάνω τους δεν έδινε πληροφορία. Εδώ:
   1. Υπόμνημα (legend): τα συνηθισμένα σύμβολα με δικά μας σχέδια (στο ύφος του INT 1 / OpenSeaMap) και πώς διαβάζεται ο κωδικός φανού.
      Δουλεύει χωρίς internet. Ανοίγει από το ⓘ δίπλα στο «Ναυτικά σήματα», από το «Υπόμνημα» των στρωμάτων και από κάθε φύλλο σήματος.
   2. Πάτημα στο σύμβολο: με το στρώμα ανοιχτό και ζουμ ≥ 14, τα σήματα της οθόνης έρχονται από το OpenStreetMap (Overpass, ίδιοι server με τα
      λιμάνια στο smart.js), σε κελιά 0,1° που μένουν 30 ημέρες στο κινητό. Πάνω σε κάθε σήμα μπαίνει αόρατος στόχος ~30 px· πάτημα → φύλλο
      «τι είναι» (π.χ. «Ναυάγιο · White Stars», «Αγκυροβόλιο», «Φανός · σταθερό κόκκινο · 2 ν.μ.»). Χωρίς internet: ναυάγια, βράχοι, εμπόδια από το shoals.js.
   Δεν αλλάζει η εμφάνιση του χάρτη, ο βαθμός, τα Καλύτερα σημεία ή η διαδρομή. Πηγή: OpenStreetMap / OpenSeaMap (ODbL). ΟΧΙ για ναυσιπλοΐα. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T;
var MZ=14, CELL=0.1, KEEP=30*86400000, LSK='alkyon-seamarks-c1', MAXC=40;
var OVP=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
var MG='#b4007a';

/* ---------- σχέδια (viewBox 32×32) ---------- */
function sv(x){ return '<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">'+x+'</svg>'; }
function anc(c){ return '<g fill="none" stroke="'+c+'" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="6.5" r="2.5"/><path d="M16 9v17M11 13h10M7 19.5c1.2 4.6 5 7 9 7s7.8-2.4 9-7"/><path d="M5 21.5l2-2.6 2.8 1.4M27 21.5l-2-2.6-2.8 1.4"/></g>'; }
function wl(){ return '<path d="M6 16h20M11 11.5v9M16 11.5v9M21 11.5v9" stroke="#111" stroke-width="2" stroke-linecap="round"/>'; }
function buoy(body,top){ return (top||'')+body+'<path d="M7 27.5h18" stroke="#2a6fb0" stroke-width="1.6" stroke-linecap="round"/>'; }
function pil(bands){ /* κολόνα σημαδούρας: bands = [χρώμα,…] από πάνω προς τα κάτω, ύψος 9–26 */ var n=bands.length, hh=17/n, s='';
  bands.forEach(function(c,i){ s+='<rect x="12" y="'+(9+i*hh).toFixed(2)+'" width="8" height="'+(hh+0.2).toFixed(2)+'" fill="'+c+'"/>'; });
  return s+'<rect x="12" y="9" width="8" height="17" fill="none" stroke="#111" stroke-width="1"/><path d="M16 9V7" stroke="#111" stroke-width="1.2"/>'; }
function cones(a,b){ /* κορυφή καρδινάλιας: a,b = 'u' (πάνω) ή 'd' (κάτω), πάνω κώνος πρώτος */
  function c(d,y){ return d==='u'?'<path d="M16 '+y+'l3 4.2h-6z" fill="#111"/>':'<path d="M13 '+y+'h6l-3 4.2z" fill="#111"/>'; }
  return c(a,0.6)+c(b,5.2).replace(/l3 4.2h-6z/,'l3 4.2h-6z'); }
var Y='#ffd21f', K='#111', R='#e2231a', G='#18a046', W='#fff';
var ICON={
  anch:sv(anc(MG)),
  noanch:sv(anc(MG)+'<path d="M5 27L27 5" stroke="'+MG+'" stroke-width="2.4" stroke-linecap="round"/>'),
  wreckd:sv('<circle cx="16" cy="16" r="12.5" fill="#9cc8f0" stroke="#4d86bf" stroke-width="1.4" stroke-dasharray="2.2 1.8"/>'+wl()),
  wreck:sv(wl()),
  hull:sv('<path d="M4 17h24l-4.5 6.5H8.5z" fill="#222"/><path d="M13 17v-6h5v6M15.5 11V7" stroke="#222" stroke-width="1.8" fill="none"/><path d="M3 24.5h26" stroke="#2a6fb0" stroke-width="1.5" stroke-linecap="round"/>'),
  rock:sv('<path d="M16 8v16M8 16h16" stroke="#111" stroke-width="2" stroke-linecap="round"/><circle cx="11" cy="11" r="1.4"/><circle cx="21" cy="11" r="1.4"/><circle cx="11" cy="21" r="1.4"/><circle cx="21" cy="21" r="1.4"/>'),
  awash:sv('<path d="M16 7v18M7 16h18M10 10l12 12M22 10L10 22" stroke="#111" stroke-width="2" stroke-linecap="round"/>'),
  obst:sv('<circle cx="16" cy="16" r="12.5" fill="#9cc8f0" stroke="#4d86bf" stroke-width="1.4" stroke-dasharray="2.2 1.8"/><text x="16" y="19" text-anchor="middle" font-size="8.5" font-family="sans-serif" font-style="italic" fill="#111">Obstn</text>'),
  port:sv(buoy('<rect x="11" y="10" width="10" height="16" rx="1" fill="'+R+'" stroke="#111" stroke-width="1"/>','<rect x="13.5" y="4" width="5" height="4.5" fill="'+R+'" stroke="#111" stroke-width=".8"/>')),
  stbd:sv(buoy('<path d="M16 9.5l6 16.5H10z" fill="'+G+'" stroke="#111" stroke-width="1"/>','<path d="M16 3l3 4.5h-6z" fill="'+G+'" stroke="#111" stroke-width=".8"/>')),
  cn:sv(buoy(pil([K,Y]),cones('u','u'))),
  cs:sv(buoy(pil([Y,K]),cones('d','d'))),
  ce:sv(buoy(pil([K,Y,K]),cones('u','d'))),
  cw:sv(buoy(pil([Y,K,Y]),cones('d','u'))),
  isol:sv(buoy(pil([K,R,K]),'<circle cx="16" cy="2.6" r="2" fill="#111"/><circle cx="16" cy="6.6" r="2" fill="#111"/>')),
  safe:sv(buoy('<rect x="12" y="9" width="8" height="17" fill="'+W+'"/><rect x="12" y="9" width="2.7" height="17" fill="'+R+'"/><rect x="17.3" y="9" width="2.7" height="17" fill="'+R+'"/><rect x="12" y="9" width="8" height="17" fill="none" stroke="#111" stroke-width="1"/>','<circle cx="16" cy="5" r="2.6" fill="'+R+'" stroke="#111" stroke-width=".7"/>')),
  spec:sv(buoy(pil([Y]),'<path d="M13.4 2.4l5.2 5.2M18.6 2.4l-5.2 5.2" stroke="'+Y+'" stroke-width="2.3" stroke-linecap="round"/><path d="M13.4 2.4l5.2 5.2M18.6 2.4l-5.2 5.2" stroke="#111" stroke-width=".6" stroke-linecap="round"/>')),
  lr:sv('<path d="M9 25Q12 12 25 5Q21 18 9 25z" fill="'+R+'" stroke="#111" stroke-width=".7"/><circle cx="9" cy="25" r="2.2" fill="#111"/>'),
  lg:sv('<path d="M9 25Q12 12 25 5Q21 18 9 25z" fill="'+G+'" stroke="#111" stroke-width=".7"/><circle cx="9" cy="25" r="2.2" fill="#111"/>'),
  lw:sv('<path d="M9 25Q12 12 25 5Q21 18 9 25z" fill="#ffd84a" stroke="#111" stroke-width=".7"/><circle cx="9" cy="25" r="2.2" fill="#111"/>'),
  lead:sv('<path d="M5 28L27 4" stroke="#111" stroke-width="1.5"/><text x="21" y="22" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#111" transform="rotate(-47 21 22)">321°</text>'),
  cable:sv('<path d="M3 16c3-5 5-5 7.3 0s4.4 5 6.7 0 4.4-5 6.7 0 4 5 5.3 2" fill="none" stroke="'+MG+'" stroke-width="2" stroke-linecap="round"/>'),
  pipe:sv('<path d="M3 16h26" stroke="'+MG+'" stroke-width="2" stroke-dasharray="5 3"/><circle cx="8" cy="16" r="2.3" fill="none" stroke="'+MG+'" stroke-width="1.6"/><circle cx="24" cy="16" r="2.3" fill="none" stroke="'+MG+'" stroke-width="1.6"/>'),
  farm:sv('<rect x="4" y="7" width="24" height="18" fill="none" stroke="'+MG+'" stroke-width="1.7" stroke-dasharray="3.5 2.5"/><path d="M9 16c3-4 8-4 11 0-3 4-8 4-11 0zM20 16l4-3v6z" fill="'+MG+'"/>'),
  restr:sv('<path d="M3 16h26" stroke="'+MG+'" stroke-width="1.8" stroke-dasharray="6 3"/><path d="M10 16v6M7 22h6M22 16v6M19 22h6" stroke="'+MG+'" stroke-width="1.6"/>'),
  harb:sv('<circle cx="16" cy="16" r="13" fill="#fff" stroke="#16506e" stroke-width="2"/><g transform="translate(5.6 5.6) scale(.65)">'+anc('#16506e')+'</g>')
};

/* ---------- υπόμνημα ---------- */
/* [εικονίδιο, τίτλος ΕΛ, τίτλος EN, εξήγηση ΕΛ, εξήγηση EN] */
var LEG=[
 [T('Άγκυρα και κίνδυνοι','Anchoring and dangers'),[
  ['anch','Αγκυροβόλιο','Anchorage','Σημείο ή περιοχή όπου προτείνεται ή επιτρέπεται να ρίξεις άγκυρα.','A spot or area where anchoring is recommended or allowed.'],
  ['noanch','Απαγορεύεται η άγκυρα','No anchoring','Μη ρίχνεις άγκυρα (π.χ. καλώδια, αγωγοί, προστατευόμενος βυθός).','Do not anchor here (e.g. cables, pipelines, protected seabed).'],
  ['wreckd','Επικίνδυνο ναυάγιο','Dangerous wreck','Ναυάγιο κοντά στην επιφάνεια ή με άγνωστο βάθος. Το μπλε φόντο = κίνδυνος για τη βάρκα. Αγκίστρια και δίχτυα πιάνονται εύκολα.','Wreck near the surface or of unknown depth. Blue tint = danger to boats. Hooks and nets snag easily.'],
  ['wreck','Ναυάγιο (όχι επικίνδυνο)','Wreck (not dangerous)','Βαθύ ναυάγιο, χωρίς κίνδυνο για τη ναυσιπλοΐα. Συχνά μαζεύει ψάρια.','Deep wreck, no danger to navigation. Often holds fish.'],
  ['hull','Ναυάγιο που φαίνεται','Wreck showing hull','Μέρος του σκάφους είναι πάνω από το νερό.','Part of the hull is above water.'],
  ['rock','Βράχος κάτω από το νερό','Underwater rock','Βράχος που δεν φαίνεται. Αν γράφει νούμερο, είναι το βάθος πάνω του.','Rock you cannot see. A number next to it is the depth over it.'],
  ['awash','Βράχος στην επιφάνεια','Rock awash','Βράχος περίπου στο ύψος του νερού: φαίνεται μόνο όταν έχει κύμα.','Rock at about water level: visible only in waves.'],
  ['obst','Εμπόδιο','Obstruction','Κάτι στον βυθό (μπάζα, άγκυρα, παλιά κατασκευή). Προσοχή στα εργαλεία.','Something on the seabed (debris, anchor, old structure). Mind your gear.']]],
 [T('Σημαδούρες (IALA A: Ευρώπη, Μεσόγειος, Αφρική, Ασία, Ωκεανία)','Buoys (IALA A: Europe, Mediterranean, Africa, Asia, Oceania)'),[
  ['port','Κόκκινη πλευρική','Red lateral','Μπαίνοντας σε λιμάνι ή κανάλι την αφήνεις αριστερά σου. (Στην Αμερική, Ιαπωνία, Κορέα, Φιλιππίνες, IALA B: δεξιά.)','Entering a harbour or channel, keep it on your left. (In the Americas, Japan, Korea, Philippines, IALA B: on your right.)'],
  ['stbd','Πράσινη πλευρική','Green lateral','Μπαίνοντας σε λιμάνι ή κανάλι την αφήνεις δεξιά σου. (Στο IALA B: αριστερά.)','Entering a harbour or channel, keep it on your right. (In IALA B: on your left.)'],
  ['cn','Καρδινάλια βόρεια','North cardinal','Τα ασφαλή νερά είναι βόρεια της σημαδούρας: πέρνα από τη βόρεια πλευρά της. Κορυφή: δύο κώνοι προς τα πάνω.','Safe water lies to the north: pass on its north side. Top: two cones pointing up.'],
  ['ce','Καρδινάλια ανατολική','East cardinal','Πέρνα από την ανατολική πλευρά. Κορυφή: κώνοι με τις βάσεις μαζί.','Pass on its east side. Top: cones base to base.'],
  ['cs','Καρδινάλια νότια','South cardinal','Πέρνα από τη νότια πλευρά. Κορυφή: δύο κώνοι προς τα κάτω.','Pass on its south side. Top: two cones pointing down.'],
  ['cw','Καρδινάλια δυτική','West cardinal','Πέρνα από τη δυτική πλευρά. Κορυφή: κώνοι με τις μύτες μαζί.','Pass on its west side. Top: cones point to point.'],
  ['isol','Μεμονωμένος κίνδυνος','Isolated danger','Μικρός κίνδυνος ακριβώς από κάτω (βράχος, ναυάγιο), με ασφαλή νερά γύρω. Μην πας πάνω του.','A small danger right underneath (rock, wreck) with safe water around. Keep off it.'],
  ['safe','Ασφαλή νερά','Safe water','Ασφαλή νερά γύρω της. Συνήθως στην αρχή ή στη μέση ενός καναλιού.','Safe water all around. Usually marks a channel entrance or its middle.'],
  ['spec','Ειδικός σκοπός (κίτρινη)','Special purpose (yellow)','Δεν είναι για πλοήγηση: ιχθυοκαλλιέργεια, ζώνη λουομένων, καλώδια, αγώνες, επιστημονικά όργανα. Διάβασε τι είναι πριν πλησιάσεις.','Not a navigation mark: fish farm, bathing zone, cables, races, research gear. Check what it is before going close.']]],
 [T('Φάροι, γραμμές, περιοχές','Lights, lines, areas'),[
  ['lr','Φανός κόκκινος','Red light','Η «σταγόνα» δείχνει φανό. Το χρώμα είναι το χρώμα του φωτός. Η μαύρη κουκκίδα είναι η θέση του.','The “teardrop” marks a light. Its colour is the colour of the light. The black dot is where it stands.'],
  ['lg','Φανός πράσινος','Green light','Όπως ο κόκκινος, με πράσινο φως.','Like the red one, with a green light.'],
  ['lw','Φανός λευκός','White light','Το λευκό φως σχεδιάζεται κίτρινο. Οι μεγάλοι φάροι είναι λευκοί.','White light is drawn yellow. Major lighthouses are white.'],
  ['lead','Γραμμή οδηγίας','Leading line','Πορεία για ασφαλή είσοδο σε λιμάνι. Ο αριθμός είναι η πορεία σε μοίρες (π.χ. 321,5°).','A course for a safe harbour entrance. The number is the course in degrees (e.g. 321.5°).'],
  ['harb','Λιμάνι, ράμπα (Alkyon)','Port, ramp (Alkyon)','Ο λευκός κύκλος με άγκυρα δεν είναι ναυτικό σήμα: είναι το στρώμα «Λιμάνια» της εφαρμογής. Πάτα τον για λιμάνι αναχώρησης και σημειώσεις.','The white circle with an anchor is not a sea mark: it is the app’s “Ports” layer. Tap it to set your home port or add notes.'],
  ['cable','Υποβρύχιο καλώδιο','Submarine cable','Καλώδιο στον βυθό: όχι άγκυρα, όχι συρτή βυθού.','Cable on the seabed: no anchoring, no bottom trolling.'],
  ['pipe','Υποβρύχιος αγωγός','Submarine pipeline','Αγωγός στον βυθό (νερό, καύσιμα, λύματα): όχι άγκυρα.','Pipeline on the seabed (water, fuel, sewage): no anchoring.'],
  ['farm','Ιχθυοκαλλιέργεια','Fish farm','Κλουβιά με σχοινιά και άγκυρες γύρω. Συνήθως απαγορεύεται το ψάρεμα κοντά. Δες τους τοπικούς κανόνες.','Cages with ropes and anchors around. Fishing close to them is usually prohibited. Check local rules.'],
  ['restr','Περιοχή περιορισμών','Restricted area','Ισχύουν κανόνες (π.χ. όχι άγκυρα, όχι ψάρεμα, όχι είσοδος). Πάτα το σύμβολο για λεπτομέρειες, και δες το στρώμα «Περιορισμοί».','Rules apply (e.g. no anchoring, no fishing, no entry). Tap the symbol for details and see the “Restrictions” layer.']]]
];
var LIGHT=[['F',T('σταθερό φως','fixed light')],['Fl',T('αναλαμπή (λιγότερο φως από σκοτάδι)','flashing (less light than dark)')],['LFl',T('μακριά αναλαμπή (≥ 2″)','long flash (≥ 2 s)')],
  ['Fl(2)',T('ομάδες των 2 αναλαμπών','groups of 2 flashes')],['Q',T('γρήγορο (~60 το λεπτό)','quick (~60 a minute)')],['VQ',T('πολύ γρήγορο (~120 το λεπτό)','very quick (~120 a minute)')],
  ['Oc',T('με διακοπές (περισσότερο φως από σκοτάδι)','occulting (more light than dark)')],['Iso',T('ίσο φως και σκοτάδι','isophase (equal light and dark)')],['Mo(A)',T('γράμμα Μορς','Morse letter')],
  ['R G W Y',T('κόκκινο, πράσινο, λευκό, κίτρινο','red, green, white, yellow')],['5s',T('η σειρά επαναλαμβάνεται κάθε 5″','the sequence repeats every 5 s')],
  ['8m',T('ύψος του φωτός πάνω από τη θάλασσα','height of the light above the sea')],['2M',T('φαίνεται από 2 ναυτικά μίλια','visible from 2 nautical miles')]];
var NOTNAV=T('Πηγή: OpenSeaMap / OpenStreetMap (ODbL), από εθελοντές: μπορεί να λείπουν ή να είναι παλιά. Όχι για ναυσιπλοΐα: χρησιμοποίησε επίσημους ναυτικούς χάρτες.',
  'Source: OpenSeaMap / OpenStreetMap (ODbL), by volunteers: marks may be missing or out of date. Not for navigation: use official nautical charts.');
function legend(){
  var body=h('div',{class:'smleg'});
  body.append(h('p',{class:'sub',text:T('Τα σύμβολα του στρώματος «Ναυτικά σήματα». Με ζουμ κοντά, πάτα ένα σύμβολο στον χάρτη για να δεις τι είναι.','The symbols of the “Sea marks” layer. Zoomed in, tap a symbol on the map to see what it is.')}));
  LEG.forEach(function(g){ body.append(h('h3',{class:'lyh',text:g[0]}));
    var l=h('div',{class:'smrows'}); g[1].forEach(function(r){ l.append(h('div',{class:'smrow','data-sm':r[0]},h('span',{class:'smi',html:ICON[r[0]]}),h('span',{class:'smt'},h('b',{text:B.EN?r[2]:r[1]}),h('small',{text:B.EN?r[4]:r[3]})))); }); body.append(l); });
  body.append(h('h3',{class:'lyh',text:T('Κωδικός φανού','Light code')}),
    h('p',{class:'sub',text:T('Δίπλα στον φανό γράφει πώς αναβοσβήνει. Παράδειγμα: F.R.8m2M = σταθερό κόκκινο, 8 m πάνω από τη θάλασσα, φαίνεται από 2 ναυτικά μίλια. Fl(2)G.5s = δύο πράσινες αναλαμπές κάθε 5″.','Next to a light it says how it flashes. Example: F.R.8m2M = fixed red, 8 m above the sea, visible from 2 nautical miles. Fl(2)G.5s = two green flashes every 5 s.')}));
  var tb=h('div',{class:'smcode'}); LIGHT.forEach(function(x){ tb.append(h('b',{text:x[0]}),h('span',{text:x[1]})); }); body.append(tb);
  body.append(h('p',{class:'foot',text:NOTNAV}));
  return B.sheet({title:T('Τι σημαίνουν τα σύμβολα','What the symbols mean'),body:body});
}

/* ---------- τι είναι ένα σήμα (από τα tags του OpenStreetMap) ---------- */
var TY={anchorage:['Αγκυροβόλιο','Anchorage','anch'],anchor_berth:['Θέση αγκυροβολίας','Anchor berth','anch'],mooring:['Πρόσδεση','Mooring',null],
  wreck:['Ναυάγιο','Wreck','wreck'],rock:['Βράχος','Rock','rock'],obstruction:['Εμπόδιο','Obstruction','obst'],
  buoy_lateral:['Πλευρική σημαδούρα','Lateral buoy',null],beacon_lateral:['Πλευρικό σήμα','Lateral beacon',null],
  buoy_cardinal:['Καρδινάλια σημαδούρα','Cardinal buoy',null],beacon_cardinal:['Καρδινάλιο σήμα','Cardinal beacon',null],
  buoy_isolated_danger:['Σημαδούρα μεμονωμένου κινδύνου','Isolated danger buoy','isol'],beacon_isolated_danger:['Σήμα μεμονωμένου κινδύνου','Isolated danger beacon','isol'],
  buoy_safe_water:['Σημαδούρα ασφαλών νερών','Safe water buoy','safe'],beacon_safe_water:['Σήμα ασφαλών νερών','Safe water beacon','safe'],
  buoy_special_purpose:['Σημαδούρα ειδικού σκοπού','Special purpose buoy','spec'],beacon_special_purpose:['Σήμα ειδικού σκοπού','Special purpose beacon','spec'],
  light_major:['Φάρος','Lighthouse','lw'],light_minor:['Φανός','Light','lw'],light:['Φανός','Light','lw'],light_vessel:['Φαρόπλοιο','Light vessel','lw'],light_float:['Πλωτός φανός','Light float','lw'],
  harbour:['Λιμάνι','Harbour','harb'],small_craft_facility:['Εξυπηρέτηση σκαφών','Small craft facility','harb'],harbour_basin:['Λεκάνη λιμανιού','Harbour basin','harb'],
  landmark:['Ορόσημο','Landmark',null],pile:['Πάσσαλος','Pile',null],platform:['Πλατφόρμα','Platform',null],marine_farm:['Ιχθυοκαλλιέργεια','Fish farm','farm'],
  restricted_area:['Περιοχή περιορισμών','Restricted area','restr'],cable_submarine:['Υποβρύχιο καλώδιο','Submarine cable','cable'],pipeline_submarine:['Υποβρύχιος αγωγός','Submarine pipeline','pipe'],
  navigation_line:['Γραμμή οδηγίας','Leading line','lead'],recommended_track:['Συνιστώμενη πορεία','Recommended track','lead'],fog_signal:['Σήμα ομίχλης','Fog signal',null],
  signal_station_traffic:['Σταθμός σημάτων','Signal station',null],signal_station_warning:['Σταθμός προειδοποίησης','Warning station',null],notice:['Πινακίδα','Notice board',null],
  berth:['Θέση πρόσδεσης','Berth',null],mooring_buoy:['Σημαδούρα πρόσδεσης','Mooring buoy',null],seaplane_landing_area:['Περιοχή υδροπλάνων','Seaplane area',null]};
var CHR={F:['σταθερό','fixed'],Fl:['αναλαμπές','flashing'],LFl:['μακριές αναλαμπές','long flashes'],Q:['γρήγορο','quick'],VQ:['πολύ γρήγορο','very quick'],UQ:['πάρα πολύ γρήγορο','ultra quick'],
  Oc:['με διακοπές','occulting'],Iso:['ίσο φως και σκοτάδι','isophase'],Mo:['Μορς','Morse'],Al:['εναλλασσόμενο','alternating'],FFl:['σταθερό με αναλαμπές','fixed and flashing'],IQ:['γρήγορο με διακοπή','interrupted quick'],IVQ:['πολύ γρήγορο με διακοπή','interrupted very quick']};
var COL={red:['R','κόκκινο','red'],green:['G','πράσινο','green'],white:['W','λευκό','white'],yellow:['Y','κίτρινο','yellow'],blue:['Bu','μπλε','blue'],orange:['Or','πορτοκαλί','orange'],violet:['Vi','μωβ','violet']};
var CAT={port:['κόκκινη: την αφήνεις αριστερά μπαίνοντας','red: keep it on your left when entering'],starboard:['πράσινη: την αφήνεις δεξιά μπαίνοντας','green: keep it on your right when entering'],
  preferred_channel_port:['προτιμώμενο κανάλι δεξιά','preferred channel to starboard'],preferred_channel_starboard:['προτιμώμενο κανάλι αριστερά','preferred channel to port'],
  north:['βόρεια: πέρνα από τη βόρεια πλευρά','north: pass on its north side'],east:['ανατολική: πέρνα από την ανατολική πλευρά','east: pass on its east side'],
  south:['νότια: πέρνα από τη νότια πλευρά','south: pass on its south side'],west:['δυτική: πέρνα από τη δυτική πλευρά','west: pass on its west side'],
  dangerous_wreck:['επικίνδυνο για τη ναυσιπλοΐα','dangerous to navigation'],non_dangerous_wreck:['όχι επικίνδυνο','not dangerous'],distributed_remains:['σκόρπια κομμάτια','scattered remains'],
  mast_showing:['φαίνεται το κατάρτι','mast showing'],hull_showing:['φαίνεται το σκαρί','hull showing'],
  no_anchoring:['όχι άγκυρα','no anchoring'],no_fishing:['όχι ψάρεμα','no fishing'],no_trawling:['όχι τράτα','no trawling'],no_entry:['όχι είσοδος','no entry'],
  restricted_fishing:['περιορισμοί στο ψάρεμα','fishing restricted'],no_diving:['όχι κατάδυση','no diving'],no_wake:['χωρίς κυματισμό (αργά)','no wake'],speed_restricted:['όριο ταχύτητας','speed limit'],
  fish:['ψάρια','fish'],shellfish:['οστρακοειδή','shellfish'],seaweed:['φύκια','seaweed'],
  awash:['στο ύψος του νερού','awash'],covers:['σκεπάζεται από το νερό','covers and uncovers'],submerged:['πάντα κάτω από το νερό','always submerged'],dry:['πάντα στεγνός','always dry'],always_dry:['πάντα στεγνός','always dry']};
function tg(t,k){ return t['seamark:'+k]; }
function num(v){ var m=String(v||'').match(/-?\d+(?:[.,]\d+)?/); return m?Math.abs(parseFloat(m[0].replace(',','.'))):null; }
function nf(x){ return B.num?B.num(x,x%1?1:0):String(x); }
/* κωδικός και περιγραφή φανού από seamark:light:* (ή seamark:light:1:* σε φανούς με τομείς) */
function light(t){ var P=null; ['light:','light:1:'].some(function(p){ if(tg(t,p+'character')||tg(t,p+'colour')){ P=p; return true; } return false; });
  if(!P) return null; var g=function(k){ return tg(t,P+k); };
  var ch=String(g('character')||''), grp=String(g('group')||''), cols=String(g('colour')||'').split(/[;,]/).map(function(s){ return s.trim(); }).filter(Boolean),
    per=num(g('period')), hgt=num(g('height')), rng=num(g('range')), base=ch.replace(/\(.*$/,'');
  /* διεθνής μορφή (με τελεία, όχι κόμμα): F.R.8m2M · Fl(2)G.5s8m3M · Q(6)+LFl.15s */
  var code=ch?ch+(grp&&ch.indexOf('(')<0?'('+grp+')':''):'', hr=(hgt!=null?hgt+'m':'')+(rng!=null?rng+'M':'');
  if(cols.length) code+=(code&&!/\)$/.test(code)?'.':'')+cols.map(function(c){ return (COL[c]||[c])[0]; }).join('');
  if(per!=null) code+='.'+per+'s'+hr; else if(hr) code+=(code?'.':'')+hr;
  var w=[]; if(CHR[base]) w.push((B.EN?CHR[base][1]:CHR[base][0])+(grp?T(' σε ομάδες των ',' in groups of ')+grp:''));
  if(cols.length) w.push(cols.map(function(c){ return COL[c]?(B.EN?COL[c][2]:COL[c][1]):c; }).join(T(', ',', ')));
  if(per!=null) w.push(T('κάθε ','every ')+nf(per)+(B.EN?' s':'″'));
  if(hgt!=null) w.push(T('ύψος ','height ')+nf(hgt)+' m');
  if(rng!=null) w.push(T('φαίνεται από ','visible from ')+nf(rng)+T(' ν.μ.',' nm'));
  var sect=0; for(var i=1;i<=24;i++) if(tg(t,'light:'+i+':colour')) sect=i;
  return {code:code,words:w.join(' · '),sectors:sect>1?sect:0,col:cols[0]||''}; }
function ialaB(lat,lon){ return lon<-30||(lat>20&&lat<46&&lon>122&&lon<146)||(lat>4&&lat<21.5&&lon>116&&lon<127.5); }
/* περιγραφή ενός σήματος: {type, title, kind (εικονίδιο), rows:[[ετικέτα, τιμή]], note} */
function describe(t,lat,lon){ t=t||{}; var ty=t['seamark:type']||'', d=TY[ty], nm=t['seamark:name']||t['name:'+(B.EN?'en':'el')]||t.name||'';
  var rows=[], kind=d?d[2]:null, note='';
  var cat=tg(t,ty+':category')||tg(t,ty+':restriction')||tg(t,'restricted_area:restriction')||'';
  var catW=String(cat).split(/[;,]/).map(function(c){ c=c.trim(); return CAT[c]?(B.EN?CAT[c][1]:CAT[c][0]):c.replace(/_/g,' '); }).filter(Boolean).join(', ');
  if(/^(buoy|beacon)_lateral$/.test(ty)){ var sys=String(tg(t,ty+':system')||''), bsys=sys?/iala-b/i.test(sys):ialaB(lat,lon), c0=String(cat).split(';')[0];
    kind=c0==='starboard'?(bsys?'port':'stbd'):c0==='port'?(bsys?'stbd':'port'):null;
    if(c0==='port') catW=bsys?T('πράσινη (IALA B): την αφήνεις αριστερά μπαίνοντας','green (IALA B): keep it on your left when entering'):(B.EN?CAT.port[1]:CAT.port[0]);
    if(c0==='starboard') catW=bsys?T('κόκκινη (IALA B): την αφήνεις δεξιά μπαίνοντας','red (IALA B): keep it on your right when entering'):(B.EN?CAT.starboard[1]:CAT.starboard[0]); }
  if(/^(buoy|beacon)_cardinal$/.test(ty)){ var cc=String(cat).split(';')[0]; kind={north:'cn',east:'ce',south:'cs',west:'cw'}[cc]||null; }
  if(ty==='wreck'){ var wc=String(tg(t,'wreck:category')||''); kind=/hull_showing|mast_showing/.test(wc)?'hull':/non_dangerous/.test(wc)?'wreck':'wreckd'; }
  if(ty==='rock'){ var wlv=String(tg(t,'rock:water_level')||''); if(wlv==='awash'||wlv==='covers') kind='awash'; if(wlv) catW=(catW?catW+', ':'')+(CAT[wlv]?(B.EN?CAT[wlv][1]:CAT[wlv][0]):wlv); }
  if(ty==='restricted_area'&&/no_anchoring/.test(cat)) kind='noanch';
  if(catW) rows.push([T('Τι σημαίνει','Meaning'),catW]);
  var col=tg(t,ty+':colour'); if(col) rows.push([T('Χρώμα','Colour'),String(col).split(/[;,]/).map(function(c){ c=c.trim(); return COL[c]?(B.EN?COL[c][2]:COL[c][1]):c; }).join(', ')]);
  var dep=null; ['wreck:value_of_sounding','rock:value_of_sounding','obstruction:value_of_sounding','sounding'].some(function(k){ var v=num(tg(t,k)); if(v!=null){ dep=v; return true; } return false; }); if(dep==null) dep=num(t.depth);
  if(dep!=null&&dep<2000) rows.push([T('Βάθος','Depth'),'~'+(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(dep):nf(dep)+' m')]);
  var li=light(t); if(li){ if(!d||!/^light/.test(ty)) rows.push([T('Φανός','Light'),li.code]); else rows.unshift([T('Κωδικός','Code'),li.code]);
    if(li.words) rows.push([T('Δηλαδή','That is'),li.words]); if(li.sectors) rows.push([T('Τομείς','Sectors'),li.sectors+T(' τομείς με διαφορετικό χρώμα: το χρώμα δείχνει από πού έρχεσαι',' sectors of different colour: the colour tells you where you are coming from')]);
    if(/^light/.test(ty)||!kind) kind=li.col==='red'?'lr':li.col==='green'?'lg':'lw'; }
  var orient=num(tg(t,'navigation_line:orientation')||tg(t,'recommended_track:orientation')); if(orient!=null) rows.push([T('Πορεία','Course'),nf(orient)+'°']);
  var inf=t['seamark:information']||t.description||''; if(inf) rows.push([T('Πληροφορία','Information'),String(inf).slice(0,200)]);
  if(ty==='wreck') note=T('Τα ναυάγια μαζεύουν ψάρια, αλλά πιάνονται αγκίστρια και δίχτυα. Μερικά προστατεύονται: δες τους τοπικούς κανόνες.','Wrecks hold fish, but hooks and nets snag. Some are protected: check local rules.');
  else if(ty==='anchorage') note=(B.habitat&&B.habitat.ok&&!B.habitat.ok())?T('Πριν ρίξεις άγκυρα, έλεγξε τον βυθό: σε λιβάδι ποσειδωνίας μη ρίχνεις.','Before anchoring, check the seabed: avoid Posidonia meadows.'):T('Πριν ρίξεις άγκυρα, έλεγξε τον βυθό: σε λιβάδι ποσειδωνίας μη ρίχνεις (στρώμα «Βιότοπος βυθού»).','Before anchoring, check the seabed: avoid Posidonia meadows (“Seabed habitat” layer).');   /* hab-admin */
  else if(ty==='marine_farm') note=T('Κράτα απόσταση: σχοινιά και άγκυρες απλώνονται γύρω από τα κλουβιά.','Keep clear: ropes and anchors spread around the cages.');
  else if(/^(buoy|beacon)_special_purpose$/.test(ty)) note=T('Κίτρινο σήμα: δεν είναι για πλοήγηση. Δες τι σημαίνει πριν πλησιάσεις.','Yellow mark: not for navigation. Check what it means before going close.');
  var lab=d?(B.EN?d[1]:d[0]):(ty?ty.replace(/_/g,' '):T('Ναυτικό σήμα','Sea mark'));
  return {type:ty,label:lab,name:nm,title:nm?lab+' · '+nm:lab,kind:kind,rows:rows,note:note}; }
function info(m){ var D=describe(m.tg,m.lat,m.lon), body=h('div',{class:'bform smsh'});
  body.append(h('div',{class:'smhd'},D.kind&&ICON[D.kind]?h('span',{class:'smi',html:ICON[D.kind]}):null,h('span',{class:'smt'},h('small',{text:D.kind&&ICON[D.kind]?T('Έτσι σχεδιάζεται στον ναυτικό χάρτη (περίπου).','How it looks on the chart (roughly).'):''}))));
  if(D.rows.length){ var tb=h('div',{class:'smkv'}); D.rows.forEach(function(r){ tb.append(h('span',{text:r[0]}),h('b',{text:r[1]})); }); body.append(tb); }
  if(D.note) body.append(h('p',{class:'sub',text:D.note}));
  if(m.off) body.append(h('p',{class:'sub',text:T('Χωρίς σύνδεση: από τα αποθηκευμένα ναυάγια και βράχους.','Offline: from the saved wrecks and rocks.')}));
  body.append(h('button',{type:'button',class:'linkbtn',text:T('Τι σημαίνουν τα σύμβολα ›','What the symbols mean ›'),onclick:function(){ legend(); }}),h('p',{class:'foot',text:NOTNAV}));
  return B.sheet({title:D.title,body:body}); }

/* ---------- δεδομένα: Overpass σε κελιά 0,1°, χωρίς δίκτυο shoals.js ---------- */
var mem={}, busy=false, map=null, grp=null, mt=0;
var KEEPTY=/^(anchorage|anchor_berth|mooring|wreck|rock|obstruction|(buoy|beacon)_(lateral|cardinal|isolated_danger|safe_water|special_purpose)|light(_major|_minor|_vessel|_float)?|harbour|small_craft_facility|landmark|pile|platform|marine_farm|restricted_area|fog_signal|signal_station_\w+|notice|berth|navigation_line|recommended_track)$/;
function ck(i,j){ return i+'_'+j; }
function lsGet(){ try{ return JSON.parse(localStorage.getItem(LSK)||'{}')||{}; }catch(e){ return {}; } }
function lsPut(o){ try{ var ks=Object.keys(o).sort(function(a,b){ return o[b].t-o[a].t; }); var out={}; ks.slice(0,MAXC).forEach(function(k){ out[k]=o[k]; }); localStorage.setItem(LSK,JSON.stringify(out)); }catch(e){} }
function cell(k){ if(mem[k]) return mem[k]; var c=lsGet()[k]; if(c&&Date.now()-c.t<KEEP){ mem[k]=c; return c; } return null; }
/* μικραίνει ένα στοιχείο του Overpass: [lat, lon, tags (μόνο seamark:*, name)] */
function slim(e){ var la=e.lat!=null?e.lat:(e.center&&e.center.lat), lo=e.lon!=null?e.lon:(e.center&&e.center.lon), t=e.tags||{}; if(la==null||lo==null||!KEEPTY.test(t['seamark:type']||'')) return null;
  var o={}; Object.keys(t).forEach(function(k){ if(/^seamark:/.test(k)||k==='name'||k==='name:el'||k==='name:en'||k==='depth') o[k]=String(t[k]).slice(0,160); }); return [+la.toFixed(6),+lo.toFixed(6),o]; }
function query(s,w,n,e){ var bb='('+s.toFixed(3)+','+w.toFixed(3)+','+n.toFixed(3)+','+e.toFixed(3)+')';
  var q='[out:json][timeout:20];(node["seamark:type"]'+bb+';way["seamark:type"~"^(wreck|rock|obstruction|anchorage|anchor_berth|harbour|small_craft_facility|marine_farm|restricted_area|platform)$"]'+bb+';);out center tags 1500;';
  function ask(i){ if(i>=OVP.length) return Promise.reject(new Error('net')); var ctl=window.AbortController?new AbortController():null, tm=setTimeout(function(){ if(ctl) ctl.abort(); },12000);
    return fetch(OVP[i],{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl?ctl.signal:undefined})
      .then(function(r){ clearTimeout(tm); if(!r.ok) throw 0; return r.json(); }).catch(function(){ clearTimeout(tm); return ask(i+1); }); }
  return ask(0); }
/* φορτώνει τα κελιά που λείπουν μέσα στο b (ένα αίτημα για όλα), τα μοιράζει ανά κελί και τα κρατά */
function fill(b){ var i0=Math.floor(b.s/CELL), i1=Math.floor(b.n/CELL), j0=Math.floor(b.w/CELL), j1=Math.floor(b.e/CELL), miss=[];
  for(var i=i0;i<=i1;i++) for(var j=j0;j<=j1;j++) if(!cell(ck(i,j))) miss.push([i,j]);
  if(!miss.length) return Promise.resolve(true);
  if(miss.length>12||busy||navigator.onLine===false) return Promise.resolve(false);
  var mi0=Math.min.apply(null,miss.map(function(x){ return x[0]; })), mi1=Math.max.apply(null,miss.map(function(x){ return x[0]; })),
      mj0=Math.min.apply(null,miss.map(function(x){ return x[1]; })), mj1=Math.max.apply(null,miss.map(function(x){ return x[1]; }));
  busy=true;
  return query(mi0*CELL,mj0*CELL,(mi1+1)*CELL,(mj1+1)*CELL).then(function(j){ var now=Date.now(), by={}, all=lsGet();
    miss.forEach(function(x){ by[ck(x[0],x[1])]=[]; });
    (j.elements||[]).forEach(function(e){ var s=slim(e); if(!s) return; var k=ck(Math.floor(s[0]/CELL),Math.floor(s[1]/CELL)); if(by[k]) by[k].push(s); });
    Object.keys(by).forEach(function(k){ mem[k]={t:now,m:by[k]}; all[k]=mem[k]; }); lsPut(all); busy=false; return true; })
    .catch(function(){ busy=false; return false; }); }
var SHC={w:['wreck',{}],o:['obstruction',{}],R:['rock',{}],r:['rock',{'seamark:rock:water_level':'submerged'}],a:['rock',{'seamark:rock:water_level':'awash'}],c:['rock',{'seamark:rock:water_level':'covers'}]};
function shoalsIn(b){ var S=window.ALKYON_SHOALS||[], out=[]; S.forEach(function(x){ var c=SHC[x[3]]; if(!c||x[0]<b.s||x[0]>b.n||x[1]<b.w||x[1]>b.e) return;
  var t=Object.assign({'seamark:type':c[0]},c[1]); if(x[4]) t['seamark:name']=x[4]; if(x[2]!=null) t['seamark:'+c[0]+':value_of_sounding']=String(x[2]); out.push([x[0],x[1],t,1]); }); return out; }
function loadShoals(){ if(window.ALKYON_SHOALS) return Promise.resolve(); return new Promise(function(res){ var s=document.createElement('script'); s.src='../shoals.js'; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
/* τα σήματα μέσα στο b από ό,τι είναι φορτωμένο (σύγχρονο) */
function marksIn(b){ var out=[], i0=Math.floor(b.s/CELL), i1=Math.floor(b.n/CELL), j0=Math.floor(b.w/CELL), j1=Math.floor(b.e/CELL), all=true;
  for(var i=i0;i<=i1;i++) for(var j=j0;j<=j1;j++){ var c=cell(ck(i,j)); if(!c){ all=false; continue; } c.m.forEach(function(m){ if(m[0]>=b.s&&m[0]<=b.n&&m[1]>=b.w&&m[1]<=b.e) out.push(m); }); }
  return {list:out,complete:all}; }

/* ---------- στον χάρτη: αόρατοι στόχοι πάνω στα σύμβολα ---------- */
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function layerOn(){ try{ var c=JSON.parse(localStorage.getItem('alkyon-v4-map')||'{}'); return c.sea!==false; }catch(e){ return true; } }
function want(m){ return !!(m&&layerOn()&&document.body.classList.contains('mapon')&&m.getZoom()>=MZ); }
function bnd(m){ var b=m.getBounds().pad(0.1); return {s:b.getSouth(),n:b.getNorth(),w:b.getWest(),e:b.getEast()}; }
function put(list){ if(!grp||!map) return; grp.clearLayers(); var n=0, mid={};
  list.forEach(function(m){ if(n>=400) return; var k=m[0].toFixed(5)+','+m[1].toFixed(5); if(mid[k]) return; mid[k]=1; n++;
    var D=describe(m[2],m[0],m[1]);
    L.marker([m[0],m[1]],{keyboard:false,zIndexOffset:-800,title:D.title,alt:D.title,icon:L.divIcon({className:'smk',iconSize:[30,30],iconAnchor:[15,15],html:''})})
      .on('click',function(){ info({lat:m[0],lon:m[1],tg:m[2],off:!!m[3]}); }).addTo(grp); });
  if(!map.hasLayer(grp)) grp.addTo(map); try{ window.dispatchEvent(new Event('alkyon-seamarks-data')); }catch(e){} }
function draw(){ var m=M(); if(!m) return; if(m!==map){ map=m; map.on('moveend zoomend',function(){ clearTimeout(mt); mt=setTimeout(draw,700); }); }
  if(!grp) grp=L.layerGroup();
  if(!want(map)){ grp.clearLayers(); if(map.hasLayer(grp)) map.removeLayer(grp); return; }
  var b=bnd(map), r=marksIn(b); if(r.complete){ put(r.list); return; }
  fill(b).then(function(ok){ if(!want(map)) return; var b2=bnd(map), r2=marksIn(b2);
    if(ok&&r2.complete){ put(r2.list); return; }
    /* χωρίς σύνδεση (ή αποτυχία): ό,τι έχουμε + ναυάγια/βράχοι από το shoals.js */
    loadShoals().then(function(){ if(!want(map)) return; var b3=bnd(map), r3=marksIn(b3); put(r3.list.concat(shoalsIn(b3))); }); }); }
window.addEventListener('alkyon-seamarks',function(){ clearTimeout(mt); mt=setTimeout(draw,300); });
window.addEventListener('online',function(){ setTimeout(draw,800); });
try{ var wasOn=false; new MutationObserver(function(){ var o=document.body.classList.contains('mapon'); if(o!==wasOn){ wasOn=o; setTimeout(draw,700); } }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
B.seamarks={legend:legend,info:info,describe:describe,light:light,draw:draw,icon:function(k){ return ICON[k]||''; },_slim:slim,_shoalsIn:shoalsIn,_marksIn:marksIn,_mem:mem,_legend:LEG,_ialaB:ialaB};
setTimeout(draw,1600);
})();
