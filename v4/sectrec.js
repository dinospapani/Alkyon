/* Alkyon · m-sect-rec2 (24/12/2026, Dinos 16:48 «Ναι σε όλα»): μπάρα καταγραφής πραγματικού ντριφτ για τη νέα Τομή βυθού. ΜΟΝΟ για διαχειριστή
   (γραμμή στο Προφίλ › Διαχείριση)· δεν φορτώνεται για κανέναν άλλον και δεν δένεται με την έξοδο (δεν αγγίζει το trip.js).
   Τι κάνει: δικό της GPS (χρόνος = position.timestamp, δίπλα και ο χρόνος παράδοσης), οθόνη αναμμένη, μεγάλα κουμπιά «Νέο ντριφτ» (σημάδι off· ως 24/12 έγραφε «Έσβησα»), «Έριξα», «Πάτωσε»,
   «Δεν πάτωσε», Μοτέρ ON / OFF, αναίρεση 5″, «Τέλος» με παρατεταμένο πάτημα, βάθος και βάρος ανά ντριφτ, εξαγωγή αρχείου.
   Ιδιωτικότητα: το αρχείο (sectrack.recorder.dump) έχει μόνο μέτρα και χρόνους από το πρώτο στίγμα. Στη συσκευή αποθηκεύεται ΜΟΝΟ αυτό το αρχείο
   (IndexedDB «alkyon-sect-rec»), ποτέ η αρχή ή απόλυτος χρόνος· μετά από επανεκκίνηση αρχίζει ΝΕΑ καταγραφή (η παλιά εξάγεται ή σβήνεται).
   Κανένα μήνυμα σφάλματος δεν περιέχει θέση. Το όνομα του αρχείου δεν έχει ημερομηνία. */
