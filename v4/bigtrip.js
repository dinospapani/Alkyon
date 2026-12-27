/* Alkyon 4 · Μεγάλα κουμπιά κατά την έξοδο (v31z545)
   Για βρεγμένα χέρια, γάντια και κύμα: μία οθόνη με 4 μεγάλα κουμπιά (Ψάρι, Χάθηκε, Λαγοκέφαλος, MOB), 2 μεσαία (Σημείο, Άγκυρα· στάδιο 5) και τα βασικά
   (ώρα, ώρα επιστροφής, απόσταση από το λιμάνι, άνεμος). Το «Ψάρι» καταγράφεται αμέσως· το είδος συμπληρώνεται μετά από το Ημερολόγιο.
   Το MOB θέλει ένα πάτημα, με «Ακύρωση» για 10″ (m-topcard-trip· m-safety-ui 17/12: ίδιο κείμενο παντού). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, el=null, tm=null;
function tripOn(){ try{ return !!(B.trip&&B.trip.active()); }catch(e){ return false; } }
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function km(a,b,c,d){ var r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*6371; }
var bw={fc:null,lat:0,lon:0,t:0,busy:false,fail:0};
function boatHour(){ var p=null; try{ p=B.lastPos(); }catch(e){} if(!p||typeof p.lat!=='number'||!window.PF||!PF.getForecast) return null; var now=Date.now();
  var far=!bw.fc||Math.abs(bw.lat-p.lat)>0.045||Math.abs(bw.lon-p.lon)>0.055, old=now-bw.t>25*60000;
  if((far||old)&&!bw.busy&&now-bw.fail>60000&&navigator.onLine!==false){ bw.busy=true; var la=p.lat, lo=p.lon; PF.getForecast(la,lo,undefined,{days:2}).then(function(fc){ bw.busy=false; if(fc&&fc.days){ bw.fc=fc; bw.lat=la; bw.lon=lo; bw.t=Date.now(); if(el) paint(); } else bw.fail=Date.now(); }).catch(function(){ bw.busy=false; bw.fail=Date.now(); }); }
  var fc=bw.fc; if(!fc||now-bw.t>3*3600000||Math.abs(bw.lat-p.lat)>0.2||Math.abs(bw.lon-p.lon)>0.25) return null;
  var tz=Number.isFinite(+fc.tz)?+fc.tz:0, nowK=new Date(now+tz*60000).toISOString().slice(0,13), q=null; (fc.days||[]).forEach(function(d){ (d.hours||[]).forEach(function(x){ if(!q&&x&&x.t&&x.t.slice(0,13)>=nowK) q=x; }); }); return q; }
B.bigTripWx=boatHour; /* για τα tests */
function info(){ var out=[], now=Date.now(), s=null; try{ s=B.trip.state(); }catch(e){}
  out.push([hm(now),T('ώρα','time')]);
  if(s&&s.due&&!(s.fromWatch&&s.noAlert)){ var m=Math.round((s.due-now)/60000); out.push([hm(s.due),m>=0?(B.stormTrip&&B.stormTrip.back()?T('αρχικό πλάνο · σε ','original plan · in '):T('επιστροφή · σε ','back · in '))+(m>=60?Math.floor(m/60)+T('ω ','h ')+(m%60)+'′':m+'′'):T('πέρασε η ώρα επιστροφής','past return time')]); }
  try{ var sm=B.smart&&B.smart.state(), p=B.lastPos(); if(sm&&sm.home&&p&&B.prof()==='boat'&&!(B.homeFar&&B.homeFar(p,sm.home))){   /* trip-type: απόσταση λιμανιού μόνο στη βάρκα */ var d=km(p.lat,p.lon,sm.home.lat,sm.home.lon)*1.1, nm=d/1.852, eta=nm/(sm.cruise||15)*60; out.push([nm<10?B.num(nm,1)+' nm':Math.round(nm)+' nm',T('λιμάνι · ~','port · ~')+Math.max(1,Math.round(eta))+'′']); } }catch(e){}
  /* trip-fix Ζ3 (Dinos 14/12 17:41: 17 nm από το λιμάνι, καιρός του τόπου της Πρόγνωσης): καιρός στη ΘΕΣΗ του σκάφους, όπως η πάνω μπάρα του Χάρτη σε έξοδο
     (PF.getForecast στο σημείο, ξανά κάθε 25′ ή ~5 km)· χωρίς θέση GPS, κανένας καιρός (όχι του τόπου). Άνεμος και κύμα σε χωριστά κουτάκια. */
  try{ var q=boatHour(); if(q&&q.wind!=null){ var U=window.AlkyonUnits; out.push([U&&U.windP?U.windP(q.wind)[0]+' '+U.windP(q.wind)[1]:Math.round(q.wind)+' kn',T('άνεμος εδώ','wind here')]);
      /* wave-one: «στο σημείο · ανοιχτά» όταν διαφέρουν > 0,2 m (B.waveAt στη θέση του σκάφους) */
      var p2=B.lastPos&&B.lastPos(), wn=p2&&B.waveNow?B.waveNow(p2.lat,p2.lon,Date.now()):null; if(p2&&B.waveDay&&!wn) B.waveDay(p2.lat,p2.lon).then(function(m){ if(m&&el) paint(); });
      if(wn&&wn.diff) out.push([U&&U.wave?U.wave(wn.spot):B.num(wn.spot,1)+' m',T('κύμα εδώ · ανοιχτά ','waves here · offshore ')+B.num(wn.open,1)+' m']);
      else if(q.wave!=null) out.push([U&&U.wave?U.wave(q.wave):B.num(q.wave,1)+' m',T('κύμα εδώ','waves here')]); } }catch(e){}
  return out; }
