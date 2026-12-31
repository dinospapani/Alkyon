/* Alkyon 4 · m-map-wxcard α (22/12/2026 · Dinos 21/12 22:04 «Εκδοχή 3», 22/12 11:07 «Ναι για όλα», 22/12 22:01 «Οκ»):
   ετικέτα καιρού ΠΑΝΩ στον σταυρό του Χάρτη και βάθος ΚΑΤΩ από αυτόν. Πίσω από ρύθμιση συσκευής `alkyon-v4-wxcard` (κλειστή από προεπιλογή)·
   η πάνω κάρτα (wxtop.js) μένει όπως είναι.
   - Στο τώρα: λευκή · σύμβολο ✓ / ! / ✕ / ☾ + σταθερός άνεμος + κύμα + ρεύμα (αν είναι ανοιχτά τα Ρεύματα), με βέλη «προς τα πού πάει».
   - Εκτός τώρα: σκούρα (navy), μπροστά η ώρα («Τετ 14:00»)· το ρεύμα φεύγει. Ώρα που πέρασε: γκρι, «πέρασε» αντί για σύμβολο, καμία κρίση. «?» όταν δεν φτάνουν τα δεδομένα.
   - Ριπές ΜΟΝΟ όταν αυτές φταίνε («ριπές 25 kn»). Αν φταίει άνεμος ή κύμα, χρωματίζεται η τιμή του. Καταιγίδα: «⚡» δίπλα στο σύμβολο.
   - Κύμα = το κύμα του μοντέλου (με αυτό κρίνονται τα όρια). m-map-wxcard-d (Dinos 25/12 18:05): η «εκτίμηση κύματος κοντά στην ακτή» ΔΕΝ γράφεται, ώσπου να διορθωθεί ο υπολογισμός (θέμα 8, m-coastwave-2).
   - Δεν πιάνει αγγίγματα (ο χάρτης σέρνεται από κάτω). Οι τιμές και η κρίση έρχονται από το B.wxTop (ίδια με την πάνω κάρτα).
   NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var T=B.T, EN=B.EN, HR=3600000;
var KEY='alkyon-v4-wxcard', pill=null, dep=null, raf=0, lastHtml='', lastCls='', lastDep='', lastW=0, lastObs='', depKey='', depVal, depL=null, depT=0, depSeq=0;
var ICO={w:'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3',h:'M2 15c3 0 3-5 6.5-5s3.5 5 7 5 3.5-5 6.5-5',c:'M3 8h13m-4-4 4 4-4 4M21 16H8m4 4-4-4 4-4'}; /* m-map-wxcard-c Β12: τι είναι κάθε τιμή (άνεμος, κύμα, ρεύμα) */
function ico(k){ return '<span class="wpi" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15"><path d="'+ICO[k]+'"/></svg></span>'; }
var EN_=null; function enabled(){ if(EN_==null){ try{ EN_=B.ls.get(KEY,false)===true; }catch(e){ EN_=false; } } return EN_; } /* αλλάζει μόνο από το set(): όχι localStorage σε κάθε καρέ */
function bc(c){ return document.body.classList.contains(c); }
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton')&&!bc('nocross')&&!bc('ontrip')&&!bc('maptrip'); }
function num(x,d){ return B.num?B.num(x,d):(EN?x.toFixed(d):x.toFixed(d).replace('.',',')); }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function pad(n){ return (n<10?'0':'')+n; }
function arrow(deg){ if(deg!=null&&B.mapRot) deg-=B.mapRot(); /* γυρισμένος χάρτης: το βέλος δείχνει πάνω στον χάρτη, όπως οι σταθμοί (ChatGPT P1) */ return B.arrowSvg&&deg!=null?'<span class="wpa" aria-hidden="true">'+B.arrowSvg(((deg%360)+360)%360,'currentColor',14)+'</span>':''; }
function ensure(){ if(pill) return; pill=document.createElement('div'); pill.className='wxpill'; pill.hidden=true; pill.setAttribute('role','img');
  dep=document.createElement('div'); dep.className='wxdep'; dep.hidden=true; document.body.appendChild(pill); document.body.appendChild(dep); }
