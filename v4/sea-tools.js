/* Alkyon 4 · βοηθητικά θάλασσας κοινά με την κλασική:
   - βάθος από τον χάρτη βαθών EMODnet (B.depthAt) και συμπλήρωση βάθους στα ψάρια χωρίς βάθος (depthSrc:'chart'), όπως η κλασική
   - τα ονόματα που περιμένουν οι μονάδες χάρτη της κλασικής (AlkyonCore.getPosition, depthAt, getCond…)
   - η κλάση body.ontrip όσο είσαι σε έξοδο, που τη διαβάζουν οι μονάδες της κλασικής */
(function(){
'use strict';
var B=window.AK, ls=B.ls;

/* ---------- βάθος EMODnet (ίδιος κώδικας με την κλασική) ---------- */
function to(ms){ try{ return AbortSignal.timeout(ms); }catch(e){ return undefined; } }
function num(v){ v=+v; return isFinite(v)?v:null; }
function emodDepth(lat,lon){
  return fetch('https://rest.emodnet-bathymetry.eu/depth_sample?geom='+encodeURIComponent('POINT('+lon.toFixed(5)+' '+lat.toFixed(5)+')'),{signal:to(9000)})
    .then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(Array.isArray(j)) j=j[0]; var v=j&&num(j.avg!=null?j.avg:(j.depth!=null?j.depth:j.value)); if(v!=null&&v<0) return Math.round(-v); throw 0; }) /* bathy-wcs2 (8/12/2026, έλεγχος ζωντανά): το REST δίνει πλέον υψόμετρο — θάλασσα αρνητική (−2075 νότια της Κύπρου), στεριά θετική (Ακάμας +385)· πριν περιμέναμε βάθος θετικό, άρα κάθε τιμή περνούσε στο WMS ή η στεριά έπαιρνε «βάθος» */
    .catch(function(){ var d=0.004, q='SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=emodnet:mean&QUERY_LAYERS=emodnet:mean&STYLES=&INFO_FORMAT='+encodeURIComponent('application/json')+'&CRS=EPSG:4326&BBOX='+[lat-d,lon-d,lat+d,lon+d].join(',')+'&WIDTH=101&HEIGHT=101&I=50&J=50';
      return fetch('https://ows.emodnet-bathymetry.eu/wms?'+q,{signal:to(9000)}).then(function(r){ return r.ok?r.json():null; }).then(function(j){ var p=j&&j.features&&j.features[0]&&j.features[0].properties; if(p){ for(var k in p){ var v=num(p[k]); if(v!=null&&v<0) return Math.round(-v); } } return null; }).catch(function(){ return null; }); });
}
/* worldwide (1.14.118, audit §2.6): το EMODnet έχει βάθος μόνο στις ευρωπαϊκές θάλασσες. Αλλού δεν γίνεται αίτημα τιμής βάθους
   (το GetFeatureInfo του GEBCO δεν επιστρέφει τιμές· ελέγχθηκε 2/12/2026 από το GitHub Actions) και το μήνυμα λέει ότι δεν υπάρχουν δεδομένα για την περιοχή.
   Τα χρώματα βάθους εκεί έρχονται από τις εικόνες του GEBCO (map-view.js). */
function inEmod(lat,lon){ return lat>=15&&lat<=90&&lon>=-36&&lon<=43; }
B.inEmod=inEmod;
var dcache={};
B.depthAt=function(lat,lon){ /* 1.8.33: στη στεριά το EMODnet δίνει το υψόμετρο (π.χ. 150 στην Πάφο) σαν «βάθος» → κανένα βάθος */ try{ if(B.landExact&&B.landExact(lat,lon)===true) return Promise.resolve(null); }catch(e){} var k=lat.toFixed(4)+','+lon.toFixed(4); if(dcache[k]!=null) return Promise.resolve(dcache[k]); if(!inEmod(lat,lon)) return Promise.resolve(null); return emodDepth(lat,lon).then(function(d){ if(d!=null) dcache[k]=d; return d; }).catch(function(){ return null; }); };

