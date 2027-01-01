/* Alkyon 4 · m-topcard (16/12/2026): πάνω κάρτα καιρού άκρη-άκρη με ταινία ώρας τύπου Windy.
   - Φεύγει η κάτω κάρτα ανέμου/κύματος (#ndMapDock: slider, υπόμνημα)· ο κρυφός #ndWindSl μένει για days()/jump() του wxfx.js.
   - Το κάτω μενού (Πρόγνωση · Χάρτης · βάρκα · Ημερολόγιο · Προφίλ) δεν αλλάζει και δεν μαζεύεται πια με τον άνεμο/κύμα.
   - Γραμμή 1: τιμές στον σταυρό για την ώρα της ταινίας (άνεμος από πού + βέλος προς τα πού, ριπές, κύμα, περίοδος) + σήμα «ΠΡΟΓΝΩΣΗ · +18h».
   - Γραμμή 2: ταινία ώρας. Σταθερός δείκτης στη μέση, η ταινία κυλάει από κάτω (~36 ώρες ορατές), μπάρες ανέμου, γραμμή κύματος, νύχτα σκούρα,
     λωρίδα ορίων (όρια ασφαλείας του χρήστη με ριπές και περίοδο κύματος). ▶ αριστερά και «Τώρα» δεξιά (48×48, μόνο πάτημα)·
     η ζώνη συρσίματος αρχίζει > 32 px από κάθε άκρη (back swipe Android).
   - Γραμμή 3: κλίμακα του χρώματος του χάρτη (Bft ή m).
   - Πάτημα στην κεφαλίδα → μία γραμμή (και πάλι πίσω). Σε έξοδο δεν εμφανίζεται (m-topcard-trip). */
(function(){
'use strict';
var B=window.AK; if(!B) return; var T=B.T, EN=B.EN;
var VIS=36, shEl=null, limSt=null, stormEl=null, ptrEl=null, el=null, l1=null, src=null, zone=null, cv=null, bub=null, pb=null, nowB=null, gapEl=null, gapT=null, gapB=null, scale=null, hdr=null, info=null;
var on=false, pos=0, S0=null, drag=null, fling=0, lastHi=-1, ser=null, serKey='', pfc=null, pfKey='', pfAt=0, pfBusy=false, mvT=0;
function W(){ return window.AlkyonWindMap; }
function SS(){ return window.AlkyonSeaState; }
function U(){ return window.AlkyonUnits; }
function bc(c){ return document.body.classList.contains(c); }
function windOn(){ var w=W(); return !!(w&&w.shown&&w.shown()); }
function seaOn(){ return bc('ndsea'); }
function wxAny(){ var w=W(); return !!(w&&w.on&&w.on())&&(windOn()||seaOn()); }
/* m-timeline: «Βροχή» (ραντάρ πίσω + πρόγνωση μπροστά) ή «Σύννεφα» (δορυφόρος πίσω + πρόγνωση μπροστά) στην ίδια ταινία */
function ext(){ try{ return B.tlExt?B.tlExt():null; }catch(e){ return null; } }
function anyOn(){ return wxAny()||!!ext(); }
/* m-wxcard-rain (Μ5.39, 27/12/2026 · Dinos 26/12 14:13): με ΜΟΝΟ Βροχή ή Σύννεφα η νέα κάτω κάρτα θέλει κι αυτή ώρες ανέμου για την κρίση → το πλέγμα φορτώνει κρυφά (start({hidden:true}), δεν ζωγραφίζεται).
   qOwn = τον άνοιξε η κάρτα, όχι ο χρήστης (δεν αποθηκεύεται, δεν μετρά ως ανοιχτό στρώμα) · qFail = δεν ήρθε σε 12″ ή απέτυχε χωρίς παλιές ώρες → μένει η παλιά πάνω κάρτα ώσπου να έρθει, χωρίς πήγαινε-έλα.
   Με εξοικονόμηση δεδομένων δεν ξεκινά ποτέ. Σε έξοδο, ή όταν κλείσει το στρώμα, σταματά αμέσως· σε χάρακα ή άλλη σελίδα μετά από 30″ */
var qOwn=false, qWant=false, qFail=false, qFell=false, qT=0, qOffT=0, qTm=0, QMAX=12000, QOFF=30000, qHs=null, qHsT=0, qReT=0, QOLD=3*3600000;
function saveD(){ try{ return !!(navigator.connection&&navigator.connection.saveData); }catch(e){ return false; } }
function pillOn(){ try{ return !!(B.wxPill&&B.wxPill.on&&B.wxPill.on()); }catch(e){ return false; } }
function qHours(){ var w=W(); return !!(w&&w.hours&&(w.hours()||[]).length); }
function tcW(){ try{ return !!(B.tripCard&&B.tripCard.want()); }catch(e){ return false; } }
function tcOn(){ try{ return !!(B.tripCard&&B.tripCard.on()); }catch(e){ return false; } }
function quietOn(){ var w=W(); return !!(qOwn&&qWant&&w&&w.on&&w.on()); }
function qOldH(ms){ return qHours()&&Date.now()-qHsT>ms; }
function quiet(){ var w=W(), x=ext(), hs0=w&&w.hours?w.hours():null; if(hs0!==qHs){ qHs=hs0; qHsT=Date.now(); } /* πότε ήρθε το πλέγμα: ο άνεμος κρατά το παλιό στη μνήμη και μετά από stop */ qWant=eligible()&&(!trip()||tcW())&&!bc('nocross')&&pillOn()&&!saveD()&&(!!x||(trip()&&tcW())); /* m-trip-wxcard: σε έξοδο οι ώρες φορτώνουν κρυφά για τη γραμμή ορίων και την κάτω κάρτα */
  if(windOn()||seaOn()){ qOwn=qFail=qFell=false; qT=qOffT=0; return; } /* ο χρήστης άνοιξε Άνεμο ή Κύμα: ο άνεμος είναι πια δικός του */
  if(!qWant){ qT=0; qFail=qFell=false; if(!qOwn) return; if(!qOffT) qOffT=Date.now(); if((trip()&&!tcW())||(bc('mapclean')&&!x&&!trip())||!pillOn()||saveD()||Date.now()-qOffT>QOFF){ qOwn=false; qOffT=0; if(w&&w.on&&w.on()) w.stop(); } return; }
  qOffT=0; if(!qT){ qT=Date.now(); clearTimeout(qTm); qTm=setTimeout(function(){ check(); try{ if(B.wxCard) B.wxCard.sync(); }catch(e){} },QMAX+50); }
  if(w&&w.start&&!w.on()){ qOwn=true; qReT=Date.now(); window.AlkyonWindErr=null; w.start({hidden:true}); }
  else if(quietOn()&&qOldH(2*3600000)&&Date.now()-qReT>1800000&&navigator.onLine!==false){ qReT=Date.now(); w.stop(); w.start({hidden:true}); } /* πάνω από 2 ώρες: ξαναφορτώνει, το πολύ ανά 30′ */
  if(qHours()) qFail=false; else if(window.AlkyonWindErr||(navigator.onLine===false&&!B.wxStore)/* m-map-offwx: χωρίς σήμα πρώτα η αποθήκη· το AlkyonWindErr έρχεται αν δεν έχει τίποτα */||Date.now()-qT>QMAX) qFail=qFell=true; }
/* only = μόνο Βροχή / Σύννεφα · wait = η νέα κάρτα ανοίγει ήδη, με «…», ώσπου να έρθουν οι ώρες · fell = μεσολάβησε η παλιά κάρτα */
function quietSt(){ return {only:!!ext()&&!windOn()&&!seaOn(),wait:qWant&&!qFail&&!wxAny()&&!(quietOn()&&qHours()),fell:qFell}; }
/* πότε φαίνεται: καθαρός χάρτης, άνεμος ή κύμα ανοιχτό, όχι σε έξοδο (εκεί η κάρτα έρχεται στο m-topcard-trip) */
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton'); }
/* m-topcard-trip: σε έξοδο η ίδια κάρτα (όχι ξεχωριστό πάνελ): καιρός στη θέση του σκάφους, γραμμή ορίων, Speed/Back by· η ταινία μόνο με πάτημα */
function trip(){ return bc('ontrip')||bc('maptrip'); }
var sayEl=null, said5=false, stripOpen=false, idleT=0, idleEnd=0, cdT=0, lim=null, panelSlot=null, openB=null, cdEl=null;
function collapsed(){ if(trip()) return !stripOpen; if(bc('wxcardon')) return false; /* m-map-wxcard β: με τη νέα κάτω κάρτα η πάνω είναι κρυμμένη αλλά δουλεύει (ώρα, κλίμακα) */ return B.ls.get('alkyon-v4-wxtopc',false)===true; }
var COMP=B.COMP8; /* m-fc-fix2 #4: κοινά γράμματα πυξίδας (core.js) */
function dn(d){ return COMP[Math.round((((d%360)+360)%360)/45)%8]; }
function num(x,d){ return B.num?B.num(x,d):(EN?x.toFixed(d):x.toFixed(d).replace('.',',')); }
function windTxt(kn){ var u=U(); if(u&&u.windP){ var p=u.windP(kn); return p[0]+' '+p[1]; } return Math.round(kn)+' kn'; }
function windNum(kn){ var u=U(); if(u&&u.windP) return u.windP(kn)[0]; return String(Math.round(kn)); }
function waveTxt(m){ var u=U(); return u&&u.wave?u.wave(m):num(m,1)+' m'; }
function msOf(t){ return Date.parse(String(t).slice(0,13)+':00:00Z'); }
function hourLab(ms,long){ var d=new Date(ms); try{ return d.toLocaleString(EN?'en-GB':'el-GR',long?{weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}:{weekday:'short'}).replace(',',''); }catch(e){ return d.toISOString().slice(11,16); } }
function pad(n){ return (n<10?'0':'')+n; }
/* ύψος ήλιου (μοίρες), ίδιοι τύποι χαμηλής ακρίβειας με το pwchart.js / bitewx.js */
function sunAlt(ms,lat,lon){ var RD=Math.PI/180, d=ms/86400000+2440587.5-2451545, M=(357.529+0.98560028*d)*RD, lam=(M/RD+1.9148*Math.sin(M)+0.02*Math.sin(2*M)+180+102.9372)*RD, e=(23.4393-3.6e-7*d)*RD;
  var ra=Math.atan2(Math.sin(lam)*Math.cos(e),Math.cos(lam)), dec=Math.asin(Math.sin(e)*Math.sin(lam)), Hh=(280.1470+360.9856235*d)*RD /* m-fc-fix #8: σταθερές του ίδιου (χαμηλής ακρίβειας) συστήματος με τα λ/M· με τις GMST η ανατολή/δύση έβγαινε 2′ νωρίτερα (PyEphem Πόλις 15/12: 06:50:47 / 16:39:52) */+lon*RD-ra, ph=lat*RD;
  return Math.asin(Math.sin(ph)*Math.sin(dec)+Math.cos(ph)*Math.cos(dec)*Math.cos(Hh))/RD; }
/* όρια: τα όρια ασφαλείας του χρήστη (Πρόγνωση › όρια: άνεμος, ριπές, κύμα). 2 = εκτός ορίων ✕ · 1 = κοντά στο όριο ! · 0 = μέσα.
   Κοντά = ≥ 80% κάποιου ορίου, ή κοντό απότομο κύμα (περίοδος < 4 s με κύμα ≥ μισό όριο). Καταιγίδα (κωδικός ≥ 95) = εκτός. */
function lims(){ try{ if(window.PF&&PF.lims) return PF.lims(); }catch(e){} return {wind:14,wave:0.9,gust:24}; }
function level(L,w,g,h,tp,code){
  if((w!=null&&w>L.wind)||(g!=null&&g>L.gust)||(h!=null&&h>L.wave)||(code!=null&&code>=95)) return 2; if(w==null&&h==null) return -1; /* m-map-offwx (κριτική 31/12): γνωστή καταιγίδα ή ριπές πάνω από το όριο φαίνονται και χωρίς άνεμο και κύμα */
  if((w!=null&&w>0.8*L.wind)||(g!=null&&g>0.8*L.gust)||(h!=null&&h>0.8*L.wave)||(h!=null&&tp>0&&tp<4&&h>=0.5*L.wave)) return 1; return 0; }
B.wxTopLevel=level; /* για τα tests */
/* m-wx-7days-2 (22/12/2026, Dinos 21/12 21:07 + 22/12 11:07): πόσο βέβαιη είναι η πρόγνωση ανά στρώμα. «Μέρα Ν» = το Ν-οστό 24ωρο από την τρέχουσα ώρα
   (ίδιος τρόπος μέτρησης με τη διαγράμμιση των ημερών 6–7). Βροχή / καταιγίδα «λιγότερο βέβαιο» από τη μέρα 3, ρεύματα από τη μέρα 4,
   συμπέρασμα ορίων «ενδεικτικό» στις μέρες 5–7, καταιγίδα μετά τη μέρα 4 μόνο ως «⚡?» στη μέρα (ποτέ «✕» σε ώρα), κανένα συμπέρασμα μετά τη μέρα 7. */
var UNC={rain:48,cur:72,ind:96,storm:96,all:120,end:168};
function n0(){ return Math.floor(Date.now()/3600000)*3600000; }
function unc(ms,now){ var d=(ms-(now==null?n0():now))/3600000; return {d:d,rain:d>=UNC.rain,cur:d>=UNC.cur,ind:d>=UNC.ind&&d<UNC.end,stormDay:d>=UNC.storm,past:d>=UNC.end}; }
function dayKey(ms){ var d=new Date(ms); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
/* κωδικός καταιγίδας όπως μετράει στο συμπέρασμα της ΩΡΑΣ: μετά τη μέρα 4 δεν μετράει (η μέρα παίρνει «⚡?») */
function codeAt(code,ms,now){ return unc(ms,now).stormDay?null:code; }
/* μέρες (τοπική ημερομηνία) με πιθανή καταιγίδα μετά τη μέρα 4: από ζεύγη [ms, κωδικός] */
function stormDays(pairs,now){ var o={}; (pairs||[]).forEach(function(q){ var u=unc(q[0],now); if(q[1]!=null&&q[1]>=95&&u.stormDay&&!u.past) o[dayKey(q[0])]=1; }); return o; }
/* m-wx-7days-3 (22/12/2026, Dinos 18:20 «Ναι» στα Β1–Β4 μετά τον έλεγχο 4 agents): τι ΛΕΙΠΕΙ από την κρίση μιας ώρας. 'g' = ριπές, 'h' = κύμα (μόνο σε θάλασσα).
   Κανόνας: λείπει κάτι → ποτέ «✓» (το πολύ «!»)· μετά τις 96 ώρες χωρίς ριπές ή χωρίς κωδικό καιρού → κανένα συμπέρασμα. */
function miss(w,g,h,sea,code){ return (w==null?'w':'')+(g==null?'g':'')+(sea&&h==null?'h':'')+(arguments.length>4&&code==null?'t':''); } /* 't' = χωρίς κωδικό καιρού (καταιγίδα άγνωστη) */
function lvFix(lv,mi,code,u){ if(lv<0||lv===2) return lv; /* ένα «✕» από άνεμο / κύμα δεν κρύβεται ποτέ επειδή λείπει κάτι άλλο */ if(u.stormDay&&(mi.indexOf('g')>=0||code==null)) return -1; return lv===0&&mi?1:lv; }
/* m-depth-land: πρώτα η ακριβής ακτή (B.landIs), μετά η χοντρή μάσκα. edgeSt: 'edge' = βράχια ως 20 m από την ακτή, 'unk' = υπάρχει ακριβής ακτή για εδώ αλλά δεν έχει φορτώσει → ποτέ «✓» (η χοντρή μάσκα δεν ξέρει όλα τα νησάκια) */
function edgeSt(c){ if(!B.landPtNow||(pfc&&pfc.lake)) return ''; var n=B.landPtNow(c.lat,c.lng); return n.k==='edge'?'edge':n.k==='unknown'&&n.cov?'unk':''; }
function landPt(c){ if(B.landIs) return !(pfc&&pfc.lake)&&B.landIs(c.lat,c.lng); var ld=-1; try{ ld=B.landAt?B.landAt(c.lat,c.lng):-1; }catch(e){} return !(pfc&&pfc.lake)&&(ld===true||ld===1); }
function seaPt(c){ if(B.landIs) return !(pfc&&pfc.lake)&&!B.landIs(c.lat,c.lng); var ld=-1; try{ ld=B.landAt?B.landAt(c.lat,c.lng):-1; }catch(e){} return !(pfc&&pfc.lake)&&ld!==true&&ld!==1; }
function missTxt(mi){ if(mi==='m') return T('λείπει μοντέλο κύματος','a wave model is missing'); if(mi==='o') return T('παλιά πρόγνωση κύματος','old wave forecast'); if(mi==='q') return T('παλιά πρόγνωση για ριπές και καταιγίδα','old gust and storm forecast'); if(mi.charAt(0)==='d') return T('ένα μοντέλο δίνει κύμα ','one model gives waves of ')+waveTxt(+mi.slice(1)); var a=[]; if(mi.indexOf('w')>=0) a.push(T('ανέμου','wind')); if(mi.indexOf('g')>=0) a.push(T('ριπών','gust')); if(mi.indexOf('h')>=0) a.push(T('κύματος','wave')); if(!a.length&&mi.indexOf('t')>=0) a.push(T('καταιγίδας','thunderstorm')); if(!a.length) return '';
  var l=a.pop(); return T('χωρίς δεδομένα ','no ')+(a.length?a.join(', ')+T(' και ',' or '):'')+l+T('',' data'); }
/* m-wx-7days-3: η πρόγνωση σημείου ισχύει ΜΟΝΟ για το κελί του σταυρού (και όσο σέρνεις τον χάρτη, πριν τρέξει το pfLoad) */
var pfFt=0; /* m-wind-fresh Ε2: πότε κατέβηκε στ’ αλήθεια η πρόγνωση σημείου (0 = άγνωστο) */ function pfOld(h){ return !(pfFt>0&&pfFt<=Date.now()+300000&&Date.now()-pfFt<=(h||6)*3600000); } /* ριπές και κωδικός καταιγίδας άνω των 6 ωρών: ποτέ «✓»· «!», «✕», «⚡» μένουν */
var pfLL=null; /* κέντρο του κελιού της πρόγνωσης σημείου που κρατάμε */
function pfNear(c){ return !!(pfLL&&Math.abs(c.lat-pfLL.lat)<=0.05&&Math.abs(c.lng-pfLL.lng)<=0.06); } /* ως ~5 km από το κέντρο του κελιού: ο σταυρός μετακινείται λίγο όταν αλλάζει ύψος η κάρτα, χωρίς αυτό η κάρτα θα αναβόσβηνε */
function pfOk(c){ if(!pfc||!pfc.days) return false; return !(B.crossFc&&pfLL)||pfNear(c); }
function pfCellOff(c){ try{ return !!(B.crossFc&&B.crossFc.cell&&B.crossFc.cell(c.lat,c.lng).k!==pfKey); }catch(e){ return false; } }
/* κελί από τη μνήμη χωρίς ολόκληρη πρόγνωση (παλιότερο από τα 3 πιο πρόσφατα, ή μετά από επανεκκίνηση): οι ώρες του αρκούν για ριπές / κωδικό */
function hfc(e){ if(!e||!e.h||!e.h.length) return null; return {tz:0,_h:1,days:[{hours:e.h.map(function(r){ return {t:new Date(r[0]).toISOString(),wind:r[1],gust:r[2],dir:r[3],wave:e.cut&&!(r[4]>lims().wave)?null:r[4],period:r[5],code:r[6]}; })}]}; }
B.wxUnc={H:UNC,at:unc,codeAt:codeAt,stormDays:stormDays,dayKey:dayKey,miss:miss,lvFix:lvFix};
function cross(){ var c=null; try{ c=(B.crossFrozen&&B.crossFrozen())||B.crossLL||(B.crossAt&&B.crossAt()); }catch(e){} if(!c){ try{ c=window.AlkyonCore.map().getCenter(); }catch(e){} } return c; }
/* σειρά ωρών στον σταυρό: άνεμος από το πλέγμα του χάρτη (ίδιο με το χρώμα και τα σωματίδια), κύμα από τα μοντέλα του χάρτη (ίδιο με το χρώμα
   και τις ισοϋψείς: «ένα νούμερο κύματος παντού»), ριπές/καταιγίδα από την πρόγνωση σημείου (ίδια με την Πρόγνωση). */
function series(){ var w=W(); if(!w||!w.hours) return null; var hs=w.hours()||[]; if(!hs.length) return null; var c=cross(); if(!c) return null;
  if((!pfOk(c)||pfCellOff(c))&&!series.pl){ series.pl=1; try{ pfLoad(); }catch(e){} series.pl=0; }
  else if(pfAged()&&!series.pl&&B.crossFc){ series.pl=1; try{ pfLoad(); }catch(e){} series.pl=0; } /* m-wind-fresh: και με ακίνητο χάρτη· πριν οι ριπές και η καταιγίδα έμεναν όπως ήρθαν ώσπου να κουνηθεί ο χάρτης */
  return seriesOn(c,w,hs); }
/* πρόγνωση σημείου άνω των 4 ωρών (με εξοικονόμηση δεδομένων: 6) σε ορατή εφαρμογή → ζητιέται ξανά, με τους κανόνες του B.crossFc (ένα αίτημα τη φορά, παύση 60″ μετά από λάθος) */
function pfAged(){ return !!pfc&&!document.hidden&&navigator.onLine!==false&&!(pfFt>0&&Date.now()-pfFt<=(saveD()?6:4)*3600000); }
/* m-map-tapcard: οι ΙΔΙΟΙ κανόνες για οποιοδήποτε σημείο. Το seriesOn διαβάζει την πρόγνωση σημείου από pfc / pfKey / pfAt / pfLL· για το σημείο που πάτησες μπαίνουν
   προσωρινά (σύγχρονα, χωρίς ζωγραφική ανάμεσα) τα δικά του και ξαναγυρίζουν του σταυρού */
var serP=null, serPKey='', serPL='';
function seriesFor(c){ var w=W(); if(!w||!w.hours||!c) return null; var hs=w.hours()||[]; if(!hs.length) return null; var st=B.crossFc?B.crossFc(c.lat,c.lng,2):null, e=st&&st.e, efc=e?(e.fc||hfc(e)):null, k0=[pfc,pfKey,pfAt,pfLL,ser,serKey,pfFt], o=null; pfFt=efc?e.ft||0:0;
  pfc=efc||null; pfKey=efc?e.k:''; pfAt=efc?e.at:0; pfLL=efc?{lat:e.lat,lng:e.lng}:null; var lk=''; try{ lk=JSON.stringify([lims(),!!(B.nightStrict&&B.nightStrict())]); }catch(x){} if(lk!==serPL){ serPL=lk; serP=null; } /* άλλαξαν τα όρια */ ser=serP; serKey=serPKey;
  try{ o=seriesOn(c,w,hs); o.pt=1; serP=ser; serPKey=serKey; }finally{ pfc=k0[0]; pfKey=k0[1]; pfAt=k0[2]; pfLL=k0[3]; ser=k0[4]; serKey=k0[5]; pfFt=k0[6]; } return o; }
function seriesOn(c,w,hs){ /* m-wx-7days-3: ο σταυρός άλλαξε κελί χωρίς κίνηση του χάρτη (π.χ. άνοιξε η κάρτα) → ζήτα το σωστό κελί· πριν έμεναν οι ριπές του παλιού ώσπου να κουνηθεί ο χάρτης */
  var sea0=seaPt(c), wq={st:'',key:'0'}; try{ if(SS()&&SS().stateAt) wq=SS().stateAt(c.lat,c.lng); }catch(e){} if(!sea0) wq.st=''; /* m-map-wxcard-d: φορτώνει / λείπει μοντέλο κύματος */
  var NW=n0(), eS=edgeSt(c), key=NW+'|'+eS+c.lat.toFixed(3)+','+c.lng.toFixed(3)+'|'+hs[0]+'|'+hs.length+'|'+(pfOk(c)?pfKey+pfAt+(pfOld()?'o':''):0)+'|'+(seaPt(c)?1:0)+'|'+wq.key; var ob=null, hr0=Math.floor(Date.now()/HR)*HR; try{ if(w.obsNear){ var La=lims(); if(sunAlt(Date.now(),c.lat,c.lng)<-0.833&&B.nightStrict&&B.nightStrict()&&B.nightLims) La=B.nightLims(La); ob=w.obsNear(c.lat,c.lng,La); if(ob&&!ob.over) ob=null; if(ob) ob.L=La; } }catch(e){} key+='|'+(ob?ob.name+ob.sp+'/'+ob.gust+hr0:''); /* m-map-obs-verdict: σταθμός κοντά μετρά πάνω από το όριο */
  var ask=-1; try{ if(w.meta&&w.meta().ask) ask=w.idx(); }catch(e){} /* m-wind-fresh Β7: η ώρα που είχες διαλέξει λείπει από τον νέο άνεμο: η πλησιέστερη, χωρίς κρίση ώσπου να διαλέξεις */
  var oldW=isOld(); key+=(ask>=0?'|a'+ask:'')+(quietOn()?'|q':'')+(oldW?'|old':''); /* παλιός άνεμος: κανένα «✓» ούτε στην πάνω κάρτα (lvMap0) */ if(ser&&serKey===key&&ser.t===hs) return ser; /* train-387: νέο πλέγμα ανέμου με τις ίδιες ώρες → ξανά */
  var wA=NaN; try{ wA=w.meta?Date.parse(w.meta().at):NaN; }catch(e){} /* m-map-offwx: πραγματική ώρα κάθε κομματιού, για το «πριν από … ώρες» */
  var o={aged:[],atW:wA>0?wA:0,atP:null,atH:null,t:hs,ms:hs.map(msOf),w:[],d:[],g:[],h:[],tp:[],hd:[],code:[],lv:[],night:[],miss:[],cap:[],lat:c.lat,lon:c.lng,wst:wq.st,saved:!!wq.sv||!!(w.meta&&w.meta().src==='saved'),land:landPt(c),edge:eS==='edge',unk:eS==='unk',old:oldW}, sea=sea0;
  for(var i=0;i<hs.length;i++){ var v=null; try{ v=w.sampleAt(c.lat,c.lng,i); }catch(e){} o.w.push(v?v.sp:null); o.d.push(v?v.dir:null); o.night.push(sunAlt(o.ms[i]+1800000,c.lat,c.lng)<-0.833); }
  var sw=null; try{ sw=SS()&&SS().seriesAt?SS().seriesAt(c.lat,c.lng):null; }catch(e){}
  var wi={}; if(sw) sw.t.forEach(function(t,k){ wi[String(t).slice(0,13)]=k; });
  var pm={}; if(pfOk(c)){ var tz=Number.isFinite(+pfc.tz)?+pfc.tz:0; pfc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q&&q.t) pm[Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000]=q; }); }); }
  var L=lims(), NS=B.nightStrict&&B.nightStrict()&&B.nightLims?B.nightLims(L):null, pO=pfOk(c)&&pfOld(); if(pfOk(c)) o.atP=pfFt>0?Math.min(pfFt,pfAt||pfFt):0; if(sea&&sw) o.atH=wq.at||0; expAt([pfOk(c)&&!pO?pfFt+6*HR:0,sea?wq.exp:0]);
  for(var j=0;j<hs.length;j++){ var k=wi[String(hs[j]).slice(0,13)], q=pm[o.ms[j]];
    o.h.push(k!=null?sw.h[k]:null); o.tp.push(k!=null?sw.tp[k]:null); o.hd.push(k!=null?sw.dir[k]:null);
    o.g.push(q&&q.gust!=null?q.gust:null); o.code.push(q&&q.code!=null?q.code:null);
    var Lh=o.night[j]&&NS?NS:L, uj=unc(o.ms[j],NW), lvv=uj.past?-1:level(Lh,o.w[j],o.g[j],o.h[j],o.tp[j],codeAt(o.code[j],o.ms[j],NW)), lv0=lvv; if(lvv===0&&o.night[j]) lvv=1;
    var mi=lvv<0?'':miss(o.w[j],o.g[j],o.h[j],sea,o.code[j]); if(pO&&!mi&&lvv>=0&&lvv<2) mi='q'; if(lvv>=0&&lvv<2&&!mi&&sea&&k!=null) mi=wq.st==='old'?'o':wq.st==='part'||(sw.part&&sw.part[k])?'m':sw.hx&&sw.hx[k]!=null&&sw.hx[k]>Lh.wave?'d'+sw.hx[k].toFixed(2):''; lvv=lvFix(lvv,mi,o.code[j],uj);
    /* m-map-offwx Ε6: θα έβγαινε «✓» (ή «νύχτα, μέσα στα όρια») και το «!» βγήκε ΜΟΝΟ επειδή ριπές / καταιγίδα ή κύμα είναι παλιά → «?». Πραγματικό «!» (κοντά στο όριο, ένα μοντέλο πάνω από αυτό), «✕» και «⚡» μένουν */
    var ag=lvv===1&&lv0===0&&(mi==='o'||mi==='q'); if(ag&&k!=null&&sw.hx&&sw.hx[k]!=null&&sw.hx[k]>Lh.wave){ ag=false; mi='d'+sw.hx[k].toFixed(2); } if(ag){ lvv=-1; mi=''; } if(o.w[j]==null&&lvv<2&&quietOn()) lvv=-1; if(wq.st==='load'&&lvv<2) lvv=-1; /* m-wxcard-rain: μόνο Βροχή και άνεμος που δεν ήρθε ακόμη εδώ → καμία κρίση, ούτε «!» */ /* όσο φορτώνει το κύμα: ούτε «✓» ούτε «!»· το «✕» φαίνεται αμέσως */ if(ob&&o.ms[j]===hr0&&!o.land){ o.obs=ob; o.obsI=j; if(lvv===0||ag){ lvv=1; ag=false; } } if(j===ask) lvv=-1; o.miss.push(lvv<0?'':mi); o.lv.push(lvv); o.aged.push(ag&&j!==ask&&wq.st!=='load'?1:0); } /* m-fc-fish: τη νύχτα ποτέ σκέτο ✓ («!» νύχτα)· προαιρετικά αυστηρότερα όρια */
  /* m-wx-7days-3 Β1: μέρα με πιθανή καταιγίδα (μέρες 5–7) → καμία ώρα της «✓», το πολύ «!» (το «ποτέ ✕ σε ώρα» μένει) */
  var SDp=stormDays(o.ms.map(function(m,i2){ return [m,o.code[i2]]; }),NW); for(j=0;j<hs.length;j++){ var cp=(o.lv[j]>=0||o.aged[j])&&SDp[dayKey(o.ms[j])]?1:0; o.cap.push(cp); if(cp&&(o.lv[j]===0||o.aged[j])){ o.lv[j]=1; o.aged[j]=0; } }
  ser=o; serKey=key; return o; }
