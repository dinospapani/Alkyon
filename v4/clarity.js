/* Alkyon 4 · Ορατότητα νερού για ψαροντούφεκο (v31z531)
   1) Δορυφόρος: συνάρτηση Supabase «water-clarity» → Kd490 (Copernicus Marine, Μεσόγειος). Ορατότητα ≈ 1,5 / Kd490 (περίπου το βάθος Secchi).
      Όταν έχει σύννεφα (καμία τιμή) ή η τιμή είναι παλιά (> 2 ημέρες) ή η συνάρτηση δεν απαντά → πέφτει στο 2.
   2) Εκτίμηση από συνθήκες: κύμα τελευταίων 36 ωρών και βροχή τελευταίων 48 ωρών από την πρόγνωση,
      με διόρθωση από ό,τι έχεις γράψει εσύ κοντά (≥ 2 καταγραφές σε 3 km). Ενδεικτικό: όχι μέτρηση. */
(function(){
var B=window.AK, T=B.T, EN=B.EN, ls=B.ls, h=B.h;
var SUPA='https://sgfohmqwdwtkhtrebnix.supabase.co', SKEY='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA', BASE=20, CK='alkyon-v4-clar';
function lerp(tab,x){ if(x<=tab[0][0]) return tab[0][1]; for(var i=1;i<tab.length;i++){ if(x<=tab[i][0]){ var a=tab[i-1], b=tab[i], t=(x-a[0])/(b[0]-a[0]); return a[1]+(b[1]-a[1])*t; } } return tab[tab.length-1][1]; }
var WAVE=[[0.3,1],[0.6,0.85],[1.0,0.62],[1.5,0.45],[2.5,0.3],[4,0.2]], RAIN=[[2,1],[8,0.85],[20,0.65],[40,0.5],[80,0.4]];
function km(a,b,c,d){ var r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*6371; }
function level(m){ return m>=15?['ok',T('πολύ καλή','very good')]:m>=10?['ok',T('καλή','good')]:m>=6?['warn',T('μέτρια','fair')]:['bad',T('κακή','poor')]; }
/* ωριαία σειρά: fc.wl (2 προηγούμενες μέρες + πρόγνωση), αλλιώς οι ώρες των ημερών */
function series(fc){ var out=[];
  if(fc&&fc.wl&&fc.wl.length) fc.wl.forEach(function(x){ var t=Date.parse(x[0]+'Z'); if(!isNaN(t)) out.push({t:t,wave:x[1],mm:x[2]}); });
  else (fc&&fc.days||[]).forEach(function(d){ (d.hours||[]).forEach(function(x){ var t=Date.parse(x.t+'Z'); if(!isNaN(t)) out.push({t:t,wave:x.wave,mm:x.mm}); }); });
  return out.sort(function(a,b){ return a.t-b.t; }); }
/* διόρθωση από τις δικές σου καταγραφές (ορατότητα που έγραψες / εκτίμηση εκείνη τη στιγμή) */
function calib(lat,lon){ if(lat==null) return 1; var bs=[]; try{ bs=B.store.raw('bites').filter(function(b){ return !b.deleted&&+b.vis>0&&+b.visEst>0&&b.lat!=null&&km(lat,lon,b.lat,b.lon)<=3; }); }catch(e){}
  if(bs.length<2) return 1; var r=bs.slice(-12).map(function(b){ return Math.log(+b.vis/+b.visEst); }), m=r.reduce(function(a,c){ return a+c; },0)/r.length; return Math.max(0.5,Math.min(1.6,Math.exp(m))); }
/* εκτίμηση για συγκεκριμένη μέρα (ώρα 10:00 τοπικά) */
function estimate(fc,date,lat,lon,hr){ var S=series(fc); if(!S.length) return null; var tgt=Date.parse(date+'T'+B.pad(hr==null?10:hr)+':00Z');
  var w36=0, w12=0, rain=0, n=0; S.forEach(function(x){ var dt=(tgt-x.t)/3600000; if(dt<0||dt>48) return; n++; if(x.mm>0) rain+=x.mm; if(dt<=36&&x.wave!=null){ if(x.wave>w36) w36=x.wave; if(dt<=12&&x.wave>w12) w12=x.wave; } });
  if(!n) return null; var we=Math.max(w12,0.7*w36), fw=lerp(WAVE,we), fr=lerp(RAIN,rain), cal=calib(lat,lon), m=BASE*fw*fr*cal, why=[];
  if(we>=0.6) why.push(T('κύμα ','waves ')+B.num(w36,1)+T(' m τις τελευταίες ώρες',' m in the last hours')); else why.push(T('ήρεμη θάλασσα','calm sea'));
  if(rain>=8) why.push(T('βροχή ','rain ')+Math.round(rain)+T(' mm σε 2 μέρες',' mm in 2 days'));
  if(cal!==1) why.push(T('προσαρμοσμένο από τις καταγραφές σου','adjusted from your own logs'));
  var lv=level(m); return {m:Math.round(m),lv:lv[0],label:lv[1],why:why,src:'model'}; }
/* δορυφόρος (με μνήμη 6 ωρών ανά ~1 km) */
function sat(lat,lon){ var key=lat.toFixed(2)+','+lon.toFixed(2), c=ls.get(CK,{})||{}, hit=c[key];
  if(hit&&Date.now()-hit.at<(hit.v&&hit.v.err&&hit.v.err!=='cloud'?3600000:6*3600000)) return Promise.resolve(hit.v);
  var ac=window.AbortController?new AbortController():null, tm=setTimeout(function(){ if(ac) ac.abort(); },15000);
  return fetch(SUPA+'/functions/v1/water-clarity?lat='+lat.toFixed(4)+'&lon='+lon.toFixed(4),{headers:{apikey:SKEY,Authorization:'Bearer '+SKEY},signal:ac?ac.signal:undefined})
    .then(function(r){ clearTimeout(tm); if(r.status===404) return {err:'nofn'}; return r.json().catch(function(){ return {err:'HTTP '+r.status}; }); })
    .catch(function(e){ clearTimeout(tm); return {err:(e&&e.name==='AbortError')?'timeout':'net'}; })
    .then(function(v){ v=v||{err:'?'}; c=ls.get(CK,{})||{}; var ks=Object.keys(c); if(ks.length>40) ks.slice(0,ks.length-40).forEach(function(k){ delete c[k]; }); c[key]={at:Date.now(),v:v}; ls.set(CK,c); return v; }); }
function fromSat(v,date){ if(!v||v.err||!(+v.zsd>0||+v.kd490>0)) return null; var age=v.date?Math.round((Date.parse(date)-Date.parse(v.date.slice(0,10)))/86400000):99; if(age>2||age<-1) return null;
  var m=Math.max(1,Math.min(35,+v.zsd>0?+v.zsd:1.5/(+v.kd490))), lv=level(m); return {m:Math.round(m),lv:lv[0],label:lv[1],why:[T('δορυφόρος ','satellite ')+new Date(v.date).toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'short'})+(v.filled?T(' · συμπληρωμένος χάρτης',' · gap-filled map (L4)'):(v.n?' · '+v.n+T(' σημεία',' points'):''))],src:'sat'}; }
