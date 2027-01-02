/* Πίεση και άνεμος γύρω από το πιάσιμο (±30 λεπτά, γράφημα ±3 ωρών) και σελήνη στην κάρτα κάθε ψαριού.
   Τα δεδομένα είναι ωριαία από μοντέλο (Open-Meteo), με παρεμβολή ανά 30 λεπτά. Δεν είναι μέτρηση στο σημείο.
   Αποθηκεύονται στο ψάρι ως b.wx. Η σελήνη υπολογίζεται από την ακριβή ώρα του ψαριού. */
(function(){
'use strict';
var C={get Store(){ return window.AlkyonCore&&window.AlkyonCore.Store; }, get toast(){ return (window.AlkyonCore&&window.AlkyonCore.toast)||function(){}; }, biteMs:function(b){ return window.AlkyonCore.biteMs(b); }};
var EN=window.LANG==='en', T=function(el,en){ return EN?en:el; };
var HOUR=3600000, DAY=86400000, MIN=60000, K=6, N=2*K+1;
var SYN=29.530588853, REF=Date.UTC(2000,0,6,18,14);
var MOON=EN?['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']
           :['Νέα σελήνη','Αύξων μηνίσκος','Πρώτο τέταρτο','Αύξουσα','Πανσέληνος','Φθίνουσα','Τελευταίο τέταρτο','Φθίνων μηνίσκος'];
var COMP=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function dn(d){ return COMP[Math.round((((d%360)+360)%360)/45)%8]; }
function num(v){ return (typeof v==='number'&&isFinite(v))?v:null; }
function r1(v){ return v==null?null:Math.round(v*10)/10; }
function moonAt(ms){ var a=((ms-REF)/DAY)%SYN; if(a<0) a+=SYN; var f=a/SYN; return {i:window.AlkyonMoonIdx?AlkyonMoonIdx(f):Math.floor(f*8+0.5)%8,illum:(1-Math.cos(2*Math.PI*f))/2,age:a}; }
function moonTxt(ms){ var m=moonAt(ms); return '🌙 '+MOON[m.i]+' · '+T('φωτισμός ','illumination ')+Math.round(m.illum*100)+'% · '+T('ηλικία ','age ')+m.age.toFixed(1)+T(' ημέρες',' days'); }

/* ---------- 1.14.66: φεγγάρι και φως φεγγαριού την ώρα του ψαριού ----------
   Θέση σελήνης (ύψος, αζιμούθιο) για το ακριβές σημείο και λεπτό: σειρά χαμηλής ακρίβειας (~0,3°) με διόρθωση παράλλαξης και διάθλασης.
   Φως στη θάλασσα (0–100, 100 = πανσέληνος στο ζενίθ με καθαρό ουρανό) = φάση × ύψος × ατμόσφαιρα × διαπερατότητα νεφών.
   - Φάση: συνάρτηση φάσης της σελήνης, 10^(-0,4·(0,026·φ + 4e-9·φ⁴)), φ = γωνία φάσης σε μοίρες (η μισή σελήνη δίνει ~9% του φωτός της πανσελήνου, όχι 50%).
   - Ατμόσφαιρα: εξασθένηση 0,2 mag ανά αέρια μάζα (Kasten–Young), επί ημίτονο ύψους (οριζόντια επιφάνεια).
   - Νέφη: ανά στρώμα 1 − α·κάλυψη, α = 0,85 χαμηλά, 0,70 μεσαία, 0,30 ψηλά (τα ψηλά, λεπτά νέφη αφήνουν φως). Είναι εκτίμηση από ωριαίο μοντέλο ~10–25 km,
     όχι παρατήρηση: δεν μπορεί να πει αν ένα συγκεκριμένο σύννεφο ήταν μπροστά από το φεγγάρι εκείνο το λεπτό, μόνο πόσο πιθανό ήταν. */
var RD=Math.PI/180;
function jd0(ms){ return ms/DAY+2440587.5-2451545; }
function moonEq(d){ var T0=d/36525;
  var L=218.32+481267.881*T0+6.29*Math.sin((135.0+477198.87*T0)*RD)-1.27*Math.sin((259.3-413335.36*T0)*RD)+0.66*Math.sin((235.7+890534.22*T0)*RD)+0.21*Math.sin((269.9+954397.74*T0)*RD)-0.19*Math.sin((357.5+35999.05*T0)*RD)-0.11*Math.sin((186.5+966404.03*T0)*RD);
  var Bm=5.13*Math.sin((93.3+483202.02*T0)*RD)+0.28*Math.sin((228.2+960400.89*T0)*RD)-0.28*Math.sin((318.3+6003.15*T0)*RD)-0.17*Math.sin((217.6-407332.21*T0)*RD);
  var lam=L*RD, b=Bm*RD, e=(23.4393-3.6e-7*d)*RD;
  return {ra:Math.atan2(Math.sin(lam)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(lam)),dec:Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(lam)),lam:lam}; }
function sunEq(d){ var M=(357.529+0.98560028*d)*RD, lam=(M/RD+1.9148*Math.sin(M)+0.02*Math.sin(2*M)+180+102.9372)*RD, e=(23.4393-3.6e-7*d)*RD;
  return {ra:Math.atan2(Math.sin(lam)*Math.cos(e),Math.cos(lam)),dec:Math.asin(Math.sin(e)*Math.sin(lam)),lam:lam}; }
function altAz(q,d,lat,lon){ var H=(280.46061837+360.98564736629*d)*RD+lon*RD-q.ra, ph=lat*RD;
  var alt=Math.asin(Math.sin(ph)*Math.sin(q.dec)+Math.cos(ph)*Math.cos(q.dec)*Math.cos(H)), az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(ph)-Math.tan(q.dec)*Math.cos(ph))+Math.PI;
  return {alt:alt/RD,az:((az/RD)%360+360)%360}; }
function cloudT(c){ if(!c) return null; var f=function(v){ return v==null?null:Math.max(0,Math.min(1,v/100)); }, lo=f(c.lo), mi=f(c.mi), hi=f(c.hi), t=f(c.t);
  if(lo!=null&&mi!=null&&hi!=null) return (1-0.85*lo)*(1-0.70*mi)*(1-0.30*hi);
  if(t!=null) return 1-0.75*Math.pow(t,3.4); return null; }
function moonLight(ms,lat,lon,c){
  var d=jd0(ms), m=moonEq(d), su=sunEq(d), ma=altAz(m,d,lat,lon), sa=altAz(su,d,lat,lon);
  var alt=ma.alt-0.9507*Math.cos(ma.alt*RD); /* παράλλαξη: από το κέντρο της Γης στο σημείο του παρατηρητή */
  if(alt>-1) alt+=1.02/Math.tan((alt+10.3/(alt+5.11))*RD)/60; /* διάθλαση κοντά στον ορίζοντα */
  var el=((m.lam-su.lam)/RD%360+360)%360, ill=(1-Math.cos(el*RD))/2, phi=Math.abs(180-el), ph=Math.pow(10,-0.4*(0.026*phi+4e-9*Math.pow(phi,4)));
  var clear=0; if(alt>0){ var X=1/(Math.sin(alt*RD)+0.50572*Math.pow(alt+6.07995,-1.6364)); clear=100*ph*Math.pow(10,-0.4*0.2*(X-1))*Math.sin(alt*RD); }
  var tr=cloudT(c), light=tr==null?null:clear*tr, o={alt:r1(alt),az:Math.round(ma.az),ill:Math.round(ill*100),sun:r1(sa.alt),clear:r1(clear)};
  if(light!=null){ o.light=r1(light); o.tr=Math.round(tr*100); }
  if(c&&c.lo!=null&&c.mi!=null&&c.hi!=null) o.cov=Math.round(100*(1-(1-c.lo/100)*(1-c.mi/100)*(1-c.hi/100))); else if(c&&c.t!=null) o.cov=Math.round(c.t); /* πόσο πιθανό ήταν να είναι σύννεφο μπροστά από το φεγγάρι */
  return o; }
/* ---------- 1.14.67: πραγματική νέφωση από δορυφόρο (EUMETSAT, μάσκα νεφών Meteosat, ανά 15′, από 9/2020) ----------
   Για το σημείο και το τέταρτο της ώρας που πιάστηκε το ψάρι: αν ο δορυφόρος είδε σύννεφο πάνω από το σημείο, πόση νέφωση υπήρχε σε ακτίνα 10 km,
   και πόσο καλυμμένη ήταν η γραμμή προς το φεγγάρι (έως 12 km ύψος νεφών, δηλαδή έως 12/εφ(ύψος σελήνης) km προς το αζιμούθιό της).
   Όρια: εικονοστοιχείο ~4 km, τη νύχτα η μάσκα χάνει λεπτά ή χαμηλά νέφη, και η θέση ενός ψηλού νέφους στην εικόνα έχει μετατόπιση λίγων km.
   Καλύπτει Ευρώπη, Αφρική, Μέση Ανατολή (±70° από τον μεσημβρινό 0°). Η εικόνα βγαίνει ~30–45′ μετά, οπότε για φρέσκο ψάρι συμπληρώνεται αργότερα.
   Επιστρέφει Promise: αντικείμενο {t,pt,f,ray}, null = εκτός κάλυψης, undefined = δεν υπάρχει ακόμα εικόνα. */
