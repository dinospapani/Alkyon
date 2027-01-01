/* Alkyon 4 · κοινά στοιχεία οθόνης: εικονίδια, μήνυμα, φύλλο από κάτω, επιλογή όψης */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T;

/* εικονίδια γραμμής (24×24, χρώμα από το κείμενο) */
var P={book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  pin:'<path d="M12 21s-6.5-5.8-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  gps:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chev:'<path d="M9 5l7 7-7 7"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  share:'<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V20h14v-7.5"/>',
  star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  trash:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  map:'<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>',
  wave:'<path d="M2.5 9c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.8-2 2.4 2 4.7 2"/><path d="M2.5 15c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.8-2 2.4 2 4.7 2"/>',
  forecast:'<path d="M3 17c3-6 5.5-9 9-9s6 3 9 9"/><path d="M12 3v2M5.6 5.6l1.4 1.4M18.4 5.6 17 7M3 21h18"/>',
  log:'<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h7M9 14h7M9 18h4"/>',
  user:'<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/>',
  fish:'<path d="M3 12c2.6-3.6 6.4-5.5 10-5 2.2.3 4 1.6 5.2 3.4L21.5 8v8l-3.3-2.4C17 15.4 15.2 16.7 13 17c-3.6.5-7.4-1.4-10-5z"/><circle cx="7.6" cy="11.2" r="1" fill="currentColor" stroke="none"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  bell:'<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  out:'<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>'
};
function iconSvg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||'')+'</svg>'; }
function icon(n){ var w=document.createElement('span'); w.innerHTML=iconSvg(n); return w.firstChild; }

/* μήνυμα στο κάτω μέρος */
var tEl=null, tT=0, tCur=null, tBack=null, tRT=0, softGen=0;
/* m-map-tripui (Dinos 26/12 01:28): tCur = το μήνυμα που φαίνεται {msg, act, o, ms, end}. o.ok = συνάρτηση «ισχύει ακόμη;» (μήνυμα ψαριού, κλάση catch):
   αν το διακόψει άλλο μήνυμα, γυρίζει μετά για όσο του έμενε (≥ 4″). Δεν γυρίζει αν πατήθηκε κουμπί του, γράφτηκε νεότερο ψάρι, άλλαξε η εγγραφή, πατήθηκε MOB ή τέλειωσε η έξοδος. */
function tArm(ms){ clearTimeout(tT); if(tCur) tCur.end=Date.now()+ms; tT=setTimeout(tHide,ms); }
function tHide(){ clearTimeout(tT); tCur=null; if(tEl){ tEl.classList.remove('on'); document.body.classList.remove('toastlow','toastbes'); } clearTimeout(tRT); if(tBack) tRT=setTimeout(function(){ var k=tBack; tBack=null; var ok=false; try{ ok=!!k&&!document.querySelector('.mobok')&&k.o.ok(); }catch(e){} if(ok) toast(k.msg,k.left,k.act,k.o); },260); }
/* MOB: κλείνει ό,τι φαίνεται και ό,τι περιμένει */
function toastClear(){ tBack=null; softGen++; clearTimeout(tRT); tHide(); }
function toast(msg,ms,act,o){
  o=o||{}; if(o.ok&&document.querySelector('.mobok')) return; /* 10″ μετά το MOB: κανένα μήνυμα ψαριού */
  if(!tEl){ tEl=h('div',{class:'toast',role:'status','aria-live':'polite'}); document.body.appendChild(tEl);
    /* 1.6.1: μακριά μηνύματα σε 2 γραμμές· πάτημα = ολόκληρο το κείμενο (και μένει λίγο ακόμα) */
    tEl.addEventListener('click',function(e){ if(e.target.closest('.tact')) return; var c=tEl.classList;
      if(!c.contains('full')&&c.contains('long')){ c.add('full'); tArm(Math.max(9000,tCur&&tCur.o.ok?tCur.ms:0)); toastPos(); } else if(tCur&&tCur.o.ok) tArm(tCur.ms); else tHide(); });
    /* TalkBack / πληκτρολόγιο: ο χρόνος σταματά όσο η εστίαση είναι στο μήνυμα */
    tEl.addEventListener('focusin',function(e){ var fv=true; try{ fv=e.target.matches(':focus-visible'); }catch(x){} if(fv&&tCur&&tEl.classList.contains('on')){ tCur.left=Math.max(4000,tCur.end-Date.now()); clearTimeout(tT); } });
    tEl.addEventListener('focusout',function(e){ if(tCur&&tEl.classList.contains('on')&&!tEl.contains(e.relatedTarget)) tArm(tCur.left||4000); });
    window.addEventListener('resize',function(){ if(tEl.classList.contains('on')) toastPos(); }); }
  clearTimeout(tRT); if(o.ok) tBack=null; else if(tCur&&tCur.o.ok&&tEl.classList.contains('on')) tBack={msg:tCur.msg,act:tCur.act,o:tCur.o,left:Math.max(4000,tCur.end-Date.now())};
  tEl.replaceChildren(h('span',{text:msg})); tEl.classList.toggle('act',!!act); tEl.classList.toggle('catch',!!o.ok); tEl.classList.remove('full'); tEl.classList.toggle('long',String(msg||'').length>90);
  if(String(msg||'').length>90&&!act) tEl.append(h('small',{class:'tmore',text:T('▾ Πάτα για ολόκληρο','▾ Tap to read all')})); /* 1.14.13 */
  /* watch-undo (6/12/2026, 1.14.142): act μπορεί να είναι και πίνακας (π.χ. «Κλείσε τώρα» + «Αναίρεση»)· τότε τα κουμπιά μπαίνουν το ένα κάτω από το άλλο */
  var acts=act?[].concat(act):[], bt=acts.map(function(a){ return h('button',{type:'button',class:'tact',text:a.label,onclick:function(){ if(a.lock&&a.lock()){ if(tCur) tArm(tCur.ms); return; } if(o.ok) tBack=null; tHide(); a.fn(); }}); });
  if(bt.length>1) tEl.append(h('div',{class:'tacts'},bt)); else if(bt.length) tEl.append(bt[0]);
  var dur=ms||Math.min(9000,Math.max(act?5000:2600,String(msg||'').length*60)); tCur={msg:msg,act:act,o:o,ms:Math.max(dur,o.ms||0)};
  toastPos(); requestAnimationFrame(function(){ if(tCur) tEl.classList.add('on'); });
  tArm(dur);
}
/* Θέση του μηνύματος σε έξοδο. 27/11/2026: πάνω από το ψάρι. trip-fix Ζ4 (14/12): μεταβλητές που ισχύουν μόνο χωρίς φύλλο.
   m-map-tripui Α (⚠ ασφάλεια): η λωρίδα της στήλης (90 px) μένει ΠΑΝΤΑ ελεύθερη, ώστε κανένα μήνυμα να μη σκεπάζει το MOB. Αν δεν χωρά ως την πάνω κάρτα:
   κρύβεται η μπάρα συρτής → συμπαγές (όνομα + «Αναίρεση», «Αλλαγή») → δίπλα στο ψάρι → μόνο «Αναίρεση» → κυλά μόνο το κείμενο. */
