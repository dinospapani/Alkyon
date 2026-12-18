/* Alkyon 4 · m-plan-a «Σχέδιο για αύριο» (Dinos 18/12/2026 13:55 «Ναι» στο brief claude/alkyon-m-plan-brief-2026-12-18.md)
   Επέκταση του «Θα βγω» (B.plans, ένα ανά μέρα): ώρα αναχώρησης, διάρκεια, τύπος, εξοπλισμός (ίδιο φύλλο με την έναρξη),
   λίστα «Απόψε» / «Το πρωί», ξύπνημα υπολογισμένο ανάποδα, τοπικές υπενθυμίσεις (βράδυ, πρωί, «Βγήκες;»), «Έναρξη…» από το σχέδιο.
   ΚΑΝΟΝΕΣ: το σχέδιο δεν κρατά ΠΟΤΕ επαφή, όρια ή χρονόμετρο στον server· δεν ξεκινά ποτέ μόνο του· η «Έναρξη…» ανοίγει
   την κανονική φόρμα (επαφή/σήμα/όρια φρέσκα, επιστροφή = τώρα + διάρκεια). Στον server πάνε μόνο τα βασικά (B.plans.pub). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
if(!B||!B.plans) return;
function LN(){ try{ return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications||null; }catch(e){ return null; } }
function pad(n){ return (n<10?'0':'')+n; }
function ds(ms){ var d=new Date(ms); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function hmMs(ms){ var d=new Date(ms); return pad(d.getHours())+':'+pad(d.getMinutes()); }
function dayTxt(date){ var td=ds(Date.now()), tm=ds(Date.now()+864e5); return date===td?T('Σήμερα','Today'):date===tm?T('Αύριο','Tomorrow'):new Date(date+'T12:00:00').toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short',day:'numeric',month:'short'}); }
function atOf(date,hhmm){ var m=/^(\d\d):(\d\d)$/.exec(hhmm||''); var p=date.split('-'); return new Date(+p[0],+p[1]-1,+p[2],m?+m[1]:6,m?+m[2]:0,0,0).getTime(); }
var WK='alkyon-plan-wake', PROFS=[['boat',T('Σκάφος','Boat')],['shore',T('Ακτή','Shore')],['lake',T('Λίμνη','Lake')],['spear',T('Ψαροντούφεκο','Spearfishing')]];
function wakeDef(){ var w=ls.get(WK,null)||{}; return {drive:+w.drive>=0?+w.drive:20,ice:+w.ice>=0?+w.ice:10,pick:+w.pick>=0?+w.pick:0,prep:+w.prep>=0?+w.prep:20}; }
function wakeAt(p){ var w=p.wake||wakeDef(); return p.dep-((+w.drive||0)+(+w.ice||0)+(+w.pick||0)+(+w.prep||0))*60000; }
function expired(p){ return !!(p&&p.dep&&Date.now()>p.dep+((+p.dur||4)+6)*3600000); }
/* βραδινή: 20:00 την προηγούμενη μέρα· απογευματινή/νυχτερινή έξοδος (από 12:00) → αναχώρηση − 6 ώρες */
function eveAt(p){ var d=new Date(p.dep); if(d.getHours()>=12) return p.dep-6*3600000; var e=new Date(p.dep-864e5); e.setHours(20,0,0,0); return e.getTime(); }
B.planTimes={eve:eveAt,wake:wakeAt,expired:expired}; /* για τα tests */

