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
    var PL=B.limits?B.limits():null, pb=p.prof==='boat'||p.prof==='spear' /* στο Σχέδιο δεν ξέρουμε από πού μπαίνεις: το αυστηρότερο */, bad=win.filter(function(q){ return B.limBad(q,PL,pb); })[0], q0=win[0], U=window.AlkyonUnits, w=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; }, old=Date.now()-f.at>3*3600000;
    var wv0=B.limWave(q0,pb); /* m-open-wave: δείχνει το κύμα με το οποίο κρίνει */
    var vals=[(q0.dir!=null&&B.comp8?T('Άνεμος ','Wind ')+B.comp8(q0.dir)+' ':T('Άνεμος ','Wind '))+(q0.wind!=null?w(q0.wind):'–'),q0.gust!=null?T('ριπές ','gusts ')+w(q0.gust):'',wv0!=null&&p.prof!=='lake'?T('κύμα ','waves ')+(U&&U.wave?U.wave(wv0):B.num(wv0,1)+' m'):''].filter(Boolean).join(' · ');
    var mis=!bad&&B.limMiss?B.limMiss(win,p.prof==='lake',null,{ms:ms,from:p.dep,to:end}):null; /* m-miss-verdict */
    var nr=!bad&&!mis&&!old&&B.limNear?B.limNear(win,function(q){ return q._lim||(window.PF&&PF.lims?PF.lims():null); },p.prof==='lake',function(q){ return B.nearWv(q.wave,q.waveOff,p.prof==='boat'); }):null; /* m-near-lim */
    var hd=bad?'⚠ '+T('Εκτός ορίων από ','Over your limits from ')+bad.t.slice(11,13)+':00':old?T('Πρόγνωση','Forecast'):mis?'ⓘ '+B.limMissTxt(mis):nr?'! '+B.limNearTxt(nr):'✓ '+T('Μέσα στα όριά σου','Within your limits');
    return {hd:hd,wn:(hd.charAt(0)==='✓'||!!nr)&&p.prof!=='lake',act:nr?B.limNearAct(nr):null,txt:hd+' · '+vals+' · '+T('ενημ. ','upd. ')+hmMs(f.at),cls:bad||nr?'warn':old||mis?'old':'ok'}; }catch(e){ return null; } }

/* ---------- m-plan-b · Σενάρια (Dinos 18/12/2026 13:55 «Ναι» στο brief claude/alkyon-m-plan-brief-2026-12-18.md)
   Έτοιμες επιλογές για το σχέδιο: τύπος, τεχνική/εξοπλισμός, στόχοι, διάρκεια, τόπος, ξύπνημα, δικά σου στη λίστα, υπενθυμίσεις ναι/όχι.
   ΠΟΤΕ επαφή, όρια ασφαλείας, ώρα αναχώρησης ή μέρα. Τοπικά (alkyon-plan-scen) και στο αντίγραφο ασφαλείας (SETK του tackle-core).
   Ποτέ σιωπηλή αλλαγή: όταν αλλάζει ένα σχέδιο που ήρθε από σενάριο, ρωτά «Ενημέρωση σεναρίου;». */
