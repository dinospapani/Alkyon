/* Alkyon · rod-key (1.14.213, Κ6.4 Rod button · επιλογή Α, Dinos 8/12/2026 22:49):
   «Κουμπί Bluetooth = ψάρι». Σε ενεργή έξοδο, με την εφαρμογή ανοιχτή, τα κουμπιά έντασης του κινητού ή ένα φτηνό τηλεχειριστήριο
   κάμερας Bluetooth (στέλνει «ένταση +» ή Enter) καταγράφουν: 1 πάτημα = ψάρι · 2 γρήγορα = χάθηκε. Ίδια καταγραφή με το 🐟 (B.quickRec,
   src 'rod'), με «Αναίρεση» στο μήνυμα. Ρύθμιση κλειστή από προεπιλογή (alkyon-rodkey). Δεν αγγίζει server, Δείκτη, Best Spots.
   Native (AKN.rodkey): Android MainActivity.dispatchKeyEvent (και με σβηστή οθόνη όχι)· iPhone: πλήκτρα πληκτρολογίου (pressesBegan)
   και αλλαγή έντασης (μόνο με ανοιχτή οθόνη). Ο native κώδικας πιάνει τα πλήκτρα ΜΟΝΟ όταν είναι ενεργό ΚΑΙ τρέχει έξοδος.
   Αργότερα το πραγματικό Alkyon Rod Button (BLE) θα στέλνει στην ίδια ροή (rk()). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, ls=B.ls, KEY='alkyon-rodkey', GAP=650;
var KEYS={AudioVolumeUp:1,AudioVolumeDown:1,VolumeUp:1,VolumeDown:1,Enter:1,MediaPlayPause:1,Camera:1};
var n=0, tm=null, tester=null;
function on(){ return ls.get(KEY,false)===true; }
function tripOn(){ try{ return !!(B.trip&&B.trip.active()); }catch(e){ return false; } }
function nat(){ return window.AKN&&window.AKN.rodkey||null; }
function sync(){ var N=nat(); if(N&&N.setEnabled) try{ N.setEnabled({on:on()&&tripOn()}).catch(function(){}); }catch(e){} }
function fire(cnt){
  if(tester){ tester(cnt); return; }
  if(!on()||!tripOn()||!B.quickRec) return;
  var miss=cnt>=2, id=B.quickRec(miss,null,null,true); if(!id) return;
  try{ navigator.vibrate&&navigator.vibrate(miss?[30,60,30]:40); }catch(e){}
  var S=B.store, r=S.get('bites',id); if(r){ r.src=miss?'rod-miss':'rod'; S.save('bites',r); }
  B.toast(miss?T('✕ Χάθηκε (κουμπί)','✕ Lost (button)'):T('🐟 Ψάρι (κουμπί) · είδος αργότερα','🐟 Fish (button) · species later'),6000,
    {label:T('Αναίρεση','Undo'),fn:function un(){ var x=S.get('bites',id); if(x){ var tx=''; if(B.tkFish){ var D=B.tkFish.del(x,{retry:un}); if(!D.ok) return; tx=B.tkFish.txt(D.info); } else S.remove('bites',id); B.emit('store','alkyon-bites'); B.emit('trip'); B.toast(T('Αναιρέθηκε.','Undone.')+(tx?'\n'+tx:'')); } }});
}
/* κοινό σημείο εισόδου: πλήκτρα του browser, native, και αργότερα το Rod Button */
function rk(){ n++; clearTimeout(tm); if(n>=2){ var c=n; n=0; fire(c); return; } tm=setTimeout(function(){ var c=n; n=0; if(c) fire(c); },GAP); }
B.rodKey={on:on,set:function(v){ ls.set(KEY,!!v); sync(); B.emit&&B.emit('rodkey'); },press:rk,sheet:sheet};
window.addEventListener('keydown',function(e){
  if(!KEYS[e.key]||e.repeat) return; var tg=e.target, tn=tg&&tg.tagName;
  if(!tester&&!(on()&&tripOn())) return; if(e.key==='Enter'&&(tn==='INPUT'||tn==='TEXTAREA'||tn==='BUTTON'||tn==='SELECT'||(tg&&tg.isContentEditable))) return;
  e.preventDefault(); rk(); },true);
try{ var N0=nat(); if(N0&&N0.addListener) N0.addListener('key',function(){ rk(); }); }catch(e){}
if(B.on) B.on('trip',sync); setTimeout(sync,1500);

function sheet(){
  var IOS=window.AKN&&window.AKN.platform==='ios', NATIVE=!!window.AKN;
  var tg=h('input',{type:'checkbox',checked:on(),onchange:function(){ B.rodKey.set(tg.checked); }});
  var res=h('b',{class:'rkres',text:'—'}), cnt=0;
  tester=function(c){ cnt++; res.textContent=(c>=2?T('2 πατήματα → ✕ Χάθηκε','2 presses → ✕ Lost'):T('1 πάτημα → 🐟 Ψάρι','1 press → 🐟 Fish'))+' ✓'; res.classList.add('ok'); };
  var NN=nat(); if(NN&&NN.setEnabled) try{ NN.setEnabled({on:true}).catch(function(){}); }catch(e){}
  var body=h('div',{class:'bform rkform'},
    h('p',{class:'sub',text:T('Σε ενεργή έξοδο, με την εφαρμογή ανοιχτή:','During a trip, with the app open:')}),
    h('div',{class:'rkmap'},h('div',null,h('span',{class:'rkn',text:'1×'}),h('span',{text:T('🐟 Ψάρι','🐟 Fish')})),h('div',null,h('span',{class:'rkn',text:'2×'}),h('span',{text:T('✕ Χάθηκε','✕ Lost')}))),
    h('label',{class:'tg rktg'},tg,h('span',{text:T('Ενεργό στις εξόδους','On during trips')})),
    h('p',{class:'sub',text:T('Δουλεύει με τα κουμπιά έντασης του κινητού ή με φτηνό τηλεχειριστήριο κάμερας Bluetooth (ζευγάρωσέ το πρώτα από τις ρυθμίσεις Bluetooth του κινητού). Το είδος και οι λεπτομέρειες συμπληρώνονται μετά, όπως με το 🐟.','Works with the phone’s volume buttons or a cheap Bluetooth camera remote (pair it first in the phone’s Bluetooth settings). Species and details are added later, as with 🐟.')}),
    h('div',{class:'rktest'},h('small',{text:T('Δοκιμή: πάτα τώρα το κουμπί','Test: press the button now')}),res),
    h('p',{class:'sub rknote',text:IOS?T('iPhone: μόνο με ανοιχτή οθόνη. Με κλειδωμένη οθόνη το κουμπί δεν καταγράφει.','iPhone: screen on only. With the screen locked the button does not log.')
      :NATIVE?T('Android: όσο τρέχει έξοδος και η εφαρμογή είναι ανοιχτή, τα κουμπιά έντασης δεν αλλάζουν την ένταση.','Android: while a trip runs and the app is open, the volume buttons do not change the volume.')
      :T('Στην εφαρμογή για κινητό. Εδώ δοκιμάζεται με το Enter.','In the phone app. Here you can test with Enter.')}));
  B.sheet({title:T('Κουμπί Bluetooth','Bluetooth button'),body:body,onclose:function(){ tester=null; sync(); }});
}
})();
