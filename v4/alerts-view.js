/* Alkyon 4 · Ειδοποιήσεις (#alerts): καλές μέρες, πίεση, καμπές πίεσης, τοποθεσίες, δοκιμή, ιστορικό.
   Η συνδρομή push ανήκει στον service worker της ρίζας (τον ίδιο με την κλασική), ώστε οι ειδοποιήσεις
   να έρχονται και με κλειστή εφαρμογή. Ίδιες ρυθμίσεις (alkyon-notify), ίδιος πίνακας (push_subs), ίδιο alkyon-cfg. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, root=null, msg='', hist=null, stEl=null;
var ROOT=new URL('../',location.href).href;
/* 1.2.2: τα «Σημείο χάρτη» (Πρόγνωση εδώ από τον χάρτη) έστελναν ειδοποιήσεις. Μία φορά: κλείνουν οι ειδοποιήσεις τους (ανοίγουν ξανά από εδώ) */
(function(){ try{ if(ls.get('alkyon-mpfix',0)) return; var a=ls.get('alkyon-places',[])||[], ch=false;
  a.forEach(function(p){ if(p&&/^p-?\d+_-?\d+$/.test(String(p.id))&&(p.name==='Σημείο χάρτη'||p.name==='Map point'||p.kind==='fcpoint')&&p.watch!==false){ p.watch=false; p.map=1; ch=true; } });
  if(ch) ls.set('alkyon-places',a); ls.set('alkyon-mpfix',1); }catch(e){} })();
/* 1.10.7: μία φορά: όσα «Σημείο χάρτη / Map point» έχουν ακόμα ειδοποιήσεις (με οποιοδήποτε id) κλείνουν· ανοίγουν ξανά με το 🔔 στις τοποθεσίες */
(function(){ try{ if(ls.get('alkyon-mpfix2',0)) return; var a=ls.get('alkyon-places',[])||[], ch=false;
  a.forEach(function(p){ if(p&&(/^(Σημείο χάρτη|Map point|Σημείο πρόγνωσης|Forecast point|Σημείο|Point)$/.test(String(p.name||'').trim())||p.kind==='fcpoint')&&p.watch!==false){ p.watch=false; ch=true; } });
  if(ch) ls.set('alkyon-places',a); ls.set('alkyon-mpfix2',1); }catch(e){} })();
/* m-crossbar (Dinos 17/12/2026): μία φορά, οι τόποι με το παλιό όνομα «Spot χάρτη» (εκδόσεις πριν την 1.14.17) γίνονται «Σημείο χάρτη»
   (στα αγγλικά φαίνεται «Map point», start-pick.js). Οι ειδοποιήσεις τους δεν αλλάζουν. */
(function(){ try{ if(ls.get('alkyon-mpfix3',0)) return; var a=ls.get('alkyon-places',[])||[], ch=false;
  a.forEach(function(p){ if(p&&/^Spot χάρτη$/i.test(String(p.name||'').trim())){ p.name='Σημείο χάρτη'; ch=true; } });
  if(ch) ls.set('alkyon-places',a); ls.set('alkyon-mpfix3',1); }catch(e){} })();
/* m-good 1.14.287: το όριο «Καλή μέρα» στη νέα κλίμακα του Δείκτη (εκατοστημόρια). Παλιές τιμές (65–85) μετατρέπονται μία φορά, με το ίδιο νόημα. */
function thrOf(v){ var A=window.AlkyonScore; return A&&A.alertThr?A.alertThr(v):(+v||56); }
function nt(){ var o=Object.assign({on:false,threshold:thrOf(),notified:{},server:false,gpsWatch:true,pressure:true,turn:false},ls.get('alkyon-notify',{})); if(o.thrV!==2){ o.threshold=thrOf(o.threshold); o.thrV=2; } /* m-notif-s3a: ρυθμίσεις που γράφτηκαν πριν από αυτή την έκδοση (χωρίς fv) και είχαν ανοιχτές τις ειδοποιήσεις κρατούν τα «Μέτωπα νερού» ανοιχτά· όλοι οι άλλοι ξεκινούν με κλειστά. Δουλεύει και μετά από επαναφορά αντιγράφου. */ if(o.fv!==2){ if(o.on&&o.front===undefined) o.front=true; o.fv=2; } return o; }
function setNt(o){ ls.set('alkyon-notify',o); }
function places(){ var g=B.lastPos(), a=(ls.get('alkyon-places',[])||[]).slice(); if(g) { var q=nt(), G0={id:'gps',name:T('Η θέση μου','My location'),lat:g.lat,lon:g.lon,watch:q.gpsWatch!==false}; if(q.gpsLim&&typeof q.gpsLim==='object') G0.lim=q.gpsLim; /* m-notif-d2c: όρια και για «Η θέση μου» (ρύθμιση συσκευής, μέσα στο alkyon-notify) */ a.unshift(G0); } return a; }
function cfgPlaces(){ return places().map(function(p){ var o={id:p.id,name:p.name,lat:+(+p.lat).toFixed(3),lon:+(+p.lon).toFixed(3),watch:p.watch!==false}, L=plLim(p); if(L&&(L.on!=null||L.off!=null)){ /* m-notif-d2b (Δ): τα όρια ως προς ακτή φεύγουν μόνο μαζί με τον χάρτη τομέων */ var sh=landMask(p); if(sh==null){ delete L.on; delete L.off; } else L.sh=sh; if(sh!=null&&landUnsure(p)) L.su=landUnsure(p); if(!Object.keys(L).length) L=null; } if(p.fw&&p.id!=='gps') o.fw=1; /* m-notif-miss: σημείο γλυκού νερού (κουμπί «Είναι λίμνη ή φράγμα»): δεν ζητείται κύμα */ if(L) o.pl=L; /* m-notif-d1 / m-notif-d2a (Α): όρια ανά τοποθεσία στο p.pl. ΟΧΙ στο p.lim: εκείνο είναι τα γενικά όρια προς τον server (v31z543) και στο Δ1 τα πατούσε. Στο alkyon-places μένουν ως lim. */ return o; }); }
/* m-notif-d1 (Dinos 21/12/2026 14:43, Δ1): «Η καλή μου μέρα». Ρύθμιση συσκευής μέσα στο alkyon-notify (gd)· πάει στον service worker (cfg.gd) και στον server (places[].gd), όπως τα morning / s2d.
   m: 'fish' (προεπιλογή, όπως πριν) | 'sea' | 'both' · hs/he: ώρες που μπορώ (χωρίς αυτές = με φως) · n: ελάχιστες ώρες · wd: μέρες εβδομάδας που μπορώ (χωρίς = όλες) · x: ημερομηνίες που δεν μπορώ.
   Τα όρια ανά τοποθεσία (p.lim) μένουν μέσα στο alkyon-places (συγχρονίζεται). Ο κανόνας είναι στο forecast.js (goodCfg / seaWindow). */
function dKey(t){ var d=new Date(t); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function plLim(p){ var L=p&&p.lim, o={}, ok=false; if(L&&typeof L==='object') ['wind','gust','wave','on','off'].forEach(function(k){ if(typeof L[k]==='number'&&isFinite(L[k])&&L[k]>0){ o[k]=L[k]; ok=true; } }); return ok?o:null; }
/* m-notif-d2b (Dinos 22/12/2026 05:03 «Ναι», Δ): άνεμος ως προς την ακτή. Επιστρέφει αριθμό 16 bit (bit i = τομέας i×22,5°, ο άνεμος ΑΠΟ εκεί έρχεται από στεριά) ή null όταν ο χάρτης ακτής δεν καλύπτει το σημείο ή δεν ξεχωρίζει στεριά από θάλασσα (κανένας ή όλοι οι τομείς). Ο server παίρνει τον αριθμό μαζί με τα όρια (p.pl.sh) και δεν ξέρει τον κανόνα.
   m-notif-d2c (Dinos 22/12/2026 15:26 «Δες και διόρθωσε»): ο πρώτος κανόνας («ενεργό fetch έως 5 km») έβγαζε έναν μόνο τομέα λίγο έξω από την Πάφο, γιατί το ενεργό fetch είναι μέσος όρος σε ±42°. Νέος κανόνας, με ευθείες ακτίνες πάνω στο ίδιο raster (AlkyonExposure.isLand):
   τομέας = «από στεριά» όταν, και στις τρεις ακτίνες (κέντρο, ±LAND_SP°), (α) ΑΠΟ εκεί που φυσά υπάρχει στεριά έως LAND_UP km και (β) ΠΡΟΣ τα εκεί που φυσά η θάλασσα συνεχίζει τουλάχιστον LAND_RAT φορές πιο μακριά και όχι λιγότερο από LAND_DN km (σε απομακρύνει από την ακτή που έχεις πίσω σου, ακόμη κι αν απέναντι υπάρχει άλλη ακτή). Όταν το πετυχαίνουν μία ή δύο ακτίνες, ο τομέας είναι «οριακός» (su). */
/*@@LANDMASK*/
var LAND_UP=25, LAND_RAT=2, LAND_DN=3, LAND_SP=7.5, LAND_CAP=80, LAND_STEP=0.25, LMC={};
function landRay(X,la,lo,brg,max){ var D=Math.PI/180, R=6371.0088, a=la*D, o=lo*D, b=brg*D, n=Math.round(max/LAND_STEP); for(var k=1;k<=n;k++){ var d=k*LAND_STEP/R, a2=Math.asin(Math.sin(a)*Math.cos(d)+Math.cos(a)*Math.sin(d)*Math.cos(b)), o2=o+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(a),Math.cos(d)-Math.sin(a)*Math.sin(a2)), v=X.isLand(a2/D,o2/D); if(v===1) return (k-1)*LAND_STEP; if(v===-1) return max; } return max; }
/* {sh, su}: sh = καθαρά από στεριά (και οι τρεις ακτίνες)· su = οριακοί τομείς (μία ή δύο από τις τρεις ακτίνες), όπου ο server εφαρμόζει το αυστηρότερο από τα δύο όρια (έλεγχος ChatGPT 22/12, P1: «οι αμφίβολοι τομείς να μη μετράνε ως προς στεριά») */
function landCalc(p){ try{ var X=window.AlkyonExposure; if(!X||!X.computeCached||!X.isLand||!p||p.lat==null) return null; var key=(+p.lat).toFixed(3)+','+(+p.lon).toFixed(3); if(LMC[key]!==undefined) return LMC[key];
    var r=X.computeCached(+p.lat,+p.lon), m=0, u=0; if(!r||!r.dirs||r.dirs.length!==16) return (LMC[key]=null);
    for(var i=0;i<16;i++){ var n=0; [-LAND_SP,0,LAND_SP].forEach(function(s){ var up=landRay(X,r.lat,r.lon,(i*22.5+s+360)%360,LAND_CAP), dn=landRay(X,r.lat,r.lon,(i*22.5+180+s+360)%360,LAND_CAP); if(up<=LAND_UP&&dn>=Math.max(LAND_RAT*up,LAND_DN)) n++; }); if(n===3) m|=(1<<i); else if(n>0) u|=(1<<i); }
    return (LMC[key]=(m===65535||(m===0&&u===0))?null:{sh:m,su:u}); /* έλεγχος ChatGPT 22/12 γύρος 2 (P1): μόνο οριακοί τομείς (m=0, u≠0) ΔΕΝ είναι «δεν ξεχωρίζει»· κρατιούνται, για να ισχύει εκεί το αυστηρότερο όριο */ }catch(e){ return null; } }
function landMask(p){ var c=landCalc(p); return c?c.sh:null; }
function landUnsure(p){ var c=landCalc(p); return c?c.su:0; }
/*@@LANDMASKEND*/
function gpsWhen(){ try{ var g=B.lastPos(), t=g&&+g.t; if(!(t>0)) return ''; var d=new Date(t), hm=B.pad(d.getHours())+':'+B.pad(d.getMinutes()); return ' ('+(dKey(t)===dKey(Date.now())?hm:d.getDate()+'/'+(d.getMonth()+1)+' '+hm)+')'; }catch(e){ return ''; } }
function plName(p){ return (p&&p.id!=='gps'&&B.placeName)?(B.placeName(p)||p.name):(p?p.name:''); } /* m-notif-d2c: το όνομα όπως το βλέπεις στη λίστα («Κοντά: Πάφος»), όχι το γενικό «Σημείο πρόγνωσης» */
B.coastMask=landMask; B.coastUnsure=landUnsure; /* m-notif-d2c: για έλεγχο από tests */
function landNames(m){ var X=window.AlkyonExposure, N=X&&X.names?X.names():[], o=[]; /* έλεγχος ChatGPT 22/12 (P1): και οι 16 τομείς, ό,τι ακριβώς χρησιμοποιεί ο server */ for(var i=0;i<16;i++) if((m>>i)&1) o.push(N[i]||String(i*22.5)+'°'); return o; }
function mornV(n){ return n.morning===false?'off':(n.morning===true||n.morning==null)?'eve':n.morning; } /* m-notif-d2a (Β): ίδια τιμή προς service worker και server */
/* m-notif-d2b (Ζ): η ρύθμιση ζει στο alkyon-gd, που συγχρονίζεται με τον λογαριασμό (SETS του store.js, 1.14.358)· το alkyon-notify.gd μένει αντίγραφο για παλιό κώδικα και για πρώτη μεταφορά */
function gdRaw(){ var g=ls.get('alkyon-gd',null); return (g&&typeof g==='object'&&(g.m||g.n))?g:nt().gd; }
function gdCfg(){ var g=gdRaw(), o={m:'fish',n:3}; if(!g||typeof g!=='object') return o; if(typeof g.tb==='boolean') o.tb=g.tb;
  if(g.m==='sea'||g.m==='both') o.m=g.m; if([2,3,4].indexOf(+g.n)>=0) o.n=+g.n;
  if(g.hs!=null&&g.he!=null&&+g.he>+g.hs&&+g.hs>=0&&+g.he<=24){ o.hs=+g.hs; o.he=+g.he; }
  if(Array.isArray(g.wd)&&g.wd.length&&g.wd.length<7) o.wd=g.wd.slice().sort();
  var td=dKey(Date.now()), x=(Array.isArray(g.x)?g.x:[]).filter(function(d){ return typeof d==='string'&&d>=td; }).sort().slice(0,31); if(x.length) o.x=x;
  return o; }
function setGd(patch){ var q=nt(), g=Object.assign({},gdCfg(),patch); Object.keys(g).forEach(function(k){ if(g[k]==null) delete g[k]; }); q.gd=g; setNt(q); ls.set('alkyon-gd',g); return sync(); }
B.goodDayCfg=gdCfg;
function spCfg(){ var n=ls.get('alkyon-advsp',''); if(!n) return null; var e=(window.SPKB||[]).filter(function(k){ return k.n===n; })[0]; return e?{n:e.n,l:e.l,sst:e.sst}:{n:n}; }
function wwCfg(){ var w=ls.get('alkyon-wwatch',null); return w&&w.on?{deg:w.deg||60,kn:w.kn||6,hours:w.hours||6}:null; }
function reg(){ if(!('serviceWorker' in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.getRegistration(ROOT).then(function(r){ return r||navigator.serviceWorker.register('../sw.js',{scope:'../'}).then(function(){ return navigator.serviceWorker.getRegistration(ROOT); }); }).catch(function(){ return null; }); }
function b64u(s){ var p='='.repeat((4-s.length%4)%4), r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from(r,function(c){ return c.charCodeAt(0); }); }
function subId(sub){ return crypto.subtle.digest('SHA-256',new TextEncoder().encode(sub.endpoint)).then(function(buf){ return Array.prototype.map.call(new Uint8Array(buf),function(b){ return ('0'+b.toString(16)).slice(-2); }).join('').slice(0,40); }); }
function vapid(){ if(window.VAPID_PUBLIC) return Promise.resolve(window.VAPID_PUBLIC); return new Promise(function(res){ var s=document.createElement('script'); s.src='../push-config.js'; s.onload=function(){ res(window.VAPID_PUBLIC||null); }; s.onerror=function(){ res(null); }; document.head.appendChild(s); }); }
function getSub(create){ return Promise.all([reg(),vapid()]).then(function(a){ var r=a[0], key=a[1]; if(!r||!r.pushManager||!key) return null;
  return r.pushManager.getSubscription().then(function(sub){ if(sub||!create) return sub; return r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)}); }); }); }
/* m-notif-ux1: οι ρυθμίσεις «Η καλή μου μέρα» όπως ΣΤΕΛΝΟΝΤΑΙ: μαζί και το αν είναι ανοιχτά τα «Αυστηρότερα όρια τη νύχτα» (ns), ώστε ο server να κρίνει τις νυχτερινές ώρες όπως η Πρόγνωση */
function gdSend(){ var g=gdCfg(); try{ if(B.nightStrict&&B.nightStrict()) g.ns=1; }catch(e){} return g; }
var plTok=0, plAll=false, plKeep={}; window.addEventListener('hashchange',function(){ if(location.hash!=='#alerts'){ plAll=false; plKeep={}; } });
window.addEventListener('alkyon-units',function(){ setTimeout(function(){ try{ if(nt().on&&nt().sig!==sig()) sync(); else writeCfg(); }catch(e){} },400); }); /* m-notif-s3a: νέα μονάδα (ή προεπιλογή χώρας) φτάνει αμέσως σε service worker και server */
var limTm=null; window.addEventListener('alkyon-limits',function(){ clearTimeout(limTm); limTm=setTimeout(function(){ try{ if(nt().on&&nt().sig!==sig()) sync(); /* agent (P2): οι γραμμές ορίων και η προεπισκόπηση της σελίδας δείχνουν τα νέα όρια */ if(root&&location.hash==='#alerts'&&!document.querySelector('.sheet.on')) draw(); }catch(e){} },1500); });
/* m-notif-s3a (Dinos 24/12/2026): (α) οι τελικές μονάδες του χρήστη (μαζί με την προεπιλογή χώρας) πάνε στον έλεγχο ειδοποιήσεων, για να γράφονται τα μηνύματα σε αυτές·
   (β) τα «Μέτωπα θερμοκρασίας νερού» είναι κλειστά από προεπιλογή για νέους χρήστες. Όποιος είχε ήδη ανοιχτές τις ειδοποιήσεις τα κρατά ανοιχτά (σημάδι `fv` μέσα στο alkyon-notify, βλ. nt()). */
