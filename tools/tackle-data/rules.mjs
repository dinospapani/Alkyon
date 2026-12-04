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
  '3τμχ': '3 pcs', '4τμχ': '4 pcs', '2τμχ': '2 pcs', 'υφασματινες': 'Cloth', 'υφασματινη': 'Cloth', 'πανι': 'Cloth', 'υφασμα': 'cloth',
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
  'μαιμου': 'Monkey', 'παπαγαλε': 'Parrot', 'μολυβιου.': 'sinker' };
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
  if (m && m[2] && GR.test(m[2])) { const w2 = W[low(m[2])]; return m[1] + (w2 === 'strand' ? '-strand' : (w2 != null ? (/^(mm|cm|g|m)$/.test(w2) ? ' ' + w2 : ' ' + w2) : ' ' + tr(m[2]))); }
  const k = low(t).replace(/[.]$/, ''); if (W[k] != null) return W[k];
  return tr(t); }
export function enName(name) {
  if (!GR.test(name)) return null;
  const toks = String(name).split(/(\s+|[(),/–+·-])/).filter((t) => t !== '');
  const isW = (t) => !/^\s+$|^[(),/–+·-]$/.test(t);
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]; if (!isW(t)) { out.push(t); continue; }
    let hit = null;
    for (const [g, e] of PHR) { const ws = g.split(' '); let j = i, ok = true, n = 0;
      for (const w of ws) { while (j < toks.length && !isW(toks[j])) j++; if (j >= toks.length || low(toks[j]) !== w) { ok = false; break; } j++; n++; }
      if (ok) { hit = [e, j]; break; } }
    if (hit) { out.push(hit[0]); i = hit[1] - 1; continue; }
    out.push(word(t));
  }
  const s = out.join('').replace(/\s{2,}/g, ' ').replace(/\(\s*\)/g, '').replace(/\s+([),])/g, '$1').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
