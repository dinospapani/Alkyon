/* Alkyon 4 · §20 Offline περιοχές (offline-areas, 3/12/2026).
   - «Χάρτες offline»: λίστα των περιοχών που κατέβηκαν (alkyon-offl), ημερομηνία, πλακίδια, ~MB, «παλιά» > 30 μέρες,
     «Δείξε», διαγραφή ανά περιοχή (σβήνει μόνο πλακίδια που δεν τα χρειάζεται άλλη περιοχή), διαγραφή παλαιότερων.
   - Όριο χώρου χαρτών (alkyon-offl-cap, προεπιλογή 500 MB) + ελεύθερος χώρος συσκευής. Τίποτα δεν σβήνεται χωρίς επιβεβαίωση.
   - «Έλεγχος πριν βγεις»: χάρτης, πρόγνωση, βάθη, κανόνες, επαφή ασφαλείας, μπαταρία + «Κατέβασε ό,τι λείπει».
   Η αποθήκη των χαρτών (cache alkyon-tiles) και ο τρόπος κατεβάσματος ΔΕΝ αλλάζουν. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var CN='alkyon-tiles', CAP_DEF=500, OLD_D=30, DAY=864e5, MB=1048576;
function recs(){ return (ls.get('alkyon-offl',[])||[]).filter(function(r){ return r&&isFinite(r.s)&&isFinite(r.w)&&isFinite(r.nn)&&isFinite(r.e); }); }
function cap(){ var c=+ls.get('alkyon-offl-cap',CAP_DEF); return isFinite(c)&&c>0?c:CAP_DEF; }
function old(r){ return Date.now()-(r.t||0)>OLD_D*DAY; }
function dt(t){ try{ return new Date(t).toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'short',year:'numeric'}); }catch(e){ return ''; } }
function num(v,d){ return B.num?B.num(v,d):String(v); }
function mbTxt(b){ var m=b/MB; return m>=1024?num(m/1024,1)+' GB':(m>=10?Math.round(m):num(m,1))+' MB'; }
function nameOf(r){ if(r.name) return r.name; var la=(r.s+r.nn)/2, lo=(r.w+r.e)/2; return num(Math.abs(la),3)+'°'+(la>=0?T('Β','N'):T('Ν','S'))+' '+num(Math.abs(lo),3)+'°'+(lo>=0?T('Α','E'):T('Δ','W')); }

/* ---------- πλακίδιο → περιοχή (lat/lon) από τη διεύθυνση ---------- */
function m2ll(x,y){ var R=6378137; return [(2*Math.atan(Math.exp(y/R))-Math.PI/2)*180/Math.PI,x/R*180/Math.PI]; }
function tileBox(u){ var m=/\/tile\/(\d+)\/(\d+)\/(\d+)/.exec(u), z,x,y;
  if(m){ z=+m[1]; y=+m[2]; x=+m[3]; } else if((m=/\/(\d+)\/(\d+)\/(\d+)\.(?:png|jpe?g|webp)/i.exec(u))){ z=+m[1]; x=+m[2]; y=+m[3]; }
  else if((m=/[?&]bbox=(-?[\d.e+]+),(-?[\d.e+]+),(-?[\d.e+]+),(-?[\d.e+]+)/i.exec(u))){ var a=+m[1],b=+m[2],c=+m[3],d=+m[4];
    if(Math.abs(a)>180||Math.abs(c)>180){ var p=m2ll(a,b), q=m2ll(c,d); return [p[0],p[1],q[0],q[1]]; } return [b,a,d,c]; }
  else return null;
  var n=Math.pow(2,z), lon=function(v){ return v/n*360-180; }, lat=function(v){ var k=Math.PI-2*Math.PI*v/n; return 180/Math.PI*Math.atan(0.5*(Math.exp(k)-Math.exp(-k))); };
  return [lat(y+1),lon(x),lat(y),lon(x+1)]; } /* [s,w,n,e] */
function hit(b,r){ return b[0]<=r.nn&&b[2]>=r.s&&b[1]<=r.e&&b[3]>=r.w; }
/* σάρωση της αποθήκης: όλα τα πλακίδια με την περιοχή τους και μέσο μέγεθος από δείγμα */
function scan(){ if(!window.caches) return Promise.resolve({tiles:[],avg:0});
  return caches.open(CN).then(function(c){ return c.keys().then(function(ks){ var tiles=ks.map(function(rq){ return {u:rq.url,b:tileBox(rq.url)}; }), smp=ks.slice(0,40);
    return Promise.all(smp.map(function(rq){ return c.match(rq).then(function(r){ return r?r.clone().blob().then(function(b){ return b.size; }):0; }).catch(function(){ return 0; }); })).then(function(sz){
      var s=sz.reduce(function(a,b){ return a+b; },0); return {tiles:tiles,avg:sz.length?s/sz.length:0}; }); }); }).catch(function(){ return {tiles:[],avg:0}; }); }
