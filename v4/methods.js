/* Alkyon · m-methods (27/12/2026, m-fishctx-start2 §4): ΜΙΑ λίστα μεθόδων ψαρέματος για το Νέο ψάρι και την Έναρξη εξόδου. Μόνο δεδομένα, χωρίς DOM.
   METH, SQM: ήρθαν αυτούσια από το bite-form.js. Οι ελληνικές τιμές είναι αυτές που αποθηκεύονται στα ψάρια: ΔΕΝ αλλάζουν.
   GROUP: μέθοδος → ομάδα τεχνικής της Έναρξης (lure.js TOPT), για κουτιά και σετ. null = καμία ομάδα, μένει ό,τι διάλεξε ο χρήστης.
   ΝΕΑ ΜΕΘΟΔΟΣ: γράψε και την ομάδα της (ή null), αλλιώς κοκκινίζει το tests/unit/m-methods.test.mjs. */
(function(root,factory){ var F=factory(); if(typeof module==='object'&&module.exports) module.exports=F; else root.AKMethods=F; })(this,function(){
'use strict';
  var METH={boat:[['vert','m-vert','Καθετή','Vertical','jig, δόλωμα στον βυθό, τσαπαρί','jigs, bait drop, sabiki',['Βυθού','Καθετή με ζωντανό','Τσαπαρί','Jigging','Slow jigging','Light jigging (LJ)','Micro jigging','Tai Rubber','Inchiku','Tenya','Ika Metal','Drifting','Καθετή ρηχή','Καθετή βαθιά']], /* nc250: αρματωσιές (ζόκα, φύλακες, βελόνα) και «Ζωντανό δόλωμα» μόνο στο «Σε τι τσίμπησε»· παλιά ψάρια με αυτές τις τιμές δείχνουν το κείμενό τους όπως πριν */
      ['troll','m-troll','Συρτή','Trolling','σκάφος σε κίνηση','boat moving',['Συρτή αφρού','Συρτή βυθού','Συρτή με ζωντανό','Συρτή με φύλακα','Συρτή με downrigger','Συρτή καλαμαριών']],
      ['cast','m-cast','Ρίψεις','Casting','spinning, eging, popping','spinning, eging, popping',['Spinning','Καλαμαριέρα','Light / ultralight','Popping / stickbait']],
      ['float','m-float','Πλωτήρας','Float','δόλωμα σε φελλό','bait under a float',['Με πλωτήρα']],
      ['octo','m-octo','Χταπόδι','Octopus','σαλαγκιά, πρακαρόλα','drag lure, drag-line',['Σαλαγκιά','Πρακαρόλα']]],
    /* nc257 (Dinos 12/12 10:27 + 4 εξωτερικοί): ίδια τιμή για την ίδια τεχνική σε σκάφος/στεριά/λίμνη (το «από στεριά» το λέει το «Ψάρεμα»)· εικόνες στεριάς/λίμνης· υπότιτλοι = στυλ */
    shore:[['cast','s-cast','Ρίψεις','Casting','spinning, LRF, eging, jig','spinning, LRF, eging, jig',['Spinning','Light / ultralight','Καλαμαριέρα','Jigging','Popping / stickbait','Drop shot','Texas / Carolina']], /* nc263: το τσαπαρί από ακτή πάει κάτω από φελλό ή κάθετα, όχι ρίψη */
      ['surf','s-surf','Βυθού / surf','Bottom / surf','surf casting, βυθού, πεταχτάρι','surf casting, bottom, hand line',['Surf casting','Βυθού','Feeder','Πεταχτάρι (πετονιά χειρός)']],
      ['apiko','s-apiko','Απίκο / πλωτήρας','Pole & float','απίκο, φελλός, ζωντανό, ψωμί','pole, float, live bait, bread',['Με πλωτήρα','Απίκο','Εγγλέζικο (waggler)','Μπολονέζ','Ζωντανό δόλωμα','Φελλός με ψωμί / ζύμη','Πεταχτάρι με ψωμί','Τσαπαρί']],
      ['octo','s-octo','Χταπόδι','Octopus','χταποδιέρα από ακτή','octopus jig from shore',['Χταποδιέρα από ακτή','Χταποδόσχοινο']]],
    lake:[['float','l-float','Πλωτήρας','Float','φελλός, waggler, ψωμί','float, waggler, bread',['Με πλωτήρα','Waggler','Ψωμί στην επιφάνεια (κυπρίνος)']],['bottom','l-bottom','Βυθού','Bottom','δόλωμα, feeder (κυπρίνος)','bait, feeder (carp)',['Βυθού με δόλωμα','Feeder / κυπρίνος','Method feeder','Hair rig']],
      ['cast','l-cast','Ρίψεις','Casting','spinning, soft plastic, spinner','spinning, soft plastic, spinner',['Spinning','Soft plastic (black bass)','Μικρό spinner (πέρκα)','Drop shot','Texas / Carolina / Ned','Επιφάνειας (topwater)','Fly fishing']]],
    spear:[['spear','m-spear','Ψαροντούφεκο','Spearfishing','','',['Αναμονή','Περιπλάνηση','Τρύπες και φωλιές','Βαθιά κατάδυση','Στην επιφάνεια','Βουτιά από πάνω (πτώση)','Στον κυματισμό','Χταπόδι με το χέρι']]]};
  var SQM={sq:{boat:['squid','m-squid','Καλαμάρια','Squid','καθετή, συρτή, eging','vertical, trolling, eging',['Καθετή με καλαμαριέρες','Συρτή καλαμαριών','Καλαμαριέρα','Tip run','Ζωντανό ψαράκι με φελλό']],
      shore:['squid','s-squid','Καλαμάρια','Squid','eging, φελλός','eging, float',['Καλαμαριέρα','Καλαμαριέρα με φελλό','Ζωντανό ψαράκι με φελλό']]},
    thr:{boat:['flysq','m-flysq','Θράψαλα','Flying squid','βαθιά καθετή','deep vertical',['Θραψαλιέρες βαθιά','Καθετή με καλαμαριέρες']]},
    cut:{boat:['cuttle','m-cuttle','Σουπιές','Cuttlefish','αργά στον βυθό','slow near the bottom',['Καλαμαριέρα αργά στον βυθό','Καθετή σε ποσειδωνία','Αργή συρτή σουπιάς','Ζωντανή γαρίδα ή ψαράκι']],
      shore:['cuttle','s-cuttle','Σουπιές','Cuttlefish','αργά στον βυθό','slow near the bottom',['Καλαμαριέρα αργά στον βυθό','Ζωντανή γαρίδα ή ψαράκι']]}};
  var GROUP={
   boat:{'Βυθού':'vert','Καθετή με ζωντανό':'vert','Τσαπαρί':'vert','Drifting':'vert','Καθετή ρηχή':'vert','Tenya':'vert','Καθετή βαθιά':'deep',
     'Jigging':'jig','Slow jigging':'jig','Light jigging (LJ)':'jig','Micro jigging':'jig','Tai Rubber':'jig','Inchiku':'jig','Ika Metal':'squid',
     'Συρτή αφρού':'troll','Συρτή βυθού':'troll','Συρτή με ζωντανό':'troll','Συρτή με φύλακα':'troll','Συρτή με downrigger':'troll','Συρτή καλαμαριών':'troll','Αργή συρτή σουπιάς':'troll',
     'Καλαμαριέρα':'squid','Καθετή με καλαμαριέρες':'squid','Tip run':'squid','Θραψαλιέρες βαθιά':'squid','Καλαμαριέρα αργά στον βυθό':'squid','Καθετή σε ποσειδωνία':'squid',
     'Spinning':null,'Light / ultralight':null,'Popping / stickbait':null,'Με πλωτήρα':null,'Σαλαγκιά':null,'Πρακαρόλα':null,'Ζωντανό ψαράκι με φελλό':null,'Ζωντανή γαρίδα ή ψαράκι':null},
   shore:{'Spinning':'cast','Light / ultralight':'cast','Jigging':'cast','Popping / stickbait':'cast','Drop shot':'cast','Texas / Carolina':'cast',
     'Surf casting':'bottom','Βυθού':'bottom','Feeder':'bottom','Πεταχτάρι (πετονιά χειρός)':'bottom',
     'Καλαμαριέρα':'squid','Καλαμαριέρα με φελλό':'squid','Καλαμαριέρα αργά στον βυθό':'squid','Χταποδιέρα από ακτή':'octo','Χταποδόσχοινο':'octo',
     'Με πλωτήρα':null,'Απίκο':null,'Εγγλέζικο (waggler)':null,'Μπολονέζ':null,'Ζωντανό δόλωμα':null,'Φελλός με ψωμί / ζύμη':null,'Πεταχτάρι με ψωμί':null,'Τσαπαρί':null,'Ζωντανό ψαράκι με φελλό':null,'Ζωντανή γαρίδα ή ψαράκι':null},
   lake:{'Spinning':'cast','Soft plastic (black bass)':'cast','Μικρό spinner (πέρκα)':'cast','Drop shot':'cast','Texas / Carolina / Ned':'cast','Επιφάνειας (topwater)':'cast',
     'Βυθού με δόλωμα':'bottom','Feeder / κυπρίνος':'bottom','Method feeder':'bottom','Hair rig':'bottom',
     'Fly fishing':null,'Με πλωτήρα':null,'Waggler':null,'Ψωμί στην επιφάνεια (κυπρίνος)':null}};
  /* όλες οι τιμές ενός τύπου, μία φορά η καθεμία */
  function all(pr){ var o=[], add=function(L){ (L||[]).forEach(function(m){ m[6].forEach(function(v){ if(o.indexOf(v)<0) o.push(v); }); }); }; if(!Object.prototype.hasOwnProperty.call(METH,pr)) return o; add(METH[pr]); Object.keys(SQM).forEach(function(g){ if(SQM[g][pr]) add([SQM[g][pr]]); }); return o; }
  /* ομάδα ή null (καμία)· άγνωστος τύπος, άγνωστη τιμή, ψαροντούφεκο = null, ποτέ μαντεψιά */
  function group(pr,v){ var g=Object.prototype.hasOwnProperty.call(GROUP,pr)?GROUP[pr]:null; return g&&Object.prototype.hasOwnProperty.call(g,v)?g[v]:null; }
  return {METH:METH,SQM:SQM,GROUP:GROUP,all:all,group:group};
});
