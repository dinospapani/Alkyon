/* Alkyon 4 · m-map-wxcard β + γ (25/12/2026 · Dinos 21/12 21:22 «η κάτω κάρτα είναι από προεπιλογή ΜΟΝΟ η σειρά ημερών», 22:04 «Εκδοχή 3», 22/12 11:07 «Ναι για όλα»):
   η κάρτα καιρού του Χάρτη ΚΑΤΩ, πάνω από το μενού. Μόνιμη για όλους από το m-wxcard-on (Dinos 1/1/2027 19:50)·
   με τη ρύθμιση ανοιχτή η πάνω κάρτα (wxtop.js) κρύβεται αλλά συνεχίζει να κρατά την ώρα, το ▶ και την κρίση: μία πηγή για όλα. Σε έξοδο μένει η παλιά κάρτα.
   - β · μαζεμένη (προεπιλογή): ▶ · 7 μέρες (όνομα, σύμβολο και ώρα που αρχίζει να χαλάει, μπάρα τριών τμημάτων 07–10 / 10–14 / 14–17 με σκαλοπάτια ύψους) · «Τώρα»
     (γκρι στο τώρα· πορτοκαλί με τη μέρα και την ώρα όταν ο χάρτης δείχνει άλλη ώρα).
   - γ · άγγιγμα σε μέρα ή στη λαβή → ανοίγει: γραμμή ώρας / πηγής, συμπέρασμα στο χρώμα του ορίου («Ριπές 6 · όριο 7 · ως …», κουμπί προς τα όρια), τέσσερις αριθμοί
     (άνεμος, ριπές, κύμα, 4η στήλη = περίοδος / ρεύμα / βροχή), ωριαία ταινία 24 ωρών με τον δείκτη στο 1/3 (ύψος μπάρας = πόσο κοντά στο όριο). Άγγιγμα ξανά στην ίδια μέρα → μαζεύει.
   m-map-wxcard-c (25/12/2026 · Dinos 12:24, 12:29, mockup ECe1PGmBpKPQBguAiJjHpm): με ανοιχτή κάρτα η στήλη κουμπιών κρύβεται και Θέση / Στρώματα / Ειδοποιήσεις μπαίνουν μικρά στην πάνω γραμμή της·
   όριο κάτω από κάθε αριθμό· το συμπέρασμα λέει ΓΙΑΤΙ σταματά («ως το σκοτάδι», «μετά κύμα») και τι έρχεται αργότερα τη μέρα· η κάρτα δεν σκεπάζει ποτέ την ετικέτα βάθους.
   - Τίποτα δεν ανοίγει, κλείνει ή γυρίζει στο «τώρα» μόνο του.
   NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var T=B.T, EN=B.EN, HR=3600000;
var SEG=[[7,10],[10,14],[14,17]], EXT=[5,6,17,18,19,20], ALLH=[0,1,2,3,4,5,6,17,18,19,20,21,22,23], VIS=24, PTR=1/3, BOLT='⚡\uFE0E'; /* \uFE0E: το ⚡ ως γράμμα (παίρνει το χρώμα του κειμένου), όχι κίτρινο emoji */
var el=null, ptB=null, vWas=null, vSet=null, updT=0, hand=null, winL=null, gapC=null, gapCB=null, staleEl=null, openEl=null, hdL=null, infoB=null, ver=null, nums=null, zone=null, cv=null, scaleEl=null, pb=null, nowB=null, daysEl=null, dayB=[];
var on=false, open=false, raf=0, D=[], drag=null, rowKey='', openKey='', lastH=-1, tapK=-1, sdKey='', tb={}, footEl=null, un=0, keepMs=null, pend=null, pendT=0, pendN=0, keepT=0, fitKey='', hxEl=null;
function bc(c){ return document.body.classList.contains(c); }
function Wt(){ return B.wxTop; }
function enabled(){ try{ return !!(B.wxPill&&B.wxPill.on&&B.wxPill.on()); }catch(e){ return false; } }
/* ίδιες οθόνες με την ετικέτα του σταυρού (wxpill.js): καθαρός χάρτης, όχι σε έξοδο, όχι μέτρηση / τομή / αναπαραγωγή */
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton')&&!bc('nocross')&&(!(bc('ontrip')||bc('maptrip'))||tcWant()); }
/* m-trip-wxcard: σε έξοδο η κάρτα ανοίγει εκτός αν την κλείσει ο διακόπτης tripcard (v4/tripcard.js) */
function tcWant(){ try{ return !!(B.tripCard&&B.tripCard.want()); }catch(e){ return false; } }
function inTrip(){ return on&&(bc('ontrip')||bc('maptrip')); }
/* πηγή της κάρτας σε έξοδο: 'me' = η θέση σου (αρχή), 'x' = ο σταυρός. Εκτός εξόδου πάντα ο σταυρός */
var srcK='me', srcB=null, bkEl=null, bkEnd=0, bkMs=null, wasTrip=false;
function onMe(){ return inTrip()&&srcK==='me'; }
function meLL(){ try{ var f=B.tripCard.fix(); return f?{lat:f.lat,lng:f.lon}:null; }catch(e){ return null; } }
function theS(W){ if(!onMe()) return W.series(); var c=meLL(); return c?W.seriesFor(c):null; }
/* άλλη ώρα σε έξοδο: 20″ αφού σταματήσεις γυρίζει μόνο του στο τώρα, με ορατή αντίστροφη μέτρηση */
function backTick(){ if(!inTrip()||!bkEl){ bkEnd=0; return; } var W=Wt(), now=true, pl=false, c=null; try{ now=W.atNow(); pl=W.playing(); c=W.cur(); }catch(e){} if(now){ bkEnd=0; bkMs=null; if(!bkEl.hidden){ bkEl.hidden=true; fitKey=''; } return; } if(pl||drag||!bkEnd||!c||bkMs!==c.ms){ bkEnd=Date.now()+20000; bkMs=c?c.ms:null; }
  var s=Math.max(0,Math.ceil((bkEnd-Date.now())/1000)); bkEl.hidden=false; bkEl.textContent=(window.innerWidth<350?T('τώρα ','now '):window.innerWidth<400?T('τώρα σε ','now in '):T('στο τώρα σε ','back to now in '))+s+'″'; bkEl.setAttribute('aria-hidden','true'); if(s<=0){ bkEnd=0; try{ W.now(); }catch(e){} sync(); } }
