/* Alkyon 4 · 1.14.0: SOS σε κοντινά σκάφη
   - Όταν πατάς SOS (στην έξοδο), εκτός από την επαφή ασφαλείας, η θέση σου γράφεται στο sos_alerts και ο server στέλνει push
     σε όσους είναι στη θάλασσα έως 10 ναυτικά μίλια (ζωντανή έξοδος ή έξοδος με ασφάλεια). Ανανεώνεται κάθε λεπτό όσο είναι ενεργό.
   - Όποιος έχει έξοδο σε εξέλιξη ή ανοιχτό χάρτη βλέπει τα ενεργά SOS (κόκκινο σημάδι) και, αν είναι κοντά, μεγάλη ειδοποίηση με «Πήγαινε εκεί».
   - Η θέση φαίνεται μόνο όσο είναι ενεργό το SOS (έως 6 ώρες). «Είμαι καλά» το σταματά και ειδοποιεί όσους ειδοποιήθηκαν.
   Δεν αντικαθιστά το 112 / VHF κανάλι 16.
   r-sos (15/12/2026): ο αριθμός δεν είναι πια σταθερά 112. Βγαίνει από το AlkyonRegion.emergency() (packs/emergency.json, ~240 χώρες·
   χώρα από GPS → τελευταίο σημείο → ρύθμιση → 112). Το φύλλο βοήθειας (SOS και MOB) με σειρά: VHF κανάλι 16 / DSC → θέση με μεγάλα
   γράμματα → κλήση (γενικός αριθμός, λιμενικό, άλλοι) → «ειδοποιεί τις επαφές σου, δεν είναι υπηρεσία έκτακτης ανάγκης». */
