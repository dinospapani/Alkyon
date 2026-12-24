/* Alkyon · m-sect-rec2 (24/12/2026, Dinos 16:48 «Ναι σε όλα»): μπάρα καταγραφής πραγματικού ντριφτ για τη νέα Τομή βυθού. ΜΟΝΟ για διαχειριστή
   (γραμμή στο Προφίλ › Διαχείριση)· δεν φορτώνεται για κανέναν άλλον και δεν δένεται με την έξοδο (δεν αγγίζει το trip.js).
   Τι κάνει: δικό της GPS (χρόνος = position.timestamp, δίπλα και ο χρόνος παράδοσης), οθόνη αναμμένη, μεγάλα κουμπιά «Έσβησα», «Έριξα», «Πάτωσε»,
   «Δεν πάτωσε», Μοτέρ ON / OFF, αναίρεση 5″, «Τέλος» με παρατεταμένο πάτημα, βάθος και βάρος ανά ντριφτ, εξαγωγή αρχείου.
   Ιδιωτικότητα: το αρχείο (sectrack.recorder.dump) έχει μόνο μέτρα και χρόνους από το πρώτο στίγμα. Στη συσκευή αποθηκεύεται ΜΟΝΟ αυτό το αρχείο
   (IndexedDB «alkyon-sect-rec»), ποτέ η αρχή ή απόλυτος χρόνος· μετά από επανεκκίνηση αρχίζει ΝΕΑ καταγραφή (η παλιά εξάγεται ή σβήνεται).
   Κανένα μήνυμα σφάλματος δεν περιέχει θέση. Το όνομα του αρχείου δεν έχει ημερομηνία. */
