/* Alkyon 4 · Τεχνητά, Φάση 3α (29/11/2026): προχωρημένα, χωρίς server και χωρίς native κώδικα. Μόνο προσωπικά δεδομένα.
   - Αρματωσιά για βαθιά (βαρίδι, παράμαλλα, flasher, φωτάκι, δόλωμα) και βάθος της αρματωσιάς στο τσίμπημα.
   - Φωνητική αντίστροφη μέτρηση μέχρι τον βυθό (say.js), από βύθιση (δευτ./μέτρο) και βάθος.
   - Φωνή «άλλαξα ροζ» στη φωνητική καταγραφή.
   - Πρόταση τεχνητού από τη φωτογραφία του ψαριού (η υπάρχουσα αναγνώριση με το δικό σου κλειδί API), πάντα με επιβεβαίωση.
   - «Λείπει από το κουτί σου», μέγεθος τεχνητού ↔ μέγεθος ψαριού, «πού χάνω τεχνητά».
   - «Ήρθαν τα καλαμάρια» από τη θερμοκρασία νερού (δικό σου ιστορικό, με πόσες σεζόν) και ημερολόγιο μήνα για καλαμάρι.
   Τίποτα δεν στέλνεται σε server της εφαρμογής, στα ανώνυμα δεδομένα ή στους φίλους. Ο βαθμός και οι ειδοποιήσεις του server δεν αλλάζουν. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
function raw(k,all){ try{ return B.store.raw(k).filter(function(x){ return x&&(all||!x.deleted); }); }catch(e){ return []; } }
function tk(id){ try{ return B.store.get('tackle',id); }catch(e){ return null; } }
function n1(x){ return B.num?B.num(x,1):String(Math.round(x*10)/10); }
function safe(){ return ls.get('alkyon-safe',{})||{}; }
function label(t){ return B.lure&&t?B.lure.label(t):(t&&t.name)||''; }
/* ---------- 1) αρματωσιά για βαθιά ---------- */
function rigBlock(last){ last=last||{}; var el=h('div',{class:'lrig',hidden:true});
  var sink=h('input',{type:'number',inputmode:'decimal',min:'0',step:'any',placeholder:'g',value:last.sink||''}), br=h('input',{type:'number',inputmode:'numeric',min:'0',step:'1',value:last.br||''});
  var fl=h('input',{type:'checkbox',checked:!!last.flash}), st=h('input',{type:'checkbox',checked:!!last.strobe}), bait=h('input',{type:'text',maxlength:'40',value:last.bait||'',placeholder:T('π.χ. καλαμάρι, σαρδέλα','e.g. squid, sardine')});
  el.append(h('small',{class:'lsl',text:T('Αρματωσιά για βαθιά','Deep rig')}),h('div',{class:'g2'},h('label',{class:'fld'},h('span',{text:T('Βαρίδι (g)','Sinker (g)')}),sink),h('label',{class:'fld'},h('span',{text:T('Παράμαλλα','Branches')}),br)),
    h('label',{class:'tg'},fl,h('span',{text:T('Flasher','Flasher')})),h('label',{class:'tg'},st,h('span',{text:T('Φωτάκι / strobe','Light / strobe')})),h('label',{class:'fld'},h('span',{text:T('Δόλωμα στα αγκίστρια','Bait on the hooks')}),bait));
  return {el:el,sync:function(mode){ el.hidden=mode!=='deep'; },read:function(){ var o={}, s=parseFloat(String(sink.value).replace(',','.')), b=parseInt(br.value,10); if(s>0) o.sink=s; if(b>0) o.br=b; if(fl.checked) o.flash=1; if(st.checked) o.strobe=1; if(bait.value.trim()) o.bait=bait.value.trim().slice(0,40); return Object.keys(o).length?o:null; }}; }
var origStart=B.lureStartBlock;
if(origStart) B.lureStartBlock=function(){ var lb=origStart.apply(this,arguments); if(!lb) return lb; var last=ls.get('alkyon-lure-last',{})||{}, rb=rigBlock(last.rig);
  lb.el.append(rb.el); lb.rigEl=rb.el; lb.rigSum=function(){ var r=rb.read(); return r&&B.lureRigText?B.lureRigText(r):''; }; /* c3: «Αρματωσιά ›» στο φύλλο της Έναρξης */ rb.sync(lb.mode&&lb.mode()); lb.el.addEventListener('click',function(){ setTimeout(function(){ rb.sync(lb.mode&&lb.mode()); },0); });
  var g=lb.get; lb.get=function(){ var o=g.apply(this,arguments); if(o&&o.mode==='deep'){ var r=rb.read(); if(r){ o.rig=r; var l=ls.get('alkyon-lure-last',{})||{}; l.rig=r; ls.set('alkyon-lure-last',l); } } return o; }; return lb; };
