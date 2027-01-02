/* Alkyon 4 · m-trip-wxcard (Dinos 1/1/2027 18:44, 18:59 «Ναι»· brief claude/alkyon-m-trip-wxcard-brief-2027-01-01.md): Χάρτης σε έξοδο με τον καιρό ΚΑΤΩ.
   Ανοιχτό· ο διακόπτης ασφαλείας `tripcard` στο αρχείο διακοπτών ("off") το κλείνει από μακριά και γυρίζει η παλιά πάνω κάρτα.
   Εδώ: τι ισχύει για τη θέση σου ΤΩΡΑ (κανόνες: tripwx.js), τα κείμενα της πάνω γραμμής, το είδος εξόδου, «Ξεκίνα επιστροφή έως», γκρι κεντρικό κουμπί.
   ⚠ ασφάλεια. Δεν αλλάζει όρια, ώρα επιστροφής, ειδοποίηση επαφής ή στάδια καταιγίδας. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, X=window.AlkyonTripWx; if(!B||!X) return; var T=B.T, HR=3600000, MIN=60000;
function bc(c){ return document.body.classList.contains(c); }
function flag(){ try{ return !!(B.wxPill&&B.wxPill.on()&&B.flag&&B.flag('tripcard')); }catch(e){ return false; } }
function inTrip(){ return bc('ontrip')||bc('maptrip'); }
function want(){ return inTrip()&&flag(); }
function on(){ return want()&&bc('wxcardon'); } /* η κάρτα φαίνεται πραγματικά: αν δεν φόρτωσε καιρός μένει η παλιά πάνω κάρτα */
function trip(){ try{ var s=B.trip&&B.trip.state(); return s&&s.active?s:null; }catch(e){ return null; } }
function due(s){ return s&&s.due&&!(s.fromWatch&&s.noAlert)?+s.due:null; }
function fix(){ var s=trip(), now=Date.now(), best=null; [function(){ return B.trip.fix&&B.trip.fix(); },function(){ return s&&s.last; },function(){ return B.lastPos&&B.lastPos(); }].forEach(function(f){ try{ var p=f(); if(p&&typeof p.lat==='number'&&typeof p.lon==='number'&&+p.t>0&&+p.t<=now+5*MIN&&(!best||+p.t>best.t)) best={lat:p.lat,lon:p.lon,t:+p.t,acc:p.acc}; }catch(e){} }); return best; }
function medium(){ var s=trip(), M=window.AlkyonStorm; try{ return M?M.medium(s,s&&s.prof||B.prof(),s&&s.side||''):{k:'boat',sub:''}; }catch(e){ return {k:'boat',sub:''}; } }
function kind(m){ m=m||medium(); return m.k==='spear'?T('Ψαροντούφεκο','Spearfishing'):m.k==='kayak'||m.sub==='kayak'?T('Καγιάκ','Kayak'):m.sub==='bank'||m.k==='bank'?T('Λίμνη','Lake'):m.k==='shore'?T('Ακτή','Shore'):T('Σκάφος','Boat'); }
function foot(m){ m=m||medium(); return m.k==='shore'||m.sub==='shore'; } /* ακτή / όχθη: καμία ταχύτητα */
/* ενεργό MOB (P0 Dot 2/1/2027): το σημάδι της εξόδου (alkyon-mobat, γράφεται στο κινητό και χωρίς GPS) ισχύει ώσπου να το κλείσεις ρητά («Τέλος MOB», ακύρωση, σβήσιμο, τέλος αναζήτησης). Ποτέ δεν λήγει με την ώρα, δεν χάνεται σε κλείσιμο
   της εφαρμογής, και το τέλος της ΠΛΟΗΓΗΣΗΣ δεν είναι τέλος του MOB */
