/* Alkyon 4 · Γρήγορη καταγραφή ψαριού στην έξοδο (quicklog, 1.14.271 · Dinos 13/12 11:05 «Ναι. Γράψε» + εντολή 13/12 15:38)
   🐟 → φύλλο «Ποιο ψάρι;»: έως 4 είδη (στόχοι εξόδου → στόχος Πρόγνωσης → τα συχνά σου → συνηθισμένα της Κύπρου),
   «❓ Δεν ξέρω» (ψάρι χωρίς είδος), «Άλλο / φωτογραφία ›» (η πλήρης φόρμα), 🐡, και Κρατήθηκε | Αφέθηκε.
   Ένα πάτημα σε είδος = B.quickRec + είδος (ίδια δεδομένα με πριν· προστίθενται species, latin, rel, spq = πηγή του είδους).
   Η σειρά των ειδών μένει ίδια σε όλη την έξοδο (μυϊκή μνήμη). Toast: Αναίρεση · Αλλαγή · Ίδιο ξανά, με έλεγχο ορίου (B.bag).
   Δεν αλλάζουν: AlkyonScore, μάθηση, συνεισφορές, συρτή (ένα πάτημα), ρολόγια, «Χάθηκε». */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
/* συνηθισμένα είδη από βάρκα/στεριά στην Κύπρο, για νέο χρήστη χωρίς στόχο και χωρίς ιστορικό (γνώμη ψαρά, κριτική 13/12) */
var CY_SEA=['Συναγρίδα','Φαγκρί','Σαργός','Μελανούρι','Καλαμάρι'];
function fam(p){ return p==='spear'?'spear':p==='lake'?'lake':'sea'; }
function key(n){ return window.spKey?window.spKey(n):String(n||'').trim().toLowerCase(); }
function la(n,pf){ try{ return B.latinOfG?B.latinOfG(n,pf):''; }catch(e){ return ''; } }
function disp(n){ if(!EN) return n; try{ return window.spName?window.spName(n):n; }catch(e){ return n; } }
function isPest(n,l){ try{ return !!(B.pest&&B.pest({species:n,latin:l||''})); }catch(e){ return false; } }
function trip(){ try{ return B.trip&&B.trip.state?B.trip.state():null; }catch(e){ return null; } }
function sid(){ var sf=ls.get('alkyon-safe',{})||{}; return sf.active?(sf.id||''):''; }
function inCy(){ try{ var p=B.lastPos&&B.lastPos(); if(p&&typeof p.lat==='number'&&B.region){ var r=B.region(p.lat,p.lon); if(r) return r==='cy'; } return (B.country?B.country():'')==='cy'; }catch(e){ return false; } }
/* στόχοι εξόδου + στόχος Πρόγνωσης (χρησιμοποιείται και στα chips της φόρμας) */
B.qlFirst=function(pf){ var out=[], seen={}, s=trip(); function add(n,l,tg){ n=String(n||'').trim(); if(!n) return; var k=key(n); if(seen[k]||isPest(n,l)) return; seen[k]=1; out.push({n:n,la:l||la(n,pf),tg:!!tg}); }
  if(s&&s.active){ (s.targets&&s.targets.length?s.targets:(s.target?[s.target]:[])).forEach(function(t){ if(t) add(typeof t==='string'?t:t.name,typeof t==='string'?'':t.latin,1); }); }
  try{ var a=ls.get('alkyon-advsp',''); if(a&&fam(pf)==='sea') add(a,'',0); }catch(e){}
  return out.slice(0,4); };
/* η λίστα του φύλλου: στόχοι → Πρόγνωση → τα συχνά σου στο ίδιο ψάρεμα → συνηθισμένα της Κύπρου (θάλασσα), έως 4 */
B.qlList=function(pf){ pf=pf||B.prof(); var out=B.qlFirst(pf), seen={}; out.forEach(function(x){ seen[key(x.n)]=1; });
  function add(n,l){ n=String(n||'').trim(); if(!n||out.length>=4) return; var k=key(n); if(seen[k]||isPest(n,l)) return; seen[k]=1; out.push({n:n,la:l||la(n,pf)}); }
  var cnt={}, lat={}; try{ B.store.raw('bites').forEach(function(b){ if(b.deleted||b.miss||!b.species||fam(b.prof||'boat')!==fam(pf)||isPest(b.species,b.latin)) return; var k=key(b.species); if(!cnt[k]){ cnt[k]=0; lat[k]=[b.species,b.latin||'']; } cnt[k]++; }); }catch(e){}
  Object.keys(cnt).sort(function(a,c){ return cnt[c]-cnt[a]; }).forEach(function(k){ add(lat[k][0],lat[k][1]); });
  if(fam(pf)==='sea'&&pf!=='spear'&&inCy()) CY_SEA.forEach(function(n){ add(n,''); });
  return out.slice(0,4); };
