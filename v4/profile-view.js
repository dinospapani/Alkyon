/* Alkyon 4 · Προφίλ: λογαριασμός, συγχρονισμός, τύπος ψαρέματος, γλώσσα, μονάδες */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, U=window.AlkyonUnits, root=null;
function C(){ return B.cloud; }

/* διαγραφή λογαριασμού (ίδια ροή με την κλασική: έλεγχος ότι η υπηρεσία υπάρχει, σβήσιμο cloud, μετά λογαριασμός) */
/* m-profile-acc: σελίδα διαγραφής. Η λέξη δεκτή με ή χωρίς τόνο, πεζά ή κεφαλαία, και «DELETE»· το κουμπί ανάβει 1″ μετά. Με έξοδο σε εξέλιξη δεν προχωρά: η διαγραφή σβήνει και την έξοδο από τον server,
   άρα η επαφή ασφαλείας δεν θα ειδοποιούνταν ποτέ. */
function delWord(v){ v=String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase(); return v==='ΔΙΑΓΡΑΦΗ'||v==='DELETE'; }
function delAccount(){
  if(B.trip&&B.trip.active&&B.trip.active()){ B.toast(T('Τέλειωσε πρώτα την έξοδο. Αλλιώς η επαφή ασφαλείας δεν θα ειδοποιηθεί.','Finish the trip first. Otherwise your safety contact will not be alerted.'),6000); return; }
  var word=T('ΔΙΑΓΡΑΦΗ','DELETE'), cl=B.cloud, se=cl.session()||{}, msg=h('p',{class:'err',role:'alert'}), sh, ready=false, run=false, alive=true;
  var inp=h('input',{type:'text',id:'delw',autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-describedby':'delh'});
  var go=h('button',{class:'btn full delgo',type:'button',disabled:true,text:T('Γράψε ','Type ')+word,onclick:function(){ if(!delWord(inp.value)) return; if(B.trip&&B.trip.active&&B.trip.active()){ msg.textContent=T('Τέλειωσε πρώτα την έξοδο.','Finish the trip first.'); return; } go.disabled=true; run=true; msg.textContent=T('Έλεγχος…','Checking…'); openElse().then(function(y){ if(!alive) return; /* «Άκυρο» ή ← όσο περίμενε: δεν διαγράφεται τίποτα */ if(y) del(); else { run=false; msg.textContent=''; paint(true); } },function(){ if(alive) fail0(); }); }}), no=h('button',{class:'btn full',type:'button',text:T('Άκυρο','Cancel'),onclick:function(){ sh.close(); }});
  function paint(f){ if(run) return; var ok=delWord(inp.value); if(ok===ready&&!f) return; ready=ok; clearTimeout(go._arm); go.textContent=ok?T('Οριστική διαγραφή','Delete permanently'):T('Γράψε ','Type ')+word; go.classList.toggle('on',ok); if(ok) B.arm(go); else go.disabled=true; }
  inp.addEventListener('input',function(){ msg.textContent=''; paint(); });
  function fail0(){ run=false; paint(true); msg.textContent=T('Η διαγραφή δεν ξεκίνησε. Δεν διαγράφηκε τίποτα. Έλεγξε τη σύνδεση και δοκίμασε ξανά.','Deletion did not start. Nothing was deleted. Check your connection and try again.'); try{ inp.focus(); }catch(e){} }
  function fail(t,unk){ run=false; if(!alive) B.toast(t,9000); /* έκλεισε τη σελίδα στη μέση: το μαθαίνει */ no.disabled=false; msg.textContent=t; try{ if(unk) cl.hold(); else cl.resetSyncMarks(); }catch(e){} /* unk: άγνωστο αν διαγράφηκε → κανένα ανέβασμα ώσπου να επιβεβαιωθεί (store.js held)· αλλιώς ο λογαριασμός έμεινε: εγγραφές και φωτογραφίες ξανανεβαίνουν */ paint(true); try{ inp.focus(); }catch(e){} }
  /* ανοιχτή έξοδος από άλλη συσκευή: το λέει, δεν το απαγορεύει (μπορεί να είναι παλιά και ξεχασμένη) */
  function openElse(){ return cl.rest('safety_trips?select=id&status=in.(active,alerted)&limit=1').then(function(r){ return r.json(); }).then(function(a){ if(!Array.isArray(a)||!a.length) return true;
      return B.ask(T('Υπάρχει ανοιχτή έξοδος σε άλλη συσκευή. Αν συνεχίσεις, η επαφή ασφαλείας δεν θα ειδοποιηθεί αν εκείνη αργήσει.','There is an open trip on another device. If you continue, the safety contact will not be alerted if it is late.'),[T('Συνέχισε τη διαγραφή','Continue deleting'),T('Πίσω','Back')],true,true); }); }
  function gone(){ try{ cl.forget(); }catch(e){} ['alkyon-sess','alkyon-last','alkyon-pup','alkyon-sync-cur'].forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} }); sh.close(); B.toast(T('Ο λογαριασμός διαγράφηκε.','Your account was deleted.')); setTimeout(function(){ location.reload(); },1200); }
  function del(){ no.disabled=true; msg.textContent=T('Διαγραφή…','Deleting…'); var J={'Content-Type':'application/json'};
    /* 1.14.83 (P0.10): κάθε βήμα ελέγχεται. Αν κάτι αποτύχει (δεδομένα ή αρχεία στο cloud), ο λογαριασμός ΔΕΝ διαγράφεται,
       ώστε να μη μείνουν «ορφανά» αρχεία που κανείς δεν μπορεί πια να σβήσει· ο χρήστης ξαναδοκιμάζει. Τα αρχεία σβήνονται σε σελίδες (όχι μόνο τα πρώτα 1000). */
    cl.rest('rpc/delete_my_account',{method:'POST',headers:J,body:JSON.stringify({dry:true})}).then(function(){
      var fails=[], uid=(cl.session()||{}).uid, q=Promise.resolve();
      var must=function(label,p){ return p.then(function(r){ if(r&&r.ok===false) fails.push(label+' '+r.status); },function(e){ fails.push(label+' '+String(e&&e.message||e).slice(0,60)); }); };
      function wipe(bk,round){ round=round||0; if(round>50){ fails.push(bk+' too many'); return Promise.resolve(); }
        return cl.storage('POST','list/'+bk,JSON.stringify({prefix:uid+'/',limit:1000,offset:0}),'application/json').then(function(r){
          if(!r.ok){ if(r.status===400||r.status===404) return []; throw new Error('list '+r.status); } return r.json(); })
          .then(function(a){ var n=(Array.isArray(a)?a:[]).filter(function(x){ return x&&x.name&&x.id!==null; }).map(function(x){ return uid+'/'+x.name; }); if(!n.length) return;
            return cl.storage('DELETE',bk,JSON.stringify({prefixes:n}),'application/json').then(function(r){ if(!r.ok) throw new Error('delete '+r.status); return n.length>=1000||Array.isArray(a)&&a.length>=1000?wipe(bk,round+1):null; }); })
          .catch(function(e){ fails.push(bk+': '+String(e&&e.message||e)); }); }
      if(uid) q=q.then(function(){ return Promise.all(['photos','backups','community'].map(function(bk){ return wipe(bk); })); });
      /* πρώτα τα αρχεία· μόνο αν σβήσουν όλα, και οι εγγραφές */
      ['records?id=not.is.null','safety_trips?id=not.is.null','safety_contacts?updated_at=not.is.null'].forEach(function(pth){ q=q.then(function(){ if(fails.length) return; return must(pth.split('?')[0],cl.rest(pth,{method:'DELETE'})); }); });
      return q.then(function(){
        if(fails.length){ fail(T('Δεν ολοκληρώθηκε το σβήσιμο όλων των δεδομένων στο cloud, οπότε ο λογαριασμός δεν διαγράφηκε. Έλεγξε τη σύνδεση και ξαναδοκίμασε.','Not all cloud data could be removed, so the account was not deleted. Check your connection and try again.')+' ('+fails.slice(0,3).join('; ')+')'); return; }
        return cl.rest('rpc/delete_my_account',{method:'POST',headers:J,body:JSON.stringify({dry:false})}).then(gone,function(e){ return cl.exists().then(function(y){ if(y===false) return gone(); /* διαγράφηκε· χάθηκε μόνο η απάντηση */ if(y===null){ fail(T('Δεν ξέρουμε αν ολοκληρώθηκε η διαγραφή. Έλεγξε τη σύνδεση και δοκίμασε ξανά.','We do not know if the deletion finished. Check your connection and try again.'),true); return; } throw e; }); }); })
        .catch(function(){ fail(T('Η διαγραφή απέτυχε. Δοκίμασε ξανά.','Deletion failed. Try again.')); }); },
      function(){ no.disabled=false; fail0(); }); }
  sh=B.sheet({page:true,title:T('Διαγραφή λογαριασμού','Delete account'),onclose:function(){ alive=false; },body:h('div',{class:'bform delpg'},
    se.email?h('p',{class:'delml',text:se.email}):null,
    h('p',{text:T('Σβήνονται από τον λογαριασμό: ψάρια, έξοδοι, σημεία, εξοπλισμός, φωτογραφίες, αντίγραφα.','Deleted from the account: catches, trips, spots, tackle, photos, backups.')}),
    h('p',{text:T('Επίσης: αναρτήσεις, σχόλια, μηνύματα, φίλοι, επαφή ασφαλείας, όσα έστειλες για την πρόγνωση.','Also: posts, comments, messages, friends, safety contact, what you sent for the forecast.')}),
    h('p',null,h('b',{text:T('Γίνεται αμέσως και δεν γυρίζει πίσω. ','It happens at once and cannot be undone. ')}),T('Στο κινητό αυτό δεν σβήνεται τίποτα.','Nothing is deleted from this phone.')),
    h('button',{class:'btn full',type:'button',text:T('Φτιάξε πρώτα αρχείο','Save a file first'),onclick:function(){ backupPage(true); }}),
    h('label',{class:'fld'},h('span',{text:T('Γράψε ','Type ')+word+T(' για επιβεβαίωση',' to confirm')}),inp),h('p',{class:'sub',id:'delh',text:T('Γίνεται και με μικρά γράμματα.','Lower case works too.')}),msg,go,no)}); }