/* m-wind-fresh Β10: στην πρώτη λήξη (ριπές / καταιγίδα 6 ώρες, κύμα 3· ο άνεμος έχει δικό του χρονόμετρο στο windmap.js) ξαναβγαίνει η κρίση ακριβώς τότε */
var exT=0, exAt=0; function expAt(a){ var n=Date.now(), m=Math.min.apply(null,a.filter(function(x){ return x>n; }).concat(Infinity)); if(!isFinite(m)||(exT&&exAt<=m&&exAt>n)) return; clearTimeout(exT); exAt=m; exT=setTimeout(function(){ exT=0; ser=serP=null; try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} },m-n+50); }
/* πρόγνωση σημείου για ριπές (7 μέρες, ίδια με την Πρόγνωση)· μία ανά ~5 km και 30′.
   m-crossbar (17/12/2026): από το κοινό B.crossFc (wxfx.js, κελί 0,05°, LRU), ίδιο με την πάνω μπάρα του χάρτη — ένα αίτημα για τα δύο. */
function pfLoad(){ var c=cross(); if(!c) return;
  if(B.crossFc){ if(!pfLoad.on){ pfLoad.on=1; B.crossFc.on(function(){ if(on) pfLoad(); }); } var s=B.crossFc(c.lat,c.lng), e=s&&s.e;
    var efc=e&&(e.fc||hfc(e)); if(efc&&(e.k!==pfKey||e.at!==pfAt||(e.fc&&pfc&&pfc._h))){ pfc=efc; pfKey=e.k; pfAt=e.at; pfFt=e.ft||0; pfLL={lat:e.lat,lng:e.lng}; ser=serP=null; paint(); }
    else if(!efc&&pfc&&s&&s.k!==pfKey&&!pfNear(c)){ pfc=null; pfKey=''; pfAt=0; pfLL=null; ser=serP=null; paint(); } /* m-wx-7days-3 Β4: άλλο κελί χωρίς δεδομένα ακόμη → ριπές / καταιγίδα του ΠΡΟΗΓΟΥΜΕΝΟΥ σημείου δεν μένουν */ return; }
  if(!window.PF||!PF.getForecast||pfBusy||navigator.onLine===false) return; var k=(Math.round(c.lat*20)/20)+','+(Math.round(c.lng*20)/20);
  if(k===pfKey&&Date.now()-pfAt<30*60000) return; if(k!==pfKey&&pfc){ pfc=null; ser=serP=null; } pfBusy=true; var tq=Date.now();
  PF.getForecast(c.lat,c.lng,undefined,{days:7}).then(function(fc){ pfBusy=false; if(fc&&fc.days){ pfc=fc; pfKey=k; pfAt=Date.now(); pfFt=window.AlkyonWx&&AlkyonWx.ftOf?AlkyonWx.ftOf(c.lat,c.lng,tq)||0:0; ser=serP=null; paint(); } }).catch(function(){ pfBusy=false; pfKey=k; pfAt=Date.now()-25*60000; }); }