/* βάθος στα ψάρια με θέση και χωρίς βάθος: στο παρασκήνιο, λίγα κάθε φορά */
var dBusy=false, dTm=null, tried={};
function fillDepths(){
  if(dBusy||navigator.onLine===false) return; dBusy=true;
  /* forms-1202 (Dinos 2/12/2026): βάθος χάρτη ΜΟΝΟ σε ψάρια σκάφους. Ακτή/λίμνη/ψαροντούφεκο: μένει ό,τι έγραψες ή κενό (το τετράγωνο ~115 m του χάρτη
     δίνει 8–20 m εκεί που η βολή ήταν 2–4 m). Παλιά ψάρια χωρίς τρόπο: μόνο αν το προφίλ σου είναι «Σκάφος». */
  var boatOf=function(b){ return b.prof?b.prof==='boat':(B.prof?B.prof():'boat')==='boat'; };
  var list=B.store.raw('bites').filter(function(b){ return !b.deleted&&typeof b.lat==='number'&&typeof b.lon==='number'&&(b.depth==null||b.depth==='')&&!tried[b.id]&&boatOf(b)&&!b.gear; }).slice(0,12), i=0;
  (function next(){ if(i>=list.length){ dBusy=false; return; } var b=list[i++];
    B.depthAt(b.lat,b.lon).then(function(d){ var Lp=B.landPtNow?B.landPtNow(b.lat,b.lon):null; /* m-depth-land: ίδιος κανόνας με το Νέο ψάρι — στεριά / βράχια → μένει κενό· η ακτή δεν φόρτωσε → ξαναδοκιμάζει άλλη φορά */ if(Lp&&Lp.k==='unknown'&&Lp.cov) return; tried[b.id]=1; if(Lp&&(Lp.k==='land'||Lp.k==='edge')) return; var cur=B.store.get('bites',b.id); if(!cur||(cur.depth!=null&&cur.depth!=='')) return; if(d!=null&&d>0) B.store.save('bites',Object.assign({},cur,{depth:d,depthSrc:'chart'})); })
      .catch(function(){}).then(function(){ setTimeout(next,1200); }); })();
}
/* m-fc-fix3 E2 (Dinos 17/12 05:23): μία φορά σε κάθε κινητό, για όλους — ψάρια σκάφους με βάθος από το ωμό EMODnet → καλύτερη πηγή (ΤΚΧ/δορυφόρος/Copernicus).
   Υποψήφια: depthSrc 'chart', ή χωρίς depthSrc όταν το βάθος = round(EMODnet) ±1 m στη θέση του (σχεδόν σίγουρα μπήκε αυτόματα από τη φόρμα).
   Αλλάζει μόνο όταν η καλύτερη πηγή υπάρχει και διαφέρει > 2 m ΚΑΙ > 15%. Κρατά depthOld (επαναφορά), depthFix:'1217'. Βυθόμετρο/«Βυθός μου»/μολύβια/ό,τι έγραψες: δεν αγγίζονται. */
var FIXK='alkyon-depfix-1217';
function depCand(b){ if(b.deleted||typeof b.lat!=='number'||typeof b.lon!=='number'||b.depth==null||b.depth===''||!(+b.depth>0)||b.depthFix) return false;
  if(b.depthSrc==='sounder'||b.depthSrc==='mine'||b.depthSrc==='leads') return false; var boat=b.prof?b.prof==='boat':(B.prof?B.prof():'boat')==='boat'; if(!boat) return false; return true; }
function depNeed(old,best){ return best!=null&&best>0&&Math.abs(best-old)>2&&Math.abs(best-old)>0.15*old; }
B.depFix1217={cand:depCand,need:depNeed}; /* για τα tests */
function depFix(){ try{ if(B.ls.get(FIXK,false)||navigator.onLine===false) return; }catch(e){ return; }
  var list=B.store.raw('bites').filter(depCand), i=0, n=0; if(!list.length){ B.ls.set(FIXK,true); return; }
  var best=function(la,lo){ try{ if(B.depthBest&&B.depthBest.at) return B.depthBest.at(la,lo); if(B.loadMap) return B.loadMap().then(function(){ return B.depthBest&&B.depthBest.at?B.depthBest.at(la,lo):null; },function(){ return null; }); }catch(e){} return Promise.resolve(null); };
  (function next(){ if(i>=list.length){ B.ls.set(FIXK,true); if(n) try{ console.log('[depfix-1217] διορθώθηκαν',n); }catch(e){} return; } if(navigator.onLine===false){ return; } var b=list[i++], old=+b.depth;
    var isAuto=b.depthSrc==='chart'?Promise.resolve(true):(inEmod(b.lat,b.lon)?emodDepth(b.lat,b.lon).then(function(e){ return e!=null&&Math.abs(old-Math.round(e))<=1; },function(){ return false; }):Promise.resolve(false));
    isAuto.then(function(ok){ if(!ok) return null; return (B.landPt?B.landPt(b.lat,b.lon):Promise.resolve(null)).then(function(L){ return L&&(L.k!=='sea'&&(L.cov||L.k!=='unknown'))?null:best(b.lat,b.lon); }).then(function(bx){ /* m-depth-land: ποτέ βάθος από στεριά, άκρη ή ανεπιβεβαίωτο */ var cur=B.store.get('bites',b.id); if(!bx||!cur||+cur.depth!==old||!depNeed(old,bx.v)) return;
        B.store.save('bites',Object.assign({},cur,{depth:Math.round(bx.v*10)/10,depthSrc:'chart',depthBy:bx.src,depthFix:'1217',depthOld:old})); n++; }); })
      .catch(function(){}).then(function(){ setTimeout(next,900); }); })(); }