(function(){
var B=window.AK, h=B.h, T=B.T, ls=B.ls;
var FN='https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/sos-alert', KEY='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
var K='alkyon-sos-me', SEEN='alkyon-sos-seen', NEAR_KM=18.52, upT=0, pollT=0, LIST=[], bar=null;
function C(){ return B.cloud; } function sess(){ return C()&&C().session&&C().session(); }
function mine(){ return ls.get(K,null); }
function hav(a,b,c,d){ var R=Math.PI/180, x=Math.pow(Math.sin((c-a)*R/2),2)+Math.cos(a*R)*Math.cos(c*R)*Math.pow(Math.sin((d-b)*R/2),2); return 12742*Math.asin(Math.sqrt(x)); }
function brg(a,b,c,d){ var R=Math.PI/180, y=Math.sin((d-b)*R)*Math.cos(c*R), x=Math.cos(a*R)*Math.sin(c*R)-Math.sin(a*R)*Math.cos(c*R)*Math.cos((d-b)*R); return (Math.atan2(y,x)/R+360)%360; }
var CMP=B.EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function nm(km){ return B.num(km/1.852,1)+T(' ν.μ.',' nm'); }
function fix(){ try{ var f=B.trip&&B.trip.fix&&B.trip.fix(); if(f&&f.lat!=null) return f; }catch(e){} var p=ls.get('alkyon-v4-pos',null); return p&&typeof p.lat==='number'&&Date.now()-(p.t||0)<30*60000?p:null; }
/* ---------- αριθμοί έκτακτης ανάγκης της χώρας (r-sos) ---------- */
function em(p){ try{ if(window.AlkyonRegion&&AlkyonRegion.emergency) return AlkyonRegion.emergency({pos:p||fix()}); }catch(e){} return {call:['112'],v:false,vhf:16,dsc:true,source:'fallback'}; }
function primary(p){ return em(p).call[0]; }
function tel(n){ return 'tel:'+String(n).replace(/[^\d+]/g,''); }
function show(n){ n=String(n); if(n.charAt(0)!=='+') return n; return n.replace(/^(\+\d{3})(\d{2})(\d{3})(\d+)$/,'$1\u00a0$2\u00a0$3\u00a0$4'); }   /* χωρίς σπάσιμο γραμμής μέσα στον αριθμό */
/* θέση σε μοίρες και λεπτά (όπως στο VHF), και δεκαδικά */
function dm(v,pos,neg){ var a=Math.abs(v), d=Math.floor(a), m=(a-d)*60; return d+'°'+B.num(m,3).replace(/^(\d)([.,])/,'0$1$2')+'′'+(v>=0?pos:neg); }
function posTxt(p){ return dm(p.lat,T('Β','N'),T('Ν','S'))+'  '+dm(p.lon,T('Α','E'),T('Δ','W')); }
function seaName(x){ return Array.isArray(x.n)?(B.EN?x.n[1]:x.n[0]):(x.n||T('Λιμενικό','Coast guard')); }
function callBtns(e){ var out=[h('a',{class:'btn pri full sosc soscall',href:tel(e.call[0])},h('b',{text:'📞 '+T('Κάλεσε ','Call ')+show(e.call[0])}),h('small',{text:(e.police&&e.police===e.call[0]&&(e.amb||e.fire))?T('Αστυνομία (έκτακτη ανάγκη)','Police (emergency)'):T('Έκτακτη ανάγκη','Emergency services')}))]; /* m-emg-b1: όπου ο πρώτος αριθμός είναι της αστυνομίας και υπάρχουν χωριστοί για ασθενοφόρο / πυροσβεστική (Ισραήλ 100), το κουμπί λέει ποιος απαντά */
  (e.sea||[]).forEach(function(x){ out.push(h('a',{class:'btn full sosc',href:tel(x.tel)},h('b',{text:'⚓ '+T('Κάλεσε ','Call ')+seaName(x)+(x.v===false?' *':'')}),h('small',{text:show(x.tel)}))); if(Array.isArray(x.note)&&x.note[B.EN?1:0]) out.push(h('p',{class:'sub sosnote',text:x.note[B.EN?1:0]})); /* m-emg-b1: σημείωση ανά ναυτικό αριθμό (Ισπανία 900: ίσως όχι από ξένη SIM) */ });
  var more=[]; e.call.slice(1).forEach(function(n){ more.push([T('Επίσης','Also'),n]); });
  [['police',T('Αστυνομία','Police')],['amb',T('Ασθενοφόρο','Ambulance')],['fire',T('Πυροσβεστική','Fire')]].forEach(function(k){ var n=e[k[0]]; if(n&&e.call.indexOf(n)<0&&!more.some(function(m){ return m[1]===n; })) more.push([k[1],n]); });
  if(Array.isArray(e.note)&&e.note[B.EN?1:0]) out.push(h('p',{class:'sub sosnote',text:e.note[B.EN?1:0]})); /* m-emg-b1: σημείωση χώρας (π.χ. Τουρκία: στο 112 απαντά και η Ακτοφυλακή) */
  if(more.length) out.push(h('p',{class:'sub sosmore'},...more.map(function(m,i){ return [i?' · ':'',m[0]+' ',h('a',{href:tel(m[1]),text:show(m[1])})]; }).flat()));
  if(!e.v||(e.sea||[]).some(function(x){ return x.v===false; })) out.push(h('p',{class:'note',text:(e.v?'* ':'')+T('Οι αριθμοί δεν έχουν επιβεβαιωθεί από επίσημη πηγή· έλεγξε τοπικά.','These numbers are not confirmed by an official source; check locally.')}));
  return out; }
function disclaimer(e){ return h('p',{class:'note sosdisc',text:T('Το SOS του Alkyon ειδοποιεί τις επαφές σου. Δεν είναι υπηρεσία έκτακτης ανάγκης και δεν αντικαθιστά το VHF 16 / ','Alkyon SOS alerts your contacts. It is not an emergency service and does not replace VHF 16 / ')+e.call[0]+' / EPIRB.'}); }
function call(phase){ var s=sess(); if(!s) return Promise.resolve(null);
  return fetch(FN,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify({action:'sos',phase:phase,lang:B.EN?'en':'el'})}).then(function(r){ return r.json(); }).catch(function(){ return null; }); }
function put(p,status,fresh){ var s=sess(); if(!s) return Promise.reject(new Error('nosess')); var m=mine()||{};
  var row={user_id:s.uid,id:m.id||('sos-'+Date.now().toString(36)),name:(s.name||'').slice(0,40)||null,lat:+(+p.lat).toFixed(5),lon:+(+p.lon).toFixed(5),status:status,at:new Date().toISOString()};
  if(fresh){ row.created_at=row.at; row.notified=0; }
  return C().rest('sos_alerts',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(row)}).then(function(r){ if(!r.ok) throw new Error(r.status); return row; }); }