(function(root){
'use strict';
var NODE=typeof module==='object'&&module.exports;
var TR=NODE?require('./sectrack.js'):(root.AKSectTrack||(root.AK&&root.AK.sectTrack));
var GEO=NODE?require('./sectgeo.js'):(root.AKSectGeo||(root.AK&&root.AK.sectGeo));
if(!TR) throw new Error('sectrec: λείπει το sectrack.js (φορτώνεται πρώτο)');

/* ---------- καθαρή λογική (και για τα unit tests) ---------- */
function pad(n){ return (n<10?'0':'')+n; }
function fmtDur(ms){ var s=Math.max(0,Math.floor((ms||0)/1000)), h=Math.floor(s/3600), m=Math.floor(s%3600/60); return (h?h+':'+pad(m):String(m))+':'+pad(s%60); }
/* ποιο κουμπί περιμένουμε μετά από το τελευταίο σημάδι (φωτίζεται, δεν κλειδώνει τα άλλα) */
function nextOf(last){ return last==='off'||last==='bottom'||last==='nobottom'?'drop':last==='drop'?'bottom':'off'; }
/* ηλικία τελευταίου στίγματος → κατάσταση της γραμμής: ok / stale (> 3″) / gap (> 10″) / none */
function gpsState(ageMs){ return ageMs==null?'none':ageMs>10000?'gap':ageMs>3000?'stale':'ok'; }
function fileName(n){ return 'alkyon-sect-track-'+Math.max(0,n|0)+'.json'; }   /* χωρίς ημερομηνία ή ώρα */
function platform(ua){ ua=String(ua||''); return /Android/i.test(ua)?'android':/iPhone|iPad|iPod/i.test(ua)?'ios':'web'; }   /* ούτε μοντέλο ούτε έκδοση συσκευής */
/* υπενθύμιση «Νέο ντριφτ» (Dinos 24/12 20:00 «Οκ συμφωνώ», Ε6.12). Ποτέ δεν γράφει σημάδι μόνη της. r: {armed,on,by}· e: {motor, fast, slow, mark}.
   ΟΠΛΙΖΕΙ: Μοτέρ πλώρης ON (by 'm'), ή ταχύτητα πάνω από REM_HI kn συνεχώς για REM_HOLD s (fast, by 's': ένα μόνο δείγμα δεν φτάνει, ο θόρυβος
   GPS σε βάση 10 s είναι ~1 kn). ΦΩΤΙΖΕΙ: οπλισμένη, μοτέρ OFF, και η ταχύτητα κάτω από REM_LO (slow)· για το μοτέρ αρκεί το OFF.
   ΣΒΗΝΕΙ μόνο με: πάτημα «Νέο ντριφτ» (off), «Έριξα» (drop: ο χρήστης συνεχίζει το ίδιο ντριφτ), ή Μοτέρ ON. Ποτέ από την ταχύτητα: δεν αναβοσβήνει. */
function remindStep(r,e){ r={armed:!!(r&&r.armed),on:!!(r&&r.on),by:(r&&r.by)||''}; e=e||{};
  if(e.mark==='off'||e.mark==='drop') return {armed:false,on:false,by:''};
  if(e.motor){ r.armed=true; r.on=false; r.by='m'; return r; }
  if(r.on) return r;
  if(e.fast&&!r.armed){ r.armed=true; r.by='s'; }
  if(r.armed&&!e.fast&&(e.slow||r.by==='m')) r.on=true;
  return r; }
/* ταχύτητα από ΘΕΣΕΙΣ (όχι της συσκευής): pb = [[t,lat,lon],…] των τελευταίων REM_SEC. null όταν η βάση είναι μικρότερη από REM_SEC ή πολύ παλιά (κενό) */
function knOf(pb,G){ var n=pb.length; if(n<2||!G) return null; var a=pb[0], b=pb[n-1], dt=(b[0]-a[0])/1000; if(dt<L.REM_SEC*0.9||dt>L.REM_SEC*3) return null; return G.kn(G.dist(a[1],a[2],b[1],b[2])/dt); }
var L={fmtDur:fmtDur,nextOf:nextOf,gpsState:gpsState,fileName:fileName,platform:platform,remindStep:remindStep,knOf:knOf,UNDO_MS:5000,HOLD_MS:1000,SAVE_MS:30000,REM_HI:4,REM_LO:1.5,REM_SEC:10,REM_HOLD:10,REM_ACC:15};
if(NODE){ module.exports=L; return; }

/* ---------- οθόνη ---------- */
var B=root.AK; if(!B) return;
var T=B.T, h=B.h, DB='alkyon-sect-rec', el=null, st=null, small=false, prevUid=null;
function now(){ return (root.performance&&performance.now)?performance.now():Date.now(); }   /* μονότονο· ποτέ δεν γράφεται ως απόλυτος χρόνος */
function uid(){ try{ var s=B.cloud&&B.cloud.session&&B.cloud.session(); return s&&s.uid||''; }catch(e){ return ''; } }
function css(){ if(document.getElementById('srecCss')) return; var s=document.createElement('style'); s.id='srecCss';
  s.textContent='.srec{position:fixed;left:8px;right:8px;bottom:calc(var(--nav-h,56px) + var(--safe-b,0px) + 26px);z-index:190;max-width:540px;margin:0 auto;padding:10px;border-radius:16px;background:#0a2633;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.5);font:600 15px var(--font,system-ui)}'+
  '.srec .srst{display:flex;gap:8px;align-items:center;min-height:44px}.srec .srtx{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;flex:1;font-variant-numeric:tabular-nums}.srec .srst b{font-size:20px}.srec .srst .bad{color:#ff8a80;font-weight:800}.srec .srst .warn{color:#ffd23f}'+
  '.srec .srx{margin-left:auto;min-width:44px;min-height:44px;border:0;border-radius:12px;background:rgba(255,255,255,.12);color:#fff;font:700 18px var(--font,system-ui)}'+
  '.srec .srbig{display:grid;gap:8px;margin-top:8px}.srec .srbig button{min-height:76px;border:3px solid transparent;border-radius:14px;background:#1d4a5e;color:#fff;font:800 24px var(--font,system-ui);text-align:center}'+
  '.srec .srbig button.next{border-color:#ffd23f}.srec button.hit{background:#2e7d32!important}'+
  '.srec .srrow{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.srec .srrow button{min-height:52px;border:0;border-radius:12px;background:rgba(255,255,255,.14);color:#fff;font:700 16px var(--font,system-ui);text-align:center}'+
  '.srec .srrow button.on{background:#ef6c00}.srec .srrow button.end{background:#8e1b1b}.srec .srrow button.off{visibility:hidden}'+
  '.srec .srsay{margin:0 0 8px;padding:8px 10px;border-radius:10px;background:#ffd23f;color:#10242e;font:700 14px var(--font,system-ui)}.srec .srnote{margin:8px 0 0;font:500 13px var(--font,system-ui);opacity:.85}.srec.under{display:none}.srec.small .srbig,.srec.small .srrow,.srec.small .srnote{display:none}'+
  '.srec .srfm{display:grid;grid-template-columns:auto 1fr 1fr;gap:6px 8px;align-items:center;margin-top:8px;max-height:44vh;overflow:auto}.srec .srfm .srwhen{grid-column:1/3;font:500 13px var(--font,system-ui);opacity:.85}.srec .srfm input,.srec .srfm select{min-height:44px;border-radius:10px;border:0;padding:0 10px;font:600 16px var(--font,system-ui);width:100%;box-sizing:border-box;background:#fff;color:#10242e}.srec .srfm small{grid-column:1/-1;opacity:.8}';
  document.head.appendChild(s); }

/* αποθήκη: ένα μόνο αντικείμενο {id:'cur', uid, d:<αρχείο εξαγωγής>} */
function idb(){ return new Promise(function(res,rej){ try{ var r=indexedDB.open(DB,1); r.onupgradeneeded=function(){ r.result.createObjectStore('rec',{keyPath:'id'}); }; r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(new Error('sectrec: αποθήκη')); }; }catch(e){ rej(new Error('sectrec: αποθήκη')); } }); }
function dbDo(mode,fn){ return idb().then(function(d){ return new Promise(function(res,rej){ var tx=d.transaction('rec',mode), q=fn(tx.objectStore('rec')); tx.oncomplete=function(){ d.close(); res(q&&q.result); }; tx.onerror=tx.onabort=function(){ d.close(); rej(new Error('sectrec: αποθήκη')); }; }); }); }
function saved(){ return dbDo('readonly',function(s){ return s.get('cur'); }).then(function(o){ var me=uid(); if(o&&o.uid!==me){ if(o.uid&&me) return wipe().then(function(){ return null; }); return null; }   /* άλλος λογαριασμός → σβήνεται· χωρίς συνεδρία αυτή τη στιγμή → δεν φαίνεται, αλλά δεν σβήνεται */
    if(o&&o.d&&o.d.fixes&&o.d.fixes.length){ prevUid=o.uid; return o.d; } return null; }).catch(function(){ return null; }); }
function wipe(){ return dbDo('readwrite',function(s){ return s.delete('cur'); }).catch(function(){}); }
function meta(){ return {app:root.ALKYON_VERSION||'',device:platform(navigator.userAgent)}; }
function save(){ if(!st||!st.rec.count()) return Promise.resolve(!!st); var d=st.rec.dump(meta()); return dbDo('readwrite',function(s){ return s.put({id:'cur',uid:st.uid,d:d}); }).then(function(){ return true; }).catch(function(){ return false; }); }

/* τα μηνύματα της μπάρας γράφονται ΜΕΣΑ της: το toast της εφαρμογής (z-index 100) είναι κάτω από τη μπάρα και δεν θα φαινόταν */
function say(m){ if(!el){ B.toast&&B.toast(m); return; } var o=el.querySelector('.srsay'); if(o) o.remove(); var p=h('p',{class:'srsay',role:'alert',text:m}); el.insertBefore(p,el.firstChild); setTimeout(function(){ if(p.isConnected) p.remove(); },6000); }
function buzz(){ try{ if(navigator.vibrate) navigator.vibrate(60); }catch(e){} }
function beep(f){ buzz(); try{ var C=root.AudioContext||root.webkitAudioContext; if(!C) return; var a=beep.c||(beep.c=new C()); if(a.state==='suspended') a.resume(); var o=a.createOscillator(), g=a.createGain(); o.frequency.value=f||880; g.gain.value=0.25; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime+0.09); }catch(e){} }
function wake(on){ if(!st) return; if(on&&!st.wl&&navigator.wakeLock&&!document.hidden){ try{ navigator.wakeLock.request('screen').then(function(l){ if(!st||st.done){ try{ l.release(); }catch(e){} return; } st.wl=l; l.addEventListener('release',function(){ if(st&&st.wl===l) st.wl=null; }); }).catch(function(){}); }catch(e){} }
  if(!on&&st.wl){ try{ st.wl.release(); }catch(e){} st.wl=null; } }