var SAT='https://view.eumetsat.int/geoserver/ows';
function satCloud(lat,lon,ms,moon){
  if(Math.abs(lon)>70||Math.abs(lat)>70||ms<Date.UTC(2020,8,1)) return Promise.resolve(null);
  if(Date.now()-ms<50*MIN||typeof createImageBitmap!=='function') return Promise.resolve(undefined);
  var q=15*MIN, tq=Math.round(ms/q)*q, R=30, NP=41, dy=R/111.2, dx=dy/Math.cos(lat*RD);
  var u=SAT+'?service=WMS&version=1.1.1&request=GetMap&layers=msg_fes:clm&styles=&format=image/png&transparent=true&srs=EPSG:4326&width='+NP+'&height='+NP+'&bbox='+[lon-dx,lat-dy,lon+dx,lat+dy].map(function(v){ return v.toFixed(4); }).join(',')+'&time='+new Date(tq).toISOString().slice(0,19)+'Z';
  var ac=('AbortController' in window)?new AbortController():null, tm=setTimeout(function(){ if(ac) ac.abort(); },14000);
  return fetch(u,ac?{signal:ac.signal}:{}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.blob(); }).then(function(b){ return createImageBitmap(b); }).then(function(bm){
    var c=document.createElement('canvas'); c.width=NP; c.height=NP; var x=c.getContext('2d'); x.drawImage(bm,0,0); var d=x.getImageData(0,0,NP,NP).data, kmpx=2*R/(NP-1), mid=(NP-1)/2;
    function cls(px,py){ px=Math.round(px); py=Math.round(py); if(px<0||py<0||px>=NP||py>=NP) return -1; var o=(py*NP+px)*4; if(d[o+3]<50) return -1; return (d[o]>200&&d[o+1]>200&&d[o+2]>200)?1:0; } /* λευκό = σύννεφο, μπλε/πράσινο = καθαρός ουρανός, διάφανο = χωρίς δεδομένα */
    var n=0, cl=0; for(var py=0;py<NP;py++) for(var px=0;px<NP;px++){ if(Math.hypot(px-mid,py-mid)*kmpx>10) continue; var k=cls(px,py); if(k<0) continue; n++; cl+=k; }
    if(!n) return undefined; var o={t:tq,pt:Math.max(0,cls(mid,mid)),f:Math.round(100*cl/n)};
    if(moon&&moon.alt>5){ var dmax=Math.min(28,12/Math.tan(moon.alt*RD)), a=moon.az*RD, m=0, mc=0; for(var sdk=0;sdk<=dmax;sdk+=1.5){ var k2=cls(mid+Math.sin(a)*sdk/kmpx,mid-Math.cos(a)*sdk/kmpx); if(k2<0) continue; m++; mc+=k2; } if(m) o.ray=Math.round(100*mc/m); }
    return o; }).finally(function(){ clearTimeout(tm); }); }
/* το φως φεγγαριού ξαναϋπολογίζεται με την παρατήρηση: το ΑΝ υπήρχε σύννεφο προς το φεγγάρι το λέει ο δορυφόρος, το ΠΟΣΟ πυκνό ήταν το λέει το μοντέλο (χαμηλά/μεσαία/ψηλά) */
function applySat(wx){ var s=wx.s, m=wx.m, c=wx.c; if(!s||!m||s.ray==null||!(m.alt>0)) return; var a=0.6;
  if(c&&c.lo!=null&&(c.lo+c.mi+c.hi)>0) a=(0.85*c.lo+0.70*c.mi+0.30*c.hi)/(c.lo+c.mi+c.hi);
  var tr=1-a*s.ray/100; m.light=r1(m.clear*tr); m.tr=Math.round(tr*100); m.cov=s.ray; m.src='sat'; }
function lightWord(v){ return v==null?'':v<1?T('σκοτάδι','dark'):v<8?T('αχνό','faint'):v<30?T('μέτριο','moderate'):T('δυνατό','bright'); }
function skyTxt(wx,ms,lat,lon){
  var m=wx&&wx.m||(typeof lat==='number'?moonLight(ms,lat,lon,wx&&wx.c||null):null), c=wx&&wx.c, out=[];
  var sc=wx&&wx.s; if(sc){ var sd=new Date(sc.t); out.push(T('Δορυφόρος ','Satellite ')+('0'+sd.getHours()).slice(-2)+':'+('0'+sd.getMinutes()).slice(-2)+': '+(sc.pt?T('σύννεφο πάνω από το σημείο','cloud over the spot'):T('καθαρός ουρανός πάνω από το σημείο','clear sky over the spot'))+T(', νέφωση σε 10 km ',', cloud within 10 km ')+sc.f+'%'+(sc.ray!=null?T(', προς το φεγγάρι ',', towards the moon ')+(sc.ray>=67?T('καλυμμένο','covered'):sc.ray>=34?T('μισοκαλυμμένο','partly covered'):T('ανοιχτό','open'))+' ('+sc.ray+'%)':'')); }
  if(c&&c.t!=null) out.push(T('Μοντέλο: νέφωση ','Model: cloud ')+Math.round(c.t)+'%'+(c.lo!=null?' ('+T('χαμηλά ','low ')+Math.round(c.lo)+T(' · μεσαία ',' · mid ')+Math.round(c.mi)+T(' · ψηλά ',' · high ')+Math.round(c.hi)+')':''));
  if(m){ if(m.alt<=0) out.push(T('Φεγγάρι κάτω από τον ορίζοντα: χωρίς φως φεγγαριού','Moon below the horizon: no moonlight'));
    else { out.push(T('Φεγγάρι ','Moon ')+Math.round(m.alt)+'° '+T('πάνω από τον ορίζοντα, ','above the horizon, ')+dn(m.az));
      if(m.sun>-6) out.push(T('μέρα ή λυκόφως: το φως του φεγγαριού δεν μετρά','day or twilight: moonlight does not matter'));
      else if(m.light!=null) out.push(T('φως φεγγαριού στη θάλασσα ~','moonlight on the sea ~')+(m.light<1?'<1':Math.round(m.light))+'% ('+lightWord(m.light)+')'+(m.src!=='sat'&&m.cov!=null&&m.cov>=20?T(' · πιθανότητα σύννεφου μπροστά του ~',' · chance of cloud in front ~')+m.cov+'%':''));
      else out.push(T('χωρίς σύννεφα θα έφτανε ~','with a clear sky ~')+Math.round(m.clear)+'%'); } }
  return out.join(' · '); }

/* ---------- δεδομένα ---------- */
function getJson(url){
  var ac=('AbortController' in window)?new AbortController():null, t=setTimeout(function(){ if(ac) ac.abort(); },14000);
  return fetch(url,ac?{signal:ac.signal}:{}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).finally(function(){ clearTimeout(t); });
}
function iso(ms){ return new Date(ms).toISOString().slice(0,10); }
function lin(tm,arr,x){
  for(var i=0;i<tm.length-1;i++){ if(tm[i]<=x&&x<=tm[i+1]){ var a=num(arr[i]), b=num(arr[i+1]); if(a==null||b==null) return null; var f=(x-tm[i])/(tm[i+1]-tm[i]); return a+(b-a)*f; } }
  return null;
}
function ang(tm,arr,x){
  for(var i=0;i<tm.length-1;i++){ if(tm[i]<=x&&x<=tm[i+1]){ var a=num(arr[i]), b=num(arr[i+1]); if(a==null||b==null) return null; var f=(x-tm[i])/(tm[i+1]-tm[i]), r=Math.PI/180;
    var sx=Math.sin(a*r)*(1-f)+Math.sin(b*r)*f, cx=Math.cos(a*r)*(1-f)+Math.cos(b*r)*f; if(Math.abs(sx)+Math.abs(cx)<1e-6) return null; return ((Math.atan2(sx,cx)/r)+360)%360; } }
  return null;
}
/* Επιστρέφει Promise<wx|null>. Απορρίπτεται αν αποτύχει το δίκτυο, επιστρέφει null αν δεν υπάρχουν δεδομένα. */
function fetchWx(lat,lon,ms){
  if(typeof lat!=='number'||typeof lon!=='number'||!(ms>0)||ms>Date.now()+10*MIN) return Promise.resolve(null);
  var t0=ms-4*HOUR, t1=ms+4*HOUR, age=Date.now()-t0, recent=age<85*DAY, past=Math.min(92,Math.ceil(age/DAY)+1);
  var pos='latitude='+lat.toFixed(4)+'&longitude='+lon.toFixed(4)+'&timezone=GMT', hv='pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high';
  var url=recent?'https://api.open-meteo.com/v1/forecast?'+pos+'&hourly='+hv+'&past_days='+past+'&forecast_days=2&wind_speed_unit=kn'
                :'https://archive-api.open-meteo.com/v1/archive?'+pos+'&hourly='+hv+'&start_date='+iso(t0)+'&end_date='+iso(t1)+'&wind_speed_unit=kn';
  return getJson(url).then(function(j){
    var h=(j&&j.hourly)||{}, tm=(h.time||[]).map(function(t){ return Date.parse(t+'Z'); });
    if(!tm.length) return null;
    var P=[],W=[],G=[],D=[];
    for(var k=-K;k<=K;k++){ var x=ms+k*30*MIN;
      P.push(r1(lin(tm,h.pressure_msl||[],x))); W.push(r1(lin(tm,h.wind_speed_10m||[],x))); G.push(r1(lin(tm,h.wind_gusts_10m||[],x)));
      var d=ang(tm,h.wind_direction_10m||[],x); D.push(d==null?null:Math.round(d)); }
    if(P.every(function(v){ return v==null; })&&W.every(function(v){ return v==null; })) return null;
    /* 1.14.66: νέφωση (σύνολο και τρία ύψη) στο λεπτό του ψαριού, και φως φεγγαριού */
    var pc=function(k){ var v=lin(tm,h[k]||[],ms); return v==null?null:Math.round(Math.max(0,Math.min(100,v))); }, cl={t:pc('cloud_cover'),lo:pc('cloud_cover_low'),mi:pc('cloud_cover_mid'),hi:pc('cloud_cover_high')};
    if(cl.t==null) cl=null;
    return {v:1,t0:ms,la:Math.round(lat*1000)/1000,lo:Math.round(lon*1000)/1000,p:P,w:W,g:G,d:D,fc:ms+3*HOUR>Date.now(),c:cl,m:moonLight(ms,lat,lon,cl)};
  }).then(function(wx){ if(!wx) return wx; /* 1.14.67: και η παρατήρηση του δορυφόρου· αν αποτύχει, μένει το μοντέλο */
    /* 1.14.78: ο καιρός δεν περιμένει τον δορυφόρο πάνω από 2,5″. Αν αργήσει, ο καιρός δείχνεται αμέσως και ο δορυφόρος συμπληρώνεται την επόμενη φορά (η εικόνα μένει στη μνήμη του browser) */
    var late=new Promise(function(res){ setTimeout(function(){ res(undefined); },2500); });
    return Promise.race([satCloud(lat,lon,ms,wx.m).catch(function(){ return undefined; }),late]).then(function(sc){ if(sc!==undefined){ wx.s=sc; applySat(wx); } return wx; }).catch(function(){ return wx; }); });
}
function valid(b){ var w=b&&b.wx; return !!(w&&w.v===1&&w.t0===C.biteMs(b)&&typeof b.lat==='number'&&Math.abs(w.la-b.lat)<0.003&&Math.abs(w.lo-b.lon)<0.003); }