function areaStats(S){ return recs().map(function(r,i){ var n=0; S.tiles.forEach(function(t){ if(t.b&&hit(t.b,r)) n++; }); return {r:r,i:i,n:n,bytes:n*S.avg}; }); }
function usage(){ return scan().then(function(S){ return {tiles:S.tiles.length,bytes:S.tiles.length*S.avg,avg:S.avg}; }); }
/* διαγραφή περιοχών (δείκτες στο alkyon-offl): σβήνει τα πλακίδια τους που δεν ακουμπούν σε καμία από τις περιοχές που μένουν */
function remove(idx){ var all=recs(), keep=all.filter(function(r,i){ return idx.indexOf(i)<0; }), gone=all.filter(function(r,i){ return idx.indexOf(i)>=0; });
  if(!gone.length) return Promise.resolve(0);
  return (window.caches?caches.open(CN).then(function(c){ return c.keys().then(function(ks){ var del=ks.filter(function(rq){ var b=tileBox(rq.url); return b&&gone.some(function(r){ return hit(b,r); })&&!keep.some(function(r){ return hit(b,r); }); });
    return Promise.all(del.map(function(rq){ return c.delete(rq); })).then(function(){ return del.length; }); }); }):Promise.resolve(0))
    .then(function(n){ ls.set('alkyon-offl',keep); return n; }); }
/* πριν από χειροκίνητο κατέβασμα: αν ξεπερνά το όριο, ρωτά (ποτέ δεν σβήνει μόνο του) */
function capCheck(newTiles){ return usage().then(function(u){ var avg=u.avg||20000, after=(u.bytes+(newTiles||0)*avg)/MB, c=cap(); if(after<=c) return true;
  return B.ask(T('Οι χάρτες offline θα φτάσουν ~','Offline maps will reach ~')+Math.round(after)+' MB'+T(', πάνω από το όριο των ',', over the limit of ')+c+' MB. '+T('Μπορείς να σβήσεις παλιές περιοχές στο «Χάρτες offline». Να συνεχίσει το κατέβασμα;','You can delete old areas in “Offline maps”. Continue the download?'),T('Συνέχεια','Continue'),false,true); }); }

/* ---------- οθόνη «Χάρτες offline» ---------- */
function open(){ var body=h('div',{class:'bform offl'}), sh;
  function draw(){ body.replaceChildren(h('p',{class:'sub',text:T('Υπολογίζω…','Calculating…')}));
    Promise.all([scan(),navigator.storage&&navigator.storage.estimate?navigator.storage.estimate().catch(function(){ return null; }):Promise.resolve(null)]).then(function(a){ var S=a[0], E=a[1], st=areaStats(S), tot=S.tiles.length*S.avg, c=cap(), over=tot/MB>c;
      body.replaceChildren();
      body.append(h('div',{class:'offsum'+(over?' over':'')},h('b',{text:T('Χάρτες: ~','Maps: ~')+mbTxt(tot)+' · '+S.tiles.length+T(' πλακίδια',' tiles')}),
        h('span',{text:T('Όριο ','Limit ')+c+' MB'+(E&&E.quota?' · '+T('ελεύθερα στη συσκευή ~','free on the device ~')+mbTxt(Math.max(0,E.quota-(E.usage||0))):'')}),
        over?h('span',{class:'w',text:T('⚠ Πάνω από το όριο. Σβήσε παλιές περιοχές.','⚠ Over the limit. Delete old areas.')}):null));
      if(!st.length) body.append(h('p',{class:'note',text:T('Δεν έχεις κατεβάσει περιοχές. Χάρτης › Στρώσεις › «Χάρτης εκτός σύνδεσης» › «Κατέβασμα», ή «Θα βγω» για μια μέρα.','No areas downloaded. Map › Layers › “Offline map” › “Download”, or “I’ll go out” for a day.')}));
      st.slice().sort(function(x,y){ return (y.r.t||0)-(x.r.t||0); }).forEach(function(o){ var r=o.r, ol=old(r);
        body.append(h('div',{class:'offrow'+(ol?' old':'')},h('div',{class:'offtx'},h('b',{text:nameOf(r)}),h('small',{text:dt(r.t)+' · '+o.n+T(' πλακίδια · ~',' tiles · ~')+mbTxt(o.bytes)+(ol?T(' · παλιά (πάνω από 30 μέρες)',' · old (over 30 days)'):'')})),
          h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Δείξε','Show'),onclick:function(){ sh.close(); show(r); }}),
            h('button',{class:'btn del',type:'button',text:T('Διαγραφή','Delete'),onclick:function(){ B.ask(T('Να διαγραφεί η περιοχή «','Delete the area “')+nameOf(r)+T('»; Τα κοινά πλακίδια με άλλες περιοχές μένουν.','”? Tiles shared with other areas are kept.'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(!y) return; remove([o.i]).then(function(){ B.toast(T('Διαγράφηκε.','Deleted.')); draw(); }); }); }})))); });
      var olds=st.filter(function(o){ return old(o.r); });
      if(over&&st.length>1||olds.length) body.append(h('button',{class:'btn full',type:'button',text:over?T('Σβήσε τις παλαιότερες ώσπου να χωρέσουν','Delete the oldest until they fit'):T('Σβήσε τις παλιές περιοχές (','Delete the old areas (')+olds.length+')',onclick:function(){
        var ord=st.slice().sort(function(x,y){ return (x.r.t||0)-(y.r.t||0); }), pick=[], left=tot;
        if(over){ for(var k=0;k<ord.length-1&&left/MB>c;k++){ pick.push(ord[k].i); left-=ord[k].bytes; } } else pick=olds.map(function(o){ return o.i; });
        if(!pick.length) return;
        B.ask(T('Να διαγραφούν ','Delete ')+pick.length+T(' περιοχές (οι παλαιότερες);',' areas (the oldest)?'),T('Διαγραφή','Delete'),true,true).then(function(y){ if(!y) return; remove(pick).then(function(){ B.toast(T('Διαγράφηκαν.','Deleted.')); draw(); }); }); }}));
      var cs=h('select',{class:'select'}); [200,500,1000,2000].forEach(function(v){ cs.append(h('option',{value:String(v),text:(v>=1000?(v/1000)+' GB':v+' MB')+(v===CAP_DEF?T(' (προεπιλογή)',' (default)'):'')})); }); cs.value=String(c); if(cs.selectedIndex<0) cs.value=String(CAP_DEF);
      cs.addEventListener('change',function(){ ls.set('alkyon-offl-cap',+cs.value); draw(); });
      body.append(h('label',{class:'fld'},h('span',{text:T('Όριο χώρου για χάρτες','Space limit for maps')}),cs,h('small',{class:'wn',text:T('Αν ένα κατέβασμα το ξεπερνά, ρωτάει πρώτα. Τίποτα δεν σβήνεται μόνο του.','If a download would exceed it, it asks first. Nothing is deleted by itself.')})));
      body.append(h('button',{class:'btn pri full',type:'button',text:T('Εντάξει','OK'),onclick:function(){ sh.close(); }})); }); }
  draw(); sh=B.sheet({title:T('Χάρτες offline','Offline maps'),body:body}); }
