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
var VIS=36, ptrEl=null, el=null, l1=null, src=null, zone=null, cv=null, bub=null, pb=null, nowB=null, scale=null, hdr=null, info=null;
var on=false, pos=0, S0=null, drag=null, fling=0, lastHi=-1, ser=null, serKey='', pfc=null, pfKey='', pfAt=0, pfBusy=false, mvT=0;
function W(){ return window.AlkyonWindMap; }
function SS(){ return window.AlkyonSeaState; }
function U(){ return window.AlkyonUnits; }
function bc(c){ return document.body.classList.contains(c); }
function windOn(){ var w=W(); return !!(w&&w.shown&&w.shown()); }
function seaOn(){ return bc('ndsea'); }
function wxAny(){ var w=W(); return !!(w&&w.on&&w.on())&&(windOn()||seaOn()); }
/* πότε φαίνεται: καθαρός χάρτης, άνεμος ή κύμα ανοιχτό, όχι σε έξοδο (εκεί η κάρτα έρχεται στο m-topcard-trip) */
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton'); }
/* m-topcard-trip: σε έξοδο η ίδια κάρτα (όχι ξεχωριστό πάνελ): καιρός στη θέση του σκάφους, γραμμή ορίων, Speed/Back by· η ταινία μόνο με πάτημα */
function trip(){ return bc('ontrip')||bc('maptrip'); }
var sayEl=null, said5=false, stripOpen=false, idleT=0, idleEnd=0, cdT=0, lim=null, panelSlot=null, openB=null, cdEl=null;
function collapsed(){ if(trip()) return !stripOpen; return B.ls.get('alkyon-v4-wxtopc',false)===true; }
var COMP=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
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
function level(L,w,g,h,tp,code){ if(w==null&&h==null) return -1;
  if((w!=null&&w>L.wind)||(g!=null&&g>L.gust)||(h!=null&&h>L.wave)||(code!=null&&code>=95)) return 2;
  if((w!=null&&w>0.8*L.wind)||(g!=null&&g>0.8*L.gust)||(h!=null&&h>0.8*L.wave)||(h!=null&&tp>0&&tp<4&&h>=0.5*L.wave)) return 1; return 0; }
B.wxTopLevel=level; /* για τα tests */
function cross(){ var c=null; try{ c=B.crossLL||(B.crossAt&&B.crossAt()); }catch(e){} if(!c){ try{ c=window.AlkyonCore.map().getCenter(); }catch(e){} } return c; }
/* σειρά ωρών στον σταυρό: άνεμος από το πλέγμα του χάρτη (ίδιο με το χρώμα και τα σωματίδια), κύμα από τα μοντέλα του χάρτη (ίδιο με το χρώμα
   και τις ισοϋψείς: «ένα νούμερο κύματος παντού»), ριπές/καταιγίδα από την πρόγνωση σημείου (ίδια με την Πρόγνωση). */
function series(){ var w=W(); if(!w||!w.hours) return null; var hs=w.hours()||[]; if(!hs.length) return null; var c=cross(); if(!c) return null;
  var key=c.lat.toFixed(3)+','+c.lng.toFixed(3)+'|'+hs[0]+'|'+hs.length+'|'+(pfc?pfAt:0)+'|'+(SS()&&window.__ndSeaRegs?window.__ndSeaRegs.length+':'+((window.__ndSeaRegs[0]||{}).waves||[]).length:0);
  if(ser&&serKey===key) return ser;
  var o={t:hs,ms:hs.map(msOf),w:[],d:[],g:[],h:[],tp:[],hd:[],code:[],lv:[],night:[],lat:c.lat,lon:c.lng};
  for(var i=0;i<hs.length;i++){ var v=null; try{ v=w.sampleAt(c.lat,c.lng,i); }catch(e){} o.w.push(v?v.sp:null); o.d.push(v?v.dir:null); o.night.push(sunAlt(o.ms[i]+1800000,c.lat,c.lng)<-0.833); }
  var sw=null; try{ sw=SS()&&SS().seriesAt?SS().seriesAt(c.lat,c.lng):null; }catch(e){}
  var wi={}; if(sw) sw.t.forEach(function(t,k){ wi[String(t).slice(0,13)]=k; });
  var pm={}; if(pfc&&pfc.days){ var tz=Number.isFinite(+pfc.tz)?+pfc.tz:0; pfc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q&&q.t) pm[Date.parse(q.t.slice(0,13)+':00:00Z')-tz*60000]=q; }); }); }
  var L=lims();
  for(var j=0;j<hs.length;j++){ var k=wi[String(hs[j]).slice(0,13)], q=pm[o.ms[j]];
    o.h.push(k!=null?sw.h[k]:null); o.tp.push(k!=null?sw.tp[k]:null); o.hd.push(k!=null?sw.dir[k]:null);
    o.g.push(q&&q.gust!=null?q.gust:null); o.code.push(q&&q.code!=null?q.code:null);
    o.lv.push(level(L,o.w[j],o.g[j],o.h[j],o.tp[j],o.code[j])); }
  ser=o; serKey=key; return o; }