function pad(n){ return (n<10?'0':'')+n; }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function num(x,d){ return B.num?B.num(x,d):(EN?x.toFixed(d):x.toFixed(d).replace('.',',')); }
function mk(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function dayStart(ms){ var d=new Date(ms); d.setHours(0,0,0,0); return d.getTime(); }
function hourOf(t0,h){ var d=new Date(t0); d.setHours(h,0,0,0); return Math.floor(d.getTime()/HR)*HR; } /* οι ώρες της σειράς είναι ακέραιες ώρες UTC· σε ζώνες με μισάωρο (Ινδία) παίρνουμε την ώρα UTC που περιέχει την τοπική */
function n0(){ return Math.floor(Date.now()/HR)*HR; }
function wtxt(kn){ var X=Wt()&&Wt().fmt; return X?X.wind(kn):Math.round(kn)+' kn'; }
function vtxt(m){ var X=Wt()&&Wt().fmt; return X?X.wave(m):num(m,1)+' m'; }
function htxt(ms,long){ var X=Wt()&&Wt().fmt; if(X) return X.hour(ms,long); var d=new Date(ms); return pad(d.getHours())+':00'; }
/* κρίση της ώρας i: ίδια με την ετικέτα του σταυρού (το πλέγμα της Βροχής μπορεί να ανεβάσει ένα «✓» σε «!») */
function lvAt(s,i){ if(s.land) return {lv:-1,k:'',n:!!(s.night&&s.night[i])}; /* m-map-wxcard-d: σταυρός στη στεριά → καμία κρίση */ var cz={k:'',lv:-1}; try{ cz=Wt().cause(s,i); }catch(e){} var ag=!!(s.aged&&s.aged[i]), lv=Wt().lvOf?Wt().lvOf(s,i,cz):s.lv[i]>=0?Math.max(s.lv[i],cz.lv):s.lv[i]; if((s.unk||s.edge)&&(lv===0||cz.k==='night')) lv=-1; /* m-depth-land: φεύγει το «✓», τα «!» και «✕» μένουν */ try{ if((lv===0||cz.k==='night')&&Wt().sdUnk&&Wt().sdUnk(s,s.ms[i])) lv=-1; }catch(e){} /* m-map-storm-edge */ return {lv:lv,k:lv<0||cz.lv!==lv?'':cz.k,n:!!(s.night&&s.night[i]),a:ag&&lv<0}; } /* η αιτία γράφεται μόνο όταν είναι του ίδιου βαθμού με την κρίση */
var SDAY={}; /* τοπικές μέρες με καταιγίδα (από το model)· καμία ώρα τους δεν γράφει σκέτο «✓» */
function lvAdj(s,i){ var q=lvAt(s,i); if((q.lv===0||q.a)&&SDAY[dayStart(s.ms[i])]) return {lv:1,k:'sday',n:q.n}; return q; }
/* ---------- 7 μέρες (καθαρή συνάρτηση, για τα tests) ----------
   s = {ms[]} · now = αρχή της τρέχουσας ώρας · at(i) → {lv,k} · unc(ms) → {ind} · sd(ms) → μέρα με πιθανή καταιγίδα (μέρες 5–7).
   Κάθε μέρα: segs[3] (2 / 1 / 0 · −1 χωρίς συμπέρασμα · −2 πέρασε), lv της μέρας (χειρότερη ώρα 07–17 που δεν πέρασε), k = αιτία της πρώτης τέτοιας ώρας,
   at = η ώρα που αρχίζει (null όταν είναι έτσι από την πρώτη ώρα που απομένει), hms = το ms της. */
function model(s,now,at,unc,sd){ var out=[], d0=dayStart(now), idx={}; s.ms.forEach(function(m,i){ idx[m]=i; });
  for(var k=0;k<7;k++){ var dd=new Date(d0); dd.setDate(dd.getDate()+k); var t0=dd.getTime(), o={ms:t0,segs:[],lv:-1,k:'',at:null,hms:null,first:null,past:true,ind:false,sd:false,gap:false,storm:false,sms:null};
    for(var g=0;g<SEG.length;g++){ var best=-2, any=false, sg=false; for(var h=SEG[g][0];h<SEG[g][1];h++){ var m=hourOf(t0,h); if(m<now) continue; var i=idx[m], q=i==null?{lv:-1,k:''}:at(i); if(q.k==='night') continue; /* ώρα νύχτας μέσα στο 07–17 (χειμώνας, βόρεια) με καιρό μέσα στα όρια: ούτε βάφει τη μέρα «!» ούτε της δίνει «✓» */ any=true; if(q.lv>best) best=q.lv;
        if(q.lv<0){ o.gap=true; sg=true; } else { if(o.first==null) o.first=h; if(q.lv>o.lv){ o.lv=q.lv; o.k=q.k; o.at=h; o.hms=m; } if(q.lv===2&&q.k==='storm'){ o.storm=true; if(o.sms==null) o.sms=m; } } }
      o.segs.push(any?(best<0||(sg&&best===0)?-1:best):-2); /* τμήμα με ώρα χωρίς συμπέρασμα δεν γίνεται πράσινο */ if(any) o.past=false; }
    /* καταιγίδα σε ΟΠΟΙΑ ώρα της μέρας που απομένει (και νύχτα) βάφει τη μέρα: «καταιγίδα = πάντα ✕», και η ώρα της δεν προβλέπεται με ακρίβεια */
    if(!o.storm){ for(var e=0;e<ALLH.length;e++){ var me=hourOf(t0,ALLH[e]); if(me<now) continue; var ie=idx[me], qe=ie==null?null:at(ie); if(qe&&qe.lv===2&&qe.k==='storm'){ o.storm=true; o.sms=me; o.past=false; if(o.lv<2){ o.lv=2; o.k='storm'; o.at=ALLH[e]; o.hms=me; } break; } } }
    /* σήμερα: καταιγίδα στις 3 ώρες που μόλις πέρασαν δεν «σβήνει» */
    if(k===0&&!o.storm){ for(var b3=1;b3<=3;b3++){ var ib=idx[now-b3*HR], qb=ib==null?null:at(ib); if(qb&&qb.lv===2&&qb.k==='storm'){ o.storm=true; if(o.lv<1&&!o.past){ o.lv=1; } break; } } }
    if(o.storm){ o.k='storm'; if(o.sms!=null&&new Date(o.sms).getHours()>=7) for(var e2=0;e2<7;e2++){ var m5=hourOf(t0,e2), i5=m5<now?null:idx[m5], q5=i5==null?null:at(i5); if(q5&&q5.lv===2&&q5.k==='storm'){ o.sms=m5; break; } } if(o.sms!=null) o.hms=o.sms; o.at=null; } /* sms = η ΠΡΩΤΗ ώρα καταιγίδας της μέρας (και 05–07): εκεί ανοίγει το άγγιγμα */ /* ισόβαθμο «✕» από κύμα νωρίτερα δεν κρύβει την καταιγίδα */
    if(o.storm) o.segs=o.segs.map(function(v){ return v===0?1:v; }); /* μέρα με καταιγίδα: κανένα πράσινο τμήμα (η ώρα της δεν προβλέπεται με ακρίβεια) */
    if(o.lv===0&&o.gap) o.lv=-1;
    /* ώρα με ΦΩΣ έξω από το 07–17 (χαράματα, απόγευμα καλοκαιριού) εκτός ορίων: η μέρα δεν γράφει «✓» αλλά «! 18» */
    if(o.lv===0||(o.past&&!o.storm)){ for(var e3=0;e3<EXT.length;e3++){ var m3=hourOf(t0,EXT[e3]); if(m3<now) continue; var i3=idx[m3], q3=i3==null?null:at(i3); if(q3&&q3.lv===2&&!q3.n){ o.lv=1; o.k='ext'; o.at=EXT[e3]; o.hms=m3; o.first=null; o.past=false; break; } } } /* «✓» μόνο όταν ΟΛΕΣ οι ώρες που απομένουν έχουν συμπέρασμα· μια προειδοποίηση μένει και με κενά */
    if(o.lv<=0||o.at===o.first) o.at=null;
    var mid=hourOf(t0,12); try{ o.ind=!!unc(mid).ind; }catch(x){} try{ o.sd=!!sd(mid); }catch(x){}
    if(o.ind) o.at=null; /* μέρες 5–7: η ακριβής ώρα θα ήταν ψεύτικη ακρίβεια */
    out.push(o); }
  return out; }
/* σύμβολο μέρας: {t, h (ώρα που αρχίζει ή null), c} */
function daySym(d){ if(d.past) return {t:'–',h:null,c:'past'}; if(d.lv<0) return {t:'?',h:null,c:'na'};
  if(d.lv===2) return d.k==='storm'?{t:'✕'+BOLT,h:null,c:'bad'}:{t:'✕',h:d.at,c:'bad'}; /* καταιγίδα: πάντα «✕⚡», χωρίς ώρα (δεν χωρά και δεν είναι ακριβής)· η ώρα φαίνεται στη μπάρα και με το άγγιγμα */
  if(d.lv===1) return {t:d.storm||d.k==='cap'||d.sd?BOLT+'?':'!',h:d.storm?null:d.at,c:'warn'};
  return {t:d.sd?BOLT+'?':d.ind?'✓?':'✓',h:null,c:d.sd?'warn':d.ind?'okind':'ok'}; } /* «✓?» σε ουδέτερο χρώμα, όχι πράσινο */
var BSVG='<svg class="wcbolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>';
function symHtml(sy){ return esc(sy.t).split(BOLT).join(BSVG)+(sy.h!=null?' '+sy.h:''); } /* «! 16» = χαλάει στις 16:00 (το εξηγεί η γραμμή πάνω από τις μέρες) */
function daySay(d,old){ var nm=''; try{ nm=new Date(d.ms).toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric'}); }catch(e){ nm=htxt(d.ms+12*HR,false); }
  var a=d.past?T('οι ώρες της μέρας πέρασαν','daytime hours have passed'):d.lv<0||(old&&d.lv===0)?(old?T('παλιά δεδομένα, χωρίς συμπέρασμα','old data, no verdict'):T('χωρίς συμπέρασμα','no verdict')):d.lv===2?(d.k==='storm'?T('καταιγίδα','thunderstorm'):T('εκτός ορίων','over your limits')):d.lv===1?(d.k==='cap'||d.sd?T('πιθανή καταιγίδα','thunderstorm possible'):T('κοντά στα όριά σου','close to your limits')):d.sd?T('πιθανή καταιγίδα','thunderstorm possible'):T('μέσα στα όριά σου','within your limits');
  return nm+': '+a+(d.at!=null?T(' από τις ',' from ')+pad(d.at)+':00':'')+(d.ind?T(', ενδεικτικό',', indicative'):'')+T(' (ώρες 07 με 17)',' (hours 07 to 17)'); }
/* ---------- συμπέρασμα της ώρας (καθαρή συνάρτηση) ----------
   o = {past,lv,k,w,g,h,tp,L:{wind,gust,wave},until,ok,why} → {cls,txt}. Κανόνας Dinos: «Ριπές 6 · όριο 7» (όχι «6/7»). */
function verdict(o){ if(o.past) return {cls:'past',txt:T('Ώρα που πέρασε · χωρίς κρίση','Past hour · no verdict')};
  if(o.lv<0) return {cls:'na',txt:'? '+T('Δεν φτάνουν τα δεδομένα για συμπέρασμα','Not enough data for a verdict')};
  if(o.lv===0) return {cls:'ok',txt:o.ok||'✓ '+T('Μέσα στα όριά σου','Within your limits')};
  var iq=o.ind?T(' · ενδεικτικό',' · indicative'):'', u=o.until==='night'?(o.lv===1?T(' · ως το σκοτάδι',' · until dark'):''):o.until?T(' · πρόγνωση: μέσα στα όρια από ',' · forecast: within limits from ')+o.until:'', bad=o.lv===2; u+=iq; var cls=bad?'bad':'warn', sym=bad?'✕ ':'! ';
  function pair(lab,v,l,f){ var a=f(v), b=f(l); return sym+lab+a+(a===b?(bad?T(' · λίγο πάνω από το όριό σου',' · just over your limit'):T(' · στο όριό σου',' · at your limit')):T(' · όριο ',' · limit ')+b)+u; }
  switch(o.k){
    case 'storm': return {cls:'bad',txt:'✕ '+BOLT+' '+T('Καταιγίδα · η ώρα μπορεί να αλλάξει','Thunderstorm · timing may change')}; /* ποτέ «ως»: η ώρα μιας καταιγίδας δεν προβλέπεται με ακρίβεια ώρας */
    case 'wave': return {cls:cls,txt:pair(T('Κύμα ','Waves '),o.h,o.L.wave,vtxt)};
    case 'wind': return {cls:cls,txt:pair(T('Άνεμος ','Wind '),o.w,o.L.wind,wtxt)};
    case 'gust': return {cls:cls,txt:pair(T('Ριπές ','Gusts '),o.g,o.L.gust,wtxt)};
    case 'steep': return {cls:'warn',txt:'! '+T('Κοντό απότομο κύμα ','Short steep sea ')+vtxt(o.h)+' · '+Math.round(o.tp)+' s'+u};
    case 'cap': return {cls:'warn',txt:'! '+BOLT+' '+T('Πιθανή καταιγίδα · ώρα αβέβαιη','Thunderstorm possible · timing uncertain')+iq};
    case 'sday': return {cls:'warn',txt:'! '+BOLT+' '+T('Καταιγίδα αυτή τη μέρα · η ώρα μπορεί να αλλάξει','Thunderstorm on this day · timing may change')};
    case 'obs': return {cls:'warn',txt:o.why||'! '+T('Σταθμός κοντά μετρά πάνω από το όριό σου','A nearby station measures over your limit')};
    case 'night': return {cls:'night',txt:'☾ '+T('Νύχτα · μέσα στα όρια','Night · within your limits')+(o.later||'')+iq}; }
  return {cls:cls,txt:(o.why||sym+T('Προσοχή','Caution'))+iq}; }
/* ---------- «✓ … ως …» για την κάτω κάρτα (καθαρές συναρτήσεις) ----------
   Β10: λέει ΓΙΑΤΙ σταματά. Μόνο νύχτα → «ως το σκοτάδι (17:00)» (και «· μετά κύμα» αν ο καιρός χαλάει ως 3 ώρες μετά)· καιρός → «ως Σάβ 17:00 · μετά κύμα»· κενό → «μετά χωρίς δεδομένα».
   Το okUntil του wxtop.js (πάνω κάρτα) μένει όπως είναι. at(j) → {lv,k,n} · ind(ms) → μέρα 5–7 · hl(ms,long) → ώρα */
function why1(q){ if(!q||q.lv<0) return T('χωρίς δεδομένα','no data'); switch(q.k){ case 'storm': case 'sday': return T('καταιγίδα','thunderstorm'); case 'cap': return T('πιθανή καταιγίδα','possible thunderstorm'); case 'wave': return T('κύμα','waves'); case 'wind': return T('άνεμος','wind'); case 'gust': return T('ριπές','gusts'); case 'steep': return T('κοντό κύμα','short steep sea'); case 'miss': return T('ελλιπή δεδομένα','incomplete data'); case 'obs': return T('σταθμός πάνω από το όριο','station over your limit'); } return ''; }
function okLine(s,i,at,ind,hl){ var n=s.ms.length, j=i, last=i; while(j+1<n&&s.ms[j+1]-s.ms[j]===HR&&at(j+1).lv===0) j++; last=j; var q=j+1<n&&s.ms[j+1]-s.ms[j]===HR?at(j+1):null, e=s.ms[last]+HR;
  var a='✓ '+(s.h&&s.h[i]==null?T('Άνεμος και ριπές μέσα στα όριά σου','Wind and gusts within your limits'):T('Μέσα στα όριά σου','Within your limits')), iq=ind(s.ms[last])||ind(s.ms[i])?T(' · ενδεικτικό',' · indicative'):'';
  if(!q) return a+T(' ως ',' until ')+hl(e,true)+T(' · μετά χωρίς δεδομένα',' · then no data')+iq;
  var w=null; for(var m=j+1;m<n&&m<=j+4;m++){ var r=at(m); if(r.k==='night') continue; if(r.k==='storm'){ w=r; break; } if(!w&&r.lv!==0) w=r; } var wt=w?why1(w):''; /* η καταιγίδα πρώτη */
  if(q.k==='night') return a+T(' ως το σκοτάδι (',' until dark (')+(new Date(e).getDate()!==new Date(s.ms[i]).getDate()?hl(e,true):pad(new Date(e).getHours())+':'+pad(new Date(e).getMinutes()))+')'+(wt?T(' · μετά ',' · then ')+wt:'')+iq;
  return a+T(' ως ',' until ')+hl(e,true)+(wt?T(' · μετά ',' · then ')+wt:'')+iq; }
/* Β11: νύχτα μέσα στα όρια, αλλά αργότερα την ΙΔΙΑ μέρα χαλάει: «· ! από 08 · ✕ από 12»· μέρες 5–7 και καταιγίδα «αργότερα», ποτέ ώρα */
function later(s,i,at,ind){ var d=new Date(s.ms[i]).getDate(), w=null, b=null, gap=false; for(var j=i+1;j<s.ms.length&&new Date(s.ms[j]).getDate()===d;j++){ var q=at(j); if(q.k==='storm') return ' · ✕ '+BOLT+'\u00a0'+T('αργότερα','later'); if(q.lv<0) gap=true; if(q.k==='night'||q.k==='sday'||q.lv<1) continue; if(q.lv===1&&w==null) w=j; if(q.lv===2&&b==null) b=j; }
  function t(k){ var x=new Date(s.ms[k]), mm=x.getMinutes(); return '\u00a0'+(ind(s.ms[k])?T('αργότερα','later'):T('από','from')+'\u00a0'+pad(x.getHours())+(mm?':'+pad(mm):'')); } /* η βεβαιότητα κρίνεται στην ώρα που γράφεται, όχι στην επιλεγμένη */
  return (w!=null&&(b==null||w<b)&&!(b!=null&&ind(s.ms[w]))?' · !'+t(w):'')+(b!=null?' · ✕'+t(b):'')+(gap&&b==null?T(' · αργότερα χωρίς δεδομένα',' · later no data'):''); }
/* m-coast-num: από ποια ώρα της ΙΔΙΑΣ μέρας η εκτίμησή μας περνά το όριο. Αν πιο πριν χαλάει κάτι άλλο (άνεμος, καταιγίδα, κενό· το σκοτάδι μόνο του όχι) → null: μένει το κείμενο του okLine, που λέει εκείνο */
function ownFrom(s,i,at,over){ for(var j=i+1;j<s.ms.length&&s.ms[j]-s.ms[j-1]===HR&&dayStart(s.ms[j])===dayStart(s.ms[i]);j++){ var q=at(j); if(q.lv!==0&&q.k!=='night') return null; if(over(j)) return j; } return null; }
/* από πότε η πρόγνωση είναι ξανά μέσα στα όρια («· ✓ από Σάβ 16:00»): η πρώτη επόμενη ώρα με «✓». Αν ως το τέλος δεν υπάρχει, ή μεσολαβεί ώρα χωρίς συμπέρασμα, δεν γράφεται */
function untilMs(s,i,at){ at=at||function(j){ return lvAt(s,j); }; var lv0=at(i).lv; if(at(i).n||at(i).k==='obs') return null; /* νύχτα: «ως το σκοτάδι» δεν έχει νόημα */ for(var j=i+1;j<s.ms.length&&j<=i+18;j++){ var q=at(j); if(q.lv<0||q.lv>lv0||q.k==='storm'||q.k==='sday') return null; /* χειροτερεύει, καταιγίδα ή κενό πιο μπροστά: καμία υπόσχεση */ if(q.n) return 'night';
    if(q.lv===0){ var run=true; for(var n=1;n<3;n++){ var q2=j+n<s.ms.length?at(j+n):null; if(!q2||q2.lv!==0||q2.n||s.ms[j+n]-s.ms[j]!==n*HR){ run=false; break; } } if(run) return s.ms[j]; } } return null; }
/* ΤΡΕΙΣ συνεχόμενες ώρες μέρας «✓» (μία πράσινη ώρα ανάμεσα σε κόκκινες δεν μετρά)· 'night' = κρατά ως το σκοτάδι χωρίς να χειροτερεύει· ψάχνει ως 18 ώρες μπροστά */
/* πόσο κοντά στο όριο είναι η ώρα (1 = στο όριο): για το ύψος της μπάρας */
function ratio(w,g,h,L){ var r=0; if(w!=null&&L.wind>0) r=Math.max(r,w/L.wind); if(g!=null&&L.gust>0) r=Math.max(r,g/L.gust); if(h!=null&&L.wave>0) r=Math.max(r,h/L.wave); return r; }
/* ---------- DOM ---------- */
function svg(p){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>'; }
function build(){
  el=mk('div','wxcard'); el.hidden=true; el.setAttribute('role','region'); el.setAttribute('aria-label',T('Καιρός 7 ημερών στον σταυρό','7-day weather at the crosshair'));
  hand=mk('button','wchand'); hand.type='button'; hand.innerHTML=svg('M6 15l6-6 6 6'); hand.addEventListener('click',function(){ setOpen(!open); }); ptB=mk('button','wcpt'); ptB.type='button'; ptB.hidden=true; ptB.addEventListener('click',function(){ try{ Wt().stop(); }catch(e){} try{ B.pointHere(); }catch(e){} }); winL=mk('span','wcwin',T('Μέρες 07–17 · «! 16» = χαλάει στις 16:00','Days 07–17 · “! 16” = turns at 16:00')); winL.setAttribute('aria-hidden','true');
  tb.loc=tool('loc',T('Η θέση μου','My position'),'M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22');
  tb.lay=tool('lay',T('Στρώματα και εργαλεία','Layers and tools'),'M12 3 2 8l10 5 10-5-10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5'); tb.bell=tool('bell',T('Ειδοποιήσεις','Notifications'),'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0'); tb.bell.append(mk('u','wctu'));
  srcB=mk('div','wcsrc'); srcB.hidden=true; srcB.setAttribute('role','group'); srcB.setAttribute('aria-label',T('Ο καιρός είναι για','Weather is for')); [['me',T('Η θέση σου',window.innerWidth<350?'Position':'Your position')],['x',T('Σταυρός','Crosshair')]].forEach(function(a){ var b=mk('button','',a[1]); b.type='button'; b.dataset.k=a[0]; b.addEventListener('click',function(){ srcK=a[0]; rowKey=openKey=fitKey=''; bkEnd=Date.now()+20000; sync(); }); srcB.append(b); }); bkEl=mk('span','wcback'); bkEl.hidden=true; setInterval(backTick,500);
  openEl=mk('div','wcopen'); openEl.hidden=true;
  var hd=mk('div','wchd'); hdL=mk('span','wchl'); infoB=mk('button','wcinfo','ⓘ'); infoB.type='button'; infoB.setAttribute('aria-label',T('Τι δείχνει η κάρτα και από πού είναι τα δεδομένα','What the card shows and where the data comes from'));
  infoB.addEventListener('click',function(){ try{ Wt().info(); }catch(e){} }); staleEl=mk('span','wcstale'); staleEl.hidden=true; hd.append(hdL,staleEl,infoB); /* m-map-wxcard-c Β3: τα όρια είναι κάτω από κάθε αριθμό */
  ver=mk('button','wcver'); ver.type='button'; ver.addEventListener('click',function(){ try{ Wt().limSheet(); }catch(e){} });
  nums=mk('div','wcnums'); hxEl=mk('div','wchx'); hxEl.hidden=true; hxEl._k=''; hxEl.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.wcask')&&B.waveTell) B.waveTell.mapAsk(); }); /* m-wave-tell */
  zone=mk('div','wczone'); zone.tabIndex=0; zone.setAttribute('role','slider'); zone.setAttribute('aria-label',T('Ώρα πρόγνωσης στον χάρτη','Forecast hour on the map')); zone.setAttribute('aria-valuemin','0');
  cv=mk('canvas','wccv'); cv.setAttribute('aria-hidden','true'); zone.append(cv,mk('i','wcptr'));
  scaleEl=mk('div','wcscale'); scaleEl.setAttribute('data-l',T('Χρώμα χάρτη','Map colour'));
  var cr=mk('a','wccred','Weather data by Open-Meteo.com'); cr.href='https://open-meteo.com/'; cr.target='_blank'; cr.rel='noopener'; cr.addEventListener('click',function(e){ if(window.AKN&&window.AKN.openExternal){ e.preventDefault(); try{ window.AKN.openExternal('https://open-meteo.com/'); }catch(x){} } }); /* ανοιχτή κάρτα: η γραμμή πηγής του χάρτη κρύβεται (θα έπεφτε πάνω στο βάθος του σταυρού) και η αναφορά μπαίνει εδώ */
  footEl=mk('div','wcfoot'); footEl.append(scaleEl,cr); openEl.append(hd,ver,nums,hxEl,zone,footEl);
  var row=mk('div','wcrow');
  pb=mk('button','wcplay'); pb.type='button'; pb.addEventListener('click',function(){ tapK=-1; pend=null; try{ Wt().play(); }catch(e){} sync(); setTimeout(sync,80); });
  daysEl=mk('div','wcdays'); daysEl.setAttribute('role','group'); daysEl.setAttribute('aria-label',T('Μέρες · άγγιξε μια μέρα για λεπτομέρειες','Days · tap a day for details'));
  for(var k=0;k<7;k++){ (function(k){ var b=mk('button','wcday'); b.type='button'; b.addEventListener('click',function(){ dayTap(k); }); dayB.push(b); daysEl.append(b); })(k); }
  nowB=mk('button','wcnow'); nowB.type='button'; nowB.addEventListener('click',function(){ tapK=-1; pend=null; try{ Wt().now(); }catch(e){} sync(); });
  row.append(pb,daysEl,nowB); var top=mk('div','wctop'); top.append(srcB,ptB,winL,bkEl,tb.loc,tb.lay,tb.bell,hand); gapC=mk('div','wcgap'); gapC.hidden=true; gapC.append(mk('span')); gapC.firstChild.setAttribute('role','status'); var gs=mk('i','wcgs'); gs.setAttribute('aria-hidden','true'); gapC.append(gs); gapCB=mk('button','wtgapb',T('Ξανά','Retry')); gapCB.type='button'; gapCB.setAttribute('aria-label',T('Ξαναφόρτωσε την πρόγνωση βροχής και καταιγίδας','Reload the rain and storm forecast')); gapCB.addEventListener('click',function(){ try{ B.rfcRetry(); }catch(e){} }); gapC.append(gapCB); el.append(top,gapC,openEl,row); document.body.append(el);
  touch(); tzFit(); setTimeout(tzFit,1500);
  try{ new ResizeObserver(function(){ hVar(); if(open) drawStrip(); }).observe(el); }catch(e){} }
/* μεγάλα γράμματα του κινητού (Android text zoom): πάνω από 130% οι πυκνές ενδείξεις της κάρτας και το «MOB» κρατιούνται στο 130%, για να μη πέφτουν η μία πάνω στην άλλη· οι κρίσεις και οι ώρες μεγαλώνουν κανονικά */
var tzP=null; function tzFit(){ try{ if(!tzP){ tzP=mk('span','tzprobe','M'); tzP.setAttribute('aria-hidden','true'); document.body.append(tzP); } var z=tzP.offsetHeight/100, k=z>1.31?z/1.3:1, H=document.documentElement; H.classList.toggle('tzbig',k>1); H.style.setProperty('--tzk',k.toFixed(3)); }catch(e){} }
window.addEventListener('resize',tzFit); document.addEventListener('visibilitychange',function(){ if(!document.hidden) setTimeout(tzFit,300); });
function hVar(){ var h=on&&el&&!el.hidden?Math.round(el.getBoundingClientRect().height):0; if(h===lastH) return; lastH=h; document.documentElement.style.setProperty('--wxcardh',h+'px'); try{ if(B.colPos){ B.colPos(); if(inTrip()){ clearTimeout(hVar.t); hVar.t=setTimeout(function(){ B.colPos(); hVar.t=setTimeout(function(){ B.colPos(); },500); },320); } } }catch(e){} try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} } /* σε έξοδο ξανά, αφού το ψάρι σταματήσει να κινείται */
/* Β (κουμπιά): με ανοιχτή κάρτα η στήλη του χάρτη κρύβεται· τα τρία καλούν τα ΙΔΙΑ κουμπιά (B.mapTool, map-view.js) */
function tool(k,lab,p){ var b=mk('button','wctb wct-'+k); b.type='button'; b.hidden=true; b.setAttribute('aria-label',lab); b.innerHTML=svg(p); b.addEventListener('click',function(){ try{ Wt().stop(); }catch(e){} try{ if(B.mapTool&&B.mapTool[k]) B.mapTool[k](); }catch(e){} sync(); }); return b; }
function unread(){ if(!on||location.hash==='#inbox') return; /* μόνο με ορατή κάρτα: το inboxUnread ξαναφορτώνει το ιστορικό και, όσο άνοιγε η σελίδα Ειδοποιήσεις, άφηνε τη λίστα της άδεια (έπιανε και με κλειστή ρύθμιση) */ try{ if(B.inboxUnread) B.inboxUnread().then(function(n){ n=+n||0; if(n===un) return; un=n; sync(); },function(){}); }catch(e){} }
function toolsPaint(){ var o=open; if(!inTrip()&&(ptB.hidden===o||winL.hidden!==o)){ ptB.hidden=!o; winL.hidden=o; } if(o&&!inTrip()){ var dp=''; try{ dp=B.wxPill.depth(); }catch(e){} var pc=!!(B.ptOpen&&B.ptOpen()), dk=dp+(pc?'|p':''); if(ptB._d!==dk){ ptB._d=dk; var nm=dp.replace(/^(βάθος|depth) /,''); ptB.innerHTML=pc?'<b>'+T('Κέντρο<i> χάρτη</i>','<i>Map </i>centre')+'</b>'+(nm?'<span>'+esc(nm)+'</span>':'')+'<em aria-hidden="true">›</em>':'<b>'+T('Σημείο','Point')+'</b>'+(dp?'<span><i>'+(dp!==nm?T('βάθος','depth')+' ':'')+'</i>'+esc(nm)+'</span>':'')+'<em aria-hidden="true">›</em>'; ptB.setAttribute('aria-label',T('Ενέργειες για το σημείο στον σταυρό','Actions for the point at the crosshair')+(dp?', '+(dp!==nm?T('βάθος χάρτη περίπου ','chart depth about '):'')+nm.replace('≈ ',''):'')); fitKey=''; } } var tr=inTrip(); if(srcB.hidden===tr) srcB.hidden=!tr; if(tr){ ptB.hidden=true; winL.hidden=true; [].forEach.call(srcB.children,function(b){ var p=String(b.dataset.k===srcK); if(b.getAttribute('aria-pressed')!==p) b.setAttribute('aria-pressed',p); }); } if(tb.loc.hidden===(o&&!tr)) tb.loc.hidden=!(o&&!tr); if(tb.lay.hidden===(o||tr)) tb.lay.hidden=!(o||tr); var sh=o&&un>0&&!(tr&&bkEl&&!bkEl.hidden); if(tb.bell.hidden===sh) tb.bell.hidden=!sh; if(sh&&tb.bell._n!==un){ tb.bell._n=un; tb.bell.lastChild.textContent=un>9?'9+':String(un); tb.bell.setAttribute('aria-label',T('Ειδοποιήσεις, ','Notifications, ')+un+(un===1?T(' αδιάβαστη',' unread'):T(' αδιάβαστες',' unread'))); } }
/* η κάρτα δεν σκεπάζει ποτέ την ετικέτα βάθους: αν το πάνω άκρο της φτάνει εκεί, χαμηλώνει πρώτα η ταινία, μετά φεύγει η κλίμακα, στο τέλος η ταινία. Όσο σέρνεις μόνο μικραίνει, για να μην αναπηδά */
function fitK(){ return [ver.textContent.length,nums.textContent,ptB.textContent,ver.offsetHeight,window.innerWidth,window.innerHeight,staleEl.hidden,Math.round(el.offsetHeight),B.crossXY?Math.round(B.crossXY.y):0].join('|'); }
function fitH(){ if(!open||!el||el.hidden) return; var k=fitK(); if(k===fitKey) return; if(!drag) el.classList.remove('f1','f2','f3');
  if(footEl){ footEl.classList.remove('nk'); if(footEl.scrollWidth>footEl.clientWidth+1||scaleEl.scrollWidth>scaleEl.clientWidth+1) footEl.classList.add('nk'); }
  staleEl.classList.remove('sh'); if(!staleEl.hidden&&hdL.scrollWidth>hdL.clientWidth+1) staleEl.classList.add('sh');
  nums.classList.remove('na'); if([].some.call(nums.children,function(e){ return e.scrollWidth>e.clientWidth+1; })) nums.classList.add('na'); /* μεγάλα γράμματα: φεύγουν τα βέλη, ποτέ ο αριθμός */
  ptB.classList.remove('sh'); if(ptB.lastElementChild&&ptB.lastElementChild.getBoundingClientRect().right>ptB.getBoundingClientRect().right-4) ptB.classList.add('sh'); /* στενά: φεύγει η λέξη «βάθος», όχι ο αριθμός */
  var y=null; try{ var m=window.AlkyonCore.map().getContainer(), o=B.crossXY; m=m.parentNode&&m.parentNode.classList.contains('mapbox')?m.parentNode:m; y=m.getBoundingClientRect().top+o.y+26; }catch(e){} /* ο ίδιος ο σταυρός δεν σκεπάζεται ποτέ */
  if(y!=null) ['f1','f2'].forEach(function(c){ if(el.getBoundingClientRect().top<y) el.classList.add(c); }); fitKey=fitK(); }
function setOpen(v){ v=!!v; if(!v) tapK=-1; if(v===open) return; open=v; openKey=''; if(el){ el.classList.toggle('open',open); openEl.hidden=!open; } document.body.classList.toggle('wxcardopen',open&&on); paint(); hVar(); }
/* άγγιγμα σε μέρα: ανοίγει την κάρτα στη μέρα αυτή· ξανά στην ίδια μέρα → μαζεύει. Πάει στην ώρα που αρχίζει να χαλάει· αλλιώς σήμερα = τώρα, άλλη μέρα = 10:00 */
function dayTap(k){ var d=D[k], W=Wt(); if(!d||!W) return; var c=W.cur&&W.cur(), sel=!!(c&&dayStart(c.ms)===d.ms);
  if(open&&(sel||tapK===k)){ tapK=-1; setOpen(false); return; } tapK=-1; /* tapK: μέρα πέρα από το τέλος των δεδομένων δεν γίνεται «επιλεγμένη»· το δεύτερο άγγιγμα πρέπει πάλι να μαζεύει */
  pend=null; if(!sel){ try{ if(d.storm&&d.sms!=null) W.to(d.sms); else if(d.hms!=null&&d.lv>0&&(k>0||d.at!=null)) W.to(d.hms); else if(k===0) W.now(); else W.to(hourOf(d.ms,10)); }catch(e){} }
  try{ var c2=W.cur(); if(!c2||dayStart(c2.ms)!==d.ms) tapK=k; }catch(e){} /* η μέρα δεν έγινε «επιλεγμένη» (πέρα από το τέλος των δεδομένων): το επόμενο άγγιγμά της μαζεύει */
  setOpen(true); sync(); }
/* ---------- ζωγραφική ---------- */
/* η ώρα κρατιέται όταν η κάρτα φεύγει για λίγο (έκλεισε το τελευταίο στρώμα, άνοιξαν οι Ειδοποιήσεις) και ξαναμπαίνει στην επιστροφή. Όχι μετά από έξοδο, όχι ώρα που πέρασε */
function keepBack(){ pend=keepMs!=null&&keepMs>=n0()&&Date.now()-keepT<1800000?keepMs:null; pendT=0; pendN=0; } /* ως 30′ */
function check(){ var W=Wt(), want=enabled()&&eligible()&&!!(W&&W.active&&W.active()); if(want){ try{ want=W.axis().wh.length>0||W.quiet().wait; }catch(e){ want=false; } } /* m-wxcard-rain: με μόνο Βροχή / Σύννεφα ο άνεμος φορτώνει κρυφά (wxtop.js quiet)· η παλιά πάνω κάρτα μένει μόνο αν αποτύχει */ if(bc('ontrip')||bc('maptrip')) keepMs=pend=null; if(want===on) return on; on=want; if(on&&!el) build(); if(el) el.hidden=!on; document.body.classList.toggle('wxcardon',on); if(!on&&wasTrip){ wasTrip=false; if(el) el.classList.remove('intrip'); document.body.classList.remove('tripcard'); } if(on){ keepBack(); if(qSt().fell) pend=null; /* η παλιά κάρτα κράτησε την ώρα */ unread(); } else { rowKey=openKey=fitKey=''; drag=null; } document.body.classList.toggle('wxcardopen',on&&open); hVar(); try{ window.dispatchEvent(new Event('alkyon-wxcard')); }catch(e){}
  try{ if(W&&W.check) setTimeout(function(){ try{ B.wxTopPaint&&B.wxTopPaint(); }catch(e){} },30); }catch(e){} return on; }
function paint(){ raf=0; if(!check()) return; var W=Wt(), s=null, c=null, i=-1; var tr=inTrip(); if(tr!==wasTrip){ wasTrip=tr; srcK='me'; rowKey=openKey=fitKey=''; el.classList.toggle('intrip',tr); document.body.classList.toggle('tripcard',tr); if(tr&&open){ setOpen(false); return; } try{ if(tr&&!W.atNow()) W.now(); }catch(e){} try{ if(B.colPos) B.colPos(); }catch(e){} }
  try{ s=theS(W); c=W.cur(); i=W.idx(); }catch(e){ s=null; }
  var now=n0(), U=B.wxUnc;
  if(pend!=null&&s){ if(!pendT) pendT=Date.now(); /* το χρονόμετρο αρχίζει όταν υπάρχουν δεδομένα */ if(s.ms.indexOf(pend)<0||pendN>4||Date.now()-pendT>2500) pend=null; else if(!c||c.ms!==pend){ pendN++; try{ W.to(pend); c=W.cur(); i=W.idx(); }catch(e){} } }
  try{ if(pend==null&&s){ keepMs=W.atNow()||!c||c.obs?null:c.ms; keepT=Date.now(); } }catch(e){}
  D=s?model(s,now,function(j){ return lvAt(s,j); },function(ms){ return U&&U.at?U.at(ms,now):{ind:false}; },function(ms){ try{ return W.stormDay(s,ms); }catch(e){ return false; } }):[]; var Q=qSt(), bl=!s&&Q.wait; if(bl) D=blank(now);
  SDAY={}; D.forEach(function(d){ if(d.storm) SDAY[d.ms]=1; }); var sk=Object.keys(SDAY).join(','); if(sk!==sdKey){ sdKey=sk; try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} } /* ο σταυρός ρωτά το stormDay: ξαναζωγραφίζεται όταν αλλάζουν οι μέρες καταιγίδας */
  var staleR=isStale(W), wait=!staleR&&(bl||(D.some(function(d){ return !d.past&&d.lv<0; })&&waiting(s)));
  var selDay=c?dayStart(c.ms):-1, key=[EN?1:0,selDay,open?1:0,staleR?1:0,wait?1:0].concat(D.map(function(d){ return d.ms+':'+d.segs.join('')+d.lv+d.k+(d.at==null?'':d.at)+(d.ind?'i':'')+(d.sd?'s':'')+(d.storm?'t':''); })).join('|');
  if(key!==rowKey){ rowKey=key; for(var k=0;k<7;k++){ var b=dayB[k], d=D[k]; if(!d){ b.hidden=true; continue; } b.hidden=false; var sy=daySym(d), sel=d.ms===selDay; if(staleR&&sy.c==='ok'||staleR&&sy.c==='okind') sy={t:'?',h:null,c:'na'}; /* παλιά δεδομένα: κανένα «✓» */ var wd=wait&&!d.past&&d.lv<0; if(wd) sy={t:'…',h:null,c:'na'};
      b.className='wcday'+(sel?' sel':'')+(d.ind?' ind':''); b.setAttribute('aria-pressed',String(sel)); b.setAttribute('aria-expanded',String(sel&&open)); var od=staleR||!!(s&&s.aged&&s.aged.indexOf(1)>=0&&d.lv<0); b.setAttribute('aria-label',wd?daySay(d,false).replace(T('χωρίς συμπέρασμα','no verdict'),T('φορτώνει','loading')):daySay(d,od));
      b.innerHTML='<b>'+esc(htxt(d.ms+12*HR,false))+'</b><span class="wcs '+sy.c+'">'+symHtml(sy)+'</span><i class="wcbar">'+d.segs.map(function(v){ return '<u class="'+(v===2?'l2':v===1?'l1':v===0?(staleR?'lp':'l0'):v===-2?'lp':'ln')+'"></u>'; }).join('')+'</i>'; } }
  var pl=false, isNow=true; try{ pl=!!W.playing(); isNow=!!W.atNow(); }catch(e){}
  var pk=pl?'1':'0'; if(pb._k!==pk){ pb._k=pk; pb.innerHTML=pl?svg('M8 5v14M16 5v14'):svg('M8 5l11 7-11 7z'); pb.setAttribute('aria-label',pl?T('Παύση','Pause'):T('Αναπαραγωγή ωρών','Play the hours')); pb.setAttribute('aria-pressed',String(pl)); }
  pb.disabled=!s&&!(bl&&c);
  var nk=isNow||!c?'now':String(c.ms)+(c.obs?'o':''); if(nowB._k!==nk){ nowB._k=nk; if(isNow||!c){ nowB.className='wcnow dim'; nowB.textContent=T('Τώρα','Now'); nowB.setAttribute('aria-label',T('Ο χάρτης δείχνει την τρέχουσα ώρα','The map shows the current hour')); }
    else { var d2=new Date(c.ms); nowB.className='wcnow'; nowB.innerHTML='<b>'+esc(htxt(c.ms,false))+'</b><span>'+pad(d2.getHours())+':'+pad(d2.getMinutes())+'</span>'; nowB.setAttribute('aria-label',T('Ο χάρτης δείχνει ','The map shows ')+htxt(c.ms,true)+T(' · πάτα για επιστροφή στο τώρα',' · tap to go back to now')); } }
  hand.setAttribute('aria-expanded',String(open)); hand.setAttribute('aria-label',open?T('Μάζεμα της κάρτας καιρού','Collapse the weather card'):T('Άνοιγμα της κάρτας καιρού: τιμές και ώρες','Open the weather card: values and hours'));
  var gp=null, wx=null; try{ gp=W.gap(); wx=W.ext(); }catch(e){}
  if(Q.only&&s&&noWind(s)&&!waiting(s)) gp={t:T('Άνεμος: ','Wind: ')+(window.AlkyonWindErr==='offline'||navigator.onLine===false?T('χωρίς σύνδεση','no connection'):T('δεν φορτώθηκε','not loaded'))+(gp&&gp.t?' · '+gp.t:''),retry:!!(gp&&gp.retry),s:gp&&gp.s||''};
  if(!gp&&Q.only&&s&&wx&&!wx.obs&&wx.kind==='rain'&&wx.ptU&&!wx.th&&wx.v&&!waiting(s)) gp={t:T('Καταιγίδα άγνωστη εδώ','Storms unknown here'),retry:false,s:''}; /* η πρόγνωση σημείου δεν έχει κωδικό καιρού: το πλέγμα μόνο του δεν αρκεί για «χωρίς» */
  if(!(wx&&wx.norad)) noRadT=0; else { if(!noRadT) noRadT=Date.now(); if(!gp&&isNow&&Date.now()-noRadT>8000) gp={t:T('Ραντάρ: καμία πρόσφατη εικόνα','Radar: no recent image'),retry:false,s:''}; } /* 8″: ώσπου να έρθει η λίστα των εικόνων */
  var gt=gp?gp.t:''; if(gapC.firstChild.textContent!==gt) gapC.firstChild.textContent=gt; var gs=gapC.children[1], g2=gp&&gp.s||''; if(gs.textContent!==g2) gs.textContent=g2; gapCB.hidden=!(gp&&gp.retry); if(gapC.hidden===!!gp){ gapC.hidden=!gp; fitKey=''; } /* m-map-storm-edge: άγνωστη βροχή / καταιγίδα */
  toolsPaint(); if(!Q.only||open) winL.classList.remove('rn','r1','r2','r3','r4','r5'); if(open) paintOpen(W,s,c,i,now,bl);
  else if(Q.only){ var lg0=null; try{ lg0=W.oneLeg(); }catch(e){} var l0=wxLine(wx,!!(B.ptOpen&&B.ptOpen()),lg0), hw=(l0?'<span class="r0">'+l0+'</span>':'')+'<small>'+T('Μέρες 07–17: άνεμος, κύμα, καταιγίδα','Days 07–17: wind, waves, storm')+'</small>', kw='r'+window.innerWidth+hw;
    if(winL._k!==kw){ winL._k=kw; winL.classList.remove('sh'); winL.classList.add('rn'); winL.innerHTML=hw; winL.removeAttribute('aria-hidden'); if(l0) winFit(); } }
  else { var pc=!!(B.ptOpen&&B.ptOpen()), wk=bc('ndsea')?'s':'d'; if(winL._k!==wk+(pc?'p':'')){ winL._k=wk+(pc?'p':''); winL.classList.toggle('sh',wk==='s'); /* Κύμα ανοιχτό: η προειδοποίηση για την ακτή στη θέση της εξήγησης των ημερών, που μένει στο ⓘ (Dinos 26/12 02:01) */
    if(wk==='s'){ winL.innerHTML=SHI+'<span>'+(pc?'<b>'+T('Κέντρο χάρτη','Map centre')+'</b> · ':'')+shoreTx()+'</span>'; winL.removeAttribute('aria-hidden'); } else if(pc){ winL.textContent=T('Πρόγνωση στο κέντρο του χάρτη','Forecast at the map centre'); winL.removeAttribute('aria-hidden'); } else { winL.textContent=T('Μέρες 07–17 · «! 16» = χαλάει στις 16:00','Days 07–17 · “! 16” = turns at 16:00'); winL.setAttribute('aria-hidden','true'); } } } fitH(); hVar(); }
/* m-map-labels7: όσο έρχεται η πρόγνωση του σημείου (ριπές, καταιγίδα) ή το κύμα, μέρα χωρίς συμπέρασμα γράφει «…»· μετά από 20″, σε αποτυχία ή χωρίς σήμα, «?» */
var pfW={k:'',t:0};
/* m-wxcard-rain: με μόνο Βροχή / Σύννεφα ο άνεμος φορτώνει κρυφά· εδώ δεν ήρθε ακόμη (νέα περιοχή) ή απέτυχε */
function qSt(){ try{ return Wt().quiet(); }catch(e){ return {only:false,wait:false,fell:false}; } }
function noWind(s){ return !!(s&&s.w&&s.w.length&&qSt().only&&!s.w.some(function(v){ return v!=null; })); }
/* 7 θέσεις «…» από την ημερομηνία, ώσπου να έρθουν οι ώρες: ίδιο ύψος κάρτας, ποτέ «✓» */
function blank(now){ var o=[], t=new Date(dayStart(now)); for(var k=0;k<7;k++){ var d=new Date(t); d.setDate(d.getDate()+k); var past=hourOf(d.getTime(),16)<now; o.push({ms:d.getTime(),segs:past?[-2,-2,-2]:[-1,-1,-1],lv:-1,k:'',at:null,hms:null,first:null,past:past,ind:false,sd:false,storm:false,sms:null}); } return o; }
/* μαζεμένη κάρτα με μόνο Βροχή / Σύννεφα (καθαρή συνάρτηση): τι δείχνει ο χάρτης στον σταυρό. x = W.ext(), pc = ανοιχτή κάρτα πατήματος. Τα άγνωστα τα γράφει η γραμμή από πάνω (gap), ποτέ 0 */
function wxLine(x,pc,lg){ if(!x) return ''; var rain=x.kind==='rain', h=pc?'':'<span class="rh"> '+T('εδώ','here')+'</span>', p=pc?T('Κέντρο χάρτη','Map centre')+' · ':'';
  var sc=lg&&lg.t.length?'<span class="rs" aria-hidden="true">'+esc(lg.t[0])+'<i style="background:'+lg.bg+'"></i>'+esc(lg.t[lg.t.length-1])+(rain?' mm':'')+'</span>':'';
  if(x.obs) return '<b>'+(rain?T('Ραντάρ ','Radar '):T('Δορυφόρος ','Satellite '))+esc(x.at)+'</b> · '+(x.min>=120?T('πριν ','')+Math.round(x.min/60)+T(' ώρ.',' h ago'):T('πριν ','')+x.min+T('′',' min ago'))+(x.old?' · <b class="rold">'+T('καθυστέρηση','delayed')+'</b>':'')+(rain?sc:'');
  if(x.end) return p+(rain?T('Βροχή','Rain'):T('Σύννεφα','Clouds'))+T(': τέλος πρόγνωσης',': forecast ends');
  var v=x.v, val=v?(rain?v.p:v.k):null, th=x.th==='s'?T('Καταιγίδα','Thunderstorm'):x.th==='q'?T('Πιθανή καταιγίδα','Possible thunderstorm'):x.th==='nq'?T('Πιθανή καταιγίδα κοντά','Possible thunderstorm nearby'):x.th==='n'?T('Καταιγίδα κοντά','Thunderstorm nearby'):'', b=th?'<b class="rth"><span aria-hidden="true">'+BOLT+' </span>'+th+'</b>':'';
  if(val==null) return b?p+b:''; var par=x.unc?' <span class="rp">('+T('λιγότερο βέβαιη','less certain')+')</span>':' <span class="rp">('+T('πρόγνωση','forecast')+')</span>';
  return p+(b?b+' · ':'')+(rain?(val<0.05?(b?T('χωρίς βροχή','no rain'):T('Χωρίς βροχή','No rain'))+h+par:(b?'<span class="rq">'+T('βροχή','rain')+'</span>':T('Βροχή','Rain'))+h+par+' <b class="rv">'+num(val,1)+' '+T('mm/3ώρο','mm/3 h')+'</b>'):T('Σύννεφα','Clouds')+h+(x.unc?'':par)+' <b>'+Math.round(val)+'%</b>')+sc; }
/* δεν χωρά: φεύγει η παρένθεση, μετά η κλίμακα, μετά το «εδώ», μετά η λέξη «βροχή» δίπλα σε προειδοποίηση (τη λένε τα mm)· στο τέλος δεύτερη σειρά. Ποτέ η προειδοποίηση ή ο αριθμός */
function winFit(){ var r=winL.firstElementChild; if(!r) return; winL.classList.remove('r1','r2','r3','r4','r5'); ['r1','r2','r3','r4','r5'].some(function(c){ if(r.scrollWidth<=r.clientWidth+1) return true; winL.classList.add(c); return false; }); }
/* λωρίδα με εικόνες ραντάρ / δορυφόρου: κάθε 8 px μία στάση όσο οι στάσεις είναι πιο πυκνές από την ώρα (10′ = 2 px, δεν πιάνονται αλλιώς)· st = στάσεις, i0 = από πού, px > 0 = προς τα εμπρός */
function stepTo(st,i0,px,pph){ var d=px<0?-1:1, r=Math.abs(px), i=i0; while(st[i+d]){ var c=Math.max(8,Math.abs(st[i+d].ms-st[i].ms)/HR*pph); if(r<c/2) break; r-=c; i+=d; } return i; }
var noRadT=0;
function crossP(){ if(onMe()) return meLL(); try{ return (B.crossFrozen&&B.crossFrozen())||B.crossLL||(B.crossAt&&B.crossAt())||null; }catch(e){ return null; } }
function waiting(s){ if(!s) return false; try{ var c=crossP(), f=c&&B.crossFc?B.crossFc(c.lat,c.lng):null, k=(s.wst==='load'?'w':'')+(noWind(s)&&!window.AlkyonWindErr&&navigator.onLine!==false?'a'+s.lat.toFixed(1)+','+s.lon.toFixed(1):''), ld=!!(f&&f.loading); if(ld) k+=f.k; if(!k||(f&&f.offline)){ pfW.k=''; return false; }
  if(pfW.k!==k){ pfW={k:k,t:Date.now()}; setTimeout(sync,20100); } return Date.now()-pfW.t<20000; }catch(e){ return false; } }
/* ο σταυρός μέσα σε ριγέ περιοχή του χάρτη (ίδιος υπολογισμός με τις ρίγες) */
var SHI='<i class="wcshs" aria-hidden="true"></i>';
function shoreTx(){ return T('Κοντά στην ακτή ίσως πιο ψηλό κύμα','Near shore, waves may be higher'); }
/* m-coast-num: η δική μας εκτίμηση στον σταυρό. Φορτώνει μόνο όταν ο σταυρός μείνει ακίνητος 0,9″ και όχι όσο παίζει το ▶ (ως 2 αιτήματα ανά νέο σημείο ακτής) */
var owT=0, owK='', owAt=0, lateK='';
function ownAt(c,ms,h,lim,play){ if(!B.waveOwn) return null; var o=B.waveOwn(c.lat,c.lng,ms,h,lim), k=c.lat.toFixed(3)+','+c.lng.toFixed(3);
  if(k!==owK&&owT){ clearTimeout(owT); owT=0; owK=''; } /* έφυγε πριν από τα 0,9″: το παλιό σημείο δεν ζητιέται */
  if(!o&&ms>Date.now()+72*HR){ if(!play&&lateK!==k){ lateK=k; var SC=window.AlkyonSeaCore; if(SC&&SC.cellLoad&&!(SC.cellAt&&SC.cellAt(c.lat,c.lng))) SC.cellLoad(c.lat,c.lng).then(function(cl){ if(cl) sync(); }).catch(function(){ lateK=''; }); } return null; } /* m-own-big: πέρα από 72 h δεν βγαίνει αριθμός → κανένα αίτημα καιρού, μόνο αν το σημείο είναι σε κελί ακτής */
  if(!o&&!play&&(k!==owK||Date.now()>owAt)){ owK=k; owAt=Date.now()+600000; clearTimeout(owT); owT=setTimeout(function(){ owT=0; B.waveOwnLoad(c.lat,c.lng).then(function(y){ if(owK!==k) return; if(y===null){ owAt=Date.now()+60000; setTimeout(function(){ if(owK===k) sync(); },61000); return; } if(y){ sync(); try{ B.wxPill.sync(); }catch(e){} } }); },900); } return o; }
window.addEventListener('online',function(){ owK=''; sync(); });
function hatched(){ try{ if(!bc('ndsea')) return false; var c=crossP(), S=window.AlkyonSeaState, r=c&&S&&S.pointInfo?S.pointInfo(c.lat,c.lng):null; return !!(r&&r.unc&&r.hs>=0); }catch(e){ return false; } }
function isStale(W){ try{ return !!W.stale(); }catch(e){ return false; } }
function cell(lab,val,unit,cls,pre,lim,sub){ return '<span class="wcn'+(cls?' '+cls:'')+'"><i>'+esc(lab)+'</i><b>'+(pre||'')+esc(val)+(unit?'<u>'+esc(unit)+'</u>':'')+'</b><small>'+(lim?T('όριο ','limit ')+esc(lim):sub||'&nbsp;')+'</small></span>'; }
/* m-own-big (Dinos 26/12 17:52, 18:09, 18:56): «Κύμα Alkyon» ως δικός του μεγάλος αριθμός, με τα «Ανοιχτά» δίπλα. o = waveOwn ή null, wy = waveOwnWhy */
function ownCell(o,wy){ var n=o&&o.v!=null?(o.n||'≈ '+vtxt(o.v)):'', m=/^(\S+ )(\S+)\s*(.*)$/.exec(n), sm=n?(o.warn?T('πάνω από όριο','over limit'):T('ίσως ψηλότερο','may be higher')):o?T('χωρίς αριθμό','no number'):wy==='late'?T('ως 72 ώρες','up to 72 h'):wy==='load'?T('φορτώνει…','loading…'):T('λείπουν στοιχεία','data missing');
  return '<span class="wcn own'+(o&&o.warn?' warn':'')+'"><i>'+T('Κύμα Alkyon','Alkyon waves')+'</i><b>'+(m?'<s>'+esc(m[1].trim())+'</s>'+esc(m[2])+(m[3]?'<u>'+esc(m[3])+'</u>':''):n?esc(n):'–')+'</b><small>'+sm+'</small></span>'; }
function ownLine(o,wy,tp,ok,nar){ var p=tp>=1&&!(o&&(o.v==null||(nar&&(o.warn||o.hi))))?T('Περίοδος ανοιχτά ','Open sea period ')+Math.round(tp)+' s · ':''; return p+(o&&o.v==null?T('Alkyon: δεν δίνουμε αριθμό εδώ, κοίτα τα ανοιχτά','Alkyon: no number here, use the open sea'):o?T('Alkyon: δοκιμή','Alkyon: trial')+(o.warn?T(', ίσως ψηλότερο',', may be higher'):o.hi?T(', πάνω από τα ανοιχτά',', above the open sea'):ok&&!nar?T(' · όρια από τα ανοιχτά',' · limits: open sea'):''):wy==='late'?T('Alkyon: μόνο ως 72 ώρες','Alkyon: only up to 72 h'):T('Alkyon: δοκιμή','Alkyon: trial')); }
function updTxt(W){ var u=null; try{ u=W.updAt(); }catch(e){} if(!u) return ''; var d=new Date(u), hh=pad(d.getHours())+':'+pad(d.getMinutes()); return dayStart(u)===dayStart(Date.now())?hh:htxt(u,false)+' '+d.getDate()+'/'+(d.getMonth()+1)+' '+hh; }
/* m-wind-fresh Γ: «Χρειάζεται σύνδεση» μόνο όταν όντως λείπει. Αλλιώς τι κάνει η εφαρμογή τώρα: φορτώνει, ξαναδοκιμάζει (μετά από κάθε αποτυχία, ώσπου να πετύχει), ή περιμένει το ▶ */
function oldTxt(W,s){ if(navigator.onLine===false||!isStale(W)) return W.agedTxt(s); /* m-map-offwx Ε7 */
  var m=null, p=false; try{ m=window.AlkyonWindMap.meta(); p=!!W.playing(); }catch(e){} return '? '+T('Παλιά δεδομένα, χωρίς «✓». ','Old data, no “✓”. ')+(p?T('Σταμάτα το ▶ για νέα.','Stop ▶ to update.'):m&&m.refresh==='fail'?T('Ξαναδοκιμάζει…','Trying again…'):T('Φορτώνει…','Loading…')); }
function split(t){ var m=/^(\S+)\s+(.+)$/.exec(String(t)); return m?[m[1],m[2]]:[String(t),'']; }
function st(v,l){ return v==null||!(l>0)?'':v>l?'bad':v>0.8*l?'warn':''; }
function paintOpen(W,s,c,i,now,bl){ var U=B.wxUnc, x=null; try{ x=W.ext(); }catch(e){}
  var has=!!(s&&c&&i>=0), ms=c?c.ms:now, isNow=true; try{ isNow=!!W.atNow(); }catch(e){} var past=has&&s.ms[i]<now&&!(x&&x.obs&&isNow);
  var ind=false; try{ ind=!!(U&&U.at&&!past&&U.at(ms,now).ind); }catch(e){}
  var q=has?lvAdj(s,i):{lv:-1,k:''}, L=has?W.limOf(s,i):{wind:0,gust:0,wave:0}, um=has&&q.lv>0&&!ind&&q.k!=='sday'?untilMs(s,i,function(j){ return lvAdj(s,j); }):null, okT='', why='', AT=function(j){ return lvAdj(s,j); }, IND=function(m){ try{ return !!(U&&U.at&&U.at(m,now).ind); }catch(e){ return false; } }, ltr=has&&q.k==='night'?later(s,i,AT,IND):'';
  if(has&&q.lv===0){ try{ okT=okLine(s,i,AT,IND,htxt); }catch(e){} } if(has&&q.lv>0&&(q.k==='miss'||q.k===''||q.k==='obs')){ try{ why=W.why(s,i); }catch(e){} }
  try{ if(typeof um==='number'&&U&&U.at&&U.at(um,now).ind) um=null; }catch(e){}
  var v=has?verdict({past:past,lv:q.lv,k:q.k,w:s.w[i],g:s.g[i],h:s.h[i],tp:s.tp[i],L:L,until:um==='night'?'night':um!=null?htxt(um,true):'',ok:okT,why:why,ind:ind,later:ltr}):{cls:'na',txt:T('Φόρτωση…','Loading…')};
  var OFF=navigator.onLine===false, aged=has&&!past&&!s.land&&!s.edge&&(q.a||(isStale(W)&&(q.lv===0||q.k==='night'))); /* m-map-offwx */
  if(has&&!past&&(isStale(W)||q.a)){ if(q.a||q.lv===0||q.k==='night') v={cls:'na',txt:oldTxt(W,s)}; else if(um!=null) v=verdict({past:false,lv:q.lv,k:q.k,w:s.w[i],g:s.g[i],h:s.h[i],tp:s.tp[i],L:L,until:'',ok:'',why:why,ind:ind}); } /* παλιά δεδομένα: ούτε «✓» ούτε «μέσα στα όρια από …» */
  if(has&&!past&&q.lv!==0&&q.k!=='storm'&&q.k!=='sday'&&SDAY[dayStart(ms)]&&v.txt.indexOf(BOLT)<0) v={cls:v.cls,txt:v.txt+' · '+BOLT+' '+T('καταιγίδα αυτή τη μέρα','thunderstorm on this day')};
  var none=OFF&&(has?s.w[i]==null&&s.g[i]==null&&s.h[i]==null&&s.code[i]==null&&q.lv<1&&!SDAY[dayStart(ms)]:window.AlkyonWindErr==='offline'); /* μόνο όταν δεν ξέρουμε ΤΙΠΟΤΑ: γνωστή καταιγίδα, ριπές ή κύμα δεν κρύβονται πίσω από αυτό */ if(none&&!past) v={cls:'na',txt:W.noneTxt()};
  if(has&&!past&&q.lv<0&&v.cls==='na'&&!isStale(W)&&waiting(s)) v={cls:'na',txt:T('Φορτώνει την πρόγνωση…','Loading the forecast…')};
  /* m-map-labels7: «✕» από άνεμο / κύμα ενώ λείπει ο κωδικός καιρού: δεν σημαίνει «χωρίς καταιγίδα» */
  if(has&&!past&&q.lv===2&&q.k!=='storm'&&s.code&&s.code[i]==null&&v.txt.indexOf(BOLT)<0) v={cls:v.cls,txt:v.txt+' · '+T('Καταιγίδα: ','Thunderstorm: ')+(waiting(s)?T('φορτώνει…','loading…'):T('άγνωστο','unknown'))};
  if(has&&!past&&s.land) v={cls:'na',txt:T('Στεριά · βάλε τον σταυρό στη θάλασσα','Land · put the crosshair on the sea')}; else if(has&&!past&&s.edge) v=q.lv>0?{cls:v.cls,txt:v.txt+' · '+T('ακτή ή βράχια','shore or rocks')}:{cls:'na',txt:T('Ακτή ή βράχια · βάθος άγνωστο','Shore or rocks · depth unknown')}; else
  /* m-map-wxcard-d: το κύμα φορτώνει ακόμη → «Φορτώνει…», ποτέ «✓»· το «✕» φαίνεται αμέσως ως προσωρινό */
  if(has&&!past&&s.wst==='load') v=q.lv<2?{cls:'na',txt:T('Φορτώνει το κύμα…','Loading waves…')}:{cls:v.cls,txt:v.txt+T(' · προσωρινό, φορτώνει ακόμη',' · provisional, still loading')};
  /* m-coast-num: η δική μας εκτίμηση περνά το όριο ενώ τα ανοιχτά όχι → αυτή η ώρα δεν γράφει σκέτο «✓» (μόνο προς το αυστηρότερο) */
  var pl2=false; try{ pl2=!!W.playing(); }catch(e){} var own=has&&!past&&!s.land&&!s.edge&&s.h[i]!=null&&crossP()?ownAt(crossP(),ms,s.h[i],L.wave,pl2):null; if(own&&own.warn&&(v.cls==='ok'||(q.k==='night'&&!isStale(W)&&!waiting(s))||aged)) v={cls:'warn',txt:'! '+(q.k==='night'?T('Νύχτα · ','Night · '):'')+B.waveOwnMsg()};
  /* το «ως το σκοτάδι» κρίνεται από τα ανοιχτά: αν αργότερα την ίδια μέρα η εκτίμησή μας περνά το όριο, γράφεται από πότε */
  else if(own&&v.cls==='ok'){ var p0=crossP(), oj=ownFrom(s,i,AT,function(j){ var ox=s.h[j]!=null&&B.waveOwn(p0.lat,p0.lng,s.ms[j],s.h[j],W.limOf(s,j).wave); return !!(ox&&ox.warn); }); if(oj!=null) v={cls:'ok',txt:'✓ '+T('Μέσα στα όριά σου αυτή την ώρα · Alkyon: πάνω από το όριο από τις ','Within your limits this hour · Alkyon: over the limit from ')+pad(new Date(s.ms[oj]).getHours())+':00'}; }
  var badge=x&&x.obs?(x.kind==='rain'?T('ΡΑΝΤΑΡ','RADAR'):T('ΔΟΡΥΦΟΡΟΣ','SATELLITE'))+' · '+x.at+' · '+(x.min>=120?x.ago:T('πριν ','')+x.min+T('′',' min ago'))+(x.old?T(' · καθυστέρηση',' · delayed'):''):(past?T('ΠΕΡΑΣΕ','PAST'):isNow?T('ΤΩΡΑ','NOW'):T('ΠΡΟΓΝΩΣΗ','FORECAST'))+' · '+htxt(ms,true); if(inTrip()) badge=(onMe()?T('ΕΔΩ','HERE'):T('ΣΤΑΥΡΟΣ','CROSSHAIR'))+' · '+(isNow?T('ΤΩΡΑ','NOW'):htxt(ms,true).toUpperCase());
  var stale=isStale(W), offT=OFF&&(none||!has)?T('Χωρίς σήμα','No signal'):has?W.offTxt(s):'', offH=offT&&has&&!none?W.offTxt(s,['<span>','</span>']):offT, upd=offT||(stale?updTxt(W):''), cc=null; if((stale||offT)&&!(x&&x.obs)) badge=(past?T('ΠΕΡΑΣΕ','PAST')+' · ':'')+htxt(ms,true); /* παλιά δεδομένα: ούτε «ΤΩΡΑ» ούτε «ΠΡΟΓΝΩΣΗ», γράφεται από πότε είναι */
  try{ cc=(B.crossFrozen&&B.crossFrozen())||B.crossLL||(B.crossAt&&B.crossAt()); if(!stale&&!offT&&B.atMe&&B.atMe(cc)) badge+=T(' · στη θέση μου',' · at my position'); }catch(e){}
  /* ίδιο σημείο και ώρα, ήρθαν τα υπόλοιπα μοντέλα και άλλαξε το συμπέρασμα → το λέει για 8″ */
  if(has&&cc){ var vk=ms+'|'+cc.lat.toFixed(3)+','+cc.lng.toFixed(3); if(vWas&&vWas.k===vk&&vWas.w&&!s.wst&&vWas.c!=='na'&&vWas.c!==v.cls) updT=Date.now()+8000; else if(!vWas||vWas.k!==vk) updT=0;
    /* m-wind-fresh Β9: ήρθε νεότερος άνεμος και άλλαξε το συμπέρασμα της ώρας που βλέπεις («Τώρα» → το νέο «Τώρα»). Από «?» μόνο αν ήταν από παλιά δεδομένα */
    var ga=0, og=0, nk=(isNow?'now':ms)+vk.slice(vk.indexOf('|')); try{ ga=W.updAt()||0; og=W.oldest(s); }catch(e){} /* og: μετά τον άνεμο ήρθαν και νεότερα κύμα / ριπές */ var ld=v.cls==='na'&&!stale&&(s.wst==='load'||waiting(s)); /* όσο φορτώνει το κύμα ή οι ριπές μένει για σύγκριση το προηγούμενο συμπέρασμα */
    if(!ld){ if(vSet&&vSet.n===nk&&vSet.g>0&&(ga>vSet.g||og>vSet.og)&&vSet.c!==v.cls&&(vSet.c!=='na'||vSet.o)) updT=Date.now()+8000; vSet={n:nk,g:ga,og:og,c:v.cls,o:stale||aged}; }
    vWas={k:vk,w:s.wst,c:v.cls}; if(Date.now()<updT) badge+=T(' · ενημερώθηκε',' · updated'); }
  var cur=null; if(has&&isNow&&q.k!=='steep'){ try{ cur=cc&&B.curNear?B.curNear(cc.lat,cc.lng):null; }catch(e){} }
  var wy=null; try{ if(!own&&has&&!past&&!s.land&&!s.edge&&s.h[i]!=null&&cc&&B.waveOwnWhy) wy=B.waveOwnWhy(cc.lat,cc.lng,ms); }catch(e){}
  var rainC=!!(q.k!=='steep'&&x&&x.kind==='rain'&&x.v&&x.v.p!=null), o4=!!(own||wy)&&q.k!=='steep'&&!rainC&&!(cur&&cur.kn!=null); /* Βροχή, Ρεύμα, κοντό απότομο κύμα κρατούν την 4η στήλη· τότε η εκτίμηση μένει γραμμή */
  var parts=[];
  if(has){ var wp=split(wtxt(s.w[i]!=null?s.w[i]:0)), ar=B.arrowSvg&&s.d[i]!=null?'<em class="wca" aria-hidden="true">'+B.arrowSvg(((s.d[i]+180)%360+360)%360,'currentColor',18)+'</em>':'';
    var C8=B.COMP8, dl=C8&&s.d[i]!=null?T('Άνεμος από ','Wind from ')+C8[Math.round((((s.d[i]%360)+360)%360)/45)%8]:T('Άνεμος','Wind');
    parts.push(s.w[i]!=null?cell(dl,wp[0],wp[1],st(s.w[i],L.wind),ar,split(wtxt(L.wind))[0]):cell(T('Άνεμος','Wind'),'–',''));
    if(s.g[i]!=null){ var gp=split(wtxt(s.g[i])); parts.push(cell(T('Ριπές','Gusts'),gp[0],gp[1],st(s.g[i],L.gust),'',split(wtxt(L.gust))[0])); } else parts.push(cell(T('Ριπές','Gusts'),'–',''));
    if(s.h[i]!=null&&!s.land){ var hp=split(vtxt(s.h[i])); if(o4) parts.push(ownCell(own,wy)); parts.push(cell(o4?T('Ανοιχτά','Open sea'):T('Κύμα ανοιχτά','Open sea'),hp[0],hp[1],st(s.h[i],L.wave)||(q.k==='steep'?'warn':''),B.arrowSvg&&s.hd&&s.hd[i]!=null?'<em class="wca" aria-hidden="true">'+B.arrowSvg(((s.hd[i]+180)%360+360)%360,'currentColor',18)+'</em>':'',split(vtxt(L.wave))[0])); } else parts.push(cell(T('Κύμα ανοιχτά','Open sea'),'–',''));
    if(o4){} else if(q.k!=='steep'&&x&&x.kind==='rain'&&x.v&&x.v.p!=null) parts.push(cell(T('Βροχή 3ώρου','Rain 3 h'),num(x.v.p,1),'mm','rn','','',x.th==='s'?'<span role="img" aria-label="'+T('καταιγίδα','thunderstorm')+'">'+BSVG+'</span>':'').replace(T(' 3ώρου',' 3 h'),'<span class="r3h">'+T(' 3ώρου',' 3 h')+'</span>')); /* το ⚡ κάτω από τον αριθμό: δίπλα του δεν χωρά στα 320–360 px */
    else if(cur&&cur.kn!=null) parts.push(cell(T('Ρεύμα','Current'),num(cur.kn,1),'kn','',B.arrowSvg&&cur.dir!=null?'<em class="wca" aria-hidden="true">'+B.arrowSvg(((cur.dir%360)+360)%360,'currentColor',18)+'</em>':''));
    else parts.push(s.tp[i]>=1&&!s.land?cell(T('Περίοδος','Period'),String(Math.round(s.tp[i])),'s',q.k==='steep'?'warn':''):cell(T('Περίοδος','Period'),'–','')); }
  if(bl) parts=[T('Άνεμος','Wind'),T('Ριπές','Gusts'),T('Κύμα ανοιχτά','Open sea'),T('Περίοδος','Period')].map(function(l){ return cell(l,'…',''); }); /* m-wxcard-rain: ίδιο ύψος όσο φορτώνει */
  var hp=false; try{ hp=!!W.playing(); }catch(e){} /* όσο παίζει το ▶ η γραμμή μένει όπως ήταν: η κάρτα δεν αλλάζει ύψος */ var sea=bc('ndsea'), hx=sea&&(hp?/^h/.test(hxEl._k):has&&!past&&!s.land&&s.wst!=='load'&&hatched()), hk=!sea?'':hx?'h':'s';
  var ow=o4?ownLine(own,wy,s.tp[i],v.cls==='ok'||v.cls==='night',window.innerWidth<350):own?(own.warn?'⚠ ':'')+own.t:'', hs=!sea&&!ow; var wt=!!(ow&&isNow&&!stale&&cc&&B.waveTell&&B.waveTell.mapOk(cc.lat,cc.lng,ms)); hk+='|'+ow+(o4?'#':'')+(wt?'?':'');
  if(hxEl._k!==hk||hxEl.hidden!==hs){ hxEl._k=hk; hxEl.hidden=hs; fitKey=''; if(!hs) hxEl.innerHTML=(ow?'<span class="wcshl wcown'+(own&&own.warn?' warn':'')+(o4?' o4':'')+'"><span>'+esc(ow)+'</span>'+(wt?'<button type="button" class="wcask">'+T('Πώς είναι το κύμα;','How are the waves?')+'</button>':'')+'</span>'+((own?own.v==null:sea)?'<span class="wcshl">'+SHI+'<span>'+shoreTx()+'</span></span>':''):'<span class="wcshl">'+SHI+'<span>'+(hx?shoreTx():T('Κοντά στην ακτή ίσως πιο ψηλό κύμα απ’ ό,τι το χρώμα','Near shore, waves may be higher than the colour shows'))+'</span></span>')+(hx?'<span class="wcshl"><i class="wchxs" aria-hidden="true"></i><span>'+T('Ριγέ στον χάρτη: αβέβαιο κύμα','Hatched on the map: uncertain waves')+'</span></span>':''); }
  var key=[badge,upd,stale?1:0,v.cls,v.txt,parts.join('')].join('§');
  if(key!==openKey){ openKey=key; hdL.textContent=badge; hdL.className='wchl'+(past?' past':isNow?' now':''); staleEl.hidden=!stale&&!offT; if(offT) staleEl.innerHTML=offH; else if(stale) staleEl.innerHTML='⚠ '+T('παλιά','old')+(upd?' · <span>'+T('ενημ. ','updated ')+'</span>'+esc(upd):'');
    winL._k='o'; ver.className='wcver '+v.cls; ver.textContent=v.txt;
    ver.setAttribute('aria-label',(EN?v.txt:v.txt.replace(/(\d)\.(\d)/g,'$1,$2'))+(offT?'. '+offT:'')+T(' · πάτα για τα όριά σου',' · tap for your limits')); nums.innerHTML=parts.join(''); nums.classList.toggle('o4',o4); }
  try{ var lg=W.oneLeg(), h2=lg&&lg.t.length?'<span>'+esc(lg.t[0])+'</span><i class="wcsb"></i><span>'+esc(lg.t[lg.t.length-1]+' '+lg.ttl)+'</span>':''; if(scaleEl._h!==h2+(lg?lg.bg:'')){ scaleEl._h=h2+(lg?lg.bg:''); scaleEl.innerHTML=h2; scaleEl.hidden=!h2; if(h2) scaleEl.querySelector('.wcsb').style.background=lg.bg; fitKey=''; } }catch(e){} /* κλίμακα χρώματος και πηγή σε ΜΙΑ γραμμή: χωράνε τα όρια χωρίς να ψηλώσει η κάρτα */
  if(has){ zone.setAttribute('aria-valuemax',String(s.ms.length-1)); zone.setAttribute('aria-valuenow',String(i)); zone.setAttribute('aria-valuetext',(x&&x.obs?(x.kind==='rain'?T('Ραντάρ','Radar'):T('Δορυφόρος','Satellite'))+' '+x.at+', '+(x.min>=120?x.ago:T('πριν ','')+x.min+(x.min===1?T(' λεπτό',' minute ago'):T(' λεπτά',' minutes ago')))+(x.old?T(', καθυστέρηση',', delayed'):''):htxt(ms,true))+(offT?', '+offT:'')+', '+(EN?v.txt:v.txt.replace(/(\d)\.(\d)/g,'$1,$2'))); }
  drawStrip(s,c,now); }
function css(v,f){ try{ var x=getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x||f; }catch(e){ return f; } }
var COL={0:'#12804F',1:'#F5C542',2:'#C62828'};
function cssE(v,f){ try{ var x=getComputedStyle(el).getPropertyValue(v).trim(); return x||f; }catch(e){ return f; } }
function drawStrip(s,c,now){ if(!open||!cv||!zone) return; var W=Wt(); if(!s){ try{ s=W.series(); c=W.cur(); }catch(e){} } if(now==null) now=n0();
  var r=zone.getBoundingClientRect(), Wd=Math.max(10,Math.round(r.width)), Hd=Math.max(10,Math.round(r.height)), dpr=Math.min(window.devicePixelRatio||1,2);
  if(cv.width!==Wd*dpr||cv.height!==Hd*dpr){ cv.width=Wd*dpr; cv.height=Hd*dpr; cv.style.width=Wd+'px'; cv.style.height=Hd+'px'; }
  var g=cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,Wd,Hd); if(!s||!c) return;
  var pph=Wd/VIS, px=Wd*PTR, LAB=15, TOP=18, NIGHT=cssE('--wc-night','#8E99BD'), RED=cssE('--wc-bar2','#C62828'), BB=Hd-LAB, BH=BB-TOP, MAXR=1.25, ink=css('--wt-ink','#0B1B24'), RGB=css('--wt-rgb','11,27,36'), F=css('--font','system-ui,sans-serif'), U=B.wxUnc, OLD=isStale(W), marks=[];
  function X(m){ return px+(m-c.ms)/HR*pph; }
  var yL=BB-BH*(1/MAXR), prev=-9, bw=Math.max(3,pph-2.5); g.font='700 12px '+F; var LW=g.measureText(T('όριό σου','your limit')).width;
  for(var i=0;i<s.ms.length;i++){ var m=s.ms[i], x=X(m); if(x<-pph||x>Wd+pph) continue; var q=lvAdj(s,i), L=W.limOf(s,i), rt=ratio(s.w[i],s.g[i],s.h[i],L), past=m<now, ind=false; try{ ind=!!(U&&U.at&&U.at(m,now).ind); }catch(e){}
    if(s.night&&s.night[i]){ g.fillStyle=css('--wt-night','rgba(11,27,36,.12)'); g.fillRect(x-pph/2,TOP-2,pph+0.5,BB-TOP+2); }
    if(ind&&!past){ g.fillStyle='rgba('+RGB+',.07)'; g.fillRect(x-pph/2,TOP-2,pph+0.5,BB-TOP+2); g.strokeStyle='rgba('+RGB+',.16)'; g.lineWidth=1; g.beginPath(); g.moveTo(x-pph/2,BB); g.lineTo(x+pph/2,TOP-2); g.stroke(); }
    var bh=Math.max(3,Math.min(rt,MAXR)/MAXR*BH), col=past||q.lv<0||(OLD&&(q.lv===0||q.k==='night'))?'rgba('+RGB+',.32)':q.k==='night'?NIGHT:q.lv===2?RED:COL[q.lv]; /* νύχτα με καιρό μέσα στα όρια: σκούρο μπλε, όχι κεχριμπαρί (κανόνας Dinos) */
    g.fillStyle=col; g.fillRect(x-bw/2,BB-bh,bw,bh);
    if(past){ g.save(); g.beginPath(); g.rect(x-bw/2,BB-bh,bw,bh); g.clip(); g.strokeStyle=css('--wt-bg','#fff'); g.lineWidth=1.2; for(var k=-bh;k<bw+bh;k+=4){ g.beginPath(); g.moveTo(x-bw/2+k,BB); g.lineTo(x-bw/2+k+bh,BB-bh); g.stroke(); } g.restore(); }
    var lvS=past?-9:q.k==='night'?1.5:q.lv; if(lvS>=1&&lvS!==prev&&x>=9&&x<=Wd-9&&Math.abs(x-px)>9){ /* σημάδι στην αρχή κάθε διαστήματος· όχι μισοκομμένο στην άκρη, όχι πάνω στον δείκτη */ marks.push(x);
      var mc=q.k==='night'?ink:lvS===2?cssE('--wc-bad','#B3261E'):cssE('--wc-warn','#8A5A00'), my=Math.max(12,Math.min(BB-bh-3,yL-5)), bolt=q.k==='storm'||q.k==='cap'||q.k==='sday';
      g.font='800 13px '+F; g.fillStyle=mc; g.textAlign='center';
      if(bolt){ var k2=13/24, bx=x-(q.k==='storm'?0:4); g.save(); g.translate(bx-12*k2,my-11-0.5); g.scale(k2,k2); g.beginPath(); g.moveTo(13,2); g.lineTo(4,14); g.lineTo(10,14); g.lineTo(9,22); g.lineTo(18,10); g.lineTo(12,10); g.closePath(); g.fill(); g.restore(); if(q.k!=='storm') g.fillText('?',x+5,my); }
      else g.fillText(lvS===2?'✕':q.k==='night'?'☾':'!',x,my); } prev=lvS; }
  /* γραμμή ορίου */
  g.setLineDash([5,3]); g.strokeStyle='rgba('+RGB+',.9)'; g.lineWidth=1.8; g.beginPath(); g.moveTo(0,yL); g.lineTo(Wd,yL); g.stroke(); g.setLineDash([]);
  /* m-map-wxcard-c Β14: ΠΑΝΩ από τη γραμμή, όχι πάνω στις μπάρες (έσβηνε κορυφές κόκκινων ωρών)· δεξιά, αλλιώς αριστερά, αλλιώς πουθενά (τη γραμμή την εξηγεί το ⓘ) */
  var xnw=X(now); if(xnw>-4&&xnw<Wd+4) marks.push(xnw); function free(a,b){ return !marks.some(function(v){ return v+8>a&&v-8<b; })&&!(px+4>a&&px-4<b); }
  var lx0=free(Wd-LW-4,Wd)?Wd-3:free(0,LW+4)?LW+3:null; if(lx0!=null){ g.font='700 12px '+F; g.textAlign='right'; g.fillStyle='rgba('+RGB+',.85)'; g.fillText(T('όριό σου','your limit'),lx0,11); }
  /* ώρες και μέρες */
  g.textAlign='center'; var h0=Math.ceil((c.ms-px/pph*HR)/HR)*HR, h1=c.ms+(Wd-px)/pph*HR;
  for(var m2=h0;m2<=h1;m2+=HR){ var d=new Date(m2), H=d.getHours(), x2=X(m2); if(H===0){ g.fillStyle='rgba('+RGB+',.45)'; g.fillRect(x2-pph/2,TOP-2,1,BB-TOP+2); g.font='800 12px '+F; g.fillStyle=ink; if(x2+4<Wd-22){ g.textAlign='left'; g.fillText(htxt(m2,false),x2-pph/2+3,Hd-2); g.textAlign='center'; } continue; }
    if(H%3||x2<10||x2>Wd-10||(H<3)) continue; g.font='600 12px '+F; g.fillStyle='rgba('+RGB+',.85)'; g.fillText(pad(H),x2,Hd-2); }
  /* τώρα */
  var xn=X(now); if(xn>-4&&xn<Wd+4){ g.fillStyle=css('--accent','#CC4521'); g.beginPath(); g.moveTo(xn-4,TOP-8); g.lineTo(xn+4,TOP-8); g.lineTo(xn,TOP-2); g.closePath(); g.fill(); } }