function show(r){ location.hash='#map'; setTimeout(function(){ try{ var m=window.AlkyonCore&&AlkyonCore.map&&AlkyonCore.map(); if(m) m.fitBounds([[r.s,r.w],[r.nn,r.e]]); }catch(e){} },900); }

/* ---------- Έλεγχος πριν βγεις ---------- */
function hav(a,b){ var R=6371,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lon-a.lon)*r,x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)*Math.sin(dn/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }
/* m-sys-off: το B.plans.list() βγαίνει άδειο ώσπου να φορτώσει η Πρόγνωση (today() = null) → το πλάνο σήμερα ή αύριο διαβάζεται και κατευθείαν, μόνο ανάγνωση */
function planDue(){ var pl=B.prefetch&&B.prefetch.due&&B.prefetch.due(); if(pl) return pl; var d=new Date(), t=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1), tm=t.getFullYear()+'-'+B.pad(t.getMonth()+1)+'-'+B.pad(t.getDate()), a=ls.get('alkyon-v4-plans',[]); return (Array.isArray(a)?a:[]).filter(function(x){ return x&&x.lat!=null&&(x.date===today()||x.date===tm); }).sort(function(x,y){ return x.date<y.date?-1:1; })[0]||null; }
function where(){ try{ var pl=planDue(); if(pl&&pl.lat!=null) return {lat:+pl.lat,lon:+pl.lon,name:pl.name||'',plan:pl}; }catch(e){}
  try{ var f=B.trip&&B.trip.fix&&B.trip.fix(); if(f&&f.lat!=null) return {lat:f.lat,lon:f.lon}; }catch(e){} var p=B.lastPos&&B.lastPos(); return p&&p.lat!=null?{lat:p.lat,lon:p.lon}:null; }