function why(v){ if(!v) return ''; if(v.err==='nofn') return T('δορυφόρος: δεν έχει ρυθμιστεί','satellite: not set up'); if(v.err==='cloud'||v.err==='nodata') return T('δορυφόρος: σύννεφα, χωρίς τιμή','satellite: clouds, no value');
  if(v.err==='area') return T('δορυφόρος: μόνο για Μεσόγειο','satellite: Mediterranean only');
  if(v.err) return T('δορυφόρος: μη διαθέσιμος τώρα','satellite: unavailable now'); if(v.date) return T('δορυφόρος: τελευταία τιμή ','satellite: last value ')+v.date.slice(0,10); return ''; }
/* κάρτα για την Πρόγνωση (ψαροντούφεκο): πρώτα η εκτίμηση αμέσως, μετά ο δορυφόρος αν έχει πρόσφατη τιμή για σήμερα/αύριο */
B.clarityCard=function(fc,d,p,isToday,hr){ var est=estimate(fc,d.date,p&&p.lat,p&&p.lon,hr!=null?Math.max(hr,8):null), box=h('section',{class:'card clar','aria-label':T('Ορατότητα νερού','Water visibility')});
  function paint(r,note){ box.replaceChildren(); if(!r){ box.hidden=true; return; } box.hidden=false;
    box.append(h('div',{class:'clh'},h('span',{class:'cli',html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>'}),h('span',{class:'clt'},h('small',{text:T('Ορατότητα νερού','Water visibility')}),h('b',null,'~'+r.m+' m ',h('em',{class:'cll '+r.lv,text:r.label}))),
      h('span',{class:'clsrc '+r.src,text:r.src==='sat'?T('δορυφόρος','satellite'):T('εκτίμηση','estimate')})),
      h('small',{class:'clw',text:r.why.join(' · ')}),note?h('small',{class:'cln',text:note}):null); }
  paint(est,null);
  var dd=Math.round((Date.parse(d.date)-Date.parse(new Date().toISOString().slice(0,10)))/86400000);
  if(dd===0&&est&&B.dayNote) B.dayNote(p,{vis:est.m,vs:'model'});   /* 1.2.5: ιστορικό */
  if(p&&p.lat!=null&&dd>=0&&dd<=1) sat(+p.lat,+p.lon).then(function(v){ var s=fromSat(v,new Date().toISOString().slice(0,10)); if(s){ paint(s,est?T('Από τις συνθήκες: ~','From conditions: ~')+est.m+' m':null); if(dd===0&&B.dayNote) B.dayNote(p,{vis:s.m,vs:'sat'}); } else paint(est,why(v)); });
  return box; };
/* για καταγραφή: η εκτίμηση εκείνης της στιγμής (για να μαθαίνει από ό,τι γράφεις) */
B.clarityEst=function(lat,lon,date,time){ var c=ls.get('alkyon-fc7',null), fc=c&&c.fc; if(!fc) return null; var r=estimate(fc,date,lat,lon,parseInt((time||'10').slice(0,2),10)); return r?r.m:null; };
/* 1.14.38: η πηγή (μοντέλο Copernicus…) στο (i) δίπλα στον τίτλο· η πρακτική συμβουλή μένει ορατή */
function srcInfo(box){ try{ var f=box.querySelector('p.foot'), t=box.querySelector('h3'); if(!f||!t||!B.infoAdd) return; var tx=f.textContent, i=tx.search(/(Μοντέλο|μοντέλο) Copernicus|Copernicus Mediterranean/);
  if(i<0){ f.remove(); B.infoAdd(t,tx); return; } var tip=tx.slice(0,i).trim(), src=tx.slice(i).trim(); if(tip) f.textContent=tip; else f.remove(); B.infoAdd(t,src); }catch(e){} }
/* 3/12 (Dinos): ΜΙΑ πηγή χλωροφύλλης/θερμοκλινούς για τον βαθμό, ίδια στην Πρόγνωση και στα Best Spots (μόνο Μεσόγειος).
   Χλωροφύλλη: πρώτα ο δορυφόρος του σημείου (Kd490, ≤ 4 ημέρες· Morel Kd490 = 0,0166 + 0,0773·Chl^0,6715)·
   αλλιώς το πλησιέστερο σημείο της σάρωσης των Best Spots (≤ 3 km, εικόνα ≤ 4 ημερών). Θερμοκλινές: προφίλ ≤ 36 ώρες. */
var SK='alkyon-v4-bschl';
function med(la,lo){ return la>30&&la<46.5&&lo>-6&&lo<37; }
function fresh(day){ var t=Date.parse(String(day||'').slice(0,10)); return t>0&&Date.now()-t<=4*864e5; }
function scanSave(data){ try{ if(!data||!data.pts||!fresh(data.chlDay)) return; var o=ls.get(SK,null), m={};
  if(o&&o.p) o.p.forEach(function(x){ if(fresh(x[3])) m[x[0].toFixed(3)+','+x[1].toFixed(3)]=x; });
  data.pts.forEach(function(p){ if(p&&+p.chl>0&&p.la!=null&&p.lo!=null) m[(+p.la).toFixed(3)+','+(+p.lo).toFixed(3)]=[+p.la,+p.lo,+p.chl,String(data.chlDay).slice(0,10)]; });
  var a=Object.keys(m).map(function(k){ return m[k]; }); ls.set(SK,{p:a.slice(-3000)}); }catch(e){} }
function scanChl(la,lo){ var o=ls.get(SK,null); if(!o||!o.p) return null; var best=null, bd=3;
  o.p.forEach(function(x){ if(!fresh(x[3])) return; var d=km(la,lo,x[0],x[1]); if(d<=bd){ bd=d; best=x; } }); return best?best[2]:null; }
function chlAt(la,lo,ask){ try{ la=+la; lo=+lo; if(!med(la,lo)) return null; var c=ls.get(CK,{})||{}, hit=c[la.toFixed(2)+','+lo.toFixed(2)], v=hit&&hit.v;
  if(v&&!v.err&&+v.kd490>0&&fresh(v.date)){ var x=(+v.kd490-0.0166)/0.0773; return x>0?Math.round(Math.pow(x,1/0.6715)*1000)/1000:0.02; }
  if(ask&&!(hit&&Date.now()-hit.at<3600e3)) sat(la,lo).catch(function(){});
  return scanChl(la,lo); }catch(e){ return null; } }
function thdAt(la,lo,ask){ try{ la=+la; lo=+lo; if(!med(la,lo)) return null; var c=ls.get(CK,{})||{}, hit=c['p'+la.toFixed(2)+','+lo.toFixed(2)];
  if(!hit||!hit.v||!hit.v.prof||Date.now()-hit.at>36*3600e3){ if(ask&&!(hit&&Date.now()-hit.at<3600e3)) prof(la,lo).catch(function(){}); return null; }
  if(hit.v.prof.length<3) return null; var th=thermo(hit.v.prof); return th?th.top:0; }catch(e){ return null; } }
B.clarity={estimate:estimate,sat:sat,fromSat:fromSat,level:level,prof:prof,thermo:thermo,chlAt:chlAt,thdAt:thdAt,scanSave:scanSave};
/* v31z545: θερμοκρασία σε βάθος / θερμοκλινές (ίδια συνάρτηση Supabase, mode=profile, μοντέλο Copernicus Μεσογείου). Αν η συνάρτηση δεν απαντά, η κάρτα δεν εμφανίζεται. */
function prof(lat,lon){ var key='p'+lat.toFixed(2)+','+lon.toFixed(2), c=ls.get(CK,{})||{}, hit=c[key];
  if(hit&&Date.now()-hit.at<6*3600000) return Promise.resolve(hit.v);
  return fetch(SUPA+'/functions/v1/water-clarity?mode=profile&lat='+lat.toFixed(4)+'&lon='+lon.toFixed(4),{headers:{apikey:SKEY,Authorization:'Bearer '+SKEY}}).then(function(r){ return r.ok?r.json():{err:'HTTP '+r.status}; }).catch(function(){ return {err:'net'}; })
    .then(function(v){ if(v&&v.prof){ c=ls.get(CK,{})||{}; c[key]={at:Date.now(),v:v}; ls.set(CK,c); } return v; }); }
function thermo(P){ if(!P||P.length<3) return null; var best=null;
  for(var i=0;i<P.length-1;i++){ var g=(P[i].t-P[i+1].t)/Math.max(0.5,P[i+1].d-P[i].d); if(!best||g>best.g) best={g:g,i:i}; }
  if(!best||best.g<0.05||P[0].t-P[P.length-1].t<1) return null;
  var a=best.i, b=best.i+1; while(a>0&&(P[a-1].t-P[a].t)/Math.max(0.5,P[a].d-P[a-1].d)>=best.g*0.5) a--; while(b<P.length-1&&(P[b].t-P[b+1].t)/Math.max(0.5,P[b+1].d-P[b].d)>=best.g*0.5) b++;
  return {top:P[a].d,bot:P[b].d,t1:P[a].t,t2:P[b].t}; }
B.thermoCard=function(p){ if(!p||p.lat==null) return null; var box=h('section',{class:'card thermo',hidden:true});
  /* m-fc-fix3 C4: το προφίλ σταματά στον βυθό του σημείου (+2 m): όχι θερμοκρασίες «στα 70 m» εκεί που η θάλασσα έχει 25 */
  var depP=B.depthAt?Promise.race([B.depthAt(+p.lat,+p.lon).catch(function(){ return null; }),new Promise(function(r){ setTimeout(function(){ r(null); },3500); })]):Promise.resolve(null);
  Promise.all([prof(+p.lat,+p.lon),depP]).then(function(r){ var v=r[0], bd=r[1]; if(!v||!v.prof||v.prof.length<3) return; var lim=bd!=null&&bd>0?Math.min(110,bd+2):110, P=v.prof.filter(function(x){ return x.d<=lim; }); if(P.length<2) return; var th=thermo(P), U=window.AlkyonUnits, f=function(t){ return U&&U.temp?U.temp(t,1):B.num(t,1)+'°'; }; var f0=function(t){ return U&&U.temp?U.temp(t):Math.round(t)+'°'; }; /* m-fc-fix3 C4: η επιφάνεια με την ίδια στρογγυλοποίηση όπως η Πρόγνωση */
    var lo=Math.min.apply(null,P.map(function(x){ return x.t; })), hi=Math.max.apply(null,P.map(function(x){ return x.t; }));
    /* 1.8.6: ένα διάγραμμα αντί για μπάρες: βάθος προς τα κάτω, θερμοκρασία οριζόντια, το θερμοκλινές σημαδεμένο */
    var DU=function(d){ return window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(Math.round(d)):Math.round(d)+' m'; };
    var dmax=Math.max(20,Math.round(P[P.length-1].d)), /* m-fc-fix #6: ο άξονας τελειώνει στο τελευταίο βάθος (πριν 75 m στον άξονα, 73 m στο κείμενο) */ t0=Math.floor(lo-0.3), t1=Math.ceil(hi+0.3); if(t1-t0<3){ t0=Math.floor((lo+hi)/2-1.5); t1=t0+3; }
    var W=340,H=200,x0=44,x1=W-58,y0=12,y1=H-20, ty=function(d){ return y0+(y1-y0)*d/dmax; }, tx=function(t){ return x0+(x1-x0)*(t-t0)/(t1-t0); };
    var col=function(t){ var a=Math.max(0,Math.min(1,(t-t0)/(t1-t0))); return 'rgb('+Math.round(70+170*a)+','+Math.round(120+40*a)+','+Math.round(200-110*a)+')'; };
    var g='<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="'+T('Θερμοκρασία ανά βάθος','Temperature by depth')+'">';
    if(th) g+='<rect x="'+x0+'" y="'+ty(th.top).toFixed(1)+'" width="'+(x1-x0)+'" height="'+Math.max(2,ty(th.bot)-ty(th.top)).toFixed(1)+'" fill="#c2541f" opacity=".11"/><text x="'+(x1+5)+'" y="'+(ty((th.top+th.bot)/2)-2).toFixed(1)+'" font-size="11" font-weight="700" fill="currentColor" opacity=".7">'+T('θερμο-','thermo-')+'</text><text x="'+(x1+5)+'" y="'+(ty((th.top+th.bot)/2)+11).toFixed(1)+'" font-size="11" font-weight="700" fill="currentColor" opacity=".7">'+T('κλινές','cline')+'</text>';
    for(var gd=0;gd<=dmax+0.5;gd=(gd+(dmax>60?25:10)>dmax&&gd<dmax?dmax:gd+(dmax>60?25:10))) g+='<line x1="'+x0+'" x2="'+x1+'" y1="'+ty(gd).toFixed(1)+'" y2="'+ty(gd).toFixed(1)+'" stroke="currentColor" opacity=".12"/><text x="2" y="'+(ty(gd)+4).toFixed(1)+'" font-size="11" fill="currentColor" opacity=".6">'+DU(gd)+'</text>';
    for(var gt=t0;gt<=t1;gt+=(t1-t0>6?2:1)) g+='<text x="'+(tx(gt)-8).toFixed(1)+'" y="'+(H-4)+'" font-size="11" fill="currentColor" opacity=".6">'+gt+'°</text>';
    for(var k=0;k<P.length-1;k++) g+='<line x1="'+tx(P[k].t).toFixed(1)+'" y1="'+ty(P[k].d).toFixed(1)+'" x2="'+tx(P[k+1].t).toFixed(1)+'" y2="'+ty(P[k+1].d).toFixed(1)+'" stroke="'+col((P[k].t+P[k+1].t)/2)+'" stroke-width="5" stroke-linecap="round"/>';
    if(th) g+='<circle cx="'+tx(th.t1).toFixed(1)+'" cy="'+ty(th.top).toFixed(1)+'" r="5" fill="#c2541f"/><circle cx="'+tx(th.t2).toFixed(1)+'" cy="'+ty(th.bot).toFixed(1)+'" r="5" fill="#c2541f"/>';
    g+='<text x="'+(tx(P[0].t)+6).toFixed(1)+'" y="'+(ty(P[0].d)+12).toFixed(1)+'" font-size="11" font-weight="700" fill="currentColor">'+f0(P[0].t)+'</text><text x="'+(tx(P[P.length-1].t)+8).toFixed(1)+'" y="'+(ty(P[P.length-1].d)+4).toFixed(1)+'" font-size="11" font-weight="700" fill="currentColor">'+f(P[P.length-1].t)+'</text></svg>';
    var rows=h('div',{class:'thchart',html:g});
    box.replaceChildren(h('h3',{class:'h3 subh',text:T('Θερμοκρασία σε βάθος','Temperature at depth')}),
      h('p',{class:'thsum',text:th?T('Θερμοκλινές ~','Thermocline ~')+(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depthRange(Math.round(th.top),Math.round(th.bot)):Math.round(th.top)+'–'+Math.round(th.bot)+' m')+': '+f(th.t1)+' → '+f(th.t2)+'.':T('Χωρίς έντονο θερμοκλινές ως τα ','No strong thermocline down to ')+DU(P[P.length-1].d)+' ('+f(P[0].t)+' → '+f(P[P.length-1].t)+').'}),
      rows,h('p',{class:'foot',text:(th?T('Πολλά ψάρια κρατιούνται συχνά λίγο πάνω ή μέσα στο θερμοκλινές: δοκίμασε το jig ή το δόλωμα σε αυτό το βάθος. ','Fish often hold just above or within the thermocline: try your jig or bait at that depth. '):'')+T('Προφίλ: Copernicus Μεσογείου, ημερήσιος μέσος, όχι μέτρηση· γι’ αυτό η επιφάνεια μπορεί να διαφέρει λίγο από το «νερό» της πρόγνωσης (Open-Meteo, ανά ώρα).','Profile: Copernicus Mediterranean, daily mean, not a measurement; so the surface can differ slightly from the forecast «water» (Open-Meteo, hourly).') /* m-fc-fix #6: ετικέτα πηγής */}));
    srcInfo(box);
    if(B.dayNote) B.dayNote(p,{t0:P[0].t,tc:th?[Math.round(th.top),Math.round(th.bot),Math.round(th.t1*10)/10,Math.round(th.t2*10)/10]:null});   /* 1.2.5: ιστορικό */
    box.hidden=false; }); return box; };

/* 1.1.0: ρεύματα (ίδια συνάρτηση Supabase, mode=current, μοντέλο Copernicus Μεσογείου): τώρα, επόμενες 24 ώρες, και σε βάθος.
   Η κατεύθυνση είναι ΠΡΟΣ τα πού πάει το νερό. Αν η συνάρτηση δεν απαντά (π.χ. δεν έχει ενημερωθεί), η κάρτα δεν εμφανίζεται. */
function curGet(lat,lon){ var key='c'+lat.toFixed(2)+','+lon.toFixed(2), c=ls.get(CK,{})||{}, hit=c[key];
  if(hit&&Date.now()-hit.at<2*3600000) return Promise.resolve(hit.v);
  return fetch(SUPA+'/functions/v1/water-clarity?mode=current&lat='+lat.toFixed(4)+'&lon='+lon.toFixed(4),{headers:{apikey:SKEY,Authorization:'Bearer '+SKEY}}).then(function(r){ return r.ok?r.json():{err:'HTTP '+r.status}; }).catch(function(){ return {err:'net'}; })
    .then(function(v){ if(v&&v.now){ c=ls.get(CK,{})||{}; c[key]={at:Date.now(),v:v}; ls.set(CK,c); } return v; }); }
var DIRS_EL=['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'], DIRS_EN=['N','NE','E','SE','S','SW','W','NW'];
function dname(d){ return (EN?DIRS_EN:DIRS_EL)[Math.round(((d%360)+360)%360/45)%8]; }
function arrow(d,sz){ var s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('width',sz||18); s.setAttribute('height',sz||18); s.setAttribute('class','curar'); s.style.transform='rotate('+d+'deg)';
  s.innerHTML='<path d="M12 3l6 9h-4v9h-4v-9H6z" fill="currentColor"/>'; return s; }
function kn(x){ return B.num(x,x<1?2:1)+'\u00a0kn'; }
/* m-fc-fix #12: ώρα στη ζώνη ώρας της θέσης (όχι της συσκευής) και βάθος στις μονάδες του χρήστη */
function tzHH(t,p){ try{ var tz=B.fcTz?B.fcTz():null; if(typeof tz==='number') return B.pad(new Date(+new Date(t)+tz*60000).getUTCHours())+':00'; }catch(e){} return B.pad(new Date(t).getHours())+':00'; }
function DUc(d){ return window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(Math.round(d)):Math.round(d)+'\u00a0m'; }
function curLv(k){ return k<0.3?'lo':k<0.8?'mid':'hi'; } /* m-fc-fix #12: ήταν δεύτερη «function level» και έπαιρνε τη θέση της ορατότητας νερού (γρ. 12) → λάθος ετικέτα/κλάση στην κάρτα ορατότητας */
var CALM=0.05; /* m-fc-fix #5: κάτω από 0,05 kn «Χωρίς αισθητό ρεύμα», χωρίς κατεύθυνση */
function knd(x){ return x<CALM?T('κανένα','none'):B.num(x,x<1?2:1); }
B.currentGet=curGet;
B.currentCard=function(p){ if(!p||p.lat==null) return null; var box=h('section',{class:'card curcard',hidden:true});
  curGet(+p.lat,+p.lon).then(function(v){ if(!v||!v.now) return; var n=v.now, prof=B.prof?B.prof():'boat';
    if(B.dayNote) B.dayNote(p,{cu:[Math.round(n.kn*100)/100,n.dir],cz:v.deep&&v.deep.length?v.deep.map(function(z){ return [z.d,Math.round(z.kn*100)/100,z.dir]; }):null});   /* 1.2.5: ιστορικό */
    var head=h('div',{class:'curnow '+curLv(n.kn)},n.kn<CALM?null:arrow(n.dir,34),h('div',null,h('b',{text:n.kn<CALM?T('Χωρίς αισθητό ρεύμα','No noticeable current'):kn(n.kn)+' '+T('προς ','towards ')+dname(n.dir)}),h('small',{text:n.kn<CALM?T('κάτω από 0,05 kn','below 0.05 kn'):n.kn<0.3?T('Ήπιο ρεύμα','Gentle current'):n.kn<0.8?T('Μέτριο ρεύμα','Moderate current'):T('Δυνατό ρεύμα','Strong current')})));
    var strip=null; if(v.hrs&&v.hrs.length>1&&v.hrs.slice(0,9).some(function(x){ return x.kn>=CALM; })){ strip=h('div',{class:'curhrs'}); /* m-fc-fix3 D3: χωρίς ρεύμα σε όλες τις ώρες → καμία λωρίδα (η επικεφαλίδα το λέει) */ v.hrs.slice(0,9).forEach(function(x){ var d=new Date(x.t); strip.append(h('div',{class:'curh '+curLv(x.kn)},h('small',{text:tzHH(x.t,p)}),x.kn<CALM?h('i',{class:'curar0',text:'·'}):arrow(x.dir,16),h('em',{text:x.kn<CALM?'0':knd(x.kn)}))); }); }   /* 27/11/2026: ίδια δεκαδικά με την επικεφαλίδα (π.χ. 0,05 και όχι 0,1) */
    var deep=null; if(v.deep&&v.deep.length>1){ deep=h('div',{class:'thrs'}); v.deep.forEach(function(x){ deep.append(h('div',{class:'thr curd'},h('span',{text:DUc(x.d)}),x.kn<CALM?h('i',null,h('small',{text:'—'})):h('i',null,arrow(x.dir,14),h('small',{text:' '+T('προς ','to ')+dname(x.dir)})),h('em',{text:x.kn<CALM?T('κανένα','none'):kn(x.kn)}))); }); }
    var tip=[];
    if(n.kn<CALM) tip.push(T('Το νερό σχεδόν δεν κινείται εδώ.','The water barely moves here.')); else if(prof==='boat') tip.push(n.kn>=0.5?T('Χωρίς αέρα, το σκάφος θα παρασύρεται προς ','With no wind, the boat will drift towards ')+dname(n.dir)+T('. Για βυθό ή jig χρειάζεσαι βαρύτερο βαρίδι.','. For bottom fishing or jigging you need a heavier weight.'):T('Ήπιο ρεύμα: καλό για κάθετο ψάρεμα και άγκυρα.','Gentle current: good for vertical fishing and anchoring.'));
    if(prof==='spear') tip.push(n.kn>=0.8?T('Προσοχή: δυνατό ρεύμα. Ξεκίνα κόντρα στο ρεύμα, για να γυρίσεις με αυτό.','Careful: strong current. Start against the current so you return with it.'):T('Βούτα κόντρα στο ρεύμα και άφησέ το να σε φέρει πίσω.','Dive against the current and let it bring you back.'));
    if(prof==='shore') tip.push(T('Ρίξε λίγο κόντρα στο ρεύμα, για να φτάσει το δόλωμα μπροστά σου.','Cast slightly up-current so the bait settles in front of you.'));
    box.replaceChildren(h('h3',{class:'h3 subh',text:T('Ρεύμα θάλασσας','Sea current')}),head,strip||'',deep?h('p',{class:'sub',style:{margin:'10px 0 4px'},text:T('Σε βάθος (μέσος όρος ημέρας):','At depth (daily mean):')}):'',deep||'', /* 1.8.5: όχι «null» */ 
      h('p',{class:'foot',text:(tip.length?tip.join(' ')+' ':'')+T('Μοντέλο Copernicus Μεσογείου (κελί ~4 km), όχι μέτρηση. Τα βέλη δείχνουν προς τα πού πάει το νερό.','Copernicus Mediterranean model (~4 km cell), not a measurement. Arrows show where the water is going.')+(v.at?T(' Πλησιέστερη θάλασσα στο μοντέλο.',' Nearest sea cell in the model.'):'')}));
    srcInfo(box); box.hidden=false; }); return box; };
})();
