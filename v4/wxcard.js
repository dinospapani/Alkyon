/* Alkyon 4 · m-map-wxcard β + γ (25/12/2026 · Dinos 21/12 21:22 «η κάτω κάρτα είναι από προεπιλογή ΜΟΝΟ η σειρά ημερών», 22:04 «Εκδοχή 3», 22/12 11:07 «Ναι για όλα»):
   η κάρτα καιρού του Χάρτη ΚΑΤΩ, πάνω από το μενού. Μόνο με τη ρύθμιση συσκευής `alkyon-v4-wxcard` («Νέα κάρτα καιρού (δοκιμή)», κλειστή από προεπιλογή)·
   με τη ρύθμιση ανοιχτή η πάνω κάρτα (wxtop.js) κρύβεται αλλά συνεχίζει να κρατά την ώρα, το ▶ και την κρίση: μία πηγή για όλα. Σε έξοδο μένει η παλιά κάρτα.
   - β · μαζεμένη (προεπιλογή): ▶ · 7 μέρες (όνομα, σύμβολο και ώρα που αρχίζει να χαλάει, μπάρα τριών τμημάτων 07–10 / 10–14 / 14–17 με σκαλοπάτια ύψους) · «Τώρα»
     (γκρι στο τώρα· πορτοκαλί με τη μέρα και την ώρα όταν ο χάρτης δείχνει άλλη ώρα).
   - γ · άγγιγμα σε μέρα ή στη λαβή → ανοίγει: γραμμή ώρας / πηγής, συμπέρασμα στο χρώμα του ορίου («Ριπές 6 · όριο 7 · ως …», κουμπί προς τα όρια), τέσσερις αριθμοί
     (άνεμος, ριπές, κύμα, 4η στήλη = περίοδος / ρεύμα / βροχή), ωριαία ταινία 24 ωρών με τον δείκτη στο 1/3 (ύψος μπάρας = πόσο κοντά στο όριο). Άγγιγμα ξανά στην ίδια μέρα → μαζεύει.
   - Τίποτα δεν ανοίγει, κλείνει ή γυρίζει στο «τώρα» μόνο του.
   NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var T=B.T, EN=B.EN, HR=3600000;
var SEG=[[7,10],[10,14],[14,17]], EXT=[5,6,17,18,19,20], ALLH=[0,1,2,3,4,5,6,17,18,19,20,21,22,23], VIS=24, PTR=1/3, BOLT='⚡\uFE0E'; /* \uFE0E: το ⚡ ως γράμμα (παίρνει το χρώμα του κειμένου), όχι κίτρινο emoji */
var el=null, hand=null, winL=null, staleEl=null, openEl=null, hdL=null, hdR=null, infoB=null, ver=null, nums=null, zone=null, cv=null, scaleEl=null, pb=null, nowB=null, daysEl=null, dayB=[];
var on=false, open=false, raf=0, D=[], drag=null, rowKey='', openKey='', lastH=-1, tapK=-1, sdKey='';
function bc(c){ return document.body.classList.contains(c); }
function Wt(){ return B.wxTop; }
function enabled(){ try{ return !!(B.wxPill&&B.wxPill.on&&B.wxPill.on()); }catch(e){ return false; } }
/* ίδιες οθόνες με την ετικέτα του σταυρού (wxpill.js): καθαρός χάρτης, όχι σε έξοδο, όχι μέτρηση / τομή / αναπαραγωγή */
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton')&&!bc('nocross')&&!bc('ontrip')&&!bc('maptrip'); }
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
function lvAt(s,i){ var cz={k:'',lv:-1}; try{ cz=Wt().cause(s,i); }catch(e){} var lv=s.lv[i]>=0?Math.max(s.lv[i],cz.lv):s.lv[i]; return {lv:lv,k:lv<0||cz.lv!==lv?'':cz.k,n:!!(s.night&&s.night[i])}; } /* η αιτία γράφεται μόνο όταν είναι του ίδιου βαθμού με την κρίση */
var SDAY={}; /* τοπικές μέρες με καταιγίδα (από το model)· καμία ώρα τους δεν γράφει σκέτο «✓» */
function lvAdj(s,i){ var q=lvAt(s,i); if(q.lv===0&&SDAY[dayStart(s.ms[i])]) return {lv:1,k:'sday',n:q.n}; return q; }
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
function daySay(d){ var nm=''; try{ nm=new Date(d.ms).toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric'}); }catch(e){ nm=htxt(d.ms+12*HR,false); }
  var a=d.past?T('οι ώρες της μέρας πέρασαν','daytime hours have passed'):d.lv<0?T('χωρίς συμπέρασμα','no verdict'):d.lv===2?(d.k==='storm'?T('καταιγίδα','thunderstorm'):T('εκτός ορίων','over your limits')):d.lv===1?(d.k==='cap'||d.sd?T('πιθανή καταιγίδα','thunderstorm possible'):T('κοντά στα όριά σου','close to your limits')):d.sd?T('πιθανή καταιγίδα','thunderstorm possible'):T('μέσα στα όριά σου','within your limits');
  return nm+': '+a+(d.at!=null?T(' από τις ',' from ')+pad(d.at)+':00':'')+(d.ind?T(', ενδεικτικό',', indicative'):'')+T(' (ώρες 07 με 17)',' (hours 07 to 17)'); }
/* ---------- συμπέρασμα της ώρας (καθαρή συνάρτηση) ----------
   o = {past,lv,k,w,g,h,tp,L:{wind,gust,wave},until,ok,why} → {cls,txt}. Κανόνας Dinos: «Ριπές 6 · όριο 7» (όχι «6/7»). */
function verdict(o){ if(o.past) return {cls:'past',txt:T('Ώρα που πέρασε · χωρίς κρίση','Past hour · no verdict')};
  if(o.lv<0) return {cls:'na',txt:'? '+T('Δεν φτάνουν τα δεδομένα για συμπέρασμα','Not enough data for a verdict')};
  if(o.lv===0) return {cls:'ok',txt:o.ok||'✓ '+T('Μέσα στα όριά σου','Within your limits')};
  var u=o.until==='night'?T(' · ως το σκοτάδι',' · until dark'):o.until?T(' · πρόγνωση: μέσα στα όρια από ',' · forecast: within limits from ')+o.until:'', bad=o.lv===2, cls=bad?'bad':'warn', sym=bad?'✕ ':'! ';
  function pair(lab,v,l,f){ var a=f(v), b=f(l); return sym+lab+a+(a===b?(bad?T(' · λίγο πάνω από το όριό σου',' · just over your limit'):T(' · στο όριό σου',' · at your limit')):T(' · όριο ',' · limit ')+b)+u; }
  switch(o.k){
    case 'storm': return {cls:'bad',txt:'✕ '+BOLT+' '+T('Καταιγίδα · η ώρα μπορεί να αλλάξει','Thunderstorm · timing may change')}; /* ποτέ «ως»: η ώρα μιας καταιγίδας δεν προβλέπεται με ακρίβεια ώρας */
    case 'wave': return {cls:cls,txt:pair(T('Κύμα ','Waves '),o.h,o.L.wave,vtxt)};
    case 'wind': return {cls:cls,txt:pair(T('Άνεμος ','Wind '),o.w,o.L.wind,wtxt)};
    case 'gust': return {cls:cls,txt:pair(T('Ριπές ','Gusts '),o.g,o.L.gust,wtxt)};
    case 'steep': return {cls:'warn',txt:'! '+T('Κοντό απότομο κύμα ','Short steep sea ')+vtxt(o.h)+' · '+Math.round(o.tp)+' s'+u};
    case 'cap': return {cls:'warn',txt:'! '+BOLT+' '+T('Πιθανή καταιγίδα · ώρα αβέβαιη','Thunderstorm possible · timing uncertain')};
    case 'sday': return {cls:'warn',txt:'! '+BOLT+' '+T('Καταιγίδα αυτή τη μέρα · η ώρα μπορεί να αλλάξει','Thunderstorm on this day · timing may change')};
    case 'night': return {cls:'night',txt:'☾ '+T('Νύχτα · άνεμος και κύμα μέσα στα όριά σου','Night · wind and waves within your limits')}; }
  return {cls:cls,txt:o.why||sym+T('Προσοχή','Caution')}; }
/* από πότε η πρόγνωση είναι ξανά μέσα στα όρια («· ✓ από Σάβ 16:00»): η πρώτη επόμενη ώρα με «✓». Αν ως το τέλος δεν υπάρχει, ή μεσολαβεί ώρα χωρίς συμπέρασμα, δεν γράφεται */
function untilMs(s,i,at){ at=at||function(j){ return lvAt(s,j); }; var lv0=at(i).lv; for(var j=i+1;j<s.ms.length&&j<=i+18;j++){ var q=at(j); if(q.lv<0||q.lv>lv0||q.k==='storm'||q.k==='sday') return null; /* χειροτερεύει, καταιγίδα ή κενό πιο μπροστά: καμία υπόσχεση */ if(q.n) return 'night';
    if(q.lv===0){ var run=true; for(var n=1;n<3;n++){ var q2=j+n<s.ms.length?at(j+n):null; if(!q2||q2.lv!==0||q2.n||s.ms[j+n]-s.ms[j]!==n*HR){ run=false; break; } } if(run) return s.ms[j]; } } return null; }
/* ΤΡΕΙΣ συνεχόμενες ώρες μέρας «✓» (μία πράσινη ώρα ανάμεσα σε κόκκινες δεν μετρά)· 'night' = κρατά ως το σκοτάδι χωρίς να χειροτερεύει· ψάχνει ως 18 ώρες μπροστά */
/* πόσο κοντά στο όριο είναι η ώρα (1 = στο όριο): για το ύψος της μπάρας */
function ratio(w,g,h,L){ var r=0; if(w!=null&&L.wind>0) r=Math.max(r,w/L.wind); if(g!=null&&L.gust>0) r=Math.max(r,g/L.gust); if(h!=null&&L.wave>0) r=Math.max(r,h/L.wave); return r; }
/* ---------- DOM ---------- */
function svg(p){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>'; }
function build(){
  el=mk('div','wxcard'); el.hidden=true; el.setAttribute('role','region'); el.setAttribute('aria-label',T('Καιρός 7 ημερών στον σταυρό','7-day weather at the crosshair'));
  hand=mk('button','wchand'); hand.type='button'; hand.innerHTML=svg('M6 15l6-6 6 6'); hand.addEventListener('click',function(){ setOpen(!open); }); winL=mk('span','wcwin',T('Μέρες 07–17 · «! 16» = χαλάει στις 16:00','Days 07–17 · “! 16” = turns at 16:00')); winL.setAttribute('aria-hidden','true');
  openEl=mk('div','wcopen'); openEl.hidden=true;
  var hd=mk('div','wchd'); hdL=mk('span','wchl'); hdR=mk('span','wchr'); infoB=mk('button','wcinfo','ⓘ'); infoB.type='button'; infoB.setAttribute('aria-label',T('Τι δείχνει η κάρτα και από πού είναι τα δεδομένα','What the card shows and where the data comes from'));
  infoB.addEventListener('click',function(){ try{ Wt().info(); }catch(e){} }); staleEl=mk('span','wcstale','⚠ '+T('παλιά δεδομένα','old data')); staleEl.hidden=true; hd.append(hdL,staleEl,hdR,infoB);
  ver=mk('button','wcver'); ver.type='button'; ver.addEventListener('click',function(){ try{ Wt().limSheet(); }catch(e){} });
  nums=mk('div','wcnums');
  zone=mk('div','wczone'); zone.tabIndex=0; zone.setAttribute('role','slider'); zone.setAttribute('aria-label',T('Ώρα πρόγνωσης στον χάρτη','Forecast hour on the map')); zone.setAttribute('aria-valuemin','0');
  cv=mk('canvas','wccv'); cv.setAttribute('aria-hidden','true'); zone.append(cv,mk('i','wcptr'));
  scaleEl=mk('div','wcscale'); scaleEl.setAttribute('data-l',T('Χρώμα χάρτη','Map colour'));
  var cr=mk('a','wccred','Weather data by Open-Meteo.com'); cr.href='https://open-meteo.com/'; cr.target='_blank'; cr.rel='noopener'; cr.addEventListener('click',function(e){ if(window.AKN&&window.AKN.openExternal){ e.preventDefault(); try{ window.AKN.openExternal('https://open-meteo.com/'); }catch(x){} } }); /* ανοιχτή κάρτα: η γραμμή πηγής του χάρτη κρύβεται (θα έπεφτε πάνω στο βάθος του σταυρού) και η αναφορά μπαίνει εδώ */
  openEl.append(hd,ver,nums,zone,scaleEl,cr);
  var row=mk('div','wcrow');
  pb=mk('button','wcplay'); pb.type='button'; pb.addEventListener('click',function(){ tapK=-1; try{ Wt().play(); }catch(e){} sync(); setTimeout(sync,80); });
  daysEl=mk('div','wcdays'); daysEl.setAttribute('role','group'); daysEl.setAttribute('aria-label',T('Μέρες · άγγιξε μια μέρα για λεπτομέρειες','Days · tap a day for details'));
  for(var k=0;k<7;k++){ (function(k){ var b=mk('button','wcday'); b.type='button'; b.addEventListener('click',function(){ dayTap(k); }); dayB.push(b); daysEl.append(b); })(k); }
  nowB=mk('button','wcnow'); nowB.type='button'; nowB.addEventListener('click',function(){ tapK=-1; try{ Wt().now(); }catch(e){} sync(); });
  row.append(pb,daysEl,nowB); var top=mk('div','wctop'); top.append(winL,hand); el.append(top,openEl,row); document.body.append(el);
  touch();
  try{ new ResizeObserver(function(){ hVar(); if(open) drawStrip(); }).observe(el); }catch(e){} }
function hVar(){ var h=on&&el&&!el.hidden?Math.round(el.getBoundingClientRect().height):0; if(h===lastH) return; lastH=h; document.documentElement.style.setProperty('--wxcardh',h+'px'); try{ if(B.colPos) B.colPos(); }catch(e){} try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} }
function setOpen(v){ v=!!v; if(!v) tapK=-1; if(v===open) return; open=v; openKey=''; if(el){ el.classList.toggle('open',open); openEl.hidden=!open; } document.body.classList.toggle('wxcardopen',open&&on); paint(); hVar(); }
/* άγγιγμα σε μέρα: ανοίγει την κάρτα στη μέρα αυτή· ξανά στην ίδια μέρα → μαζεύει. Πάει στην ώρα που αρχίζει να χαλάει· αλλιώς σήμερα = τώρα, άλλη μέρα = 10:00 */
function dayTap(k){ var d=D[k], W=Wt(); if(!d||!W) return; var c=W.cur&&W.cur(), sel=!!(c&&dayStart(c.ms)===d.ms);
  if(open&&(sel||tapK===k)){ tapK=-1; setOpen(false); return; } tapK=-1; /* tapK: μέρα πέρα από το τέλος των δεδομένων δεν γίνεται «επιλεγμένη»· το δεύτερο άγγιγμα πρέπει πάλι να μαζεύει */
  if(!sel){ try{ if(d.storm&&d.sms!=null) W.to(d.sms); else if(d.hms!=null&&d.lv>0&&(k>0||d.at!=null)) W.to(d.hms); else if(k===0) W.now(); else W.to(hourOf(d.ms,10)); }catch(e){} }
  try{ var c2=W.cur(); if(!c2||dayStart(c2.ms)!==d.ms) tapK=k; }catch(e){} /* η μέρα δεν έγινε «επιλεγμένη» (πέρα από το τέλος των δεδομένων): το επόμενο άγγιγμά της μαζεύει */
  setOpen(true); sync(); }
/* ---------- ζωγραφική ---------- */
function check(){ var W=Wt(), want=enabled()&&eligible()&&!!(W&&W.active&&W.active()); if(want){ try{ want=W.axis().wh.length>0; }catch(e){ want=false; } } /* μόνο Βροχή / Σύννεφα χωρίς άνεμο ή κύμα: δεν υπάρχει κρίση ορίων → μένει η παλιά πάνω κάρτα με την ταινία του ραντάρ */ if(want===on) return on; on=want; if(on&&!el) build(); if(el) el.hidden=!on; document.body.classList.toggle('wxcardon',on); if(!on){ rowKey=openKey=''; drag=null; } document.body.classList.toggle('wxcardopen',on&&open); hVar();
  try{ if(W&&W.check) setTimeout(function(){ try{ B.wxTopPaint&&B.wxTopPaint(); }catch(e){} },30); }catch(e){} return on; }
function paint(){ raf=0; if(!check()) return; var W=Wt(), s=null, c=null, i=-1; try{ s=W.series(); c=W.cur(); i=W.idx(); }catch(e){ s=null; }
  var now=n0(), U=B.wxUnc;
  D=s?model(s,now,function(j){ return lvAt(s,j); },function(ms){ return U&&U.at?U.at(ms,now):{ind:false}; },function(ms){ try{ return W.stormDay(s,ms); }catch(e){ return false; } }):[];
  SDAY={}; D.forEach(function(d){ if(d.storm) SDAY[d.ms]=1; }); var sk=Object.keys(SDAY).join(','); if(sk!==sdKey){ sdKey=sk; try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} } /* ο σταυρός ρωτά το stormDay: ξαναζωγραφίζεται όταν αλλάζουν οι μέρες καταιγίδας */
  var staleR=isStale(W);
  var selDay=c?dayStart(c.ms):-1, key=[EN?1:0,selDay,open?1:0,staleR?1:0].concat(D.map(function(d){ return d.ms+':'+d.segs.join('')+d.lv+d.k+(d.at==null?'':d.at)+(d.ind?'i':'')+(d.sd?'s':'')+(d.storm?'t':''); })).join('|');
  if(key!==rowKey){ rowKey=key; for(var k=0;k<7;k++){ var b=dayB[k], d=D[k]; if(!d){ b.hidden=true; continue; } b.hidden=false; var sy=daySym(d), sel=d.ms===selDay; if(staleR&&sy.c==='ok'||staleR&&sy.c==='okind') sy={t:'?',h:null,c:'na'}; /* παλιά δεδομένα: κανένα «✓» */
      b.className='wcday'+(sel?' sel':'')+(d.ind?' ind':''); b.setAttribute('aria-pressed',String(sel)); b.setAttribute('aria-expanded',String(sel&&open)); b.setAttribute('aria-label',daySay(d));
      b.innerHTML='<b>'+esc(htxt(d.ms+12*HR,false))+'</b><span class="wcs '+sy.c+'">'+symHtml(sy)+'</span><i class="wcbar">'+d.segs.map(function(v){ return '<u class="'+(v===2?'l2':v===1?'l1':v===0?'l0':v===-2?'lp':'ln')+'"></u>'; }).join('')+'</i>'; } }
  var pl=false, isNow=true; try{ pl=!!W.playing(); isNow=!!W.atNow(); }catch(e){}
  var pk=pl?'1':'0'; if(pb._k!==pk){ pb._k=pk; pb.innerHTML=pl?svg('M8 5v14M16 5v14'):svg('M8 5l11 7-11 7z'); pb.setAttribute('aria-label',pl?T('Παύση','Pause'):T('Αναπαραγωγή ωρών','Play the hours')); pb.setAttribute('aria-pressed',String(pl)); }
  pb.disabled=!s;
  var nk=isNow||!c?'now':String(c.ms)+(c.obs?'o':''); if(nowB._k!==nk){ nowB._k=nk; if(isNow||!c){ nowB.className='wcnow dim'; nowB.textContent=T('Τώρα','Now'); nowB.setAttribute('aria-label',T('Ο χάρτης δείχνει την τρέχουσα ώρα','The map shows the current hour')); }
    else { var d2=new Date(c.ms); nowB.className='wcnow'; nowB.innerHTML='<b>'+esc(htxt(c.ms,false))+'</b><span>'+pad(d2.getHours())+':'+pad(d2.getMinutes())+'</span>'; nowB.setAttribute('aria-label',T('Ο χάρτης δείχνει ','The map shows ')+htxt(c.ms,true)+T(' · πάτα για επιστροφή στο τώρα',' · tap to go back to now')); } }
  hand.setAttribute('aria-expanded',String(open)); hand.setAttribute('aria-label',open?T('Μάζεμα της κάρτας καιρού','Collapse the weather card'):T('Άνοιγμα της κάρτας καιρού: τιμές και ώρες','Open the weather card: values and hours'));
  if(open) paintOpen(W,s,c,i,now); hVar(); }