/* ---------- ουρά φόρτωσης ---------- */
var q=[], running=false, tried={};
function save(b,patch,ms0){
  var cur=(C.Store.get('bites')||[]).find(function(x){ return x.id===b.id; }); if(!cur) return Promise.resolve();
  if(ms0!=null&&C.biteMs(cur)!==ms0){ tried[b.id]=0; return Promise.resolve(); } /* m-tz-repair: άλλαξε η ώρα του όσο περιμέναμε → καιρός άλλης στιγμής, δεν γράφεται, ξαναζητιέται όταν ανοίξει */
  return C.Store.save('bites',Object.assign({},cur,patch));
}
/* τα πεδία που γράφονται στο ψάρι από το wx (κοινό με το m-tz-repair, v4/tzfix.js) */
function wxPatch(b,wx){
  var pt={wx:wx,wxNA:false}; /* 1.14.66: και στα πεδία του ψαριού, για στατιστικά και εξαγωγή */
      if(wx.c){ if(typeof wx.c.t==='number'){ pt.cloudPct=Math.round(wx.c.t); pt.cloud=wx.c.t<20?'clear':wx.c.t<70?'part':'over'; } else pt.cloud=wx.c.t; /* cond-v2 Α3: cloud πάντα λέξη, ο αριθμός στο cloudPct */ if(wx.c.lo!=null){ pt.cloudLo=wx.c.lo; pt.cloudMid=wx.c.mi; pt.cloudHi=wx.c.hi; } }
      if(wx.s){ pt.satCloud=wx.s.pt; pt.satCloudPct=wx.s.f; if(wx.s.ray!=null) pt.moonRay=wx.s.ray; }
      if(wx.m){ pt.moonAlt=wx.m.alt; pt.moonAz=wx.m.az; pt.moonIll=wx.m.ill; pt.sunAlt=wx.m.sun; if(wx.m.light!=null) pt.moonLight=wx.m.sun>-6?0:wx.m.light; if(wx.m.cov!=null) pt.moonCov=wx.m.cov; }
      /* Φάση 1 τεχνητών: φως στο βάθος, υπολογισμένο μία φορά και κρατημένο με το ψάρι (όχι για δίχτυα/παραγάδια) */
      try{ var AKx=window.AK; if(AKx&&AKx.lureLit&&!b.gear){ var lt=AKx.lureLit(Object.assign({},b,pt)); if(lt) pt.lit=lt; } }catch(e){}
  return pt; }
function pump(){
  if(running||!q.length) return; running=true; var b=q.shift();
  var ms0=C.biteMs(b); fetchWx(b.lat,b.lon,ms0).then(function(wx){
    if(wx) return save(b,wxPatch(b,wx),ms0);
    return save(b,{wxNA:true},ms0);
  }).then(function(){ refresh(b.id); }).catch(function(){ tried[b.id]=0; refresh(b.id); }).then(function(){ running=false; setTimeout(pump,350); });
}
function enqueue(b,force){
  if(typeof b.lat!=='number'||typeof b.lon!=='number') return;
  if(tried[b.id]&&!force) return; tried[b.id]=1;
  if(!q.some(function(x){ return x.id===b.id; })) q.push(b); pump();
}
function eligible(b){ var ms=C.biteMs(b); return typeof b.lat==='number'&&typeof b.lon==='number'&&ms<=Date.now()+10*MIN; }

/* ---------- κείμενα ---------- */
function W(kn){ try{ return window.AlkyonUnits.wind(kn); }catch(e){ return Math.round(kn)+' kn'; } }
function PR(h){ try{ return window.AlkyonUnits.press(h); }catch(e){ return Math.round(h*10)/10+' hPa'; } }
function sgn(v){ return v>0?'+':v<0?'−':''; }
function dPress(a,b){ if(a==null||b==null) return null; var d=b-a; var c=window.AlkyonUnits&&window.AlkyonUnits.cfg&&window.AlkyonUnits.cfg.press, u='hPa', k=1; if(c==='inhg'){ u='inHg'; k=0.02953; } else if(c==='mmhg'){ u='mmHg'; k=0.750062; }
  var x=d*k, dec=c==='inhg'?2:1; return sgn(Math.round(x*Math.pow(10,dec))/Math.pow(10,dec))+Math.abs(x).toFixed(dec)+' '+u; }
function dWind(a,b){ if(a==null||b==null) return null; var c=window.AlkyonUnits&&window.AlkyonUnits.cfg&&window.AlkyonUnits.cfg.wind, d=b-a;
  if(c==='bft'){ var bf=window.AlkyonUnits.bft, x=bf(b)-bf(a); return (x===0?'±0':sgn(x)+Math.abs(x))+' Bft'; }
  var k=c==='kmh'?1.852:c==='ms'?0.514444:c==='mph'?1.15078:1, u=c==='kmh'?'km/h':c==='ms'?'m/s':c==='mph'?'mph':'kn', x2=Math.round(d*k*10)/10;
  return (x2===0?'±0':sgn(x2)+Math.abs(x2))+' '+u; }
function turn(a,b){ if(a==null||b==null) return null; var d=((b-a+540)%360)-180; return d; }
function pt(wx,i){ return {p:wx.p[i],w:wx.w[i],g:wx.g[i],d:wx.d[i]}; }
function lineAt(lbl,x){
  var s=[]; if(x.p!=null) s.push(PR(x.p)); if(x.w!=null) s.push((x.d!=null&&x.w>=2?dn(x.d)+' ':'')+W(x.w)+(x.g!=null&&x.g>=x.w+4?' ('+T('ριπές ','gusts ')+W(x.g)+')':'')); return lbl+' '+s.join(' · ');
}
function brief(wx){
  var a=pt(wx,K-1), b=pt(wx,K+1), s=[];
  var dp=dPress(a.p,b.p); if(dp) s.push(T('Πίεση ','Pressure ')+dp);
  var dw=dWind(a.w,b.w); if(dw) s.push(T('Άνεμος ','Wind ')+dw);
  var tr=(a.d!=null&&b.d!=null&&a.w>=3&&b.w>=3)?turn(a.d,b.d):null; if(tr!=null&&Math.abs(tr)>=20) s.push(T('στροφή ','shift ')+Math.abs(Math.round(tr))+'°');
  return s.join(' · ');
}
function hhmm(ms,b){ var off=b.tz!=null?b.tz:null; if(off==null) return new Date(ms).toISOString().slice(11,16); return new Date(ms+off*MIN).toISOString().slice(11,16); }

