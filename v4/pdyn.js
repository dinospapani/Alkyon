/* Alkyon 4 · catch-baro3 (6/12/2026, 1.14.151, Dinos 11:33–12:51): η πίεση γύρω από κάθε ψάρι, από 3 πηγές.
   Πηγές: μοντέλο (Open-Meteo, ωριαίο) · 📱 βαρόμετρο κινητού (b.pbaro, κάθε 2′ σε έξοδο) · ⌚ βαρόμετρο Garmin (b.wbaro, ανά 15′).
   Τι κρατιέται στο ψάρι (τίποτα παλιό δεν σβήνεται, τα press/ptrend μένουν όπως ήταν):
   - b.pdyn = {v, model:{…}, meas:{…}|null, at}: «μορφή» της πίεσης στο πιάσιμο, χωριστά από το μοντέλο και από τη μέτρηση,
     ώστε η Πρόγνωση (που έχει μόνο μοντέλο) να συγκρίνεται με μοντέλο (απόφαση Dinos 12:03, Β2).
   - b.ptm = {v:'fast'|'slow'|'stable'|'rise', d3, src:'phone'|'garmin', n}: μετρημένη τάση 3 ωρών (ίδια όρια −3/−1/+1 με το μοντέλο).
   Καιρός ↔ καθημερινό κύμα (Dinos 12:45): η πίεση έχει κύμα 12 ωρών (ατμοσφαιρική παλίρροια S2: κορυφές ~10:00/22:00, πάτοι ~04:00/16:00
   τοπικής ηλιακής ώρας, πλάτος ~1,16·cos³(γεωγρ. πλάτους) hPa, Haurwitz). Αφαιρείται πριν μετρηθεί «καμπή καιρού»· το κύμα φαίνεται μόνο ως πληροφορία.
   Καμπή: ίδιος κανόνας με τις ειδοποιήσεις (forecast.js turnOk): πριν ≥ 0,3 hPa προς τα πάνω/κάτω μέσα σε 6 ώρες, μετά αντιστροφή ≥ 0,1 hPa.
   Μορφή (τύπου WMO 0200) από την πίεση καιρού: fallPeak «πέφτει μετά από κορυφή» · riseLow «ανεβαίνει μετά από πάτο» · fall · rise · steady (|Δ3ω| < 0,3 χωρίς καμπή).
   Μόνο ένδειξη και στατιστικά· ο AlkyonScore/Δείκτης ΔΕΝ αλλάζει (απόφαση Dinos 12:17 «Όχι ακόμα»). */