function mobT(){ try{ var s=trip(), a=B.ls.get('alkyon-mobat',null), d=B.ls.get('alkyon-direct',null), e=+B.ls.get('alkyon-mobend',0)||0, t=0; if(s&&Array.isArray(a)) a.forEach(function(x){ if(+x>e&&+x>=(+s.start||0)&&+x<=Date.now()+60000&&(!t||+x<t)) t=+x; }); return t||(d&&+d.mob>e?+d.mob:0); /* πλοήγηση που δεν καθάρισε δεν ξαναζωντανεύει MOB που έκλεισε ρητά */ }catch(e){ return 0; } }
function mob(){ return !!mobT(); }
function mobNavOn(){ try{ var d=B.ls.get('alkyon-direct',null); return !!(d&&d.mob); }catch(e){ return false; } }
/* χωρίς πλοήγηση: μικρή μπάρα με την ώρα του MOB, «Πήγαινε» και «Τέλος MOB» (δεύτερη ερώτηση) */
function mobRow(){ var t=mobT(), h=B.h; if(!t||mobNavOn()) return null; var rec=(B.mobs?B.mobs():[]).filter(function(x){ return x.t===t; })[0]||null, m=Math.max(0,Math.round((Date.now()-t)/60000));
  return h('div',{class:'tcmob'},h('b',{text:'MOB · '+hm(t)+' · '+(m<60?m+'′':Math.floor(m/60)+T(' ω ',' h ')+m%60+'′')}),h('span',{text:rec?(rec.age>60?T('⚠ Παλιό στίγμα, ίσως δεν είναι εκεί','⚠ Old fix, may not be there'):T('Το σημάδι δεν κινείται, ο άνθρωπος παρασύρεται','The mark does not move, the person drifts')):T('Θέση άγνωστη','Position unknown')}),
    h('div',{class:'tcmb'},rec&&B.goTo?h('button',{type:'button',text:T('Πήγαινε','Go'),onclick:function(){ B.goTo(rec.lat,rec.lon,'MOB · '+hm(t),t); }}):null,h('button',{type:'button',text:T('Τέλος MOB','End MOB'),onclick:function(){ mobAsk(t); }}))); }
function mobAsk(t){ var h=B.h, sh=B.sheet({stack:true,title:T('Τέλος MOB;','End MOB?'),body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},h('p',{class:'sub',text:T('Μόνο αν ο άνθρωπος είναι ασφαλής. Το σημάδι μένει στον χάρτη.','Only if the person is safe. The mark stays on the map.')}),h('button',{type:'button',class:'btn full',text:T('Όχι, συνεχίζω','No, keep going'),onclick:function(){ sh.close(); }}),h('button',{type:'button',class:'btn full ghost',text:T('Ναι, είναι ασφαλής','Yes, they are safe'),onclick:function(){ sh.close(); if(B.mobOver) B.mobOver(); drop(); try{ B.mcPanelNow&&B.mcPanelNow(); }catch(e){} }}))}); }
/* ---------- διάρκεια επιστροφής: μήκος ΘΑΛΑΣΣΙΑΣ διαδρομής (route.js), ποτέ ευθεία· ταχύτητα μόνο αυτή που έβαλε ο χρήστης ---------- */
var R={k:'',len:null,at:0,busy:false};
function cruise(s){ try{ var sn=s&&s.vesselSnap, V=B.vessels, v=sn&&V&&V.get?V.get(sn.id):null, mn=V&&V.main?V.main():null, sm=B.ls.get('alkyon-smart',null)||{}; return v&&+v.cruise>0?+v.cruise:(!sn||(mn&&sn.id===mn.id))&&+sm.cruise>0?+sm.cruise:0; }catch(e){ return 0; } }
function route(f){ var sm=B.ls.get('alkyon-smart',null)||{}, hm=sm.home, P=window.AlkyonRoute; if(!f||!hm||typeof hm.lat!=='number'||typeof hm.lon!=='number'||!P||!P.plan) return null; try{ if(B.homeFar&&B.homeFar(f,hm)) return null; }catch(e){ return null; }
  var k=[f.lat.toFixed(2),f.lon.toFixed(2),hm.lat.toFixed(4),hm.lon.toFixed(4)].join(','); if(R.k===k&&Date.now()-R.at<10*MIN) return R.len; if(R.busy) return null; R.busy=true;
  Promise.resolve().then(function(){ return P.plan({lat:f.lat,lon:f.lon},{lat:hm.lat,lon:hm.lon},150,1); }).then(function(r){ R.len=r&&!r.err&&!r.straight&&+r.len>0?+r.len:null; },function(){ R.len=null; }).then(function(){ R.k=k; R.at=Date.now(); R.busy=false; C.at=0; soon(); }); return null; }