function isStale(W){ try{ return /παλιά δεδομένα|old data/.test(W.src()); }catch(e){ return false; } }
function cell(lab,val,unit,cls,pre){ return '<span class="wcn'+(cls?' '+cls:'')+'"><i>'+esc(lab)+'</i><b>'+(pre||'')+esc(val)+(unit?'<u>'+esc(unit)+'</u>':'')+'</b></span>'; }
function split(t){ var m=/^(\S+)\s+(.+)$/.exec(String(t)); return m?[m[1],m[2]]:[String(t),'']; }
function st(v,l){ return v==null||!(l>0)?'':v>l?'bad':v>0.8*l?'warn':''; }
function paintOpen(W,s,c,i,now){ var U=B.wxUnc, x=null; try{ x=W.ext(); }catch(e){}
  var has=!!(s&&c&&i>=0), ms=c?c.ms:now, past=has&&s.ms[i]<now&&!(x&&x.obs), isNow=true; try{ isNow=!!W.atNow(); }catch(e){}
  var ind=false; try{ ind=!!(U&&U.at&&!past&&U.at(ms,now).ind); }catch(e){}
  var q=has?lvAdj(s,i):{lv:-1,k:''}, L=has?W.limOf(s,i):{wind:0,gust:0,wave:0}, um=has&&q.lv>0&&!ind&&q.k!=='sday'?untilMs(s,i,function(j){ return lvAdj(s,j); }):null, okT='', why='';
  if(has&&q.lv===0){ try{ okT=W.okUntil(s); }catch(e){} } if(has&&q.lv>0&&(q.k==='miss'||q.k==='')){ try{ why=W.why(s,i); }catch(e){} }
  try{ if(typeof um==='number'&&U&&U.at&&U.at(um,now).ind) um=null; }catch(e){}
  var v=has?verdict({past:past,lv:q.lv,k:q.k,w:s.w[i],g:s.g[i],h:s.h[i],tp:s.tp[i],L:L,until:um==='night'?'night':um!=null?htxt(um,true):'',ok:okT,why:why}):{cls:'na',txt:T('Φόρτωση…','Loading…')};
  if(has&&!past&&isStale(W)){ if(q.lv===0) v={cls:'na',txt:'? '+T('Παλιά δεδομένα · δεν δίνεται «✓». Χρειάζεται σύνδεση.','Old data · no “✓” is given. A connection is needed.')}; else if(um!=null) v=verdict({past:false,lv:q.lv,k:q.k,w:s.w[i],g:s.g[i],h:s.h[i],tp:s.tp[i],L:L,until:'',ok:'',why:why}); } /* παλιά δεδομένα: ούτε «✓» ούτε «μέσα στα όρια από …» */
  if(has&&!past&&q.lv>0&&q.k!=='storm'&&q.k!=='sday'&&SDAY[dayStart(ms)]) v={cls:v.cls,txt:v.txt+' · '+BOLT+' '+T('καταιγίδα αυτή τη μέρα','thunderstorm on this day')};
  var badge=x&&x.obs?(x.kind==='rain'?T('ΡΑΝΤΑΡ','RADAR'):T('ΔΟΡΥΦΟΡΟΣ','SATELLITE'))+' · '+x.ago:(past?T('ΠΕΡΑΣΕ','PAST'):isNow?T('ΤΩΡΑ','NOW'):T('ΠΡΟΓΝΩΣΗ','FORECAST'))+' · '+htxt(ms,true)+(ind?T(' · ενδεικτικό',' · indicative'):'');
  var srcT=''; try{ srcT=W.src(); }catch(e){} var stale=/παλιά δεδομένα|old data/.test(srcT);
  srcT=(has?T('Όρια ','Limits ')+wtxt(L.wind)+' · '+T('ριπές ','gusts ')+wtxt(L.gust)+' · '+vtxt(L.wave):'');
  var cur=null; if(has&&isNow){ try{ var cc=B.crossLL||(B.crossAt&&B.crossAt()); cur=cc&&B.curNear?B.curNear(cc.lat,cc.lng):null; }catch(e){} }
  var parts=[];
  if(has){ var wp=split(wtxt(s.w[i]!=null?s.w[i]:0)), ar=B.arrowSvg&&s.d[i]!=null?'<em class="wca" aria-hidden="true">'+B.arrowSvg(((s.d[i]+180)%360+360)%360,'currentColor',18)+'</em>':'';
    var C8=B.COMP8, dl=C8&&s.d[i]!=null?T('Άνεμος από ','Wind from ')+C8[Math.round((((s.d[i]%360)+360)%360)/45)%8]:T('Άνεμος','Wind');
    parts.push(s.w[i]!=null?cell(dl,wp[0],wp[1],st(s.w[i],L.wind),ar):cell(T('Άνεμος','Wind'),'–',''));
    if(s.g[i]!=null){ var gp=split(wtxt(s.g[i])); parts.push(cell(T('Ριπές','Gusts'),gp[0],gp[1],st(s.g[i],L.gust))); } else parts.push(cell(T('Ριπές','Gusts'),'–',''));
    if(s.h[i]!=null){ var hp=split(vtxt(s.h[i])); parts.push(cell(T('Κύμα','Waves'),hp[0],hp[1],st(s.h[i],L.wave))); } else parts.push(cell(T('Κύμα','Waves'),'–',''));
    if(x&&x.kind==='rain'&&x.v&&x.v.p!=null) parts.push(cell(T('Βροχή','Rain'),num(x.v.p,1),'mm',''));
    else if(cur&&cur.kn!=null) parts.push(cell(T('Ρεύμα','Current'),num(cur.kn,1),'kn','',B.arrowSvg&&cur.dir!=null?'<em class="wca" aria-hidden="true">'+B.arrowSvg(((cur.dir%360)+360)%360,'currentColor',18)+'</em>':''));
    else parts.push(s.tp[i]>=2?cell(T('Περ. κύματος','Wave period'),String(Math.round(s.tp[i])),'s',''):cell(T('Περ. κύματος','Wave period'),'–','')); }
  var key=[badge,srcT,stale?1:0,v.cls,v.txt,parts.join('')].join('§');
  if(key!==openKey){ openKey=key; hdL.textContent=badge; hdL.className='wchl'+(past?' past':isNow?' now':''); hdR.textContent=srcT; staleEl.hidden=!stale; ver.className='wcver '+v.cls; ver.textContent=v.txt;
    ver.setAttribute('aria-label',(EN?v.txt:v.txt.replace(/(\d)\.(\d)/g,'$1,$2'))+T(' · πάτα για τα όριά σου',' · tap for your limits')); nums.innerHTML=parts.join(''); }
  try{ var sc=document.querySelector('.wxtop .wtscale'), h2=sc?sc.innerHTML:''; if(scaleEl._h!==h2){ scaleEl._h=h2; scaleEl.innerHTML=h2; scaleEl.hidden=!h2; } }catch(e){}
  if(has){ zone.setAttribute('aria-valuemax',String(s.ms.length-1)); zone.setAttribute('aria-valuenow',String(i)); zone.setAttribute('aria-valuetext',htxt(ms,true)+', '+(EN?v.txt:v.txt.replace(/(\d)\.(\d)/g,'$1,$2'))); }
  drawStrip(s,c,now); }