function unitsCfg(){ try{ var c=window.AlkyonUnits&&window.AlkyonUnits.cfg; return c?{wind:c.wind,wave:c.wave,temp:c.temp}:null; }catch(e){ return null; } }
/* m-notif-closed (Μ4.23 · Dinos 24/12/2026 20:02 «Ναι», Ε4.9): στόχος κλειστός ή απαγορευμένος για ερασιτέχνες σε κάποια ανοιχτή τοποθεσία μου (Κύπρος / Ελλάδα) →
   δεν στέλνεται «καλή μέρα» ψαρέματος γι' αυτόν· η σελίδα το γράφει, με «Αλλαγή στόχου» και «Γιατί;». Ο κανόνας είναι του forecast.js (AlkClosed), ίδιος με τον server. */
function closedNote(){ try{ var sp=spCfg(), AC=window.AlkClosed; if(!sp||!AC||!AC.kind) return null; var d0=new Date(), iso=function(x){ return x.getFullYear()+'-'+B.pad(x.getMonth()+1)+'-'+B.pad(x.getDate()); };
    /* έλεγχος agent (P2): οι ειδοποιήσεις κοιτούν 7 μέρες μπροστά, άρα και η σημείωση (από τις 25/12 κόβονται ήδη οι μέρες από 1/1) */
    var ps=cfgPlaces().filter(function(p){ return p&&p.watch!==false&&p.lat!=null; }), k=null, y=d0.getFullYear();
    for(var j=0;j<8&&k!=='season';j++){ var dj=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+j), td=iso(dj); ps.forEach(function(p){ var x=AC.kind(sp,+p.lat,+p.lon,td); if(x&&k!=='season'){ k=x; y=dj.getFullYear(); } }); if(k==='ban') break; }
    if(!k) return null;
    var e=(window.SPKB||[]).filter(function(q){ return q.n===sp.n; })[0], EN={'Ξιφίας':'Swordfish','Τόνος':'Bluefin tuna'}, nm=T(sp.n,k==='season'?'Mahi-mahi':((e&&(e.en||e.e))||EN[sp.n]||sp.l||sp.n)) /* ίδιο αγγλικό όνομα με τη σελίδα Πρόγνωση */;
    var tx=k==='season'?T(nm+': κλειστός για ερασιτέχνες έως και 14/8'+(y>2026?' (με τον κανόνα του 2026)':'')+'. Ως τότε δεν στέλνουμε ειδοποιήσεις «καλή μέρα» γι\' αυτό το είδος.',nm+': recreational fishing closed through 14 Aug'+(y>2026?' (under the 2026 rule)':'')+'. Good-day alerts for this species are paused until then.')
      :T(nm+': απαγορεύεται για ερασιτέχνες εδώ. Δεν στέλνουμε ειδοποιήσεις «καλή μέρα» γι\' αυτό το είδος.',nm+': not allowed for recreational fishing here. Good-day alerts for this species are paused.');
    var why=T('Με βάση τους κανόνες αλιείας για Κύπρο και Ελλάδα, όπως τους γνωρίζουμε.','Based on the fishing rules for Cyprus and Greece, as we know them.')+(k==='season'&&y>2026?T(' Για το '+y+' δεν έχει δημοσιευτεί ακόμη κανόνας· μέχρι να βγει, εφαρμόζουμε τον περσινό.',' No '+y+' rule is published yet; until one is, we apply last year\'s.'):'')+T(' Η πληροφορία είναι ενημερωτική· επιβεβαίωσε με την αρμόδια αρχή αλιείας. Οι ειδοποιήσεις «Καλή θάλασσα» και οι προειδοποιήσεις καιρού μένουν ανοιχτές.',' For information only; confirm with your fisheries authority. Good sea alerts and weather warnings stay on.');
    var det=h('details',{class:'alclw'},h('summary',{text:T('Γιατί;','Why?')}),h('p',{text:why}));
    var bt=h('button',{class:'btn',type:'button',text:T('Αλλαγή στόχου','Change target')}); bt.addEventListener('click',function(){ location.hash='#forecast'; });
    return h('div',{class:'alblk alclosed','data-k':k,role:'note'},h('p',{text:tx}),h('div',{class:'acts'},bt),det); }catch(e){ return null; } }
/* m-notif-miss (Dinos 27/12/2026 09:26 «Ναι», Ε4.17): σημείωση ανά τοποθεσία όταν λείπει το κύμα, οι ριπές ή η πρόγνωση καταιγίδας σε ΟΛΕΣ τις ώρες μέρας (06–19) των επόμενων 2 ημερών.
   Ο κανόνας των ειδοποιήσεων είναι στο forecast.js (checkPlaces · unkOf)· εδώ γράφεται ξανά μόνο για την οθόνη, τίποτα νέο στο PF. Ως 4 τοποθεσίες, με την πρόγνωση της προεπισκόπησης (pvFc, μνήμη 10′).
   Κουμπί «Είναι λίμνη ή φράγμα» ΜΟΝΟ όταν λείπει μόνο το κύμα και σε όλες τις μέρες (μάλλον το σημείο, όχι βλάβη)· το σημάδι fw μπαίνει μόνο από τον χρήστη και αναιρείται με «Είναι θάλασσα». */
function missOf(fc,fw){ var ok=function(v){ return typeof v==='number'&&isFinite(v); }, nD=String(fc.nowLocal||'').slice(0,10), hs=[];
  (fc.days||[]).filter(function(d){ return d.date>=nD; }).slice(0,2).forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q&&q.hr>=6&&q.hr<=19) hs.push(q); }); }); if(!hs.length) return null;
  var all=function(k){ return hs.every(function(q){ return !ok(q[k]); }); }, m=[]; if(!fw&&all('wave')) m.push('wave'); if(all('gust')) m.push('gust'); if(all('code')) m.push('code'); if(!m.length) return null;
  return {m:m,spot:m.length===1&&m[0]==='wave'&&(fc.days||[]).every(function(d){ return (d.hours||[]).every(function(q){ return !ok(q.wave); }); })}; }
function missTxt(m){ var L=[]; if(m.indexOf('wave')>=0) L.push(T('κύματος','wave')); if(m.indexOf('gust')>=0) L.push(T('ριπών','gust')); var st=m.indexOf('code')>=0, a='';
  if(L.length) a=EN?(L.join(' and ')+' data '+(L.length>1?'are':'is')+' missing here'):('λείπει η πρόγνωση '+L.join(' και ')+' εδώ'); /* έλεγχος ψαρά: «η πρόγνωση κύματος», όχι «το κύμα» (διαβάζεται ως μπουνάτσα) */
  if(st) a+=(a?T(', και ',', and '):'')+T('δεν ξέρουμε εδώ αν θα έχει καταιγίδα','we can’t tell here if a storm is coming'); return a+'.'; }
function setFw(id,on){ var a=ls.get('alkyon-places',[])||[]; a.forEach(function(x){ if(x&&x.id===id){ if(on) x.fw=1; else delete x.fw; } }); ls.set('alkyon-places',a); PV={}; }
function missNote(){ try{ if(!window.PF||!PF.getForecast) return null; var ps=cfgPlaces().filter(function(p){ return p&&p.watch!==false&&p.lat!=null; }); if(!ps.length) return null;
    var box=h('div',{class:'alblk almiss',role:'note',hidden:true}), fwRows=ps.filter(function(p){ return p.fw; });
    var paint=function(rows){ var kids=[]; rows.forEach(function(r){ kids.push(h('p',{class:'almissl','data-id':r.p.id},h('b',{text:plName(r.p)+': '}),missTxt(r.x.m)));
          /* έλεγχος ψαρά / ασφάλειας: πρώτα η συνέπεια, μετά τι να κάνεις· το κουμπί γράφει τι κλείνει */
          kids.push(h('p',{class:'almissn',text:T('Όσο λείπει, δεν στέλνουμε τις ειδοποιήσεις «καλή μέρα για ψάρεμα» και «καλή θάλασσα» γι\' αυτή την τοποθεσία. Θα ξαναρχίσουν μόνες τους όταν έρθει.','While it is missing, we don’t send “good day for fishing” or “good sea” alerts for this place. They resume on their own when it is back.')}));
          if(r.x.spot){ kids.push(h('p',{class:'almissn',text:T('Αν το σημείο είναι σε στεριά ή μέσα σε λιμάνι, μετακίνησέ το προς τη θάλασσα.','If the spot is on land or inside a harbour, move it out to sea.')}));
            if(r.p.id!=='gps'){ var bt=h('button',{class:'btn',type:'button',text:T('Είναι λίμνη ή φράγμα','It is a lake or reservoir')}); bt.addEventListener('click',function(){ setFw(r.p.id,true); draw(); try{ if(nt().on&&nt().sig!==sig()) sync(); else writeCfg(); }catch(e){} });
              kids.push(h('div',{class:'acts'},bt),h('p',{class:'almissn almissw',text:T('Με αυτό δεν θα ελέγχουμε πια κύμα σε αυτή την τοποθεσία. Μην το πατήσεις για σημείο στη θάλασσα.','With this we will no longer check waves for this place. Don’t use it for a spot at sea.')})); } } });
      fwRows.forEach(function(p){ var bt=h('button',{class:'btn',type:'button',text:T('Είναι θάλασσα','It is the sea')}); bt.addEventListener('click',function(){ setFw(p.id,false); draw(); try{ if(nt().on&&nt().sig!==sig()) sync(); else writeCfg(); }catch(e){} });
        kids.push(h('p',{class:'almissl','data-fw':p.id},h('b',{text:plName(p)+': '}),T('σημειωμένο ως λίμνη ή φράγμα· δεν ζητάμε κύμα.','marked as a lake or reservoir; waves are not required.')),h('div',{class:'acts'},bt)); });
      box.replaceChildren.apply(box,kids); box.hidden=!kids.length; };
    paint([]); Promise.all(ps.slice(0,4).map(function(p){ return pvFc(p).then(function(r){ var x=r&&r.fc?missOf(r.fc,B.prof()==='lake'||!!p.fw):null; return x?{p:p,x:x}:null; },function(){ return null; }); })).then(function(a){ paint(a.filter(Boolean)); });
    return box; }catch(e){ return null; } }
function nightOn(n){ n=n||nt(); return n.quiet!==false&&n.night===true; }
function frontOn(n){ return (n||nt()).front===true; }
function writeCfg(){ var n=nt(), cfg={limits:(function(){ var L0=ls.get('alkyon-limits',null); try{ if(L0&&B.vessels&&B.vessels.blobLimits) L0=B.vessels.blobLimits(L0); }catch(e){} return L0; })()||undefined,sp:spCfg(),prof:B.prof(),lang:B.LANG,on:n.on,threshold:n.threshold,gd:gdSend(),morning:mornV(n),pressure:n.pressure!==false,turn:!!n.turn,s2d:n.s2d===true,wind:wwCfg(),notified:n.notified,server:!!n.server,quiet:n.quiet!==false,night:nightOn(n),front:frontOn(n)&&B.prof()!=='lake',units:unitsCfg()||undefined,plans:B.plans?(B.plans.pub?B.plans.pub():B.plans.list()):[],places:cfgPlaces(),pf:ls.get('alkyon-v4-pf','all'),tiles:B.tileTpl||null};
  return caches.open('alkyon-cfg').then(function(c){ return c.put(new URL('__cfg',ROOT).href,new Response(JSON.stringify(cfg))); }).catch(function(){}); }
/* m-push-out: pushOutG = γενιά (αλλάζει σε αποσύνδεση και σε σύνδεση)· όσο γίνεται αποσύνδεση δεν γράφεται τίποτα· η τελευταία εγγραφή που τρέχει τελειώνει πριν από το σβήσιμο */
var pushOutG=0, pushLeaving=false, pushRuns=[], pushAct=0;
/* σημάδι «η συνδρομή μπορεί να ανήκει ακόμη σε άλλον»: μένει ώσπου να πετύχει καθαρό σβήσιμο ή εγγραφή για τον τωρινό λογαριασμό. Όσο υπάρχει, κάθε αποτυχία ακυρώνει τη συνδρομή και η ακύρωση ξαναδοκιμάζεται στο άνοιγμα και με το σήμα */
function pushRv(v){ try{ if(v===undefined) return localStorage.getItem('alkyon-push-revoke')==='1'; if(v) localStorage.setItem('alkyon-push-revoke','1'); else localStorage.removeItem('alkyon-push-revoke'); }catch(e){} return false; }
/* μία εγγραφή τη φορά: αλλιώς μια αποτυχία ακύρωνε τη συνδρομή που μια άλλη, πιο αργή, μόλις είχε γράψει, και ο χρήστης έχανε σιωπηλά τις δικές του υπενθυμίσεις */
function pushServer(){ if(pushLeaving) return Promise.resolve(false); var g=pushOutG, last=pushRuns[pushRuns.length-1], u=(B.cloud&&B.cloud.session()||{}).uid||'';
  var p=(last?pushMax(last,20000,false):Promise.resolve()).then(function(){ if(pushLeaving||g!==pushOutG) return false; pushAct++; var end=function(){ pushAct--; }, w=pushOne(g,u); w.then(end,end); return w; });
  pushRuns.push(p); var out=function(){ var k=pushRuns.indexOf(p); if(k>=0) pushRuns.splice(k,1); }; p.then(out,out); return p; }
function pushOne(g,u){ var ok=function(y){ if(y&&g===pushOutG){ pushRv(0); try{ localStorage.setItem('alkyon-push-uid',u); }catch(e){} } return y; }, no=function(){ return g===pushOutG&&pushRv()&&pushAct<2?pushKill().then(function(){ return false; }):false; };
  return pushWrite(u).then(ok,function(e){ if(g!==pushOutG) return false; if(!pushForeign(e)) return no();
    /* η συνδρομή ανήκει ακόμη σε άλλον λογαριασμό (παλιά αποσύνδεση ή σύνδεση που έληξε): ακυρώνεται, για να μην έρχονται εδώ τα μηνύματά του, και γίνεται μία νέα.
       Αν το κινητό δώσει πάλι την ίδια διεύθυνση, ακυρώνεται ξανά */
    pushRv(1); return pushKill().then(function(){ return g===pushOutG?pushWrite(u):false; }).then(ok,no); }); }
function pushForeign(e){ return /row-level security/i.test(String(e&&e.message||e)); }
function pushKill(){ return getSub(false).then(function(sub){ return sub?sub.unsubscribe():true; }).catch(function(){ return false; }); }
function pushMax(p,ms,v){ return Promise.race([Promise.resolve(p).catch(function(){ return v; }),new Promise(function(res){ setTimeout(function(){ res(v); },ms); })]); }
/* m14: η εγγραφή είναι του λογαριασμού u από την αρχή ως το τέλος· άλλαξε ενώ περίμενε τη συνδρομή → δεν φτιάχνεται και δεν στέλνεται τίποτα (ρυθμίσεις και τοποθεσίες διαβάζονται μετά την αναμονή) */
function pushWrite(u){ var cl=B.cloud&&B.cloud.session()?B.cloud:null; if(!cl) return Promise.resolve(false); var g=pushOutG, me=function(){ return (B.cloud.session()||{}).uid; }; if(u===undefined) u=me(); var on=function(){ return g===pushOutG&&me()===u; }; if(!on()) return Promise.resolve(false);
  var mixd=function(){ var o=cl.owner&&cl.owner(); return !!(o&&o.uid===u&&cl.mine&&!cl.mine(u)); };   /* γύρισε ο ιδιοκτήτης αλλά έμειναν εδώ όσα έγραψε άλλος: η εγγραφή του στον server μένει όπως είναι, ξαναγράφεται μετά τον πρώτο συγχρονισμό */
  return getSub(true).then(function(sub){ if(!sub||!on()) return false; return subId(sub).then(function(id){ if(!on()||mixd()) return false; var n=nt();
    var body={id:id,sub:sub.toJSON(),places:(cl.mine&&!cl.mine(u)?[]:cfgPlaces()) /* m14 (Μ13.43): τοποθεσίες του προηγούμενου λογαριασμού δεν γράφονται στον τωρινό· μετά τον πρώτο συγχρονισμό ξαναγράφεται με τις δικές του */.map(function(p){ p.lang=B.LANG; try{ p.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||undefined; }catch(e){} /* 1.14.118: ζώνη ώρας της συσκευής για τις ώρες του server (ησυχία, πρωί/βράδυ, σύνοψη) */ p.gd=gdSend(); /* m-notif-d1 · m-notif-ux1: + ns */ p.quiet=n.quiet===false?'off':'on'; p.night=nightOn(n)?'on':'off'; /* m-notif-s3b */ p.s2d=n.s2d===true&&!!n.turn?'on':'off'; /* s2-optin */ p.morning=mornV(n); p.front=(frontOn(n)&&(B.profBase||B.prof)()!=='lake')?'on':'off'; var uu=unitsCfg(); if(uu) p.u=uu; /* m-notif-s3a */ p.prof=B.prof(); /* 1.14.87 (P1.3a): το προφίλ ψαρέματος, ώστε ο server να βγάζει τον ίδιο βαθμό με την εφαρμογή */ p.comm=n.comm===false?'off':n.comm==='follow'?'follow':'on'; if(p.comm==='follow') p.follow=(B.commFollows?B.commFollows():(function(){ var a=ls.get('alkyon-comm-follow',[]); return Array.isArray(a)?a.map(function(x){ return x&&x.u; }).filter(Boolean):[]; })()).slice(0,200); p.commre=n.commre===false?'off':'on'; var wk=wspKeys(n); if(wk.length) p.wsp=wk; /* 1.9.25 */ p.squid=n.squid===true?'on':'off'; /* 1.9.44 */ var sc=spCfg(); if(sc) p.sp=sc; /* v31z543: όρια και λιμάνι για ειδοποιήσεις κατά την έξοδο με κλειστό κινητό */ var lm=ls.get('alkyon-limits',null); if(lm) p.lim=lm; if(B.plans) p.plans=(B.plans.pub?B.plans.pub():B.plans.list()); try{ var sm=B.smart&&B.smart.state(); if(sm&&sm.home) p.home={lat:+(+sm.home.lat).toFixed(4),lon:+(+sm.home.lon).toFixed(4),name:sm.home.name||'',kn:sm.cruise||15}; }catch(e){} return p; }),threshold:n.threshold,checked_at:null,updated_at:new Date().toISOString()}, H={Prefer:'resolution=merge-duplicates,return=minimal'};
    return cl.rest('push_subs',{method:'POST',as:u,headers:H,body:JSON.stringify(Object.assign({pressure:n.pressure!==false,wind:wwCfg(),turn:!!n.turn},body))})
      .catch(function(){ return cl.rest('push_subs',{method:'POST',as:u,headers:H,body:JSON.stringify(Object.assign({pressure:n.pressure!==false},body))}); })
      .catch(function(){ return cl.rest('push_subs',{method:'POST',as:u,headers:H,body:JSON.stringify(body)}); }).then(function(){ return true; }); }); }); }