/* ---------- τι ισχύει τώρα ---------- */
var C={at:0,r:null}, t0=0, t0K=null; function pending(f,S){ try{ if(S&&S.wst==='load') return true; var c=f&&B.crossFc?B.crossFc(f.lat,f.lon,2):null; if(c&&c.loading) return true; if(S) return false; var q=B.wxTop.quiet&&B.wxTop.quiet(); return !!(q&&q.wait)||!(window.AlkyonWindMap&&AlkyonWindMap.hours&&(AlkyonWindMap.hours()||[]).length)&&!window.AlkyonWindErr; }catch(e){ return false; } } 
function state(){ var now=Date.now(); if(C.r&&now-C.at<1500) return C.r; var s=trip(), W=B.wxTop, f=fix(), m=medium(), o=null, S=null, J=B.wxCard&&B.wxCard.judge;
  try{ S=f&&W?W.seriesFor({lat:f.lat,lng:f.lon}):null; }catch(e){ S=null; } var hs=[], old=false; try{ old=!!(W&&W.stale&&W.stale()); }catch(e){}
  if(S&&J) S.ms.forEach(function(ms,i){ if(ms+HR<=now||ms>now+48*HR) return; var q=J(S,i); hs.push({ms:ms,lv:old&&q.lv<2?-1:q.lv,k:q.k,n:q.n,miss:!!(S.miss&&S.miss[i]),i:i}); });
  /* μέρα με καταιγίδα: η ώρα της δεν προβλέπεται με ακρίβεια, άρα καμία ώρα της ίδιας μέρας δεν γράφεται σκέτα «μέσα στα όρια» (ίδιο με την κάτω κάρτα) */
  var sd={}; hs.forEach(function(q){ if(q.k==='storm') sd[new Date(q.ms).toDateString()]=1; }); hs.forEach(function(q){ if(q.lv===0&&sd[new Date(q.ms).toDateString()]){ q.lv=1; q.k='sday'; } });
  var D=due(s), st=null; try{ st=B.stormTrip?B.stormTrip.state():null; }catch(e){} var boat=X.isBoat(m), len=boat?route(f):null, wv=null; if(S&&len!=null){ wv=0; hs.forEach(function(q){ if(q.ms<=(D||now+3*HR)){ var v=S.h[q.i]; if(v==null) wv=NaN; else if(v>wv) wv=v; } }); if(!isFinite(wv)) wv=null; }
  var l=X.line({now:now,hours:hs,due:D,fix:f&&f.t,home:X.homeMin({len:len,kn:cruise(s),wave:wv}),m:m,storm:st});
  /* m-trip-land (Dinos 2/1/2027 16:28): «λείπουν στοιχεία» έμοιαζε με βλάβη στη στεριά. ΜΟΝΟ με την ακριβή ακτή (landPtNow = land), πρόσφατο στίγμα και έξοδο θάλασσας· αλλιώς το παλιό κείμενο. Το χρώμα και η κρίση (άγνωστο) δεν αλλάζουν */
  l.land=false; try{ l.land=!!(f&&S&&S.land&&l.na==='lv'&&navigator.onLine!==false&&!(s&&s.ctx&&s.ctx.w&&s.ctx.w!=='sea')&&B.landPtNow&&B.landPtNow(f.lat,f.lon).k==='land'); }catch(e){}
  l.S=S; l.hs=hs; l.fix=f; l.due=D; l.m=m; l.storm=st; l.mob=mob(); l.off=navigator.onLine===false; if(t0K!==(s&&s.id)){ t0K=s&&s.id; t0=now; } l.load=!l.off&&now-t0<15000&&pending(f,S); /* ως 15″ και ΜΟΝΟ όσο τρέχει πραγματικά αίτημα, ό,τι λείπει γράφεται «Φορτώνει»· μετά «δεν μπορώ να ελέγξω». Γνωστή υπέρβαση, καταιγίδα και χαμένο GPS δεν κρύβονται ποτέ από αυτό */ C={at:now,r:l}; return l; }
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function hmD(ms){ return new Date(ms).getDate()!==new Date().getDate()?B.wxTop.fmt.hour(ms,true):hm(ms); }
function why(l,ms){ var q=l.hs.filter(function(x){ return x.ms===ms; })[0]; if(!q||!l.S) return ''; try{ var v=B.wxCard.why1(q); return v; }catch(e){ return ''; } }
function val(l,i){ try{ var V=B.wxCard.verdictAt(l.S,i); return V.replace(/^[✕!]\s*/,''); }catch(e){ return ''; } }
/* «μέσα στα όρια ως …»: κανόνες στο tripwx.js (okTo). Λέει και γιατί σταματά, όταν σταματά σε σκοτάδι ή σε ώρα χωρίς στοιχεία */
function okTx(l,night){ var r=X.okTo(l.hs,Date.now(),night); if(!r) return ''; return r.k==='night'?T(' ως το σκοτάδι (',' until dark (')+hmD(r.ms)+')':T(' ως ',' until ')+hmD(r.ms)+(r.k==='gap'||r.k==='na'?T(' · μετά χωρίς στοιχεία',' · then no data'):''); }
function spot(){ return T('Πρόγνωση για αυτό το σημείο, όχι για τη διαδρομή','Forecast for this spot, not for the route'); }
function was(l){ return l.due?T(' · είχες ',' · you had ')+hm(l.due):''; }
/* ώρα αναχώρησης σε λόγια· με ενεργό MOB ποτέ ώρα */
function backTx(l){ var b=l.back; if(!b) return ''; if(l.mob) return T('Επιστροφή μετά το MOB','Return after the MOB'); return b.k==='by'?T('Ξεκίνα επιστροφή έως ','Start back by ')+hmD(b.ms):b.k==='now'||(b.k==='turn'&&b.act)?T('Ξεκίνα επιστροφή τώρα','Start back now'):b.k==='leave'?(b.act?T('Ξεκίνα να φεύγεις τώρα','Start leaving now'):T('Φύγε αρκετά νωρίτερα: δεν ξέρω πόσο χρόνο θέλεις','Leave well before: I don’t know how long you need')):''; }
var NEXT={later:function(l){ return '! '+T('Χαλάει ','Turns bad ')+hmD(l.bad)+(why(l,l.bad)?' · '+why(l,l.bad):''); },
  na:function(l){ return l.load&&l.na!=='gps'?'… '+T('Φορτώνει','Loading'):l.na==='gps'?'? GPS '+T('χάθηκε','lost')+(l.fix?' · '+hm(l.fix.t):''):l.off?'? '+T('Χωρίς ίντερνετ, παλιά πρόγνωση','No internet, old forecast'):l.land?'? '+T('Στη στεριά','On land'):'? '+T('Λείπουν στοιχεία','Data missing'); },
  near:function(){ return '! '+T('Κοντά στα όριά σου','Close to your limits'); }, night:function(){ return '☾ '+T('Νύχτα','Night'); }, storm:function(){ return ''; }, out:function(l){ return '✕ '+T('Εκτός ορίων τώρα','Over your limits now'); }, ok:function(){ return ''; }};
