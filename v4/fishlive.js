/* Alkyon 4 · §17 Λειτουργία ψαρέματος: ζωντανές τιμές (fishing-live, 3/12/2026).
   3/12 21:40 (Dinos): ΟΧΙ γραμμή στο πάνελ «ΨΑΡΕΜΑ» (μένει λεπτό, κανόνας 1.14.80). Άνεμος, κύμα και όρια υπήρχαν ήδη στην πάνω μπάρα της εξόδου·
   ό,τι έλειπε μπαίνει εκεί ως επιλογή (έως 3, «Στη μπάρα, δίπλα στον άνεμο»): «Βαθμός ώρας», «Απόσταση από λιμάνι», «Προστασία εξόδου» (bar()).
   Το row() μένει για άλλη χρήση/tests, δεν μπαίνει στο πάνελ.
   - Άνεμος/κύμα/βαθμός: από την αποθηκευμένη πρόγνωση (πλάνο «Θα βγω» ή η πρόγνωση της Πρόγνωσης) που είναι ≤ 30 km από τη βάρκα.
     Ο βαθμός είναι ο ίδιος αριθμός που δείχνει η Πρόγνωση για αυτή την ώρα (q.score)· κανένας νέος υπολογισμός.
   - Ό,τι δεν είναι διαθέσιμο δεν φαίνεται (χωρίς «–»). */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, ls=B.ls;