function battery(){ try{ if(!navigator.getBattery) return Promise.resolve(null); return navigator.getBattery().then(function(b){ return {pct:Math.round(b.level*100),ch:!!b.charging}; }).catch(function(){ return null; }); }catch(e){ return Promise.resolve(null); } }
function shallowCached(p){ try{ if(!window.caches) return Promise.resolve(false); return caches.open('alkyon-shallow-v1').then(function(c){ return c.match('/__sh/'+Math.floor(p.lon/0.25)+'_'+Math.floor(p.lat/0.25)); }).then(function(r){ return !!r; }).catch(function(){ return false; }); }catch(e){ return Promise.resolve(false); } }
function depthTiles(p){ if(!window.caches) return Promise.resolve(0); return caches.open(CN).then(function(c){ return c.keys(); }).then(function(ks){ var n=0; ks.forEach(function(rq){ if(!/emodnet/i.test(rq.url)) return; var b=tileBox(rq.url); if(b&&p.lat>=b[0]&&p.lat<=b[2]&&p.lon>=b[1]&&p.lon<=b[3]) n++; }); return n; }).catch(function(){ return 0; }); }
function native(){ try{ return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()); }catch(e){ return false; } }
/* η νεότερη λήψη που σκεπάζει το σημείο */
function covOf(p){ return recs().filter(function(r){ return p.lat>=r.s&&p.lat<=r.nn&&p.lon>=r.w&&p.lon<=r.e; }).sort(function(x,y){ return (y.t||0)-(x.t||0); })[0]||null; }
/* γραμμές: [{k, lv:'ok'|'warn'|'bad'|'off', txt}] */
function precheck(prof){ var p=where(); prof=prof||(B.prof&&B.prof())||'boat';
  return Promise.all([p?shallowCached(p):false,p?depthTiles(p):0,battery(),p?assess(p,prof==='lake'):null]).then(function(a){ var rows=[], now=Date.now();
    if(!p) rows.push({k:'pos',lv:'warn',txt:T('Δεν ξέρω πού θα πας: άνοιξε τη θέση σου ή βάλε «Θα βγω» με σημείο.','I don’t know where you are going: turn on location or set “I’ll go out” with a spot.')});
    /* χάρτης και πρόγνωση: ✓ μόνο επαληθευμένα (assess)· δεν υπάρχει ή άλλη περιοχή = bad, παλιά ή ανεπαλήθευτα = warn με την αιτία */
    var A=a[3]||{}, up=function(t){ return t.charAt(0).toUpperCase()+t.slice(1); }, m=A.map, f=A.fc, cov=A.cov, fc=A.pf;
    rows.push(!p?{k:'map',lv:'off',txt:T('Χάρτης offline: –','Offline map: –')}:!m||m.k==='old'?{k:'map',lv:m?'warn':'ok',txt:T('Χάρτης offline: ναι, από ','Offline map: yes, from ')+dt(cov.t)+(m?T(' (παλιός)',' (old)'):'')}:m.k==='unk'||m.k==='err'?{k:'map',lv:'warn',txt:up(m.t)}:{k:'map',lv:'bad',txt:T('Χάρτης offline: όχι για αυτή την περιοχή','Offline map: not for this area')});
    rows.push(!p||f&&(f.k==='none'||f.k==='other')?{k:'fc',lv:'bad',txt:T('Πρόγνωση χωρίς σήμα: όχι για αυτή την περιοχή','Forecast without signal: not for this area')}:f&&f.k==='unk'?{k:'fc',lv:'warn',txt:up(f.t)}:{k:'fc',lv:!f?'ok':now-fc.t<=7*DAY?'warn':'bad',txt:T('Πρόγνωση χωρίς σήμα: αποθηκεύτηκε ','Forecast without signal: saved ')+dt(fc.t)+T(', ισχύει έως ',', covers until ')+dt(fc.t+6*DAY)});
    if(A.wx!==undefined){ var wd0=new Date(A.wxAt||0); rows.push(A.wx?{k:'wx',lv:'warn',txt:up(A.wx.t)}:{k:'wx',lv:'ok',txt:T('Καιρός του Χάρτη χωρίς σήμα: ναι, από ','Map weather without signal: yes, from ')+(wd0.toDateString()===new Date().toDateString()?'':dt(A.wxAt)+' ')+B.pad(wd0.getHours())+':'+B.pad(wd0.getMinutes())}); }
    /* βάθη */
    rows.push(!p?{k:'depth',lv:'off',txt:T('Βάθη: –','Depths: –')}:a[0]||a[1]?{k:'depth',lv:'ok',txt:T('Βάθη: αποθηκευμένα για την περιοχή','Depths: saved for the area')}:{k:'depth',lv:'warn',txt:T('Βάθη: μόνο με σήμα (άνοιξε «Ρηχά & ξέρες» ή τα βάθη στον χάρτη με σήμα για να αποθηκευτούν)','Depths: only with signal (open “Shallows & rocks” or depths on the map while online to save them)')});
    /* κανόνες */
    var rk=native()||!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
    rows.push({k:'rules',lv:rk?'ok':'warn',txt:rk?T('Κανόνες ψαρέματος: μέσα στην εφαρμογή, δουλεύουν χωρίς σήμα','Fishing rules: inside the app, they work without signal'):T('Κανόνες ψαρέματος: θέλουν σήμα σε αυτόν τον browser','Fishing rules: need signal in this browser')});
    /* επαφή ασφαλείας */
    var d=B.trip&&B.trip.state?B.trip.state():{}, con=!!(d&&(d.phone||d.email||d.tgLinked));
    rows.push({k:'contact',lv:con?'ok':'warn',txt:con?T('Επαφή ασφαλείας: ','Safety contact: ')+(d.name||d.phone||d.email||'Telegram'):T('Επαφή ασφαλείας: δεν έχει οριστεί','Safety contact: not set')});
    /* μπαταρία */
    var bt=a[2]; rows.push(!bt?{k:'batt',lv:'off',txt:T('Μπαταρία: το κινητό δεν τη δίνει εδώ','Battery: not available here')}:{k:'batt',lv:bt.ch||bt.pct>=50?'ok':bt.pct>=20?'warn':'bad',txt:T('Μπαταρία: ','Battery: ')+bt.pct+'%'+(bt.ch?T(' (φορτίζει)',' (charging)'):'')});
    /* small2-1208 (Κ1.32, Dinos 8/12 20:18): μόνο ό,τι αφορά τον τύπο εξόδου — «Βάθη» (ρηχά, προειδοποίηση πορείας) μόνο στη βάρκα· κανόνες θάλασσας όχι στη λίμνη */
    if(prof!=='boat') rows=rows.filter(function(r){ return r.k!=='depth'; }); if(prof==='lake') rows=rows.filter(function(r){ return r.k!=='rules'; });
    return {p:p,rows:rows,prof:prof}; }); }
