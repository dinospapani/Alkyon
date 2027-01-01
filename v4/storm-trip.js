/* Alkyon 4 · m-storm-trip (Dinos 26/12/2026 08:24 «Ναι εγκρίνω», ⚠ ασφάλεια · brief claude/alkyon-m-storm-trip-brief-2026-12-26.md v6)
   Προειδοποίηση για καταιγίδα όσο τρέχει η έξοδος (ή η άγκυρα), με ανοιχτή εφαρμογή. Κωδικός καιρού ≥ 95, τωρινή ώρα και οι επόμενες.
   Στάδια: 1 Νωρίς · 2 Γύρνα · 3 Τώρα. Μόνιμη γραμμή χωρίς ✕ (Χάρτης, Μεγάλα κουμπιά, άλλες σελίδες), ένα μήνυμα ανά στάδιο, φύλλο «Καταιγίδα».
   Παλιά ή αποθηκευμένη πρόγνωση μόνο προειδοποιεί ή κρατά προειδοποίηση· ποτέ δεν τη σβήνει ούτε καθησυχάζει. Κλειστή οθόνη: μόνο ο server. */
(function(G){
'use strict';
var H=3600000, MIN=60000;
/* ---------- καθαρές συναρτήσεις (tests/unit/m-storm-trip.test.mjs) ---------- */
function tzOf(f){ return Number.isFinite(+(f&&f.tz))?+f.tz:0; }
function hoursOf(f){ var tz=tzOf(f), o=[]; ((f&&f.days)||[]).forEach(function(d){ (d.hours||[]).forEach(function(q){ if(!q||!q.t) return; var m=Date.parse(String(q.t).slice(0,13)+':00:00Z')-tz*MIN; if(isFinite(m)) o.push({ms:m,code:typeof q.code==='number'&&isFinite(q.code)?q.code:null,lab:String(q.t).slice(11,13)+':00'}); }); }); return o.sort(function(a,b){ return a.ms-b.ms; }); }
function floorH(now,tz){ return Math.floor((now+tz*MIN)/H)*H-tz*MIN; }
/* home = λεπτά ως το λιμάνι ή null. Κοιτά την τωρινή ώρα και τις επόμενες max(4, ⌈(home + 60) / 60⌉). */
function scan(f,now,home,code){ code=code||95; var tz=tzOf(f), hs=hoursOf(f), n0=floorH(now,tz), n=home!=null?Math.max(4,Math.ceil((home+60)/60)):4, end=n0+n*H, by={}, r={storm:null,gap:false}; hs.forEach(function(q){ by[q.ms]=q; });
  for(var t=n0;t<=end;t+=H){ var q=by[t]; if(!q||q.code==null){ r.gap=true; continue; } if(!r.storm&&q.code>=code) r.storm=q; }
  /* next: η πρώτη ώρα ≥ 95 από τώρα και μετά, και έξω από το παράθυρο (έλεγχος agent P1: το παράθυρο μικραίνει όσο πλησιάζεις στο λιμάνι — αυτό δεν είναι «έφυγε») · past: η προηγούμενη ώρα είχε καταιγίδα */
  r.next=hs.filter(function(q){ return q.ms>=n0&&q.code!=null&&q.code>=code; })[0]||null; r.past=!!(by[n0-H]&&by[n0-H].code>=code)&&now-n0<30*MIN;
  if(!r.storm) return r; var s=r.storm, st=[]; hs.forEach(function(q){ if(q.code!=null&&q.code>=code) st.push(q.ms); });
  /* επεισόδιο: ώρες ≥ 95 με κενό ως 2 ώρες, και προς τα πίσω · τέλος = αρχή της τελευταίας + 60′ */
  var a=s.ms, z=s.ms, i=st.indexOf(s.ms), k; for(k=i+1;k<st.length&&st[k]-z<=3*H;k++) z=st[k]; for(k=i-1;k>=0&&a-st[k]<=3*H;k--) a=st[k];
  r.s=a; r.e=z+H; r.at=s.ms; r.lab=s.lab; var lead=(s.ms-now)/MIN; r.stage=s.ms<=n0?3:lead<=Math.max(120,home!=null?home+60:0)?2:1; r.late=home!=null&&r.stage===2&&lead<home; return r; }
function same(ep,s,e){ return !!ep&&s<=ep.e+3*H&&e>=ep.s-3*H; }
function km(a,b,c,d){ var R=Math.PI/180, x=(d-b)*R*Math.cos((a+c)/2*R), y=(c-a)*R; return Math.sqrt(x*x+y*y)*6371; }
/* Η κρίση μιας στιγμής. I = {now, pos:{lat,lon}|null, data:{f, ft (ms ή null = άγνωστη), lat, lon}|null, home, online, startedAt}, ep = αποθηκευμένο επεισόδιο ή null.
   → {k:'storm'|'gone'|'gap'|'ok', …, ep, send (στάδιο που θέλει μήνυμα ή 0), bye (μία φορά)} */
function judge(I,ep){ var now=I.now, D=I.data, o={k:'ok',send:0,bye:false,ep:ep||null}, age=null, far=null, use=null;
  if(ep&&ep.gone&&now-ep.e>3*H&&now-ep.gone>3*H) ep=o.ep=null;
  if(D&&D.f){ age=D.ft!=null?Math.max(0,now-D.ft):null; far=I.pos&&D.lat!=null?km(I.pos.lat,I.pos.lon,D.lat,D.lon):null; if((age==null||age<=6*H)&&(far==null?!!I.pos:far<=25)) use=scan(D.f,now,I.home,I.code); }
  o.ft=D?D.ft:null; o.age=age; o.far=far; o.unk=!!(D&&D.f&&age==null); o.old=age==null||age>3*H;
  if(use&&use.storm){ if(ep&&ep.gone&&same(ep,use.s,use.e)) o.back=true; if(!same(ep,use.s,use.e)||ep.gone) ep=Object.assign({s:use.s,e:use.e,stage:0},ep&&ep.gone&&ep.now&&now-ep.gone<30*MIN?{now:1}:null); /* είπαμε «έφυγε» και ξαναγύρισε: νέο μήνυμα, και μέσα στις 3 ώρες (Dinos 26/12 10:16 «Ναι») */ else ep=Object.assign({},ep,{s:use.s,e:use.e}); ep.at=use.at; ep.lab=use.lab; ep.seen=now; if(use.stage===3) ep.now=1; if(use.stage>ep.stage){ o.send=use.stage; ep.stage=use.stage; }
    o.k='storm'; o.stage=use.stage; o.lab=use.lab; o.late=use.late; o.ep=ep; return o; }
  var live=!!(ep&&!ep.gone), clean=!!(use&&!use.gap&&age!=null&&age<=3*H), fresh=clean&&age<=35*MIN&&I.online!==false;
  if(live&&clean&&use.next&&(same(ep,use.next.ms,use.next.ms+H)||use.next.ms-now<=12*H)){ var q=use.next, sm=same(ep,q.ms,q.ms+H); ep=Object.assign({},sm?ep:{stage:1},{s:q.ms,e:q.ms+H,at:q.ms,lab:q.lab,seen:now}); o.k='storm'; o.stage=1; o.lab=q.lab; o.late=false; o.ep=ep; return o; }
  if(!ep&&clean&&use.past){ o.k='gone'; return o; } /* η καταιγίδα της πρόγνωσης μόλις πέρασε και η εφαρμογή ήταν κλειστή: ο κανόνας των 30′, χωρίς μήνυμα */
  if(live&&fresh){ ep=Object.assign({},ep,{gone:now}); o.ep=ep; o.bye=true; }
  if(ep&&ep.gone){ if(ep.now&&now-ep.gone<30*MIN){ o.k='gone'; o.ep=ep; return o; } if(clean) return o; }
  else if(live){ if(now<=ep.e+30*MIN){ o.k='storm'; o.kept=true; o.lab=ep.lab; var lead=(ep.at-now)/MIN; o.stage=now>=ep.at?3:lead<=Math.max(120,I.home!=null?I.home+60:0)?2:1; o.late=I.home!=null&&o.stage===2&&lead<I.home; if(o.stage===3) ep.now=1; if(o.stage>ep.stage){ o.send=o.stage; ep=Object.assign({},ep,{stage:o.stage}); } o.ep=ep; return o; } o.ep=ep=null; }
  if(clean) return o;
  o.k='gap'; o.why=!I.pos?'pos':use&&!use.gap&&(age==null||age>3*H)?'old':D&&D.f&&!use?(I.online===false?'net':'old'):use&&use.gap&&age!=null&&age<=3*H?'part':I.online===false?'net':use?'old':'none'; return o; }
/* ---------- κείμενα ---------- */
var TX={ /* [ΕΛ, EN] ανά στάδιο 1, 2, 3 */
  boat:[['Ετοίμασε την επιστροφή. Μπορεί να έρθει νωρίτερα.','Get ready to head back. It may come earlier.'],['Ξεκίνα την επιστροφή τώρα. Μπορεί να έρθει νωρίτερα.','Head back now. It may come earlier.'],['Πήγαινε τώρα στο κοντινότερο λιμάνι ή καταφύγιο.','Go now to the nearest port or shelter.']],
  kayak:[['Μείνε κοντά στην ακτή. Μπορεί να έρθει νωρίτερα.','Stay close to shore. It may come earlier.'],['Βγες στην ακτή και φύγε τώρα.','Get ashore and leave now.'],['Βγες στην κοντινότερη ακτή που μπορείς τώρα.','Get to the nearest shore you can reach now.']],
  shore:[['Ετοιμάσου να φύγεις. Μπορεί να έρθει νωρίτερα.','Get ready to leave. It may come earlier.'],['Μάζεψε και φύγε τώρα.','Pack up and leave now.'],['Φύγε από το νερό τώρα, σε κτίριο ή αυτοκίνητο.','Get away from the water now, into a building or car.']],
  bank:[['Μείνε κοντά στην όχθη. Μπορεί να έρθει νωρίτερα.','Stay close to the bank. It may come earlier.'],['Βγες στην όχθη και φύγε τώρα.','Get to the bank and leave now.'],['Βγες στην κοντινότερη όχθη τώρα. Μετά σε κτίριο ή αυτοκίνητο.','Get to the nearest bank now. Then into a building or car.']],
  spear:[['Μείνε κοντά στην έξοδό σου. Μπορεί να έρθει νωρίτερα.','Stay close to your exit point. It may come earlier.'],['Τέλος οι βουτιές. Βγες και φύγε τώρα.','No more dives. Get out and leave now.'],['Βγες από το νερό τώρα.','Get out of the water now.']],
  spearBoat3:['Ανέβα στο σκάφος τώρα και πήγαινε στο κοντινότερο λιμάνι.','Get on the boat now and go to the nearest port.'],
  late:['Δεν προλαβαίνεις το λιμάνι σου. Πήγαινε στο κοντινότερο καταφύγιο τώρα.','You won’t reach your port in time. Go to the nearest shelter now.'],
  gone:['Η πρόγνωση δεν δείχνει πια καταιγίδα. Μπορεί να αλλάξει· κοίτα τον ουρανό. Αν άκουσες βροντή, περίμενε 30′ από την τελευταία.','The forecast no longer shows a thunderstorm. It may change, watch the sky. If you heard thunder, wait 30′ after the last one.'] };
/* m = {k:'boat'|'kayak'|'shore'|'bank'|'spear', sub:'boat'|'shore'|''} */
function advice(m,stage,late,en){ var i=en?1:0; if(late&&(m.k==='boat')) return TX.late[i]; if(m.k==='spear'&&stage===3){ if(m.sub==='shore') return TX.shore[2][i]; if(m.sub==='boat') return TX.spearBoat3[i]; } return (TX[m.k]||TX.boat)[stage-1][i]; }
function title(stage,lab,en){ return stage===3?(en?'Possible thunderstorm now':'Πιθανή καταιγίδα τώρα'):(en?'Possible thunderstorm around ':'Πιθανή καταιγίδα γύρω στις ')+lab; }
/* τίτλος μηνύματος όταν ξαναγύρισε αφού είπαμε «δεν δείχνει πια» (Dinos 26/12 10:32 «Ναι»)· η γραμμή μένει όπως είναι */
function backTitle(stage,lab,en){ return stage===3?(en?'The forecast shows a thunderstorm again, now':'Η πρόγνωση δείχνει ξανά καταιγίδα, τώρα'):(en?'The forecast shows a thunderstorm again, around ':'Η πρόγνωση δείχνει ξανά καταιγίδα, γύρω στις ')+lab; }
/* μέσο της εξόδου: s = κατάσταση εξόδου, side = alkyon-fside, anchor = άγκυρα χωρίς έξοδο */
function medium(s,prof,side){ s=s||{}; var c=s.ctx||{}, v=s.vesselSnap&&s.vesselSnap.kind||'', w=c.w||(prof==='lake'?'lake':'sea'), craft=c.p==='shore'?'shore':v;
  if(prof==='spear') return {k:'spear',sub:c.p==='shore'||craft==='shore'?'shore':craft?'boat':side==='boat'||side==='shore'?side:''};
  if(w!=='sea'||prof==='lake') return craft&&craft!=='shore'?{k:'bank',sub:craft==='kayak'||craft==='float'?'kayak':'boat'}:{k:'shore',sub:'bank'};
  if(prof==='shore'||craft==='shore') return {k:'shore',sub:''}; if(craft==='kayak'||craft==='float') return {k:'kayak',sub:''}; return {k:'boat',sub:''}; }
var API={scan:scan,judge:judge,advice:advice,title:title,backTitle:backTitle,medium:medium,hoursOf:hoursOf,same:same,TX:TX};
if(typeof module!=='undefined'&&module.exports){ module.exports=API; return; }
G.AlkyonStorm=API;
var B=G.AK; if(!B||!G.document) return;
var h=B.h, T=B.T, EN=B.EN, ls=B.ls, KEY='alkyon-storm';
/* ---------- είσοδοι ---------- */
function trip(){ try{ var s=B.trip&&B.trip.state(); return s&&s.active?s:null; }catch(e){ return null; } }
function anchor(){ try{ return B.anchor?B.anchor():null; }catch(e){ return null; } }
function key(){ var s=trip(); if(s) return String(s.id||s.start||'trip'); var a=anchor(); return a?'anchor:'+a.t:''; }
function pos(){ var now=Date.now(), c=[]; if(trip()){ try{ c.push(B.trip.fix&&B.trip.fix()); }catch(e){} c.push(trip().last); try{ c.push(B.lastPos&&B.lastPos()); }catch(e){} } else { var a=anchor(); if(a) return {lat:a.lat,lon:a.lon,t:now}; }
  for(var i=0;i<c.length;i++){ var p=c[i]; if(p&&typeof p.lat==='number'&&typeof p.lon==='number'&&+p.t>0&&now-p.t<=30*MIN) return {lat:p.lat,lon:p.lon,t:+p.t}; } return null; }
/* λεπτά ως το λιμάνι, μόνο με ταχύτητα που έβαλε ο χρήστης· ποτέ με την προεπιλογή 15 kn του smart.js */
function home(p){ try{ if(!p) return null; var s=trip(), sm=ls.get('alkyon-smart',null)||{}, hm=sm.home, sn=s&&s.vesselSnap, V=B.vessels, v=sn&&V&&V.get?V.get(sn.id):null, mn=V&&V.main?V.main():null, cr=v&&+v.cruise>0?+v.cruise:(!sn||(mn&&sn.id===mn.id))&&+sm.cruise>0?+sm.cruise:0; if(!s||!hm||typeof hm.lat!=='number'||!(cr>0)||(B.homeFar&&B.homeFar(p,hm))) return null; return km(p.lat,p.lon,hm.lat,hm.lon)*1.1/1.852/cr*60; }catch(e){ return null; } }
function med(){ var s=trip(); if(!s) return {k:'boat',sub:''}; var side=''; try{ side=localStorage.getItem('alkyon-fside')||''; side=side.replace(/"/g,''); }catch(e){} return medium(s,s.prof||(B.prof?B.prof():'boat'),side); }
/* ---------- έλεγχος ---------- */
var loadT=0, st={k:'ok'}, busy=null, fail=false, M={k:'boat',sub:''}, HM=null, pend=null, saidK='', forced=null;
function data(){ var c=ls.get('alkyon-wxa',null); if(!c||!c.f||!c.f.days) return null; return {f:c.f,ft:c.ft===undefined?null:c.ft,lat:c.lat,lon:c.lon,t:c.t}; }
function load(p){ var c=ls.get('alkyon-wxa',null); if(c&&c.f&&c.ft&&Date.now()-c.ft<25*MIN&&Date.now()-c.t<25*MIN&&Math.abs(c.lat-p.lat)<0.05&&Math.abs(c.lon-p.lon)<0.05){ fail=false; return Promise.resolve(); }
  if(!G.PF||!PF.getForecast) return Promise.resolve(); var t0=Date.now(); loadT=t0; return PF.getForecast(p.lat,p.lon,null,{days:2}).then(function(f){ if(!f||!f.days) throw 0; fail=false; ls.set('alkyon-wxa',{t:Date.now(),ft:B.wxFt(p.lat,p.lon,t0),lat:p.lat,lon:p.lon,f:f}); }).catch(function(){ fail=true; }).then(function(){ loadT=0; }); }
/* ώρα λήψης της πρόγνωσης για το σημείο, από την πύλη καιρού (wxsrc.js): null = άγνωστη (παλιό αντίγραφο χωρίς σφραγίδα) */
B.wxFt=B.wxFt||function(la,lo,t0){ try{ return G.AlkyonWx&&AlkyonWx.ftOf?AlkyonWx.ftOf(la,lo,t0):Date.now(); }catch(e){ return null; } };
function offline(){ return navigator.onLine===false||fail; }
function eval_(){ var k=key(); if(!k){ if(ls.get(KEY,null)) ls.set(KEY,null); st={k:'ok'}; paint(); return; }
  var p=pos(), rec=ls.get(KEY,null), ep=rec&&rec.id===k?rec.ep:null; M=med(); HM=home(p); var s=trip(), r=judge({now:Date.now(),code:B.STORM,pos:p,data:data(),home:HM,online:!offline()},ep);
  if(JSON.stringify(ep||null)!==JSON.stringify(r.ep||null)) ls.set(KEY,{id:k,ep:r.ep||null});
  if(r.k==='gap'&&s&&Date.now()-s.start<30000) r.k='ok'; /* στα πρώτα 30″ δεν βγαίνει */
  if(r.k==='gap'&&loadT&&Date.now()-loadT<20000&&navigator.onLine!==false) r.k='ok'; /* όσο κατεβαίνει η πρόγνωση (ως 20″) */
  st=r; paint(); if(r.send) pend={stage:r.send,r:r,back:!!r.back||!!(pend&&pend.back),wx:pend&&pend.wx}; else if(r.bye) byeMsg(); }
function tick(){ if(busy) return busy; var k=key(); if(!k){ eval_(); return Promise.resolve(); } var p=pos(); if(p&&navigator.onLine!==false&&!data()) loadT=Date.now(); eval_(); if(pend&&pend.stage===3) flush(); if(!p||navigator.onLine===false){ flush(); return Promise.resolve(); }
  busy=load(p).then(function(){ eval_(); if(pend&&pend.stage===3) flush(); /* «Τώρα»: χωρίς αναμονή */ if(!pend) return; var w=B.wxAlerts&&B.wxAlerts.tick?B.wxAlerts.tick():null; return Promise.race([Promise.resolve(w),new Promise(function(z){ setTimeout(z,4000); })]); }).catch(function(){}).then(function(){ busy=null; flush(); }); return busy; }
/* sea-tools.js wxCheck: άνεμος / κύμα εκτός ορίων στην ίδια εκτέλεση → ένα μήνυμα, πρώτη η καταιγίδα */
function join(t){ if(!pend) return false; pend.wx=String(t||'').replace(/^⚠\s*/,''); return true; }
function flush(){ if(!pend) return; var q=pend; pend=null; if(st.k!=='storm'){ if(q.wx&&B.mobSearch&&B.mobSearch()){ try{ if(B.inboxAdd) B.inboxAdd(T('Καιρός','Weather'),q.wx,'trip'); }catch(e){} } else if(q.wx&&B.toast) B.toast('⚠ '+q.wx,9000); return; } send('⛈ '+(q.back?backTitle:title)(st.stage,st.lab,EN),advice(M,st.stage,st.late,EN)+(q.wx?' '+q.wx+'.':''),st.stage); }
function send(ti,bo,stage){ try{ navigator.vibrate&&navigator.vibrate(stage===3?[500,150,500,150,500,150,700]:[300,150,300]); }catch(e){}
  try{ if(B.inboxAdd) B.inboxAdd(ti,bo,'trip',{id:'storm:'+key()}); }catch(e){}
  try{ if(document.hidden&&'Notification' in G&&Notification.permission==='granted'){ navigator.serviceWorker.getRegistration(new URL('../',location.href).href).then(function(r){ if(r) return r.showNotification(ti,{body:bo,icon:'../icon-192.png',tag:'alkyon-storm',renotify:true,vibrate:[300,150,300]}); new Notification(ti,{body:bo}); }).catch(function(){}); return; } }catch(e){}
  if(B.toast) B.toast(ti+' · '+bo,stage===3?12000:9000); }
function byeMsg(){ var t=TX.gone[EN?1:0]; try{ if(B.inboxAdd) B.inboxAdd(T('Καταιγίδα','Thunderstorm'),t,'trip',{id:'storm:'+key()}); }catch(e){} if(B.toast) B.toast(t,9000); }
/* ---------- γραμμή ---------- */
var IC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 7.5a3.8 3.8 0 0 1-.5 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12.8 11l-3 5h3.4l-1.6 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function src(){ if(st.k!=='storm') return ''; if(st.unk) return T('Παλιά πρόγνωση','Old forecast'); if(st.ft==null) return ''; if(!(st.age>3*H||offline()||st.kept)) return ''; return T('Λήψη πρόγνωσης ','Forecast downloaded ')+hm(st.ft)+(st.far>5?' · '+Math.round(st.far)+T(' km από εδώ',' km from here'):''); }
function gapTx(){ var w={net:T('χωρίς σήμα','no signal'),pos:T('χωρίς θέση','no position'),part:T('ελλιπής πρόγνωση','incomplete forecast'),old:T('παλιά πρόγνωση','old forecast'),none:T('χωρίς πρόγνωση','no forecast')}[st.why]||T('χωρίς πρόγνωση','no forecast'); return T('Καταιγίδα: δεν ελέγχθηκε · ','Thunderstorm: not checked · ')+w+T('. Κοίτα τον ουρανό.','. Watch the sky.'); }
/* στη σελίδα Πρόγνωση με τόπο > 25 km μακριά από την έξοδο: «στη θέση της εξόδου σου» */
function farPlace(){ try{ if((location.hash||'').slice(0,9)!=='#forecast') return false; var id=ls.get('alkyon-fcsel',''), a=ls.get('alkyon-places',[])||[], pl=a.filter(function(x){ return x&&x.id===id; })[0], p=pos(); return !!(pl&&p&&typeof pl.lat==='number'&&km(p.lat,p.lon,pl.lat,pl.lon)>25); }catch(e){ return false; } }
function mk(where){ if(st.k==='gap') return h('div',{class:'stl s0',role:'note','data-w':where},h('span',{class:'sttx'},h('b',{text:'ⓘ '+gapTx()})));
  if(st.k==='gone') return h('div',{class:'stl s0 gone',role:'note','data-w':where},h('span',{class:'sttx'},h('b',{text:TX.gone[EN?1:0]})));
  var ti=title(st.stage,st.lab,EN)+(where==='page'&&farPlace()?T(' στη θέση της εξόδου σου',' at your trip’s position'):''), ad=advice(M,st.stage,st.late,EN), so=src(), can=st.stage===3;
  return h('button',{type:'button',class:'stl s'+st.stage,'data-w':where,'aria-label':ti+'. '+ad+(so?' '+so+'.':'')+' '+T('Άνοιγμα οδηγιών','Open instructions'),onclick:sheet},h('span',{class:'stic',html:IC}),h('span',{class:'sttx'},h('b',{text:ti}),h('span',{class:'stad',text:ad}),so?h('small',{text:so}):null,can?h('small',{class:'stcan',text:T('Δεν προλαβαίνεις; Πάτα εδώ.','Can’t make it? Tap here.')}):null),h('i',{class:'stgo','aria-hidden':'true'},can?h('u',{text:T('Οδηγίες ','Help ')}):null,'›')); }
var els={}, sig='';
function put(name,parent,before){ var e=els[name]; if(!parent){ if(e){ e.remove(); delete els[name]; } return; } var s=JSON.stringify([st.k,st.stage,st.lab,st.late,st.why,M,src(),EN,name==='page'&&farPlace()]); if(!e||e._s!==s){ var n=mk(name); n._s=s; if(e) e.replaceWith(n); els[name]=e=n; } if(e.parentNode!==parent||(before&&e.nextSibling!==before)) parent.insertBefore(e,before||null); }
function onMap(){ return document.body.classList.contains('mapon'); }
function paint(){ var b=document.body, c=b.classList, on=st.k!=='ok', storm=st.k==='storm', top=onMap()&&c.contains('wxtopon')&&!c.contains('trck')&&(!c.contains('wxcardon')||!!(B.tripCard&&B.tripCard.on()))/* m-trip-wxcard: σε έξοδο η γραμμή μένει μέσα στην πάνω κάρτα */&&!(c.contains('mobnav')&&!c.contains('maptrip')) /* m-mob-endpend: χωρίς έξοδο (άγκυρα) η πάνω κάρτα κρύβεται στην πλοήγηση προς MOB· η γραμμή βγαίνει μόνη της */?document.querySelector('.wxtop:not([hidden])'):null, lr=top&&top.querySelector('.wtlrow'), big=document.querySelector('.bigtrip');
  c.toggle('stormon',storm); c.toggle('stormline',on); c.toggle('stormback',storm&&st.stage>=2);
  put('top',on&&lr?top:null,lr); if(top) top.classList.toggle('hasst',storm);
  var ii=big&&big.querySelector('.btinfo'); put('big',on&&ii?big:null,ii&&(els.big&&els.big.parentNode===big&&ii.nextSibling===els.big?els.big.nextSibling:ii.nextSibling));
  var fl=on&&!lr&&(onMap()||storm||st.k==='gone'); put('page',fl?b:null,null); if(els.page){ els.page.classList.toggle('mp',onMap()&&!c.contains('trck')); els.page.classList.toggle('tr',c.contains('trck')); els.page.classList.toggle('sx',!!document.querySelector('.sx:not([hidden])')); }
  b.style.setProperty('--stormh',els.page?Math.ceil(els.page.getBoundingClientRect().height)+'px':'0px'); c.toggle('stormpage',!!(els.page&&!onMap()));
  var s2=[st.k,st.stage,st.lab,!!lr].join(); if(s2!==sig){ sig=s2; if(B.colPos) try{ B.colPos(); }catch(e){} if(B.mcPanelNow) try{ B.mcPanelNow(); }catch(e){} }
  if(top) top.classList.toggle('stoff',st.k==='gap'||st.k==='gone'); if(s2!==paint._l&&B.wxTopPaint){ paint._l=s2; try{ B.wxTopPaint(); }catch(e){} } if(shUp) shUp(); say(); }
/* αναγνώστης οθόνης: μία φορά ανά στάδιο· Νωρίς polite, αλλιώς assertive· η εστίαση δεν μετακινείται */
var live={}; function say(){ var k=st.k==='storm'?key()+st.stage:''; if(k===saidK) return; saidK=k; if(!k) return; var m=st.stage===1?'polite':'assertive', e=live[m]; if(!e){ e=live[m]=h('div',{class:'stsr','aria-live':m,'aria-atomic':'true'}); document.body.append(e); } setTimeout(function(){ if(st.k==='storm') e.textContent=title(st.stage,st.lab,EN)+'. '+advice(M,st.stage,st.late,EN); },60); }
/* ---------- φύλλο «Καταιγίδα» ---------- */
function closedNote(){ var on=false; try{ on='Notification' in G&&Notification.permission==='granted'; if(G.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()) on=(ls.get('alkyon-notify',{})||{}).on===true; }catch(e){} var s=trip(), ok=on&&!!ls.get('alkyon-sess',null)&&!!(s&&B.trip.onServer&&B.trip.onServer()); return ok?'':T('Με κλειστή οθόνη δεν θα σε ειδοποιήσουμε για καταιγίδα.','With the screen off we won’t warn you about storms.'); }
function tips(m){ var bldg=T('μπες σε κλειστό κτίριο ή σε αυτοκίνητο με μεταλλική οροφή και κλειστά παράθυρα.','get into an enclosed building or a car with a metal roof and closed windows.'), a=[];
  var shore=[T('Κλειστό κτίριο ή αυτοκίνητο με μεταλλική οροφή και κλειστά παράθυρα. Τέντα, ομπρέλα και υπόστεγο δεν προστατεύουν.','An enclosed building or a car with a metal roof and closed windows. A tent, umbrella or open shelter does not protect you.'),T('Δεν προλαβαίνεις: φύγε από το νερό και από ψηλά σημεία. Άφησε το καλάμι. Όχι κάτω από μοναχικό δέντρο. Μην ξαπλώσεις.','Can’t make it: get away from the water and high ground. Put the rod down. Not under a lone tree. Do not lie down.')];
  var boat=[T('Πριν φτάσει: φόρα σωσίβιο, κατέβασε τα καλάμια. Άφησε τα εργαλεία, τα σηκώνεις μετά.','Before it arrives: put on a lifejacket, lower the rods. Leave the gear, you can lift it later.'),T('Δεν προλαβαίνεις, με καμπίνα: μείνε μέσα, μακριά από μέταλλα και ηλεκτρονικά.','Can’t make it, with a cabin: stay inside, away from metal and electronics.'),T('Χωρίς καμπίνα: ρίξε άγκυρα αν γίνεται με ασφάλεια και χαμήλωσε όσο μπορείς.','No cabin: anchor if it is safe to do so and get as low as you can.'),T('Ασύρματος μόνο σε ανάγκη.','Radio only in an emergency.')];
  if(m.k==='shore') a=shore; else if(m.k==='kayak'||(m.k==='bank'&&m.sub==='kayak')) a=[T('Φόρα σωσίβιο. Χαμήλωσε όσο μπορείς και συνέχισε προς την κοντινότερη στεριά, όχι απαραίτητα εκεί που ξεκίνησες. Άφησε το καλάμι κάτω.','Wear a lifejacket. Get as low as you can and keep going to the nearest land, not necessarily where you started. Put the rod down.'),T('Μόλις βγεις: φύγε από το νερό, σε κτίριο ή αυτοκίνητο.','Once ashore: get away from the water, into a building or car.')];
  else if(m.k==='spear') a=(m.sub==='shore'?shore:m.sub==='boat'?boat.concat([T('Στο λιμάνι: ','In port: ')+bldg]):shore).concat([T('Κάτω από το νερό δεν ακούς την ειδοποίηση. Κοίτα το κινητό σε κάθε διάλειμμα.','You can’t hear the alert under water. Check your phone at every break.')]);
  else a=boat.concat([(m.k==='bank'?T('Μόλις βγεις: ','Once ashore: '):T('Στο λιμάνι: ','In port: '))+bldg]);
  return a.concat([T('Ξανάρχισε μόνο 30′ μετά την τελευταία βροντή.','Start again only 30′ after the last thunder.')]); }
var shUp=null; /* ανοιχτό φύλλο: ακολουθεί το στάδιο (έλεγχος agents P1) */
function sheet(){ if(st.k!=='storm') return; var sh, box=h('div'), k0='';
  function fill(){ var k=[st.k,st.stage,st.lab,st.late,M.k,M.sub].join(); if(k===k0) return; k0=k; box.replaceChildren(sheetBody(function(){ sh.close(); })); }
  fill(); sh=B.sheet({title:T('Καταιγίδα','Thunderstorm'),cls:'stormsh',body:box,onclose:function(){ shUp=null; }}); shUp=fill; }
function sheetBody(shut){ var mob=null; if(M.k!=='shore'&&B.mob){ mob=h('button',{type:'button',class:'stmob','aria-label':T('MOB: άνθρωπος στη θάλασσα','MOB: man overboard'),text:'MOB'}); var go=function(){ shut(); B.mob(); }; if(B.mobTap) B.mobTap(mob,go); else mob.addEventListener('click',go); }
  var cn=closedNote(), on=st.k==='storm'; return h('div',{class:'stsh'},h('div',{class:'sttop s'+(on?st.stage:0)},h('span',{class:'sttx'},on?h('b',{text:title(st.stage,st.lab,EN)}):null,h('span',{class:'stad',text:on?advice(M,st.stage,st.late,EN):st.k==='gap'?gapTx():TX.gone[EN?1:0]})),mob),
    h('p',{class:'stthn',text:T('Αν ακούσεις βροντή, φύγε αμέσως, ακόμη κι αν δεν φαίνεται τίποτα.','If you hear thunder, leave at once, even if you see nothing.')}),
    trip()&&HM==null&&(M.k==='boat')?h('p',{text:T('Δεν ξέρουμε πόσο θέλεις για να γυρίσεις. Μην καθυστερείς.','We don’t know how long your trip back takes. Don’t delay.')}):null,
    h('ul',null,tips(M).map(function(t){ return h('li',{text:t}); })), cn?h('p',{class:'stcl',text:cn}):null,
    h('p',{class:'sub',text:T('Είναι πρόγνωση, δεν ανιχνεύει κεραυνούς.','This is a forecast, it does not detect lightning.')+' '+(st.ft!=null?T('Λήψη πρόγνωσης ','Forecast downloaded ')+hm(st.ft)+'.':T('Παλιά πρόγνωση.','Old forecast.'))})); }
/* φύλλο εξόδου (trip.js B.tripSheet): η γραμμή και «με κλειστή οθόνη…» */
B.stormTrip={tick:tick,join:join,ahead:function(){ return st.k==='storm'; },state:function(){ return st; },sheet:sheet,back:function(){ return st.k==='storm'&&st.stage>=2; },
  tripBox:function(){ var n=closedNote(); if(st.k==='ok'&&!n) return null; return h('div',{class:'stbox'},st.k==='ok'?null:mk('box'),n?h('p',{class:'sub stcl',text:n}):null); },paint:paint,_eval:eval_};
/* ---------- πότε ---------- */
setTimeout(tick,5000); setInterval(function(){ if(!document.hidden) tick(); },10*MIN); setInterval(function(){ if(!document.hidden&&key()) eval_flush(); },30000);
function eval_flush(){ eval_(); if(pend&&!busy) flush(); }
document.addEventListener('visibilitychange',function(){ if(!document.hidden) setTimeout(tick,800); });
G.addEventListener('online',function(){ setTimeout(tick,1500); }); G.addEventListener('hashchange',function(){ setTimeout(paint,350); }); G.addEventListener('resize',function(){ setTimeout(paint,60); });
var wasK=''; B.on('trip',function(){ var k=key(); if(k!==wasK){ wasK=k; setTimeout(tick,k?1200:0); } }); B.on('anchor',function(){ var k=key(); if(k!==wasK){ wasK=k; setTimeout(tick,k?1200:0); } }); B.on('tripend',function(){ ls.set(KEY,null); setTimeout(eval_,50); });
try{ new MutationObserver(function(){ clearTimeout(paint._t); paint._t=setTimeout(paint,60); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
})(typeof window!=='undefined'?window:globalThis);
