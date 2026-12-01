/* Alkyon 1.14.118 · B6 · Πλαϊνό μενού (Edge panel) από τη δεξιά άκρη.
   Δεν πιάνει σύρσιμο από την ίδια την άκρη της οθόνης: εκεί είναι η χειρονομία «Πίσω» του Android και το σύρσιμο του χάρτη.
   Ανοίγει μόνο από τη μικρή λαβή (πάτημα, ή σύρσιμο της λαβής προς τα αριστερά). Κλείνει με πάτημα έξω, σύρσιμο προς τα δεξιά, αλλαγή σελίδας ή Esc.
   Ρύθμιση: Προφίλ › Ρυθμίσεις › Εμφάνιση › «Πλαϊνό μενού» (alkyon-edge, ανοιχτό εξ ορισμού). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, ls=B.ls, KEY='alkyon-edge', tab=null, pan=null, bd=null, open=false;
function on(){ return ls.get(KEY,true)!==false; }
function go(fn){ return function(){ close(); setTimeout(fn,180); }; }
function items(){ var L=[
  ['🐟',T('Νέο ψάρι','New catch'),function(){ if(B.biteForm) B.biteForm(); }],
  ['🗺',T('Χάρτης','Map'),function(){ location.hash='#map'; }],
  ['📈',T('Πρόγνωση','Forecast'),function(){ location.hash='#forecast'; }],
  ['📝',T('Ημερολόγιο','Logbook'),function(){ location.hash='#log'; }],
  ['🎣',T('Εξοπλισμός','Tackle'),function(){ location.hash='#tackle'; }],
  ['🔔',T('Ειδοποιήσεις','Notifications'),function(){ location.hash='#inbox'; }],
  ['📖',T('Οδηγός','Guide'),function(){ location.hash='#guide'; }]];
  return L.map(function(x){ return h('button',{type:'button',class:'edgei',onclick:go(x[2])},h('span',{class:'edgeic','aria-hidden':'true',text:x[0]}),h('b',{text:x[1]})); }); }
function build(){ if(tab) return;
  tab=h('button',{type:'button',class:'edgetab','aria-label':T('Πλαϊνό μενού','Side menu'),'aria-expanded':'false'});
  bd=h('div',{class:'edgebd',hidden:true,onclick:close});
  pan=h('nav',{class:'edgepan',hidden:true,'aria-label':T('Πλαϊνό μενού','Side menu')});
  document.body.append(bd,pan,tab);
  /* λαβή: πάτημα ή σύρσιμο προς τα αριστερά (≥ 24 px). Ξεκινά μόνο ΠΑΝΩ στη λαβή, όχι στην άκρη της οθόνης */
  var x0=null, moved=false;
  tab.addEventListener('pointerdown',function(e){ x0=e.clientX; moved=false; try{ tab.setPointerCapture(e.pointerId); }catch(er){} e.stopPropagation(); });
  tab.addEventListener('pointermove',function(e){ if(x0!=null&&x0-e.clientX>24&&!moved){ moved=true; show(); } });
  tab.addEventListener('pointerup',function(e){ if(x0!=null&&!moved) show(); x0=null; e.stopPropagation(); });
  tab.addEventListener('pointercancel',function(){ x0=null; });
  var px=null; pan.addEventListener('pointerdown',function(e){ px=e.clientX; });
  pan.addEventListener('pointerup',function(e){ if(px!=null&&e.clientX-px>50) close(); px=null; });
  document.addEventListener('keydown',function(e){ if(open&&e.key==='Escape') close(); });
  window.addEventListener('hashchange',function(){ if(open) close(); }); }
function show(){ if(open) return; open=true; pan.replaceChildren(h('div',{class:'edgeh',text:'Alkyon'})); items().forEach(function(b){ pan.append(b); });
  pan.hidden=false; bd.hidden=false; requestAnimationFrame(function(){ pan.classList.add('on'); bd.classList.add('on'); }); tab.setAttribute('aria-expanded','true');
  var f=pan.querySelector('.edgei'); if(f) try{ f.focus(); }catch(e){} }
function close(){ if(!open) return; open=false; pan.classList.remove('on'); bd.classList.remove('on'); tab.setAttribute('aria-expanded','false');
  setTimeout(function(){ if(!open){ pan.hidden=true; bd.hidden=true; } },220);
 }
/* χωρίς εγγραφή ιστορικού (θα μπέρδευε το «πίσω» των φύλλων στο ui.js)· μια αλλαγή σελίδας το κλείνει */
function sync(){ if(!document.body) return; if(on()){ build(); tab.hidden=false; } else if(tab){ close(); tab.hidden=true; } }
B.edge={on:on,set:function(v){ ls.set(KEY,!!v); sync(); },open:function(){ sync(); if(on()) show(); },close:close,isOpen:function(){ return open; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',sync); else setTimeout(sync,0);
})();