/* ---------- λίστα: αυτόματα από τις επιλογές + λίστα σκάφους + δικά σου ---------- */
function autoList(p,g){ var eve=[], am=[], tech=g&&g.tech||'';
  (g&&g.setNames||[]).forEach(function(n){ if(n) eve.push(T('Σετ: ','Set: ')+n); });
  (g&&g.boxNames||[]).forEach(function(n){ if(n) eve.push(T('Κουτί: ','Box: ')+n); });
  if(tech==='deep') eve.push(T('Βαρίδια και παράμαλλα βαθιάς','Deep sinkers and branch lines'));
  if(tech==='deep'||tech==='vert'||tech==='bottom') eve.push(T('Δόλωμα: από την κατάψυξη στο ψυγείο','Bait: from the freezer to the fridge'));
  if(p.prof==='boat'||p.prof==='shore') am.push(T('Πάγος για τα ψάρια','Ice for the fish'));
  am.push(T('Νερό και φαγητό','Water and food'));
  if(p.prof==='boat'){ try{ var S=B.smart&&B.smart.state?B.smart.state():null; ((S&&S.cl&&S.cl.items)||[]).forEach(function(it){ if(eve.indexOf(it)<0) eve.push(it); }); }catch(e){} }
  return {eve:eve,am:am}; }
function lists(p){ var a=autoList(p,p.gearNames||{}), x=p.cl||{}; return {eve:a.eve.concat((x.eveX||[]).filter(function(i){ return a.eve.indexOf(i)<0; })),am:a.am.concat((x.amX||[]).filter(function(i){ return a.am.indexOf(i)<0; }))}; }
function allDone(p,which){ var L=lists(p)[which], d=(p.cl&&p.cl.done)||{}; return L.length>0&&L.every(function(i){ return !!d[i]; }); }

/* ---------- τοπικές υπενθυμίσεις (LocalNotifications) ---------- */
var KINDS={eve:1,am:2,out:3};
function nid(date,k){ return 7100000+(+date.replace(/-/g,'').slice(2))%100000*10+KINDS[k]; }
function cancelN(date){ var ln=LN(); if(!ln) return; try{ var c=ln.cancel({notifications:Object.keys(KINDS).map(function(k){ return {id:nid(date,k)}; })}); if(c&&c.catch) c.catch(function(){}); }catch(e){} }
function sched(p){ var ln=LN(); if(!ln||!p||!p.dep) return; cancelN(p.date); if(p.st==='started'||p.st==='cancelled'||expired(p)) return;
  var now=Date.now()+60000, R=p.rem||{eve:true,am:true}, out=[], L=lists(p), base={channelId:'alkyon',smallIcon:'ic_stat_alkyon',iconColor:'#FF7A4D',actionTypeId:'ALK_PLAN'};
  var place=p.name?' · '+p.name:'';
  var e=eveAt(p); if(R.eve!==false&&e>now&&!allDone(p,'eve')) out.push(Object.assign({id:nid(p.date,'eve'),title:T('Για ','For ')+dayTxt(p.date).toLowerCase()+' '+hmMs(p.dep)+place,body:T('Απόψε: ','Tonight: ')+L.eve.slice(0,4).join(', ')+(L.eve.length>4?'…':''),schedule:{at:new Date(e),allowWhileIdle:true},extra:{alkPlan:1,date:p.date,kind:'eve'}},base));
  var w=wakeAt(p); if(R.am!==false&&w>now) out.push(Object.assign({id:nid(p.date,'am'),title:T('Ώρα να ξυπνήσεις · αναχώρηση ','Time to get up · departure ')+hmMs(p.dep),body:T('Το πρωί: ','This morning: ')+L.am.slice(0,4).join(', ')+T(' · πάτα για την πρόγνωση και την Έναρξη',' · tap for the forecast and Start'),schedule:{at:new Date(w),allowWhileIdle:true},extra:{alkPlan:1,date:p.date,kind:'am'}},base));
  var o=p.dep+60*60000; if(o>now) out.push(Object.assign({id:nid(p.date,'out'),title:T('Βγήκες;','Did you go out?'),body:T('Το σχέδιο δεν έχει ξεκινήσει. Πάτα «Έναρξη…» αν βγήκες. Κανείς δεν ειδοποιείται.','The plan has not started. Tap “Start…” if you went out. Nobody is alerted.'),schedule:{at:new Date(o),allowWhileIdle:true},extra:{alkPlan:1,date:p.date,kind:'out'}},base));
  if(!out.length) return;
  var ty={id:'ALK_PLAN',actions:[{id:'start',title:T('Έναρξη…','Start…'),foreground:true},{id:'list',title:T('Λίστα','List'),foreground:true}]};
  (B.lnTypes?B.lnTypes('ALK_PLAN',ty):Promise.resolve()).then(function(){ return ln.schedule({notifications:out}); }).catch(function(){}); }