/* ---------- αποστολή ---------- */
function start(o){ o=o||{}; var p=fix();
  if(!p){ B.toast(T('Δεν υπάρχει θέση GPS ακόμα. Κάλεσε ','No GPS position yet. Call ')+primary()+T(' / VHF 16 και περιέγραψε πού είσαι.',' / VHF 16 and describe where you are.'),9000); if(!o.quiet) helpSheet(null); return Promise.resolve(false); }
  if(!sess()){ if(o.quiet) return Promise.resolve(false); helpSheet(p,T('Δεν είσαι συνδεδεμένος, οπότε δεν μπορεί να ειδοποιήσει τα κοντινά σκάφη. Ειδοποιείται μόνο η επαφή ασφαλείας.','You are not signed in, so nearby boats cannot be alerted. Only your safety contact is notified.')); return Promise.resolve(false); }
  var id='sos-'+Date.now().toString(36); ls.set(K,{id:id,t:Date.now(),lat:p.lat,lon:p.lon});
  return put(p,'active',true).then(function(){ paintBar(); keepUpdating(); if(!o.quiet) helpSheet(p); return call('start'); }).then(function(r){
      if(r&&r.ok){ var mm0=mine(); if(mm0){ mm0.sent=1; ls.set(K,mm0); } } if(r&&r.ok) B.toast(r.people?T('SOS στάλθηκε σε ','SOS sent to ')+r.people+T(' κοντινά σκάφη.',' nearby boats.'):T('SOS ενεργό. Δεν βρέθηκε άλλο σκάφος με Alkyon κοντά σου αυτή τη στιγμή· όσοι έρθουν θα το δουν. Κάλεσε '+primary(p)+' / VHF 16.','SOS active. No other boat with Alkyon is near you right now; anyone who comes will see it. Call '+primary(p)+' / VHF 16.'),10000); return true; })
    .catch(function(){ B.toast(T('Δεν στάλθηκε στα κοντινά σκάφη (σύνδεση). Ξαναδοκιμάζει. Κάλεσε '+primary(p)+' / VHF 16.','Could not reach nearby boats (connection). Retrying. Call '+primary(p)+' / VHF 16.'),9000); keepUpdating(); paintBar(); return false; }); }
function keepUpdating(){ clearInterval(upT); upT=setInterval(function(){ var m=mine(); if(!m){ clearInterval(upT); return; } var p=fix(); if(!p) return; put(p,'active',false).then(function(){ if(!m.sent) call('start').then(function(r){ if(r&&r.ok){ var mm=mine(); if(mm){ mm.sent=1; ls.set(K,mm); } } }); }).catch(function(){}); },60000); }
function ok(){ var m=mine(); if(!m) return Promise.resolve(); var p=fix()||{lat:m.lat,lon:m.lon}; clearInterval(upT); ls.set(K,null); paintBar();
  return put(p,'ok',false).then(function(){ return call('ok'); }).then(function(){ B.toast(T('SOS έληξε. Όσοι ειδοποιήθηκαν μαθαίνουν ότι είσαι καλά.','SOS ended. Those alerted are told you are OK.'),7000); }).catch(function(){}); }
/* o: {kind:'sos'|'mob', contact: συνάρτηση «στείλε στην επαφή» (όταν δεν ειδοποιείται αυτόματα), auto: η επαφή ειδοποιείται αυτόματα, go: πήγαινε στο σημείο MOB}
   Σχεδίαση (Dinos 15/12 13:26: «ρώτα και το ChatGPT για το σχεδιαστικό»· κριτική ChatGPT 15/12): τίτλος-πράξη, MOB πρώτα «ρίξε σωσίβιο · μην τον χάσεις από τα μάτια σου»,
   VHF 16 «πες MAYDAY» + DSC «στον ασύρματο», θέση με ώρα (GPS ή «τελευταία γνωστή» με ηλικία), «Κάλεσε 112» 64 px, χωρίς «ισχύει παντού». */