/* ---------- DOM ---------- */
function mk(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function build(){
  el=mk('div','wxtop'); el.setAttribute('role','region'); el.setAttribute('aria-label',T('Καιρός στον σταυρό','Weather at the crosshair')); el.hidden=true;
  hdr=mk('button','wthd'); hdr.type='button'; hdr.setAttribute('aria-expanded','true'); hdr.setAttribute('aria-label',T('Καιρός στον σταυρό · πάτα για μάζεμα','Weather at the crosshair · tap to collapse'));
  l1=mk('span','wtl1'); var chev=mk('span','wtchev'); chev.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'; hdr.append(l1,chev);
  hdr.addEventListener('click',function(){ if(trip()){ if(!(B.meSheet&&B.meSheet())&&!stripOpen&&anyOn()) setStrip(true); return; } B.ls.set('alkyon-v4-wxtopc',!collapsed()); layout(); });
  var srow=mk('div','wtsrc'); src=mk('span','wtsrct'); info=mk('button','wtinfo','ⓘ'); info.type='button'; info.setAttribute('aria-label',T('Τι δείχνει η κάρτα και από πού είναι τα δεδομένα','What the card shows and where the data comes from')); info.addEventListener('click',sheet);
  /* m-topcard-fix #3: οι πηγές του χάρτη (Esri, ΤΚΧ CC BY 4.0, OpenSeaMap…) ως μικρό ορατό «© πηγές» μέσα στην κάρτα, όχι γραμμή κάτω από το μενού· πάτημα → «Πηγές χάρτη» με όλες τις αποδόσεις */
  var cred=mk('button','wtcred','© '+T('πηγές','sources')); cred.type='button'; cred.setAttribute('aria-label',T('Πηγές χάρτη και άδειες','Map sources and licences')); cred.addEventListener('click',function(){ var ab=document.querySelector('.attrbtn'); if(ab) ab.click(); }); srow.append(src,cred,info);
  var tr=mk('div','wttrack');
  pb=mk('button','wtplay'); pb.type='button'; pb.addEventListener('click',playToggle);
  nowB=mk('button','wtnow',T('Τώρα','Now')); nowB.type='button'; nowB.setAttribute('aria-label',T('Πίσω στην τρέχουσα ώρα','Back to the current hour')); nowB.addEventListener('click',function(){ stopFling(); goNow(); });
  zone=mk('div','wtzone'); zone.tabIndex=0; zone.setAttribute('role','slider'); zone.setAttribute('aria-label',T('Ώρα πρόγνωσης στον χάρτη','Forecast hour on the map')); zone.setAttribute('aria-valuemin','0');
  bub=mk('span','wtbub'); ptrEl=mk('i','wtptr'); var ptr=ptrEl; cv=mk('canvas','wtcv'); cv.setAttribute('aria-hidden','true'); zone.append(cv,ptr,bub);
  tr.append(pb,zone,nowB);
  scale=mk('div','wtscale'); shEl=mk('div','wtshore'); shEl.hidden=true; shEl.innerHTML='<i class="wcshs" aria-hidden="true"></i>'; shEl.append(mk('span','',T('Κοντά στην ακτή ίσως πιο ψηλό κύμα','Near shore, waves may be higher')));
  limSt=mk('div','wtlimst'); limSt.hidden=true; stormEl=mk('div','wtstorm'); stormEl.hidden=true; /* m-wx-7days-2: «⚡ Πιθανές καταιγίδες <μέρα>» για τη μέρα της επιλεγμένης ώρας (μετά τη μέρα 4) */ /* m-topcard-fix #12: «✓ Μέσα στα όριά σου ως …» */
  gapEl=mk('div','wtgap'); gapEl.hidden=true; gapT=mk('span','wtgapt'); gapT.setAttribute('role','status'); gapB=mk('button','wtgapb',T('Ξανά','Retry')); gapB.type='button'; gapB.setAttribute('aria-label',T('Ξαναφόρτωσε την πρόγνωση βροχής και καταιγίδας','Reload the rain and storm forecast')); gapB.addEventListener('click',function(){ try{ B.rfcRetry(); }catch(e){} }); gapEl.append(gapT,gapB); /* m-map-storm-edge */
  lim=mk('div','wtlim'); lim.setAttribute('role','status'); lim.hidden=true;
  openB=mk('button','wtopen'); openB.type='button'; openB.addEventListener('click',function(){ setStrip(!stripOpen); });
  cdEl=mk('span','wtcd'); cdEl.setAttribute('aria-hidden','true'); srow.append(cdEl); sayEl=mk('span','wtsay'); sayEl.setAttribute('aria-live','polite'); sayEl.setAttribute('role','status'); srow.append(sayEl);
  panelSlot=mk('div','wtpanel');
  var lrow=mk('div','wtlrow'); lrow.append(lim,openB);
  el.append(hdr,gapEl,lrow,srow,tr,limSt,stormEl,scale,shEl,panelSlot); document.body.append(el);
  try{ if(!trip()&&!B.ls.get('alkyon-v4-limtip',false)){ setTimeout(function(){ if(on&&!trip()&&!collapsed()&&B.toast&&!B.ls.get('alkyon-v4-limtip',false)){ B.ls.set('alkyon-v4-limtip',true); }else return; if(B.toast) B.toast('✓ '+T('μέσα','within')+' · ! '+T('κοντά','close')+' · ✕ '+T('πάνω από τα όριά σου','over your limits'),6000); },1500); } }catch(e){}
  el.addEventListener('pointerdown',function(){ if(stripOpen) idle(); },true); el.addEventListener('keydown',function(){ if(stripOpen) idle(); },true);
  touch(); keys();
  try{ new ResizeObserver(function(){ paint(); posVar(); }).observe(el); }catch(e){}
}
/* m-topcard-fix #9: το ΜΕΓΙΣΤΟ ύψος της κάρτας (ανοιχτή ταινία, όχι σε έξοδο) για τη σταθερή στήλη κουμπιών· κρατιέται ανά πλάτος οθόνης */
function maxH(){ var k='w'+window.innerWidth, m=B.ls.get('alkyon-v4-wxtopmh',{})||{}; return Math.max(m[k]||0,193); } /* 193 = ανοιχτή κάρτα με ταινία και λωρίδα ορίων (μέτρηση 384 και 360 px) */
function noteH(){ try{ if(!el||el.hidden||collapsed()||trip()) return; var st=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0, hh=Math.round(el.getBoundingClientRect().bottom-st), k='w'+window.innerWidth, m=B.ls.get('alkyon-v4-wxtopmh',{})||{}; if(hh>60&&hh<320&&hh!==m[k]&&(m[k]==null||hh>m[k])){ m[k]=hh; B.ls.set('alkyon-v4-wxtopmh',m); } }catch(e){} }
/* m-topcard-fix #2: η γραμμή κατάστασης (native) παίρνει το χρώμα της κάρτας όταν φαίνεται, αλλιώς του φόντου· εικονίδια σκούρα σε ανοιχτό/Ήλιο, ανοιχτά σε σκούρο */
var sbKey='';
function sbSync(){ try{ var P=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.StatusBar; var r=document.documentElement, cs=getComputedStyle(r), vis=!!(el&&!el.hidden&&on&&!bc('wxcardon')), col=(vis?cs.getPropertyValue('--wt-bgs'):cs.getPropertyValue('--bg')).trim()||'#06171F', t=r.getAttribute('data-theme'), lt=r.classList.contains('night')?false:t==='light'||t==='sun'?true:t==='dark'?false:!matchMedia('(prefers-color-scheme: dark)').matches;
  if(/^#[0-9a-f]{3}$/i.test(col)) col='#'+col.slice(1).split('').map(function(x){ return x+x; }).join('');
  var k=col+'|'+lt; if(k===sbKey) return; sbKey=k; document.body.style.setProperty('--sbcol',col); if(!P) return; if(/^#[0-9a-f]{6}$/i.test(col)&&P.setBackgroundColor) P.setBackgroundColor({color:col}).catch(function(){}); if(P.setStyle) P.setStyle({style:lt?'LIGHT':'DARK'}).catch(function(){}); }catch(e){} }
setInterval(sbSync,800);
function posVar(){ noteH(); sbSync(); var r=el&&!el.hidden?el.getBoundingClientRect():null; document.documentElement.style.setProperty('--wxtoph',r?Math.round(r.bottom)+'px':'0px'); try{ if(B.colPos) B.colPos(); }catch(e){} try{ if(window.AlkyonOrient&&AlkyonOrient.pos) AlkyonOrient.pos(); if(B.ovSoon) B.ovSoon(); }catch(e){} } /* η στήλη κουμπιών ακολουθεί αμέσως το ύψος της κάρτας */
function layout(){ if(!el) return; var c=collapsed(); el.classList.toggle('col',c); hdr.setAttribute('aria-expanded',String(!c)); hdr.setAttribute('aria-label',c?T('Καιρός στον σταυρό · πάτα για ταινία ώρας','Weather at the crosshair · tap for the time strip'):T('Καιρός στον σταυρό · πάτα για μάζεμα','Weather at the crosshair · tap to collapse')); paint(); setTimeout(posVar,30); setTimeout(function(){ try{ B.crossAt&&B.crossAt(); }catch(e){} },60); }
/* ---------- ενεργοποίηση ---------- */
function check(){ quiet(); var want=eligible()&&(trip()||anyOn()); if(shEl) shEl.hidden=!seaOn(); if(el) el.classList.toggle('trip',trip()); if(!trip()&&stripOpen){ stripOpen=false; clearIdle(); } if(want===on) return; on=want; if(on&&!el){ build(); shEl.hidden=!seaOn(); } if(el) el.hidden=!on; document.body.classList.toggle('wxtopon',on);
  var D=document.getElementById('ndMapDock'); if(D&&D._sync) D._sync();
  if(on){ ser=serP=null; lastHi=-1; atNow=true; layout(); pfLoad(); } else { stopFling(); stopPlay(); cur=null; xKind=''; posVar(); }
  try{ window.dispatchEvent(new Event('resize')); }catch(e){} }
/* σε έξοδο: η ταινία ανοίγει με «Τώρα ▾»· 20″ αφού σταματήσεις να την αγγίζεις γυρίζει μόνη της στο «Τώρα» και κλείνει (ορατή αντίστροφη μέτρηση + ανακοίνωση) */
var IDLE=20000;
function clearIdle(){ clearTimeout(idleT); clearInterval(cdT); idleT=0; cdT=0; if(cdEl) cdEl.textContent=''; }
function idle(){ clearIdle(); if(!stripOpen||!trip()) return; idleEnd=Date.now()+IDLE; said5=false; cdTick(); cdT=setInterval(cdTick,1000); idleT=setTimeout(function(){ backNow(true); },IDLE); }
function say(t){ if(sayEl){ sayEl.textContent=''; setTimeout(function(){ sayEl.textContent=t; },50); } }
function cdTick(){ var s=Math.max(0,Math.ceil((idleEnd-Date.now())/1000)); if(cdEl) cdEl.textContent=T('Επιστροφή στο τώρα σε ','Back to now in ')+s+'″'; if(s===5&&!said5){ said5=true; say(T('Επιστροφή στο τώρα σε 5 δευτερόλεπτα','Back to now in 5 seconds')); } } /* TalkBack: μόνο αρχή, 5″ και επιστροφή — όχι κάθε δευτερόλεπτο */
function backNow(auto){ clearIdle(); stopFling(); goNow(); setStrip(false); if(auto&&cdEl){ cdEl.textContent=''; say(T('Ο χάρτης γύρισε στο τώρα.','The map is back to now.')); try{ B.toast(T('Ο χάρτης γύρισε στο τώρα.','The map is back to now.'),2500); }catch(e){} } }
function setStrip(v){ v=!!v&&trip()&&anyOn()&&!tcOn(); /* m-trip-wxcard: η ταινία είναι στην κάτω κάρτα */ if(v===stripOpen){ layout(); return; } stripOpen=v; if(v){ goNow(); idle(); say(T('Ταινία ώρας ανοιχτή. Γυρίζει στο τώρα 20 δευτερόλεπτα αφού σταματήσεις.','Time strip open. It returns to now 20 seconds after you stop.')); } else { clearIdle(); if(!atNow) goNow(); } layout(); }
function tripPaint(){ el.classList.toggle('wttc',tcOn()); if(tcOn()){ if(stripOpen){ stripOpen=false; clearIdle(); } if(openB) openB.hidden=true; B.tripCard.line(lim); var mp0=document.querySelector('.mcpanel'); if(mp0&&mp0.parentNode!==panelSlot) panelSlot.append(mp0); return; } lim._tk='';
  var s=A&&A.wh.length?series():null, hi=windI(), dh=stripOpen&&cur?Math.round((cur.ms-nowRef())/3600000):0;
  var html='';
  if(stripOpen&&cur&&cur.obs) html=l1Ext(true)+obsBadge(); /* m-timeline: εικόνα ραντάρ/δορυφόρου, με την ηλικία της */
  else if(stripOpen&&dh&&(s||(A&&A.x))){ html=l1Ext(false)+(html?'':''); if(s&&hi>=0){ var dir=s.d[hi], sp=s.w[hi], parts=[]; if(sp!=null) parts.push('<span class="wta">'+(B.arrowSvg&&dir!=null?B.arrowSvg((dir+180)%360,css('--wt-ink','#fff'),18):'')+'</span><b>'+(dir!=null?dn(dir)+' ':'')+windTxt(sp)+'</b>'); if(s.g[hi]!=null&&sp!=null) parts.push(T('ριπές ','gusts ')+windTxt(s.g[hi])); /* m-fcpoint: μονάδα και στις ριπές */ if(s.h[hi]!=null) parts.push('<b>'+waveTxt(s.h[hi])+'</b>');
    html=[l1Ext(false)].concat(parts).filter(Boolean).join('<span class="wtsep">·</span>'); } html+=fcBadge(dh); }
  else { var b=B.mcBarHTML?B.mcBarHTML():''; b=b.replace(/\s*·\s*<em>[\s\S]*?<\/em>/g,'').replace(/<i>\s*·\s*<em>[\s\S]*?<\/em><\/i>/g,'').replace(/<span class="mbl2">\s*<\/span>/,''); /* η προειδοποίηση ορίων έχει δική της γραμμή */ html=b?'<span class="wtnowb">'+T('ΤΩΡΑ','NOW')+'</span>'+b:'<em class="wtld">'+T('Καιρός στη θέση σου · φορτώνει…','Weather at your position · loading…')+'</em>'; } /* ChatGPT: φανερό ότι είναι τώρα, όχι η ώρα της ταινίας */
  setL1(html); gapRow(); el.classList.toggle('fut',!!dh||!!(stripOpen&&cur&&cur.obs));
  hdr.setAttribute('aria-label',T('Καιρός στη θέση σου · πάτα για τις επόμενες 6 ώρες','Weather at your position · tap for the next 6 hours'));
  var L0=B.meLimits?B.meLimits():null, txt='', cls='';
  if(L0){ if(L0.now){ txt='⚠ '+T('Εκτός ορίων τώρα · ','Over your limits now · ')+L0.what; cls='no'; }
    else if(L0.at&&L0.beforeDue){ var rb=new Date(L0.ms-30*60000); txt='⚠ '+T('Χαλάει ','Turns bad at ')+L0.at+(rb.getTime()>Date.now()?T(' — γύρνα ως ',' — return by ')+pad(rb.getHours())+':'+pad(rb.getMinutes()):T(' — ξεκίνα την επιστροφή τώρα',' — head back now'))+' · '+L0.what; cls='no'; } /* m-safety-ui: ποτέ «γύρνα ως» ώρα που πέρασε */ /* ChatGPT: προθεσμία επιστροφής, όχι μόνο «χαλάει» */
    else if(L0.miss){ txt='? '+B.limMissTxt(L0.miss,true)+(L0.at?T(' · από ',' · from ')+L0.at+' '+L0.what:''); cls='na'; } /* m-miss-verdict */
    else if(L0.near){ txt='! '+B.limNearTxt(L0.near)+(L0.at?T(' · εκτός ορίων από ',' · over your limits from ')+L0.at+' · '+L0.what:''); cls='na'; } /* m-near-lim */
    else if(L0.at){ txt='✓ '+T('Μέσα στα όριά σου ως ','Within your limits until ')+L0.at+T(' · μετά ',' · then ')+L0.what; cls='ok'; }
    else { txt='✓ '+T('Μέσα στα όριά σου τις επόμενες ','Within your limits for the next ')+L0.hrs+T(' ώρες',' hours'); cls='ok'; } }
  /* m-storm-trip: με γραμμή καταιγίδας εδώ μένει μόνο άνεμος / κύμα εκτός ορίων, χωρίς δεύτερη οδηγία· με «δεν ελέγχθηκε» κανένα πράσινο ✓ */
  if(B.stormTrip){ var stK=B.stormTrip.state().k; if(stK==='storm'){ var S0=L0&&L0.sea; txt=S0&&(S0.now||S0.beforeDue)?'⚠ '+(S0.now?T('Εκτός ορίων τώρα · ','Over your limits now · '):T('Εκτός ορίων από ','Over your limits from ')+S0.at+' · ')+S0.what:''; cls=txt?'no':''; } else if(stK!=='ok'&&cls==='ok') txt=''; }
  lim.hidden=!txt; lim.textContent=txt; lim.className='wtlim'+(cls?' '+cls:'');
  var can=anyOn(); openB.hidden=!can; openB.textContent=stripOpen?T('Κλείσιμο ▴','Close ▴'):T('Τώρα ▾','Now ▾'); openB.setAttribute('aria-expanded',String(stripOpen)); openB.setAttribute('aria-label',stripOpen?T('Κλείσιμο της ταινίας ώρας','Close the time strip'):T('Άνοιγμα της ταινίας ώρας (ο χάρτης δείχνει τώρα)','Open the time strip (the map shows now)'));
  var mp=document.querySelector('.mcpanel'); if(mp&&mp.parentNode!==panelSlot) panelSlot.append(mp); }
B.wxTopPaint=function(){ try{ paint(); }catch(e){} };
B.wxTop={check:check,maxH:maxH,stripOff:function(){ if(!stripOpen) return false; setStrip(false); return true; },active:function(){ return on; },series:function(){ return series(); },seriesFor:function(c){ return seriesFor(c); },missTxt:function(m){ return missTxt(m); },go:function(d){ picked(); A=axis(); var i=idxOf(cur?cur.ms:0); if(i<0) return; atNow=false; apply(i+d); pms=cur.ms; paint(); },axis:function(){ return axis(); },cur:function(){ return cur; },now:function(){ goNow(); },cause:function(s2,i){ return cause(s2,i); },lvOf:lvOf,oldest:oldest,agedTxt:agedTxt,noneTxt:noneTxt,offTxt:offTxt,atTxt:atTxt,idx:function(){ return windI(); },nowMs:function(){ return nowRef(); },fmt:{wind:windTxt,wave:waveTxt,hour:hourLab},
  /* m-map-wxcard β/γ (25/12/2026): ό,τι χρειάζεται η κάτω κάρτα (v4/wxcard.js). Η ώρα, το ▶ και η κρίση μένουν ΕΔΩ: μία πηγή για πάνω κάρτα, σταυρό και κάτω κάρτα */
  to:function(ms){ stopPlay(); stopFling(); picked(); A=axis(); if(!A.st.length) return; atNow=false; apply(idxOf(ms),true); pms=cur.ms; paint(); },
  play:function(){ playToggle(); },playing:function(){ return playing(); },
  atNow:function(){ if(!A) A=axis(); var ns=nowStop(); return !cur||(ns>=0&&A.st[ns].ms===cur.ms&&A.st[ns].obs===cur.obs); },
  obsMsg:obsMsg,why:function(s2,i){ return limCap(limWhy(s2,i)); },
  okUntil:function(s2){ if(!cur||cur.obs) return ''; var wi=s2?s2.ms.indexOf(cur.ms):-1; return okUntil(lvMap(s2),cur.ms,sdMap(s2),!!(s2&&wi>=0&&s2.h[wi]==null)); },
  stormDay:function(s2,ms){ return !!sdMap(s2)[dayKey(ms)]; },
  limOf:function(s2,i){ var L=lims(); if(s2&&s2.night&&s2.night[i]&&B.nightStrict&&B.nightStrict()&&B.nightLims) L=B.nightLims(L); return L; },
  limSheet:function(){ stopPlay(); paint(); limSheet(); },info:function(){ stopPlay(); paint(); sheet(); },src:function(){ return src?src.textContent:''; }, /* m-map-wxcard-c Β4: το ▶ σταματά πριν ανοίξει φύλλο */
  stop:function(){ stopPlay(); stopFling(); paint(); },stale:function(){ try{ var w0=W(), m0=w0&&w0.meta?w0.meta():null; if(!qHours()) return false; return !(m0&&Date.now()-Date.parse(m0.at)<=8*3600000&&Date.parse(m0.at)-Date.now()<=300000)||(quietOn()&&qOldH(QOLD)); /* m-wind-fresh: κρίνει ΜΟΝΟ η πραγματική ηλικία (meta().at, για κάθε πηγή)· χωρίς έγκυρη ώρα = παλιά. Το «stale» της πηγής κάτω από 8 ώρες δεν κόβει μόνο του το «✓» · train-387 (ChatGPT): η πραγματική ώρα των δεδομένων, όχι μόνο πότε έφτασαν στο κινητό· 8 ώρες = όριο του windmap.js */ }catch(e){ return false; } }, /* από τα δεδομένα, όχι από το κείμενο της πηγής (με Βροχή / Σύννεφα το κείμενο δεν το γράφει) */
  updAt:function(){ var w=W(), m=w&&w.meta?w.meta():null, d=m&&m.at?new Date(m.at).getTime():NaN; return isNaN(d)?null:d; },
  oneLeg:function(){ return scale?{ttl:(scale.querySelector('.wtst')||{}).textContent||'',bg:(scale.querySelector('.wtsb')||{style:{}}).style.background||'',t:[].map.call(scale.querySelectorAll('.wtstk span'),function(e){ return e.textContent; })}:null; },
  sdUnk:sdUnk,quiet:quietSt,gap:function(){ return gapOf(true); },
  ext:function(){ if(!A||!A.x||!cur) return null; var t1=A.x.kind==='rain'&&!cur.obs?thOf(xv(cur.ms),A.wh.length?series():null):{k:'',ps:0}; return {kind:A.x.kind,obs:!!cur.obs,ago:cur.obs?agoTxt(cur.ms):'',old:cur.obs?obsOld():false,v:cur.obs?null:xv(cur.ms),at:hm(cur.ms),min:cur.obs?Math.max(1,Math.round((Date.now()-cur.ms)/60000)):0,end:!!(A.fcEnd&&cur.ms>A.fcEnd),unc:unc(cur.ms).rain,th:t1.k,ptU:t1.ps<0,norad:A.x.kind==='rain'&&!!A.x.cy&&!A.x.src}; }};
/* ---------- ζωγραφική ---------- */
function css(v,f){ try{ var x=getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x||f; }catch(e){ return f; } }
/* ---------- άξονας χρόνου (m-timeline) ----------
   Στάσεις της ταινίας: οι ώρες της πρόγνωσης (ανέμου/κύματος και βροχής/νέφωσης) και, πίσω από το «τώρα», οι πραγματικές εικόνες
   (ραντάρ ή δορυφόρος, ανά 10–20′). Μέσα στο διάστημα των εικόνων δεν μπαίνουν ώρες πρόγνωσης: ό,τι έγινε το δείχνει η εικόνα, όχι το μοντέλο.
   Δεν «γεμίζει» ψεύτικη λεπτομέρεια: η πρόγνωση μένει ανά ώρα, οι εικόνες όσο πυκνές είναι. */
var HR=3600000, cur=null, A=null, tlT=0, xKind='', atNow=true, painting=false, fcPt=null, fcKey='';
function lastLE(arr,ms){ var k=-1; for(var i=0;i<arr.length;i++){ if(arr[i]<=ms+1000) k=i; else break; } return k; }
function axis(){ var w=W(), wh=(wxAny()||quietOn())&&w&&w.hours?(w.hours()||[]).map(msOf):[], x=ext(), obs=x&&x.obs?x.obs:[], fh=x&&x.fcT?x.fcT:[], hm={}, st=[];
  wh.forEach(function(m){ hm[m]=1; }); fh.forEach(function(m){ hm[m]=1; });
  var o0=obs.length?obs[0]:Infinity, o1=obs.length?obs[obs.length-1]:-Infinity;
  Object.keys(hm).forEach(function(k){ var m=+k; if(m<o0-60000||m>o1+60000) st.push({ms:m,obs:false}); });
  obs.forEach(function(m){ st.push({ms:m,obs:true}); }); st.sort(function(a,b){ return a.ms-b.ms; });
  return {st:st,wh:wh,fh:fh,obs:obs,x:x,o0:o0,o1:o1,fcEnd:fh.length?fh[fh.length-1]:null,end:st.length?st[st.length-1].ms:0}; }
function idxOf(ms){ if(!A||!A.st.length) return -1; var b=0, d=Infinity; for(var i=0;i<A.st.length;i++){ var e=Math.abs(A.st[i].ms-ms); if(e<d){ d=e; b=i; } } return b; }
function nowRef(){ var w=W(); if(A&&A.wh.length&&w&&w.nowIdx) return A.wh[w.nowIdx()]; return Math.floor(Date.now()/HR)*HR; }
function nowStop(){ if(!A||!A.st.length) return -1; if(A.obs.length) return idxOf(A.obs[A.obs.length-1]); return idxOf(nowRef()); } /* «Τώρα» = η πιο πρόσφατη πραγματική εικόνα, αλλιώς η τρέχουσα ώρα */
function wOf(s){ var i=lastLE(A.wh,s.ms); if(s.obs&&s.ms===A.o1) i=Math.max(i,lastLE(A.wh,Date.now())); return Math.max(0,i); }
function windI(){ return A&&A.wh.length&&cur?wOf(cur):-1; } /* m-wxcard-rain: στην τελευταία εικόνα (05:50 στις 06:05) άνεμος, κύμα και κρίση είναι της τωρινής ώρας, όχι της ώρας που πέρασε */
function apply(i,buzz){ if(!A||!A.st.length) return false; i=Math.max(0,Math.min(A.st.length-1,i)); var s=A.st[i], ch=!cur||cur.ms!==s.ms||cur.obs!==s.obs; cur={ms:s.ms,obs:s.obs};
  var w=W(); if(A.wh.length&&w&&w.goto){ var k=wOf(s); if(k!==w.idx()) w.goto(k); }
  if(A.x&&B.tlShow){ try{ B.tlShow(s.ms,s.obs); }catch(e){} }
  if(ch&&buzz){ try{ navigator.vibrate&&navigator.vibrate(4); }catch(e){} } return ch; }
function picked(now){ var w=W(); if(w&&w.pick) w.pick(now); }
function goNow(){ stopPlay(); picked(true); A=axis(); var i=nowStop(); atNow=true; if(i>=0){ apply(i); pms=cur.ms; } paint(); }
function vis(){ return A&&A.obs.length?14:VIS; } /* με εικόνες ραντάρ/δορυφόρου η ταινία δείχνει 14 ώρες, ώστε τα 10′ να ξεχωρίζουν */
/* ▶: με βροχή/σύννεφα παίζει η ταινία (εικόνες και μετά ώρες)· μόνο με άνεμο/κύμα παίζει ο άνεμος όπως πριν */
function playing(){ var w=W(); return !!tlT||!!(w&&w.playing&&w.playing()); }
function stopPlay(){ if(tlT){ clearTimeout(tlT); tlT=0; } var w=W(); if(w&&w.playing&&w.playing()&&w.pause) w.pause(); }
function playToggle(){ if(playing()){ stopPlay(); paint(); return; } A=axis(); var n1=nowStop(), first=bc('wxcardon')&&A.obs.length>1&&cur&&n1>=0&&A.st[n1].ms===cur.ms&&A.st[n1].obs===cur.obs; /* m-wxcard-rain: από το «τώρα» παίζουν πρώτα οι εικόνες (πριν έρχονταν μετά τις 7 μέρες) */ atNow=false; if(!A.x){ var w=W(); if(w&&w.play) w.play(); setTimeout(paint,30); return; }
  (function step(){ A=axis(); if(!A.st.length){ tlT=0; return; } var i=idxOf(cur?cur.ms:0)+1, lo=A.obs.length?idxOf(A.obs[0]):nowStop(), wrap=false; if(first){ first=false; i=lo; } if(i>=A.st.length||(A.fcEnd&&A.st[i].ms>A.fcEnd)){ i=lo; wrap=true; }
    apply(i); pms=cur.ms; paint(); tlT=setTimeout(step,wrap?1500:A.st[i].obs?700:650); })(); }
function fcAt(){ var x=A&&A.x, c=cross(); if(!x||!c||!B.tlAt) return null; var k=c.lat.toFixed(3)+','+c.lng.toFixed(3)+'|'+x.at; if(fcPt&&fcKey===k) return fcPt; fcPt=B.tlAt(c.lat,c.lng); fcKey=k; return fcPt; }
function xv(ms){ var f=fcAt(); if(!f) return null; var i=f.t.indexOf(ms); if(i<0) return null; return {p:f.p[i],k:f.k[i],c:f.c[i],n:!!(f.n&&f.n[i]),r:!!f.r}; }
function hm(ms){ var d=new Date(ms); return pad(d.getHours())+':'+pad(d.getMinutes()); }
function agoTxt(ms){ var a=Math.max(0,Math.round((Date.now()-ms)/60000)); return a<=12?T('τώρα','now'):a>=120?T('πριν ','')+Math.round(a/60)+T(' ώρ.',' h ago'):T('πριν ','')+a+T('′','′ ago'); }
/* ChatGPT P0: παλιά εικόνα = φανερά «καθυστέρηση» (πορτοκαλί), όχι σαν να είναι τώρα. Κανονική καθυστέρηση: ραντάρ ~10–20′, δορυφόρος ~30′, 3ωρος ~3 ώρες */
function obsOld(){ if(!A||!A.x||!A.obs.length) return false; var age=(Date.now()-A.obs[A.obs.length-1])/60000; return age>(A.x.kind==='rain'?40:A.x.src==='sat3'?330:75); }
function obsBadge(){ var r=A&&A.x&&A.x.kind==='rain', old=obsOld(); return '<span class="wtfc obs'+(old?' old':'')+'">'+(r?T('ΡΑΝΤΑΡ','RADAR'):T('ΔΟΡΥΦΟΡΟΣ','SATELLITE'))+' · '+agoTxt(cur.ms)+(old?T(' · καθυστέρηση',' · delayed'):'')+'</span>'; }
/* καταιγίδα στο σημείο για την ώρα της ταινίας: k = 's' καταιγίδα · 'q' πιθανή (μέρες 5–7) · 'n' / 'nq' κοντά · '' τίποτα· ίδιο για πάνω και κάτω κάρτα */
function thOf(v,sr){ var uq=unc(cur.ms), sdq=uq.stormDay&&sdMap(sr)[dayKey(cur.ms)], ps=ptStorm(sr,cur.ms), st=(v&&v.c!=null&&v.c>=95)||ps>0; return {ps:ps,k:sdq?'q':st&&!uq.stormDay?'s':v&&v.n?(uq.stormDay?'nq':'n'):''}; }
/* γραμμή 1, κομμάτι βροχής/νέφωσης: η τιμή στον σταυρό (ίδια με το χρώμα του χάρτη) ή «ραντάρ HH:MM» */
function l1Ext(obsNow){ var x=A&&A.x; if(!x||!cur) return ''; var rain=x.kind==='rain';
  if(cur.obs) return '<b>'+(rain?T('Βροχή','Rain'):T('Σύννεφα','Clouds'))+'</b> · '+T('εικόνα ','image ')+hm(cur.ms); /* η πηγή (ραντάρ/δορυφόρος) και η ηλικία είναι στο σήμα δίπλα */
  if(A.fcEnd&&cur.ms>A.fcEnd) return '<b>'+(rain?T('Βροχή','Rain'):T('Νέφωση','Cloud'))+'</b> '+T('· τέλος πρόγνωσης (7 μέρες)','· forecast ends (7 days)');
  if(A.fh.length&&cur.ms<A.fh[0]) return ''; /* ώρα που πέρασε: η πρόγνωση βροχής δεν την έχει */
  var v=xv(cur.ms), pk=v?(rain?v.p:v.k):null, out=!v||(pk==null&&(!rain||v.c==null)), un='<em class="wtunk">'+unkTxt(true)+'</em>'; if(!rain&&out) return un; /* m-map-storm-edge: ποτέ κενή κάρτα */
  if(rain){ var sr=A.wh.length?series():null, uq=unc(cur.ms), t0=thOf(v,sr), ps=t0.ps, bz='<i class="wtz">⚡</i> ';
    var th=t0.k==='q'?'<span class="wtth q">'+bz+T('πιθανή','possible')+'</span>':t0.k==='s'?'<span class="wtth">'+bz+T('καταιγίδα','thunderstorm')+'</span>':t0.k?'<span class="wtth'+(uq.stormDay?' q':'')+'">'+bz+(uq.stormDay?T('πιθανή κοντά','possible nearby'):T('καταιγίδα κοντά','storm nearby'))+'</span>':'';
    if(out) return th?th+' · '+un:un; /* η πρόγνωση σημείου δίνει καταιγίδα: φαίνεται και έξω από το πλέγμα */
    if(pk==null) return (th?th+' · ':'')+'<b>'+T('Βροχή άγνωστη','Rain unknown')+'</b>'+(th||v.c==null||ps<0?'':' · '+noSt());
    return '<b>'+(pk<0.05?T('Χωρίς βροχή','No rain'):num(pk,1)+' mm/'+T('3ώρο','3 h'))+'</b>'+(th?' '+th:v.c==null||ps<0?' · <b class="wtunk">'+T('καταιγίδα άγνωστη','storms unknown')+'</b>':' <span class="wtnost">'+(v.r&&!uq.stormDay?nrTxt():noSt())+'</span>')+(uq.rain&&!uq.ind?' <span class="wtunc">'+T('λιγότερο βέβαιη','less certain')+'</span>':''); }
  return '<b>'+T('Νέφωση ','Cloud ')+Math.round(pk)+'%</b>'; }
/* m-map-storm-edge: ο σταυρός είναι εκεί που δεν έχουμε πρόγνωση βροχής / καταιγίδας. Λέξη «άγνωστο», ποτέ «χωρίς δεδομένα καταιγίδας» (διαβάζεται «χωρίς καταιγίδα») */
function unkTxt(noErr,plain){ var x=A&&A.x, q=x&&x.st||{k:'',s:0}; return (x&&x.kind==='cloud'?T('Σύννεφα: άγνωστο εδώ','Clouds: unknown here'):T('Βροχή, καταιγίδες: άγνωστο εδώ','Rain, storms: unknown here'))+(q.k==='load'?T(' · φορτώνει…',' · loading…'):q.k==='lim'?(plain?T(' · περιμένει',' · waiting'):' · '+secTxt(q.s)):q.k==='err'&&!noErr?T(' · δεν φορτώθηκε',' · not loaded'):q.k==='off'?T(' · χωρίς σύνδεση',' · no connection'):''); }
/* train-386: στο σημείο ξέρουμε, αλλά όχι και τα 40 km γύρω → λέει γιατί δεν βγαίνει «✓» */
function nrTxt(){ var q=A&&A.x&&A.x.st||{k:''}; return T('καταιγίδες γύρω: δεν ελέγχθηκαν','storms nearby: not checked')+(q.k==='load'?T(' · φορτώνει…',' · loading…'):q.k==='lim'?T(' · περιμένει',' · waiting'):q.k==='off'?T(' · χωρίς σύνδεση',' · no connection'):''); }
function noSt(){ return T('εδώ χωρίς καταιγίδα στην πρόγνωση','no storm in the forecast here'); }
/* η πρόγνωση σημείου (από αυτήν κρίνονται τα όρια) στο ίδιο τρίωρο: 1 = καταιγίδα, −1 = άγνωστη (δεν ήρθε ή λείπει κωδικός), 0 = όχι. Έτσι η κάρτα δεν γράφει «χωρίς καταιγίδα» δίπλα σε «✕ καταιγίδα» */
function ptStorm(s,ms){ var c=[], r=0; if(s) s.ms.forEach(function(m,i){ if(m>=ms&&m<=ms+2*HR) c.push(s.code[i]); }); else { var c0=cross(); if(c0&&pfOk(c0)){ var tz=Number.isFinite(+pfc.tz)?+pfc.tz:0; pfc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(!q||!q.t) return; var m=Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000; if(m>=ms&&m<=ms+2*HR) c.push(q.code); }); }); } }
  if(!c.length) return -1; c.forEach(function(v){ if(v!=null&&v>=95) r=1; else if(v==null&&!r) r=-1; }); return r; }
/* κεραυνός του πλέγματος πάνω στον σταυρό (μέρες 1–4, ως 2 ώρες μπροστά): η ώρα δεν γράφει «✓» / «μέσα στα όρια», το πολύ «! ⚡»· ο χάρτης και το συμπέρασμα δεν λένε αντίθετα πράγματα */
function gSt(s,ms){ if(!A||!A.x||A.x.kind!=='rain'||unc(ms).stormDay||unc(ms).d<0) return false; var f=s&&s.pt?tlPt(s):fcAt(), i=f?f.t.indexOf(ms):-1; return i>=0&&((f.c[i]!=null&&f.c[i]>=95)||!!(f.n&&f.n[i])); /* train-386: και ως 40 km («Καταιγίδα κοντά»), αλλιώς η κάρτα έγραφε δίπλα «Νύχτα · μέσα στα όρια» (ChatGPT P1) */ }
/* τι λείπει τώρα: {t: κείμενο, retry}. full = μαζί και το κείμενο του σταυρού (νέα κάτω κάρτα· στην πάνω το γράφει ήδη η γραμμή 1) */
function gapOf(full){ var x=A&&A.x; if(!x||(cur&&(cur.obs||(A.fcEnd&&cur.ms>A.fcEnd)||(A.fh.length&&cur.ms<A.fh[0])))) return null; var v=cur?xv(cur.ms):null, rain=x.kind==='rain', p=v?(rain?v.p:v.k):null, c=v&&rain?v.c:null, out=p==null&&c==null, t='';
  if(out) t=full?unkTxt(false,true):x.st&&x.st.k==='err'?T('Δεν φορτώθηκε','Not loaded'):''; else if(full&&rain&&p==null) t=T('Βροχή άγνωστη εδώ','Rain unknown here'); else if(full&&rain&&c==null) t=T('Καταιγίδα άγνωστη εδώ','Storms unknown here'); else if(x.gap) t=rain?T('Κουκκίδες = άγνωστη βροχή και καταιγίδα','Dots = rain and storms unknown'):T('Κουκκίδες = άγνωστα σύννεφα','Dots = clouds unknown'); else if(x.old) t=(rain?T('Παλιά πρόγνωση βροχής, από ','Old rain forecast, from '):T('Παλιά πρόγνωση νέφωσης, από ','Old cloud forecast, from '))+hm(x.old);
  if(full&&rain&&!out&&v&&v.n&&!(c!=null&&c>=95)&&!unc(cur.ms).stormDay) t='⚡ '+T('Καταιγίδα κοντά','Storm nearby')+(t?' · '+t:''); /* η νέα κάτω κάρτα δεν έχει γραμμή 1 */
  var nr=full&&rain&&!out&&c!=null&&c<95&&v.r&&!v.n&&!unc(cur.ms).stormDay; if(nr){ var nq=nrTxt(); t=nq.charAt(0).toUpperCase()+nq.slice(1)+(t?' · '+t:''); }
  var re=(out||x.gap||x.old||nr)&&x.st&&x.st.k==='err'; return t||re?{t:t,retry:!!re,s:full&&out&&x.st&&x.st.k==='lim'?secTxt(x.st.s):''}:null; } /* s = αντίστροφη μέτρηση, έξω από το role=status (όχι εκφώνηση κάθε δευτερόλεπτο) */
function secTxt(n){ return T('ξανά\u00a0σε\u00a0','retry\u00a0in\u00a0')+n+T('″','\u00a0s'); }
function gapRow(){ if(!gapEl) return; var g=trip()&&!stripOpen?null:gapOf(false), t=g?g.t:''; if(gapT.textContent!==t) gapT.textContent=t; gapT.hidden=!t; gapB.hidden=!(g&&g.retry); gapEl.hidden=!g; }
/* σήμα «ΠΡΟΓΝΩΣΗ · Κυρ 18:00 · +29h»: μέρα και ώρα πρώτα· αν δεν χωρά ούτε σε δική του γραμμή, φεύγει το «+29h» */
function fcBadge(dh){ return '<span class="wtfc">'+T('ΠΡΟΓΝΩΣΗ','FORECAST')+' · '+(dh?hourLab(cur.ms,true)+'<span class="wtdh"> · '+(dh>0?'+':'−')+Math.abs(dh)+'h</span>':T('τώρα','now'))+indSfx()+'</span>'; }
var l1K=''; function setL1(html){ var k=html+'|'+window.innerWidth; if(k===l1K&&l1.firstChild) return; l1K=k; l1.innerHTML=html; l1.classList.remove('nh'); if(l1.scrollWidth>l1.clientWidth+1) l1.classList.add('nh'); }
/* όρια ανά ώρα: από τον άνεμο/κύμα του χάρτη ή, χωρίς αυτά, από την πρόγνωση σημείου (ίδια όρια, ίδιοι κανόνες) */
function isOld(){ try{ return !!(B.wxTop&&B.wxTop.stale&&B.wxTop.stale()); }catch(e){ return false; } }
/* m-map-offwx Ε7: το ΠΑΛΙΟΤΕΡΟ από άνεμο, ριπές / κωδικό καταιγίδας και κύμα που μπήκαν στην κρίση· 0 = κάποιου η ώρα είναι άγνωστη */
function oldest(s){ if(!s) return 0; var a=[s.atW]; if(s.atP!=null) a.push(s.atP); if(s.atH!=null) a.push(s.atH); return a.every(function(x){ return x>0; })?Math.min.apply(null,a):0; }
function agedTxt(s){ var t=oldest(s), h=Math.max(1,Math.round((Date.now()-t)/HR)); return '? '+(t?T('Πρόγνωση πριν από '+h+(h===1?' ώρα':' ώρες')+', χωρίς «✓».','Forecast from '+h+' h ago, no “✓”.'):T('Παλιά πρόγνωση, χωρίς «✓».','Old forecast, no “✓”.')); }
function noneTxt(){ return T('Χωρίς αποθηκευμένο καιρό εδώ. Χρειάζεται σήμα.','No saved weather here. Signal needed.'); }
/* «Χωρίς σήμα · 09:13», άλλη μέρα «Τρί 29/12 09:13» */
function atTxt(s,m){ var t=oldest(s), d=new Date(t); return t?(dayKey(t)===dayKey(Date.now())?'':(m?m[0]:'')+hourLab(t,false)+(m?m[1]:'')+' '+d.getDate()+'/'+(d.getMonth()+1)+' ')+hm(t):''; }
/* με σήμα που δεν απαντά, ο καιρός από το κινητό γράφει κι αυτός από πότε είναι: «Αποθηκευμένος · 07:00», ποτέ σκέτο «ΤΩΡΑ». '' = τίποτα από τα δύο */
function offTxt(s,m){ var off=navigator.onLine===false; if(!off&&!(s&&s.saved)) return ''; var a=atTxt(s,m); return (off?T('Χωρίς σήμα','No signal'):T('Αποθηκευμένος','Saved'))+(a?' · '+a:''); }
/* η κρίση της ώρας i μαζί με ό,τι ανεβάζει η αιτία (καταιγίδα από το πλέγμα της Βροχής): «?» λόγω ηλικίας δεν κρύβει πραγματική προειδοποίηση */
function lvOf(s,i,cz){ var l=s.lv[i]; return l>=0?Math.max(l,cz.lv):s.aged&&s.aged[i]&&cz.lv>0&&cz.k!=='night'?cz.lv:l; }
function lvMap(s){ var o=lvMap0(s), SD=sdMap(s); if(s&&s.aged) s.ms.forEach(function(m,i){ if(s.aged[i]&&(SD[dayKey(m)]||gSt(s,m))) o[m]=1; }); Object.keys(o).forEach(function(m){ if(o[m]===0&&SD[dayKey(+m)]) o[m]=1; else if(o[m]===0&&gSt(s,+m)) o[m]=1; else if(o[m]===0&&sdUnk(s,+m)) o[m]=-1; }); if(s&&s.old) Object.keys(o).forEach(function(m){ if(o[m]===0) o[m]=-1; }); /* παλιός άνεμος: κανένα «✓», μετά την «καταιγίδα κοντά» */ return o; } /* m-wx-7days-3 Β1: και οι μέρες «⚡» από το πλέγμα της βροχής */
function lvMap0(s){ var o={}; if(s){ s.ms.forEach(function(m,i){ o[m]=(s.land||s.edge||s.unk)&&s.lv[i]===0?-1:s.lv[i]; }); return o; } /* m-depth-land: κανένα «✓» στην ταινία πάνω σε στεριά, βράχια ή χωρίς ακριβή ακτή· το «!» και το «✕» (καταιγίδα, όρια) μένουν παντού */
  var c0=cross(); if(c0&&pfOk(c0)){ var L=lims(), NS0=B.nightStrict&&B.nightStrict()&&B.nightLims?B.nightLims(L):null, e0=edgeSt(c0), noOk=landPt(c0)||e0==='edge'||e0==='unk'||pfOld(seaPt(c0)?3:6) /* m-map-offwx: και το κύμα της πρόγνωσης σημείου ως 3 ωρών */ /* παλιές ριπές / καταιγίδα (m-wind-fresh), στεριά, βράχια, άγνωστη ακτή: κανένα «✓», όπως με ανοιχτό Άνεμο */, sea0=seaPt(c0), tz=Number.isFinite(+pfc.tz)?+pfc.tz:0; pfc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(!q||!q.t) return; var qm=Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000; var uq=unc(qm); if(uq.past) return; var wo=q.waveOff!=null?q.waveOff:q.wave; /* m-rain-verdict: όρια με το κύμα ανοιχτά, όπως με ανοιχτό Άνεμο / Κύμα· το q.wave είναι μειωμένο κοντά στην ακτή και έβγαζε «✓» εκεί που η άλλη κάρτα έγραφε «✕» */ var Lq=NS0&&sunAlt(qm+1800000,c0.lat,c0.lng)<-0.833?NS0:L, l0=lvFix(level(Lq,q.wind,q.gust,wo,q.period,codeAt(q.code,qm)),miss(q.wind,q.gust,wo,sea0,q.code),q.code,uq); if(l0===0&&noOk) l0=-1; if(l0>=0) o[qm]=l0; }); }); } return o; }