function hide(){ if(pill&&!pill.hidden){ pill.hidden=true; lastHtml=''; } if(dep&&!dep.hidden){ dep.hidden=true; lastDep=''; } }
/* τι γράφει η ετικέτα: καθαρή συνάρτηση (για τα tests). o = {land,w,d,g,h,hd,cur:{kn,dir}|null,lv,cz:{k,lv},dh,ms}· σε στεριά χωρίς κύμα και ρεύμα */
function build(o){ var X=B.wxTop&&B.wxTop.fmt, wt=X?X.wind:function(k){ return Math.round(k)+' kn'; }, vt=X?X.wave:function(m){ return num(m,1)+' m'; };
  var away=!!o.dh, past=o.dh<0, lv=past?-1:o.lv, k=lv<0?'':(o.cz?o.cz.k:''), /* ώρα που πέρασε: τιμές ναι, κρίση όχι */ cl=lv===2?'bad':lv===1?'warn':lv===0?'ok':'na', nightOnly=k==='night';
  var sym=lv===2?'✕':lv===1?(nightOnly?'☾':'!'):lv===0?'✓':past?T('πέρασε','past'):'?', parts=[], say=[];
  if(away){ var dt=new Date(o.ms), tl=X?X.hour(o.ms,true):pad(dt.getHours())+':00'; parts.push('<b class="wpt">'+esc(tl)+'</b>'); say.push(tl); }
  parts.push('<span class="wps '+(past?'past':nightOnly?'night':cl)+'">'+sym+(k==='storm'||k==='cap'?' ⚡':'')+'</span>');
  say.push(lv===2?T('εκτός ορίων','over your limits'):lv===1?(nightOnly?T('νύχτα','night'):T('προσοχή','caution')):lv===0?T('μέσα στα όριά σου','within your limits'):past?T('ώρα που πέρασε','past hour'):T('χωρίς συμπέρασμα','no verdict'));
  if(k==='storm') say.push(T('καταιγίδα','thunderstorm')); else if(k==='cap') say.push(T('πιθανή καταιγίδα','thunderstorm possible')); else if(k==='obs') say.push(T('σταθμός κοντά μετρά πάνω από το όριό σου','a nearby station measures over your limit'));
  if(k==='own') say.push(T('η εκτίμηση Alkyon περνά το όριό σου','the Alkyon estimate is over your limit')); /* m-own-big: τα «ανοιχτά» δεν υπογραμμίζονται, δεν φταίνε αυτά */
  if(!o.mini){
  if(o.w!=null){ var g=k==='gust'&&o.g!=null?' <b class="wpg '+cl+'">'+T('ριπές ','gusts ')+esc(wt(o.g))+'</b>':''; parts.push('<span class="wpv'+(k==='wind'?' '+cl:'')+'">'+(o.ic?ico('w'):'')+arrow(o.d!=null?o.d+180:null)+esc(wt(o.w))+'</span>'+g); say.push(T('άνεμος ','wind ')+wt(o.w)+(g?T(', ριπές ',', gusts ')+wt(o.g):'')); }
  if(o.h!=null&&!o.land){ parts.push('<span class="wpv'+(k==='wave'||k==='steep'?' '+cl:'')+'">'+(o.ic?ico('h'):'')+arrow(o.hd!=null?o.hd+180:null)+esc(vt(o.h))+(o.off?T(' ανοιχτά',' open sea'):'')+'</span>'); say.push((o.off?T('κύμα ανοιχτά ','open-sea waves '):T('κύμα ','waves '))+vt(o.h)); }
  if(!away&&!o.land&&o.cur&&o.cur.kn!=null){ var ck=num(o.cur.kn,1)+' kn'; parts.push('<span class="wpv wpc">'+(o.ic?ico('c'):'')+arrow(o.cur.dir)+esc(ck)+'</span>'); say.push(T('ρεύμα ','current ')+ck); }
  } /* m-map-wxcard γ: με ανοιχτή την κάτω κάρτα οι τιμές φαίνονται εκεί· στον σταυρό μένουν ώρα και σύμβολο (Βήμα 0 §4.2) */
  if(k==='miss'&&o.g==null) say.push(T('χωρίς δεδομένα ριπών','no gust data'));
  if(o.ind&&!past) say.push(T('ενδεικτική εκτίμηση','indicative estimate'));
  return {html:parts.join('<i class="wpd" aria-hidden="true">·</i>'),cls:(past?'away past ':away?'away ':'')+(o.ind&&!past?'ind ':'')+cl,say:EN?say.join(', '):say.join(', ').replace(/(\d)\.(\d)/g,'$1,$2')}; } /* το aria-label δεν περνά από τον μετατροπέα δεκαδικών της σελίδας */
