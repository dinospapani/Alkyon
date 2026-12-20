/* Alkyon · κανόνες της βιβλιοθήκης εξοπλισμού (4/12/2026, Dinos), εφαρμόζονται από το tools/build-tackle-lib.mjs.
   1) fixKind: διορθώνει το «είδος τεχνητού» όπου τα χαρακτηριστικά του καταλόγου λένε καθαρά κάτι άλλο
      (π.χ. «skirted» → φούστα συρτής, «squid jig» → καλαμαριέρα) και δίνει είδος σε τεχνητά χωρίς είδος.
      Μόνο σίγουρες λέξεις-κλειδιά· ό,τι δεν ταιριάζει μένει όπως ήταν.
   2) enName: αγγλικό όνομα για τα μοντέλα με ελληνικό όνομα (καταστήματα στην Ελλάδα), με λεξικό όρων.
      Στα ελληνικά μένει το ελληνικό όνομα· στα αγγλικά βγαίνει το αγγλικό (γραμμή E?[en]:[el], όπως στο base.js). */

const low = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------- 1. είδος τεχνητού ---------- */
const NOKIND = [ /* σειρά = προτεραιότητα· μόνο για τεχνητά χωρίς είδος */
  [/\begi\b|squid\s*jig|καλαμαριερ/, 'egi'], [/inchiku/, 'inch'], [/tai\s*rubber|tenya|kabura/, 'tai'], [/slow\s*(?:pitch|jig)/, 'slow'], [/micro\s*jig/, 'micro'],
  [/jig\s*head|ζοκα|μολυβοκεφαλ/, 'head'], [/popper|\bpop\b|skitter\s*pop/, 'popper'], [/pencil|stickbait|sub\s*walk|walk(?:er|ing)?\b|mag\s*darter|press\s*bait/, 'pencil'],
  [/crank|deep\s*diver|\bdd\b/, 'crank'], [/jerk|twitch/, 'jerk'], [/vibration|\bvib\b|blade/, 'vib'],
  [/spinner|\bmepps\b|aglia|\bcomet\b/, 'spin'], [/spoon|κουταλ/, 'spoon'],
  [/sandeel|\bshad\b|gulp|powerbait|swimbait|pulse\s*tail|soft\s*plastic|σιλικον|\bgrub\b|\bworm\b|paddle/, 'soft'],
  [/minnow|floater|countdown|x-?rap|shadow\s*rap|max\s*rap|husky|hit\s*stick|crystal|darter|realis|tide\s*minnow|bay\s*ruf|beach\s*walker/, 'minnow'],
  [/drag\s*metal|metal\s*jig|casting\s*jig|\bjig\b/, 'jig'], [/trolling|πλανο/, 'troll'] ];

/* σειρές που οι λέξεις-κλειδιά θα τις έβαζαν λάθος (έλεγχος με το χέρι 4/12/2026)· null = μένει χωρίς είδος (μικτή σειρά) */
const BYNAME = { 'Illex|Squirrel': 'jerk', 'Illex|Chubby': 'crank', 'Rapala|Tail Dancer': 'crank', 'Yo-Zuri|3D Inshore': null };
/* 17/12/2026 (Dinos «να μπαίνουν όπως πρέπει σωστά»): ο κατάλογος Yuki (ArtFishing) έχει και νήματα Seaguar.
   Μάρκα = Seaguar, όνομα χωρίς το «Seaguar». Μόνο νήματα/leaders: τα «Sabiki Seaguar R2xx», «Surf Rig Seaguar»,
   «Tied … Seaguar» είναι αρματωσιές της Yuki με νήμα Seaguar και μένουν Yuki. */
export function fixBrand(r) {
  if (r[1] !== 'Yuki' || (r[0] !== 'line' && r[0] !== 'leader') || !/^Seaguar\s+\S/.test(r[2])) return null;
  const d = r[3] || {}, nd = { ...d };
  if (typeof d.model === 'string') nd.model = d.model.replace(/^Yuki\s+Seaguar\s+/, 'Seaguar ');
  return [r[0], 'Seaguar', r[2].replace(/^Seaguar\s+/, ''), nd];
}
export function fixKind(r) {
  if (r[0] !== 'lure') return null;
  const d = r[3] || {}, s = low(r[2] + ' ' + (d.spec || '') + ' ' + (d.model || '')), k = d.kind || '';
  let to = null; const bn = r[1] + '|' + r[2];
  if (!k && bn in BYNAME) to = BYNAME[bn];
  else if (/* φούστα ΣΥΡΤΗΣ μόνο (όχι neko skirt, kit για spinner) */ (k === 'troll' || (k === 'other' && /troll|συρτ/.test(s))) && /\bskirt(?:ed)?\b|jet\s*head/.test(s) && !/squid\s*jig|\begi\b/.test(s)) to = 'skirt';
  else if ((k === 'troll' || k === 'other') && /squid\s*jig|\begi\b|καλαμαριερ/.test(s)) to = 'egi';
  else if (k === 'other' && /cuttlefish/.test(s)) to = 'trsq';
  else if (!k) { for (const [re, kk] of NOKIND) if (re.test(s)) { to = kk; break; } }
  if (!to || to === k) return null;
  return [r[0], r[1], r[2], { ...d, kind: to }];
}

