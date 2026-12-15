/* Alkyon 4 · sect-c 1.14.230 (Πακέτο 5α): συνήθης τύπος βυθού ανά είδος, για τη ζώνη «Συνήθως συχνάζουν» της Τομής.
   Εγκρίθηκε από τον Dinos 9/12 16:26 («ό,τι νομίζεις πιο σωστό» → οι προτάσεις του πίνακα claude/alkyon-sect-c-species-table-2026-12-09.md):
   λαβράκι χωρίς «ζώνη κύματος» · παλαμίδα μόνο «ανοιχτό νερό» με το βάθος της εφαρμογής · χταπόδι/θράψαλο μόνο βάθος + βυθός (χωρίς εποχή/ώρα).
   Πηγή κάθε γραμμής: FishBase / SeaLifeBase (σελίδα summary). Κωδικοί: rock βράχος/ύφαλος · sand άμμος · posi λιβάδι · mud λάσπη · open ανοιχτό νερό · surf ζώνη κύματος · est εκβολές.
   ΧΩΡΙΣΤΑ από το SPKB (knowledge.js), ώστε κανένας βαθμός (Δείκτης, Καλύτερα σημεία) να μη διαβάζει τίποτα από εδώ.
   d: μόνο για όσα ΔΕΝ υπάρχουν στο SPKB (αλλιώς χρησιμοποιείται το d του SPKB). */
(function(){
var FB='FishBase', SLB='SeaLifeBase';
window.SPHAB={
 'Seriola dumerili':{hab:['rock','open'],src:FB},
 'Dentex dentex':{hab:['rock'],src:FB},
 'Dicentrarchus labrax':{hab:['sand','rock','mud','est'],src:FB},
 'Sparus aurata':{hab:['posi','sand','surf'],src:FB},
 'Diplodus sargus':{hab:['rock','posi','surf'],src:FB},
 'Diplodus annularis':{hab:['posi','sand'],src:FB},
 'Oblada melanura':{hab:['rock','posi'],src:FB},
 'Pagellus erythrinus':{hab:['rock','sand','mud'],src:FB},
 'Pagrus pagrus':{hab:['rock','sand'],src:FB},
 'Scorpaena porcus':{hab:['rock'],src:FB},
 'Mullus surmuletus':{hab:['rock','sand'],src:FB},
 'Lithognathus mormyrus':{hab:['sand','mud','posi'],src:FB},
 'Sarpa salpa':{hab:['rock','sand'],src:FB},
 'Mugil cephalus':{hab:['sand','mud','est'],src:FB},
 'Lichia amia':{hab:['open','est'],src:FB},
 'Sarda sarda':{hab:['open'],src:FB},
 'Scomber colias':{hab:['open'],src:FB},
 'Belone belone':{hab:['open'],src:FB},
 'Sphyraena sphyraena':{hab:['open'],src:FB},
 'Lagocephalus sceleratus':{hab:['sand','rock'],src:FB},
 'Loligo vulgaris':{hab:['open'],src:SLB},
 'Sepia officinalis':{hab:['sand','mud'],src:SLB},
 'Epinephelus marginatus':{hab:['rock'],src:FB},
 'Coryphaena hippurus':{hab:['open'],src:FB},
 'Pomatomus saltatrix':{hab:['open','sand'],src:FB},
 'Siganus rivulatus':{hab:['rock','posi'],src:FB},
 'Pterois miles':{hab:['rock'],src:FB},
 'Trachurus mediterraneus':{hab:['open'],src:FB},
 'Octopus vulgaris':{hab:['rock','sand','mud'],src:SLB,d:[0,100],n:'Χταπόδι',en:'Common octopus'},
 'Todarodes sagittatus':{hab:['open'],src:SLB,d:[80,200],n:'Θράψαλο',en:'European flying squid'},
 'Illex coindetii':{hab:['open'],src:SLB,d:[100,600],n:'Θράψαλο κόκκινο',en:'Broadtail shortfin squid'} /* nc254: SeaLifeBase summary «usually 100 - 600 m», pelagic-oceanic */
};
})();