/* {cls, main, sub}: main = το πρώτο που πρέπει να διαβάσεις, sub = ό,τι άλλο ισχύει μαζί */
function text(l){ l=l||state(); var i0=l.hs.length?l.hs[0].i:-1, main='', sub=[], t, note=null;
  switch(l.k){
    case 'out': main='✕ '+T('Εκτός ορίων · ','Over your limits · ')+val(l,i0); if(l.mob) sub.push(T('Επιστροφή μετά το MOB','Return after the MOB')); break;
    case 'storm': main=''; break; /* η καταιγίδα έχει τη δική της γραμμή (storm-trip.js): κείμενα, φύλλο και στάδια δεν αλλάζουν */
    case 'later': main=NEXT.later(l); t=backTx(l); sub.push(t?t+(l.mob||l.back.k==='leave'?'':was(l)):was(l).replace(/^ · /,'')); if(!l.mob&&l.back.k==='by') note=[T('Εκτίμηση με τον καιρό εδώ, η διαδρομή δεν ελέγχθηκε','Estimate from the weather here, the route was not checked'),T('Εκτίμηση','Estimate')]; break;
    case 'na': if(l.load&&l.na!=='gps'){ main='… '+T('Φορτώνει την πρόγνωση για τη θέση σου','Loading the forecast for your position'); break; } if(l.land){ main='? '+T('Η θέση σου είναι στη στεριά','Your position is on land'); sub.push(T('Τα όρια ελέγχονται μόνο στη θάλασσα','Limits are checked only at sea')); break; } main='? '+T('Δεν μπορώ να ελέγξω τα όριά σου','I cannot check your limits'); sub.push(l.na==='gps'?T('Χάθηκε το GPS','GPS lost')+(l.fix?T(' · τελευταία θέση ',' · last position ')+hm(l.fix.t):T(' · θέση άγνωστη',' · position unknown')):l.off?T('Χωρίς ίντερνετ','No internet'):l.na==='storm'?T('Η καταιγίδα δεν ελέγχθηκε','Storms not checked'):T('Λείπουν στοιχεία πρόγνωσης','Forecast data missing')); break;
    case 'near': var q=l.hs.filter(function(x){ return x.lv===1&&x.k!=='night'; })[0]; main='! '+(q&&q.i===i0?val(l,i0):T('Κοντά στα όριά σου','Close to your limits')+(q?T(' από ',' from ')+hmD(q.ms):'')); break;
    case 'night': main='☾ '+T('Νύχτα · καιρός μέσα στα όρια','Night · weather within limits')+okTx(l,true); if(!l.mob) note=[spot(),T('Μόνο εδώ','Here only')]; break;
    default: main='✓ '+T('Μέσα στα όριά σου','Within your limits')+okTx(l,false); if(!l.mob) note=[spot(),T('Μόνο εδώ','Here only')]; }
  if(l.mob&&l.k!=='out'&&l.k!=='later'&&l.also.indexOf('later')<0) sub.unshift(T('Επιστροφή μετά το MOB','Return after the MOB'));
  l.also.forEach(function(k){ if(k==='na'&&l.na==='storm'&&l.k==='storm') return; var x=NEXT[k]?NEXT[k](l):''; if(x&&!(k==='later'&&l.k==='storm'&&false)) sub.push(x+(k==='later'&&backTx(l)?' · '+backTx(l):'')); });
  return {cls:l.tone,main:main,sub:sub.filter(Boolean).join(' · '),note:note}; }