(function(root){
'use strict';
var NODE=typeof module==='object'&&module.exports;
var TR=NODE?require('./sectrack.js'):(root.AKSectTrack||(root.AK&&root.AK.sectTrack));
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
var L={fmtDur:fmtDur,nextOf:nextOf,gpsState:gpsState,fileName:fileName,platform:platform,UNDO_MS:5000,HOLD_MS:1000,SAVE_MS:30000};
if(NODE){ module.exports=L; return; }

/* ---------- οθόνη ---------- */
var B=root.AK; if(!B) return;
var T=B.T, h=B.h, DB='alkyon-sect-rec', el=null, st=null, small=false;
function now(){ return (root.performance&&performance.now)?performance.now():Date.now(); }   /* μονότονο· ποτέ δεν γράφεται ως απόλυτος χρόνος */
function uid(){ try{ var s=B.cloud&&B.cloud.session&&B.cloud.session(); return s&&s.uid||''; }catch(e){ return ''; } }
function css(){ if(document.getElementById('srecCss')) return; var s=document.createElement('style'); s.id='srecCss';
  s.textContent='.srec{position:fixed;left:8px;right:8px;bottom:calc(var(--nav-h,56px) + var(--safe-b,0px) + 26px);z-index:190;max-width:540px;margin:0 auto;padding:10px;border-radius:16px;background:#0a2633;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.5);font:600 15px var(--font,system-ui)}'+
  '.srec .srst{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;min-height:44px;font-variant-numeric:tabular-nums}.srec .srst b{font-size:20px}.srec .srst .bad{color:#ff8a80;font-weight:800}.srec .srst .warn{color:#ffd23f}'+
  '.srec .srx{margin-left:auto;min-width:44px;min-height:44px;border:0;border-radius:12px;background:rgba(255,255,255,.12);color:#fff;font:700 18px var(--font,system-ui)}'+
  '.srec .srbig{display:grid;gap:8px;margin-top:8px}.srec .srbig button{min-height:76px;border:3px solid transparent;border-radius:14px;background:#1d4a5e;color:#fff;font:800 24px var(--font,system-ui);text-align:center}'+
  '.srec .srbig button.next{border-color:#ffd23f}.srec button.hit{background:#2e7d32!important}'+
  '.srec .srrow{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.srec .srrow button{min-height:52px;border:0;border-radius:12px;background:rgba(255,255,255,.14);color:#fff;font:700 16px var(--font,system-ui);text-align:center}'+
  '.srec .srrow button.on{background:#ef6c00}.srec .srrow button.end{background:#8e1b1b}.srec .srrow button[hidden]{display:none}'+
  '.srec .srnote{margin:8px 0 0;font:500 13px var(--font,system-ui);opacity:.85}.srec.small .srbig,.srec.small .srrow,.srec.small .srnote{display:none}'+
  '.srec .srfm{display:grid;grid-template-columns:auto 1fr 1fr;gap:6px 8px;align-items:center;margin-top:8px}.srec .srfm input,.srec .srfm select{min-height:44px;border-radius:10px;border:0;padding:0 10px;font:600 16px var(--font,system-ui);width:100%;box-sizing:border-box;background:#fff;color:#10242e}.srec .srfm small{grid-column:1/-1;opacity:.8}';
  document.head.appendChild(s); }

/* αποθήκη: ένα μόνο αντικείμενο {id:'cur', uid, d:<αρχείο εξαγωγής>} */
function idb(){ return new Promise(function(res,rej){ try{ var r=indexedDB.open(DB,1); r.onupgradeneeded=function(){ r.result.createObjectStore('rec',{keyPath:'id'}); }; r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(new Error('sectrec: αποθήκη')); }; }catch(e){ rej(new Error('sectrec: αποθήκη')); } }); }
function dbDo(mode,fn){ return idb().then(function(d){ return new Promise(function(res,rej){ var tx=d.transaction('rec',mode), q=fn(tx.objectStore('rec')); tx.oncomplete=function(){ d.close(); res(q&&q.result); }; tx.onerror=tx.onabort=function(){ d.close(); rej(new Error('sectrec: αποθήκη')); }; }); }); }
function saved(){ return dbDo('readonly',function(s){ return s.get('cur'); }).then(function(o){ if(o&&o.uid!==uid()){ return wipe().then(function(){ return null; }); } return o&&o.d&&o.d.fixes&&o.d.fixes.length?o.d:null; }).catch(function(){ return null; }); }
function wipe(){ return dbDo('readwrite',function(s){ return s.delete('cur'); }).catch(function(){}); }
function meta(){ return {app:root.ALKYON_VERSION||'',device:platform(navigator.userAgent)}; }
function save(){ if(!st||!st.rec.count()) return Promise.resolve(false); var d=st.rec.dump(meta()); return dbDo('readwrite',function(s){ return s.put({id:'cur',uid:uid(),d:d}); }).then(function(){ return true; }).catch(function(){ return false; }); }

function beep(f){ try{ var C=root.AudioContext||root.webkitAudioContext; if(!C) return; var a=beep.c||(beep.c=new C()); if(a.state==='suspended') a.resume(); var o=a.createOscillator(), g=a.createGain(); o.frequency.value=f||880; g.gain.value=0.25; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime+0.09); }catch(e){} }
function wake(on){ if(!st) return; if(on&&!st.wl&&navigator.wakeLock&&!document.hidden){ try{ navigator.wakeLock.request('screen').then(function(l){ if(!st||st.done){ try{ l.release(); }catch(e){} return; } st.wl=l; l.addEventListener('release',function(){ if(st&&st.wl===l) st.wl=null; }); }).catch(function(){}); }catch(e){} }
  if(!on&&st.wl){ try{ st.wl.release(); }catch(e){} st.wl=null; } }
function onVis(){ if(st&&!st.done&&!document.hidden){ wake(true); draw(); } }

function onPos(p){ if(!st||st.done||!p||!p.coords) return; var c=p.coords, t=now();
  var r=st.rec.push({t:p.timestamp,lat:c.latitude,lon:c.longitude,acc:c.accuracy,spd:c.speed,hdg:c.heading,rt:t});
  if(r==='ok'){ if(st.lastRt!=null&&t-st.lastRt>10000) st.gaps++; st.lastRt=t; st.acc=c.accuracy; st.err=''; } else if(r==='full') st.err=T('Γέμισε η καταγραφή: πάτα Τέλος.','Recording is full: press End.'); }