/* η σειρά μένει ίδια σε όλη την έξοδο */
function list(pf){ var id=sid(), o=ls.get('alkyon-ql-ord',null); if(id&&o&&o.sid===id&&o.pf===pf&&Array.isArray(o.l)) return o.l; var l=B.qlList(pf); if(id&&l.length) ls.set('alkyon-ql-ord',{sid:id,pf:pf,l:l}); return l; }
function relGet(){ var o=ls.get('alkyon-ql-rel',null); return !!(o&&o.sid===sid()&&o.rel); }
function relSet(v){ ls.set('alkyon-ql-rel',{sid:sid(),rel:!!v}); }
function img(n,l){ try{ return B.spImg?((l&&B.spImg(l))||B.spImg(n)||null):null; }catch(e){ return null; } }
var last=null; /* {n, t, lat, lon} για τα διπλά πατήματα */
function near(a,b){ if(!a||!b||typeof a.lat!=='number'||typeof b.lat!=='number') return true; var dy=(a.lat-b.lat)*111000, dx=(a.lon-b.lon)*111000*Math.cos(a.lat*Math.PI/180); return dx*dx+dy*dy<30*30; }
function undo(id){ var S=B.store, r=S.get('bites',id); if(!r) return; S.remove('bites',id); try{ if(S.recountTrip) S.recountTrip(r.trip); }catch(e){} last=null; B.emit('store','alkyon-bites'); B.emit('trip'); B.toast(T('Αναιρέθηκε.','Undone.'),2000); }
function bagWarn(rel){ if(rel||!B.bag) return ''; try{ var r=B.bag.of(sid(),null,null,B.prof()); if(r&&(r.over||r.near||r.oneOver.length)) return B.bag.text(r); }catch(e){} return ''; }
/* καταγραφή: it = {n, la} ή null (χωρίς είδος) */
function rec(it,rel,how){ var extra={spq:it?how:''}; if(it){ extra.species=disp(it.n); extra.latin=it.la||la(it.n,B.prof())||''; } if(rel) extra.rel=true;
  var id=B.quickRec(false,null,null,true,extra); if(!id) return null; var r=B.store.get('bites',id)||{};
  last={n:it?key(it.n):'',t:Date.now(),lat:r.lat,lon:r.lon};
  try{ navigator.vibrate&&navigator.vibrate(40); }catch(e){}
  var w=bagWarn(rel), msg=it?'🐟 '+disp(it.n)+(rel?T(' · αφέθηκε',' · released'):''):T('🐟 Ψάρι χωρίς είδος. Το είδος στο τέλος της εξόδου.','🐟 Catch without a species. Add it at the end of the trip.');
  var acts=[{label:T('Αναίρεση','Undo'),fn:function(){ undo(id); }},{label:T('Αλλαγή','Change'),fn:function(){ open({edit:id}); }}];
  if(it) acts.push({label:T('Ίδιο ξανά','Same again'),fn:function(){ rec(it,rel,'again'); }});
  B.toast(msg+(w?' · '+w:''),w?9000:7000,acts);
  return id; }
/* διπλό πάτημα: ίδιο είδος σε < 20″ και < 30 m → ερώτηση */
function recCheck(it,rel){ var p=null; try{ p=B.lastPos&&B.lastPos(); }catch(e){}
  if(it&&last&&last.n===key(it.n)&&Date.now()-last.t<20000&&near(last,p)){ return B.ask(T('Δεύτερο ψάρι ή διπλό πάτημα;','A second fish or a double tap?'),T('Δεύτερο ψάρι','Second fish')).then(function(y){ return y?rec(it,rel,'tap'):null; }); }
  return Promise.resolve(rec(it,rel,'tap')); }