function onVis(){ if(!st||st.done) return; if(document.hidden) save(); else { wake(true); refresh(); } }

function onPos(p){ if(!st||st.done||!p||!p.coords) return; var c=p.coords, t=now();
  var r=st.rec.push({t:p.timestamp,lat:c.latitude,lon:c.longitude,acc:c.accuracy,spd:c.speed,hdg:c.heading,rt:t});
  if(r==='ok'){ if(st.lastRt!=null&&t-st.lastRt>10000) st.gaps++; st.lastRt=t; st.acc=c.accuracy; st.err='';
    if(!(c.accuracy>L.REM_ACC)){ var pb=st.pb; if(pb.length&&p.timestamp<=pb[pb.length-1][0]) pb.length=0;   /* άλμα ρολογιού: η βάση ξαναρχίζει */
      pb.push([p.timestamp,c.latitude,c.longitude]); while(pb.length>2&&p.timestamp-pb[1][0]>=L.REM_SEC*1000) pb.shift();
      if(pb.length>1&&p.timestamp-pb[0][0]>L.REM_SEC*3000) pb.shift();   /* μετά από κενό: το παλιό άκρο δεν μετρά */
      st.kn=knOf(pb,GEO);
      if(st.kn!=null&&st.kn>L.REM_HI){ if(st.hiT==null) st.hiT=p.timestamp; } else st.hiT=null;
      st.rem=remindStep(st.rem,{motor:st.motor,fast:st.hiT!=null&&p.timestamp-st.hiT>=L.REM_HOLD*1000,slow:st.kn!=null&&st.kn<L.REM_LO}); } } else if(r==='full') st.err=T('Γέμισε η καταγραφή: πάτα Τέλος.','Recording is full: press End.'); }