/* m-sys-off (Dinos 29/12 19:27): «Έλεγχος συστήματος» › χάρτης και πρόγνωση χωρίς σήμα. ✓ ΜΟΝΟ όταν ο χάρτης και η πρόγνωση είναι για την περιοχή που ξέρουμε (πλάνο → έξοδος → τελευταία θέση), πρόσφατα, και ο χάρτης υπάρχει όντως στην αποθήκη.
   Ίδιοι κανόνες με τον «Έλεγχο πριν βγεις» (precheck). Αλλιώς: με πλάνο σήμερα ή αύριο «!», χωρίς πλάνο «–», πάντα με αιτία και τι να κάνεις. Μόνο ανάγνωση. */
/* n = πλακίδια στο σημείο (−1 = δεν διαβάστηκε η αποθήκη) · z = μόνο τα κοντινά (ζουμ ≥ 12), που ανήκουν σίγουρα σε αυτή την περιοχή και όχι σε γειτονική */
function tilesAt(p){ if(!window.caches) return Promise.resolve({n:0,z:0,u:{}}); return caches.open(CN).then(function(c){ return c.keys(); }).then(function(ks){ var n=0, z=0, u={}; ks.forEach(function(rq){ if(/emodnet|openseamap/i.test(rq.url)) return; u[rq.url]=1; var b=tileBox(rq.url); if(b&&p.lat>=b[0]&&p.lat<=b[2]&&p.lon>=b[1]&&p.lon<=b[3]){ n++; if(b[3]-b[1]<0.1) z++; } }); return {n:n,z:z,u:u}; }).catch(function(){ return {n:-1,z:0,u:{}}; }); }
/* m-sys-cov (review Dot 29/12 20:33): ένα πλακίδιο που έμεινε δεν είναι χάρτης. Αναμενόμενα = τα δορυφορικά πλακίδια που κατεβάζει το prefetch.js για αυτό το κέντρο (όχι σήματα, όχι βάθη).
   Κέντρο: το σημείο μας ή η λήψη εξόδου που το καλύπτει, ως 10 km (ως εκεί φτάνει το ζουμ 12). Επαρκεί: ≥ 90 % συνολικά (ίδιο όριο με το «κατέβηκε μισός») και ≥ 75 % σε κάθε ζουμ. Χειροκίνητη λήψη δεν γράφει ζουμ → κρίνεται γύρω από το σημείο. */