function counts(){ try{ return B.tripCounts(); }catch(e){ return {n:0,miss:0,pest:0}; } }
function hold(btn,ms,fn){ var t=null; btn.addEventListener('pointerdown',function(){ btn.classList.add('hold'); clearTimeout(t); t=setTimeout(function(){ btn.classList.remove('hold'); fn(); },ms); });
  ['pointerup','pointerleave','pointercancel'].forEach(function(e){ btn.addEventListener(e,function(){ clearTimeout(t); btn.classList.remove('hold'); }); }); btn.addEventListener('contextmenu',function(e){ e.preventDefault(); }); }
/* current-lures (1.14.174): γραμμή «Δυνατό ρεύμα: πιο βαριά τεχνητά» κάτω από τις πληροφορίες, όταν το ρεύμα/drift το δικαιολογεί· πάτημα → λεπτομέρειες */
var curR=null;
function curPaint(){ if(!el||!B.curLive) return; var tp=B.prof(); if(tp==='lake'||tp==='spear'){ var o0=el.querySelector('.btcur'); if(o0) o0.hidden=true; return; }
  B.curLive().then(function(r){ curR=r; var b=el&&el.querySelector('.btcur'); if(!b) return; var on=!!(r&&(r.strong||r.med)); b.hidden=!on; b.classList.toggle('strong',!!(r&&r.strong)); if(on) b.querySelector('span').textContent=r.head; }).catch(function(){}); }
function paint(){ if(!el) return; curPaint(); var c=counts(), ib=el.querySelector('.btinfo'); ib.replaceChildren.apply(ib,info().map(function(x){ return h('div',null,h('b',{text:x[0]}),h('small',{text:x[1]})); }));
  var ab=el.querySelector('.bt-anc'), an=null; try{ an=B.anchor&&B.anchor(); }catch(e){} if(ab){ ab.classList.toggle('on',!!an); ab.querySelector('.btal').textContent=an?T('Άγκυρα ✓ ','Anchor ✓ ')+an.r+' m':T('Άγκυρα','Anchor'); }
  el.querySelector('.bt-fish b').textContent=c.n; el.querySelector('.bt-miss b').textContent=c.miss; el.querySelector('.bt-pest b').textContent=c.pest||0; }
