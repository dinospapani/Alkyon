/* m-stat-names (Dinos 27/12/2026 08:52 «Ναι εγκρίνονται»): ένας κοινός κανόνας «σε ποια ομάδα ανήκει ένα αλίευμα» για τα Στατιστικά.
   Ομάδες: big Μεγάλα ψάρια · mid Μεσαία ψάρια · small Μικρόψαρα · ceph Καλαμάρια, σουπιές, χταπόδια · fresh Ψάρια γλυκού νερού · pest λαγοκέφαλοι (δεν μετράνε) ·
   other Άλλα (άγνωστο, χωρίς είδος, οστρακοειδή). Κριτήριο το ΕΙΔΟΣ, ποτέ το βάρος: μαγιατικάκι 300 g μένει στα Μεγάλα.
   Σειρά: λαγοκέφαλος → καλαμάρια/σουπιές/χταπόδια → χωρίς είδος και οστρακοειδή στα Άλλα → το νερό του ψαριού (λίμνη, ποτάμι) → το είδος. Κάθε αλίευμα παίρνει ΜΙΑ ομάδα.
   Ο κανόνας πάει με το γένος και εξαιρέσεις ανά είδος, ώστε νέο είδος γνωστού γένους να βρίσκει μόνο του ομάδα· νέο γένος: μία λέξη εδώ, ή add().
   Μόνο ανάγνωση: δεν γράφει, δεν αλλάζει εγγραφές, βαθμό ή πρόγνωση. Τρέχει και σε Node. */