function coastVal(lat,lon,h){ if(h==null) return ''; var r=null; try{ var S=window.AlkyonSeaState; r=S&&S.pointInfo?S.pointInfo(lat,lon):null; }catch(e){}
  if(!r||!(r.hs>=0)||Math.abs(r.hs-h)<0.2) return ''; var X=B.wxTop&&B.wxTop.fmt; return X?X.wave(r.hs):num(r.hs,1)+' m'; }
function coastTxt(lat,lon,h){ var v=coastVal(lat,lon,h); return v?T('εκτίμηση κύματος κοντά στην ακτή ≈ ','estimated nearshore waves ≈ ')+v:''; }
/* Β12: αν δεν χωρά στην οθόνη, φεύγουν πρώτα τα εικονίδια, μετά το ρεύμα· ποτέ τιμή που φταίει */
function fit(){ pill.classList.remove('noic','nocur','noar','two'); pill.style.marginLeft=pill.style.maxWidth=''; if(tight()) pill.classList.add('noic'); if(tight()) pill.classList.add('nocur'); if(tight()) pill.classList.add('noar'); if(tight()){ var s=span(); pill.style.maxWidth=(s[1]-s[0])+'px'; pill.classList.add('two'); } nudge(); } /* σειρά: εικονίδια, ρεύμα, βέλη, μετά δεύτερη σειρά· ποτέ αριθμός */
/* κουμπιά της στήλης (θέση, στρώματα, καμπανάκι, πυξίδα) στο ύψος της ετικέτας: ποτέ πάνω σε τιμή (26/12 02:51 Dinos «Ναι»: «0,2 m» φαινόταν «0») */
var obs=[];
function obsKey(){ obs=[]; var o=pill.style.top?parseFloat(pill.style.top):0, y1=o-(pill.offsetHeight||32)-4, y2=o+4;
  [].forEach.call(document.querySelectorAll('.gpsb,.mclay,.mapbar>.bellb,.mo-btn,.mo-n'),function(e){ var r=e.getBoundingClientRect(); if(!r.width||r.bottom<=y1||r.top>=y2) return; var c=getComputedStyle(e); if(c.visibility==='hidden'||c.display==='none'||+c.opacity<0.1) return; obs.push([Math.round(r.left),Math.round(r.right)]); });
  return obs.join('|'); }
function span(){ var L=8, R=window.innerWidth-8, m=window.innerWidth/2; obs.forEach(function(o){ if((o[0]+o[1])/2>m) R=Math.min(R,o[0]-6); else L=Math.max(L,o[1]+6); }); return [L,R]; }
function tight(){ var s=span(); return pill.scrollWidth>pill.clientWidth+1||pill.offsetWidth>s[1]-s[0]; }
function nudge(){ var s=span(), w=pill.offsetWidth, x=parseFloat(pill.style.left)||0, l=x-w/2, d=0; if(l+w>s[1]) d=s[1]-l-w; if(l+d<s[0]) d=s[0]-l; pill.style.marginLeft=d?Math.round(d)+'px':''; }
function depTxt(d,L){ var lk=L&&L.k; if(L&&L.m&&d>0) lk=/^(land|edge)$/.test(lk)?'m':''; if(lk==='land') return T('Στεριά','Land'); if(lk==='edge') return T('Ακτή ή βράχια · βάθος άγνωστο','Shore or rocks · depth unknown'); if(d==null||!(d>0)) return ''; var U=window.AlkyonUnits, s=''; var v=d<10?Math.round(d*10)/10:Math.round(d); try{ s=U&&U.depth?U.depth(v):''; }catch(e){} return T('βάθος ≈ ','depth ≈ ')+(s||v+' m')+(!L||L.m?(lk==='m'?T(' · μετρημένο δίπλα',' · measured nearby'):''):lk==='unknown'&&L.cov?T(' · ανεπιβεβαίωτο',' · unconfirmed'):lk==='sea'&&L.near?T(' · κοντά σε ακτή',' · close to shore'):''); } /* ρηχά: ένα δεκαδικό */
function askDepth(c){ var k=c.lat.toFixed(5)+','+c.lng.toFixed(5); if(k===depKey) return; depKey=k; depVal=undefined; depL=null; /* m-depth-land: 5 δεκαδικά (~1 m)· με 3 το βάθος της θάλασσας έμενε πάνω στο νησάκι */ clearTimeout(depT); /* νέο σημείο: το παλιό βάθος κρύβεται ώσπου να έρθει το νέο */ var seq=++depSeq;
  depT=setTimeout(function(){ if(!B.depthAt){ depKey=''; return; } var land=isLand(c);
    if(land){ depVal=null; depL={k:'land'}; sync(); return; }
    try{ B.depthAt(c.lat,c.lng).then(function(d){ if(seq!==depSeq) return; var sr=B.lastDepthSrc; depL=B.landPtNow?B.landPtNow(c.lat,c.lng):null; if(depL&&d!=null&&(sr==='sounder'||sr==='mine')) depL=Object.assign({m:1},depL); depVal=d; if(d==null&&!(depL&&(depL.k==='land'||depL.k==='edge'))) depKey=''; sync(); },function(){ if(seq===depSeq){ depVal=null; depKey=''; sync(); } }); }catch(e){ depVal=null; depKey=''; } },350); }