B.planSched=sched;
(function(){ var ln=LN(); if(!ln||!ln.addListener) return; try{ ln.addListener('localNotificationActionPerformed',function(a){ var x=a&&a.notification&&a.notification.extra; if(!x||!x.alkPlan) return; var p=B.plans.get(x.date); if(!p) return;
  setTimeout(function(){ if(a.actionId==='start') B.planStart(x.date); else B.planSheet(x.date,{list:a.actionId==='list'}); },600); }); }catch(e){} })();

/* ---------- Έναρξη από σχέδιο: η κανονική φόρμα, γεμάτη (ποτέ σιωπηλό όπλισμα) ---------- */
B.planStart=function(date){ var p=B.plans.get(date); if(!p) return; try{ var st=B.trip&&B.trip.state?B.trip.state():{}; if(st&&st.active){ if(B.tripSheet) B.tripSheet(); return; } }catch(e){}
  if(p.prof) ls.set('alkyon-trip-prof-last',p.prof);
  if(p.gear&&p.prof&&p.prof!=='spear'){ var m=ls.get('alkyon-trip-last-'+p.prof,null)||{}; ls.set('alkyon-trip-last-'+p.prof,Object.assign({},m,{tech:p.gear.tech||'',sets:p.gear.sets||[],boxes:p.gear.boxes||[],box:p.gear.box||[],bag:p.gear.bag||''})); } /* μόνο εξοπλισμός, ποτέ ασφάλεια */
  ls.set('alkyon-plan-starting',{date:p.date,t:Date.now()}); /* η έξοδος που θα ξεκινήσει από αυτή τη φόρμα ανήκει στο σχέδιο */
  if((location.hash||'')!=='#map') location.hash='#map';
  setTimeout(function(){ if(B.tripStart) B.tripStart({plan:{date:p.date,dep:p.dep,dur:p.dur,tg:p.tg||[],prof:p.prof}}); },350); };
/* όταν ξεκινά έξοδος: το σχέδιο της μέρας (±3 ώρες από την αναχώρηση) γίνεται «ξεκίνησε» και σβήνουν οι υπενθυμίσεις του */
function onTrip(){ try{ var s=B.trip&&B.trip.state?B.trip.state():null; if(!s||!s.active) return; var td=ds(Date.now()), p=B.plans.get(td)||B.plans.get(ds(Date.now()+864e5)); var ps=ls.get('alkyon-plan-starting',null); if(ps&&Date.now()-ps.t<2*3600000&&B.plans.get(ps.date)) p=B.plans.get(ps.date); ls.set('alkyon-plan-starting',null); if(!p||!p.dep||p.st==='started') return;
  if(!(ps&&ps.date===p.date)&&Math.abs((s.start||Date.now())-p.dep)>3*3600000) return; /* «Έναρξη…» από το σχέδιο: πάντα· αλλιώς μόνο ±3 ώρες από την αναχώρηση */ var q=Object.assign({},p,{st:'started',tripId:s.id||''}); B.plans.set(p.date,q); cancelN(p.date); }catch(e){} }
B.on&&B.on('trip',onTrip);
/* λήξη: αναχώρηση + διάρκεια + 6 ώρες → λήγει, σβήνουν οι υπενθυμίσεις */
function sweep(){ try{ (ls.get('alkyon-v4-plans',[])||[]).forEach(function(p){ if(p&&p.dep&&expired(p)&&p.st!=='expired'&&p.st!=='started'){ cancelN(p.date); } }); }catch(e){} }
setTimeout(sweep,4000);