function onErr(e){ if(!st) return; st.err=e&&e.code===1?T('Χωρίς άδεια θέσης.','No location permission.'):T('Χωρίς στίγμα GPS.','No GPS fix.'); draw(); }

function start(){ css(); st={rec:TR.recorder(),wid:null,wl:null,lastRt:null,acc:null,err:'',gaps:0,last:null,prev:null,dropRt:null,motor:false,undoAt:0,t0:now(),done:false};
  try{ st.wid=navigator.geolocation.watchPosition(onPos,onErr,{enableHighAccuracy:true,maximumAge:0,timeout:30000}); }catch(e){ st.err=T('Χωρίς GPS σε αυτή τη συσκευή.','No GPS on this device.'); }
  wake(true); document.addEventListener('visibilitychange',onVis);
  st.tick=setInterval(draw,1000); st.sv=setInterval(save,L.SAVE_MS); small=false; draw(); }
function stop(){ if(!st||st.done) return; st.done=true; try{ if(st.wid!=null) navigator.geolocation.clearWatch(st.wid); }catch(e){} clearInterval(st.tick); clearInterval(st.sv); wake(false); document.removeEventListener('visibilitychange',onVis); save(); draw(); }

function mark(kind,btn){ if(!st||st.done) return false; if(st.lastRt==null){ B.toast&&B.toast(T('Περίμενε το πρώτο στίγμα GPS.','Wait for the first GPS fix.')); return false; }
  var t=now(); if(!st.rec.mark(kind,null,t-st.lastRt)) return false;
  if(kind==='undo'){ if(st.undoM) st.motor=!st.motor; else { st.last=st.prev; st.prev=null; if(st.undoDrop!==undefined) st.dropRt=st.undoDrop; } st.undoM=false; st.undoDrop=undefined; st.undoAt=0; beep(440); }
  else { st.undoM=false; st.undoDrop=undefined;
    if(kind==='motor_on'||kind==='motor_off'){ st.motor=kind==='motor_on'; st.undoM=true; }
    else { st.prev=st.last; st.last=kind; if(kind==='drop'){ st.undoDrop=st.dropRt; st.dropRt=t; } }
    st.undoAt=t+L.UNDO_MS; beep(880); }
  if(btn){ btn.classList.add('hit'); setTimeout(function(){ btn.classList.remove('hit'); },1000); }
  draw(); return true; }

function big(kind,el1,en1){ var b=h('button',{type:'button','data-k':kind,text:T(el1,en1),onclick:function(){ mark(kind,b); }}); return b; }
/* κουμπί που δουλεύει μόνο με παρατεταμένο πάτημα (βρεγμένη οθόνη, σταγόνες): «Τέλος» και «Σβήσε» */
function holdBtn(k,label,fn){ var tm=0, b=h('button',{class:'end',type:'button','data-k':k,text:label});
  function dn(e){ if(e) e.preventDefault(); clearTimeout(tm); b.classList.add('hit'); tm=setTimeout(function(){ b.classList.remove('hit'); fn(); },L.HOLD_MS); }
  function up(){ clearTimeout(tm); b.classList.remove('hit'); }
  b.addEventListener('pointerdown',dn); ['pointerup','pointerleave','pointercancel'].forEach(function(n){ b.addEventListener(n,up); });
  b.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&!e.repeat) dn(e); }); b.addEventListener('keyup',up); return b; }

function statusLine(){ var t=now(), age=st.lastRt==null?null:t-st.lastRt, g=gpsState(age), line=h('div',{class:'srst',role:'status'});
  line.append(h('b',{text:(st.done?'■ ':'● ')+fmtDur(st.rec.durationMs())}));
  if(st.acc!=null) line.append(h('span',{text:'±'+Math.round(st.acc)+' m'}));
  if(!st.done){ if(g==='none') line.append(h('span',{class:'warn',text:st.err||T('Ψάχνω GPS…','Looking for GPS…')}));
    else if(g==='gap') line.append(h('span',{class:'bad',text:T('ΚΕΝΟ ','GAP ')+Math.round(age/1000)+'″'}));
    else if(g==='stale') line.append(h('span',{class:'bad',text:T('στίγμα πριν ','fix ')+Math.round(age/1000)+'″'+T('',' ago')}));
    if(st.dropRt!=null&&st.last==='drop') line.append(h('span',{text:T('Έριξα ','Dropped ')+fmtDur(t-st.dropRt)}));
    if(st.err&&g!=='none') line.append(h('span',{class:'warn',text:st.err})); }
  return line; }