function mapCov(p,u){ var best={ok:false,got:0,all:0}; if(!B.prefetch||!B.prefetch.urls) return best;
  [p].concat(recs().filter(function(r){ return r.plan&&!old(r); }).map(function(r){ return {lat:(r.s+r.nn)/2,lon:(r.w+r.e)/2}; }).filter(function(c){ return hav(p,c)<=10; })).forEach(function(c,i){
    var by={}, got=0, all=0; B.prefetch.urls(c.lat,c.lon).forEach(function(x){ if(/openseamap/i.test(x)) return; var z=(/\/tile\/(\d+)\//.exec(x)||[])[1], b=by[z]||(by[z]=[0,0]); b[1]++; all++; if(u[x]){ b[0]++; got++; } });
    var ok=all>0&&got>=all*0.9&&Object.keys(by).every(function(z){ return by[z][0]>=by[z][1]*0.75; }); if(!i||ok&&!best.ok||ok===best.ok&&got*best.all>best.got*all) best={ok:ok,got:got,all:all}; });
  return best; }
/* όλες οι ώρες της μέρας (σήμερα από τώρα), χωρίς κενό· σχέδιο που περνά τα μεσάνυχτα: και οι ώρες της επόμενης ως την επιστροφή. → οι ώρες, ή null αν λείπει έστω μία */
function dayHours(days,need,pl){ var out=[], ok=true, add=function(date,a,b){ var d=days.filter(function(x){ return x&&x.date===date; })[0]; for(var i=a;i<=b;i++){ var q=d&&(d.hours||[]).filter(function(x){ return x&&x.hr===i; })[0]; if(q) out.push(q); else ok=false; } };
  add(need,need===today()?new Date().getHours():0,23);
  if(pl&&pl.dep&&pl.dur>0){ var e=new Date(+pl.dep+pl.dur*3600000-1), k=need.split('-'), t=new Date(+k[0],k[1]-1,+k[2]+1), nx=t.getFullYear()+'-'+B.pad(t.getMonth()+1)+'-'+B.pad(t.getDate()), ed=e.getFullYear()+'-'+B.pad(e.getMonth()+1)+'-'+B.pad(e.getDate()); if(ed>need) add(nx,0,ed===nx?e.getHours():23); }
  return ok?out:null; }
/* η λήψη με κλειστή εφαρμογή (sw.js planPrefetch) και το άνοιγμα της Πρόγνωσης αφήνουν δεδομένα στην αποθήκη ΧΩΡΙΣ εγγραφή (alkyon-offl, alkyon-v4-planfc): δεν ξέρουμε ηλικία ή αν είναι ολόκληρα → «δεν επαληθεύτηκε», ποτέ «δεν υπάρχει» και ποτέ ✓. 1 = υπάρχει απάντηση πρόγνωσης ≤ 25 km · −1 = δεν διαβάστηκε */
function fcSeen(p){ if(!window.caches) return Promise.resolve(0); return caches.open('alkyon-offdata').then(function(c){ return c.keys(); }).then(function(ks){ return ks.some(function(rq){ var m=/\/v1\/forecast\?(.*)/.exec(rq.url); if(!m) return false; var la=/(?:^|&)latitude=(-?[\d.]+)(?:&|$)/.exec(m[1]), lo=/(?:^|&)longitude=(-?[\d.]+)(?:&|$)/.exec(m[1]); return !!(la&&lo&&hav(p,{lat:+la[1],lon:+lo[1]})<=25); })?1:0; }).catch(function(){ return -1; }); }
/* m-precheck (πρόταση 29/12, κλάδος για review): ΜΙΑ κρίση για «Έλεγχο συστήματος» και «Έλεγχο πριν βγεις». map / fc: null = επαληθευμένα · αλλιώς {k:'none'|'other'|'old'|'unk'|'err' (δεν διαβάστηκε η αποθήκη), t:αιτία} */
/* ώρα αποθήκευσης: πραγματικός αριθμός, όχι στο μέλλον (ανοχή ρολογιού 1 ώρα) */
function okT(t){ return typeof t==='number'&&isFinite(t)&&t>0&&t<=Date.now()+3600000; }
/* cand (προαιρετικό): πρόγνωση που δεν γράφτηκε ακόμη, κρίνεται στη θέση της αποθηκευμένης */
/* m-map-offwx: ο καιρός του Χάρτη για το σχέδιο, όπως ΞΑΝΑΔΙΑΒΑΖΕΤΑΙ από τη βάση. undefined = δεν αφορά (όχι το κοντινότερο σχέδιο) · null = πλήρης */
function wxOf(p,lake){ var P=B.prefetch, d=P&&P.due&&P.due(), pl=p.plan; if(!pl||!B.wxDb||!P||!P.key||!d||P.key(d)!==P.key(pl)) return Promise.resolve(undefined); return Promise.race([B.wxDb().then(function(S){ return S.check(pl,P.key(pl),lake); }),new Promise(function(_,rej){ setTimeout(function(){ rej(new Error('timeout')); },8000); })]).then(function(R){ return {at:R.at,bad:R.full?null:{k:'none',t:T('από τον καιρό του Χάρτη λείπει: ','Map weather missing: ')+['w','h','g'].filter(function(k){ return !R[k]; }).map(function(k){ return P.WN[k]; }).join(', ')}}; },function(){ return {at:0,bad:{k:'err',t:T('ο καιρός του Χάρτη δεν επαληθεύτηκε','Map weather was not verified')}}; }); }
function assess(p,lake,cand){ return Promise.all([tilesAt(p),fcSeen(p),cand?undefined:wxOf(p,lake)]).then(function(a){ var n=a[0].n, cv=mapCov(p,a[0].u), pl=p.plan, R=recs(), cov=covOf(p), pf=cand||ls.get('alkyon-v4-planfc',null), s=B.prefetch&&B.prefetch.status?B.prefetch.status():{}, map=null, fc=null, w=function(k,t){ return {k:k,t:t}; };
  var key=pl?pl.date+'|'+p.lat.toFixed(3)+','+p.lon.toFixed(3):'', part=pl&&s.key===key&&s.fail>0&&s.fail>(s.tiles||0)*0.1;
  if(!cov) map=n<0?w('err',T('ο χάρτης δεν επαληθεύτηκε','the map was not verified')):a[0].z?w('unk',T('ο χάρτης δεν επαληθεύτηκε (βρέθηκαν κομμάτια του στο κινητό)','the map was not verified (parts of it are on the phone)')):R.length?w('other',T('ο χάρτης που έχεις είναι για άλλη περιοχή','the map you have is for another area')):w('none',T('κανένας χάρτης αποθηκευμένος','no map saved'));
  else if(n<0) map=w('err',T('δεν μπορέσαμε να ελέγξουμε τον χάρτη','we could not check the map')); else if(!n) map=w('none',T('ο χάρτης δεν βρέθηκε στο κινητό (ίσως σβήστηκε)','the map was not found on the phone (it may have been cleared)'));
  else if(part) map=w('unk',T('ο χάρτης κατέβηκε μισός','the map was only partly downloaded')); else if(!okT(cov.t)) map=w('unk',T('ο χάρτης δεν επαληθεύτηκε','the map was not verified')); else if(old(cov)) map=w('old',T('ο χάρτης είναι παλιός','the map is old'));
  else if(!cv.ok) map=w('unk',T('ο χάρτης δεν επαληθεύτηκε ότι φτάνει για την περιοχή (βρέθηκαν ','the map was not verified to cover the area (found ')+cv.got+T(' από ',' of ')+cv.all+T(' κομμάτια)',' tiles)'));
  var days=pf&&pf.fc&&pf.fc.days||[], need=pl?pl.date:today(), num0=function(v){ return typeof v==='number'&&isFinite(v); }, has=!!pf, okf=has&&okT(pf.t)&&num0(pf.lat)&&num0(pf.lon), far=!okf||!(hav(p,{lat:pf.lat,lon:pf.lon})<=25); /* θετικοί έλεγχοι: χαλασμένη ώρα ή θέση (NaN) δεν περνά ποτέ ως εντάξει */
  if(far) fc=a[1]||has&&!okf?w('unk',T('η πρόγνωση δεν επαληθεύτηκε','the forecast was not verified')):has?w('other',T('η πρόγνωση που έχεις είναι για άλλη περιοχή','the forecast you have is for another area')):w('none',T('καμία πρόγνωση αποθηκευμένη','no forecast saved'));
  else if(!(Date.now()-pf.t<=DAY)) fc=w('old',T('η πρόγνωση είναι παλιά, από ','the forecast is old, from ')+dt(pf.t)); else if(!days.some(function(d){ return d&&d.date===need&&(d.hours||[]).length; })) fc=w('unk',T('η πρόγνωση δεν καλύπτει τη μέρα','the forecast does not cover the day'));
  else { var hs=dayHours(days,need,pl), mm=!hs?{hrs:true}:B.limMiss?B.limMiss(hs,lake):null; if(mm) fc=w('unk',mm.hrs?T('λείπουν ώρες από την πρόγνωση της μέρας','hours are missing from the day’s forecast'):T('στην πρόγνωση ','in the forecast, ')+B.limMissWhat(mm)); }
  return {map:map,fc:fc,cov:cov,pf:pf,wx:a[2]&&a[2].bad,wxAt:a[2]&&a[2].at}; }); }
function ready(){ var p=where(), pl=p&&p.plan;
  if(!p) return Promise.resolve({lv:'off',txt:T('Δεν ξέρουμε για ποια περιοχή να ελέγξουμε.','We don’t know which area to check.'),fix:T('Άνοιξε τη θέση σου ή βάλε «Θα βγω» με σημείο, και έλεγξε ξανά.','Turn on location or set “I’ll go out” with a spot, then check again.'),p:null});
  return assess(p,!!(B.prof&&B.prof()==='lake')).then(function(A){ var why=[A.map,A.fc,A.wx].filter(Boolean).map(function(x){ return x.t; });
    var area=pl?T('Για την έξοδό σου','For your trip')+(p.name?' «'+p.name+'»':''):T('Για εκεί που ήσουν τελευταία','For your last position');
    if(!why.length) return {lv:'ok',txt:area+T(': χάρτης και πρόγνωση αποθηκευμένα, πρόγνωση από ',': map and forecast saved, forecast from ')+dt(A.pf.t)+'.',fix:'',p:p};
    var on=navigator.onLine!==false; return {lv:pl?'warn':'off',txt:area+': '+why.join(' · ')+'.',fix:on?T('Κατέβασέ τα πριν βγεις.','Download them before you go.'):T('Χωρίς σύνδεση τώρα: κατέβασέ τα όταν έχεις σήμα.','Offline now: download them when you have signal.'),p:p,dl:on}; }); }
function missing(R){ return R.p&&R.rows.some(function(r){ return (r.k==='map'||r.k==='fc'||r.k==='wx')&&r.lv!=='ok'; }); }
function today(){ var d=new Date(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function precheckCard(prof){ var box=h('div',{class:'prechk'},h('h3',{text:T('Έλεγχος πριν βγεις','Pre-departure check')}),h('p',{class:'sub',text:T('Ελέγχω…','Checking…')}));
  function draw(){ precheck(typeof prof==='function'?prof():prof).then(function(R){ box.replaceChildren(h('h3',{text:T('Έλεγχος πριν βγεις','Pre-departure check')}));
    var ul=h('ul',{class:'pcl'}); R.rows.forEach(function(r){ ul.append(h('li',{class:r.lv},h('i',{text:r.lv==='ok'?'✓':r.lv==='off'?'–':'⚠','aria-hidden':'true'}),h('span',{text:r.txt}))); }); box.append(ul);
    if(missing(R)){ var on=navigator.onLine!==false;
      box.append(h('button',{class:'btn full',type:'button',disabled:!on||!B.prefetch,text:on?T('Κατέβασε ό,τι λείπει (χάρτης και πρόγνωση)','Download what is missing (map and forecast)'):T('Χωρίς σήμα τώρα: κατέβασέ τα όταν έχεις σύνδεση','No signal now: download them when online'),onclick:function(ev){ var bt=ev.currentTarget; bt.disabled=true; bt.textContent=T('Κατεβαίνει…','Downloading…');
        var pl=R.p.plan||{date:today(),lat:R.p.lat,lon:R.p.lon,name:R.p.name||''}; B.prefetch.run(pl,true).then(function(o){ B.prefetch.say(B.prefetch.msg(o)); draw(); }); }})); } }); }
  draw(); return box; }
/* μικρός σύνδεσμος για τη φόρμα έναρξης εξόδου: «Έλεγχος πριν βγεις: 4/6 ✓ ›» */
function precheckLink(prof,opt){ opt=opt||{}; /* small2-1208: prof = συνάρτηση που δίνει τον τύπο της φόρμας έναρξης· b.refresh() όταν αλλάζει */ var b=h('button',{type:'button',class:'prelink',text:T('Έλεγχος πριν βγεις ›','Pre-departure check ›'),onclick:function(){ var sh, body=h('div',{class:'bform'},precheckCard(prof),h('button',{class:'btn pri full',type:'button',text:T('Εντάξει','OK'),onclick:function(){ sh.close(); }})); sh=B.sheet({title:T('Έλεγχος πριν βγεις','Pre-departure check'),body:body,stack:true}); }});
  function paint(){ precheck(typeof prof==='function'?prof():prof).then(function(R){ if(opt.compact){ var rw=R.rows.filter(function(r){ return r.k!=='contact'; }), ok1=rw.filter(function(r){ return r.lv==='ok'; }).length, nb1=rw.filter(function(r){ return r.lv==='bad'||r.lv==='warn'; }).length; /* m-tripstart β2: μία γραμμή μέσα στην κάρτα ασφάλειας· η επαφή φαίνεται ήδη εκεί (Ε7) */ b.textContent=(nb1?'⚠ ':'✓ ')+T('Έλεγχος ','Check ')+ok1+'/'+rw.length+(nb1?' · '+nb1+T(nb1===1?' θέλει προσοχή':' θέλουν προσοχή',' need'+(nb1===1?'s':'')+' attention'):'')+' ›'; b.classList.add('pcompact'); b.classList.toggle('warn',!!nb1); b.classList.remove('bad'); return; } var ok=R.rows.filter(function(r){ return r.lv==='ok'; }).length, nb=R.rows.filter(function(r){ return r.lv==='bad'; }).length, bad=nb>0; /* phase-i-trip 1.14.202 (Φάση I, §35 «τι σημαίνει»): λέξεις αντί για «1/6 ✓ · ⚠» */ b.textContent=T('Έλεγχος πριν βγεις: ','Pre-departure check: ')+ok+T(' από ',' of ')+R.rows.length+T(' εντάξει',' OK')+(bad?' · ⚠ '+nb+T(nb===1?' θέλει προσοχή':' θέλουν προσοχή',' need'+(nb===1?'s':'')+' attention'):'')+' ›'; b.classList.toggle('bad',bad); }); } paint(); b.refresh=paint; return b; }

B.offline={ready:ready,assess:assess,open:open,precheck:precheck,precheckCard:precheckCard,precheckLink:precheckLink,capCheck:capCheck,usage:usage,remove:remove,cap:cap,_tileBox:tileBox,_hit:hit,_missing:missing,CAP_DEF:CAP_DEF,OLD_D:OLD_D};
})();