function tVis(e){ if(!e) return null; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') return null; var r=e.getBoundingClientRect(); return r.height>0&&r.width>0?r:null; }
var tSig='';
function toastPos(){ if(!tEl) return; var b=document.body, c=tEl.classList, st=tEl.style; st.bottom='';
  function off(){ tSig=''; ['--toast-b','--toast-l','--toast-r','--toast-mh'].forEach(function(k){ st.removeProperty(k); }); c.remove('fbpos','tcmp','tmin'); b.classList.remove('toastlow','toastbes'); }
  var sp=tEl.querySelector(':scope>span'), sy=sp?sp.scrollTop:0;
  try{
    if(!b.classList.contains('maptrip')||document.querySelector('.sheet.on')||!tCur){ if(tSig||c.contains('fbpos')) off(); return; }
    var fb=document.querySelector('.fishbtns'); if(!fb||getComputedStyle(fb).display==='none'){ off(); return; }
    var fr=fb.getBoundingClientRect(); if(!fr.height){ off(); return; }
    var H=window.innerHeight, W=window.innerWidth, lefty=b.classList.contains('lefty'), LANE=90, L=lefty?LANE:12, R=lefty?12:LANE, ct=c.contains('catch'), top=(B.tripTopY||12)-2, old=[c.contains('tcmp'),c.contains('tmin'),b.classList.contains('toastlow'),b.classList.contains('toastbes')];
    if(b.classList.contains('trck')){ off(); c.add('fbpos'); st.setProperty('--toast-b',Math.round(H-fr.top+12)+'px'); return; } /* μεγάλη οθόνη συρτής: όπως πριν */
    c.add('fbpos'); c.remove('tcmp','tmin'); b.classList.remove('toastlow','toastbes'); st.setProperty('--toast-l',L+'px'); st.setProperty('--toast-r',R+'px'); st.setProperty('--toast-mh','none');
    function base(){ var t=fr.top; ['.rtwrap .rtchip','.trwrap','.tgwrap'].forEach(function(q){ var r=tVis(document.querySelector(q)); if(r) t=Math.min(t,r.top); }); return t; }
    var bs=base(), av=bs-12-top, h=tEl.offsetHeight, bot=H-bs+12;
    function low(){ if(!b.classList.contains('toastlow')){ b.classList.add('toastlow'); bs=base(); av=bs-12-top; bot=H-bs+12; } }
    if(h>av&&tVis(document.querySelector('.trwrap'))) low();
    if(h>av&&ct){ c.add('tcmp'); h=tEl.offsetHeight; }
    if(h>av){ low(); b.classList.add('toastbes'); c.remove('tcmp'); var fl=fr.left+fr.width/2<W/2; if(fl) L=Math.max(L,Math.round(fr.right+10)); else R=Math.max(R,Math.round(W-fr.left+10));
      st.setProperty('--toast-l',L+'px'); st.setProperty('--toast-r',R+'px'); bot=Math.max(8,H-fr.bottom); av=H-bot-top; h=tEl.offsetHeight; if(h>av&&ct){ c.add('tcmp'); h=tEl.offsetHeight; if(h>av){ c.add('tmin'); } } }
    st.setProperty('--toast-b',Math.round(bot)+'px'); st.setProperty('--toast-mh',Math.max(60,Math.round(av))+'px'); tSig='1'; if(sy&&sp) sp.scrollTop=sy; }
  catch(e){ off(); } }

/* quicklog (1.14.271): «ήπιο» μήνυμα (πίεση, πρώτη φορά/ρεκόρ): αν φαίνεται μήνυμα με κουμπιά (π.χ. «Αναίρεση» του γρήγορου ψαριού), περιμένει να φύγει (έως ~12″) */
function toastSoft(msg,ms,ok){ var n=0, f=0, g=softGen; if(document.querySelector('.mobok')) return; (function go(){ if(g!==softGen) return; if(tEl&&tEl.classList.contains('on')&&tEl.classList.contains('act')&&n++<6){ setTimeout(go,2000); return; }
    /* trip-fix Ζ4: τα ήπια μηνύματα (πίεση, πρώτη φορά, ρεκόρ) περιμένουν να κλείσει η φόρμα ψαριού (έως ~10′) */
    if(document.querySelector('.sheet.on.bfsheet')&&f++<300){ setTimeout(go,2000); return; } if(ok&&!ok()) return; toast(msg,ms); })(); }

/* 1.14.16: κάμερα μέσα στην εφαρμογή, όπως η κάμερα του κινητού: κουμπί λήψης στη μέση, συλλογή κάτω αριστερά, αλλαγή κάμερας δεξιά.
   o.onPhotos(πίνακας Blob/File)· o.fallback(): αν δεν επιτρέπεται η κάμερα (π.χ. άρνηση άδειας), ανοίγει η κάμερα του συστήματος. */
function camera(o){ o=o||{}; var md=navigator.mediaDevices;
  if(!md||!md.getUserMedia){ if(o.fallback) o.fallback(); return; }
  var stream=null, face='environment', done=false;
  var vid=h('video',{class:'camvid',autoplay:'',playsinline:'',muted:'',poster:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}); /* nc251: χωρίς το γκρι ▶ του Android μέχρι να ανοίξει η κάμερα */ vid.muted=true; vid.setAttribute('playsinline','');
  var gal=h('input',{type:'file',accept:'image/*',class:'vh'}); if(o.multiple!==false) gal.multiple=true;
  var hint=o.hint?h('p',{class:'camhint',text:o.hint}):null;
  var shut=h('button',{type:'button',class:'camshut','aria-label':T('Λήψη','Take photo')});
  var galB=h('button',{type:'button',class:'camgal','aria-label':T('Συλλογή','Gallery'),html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>'});
  var flip=h('button',{type:'button',class:'camflip','aria-label':T('Αλλαγή κάμερας','Switch camera'),html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>'});
  var x=h('button',{type:'button',class:'camx','aria-label':T('Κλείσιμο','Close'),html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'});
  var ov=h('div',{class:'camov',role:'dialog','aria-label':T('Κάμερα','Camera')},vid,x,hint,h('div',{class:'cambar'},galB,shut,flip),gal);
  function stop(){ try{ stream&&stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){} stream=null; }
  function close(){ if(done) return; done=true; stop(); ov.remove(); }
  function start(){ stop(); md.getUserMedia({video:{facingMode:{ideal:face},width:{ideal:1920},height:{ideal:1440}},audio:false}).then(function(s){ if(done){ s.getTracks().forEach(function(t){ t.stop(); }); return; } stream=s; vid.srcObject=s; var p=vid.play(); if(p&&p.catch) p.catch(function(){}); })
    .catch(function(er){ if(face!=='environment'){ face='environment'; return; } close(); if(er&&er.name==='NotAllowedError'&&B.permSheet){ B.permSheet('cam',o.fallback?{alt:{label:T('Από τη συλλογή','From the gallery'),fn:o.fallback}}:null); return; } /* fix-1214 8 */ if(o.fallback) o.fallback(); }); }
  shut.addEventListener('click',function(){ var w=vid.videoWidth, hh=vid.videoHeight; if(!w||!hh) return; var c=document.createElement('canvas'); c.width=w; c.height=hh; c.getContext('2d').drawImage(vid,0,0,w,hh);
    shut.disabled=true; c.toBlob(function(b){ close(); if(b&&o.onPhotos) o.onPhotos([b]); },'image/jpeg',0.92); });
  galB.addEventListener('click',function(){ gal.click(); });
  gal.addEventListener('change',function(){ var fs=[].slice.call(gal.files||[]); gal.value=''; if(!fs.length) return; close(); if(o.onPhotos) o.onPhotos(fs); });
  flip.addEventListener('click',function(){ face=face==='environment'?'user':'environment'; start(); });
  x.addEventListener('click',close);
  document.body.append(ov); start();
  return {close:close}; }
B.camera=camera;
/* fix-1214 8 (Dinos 14/12): όταν αρνηθείς μια άδεια, φύλλο «γιατί τη χρειάζεται» + «Άνοιγμα Ρυθμίσεων» (στις εφαρμογές: AlkTrip.appSettings), αντί για σιωπή.
   kind: 'cam' | 'loc' | 'notif'. o.alt = {label, fn}: δεύτερη επιλογή (π.χ. συλλογή, διάλεξε τόπο). */
B.permSheet=function(kind,o){ o=o||{}; var ios=/iPhone|iPad|iPod/.test(navigator.userAgent||''), nat=!!window.AKN, tp=nat&&window.AKN.trip, sh;
  var W={cam:[T('Η κάμερα είναι κλειστή','The camera is off'),T('Η κάμερα χρειάζεται για φωτογραφία του ψαριού και για την ετικέτα του εξοπλισμού. Οι φωτογραφίες μένουν στο κινητό σου.','The camera is used to photograph your catch and to read gear labels. Photos stay on your phone.'),T('Κάμερα','Camera')],
    loc:[T('Η θέση σου είναι κλειστή','Your location is off'),T('Με τη θέση σου βλέπεις την πρόγνωση εκεί που είσαι και η έξοδος έχει ασφάλεια με διαδρομή. Η θέση μένει στο κινητό σου.','With your location you see the forecast where you are and trips get safety tracking. Your location stays on your phone.'),T('Τοποθεσία','Location')],
    notif:[T('Οι ειδοποιήσεις είναι κλειστές','Notifications are off'),T('Οι ειδοποιήσεις σε προειδοποιούν για καιρό εκτός των ορίων σου και για την ασφάλεια της εξόδου.','Notifications warn you about weather beyond your limits and about trip safety.'),T('Ειδοποιήσεις','Notifications')]}[kind]||[T('Άδεια','Permission'),'',''];
  var how=nat?(ios?T('Ρυθμίσεις του iPhone › Alkyon › ','iPhone Settings › Alkyon › ')+W[2]+'.':T('Ρυθμίσεις του κινητού › Εφαρμογές › Alkyon › Άδειες › ','Phone Settings › Apps › Alkyon › Permissions › ')+W[2]+'.'):T('Ρυθμίσεις του browser › Ιστότοποι › ','Browser settings › Site settings › ')+W[2]+T(' › επίτρεψε για αυτή τη σελίδα.',' › allow for this site.');
  var setB=tp&&tp.appSettings?h('button',{class:'btn pri',type:'button',text:T('Άνοιγμα Ρυθμίσεων','Open Settings'),onclick:function(){ var me=this; Promise.resolve().then(function(){ return tp.appSettings(); }).then(function(r){ if(r&&r.ok===false) throw 0; },function(){ throw 0; }).catch(function(){ me.hidden=true; B.toast(how,7000); }); }}):null;
  sh=B.sheet({title:W[0],body:h('div',{class:'bform permsh'},h('p',{class:'sub',text:W[1]}),h('p',{class:'note',text:how}),
    h('div',{class:'acts'},setB,o.alt?h('button',{class:'btn'+(setB?'':' pri'),type:'button',text:o.alt.label,onclick:function(){ sh.close(true); o.alt.fn(); }}):null,h('button',{class:'btn',type:'button',text:T('Όχι τώρα','Not now'),onclick:function(){ sh.close(true); }})))}); return sh; };
/* σύρσιμο προς τα αριστερά για διαγραφή (λίστες): content = το στοιχείο της γραμμής, onDel = διαγραφή */
function swipeDel(content,onDel){
  var w=h('div',{class:'swp'}), bg=h('button',{class:'swbg',type:'button',tabindex:'-1','aria-hidden':'true',text:T('Διαγραφή','Delete'),onclick:function(){ go(); }}), fg=h('div',{class:'swfg'},content);
  w.append(bg,fg); var x0=null, y0=0, dx=0, drag=false, open=false;
  function set(v,anim){ fg.style.transition=anim?'transform .2s ease':'none'; fg.style.transform=v?'translateX('+v+'px)':''; }
  function go(){ fg.style.transition='transform .2s ease'; fg.style.transform='translateX(-110%)'; w.classList.add('gone'); setTimeout(function(){ w.style.height=w.offsetHeight+'px'; requestAnimationFrame(function(){ w.style.height='0px'; }); setTimeout(function(){ w.remove(); onDel(); },220); },180); }
  fg.addEventListener('touchstart',function(e){ var t=e.touches[0]; x0=t.clientX; y0=t.clientY; dx=0; drag=false; },{passive:true});
  fg.addEventListener('touchmove',function(e){ if(x0==null) return; var t=e.touches[0], mx=t.clientX-x0, my=t.clientY-y0; if(!drag){ if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.4) drag=true; else if(Math.abs(my)>10){ x0=null; return; } }
    if(drag){ dx=Math.min(0,mx+(open?-96:0)); set(dx,false); } },{passive:true});
  fg.addEventListener('touchend',function(){ if(x0==null) return; x0=null; if(!drag) return; if(dx<-170){ go(); } else if(dx<-50){ open=true; set(-96,true); } else { open=false; set(0,true); } });
  fg.addEventListener('click',function(e){ if(open){ e.stopPropagation(); e.preventDefault(); open=false; set(0,true); } },true);
  return w;
}

/* φύλλο από κάτω: sheet({title, body:Node}) → {close}
   1.8.32: «‹ Πίσω». Όταν ένα φύλλο ανοίγει από μέσα από άλλο (π.χ. «Στείλε το σχέδιο» → WhatsApp/SMS), το προηγούμενο δεν χάνεται:
   κρύβεται, και το νέο έχει κουμπί ‹ που γυρίζει σε αυτό. Το ✕ (ή πάτημα έξω / σύρσιμο κάτω) κλείνει όλη την αλυσίδα, όπως πριν.
   Αν ο κώδικας κλείσει ένα φύλλο και ανοίξει αμέσως άλλο (μέσα σε ~½″), λογίζεται κι αυτό ως «από μέσα»: το νέο έχει ‹. */
var openSheet=null, limbo=null;
/* 1.9.8: το «πίσω» του κινητού κλείνει πρώτα το ανοιχτό φύλλο (ή γυρίζει στο προηγούμενο φύλλο), όχι τη σελίδα */
var hEntry=false, selfBack=false, hChk=null;
var hPush=null;
function sheetHist(){ clearTimeout(hPush); hPush=setTimeout(function(){ if(openSheet&&!hEntry){ try{ history.pushState({alks:1},''); hEntry=true; }catch(e){} } },150); clearTimeout(hChk); hChk=setTimeout(sheetHistChk,900); }
function sheetHistChk(){ if(openSheet||limbo){ hChk=setTimeout(sheetHistChk,800); return; } if(hEntry){ hEntry=false; if(history.state&&history.state.alks){ selfBack=true; try{ history.back(); }catch(e){ selfBack=false; } } } }
/* 1.12.13: όταν το «πίσω» προσγειώνεται σε παλιά εγγραφή φύλλου που έχει ήδη κλείσει (π.χ. από φύλλο πήγες σε άλλη σελίδα και γύρισες),
   την προσπερνά, για να μη χρειάζεται δεύτερο «πίσω» που δεν κάνει τίποτα. */
window.addEventListener('popstate',function(ev){ if(selfBack){ selfBack=false; return; }
  if(!hEntry&&!openSheet&&!limbo&&ev.state&&(ev.state.alks||(ev.state.mcd&&!document.querySelector('.mcdrw.open')))&&history.length>1){ selfBack=true; try{ history.back(); }catch(e){ selfBack=false; } return; }
  if(!hEntry) return; hEntry=false;
  if(openSheet){ var o=openSheet; if(o._inner&&o._inner()){ try{ history.pushState({alks:1},''); hEntry=true; }catch(e){} return; } try{ o.close(false,o._back&&o._back()?'back':'user'); }catch(e){} if(openSheet){ try{ history.pushState({alks:1},''); hEntry=true; }catch(e){} } } });
function dropLimbo(){ if(!limbo) return; clearTimeout(limbo.tm); var a=limbo.api; limbo=null; a._kill(); }
/* forms-kb 1.14.248 (Dinos 11/12 21:09 «ναι», έλεγχος φορμών): όσο γράφεις σε πεδίο μέσα σε φύλλο, τα σταθερά κουμπιά αποθήκευσης
   κρύβονται (body.kbon, CSS) και το πεδίο μένει στο ορατό κομμάτι, κάτω από σταθερές καρτέλες. Ξαναφαίνονται μόλις κλείσει το πληκτρολόγιο. */
(function(){ var kbT=null, maxH=0, lastW=0;
  function isTxt(el){ if(!el||!el.closest) return false; if(el.tagName==='TEXTAREA') return !el.readOnly; if(el.tagName!=='INPUT') return false;
    if(el.readOnly||el.disabled||el.inputMode==='none') return false; return /^(text|search|email|tel|number|password|url|)$/.test(el.type||''); }
  function inSheet(el){ return !!(el&&el.closest&&el.closest('.sheet')); }
  function vh(){ var vv=window.visualViewport; return vv?vv.height:innerHeight; }
  function meas(){ if(innerWidth!==lastW){ lastW=innerWidth; maxH=0; } maxH=Math.max(maxH,vh(),innerHeight); }
  /* πληκτρολόγιο ανοιχτό = πεδίο κειμένου σε φύλλο ΚΑΙ η ορατή περιοχή μίκρυνε (Android: μικραίνει το παράθυρο· iPhone: το visualViewport).
     Χωρίς πληκτρολόγιο (υπολογιστής, ή «Πίσω» που το κλείνει με το πεδίο ακόμα ενεργό) τα κουμπιά μένουν. */
  function paint(){ var a=document.activeElement, on=isTxt(a)&&inSheet(a)&&maxH>0&&vh()<maxH*0.85; document.body.classList.toggle('kbon',on); return on; }
  function show(el){ if(document.activeElement!==el) return; var bd=el.closest('.sheet>.body'); if(!bd) return;
    var r=el.getBoundingClientRect(), br=bd.getBoundingClientRect(), vv=window.visualViewport, vb=vv?vv.height+(vv.offsetTop||0):innerHeight;
    var top=br.top; [].forEach.call(bd.querySelectorAll('.nctabs'),function(t){ var tr=t.getBoundingClientRect(); if(tr.height&&tr.top<=br.top+4) top=Math.max(top,tr.bottom); });
    if(vv&&vv.offsetTop) top=Math.max(top,vv.offsetTop);
    var bot=Math.min(br.bottom,vb); if(bot-top<r.height+16) bot=top+r.height+16;
    if(r.top<top+8||r.bottom>bot-8) bd.scrollTop+=r.top-(top+Math.max(8,(bot-top-r.height)/3)); }
  function upd(){ meas(); paint(); var a=document.activeElement; if(isTxt(a)&&inSheet(a)){ clearTimeout(kbT); kbT=setTimeout(function(){ paint(); show(a); },120); } }
  meas();
  document.addEventListener('focusin',function(ev){ var el=ev.target; if(!isTxt(el)||!inSheet(el)) return; meas(); clearTimeout(kbT); kbT=setTimeout(function(){ paint(); show(el); },350); },true);
  document.addEventListener('focusout',function(){ setTimeout(paint,150); },true);
  try{ if(window.visualViewport) visualViewport.addEventListener('resize',upd); }catch(e){} window.addEventListener('resize',upd);
  window.addEventListener('orientationchange',function(){ lastW=-1; setTimeout(upd,400); });
})();
function sheet(o){
  var parent=null, back=null;
  if(o.stack&&openSheet){ parent=openSheet; }
  else if(openSheet){ back=openSheet; back._hide(); }
  else if(limbo&&Date.now()-limbo.t<600){ back=limbo.api; clearTimeout(limbo.tm); limbo=null; }
  else dropLimbo();
  var xc=(o.cls?' '+o.cls:'')+(o.page?' aspage':''); /* screen-rule 1.14.203 (Φάση I, κανόνας οθονών, Dinos 8/12 07:23): o.page = ολόκληρη σελίδα με ← (για «μέρη» όπως Εισαγωγή, Βυθόμετρο)· ίδια λογική κλεισίματος/πίσω με το φύλλο */ /* στάδιο 3: o.cls = επιπλέον κλάση (π.χ. 'onsp': πάνω από τη σελίδα έναρξης) */
  var scrim=h('div',{class:'scrim'+(parent?' stk':'')+xc}), box=h('section',{class:'sheet'+(parent?' stk':'')+xc,role:'dialog','aria-modal':'true','aria-label':o.title});
  var x=h('button',{class:'iconbtn',type:'button','aria-label':T('Κλείσιμο','Close'),html:iconSvg('close')});
  var bk=back?h('button',{class:'iconbtn shback',type:'button','aria-label':T('Πίσω','Back'),html:iconSvg('back')}):null;
  if(o.page&&!bk){ x=h('button',{class:'iconbtn shback',type:'button','aria-label':T('Πίσω','Back'),html:iconSvg('back')}); }
  box.append(h('div',{class:'grab'}),h('header',null,o.page&&!bk?h('div',{class:'shtl'},x,h('h2',{text:o.title})):bk?h('div',{class:'shtl'},bk,h('h2',{text:o.title})):h('h2',{text:o.title}),o.page&&!bk?null:x),h('div',{class:'body'},o.body));
  /* 1.14.57: όταν η πρώτη επικεφαλίδα μέσα στο φύλλο επαναλαμβάνει τον τίτλο του (π.χ. «Όρια ασφαλείας» δύο φορές), κρύβεται */
  try{ var fh=o.body&&o.body.querySelector&&o.body.querySelector('h2,h3'); if(fh&&String(fh.textContent||'').trim().toLowerCase()===String(o.title||'').trim().toLowerCase()&&!fh.querySelector('button,a,input')) fh.hidden=true; }catch(e){}
  document.body.append(scrim,box);
  var prevFocus=document.activeElement, cbDone=false;
  function cb(){ if(cbDone) return; cbDone=true; if(o.onclose) try{ o.onclose(); }catch(e){} }
  requestAnimationFrame(function(){ scrim.classList.add('on'); box.classList.add('on'); var f=box.querySelector(o.focus||'.body button,.body input');
    /* forms-1202 (Dinos 2/12/2026): κάθε φόρμα ανοίγει από ΠΑΝΩ. Σε κινητό (αφή) κανένα αυτόματο πεδίο: το πληκτρολόγιο έσπρωχνε τη φόρμα και κρυβόταν το πάνω μέρος.
       Σε υπολογιστή (ποντίκι) μένει η αυτόματη εστίαση, χωρίς κύλιση. */
    var coarse=false; try{ coarse=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0); }catch(x){}
    if(f&&o.focus&&!coarse){ try{ f.focus({preventScroll:true}); }catch(x){ f.focus(); } }
    var bd=box.querySelector('.body'); if(bd) bd.scrollTop=0; setTimeout(function(){ box.classList.add('settled'); },450); /* no-blink (1.14.176): ό,τι ξαναχτιστεί μέσα στο φύλλο μετά το άνοιγμα, χωρίς κίνηση εισόδου */ });
  function out(quick){ scrim.classList.remove('on'); box.classList.remove('on'); setTimeout(function(){ scrim.remove(); box.remove(); },quick?0:260); }
  var api={close:function(quick,how){
    if(openSheet!==api) return; openSheet=parent; document.removeEventListener('keydown',key);
    cb();
    if(how==='back'&&back){ out(true); back._show(); openSheet=back; return; }
    if(how==='user'||how==='hard'){ out(quick); if(back) back._kill(); if(how==='hard') dropLimbo(); try{ if(prevFocus&&prevFocus.focus) prevFocus.focus(); }catch(e){} return; }
    /* από τον κώδικα: κρατιέται λίγο, ώστε ένα φύλλο που ανοίγει αμέσως μετά να μπορεί να γυρίσει εδώ */
    if(parent){ out(quick); return; }
    dropLimbo(); scrim.classList.remove('on'); box.classList.remove('on'); box.classList.add('shhid'); scrim.classList.add('shhid'); cbDone=false;
    limbo={api:api,t:Date.now(),tm:setTimeout(function(){ if(limbo&&limbo.api===api){ limbo=null; api._kill(); } },650)};
    try{ if(prevFocus&&prevFocus.focus) prevFocus.focus(); }catch(e){} },
    el:box,
    _hide:function(){ document.removeEventListener('keydown',key); scrim.classList.remove('on'); box.classList.remove('on'); box.classList.add('shhid'); scrim.classList.add('shhid'); },
    _show:function(){ box.classList.remove('shhid'); scrim.classList.remove('shhid'); document.addEventListener('keydown',key); cbDone=false; requestAnimationFrame(function(){ scrim.classList.add('on'); box.classList.add('on'); }); },
    _kill:function(){ cb(); document.removeEventListener('keydown',key); scrim.remove(); box.remove(); if(back){ var b=back; back=null; b._kill(); } }};
  sheetHist(); api._back=function(){ return !!back; };
  /* tkback (Dinos 2/12 19:58): o.inner = «πίσω μέσα στο ίδιο φύλλο» (π.χ. από λεπτομέρειες στη λίστα). Το ✕, το Esc και το «Πίσω» του κινητού
     ρωτούν πρώτα αυτό· αν επιστρέψει true, το φύλλο μένει ανοιχτό. Το σύρσιμο προς τα κάτω και το πάτημα έξω κλείνουν όπως πριν. */
  api._inner=o.inner?function(){ try{ return !!o.inner(); }catch(e){ return false; } }:null;
  function key(e){ if(e.key==='Escape'){ if(api._inner&&api._inner()) return; api.close(false,back?'back':'user'); } }
  document.addEventListener('keydown',key);
  scrim.addEventListener('click',function(){ api.close(false,'user'); }); x.addEventListener('click',function(){ if(api._inner&&api._inner()) return; api.close(false,'user'); });
  if(bk) bk.addEventListener('click',function(){ api.close(false,'back'); });
  /* κλείσιμο σέρνοντας τη λαβή προς τα κάτω */
  var y0=null, dy=0, grab=box.querySelector('.grab'), hd=box.querySelector('header');
  [grab,hd].forEach(function(z){
    z.addEventListener('touchstart',function(e){ if(o.page) return; /* σελίδα: όχι κλείσιμο με σύρσιμο προς τα κάτω */ y0=e.touches[0].clientY; dy=0; box.style.transition='none'; },{passive:true});
    z.addEventListener('touchmove',function(e){ if(y0==null) return; dy=Math.max(0,e.touches[0].clientY-y0); box.style.transform='translateY('+dy+'px)'; },{passive:true});
    z.addEventListener('touchend',function(){ box.style.transition=''; box.style.transform=''; if(dy>90) api.close(false,'user'); y0=null; });
  });
  openSheet=api; return api;
}

/* επιλογή όψης: seg([[key,label],...], current, onChange) */
function seg(items,cur,fn,label){
  var w=h('div',{class:'seg',role:'group','aria-label':label||null});
  items.forEach(function(it){ var b=h('button',{type:'button','aria-pressed':String(it[0]===cur),text:it[1]});
    b.addEventListener('click',function(){ if(b.getAttribute('aria-pressed')==='true') return; [].forEach.call(w.children,function(x){ x.setAttribute('aria-pressed',String(x===b)); }); fn(it[0]); });
    w.appendChild(b); });
  return w;
}

/* παρατεταμένο πάτημα */
function longPress(el,fn){ var t=0; function st(){ t=setTimeout(function(){ t=0; el.dataset.lp='1'; fn(); },550); } function en(){ clearTimeout(t); }
  el.addEventListener('touchstart',st,{passive:true}); el.addEventListener('touchend',en); el.addEventListener('touchmove',en,{passive:true}); el.addEventListener('contextmenu',function(e){ e.preventDefault(); fn(); });
  el.addEventListener('click',function(e){ if(el.dataset.lp){ e.stopImmediatePropagation(); e.preventDefault(); delete el.dataset.lp; } },true); }

/* επιβεβαίωση (μικρό φύλλο) */
/* 26/11/2026: stack: η επιβεβαίωση ανοίγει ΠΑΝΩ από το τρέχον φύλλο, που μένει ανοιχτό μετά (πριν το «OK» έκλεινε και το φύλλο από κάτω) */
function ask(q,okText,danger,stack){ return new Promise(function(res){ var done=false;
  /* 27/11/2026: okText μπορεί να είναι [ναι, όχι] για δικό του κείμενο και στο δεύτερο κουμπί */
  var noText=null, away=false; if(Array.isArray(okText)){ if(okText.length>2) away=okText[2]; /* m14: τι γυρίζει αν κλείσει χωρίς απάντηση */ noText=okText[1]; okText=okText[0]; }
  var ok=h('button',{class:'btn full'+(danger?'':' pri'),type:'button',text:okText||T('Εντάξει','OK'),style:danger?{color:'var(--poor)'}:null});
  var no=h('button',{class:'btn full',type:'button',text:noText||T('Άκυρο','Cancel')});
  /* μεγάλη ερώτηση: ο τίτλος κρατά μόνο την ερώτηση, η εξήγηση πάει από κάτω σε κανονικά γράμματα */
  var title=String(q||'').trim(), sub=null;
  if(title.length>64){ var qs=title.match(/[^.!;?\n]*[;?]/g), lq=qs&&qs[qs.length-1].trim();
    if(lq&&lq.length>=8&&lq.length<=80){ var at=title.lastIndexOf(lq); sub=(title.slice(0,at)+' '+title.slice(at+lq.length)).replace(/[ \t]+/g,' ').trim(); title=lq; if(!sub) sub=null; }
    else { sub=title; title=T('Επιβεβαίωση','Confirm'); } }
  var sh=sheet({stack:!!stack,title:title,body:h('div',{style:{display:'grid',gap:'10px',paddingTop:'4px'}},sub?h('p',{class:'sub asksub',text:sub}):null,ok,no),onclose:function(){ if(!done) res(away); }});
  ok.addEventListener('click',function(){ done=true; sh.close(); res(true); }); no.addEventListener('click',function(){ done=true; sh.close(); res(false); });
}); }

/* 1.14.114: αντιγραφή συντεταγμένων στη μορφή του χρήστη (Ρυθμίσεις › Μονάδες: dm / dd / dms) */
function coordText(lat,lon){ var P=window.AlkyonCoord; return P&&P.fmt?P.fmt(lat,lon):lat.toFixed(5)+', '+lon.toFixed(5); }
function copyText(t){ try{ if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function(){ return true; },function(){ return legacyCopy(t); }); }catch(e){} return Promise.resolve(legacyCopy(t)); }
function legacyCopy(t){ try{ var ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0'; document.body.append(ta); ta.select(); var ok=document.execCommand('copy'); ta.remove(); return !!ok; }catch(e){ return false; } }
function copyCoord(lat,lon){ if(typeof lat!=='number'||typeof lon!=='number'||!isFinite(lat)||!isFinite(lon)) return Promise.resolve(false); var t=coordText(lat,lon);
  return copyText(t).then(function(ok){ toast(ok?T('Αντιγράφηκε: ','Copied: ')+t:t); return ok; }); }
/* κουμπί 📋· get() επιστρέφει {lat,lon} ή null τη στιγμή του πατήματος */
function copyCoordBtn(get){ return h('button',{type:'button',class:'chip sm cpcopy',text:'📋 '+T('Αντιγραφή','Copy'),'aria-label':T('Αντιγραφή συντεταγμένων','Copy coordinates'),onclick:function(ev){ if(ev) ev.stopPropagation(); var g=get(); if(g) copyCoord(g.lat,g.lon); else toast(T('Δεν υπάρχει θέση ακόμα.','No position yet.')); }}); }
/* 1.14.115 (Dinos 1/12/2026): οι λίστες προτάσεων (<datalist>) ανοίγουν στο Android προς τα πάνω και σκεπάζουν τον τίτλο και το ίδιο το πεδίο
   (π.χ. «Τι να χρησιμοποιήσω για…»). Σε κάθε πεδίο με list="…", μόλις πάρει focus, η λίστα γίνεται δική μας, ΚΑΤΩ από το πεδίο, όπως οι προτάσεις
   του «Όνομα» στον Εξοπλισμό (1.14.109). Οι επιλογές διαβάζονται ζωντανά από το <datalist> (μένει κρυφό ως πηγή), ώστε οι φόρμες να μην αλλάζουν. */
function slN(x){ return String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function slOpts(id){ var d=document.getElementById(id); if(!d) return []; var o=[]; [].forEach.call(d.querySelectorAll('option'),function(x){ var v=(x.value||x.textContent||'').trim(); if(v&&o.indexOf(v)<0) o.push(v); }); return o; }
function slUse(id){ try{ return JSON.parse(localStorage.getItem('alkyon-v4-sluse-'+id)||'{}')||{}; }catch(e){ return {}; } }
function slCount(id,v){ try{ var u=slUse(id); u[v]=(u[v]||0)+1; localStorage.setItem('alkyon-v4-sluse-'+id,JSON.stringify(u)); }catch(e){} }
function suggestList(inp){ if(!inp||inp._sl) return; var id=inp.getAttribute('list'); if(!id) return; inp._sl=id; inp.removeAttribute('list'); inp.setAttribute('autocomplete','off');
  var box=h('div',{class:'tksug sgl',role:'listbox',hidden:true}), anchor=inp.closest('.search')||inp, mute=false;
  anchor.parentNode.insertBefore(box,anchor.nextSibling);
  function pick(v){ slCount(id,v); mute=true; inp.value=v; box.hidden=true; try{ inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true})); }catch(e){} mute=false; }
  /* fixes-1206 (Dinos 6/12 14:32, 4): με άδειο πεδίο η λίστα ανοίγει πάντα (πριν: κρυβόταν όταν οι επιλογές ήταν > 20, π.χ. Τεχνική)·
     πρώτα όσες έχεις χρησιμοποιήσει πιο πολύ σε αυτό το πεδίο, μετά οι υπόλοιπες με τη σειρά τους. */
  function show(){ if(mute) return; var q=slN(inp.value.trim()), all=slOpts(id), a=[], b=[];
    if(!q){ var u=slUse(id); all=all.slice().sort(function(x,y){ return (u[y]||0)-(u[x]||0); }); }
    all.forEach(function(v){ var n=slN(v); if(!q||n.indexOf(q)===0) a.push(v); else if(n.indexOf(q)>0) b.push(v); });
    var out=a.concat(b).slice(0,q?8:40); /* άδειο πεδίο: όλη η λίστα (ως 40) με κύλιση μέσα στο κουτί */
    box.replaceChildren.apply(box,out.map(function(v){ return h('button',{type:'button',role:'option',class:'tksgo',text:v,onmousedown:function(e){ e.preventDefault(); },onclick:function(){ pick(v); }}); }));
    box.hidden=!out.length||(out.length===1&&slN(out[0])===q); }
  inp.addEventListener('input',show); inp.addEventListener('focus',show); inp.addEventListener('blur',function(){ setTimeout(function(){ box.hidden=true; },160); }); inp.addEventListener('change',function(){ if(!mute&&inp.value.trim()&&slOpts(id).indexOf(inp.value.trim())>=0) slCount(id,inp.value.trim()); });
  inp.addEventListener('keydown',function(e){ if(e.key==='Escape'||e.key==='Enter') box.hidden=true; });
  if(document.activeElement===inp) show(); }
document.addEventListener('focusin',function(e){ var t=e.target; if(t&&t.tagName==='INPUT'&&t.hasAttribute('list')) suggestList(t); },true);
document.addEventListener('pointerdown',function(e){ var t=e.target; if(t&&t.tagName==='INPUT'&&t.hasAttribute('list')) suggestList(t); },true); /* πριν ανοίξει η λίστα του συστήματος */
Object.assign(B,{suggestList:suggestList,icon:icon,iconSvg:iconSvg,toast:toast,toastPos:toastPos,toastClear:toastClear,toastSoft:toastSoft,coordText:coordText,copyCoord:copyCoord,copyCoordBtn:copyCoordBtn,swipeDel:swipeDel,sheet:sheet,closeSheet:function(){ if(openSheet) openSheet.close(true,'hard'); dropLimbo(); },dropLimbo:dropLimbo,sheetBack:function(){ if(openSheet&&openSheet.el.querySelector('.shback')){ openSheet.close(false,'back'); return true; } return false; },seg:seg,longPress:longPress,ask:ask});
})();