function onErr(e){ if(!st||st.done) return; st.err=e&&e.code===1?T('Χωρίς άδεια θέσης.','No location permission.'):T('Χωρίς στίγμα GPS.','No GPS fix.'); refresh(); }

/* ΜΙΑ παρακολούθηση θέσης για όλη την Τομή (m-sect-drift-b1a): η καταγραφή και όποιος γραφτεί με onFix(fn) παίρνουν τα ίδια στίγματα.
   Ανοίγει με τον πρώτο που τη χρειάζεται (καταγραφή ή συνδρομητής) και κλείνει όταν δεν μένει κανείς. Ο συνδρομητής παίρνει fn(θέση, null) ή fn(null, σφάλμα),
   και όταν η καταγραφή είναι γεμάτη ή δεν τρέχει. Σφάλμα συνδρομητή δεν σταματά την καταγραφή. */
var gw={wid:null,subs:[],gen:0};   /* gen: «γενιά» της παρακολούθησης· στίγμα ή σφάλμα που φτάνει αργά από παλιά, κλεισμένη παρακολούθηση αγνοείται */
function geoPos(p){ onPos(p); gw.subs.slice().forEach(function(fn){ try{ fn(p,null); }catch(e){} }); }
function geoErr(e){ onErr(e); gw.subs.slice().forEach(function(fn){ try{ fn(null,e||{}); }catch(e2){} });
  if(e&&e.code===1) geoKill(); }   /* χωρίς άδεια ο browser καταργεί την παρακολούθηση: την κλείνουμε κι εμείς, ώστε η επόμενη «Έναρξη» ή ο επόμενος συνδρομητής να ανοίξει νέα */
function geoKill(){ if(gw.wid==null) return; gw.gen++; try{ navigator.geolocation.clearWatch(gw.wid); }catch(e){} gw.wid=null; }
function geoOn(){ if(gw.wid!=null) return true; var g=++gw.gen;
  try{ gw.wid=navigator.geolocation.watchPosition(function(p){ if(g===gw.gen) geoPos(p); },function(e){ if(g===gw.gen) geoErr(e); },{enableHighAccuracy:true,maximumAge:0,timeout:30000}); }catch(e){ gw.wid=null; return false; } return gw.wid!=null; }
function geoOff(){ if(gw.wid==null||gw.subs.length||(st&&!st.done)) return; geoKill(); }
function onFix(fn){ if(typeof fn!=='function') return function(){}; var w=function(p,e){ fn(p,e); }, gone=false; gw.subs.push(w); var ok=geoOn(); if(!ok){ try{ fn(null,{code:0}); }catch(e){} }   /* w: κάθε εγγραφή δική της, ακόμη και με την ίδια fn */
  return function(){ if(gone) return; gone=true; var i=gw.subs.indexOf(w); if(i>=0) gw.subs.splice(i,1); geoOff(); }; }

function start(){ css(); st={uid:uid(),rec:TR.recorder(),wid:null,wl:null,lastRt:null,acc:null,err:'',gaps:0,last:null,prev:null,dropRt:null,motor:false,undoAt:0,t0:now(),done:false,pb:[],kn:null,hiT:null,rem:{armed:false,on:false,by:''},nD:0,dRt:null};
  if(geoOn()) st.wid=gw.wid; else st.err=T('Χωρίς GPS σε αυτή τη συσκευή.','No GPS on this device.');
  wake(true); document.addEventListener('visibilitychange',onVis);
  st.tick=setInterval(refresh,1000); st.sv=setInterval(save,L.SAVE_MS); small=false; draw(); }
