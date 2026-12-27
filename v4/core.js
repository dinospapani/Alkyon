/* Alkyon 4 · πυρήνας: γλώσσα, αποθήκευση, γεγονότα, δημιουργία στοιχείων, θέση.
   Τα δεδομένα είναι κοινά με την κλασική έκδοση (ίδια κλειδιά localStorage, ίδια μορφή εγγραφών). */
/* 1.8.33: append/prepend/replaceChildren αγνοούν null/undefined/false. Ο DOM γράφει αλλιώς «null» στην οθόνη
   (π.χ. «Όρια ασφαλείας: null», «Αναγνώριση ψαριού: null») όπου ένα προαιρετικό στοιχείο δεν υπάρχει. */
(function(){ ['append','prepend','replaceChildren'].forEach(function(m){ [Element.prototype,DocumentFragment.prototype].forEach(function(P){ var o=P[m]; if(!o||o.__alk) return;
  var f=function(){ var a=[]; for(var i=0;i<arguments.length;i++){ var x=arguments[i]; if(x!=null&&x!==false) a.push(x); } return o.apply(this,a); }; f.__alk=1; P[m]=f; }); }); })();
(function(){
'use strict';

/* ---------- γλώσσα ---------- */
var LANG='en';
try{ LANG=localStorage.getItem('alkyon-lang')||'en'; /* 1.12.3: προεπιλογή Αγγλικά (το migrate.js κρατά Ελληνικά για τους παλιούς χρήστες) */ }catch(e){}
if(LANG!=='el'&&LANG!=='en') LANG='el';
window.LANG=LANG;
document.documentElement.lang=LANG;
var EN=LANG==='en';
/* 1.14.43: στα αγγλικά τα εισαγωγικά είναι “ ” και όχι « » */
function T(el,en){ return EN?((typeof en==='string'&&en.indexOf('\u00ab')>=0)?en.replace(/\u00ab/g,'\u201c').replace(/\u00bb/g,'\u201d'):en):el; }

/* ---------- αποθήκευση ---------- */
var ls={
  get:function(k,d){ try{ var v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
  /* m-store-guard (17/12/2026): επιστρέφει true/false· πριν το σφάλμα (γεμάτος χώρος, ιδιωτική λειτουργία) χανόταν σιωπηλά και η φόρμα έλεγε «Αποθηκεύτηκε» */
  set:function(k,v){ var j; try{ j=JSON.stringify(v); localStorage.setItem(k,j); return true; }catch(e){ try{ if(window.AK&&window.AK._lsFail) window.AK._lsFail(k,j?j.length:0,e); }catch(x){} return false; } },
  raw:function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
};
/* εγγραφές (ψάρια, έξοδοι, σημεία, εξοπλισμός): μόνο ανάγνωση σε αυτή τη φάση· η κλασική έκδοση κάνει τον συγχρονισμό */
var KINDS=['bites','trips','spots','tackle'];
function records(kind){ var a=ls.get('alkyon-'+kind,[]); return Array.isArray(a)?a:[]; }

/* ---------- γεγονότα ---------- */
var bus=document.createElement('i');
function on(n,f){ bus.addEventListener(n,function(e){ f(e.detail); }); }
function emit(n,d){ bus.dispatchEvent(new CustomEvent(n,{detail:d})); }
/* αλλαγές από την κλασική έκδοση σε άλλη καρτέλα του browser */
window.addEventListener('storage',function(e){ if(!e.key) return; emit('store',e.key); });

/* ---------- στοιχεία ---------- */
var SVGNS='http://www.w3.org/2000/svg';
function h(tag,props){
  var el=document.createElement(tag);
  if(props) for(var k in props){ var v=props[k]; if(v==null||v===false) continue;
    if(k==='class') el.className=v;
    else if(k==='text') el.textContent=v;
    else if(k==='html') el.innerHTML=v;
    else if(k.slice(0,2)==='on'&&typeof v==='function') el.addEventListener(k.slice(2),v);
    else if(k==='style'&&typeof v==='object') Object.assign(el.style,v);
    else if(k==='data') for(var d in v) el.dataset[d]=v[d];
    else el.setAttribute(k,v===true?'':v); }
  for(var i=2;i<arguments.length;i++) add(el,arguments[i]);
  return el;
}
function add(el,c){ if(c==null||c===false) return; if(Array.isArray(c)){ c.forEach(function(x){ add(el,x); }); return; } el.appendChild(typeof c==='object'?c:document.createTextNode(String(c))); }
function s(tag,attrs){ var el=document.createElementNS(SVGNS,tag); for(var k in attrs||{}) el.setAttribute(k,attrs[k]); for(var i=2;i<arguments.length;i++) add(el,arguments[i]); return el; }

/* ---------- μορφοποίηση ---------- */
function pad(n){ return (n<10?'0':'')+n; }
function hm(min){ min=((Math.round(min)%1440)+1440)%1440; return pad(Math.floor(min/60))+':'+pad(min%60); }
var DAYS=EN?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']:['Κυριακή','Δευτέρα','Τρίτη','Τετάρτη','Πέμπτη','Παρασκευή','Σάββατο'];
var DAYS3=EN?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'];
var MONTHS=EN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μαρ','Απρ','Μαΐ','Ιουν','Ιουλ','Αυγ','Σεπ','Οκτ','Νοε','Δεκ'];
function dateParts(iso){ var d=new Date(iso+'T12:00:00Z'); return {dow:d.getUTCDay(),day:d.getUTCDate(),mon:d.getUTCMonth()}; }
function dayName(iso,today){
  if(today){ if(iso===today) return T('Σήμερα','Today'); var t=new Date(today+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()+1); if(iso===t.toISOString().slice(0,10)) return T('Αύριο','Tomorrow'); }
  return DAYS[dateParts(iso).dow];
}
function dateShort(iso){ var p=dateParts(iso); return p.day+' '+MONTHS[p.mon]; }
function num(v,d){ if(v==null||isNaN(v)) return '–'; var r=(+v).toFixed(d==null?0:d); return EN?r:r.replace('.',','); }

/* ---------- θέση ---------- */
/* η τελευταία γνωστή θέση: πρώτα από αυτή την έκδοση, μετά από την κλασική (alkyon-cond) */
function lastPos(){
  var a=ls.get('alkyon-v4-pos',null); if(a&&typeof a.lat==='number') return a;
  var c=ls.get('alkyon-cond',null); if(c&&typeof c.lat==='number') return {lat:c.lat,lon:c.lon,t:0};
  return null;
}
function locate(timeout){
  return new Promise(function(res){
    if(!navigator.geolocation){ res(lastPos()); return; }
    var done=false, fin=function(p){ if(done) return; done=true; res(p); };
    setTimeout(function(){ fin(lastPos()); },(timeout||9000)+500);
    navigator.geolocation.getCurrentPosition(function(p){
      var v={lat:+p.coords.latitude.toFixed(5),lon:+p.coords.longitude.toFixed(5),t:Date.now()}; ls.set('alkyon-v4-pos',v); try{ if(window.AK&&window.AK.unitsCountry) window.AK.unitsCountry(); }catch(e){} fin(v);
    },function(){ fin(lastPos()); },{enableHighAccuracy:false,maximumAge:10*60000,timeout:timeout||9000});
  });
}

/* ---------- προφίλ ψαρέματος ---------- */
var PROF={boat:T('Βάρκα','Offshore'),shore:T('Στεριά','Shore'),lake:T('Λίμνη','Lake'),spear:T('Ψαροντούφεκο','Spearfishing')};
/* trip-type (1.14.172, Dinos 21:51): κάθε έξοδος έχει δικό της τύπο (βάρκα/ακτή/λίμνη/ψαροντούφεκο, επιλογή στην έναρξη).
   prof() = ο τύπος της ενεργής εξόδου, αλλιώς ο τύπος του Προφίλ (profBase). Οι ρυθμίσεις και ο server κρατούν το profBase. */
function profBase(){ var p=ls.raw('alkyon-fprof'); return PROF[p]?p:'boat'; }
var tpMemo={r:undefined,p:null};
function tripProf(){ var r=ls.raw('alkyon-safe'); if(r!==tpMemo.r){ tpMemo.r=r; var p=null, x=null; try{ var s=r&&JSON.parse(r); if(s&&s.active&&PROF[s.prof]){ p=s.prof; x=s.ctx&&s.ctx.p||null; } }catch(e){} tpMemo.p=p; tpMemo.x=x; } return tpMemo.p; }
/* trip-type-form (1.14.177, Dinos 7/12 01:57 «ναι»): στη φόρμα έναρξης εξόδου τα κομμάτια χτίζονται με τον τύπο που διάλεξες («Από πού ψαρεύεις;»),
   όχι με τον τύπο του Προφίλ. withProf(p,fn): ΜΟΝΟ συγχρονικά, για το χτίσιμο/ξαναζωγράφισμα αυτών των κομματιών· μετά επιστρέφει όπως ήταν. */
var profTmp=null;
function prof(){ return tripProf()||profTmp||profBase(); }
/* m-open-wave: ΕΝΑΣ έλεγχος «από σκάφος» (έξοδος που τρέχει, αλλιώς Προφίλ). Από σκάφος τα όρια κρίνονται με το κύμα ανοιχτά (waveOff)· το q.wave είναι μειωμένο κοντά στην ακτή. Από στεριά και σε λίμνη μένει το τοπικό */
function fromBoat(){ var p=prof(); if(p==='boat') return true; if(p!=='spear') return false; if(tripProf()&&tpMemo.x) return tpMemo.x!=='shore'; /* ψαροντούφεκο: από πού βγήκες το λέει η έξοδος, όχι το Προφίλ */ try{ return !!(AK.fishSide&&AK.fishSide()==='boat'); }catch(e){ return false; } }
function limWave(q,boat){ return boat&&q.waveOff!=null?q.waveOff:q.wave; }
/* εκτός ορίων: ό,τι έκρινε η πρόγνωση (safe) Ή ανοιχτό κύμα πάνω από το όριο, όταν η έξοδος είναι από σκάφος και το Προφίλ δεν ήταν */
function limBad(q,L,boat){ if(q.safe===false) return true; var v=limWave(q,boat); return !!(boat&&L&&v!=null&&v>L.wave); }
function withProf(p,fn){ var o=profTmp; profTmp=PROF[p]?p:null; try{ return fn(); }finally{ profTmp=o; } }

/* m-fc-fix2 #4 (Dinos 16/12 15:02 «α»): ΕΝΑ σημείο για τα γράμματα πυξίδας του ανέμου (από πού έρχεται): Β, ΒΑ… / N, NE…· ίδια στην Πρόγνωση και στον Χάρτη, όχι ονόματα ανέμων */
var COMP8=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function comp8(dir){ return dir==null||!isFinite(dir)?'':COMP8[Math.round(((dir%360)+360)%360/45)%8]; }
window.AK={fromBoat:fromBoat,limWave:limWave,limBad:limBad,comp8:comp8,COMP8:COMP8,LANG:LANG,EN:EN,T:T,ls:ls,records:records,KINDS:KINDS,on:on,emit:emit,h:h,s:s,pad:pad,hm:hm,dayName:dayName,dateShort:dateShort,DAYS3:DAYS3,num:num,lastPos:lastPos,locate:locate,prof:prof,withProf:withProf,profBase:profBase,tripProf:tripProf,PROF:PROF,
  classic:function(q){ return '../'+(q||''); }};   /* 1.10.11: το classic.html αφαιρέθηκε· η ρίζα κάνει την ίδια ανακατεύθυνση */
/* native-files (1.14.134): ΜΙΑ συνάρτηση για κάθε «κατέβασμα» αρχείου (αντίγραφο, CSV, εξοπλισμός, κάρτα…).
   Στην εφαρμογή (Android και iPhone) το <a download> δεν κάνει τίποτα μέσα στο WebView: το αρχείο γράφεται στην cache
   (native.js, σε κομμάτια) και ανοίγει το μενού του συστήματος («Αποθήκευση στη συσκευή», Drive, Αρχεία, email…).
   Στο web μένει το κανονικό κατέβασμα. Επιστρέφει 'shared' | 'cancel' (ο χρήστης έκλεισε το μενού) | 'dl' (web). */
window.AK.saveFile=function(name,data,type,title){
  var bl=(typeof Blob!=='undefined'&&data instanceof Blob)?data:new Blob([data],{type:type||'application/octet-stream'});
  if(window.AKN&&window.AKN.files&&navigator.share){ var f; try{ f=new File([bl],name,{type:bl.type||type||''}); }catch(e){ f=bl; try{ f.name=name; }catch(x){} }
    return navigator.share({files:[f],title:title||name}).then(function(){ return 'shared'; },function(e){ if(e&&e.name==='AbortError') return 'cancel'; throw e; }); }
  var a=document.createElement('a'), u=URL.createObjectURL(bl); a.href=u; a.download=name; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); },1500); return Promise.resolve('dl'); };
/* v31z542: χωροκατακτητικά τοξικά (λαγοκέφαλοι) και «έφαγε το δόλωμα / έκοψε»: καταγράφονται, αλλά δεν μετράνε ως ψάρια */
var PEST_L=['Lagocephalus sceleratus','Lagocephalus lagocephalus','Lagocephalus suezensis','Lagocephalus spadiceus','Torquigener flavimaculosus','Sphoeroides pachygaster'];
window.AK.PEST_L=PEST_L;
(function(B){
/* nc265 (Part K 110 Α1, Dinos 13/12): ανατολή/δύση (ύψος −0,833°, ίδιοι τύποι χαμηλής ακρίβειας με το pwchart/bitewx, ~1′) και ώρες ψαρέματος
   στα φράγματα της Κύπρου: από 1 ώρα πριν την ανατολή ως 1 ώρα μετά τη δύση. Μόνο ενημέρωση· δεν αλλάζει κανέναν βαθμό ούτε αποθήκευση. */
function sunAltC(ms,lat,lon){ var RD=Math.PI/180, d=ms/86400000+2440587.5-2451545, M=(357.529+0.98560028*d)*RD, lam=(M/RD+1.9148*Math.sin(M)+0.02*Math.sin(2*M)+282.9372+4.70935e-5*d)*RD, e=(23.4393-3.6e-7*d)*RD; /* m-dams-look: το περιήλιο μετακινείται (0,46° από το 2000)· χωρίς αυτό οι ώρες έβγαιναν 1–2′ νωρίς. Σύγκριση με NOAA: κάτω από 5″ */
  var ra=Math.atan2(Math.sin(lam)*Math.cos(e),Math.cos(lam)), dec=Math.asin(Math.sin(e)*Math.sin(lam)), Hh=(280.46061837+360.98564736629*d)*RD+lon*RD-ra, ph=lat*RD;
  return Math.asin(Math.sin(ph)*Math.sin(dec)+Math.cos(ph)*Math.cos(dec)*Math.cos(Hh))/RD; }
B.sunRS=function(lat,lon,ms,day){ var d=new Date(ms==null?Date.now():ms), noon=(day?Date.parse(day+'T12:00:00Z'):Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12))-lon/15*3600000 /* day: μέρα Κύπρου, όχι του κινητού */, H=-0.833;
  function cross(a,b){ for(var i=0;i<30;i++){ var m=(a+b)/2; if((sunAltC(a,lat,lon)-H)*(sunAltC(m,lat,lon)-H)<=0) b=m; else a=m; } return Math.round((a+b)/2); }
  function find(dir){ var p=noon; for(var k=1;k<=72;k++){ var q=noon+dir*k*600000; if((sunAltC(p,lat,lon)-H)*(sunAltC(q,lat,lon)-H)<=0) return dir<0?cross(q,p):cross(p,q); p=q; } return null; }
  return {rise:find(-1),set:find(1)}; };
B.damHours=function(lat,lon,ms){ ms=ms==null?Date.now():ms; var s=B.sunRS(lat,lon,ms,cyDay(ms)); if(!s.rise||!s.set) return null; var a=Math.ceil((s.rise-3600000)/6e4)*6e4, b=Math.floor((s.set+3600000)/6e4)*6e4; /* ακέραιο λεπτό, προς τα μέσα */ return {a:a,b:b,ok:ms>=a&&ms<=b}; };
B.damHM=function(x){ var d=new Date(x); try{ return d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Nicosia'}); }catch(e){} /* μόνο φράγματα Κύπρου: ώρα Κύπρου */ return pad(d.getHours())+':'+pad(d.getMinutes()); };
/* r-cy-2027 (Dinos 27/12/2026): όροι υδατοφρακτών Κύπρου ανά έτος, ΕΝΑ σημείο για φόρμα και χάρτη. Πηγή: ΤΑΘΕ, «Όροι άδειας ερασιτεχνικής αλιείας σε
   υδατοφράκτες 2027» (PDF gov.cy, διαβάστηκε 27/12/2026). day = 'YYYY-MM-DD…' (του ψαριού ή, χωρίς τιμή, σήμερα στην Κύπρο). ask = έτος που δεν έχουμε ακόμη. */
var cyDay=function(ms){ try{ return new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Asia/Nicosia'}); }catch(e){ return ''; } };
B.damRules=function(day){ var d=/^\d{4}-\d\d-\d\d/.test(String(day||''))?String(day).slice(0,10):'', n=new Date(); if(!d) d=cyDay(n); if(!/^\d{4}-\d\d-\d\d$/.test(d)) d=n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate());
  var y=+d.slice(0,4), a=y>=2027; return {day:d,y:a?2027:2026,ask:y>2027?y:0,rods:a?2:1,zander:a?30:0,achnaShut:y<=2027&&d.slice(5)<'07-01'}; };
/* Άχνα και Πολεμίδια (ως 1,5 km από το σημείο του χάρτη): όλα τα ψάρια πίσω ζωντανά */
B.damBack=function(lat,lon){ if(lat==null||lon==null) return ''; var r='', P={achna:[35.055321,33.814307],pol:[34.7187,32.9888]};
  Object.keys(P).forEach(function(k){ var dy=(lat-P[k][0])*111.2, dx=(lon-P[k][1])*111.2*Math.cos(35*Math.PI/180); if(dx*dx+dy*dy<=2.25) r=k; }); return r; };
/* φράγμα Κύπρου εδώ; (τύπος «λίμνη» και θέση στην Κύπρο, ή χωρίς θέση με χώρα Κύπρο) */
B.damCy=function(lat,lon){ var r=lat!=null&&lon!=null&&window.AK&&AK.region?AK.region(lat,lon):null; if(r) return r==='cy'; try{ return (B.country?B.country():'')==='cy'; }catch(e){ return false; } };
/* m-dam-fc (Λ1, Dinos 27/12/2026): αυτός ο ΤΟΠΟΣ είναι φράγμα της Κύπρου; Ίδιος πίνακας με το DAMS του χάρτη (map-view.js φορτώνει αργότερα· ισότητα με unit test).
   Στενά επίτηδες: μόνο ως 0,8 km, ποτέ από το όνομα (ChatGPT P0 27/12: «Αργάκα», «Pomos», «Αγία Μαρίνα» είναι και παραλίες ~2 km από το φράγμα): θαλασσινό σημείο δεν χάνει ποτέ το κύμα του. */
var DAMP=[['Κούρης','Kouris',34.7278,32.9178,'open'],['Ασπρόκρεμμος','Asprokremmos',34.7259,32.5543,'open'],['Εύρετου','Evretou',34.9757,32.4727,'open'],['Κανναβιού','Kannaviou',34.9277,32.5878,'open'],['Καλαβασός','Kalavasos',34.803972,33.260517,'open'],['Λεύκαρα','Lefkara',34.8944,33.2956,'open'],['Διπόταμος','Dipotamos',34.851618,33.359274,'open'],['Γερμασόγεια','Germasogeia',34.7439,33.0843,'open'],['Άχνα','Achna',35.055321,33.814307,'seasonal'],['Κούκλια','Kouklia',35.1207,33.7606,'check'],['Αρμίνου','Arminou',34.8752,32.7371,'open'],['Πολεμίδια','Polemidia',34.7187,32.9888,'cr'],['Ταμασός','Tamasos',35.0167,33.2479,'open'],['Μαυροκόλυμπος','Mavrokolympos',34.8565,32.4058,'closed'],['Αργάκα','Argaka',35.0486,32.5022,'closed'],['Πώμος','Pomos',35.1449,32.5762,'open'],['Αγία Μαρίνα','Agia Marina',35.1170,32.5410,'open'],['Βυζακιά','Vyzakia',35.0615,33.0272,'closed'],['Ξυλιάτος','Xyliatos',35.0089,33.0372,'closed'],['Καλοπαναγιώτης','Kalopanagiotis',35.0061,32.8254,'closed'],['Λύμπια','Lympia',34.97518,33.41907,'closed'],['Κλήρου-Μαλούντα','Klirou-Malounta',35.0318,33.1727,'open'],['Σολέα','Solea',35.06836,32.90120,'closed'],['Καφιζής','Kafizes',35.0497,32.7890,'open'],['Λεύκα','Lefka',35.0657,32.8374,'open'],['Πρόδρομος','Prodromos',34.9488,32.8450,'open'],['Αραδίππου','Aradippou',34.9821,33.5369,'open'],['Παλαιχώρι','Palaichori',34.9278,33.1290,'closed']];
B.damPl=function(p){ if(!p||p.gps||p.id==='gps'||p.kind==='port'||p.lat==null||p.lon==null) return null; var b=null, bk=9;
  DAMP.forEach(function(d){ var dy=(p.lat-d[2])*111.2, dx=(p.lon-d[3])*111.2*Math.cos(35*Math.PI/180), k=Math.sqrt(dx*dx+dy*dy); if(k<bk&&k<=0.8){ b=d; bk=k; } }); return b; };
/* αποθηκευμένη πρόγνωση (alkyon-fc7): ταιριάζει με τον τόπο της; Φράγμα χωρίς σημάδι (παλιά έκδοση, με κύμα θάλασσας) ή θάλασσα με σημάδι φράγματος → όχι. sea=1: τη θέλει κάποιος για τη θάλασσα → ποτέ φράγμα */
B.damFcOk=function(c,sea){ if(!c||!c.fc) return false; var a=B.ls.get('alkyon-places',[]), p=(Array.isArray(a)?a:[]).filter(function(x){ return x&&x.id===c.id; })[0], dm=!!(p&&B.damPl(p)); return !!c.fc.dam===dm&&!(sea&&dm); };
/* 'open' | 'shut' | 'ask' εκείνη τη μέρα (ίδιος κανόνας με το damOn του χάρτη) */
B.damDay=function(d,day){ var R=B.damRules(day), k=d[4]; if(R.ask) return k==='closed'?'shut':'ask'; return k==='closed'||(k==='seasonal'&&R.achnaShut)?'shut':k==='check'?'ask':'open'; };
/* κείμενο ωρών για σήμερα (ή για τη μέρα του ms) */
B.damText=function(lat,lon,ms){ var w=B.damHours(lat==null?35:lat,lon==null?33:lon,ms); if(!w) return null;
  /* r-cy-2027: Άχνα 1/1–30/6 κλειστή → αυτό αντί για ώρες (Έναρξη, έξοδος)· b=Infinity: καμία «εκτός ωρών» */
  var R=B.damRules(ms==null?'':cyDay(ms)); if(R.ask) return {w:{a:-Infinity,b:Infinity,ok:true},shut:true,t:T('Δεν έχουμε ακόμη τους όρους φραγμάτων του '+R.ask+'. Έλεγξέ τους στο Τμήμα Αλιείας.','We do not have the '+R.ask+' reservoir terms yet. Check with the Department of Fisheries.')};
  if(B.damBack(lat,lon)==='achna'&&R.achnaShut) return {w:{a:-Infinity,b:Infinity,ok:true},shut:true,t:T('⚠ Η Άχνα είναι κλειστή για ψάρεμα από 1/1 έως και 30/6.','⚠ Achna is closed to fishing from 1 Jan to 30 Jun inclusive.')};
  return {w:w,t:T('Φράγματα Κύπρου: ψάρεμα μόνο από 1 ώρα πριν την ανατολή ως 1 ώρα μετά τη δύση','Cyprus reservoirs: fishing only from 1 hour before sunrise to 1 hour after sunset')+' ('+B.damHM(w.a)+'–'+B.damHM(w.b)+').'}; };
})(window.AK);
/* 1.11.0: χώρα από τη θέση: 'cy' Κύπρος, 'gr' Ελλάδα, αλλιώς null. Χοντρικά όρια· τα τουρκικά παράλια του Αιγαίου εξαιρούνται. */
window.AK.region=function(lat,lon){ if(lat==null||lon==null||isNaN(lat)||isNaN(lon)) return null; lat=+lat; lon=+lon;
  if(lat>34.4&&lat<35.8&&lon>32.1&&lon<34.7) return 'cy';
  if(lat<34.75||lat>41.8||lon<19.2||lon>29.8) return null;
  if(lat>40.6&&lon>26.65) return null;                          /* Ανατολική Θράκη */
  if(lat>38.45&&lat<=40.6&&lon>26.64) return null;              /* απέναντι από Λέσβο (Αϊβαλί) */
  if(lat>38.15&&lat<=38.45&&lon>26.24) return null;             /* Τσεσμέ, απέναντι από Χίο */
  if(lat>37.3&&lat<=38.15&&lon>27.15) return null;              /* απέναντι από Σάμο */
  if(lat>36.93&&lat<=37.3&&lon>27.38) return null;              /* Αλικαρνασσός (η Κως φτάνει ~27,36) */
  if(lat>36.68&&lat<=36.93&&lon>27.45) return null;             /* χερσόνησος Δάτσας, Μαρμαρίς (η Σύμη είναι νοτιότερα) */
  if(lat>36.0&&lat<=36.68&&lon>28.3&&!(lat<36.17&&lon>29.5&&lon<29.62)) return null;   /* νότια παράλια Τουρκίας, εκτός Καστελλόριζου */
  return 'gr'; };
/* η χώρα του χρήστη. 1.11.4: ρύθμιση alkyon-country = 'auto' ή κωδικός ISO (cy, gr, it, …) από όλες τις χώρες.
   «Αυτόματα»: από την τελευταία θέση (cy, gr ή 'xx' = άλλη χώρα), αλλιώς η τελευταία γνωστή, αλλιώς '' (άγνωστη: ο Οδηγός ρωτάει). */
/* worldwide (1.14.118, audit §2.4): έξω από ΚΥ/ΕΛ, η χώρα της θέσης από το offline πλέγμα AlkyonCountry (country.js / country.bin).
   Μέχρι να φορτωθεί (μόνο την πρώτη φορά), η τελευταία χώρα που βρέθηκε για την ίδια περιοχή, αλλιώς 'xx'. Ανοιχτή θάλασσα: 'xx'. */
function autoCountry(lat,lon){ var r=window.AK.region(lat,lon); if(r) return r; var key=Math.round(lat*10)+','+Math.round(lon*10), C=window.AlkyonCountry, v=C&&C.at?C.at(lat,lon):null;
  if(v==null){ var m=ls.get('alkyon-country-at',null); return m&&m.k===key&&/^[a-z]{2}$/.test(m.c)?m.c:'xx'; }
  v=/^[a-z]{2}$/.test(v)?v:'xx'; ls.set('alkyon-country-at',{k:key,c:v}); return v; }
window.AK.country=function(){ var c=ls.get('alkyon-country','auto'); if(c&&c!=='auto'&&/^[a-z]{2}$/.test(c)) return c; var p=lastPos(); if(p&&typeof p.lat==='number'){ var r=autoCountry(p.lat,p.lon); ls.set('alkyon-country-last',r); return r; } return ls.get('alkyon-country-last','')||''; };
/* η χώρα όπου βρίσκεται ένα σημείο (π.χ. το ψάρι), ανεξάρτητα από τη ρύθμιση: 'cy', 'gr', κωδικός ISO, 'xx' (ανοιχτή θάλασσα / άγνωστη) ή null (δεν φορτώθηκε ακόμα) */
/* r-a1 Α (Dinos 15/12/2026 21:06 «Ναι»): αστακοί στη Μεσόγειο της ΕΕ — Καν. (ΕΕ) 2019/1241, Παράρτημα IX (ίδιο και το ΤΑΘΕ Κύπρου «Το μέγεθος μετρά»):
   Palinuridae 90 mm μήκος κελύφους (CL)· Homarus gammarus 105 mm CL ή 300 mm ολικό (TL). Η φόρμα ζητά ολικό μήκος: για τον Palinurus το 24 cm είναι
   ΕΚΤΙΜΗΣΗ (όχι νόμος) και το κείμενο το λέει. Χώρες: ΚΥ, ΕΛ, ΙΤ, ΚΡ, ΜΤ, ΣΛ ολόκληρες· ΙΣ/ΓΑ μόνο οι ακτές της Μεσογείου. Άλλες χώρες: r-species. */
window.AK.lobsterLaw=function(la,cc,lat,lon){ la=String(la||''); var k=/^Palinur/.test(la)?'pal':la==='Homarus gammarus'?'hom':''; if(!k) return null;
  cc=String(cc||'').toLowerCase(); var med=/^(cy|gr|it|hr|mt|si)$/.test(cc)||(cc==='es'&&lat!=null&&+lon>-5.6&&+lat<42.9&&+lat>35)||(cc==='fr'&&lat!=null&&+lat<43.8&&+lon>3); if(!med) return null;
  return k==='pal'?{k:k,cl:9,tl:24,est:true}:{k:k,cl:10.5,tl:30,est:false}; };
window.AK.countryAt=function(lat,lon){ if(lat==null||lon==null||isNaN(lat)||isNaN(lon)) return null; var r=window.AK.region(+lat,+lon); if(r) return r; var C=window.AlkyonCountry, v=C&&C.at?C.at(+lat,+lon):null; return v==null?null:(/^[a-z]{2}$/.test(v)?v:'xx'); };
/* μονάδες καιρού: η χώρα δίνει την αρχική προεπιλογή (units.js). Ξαναελέγχεται όταν φορτωθεί το πλέγμα χωρών ή αλλάξει η χώρα/θέση. */
function unitsCountry(){ try{ var U=window.AlkyonUnits; if(U&&U.country&&U.country(window.AK.country())) emit('store','alkyon-units'); }catch(e){} }
window.AK.unitsCountry=unitsCountry;
window.addEventListener('alkyon-country',unitsCountry);
on('store',function(k){ if(k==='alkyon-country'||k==='alkyon-v4-pos') unitsCountry(); });
unitsCountry();
/* όλες οι χώρες (ISO 3166-1), με ονόματα από τον browser (Intl.DisplayNames) στη γλώσσα της εφαρμογής */
window.AK.COUNTRIES='ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw'.split(' ');
/* 1.14.62: η επιλογή γλώσσας (Ελληνικά/English) φαίνεται μόνο σε όποιον ψαρεύει στην Κύπρο ή την Ελλάδα (χώρα που διάλεξε ή θέση),
   έχει ήδη τα Ελληνικά ή έχει ελληνικό κινητό. Σε όλους τους άλλους η εφαρμογή είναι απλώς αγγλική. */
window.AK.langChoice=function(){ try{ if(LANG==='el') return true; var A=window.AK, c=A.ls.get('alkyon-country','auto'); if(c==='cy'||c==='gr') return true;
  if(c==='auto'){ var p=A.ls.get('alkyon-v4-pos',null), r=p&&typeof p.lat==='number'?A.region(p.lat,p.lon):null; if(r==='cy'||r==='gr') return true; }
  return (navigator.languages||[navigator.language||'']).some(function(l){ return /^el\b/i.test(l||''); }); }catch(e){ return false; } };
window.AK.countryName=function(c){ if(!c) return ''; if(c==='xx') return EN?'Another country':'Άλλη χώρα'; if(c==='cy') return EN?'Cyprus':'Κύπρος'; if(c==='gr') return EN?'Greece':'Ελλάδα';
  try{ return new Intl.DisplayNames([EN?'en':'el'],{type:'region'}).of(c.toUpperCase())||c.toUpperCase(); }catch(e){ return c.toUpperCase(); } };
/* <select> με «Αυτόματα» και όλες τις χώρες, ταξινομημένες με το όνομα */
window.AK.countrySelect=function(cur,fn){ var A=window.AK, s=document.createElement('select'); s.className='ctrysel'; s.setAttribute('aria-label',EN?'Country':'Χώρα');
  var o=document.createElement('option'); o.value='auto'; o.textContent=EN?'Automatic (from your location)':'Αυτόματα (από τη θέση σου)'; s.appendChild(o);
  A.COUNTRIES.map(function(c){ return [c,A.countryName(c)]; }).sort(function(a,b){ return a[1].localeCompare(b[1],EN?'en':'el'); }).forEach(function(x){ var q=document.createElement('option'); q.value=x[0]; q.textContent=x[1]; s.appendChild(q); });
  s.value=cur&&cur!=='xx'?cur:'auto'; s.addEventListener('change',function(){ fn(s.value); unitsCountry(); }); return s; };
/* 1.10.11: υποδιαστολή στα ελληνικά. Ό,τι εμφανίζεται (κείμενο σελίδας και γραφήματα σε canvas) γράφει «1,5 m» αντί «1.5 m».
   Δεν αλλάζουν: αποθηκευμένα δεδομένα, πεδία που γράφεις (input/textarea), εκδόσεις (1.10.11), συντεταγμένες με 4+ δεκαδικά,
   λεπτά μοιρών (42.071′), ό,τι έχει κλάση .nodec. Τα αγγλικά μένουν με τελεία. */
var DEC=/(^|[^\d.,:\/\w])(\d+)\.(\d{1,3})(?![\d.'′°])/g;
/* route-safe/wrecks (3/12/2026): εκδόσεις αδειών μένουν με τελεία («CC-BY 4.0», «ODbL 1.0», «Licence v3.0») */
var LIC=/(CC[- ]BY(?:[- ]SA)?|ODbL|Licen[cs]e|OGL|GPL|MIT|Apache)\s?v?$/i;
function decEl(t){ return (t&&t.indexOf('.')>=0&&/\d\.\d/.test(t))?t.replace(DEC,function(m,a,b,c,off){ return LIC.test(t.slice(Math.max(0,off-14),off+a.length))?m:a+b+','+c; }):t; }
window.AK.decEl=decEl;
if(!EN){
  var SKIP='input,textarea,select,script,style,code,pre,.nodec,[contenteditable],.leaflet-control-attribution';
  var fixNode=function(n){ if(n.nodeType===3){ var e=n.parentElement; if(!e||e.closest(SKIP)) return; var v=n.nodeValue, w=decEl(v); if(w!==v) n.nodeValue=w; return; }
    if(n.nodeType!==1||n.closest&&n.closest(SKIP)) return; var tw=document.createTreeWalker(n,NodeFilter.SHOW_TEXT), x; while((x=tw.nextNode())) fixNode(x); };
  var startDec=function(){ fixNode(document.body); try{ new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var m=ms[i]; if(m.type==='characterData') fixNode(m.target); else for(var j=0;j<m.addedNodes.length;j++) fixNode(m.addedNodes[j]); } }).observe(document.body,{childList:true,subtree:true,characterData:true}); }catch(e){} };
  if(document.body) startDec(); else document.addEventListener('DOMContentLoaded',startDec);
  try{ var CP=CanvasRenderingContext2D.prototype; ['fillText','strokeText'].forEach(function(k){ var o=CP[k]; CP[k]=function(t){ var a=[].slice.call(arguments); if(typeof t==='string') a[0]=decEl(t); else if(typeof t==='number') a[0]=decEl(String(t)); return o.apply(this,a); }; }); }catch(e){}
}
window.AK.pest=function(b){ if(!b) return false; if(b.pest) return true; if(b.latin&&PEST_L.indexOf(b.latin)>=0) return true; return /λαγοκ[εέ]φαλ|κουνελ[οό]ψαρ|toadfish|puffer ?fish|lagocephalus|torquigener/i.test(b.species||''); };
/* fix-1214 Π (δίχτυ ασφαλείας): η σελίδα δεν πρέπει να μεγεθύνεται (μόνο ο χάρτης). Το iPhone δεν το σέβεται πάντα (π.χ. πεδίο < 16 px),
   οπότε: όχι χειρονομία μεγέθυνσης εκτός χάρτη, και αν παρ' όλα αυτά visualViewport.scale ≠ 1 → επαναφορά + μία καταγραφή στο app_errors με την οθόνη. */
try{ document.addEventListener('gesturestart',function(e){ if(!(e.target&&e.target.closest&&e.target.closest('.leaflet-container'))) e.preventDefault(); },{passive:false}); }catch(e){}
(function(){ var vv=window.visualViewport, told=false, busy=false; if(!vv) return;
  function fix(){ if(busy||!(vv.scale>1.02)) return; busy=true; var m=document.querySelector('meta[name=viewport]'), c=m&&m.getAttribute('content');
    if(m){ m.setAttribute('content',c.replace(/maximum-scale=[^,]*,?/,'')+',maximum-scale=1.0001'); setTimeout(function(){ m.setAttribute('content',c); busy=false; },60); } else busy=false;
    if(!told){ told=true; try{ var a=document.activeElement, f=a&&a.tagName&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)?a.tagName.toLowerCase()+(a.className?'.'+String(a.className).split(' ')[0]:'')+' '+getComputedStyle(a).fontSize:''; if(window.AlkyonErr&&AlkyonErr.report) AlkyonErr.report('page-zoom '+(Math.round(vv.scale*100)/100)+' '+(location.hash||'#')+(f?' · '+f:''),{src:'zoomguard'}); }catch(e){} } }
  vv.addEventListener('resize',fix); })();
})();