/* πρόγνωση σημείου για ριπές (7 μέρες, ίδια με την Πρόγνωση)· μία ανά ~5 km και 30′ */
function pfLoad(){ var c=cross(); if(!c||!window.PF||!PF.getForecast||pfBusy||navigator.onLine===false) return; var k=(Math.round(c.lat*20)/20)+','+(Math.round(c.lng*20)/20);
  if(k===pfKey&&Date.now()-pfAt<30*60000) return; pfBusy=true;
  PF.getForecast(c.lat,c.lng,undefined,{days:7}).then(function(fc){ pfBusy=false; if(fc&&fc.days){ pfc=fc; pfKey=k; pfAt=Date.now(); ser=null; paint(); } }).catch(function(){ pfBusy=false; pfKey=k; pfAt=Date.now()-25*60000; }); }
/* ---------- DOM ---------- */
function mk(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function build(){
  el=mk('div','wxtop'); el.setAttribute('role','region'); el.setAttribute('aria-label',T('Καιρός στον σταυρό','Weather at the crosshair')); el.hidden=true;
  hdr=mk('button','wthd'); hdr.type='button'; hdr.setAttribute('aria-expanded','true'); hdr.setAttribute('aria-label',T('Καιρός στον σταυρό · πάτα για μάζεμα','Weather at the crosshair · tap to collapse'));
  l1=mk('span','wtl1'); var chev=mk('span','wtchev'); chev.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'; hdr.append(l1,chev);
  hdr.addEventListener('click',function(){ if(trip()){ if(!(B.meSheet&&B.meSheet())&&!stripOpen&&wxAny()) setStrip(true); return; } B.ls.set('alkyon-v4-wxtopc',!collapsed()); layout(); });
  var srow=mk('div','wtsrc'); src=mk('span','wtsrct'); info=mk('button','wtinfo','ⓘ'); info.type='button'; info.setAttribute('aria-label',T('Τι δείχνει η κάρτα και από πού είναι τα δεδομένα','What the card shows and where the data comes from')); info.addEventListener('click',sheet); srow.append(src,info);
  var tr=mk('div','wttrack');
  pb=mk('button','wtplay'); pb.type='button'; pb.addEventListener('click',function(){ var w=W(); if(!w) return; if(w.playing&&w.playing()) w.pause(); else w.play&&w.play(); setTimeout(paint,30); });
  nowB=mk('button','wtnow',T('Τώρα','Now')); nowB.type='button'; nowB.setAttribute('aria-label',T('Πίσω στην τρέχουσα ώρα','Back to the current hour')); nowB.addEventListener('click',function(){ var w=W(); stopFling(); if(w&&w.goto){ if(w.pause) w.pause(); w.goto(w.nowIdx()); } });
  zone=mk('div','wtzone'); zone.tabIndex=0; zone.setAttribute('role','slider'); zone.setAttribute('aria-label',T('Ώρα πρόγνωσης στον χάρτη','Forecast hour on the map')); zone.setAttribute('aria-valuemin','0');
  bub=mk('span','wtbub'); ptrEl=mk('i','wtptr'); var ptr=ptrEl; cv=mk('canvas','wtcv'); cv.setAttribute('aria-hidden','true'); zone.append(cv,ptr,bub);
  tr.append(pb,zone,nowB);
  scale=mk('div','wtscale'); scale.setAttribute('aria-hidden','true');
  lim=mk('div','wtlim'); lim.setAttribute('role','status'); lim.hidden=true;
  openB=mk('button','wtopen'); openB.type='button'; openB.addEventListener('click',function(){ setStrip(!stripOpen); });
  cdEl=mk('span','wtcd'); cdEl.setAttribute('aria-hidden','true'); srow.append(cdEl); sayEl=mk('span','wtsay'); sayEl.setAttribute('aria-live','polite'); sayEl.setAttribute('role','status'); srow.append(sayEl);
  panelSlot=mk('div','wtpanel');
  var lrow=mk('div','wtlrow'); lrow.append(lim,openB);
  el.append(hdr,lrow,srow,tr,scale,panelSlot); document.body.append(el);
  el.addEventListener('pointerdown',function(){ if(stripOpen) idle(); },true); el.addEventListener('keydown',function(){ if(stripOpen) idle(); },true);
  touch(); keys();
  try{ new ResizeObserver(function(){ paint(); posVar(); }).observe(el); }catch(e){}
}
function posVar(){ var r=el&&!el.hidden?el.getBoundingClientRect():null; document.documentElement.style.setProperty('--wxtoph',r?Math.round(r.bottom)+'px':'0px'); try{ if(B.colPos) B.colPos(); }catch(e){} } /* η στήλη κουμπιών ακολουθεί αμέσως το ύψος της κάρτας */
function layout(){ if(!el) return; var c=collapsed(); el.classList.toggle('col',c); hdr.setAttribute('aria-expanded',String(!c)); hdr.setAttribute('aria-label',c?T('Καιρός στον σταυρό · πάτα για ταινία ώρας','Weather at the crosshair · tap for the time strip'):T('Καιρός στον σταυρό · πάτα για μάζεμα','Weather at the crosshair · tap to collapse')); paint(); setTimeout(posVar,30); setTimeout(function(){ try{ B.crossAt&&B.crossAt(); }catch(e){} },60); }
/* ---------- ενεργοποίηση ---------- */
function check(){ var want=eligible()&&(trip()||wxAny()); if(el) el.classList.toggle('trip',trip()); if(!trip()&&stripOpen){ stripOpen=false; clearIdle(); } if(want===on) return; on=want; if(on&&!el) build(); if(el) el.hidden=!on; document.body.classList.toggle('wxtopon',on);
  var D=document.getElementById('ndMapDock'); if(D&&D._sync) D._sync();
  if(on){ ser=null; lastHi=-1; layout(); pfLoad(); } else { stopFling(); posVar(); }
  try{ window.dispatchEvent(new Event('resize')); }catch(e){} }
/* σε έξοδο: η ταινία ανοίγει με «Τώρα ▾»· 20″ αφού σταματήσεις να την αγγίζεις γυρίζει μόνη της στο «Τώρα» και κλείνει (ορατή αντίστροφη μέτρηση + ανακοίνωση) */
var IDLE=20000;
function clearIdle(){ clearTimeout(idleT); clearInterval(cdT); idleT=0; cdT=0; if(cdEl) cdEl.textContent=''; }
function idle(){ clearIdle(); if(!stripOpen||!trip()) return; idleEnd=Date.now()+IDLE; said5=false; cdTick(); cdT=setInterval(cdTick,1000); idleT=setTimeout(function(){ backNow(true); },IDLE); }
function say(t){ if(sayEl){ sayEl.textContent=''; setTimeout(function(){ sayEl.textContent=t; },50); } }
function cdTick(){ var s=Math.max(0,Math.ceil((idleEnd-Date.now())/1000)); if(cdEl) cdEl.textContent=T('Επιστροφή στο τώρα σε ','Back to now in ')+s+'″'; if(s===5&&!said5){ said5=true; say(T('Επιστροφή στο τώρα σε 5 δευτερόλεπτα','Back to now in 5 seconds')); } } /* TalkBack: μόνο αρχή, 5″ και επιστροφή — όχι κάθε δευτερόλεπτο */
function backNow(auto){ var w=W(); clearIdle(); stopFling(); if(w&&w.goto){ if(w.pause) w.pause(); w.goto(w.nowIdx()); } setStrip(false); if(auto&&cdEl){ cdEl.textContent=''; say(T('Ο χάρτης γύρισε στο τώρα.','The map is back to now.')); try{ B.toast(T('Ο χάρτης γύρισε στο τώρα.','The map is back to now.'),2500); }catch(e){} } }
function setStrip(v){ v=!!v&&trip()&&wxAny(); if(v===stripOpen){ layout(); return; } stripOpen=v; if(v){ var w=W(); if(w&&w.goto) w.goto(w.nowIdx()); idle(); say(T('Ταινία ώρας ανοιχτή. Γυρίζει στο τώρα 20 δευτερόλεπτα αφού σταματήσεις.','Time strip open. It returns to now 20 seconds after you stop.')); } else { clearIdle(); var w2=W(); if(w2&&w2.goto&&w2.idx()!==w2.nowIdx()) w2.goto(w2.nowIdx()); } layout(); }
function tripPaint(){ var w=W(), s=series(), hs=w&&w.hours?w.hours()||[]:[], hi=w&&w.idx?w.idx():0, nI=w&&w.nowIdx?w.nowIdx():0, dh=hs.length&&stripOpen?Math.round((msOf(hs[hi])-msOf(hs[nI]))/3600000):0;
  var html='';
  if(stripOpen&&dh&&s){ var dir=s.d[hi], sp=s.w[hi], parts=[]; if(sp!=null) parts.push('<span class="wta">'+(B.arrowSvg&&dir!=null?B.arrowSvg((dir+180)%360,'#fff',18):'')+'</span><b>'+(dir!=null?dn(dir)+' ':'')+windTxt(sp)+'</b>'); if(s.g[hi]!=null&&sp!=null) parts.push(T('ριπές ','gusts ')+windNum(s.g[hi])); if(s.h[hi]!=null) parts.push('<b>'+waveTxt(s.h[hi])+'</b>');
    html=parts.join('<span class="wtsep">·</span>')+'<span class="wtfc">'+T('ΠΡΟΓΝΩΣΗ','FORECAST')+' · '+(dh>0?'+':'−')+Math.abs(dh)+'h</span>'; }
  else { var b=B.mcBarHTML?B.mcBarHTML():''; b=b.replace(/\s*·\s*<em>[\s\S]*?<\/em>/g,'').replace(/<i>\s*·\s*<em>[\s\S]*?<\/em><\/i>/g,'').replace(/<span class="mbl2">\s*<\/span>/,''); /* η προειδοποίηση ορίων έχει δική της γραμμή */ html=b?'<span class="wtnowb">'+T('ΤΩΡΑ','NOW')+'</span>'+b:'<em class="wtld">'+T('Καιρός στη θέση σου · φορτώνει…','Weather at your position · loading…')+'</em>'; } /* ChatGPT: φανερό ότι είναι τώρα, όχι η ώρα της ταινίας */
  if(l1.innerHTML!==html) l1.innerHTML=html; el.classList.toggle('fut',!!dh);
  hdr.setAttribute('aria-label',T('Καιρός στη θέση σου · πάτα για τις επόμενες 6 ώρες','Weather at your position · tap for the next 6 hours'));
  var L0=B.meLimits?B.meLimits():null, txt='', cls='';
  if(L0){ if(L0.now){ txt='⚠ '+T('Εκτός ορίων τώρα · ','Over your limits now · ')+L0.what; cls='no'; }
    else if(L0.at&&L0.beforeDue){ var rb=new Date(L0.ms-30*60000); txt='⚠ '+T('Χαλάει ','Turns bad at ')+L0.at+T(' — γύρνα ως ',' — return by ')+pad(rb.getHours())+':'+pad(rb.getMinutes())+' · '+L0.what; cls='no'; } /* ChatGPT: προθεσμία επιστροφής, όχι μόνο «χαλάει» */
    else if(L0.at){ txt='✓ '+T('Μέσα στα όριά σου ως ','Within your limits until ')+L0.at+T(' · μετά ',' · then ')+L0.what; cls='ok'; }
    else { txt='✓ '+T('Μέσα στα όριά σου τις επόμενες ','Within your limits for the next ')+L0.hrs+T(' ώρες',' hours'); cls='ok'; } }
  lim.hidden=!txt; lim.textContent=txt; lim.className='wtlim'+(cls?' '+cls:'');
  var can=wxAny(); openB.hidden=!can; openB.textContent=stripOpen?T('Κλείσιμο ▴','Close ▴'):T('Τώρα ▾','Now ▾'); openB.setAttribute('aria-expanded',String(stripOpen)); openB.setAttribute('aria-label',stripOpen?T('Κλείσιμο της ταινίας ώρας','Close the time strip'):T('Άνοιγμα της ταινίας ώρας (ο χάρτης δείχνει τώρα)','Open the time strip (the map shows now)'));
  var mp=document.querySelector('.mcpanel'); if(mp&&mp.parentNode!==panelSlot) panelSlot.append(mp); }
B.wxTop={check:check,active:function(){ return on; },series:function(){ return series(); },go:function(d){ var w=W(); if(w&&w.goto) w.goto(w.idx()+d); }};
/* ---------- ζωγραφική ---------- */
function css(v,f){ try{ var x=getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x||f; }catch(e){ return f; } }
function paint(){ if(!on||!el) return; var w=W(); if(!w||!w.hours||!(w.on&&w.on())){ if(trip()) tripPaint(); return; } var hs=w.hours()||[], hi=w.idx?w.idx():0, nI=w.nowIdx?w.nowIdx():0, s=series();
  if(!drag&&!fling) pos=hi;
  if(trip()){ tripPaint(); }
  /* γραμμή 1 */
  var parts=[], dir=s&&s.d[hi], sp=s&&s.w[hi];
  if(sp!=null) parts.push('<span class="wta">'+(B.arrowSvg&&dir!=null?B.arrowSvg((dir+180)%360,'#fff',18):'')+'</span><b>'+(dir!=null?dn(dir)+' ':'')+windTxt(sp)+'</b>');
  if(s&&s.g[hi]!=null&&sp!=null) parts.push(T('ριπές ','gusts ')+windNum(s.g[hi]));
  if(s&&s.h[hi]!=null) parts.push('<b>'+waveTxt(s.h[hi])+'</b>'+(s.tp[hi]>=2?' · '+Math.round(s.tp[hi])+' s':''));
  var dh=hs.length?Math.round((msOf(hs[hi])-msOf(hs[nI]))/3600000):0;
  var badge=dh?'<span class="wtfc">'+T('ΠΡΟΓΝΩΣΗ','FORECAST')+' · '+(dh>0?'+':'−')+Math.abs(dh)+'h</span>':'';
  var err=window.AlkyonWindErr, ld=!hs.length?(err==='offline'?T('Χωρίς σύνδεση · ο άνεμος θα φορτώσει μόλις έρθει σήμα','No connection · wind will load when there is signal'):err==='slow'?T('Αργή σύνδεση, ακόμα προσπαθώ…','Slow connection, still trying…'):err?T('Ο άνεμος δεν ήρθε · ξανά σε λίγο','No wind data · retrying shortly'):T('Φόρτωση…','Loading…')):'';
  var html=(ld?'<em>'+ld+'</em>':parts.join('<span class="wtsep">·</span>'))+badge; if(!trip()){ if(l1.innerHTML!==html) l1.innerHTML=html;
  el.classList.toggle('fut',!!dh); }
  /* πηγή */
  var m=w.meta?w.meta():{}, at=m&&m.at?new Date(m.at):null, st='Open-Meteo'+(at&&!isNaN(at)?T(' · ενημ. ',' · updated ')+pad(at.getHours())+':'+pad(at.getMinutes()):'')+(m&&m.src==='stale'?T(' · παλιά δεδομένα',' · old data'):'');
  if(src.textContent!==st) src.textContent=st;
  /* ▶ / ❚❚ */
  var pl=!!(w.playing&&w.playing()); pb.innerHTML=pl?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>'; pb.setAttribute('aria-label',pl?T('Παύση','Pause'):T('Αναπαραγωγή ωρών','Play the hours')); pb.setAttribute('aria-pressed',String(pl)); pb.disabled=!hs.length;
  nowB.classList.toggle('dim',!dh); nowB.disabled=!hs.length;
  /* aria */
  zone.setAttribute('aria-valuemax',String(Math.max(0,hs.length-1))); zone.setAttribute('aria-valuenow',String(hi));
  if(hs.length) zone.setAttribute('aria-valuetext',hourLab(msOf(hs[hi]),true)+(dh?' ('+(dh>0?'+':'−')+Math.abs(dh)+' h)':T(' (τώρα)',' (now)'))+(sp!=null?', '+(dir!=null?dn(dir)+' ':'')+windTxt(sp):'')+(s&&s.h[hi]!=null?', '+waveTxt(s.h[hi]):'')+(s&&s.lv[hi]===2?T(', εκτός ορίων',', over your limits'):s&&s.lv[hi]===1?T(', κοντά στα όριά σου',', close to your limits'):''));
  draw(s); scaleRow();
  if(hi!==lastHi){ lastHi=hi; }
}
function view0(n){ return pos-VIS/2+0.5; } /* δείκτης πάντα στη μέση (όπως το Windy)· αριστερά οι προηγούμενες 18 ώρες, δεξιά ως το «τέλος» */
function draw(s){ var w=W(); if(!cv||collapsed()) return; var r=zone.getBoundingClientRect(), Wd=Math.max(10,Math.round(r.width)), Hd=Math.max(10,Math.round(r.height)-18), dpr=Math.min(window.devicePixelRatio||1,2);
  if(cv.width!==Math.round(Wd*dpr)||cv.height!==Math.round(Hd*dpr)){ cv.width=Math.round(Wd*dpr); cv.height=Math.round(Hd*dpr); cv.style.width=Wd+'px'; cv.style.height=Hd+'px'; }
  var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,Wd,Hd);
  var hs=w&&w.hours?w.hours()||[]:[]; if(!hs.length) return;
  var pxh=Wd/VIS, v0=view0(hs.length), X=function(i){ return (i-v0+0.5)*pxh; }, i0=Math.max(0,Math.floor(v0-1)), i1=Math.min(hs.length-1,Math.ceil(v0+VIS+1));
  var px=X(pos); ptrEl.style.left=px+'px'; bub.style.left=Math.max(36,Math.min(Wd-36,px))+'px';
  var LY=12, BT=16, BB=Hd-15, BH=BB-BT, BAND=Hd-12, nowMs=w.nowIdx?msOf(hs[w.nowIdx()]):Date.now();
  var OK=css('--gate-ok','#3DBE85'), WARN=css('--gate-warn','#F5C542'), NO=css('--gate-no','#E0553F');
  c.font='600 10px '+css('--font','system-ui'); c.textBaseline='alphabetic';
  /* νύχτα */
  for(var i=i0;i<=i1;i++){ if(s&&s.night[i]){ c.fillStyle='rgba(0,0,0,.38)'; c.fillRect(X(i-0.5),BT-2,pxh+0.5,BB-BT+2); } }
  /* μπάρες ανέμου */
  var mx=34, WC=B.windColor;
  for(i=i0;i<=i1;i++){ var sp=s?s.w[i]:null; if(sp==null) continue; var hh=Math.max(2,Math.min(1,sp/mx)*BH), col=WC?'rgb('+WC(sp).map(Math.round).join(',')+')':'#4f9fd8';
    c.fillStyle=col; c.fillRect(X(i-0.5)+0.5,BB-hh,Math.max(1,pxh-1),hh); }
  /* γραμμή κύματος */
  if(s&&s.h.some(function(v){ return v!=null; })){ var hm=Math.max(1.5,Math.max.apply(null,s.h.filter(function(v){ return v!=null; }))*1.15); c.beginPath(); var pen=false;
    for(i=i0;i<=i1;i++){ var hv=s.h[i]; if(hv==null){ pen=false; continue; } var y=BB-Math.min(1,hv/hm)*BH; if(pen) c.lineTo(X(i),y); else { c.moveTo(X(i),y); pen=true; } }
    c.strokeStyle='rgba(255,255,255,.95)'; c.lineWidth=1.6; c.lineJoin='round'; c.stroke(); }
  /* μέρες 6–7: διαγράμμιση (χαμηλότερη βεβαιότητα) */
  var lim5=nowMs+120*3600000, first=-1;
  c.save(); c.beginPath(); for(i=i0;i<=i1;i++){ if(msOf(hs[i])>lim5){ if(first<0) first=i; c.rect(X(i-0.5),BT-2,pxh+0.5,Hd-BT+2); } } c.clip();
  c.strokeStyle='rgba(255,255,255,.22)'; c.lineWidth=1; for(var xx=-Hd;xx<Wd+Hd;xx+=6){ c.beginPath(); c.moveTo(xx,Hd); c.lineTo(xx+Hd,0); c.stroke(); } c.restore();
  if(first>=0&&X(first)<Wd-20){ c.fillStyle='rgba(255,255,255,.7)'; c.font='600 9px '+css('--font','system-ui'); c.fillText(T('λιγότερο σίγουρη','less certain'),Math.max(2,X(first-0.5)+3),BT+9); c.font='600 10px '+css('--font','system-ui'); }
  /* λωρίδα ορίων + σύμβολα */
  var run=null; function flush(e){ if(!run) return; var a=X(run.a-0.5), b=X(e-0.5); if(run.l>0&&b-a>=12){ c.fillStyle=run.l===2?'#fff':'#1b1300'; c.font='900 10px '+css('--font','system-ui'); c.textAlign='center'; c.fillText(run.l===2?'✕':'!',(Math.max(a,0)+Math.min(b,Wd))/2,BAND+10); c.textAlign='left'; c.font='600 10px '+css('--font','system-ui'); } run=null; }
  for(i=i0;i<=i1;i++){ var lv=s?s.lv[i]:-1; if(lv<0){ flush(i); continue; } c.fillStyle=lv===2?NO:lv===1?WARN:OK; c.fillRect(X(i-0.5),BAND,pxh+0.5,12); if(!run||run.l!==lv){ flush(i); run={a:i,l:lv}; } }
  flush(i1+1);
  /* τέλος δεδομένων */
  var xe=X(hs.length-0.5); if(xe<Wd){ c.fillStyle='rgba(255,255,255,.07)'; c.fillRect(xe,0,Wd-xe,Hd); c.strokeStyle='rgba(255,255,255,.5)'; c.setLineDash([3,3]); c.beginPath(); c.moveTo(xe,BT-2); c.lineTo(xe,Hd); c.stroke(); c.setLineDash([]);
    c.fillStyle='rgba(255,255,255,.75)'; c.fillText(T('τέλος','end'),xe+4,BT+10); }
  /* ώρες ανά 3 h, ονόματα ημερών στα μεσάνυχτα */
  var dayX=[]; for(i=i0;i<=i1;i++){ var d0=new Date(msOf(hs[i])); if(d0.getHours()===0){ var x0=X(i-0.5); c.font='800 11px '+css('--font','system-ui'); var tx=hourLab(d0.getTime(),false)+' '+d0.getDate(); dayX.push([x0,x0+4+c.measureText(tx).width+4]);
      c.fillStyle='rgba(255,255,255,.95)'; c.fillText(tx,x0+4,LY); c.fillRect(x0,1,1.5,BB-1); } }
  c.font='600 10px '+css('--font','system-ui'); c.fillStyle='rgba(255,255,255,.55)';
  for(i=i0;i<=i1;i++){ var d=new Date(msOf(hs[i])), H=d.getHours(), x=X(i); if(H===0||H%3) continue; /* ώρες ανά 3 h, όχι πάνω στο όνομα της ημέρας */
    if(pxh*3<26&&H%6) continue; /* στενή οθόνη: ανά 6 ώρες */ if(dayX.some(function(r){ return x+7>r[0]&&x-7<r[1]; })) continue; c.fillText(pad(H),x-6,LY); }
  /* τώρα */
  if(w.nowIdx){ var xn=X(w.nowIdx()); if(xn>-4&&xn<Wd+4){ c.fillStyle=css('--accent','#CC4521'); c.beginPath(); c.moveTo(xn-4,BT-3); c.lineTo(xn+4,BT-3); c.lineTo(xn,BT+2); c.closePath(); c.fill(); } }
  /* συννεφάκι πάνω στον δείκτη */
  var hi=Math.max(0,Math.min(hs.length-1,Math.round(pos))), lvh=s?s.lv[hi]:-1; bub.textContent=hourLab(msOf(hs[hi]),true)+(lvh===2?' ✕':lvh===1?' !':''); bub.className='wtbub'+(lvh===2?' no':lvh===1?' wa':''); /* ChatGPT: η κατάσταση της επιλεγμένης ώρας φαίνεται αμέσως */
}
function scaleRow(){ if(!scale||collapsed()) return; var u=U(), sea=seaOn(), k=(sea?'m':'w')+'|'+(u&&u.cfg?u.cfg.wind:'');
  if(scale._k===k) return; scale._k=k; scale.replaceChildren();
  var stops=[], ticks=[], ttl;
  if(sea){ ttl='m'; var G=B.waveColor; for(var h2=0;h2<=3;h2+=0.125){ var g=G?G(h2):[120,180,220]; stops.push('rgb('+g.map(Math.round).join(',')+') '+(100*h2/3).toFixed(1)+'%'); } [[0,'0'],[0.5,'0.5'],[1,'1'],[1.5,'1.5'],[2,'2'],[3,'3+']].forEach(function(t){ ticks.push([100*t[0]/3,EN?t[1]:t[1].replace('.',',')]); }); }
  else { var WC=B.windColor, mx=34, kn=u&&u.cfg&&u.cfg.wind!=='bft'; ttl=u&&u.windP?u.windP(10)[1]:'Bft'; for(var q=0;q<=mx;q+=2){ var cc=WC?WC(q):[90,120,180]; stops.push('rgb('+cc.map(Math.round).join(',')+') '+(100*q/mx).toFixed(1)+'%'); }
    [[0,0],[7,3],[17,5],[28,7],[34,8]].forEach(function(t,i){ var lab=ttl==='Bft'?String(t[1])+(i===4?'+':''):(u&&u.windP?u.windP(t[0])[0]:String(t[0]))+(i===4?'+':''); ticks.push([100*t[0]/mx,lab]); }); }
  var tt=mk('b','wtst',ttl), bw=mk('div','wtsw'), bar=mk('i','wtsb'); bar.style.background='linear-gradient(90deg,'+stops.join(',')+')'; var tk=mk('div','wtstk');
  ticks.forEach(function(t){ var sp=mk('span',null,t[1]); sp.style.left=t[0]+'%'; tk.append(sp); }); bw.append(bar,tk);
  var lg=mk('span','wtlg'); lg.innerHTML='<i class="ok"></i>'+T('μέσα','ok')+' <i class="wa">!</i>'+T('κοντά','close')+' <i class="no">✕</i>'+T('εκτός ορίων','over limits');
  scale.append(tt,bw,lg); }