/* m-wx-7days-2: μέρες με «⚡?» στον σταυρό: από την πρόγνωση σημείου (ίδια με τα όρια) και, με τη Βροχή ανοιχτή, από το πλέγμα της βροχής */
function sdMap(s){ var pr=[]; if(s) s.ms.forEach(function(m,i){ pr.push([m,s.code[i]]); }); else if(pfc&&pfc.days){ var tz=Number.isFinite(+pfc.tz)?+pfc.tz:0; pfc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q&&q.t) pr.push([Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000,q.code]); }); }); }
  var f=A&&A.x&&A.x.kind==='rain'?(s&&s.pt?tlPt(s):fcAt()):null; if(f) f.t.forEach(function(m,i){ pr.push([m,f.c[i]]); }); return stormDays(pr); }
/* m-map-storm-edge: στις μέρες 5–7 η καταιγίδα κρίνεται και από το πλέγμα της Βροχής· αν εκεί είναι άγνωστη για τη μέρα (ή δεν υπάρχει πλέγμα στο σημείο) → κανένα «✓» */
var suK='', suM={};
function sdUnk(s,ms){ if(!A||!A.x||A.x.kind!=='rain') return false; var u0=unc(ms), pt=s&&s.pt, f=pt?tlPt(s):fcAt();
  if(!u0.stormDay){ /* train-386: και στις μέρες 1–4, όσο η Βροχή γράφει «άγνωστο» εδώ ή δεν καλύπτει τα 40 km γύρω → κανένα «✓» */ if(u0.past||u0.d<0) return false; if(!f) return true; var i0=f.t.indexOf(ms); return i0>=0&&!(f.n&&f.n[i0])&&(f.c[i0]==null||!!f.r); }
  if(!f) return true; var k=(pt?'p'+s.lat+','+s.lon+'|'+A.x.at:'c'+fcKey); if(k!==suK){ suK=k; suM={}; f.t.forEach(function(m,i){ if(f.c[i]==null) suM[dayKey(m)]=1; }); } return !!suM[dayKey(ms)]; }
