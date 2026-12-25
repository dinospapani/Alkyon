/* Alkyon 4 · perf-fix 1.14.229 (Πακέτο 6, πρόταση 1 · Dinos 9/12 16:22 «πριν»): λιγότερη μνήμη στο παρασκήνιο.
   Όταν η εφαρμογή κρυφτεί (άλλη εφαρμογή / οθόνη κλειδωμένη) και ΔΕΝ υπάρχει ενεργή έξοδος:
   - σβήνονται τα πλακίδια του χάρτη από τη μνήμη (ξανάρχονται από το cache όταν γυρίσεις),
   - μικραίνουν στο ελάχιστο οι μεγάλοι καμβάδες καιρού (άνεμος/κύμα/θερμοκρασία· ξαναζωγραφίζονται όταν γυρίσεις).
   Σε ενεργή έξοδο δεν αγγίζεται τίποτα (ασφάλεια, GPS, χάρτης πορείας). Κανένα δεδομένο δεν χάνεται. */
(function(){
'use strict';
var B=window.AK; if(!B) return;
var WAIT=0, tm=0, freed=null; /* μέτρηση 9/12: στο Android οι χρονομετρητές παγώνουν στο παρασκήνιο → η απελευθέρωση γίνεται αμέσως μόλις κρυφτεί η εφαρμογή */
function M(){ try{ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }catch(e){ return null; } }
function onTrip(){ try{ var sf=B.ls.get('alkyon-safe',null); return !!(sf&&sf.active); }catch(e){ return true; } }
function free(force){ tm=0; if((!document.hidden&&force!==true)||freed||onTrip()) return; var map=M(), f={tiles:[],cv:[]};
  if(map&&window.L){ map.eachLayer(function(l){ if(l instanceof L.GridLayer&&l._removeAllTiles){ try{ l._removeAllTiles(); f.tiles.push(l); }catch(e){} } }); }
  /* καμβάδες καιρού: wxfx (ξαναζωγραφίζονται μόνοι τους) και ο άνεμος (κρατάμε το μέγεθος για επαναφορά) */
  document.querySelectorAll('canvas.wxfill,canvas.wxdash,canvas.wxlab,canvas.wxsst,#ndWindCv').forEach(function(c){ if(c.width*c.height<40000) return; f.cv.push({c:c,w:c.width,h:c.height}); c.width=1; c.height=1; });
  freed=f; B.bgFreed=(B.bgFreed||0)+1; }
function wake(){ if(!freed) return; var f=freed; freed=null;
  f.cv.forEach(function(x){ if(x.c.id==='ndWindCv'&&x.c.width<=1){ x.c.width=x.w; x.c.height=x.h; var cx=x.c.getContext('2d'), r=Math.min(window.devicePixelRatio||1,2); cx.setTransform(r,0,0,r,0,0); try{ if(window.AlkyonWindMap&&AlkyonWindMap.refit) AlkyonWindMap.refit(); }catch(e){} /* m-map-wxcard-d: αν ο χάρτης άλλαξε μέγεθος στο μεταξύ */ } });
  f.tiles.forEach(function(l){ try{ if(l._map) l.redraw(); }catch(e){} });
  try{ if(B.wxRedraw) B.wxRedraw(); }catch(e){}
  try{ window.dispatchEvent(new Event('alkyon-satwater')); window.dispatchEvent(new Event('alkyon-curs')); }catch(e){} }
document.addEventListener('visibilitychange',function(){ clearTimeout(tm); tm=0; if(document.hidden){ if(WAIT>0) tm=setTimeout(free,WAIT); else free(true); } else wake(); });
B.bgMem={free:function(){ clearTimeout(tm); free(true); return freed; },wake:wake,freed:function(){ return freed; }};
})();