/* πάνω γραμμή μέσα στο .wtlim της πάνω κάρτας· την καλεί το wxtop.js (tripPaint) */
function paintLine(box){ var l=state(), t=text(l), html=(t.main?'<i>'+T('ΕΔΩ · ΤΩΡΑ','HERE · NOW')+'</i><b></b>':'')+(t.sub?'<span></span>':'')+(t.note?'<em class="nl"></em><em class="ns"></em>':''), k=t.cls+'|'+t.main+'|'+t.sub+'|'+(t.note||''); if(box._tk!==k||!box.firstChild){ box._tk=k; box.innerHTML=html; if(t.main) box.querySelector('b').textContent=t.main; if(t.sub) box.querySelector('span').textContent=t.sub; if(t.note){ box.querySelector('.nl').textContent=t.note[0]; box.querySelector('.ns').textContent=t.note[1]; } } box.className='wtlim tcl '+(t.main?t.cls:'yellow only'); box.hidden=!(t.main||t.sub); var ck=l.back?l.back.k+(l.back.ms||'')+l.mob:'-'+l.mob+(l.gps||''); if(ck!==paintLine.c){ paintLine.c=ck; setTimeout(function(){ try{ B.mcPanelNow&&B.mcPanelNow(); }catch(e){} },0); } var fk=fab(false); if(fk!==paintLine.f){ paintLine.f=fk; try{ B.fabPaint&&B.fabPaint(); }catch(e){} } }
/* κελί «ΕΠΙΣΤΡΟΦΗ»: με κίνδυνο πριν την ώρα σου η μεγάλη ώρα γίνεται «ως πότε να ξεκινήσεις», η δική σου μένει μικρή. Καθυστέρηση: το σημερινό κελί */
/* ενεργό MOB (P0 Dot): καμία ώρα επιστροφής, ό,τι άλλο κι αν ισχύει· η προθεσμία και η ειδοποίηση της επαφής τρέχουν όπως πριν */
function cell(D){ if(!on()||!D) return null; var l=state(), b=l.back; if(l.mob) return {lab:T('ΕΠΙΣΤΡΟΦΗ','BACK BY'),val:T('μετά το MOB','after MOB'),sub:D<Date.now()?T('πέρασε η ώρα σου','your time has passed'):'',cls:'tca sm'}; if(D<Date.now()) return null; if(!b||b.k==='leave'||(l.k!=='later'&&l.k!=='out'&&l.also.indexOf('later')<0)) return null; var had=T('είχες ','you had ')+hm(D);
  if(b.k==='by') return {lab:T('ΞΕΚΙΝΑ ΕΩΣ','START BACK BY'),val:hm(b.ms),sub:had,cls:'tca'}; if(b.k==='now') return {lab:T('ΞΕΚΙΝΑ','START BACK'),val:T('τώρα','now'),sub:had,cls:'tca'}; return {lab:T('ΧΑΛΑΕΙ','TURNS BAD'),val:hm(l.bad),sub:had,cls:'tca'}; }