(function(G){
'use strict';
var H=3600000, MIN=60000, DAY=86400000, RD=Math.PI/180, V=1, fcMemo=typeof WeakMap!=='undefined'?new WeakMap():null;
var PROM=0.3, REV=0.1;
function num(v){ return (typeof v==='number'&&isFinite(v))?v:null; }
function r1(v){ return v==null?null:(Math.round(v*10)/10)||0; }
function r2(v){ return v==null?null:(Math.round(v*100)/100)||0; }

/* ---------- καθημερινό κύμα (S2) ---------- */
function lst(ms,lon){ return ((ms/H+(+lon||0)/15)%24+24)%24; }
function s2Amp(lat){ return 1.16*Math.pow(Math.cos((+lat||0)*RD),3); }
/* pdyn-tune (6/12/2026, 1.14.160, Κ1.27α «κάνε» Dinos 14:32): κούρδισμα του κύματος ανά περιοχή (κελί 1°) από ΜΕΤΡΗΣΕΙΣ (📱/⌚).
   Κάθε κομμάτι μέτρησης ≥ 8 ωρών: y = a + b·t + c·cos(ωL) + d·sin(ωL) (ω = 2π/12 ωρών, L = τοπική ηλιακή ώρα)· η γραμμή a + b·t κρατά τον καιρό.
   Τα (c, d) όλων των κομματιών του κελιού → πλάτος και ώρα κορυφής. Φρένα όπως τα προσωπικά μοτίβα: ≥ TMIN κομμάτια, και «τράβηγμα» προς
   το μέσο S2 με K = 6 εικονικά κομμάτια· όρια: πλάτος 0,3–2 × μέσο, κορυφή 10:00 ± 2,5 ώρες. Αλλιώς ισχύει το μέσο S2 (όπως πριν). */
var TUNE=null, TMIN=6, TK=6, W12=2*Math.PI/12;
function cellK(lat,lon){ return Math.floor(+lat||0)+'|'+Math.floor(+lon||0); }
function tuneAt(lat,lon){ var t=TUNE&&TUNE[cellK(lat,lon)]; return t&&t.n>=TMIN&&num(t.amp)!=null&&num(t.pk)!=null?t:null; }
/* s2-model (1.14.168, Dinos 20:09–20:17, «παγκόσμιο, να βελτιώνεται ανά περιοχή»): για ΚΑΘΕ σημείο του κόσμου
   (1) αφετηρία = το κύμα του ΜΟΝΤΕΛΟΥ του κουταλιού 0,5° (Worker /wx/s2, 60 μέρες, 12 ωρών S2 + 24 ωρών S1 όπου είναι βέβαιο)·
   (2) οι ΜΕΤΡΗΣΕΙΣ (κινητού ή κοινότητας, κελί 1°) το ΔΙΟΡΘΩΝΟΥΝ σιγά-σιγά: (n·μέτρηση + K·μοντέλο)/(n + K), K = 6, ≥ 6 μετρήσεις, εντός ορίων γύρω από το μοντέλο·
   (3) χωρίς μοντέλο και χωρίς μετρήσεις: ο μέσος τύπος (όπως πριν). Παλιό σχήμα (setTune με τελικές τιμές ανά κελί) ισχύει ακόμα όταν δοθεί. */
var MODEL={}, OWN={}, COMM={}, W24=2*Math.PI/24;
function cell05(lat,lon){ return Math.floor((+lat||0)*2)/2+'|'+Math.floor((+lon||0)*2)/2; }
function cdOf(amp,pk,w){ return [amp*Math.cos(w*pk),amp*Math.sin(w*pk)]; }
function measAt(lat,lon,prior){ var k=cellK(lat,lon), best=null; [[OWN[k],'own'],[COMM[k],'comm']].forEach(function(x){ var t=x[0]; if(!t||!(t.n>=TMIN)||!t.raw||num(t.raw.amp)==null||num(t.raw.pk)==null) return;
    var dpk=Math.abs(((t.raw.pk-prior.pk)%12+18)%12-6); if(t.raw.amp<0.3*prior.amp||t.raw.amp>2*Math.max(prior.amp,0.2)||dpk>2.5) return; if(!best||t.n>best.n) best={n:t.n,amp:t.raw.amp,pk:t.raw.pk,src:x[1]}; }); return best; }
function s2P(lat,lon){ var t=tuneAt(lat,lon); if(t) return {amp:t.amp,pk:t.pk,n:t.n,src:t.model?'model':t.comm?'comm':'own'};
  var M=MODEL[cell05(lat,lon)], prior=M&&M.amp>0?{amp:+M.amp,pk:+M.pk}:{amp:s2Amp(lat),pk:10}, me=measAt(lat,lon,prior);
  var o={amp:prior.amp,pk:prior.pk,n:M?(+M.n||1):0,src:M?'model':null}; if(M&&M.s1&&M.s1.amp>0) o.s1={amp:+M.s1.amp,pk:+M.s1.pk};
  if(me){ var a=cdOf(me.amp,me.pk,W12), b=cdOf(prior.amp,prior.pk,W12), c=(me.n*a[0]+TK*b[0])/(me.n+TK), d=(me.n*a[1]+TK*b[1])/(me.n+TK);
    o.amp=r2(Math.sqrt(c*c+d*d)); o.pk=r2(((Math.atan2(d,c)/W12)%12+12)%12); o.n=me.n; o.src=me.src+(M?'+model':''); }
  if(!o.src) o.n=0; return o; }
function s2(ms,lat,lon){ var P=s2P(lat,lon), L=lst(ms,lon); return P.amp*Math.cos(W12*(L-P.pk))+(P.s1?P.s1.amp*Math.cos(W24*(L-P.s1.pk)):0); }
function setSrc(o){ o=o||{}; TUNE=null; OWN=o.own||{}; COMM=o.comm||{}; MODEL=o.model||{}; if(fcMemo&&typeof WeakMap!=='undefined') fcMemo=new WeakMap(); }
/* φάση του κύματος στη στιγμή ms: 'peak' (±1 ώρα από την κορυφή, μέσο 10/22), 'low' (±1 ώρα από τον πάτο), αλλιώς 'fall' ή 'rise' */
function diAt(ms,lat,lon){ var P=s2P(lat,lon), x=((lst(ms,lon)-P.pk)%12+12)%12, o={ph:x<1||x>11?'peak':Math.abs(x-6)<1?'low':x<6?'fall':'rise',amp:r1(P.amp)}; if(P.n){ o.pk=r1(P.pk); o.n=P.n; o.src=P.src; } if(P.s1) o.s1=r1(P.s1.amp); return o; }
/* ένα κομμάτι μέτρησης → (c, d) με ελάχιστα τετράγωνα 4 παραμέτρων */
function fitWin(pts,lon){ var s=clean(pts); if(s.length<12||s[s.length-1][0]-s[0][0]<8*H) return null; var t0=s[0][0], M=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], v=[0,0,0,0];
  s.forEach(function(q){ var L=lst(q[0],lon), x=[1,(q[0]-t0)/H,Math.cos(W12*L),Math.sin(W12*L)]; for(var i=0;i<4;i++){ v[i]+=x[i]*q[1]; for(var j=0;j<4;j++) M[i][j]+=x[i]*x[j]; } });
  for(var c=0;c<4;c++){ var pv=c; for(var r=c+1;r<4;r++) if(Math.abs(M[r][c])>Math.abs(M[pv][c])) pv=r; if(Math.abs(M[pv][c])<1e-9) return null; var tm=M[c]; M[c]=M[pv]; M[pv]=tm; var tv=v[c]; v[c]=v[pv]; v[pv]=tv;
    for(var r2_=0;r2_<4;r2_++){ if(r2_===c) continue; var f=M[r2_][c]/M[c][c]; for(var k=c;k<4;k++) M[r2_][k]-=f*M[c][k]; v[r2_]-=f*v[c]; } }
  var cc=v[2]/M[2][2], dd=v[3]/M[3][3]; if(!isFinite(cc)||!isFinite(dd)||Math.sqrt(cc*cc+dd*dd)>4) return null; return {c:cc,d:dd,n:s.length}; }
/* κομμάτια {lat, lon, pts} → TUNE ανά κελί 1° */
function learnS2(wins){ var by={}; (wins||[]).forEach(function(w){ if(!w||num(w.lat)==null||num(w.lon)==null) return; var f=fitWin(w.pts,w.lon); if(!f) return; var k=cellK(w.lat,w.lon); (by[k]=by[k]||{c:0,d:0,n:0,lat:0}); by[k].c+=f.c; by[k].d+=f.d; by[k].n++; by[k].lat+=w.lat; });
  var out={}; Object.keys(by).forEach(function(k){ var g=by[k], lat=g.lat/g.n, A0=s2Amp(lat), c0=A0*Math.cos(W12*10), d0=A0*Math.sin(W12*10);
    var c=(g.c+TK*c0)/(g.n+TK), d=(g.d+TK*d0)/(g.n+TK), amp=Math.sqrt(c*c+d*d), pk=((Math.atan2(d,c)/W12)%12+12)%12;
    var raw={amp:Math.sqrt(g.c*g.c+g.d*g.d)/g.n,pk:((Math.atan2(g.d,g.c)/W12)%12+12)%12};
    var dpk=Math.abs(((pk-10)%12+18)%12-6), ok=g.n>=TMIN&&amp>=0.3*A0&&amp<=2*A0&&dpk<=2.5;
    out[k]={n:g.n,amp:r2(amp),pk:r2(pk),raw:{amp:r2(raw.amp),pk:r2(raw.pk)},base:r2(A0),ok:ok?1:0}; if(!ok){ out[k].amp=null; out[k].pk=null; } });
  return out; }
function setTune(t){ TUNE=t||null; if(fcMemo&&typeof WeakMap!=='undefined') fcMemo=new WeakMap(); }

/* ---------- σειρές [[ms,hPa]] ---------- */
function clean(pts){ return (pts||[]).filter(function(q){ return Array.isArray(q)&&num(q[0])!=null&&num(q[1])!=null&&q[1]>870&&q[1]<1090; }).map(function(q){ return [+q[0],+q[1]]; }).sort(function(a,b){ return a[0]-b[0]; }); }
/* τιμή στη στιγμή ms με γραμμική παρεμβολή· null αν είναι έξω από τη σειρά ή σε κενό > 2 ώρες */
function valAt(s,ms){ if(!s.length||ms<s[0][0]-1||ms>s[s.length-1][0]+1) return null;
  for(var i=0;i<s.length;i++){ if(s[i][0]===ms) return s[i][1]; if(s[i][0]>ms){ var a=s[i-1], b=s[i]; if(!a) return null; if(b[0]-a[0]>2*H) return null; return a[1]+(b[1]-a[1])*(ms-a[0])/(b[0]-a[0]); } }
  return Math.abs(s[s.length-1][0]-ms)<1?s[s.length-1][1]:null; }
/* μέτρηση (κινητό/ρολόι): διάμεσος ανά 10′ και κινητός μέσος 30′ (κόβει κύμα, πόρτες, χέρι) */
function smooth(pts){ var s=clean(pts), by={}, ks=[]; if(!s.length) return [];
  s.forEach(function(q){ var k=Math.floor(q[0]/(10*MIN)); if(!by[k]){ by[k]=[]; ks.push(k); } by[k].push(q[1]); });
  var med={}; ks.forEach(function(k){ var a=by[k].sort(function(x,y){ return x-y; }), m=a.length>>1; med[k]=a.length%2?a[m]:(a[m-1]+a[m])/2; });
  return ks.map(function(k){ var v=0, n=0; [k-1,k,k+1].forEach(function(j){ if(med[j]!=null){ v+=med[j]; n++; } }); return [k*10*MIN+5*MIN,r2(v/n)]; }); }
/* μοντέλο: ωριαία με την ίδια λείανση 3 σημείων με τις ειδοποιήσεις (0,25 · 0,5 · 0,25) */
function smoothH(pts){ var s=clean(pts); return s.map(function(q,i){ var a=s[i-1], b=s[i+1]; return (a&&b&&q[0]-a[0]<=1.5*H&&b[0]-q[0]<=1.5*H)?[q[0],0.25*a[1]+0.5*q[1]+0.25*b[1]]:q; }); }
/* καμπές: κορυφή/πάτος αν είναι το ακρότατο μέσα σε ±win, πριν κινήθηκε ≥ prom (μέσα σε 6 ώρες) και μετά γύρισε ≥ rev (μέσα σε 6 ώρες). */
function turns(s,o){ o=o||{}; var prom=o.prom!=null?o.prom:PROM, rev=o.rev!=null?o.rev:REV, win=o.win||H, out=[];
  for(var i=1;i<s.length-1;i++){ var t=s[i][0], v=s[i][1], mx=true, mn=true, l=false, r=false;
    for(var j=0;j<s.length;j++){ if(j===i||Math.abs(s[j][0]-t)>win) continue; if(s[j][0]<t) l=true; else r=true;
      if(s[j][1]>v||(s[j][1]===v&&s[j][0]<t)) mx=false; if(s[j][1]<v||(s[j][1]===v&&s[j][0]<t)) mn=false; }
    if(!l||!r||(!mx&&!mn)) continue;
    var pre=s.filter(function(q){ return q[0]<=t&&q[0]>=t-6*H; }).map(function(q){ return q[1]; }), post=s.filter(function(q){ return q[0]>=t&&q[0]<=t+6*H; }).map(function(q){ return q[1]; });
    var bef=mx?v-Math.min.apply(null,pre):Math.max.apply(null,pre)-v, aft=mx?v-Math.min.apply(null,post):Math.max.apply(null,post)-v;
    if(bef>=prom-1e-6&&aft>=rev-1e-6) out.push({k:mx?'peak':'low',t:t,v:r2(v)}); }
  return out; }

/* ---------- ανάλυση στη στιγμή ms ----------
   series [[ms,hPa]], opt {lat,lon,meas:true για μέτρηση}. Χρησιμοποιεί μόνο τιμές ως τη στιγμή του ψαριού (ό,τι έγινε μετά δεν «εξηγεί» το ψάρι). */
function analyze(series,ms,opt){ opt=opt||{}; var lat=+opt.lat||0, lon=+opt.lon||0;
  var upto=clean(series).filter(function(q){ return q[0]<=ms+(opt.meas?5*MIN:1); });   /* πρώτα το κόψιμο, μετά η λείανση: καμία τιμή μετά το ψάρι */
  var raw=opt.meas?smooth(upto):smoothH(upto);
  if(raw.length<3) return null;
  var vNow=valAt(raw,ms); if(vNow==null){ var lq=raw[raw.length-1]; if(ms-lq[0]<=(opt.meas?20*MIN:H)) vNow=lq[1]; }
  if(vNow==null) return null;
  var at=function(s,t){ var x=valAt(s,t); return x; };
  var w=raw.map(function(q){ return [q[0],q[1]-s2(q[0],lat,lon)]; }), wNow=vNow-s2(ms,lat,lon);
  var p1=at(raw,ms-H), p3=at(raw,ms-3*H), p24=at(raw,ms-24*H), w3=at(w,ms-3*H);
  var tw=turns(w,{win:opt.meas?H:2*H}).filter(function(x){ return x.t<ms&&ms-x.t<=6*H; }), tr=turns(raw,{win:opt.meas?H:2*H}).filter(function(x){ return x.t<ms&&ms-x.t<=6*H; });
  var wt=tw.length?tw[tw.length-1]:null, rt=tr.length?tr[tr.length-1]:null;
  var o={d1:p1==null?null:r1(vNow-p1),d3:p3==null?null:r1(vNow-p3),d24:p24==null?null:r1(vNow-p24),n:raw.length};
  if(wt){ var wv=at(w,wt.t); o.turn={k:wt.k,t:wt.t,ago:Math.round((ms-wt.t)/MIN),d:r1(wNow-(wv==null?wt.v:wv))}; }
  /* καμπή που φαίνεται στην απόλυτη πίεση αλλά όχι στην πίεση καιρού = καθημερινό κύμα */
  if(rt&&!tw.some(function(x){ return x.k===rt.k&&Math.abs(x.t-rt.t)<=90*MIN; })){ var rv=at(raw,rt.t); o.dturn={k:rt.k,t:rt.t,ago:Math.round((ms-rt.t)/MIN),d:r1(vNow-(rv==null?rt.v:rv))}; }
  var w3d=w3==null?null:wNow-w3;
  o.form=o.turn&&o.turn.k==='peak'&&o.turn.d<=-REV+1e-6?'fallPeak':o.turn&&o.turn.k==='low'&&o.turn.d>=REV-1e-6?'riseLow':w3d==null?null:w3d<=-PROM+1e-6?'fall':w3d>=PROM-1e-6?'rise':'steady';
  o.w3=w3d==null?null:r1(w3d);
  /* μέτωπο (πιθανό): πάτος καιρού που ήρθε μετά από πτώση ≥ 2 hPa μέσα σε 12 ώρες */
  var lows=tw.filter(function(x){ return x.k==='low'; });
  if(lows.length){ var L=lows[lows.length-1], mxv=Math.max.apply(null,w.filter(function(q){ return q[0]<L.t&&q[0]>=L.t-12*H; }).map(function(q){ return q[1]; }).concat([L.v])); if(mxv-L.v>=2-1e-6) o.front={t:L.t,drop:r1(mxv-L.v)}; }
  o.di=diAt(ms,lat,lon);
  return o; }

/* ---------- watch-baro-j (Dinos 9/12 17:43, brief claude/alkyon-watch-pos-baro-brief-2026-12-09.md, J): πίεση ρολογιού ----------
   Από το ρολόι κρατιούνται ΜΟΝΟ οι αλλαγές, σε κομμάτια χωρίς άλμα· το ΕΠΙΠΕΔΟ έρχεται από σταθμό/μοντέλο. Κανένα υψόμετρο, καμία ρύθμιση χρήστη.
   Ίδιος κώδικας για Garmin, Apple Watch, Wear OS. Σειρά ρολογιού χωρίς v:2 (πριν τη διόρθωση του server, 6/12→) = άκυρη: δεν σβήνεται, δεν μετρά. */
var WJ=1.5, WGAP=45*MIN;
function wOk(x){ return !!(x&&Array.isArray(x.pts)&&x.v===2&&!x.inv); }
/* watch-baro-a 1.14.240 (Dinos 10/12 07:27 «Πάμε με την Α»): η πίεση του ρολογιού μετρά ΜΟΝΟ μέσα σε έξοδο (αποθηκευμένη ή ενεργή, ±15′).
   Από τη στεριά / το παρασκήνιο το βαρόμετρο αλλάζει με το υψόμετρο και έχει βήμα 1 hPa → «δόντια» στο γράφημα. */
function tripWins(){ var w=[]; try{ var A=G.AK, S=A&&A.store; (S&&S.raw?S.raw('trips'):[]).forEach(function(t){ if(t&&!t.deleted&&+t.startMs>0) w.push([+t.startMs-15*MIN,(+t.endMs>0?+t.endMs:+t.startMs+12*H)+15*MIN]); });
  var a=A&&A.ls?A.ls.get('alkyon-safe',null):null; if(a&&a.active&&+a.start>0) w.push([+a.start-15*MIN,Date.now()+15*MIN]); }catch(e){} return w; }
function tripOnly(pts,W){ if(!W){ var A=G.AK; if(!(A&&A.store&&A.store.raw)) return (pts||[]).slice(); W=tripWins(); }   /* χωρίς αποθήκη (worker/παλιά tests): όπως πριν */
  return (pts||[]).filter(function(q){ if(!Array.isArray(q)) return false; var t=+q[0]; return W.some(function(x){ return t>=x[0]&&t<=x[1]; }); }); }
/* γραμμή γραφήματος: τοπική ευθεία ±30′ (σβήνει το βήμα 1 hPa του αισθητήρα· οι καμπές/ειδοποιήσεις δεν το χρησιμοποιούν) */
function smoothLine(pts,half){ half=half||30*MIN; var a=clean(pts); return a.map(function(q){ var w=a.filter(function(x){ return Math.abs(x[0]-q[0])<=half; }), n=w.length, mx=0, my=0, sxy=0, sxx=0; w.forEach(function(x){ mx+=x[0]; my+=x[1]; }); mx/=n; my/=n; w.forEach(function(x){ sxy+=(x[0]-mx)*(x[1]-my); sxx+=(x[0]-mx)*(x[0]-mx); }); return [q[0],r2(my+(sxx?sxy/sxx:0)*(q[0]-mx))]; }); }   /* τοπική γραμμική προσαρμογή: χωρίς καθυστέρηση στα άκρα */
/* μονό σημείο > 2 hPa από ΚΑΙ τους δύο γείτονες (≤ 45′), προς την ίδια μεριά → ακίδα, αγνοείται */
function despike(pts){ var a=clean(pts); return a.filter(function(q,i){ var p=a[i-1], n=a[i+1]; if(!p||!n||q[0]-p[0]>45*MIN||n[0]-q[0]>45*MIN) return true; var d1=q[1]-p[1], d2=q[1]-n[1]; return !(Math.abs(d1)>2&&Math.abs(d2)>2&&d1*d2>0); }); }
/* κομμάτια: κόψιμο όταν αλλάζει > 1,5 hPa ανά 15′ (αυτοκίνητο, σκάλες, ασανσέρ, αλλαγή βαθμονόμησης) ή κενό > 45′ */
function wSegs(pts){ var a=clean(pts), out=[], cur=null;
  a.forEach(function(q){ var l=cur&&cur[cur.length-1]; if(!l||q[0]-l[0]>WGAP||Math.abs(q[1]-l[1])>WJ*Math.max(1,(q[0]-l[0])/(15*MIN))){ cur=[q]; out.push(cur); } else cur.push(q); });
  return out.filter(function(x){ return x.length>=2; }); }
function wSegAt(pts,ms){ var g=wSegs(pts), best=null; g.forEach(function(x){ if(x[0][0]<=ms+30*MIN&&x[x.length-1][0]>=ms-3*H-10*MIN&&(!best||x.length>best.length)) best=x; }); return best; }
/* ref(ms) → πίεση αναφοράς στη στάθμη της θάλασσας (μοντέλο / σταθμός) ή null. Κάθε κομμάτι: επίπεδο = διάμεσος (ref − ρολόι) πάνω στο κομμάτι.
   Έξοδος: [[ms,hPa,κόψιμο]]· qa = {segs, dis}: dis = μεγαλύτερη διαφωνία της αλλαγής του ρολογιού με την αναφορά (για τον admin). */
function wAnchor(pts,ref){ var g=wSegs(pts), out=[], dis=0, n=0;
  g.forEach(function(seg){ var off=seg.map(function(q){ var r=ref(q[0]); return r==null?null:r-q[1]; }).filter(function(v){ return v!=null; }); if(!off.length) return;
    var so=off.slice().sort(function(x,y){ return x-y; }), o=so[so.length>>1]; dis=Math.max(dis,so[so.length-1]-o,o-so[0]); n++;
    seg.forEach(function(q,i){ out.push([q[0],Math.round((q[1]+o)*10)/10,i===0&&out.length?1:0]); }); });
  return {pts:out,qa:{segs:n,dis:r1(dis)}}; }
/* αναφορά από ωριαία σειρά μοντέλου [[ms,hPa]] (± 1 ώρα έξω από τα άκρα) + σταθερή διόρθωση σταθμού (bias) */
function refFrom(ser,bias){ var a=clean(ser); bias=bias||0; return function(ms){ if(!a.length||ms<a[0][0]-H||ms>a[a.length-1][0]+H) return null;
  for(var i=0;i<a.length-1;i++) if(ms<=a[i+1][0]){ if(ms<a[i][0]) return a[i][1]+bias; var f=(ms-a[i][0])/Math.max(1,a[i+1][0]-a[i][0]); return a[i][1]+(a[i+1][1]-a[i][1])*f+bias; }
  return a[a.length-1][1]+bias; }; }

/* ---------- μετρημένη τάση (ptm) ---------- */
function ptrendOf(d){ return d<=-3?'fast':d<=-1?'slow':d>=1?'rise':'stable'; }
function cover(pts,ms){ var s=clean(pts).filter(function(q){ return q[0]<=ms+5*MIN&&q[0]>=ms-3*H-10*MIN; }); if(s.length<3) return null;
  if(s[s.length-1][0]-s[0][0]<0.6*3*H||ms-s[s.length-1][0]>30*MIN) return null; return s; }
/* γραμμική προσαρμογή (όπως το baro.js trend): ένα «πεταχτό» σημείο δεν αλλάζει την τάση */
function slope3(s){ var n=s.length, mx=0, my=0; s.forEach(function(x){ mx+=x[0]; my+=x[1]; }); mx/=n; my/=n; var sxy=0, sxx=0; s.forEach(function(x){ sxy+=(x[0]-mx)*(x[1]-my); sxx+=(x[0]-mx)*(x[0]-mx); }); return sxx?sxy/sxx*3*H:null; }
/* b = ψάρι, ms = στιγμή του ψαριού. Πηγή: όποια καλύπτει τις 3 ώρες πριν (≥ 3 μετρήσεις, ≥ 60%)· αν καλύπτουν και οι δύο, αυτή με τις περισσότερες. */
function measOf(b,ms){ var c=[]; [['phone',b&&b.pbaro],['garmin',b&&wOk(b.wbaro)?b.wbaro:null]].forEach(function(x){ if(!x[1]) return; var src=x[0]==='garmin'&&x[1].src?x[1].src:x[0], pts=x[0]==='garmin'?wSegAt(despike(tripOnly(x[1].pts)),ms):x[1].pts, /* watch-baro-a: μόνο μέσα σε έξοδο */ s=pts&&cover(pts,ms); if(s) c.push({src:src,s:s,all:pts}); });   /* watch-baro-j: ρολόι μόνο v:2, μόνο το κομμάτι του ψαριού */
  if(!c.length) return null; c.sort(function(a,b2){ return b2.s.length-a.s.length; }); return c[0]; }
function ptmOf(b,ms){ var m=measOf(b,ms); if(!m) return null; var d=slope3(m.s); if(d==null) return null; d=r1(d); return {v:ptrendOf(d),d3:d,src:m.src,n:m.s.length}; }

/* ---------- ψάρι ---------- */
function biteMs(b){ try{ return (G.AlkyonCore&&G.AlkyonCore.biteMs)?G.AlkyonCore.biteMs(b):(G.AK&&G.AK.biteMs?G.AK.biteMs(b):null); }catch(e){ return null; } }
/* μόνο η μέτρηση (χωρίς δίκτυο): όταν αλλάζουν τα b.pbaro / b.wbaro */
function measPatch(b,ms){ ms=ms||biteMs(b); if(!(ms>0)) return null; var m=measOf(b,ms), p={};
  var pt=ptmOf(b,ms); if(pt) p.ptm=pt; else if(b.ptm) p.ptm=null;
  var mo=m?analyze(m.all,ms,{lat:b.lat,lon:b.lon,meas:true}):null; if(mo) mo.src=m.src;
  if(b.pdyn&&b.pdyn.model){ p.pdyn=Object.assign({},b.pdyn,{meas:mo||null}); }
  else if(mo) p.pdyn={v:V,model:null,meas:mo,at:Date.now(),part:1};
  return p; }
/* μοντέλο + μέτρηση */
function pdynOf(b,model,ms){ ms=ms||biteMs(b); var mo=analyze(model,ms,{lat:b.lat,lon:b.lon}), m=measOf(b,ms), me=m?analyze(m.all,ms,{lat:b.lat,lon:b.lon,meas:true}):null; if(me) me.src=m.src;
  var o={v:V,model:mo,meas:me,at:Date.now()}, P=s2P(b.lat,b.lon); if(P.n){ o.s2={amp:r2(P.amp),pk:r2(P.pk),n:P.n}; if(P.s1) o.s2.s1=r2(P.s1.amp); } return o; }
/* s2-recompute (1.14.165, Dinos 17:26 «(α) ναι»): ψάρι που υπολογίστηκε με άλλο κύμα από αυτό που ισχύει τώρα για το κελί του
   (πρώτο κούρδισμα, ή κορυφή μετακινήθηκε ≥ 15′, ή πλάτος ≥ 0,1 hPa) → ξαναϋπολογίζεται (ίδια ουρά, ίδιο όριο κλήσεων/μέρα). */
function s2Stale(b){ if(!b||!b.pdyn||b.pdyn.na||typeof b.lat!=='number') return false; var P=s2P(b.lat,b.lon), u=b.pdyn.s2;
  if(!P.n) return !!u;   /* το κούρδισμα χάθηκε → πίσω στο μέσο */
  if(!u) return true; var dpk=Math.abs(((P.pk-u.pk)%12+18)%12-6); return dpk>=0.25||Math.abs(P.amp-u.amp)>=0.1||Math.abs((P.s1?P.s1.amp:0)-(u.s1||0))>=0.1; }
function done(b){ return !!(b&&b.pdyn&&b.pdyn.v===V&&!b.pdyn.part&&(b.pdyn.model||b.pdyn.na)); }

/* ---------- κείμενα ---------- */
function T(el,en){ return (G.AK&&G.AK.EN)||G.LANG==='en'?en:el; }
function nm(x){ return x==null?'':String(Math.abs(x)).replace('.',T(',','.')); }
var FORM={fallPeak:['πέφτει μετά από κορυφή','falling after a peak'],riseLow:['ανεβαίνει μετά από πάτο','rising after a low'],fall:['πέφτει συνεχώς','falling steadily'],rise:['ανεβαίνει συνεχώς','rising steadily'],steady:['σταθερή','steady']};
function formTxt(f){ var x=FORM[f]; return x?T(x[0],x[1]):''; }
var DIP={peak:['κορυφή','peak'],low:['πάτος','low'],fall:['πέφτει','falling'],rise:['ανεβαίνει','rising']};
function hm(t,tz){ return new Date(t+(tz||0)*MIN).toISOString().slice(11,16); }
function agoTxt(m){ var h=Math.floor(m/60), mm=m%60; if(!h) return mm+'′'; return (T(h===1?'1 ώρα':h+' ώρες',h+' h'))+(mm?' '+mm+'′':''); }
/* «έπεσε 0,6 hPa από την κορυφή των 14:20 (πριν 1 ώρα 10′)» */
function turnTxt(tn,tz){ if(!tn) return ''; var up=tn.d>0;
  return (up?T('ανέβηκε ','rose '):T('έπεσε ','fell '))+nm(tn.d)+' hPa '+(tn.k==='peak'?T('από την κορυφή των ','from the peak at '):T('από τον πάτο των ','from the low at '))+hm(tn.t,tz)+' ('+T('πριν ','')+agoTxt(tn.ago)+T(')',' ago)'); }
function hh(x){ x=((x%12)+12)%12; var m=Math.round(x*60)%720, a=Math.floor(m/60), b=m%60, f=function(h){ return (h<10?'0':'')+h+':'+(b<10?'0':'')+b; }; return f(a)+'/'+f(a+12); }
function diTxt(di){ if(!di) return ''; var x=DIP[di.ph], pk=di.pk!=null?di.pk:10;
  return T('καθημερινό κύμα: ','daily wave: ')+(x?T(x[0],x[1]):'')+' (±'+nm(di.amp)+' hPa· '+T('κορυφές ~','peaks ~')+hh(pk)+T(', πάτοι ~',', lows ~')+hh(pk+6)+(di.s1?T(' · και κύμα 24 ωρών ±',' · plus 24-hour wave ±')+nm(di.s1)+' hPa':'')+(di.n?(di.src==='model'?T(' · από τα δεδομένα καιρού της περιοχής',' · from the area’s weather data'):/comm/.test(di.src||'')?T(' · κουρδισμένο από '+di.n+' μετρήσεις testers',' · tuned from '+di.n+' tester measurements')+(/model/.test(di.src)?T(' πάνω στα δεδομένα καιρού',' on top of weather data'):''):T(' · κουρδισμένο από '+di.n+' μετρήσεις σου',' · tuned from '+di.n+' of your measurements')+(/model/.test(di.src||'')?T(' πάνω στα δεδομένα καιρού',' on top of weather data'):'')):'')+')'; }
/* μία γραμμή για το ψάρι: μορφή καιρού + καμπή + 24 ώρες */
function lineOf(o,tz){ if(!o) return ''; var s=[]; if(o.form) s.push(formTxt(o.form)); if(o.turn) s.push(turnTxt(o.turn,tz));
  if(o.d24!=null) s.push(T('24 ώρες ','24 h ')+(o.d24>0?'+':o.d24<0?'−':'±')+nm(o.d24)+' hPa'); if(o.front) s.push(T('πιθανό πέρασμα μετώπου ','possible front passage ')+hm(o.front.t,tz));
  return s.join(' · '); }
var SRC={phone:['📱 κινητό','📱 phone'],garmin:['⌚ Garmin','⌚ Garmin'],applewatch:['⌚ Apple Watch','⌚ Apple Watch'],wearos:['⌚ Wear OS','⌚ Wear OS']};
function srcTxt(s){ var x=SRC[s]; return x?T(x[0],x[1]):''; }

/* ---------- μορφή ανά ώρα στην Πρόγνωση (μόνο μοντέλο: σύγκριση μοντέλο ↔ μοντέλο, Β2) ---------- */

function fcForms(fc,lat,lon){ if(!fc||!fc.days) return {}; if(fcMemo&&fcMemo.has(fc)) return fcMemo.get(fc); var tz=fc.tz||0, s=[];
  fc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ var p=num(q.pres!=null?q.pres:q.p); if(p==null||!q.t) return; s.push([Date.parse(q.t+':00Z')-tz*MIN,p]); }); });
  s.sort(function(a,b){ return a[0]-b[0]; }); var out={};
  s.forEach(function(q){ var a=analyze(s,q[0],{lat:lat,lon:lon}); if(a) out[q[0]]=a; });
  if(fcMemo) fcMemo.set(fc,out); return out; }