/* 1.9.64: «Ειδοποίησέ με όταν κάποιος πιάσει…»: λίστα ειδών → κλειδιά για τον server (λατινικό + ελληνικό + αγγλικό + ψευδώνυμα, πεζά) */
function wspKeys(n){ var K=window.SPKB||[], out=[]; (Array.isArray(n.wsp)?n.wsp:[]).forEach(function(x){ var e=x&&x.l?K.filter(function(k){ return k.l===x.l; })[0]:null;
  (e?[e.l,e.n,e.en].concat(e.a||[]):[x&&x.n]).forEach(function(v){ v=String(v||'').trim().toLowerCase(); if(v&&out.indexOf(v)<0) out.push(v); }); }); return out.slice(0,120); }
B.wspKeys=wspKeys;
B.pushSync=function(){ var n=nt(); writeCfg(); return n.on?pushServer():Promise.resolve(false); };
/* 1.0.0: νέα διεύθυνση (/Alkyon) → νέα συνδρομή push, μία φορά. Η άδεια ειδοποιήσεων μένει (ίδιος τόπος dinospapani.github.io). */
setTimeout(function(){ try{ if(ls.get('alkyon-moved-push',0)) return; var n=nt(); writeCfg(); if(!n.on||!('Notification' in window)||Notification.permission!=='granted') return; periodic(true); pushServer().then(function(ok){ if(ok){ ls.set('alkyon-moved-push',Date.now()); var q=nt(); q.server=true; setNt(q); } }); }catch(e){} },6000);
/* 1.9.52: αυτόματη επανασύνδεση ειδοποιήσεων (το πολύ κάθε 6 ώρες, όταν ανοίγεις την εφαρμογή). Αν ο πάροχος push (Apple/Google) είπε στον server ότι
   η συνδρομή έληξε, ο server τη σβήνει και το κινητό έπαυε να παίρνει ειδοποιήσεις χωρίς να το ξέρει κανείς. Τώρα το κινητό το βλέπει και κάνει νέα συνδρομή. */
function psH(){ return pushServer().then(function(ok){ if(ok) ls.set('alkyon-push-heal',Date.now()); else try{ localStorage.removeItem('alkyon-push-heal'); }catch(e){} /* m-push-out: το σημάδι των 6 ωρών μπαίνει μόνο με επιτυχία */ var q=nt(); q.server=!!ok; setNt(q); return ok; }); }
function pushHeal(force){ try{ var n=nt(); if(!n.on||!('Notification' in window)||Notification.permission!=='granted') return Promise.resolve('off'); var cl=B.cloud&&B.cloud.session()?B.cloud:null; if(!cl) return Promise.resolve('nologin');
  if(!force&&Date.now()-(ls.get('alkyon-push-heal',0)||0)<6*3600000) return Promise.resolve('recent');
  return getSub(false).then(function(sub){ if(!sub) return psH().then(function(){ return 'new'; });
    return subId(sub).then(function(id){ return cl.rest('push_subs?id=eq.'+id+'&select=id').then(function(r){ return r.ok===false?null:r.json(); }).then(function(rows){
      if(Array.isArray(rows)&&rows.length===0) return sub.unsubscribe().catch(function(){}).then(function(){ return psH(); }).then(function(){ return 'renewed'; });
      return psH().then(function(){ return 'ok'; }); }); }); }).catch(function(){ try{ localStorage.removeItem('alkyon-push-heal'); }catch(e){} return pushRv()&&!pushRuns.length?pushKill().then(function(){ return 'err'; }):'err'; }); }catch(e){ return Promise.resolve('err'); } }
B.pushHeal=pushHeal; setTimeout(function(){ pushRetry(); },6000);
/* m-push-out (26/12/2026, απόρρητο και ασφάλεια σε κοινό κινητό): η συνδρομή push έμενε στον λογαριασμό που βγήκε. Τα μηνύματά του έρχονταν στον επόμενο, και ο επόμενος δεν έπαιρνε τα δικά του
   (και τις υπενθυμίσεις επιστροφής), γιατί η ίδια συνδρομή ανήκε σε άλλον. Τώρα: στην αποσύνδεση σβήνεται από τον λογαριασμό· αν δεν γίνεται (χωρίς σήμα), ακυρώνεται η ίδια η συνδρομή του κινητού.
   Στην επόμενη σύνδεση γράφεται για τον νέο λογαριασμό αμέσως. Ο διακόπτης «Ειδοποιήσεις» του κινητού δεν αλλάζει. Συνεδρία που απλώς έληξε δεν σβήνει τίποτα. */
B.pushDrop=function(){ if(B.pushKeep==='end'&&!(B.tripEndPending&&B.tripEndPending())) B.pushKeep=false; /* το τέλος έφτασε στο μεταξύ */ if(B.pushKeep) return Promise.resolve(false);
  pushLeaving=true; pushRv(1); var g=++pushOutG, cl=B.cloud&&B.cloud.session()?B.cloud:null, u0=cl?cl.session().uid:'';
  return pushMax(Promise.all(pushRuns.slice()),1500).then(function(){ return pushMax(getSub(false),1500,false); }).then(function(sub){ if(g!==pushOutG) return false; if(!sub){ if(sub===null&&!pushRuns.length) pushRv(0); return false; }
      var del=cl?subId(sub).then(function(id){ return cl.rest('push_subs?id=eq.'+id,{method:'DELETE',as:u0}); }).then(function(){ return true; }):false;
      return pushMax(del,2500,false).then(function(ok){ if(g!==pushOutG) return ok; if(ok&&!pushRuns.length){ pushRv(0); return true; } return pushMax(sub.unsubscribe(),1500,false); }); })
    .then(function(ok){ try{ localStorage.removeItem('alkyon-push-heal'); }catch(e){} return ok; }).catch(function(){ return false; }); };
/* ακύρωση που δεν ολοκληρώθηκε στην αποσύνδεση (αργό κινητό, χωρίς σήμα): ξανά στο άνοιγμα και με το σήμα, και χωρίς σύνδεση */
function pushRetry(){ if(pushRv()&&!(B.cloud&&B.cloud.session())) return pushKill(); return pushHeal(false); }
var pushU=(B.cloud&&B.cloud.session()||{}).uid||'', pushSynced=true;
if(B.on){ B.on('store',function(k){ if(k!=='alkyon-sess') return; var s=B.cloud&&B.cloud.session(), u=(s&&s.uid)||''; if(!u){ pushU=''; B.pushKeep=false; pushLeaving=false; pushOutG++; return; } if(u===pushU) return; pushU=u; pushLeaving=false; pushOutG++; pushSynced=false; if(localStorage.getItem('alkyon-push-uid')!==u) pushRv(1); /* ο ίδιος που ξαναμπαίνει δεν χάνει τη συνδρομή του με μια κακή στιγμή σήματος */ pushHeal(true); });
  /* μετά τον πρώτο συγχρονισμό του νέου λογαριασμού οι τοποθεσίες και τα όρια είναι τα δικά του: ξαναγράφονται */
  B.on('sync',function(st){ if(pushSynced||!pushU||!st||!st.t||st.err||st.ask||/^(Συγχρονισμός…|Syncing…)$/.test(st.msg||'')) return; pushSynced=true; try{ writeCfg(); }catch(e){} /* m14: και ο έλεγχος στο παρασκήνιο παύει να ξέρει τις τοποθεσίες του προηγούμενου */ if(nt().on) psH(); }); }
if(window.addEventListener) window.addEventListener('online',pushRetry);
function dropServer(){ var cl=B.cloud&&B.cloud.session()?B.cloud:null; if(!cl) return Promise.resolve();
  return getSub(false).then(function(sub){ if(!sub) return; return subId(sub).then(function(id){ return cl.rest('push_subs?id=eq.'+id,{method:'DELETE'}); }); }).catch(function(){}); }
/* alerts-status (1.14.179, Dinos 7/12 07:26 «το κείμενο αλλάζει και η οθόνη ανεβοκατεβαίνει»): σε κάθε ρύθμιση το κείμενο γινόταν «Ενημέρωση…» (1 γραμμή)
   και μετά ξανά το μεγάλο (2 γραμμές), με ολόκληρη τη σελίδα να ξαναχτίζεται δύο φορές → η κάρτα άλλαζε ύψος. Τώρα το κείμενο μένει ίδιο (μόνο ένα μικρό ⟳, κλάση busy)
   και αλλάζει ΜΟΝΟ η γραμμή κατάστασης, μόνο αν αλλάξει το κείμενο. Ολόκληρη σελίδα μόνο αν η γραμμή δεν είναι στην οθόνη (π.χ. πρώτο άναμμα). */
/* alerts-status: ίδιο κείμενο στο άνοιγμα της σελίδας και μετά από κάθε ενημέρωση (πριν: «Ενεργό, και με κλειστή εφαρμογή» στο άνοιγμα → μεγάλο κείμενο μετά την πρώτη αλλαγή) */
function stText(on,server){ if(!on) return T('Καλές μέρες, απότομες αλλαγές πίεσης και καμπές. Όταν είναι κλειστό, δεν στέλνεται καμία.','Good days, sharp pressure changes and turning points. When off, none are sent.');
  return server?T('Ενεργό. Ο server ελέγχει την πρόγνωση περίπου κάθε 3 ώρες και σου στέλνει ειδοποίηση ακόμα και με κλειστή εφαρμογή.','On. The server checks the forecast about every 3 hours and notifies you even with the app closed.')
    :(B.cloud&&B.cloud.session()?T('Ενεργό μόνο όταν ανοίγεις την εφαρμογή. Ο server δεν δέχτηκε τη συνδρομή.','On only when you open the app. The server did not accept the subscription.'):T('Ενεργό μόνο όταν ανοίγεις την εφαρμογή. Συνδέσου για ειδοποιήσεις με κλειστή εφαρμογή.','On only when you open the app. Sign in for alerts with the app closed.')); }
function stSet(t,busy){ if(stEl&&stEl.isConnected){ if(t&&stEl.textContent!==t) stEl.textContent=t; stEl.classList.toggle('busy',!!busy); return true; } return false; }
function sync(){ var n=nt(); if(!n.on){ return writeCfg(); } if(!stSet(null,true)){ msg=T('Ενημέρωση…','Updating…'); draw(); }
  return pushServer().then(function(ok){ var q=nt(); q.server=ok; q.sig=sig(); setNt(q); return writeCfg().then(function(){ msg=stText(true,ok); if(!stSet(msg,false)) draw(); }); }); }

/* m-notif-d1: κάρτα «Η καλή μου μέρα» και «Όρια» ανά τοποθεσία */
function limTxt(L){ var U=window.AlkyonUnits; return T('άνεμος ','wind ')+(U&&U.wind?U.wind(L.wind):Math.round(L.wind)+' kn')+' · '+T('ριπές ','gusts ')+(U&&U.wind?U.wind(L.gust):Math.round(L.gust)+' kn')+' · '+T('κύμα ','waves ')+(U&&U.wave?U.wave(L.wave):B.num(L.wave,1)+' m'); }
/* m-notif-d2a (Dinos 22/12/2026 05:03 «Ναι», Γ): προεπισκόπηση «τις επόμενες 7 μέρες». Ίδιος κανόνας με τις ειδοποιήσεις (PF.seaDays → seaWindow), ίδια όρια (γενικά του ★ + της τοποθεσίας),
   ίδιο φίλτρο συμφωνίας μοντέλων από τη 2η μέρα, και το κύμα του μοντέλου όπως το βλέπει ο server (local:false). Η πρόγνωση κάθε τοποθεσίας κρατιέται 10′, ώστε κάθε αλλαγή ρύθμισης να μη ζητά νέα. */
var PV={}, pvSeq=0;
function pvBase(){ var L0=ls.get('alkyon-limits',null); try{ if(L0&&B.vessels&&B.vessels.blobLimits) L0=B.vessels.blobLimits(L0)||B.vessels.LIMD; /* m-start-noboat: χωρίς δικά του όρια ο server κρίνει με τα αρχικά */ }catch(e){} return Object.assign({},window.PF&&PF.lims?PF.lims():{},L0||{}); }
function pvFc(p){ var lim=Object.assign({},pvBase(),p.pl||{}), sp=spCfg(), k=[p.lat,p.lon,JSON.stringify(lim),B.prof(),sp&&sp.n||''].join('|'), c=PV[k]; if(c&&Date.now()-c.t<10*60e3) return c.p;
  var pr=PF.getForecast(p.lat,p.lon,undefined,{days:7,sp:sp,prof:B.prof(),limits:lim,local:false}).then(function(fc){ return PF.ensSpread(p.lat,p.lon,undefined,7).catch(function(){ return null; }).then(function(E){ return {fc:fc,E:E}; }); }); /* E null = άγνωστη συμφωνία μοντέλων: οι μακρινές μέρες μένουν έξω, όπως στις ειδοποιήσεις */
  PV[k]={t:Date.now(),p:pr}; pr.catch(function(){ delete PV[k]; }); return pr; }
var PV_NEAR_KM=15; function pvKm(a,b){ var R=Math.PI/180, x=(b.lon-a.lon)*R*Math.cos((a.lat+b.lat)/2*R), y=(b.lat-a.lat)*R; return Math.sqrt(x*x+y*y)*6371; }
function pvRun(pv){ var g=gdCfg(), my=++pvSeq; pv.hidden=g.m==='fish'; if(g.m==='fish'||!window.PF||!PF.seaDays) return;
  var head=h('b',{class:'gdmpvh',text:T('Προεπισκόπηση · οι επόμενες 7 μέρες','Preview · the next 7 days')}), pls=cfgPlaces().filter(function(p){ return p.watch!==false&&p.lat!=null; });
  if(!pls.length){ pv.replaceChildren(head,h('small',{class:'gdmpvn',text:T('Άνοιξε τον διακόπτη σε μια τοποθεσία πιο κάτω για να δεις τι θα σου ερχόταν.','Turn on a place below to see what you would get.')})); return; }
  if(!pv.querySelector('.gdmpvl')) pv.replaceChildren(head,h('small',{class:'gdmpvn gdmpvw',text:T('Υπολογίζω…','Working it out…')}));
  var GD=PF.goodCfg({gd:gdSend()}), lake=B.prof()==='lake', WD=EN?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'];
  Promise.all(pls.map(function(p){ return pvFc(p).then(function(r){ return {p:p,r:r}; },function(){ return {p:p,r:null}; }); })).then(function(a){ if(my!==pvSeq) return;
    var rows=[], bad=[], days={};
    a.forEach(function(x,xi){ if(!x.r||!x.r.fc||!x.r.fc.nowLocal){ bad.push(plName(x.p)); return; } var fc=x.r.fc, E=x.r.E, t0=Date.parse(fc.nowLocal.slice(0,10)+'T12:00:00Z'), far=new Date(t0+2*864e5).toISOString().slice(0,10), d3=new Date(t0+3*864e5).toISOString().slice(0,10);
      PF.seaDays(fc,GD,{lake:lake||!!x.p.fw,prof:B.prof(),pl:PF.placeLim(x.p),nl:(GD.ns&&PF.nightLims)?PF.nightLims(Object.assign({},pvBase(),PF.placeLim(x.p)||{})):null,tb:g.tb!=null?g.tb:B.prof()==='spear'}).forEach(function(d){ if(d.date>=far&&(!E||(E[d.date]&&E[d.date].bad))) return; days[d.date]=1; rows.push({date:d.date,place:plName(x.p),lat:+x.p.lat,lon:+x.p.lon,ord:xi,win:d.win,early:d.date>=d3,turb:!!d.turb}); }); });
    /* m-notif-d2c (Dinos 22/12 15:26): η ίδια μέρα για τοποθεσίες κοντά η μία στην άλλη (έως PV_NEAR_KM, όσο και ο server: SEA_NEAR_KM) με τις ίδιες ώρες είναι ΜΙΑ γραμμή, όπως θα ερχόταν ένα μήνυμα· κρατιέται η πρώτη της λίστας σου και γράφει πόσες ακόμη κοντινές ταιριάζουν */
    rows.sort(function(x,y){ return x.date<y.date?-1:x.date>y.date?1:x.ord-y.ord; });
    var kept=[]; rows.forEach(function(r){ var k=null; for(var i=0;i<kept.length&&!k;i++) if(kept[i].date===r.date&&kept[i].win.s===r.win.s&&kept[i].win.e===r.win.e&&pvKm(kept[i],r)<=PV_NEAR_KM) k=kept[i]; /* έλεγχος ChatGPT 22/12 (P1): μόνο με ΙΔΙΕΣ ώρες, αλλιώς η γραμμή θα έδειχνε ώρες που δεν ισχύουν στις άλλες */ if(k){ k.more=(k.more||0)+1; if(r.turb) k.turb=true; } else kept.push(r); }); rows=kept;
    var N=Object.keys(days).length, kids=[head];
    kids.push(h('p',{class:'gdmpvr',text:N?(N===1?T('1 μέρα ταιριάζει στις ρυθμίσεις σου.','1 day matches your settings.'):T(N+' μέρες ταιριάζουν στις ρυθμίσεις σου.',N+' days match your settings.')):(bad.length===a.length?T('Δεν ήρθε πρόγνωση. Δοκίμασε ξανά σε λίγο.','No forecast came through. Try again in a moment.'):T('Καμία μέρα μέσα στα όριά σου με αυτές τις ρυθμίσεις.','No day within your limits with these settings.'))}));
    if(rows.length){ var ul=h('ul',{class:'gdmpvl'}); rows.slice(0,7).forEach(function(r){ var dt=new Date(r.date+'T12:00:00Z');
        ul.append(h('li',null,h('b',{text:WD[dt.getUTCDay()]+' '+dt.getUTCDate()+'/'+(dt.getUTCMonth()+1)}),h('span',{text:B.pad(r.win.s)+':00–'+B.pad((r.win.e+1)%24)+':00'}),h('span',{class:'gdmpvp',text:r.place+(r.more?T(' +'+r.more+(r.more===1?' κοντινή':' κοντινές'),' +'+r.more+' nearby'):'')}),
          /* m-notif-ux2: οι σημειώσεις σε δική τους γραμμή, κάτω από ώρες και τοποθεσία· οι τρεις στήλες ξεκινούν στο ίδιο σημείο σε κάθε γραμμή */
          (r.turb||r.early)?h('small',{class:'gdmpvx',text:[r.turb?T('ίσως θολό νερό','water may be murky'):'',r.early?T('πρώιμη εικόνα','early look'):''].filter(Boolean).join(' · ')}):'')); });
      kids.push(ul); if(rows.length>7) kids.push(h('small',{class:'gdmpvn',text:'+'+(rows.length-7)+T(' ακόμα',' more')})); }
    if(bad.length&&bad.length<a.length) kids.push(h('small',{class:'gdmpvn',text:T('Χωρίς πρόγνωση τώρα: ','No forecast right now: ')+bad.join(', ')}));
    kids.push(h('small',{class:'gdmpvn',text:T('Με τη σημερινή πρόγνωση, που μπορεί να αλλάξει. Η απόφαση να βγεις είναι πάντα δική σου.','From today\'s forecast, which can change. The decision to go out is always yours.')}));
    pv.replaceChildren.apply(pv,kids); }).catch(function(){}); }