function css(v,f){ try{ var x=getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x||f; }catch(e){ return f; } }
var COL={0:'#12804F',1:'#F5C542',2:'#C62828'};
function cssE(v,f){ try{ var x=getComputedStyle(el).getPropertyValue(v).trim(); return x||f; }catch(e){ return f; } }
function drawStrip(s,c,now){ if(!open||!cv||!zone) return; var W=Wt(); if(!s){ try{ s=W.series(); c=W.cur(); }catch(e){} } if(now==null) now=n0();
  var r=zone.getBoundingClientRect(), Wd=Math.max(10,Math.round(r.width)), Hd=Math.max(10,Math.round(r.height)), dpr=Math.min(window.devicePixelRatio||1,2);
  if(cv.width!==Wd*dpr||cv.height!==Hd*dpr){ cv.width=Wd*dpr; cv.height=Hd*dpr; cv.style.width=Wd+'px'; cv.style.height=Hd+'px'; }
  var g=cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,Wd,Hd); if(!s||!c) return;
  var pph=Wd/VIS, px=Wd*PTR, LAB=15, TOP=18, NIGHT=cssE('--wc-night','#8E99BD'), RED=cssE('--wc-bar2','#C62828'), BB=Hd-LAB, BH=BB-TOP, MAXR=1.25, ink=css('--wt-ink','#0B1B24'), RGB=css('--wt-rgb','11,27,36'), F=css('--font','system-ui,sans-serif'), U=B.wxUnc;
  function X(m){ return px+(m-c.ms)/HR*pph; }
  var yL=BB-BH*(1/MAXR), prev=-9, bw=Math.max(3,pph-2.5); g.font='700 12px '+F; var LW=g.measureText(T('όριό σου','your limit')).width;
  for(var i=0;i<s.ms.length;i++){ var m=s.ms[i], x=X(m); if(x<-pph||x>Wd+pph) continue; var q=lvAdj(s,i), L=W.limOf(s,i), rt=ratio(s.w[i],s.g[i],s.h[i],L), past=m<now, ind=false; try{ ind=!!(U&&U.at&&U.at(m,now).ind); }catch(e){}
    if(s.night&&s.night[i]){ g.fillStyle=css('--wt-night','rgba(11,27,36,.12)'); g.fillRect(x-pph/2,TOP-2,pph+0.5,BB-TOP+2); }
    if(ind&&!past){ g.fillStyle='rgba('+RGB+',.07)'; g.fillRect(x-pph/2,TOP-2,pph+0.5,BB-TOP+2); g.strokeStyle='rgba('+RGB+',.16)'; g.lineWidth=1; g.beginPath(); g.moveTo(x-pph/2,BB); g.lineTo(x+pph/2,TOP-2); g.stroke(); }
    var bh=Math.max(3,Math.min(rt,MAXR)/MAXR*BH), col=past||q.lv<0?'rgba('+RGB+',.32)':q.k==='night'?NIGHT:q.lv===2?RED:COL[q.lv]; /* νύχτα με καιρό μέσα στα όρια: σκούρο μπλε, όχι κεχριμπαρί (κανόνας Dinos) */
    g.fillStyle=col; g.fillRect(x-bw/2,BB-bh,bw,bh);
    if(past){ g.save(); g.beginPath(); g.rect(x-bw/2,BB-bh,bw,bh); g.clip(); g.strokeStyle=css('--wt-bg','#fff'); g.lineWidth=1.2; for(var k=-bh;k<bw+bh;k+=4){ g.beginPath(); g.moveTo(x-bw/2+k,BB); g.lineTo(x-bw/2+k+bh,BB-bh); g.stroke(); } g.restore(); }
    var lvS=past?-9:q.k==='night'?1.5:q.lv; if(lvS>=1&&lvS!==prev&&x>=9&&x<=Wd-LW-12&&Math.abs(x-px)>9){ /* σημάδι στην αρχή κάθε διαστήματος· όχι μισοκομμένο στην άκρη, όχι κάτω από την ετικέτα «όριό σου», όχι πάνω στον δείκτη */
      var mc=q.k==='night'?ink:lvS===2?cssE('--wc-bad','#B3261E'):cssE('--wc-warn','#8A5A00'), my=Math.max(12,Math.min(BB-bh-3,yL-5)), bolt=q.k==='storm'||q.k==='cap'||q.k==='sday';
      g.font='800 13px '+F; g.fillStyle=mc; g.textAlign='center';
      if(bolt){ var k2=13/24, bx=x-(q.k==='storm'?0:4); g.save(); g.translate(bx-12*k2,my-11-0.5); g.scale(k2,k2); g.beginPath(); g.moveTo(13,2); g.lineTo(4,14); g.lineTo(10,14); g.lineTo(9,22); g.lineTo(18,10); g.lineTo(12,10); g.closePath(); g.fill(); g.restore(); if(q.k!=='storm') g.fillText('?',x+5,my); }
      else g.fillText(lvS===2?'✕':q.k==='night'?'☾':'!',x,my); } prev=lvS; }
  /* γραμμή ορίου */
  g.setLineDash([5,3]); g.strokeStyle='rgba('+RGB+',.9)'; g.lineWidth=1.8; g.beginPath(); g.moveTo(0,yL); g.lineTo(Wd,yL); g.stroke(); g.setLineDash([]);
  g.font='700 12px '+F; g.textAlign='right'; var lt=T('όριό σου','your limit'), tw=g.measureText(lt).width; g.fillStyle=css('--wt-bg','#fff'); g.fillRect(Wd-tw-8,yL-7,tw+8,14); g.fillStyle='rgba('+RGB+',.85)'; g.fillText(lt,Wd-3,yL+4);
  /* ώρες και μέρες */
  g.textAlign='center'; var h0=Math.ceil((c.ms-px/pph*HR)/HR)*HR, h1=c.ms+(Wd-px)/pph*HR;
  for(var m2=h0;m2<=h1;m2+=HR){ var d=new Date(m2), H=d.getHours(), x2=X(m2); if(H===0){ g.fillStyle='rgba('+RGB+',.45)'; g.fillRect(x2-pph/2,TOP-2,1,BB-TOP+2); g.font='800 12px '+F; g.fillStyle=ink; if(x2+4<Wd-22){ g.textAlign='left'; g.fillText(htxt(m2,false),x2-pph/2+3,Hd-2); g.textAlign='center'; } continue; }
    if(H%3||x2<10||x2>Wd-10||(H<3)) continue; g.font='600 12px '+F; g.fillStyle='rgba('+RGB+',.85)'; g.fillText(pad(H),x2,Hd-2); }
  /* τώρα */
  var xn=X(now); if(xn>-4&&xn<Wd+4){ g.fillStyle=css('--accent','#CC4521'); g.beginPath(); g.moveTo(xn-4,TOP-8); g.lineTo(xn+4,TOP-8); g.lineTo(xn,TOP-2); g.closePath(); g.fill(); } }