function tlPt(s){ var k=A.x.at; if(s._tk!==k){ s._tk=k; try{ s._tl=B.tlAt?B.tlAt(s.lat,s.lon):null; }catch(e){ s._tl=null; } } return s._tl; } /* m-map-tapcard: το πλέγμα της βροχής στο σημείο της σειράς, όχι στον σταυρό */
function dayName(ms){ return hourLab(ms,false); }
/* «ενδεικτικό» δίπλα στην ώρα του σήματος «ΠΡΟΓΝΩΣΗ · +100h», στις μέρες 5–7 */
function indSfx(){ return cur&&!cur.obs&&unc(cur.ms).ind?' · <i class="wtind">'+T('ΕΝΔΕΙΚΤΙΚΟ','INDICATIVE')+'</i>':''; }
function paint(){ if(!on||!el||painting) return; painting=true; try{ paint0(); }finally{ painting=false; } }
function paint0(){ var w=W(); A=axis();
  if(!A.x){ xKind=''; if(A.wh.length){ var wi=w.idx?w.idx():0; if(!drag&&!fling) cur={ms:A.wh[Math.max(0,Math.min(A.wh.length-1,wi))],obs:false}; } else cur=null; } /* μόνο άνεμος/κύμα: την ώρα την κρατάει ο άνεμος (και το ▶ του) */
  else if(A.st.length){ if(!cur||xKind!==A.x.kind){ xKind=A.x.kind; atNow=true; } if(atNow&&!drag&&!fling&&!tlT){ var ni=nowStop(); if(ni>=0&&(!cur||A.st[ni].ms!==cur.ms||A.st[ni].obs!==cur.obs)) apply(ni); } else if(cur){ var j=idxOf(cur.ms); if(A.st[j].ms!==cur.ms||A.st[j].obs!==cur.obs) apply(j); } }
  if(cur&&!drag&&!fling) pos=pms=cur.ms;
  if(trip()) tripPaint();
  var s=A.wh.length?series():null, hi=windI(), nI=w&&w.nowIdx?w.nowIdx():0, empty=!A.st.length;
  var dh=cur&&!cur.obs?Math.round((cur.ms-nowRef())/HR):0;
  /* γραμμή 1 */
  var parts=[], xp=l1Ext(), dir=s&&hi>=0?s.d[hi]:null, sp=s&&hi>=0?s.w[hi]:null; if(xp) parts.push(xp);
  if(sp!=null) parts.push('<span class="wta">'+(B.arrowSvg&&dir!=null?B.arrowSvg((dir+180)%360,css('--wt-ink','#fff'),18):'')+'</span><b>'+(dir!=null?dn(dir)+' ':'')+windTxt(sp)+'</b>');
  if(s&&hi>=0&&s.g[hi]!=null&&sp!=null) parts.push(T('ριπές ','gusts ')+windTxt(s.g[hi])); /* m-fcpoint: μονάδα και στις ριπές */
  if(s&&hi>=0&&s.h[hi]!=null) parts.push('<b>'+waveTxt(s.h[hi])+'</b>'+(s.tp[hi]>=2?' · '+Math.round(s.tp[hi])+' s':''));
  var badge=cur&&cur.obs?obsBadge():(dh||(A.x&&cur))?fcBadge(dh):''; /* με εικόνες ραντάρ/δορυφόρου και η τρέχουσα ώρα γράφει «ΠΡΟΓΝΩΣΗ · τώρα», για να μη μοιάζει με μέτρηση */
  var err=window.AlkyonWindErr, ld=empty?(A.x?unkTxt(true):err==='offline'?noneTxt():err==='slow'?T('Αργή σύνδεση, ακόμα προσπαθώ…','Slow connection, still trying…'):err?T('Ο άνεμος δεν ήρθε · ξανά σε λίγο','No wind data · retrying shortly'):T('Φόρτωση…','Loading…')):'';
  var html=(ld?'<em'+(A.x?' class="wtunk"':'')+'>'+ld+'</em>':parts.join('<span class="wtsep">·</span>'))+badge; if(!trip()){ setL1(html); gapRow();
  el.classList.toggle('fut',!!dh||!!(cur&&cur.obs)); }
  /* πηγή: με βροχή/σύννεφα γράφει από πού είναι η εικόνα και από πού η πρόγνωση */
  var m=w&&w.meta?w.meta():{}, at=m&&m.at?new Date(m.at):null, st;
  if(A.x){ var rn=A.x.kind==='rain'; st=(rn?(A.x.src==='radar'?T('Ραντάρ ΤΜ Κύπρου','DoM Cyprus radar'):A.x.cy?T('Ραντάρ: καμία πρόσφατη εικόνα','Radar: no recent image'):T('Ραντάρ μόνο στην Κύπρο','Radar in Cyprus only')):(A.x.src==='sat3'?T('EUMETSAT, ανά 3 ώρες','EUMETSAT, every 3 h'):A.x.src?T('Δορυφόρος EUMETSAT','EUMETSAT satellite'):T('Δορυφόρος: φόρτωση…','Satellite: loading…')))+' · '+T('πρόγνωση Open-Meteo','forecast Open-Meteo')+(A.x.st&&A.x.st.k==='load'&&!empty?T(' · φόρτωση…',' · loading…'):''); }
  else if(navigator.onLine===false||(s&&s.saved)) st='Open-Meteo · '+(s&&hi>=0&&(s.w[hi]!=null||s.h[hi]!=null||s.g[hi]!=null)?offTxt(s):T('Χωρίς σήμα','No signal')); else st='Open-Meteo'+(at&&!isNaN(at)?T(' · ενημ. ',' · updated ')+pad(at.getHours())+':'+pad(at.getMinutes()):'')+(isOld()?T(' · παλιά δεδομένα',' · old data'):'');
  if(src.textContent!==st) src.textContent=st;
  /* ▶ / ❚❚ */
  var pl=playing(); pb.innerHTML=pl?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>'; pb.setAttribute('aria-label',pl?T('Παύση','Pause'):T('Αναπαραγωγή ωρών','Play the hours')); pb.setAttribute('aria-pressed',String(pl)); pb.disabled=empty;
  var ns=nowStop(), isNow=!cur||(ns>=0&&A.st[ns].ms===cur.ms&&A.st[ns].obs===cur.obs); nowB.classList.toggle('dim',isNow); nowB.disabled=empty;
  /* aria */
  var ci=cur?idxOf(cur.ms):0, lv=lvMap(s), lvc=cur&&!cur.obs?lv[cur.ms]:undefined;
  zone.setAttribute('aria-valuemax',String(Math.max(0,A.st.length-1))); zone.setAttribute('aria-valuenow',String(Math.max(0,ci)));
  if(cur) zone.setAttribute('aria-valuetext',(cur.obs?hm(cur.ms)+', '+(A.x&&A.x.kind==='rain'?T('ραντάρ','radar'):T('δορυφόρος','satellite'))+', '+agoTxt(cur.ms):hourLab(cur.ms,true)+(dh?' ('+(dh>0?'+':'−')+Math.abs(dh)+' h)':T(' (τώρα)',' (now)')))+(xp?', '+xp.replace(/<[^>]+>/g,''):'')+(sp!=null?', '+(dir!=null?dn(dir)+' ':'')+windTxt(sp):'')+(s&&hi>=0&&s.h[hi]!=null?', '+waveTxt(s.h[hi]):'')+(lvc===2?T(', εκτός ορίων',', over your limits'):lvc===1?(s&&hi>=0&&((s.cap&&s.cap[hi])||(s.miss&&s.miss[hi]))?T(', προσοχή',', caution'):T(', κοντά στα όριά σου',', close to your limits')):'')+(!cur.obs&&unc(cur.ms).ind?T(', ενδεικτική εκτίμηση',', indicative estimate'):''));
  draw(s,lv); scaleRow(); try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} try{ if(B.wxCard) B.wxCard.sync(); }catch(e){}
}
var pms=0;
function bolt(c,x,y,sz){ var k=sz/24; c.save(); c.translate(x-12*k,y-12*k); c.scale(k,k); c.beginPath(); c.moveTo(13,2); c.lineTo(4,14); c.lineTo(10,14); c.lineTo(9,22); c.lineTo(18,10); c.lineTo(12,10); c.closePath(); c.fillStyle='#FFD84A'; c.fill(); c.lineWidth=1.5; c.strokeStyle='rgba(0,0,0,.6)'; c.stroke(); c.restore(); }
function draw(s,lv){ if(!cv||collapsed()) return; var r=zone.getBoundingClientRect(), Wd=Math.max(10,Math.round(r.width)), Hd=Math.max(10,Math.round(r.height)-18), dpr=Math.min(window.devicePixelRatio||1,2);
  if(cv.width!==Math.round(Wd*dpr)||cv.height!==Math.round(Hd*dpr)){ cv.width=Math.round(Wd*dpr); cv.height=Math.round(Hd*dpr); cv.style.width=Wd+'px'; cv.style.height=Hd+'px'; }
  var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,Wd,Hd);
  if(!A||!A.st.length) return; lv=lv||lvMap(s);
  var V=vis(), pxh=Wd/V, v0=pms-V/2*HR, X=function(ms){ return (ms-v0)/HR*pxh; }, h0=Math.floor(v0/HR)*HR-HR, h1=v0+(V+2)*HR, t0=A.st[0].ms, tE=A.end, cc=cross()||{lat:35,lng:33};
  var px=X(pms); ptrEl.style.left=px+'px'; bub.style.left=Math.max(36,Math.min(Wd-36,px))+'px';
  var LY=12, BT=16, BB=Hd-15, BH=BB-BT, BAND=Hd-12, F=css('--font','system-ui'), m, x;
  var OK=css('--gate-ok','#3DBE85'), WARN=css('--wt-warn',css('--gate-warn','#F5C542')), NO=css('--gate-no','#E0553F'), RGB=css('--wt-rgb','255,255,255'), NIGHT=css('--wt-night','rgba(0,0,0,.38)'); /* m-topcard-fix #11: χρώματα του θέματος */
  var inObs=function(ms){ return A.obs.length&&ms>A.o0-HR/2&&ms<A.o1+5*60000; };
  c.font='600 10px '+F; c.textBaseline='alphabetic';
  /* νύχτα */
  for(m=h0;m<=h1;m+=HR){ if(m<t0-HR||m>tE+HR) continue; if(sunAlt(m+HR/2,cc.lat,cc.lng)<-0.833){ c.fillStyle=NIGHT; c.fillRect(X(m-HR/2),BT-2,pxh+0.5,BB-BT+2); } }
  /* πραγματικό κομμάτι (ραντάρ/δορυφόρος): απαλό φόντο, μία γραμμούλα ανά εικόνα, «πραγματικό | πρόγνωση» */
  if(A.obs.length){ var rn=A.x.kind==='rain', xa=X(A.o0-5*60000), xb=X(A.o1+5*60000);
    c.fillStyle=rn?'rgba(70,140,230,.24)':'rgba(205,210,220,.2)'; c.fillRect(xa,BT-2,xb-xa,BB-BT+2);
    c.fillStyle='rgba('+RGB+',.8)'; A.obs.forEach(function(o){ var xo=X(o); if(xo>-2&&xo<Wd+2) c.fillRect(xo-0.75,BB-7,1.5,7); });
    c.strokeStyle='rgba('+RGB+',.75)'; c.setLineDash([3,3]); c.beginPath(); c.moveTo(xb,BT-2); c.lineTo(xb,BB); c.stroke(); c.setLineDash([]);
    c.font='700 9px '+F; c.fillStyle='rgba('+RGB+',.85)'; var lb=rn?T('ραντάρ','radar'):T('δορυφόρος','satellite'), lw=c.measureText(lb).width, lx=Math.max(2,xa+3), le=-99; if(xb-lx>lw+2&&lx<Wd&&xb>0){ c.fillText(lb,lx,BT+9); le=lx+lw; }
    var fx=Math.max(xb+4,le+8); if(fx<Wd-48&&fx>-40){ c.fillText(T('πρόγνωση','forecast'),Math.max(2,fx),BT+9); } c.font='600 10px '+F; }
  /* μπάρες: η βροχή/νέφωση είναι η κύρια όταν είναι ανοιχτή· ο άνεμος τότε γίνεται λεπτή σειρά πάνω */
  var WC=B.windColor, xm=!!A.x, f=xm?fcAt():null, i;
  if(f){ for(i=0;i<f.t.length;i++){ m=f.t[i]; if(m<h0||m>h1||inObs(m)) continue; x=X(m-HR/2);
      if(A.x.kind==='rain'){ var pv=f.p[i]; if(pv!=null&&pv>=0.15){ var col=B.tlCol?B.tlCol.rain(pv):null, hh=Math.max(2,Math.min(1,Math.sqrt(pv/12))*BH); c.fillStyle=col?'rgb('+col.slice(0,3).map(Math.round).join(',')+')':'#4f9fd8'; c.fillRect(x+0.5,BB-hh,Math.max(1,pxh-1),hh); }
        if(f.c[i]>=95&&pxh>=5&&!unc(m).stormDay) bolt(c,X(m),BB-Math.max(10,Math.min(1,Math.sqrt((pv||0)/12))*BH)-7,Math.min(15,Math.max(11,pxh+2))); }
      else { var kv=f.k[i]; if(kv!=null&&kv>=5){ var hk=Math.max(2,kv/100*BH*0.92); c.fillStyle='rgba(225,230,238,'+(0.45+0.45*kv/100).toFixed(2)+')'; c.fillRect(x+0.5,BB-hk,Math.max(1,pxh-1),hk); } } } }
  if(s){ var mx=34; for(i=0;i<s.ms.length;i++){ m=s.ms[i]; if(m<h0||m>h1) continue; var sp=s.w[i]; if(sp==null) continue; var wc=WC?'rgb('+WC(sp).map(Math.round).join(',')+')':'#4f9fd8';
      c.fillStyle=wc; if(xm) c.fillRect(X(m-HR/2)+0.5,BT-1,Math.max(1,pxh-1),4); else { var hw=sp>=1?Math.max(0.25*BH,Math.min(1,sp/mx)*BH):2; c.fillRect(X(m-HR/2)+0.5,BB-hw,Math.max(1,pxh-1),hw); c.fillStyle='rgba('+RGB+',.35)'; c.fillRect(X(m-HR/2)+0.5,BB-hw,Math.max(1,pxh-1),1); } /* m-topcard-fix #5: από 1 kn τουλάχιστον το 1/4 του ύψους, και λεπτή γραμμή στην κορυφή ώστε η μπάρα να φαίνεται σε κάθε θέμα */ }
    /* γραμμή κύματος */
    if(s.h.some(function(v){ return v!=null; })){ var hmx=Math.max(1.5,Math.max.apply(null,s.h.filter(function(v){ return v!=null; }))*1.15); c.beginPath(); var pen=false;
      for(i=0;i<s.ms.length;i++){ m=s.ms[i]; if(m<h0-HR||m>h1+HR) continue; var hv=s.h[i]; if(hv==null){ pen=false; continue; } var y=BB-Math.min(1,hv/hmx)*BH; if(pen) c.lineTo(X(m),y); else { c.moveTo(X(m),y); pen=true; } }
      c.strokeStyle=css('--wt-wave','#fff'); c.lineWidth=1.8; c.lineJoin='round'; c.stroke(); } }
  /* διαγράμμιση (χαμηλότερη βεβαιότητα): άνεμος / κύμα από τη μέρα 6 όπως πριν· m-wx-7days-2: με τη Βροχή ανοιχτή από τη μέρα 3, με τα Ρεύματα από τη μέρα 4 (πιο αχνή ως τη μέρα 6) */
  var NW=n0(), lim5=Date.now()+120*HR, first=null, zs=[], rainOn=!!(A.x&&A.x.kind==='rain'), curOn=false; try{ curOn=!!(B.curOn&&B.curOn()); }catch(e){}
  if(rainOn) zs.push([NW+UNC.rain*HR,T('βροχή · λιγότερο βέβαιη','rain · less certain')]); if(curOn) zs.push([NW+UNC.cur*HR,T('ρεύματα · λιγότερο βέβαια','currents · less certain')]);
  function hatch(from,to,al,y0,hh){ c.save(); c.beginPath(); var any=false; for(var q=h0;q<=h1;q+=HR){ if(q>=from&&q<to&&q<=tE+HR/2){ any=true; c.rect(X(q-HR/2),y0,pxh+0.5,hh); } } if(any){ c.clip(); c.strokeStyle='rgba('+RGB+','+al+')'; c.lineWidth=1; for(var xx=-Hd;xx<Wd+Hd;xx+=6){ c.beginPath(); c.moveTo(xx,Hd); c.lineTo(xx+Hd,0); c.stroke(); } } c.restore(); }
  if(zs.length) hatch(zs[0][0],lim5+1,.13,BT-2,BAND-BT+2);
  for(m=h0;m<=h1;m+=HR){ if(m>lim5&&m<=tE+HR/2){ if(first==null) first=m; } }
  hatch(lim5+1,Infinity,.22,BT-2,BAND-BT+2);
  c.font='700 11px '+F; c.fillStyle='rgba('+RGB+',.8)'; function zlab(tx,zx){ var lx=Math.max(2,zx+3), lw=c.measureText(tx).width, hit=function(){ return lx<px+6&&lx+lw>px-6; }; if(hit()) lx=px+9; if(lx+lw>Wd-2) lx=Wd-lw-4; if(hit()||lx<zx) return; /* m-wx-7days-3: 11 px, όχι κομμένη στην άκρη, όχι κάτω από τον δείκτη */ c.fillStyle=css('--wt-bgs','#fff'); c.globalAlpha=.86; c.fillRect(lx-2,BT,lw+4,14); c.globalAlpha=1; c.fillStyle='rgba('+RGB+',.92)'; c.fillText(tx,lx,BT+11); }
  zs.forEach(function(z){ var zx=X(z[0]-HR/2); if(z[0]<=tE&&zx>-140&&(first==null||z[0]<first-6*HR)) zlab(z[1],zx); }); c.font='600 10px '+F;
  if(first!=null){ c.font='700 11px '+F; zlab(T('λιγότερο βέβαιη','less certain'),X(first-HR/2)); c.font='600 10px '+F; }
  /* λωρίδα ορίων + σύμβολα (πάντα, όταν υπάρχουν όρια για εκείνες τις ώρες) */
  var run=null, syms=[]; function flush(e){ if(!run) return; var a=X(run.a-HR/2), b=X(e-HR/2); if(b-a>=9) syms.push([run.l,Math.max(a,0)+Math.min(9,(Math.min(b,Wd)-Math.max(a,0))/2)]); run=null; } /* m-topcard-fix #12: σύμβολο ✓ / ! / ✕ στην αρχή κάθε αλλαγής κατάστασης (όχι μόνο χρώμα) */
  for(m=h0;m<=h1;m+=HR){ var l=lv[m]; if(l==null||l<0||m>tE+HR/2||m<t0-HR/2){ flush(m); continue; } c.fillStyle=l===2?NO:l===1?WARN:OK; c.fillRect(X(m-HR/2),BAND,pxh+0.5,12); if(!run||run.l!==l){ flush(m); run={a:m,l:l}; } }
  flush(h1+HR);
  hatch(NW+UNC.ind*HR,NW+UNC.end*HR,.38,BAND,12); /* m-wx-7days-2: «ενδεικτικό»: τα χρώματα ✓ / ! / ✕ μένουν, η λωρίδα γίνεται διαγραμμισμένη· τα σύμβολα ζωγραφίζονται ΜΕΤΑ, πάνω από τη διαγράμμιση */
  c.font='900 10px '+F; c.textAlign='center'; syms.forEach(function(q){ if(unc(v0+q[1]/pxh*HR).ind){ c.fillStyle=q[0]===2?NO:q[0]===1?WARN:OK; c.fillRect(q[1]-6,BAND,12,12); } c.fillStyle=q[0]===2?'#fff':q[0]===1?'#1b1300':'#06301c'; c.fillText(q[0]===2?'✕':q[0]===1?'!':'✓',q[1],BAND+10); }); c.textAlign='left'; c.font='600 10px '+F;
  /* τέλος δεδομένων */
  var xe=X(tE+(A.st[A.st.length-1].obs?5*60000:HR/2)); if(xe<Wd){ c.fillStyle='rgba('+RGB+',.07)'; c.fillRect(xe,0,Wd-xe,Hd); c.strokeStyle='rgba('+RGB+',.5)'; c.setLineDash([3,3]); c.beginPath(); c.moveTo(xe,BT-2); c.lineTo(xe,Hd); c.stroke(); c.setLineDash([]);
    c.fillStyle='rgba('+RGB+',.75)'; c.fillText(T('τέλος','end'),xe+4,BT+10); }
  /* ώρες ανά 3 h, ονόματα ημερών στα μεσάνυχτα */
  var SD=sdMap(s), dayX=[]; for(m=h0;m<=h1;m+=HR){ var d0=new Date(m); if(d0.getHours()===0){ var x0=X(m-HR/2); c.font='800 11px '+F; var tx=hourLab(m,false)+' '+d0.getDate()+(SD[dayKey(m)]?' ⚡':''); dayX.push([x0,x0+4+c.measureText(tx).width+4]);
      c.fillStyle='rgba('+RGB+',.95)'; c.fillText(tx,x0+4,LY); c.fillRect(x0,1,1.5,BB-1); } }
  c.font='600 10px '+F; c.fillStyle='rgba('+RGB+',.78)'; /* ChatGPT 16/12: ετικέτες ωρών ≥ 4,5:1 και στα δύο φόντα */ var every=pxh*3<26?6:V<20?2:3;
  for(m=h0;m<=h1;m+=HR){ var H=new Date(m).getHours(); x=X(m); if(H===0||H%every) continue; if(dayX.some(function(q){ return x+7>q[0]&&x-7<q[1]; })) continue; if(x-7<0||x+7>Wd||Math.abs(x-px)<16||Math.abs(x-X(Date.now()))<12) continue; /* m-topcard-fix #4: όχι κάτω από τον δείκτη/το «τώρα», όχι κομμένη στην άκρη */ c.fillText(pad(H),x-6,LY); }
  /* τώρα */
  var xn=X(Date.now()); if(xn>-4&&xn<Wd+4){ c.fillStyle=css('--accent','#CC4521'); c.beginPath(); c.moveTo(xn-4,BT-3); c.lineTo(xn+4,BT-3); c.lineTo(xn,BT+2); c.closePath(); c.fill(); }
  /* συννεφάκι πάνω στον δείκτη */
  if(cur){ var lvh=cur.obs?-1:lv[cur.ms], wi=s?s.ms.indexOf(cur.ms):-1, why=lvh>0?limWhy(s,wi):''; var uc=unc(cur.ms), sdc=!cur.obs&&!uc.past&&SD[dayKey(cur.ms)]; /* η προειδοποίηση αφορά ΟΛΗ τη μέρα: φαίνεται σε όποια ώρα της μέρας κι αν σταθείς */
    bub.textContent=cur.obs?hm(cur.ms)+' · '+(A.x.kind==='rain'?T('ραντάρ','radar'):T('δορυφόρος','satellite')):hourLab(cur.ms,true)+(why?' · '+why:lvh===2?' ✕':lvh===1?' !':'')+(sdc&&why.indexOf('⚡')<0?' · ⚡ '+T('πιθανή','possible'):''); bub.className='wtbub'+(cur.obs?' obs':lvh===2?' no':lvh===1?' wa':'');
    var sdt=sdc?'⚡ '+T('Πιθανές καταιγίδες ','Possible thunderstorms ')+dayName(cur.ms)+' '+new Date(cur.ms).getDate()+T(' · ώρα αβέβαιη',' · timing uncertain'):'', ou=cur.obs?'':okUntil(lv,cur.ms,SD,!!(s&&wi>=0&&s.h[wi]==null)); if(!ou&&!cur.obs&&s&&wi>=0&&lvh<0&&!s.land&&!s.edge&&cur.ms>=n0()&&((s.aged&&s.aged[wi])||(s.old&&s.lv[wi]===0&&navigator.onLine===false))) ou=agedTxt(s);
    if(limSt){ limSt.textContent=ou; limSt.classList.toggle('na',ou.charAt(0)==='?'); limSt.hidden=!ou; } if(stormEl){ stormEl.textContent=sdt; stormEl.hidden=!sdt; }
    zone.setAttribute('aria-description',[limCap(why),ou,sdt?T('Πιθανές καταιγίδες μέσα στη μέρα. Η ώρα είναι αβέβαιη.','Possible thunderstorms during the day. The timing is uncertain.'):''].filter(Boolean).join('. ')); } /* m-topcard-fix #12: η αιτία σε λόγια στο συννεφάκι και στο TalkBack */
}
function scaleRow(){ if(!scale||collapsed()) return; var u=U(), sea=seaOn(), xk=A&&A.x?A.x.kind:'', k=(sea?'m':'w')+'|'+(u&&u.cfg?u.cfg.wind:'')+'|'+xk;
  if(scale._k===k) return; scale._k=k; scale.replaceChildren();
  var stops=[], ticks=[], ttl, thl=false;
  if(xk==='rain'){ ttl='mm/'+T('3ώρο','3 h'); thl=true; var RV=[0.5,1.5,3,7,10,20,30]; RV.forEach(function(v,i){ var cl=B.tlCol?B.tlCol.rain(v):[90,150,230]; stops.push('rgb('+cl.slice(0,3).map(Math.round).join(',')+') '+(100*i/(RV.length-1)).toFixed(1)+'%'); if(i%3===0) ticks.push([100*i/(RV.length-1),EN?String(v):String(v).replace('.',',')]); }); }
  else if(xk==='cloud'){ ttl='%'; [15,40,70,100].forEach(function(v,i){ var cl=B.tlCol?B.tlCol.cloud(v):[220,220,225,.5]; stops.push('rgba('+cl.slice(0,3).map(Math.round).join(',')+','+(0.3+0.7*cl[3]).toFixed(2)+') '+(100*i/3).toFixed(1)+'%'); }); [[0,'15'],[33.3,'40'],[66.7,'70'],[100,'100']].forEach(function(t){ ticks.push(t); }); }
  else if(sea){ ttl='m'; var G=B.waveColor; for(var h2=0;h2<=3;h2+=0.125){ var g=G?G(h2):[120,180,220]; stops.push('rgb('+g.map(Math.round).join(',')+') '+(100*h2/3).toFixed(1)+'%'); } [[0,'0'],[0.5,'0.5'],[1,'1'],[1.5,'1.5'],[2,'2'],[3,'3+']].forEach(function(t){ ticks.push([100*t[0]/3,EN?t[1]:t[1].replace('.',',')]); }); }
  else { var WC=B.windColor, mx=34, kn=u&&u.cfg&&u.cfg.wind!=='bft'; ttl=u&&u.windP?u.windP(10)[1]:'Bft'; for(var q=0;q<=mx;q+=2){ var cc=WC?WC(q):[90,120,180]; stops.push('rgb('+cc.map(Math.round).join(',')+') '+(100*q/mx).toFixed(1)+'%'); }
    [[0,0],[7,3],[17,5],[28,7],[34,8]].forEach(function(t,i){ var lab=ttl==='Bft'?String(t[1])+(i===4?'+':''):(u&&u.windP?u.windP(t[0])[0]:String(t[0]))+(i===4?'+':''); ticks.push([100*t[0]/mx,lab]); }); }
  var tt=mk('b','wtst',ttl), bw=mk('div','wtsw'), bar=mk('i','wtsb'); bar.style.background='linear-gradient(90deg,'+stops.join(',')+')'; var tk=mk('div','wtstk');
  ticks.forEach(function(t){ var sp=mk('span',null,t[1]); sp.style.left=t[0]+'%'; tk.append(sp); }); bw.append(bar,tk);
  /* m-topcard-fix #12: «Τα όριά μου ⚙» (πάτημα → ρυθμίσεις ορίων) αντί για υπόμνημα· η εξήγηση ✓/!/✕ μία φορά ως μήνυμα */
  var lg=mk('button','wtlimb',(thl?'⚡ ':'')+T('Τα όριά μου','My limits')+' ⚙'); lg.type='button'; lg.setAttribute('aria-label',T('Τα όριά μου: ρυθμίσεις ορίων ανέμου, ριπών και κύματος','My limits: wind, gust and wave limit settings')); lg.addEventListener('click',limSheet);
  scale.append(tt,bw,lg); }