/* ---------- 2. αγγλικά ονόματα ---------- */
const PHR = [
  ['ανταλλακτικα σωματα', 'Replacement bodies'], ['ανταλλακτικες ουρες', 'Replacement tails'], ['ανταλλακτικη αρματωσια', 'Replacement rig'],
  ['ετοιμη αρματωσια', 'ready-made rig'], ['3d ματι', '3D eye'], ['με φωσφορο', 'glow'], ['για δεσιμο', 'for tying'], ['ταχειας απελευθερωσης', 'quick-release'],
  ['κλιπ συγκρατησης', 'holding clip'], ['οπτικος ειδοποιητης', 'visual bite alarm'], ['ηλεκτρικος μηχανισμος', 'Electric reel'], ['αργης βυθισης', 'slow sinking'],
  ['σκονη πλαστικοποιησης', 'Coating powder'] ];
const W = {
  'με': 'with', 'για': 'for', 'και': 'and', 'χωρις': 'without', 'η': 'or', 'το': '', 'α': '', 'μ': 'm', 'εκ': 'cm', 'γρ': 'g', 'χιλ': 'mm', 'νο': 'No.', 'τυπου': 'type',
  'στριφταρι': 'Swivel', 'στριφταρια': 'Swivels', 'στριφταροπαραμανα': 'Snap swivel', 'στριφταροπαραμανες': 'Snap swivels', 'παραμανα': 'Snap', 'παραμανες': 'Snaps', 'παραμανας': 'snap',
  'κρικοι': 'Rings', 'κρικο': 'ring', 'κρικακια': 'Split rings', 'κρικακι': 'Split ring', 'χαντρες': 'Beads', 'χαντρα': 'Bead',
  'χειροποιητη': 'Handmade', 'χειροποιητες': 'Handmade', 'χειροποιητοι': 'Handmade', 'χειροποιητα': 'Handmade',
  'φωσφορου': 'glow', 'φωσφορουχα': 'Glow', 'φωσφορουχο': 'Glow', 'φωσφοριζε': 'glow', 'φωσφορο': 'glow',
  'ζοκα': 'Jig head', 'ζοκες': 'Jig heads', 'ζογκα': 'Jig head', 'ζωχες': 'Jig heads', 'κεφαλες': 'Heads', 'κεφαλη': 'Head', 'μολυβοκεφαλες': 'Jig heads',
  'θραψαλιερα': 'Flying squid jig', 'θραψαλιερες': 'Flying squid jigs', 'θραψαλα': 'flying squid', 'πολυαγκιστρα': 'Multi-hook rigs',
  'πετονια': 'Line', 'πετονιας': 'line', 'μεσινεζα': 'Main line', 'αρματωσια': 'Rig', 'αρματωσιες': 'Rigs', 'αρματωσιας': 'rig', 'αρματωματος': 'rigging', 'τσαπαρι': 'Sabiki rig', 'τσαπαριου': 'sabiki',
  'παραμαλλο': 'Snelled', 'παραμαλο': 'snelled', 'παραμαλα': 'Snelled', 'κλεφτη': 'stinger', 'κλεφτες': 'Stingers', 'κοντοφυλακες': 'Assist rigs', 'κοντοφυλακας': 'Assist rig', 'φυλακας': 'trace',
  'ματι': 'eye', 'οβαλ': 'Oval', 'συρομενο': 'Sliding', 'συρομενη': 'Sliding', 'συρομενοι': 'Sliding', 'σταθεροι': 'Fixed',
  'μολυβι': 'Sinker', 'μολυβια': 'Sinkers', 'μολυβιου': 'sinker', 'μολυβιων': 'sinkers', 'μολυβακια': 'Split shots', 'μολυβωμενα': 'Weighted', 'βαριδι': 'Weight', 'βαρυδι': 'Weight', 'βαριδια': 'Weights', 'βαρυδια': 'Weights',
  'γαριδα': 'Shrimp', 'γαριδακι': 'Small shrimp', 'σιλικονης': 'silicone', 'σιλικονη': 'Silicone', 'σιλικονουχα': 'Soft plastic', 'σιλικονουχες': 'Soft plastic', 'σιλικονουχων': 'soft plastic',
  'σιλικονακια': 'Soft baits', 'σιλικονες': 'Soft plastics', 'αγκιστρι': 'hook', 'αγκιστρια': 'hooks', 'μοναγκιστρα': 'Single hooks', 'σαλαγκια': 'Treble hook', 'σαλλαγκιες': 'Treble hooks', 'τριαγκιστρο': 'treble hook',
  'οκτακλωνο': '8-strand braid', 'κλωνο': 'strand', 'αορατη': 'Invisible', 'σταυρος': 'Cross', 'κοχυλι': 'Shell', 'σφυρηλατο': 'Forged',
  'διπλο': 'Double', 'διπλα': 'Double', 'τριπλο': 'Treble', 'τριπλη': 'Treble', 'μονο': 'Single', 'πορφυρα': 'Purple', 'σχιστα': 'Split',
  'συρτης': 'trolling', 'συρτη': 'Trolling', 'βιοδιασπωμενα': 'Biodegradable', 'βιοδιασπωμενο': 'Biodegradable', 'σωμα': 'Body', 'σωματα': 'Bodies',
  'ρουλεμαν': 'ball-bearing', 'ανοξειδωτοι': 'Stainless', 'ανοξειδωτο': 'Stainless', 'ανοξειδωτα': 'Stainless', 'ανοξειδωτες': 'Stainless',
  'μαυρο': 'Black', 'μαυρα': 'Black', 'χρυσο': 'Gold', 'χρυσα': 'Gold', 'καφε': 'Brown', 'κοκκινα': 'Red', 'κοκκινο': 'Red', 'ροζ': 'Pink', 'λευκη': 'White', 'νικελ': 'Nickel',
  'ανταλλακτικες': 'Replacement', 'ανταλλακτικη': 'Replacement', 'ανταλλακτικο': 'Replacement', 'ανταλλακτικα': 'Replacement',
  'τεχνητα': 'Lures', 'τεχνητο': 'Lure', 'απικο': 'bottom rig', 'τρεσες': 'Trailers', 'τρεσσες': 'Trailers', 'τρεσσα': 'Trailer', 'τρεσα': 'Trailer', 'τρεσας': 'trailer', 'τρεσσας': 'trailer',
  'καλαμαριερας': 'squid jig', 'καλαμαριερες': 'Squid jigs', 'καλαμαριερα': 'Squid jig', 'καλαμαριερa': 'Squid jig', 'καλαμαριερ': 'Squid jig', 'καλαμαρι': 'Squid', 'καλαμαρια': 'Squid',
  'καβουρι': 'Crab', 'ψαρεματος': 'fishing', 'συρμα': 'Wire', 'συρματινο': 'Wire', 'συρματινες': 'Wire', 'συρματινα': 'Wire', 'ατσαλοσυρμα': 'Steel wire',
  'ψαρακι': 'Small fish', 'ψαρακια': 'Small fish', 'ζαργανα': 'Needlefish', 'προστατευτικα': 'Protectors', 'ουρες': 'Tails', 'ουρα': 'Tail', 'ουρας': 'tail',
  'βελονα': 'Needle', 'βελονες': 'Needles', 'ακιδες': 'Spikes', 'χταποδιερα': 'Octopus jig', 'χταποδιερας': 'octopus jig', 'χταποδακι': 'Small octopus', 'χταποδακια': 'Small octopus', 'χταποδιου': 'octopus', 'πλοκαμια': 'Tentacles',
  'στρας': 'Rhinestone', 'μηχανισμος': 'Reel', 'μηχανακι': 'Reel', 'μηχανακια': 'Reels', 'ευκαμπτο': 'Flexible', 'κατασκευης': 'making', 'κατασκευη': 'Making', 'σετ': 'Set',
  'μεταλλικο': 'Metal', 'ψευτικο': 'Artificial', 'σπαστο': 'Jointed', 'σπαστη': 'Jointed', 'σπαστα': 'Jointed', 'χελακια': 'Eels', 'ελατηριο': 'Spring', 'ελατηριου': 'spring',
  '3τμχ': '3 pcs', '4τμχ': '4 pcs', '2τμχ': '2 pcs', 'τμχ': 'pcs', 'υφασματινες': 'Cloth', 'υφασματινη': 'Cloth', 'πανι': 'Cloth', 'υφασμα': 'cloth',
  'καλαμι': 'Rod', 'πολυγωνικες': 'Polygonal', 'δολωμα': 'Bait', 'δολωματων': 'baits', 'ρητινης': 'resin', 'μπακακακι': 'Small frog', 'στοπερ': 'Stopper',
  'σπιθα': 'Spark', 'αρματωμενη': 'Rigged', 'ενισχυμενη': 'Reinforced', 'ενισχυμενες': 'Reinforced', 'σχοινακι': 'Cord', 'χρωματα': 'colours',
  'φυσικη': 'Natural', 'φυσικα': 'Natural', 'φυσικες': 'Natural', 'δεμενα': 'Tied', 'μακροστενη': 'Long', 'μαλακες': 'Soft', 'μαλακη': 'Soft',
  'πλανο': 'Plug', 'πλανος': 'Plug', 'λαστιχακια': 'rubber bands', 'καμπια': 'Caterpillar', 'βαθια': 'Deep', 'νωπο': 'Fresh', 'σουπια': 'Cuttlefish', 'σωληνακι': 'Tube',
  'μεσογειακα': 'Mediterranean', 'αργης': 'slow', 'βυθισης': 'sinking', 'βυθιζομενη': 'Sinking', 'ναυτιλος': 'Nautilus', 'καθετης': 'vertical', 'δεσιμο': 'tying',
  'πλαστικοποιηση': 'coating', 'ετοιμη': 'Ready', 'μαγνητικο': 'Magnetic', 'κλιπ': 'Clip', 'συγκρατησης': 'holding', 'ταχειας': 'quick', 'απελευθερωσης': 'release', 'κλειστοι': 'Closed',
  'κουταλι': 'Spoon', 'κουταλακι': 'Spoon', 'κουταλακια': 'Spoons', 'αφρου': 'topwater', 'αυγα': 'Eggs', 'συνδεση': 'connection', 'γραβατες': 'Ties', 'φτερα': 'Feathers', 'σκετα': 'Plain',
  'βαση': 'base', 'συστημα': 'System', 'ζωντανο': 'live', 'τραινα': 'Trolling line', 'καραβιδα': 'Crayfish', 'καραβιδακι': 'Small crayfish', 'κοκκαλινη': 'Bone',
  'θερμοσυστελλομενο': 'heat-shrink', 'λουτσου': 'pike', 'μεγαλη': 'Large', 'φαγκροζογκα': 'Dentex jig head', 'αιωρουμενα': 'Suspending', 'κορυφες': 'Tips', 'τηλεσκοπικο': 'Telescopic',
  'κατανεμητη': 'level wind', 'κλωστη': 'Thread', 'εγγλεζικου': 'English', 'βυθου': 'bottom', 'οβιδα': 'Bullet', 'πυραμιδα': 'Pyramid', 'χορευτης': 'Dancer', 'σφαιρικο': 'Round',
  'ελια': 'Olive', 'εξαγωνο': 'Hexagonal', 'παραγαδιου': 'longline', 'καμπανα': 'Bell', 'αχλαδι': 'Pear', 'ασφαλειας': 'safety', 'συνδεσμοι': 'connectors', 'αισθητηρα': 'sensor',
  'μαιμου': 'Monkey', 'γαντζος': 'Gaff', 'παπαγαλε': 'Parrot', 'μολυβιου.': 'sinker' };
