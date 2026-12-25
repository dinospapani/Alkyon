/* Alkyon 4 · Οδηγός (κοινός κώδικας με την κλασική έκδοση).
   Το περιεχόμενο (είδη, τεχνικές, νόμοι, λίστα ασφαλείας, μαγαζιά) αντιγράφεται αυτούσιο από το app.js της κλασικής,
   ώστε οι δύο εκδόσεις να λένε ακριβώς τα ίδια. Τρέχει μία φορά, όταν ανοίξει πρώτη φορά ο Οδηγός. */
window.AlkyonGuideCore=function(){
'use strict';
const $=id=>document.getElementById(id);
function h(tag,props,...kids){
  const e=document.createElement(tag);
  for(const k in (props||{})){
    const v=props[k]; if(v==null||v===false) continue;
    if(k==='class') e.className=v;
    else if(k==='text') e.textContent=v;
    else if(k.slice(0,2)==='on') e.addEventListener(k.slice(2),v);
    else e.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat()){ if(c==null||c===false) continue; e.append(c.nodeType?c:document.createTextNode(String(c))); }
  return e;
}
function lsGet(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
const toast=m=>window.AK.toast(m);
async function fetchJson(url){
  const ac=new AbortController(), t=setTimeout(()=>ac.abort(),9000);
  try{ const r=await fetch(url,{signal:ac.signal}); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  finally{ clearTimeout(t); }
}
const SPECIES=[
 {n:'Λαυράκι',l:'Dicentrarchus labrax',w:'Κοντά στην ακτή, σε βράχια, λιμάνια και εκβολές.',m:'Spinning με τεχνητά, ζωντανό δόλωμα.',t:'Συχνά τα χαράματα και το σούρουπο.'},
 {n:'Τσιπούρα',l:'Sparus aurata',w:'Αμμώδεις και λασπώδεις πυθμένες, περίπου 5–30 m.',m:'Βυθού με οστρακοειδή.',t:'Πίεση που πέφτει αργά βοηθά.'},
 {n:'Σαργός',l:'Diplodus sargus',w:'Βραχώδεις ακτές και ρηχά.',m:'Βυθού με ελαφρύ μολύβι και κατάλληλο δόλωμα.',t:'Δουλεύει με λίγο κύμα που ανακατεύει τον πυθμένα.'},
 {n:'Λιθρίνι',l:'Pagellus erythrinus',w:'Αμμώδεις και λασπώδεις πυθμένες, περίπου 20–100 m.',m:'Βυθού με πολλά αγκίστρια.',t:'Συχνά σε βαθύτερα νερά.'},
 {n:'Συναγρίδα',l:'Dentex dentex',w:'Βραχώδεις πυθμένες και ύφαλοι, περίπου 20–100 m.',m:'Ζωντανό δόλωμα, jigging.',t:'Επιθετικό αρπακτικό. Θέλει γερό εξοπλισμό.'},
 {n:'Φαγκρί',l:'Pagrus pagrus',w:'Βραχώδεις και μικτοί πυθμένες, περίπου 20–100 m.',m:'Βυθού, jigging.',t:'Ψάρι βάθους, συνήθως πάνω από ύφαλο.'},
 {n:'Ροφός (ορφός)',l:'Epinephelus marginatus',w:'Βράχια και σπηλιές.',m:'Βυθού με γερή πετονιά.',t:'Απειλούμενο είδος σε πολλές περιοχές. Έλεγξε τα ισχύοντα μέτρα προστασίας πριν κρατήσεις ψάρι.',warn:'Προστασία'},
 {n:'Μαγιάτικο',l:'Seriola dumerili',w:'Ανοιχτά, γύρω από υφάλους και υποβρύχια ανάγλυφα.',m:'Jigging, ζωντανό δόλωμα.',t:'Δυνατός αγώνας. Χρειάζεται βαρύς εξοπλισμός.'},
 {n:'Κυνηγός',l:'Coryphaena hippurus',w:'Ανοιχτή θάλασσα, κοντά σε πλωτά αντικείμενα.',m:'Τρόλινγκ.',t:'Στη Μεσόγειο εμφανίζεται συνήθως από το τέλος του καλοκαιριού ως το φθινόπωρο.'},
 {n:'Λούτσος',l:'Sphyraena sphyraena',w:'Επιφάνεια ως μέσα νερά, κοντά σε ακτή και υφάλους.',m:'Τρόλινγκ, spinning.',t:'Κοφτερά δόντια. Χρησιμοποίησε ατσαλένιο ή fluorocarbon ηγέτη.'},
 {n:'Λαγοκέφαλος',l:'Lagocephalus sceleratus',w:'Εισβλητικό είδος σε όλα τα βάθη κοντά στην ακτή.',m:'Πιάνεται τυχαία σε διάφορες τεχνικές.',t:'Δηλητηριώδης. Περιέχει τετροδοτοξίνη. Δεν τρώγεται, δεν δίνεται και δεν πωλείται. Κόβει πετονιές και δαγκώνει.',warn:'Τοξικό'},
 {n:'Λεοντόψαρο',l:'Pterois miles',w:'Βράχια και ύφαλοι, σε μικρά και μεσαία βάθη.',m:'Πιάνεται τυχαία στον πυθμένα.',t:'Εισβλητικό. Τα αγκάθια είναι δηλητηριώδη. Χειρίσου με γάντια και τσιμπίδα.',warn:'Αγκάθια'},
 /* 1.14.69: είδη που έλειπαν — ξενικά της Ερυθράς (πηγές: CIESM Atlas, Iglésias & Frotté 2015, Ioannou κ.ά. 2010, EASIN) και συνηθισμένα ντόπια */
 {n:"Παπαγαλόψαρο",l:"Scarus ghobban",w:"Βραχώδεις πυθμένες ανακατεμένοι με άμμο, περίπου 1–70 m.",m:"Πιάνεται κυρίως σε δίχτυα και με ψαροντούφεκο, σπάνια σε αγκίστρι βυθού.",t:"Είδος της Ερυθράς Θάλασσας που ήρθε από τη Διώρυγα του Σουέζ· στην Κύπρο καταγράφηκε πρώτη φορά το 2010. Συνήθως γύρω στα 30 cm, φτάνει τα 75 cm. Τα θηλυκά είναι κιτρινοπορτοκαλί με γαλάζιες κάθετες ρίγες. Διαφέρει από τον ντόπιο σκάρο (Sparisoma cretense)."},
 {n:"Μπαρμπούνι Ερυθράς",l:"Parupeneus forsskali",w:"Άμμος κοντά σε βράχια και ποσειδωνίες, στα ρηχά.",m:"Ελαφρύ βυθού με μικρά αγκίστρια και σκουλήκι ή γαρίδα. Πιάνεται και σε δίχτυα.",t:"Είδος της Ερυθράς Θάλασσας, στην Κύπρο από το 2014 και πλέον εγκατεστημένο και εμπορικό. Ξεχωρίζει από τη μαύρη λωρίδα από το ρύγχος ως πίσω, τη μαύρη βούλα στη βάση της ουράς και την κίτρινη ουρά. Τρώγεται."},
 {n:"Νεμίπτερος",l:"Nemipterus randalli",w:"Αμμώδεις και λασπώδεις πυθμένες, από περίπου 20 m και βαθύτερα.",m:"Βυθού με μικρά αγκίστρια. Πιάνεται και σε τράτες και δίχτυα.",t:"Είδος της Ερυθράς Θάλασσας, στην Κύπρο καταγράφηκε το 2014. Ροδαλό, με μακρύ νήμα στον πάνω λοβό της ουράς. Τρώγεται."},
 {n:"Λαγοκέφαλος κιτρινοστικτός",l:"Torquigener flavimaculosus",w:"Ρηχά, σε άμμο και ποσειδωνίες.",m:"Πιάνεται τυχαία σε ελαφρύ βυθού.",t:"Μικρός λαγοκέφαλος της Ερυθράς Θάλασσας, στην Κύπρο από το 2010. Όπως όλοι οι λαγοκέφαλοι, δεν τρώγεται, δεν δίνεται και δεν πωλείται.",warn:"Τοξικό"},
 {n:"Μονάκανθος",l:"Stephanolepis diaspros",w:"Ρηχά, σε βράχια με φύκια και ποσειδωνίες.",m:"Πιάνεται τυχαία σε ελαφρύ βυθού και σε δίχτυα.",t:"Είδος της Ερυθράς Θάλασσας, γνωστό στην Κύπρο από το 1935. Μικρό, με τραχύ δέρμα και ένα δυνατό αγκάθι πάνω από το μάτι."},
 {n:"Θαλάσσιο γατόψαρο",l:"Plotosus lineatus",w:"Αμμώδεις και λασπώδεις πυθμένες κοντά στην ακτή. Τα μικρά κολυμπούν σε πυκνά κοπάδια σαν μπάλα.",m:"Πιάνεται τυχαία στον βυθό και σε δίχτυα.",t:"Εισβλητικό είδος «ενωσιακού ενδιαφέροντος» για την ΕΕ από το 2019· στην Κύπρο εντοπίστηκε το 2022. Τα αγκάθια στη ράχη και στα πλαϊνά πτερύγια είναι δηλητηριώδη και το τσίμπημα είναι πολύ επώδυνο. Μην το πιάσεις με γυμνά χέρια και ανάφερέ το στο Τμήμα Αλιείας.",warn:"Αγκάθια"},
 {n:"Γοφάρι (λουφάρι)",l:"Pomatomus saltatrix",w:"Κοπάδια κοντά στην ακτή, σε λιμάνια, κάβους και εκβολές.",m:"Τρόλινγκ, spinning, ζωντανό δόλωμα.",t:"Πολύ κοφτερά δόντια που κόβουν την πετονιά. Βάλε ατσαλένιο ηγέτη και πρόσεχε τα δάχτυλα στο ξαγκίστρωμα."},
 {n:"Καρβούνι",l:"Euthynnus alletteratus",w:"Κοπάδια στα ανοιχτά και κοντά στην ακτή, στην επιφάνεια.",m:"Τρόλινγκ με μικρά τεχνητά και φτερά, ρίψη σε κοπάδια που κυνηγούν.",t:"Μικρός τόνος με σκούρες βούλες κάτω από το πλαϊνό πτερύγιο και κυματιστές γραμμές στη ράχη. Ξεμάτωσέ το αμέσως και βάλ’ το σε πάγο."},
 {n:"Κοπάνι",l:"Auxis rochei",w:"Κοπάδια στην επιφάνεια, κοντά στην ακτή και στα ανοιχτά.",m:"Τρόλινγκ με μικρά φτερά και τεχνητά.",t:"Ο μικρότερος τόνος της περιοχής. Ξεμάτωσέ το αμέσως και βάλ’ το σε πάγο."},
 {n:"Κρανιός",l:"Argyrosomus regius",w:"Αμμώδεις πυθμένες, εκβολές και λιμάνια, από τα ρηχά ως μεσαία βάθη.",m:"Ζωντανό δόλωμα, βυθού, τεχνητά το σούρουπο και τη νύχτα.",t:"Μεγάλο ψάρι που θέλει γερό εξοπλισμό. Πιο δραστήριο με λίγο φως."},
 {n:"Σκορπίνα (μαύρος σκορπιός)",l:"Scorpaena porcus",w:"Ρηχά βράχια και ποσειδωνίες.",m:"Βυθού, κυρίως τη νύχτα.",t:"Τα αγκάθια είναι δηλητηριώδη. Κράτα το με πετσέτα ή τσιμπίδα και πρόσεχε στο ξαγκίστρωμα.",warn:"Αγκάθια"},
 {n:"Γαϊτανούρι",l:"Thalassoma pavo",w:"Ρηχά βραχώδη νερά.",m:"Ελαφρύ βυθού με πολύ μικρά αγκίστρια.",t:"Μικρό, πολύχρωμο ψάρι των ζεστών νερών. Συνήθως πιάνεται τυχαία."},
 {n:"Τρυγόνα",l:"Dasyatis pastinaca",w:"Αμμώδεις και λασπώδεις πυθμένες, συχνά στα ρηχά.",m:"Πιάνεται τυχαία στον βυθό.",t:"Το αγκάθι στην ουρά είναι δηλητηριώδες και μπορεί να τραυματίσει σοβαρά. Μην τη σηκώσεις στο σκάφος· κόψε την πετονιά κοντά στο αγκίστρι και άφησέ την.",warn:"Αγκάθι"},
 {n:"Χταπόδι",l:"Octopus vulgaris",e:"Common octopus",w:"Βραχώδεις και αμμώδεις πυθμένες, από τα ρηχά μέχρι περίπου 100 m. Κρύβεται σε τρύπες και κενά.",m:"Χταποδιέρα (octopus jig), κάθετη ρίψη με δόλωμα καβούρι, κιούπια. Συλλέγεται και με ψαροντούφεκο.",t:"Δυνατό και έξυπνο· αρπάζει και τραβά μέσα στη φωλιά. Μετά το πιάσιμο χρειάζεται χτύπημα και καθάρισμα πριν το μαγείρεμα.",mol:1},
 {n:"Καλαμάρι",l:"Loligo vulgaris",e:"European squid",w:"Ανοιχτά νερά και κοντά σε λιμάνια, συχνά γύρω από φώτα τη νύχτα. Βάθη από λίγα μέτρα μέχρι περίπου 100 m.",m:"Καλαμαριέρα (squid jig), ελαφριά ρίψη το σούρουπο και τη νύχτα, συχνά με φως.",t:"Εκτοξεύει μελάνι· πρόσεχε τα ρούχα και το κατάστρωμα. Καλύτερα τους ψυχρότερους μήνες.",mol:1},
 {n:"Σουπιά",l:"Sepia officinalis",e:"Common cuttlefish",w:"Αμμώδεις και λασπώδεις πυθμένες και λιβάδια ποσειδωνίας, ρηχά κοντά στην ακτή την άνοιξη.",m:"Καλαμαριέρα ή εγκι (egi) κοντά στον πυθμένα, κάθετα ή με ρίψη, τη νύχτα και την αυγή.",t:"Εκτοξεύει μελάνι. Την άνοιξη μπαίνει ρηχά για αναπαραγωγή· ελέγξτε τα ισχύοντα μέτρα και ελάχιστα μεγέθη.",mol:1},
 {n:"Μοσχιός",l:"Eledone moschata",e:"Musky octopus",w:"Αμμώδεις και λασπώδεις πυθμένες, συνήθως βαθύτερα από το χταπόδι.",m:"Συνήθως τυχαίο αλίευμα με βυθού ή από δίχτυα· δεν στοχεύεται συχνά με καλάμι.",t:"Μικρότερο από το χταπόδι, με έντονη μυρωδιά μόσχου. Έχει μία σειρά βεντούζες σε κάθε πλοκάμι.",mol:1},
 {n:"Μύδι",l:"Mytilus galloprovincialis",e:"Mediterranean mussel",w:"Βράχια, λιμάνια, πασσάλους και σχοινιά σε προστατευμένα νερά, κοντά στην επιφάνεια.",m:"Δεν ψαρεύεται με καλάμι. Συλλέγεται με το χέρι. Χρησιμοποιείται και ως δόλωμα.",t:"Μη τα συλλέγεις από λιμάνια ή βρώμικα νερά. Ρωτά για τοπικούς περιορισμούς υγιεινής και αλιείας.",mol:1},
 {n:"Πεταλίδα",l:"Patella caerulea",e:"Limpet",w:"Βράχια στη ζώνη των κυμάτων, κολλημένη στην πέτρα.",m:"Συλλέγεται με το χέρι ή με μαχαίρι από βράχια· χρησιμοποιείται και ως δόλωμα.",t:"Κρατά πολύ σφιχτά· γρήγορη κίνηση του μαχαιριού. Ελέγξτε τοπικούς κανονισμούς πριν τη συλλογή για κατανάλωση.",mol:1},
 {n:"Πίνα",l:"Pinna nobilis",e:"Noble pen shell",w:"Λιβάδια ποσειδωνίας και αμμώδεις πυθμένες, σε ρηχά βάθη.",m:"Δεν επιτρέπεται η συλλογή.",t:"Κρισίμως απειλούμενο και αυστηρά προστατευόμενο είδος. Μην το αγγίζεις ούτε να το μαζεύεις. Αν δεις ζωντανή πίνα, άφησέ την.",warn:"Προστατευόμενο",mol:1},
 {n:"Θαλάσσιος χουρμάς",l:"Lithophaga lithophaga",e:"Date mussel",w:"Ανοίγει τρύπες μέσα σε ασβεστολιθικούς βράχους κοντά στην επιφάνεια.",m:"Δεν επιτρέπεται η συλλογή.",t:"Η συλλογή του καταστρέφει τον βράχο και είναι απαγορευμένη. Μην το αγοράζεις και μην το συλλέγεις.",warn:"Απαγορευμένο",mol:1},
 {n:"Σουπιοκαλάμαρο",l:"Sepioteuthis lessoniana",e:"Bigfin reef squid",w:"Εισβλητικό είδος της Ανατολικής Μεσογείου, κοντά στην ακτή, πάνω από λιβάδια ποσειδωνίας και ρηχούς υφάλους.",m:"Καλαμαριέρα ή egi, ρίψη κοντά στην ακτή την αυγή, το σούρουπο και τη νύχτα.",t:"Μοιάζει με καλαμάρι αλλά με πλατύ πτερύγιο που τρέχει σχεδόν σε όλο το μήκος του σώματος. Εκτοξεύει μελάνι.",mol:1},
 {n:"Θράψαλο",l:"Todarodes sagittatus",e:"European flying squid",w:"Βαθύτερα νερά, συνήθως πάνω από 100 m, πάνω από ανοιχτούς πυθμένες.",m:"Σπάνια στοχεύεται από σκάφος με βαθιά καλαμαριέρα ή με πολύ βαθύ βυθού.",t:"Μεγαλύτερο από το καλαμάρι, με ρομβοειδές πτερύγιο στην ουρά.",mol:1},
 {n:"Στρείδι",l:"Ostrea edulis",e:"European flat oyster",w:"Ρηχά, προστατευμένα νερά με σκληρό πυθμένα και βράχια.",m:"Δεν ψαρεύεται με καλάμι. Συλλέγεται με το χέρι ή ψαροντούφεκο.",t:"Ελέγξε τοπικούς κανονισμούς και υγιεινή πριν από κάθε κατανάλωση. Μη συλλέγεις από ρυπασμένα νερά.",mol:1},
 {n:"Αχιβάδα",l:"Venus verrucosa",e:"Warty venus",w:"Αμμώδεις και αμμοβραχώδεις πυθμένες, σε ρηχά μέχρι μέτρια βάθη.",m:"Δεν ψαρεύεται με καλάμι. Συλλέγεται με το χέρι ή με εργαλείο στον πυθμένα.",t:"Ελέγξε τοπικούς κανονισμούς και υγιεινή πριν από κάθε κατανάλωση.",mol:1},
 {n:"Χτένι",l:"Pecten jacobaeus",e:"Great Mediterranean scallop",w:"Αμμώδεις και αμμοβραχώδεις πυθμένες, συνήθως 10–100 m.",m:"Δεν ψαρεύεται με καλάμι. Συλλέγεται με κατάδυση ή εργαλεία πυθμένα.",t:"Ελέγξε τοπικούς κανονισμούς και υγιεινή. Μη συλλέγεις από ρυπασμένα νερά.",mol:1},
 {n:"Μούρεξ",l:"Hexaplex trunculus",e:"Banded dye-murex",w:"Αμμώδεις, λασπώδεις και βραχώδεις πυθμένες, ρηχά ως μέτρια βάθη.",m:"Τυχαίο αλίευμα με κιούπια ή βυθού. Συλλέγεται και με το χέρι.",t:"Ελέγξε τοπικούς κανονισμούς και υγιεινή πριν από κάθε κατανάλωση.",mol:1},
 {n:"Τρίτωνας",l:"Charonia seguenzae",e:"Mediterranean triton",w:"Βραχώδεις πυθμένες και λιβάδια ποσειδωνίας.",m:"Δεν επιτρέπεται η συλλογή.",t:"Μεγάλο όστρακο και προστατευόμενο είδος. Μην το συλλέγεις ούτε να το αγοράζεις.",warn:"Προστατευόμενο",mol:1},
 {n:"Αστακός",l:"Palinurus elephas",e:"Common spiny lobster",w:"Βραχώδεις πυθμένες και ύφαλοι, από μέτρια μέχρι μεγάλα βάθη.",m:"Κιούπια και δίχτυα. Δεν στοχεύεται με καλάμι.",t:"Συχνά με ελάχιστο μέγεθος και απαγορευμένη περίοδο. Έλεγξε τα ισχύοντα μέτρα πριν από κάθε αλιεία.",cr:1},
 {n:"Ευρωπαϊκός αστακός",l:"Homarus gammarus",e:"European lobster",w:"Βραχώδεις πυθμένες με σπηλιές, σε μέτρια βάθη. Σπάνιος στη Μεσόγειο.",m:"Κιούπια. Δεν στοχεύεται με καλάμι.",t:"Σπάνιο και προστατευόμενο είδος σε πολλές περιοχές. Έλεγξε τα ισχύοντα μέτρα.",cr:1},
 {n:"Αρκούδα",l:"Scyllarides latus",e:"Mediterranean slipper lobster",w:"Βραχώδεις πυθμένες και ύφαλοι, ρηχά μέχρι μέτρια βάθη, συχνά τη νύχτα.",m:"Κιούπια ή βουτιά. Δεν στοχεύεται με καλάμι.",t:"Σε πολλές χώρες είναι προστατευόμενο είδος ή έχει απαγόρευση. Έλεγξε τα ισχύοντα μέτρα πριν πιάσεις.",warn:"Προστατευόμενο",cr:1},
 {n:"Γαρίδα",l:"Melicertus kerathurus",e:"Caramote prawn",w:"Αμμώδεις και λασπώδεις πυθμένες, ρηχά ως μέτρια βάθη.",m:"Συνήθως με δίχτυα και συρόμενα εργαλεία· εφαρμόζεται και ως δόλωμα.",t:"Ελέγξε τοπικούς κανονισμούς πριν από την αλιεία.",cr:1},
 {n:"Καβούρι πέτρας",l:"Eriphia verrucosa",e:"Warty crab",w:"Βράχια και ρηχά κοντά στην ακτή, κρυμμένο σε τρύπες.",m:"Συλλέγεται με το χέρι ή με κιούπι. Πολύ καλό δόλωμα για χταπόδι.",t:"Έχει δυνατές δαγκάνες· πρόσεχε τα δάχτυλα. Ελέγξε τοπικούς κανονισμούς.",cr:1},
 {n:"Γαλάζιο καβούρι",l:"Portunus segnis",e:"Blue swimmer crab",w:"Αμμώδεις πυθμένες, λιμάνια και εκβολές, ρηχά.",m:"Κιούπια, μικρά δίχτυα, και τυχαία με βυθού.",t:"Εισβλητικό είδος της Ανατολικής Μεσογείου. Πρόσεχε τις δαγκάνες και μην το ξαναρίξεις στη θάλασσα αν υπάρχει σχετική οδηγία.",cr:1},
 {n:"Αράχνη (καβούρι)",l:"Maja squinado",e:"Spiny spider crab",w:"Βραχώδεις και αμμώδεις πυθμένες, ρηχά ως μέτρια βάθη, ειδικά κατά την αναπαραγωγή.",m:"Κιούπια ή συλλογή με κατάδυση. Δεν στοχεύεται με καλάμι.",t:"Ελέγξε τοπικούς κανονισμούς, μεγέθη και απαγορευμένες περιόδους.",cr:1}
];
const SPEN={
"scarus ghobban":{w:"Rocky bottoms mixed with sand, about 1–70 m.",m:"Mostly taken in nets and by spearfishing, rarely on a bottom hook.",t:"A Red Sea species that arrived through the Suez Canal; first recorded in Cyprus in 2010. Usually around 30 cm, up to 75 cm. Females are yellow-orange with blue vertical bars. Different from the native parrotfish (Sparisoma cretense)."},
"parupeneus forsskali":{w:"Sand close to rocks and seagrass, in the shallows.",m:"Light bottom fishing with small hooks and worm or shrimp. Also taken in nets.",t:"A Red Sea species, in Cyprus since 2014 and now established and sold commercially. Told apart by the black stripe from the snout backwards, the black spot at the tail base and the yellow tail. Edible."},
"nemipterus randalli":{w:"Sandy and muddy bottoms, from about 20 m and deeper.",m:"Bottom fishing with small hooks. Also taken by trawls and nets.",t:"A Red Sea species, recorded in Cyprus in 2014. Pinkish, with a long filament on the upper tail lobe. Edible."},
"torquigener flavimaculosus":{w:"Shallow water, over sand and seagrass.",m:"Caught by accident on light bottom gear.",t:"A small Red Sea pufferfish, in Cyprus since 2010. Like all pufferfish, do not eat it, give it away or sell it.",warn:"Toxic"},
"stephanolepis diaspros":{w:"Shallow water, on weedy rocks and seagrass.",m:"Caught by accident on light bottom gear and in nets.",t:"A Red Sea species, known in Cyprus since 1935. Small, with rough skin and one strong spine above the eye."},
"plotosus lineatus":{w:"Sandy and muddy bottoms near the coast. Juveniles swim in dense ball-shaped schools.",m:"Caught by accident on the bottom and in nets.",t:"An invasive species of EU “Union concern” since 2019; detected in Cyprus in 2022. The spines on the back and side fins are venomous and the sting is very painful. Do not handle it with bare hands, and report it to the fisheries authority.",warn:"Spines"},
"pomatomus saltatrix":{w:"Schools close to the coast, around harbours, headlands and river mouths.",m:"Trolling, spinning, live bait.",t:"Very sharp teeth that cut the line. Use a wire leader and mind your fingers when unhooking."},
"euthynnus alletteratus":{w:"Schools offshore and near the coast, at the surface.",m:"Trolling with small lures and feathers, casting at feeding schools.",t:"A small tuna with dark spots below the pectoral fin and wavy lines on the back. Bleed it at once and put it on ice."},
"auxis rochei":{w:"Surface schools, near the coast and offshore.",m:"Trolling with small feathers and lures.",t:"The smallest tuna of the area. Bleed it at once and put it on ice."},
"argyrosomus regius":{w:"Sandy bottoms, river mouths and harbours, from the shallows to medium depths.",m:"Live bait, bottom fishing, lures at dusk and at night.",t:"A large fish that needs strong tackle. More active in low light."},
"scorpaena porcus":{w:"Shallow rocks and seagrass.",m:"Bottom fishing, mostly at night.",t:"The spines are venomous. Hold it with a towel or pliers and take care when unhooking.",warn:"Spines"},
"thalassoma pavo":{w:"Shallow rocky water.",m:"Light bottom fishing with very small hooks.",t:"A small, colourful warm-water fish. Usually caught by accident."},
"dasyatis pastinaca":{w:"Sandy and muddy bottoms, often in the shallows.",m:"Caught by accident on the bottom.",t:"The tail spine is venomous and can wound badly. Do not lift it into the boat; cut the line close to the hook and let it go.",warn:"Spine"},
"sepioteuthis lessoniana":{w:"Non-native species in the eastern Mediterranean, close to the coast over seagrass and shallow reefs.",m:"Squid jig or egi, cast near the coast at dawn, dusk and at night.",t:"Looks like a squid but with a broad fin running nearly the full length of the body. It squirts ink."},
"todarodes sagittatus":{w:"Deeper water, usually below 100 m, over open bottoms.",m:"Rarely targeted from a boat with a deep squid jig or very deep bottom fishing.",t:"Larger than the common squid, with a diamond-shaped tail fin."},
"ostrea edulis":{w:"Shallow sheltered water with hard bottom and rocks.",m:"Not caught with a rod. Collected by hand or spearfishing.",t:"Check local rules and hygiene before eating. Do not collect from polluted water."},
"venus verrucosa":{w:"Sandy and sandy-rocky bottoms, in shallow to moderate depths.",m:"Not caught with a rod. Collected by hand or with a bottom tool.",t:"Check local rules and hygiene before eating."},
"pecten jacobaeus":{w:"Sandy and sandy-rocky bottoms, usually 10–100 m.",m:"Not caught with a rod. Collected by diving or bottom tools.",t:"Check local rules and hygiene. Do not collect from polluted water."},
"hexaplex trunculus":{w:"Sandy, muddy and rocky bottoms, shallow to moderate depths.",m:"Incidental catch in pots or bottom fishing. Also collected by hand.",t:"Check local rules and hygiene before eating."},
"charonia seguenzae":{w:"Rocky bottoms and seagrass meadows.",m:"Collecting is not allowed.",t:"A large shell and a protected species. Do not collect or buy it.",warn:"Protected"},
"palinurus elephas":{w:"Rocky bottoms and reefs, from moderate to deeper water.",m:"Pots and nets. Not targeted with a rod.",t:"Often has a minimum size and closed season. Check current rules before fishing."},
"homarus gammarus":{w:"Rocky bottoms with caves, in moderate depths. Rare in the Mediterranean.",m:"Pots. Not targeted with a rod.",t:"Rare and protected in many areas. Check current rules."},
"scyllarides latus":{w:"Rocky bottoms and reefs, shallow to moderate depths, often at night.",m:"Pots or diving. Not targeted with a rod.",t:"Protected or banned in many countries. Check current rules before catching.",warn:"Protected"},
"melicertus kerathurus":{w:"Sandy and muddy bottoms, shallow to moderate depths.",m:"Usually with nets and trawls; also used as bait.",t:"Check local rules before fishing."},
"eriphia verrucosa":{w:"Rocks and shallows close to shore, hiding in holes.",m:"Collected by hand or with a pot. Very good bait for octopus.",t:"Strong claws: mind your fingers. Check local rules."},
"portunus segnis":{w:"Sandy bottoms, harbours and estuaries, shallow.",m:"Pots, small nets, and incidentally on bottom fishing.",t:"Non-native in the eastern Mediterranean. Mind the claws and follow local advice on release."},
"maja squinado":{w:"Rocky and sandy bottoms, shallow to moderate depths, especially when breeding.",m:"Pots or collecting by diving. Not targeted with a rod.",t:"Check local rules, sizes and closed seasons."},
"octopus vulgaris":{w:"Rocky and sandy bottoms, from shallows to about 100 m. Hides in holes and crevices.",m:"Octopus jig, vertical drop with crab bait, pots. Also taken by spearfishing.",t:"Strong and clever: it grabs and pulls into its den. Needs tenderising and cleaning before cooking."},
"loligo vulgaris":{w:"Open water and near harbours, often around lights at night. From a few metres to about 100 m.",m:"Squid jig, light casting at dusk and at night, often with a light.",t:"It squirts ink: mind your clothes and the deck. Best in the cooler months."},
"sepia officinalis":{w:"Sandy and muddy bottoms and seagrass meadows; shallow near the coast in spring.",m:"Squid jig or egi near the bottom, vertical or cast, at night and dawn.",t:"It squirts ink. It comes in shallow to breed in spring; check current rules and minimum sizes."},
"eledone moschata":{w:"Sandy and muddy bottoms, usually deeper than the common octopus.",m:"Usually an incidental catch on bottom fishing or in nets; rarely targeted with a rod.",t:"Smaller than the common octopus, with a musky smell. One row of suckers on each arm."},
"mytilus galloprovincialis":{w:"Rocks, harbours, piles and ropes in sheltered water, near the surface.",m:"Not caught with a rod. Collected by hand. Also used as bait.",t:"Do not collect from harbours or polluted water. Check local hygiene and fishing restrictions."},
"patella caerulea":{w:"Rocks in the wave zone, stuck to the stone.",m:"Collected by hand or with a knife from rocks; also used as bait.",t:"Holds very tight; use a quick knife motion. Check local rules before collecting for eating."},
"pinna nobilis":{w:"Seagrass meadows and sandy bottoms in shallow water.",m:"Collecting is not allowed.",t:"Critically endangered and strictly protected. Do not touch or collect it. If you see a living one, leave it alone.",warn:"Protected"},
"lithophaga lithophaga":{w:"Bores into limestone rock close to the surface.",m:"Collecting is not allowed.",t:"Collecting destroys the rock and is prohibited. Do not buy or collect it.",warn:"Prohibited"},
'dicentrarchus labrax':{w:'Close to shore, on rocks, in harbours and estuaries.',m:'Spinning with lures, live bait.',t:'Often at dawn and dusk.'},
'sparus aurata':{w:'Sandy and muddy bottoms, roughly 5–30 m.',m:'Bottom fishing with shellfish.',t:'Slowly falling pressure helps.'},
'diplodus sargus':{w:'Rocky shores and shallows.',m:'Bottom fishing with a light sinker and suitable bait.',t:'Works well with a little swell stirring up the bottom.'},
'pagellus erythrinus':{w:'Sandy and muddy bottoms, roughly 20–100 m.',m:'Bottom fishing with multiple hooks.',t:'Often in deeper water.'},
'dentex dentex':{w:'Rocky bottoms and reefs, roughly 20–100 m.',m:'Live bait, jigging.',t:'Aggressive predator. Needs strong tackle.'},
'pagrus pagrus':{w:'Rocky and mixed bottoms, roughly 20–100 m.',m:'Bottom fishing, jigging.',t:'Deep-water fish, usually over a reef.'},
'epinephelus marginatus':{w:'Rocks and caves.',m:'Bottom fishing with strong line.',t:'Endangered in many areas. Check the current protection rules before keeping a fish.',warn:'Protected'},
'seriola dumerili':{w:'Open water, around reefs and underwater structures.',m:'Jigging, live bait.',t:'Powerful fight. Needs heavy tackle.'},
'coryphaena hippurus':{w:'Open sea, near floating objects.',m:'Trolling.',t:'In the Mediterranean usually from late summer to autumn.'},
'sphyraena sphyraena':{w:'Surface to mid-water, near the coast and reefs.',m:'Trolling, spinning.',t:'Sharp teeth. Use a steel or fluorocarbon leader.'},
'lagocephalus sceleratus':{w:'Invasive species at all depths near the coast.',m:'Caught by accident with various techniques.',t:'Poisonous. Contains tetrodotoxin. Do not eat, give away or sell. It cuts lines and bites.',warn:'Toxic'},
'pterois miles':{w:'Rocks and reefs, in shallow and medium depths.',m:'Caught by accident on the bottom.',t:'Invasive. The spines are venomous. Handle with gloves and pliers.',warn:'Spines'}
};
const strip=x=>(x||'').toLowerCase().replace(/ς/g,'σ').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const CY=(window.CY100||[]);
const CYL={}; CY.forEach(c=>{const k=c.l.toLowerCase(); if(!CYL[k]) CYL[k]=c;});
const CYN=new Set(CY.map(c=>String(c.n||'').trim())); /* m-sp-names: οι κυπριακές γραφές που μπήκαν στο species.js («Σαργός / Σορκός») δεν αλλάζουν το όνομα του Οδηγού· μπαίνουν στο alt από το CY100 όπως πριν */
const DB=(window.SPECIES_DB||[]).map(r=>{ const ps=r[0]?String(r[0]).split('/').map(x=>x.trim()).filter(Boolean):[], kp=ps.filter(x=>!CYN.has(x)); return {el:kp.length?kp.join(' / '):(ps[0]||null),en:r[1],la:r[2],k:''}; });
for(const c of CY){
  const row=DB.find(x=>x.la.toLowerCase()===c.l.toLowerCase());
  if(row){ if(!row.el) row.el=c.n; if(!row.en) row.en=c.e; row.alt=(row.alt||'')+' '+c.n; }
  else DB.push({el:c.n,en:c.e,la:c.l,k:''});
}
const MOLL=SPECIES.filter(x=>x.mol), CRUS=SPECIES.filter(x=>x.cr);
for(const x of MOLL.concat(CRUS)){ if(!DB.some(r=>r.la.toLowerCase()===x.l.toLowerCase())) DB.push({el:x.n,en:x.e||'',la:x.l,k:''}); }
const SPALIAS={'illex coindetii':'flying squid','ommastrephidae':'flying squid'}; /* nc256: λέξεις αναζήτησης που δεν είναι στο επίσημο όνομα */
DB.forEach(x=>{x.k=strip((x.el||'')+' '+(x.en||'')+' '+x.la+' '+(x.alt||'')+' '+(SPALIAS[String(x.la).toLowerCase()]||''));});
const DETAIL={}; SPECIES.forEach(x=>DETAIL[x.l.toLowerCase()]=x);
function searchDB(q,max){
  q=strip(q.trim()); if(!q) return [];
  const out=[];
  for(const sp of DB){ const i=sp.k.indexOf(q); if(i<0) continue; const w=i===0||/[ \/]/.test(sp.k[i-1]); out.push([w?0:1,sp]); }
  out.sort((a,b)=>a[0]-b[0]);
  return out.slice(0,max).map(x=>x[1]);
}
const dispName=sp=>sp.el||sp.en;
const shownName=sp=>window.LANG==='en'?(sp.en||sp.el):(sp.el||sp.en);
const matchSp=txt=>{ const n=strip((txt||'').trim()); if(!n) return null; return DB.find(d=>(d.el&&(strip(d.el)===n||strip(d.el).split('/').some(w=>w.trim()===n)))||(d.en&&strip(d.en)===n)) /* m-sp-names: και κάθε γραφή χωριστά («Λαβράκι / Λαυράκι» → «Λαβράκι») */||DB.find(d=>d.alt&&strip(d.alt).split(/[\/,;]/).some(w=>w.trim()===n))||null; };
let gbifSeen=[];
async function gbifSearch(q){
  const j=await fetchJson('https://api.gbif.org/v1/species/search?q='+encodeURIComponent(q)+'&rank=SPECIES&status=ACCEPTED&datasetKey=d7dddbf4-2cf0-4f39-9b2a-bb099caae36c&limit=15');
  const FISH=['Actinopterygii','Elasmobranchii','Holocephali','Petromyzonti','Cephalaspidomorphi','Sarcopterygii','Chondrichthyes'];
  return (j.results||[]).filter(r=>FISH.includes(r.class)&&(r.canonicalName||r.scientificName)).map(r=>{
    const v=(r.vernacularNames||[]).find(x=>x.language==='eng'); 
    return {el:null,en:v?v.vernacularName:(r.canonicalName||r.scientificName),la:r.canonicalName||r.scientificName,k:''};
  });
}
let imgP=null;
function loadFishImgs(){ if(window.FISH_IMG) return Promise.resolve(); if(!imgP) imgP=new Promise(r=>{const s=document.createElement('script');s.src='../fish-photos.js';s.onload=()=>r();s.onerror=()=>{imgP=null;r();};document.head.append(s);}); return imgP; }

/* Φωτογραφίες ειδών που δεν είναι στο βιβλίο του Τμήματος Αλιείας: από Wikipedia/Wikimedia Commons, φορτώνονται online όταν ανοίγεις το είδος και αποθηκεύονται στο κινητό */
const WP_KEY='alkyon-wikipic';
function wikiPic(la){
  const k=(la||'').trim(); if(!k) return Promise.resolve(null);
  let c={}; try{ c=JSON.parse(localStorage.getItem(WP_KEY)||'{}'); }catch(e){}
  if(c[k]!==undefined) return Promise.resolve(c[k]||null);
  if(!navigator.onLine) return Promise.resolve(null);
  return fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(k.replace(/\s+/g,'_')),{headers:{'Accept':'application/json'}})
    .then(r=>r.ok?r.json():null).then(j=>{
      const src=j&&j.thumbnail&&j.thumbnail.source, page=j&&j.content_urls&&j.content_urls.desktop&&j.content_urls.desktop.page;
      const v=src&&j.type!=='disambiguation'?{src:src,page:page||''}:0;
      try{ c[k]=v; localStorage.setItem(WP_KEY,JSON.stringify(c)); }catch(e){}
      return v||null;
    }).catch(()=>null);
}
/* species-country (1.14.145, Dinos 6/12): τα μεγέθη του `MIN` (minOf) είναι της Κύπρου (Τμήμα Αλιείας). Φαίνονται (ετικέτα «Ελάχ. N cm», φίλτρο
   «Ελάχιστο μέγεθος», κουμπί «Κύπρος (Τμήμα Αλιείας)», κείμενο «Τα 100 είδη…») ΜΟΝΟ όταν η χώρα είναι Κύπρος: η θέση σου είναι στην Κύπρο ή
   η χώρα (Προφίλ / από τη θέση) είναι Κύπρος. Αλλού: η λίστα της περιοχής (spRegDef), χωρίς μεγέθη, και γραμμή «Δες τα ελάχιστα μεγέθη στο Οδηγός › Νόμοι».
   Το «Ελευθέρωσε» (noKeep) είναι γενικό (τόνος/ξιφίας με ποσοστώσεις, λαγοκέφαλοι τοξικοί, καρχαρίες/σαλάχια): μένει για όλους. */
function spIsCy(){ try{ const A=window.AK; if(!A) return false; const p=A.lastPos?A.lastPos():null;
  if(p&&typeof p.lat==='number'&&A.region&&A.region(p.lat,p.lon)==='cy') return true; return (A.country?A.country():'')==='cy'; }catch(e){ return false; } }
let spCy=true;
function spBadges(sp){ const en=window.LANG==='en', b=h('span',{class:'spbd'}), mn=spCy?minOf(sp.la):0, k=kbOf(sp.la);
  if(noKeep(sp)) b.append(h('i',{class:'bd no',text:en?'Release':'Ελευθέρωσε'}));
  else if(mn) b.append(h('i',{class:'bd mn',text:/^Palinur/.test(sp.la||'')?(en?'Min carapace 9 cm':'Ελάχ. κέλυφος 9 cm'):sp.la==='Homarus gammarus'?(en?'Min 30 cm · carapace 10.5':'Ελάχ. 30 cm · κέλυφος 10,5'):(en?'Min ':'Ελάχ. ')+mn+' cm'})); /* r-a1 Α: αστακοί όπως ο νόμος (κέλυφος) */
  if(k&&k.m&&k.m[new Date().getMonth()]>=2) b.append(h('i',{class:'bd ss',text:en?'In season':'Εποχή του'}));
  if(k&&k.d) b.append(h('i',{class:'bd dp',text:k.d[0]+'–'+k.d[1]+' m'}));
  return b.children.length?b:null; }
function spItem(sp){
  const d0=DETAIL[(sp.la||'').toLowerCase()], d=d0&&window.LANG==='en'&&SPEN[d0.l.toLowerCase()]?Object.assign({},d0,SPEN[d0.l.toLowerCase()]):d0, cy=CYL[(sp.la||'').toLowerCase()];
  const slug=(sp.la||'').trim().replace(/\s+/g,'-');
  const fb=h('a',{href:'https://www.fishbase.se/summary/'+encodeURIComponent(slug)+'.html',target:'_blank',rel:'noopener',text:'FishBase'});
  const body=d?h('dl',{class:'dl'},h('dt',{text:'Πού'}),h('dd',{text:d.w}),h('dt',{text:'Πώς'}),h('dd',{text:d.m}),h('dt',{text:'Σημείωση'}),h('dd',{text:d.t}))
    :h('p',{class:'muted',text:'Δεν υπάρχει αναλυτική περιγραφή στην εφαρμογή. Δες περισσότερα στο '}) ;
  if(!d&&!cy) body.append(fb);
  const ci=cy?CY.indexOf(cy):-1; const pic=h('img',{class:'gdimg',alt:cy?cy.n:'',hidden:true});
  const det=h('details',{class:'sp'},
    h('summary',{},h('span',{class:'spn'},h('b',{text:cy?((window.LANG==='en'&&cy.e)?cy.e:cy.n):(d?((window.LANG==='en'&&(d.mol||d.cr)&&sp.en)?sp.en:d.n):(window.LANG==='en'?(sp.en||dispName(sp)):dispName(sp)))}),d&&d.warn?h('span',{class:'tag',text:d.warn}):null,(sp.el&&sp.en&&!d&&!cy&&window.LANG!=='en')?h('span',{class:'muted',text:' · '+sp.en}):null,spBadges(sp)),h('span',{class:'lat',text:sp.la})),
    h('div',{class:'body'},cy?h('p',{text:(window.LANG==='en'&&window.CY100EN&&window.CY100EN[cy.l])||cy.t}):null,cy?h('p',{class:'note',text:'Πηγή: «Τα 100 σημαντικότερα είδη ψαριών των κυπριακών θαλασσών», Τμήμα Αλιείας και Θαλασσίων Ερευνών, Κύπρος.'}):null,(d&&cy)?h('h3',{text:'Πρακτικά για το ψάρεμα',style:'margin-top:10px'}):null,d?body:(cy?null:body)));
  det.querySelector('.body').prepend(pic);
  if(ci<0&&sp.la) det.addEventListener('toggle',()=>{ if(!det.open||pic.src||pic._w) return; pic._w=1; wikiPic(sp.la).then(r=>{ if(r&&r.src){ pic.src=r.src; pic.hidden=false; if(r.page&&!det.querySelector('.spcr')){ const c=h('p',{class:'note spcr'}); const en=window.LANG==='en'; c.append(en?'Photo: ':'Φωτογραφία: ',h('a',{href:r.page,target:'_blank',rel:'noopener',text:'Wikipedia / Wikimedia Commons'}),en?' (author and licence on the page).':' (δημιουργός και άδεια στη σελίδα).'); pic.after(c); } } }); });
  if(ci>=0) det.addEventListener('toggle',()=>{ if(!det.open||pic.src) return; loadFishImgs().then(()=>{const u=(window.FISH_IMG||[])[ci]; if(u){pic.src=u;pic.hidden=false;}}); });
  return det;
}
let enP=null;
function loadEN(){ if(window.LANG!=='en'||window.CY100EN) return Promise.resolve(); if(!enP) enP=window.AlkyonPacks.need(['species-cy100-en']).then(()=>true,()=>{ enP=null; return false; }); return enP; }   /* 1.14.133: από το pack (εφεδρεία cy100-en.js) */
let spReg=null;
/* worldwide (1.14.118, audit §2.5): η αρχική περιοχή ειδών από τη θέση/χώρα. «100 είδη Κύπρου» μόνο στην Κύπρο (και ως κουμπί για όλους).
   Λίμνη → Γλυκά νερά. Χωρίς θέση: Κύπρος/Ελλάδα από τη χώρα, αλλιώς «Όλα». */
function spRegDef(){ try{ const A=window.AK, p=A&&A.lastPos?A.lastPos():null, c=A&&A.country?A.country():'';
  if(A&&A.prof&&A.prof()==='lake') return 'f';
  if(p&&typeof p.lat==='number'){ if(A.region&&A.region(p.lat,p.lon)==='cy') return 'cy'; if(window.regionAt){ const r=window.regionAt(p.lat,p.lon); if(r) return r; } }
  if(c==='cy') return 'cy'; if(c==='gr') return 'm'; }catch(e){} return '*'; }
/* 1.12.15: φίλτρα και ετικέτες: ελάχιστο μέγεθος (rules.js), εποχή και βάθος (knowledge.js), δεν κρατιούνται */
let spF='all';
function kbOf(la){ const l=(la||'').toLowerCase(); return (window.SPKB||[]).find(k=>(k.l||'').toLowerCase()===l)||null; }
function noKeep(sp){ const la=(sp.la||'').toLowerCase(), n=((sp.el||'')+' '+(sp.en||'')).toLowerCase(); return /^(thunnus thynnus|xiphias gladius)$/.test(la)||/^(lagocephalus|torquigener|sphoeroides) /.test(la)||/καρχαρ|γαλεό|σκυλόψαρ|σαλάχ|τρυγόνα|shark|\bray\b|skate|stingray/.test(n)||/^(carcharhinus|prionace|isurus|mustelus|squalus|raja|dasyatis|myliobatis|torpedo|scyliorhinus|galeorhinus|hexanchus|alopias|sphyrna|lamna|rhinobatos|glaucostegus|pteroplatytrygon|gymnura|aetomylaeus) /.test(la); }
function inSeason(sp){ const k=kbOf(sp.la); return !!(k&&k.m&&k.m[new Date().getMonth()]>=2); }
function spFilter(list){ if(spF==='all') return list; return list.filter(sp=>spF==='season'?inSeason(sp):spF==='min'?(spCy&&minOf(sp.la)>0):spF==='nokeep'?noKeep(sp):true); }
function spFBar(){ const en=window.LANG==='en'; let bar=$('spFs'); if(!bar){ bar=h('div',{class:'spregs spfs',id:'spFs',role:'group','aria-label':en?'Filter':'Φίλτρο'}); $('spRegs').after(bar); }
  bar.replaceChildren(); const MN=en?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μάρ','Απρ','Μάι','Ιούν','Ιούλ','Αύγ','Σεπ','Οκτ','Νοέ','Δεκ'];
  [['all',en?'All':'Όλα'],['season',(en?'In season · ':'Τώρα πιάνεται · ')+MN[new Date().getMonth()]],['min',en?'Minimum size':'Ελάχιστο μέγεθος'],['nokeep',en?'Not allowed to keep':'Δεν κρατιούνται']].filter(x=>spCy||x[0]!=='min').forEach(([k,t])=>{
    bar.append(h('button',{type:'button',class:'chip sm','aria-pressed':String(spF===k),text:t,onclick:()=>{ spF=k; renderSpecies(); }})); }); }
/* species-country: εκτός Κύπρου, μία γραμμή με κουμπί προς Οδηγός › Νόμοι (εκεί είναι τα ελάχιστα μεγέθη της χώρας) */
function spLawHint(){ const en=window.LANG==='en'; let e=$('spLaw'); if(spCy){ if(e) e.remove(); return; }
  if(!e){ e=h('p',{class:'note splaw',id:'spLaw'}); $('spCount').after(e); }
  e.replaceChildren(en?'Minimum sizes depend on the country: see ':'Τα ελάχιστα μεγέθη εξαρτώνται από τη χώρα: δες ',h('button',{type:'button',class:'linkbtn',text:en?'Guide › Law':'Οδηγός › Νόμοι',onclick:()=>{ const b=document.querySelector('#tab-guide .seg:not(.lawc) button[data-g=law]')||document.querySelector('button[data-g=law]'); if(b) b.click(); }}),'.'); }
function spRegBar(){
  const en=window.LANG==='en'; let bar=$('spRegs'); if(!bar){ bar=h('div',{class:'spregs',id:'spRegs',role:'group','aria-label':en?'Region':'Περιοχή'}); $('spQ').after(bar); }
  bar.replaceChildren();
  (spCy?[['cy',en?'Cyprus (Dept. of Fisheries)':'Κύπρος (Τμήμα Αλιείας)']]:[]).concat([['mol',en?'Molluscs':'Μαλάκια'],['cr',en?'Crustaceans':'Καρκινοειδή'],['*',en?'All':'Όλα']]).concat((window.SPECIES_REGIONS||[]).map(r=>[r[0],en?r[2]:r[1]])).forEach(([k,t])=>{
    bar.append(h('button',{type:'button',class:'chip','aria-pressed':String(spReg===k),text:t,onclick:()=>{ spReg=k; renderSpecies(); }}));
  });
  try{ const on=bar.querySelector('[aria-pressed=true]'); if(on) bar.scrollLeft=Math.max(0,on.offsetLeft-12); }catch(e){}
}
function renderSpecies(extra){
  spCy=spIsCy();
  if(spReg==null||(!spCy&&spReg==='cy')){ spReg=spRegDef(); if(!spCy&&spReg==='cy') spReg='*'; }
  if(!spCy&&spF==='min') spF='all';
  spRegBar();
  if(window.LANG==='en'&&!window.CY100EN&&!renderSpecies._w){ renderSpecies._w=1; loadEN().then(()=>{ renderSpecies._w=0; renderSpecies(extra); }); }
  const q=$('spQ').value.trim(); const L=$('spList'); L.replaceChildren();
  { const en=window.LANG==='en'; $('spCount').textContent=(q||!spCy?'':(en?'The 100 species of Cyprus waters (Dept. of Fisheries). ':'Τα 100 είδη των κυπριακών θαλασσών (Τμήμα Αλιείας). '))+(en?'In the database: '+DB.length+' species, indicative list.':'Στη βάση: '+DB.length+' είδη, ενδεικτική λίστα.'); }
  let list;
  if(!q&&(spReg==='mol'||spReg==='cr')){
    const en=window.LANG==='en'; list=(spReg==='mol'?MOLL:CRUS).map(x=>({el:x.n,en:x.e||'',la:x.l}));
    $('spCount').textContent=(spReg==='mol'?(en?'Molluscs · ':'Μαλάκια · '):(en?'Crustaceans · ':'Καρκινοειδή · '))+list.length+(en?' species. General guidance only: check local rules, sizes and closed seasons.':' είδη. Γενική καθοδήγηση: έλεγξε τοπικούς κανονισμούς, μεγέθη και απαγορευμένες περιόδους.');
  }
  else if(!q&&spReg!=='cy'){
    const rg=window.SPECIES_REG||{}, en=window.LANG==='en';
    list=DB.filter(sp=>spReg==='*'||(rg[(sp.la||'').toLowerCase()]||'m').indexOf(spReg)>=0).sort((a,b)=>strip(shownName(a)).localeCompare(strip(shownName(b)),en?'en':'el')).map(sp=>({el:sp.el,en:sp.en||'',la:sp.la}));
    const rn=spReg==='*'?(en?'All species':'Όλα τα είδη'):(((window.SPECIES_REGIONS||[]).find(r=>r[0]===spReg)||[])[en?2:1]||'');
    $('spCount').textContent=rn+' · '+list.length+(en?' species. Regions are indicative; it does not mean fishing the species is allowed there.':' είδη. Οι περιοχές είναι ενδεικτικές· δεν σημαίνει ότι επιτρέπεται η αλιεία του είδους εκεί.');
  }
  else if(!q){
    list=CY.slice().sort((x,y)=>x.n.localeCompare(y.n,'el')).map(c=>({el:c.n,en:c.e,la:c.l}));
    SPECIES.forEach(x=>{ if(!CYL[x.l.toLowerCase()])list.push({el:x.n,en:x.e||'',la:x.l}); });
  }
  else list=searchDB(q,60).concat(Array.isArray(extra)?extra.filter(e=>!DB.some(d=>d.la.toLowerCase()===e.la.toLowerCase())):[]);
  spFBar(); spLawHint(); const tot=list.length; list=spFilter(list);
  if(spF!=='all') $('spCount').textContent=list.length+(window.LANG==='en'?' of ':' από ')+tot+(window.LANG==='en'?' species':' είδη')+(spF==='season'?(window.LANG==='en'?' usually caught this month (indicative, from general knowledge).':' που συνήθως πιάνονται αυτόν τον μήνα (ενδεικτικά, από γενική γνώση).'):spF==='min'?(window.LANG==='en'?' with a legal minimum size (Cyprus).':' με ελάχιστο νόμιμο μέγεθος (Κύπρος).'):spCy?(window.LANG==='en'?' that may not be kept: release them.':' που δεν επιτρέπεται να κρατήσεις: ελευθέρωσέ τα.'):(window.LANG==='en'?' that are usually protected, under quota or toxic: release them, and check the local rules.':' που συνήθως προστατεύονται, έχουν ποσόστωση ή είναι τοξικά: ελευθέρωσέ τα, και έλεγξε τους τοπικούς κανόνες.'));
  for(const sp of list) L.append(spItem(sp));
  if(!L.children.length) L.append(h('div',{class:'empty',text:spF!=='all'?(window.LANG==='en'?'No species with this filter here.':'Κανένα είδος με αυτό το φίλτρο εδώ.'):'Κανένα είδος δεν ταιριάζει. Δοκίμασε αναζήτηση online.'}));
  $('spOnline').hidden=q.length<3;
}
$('spOnline').addEventListener('click',async()=>{
  const b=$('spOnline'); b.disabled=true; b.textContent='Αναζήτηση…';
  try{ const r=await gbifSearch($('spQ').value.trim()); renderSpecies(r); if(!r.length) toast('Δεν βρέθηκαν ψάρια online.'); }
  catch(e){ toast('Η online αναζήτηση δεν δούλεψε.'); }
  b.disabled=false; b.textContent='Αναζήτηση online (GBIF)';
});
$('spQ').addEventListener('input',()=>renderSpecies());
const TECH=[
 {n:'Βυθού',d:'Καλάμι με μολύβι και ένα ή περισσότερα αγκίστρια κοντά στον πυθμένα. Κατάλληλο για σαργούς, τσιπούρες, λιθρίνια.',g:'Καλάμι 2,4–3 m, πετονιά 0,25–0,35 mm, μολύβι ανάλογα με το ρεύμα.'},
 {n:'Jigging',d:'Κάθετη κίνηση μεταλλικού τεχνητού κοντά σε ύφαλο ή κατωφλι. Καλό για συναγρίδες και μαγιάτικα.',g:'Κοντό καλάμι jigging, μηχανισμός με καλή τριβή, braid, jigs 60–200 g.'},
 {n:'Τρόλινγκ',d:'Τράβηγμα τεχνητών πίσω από το σκάφος με σταθερή ταχύτητα. Για κυνηγούς, λούτσους και άλλα επιφανειακά.',g:'Ταχύτητα περίπου 4–7 κόμβοι, ηγέτες ανθεκτικοί στα δόντια.'},
 {n:'Spinning',d:'Ρίψη και μάζεμα τεχνητών κοντά στη ακτογραμμή ή πάνω από ρηχούς υφάλους. Για λαυράκια και λούτσους.',g:'Καλάμι 2,1–2,7 m, braid 0,15–0,25 mm, ηγέτης fluorocarbon.'},
 {n:'Ζωντανό δόλωμα',d:'Ζωντανό ψαράκι σε αγκίστρι, ελεύθερο ή στον πυθμένα. Για μεγάλα αρπακτικά.',g:'Δυνατό καλάμι, ηγέτης ανάλογα με το είδος, καλή φροντίδα του δολώματος.'}
];
function renderTech(){
  const L=$('g-tech'); L.replaceChildren();
  for(const t of TECH) L.append(h('div',{class:'card'},h('h3',{text:t.n}),h('p',{text:t.d}),h('div',{class:'note',text:'Εξοπλισμός: '+t.g})));
  L.append(h('p',{class:'note',text:'Οι τιμές είναι ενδεικτικές. Προσάρμοσέ τες στο σημείο, το ψάρι-στόχο και το ρεύμα.'}));
}
const CHECKS=['Σωσίβια για όλους στο σκάφος','VHF και φορτισμένο κινητό','Φάρμακα και κουτί πρώτων βοηθειών','Πυρσοί και σήμα κινδύνου','Άγκυρα και αρκετό σχοινί','Καύσιμο με εφεδρεία','Νερό και προστασία από τον ήλιο','Τσιμπίδα και γάντια για αγκάθια','Πρόγνωση καιρού ελεγμένη','Ενημέρωση κάποιου στη στεριά για τη διαδρομή'];
function renderChecks(){
  const saved=lsGet('alkyon-checks',{}); const C=$('checks'); C.replaceChildren();
  CHECKS.forEach((t,i)=>{
    const id='ck'+i, cb=h('input',{type:'checkbox',id:id});
    cb.checked=!!saved[i];
    cb.addEventListener('change',()=>{const s2=lsGet('alkyon-checks',{});s2[i]=cb.checked;lsSet('alkyon-checks',s2);});
    C.append(h('div',{class:'chk'},cb,h('label',{for:id,text:t})));
  });
}
document.querySelectorAll('#tab-guide .seg:not(.lawc) button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('#tab-guide .seg:not(.lawc) button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  for(const g of ['species','tech','law','safety','shops']) $('g-'+g).hidden=(g!==b.dataset.g);
  if(b.dataset.g==='law'){ const c=lawPick(); if(c!==lawC||lawPos()!==lawSeg.pos){ lawC=c; renderLaw(); } }   /* law-tabs: η θέση μπορεί να άλλαξε από το προηγούμενο άνοιγμα */
}));
/* ---------- Law (Cyprus) ---------- */
const MIN=window.MIN_SIZES||{};
function minOf(la){ if(!la) return 0; if(MIN[la]) return MIN[la]; const g=la.split(' ')[0]; if(g==='Chelon'||g==='Liza'||g==='Oedalechilus') return MIN['Mugil spp.']||0; return MIN[g+' spp.']||MIN[g+' sp.']||0; }
function lnk(href,text){return h('a',{href:href,target:'_blank',rel:'noopener',text:text});}
function lawCard(title,items,src){
  return h('div',{class:'card'},h('h3',{text:title}),h('ul',{class:'law'},items.map(x=>h('li',{},x))),src?h('div',{class:'note',style:'margin-top:8px'},'Πηγή: ',src):null);
}
/* law-tabs (1.14.136, απόφαση Dinos 5/12): οι Νόμοι είναι ίδιοι για κάθε χρήστη, χωρίς σταθερά κουμπιά Κύπρου/Ελλάδας.
   Ανοίγουν στη χώρα της θέσης (ξαναϋπολογίζεται κάθε φορά που ανοίγεις «Νόμοι»)· αν η θέση δεν είναι γνωστή, στη χώρα του Προφίλ·
   αλλιώς ζητούν χώρα. Κουμπιά: η χώρα της θέσης και η τελευταία που διάλεξες· όλες οι άλλες (και Κύπρος/Ελλάδα) στο «Άλλη χώρα…». */