function limSheet(){ if(B.limitsCard&&B.sheet){ var ch=false, f=function(){ ch=true; }; window.addEventListener('alkyon-limits',f); B.sheet({title:T('Όρια ασφαλείας','Safety limits'),body:B.h('div',null,B.limitsCard()),onclose:function(){ window.removeEventListener('alkyon-limits',f); if(ch){ ser=serP=null; paint(); } }}); } else location.hash='#profile'; }
/* αιτία σε λόγια για την ώρα i της σειράς (ίδιοι κανόνες με level()) */
/* m-fc-fix2 #5γ/#5δ: «στο όριό σου» όταν η τιμή (όπως γράφεται) ΕΙΝΑΙ το όριο· «κοντά στο όριο» μόνο κάτω από αυτό· «λίγο πάνω από το όριό σου» όταν είναι πάνω αλλά στρογγυλεμένα βγαίνει ίδιο.
   Ένας κανόνας για κεφαλαία: μικρά μέσα στη γραμμή («Τετ 13:00 · ! ριπές 6 Bft…»)· κεφαλαίο μόνο όπου αρχίζει πρόταση (TalkBack, limCap). */
/* m-map-wxcard α: ΠΟΙΟ μέγεθος φταίει στην ώρα i (ίδια σειρά με το limWhy), για την ετικέτα του σταυρού (v4/wxpill.js).
   {k:'storm'|'wave'|'wind'|'gust'|'steep'|'cap'|'miss'|'night'|'', lv:2|1|0} */