/* ---------- θάλασσα στο παράθυρο του σχεδίου (μόνο πρόγνωση που υπάρχει ήδη) ---------- */
function seaLine(p){ try{ var f=B.crossFc&&B.crossFc.peek?B.crossFc.peek(p.lat,p.lon):null; if(!f||!f.fc||!f.fc.days) return null; var fc=f.fc, tz=Number.isFinite(+fc.tz)?+fc.tz:0, hs=[];
    (fc.days||[]).forEach(function(d0){ (d0.hours||[]).forEach(function(q){ if(q&&q.t) hs.push(q); }); });
    var ms=function(q){ return Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000; }, end=p.dep+(+p.dur||4)*3600000, win=hs.filter(function(q){ return ms(q)+3600000>p.dep&&ms(q)<end; }); if(!win.length) return {txt:T('Η πρόγνωση δεν φτάνει ακόμα ως εκεί.','The forecast does not reach that far yet.'),cls:'old'};
    var bad=win.filter(function(q){ return q.safe===false; })[0], q0=win[0], U=window.AlkyonUnits, w=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; }, old=Date.now()-f.at>3*3600000;
    var vals=[(q0.dir!=null&&B.comp8?T('Άνεμος ','Wind ')+B.comp8(q0.dir)+' ':T('Άνεμος ','Wind '))+(q0.wind!=null?w(q0.wind):'–'),q0.gust!=null?T('ριπές ','gusts ')+w(q0.gust):'',q0.wave!=null&&p.prof!=='lake'?T('κύμα ','waves ')+(U&&U.wave?U.wave(q0.wave):B.num(q0.wave,1)+' m'):''].filter(Boolean).join(' · ');
    var hd=bad?'⚠ '+T('Εκτός ορίων από ','Over your limits from ')+bad.t.slice(11,13)+':00':old?T('Πρόγνωση','Forecast'):'✓ '+T('Μέσα στα όριά σου','Within your limits');
    return {txt:hd+' · '+vals+' · '+T('ενημ. ','upd. ')+hmMs(f.at),cls:bad?'warn':old?'old':'ok'}; }catch(e){ return null; } }