/* ---------- γράφημα ---------- */
function chart(wx,b){
  var ns='http://www.w3.org/2000/svg', Wd=320, L=6, R=28, TP=10, H1=64, GAP=18, H2=52, AR=16, BT=14, Ht=TP+H1+GAP+H2+AR+BT;
  var mk=function(tag,at){ var e=document.createElementNS(ns,tag); Object.keys(at).forEach(function(k){ e.setAttribute(k,at[k]); }); return e; };
  var cs=getComputedStyle(document.documentElement), line=(cs.getPropertyValue('--sea')||'#2b7a8c').trim()||'#2b7a8c', mut=(cs.getPropertyValue('--muted')||'#6b7c86').trim()||'#6b7c86', ink=(cs.getPropertyValue('--ink')||'#999').trim()||'#999', wcol='#e8743b';
  var X=function(i){ return L+(Wd-L-R)*i/(N-1); };
  var pv=wx.p.filter(function(v){ return v!=null; }), pmn=pv.length?Math.min.apply(null,pv):1013, pmx=pv.length?Math.max.apply(null,pv):1013;
  if(pmx-pmn<2){ var m=(pmx+pmn)/2; pmn=m-1; pmx=m+1; }
  var Y1=function(v){ return TP+H1*(1-(v-pmn)/(pmx-pmn)); };
  var wTop=TP+H1+GAP, wv=wx.w.concat(wx.g).filter(function(v){ return v!=null; }), wmx=Math.max(8,Math.ceil((wv.length?Math.max.apply(null,wv):8)/2)*2);
  var Y2=function(v){ return wTop+H2*(1-v/wmx); };
  var svg=document.createElementNS(ns,'svg'); svg.setAttribute('viewBox','0 0 '+Wd+' '+Ht); svg.setAttribute('role','img'); svg.setAttribute('aria-label',T('Πίεση και άνεμος γύρω από το πιάσιμο','Pressure and wind around the catch')); svg.style.cssText='width:100%;height:auto;display:block;margin-top:6px';
  var txt=function(x,y,t,anc,sz,fill){ var e=mk('text',{x:x,y:y,'text-anchor':anc||'end','font-size':sz||8,fill:fill||mut}); e.textContent=t; svg.append(e); };
  svg.append(mk('rect',{x:X(K-1),y:TP-4,width:X(K+1)-X(K-1),height:Ht-BT-TP+2,fill:ink,'fill-opacity':.12}));
  svg.append(mk('line',{x1:X(K),x2:X(K),y1:TP-4,y2:Ht-BT-2,stroke:ink,'stroke-width':1,'stroke-dasharray':'3 2'}));
  var PU=window.AlkyonUnits, pl=function(h){ try{ return PU.pressP(h)[0]; }catch(e){ return Math.round(h); } }, wl=function(k){ try{ return PU.windP(k)[0]; }catch(e){ return Math.round(k); } };
  txt(L,TP-2,(PU&&PU.label?PU.label('press'):'hPa'),'start',8);
  [pmn,pmx].forEach(function(g){ svg.append(mk('line',{x1:L,x2:Wd-R,y1:Y1(g),y2:Y1(g),stroke:mut,'stroke-opacity':.25,'stroke-width':.5})); txt(Wd-R+3,Y1(g)+3,String(pl(g)),'start',8); });
  var path=function(arr,f){ var d='',pen=false; for(var i=0;i<arr.length;i++){ if(arr[i]==null){ pen=false; continue; } d+=(pen?'L':'M')+X(i).toFixed(1)+' '+f(arr[i]).toFixed(1); pen=true; } return d; };
  svg.append(mk('path',{d:path(wx.p,Y1),fill:'none',stroke:line,'stroke-width':2.2,'stroke-linejoin':'round','stroke-linecap':'round'}));
  [K-1,K+1].forEach(function(i){ if(wx.p[i]!=null) svg.append(mk('circle',{cx:X(i),cy:Y1(wx.p[i]),r:3.2,fill:line,stroke:'#fff','stroke-width':1})); });
  txt(L,wTop-4,(PU&&PU.label?PU.label('wind'):'kn'),'start',8,wcol);
  [0,wmx/2,wmx].forEach(function(g){ svg.append(mk('line',{x1:L,x2:Wd-R,y1:Y2(g),y2:Y2(g),stroke:mut,'stroke-opacity':.25,'stroke-width':.5})); txt(Wd-R+3,Y2(g)+3,String(wl(g)),'start',8,wcol); });
  var wd=path(wx.w,Y2); if(wd) svg.append(mk('path',{d:wd,fill:'none',stroke:wcol,'stroke-width':2.2,'stroke-linejoin':'round','stroke-linecap':'round'}));
  if(wx.g.some(function(v){ return v!=null; })) svg.append(mk('path',{d:path(wx.g,Y2),fill:'none',stroke:wcol,'stroke-width':1.2,'stroke-dasharray':'1.5 2.5','stroke-opacity':.9}));
  [K-1,K+1].forEach(function(i){ if(wx.w[i]!=null) svg.append(mk('circle',{cx:X(i),cy:Y2(wx.w[i]),r:3.2,fill:wcol,stroke:'#fff','stroke-width':1})); });
  for(var i=0;i<N;i+=2){ if(wx.d[i]==null||(wx.w[i]||0)<2) continue; var g=mk('g',{transform:'translate('+X(i).toFixed(1)+','+(wTop+H2+9)+') rotate('+wx.d[i]+')'}); g.append(mk('path',{d:'M0,-5 L0,5 M-3,2 L0,5 L3,2',fill:'none',stroke:wcol,'stroke-width':1.4,'stroke-linecap':'round','stroke-linejoin':'round'})); svg.append(g); }
  [[0,'start'],[K,'middle'],[N-1,'end']].forEach(function(q2){ txt(q2[1]==='end'?Wd-R:X(q2[0]),Ht-3,hhmm(wx.t0+(q2[0]-K)*30*MIN,b),q2[1]==='end'?'end':q2[1],8); });
  txt(X(K),TP-3,'±30′','middle',8,ink);
  /* 1.12.12: με «Ώρες που τσιμπούσαν»: δεύτερη γραμμή εκεί που σταμάτησαν (και ελαφριά σκίαση για όλο το παράθυρο) */
  try{ var bw=window.AK&&window.AK.biteWin&&window.AK.biteWin.span?window.AK.biteWin.span(b):null;
    if(bw){ var xs=K+(bw.a-wx.t0)/(30*MIN), xe=K+(bw.e-wx.t0)/(30*MIN), stop='#d6453a';
      var cx=function(i){ return X(Math.max(0,Math.min(N-1,i))); };
      if(xe>0&&xs<N-1) svg.insertBefore(mk('rect',{x:cx(xs),y:TP-4,width:Math.max(0,cx(xe)-cx(xs)),height:Ht-BT-TP+2,fill:'#3dbe85','fill-opacity':.08}),svg.firstChild);
      if(xe>=0&&xe<=N-1){ svg.append(mk('line',{x1:X(xe),x2:X(xe),y1:TP-4,y2:Ht-BT-2,stroke:stop,'stroke-width':1.4,'stroke-dasharray':'4 2'}));
        txt(Math.min(X(xe),Wd-R-2),TP-3,T('σταμάτησαν ','stopped ')+hhmm(bw.e,b),xe>N-3?'end':'middle',8,stop); }
      else if(xe>N-1) txt(Wd-R,TP-3,T('σταμάτησαν ','stopped ')+hhmm(bw.e,b)+' →','end',8,stop); } }catch(e){}
  return svg;
}

/* ---------- κάρτα ---------- */
var openIds={};
var st=document.createElement('style'); st.textContent='.bwx{margin-top:6px}.bwx details>summary{cursor:pointer;font-size:13px;color:var(--muted,#6b7c86);padding:4px 0;list-style:none}.bwx details>summary::before{content:"▸ ";}.bwx details[open]>summary::before{content:"▾ ";}.bwx .bwl{font-size:13px;margin:2px 0}.bwx .bwn{font-size:11.5px;color:var(--muted,#6b7c86);margin-top:4px}';
document.head.appendChild(st);
function build(b,box){
  box.replaceChildren();
  var ms=C.biteMs(b), ok=valid(b), wx=ok?b.wx:null;
  var d=document.createElement('details'); if(openIds[b.id]) d.open=true;
  var sm=document.createElement('summary');
  var head=T('Πίεση, άνεμος, σελήνη, παλίρροια','Pressure, wind, moon, tides');
  if(wx){ sm.textContent=head+': '+(brief(wx)||T('χωρίς αλλαγή','no change')); }
  else if(typeof b.lat!=='number') sm.textContent=T('Σελήνη','Moon')+': '+MOON[moonAt(ms).i];
  else if(b.wxNA) sm.textContent=head+': '+T('δεν βρέθηκαν δεδομένα','no data found');
  else if(tried[b.id]) sm.textContent=head+': '+T('φορτώνει…','loading…');
  else sm.textContent=head+' ('+T('πάτα για φόρτωση','tap to load')+')';
  d.append(sm);
  var body=document.createElement('div');
  if(wx){
    var a=pt(wx,K-1), c=pt(wx,K), e=pt(wx,K+1), f0=pt(wx,0), f1=pt(wx,N-1);
    body.append(line2(lineAt('−30′:',a)),line2(lineAt(T('Πιάσιμο:','Catch:'),c)),line2(lineAt('+30′:',e)));
    var tr=(a.d!=null&&e.d!=null&&a.w>=3&&e.w>=3)?turn(a.d,e.d):null;
    var ch=[]; var dp=dPress(a.p,e.p); if(dp) ch.push(T('πίεση ','pressure ')+dp); var dw=dWind(a.w,e.w); if(dw) ch.push(T('άνεμος ','wind ')+dw);
    if(tr!=null) ch.push(Math.abs(tr)<20?T('ίδια διεύθυνση','same direction'):T('διεύθυνση ','direction ')+dn(a.d)+' → '+dn(e.d)+' ('+Math.abs(Math.round(tr))+'° '+(tr>0?T('δεξιόστροφα','clockwise'):T('αριστερόστροφα','counter-clockwise'))+')');
    if(ch.length){ var l=line2(T('Αλλαγή: ','Change: ')+ch.join(' · ')); l.style.fontWeight='600'; body.append(l); }
    var p3=dPress(f0.p,c.p), p3b=dPress(c.p,f1.p);
    if(p3||p3b) body.append(line2(T('Πίεση: 3 ώρες πριν ','Pressure: 3 h before ')+(p3||'–')+T(' · 3 ώρες μετά ',' · 3 h after ')+(p3b||'–')));
    var cw=document.createElement('div'); cw.className='bwxch'; cw.append(chart(wx,b)); body.append(cw); fullChart(b,cw);   /* 1.12.19: μετά γίνεται το ίδιο γράφημα με την Πρόγνωση */
    var n=document.createElement('div'); n.className='bwn'; n.textContent=T('Ωριαία δεδομένα μοντέλου με παρεμβολή ανά 30 λεπτά. Ενδεικτικά, όχι μέτρηση στο σημείο. Πάνω: πίεση. Κάτω: άνεμος (διακεκομμένη = ριπές, βέλη = προς πού πηγαίνει ο άνεμος). Η σκιασμένη ζώνη είναι ±30′ από το πιάσιμο.','Hourly model data interpolated every 30 minutes. Indicative, not measured on the spot. Top: pressure. Bottom: wind (dotted = gusts, arrows = where the wind goes). The shaded band is ±30′ around the catch.')+(wx.fc?T(' Περιλαμβάνει πρόγνωση, θα ανανεωθεί.',' Includes forecast, will refresh.'):''); body.append(n);
  } else if(b.wxNA){ body.append(line2(T('Δεν βρέθηκαν δεδομένα για αυτή την ώρα και θέση.','No data found for this time and place.'))); }
  var mo=line2(moonTxt(ms)); mo.style.marginTop='6px'; body.append(mo);
  var sk=skyTxt(wx,ms,b.lat,b.lon); if(sk){ var sl=line2(sk); body.append(sl); if(wx&&wx.m&&wx.m.light!=null){ var sn=document.createElement('div'); sn.className='bwn'; sn.textContent=wx.m.src==='sat'?T('Φως φεγγαριού: θέση και φάση της σελήνης ακριβείς· το αν υπήρχε σύννεφο προς το φεγγάρι είναι από τον δορυφόρο (EUMETSAT, εικονοστοιχείο ~4 km), το πόσο πυκνό ήταν από το μοντέλο. 100% = πανσέληνος ψηλά με καθαρό ουρανό.','Moonlight: moon position and phase are exact; whether cloud lay towards the moon comes from the satellite (EUMETSAT, ~4 km pixels), how thick it was from the model. 100% = full moon high up in a clear sky.'):T('Φως φεγγαριού: εκτίμηση από τη θέση και τη φάση της σελήνης και τη νέφωση του μοντέλου στο σημείο. 100% = πανσέληνος ψηλά με καθαρό ουρανό.','Moonlight: estimated from the moon’s position and phase and the model cloud cover at the spot. 100% = full moon high up in a clear sky.'); body.append(sn); } }
  d.append(body); box.append(d);
  d.addEventListener('toggle',function(){ if(d.open){ openIds[b.id]=1; if(!valid(b)&&eligible(b)&&!b.wxNA){ tried[b.id]=0; enqueue(b,true); sm.textContent=head+': '+T('φορτώνει…','loading…'); } } else delete openIds[b.id]; });
}
/* 1.12.19: το ίδιο γράφημα με την Πρόγνωση (πίεση, άνεμος, σελήνη, παλίρροια), 6 ώρες πριν ως 6 ώρες μετά (ή γύρω από το «από–έως»).
   Φορτώνει ωριαία δεδομένα (καιρός + θάλασσα)· χωρίς δίκτυο μένει το αποθηκευμένο γράφημα ±3 ωρών. */