var API={smoothLine:smoothLine,tripWins:tripWins,tripOnly:tripOnly,despike:despike,wOk:wOk,wSegs:wSegs,wSegAt:wSegAt,wAnchor:wAnchor,refFrom:refFrom,V:V,setSrc:setSrc,cell05:cell05,s2Stale:s2Stale,s2:s2,s2Amp:s2Amp,s2P:s2P,diAt:diAt,fitWin:fitWin,learnS2:learnS2,setTune:setTune,tune:function(){ return TUNE; },smooth:smooth,smoothH:smoothH,turns:turns,analyze:analyze,valAt:valAt,ptrendOf:ptrendOf,ptmOf:ptmOf,measOf:measOf,measPatch:measPatch,pdynOf:pdynOf,done:done,
  formTxt:formTxt,turnTxt:turnTxt,diTxt:diTxt,lineOf:lineOf,srcTxt:srcTxt,agoTxt:agoTxt,fcForms:fcForms,FORMS:['fallPeak','riseLow','fall','rise','steady']};
G.AlkyonPdyn=API;
if(!G.document||!G.AK) return;
var B=G.AK; B.pdyn=API;

/* pdyn-tune: κομμάτια μέτρησης = (1) οι σειρές 📱/⌚ των ψαριών σου (±6 ώρες, στη θέση του ψαριού) · (2) οι 48 ώρες του βαρόμετρου του κινητού
   σε κομμάτια 12 ωρών, στη θέση σου (μόνο αν δεν άλλαξες περιοχή 1°). Μία φορά τη μέρα, τοπικά (καμία κλήση δικτύου). Κρατιέται στο alkyon-v4-s2tune. */