/* ελληνικά γράμματα που μοιάζουν με λατινικά (π.χ. «Ηοοκ», «628ΒΝ», «Τide») */
const LOOK = { 'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X', 'Ζ': 'Z', 'ο': 'o', 'α': 'a', 'κ': 'k', 'ι': 'i', 'ν': 'v', 'τ': 't' };
const TR = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o' };
const GR = /[Ͱ-Ͽἀ-῿]/;
function tr(w) { const s = low(w); let o = ''; for (const c of s) o += TR[c] != null ? TR[c] : c; return o.charAt(0).toUpperCase() + o.slice(1); }
const L2G = { A: 'Α', B: 'Β', E: 'Ε', H: 'Η', I: 'Ι', K: 'Κ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Ρ', T: 'Τ', Y: 'Υ', X: 'Χ', Z: 'Ζ', a: 'α', o: 'ο', k: 'κ' };
function word(t) {
  if (!GR.test(t)) return t;
  /* ελληνική λέξη με λατινικό γράμμα που μοιάζει (π.χ. «Aρματωσιά», «Xταποδιέρα», «Kόκκινο») */
  if (/[A-Za-z]/.test(t) && !/[0-9]/.test(t)) { const g = [...t].map((c) => L2G[c] || c).join(''); if (W[low(g)] != null) return W[low(g)]; }
  /* μικτό: λατινικά/ψηφία με ελληνικά γράμματα που μοιάζουν */
  if ((/[A-Za-z0-9]/.test(t) || W[low(t)] == null) && [...t].every((c) => !GR.test(c) || LOOK[c])) return [...t].map((c) => LOOK[c] || c).join('');
  const m = /^(\d+)(.*)$/.exec(t); /* «13κλωνο», «55χιλ» */
  if (m && m[2] && GR.test(m[2])) { const w2 = W[low(m[2]).replace(/[.]$/, '')]; return m[1] + (w2 === 'strand' ? '-strand' : (w2 != null ? (/^(mm|cm|g|m)$/.test(w2) ? ' ' + w2 : ' ' + w2) : ' ' + tr(m[2]))); }
  const k = low(t).replace(/[.]$/, ''); if (W[k] != null) return W[k];
  const m2 = /^(\d+)(τμχ)\.?$/.exec(k); if (m2) return m2[1] + ' pcs';
  return tr(t); }
