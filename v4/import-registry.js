/* Alkyon · μητρώο εισαγωγών (§26, import-registry, 5/12/2026)
   Κάθε μορφή αρχείου είναι ένας «parser» σε μια περιοχή (area):
     plotter  → σημεία/διαδρομές από plotter, GPS, Google Earth, πίνακα (import-view.js) και καταδύσεις από ρολόι (FIT/UDDF)
     sounder  → μετρήσεις βάθους από βυθόμετρο (sounder-parse.js)
     backup   → αντίγραφο ασφαλείας του Alkyon (tackle-core.js)
   parser = { id, area, label, needsText, match(όνομα σε πεζά, κείμενο|null) → true/false, read(είσοδος) → αποτέλεσμα, provides:[πεδία] }
   Επιλογή σε δύο βήματα, όπως πριν από το μητρώο:
     1) μόνο από το όνομα (text = null): parsers με needsText = false, με τη σειρά καταχώρισης
     2) αν δεν βρέθηκε και υπάρχει κείμενο: όλοι οι parsers, με τη σειρά, με όνομα και κείμενο
   «provides»: τι μπορεί να δώσει η μορφή. Ό,τι δεν δίνει είναι «μη διαθέσιμο» (το αποτέλεσμα έχει null, ποτέ εκτίμηση).
   Νέα μορφή = ένα AlkImport.add({...}) στο σωστό σημείο της σειράς· τίποτα άλλο. */
(function(root){
'use strict';
var FIELDS=['position','time','depth','temp','catches','route','meta'];
function create(){
  var L=[];
  function inArea(a){ return L.filter(function(p){ return p.area===a; }); }
  var R={
    FIELDS:FIELDS,
    /* before: id parser της ίδιας περιοχής πριν από τον οποίο μπαίνει ο νέος (αλλιώς στο τέλος) */
    add:function(p,before){ if(!p||!p.id||!p.area||typeof p.match!=='function') throw new Error('parser');
      L=L.filter(function(q){ return !(q.area===p.area&&q.id===p.id); });
      var i=before?L.findIndex(function(q){ return q.area===p.area&&q.id===before; }):-1;
      if(i<0) L.push(p); else L.splice(i,0,p); return p; },
    list:function(area){ return area?inArea(area):L.slice(); },
    get:function(area,id){ return inArea(area).filter(function(p){ return p.id===id; })[0]||null; },
    pick:function(area,name,text){ var n=String(name||'').toLowerCase(), A=inArea(area), i;
      for(i=0;i<A.length;i++) if(!A[i].needsText&&A[i].match(n,null)) return A[i];
      if(text==null) return null;
      for(i=0;i<A.length;i++) if(A[i].match(n,text)) return A[i];
      return null; },
    /* τι είναι διαθέσιμο από αυτή τη μορφή: {position:true, temp:false, …} */
    avail:function(p){ var o={}, pr=(p&&p.provides)||[]; FIELDS.forEach(function(f){ o[f]=pr.indexOf(f)>=0; }); return o; }
  };
  return R;
}
var API=create(); API.create=create;
if(typeof module!=='undefined'&&module.exports) module.exports=API;
else if(!root.AlkImport) root.AlkImport=API;
})(typeof window!=='undefined'?window:this);