var KT='alkyon-v4-s2tune';
/* s2-model: τοπικά αποθηκευμένα (μετρήσεις κινητού, κοινότητας, μοντέλο ανά κουτάκι) → αμέσως στο άνοιγμα, χωρίς δίκτυο */
function srcNow(own){ return {own:own||((function(){ try{ var o=JSON.parse(localStorage.getItem(KT)||'null'); return o&&o.c; }catch(e){ return null; } })()||{}),comm:commGet(),model:modelGet()}; }
/* μετρήσεις: από κάθε κομμάτι αφαιρείται πρώτα το κύμα 24 ωρών του μοντέλου (όπου υπάρχει), ώστε να μετρηθεί σωστά το 12ωρο */
function tuneWins(){ var w=[], MG=modelGet(), unS1=function(pts,lat,lon){ var M=MG[cell05(lat,lon)], s1=M&&M.s1; if(!s1||!(s1.amp>0)) return pts; return pts.map(function(q){ return [q[0],q[1]-s1.amp*Math.cos(W24*(lst(q[0],lon)-s1.pk))]; }); };
  all().forEach(function(b){ if(typeof b.lat!=='number'||typeof b.lon!=='number') return; if(b.pbaro&&Array.isArray(b.pbaro.pts)&&b.pbaro.pts.length>=12) w.push({lat:b.lat,lon:b.lon,pts:unS1(clean(b.pbaro.pts),b.lat,b.lon)});
    if(wOk(b.wbaro)) wSegs(b.wbaro.pts).forEach(function(sg){ if(sg.length>=12) w.push({lat:b.lat,lon:b.lon,pts:unS1(sg,b.lat,b.lon)}); });   /* watch-baro-j */ });
  try{ var p=B.lastPos&&B.lastPos(), ser=B.baro&&B.baro.series?B.baro.series():[]; if(p&&typeof p.lat==='number'&&ser.length){ var a=ser.slice().sort(function(x,y){ return x[0]-y[0]; }), st=a[0][0];
      for(var t=st;t<a[a.length-1][0];t+=12*H){ var seg=a.filter(function(q){ return q[0]>=t&&q[0]<t+12*H; }); if(seg.length>=12) w.push({lat:p.lat,lon:p.lon,pts:unS1(seg,p.lat,p.lon)}); } } }catch(e){}
  return w; }