/* m-notif-ux3 (Dinos 23/12/2026 16:16 «Ό,τι προτείνεις» στο mockup· κανόνας 18: ψαράς, σχεδίαση, κώδικας, ChatGPT): η σελίδα σε γραμμές που ανοίγουν, ίδιο στοιχείο με την Πρόγνωση (details.card.fold).
   Οι κάρτες μένουν όπως ήταν (section.card με τις κλάσεις, το h2 και το dim τους), απλώς μέσα στη γραμμή. Η εφαρμογή θυμάται ποιες άνοιξες (alkyon-v4-alopen, μόνο σε αυτή τη συσκευή)·
   η μικρή γραμμή κάτω από τον τίτλο διαβάζει μόνο αποθηκευμένες ρυθμίσεις και ξαναγράφεται σε κάθε αλλαγή μέσα στη γραμμή, χωρίς να ξαναχτίζεται η σελίδα. */
var AOK='alkyon-v4-alopen';
function grp(key,title,hintFn,kids,defOpen,one){ kids=(kids||[]).filter(Boolean); if(!kids.length) return null;
  var O=ls.get(AOK,{})||{}, d=h('details',{class:'card fold algrp'+(one?' one':'')}), sm=h('small',{class:'algh'});
  function paint(){ var r=null; try{ r=hintFn?hintFn():null; }catch(e){ r=null; } sm.replaceChildren(); sm.classList.toggle('warn',!!(r&&r.warn)); ((r&&r.t)||[]).forEach(function(t,i,a){ sm.append(h('span',{text:t+(i<a.length-1?' ·':'')}),' '); }); }
  d.dataset.k=key; d.open=O[key]!=null?!!O[key]:!!defOpen;
  d.append(h('summary',null,h('span',{class:'fdt'},h('h2',{class:'algt',text:title}),sm),h('i',{class:'fdo','aria-hidden':'true'})));
  kids.forEach(function(k){ d.append(k); }); paint();
  var live=false; setTimeout(function(){ live=true; },0); d.addEventListener('toggle',function(){ if(!live) return; var o=ls.get(AOK,{})||{}; o[key]=d.open?1:0; ls.set(AOK,o); });
  var rp=function(){ setTimeout(paint,0); setTimeout(paint,400); }; d.addEventListener('change',rp); d.addEventListener('click',rp); d._paint=paint; return d; }
/* m-notif-ux4 (Dinos 23/12/2026 «Ό,τι προτείνεις», 22:18 «Ναι»): οι 4 ρυθμίσεις εξόδου ΔΕΝ είναι ειδοποιήσεις· ζουν σε ένα φύλλο «Ρυθμίσεις εξόδου»,
 που ανοίγει από το Προφίλ και από σύνδεσμο κάτω στις Ειδοποιήσεις. Ίδια κείμενα, ίδιοι διακόπτες, ίδια κλειδιά αποθήκευσης. */
function tripCards(){ var CK={}, put=function(k,el){ CK[k]=el; return el; };
  var asCard=null; if(B.autoStart){ var as=h('input',{type:'checkbox',checked:B.autoStart.on()}); as.addEventListener('change',function(){ B.autoStart.set(as.checked); });
    asCard=(h('section',{class:'card'},h('h3',{text:T('Αυτόματη έναρξη','Auto start')}),h('label',{class:'tg'},as,h('span',null,T('Ρώτα με αν ξεκινάω ψάρεμα όταν σταθώ σε ένα από τα σημεία μου','Ask me if I am starting to fish when I stop at one of my spots'),h('small',{class:'tgs',text:T('Για ψάρεμα από ακτή. Όταν η εφαρμογή είναι ανοιχτή και μείνεις ~2 λεπτά σε απόσταση έως 150 m από σημείο σου ή από μέρος που έχεις πιάσει ψάρια.','For shore fishing. When the app is open and you stay ~2 minutes within 150 m of one of your spots or a place where you caught fish.')}))))); }
  if(asCard) put('auto',asCard);
  if(B.prefetchRow) put('pre',h('section',{class:'card'},h('h3',{text:T('Πριν την έξοδο','Before the trip')}),B.prefetchRow()));
  if(B.tripNotif){ var tn=h('input',{type:'checkbox',checked:B.tripNotif.on(),onchange:function(ev){ B.tripNotif.set(ev.target.checked); }});
    put('watch',h('section',{class:'card'},h('h3',{text:T('Καταγραφή από το ρολόι','Logging from your watch')}),h('label',{class:'tg'},tn,h('span',{text:T('Κατά την έξοδο, ειδοποίηση με κουμπιά «🐟 Ψάρι εδώ» και «✕ Χάθηκε». Φαίνεται και στο ρολόι (Garmin, Wear OS) αν οι ειδοποιήσεις του Chrome πηγαίνουν στο ρολόι.','During a trip, a notification with “🐟 Fish here” and “✕ Lost” buttons. It also shows on your watch (Garmin, Wear OS) if Chrome notifications go to the watch.')})),
      h('p',{class:'sub',text:T('Η ώρα και η θέση γράφονται αυτόματα στο Ημερολόγιο. Το είδος το προσθέτεις μετά.','Time and position go straight into the Logbook. You add the species later.')}))); }
  if(B.driftAsk){ var da=h('input',{type:'checkbox',checked:B.driftAsk.on(),onchange:function(ev){ B.driftAsk.set(ev.target.checked); }});
    put('spots',h('section',{class:'card'},h('h3',{text:T('Νέα σημεία κατά την έξοδο','New spots during a trip')}),h('label',{class:'tg'},da,h('span',{text:T('Όταν μένεις ακίνητος ή κάνεις drift ~10 λεπτά σε σημείο που δεν έχεις σώσει, ρώτα αν θέλω να το αποθηκεύσω','When I stay still or drift for ~10 minutes at a place I have not saved, ask whether to save it')})))); }
  return [CK.auto,CK.pre,CK.watch,CK.spots].filter(Boolean); }
function tripSum(){ var A=[], on=[]; try{ [[B.autoStart,T('έναρξη','auto start')],[B.tripNotif,T('ρολόι','watch')],[B.driftAsk,T('νέα σημεία','new spots')]].forEach(function(x){ if(!x[0]) return; A.push(x[1]); if(x[0].on()) on.push(x[1]); }); }catch(e){} if(!A.length) return ''; return !on.length?T('Όλα κλειστά','All off'):on.length===A.length?T('Όλα ανοιχτά','All on'):T('Ανοιχτά: ','On: ')+on.join(' · '); }
B.tripSetSum=tripSum;
function tripAny(){ return !!(B.autoStart||B.prefetchRow||B.tripNotif||B.driftAsk); }
B.tripSetSheet=function(done){ var k=tripCards(); if(!k.length) return null; return B.sheet({title:T('Ρυθμίσεις εξόδου','Trip settings'),body:h('div',{class:'tripset'},h('p',{class:'sub',text:T('Τι κάνει η εφαρμογή πριν και κατά την έξοδο. Δεν εξαρτώνται από τον γενικό διακόπτη των ειδοποιήσεων.','What the app does before and during a trip. They do not depend on the main alerts switch.')}),k),onclose:done||null}); };
function goodCard(n){ var g=gdCfg(), pv=h('div',{class:'gdmpv','aria-live':'polite',hidden:g.m==='fish'}), upd=function(patch){ var r=setGd(patch); pvRun(pv); return r; }, c=h('section',{class:'card gdm'+(n.on?'':' dim')},h('h2',{text:T('Η καλή μου μέρα','My good day')}));
  var DESC={sea:T('Θάλασσα μέσα στα όριά σου για αρκετές ώρες. Δεν κοιτάζει τον Δείκτη.','Sea within your limits for long enough. It does not look at the Index.'),
    fish:T('Όταν ο Δείκτης φτάνει τον στόχο σου, σε ώρες μέσα στα όριά σου.','When the Index reaches your target, in hours within your limits.'),
    both:T('Και τα δύο. Για την ίδια μέρα έρχεται ένα μήνυμα.','Both. For the same day you get one message.')};
  var desc=h('small',{class:'tgs gdmdesc',text:DESC[g.m]}), seaBox=h('div',{class:'gdmsea',hidden:g.m==='fish'});
  c.append(h('div',{class:'tg moseg'},h('span',null,T('Να μου λες για','Tell me about'),desc),
    B.seg([['sea',T('Καλή θάλασσα','Good sea')],['fish',T('Καλό ψάρεμα','Good fishing')],['both',T('Και τα δύο','Both')]],g.m,function(v){ desc.textContent=DESC[v]; seaBox.hidden=v==='fish'; upd({m:v}); },T('Να μου λες για','Tell me about'))));
  /* ώρες που μπορώ + ελάχιστη διάρκεια (μόνο για την «Καλή θάλασσα») */
  var hsS=h('select',{class:'select','aria-label':T('Από','From')}), heS=h('select',{class:'select','aria-label':T('Έως','To')}), i;
  for(i=0;i<24;i++) hsS.append(h('option',{value:String(i),text:B.pad(i)+':00'})); for(i=1;i<=24;i++) heS.append(h('option',{value:String(i),text:B.pad(i%24)+':00'}));
  hsS.value=String(g.hs!=null?g.hs:5); heS.value=String(g.he!=null?g.he:11);
  var hrRow=h('div',{class:'gdmhrs',hidden:g.hs==null},h('label',{class:'fld'},h('span',{text:T('Από','From')}),hsS),h('label',{class:'fld'},h('span',{text:T('Έως','To')}),heS),h('small',{class:'tgs gdmhn',text:T('Περιλαμβάνονται και ώρες χωρίς φως.','Hours without daylight are included too.')}));
  function hrSave(){ var a=+hsS.value, b=+heS.value; if(b<=a){ b=Math.min(24,a+1); heS.value=String(b); } upd({hs:a,he:b}); }
  hsS.addEventListener('change',hrSave); heS.addEventListener('change',hrSave);
  seaBox.append(h('div',{class:'tg moseg'},h('span',null,T('Ώρες που μπορώ','Hours I can go')),
      B.seg([['light',T('Όλη μέρα με φως','All daylight')],['set',T('Δικές μου ώρες','My hours')]],g.hs!=null?'set':'light',function(v){ hrRow.hidden=v!=='set'; if(v==='set') hrSave(); else upd({hs:null,he:null}); },T('Ώρες που μπορώ','Hours I can go'))),hrRow,
    h('div',{class:'tg moseg'},h('span',null,T('Τουλάχιστον','At least'),h('small',{class:'tgs',text:T('Συνεχόμενες ώρες μέσα στα όριά σου.','Hours in a row within your limits.')})),
      B.seg([[2,T('2 ώρες','2 hours')],[3,T('3 ώρες','3 hours')],[4,T('4 ώρες','4 hours')]],g.n,function(v){ upd({n:v}); },T('Ελάχιστη διάρκεια','Minimum length'))));
  /* m-notif-d2b (Ε): θολό νερό, μόνο Ακτή / Ψαροντούφεκο */
  if(B.prof()==='shore'||B.prof()==='spear'){ var tbOn=g.tb!=null?g.tb:B.prof()==='spear';
    seaBox.append(h('div',{class:'tg moseg gdmtb'},h('span',null,T('Όταν ίσως έχει θολό νερό','When the water may be murky'),h('small',{class:'tgs',text:T('Μετά από κύμα 1 m και πάνω τις προηγούμενες 48 ώρες. Με «Να μου λες», το μήνυμα γράφει «ίσως θολό νερό».','After waves of 1 m or more in the previous 48 hours. With “Tell me”, the message says “water may be murky”.')})),
      B.seg([['0',T('Να μου λες','Tell me')],['1',T('Όχι ειδοποίηση','No alert')]],tbOn?'1':'0',function(v){ upd({tb:v==='1'}); },T('Όταν ίσως έχει θολό νερό','When the water may be murky')))); }
  c.append(seaBox);
  /* μέρες που είμαι ελεύθερος: μέρες εβδομάδας + οι επόμενες 14 μέρες (ρόστερ) */
  var WD=EN?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ','Κυρ'], WN=EN?['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']:['Δευτέρα','Τρίτη','Τετάρτη','Πέμπτη','Παρασκευή','Σάββατο','Κυριακή'], WI=[1,2,3,4,5,6,0];
  var wdRow=h('div',{class:'gdmwd',role:'group','aria-label':T('Μέρες της εβδομάδας που μπορώ','Weekdays I can go')}), stRow=h('div',{class:'gdmstrip',role:'group','aria-label':T('Οι επόμενες 14 μέρες','The next 14 days')});
  function wdOn(d){ var w=gdCfg().wd; return !w||w.indexOf(d)>=0; }
  function paintDays(){ wdRow.replaceChildren(); stRow.replaceChildren(); var cur=gdCfg(), xs=cur.x||[];
    WI.forEach(function(d,ix){ wdRow.append(h('button',{type:'button',class:'gdmd','aria-pressed':String(wdOn(d)),'aria-label':WN[ix],text:WD[ix],onclick:function(){ var all=[0,1,2,3,4,5,6].filter(wdOn), nx=wdOn(d)?all.filter(function(v){ return v!==d; }):all.concat([d]);
      if(!nx.length){ B.toast(T('Κράτα τουλάχιστον μία μέρα.','Keep at least one day.')); return; } upd({wd:nx.length===7?null:nx}); paintDays(); }})); });
    /* η λωρίδα στοιχίζεται κάτω από τις μέρες της εβδομάδας: κενά πριν από το σήμερα */
    for(var e0=(new Date().getDay()+6)%7;e0>0;e0--) stRow.append(h('span',{class:'gdmsp','aria-hidden':'true'}));
    for(var k=0;k<14;k++){ (function(k){ var t=new Date(); t.setHours(12,0,0,0); t=new Date(t.getTime()+k*864e5); var key=dKey(t.getTime()), wk=t.getDay(), free=wdOn(wk)&&xs.indexOf(key)<0, byWd=!wdOn(wk);
      stRow.append(h('button',{type:'button',class:'gdmd gdmdt'+(byWd?' wdoff':''),'aria-pressed':String(free),disabled:byWd,'aria-label':WN[(wk+6)%7]+' '+t.getDate()+'/'+(t.getMonth()+1)+(free?'':T(' · δεν μπορώ',' · not free')),onclick:function(){ var c2=gdCfg(), x=(c2.x||[]).slice(), ii=x.indexOf(key); if(ii>=0) x.splice(ii,1); else x.push(key); upd({x:x.length?x:null}); paintDays(); }},
        h('small',{text:k===0?T('Σήμ','Today'):WD[(wk+6)%7]}),h('b',{text:String(t.getDate())}))); })(k); } }
  paintDays();
  /* m-notif-ux2 (Dinos 22/12 22:36, βίντεο 1.14.362: «επίλεξε μέρες… διάλεξε μέρες που δουλεύεις, πρέπει να είναι πιο ξεκάθαρο»): δύο χωριστά κομμάτια, το καθένα με τίτλο και ΜΙΑ οδηγία. */
  c.append(h('div',{class:'tg moseg gdmdays'},h('span',null,T('Ποιες μέρες μπορώ','Which days I can go')),
    h('div',{class:'gdmdg'},h('b',{class:'gdmdh',text:T('Κάθε εβδομάδα','Every week')}),h('small',{class:'gdmds',text:T('Πάτησε τις μέρες που συνήθως δεν μπορείς. Ξαναπάτησέ τες για να τις επαναφέρεις.','Tap the days you usually cannot go. Tap again to put them back.')}),wdRow),
    h('div',{class:'gdmdg'},h('b',{class:'gdmdh',text:T('Εξαιρέσεις · οι επόμενες 14 μέρες','Exceptions · the next 14 days')}),h('small',{class:'gdmds',text:T('Πάτησε μια ημερομηνία που δεν μπορείς, π.χ. επειδή δουλεύεις. Ισχύει μόνο για εκείνη τη μέρα· για όσες βγάλεις δεν έρχεται ειδοποίηση.','Tap a date you cannot go, e.g. because you work. It applies to that day only; you get no alert for days you take out.')}),stRow)));
  c.append(pv); pvRun(pv);
  /* τα όρια: τα υπάρχοντα «Όρια ασφαλείας» (δεν αντιγράφονται) */
  var L=B.limits?B.limits():null;
  if(L) c.append(h('button',{type:'button',class:'gdmlim',onclick:function(){ var el=root&&root.querySelector('.limc'), dd=el&&el.closest?el.closest('details'):null; if(dd) dd.open=true; if(el&&el.scrollIntoView) el.scrollIntoView({block:'start',behavior:'smooth'}); }},
    h('span',null,h('b',{text:T('Τα όριά μου','My limits')}),h('small',{text:limTxt(L)})),h('span',{class:'gdmch','aria-hidden':'true',text:'›'})));
  /* δύο σύντομες σημειώσεις, πάντα ολόκληρες (noclamp): η δεύτερη είναι θέμα ασφάλειας */
  c.append(h('div',{class:'noclamp gdmnotes'},h('p',{class:'note',text:T('«Καλή θάλασσα»: έως 2 νέες ειδοποιήσεις ανά 7 μέρες, συν υπενθυμίσεις και αλλαγές. Για 3 ή περισσότερες μέρες μπροστά γράφει «πρώιμη εικόνα».','“Good sea”: up to 2 new alerts per 7 days, plus reminders and changes. For 3 or more days ahead it says “early look”.')}),
    h('p',{class:'note',text:T('Αλλαγές μέσα στη νύχτα (23:00–07:00) έρχονται το πρωί: έλεγξε ξανά την πρόγνωση πριν φύγεις. Η απόφαση να βγεις είναι πάντα δική σου.','Changes during the night (23:00–07:00) arrive in the morning: check the forecast again before you leave. The decision to go out is always yours.')})));
  return c; }