function isLand(c){ if(B.landIs) return B.landIs(c.lat,c.lng); var ld=null; try{ ld=B.landAt?B.landAt(c.lat,c.lng):null; }catch(e){} return ld===1||ld===true; } /* ίδιος έλεγχος με το seaPt της πάνω κάρτας */
function place(){ var o=B.crossXY, map=null; try{ map=window.AlkyonCore.map(); }catch(e){} if(!o||!map) return false;
  var mc=map.getContainer(); mc=mc.parentNode&&mc.parentNode.classList.contains('mapbox')?mc.parentNode:mc; var R=mc.getBoundingClientRect(), x=Math.round(R.left+o.x), y=Math.round(R.top+o.y);
  pill.style.left=x+'px'; pill.style.top=(y-20)+'px'; dep.style.left=x+'px'; dep.style.top=(y+20)+'px'; return true; }
var roDone=false, curDep='';
function paint(){ raf=0; if(!enabled()||!eligible()){ hide(); return; } ensure();
  if(!roDone&&window.ResizeObserver){ var wt0=document.querySelector('div.wxtop'); if(wt0){ roDone=true; try{ new ResizeObserver(function(){ setTimeout(sync,90); }).observe(wt0); }catch(e){} } } /* η πάνω κάρτα άλλαξε ύψος → ο σταυρός μετακινείται λίγο μετά */ var c=null; try{ c=(B.crossFrozen&&B.crossFrozen())||B.crossLL||(B.crossAt&&B.crossAt()); }catch(e){} if(!c||!place()){ hide(); return; }
  var Wt=B.wxTop, s=null, i=-1, cu=null; if(Wt&&Wt.active&&Wt.active()){ try{ s=Wt.series(); i=Wt.idx(); cu=Wt.cur(); }catch(e){ s=null; } }
  var own=null, low=[], dOpen=!!(B.wxCard&&B.wxCard.open&&B.wxCard.open());
  var ms=s&&i>=0?s.ms[i]:null, n0=Math.floor(Date.now()/HR)*HR, dh=ms!=null?Math.round((ms-Wt.nowMs())/HR):NaN; if(ms!=null&&ms<n0&&dh>=0) dh=Math.round((ms-n0)/HR); /* παλιό «τώρα» του ανέμου: το «πέρασε» το κρίνει το ρολόι */
  if(cu&&cu.obs) dh=dh<0?dh:0; /* εικόνα ραντάρ / δορυφόρου: τιμές της ώρας του ανέμου, χωρίς ώρα πρόγνωσης μπροστά */
  if(s&&i>=0&&cu&&isFinite(dh)&&(cu.obs||Math.abs(cu.ms-ms)<=HR)&&(s.w[i]!=null||s.h[i]!=null||s.lv[i]===2)){ var cur=null; try{ cur=B.curNear?B.curNear(c.lat,c.lng):null; }catch(e){}
    var land=isLand(c), cz=Wt.cause(s,i), lvv=Wt.lvOf?Wt.lvOf(s,i,cz):s.lv[i]>=0?Math.max(s.lv[i],cz.lv):s.lv[i], ax=false, ag=function(){ return ax||!!(s.aged&&s.aged[i]&&lvv<0); }; /* m-map-offwx: «?» επειδή κάτι είναι παλιό */ /* η πάνω κάρτα ανεβάζει 0→1 και από το πλέγμα της Βροχής (lvMap)· ποτέ «✓ ⚡» */
    try{ if((lvv===0||ag())&&B.wxCard&&B.wxCard.stormDay&&B.wxCard.stormDay(ms)){ lvv=1; cz={k:'cap',lv:1}; } }catch(e){} /* m-map-wxcard γ: μέρα με καταιγίδα → καμία ώρα της σκέτο «✓», ίδια με την κάτω κάρτα */
    try{ if((lvv===0||cz.k==='night')&&Wt.stale&&Wt.stale()){ lvv=-1; cz={k:'',lv:-1}; ax=true; } }catch(e){} /* m-map-wxcard-c: με παλιά δεδομένα κανένα «✓» ούτε στον σταυρό */
    try{ if((lvv===0||cz.k==='night'||ag())&&!s.land&&!s.edge&&ms>=n0&&B.wxCard&&B.wxCard.ownOver&&B.wxCard.ownOver(c,ms,s.h[i],Wt.limOf(s,i).wave)){ lvv=1; cz={k:'own',lv:1}; } }catch(e){} /* m-coast-num: ίδια με την κάτω κάρτα */
    if(s.land||((s.edge||s.unk)&&(lvv===0||cz.k==='night'))){ lvv=-1; cz={k:'',lv:-1}; } /* m-map-wxcard-d */
    try{ if((lvv===0||cz.k==='night')&&Wt.sdUnk&&Wt.sdUnk(s,ms)){ lvv=-1; cz={k:'',lv:-1}; } }catch(e){} /* m-map-storm-edge: ίδιος κανόνας με την ταινία */
    var ind=false; try{ ind=!!(B.wxUnc&&B.wxUnc.at&&B.wxUnc.at(ms).ind); }catch(e){}
    if(!dOpen&&!land&&!s.edge&&ms>=n0&&s.h[i]!=null) try{ own=B.wxCard&&B.wxCard.own?B.wxCard.own(c,ms,s.h[i],Wt.limOf(s,i).wave):null; }catch(e){} /* m-own-big: κλειστή κάρτα → η εκτίμηση κάτω από τον σταυρό */
    var mini=!!(B.wxCard&&B.wxCard.open&&B.wxCard.open()), r=build({off:!!(own||(B.ownZone&&B.ownZone.shown())),mini:!!(B.wxCard&&B.wxCard.open&&B.wxCard.open()),ic:1,ind:ind,land:land,w:s.w[i],d:s.d[i],g:s.g[i],h:s.h[i],hd:s.hd[i],cur:cur,lv:lvv,cz:cz,dh:dh,ms:ms});
    var oT=Wt.offTxt?Wt.offTxt(s):''; if(oT) r.say+=', '+oT; /* m-map-offwx: και ο αναγνώστης οθόνης λέει από πότε είναι */ var ref=r.html!==lastHtml||r.cls!==lastCls||pill.hidden||lastW!==window.innerWidth; if(r.html!==lastHtml){ pill.innerHTML=r.html; lastHtml=r.html; } if(pill.getAttribute('aria-label')!==r.say) pill.setAttribute('aria-label',r.say); if(r.cls!==lastCls){ pill.className='wxpill '+r.cls; lastCls=r.cls; } pill.hidden=false; var ok=obsKey()+'@'+pill.style.left; if(ref||ok!==lastObs){ lastW=window.innerWidth; lastObs=ok; fit(); }
  } else if(!pill.hidden){ pill.hidden=true; lastHtml=''; }
  askDepth(c); var dt=depTxt(depVal,depL); if(dt!==curDep){ curDep=dt; try{ if(B.wxCard) B.wxCard.sync(); }catch(e){} } if(dt&&!dOpen) low.unshift(dt); /* m-map-wxcard-d: με ανοιχτή κάρτα το βάθος είναι ΜΕΣΑ στην κάρτα */
  var ot=own&&own.v!=null&&own.n?'Alkyon '+own.n+', '+(own.warn?T('πάνω από το όριό σου','over your limit'):T('ίσως ψηλότερο','may be higher')):''; if(ot) low[0]=T('δοκιμή','trial')+(low[0]?' · '+low[0]:'');
  var lt=(ot?ot+'\n':'')+low.join('\n'); if(lt!==lastDep){ if(ot){ var ob=document.createElement('b'); ob.textContent=ot; dep.replaceChildren(ob,document.createTextNode('\n'+low.join('\n'))); } else dep.textContent=lt; lastDep=lt; } dep.classList.toggle('own',!!ot); dep.classList.toggle('warn',!!(ot&&own.warn)); dep.hidden=!lt; depFit(); }
