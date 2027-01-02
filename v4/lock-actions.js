/* Alkyon 4 · Τεχνητά στην οθόνη κλειδώματος (branch lock-actions, 29/11/2026). ΘΕΛΕΙ ΕΓΚΡΙΣΗ του Dinos πριν ανέβει σε TestFlight / Play.
   - Android: κουμπιά «🐟 Ψάρι» και «Άλλαξα → …» στη μόνιμη ειδοποίηση της εξόδου (AlkTripService, AlkActReceiver, AlkTripPlugin.label/actions).
   - iOS: ειδοποίηση εξόδου με κατηγορία (UNNotificationCategory, μέσω LocalNotifications.registerActionTypes) με τα ίδια κουμπιά.
   - Web/PWA: δεν αλλάζει (εκεί υπάρχουν ήδη «Ψάρι εδώ» / «Χαμένο» στο service worker).
   Το πάτημα γράφει ψάρι με την ώρα του πατήματος και το τεχνητό που είναι στο νερό, ή βάζει στο νερό το επόμενο του κουτιού της βραδιάς.
   Τίποτα δεν στέλνεται σε server· ό,τι γράφεται μένει στις ιδιωτικές εγγραφές όπως όλα τα τεχνητά. Ψαροντούφεκο: χωρίς κουμπιά. */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls;
function N(){ return window.AKN||null; }
function trip(){ var n=N(); return n&&n.trip?n.trip:null; }
function LN(){ try{ return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications||null; }catch(e){ return null; } }
function ios(){ try{ return !!(window.Capacitor&&Capacitor.getPlatform&&Capacitor.getPlatform()==='ios'); }catch(e){ return false; } }
function safe(){ return ls.get('alkyon-safe',{})||{}; }
function tk(id){ try{ return B.store.get('tackle',id); }catch(e){ return null; } }
function shortLab(t){ if(!t) return ''; var c=B.lure&&B.lure.label?B.lure.label(Object.assign({},t,{name:''})).replace(/^ · /,''):''; return c||t.name||''; }
/* επόμενο τεχνητό του κουτιού για το καλάμι 1 */
function nextOf(s){ var L=s.lure; if(!L||!(L.box||[]).length) return null; var a=B.lure?B.lure.active(s):{}, cur=a[1]?a[1].tk:null, box=L.box, i=box.indexOf(cur); return box[(i+1)%box.length]===cur?null:box[(i+1)%box.length]; }
function wanted(){ var s=safe(); return !!(s.active&&s.lure&&(s.lure.box||[]).length&&!(B.prof&&B.prof()==='spear')); }
var IOS_ID=777001, regd=false;
/* r-overdue Α1 (15/12): ΕΝΑ μητρώο κατηγοριών για το LocalNotifications. Στο iOS το registerActionTypes ΑΝΤΙΚΑΘΙΣΤΑ όλες τις κατηγορίες:
   «Ψάρι/Άλλαξα» (ALK_TRIP) και «+30′/+1 ώρα/Άνοιξε» (ALK_DUE, trip.js) γράφονται πάντα μαζί. B.lnTypes(id, type) → Promise. */
var LNT={};
B.lnTypes=function(id,type){ var ln=LN(); if(type) LNT[id]=type; else delete LNT[id]; if(!ln||!ln.registerActionTypes) return Promise.resolve(false);
  return ln.registerActionTypes({types:Object.keys(LNT).map(function(k){ return LNT[k]; })}).then(function(){ return true; },function(){ return false; }); };
function labels(){ var s=safe(), a=B.lure?B.lure.active(s):{}, cur=a[1]?tk(a[1].tk):null, nx=tk(nextOf(s));
  return {fish:T('🐟 Ψάρι','🐟 Fish'),change:nx?T('Άλλαξα → ','Changed → ')+shortLab(nx):'',text:cur?T('Στο νερό: ','In the water: ')+shortLab(cur):''}; }