function placeLimSheet(p,done){ var G=B.limits?B.limits():{wind:15,gust:22,wave:1}, own=plLim(p), L=Object.assign({},G,own||{}), U=window.AlkyonUnits, body=h('div',{class:'limc gdmpls'});
  function wtxt(kn){ return U&&U.wind?U.wind(kn):Math.round(kn)+' kn'; }
  function row(lab,key,min,max,step,fmt){ var out=h('b',{text:fmt(L[key])}), r=h('input',{type:'range',min:String(min),max:String(max),step:String(step),value:String(Math.max(min,Math.min(max,L[key]))),'aria-label':lab}); r.addEventListener('input',function(){ L[key]=+r.value; out.textContent=fmt(L[key]); }); return h('div',{class:'limr'},h('div',{class:'limh'},h('span',{text:lab}),out),r); }
  function save(v){ if(p.id==='gps'){ var q=nt(); if(v) q.gpsLim=v; else delete q.gpsLim; setNt(q); } else { var a=ls.get('alkyon-places',[])||[]; a.forEach(function(x){ if(x.id===p.id){ if(v) x.lim=v; else delete x.lim; } }); ls.set('alkyon-places',a); } if(B.closeSheet) B.closeSheet(); sync(); if(done) done(); }
  /* m-notif-d2b (Δ): άνεμος ως προς την ακτή. Δύο προαιρετικά όρια, πάντα ίσα ή αυστηρότερα από το «Άνεμος έως»· στο τέρμα δεξιά = «όπως ο άνεμος» (κανένα επιπλέον όριο). Φαίνονται μόνο όπου ο χάρτης ακτής ξεχωρίζει στεριά από θάλασσα. */
  var sh=landMask(p), su=landUnsure(p), MAXW=30, coast=h('div',{class:'gdmcoast'}); if(L.on==null||L.on>L.wind) L.on=MAXW; if(L.off==null||L.off>L.wind) L.off=MAXW;
  function crow(lab,key){ var fmt=function(){ return L[key]>=L.wind?T('ίδιο όριο (','same limit (')+wtxt(L.wind)+')':wtxt(L[key]); }, out=h('b',{text:fmt()}), r=h('input',{type:'range',min:'4',max:String(MAXW),step:'1',value:String(L[key]),'aria-label':lab}); r.addEventListener('input',function(){ L[key]=+r.value; out.textContent=fmt(); }); coast._rf=(coast._rf||[]).concat([function(){ out.textContent=fmt(); }]); return h('div',{class:'limr'},h('div',{class:'limh'},h('span',{text:lab}),out),r); }
  /* m-notif-ux2 (Dinos 22/12 22:36: «αν κάποιος δεν κάνει scroll, μπορεί να μην το δει»): τα δύο ρυθμιστικά ΠΡΩΤΑ, αμέσως κάτω από το «Άνεμος έως»· η προειδοποίηση για παράσυρση μένει πάντα ορατή· ποιες κατευθύνσεις μετρούν ανοίγει με πάτημα. */
  if(sh!=null){ var dirs=h('details',{class:'gdmcod'},h('summary',{text:T('Ποιες κατευθύνσεις είναι «από στεριά» εδώ ›','Which wind directions are from land here ›')}),
      h('p',{class:'sub',text:(sh?T('Εκτίμηση από τον χάρτη ακτής. Από στεριά εδώ: άνεμος ','Estimate from the coast map. From the land here: wind from ')+landNames(sh).join(', ')+'.':T('Εκτίμηση από τον χάρτη ακτής. Καμία κατεύθυνση δεν είναι καθαρά από στεριά εδώ.','Estimate from the coast map. No direction is clearly from the land here.'))+(su?T(' Οριακά: ',' Borderline: ')+landNames(su).join(', ')+T(' (εκεί ισχύει το πιο αυστηρό από τα δύο όρια).',' (the stricter of the two limits applies there).'):'')+T(' Οι υπόλοιπες κατευθύνσεις μετρούν ως προς στεριά ή παράλληλα.',' The other directions count as onshore or along the shore.')}),
      p.id==='gps'?h('p',{class:'sub gdmcog',text:T('Για την τελευταία γνωστή θέση του κινητού','For your phone\'s last known position')+gpsWhen()+T('. Αν μετακινηθείς, οι κατευθύνσεις ξαναϋπολογίζονται όταν ανοίξεις την εφαρμογή και βρει νέα θέση.','. If you move, the directions are worked out again when you open the app and it gets a new position.')}):'');
    coast.append(h('b',{class:'gdmcoh',text:T('Από πού φυσά ο άνεμος','Wind direction')}),
      crow(T('Προς τη στεριά ή παράλληλα, έως','Towards or along the shore, up to'),'on'),crow(T('Από τη στεριά, έως','From land, up to'),'off'),
      h('p',{class:'note gdmcow',text:T('Προσοχή: ο άνεμος από στεριά μπορεί να σε παρασύρει στα ανοιχτά και να δυσκολέψει την επιστροφή, ακόμη κι αν η θάλασσα κοντά στην ακτή φαίνεται ήρεμη.','Caution: wind from the land can carry you out to sea and make returning difficult, even when the water near the shore looks calm.')}),
      dirs); }
  function outV(){ var v={wind:L.wind,gust:L.gust,wave:Math.round(L.wave*10)/10}; if(sh!=null){ if(L.on<L.wind) v.on=L.on; if(L.off<L.wind) v.off=L.off; } return v; }
  var wrow=row(T('Άνεμος έως','Wind up to'),'wind',6,30,1,wtxt); wrow.querySelector('input').addEventListener('input',function(){ (coast._rf||[]).forEach(function(f){ f(); }); });
  body.append(h('p',{class:'sub',text:T('Μόνο για αυτή την τοποθεσία, στις ειδοποιήσεις. Τα γενικά σου όρια: ','Only for this place, in the alerts. Your general limits: ')+limTxt(G)+'.'}),
    wrow,sh!=null?coast:'',row(T('Ριπές έως','Gusts up to'),'gust',10,40,1,wtxt),row(T('Κύμα έως','Waves up to'),'wave',0.3,2.5,0.1,function(v){ return U&&U.wave?U.wave(v):B.num(v,1)+' m'; }),
    h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Αποθήκευση','Save'),onclick:function(){ save(outV()); }}),
      h('button',{class:'btn',type:'button',text:T('Τα γενικά όρια','Use general limits'),onclick:function(){ save(null); }})),
    h('p',{class:'note',text:T('Ενδεικτικά. Η απόφαση να βγεις είναι πάντα δική σου: έλεγξε και τον επίσημο καιρό.','Indicative. The decision to go out is always yours: check the official forecast too.')}));
  B.sheet({title:T('Όρια · ','Limits · ')+plName(p),body:body}); }