function cause(s,i){ if(!s||i<0) return {k:'',lv:-1}; var L=lims(); if(s.night&&s.night[i]&&B.nightStrict&&B.nightStrict()&&B.nightLims) L=B.nightLims(L); var w=s.w[i], g=s.g[i], h=s.h[i], tp=s.tp[i], cd=s.code[i], over=function(v,l){ return v!=null&&v>l; }, near=function(v,l){ return v!=null&&v>0.8*l; };
  if(cd!=null&&cd>=95&&!unc(s.ms[i]).stormDay) return {k:'storm',lv:2};
  if(over(h,L.wave)) return {k:'wave',lv:2}; if(over(w,L.wind)) return {k:'wind',lv:2}; if(over(g,L.gust)) return {k:'gust',lv:2}; if(s.obs&&s.obsI===i&&!((s.cap&&s.cap[i])||sdMap(s)[dayKey(s.ms[i])])) return {k:'obs',lv:1}; /* train-386: η μέτρηση σταθμού δεν χάνεται πίσω από κοντινή καταιγίδα· το limWhy γράφει και τα δύο */ /* m-map-obs-verdict: μόνο «!», μόνο για τώρα */
  if(h!=null&&tp>0&&tp<4&&h>=0.5*L.wave) return {k:'steep',lv:1};
  if(near(h,L.wave)) return {k:'wave',lv:1}; if(near(g,L.gust)) return {k:'gust',lv:1}; if(near(w,L.wind)) return {k:'wind',lv:1};
  if((s.cap&&s.cap[i])||sdMap(s)[dayKey(s.ms[i])]||gSt(s,s.ms[i])) return {k:'cap',lv:1};
  if(s.miss&&s.miss[i]) return {k:'miss',lv:1};
  if(s.night&&s.night[i]) return {k:'night',lv:1}; return {k:'',lv:0}; }
/* m-map-obs-verdict: «Σταθμός 12 km μακριά μετρά 8 Bft (17:35) · πάνω από το όριό σου»· μπροστά το μέγεθος που περνά το όριο */
function obsMsg(o){ var L=o.L||lims(), g=!(o.sp>L.wind)&&o.gust!=null, t=new Date(o.t); return T('Σταθμός στεριάς στα ','Land station ')+Math.max(1,Math.round(o.dist))+T(' km μέτρησε ',' km away measured ')+(g?T('ριπές ','gusts '):'')+windTxt(g?o.gust:o.sp)+' ('+pad(t.getHours())+':'+pad(t.getMinutes())+')'+T(' · πάνω από το όριό σου',' · over your limit'); }
function limWhy(s,i){ if(!s||i<0) return ''; var L=lims(); if(s.night&&s.night[i]&&B.nightStrict&&B.nightStrict()&&B.nightLims) L=B.nightLims(L); var w=s.w[i], g=s.g[i], h=s.h[i], tp=s.tp[i], cd=s.code[i], over=function(v,l){ return v!=null&&v>l; }, near=function(v,l){ return v!=null&&v>0.8*l; };
  function ov(lab,v,l,f){ var a=f(v), b=f(l); return '✕ '+lab+a+(a===b?T(', λίγο πάνω από το όριό σου',', just over your limit'):' > '+T('δικό σου ','your ')+b); }
  function nr(lab,v,l,f){ var a=f(v), b=f(l); return '! '+lab+a+(a===b?T(', στο όριό σου',', at your limit'):T(', κοντά στο όριο ',', close to your limit ')+b); }
  if(cd!=null&&cd>=95&&!unc(s.ms[i]).stormDay) return '✕ '+T('καταιγίδα','thunderstorm');
  if(over(h,L.wave)) return ov(T('κύμα ','waves '),h,L.wave,waveTxt);
  if(over(w,L.wind)) return ov(T('άνεμος ','wind '),w,L.wind,windTxt);
  if(over(g,L.gust)) return ov(T('ριπές ','gusts '),g,L.gust,windTxt);
  if(s.obs&&s.obsI===i) return '! '+obsMsg(s.obs)+((s.cap&&s.cap[i])||sdMap(s)[dayKey(s.ms[i])]||gSt(s,s.ms[i])?T(' · πιθανή καταιγίδα',' · possible thunderstorm'):'');
  if(h!=null&&tp>0&&tp<4&&h>=0.5*L.wave) return '! '+T('κοντό απότομο κύμα ','short steep sea ')+waveTxt(h)+' · '+Math.round(tp)+' s';
  if(near(h,L.wave)) return nr(T('κύμα ','waves '),h,L.wave,waveTxt);
  if(near(g,L.gust)) return nr(T('ριπές ','gusts '),g,L.gust,windTxt);
  if(near(w,L.wind)) return nr(T('άνεμος ','wind '),w,L.wind,windTxt);
  if((s.cap&&s.cap[i])||sdMap(s)[dayKey(s.ms[i])]||gSt(s,s.ms[i])) return '! ⚡ '+T('πιθανή καταιγίδα','thunderstorm possible');
  if(s.miss&&s.miss[i]) return '! '+missTxt(s.miss[i]);
  if(s.night&&s.night[i]) return '! '+T('νύχτα: δύσκολα σε βλέπουν ή σε βρίσκουν','night: harder to be seen or found');
  return ''; }
function limCap(t){ return t?t.replace(/^([✕!✓] )(\S)/,function(m,a,b){ return a+b.toUpperCase(); }):t; }
/* «✓ Μέσα στα όριά σου ως Πεμ 18:00»: από την επιλεγμένη ώρα ως την πρώτη ώρα κοντά/εκτός */
function okUntil(lv,ms,SD,nw){ if(lv[ms]!==0) return ''; var keys=Object.keys(lv).map(Number).filter(function(m){ return m>=ms; }).sort(function(a,b){ return a-b; }), end=null, sd='', seen={};
  for(var i=0;i<keys.length;i++){ if(lv[keys[i]]!==0){ end=keys[i]; break; } if(i&&keys[i]-keys[i-1]>3600000){ end=keys[i-1]+3600000; break; } /* m-wx-7days-3: το «✓ … ως» σταματά και όπου δεν υπάρχει συμπέρασμα ή λείπει ώρα */ var k=dayKey(keys[i]); if(SD&&SD[k]&&unc(keys[i]).stormDay&&!seen[k]){ seen[k]=1; sd+=(sd?', ':' · ⚡? ')+dayName(keys[i]); } } /* m-wx-7days-2: μια μέρα με πιθανή καταιγίδα μέσα στο «πράσινο» διάστημα γράφεται, δεν κρύβεται */
  if(!keys.length) return ''; var last=end!=null?end:keys[keys.length-1], ind=unc(last).ind||unc(last).past;
  var sdw=sd?' · ⚡ '+T('πιθανές καταιγίδες','possible thunderstorms')+sd.slice(5):''; /* m-wx-7days-2 (ChatGPT P1.2): στις μέρες 5–7 το ✓ λέει ΤΙ κρίθηκε (άνεμος, ριπές, κύμα), γιατί η καταιγίδα δεν μετράει πια στην ώρα */
  if(ind) return '✓ '+(nw?T('Άνεμος και ριπές μέσα στα όριά σου ως ','Wind and gusts within your limits until '):T('Άνεμος, ριπές και κύμα μέσα στα όριά σου ως ','Wind, gusts and waves within your limits until '))+(end!=null?hourLab(end,true):T('το τέλος','the end'))+T(' · ενδεικτικό',' · indicative')+sdw;
  return '✓ '+(end!=null?T('Μέσα στα όριά σου ως ','Within your limits until ')+hourLab(end,true):T('Μέσα στα όριά σου ως το τέλος','Within your limits to the end'))+sdw; }