/* ---------- σύρσιμο, άγγιγμα, πληκτρολόγιο ---------- */
function range(){ var s=null; try{ s=Wt().series(); }catch(e){} return s&&s.ms.length?[s.ms[0],s.ms[s.ms.length-1]]:null; }
function goMs(ms){ tapK=-1; var R=range(); if(!R) return; ms=Math.max(R[0],Math.min(R[1],ms)); try{ Wt().to(ms); }catch(e){} sync(); }
function touch(){
  zone.addEventListener('pointerdown',function(e){ if(drag||e.button) return; var c=null; try{ c=Wt().cur(); }catch(x){} if(!c) return; drag={x:e.clientX,ms:c.ms,last:c.ms,moved:false,id:e.pointerId}; try{ zone.setPointerCapture(e.pointerId); }catch(x){} });
  zone.addEventListener('pointermove',function(e){ if(!drag||e.pointerId!==drag.id) return; var dx=e.clientX-drag.x, pph=zone.getBoundingClientRect().width/VIS; if(Math.abs(dx)>6) drag.moved=true; if(!drag.moved) return;
    var t=drag.ms-Math.round(dx/pph)*HR; if(t!==drag.last){ drag.last=t; goMs(t); } });
  function end(e){ if(!drag||e.pointerId!==drag.id) return; var d=drag; drag=null; try{ zone.releasePointerCapture(e.pointerId); }catch(x){}
    if(!d.moved&&e.type==='pointerup'){ var r=zone.getBoundingClientRect(), pph=r.width/VIS; goMs(d.ms+Math.round((e.clientX-r.left-r.width*PTR)/pph)*HR); } }
  zone.addEventListener('pointerup',end); zone.addEventListener('pointercancel',end); zone.addEventListener('lostpointercapture',function(){ drag=null; });
  zone.addEventListener('keydown',function(e){ var c=null; try{ c=Wt().cur(); }catch(x){} if(!c) return; var k=e.key, d=k==='ArrowRight'||k==='ArrowUp'?1:k==='ArrowLeft'||k==='ArrowDown'?-1:k==='PageUp'?24:k==='PageDown'?-24:0;
    if(k==='Home'){ e.preventDefault(); tapK=-1; try{ Wt().now(); }catch(x){} sync(); return; } if(!d) return; e.preventDefault(); goMs(c.ms+d*HR); }); }
function sync(){ if(raf) return; raf=requestAnimationFrame(paint); }
['alkyon-windhour','alkyon-tl','alkyon-wxchange','alkyon-windstop','alkyon-units','alkyon-limits','resize'].forEach(function(n){ window.addEventListener(n,function(){ if(n==='alkyon-units'||n==='alkyon-limits') rowKey=openKey=''; sync(); }); });
try{ new MutationObserver(function(){ sync(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
setInterval(function(){ if(on||enabled()) sync(); },4000);
B.wxCard={stormDay:function(ms){ return on&&!!SDAY[dayStart(ms)]; },_until:untilMs,sync:sync,on:function(){ return on; },open:function(){ return on&&open; },setOpen:setOpen,_model:model,_daySym:daySym,_verdict:verdict,_ratio:ratio,_days:function(){ return D; },SEG:SEG};
})();