/* ενημέρωση της ειδοποίησης (ή καθάρισμα όταν δεν χρειάζεται) */
B.lockSync=function(){ try{ var on=wanted(), t=trip();
  if(t&&t.label){ var L=on?labels():{fish:'',change:'',text:''}; t.label(L).catch&&t.label(L).catch(function(){}); return L; }
  var ln=LN(); if(ln&&ios()){ if(!on){ ln.cancel({notifications:[{id:IOS_ID}]}).catch(function(){}); return null; } var L2=labels();
    var go=function(){ return ln.schedule({notifications:[{id:IOS_ID,title:'Alkyon · '+T('έξοδος','trip'),body:L2.text||T('Πάτα παρατεταμένα για «Ψάρι» / «Άλλαξα».','Long-press for «Fish» / «Changed».'),actionTypeId:'ALK_TRIP',extra:{alkLock:1}}]}); };
    (regd?Promise.resolve():B.lnTypes('ALK_TRIP',{id:'ALK_TRIP',actions:[{id:'fish',title:L2.fish},{id:'change',title:L2.change||T('Άλλαξα','Changed')}]}).then(function(){ regd=true; })).then(go).catch(function(){});
    regd=false; /* οι τίτλοι αλλάζουν με το επόμενο τεχνητό: ξαναγράφεται η κατηγορία */ return L2; }
  return null; }catch(e){ return null; } };
/* εφαρμογή ενός πατήματος (από οθόνη κλειδώματος, ζωντανά ή από την ουρά) */
B.lockAct=function(act,t){ try{ var s=safe(); if(!s.active) return null; t=+t||Date.now();
  if(act==='fish'){ var id=B.quickRec?B.quickRec(false,null,t,true):null; if(!id) return {fish:null,fail:1}; /* m-store-guard */ if(B.say) B.say(T('Το έγραψα','Logged'),null,'lockf',0); return {fish:id}; }
  if(act==='change'){ var nx=nextOf(s); if(!nx) return null; B.lureChange(1,nx); /* η αλλαγή μετρά από την ώρα του πατήματος */ var s2=safe(), L=s2.lure, last=L&&L.seg&&L.seg[L.seg.length-1], prev=L&&L.seg.slice(0,-1).filter(function(x){ return x.r===1; }).pop(); if(last&&last.tk===nx&&t<last.t){ last.t=Math.max(t,prev?prev.t+1000:t); last.lock=1; ls.set('alkyon-safe',s2); } /* όχι πριν από το προηγούμενο τμήμα */
    B.lockSync(); return {change:nx}; }
  return null; }catch(e){ return null; } };
var seen={};
function drain(){ var t=trip(); if(!t||!t.actions) return Promise.resolve(); return t.actions({clear:true}).then(function(r){ ((r&&r.acts)||[]).forEach(function(a){ var k=a[0]+'|'+a[1]; if(seen[k]) return; seen[k]=1; B.lockAct(a[0],a[1]); }); }).catch(function(){}); }
function hook(){ var t=trip(); if(t&&t.addListener&&!hook.d){ hook.d=1; try{ t.addListener('tripAction',function(e){ var k=e.act+'|'+e.t; if(seen[k]) return; seen[k]=1; B.lockAct(e.act,e.t); t.actions&&t.actions({clear:true}).catch(function(){}); }); }catch(e){} }
  var ln=LN(); if(ln&&ios()&&!hook.i){ hook.i=1; try{ ln.addListener('localNotificationActionPerformed',function(a){ if(!a||!a.notification||!a.notification.extra||!a.notification.extra.alkLock) return; if(a.actionId==='fish'||a.actionId==='change') B.lockAct(a.actionId,Date.now()); }); }catch(e){} } }
if(N()){ hook(); B.on&&B.on('trip',function(){ setTimeout(B.lockSync,300); }); document.addEventListener('visibilitychange',function(){ if(!document.hidden){ drain(); B.lockSync(); } }); setTimeout(function(){ drain(); B.lockSync(); },2500); }
B.lockActions={labels:labels,nextOf:nextOf,drain:drain,hook:hook};
})();