var fcCache={};
function fullChart(b,box,opts){ var W=window.AK&&window.AK.biteWin, PC=window.AK&&window.AK.pwChart; if(!W||!W.fetch||!PC||typeof b.lat!=='number'||navigator.onLine===false) return;
  var ms=C.biteMs(b), sp=W.span?W.span(b):null, a=sp?Math.min(sp.a,ms):ms, e=sp?Math.max(sp.e,ms):ms, tz=typeof b.tz==='number'?b.tz:-new Date(ms).getTimezoneOffset();
  if(e-a>18*HOUR){ a=ms; e=ms; }
  var k=b.id+'|'+a+'|'+e+'|'+b.lat+'|'+b.lon, pr=fcCache[k]||(fcCache[k]=W.fetch(b.lat,b.lon,{a:a-3*HOUR,e:e+3*HOUR,tz:tz}).catch(function(){ delete fcCache[k]; return null; }));
  pr.then(function(S){ if(!S||!box.isConnected) return; var idx=S.t.map(function(t,i){ return i; }).sort(function(x,y){ return S.t[x]-S.t[y]; }), g=function(key,i){ var v=S[key]; return v&&typeof v[i]==='number'?v[i]:null; };
    var kn=function(v){ return v==null?null:Math.round(v/1.852*100)/100; };   /* cond-turns: ρεύμα km/h → kn, και νερό, κύμα, σύννεφα, βροχή */
    var pts=idx.map(function(i){ return {t:S.t[i],p:g('pressure_msl',i),w:g('wind_speed_10m',i),g:g('wind_gusts_10m',i),d:g('wind_direction_10m',i),l:g('sea_level_height_msl',i),sst:g('sea_surface_temperature',i),cv:kn(g('ocean_current_velocity',i)),cd:g('ocean_current_direction',i),wh:g('wave_height',i),wp:g('wave_period',i),cc:g('cloud_cover',i),pr:g('precipitation',i)}; }).filter(function(q){ return q.t>=a-6*HOUR-1&&q.t<=e+6*HOUR+1&&(q.p!=null||q.w!=null); });
    if(pts.length<6) return;
    var hm=function(t){ return new Date(t+tz*MIN).toISOString().slice(11,16); }, ci=0; pts.forEach(function(q,i){ if(Math.abs(q.t-ms)<Math.abs(pts[ci].t-ms)) ci=i; });
    var marks=[{t:ms,cls:'catch',lbl:sp?null:T('πιάσιμο ','catch ')+hm(ms)}], shade=[{a:ms-30*MIN,b:ms+30*MIN,cls:'c30'}];
    if(sp){ shade.push({a:sp.a,b:sp.e,cls:'win'}); marks.push({t:sp.e,cls:'stop',lbl:T('σταμάτησαν ','stopped ')+hm(sp.e)}); }
    /* catch-baro: η μετρημένη πίεση του Garmin που κρατήθηκε στο ψάρι (ίδιος έλεγχος ±8 hPa με το μοντέλο στο πιάσιμο) */
    var PDw=window.AlkyonPdyn, wm=null; if(PDw&&PDw.wOk&&PDw.wOk(b.wbaro)){ var wa=PDw.wAnchor(b.wbaro.pts,PDw.refFrom(pts.filter(function(q){ return q.p!=null; }).map(function(q){ return [q.t,q.p]; }))); wm=wa.pts.length>=2?wa.pts:null; }   /* watch-baro-j: μόνο οι αλλαγές του ρολογιού, επίπεδο από το μοντέλο, κομμάτια χωρίς άλμα */
    /* catch-baro3 (1.14.151): και η πίεση του κινητού (b.pbaro, ευθυγραμμισμένη με το μοντέλο από 1.14.159) και οι καμπές της πίεσης «καιρού» (▲▼) */
    var pm=b.pbaro&&Array.isArray(b.pbaro.pts)?b.pbaro.pts.filter(function(q){ return Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1]); }):null; if(pm){ var pmA=pbAlign(pm,ms,pts[ci].p); pm=pmA?pmA.pts:null; }
    var PD=window.AlkyonPdyn, pt0=null; try{ if(PD){ var ser=pts.filter(function(q){ return q.p!=null; }).map(function(q){ return [q.t,q.p]; }), wser=PD.smoothH(ser).map(function(q){ return [q[0],q[1]-PD.s2(q[0],b.lat,b.lon)]; }); pt0=PD.turns(wser,{win:2*HOUR}); } }catch(e){}
    /* cond-turns (1.14.152, Dinos 13:05): κουμπιά στρώσεων πάνω από το γράφημα· ανοιχτά από προεπιλογή πίεση, άνεμος, μέρα/νύχτα, ψάρια της εξόδου */
    var ev=opts&&opts.events?opts.events:tripEvents(b), wsh=windShifts(pts), bo=boatSeries(b);   /* admin-conditions: τα γεγονότα της εξόδου έρχονται από τη σελίδα Admin */
    var cfg0={lat:b.lat,lon:b.lon,tz:tz,rk:'catch',nowI:-1,sel:ci,marks:marks,shade:shade,meas:wm,meas2:pm,pturns:pt0,events:ev,wshifts:wsh,boat:bo,timeLabel:function(t){ return hm(t)+(Math.abs(t-ms)<31*MIN?' ('+T('πιάσιμο','catch')+')':''); }};
    var LYR=layers(), CH=PC(pts,Object.assign({layers:LYR},cfg0)), chartBox=document.createElement('div'); chartBox.className='bwch'; chartBox.append(CH.svg,CH.rd);
    var wrap=document.createElement('div'); wrap.className='bwpw'; wrap.append(layerChips(CH,function(){ var c2=PC(pts,Object.assign({layers:layers()},cfg0)); chartBox.replaceChildren(c2.svg,c2.rd); return c2; }),chartBox);
    var lg=document.createElement('div'); lg.className='pwl'; [['k1',T('Πίεση (μοντέλο)','Pressure (model)')],['k2',T('Άνεμος, ριπές','Wind, gusts')],['k3',T('Σελήνη','Moon')]].concat(CH.hasMeas2?[['k7',T('📱 Μετρημένη (κινητό)','📱 Measured (phone)')]]:[]).concat(CH.hasMeas?[['k6',T('⌚ Μετρημένη (','⌚ Measured (')+wName(b.wbaro&&b.wbaro.src)+')']]:[]).concat(CH.hasTide?[['k5',T('Παλίρροια ● ψηλή ○ χαμηλή','Tide ● high ○ low')]]:[]).forEach(function(x){ var sx=document.createElement('span'); sx.className=x[0]; sx.textContent=x[1]; lg.append(sx); });
    wrap.append(lg); var pdx=pdynBox(b,ms,tz,pts); if(pdx) wrap.append(pdx); var cdx=cdynBox(b,ms,tz,S); if(cdx) wrap.append(cdx); box.replaceChildren(wrap);
    var nt=box.parentNode&&box.parentNode.querySelector('.bwn'); if(nt) nt.textContent=T('Ωριαία δεδομένα μοντέλου (Open-Meteo), ενδεικτικά, όχι μέτρηση στο σημείο. Ίδιο γράφημα με την Πρόγνωση: πίεση, άνεμος (βέλη = προς πού φυσά), σελήνη (περίοδοι solunar), παλίρροια. Γκρι ζώνη: ±30′ από το πιάσιμο'+(sp?'· πράσινη: όσο τσιμπούσαν· κόκκινη γραμμή: πότε σταμάτησαν':'')+'. Σύρε το δάχτυλο για κάθε ώρα.','Hourly model data (Open-Meteo), indicative, not measured on the spot. Same chart as the Forecast: pressure, wind (arrows = where it blows to), moon (solunar periods), tide. Grey band: ±30′ around the catch'+(sp?'; green: while they were biting; red line: when they stopped':'')+'. Drag across for each hour.');
    if(nt&&CH.hasMeas) nt.textContent+=T(' Πορτοκαλί γραμμή: οι αλλαγές της πίεσης από το βαρόμετρο του ρολογιού, στο επίπεδο του μοντέλου (κρατιέται στο ψάρι· μόνο ένδειξη, ο Δείκτης δεν αλλάζει).',' Orange line: pressure changes from the watch barometer, at the model level (kept with the catch; indicative only, the Index does not change).');   /* catch-baro */
    if(nt&&CH.hasMeas2) nt.textContent+=T(' Μπλε διακεκομμένη: πίεση μετρημένη από το βαρόμετρο του κινητού (κάθε 2′ σε έξοδο, διορθωμένη με σταθμό ή μοντέλο· κρατιέται στο ψάρι).',' Blue dashed line: pressure measured by the phone barometer (every 2′ on a trip, corrected with a station or the model; kept with the catch).');   /* catch-baro3 */
    if(nt&&pt0&&pt0.length) nt.textContent+=T(' ▲▼: κορυφές και πάτοι της πίεσης «καιρού» (χωρίς το καθημερινό κύμα).',' ▲▼: peaks and lows of the “weather” pressure (without the daily wave).');
  }); }