function edit(id,it){ var S=B.store, r=S.get('bites',id); if(!r) return; var nx=Object.assign({},r,{species:it?disp(it.n):'',latin:it?(it.la||la(it.n,r.prof)||''):'',spq:it?'change':''}); S.save('bites',nx); B.emit('store','alkyon-bites'); B.emit('trip'); B.toast(it?'🐟 '+disp(it.n):T('Χωρίς είδος.','No species.'),3000); }
function open(o){ o=o||{}; var pf=B.prof(), l=list(pf), t0=Date.now(), sh=null, rel=relGet(), spear=pf==='spear';
  if(o.edit){ var r0=B.store.get('bites',o.edit); if(!r0) return; rel=!!r0.rel; }
  function ok(){ return Date.now()-t0>=300; } /* τα πατήματα στα πρώτα 300 ms αγνοούνται */
  var seg=h('div',{class:'qlkr',role:'group','aria-label':T('Κρατήθηκε ή αφέθηκε','Kept or released'),hidden:spear});
  function segPaint(){ [].forEach.call(seg.children,function(b){ var on=(b.dataset.v==='rel')===rel; b.setAttribute('aria-pressed',on?'true':'false'); b.classList.toggle('on',on); }); }
  [['kept',T('Κρατήθηκε','Kept')],['rel',T('Αφέθηκε','Released')]].forEach(function(x){ seg.append(h('button',{type:'button',data:{v:x[0]},text:x[1],onclick:function(){ rel=x[0]==='rel'; segPaint(); if(o.edit){ var S=B.store, r=S.get('bites',o.edit); if(r){ var nx=Object.assign({},r); if(rel) nx.rel=true; else delete nx.rel; S.save('bites',nx); B.emit('store','alkyon-bites'); B.emit('trip'); } } else relSet(rel); }})); }); segPaint();
  function pick(it){ if(!ok()) return; sh.close(); if(o.edit){ edit(o.edit,it); return; } setTimeout(function(){ recCheck(it,rel); },60); }
  var grid=h('div',{class:'qlgrid'});
  l.forEach(function(it){ var u=img(it.n,it.la); grid.append(h('button',{type:'button',class:'qlt'+(it.tg?' tg':''),onclick:function(){ pick(it); }},u?h('img',{src:u,alt:'',loading:'lazy',decoding:'async'}):h('span',{class:'qli','aria-hidden':'true',text:'🐟'}),h('b',{text:disp(it.n)}))); });
  grid.append(h('button',{type:'button',class:'qlt qlu',onclick:function(){ pick(null); }},h('span',{class:'qli','aria-hidden':'true',text:'❓'}),h('b',{text:T('Δεν ξέρω','Not sure')})));
  grid.append(h('button',{type:'button',class:'qlt qlo',onclick:function(){ if(!ok()) return; sh.close(); setTimeout(function(){ B.biteForm(o.edit?B.store.get('bites',o.edit):null); },60); }},h('span',{class:'qli','aria-hidden':'true',text:'✎'}),h('b',{text:T('Άλλο / φωτογραφία ›','Other / photo ›')})));
  var pest=h('button',{type:'button',class:'qlpest','aria-label':T('Λαγοκέφαλος','Toadfish'),hidden:!!o.edit,onclick:function(){ if(!ok()) return; sh.close(); setTimeout(function(){ if(B.pestSheet) B.pestSheet(); },60); }},h('span',{'aria-hidden':'true',text:'🐡'}),h('small',{text:T('Λαγοκέφαλος','Toadfish')}));
  sh=B.sheet({title:o.edit?T('Αλλαγή είδους','Change species'):T('Ποιο ψάρι;','Which fish?'),cls:'qlsheet',body:h('div',{class:'qlbody'},h('div',{class:'qltop'},seg,pest),grid)}); }
/* 🐟 στην έξοδο (όχι συρτή): φύλλο «Ποιο ψάρι;»· χωρίς κανένα είδος να προτείνει, η πλήρης φόρμα όπως πριν */
B.quickFish=function(){ var l=[]; try{ l=list(B.prof()); }catch(e){ l=[]; } if(!l.length){ B.biteForm(); return; } open(); };
B.quickSheet=open;
/* για τα Μεγάλα κουμπιά: τα 2 πρώτα είδη, ένα πάτημα */
B.qlBig=function(){ try{ return list(B.prof()).slice(0,2); }catch(e){ return []; } };
B.qlLog=function(it,how){ return rec(it,relGet(),how||'big'); };
})();