/* s2-all (1.14.166): κύμα από τις μετρήσεις ΟΛΩΝ (s2_cells, ≥ 3 testers ανά κελί 1°· οι τιμές είναι ο μέσος όρος των μετρήσεων). Μία φορά τη μέρα. */
var KC='alkyon-v4-s2comm', SUPA_='https://sgfohmqwdwtkhtrebnix.supabase.co', SKEY_='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
function commGet(){ try{ var o=JSON.parse(localStorage.getItem(KC)||'null'); return o&&o.c?o.c:{}; }catch(e){ return {}; } }
function commFetch(){ var o=null; try{ o=JSON.parse(localStorage.getItem(KC)||'null'); }catch(e){} if(o&&Date.now()-o.t<DAY) return Promise.resolve(o.c); if(navigator.onLine===false) return Promise.resolve(o?o.c:{});
  return fetch(SUPA_+'/rest/v1/s2_cells?select=cell,n,users,amp,pk,base',{headers:{apikey:SKEY_,Authorization:'Bearer '+SKEY_}}).then(function(r){ return r.ok?r.json():null; })
    .then(function(rows){ var c={}; (Array.isArray(rows)?rows:[]).forEach(function(x){ if(x&&x.cell&&x.n>=TMIN&&x.users>=3) c[x.cell]={n:x.n,raw:{amp:+x.amp,pk:+x.pk},base:x.base,ok:1,comm:1,users:x.users}; });
      try{ localStorage.setItem(KC,JSON.stringify({t:Date.now(),c:c})); }catch(e){} return c; }).catch(function(){ return o?o.c:{}; }); }