function line2(t){ var p=document.createElement('div'); p.className='bwl'; p.textContent=t; return p; }
/* 1.12.23: η κάρτα που είναι ήδη ανοιχτή ξαναχτίζεται μόλις φορτώσουν τα δεδομένα (πριν έμενε «φορτώνει…» ως να την ξανανοίξεις) */
var live={};
function refresh(id){ var l=(live[id]||[]).filter(function(x){ return x.isConnected; }); live[id]=l; if(!l.length) return;
  var cur=((C.Store.raw?C.Store.raw('bites'):C.Store.get('bites'))||[]).find(function(x){ return x.id===id; }); if(!cur) return;
  l.forEach(function(box){ build(cur,box); }); }
/* m-past-fish (1/1/2027): ψάρι με άγνωστη ώρα → εύρος στις ώρες της εξόδου, μόνο όταν καλύπτονται ΟΛΕΣ και όλη η διαδρομή· αλλιώς «Ανεπαρκή στοιχεία». Δεν αποθηκεύεται και δεν μετρά πουθενά. */
function rangeBox(b){ var A=window.AK||{}, PF=A.pastFish, W=A.biteWin, U=window.AlkyonUnits, box=document.createElement('div'); box.className='bwx bwrange';
  var t=b.trip&&A.tripFish?A.tripFish.find(b.trip):null, put=function(a){ box.replaceChildren.apply(box,a.map(line2)); }, WHY={times:T('η έξοδος δεν έχει ώρες','the trip has no times'),long:T('η έξοδος κράτησε πάνω από 18 ώρες','the trip lasted over 18 hours'),pos:T('δεν ξέρουμε τη θέση','the position is not known'),route:T('η διαδρομή απλώνεται πάνω από 10 km','the route spreads over more than 10 km'),net:T('δεν υπάρχουν στοιχεία για όλες τις ώρες','there is no data for every hour')};
  var bad=function(w){ put([T('Ανεπαρκή στοιχεία: ','Not enough data: ')+WHY[w]+'.']); }; if(!PF||!W||!W.fetch||!t){ bad('times'); return box; }
  var w=PF.cover(t,b); if(w){ bad(w); return box; } if(navigator.onLine===false){ put([T('Χρειάζεται σύνδεση για τον καιρό της εξόδου.','A connection is needed for the trip weather.')]); return box; }
  put([T('φορτώνει…','loading…')]); var sp=PF.span(t), z=PF.tz(t), hm=function(ms){ return PF.wall(ms,z).slice(11); };
  W.fetch(b.lat,b.lon,{a:sp.a,e:sp.e,tz:z}).then(function(S){ var wi=PF.range(S,t,'wind_speed_10m'), pr=PF.range(S,t,'pressure_msl'); if(!wi||!pr){ bad('net'); return; }
    var rg=function(r,f){ var x=f(r[0]), y=f(r[1]); return x===y?x:x.replace(/[  ]?[^\d.,−-]+$/,'')+' – '+y; }, L=[T('Στο σημείο του ψαριού, στις ώρες της εξόδου, ','At the catch spot, during the trip, ')+hm(t.startMs)+'–'+hm(t.endMs)+':',T('Άνεμος ','Wind ')+rg(wi,U.wind)], wv=b.prof==='lake'?null:PF.range(S,t,'wave_height'), ss=b.prof==='lake'?null:PF.range(S,t,'sea_surface_temperature');
    if(wv) L.push(T('Κύμα ','Waves ')+rg(wv,U.wave)); L.push(T('Πίεση ','Pressure ')+rg(pr,U.press)); if(ss) L.push(T('Νερό ','Water ')+rg(ss,function(v){ return U.temp(v,1); })); L.push(T('Εκτίμηση μοντέλου για ένα σημείο, σε όλες τις ώρες της εξόδου. Δεν είναι ο καιρός της διαδρομής ούτε της στιγμής του ψαριού. Δεν μετρά στα στατιστικά.','Model estimate for one spot, over all the trip hours. It is not the weather along the route or at the moment of the catch. It does not count in the statistics.')); put(L); box.lastChild.className='bwn'; },function(){ bad('net'); });
  return box; }
function slot(b){ if(b.tq==='none') return rangeBox(b);
  var box=document.createElement('div'); box.className='bwx'; build(b,box); (live[b.id]=(live[b.id]||[]).filter(function(x){ return x.isConnected; })).push(box);
  var ms=C.biteMs(b);
  if(!b.gear){ wbKeep(b); pbKeep(b); }   /* catch-baro, catch-baro3 */
  if(!valid(b)&&eligible(b)&&!b.wxNA&&Date.now()-ms<36*HOUR) enqueue(b);
  else if(valid(b)&&b.wx.fc&&Date.now()>ms+4*HOUR&&!tried[b.id+'f']){ tried[b.id+'f']=1; enqueue(b,true); }
  else if(valid(b)&&b.wx.c===undefined&&!tried[b.id+'c']){ tried[b.id+'c']=1; enqueue(b,true); }
  else if(valid(b)&&b.wx.s===undefined&&Date.now()-ms>60*MIN&&!tried[b.id+'s']){ tried[b.id+'s']=1; enqueue(b,true); } /* 1.14.67: η εικόνα του δορυφόρου βγαίνει ~45′ μετά το ψάρι */ /* 1.14.66: παλιά ψάρια χωρίς νέφωση/φως φεγγαριού συμπληρώνονται όταν ανοίξεις την κάρτα τους */
  return box;
}
function ensure(b){ if(b&&eligible(b)) enqueue(b,true); if(b&&!b.gear){ wbKeep(b); pbKeep(b); } }
/* ---------- catch-baro (6/12/2026, 1.14.147, Dinos: «η πίεση του ρολογιού δεν φαίνεται στο γράφημα του ψαριού») ----------
   Το βαρόμετρο του Garmin (εγγραφή kind 'wbaro', ο server την κρατά 48 ώρες) μπαίνει στο γράφημα του ψαριού ως πορτοκαλί γραμμή
   «⌚ Μετρημένη (Garmin)», όπως στην Πρόγνωση. Για να μένει για πάντα: όταν αποθηκεύεται ή ανοίγει ψάρι μέσα στις 48 ώρες, οι μετρήσεις
   ±6 ώρες γύρω από το πιάσιμο κρατιούνται ΣΤΟ ψάρι (πεδίο wbaro:{pts:[[ms,hPa]],src:'garmin'}, συγχρονίζεται με το ψάρι).
   Ίδια φίλτρα με την Πρόγνωση: το ρολόι ≤ 60 km από το ψάρι, και η μέτρηση κοντά στο πιάσιμο ≤ 8 hPa από το μοντέλο. Μόνο ένδειξη: ο Δείκτης δεν αλλάζει. */
/* ---------- catch-baro3 (6/12/2026, 1.14.151): πίεση 3 πηγών στο ψάρι ----------
   Κάτω από το γράφημα: «Πίεση καιρού» (μοντέλο, χωρίς το καθημερινό κύμα: μορφή, καμπή, 24 ώρες) · «Μετρημένη» (κινητό ή Garmin, τάση 3 ωρών)
   · «Καθημερινό κύμα» (μόνο πληροφορία). Από το b.pdyn (ξαναϋπολογίζεται για όλα τα ψάρια, pdyn.js), αλλιώς από τα δεδομένα του γραφήματος. */