var NEAR_KM=30, COMP=B.EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function km(a,b){ var R=6371,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lon-a.lon)*r,x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)*Math.sin(dn/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
function ymd(d){ return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function placeOf(id){ if(id==='gps'||!id) return null; var a=ls.get('alkyon-places',[])||[]; for(var i=0;i<a.length;i++) if(a[i]&&a[i].id===id) return a[i]; return null; }
/* η κοντινότερη/νεότερη αποθηκευμένη πρόγνωση για τη θέση της βάρκας → {fc, t, src} */
function pickFc(fix){ var c=[], pf=ls.get('alkyon-v4-planfc',null), f7=ls.get('alkyon-fc7',null);
  if(pf&&pf.fc&&pf.lat!=null&&(!fix||km(fix,{lat:pf.lat,lon:pf.lon})<=NEAR_KM)) c.push({fc:pf.fc,t:pf.t,src:'plan'});
  if(f7&&f7.fc){ var p=placeOf(f7.id); if(!p||!fix||km(fix,{lat:p.lat,lon:p.lon})<=NEAR_KM) c.push({fc:f7.fc,t:f7.t,src:'fc'}); }
  c.sort(function(a,b){ return (b.t||0)-(a.t||0); }); return c[0]||null; }
function hourOf(fc,now){ try{ var d=new Date(now), day=(fc.days||[]).filter(function(x){ return x.date===ymd(d); })[0]; return day?(day.hours||[]).filter(function(x){ return x.hr===d.getHours(); })[0]||null:null; }catch(e){ return null; } }
function home(){ try{ var s=B.smart&&B.smart.state?B.smart.state():null; if(s&&s.home&&s.home.lat!=null&&!(B.homeFar&&B.homeFar(B.lastPos?B.lastPos():null,s.home))) return {lat:s.home.lat,lon:s.home.lon,name:s.home.name||'',src:'port'}; }catch(e){}
  try{ var tr=B.trip&&B.trip.track?B.trip.track():null, p=tr&&tr.pts&&tr.pts[0]; if(p) return {lat:+p[0],lon:+p[1],src:'start'}; }catch(e){} return null; }
function safety(){ var s={}; try{ s=B.trip&&B.trip.state?B.trip.state():{}; }catch(e){} if(!s||!s.active) return null;
  var con=!!(s.phone||s.email||s.tgLinked);
  if(s.noAlert) return {lv:'warn',txt:T('⚠ χωρίς ειδοποίηση επαφής','⚠ contact alert off')};
  if(!con) return {lv:'warn',txt:T('⚠ χωρίς επαφή','⚠ no contact')};
  if(s.synced===false) return {lv:'warn',txt:T('⚠ δεν έφτασε στον server','⚠ not on the server')};
  if(navigator.onLine===false) return {lv:'warn',txt:T('⚠ χωρίς σήμα','⚠ no signal')};
  return {lv:'ok',txt:T('✓ προστασία','✓ protected')}; }
/* καθαρά δεδομένα (για tests): {wind:{kn,dir,q}, wave:{m,q}, score, port:{nm,src}, safe:{lv,txt}} — μόνο όσα υπάρχουν */
function data(fix,now){ now=now||Date.now(); var o={}, P=pickFc(fix), hr=P?hourOf(P.fc,now):null, DQ=B.dq;
  if(hr){ if(hr.wind!=null) o.wind={kn:hr.wind,dir:hr.dir,q:DQ?DQ.of('wind',hr,{t:P.t}):null};
    if(hr.wave!=null) o.wave={m:hr.wave,q:DQ?DQ.of('wave',hr,{t:P.t}):null};
    if(hr.score!=null&&hr.safe!==false&&!(DQ&&DQ.stale(P.t))) o.score=Math.round(hr.score); }
  var hm=home(); if(hm&&fix){ var d=km(fix,hm)*1000; if(d>=100) o.port={nm:d/1852,src:hm.src}; }
  var sf=safety(); if(sf) o.safe=sf; return o; }
function row(fix){ var o=data(fix), U=window.AlkyonUnits, DQ=B.dq, parts=[];
  if(o.wind) parts.push(h('span',{class:'fl'},'💨 '+(U&&U.wind?U.wind(o.wind.kn):Math.round(o.wind.kn)+' kn')+(o.wind.dir!=null?' '+COMP[Math.round((((o.wind.dir%360)+360)%360)/45)%8]:''),o.wind.q&&DQ?DQ.badge(o.wind.q):null));
  if(o.wave) parts.push(h('span',{class:'fl'},'🌊 '+(U&&U.wave?U.wave(o.wave.m):B.num(o.wave.m,1)+' m'),o.wave.q&&DQ?DQ.badge(o.wave.q):null));
  if(o.score!=null) parts.push(h('span',{class:'fl',title:T('Βαθμός ψαρέματος αυτής της ώρας (όπως στην Πρόγνωση)','Fishing score for this hour (as in the Forecast)'),text:'🎯 '+o.score}));
  if(o.port) parts.push(h('span',{class:'fl',title:o.port.src==='port'?T('Απόσταση από το λιμάνι','Distance from port'):T('Απόσταση από την αφετηρία','Distance from the start'),text:'⚓ '+(o.port.nm<10?B.num(o.port.nm,1):String(Math.round(o.port.nm)))+' nm'}));
  if(o.safe) parts.push(h('button',{type:'button',class:'fl fls '+o.safe.lv,text:o.safe.txt,onclick:function(ev){ ev.stopPropagation(); var m=''; try{ m=B.trip.srv(); }catch(e){} B.toast(m||o.safe.txt,7000); }}));
  return parts.length?h('div',{class:'mprow mplive'},parts):null; }
/* για την πάνω μπάρα της εξόδου (map-view meBarHTML): κείμενο ενός στοιχείου, ή '' αν δεν υπάρχει */
function bar(k,fix){ var o=data(fix);
  if(k==='score') return o.score!=null?T('βαθμός ','score ')+o.score:'';
  if(k==='port') return o.port?(o.port.src==='port'?T('λιμάνι ','port '):T('αφετηρία ','start '))+(o.port.nm<10?B.num(o.port.nm,1):String(Math.round(o.port.nm)))+' nm':'';
  if(k==='prot') return o.safe?(o.safe.lv==='ok'?o.safe.txt:'<em>'+o.safe.txt+'</em>'):'';
  return ''; }
B.fishLive={data:data,row:row,bar:bar,_pick:pickFc};
})();