function stop(){ if(!st||st.done) return; st.done=true; st.ui=null; geoOff(); clearInterval(st.tick); clearInterval(st.sv); wake(false); document.removeEventListener('visibilitychange',onVis); st.unsaved=st.rec.count()>0; draw();
  var s0=st; save().then(function(ok){ s0.unsaved=!ok; if(!ok&&s0.rec.count()) say(T('Το αντίγραφο δεν αποθηκεύτηκε στο κινητό: κάνε «Εξαγωγή αρχείου» πριν κλείσεις.','The copy was not saved on this phone: use “Export file” before closing.')); }); }

function mark(kind,btn){ if(!st||st.done) return false; if(st.lastRt==null){ say(T('Περίμενε το πρώτο στίγμα GPS.','Wait for the first GPS fix.')); return false; }
  var t=now(); if(kind==='undo'&&!(st.undoAt&&t<st.undoAt)) return false; if(!st.rec.mark(kind,null,t-st.lastRt)) return false;
  if(kind==='undo'){ if(st.undoM) st.motor=!st.motor; else { st.last=st.prev; st.prev=null; if(st.undoDrop!==undefined) st.dropRt=st.undoDrop; if(st.undoOff){ st.nD=st.undoOff[0]; st.dRt=st.undoOff[1]; } } if(st.undoRem) st.rem=st.undoRem; st.undoM=false; st.undoDrop=undefined; st.undoOff=null; st.undoRem=null; st.undoAt=0; beep(440); }
  else { st.undoM=false; st.undoDrop=undefined; st.undoOff=null; st.undoRem=st.rem;   /* η Αναίρεση γυρίζει πίσω και την υπενθύμιση, ό,τι κι αν πατήθηκε */
    if(kind==='motor_on'||kind==='motor_off'){ st.motor=kind==='motor_on'; st.undoM=true; }
    else { st.prev=st.last; st.last=kind; if(kind==='drop'){ st.undoDrop=st.dropRt; st.dropRt=t; } if(kind==='off'){ st.undoOff=[st.nD,st.dRt]; st.nD++; st.dRt=t; } }
    st.rem=remindStep(st.rem,{motor:st.motor,mark:kind});   /* χωρίς ταχύτητα: το πάτημα δεν κρίνει από παλιό στίγμα */
    st.undoAt=t+L.UNDO_MS; beep(880); }
  if(btn){ btn.classList.add('hit'); setTimeout(function(){ btn.classList.remove('hit'); },1000); }
  refresh(); return true; }

function big(kind,el1,en1){ var b=h('button',{type:'button','data-k':kind,text:T(el1,en1),onclick:function(){ mark(kind,b); }}); return b; }
/* κουμπί που δουλεύει μόνο με παρατεταμένο πάτημα (βρεγμένη οθόνη, σταγόνες): «Τέλος» και «Σβήσε» */
function holdBtn(k,label,fn){ var tm=0, b=h('button',{class:'end',type:'button','data-k':k,text:label});
  function dn(e){ if(e) e.preventDefault(); clearTimeout(tm); b.classList.add('hit'); tm=setTimeout(function(){ b.classList.remove('hit'); if(b.isConnected) fn(); },L.HOLD_MS); }
  function up(){ clearTimeout(tm); b.classList.remove('hit'); }
  b.addEventListener('pointerdown',dn); ['pointerup','pointerleave','pointercancel'].forEach(function(n){ b.addEventListener(n,up); });
  b.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&!e.repeat) dn(e); }); b.addEventListener('keyup',up); return b; }

function statusFill(line){ var t=now(), age=st.lastRt==null?null:t-st.lastRt, g=gpsState(age); line.textContent='';
  line.append(h('b',{text:(st.done?'■ ':'● ')+fmtDur(st.rec.durationMs())}));
  if(!st.done&&st.nD) line.append(h('span',{class:'srdn',text:T('Ντριφτ ','Drift ')+st.nD+' · '+fmtDur(t-st.dRt)}));
  if(!st.done&&st.rem.on) line.append(h('span',{class:'warn srrem',text:T('Νέο ντριφτ;','New drift?')}));
  if(st.acc!=null) line.append(h('span',{text:'±'+Math.round(st.acc)+' m'}));
  if(!st.done){ if(g==='none') line.append(h('span',{class:'warn',text:st.err||T('Ψάχνω GPS…','Looking for GPS…')}));
    else if(g==='gap') line.append(h('span',{class:'bad',text:T('ΚΕΝΟ ','GAP ')+Math.round(age/1000)+'″'}));
    else if(g==='stale') line.append(h('span',{class:'bad',text:T('στίγμα πριν ','fix ')+Math.round(age/1000)+'″'+T('',' ago')}));
    if(st.dropRt!=null&&st.last==='drop') line.append(h('span',{text:T('Έριξα ','Dropped ')+fmtDur(t-st.dropRt)}));
    if(st.err&&g!=='none') line.append(h('span',{class:'warn',text:st.err}));
    if(!navigator.wakeLock) line.append(h('span',{class:'warn',text:T('η οθόνη μπορεί να σβήσει','screen may turn off')})); } }