const LAWLAST='alkyon-law-last';
let lawManual='';   /* ό,τι διάλεξες σε αυτό το άνοιγμα της εφαρμογής */
function lawPos(){ try{ const p=AK.lastPos&&AK.lastPos(); if(!p||typeof p.lat!=='number') return ''; const c=AK.countryAt?AK.countryAt(p.lat,p.lon):null;
  if(c&&c!=='xx') return c; if(c==null){ const l=lsGet('alkyon-country-last',''); return /^[a-z]{2}$/.test(l)?l:''; } return ''; }catch(e){ return ''; } }
function lawSetting(){ const c=lsGet('alkyon-country','auto'); return c&&c!=='auto'&&/^[a-z]{2}$/.test(c)?c:''; }
function lawPick(){ return lawManual||lawPos()||lawSetting()||''; }
function lawChoose(c){ lawManual=c; lawC=c; if(c) lsSet(LAWLAST,c); renderLaw(); }
let lawC=lawPick();   /* '' = άγνωστη → επιλογή χώρας */
/* law-one (1.14.143, Dinos 6/12): ΕΝΑ κουμπί με τη χώρα που βλέπεις + ▾ (πριν: δύο κουμπιά, η θέση και η τελευταία επιλογή, π.χ. «Κύπρος 📍 | Ελλάδα»).
   Το κουμπί είναι η ίδια η λίστα (select πάνω του, αόρατο): πρώτα «📍 <χώρα θέσης> (η θέση σου)», μετά «Με οδηγό», «Όλες οι χώρες».
   Η σειρά επιλογής μένει του law-tabs (lawPick): επιλογή σε αυτό το άνοιγμα → θέση → Προφίλ → ερώτηση. */