/* ---------- σύρσιμο ---------- */
function setPos(p,buzz){ var w=W(); if(!w||!w.hours) return; var n=(w.hours()||[]).length; if(!n) return; pos=Math.max(0,Math.min(n-1,p)); var i=Math.round(pos);
  if(i!==w.idx()){ w.goto(i); if(buzz){ try{ navigator.vibrate&&navigator.vibrate(4); }catch(e){} } } draw(series()); }
function stopFling(){ if(fling){ cancelAnimationFrame(fling); fling=0; } }
function touch(){
  zone.style.touchAction='none';
  zone.addEventListener('pointerdown',function(e){ var w=W(); if(!w||!w.hours||!(w.hours()||[]).length) return; stopFling(); if(w.playing&&w.playing()) w.pause();
    drag={x:e.clientX,p0:pos,t:performance.now(),moved:false,vx:[]}; try{ zone.setPointerCapture(e.pointerId); }catch(x){} });
  zone.addEventListener('pointermove',function(e){ if(!drag) return; var dx=e.clientX-drag.x; if(Math.abs(dx)>6) drag.moved=true; if(!drag.moved) return;
    var pxh=zone.getBoundingClientRect().width/VIS, now=performance.now(); drag.vx.push([now,e.clientX]); if(drag.vx.length>6) drag.vx.shift(); setPos(drag.p0-dx/pxh,true); });
  function up(e){ if(!drag) return; var d=drag; drag=null; var w=W(); if(!w) return;
    if(!d.moved){ /* πάτημα: πήγαινε σε εκείνη την ώρα· σε κόκκινο → στην πρώτη ώρα εκτός ορίων εκείνου του διαστήματος */
      var r=zone.getBoundingClientRect(), pxh=r.width/VIS, n0=(w.hours()||[]).length, i=Math.round(view0(n0)-0.5+(e.clientX-r.left)/pxh), s=series(), n=(w.hours()||[]).length; i=Math.max(0,Math.min(n-1,i));
      if(s&&s.lv[i]===2){ while(i>0&&s.lv[i-1]===2) i--; } setPos(i,true); paint(); return; }
    var v=0; if(d.vx.length>=2){ var a=d.vx[0], b=d.vx[d.vx.length-1]; if(b[0]-a[0]>0) v=(b[1]-a[1])/(b[0]-a[0]); }
    var pxh2=zone.getBoundingClientRect().width/VIS, vh=-v/pxh2; /* ώρες ανά ms */
    if(Math.abs(vh)<0.004){ setPos(Math.round(pos)); paint(); return; }
    var last=performance.now(); (function step(){ var t=performance.now(), dt=t-last; last=t; vh*=Math.pow(0.992,dt); setPos(pos+vh*dt,true);
      if(Math.abs(vh)<0.002){ fling=0; setPos(Math.round(pos)); paint(); return; } fling=requestAnimationFrame(step); })(); }
  zone.addEventListener('pointerup',up); zone.addEventListener('pointercancel',function(){ if(drag){ drag=null; setPos(Math.round(pos)); paint(); } });
}
function keys(){ zone.addEventListener('keydown',function(e){ var w=W(); if(!w||!w.goto) return; var k=e.key, i=w.idx(), d=k==='ArrowRight'||k==='ArrowUp'?1:k==='ArrowLeft'||k==='ArrowDown'?-1:k==='PageUp'?24:k==='PageDown'?-24:0;
  if(k==='Home'){ w.goto(w.nowIdx()); e.preventDefault(); return; } if(d){ w.goto(i+d); e.preventDefault(); } }); }