/* κάθε δευτερόλεπτο και μετά από κάθε πάτημα αλλάζουν ΜΟΝΟ τα κείμενα και οι κλάσεις· τα κουμπιά δεν ξαναφτιάχνονται, αλλιώς ένα παρατεταμένο
   πάτημα στο «Τέλος» θα έχανε το δάχτυλο και το πράσινο της επιβεβαίωσης θα έσβηνε */
function refresh(){ if(!el||!st||st.done||!st.ui){ draw(); return; }
  var me=uid(); if(me&&st.uid&&me!==st.uid){ stop(); wipe().then(function(){ st=null; draw(); say(T('Άλλαξε ο λογαριασμός: η καταγραφή σταμάτησε και σβήστηκε.','The account changed: the recording stopped and was deleted.')); }); return; }   /* η καταγραφή δεν περνά ποτέ σε ΑΛΛΟΝ λογαριασμό· αν απλώς έληξε η σύνδεση (κενή συνεδρία) συνεχίζει κανονικά */
  el.classList.toggle('under',!!document.querySelector('.sheet.on'));   /* ανοιχτό φύλλο της εφαρμογής: η μπάρα κρύβεται για να φαίνονται τα κουμπιά του, η καταγραφή συνεχίζει */
  var u=st.ui, nx=st.rem.on?'off':nextOf(st.last); statusFill(u.txt);
  u.big.forEach(function(b){ b.classList.toggle('next',b.getAttribute('data-k')===nx); }); u.undo.classList.toggle('off',!(st.undoAt&&now()<st.undoAt));
  u.mot.classList.toggle('on',st.motor); u.mot.setAttribute('aria-pressed',st.motor?'true':'false'); u.mot.textContent=T('Μοτέρ πλώρης ','Bow motor ')+(st.motor?'ON':'OFF'); }

function draw(){ if(!el) return; var keep=el.querySelector('.srsay'); el.classList.toggle('small',small&&!!st&&!st.done); if(!st||st.done) el.classList.remove('under'); el.textContent=''; if(keep) el.append(keep);
  var x=h('button',{class:'srx',type:'button','aria-label':st&&!st.done?(small?T('Άνοιξε τα κουμπιά','Show buttons'):T('Μίκρυνε','Minimise')):T('Κλείσιμο','Close'),text:st&&!st.done?(small?'▴':'▾'):'✕',onclick:function(){ if(st&&!st.done){ small=!small; draw(); } else close(); }});
  if(!st){ var top=h('div',{class:'srst'},h('b',{text:T('Καταγραφή στιγμάτων Τομής','Section fix recorder')}),x); el.append(top);
    var row=h('div',{class:'srrow'},h('button',{type:'button','data-k':'start',text:'▶ '+T('Έναρξη','Start'),onclick:function(){ saved().then(function(d){ if(st) return; if(d){ say(T('Υπάρχει προηγούμενη καταγραφή στο κινητό. Κάνε πρώτα εξαγωγή ή σβήσε την.','There is a previous recording on this phone. Export or delete it first.')); return; } start(); }); }})); el.append(row);
    row.append(h('button',{type:'button','data-k':'ui',text:T('Οθόνη Ντριφτ (δοκιμή)','Drift screen (test)'),onclick:function(){ B.loadScripts(['sectui.js']).then(function(){ return B.sectUI.open(); }).catch(function(){ say(T('Η οθόνη δεν φορτώθηκε: θέλει σήμα την πρώτη φορά μετά από ενημέρωση.','The screen did not load: it needs signal the first time after an update.')); }); }}));   /* m-sect-drift-b1b: φορτώνει ΜΟΝΟ το sectui.js, που φέρνει τα υπόλοιπα */
    el.append(h('p',{class:'srnote',text:T('Κινητό στη βάση, στη φόρτιση, φωτεινότητα ψηλά. Η οθόνη μένει αναμμένη· αν σβήσει, το GPS κόβεται.','Phone on the mount, charging, brightness up. The screen stays on; if it turns off, GPS stops.')}));
    saved().then(function(d){ if(!d||st||!el) return; row.append(h('button',{type:'button','data-k':'old',text:T('Προηγούμενη · ','Previous · ')+d.fixes.length,onclick:function(){ finish(d,true); }})); });
    return; }
  var txt=h('div',{class:'srtx',role:'status'}); statusFill(txt); el.append(h('div',{class:'srst'},txt,x));
  if(st.done){ st.ui=null; finish(null,false); return; }
  var nx=st.rem.on?'off':nextOf(st.last), bg=h('div',{class:'srbig'},big('off','Νέο ντριφτ','New drift'),big('drop','Έριξα','Dropped'),big('bottom','Πάτωσε','Hit bottom'));
  var bigs=Array.prototype.slice.call(bg.children); bigs.forEach(function(b){ b.classList.toggle('next',b.getAttribute('data-k')===nx); }); el.append(bg);
  var undo=h('button',{type:'button','data-k':'undo',text:'↩ '+T('Αναίρεση','Undo'),onclick:function(){ if(!undo.classList.contains('off')) mark('undo',undo); }}); undo.classList.toggle('off',!(st.undoAt&&now()<st.undoAt));
  var mot=h('button',{type:'button','data-k':'motor','aria-pressed':st.motor?'true':'false',class:st.motor?'on':'',text:T('Μοτέρ πλώρης ','Bow motor ')+(st.motor?'ON':'OFF'),onclick:function(){ mark(st.motor?'motor_off':'motor_on',mot); }});
  el.append(h('div',{class:'srrow'},h('button',{type:'button','data-k':'nobottom',text:T('Δεν πάτωσε','No bottom'),onclick:function(e){ mark('nobottom',e.currentTarget); }}),mot,undo,holdBtn('end',T('Τέλος (κράτα 1″)','End (hold 1 s)'),stop)));
  st.ui={txt:txt,big:bigs,undo:undo,mot:mot}; }