/* ---------- cond-turns (6/12/2026, 1.14.152): στρώσεις γραφήματος και αλλαγές ανέμου / νερού / ρεύματος ---------- */
var LKEY='alkyon-v4-chlayers', LDEF={press:1,wind:1,dn:1,trip:1};
var LAYERS=[['press','Πίεση','Pressure'],['wind','Άνεμος','Wind'],['dn','Μέρα/νύχτα','Day/night'],['trip','Ψάρια εξόδου','Trip catches'],['pw','Πίεση καιρού ▲▼','Weather pressure ▲▼'],['wshift','Γύρισμα ανέμου','Wind shift'],['sst','Νερό','Water'],['cur','Ρεύμα','Current'],['wave','Κύμα','Waves'],['moon','Φεγγάρι','Moon'],['sky','Σύννεφα/βροχή','Cloud/rain'],['boat','Βάρκα','Boat']];
function layers(){ var o=null; try{ o=JSON.parse(localStorage.getItem(LKEY)||'null'); }catch(e){} return Object.assign({},LDEF,o||{}); }
function setLayer(k,v){ var o=layers(); o[k]=v?1:0; try{ localStorage.setItem(LKEY,JSON.stringify(o)); }catch(e){} }
/* fc-layers (1.14.170): ίδια κουμπιά και για την Πρόγνωση· o = {list, get(), set(k,v), na} (χωρίς o: το ψάρι, όπως πριν) */
function layerChips(CH,redraw,o){ o=o||{}; var d=document.createElement('div'); d.className='chl'; d.setAttribute('role','group'); d.setAttribute('aria-label',T('Στρώσεις γραφήματος','Chart layers')); var L=(o.get||layers)(), av=CH.avail||{}, SET=o.set||setLayer;
  (o.list||LAYERS).forEach(function(x){ var k=x[0], ok=!(k in av)||av[k], bt=document.createElement('button'); bt.type='button'; bt.dataset.k=k; bt.textContent=T(x[1],x[2]); bt.setAttribute('aria-pressed',String(!!L[k]&&ok)); if(!ok){ bt.disabled=true; bt.title=o.na||T('Δεν υπάρχουν δεδομένα για αυτό το ψάρι','No data for this catch'); }
    bt.addEventListener('click',function(){ var v=bt.getAttribute('aria-pressed')!=='true'; SET(k,v); bt.setAttribute('aria-pressed',String(v)); redraw(); }); d.append(bt); });
  return d; }
/* ψάρια, «Χάθηκε» και χαμένος εξοπλισμός της ίδιας εξόδου */
function tripEvents(b){ try{ var all=(C.Store.raw?C.Store.raw('bites'):C.Store.get('bites'))||[], ev=[]; if(!b.trip) return [{t:C.biteMs(b),k:b.miss?'lost':'catch'}];
    all.forEach(function(x){ if(x.deleted||x.trip!==b.trip) return; var m=C.biteMs(x); if(m>0) ev.push({t:m,k:x.miss?'lost':'catch'}); });
    var tr=((C.Store.raw?C.Store.raw('trips'):C.Store.get('trips'))||[]).filter(function(t){ return (t.sid===b.trip||t.id===b.trip)&&!t.deleted; })[0];
    if(tr&&Array.isArray(tr.tkLoss)) tr.tkLoss.forEach(function(e){ if(e&&e.t>0) ev.push({t:+e.t,k:'snag'}); }); return ev; }catch(e){ return []; } }
/* γύρισμα ανέμου ≥ 45° μέσα σε 3 ώρες, με άνεμο ≥ 4 kn (σημάδια στο γράφημα) */
function windShifts(pts){ var out=[], last=-1e15; for(var i=3;i<pts.length;i++){ var a=pts[i-3], q=pts[i]; if(a.d==null||q.d==null||!(a.w>=4)||!(q.w>=4)) continue; var dd=turn(a.d,q.d); if(Math.abs(dd)>=45&&q.t-last>2*HOUR){ out.push({t:q.t,deg:Math.round(dd),from:a.d,to:q.d}); last=q.t; } } return out; }
/* ταχύτητα βάρκας από τη διαδρομή της εξόδου (trackT) και βάθος από τον «Βυθό μου» (βυθόμετρο), όπου υπάρχουν */
function boatSeries(b){ var o={spd:[],dep:[]}; try{ if(!b.trip) return o; var tr=((C.Store.raw?C.Store.raw('trips'):C.Store.get('trips'))||[]).filter(function(t){ return (t.sid===b.trip||t.id===b.trip)&&!t.deleted; })[0];
    if(!tr||!Array.isArray(tr.track)||!Array.isArray(tr.trackT)||tr.trackT.length!==tr.track.length||!(tr.startMs>0)) return o; var P=tr.track, TT=tr.trackT, SN=window.AK&&window.AK.sounder;
    for(var i=1;i<P.length;i++){ var dt=TT[i]-TT[i-1]; if(dt<=0) continue; var km=wbKm(P[i-1][0],P[i-1][1],P[i][0],P[i][1]); o.spd.push([tr.startMs+(TT[i-1]+dt/2)*1000,Math.round(km/1.852/(dt/3600)*10)/10]);
      if(SN&&SN.nearSync){ try{ var dv=SN.nearSync(P[i][0],P[i][1],35); if(typeof dv==='number'&&dv>0) o.dep.push([tr.startMs+TT[i]*1000,dv]); }catch(e){} } } }catch(e){} return o; }
/* κάτω από το γράφημα: άνεμος, νερό, ρεύμα (από το b.cdyn, αλλιώς από τα δεδομένα του γραφήματος) */
function cdynBox(b,ms,tz,S){ var CD=window.AlkyonCdyn; if(!CD) return null; var c=b.cdyn&&b.cdyn.v?b.cdyn:null; if(!c&&S){ try{ c=CD.cdynOf(S,ms); }catch(e){} } if(!c) return null;
  var d=document.createElement('div'); d.className='cdyn'; var rows=[[T('Άνεμος:','Wind:'),c.wind?CD.windTxt(c.wind,tz):''],[T('Νερό:','Water:'),c.sst?CD.sstTxt(c.sst,tz):''],[T('Ρεύμα:','Current:'),c.cur?CD.curTxt(c.cur,tz):'']];
  rows.forEach(function(r){ if(!r[1]) return; var p=document.createElement('p'), bb=document.createElement('b'); bb.textContent=r[0]+' '; p.append(bb,document.createTextNode(r[1])); d.append(p); });
  if(!d.childNodes.length) return null; var n=document.createElement('p'); n.className='foot cdn'; n.textContent=T('Παλίρροια: μόνο πληροφορία (στη Μεσόγειο μικρό εύρος, ~0,3 m).','Tide: information only (small range in the Mediterranean, ~0.3 m).'); d.append(n); return d; }
function pdynBox(b,ms,tz,pts){ var PD=window.AlkyonPdyn; if(!PD) return null; var pd=b.pdyn||null, mo=pd&&pd.model, me=pd&&pd.meas, pt=b.ptm||null;
  if(!mo&&pts){ try{ mo=PD.analyze(pts.filter(function(q){ return q.p!=null; }).map(function(q){ return [q.t,q.p]; }),ms,{lat:b.lat,lon:b.lon}); }catch(e){} }
  if(!mo&&!me&&!pt) return null; var d=document.createElement('div'); d.className='pdyn';
  var row=function(lbl,txt,sm){ var p=document.createElement('p'); var bb=document.createElement('b'); bb.textContent=lbl+' '; p.append(bb,document.createTextNode(txt)); if(sm){ var s2=document.createElement('small'); s2.textContent=sm; p.append(s2); } d.append(p); };
  if(mo&&PD.lineOf(mo,tz)) row(T('Πίεση καιρού (μοντέλο):','Weather pressure (model):'),PD.lineOf(mo,tz),mo.dturn?T('Η καμπή των ','The turn at ')+new Date(mo.dturn.t+tz*MIN).toISOString().slice(11,16)+T(' ήταν το καθημερινό κύμα, όχι αλλαγή καιρού.',' was the daily wave, not a weather change.'):null);
  if(pt||me){ var src=(pt&&pt.src)||(me&&me.src); row(T('Μετρημένη','Measured')+' ('+PD.srcTxt(src)+'):',[pt?trendW(pt.v)+' · '+(pt.d3>0?'+':pt.d3<0?'−':'±')+String(Math.abs(pt.d3)).replace('.',T(',','.'))+T(' hPa σε 3 ώρες',' hPa in 3 h'):'',me?PD.lineOf({form:me.form,turn:me.turn},tz):''].filter(Boolean).join(' · ')); }
  var di=(mo&&mo.di)||(me&&me.di); if(di) row(T('Καθημερινό κύμα:','Daily wave:'),PD.diTxt(di).replace(/^[^:]*: /,''),T('Μόνο πληροφορία· σήμα είναι μόνο η πίεση καιρού.','Information only; only the weather pressure is a signal.'));
  return d; }
function trendW(v){ return {fast:T('πέφτει απότομα','falling fast'),slow:T('πέφτει αργά','falling slowly'),stable:T('σταθερή','steady'),rise:T('ανεβαίνει','rising')}[v]||''; }
/* 📱 βαρόμετρο κινητού: οι μετρήσεις ±6 ώρες γύρω από το ψάρι κρατιούνται στο ψάρι (b.pbaro), αραιωμένες ανά 10′ (≤ ~75 σημεία),
   διορθωμένες με το offset. Οι μετρήσεις μετά το πιάσιμο συμπληρώνονται όσο το ψάρι είναι < 48 ώρες και ανοίγει στο ίδιο κινητό. */
function pbThin(a){ var by={}, ks=[]; a.forEach(function(q){ var k=Math.floor(q[0]/(10*MIN)); if(!by[k]){ by[k]=[]; ks.push(k); } by[k].push(q); });
  return ks.sort(function(x,y){ return x-y; }).map(function(k){ var v=by[k].slice().sort(function(x,y){ return x[1]-y[1]; }), m=v[v.length>>1]; return [m[0],Math.round(m[1]*10)/10]; }); }