/* εικονίδια γραμμής για τις λίστες του Προφίλ */
var PI={rodkey:'<rect x="8" y="3" width="8" height="18" rx="3"/><circle cx="12" cy="8.5" r="2"/><path d="M10.5 14.5h3M10.5 17h3"/>',/* 1.14.43: δικό του εικονίδιο σε κάθε γραμμή (πριν πέντε γραμμές είχαν το ίδιο συννεφάκι) */
  fcv:'<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 7v3M4.5 11l1.6 1.2M19.5 11l-1.6 1.2"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.300 1 2.200h5.200c0-.900.400-1.700 1-2.200A6 6 0 0 0 12 3z"/>',
  reply:'<path d="M3 5h12v8H8l-5 4z"/><path d="M18 9h3v8l-3-2.500h-6"/>',
  camera:'<path d="M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13.300" r="3.300"/>',
  sounder:'<path d="M4 5h16v10H4z"/><path d="M6 12l3-3 2 2 3-4 4 5"/><path d="M9 19h6M12 15v4"/>',lim:'<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8 12.5c1.3 0 1.3-1.2 2.7-1.2s1.3 1.2 2.6 1.2 1.3-1.2 2.7-1.2"/>',watch:'<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 10v2.5l1.5 1"/>',tackle:'<path d="M4 20L18.5 5.5"/><path d="M18.5 5.5c1.2-1.2 2.5-.4 2.5 1v5"/><circle cx="7.5" cy="16.5" r="2.2"/>',boat:'<path d="M3 15h18l-2.5 4.5h-13z"/><path d="M7 15V9h7l3 6"/><path d="M10 9V5"/>',
  spots:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',gear:'<path d="M3 7h18M3 12h18M3 17h18M7 4v16M12 4v16M17 4v16"/>',
  people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',community:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  guide:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  scen:'<path d="M6 3h12v18l-6-4.5L6 21z"/><path d="M9.5 8h5M9.5 11h5"/>',
  type:'<path d="M3 17c2.2 0 2.2-1.5 4.5-1.5S9.8 17 12 17s2.2-1.5 4.5-1.5S19 17 21 17"/><path d="M12 3v10M8 7l4-4 4 4"/>',lang:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  units:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',safety:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  ai:'<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',cloud:'<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 18z"/>',
  voice:'<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',backup:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',hist:'<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',stats:'<path d="M5 20V10M12 20V4M19 20v-7"/>',night:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17.2v.3"/>',
  invite:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M19 8v6M16 11h6"/>',phone:'<path d="M6.6 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.1 6.1l1.3-2 4 1.5v3a2 2 0 0 0-2 2A16.5 16.5 0 0 1 4.6 5.5a2 2 0 0 0 2-2z"/>',
  flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',theme:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.3"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h.01M12 9.5h.01M16 9.5h.01" stroke-width="2.6"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/>',block:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',fish:'<path d="M3 12c3-4.5 9-6 14-2l4-3v10l-4-3c-5 4-11 2.5-14-2z"/><circle cx="8" cy="11" r=".8"/>'};
var PIMG={tackle:'../img/tk3/k-set.webp',boat:'../img/ui/boat.webp',watch:'../img/ui/watch.webp',sounder:'../img/ui/sounder.webp',community:'../img/ui/community.webp',people:'../img/ui/people.webp',invite:'../img/ui/invite.webp'}; /* screens-look 4/12 (δοκιμή): εικόνες 3D στο στυλ του Εξοπλισμού */
function pic(k){ if(PIMG[k]) return h('span',{class:'ic pic img'},h('img',{src:PIMG[k],alt:'',loading:'lazy',decoding:'async'})); return h('span',{class:'ic pic',html:k==='type'&&B.profBadge?B.profBadge(B.prof()):'<svg viewBox="0 0 24 24" aria-hidden="true">'+(PI[k]||'')+'</svg>'}); }
function row(k,title,sub,href,fn){ var a=h(href?'a':'button',{class:'li',href:href||null,type:href?null:'button',onclick:fn||null},pic(k),h('span',{class:'tx'},h('b',{text:title}),sub?h('small',{text:sub}):null),B.icon('chev')); return a; }
function group(title,rows){ return h('div',{class:'pgrp'},title?h('h3',{class:'listh',text:title}):null,h('div',{class:'list'},rows.filter(Boolean))); }
var tab=ls.get('alkyon-v4-ptab','mine');
/* κεφαλίδα: όνομα, συγχρονισμός, η χρονιά σου */
function head(s){ var st=C().state(), nm=s?((s.name||'').trim()||s.email||''):'', y=String(new Date().getFullYear());
  var bs=B.store.raw('bites').filter(function(b){ return !b.deleted&&!b.miss&&!b.gear&&(b.date||'').slice(0,4)===y&&!B.pest(b); }), tr=B.store.raw('trips').filter(function(t){ return !t.deleted&&(t.date||'').slice(0,4)===y; });
  var n=bs.reduce(function(a,b){ return a+Math.max(1,Math.floor(+b.cnt)||1); },0), best=null, pl={}; var sps=B.store.raw('spots').filter(function(x){ return !x.deleted&&typeof x.lat==='number'; });
  function nearSpot(b){ if(typeof b.lat!=='number'||!sps.length) return ''; var bn='', bd=1500; sps.forEach(function(x){ var dy=(x.lat-b.lat)*111320, dx=(x.lon-b.lon)*111320*Math.cos(b.lat*Math.PI/180), d=Math.sqrt(dx*dx+dy*dy); if(d<bd){ bd=d; bn=x.name||''; } }); return bn; }
  bs.forEach(function(b){ if(+b.kg>0&&(!best||+b.kg>+best.kg)) best=b; var pn=(b.place||'').trim()||nearSpot(b); if(pn) pl[pn]=(pl[pn]||0)+Math.max(1,Math.floor(+b.cnt)||1); });
  var top=Object.keys(pl).sort(function(a,b){ return pl[b]-pl[a]; })[0];
  var cls=!s?'off':st.err?'bad':(st.t&&Date.now()-st.t<86400000)?'ok':'warn', stx=!s?(function(){ var nn=0; try{ nn=B.store.raw('bites').filter(function(b){ return !b.deleted; }).length+B.store.raw('trips').filter(function(t){ return !t.deleted; }).length; }catch(e){} return nn>=3?T('Χωρίς λογαριασμό · '+nn+' ψάρια και έξοδοι μόνο σε αυτό το κινητό. Πάτα για να μη χαθούν.','No account · '+nn+' catches and trips on this phone only. Tap so they are never lost.'):T('Χωρίς λογαριασμό · μόνο σε αυτό το κινητό','No account · this phone only'); })():st.err?T('Πρόβλημα συγχρονισμού','Sync problem'):st.t?T('Συγχρονίστηκε ','Synced ')+new Date(st.t).toLocaleString(EN?'en-GB':'el-GR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):T('Δεν έχει συγχρονιστεί ακόμα','Not synced yet');
  /* m-profile-acc: όσα δεν ανέβηκαν, με λέξεις και όχι μόνο χρώμα (όχι όσο συγχρονίζει) */
  var pn=s&&C().pending&&!/…$/.test(st.msg||'')?C().pending():0; if(pn){ if(!st.err) cls='warn'; stx=(st.err?stx+' · ':'')+(pn===1?T('1 καταχώριση δεν ανέβηκε ακόμα','1 entry not uploaded yet'):pn+T(' καταχωρίσεις δεν ανέβηκαν ακόμα',' entries not uploaded yet')); }
  var c=h('section',{class:'card phead'+(pn?' pend':'')});
  c.append(h('button',{type:'button',class:'phid','aria-label':T('Λογαριασμός και συγχρονισμός','Account and sync'),onclick:function(){ tab='acc'; ls.set('alkyon-v4-ptab',tab); draw(); setTimeout(function(){ var t=document.querySelector('.bseg,.seg'); if(t&&t.scrollIntoView) t.scrollIntoView({behavior:'smooth',block:'start'}); },60); }},(function(){ var av=h('span',{class:'av avtap',role:'button',tabindex:'0','aria-label':T('Φωτογραφία προφίλ','Profile photo')}), u=s&&B.commAvatar?B.commAvatar():''; if(u) av.append(h('img',{src:u,alt:''})); else av.textContent=(nm||'?').charAt(0).toUpperCase();
    /* forms-1202 (Dinos 2/12/2026): πάτημα στον κύκλο = φωτογραφία προφίλ (κάμερα ή συλλογή, ή αφαίρεση)· το υπόλοιπο της γραμμής ανοίγει τον Λογαριασμό όπως πριν */
    var go=function(ev){ ev.preventDefault(); ev.stopPropagation(); avSheet(s); }; av.addEventListener('click',go); av.addEventListener('keydown',function(ev){ if(ev.key==='Enter'||ev.key===' ') go(ev); });
    if(s&&!B.commAvatar&&ls.get('alkyon-comm-avatar','')&&B.loadScripts) B.loadScripts(['community-view.js']).then(function(){ if(root&&B.commAvatar&&B.commAvatar()) draw(); }).catch(function(){});
    return av; })(),h('span',{class:'tx'},h('b',{text:nm||T('Σύνδεση ή εγγραφή','Sign in or sign up')}),h('small',null,h('i',{class:'sdot '+cls}),stx)),(tab==='acc'||nm)?null:B.icon('chev'))); /* 1.9.8: συνδεδεμένος → χωρίς βελάκι (υπάρχει ήδη η καρτέλα «Λογαριασμός» από κάτω)· v31z545: το βελάκι ανοίγει τον Λογαριασμό· όταν είσαι ήδη εκεί, δεν φαίνεται */
  /* 1.14.32: τα στατιστικά της χρονιάς έφυγαν από εδώ (είναι στο Ημερολόγιο › Στατιστικά), για να φαίνονται αμέσως οι καρτέλες του προφίλ */
  return c; }
/* forms-1202: φωτογραφία προφίλ από το Προφίλ (ίδια αποθήκευση με την Κοινότητα: community_profiles.avatar, 320×320 JPEG) */
function avSheet(s){ if(!s){ B.toast(T('Για φωτογραφία προφίλ χρειάζεται λογαριασμός.','A profile photo needs an account.')); tab='acc'; ls.set('alkyon-v4-ptab',tab); draw(); return; }
  (B.commAvatarPick?Promise.resolve():B.loadScripts(['community-view.js'])).then(function(){ var has=!!(B.commAvatar&&B.commAvatar()), sh;
    sh=B.sheet({title:T('Φωτογραφία προφίλ','Profile photo'),body:h('div',{class:'bform avsh'},
      h('p',{class:'sub',text:T('Τη βλέπουν οι φίλοι σου και όσοι βλέπουν τις αναρτήσεις σου στην Κοινότητα. Στο κινητό διαλέγεις κάμερα ή συλλογή.','Your friends see it, and so does anyone who sees your Community posts. On the phone you choose camera or gallery.')}),
      h('button',{class:'btn pri full',type:'button',text:has?T('Άλλαξε φωτογραφία','Change photo'):T('Βάλε φωτογραφία','Add photo'),onclick:function(){ sh.close(true); B.commAvatarPick(); }}),
      has&&B.commAvatarRemove?h('button',{class:'btn full del',type:'button',text:T('Αφαίρεση φωτογραφίας','Remove photo'),onclick:function(){ sh.close(true); B.commAvatarRemove(); }}):null)}); })
  .catch(function(){ B.toast(T('Δεν φορτώθηκε. Έλεγξε τη σύνδεση.','Did not load. Check the connection.')); }); }
function draw(){
  if(!root) return;
  var s=C().session(), page=h('div',{class:'page'+(quiet?' quiet':'')}), y=window.scrollY;
  page.append(h('div',{class:'top'},h('h1',{class:'lt',text:T('Προφίλ','Profile')})));
  page.append(head(s));
  /* 1.4.0: χωρίς λογαριασμό και με 3+ ψάρια ή εξόδους: μικρή υπενθύμιση, μέχρι να την κλείσεις */
  if(false&&!s&&tab!=='acc'&&!ls.get('alkyon-v4-acctip',0)){ /* 1.6.1: το μήνυμα μπήκε στην πάνω κάρτα (πριν υπήρχαν δύο κάρτες για λογαριασμό) */ var nn=0; try{ nn=B.store.raw('bites').filter(function(b){ return !b.deleted; }).length+B.store.raw('trips').filter(function(t){ return !t.deleted; }).length; }catch(e){}
    if(nn>=3){ var tip=h('section',{class:'card acctip'},h('p',{text:T('Έχεις '+nn+' ψάρια και εξόδους μόνο σε αυτό το κινητό. Με δωρεάν λογαριασμό δεν χάνονται.','You have '+nn+' catches and trips on this phone only. With a free account they are never lost.')}),
      h('div',{class:'inrow'},B.accountBtn?B.accountBtn(null,T('Δημιουργία λογαριασμού','Create account')):null,h('button',{class:'btn',type:'button',text:T('Όχι, ευχαριστώ','No thanks'),onclick:function(){ ls.set('alkyon-v4-acctip',Date.now()); tip.remove(); }})));
      page.append(tip); } }
  /* profile-tabs (1.14.146, Dinos 6/12): οι καρτέλες μένουν σταθερές πάνω όσο κυλάς (sticky), για αλλαγή ενότητας χωρίς να ανέβεις.
     Όταν αλλάζεις καρτέλα αφού έχεις κυλήσει, η νέα ενότητα αρχίζει ακριβώς κάτω από τις καρτέλες. */
  var ptab=B.seg([['mine',T('Τα δικά μου','My stuff')],['set',T('Ρυθμίσεις','Settings')],['acc',T('Λογαριασμός','Account')]],tab,function(v){ tab=v; ls.set('alkyon-v4-ptab',v); ptJump=true; draw(); },T('Ενότητα προφίλ','Profile section'));
  ptab.classList.add('ptabs'); page.append(ptab);
  /* ptabs-cover (1.14.178): «stuck» όταν οι καρτέλες έχουν φτάσει στο πάνω όριο (τότε μόνο μπαίνει το αδιαφανές κάλυμμα, app.css) */
  (function(){ var raf=0; function chk(){ raf=0; if(!ptab.isConnected){ window.removeEventListener('scroll',on); return; } var t=parseFloat(getComputedStyle(ptab).top)||0; ptab.classList.toggle('stuck',window.scrollY>0&&ptab.getBoundingClientRect().top<=t+0.5); }
    function on(){ if(!raf) raf=requestAnimationFrame(chk); } window.addEventListener('scroll',on,{passive:true}); requestAnimationFrame(chk); })();
  if(tab==='set'){ settingsTab(page); helpGroup(page); } else if(tab==='acc') accountTab(page,s); else mineTab(page); /* 1.14.34: η Βοήθεια μία φορά, στο τέλος των Ρυθμίσεων */
  var EL=window.AlkyonErrLog, ne=EL?EL.get().filter(function(e){ return !e.v||e.v===window.ALKYON_VERSION; }).length:0; /* 1.4.1: μόνο της τωρινής έκδοσης */
  /* 1.14.35: η έκδοση φαίνεται ήδη στο «Σχετικά»· εδώ μόνο η αναφορά σφαλμάτων, αν υπάρχει */
  if(ne) page.append(h('p',{class:'foot'},'',
    '',ne?h('button',{type:'button',class:'linkbtn errlk',text:T('Αναφορά σφαλμάτων','Error report')+' ('+ne+')',onclick:function(){ location.hash='#check'; }}):''));
  root.replaceChildren(page); if(y) try{ window.scrollTo(0,y); }catch(e){}
  if(ptJump){ ptJump=false; try{ var st=parseFloat(getComputedStyle(ptab).top)||0, sp=document.createElement('i'); ptab.before(sp); var r=sp.getBoundingClientRect().top; sp.remove(); if(r<st) window.scrollTo(0,Math.max(0,window.scrollY+r-st)); }catch(e){} }
}
var ptJump=false;
/* αναφορά σφαλμάτων: τι κόλλησε στο κινητό, για να σταλεί και να διορθωθεί */
function errSheet(){ var EL=window.AlkyonErrLog, a=EL?EL.get():[], sh;
  function txt(){ return 'Alkyon '+(window.ALKYON_VERSION||'')+' · '+navigator.userAgent+'\n'+a.map(function(e){ return new Date(e.t).toISOString().slice(0,16).replace('T',' ')+' '+(e.v||'')+' '+(e.p||'')+'\n  '+e.m+(e.n>1?' (x'+e.n+')':'')+(e.w?'\n  @ '+e.w:''); }).join('\n'); }
  var list=h('div',{class:'errl'},a.slice().reverse().map(function(e){ return h('div',{class:'erri'},h('small',{text:new Date(e.t).toLocaleString(EN?'en-GB':'el-GR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+(e.n>1?' · ×'+e.n:'')+(e.p?' · '+e.p:'')}),h('code',{text:e.m}),e.w?h('small',{class:'erw',text:e.w}):''); }));
  var send=h('button',{type:'button',class:'btn pri full',text:navigator.share?T('Αποστολή','Send'):T('Αντιγραφή','Copy'),onclick:function(){ var t=txt();
    if(navigator.share) navigator.share({title:'Alkyon errors',text:t}).catch(function(){});
    else if(navigator.clipboard) navigator.clipboard.writeText(t).then(function(){ B.toast(T('Αντιγράφηκε.','Copied.')); },function(){ B.toast(T('Δεν αντιγράφηκε.','Could not copy.')); }); }});
  var clr=h('button',{type:'button',class:'btn full',text:T('Καθάρισμα','Clear'),onclick:function(){ EL.clear(); sh.close(); draw(); }});
  sh=B.sheet({title:T('Αναφορά σφαλμάτων','Error report'),body:h('div',{class:'bform'},h('p',{class:'sub',text:T('Σφάλματα που έγιναν σε αυτό το κινητό. Στείλ’ τα για να διορθωθούν. Δεν περιέχουν ψάρια, σημεία ή στοιχεία λογαριασμού.','Errors that happened on this phone. Send them so they can be fixed. They contain no catches, spots or account details.')}),list,send,clr)}); }
function mineTab(page){
  var n=B.store.raw('tackle').filter(function(x){ return !x.deleted; }).length;
  var bt=ls.get('alkyon-boat',null), bn=bt&&bt.boat&&bt.boat.name;
  /* 1.12.14: ο Οδηγός πρώτος (είναι από τα μεγάλα κομμάτια της εφαρμογής)· η εισαγωγή δεδομένων πήγε στον Λογαριασμό › Δεδομένα */
  /* 1.14.35: ο Οδηγός πήγε στο Ημερολόγιο (📖), στη λεπτομέρεια ψαριού, στον χάρτη και στη Βοήθεια */
  page.append(group(T('Εξοπλισμός και συσκευές','Gear and devices'),[
    row('tackle',T('Εξοπλισμός','Tackle'),n?n+' '+(n===1?T('κομμάτι','item'):T('κομμάτια','items')):T('Καλάμια, μουλινέ, τεχνητά, ψαροντούφεκα','Rods, reels, lures, spearguns'),'#tackle'),
    /* m-fishctx-boats (20/12/2026): «Σκάφη (N)» → λίστα σκαφών (vessels-view.js)· το ★ ανοίγει το #boat όπως πριν */
    B.vessels&&B.fishCtx?(function(){ var vs=B.vessels.list().filter(function(v){ return v.kind!=='shore'; }), vm=B.vessels.main(), v1=vm&&vm.kind!=='shore'?vm:vs[0], n1=v1?((v1.name||'').trim()||B.fishCtx.label(v1.kind,EN,true)):'';
      return row('boat',B.fishCtx.label('boatsN',EN,false,{n:vs.length}),v1?(v1.main?'★ ':'')+n1+(vs.length>1?' · +'+(vs.length-1):''):T('Σκάφος, φουσκωτό, καγιάκ, float tube','Boat, RIB, kayak, float tube'),null,function(){ B.loadScripts(['vessels-view.js']).then(function(){ B.vesselsView.open(function(){ setTimeout(draw,50); }); }).catch(function(){ location.hash='#boat'; }); }); })()
      :row('boat',T('Σκάφος','Boat'),bn||T('Κινητήρας, συντήρηση, λήξεις, μπαταρίες','Engine, maintenance, expiries, batteries'),'#boat'),
    /* v31z552 */ B.garmin?row('watch',T('Ρολόι (Garmin, Apple Watch, Wear OS)','Watch (Garmin, Apple Watch, Wear OS)'),B.garmin.code()?T('Συνδεδεμένο ✓','Linked ✓'):T('Πρόγνωση, πίεση και καταγραφή ψαριού στο ρολόι','Forecast, pressure and catch logging on the watch'),null,function(){ B.garmin.sheet(); }):null,
    /* rod-key (1.14.213): κουμπί Bluetooth / ένταση = ψάρι σε έξοδο */ B.rodKey?row('rodkey',T('Κουμπί Bluetooth','Bluetooth button'),B.rodKey.on()?T('Ενεργό ✓ · 1× ψάρι, 2× χάθηκε','On ✓ · 1× fish, 2× lost'):T('Ψάρι με ένα πάτημα, χωρίς να πιάσεις το κινητό','Log a fish with one press, phone in your pocket'),null,function(){ B.rodKey.sheet(); }):null,
    B.sounder?row('sounder',T('Βυθόμετρο','Sounder'),B.sounder.summary(),null,function(){ B.sounder.sheet(); }):null].concat(importRows()).filter(Boolean)));
  page.append(group(T('Φίλοι και κοινότητα','Friends and community'),[
    (function(){ var r=row('community',T('Κοινότητα','Community'),T('Ψάρια άλλων ψαράδων, χωρίς θέση','Other anglers’ catches, no locations'),'#community'); /* 1.9.65: «Νέα» */
      if(B.commNewCount) B.commNewCount(function(n){ if(n){ var tx=r.querySelector('.tx b'); if(tx) tx.append(h('span',{class:'cmnew',text:n>=20?'20+':String(n)})); } }); return r; })(),
    row('people',T('Φίλοι','Friends'),T('Κοινά ψάρια και σημεία με φίλους','Share catches and spots with friends'),'#friends'),
    B.commInvite?row('invite',T('Πρόσκληση φίλου','Invite a friend'),T('Στείλε τον σύνδεσμο του Alkyon','Send the Alkyon link'),null,function(){ B.commInvite(); }):null]));
  /* 1.9.19: διαχειριστής: σημειώσεις λιμανιών για έγκριση */
  /* 1.14.33: εργαλεία διαχειριστή σε δική τους ομάδα (κρυφή για τους άλλους), όχι μέσα στους «Φίλους» */
  if(B.cloud&&B.cloud.session&&B.cloud.session()){ var adm=group(T('Διαχείριση','Admin'),[]); adm.hidden=true; page.append(adm); var cg=adm.querySelector('.list'); new MutationObserver(function(){ adm.hidden=!cg.children.length; }).observe(cg,{childList:true}); B.loadScripts(['portnotes.js']).then(function(){ B.portNotes.adminRow(cg,function(n){ return row('community',T('Σημειώσεις λιμανιών για έγκριση','Port notes to review'),n==null?T('Διαχειριστής','Admin'):n?n+T(' σε αναμονή',' waiting'):T('Τίποτα σε αναμονή','Nothing waiting'),null,function(){ B.portNotes.review(); }); }); B.portNotes.isAdmin().then(function(y){ if(!y) return; B.loadScripts(['tackle-suggest.js']).then(function(){ B.tkSuggest.adminRow(cg,function(n){ return row('book',T('Εξοπλισμός για τη βιβλιοθήκη','Tackle for the library'),n==null?T('Διαχειριστής','Admin'):n?n+T(' σε αναμονή',' waiting'):T('Τίποτα σε αναμονή','Nothing waiting'),null,function(){ B.tkSuggest.review(); }); }); }).catch(function(){}); }); /* 1.14.115 βήμα 5 */ B.portNotes.isAdmin().then(function(y){ if(!y) return; var rw=row('chat',T('Μηνύματα χρηστών','User messages'),T('Ό,τι στέλνουν από «Πες μας τη γνώμη σου»','What people send from “Share feedback”'),null,inboxSheet); cg.append(rw); /* admin-conditions (1.14.155): συνθήκες ψαριών όλων των testers (sql/2026-12-06-admin-conditions.sql) */ cg.append(row('guide',T('Συνθήκες ψαριών (όλοι οι testers)','Catch conditions (all testers)'),T('Πίεση, άνεμος, νερό, ρεύμα, φεγγάρι · ενημερώνεται μόνη','Pressure, wind, water, current, moon · updates by itself'),null,function(){ B.loadScripts(['admin-cond.js']).then(function(){ B.adminCond.open(); }).catch(function(){}); }));
      /* 1.14.87 (P1.3a): μετρητής ετοιμότητας για την αξιολόγηση του βαθμού. Μόνο πληροφορία για τον διαχειριστή· δεν ενεργοποιεί τίποτα. */
      try{ var gt=lastGps(); cg.append(row('guide',T('Διάγνωση GPS τελευταίας εξόδου','GPS diagnostic of the last trip'),gpsLine(gt),null,function(){ gpsSheet(lastGps()); })); }catch(e){}
      /* m-sect-rec2 (24/12/2026, «Τομή 2»): κρυφή καταγραφή στιγμάτων για τη νέα Τομή βυθού, μόνο για διαχειριστή (v4/sectrec.js) */ cg.append(row('guide',T('Καταγραφή στιγμάτων Τομής (δοκιμή)','Section fix recorder (test)'),T('Μόνο διαχειριστής · μένει στο κινητό ώσπου να το εξαγάγεις','Admin only · stays on this phone until you export it'),null,function(){ B.loadScripts(['sectgeo.js','sectrack.js','sectrec.js']).then(function(){ B.sectRec.open(); }).catch(function(){ B.toast(T('Δεν φορτώθηκε. Άνοιξέ το μία φορά με σήμα.','It did not load. Open it once with signal.')); }); }));
      try{ var rr=row('guide',T('Ετοιμότητα αξιολόγησης βαθμού','Score evaluation readiness'),T('Φόρτωση…','Loading…'),null,function(){ readySheet(rr._d); }); cg.append(rr);
        C().rest('bite_stats?key=eq.all&select=data,updated_at').then(function(r){ return r.ok?r.json():[]; }).then(function(a){ var d=a&&a[0]&&a[0].data&&a[0].data.ready; rr._d=d?{r:d,at:a[0].updated_at,ses:a[0].data.ses||null}:null; var sm=rr.querySelector('small'); if(sm) sm.textContent=readyLine(d); }).catch(function(){ var sm=rr.querySelector('small'); if(sm) sm.textContent=T('Δεν φορτώθηκε','Could not load'); }); }catch(e){}
      fbUnread().then(function(n){ if(!n) return; var ic=rw.firstElementChild; if(!ic) return; ic.classList.add('hasbadge'); ic.append(h('i',{class:'icbadge','aria-label':n+T(' αδιάβαστα',' unread'),text:n>99?'99+':String(n)})); }); }); }).catch(function(){}); }
}
/* 1.14.32: η Βοήθεια φαίνεται κάτω από όλες τις καρτέλες */
function helpGroup(page){
  page.append(group(T('Βοήθεια','Help'),[
    row('guide',T('Οδηγός','Guide'),T('Είδη, μεγέθη, νόμοι, τεχνικές','Species, sizes, laws, techniques'),'#guide'),
    row('help',T('Πώς δουλεύει','How it works'),T('Όλες οι λειτουργίες με λίγα λόγια','Every feature in a few words'),'#help'),
    row('bulb',T('Αναφορά προβλήματος ή ιδέα','Report a problem or idea'),T('Πρόβλημα, πρόταση ή κάτι που σου άρεσε','A problem, an idea, or something you liked'),null,function(){ feedbackSheet(); }),
    /* 1.14.13 */ (C()&&C().session&&C().session())?(function(){ var rw=row('reply',T('Μηνύματα με την Alkyon','Messages with Alkyon'),T('Οι απαντήσεις μας στα μηνύματά σου','Our replies to your messages'),null,function(){ msgThread({uid:C().session().uid,admin:false,onclose:function(){ draw(); }}); });
      msgUnread().then(function(n){ if(!n) return; var ic=rw.firstElementChild; if(!ic) return; ic.classList.add('hasbadge'); ic.append(h('i',{class:'icbadge','aria-label':n+T(' νέα',' new'),text:String(n)})); }); return rw; })():null,
    row('mail',T('Επικοινωνία','Contact'),'info@alkyonfishing.com','mailto:info@alkyonfishing.com?subject='+encodeURIComponent('Alkyon '+(window.ALKYON_VERSION||''))), /* 1.9.24 */
    row('safety',T('Έλεγχος συστήματος','System check'),T('Δουλεύουν όλα; Καιρός, δορυφόρος, ειδοποιήσεις, αντίγραφο','Is everything working? Weather, satellite, alerts, backup'),'#check'),
    row('info',T('Σχετικά','About'),'Alkyon '+(window.ALKYON_VERSION||'')+' · '+T('Απόρρητο, όροι','Privacy, terms'),null,aboutSheet)]));
}
/* 1.12.14: εξωτερικές σελίδες (απόρρητο, όροι): στην εφαρμογή Android ανοίγουν σε καρτέλα του browser, για να μη χάνεται η εφαρμογή */
var SITE='https://alkyonfishing.com/';
function openExt(path){ var u=SITE+path; try{ if(window.AKN&&window.AKN.openExternal){ window.AKN.openExternal(u); return; } }catch(e){} var w=window.open(u,'_blank','noopener'); if(!w) location.href=u; }
/* wx-proxy-app (1.14.190, Κ5.1, Dinos 16:39 «και τα 2»): «Πηγές δεδομένων» με τους παρόχους του Open-Meteo (open-meteo.com/en/licence) και την άδεια */
function srcSheet(){ var L=function(t,u){ return h('a',{href:u,target:'_blank',rel:'noopener',text:t,onclick:function(e){ if(window.AKN&&window.AKN.openExternal){ e.preventDefault(); try{ window.AKN.openExternal(u); }catch(x){} } }}); };
  var body=h('div',{class:'bform about srcs'},
    h('p',null,L('Weather data by Open-Meteo.com','https://open-meteo.com/'),T(' · άδεια ',' · licence '),L('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),T(' (','(')+T('όροι','terms')+': ',L('open-meteo.com/en/licence','https://open-meteo.com/en/licence'),')'),
    h('p',{class:'sub',text:T('Οι προγνώσεις του Open-Meteo προέρχονται από τα μοντέλα των: ECMWF, Deutscher Wetterdienst (DWD), Météo-France, NOAA NCEP, MET Norway, KNMI, DMI, UK Met Office, ItaliaMeteo-ARPAE, MeteoSwiss, Canadian Meteorological Centre, JMA, CMA, Bureau of Meteorology. Κύμα και θάλασσα: ECMWF, DWD, Météo-France, NOAA, Copernicus Marine Service. Ιστορικά δεδομένα: Copernicus Climate Change Service (ERA5). Αναζήτηση τόπου: GeoNames.','Open-Meteo forecasts come from the models of: ECMWF, Deutscher Wetterdienst (DWD), Météo-France, NOAA NCEP, MET Norway, KNMI, DMI, UK Met Office, ItaliaMeteo-ARPAE, MeteoSwiss, Canadian Meteorological Centre, JMA, CMA, Bureau of Meteorology. Waves and sea: ECMWF, DWD, Météo-France, NOAA, Copernicus Marine Service. Historical data: Copernicus Climate Change Service (ERA5). Place search: GeoNames.')}),
    h('p',{class:'sub',text:T('Αλλαγές: το Alkyon συνδυάζει και επεξεργάζεται τα δεδομένα (π.χ. Δείκτης, Καλύτερα σημεία, στρογγυλεμένες θέσεις, κοινή μνήμη στον server μας)· δεν είναι επίσημη πρόγνωση.','Changes: Alkyon combines and processes the data (e.g. Index, Best spots, rounded positions, a shared cache on our server); it is not an official forecast.')}),
    h('p',{class:'sub',text:T('Επίσης: OpenStreetMap (ODbL), OpenSeaMap, EMODnet Bathymetry, GEBCO, Copernicus Marine, EUMETSAT, ProtectedSeas, Τμήμα Μετεωρολογίας Κύπρου (ραντάρ), Τμήμα Αλιείας και Θαλάσσιων Ερευνών. Βάθος από δορυφόρο (Κύπρος): Copernicus Sentinel-2 (ESA) και NASA ICESat-2 ATL24. Δορυφορικά πλακίδια: NASA GIBS / EOSDIS (VIIRS NOAA-20, GHRSST MUR — JPL, NASA MEaSUREs). Τύπος βυθού: EMODnet Seabed Habitats (ΤΑΘΕ Κύπρου · λιβάδια θαλάσσιων φυτών Ελλάδας, Panayotidis κ.ά., ΕΛΚΕΘΕ 2022, doi:10.17882/87740 · EUSeaMap 2025), CC-BY 4.0.','Also: OpenStreetMap (ODbL), OpenSeaMap, EMODnet Bathymetry, GEBCO, Copernicus Marine, EUMETSAT, ProtectedSeas, Cyprus Department of Meteorology (radar), Department of Fisheries and Marine Research. Satellite-derived depth (Cyprus): Copernicus Sentinel-2 (ESA) and NASA ICESat-2 ATL24. Satellite tiles: NASA GIBS / EOSDIS (VIIRS NOAA-20, GHRSST MUR — JPL, NASA MEaSUREs). Seabed type: EMODnet Seabed Habitats (DFMR Cyprus · Seagrass Meadows in the Greek Seas, Panayotidis et al., HCMR 2022, doi:10.17882/87740 · EUSeaMap 2025), CC-BY 4.0.')}));
  /* m-dls-public (15/12): ΤΚΧ (CC BY 4.0, το λεκτικό που ζήτησαν + οι αλλαγές μας) και ProtectedSeas (CC BY 4.0, Κ1.145)· δουλεύει χωρίς σήμα (σταθερό κείμενο) */
  body.append(h('h3',{class:'h3',text:T('Κύπρος: Τμήμα Κτηματολογίου και Χωρομετρίας','Cyprus: Department of Lands and Surveys')}),
    h('p',null,B.dlsAttr?B.dlsAttr():'',' ',L(T('Άδεια CC BY 4.0','CC BY 4.0 licence'),'https://creativecommons.org/licenses/by/4.0/')),
    h('p',{class:'sub',text:T('Τι χρησιμοποιούμε: θαλάσσια τοπωνύμια, ισοβαθείς (βάθη), βράχοι/ξέρες και χωρικοί περιορισμοί αλιείας της Γεωπύλης.','What we use: sea place names, depth contours, rocks/shoals and spatial fishery restrictions from the Geoportal.')}),
    h('p',{class:'sub',text:B.dlsMods?B.dlsMods():''}),
    h('h3',{class:'h3',text:'ProtectedSeas'}),
    h('p',{class:'sub',text:T('Περιοχές προστασίας: ProtectedSeas Navigator (protectedseas.net), άδεια CC BY 4.0. Πληροφορία, όχι νομική βεβαίωση· ισχύει η επίσημη νομοθεσία.','Protected areas: ProtectedSeas Navigator (protectedseas.net), CC BY 4.0 licence. Information, not legal confirmation; the official law applies.')}));
  B.sheet({title:T('Πηγές δεδομένων','Data sources'),body:body}); }
var updBusy=false;
/* m-update-check (Μ13.07): το αποτέλεσμα γράφεται ΚΑΙ πάνω στη γραμμή (μένει), όχι μόνο σε περαστικό μήνυμα· όσο τρέχει ο έλεγχος η γραμμή είναι aria-busy */
function updNow(ev){ if(updBusy||!B.updCheck) return; updBusy=true; var li=ev&&ev.currentTarget, sm=li&&li.querySelector?li.querySelector('small'):null, V=window.ALKYON_VERSION||'';
  var say=function(t,toast){ if(sm) sm.textContent=t; if(li&&li.removeAttribute) li.removeAttribute('aria-busy'); if(toast!==false) B.toast(typeof toast==='string'?toast:t,6000); };
  if(sm) sm.textContent=T('Γίνεται έλεγχος…','Checking…'); if(li&&li.setAttribute) li.setAttribute('aria-busy','true');
  var nat=!!(window.AKN&&window.AKN.site), hm=function(){ var d=new Date(); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); };
  B.updCheck().then(function(r){ updBusy=false;
    if(r==='bar'){ say(T('Υπάρχει νέα έκδοση','A new version is available'),false); if(li&&li.isConnected) B.closeSheet(); /* μόνο αν είναι ακόμα ανοιχτό το «Σχετικά»: δεν κλείνουμε άλλο φύλλο που άνοιξε στο μεταξύ */ B.toast(nat?T('Υπάρχει νέα έκδοση. Πάτα «Ενημέρωση» κάτω.','A new version is available. Tap “Update” below.'):T('Υπάρχει νέα έκδοση. Πάτα «Ανανέωση» κάτω.','A new version is available. Tap “Update” below.'),7000); try{ var ub=document.querySelector('.updbar .btn'); if(ub) ub.focus(); }catch(e){} }
    else if(r==='updating') say(T('Η ενημέρωση κατεβαίνει ήδη από το Google Play.','The update is already downloading from Google Play.'));
    else if(r==='latest'){ var play=!!(B.updCheck.viaPlay&&B.updCheck.viaPlay()), at=hm(); /* «Google Play» μόνο όταν απάντησε το ίδιο το Play· στη γραμμή το σύντομο, στο μήνυμα το πλήρες */
      if(play) say(T('Καμία νεότερη στο Google Play · ','Nothing newer on Google Play · ')+V+' · '+at,T('Το Google Play δεν έχει νεότερη έκδοση για σένα · έχεις την ','Google Play has no newer version for you · you have ')+V+T(' · έλεγχος ',' · checked ')+at);
      else say(T('Έχεις την τελευταία έκδοση · ','You have the latest version · ')+V+T(' · έλεγχος ',' · checked ')+at); }
    else if(r==='offline') say(T('Χωρίς σύνδεση: ο έλεγχος δεν έγινε.','No connection: couldn’t check.'));
    else if(r==='trip') say(T('Σε έξοδο δεν γίνεται έλεγχος για ενημέρωση. Δοκίμασε όταν τελειώσει η έξοδος.','No update check during a trip. Try when the trip ends.'));
    else say(T('Ο έλεγχος δεν ολοκληρώθηκε. Δοκίμασε ξανά σε λίγο.','The check did not finish. Try again shortly.')); },function(){ updBusy=false; say(T('Ο έλεγχος δεν ολοκληρώθηκε. Δοκίμασε ξανά σε λίγο.','The check did not finish. Try again shortly.')); }); }
function aboutSheet(){ var body=h('div',{class:'bform about'},
    h('div',{class:'abhd'},h('img',{src:'../icon-192.png',alt:'',width:56,height:56}),h('div',null,h('b',{text:'Alkyon'}),h('small',{text:T('Έκδοση ','Version ')+(window.ALKYON_VERSION||'')}))),
    h('p',{class:'sub',text:T('Πρόγνωση, χάρτης και ημερολόγιο για ψάρεμα στη θάλασσα. Οι προγνώσεις είναι εκτιμήσεις μοντέλων: η ευθύνη για την ασφάλεια και για τους κανονισμούς είναι πάντα του ψαρά.','Forecast, map and logbook for sea fishing. Forecasts are model estimates: safety and the fishing rules are always the angler’s responsibility.')}),
    h('div',{class:'list'},
      row('info',T('Πολιτική απορρήτου','Privacy policy'),T('Τι κρατάμε και γιατί','What we keep and why'),null,function(){ openExt('privacy'); }),
      row('guide',T('Όροι χρήσης','Terms of use'),T('Κανόνες χρήσης και Κοινότητας','Rules for using the app and the Community'),null,function(){ openExt('terms'); }),
      row('cloud',T('Πηγές δεδομένων','Data sources'),T('Καιρός, θάλασσα, χάρτες και άδειες','Weather, sea, maps and licences'),null,srcSheet),
      /* m-update-check (Μ13.07): έλεγχος τώρα, χωρίς να περιμένεις τη μπάρα «Νέα έκδοση» */
      B.updCheck?row('backup',T('Έλεγχος για ενημέρωση','Check for update'),T('Έχεις την ','You have ')+(window.ALKYON_VERSION||''),null,updNow):null,
      row('block',T('Διαγραφή λογαριασμού','Delete account'),T('Από τον Λογαριασμό ή με email','From Account or by email'),null,function(){ B.closeSheet(); tab='acc'; ls.set('alkyon-v4-ptab',tab); draw(); }),
      ),h('p',{class:'foot',text:T('Δεδομένα: ','Data: ')+'Open-Meteo · OpenStreetMap · OpenSeaMap · EMODnet · GEBCO · ProtectedSeas · Copernicus · '+T('Τμήμα Αλιείας και Θαλάσσιων Ερευνών','Department of Fisheries and Marine Research')}));
  B.sheet({title:T('Σχετικά','About'),body:body}); }
/* 1.12.14: «Πες μας τη γνώμη σου» · small-1203 (5/12/2026): «Αναφορά προβλήματος ή ιδέα», ανοίγει και από τον «Έλεγχο συστήματος»
   (o.topic='bug') και επισυνάπτει, αν το θέλει ο χρήστης, τα τελευταία έως 10 σφάλματα της συσκευής (ώρα, έκδοση, σελίδα, μήνυμα· όχι θέση ή ψάρια). */
function recentErrs(){ var EL=window.AlkyonErrLog, a=[]; try{ a=EL?EL.get():[]; }catch(e){ a=[]; }
  return (a||[]).slice(-10).reverse().map(function(e){ return {t:e.t?new Date(e.t).toISOString().slice(0,16).replace('T',' ')+' UTC':'',v:e.v||'',p:e.p||'',w:e.w||'',m:String(e.m||'').slice(0,300),n:e.n||1}; }).filter(function(e){ return e.m; }); }
function errLine(e){ return e.t+(e.v?' · '+e.v:'')+(e.p?' · '+e.p:'')+(e.n>1?' · ×'+e.n:'')+' · '+e.m+(e.w?' ('+e.w+')':''); }
B.feedbackErrs=recentErrs; B.feedbackErrLine=errLine;
function feedbackSheet(o){ o=o||{}; var sh, s=C()&&C().session&&C().session(), topic=o.topic||'idea', msg=h('p',{class:'sub',role:'status'});
  var errs=recentErrs(), att=h('input',{type:'checkbox',checked:!!(o.attach&&errs.length)});
  var attBox=errs.length?h('div',{class:'fbatt'},h('label',{class:'tg'},att,h('span',{text:T('Επισύναψη των τελευταίων σφαλμάτων (','Attach the latest errors (')+errs.length+')'})),
    h('details',{class:'fbattd'},h('summary',{text:T('Τι θα σταλεί','What will be sent')}),h('div',{class:'errl'},errs.map(function(e){ return h('code',{class:'erri',text:errLine(e)}); })))):null;
  var ta=h('textarea',{rows:'5',maxlength:'4000',placeholder:T('Γράψε εδώ…','Write here…'),'aria-label':T('Μήνυμα','Message')});
  var em=h('input',{type:'email',autocomplete:'email',placeholder:T('Email για απάντηση (προαιρετικό)','Email for a reply (optional)'),value:s&&s.email||''});
  var seg=B.seg([['idea',T('Ιδέα','Idea')],['bug',T('Πρόβλημα','Problem')],['like',T('Μου αρέσει','I like it')]],topic,function(v){ topic=v; },T('Θέμα','Topic'));
  var go=h('button',{class:'btn pri full',type:'button',text:T('Αποστολή','Send'),onclick:function(){ var t=ta.value.trim(); if(t.length<3){ msg.textContent=T('Γράψε λίγα λόγια πρώτα.','Write a few words first.'); ta.focus(); return; }
    if(!window.AlkyonErr||!window.AlkyonErr.feedback){ location.href='mailto:info@alkyonfishing.com?subject='+encodeURIComponent('Alkyon '+(window.ALKYON_VERSION||''))+'&body='+encodeURIComponent(t); return; }
    go.disabled=true; msg.textContent=T('Αποστολή…','Sending…');
    window.AlkyonErr.feedback(t,em.value.trim(),topic,att.checked?errs.map(errLine):null).then(function(){ sh.close(); B.toast(T('Ευχαριστούμε! Το μήνυμα στάλθηκε.','Thank you! Your message was sent.'),5000); })
      .catch(function(e){ go.disabled=false; var why=String(e&&e.message||''), off=navigator.onLine===false, code=(/HTTP \d+/.exec(why)||[''])[0];
        /* 1.14.70: λέει τον λόγο και δίνει κουμπί email με το μήνυμα έτοιμο, για να μη χαθεί */
        msg.textContent=off?T('Δεν στάλθηκε: δεν υπάρχει σύνδεση.','Not sent: no connection.'):code?T('Δεν στάλθηκε (','Not sent (')+code+T('). Στείλ’ το με email.','). Send it by email.'):T('Δεν στάλθηκε: ο server δεν απάντησε. Δοκίμασε ξανά ή στείλ’ το με email.','Not sent: the server did not answer. Try again or send it by email.');
        if(!ml.isConnected) go.after(ml); }); }});
  var ml=h('button',{class:'btn full',type:'button',text:T('Αποστολή με email','Send by email'),onclick:function(){ location.href='mailto:info@alkyonfishing.com?subject='+encodeURIComponent('Alkyon '+(window.ALKYON_VERSION||''))+'&body='+encodeURIComponent(ta.value.trim()); }});
  sh=B.sheet({title:T('Αναφορά προβλήματος ή ιδέα','Report a problem or idea'),body:h('div',{class:'bform'},seg,ta,em,attBox,
    h('p',{class:'foot',text:T('Μαζί με το μήνυμα στέλνονται η έκδοση, η σελίδα και ο τύπος του κινητού. Όχι θέση, ψάρια ή σημεία.','The app version, the page and the phone type are sent with your message. No location, catches or spots.')}),msg,go)}); }
B.feedbackSheet=feedbackSheet;
/* 1.13.8: μόνο για διαχειριστές: τα μηνύματα «Πες μας τη γνώμη σου» (πολιτική ae_admin_read_feedback) */
/* 1.14.1: αδιάβαστα: ό,τι ήρθε μετά το τελευταίο άνοιγμα της λίστας (σε αυτή τη συσκευή) */
var FBR='alkyon-fb-read';
/* 1.14.13: διαχειριστής: συζητήσεις με απαντήσεις χρηστών (πάνω από τα μηνύματα «Πες μας τη γνώμη σου»)
   admin-inbox (1.14.135): ΟΛΕΣ οι συζητήσεις, και όσες δεν έχουν ακόμα απάντηση από την Alkyon (πριν φαίνονταν μόνο όσες είχαν, οπότε
   ένα νέο μήνυμα χρήστη μετρούσε στο «2» αλλά δεν εμφανιζόταν). Πρώτα όσες έχουν αδιάβαστα, μετά οι νεότερες. Γράφει στο δικό της
   κουτί (box), ώστε η σειρά φόρτωσης με τα feedback να μη σβήνει τίποτα. Όταν κλείσει μια συζήτηση, η λίστα ξαναφορτώνεται (onclose). */
function convsOf(a){ var by={}, order=[]; (a||[]).forEach(function(m){ var c=by[m.user_id]; if(!c){ c=by[m.user_id]={uid:m.user_id,last:m,unread:0,name:'',admin:false}; order.push(c); }
    if(!m.from_admin&&m.name) c.name=c.name||m.name; if(m.from_admin) c.admin=true; if(!m.from_admin&&!m.read_at&&!m.ref) c.unread++; });
  return order.map(function(c,i){ c.i=i; return c; }).sort(function(x,y){ return (y.unread?1:0)-(x.unread?1:0)||x.i-y.i; }); }
B.inboxConvsOf=convsOf;   /* για τον έλεγχο */
function inboxConvs(box,onchange){ C().rest('user_messages?select=user_id,from_admin,body,name,created_at,read_at,ref&order=created_at.desc&limit=300').then(function(r){ return r.ok?r.json():[]; }).then(function(a){
    var conv=convsOf(a); box.replaceChildren(); if(!conv.length) return;
    box.append(h('h3',{class:'listh',text:T('Συζητήσεις','Conversations')}));
    conv.forEach(function(c){ box.append(h('button',{class:'card fbm mconv'+(c.unread?' fbnew':''),type:'button',onclick:function(){ msgThread({uid:c.uid,admin:true,title:c.name||T('Χρήστης','User'),onclose:function(){ inboxConvs(box,onchange); if(onchange) onchange(); }}); }},
      h('div',{class:'fbh'},c.unread?h('span',{class:'fbdot',text:c.unread+' '+T('νέα','new')}):null,h('b',{text:c.name||T('Χρήστης','User')}),h('small',{text:' '+msgWhen(c.last.created_at)+(c.admin?'':' · '+T('χωρίς απάντηση','not answered'))})),
      h('p',{class:'fbt',text:(c.last.from_admin?T('Εσύ: ','You: '):'')+String(c.last.body).slice(0,140)}))); }); }).catch(function(){}); }
function fbUnread(){ var t=B.ls.get(FBR,'1970-01-01T00:00:00Z'); return Promise.all([C().rest('app_errors?select=at&kind=eq.feedback&at=gt.'+encodeURIComponent(t)+'&limit=99').then(function(r){ return r.ok?r.json():[]; }),C().rest('user_messages?select=id&from_admin=eq.false&read_at=is.null&ref=is.null&limit=99').then(function(r){ return r.ok?r.json():[]; }).catch(function(){ return []; })]).then(function(x){ return x[0].length+x[1].length; }).catch(function(){ return 0; }); }
/* 1.14.13: συζήτηση χρήστη ↔ Alkyon (πίνακας user_messages). Ο χρήστης βλέπει το μήνυμά του και τις απαντήσεις και μπορεί να ξαναγράψει·
   ο διαχειριστής απαντά από τα «Μηνύματα χρηστών». Κάθε νέο μήνυμα στέλνει push στον άλλον (sos-alert › action 'msg'). */
var FNU='https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/sos-alert';
function msgPush(id){ try{ var s=C().session(); fetch(FNU,{method:'POST',headers:{apikey:'sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA','Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify({action:'msg',id:id})}).catch(function(){}); }catch(e){} }
function msgUnread(){ var s=C()&&C().session&&C().session(); if(!s) return Promise.resolve(0); return C().rest('user_messages?select=id&user_id=eq.'+s.uid+'&from_admin=eq.true&read_at=is.null&limit=99').then(function(r){ return r.ok?r.json():[]; }).then(function(a){ return a.length; }).catch(function(){ return 0; }); }
function msgWhen(t){ var d=new Date(t); return B.pad(d.getDate())+'/'+B.pad(d.getMonth()+1)+' '+B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function msgThread(o){ /* o: {uid, admin, title, ref, onclose} */
  var s=C().session(), list=h('div',{class:'mthread'},h('p',{class:'sub',text:T('Φόρτωση…','Loading…')})), ta=h('textarea',{class:'input',rows:3,maxlength:4000,placeholder:o.admin?T('Η απάντησή σου…','Your reply…'):T('Γράψε μήνυμα στην Alkyon…','Write to Alkyon…')}), err=h('p',{class:'err',role:'alert'});
  var send=h('button',{class:'btn pri full',type:'button',text:T('Αποστολή','Send'),onclick:function(){ var t=ta.value.trim(); if(!t) return; send.disabled=true; err.textContent='';
    var row0={user_id:o.uid,from_admin:!!o.admin,author:s.uid,body:t,name:(s.name||'').slice(0,60)||null,ref:o.ref||null};
    C().rest('user_messages',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(row0)}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(a){ ta.value=''; send.disabled=false; if(a&&a[0]) msgPush(a[0].id); load(); B.toast(T('Στάλθηκε','Sent'),2000); })
      .catch(function(e){ send.disabled=false; err.textContent=T('Δεν στάλθηκε. Δοκίμασε ξανά.','Not sent. Try again.')+' ('+(e.message||'')+')'; }); }});
  function load(){ C().rest('user_messages?select=*&user_id=eq.'+o.uid+'&order=created_at.asc&limit=200').then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(a){ list.replaceChildren();
      if(!a.length) list.append(h('p',{class:'sub',text:o.admin?T('Δεν υπάρχουν μηνύματα σε συζήτηση ακόμα. Γράψε την απάντησή σου.','No messages in this conversation yet. Write your reply.'):T('Δεν υπάρχουν μηνύματα ακόμα. Γράψε μας ό,τι θέλεις: ιδέα, πρόβλημα ή απορία.','No messages yet. Write anything: an idea, a problem or a question.')}));
      a.forEach(function(m){ var mine=o.admin?m.from_admin:!m.from_admin; list.append(h('div',{class:'mb'+(mine?' me':'')},h('small',{text:(m.from_admin?'Alkyon':(m.name||T('Χρήστης','User')))+' · '+msgWhen(m.created_at)}),h('p',{text:m.body}))); });
      list.scrollTop=list.scrollHeight;
      var unread=a.filter(function(m){ return !m.read_at&&(o.admin?!m.from_admin:m.from_admin); }).map(function(m){ return m.id; });
      if(unread.length) C().rest('user_messages?id=in.('+unread.join(',')+')',{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({read_at:new Date().toISOString()})}).catch(function(){}); })
    .catch(function(){ list.replaceChildren(h('p',{class:'sub',text:T('Δεν φορτώθηκαν τα μηνύματα.','Could not load the messages.')})); }); }
  load(); B.sheet({title:o.title||T('Μηνύματα με την Alkyon','Messages with Alkyon'),body:h('div',{class:'bform'},list,ta,err,send),onclose:o.onclose}); }
B.msgThread=msgThread;
/* 1.14.14: από ειδοποίηση: «msg» = απάντηση της Alkyon στον χρήστη → η συζήτησή του· «fb» = μήνυμα χρήστη → «Μηνύματα χρηστών» (διαχειριστής) */
B.openMessages=function(kind){ var s=C()&&C().session&&C().session(); if(!s){ location.hash='#profile'; return; } if(kind==='msg') msgThread({uid:s.uid,admin:false}); else inboxSheet(); };
/* 1.14.88: διάγνωση διαδρομής GPS της τελευταίας εξόδου που έχει μετρήσεις (πεδίο «gps» της εξόδου, από το trip.js) */
function lastGps(){ try{ return B.store.raw('trips').filter(function(t){ return t&&!t.deleted&&t.gps&&t.endMs; }).sort(function(a,b){ return b.endMs-a.endMs; })[0]||null; }catch(e){ return null; } }
var GPSV={ok:T('Δεν χάθηκαν σημεία','No points were lost'),sampling:T('Το κινητό έδινε θέση αραιά (GPS sampling)','The phone gave positions sparsely (GPS sampling)'),recording:T('Η υπηρεσία παρασκηνίου σταμάτησε ή δεν ξεκίνησε (recording)','The background service stopped or did not start (recording)'),nogps:T('Η υπηρεσία έτρεχε, αλλά το GPS δεν έδινε θέση (μέσα σε κτίριο ή χωρίς ουρανό)','The service was running, but GPS gave no position (indoors or no open sky)'),merging:T('Σημεία του παρασκηνίου δεν έφτασαν στη διαδρομή (merging)','Background points did not reach the track (merging)'),accuracy:T('Πολλές θέσεις με κακή ακρίβεια','Many positions with poor accuracy')};
function gpsLine(t){ if(!t) return T('Καμία έξοδος με μετρήσεις ακόμα (από την 1.14.88)','No trip with measurements yet (from 1.14.88)'); var g=t.gps, v=B.gpsVerdict?B.gpsVerdict(g,t.endMs-t.startMs):null;
  return (v?GPSV[v.code]||v.code:'')+' · '+(g.n&&g.n.kept!=null?g.n.kept+T(' παρασκηνίου → ',' background → '):'')+g.raw+T(' στη διαδρομή → ',' in the track → ')+g.out+T(' αποθηκευμένα',' saved'); }
function gpsSheet(t){ var body=h('div',{class:'bform'}), P=function(x){ body.append(h('p',{class:'sub',text:x})); };
  if(!t){ P(gpsLine(null)); B.sheet({title:T('Διάγνωση GPS','GPS diagnostic'),body:body}); return; }
  var g=t.gps, n=g.n||null, v=B.gpsVerdict?B.gpsVerdict(g,t.endMs-t.startMs):{code:'ok'}, pc=function(x){ return x==null?'–':Math.round(x*100)+'%'; };
  body.append(h('p',{text:(GPSV[v.code]||v.code)+'.'}));
  P(T('Έξοδος: ','Trip: ')+(t.date||'')+' · '+Math.round((t.endMs-t.startMs)/60000)+T(' λεπτά · ',' min · ')+g.src);
  if(n){ P(T('1. Υπηρεσία παρασκηνίου: το GPS έδωσε ','1. Background service: GPS gave ')+(n.raw||0)+T(' θέσεις (',' positions (')+pc(v.cov)+T(' των αναμενόμενων, μία κάθε ',' of expected, one every ')+(n.every||5)+T('″) · έτρεξε στο ','″) · ran for ')+pc(v.span)+T(' της εξόδου',' of the trip'));
    P(T('   Έγραψε ','   Wrote ')+(n.kept||0)+T(' σημεία · απέρριψε ',' points · rejected ')+(n.acc||0)+T(' για ακρίβεια και ',' for accuracy and ')+(n.near||0)+T(' ως πολύ κοντινά · κενά άνω του λεπτού: ',' as too close · gaps over a minute: ')+(n.gaps60||0)+T(', μεγαλύτερο ',', longest ')+(n.gapMax||0)+'″'); }
  else P(T('1. Υπηρεσία παρασκηνίου: χωρίς μετρήσεις','1. Background service: no measurements'));
  if(g.ns||g.me) P(T('   Εκκίνηση υπηρεσίας: ','   Service start: ')+(g.ns||'–')+(g.me?T(' · σφάλμα ανάγνωσης: ',' · read error: ')+g.me:''));   /* 1.14.94 */
  var hmT=function(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); };   /* trip-pos (1.14.138): τι είδε η εφαρμογή για την υπηρεσία */
  if(g.svcOn||g.svcOff) P(T('   Υπηρεσία: ','   Service: ')+(g.svcOn?T('έτρεχε (τελευταίος έλεγχος ','running (last check ')+hmT(g.svcOn)+')':'')+(g.svcOn&&g.svcOff?' · ':'')+(g.svcOff?T('βρέθηκε σταματημένη στις ','found stopped at ')+hmT(g.svcOff):''));
  if(g.start0) P(T('   Αρχή διαδρομής: παραλείφθηκαν ','   Track start: skipped ')+g.start0+T(' θολές θέσεις (ακρίβεια > 30 m) πριν την πρώτη ακριβή',' blurry positions (accuracy > 30 m) before the first accurate one'));
  P(T('2. Ένωση: πήρε ','2. Merge: fetched ')+g.nat+T(' σημεία παρασκηνίου σε ',' background points in ')+g.mg+T(' φορές · χάθηκαν ',' passes · lost ')+(v.lost||0)+T(' · τέλος εξόδου: ',' · end of trip: ')+(g.end||'–')+(g.mgErr?T(' · σφάλματα ',' · errors ')+g.mgErr:''));
  P(T('   Από την ανοιχτή οθόνη: ','   From the open screen: ')+g.js+T(' σημεία (απορρίφθηκαν ',' points (rejected ')+g.jsAcc+T(' ακρίβεια, ',' accuracy, ')+g.jsNear+T(' κοντινά) · διπλά/κοντινά στην ένωση: ',' close) · duplicates/close in merge: ')+g.mNear+T(' · άλματα: ',' · jumps: ')+(g.mJump+g.jsJump));
  P(T('3. Διαδρομή: ','3. Track: ')+g.raw+T(' σημεία · μεγαλύτερο κενό ',' points · longest gap ')+g.gapMax+T('″ · κενά άνω του λεπτού: ','″ · gaps over a minute: ')+g.gaps60+(g.half?T(' · αραιώθηκε ',' · thinned ')+g.half+T(' φορές',' times'):''));
  P(T('4. Στάσεις: ','4. Stops: ')+g.stops+T(' (αφαιρέθηκαν ',' (removed ')+g.cut+T(' σημεία) · απόσταση ',' points) · distance ')+(g.km!=null?g.km:'–')+' km'+T(' (πριν το φίλτρο ',' (before the filter ')+g.kmRaw+' km)');
  P(T('5. Αποθηκευμένη γραμμή: ','5. Saved line: ')+g.out+T(' σημεία (απλοποίηση με ανοχή ',' points (simplified with tolerance ')+g.eps+' m)');
  B.sheet({title:T('Διάγνωση GPS','GPS diagnostic'),body:body}); }
/* 1.14.87 (P1.3a): πόσα πραγματικά δεδομένα έχουμε σε σχέση με τα όρια του score-config (evalGate). Τα μετρά ο server στα ημερήσια στατιστικά (bite_stats «all» → data.ready). */
function readyLine(d){ if(!d||!d.need) return T('Δεν υπάρχει ακόμα μέτρηση (βγαίνει με τα ημερήσια στατιστικά)','No count yet (it comes with the daily statistics)');
  return d.trips+'/'+d.need.trips+T(' έγκυρες έξοδοι · ',' valid trips · ')+d.users+'/'+d.need.users+T(' χρήστες · ',' users · ')+d.pos+'/'+d.need.pos+T(' με ψάρια',' with fish'); }
function readySheet(x){ var d=x&&x.r, body=h('div',{class:'bform'});
  if(!d||!d.need){ body.append(h('p',{class:'sub',text:readyLine(null)})); B.sheet({title:T('Ετοιμότητα αξιολόγησης βαθμού','Score evaluation readiness'),body:body}); return; }
  body.append(h('p',{text:d.open?T('Υπάρχουν αρκετά δεδομένα: το πλήρες P1.3 μπορεί να ανοίξει (με απόφαση, όχι αυτόματα).','There is enough data: the full P1.3 can open (by decision, not automatically).'):T('Δεν υπάρχουν ακόμα αρκετά δεδομένα για να αξιολογηθεί ο βαθμός. Το πλήρες P1.3 μένει κλειστό.','There is not enough data yet to evaluate the score. The full P1.3 stays closed.')}));
  [[T('Έγκυρες έξοδοι','Valid trips'),d.trips,d.need.trips,d.missing.trips],[T('Χρήστες με έγκυρη έξοδο','Users with a valid trip'),d.users,d.need.users,d.missing.users],[T('Έγκυρες έξοδοι με ψάρια','Valid trips with fish'),d.pos,d.need.pos,d.missing.pos]].forEach(function(r){
    body.append(h('p',{class:'sub',text:r[0]+': '+r[1]+' / '+r[2]+(r[3]?T(' · λείπουν ',' · missing ')+r[3]:' ✓')})); });
  if(x.ses){ var S=x.ses, nm={live:T('ζωντανές','live'),nofish:T('«ψάρεψα, τίποτα»','“caught nothing”'),manual:T('χειρόγραφες','hand-entered'),fromCatches:T('από τα ψάρια της ημέρας','from the day’s catches'),unknown:T('παλιές χωρίς σημάδι','old, unflagged'),unlogged:T('με ψάρια που δεν γράφτηκαν','with catches not logged'),invalid:T('άκυρες','invalid')};
    body.append(h('p',{class:'sub',text:T('Θάλασσα με καλάμι, ανά είδος εξόδου: ','Sea with rod, by kind of trip: ')+Object.keys(S).map(function(k){ return (nm[k]||k)+' '+S[k]; }).join(', ')})); }
  body.append(h('small',{class:'sub',text:T('Έγκυρη είναι η έξοδος που καταγράφηκε ανεξάρτητα από το αν είχε ψάρια. Ο μετρητής είναι μόνο πληροφορία: δεν ανοίγει μάθηση και δεν αλλάζει βαθμό.','A valid trip is one recorded regardless of whether it had fish. This meter is information only: it does not switch on learning and does not change any score.')+(x.at?T(' Μέτρηση: ',' Counted: ')+String(x.at).slice(0,16).replace('T',' ')+' UTC':'')}));
  B.sheet({title:T('Ετοιμότητα αξιολόγησης βαθμού','Score evaluation readiness'),body:body}); }
function inboxSheet(){ var convBox=h('div',{class:'mconvs'}), body=h('div',{},h('p',{class:'sub',text:T('Φόρτωση…','Loading…')})), TOP={idea:T('Ιδέα','Idea'),bug:T('Πρόβλημα','Problem'),like:T('Μου αρέσει','I like it')};
  /* admin-inbox (1.14.135): δύο σταθερά κουτιά (συζητήσεις πάνω, «Πες μας τη γνώμη σου» κάτω)· όταν κλείσει, το Προφίλ ξαναμετράει τα αδιάβαστα */
  B.sheet({title:T('Μηνύματα χρηστών','User messages'),body:h('div',{class:'bform fbin'},convBox,body),onclose:function(){ if(root) draw(); }});
  inboxConvs(convBox);
  C().rest('app_errors?select=at,ver,msg,hash,stack,ua,user_id&kind=eq.feedback&order=at.desc&limit=100').then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(a){
    var lastRead=B.ls.get(FBR,'1970-01-01T00:00:00Z'); if(a.length) B.ls.set(FBR,a[0].at); body.replaceChildren(); if(!a.length){ body.append(h('p',{class:'sub',text:T('Κανένα μήνυμα ακόμα.','No messages yet.')})); return; }
    a.forEach(function(m){ var meta={}; String(m.stack||'').split('\n').forEach(function(l){ var i=l.indexOf(': '); if(i>0) meta[l.slice(0,i)]=l.slice(i+2); });
      var d=new Date(m.at), when=B.pad(d.getDate())+'/'+B.pad(d.getMonth()+1)+' '+B.pad(d.getHours())+':'+B.pad(d.getMinutes()), dev=/iPhone|iPad/.test(m.ua||'')?'iPhone':/Android/.test(m.ua||'')?'Android':T('Υπολογιστής','Computer');
      body.append(h('div',{class:'card fbm'+(m.at>lastRead?' fbnew':'')},h('div',{class:'fbh'},m.at>lastRead?h('span',{class:'fbdot',text:T('Νέο','New')}):null,h('b',{text:TOP[meta.topic]||meta.topic||''}),h('small',{text:' '+when+' · '+(m.ver||'')+' · '+dev+(meta.native==='true'?T(' (app)',' (app)'):'')+(m.hash?' · '+m.hash:'')})),
        h('p',{class:'fbt',text:m.msg||''}), meta.contact?h('a',{href:'mailto:'+meta.contact,text:'✉ '+meta.contact}):null,
        m.user_id?h('button',{class:'btn sm',type:'button',text:'↩ '+T('Απάντηση μέσα από την εφαρμογή','Reply in the app'),onclick:function(){ msgThread({uid:m.user_id,admin:true,ref:m.at,title:T('Απάντηση σε χρήστη','Reply to user')}); }}):h('small',{class:'sub',text:T('Ανώνυμο (χωρίς λογαριασμό): απάντηση μόνο με email, αν έδωσε.','Anonymous (no account): reply only by email, if given.')}))); }); })
  .catch(function(){ body.replaceChildren(h('p',{class:'sub',text:T('Δεν φορτώθηκαν. Δοκίμασε ξανά.','Could not load. Try again.')})); }); }
/* 1.12.14: αποκλεισμένοι χρήστες της Κοινότητας: άρση αποκλεισμού */
function blockedSheet(){ var sh, body=h('div',{class:'bform'});
  function paint(){ body.replaceChildren(); var a=B.commBlocked?B.commBlocked():(ls.get('alkyon-comm-block',[])||[]).map(function(u){ return {u:u,n:''}; });
    if(!a.length){ body.append(h('p',{class:'sub',text:T('Δεν έχεις αποκλείσει κανέναν.','You have not blocked anyone.')})); return; }
    body.append(h('p',{class:'sub',text:T('Δεν βλέπεις τις αναρτήσεις και τα σχόλιά τους στην Κοινότητα.','You do not see their posts and comments in the Community.')}));
    a.forEach(function(x){ body.append(h('div',{class:'mrow'},h('span',{text:x.n||T('Ψαράς','Angler')}),h('button',{class:'btn sm',type:'button',text:T('Άρση','Unblock'),onclick:function(){ if(B.commUnblock) B.commUnblock(x.u); else ls.set('alkyon-comm-block',(ls.get('alkyon-comm-block',[])||[]).filter(function(u){ return u!==x.u; })); paint(); }}))); }); }
  paint(); sh=B.sheet({title:T('Αποκλεισμένοι χρήστες','Blocked users'),body:body,onclose:function(){ draw(); }}); }
function sheetOf(title,body){ return B.sheet({title:title,body:body}); }
/* screen-rule 1.14.204 (κανόνας οθονών, Dinos 8/12 07:23): «Δεδομένα» = σελίδα με ← */
function pageOf(title,body){ return B.sheet({page:true,title:title,body:body}); }
/* 1.12.14: θέμα: αυτόματο (όπως το κινητό), φωτεινό, σκούρο. Εφαρμόζεται και νωρίς στο index.html, για να μην αναβοσβήνει */
function themeGet(){ var v=ls.get('alkyon-theme','auto'); return v==='light'||v==='dark'||v==='sun'?v:'auto'; }
function themeLab(v){ return {auto:T('Αυτόματο (όπως το κινητό)','Automatic (like your phone)'),light:T('Φωτεινό','Light'),dark:T('Σκούρο','Dark'),sun:T('Ήλιος (υψηλή αντίθεση)','Sun (high contrast)')}[v]; }
function themeSet(v){ ls.set('alkyon-theme',v); var r=document.documentElement; if(r.classList.contains('night')) return; if(v==='auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme',v);
  try{ var dk=v==='dark'||(v==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches); [].forEach.call(document.querySelectorAll('meta[name=theme-color]'),function(m){ m.setAttribute('content',dk?'#06171F':v==='sun'?'#FFFFFF':'#E9F0EF'); }); }catch(e){}
  B.emit('store','alkyon-theme'); }
/* m-layers-menu (16/12/2026): Ρυθμίσεις › Χάρτης — οι ρυθμίσεις που ήταν μέσα στα στρώματα (άνεμος πάνω από τη στεριά, σταυρός, κουμπιά αριστερά, κάρτα καιρού)
   μαζί με το «η οθόνη αλλάζει μόνη της». Αν ο χάρτης έχει φορτωθεί, αλλάζει αμέσως (B.mapSet / B.landWx)· αλλιώς γράφεται και ισχύει στο άνοιγμα. */
B.mapSettings=function(){ var mc=ls.get('alkyon-v4-map',{})||{};
  function tg(lab,sub,on,fn){ var i=h('input',{type:'checkbox',checked:!!on}); i.addEventListener('change',function(){ fn(i.checked); }); return h('label',{class:'tg',style:'padding:10px 14px'},i,h('span',null,h('b',{text:lab}),sub?h('small',{class:'tgs',text:sub}):null)); }
  var lw=ls.get('alkyon-v4-landwx','mid'); if(lw!=='faint'&&lw!=='full') lw='mid';
  var body=h('div',{class:'bform'},
    h('div',{class:'list'},
      tg(T('Η οθόνη αλλάζει μόνη της','Screen changes by itself'),T('Σε έξοδο: ΠΗΓΑΙΝΩ πάνω από 6 kn, ΨΑΡΕΥΩ αργά ή με συρτή, ΑΓΚΥΡΑ με συναγερμό άγκυρας','On a trip: UNDERWAY above 6 kn, FISHING slow or trolling, ANCHORED with the anchor alarm'),ls.get('alkyon-v4-automode',true)!==false,function(v){ ls.set('alkyon-v4-automode',v); }),
      tg(T('Σταυρός','Crosshair'),T('στο κέντρο του χάρτη','in the map centre'),mc.cross!==false,function(v){ if(B.mapSet) B.mapSet('cross',v); else { var c=ls.get('alkyon-v4-map',{})||{}; c.cross=v; ls.set('alkyon-v4-map',c); } }),
      tg(T('Κουμπιά αριστερά','Buttons on the left'),T('για αριστερόχειρες: στόχευση, στρώματα (και MOB σε έξοδο) στην αριστερή άκρη','for left-handers: locate, layers (and MOB on a trip) on the left edge'),ls.get('alkyon-v4-lefty',false)===true,function(v){ ls.set('alkyon-v4-lefty',v); if(B.colPos) B.colPos(); }),
      tg(T('Κάρτα καιρού (κλασικός χάρτης)','Weather card (classic map)'),T('πάνω στον χάρτη','on the map'),ls.get('alkyon-v4-mapwx',true)!==false,function(v){ ls.set('alkyon-v4-mapwx',v); }),
      /* m-map-wxcard α: δοκιμαστική νέα κάρτα καιρού (ετικέτα στον σταυρό + βάθος)· κλειστή από προεπιλογή, η πάνω κάρτα μένει */
      tg(T('Νέα κάρτα καιρού (δοκιμή)','New weather card (trial)'),T('καιρός και βάθος πάνω στον σταυρό του χάρτη','weather and depth on the map crosshair'),ls.get('alkyon-v4-wxcard',false)===true,function(v){ if(B.wxPill) B.wxPill.set(v); else ls.set('alkyon-v4-wxcard',v); })),
    /* m-maprail 1Β: επαναφορά του κουμπιού ψαριού στην προεπιλεγμένη θέση (δεξιά κάτω) */
    h('button',{type:'button',class:'btn full mapbtnreset',text:T('Επαναφορά κουμπιών χάρτη','Reset map buttons'),onclick:function(){ try{ localStorage.removeItem('alkyon-v4-fishpos'); }catch(e){} if(B.mapBtnReset) B.mapBtnReset(); B.toast(T('Τα κουμπιά του χάρτη γύρισαν στη θέση τους','Map buttons are back in place')); }}),
    h('div',{class:'fld'},h('span',{text:T('Άνεμος πάνω από τη στεριά','Wind over land')}),B.seg([['faint',T('Αχνός','Faint')],['mid',T('Κανονικός','Normal')],['full',T('Πλήρης','Full')]],lw,function(v){ if(B.landWx) B.landWx(v); else ls.set('alkyon-v4-landwx',v); },T('Άνεμος πάνω από τη στεριά','Wind over land')),
      h('small',{class:'wn',text:T('Πόσο φαίνεται το χρώμα του ανέμου πάνω από τη στεριά.','How much the wind colour shows over land.')})));
  B.sheet({title:T('Χάρτης','Map'),body:body}); };
function settingsTab(page){
  var sf=ls.get('alkyon-safe',null)||{}, n=Object.assign({on:false},ls.get('alkyon-notify',{}));
  var uLab=function(k){ var v=U&&U.cfg&&U.cfg[k], o=U&&U.options&&U.options[k], m=o&&o.filter(function(x){ return x[0]===v; })[0]; return m?m[1]:v; }, uSum=U&&U.cfg?['wind','wave','depth','temp'].filter(function(k){ return k!=='depth'||U.cfg.depth!=='m'; }).map(uLab).filter(Boolean).join(' · '):'';
  /* 1.12.14: ομάδες: Ψάρεμα · Ασφάλεια · Ειδοποιήσεις · Εφαρμογή · Εμφάνιση · Εργαλεία */
  page.append(group(T('Ψάρεμα','Fishing'),[
    row('type',T('Τύπος ψαρέματος','Fishing type'),(B.PROF[(B.profBase||B.prof)()]||'')+(ls.raw&&ls.raw('alkyon-askfp')==='"0"'?'':''),null,function(){ var body=h('div',{class:'bform'},
        h('div',{class:'ptiles',role:'group','aria-label':T('Τύπος ψαρέματος','Fishing type')},Object.keys(B.PROF).map(function(k){ return h('button',{type:'button',class:'ptile','aria-pressed':String((B.profBase||B.prof)()===k),onclick:function(){ try{ localStorage.setItem('alkyon-fprof',k); }catch(e){} B.emit('store','alkyon-fprof'); B.toast(T('Ο βαθμός και οι προτάσεις προσαρμόστηκαν.','The score and suggestions were adjusted.')); B.closeSheet(); draw(); }},h('span',{class:'pti',html:B.profBadge?B.profBadge(k):''}),h('b',{text:B.PROF[k]})); })),
        h('button',{class:'btn full',type:'button',text:T('Στεριά ή βάρκα, και ερώτηση στο άνοιγμα','Shore or offshore, and the question at start'),onclick:function(){ B.closeSheet(); setTimeout(B.startPick,250); }}));
      sheetOf(T('Τύπος ψαρέματος','Fishing type'),body); }),
    /* m-plan-b: Σενάρια εξόδου (μετονομασία / διαγραφή) */
    B.planScenSheet?row('scen',T('Σενάρια εξόδου','Trip scenarios'),(function(){ var a=B.planScen?B.planScen.list():[]; return a.length?(a.length===1?T('1 σενάριο: ','1 scenario: '):a.length+T(' σενάρια: ',' scenarios: '))+a.slice(0,2).map(function(x){ return x.name; }).join(', ')+(a.length>2?'…':''):T('Κανένα ακόμα · από το Σχέδιο εξόδου','None yet · from the Trip plan'); })(),null,function(){ B.planScenSheet(function(){ setTimeout(draw,50); }); }):null,
    /* m-notif-ux4: οι 4 ρυθμίσεις εξόδου ήρθαν εδώ από τις Ειδοποιήσεις (ίδιο φύλλο με τον σύνδεσμο εκεί) */
    B.tripSetSheet?row('flag',T('Ρυθμίσεις εξόδου','Trip settings'),B.tripSetSum?B.tripSetSum():'',null,function(ev){ var sm=ev&&ev.currentTarget&&ev.currentTarget.querySelector('small'); B.tripSetSheet(function(){ if(sm&&B.tripSetSum) sm.textContent=B.tripSetSum(); }); }):null,
    ]));
  page.append(group(T('Ασφάλεια','Safety'),[
    row('phone',T('Επαφή ασφαλείας','Safety contact'),sf.name||sf.phone||sf.email||(sf.tgLinked?'Telegram':T('Δεν έχει οριστεί','Not set')),null,function(){ if(B.safetyCard) sheetOf(T('Επαφή ασφαλείας','Safety contact'),B.safetyCard()); }),
    /* 1.9.40: όρια ασφαλείας για όλους (ακτή, ψαροντούφεκο, σκάφος), όχι μόνο μέσα στο Σκάφος */
    B.limitsCard?row('lim',T('Όρια ασφαλείας','Safety limits'),(function(){ var L=B.limits?B.limits():{}, U=window.AlkyonUnits; return T('άνεμος ','wind ')+(U&&U.wind?U.wind(L.wind):Math.round(L.wind)+' kn')+' · '+T('κύμα ','waves ')+B.num(L.wave,1)+' m · '+T('ριπές ','gusts ')+(U&&U.wind?U.wind(L.gust):Math.round(L.gust)+' kn'); })(),null,function(){ var on=function(){ ch=true; }, ch=false; window.addEventListener('alkyon-limits',on); B.sheet({title:T('Όρια ασφαλείας','Safety limits'),body:h('div',null,B.limitsCard()),onclose:function(){ window.removeEventListener('alkyon-limits',on); if(ch) draw(); }}); }):null,
    ]));
  page.append(group(T('Ειδοποιήσεις','Notifications'),[
    row('bell',T('Ρυθμίσεις ειδοποιήσεων','Notification settings'),n.on?T('Ενεργές','On'):T('Ανενεργές','Off'),'#alerts'),
    row('hist',T('Ιστορικό ειδοποιήσεων','Notification history'),T('Ό,τι σου στάλθηκε','Everything sent to you'),'#inbox')]));
  /* 1.14.32: «Εμφάνιση και γλώσσα»: θέμα, νύχτα, χάρτης, μονάδες, γλώσσα, χώρα· φωνή και AI στους «Βοηθούς» */
  var apG=group((B.langChoice&&!B.langChoice())?T('Εμφάνιση','Appearance'):T('Εμφάνιση και γλώσσα','Appearance and language'),[
    (B.langChoice&&!B.langChoice())?null:row('lang',T('Γλώσσα','Language'),B.LANG==='en'?'English':'Ελληνικά',null,function(){ sheetOf(T('Γλώσσα','Language'),h('div',{class:'bform'},B.seg([['el','Ελληνικά'],['en','English']],B.LANG,function(v){ if(B.relang) B.relang(v); else { try{ localStorage.setItem('alkyon-lang',v); }catch(e){} location.reload(); } },T('Γλώσσα','Language')))); }),
    /* 1.11.0: χώρα για νόμους, γνωστά μέρη και ειδοποιήσεις κανόνων */
    row('flag',T('Χώρα','Country'),(function(){ var c=ls.get('alkyon-country','auto'); return c!=='auto'?B.countryName(c):T('Αυτόματα','Automatic')+(B.country&&B.country()&&B.country()!=='xx'?' · '+B.countryName(B.country()):''); })(),null,function(){ sheetOf(T('Χώρα','Country'),h('div',{class:'bform'},B.countrySelect(ls.get('alkyon-country','auto'),function(v){ ls.set('alkyon-country',v); B.toast(T('Αποθηκεύτηκε','Saved')); setTimeout(function(){ if(B.rerender) B.rerender(); else location.reload(); },300); }),h('p',{class:'sub',text:T('Για τους νόμους στον Οδηγό, τα γνωστά μέρη στην πρόγνωση και τις υπενθυμίσεις κανόνων. «Αυτόματα»: από τη θέση σου. Οι ζώνες απαγόρευσης στον χάρτη ακολουθούν πάντα το μέρος που βλέπεις.','For the laws in the Guide, known places in the forecast and rule reminders. “Automatic”: from your location. No-fishing zones on the map always follow the place you look at.')}))); }),
    U&&U.options?row('units',T('Μονάδες','Units'),uSum,null,unitsSheet):null,
    /* forecast-simple (Dinos 5/12/2026): απλή Πρόγνωση (απάντηση πρώτα, «Περισσότερα» από κάτω) ή πλήρης, όπως πριν */
    row('fcv',T('Πρόγνωση','Forecast'),ls.get('alkyon-fc-a',true)!==false?T('Νέα κάρτα (δοκιμή)','New card (trial)'):ls.get('alkyon-v4-fcfull',false)===true?T('Πλήρης: όλα ανοιχτά','Full: everything shown'):T('Απλή: απάντηση πρώτα','Simple: answer first'),null,function(){ sheetOf(T('Πρόγνωση','Forecast'),h('div',{class:'bform'},
      h('p',{class:'sub',text:T('«Απλή»: πάνω πότε, πόσο καλά και πώς είναι η θάλασσα· τα υπόλοιπα στα «Περισσότερα». «Πλήρης»: όλα ανοιχτά, όπως πριν.','“Simple”: when, how good and the sea on top; the rest under “More details”. “Full”: everything shown, as before.')}),
      h('p',{class:'sub',text:T('«Νέα κάρτα»: η νέα Πρόγνωση σε δοκιμή (μία κάρτα με την απάντηση και λωρίδα ωρών· όλα τα υπόλοιπα στις «Λεπτομέρειες»).','“New card”: the new Forecast on trial (one answer card and an hour strip; everything else under “Details”).')}),
      B.seg([['new',T('Νέα κάρτα','New card')],['simple',T('Απλή','Simple')],['full',T('Πλήρης','Full')]],ls.get('alkyon-fc-a',true)!==false?'new':ls.get('alkyon-v4-fcfull',false)===true?'full':'simple',function(v){ ls.set('alkyon-fc-a',v==='new'); ls.set('alkyon-v4-fcfull',v==='full'); B.emit&&B.emit('store','alkyon-v4-fcfull'); draw(); },T('Πρόγνωση','Forecast')))); }), /* forecast-a: η νέα κάρτα με διακόπτη, η παλιά ως εφεδρεία */
    /* 1.12.2: ο κλασικός χάρτης αφαιρέθηκε· εδώ μένει μόνο το «η οθόνη αλλάζει μόνη της» */
    row('map',T('Χάρτης','Map'),(ls.get('alkyon-v4-automode',true)!==false)?T('Η οθόνη αλλάζει μόνη της στην έξοδο','Screen changes by itself on trips'):T('Σταθερή οθόνη στην έξοδο','Fixed screen on trips'),null,function(){ B.mapSettings(); }),
    ]);
  var apL=apG.querySelector('.list'), apFirst=apL.firstChild;
  [row('theme',T('Θέμα','Theme'),themeLab(themeGet()),null,function(){ sheetOf(T('Θέμα','Theme'),h('div',{class:'bform'},
      h('p',{class:'sub',text:T('«Αυτόματο»: ακολουθεί το κινητό. Το φωτεινό διαβάζεται καλύτερα στον δυνατό ήλιο· ο «Ήλιος» είναι άσπρο φόντο με μαύρα γράμματα, για τη βάρκα στο μεσημέρι.','“Automatic”: follows your phone. Light is easier to read in strong sun; “Sun” is a white background with black text, for the boat at midday.')}),
      B.seg([['auto',T('Αυτόματο','Automatic')],['light',T('Φωτεινό','Light')],['dark',T('Σκούρο','Dark')],['sun',T('Ήλιος','Sun')]],themeGet(),function(v){ themeSet(v); draw(); },T('Θέμα','Theme')))); }),
    B.night?row('night',T('Νυχτερινή λειτουργία','Night mode'),{auto:T('Αυτόματα στην έξοδο μετά τη δύση','Automatic on trips after sunset'),on:T('Πάντα','Always'),off:T('Ποτέ','Never')}[B.night.mode()],null,function(){ sheetOf(T('Νυχτερινή λειτουργία','Night mode'),h('div',{class:'bform'},
      h('p',{class:'sub',text:T('Κόκκινη οθόνη για το σκοτάδι: τα μάτια δεν χάνουν την προσαρμογή τους. Στον χάρτη, το κουμπί 🌙 την ανοίγει ή την κλείνει για την τρέχουσα έξοδο.','Red screen for the dark: your eyes keep their night vision. On the map, the 🌙 button turns it on or off for the current trip.')}),
      B.seg([['auto',T('Αυτόματα','Automatic')],['on',T('Πάντα','Always')],['off',T('Ποτέ','Never')]],B.night.mode(),function(v){ B.night.set(v); draw(); },T('Νυχτερινή λειτουργία','Night mode')))); }):null
    ].forEach(function(r){ if(r) apL.insertBefore(r,apFirst); });
  page.append(apG);
  page.append(group(T('Βοηθοί','Assistants'),[
    B.saySheet?row('voice',T('Φωνή','Voice'),(B.sayCfg&&B.sayCfg().on)?T('Ανοιχτή · συρτή, ταχύτητα, άγκυρα, πλοήγηση','On · trolling, speed, anchor, navigation'):T('Κλειστή','Off'),null,B.saySheet):null,
    B.dataCards?row('ai',T('Αναγνώριση ψαριού (AI)','Fish recognition (AI)'),T('Κλειδί και ρυθμίσεις','Key and settings'),null,function(){ sheetOf(T('Αναγνώριση ψαριού (AI)','Fish recognition (AI)'),B.dataCards()[1]); }):null]));
}
/* m-profile-acc: ένα φύλλο. Πρώτα ανεβαίνουν όσα λείπουν· το «Σβήσε τα» εμφανίζεται ΜΟΝΟ αν επιβεβαιώθηκε ότι ανέβηκαν όλα (store.js › checkUp).
   m-safety-contact-app: κάθε αποσύνδεση περνά από το B.tripSignOut (trip.js): με έξοδο σε εξέλιξη ρωτά πρώτα, και μετά φεύγει η επαφή ασφαλείας από το κινητό */
function leftText(r){ return r.n===1?T('1 καταχώριση δεν ανέβηκε. Μένει στο κινητό. Ανεβαίνει όταν ξαναμπείς με τον ίδιο λογαριασμό.','1 entry has not been uploaded. It stays on this phone. It uploads when you sign in again with the same account.')
  :r.n>1?r.n+T(' καταχωρίσεις δεν ανέβηκαν. Μένουν στο κινητό. Ανεβαίνουν όταν ξαναμπείς με τον ίδιο λογαριασμό.',' entries have not been uploaded. They stay on this phone. They upload when you sign in again with the same account.')
  :r.photos===1?T('1 φωτογραφία δεν ανέβηκε. Μένει στο κινητό.','1 photo has not been uploaded. It stays on this phone.')
  :r.photos>1?r.photos+T(' φωτογραφίες δεν ανέβηκαν. Μένουν στο κινητό.',' photos have not been uploaded. They stay on this phone.')
  :T('Δεν επιβεβαιώθηκε ότι ανέβηκαν όλα. Τα δεδομένα μένουν στο κινητό.','We could not confirm everything was uploaded. Your data stays on this phone.'); }
function signOutSheet(all){ all=all===true; var sh, body=h('div',{class:'bform outsh'}), alive=true, X=function(){ return h('button',{class:'btn full',type:'button',text:T('Άκυρο','Cancel'),onclick:function(){ sh.close(); }}); };
  var foot=function(){ return h('p',{class:'foot',text:T('Η επαφή ασφαλείας φεύγει από το κινητό. Τη βρίσκεις ξανά όταν συνδεθείς.','The safety contact is removed from this phone. You will find it again when you sign in.')}); };
  function check(){ body.replaceChildren(h('p',{role:'status',text:T('Ανεβαίνουν όσα λείπουν…','Uploading the rest…')}),X());
    C().checkUp(!all).then(function(r){ if(!alive) return; paint(r); },function(){ if(alive) paint({ok:false,n:0,photos:0}); }); }
  function paint(r){ var bad=!r.ok, L=[];
    if(all) L=[h('p',{text:T('Βγάζει τον λογαριασμό από όλα τα κινητά, και από αυτό. Τα άλλα βγαίνουν μέσα σε λίγη ώρα.','Signs the account out of every phone, this one too. The others are signed out soon after.')}),h('p',{text:T('Όσα έχει μέσα το χαμένο κινητό μένουν εκεί. Το ρολόι μένει συνδεδεμένο.','What is stored on the lost phone stays there. The watch stays connected.')})];
    if(bad) L.push(h('p',{class:'accwarn',role:'alert',text:leftText(r)}));
    else if(!all) L.push(h('p',{role:'status',text:T('Ανέβηκαν όλα στον λογαριασμό σου. Τι να γίνουν τα δεδομένα σε αυτό το κινητό μετά την αποσύνδεση;','Everything is in your account. What should happen to the data on this phone after you sign out?')}));
    if(bad) L.push(h('button',{class:'btn pri full',type:'button',text:T('Δοκίμασε ξανά','Try again'),onclick:check}));
    if(all) L.push(h('button',{class:'btn full',type:'button',text:T('Αποσύνδεση από όλα','Sign out of all'),onclick:function(){ go({all:true}); }}));
    else if(bad) L.push(h('button',{class:'btn full',type:'button',text:T('Αποσύνδεση','Sign out'),onclick:function(){ go({}); }}));
    else L.push(h('button',{class:'btn full',type:'button',text:T('Κράτα τα δεδομένα εδώ','Keep the data here'),onclick:function(){ go({}); }}),
      h('button',{class:'btn full',type:'button',text:T('Σβήσε τα από αυτό το κινητό','Remove it from this phone'),onclick:function(){ go({wipe:true}); }}),h('p',{class:'foot',text:T('Φωτογραφίες και ρυθμίσεις μένουν στο κινητό.','Photos and settings stay on this phone.')}));
    var at=L.findIndex(function(x){ return x.tagName==='BUTTON'; }); L.splice(at,0,foot()); body.replaceChildren.apply(body,L.concat([X()])); }
  function go(o){ var bs=body.querySelectorAll('button'), lock=function(v){ [].forEach.call(bs,function(b){ b.disabled=v; }); }, run=function(){ return C().signOut(o); }, msg=body.querySelector('.outmsg')||body.insertBefore(h('p',{class:'outmsg',role:'status'}),body.firstChild); lock(true); msg.textContent=T('Αποσύνδεση…','Signing out…');
    (B.tripSignOut?B.tripSignOut(run):run()).then(function(r){ r=r||{}; if(r.cancel){ lock(false); msg.textContent=''; return; } if(r.synced===undefined){ no(); return; } /* το trip.js καταπίνει την αποτυχία όταν τελειώνει πρώτα έξοδος: χωρίς απόδειξη δεν λέμε «έγινε» */ sh.close();
      B.toast(o.wipe&&r.wiped?T('Αποσυνδέθηκες. Ψάρια, έξοδοι, σημεία και εξοπλισμός σβήστηκαν από αυτό το κινητό. Είναι στον λογαριασμό σου.','Signed out. Catches, trips, spots and tackle were removed from this phone. They are in your account.')
        :o.wipe?T('Αποσυνδέθηκες. ','Signed out. ')+leftText({n:0,photos:r.photos||0}):o.all?T('Αποσυνδέθηκες από όλα τα κινητά.','Signed out of all phones.'):T('Αποσυνδέθηκες. Τα δεδομένα έμειναν σε αυτό το κινητό.','Signed out. Your data stayed on this phone.'),7000); draw(); },
      no); function no(){ lock(false); msg.textContent=T('Δεν έγινε. Είσαι ακόμα συνδεδεμένος. Θέλει ίντερνετ. Δοκίμασε ξανά.','It did not work. You are still signed in. It needs internet. Try again.'); } }
  sh=B.sheet({title:all?T('Αποσύνδεση από όλα τα κινητά','Sign out of all phones'):T('Αποσύνδεση','Sign out'),body:body,onclose:function(){ alive=false; }}); check(); }
function unitsSheet(){ var body=h('div',{class:'bform'}), L={wind:T('Άνεμος','Wind'),wave:T('Κύμα','Waves'),depth:T('Βάθος','Depth'),temp:T('Θερμοκρασία','Temperature'),press:T('Πίεση','Pressure'),dist:T('Απόσταση','Distance'),coord:T('Συντεταγμένες','Coordinates')};
  Object.keys(L).forEach(function(k){ if(!U.options[k]) return; body.append(h('h3',{class:'h3',text:L[k]}),B.seg(U.options[k].map(function(o){ return [o[0],o[1]]; }),U.cfg[k],function(v){ U.set(k,v); B.emit('store','alkyon-units'); draw(); },L[k])); });
  sheetOf(T('Μονάδες','Units'),body); }
/* γραμμές με τα εικονίδια δεδομένων (εισαγωγή, αντίγραφο, εξαγωγές, έλεγχος) */
var DIC={fcsv:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 14.500c1.500-2 4-2 6 0-2 2-4.500 2-6 0zM15 14.500l1.500-1.200v2.400z"/>',imp:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 7v7m-3-3 3 3 3-3"/>',snd:'<path d="M4 5h16v10H4z"/><path d="M6 12l3-3 2 2 3-4 4 5"/><path d="M9 19h6M12 15v4"/>',bk:'<path d="M12 3v12m-4-4 4 4 4-4M5 21h14"/>',gx:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><path d="M12 7v5m-2-2 2 2 2-2"/>',xl:'<path d="M4 4h16v16H4zM4 10h16M10 4v16"/>',ck:'<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>'};
function drow(ic,t,sub,fn){ return h('button',{class:'li',type:'button',onclick:fn},h('span',{class:'ic',html:'<svg viewBox="0 0 24 24" aria-hidden="true">'+DIC[ic]+'</svg>'}),h('span',{class:'tx'},h('b',{text:t}),h('small',{text:sub})),B.icon('chev')); }
/* profile-tabs (1.14.146, Dinos 6/12 08:03): η εισαγωγή (plotter/GPS/ρολόι) και τα «Ψάρια φίλου» (CSV) στα «Τα δικά μου › Εξοπλισμός και συσκευές» */
function importRows(){ return [
    drow('imp',T('Εισαγωγή από plotter, GPS ή ρολόι','Import from a plotter, GPS or watch'),'GPX · KML · CSV · FIT · UDDF',function(){ if(B.importSheet) B.importSheet(); }),
    /* 1.14.37: «Ψάρια φίλου» (CSV), όχι στην Πρόγνωση */ window.AlkyonExt?drow('fcsv',T('Ψάρια φίλου (CSV)','A friend’s catches (CSV)'),T('Ως εποχιακή ένδειξη στις προτάσεις ειδών','As a seasonal hint in species suggestions'),function(){ var xc=null; try{ xc=AlkyonExt.card(function(){ B.emit('store','alkyon-fprof'); }); }catch(e){} if(xc){ xc.classList.remove('card'); sheetOf(T('Ψάρια φίλου','A friend’s catches'),h('div',null,xc)); } }):null]; }
function accountTab(page,s){
  page.append(s?accountCard(s):signInCard());
  privGroup(page,s);
  /* 1.9.6: πιο σύντομος «Λογαριασμός»: τα εργαλεία δεδομένων σε τρεις γραμμές που ανοίγουν φύλλο (ίδια κουμπιά μέσα) */
  var dcs=B.dataCards?B.dataCards():null, dm=dataCard();
  page.append(group(T('Δεδομένα','Data'),[
    /* profile-tabs (1.14.146): η εισαγωγή και τα «Ψάρια φίλου» πήγαν στα «Τα δικά μου › Εξοπλισμός και συσκευές» */
    bkRow(),
    B.geoSheet?drow('gx',T('Εξαγωγή σε GPX / KML','Export to GPX / KML'),T('Σημεία, ψάρια και διαδρομές για plotter ή Google Earth','Spots, catches and tracks for a plotter or Google Earth'),function(){ B.geoSheet(); }):null,
    dcs&&dcs[0]?drow('xl',T('Εξαγωγή σε Excel (CSV)','Export to Excel (CSV)'),T('Ψάρια ή έξοδοι σε αρχείο','Catches or trips in a file'),function(){ var d=B.dataCards(); pageOf(T('Εξαγωγή σε Excel (CSV)','Export to Excel (CSV)'),h('div',null,d[0])); }):null,
    (dcs&&dcs[2])||dm?drow('ck',T('Έλεγχος και συμπλήρωση δεδομένων','Check and fill in data'),T('Ασυνέπειες, καιρός σε παλιά ψάρια','Inconsistencies, weather for old catches'),function(){ var d=B.dataCards?B.dataCards():null, m=dataCard(); pageOf(T('Έλεγχος και συμπλήρωση','Check and fill in'),h('div',null,d&&d[2]?d[2]:null,m||null)); }):null]));
  if(s){ page.append(signOutCard()); page.append(deleteCard()); }   /* profile-tabs: 4 Αποσύνδεση · 5 Διαγραφή λογαριασμού χωριστά, στο τέλος */
}
/* 1.14.32: «Προφίλ και απόρρητο»: φωτογραφία προφίλ, Βοήθησε την πρόγνωση, αποκλεισμένοι (ήταν σκόρπια σε άλλες καρτέλες) */
function privGroup(page,s){ var nbl=(ls.get('alkyon-comm-block',[])||[]).length;
  page.append(group(T('Απόρρητο και κοινοποίηση','Privacy and sharing'),[
    B.contrib?swRow('contrib',T('Βοήθησε την πρόγνωση','Help the forecast'),function(on){ return on?T('Συμμετέχεις · ευχαριστούμε','Taking part · thank you'):T('Χωρίς το σημείο σου, όνομα ή φωτογραφίες','Without your spot, name or photos'); },B.contrib.on(),function(v){ if(v&&!C().session()) B.toast(T('Για να μετρήσουν τα ψάρια σου χρειάζεται δωρεάν λογαριασμός (Προφίλ).','A free account is needed for your catches to count (Profile).')); return B.contrib.set(v); },T('Να συμμετέχεις; Στέλνονται ψάρια και έξοδοι με τη γενική περιοχή, περίπου 10 km. Συνδέονται με τον λογαριασμό σου. Ποτέ το σημείο, το όνομά σου ή φωτογραφίες.','Take part? Catches and trips are sent with the general area, about 10 km. They are linked to your account. Never the spot, your name or photos.'),T('Να κλείσει; Σβήνονται μόνο όσα έστειλες για την πρόγνωση. Τα ψάρια και οι έξοδοί σου μένουν. Θέλει ίντερνετ.','Turn it off? Only what you sent for the forecast is deleted. Your catches and trips stay. It needs internet.')):null,
    (s&&B.snapConsent)?swRow('snap',T('Ακρίβεια της πρόγνωσης','Forecast accuracy'),function(){ return T('Κρατά τι προέβλεψε σε κάθε έξοδό σου','Keeps what it predicted for each trip'); },B.snapConsent.on(),B.snapConsent.set,T('Να κρατιέται; Τι έδειχνε ο Δείκτης στην αρχή κάθε εξόδου, στον λογαριασμό σου. Χωρίς θέση και όνομα.','Keep it? What the Index showed at the start of each trip, in your account. No position and no name.'),T('Να κλείσει; Σβήνεται μόνο τι είχε προβλέψει σε κάθε έξοδο. Τα ψάρια και οι έξοδοί σου μένουν. Θέλει ίντερνετ.','Turn it off? Only what it predicted for each trip is deleted. Your catches and trips stay. It needs internet.')):null,
    (window.AKN&&window.AKN.crash)?crashRow():null,
    trow(T('Τι στέλνεται','What is sent'),T('Αναλυτικά, και πώς σταματά','In detail, and how to stop it'),whatPage),
    trow(T('Πολιτική απορρήτου και όροι','Privacy policy and terms'),'',function(){ sheetOf(T('Πολιτική απορρήτου και όροι','Privacy policy and terms'),h('div',{class:'list'},trow(T('Πολιτική απορρήτου','Privacy policy'),'',function(){ openExt('privacy'); }),trow(T('Όροι χρήσης','Terms of use'),'',function(){ openExt('terms'); }))); }),
    nbl?row('block',T('Αποκλεισμένοι χρήστες','Blocked users'),String(nbl),null,blockedSheet):null])); }
function trow(t,sub,fn){ return h('button',{class:'li accrow',type:'button',onclick:fn},h('span',{class:'tx'},h('b',{text:t}),sub?h('small',{text:sub}):null),B.icon('chev')); }
/* γραμμή-διακόπτης: πατιέται όλη. Το κλείσιμο ρωτά πρώτα (σβήνει από τον server) και λέει αν σβήστηκαν πραγματικά */
function swRow(k,t,sub,on,set,onAsk,offAsk){ var cb=h('input',{type:'checkbox',role:'switch',checked:!!on}), sm=h('small',{text:sub(!!on)});
  cb.addEventListener('change',function(){ var v=cb.checked, fin=function(){ sm.textContent=sub(cb.checked); };
    if(v){ cb.checked=false; B.ask(onAsk,[T('Ναι','Yes'),T('Άκυρο','Cancel')],false).then(function(y){ if(!y) return; cb.checked=true; fin(); set(true); }); return; }   /* συγκατάθεση: λέει τι στέλνεται πριν ανοίξει */
    cb.checked=true; B.ask(offAsk,[T('Κλείσε το','Turn it off'),T('Άκυρο','Cancel')],false).then(function(y){ if(!y) return; cb.checked=false; fin(); Promise.resolve(set(false)).then(function(ok){ B.toast(B.optOutText(ok)+' '+T('Ισχύει για αυτό το κινητό. Κλείσ’ το και στο άλλο.','This is for this phone only. Turn it off on your other phone too.'),7000); }); }); });
  return h('label',{class:'li tg swrow',data:{k:k}},h('span',{class:'tx'},h('b',{text:t}),sm),cb); }
/* m-crash (Dinos 15/12/2026 21:54): αναφορές καταρρεύσεων (Sentry ΕΕ), ανοιχτές από προεπιλογή· μόνο στην εφαρμογή Android/iPhone.
   m-profile-acc: το κλειστό σταματά ΜΟΝΟ αυτές· τα σφάλματα μέσα στην εφαρμογή (errlog.js) στέλνονται ακόμα, και το λέει */
function crashRow(){ var A=window.AKN.crash, cb=h('input',{type:'checkbox',role:'switch',checked:true});
  try{ A.get().then(function(r){ cb.checked=!r||r.on!==false; },function(){}); }catch(e){}
  cb.addEventListener('change',function(){ var v=cb.checked; Promise.resolve().then(function(){ return A.set({on:v}); }).then(function(){ B.toast(v?T('Ανοιχτό από την επόμενη εκκίνηση','On from the next start'):T('Κλειστό. Τα λάθη μέσα στην εφαρμογή στέλνονται ακόμα.','Off. Errors inside the app are still sent.'),5000); },function(){ cb.checked=!v; B.toast(T('Δεν άλλαξε. Δοκίμασε ξανά.','It did not change. Try again.')); }); });
  return h('label',{class:'li tg swrow crashrow',data:{k:'crash'}},h('span',{class:'tx'},h('b',{text:T('Αναφορές όταν η εφαρμογή κλείνει μόνη της','Reports when the app closes by itself')}),h('small',{text:T('Τύπος κινητού, έκδοση, μνήμη, μπαταρία και σημείο του λάθους','Phone model, version, memory, battery and where it failed')})),cb); }
/* «Τι στέλνεται»: μόνο ό,τι φαίνεται στον κώδικα (contrib.js rowOf, trip-extra.js, AlkCrashPlugin / AppDelegate, errlog.js) */
function whatPage(){ var S=function(t,a){ return h('section',{class:'card whatc'},h('h2',{text:t}),h('ul',null,a.map(function(x){ return h('li',{text:x}); }))); };
  pageOf(T('Τι στέλνεται','What is sent'),h('div',{class:'whatpg'},
    S(T('Βοήθησε την πρόγνωση','Help the forecast'),[
      T('Για κάθε ψάρι, και για όσα έχασες: είδος, ώρα, πόσα, μήκος, βάθος, τεχνική, δόλωμα ή τεχνητό, καιρός και πίεση.','For each catch, and each fish you lost: species, time, how many, length, depth, technique, bait or lure, weather and pressure.'),
      T('Για κάθε έξοδο: αρχή και τέλος, στόχοι, πόσα ψάρια, πώς ήταν το ψάρεμα.','For each trip: start and end, targets, how many fish, how the fishing was.'),
      T('Μόνο η γενική περιοχή, περίπου 10 km. Ποτέ το σημείο, το όνομά σου, σημειώσεις ή φωτογραφίες.','Only the general area, about 10 km. Never the spot, your name, notes or photos.'),
      T('Συνδέονται με τον λογαριασμό σου. Οι άλλοι βλέπουν μόνο σύνολα, όλων μαζί ή της παρέας σου. Ψάρι που έβαλες «Ιδιωτικό» δεν στέλνεται.','They are linked to your account. Others only see totals, for everyone or for your group of friends. A catch marked “Private” is not sent.'),
      T('Ξεκινά κλειστό. Όταν το κλείσεις, σβήνονται όσα έστειλες.','It starts off. When you turn it off, what you sent is deleted.')]),
    S(T('Ακρίβεια της πρόγνωσης','Forecast accuracy'),[
      T('Τι έδειχνε ο Δείκτης στην αρχή κάθε εξόδου, για να μετράμε αν έπεσε μέσα.','What the Index showed at the start of each trip, to measure whether it was right.'),
      T('Χωρίς θέση και όνομα. Μένει στον λογαριασμό σου.','No position and no name. It stays in your account.'),
      T('Ξεκινά κλειστό. Όταν το κλείσεις, σβήνεται. Ο Δείκτης μέσα στις εξόδους σου μένει.','It starts off. When you turn it off, it is deleted. The Index inside your trips stays.')]),
    (window.AKN&&window.AKN.crash)?S(T('Αναφορές όταν η εφαρμογή κλείνει μόνη της','Reports when the app closes by itself'),[
      T('Τύπος κινητού, λειτουργικό, έκδοση, κατάσταση του κινητού εκείνη τη στιγμή (π.χ. μνήμη, μπαταρία) και σημείο του λάθους.','Phone model, system, version, the state of the phone at that moment (e.g. memory, battery) and where it failed.'),
      T('Χωρίς λογαριασμό και θέση. Πηγαίνουν στο Sentry, με αποθήκευση στην ΕΕ (Φρανκφούρτη).','No account and no position. They go to Sentry, stored in the EU (Frankfurt).'),
      T('Ξεκινά ανοιχτό. Το κλείνεις από τον διακόπτη.','It starts on. You turn it off with the switch.')]):null,
    S(T('Στέλνεται πάντα','Always sent'),[
      T('Όταν κάτι χαλάσει ή κολλήσει μέσα στην εφαρμογή: το μήνυμα και τα τεχνικά στοιχεία του λάθους, η σελίδα, ο τύπος του κινητού και η έκδοση. Αν είσαι συνδεδεμένος, μαζί με τον λογαριασμό σου.','When something breaks or freezes inside the app: the error message and its technical details, the page, the phone model and the version. If you are signed in, together with your account.'),
      T('Με λογαριασμό: ψάρια, έξοδοι, σημεία, εξοπλισμός, φωτογραφίες και ρυθμίσεις ανεβαίνουν στον λογαριασμό σου. Κάθε έξοδος κρατά και τον Δείκτη για τις ώρες της.','With an account: catches, trips, spots, tackle, photos and settings are uploaded to your account. Each trip also keeps the Index for its hours.'),
      T('Για πρόγνωση και χάρτη: η θέση που κοιτάς πάει στις υπηρεσίες καιρού και χάρτη.','For the forecast and the map: the position you look at goes to the weather and map services.'),
      T('Σε έξοδο με ειδοποίηση επαφής: ώρα επιστροφής, θέση και μπαταρία, για να ειδοποιηθεί η επαφή σου αν αργήσεις.','On a trip with a contact alert: return time, position and battery, so your contact is alerted if you are late.')]),
    h('div',{class:'list'},trow(T('Πολιτική απορρήτου','Privacy policy'),T('Όλα αναλυτικά','Everything in detail'),function(){ openExt('privacy'); })))); }
/* ---------- λογαριασμός ---------- */
function accountCard(s){
  var c=h('section',{class:'card acc'}), st=C().state();
  var nm=(s.name||'').trim(), ch=(nm||s.email||'?').charAt(0).toUpperCase();
  /* forms-1202: «Sign in with Apple» με απόκρυψη email δίνει …@privaterelay.appleid.com· γράφουμε τι είναι αντί για τη διεύθυνση */
  var relay=/@privaterelay\.appleid\.com$/i.test(s.email||'');
  var inf=function(t,v,x){ return h('div',{class:'li accrow'+(x?' coderow':'')},h('span',{class:'tx'},h('b',{text:t}),v),x||null); };
  var L=h('div',{class:'acclist'},inf('Email',h('small',{class:'accmail',title:s.email||'',text:relay?T('Σύνδεση με Apple · κρυφό email (η Apple προωθεί τα μηνύματα στο δικό σου)','Signed in with Apple · hidden email (Apple forwards messages to yours)'):(s.email||'')})),
    trow(T('Το όνομά σου','Your name'),nm||T('Δεν έχεις βάλει. Οι φίλοι σε βλέπουν «Φίλος».','Not set. Friends see you as “Friend”.'),function(){ namePage(nm); }),
    trow(T('Φωτογραφία προφίλ','Profile photo'),T('Φαίνεται στις αναρτήσεις και στα σχόλιά σου','Shown on your posts and comments'),function(){ avSheet(s); }));
  /* dls-data 1.14.220: για τη λίστα testers · m-profile-acc: «Κωδικός υποστήριξης» (8 πρώτα ψηφία του αναγνωριστικού, δεν δίνει πρόσβαση) */
  try{ var uidS=String((C().session()||{}).uid||'').replace(/[^0-9a-f]/gi,'').slice(0,8); if(uidS) L.append(inf(T('Κωδικός υποστήριξης','Support code'),h('small',null,h('span',{class:'accid',text:uidS}),T(' · Για όταν ζητάς βοήθεια. Δεν είναι κωδικός εισόδου.',' · For when you ask for help. It is not a password.')),
    h('button',{class:'btn',type:'button','aria-label':T('Αντιγραφή κωδικού υποστήριξης','Copy support code'),text:T('Αντιγραφή','Copy'),onclick:function(){ var ok=function(){ B.toast(T('Αντιγράφηκε: ','Copied: ')+uidS); }, no=function(){ B.toast(T('Ο κωδικός είναι ','The code is ')+uidS,6000); }; try{ navigator.clipboard.writeText(uidS).then(ok,no); }catch(e){ no(); } }}))); }catch(e){}
  c.append(h('h2',{text:T('Λογαριασμός','Account')}),L);
  /* η ώρα συγχρονισμού φαίνεται ήδη στην κεφαλίδα· εδώ μόνο πρόοδος ή σφάλμα */
  var sm=h('p',{class:'sub syncmsg'+(st.err?' bad':''),hidden:!st.err,text:st.err?st.msg:''});
  var sb=h('button',{class:'btn full',type:'button',html:B.iconSvg('refresh')+'<span>'+T('Συγχρονισμός τώρα','Sync now')+'</span>',onclick:function(){ sb.disabled=true; C().sync(true).then(function(){ sb.disabled=false; draw(); }); }});
  c.append(sm,sb);
  return c;
}
function namePage(nm){ var sh, ni=h('input',{type:'text',maxlength:'40',value:nm,placeholder:T('Το όνομά σου','Your name'),autocomplete:'name','aria-label':T('Το όνομά σου','Your name')}), b=h('button',{class:'btn pri full',type:'button',text:T('Αποθήκευση','Save'),onclick:function(){ b.disabled=true; C().setName(ni.value.trim()).then(function(){ sh.close(); B.toast(T('Το όνομα αποθηκεύτηκε.','Name saved.')); draw(); }).catch(function(e){ b.disabled=false; B.toast(C().errText(e)); }); }});
  sh=pageOf(T('Το όνομά σου','Your name'),h('div',{class:'bform'},h('p',{class:'sub',text:T('Έτσι σε βλέπουν οι φίλοι σου, και στις αναρτήσεις και στα σχόλιά σου.','This is how your friends see you, and on your posts and comments.')}),ni,b)); }
/* αποσύνδεση και διαγραφή: χωριστά, στο τέλος της καρτέλας */
function signOutCard(){ return h('section',{class:'card accx accout'},h('button',{class:'btn full',type:'button',text:T('Αποσύνδεση','Sign out'),onclick:function(){ signOutSheet(false); }}),h('button',{class:'linkbtn outall',type:'button',text:T('Έχασες συσκευή; Αποσύνδεση από όλες','Lost a device? Sign out of all'),onclick:function(){ signOutSheet(true); }})); }
function deleteCard(){ return h('section',{class:'card accx accdel'},h('p',{class:'sub',text:T('Διαγράφει τον λογαριασμό και ό,τι έχει ανέβει σε αυτόν. Δεν αναιρείται.','Deletes the account and everything uploaded to it. It cannot be undone.')}),h('button',{class:'linkbtn danger',type:'button',text:T('Διαγραφή λογαριασμού','Delete account'),onclick:delAccount})); }
function signInCard(){ var c=h('section',{class:'card acc'}); c.append(B.authForm({done:draw})); return c; } /* 1.4.0: account.js */

/* συμπλήρωση δεδομένων παλιών ψαριών (ίδιες λειτουργίες με την κλασική: ιστορικός καιρός, πίεση και άνεμος ±30′) */
function dataCard(){ var rows=(window.AlkyonSeaRows||[]).map(function(f){ try{ return f(); }catch(e){ return null; } }).filter(Boolean); if(!rows.length) return null;
  var c=h('section',{class:'card seafill'},h('h2',{text:T('Συμπλήρωση δεδομένων','Fill in missing data')}),h('p',{class:'sub',style:{margin:'-4px 0 6px'},text:T('Για ψάρια με θέση που καταγράφηκαν χωρίς καιρό. Εκτίμηση μοντέλου (Open-Meteo), όχι μέτρηση.','For catches with a position that were logged without weather. A model estimate (Open-Meteo), not a measurement.')}));
  rows.forEach(function(r){ c.append(r); }); return c; }
/* m-profile-acc: δύο αντίγραφα, δύο ημερομηνίες. Το «!» αφορά το ΑΡΧΕΙΟ (αυτό έχει φωτογραφίες και ανοίγει χωρίς λογαριασμό): πάνω από 30 μέρες ΚΑΙ νεότερες καταχωρίσεις ΚΑΙ ανοιχτή η υπενθύμιση· ποτέ σε έξοδο. */
var BKREM='alkyon-bkrem', BKD=30*864e5;
function bkState(){ var lb=+ls.get('alkyon-lastbackup',0)||0, cb=B.cloudBackup&&C().session()?B.cloudBackup.status():{}, now=Date.now(), nw=0, first=0;
  ['bites','trips','spots','tackle'].forEach(function(k){ B.store.raw(k).forEach(function(o){ if(!o||o.deleted) return; var u=+o._u||0; if(u>nw) nw=u; if(u&&(!first||u<first)) first=u; }); });
  var on=ls.get(BKREM,true)!==false, trip=false; try{ trip=!!(B.trip&&B.trip.active&&B.trip.active()); }catch(e){}
  return {file:lb,auto:+cb.at||0,days:lb?Math.floor((now-lb)/864e5):0,rem:on,empty:!first,warn:on&&!trip&&!!first&&(lb?now-lb>BKD&&nw>lb:now-first>BKD)}; }
function bkDay(t){ return new Date(t).toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'numeric'}); }
function bkSub(x){ if(x.empty&&!x.file&&!x.auto) return T('Δεν έχει γίνει ακόμα','Not done yet');
  if(x.warn) return x.file?T('Παλιό αρχείο, ','Old file, ')+x.days+T(' μέρες',' days'):T('Δεν έχεις κάνει ακόμα αρχείο','You have not made a file yet');
  return [C().session()?T('Αυτόματο ','Automatic ')+(x.auto?bkDay(x.auto):'–'):null,T('Αρχείο ','File ')+(x.file?bkDay(x.file):'–')].filter(Boolean).join(' · '); }
function bkRow(){ var x=bkState(), r=drow('bk',T('Αντίγραφο ασφαλείας','Backup'),bkSub(x),backupPage); r.classList.add('bkrow'); if(x.warn){ r.classList.add('warn'); r.insertBefore(h('span',{class:'bkbang',role:'img','aria-label':T('Προσοχή','Attention'),text:'!'}),r.lastChild); } return r; }
function backupPage(only){ only=only===true; var box=h('div',{class:'bkpg'}); function paint(){ box.replaceChildren(backupCard(paint,only)); }   /* only: από τη διαγραφή λογαριασμού, μόνο το αρχείο (το αυτόματο σβήνεται μαζί με τον λογαριασμό) */ paint(); pageOf(T('Αντίγραφο ασφαλείας','Backup'),box); }
function backupCard(again,only){ var x=bkState();
  var c=h('section',{class:'card'},h('h2',{text:T('Αρχείο που κρατάς εσύ','A file you keep')}),
    h('p',{class:'sub',text:T('Με φωτογραφίες. Ανοίγει σε άλλο κινητό, και χωρίς λογαριασμό.','With photos. Opens on another phone, even without an account.')}),
    h('p',{class:x.warn?'accwarn':'sub',text:x.file?T('Τελευταίο: ','Last: ')+new Date(x.file).toLocaleDateString(EN?'en-GB':'el-GR')+(x.warn?T(' · δεν έχει τις νεότερες καταχωρίσεις σου',' · it does not have your newer entries'):''):T('Δεν έχεις κάνει ακόμα αρχείο.','You have not made a file yet.')}));
  var file=h('input',{type:'file',accept:'application/json,.json',class:'vh'});
  /* native-files (1.14.134): στην εφαρμογή το αρχείο δεν «κατεβαίνει»· ανοίγει το μενού του κινητού για να διαλέξεις πού θα μπει */
  var ex=h('button',{class:'btn pri',type:'button',text:T('Φτιάξε αρχείο','Save a file'),onclick:function(){ ex.disabled=true; ex.textContent=T('Ετοιμάζω το αντίγραφο…','Preparing the backup…');
    var done=function(){ ex.disabled=false; ex.textContent=T('Φτιάξε αρχείο','Save a file'); };
    B.backup.exportAll().then(function(how){ done(); B.toast(how==='cancel'?T('Το αντίγραφο δεν αποθηκεύτηκε: έκλεισες το μενού.','The backup was not saved: you closed the menu.'):how==='shared'?T('Το αντίγραφο αποθηκεύτηκε εκεί που διάλεξες.','The backup was saved where you chose.'):T('Το αντίγραφο κατέβηκε.','Backup downloaded.')); if(again&&how!=='cancel') again(); draw(); }).catch(function(){ done(); B.toast(T('Το αντίγραφο απέτυχε.','Backup failed.')); }); }});
  var exHint=window.AKN?h('small',{class:'muted',style:{display:'block',margin:'6px 0 0'},text:T('Θα ανοίξει το μενού του κινητού: διάλεξε «Αποθήκευση στη συσκευή», Drive, Αρχεία ή email.','Your phone’s menu will open: choose “Save to device”, Drive, Files or email.')}):null;
  var im=h('button',{class:'btn',type:'button',text:T('Επαναφορά από αρχείο','Restore from file'),onclick:function(){ file.click(); }});
  file.addEventListener('change',function(){ var f=file.files&&file.files[0]; file.value=''; if(!f) return; B.backup.importFile(f).then(function(n){ B.toast(T('Επαναφέρθηκαν ','Restored ')+n+T(' εγγραφές.',' records.')); }).catch(function(){ B.toast(T('Το αρχείο δεν διαβάστηκε.','The file could not be read.')); }); });
  c.append(h('div',{class:'acts'},ex,im)); if(exHint) c.append(exHint); c.append(file); if(only) return h('div',null,c);
  var rc=h('input',{type:'checkbox',role:'switch',checked:x.rem}); rc.addEventListener('change',function(){ ls.set(BKREM,rc.checked); if(again) again(); draw(); });
  var c2=B.cloudBackupRow?h('section',{class:'card'},B.cloudBackupRow()):null; /* v31z550 */
  return h('div',null,c,h('div',{class:'list'},h('label',{class:'li tg swrow',data:{k:'bkrem'}},h('span',{class:'tx'},h('b',{text:T('Υπενθύμιση για αντίγραφο','Backup reminder')}),h('small',{text:T('Δείχνει «!» όταν το αρχείο περάσει τις 30 μέρες και έχεις νέες καταχωρίσεις','Shows “!” when the file is over 30 days old and you have new entries')})),rc)),c2,
    h('details',{class:'card bkinc'},h('summary',{text:T('Τι περιλαμβάνει','What it includes')}),h('p',{text:T('Ψάρια, έξοδοι, σημεία, εξοπλισμός, εργαλεία, σκάφη, σχέδια και ρυθμίσεις. Το αρχείο έχει και τις φωτογραφίες.','Catches, trips, spots, tackle, gear, boats, plans and settings. The file has the photos too.')}),h('p',{text:T('Δεν έχει: αναρτήσεις, φίλους, μηνύματα, σύνδεση ρολογιού.','Not included: posts, friends, messages, watch link.')}))); }
B.view('profile',{title:T('Προφίλ','Profile'),mount:function(el){ root=el; draw(); },unmount:function(){ root=null; },resume:function(){ draw(); }});
B.on('sync',function(){ if(!root) return; var st=C().state(), busy=/…$/.test(st.msg||''), m=root.querySelector('.syncmsg');
  if(m){ m.hidden=!(busy||st.err); m.textContent=(busy||st.err)?st.msg:''; m.classList.toggle('bad',!!st.err); }
  if(!busy){ var hd=root.querySelector('.phead'); if(hd) try{ hd.replaceWith(head(C().session())); }catch(e){} } });
B.on('store',function(k){ if(root&&k==='alkyon-comm-avatar') try{ draw(); }catch(e){} }); /* forms-1202 */
var quiet=0; B.on('store',function(k){ if(root&&k==='alkyon-sess'){ quiet=1; try{ draw(); } finally{ quiet=0; } } });   /* 26/11/2026: χωρίς «σβήσιμο-άναμμα» στον συγχρονισμό */
})();
