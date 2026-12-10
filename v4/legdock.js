/* Alkyon 1.14.240 · leg-dock (Dinos 10/12 14:55–15:02: «το υπόμνημα να μην είναι στο κέντρο της οθόνης, να πατάς και να ανοίγει» →
   «Κάν' τα όλα και εφάρμοσε σε όλα όσα ανοίγουν έτσι από τα layers και έχουν υπόμνημα»).
   ΕΝΑ σημείο για όλα τα υπομνήματα στρώσεων του χάρτη: κάτω αριστερά, πάνω από τη μπάρα πλοήγησης.
   - Κλειστό: μικρό κουμπί με τα χρώματα (κουκίδες ή μικρή κλίμακα) + τίτλο. Δεν πιάνει τη μέση της οθόνης.
   - Πάτημα → ανοίγει προς τα πάνω (ένα κάθε φορά). Κλείνει μόνο του όταν αγγίζεις/σέρνεις τον χάρτη.
   - Την πρώτη φορά για κάθε στρώση ανοίγει μόνο του για 4″ και μαζεύεται. Δεν θυμάται «ανοιχτό».
   Κάθε στρώση κρατά το δικό της περιεχόμενο (adopt(el)): το dock μόνο το φιλοξενεί, το κρύβει/δείχνει και φτιάχνει το κουμπί. */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls, h=B.h, SEEN='alkyon-v4-legseen', dock=null, items=[], openId=null, firstT=0;
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function ensure(){ if(dock&&dock.isConnected) return dock; dock=h('div',{class:'legdock',role:'group','aria-label':T('Υπομνήματα χάρτη','Map legends')}); document.body.append(dock); hookMap(); return dock; }
var hooked=null;
function hookMap(){ var m=M(); if(!m||hooked===m) return; hooked=m;
  /* κλείνει μόνο με άγγιγμα/σύρσιμο του ΧΡΗΣΤΗ στον χάρτη (όχι με κινήσεις του κώδικα) */
  m.getContainer().addEventListener('pointerdown',function(){ if(openId) close(); },{passive:true});
  m.on('dragstart',function(){ if(openId) close(); }); }
/* χρώματα για το κλειστό κουμπί: κουτάκια .sbk i (κατηγορίες) ή η κλίμακα (.slb/.glb/.mdbar i) */
function swatch(el){ var s=h('span',{class:'ldsw','aria-hidden':'true'}), n=0;
  [].forEach.call(el.querySelectorAll('.sbk i'),function(i){ if(n>=6||i.closest('[hidden]')) return; var bg=i.style.background||i.style.backgroundColor; if(!bg) return; n++; s.append(h('i',{style:'background:'+bg.split(';')[0]})); });
  if(!n){ var g=el.querySelector('.slb,.glb,.mdbar i'); if(g&&g.style.background) s.append(h('b',{style:'background:'+g.style.background})); }
  return s; }
function title(it){ var b=it.o.title?it.o.title():null; if(!b){ var x=it.el.querySelector('b'); b=x?x.textContent:''; } return b.replace(/\s*ⓘ\s*$/,''); }
function sync(it){ var hid=!!it.el.hidden; it.w.hidden=hid; if(hid&&openId===it.id) openId=null;
  it.el.classList.remove('mini','gone');   /* τα παλιά «μαζεμένα» των στρώσεων δεν χρειάζονται πια */
  it.chip.replaceChildren(swatch(it.el),h('span',{class:'ldt',text:title(it)}),h('span',{class:'ldar','aria-hidden':'true',text:openId===it.id?'▾':'▴'}));
  it.chip.setAttribute('aria-expanded',String(openId===it.id)); it.w.classList.toggle('open',openId===it.id);
  if(!hid) first(it); }
function first(it){ var s=ls.get(SEEN,{})||{}; if(s[it.id]) return; s[it.id]=1; ls.set(SEEN,s); open(it.id); clearTimeout(firstT); firstT=setTimeout(function(){ if(openId===it.id) close(); },4000); }
function open(id){ openId=id; items.forEach(function(x){ x.w.classList.toggle('open',x.id===id); x.chip.setAttribute('aria-expanded',String(x.id===id)); var a=x.chip.querySelector('.ldar'); if(a) a.textContent=x.id===id?'▾':'▴'; }); }
function close(){ clearTimeout(firstT); openId=null; open(null); }
function adopt(el,o){ o=o||{}; var id=o.id||el.className; var it=items.filter(function(x){ return x.id===id; })[0];
  if(it){ if(it.el!==el){ it.pan.replaceChildren(el); it.el=el; it.mo.disconnect(); it.mo.observe(el,{attributes:true,attributeFilter:['hidden','class'],childList:true,subtree:true}); } sync(it); return el; }
  ensure(); it={id:id,el:el,o:o};
  it.chip=h('button',{type:'button',class:'ldchip','aria-expanded':'false',onclick:function(e){ e.stopPropagation(); if(openId===id) close(); else { clearTimeout(firstT); open(id); } }});
  it.pan=h('div',{class:'ldpan'},el); it.w=h('div',{class:'ldk','data-id':id},it.pan,it.chip);
  it.pan.addEventListener('pointerdown',function(e){ e.stopPropagation(); });
  dock.append(it.w); items.push(it);
  var busy=0; it.mo=new MutationObserver(function(){ if(busy) return; busy=1; requestAnimationFrame(function(){ busy=0; sync(it); }); });
  it.mo.observe(el,{attributes:true,attributeFilter:['hidden','class'],childList:true,subtree:true});
  sync(it); return el; }
/* B.legDock.adopt(el,{id,title}) · close() · isOpen(id) */
B.legDock={adopt:adopt,close:close,open:open,isOpen:function(id){ return openId===id; },_items:function(){ return items; }};
setInterval(hookMap,2000);
})();