function pbAround(ser,off,ms){ return pbThin((ser||[]).filter(function(q){ return Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])&&Math.abs(q[0]-ms)<=6*HOUR; }).map(function(q){ return [+q[0],q[1]+(off||0)]; }).filter(function(q){ return q[1]>870&&q[1]<1090; })); }
function pbKeep(b){ try{ var A=window.AK, BR=A&&A.baro; if(!BR||!BR.ok||!BR.ok()||!BR.series) return; var ms=C.biteMs(b); if(b.gear||!(ms>Date.now()-48*HOUR)||ms>Date.now()+10*MIN) return;
    var cur=((C.Store.raw?C.Store.raw('bites'):C.Store.get('bites'))||[]).find(function(x){ return x.id===b.id; }); if(!cur||cur.deleted) return;
    var a=pbAround(BR.series(),BR.offset?BR.offset():0,ms); if(!a.length) return; var model=valid(cur)&&cur.wx.p?cur.wx.p[K]:null, al=pbAlign(a,ms,model); if(!al) return; a=al.pts;
    var old=cur.pbaro&&Array.isArray(cur.pbaro.pts)?cur.pbaro.pts:[], by={}; old.concat(a).forEach(function(q){ by[Math.floor(q[0]/(10*MIN))]=q; });
    var m=Object.keys(by).map(function(k){ return by[k]; }).sort(function(x,y){ return x[0]-y[0]; }); if(m.length<=old.length) return;
    var pb={pts:m,src:'phone'}; if(al.sh) pb.sh=al.sh; return save(cur,Object.assign({pbaro:pb},measFor(Object.assign({},cur,{pbaro:pb}),ms))).then(function(){ refresh(cur.id); }); }catch(e){} }
function measFor(nb,ms){ var PD=window.AlkyonPdyn; try{ var p=PD?PD.measPatch(nb,ms):null; if(p&&p.ptm===null){ p.ptm=undefined; } return p||{}; }catch(e){ return {}; } }
var wbM={t:0,v:null,p:null};
function wbFetch(){ var A=window.AK, cl=A&&A.cloud&&A.cloud.session&&A.cloud.session()?A.cloud:null; if(!cl||!cl.rest) return Promise.resolve(null);
  if(wbM.p) return wbM.p; if(Date.now()-wbM.t<3*MIN) return Promise.resolve(wbM.v);
  wbM.p=cl.rest('records?kind=eq.wbaro&id=eq.main&deleted=eq.false&select=data&limit=1').then(function(r){ return r.ok?r.json():[]; }).then(function(a){ var d=a&&a[0]&&a[0].data||null; wbM={t:Date.now(),v:d,p:null}; return d; },function(){ wbM.p=null; return null; });
  return wbM.p; }
function wbKm(la1,lo1,la2,lo2){ var dx=(lo2-lo1)*Math.cos(la1*RD)*111.2, dy=(la2-la1)*111.2; return Math.sqrt(dx*dx+dy*dy); }
/* οι μετρήσεις ±6 ώρες γύρω από το ψάρι, από μια εγγραφή wbaro {pts,lat,lon}· model = πίεση μοντέλου στο πιάσιμο (ή null) */
function wName(s){ return s==='applewatch'?'Apple Watch':s==='wearos'?'Wear OS':'Garmin'; }
function wbAround(d,b,model){ if(!d||!Array.isArray(d.pts)||d.v!==2||typeof b.lat!=='number') return null; var ms=C.biteMs(b);   /* watch-baro-j: μόνο σειρά v:2 (χωρίς διπλή διόρθωση υψομέτρου) */
  if(d.lat!=null&&d.lon!=null&&wbKm(b.lat,b.lon,+d.lat,+d.lon)>60) return null;
  var a=d.pts.filter(function(q){ return Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])&&q[1]>870&&q[1]<1090&&Math.abs(q[0]-ms)<=6*HOUR; }).map(function(q){ return [+q[0],Math.round(q[1]*10)/10]; }).sort(function(x,y){ return x[0]-y[0]; });
  return a.length?a:null; }   /* watch-baro-j: το επίπεδο το δίνει το μοντέλο στο γράφημα, όχι κόψιμο ±8 hPa */
/* phone-baro-fix (Dinos 6/12 14:32, 7): η σειρά του κινητού «ευθυγραμμίζεται» με το μοντέλο στη στιγμή του ψαριού: κρατά την ΤΑΣΗ (ακριβής),
   η απόλυτη τιμή από το μοντέλο (απόφαση 6/12). Πριν, μια λάθος διόρθωση (π.χ. +15 hPa από το σπίτι) έκανε τη γραμμή να απορρίπτεται (έλεγχος 8 hPa).
   Μόνο αν η διαφορά > 25 hPa (σφάλμα αισθητήρα) δεν κρατιέται. Το sh γράφεται στο ψάρι, για να φαίνεται τι έγινε. */
function pbAlign(a,ms,model){ if(!a||!a.length) return null; if(model==null) return {pts:a,sh:0}; var c=a[0]; a.forEach(function(q){ if(Math.abs(q[0]-ms)<Math.abs(c[0]-ms)) c=q; });
  var sh=Math.round((model-c[1])*10)/10; if(Math.abs(sh)>25) return null; if(Math.abs(sh)<0.5) return {pts:a,sh:0};
  return {pts:a.map(function(q){ return [q[0],Math.round((q[1]+sh)*10)/10]; }),sh:sh}; }
function wbModelOk(a,ms,model){ if(model==null||!a||!a.length) return true; var c=a[0]; a.forEach(function(q){ if(Math.abs(q[0]-ms)<Math.abs(c[0]-ms)) c=q; }); return Math.abs(c[1]-model)<=8; }
function wbKeep(b){ try{ var ms=C.biteMs(b); if(b.gear||!(ms>Date.now()-48*HOUR)||ms>Date.now()+10*MIN||typeof b.lat!=='number') return;
    wbFetch().then(function(d){ var cur=((C.Store.raw?C.Store.raw('bites'):C.Store.get('bites'))||[]).find(function(x){ return x.id===b.id; }); if(!cur||cur.deleted) return;
      var model=valid(cur)&&cur.wx.p?cur.wx.p[K]:null, a=wbAround(d,cur,model); if(!a) return;
      var old=cur.wbaro&&Array.isArray(cur.wbaro.pts)&&cur.wbaro.v===2?cur.wbaro.pts:[], by={}; a.concat(old).forEach(function(q){ by[q[0]]=q; });   /* watch-baro-j: ό,τι κρατήθηκε δεν ξαναγράφεται· παλιά άκυρη σειρά δεν ενώνεται */
      var m=Object.keys(by).map(function(k){ return by[k]; }).sort(function(x,y){ return x[0]-y[0]; }); if(m.length<=old.length) return;
      var wb={pts:m,src:d.src||'garmin',v:2}; if(m.length<=old.length&&cur.wbaro&&cur.wbaro.v===2) return; if(cur.wbaro&&cur.wbaro.v!==2) wb.old=Object.assign({},cur.wbaro,{inv:'alt2'}); return save(cur,Object.assign({wbaro:wb},measFor(Object.assign({},cur,{wbaro:wb}),ms))).then(function(){ refresh(cur.id); }); }).catch(function(){}); }catch(e){} }

/* ---------- μαζική συμπλήρωση (ρυθμίσεις θάλασσας) ---------- */
(window.AlkyonSeaRows=window.AlkyonSeaRows||[]).push(function(){
  function todo(){ return ((C.Store.raw?C.Store.raw('bites'):C.Store.get('bites'))||[]).filter(function(b){ return eligible(b)&&!b.gear&&!b.wxNA&&(!valid(b)||b.wx.c===undefined); }); }
  var r=document.createElement('div'); r.className='sprow'; var x=document.createElement('div'); x.className='sptx';
  var b1=document.createElement('b'); b1.textContent=T('Πίεση και άνεμος γύρω από τα ψάρια','Pressure and wind around catches');
  var sp=document.createElement('span'); function txt(){ var n=todo().length; if(typeof bt!=='undefined'&&bt) bt.hidden=!n; sp.textContent=n?T('Υπάρχουν '+n+' ψάρια με θέση χωρίς γράφημα πίεσης και ανέμου ±30 λεπτά. Θα συμπληρωθούν με εκτίμηση μοντέλου.','There are '+n+' catches with a position but no pressure/wind chart (±30 min). They will be filled with a model estimate.'):T('Όλα τα ψάρια με θέση έχουν τα στοιχεία.','All catches with a position have the data.'); }
  txt(); x.append(b1,sp);
  var bt=document.createElement('button'); bt.type='button'; bt.className='spb acc'; bt.textContent=T('Συμπλήρωση','Fill in'); bt.hidden=!todo().length;
  bt.addEventListener('click',function(){
    var list=todo(); if(!list.length){ C.toast(T('Δεν υπάρχει κάτι να συμπληρωθεί.','Nothing to fill in.')); return; }
    bt.disabled=true; var done=0,i=0;
    (function next(){
      if(i>=list.length){ bt.disabled=false; bt.textContent=T('Συμπλήρωση','Fill in'); txt(); C.toast(T('Συμπληρώθηκαν '+done+' από '+list.length+'.','Filled '+done+' of '+list.length+'.')); return; }
      var b=list[i++]; bt.textContent=i+'/'+list.length+'…';
      var ms1=C.biteMs(b); fetchWx(b.lat,b.lon,ms1).then(function(wx){ return save(b,wx?{wx:wx,wxNA:false}:{wxNA:true},ms1).then(function(){ if(wx) done++; }); }).catch(function(){}).then(function(){ setTimeout(next,400); });
    })();
  });
  r.append(x,bt); r.dataset.k='wxfill'; return r;
});

window.AlkyonBiteWx={wxPatch:wxPatch,valid:valid,layerChips:layerChips,windShifts:windShifts,moonLight:moonLight,satCloud:satCloud,applySat:applySat,slot:slot,ensure:ensure,fetch:fetchWx,moon:moonAt,wbAround:wbAround,wbModelOk:wbModelOk,wbKeep:wbKeep,pbAround:pbAround,pbKeep:pbKeep,pdynBox:pdynBox,chart:fullChart};   /* chart: ίδιο γράφημα στη σελίδα Admin (admin-conditions) */
})();
