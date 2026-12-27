/* 1.14.48: ένα είδος, ένα όνομα. Το ίδιο ψάρι γράφεται με πολλούς τρόπους (Dentex / Common dentex / Συναγρίδα,
   Μαγιάτικο / Μινέρι, Πέρκα / Painted comber). Το spKey δίνει το ίδιο κλειδί σε όλες τις γραφές (το λατινικό όνομα),
   για να μετρούν μαζί σε ρεκόρ και στατιστικά· το spName δίνει ένα όνομα ανά γλώσσα. Τα δεδομένα δεν αλλάζουν. */
(function(){
  var EN=window.LANG==='en', M=null, L=null, N=-1, base=window.spName, baseD=window.dataName;
  /* γραφές που δεν υπάρχουν στις λίστες */
  var EXTRA={'dentex':'dentex dentex','synagrida':'dentex dentex','sea bass':'dicentrarchus labrax','seabass':'dicentrarchus labrax','amberjack':'seriola dumerili','barracuda':'sphyraena sphyraena','squid':'loligo vulgaris','calamari':'loligo vulgaris','octopus':'octopus vulgaris','grouper':'epinephelus marginatus'};
  /* κυπριακά ονόματα (από τη λίστα του Τμήματος Αλιείας) για είδη που οι άλλες λίστες έχουν με άλλο όνομα· η πλήρης λίστα φορτώνει αργότερα */
  var CYN={"γόππα":"boops boops","γύλος":"coris julis","δράκαινα":"trachinus draco","κοκκαλάρης":"squalus acanthias","κολαούζος":"polyprion americanus","κουρκούνα άσπρη":"siganus rivulatus","κουρκούνα μαύρη":"siganus luridus","λυθρίνι":"pagellus erythrinus","μάκερελ":"scomberomorus commerson","μελάνα":"oblada melanura","μινέρι":"seriola dumerili","μουγγρί":"conger conger","μουδιάστρα":"torpedo marmorata","μούρμουρος":"lithognathus mormyrus","μπαλάς":"pagellus bogaraveo","μυλοκόπι":"umbrina cirrosa","ούγενα":"diplodus puntazzo","παπαπέτρος":"zeus faber","πεζουνόψαρο":"myliobatis aquila","πιθκιαύλι":"fistularia commersonii","πιλότος":"naucrates ductor","ράζα":"raja clavata","σάρπα":"sarpa salpa","σκαθάρι":"spondyliosoma cantharus","σκορπιός":"helicolenus dactylopterus","σορκός":"diplodus sargus","σορκός φαραώ":"diplodus cervinus","στρίλια":"mullus barbatus","σφύρνα":"sphyraena sphyraena","τονάκι":"thunnus alalunga","τούνα":"thunnus thynnus","φατσούκλι":"pagellus acarne","φρίσσα":"sardinella aurita","χάννος":"serranus cabrilla","χαρατζίδα":"diplodus vulgaris","χοίρος":"balistes capriscus"};
  /* ελληνικά ονόματα που στη θάλασσα σημαίνουν άλλο ψάρι από ό,τι στο γλυκό νερό */
  var SEA={'πέρκα':'serranus scriba','λούτσος':'sphyraena sphyraena'}, LAKE={'πέρκα':'perca fluviatilis','λούτσος':'esox lucius',
    /* r-cy-2027: ονόματα των φραγμάτων που έμεναν χωρίς είδος, άρα και χωρίς τον κανόνα τους. Κοκκινοφτέρα = roach, Rutilus rutilus (πίνακας ΤΑΘΕ). «Λαυράκι» ΔΕΝ μπαίνει εδώ: στη Λίμνη Κύπρου το κρίνει η φόρμα (law) */
    'κοκκινοφτέρα':'rutilus rutilus','roach':'rutilus rutilus','rudd':'scardinius erythrophthalmus','λουτσιοπέρκα':'sander lucioperca','λουτσιόπερκα':'sander lucioperca','pikeperch':'sander lucioperca','οξύρυγχος':'acipenser gueldenstaedtii','black bass':'micropterus nigricans'};
  /* r-a1 (Dinos 15/12/2026 19:14 «Ναι»): παλιά/λάθος λατινικά → σωστά. Ψάρια που γράφτηκαν με το παλιό λατινικό (ή το βρήκε έτσι το spKey)
     μετρούν μαζί με το σωστό· οι αποθηκευμένες τιμές ΔΕΝ αλλάζουν. Η «Τούρνα» (Esox) λέγεται και «λούτσος» στη λίμνη (LAKE).
     Αστακοί (κατάλογος εμπορικών ονομασιών ΕΕ, Dinos 19:38 «Ναι»): Palinurus = «Αστακός» (ΕΛ+ΚΥ)· Homarus = «Ευρωπαϊκός αστακός» (ΕΛ: «Αστακοκαραβίδα»,
     ΚΥ: «αστακός»· στην Κύπρο «αστακοκαραβίδα» = Nephrops)· η παλιά «Καραβίδα» της εφαρμογής ήταν ο Palinurus. */
  var REN={'sparisome cretense':'sparisoma cretense','schyliorhinus canicula':'scyliorhinus canicula','trigloporus lastoviza':'chelidonichthys lastoviza','dasyatis centroura':'bathytoshia centroura','rhinobatos cemiculus':'glaucostegus cemiculus','atherinomorus lacunosus':'atherinomorus forskalii','etrumeus teres':'etrumeus golanii','pempheris vanicolensis':'pempheris rhomboidea','καραβίδα':'palinurus elephas'};
  window.spRenamed=REN;
  var OVR={}; [SEA,LAKE].forEach(function(o){ Object.keys(o).forEach(function(k){ OVR[o[k]]=1; }); });
  function cnt(){ return ((window.SPKB||[]).length)+((window.SPECIES_DB||[]).length)+((window.CY100||[]).length); }
  function lake(){ try{ return JSON.parse(localStorage.getItem('alkyon-fprof')||'""')==='lake'; }catch(e){ return false; } }
  function build(){ M={}; L={}; N=cnt();
    function rec(el,en,lat){ if(!lat) return; var lk=String(lat).trim().toLowerCase(), c=L[lk]||(L[lk]={en:'',el:''});
      var els=String(el||'').split('/').map(function(x){ return x.trim(); }).filter(Boolean), ens=String(en||'').split(/[\/,]/).map(function(x){ return x.trim(); }).filter(Boolean);
      if(!c.en&&ens[0]) c.en=ens[0]; if(!c.el&&els[0]) c.el=els[0];
      els.concat(ens,[lk]).forEach(function(x){ var k=x.toLowerCase(); if(k.length>=3&&!M[k]) M[k]=lk; }); }
    (window.SPKB||[]).forEach(function(x){ rec(x.n,x.en,x.l); }); (window.SPECIES_DB||[]).forEach(function(e){ rec(e[0],e[1],e[2]); }); (window.CY100||[]).forEach(function(x){ rec(x.n,x.e,x.l); });
    Object.keys(REN).forEach(function(k){ if(L[REN[k]]) M[k]=REN[k]; });
    Object.keys(EXTRA).forEach(function(k){ if(!M[k]&&L[EXTRA[k]]) M[k]=EXTRA[k]; });
    Object.keys(CYN).forEach(function(k){ if(!M[k]&&L[CYN[k]]) M[k]=CYN[k]; });
    var O=lake()?LAKE:SEA; Object.keys(O).forEach(function(k){ if(L[O[k]]) M[k]=O[k]; }); }
  function lat(n,pf){ if(!M||N!==cnt()) build(); var k=String(n).trim().toLowerCase(); if(pf){ var O2=pf==='lake'?LAKE:SEA; if(O2[k]&&L[O2[k]]) return O2[k]; } return M[k]||null; } /* nc263: «Πέρκα» λίμνης ≠ «Πέρκα» θάλασσας — από το ψάρεμα του ψαριού, όχι το τωρινό */
  /* το ίδιο κλειδί για κάθε γραφή του ίδιου είδους */
  window.spKey=function(n,pf){ if(!n) return ''; var k=String(n).trim().toLowerCase(); return lat(k,pf)||k; };
  window.spLatin=function(n,pf){ return n?lat(n,pf):null; };
  function name(n,prev,pf){ if(!n) return n; var s=String(n), l=lat(s,pf), c=l&&L[l];
    if(c){ if(EN){ /* 1.14.58: το όνομα του λεξικού της εφαρμογής έχει προτεραιότητα, ώστε το ίδιο ψάρι να μη λέγεται «Barracuda» σε μια οθόνη και «European barracuda» σε άλλη (εκτός από τα ονόματα που αλλάζουν θάλασσα/γλυκό νερό) */ try{ if(base&&c.el&&!OVR[l]){ var vd=base(c.el); if(vd&&vd!==c.el&&/[A-Za-z]/.test(vd)) return vd; } }catch(e){} if(c.en) return c.en; } else if(/[A-Za-z]{3}/.test(s)&&c.el) return c.el; }   /* στα ελληνικά μένει όπως το έγραψες (Μινέρι μένει Μινέρι) */
    return prev?prev(n):n; }
  window.spName=function(n){ return name(n,base); };
  if(!EN||baseD) window.dataName=function(n,pf){ return name(n,baseD,pf); }; else window.dataName=function(n,pf){ return name(n,function(x){ /* 1.14.57: στα αγγλικά και τα δολώματα/τεχνικές που γράφτηκαν ελληνικά (π.χ. «Ζωντανή σουπιά») */ try{ return window.AlkyonTr?window.AlkyonTr(x):x; }catch(e){ return x; } },pf); };
  /* nc258: στη στατιστική/ημερολόγιο οι παλιές τιμές «… από στεριά» μετρούν μαζί με τις ίδιες τεχνικές (μόνο στην ανάγνωση, τα ψάρια δεν αλλάζουν) */
  (function(){ var TC={'Spinning από στεριά':'Spinning','Βυθού από στεριά':'Βυθού','Με πλωτήρα από στεριά':'Με πλωτήρα','Σαγλαντζιά':'Σαλαγκιά'}, /* nc263 */ d0=window.dataName; window.techCanon=function(n){ var k=String(n==null?'':n).trim(); return TC[k]||n; }; if(d0) window.dataName=function(n,pf){ return d0(window.techCanon(n),pf); }; })();
})();