/* ---------- σύρσιμο, άγγιγμα, πληκτρολόγιο ---------- */
function range(){ var s=null; try{ s=Wt().series(); }catch(e){} if(s&&s.ms.length) return [s.ms[0],s.ms[s.ms.length-1]]; try{ var a=Wt().axis().st; return a.length?[a[0].ms,a[a.length-1].ms]:null; }catch(e){ return null; } }
function goMs(ms){ tapK=-1; pend=null; var R=range(); if(!R) return; ms=Math.max(R[0],Math.min(R[1],ms)); try{ Wt().to(ms); }catch(e){} sync(); }
function touch(){
  zone.addEventListener('pointerdown',function(e){ if(drag||e.button) return; var c=null; try{ c=Wt().cur(); }catch(x){} if(!c) return; drag={x:e.clientX,ms:c.ms,last:c.ms,moved:false,id:e.pointerId,st:null}; try{ var a0=Wt().axis(); if(a0.obs.length){ drag.st=a0.st; drag.i=a0.st.findIndex(function(q){ return q.ms===c.ms&&q.obs===c.obs; }); if(drag.i<0) drag.st=null; } }catch(x){} try{ zone.setPointerCapture(e.pointerId); }catch(x){} });
  zone.addEventListener('pointermove',function(e){ if(!drag||e.pointerId!==drag.id) return; var dx=e.clientX-drag.x, pph=zone.getBoundingClientRect().width/VIS; if(Math.abs(dx)>6) drag.moved=true; if(!drag.moved) return;
    var t=drag.st?drag.st[stepTo(drag.st,drag.i,-dx,pph)].ms:drag.ms-Math.round(dx/pph)*HR; if(t!==drag.last){ drag.last=t; goMs(t); } });
  function end(e){ if(!drag||e.pointerId!==drag.id) return; var d=drag; drag=null; fitKey=''; try{ zone.releasePointerCapture(e.pointerId); }catch(x){}
    if(!d.moved&&e.type==='pointerup'){ var r=zone.getBoundingClientRect(), pph=r.width/VIS; goMs(d.ms+Math.round((e.clientX-r.left-r.width*PTR)/pph)*HR); } }
  zone.addEventListener('pointerup',end); zone.addEventListener('pointercancel',end); zone.addEventListener('lostpointercapture',function(){ drag=null; });
  zone.addEventListener('keydown',function(e){ var c=null; try{ c=Wt().cur(); }catch(x){} if(!c) return; var k=e.key, d=k==='ArrowRight'||k==='ArrowUp'?1:k==='ArrowLeft'||k==='ArrowDown'?-1:k==='PageUp'?24:k==='PageDown'?-24:0;
    if(k==='Home'){ e.preventDefault(); tapK=-1; try{ Wt().now(); }catch(x){} sync(); return; } if(!d) return; e.preventDefault(); var ob=0; try{ ob=Wt().axis().obs.length; }catch(x){} if(ob&&(d===1||d===-1)){ tapK=-1; pend=null; try{ Wt().stop(); Wt().go(d); }catch(x){} sync(); return; } goMs(c.ms+d*HR); }); }