/* ---------- ⓘ ---------- */
function sheet(){ var h=B.h, L=lims(), u=U(), wt=function(k){ return windTxt(k); };
  var rows=[[T('Τιμές','Values'),T('Στον σταυρό στη μέση του χάρτη, για την ώρα που δείχνει ο δείκτης. Ο άνεμος γράφει από πού φυσά· το βέλος δείχνει προς τα πού πάει. Κύμα και περίοδος από τα ίδια μοντέλα με το χρώμα του χάρτη.','At the crosshair in the middle of the map, for the hour under the pointer. Wind says where it blows from; the arrow shows where it goes. Waves and period come from the same models as the map colour.')],
    [T('Ταινία','Strip'),T('Σύρε την ταινία για άλλη ώρα· ο χάρτης ακολουθεί. Μπάρες = άνεμος (στο χρώμα του χάρτη), λευκή γραμμή = κύμα, σκούρο = νύχτα. «Τώρα» γυρίζει στην τρέχουσα ώρα, ▶ παίζει τις ώρες.','Drag the strip for another hour; the map follows. Bars = wind (map colours), white line = waves, dark = night. “Now” returns to the current hour, ▶ plays the hours.')],
    [T('Λωρίδα ορίων','Limits band'),T('Με τα όριά σου: άνεμος ','Using your limits: wind ')+wt(L.wind)+T(', ριπές ',', gusts ')+wt(L.gust)+T(', κύμα ',', waves ')+waveTxt(L.wave)+'. '+T('Πράσινο = μέσα. «!» = κοντά (≥ 80% κάποιου ορίου, ή κοντό απότομο κύμα: περίοδος κάτω από 4 s με κύμα πάνω από το μισό όριο). «✕» = εκτός ορίων ή καταιγίδα. Πάτημα σε κόκκινο = πήγαινε στην πρώτη ώρα εκτός ορίων.','Green = within. “!” = close (≥ 80% of a limit, or a short steep sea: period under 4 s with waves over half the limit). “✕” = over your limits or a thunderstorm. Tap red to jump to the first hour over your limits.')],
    [T('Μέρες 6–7','Days 6–7'),T('Διαγραμμισμένες: η πρόγνωση εκεί είναι λιγότερο σίγουρη. Αν τα δεδομένα τελειώνουν νωρίτερα, η ταινία δείχνει «τέλος».','Hatched: the forecast is less certain there. If the data ends earlier, the strip shows “end”.')],
    [T('Μέτρηση ή πρόγνωση','Measured or forecast'),T('Όλες οι τιμές της κάρτας είναι πρόγνωση μοντέλου (και η «τώρα»), όχι μέτρηση. Η ώρα ενημέρωσης γράφεται δίπλα στο Open-Meteo. Μονάδες από τις Ρυθμίσεις.','All values on the card are model forecasts (including “now”), not measurements. The update time is shown next to Open-Meteo. Units follow your Settings.')],
    [T('Ριπές','Gusts'),T('Από την πρόγνωση σημείου (ίδια με τη σελίδα Πρόγνωση).','From the point forecast (same as the Forecast page).')]];
  var body=h('div',{class:'bform wtsheet'}); rows.forEach(function(r){ body.append(h('p',{},h('b',{text:r[0]+': '}),r[1])); });
  body.append(h('p',{class:'note'},T('Δεδομένα καιρού: ','Weather data: '),h('a',{href:'https://open-meteo.com/',target:'_blank',rel:'noopener',text:'Open-Meteo.com'}),' · CC BY 4.0. '+T('Μοντέλα, ενδεικτικά: δεν βλέπουν τοπικά φαινόμενα δίπλα στην ακτή.','Models, indicative: they miss local effects near the coast.')));
  B.sheet({title:T('Καιρός στον χάρτη','Weather on the map'),body:body}); }