/* η ετικέτα κάτω από τον σταυρό δεν πέφτει κάτω από κουμπί (πάει πλάι ή στενεύει) και, με τον χάρτη ακίνητο, κατεβαίνει λίγο αν σκεπάζει απαγορευμένη ζώνη. Ο έλεγχος ζωνών γίνεται μία φορά ανά θέση */
var dfK='', dfY=0;
function depZone(r,dy){ if(!B.zoneCheck) return false; var m=null, O=window.AlkyonOrient; try{ m=window.AlkyonCore.map(); }catch(e){} if(!m) return false; var b=m.getContainer().getBoundingClientRect(); for(var i=0;i<4;i++) for(var j=0;j<2;j++){ var x=r.left+r.width*i/3, y=r.top+dy+r.height*j, p=O&&O.on&&O.on()?O.local(x,y):{x:x-b.left,y:y-b.top}; try{ var q=m.containerPointToLatLng([p.x,p.y]), z=B.zoneCheck(q.lat,q.lng); if(z&&z.inside) return true; }catch(e){} } return false; }
function depFit(){ dep.style.marginLeft=dep.style.marginTop=''; dep.classList.remove('two'); if(dep.hidden) return; var c0=null, m0=null; try{ m0=window.AlkyonCore.map(); c0=m0.getCenter(); }catch(e){}
  if(dep.classList.contains('own')&&c0){ var k=[c0.lat.toFixed(5),c0.lng.toFixed(5),m0.getZoom(),dep.style.left,dep.style.top,lastDep].join('|'); if(k!==dfK){ dfK=k; dfY=0; clearTimeout(dfT); dfT=setTimeout(function(){ if(dfK!==k||dep.hidden) return; var r=dep.getBoundingClientRect(), y=0; if(depZone(r,0)){ for(var a=14;a<=70;a+=14) if(!depZone(r,a)){ y=a; break; } } if(y){ dfY=y; depFit(); } },260); } if(dfY) dep.style.marginTop=dfY+'px'; }
  var r=dep.getBoundingClientRect(), L=8, R=window.innerWidth-8; [].forEach.call(document.querySelectorAll('.gpsb,.mclay,.mapbar>.bellb,.mo-btn,.mo-n'),function(e){ var b=e.getBoundingClientRect(); if(!b.width||b.bottom<=r.top-4||b.top>=r.bottom+4) return; var c=getComputedStyle(e); if(c.visibility==='hidden'||+c.opacity<0.1) return; if((b.left+b.right)/2>window.innerWidth/2) R=Math.min(R,b.left-6); else L=Math.max(L,b.right+6); });
  if(r.width>R-L){ dep.classList.add('two'); r=dep.getBoundingClientRect(); } var d=0; if(r.right>R) d=R-r.right; if(r.left+d<L) d=L-r.left; dep.style.marginLeft=d?Math.round(d)+'px':''; }