function draw(){ if(!el) return; el.classList.toggle('small',small&&!!st&&!st.done); el.textContent='';
  var x=h('button',{class:'srx',type:'button','aria-label':st&&!st.done?(small?T('Άνοιξε τα κουμπιά','Show buttons'):T('Μίκρυνε','Minimise')):T('Κλείσιμο','Close'),text:st&&!st.done?(small?'▴':'▾'):'✕',onclick:function(){ if(st&&!st.done){ small=!small; draw(); } else close(); }});
  if(!st){ var top=h('div',{class:'srst'},h('b',{text:T('Καταγραφή στιγμάτων Τομής','Section fix recorder')}),x); el.append(top);
    var row=h('div',{class:'srrow'},h('button',{type:'button','data-k':'start',text:'▶ '+T('Έναρξη','Start'),onclick:start})); el.append(row);
    el.append(h('p',{class:'srnote',text:T('Κινητό στη βάση, στη φόρτιση, φωτεινότητα ψηλά. Η οθόνη μένει αναμμένη· αν σβήσει, το GPS κόβεται.','Phone on the mount, charging, brightness up. The screen stays on; if it turns off, GPS stops.')}));
    saved().then(function(d){ if(!d||st||!el) return; row.append(h('button',{type:'button','data-k':'old',text:T('Προηγούμενη · ','Previous · ')+d.fixes.length,onclick:function(){ finish(d,true); }})); });
    return; }
  var s1=statusLine(); s1.append(x); el.append(s1);
  if(st.done){ finish(null,false); return; }
  var nx=nextOf(st.last), bg=h('div',{class:'srbig'},big('off','Έσβησα','Engine off'),big('drop','Έριξα','Dropped'),big('bottom','Πάτωσε','Hit bottom'));
  Array.prototype.forEach.call(bg.children,function(b){ b.classList.toggle('next',b.getAttribute('data-k')===nx); }); el.append(bg);
  var undo=h('button',{type:'button','data-k':'undo',text:'↩ '+T('Αναίρεση','Undo'),onclick:function(){ mark('undo',undo); }}); undo.hidden=!(st.undoAt&&now()<st.undoAt);
  var mot=h('button',{type:'button','data-k':'motor','aria-pressed':st.motor?'true':'false',class:st.motor?'on':'',text:T('Μοτέρ: ','Motor: ')+(st.motor?'ON':'OFF'),onclick:function(){ mark(st.motor?'motor_off':'motor_on',mot); }});
  el.append(h('div',{class:'srrow'},h('button',{type:'button','data-k':'nobottom',text:T('Δεν πάτωσε','No bottom'),onclick:function(e){ mark('nobottom',e.currentTarget); }}),mot,undo,holdBtn('end',T('Τέλος (κράτα 1″)','End (hold 1 s)'),stop))); }