/* ---------- γεγονότα ---------- */
window.addEventListener('alkyon-windhour',function(){ if(on&&!drag&&!fling) paint(); });
window.addEventListener('alkyon-wxchange',function(){ setTimeout(check,30); if(on){ ser=null; setTimeout(paint,60); } });
window.addEventListener('alkyon-windstop',function(){ setTimeout(check,30); });
window.addEventListener('alkyon-units',function(){ if(scale) scale._k=''; ser=null; paint(); });
window.addEventListener('resize',function(){ if(on){ paint(); posVar(); } });
try{ new MutationObserver(function(){ check(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
(function hk(n){ var m=null; try{ m=window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }catch(e){} if(!m){ if(n<60) setTimeout(function(){ hk(n+1); },500); return; }
  m.on('move',function(){ if(on&&!drag) { clearTimeout(mvT); mvT=setTimeout(function(){ ser=null; paint(); },300); } });
  m.on('moveend',function(){ if(on){ clearTimeout(mvT); mvT=setTimeout(function(){ ser=null; paint(); pfLoad(); },300); } }); })(0);
setInterval(function(){ check(); if(on){ ser=null; paint(); } },4000); /* δίχτυ ασφαλείας: νέο πλέγμα, κύμα που φόρτωσε αργότερα */
check();
})();