B.lureRigText=function(r){ if(!r) return ''; return [r.sink?r.sink+' g':'',r.br?r.br+T(' παράμαλλα',' branches'):'',r.flash?'flasher':'',r.strobe?T('φωτάκι','light'):'',r.bait?T('δόλωμα: ','bait: ')+r.bait:''].filter(Boolean).join(' · '); };
/* βάθος της αρματωσιάς στο τσίμπημα (φόρμα ψαριού): δείχνεται όταν το ψάρι έχει τεχνητό ή η έξοδος είναι «Βαθιά» */
B.lureBiteFields=function(e){ var s=safe(), deep=!!(s.active&&s.lure&&s.lure.mode==='deep'); if(!(e&&e.lure)&&!deep&&!(e&&e.lz!=null)) return null;
  var lz=h('input',{type:'number',inputmode:'decimal',min:'0',step:'0.5',placeholder:'m',value:e&&e.lz!=null?String(e.lz):''});
  var el=h('label',{class:'fld lbz'},h('span',{text:T('Βάθος τεχνητού / αρματωσιάς στο τσίμπημα (m)','Lure / rig depth at the bite (m)')}),lz);
  return {el:el,apply:function(rec){ var v=parseFloat(String(lz.value).replace(',','.')); if(v>0){ rec.lz=v; if(rec.depth>0){ var f=v/rec.depth; rec.lay=f>=0.8?'bottom':f>=0.35?'mid':'top'; } } else delete rec.lz; }}; };
/* ---------- 2) αντίστροφη μέτρηση μέχρι τον βυθό ---------- */
/* βύθιση (δευτ. ανά μέτρο): ό,τι έγραψε ο χρήστης στο τεχνητό· αλλιώς συνήθης τιμή ανά τύπο (καλαμαριέρα ~3, jig ~1)· με βαρίδι αρματωσιάς ~0,8 */
function sinkRate(t,rig){ if(t&&+t.sink>0) return {r:+t.sink,src:'own'}; if(rig&&rig.sink>=100) return {r:0.8,src:'usual'}; if(t&&t.kind==='octo') return null; /* χταποδιέρα: μολυβένια βάση, όχι σιλικόνη· χωρίς «συνήθη» τιμή */ var g=t&&B.lure?B.lure.grpOf(t.kind):null; if(g==='egi') return {r:3,src:'usual'}; if(g==='jig') return {r:1,src:'usual'}; if(g==='soft') return {r:1.5,src:'usual'}; return null; }
var cd=null;
function stopCd(){ if(cd){ cd.tm.forEach(clearTimeout); cd=null; } }
B.lureSink=function(depth,rate,opt){ opt=opt||{}; stopCd(); if(!(depth>0)||!(rate>0)) return null; var sec=Math.round(depth*rate), tm=[], say=opt.say||B.say||function(){};
  say(T('Στον βυθό σε ','At the bottom in ')+sec+T(' δευτερόλεπτα',' seconds'),null,'sink0',0);
  [30,20,10,5].forEach(function(left){ if(sec-left>3) tm.push(setTimeout(function(){ say(String(left),null,'sink'+left,0); },(sec-left)*1000)); });
  tm.push(setTimeout(function(){ say(T('Στον βυθό','On the bottom'),null,'sinkend',0); try{ navigator.vibrate&&navigator.vibrate([200,100,200]); }catch(e){} cd=null; },sec*1000));
  cd={tm:tm,sec:sec,t0:Date.now()}; return sec; };
function depthNow(){ var p=B.trip&&B.trip.fix?B.trip.fix():null; p=p&&p.lat!=null?p:(B.lastPos?B.lastPos():null); if(!p||!B.depthAt) return Promise.resolve(null); return B.depthAt(p.lat,p.lon).catch(function(){ return null; }); }
B.lureSinkBtn=function(){ var b=h('button',{type:'button',class:'btn full lsink',text:'⬇ '+T('Μέχρι τον βυθό (φωνή)','Down to the bottom (voice)'),onclick:function(){
  if(cd){ stopCd(); b.textContent='⬇ '+T('Μέχρι τον βυθό (φωνή)','Down to the bottom (voice)'); return; } var s=safe(), a=B.lure?B.lure.active(s):{}, r=a[1]||a[Object.keys(a)[0]], t=r?tk(r.tk):null, sr=sinkRate(t,s.lure&&s.lure.rig);
  if(!sr){ B.toast(T('Γράψε τη βύθιση (δευτ. ανά μέτρο) στο τεχνητό, στον Εξοπλισμό.','Set the sink rate (seconds per metre) on the lure, in Tackle.'),4000); return; }
  depthNow().then(function(d){ if(!(d>0)){ B.toast(T('Δεν ξέρω το βάθος εδώ.','I do not know the depth here.')); return; } var sec=B.lureSink(d,sr.r); if(sec){ b.textContent='■ '+T('Στοπ · ','Stop · ')+sec+'″ ('+Math.round(d)+' m × '+n1(sr.r)+'″/m'+(sr.src==='usual'?T(', συνήθης βύθιση',', usual sink rate'):'')+')'; setTimeout(function(){ if(!cd) b.textContent='⬇ '+T('Μέχρι τον βυθό (φωνή)','Down to the bottom (voice)'); },sec*1000+500); } }); }}); return b; };