function lawSeg(L){
  const EN=window.LANG==='en', W=window.ALKYON_LAWS||{}, nm=c=>AK.countryName?AK.countryName(c):c.toUpperCase();
  const pos=lawPos(); lawSeg.pos=pos; const hasPos=pos&&pos!=='xx';
  const cur=lawC?nm(lawC)+(lawC===pos?' 📍':''):(EN?'Choose a country':'Διάλεξε χώρα');
  const sel=h('select',{class:'lawsel'+(lawC?'':' need'),'aria-label':(EN?'Country: ':'Χώρα: ')+(lawC?nm(lawC)+(lawC===pos?(EN?' (your location)':' (η θέση σου)'):''):(EN?'not chosen':'δεν έχει επιλεγεί')),onchange:e=>{ if(e.target.value) lawChoose(e.target.value); }});
  if(!lawC) sel.append(h('option',{value:'',text:EN?'Choose a country…':'Διάλεξε χώρα…'}));
  if(hasPos) sel.append(h('option',{value:pos,class:'lawpos',text:'📍 '+nm(pos)+(EN?' (your location)':' (η θέση σου)')}));
  const all=(AK.COUNTRIES||[]).filter(c=>c!==pos).map(c=>[c,nm(c)]).sort((a,b)=>a[1].localeCompare(b[1],EN?'en':'el'));
  const g1=h('optgroup',{label:EN?'With a guide':'Με οδηγό'}), g2=h('optgroup',{label:EN?'All countries':'Όλες οι χώρες'});
  all.forEach(x=>{ (x[0]==='cy'||x[0]==='gr'||(W[x[0]]&&!W[x[0]].part)?g1:g2).append(h('option',{value:x[0],text:x[1]})); }); sel.append(g1,g2);
  sel.value=lawC||'';
  L.append(h('div',{class:'lawbar'},h('label',{class:'lawone'+(lawC?'':' need')},h('span',{class:'lawcur','aria-hidden':'true',text:cur}),h('span',{class:'lawdd','aria-hidden':'true',text:'▾'}),sel)));
  if(!lawC) L.append(h('div',{class:'card lawask'},h('p',{text:EN?'Your location is not known yet. Choose the country where you fish from «Other country…» to see its rules.':'Η θέση σου δεν είναι ακόμα γνωστή. Διάλεξε από το «Άλλη χώρα…» τη χώρα όπου ψαρεύεις για να δεις τους κανόνες της.'})));
  /* πάντα, για κάθε χώρα */
  L.append(h('div',{class:'card lawwarn'},h('p',{text:EN?'Always check the official websites and current regulations of the country before you fish. Rules change, have local exceptions, and this summary is only a guide, not legal advice.':'Πάντα να ελέγχεις τις επίσημες σελίδες και τους ισχύοντες κανονισμούς της χώρας πριν ψαρέψεις. Οι κανόνες αλλάζουν, έχουν τοπικές εξαιρέσεις, και αυτή η περίληψη είναι μόνο οδηγός, όχι νομική συμβουλή.'})));
}
/* 1.14.131 (Packs β, βήμα 2): οι νόμοι (Κύπρος/Ελλάδα και άλλες χώρες) έρχονται από τα packs (packs/laws-local.json, packs/laws-world.json)
   μέσω του packs.js. Αν αποτύχει κάτι (παλιά cache, χωρίς σήμα και χωρίς αντίγραφο), φορτώνονται τα παλιά laws-local.js / laws-world.js,
   που μένουν μέχρι το τελευταίο βήμα του (β). Το apply() δεν γράφει ποτέ πάνω σε ό,τι υπάρχει ήδη. */