function age(p){ var t=p&&+p.t; return t>0?Math.round((Date.now()-t)/60000):null; }
function helpSheet(p,note,o){ o=o||{}; var e=em(p), mob=o.kind==='mob', cp=null, ag=age(p);
  var body=h('div',{class:'bform sosh'+(mob?' sosmob':'')},
    note?h('p',{class:'wn',text:note}):null,
    mob?h('p',{class:'sosact'},h('b',{text:T('Ρίξε σωσίβιο · νεκρά η μηχανή κοντά του','Throw a lifebuoy · neutral near them')}),h('span',{text:T('Μην τον χάσεις από τα μάτια σου· δείξε τον με το χέρι.','Keep your eyes on the person; point at them.')}),B.mobSearch&&B.mobSearch()&&B.mobRig?h('span',{class:'sosrig',text:B.mobRig()}):null):null,
    h('div',{class:'sosvhf'},h('b',{text:'VHF '+T('κανάλι 16 · πες MAYDAY','channel 16 · call MAYDAY')}),
      h('span',{text:T('Αν ο ασύρματος έχει DSC: κράτα πατημένο το κόκκινο κουμπί DISTRESS (στον ασύρματο, όχι εδώ).','If your radio has DSC: press and hold its red DISTRESS button (on the radio, not here).')})),
    mob?h('p',{class:'sub',text:T('Πριν τον ανεβάσεις, σβήσε τη μηχανή όταν είναι ασφαλές.','Before you lift them aboard, stop the engine when it is safe.')}):null,
    p?h('div',{class:'sospos'},h('small',{text:(mob?T('Θέση MOB','MOB position'):ag!=null&&ag>5?T('Τελευταία γνωστή θέση','Last known position'):T('Η θέση σου','Your position'))+(ag!=null?(ag>5?T(' · πριν ',' · ')+ag+T(' λεπτά',' min ago'):' · GPS '+(function(d){ return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); })(new Date(+p.t)) /* m-safety-ui: πριν B.hm(ms) έδινε λάθος ώρα (το B.hm θέλει λεπτά της μέρας) */):'')}),
      h('b',{text:posTxt(p)}),
      h('small',{text:B.num(p.lat,5)+', '+B.num(p.lon,5)}),
      cp=h('button',{class:'btn',type:'button',text:T('Αντιγραφή θέσης','Copy position'),onclick:function(){ try{ navigator.clipboard.writeText(posTxt(p)+' ('+(+p.lat).toFixed(5)+', '+(+p.lon).toFixed(5)+')'); cp.textContent=T('Αντιγράφηκε ✓','Copied ✓'); }catch(x){} }})):h('p',{class:'sosbig',text:T('Δεν υπάρχει θέση GPS ακόμα. Περιέγραψε πού είσαι.','No GPS position yet. Describe where you are.')}),
    mob&&o.go?h('button',{class:'btn full sosgo',type:'button',text:'➜ '+T('Πήγαινε στο σημείο MOB','Go to the MOB point'),onclick:function(){ sh.close(); o.go(); }}):null,
    ...callBtns(e),
    o.auto?h('p',{class:'sub',text:T('Η επαφή ασφαλείας σου ειδοποιείται αυτόματα (Telegram).','Your safety contact is being notified automatically (Telegram).')}):null,
    o.contact?h('button',{class:'btn full',type:'button',text:'✉ '+T('Ειδοποίησε την επαφή σου (WhatsApp / SMS)','Alert your contact (WhatsApp / SMS)'),onclick:function(){ sh.close(); o.contact(); }}):null,
    !mob&&mine()?h('p',{class:'sub',text:T('Τα κοντινά σκάφη με Alkyon βλέπουν το SOS και τη θέση σου όσο είναι ενεργό.','Nearby boats with Alkyon see the SOS and your position while it is active.')}):null,
    !mob&&mine()?h('button',{class:'btn full',type:'button',text:'✓ '+T('Είμαι καλά · Τέλος SOS','I am OK · End SOS'),onclick:function(){ sh.close(); ok(); }}):null,
    disclaimer(e));
  var sh=B.sheet({title:mob?(B.mobSearch&&B.mobSearch()?T('Άνθρωπος στη θάλασσα','Person overboard'):T('MOB · Άνθρωπος στη θάλασσα','MOB · Person overboard')):'SOS · MAYDAY',body:body}); return sh; }
function paintBar(){ var m=mine();
  if(!m){ if(bar){ bar.remove(); bar=null; } document.body.classList.remove('sosme'); return; }
  if(!bar){ bar=h('div',{class:'sosbar',role:'alert'}); document.body.append(bar); }
  document.body.classList.add('sosme');
  bar.replaceChildren(h('b',{text:'SOS'}),h('span',{text:T(' ενεργό',' active')}),h('a',{class:'sosb',href:tel(primary()),text:show(primary())}),h('button',{type:'button',class:'sosb',text:T('Είμαι καλά','I am OK'),onclick:function(){ B.ask(T('Να τελειώσει το SOS;','End the SOS?'),T('Είμαι καλά','I am OK')).then(function(y){ if(y) ok(); }); }})); }
/* ---------- λήψη: ενεργά SOS γύρω μου ---------- */
function poll(){ var s=sess(); if(!s) return Promise.resolve([]);
  var since=new Date(Date.now()-6*3600000).toISOString();
  return C().rest('sos_alerts?select=user_id,id,name,lat,lon,at,created_at&status=eq.active&at=gt.'+encodeURIComponent(since)+'&user_id=neq.'+encodeURIComponent(s.uid)).then(function(r){ return r.ok?r.json():[]; }).then(function(a){ LIST=Array.isArray(a)?a:[]; notifyNear(); try{ window.dispatchEvent(new Event('alkyon-sos')); }catch(e){} return LIST; }).catch(function(){ return LIST; }); }