/* τέλος: βάθος / βάρος / τρόπος ανά ντριφτ, μετά εξαγωγή. d = αποθηκευμένο αρχείο προηγούμενης καταγραφής (δεν αλλάζει πια), αλλιώς η τρέχουσα. */
function finish(d,old){ if(!el) return; if(old){ var keep=el.querySelector('.srsay'); el.textContent=''; if(keep) el.append(keep); el.append(h('div',{class:'srst'},h('b',{text:T('Προηγούμενη καταγραφή','Previous recording')}),h('span',{text:d.fixes.length+T(' στίγματα',' fixes')}),h('button',{class:'srx',type:'button','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:close}))); }
  var base=old?d:st.rec.dump(meta()), end=base.fixes.length?base.fixes[base.fixes.length-1][0]:0, dr=TR.drifts(base.marks,end), rows=[], had={};
  (base.info||[]).forEach(function(i){ if(i&&i[1]&&i[1].n) had[i[1].n]=i[1]; });
  if(dr.length){ var fm=h('div',{class:'srfm'}); fm.append(h('small',{text:T('Ανά ντριφτ: βάθος (m), βάρος (g), τρόπος. Κενό = δεν γράφεται. Βάρος και τρόπος κατεβαίνουν και στα επόμενα κενά· το βάθος το γράφεις σε κάθε ντριφτ.','Per drift: depth (m), weight (g), mode. Empty = not saved. Weight and mode also fill the empty rows below; depth is typed for every drift.')}));
    dr.forEach(function(q,i){ var o=had[i+1]||{}, z=h('input',{type:'text',inputmode:'decimal',placeholder:T('βάθος m','depth m'),'aria-label':T('Βάθος ντριφτ ','Depth, drift ')+(i+1),value:o.z!=null?String(o.z):null}), w=h('input',{type:'text',inputmode:'decimal',placeholder:T('βάρος g','weight g'),'aria-label':T('Βάρος ντριφτ ','Weight, drift ')+(i+1),value:o.w!=null?String(o.w):null}),
        m=h('select',{'aria-label':T('Τρόπος ντριφτ ','Mode, drift ')+(i+1)},h('option',{value:'',text:T('τρόπος…','mode…')}),h('option',{value:'free',text:T('ελεύθερο','free')}),h('option',{value:'motor',text:T('με μοτέρ πλώρης','bow motor')}),h('option',{value:'drogue',text:T('πλωτή άγκυρα','drogue')}));
      if(o.mode) m.value=o.mode;
      fm.append(h('b',{text:String(i+1)}),z,w,h('span',{class:'srwhen',text:T('στο ','at ')+fmtDur(q.t0)+' · '+fmtDur(q.t1-q.t0)+' · '+q.drops+T(' ρίψεις',' drops')}),m); rows.push({q:q,z:z,w:w,m:m,n:i+1}); });
    /* βάρος και τρόπος κατεβαίνουν στις επόμενες γραμμές που είναι ακόμη κενές (ίδιο jig)· το ΒΑΘΟΣ όχι: αλλάζει σε κάθε ντριφτ και δεν πρέπει να γραφτεί τιμή που δεν μετρήθηκε */
    ['w','m'].forEach(function(k){ rows.forEach(function(r,i){ r[k].addEventListener('change',function(){ for(var j=i+1;j<rows.length;j++){ if(rows[j][k].value&&!rows[j][k]._auto) break; rows[j][k].value=r[k].value; rows[j][k]._auto=true; } r[k]._auto=false; }); }); });
    fm.addEventListener('change',function(){ file(); });   /* κάθε αλλαγή στη φόρμα γράφεται αμέσως στο αντίγραφο του κινητού, όχι μόνο στην εξαγωγή */
    el.append(fm); }
  function file(){ var f=JSON.parse(JSON.stringify(base)); f.info=[]; rows.forEach(function(r){ var o=TR.sanInfo({z:r.z.value,w:r.w.value,mode:r.m.value,n:r.n}); if(Object.keys(o).length>1) f.info.push([r.q.t0,o]); });
    dbDo('readwrite',function(s0){ return s0.put({id:'cur',uid:st?st.uid:(prevUid!=null?prevUid:uid()),d:f}); }).catch(function(){}); return f; }   /* τα στοιχεία μένουν και στο αντίγραφο του κινητού· κάθε εξαγωγή τα ξαναδιαβάζει από τη φόρμα */
  var n=base.fixes.length;
  el.append(h('div',{class:'srrow'},
    h('button',{type:'button','data-k':'export',text:T('Εξαγωγή αρχείου','Export file'),onclick:function(){ if(!n){ say(T('Δεν υπάρχουν στίγματα.','No fixes.')); return; } exportFile(file()); }}),
    holdBtn('wipe',T('Σβήσε (κράτα 1″)','Delete (hold 1 s)'),function(){ wipe().then(function(){ st=null; draw(); say(T('Η καταγραφή σβήστηκε από το κινητό.','The recording was deleted from this phone.')); }); })));
  el.append(h('p',{class:'srnote',text:T('Το αρχείο έχει μόνο μέτρα από το πρώτο στίγμα και χρόνους από την αρχή, όχι συντεταγμένες ή ημερομηνία. Το σχήμα της διαδρομής μπορεί όμως να αναγνωριστεί αν ξεκινά από λιμάνι: στείλ’ το μόνο όπου θέλεις.','The file holds only metres from the first fix and times from the start, no coordinates or date. The shape of the track can still be recognised if it starts at a harbour: share it only where you mean to.')})); }

/* εξαγωγή με τη μία κοινή συνάρτηση της εφαρμογής (core.js B.saveFile): στο κινητό ανοίγει το μενού του συστήματος, στο web κατεβαίνει.
   ΓΝΩΣΤΟ: στην εφαρμογή το native.js γράφει το προσωρινό αρχείο ως «share/<χρόνος>-όνομα», άρα εκεί το όνομα που βλέπει ο παραλήπτης μπορεί να έχει μπροστά τον χρόνο της εξαγωγής. */
function exportFile(d){ var name=fileName(d.fixes.length), txt=JSON.stringify(d); B.sectRec._t.lastExport={name:name,text:txt};   /* μόνο στη μνήμη, για τα tests */
  var bad=function(){ say(T('Η εξαγωγή δεν έγινε. Η καταγραφή μένει στο κινητό: ξαναδοκίμασε.','Export failed. The recording stays on this phone: try again.')); };
  try{ B.saveFile(name,txt,'application/json',name).then(function(r){ if(r!=='cancel'&&st) st.exported=true; },bad); }catch(e){ bad(); } }

function open(){ css(); if(!el){ el=h('section',{class:'srec','aria-label':T('Καταγραφή στιγμάτων Τομής','Section fix recorder')}); document.body.appendChild(el); } draw(); }
function close(){ if(st&&!st.done) return; if(st&&st.unsaved&&!st.exported&&!st.warned){ st.warned=true; say(T('Η καταγραφή δεν έχει αποθηκευτεί ούτε εξαχθεί. Αν κλείσεις ξανά, χάνεται.','This recording is neither saved nor exported. Closing again loses it.')); return; }
  if(el){ el.remove(); el=null; } st=null; }
B.sectRec={open:open,close:close,onFix:onFix,on:function(){ return !!(st&&!st.done); },_t:{L:L,state:function(){ return st; },start:start,stop:stop,mark:mark,pos:onPos,save:save,saved:saved,wipe:wipe,draw:draw}};
})(this);