var origStrip=B.lureStrip;
if(origStrip) B.lureStrip=function(){ var el=origStrip.apply(this,arguments); if(!el) return el; if(B.sayOk!==false) el.append(B.lureSinkBtn()); return el; };
/* ---------- 3) φωνή: «άλλαξα ροζ», «έβαλα πορτοκαλί», «changed to pink» ---------- */
var VCOL={pink:['ροζ','pink','φουξια'],orange:['πορτοκαλ','orange'],red:['κοκκιν','red'],purple:['μωβ','purple','violet'],blue:['μπλε','γαλαζ','blue'],green:['πρασιν','green'],chart:['λαχανι','chartreuse','lime'],yellow:['κιτριν','yellow'],
  white:['ασπρ','λευκ','white'],natural:['φυσικ','natural'],brown:['καφε','brown'],black:['μαυρ','black'],silver:['ασημ','silver'],gold:['χρυσ','gold'],glow:['φωσφορ','glow'],holo:['holo','ουρανι','rainbow'],clear:['διαφαν','clear']};
function nrm(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zα-ω0-9\s#.]/g,' ').replace(/\s+/g,' ').trim(); }
var VC_CH=/(^|\s)(αλλαξα|αλλαζω|εβαλα|βαζω|changed to|changed|change to|switched to|switched|put on)\s+(.+)$/;
function lureColorsKeys(t){ var g=B.lure.grpOf(t.kind), a=g==='egi'?[t.cloth,t.foil]:g==='plug'?[t.back,t.belly]:[t.cl,t.cl2]; a=a.filter(Boolean); return a.length?a:B.lure.colorKeys(t.color); }
B.lureVoice=function(text){ try{ var s=safe(); if(!s.active||!s.lure||!B.lure) return null; var m=VC_CH.exec(nrm(text)); if(!m) return null; var rest=m[3], want=[];
  Object.keys(VCOL).forEach(function(k){ if(VCOL[k].some(function(w){ return rest.indexOf(w)>=0; })) want.push(k); });
  var rod=/(καλαμι 2|δευτερο καλαμι|rod 2|second rod)/.test(rest)?2:1, box=(s.lure.box||[]).map(tk).filter(Boolean), all=box.concat(raw('tackle').filter(function(x){ return x.type==='lure'&&box.indexOf(x)<0; }));
  var byName=all.filter(function(t){ var nm=nrm(t.name); return nm&&nm.length>=3&&rest.indexOf(nm)>=0; })[0];
  var hit=byName||all.map(function(t){ var c=lureColorsKeys(t), sc=want.filter(function(k){ return c.indexOf(k)>=0; }).length+(want.length&&c[0]===want[0]?0.5:0)+(box.indexOf(t)>=0?0.25:0); return {t:t,sc:sc}; }).filter(function(x){ return want.length&&x.sc>=1; }).sort(function(a,b){ return b.sc-a.sc; }).map(function(x){ return x.t; })[0];
  if(!hit) return {ok:false,want:want};
  if((s.lure.box||[]).indexOf(hit.id)<0){ var L=Object.assign({},s.lure,{box:(s.lure.box||[]).concat([hit.id]).slice(-6)}); s.lure=L; ls.set('alkyon-safe',s); }
  B.lureChange(rod,hit.id); if(B.say) B.say(T('Στο νερό: ','In the water: ')+label(hit),null,'vlc',0); B.toast('🎤 '+T('Στο νερό: ','In the water: ')+label(hit),3000); return {ok:true,tk:hit.id,rod:rod}; }catch(e){ return null; } };
/* ---------- 4) τεχνητό από τη φωτογραφία (υπάρχουσα αναγνώριση AI, δικό σου κλειδί) ---------- */
var LP='A fish was caught on one of these fishing lures. Look at the photo: if a lure is visible, which one is it? Candidates: %s. Reply ONLY with JSON {"id":"candidate id or null","confidence":0.0-1.0}. If no lure is visible or you are unsure, reply {"id":null,"confidence":0}.';
function b64(blob){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res(String(r.result).split(',')[1]); }; r.onerror=rej; r.readAsDataURL(blob); }); }
B.lureFromPhoto=function(blob,cands,fetcher){ var key=ls.get('alkyon-akey',''); if(!key&&!fetcher) return Promise.reject(new Error('nokey'));
  var list=cands.map(function(t){ var c=lureColorsKeys(t); return t.id+': '+(t.name||'')+' ('+(t.kind||'lure')+(c.length?', '+c.join('/'):'')+(t.sizeEgi?', #'+t.sizeEgi:t.len?', '+t.len+' cm':'')+')'; }).join('; ');
  return b64(blob).then(function(data){ var body={model:'claude-sonnet-5-5',max_tokens:400,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:blob.type||'image/jpeg',data:data}},{type:'text',text:LP.replace('%s',list)}]}]};
    var f=fetcher||function(b){ return fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(b)}).then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); }); };
    return f(body).then(function(j){ var txt=(j.content||[]).filter(function(x){ return x.type==='text'; }).map(function(x){ return x.text; }).join(''), m=/\{[\s\S]*\}/.exec(txt), o=null; try{ o=m?JSON.parse(m[0]):null; }catch(e){ o=null; }
      if(!o||!o.id) return null; var t=cands.filter(function(x){ return x.id===o.id; })[0]; return t?{t:t,conf:+o.confidence||0}:null; }); }); };