/* τέλος: βάθος / βάρος / τρόπος ανά ντριφτ, μετά εξαγωγή. d = αποθηκευμένο αρχείο προηγούμενης καταγραφής (δεν αλλάζει πια), αλλιώς η τρέχουσα. */
function finish(d,old){ if(!el) return; if(old){ el.textContent=''; el.append(h('div',{class:'srst'},h('b',{text:T('Προηγούμενη καταγραφή','Previous recording')}),h('span',{text:d.fixes.length+T(' στίγματα',' fixes')}),h('button',{class:'srx',type:'button','aria-label':T('Κλείσιμο','Close'),text:'✕',onclick:close}))); }
  var marks=old?d.marks:st.rec.marks(), end=old?(d.fixes.length?d.fixes[d.fixes.length-1][0]:0):st.rec.durationMs(), dr=TR.drifts(marks,end), rows=[];
  if(!old&&dr.length){ var fm=h('div',{class:'srfm'}); fm.append(h('small',{text:T('Ανά ντριφτ: βάθος (m), βάρος (g), τρόπος. Κενό = δεν γράφεται.','Per drift: depth (m), weight (g), mode. Empty = not saved.')}));
    dr.forEach(function(q,i){ var z=h('input',{type:'text',inputmode:'decimal',placeholder:T('βάθος m','depth m'),'aria-label':T('Βάθος ντριφτ ','Depth, drift ')+(i+1)}), w=h('input',{type:'text',inputmode:'decimal',placeholder:T('βάρος g','weight g'),'aria-label':T('Βάρος ντριφτ ','Weight, drift ')+(i+1)}),
        m=h('select',{'aria-label':T('Τρόπος ντριφτ ','Mode, drift ')+(i+1)},h('option',{value:'',text:T('τρόπος…','mode…')}),h('option',{value:'free',text:T('ελεύθερο','free')}),h('option',{value:'motor',text:T('με μοτέρ','motor')}),h('option',{value:'drogue',text:T('πλωτή άγκυρα','drogue')}));
      fm.append(h('b',{text:(i+1)+' · '+fmtDur(q.t1-q.t0)}),z,w,h('span',{text:q.drops+'↓ '+q.bottoms+'⤓'}),m,h('span')); rows.push({q:q,z:z,w:w,m:m,n:i+1}); }); el.append(fm); }
  function file(){ if(old) return d; if(!st.infoDone){ rows.forEach(function(r){ st.rec.info({z:r.z.value,w:r.w.value,mode:r.m.value,n:r.n},r.q.t0); }); st.infoDone=true; save(); } return st.rec.dump(meta()); }
  var n=old?d.fixes.length:st.rec.count();
  el.append(h('div',{class:'srrow'},
    h('button',{type:'button','data-k':'export',text:T('Εξαγωγή αρχείου','Export file'),onclick:function(){ if(!n){ B.toast&&B.toast(T('Δεν υπάρχουν στίγματα.','No fixes.')); return; } exportFile(file()); }}),
    holdBtn('wipe',T('Σβήσε (κράτα 1″)','Delete (hold 1 s)'),function(){ wipe().then(function(){ st=null; draw(); B.toast&&B.toast(T('Η καταγραφή σβήστηκε από το κινητό.','The recording was deleted from this phone.')); }); })));
  el.append(h('p',{class:'srnote',text:T('Το αρχείο έχει μόνο μέτρα από το πρώτο στίγμα και χρόνους από την αρχή, όχι συντεταγμένες ή ημερομηνία. Το σχήμα της διαδρομής μπορεί όμως να αναγνωριστεί αν ξεκινά από λιμάνι: στείλ’ το μόνο όπου θέλεις.','The file holds only metres from the first fix and times from the start, no coordinates or date. The shape of the track can still be recognised if it starts at a harbour: share it only where you mean to.')})); }

function exportFile(d){ var name=fileName(d.fixes.length), txt=JSON.stringify(d), f=null; B.sectRec._t.lastExport={name:name,text:txt};   /* μόνο στη μνήμη, για τα tests */
  try{ f=new File([txt],name,{type:'application/json'}); }catch(e){}
  if(f&&navigator.canShare&&navigator.canShare({files:[f]})){ navigator.share({files:[f],title:name}).catch(function(){}); return; }
  try{ var u=URL.createObjectURL(new Blob([txt],{type:'application/json'})), a=document.createElement('a'); a.href=u; a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); },4000); }catch(e){ B.toast&&B.toast(T('Η εξαγωγή δεν έγινε.','Export failed.')); } }

function open(){ css(); if(!el){ el=h('section',{class:'srec','aria-label':T('Καταγραφή στιγμάτων Τομής','Section fix recorder')}); document.body.appendChild(el); } draw(); }
function close(){ if(st&&!st.done) return; if(el){ el.remove(); el=null; } st=null; }
B.sectRec={open:open,close:close,on:function(){ return !!(st&&!st.done); },_t:{L:L,state:function(){ return st; },start:start,stop:stop,mark:mark,pos:onPos,save:save,saved:saved,wipe:wipe,draw:draw}};
})(this);