/* ---------- φύλλο σχεδίου ---------- */
B.planSheet=function(date,opt){ opt=opt||{}; var ex=B.plans.get(date), td=ds(Date.now());
  var p=Object.assign({date:date,dur:4,prof:ls.get('alkyon-trip-prof-last',null)||(B.profBase?B.profBase():B.prof()),rem:{eve:true,am:true},cl:{done:{},eveX:[],amX:[]},wake:wakeDef()},ex||{});
  if(!p.dep){ var hr=opt.hr!=null?opt.hr:6; p.dep=atOf(date,pad(hr)+':00'); }
  if(opt.place&&!ex){ p.id=opt.place.id||''; p.name=opt.place.name||''; p.lat=opt.place.lat; p.lon=opt.place.lon; }
  if(p.lat==null){ var me=B.lastPos?B.lastPos():null; if(me){ p.lat=me.lat; p.lon=me.lon; p.name=p.name||T('Η θέση μου','My location'); } }
  p.cl=Object.assign({done:{},eveX:[],amX:[]},p.cl||{}); p.wake=Object.assign(wakeDef(),p.wake||{});
  var sh, body=h('div',{class:'bform tplan'}), lb=null;
  var badge=h('p',{class:'tplbadge',text:T('ΣΧΕΔΙΟ · ΔΕΝ ΕΧΕΙ ΞΕΚΙΝΗΣΕΙ','PLAN · NOT STARTED')});
  /* μέρα / ώρα / διάρκεια */
  var dayRow=h('div',{class:'chips tpldays',role:'radiogroup','aria-label':T('Μέρα','Day')}), tmIn=h('input',{type:'time',value:hmMs(p.dep)}), durRow=h('div',{class:'chips tpldur'});
  function dayDraw(){ dayRow.replaceChildren.apply(dayRow,[0,1,2].map(function(i){ var dd=ds(Date.now()+i*864e5); return h('button',{type:'button',class:'chip',role:'radio','aria-checked':String(dd===p.date),'aria-pressed':String(dd===p.date),text:dayTxt(dd),onclick:function(){ if(dd===p.date) return; if(B.plans.get(dd)&&dd!==date){ B.toast(T('Υπάρχει ήδη σχέδιο εκείνη τη μέρα.','There is already a plan that day.'),3000); return; } p.date=dd; p.dep=atOf(dd,tmIn.value); dayDraw(); paint(); }}); })); }
  function durDraw(){ durRow.replaceChildren.apply(durRow,[2,3,4,6,8].map(function(x){ return h('button',{type:'button',class:'chip','aria-pressed':String(+p.dur===x),text:x+T(' ώρες',' h'),onclick:function(){ p.dur=x; durDraw(); paint(); }}); })); }
  tmIn.addEventListener('input',function(){ p.dep=atOf(p.date,tmIn.value); paint(); });
  /* από πού */
  var tpRow=h('div',{class:'tptype',role:'radiogroup','aria-label':T('Από πού','From where')});
  function tpDraw(){ tpRow.replaceChildren.apply(tpRow,PROFS.filter(function(x){ return !B.PROF||B.PROF[x[0]]; }).map(function(x){ return h('button',{type:'button',role:'radio',class:'tpb','aria-checked':String(x[0]===p.prof),text:x[1],onclick:function(){ if(p.prof===x[0]) return; p.prof=x[0]; p.gear=null; tpDraw(); gearBuild(); paint(); }}); })); }
  /* εξοπλισμός: το ίδιο φύλλο με την έναρξη, με τις τιμές του σχεδίου (ή «Όπως την προηγούμενη» = η μνήμη του τύπου) */
  var gearW=h('div',{class:'tplgear'}), gsum=h('small',{class:'tgsum'});
  function gearBuild(){ lb=null; gearW.replaceChildren(); if(p.prof==='spear'||!B.lureStartBlock) return; B.withProf(p.prof,function(){ lb=B.lureStartBlock(p.gear||null); }); if(!lb) return;
    var det=h('details',{class:'tmore tlure tgear'},h('summary',null,h('span',{text:T('Τεχνική και εξοπλισμός','Technique and gear')}),gsum),lb.el);
    function gn(){ p.gearNames={tech:lb.tech?lb.tech():'',setNames:lb.setNames?lb.setNames():[],boxNames:lb.boxNames?lb.boxNames():[]}; }
    if(lb.onChange) lb.onChange(function(){ gsum.textContent=lb.sum()||T('όπως την προηγούμενη','as last time'); gn(); listDraw(); paint(); }); gn(); gsum.textContent=lb.sum()||T('όπως την προηγούμενη','as last time');
    gearW.append(h('small',{class:'sub',text:p.gear?T('Από το σχέδιο','From the plan'):T('Ξεκινά από: όπως την προηγούμενη φορά','Starts from: as last time')}),det); }
  /* θάλασσα */
  var sea=h('p',{class:'tcond tplsea',role:'status'});
  /* ξύπνημα ανάποδα */
  var wkOut=h('b',{class:'tplwk'}), wkRow=h('div',{class:'tplwkr'});
  function stp(k,lab){ var v=h('b',{text:p.wake[k]+'′'}); return h('div',{class:'tplst'},h('span',{text:lab}),h('button',{type:'button',class:'iconbtn sm','aria-label':lab+' −5′',text:'−',onclick:function(){ p.wake[k]=Math.max(0,(+p.wake[k]||0)-5); v.textContent=p.wake[k]+'′'; paint(); }}),v,h('button',{type:'button',class:'iconbtn sm','aria-label':lab+' +5′',text:'+',onclick:function(){ p.wake[k]=Math.min(180,(+p.wake[k]||0)+5); v.textContent=p.wake[k]+'′'; paint(); }})); }
  wkRow.append(stp('drive',T('Δρόμος','Drive')),stp('ice',T('Πάγος','Ice')),stp('pick',T('Παραλαβή φίλου','Pick up a friend')),stp('prep',T('Ετοιμασία','Getting ready')));
  /* λίστα */
  var listW=h('div',{class:'tpllist'});
  function listDraw(){ var L=lists(p); listW.replaceChildren();
    [['eve',T('ΑΠΟΨΕ','TONIGHT')],['am',T('ΤΟ ΠΡΩΙ','IN THE MORNING')]].forEach(function(g){ var arr=L[g[0]]; listW.append(h('span',{class:'lsh',text:g[1]}));
      arr.forEach(function(it){ var cb=h('input',{type:'checkbox',checked:!!p.cl.done[it],onchange:function(ev){ if(ev.target.checked) p.cl.done[it]=1; else delete p.cl.done[it]; }}); listW.append(h('label',{class:'chkrow'},cb,h('span',{text:it}))); });
      var inp=h('input',{type:'text',maxlength:'60',placeholder:T('+ Πρόσθεσε','+ Add')}); listW.append(h('div',{class:'inrow'},inp,h('button',{type:'button',class:'btn',text:T('Προσθήκη','Add'),onclick:function(){ var v=inp.value.trim(); if(!v) return; var k=g[0]+'X'; p.cl[k]=(p.cl[k]||[]).concat([v]); listDraw(); }}))); }); }
  /* υπενθυμίσεις */
  var rEve=h('input',{type:'checkbox',checked:(p.rem||{}).eve!==false}), rAm=h('input',{type:'checkbox',checked:(p.rem||{}).am!==false}), remInfo=h('small',{class:'sub tplrem'});
  rEve.addEventListener('change',paint); rAm.addEventListener('change',paint);
  var permOff=false; (function(){ var ln=LN(); if(ln&&ln.checkPermissions) try{ ln.checkPermissions().then(function(r){ permOff=!!(r&&r.display&&r.display!=='granted'); paint(); },function(){}); }catch(e){} })();
  function paint(){ tmIn.value=hmMs(p.dep); var wa=wakeAt(p), ea=eveAt(p);
    wkOut.textContent=T('Ξύπνημα ','Get up at ')+hmMs(wa)+(ds(wa)!==p.date?' ('+dayTxt(ds(wa)).toLowerCase()+')':'');
    var sl=seaLine(p); sea.hidden=!sl; if(sl){ sea.textContent=sl.txt; sea.className='tcond tplsea '+sl.cls; }
    var b=[]; if(rEve.checked) b.push(ea>Date.now()+60000?T('Βράδυ ','Evening ')+hmMs(ea)+(ds(ea)!==p.date?' ('+dayTxt(ds(ea)).toLowerCase()+')':''):T('η βραδινή πέρασε','evening already passed'));
    if(rAm.checked) b.push(wa>Date.now()+60000?T('Πρωί ','Morning ')+hmMs(wa):T('η πρωινή πέρασε','morning already passed'));
    remInfo.textContent=(permOff?T('⚠ Οι ειδοποιήσεις της εφαρμογής είναι κλειστές στο κινητό: θα σου ζητηθούν στην αποθήκευση. ','⚠ App notifications are off on the phone: you will be asked when you save. '):'')+(b.length?b.join(' · ')+'. ':'')+(LN()?'':T('Οι υπενθυμίσεις δουλεύουν στην εφαρμογή του κινητού. ','Reminders work in the phone app. '))+T('Βάλε και ξυπνητήρι στο κινητό: η ειδοποίηση μπορεί να αργήσει λίγα λεπτά.','Also set an alarm on your phone: the notification can be a few minutes late.'); }
  function collect(){ var q=Object.assign({},p,{rem:{eve:rEve.checked,am:rAm.checked},st:'ready'}); delete q.gearNames;
    if(lb&&lb.peek){ q.gear=lb.peek(); q.gearNames={tech:q.gear.tech,setNames:lb.setNames?lb.setNames():[],boxNames:lb.boxNames?lb.boxNames():[]}; } else if(p.prof==='spear'){ q.gear=null; }
    ls.set(WK,{drive:p.wake.drive,ice:p.wake.ice,pick:p.wake.pick,prep:p.wake.prep}); return q; }
  var saveB=h('button',{type:'button',class:'btn pri full tplsave',text:T('Αποθήκευση σχεδίου','Save plan'),onclick:function(){ var q=collect(); if(q.lat==null){ B.toast(T('Διάλεξε πρώτα τοποθεσία στην Πρόγνωση.','Pick a place in the Forecast first.'),3500); return; }
    if(date!==q.date){ cancelN(date); B.plans.set(date,null); } B.plans.set(q.date,q); var ln0=LN(); if(permOff&&ln0&&ln0.requestPermissions){ try{ ln0.requestPermissions().then(function(){ sched(B.plans.get(q.date)); },function(){}); }catch(e){} } else sched(B.plans.get(q.date)); sh.close(); B.toast(T('Το σχέδιο αποθηκεύτηκε. Δεν ειδοποιείται κανείς: η ασφάλεια ξεκινά μόνο με ▶ Έναρξη.','Plan saved. Nobody is alerted: safety starts only with ▶ Start.'),4500); if(opt.onSave) try{ opt.onSave(); }catch(e){} }});
  var acts=h('div',{class:'tplacts'});
  if(ex){ acts.append(h('button',{type:'button',class:'btn',text:T('Έναρξη…','Start…'),onclick:function(){ var q=collect(); B.plans.set(q.date,q); sh.close(); B.planStart(q.date); }}),
      h('button',{type:'button',class:'btn',text:T('Αναβολή 1 μέρα','Postpone 1 day'),onclick:function(){ var q=collect(), nd=ds(q.dep+864e5); if(B.plans.get(nd)){ B.toast(T('Υπάρχει ήδη σχέδιο την επόμενη μέρα.','There is already a plan the next day.'),3000); return; } cancelN(q.date); B.plans.set(q.date,null); q.date=nd; q.dep+=864e5; q.cl=Object.assign({},q.cl,{done:{}}); /* ChatGPT P1: νέα μέρα, η λίστα ξανά από την αρχή */ B.plans.set(nd,q); sched(B.plans.get(nd)); sh.close(); B.toast(T('Μεταφέρθηκε: ','Moved to: ')+dayTxt(nd)+' '+hmMs(q.dep),3000); if(opt.onSave) try{ opt.onSave(); }catch(e){} }}),
      h('button',{type:'button',class:'btn ghost',text:T('Ακύρωση σχεδίου','Cancel plan'),onclick:function(){ cancelN(date); B.plans.set(date,null); sh.close(); B.toast(T('Το σχέδιο ακυρώθηκε.','Plan cancelled.')); if(opt.onSave) try{ opt.onSave(); }catch(e){} }})); }
  dayDraw(); durDraw(); tpDraw(); gearBuild(); listDraw();
  body.append(badge,
    h('div',{class:'fld'},h('span',{text:T('Πότε','When')}),dayRow,h('label',{class:'ttime'},h('span',{text:T('Αναχώρηση','Departure')}),tmIn)),
    h('div',{class:'fld'},h('span',{text:T('Πόση ώρα','How long')}),durRow),
    p.name?h('p',{class:'sub tplplace',text:T('Τόπος: ','Place: ')+p.name}):null,
    h('div',{class:'fld'},h('span',{text:T('Από πού','From where')}),tpRow),
    gearW,sea,
    h('div',{class:'fld tplwake'},h('span',{text:T('Ξύπνημα (μετρά ανάποδα από την αναχώρηση)','Wake-up (counted back from departure)')}),wkOut,wkRow),
    h('details',{class:'tmore tpld',open:!!opt.list},h('summary',{text:T('Λίστα «Απόψε» / «Το πρωί»','“Tonight” / “Morning” list')}),listW),
    h('div',{class:'fld tplrems'},h('span',{text:T('Υπενθυμίσεις','Reminders')}),h('label',{class:'tg'},rEve,h('span',{text:T('Το βράδυ: μόνο τα «Απόψε»','In the evening: only “Tonight”')})),h('label',{class:'tg'},rAm,h('span',{text:T('Το πρωί, στην ώρα του ξυπνήματος','In the morning, at wake-up time')})),remInfo),
    h('p',{class:'tplsafe',text:'🛡 '+T('Η επαφή σου δεν ειδοποιείται από το σχέδιο. Η ασφάλεια ξεκινά μόνο όταν πατήσεις ▶ Έναρξη.','Your contact is not alerted by the plan. Safety starts only when you tap ▶ Start.')}),
    acts.children.length?acts:null,saveB);
  paint();
  sh=B.sheet({title:T('Σχέδιο εξόδου','Trip plan'),body:body});
  return sh; };