/* s2-model: το κύμα του ΜΟΝΤΕΛΟΥ για κάθε κουτάκι 0,5° όπου χρειάζεται (η θέση σου και τα ψάρια σου), από τον Worker (/wx/s2?cell=…),
   το πολύ μία φορά τη μέρα ανά κουτάκι, έως 12 κουτάκια ανά φορά. Στα αυτόματα tests μόνο αν ζητηθεί (alkyon-wx-test). */
var KM='alkyon-v4-s2model', WXS='https://alkyonfishing.com/wx/s2?cell=';
function modelRaw(){ try{ return JSON.parse(localStorage.getItem(KM)||'null')||{}; }catch(e){ return {}; } }
function modelGet(){ var o=modelRaw(), c={}; Object.keys(o).forEach(function(k){ if(o[k]&&o[k].w) c[k]=o[k].w; }); return c; }
function modelFetch(){ if(navigator.onLine===false||navigator.webdriver&&localStorage.getItem('alkyon-wx-test')!=='1') return Promise.resolve(modelGet());
  var want=[], add=function(la,lo){ if(typeof la!=='number'||typeof lo!=='number') return; var k=cell05(la,lo); if(want.indexOf(k)<0) want.push(k); };
  try{ var p=B.lastPos&&B.lastPos(); if(p) add(p.lat,p.lon); }catch(e){} all().slice().sort(function(a,b){ return (biteMs(b)||0)-(biteMs(a)||0); }).forEach(function(b){ add(b.lat,b.lon); });
  var o=modelRaw(), todo=want.filter(function(k){ return !o[k]||Date.now()-(o[k].t||0)>=DAY; }).slice(0,12);
  return Promise.all(todo.map(function(k){ return fetch(WXS+encodeURIComponent(k)).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(j&&j.cell===k) o[k]={t:Date.now(),w:j.w||null}; }).catch(function(){}); }))
    .then(function(){ try{ localStorage.setItem(KM,JSON.stringify(o)); }catch(e){} return modelGet(); }); }