/* 4/12/2026 (Dinos: «διόρθωσέ τα»): πιο φυσικά αγγλικά. Στα ελληνικά των καταστημάτων το είδος μπαίνει πρώτο και τα επίθετα μετά
   («Θραψαλιέρες Φωσφόρου Χειροποίητες», «Κεφαλές Tai Rubber Ika Dama 60 g»). Στα αγγλικά: επίθετα πριν από το ουσιαστικό,
   το είδος μετά το όνομα του μοντέλου και πριν από μεγέθη/βάρη, και χωρίς διπλό είδος όταν το λέει ήδη το μοντέλο («Παραμάνες W Snap» → «W Snap»). */
const ADJ = new Set(['handmade', 'glow', 'stainless', 'forged', 'biodegradable', 'replacement', 'sliding', 'fixed', 'invisible', 'double', 'treble', 'single', 'soft', 'natural',
  'red', 'black', 'gold', 'brown', 'pink', 'white', 'purple', 'jointed', 'reinforced', 'weighted', 'rigged', 'long', 'large', 'deep', 'fresh', 'round', 'oval', 'polygonal',
  'hexagonal', 'magnetic', 'closed', 'cloth', 'metal', 'flexible', 'telescopic', 'electric', 'suspending', 'sinking', 'mediterranean', 'ready', 'plain', 'tied', 'bone', 'nickel',
  'artificial', 'snelled', 'ball-bearing', 'trolling', 'bottom', 'vertical', 'slow', 'quick-release', 'english']);