/* κεντρικό κουμπί: πράσινο μόνο όταν όλα ελέγχθηκαν και είναι μέσα στα όρια */
function fab(late){ if(!want()) return ''; try{ return X.fab(state(),mob(),late); }catch(e){ return 'neutral'; } }
var sT=0; function soon(){ clearTimeout(sT); sT=setTimeout(function(){ document.body.classList.toggle('gpslost',on()&&X.gpsLost((fix()||{}).t,Date.now())); if(!want()) return; try{ B.wxTopPaint&&B.wxTopPaint(); }catch(e){} try{ B.fabPaint&&B.fabPaint(); }catch(e){} try{ B.colPos&&B.colPos(); }catch(e){} },60); }
function drop(){ C.at=0; soon(); }
['online','offline','alkyon-pos'].forEach(function(n){ var t0=0; window.addEventListener(n,function(){ if(n==='alkyon-pos'&&Date.now()-t0<3000) return; t0=Date.now(); if(want()) drop(); }); });
B.on('store',function(k){ if(want()&&/^alkyon-(direct|mob|mobat|limits|safe|smart|storm)$/.test(k)) drop(); }); B.on('trip',function(){ C.at=0; setTimeout(soon,50); });
setInterval(function(){ if(want()&&!document.hidden) soon(); },5000);
B.tripCard={flag:flag,want:want,on:on,state:state,text:text,line:paintLine,cell:cell,fab:fab,mobRow:mobRow,mobT:mobT,kind:kind,foot:foot,fix:fix,mob:mob,medium:medium,lost:function(){ var f=fix(); return X.gpsLost(f&&f.t,Date.now()); },drop:drop,_r:R};
})();