/* ---------- κάρτα σχεδίου (Πρόγνωση/Αρχική): σήμερα ή αύριο, με Αλλαγή / Αναβολή / Ακύρωση / Έναρξη… ---------- */
B.planCard=function(redraw){ var td=ds(Date.now()), tm=ds(Date.now()+864e5), p=[B.plans.get(td),B.plans.get(tm)].filter(function(x){ return x&&x.dep&&x.st!=='started'&&!expired(x); })[0]; if(!p) return null;
  var near=Math.abs(Date.now()-p.dep)<=3*3600000, tn=p.gear&&p.gear.tech&&B.lureTripTech?B.lureTripTech.name(p.gear.tech):'', pn=(PROFS.filter(function(x){ return x[0]===p.prof; })[0]||[])[1]||'';
  var c=h('section',{class:'card tplcard'},h('p',{class:'tplbadge',text:T('ΣΧΕΔΙΟ · ΔΕΝ ΕΧΕΙ ΞΕΚΙΝΗΣΕΙ','PLAN · NOT STARTED')}),
    h('b',{class:'tplh',text:dayTxt(p.date)+' '+hmMs(p.dep)+' · '+p.dur+T(' ώρες',' h')}),h('p',{class:'sub',text:[pn,tn,p.name].filter(Boolean).join(' · ')}),
    h('div',{class:'tplacts'},near?h('button',{type:'button',class:'btn pri',text:T('Έναρξη…','Start…'),onclick:function(){ B.planStart(p.date); }}):null,
      h('button',{type:'button',class:'btn',text:T('Αλλαγή','Edit'),onclick:function(){ B.planSheet(p.date,{onSave:redraw}); }}),
      h('button',{type:'button',class:'btn',text:T('Αναβολή 1 μέρα','Postpone 1 day'),onclick:function(){ var nd=ds(p.dep+864e5); if(B.plans.get(nd)){ B.toast(T('Υπάρχει ήδη σχέδιο την επόμενη μέρα.','There is already a plan the next day.'),3000); return; } cancelN(p.date); B.plans.set(p.date,null); var q=Object.assign({},p,{date:nd,dep:p.dep+864e5,cl:Object.assign({},p.cl||{},{done:{}})}); B.plans.set(nd,q); sched(B.plans.get(nd)); B.toast(T('Μεταφέρθηκε: ','Moved to: ')+dayTxt(nd)+' '+hmMs(q.dep),3000); if(redraw) redraw(); }}),
      h('button',{type:'button',class:'btn ghost',text:T('Ακύρωση','Cancel'),onclick:function(){ B.ask(T('Να ακυρωθεί το σχέδιο;','Cancel the plan?'),[T('Ακύρωση σχεδίου','Cancel plan'),T('Όχι','No')],true).then(function(y){ if(!y) return; cancelN(p.date); B.plans.set(p.date,null); if(redraw) redraw(); },function(){}); }})));
  return c; };
})();