/* στη λεπτομέρεια ψαριού: κουμπί όταν υπάρχει φωτογραφία, κλειδί AI και τεχνητά· το αποτέλεσμα γράφεται μόνο με «Ναι» */
B.lureDetailExtras=function(b,body,S){ try{ if(!b||!body||(B.prof&&B.prof()==='spear')||b.gear) return; var keys=S.phKeys(b); if(!keys.length||!ls.get('alkyon-akey','')) return;
  var cands=raw('tackle').filter(function(x){ return x.type==='lure'; }); if(!cands.length) return; var trip=b.trip?raw('trips').filter(function(t){ return t.sid===b.trip; })[0]:null, box=trip&&trip.lure&&trip.lure.box;
  if(box&&box.length) cands=cands.filter(function(x){ return box.indexOf(x.id)>=0; }).concat(cands.filter(function(x){ return box.indexOf(x.id)<0; })).slice(0,20);
  var btn=h('button',{type:'button',class:'btn full lph',text:'🤖 '+T('Ποιο τεχνητό είναι στη φωτογραφία;','Which lure is in the photo?'),onclick:function(){ btn.disabled=true; btn.textContent=T('Κοιτάζω τη φωτογραφία…','Looking at the photo…');
    S.Photos.get(keys[0]).then(function(bl){ if(!bl) throw new Error('nophoto'); return B.lureFromPhoto(bl,cands); }).then(function(r){ btn.disabled=false; btn.textContent='🤖 '+T('Ποιο τεχνητό είναι στη φωτογραφία;','Which lure is in the photo?');
      if(!r){ B.toast(T('Δεν φαίνεται καθαρά τεχνητό στη φωτογραφία.','No lure clearly visible in the photo.'),3500); return; } B.lureConfirm(b.id,r); }).catch(function(){ btn.disabled=false; btn.textContent='🤖 '+T('Ποιο τεχνητό είναι στη φωτογραφία;','Which lure is in the photo?'); B.toast(T('Η αναγνώριση δεν απάντησε.','Recognition did not answer.'),3500); }); }});
  body.append(btn); }catch(e){} };
B.lureConfirm=function(id,r){ var sh=B.sheet({title:T('Είναι αυτό το τεχνητό;','Is this the lure?'),body:h('div',{class:'bform'},h('p',null,h('b',{text:label(r.t)}),' · '+T('βεβαιότητα ','confidence ')+Math.round(r.conf*100)+'%'),
    h('p',{class:'sub',text:T('Πρόταση από τη φωτογραφία· γράφεται μόνο αν πατήσεις «Ναι».','A suggestion from the photo; it is saved only if you tap “Yes”.')}),
    h('div',{class:'acts'},h('button',{type:'button',class:'btn pri',text:T('Ναι','Yes'),onclick:function(){ var cur=B.store.get('bites',id); if(cur){ var n=Object.assign({},cur,{lure:{tk:r.t.id,r:(cur.lure&&cur.lure.r)||1,ph:1}}); if(!cur.miss){ var tks=(cur.tk||[]).filter(function(x){ var y=tk(x); return !(y&&y.type==='lure'); }); n.tk=[r.t.id].concat(tks); } B.store.save('bites',n); } sh.close(); B.toast(T('Γράφτηκε.','Saved.')); }}),
      h('button',{type:'button',class:'btn',text:T('Όχι','No'),onclick:function(){ sh.close(); }})))}); return sh; };