let lawsP=null;
function lawsScript(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=()=>res(); s.onerror=()=>{ s.remove(); rej(new Error(src)); }; document.head.append(s); }); }
/* 1.14.133: μέσα από τον κοινό φορτωτή AlkyonPacks.need (packs.js, με εφεδρεία τα laws-local.js / laws-world.js) */
function lawsLoad(){
  if(!lawsP){
    lawsP=(window.AlkyonPacks?Promise.resolve():lawsScript('../packs.js'))
      .then(()=>window.AlkyonPacks.need(['laws-local','laws-world']))
      .then(()=>{ const S=window.ALKYON_PACK_SRC||{}; window.ALKYON_LAWS_SRC=S['laws-local']==='js'||S['laws-world']==='js'?'js':'packs'; const L=$('g-law'); if(L&&L.isConnected) renderLaw(); },()=>{ lawsP=null; });
  }
  return lawsP;
}
/* 1.11.5: άλλες χώρες, από το laws-world.js (από 1.14.131 μέσω packs) */
function emLines(c,X,t,EN){
  let e=null; try{ const R=window.AlkyonRegion; if(R&&R.emergency&&c&&c!=='xx'){ R.emergencyLoad&&R.emergencyLoad().catch(()=>{}); e=R.emergency({pos:null,iso:c}); if(e.iso!==c) e=null; } }catch(x){ e=null; }
  if(!e||e.source==='fallback') return [X&&X.sos?t(X.sos):(EN?'112 works in most countries · VHF channel 16 at sea':'Το 112 λειτουργεί στις περισσότερες χώρες · VHF κανάλι 16 στη θάλασσα')];
  const out=[(EN?'Call ':'Κάλεσε ')+e.call.join(EN?' or ':' ή ')+(EN?' · VHF channel 16 at sea':' · VHF κανάλι 16 στη θάλασσα')];
  /* m-emg-b1: και οι χωριστοί αριθμοί (π.χ. Ισραήλ: Αστυνομία 100 · Ασθενοφόρο 101 · Πυροσβεστική 102) και η σημείωση της χώρας, όπως στο φύλλο SOS */
  const pa=[['police',EN?'Police':'Αστυνομία'],['amb',EN?'Ambulance':'Ασθενοφόρο'],['fire',EN?'Fire':'Πυροσβεστική']].filter(k=>e[k[0]]).map(k=>k[1]+' '+e[k[0]]); if(pa.length>1) out.push(pa.join(' · '));
  if(Array.isArray(e.note)&&e.note[EN?1:0]) out.push(e.note[EN?1:0]);
  (e.sea||[]).forEach(x=>out.push((Array.isArray(x.n)?(EN?x.n[1]:x.n[0]):x.n)+': '+x.tel+(x.v===false?(EN?' (check locally)':' (έλεγξε τοπικά)'):'')+(Array.isArray(x.note)&&x.note[EN?1:0]?' · '+x.note[EN?1:0]:'')));
  if(!e.v) out.push(EN?'Numbers from a public list; check locally.':'Αριθμοί από δημόσιο κατάλογο· έλεγξε τοπικά.');
  return out;
}
function renderLawW(L,c){
  const EN=window.LANG==='en', t=x=>Array.isArray(x)?(EN?x[1]:x[0]):x, W=window.ALKYON_LAWS, nm=c&&c!=='xx'&&AK.countryName?AK.countryName(c):'';
  if(!W){ lawsLoad(); L.append(h('p',{class:'note',text:'…'})); return; }
  const X=W[c], src=a=>(a||[]).flatMap((x,i)=>[i?' · ':'',lnk(x[0],x[1])]);
  if(!X||!X.cards.length){
    L.append(h('div',{class:'card'},h('p',{text:nm?(EN?'We do not have a checked guide for '+nm+' yet. We add countries one by one, only from official sources.':'Δεν έχουμε ακόμα ελεγμένο οδηγό για: '+nm+'. Προσθέτουμε χώρες σιγά σιγά, μόνο από επίσημες πηγές.'):(EN?'Choose a country above.':'Διάλεξε χώρα πάνω.')}),
      h('p',{text:EN?'Before fishing, ask the fisheries authority or the coast guard of the area.':'Πριν ψαρέψεις, ρώτα την αρχή αλιείας ή το λιμεναρχείο της περιοχής.'}),
      X&&X.off?h('p',{class:'note'},EN?'Official: ':'Επίσημα: ',...src(X.off)):null));
  } else {
    L.append(h('div',{class:'card'},h('p',{text:(EN?'Summary for recreational sea fishing in '+nm+', checked on ':'Περίληψη για ερασιτεχνικό ψάρεμα στη θάλασσα: '+nm+', ελεγμένη στις ')+X.ck.split('-').reverse().join('/')+(EN?'. Only what we found in official sources is listed; anything missing, check locally.':'. Γράφουμε μόνο ό,τι βρήκαμε σε επίσημες πηγές· ό,τι λείπει, έλεγξέ το τοπικά.')}),
      X.off?h('p',{class:'note'},EN?'Official: ':'Επίσημα: ',...src(X.off)):null));
    X.cards.forEach(k=>L.append(lawCard(t(k.t),k.i.map(t),k.src?src(k.src):null)));
  }
  if(X&&X.eu&&window.ALKYON_LAWS_EU){ const E=window.ALKYON_LAWS_EU; L.append(lawCard(t(E.t),E.i.map(t),src(E.src))); }
  /* r-sos (15/12/2026): οι αριθμοί από το packs/emergency.json (AlkyonRegion), όχι κείμενο μόνο για 6 χώρες */
  L.append(lawCard(EN?'Emergency':'Έκτακτη ανάγκη',emLines(c,X,t,EN)));
  L.append(h('div',{class:'card lawwarn'},h('p',{text:EN?'Always check the official websites and regulations before fishing.':'Πάντα να ελέγχεις τις επίσημες σελίδες και τους κανονισμούς πριν ψαρέψεις.'})));
}
const MIN_EU={'Dicentrarchus labrax':25,'Diplodus annularis':12,'Diplodus puntazzo':18,'Diplodus sargus':23,'Diplodus vulgaris':18,'Engraulis encrasicolus':9,'Epinephelus spp.':45,'Lithognathus mormyrus':20,'Merluccius merluccius':20,'Mullus spp.':11,'Pagellus acarne':17,'Pagellus bogaraveo':33,'Pagellus erythrinus':15,'Pagrus pagrus':18,'Polyprion americanus':45,'Sardina pilchardus':11,'Scomber spp.':18,'Solea vulgaris':20,'Sparus aurata':23,'Trachurus spp.':15};
/* 1.14.129 (Packs β): οι κάρτες νόμων Κύπρου και Ελλάδας είναι δεδομένα στο laws-local.js (ΕΛ/EN μαζί)· εδώ μένουν μόνο όσες φτιάχνονται από άλλα δεδομένα */
function lawMinGR(L){
  const rows=Object.keys(MIN_EU).map(la=>{const c=CYL[la.toLowerCase()]; return [c?c.n:la,la,MIN_EU[la]];}).sort((a,b)=>a[0].localeCompare(b[0],'el'));
  L.append(h('div',{class:'card'},h('h3',{text:'Ελάχιστα μεγέθη (ολικό μήκος)'}),
    h('div',{class:'bar',style:'grid-template-columns:1fr auto;font-weight:600'},h('span',{text:'Είδος'}),h('span',{text:'cm'})),
    rows.map(r=>h('div',{class:'bar',style:'grid-template-columns:1fr auto'},h('span',{},r[0],' ',h('i',{class:'muted',text:r[1]})),h('span',{class:'n',text:String(r[2])}))),
    h('div',{class:'note',style:'margin-top:8px'},'Πηγή: Καν. (ΕΚ) 1967/2006, Παράρτημα III (ισχύει σε όλη την ΕΕ στη Μεσόγειο). Για το ψαροντούφεκο ισχύει και το όριο των 150 g. Μπορεί να υπάρχουν και εθνικά όρια για άλλα είδη: έλεγξε με το Λιμενικό.')));
}
function renderLawGR(L){ lawLocal(L,'gr'); }
/* 1.13.3: τοπικές απαγορεύσεις ανά Λιμενική Αρχή (gr-local.js), η πιο κοντινή πρώτη */
let grlLoading=false;
function grLocalCard(){
  /* 1.14.130: στα αγγλικά με τα αγγλικά των δεδομένων (a.e, r[4]) και τις ίδιες μεταφράσεις περιόδων με το φύλλο του χάρτη (extras.js) */
  const EN=window.LANG==='en', T2=(el,en)=>EN?en:el, GL=window.AK&&AK.grLocal, rTx=r=>GL&&GL.rTx?GL.rTx(r):(EN&&r[4]?r[4]:r[1]), wEn=t=>GL&&GL.wEn?GL.wEn(t):t, nm=a=>EN&&a.e?a.e:a.n;
  const G=window.GR_LOCAL, box=h('div',{class:'card'},h('h3',{text:T2('Τοπικές απαγορεύσεις Λιμενικών Αρχών','Local prohibitions of Port Authorities')}),
    h('p',{text:T2('Σε πολλά λιμάνια απαγορεύεται κάθε ψάρεμα, ή επιτρέπεται μόνο από συγκεκριμένα σημεία (π.χ. Καβάλα: μόνο ανάμεσα στην αποβάθρα Νο 1 και Νο 3 μπροστά από το Τελωνείο). Εδώ είναι ό,τι αφορά τον ερασιτέχνη από τις σελίδες του Λιμενικού. Στον χάρτη, με το επίπεδο «Απαγορεύσεις», τα λιμάνια έχουν σήμα ⚓ και οι περιοχές με συντεταγμένες φαίνονται με χρώμα· κατά την έξοδο έρχεται ειδοποίηση.',
      'In many harbours all fishing is banned, or allowed only from certain spots (e.g. Kavala: only between quay No 1 and No 3, in front of the Customs House). Here is what concerns recreational fishers from the Hellenic Coast Guard pages, summarised and translated from Greek. On the map, with the «Restrictions» layer, harbours have a ⚓ sign and areas with coordinates are coloured; on a trip you get an alert.')}));
  if(!G){ if(!grlLoading){ grlLoading=true; const done=()=>{ if(lawC==='gr') renderLaw(); };   /* 1.14.140: από το pack region-gr-local (εφεδρεία gr-local.js) */
      if(window.AlkyonPacks) window.AlkyonPacks.need(['region-gr-local']).then(done,()=>{ grlLoading=false; }); else { const sc=document.createElement('script'); sc.src='../gr-local.js'; sc.onload=done; document.head.append(sc); } }
    box.append(h('p',{class:'muted',text:T2('Φόρτωση…','Loading…')})); return box; }
  const p=window.AK&&AK.lastPos&&AK.lastPos(), dk=a=>p?Math.hypot((a.c[0]-p.lat)*111,(a.c[1]-p.lon)*111*Math.cos(p.lat*Math.PI/180)):0;
  const list=G.a.slice().sort((x,y)=>p?dk(x)-dk(y):nm(x).localeCompare(nm(y),EN?'en':'el'));
  const IC={x:'⛔',ok:'✅',s:'🤿',b:'🏖',o:'ℹ️'};
  list.forEach((a,i)=>box.append(h('details',{class:'sp',style:'margin-top:8px',open:(p&&i===0&&dk(a)<40)?'':null},
    h('summary',{},h('b',{text:nm(a)}),p?h('span',{class:'muted',text:Math.round(dk(a))+' km'}):null),
    h('div',{style:'padding:0 14px 12px'},h('ul',{class:'law'},a.r.map(r=>h('li',{},IC[r[0]]+' '+rTx(r)+' ',h('span',{class:'muted',text:'('+(r[2]&&r[2]!=='—'?wEn(r[2])+' · ':'')+r[3]+')'})))),
      h('p',{class:'note'},lnk('https://alieia.hcg.gr/prohibitions/local/'+a.k+'.php',T2('Σελίδα Λιμενικού','Coast Guard page'))))) ));
  box.append(h('div',{class:'note',style:'margin-top:10px'},(G.todo&&G.todo.length?T2('Δεν έχουμε ακόμα περάσει: ','Not added yet: ')+G.todo.join(', ')+'. ':T2('Όλες οι Λιμενικές Αρχές του χάρτη του Λιμενικού (','All Port Authorities on the Coast Guard map (')+G.a.length+'). ')+T2('Ο ','The '),lnk(G.idx,T2('χάρτης τοπικών απαγορεύσεων του Λιμενικού','Coast Guard map of local prohibitions')),T2(' έχει και τους κανόνες για επαγγελματικά εργαλεία.',' also has the rules for commercial gear.')));
  box.append(h('div',{class:'note',style:'margin-top:6px'},T2('Πηγή: Λιμενικό Σώμα, alieia.hcg.gr › Τοπικές απαγορεύσεις, ελέγχθηκε ','Source: Hellenic Coast Guard, alieia.hcg.gr › Local prohibitions, checked ')+G.ck.split('-').reverse().join('/')+T2('. Σύντομη απόδοση· ισχύει η απόφαση της κάθε Λιμενικής Αρχής.','. Short summary; the decision of each Port Authority applies.')));
  return box;
}
function lawMinCY(L){
  const rows=Object.keys(MIN).map(la=>{const c=CYL[la.toLowerCase()]; return [c?c.n:la,la,MIN[la]];}).sort((a,b)=>a[0].localeCompare(b[0],'el'));
  L.append(h('div',{class:'card'},h('h3',{text:'Ελάχιστα μεγέθη (ολικό μήκος)'}),
    h('div',{class:'bar',style:'grid-template-columns:1fr auto;font-weight:600'},h('span',{text:'Είδος'}),h('span',{text:'cm'})),
    rows.map(r=>h('div',{class:'bar',style:'grid-template-columns:1fr auto'},h('span',{},r[0],' ',h('i',{class:'muted',text:r[1]})),h('span',{class:'n',text:String(r[2])}))),
    h('div',{class:'note',style:'margin-top:8px'},'Πηγή: πίνακας ελάχιστων μεγεθών του Τμήματος Αλιείας και Θαλασσίων Ερευνών (gov.cy), ελεγμένος στις 23/10/2026. Τα όρια ισχύουν και για τα είδη του ίδιου γένους (π.χ. κέφαλοι, σαφρίδια, ορφοί). Δεν περιλαμβάνονται ακόμα όλα τα είδη του πίνακα. Για όσα δεν αναγράφονται, ρώτα το ΤΑΘΕ.')));
}
function lawZonesCY(L){
  const ZONES=window.ZONES||[]; if(!window.ZONES&&!renderLaw.zl){ renderLaw.zl=1; window.AlkyonPacks.need(['region-cy']).then(()=>{ if(lawC==='cy') renderLaw(); },()=>{ renderLaw.zl=0; }); }   /* 1.14.133: από το pack region-cy */ /* 1.11.0: χωρίς να έχει ανοίξει πρώτα ο χάρτης */
  L.append(h('div',{class:'card'},h('h3',{text:'Περιοχές απαγόρευσης ('+ZONES.length+')'}),
    h('p',{class:'note',text:'Τα όρια είναι από το αρχείο «Fishing_restricted_areas» (KMZ) του Cy-FIS και φαίνονται κόκκινα στον χάρτη. Οι ημερομηνίες ισχύος του αρχείου δεν είναι γνωστές και τα διατάγματα αλλάζουν. Πριν ψαρέψεις κοντά σε προστατευόμενη περιοχή, έλεγξε το Cy-FIS και τον νόμο που αναγράφεται.'}),
    ZONES.slice().sort((x,y)=>x.n.localeCompare(y.n,'el')).map(z=>h('div',{class:'item',style:'margin-top:8px'},h('div',{},h('b',{text:z.n}),h('div',{class:'meta',text:z.d})),h('div',{class:'acts'},h('button',{class:'btn ghost sm',type:'button',text:'Χάρτης',onclick:()=>showZone(z)})))),
    h('div',{class:'note',style:'margin-top:8px'},lnk('https://apps.apple.com/app/id1510935028','Cy-FIS (iPhone)'),' · ',lnk('https://play.google.com/store/apps/details?id=cyprus.dfmr.fishing','Cy-FIS (Android)'))));
}
const LAW_DYN={cy:{min:lawMinCY,zones:lawZonesCY},gr:{min:lawMinGR,grlocal:L=>L.append(grLocalCard())}};
function lawLocal(L,c){
  const D=window.ALKYON_LAWS_LOCAL, EN=window.LANG==='en', t=x=>EN?x[1]:x[0];
  if(!D){ lawsLoad(); L.append(h('p',{class:'note',text:'…'})); return; }
  D[c].blocks.forEach(k=>{
    if(k.dyn) LAW_DYN[c][k.dyn](L);
    else if(k.p) L.append(h('div',{class:'card'},h('p',{text:t(k.p)})));
    else if(k.links) L.append(h('div',{class:'card'},h('h3',{text:t(k.t)}),h('ul',{class:'law'},k.links.map(x=>h('li',{},lnk(x.u,t(x.n)))))));
    else L.append(lawCard(t(k.t),k.i.map(t),k.src.map(x=>Array.isArray(x)?t(x):lnk(x.u,t(x.n)))));
  });
  /* r-eu-2027 (Dinos 23/12/2026, brief Ε): η κάρτα «Κανόνες της ΕΕ» φαίνεται και σε Κύπρο / Ελλάδα (χέλι, κυνηγός) */
  if(window.ALKYON_LAWS_EU){ const E=window.ALKYON_LAWS_EU; L.append(h('div',{class:'laweu'},lawCard(t(E.t),E.i.map(t),(E.src||[]).flatMap((x,i)=>[i?' · ':'',lnk(x[0],x[1])])))); }   /* μέσα σε .laweu: το αποτύπωμα των νόμων (packs-b-laws) μετρά μόνο τις κάρτες του laws-local.js */
}
function renderLaw(){
  const L=$('g-law'); L.replaceChildren(); lawSeg(L);
  if(!lawC) return;   /* law-tabs: άγνωστη χώρα → μόνο η επιλογή */
  if(lawC==='gr'){ renderLawGR(L); return; }
  if(lawC!=='cy'){ renderLawW(L,lawC); return; }   /* 1.11.5: άλλες χώρες */
  lawLocal(L,'cy');
}

/* μαγαζιά */
$('sShops').addEventListener('click',()=>{
  const go=(la,lo,z)=>{ const q='fishing+tackle+store'; window.open('https://www.google.com/maps/search/'+q+(la!=null?'/@'+la.toFixed(5)+','+lo.toFixed(5)+','+z+'z':''),'_blank','noopener'); };
  const fallback=()=>{ const c=window.AK&&AK.lastPos(); if(c) go(c.lat,c.lon,13); else go(null,null,0); };
  if(!navigator.geolocation){ fallback(); return; }
  navigator.geolocation.getCurrentPosition(p=>go(p.coords.latitude,p.coords.longitude,14),fallback,{enableHighAccuracy:false,timeout:8000,maximumAge:300000});
});
renderSpecies(); renderTech(); renderChecks(); renderLaw();
return {renderSpecies:renderSpecies,minOf:minOf,matchSp:matchSp,DB:DB,shownName:shownName,strip:strip};
};