var dfT=0;
function sync(){ if(raf) return; raf=requestAnimationFrame(paint); }
var hooked=false; function hook(){ if(hooked) return; var map=null; try{ map=window.AlkyonCore.map(); }catch(e){} if(!map) return; hooked=true; var mvT=0; map.on('move',function(){ if(!enabled()) return; var t=Date.now(); if(t-mvT<160) return; mvT=t; sync(); }); map.on('moveend zoomend resize',sync); window.addEventListener('alkyon-rotend',sync); }
window.addEventListener('alkyon-windhour',sync); window.addEventListener('alkyon-seareg',sync); window.addEventListener('alkyon-landpt',function(){ depKey=''; sync(); }); /* m-depth-land: ήρθε αργά η ακτή → ξαναελέγχεται */ window.addEventListener('resize',sync);
try{ new MutationObserver(function(){ hook(); sync(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
setInterval(function(){ if(enabled()&&eligible()){ hook(); sync(); } },4000);
B.wxPill={sync:function(){ hook(); sync(); },on:enabled,set:function(v){ B.ls.set(KEY,!!v); EN_=!!v; hook(); sync(); try{ if(B.wxCard) B.wxCard.sync(); }catch(e){} },_build:build,_reset:function(){ depKey=''; depVal=undefined; depL=null; lastHtml=''; curDep=''; },_depTxt:depTxt,coast:coastVal,depth:function(){ return curDep; },isLand:isLand,el:function(){ return dep&&!dep.hidden?dep:null; },KEY:KEY};
})();