function flash(btn){ btn.classList.add('ok'); setTimeout(function(){ btn.classList.remove('ok'); },500); setTimeout(paint,300); }
function open(){
  if(el) return; if(!tripOn()){ B.toast(T('Ξεκίνα πρώτα έξοδο.','Start a trip first.')); return; }
  var X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var fish=h('button',{type:'button',class:'btb bt-fish'},h('span',{class:'bti',text:'🐟'}),h('span',{text:T('Ψάρι','Fish')}),h('b',{text:'0'}));
  var miss=h('button',{type:'button',class:'btb bt-miss'},h('span',{class:'bti',text:'✕'}),h('span',{text:T('Χάθηκε','Lost')}),h('b',{text:'0'}));
  var pest=h('button',{type:'button',class:'btb bt-pest'},h('span',{class:'bti',text:'🐡'}),h('span',{text:T('Λαγοκέφαλος','Toadfish')}),h('b',{text:'0'}));
  var mob=h('button',{type:'button',class:'btb bt-mob'},h('span',{class:'bti',text:'MOB'}),h('span',{text:T('Ένα πάτημα · ακύρωση 10″','One tap · 10″ to cancel')}));
  fish.addEventListener('click',function(){ if(!B.quickRec(false,null,null,true)) return; /* m-store-guard */ try{ navigator.vibrate&&navigator.vibrate(40); }catch(e){} flash(fish); });
  miss.addEventListener('click',function(){ if(!B.quickRec(true,null,null,true)) return; /* m-store-guard */ try{ navigator.vibrate&&navigator.vibrate(40); }catch(e){} flash(miss); });
  pest.addEventListener('click',function(){ if(B.quickPest) B.quickPest('fish',null); flash(pest); });
  mob.addEventListener('click',function(){ if(B.mob) B.mob(); flash(mob); }); /* m-topcard-trip: ένα πάτημα, με «Ακύρωση» 10″ (όχι κράτημα) */
  /* quicklog 2β: τα 2 πρώτα είδη του «Ποιο ψάρι;» (στόχοι εξόδου πρώτοι) ως μεγάλα κουμπιά, ένα πάτημα· σταθερή σειρά σε όλη την έξοδο */
  var qs=B.qlBig?B.qlBig():[], spRow=qs.length?h('div',{class:'btrow btsp'+(qs.length===1?' one':'')}):null;
  qs.forEach(function(it){ var nm=EN&&window.spName?window.spName(it.n):it.n, bb=h('button',{type:'button',class:'btb btm bt-sp','aria-label':'+ '+nm},h('span',{class:'bti','aria-hidden':'true',text:'🐟'}),h('span',{class:'btspn',text:'+ '+nm})); /* trip-fix Ζ2: το όνομα κόβεται με «…», ολόκληρο στο aria-label */ bb.addEventListener('click',function(){ if(B.qlLog) B.qlLog(it,'big'); flash(bb); }); spRow.append(bb); });
  /* στάδιο 5 (28/11/2026): «Σημείο» (αποθήκευση εδώ με ένα πάτημα, όνομα με την ώρα) και «Άγκυρα» (συναγερμός άγκυρας του χάρτη) */
  var spot=h('button',{type:'button',class:'btb btm bt-spot'},h('span',{class:'bti',text:'📍'}),h('span',{text:T('Σημείο εδώ','Spot here')}));
  var anc=h('button',{type:'button',class:'btb btm bt-anc'},h('span',{class:'bti',text:'⚓'}),h('span',{class:'btal',text:T('Άγκυρα','Anchor')}));
  spot.addEventListener('click',function(){ var p=null; try{ p=B.lastPos(); }catch(e){}
    if(!p||typeof p.lat!=='number'){ B.toast(T('Δεν υπάρχει ακόμα θέση GPS. Δοκίμασε σε λίγο.','No GPS position yet. Try again shortly.')); return; }
    var nm=T('Σημείο ','Spot ')+hm(Date.now()); if(!B.store.save('spots',{name:nm,type:'',lat:+(+p.lat).toFixed(6),lon:+(+p.lon).toFixed(6),depth:null,notes:''})) return; /* m-store-guard */
    try{ navigator.vibrate&&navigator.vibrate(40); }catch(e){} flash(spot); B.toast(T('Αποθηκεύτηκε «','Saved “')+nm+T('». Όνομα και λεπτομέρειες από τον Χάρτη.','”. Name and details from the Map.'),5000); });
  anc.addEventListener('click',function(){ close(); var go=function(){ var b=document.querySelector('.ancbtn'); if(b) b.click(); else B.toast(T('Άνοιξε τον Χάρτη για την άγκυρα.','Open the Map for the anchor.')); };
    if(!/^#map/.test(location.hash||'')){ location.hash='#map'; setTimeout(go,1200); } else go(); });
  /* trip-type (1.14.172): η οθόνη ακολουθεί τον τύπο της εξόδου· ακτή/λίμνη: χωρίς MOB, άγκυρα, λιμάνι· ψαροντούφεκο: MOB, χωρίς άγκυρα */
  var tp=B.prof(), hasMob=tp==='boat'||tp==='spear', hasAnc=tp==='boat';
  el=h('div',{class:'bigtrip tp-'+tp,role:'dialog','aria-modal':'true','aria-label':T('Μεγάλα κουμπιά','Big buttons')},
    h('div',{class:'bthead'},h('b',{text:T('Έξοδος','Trip')+(tp!=='boat'&&B.PROF[tp]?' · '+B.PROF[tp]:'')}),h('button',{type:'button',class:'btx','aria-label':T('Κλείσιμο','Close'),html:X,onclick:close})),
    h('div',{class:'btinfo'}),h('button',{type:'button',class:'btcur',hidden:true,onclick:function(){ if(B.curSheet&&curR) B.curSheet(curR); }},h('i',{'aria-hidden':'true',text:'🌊'}),h('span'),h('b',{'aria-hidden':'true',text:'›'})),B.lureStrip?B.lureStrip(paint):null,h('div',{class:'btgrid'},fish,miss,pest,hasMob?mob:spot),hasMob?h('div',{class:'btrow'+(hasAnc?'':' one')},spot,hasAnc?anc:null):null,spRow, /* quicklog 2β: κάτω, κοντά στον αντίχειρα */
    /* v31z550: φωνή — «τρία λαβράκια ενάμισι κιλό με γαρίδα», «χάθηκε», «λαγοκέφαλος» */
    B.voice&&B.voice.ok?h('button',{type:'button',class:'btb bt-voice',onclick:function(){ B.voice.log(); }},h('span',{class:'bti',html:B.voice.MIC}),h('span',{text:T('Πες το: «λαβράκι δύο κιλά»','Say it: “sea bass two kilos”')})):null,
    h('p',{class:'btfoot',text:T('Το είδος και οι λεπτομέρειες συμπληρώνονται μετά από το Ημερολόγιο ή με τη φωνή.','Species and details are added later from the Logbook or by voice.')+(hasMob?T(' MOB: ένα πάτημα, και 10″ για «Ακύρωση» αν το πάτησες κατά λάθος.',' MOB: one tap, with 10″ to “Cancel” if you tapped it by mistake.'):'')}));
  /* fixes-1206b (1.14.171, Dinos 21:36: λαβές αντιγραφής στο Android): κανένα παρατεταμένο πάτημα δεν ξεκινά επιλογή κειμένου ή μενού αντιγραφής */
  ['selectstart','contextmenu'].forEach(function(n){ el.addEventListener(n,function(e){ var tg=e.target; if(!(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'))) e.preventDefault(); }); });
  try{ var sel0=window.getSelection&&window.getSelection(); if(sel0) sel0.removeAllRanges(); }catch(e){}
  document.body.append(el); document.body.classList.add('btopen'); paint(); try{ B.stormTrip&&B.stormTrip.paint(); }catch(e){} tm=setInterval(paint,20000);
  B.on&&B.on('trip',paint); ls.set('alkyon-v4-bigtrip',true);
}
function close(){ if(!el) return; try{ var sel=window.getSelection&&window.getSelection(); if(sel) sel.removeAllRanges(); }catch(e){} el.remove(); el=null; clearInterval(tm); document.body.classList.remove('btopen'); ls.set('alkyon-v4-bigtrip',false); }
B.bigTrip={open:open,close:close};
/* κλείνει μόνο του όταν τελειώσει η έξοδος */
try{ new MutationObserver(function(){ if(el&&!tripOn()) close(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
})();