setTimeout(depFix,45000);
/* forms-1202: μία φορά: ψάρια ακτής/λίμνης/ψαροντούφεκου που είχαν πάρει βάθος ΧΑΡΤΗ στο παρασκήνιο (depthSrc 'chart') → χωρίς βάθος.
   Μόνο όσα ξέρουμε σίγουρα τον τρόπο (b.prof)· ό,τι έγραψε ο χρήστης (χωρίς depthSrc) δεν αγγίζεται. */
setTimeout(function(){ try{ if(B.ls.get('alkyon-depfix-1202',false)) return; var n=0; B.store.raw('bites').forEach(function(b){ if(b.deleted||!b.prof||b.prof==='boat'||b.depthSrc!=='chart') return; var c=Object.assign({},b); c.depth=null; delete c.depthSrc; B.store.save('bites',c); n++; }); B.ls.set('alkyon-depfix-1202',true); }catch(e){} },20000);
setTimeout(fillDepths,25000);
B.on('store',function(k){ if(k==='alkyon-bites'){ clearTimeout(dTm); dTm=setTimeout(fillDepths,8000); } });

/* ---------- ονόματα για τις μονάδες της κλασικής ---------- */
function getPosition(){ return new Promise(function(res,rej){ var f=B.trip&&B.trip.fix&&B.trip.fix(); if(f&&Date.now()-(f.t||0)<120000){ res({lat:f.lat,lon:f.lon}); return; }
  if(!navigator.geolocation){ rej(new Error('no geolocation')); return; }
  navigator.geolocation.getCurrentPosition(function(p){ res({lat:p.coords.latitude,lon:p.coords.longitude}); },rej,{enableHighAccuracy:true,timeout:8000,maximumAge:120000}); }); }