(function(G){
'use strict';
/* κοινός κανόνας για καλαμάρια, σουπιές, χταπόδια (effort.js, bite-form.js, lure-adv.js). Το όνομα πιάνει και άτονα και κεφαλαία */
var CEPH_LA=/^(loligo|sepioteuthis|illex|todarodes|ommastrephidae|ommastrephes|alloteuthis|sepia|sepiola|rossia|octopus|eledone)\b/i, CEPH_NM=/καλαμ|σουπι|χταπ|θράψαλ|θραψαλ|μοσχι|squid|cuttle|octop/i;
var PEST_LA=/^(lagocephalus|torquigener|sphoeroides)\b/i;
var BIG='acanthocybium alectis argyrosomus atractoscion brosme carcharhinus carcharodon alopias cetorhinus galeocerdo galeorhinus ginglymostoma isurus lamna negaprion prionace rhincodon sphyrna aetobatus bathytoshia dasyatis dipturus glaucostegus hypanus myliobatis raja rhinoptera anarhichas bolbometopon cheilinus conger coryphaena dentex elagatis eleutheronema epinephelus gadus gymnosarda hippoglossus hyperoglyphe hyporthodus istiompax istiophorus kajikia makaira tetrapturus xiphias lampris lichia lophius megalops mola molva mycteroperca nematistius pagrus chrysophrys plectropomus pogonias polydactylus polyprion rachycentron ruvettus sciaenops seriola stereolepis thunnus lopholatilus glaucosoma centropomus chanos acipenser huso mustelus scyliorhinus squalus triakis rhizoprionodon torpedo aphareus reinhardtius';
var MID='acanthopagrus albula aprion archosargus ariopsis arripis auxis bagre balistes brama calamus carangoides caranx centropristis cephalopholis aethaloperca variola chaetodipterus chelidonichthys eutrigla chelon mugil cynoscion dactylopterus dicentrarchus diplodus elops euthynnus katsuwonus fistularia girella gnathanodon helicolenus hexagrammos kyphosus labrus lachnolaimus lateolabrax lethrinus limanda lithognathus lobotes lutjanus rhomboplites ocyurus pristipomoides melanogrammus merlangius merluccius microstomus monotaxis muraena mullus parupeneus nemadactylus oblada ophiodon anoplopoma pagellus pampus parastromateus paralabrax paralichthys parapercis phycis platichthys platycephalus pleuronectes pseudopleuronectes scophthalmus solea plotosus pollachius pomadasys pomatomus pseudocaranx pterois sarda sarpa scarus sparisoma sciaena umbrina scomberoides scomberomorus scorpaena scorpaenichthys sebastes synanceia selene semicossyphus siganus sillaginodes sparus sphyraena spondyliosoma lepidopus tautoga thyrsites trachinotus trachinus trisopterus tylosurus uranoscopus zeus alosa petromyzon menticirrhus micropogonias stenotomus haemulon naucrates beryx';
var SMALL='ammodytes hyperoplus amphistichus anthias apogon atherina atherinomorus belone strongylura blennius boops brevoortia centracanthus cepola cheilopogon parexocoetus chlorophthalmus chloroscombrus chromis clupea cololabis coris engraulis etrumeus gobius lagodon leiostomus macroramphosus mallotus myoxocephalus nemipterus orthopristis osmerus pempheris rastrelliger sardina sardinella sargocentron scomber serranus sillago spicara sprattus symphodus synodus thalassoma trachurus upeneus xyrichtys xyrichthys zoarces stephanolepis citharichthys';
/* μόνο γλυκού νερού: στη δική τους ομάδα όπου κι αν γράφτηκαν (π.χ. κυπρίνος με ψάρεμα «Σκάφος»). Όσα ζουν και στα δύο (σολομός, πέστροφα, χέλι…) είναι πιο κάτω, στη θάλασσα */
var FRESH='abramis alburnus ambloplites ameiurus amia arapaima atractosteus barbus bidyanus blicca brachyplatystoma carassius catla channa cichla clarias colossoma coregonus ctenopharyngodon cyprinus dorosoma esox gymnocephalus hephaestus hucho hydrocynus hydrolycus hypophthalmichthys ictalurus labeo labeobarbus lepisosteus lepomis leuciscus lota maccullochella macquaria micropterus oreochromis pangasianodon perca percalates phractocephalus piaractus polyodon pomoxis pylodictis rutilus salminus sander scardinius silurus squalius thymallus tinca tor';
var OTHER='charonia eriphia hexaplex homarus lithophaga maja melicertus mytilus ostrea palinurus patella pecten pinna portunus scyllarides venus nephrops astacus pacifastacus procambarus';
/* εξαιρέσεις ανά είδος, εκεί που το γένος έχει και μεγάλα και μικρότερα */
var SP={big:'caranx ignobilis|caranx hippos|caranx caninus|caranx lugubris|gnathanodon speciosus|lutjanus campechanus|lutjanus cyanopterus|lutjanus sebae|lutjanus bohar|lutjanus argentimaculatus|lutjanus novemfasciatus|lutjanus malabaricus|scomberomorus commerson|scomberomorus cavalla|scomberomorus plurilineatus|sphyraena barracuda|sphyraena jello|trachinotus falcatus|ophiodon elongatus|morone saxatilis|salmo salar|oncorhynchus tshawytscha|oncorhynchus kisutch|oncorhynchus keta|oncorhynchus nerka|lates calcarifer|pollachius virens|paralichthys californicus|aprion virescens',
  mid:'epinephelus fasciatus|epinephelus guttatus|epinephelus adscensionis|salmo trutta|oncorhynchus mykiss|oncorhynchus gorbuscha|oncorhynchus clarkii|salvelinus malma|salvelinus alpinus|anguilla anguilla|anguilla rostrata|anguilla japonica',
  small:'diplodus annularis|lutjanus kasmira|haemulon flavolineatum|haemulon aurolineatum|trisopterus minutus',
  fresh:'acipenser ruthenus|acipenser baerii|morone chrysops|lates niloticus|salvelinus fontinalis|salvelinus namaycush'};
/* κοινές λέξεις που δεν λένε ποιο είδος είναι, αλλά λένε την ομάδα (άτονα, πεζά: όπως τα δίνει το spKey) */
var WORD=[[/^βλαχο|^σαλαχι|^καρχαρι|\b(shark|stingray|skate|grouper|marlin|sailfish)$/,'big'],[/^καραβιδ|^καβουρ|^γαριδ|^αστακο|\b(crayfish|crawfish|crab|lobster|shrimp|prawn)s?$/,'other']];
var GEN={}, ONE={};
function put(o,s,sep,g){ s.split(sep).forEach(function(x){ if(x) o[x]=g; }); }
put(GEN,BIG,' ','big'); put(GEN,MID,' ','mid'); put(GEN,SMALL,' ','small'); put(GEN,FRESH,' ','fresh'); put(GEN,OTHER,' ','other');
Object.keys(SP).forEach(function(g){ put(ONE,SP[g],'|',g); });
/* λατινικό όνομα → ομάδα, ή null αν δεν το ξέρουμε */
function ofLatin(l){ l=String(l||'').trim().toLowerCase(); if(!l) return null; if(PEST_LA.test(l)) return 'pest'; if(CEPH_LA.test(l)) return 'ceph'; return ONE[l]||GEN[l.split(/\s+/)[0]]||null; }
function isCeph(b){ return !!b&&(CEPH_LA.test(String(b.latin||''))||CEPH_NM.test(String(b.species||''))||CEPH_LA.test(keyOf(b))); }   /* και «Calamari»: το λέει το κλειδί του είδους */
function keyOf(b){ try{ return G.spKeyB?G.spKeyB(b):''; }catch(e){ return ''; } }
function isPest(b){ try{ if(G.AK&&G.AK.pest) return !!G.AK.pest(b); }catch(e){} return !!b&&(!!b.pest||PEST_LA.test(String(b.latin||''))); }
/* νερό του ψαριού: το δικό του ψάρεμα, όχι το τωρινό του χρήστη */
function fresh(b){ var p=b.prof||b.water; try{ if(G.spPfOf) p=G.spPfOf(b); }catch(e){} return /^(lake|river|ice)$/.test(p||''); }
function of(b){ if(!b) return 'other'; if(isPest(b)) return 'pest'; if(isCeph(b)) return 'ceph'; if(!String(b.species||b.latin||'').trim()) return 'other';
  var k=keyOf(b), g=ofLatin(k)||ofLatin(b.latin); if(!g) WORD.forEach(function(w){ if(!g&&w[0].test(k)) g=w[1]; });
  if(g!=='other'&&fresh(b)) return 'fresh'; /* και άγνωστο όνομα στη λίμνη είναι ψάρι γλυκού νερού· καραβίδα και χωρίς είδος στα Άλλα */
  return g||'other'; }
function add(latin,g){ if(ORDER.indexOf(g)<0) return false; (/\s/.test(latin)?ONE:GEN)[String(latin).trim().toLowerCase()]=g; return true; }
var ORDER=['big','mid','small','ceph','fresh','other','pest'];
G.AlkyonSpGroup={of:of,ofLatin:ofLatin,add:add,isCeph:isCeph,isPest:isPest,fresh:fresh,ORDER:ORDER,CEPH_LA:CEPH_LA,CEPH_NM:CEPH_NM};
if(typeof module!=='undefined'&&module.exports) module.exports=G.AlkyonSpGroup;
})(typeof window!=='undefined'?window:globalThis);