/* ---------- 5) «Λείπει από το κουτί σου», μέγεθος τεχνητού ↔ ψαριού, «πού χάνω τεχνητά» ---------- */
function combo(t){ var c=lureColorsKeys(t); return [t.kind||'',(c[0]||''),(c[1]||''),t.sizeEgi||(t.len>0?Math.round(t.len):'')].join('|'); }
/* design-pass-2 (2/12/2026): ίδιο διαχωριστικό με το «Τι μου δουλεύει» (πορτοκαλί · κόκκινο, όχι πορτοκαλί/κόκκινο) */
function comboName(t){ return label(Object.assign({},t,{name:''})).replace(/^ · /,'').replace(/\//g,' · ')||t.kind; }
B.lureMissing=function(){ if(!B.lureSug) return []; var have={}; raw('tackle').forEach(function(t){ if(t.type==='lure'&&!(t.qty!=null&&+t.qty<=0)) have[combo(t)]=1; });
  var allT={}; raw('tackle',true).forEach(function(t){ if(t.type==='lure') allT[t.id]=t; }); var per={};
  raw('bites').forEach(function(b){ if(b.miss||b.gear||b.prof==='spear') return; var id=b.lure&&b.lure.tk&&!b.lure.u?b.lure.tk:(b.tk||[]).filter(function(x){ return allT[x]; })[0]; var t=id&&allT[id]; if(!t) return;
    var k=combo(t), o=per[k]||(per[k]={k:k,t:t,fish:0,sp:{}}); o.fish+=Math.max(1,+b.cnt||1); if(b.species) o.sp[b.species]=(o.sp[b.species]||0)+1; });
  return Object.keys(per).map(function(k){ return per[k]; }).filter(function(o){ return o.fish>=3&&!have[o.k]; }).sort(function(a,b){ return b.fish-a.fish; }).slice(0,3); };
function sizeKey(t){ if(t.sizeEgi) return '#'+t.sizeEgi; if(t.len>0){ var a=Math.floor(t.len/4)*4; return a+'–'+(a+4)+' cm'; } return null; }
/* small-1203 (5/12/2026): καλαμάρι, σουπιά, χταπόδι μετρούν με το μέγεθος Μικρό/Μεσαίο/Μεγάλο της φόρμας (rec.sz, forms-1202).
   Αν λείπει, βγαίνει από cm/kg με τα ίδια όρια της φόρμας (bite-form.js szAuto). Τα άλλα ψάρια όπως πριν (διάμεσος cm/kg). */
var CEPH_LA=/^(loligo|sepioteuthis|illex|todarodes|ommastrephidae|alloteuthis|sepia|sepiola|rossia|octopus|eledone)\b/i, CEPH_NM=/καλαμ|σουπι|χταπ|θράψαλ|θραψαλ|μοσχι|squid|cuttle|octop/i;
function cephKind(b){ var la=String(b.latin||''), nm=String(b.species||''); if(!CEPH_LA.test(la)&&!CEPH_NM.test(nm)) return '';
  if(/^(sepia|sepiola|rossia)/i.test(la)||/σουπι|cuttle/i.test(nm)) return 'cuttle'; if(/^(octopus|eledone)/i.test(la)||/χταπ|μοσχι|octop/i.test(nm)) return 'octo'; return 'squid'; }
function cephSz(b){ var k=cephKind(b); if(!k) return null; if({s:1,m:1,l:1}[b.sz]) return b.sz; var L=+b.len||0, W=+b.kg||0;
  if(k==='squid'&&L>0) return L<15?'s':L<=25?'m':'l'; if(k==='cuttle'&&W>0) return W<0.3?'s':W<=1?'m':'l'; if(k==='octo'&&W>0) return W<0.5?'s':W<=1.5?'m':'l'; return null; }
var SZR={s:1,m:2,l:3};
B.lureFishSize=function(){ var g={}; raw('bites').forEach(function(b){ if(b.miss||b.gear||b.prof==='spear') return; var id=b.lure&&b.lure.tk&&!b.lure.u?b.lure.tk:null, t=id&&tk(id), k=t&&sizeKey(t); if(!k) return;
    var ck=cephKind(b), sp=String(b.latin||b.species||'').toLowerCase(), key=sp+'|'+k;
    if(ck){ var z=cephSz(b); if(!z) return; var c=Math.max(1,+b.cnt||1), q=g[key]||(g[key]={sp:b.species||b.latin,k:k,len:[],kg:[],sz:{s:0,m:0,l:0},ceph:ck}); q.sz[z]+=c; return; }
    var v=+b.len>0?+b.len:null, w=+b.kg>0?+b.kg:null; if(v==null&&w==null) return;
    var o=g[key]||(g[key]={sp:b.species||b.latin,k:k,len:[],kg:[]}); if(v!=null) o.len.push(v); if(w!=null) o.kg.push(w); });
  var nOf=function(o){ return o.sz?o.sz.s+o.sz.m+o.sz.l:Math.max(o.len.length,o.kg.length); };
  var bySp={}; Object.keys(g).forEach(function(k){ var o=g[k]; if((o.sz?nOf(o):o.len.length+o.kg.length)<3) return; (bySp[o.sp]=bySp[o.sp]||[]).push(o); });
  var med=function(a){ if(!a.length) return null; a=a.slice().sort(function(x,y){ return x-y; }); return a[Math.floor(a.length/2)]; };
  return Object.keys(bySp).filter(function(s){ return bySp[s].length>=2; }).map(function(s){ var rows=bySp[s].map(function(o){ var r={k:o.k,n:nOf(o),len:o.sz?null:med(o.len),kg:o.sz?null:med(o.kg)};
      if(o.sz){ r.sz=o.sz; r.top=['l','m','s'].sort(function(a,b){ return o.sz[b]-o.sz[a]||SZR[b]-SZR[a]; })[0]; r.avg=(o.sz.s+2*o.sz.m+3*o.sz.l)/r.n; } return r; });
    var ceph=!!rows[0].sz, big=rows.slice().sort(ceph?function(a,b){ return b.avg-a.avg||b.n-a.n; }:function(a,b){ return (b.len||0)-(a.len||0)||(b.kg||0)-(a.kg||0); })[0]; return {sp:s,rows:rows,big:big,ceph:ceph}; }); };
B.lureFishSizeText=function(o){ var b=o.big, SZW={s:T('μικρά','small'),m:T('μεσαία','medium'),l:T('μεγάλα','large')}; if(o.ceph) return T('τα μεγαλύτερα σε ','biggest on ')+b.k+' · '+T('κυρίως ','mostly ')+SZW[b.top]+', '+b.sz[b.top]+T(' από ',' of ')+b.n+' ('+o.rows.map(function(r){ return r.k+': '+r.n; }).join(', ')+')';
  return T('τα μεγαλύτερα σε ','biggest on ')+b.k+(b.len?' · '+Math.round(b.len)+' cm':b.kg?' · '+n1(b.kg)+' kg':'')+' ('+o.rows.map(function(r){ return r.k+': '+r.n; }).join(', ')+')'; };
B.lureLostSpots=function(){ var cells={};
  /* tackle-loss (1.14.150): και οι απώλειες χωρίς ψάρι, που κρατιούνται στις εξόδους (tkLoss, μόνο όσες έχουν θέση) */
  var src=raw('bites').slice(); raw('trips').forEach(function(t){ if(t.deleted||!Array.isArray(t.tkLoss)) return; t.tkLoss.forEach(function(e){ if(e&&e.lat!=null&&!e.posOld) src.push({tkLost:e.tk||[],lat:e.lat,lon:e.lon,place:t.spot||'',tkN:e.n||null}); }); /* m-tk-lossn: «Πού χάνω τεχνητά» μετρά τεμάχια */ });
  src.forEach(function(b){ if(!(b.tkLost&&b.tkLost.length)||b.lat==null) return; var lures=b.tkLost.filter(function(x){ var y=tk(x)||B.store.get('tackle',x); return y&&y.type==='lure'; }); if(!lures.length) return;
    var la=Math.round(b.lat*500)/500, lo=Math.round(b.lon*500)/500, k=la+','+lo, o=cells[k]||(cells[k]={lat:0,lon:0,n:0,pts:0,place:b.place||''}); o.lat+=b.lat; o.lon+=b.lon; o.pts++; o.n+=lures.reduce(function(q,x){ var n=b.tkN&&+b.tkN[x]>1?Math.round(+b.tkN[x]):1; return q+n; },0); if(b.place&&!o.place) o.place=b.place; });
  return Object.keys(cells).map(function(k){ var o=cells[k]; o.lat/=o.pts; o.lon/=o.pts; return o; }).sort(function(a,b){ return b.n-a.n; }); };
/* ---------- 6) «Ήρθαν τα καλαμάρια» από τη θερμοκρασία νερού ---------- */
var SQ_LA=/^(loligo|sepioteuthis|illex|todarodes|ommastrephidae|alloteuthis)\b/i, SQ_NM=/καλαμ|squid/i;
function isSquid(b){ return SQ_LA.test(String(b.latin||''))||SQ_NM.test(String(b.species||'')); }
function seasonOf(d){ var y=+d.slice(0,4), m=+d.slice(5,7); return m>=8?y:y-1; }  /* σεζόν φθινοπώρου: Αύγουστος → Ιούλιος */
function sstNow(){ try{ var c=ls.get('alkyon-fc7',null), fc=c&&c.fc, now=Date.now(), best=null, bd=1e15; ((fc&&fc.days)||[]).forEach(function(d){ (d.hours||[]).forEach(function(x){ var t=Date.parse(x.t+'Z')-((fc.tz||0)*60000), v=+x.sst; if(x.sst!=null&&isFinite(v)&&Math.abs(t-now)<bd){ bd=Math.abs(t-now); best=v; } }); }); return bd<=12*3600000?best:null; }catch(e){ return null; } }
B.squidArrival=function(o){ o=o||{}; var first={}; raw('bites').forEach(function(b){ if(b.miss||!b.date||!isSquid(b)||!(+b.sst>0)) return; var m=+b.date.slice(5,7); if(m>=3&&m<=7) return; var s=seasonOf(b.date); if(!first[s]||b.date<first[s].date) first[s]={date:b.date,sst:+b.sst}; });
  var cur=seasonOf(o.today||new Date().toISOString().slice(0,10)), past=Object.keys(first).map(Number).filter(function(s){ return s<cur; }).sort(); if(!past.length) return null;
  var ts=past.map(function(s){ return first[s].sst; }), thr=Math.max.apply(null,ts), now=o.sst!=null?o.sst:sstNow(), lastS=past[past.length-1];
  return {seasons:past.length,thr:thr,last:first[lastS],lastSeason:lastS,now:now,near:now!=null&&now<=thr+0.3,thisSeason:!!first[cur]}; };
function arrivalText(a){ if(!a) return ''; var d=a.last.date.split('-'); return T('Το ','In ')+(a.lastSeason)+T(' το πρώτο σου καλαμάρι ήρθε στις ',' your first squid came on ')+(+d[2])+'/'+(+d[1])+T(' με νερό ',' with water at ')+n1(a.last.sst)+' °C'+(a.seasons>1?T(' (όριο από ',' (threshold from ')+a.seasons+T(' σεζόν: ',' seasons: ')+n1(a.thr)+' °C)':T(' (1 σεζόν)',' (1 season)'))+'.'+(a.now!=null?T(' Τώρα: ',' Now: ')+n1(a.now)+' °C.':''); }
B.squidArrivalText=arrivalText;
function arrivalCheck(){ try{ var a=B.squidArrival(); if(!a||!a.near||a.thisSeason) return null; var cur=seasonOf(new Date().toISOString().slice(0,10)), st=ls.get('alkyon-squid-arr',{})||{}; if(st.season===cur) return null; var m=new Date().getMonth()+1; if(m>=3&&m<=7) return null;
  ls.set('alkyon-squid-arr',{season:cur}); var msg=arrivalText(a)+T(' Ίσως ήρθαν τα καλαμάρια.',' Squid may be here.'); if(B.inboxAdd) B.inboxAdd('Alkyon: '+T('καλαμάρια','squid'),msg,'squid'); return msg; }catch(e){ return null; } }
B.squidArrivalCheck=arrivalCheck; setTimeout(arrivalCheck,15000);
/* ---------- 7) ημερολόγιο μήνα για καλαμάρι ---------- */
function bestBand(){ if(!B.lureSug) return null; var c={}; B.lureSug.collect().forEach(function(r){ if(!r.light) return; var f=r.grp.ceph?r.grp.ceph.fish:0; c[r.light]=(c[r.light]||0)+f; }); var k=Object.keys(c).sort(function(a,b){ return c[b]-c[a]; })[0]; return k&&c[k]>0?{k:k,n:c[k]}:null; }
function usualHour(){ var hs=[]; raw('bites').forEach(function(b){ if(!isSquid(b)||!b.time) return; hs.push(+b.time.slice(0,2)+(+b.time.slice(3,5))/60); }); if(hs.length<3) return 21; hs.sort(function(a,b){ return a-b; }); return hs[Math.floor(hs.length/2)]; }
function seasonMonths(){ var m={}, sk=(window.SPKB||[]).filter(function(x){ return x.l==='Loligo vulgaris'; })[0]; raw('bites').forEach(function(b){ if(isSquid(b)&&b.date) m[+b.date.slice(5,7)]=1; }); if(sk&&sk.m) sk.m.forEach(function(v,i){ if(v>=2) m[i+1]=m[i+1]||2; }); return m; }
B.squidMonth=function(o){ o=o||{}; var now=o.now?new Date(o.now):new Date(), y=now.getFullYear(), mo=now.getMonth(), days=new Date(y,mo+1,0).getDate(), p=o.pos||(B.lastPos?B.lastPos():null), hr=usualHour(), bb=bestBand(), sm=seasonMonths(), fc=null;
  try{ var c=ls.get('alkyon-fc7',null); fc=c&&c.fc; }catch(e){}
  var fd={}; ((fc&&fc.days)||[]).forEach(function(d){ fd[d.date]=d; }); var out=[];
  for(var d=1;d<=days;d++){ var dt=new Date(y,mo,d,Math.floor(hr),Math.round((hr%1)*60)), ds=y+'-'+B.pad(mo+1)+'-'+B.pad(d), lt=p&&B.lureSug?B.lureSug.lightAt(dt.getTime(),p.lat,p.lon,10,null,false):null, f=fd[ds];
    out.push({d:d,date:ds,band:lt?lt.k:null,ill:lt?lt.moonIll:null,light:!!(bb&&lt&&lt.k===bb.k),sea:f?(f.safe===false?false:B.limMiss&&B.limMiss(f.hours||[],B.prof&&B.prof()==='lake')?null:true):null, /* m-miss-verdict: χωρίς κύμα ή ριπές όχι «ήρεμη θάλασσα μέσα στα όριά σου» */season:!!sm[mo+1],fc:!!f,past:dt.getTime()<Date.now()-86400000}); }
  return {days:out,hour:hr,best:bb,first:new Date(y,mo,1).getDay(),month:mo,year:y}; };
B.squidCalendar=function(){ var M=B.squidMonth(), grid=h('div',{class:'sqcal'}), wd=EN?['Mo','Tu','We','Th','Fr','Sa','Su']:['Δε','Τρ','Τε','Πε','Πα','Σα','Κυ'];
  wd.forEach(function(x){ grid.append(h('b',{class:'sqh',text:x})); }); for(var i=0;i<(M.first+6)%7;i++) grid.append(h('span',{class:'sqe'}));
  M.days.forEach(function(x){ var good=x.light&&x.season&&x.sea!==false, cls='sqd'+(good?(x.fc?' good':' maybe'):'')+(x.sea===false?' rough':'')+(x.past?' past':'');
    grid.append(h('span',{class:cls,title:x.date},h('i',{text:String(x.d)}),h('small',{text:(x.light?'☾':'')+(x.sea===false?'≋':x.sea?'~':'')}))); });
  var mn=new Date(M.year,M.month,1).toLocaleDateString(EN?'en-GB':'el-GR',{month:'long',year:'numeric'}), a=B.squidArrival();
  var body=h('div',{class:'bform'},h('p',{class:'sub',text:mn+' · '+T('ώρα ','time ')+B.pad(Math.floor(M.hour))+':'+B.pad(Math.round((M.hour%1)*60))+T(' (η συνήθης ώρα σου)',' (your usual time)')}),grid,
    h('ul',{class:'hlist sqleg'},h('li',{text:'☾ '+(M.best?T('φως που σου έχει δουλέψει: ','light that has worked for you: ')+(B.lure&&B.lure.LITN[M.best.k]||M.best.k)+' ('+M.best.n+T(' κεφαλόποδα)',' cephalopods)'):T('δεν υπάρχει ακόμα φως που να σου έχει δουλέψει','no light has worked for you yet'))}),
      h('li',{text:'~ '+T('ήρεμη θάλασσα μέσα στα όριά σου (πρόγνωση) · ≋ εκτός ορίων','calm sea within your limits (forecast) · ≋ outside limits')}),h('li',{text:T('Πλαίσιο: καλή βραδιά (φως, εποχή, θάλασσα)· διακεκομμένο: μετά την πρόγνωση, λιγότερο σίγουρο.','Framed: a good night (light, season, sea); dashed: beyond the forecast, less certain.')})),
    a?h('p',{class:'lsadv',text:'🦑 '+arrivalText(a)}):null,
    h('p',{class:'foot',text:T('Μόνο από τα δικά σου δεδομένα και την πρόγνωση. Δεν αλλάζει τον βαθμό.','Only from your own data and the forecast. It does not change the score.')}));
  return B.sheet({title:T('Ημερολόγιο μήνα για καλαμάρι','Monthly squid calendar'),body:body}); };
/* ---------- ενότητες στο «Τι μου δουλεύει» ---------- */
B.lureWorksExtra=function(){ var box=h('div',{class:'lwextra'});
  var mi=B.lureMissing(); if(mi.length){ var s=h('section',{class:'lwsec'},h('small',{class:'lsl',text:T('Λείπει από το κουτί σου','Missing from your box')})); mi.forEach(function(o){ s.append(h('div',{class:'lwr'},h('b',{text:comboName(o.t)}),h('span',{text:o.fish+T(' ψάρια · δεν το έχεις πια',' fish · no longer in your box')}))); }); s.append(h('small',{class:'sub',text:T('Μόνο πληροφορία· χωρίς συνδέσμους καταστημάτων.','Information only; no shop links.')})); box.append(s); }
  var fs=B.lureFishSize(); if(fs.length){ var s2=h('section',{class:'lwsec'},h('small',{class:'lsl',text:T('Μέγεθος τεχνητού ↔ μέγεθος ψαριού','Lure size ↔ fish size')})); fs.forEach(function(o){ s2.append(h('div',{class:'lwr'},h('b',{text:o.sp}),h('span',{text:B.lureFishSizeText(o)}))); }); box.append(s2); }
  var lo=B.lureLostSpots(); if(lo.length){ var s3=h('section',{class:'lwsec'},h('small',{class:'lsl',text:T('Πού χάνω τεχνητά','Where I lose lures')})); lo.slice(0,5).forEach(function(o){ s3.append(h('div',{class:'lwr'},h('b',{text:o.place||(o.lat.toFixed(3)+', '+o.lon.toFixed(3))}),h('button',{type:'button',class:'btn sm',text:o.n+T(' χαμένα · Χάρτης',' lost · Map'),onclick:function(){ B.closeSheet&&B.closeSheet(); if(B.mapGo) B.mapGo(o.lat,o.lon,15,null,{lab:o.n+T(' χαμένα τεχνητά',' lost lures')}); }}))); }); box.append(s3); }
  var ceph=raw('bites').some(isSquid); if(ceph) box.append(h('button',{type:'button',class:'btn full',text:'🦑 '+T('Ημερολόγιο μήνα για καλαμάρι','Monthly squid calendar'),onclick:function(){ B.squidCalendar(); }}));
  return box.childNodes.length?box:null; };
B.lureAdv={rigBlock:rigBlock,sinkRate:sinkRate,isSquid:isSquid,seasonOf:seasonOf,bestBand:bestBand};
})();