function draw(){
  if(!root) return;
  var n=nt(), page=h('div',{class:'page'});
  page.append(h('div',{class:'top'},h('div',{style:{display:'flex',alignItems:'center',gap:'12px'}},h('a',{class:'iconbtn',href:'#profile','aria-label':T('Πίσω','Back'),html:B.iconSvg('back')}),h('h1',{class:'lt',text:T('Ειδοποιήσεις','Alerts')}))));
  var c=h('section',{class:'card'}), perm=('Notification' in window)?Notification.permission:'denied';
  var on=h('input',{type:'checkbox',checked:!!n.on}); on.addEventListener('change',function(){ var q=nt();
    if(on.checked){ if(!('Notification' in window)){ on.checked=false; B.toast(T('Αυτός ο browser δεν υποστηρίζει ειδοποιήσεις.','This browser does not support notifications.')); return; }
      Notification.requestPermission().then(function(p){ if(p!=='granted'){ on.checked=false; if(B.permSheet) B.permSheet('notif'); else B.toast(T('Δεν δόθηκε άδεια για ειδοποιήσεις. Άλλαξέ το από τις ρυθμίσεις του browser.','Notification permission was denied. Change it in the browser settings.')); return; } /* fix-1214 8 */ q.on=true; q.notified={}; setNt(q); periodic(true); sync().then(localCheck); }); }
    else { q.on=false; q.server=false; setNt(q); periodic(false); dropServer().then(writeCfg); msg=''; draw(); } });
  c.append(h('label',{class:'tg'},on,h('span',{text:T('Ειδοποιήσεις πρόγνωσης σε αυτό το κινητό','Forecast alerts on this phone')})),stEl=h('p',{class:'sub alst',role:'status',text:msg||stText(!!n.on,!!n.server)}));
  /* m-notif-ux1 (ChatGPT 22/12, P1): ανοιχτός διακόπτης αλλά μπλοκαρισμένες στο κινητό → ΔΕΝ γράφει «Ενεργό»· λέει τι συμβαίνει και πώς ανοίγουν. Οι επιλογές μένουν αποθηκευμένες. */
  if(perm==='denied'&&n.on){ stEl.hidden=true; c.append(h('div',{class:'alblk'},h('b',{text:T('Οι ειδοποιήσεις είναι μπλοκαρισμένες','Notifications are blocked')}),
      h('p',{text:T('Τις έχεις ανοίξει στο Alkyon, αλλά το κινητό σου δεν επιτρέπει την εμφάνισή τους.','Alerts are enabled in Alkyon, but your device is blocking notifications.')}),
      h('button',{class:'btn sm',type:'button',text:T('Πώς να τις ενεργοποιήσεις ›','How to enable notifications ›'),onclick:function(){ if(B.permSheet) B.permSheet('notif'); else B.toast(T('Άλλαξέ το από τις ρυθμίσεις του κινητού ή του browser.','Change it in your phone or browser settings.')); }}))); }
  page.append(c); var cTop=c, CK={}, put=function(k,el){ CK[k]=el; return el; };
  var c2=h('section',{class:'card'+(n.on?'':' dim')},h('h2',{text:T('Τι να σου στέλνει','What to send')}));
  var thr=h('select',{class:'select'}), LO=(window.AlkyonScore&&window.AlkyonScore.levels?window.AlkyonScore.levels():{}).alertOpts||[50,53,56,59,62], LL=(window.AlkyonScore&&window.AlkyonScore.levels?window.AlkyonScore.levels():{vgood:59,good:56,fair:50});
  LO.forEach(function(v){ thr.append(h('option',{value:String(v),text:String(v)+(v===LL.good?T(' · Καλή',' · Good'):v===LL.vgood?T(' · Πολύ καλή',' · Very good'):v===LL.fair?T(' · Μέτρια',' · Fair'):'')})); }); thr.value=String(n.threshold);
  thr.addEventListener('change',function(){ var q=nt(); q.threshold=+thr.value; q.notified={}; setNt(q); sync(); });
  var pr=h('input',{type:'checkbox',checked:n.pressure!==false}); pr.addEventListener('change',function(){ var q=nt(); q.pressure=pr.checked; setNt(q); sync(); });
  /* v31z539: ώρες ησυχίας 23:00–07:00 (οι ειδοποιήσεις ασφαλείας και εξόδου έρχονται πάντα) */
  var qu=h('input',{type:'checkbox',checked:n.quiet!==false}); qu.addEventListener('change',function(){ var q=nt(); q.quiet=qu.checked; setNt(q); sync(); });
  var quL=h('label',{class:'tg'},qu,h('span',null,T('Ησυχία τη νύχτα (23:00–07:00)','Quiet at night (23:00–07:00)'),h('small',{class:'tgs',text:T('Οι ειδοποιήσεις πρόγνωσης έρχονται στις 07:00. Οι ειδοποιήσεις ασφαλείας και εξόδου δεν σιγούν τη νύχτα. Η παράδοση εξαρτάται από το δίκτυο και το κινητό. Το Alkyon δεν είναι υπηρεσία έκτακτης ανάγκης· δεν αντικαθιστά VHF 16 / 112 / EPIRB.','Forecast alerts arrive at 07:00. Safety and trip alerts are not silenced at night. Delivery depends on the network and the phone. Alkyon is not an emergency service; it does not replace VHF 16 / 112 / EPIRB.')})));
  /* m-notif-s3b (Dinos 24/12/2026 06:00): κλειστή από προεπιλογή· μόνο με ανοιχτή την ησυχία έχει νόημα */
  var ni=h('input',{type:'checkbox',checked:n.night===true,disabled:n.quiet===false}); ni.addEventListener('change',function(){ var q=nt(); q.night=ni.checked; setNt(q); sync(); });
  qu.addEventListener('change',function(){ ni.disabled=!qu.checked; });
  var niL=h('label',{class:'tg'},ni,h('span',null,T('Να με ειδοποιείς τη νύχτα αν η αυριανή μέρα βγει πάνω από τα όριά μου ή λείψουν τα στοιχεία της','Notify me at night if tomorrow goes above my limits or its forecast data go missing'),h('small',{class:'tgs',text:T('Μόνο για μέρα που σου έχει ήδη ανακοινωθεί ως καλή. Μετά τα μεσάνυχτα ισχύει για τη μέρα που ξημερώνει. Το αν θα ακουστεί εξαρτάται από τις ρυθμίσεις του κινητού σου («Μην ενοχλείτε»).','Only for a day already announced to you as good. After midnight it covers the day that is starting. Whether you hear it depends on your phone settings (Do Not Disturb).')})));
  /* 1.1.0 / 1.1.2: «Καλό ψάρεμα αύριο/σήμερα»: το προηγούμενο βράδυ (προεπιλογή), το πρωί, και τα δύο ή κλειστό */
  var mv=n.morning===false?'off':n.morning===true||n.morning==null?'eve':n.morning;
  var moL=h('div',{class:'tg moseg'},h('span',null,T('Μήνυμα για καλή μέρα','Message for a good day'),h('small',{class:'tgs',text:T('Μόνο όταν κάποια τοποθεσία σου έχει καλό βαθμό: ποια και ποια ώρα. Βράδυ = 19:00–23:00 για την επόμενη μέρα. Πρωί = 07:00–10:00 για σήμερα.','Only when one of your places scores well: which and when. Evening = 19:00–23:00 for the next day. Morning = 07:00–10:00 for today.')})),
    B.seg([['eve',T('Βράδυ','Evening')],['morn',T('Πρωί','Morning')],['both',T('Και τα 2','Both')],['off',T('Όχι','Off')]],mv,function(v){ var q=nt(); q.morning=v; setNt(q); sync(); },T('Πότε','When')));
  /* v31z545: μέτωπα θερμοκρασίας κοντά στις τοποθεσίες */
  var fr=h('input',{type:'checkbox',checked:frontOn(n)}); fr.addEventListener('change',function(){ var q=nt(); q.front=fr.checked; setNt(q); sync(); });
  var frL=B.prof()==='lake'?null:h('label',{class:'tg'},fr,h('span',null,T('Μέτωπα θερμοκρασίας νερού','Water temperature fronts'),h('small',{class:'tgs',text:T('Όταν σχηματίζεται απότομη αλλαγή θερμοκρασίας κοντά στις τοποθεσίες σου (εκεί συχνά μαζεύονται πελαγικά).','When a sharp temperature change forms near your places (pelagics often gather there).')})));
  var tu=h('input',{type:'checkbox',checked:!!n.turn}); tu.addEventListener('change',function(){ var q=nt(); q.turn=tu.checked; q.notified={}; setNt(q); if(s2d) s2d.disabled=!tu.checked; sync(); });
  c2.append(h('label',{class:'fld'},h('span',{text:T('Καλή μέρα: ελάχιστος δείκτης','Good day: minimum index')}),thr),h('label',{class:'tg'},pr,h('span',{text:T('Απότομες αλλαγές πίεσης','Sharp pressure changes')})),h('label',{class:'tg'},tu,h('span',{text:T('Καμπές της πίεσης (πριν και μόλις αρχίσει άνοδος ή πτώση)','Pressure turning points (before and as a rise or fall starts)')})));
  /* s2-optin (1.14.175, Dinos 6/12 23:54 «ναι κάν' το»): προαιρετικά καμπές ΚΑΙ για το καθημερινό κύμα της πίεσης (όπως πριν την 1.14.169). Κλειστό από προεπιλογή.
     Μόνο όταν είναι ανοιχτές οι «Καμπές της πίεσης». Πάει στον server μέσα στις θέσεις (p.s2d), χωρίς νέα στήλη. */
  var s2d=h('input',{type:'checkbox',checked:!!n.s2d,disabled:!n.turn}); s2d.addEventListener('change',function(){ var q=nt(); q.s2d=s2d.checked; q.notified={}; setNt(q); sync(); });
  tu.addEventListener('change',function(){ s2d.disabled=!tu.checked; });
  c2.append(h('label',{class:'tg s2dtg'},s2d,h('span',null,T('Και για το καθημερινό κύμα πίεσης','Also for the daily pressure wave'),h('small',{class:'tgs',text:T('Η πίεση ανεβοκατεβαίνει λίγο κάθε μέρα (κορυφές ~10:00/22:00, πάτοι ~04:00/16:00) χωρίς αλλαγή καιρού. Κλειστό: ειδοποιεί μόνο για αλλαγές καιρού. Ανοιχτό: και για αυτές τις καθημερινές καμπές.','Pressure rises and falls a little every day (peaks ~10:00/22:00, lows ~04:00/16:00) without a weather change. Off: alerts only for weather changes. On: also for these daily turns.')}))));
  c2.append(quL,moL); if(frL) c2.append(frL);
  /* v31z541: «Ξεκινάς ψάρεμα;» όταν σταθείς σε σημείο σου (ακτή) */
  put('gd',goodCard(n)); /* m-notif-d1 */
  /* v31z550: κατέβασμα χάρτη και πρόγνωσης πριν από μια έξοδο που σχεδίασες */
  /* τοποθεσίες */
  /* m-notif-ux1 (Dinos 22/12/2026 16:54 «Ναι» στο τελικό mockup· ChatGPT 9,2): οι τοποθεσίες ΠΡΩΤΕΣ, κάτω από τον γενικό διακόπτη, και κάτω από κάθε μία μια γραμμή σε όλο το πλάτος με τα όριά της και «Αλλαγή ›».
     Οι κλειστές κρύβονται πίσω από «Δες όλες…»· όποια κλείσεις τώρα μένει στη θέση της ώσπου να φύγεις από τη σελίδα (δεν χάνεται κάτω από το δάχτυλο)· αν είναι όλες κλειστές, φαίνονται όλες. */
  var c3=h('section',{class:'card gdmplc'+(n.on?'':' dim')},h('h2',{text:T('Τοποθεσίες και όρια ανέμου','Places and wind limits')}),
    h('p',{class:'sub gdmplh',style:{margin:'-4px 0 10px'}},T('Ρύθμισε για κάθε τοποθεσία τον άνεμο, το κύμα και ','Set wind and wave limits for each place, including '),h('b',{text:T('τι ισχύει όταν φυσά από στεριά','when the wind blows from land out to sea')}),'.'));
  var PLS=places(), plOn=PLS.filter(function(p){ return p.watch!==false; }).length, plShowAll=plAll||plOn===0, plHid=0, GL=pvBase(), UU=window.AlkyonUnits,
    nb=function(t){ return String(t).replace(/ /g,'\u00a0'); }, wtx=function(k){ return nb(UU&&UU.wind?UU.wind(k):Math.round(k)+' kn'); }, vtx=function(v){ return nb(UU&&UU.wave?UU.wave(v):B.num(v,1)+' m'); };
  /* m-notif-ux2: τοποθεσίες με το ίδιο όνομα («Κοντά: Πάφος» τρεις φορές στο βίντεο του Dinos) ξεχωρίζουν με την απόσταση από τη θέση του κινητού· χωρίς θέση, με τις συντεταγμένες */
  var plLazy=[], plTag={}, plCnt={}, g0=B.lastPos&&B.lastPos(); PLS.forEach(function(p){ var k=plName(p); plCnt[k]=(plCnt[k]||0)+1; });
  PLS.forEach(function(p){ if(p.id==='gps'||plCnt[plName(p)]<2||p.lat==null) return; var R0=Math.PI/180, kx=g0?(+p.lon-g0.lon)*R0*Math.cos((+p.lat+g0.lat)/2*R0):0, ky=g0?(+p.lat-g0.lat)*R0:0, km=g0&&g0.lat!=null?Math.sqrt(kx*kx+ky*ky)*6371:null; /* ίδιος τύπος με το kmBetween του forecast.js */
    plTag[p.id]=(km!=null&&isFinite(km))?(km<1?T('λιγότερο από 1 km από τη θέση σου','less than 1 km from your position'):T(B.num(km,km<10?1:0)+' km από τη θέση σου',B.num(km,km<10?1:0)+' km from your position')):B.num(+p.lat,2)+'°, '+B.num(+p.lon,2)+'°'; });
  if(plOn===0&&PLS.length) c3.append(h('p',{class:'sub gdmpl0',text:T('Δεν έχεις ενεργές τοποθεσίες.','No places are enabled.')}));
  PLS.forEach(function(p){ if(p.watch===false&&!plShowAll&&!plKeep[p.id]){ plHid++; return; }
    var sw=h('input',{type:'checkbox',checked:p.watch!==false}); sw.addEventListener('change',function(){ plKeep[p.id]=1; if(p.id==='gps'){ var q=nt(); q.gpsWatch=sw.checked; setNt(q); } else { var a=ls.get('alkyon-places',[])||[]; a.forEach(function(x){ if(x.id===p.id) x.watch=sw.checked; }); ls.set('alkyon-places',a); } sync(); });
    var lab=h('label',{class:'tg'},sw,h('span',null,plName(p),plTag[p.id]?h('small',{class:'tgs gdmpld',text:plTag[p.id]}):''));
    /* m-notif-d1: όρια ανά τοποθεσία · m-notif-d2c: και για «Η θέση μου» (κλάση gdmplg) */
    var own=plLim(p), co=[]; if(own&&own.off!=null) co.push(T('Από στεριά: έως ','Wind from land: up to ')+wtx(own.off)); else co.push('\u0001'); /* m-notif-ux2: το όριο «από στεριά» φαίνεται σε ΚΑΘΕ τοποθεσία όπου ρυθμίζεται, όχι μόνο όπου έχει οριστεί */ if(own&&own.on!=null) co.push(T('Προς στεριά: έως ','Wind onto land: up to ')+wtx(own.on));
    var mLab=own?T('Δικά της όρια','Custom limits'):T('Γενικά όρια','Default limits'), mVal=wtx(own&&own.wind!=null?own.wind:GL.wind)+'\u00a0·\u00a0'+vtx(own&&own.wave!=null?own.wave:GL.wave), main=mLab+': '+mVal; /* οι τιμές δεν σπάνε σε δύο γραμμές και δεν μένει κουκκίδα μόνη της στα 360 */
    /* m-notif-ux2 (έλεγχος κώδικα, P2): ο χάρτης ακτής κοστίζει ως ~200 ms για κάθε νέα τοποθεσία· η γραμμή «Από στεριά: ίδιο (…)» συμπληρώνεται μετά τη ζωγραφιά, μία τοποθεσία τη φορά */
    var lazy=co.indexOf('\u0001'); if(lazy>=0) co.splice(lazy,1);
    var aLab=function(){ return T('Όρια για ','Limits for ')+plName(p)+(plTag[p.id]?' ('+plTag[p.id]+')':'')+': '+main+(co.length?', '+co.join(', '):''); },
      oEl=h('small',{class:'gdmplo',text:co.join(' · '),hidden:!co.length}), bEl=h('button',{type:'button',class:'gdmplb'+(p.id==='gps'?' gdmplg':'')+(own?' on':''),'aria-label':aLab(),onclick:function(){ placeLimSheet(p,draw); }},
      h('span',{class:'gdmplt'},h('small',{text:main}),oEl),h('span',{class:'gdmpla',text:T('Αλλαγή ›','Edit ›')}));
    if(lazy>=0) plLazy.push(function(){ if(landMask(p)==null) return; co.unshift(T('Από στεριά: ίδιο όριο (','Wind from land: same limit (')+wtx(own&&own.wind!=null?own.wind:GL.wind)+')'); oEl.textContent=co.join(' · '); oEl.hidden=false; bEl.setAttribute('aria-label',aLab()); });
    c3.append(h('div',{class:'gdmpl gdmpl2'},lab,bEl)); });
  (function run(q,tok){ if(!q.length||tok!==plTok) return; setTimeout(function(){ if(tok!==plTok) return; try{ q.shift()(); }catch(e){} run(q,tok); },0); })(plLazy,++plTok);
  var plF=h('div',{class:'gdmplf'});
  if(plHid) plF.append(h('button',{class:'btn sm gdmplall',type:'button',text:T('Δες όλες τις τοποθεσίες ('+plHid+(plHid===1?' κλειστή)':' κλειστές)'),'Show all places ('+plHid+' off)'),onclick:function(){ plAll=true; draw(); }}));
  else if(plAll&&plOn>0&&plOn<PLS.length) plF.append(h('button',{class:'btn sm gdmplall',type:'button',text:T('Μόνο ενεργές τοποθεσίες','Show active places only'),onclick:function(){ plAll=false; plKeep={}; draw(); }}));
  plF.append(h('a',{class:'btn sm gdmpladd',href:'#forecast',text:T('＋ Προσθήκη από την Πρόγνωση ›','＋ Add from Forecast ›')})); c3.append(plF);
  put('pl',c3);
  put('acts',h('div',{class:'acts altest'},h('button',{class:'btn',type:'button',text:T('Δοκιμαστική ειδοποίηση','Test notification'),onclick:function(){ if(!('Notification' in window)||Notification.permission!=='granted'){ B.toast(T('Άνοιξε πρώτα τις ειδοποιήσεις.','Turn on notifications first.')); return; }
    reg().then(function(r){ var t=T('Δοκιμή Alkyon','Alkyon test'), b=T('Οι ειδοποιήσεις δουλεύουν.','Notifications work.'); if(r) r.showNotification(t,{body:b,icon:'../icon-192.png',tag:'alk-test',data:{url:ROOT,bc:{kind:'info',full:b}}}); else new Notification(t,{body:b}); }); }}),
    /* 1.12.5: δοκιμή όλης της διαδρομής server → Google/Firebase → κινητό (ο quick-processor στέλνει σε όλες τις συσκευές σου) */
    h('button',{class:'btn',type:'button',text:T('Δοκιμή από τον server','Test from the server'),onclick:function(ev){ var bt=ev.currentTarget, s=B.cloud&&B.cloud.session();
      if(!s){ B.toast(T('Συνδέσου πρώτα στον λογαριασμό σου.','Sign in to your account first.')); return; }
      if(!nt().on){ B.toast(T('Άνοιξε πρώτα τις ειδοποιήσεις.','Turn on notifications first.')); return; }
      bt.disabled=true; var pre=pushServer();
      pre.then(function(){ return fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/quick-processor',{method:'POST',headers:{apikey:'sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA','Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify({action:'test',lang:B.LANG})}); })
        .then(function(r){ return r.json().catch(function(){ return {ok:false,error:'HTTP '+r.status}; }); })
        .then(function(j){ bt.disabled=false;
          if(!j||!j.ok){ B.toast(T('Ο server δεν απάντησε: ','The server did not answer: ')+((j&&j.error)||'?'),6000); return; }
          if(!j.subs){ B.toast(T('Ο server δεν έχει συνδρομή αυτού του κινητού. Κλείσε και άνοιξε ξανά τις ειδοποιήσεις.','The server has no subscription for this phone. Turn notifications off and on again.'),7000); return; }
          B.toast(j.sent?T('Στάλθηκε σε ','Sent to ')+j.sent+T(' συσκευή/ές. Θα έρθει σε λίγα δευτερόλεπτα.',' device(s). It should arrive in a few seconds.'):T('Δεν στάλθηκε: ','Not sent: ')+(j.err||'?'),7000); })
        .catch(function(e){ bt.disabled=false; B.toast(T('Σφάλμα: ','Error: ')+(e&&e.message||e),6000); }); }})));
  /* αλλαγή ανέμου (ίδια λειτουργία με την κλασική, windwatch.js) */
  if(window.AlkyonWindWatch){ var wcfg=Object.assign({on:false,deg:60,kn:6,hours:6},ls.get('alkyon-wwatch',{})||{}), wmsg=h('p',{class:'sub',role:'status',text:wcfg.on?T('Ενεργό.','Active.'):''});
    function wsave(){ ls.set('alkyon-wwatch',wcfg); writeCfg(); }
    var won=h('input',{type:'checkbox',checked:!!wcfg.on,onchange:function(ev){ wcfg.on=ev.target.checked; wsave(); if(wcfg.on){ try{ if('Notification' in window&&Notification.permission==='default') Notification.requestPermission(); }catch(e){} AlkyonWindWatch.check(false); } wmsg.textContent=wcfg.on?T('Ενεργό.','Active.'):T('Κλειστό.','Off.'); }});
    var wsel=h('select',{class:'select'}); [['45',T('Μεγάλη (45° ή 4 kn)','High (45° or 4 kn)')],['60',T('Μέτρια (60° ή 6 kn)','Medium (60° or 6 kn)')],['90',T('Μικρή (90° ή 8 kn)','Low (90° or 8 kn)')]].forEach(function(o){ wsel.append(h('option',{value:o[0],text:o[1]})); }); wsel.value=String(wcfg.deg);
    wsel.addEventListener('change',function(){ var v=+wsel.value; wcfg.deg=v; wcfg.kn=v===45?4:v===60?6:8; wsave(); });
    put('wind',h('section',{class:'card'},h('h2',{text:T('Αλλαγή ανέμου','Wind change')}),h('label',{class:'tg'},won,h('span',{text:T('Ειδοποίησέ με όταν αλλάζει ο άνεμος (διεύθυνση ή ένταση)','Notify me when the wind changes (direction or speed)')})),
      h('label',{class:'fld'},h('span',{text:T('Ευαισθησία','Sensitivity')}),wsel),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Έλεγχος τώρα','Check now'),onclick:function(){ wmsg.textContent=T('Έλεγχος…','Checking…'); AlkyonWindWatch.check(true).then(function(r){ wmsg.textContent=!r?T('Δεν έγινε έλεγχος.','No check made.'):r.err?r.err:r.none?T('Καμία σημαντική αλλαγή ανέμου στις επόμενες ώρες.','No significant wind change in the next hours.'):r.d.title+': '+r.d.body; }); }})),wmsg,
      h('p',{class:'sub',text:T('Με ανοιχτή εφαρμογή ελέγχει κάθε ~20 λεπτά. Με ενεργές τις ειδοποιήσεις πρόγνωσης, ο server ελέγχει και με κλειστή εφαρμογή.','While the app is open it checks every ~20 minutes. With forecast alerts on, the server also checks with the app closed.')}))); }
  /* επέτειοι και «ίδιες συνθήκες» (κοινές ρυθμίσεις με την κλασική) */
  if(B.smart){ var M=B.smart, an=h('input',{type:'checkbox',checked:M.annivOn(),onchange:function(ev){ M.setAnniv(ev.target.checked); }}), si=h('input',{type:'checkbox',checked:M.simOn(),onchange:function(ev){ M.setSim(ev.target.checked); sr.hidden=!ev.target.checked; }});
    var ss=h('select',{class:'select'}); [70,75,80,85,90].forEach(function(v){ ss.append(h('option',{value:String(v),text:v+'%'+(v===80?T(' (προτείνεται)',' (recommended)'):'')})); }); ss.value=String(Math.round(M.simMin()*100)); ss.addEventListener('change',function(){ M.setSimMin(+ss.value); });
    var sr=h('label',{class:'fld',hidden:!M.simOn()},h('span',{text:T('Ελάχιστη ομοιότητα','Minimum similarity')}),ss);
    put('own',h('section',{class:'card'},h('h2',{text:T('Από τα δικά σου ψάρια','From your own catches')}),
      h('label',{class:'tg'},an,h('span',{text:T('Ειδοποίησέ με 7 μέρες πριν από μέρες που είχα πιάσει ψάρια σε προηγούμενες χρονιές','Notify me 7 days before dates when I caught fish in past years')})),
      h('label',{class:'tg'},si,h('span',{text:T('Ειδοποίησέ με όταν έρχεται μέρα με ίδιες συνθήκες με παλιά ψαριά (σελήνη, άνεμος, κύμα, πίεση, νερό)','Notify me when a coming day has the same conditions as a past catch (moon, wind, waves, pressure, water)')})),sr)); }
  /* ειδοποιήσεις καιρού όσο είναι ανοιχτή η εφαρμογή (κοινή ρύθμιση με την κλασική) */
  if(B.limitsCard) put('lim',B.limitsCard());
  if(B.zoneAlert){ var za=h('input',{type:'checkbox',checked:B.zoneAlert.on(),onchange:function(ev){ B.zoneAlert.set(ev.target.checked); }});
    put('zone',h('section',{class:'card'},h('h2',{text:T('Απαγορευμένες περιοχές','Restricted areas')}),h('label',{class:'tg'},za,h('span',{text:T('Κατά την έξοδο, ειδοποίηση όταν πλησιάζεις (300 m) ή μπαίνεις σε περιοχή όπου απαγορεύεται η αλιεία','During a trip, alert when approaching (300 m) or entering an area where fishing is prohibited')})),h('p',{class:'sub',text:T('Κύπρος: περιοχές του Τμήματος Αλιείας. Ελλάδα και υπόλοιπος κόσμος: περιοχές όπου απαγορεύεται το ψάρεμα αναψυχής, από το ProtectedSeas Navigator. Δεν αντικαθιστά τον επίσημο χάρτη.','Cyprus: Fisheries Department areas. Greece and the rest of the world: areas where recreational fishing is prohibited, from the ProtectedSeas Navigator. Not a substitute for the official map.')}))); }
  /* m-notif-ux1 (εύρημα ChatGPT 22/12, επιβεβαιωμένο στον κώδικα): ΔΥΟ διακόπτες. Πριν ένας έκλεινε μαζί την προειδοποίηση επιδείνωσης και το «έρχεται καλή ώρα». */
  if(B.wxAlerts){ var wa=h('input',{type:'checkbox',checked:B.wxAlerts.on(),onchange:function(ev){ B.wxAlerts.set(ev.target.checked); }}),
      wb=B.wxAlerts.winOn?h('input',{type:'checkbox',checked:B.wxAlerts.winOn(),onchange:function(ev){ B.wxAlerts.winSet(ev.target.checked); }}):null, wl=null; try{ wl=B.wxAlerts.lims?B.wxAlerts.lims():null; }catch(e){ wl=null; }
    put('wx',h('section',{class:'card wxalc'},h('h2',{text:T('Καιρός κατά το ψάρεμα','Weather while fishing')}),
      h('label',{class:'tg wxal1'},wa,h('span',{text:T('Προειδοποίηση όταν δυναμώνει ο άνεμος ή το κύμα','Warn me when winds or waves pick up')})),
      h('p',{class:'sub wxals',text:T('Σε έξοδο μετρά το πιο αυστηρό από τα όρια του σκάφους και τα γενικά σου· αλλιώς τα γενικά','During a trip the stricter of your boat’s limits and your default limits applies; otherwise your default limits')+(wl&&wl.night?T('· τη νύχτα τα αυστηρότερα','; at night the stricter ones'):'')+'. '+T('Μόνο όσο η εφαρμογή είναι ανοιχτή στην οθόνη.','Only while the app is open on screen.')}),
      wb?h('label',{class:'tg wxal2'},wb,h('span',{text:T('Μήνυμα πριν από καλή ώρα ψαρέματος','Notify me before a good fishing window')})):'',
      h('p',{class:'sub',text:T('Οι δύο ειδοποιήσεις είναι ανεξάρτητες. Και οι δύο έρχονται μόνο όσο η εφαρμογή είναι ανοιχτή στην οθόνη.','These two alerts are independent. Both arrive only while the app is open on screen.')}))); }
  function wspBox(){ var K=window.SPKB||[], box=h('div',{class:'cmwsp'}), list=h('div',{class:'cmspw'}), dl=h('datalist',{id:'wspdl'}), inp=h('input',{type:'text',list:'wspdl',placeholder:T('π.χ. Καλαμάρι','e.g. Squid'),'aria-label':T('Είδος','Species')});
    K.forEach(function(k){ dl.append(h('option',{value:B.EN?(k.en||k.n):k.n})); });
    function show(e){ return e?(B.EN?(e.en||e.n):e.n):''; }
    function paint(){ list.replaceChildren(); var a=Array.isArray(nt().wsp)?nt().wsp:[]; if(!a.length) list.append(h('small',{class:'sub',text:T('Κανένα είδος ακόμη.','No species yet.')}));
      a.forEach(function(x){ var e=x.l?K.filter(function(k){ return k.l===x.l; })[0]:null; list.append(h('button',{type:'button',class:'chip sm on',text:(show(e)||x.n)+' ✕','aria-label':T('Αφαίρεση ','Remove ')+(show(e)||x.n),onclick:function(){ var q=nt(); q.wsp=(q.wsp||[]).filter(function(y){ return y!==x&&!(y.l&&y.l===x.l)&&!(!y.l&&y.n===x.n); }); setNt(q); paint(); if(B.pushSync) B.pushSync(); }})); }); }
    function add(){ var v=inp.value.trim(); if(!v) return; var e=B.commSpEnt?B.commSpEnt(v):null, q=nt(), a=Array.isArray(q.wsp)?q.wsp:[]; var it=e?{l:e.l,n:show(e)}:{n:v.slice(0,40)};
      if(a.some(function(y){ return (it.l&&y.l===it.l)||(!it.l&&y.n===it.n); })){ inp.value=''; return; } q.wsp=a.concat([it]).slice(0,12); setNt(q); inp.value=''; paint(); if(B.pushSync) B.pushSync(); }
    inp.addEventListener('keydown',function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); add(); } });
    box.append(h('p',{class:'sub',style:{margin:'10px 0 4px'},text:T('Ειδοποίησέ με όταν κάποιος πιάσει (αμέσως, χωρίς το όριο των 30′):','Alert me when someone catches (instantly, no 30-min limit):')}),list,h('div',{class:'inrow'},inp,h('button',{class:'btn sm',type:'button',text:T('Προσθήκη','Add'),onclick:add})),dl); paint(); return box; }
  /* 1.9.25: Κοινότητα: νέα ψάρια από άλλους, like/σχόλια στα δικά σου (push από τον server) */
  (function(){ function ck(k,lab){ return h('label',{class:'tg'},h('input',{type:'checkbox',checked:nt()[k]!==false,onchange:function(ev){ var q=nt(); q[k]=ev.target.checked; setNt(q); if(B.pushSync) B.pushSync(); }}),h('span',{text:lab})); }
    put('comm',h('section',{class:'card'+(n.on?'':' dim')},h('h2',{text:T('Κοινότητα','Community')}),
      h('p',{class:'sub',style:{margin:'4px 0'},text:T('Νέο ψάρι ή ερώτηση από άλλον ψαρά:','New catch or question from another angler:')}),
      B.seg([['on',T('Όλοι','Everyone')],['follow',T('Όσοι ακολουθώ','People I follow')],['off',T('Κανένας','No one')]],nt().comm===false?'off':nt().comm==='follow'?'follow':'on',function(v){ var q=nt(); q.comm=v==='off'?false:v==='follow'?'follow':true; setNt(q); if(B.pushSync) B.pushSync(); },T('Νέο ψάρι από άλλον ψαρά','New catch from another angler')),
      ck('commre',T('Like, σχόλιο ή απάντηση σε δικό μου','Like, comment or reply to me')),
      wspBox(),
      h('p',{class:'sub',text:T('Όχι 23:00–07:00. Για τα νέα ψάρια, το πολύ μία ειδοποίηση ανά 30 λεπτά. Χρειάζεται λογαριασμός και ενεργές ειδοποιήσεις.','Not 23:00–07:00. For new catches, at most one alert every 30 minutes. Needs an account and alerts turned on.')}))); })();
  /* 1.9.44: καλαμάρια γύρω από τη νέα σελήνη (push από τον server· κλειστό μέχρι να το ανοίξεις) */
  (function(){ var nm=null; try{ nm=PF.nextMoon&&PF.nextMoon(Date.now()); }catch(e){}
    var c=h('input',{type:'checkbox',checked:nt().squid===true,onchange:function(ev){ var q=nt(); q.squid=ev.target.checked; setNt(q); if(B.pushSync) B.pushSync(); }});
    put('squid',h('section',{class:'card'+(n.on?'':' dim')},h('h2',{text:T('Καλαμάρια και νέα σελήνη','Squid and the new moon')}),
      h('label',{class:'tg'},c,h('span',{text:T('Ειδοποίησέ με γύρω από τη νέα σελήνη, με το καλύτερο βράδυ και την καλύτερη ώρα για καλαμάρια (λίγος άνεμος, ήρεμη θάλασσα στο σούρουπο)','Notify me around the new moon, with the best evening and hour for squid (light wind, calm sea at dusk)')})),
      nm&&nm.nw?h('p',{class:'sub',text:T('Επόμενη νέα σελήνη: ','Next new moon: ')+new Date(nm.nw).toLocaleString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+(nm.full?' · '+T('πανσέληνος: ','full moon: ')+new Date(nm.full).toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'long'}):'')}):null,
      h('p',{class:'sub',text:T('Μία ειδοποίηση ανά σελήνη, στις 9:00 το πρωί, από 3 μέρες πριν έως 2 μέρες μετά τη νέα σελήνη, από Οκτώβριο έως Απρίλιο (η εποχή τους στην ακτή), για την πρώτη σου τοποθεσία. Δείχνει μόνο βράδια έως 3 μέρες από τη νέα σελήνη, πρώτο το καλύτερο. Μελέτη: τα καλαμάρια πιάνονται περισσότερο κοντά στη νέα σελήνη και γύρω από το σούρουπο.','One alert per moon, at 9:00 in the morning, from 3 days before to 2 days after the new moon, October to April (their inshore season), for your first place. It shows only evenings within 3 days of the new moon, best first. Study: squid are caught more near the new moon and around dusk.')}))); })();
  put('hist',h('a',{class:'btn full',href:'#inbox',style:{marginTop:'12px'},text:T('Ιστορικό ειδοποιήσεων','Notification history')}));
    /* m-notif-ux3: οι ομάδες. Σειρά από τον έλεγχο (ψαράς, σχεδίαση): τοποθεσίες → γενικά όρια → καλή μέρα → στη θάλασσα → αλλαγές καιρού → ψάρια → κοινότητα → ησυχία. */
  /* m-notif-ux3: ο γενικός διακόπτης είναι έξω από τις γραμμές· αν η σελίδα δεν ξαναχτίστηκε μόνη της, την ξαναχτίζω για να δείξουν οι γραμμές τη νέα κατάσταση */
  on.addEventListener('change',function(){ var was=!!n.on, k=0, iv=setInterval(function(){ if(++k>30||!page.isConnected){ clearInterval(iv); return; } if(!!nt().on!==was){ clearInterval(iv); draw(); } },300); });
  var dimC=n.on?'':' dim', sub=function(cls,title,kids){ kids=kids.filter(Boolean); return kids.length?h('div',{class:'alin card '+cls+dimC},title?h('h2',{text:title}):'',kids):null; },
    lbl=function(el){ return el&&el.closest?el.closest('label'):null; }, offH=function(){ return {t:[T('Κλειστές: άνοιξε τις ειδοποιήσεις επάνω','Off: turn alerts on above')]}; },
    gdSet=sub('algd',T('Πότε και με ποιον δείκτη','When and at what index'),[closedNote(),missNote(),moL,lbl(thr)]), wxSet=sub('alwx',T('Πίεση και νερό','Pressure and water'),[lbl(pr),lbl(tu),lbl(s2d),frL]), quSet=sub('alqu','',[quL,niL]);
  var hPl=function(){ if(!nt().on) return offH(); var a=places(), on=a.filter(function(p){ return p.watch!==false; }), ow=on.filter(function(p){ return !!plLim(p); }).length, t=[on.length===1?T('1 ανοιχτή','1 on'):on.length+T(' ανοιχτές',' on')]; if(ow) t.push(ow===1?T('1 με δικά της όρια','1 with custom limits'):ow+T(' με δικά τους όρια',' with custom limits')); return {t:t}; },
    hLim=function(){ var L=B.limits?B.limits():null; return L?{t:[T('Άνεμος ','Wind ')+wtx(L.wind),L.gust?T('ριπές ','gusts ')+wtx(L.gust):null,T('κύμα ','waves ')+vtx(L.wave)].filter(Boolean)}:null; },
    hGd=function(){ if(!nt().on) return offH(); var g=gdCfg(), q=nt(), m=q.morning===false?'off':q.morning===true||q.morning==null?'eve':q.morning, t=[g.m==='sea'?T('Καλή θάλασσα','Good sea'):g.m==='both'?T('Θάλασσα και ψάρεμα','Sea and fishing'):T('Καλό ψάρεμα','Good fishing')];
      if(g.m!=='fish') t.push(g.n+T('+ ώρες','+ hours')); t.push(m==='eve'?T('μήνυμα βράδυ','evening message'):m==='morn'?T('μήνυμα πρωί','morning message'):m==='both'?T('βράδυ και πρωί','evening and morning'):T('χωρίς μήνυμα καλής μέρας','no good-day message')); return {t:t}; },
    hSea=function(){ var t=[], w=false; if(B.wxAlerts){ var o=B.wxAlerts.on(); t.push(o?T('Καιρός: ανοιχτό','Weather: on'):T('Καιρός: ΚΛΕΙΣΤΟ','Weather: OFF')); if(!o) w=true; } if(B.zoneAlert){ var z=B.zoneAlert.on(); t.push(z?T('Απαγορευμένες περιοχές: ανοιχτό','Restricted areas: on'):T('Απαγορευμένες περιοχές: ΚΛΕΙΣΤΟ','Restricted areas: OFF')); if(!z) w=true; } return {t:t,warn:w}; },
    onList=function(a){ a=a.filter(Boolean); if(!a.length) return {t:[T('Όλα κλειστά','All off')]}; var t=a.slice(0,3); t[0]=T('Ανοιχτά: ','On: ')+t[0]; if(a.length>3) t.push('+'+(a.length-3)); return {t:t}; },
    hWx=function(){ var q=nt(), ww=ls.get('alkyon-wwatch',{})||{}; return onList([q.on&&q.pressure!==false&&T('πίεση','pressure'),q.on&&q.turn&&T('καμπές πίεσης','pressure turns'),q.on&&frL&&frontOn(q)&&T('μέτωπα νερού','water fronts'),ww.on&&T('αλλαγή ανέμου','wind change')]); },
    hFish=function(){ var M=B.smart, q=nt(); return onList([M&&M.annivOn()&&T('περσινές ψαριές','past catches'),M&&M.simOn()&&T('ίδιες συνθήκες','same conditions'),q.on&&q.squid===true&&T('καλαμάρια','squid')]); },
    hComm=function(){ var q=nt(); if(!q.on) return offH(); var t=[T('Νέα ψάρια: ','New catches: ')+(q.comm===false?T('κανένας','no one'):q.comm==='follow'?T('όσοι ακολουθώ','people I follow'):T('όλοι','everyone'))], w=Array.isArray(q.wsp)?q.wsp.length:0; if(w) t.push(w===1?T('1 είδος','1 species'):w+T(' είδη',' species')); return {t:t}; },
    hQu=function(){ var q=nt(); if(!q.on) return offH(); return q.quiet!==false?{t:['23:00–07:00',q.night===true?T('με νυχτερινή ειδοποίηση','with night alert'):T('στην έξοδο έρχονται κανονικά','trip alerts stay on')]}:{t:[T('Κλειστή','Off')]}; };
  [grp('pl',T('Οι τοποθεσίες μου','My places'),hPl,[CK.pl],true,true),
   grp('lim',T('Τα γενικά μου όρια','My default limits'),hLim,[CK.lim],false,true),
   grp('gd',T('Η καλή μου μέρα','My good day'),hGd,[gdSet,CK.gd],false,true),
   grp('sea',T('Όσο είμαι στη θάλασσα','While I am at sea'),hSea,[CK.wx,CK.zone]),
   grp('wxc',T('Αλλαγές καιρού','Weather changes'),hWx,[wxSet,CK.wind]),
   grp('fish',T('Τα ψάρια μου και τα καλαμάρια','My catches and squid'),hFish,[CK.own,CK.squid]),
   grp('comm',T('Κοινότητα','Community'),hComm,[CK.comm],false,true),
   grp('quiet',T('Ησυχία τη νύχτα','Quiet at night'),hQu,[quSet],false,true)].forEach(function(g){ if(g) page.append(g); });
  if(B.tripSetSheet&&tripAny()){ var tsS=h('small',{text:tripSum()}); page.append(h('button',{class:'li altrip',type:'button',onclick:function(){ B.tripSetSheet(function(){ tsS.textContent=tripSum(); }); }},h('span',{class:'tx'},h('b',{text:T('Ρυθμίσεις εξόδου','Trip settings')}),tsS),B.icon('chev'))); }
  if(CK.acts) page.append(h('h3',{class:'listh',text:T('Δοκιμή','Test')}),CK.acts);
  if(CK.hist) page.append(CK.hist);
  root.replaceChildren(page);
}
function loadHist(){
  var loc=caches.open('alkyon-cfg').then(function(c){ return c.match(new URL('__inbox',ROOT).href); }).then(function(r){ return r?r.json():[]; }).catch(function(){ return []; });
  var cl=B.cloud&&B.cloud.session()?B.cloud:null, srv=cl?cl.rest('notif_log?select=id,at,kind,title,body,details,place,t&order=at.desc&limit=200').then(function(r){ return r.json(); }).then(function(a){ return (a||[]).map(function(x){ x.full=x.details||x.body; return x; }); }).catch(function(){ return []; }):Promise.resolve([]);
  Promise.all([loc,srv]).then(function(r){ var seen={}, all=[]; (Array.isArray(r[0])?r[0]:[]).concat(r[1]).concat(ls.get('alkyon-v4-inbox',[])||[]).forEach(function(x){ if(!x||!x.at) return; /* 1.14.89: η ίδια ειδοποίηση έρχεται και από το κινητό και από τον server· αν οι δύο ώρες έπεφταν σε διαφορετικό λεπτό, φαινόταν δύο φορές. Τώρα: ίδιος κωδικός, ή ίδιος τίτλος μέσα σε 3 λεπτά = η ίδια. */
      var ms=Date.parse(x.at)||0, ti=x.title||'', tl=seen['t'+ti]||(seen['t'+ti]=[]); if(x.id&&seen['#'+x.id]) return; if(tl.some(function(m){ return Math.abs(m-ms)<180000; })) return; if(x.id) seen['#'+x.id]=1; tl.push(ms); all.push(x); });
    hist=all.sort(function(a,b){ return String(b.at).localeCompare(String(a.at)); }); draw(); if(ib.root) ibDraw(); B.emit('inbox'); });
}
/* τοπικός έλεγχος όταν ανοίγει η εφαρμογή (όταν ο server δεν έχει τη συνδρομή) και περιοδικός στο παρασκήνιο, όπως η κλασική */
function note(title,body,m){ m=m||{}; return reg().then(function(r){ var o={body:body,tag:'alk-'+(m.kind||'info')+'-'+String(m.key||Date.now()).slice(-40),renotify:true,icon:'../icon-192.png',badge:'../badge-96.png',data:{url:ROOT,bc:{kind:m.kind||'info',id:m.key,full:m.full||body,place:m.place||null,t:m.t||null}}};
  if(r) return r.showNotification(title,o); new Notification(title,{body:body}); }).catch(function(){}); }