B.pdynComm=function(){ return Promise.all([commFetch(),modelFetch()]).then(function(){ return B.pdynTune(true); }); };
/* s2-model: στο κινητό του διαχειριστή, μία φορά τη μέρα, το κύμα από τις μετρήσεις όλων υπολογίζεται και δημοσιεύεται μόνο του (χωρίς κουμπί) */
function adminDaily(){ try{ var K='alkyon-v4-s2pub', l=+localStorage.getItem(K)||0; if(Date.now()-l<DAY||!B.portNotes||!B.portNotes.isAdmin) return;
  B.portNotes.isAdmin().then(function(y){ if(!y) return; localStorage.setItem(K,String(Date.now())); return B.loadScripts(['admin-cond.js']).then(function(){ return B.adminCond&&B.adminCond.s2Publish?B.adminCond.s2Publish():null; }); }).catch(function(){}); }catch(e){} }
B.pdynTune=function(force){ try{ var o=JSON.parse(localStorage.getItem(KT)||'null'); if(!force&&o&&Date.now()-o.t<DAY){ setSrc(srcNow(o.c)); return o.c; }
    var c=learnS2(tuneWins()); localStorage.setItem(KT,JSON.stringify({t:Date.now(),c:c})); setSrc(srcNow(c)); if(!navigator.webdriver) start(60000); /* s2-recompute: ψάρια με παλιό κύμα */ return c; }catch(e){ return null; } };
try{ setSrc(srcNow()); }catch(e){}
if(!navigator.webdriver) setTimeout(function(){ Promise.all([commFetch(),modelFetch()]).then(function(){ B.pdynTune(true); }); adminDaily(); },40000);

/* ---------- ξαναϋπολογισμός όλων των ψαριών (Dinos 12:03, Α) ----------
   Μία φορά, στο παρασκήνιο, με όριο: λίγες ομάδες τη φορά· ψάρια της ίδιας μέρας και περιοχής (0,5°) μοιράζονται μία κλήση (ωριαία πίεση
   από 30 ώρες πριν ως 1 ώρα μετά, Open-Meteo· ίδια πηγή με το γράφημα του ψαριού). Αποθηκεύεται στο ψάρι (συγχρονίζεται). Τα press/ptrend μένουν. */
var KDAY='alkyon-v4-pdyn-day', busy=false, timer=0;
function S(){ return B.store; }
function all(){ return ((S().raw?S().raw('bites'):S().bites())||[]).filter(function(b){ return b&&!b.deleted; }); }
function eligible(b){ var ms=biteMs(b); return !b.gear&&typeof b.lat==='number'&&typeof b.lon==='number'&&Math.abs(b.lat)<=90&&Math.abs(b.lon)<=180&&ms>Date.UTC(2000,0,1)&&ms<Date.now()-H; }
var needs=[s2Stale];   /* cond-turns: και άλλα πεδία που πρέπει να υπολογιστούν (π.χ. b.cdyn) · s2-recompute: ψάρια με παλιό κύμα */
B.pdynNeed=function(f){ needs.push(f); };
function need(b){ return needs.some(function(f){ try{ return !!f(b); }catch(e){ return false; } }); }
function fin(b){ return (done(b)||!!(b.pdyn&&b.pdyn.na&&b.pdyn.v===V))&&!need(b); }
function todo(){ return all().filter(function(b){ return eligible(b)&&!fin(b); }); }
function progress(){ var e=all().filter(eligible), d=e.filter(function(b){ return fin(b); }).length; return {done:d,total:e.length,todo:e.length-d}; }
function iso(ms){ return new Date(ms).toISOString().slice(0,10); }
function getJson0(u){ var ac=('AbortController' in G)?new AbortController():null, t=setTimeout(function(){ if(ac) ac.abort(); },15000);
  return fetch(u,ac?{signal:ac.signal}:{}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).finally(function(){ clearTimeout(t); }); }
/* wx-worker 1.14.161 → wx-app-trim 1.14.162: η διεύθυνση του Worker και η εφεδρεία είναι πλέον σε ΕΝΑ σημείο για όλη την εφαρμογή (v4/wxsrc.js). */
function getJson(u){ return getJson0(u); }
/* ωριαία σειρά: πίεση (και ό,τι άλλο ζητηθεί: cond-turns άνεμος από τον καιρό, νερό και ρεύμα από τη θάλασσα, ίδια μία ομάδα) */
var HV=['pressure_msl'], MV=[];
function fetchH(lat,lon,t0,t1){ var age=Date.now()-t0, recent=age<80*DAY, past=Math.min(92,Math.ceil(age/DAY)+1), pos='latitude='+lat.toFixed(3)+'&longitude='+lon.toFixed(3)+'&timezone=GMT', hv=HV.join(',');
  var u=recent?'https://api.open-meteo.com/v1/forecast?'+pos+'&hourly='+hv+'&past_days='+past+'&forecast_days=1&wind_speed_unit=kn'
              :'https://archive-api.open-meteo.com/v1/archive?'+pos+'&hourly='+hv+'&start_date='+iso(t0)+'&end_date='+iso(t1)+'&wind_speed_unit=kn';
  var mu=MV.length?'https://marine-api.open-meteo.com/v1/marine?'+pos+'&hourly='+MV.join(',')+'&cell_selection=sea'+(recent?'&past_days='+past+'&forecast_days=1':'&start_date='+iso(t0)+'&end_date='+iso(t1)):null;
  var out={t:[]}, add=function(j,keys){ var hh=j&&j.hourly; if(!hh||!hh.time) return; hh.time.forEach(function(ts,i){ var ms=Date.parse(ts+'Z'); if(ms<t0-H||ms>t1+H) return; var k=out.t.indexOf(ms); if(k<0){ out.t.push(ms); k=out.t.length-1; } keys.forEach(function(x){ (out[x]=out[x]||[])[k]=num(hh[x]&&hh[x][i]); }); }); };
  return getJson(u).then(function(j){ add(j,HV); if(!out.t.length) return null;
    return (mu?getJson(mu).then(function(m){ add(m,MV); },function(e){ var c=parseInt(e&&e.message,10); if(!(c>=400&&c<500&&c!==429)) out.seaErr=1; }):Promise.resolve()).then(function(){ return out; }); }); }
