/* Alkyon 4 · «Ευκαιρίες για τα σημεία σου» (v31z521)
   Για τις τοποθεσίες που παρακολουθείς και τα σημεία όπου έχεις πιάσει ψάρια: η πρόγνωση των επόμενων ημερών
   (δείκτης, ασφαλές παράθυρο), μαζί με τα δικά σου μοτίβα εκεί (ψάρια την ίδια εποχή, ώρες που πιάνεις, είδη).
   Ειδοποίηση μία φορά τη μέρα για την καλύτερη ευκαιρία σήμερα ή αύριο. */
(function(){
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KEY='alkyon-v4-opps', SENT='alkyon-v4-opps-sent', busy=null;
function hav(a,b){ var R=6371000, r=Math.PI/180, dl=(b.lat-a.lat)*r, dn=(b.lon-a.lon)*r, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)*Math.sin(dn/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
function bites(){ try{ return B.store.raw('bites').filter(function(b){ return !b.deleted&&!b.miss&&b.lat!=null&&b.date&&!B.pest(b); }); }catch(e){ return []; } }
function spName(n){ return n&&window.spName?window.spName(n):n; }
/* υποψήφια σημεία: πρώτα όσα παρακολουθείς, μετά τα σημεία με τα περισσότερα ψάρια */
function cands(){
  var out=[], bs=bites();
  (ls.get('alkyon-places',[])||[]).forEach(function(p){ if(p&&p.lat!=null&&p.watch!==false&&!(B.damPl&&B.damPl(p))/* m-dam-fc: φράγμα = άλλος Δείκτης και ωράριο, όχι «ευκαιρία» θάλασσας */) out.push({name:(B.placeName?B.placeName(p):'')||p.name||T('Τοποθεσία','Place'),lat:+p.lat,lon:+p.lon,w:2}); });
  var sp=[]; try{ sp=B.store.raw('spots').filter(function(s){ return !s.deleted&&s.lat!=null&&!(B.damPl&&B.damPl(s)); }); }catch(e){}
  sp.forEach(function(s){ var n=bs.filter(function(b){ return hav(s,b)<1500; }).length; if(n) out.push({name:s.name||T('Σημείο','Spot'),lat:s.lat,lon:s.lon,w:1,n:n}); });
  out.sort(function(a,b){ return (b.w-a.w)||((b.n||0)-(a.n||0)); });
  var keep=[]; out.forEach(function(c){ if(keep.length<4&&!keep.some(function(k){ return hav(k,c)<1200; })) keep.push(c); });
  return keep;
}
/* τα δικά σου στοιχεία κοντά στο σημείο: ψάρια σε αυτή την εποχή, συνήθεις ώρες, συχνότερο είδος */
function mine(c,month){
  var near=bites().filter(function(b){ return hav(c,b)<1500; }), seas=near.filter(function(b){ var m=+b.date.slice(5,7); var d=Math.abs(m-month); return Math.min(d,12-d)<=1; });
  var hrs={}, sp={}; seas.forEach(function(b){ var hh=parseInt((b.time||'').slice(0,2),10); if(hh>=0) hrs[hh]=(hrs[hh]||0)+1; if(b.species) sp[b.species]=(sp[b.species]||0)+1; });
  var hk=Object.keys(hrs).map(Number).sort(function(a,b){ return hrs[b]-hrs[a]; }), top=Object.keys(sp).sort(function(a,b){ return sp[b]-sp[a]; })[0]||'';
  var core=hk.slice(0,3).sort(function(a,b){ return a-b; });
  return {all:near.length,season:seas.length,sp:top,h0:core.length?core[0]:null,h1:core.length?core[core.length-1]:null};
}
function score(d,m){ var s=d.best||0, why=[];
  if(m.season){ s+=Math.min(12,m.season*3); }
  if(m.h0!=null&&d.win&&!(d.win.e<m.h0-1||d.win.s>m.h1+1)) s+=6;
  return Math.min(100,Math.round(s)); }
/* m-fc-fix3 A5: το είδος της Πρόγνωσης περνά στην πρόγνωση και στο κλειδί του cache· με «συνήθεις ώρες» το παράθυρο διαλέγεται μέσα σε αυτές */
function spNow(){ var n=ls.get('alkyon-advsp',''); if(!n) return null; var e=(window.SPKB||[]).filter(function(k){ return k.n===n; })[0]; return e?{n:e.n,l:e.l,sst:e.sst}:{n:n}; }
/* m-best-miss (ασφάλεια): ώρα χωρίς κύμα ή ριπές δεν κρίνεται μέσα στα όρια (το safe τη δέχεται) → ποτέ «ευκαιρία». Ίδιος κανόνας με τις άλλες οθόνες: B.limMiss. Το forecast.js δεν αλλάζει. */
function lake(){ return !!(B.prof&&B.prof()==='lake'); }
function ver(){ return lake()?'2l':'2'; } /* αποθηκευμένες ευκαιρίες από πριν τον έλεγχο (ή άλλο προφίλ) δεν δείχνονται */
function knownQ(q){ return !B.limMiss([q],lake()); }
/* η μέρα όπως είναι όταν το παράθυρό της έχει όλα τα στοιχεία· αλλιώς νέο παράθυρο μόνο από ώρες με στοιχεία (ίδιος υπολογισμός, AlkyonScore.window)· καμία → null */
function dayKnown(d,now){ var hs=d.hours||[], inW=function(w){ return hs.filter(function(q){ return q.hr>=w.s&&q.hr<=w.e; }); }, a=inW(d.win); if(a.length&&a.every(knownQ)) return d;
  var S=window.AlkyonScore; if(!S||!S.window||!S.daylight) return null; var sm={rise:d.rise,set:d.set}, nh=String(now||'').slice(0,13)+':00';
  var W=S.window(hs,hs.filter(function(q){ return q.safe&&!q.closed&&q.score!=null&&S.daylight(sm,q.hr)&&(d.date!==nh.slice(0,10)||q.t>=nh)&&knownQ(q); }),'score'); if(!W.win) return null;
  var u=inW(W.win), av=function(k){ var v=u.map(function(q){ return q[k]; }).filter(function(x){ return typeof x==='number'; }); return v.length?v.reduce(function(x,y){ return x+y; },0)/v.length:null; };
  return Object.assign({},d,{win:W.win,best:W.best,avgWind:av('wind'),avgWave:av('wave')}); }
function winIn(d,m){ if(m.h0==null||!d.hours) return null; var lo=m.h0-1, hi=m.h1+1, hs=d.hours.filter(function(q){ return q.safe!==false&&q.score!=null&&q.hr>=lo&&q.hr<=hi&&knownQ(q); }); if(!hs.length) return null;
  var pk=hs.reduce(function(a,q){ return q.score>a.score?q:a; }), thr=pk.score-6, s0=pk.hr, e0=pk.hr, ok=function(h){ return hs.some(function(q){ return q.hr===h&&q.score>=thr; }); };
  while(ok(s0-1)) s0--; while(ok(e0+1)) e0++; return {s:s0,e:e0,best:Math.round(pk.score)}; }
function compute(force){
  var spn=spNow(), spk=spn?spn.n:'', c=ls.get(KEY,null); if(!force&&c&&c.v===ver()&&(c.sp||'')===spk&&Date.now()-c.t<(c.miss?0.5:3)*3600000) return Promise.resolve(c.items);
  if(busy) return busy; var PF=window.PF; if(!PF||!PF.getForecast) return Promise.resolve([]);
  var cs=cands(); if(!cs.length){ ls.set(KEY,{t:Date.now(),v:ver(),sp:spk,items:[]}); return Promise.resolve([]); }
  var items=[], miss=null, vr=ver();
  busy=cs.reduce(function(pr,cd){ return pr.then(function(){ return PF.getForecast(cd.lat,cd.lon,null,{days:4,sp:spn}).then(function(fc){
      (fc.days||[]).slice(0,4).forEach(function(d0){ if(!d0.safe||!d0.win) return; var d=dayKnown(d0,fc.nowLocal); if(!d){ var mm=B.limMiss((d0.hours||[]).filter(function(q){ return q.hr>=d0.win.s&&q.hr<=d0.win.e; }),lake()); if(mm) miss={wave:!!(mm.wave||miss&&miss.wave),gust:!!(mm.gust||miss&&miss.gust)}; return; } var m=mine(cd,+d.date.slice(5,7)), wi=winIn(d,m), w=wi||d.win, sc=score(wi?Object.assign({},d,{win:wi,best:wi.best}):d,m);
        items.push({tz:Number.isFinite(+fc.tz)?+fc.tz:0,name:cd.name,lat:cd.lat,lon:cd.lon,date:d.date,s:w.s,e:w.e,base:wi?wi.best:d.best,score:sc,wind:d.avgWind,wave:d.avgWave,m:m}); });
    }).catch(function(){}); }); },Promise.resolve()).then(function(){
    items.sort(function(a,b){ return b.score-a.score; }); var top=[], seen={};
    /* 1.14.37: ένα κουτί ανά σημείο (η καλύτερη μέρα του) και δίπλα οι άλλες καλές μέρες, αντί για το ίδιο σημείο ξανά και ξανά */
    items.forEach(function(it){ var k=it.name; if(!seen[k]){ if(top.length<5){ seen[k]=it; it.more=[]; top.push(it); } } else if(seen[k].more&&seen[k].more.length<3&&seen[k].date!==it.date&&!seen[k].more.some(function(x){ return x.date===it.date; })) seen[k].more.push({date:it.date,score:it.score,s:it.s,e:it.e}); });
    ls.set(KEY,{t:Date.now(),v:vr,sp:spk,items:top,miss:miss}); busy=null; notifyBest(top); return top; });
  return busy;
}
B.opps={compute:compute,mine:mine,_dayKnown:dayKnown,_winIn:winIn};
function dayLbl(ds){ var t=new Date(), td=t.getFullYear()+'-'+B.pad(t.getMonth()+1)+'-'+B.pad(t.getDate()), tm=new Date(Date.now()+86400000), tmr=tm.getFullYear()+'-'+B.pad(tm.getMonth()+1)+'-'+B.pad(tm.getDate());
  if(ds===td) return T('Σήμερα','Today'); if(ds===tmr) return T('Αύριο','Tomorrow'); try{ return new Date(ds+'T12:00:00').toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short',day:'numeric',month:'short'}); }catch(e){ return ds; } }
function whyTxt(it){ var m=it.m||{}, out=[];
  if(m.season) out.push(T('εδώ ','here ')+m.season+(m.season===1?T(' ψάρι',' catch'):T(' ψάρια',' catches'))+T(' αυτή την εποχή',' this season')+(m.sp?' ('+spName(m.sp)+')':''));
  else if(m.all) out.push(T('εδώ ','here ')+m.all+(m.all===1?T(' ψάρι συνολικά',' catch in total'):T(' ψάρια συνολικά',' catches in total')));
  if(m.h0!=null) out.push(T('συνήθως πιάνεις ','you usually catch ')+B.pad(m.h0)+':00–'+B.pad((m.h1+1)%24)+':00');
  var U=window.AlkyonUnits; if(it.wind!=null) out.push((U?U.wind(it.wind):Math.round(it.wind)+' kn')+(it.wave!=null?' · '+(U?U.wave(it.wave):B.num(it.wave,1)+' m'):''));
  return out.join(' · '); }
function notifyBest(top){
  var best=top[0]; if(!best||best.score<(window.AlkyonScore&&window.AlkyonScore.levels?window.AlkyonScore.levels():{vgood:59,good:56,fair:50}).good) return; /* m-good 1.14.287 */ var lbl=dayLbl(best.date); if(lbl!==T('Σήμερα','Today')&&lbl!==T('Αύριο','Tomorrow')) return;
  var today=new Date().toISOString().slice(0,10), sent=ls.get(SENT,null); if(sent===today) return; ls.set(SENT,today);
  var title=T('Καλή ευκαιρία: ','Good chance: ')+best.name, body=lbl+' '+B.pad(best.s)+':00–'+B.pad((best.e+1)%24)+':00 · '+T('δείκτης ','score ')+best.score+(whyTxt(best)?' · '+whyTxt(best):'');
  if(B.inboxAdd) B.inboxAdd(title,body,'good',{place:{name:best.name,lat:best.lat,lon:best.lon},t:best.date});
  try{ if(document.hidden&&'Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker){ navigator.serviceWorker.getRegistration().then(function(r){ if(r) r.showNotification(title,{body:body,icon:'../icon-192.png',tag:'alkyon-opps'}); }); return; } }catch(e){}
  if(B.inboxAdd&&document.body.classList.contains('mapon')) return; /* m-map-declutter Γ (Dinos 1/1/2027): με ανοιχτό τον Χάρτη σκέπαζε 9″ την κάτω κάρτα· μένει στο καμπανάκι */
  B.toast(title+' · '+body,9000);
}
/* κάρτα για την Πρόγνωση */
B.oppsCard=function(max,opt){ opt=opt||{};
  var box=h('section',{class:'card opps','aria-label':T('Ευκαιρίες για τα σημεία σου','Chances at your spots')}), list=h('div',{class:'opl'});
  if(opt.inFold) box.classList.remove('card'); /* 1.12.15: μέσα σε κάρτα που ανοίγει/κλείνει (ο τίτλος είναι στην κάρτα) */
  box.append(h('div',{class:'oph'},opt.inFold?h('span'):h('h2',{text:T('Ευκαιρίες στα σημεία σου','Chances at your spots')}),h('button',{class:'oprf',type:'button','aria-label':T('Ανανέωση','Refresh'),title:T('Ανανέωση','Refresh'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',onclick:function(){ var bt=this; bt.classList.add('spin'); setTimeout(function(){ bt.classList.remove('spin'); },900); list.replaceChildren(h('p',{class:'sub',text:T('Υπολογισμός…','Calculating…')})); compute(true).then(paint); }})),
    /* 1.9.17: εξήγηση γιατί η ώρα και ο βαθμός εδώ διαφέρουν από την πρόγνωση της τοποθεσίας πάνω */
    list);
  /* 1.14.37: η εξήγηση ανοίγει με το (i) δίπλα στον τίτλο */ if(B.infoAdd){ var oh2=box.querySelector('.oph h2'); if(oh2) B.infoAdd(oh2,T('Η πρόγνωση σε κάθε σημείο σου, με μπόνους όπου έχεις πιάσει ψάρια αυτή την εποχή. Γι’ αυτό ώρα και βαθμός μπορεί να διαφέρουν από την πρόγνωση της τοποθεσίας.','The forecast at each of your spots, with a bonus where you have caught fish this season. That is why time and score can differ from the forecast for the place.')); }
  function paint(items){ list.replaceChildren(); items=(items||[]).slice(0,max||3); if(opt.onPaint) setTimeout(function(){ try{ opt.onPaint(items); }catch(e){} },0);
    if(!items.length){ if(opt.hideEmpty){ box.hidden=true; return; } list.append(h('p',{class:'sub',text:cands().length?(ls.get(KEY,null)||{}).miss?B.limMissTxt(ls.get(KEY,null).miss)+'.':T('Καμία καλή ευκαιρία μέσα στα όριά σου τις επόμενες μέρες.','No good chance within your limits in the coming days.'):T('Πρόσθεσε τοποθεσίες στις Ειδοποιήσεις ή σημεία με ψάρια για να βλέπεις ευκαιρίες εδώ.','Add places in Alerts or spots with catches to see chances here.')})); return; }
    box.hidden=false;
    items.forEach(function(it){ var L=(window.AlkyonScore&&window.AlkyonScore.levels?window.AlkyonScore.levels():{vgood:59,good:56,fair:50}), cls=it.score>=L.vgood?'hi':it.score>=L.good?'mid':'lo'; /* m-good 1.14.287 (ήταν 80/65) */
      list.append(h('button',{type:'button',class:'opr',onclick:function(){ if(B.mapGo) B.mapGo(it.lat,it.lon,13,null,{lab:it.name+' · '+dayLbl(it.date)+' '+B.pad(it.s)+':00–'+B.pad((it.e+1)%24)+':00',sea:true,ms:it.tz==null?null:Math.max(Math.floor(Date.now()/36e5)*36e5,Date.parse(it.date+'T'+B.pad(it.s)+':00:00Z')-it.tz*60000)}); }}, /* m-sel (Μ13.26): ο Χάρτης ανοίγει στην ώρα της πρότασης, όχι στο «Τώρα» */
        h('span',{class:'ops '+cls,text:String(it.score)}),
        h('span',{class:'opt'},h('b',{text:it.name}),h('small',{class:'opw',text:dayLbl(it.date)+' '+B.pad(it.s)+':00–'+B.pad((it.e+1)%24)+':00'}),h('small',{text:whyTxt(it)||T('Καλές συνθήκες','Good conditions')}),it.base!=null&&it.score>it.base?h('small',{class:'opb',text:T('πρόγνωση ','forecast ')+it.base+' + '+(it.score-it.base)+T(' από τα ψάρια σου εκεί',' from your catches there')}):null,it.more&&it.more.length?h('small',{class:'opmore',text:T('Και: ','Also: ')+it.more.map(function(x){ return dayLbl(x.date)+' '+x.score; }).join(' · ')}):null),B.icon?B.icon('chev'):null)); }); }
  var c=ls.get(KEY,null); if(c&&c.items&&c.v===ver()) paint(c.items); else list.append(h('p',{class:'sub',text:T('Υπολογισμός…','Calculating…')}));
  compute(false).then(paint);
  return box; };
setTimeout(function(){ compute(false); },12000);
setInterval(function(){ if(!document.hidden) compute(false); },60*60000);
})();