/* 1.14.1: δείχνει το SOS και χωρίς πρόσφατη θέση (π.χ. ήρθε ειδοποίηση και άνοιξες το app στη στεριά): τότε χωρίς απόσταση, και ο χάρτης πάει στο SOS */
/* 1.14.13: SOS φίλου: φαίνεται όπου κι αν είσαι (όχι μόνο κοντά) */
var FR=null, frAt=0;
function friends(){ if(FR&&Date.now()-frAt<10*60000) return; frAt=Date.now(); var s=C().session&&C().session(); if(!s) return;
  C().rest('friends?select=owner,owner_name&viewer=eq.'+encodeURIComponent(s.uid)).then(function(r){ return r.ok?r.json():[]; }).then(function(a){ FR={}; a.forEach(function(x){ FR[x.owner]=x.owner_name||''; }); notifyNear(); }).catch(function(){}); }
function notifyNear(){ var f=fix()||B.lastPos(), seen=ls.get(SEEN,{})||{}; friends();
  LIST.forEach(function(x){ var km=f?hav(f.lat,f.lon,x.lat,x.lon):null, isF=!!(FR&&x.user_id in FR); if((!isF&&km!=null&&km>NEAR_KM*3)||seen[x.id]) return; seen[x.id]=Date.now(); ls.set(SEEN,seen);
    try{ navigator.vibrate&&navigator.vibrate([400,200,400,200,800]); }catch(e){}
    var k=f?Math.round(brg(f.lat,f.lon,x.lat,x.lon)/45)%8:0; if(document.body.classList.contains('mapon')) setTimeout(function(){ try{ var m=window.AlkyonCore&&AlkyonCore.map&&AlkyonCore.map(); if(m) m.setView([x.lat,x.lon],Math.max(m.getZoom(),12)); }catch(e){} },300);
    var sh=B.sheet({title:'🆘 '+(isF?T('SOS από φίλο σου','SOS from your friend'):T('SOS κοντά σου','SOS near you')),body:h('div',{class:'bform sosh'},
      h('p',{class:'sosbig',text:(x.name||T('Ένας ψαράς','An angler'))+T(' χρειάζεται βοήθεια',' needs help')+(km!=null?', '+nm(km)+' '+CMP[k]:'')+'.'}),
      h('p',{class:'sub',text:isF?T('Τηλεφώνησέ του. Αν δεν απαντά, κάλεσε το ','Call them. If there is no answer, call ')+primary(f)+T(' και δώσε τη θέση του (πάτα «Πήγαινε εκεί» για τον χάρτη).',' and give the position (tap “Go there” for the map).'):T('Αν μπορείς με ασφάλεια, πήγαινε. Ειδοποίησε και το ','If you can do so safely, go. Also tell ')+primary(f)+T(' / VHF 16 με τη θέση του.',' / VHF 16 their position.')}),
      h('button',{class:'btn pri full',type:'button',text:'➜ '+T('Πήγαινε εκεί','Go there'),onclick:function(){ sh.close(); go(x); }}),
      h('a',{class:'btn full',href:tel(primary(f)),text:'📞 '+show(primary(f))}))}); }); }
function go(x){ try{ if(location.hash!=='#map') location.hash='#map'; setTimeout(function(){ B.goTo&&B.goTo(x.lat,x.lon,'SOS · '+(x.name||'')); },400); }catch(e){} }
function active(){ return LIST.slice(); }
function loop(){ clearTimeout(pollT); var on=(B.trip&&B.trip.active&&B.trip.active())||document.body.classList.contains('mapon');
  if(on&&document.visibilityState!=='hidden') poll(); pollT=setTimeout(loop,on?60000:180000); }
B.sosNear={start:start,ok:ok,mine:mine,poll:poll,active:active,helpSheet:helpSheet,em:em,primary:primary,tel:tel,show:show,posTxt:posTxt,_hav:hav,_notify:notifyNear,_set:function(a){ LIST=a; }};
paintBar(); if(mine()) keepUpdating();
setTimeout(loop,3000); document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') loop(); });
/* μόλις ανοίγει ο χάρτης (π.χ. από την ειδοποίηση), ελέγχει αμέσως */
var wasMap=false; new MutationObserver(function(){ var on=document.body.classList.contains('mapon'); if(on&&!wasMap) setTimeout(loop,400); wasMap=on; }).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('hashchange',function(){ if(location.hash==='#map') setTimeout(loop,600); });
})();