function sync(){ if(raf) return; raf=requestAnimationFrame(paint); }
['alkyon-windhour','alkyon-tl','alkyon-wxchange','alkyon-windstop','alkyon-units','alkyon-limits','alkyon-seareg','resize'].forEach(function(n){ window.addEventListener(n,function(){ if(n==='alkyon-units'||n==='alkyon-limits') rowKey=openKey=''; sync(); }); });
try{ new MutationObserver(function(){ sync(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
setInterval(function(){ if(on||enabled()) sync(); },4000);
try{ if(B.on) B.on('inbox',unread); window.addEventListener('alkyon-push',function(){ setTimeout(unread,400); }); }catch(e){}
/* m-map-declutter: καμία θέση του χάρτη δεν είναι ελεύθερη → η ετικέτα του σταυρού γίνεται η πρώτη σειρά της κάρτας (ίδιο περιεχόμενο, ίδιο πάτημα). r = {html,cls,say} ή null */
var xrEl=null, xrK=''; function xrow(r){ if(!on||!el||el.hidden){ return false; } if(!r){ if(xrEl&&!xrEl.hidden){ xrEl.hidden=true; xrK=''; hVar(); } return true; }
  if(!xrEl){ xrEl=mk('button','wcx'); xrEl.type='button'; xrEl.hidden=true; xrEl.addEventListener('click',function(){ try{ B.wxPill.sheet(); }catch(e){} }); el.prepend(xrEl); }
  var k=r.cls+'|'+r.html+'|'+r.say; if(k!==xrK||xrEl.hidden){ xrK=k; xrEl.className='wcx '+r.cls; xrEl.innerHTML='<b class="wpx">'+T('Στον σταυρό','At crosshair')+'</b>'+r.html; xrEl.setAttribute('aria-label',r.say); xrEl.hidden=false; hVar(); } return true; }
/* m-trip-wxcard: η κρίση μιας ώρας οποιασδήποτε σειράς, ίδια με της κάρτας, μαζί με τη «μέρα με καταιγίδα» */
function judge(s,i){ var q=lvAt(s,i); if(q.lv===0||q.k==='night'){ try{ if(Wt().stormDay(s,s.ms[i])) return {lv:1,k:'sday',n:q.n}; }catch(e){} } return q; }
function verdictAt(s,i){ if(!s||i<0) return ''; var q=judge(s,i), why=''; try{ why=Wt().why(s,i); }catch(e){} return verdict({past:false,lv:q.lv,k:q.k,w:s.w[i],g:s.g[i],h:s.h[i],tp:s.tp[i],L:Wt().limOf(s,i),until:'',ok:'',why:why,ind:false}).txt; }
B.wxCard={judge:judge,verdictAt:verdictAt,why1:why1,src:function(){ return inTrip()?srcK:''; },xrow:xrow,xrowH:function(){ return xrEl&&!xrEl.hidden&&el&&!el.hidden?xrEl.getBoundingClientRect().height:0; },_wxLine:wxLine,_stepTo:stepTo,_blank:blank,_ownCell:ownCell,_ownLine:ownLine,own:function(c,ms,h,lim){ var p=false; try{ p=!!Wt().playing(); }catch(e){} return c&&h!=null?ownAt(c,ms,h,lim,p):null; },ownOver:function(c,ms,h,lim){ var p=false; try{ p=!!Wt().playing(); }catch(e){} var o=c&&h!=null?ownAt(c,ms,h,lim,p):null; return !!(o&&o.warn); },stormDay:function(ms){ return on&&!!SDAY[dayStart(ms)]; },_until:untilMs,_okLine:okLine,_ownFrom:ownFrom,_later:later,sync:sync,on:function(){ return on; },open:function(){ return on&&open; },setOpen:setOpen,_model:model,_daySym:daySym,_verdict:verdict,_ratio:ratio,_days:function(){ return D; },SEG:SEG};
})();