const PREP = new Set(['with', 'for', 'without', 'and', 'or', '&']);
const KEYS = ['snap', 'swivel', 'ring', 'head', 'rig', 'spoon', 'hook', 'jig', 'line', 'skirt', 'tail', 'body', 'bead', 'sinker', 'assist', 'leader', 'squid', 'shrimp', 'trailer', 'tenya', 'stopper', 'float', 'reel', 'rod'];
const GEN = new Set(['καλαμαριερας', 'μολυβιων', 'μολυβιου', 'χταποδιου', 'τσαπαριου', 'ελατηριου', 'παραγαδιου', 'λουτσου', 'παραμανας', 'αρματωσιας', 'πετονιας', 'ουρας', 'χταποδιερας', 'αρματωματος', 'δολωματων', 'σιλικονουχων']);
const isSize = (t) => /^(g|gr|mm|cm|m|kg|lb|lbs|oz|pcs|εκ|γρ)$|^\d+ pcs$/i.test(t) || /^(#|№)|^no\.?$|^\d[\d.,*/x×]*(g|gr|mm|cm|m|kg|lb|lbs|oz|pcs)?$|^\d+\/\d+$|^\(\w{1,3}\)$/i.test(t) || /^[\d.,]+(g|gr|mm|cm|m)$/i.test(t);
function unitOf(t) {
  if (!GR.test(t)) return { t, g: false, size: isSize(t) };
  if (/-/.test(t) && /[A-Za-z0-9]/.test(t)) return { t: t.split('-').map((x) => { const w = GR.test(x) ? word(x) : x; return w === 'strand' ? 'strand' : w; }).join('-'), g: false, size: false };
  const w = word(t), known = w !== tr(t) || /^\d/.test(t);
  /* άγνωστη λέξη (όνομα κατασκευαστή, π.χ. «Κτιστάκης»): μεταγραφή και μένει μαζί με το όνομα του μοντέλου */
  if (!known && !Object.keys(W).some((k) => low(t).startsWith(k) && k.length > 4)) return { t: w, g: false, size: false };
  return { t: w, g: true, size: isSize(w) || /^(cm|g|mm|m)$/.test(w), gen: GEN.has(low(t)) };
}
function tidy(block) { /* επίθετα πριν από τα ουσιαστικά, μέχρι την πρώτη πρόθεση */
  const p = block.findIndex((u) => PREP.has(u.t.toLowerCase())); const head = p < 0 ? block : block.slice(0, p), rest = p < 0 ? [] : block.slice(p);
  const adj = head.filter((u) => ADJ.has(u.t.toLowerCase())).sort((a, b) => (b.t.toLowerCase() === 'handmade') - (a.t.toLowerCase() === 'handmade'));
  /* ουσιαστικά: η γενική («Καλαμαριέρας») και ο προσδιορισμός μπαίνουν πρώτα στα αγγλικά («Βαρύδι Καλαμαριέρας» → squid jig weight, «Ζόκα Κοχύλι» → shell jig head) */
  const nn = head.filter((u) => !ADJ.has(u.t.toLowerCase())).reverse();
  return { adj, nn, rest, all: adj.concat(nn, rest) };
}
export function enName(name) {
  if (!GR.test(name)) return null;
  name = String(name).replace(/&#0?38;|&amp;/g, '&').replace(/&#8216;|&#8217;/g, "'");
  /* φράσεις πολλών λέξεων πρώτα */
  let src = ' ' + String(name).trim() + ' ';
  for (const [g, e] of PHR) { const re = new RegExp('(^|\\s)' + g.split(' ').map((w) => w.split('').map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\u0300-\\u036f]?').join('')).join('\\s+') + '(?=\\s|$)', 'i');
    const n = src.normalize('NFD'), m = re.exec(n); if (m) src = (n.slice(0, m.index + m[1].length) + e.replace(/ /g, '\u2063') + n.slice(m.index + m[0].length)).normalize('NFC'); }
  const units = src.trim().split(/\s+/).filter(Boolean).map((t) => t.includes('\u2063') ? { t: t.replace(/\u2063/g, ' '), g: true, size: false } : unitOf(t)).filter((u) => u.t !== '');
  /* μπλοκ: συνεχόμενες λέξεις από τα ελληνικά (μαζί με προθέσεις) */
  const blocks = []; for (const u of units) { const last = blocks[blocks.length - 1]; const gg = u.g && !u.size; if (last && last.g === gg) last.u.push(u); else blocks.push({ g: gg, u: [u] }); }
  let out;
  const lead = blocks[0] && blocks[0].g ? tidy(blocks[0].u) : null;
  const tail = blocks.slice(1).flatMap((b) => b.u), model = tail.filter((u) => !u.size), firstSize = tail.findIndex((u) => u.size && tail.slice(tail.indexOf(u)).every((v) => v.size || (!v.g && /^[A-Z]{1,4}$/.test(v.t))));
  if (lead && model.length && !lead.rest.length && blocks.slice(1).every((b) => !b.g)) {
    const words = model.map((u) => u.t.toLowerCase()).join(' '), last = lead.nn.length ? lead.nn[lead.nn.length - 1].t.toLowerCase() : '';
    const dup = lead.nn.length && KEYS.some((k) => last.includes(k) && words.includes(k));
    const body = firstSize >= 0 ? tail.slice(0, firstSize) : tail, sizes = firstSize >= 0 ? tail.slice(firstSize) : [];
    const inM = (u) => words.split(' ').includes(u.t.toLowerCase()), adj = lead.adj.filter((u) => !inM(u)); /* «Σπαστό … Jointed» → όχι δύο φορές */
    /* κωδικοί (με ψηφία) μένουν μετά το είδος: «Στριφτάρι Rolling 12-0049» → Rolling swivel 12-0049 */
    let cut = body.length; while (cut > 0 && /\d/.test(body[cut - 1].t)) cut--;
    const alpha = body.slice(0, cut), codes = body.slice(cut);
    if (dup) out = adj.concat(body, sizes);
    else if (!lead.nn.length) out = adj.concat(body, sizes); /* μόνο επίθετο: «Συρόμενο Hitotsu Tenya» → Sliding Hitotsu Tenya */
    else if (!alpha.length) out = adj.concat(lead.nn, codes, sizes); /* μόνο κωδικός: «Στριφτάρι 12-0047 #8» → Swivel 12-0047 #8 */
    else out = alpha.concat(adj.map((u) => ({ ...u, t: u.t.toLowerCase() })), lead.nn.map((u) => ({ ...u, t: /^[A-Z]{2,}|^\d/.test(u.t) ? u.t : u.t.toLowerCase() })), codes, sizes);
  } else out = blocks.flatMap((b) => (b.g ? tidy(b.u).all : b.u));
  out = out.filter((u, i) => i === 0 || u.t.toLowerCase() !== out[i - 1].t.toLowerCase()); /* «cloth cloth» */
  out = out.map((u, i) => (i > 0 && u.g && !/^[A-Z0-9]{2,}/.test(u.t) ? { ...u, t: u.t.charAt(0).toLowerCase() + u.t.slice(1) } : u));
  const s = out.map((u) => u.t).join(' ').replace(/\s{2,}/g, ' ').replace(/\(\s*\)/g, '').replace(/\s+([),])/g, '$1').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------- 3. ένωση μαρκών (m-tk-data, Dinos 19/12 23:06 «Ναι» στη λίστα claude/alkyon-m-tk-form-brands-2026-12-19.md) ----------
   Ίδια εταιρεία γραμμένη με δύο τρόπους → μία μάρκα. Αν το όνομα του μοντέλου ξαναγράφει τη μάρκα στην αρχή
   («Hot's» · «Hots Y2 80 g»), η επανάληψη φεύγει. Angel: οι γραμμές «Angel» · «Lures Sharp Jig 40g» είναι κομμένο
   «Angel Lures» → μάρκα «Angel Lures», όνομα «Sharp Jig 40g» (το πλήρες κείμενο μάρκα + όνομα μένει ίδιο). */
export const BRAND_MERGE = { 'Penn': 'PENN', 'Duo': 'DUO', 'Deep Liner': 'Deepliner', "Hot's": 'Hots', 'Zip Bait': 'ZipBaits', 'Maria Japan': 'Maria' };
const bz = (s) => String(s || '').toLowerCase().replace(/['’\s.-]/g, '');
export function mergeBrand(r) {
  let to = BRAND_MERGE[r[1]], name = r[2];
  if (r[1] === 'Angel' && /^Lures\s+\S/.test(name)) { to = 'Angel Lures'; name = name.replace(/^Lures\s+/, ''); }
  if (!to) return null;
  /* η μάρκα στην αρχή του ονόματος (σε οποιαδήποτε γραφή) φεύγει */
  const m = /^(\S+(?:\s+\S+)?)\s+(.+)$/.exec(name);
  if (m) { const w = m[1].split(/\s+/); for (const n of [w.length, 1]) { const pre = w.slice(0, n).join(' '); if (bz(pre) === bz(to) || bz(pre) === bz(r[1]) || bz(pre) === bz(to) + 's' || bz(pre) + 's' === bz(to)) { name = name.slice(pre.length).trim(); break; } } }
  const d = r[3] ? { ...r[3] } : {};
  if (typeof d.model === 'string') d.model = (to + ' ' + name).trim();
  /* agent P1: το παλιό πλήρες κείμενο (πεζά) μένει στο `was`, για να βρίσκουν τη γραμμή τα ήδη αποθηκευμένα κομμάτια */
  const old = (r[1] + ' ' + r[2]).trim().toLowerCase(); if (old !== (to + ' ' + name).trim().toLowerCase()) d.was = old;
  return Object.keys(d).length ? [r[0], to, name, d] : [r[0], to, name];
}

/* ---------- 4. σειρά → μοντέλα (`ser`), m-tk-data ----------
   Μοντέλο τεχνητού ανήκει σε σειρά της ίδιας μάρκας όταν οι λέξεις της σειράς υπάρχουν με τη σειρά τους μέσα στο όνομα
   (χωρίς ' και -)· αν ταιριάζουν πολλές, κερδίζει η σειρά με τις περισσότερες λέξεις (μέτρηση 19/12: 52/91 σειρές, 0 διπλά). */
export const SER_EXCL = { 'Rapala|Scatter Rap Tail Dancer': 1 }; /* είναι Scatter Rap, όχι Tail Dancer */
const stok = (s) => String(s || '').toLowerCase().replace(/['’-]/g, '').split(/\s+/).filter(Boolean);
const subseq = (need, have) => { let i = 0; for (const w of have) { if (w === need[i]) i++; if (i === need.length) return true; } return need.length === 0; };
export const isSeries = (r) => r[0] === 'lure' && r[3] && /^(σειρά|series)(\s|$)/.test(r[3].spec || ''); /* «σειρά · …» και «σειρά egi (…)» */
export function seriesOf(rows) { /* rows: el γραμμές · επιστρέφει Map δείκτης-μοντέλου → όνομα σειράς */
  const byBrand = new Map(), out = new Map();
  rows.forEach((r) => { if (!isSeries(r)) return; const a = byBrand.get(r[1]) || []; a.push({ n: r[2], t: stok(r[2]) }); byBrand.set(r[1], a); });
  rows.forEach((r, i) => {
    if (r[0] !== 'lure' || isSeries(r) || SER_EXCL[r[1] + '|' + r[2]]) return;
    const ss = byBrand.get(r[1]); if (!ss) return; const t = stok(r[2]); let best = null;
    for (const s of ss) if (s.t.length && subseq(s.t, t) && (!best || s.t.length > best.t.length)) best = s;
    if (best) out.set(i, best.n);
  });
  return out;
}

/* ---------- 5. μέγεθος καλαμαριέρας `se` και μήκος `l` (mm), m-tk-data ----------
   `se`: egi/trsq · από «#3.0»/«#3» στο όνομα ή στο spec («size #3.0»), αλλιώς ο αριθμός 1.5–4.5 (βήμα 0.5) στο τέλος
   του ονόματος («DTD Pirka 1.5»). Το όνομα ΔΕΝ αλλάζει (τα αποθηκευμένα κομμάτια ταιριάζουν ακόμα με το κείμενο).
   `l`: μόνο ρητό «70 mm» / «7 cm» (μία τιμή, όχι εύρος σειράς). */
const SE_OK = (n) => n >= 1.5 && n <= 4.5 && Math.abs(n * 2 - Math.round(n * 2)) < 1e-9;
export function sizeOf(r) {
  const d = r[3] || {}, k = d.kind || '', out = {};
  if (r[0] !== 'lure' || isSeries(r) || /(^|·\s*)(σειρά|series|set|σετ)(\s|$|·|:)/i.test(d.spec || '')) return null; /* και «σειρά floating (…)», «· σειρά ·» στη μέση: πολλά μεγέθη */
  if (k === 'egi' || k === 'trsq') {
    const txt = r[2] + ' · ' + (d.spec || '');
    /* «#3.8», «size #1.8», «size 1.5B»: κάθε δέκατο 1.0–5.0 · σκέτος αριθμός στο τέλος του ονόματος μόνο σε βήμα 0.5 */
    let m = /#\s?(\d(?:[.,]\d)?)(?!\s*\/)(?!\d)/.exec(txt) || /(?:size|μέγεθος)\s*#?\s?(\d(?:[.,]\d)?)(?![\d.,])/i.exec(txt), n = m ? parseFloat(m[1].replace(',', '.')) : NaN;
    if (m && n >= 1 && n <= 5) out.se = n; /* και τα μικρά 1.0/1.3 (DTD, Yamashita) */
    else if ((m = /(?:^|\s)(\d[.,][05])\s*$/.exec(r[2])) && SE_OK(n = parseFloat(m[1].replace(',', '.')))) out.se = n;
  }
  const sp = String(d.spec || '') + ' · ' + r[2];
  const lens = new Set((sp.match(/\d+(?:[.,]\d+)?\s?(?:mm|cm)\b/gi) || []).map((x) => x.replace(/\s/g, '')));
  if (!/[–-]\s?\d+(?:[.,]\d+)?\s?mm|\d\s*\/\s*\d+(?:[.,]\d+)?\s?mm|\/\s*\d+\s*$|×|\bμε\s|\+|\bwith\s|παράμαλλο|leader/i.test(sp) && k !== 'sabiki' && !/sabiki|τσαπαρ/i.test(sp) && lens.size <= 1) { /* όχι εύρη, λίστες, σετ «με …», διαστάσεις «×», τσαπαρί, ούτε κείμενο με δύο διαφορετικά μήκη (agent P1) */
    let m = /(?:^|[^\d.,])(\d{2,3}(?:[.,]\d)?)\s?mm\b/i.exec(sp);
    if (m) out.l = parseFloat(m[1].replace(',', '.'));
    else if ((m = /(?:^|[^\d.,])(\d{1,2}(?:[.,]\d)?)\s?cm\b/i.exec(sp))) out.l = Math.round(parseFloat(m[1].replace(',', '.')) * 10);
    if (out.l != null && !(out.l >= 15 && out.l <= 600)) delete out.l;
  }
  return Object.keys(out).length ? out : null;
}