function localCheck(){ var n=nt(); if(!n.on||n.server||!('Notification' in window)||Notification.permission!=='granted'||!window.PF||!PF.checkPlaces) return;
  PF.checkPlaces({lang:B.LANG,units:unitsCfg()||undefined,places:cfgPlaces(),threshold:n.threshold,pressure:n.pressure!==false,turn:!!n.turn,s2wave:!(n.s2d===true),wind:wwCfg(),notified:n.notified}).then(function(r){ var q=nt(); q.notified=r.notified; setNt(q); writeCfg();
    if(r.msgs&&r.msgs.length) r.msgs.forEach(function(m){ note(m.title,m.body,m); }); else if(r.items&&r.items.length) note(r.title,r.body); }).catch(function(){}); }
function periodic(on){ reg().then(function(r){ if(!r||!r.periodicSync) return; return on?r.periodicSync.register('alkyon-forecast',{minInterval:12*3600*1000}):r.periodicSync.unregister('alkyon-forecast'); }).catch(function(){}); }
function sig(){ var n=nt(); return JSON.stringify([n.threshold,n.pressure!==false,!!n.turn,n.s2d===true,wwCfg(),B.LANG,(spCfg()||{}).n||'',cfgPlaces().map(function(p){ return [p.id,+(+p.lat).toFixed(2),+(+p.lon).toFixed(2),p.watch!==false,p.pl||0,p.fw||0]; }),gdSend(),mornV(n),/* agent (P2): και τα γενικά όρια, ώστε μια αλλαγή τους να φτάνει στον server (είναι η βάση των νυχτερινών) */ ls.get('alkyon-limits',null),unitsCfg(),frontOn(n),nightOn(n)]); }
function boot(){ var n=nt(); if(!n.on) return; writeCfg();
  if(B.cloud&&B.cloud.session()&&(n.sig!==sig()||!n.server)) pushServer().then(function(ok){ var q=nt(); q.server=ok; q.sig=sig(); setNt(q); writeCfg(); localCheck(); }); else localCheck(); }