/* ---------- σύρσιμο (σε χρόνο: ώρες πρόγνωσης και εικόνες ανά 10′ στον ίδιο άξονα) ---------- */
function setPos(p,buzz){ if(!A||!A.st.length) return; pms=Math.max(A.st[0].ms,Math.min(A.end,p)); atNow=false; apply(idxOf(pms),buzz); draw(A.wh.length?series():null); }
function stopFling(){ if(fling){ cancelAnimationFrame(fling); fling=0; } }
function snap(){ if(A&&A.st.length){ var i=idxOf(pms); setPos(A.st[i].ms); } paint(); }
function touch(){
  zone.style.touchAction='none';
  zone.addEventListener('pointerdown',function(e){ A=axis(); if(!A.st.length) return; stopFling(); stopPlay();
    drag={x:e.clientX,p0:pms,t:performance.now(),moved:false,vx:[]}; try{ zone.setPointerCapture(e.pointerId); }catch(x){} });
  zone.addEventListener('pointermove',function(e){ if(!drag) return; var dx=e.clientX-drag.x; if(Math.abs(dx)>6) drag.moved=true; if(!drag.moved) return;
    var pxh=zone.getBoundingClientRect().width/vis(), now=performance.now(); drag.vx.push([now,e.clientX]); if(drag.vx.length>6) drag.vx.shift(); setPos(drag.p0-dx/pxh*HR,true); });
  function up(e){ if(!drag) return; var d=drag; drag=null; if(!A||!A.st.length) return;
    if(!d.moved){ /* πάτημα: πήγαινε σε εκείνη τη στιγμή· σε κόκκινο → στην πρώτη ώρα εκτός ορίων εκείνου του διαστήματος */
      var r=zone.getBoundingClientRect(), pxh=r.width/vis(), ms=pms-vis()/2*HR+(e.clientX-r.left)/pxh*HR, i=idxOf(ms), lv=lvMap(A.wh.length?series():null);
      if(!A.st[i].obs&&lv[A.st[i].ms]===2){ while(i>0&&!A.st[i-1].obs&&lv[A.st[i-1].ms]===2) i--; } setPos(A.st[i].ms,true); paint(); return; }
    var v=0; if(d.vx.length>=2){ var a=d.vx[0], b=d.vx[d.vx.length-1]; if(b[0]-a[0]>0) v=(b[1]-a[1])/(b[0]-a[0]); }
    var pxh2=zone.getBoundingClientRect().width/vis(), vh=-v/pxh2; /* ώρες ανά ms */
    if(Math.abs(vh)<0.004){ snap(); return; }
    var last=performance.now(); (function step(){ var t=performance.now(), dt=t-last; last=t; vh*=Math.pow(0.992,dt); setPos(pms+vh*dt*HR,true);
      if(Math.abs(vh)<0.002){ fling=0; snap(); return; } fling=requestAnimationFrame(step); })(); }
  zone.addEventListener('pointerup',up); zone.addEventListener('pointercancel',function(){ if(drag){ drag=null; snap(); } });
}
function keys(){ zone.addEventListener('keydown',function(e){ A=axis(); if(!A.st.length||!cur) return; var k=e.key, i=idxOf(cur.ms), d=k==='ArrowRight'||k==='ArrowUp'?1:k==='ArrowLeft'||k==='ArrowDown'?-1:0, pg=k==='PageUp'?24:k==='PageDown'?-24:0;
  if(k==='Home'){ goNow(); e.preventDefault(); return; } if(!d&&!pg) return; e.preventDefault(); stopPlay(); atNow=false; apply(pg?idxOf(cur.ms+pg*HR):i+d); pms=cur.ms; paint(); }); }
/* ---------- ⓘ ---------- */
function sheet(){ var h=B.h, L=lims(), u=U(), wt=function(k){ return windTxt(k); };
  var rows=[[T('Τιμές','Values'),T('Στον σταυρό στη μέση του χάρτη, για την ώρα που δείχνει ο δείκτης. Ο άνεμος γράφει από πού φυσά· το βέλος δείχνει προς τα πού πάει. Κύμα και περίοδος από τα ίδια μοντέλα με το χρώμα του χάρτη.','At the crosshair in the middle of the map, for the hour under the pointer. Wind says where it blows from; the arrow shows where it goes. Waves and period come from the same models as the map colour.')],
    [T('Ταινία','Strip'),T('Σύρε την ταινία για άλλη ώρα· ο χάρτης ακολουθεί. Μπάρες = άνεμος (στο χρώμα του χάρτη), λευκή γραμμή = κύμα, σκούρο = νύχτα. «Τώρα» γυρίζει στην τρέχουσα ώρα, ▶ παίζει τις ώρες.','Drag the strip for another hour; the map follows. Bars = wind (map colours), white line = waves, dark = night. “Now” returns to the current hour, ▶ plays the hours.')],
    [T('Λωρίδα ορίων','Limits band'),T('Με τα όριά σου: άνεμος ','Using your limits: wind ')+wt(L.wind)+T(', ριπές ',', gusts ')+wt(L.gust)+T(', κύμα ',', waves ')+waveTxt(L.wave)+'. '+T('Πράσινο = μέσα. «!» = κοντά (≥ 80% κάποιου ορίου, ή κοντό απότομο κύμα: περίοδος κάτω από 4 s με κύμα πάνω από το μισό όριο). «✕» = εκτός ορίων ή καταιγίδα (ως την 4η μέρα). Πάτημα σε κόκκινο = πήγαινε στην πρώτη ώρα εκτός ορίων.','Green = within. “!” = close (≥ 80% of a limit, or a short steep sea: period under 4 s with waves over half the limit). “✕” = over your limits or a thunderstorm (up to day 4). Tap red to jump to the first hour over your limits.')],
    [T('Βροχή και σύννεφα','Rain and clouds'),T('Αριστερά από το «τώρα» οι πραγματικές εικόνες: ραντάρ ΤΜ Κύπρου (ανά ~10′, μόνο στην Κύπρο) ή δορυφόρος EUMETSAT (ανά 10′· αλλού ανά 3 ώρες). Δεξιά η πρόγνωση Open-Meteo ανά ώρα ως 7 μέρες: βροχή σε mm ανά 3ωρο (ίδια με το χρώμα του χάρτη), ⚡ καταιγίδα, νέφωση %. Η διακεκομμένη γραμμή χωρίζει πραγματικό και πρόγνωση· η πρόγνωση δεν είναι πιο πυκνή από μία ώρα.','Left of “now”: real images — DoM Cyprus radar (about every 10 min, Cyprus only) or EUMETSAT satellite (every 10 min; elsewhere every 3 h). Right: the Open-Meteo forecast by the hour for 7 days — rain in mm per 3 h (same as the map colour), ⚡ thunder, cloud %. The dashed line separates real from forecast; the forecast is never finer than one hour.')],
    [T('Πόσο βέβαιη','How certain'),T('Διαγράμμιση = λιγότερο βέβαιη πρόγνωση: άνεμος και κύμα από την 6η μέρα, βροχή και καταιγίδα από την 3η, ρεύματα από την 4η. Στις μέρες 5–7 το ✓ / ! / ✕ είναι ενδεικτικό: δείχνει τάση, όχι απόφαση εξόδου. Καταιγίδα μετά την 4η μέρα δεν μπαίνει σε συγκεκριμένη ώρα· η μέρα γράφει «⚡» (πιθανές καταιγίδες) και καμία ώρα της δεν παίρνει «✓». Όπου λείπουν ριπές ή κύμα, η ώρα δεν παίρνει «✓». Μετά τις 7 μέρες δεν βγαίνει συμπέρασμα. Αν τα δεδομένα τελειώνουν νωρίτερα, η ταινία δείχνει «τέλος».','Hatching = a less certain forecast: wind and waves from day 6, rain and thunderstorms from day 3, currents from day 4. On days 5–7 the ✓ / ! / ✕ is indicative: a trend, not a go/no-go. A thunderstorm after day 4 is not tied to an hour; the day shows “⚡” (possible thunderstorms) and none of its hours gets a “✓”. Where gust or wave data is missing, the hour gets no “✓”. No verdict after 7 days. If the data ends earlier, the strip shows “end”.')],
    [T('Μέτρηση ή πρόγνωση','Measured or forecast'),T('Όλες οι τιμές της κάρτας είναι πρόγνωση μοντέλου (και η «τώρα»), όχι μέτρηση. Η ώρα ενημέρωσης γράφεται δίπλα στο Open-Meteo. Μονάδες από τις Ρυθμίσεις.','All values on the card are model forecasts (including “now”), not measurements. The update time is shown next to Open-Meteo. Units follow your Settings.')],
    [T('Ριπές','Gusts'),T('Από την πρόγνωση σημείου (ίδια με τη σελίδα Πρόγνωση).','From the point forecast (same as the Forecast page).')]];
  /* m-map-wxcard β: με τη νέα κάτω κάρτα, πώς κρίνεται η μέρα και τι δείχνει η νέα ταινία */
  if(bc('wxcardon')){ rows[1]=[T('Ταινία ωρών','Hour strip'),T('Σύρε ή άγγιξε για άλλη ώρα· ο χάρτης ακολουθεί. Το ύψος κάθε μπάρας δείχνει πόσο κοντά στο όριό σου είναι η ώρα (το χειρότερο από άνεμο, ριπές, κύμα)· η διακεκομμένη γραμμή είναι το όριό σου. Πράσινο = μέσα, κίτρινο = κοντά, κόκκινο = εκτός, μπλε = νύχτα, ριγέ = ώρα που πέρασε.','Drag or tap for another hour; the map follows. The height of each bar shows how close the hour is to your limit (the worst of wind, gusts, waves); the dashed line is your limit. Green = within, yellow = close, red = over, blue = night, striped = past hour.')];
    rows.unshift([T('Σειρά ημερών','Day row'),T('Κάθε μέρα κρίνεται στις ώρες 07–17 που δεν έχουν περάσει, με τη χειρότερη ώρα· οι τρεις μπάρες είναι 07–10, 10–14, 14–17. «! 16» = χαλάει στις 16:00. Αν ώρα με φως πριν τις 07 ή μετά τις 17 είναι εκτός ορίων, η μέρα γράφει «!» με την ώρα της. Καταιγίδα σε οποιαδήποτε ώρα της μέρας τη βάφει «✕⚡»· καμία ώρα της δεν γράφει σκέτο «✓», γιατί η ώρα μιας καταιγίδας δεν προβλέπεται με ακρίβεια. «?» = λείπουν δεδομένα· «✓?» = ενδεικτικό (μέρες 5–7).','Each day is judged on the hours 07–17 that have not passed, by its worst hour; the three bars are 07–10, 10–14, 14–17. “! 16” = turns at 16:00. If a daylight hour before 07 or after 17 is over your limits, the day reads “!” with that hour. A thunderstorm at any hour marks the day “✕⚡”; none of its hours reads a plain “✓”, because the timing of a thunderstorm cannot be forecast to the hour. “?” = data missing; “✓?” = indicative (days 5–7).')]);
    rows.push([T('Ριγέ περιοχές στον χάρτη','Hatched areas on the map'),T('Αβέβαιο κύμα: τα μοντέλα διαφωνούν εκεί ή λείπουν στοιχεία. Δεν είναι ζώνη ούτε απαγόρευση.','Uncertain waves: the models disagree there or data is missing. It is not a zone or a restriction.')]);
    rows.push([T('Κύμα ακτής','Waves near shore'),T('Η κάρτα δείχνει το κύμα ανοιχτά και με αυτό κρίνονται τα όριά σου. Τα χρώματα και οι αριθμοί πάνω στον χάρτη κοντά στην ακτή είναι δοκιμαστική εκτίμηση: το πραγματικό κύμα μπορεί να είναι ψηλότερο. Μη βασίζεσαι μόνο σε αυτά· δες και το επίσημο δελτίο. «Κύμα Alkyon» = η δική μας εκτίμηση για το σημείο, ως 10 km από ακτή σε Κύπρο και Ελλάδα και ως 72 ώρες μπροστά· δεν δείχνει πώς σκάει το κύμα στα βράχια. Σε 7 σημαδούρες της δυτικής Μεσογείου, με κύμα 0,5 m και πάνω, έδειχνε τουλάχιστον 0,3 m χαμηλότερα περίπου 1 στις 5 ώρες· για την Κύπρο δεν έχουμε αρκετές μετρήσεις. Τα «ανοιχτά» είναι μέσος όρος μοντέλων και η εκτίμηση ξεκινά από ένα, γι’ αυτό μπορεί να βγει ψηλότερη. Το σύμβολο κάθε μέρας κρίνεται μόνο από τα ανοιχτά. Πες μας πού και πότε έπεσε μέσα ή έξω.','The card shows the waves offshore, and your limits are judged with them. The colours and numbers on the map near the shore are a trial estimate: the real waves may be higher. Do not rely on them alone; also check the official forecast. “Alkyon waves” is our own estimate for the point, up to 10 km offshore in Cyprus and Greece and up to 72 hours ahead; it does not show how waves break on rocks. At 7 buoys in the western Mediterranean, with waves of 0.5 m or more, it read at least 0.3 m too low about 1 hour in 5; for Cyprus we do not have enough measurements. “Offshore” is an average of models and our estimate starts from one, so it can come out higher. Each day’s symbol is judged only from the offshore waves. Tell us where and when it was right or wrong.')]); }
  var body=h('div',{class:'bform wtsheet'}); rows.forEach(function(r){ body.append(h('p',{},h('b',{text:r[0]+': '}),r[1])); });
  body.append(h('p',{class:'note'},T('Δεδομένα καιρού: ','Weather data: '),h('a',{href:'https://open-meteo.com/',target:'_blank',rel:'noopener',text:'Open-Meteo.com'}),' · CC BY 4.0. '+T('Μοντέλα, ενδεικτικά: δεν βλέπουν τοπικά φαινόμενα δίπλα στην ακτή.','Models, indicative: they miss local effects near the coast.')));
  B.sheet({title:T('Καιρός στον χάρτη','Weather on the map'),body:body}); }
/* ---------- γεγονότα ---------- */
window.addEventListener('alkyon-windhour',function(){ if(on&&!drag&&!fling) paint(); });
/* m-timeline: ήρθαν/άλλαξαν εικόνες ραντάρ/δορυφόρου ή πρόγνωση βροχής/νέφωσης → ξανά ζωγραφική και ο χάρτης στην ίδια στιγμή */
window.addEventListener('alkyon-obs',function(){ if(on){ ser=serP=null; try{ paint(); }catch(e){} try{ window.dispatchEvent(new Event('alkyon-seareg')); }catch(e){} } });
window.addEventListener('alkyon-tl',function(){ check(); if(on){ fcKey=''; paint(); if(cur&&A&&A.x&&B.tlShow){ try{ B.tlShow(cur.ms,cur.obs); }catch(e){} paint(); } } }); /* δεύτερη ζωγραφική: το tlShow αλλάζει την ώρα του πέπλου */
window.addEventListener('alkyon-tlc',function(){ if(on&&!drag&&!fling) paint(); });
window.addEventListener('alkyon-wxchange',function(){ setTimeout(check,30); if(on){ ser=serP=null; setTimeout(paint,60); } });
window.addEventListener('alkyon-windstop',function(){ setTimeout(check,30); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&on){ ser=serP=null; paint(); } }); /* m-wind-fresh: επιστροφή στην εφαρμογή → η ηλικία ξαναμετριέται πριν φανεί το αποτέλεσμα */
window.addEventListener('alkyon-units',function(){ if(scale) scale._k=''; ser=serP=null; paint(); });
window.addEventListener('resize',function(){ if(on){ paint(); posVar(); } });
try{ new MutationObserver(function(){ check(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
(function hk(n){ var m=null; try{ m=window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }catch(e){} if(!m){ if(n<60) setTimeout(function(){ hk(n+1); },500); return; }
  m.on('move',function(){ if(on&&!drag) { clearTimeout(mvT); mvT=setTimeout(function(){ ser=serP=null; paint(); },300); } });
  m.on('moveend',function(){ if(on){ clearTimeout(mvT); mvT=setTimeout(function(){ ser=serP=null; paint(); pfLoad(); },300); } }); })(0);
setInterval(function(){ check(); if(on){ ser=serP=null; paint(); } },4000); /* δίχτυ ασφαλείας: νέο πλέγμα, κύμα που φόρτωσε αργότερα */
check();
})();