B.pdynVars=function(a,m){ (a||[]).forEach(function(k){ if(HV.indexOf(k)<0) HV.push(k); }); (m||[]).forEach(function(k){ if(MV.indexOf(k)<0) MV.push(k); }); };   /* cond-turns */
var hooks=[];   /* cond-turns: function(b,S,ms) → patch */
B.pdynHook=function(f){ hooks.push(f); };
function groups(list){ var g={}; list.forEach(function(b){ var ms=biteMs(b), k=iso(ms)+'|'+Math.round(b.lat*2)/2+'|'+Math.round(b.lon*2)/2; (g[k]=g[k]||[]).push(b); });
  return Object.keys(g).map(function(k){ return g[k]; }); }
function dayCount(){ var d=null; try{ d=JSON.parse(localStorage.getItem(KDAY)||'null'); }catch(e){} var td=iso(Date.now()); return d&&d.d===td?d:{d:td,n:0}; }
function bump(){ var d=dayCount(); d.n++; try{ localStorage.setItem(KDAY,JSON.stringify(d)); }catch(e){} }
var MAXDAY=80, PER=4;
function patchOf(cur,Sr,m){ var p={};
      if(Sr){ var ser=[]; Sr.t.forEach(function(t,i){ var v=Sr.pressure_msl&&Sr.pressure_msl[i]; if(v!=null) ser.push([t,v]); });
        var pd=pdynOf(cur,ser,m); if(!pd.model) pd.na=1; p.pdyn=pd; var pt=ptmOf(cur,m); if(pt) p.ptm=pt;
        hooks.forEach(function(f){ try{ var x=f(cur,Sr,m); if(x) Object.assign(p,x); }catch(e){} }); }
      else { p.pdyn={v:V,model:null,meas:null,na:1,at:Date.now()}; hooks.forEach(function(f){ try{ var x=f(cur,null,m); if(x) Object.assign(p,x); }catch(e){} }); }
  return p; }
/* m-tz-repair: υπολογισμός για συγκεκριμένη στιγμή, χωρίς να γράφει τίποτα */
function calcAt(b,m){ return fetchH(+b.lat,+b.lon,m-30*H,m+H).then(function(Sr){ return Sr?Object.assign(patchOf(b,Sr,m),{seaErr:!!Sr.seaErr}):null; }); }
/* m-tz-auto (Dinos 1/1/2027 11:01): το Open-Meteo δεν δίνει πια ρεύμα πριν από τις 8/11/2025. Ψάρι που ξαναϋπολογίζεται (s2Stale) κρατά το ρεύμα που είχε, αλλιώς χανόταν χωρίς αντίγραφο */
function keepCur(p,b){ var o=b.cdyn&&b.cdyn.cur; if(p&&p.cdyn&&!p.cdyn.cur&&o){ p.cdyn=Object.assign({},p.cdyn,{cur:o}); delete p.cdyn.na; } return p; }
function runGroup(gb){ var ms=gb.map(biteMs), t0=Math.min.apply(null,ms)-30*H, t1=Math.max.apply(null,ms)+H, la=gb[0].lat, lo=gb[0].lon;
  bump(); return fetchH(la,lo,t0,t1).then(function(Sr){ gb.forEach(function(b0){ var cur=all().filter(function(x){ return x.id===b0.id; })[0]; if(!cur) return; var m=biteMs(cur), p=keepCur(patchOf(cur,Sr,m),cur);
      S().save('bites',Object.assign({},cur,p)); }); }); }
function step(){ clearTimeout(timer); if(busy||navigator.onLine===false) return; var list=todo(); if(!list.length) return;
  if(dayCount().n>=MAXDAY) return; busy=true; var gs=groups(list).slice(0,PER), i=0;
  (function next(){ if(i>=gs.length){ busy=false; timer=setTimeout(step,10*MIN); return; }
    runGroup(gs[i++]).catch(function(){}).then(function(){ setTimeout(next,2500); }); })(); }
function start(ms){ clearTimeout(timer); timer=setTimeout(step,ms==null?25000:ms); }
/* watch-baro-j: ψάρια με σειρά ρολογιού χωρίς v:2 (διπλή διόρθωση υψομέτρου, 6/12→): η σειρά σημαδεύεται άκυρη (δεν σβήνεται)
   και η μετρημένη τάση / μορφή ξαναϋπολογίζονται χωρίς αυτήν (από το κινητό αν υπάρχει, αλλιώς τίποτα). Τοπικά, χωρίς δίκτυο. */
function wFix(){ var n=0; try{ all().forEach(function(b){ var w=b.wbaro, bad=w&&Array.isArray(w.pts)&&w.v!==2&&!w.inv, ptG=b.ptm&&b.ptm.src&&b.ptm.src!=='phone'&&!wOk(w), meG=b.pdyn&&b.pdyn.meas&&b.pdyn.meas.src&&b.pdyn.meas.src!=='phone'&&!wOk(w);
      if(!bad&&!ptG&&!meG) return; var nb=Object.assign({},b); if(bad) nb.wbaro=Object.assign({},w,{inv:'alt2'}); var p=measPatch(nb,biteMs(nb))||{};
      if(p.ptm===null) p.ptm=undefined; if(!p.ptm&&ptG) p.ptm=undefined; if(meG&&!p.pdyn) p.pdyn=Object.assign({},b.pdyn,{meas:null});
      S().save('bites',Object.assign(nb,p)); n++; }); }catch(e){} return n; }
B.pdynWFix=wFix;
setTimeout(wFix,navigator.webdriver?500:8000); if(B.on) B.on('sync',function(){ setTimeout(wFix,1500); });
B.pdynJob={keepCur:keepCur,calc:calcAt,todo:todo,progress:progress,step:step,start:start,run:runGroup,_groups:groups,_fetch:fetchH};
/* στους αυτόματους ελέγχους (navigator.webdriver) δεν ξεκινά μόνο του· το test το καλεί με B.pdynJob.step() */
if(!G.__pdynNoJob&&!navigator.webdriver) start();
})(typeof window!=='undefined'?window:globalThis);