/* m-notif-d2b (Ζ): η ρύθμιση ήρθε από άλλη συσκευή → αντίγραφο στο alkyon-notify, service worker και server ξανά, και η σελίδα ξανασχεδιάζεται */
function gdAdopt(){ var q=nt(), g=ls.get('alkyon-gd',null); if(!g||typeof g!=='object'||JSON.stringify(q.gd||null)===JSON.stringify(g)) return false; q.gd=g; setNt(q); return true; }
if(B.on) B.on('store',function(k){ if(k!=='alkyon-gd') return; if(gdAdopt()){ if(root&&root.isConnected) draw(); sync(); } });
function gdMigrate(){ try{ var g=ls.get('alkyon-gd',null), o=nt().gd; if((!g||typeof g!=='object')&&o&&typeof o==='object'&&(o.m==='sea'||o.m==='both'||o.hs!=null||o.wd||o.x)) ls.set('alkyon-gd',o); else gdAdopt(); }catch(e){} }
gdMigrate();
setTimeout(boot,3000);
document.addEventListener('visibilitychange',function(){ if(!document.hidden) localCheck(); });


/* ---------- εισερχόμενα: όλες οι ειδοποιήσεις (server, service worker και όσες έδειξε η εφαρμογή) ---------- */
B.inboxAdd=function(title,body,kind,extra){ try{ var a=ls.get('alkyon-v4-inbox',[])||[]; if(extra&&extra.id) a=a.filter(function(x){ return !(x&&x.id===extra.id); }); /* m-storm-trip: μία εγγραφή που ενημερώνεται */ a.unshift(Object.assign({at:new Date().toISOString(),title:String(title||''),body:String(body||''),kind:kind||'app',local:1},extra&&extra.place&&extra.place.lat!=null?{place:{name:String(extra.place.name||''),lat:+extra.place.lat,lon:+extra.place.lon}}:{},extra&&extra.t?{t:extra.t}:{},extra&&extra.id?{id:extra.id}:{})); ls.set('alkyon-v4-inbox',a.slice(0,150)); hist=null; B.emit('inbox'); }catch(e){} };
function seenAt(){ return ls.get('alkyon-inbox-seen','')||''; }
B.inboxUnread=function(){ var s=seenAt(); return (hist?Promise.resolve(hist):new Promise(function(res){ var t=setInterval(function(){ if(hist){ clearInterval(t); res(hist); } },300); if(!hist) loadHistQuiet(); setTimeout(function(){ clearInterval(t); res(hist||[]); },8000); })).then(function(a){ return a.filter(function(x){ return String(x.at)>s; }).length; }); };
var quiet=false; function loadHistQuiet(){ if(quiet) return; quiet=true; var r0=root; root=null; try{ loadHist(); }catch(e){} root=r0; setTimeout(function(){ quiet=false; },3000); }
var ib={root:null,open:{},focus:null};
/* 1.9.57: άνοιγμα από ειδοποίηση του κινητού: πήγαινε στη σωστή σελίδα και, στις Ειδοποιήσεις, άνοιξε αυτήν */
function fromNotif(hash,id,place,kind){ if(kind==='msg'||kind==='fb'||/^fb:/.test(id||'')){ if(location.hash!=='#profile') location.hash='#profile'; setTimeout(function(){ B.openMessages&&B.openMessages(kind==='msg'?'msg':'fb'); },500); return; } if(!/^#[a-z]+$/.test(hash||'')) hash='#inbox'; ib.focus=id&&hash==='#inbox'?String(id):null; if(location.hash!==hash) location.hash=hash; else if(hash==='#inbox'&&ib.root){ hist=null; ibDraw(); } else { try{ B.refreshView&&B.refreshView(); window.dispatchEvent(new Event('alkyon-push')); }catch(e){} }
  if(place&&place.lat!=null&&hash==='#map') setTimeout(function(){ try{ B.goTo&&B.goTo(+place.lat,+place.lon,String(place.name||'')); }catch(e){} },600); }
if(navigator.serviceWorker) navigator.serviceWorker.addEventListener('message',function(e){ var d=e.data||{}; if(d.inboxNew){ hist=null; try{ window.dispatchEvent(new Event('alkyon-push')); }catch(x){} } if(d.open||d.inbox) fromNotif(d.open||'#inbox',d.inbox||null,d.place||null,d.kind||null); });
(function(){ try{ var q0=new URLSearchParams(location.search), mq=q0.get('m'); if(mq==='msg'||mq==='fb'){ history.replaceState(null,'',location.pathname+location.hash); setTimeout(function(){ B.openMessages&&B.openMessages(mq); },2500); } var n=q0.get('n'); if(n){ ib.focus=n; history.replaceState(null,'',location.pathname+location.hash); } }catch(e){} })();
B.fromNotif=fromNotif;
var KI={good:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',press:'<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4M8 5.5L6 3M16 5.5L18 3"/>',wind:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
  sea:'<path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 14c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',trip:'<path d="M3 15h18l-2.5 4.5h-13z"/><path d="M7 15V9h7l3 6"/><path d="M10 9V5"/>',
  comm:'<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10z"/>',
  tool:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'};
function msgKind(x){ var k=String(x.kind||''), t=String(x.title||''), id=String(x.id||''); if(k==='msg'||/Απάντηση από την Alkyon|Reply from Alkyon/.test(t)) return 'msg'; if(k==='fb'||/^fb:/.test(id)||/Νέο μήνυμα χρήστη|New user message| απάντησε$/.test(t)) return 'fb'; return null; }
function kindOf(x){ var k=(x.kind||'')+' '+(x.title||''); if(/^comm|κοινότητ|community|liked|άρεσε|σχόλι|comment|❤/i.test(k)) return 'comm'; if(/pressure|πίεσ|press|turn|καμπ/i.test(k)) return 'press'; if(/head back|γυρίσεις|δύση|sunset|καύσιμ|fuel|καιρός χαλάει|weather is getting|weather watch|καταιγίδα|thunderstorm/i.test(k)) return 'trip'; if(/\bwind\b|άνεμ|ανέμ/i.test(k)) return 'wind'; /* 1.9.52: «window» δεν είναι άνεμος */ if(/good|ideal|καλή|καλές|good day|window|sim|ίδιες/i.test(k)) return 'good';
  if(/trip|έξοδ|battery|μπαταρ|sos|mob/i.test(k)) return 'trip'; if(/maint|συντήρ|🔧|άδεια|licen|lic/i.test(k)) return 'tool'; if(/sea|κύμα|wave|θάλασσ|καιρ|weather/i.test(k)) return 'sea'; return 'bell'; }
/* 1.9.52: το εικονίδιο φαίνεται ήδη αριστερά· το emoji στην αρχή του τίτλου έβγαινε δεύτερο εικονίδιο */
/* 1.10.6: ειδοποίηση που ήρθε στην άλλη γλώσσα (π.χ. πριν αλλάξεις γλώσσα) → ολόκληρη στη γλώσσα της εφαρμογής */
function NT(s){ try{ return window.AlkNotifTr?window.AlkNotifTr(s,B.LANG):s; }catch(e){ return s; } }
function ibTitle(t){ t=NT(t); return String(t||'').replace(/^(?:[\u2190-\u2BFF\u2600-\u27BF\uFE0F\u200D]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF]|\s)+/,''); }
function dayLab(iso){ var d=new Date(iso), t=new Date(), y=new Date(Date.now()-86400000); if(d.toDateString()===t.toDateString()) return T('Σήμερα','Today'); if(d.toDateString()===y.toDateString()) return T('Χθες','Yesterday'); return d.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric',month:'long'}); }
function fcAt(pl){ var a=ls.get('alkyon-places',[])||[], hit=a.filter(function(p){ return p&&p.lat!=null&&Math.abs(p.lat-pl.lat)<0.01&&Math.abs(p.lon-pl.lon)<0.01; })[0];
  if(!hit){ hit={id:'p'+Math.round(pl.lat*100)+'_'+Math.round(pl.lon*100),name:pl.name||T('Σημείο','Spot'),lat:+(+pl.lat).toFixed(4),lon:+(+pl.lon).toFixed(4),watch:false}; a.unshift(hit); ls.set('alkyon-places',a.slice(0,10)); }
  ls.set('alkyon-fcsel',hit.id); location.hash='#forecast'; }
/* 1.9.28: «Καλές μέρες για ψάρεμα» ανοιχτή: μία γραμμή ανά μέρα (μέρα, βαθμός, ώρα) και από κάτω οι συνθήκες, αντί για ένα συνεχές κείμενο.
   Το σημείο γράφεται μία φορά όταν είναι το ίδιο σε όλες. */
function goodRows(txt){
  var L=String(txt).split('\n'), rows=[], re=/^(.+?): (.+?) · (?:δείκτης|score) (\d+) · (\d\d:\d\d–\d\d:\d\d)$/;
  for(var i=0;i<L.length;i++){ var m=re.exec(L[i].trim()); if(m){ rows.push({pl:m[1],day:m[2],sc:+m[3],win:m[4],why:''}); } else if(rows.length&&/^\s+\S/.test(L[i])) rows[rows.length-1].why=L[i].trim(); else return null; }
  if(rows.length<1) return null;
  var one=rows.every(function(r){ return r.pl===rows[0].pl; }), gen=/^(Σημείο χάρτη|Map point|Σημείο πρόγνωσης|Forecast point|Η θέση μου|My location)$/; /* m-fcpoint */
  return h('span',{class:'ibgood'},one&&!gen.test(rows[0].pl)?h('small',{class:'ibpl',text:'📍 '+rows[0].pl}):null,rows.map(function(r){
    return h('span',{class:'ibday'},h('span',{class:'ibd1'},h('span',{class:'ibsc '+(function(L){ return r.sc>=L.good?'g':r.sc>=L.fair?'m':'b'; })((window.AlkyonScore&&window.AlkyonScore.levels?window.AlkyonScore.levels():{vgood:59,good:56,fair:50})),text:String(r.sc)}),h('strong',{text:r.day}),h('span',{class:'ibw',text:r.win}),!one?h('small',{text:' · '+r.pl}):null),r.why?h('small',{class:'ibwhy',text:r.why.charAt(0).toUpperCase()+r.why.slice(1)}):null); })); }
function ibDraw(){ var r=ib.root; if(!r) return; var page=h('div',{class:'page'}), s0=ib.seen;
  page.append(h('div',{class:'top'},h('div',{style:{display:'flex',alignItems:'center',gap:'12px'}},h('a',{class:'iconbtn',href:'#map','aria-label':T('Πίσω','Back'),html:B.iconSvg('back')}),h('h1',{class:'lt',text:T('Ειδοποιήσεις','Notifications')})),h('a',{class:'iconbtn',href:'#alerts','aria-label':T('Ρυθμίσεις ειδοποιήσεων','Notification settings'),html:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'})));
  var n=nt(); if(!n.on) page.append(h('a',{class:'card ibon',href:'#alerts'},h('span',{class:'ibic',html:'<svg viewBox="0 0 24 24">'+KI.bell+'</svg>'}),h('span',{class:'tx'},h('b',{text:T('Οι ειδοποιήσεις πρόγνωσης είναι κλειστές','Forecast alerts are off')}),h('small',{text:T('Πάτα για να τις ανοίξεις: καλές μέρες, αλλαγές πίεσης και ανέμου.','Tap to turn them on: good days, pressure and wind changes.')})),B.icon('chev')));
  if(hist==null){ page.append(h('div',{class:'sk',style:{height:'200px',marginTop:'8px'}})); r.replaceChildren(page); loadHist(); return; }
  if(!hist.length){ page.append(h('div',{class:'card empty'},h('h3',{text:T('Δεν υπάρχουν ειδοποιήσεις ακόμα','No notifications yet')}),h('p',{text:T('Εδώ θα βλέπεις κάθε ειδοποίηση: καλές μέρες για ψάρεμα, πίεση, άνεμο, καιρό στην έξοδο και υπενθυμίσεις.','Here you will see every notification: good fishing days, pressure, wind, weather on a trip and reminders.')}))); r.replaceChildren(page); return; }
  var last='', l=null;
  hist.slice(0,120).forEach(function(x,i){ var dl=dayLab(x.at); if(dl!==last){ last=dl; page.append(h('h3',{class:'listh',text:dl})); l=h('div',{class:'list'}); page.append(l); }
    var k=kindOf(x), id=String(x.at)+i, foc=ib.focus&&x.id&&(String(x.id)===ib.focus||String(x.id).slice(-ib.focus.length-1)==='|'+ib.focus); if(foc){ ib.open[id]=true; ib.focusEl=id; } var open=!!ib.open[id], unread=String(x.at)>s0, txt=NT(x.full||x.body||'');
    l.append(h('button',{type:'button',class:'li ibrow'+(unread?' new':'')+(ib.focusEl===id?' ibfoc':''),'data-ib':id,'aria-expanded':String(open),onclick:function(){ if(k==='comm'){ location.hash='#community'; return; } var mk=msgKind(x); if(mk&&B.openMessages){ B.openMessages(mk); return; } /* 1.14.14: μήνυμα → ανοίγει τα μηνύματα */ /* 1.9.39: like/σχόλιο → ανοίγει την Κοινότητα */ ib.open[id]=!open; ibDraw(); }},
      h('span',{class:'ibic k-'+k,html:'<svg viewBox="0 0 24 24" aria-hidden="true">'+KI[k]+'</svg>'}),
      h('span',{class:'tx'},h('b',{text:ibTitle(x.title)||T('Ειδοποίηση','Notification')}),txt?(open&&goodRows(txt)||h('small',{class:open?'full':'',text:txt})):null),
      h('span',{class:'when',text:new Date(x.at).toLocaleTimeString(EN?'en-GB':'el-GR',{hour:'2-digit',minute:'2-digit'})})));
    /* 1.1.0: ανοιχτή ειδοποίηση με τοποθεσία → πρόγνωση εκεί ή χάρτης */
    var pl=x.place&&typeof x.place==='object'&&x.place.lat!=null?x.place:null;
    if(open&&pl) l.append(h('div',{class:'ibacts'},h('button',{class:'btn sm pri',type:'button',text:T('Πρόγνωση εκεί','Forecast there'),onclick:function(){ fcAt(pl); }}),h('button',{class:'btn sm',type:'button',text:T('Στον χάρτη','On the map'),onclick:function(){ if(B.mapGo) B.mapGo(+pl.lat,+pl.lon,12,null,{lab:pl.name||null,sea:true}); else location.hash='#map'; }})));
    else if(open&&!pl&&/good|καλ/i.test((x.kind||'')+(x.title||''))) l.append(h('div',{class:'ibacts'},h('a',{class:'btn sm pri',href:'#forecast',text:T('Άνοιγμα Πρόγνωσης','Open Forecast')})));
  });
  page.append(h('p',{class:'foot',text:T('Πάτα μια ειδοποίηση για όλο το κείμενο και για να δεις την πρόγνωση ή τον χάρτη εκεί.','Tap a notification for the full text and to see the forecast or map there.')}));
  r.replaceChildren(page);
  if(ib.focus&&hist&&hist.length){ var fe=ib.focusEl&&r.querySelector('[data-ib="'+ib.focusEl+'"]'); if(fe) setTimeout(function(){ try{ fe.scrollIntoView({block:'center',behavior:'smooth'}); }catch(x){} },60); ib.focus=null; ib.focusEl=null; } }
B.view('inbox',{title:T('Ειδοποιήσεις','Notifications'),mount:function(el){ ib.root=el; ib.seen=seenAt(); hist=null; ibDraw(); ls.set('alkyon-inbox-seen',new Date().toISOString()); B.emit('inbox'); },unmount:function(){ ib.root=null; },resume:function(){ ibDraw(); }});
B.view('alerts',{title:T('Ειδοποιήσεις','Alerts'),mount:function(el){ root=el; hist=null; msg=''; draw(); },unmount:function(){ root=null; },resume:function(){ draw(); }});
})();