var SK='alkyon-plan-scen', SKA='alkyon-plan-scen-ask', SCN_MAX=30;
function scAll(){ var a=ls.get(SK,[]); return Array.isArray(a)?a.filter(function(s){ return s&&s.id&&typeof s.name==='string'; }):[]; }
function scPut(a){ var ok=ls.set(SK,a.slice(0,SCN_MAX)); B.emit&&B.emit('store',SK); return ok!==false; }
function scGet(id){ return id?scAll().filter(function(s){ return s.id===id; })[0]||null:null; }
function profName(k){ return (PROFS.filter(function(x){ return x[0]===k; })[0]||[])[1]||''; }
function techNm(k){ try{ return k&&B.lureTripTech?B.lureTripTech.name(k)||'':''; }catch(e){ return ''; } }
function kmBetween(a,b){ var R=6371, r=Math.PI/180, dl=(b.lat-a.lat)*r, dn=(b.lon-a.lon)*r, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)*Math.sin(dn/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
var GEN=/^(Η θέση μου|My location|Σημείο χάρτη|Map point|Σημείο πρόγνωσης|Forecast point|Σημείο|Point)$/;
/* σύντομο όνομα τόπου: όνομα που έδωσες / σημείο σου / γνωστό μέρος· ποτέ συντεταγμένες στο όνομα */
function placeShort(pl){ if(!pl) return ''; if(pl.name&&!GEN.test(pl.name)) return pl.name; var n=''; try{ n=B.placeName?B.placeName({name:'',lat:pl.lat,lon:pl.lon}):''; }catch(e){} n=String(n||'').replace(/^(Κοντά: |Near )/,''); return /^-?\d/.test(n)?'':n; }
function scAuto(s,skip){ var a=techNm(s.gear&&s.gear.tech)||profName(s.prof), b=placeShort(s.place), base=[a,b].filter(Boolean).join(' · ')||T('Σενάριο','Scenario'), n=base, i=2, names=scAll().filter(function(x){ return x.id!==skip; }).map(function(x){ return x.name; });
  while(names.indexOf(n)>=0){ n=base+' '+i; i++; } return n; }
function gearOf(g){ if(!g||typeof g!=='object') return null; return {tech:g.tech||'',sets:(g.sets||[]).slice(0,10),boxes:(g.boxes||[]).slice(0,20),box:(g.box||[]).slice(0,5),bag:g.bag||''}; }
/* μόνο τα επιτρεπτά πεδία: εδώ δεν μπαίνει ποτέ date, dep, επαφή ή όρια */
function scFrom(p){ var w=p.wake||wakeDef(), cl=p.cl||{};
  return {prof:p.prof||'boat',gear:p.prof==='spear'?null:gearOf(p.gear),tg:(p.tg||[]).slice(0,4).map(function(x){ return {name:x.name||'',latin:x.latin||''}; }),dur:+p.dur||4,
    place:p.lat!=null?{id:p.id||'',name:p.name||'',lat:+(+p.lat).toFixed(4),lon:+(+p.lon).toFixed(4)}:null,
    wake:{drive:+w.drive||0,ice:+w.ice||0,pick:+w.pick||0,prep:+w.prep||0},clX:{eveX:(cl.eveX||[]).slice(0,30),amX:(cl.amX||[]).slice(0,30)},rem:{eve:(p.rem||{}).eve!==false,am:(p.rem||{}).am!==false}}; }
function scSig(s){ var g=s.gear||{}; return JSON.stringify([s.prof,g.tech||'',(g.sets||[]).slice().sort(),(g.boxes||[]).slice().sort(),g.box||[],g.bag||'',(s.tg||[]).map(function(x){ return x.latin||x.name; }),+s.dur,s.place?[s.place.name,s.place.lat,s.place.lon]:null,s.wake,s.clX,s.rem]); }
function scSum(s){ var g=s.gear||{}, n=[profName(s.prof),techNm(g.tech),placeShort(s.place),(+s.dur||4)+T(' ώρες',' h')];
  if((g.sets||[]).length) n.push(g.sets.length+T(' σετ',' sets')); if((g.boxes||[]).length) n.push(g.boxes.length+T(g.boxes.length===1?' κουτί':' κουτιά',g.boxes.length===1?' box':' boxes'));
  return n.filter(Boolean).join(' · '); }
function scAdd(p,name){ var s=Object.assign(scFrom(p),{id:'sc-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:Date.now()}); s.name=String(name||'').trim().slice(0,40)||scAuto(s); var a=scAll(); if(a.length>=SCN_MAX) return null; a.unshift(s); return scPut(a)?s:null; }
function scUpd(id,p){ var a=scAll(), i=-1; a.forEach(function(x,j){ if(x.id===id) i=j; }); if(i<0) return false; a[i]=Object.assign({},a[i],scFrom(p),{t:Date.now()}); return scPut(a); }
function scRen(id,name){ name=String(name||'').trim().slice(0,40); if(!name) return false; var a=scAll(); a.forEach(function(x){ if(x.id===id) x.name=name; }); return scPut(a); }
function scDel(id){ var a=scAll(), i=-1; a.forEach(function(x,j){ if(x.id===id) i=j; }); if(i<0) return null; var d=a.splice(i,1)[0]; scPut(a); return {s:d,i:i}; }
/* εφαρμογή σεναρίου σε σχέδιο: ΔΕΝ αγγίζει μέρα/ώρα (date, dep) */
function scApply(p,s){ p.prof=s.prof||p.prof; p.gear=s.gear?Object.assign({},s.gear):null; p.tg=(s.tg||[]).slice(); p.dur=+s.dur||p.dur;
  if(s.place&&s.place.lat!=null){ p.id=s.place.id||''; p.name=s.place.name||''; p.lat=s.place.lat; p.lon=s.place.lon; }
  p.wake=Object.assign(wakeDef(),s.wake||{}); p.cl=Object.assign({},p.cl||{},{eveX:((s.clX||{}).eveX||[]).slice(),amX:((s.clX||{}).amX||[]).slice()}); p.rem=Object.assign({eve:true,am:true},s.rem||{}); p.scen=s.id; return p; }
B.planScen={list:scAll,get:scGet,from:scFrom,sig:scSig,sum:scSum,auto:scAuto,add:scAdd,upd:scUpd,ren:scRen,del:scDel,apply:scApply,KEY:SK};

/* πρόταση ΜΙΑ φορά, μετά τη 2η όμοια έξοδο (ίδιος τύπος + ίδια τεχνική + αφετηρία ≤ 5 km), αν δεν υπάρχει ήδη τέτοιο σενάριο.
   Μένει ως κάρτα στην Πρόγνωση ώσπου να απαντήσεις (ή 7 μέρες από την πρώτη φορά)· μετά ποτέ ξανά για τον ίδιο συνδυασμό. */
function tripPos(t){ var c=t&&t.cond0; if(c&&c.lat!=null&&c.lon!=null) return {lat:+c.lat,lon:+c.lon}; if(t&&t.lat!=null&&t.lon!=null) return {lat:+t.lat,lon:+t.lon}; return null; }
function tripTech(t){ return (t&&t.lure&&t.lure.tech)||''; }
function scKey(t,pos){ return (t.prof||'boat')+'|'+tripTech(t)+'|'+pos.lat.toFixed(2)+','+pos.lon.toFixed(2); }
function scSuggest(){ try{ if(scAll().length>=SCN_MAX) return null; var T0=(B.store&&B.store.raw?B.store.raw('trips'):[]).filter(function(t){ return t&&!t.deleted&&t.startMs&&tripPos(t); }).sort(function(a,b){ return b.startMs-a.startMs; });
    var last=T0[0]; if(!last||Date.now()-last.startMs>30*864e5) return null; var pos=tripPos(last), pr=last.prof||'boat', tc=tripTech(last);
    var same=T0.filter(function(t){ return (t.prof||'boat')===pr&&tripTech(t)===tc&&kmBetween(pos,tripPos(t))<=5; }); if(same.length<2) return null;
    if(scAll().some(function(s){ return s.prof===pr&&((s.gear&&s.gear.tech)||'')===tc&&s.place&&kmBetween(pos,s.place)<=5; })) return null;
    var A=ls.get(SKA,{})||{}, key=scKey(last,pos), done=A.done||{}, shown=A.shown||{}; if(done[key]) return null; if(shown[key]&&Date.now()-shown[key]>7*864e5) return null;
    var hrs=Math.max(1,Math.round(((last.endMs||last.startMs)-last.startMs)/3600000)), dur=[2,3,4,6,8].reduce(function(b,x){ return Math.abs(x-hrs)<Math.abs(b-hrs)?x:b; },4);
    var pl={id:'',name:'',lat:+pos.lat.toFixed(4),lon:+pos.lon.toFixed(4)}; pl.name=placeShort(pl);
    var p={prof:pr,gear:pr==='spear'?null:gearOf(last.lure||null),tg:(last.targets||(last.target?[last.target]:[])||[]),dur:dur,lat:pl.lat,lon:pl.lon,name:pl.name,id:'',wake:wakeDef(),rem:{eve:true,am:true}};
    return {key:key,n:same.length,p:p,name:scAuto(scFrom(p))}; }catch(e){ return null; } }
function askMark(key,k){ var A=ls.get(SKA,{})||{}; A[k]=Object.assign({},A[k]||{}); if(k==='done'||!A[k][key]) A[k][key]=Date.now(); ls.set(SKA,A); }
B.planScenAsk=function(redraw){ var sg=scSuggest(); if(!sg) return null; askMark(sg.key,'shown');
  var c=h('section',{class:'card tscnask',role:'region','aria-label':T('Πρόταση σεναρίου','Scenario suggestion')},
    h('p',{class:'tplbadge',text:T('ΣΕΝΑΡΙΟ','SCENARIO')}),
    h('b',{class:'tplh',text:sg.name}),
    h('p',{class:'sub',text:T('Βγήκες '+sg.n+' φορές έτσι. Να το κρατήσω ως σενάριο; Την επόμενη φορά το σχέδιο γεμίζει με ένα πάτημα (τύπος, τεχνική, εξοπλισμός, διάρκεια, τόπος). Δεν κρατά επαφή, όρια, ώρα ή μέρα.','You went out like this '+sg.n+' times. Keep it as a scenario? Next time the plan fills in with one tap (type, technique, gear, duration, place). It keeps no contact, limits, time or day.')}),
    h('div',{class:'tplacts'},
      h('button',{type:'button',class:'btn pri',text:T('Κράτησέ το','Keep it'),onclick:function(){ askMark(sg.key,'done'); var s=scAdd(sg.p,sg.name); if(s) B.toast(T('Κρατήθηκε: «','Kept: “')+s.name+T('». Το βρίσκεις στο Σχέδιο εξόδου και στις Ρυθμίσεις › Σενάρια.','”. Find it in Trip plan and in Settings › Scenarios.'),5000,{label:T('Αναίρεση','Undo'),fn:function(){ scDel(s.id); if(redraw) redraw(); }}); else B.toast(T('Δεν αποθηκεύτηκε.','Not saved.'),3000); if(redraw) redraw(); }}),
      h('button',{type:'button',class:'btn ghost',text:T('Όχι, ευχαριστώ','No, thanks'),onclick:function(){ askMark(sg.key,'done'); c.remove(); }})));
  return c; };

/* Ρυθμίσεις › Σενάρια: μετονομασία, διαγραφή (με Αναίρεση), «Σχέδιο ›» */
function nextFree(){ for(var i=1;i<3;i++){ var d=ds(Date.now()+i*864e5); if(!B.plans.get(d)) return d; } return null; }
function renSheet(s,done){ var inp=h('input',{type:'text',maxlength:'40',value:s.name,'aria-label':T('Όνομα σεναρίου','Scenario name')}), sh;
  var ok=h('button',{type:'button',class:'btn pri full',text:T('Αποθήκευση','Save'),onclick:function(){ var v=inp.value.trim(); if(!v){ inp.focus(); return; } if(scAll().some(function(x){ return x.id!==s.id&&x.name===v; })){ B.toast(T('Υπάρχει ήδη σενάριο με αυτό το όνομα.','There is already a scenario with that name.'),3000); return; } scRen(s.id,v); sh.close(); if(done) done(); }});
  sh=B.sheet({stack:true,title:T('Μετονομασία','Rename'),body:h('div',{class:'bform tscnren'},h('label',{class:'fld'},h('span',{text:T('Όνομα','Name')}),inp),ok)}); setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(e){} },250); }
B.planScenSheet=function(onClose){ var body=h('div',{class:'bform tscn'}), sh;
  function draw(){ var a=scAll(); body.replaceChildren(h('p',{class:'sub',text:T('Έτοιμες επιλογές για το Σχέδιο εξόδου: τύπος, τεχνική και εξοπλισμός, διάρκεια, τόπος, ξύπνημα και τα δικά σου στη λίστα. Δεν κρατούν ποτέ επαφή, όρια ασφαλείας, ώρα ή μέρα.','Ready choices for the Trip plan: type, technique and gear, duration, place, wake-up and your own list items. They never keep a contact, safety limits, time or day.')}));
    if(!a.length){ body.append(h('p',{class:'tscnemp',text:T('Δεν έχεις σενάρια ακόμα. Στο Σχέδιο εξόδου τσέκαρε «Κράτησέ το ως σενάριο».','No scenarios yet. In the Trip plan, tick “Keep it as a scenario”.')})); return; }
    a.forEach(function(s){ body.append(h('div',{class:'tscnrow'},h('b',{class:'tscnn',text:s.name}),h('small',{class:'tscns',text:scSum(s)}),
      h('div',{class:'tplacts'},
        h('button',{type:'button',class:'btn',text:T('Σχέδιο ›','Plan ›'),'aria-label':T('Νέο σχέδιο από ','New plan from ')+s.name,onclick:function(){ var d=nextFree(); if(!d){ B.toast(T('Υπάρχουν ήδη σχέδια για αύριο και μεθαύριο.','There are already plans for tomorrow and the day after.'),3500); return; } sh.close(); setTimeout(function(){ B.planSheet(d,{scen:s.id}); },250); }}),
        h('button',{type:'button',class:'btn',text:T('Μετονομασία','Rename'),'aria-label':T('Μετονομασία: ','Rename: ')+s.name,onclick:function(){ renSheet(s,draw); }}),
        h('button',{type:'button',class:'btn ghost',text:T('Διαγραφή','Delete'),'aria-label':T('Διαγραφή: ','Delete: ')+s.name,onclick:function(){ var r=scDel(s.id); draw(); if(r) B.toast(T('Διαγράφηκε: «','Deleted: “')+r.s.name+T('». Τα σχέδια που έχεις δεν αλλάζουν.','”. Your existing plans do not change.'),6000,{label:T('Αναίρεση','Undo'),fn:function(){ var b=scAll(); b.splice(Math.min(r.i,b.length),0,r.s); scPut(b); draw(); }}); }})))); }); }
  draw(); sh=B.sheet({title:T('Σενάρια εξόδου','Trip scenarios'),body:body,onclose:onClose||null}); return sh; };

/* ---------- φύλλο σχεδίου ---------- */
B.planSheet=function(date,opt){ opt=opt||{}; var ex=B.plans.get(date), td=ds(Date.now());
  var p=Object.assign({date:date,dur:4,prof:ls.get('alkyon-trip-prof-last',null)||(B.profBase?B.profBase():B.prof()),rem:{eve:true,am:true},cl:{done:{},eveX:[],amX:[]},wake:wakeDef()},ex||{});
  if(!p.dep){ var hr=opt.hr!=null?opt.hr:6; p.dep=atOf(date,pad(hr)+':00'); }
  if(opt.place&&!ex){ p.id=opt.place.id||''; p.name=opt.place.name||''; p.lat=opt.place.lat; p.lon=opt.place.lon; }
  if(opt.scen&&!ex){ var s00=scGet(opt.scen); if(s00) scApply(p,s00); } /* m-plan-b: «Σχέδιο ›» από τις Ρυθμίσεις › Σενάρια */
  if(p.lat==null){ var me=B.lastPos?B.lastPos():null; if(me){ p.lat=me.lat; p.lon=me.lon; p.name=p.name||T('Η θέση μου','My location'); } }
  p.cl=Object.assign({done:{},eveX:[],amX:[]},p.cl||{}); p.wake=Object.assign(wakeDef(),p.wake||{});
  var sh, body=h('div',{class:'bform tplan'}), lb=null;
  var badge=h('p',{class:'tplbadge',text:T('ΣΧΕΔΙΟ · ΔΕΝ ΕΧΕΙ ΞΕΚΙΝΗΣΕΙ','PLAN · NOT STARTED')});
  /* m-plan-b: «Ξεκίνα από σενάριο» (μόνο αν έχεις σενάρια)· αλλάζει τύπο/εξοπλισμό/διάρκεια/τόπο/ξύπνημα/λίστα, ποτέ μέρα ή ώρα */
  var scRow=h('div',{class:'chips tplscn',role:'radiogroup','aria-label':T('Ξεκίνα από σενάριο','Start from a scenario')}), scFld=h('div',{class:'fld tplscnf'},h('span',{text:T('Ξεκίνα από σενάριο','Start from a scenario')}),scRow);
  function scRowDraw(){ var a=scAll(); scFld.hidden=!a.length; scRow.replaceChildren.apply(scRow,a.map(function(s){ var on=p.scen===s.id; return h('button',{type:'button',class:'chip',role:'radio','aria-checked':String(on),'aria-pressed':String(on),text:s.name,onclick:function(){ if(p.scen===s.id) return; scApply(p,s); nameEd=false; scRowDraw(); durDraw(); tpDraw(); gearBuild(); wkDraw(); listDraw(); rEve.checked=p.rem.eve!==false; rAm.checked=p.rem.am!==false; paint(); }}); })); }
  var nameEd=false;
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
    var gs0=function(){ return lb.sum()||(p.gear?T('χωρίς τεχνική ή εξοπλισμό','no technique or gear'):T('όπως την προηγούμενη','as last time')); }; /* m-plan-b: όχι «όπως την προηγούμενη» όταν ο εξοπλισμός ήρθε από σχέδιο/σενάριο */
    if(lb.onChange) lb.onChange(function(){ gsum.textContent=gs0(); gn(); listDraw(); paint(); }); gn(); gsum.textContent=gs0();
    var scn=scGet(p.scen); gearW.append(h('small',{class:'sub',text:scn&&p.gear?T('Από το σενάριο «','From the scenario “')+scn.name+T('»','”'):p.gear?T('Από το σχέδιο','From the plan'):T('Ξεκινά από: όπως την προηγούμενη φορά','Starts from: as last time')}),det); }
  /* θάλασσα */
  var sea=h('p',{class:'tcond tplsea',role:'status'}), placeEl=h('p',{class:'sub tplplace'});
  /* ξύπνημα ανάποδα */
  var wkOut=h('b',{class:'tplwk'}), wkRow=h('div',{class:'tplwkr'});
  function stp(k,lab){ var v=h('b',{text:p.wake[k]+'′'}); return h('div',{class:'tplst'},h('span',{text:lab}),h('button',{type:'button',class:'iconbtn sm','aria-label':lab+' −5′',text:'−',onclick:function(){ p.wake[k]=Math.max(0,(+p.wake[k]||0)-5); v.textContent=p.wake[k]+'′'; paint(); }}),v,h('button',{type:'button',class:'iconbtn sm','aria-label':lab+' +5′',text:'+',onclick:function(){ p.wake[k]=Math.min(180,(+p.wake[k]||0)+5); v.textContent=p.wake[k]+'′'; paint(); }})); }
  function wkDraw(){ wkRow.replaceChildren(stp('drive',T('Δρόμος','Drive')),stp('ice',T('Πάγος','Ice')),stp('pick',T('Παραλαβή φίλου','Pick up a friend')),stp('prep',T('Ετοιμασία','Getting ready'))); }
  wkDraw();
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
    placeEl.hidden=!p.name; placeEl.textContent=p.name?T('Τόπος: ','Place: ')+p.name:''; scPaint();
    wkOut.textContent=T('Ξύπνημα ','Get up at ')+hmMs(wa)+(ds(wa)!==p.date?' ('+dayTxt(ds(wa)).toLowerCase()+')':'');
    var sl=seaLine(p); sea.hidden=!sl; if(sl){ var wn=sl.wn&&B.windNote?B.windNote(sl.hd,sl.txt.slice(sl.hd.length),sl.act):null; if(!wn) sea.textContent=sl.txt; else if(sea.textContent!==wn.textContent) sea.replaceChildren(wn); /* m-wind-note */ sea.className='tcond tplsea '+sl.cls; }
    var b=[]; if(rEve.checked) b.push(ea>Date.now()+60000?T('Βράδυ ','Evening ')+hmMs(ea)+(ds(ea)!==p.date?' ('+dayTxt(ds(ea)).toLowerCase()+')':''):T('η βραδινή πέρασε','evening already passed'));
    if(rAm.checked) b.push(wa>Date.now()+60000?T('Πρωί ','Morning ')+hmMs(wa):T('η πρωινή πέρασε','morning already passed'));
    remInfo.textContent=(permOff?T('⚠ Οι ειδοποιήσεις της εφαρμογής είναι κλειστές στο κινητό: θα σου ζητηθούν στην αποθήκευση. ','⚠ App notifications are off on the phone: you will be asked when you save. '):'')+(b.length?b.join(' · ')+'. ':'')+(LN()?'':T('Οι υπενθυμίσεις δουλεύουν στην εφαρμογή του κινητού. ','Reminders work in the phone app. '))+T('Βάλε και ξυπνητήρι στο κινητό: η ειδοποίηση μπορεί να αργήσει λίγα λεπτά.','Also set an alarm on your phone: the notification can be a few minutes late.'); }
  function collect(){ var q=Object.assign({},p,{rem:{eve:rEve.checked,am:rAm.checked},st:'ready'}); delete q.gearNames;
    if(lb&&lb.peek){ q.gear=lb.peek(); q.gearNames={tech:q.gear.tech,setNames:lb.setNames?lb.setNames():[],boxNames:lb.boxNames?lb.boxNames():[]}; } else if(p.prof==='spear'){ q.gear=null; }
    ls.set(WK,{drive:p.wake.drive,ice:p.wake.ice,pick:p.wake.pick,prep:p.wake.prep}); return q; }
  /* m-plan-b: «Κράτησέ το ως σενάριο» (με αυτόματο όνομα «Τεχνική · Τόπος», που αλλάζει) ή, αν το σχέδιο ήρθε από σενάριο, μόνο ενημέρωση */
  var scCb=h('input',{type:'checkbox'}), scName=h('input',{type:'text',maxlength:'40',class:'tscnname','aria-label':T('Όνομα σεναρίου','Scenario name')}), scNameW=h('label',{class:'fld tscnnw',hidden:true},h('span',{text:T('Όνομα σεναρίου','Scenario name')}),scName);
  var scNew=h('div',{class:'tscnsave'},h('label',{class:'tg'},scCb,h('span',null,h('b',{text:T('Κράτησέ το ως σενάριο','Keep it as a scenario')}),h('small',{class:'tgs',text:T('για να το ξαναβρείς με ένα πάτημα· χωρίς ώρα, μέρα, επαφή ή όρια','to reuse it with one tap; no time, day, contact or limits')}))),scNameW);
  var scFrom0=h('p',{class:'sub tscnfrom'});
  scCb.addEventListener('change',function(){ scNameW.hidden=!scCb.checked; scPaint(); }); scName.addEventListener('input',function(){ nameEd=true; });
  function scPaint(){ var s0=scGet(p.scen); scNew.hidden=!!s0; scFrom0.hidden=!s0;
    if(s0){ scFrom0.textContent=T('Από το σενάριο «','From the scenario “')+s0.name+T('». Η μέρα, η ώρα και η ασφάλεια (επαφή, όρια) δεν αλλάζουν από το σενάριο. Αν αλλάξεις κάτι, θα σε ρωτήσω αν θα ενημερωθεί και το σενάριο.','”. The day, time and safety (contact, limits) are not changed by the scenario. If you change something, I will ask whether to update the scenario too.'); return; }
    if(!nameEd){ var tc=lb&&lb.tech?lb.tech():(p.gear&&p.gear.tech)||''; scName.value=scAuto({prof:p.prof,gear:{tech:p.prof==='spear'?'':tc},place:p.lat!=null?{name:p.name,lat:p.lat,lon:p.lon}:null}); } }
  var saveB=h('button',{type:'button',class:'btn pri full tplsave',text:T('Αποθήκευση σχεδίου','Save plan'),onclick:function(){ var q=collect(); if(q.lat==null){ B.toast(T('Διάλεξε πρώτα τοποθεσία στην Πρόγνωση.','Pick a place in the Forecast first.'),3500); return; }
    var s0=scGet(q.scen); if(!s0) delete q.scen;
    function fin(note){ if(date!==q.date){ cancelN(date); B.plans.set(date,null); } B.plans.set(q.date,q); var ln0=LN(); if(permOff&&ln0&&ln0.requestPermissions){ try{ ln0.requestPermissions().then(function(){ sched(B.plans.get(q.date)); },function(){}); }catch(e){} } else sched(B.plans.get(q.date)); sh.close(); B.toast(T('Το σχέδιο αποθηκεύτηκε.','Plan saved.')+(note||'')+' '+T('Δεν ειδοποιείται κανείς: η ασφάλεια ξεκινά μόνο με ▶ Έναρξη.','Nobody is alerted: safety starts only with ▶ Start.'),note?6000:4500); if(opt.onSave) try{ opt.onSave(); }catch(e){} }
    if(s0){ if(scSig(scFrom(q))===scSig(s0)){ fin(''); return; } /* ποτέ σιωπηλά: ρωτά */
      B.ask(T('Άλλαξες το σχέδιο. Να ενημερωθεί και το σενάριο «','You changed the plan. Update the scenario “')+s0.name+T('»;','” too?'),[T('Ενημέρωση σεναρίου','Update scenario'),T('Μόνο αυτό το σχέδιο','This plan only')],false,true).then(function(y){ var ok=y&&scUpd(s0.id,q); fin(ok?T(' Το σενάριο ενημερώθηκε.',' The scenario was updated.'):''); },function(){ fin(''); }); return; }
    if(scCb.checked){ var nm=scName.value.trim()||scAuto(scFrom(q)); if(scAll().some(function(x){ return x.name===nm; })){ B.toast(T('Υπάρχει ήδη σενάριο με αυτό το όνομα.','There is already a scenario with that name.'),3000); scName.focus(); return; }
      var ns=scAdd(q,nm); if(ns){ q.scen=ns.id; fin(T(' Κρατήθηκε και ως σενάριο «',' Also kept as the scenario “')+ns.name+T('».','”.')); } else fin(T(' Το σενάριο δεν κρατήθηκε (έως '+SCN_MAX+' σενάρια).',' The scenario was not kept (up to '+SCN_MAX+' scenarios).')); return; }
    fin(''); }});
  var acts=h('div',{class:'tplacts'});
  if(ex){ acts.append(h('button',{type:'button',class:'btn',text:T('Έναρξη…','Start…'),onclick:function(){ var q=collect(); B.plans.set(q.date,q); sh.close(); B.planStart(q.date); }}),
      h('button',{type:'button',class:'btn',text:T('Αναβολή 1 μέρα','Postpone 1 day'),onclick:function(){ var q=collect(), nd=ds(q.dep+864e5); if(B.plans.get(nd)){ B.toast(T('Υπάρχει ήδη σχέδιο την επόμενη μέρα.','There is already a plan the next day.'),3000); return; } cancelN(q.date); B.plans.set(q.date,null); q.date=nd; q.dep+=864e5; q.cl=Object.assign({},q.cl,{done:{}}); /* ChatGPT P1: νέα μέρα, η λίστα ξανά από την αρχή */ B.plans.set(nd,q); sched(B.plans.get(nd)); sh.close(); B.toast(T('Μεταφέρθηκε: ','Moved to: ')+dayTxt(nd)+' '+hmMs(q.dep),3000); if(opt.onSave) try{ opt.onSave(); }catch(e){} }}),
      h('button',{type:'button',class:'btn ghost',text:T('Ακύρωση σχεδίου','Cancel plan'),onclick:function(){ cancelN(date); B.plans.set(date,null); sh.close(); B.toast(T('Το σχέδιο ακυρώθηκε.','Plan cancelled.')); if(opt.onSave) try{ opt.onSave(); }catch(e){} }})); }
  dayDraw(); durDraw(); tpDraw(); gearBuild(); listDraw(); scRowDraw();
  body.append(badge,scFld,
    h('div',{class:'fld'},h('span',{text:T('Πότε','When')}),dayRow,h('label',{class:'ttime'},h('span',{text:T('Αναχώρηση','Departure')}),tmIn)),
    h('div',{class:'fld'},h('span',{text:T('Πόση ώρα','How long')}),durRow),
    placeEl,
    h('div',{class:'fld'},h('span',{text:T('Από πού','From where')}),tpRow),
    gearW,sea,
    h('div',{class:'fld tplwake'},h('span',{text:T('Ξύπνημα (μετρά ανάποδα από την αναχώρηση)','Wake-up (counted back from departure)')}),wkOut,wkRow),
    h('details',{class:'tmore tpld',open:!!opt.list},h('summary',{text:T('Λίστα «Απόψε» / «Το πρωί»','“Tonight” / “Morning” list')}),listW),
    h('div',{class:'fld tplrems'},h('span',{text:T('Υπενθυμίσεις','Reminders')}),h('label',{class:'tg'},rEve,h('span',{text:T('Το βράδυ: μόνο τα «Απόψε»','In the evening: only “Tonight”')})),h('label',{class:'tg'},rAm,h('span',{text:T('Το πρωί, στην ώρα του ξυπνήματος','In the morning, at wake-up time')})),remInfo),
    h('p',{class:'tplsafe',text:'🛡 '+T('Η επαφή σου δεν ειδοποιείται από το σχέδιο. Η ασφάλεια ξεκινά μόνο όταν πατήσεις ▶ Έναρξη.','Your contact is not alerted by the plan. Safety starts only when you tap ▶ Start.')}),
    acts.children.length?acts:null,scFrom0,scNew,saveB);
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