function utcMin(){ return -new Date().getTimezoneOffset(); }
function today(){ var d=new Date(); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function biteMs(b){ if(b.tq==='none'&&!b.time) return NaN; /* m-past-fish: άγνωστη ώρα, ποτέ 12:00 */ var a=(b.date||today()).split('-').map(Number), t=(b.time||'12:00').split(':').map(Number), off=b.tz!=null?b.tz:-new Date(a[0],a[1]-1,a[2],12).getTimezoneOffset(); return Date.UTC(a[0],a[1]-1,a[2],t[0],t[1])-off*60000; }
B.biteMs=biteMs;
var Store={get:function(k){ return B.store.raw(k).filter(function(x){ return !x.deleted; }); },raw:function(k){ return B.store.raw(k); },save:function(k,r){ var id=B.store.save(k,r); return Promise.resolve(id); },remove:function(k,id){ B.store.remove(k,id); return Promise.resolve(); },
  misses:function(){ return B.store.misses(); },on:function(k,f){ B.on('store',function(x){ if(x==='alkyon-'+k) f(); }); }};
window.AlkyonCore=Object.assign(window.AlkyonCore||{},{h:B.h,Store:Store,biteMs:biteMs,getPosition:getPosition,depthAt:B.depthAt,getCond:function(){ var p=B.lastPos(); return p?{lat:p.lat,lon:p.lon}:null; },
  utcMin:utcMin,utcOff:utcMin,nicosiaToday:today,lsGet:ls.get,lsSet:ls.set,toast:function(t){ B.toast(t); },bc:function(b){ return Math.max(1,Math.floor(+b.cnt)||1); }});

/* ---------- body.ontrip ---------- */
function syncTrip(){ var on=!!(B.trip&&B.trip.active&&B.trip.active()); document.body.classList.toggle('ontrip',on); }
B.on('trip',syncTrip); setTimeout(syncTrip,300);
/* ---------- ειδοποιήσεις καιρού όσο η εφαρμογή είναι ανοιχτή (ίδια λογική με την κλασική sea.js, ρύθμιση alkyon-wxal) ----------
   Δυνατός καιρός στις επόμενες ώρες, «ο καιρός δυναμώνει» κατά την έξοδο ή με άγκυρα, και «έρχεται καλή ώρα για ψάρεμα». */
var U=window.AlkyonUnits;
function T(a,b){ return B.EN?b:a; }
function wxOn(){ return ls.get('alkyon-wxal',true)!==false; }
/* m-notif-ux1 (Dinos 22/12/2026 16:54 «Ναι»· εύρημα ChatGPT): ΔΥΟ διακόπτες. Το alkyon-wxal μένει για την προειδοποίηση επιδείνωσης· το «έρχεται καλή ώρα» έχει δικό του κλειδί (alkyon-wxwin).
   Μεταφορά ΜΙΑ φορά: όποιος είχε τον παλιό διακόπτη κλειστό βρίσκει και τους δύο κλειστούς· μετά αποθηκεύονται ανεξάρτητα. */
try{ if(ls.get('alkyon-wxwin',null)===null) ls.set('alkyon-wxwin',wxOn()); }catch(e){}
function winOn(){ return ls.get('alkyon-wxwin',wxOn())!==false; } /* έλεγχος ChatGPT (P2): όσο δεν υπάρχει δική του αποθηκευμένη επιλογή, ακολουθεί τον παλιό διακόπτη */
function askPerm(){ try{ if('Notification' in window&&Notification.permission==='default') Notification.requestPermission(); }catch(e){} }
/* τα όρια που ισχύουν ΤΩΡΑ για την προειδοποίηση: του σκάφους της εξόδου αν τρέχει έξοδος με στιγμιότυπο, αλλιώς τα γενικά· τη νύχτα τα αυστηρότερα, αν είναι ανοιχτά (ίδιος κανόνας νύχτας με την Πρόγνωση) */
function wxLims(){ var G=(window.PF&&PF.lims)?PF.lims():{wind:14,wave:0.9,gust:24}, L={wind:G.wind,gust:G.gust,wave:G.wave}, trip=false;
  /* έλεγχος ChatGPT + agent (P1): το στιγμιότυπο του σκάφους μετρά μόνο σε ενεργή έξοδο (το tripSnap το ελέγχει) και ΠΟΤΕ δεν χαλαρώνει ό,τι ίσχυε πριν: ανά όριο το πιο αυστηρό από σκάφος και γενικά */
  try{ var sn=B.vessels&&B.vessels.tripSnap&&B.vessels.tripSnap(); if(sn&&sn.limits&&B.vessels.limOf){ var V=B.vessels.limOf(sn.limits); ['wind','gust','wave'].forEach(function(k){ if(typeof V[k]==='number'&&isFinite(V[k])&&V[k]>0) L[k]=Math.min(L[k],V[k]); }); if(sn.noWave){ L.wave=99; L.wind-=0.01; L.gust-=0.01; } /* λίμνη / ποτάμι: ανάβει ΑΠΟ την τιμή, κύμα δεν κρίνεται */ trip=true; } }catch(e){ trip=false; }
  var NS=null; try{ if(B.nightStrict&&B.nightStrict()&&B.nightLims) NS=B.nightLims(L); }catch(e){ NS=null; }
  return {day:L,night:NS,trip:trip}; }
B.wxAlerts={tick:function(){ return wxTick(); },on:wxOn,winOn:winOn,lims:wxLims,winSet:function(v){ ls.set('alkyon-wxwin',!!v); if(v){ askPerm(); setTimeout(wxTick,500); } },set:function(v){ ls.set('alkyon-wxal',!!v); if(v){ try{ if('Notification' in window&&Notification.permission==='default') Notification.requestPermission(); }catch(e){} setTimeout(wxTick,500); } }};
function notify(title,body,tag){ if(B.inboxAdd) B.inboxAdd(title,body,'sea');
  try{ if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){ navigator.serviceWorker.getRegistration(new URL('../',location.href).href).then(function(r){ if(r) r.showNotification(title,{body:body,icon:'../icon-192.png',tag:tag||'alkyon-sea',vibrate:[200,100,200]}); else new Notification(title,{body:body}); }).catch(function(){ new Notification(title,{body:body}); }); return; } }catch(e){}
  if(B.mobSearch&&B.mobSearch()) return; /* m-troll-mob (ChatGPT / ψαράς P0): όσο ψάχνεις άνθρωπο, μήνυμα κύματος / ανέμου δεν βγαίνει πάνω στις κάρτες· μένει στις Ειδοποιήσεις. Η καταιγίδα (storm-trip.js) βγαίνει */
  B.toast(title+(body?' · '+body:''));
}
/* m-open-wave: από σκάφος κρίνει το κύμα ανοιχτά, όπως η Πρόγνωση (Β.4)· το x.wave είναι μειωμένο κοντά στην ακτή και η προειδοποίηση μπορούσε να μη βγει */
function seaW(x){ return B.limWave(x,B.fromBoat())||0; }
var wxBusy=false;
function tripOn(){ return !!(B.trip&&B.trip.active&&B.trip.active()); }
function wxTick(){
  var PF=window.PF; if(!PF||(!wxOn()&&!winOn())||wxBusy) return; var c=B.lastPos(); if(!c) return; wxBusy=true; var t0=Date.now();
  var cache=ls.get('alkyon-wxa',null), p=(cache&&cache.f&&Date.now()-cache.t<25*60000&&Math.abs(cache.lat-c.lat)<0.05&&Math.abs(cache.lon-c.lon)<0.05)?Promise.resolve(cache.f):PF.getForecast(c.lat,c.lon,null,{days:2}).then(function(f){ ls.set('alkyon-wxa',{t:Date.now(),ft:B.wxFt?B.wxFt(c.lat,c.lon,t0):null,lat:c.lat,lon:c.lon,f:f}); return f; });
  return p.then(wxCheck).catch(function(){}).then(function(){ wxBusy=false; });
}
function wxCheck(f){
  if(!f||!f.days||!f.nowLocal) return;
  var nowH=f.nowLocal.slice(0,13), hrs=[]; f.days.forEach(function(d){ (d.hours||[]).forEach(function(x){ if(x.t&&x.t.slice(0,13)>nowH) hrs.push(x); }); });
  var next=hrs.slice(0,4), sent=ls.get('alkyon-wxa-sent',{})||{}, now=Date.now();
  function once(k,gap){ if(sent[k]&&now-sent[k]<gap) return false; sent[k]=now; ls.set('alkyon-wxa-sent',sent); return true; }
  var mxW=0, mxG=0, mxV=0, at='', cur=null; (f.days[0].hours||[]).forEach(function(x){ if(x.t&&x.t.slice(0,13)===nowH) cur=x; });
  next.forEach(function(x){ if((x.wind||0)>mxW){ mxW=x.wind; at=x.t.slice(11,16); } mxG=Math.max(mxG,x.gust||0); mxV=Math.max(mxV,seaW(x)); });
  /* m-notif-ux1: κάθε ώρα κρίνεται με τα όρια ΤΗΣ (έξοδος / γενικά, και νύχτας αν είναι ανοιχτά)· πριν: μόνο τα γενικά, για όλες τις ώρες */
  var WL=wxLims(), dmap={}; f.days.forEach(function(d9){ if(d9&&d9.date) dmap[d9.date]=d9; });
  function LH(x){ var d9=dmap[x.t.slice(0,10)], m9=+x.t.slice(11,13)*60+30; return (WL.night&&d9&&d9.rise!=null&&d9.set!=null&&(m9<d9.rise||m9>d9.set))?WL.night:WL.day; }
  var bad=false, over=false, top=null; next.forEach(function(x){ var L=LH(x), w=x.wind||0, g=x.gust||0, v=seaW(x);
    if(w>=L.wind+8||g>=L.gust+6||v>=L.wave*2) bad=true; if(w>L.wind||v>L.wave||g>L.gust) over=true;
    [[v/(L.wave||1),T('Κύμα έως ','Waves up to ')+(U?U.wave(v):v+' m')],[w/(L.wind||1),T('Άνεμος έως ','Wind up to ')+(U?U.wind(w):Math.round(w)+' kn')],[g/(L.gust||1),T('Ριπές έως ','Gusts up to ')+(U?U.wind(g):Math.round(g)+' kn')]].forEach(function(r){ if(!top||r[0]>top[0]) top=[r[0],r[1],x.t.slice(11,16),x]; }); });
  var rising=(cur&&cur.wind!=null&&mxW-cur.wind>=7), warn=!bad&&(over||rising), anc=!!ls.get('alkyon-anchor',null);
  /* fix-1214 3 (Dinos 14/12): ο τίτλος λέει ΤΙ πέρασε το όριο (π.χ. «Κύμα έως 1,5 m γύρω στις 15:00»), όχι γενικό «Δυνατός καιρός» με άνεμο 3 Bft */
  var useRise=rising&&(!top||top[0]<=1), hx=(!useRise&&top)?top[3]:null;
  function why(){ var r=useRise?[0,T('Ο άνεμος δυναμώνει: ','Wind picking up: ')+(U?U.wind(mxW):Math.round(mxW)+' kn'),at]:(top||[0,'','']);
    return '⚠ '+r[1]+(r[2]?' '+T('γύρω στις ','around ')+r[2]:''); }
  /* m-notif-ux1 (έλεγχος ChatGPT / agent): το σώμα λέει τις τιμές ΤΗΣ ΙΔΙΑΣ ώρας με τον τίτλο· χωρίς «ασφαλ…» (κανόνας Dinos)· λέει ποια όρια μέτρησαν */
  var bw=hx?(hx.wind||0):mxW, bv=hx?seaW(hx):mxV, bt=hx?hx.t.slice(11,16):at;
  var txt=T('Άνεμος ','Wind ')+(U?U.wind(bw):Math.round(bw)+' kn')+(hx&&hx.gust?', '+T('ριπές ','gusts ')+(U?U.wind(hx.gust):Math.round(hx.gust)+' kn'):'')+(bv?', '+T('κύμα ','waves ')+(U?U.wave(bv):bv+' m'):'')+(bt?' '+T('γύρω στις ','around ')+bt:'');
  var ngtTop=!!(hx&&WL.night&&LH(hx)===WL.night);
  var body=txt+'. '+(WL.trip?T('Με τα όρια της εξόδου σου','Using the limits of your trip'):T('Με τα όριά σου για άνεμο και κύμα','Using your wind and wave limits'))+(ngtTop?T(' (νύχτας)',' (night)'):'')+'. '+T('Η απόφαση είναι πάντα δική σου.','The decision is always yours.');
  var sentW=false;
  if(wxOn()){ if(bad&&once('bad',3*3600000)){ if(!(B.stormTrip&&B.stormTrip.join(why()))) notify(why(),body,'alkyon-sea'); sentW=true; }
    else if(warn&&(tripOn()||anc)&&once('warn',3*3600000)){ if(!(B.stormTrip&&B.stormTrip.join(why()))) notify(why(),body,'alkyon-sea'); sentW=true; } }
  /* έλεγχος ChatGPT (P1.2): η «καλή ώρα» έχει δική της ετικέτα (δεν πατά την προειδοποίηση στο κινητό), δεν φεύγει στην ίδια εκτέλεση με προειδοποίηση ούτε όταν οι επόμενες ώρες περνούν όρια,
     και το διάστημά της ελέγχεται με τα όρια που ισχύουν (έξοδος / νύχτα)· το once() καταναλώνεται μόνο όταν όντως φεύγει */
  function winOk(d){ var hs=(d.hours||[]).filter(function(x){ return x&&x.t&&x.hr>=d.win.s&&x.hr<=d.win.e; }); return hs.length>0&&hs.every(function(x){ var L=LH(x); return (x.wind||0)<=L.wind&&(x.gust||0)<=L.gust&&seaW(x)<=L.wave; }); }
  var d0=f.days[0]; if(winOn()&&!sentW&&!(B.stormTrip&&B.stormTrip.ahead())&&!bad&&!over&&d0&&d0.win&&d0.safe&&winOk(d0)){ var m=parseInt(f.nowLocal.slice(11,13),10)*60+parseInt(f.nowLocal.slice(14,16)||'0',10), until=d0.win.s*60-m;
    if(until>=20&&until<=75&&once('win'+d0.date,20*3600000)) notify(T('Έρχεται καλή ώρα για ψάρεμα','A good fishing window is coming'),T('Ξεκινά σε ~','Starts in ~')+until+T(' λεπτά (',' min (')+B.pad(d0.win.s)+':00–'+B.pad(d0.win.e+1)+':00)','alkyon-win'); }
}
setTimeout(wxTick,9000); setInterval(function(){ if(!document.hidden) wxTick(); },10*60000); document.addEventListener('visibilitychange',function(){ if(!document.hidden) setTimeout(wxTick,1500); });
})();
